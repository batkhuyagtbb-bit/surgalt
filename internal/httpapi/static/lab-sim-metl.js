/* surgalt.mn — лабораторийн хөдөлгүүр «metl»: металлурги, металлын технологи (их сургуулийн бакалаврын түвшин).
   eaf  — цахилгаан нуман зуух (зүсэлт): скрап/шохой/кокс жинлэж 2 сагсаар цэнэглэх, трансформаторын шат, O₂ ба нүүрстөрөгч шахах;
          масс-энергийн баланс (кВт·ц/т), C-ийн исэлдэлт (O₂-оор → масс дамжуулалтаар хязгаарлагдах), шаар B = CaO/SiO₂, FeO, хөөсөрсөн шаар
          ба нумын бүрхэлт, T хэмжих, дээж авах, гаргах (FeMn шанаганд), оноо
   bf   — домна зуухны босоо зүсэлт: хүдэр/кокс давхарга доош суух (ачааллын хоцрогдол), халуун үлээлт, O₂ баяжуулалт, чийг, нүүрсний тоос (PCI);
          доод бүсийн дулааны баланс (Ристийн арга) → үлээлт, коксын зарцуулалт, дөлийн онолын T (RAFT), ширэмний Si, S, T, бүтээмж, η_CO
   bof  — хүчилтөрөгчийн конвертер: шихт (ширэм/скрап/шохой/хүдэр), фурмын өндөр, O₂ зарцуулалт; Si → C → P исэлдэлт, C-ийн 3 үе,
          Хилигийн P-ийн хуваарилалт, скрапаар хөргөх дулааны баланс, хөөсөрсөн шаар ба халилт, дэд жадаар хэмжих, хазайлгаж гаргах, оноо
   cast — элсэн хэвэнд цутгах (зүсэлт): юүлэх систем (Бернулли, юүлэх хугацаа, ороох сувгийн хурд), тэжээгч (Чворинов M = A/P),
          2D ялгаварт хатуурал (энтальпийн арга), термопарын муруй, тэжээлтийн шинжилгээ, Ниямагийн шалгуур, агшилтын хөндий, сүвшил, гарц
   heat — дулааны боловсруулалт: аустенитжуулах (Ac₁, Ac₃, ширхэгийн хэмжээ), ус/тос/агаар/зуухтай хөргөх (h(T), радиаль ялгавар),
          Кирколди–Венугопалан (Ли) загвар + Шайлийн нэмэгдэх дүрэм → CCT, Койстинен–Марбургер, Майньегийн хатуулаг → HRC,
          Холломон–Жаффе чөлөөлөлт, Жоминийн сорил
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (том тоног төхөөрөмжийг масштабтай загвараар). Кадр бүрд геометр, материал
   үүсгэхгүй; канвасыг өөрчлөгдсөн үед ≤ 10 Гц; санамсаргүй тоо — seed-тэй mulberry32 (snap()-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, GW = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
// хамтрагчийн snap-аас ирсэн төлөв: fresh()-д тоо байсан талбарыг тоо болгоно (бусдыг дуудагч шүүнэ)
const numK = (t, d) => { for (const k in d) if (typeof d[k] === "number") t[k] = fin(+t[k], d[k]); else if (typeof d[k] === "boolean") t[k] = !!t[k]; return t; };
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const lg = (v) => Math.log10(Math.max(v, 1e-12));
const LOW = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.clip) m.clippingPlanes = o.clip; if (o.vc) m.vertexColors = true; return m;
};
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh && !m.material.isShaderMaterial) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const setS = (scr, lines) => { const key = [].concat(lines).join("|"); if (scr._s !== key) { scr._s = key; scr.set(lines); } };
const drawKey = (scr, k) => (scr._k === k ? false : ((scr._k = k), true));   // канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
const s2l = (v) => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
// улайсан металлын өнгө (°C → sRGB) ба дулааны өнгөт шкал (0…1 → sRGB)
const HOT = [[400, 0, 0, 0], [520, 0.3, 0.02, 0], [650, 0.62, 0.07, 0.01], [760, 0.85, 0.16, 0.02], [880, 1, 0.3, 0.05], [1000, 1, 0.46, 0.1], [1150, 1, 0.62, 0.22], [1300, 1, 0.78, 0.42], [1500, 1, 0.9, 0.66], [1700, 1, 0.97, 0.86]];
const PALT = [[0, 0.05, 0.07, 0.3], [0.2, 0.22, 0.12, 0.58], [0.4, 0.66, 0.14, 0.5], [0.6, 0.95, 0.36, 0.17], [0.8, 1, 0.72, 0.12], [1, 1, 0.98, 0.78]];
function ramp(tb, x, o) { if (!(x > tb[0][0])) { o[0] = tb[0][1]; o[1] = tb[0][2]; o[2] = tb[0][3]; return o; }
  for (let i = 1; i < tb.length; i++) if (x <= tb[i][0]) { const a = tb[i - 1], b = tb[i], u = (x - a[0]) / (b[0] - a[0]); o[0] = lerp(a[1], b[1], u); o[1] = lerp(a[2], b[2], u); o[2] = lerp(a[3], b[3], u); return o; }
  const z = tb[tb.length - 1]; o[0] = z[1]; o[1] = z[2]; o[2] = z[3]; return o; }
const _h = [0, 0, 0];
const hotC = (c, t, k = 1) => { ramp(HOT, t, _h); return c.setRGB(_h[0], _h[1], _h[2]).convertSRGBToLinear().multiplyScalar(k); };
const hotV = (v3, t, k = 1) => { ramp(HOT, t, _h); return v3.set(_h[0] * k, _h[1] * k, _h[2] * k); };
const glowK = (t) => clamp((t - 480) / 800, 0, 1.4);
// (x, y) хүснэгтээр шугаман интерполяц
function tab(tb, x) { if (x <= tb[0][0]) return tb[0][1]; for (let i = 1; i < tb.length; i++) if (x <= tb[i][0]) { const a = tb[i - 1], b = tb[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); } return tb[tb.length - 1][1]; }

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6 && out.length < 40; v += st) out.push(+v.toPrecision(10)); return out; }
// gplot(ctx, x, y, w, h, [{pts, c, w, dash, dots, line}], {xr, yr, logx, logy, xl, yl, lines, fs, bg}) — канвас дээрх жижиг график
function gplot(c, x, y, w, h, S, o = {}) {
  const fs = o.fs || 16, l = o.l ?? fs * 3.3, b = o.b ?? fs * 2.6, t = o.t ?? 10, r = o.r ?? 14, pw = w - l - r, ph = h - t - b;
  const fy = o.logy ? lg : (v) => v, fx = o.logx ? lg : (v) => v, fg = o.fg || "#475569";
  let xa = Infinity, xb = -Infinity, ya = Infinity, yb = -Infinity;
  for (const s of S) for (const p of s.pts) { if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue; xa = Math.min(xa, p[0]); xb = Math.max(xb, p[0]); ya = Math.min(ya, p[1]); yb = Math.max(yb, p[1]); }
  if (o.xr) [xa, xb] = o.xr; if (o.yr) [ya, yb] = o.yr; else if (Number.isFinite(ya)) { const pd = (yb - ya) * 0.08 || 1; ya -= pd; yb += pd; }
  if (!Number.isFinite(xa) || !(xb > xa)) { xa = Number.isFinite(xa) ? xa : 0; xb = xa + 1; }
  if (!Number.isFinite(ya) || !(yb > ya)) { ya = Number.isFinite(ya) ? ya - 1 : 0; yb = ya + 2; }
  const X0 = x + l, Y0 = y + t, A = fx(xa), B = fx(xb), C = fy(ya), D = fy(yb);
  const sx = (v) => X0 + (fx(v) - A) / (B - A) * pw, sy = (v) => Y0 + ph - (fy(v) - C) / (D - C) * ph;
  c.save(); c.fillStyle = o.bg || "#ffffff"; c.fillRect(X0, Y0, pw, ph);
  c.lineWidth = 1; c.strokeStyle = o.grid || "#e2e8f0"; c.font = F(fs, 600);
  const dec = (a, bb) => [0.01, 0.1, 1, 10, 100, 1000, 1e4, 1e5, 1e6].filter((v) => v >= a * 0.999 && v <= bb * 1.001);
  const xt = o.xt || (o.logx ? dec(xa, xb) : ticks(xa, xb, o.nx || 5)), yt = o.yt || (o.logy ? dec(ya, yb) : ticks(ya, yb, o.ny || 4));
  const lab = (v) => (Math.abs(v) >= 1e4 ? "10" + "⁰¹²³⁴⁵⁶⁷⁸⁹"[Math.round(Math.log10(v))] : String(v));
  c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of yt) { const yy = sy(v); c.beginPath(); c.moveTo(X0, yy); c.lineTo(X0 + pw, yy); c.stroke(); c.fillStyle = fg; c.fillText(lab(v), X0 - 6, yy); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of xt) { const xx = sx(v); c.beginPath(); c.moveTo(xx, Y0); c.lineTo(xx, Y0 + ph); c.stroke(); c.fillStyle = fg; c.fillText(lab(v), xx, Y0 + ph + 4); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(X0, Y0, pw, ph);
  c.beginPath(); c.rect(X0, Y0, pw, ph); c.clip();
  for (const s of S) {
    if (!s.pts.length) continue; c.strokeStyle = c.fillStyle = s.c || "#2563eb"; c.lineWidth = s.w || 3; c.lineJoin = "round"; c.setLineDash(s.dash || []);
    if (s.line !== false && s.pts.length > 1) { c.beginPath(); let on = false; for (const p of s.pts) { if (!Number.isFinite(p[1])) { on = false; continue; } const X1 = sx(p[0]), Y1 = sy(p[1]); if (on) c.lineTo(X1, Y1); else c.moveTo(X1, Y1); on = true; } c.stroke(); }
    c.setLineDash([]);
    if (s.dots) for (const p of s.pts) { c.beginPath(); c.arc(sx(p[0]), sy(p[1]), s.dots, 0, TAU); c.fill(); }
  }
  for (const ln of o.lines || []) {
    c.strokeStyle = ln.c || "#e11d48"; c.lineWidth = 2; c.setLineDash([8, 6]); c.beginPath();
    if (ln.y != null) { c.moveTo(X0, sy(ln.y)); c.lineTo(X0 + pw, sy(ln.y)); } else { c.moveTo(sx(ln.x), Y0); c.lineTo(sx(ln.x), Y0 + ph); }
    c.stroke(); c.setLineDash([]);
    if (ln.n) txt(c, ln.n, ln.y != null ? X0 + pw - 6 : sx(ln.x) + 5, ln.y != null ? sy(ln.y) - 4 : Y0 + 6, { f: F(fs * 0.9, 700), c: ln.c || "#e11d48", a: ln.y != null ? "right" : "left", b: ln.y != null ? "bottom" : "top", halo: o.bg || "#ffffff" });
  }
  c.restore();
  if (o.yl) { c.save(); c.translate(x + fs * 0.75, Y0 + ph / 2); c.rotate(-Math.PI / 2); txt(c, o.yl, 0, 0, { f: F(fs, 700), c: o.lc || "#334155", a: "center" }); c.restore(); }
  if (o.xl) txt(c, o.xl, X0 + pw / 2, y + h - fs * 0.7, { f: F(fs, 700), c: o.lc || "#334155", a: "center" });
  return { sx, sy, X0, Y0, pw, ph };
}
function bar(c, x, y, w, h, v, col, bg = "#1e293b") { c.fillStyle = bg; c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x, y, w * clamp(fin(v), 0, 1), h); }

/* ---------- 3D туслах ---------- */
const V2 = (r, y) => new T.Vector2(Math.max(r, 0.0005), y);
const lathe = (pr, seg = 40, a = 0, b = TAU) => new T.LatheGeometry(pr.map(([r, y]) => V2(r, y)), seg, a, b);
function rAt(pr, y) { if (y <= pr[0][1]) return pr[0][0]; for (let i = 1; i < pr.length; i++) if (y <= pr[i][1]) { const a = pr[i - 1], b = pr[i]; return lerp(a[0], b[0], (y - a[1]) / ((b[1] - a[1]) || 1)); } return pr[pr.length - 1][0]; }
function yAt(pr, r) { if (r <= pr[0][0]) return pr[0][1]; for (let i = 1; i < pr.length; i++) if (r <= pr[i][0]) { const a = pr[i - 1], b = pr[i]; return lerp(a[1], b[1], (r - a[0]) / ((b[0] - a[0]) || 1)); } return pr[pr.length - 1][1]; }
// зүсэлтийн хоёр ирмэгийн хана (гадна ба дотор профайлын хооронд)
function section(X, out, inn, a, l, m) {
  const s = new T.Shape(); s.moveTo(out[0][0], out[0][1]); for (let i = 1; i < out.length; i++) s.lineTo(out[i][0], out[i][1]);
  for (let i = inn.length - 1; i >= 0; i--) s.lineTo(inn[i][0], inn[i][1]); s.closePath();
  const geo = new T.ShapeGeometry(s), g = new T.Group();
  [a, a + l].forEach((ph) => { const f = new T.Mesh(geo, m); f.rotation.y = ph - Math.PI / 2; g.add(f); });
  return g;
}
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, o = {}) {
  const g = new T.Group(), y0 = o.y ?? 1.0;
  const scr = X.screen(w, h, { px: o.px || 1024, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.24, h + 0.24, 0.1, 0.04, o.frame || "#334155", { r: 0.5 }); back.position.set(0, y0 - 0.12, -0.06); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0.0); g.add(scr.mesh);
  [-1, 1].forEach((s) => { const leg = X.cyl(0.05, 0.05, y0 + h * 0.55, "#64748b", { m: 0.6, r: 0.35, seg: 10 }); leg.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(leg); const ft = X.box(0.16, 0.05, 0.9, "#475569"); ft.position.set(s * (w / 2 - 0.4), 0, -0.17); g.add(ft); });
  return { g, scr };
}
function panelTex() { const [cv, c] = canvas(32, 64), g = c.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, "#475569"); g.addColorStop(0.45, "#cbd5e1"); g.addColorStop(0.6, "#94a3b8"); g.addColorStop(1, "#334155"); c.fillStyle = g; c.fillRect(0, 0, 32, 64); const t = ctex(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 12); return t; }

/* ---------- шейдерүүд (GLSL ES 1.0): дөл, утаа, нум, хайлмал, бөөмс ---------- */
const NZ = "float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}" +
  "float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hh(i),hh(i+vec2(1.0,0.0)),f.x),mix(hh(i+vec2(0.0,1.0)),hh(i+vec2(1.0,1.0)),f.x),f.y);}" +
  "float fbm(vec2 p){float s=0.0,a=0.5;for(int i=0;i<4;i++){s+=a*vn(p);p*=2.03;a*=0.5;}return s;}";
const BBV = "varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);mv.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));gl_Position=projectionMatrix*mv;}";
const FLF = "uniform float uT,uI;uniform vec3 uA,uB;varying vec2 vUv;" + NZ +
  "void main(){vec2 p=vUv;float n=fbm(vec2(p.x*4.0,p.y*3.0-uT*2.6));float w=0.5*pow(max(0.0,1.0-p.y),0.7)*(0.55+0.7*n);" +
  "float d=abs(p.x-0.5+(n-0.5)*0.3*p.y);float a=(1.0-smoothstep(w*0.3,w,d))*smoothstep(0.0,0.06,p.y)*(1.0-smoothstep(0.5,1.0,p.y+(n-0.5)*0.4));" +
  "vec3 c=mix(uB,uA,clamp(1.1-p.y*1.5+n*0.35,0.0,1.0));gl_FragColor=vec4(c*max(uI,0.0),a*clamp(uI,0.0,1.0));}";
const SMF = "uniform float uT,uI;uniform vec3 uA;varying vec2 vUv;" + NZ +
  "void main(){vec2 p=vUv;float n=fbm(vec2(p.x*3.0,p.y*2.2-uT*0.5));float w=0.18+0.32*p.y;float d=abs(p.x-0.5+(n-0.5)*0.35);" +
  "float a=(1.0-smoothstep(w*0.25,w,d))*smoothstep(0.0,0.15,p.y)*(1.0-smoothstep(0.55,1.0,p.y))*(0.35+0.9*n);gl_FragColor=vec4(uA*(0.75+0.5*n),clamp(a*uI,0.0,1.0));}";
const ARV = "uniform float uT;varying float vY;varying vec3 vN,vV;void main(){vY=position.y;vec3 p=position;float s=modelMatrix[3][0]*3.1+modelMatrix[3][2]*1.7;float k=sin(3.14159*clamp(p.y,0.0,1.0));" +
  "p.x+=k*(sin(p.y*9.0+uT*47.0+s)*0.05+sin(uT*23.0+s*2.0)*0.035);p.z+=k*cos(p.y*7.0+uT*41.0+s)*0.05;vec4 mv=modelViewMatrix*vec4(p,1.0);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}";
const ARF = "uniform float uT,uI;varying float vY;varying vec3 vN,vV;" + NZ + "void main(){float f=abs(dot(vN,vV));float fl=0.7+0.3*vn(vec2(vY*6.0,uT*60.0));vec3 c=mix(vec3(0.6,0.62,1.0),vec3(1.0),f*f);gl_FragColor=vec4(c*fl*1.5,pow(f,1.4)*uI);}";
const MLV = "varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}";
const MLF = "uniform float uT,uS;uniform vec3 uC,uK;varying vec2 vP;" + NZ +
  "void main(){vec2 q=vP*2.4;float n=fbm(q+vec2(uT*0.15,-uT*0.11));float m=fbm(q*1.7-vec2(uT*0.07,uT*0.05)+n);vec3 hot=uC*(0.7+0.55*m);" +
  "float sl=smoothstep(1.0-uS-0.1,1.0-uS+0.1,n*0.65+m*0.55);float cr=1.0-smoothstep(0.0,0.08,abs(fract(m*5.0+n)-0.5));" +
  "vec3 sc=uK*(0.6+0.7*n)+uC*0.35*cr;gl_FragColor=vec4(mix(hot,sc,sl*step(0.001,uS)),1.0);}";
const PV = "attribute float aSz;attribute vec4 aCol;uniform float uPx;varying vec4 vC;void main(){vC=aCol;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=aSz*uPx/max(0.2,-mv.z);gl_Position=projectionMatrix*mv;}";
const PF = "varying vec4 vC;void main(){vec2 d=gl_PointCoord-0.5;float r=dot(d,d)*4.0;if(r>1.0)discard;gl_FragColor=vec4(vC.rgb,vC.a*(1.0-r));}";
const v3 = (a) => new T.Vector3(a[0], a[1], a[2]);
const flameMat = (a, b) => new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uI: { value: 0 }, uA: { value: v3(a) }, uB: { value: v3(b) } }, vertexShader: BBV, fragmentShader: FLF, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
const smokeMat = (a) => new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uI: { value: 0 }, uA: { value: v3(a) } }, vertexShader: BBV, fragmentShader: SMF, transparent: true, depthWrite: false });
const arcMat = () => new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uI: { value: 0 } }, vertexShader: ARV, fragmentShader: ARF, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
const moltenMat = () => new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uS: { value: 0 }, uC: { value: v3([1, 0.6, 0.2]) }, uK: { value: v3([0.22, 0.13, 0.08]) } }, vertexShader: MLV, fragmentShader: MLF, side: T.DoubleSide });
function bboard(m, w = 1, h = 1) { const geo = new T.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0); const me = new T.Mesh(geo, m); me.scale.set(w, h, 1); me.frustumCulled = false; me.renderOrder = 7; return me; }
// pfx(X, n, {add, col(u, kind, out4), grow, parent}) — нэг Points-оор оч, утаа, дусал (кадр бүрд шинэ массив үүсгэхгүй)
function pfx(X, n, o = {}) {
  const geo = new T.BufferGeometry(), P = new Float32Array(n * 3), C = new Float32Array(n * 4), Z = new Float32Array(n);
  const aP = new T.BufferAttribute(P, 3), aC = new T.BufferAttribute(C, 4), aZ = new T.BufferAttribute(Z, 1);
  [aP, aC, aZ].forEach((a) => a.setUsage(T.DynamicDrawUsage));
  geo.setAttribute("position", aP); geo.setAttribute("aCol", aC); geo.setAttribute("aSz", aZ);
  const mat = new T.ShaderMaterial({ uniforms: { uPx: { value: 500 } }, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, blending: o.add === false ? T.NormalBlending : T.AdditiveBlending });
  const pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = o.ro ?? 6; (o.parent || X.g).add(pts);
  const V = new Float32Array(n * 3), age = new Float32Array(n), life = new Float32Array(n), s0 = new Float32Array(n), K = new Uint8Array(n), out = [0, 0, 0, 0];
  const col = o.col || ((u, k, q) => { q[0] = 1; q[1] = 0.9 - u * 0.6; q[2] = 0.45 - u * 0.45; q[3] = 1 - u; });
  let head = 0, live = 0, pxT = 0;
  return { pts, n,
    emit(x, y, z, vx, vy, vz, lf, sz, k = 0) { const i = head, j = i * 3; head = (head + 1) % n; P[j] = x; P[j + 1] = y; P[j + 2] = z; V[j] = vx; V[j + 1] = vy; V[j + 2] = vz; age[i] = 0; life[i] = lf; s0[i] = sz; K[i] = k; },
    step(dt, g = 0, drag = 0, floor = -1e9) {
      if ((pxT -= dt) <= 0) { pxT = 0.5; const s = X.size(); mat.uniforms.uPx.value = s.h * Math.min(devicePixelRatio || 1, 2) / (2 * Math.tan((X.fov || 40) * D2R / 2)); }
      live = 0; const dm = Math.max(0, 1 - drag * dt);
      for (let i = 0; i < n; i++) {
        if (life[i] <= 0) { Z[i] = 0; continue; }
        age[i] += dt; if (age[i] >= life[i]) { life[i] = 0; Z[i] = 0; continue; }
        live++; const j = i * 3; V[j + 1] -= g * dt; V[j] *= dm; V[j + 1] *= dm; V[j + 2] *= dm;
        P[j] += V[j] * dt; P[j + 1] += V[j + 1] * dt; P[j + 2] += V[j + 2] * dt; if (P[j + 1] < floor) { P[j + 1] = floor; V[j + 1] *= -0.25; V[j] *= 0.5; V[j + 2] *= 0.5; }
        const u = age[i] / life[i]; col(u, K[i], out); C[i * 4] = out[0]; C[i * 4 + 1] = out[1]; C[i * 4 + 2] = out[2]; C[i * 4 + 3] = out[3];
        Z[i] = s0[i] * (o.grow ? 1 + u * o.grow : 1 - u * 0.4);
      }
      aP.needsUpdate = aC.needsUpdate = aZ.needsUpdate = true;
    },
    clear() { life.fill(0); Z.fill(0); aZ.needsUpdate = true; },
    get live() { return live; } };
}
const sparkCol = (u, k, q) => { q[0] = 1; q[1] = 0.92 - u * 0.62; q[2] = 0.55 - u * 0.55; q[3] = 1 - u * u; };

const M = {};

/* ======================= eaf — Цахилгаан нуман зуух ======================= */
M.eaf = (X) => {
  const P = X.p, lo = LOW();
  const TAPS = [[38, 650], [48, 750], [58, 850], [66, 950], [72, 1050]];   // [P, МВт; U₂, В] — сургалтын утга
  const SCR = {
    hms: { n: "Хүнд хаягдал (HMS 1/2)", C: 0.2, Si: 0.15, Mn: 0.5, dirt: 0.016, y: 0.965, feo: 0 },
    shred: { n: "Бутласан скрап (шредер)", C: 0.15, Si: 0.2, Mn: 0.45, dirt: 0.01, y: 0.975, feo: 0 },
    dri: { n: "Скрап 75 % + DRI 25 %", C: 0.65, Si: 0.08, Mn: 0.38, dirt: 0.024, y: 0.93, feo: 0.018 } };
  const HEEL = 12, TAIM = 1630, B1 = 0.6, CW = [0.05, 0.12], MNW = [0.5, 1.0];
  /* ---- 3D: зүсэлттэй зуух, дээвэр + электрод, сагс, шаарын тогоо, шанага, HMI ---- */
  const FX = -1.4, FY = 0.95, PH0 = Math.PI / 3, PHL = Math.PI * 4 / 3, NS = lo ? 90 : 160, R2 = rng(11);
  const OUT = [[0.02, 0], [1.25, 0.06], [1.95, 0.42], [2.2, 0.95], [2.2, 2.75]], INN = [[0.02, 0.25], [1.12, 0.31], [1.72, 0.62], [1.96, 1.08], [1.96, 2.75]];
  const BATH = INN.map(([r, y]) => [Math.max(0.0005, r - 0.015), y]);
  const fur = new T.Group(); X.add(fur, FX, FY, 0);
  const pnl = panelTex(), shellM = own(X, "#7b8794", { m: 0.55, r: 0.42, side: true, map: pnl });
  fur.add(new T.Mesh(lathe(OUT, 48, PH0, PHL), shellM));
  fur.add(new T.Mesh(lathe(INN, 48, PH0, PHL), X.mat("#4a2f22", { r: 0.92, side: 2 })));
  fur.add(section(X, OUT, INN, PH0, PHL, X.mat("#b5653a", { r: 0.85, side: 2 })));
  X.tag(fur.children[0], "Зуухны их бие: усан хөргөлттэй панель (дээд), галд тэсвэртэй MgO–C тоосгон доторлогоо (ул, шаарын бүс)");
  // өлгий ба тулгуур (хазайлтын)
  [-1.25, 1.25].forEach((z) => { const rk = new T.Mesh(new T.TorusGeometry(2.0, 0.09, 8, 24, Math.PI * 0.42), X.mat("#374151", { m: 0.6, r: 0.4 })); rk.rotation.z = Math.PI + Math.PI * 0.29; rk.position.set(0, 1.85, z); fur.add(rk); });
  X.add(X.box(4.6, 0.2, 3.0, "#475569", { m: 0.4, r: 0.6 }), FX, 0, 0); X.add(X.box(4.4, 0.62, 0.3, "#334155", { m: 0.5 }), FX, 0.2, -1.25); X.add(X.box(4.4, 0.62, 0.3, "#334155", { m: 0.5 }), FX, 0.2, 1.25);
  // ванн (хайлмал металл) — дотор профайл, хэвтээ огтлох хавтгай; шаар — хоёр хавтгайн хооронд; гадаргуу — хайлмалын шейдер
  const pBath = new T.Plane(new T.Vector3(0, -1, 0), 0), pSlT = new T.Plane(new T.Vector3(0, -1, 0), 0), pSlB = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const bathM = new T.MeshStandardMaterial({ color: X.col("#ff9a4a"), emissive: X.col("#ff6a00"), emissiveIntensity: 1, roughness: 0.4, side: T.DoubleSide, clippingPlanes: [pBath] });
  fur.add(new T.Mesh(lathe(BATH, 48, PH0, PHL), bathM));
  const slagM = new T.MeshStandardMaterial({ color: X.col("#6b3a1e"), emissive: X.col("#ff5a14"), emissiveIntensity: 0.5, roughness: 0.8, side: T.DoubleSide, clippingPlanes: [pSlT, pSlB], transparent: true, opacity: 0.92 });
  fur.add(new T.Mesh(lathe(BATH.map(([r, y]) => [Math.max(0.0005, r - 0.01), y]), 48, PH0, PHL), slagM));
  const molM = moltenMat(), surf = new T.Mesh(lathe([[0.0005, 0], [1, 0]], 48, PH0, PHL), molM); fur.add(surf);
  X.tag(surf, "Ванн: хайлмал ган ба шаар (хөөсөрсөн шаар нумыг бүрхэж дулааныг ваннд өгнө)");
  // шаарын цонх (−x), O₂ ба нүүрстөрөгчийн жад, дээж/термопарын жад, EBT гаргах хошуу (+x)
  const door = X.box(0.25, 0.9, 1.1, "#1f2937", { m: 0.5 }); door.position.set(-2.25, 1.05, 0); fur.add(door); X.tag(door, "Шаарын цонх: жад оруулах, хөөсөрсөн шаар урсгах");
  const lance = new T.Group(); lance.position.set(-2.4, 1.55, 0.25); fur.add(lance);
  const lt = X.cyl(0.045, 0.045, 2.6, "#cbd5e1", { m: 0.8, r: 0.3 }); lt.rotation.z = Math.PI / 2 + 0.42; lance.add(lt);
  const lt2 = X.cyl(0.035, 0.035, 2.4, "#475569", { m: 0.6, r: 0.4 }); lt2.rotation.z = Math.PI / 2 + 0.48; lt2.position.z = -0.35; lance.add(lt2);
  X.tag(lance, "O₂ жад ба нүүрстөрөгч шахах жад (хөөсөрүүлэх)");
  const probe = X.cyl(0.04, 0.04, 2.2, "#a16207", { r: 0.6 }); probe.rotation.z = Math.PI / 2 + 0.55; probe.position.set(-4.6, 1.9, -0.3); fur.add(probe); probe.visible = false;
  const ebt = X.cyl(0.13, 0.16, 0.55, "#334155", { m: 0.5 }); ebt.rotation.z = Math.PI; ebt.position.set(1.75, 0.35, 0); fur.add(ebt); X.tag(ebt, "Гаргах ёроолын цорго (EBT) — шааргүй гаргалт");
  // дээвэр + электродууд (эргэх баганатай)
  const swing = new T.Group(); swing.position.set(-2.9, 2.75, 0); fur.add(swing);
  const roof = new T.Mesh(lathe([[2.28, 0], [2.28, 0.14], [1.6, 0.5], [0.72, 0.74], [0.68, 0.86]], 44, PH0, PHL), own(X, "#8b98a8", { m: 0.5, r: 0.45, side: true, map: pnl }));
  roof.position.x = 2.9; swing.add(roof); X.tag(roof, "Усан хөргөлттэй дээвэр, төвийн тоосгон «дельта»");
  const mast = X.cyl(0.18, 0.18, 4.4, "#334155", { m: 0.5 }); mast.position.y = -1.6; swing.add(mast);
  const EL = [Math.PI / 2, Math.PI / 2 + TAU / 3, Math.PI / 2 + 2 * TAU / 3].map((ph, i) => {
    const g = new T.Group(); g.position.set(2.9 + Math.sin(ph) * 0.5, 0, Math.cos(ph) * 0.5); swing.add(g);
    const e = X.cyl(0.16, 0.16, 3.6, "#3f3f46", { r: 0.55, m: 0.2, seg: 20 }); g.add(e);
    const arm = X.box(2.9 + Math.sin(ph) * 0.5, 0.16, 0.2, "#b45309", { m: 0.5 }); arm.position.set(-(2.9 + Math.sin(ph) * 0.5) / 2, 3.1, 0); g.add(arm);
    const cl = X.cyl(0.24, 0.24, 0.3, "#1f2937", { m: 0.6 }); cl.position.y = 2.95; g.add(cl);
    X.tag(e, `Графит электрод ${i + 1} (Ø ≈ 600 мм): нум ванн/скрап руу; шаталт ≈ 1.5–2 кг/т`); return g; });
  const arcs = EL.map(() => { const geo = new T.CylinderGeometry(0.05, 0.11, 1, 10, 6, true); geo.translate(0, 0.5, 0); const m = new T.Mesh(geo, arcMat()); m.frustumCulled = false; m.renderOrder = 6; swing.add(m); return m; });
  const pl = new T.PointLight(X.col("#ffb070"), 0, 11, 2); pl.position.set(0, 2.4, 0.6); fur.add(pl);
  // скрапын хэсгүүд (InstancedMesh): сагс, байрлал, хайлах дараалал (электродын ойролцоох нь түрүүлж)
  const scrM = new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.75, metalness: 0.35, emissive: X.col("#ff4b12"), emissiveIntensity: 0 });
  const scr = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), scrM, NS); scr.frustumCulled = false; fur.add(scr); X.tag(scr, "Скрап (шихт): нум цооног өрөмдөж, доороос нь хайлна");
  const SP = [], cc = new T.Color(), dmy = new T.Object3D();
  for (let i = 0; i < NS; i++) {
    const b = i < NS * B1 ? 0 : 1, ph = PH0 + 0.14 + R2() * (PHL - 0.28), rr = 1.78 * Math.sqrt(R2()), base = yAt(BATH, rr) + 0.06;
    SP.push({ b, x: Math.sin(ph) * rr, z: Math.cos(ph) * rr, y: b ? lerp(base + 0.6, 2.95, R2()) : lerp(base, 2.5, R2()), base, sx: 0.14 + R2() * 0.38, sy: 0.05 + R2() * 0.12, sz: 0.08 + R2() * 0.26, rx: R2() * 3, ry: R2() * 3, thr: 0.12 + 0.6 * rr / 1.78 + 0.25 * R2() });
    cc.setHSL(0.04 + R2() * 0.04, 0.35 + R2() * 0.35, 0.035 + R2() * 0.07); scr.setColorAt(i, cc);
  }
  // цэнэглэх сагс
  const bask = new T.Group(); X.add(bask, FX, 9, 0); bask.visible = false;
  bask.add(new T.Mesh(lathe([[1.45, 0.25], [1.5, 1.7], [1.55, 1.75]], 32), own(X, "#57534e", { m: 0.5, r: 0.5, side: true })));
  const jaws = [-1, 1].map((s) => { const j = X.box(1.5, 0.08, 2.9, "#44403c", { m: 0.5 }); j.position.set(s * 0.75, 0.2, 0); bask.add(j); return j; });
  bask.add(X.box(0.12, 1.6, 0.12, "#78716c")); X.tag(bask, "Скрапын сагс (хясаан ёроолтой)");
  // шаарын тогоо, шанага, урсгал
  const pot = new T.Group(); X.add(pot, FX - 3.35, 0, 0.5); pot.add(new T.Mesh(lathe([[0.45, 0], [0.75, 0.9], [0.8, 0.95]], 24), X.mat("#3f3f46", { m: 0.5, r: 0.5, side: 2 }))); X.tag(pot, "Шаарын тогоо");
  const potS = X.cyl(0.66, 0.66, 0.05, "#ff7a2a", { e: "#ff5a00", ei: 0.8 }); potS.position.y = 0.55; pot.add(potS);
  const LX = FX + 3.45, LADP = [[0.7, 0], [0.82, 1.7], [0.9, 1.78]], LADI = [[0.6, 0.12], [0.73, 1.68]];
  const lad = new T.Group(); X.add(lad, LX, 0, 0.2);
  lad.add(new T.Mesh(lathe(LADP, 32, 0, TAU), X.mat("#52525b", { m: 0.55, r: 0.45, side: 2 })));
  const pLad = new T.Plane(new T.Vector3(0, -1, 0), 0);
  const ladM = new T.MeshStandardMaterial({ color: X.col("#ff9a4a"), emissive: X.col("#ff6a00"), emissiveIntensity: 1, side: T.DoubleSide, clippingPlanes: [pLad] });
  lad.add(new T.Mesh(lathe(LADI, 32), ladM)); const ladS = new T.Mesh(lathe([[0.0005, 0], [1, 0]], 32), moltenMat()); lad.add(ladS); X.tag(lad, "Ган шанага: гаргахад FeMn нэмнэ");
  const strM = new T.MeshBasicMaterial({ color: X.col("#ffb25a"), toneMapped: false }), strm = new T.Mesh(new T.CylinderGeometry(0.06, 0.08, 1, 10, 1, true), strM); strm.geometry.translate(0, -0.5, 0); X.add(strm); strm.visible = false;
  const fx = pfx(X, lo ? 500 : 1100, { col: sparkCol });
  const hmi = board(X, 3.4, 2.5, { px: 680, y: 0.85 }); X.add(hmi.g, 5.55, 0, -1.2, -0.38); X.tag(hmi.g, "Зуухны удирдлагын HMI: чадал, энерги, хөөсөрсөн шаар ба нумын урт");
  X.label("Графит электрод", [FX + 0.5, FY + 6.6, 0]); X.label("Шанага", [LX, 2.3, 0.2]); X.label("Шаарын цонх", [FX - 2.7, 2.7, 0.3]);
  const lbl = X.label("", [FX, FY + 4.3, 1.6], { cls: "big" });

  /* ---- төлөв ба загвар ---- */
  let st, anim = null, pendOn = false, seed = newSeed(), R1 = rng(seed), Rv = rng(seed ^ 0x9e3779b9);
  const fresh = () => ({ t: 0, pon: 0, on: false, nb: 0, mS: 0, mSb: [0, 0], mChb: [0, 0], mCh: 0, mL: HEEL, T: 1585, C: 0.08, Si: 0, Mn: 0.12, cPend: 0,
    limeU: 0, CaO: 0.35, SiO2: 0.17, FeO: 0.3, MgO: 0.12, MnO: 0.05, foam: 0, mgo: 0, Eel: 0, Ech: 0, Elime: 0, E0: HEEL * hL(1585, 0.08), Etap: 0, el: 0, o2: 0, cin: 0,
    tapped: false, res: null, tr: [], mT: [], mC: [], last: { T: null, C: null, FeO: null, B: null } });
  function hL(Tc, C) { return 1320 + 0.82 * (Tc - (1536 - 80 * C)); }            // шингэн гангийн энтальпи, МЖ/т (25 °C-ээс)
  const TLq = () => 1536 - 80 * st.C - 5 * st.Mn;
  const slagT = () => st.CaO + st.SiO2 + st.FeO + st.MgO + st.MnO;
  const B = () => st.CaO / Math.max(0.05, st.SiO2), FeOp = () => st.FeO / Math.max(0.1, slagT()) * 100;
  const fMelt = () => st.mCh > 0 ? 1 - st.mS / st.mCh : 0;
  const tapP = () => TAPS[clamp(Math.round(+P.tap), 1, 5) - 1];
  const arcL = () => 0.42 * tapP()[1] - 40;                                        // нумын урт, мм (U_нум ≈ 40 + 1·L)
  function step(h) {
    const S = st, sc = SCR[P.grade] || SCR.hms, [Pw] = tapP(), Pel = S.on ? Pw : 0, mL = Math.max(1, S.mL);
    const flat = S.mS < 0.06 * Math.max(1, S.mCh), La = arcL(), cover = clamp(S.foam / La, 0, 1);
    const eta = flat ? 0.4 + 0.4 * cover : lerp(0.4 + 0.4 * cover, 0.8, clamp(S.mS / (0.25 * S.mCh), 0, 1));
    const Qarc = Pel * eta * h;
    // O₂: 20 % дээд орон зайд CO-г шатаана, үлдсэнээр Si → C → Fe
    const qO = S.on ? +P.o2 / 60 * h : 0; let oR = qO * 0.8;
    const dSi = Math.min(S.Si / 100 * mL * 1000 * (1 - Math.exp(-h / 90)), oR * 1.25 * 0.7); oR -= dSi / 1.25;
    const kmt = 0.0006 + 0.00004 * +P.o2, dC = Math.max(0, Math.min(kmt * h * mL * 10 * (S.C - 0.02), oR * (flat ? 0.9 : 0.7) * 1.071, S.C / 100 * mL * 1000)); oR -= dC / 1.071;
    const dFe = Math.max(0, oR) * 0.9 * 5.0;                                       // кг Fe → FeO
    const cin = S.on ? +P.cinj / 60 * h : 0, dRed = Math.min(cin * 0.6, S.FeO * 1000 * 12 / 72 * (1 - Math.exp(-h / 40))), dRec = flat ? cin * 0.25 : cin * 0.1;
    const MnEq = (SCR[P.grade] || SCR.hms).Mn * (0.22 + 0.5 * Math.exp(-FeOp() / 12)), dMn = Math.max(0, (S.Mn - MnEq) * (1 - Math.exp(-h / 240)) * mL * 10);
    // шохой уусах (FeO нь шохойг шингэрүүлнэ)
    const dLime = S.limeU * (1 - Math.exp(-h * (0.0012 + 0.00006 * FeOp()) * (S.T > 1450 && S.mL > 20 ? 1 : 0.1)));
    const Qch = (dC * 6.0 + dSi * 26 + dFe * 4.5 + dMn * 6.5) * 0.85 + qO * 0.2 * 3.5 - dRed * 6.0;
    const Qloss = (0.8 + 2.0 * clamp((S.T - 1000) / 600, 0, 1)) * h, Ql0 = dLime * 1800;
    let Qn = Qarc + Qch - Qloss - Ql0;
    // скрап хайлах: нумын хэсэг + шингэнээс шилжих дулаан
    if (S.mS > 1e-4) {
      const sh = flat ? 0 : 0.75 * clamp(S.mS / (0.3 * S.mCh), 0.3, 1), Qc = Math.max(0, 0.12 * Math.pow(S.mS, 2 / 3) * (S.T - TLq())) * h;
      const Qs = Qarc * sh + Qc, hm = 1320 + 0.82 * Math.max(0, S.T - TLq()), dm = Math.min(S.mS, Qs / hm);
      Qn -= dm * hm; const tot = S.mSb[0] + S.mSb[1];
      for (let b = 0; b < 2; b++) S.mSb[b] = Math.max(0, S.mSb[b] - dm * (tot > 0 ? S.mSb[b] / tot : 0.5));
      const dCc = S.mS > 0 ? S.cPend * dm / S.mS : 0; S.cPend -= dCc; S.mS -= dm;
      const mN = S.mL + dm * sc.y; S.C = (S.C * S.mL + sc.C * dm * sc.y) / mN + dCc * 0.6 / 10 / mN; S.Si = (S.Si * S.mL + sc.Si * dm) / mN; S.Mn = (S.Mn * S.mL + sc.Mn * dm) / mN; S.mL = mN;
      S.FeO += dm * ((1 - sc.y) * 0.35 + sc.feo); S.SiO2 += dm * sc.dirt;
    }
    // найрлага, шаар
    S.Si = Math.max(0, S.Si - dSi / (S.mL * 10)); S.C = Math.max(0.02, S.C - dC / (S.mL * 10) + dRec / (S.mL * 10)); S.Mn = Math.max(0.02, S.Mn - dMn / (S.mL * 10));
    S.mL += (-dC - dSi - dFe - dMn + dRed * 56 / 12) / 1000;
    S.FeO = Math.max(0.02, S.FeO + (dFe * 72 / 56 - dRed * 72 / 12) / 1000); S.SiO2 += dSi * 60 / 28 / 1000; S.MnO += dMn * 71 / 55 / 1000;
    S.limeU -= dLime; S.CaO += dLime * 0.92 * 1; S.MgO += h * (flat ? (1 - cover) * Pel / 70 * 0.0003 : 0.00002); S.mgo += flat ? (1 - cover) * Pel * h / 3600 : 0;
    // хөөсөрсөн шаар: CO-ийн урсгал × хөөсөрхөг чанар (B ≈ 2, FeO ≈ 25 %)
    const phi = Math.exp(-(((B() - 2) / 0.7) ** 2)) * Math.exp(-(((FeOp() - 25) / 13) ** 2)), gas = (dC + dRed) / h;
    S.foam += (1100 * phi * clamp(gas / 0.4, 0, 1.3) * (flat ? 1 : 0.4) - S.foam) * (1 - Math.exp(-h / 25));
    // дулаан → ванны T
    const Cl = S.mL * 0.82 + slagT() * 1.2; S.T = clamp(S.T + Qn / Cl, TLq() - 25, 1800);
    S.Eel += Pel * h; S.Ech += Math.max(0, Qch); S.Elime += Ql0; S.el += (Pel * h / 3600 * 2.6 + (S.on ? 0.35 / 60 * h * (1 + +P.o2 / 120) : 0)); S.o2 += qO; S.cin += cin;
    S.t += h; if (S.on) S.pon += h;
    if (S.t - (S.tr.length ? S.tr[S.tr.length - 1][0] * 60 : -99) >= 20) { S.tr.push([+(S.t / 60).toFixed(2), +S.T.toFixed(1), +S.C.toFixed(4)]); if (S.tr.length > 360) S.tr.shift(); dirtyC = true; }
  }
  let dirtyC = false;
  const kwh = () => st.Eel / 3.6 / Math.max(1, st.mCh);
  function ledger() {
    const S = st, m = Math.max(1, S.mCh), k = 1 / 3.6 / m, st1 = S.mL * hL(S.T, S.C) + S.Etap, sl = slagT() * (1.2 * (S.T - 25) + 100);
    const loss = S.E0 + S.Eel + S.Ech - st1 - sl - S.Elime;
    return [["Цахилгаан", +(S.Eel * k).toFixed(0), "#2563eb"], ["Химийн (O₂, C)", +(S.Ech * k).toFixed(0), "#f59e0b"], ["Үлдэгдэл ванн", +(S.E0 * k).toFixed(0), "#94a3b8"],
      ["Ган (энтальпи)", +(st1 * k).toFixed(0), "#dc2626"], ["Шаар + шохой", +((sl + S.Elime) * k).toFixed(0), "#7c3aed"], ["Алдагдал", +(Math.max(0, loss) * k).toFixed(0), "#475569"]];
  }
  function setChart() {
    X.plotClear();
    if (P.ch === "E") { X.chartCfg({ x: "Энергийн баланс (1 т цэнэгт)", y: "кВт·ц/т", type: "line", series: [{ n: "" }], lines: [], xr: undefined, yr: undefined }); X.bars(ledger()); return; }
    if (P.ch === "C") {
      X.chartCfg({ x: "t, мин", y: "C, %", type: "line", series: [{ n: "Ванны C (загвар)", c: "#0f766e" }, { n: "Дээж", c: "#e11d48" }], lines: [{ y: CW[1], n: "C ≤ 0.12 %", c: "#16a34a" }, { y: CW[0], n: "0.05 %", c: "#94a3b8" }], xr: undefined, yr: undefined });
      X.plotSet(0, st.tr.map((p) => [p[0], p[2]])); X.plotSet(1, st.mC); return;
    }
    X.chartCfg({ x: "t, мин", y: "T, °C", type: "line", series: [{ n: "Ванны T (загвар)", c: "#dc2626" }, { n: "Термопар", c: "#2563eb" }], lines: [{ y: TAIM, n: "Гаргах T ≈ 1630 °C", c: "#16a34a" }, { y: 1530, n: "Ликвидус ≈ 1530 °C", c: "#94a3b8" }], xr: undefined, yr: undefined });
    X.plotSet(0, st.tr.map((p) => [p[0], p[1]])); X.plotSet(1, st.mT);
  }
  /* ---- үйлдлүүд ---- */
  function charge() {
    const S = st;
    if (S.tapped) return X.note("Хайлш гаргагдсан — «Эхнээс»-ээр шинэ хайлш эхлүүл", true);
    if (anim) return; if (S.nb >= 2) return X.note("Хоёр сагс бүгд цэнэглэгдсэн", true);
    if (S.on) { S.on = false; X.act("pwr", { n: "Гүйдэл асаах", on: false }); X.note("Цэнэглэхийн өмнө гүйдлийг таслав"); }
    if (S.nb === 1 && S.mS > 0.45 * S.mChb[0]) X.note("1-р сагсны скрап хангалттай хайлаагүй (≥ 55 %) — дүүрч халих аюултай, сургалтын горимоор цэнэглэв", true);
    anim = { k: "chg", t: 0, b: S.nb, done: false };
  }
  function commitBasket(b) {
    const S = st, tot = +P.scr, m = tot * (b ? 1 - B1 : B1);
    S.mS += m; S.mSb[b] = m; S.mChb[b] = m; S.mCh += m; S.limeU += +P.lime * tot / 1000 * (b ? 0.4 : 0.6); S.cPend += b ? 0 : +P.coke * tot; S.nb = b + 1;
    X.step(b ? 2 : 1); if (b === 0) X.step(0);
    X.note(`${b + 1}-р сагс: ${nf(m, 1)} т скрап${b ? "" : `, ${nf(+P.coke * tot / 1000, 2)} т кокс`}, шохой ${nf(+P.lime * tot / 1000 * (b ? 0.4 : 0.6), 2)} т`);
  }
  function power() {
    const S = st; if (S.tapped || anim?.k === "tap") return;
    if (!S.on && S.nb === 0) return X.note("Эхлээд скрапын сагс цэнэглэ", true);
    if (anim?.k === "chg") { pendOn = true; return X.note("Цэнэглэж дуусмагц гүйдэл асна"); }
    S.on = !S.on; X.act("pwr", { n: S.on ? "Гүйдэл таслах" : "Гүйдэл асаах", on: S.on });
  }
  function probeAct(w) {
    const S = st; if (anim) return; if (S.tapped) return X.note("Хайлш гаргагдсан", true);
    const f = fMelt(); if (S.nb === 0 || f < (w === "T" ? 0.5 : 0.85)) return X.note(w === "T" ? "Скрап хангалттай хайлаагүй (≥ 50 %) — термопарыг шингэнд дүрэх боломжгүй" : "Дээжийг хавтгай ванн (≥ 85 % хайлсан) үед авна", true);
    anim = { k: "probe", t: 0, w, done: false };
  }
  function measure(w) {
    const S = st, tm = +(S.t / 60).toFixed(2);
    if (w === "T") { const Tm = S.T + R1.g() * 4; S.last.T = Tm; S.mT.push([tm, +Tm.toFixed(0)]); X.row([tm, +kwh().toFixed(0), +Tm.toFixed(0), "—", "—", "—"]); X.note(`Термопар: ${nf(Tm, 0)} °C`); X.step(4); }
    else { const Cm = Math.max(0.01, S.C * (1 + R1.g() * 0.03)), Fm = FeOp() * (1 + R1.g() * 0.03), Bm = B() * (1 + R1.g() * 0.03); S.last.C = Cm; S.last.FeO = Fm; S.last.B = Bm; S.mC.push([tm, +Cm.toFixed(3)]);
      X.row([tm, +kwh().toFixed(0), "—", +Cm.toFixed(3), +Fm.toFixed(1), +Bm.toFixed(2)]); X.note(`Дээж: C ${nf(Cm, 3)} %, FeO ${nf(Fm, 1)} %, B ${nf(Bm, 2)}`); X.step(4); }
    setChart();
  }
  function tap() {
    const S = st; if (anim) return; if (S.tapped) return X.note("Хайлш гаргагдсан", true);
    if (S.nb < 2) return X.note("Хоёр сагсыг бүгдийг нь цэнэглэж хайлуулна", true);
    if (fMelt() < 0.98) return X.note(`Скрап бүрэн хайлаагүй (${nf(fMelt() * 100, 0)} %) — гаргах боломжгүй`, true);
    if (S.on) { S.on = false; X.act("pwr", { n: "Гүйдэл асаах", on: false }); }
    const mt = S.mL - HEEL, fm = +P.famn, MnF = S.Mn + fm * 0.75 * 0.9 / 10, CF = S.C + fm * 0.07 * 0.9 / 10, Tl = S.T - 30 - fm * 2;
    const sc = (v, a, b, w) => v >= a && v <= b ? 1 : clamp(1 - Math.min(Math.abs(v - a), Math.abs(v - b)) / w, 0, 1);
    const pts = [["T гаргалт", 25 * clamp(1 - Math.max(0, Math.abs(S.T - TAIM) - 20) / 40, 0, 1)], ["C гаргалт", 20 * sc(S.C, CW[0], CW[1], 0.05)], ["Mn (FeMn-ийн дараа)", 15 * sc(MnF, MNW[0], MNW[1], 0.3)],
      ["Шаар B", 15 * sc(B(), 1.8, 2.6, 0.6)], ["Эрчим хүч", 15 * clamp(1 - Math.max(0, kwh() - 420) / 100, 0, 1)], ["Металлын гарц", 10 * clamp((mt / S.mCh - 0.85) / 0.05, 0, 1)]];
    const sum = pts.reduce((a, p) => a + p[1], 0);
    S.res = { T: S.T, C: S.C, MnF, CF, Tl, B: B(), FeO: FeOp(), kwh: kwh(), y: mt / S.mCh, mt, el: S.el / S.mCh, o2: S.o2 / S.mCh, sum, pts };
    anim = { k: "tap", t: 0, done: false }; X.step(5);
  }
  function finishTap() {
    const S = st, r = S.res; S.tapped = true; S.Etap = r.mt * hL(r.T, r.C); S.mL = HEEL;   // гаргасан гангийн энтальпи балансад үлдэнэ
    X.result(`<b>Гаргалт: ${nf(r.mt, 1)} т ган, оноо ${nf(r.sum, 0)}/100.</b> T = ${nf(r.T, 0)} °C (зорилт 1630 ± 20), C = ${nf(r.C, 3)} % (0.05–0.12), FeMn-ийн дараа Mn = ${nf(r.MnF, 2)} %, C = ${nf(r.CF, 3)} %, шанаганд ≈ ${nf(r.Tl, 0)} °C. ` +
      `Шаар: B = ${nf(r.B, 2)}, FeO = ${nf(r.FeO, 1)} %. Цахилгаан ${nf(r.kwh, 0)} кВт·ц/т, O₂ ${nf(r.o2, 1)} Нм³/т, электрод ${nf(r.el, 2)} кг/т, металлын гарц ${nf(r.y * 100, 1)} %. ` +
      `<br>${r.pts.map((p) => `${p[0]}: ${nf(p[1], 0)}`).join(" · ")}${r.FeO > 32 ? "<br>FeO өндөр — O₂ хэт их, эсвэл нүүрстөрөгч шахалт бага: төмөр шаарт алдагдав." : ""}${r.kwh > 430 ? "<br>Эрчим хүч их — хөөсөрсөн шаар нумыг бүрхээгүй (B, FeO, C шахалтыг тохируул) эсвэл хэт халаасан." : ""}`);
    X.row([+(S.t / 60).toFixed(1), +r.kwh.toFixed(0), +r.T.toFixed(0), +r.C.toFixed(3), +r.FeO.toFixed(1), +r.B.toFixed(2)]);
    if (P.ch === "E") setChart();
  }
  /* ---- HMI ---- */
  function drawHMI() {
    const S = st, [Pw, U] = tapP();
    const L1 = [[`Шат ${Math.round(+P.tap)}: ${Pw} МВт, U₂ ${U} В`, "#e2e8f0"], [`Гүйдэлтэй ${nf(S.pon / 60, 1)} мин · нийт ${nf(S.t / 60, 1)} мин`, "#cbd5e1"], [`Цахилгаан ${nf(kwh(), 0)} кВт·ц/т`, "#7dffb2"],
      [`Хайлсан ${nf(fMelt() * 100, 0)} % · сагс ${S.nb}/2`, "#fde68a"], [`O₂ ${+P.o2} Нм³/мин · C ${+P.cinj} кг/мин`, "#cbd5e1"], [`T ≈ ${nf(S.T, 0)} °C (тооцоо)`, "#fca5a5"]];
    if (!drawKey(hmi.scr, `${L1.map((l) => l[0]).join("|")}|${S.tapped}|${S.on}|${nf(S.foam, 0)}|${nf(arcL(), 0)}|${S.tr.length}|${S.mT.length}`)) return;
    hmi.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "НУМАН ЗУУХ — HMI", 18, 26, { f: F(24, 800), c: "#93c5fd" }); txt(c, S.tapped ? "ГАРГАСАН" : S.on ? "ГҮЙДЭЛТЭЙ" : "ЗОГСОЛТ", W - 18, 26, { f: F(20, 800), c: S.on ? "#fbbf24" : "#94a3b8", a: "right" });
      L1.forEach(([s, col], i) => txt(c, s, 20, 70 + i * 34, { f: F(21, 700), c: col }));
      const y0 = 290; txt(c, "Хөөсөрсөн шаар / нумын урт", 20, y0, { f: F(18, 700), c: "#cbd5e1" });
      const la = arcL(), cv = clamp(S.foam / la, 0, 1); bar(c, 20, y0 + 16, W - 40, 22, cv, cv > 0.8 ? "#22c55e" : cv > 0.4 ? "#f59e0b" : "#ef4444");
      txt(c, `${nf(S.foam, 0)} / ${nf(la, 0)} мм (${nf(cv * 100, 0)} %)`, W / 2, y0 + 27, { f: F(17, 800), c: "#0b1220", a: "center" });
      gplot(c, 8, y0 + 48, W - 16, H - y0 - 54, [{ pts: S.tr.map((p) => [p[0], p[1]]), c: "#f87171", w: 2 }, { pts: S.mT, c: "#60a5fa", dots: 5, line: false }],
        { fs: 16, bg: "#0f172a", grid: "#1e293b", fg: "#94a3b8", lc: "#cbd5e1", yr: [1450, 1720], xl: "t, мин", yl: "T, °C", l: 50, b: 36, lines: [{ y: TAIM, c: "#22c55e" }] });
    });
  }
  /* ---- дүрслэл ---- */
  const lvl = () => 0.25 + 0.95 * Math.pow(clamp(st.mL / 112, 0, 1), 0.75);
  let tipY = 2.4, tilt = 0, ladF = 0, emA = 0;
  const g15 = gate(15), g5 = gate(5), _c = new T.Color();
  function place(dt) {
    const S = st, an = anim, f = fMelt(), Lv = lvl() - (an?.k === "tap" ? 0.75 * clamp((an.t - 1) / 4, 0, 1) * (S.mL - HEEL) / Math.max(1, S.mL) : 0);
    const thick = 0.03 + S.foam / 1000 * 0.55, base = fur.position.y;
    pBath.constant = base + Lv; pSlB.normal.set(0, 1, 0); pSlB.constant = -(base + Lv - 0.01); pSlT.constant = base + Lv + thick;
    const rS = rAt(BATH, Lv + thick); surf.position.y = Lv + thick; surf.scale.set(rS, 1, rS);
    const Tt = S.T; hotC(bathM.emissive, Tt - 420, glowK(Tt)); hotV(molM.uniforms.uC.value, Tt - 450, 1.05); molM.uniforms.uS.value = clamp(0.25 + S.foam / 500, 0, 1);
    slagM.emissiveIntensity = 0.25 + 0.5 * glowK(Tt);
    // электродын үзүүр: скраптай үед овоолгын дээд хэсэгт, хавтгай ваннд шаарын дотор
    const pile = S.mS > 0.5 ? lerp(2.6, Lv + 0.2, clamp(f * 1.4, 0, 1)) : Lv + thick * 0.4, gap = clamp(arcL() / 1000 * 0.9, 0.18, 0.42);
    const tgt = an?.k === "chg" ? 3.4 : S.on ? pile + gap : Math.max(tipY, pile + 0.9);
    tipY = lerp(tipY, tgt, 1 - Math.exp(-dt * 1.8));
    EL.forEach((g) => (g.position.y = tipY - 2.75));
    const arcOn = S.on && !an; arcs.forEach((a, i) => { a.visible = arcOn; a.position.set(EL[i].position.x, tipY - 2.75 - gap, EL[i].position.z); a.scale.y = gap; a.material.uniforms.uI.value = arcOn ? 0.9 : 0; });
    // сагс, дээвэр
    let sw = 0, lift = 0;
    if (an?.k === "chg") { const t = an.t; sw = ease(t / 0.8) * (t < 3.2 ? 1 : 1 - ease((t - 3.2) / 0.8)); lift = sw * 0.35;
      bask.visible = t > 0.6 && t < 3.4; bask.position.set(FX, lerp(9, FY + 3.2, ease((t - 0.8) / 0.8)) + ease((t - 2.4) / 0.8) * 6, 0);
      jaws.forEach((j, k) => (j.rotation.z = (k ? -1 : 1) * 1.2 * ease((t - 1.6) / 0.4))); }
    swing.rotation.y = -1.35 * sw; swing.position.y = 2.75 + lift;
    tilt = lerp(tilt, an?.k === "tap" && an.t < 5 ? -0.21 : 0, 1 - Math.exp(-dt * 3)); fur.rotation.z = tilt;
    probe.visible = an?.k === "probe"; if (probe.visible) { const u = Math.sin(Math.PI * clamp(an.t / 1.2, 0, 1)); probe.position.set(-4.6 + u * 1.6, 1.9 - u * 0.25, -0.3); }
    // шанага
    const ladLv = 0.12 + 1.45 * ladF; pLad.constant = ladLv; ladS.position.y = ladLv; const rl = lerp(0.6, 0.73, ladF); ladS.scale.set(rl, 1, rl); ladS.visible = ladF > 0.01;
    hotC(ladM.emissive, S.res ? S.res.Tl : 1600, 1); hotV(ladS.material.uniforms.uC.value, 1330, 1.05); ladS.material.uniforms.uS.value = 0.15;
    strm.visible = an?.k === "tap" && an.t > 1 && an.t < 5;
    if (strm.visible) { fur.updateMatrixWorld(); const p = ebt.getWorldPosition(_v); strm.position.set(p.x, p.y - 0.2, p.z); strm.scale.set(1, Math.max(0.1, p.y - 0.2 - ladLv - 0.05), 1); }
    potS.visible = S.foam > 350 && S.on; lance.visible = S.on && +P.o2 + +P.cinj > 0;
    scrM.emissiveIntensity = S.on ? 0.25 + 0.4 * f : 0.05 * clamp((S.T - 1300) / 300, 0, 1);
    pl.intensity = arcOn ? 1.6 * tapP()[0] / 66 : 0.25 * glowK(S.T);
    shellM.emissiveIntensity = 0;
  }
  const _v = new T.Vector3();
  function placeScrap() {
    const S = st, an = anim?.k === "chg" ? anim : null;
    for (let i = 0; i < NS; i++) {
      const p = SP[i]; let s = 0, y = p.y;
      if (p.b < S.nb) { const f = S.mChb[p.b] > 0 ? 1 - S.mSb[p.b] / S.mChb[p.b] : 1; s = clamp((p.thr - f) / 0.12, 0, 1); y = lerp(p.y, p.base, f * 0.6) - (1 - s) * 0.15; }
      if (an && p.b === an.b) { if (an.t < 1.6) { s = 1; y = 99; } else if (an.t < 2.3) { s = 1; y = p.y + 3.4 * (1 - ease((an.t - 1.6) / 0.7)); } }
      if (y > 50) s = 0;
      dmy.position.set(p.x, y, p.z); dmy.rotation.set(p.rx, p.ry, 0); dmy.scale.set(p.sx * s + 1e-4, p.sy * s + 1e-4, p.sz * s + 1e-4); dmy.updateMatrix(); scr.setMatrixAt(i, dmy.matrix);
    }
    scr.instanceMatrix.needsUpdate = true;
  }
  function sparks(dt) {
    const S = st; emA += dt * ((S.on && !anim ? 140 : 0) + (anim?.k === "tap" && anim.t > 1 && anim.t < 5 ? 160 : 0) + (S.on && +P.o2 > 0 ? 50 : 0));
    fur.updateMatrixWorld();
    while (emA >= 1) { emA -= 1; const r = Rv();
      if (anim?.k === "tap" && anim.t > 1 && anim.t < 5 && r < 0.6) { const p = ebt.getWorldPosition(_v); fx.emit(LX + (Rv() - 0.5) * 0.4, 1.9, 0.2 + (Rv() - 0.5) * 0.4, (Rv() - 0.5) * 3, 1 + Rv() * 3, (Rv() - 0.5) * 3, 0.6 + Rv() * 0.5, 0.05 + Rv() * 0.04); continue; }
      if (r < 0.75 && S.on) { const e = EL[(Rv() * 3) | 0]; _v.set(e.position.x, tipY - 0.3, e.position.z); swing.localToWorld(_v); fx.emit(_v.x, _v.y, _v.z, (Rv() - 0.5) * 6, 1 + Rv() * 4, (Rv() - 0.5) * 6, 0.35 + Rv() * 0.5, 0.04 + Rv() * 0.04); }
      else if (S.on) { _v.set(-1.25, lvl() + 0.1, 0.2); fur.localToWorld(_v); fx.emit(_v.x, _v.y, _v.z, (Rv() - 0.3) * 4, 1.5 + Rv() * 3, (Rv() - 0.5) * 4, 0.4 + Rv() * 0.4, 0.04 + Rv() * 0.03); }
    }
    fx.step(dt, 9.5, 0.6, 0.02);
  }

  const I = {
    title: "Цахилгаан нуман зуух (EAF): скрап хайлуулах, хөөсөрсөн шаар, масс-энергийн баланс, гаргалтын T ба C-д онох",
    goal: "Скрапын төрөл, масс, шохой, коксыг жинлэж <b>2 сагсаар цэнэглэх</b>; трансформаторын шат, <b>O₂ үлээлэг</b>, нүүрстөрөгч шахалтыг удирдаж скрапыг хайлуулах, <b>хөөсөрсөн шаараар</b> нумыг бүрхэж дулааныг ваннд өгөх; " +
      "T хэмжиж, дээж авч C, FeO, B = CaO/SiO₂-г хянах; <b>1630 ± 20 °C, C 0.05–0.12 %</b>-д гаргаж, FeMn-ээр Mn 0.5–1.0 %-д хүргэх, хувийн эрчим хүчийг (кВт·ц/т) бууруулах.",
    kit: ["100 т-ын нуман зуухны зүсэлттэй загвар: 3 графит электрод, усан хөргөлттэй дээвэр/панель, EBT цорго, шаарын цонх", "Трансформатор 80 МВА (5 шат)", "O₂ ба нүүрстөрөгч шахах жад", "Скрапын сагс 2 ш, жинлүүр", "Шохой, кокс, FeMn (HC)", "Дүрэх термопар, дээжлэгч", "Ган шанага, шаарын тогоо"],
    theory: "<p><b>Энергийн баланс</b> (1 т скрапаар): скрапыг 25 °C-ээс хайлуулж 1630 °C хүргэхэд ≈ 1.32 + 0.82·10⁻³·(T − T<sub>L</sub>) ГЖ/т ≈ 375–400 кВт·ц/т; ликвидус T<sub>L</sub> ≈ 1536 − 80·[C] °C. " +
      "Оролт: цахилгаан P·η<sub>нум</sub> + химийн (C → CO ≈ 6 МЖ/кг эффектив, Si → SiO₂ ≈ 26, Fe → FeO ≈ 4.5 МЖ/кг, CO-г дээд орон зайд шатаах). Гаралт: ган, шаар + шохой (≈ 1.8 МЖ/кг CaO), хана/хөргөлт, хий. Цахилгааны хувийн зарцуулалт ≈ 350–450 кВт·ц/т.</p>" +
      "<p><b>Нумын ашигт үйл:</b> скрапан «цооног» дотор η ≈ 0.8; хавтгай ваннд η ≈ 0.4 + 0.4·(h<sub>хөөс</sub>/L<sub>нум</sub>); нумын урт L ≈ U<sub>нум</sub> − 40 (мм), U<sub>нум</sub> ≈ 0.42·U₂. Урт нум (өндөр шат) хөөсөрсөн шааргүй бол хана, дээврийг шатаана.</p>" +
      "<p><b>Нүүрстөрөгч:</b> dC/dt = −min(1.07·η·Q<sub>O₂</sub>, k·([C] − C<sub>e</sub>)) — эхэндээ O₂-оор, [C] ≲ 0.2–0.3 %-д масс дамжуулалтаар хязгаарлагдана; үлдсэн O₂ төмрийг FeO болгож шаарт алдана. Шахсан C нь (FeO) + C → Fe + CO урвалаар FeO-г ангижруулж <b>CO-ийн бөмбөлгөөр шаарыг хөөсөрүүлнэ</b>.</p>" +
      "<p><b>Шаар:</b> B = CaO/SiO₂ ≈ 1.8–2.5, FeO ≈ 20–30 % үед сайн хөөсөрнө; SiO₂ — скрапын шороо, Si-ийн исэлдэлт, коксын үнс. MgO нь доторлогоог хамгаална. Ферросплав: HC FeMn (75 % Mn, 7 % C), шанаганд Mn-ийн гарц ≈ 90 %. Утгууд — сургалтын.</p>",
    safety: "Скрап чийгтэй, битүү сав (баллон, хоолой)-гүй байх — шингэн металлд ус орвол дэлбэрнэ. Цэнэглэх, электрод залгах үед гүйдэл тасалж, газардуулна; нумын хэт ягаан туяа, дуу чимээ (> 110 дБ)-нээс хамгаална. " +
      "Дээж, термопарыг зөвхөн хамгаалалтын хувцас, нүүрний халхавчтай авна; хөргөлтийн усны алдагдлыг (панель) хянаж, ус гоожвол шууд зогсооно. Гаргалтын үед шанаганы орчимд хүн байхгүй.",
    steps: ["Шихтийн тооцоо: скрапын төрөл, масс, шохой, кокс, FeMn-ийг тохируулна", "1-р сагсыг цэнэглэж гүйдэл асааж хайлуулна (цооног өрөмдөх → хайлуулах)", "2-р сагсыг цэнэглэж хайлуулалтыг дуусгана",
      "Хавтгай ванны үед O₂ ба нүүрстөрөгч шахаж хөөсөрсөн шаар үүсгэнэ (нумыг бүрхэх)", "T хэмжиж, дээж авч C, FeO, B-г шалгана", "Зорилтот T ба C-д хүрмэгц гаргаж, FeMn-ийг шанаганд нэмнэ"],
    params: [
      { k: "grade", n: "Скрапын төрөл", opts: Object.entries(SCR).map(([k, v]) => [k, v.n]), v: "hms" },
      { k: "scr", n: "Скрап (2 сагс нийт)", u: "т", min: 80, max: 125, step: 1, v: 105 },
      { k: "lime", n: "Шохой (CaO 92 %)", u: "кг/т", min: 15, max: 70, step: 1, v: 40 },
      { k: "coke", n: "Цэнэглэх кокс (1-р сагсанд)", u: "кг/т", min: 0, max: 25, step: 1, v: 10 },
      { k: "tap", n: "Трансформаторын шат (1–5)", min: 1, max: 5, step: 1, v: 4 },
      { k: "o2", n: "O₂ үлээлэг (жад)", u: "Нм³/мин", min: 0, max: 120, step: 5, v: 50 },
      { k: "cinj", n: "Нүүрстөрөгч шахах", u: "кг/мин", min: 0, max: 50, step: 1, v: 25 },
      { k: "famn", n: "FeMn (HC) шанаганд", u: "кг/т", min: 0, max: 15, step: 0.5, v: 8 },
      { k: "spd", n: "Хурдасгал", opts: [[30, "1 с = 30 с"], [60, "1 с = 1 мин"], [120, "1 с = 2 мин"]], v: 60 },
      { k: "ch", n: "График", opts: [["T", "Ванны T(t)"], ["C", "Ванны C(t)"], ["E", "Энергийн баланс"]], v: "T" },
    ],
    actions: [{ k: "chg", n: "Сагс цэнэглэх", pri: true, icon: "plus" }, { k: "pwr", n: "Гүйдэл асаах", icon: "zap" }, { k: "temp", n: "T хэмжих (термопар)", icon: "fire" }, { k: "samp", n: "Дээж авах", icon: "drop" }, { k: "tap", n: "Гаргах", icon: "play" }],
    chart: { x: "t, мин", y: "T, °C", type: "line", series: [{ n: "Ванны T (загвар)", c: "#dc2626" }, { n: "Термопар", c: "#2563eb" }] },
    cols: ["t, мин", "Э, кВт·ц/т", "T, °C", "C, %", "FeO, %", "B = CaO/SiO₂"],
    view: { pos: [1.2, 6.6, 15.5], target: [0.2, 2.6, 0] },
    reset() { st = fresh(); anim = null; pendOn = false; seed = newSeed(); R1 = rng(seed); Rv = rng(seed ^ 0x9e3779b9); tipY = 3.4; tilt = 0; ladF = 0; fx.clear(); X.result(null); X.act("pwr", { n: "Гүйдэл асаах", on: false }); setChart(); place(0.016); placeScrap(); drawHMI(); },
    onParam(k) {
      if (k === "ch") return setChart();
      if (["grade", "scr", "lime", "coke"].includes(k) && st.nb > 0) X.note(st.nb >= 2 ? "Шихт бүрэн цэнэглэгдсэн — дараагийн хайлшид хамаарна" : "Өөрчлөлт 2-р сагсанд хамаарна");
      if (k === "o2" || k === "cinj") X.step(3);
      drawHMI();
    },
    onAction(k) { if (k === "chg") charge(); else if (k === "pwr") power(); else if (k === "temp") probeAct("T"); else if (k === "samp") probeAct("S"); else if (k === "tap") tap(); },
    tick(dt, t) {
      dt = Math.min(dt, 0.05); const S = st;
      if (!S.tapped && anim?.k !== "tap") { let rem = dt * +P.spd; while (rem > 1e-6) { const h = Math.min(1, rem); step(h); rem -= h; } }
      if (anim) { anim.t += dt;
        if (anim.k === "chg" && !anim.done && anim.t >= 1.6) { anim.done = true; commitBasket(anim.b); }
        if (anim.k === "chg" && anim.t >= 4) { anim = null; if (pendOn) { pendOn = false; power(); } }
        else if (anim?.k === "probe" && !anim.done && anim.t >= 0.6) { anim.done = true; measure(anim.w); }
        else if (anim?.k === "probe" && anim.t >= 1.2) anim = null;
        else if (anim?.k === "tap") { ladF = clamp((anim.t - 1) / 4, 0, 1) * 0.92; if (anim.t >= 6) { anim = null; finishTap(); } } }
      arcs.forEach((a) => (a.material.uniforms.uT.value = t)); molM.uniforms.uT.value = t; ladS.material.uniforms.uT.value = t;
      place(dt); if (g15(dt)) placeScrap(); sparks(dt);
      if (g5(dt)) { drawHMI(); if (dirtyC && P.ch !== "E") { dirtyC = false; const L1 = S.tr[S.tr.length - 1]; if (L1) X.plot(0, L1[0], P.ch === "C" ? L1[2] : L1[1]); } }
      setL(lbl, S.tapped ? "Гаргасан" : S.on ? `${tapP()[0]} МВт · ${nf(kwh(), 0)} кВт·ц/т` : S.nb ? `Хайлсан ${nf(fMelt() * 100, 0)} %` : "Сагс цэнэглэ");
    },
    read() {
      const S = st, cov = clamp(S.foam / arcL(), 0, 1);
      return [["Хайлсан", nf(fMelt() * 100, 0), "%"], ["Ванн / скрап", `${nf(S.mL, 1)} / ${nf(S.mS, 1)}`, "т"], ["T ванн (тооцоо)", nf(S.T, 0), "°C"], ["Сүүлийн термопар", S.last.T == null ? "—" : nf(S.last.T, 0), "°C"],
        ["C (сүүлийн дээж)", S.last.C == null ? "—" : nf(S.last.C, 3), "%"], ["Цахилгаан (1 т цэнэгт)", nf(kwh(), 0), "кВт·ц/т"], ["Гүйдэлтэй хугацаа", nf(S.pon / 60, 1), "мин"],
        ["Шаар B / FeO", `${nf(B(), 2)} / ${nf(FeOp(), 1)} %`], ["Шаарын масс", nf(slagT(), 2), "т"], ["Хөөс / нумын урт", `${nf(S.foam, 0)} / ${nf(arcL(), 0)} мм (${nf(cov * 100, 0)} %)`],
        ["O₂ нийт", nf(S.o2 / Math.max(1, S.mCh), 1), "Нм³/т"], ["Электрод", nf(S.el / Math.max(1, S.mCh), 2), "кг/т"], ["Бүрхээгүй нумын энерги (хана, дээвэрт)", nf(S.mgo, 1), "МВт·ц"]];
    },
    busy: () => st.on || !!anim,
    snap: () => ({ s: Object.assign({}, st, { tr: st.tr.slice(-200) }), seed }),
    load(s) {
      if (!s || !s.s) return; const o = fresh(); st = numK(Object.assign(o, s.s), fresh()); const a2 = (v) => (Array.isArray(v) && v.length === 2 ? v : [0, 0]).map((x) => fin(+x, 0)); st.mSb = a2(s.s.mSb); st.mChb = a2(s.s.mChb);
      st.last = s.s.last && typeof s.s.last === "object" ? s.s.last : o.last;
      st.tr = Array.isArray(s.s.tr) ? s.s.tr : []; st.mT = Array.isArray(s.s.mT) ? s.s.mT : []; st.mC = Array.isArray(s.s.mC) ? s.s.mC : [];
      seed = +s.seed || seed; R1 = rng(seed); Rv = rng(seed ^ 0x9e3779b9); anim = null; ladF = st.tapped ? 0.92 : 0;
      if (st.tapped && !st.Etap && st.res) st.Etap = fin(+st.res.mt, 0) * hL(fin(+st.res.T, TAIM), fin(+st.res.C, 0.08));
      X.act("pwr", { n: st.on ? "Гүйдэл таслах" : "Гүйдэл асаах", on: st.on }); setChart(); placeScrap(); drawHMI();
    },
    dispose() { pnl.dispose(); },
  };
  shadow(fur); return I;
};

/* ======================= bf — Домна зуух ======================= */
M.bf = (X) => {
  const P = X.p, lo = LOW();
  const NFE = 945 / 55.85, WIND = 4200, CFIX = 0.875, LOSS = 560, SIK = 5;   // кмоль Fe/т ширэм; үлээлт Нм³/мин (≈ 3000 м³) — сургалтын
  // ---- загвар: доод бүсийн (≥ 950 °C) дулааны баланс (Рист), фурмын өмнөх адиабат дөлийн T (RAFT) ----
  function model(p, ocIn) {
    const Tb = +p.tb, e = +p.o2 / 100, w = +p.w, pci = +p.pci, g = +p.fe / 100, bas = +p.bas;
    const x = 0.21 + 0.79 * e, nO2 = x / 22.414, nN2 = (1 - x) / 22.414, nW = w / 18000, Cper = 12 * (2 * nO2 + nW), Vg1 = 22.414 * (nN2 + 2 * nO2 + 2 * nW);
    const Q = { comb: 2 * nO2 * 110.5, wat: nW * 131.3, bl: 1.406e-3 * (Tb - 25), cs: Cper * 1.34, gas: Vg1 * 1.295 };
    const a = Q.comb - Q.wat + Q.bl + Q.cs - Q.gas;                                   // 1 Нм³ үлээлтээс доод бүсэд үлдэх дулаан, МЖ
    const ore = 945 / (g * 0.995), sio = ore * (0.05 + (0.6 - g) * 0.6), alo = ore * 0.018, mgo = ore * 0.015;
    let Vb = 1000, coke = 380, rd = 0.4, slag = 300, D = {}, Dt = 0;
    for (let k = 0; k < 8; k++) {
      const H2 = pci * 0.0225 * 22.414 + Vb * nW * 22.414; rd = clamp(0.5 - 0.0012 * H2, 0.2, 0.52);
      const SiO2 = sio + coke * 0.11 * 0.55 + pci * 0.09 * 0.5 - SIK * 60 / 28; slag = (bas * SiO2 + SiO2 + alo + coke * 0.11 * 0.3 + pci * 0.09 * 0.3 + mgo) * 1.03;
      D = { dr: rd * 945 * 2.79 + rd * NFE * (22.414 * 1.295 - 12 * 1.34), si: SIK * 22.6 + SIK / 28 * 2 * 22.414 * 1.295 - SIK * 24 / 28 * 1.34, hm: 650, sl: slag * 0.7, loss: LOSS, pci: pci * (0.78 * 1.34 + 0.6 + 0.0225 * 22.414 * 1.295) };
      Dt = D.dr + D.si + D.hm + D.sl + D.loss + D.pci; Vb = Dt / a;
      coke = (Vb * Cper - 0.78 * pci + rd * NFE * 12 + SIK * 24 / 28 + 45) / CFIX;
    }
    const oc = ocIn ?? +p.oc, cokeA = ore / oc, dC = (cokeA - coke) * CFIX, dQ = dC * a / Cper;   // кокс илүү (+) / дутуу (−) → дулааны нөөц, МЖ/т
    const VbA = Math.max(500, Vb + Math.max(0, dC) / Cper), prod = WIND * 1440 / VbA;
    const pc = pci / VbA, nCO = 2 * nO2 + nW, nH2 = nW + pc * 0.0225, cC = nCO * 12 - pc * 0.78;
    const raft = 25 + (Q.comb - Q.wat + Q.bl + Math.max(0, cC) * 2.4 - pc * 0.6) / ((nCO + nN2) * 0.0336 + nH2 * 0.031);
    const si = clamp(0.5 + 0.35 * dQ / 24.6 / 10 + 0.0012 * (raft - 2150) - 0.5 * (bas - 1.15), 0.05, 2.5);
    const th = clamp(1500 + 0.25 * dQ / 1.2 + 0.08 * (raft - 2150), 1330, 1590);
    const LS = Math.pow(10, 1.6 + 1.6 * (bas - 1.15) + 0.003 * (th - 1500) + 0.25 * (si - 0.5)), s = (0.0065 * cokeA + 0.0004 * ore + 0.007 * pci) * 0.9 / (1000 + slag * LS) * 100;
    const nC = VbA * Cper / 12 + rd * NFE + 2 * SIK / 28, eta = Math.max(0, NFE * (1.5 - rd) - 0.4 * (pci * 0.0225 + VbA * nW)) / nC;
    const tTop = clamp(130 + 0.22 * (VbA - 950) + 1.2 * (cokeA - coke), 70, 380);
    return { ore, coke, cokeA, Vb, VbA, rd, slag, raft, si, th, s, LS, prod, eta, tTop, a, Cper, D, Dt, Q, dQ, oc, pci };
  }
  const OC0 = Math.round(((m) => m.ore / (m.coke + 4))(model({ tb: 1150, o2: 3, w: 15, pci: 120, fe: 58, bas: 1.15 }, 5)) / 0.05) * 0.05;

  /* ---- 3D: босоо зүсэлт (арын тал), давхарга, хийн урсгал, фурм, каупер, цутгах талбай ---- */
  const BX = -0.7, YT = 1.45, YS = 6.55, HC = YS - YT, NP = 8, NB = lo ? 420 : 950, NG = lo ? 300 : 650, R2 = rng(21);
  const INN0 = [[0.02, 0.45], [1.05, 0.45], [1.08, 1.45], [1.12, 1.55], [1.5, 2.45], [1.5, 2.95], [1.05, 6.55], [1.0, 6.6], [1.0, 7.05], [0.45, 7.45], [0.4, 7.55]];
  const OUT = [[0.02, 0.18], [1.4, 0.18], [1.42, 1.5], [1.6, 1.6], [1.86, 2.45], [1.86, 3.0], [1.32, 6.6], [1.25, 7.1], [0.55, 7.6], [0.5, 7.68]];
  const INN = []; for (let i = 0; i < INN0.length - 1; i++) { const [r0, y0] = INN0[i], [r1, y1] = INN0[i + 1], n = Math.max(1, Math.ceil(Math.abs(y1 - y0) / 0.12)); for (let k = 0; k < n; k++) INN.push([lerp(r0, r1, k / n), lerp(y0, y1, k / n)]); } INN.push(INN0[INN0.length - 1]);
  const bf = new T.Group(); X.add(bf, BX, 0, 0);
  bf.add(new T.Mesh(lathe(OUT, 40, Math.PI / 2, Math.PI), own(X, "#5b6573", { m: 0.5, r: 0.5, side: true })));
  const linG = lathe(INN, 40, Math.PI / 2, Math.PI), nV = linG.attributes.position.count, linC = new Float32Array(nV * 3); linG.setAttribute("color", new T.BufferAttribute(linC, 3));
  const lin = new T.Mesh(linG, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false })); bf.add(lin);
  X.tag(lin, "Доторлогоо: хийн температурын өнгөт зураглал (цэнхэр — хүйтэн, шар-цагаан — халуун)");
  bf.add(section(X, OUT, INN0, Math.PI / 2, Math.PI, X.mat("#9a5a36", { r: 0.85, side: 2 })));
  X.add(X.box(4.2, 0.2, 2.4, "#6b7280", { r: 0.8 }), BX, 0, -0.5);
  // давхаргууд (хүдэр — улаан хүрэн, кокс — хар), зөөлрөх-хайлах бүс, «үхсэн хүн», голомтын шингэн
  const buM = new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.85, flatShading: true });
  const bu = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), buM, NB); bu.frustumCulled = false; bf.add(bu); X.tag(bu, "Шихтийн давхарга: агломерат/бөөрөнцөр (хүрэн) ба кокс (хар) ээлжилж доош сууна");
  const BP = []; for (let i = 0; i < NB; i++) { const xn = R2() * 1.9 - 0.95, zm = Math.sqrt(Math.max(0, 0.9 - xn * xn)); BP.push({ p: (R2() * NP) | 0, f: R2(), xn, zn: -Math.pow(R2(), 1.6) * zm, sz: 0.5 + R2() * 0.5, rx: R2() * 6, ry: R2() * 6 }); }
  const czM = own(X, "#ff7a1a", { e: "#ff5a00", ei: 0.9, op: 0.35, side: true }), cz = new T.Mesh(lathe([[0.02, 1], [1, 0]], 32, Math.PI / 2, Math.PI), czM); bf.add(cz);
  X.tag(cz, "Зөөлрөх-хайлах бүс (урвуу V): хүдэр зөөлөрч хайлна, хий коксын «цонх»-оор гарна");
  const [dcv, dc] = canvas(128, 128); dc.fillStyle = "#1c1917"; dc.fillRect(0, 0, 128, 128); for (let i = 0; i < 90; i++) { dc.fillStyle = `rgba(${90 + R2() * 60},${80 + R2() * 50},${70 + R2() * 40},0.8)`; dc.beginPath(); dc.arc(R2() * 128, R2() * 128, 3 + R2() * 7, 0, TAU); dc.fill(); }
  const dTex = ctex(dcv); dTex.wrapS = dTex.wrapT = T.RepeatWrapping; dTex.repeat.set(4, 2);
  const dead = new T.Mesh(lathe([[1.0, 0.46], [0.98, 1.4], [0.6, 1.95], [0.02, 2.35]], 32, Math.PI / 2, Math.PI), own(X, "#a8a29e", { map: dTex, r: 0.9, side: true })); bf.add(dead);
  X.tag(dead, "«Үхсэн хүн» — голомтын коксон багана (ширэм, шаар түүгээр шүүрнэ)");
  const pHm = new T.Plane(new T.Vector3(0, -1, 0), 0), pSt = new T.Plane(new T.Vector3(0, -1, 0), 0), pSb = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const HEA = [[1.03, 0.47], [1.06, 1.45]];
  const hmM = new T.MeshStandardMaterial({ color: X.col("#ff9a4a"), emissive: X.col("#ff6a00"), emissiveIntensity: 1, side: T.DoubleSide, clippingPlanes: [pHm] }); bf.add(new T.Mesh(lathe(HEA, 32, Math.PI / 2, Math.PI), hmM));
  const slM = new T.MeshStandardMaterial({ color: X.col("#7c4a2a"), emissive: X.col("#ff5a14"), emissiveIntensity: 0.4, side: T.DoubleSide, clippingPlanes: [pSt, pSb] }); bf.add(new T.Mesh(lathe(HEA.map(([r, y]) => [r - 0.01, y]), 32, Math.PI / 2, Math.PI), slM));
  // фурм, тойрог хоолой, халуун агаарын шугам, каупер
  const tuy = new T.Group(); bf.add(tuy); const rwM = new T.MeshBasicMaterial({ color: X.col("#ffd27a"), transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const bus = new T.Mesh(new T.TorusGeometry(2.25, 0.13, 10, 32, Math.PI), X.mat("#78716c", { m: 0.5, r: 0.5 })); bus.rotation.x = Math.PI / 2; bus.rotation.z = Math.PI; bus.position.y = 1.95; tuy.add(bus);
  const RW = []; for (let k = 0; k < 6; k++) { const ph = Math.PI / 2 + (k + 0.5) * Math.PI / 6, sx = Math.sin(ph), sz = Math.cos(ph);
    const st = X.tube([[sx * 2.25, 1.95, sz * 2.25], [sx * 2.0, 1.7, sz * 2.0], [sx * 1.55, YT + 0.05, sz * 1.55], [sx * 1.15, YT, sz * 1.15]], 0.05, "#a8a29e", { r: 0.4, m: 0.5, seg: 12 }); tuy.add(st);
    const rw = new T.Mesh(new T.SphereGeometry(0.16, 12, 8), rwM); rw.position.set(sx * 0.95, YT, sz * 0.95); rw.scale.set(1.6, 0.8, 1); tuy.add(rw); RW.push(rw); }
  X.tag(bus, "Халуун үлээлтийн тойрог хоолой ба фурмууд (зэс, усан хөргөлттэй) — фурмын өмнө шаталтын бүс (raceway)");
  const stoves = new T.Group(); X.add(stoves, -5.6, 0, -1.6);
  [[0, 0], [1.75, -0.45]].forEach(([x, z]) => { const c = X.cyl(0.68, 0.68, 4.4, "#8b95a1", { m: 0.4, r: 0.55, seg: 24 }); c.position.set(x, 0, z); stoves.add(c); const dm = new T.Mesh(new T.SphereGeometry(0.68, 20, 10, 0, TAU, 0, Math.PI / 2), X.mat("#8b95a1", { m: 0.4, r: 0.55 })); dm.position.set(x, 4.4, z); stoves.add(dm); });
  stoves.add(X.tube([[0.3, 3.2, 0.3], [1.2, 3.0, 0.9], [2.2, 2.3, 1.5], [2.68, 1.95, 1.6]], 0.14, "#b45309", { r: 0.5, seg: 24 }));
  X.tag(stoves, "Халуун агаарын зуух (Каупер): галд тэсвэртэй торон дүүргэлтээр үлээлтийг 1000–1250 °C хүртэл халаана");
  // дээд хэсэг: хүлээн авах бункер, эргэдэг цорго, хийн гаргуур
  const chute = X.box(0.12, 0.05, 0.9, "#475569", { m: 0.6 }); chute.geometry.translate(0, 0, -0.45); chute.position.set(0, 7.35, 0); chute.rotation.x = 0.7; bf.add(chute); X.tag(chute, "Хонхгүй дээд төхөөрөмжийн эргэдэг цорго — хүдэр, коксыг цагираг давхаргаар асгана");
  const hop = new T.Mesh(lathe([[0.15, 0], [0.7, 0.8], [0.72, 1.3]], 20), X.mat("#57534e", { m: 0.4, side: 2 })); hop.position.y = 7.65; bf.add(hop);
  [[-0.7, -0.45], [0.7, -0.45]].forEach(([x, z]) => bf.add(X.tube([[x * 0.8, 7.2, z], [x * 1.1, 8.6, z * 0.5], [x * 0.3, 9.3, 0.0]], 0.13, "#64748b", { m: 0.5, seg: 16 })));
  // цутгах талбай: цорго, ховил, торпедо вагон
  const trough = X.box(2.6, 0.12, 0.34, "#3f3f46", { r: 0.7 }); X.add(trough, BX + 2.6, 0.4, 0.35);
  const runM = new T.MeshBasicMaterial({ color: X.col("#ffb050"), toneMapped: false }), run = new T.Mesh(new T.BoxGeometry(2.5, 0.03, 0.2), runM); X.add(run, BX + 2.6, 0.53, 0.35); run.visible = false;
  const tor = new T.Group(); X.add(tor, 3.1, 0, 1.1); const tb = X.cyl(0.55, 0.55, 2.4, "#52525b", { m: 0.5, r: 0.45, seg: 24 }); tb.rotation.z = Math.PI / 2; tb.position.set(2.1, 0.85, 0); tor.add(tb);
  [-0.5, 0.5].forEach((z) => { const rl = X.box(3.2, 0.06, 0.08, "#1f2937"); rl.position.set(0.9, 0.02, z); tor.add(rl); }); X.tag(tor, "Торпедо вагон — ширмийг ган хайлуулах цех рүү зөөнө");
  const fx = pfx(X, lo ? 300 : 600, { col: sparkCol });
  const GU = 32, gTab = new Float32Array(GU * 3);
  const gas = pfx(X, NG, { col: (u, k, q) => { const i = Math.min(GU - 1, (u * GU) | 0); q[0] = gTab[i * 3]; q[1] = gTab[i * 3 + 1]; q[2] = gTab[i * 3 + 2]; q[3] = 0.55 * (1 - u * 0.6); }, parent: bf });
  const pl = new T.PointLight(X.col("#ffb070"), 0.6, 6, 2); pl.position.set(0, 1.6, 0.4); bf.add(pl);
  const hmi = board(X, 3.2, 2.6, { px: 640, y: 0.9 }); X.add(hmi.g, 5.8, 0, -1.6, -0.42); X.tag(hmi.g, "Зуухны HMI: дулааны төлөв, өндрийн дагуух T, голомтын түвшин");
  X.label("Колошник", [BX + 1.3, 7.3, 0.1]); X.label("Шахт", [BX + 1.6, 4.8, 0.1]); X.label("Распар", [BX + 1.9, 2.75, 0.1]); X.label("Фурм", [BX + 2.6, 1.6, 0.2]); X.label("Горн", [BX + 1.6, 0.9, 0.2]); X.label("Каупер", [-4.8, 5.0, -1.8]);
  const lbl = X.label("", [BX, 8.3, 0.4], { cls: "big" });

  /* ---- төлөв ---- */
  let st, m0, seed = newSeed(), R1 = rng(seed), Rv = rng(seed ^ 0x51ed27);
  const fresh = () => ({ t: 0, sOff: 0, poc: new Array(NP).fill(+P.oc || OC0), last: new Array(NP).fill(0), si: 0.5, th: 1500, s: 0.03, hm: 120, sl: 40, tapH: false, tapS: false, nTap: 0, tr: [], warn: "", res: null, hmT: 0 });
  const fo = (oc) => (oc / 1.9) / (oc / 1.9 + 1 / 0.5);
  const tauR = (m) => 6.5 * 6000 / Math.max(1500, m.prod);
  const ocAt = (sv) => { for (let p = 0; p < NP; p++) { const s0 = (p * HC / NP + st.sOff) % HC; let d = sv - s0; if (d < 0) d += HC; if (d < HC / NP) return st.poc[p]; } return +P.oc; };
  const ocEff = () => ocAt(HC * 0.78);
  const lvlV = () => st.hm / 7.0 + st.sl / 2.6, CAP = 300;                          // голомтын шингэн, м³ (фурм хүртэл ≈ 300 м³ — сургалтын)
  function step(hh) {
    const S = st; m0 = model(P, ocEff());
    const k = 1 - Math.exp(-hh / 0.7); S.si += (m0.si - S.si) * k; S.th += (m0.th - S.th) * k; S.s += (m0.s - S.s) * k;
    const full = lvlV() > CAP, pr = m0.prod / 24 * (full ? 0.5 : 1) * hh;
    S.hm += pr; S.sl += pr * m0.slag / 1000;
    if (S.tapH) { const d = Math.min(S.hm, 420 * hh); S.hm -= d; S.hmT += d; S.sl = Math.max(0, S.sl - Math.min(S.sl, 420 * hh * m0.slag / 1000 * 1.1)); if (S.hm < 8) finishTap(); }
    if (S.tapS) { S.sl = Math.max(0, S.sl - 180 * hh); if (S.sl < 3) { S.tapS = false; X.act("slag", { on: false }); X.note("Шаар гарч дууслаа"); } }
    // давхарга доош суух: шинээр цэнэглэсэн хос давхарга одоогийн O/C-тай
    S.sOff += HC / tauR(m0) * hh;
    for (let p = 0; p < NP; p++) { const sp = (p * HC / NP + S.sOff) % HC; if (sp < S.last[p]) S.poc[p] = +P.oc; S.last[p] = sp; }
    S.t += hh;
    if (!S.tr.length || S.t - S.tr[S.tr.length - 1][0] >= 0.25) { S.tr.push([+S.t.toFixed(2), +S.si.toFixed(3), +S.th.toFixed(0), +m0.raft.toFixed(0), +S.s.toFixed(4)]); if (S.tr.length > 400) S.tr.shift(); dirty = true; }
    const w = full ? "full" : lvlV() > CAP * 0.85 ? "high" : S.si < 0.2 || S.th < 1420 ? "cold" : S.si > 1.0 || S.th > 1560 ? "hot" : m0.raft < 2000 ? "raftL" : m0.raft > 2350 ? "raftH" : "";
    if (w !== S.warn) { S.warn = w; const W = { full: "Голомт дүүрч шаар фурмд хүрлээ — үлээлтийг бууруулав, яаралтай ширэм гарга!", high: "Голомтын түвшин өндөр — ширэм гаргана уу", cold: "Зуух хөрч байна (Si, T буурав) — O/C-г бууруулж кокс нэм, эсвэл үлээлтийн T-г өсгө", hot: "Халуун горим — кокс илүүдсэн (Si өндөр): O/C-г өсгө", raftL: "RAFT бага (< 2000 °C): PCI эсвэл чийгийг бууруул, O₂, T_b-г өсгө", raftH: "RAFT өндөр (> 2350 °C): шихт «өлгөгдөх» эрсдэл — чийг эсвэл PCI нэм" }; if (w) X.note(W[w], w === "full" || w === "cold"); }
  }
  let dirty = false;
  function finishTap() {
    const S = st; S.tapH = false; X.act("tap", { on: false }); S.nTap++;
    const si = S.si * (1 + R1.g() * 0.04), s = S.s * (1 + R1.g() * 0.05), th = S.th + R1.g() * 5, m = m0;
    X.row([+S.t.toFixed(1), +(+P.oc).toFixed(2), +P.tb, +P.o2, +P.pci, Math.round(m.raft), Math.round(m.cokeA), +si.toFixed(2), +s.toFixed(3), Math.round(th), Math.round(m.prod)]);
    const sc = (v, a, b, wd) => v >= a && v <= b ? 1 : clamp(1 - Math.min(Math.abs(v - a), Math.abs(v - b)) / wd, 0, 1);
    const pts = [["Si", 25 * sc(si, 0.35, 0.65, 0.3)], ["S", 20 * (s <= 0.035 ? 1 : clamp(1 - (s - 0.035) / 0.03, 0, 1))], ["T ширэм", 20 * sc(th, 1480, 1520, 40)], ["RAFT", 20 * sc(m.raft, 2050, 2300, 120)], ["Түлшний зарцуулалт", 15 * clamp(1 - Math.max(0, m.cokeA + m.pci - 500) / 60, 0, 1)]];
    const sum = pts.reduce((a, p) => a + p[1], 0); S.res = sum;
    X.result(`<b>Ширэм гаргалт №${S.nTap}: ${nf(S.hmT, 0)} т, оноо ${nf(sum, 0)}/100.</b> Si = ${nf(si, 2)} % (0.35–0.65), S = ${nf(s, 3)} % (≤ 0.035), T = ${nf(th, 0)} °C (1480–1520). RAFT = ${nf(m.raft, 0)} °C, кокс ${nf(m.cokeA, 0)} + PCI ${nf(m.pci, 0)} = ${nf(m.cokeA + m.pci, 0)} кг/т (дулааны балансын шаардлага ${nf(m.coke, 0)} кг/т кокс), бүтээмж ${nf(m.prod, 0)} т/хон, η<sub>CO</sub> = ${nf(m.eta * 100, 1)} %.` +
      `<br>${pts.map((p) => `${p[0]}: ${nf(p[1], 0)}`).join(" · ")}${Math.abs(ocEff() - +P.oc) > 0.04 ? `<br>Анхаар: шинэ O/C = ${nf(+P.oc, 2)} давхаргууд зөөлрөх бүсэд хараахан хүрээгүй (одоо ${nf(ocEff(), 2)}) — ≈ ${nf(tauR(m) * 0.78, 1)} ц хоцрогдолтой.` : ""}`);
    S.hmT = 0; X.step(4);
  }
  /* ---- өндрийн дагуух хийн T ба өнгө ---- */
  const _c = [0, 0, 0];
  function Tz(y, m) {
    const ycz = 2.75 + 0.25 * clamp(m.dQ / 200, -1, 1), top = m.tTop, res = 950 + 0.1 * m.dQ;
    if (y <= YT) return lerp(st.th - 60, st.th, clamp((y - 0.45) / (YT - 0.45), 0, 1));
    if (y <= YT + 0.25) return lerp(st.th, m.raft, (y - YT) / 0.25);
    if (y <= ycz) return lerp(m.raft, 1250, ease((y - YT - 0.25) / (ycz - YT - 0.25)));
    const y1 = ycz + 0.9 - 0.4 * clamp(m.dQ / 200, -1, 1), y2 = YS - 0.9 + 0.3 * clamp((m.eta - 0.45) / 0.05, -1, 1);
    if (y <= y1) return lerp(1250, res, ease((y - ycz) / (y1 - ycz)));
    if (y <= y2) return res;
    return lerp(res, top, ease((y - y2) / Math.max(0.2, YS + 0.5 - y2)));
  }
  const pu = (Tc) => clamp((Tc - 80) / 2250, 0, 1);
  function colorLining() {
    const pos = linG.attributes.position, m = m0;
    for (let i = 0; i < nV; i++) { ramp(PALT, pu(Tz(pos.getY(i), m)), _c); linC[i * 3] = s2l(_c[0]); linC[i * 3 + 1] = s2l(_c[1]); linC[i * 3 + 2] = s2l(_c[2]); }
    linG.attributes.color.needsUpdate = true;
    for (let i = 0; i < GU; i++) { ramp(PALT, pu(Tz(YT + (i + 0.5) / GU * (YS - YT + 0.4), m)), _c); gTab[i * 3] = _c[0]; gTab[i * 3 + 1] = _c[1]; gTab[i * 3 + 2] = _c[2]; }
    const ycz = 2.75 + 0.25 * clamp(m.dQ / 200, -1, 1); cz.position.y = 2.35; cz.scale.set(1.45, ycz + 0.9 - 2.35, 1.45);
    RW.forEach((r) => { hotC(r.material.color, m.raft - 500, 1); r.scale.set(1.6 * (0.7 + 0.3 * clamp((m.raft - 1900) / 400, 0, 1.4)), 0.8, 1); });
  }
  const dmy = new T.Object3D(), cc = new T.Color(), oreC = X.col("#6b3a26"), cokeC = X.col("#1a1a1a");
  function placeBurden(withColor) {
    const S = st, m = m0, ycz = 2.75 + 0.25 * clamp(m.dQ / 200, -1, 1);
    for (let i = 0; i < NB; i++) {
      const b = BP[i], sp = (b.p * HC / NP + S.sOff) % HC, s = (sp + b.f * HC / NP) % HC, y = YS - s, isOre = b.f < fo(S.poc[b.p]);
      const rr = rAt(INN0, y) * 0.95, rho = Math.hypot(b.xn, b.zn), yc = ycz + 0.9 * (1 - rho) - 0.4;
      let sc = (isOre ? 0.075 : 0.11) * b.sz; if (isOre && y < yc) sc *= clamp((y - yc + 0.25) / 0.25, 0, 1); if (!isOre && y < YT + 0.05) sc = 0;
      dmy.position.set(b.xn * rr, y, b.zn * rr); dmy.rotation.set(b.rx, b.ry, 0); dmy.scale.setScalar(sc + 1e-4); dmy.updateMatrix(); bu.setMatrixAt(i, dmy.matrix);
      if (withColor) { if (isOre) { const Tg = Tz(y, m), u = clamp((Tg - 900) / 500, 0, 1); hotC(cc, 600 + u * 600, 1); cc.lerpColors(oreC, cc, u); } else cc.copy(cokeC); bu.setColorAt(i, cc); }
    }
    bu.instanceMatrix.needsUpdate = true; if (withColor && bu.instanceColor) bu.instanceColor.needsUpdate = true;
  }
  let gasA = 0, emA = 0;
  function effects(dt) {
    const S = st;
    gasA += dt * NG / 3.2;
    while (gasA >= 1) { gasA -= 1; const ph = Math.PI / 2 + Rv() * Math.PI, r = 0.9 * Math.sqrt(0.2 + 0.8 * Rv()), vy = 1.3 + Rv() * 0.8; gas.emit(Math.sin(ph) * r, YT + 0.05, Math.cos(ph) * r * 0.7, (Rv() - 0.5) * 0.3, vy, (Rv() - 0.5) * 0.15, (YS + 0.3 - YT) / vy, 0.07 + Rv() * 0.05); }
    gas.step(dt, 0, 0);
    run.visible = S.tapH; if (S.tapH) { emA += dt * 90; while (emA >= 1) { emA -= 1; fx.emit(BX + 1.5, 0.62, 0.35, 1 + Rv() * 2, 1 + Rv() * 2.5, (Rv() - 0.5) * 2, 0.5 + Rv() * 0.4, 0.05 + Rv() * 0.03); } }
    fx.step(dt, 9.5, 0.5, 0.05);
    const hy = 0.47 + 0.95 * clamp(S.hm / 7.0 / CAP, 0, 1), sy = hy + 0.95 * clamp(S.sl / 2.6 / CAP, 0.01, 1);
    pHm.constant = hy; pSb.constant = -hy; pSt.constant = Math.min(YT + 0.1, sy);
    hotC(hmM.emissive, S.th - 400, 1); slM.emissiveIntensity = 0.3 + 0.3 * clamp((S.th - 1400) / 150, 0, 1);
  }
  function drawHMI() {
    const S = st, m = m0;
    const L1 = [[`RAFT ${nf(m.raft, 0)} °C`, m.raft < 2000 || m.raft > 2350 ? "#f87171" : "#7dffb2"], [`Si ${nf(S.si, 2)} % · S ${nf(S.s, 3)} %`, S.si < 0.3 || S.si > 0.8 ? "#fbbf24" : "#e2e8f0"], [`T ширэм ${nf(S.th, 0)} °C`, "#fca5a5"],
      [`Кокс ${nf(m.cokeA, 0)} (шаардл. ${nf(m.coke, 0)}) кг/т`, "#e2e8f0"], [`Бүтээмж ${nf(m.prod, 0)} т/хон`, "#cbd5e1"], [`η_CO ${nf(m.eta * 100, 1)} % · T_дээд ${nf(m.tTop, 0)} °C`, "#cbd5e1"], [`O/C: цэнэг ${nf(+P.oc, 2)} · бүсэд ${nf(ocEff(), 2)}`, "#fde68a"]];
    if (!drawKey(hmi.scr, `${L1.map((l) => l[0]).join("|")}|${nf(S.t, 1)}|${nf(lvlV(), 0)}`)) return;
    hmi.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "ДОМНА ЗУУХ — HMI", 16, 24, { f: F(22, 800), c: "#93c5fd" }); txt(c, `t = ${nf(S.t, 1)} ц`, W - 16, 24, { f: F(18, 700), c: "#cbd5e1", a: "right" });
      L1.forEach(([s, col], i) => txt(c, s, 16, 60 + i * 29, { f: F(19, 700), c: col }));
      txt(c, "Голомтын түвшин", 16, 272, { f: F(17, 700), c: "#cbd5e1" }); const lv = lvlV() / CAP; bar(c, 16, 286, 240, 20, lv, lv > 0.85 ? "#ef4444" : lv > 0.6 ? "#f59e0b" : "#22c55e");
      txt(c, `${nf(lv * 100, 0)} %`, 136, 297, { f: F(16, 800), c: "#0b1220", a: "center" });
      const pts = []; for (let y = 0.5; y <= YS + 0.4; y += 0.15) pts.push([Tz(y, m), y]);
      gplot(c, W * 0.52, 48, W * 0.48 - 8, H - 60, [{ pts, c: "#fb923c", w: 3 }], { fs: 16, bg: "#0f172a", grid: "#1e293b", fg: "#94a3b8", lc: "#cbd5e1", xr: [0, 2400], yr: [0.4, 7.0], xl: "T хий, °C", yl: "өндөр, дм", l: 46, b: 36, xt: [0, 1000, 2000], yt: [1, 3, 5, 7], lines: [{ y: YT, n: "фурм", c: "#60a5fa" }] });
    });
  }
  function setChart() {
    X.plotClear(); const ch = P.ch, S = st;
    if (ch === "bal") { const D = m0.D, q = m0.Q, V = m0.Vb; X.chartCfg({ x: "Доод бүсийн дулаан (1 т ширэмд)", y: "МЖ/т", type: "line", series: [{ n: "" }], lines: [], xr: undefined, yr: undefined });
      X.bars([["C → CO", +(q.comb * V).toFixed(0), "#f59e0b"], ["Үлээлтийн дулаан", +(q.bl * V).toFixed(0), "#ef4444"], ["Коксын дулаан", +(q.cs * V).toFixed(0), "#78716c"], ["Шууд ангижрал", -Math.round(D.dr), "#2563eb"], ["Хий 950 °C", -Math.round(q.gas * V), "#0891b2"],
        ["Ширэм + шаар", -Math.round(D.hm + D.sl), "#dc2626"], ["Si, чийг, PCI", -Math.round(D.si + q.wat * V + D.pci), "#7c3aed"], ["Алдагдал", -LOSS, "#475569"]]); return; }
    if (ch === "raft") { const a = [], b = []; for (let tb = 900; tb <= 1300; tb += 25) { a.push([tb, +model(Object.assign({}, P, { tb }), +P.oc).raft.toFixed(0)]); b.push([tb, +model(Object.assign({}, P, { tb, pci: 0 }), +P.oc).raft.toFixed(0)]); }
      X.chartCfg({ x: "Үлээлтийн T, °C", y: "RAFT, °C", type: "line", series: [{ n: `PCI ${+P.pci} кг/т`, c: "#dc2626" }, { n: "PCI 0", c: "#94a3b8" }, { n: "Одоогийн горим", c: "#2563eb" }], lines: [{ y: 2050, n: "2050", c: "#16a34a" }, { y: 2300, n: "2300", c: "#16a34a" }], xr: undefined, yr: undefined });
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[+P.tb, +m0.raft.toFixed(0)]]); return; }
    if (ch === "coke") { const a = [], b = []; for (let pc = 0; pc <= 220; pc += 10) { const m = model(Object.assign({}, P, { pci: pc }), +P.oc); a.push([pc, +m.coke.toFixed(0)]); b.push([pc, +(m.coke + pc).toFixed(0)]); }
      X.chartCfg({ x: "PCI, кг/т", y: "кг/т ширэм", type: "line", series: [{ n: "Кокс (шаардлага)", c: "#1f2937" }, { n: "Түлш нийт (кокс + PCI)", c: "#f59e0b" }], lines: [], xr: undefined, yr: undefined });
      X.plotSet(0, a); X.plotSet(1, b); return; }
    const k = ch === "thm" ? 2 : 1;
    X.chartCfg({ x: "t, ц", y: ch === "thm" ? "T ширэм, °C" : "Si, %", type: "line", series: [{ n: ch === "thm" ? "T ширэм" : "Ширэмний Si", c: "#dc2626" }, { n: "O/C (зөөлрөх бүсэд) ×" + (ch === "thm" ? "300" : "0.1"), c: "#64748b" }],
      lines: ch === "thm" ? [{ y: 1480, n: "1480", c: "#16a34a" }, { y: 1520, n: "1520", c: "#16a34a" }] : [{ y: 0.35, n: "0.35", c: "#16a34a" }, { y: 0.65, n: "0.65", c: "#16a34a" }], xr: undefined, yr: undefined });
    X.plotSet(0, S.tr.map((p) => [p[0], p[k]]));
  }
  const g20 = gate(20), g5 = gate(5), g4 = gate(4);
  const I = {
    title: "Домна зуух: шихтийн давхарга, халуун үлээлт, коксын зарцуулалт, RAFT, ширэмний найрлага",
    goal: "Хүдэр/кокс харьцаа (O/C), халуун үлээлтийн T, O₂ баяжуулалт, чийг, нүүрсний тоосыг (PCI) өөрчилж <b>доод бүсийн дулааны баланс</b>-аар коксын шаардлагатай зарцуулалтыг тооцох; " +
      "<b>дөлийн онолын T (RAFT)</b>-ийг 2050–2300 °C, ширэмний <b>Si 0.35–0.65 %, S ≤ 0.035 %, T 1480–1520 °C</b>-д барих; давхарга доош суух хугацаагаар O/C-ийн нөлөө хэдэн цагаар хоцордгийг ажиглах.",
    kit: ["≈ 3000 м³ домна зуухны босоо зүсэлттэй загвар (колошник, шахт, распар, заплечик, горн)", "Халуун агаарын зуух (Каупер) 2 ш", "Фурм, тойрог хоолой, PCI шахалт", "Хонхгүй дээд төхөөрөмж", "Цутгах ховил, торпедо вагон", "Ширэм, шаарын дээж, термопар"],
    theory: "<p><b>Фурмын өмнөх шаталт:</b> 2C + O₂ → 2CO (−110.5 кЖ/моль CO), C + H₂O → CO + H₂ (+131 кЖ/моль). <b>RAFT</b> = 25 + (Q<sub>шат</sub> − Q<sub>ус</sub> + V·c·(T<sub>b</sub> − 25) + m<sub>C</sub>·h<sub>C,1500</sub> − Q<sub>PCI</sub>) / Σn<sub>i</sub>c<sub>p,i</sub> " +
      "(c<sub>p</sub>(CO, N₂) ≈ 33.6 Ж/(моль·К)). T<sub>b</sub> +100 °C → RAFT ≈ +60–70 °C; чийг +10 г/Нм³ → ≈ −50 °C; PCI +10 кг/т → ≈ −20 °C; O₂ +1 % → ≈ +45 °C.</p>" +
      "<p><b>Ристийн доод бүсийн баланс</b> (≥ 950 °C, 1 т ширэмд): V<sub>b</sub>·a = Q<sub>шууд ангижрал</sub> (r<sub>d</sub>·945·2.79 МЖ) + Q<sub>Si</sub> + Q<sub>ширэм</sub> (≈ 650) + Q<sub>шаар</sub> (≈ 0.7 МЖ/кг) + Q<sub>алдагдал</sub> + Q<sub>PCI</sub>, " +
      "a — 1 Нм³ үлээлтээс үлдэх дулаан (шаталт + үлээлтийн мэдрэгдэх дулаан + коксын дулаан − 950 °C-ийн хий). Кокс = (V<sub>b</sub>·C<sub>Нм³</sub> − C<sub>PCI</sub> + C<sub>шууд</sub> + C<sub>Si</sub> + 45 кг C<sub>ширэм</sub>)/0.875. r<sub>d</sub> ≈ 0.50 − 0.0012·H₂ (Нм³/т).</p>" +
      "<p><b>Дулааны төлөв:</b> цэнэглэсэн кокс (хүдэр/(O/C)) шаардлагаас их бол илүү дулаан Si-ийг ангижруулж (SiO₂ + 2C → Si + 2CO), ширмийг халаана; дутвал зуух хөрнө. Давхарга фурм хүртэл ≈ 6–8 ц сууна — O/C-ийн нөлөө хоцорно, харин T<sub>b</sub>, чийг, PCI хурдан нөлөөлнө.</p>" +
      "<p><b>Хүхэр:</b> L<sub>S</sub> = (S)/[S] нь суурьшил B₂ = CaO/SiO₂ ба T өсөхөд өснө; [S] = 0.9·S<sub>орох</sub>/(1000 + m<sub>шаар</sub>·L<sub>S</sub>). η<sub>CO</sub> = CO₂/(CO + CO₂) — шууд бус ангижралын үр ашиг. Тоонууд — сургалтын утга.</p>",
    safety: "Колошникийн хий (CO 20–25 %) маш хортой: хийн шинжлэгч, амьсгалын аппараттай ажиллана. Цоргыг нээх, хаахад (шавар буу, өрөм) халуун хувцас, нүүрний халхавч; ширэм, шаарын ховил чийггүй байх (уурын дэлбэрэлт). " +
      "Фурмын хөргөлтийн ус алдагдах, шаар фурмд хүрэхийг хянана — голомтын түвшинг тогтмол гаргалтаар барина. Каупер солих үед хавхлагын дараалал, түгжээг мөрдөнө.",
    steps: ["Шихтийн Fe, суурьшил B₂, O/C, үлээлтийн параметрүүдийг сонгоно", "RAFT 2050–2300 °C байхаар T_b, O₂, чийг, PCI-г тохируулна", "Дулааны баланс (график)-аар коксын шаардлагыг O/C-той харьцуулна", "8 ц гүйлгэж давхаргын хоцрогдлыг ажиглана", "Ширэм гаргаж Si, S, T-г шалгаж бүртгэнэ"],
    params: [
      { k: "oc", n: "Хүдэр/кокс харьцаа O/C", min: 3.5, max: 6.5, step: 0.05, v: OC0 },
      { k: "tb", n: "Халуун үлээлтийн T", u: "°C", min: 900, max: 1300, step: 10, v: 1150 },
      { k: "o2", n: "O₂ баяжуулалт", u: "%", min: 0, max: 10, step: 0.5, v: 3 },
      { k: "w", n: "Үлээлтийн чийг", u: "г/Нм³", min: 5, max: 50, step: 1, v: 15 },
      { k: "pci", n: "Нүүрсний тоос (PCI)", u: "кг/т", min: 0, max: 220, step: 5, v: 120 },
      { k: "fe", n: "Шихтийн Fe агуулга", u: "%", min: 52, max: 66, step: 0.5, v: 58 },
      { k: "bas", n: "Шаарын суурьшил B₂ (флюс)", min: 0.9, max: 1.4, step: 0.01, v: 1.15 },
      { k: "spd", n: "Хурдасгал", opts: [[5, "1 с = 5 мин"], [15, "1 с = 15 мин"], [30, "1 с = 30 мин"]], v: 15 },
      { k: "ch", n: "График", opts: [["si", "Ширэмний Si(t)"], ["thm", "Ширэмний T(t)"], ["raft", "RAFT — үлээлтийн T"], ["coke", "Кокс — PCI"], ["bal", "Доод бүсийн дулааны баланс"]], v: "si" },
    ],
    actions: [{ k: "tap", n: "Ширэм гаргах", pri: true, icon: "drop" }, { k: "slag", n: "Шаар гаргах", icon: "drop" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "skip", n: "8 цаг гүйлгэх", icon: "timer" }],
    chart: { x: "t, ц", y: "Si, %", type: "line", series: [{ n: "Ширэмний Si", c: "#dc2626" }] },
    cols: ["t, ц", "O/C", "T_b, °C", "O₂, %", "PCI, кг/т", "RAFT, °C", "Кокс, кг/т", "Si, %", "S, %", "T ширэм, °C", "Бүтээмж, т/хон"],
    view: { pos: [1.6, 5.2, 15.5], target: [-0.3, 3.7, 0] },
    reset() { st = fresh(); seed = newSeed(); R1 = rng(seed); Rv = rng(seed ^ 0x51ed27); m0 = model(P, ocEff()); st.si = m0.si; st.th = m0.th; st.s = m0.s; X.result(null); X.act("tap", { on: false }); X.act("slag", { on: false }); colorLining(); placeBurden(true); setChart(); drawHMI(); },
    onParam(k) {
      m0 = model(P, ocEff());
      if (k === "oc") { X.step(2); X.note(`Шинэ O/C ${nf(+P.oc, 2)} дараагийн давхаргуудаас эхэлнэ — зөөлрөх бүсэд ≈ ${nf(tauR(m0) * 0.78, 1)} ц-ийн дараа хүрнэ`); }
      if (["tb", "o2", "w", "pci"].includes(k)) X.step(1); if (["fe", "bas"].includes(k)) X.step(0);
      colorLining(); setChart(); drawHMI();
    },
    onAction(k) {
      const S = st;
      if (k === "tap") { if (S.tapH) return; if (S.hm < 40) return X.note("Голомтод ширэм хангалтгүй (≥ 40 т)", true); S.tapH = true; S.hmT = 0; X.act("tap", { on: true }); X.note("Цоргыг өрөмдөж нээв — ширэм торпедо вагон руу урсаж байна"); }
      else if (k === "slag") { if (S.tapS) return; if (S.sl < 10) return X.note("Шаар бага байна", true); S.tapS = true; X.act("slag", { on: true }); }
      else if (k === "rec") { const m = m0; X.row([+S.t.toFixed(1), +(+P.oc).toFixed(2), +P.tb, +P.o2, +P.pci, Math.round(m.raft), Math.round(m.cokeA), +S.si.toFixed(2), +S.s.toFixed(3), Math.round(S.th), Math.round(m.prod)]); X.step(2); }
      else if (k === "skip") { for (let i = 0; i < 160; i++) { step(0.05); if (!S.tapH && lvlV() > CAP * 0.6) { S.hm *= 0.3; S.sl *= 0.3; } } X.step(3); X.note("8 цаг гүйлгэв (энэ хугацаанд ердийн гаргалт хийгдсэн): шинэ давхаргууд зөөлрөх бүсэд хүрсэн"); colorLining(); placeBurden(true); setChart(); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.05); let rem = dt * +P.spd / 60;
      while (rem > 1e-9) { const h = Math.min(0.02, rem); step(h); rem -= h; }
      if (g20(dt)) placeBurden(g4(0.05)); effects(dt); chute.rotation.y += dt * 2.2;
      if (g5(dt)) { colorLining(); drawHMI(); if (dirty && (P.ch === "si" || P.ch === "thm")) { dirty = false; const L1 = st.tr[st.tr.length - 1]; X.plot(0, L1[0], P.ch === "thm" ? L1[2] : L1[1]); X.plot(1, L1[0], ocEff() * (P.ch === "thm" ? 300 : 0.1)); } }
      setL(lbl, `RAFT ${nf(m0.raft, 0)} °C · Si ${nf(st.si, 2)} %`);
    },
    read() {
      const S = st, m = m0;
      return [["RAFT", nf(m.raft, 0), "°C"], ["Үлээлт", nf(m.VbA, 0), "Нм³/т"], ["Кокс цэнэгт / шаардлага", `${nf(m.cokeA, 0)} / ${nf(m.coke, 0)}`, "кг/т"], ["Түлш нийт (кокс + PCI)", nf(m.cokeA + m.pci, 0), "кг/т"],
        ["Шууд ангижрал r_d", nf(m.rd, 2)], ["Ширэм Si / S", `${nf(S.si, 2)} / ${nf(S.s, 3)}`, "%"], ["Ширэмний T", nf(S.th, 0), "°C"], ["Шаар", nf(m.slag, 0), "кг/т"], ["L_S = (S)/[S]", nf(m.LS, 0)],
        ["Бүтээмж", nf(m.prod, 0), "т/хон"], ["η_CO", nf(m.eta * 100, 1), "%"], ["Колошникийн хий T", nf(m.tTop, 0), "°C"], ["O/C: цэнэг / зөөлрөх бүсэд", `${nf(+P.oc, 2)} / ${nf(ocEff(), 2)}`],
        ["Голомт: ширэм / шаар", `${nf(S.hm, 0)} / ${nf(S.sl, 0)}`, "т"], ["Хугацаа", nf(S.t, 1), "ц"]];
    },
    busy: () => true,
    snap: () => ({ s: Object.assign({}, st, { tr: st.tr.slice(-120) }), seed }),
    load(s) {
      if (!s || !s.s) return; const o = fresh(); st = numK(Object.assign(o, s.s), fresh()); st.poc = Array.isArray(s.s.poc) && s.s.poc.length === NP ? s.s.poc.map((v) => +v || OC0) : o.poc; st.last = Array.isArray(s.s.last) ? s.s.last.map((v) => +v || 0) : o.last;
      st.tr = Array.isArray(s.s.tr) ? s.s.tr : []; seed = +s.seed || seed; R1 = rng(seed); Rv = rng(seed ^ 0x51ed27); m0 = model(P, ocEff());
      X.act("tap", { on: st.tapH }); X.act("slag", { on: st.tapS }); colorLining(); placeBurden(true); setChart(); drawHMI();
    },
    dispose() { dTex.dispose(); },
  };
  shadow(stoves); shadow(tor); return I;
};

/* ======================= bof — Хүчилтөрөгчийн конвертер ======================= */
M.bof = (X) => {
  const P = X.p, lo = LOW();
  const HMC = 4.5, HMMN = 0.35, FB = 6.6;                                          // ширмийн C, Mn; хөөсний зөвшөөрөгдөх өндөр (чөлөөт өндөр), м
  const tgtC = () => +P.tgt, tgtT = () => (+P.tgt <= 0.06 ? 1665 : 1650);
  /* ---- загвар: нэг төлөв S-ийг h секундээр урагшлуулна (статик тооцоонд ч ашиглана) ---- */
  const init = (p) => { const hm = +p.hm, sc = +p.scr, mc = hm + sc;
    return { ph: "charged", t: 0, m: hm, C: HMC, Si: +p.si, Mn: HMMN, P: +p.php, T: +p.thm, mS: sc, mS0: sc, oreU: +p.ore, limeU: +p.lime * mc / 1000, CaO: 0.9, SiO2: 0.35, FeO: 0.6, MnO: 0.15, P2O5: 0.05, MgO: 1.6,   // үлдээсэн шаар + доломит шохой
      o2: 0, foam: 0, slop: 0, slopOn: false, reblow: 0, mc, E: { hm: hm * (1154 + 0.82 * (+p.thm - 1350)), c: 0, si: 0, fe: 0, mnp: 0, pc: 0, gas: 0, scr: 0, lime: 0, ore: 0, loss: 0, red: 0 } }; };
  const slagM = (S) => S.CaO + S.SiO2 + S.FeO + S.MnO + S.P2O5 + S.MgO;
  const feo = (S) => S.FeO / Math.max(0.2, slagM(S)) * 100, bas = (S) => S.CaO / Math.max(0.1, S.SiO2);
  const LP = (S) => Math.pow(10, 22350 / (S.T + 273) - 16 + 0.08 * S.CaO / Math.max(0.2, slagM(S)) * 100 + 2.5 * lg(Math.max(1, feo(S) * 0.777)));   // Хилигийн тэгшитгэл
  const PEQ = 0.4;                                                                  // бодит конвертер тэнцвэрийн L_P-ийн ≈ 40 %-д хүрнэ — сургалтын утга
  function step(S, h, p) {
    const q = +p.qo / 60 * h, u = clamp((+p.lh - 1.0) / 2.0, 0, 1), PCR = 0.06 + 0.12 * u, fFe = 0.02 + 0.08 * u, ign = clamp(S.t / 90, 0.25, 1), mk = S.m * 1000;
    let O = q * 0.985;                                                              // 1.5 % — тоос (Fe₂O₃)
    const dSi = Math.min(S.Si / 100 * mk * (1 - Math.exp(-h / 40)), O * 1.25 * 0.75 * S.Si / (S.Si + 0.05)); O -= dSi / 1.25;
    const fp = feo(S), dMn = Math.max(0, S.Mn - (0.06 + 0.22 * Math.exp(-fp / 12))) * (1 - Math.exp(-h / 150)) * S.m * 10; O -= dMn / 4.91;
    const oFe0 = Math.max(0, O) * fFe; O -= oFe0;                                    // жадны цохилтын бүсэд шууд Fe → FeO (зөөлөн үлээлэгт их)
    const kmt = (0.0115 + 0.0095 * +p.qo / 560) * (1.15 - 0.3 * u);                // C-ийн масс дамжуулалтын коэффициент, 1/с (C_крит ≈ 0.3 %) — сургалтын утга
    const dC = Math.max(0, Math.min(Math.max(0, O) / (1 + PCR) * 1.071 * ign * (1 - 0.6 * clamp(S.Si / 0.25, 0, 1)), kmt * h * S.m * 10 * Math.max(0, S.C - 0.025), S.C / 100 * mk * 0.999)); O -= dC / 1.071;
    const oPC = Math.min(Math.max(0, O), dC * PCR * 0.933); O -= oPC;
    const dFe = (oFe0 + Math.max(0, O)) * 5.0, dRed = Math.min(S.FeO * 1000, 0.003 * (1 - 0.5 * u) * S.FeO * 1000 * S.C / (S.C + 0.08) * h), dCr = Math.min(dRed * 12 / 72, Math.max(0, S.C / 100 * mk - dC));
    // P — Хилигийн тэнцвэр рүү
    const Ws = slagM(S) * 1000, Pt = S.P / 100 * mk + S.P2O5 * 1000 / 2.29, Peq = 100 * Pt / (mk + PEQ * LP(S) * Ws), dP = (S.P - Peq) * (1 - Math.exp(-h * 0.006 * (1.1 - 0.3 * u))) * S.m * 10;
    // шохой, хүдэр, скрап
    const dL = S.limeU * (1 - Math.exp(-h * 0.001 * (1 + fp / 12) * (S.T > 1400 ? 1 : 0.4) * (1 + 0.5 * u))), dO = S.oreU * (1 - Math.exp(-h * 0.01));
    const Tms = 1300 + 230 * clamp((1.2 - S.C) / 1.2, 0, 1), dmS = Math.min(S.mS, S.mS * 0.003 * Math.max(0, (S.T - Tms) / 120) * (1 + 0.4 * (1 - u)) * h), hl = 1400 + 0.82 * (S.T - 1650);
    // дулаан, МЖ
    const E = S.E, qc = dC * 11.1, qpc = dC * PCR * 23.6 * 0.6, qsi = dSi * 28, qfe = dFe * 4.8, qmp = dMn * 7 + Math.max(0, dP) * 24, qg = (dC + dCr) * 1.867 * 1.55e-3 * (S.T - 25);
    const qs = dmS * hl, ql = dL * 1800, qo = dO * 4500, qx = 2.0 * h, qr = dRed * 1.87;
    E.c += qc; E.pc += qpc; E.si += qsi; E.fe += qfe; E.mnp += qmp; E.gas += qg; E.scr += qs; E.lime += ql; E.ore += qo; E.loss += qx; E.red += qr;
    const Ct = S.m * 0.82 + slagM(S) * 1.2 + 25;
    S.T = clamp(S.T + (qc + qpc + qsi + qfe + qmp - qg - qs - ql - qo - qx - qr) / Ct, 1150, 1850);
    // найрлага, масс
    const mN = S.m + dmS - (dC + dCr + dSi + dMn + Math.max(0, dP) + dFe + q * 0.015 * 5) / 1000 + dRed * 56 / 72 / 1000;
    S.C = Math.max(0.02, (S.C * S.m - (dC + dCr) / 10 + dmS * 0.1) / mN); S.Si = Math.max(0, (S.Si * S.m - dSi / 10) / mN); S.Mn = Math.max(0.02, (S.Mn * S.m - dMn / 10 + dmS * 0.4) / mN); S.P = Math.max(0.002, (S.P * S.m - dP / 10 + dmS * 0.015) / mN);
    S.m = mN; S.mS -= dmS;
    S.SiO2 += dSi * 60 / 28 / 1000; S.MnO += dMn * 71 / 55 / 1000; S.P2O5 += dP * 2.29 / 1000; S.FeO = Math.max(0.02, S.FeO + (dFe * 72 / 56 - dRed) / 1000 + dO * 0.9); S.oreU -= dO; S.limeU -= dL; S.CaO += dL * 0.92;
    // хөөс: h ≈ Σ·j (хөөсний индекс × CO-ийн гадаргын хурд); Σ нь FeO (15–25 %), уусаагүй шохой (зуурамтгай), шаарын хэмжээ, фурмын өндрөөс
    const gco = (dC + dCr) / h, phi = Math.exp(-(((fp - 18) / 10) ** 2)) * (0.6 + 0.4 * clamp(S.limeU / (S.limeU + S.CaO + 0.01), 0, 1)) * Math.sqrt(slagM(S) / 11) * (0.7 + 0.7 * u);
    S.foam += (7.3 * phi * clamp(gco / 9, 0, 1.4) - S.foam) * (1 - Math.exp(-h / 20));
    if (S.foam > FB && !S.slopOn) { S.slopOn = true; S.slop++; S.m -= 0.3; S.FeO *= 0.9; S.CaO *= 0.92; S.SiO2 *= 0.92; S.slopNew = true; } else if (S.foam < FB - 0.6) S.slopOn = false;
    S.o2 += q; S.t += h; S.rC = gco;
  }
  // статик шихтийн тооцоо: зорилтот C хүртэл үлээхэд T_эцсийн = T_зорилт болох скрап (хоёртын хайлт)
  function plan() {
    const run = (scr, lime) => { const p = Object.assign({}, P, { scr, lime }), S = init(p); let n = 0; while (S.C > tgtC() && n++ < 2400) step(S, 1, p); return S; };
    let lime = +P.lime, a = 0, b = 45, S = null;
    for (let it = 0; it < 2; it++) {
      a = 0; b = 45; for (let k = 0; k < 16; k++) { const mid = (a + b) / 2; S = run(mid, lime); if (S.T > tgtT()) a = mid; else b = mid; }
      const sio = (+P.hm * +P.si * 10 * 60 / 28 + 350) / 1000; lime = clamp(Math.round((3.5 * sio - 0.9) / 0.92 / (+P.hm + (a + b) / 2) * 1000), 30, 90);
    }
    const scr = clamp(Math.round((a + b) / 2), 0, 45); S = run(scr, lime);
    return { scr, lime, o2: S.o2, t: S.t, T: S.T, P: S.P, feo: feo(S), B: bas(S) };
  }

  /* ---- 3D: хазайдаг конвертер (зүсэлт), фурм-жад, утааны юүлүүр, дөл, шанага, цэнэглэх ---- */
  const CX = -1.0, CY = 3.9, PH0 = Math.PI / 3, PHL = Math.PI * 4 / 3, R2 = rng(31), SCL = 0.42, TT = 1.45, TC = 1.05;   // 1 м ≈ 0.42 дм (загвар); гаргах/цэнэглэх хазайлт, рад
  const rot = (x, y, a, o) => { const c = Math.cos(a), s = Math.sin(a); o[0] = CX + x * c - y * s; o[1] = CY + x * s + y * c; return o; }, _p = [0, 0];
  const THE = [0.95 + 0.45 * Math.sin(0.95), 1.35 + 0.45 * Math.cos(0.95)];        // гаргах цоргоны гадна үзүүр (конвертерийн координат)
  const LT = rot(THE[0], THE[1], -TT, [0, 0])[0];                                    // гаргах үеийн шанагын x
  const OUT = [[0.02, -2.15], [0.9, -2.1], [1.38, -1.8], [1.5, -1.25], [1.5, 0.55], [1.12, 1.4], [0.72, 1.95], [0.7, 2.08]];
  const INN = [[0.02, -1.85], [0.82, -1.8], [1.18, -1.55], [1.24, -1.1], [1.24, 0.55], [0.92, 1.32], [0.55, 1.9], [0.55, 2.08]];
  const BTH = INN.map(([r, y]) => [Math.max(0.0005, r - 0.015), y]);
  const ves = new T.Group(); X.add(ves, CX, CY, 0);
  ves.add(new T.Mesh(lathe(OUT, 48, PH0, PHL), own(X, "#6b7280", { m: 0.55, r: 0.45, side: true })));
  ves.add(new T.Mesh(lathe(INN, 48, PH0, PHL), X.mat("#3f2a22", { r: 0.9, side: 2 })));
  ves.add(section(X, OUT, INN, PH0, PHL, X.mat("#8f5236", { r: 0.85, side: 2 })));
  X.tag(ves.children[0], "Конвертер (≈ 160 т): ган их бие, MgO–C тоосгон доторлогоо; цапфаар хазайна");
  const ring = new T.Mesh(new T.TorusGeometry(1.62, 0.13, 10, 40), X.mat("#374151", { m: 0.6, r: 0.4 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.15; ves.add(ring);
  [-1, 1].forEach((s) => { const pin = X.cyl(0.16, 0.16, 0.6, "#4b5563", { m: 0.7, r: 0.3 }); pin.rotation.x = Math.PI / 2; pin.position.set(0, 0.15, s * 1.95 - 0.3); ves.add(pin);
    if (s < 0) { const ped = X.box(0.7, CY + 0.15, 0.5, "#57534e", { r: 0.7 }); X.add(ped, CX, 0, -2.35); return; }
    // урд тулгуур — зүсэлтийг халхлахгүйн тулд нарийн A хүрээ
    [-1, 1].forEach((k) => { const L2 = Math.hypot(1.25, CY + 0.15), lg2 = X.cyl(0.09, 0.11, L2, "#57534e", { r: 0.7, seg: 12 }); X.add(lg2, CX - k * 1.25, 0, 2.3); lg2.rotation.z = -Math.atan2(1.25 * k, CY + 0.15); });
    const brg = X.box(0.42, 0.42, 0.4, "#44403c", { m: 0.4 }); X.add(brg, CX, CY - 0.06, 2.3); });
  const th = X.cyl(0.1, 0.12, 0.45, "#1f2937", { m: 0.5 }); th.rotation.z = -0.95; th.position.set(0.95, 1.35, 0); ves.add(th); X.tag(th, "Гаргах цорго (шааргүй гаргахын тулд шаар барих тагтай)");
  const pB = new T.Plane(new T.Vector3(0, -1, 0), 0), pFt = new T.Plane(new T.Vector3(0, -1, 0), 0), pFb = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const bathM = new T.MeshStandardMaterial({ color: X.col("#ff9a4a"), emissive: X.col("#ff6a00"), emissiveIntensity: 1, side: T.DoubleSide, clippingPlanes: [pB] });
  ves.add(new T.Mesh(lathe(BTH, 48, PH0, PHL), bathM));
  const foamM = new T.MeshStandardMaterial({ color: X.col("#8a5a2b"), emissive: X.col("#ff7a1a"), emissiveIntensity: 0.45, roughness: 0.9, side: T.DoubleSide, clippingPlanes: [pFt, pFb], transparent: true, opacity: 0.93 });
  const foamMesh = new T.Mesh(lathe(BTH.map(([r, y]) => [Math.max(0.0005, r - 0.01), y]), 48, PH0, PHL), foamM); ves.add(foamMesh); X.tag(foamMesh, "Хөөсөрсөн шаар: CO-ийн бөмбөлөг + FeO; чөлөөт өндрөөс давбал ам руу халина");
  const molM = moltenMat(), surf = new T.Mesh(lathe([[0.0005, 0], [1, 0]], 48, PH0, PHL), molM); ves.add(surf);
  // хайлж буй скрап (ванн дотор, зүсэлтээр харагдана)
  const NSC = 28, scM = own(X, "#3b3b3f", { m: 0.6, r: 0.55, e: "#000000" }), scr = new T.InstancedMesh(new T.BoxGeometry(0.34, 0.12, 0.2), scM, NSC), _o = new T.Object3D(), _c = new T.Color();
  for (let i = 0; i < NSC; i++) { const y = -1.72 + R2() * 0.7, r = (rAt(INN, y) - 0.22) * Math.sqrt(R2()), a = PH0 + 0.2 + R2() * (PHL - 0.4);
    _o.position.set(Math.sin(a) * r, y, Math.cos(a) * r); _o.rotation.set(R2() * 3, R2() * 3, R2() * 3); _o.scale.setScalar(0.7 + R2() * 0.7); _o.updateMatrix(); scr.setMatrixAt(i, _o.matrix);
    _c.setHSL(0.07, 0.1, 0.05 + R2() * 0.07); scr.setColorAt(i, _c); }
  scr.frustumCulled = false; ves.add(scr); scr.visible = false; X.tag(scr, "Скрап: ширмэнд C-ийн диффузээр хайлна (хайлах T нь ванны C-ээс хамаарна)");
  // фурм-жад, тэрэг, хоолой; утааны юүлүүр
  const lance = new T.Group(); X.add(lance, CX, 0, 0);
  const lt = X.cyl(0.075, 0.075, 6.2, "#cbd5e1", { m: 0.8, r: 0.3, seg: 14 }); lance.add(lt); const tip = X.cyl(0.11, 0.09, 0.18, "#b87333", { m: 0.8, r: 0.3 }); tip.position.y = -0.1; lance.add(tip);
  const car = X.box(0.5, 0.45, 0.45, "#1e3a8a", { m: 0.4 }); car.position.y = 6.2; lance.add(car);
  [0.12, -0.12].forEach((z, i) => lance.add(X.tube([[0, 6.4, z], [0.6, 6.9, z * 3], [1.4, 7.2, z * 5]], 0.04, i ? "#1d4ed8" : "#dc2626", { seg: 12 })));
  X.tag(lt, "Усан хөргөлттэй O₂ фурм (жад): Лавалын хошуу, хэт авианы урсгал; өндрөөр хатуу/зөөлөн үлээлэг");
  const hood = new T.Group(); X.add(hood, CX, CY + 2.75, 0);
  hood.add(new T.Mesh(lathe([[1.15, 0], [0.95, 0.5], [0.85, 1.6]], 32), own(X, "#64748b", { m: 0.5, r: 0.5, side: true, map: null })));
  hood.add(X.tube([[0, 1.5, 0], [0, 2.3, -0.3], [-0.8, 3.0, -1.2], [-2.2, 3.2, -1.6]], 0.6, "#64748b", { m: 0.5, seg: 20 }));
  X.tag(hood, "Усан хөргөлттэй утааны юүлүүр (хормой) — CO-тэй хийг цэвэрлэгч рүү");
  const flM = flameMat([1.0, 0.95, 0.75], [1.0, 0.45, 0.12]), flame = bboard(flM, 1.2, 2.4); X.add(flame, CX, CY + 2.08, 0);
  const smM = smokeMat([0.42, 0.26, 0.15]), smoke = bboard(smM, 2.2, 3.4); smoke.renderOrder = 8; X.add(smoke, CX, CY + 2.6, 0);
  const pl = new T.PointLight(X.col("#ffb070"), 0, 9, 2); X.add(pl, CX, CY + 2.6, 0.8);
  // ган шанага (тэрэг дээр, гаргахад цоргоны доор ирнэ), ширмийн шанага ба скрапын хонхор (цэнэглэх)
  const LX = CX + 3.7, lad = new T.Group(); X.add(lad, LX, 0, 0);
  lad.add(X.box(2.0, 0.3, 1.5, "#334155", { m: 0.4 })); lad.add(new T.Mesh(lathe([[0.7, 0.3], [0.82, 1.45], [0.88, 1.52]], 32), X.mat("#52525b", { m: 0.55, r: 0.45, side: 2 })));
  [-0.7, 0.7].forEach((x) => { const w = X.cyl(0.16, 0.16, 1.6, "#1f2937", { m: 0.5, seg: 14 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.1, -0.8); lad.add(w); });
  const pL = new T.Plane(new T.Vector3(0, -1, 0), 0), ladM = new T.MeshStandardMaterial({ color: X.col("#ff9a4a"), emissive: X.col("#ff6a00"), emissiveIntensity: 1, side: T.DoubleSide, clippingPlanes: [pL] });
  lad.add(new T.Mesh(lathe([[0.62, 0.38], [0.76, 1.44]], 32), ladM)); X.tag(lad, "Ган шанага шилжүүлэх тэрэг дээр (гаргахад цоргоны доор ирнэ)");
  [-1, 1].forEach((z) => X.add(X.box(7.0, 0.05, 0.12, "#6b7280", { m: 0.8, r: 0.3 }), CX + 3.2, 0, z * 0.55));
  const hml = new T.Group(); X.add(hml, CX - 3.14, CY + 2.78, 0); hml.visible = false;
  hml.add(new T.Mesh(lathe([[0.6, 0], [0.75, 1.3], [0.8, 1.36]], 24), X.mat("#57534e", { m: 0.5, side: 2 }))); X.tag(hml, "Ширмийн шанага (кран)");
  const chute = X.box(1.6, 0.5, 1.0, "#44403c", { m: 0.4 }); X.add(chute, CX - 2.75, CY + 1.9, 0); chute.visible = false; X.tag(chute, "Скрапын хонхор (кран)");
  const cab1 = X.cyl(0.03, 0.03, 6, "#1f2937", { seg: 6 }), cab2 = X.cyl(0.03, 0.03, 6, "#1f2937", { seg: 6 }); X.add(cab1, CX - 2.75, CY + 1.9, 0); X.add(cab2, CX - 3.14, CY + 2.78, 0); cab1.visible = cab2.visible = false;
  const strM = new T.MeshBasicMaterial({ color: X.col("#ffb25a"), toneMapped: false }), strm = new T.Mesh(new T.CylinderGeometry(0.07, 0.09, 1, 10, 1, true), strM); strm.geometry.translate(0, -0.5, 0); X.add(strm); strm.visible = false;
  const fx = pfx(X, lo ? 600 : 1300, { col: sparkCol });
  const hmi = board(X, 3.2, 2.5, { px: 640, y: 0.85 }); X.add(hmi.g, 5.9, 0, -1.5, -0.42); X.tag(hmi.g, "Конвертерийн HMI: үлээлгийн явц, дэд жадны хэмжилт, хөөс");
  X.label("O₂ фурм", [CX + 0.35, CY + 4.7, 0]); X.label("Шанага", [LX, 2.1, 0.4]); X.label("Цапф", [CX + 1.85, CY + 0.15, 0.6]);
  const lbl = X.label("", [CX - 2.0, CY + 3.0, 1.0], { cls: "big" });

  /* ---- төлөв, үйлдэл ---- */
  let st, anim = null, seed = newSeed(), R1 = rng(seed), Rv = rng(seed ^ 0x2545f491), drift = 0, biasT = 0, dirty = false, pendBlow = false, mC = [], mT = [];
  const fresh = () => ({ ph: "empty", t: 0, m: 0, C: 0, Si: 0, Mn: 0, P: 0, T: 1300, mS: 0, mS0: 0, oreU: 0, limeU: 0, CaO: 0.6, SiO2: 0.3, FeO: 0.4, MnO: 0.05, P2O5: 0.03, MgO: 0.9, o2: 0, foam: 0, slop: 0, slopOn: false, reblow: 0, mc: 1, E: null, tr: [], meas: null, res: null, rC: 0 });
  const blowing = () => st.ph === "blow";
  function chargeAct() {
    if (anim) return; if (st.ph !== "empty") return X.note(st.ph === "tapped" ? "Хайлш гаргагдсан — «Эхнээс»-ээр шинэ хайлш" : "Конвертер цэнэглэгдсэн", true);
    anim = { k: "chg", t: 0, s1: false, s2: false }; X.step(1);
  }
  function blowAct() {
    const S = st; if (anim) { if (anim.k === "chg" && !pendBlow) { pendBlow = true; X.note("Цэнэглэж дуусмагц үлээлэг эхэлнэ"); } return; }
    if (S.ph === "empty") return X.note("Эхлээд скрап, ширэм цэнэглэ", true); if (S.ph === "tapped") return X.note("Хайлш гаргагдсан", true);
    if (S.ph === "blow") { S.ph = "stop"; X.act("blow", { n: "Дахин үлээх", on: false }); X.note(`Үлээлэг зогсов: ${nf(S.t / 60, 1)} мин, O₂ ${nf(S.o2 / S.mc, 1)} Нм³/т`); X.step(3); return; }
    if (S.ph === "stop") { S.reblow++; X.note("Дахин үлээлэг (reblow) — хугацаа, FeO, доторлогооны элэгдэл нэмэгдэнэ", true); }
    S.ph = "blow"; X.act("blow", { n: "Үлээлэг зогсоох", on: true }); X.step(2);
  }
  function subAct() {
    const S = st; if (anim) return; if (S.ph !== "blow" && S.ph !== "stop") return X.note("Хэмжилтийг үлээлгийн явцад (дэд жад) эсвэл зогсоосны дараа хийнэ", true);
    if (S.ph === "blow" && S.t < 240) return X.note("Дэд жадыг үлээлгийн 4-р минутаас хойш (≈ 70–85 %) оруулна", true);
    const Cm = Math.max(0.01, S.C * (1 + R1.g() * 0.03)), Tm = S.T + R1.g() * 4, tm = +(S.t / 60).toFixed(2); S.meas = { C: Cm, T: Tm, t: tm };
    mC.push([tm, +Cm.toFixed(3)]); mT.push([tm, Math.round(Tm)]); drift *= 0.3; biasT *= 0.3;
    X.row([tm, +(S.o2 / S.mc).toFixed(1), +Cm.toFixed(3), +(S.Si).toFixed(3), +(S.P).toFixed(4), Math.round(Tm), +feo(S).toFixed(1), +bas(S).toFixed(2)]);
    X.note(`${S.ph === "blow" ? "Дэд жад" : "Дээж"}: C = ${nf(Cm, 3)} %, T = ${nf(Tm, 0)} °C`); X.step(3); setChart();
  }
  function tapAct() {
    const S = st; if (anim) return; if (S.ph === "blow") return X.note("Эхлээд үлээлгийг зогсоо", true); if (S.ph !== "stop") return X.note(S.ph === "tapped" ? "Хайлш гаргагдсан" : "Үлээлэг хийгээгүй байна", true);
    const sc = (d, tol, w) => clamp(1 - Math.max(0, Math.abs(d) - tol) / w, 0, 1);
    const pts = [["C", 25 * sc(S.C - tgtC(), 0.02, 0.04)], ["T", 25 * sc(S.T - tgtT(), 15, 35)], ["P ≤ 0.020 %", 15 * clamp(1 - Math.max(0, S.P - 0.02) / 0.015, 0, 1)], ["FeO ≤ 25 %", 10 * clamp(1 - Math.max(0, feo(S) - 25) / 10, 0, 1)],
      ["Дахин үлээлэггүй", Math.max(0, 10 - 5 * S.reblow)], ["Халилтгүй", Math.max(0, 10 - 5 * S.slop)], ["Металлын гарц", 5 * clamp((S.m / S.mc - 0.86) / 0.04, 0, 1)]];
    S.res = { pts, sum: pts.reduce((a, p) => a + p[1], 0), C: S.C, T: S.T, P: S.P, Mn: S.Mn, feo: feo(S), B: bas(S), y: S.m / S.mc, o2: S.o2 / S.mc, t: S.t, m: S.m };
    anim = { k: "tap", t: 0 }; X.step(4);
  }
  function finishTap() {
    const S = st, r = S.res; S.ph = "tapped"; X.act("blow", { n: "Үлээлэг эхлүүлэх", on: false });
    X.result(`<b>Гаргалт: ${nf(r.m, 1)} т ган, оноо ${nf(r.sum, 0)}/100.</b> C = ${nf(r.C, 3)} % (зорилт ${tgtC()} ± 0.02), T = ${nf(r.T, 0)} °C (${tgtT()} ± 15), P = ${nf(r.P, 4)} %, Mn = ${nf(r.Mn, 2)} %. ` +
      `Шаар: FeO ${nf(r.feo, 1)} %, B = ${nf(r.B, 2)}. O₂ ${nf(r.o2, 1)} Нм³/т, үлээлэг ${nf(r.t / 60, 1)} мин, гарц ${nf(r.y * 100, 1)} %, дахин үлээлэг ${S.reblow}, халилт ${S.slop}.<br>${r.pts.map((p) => `${p[0]}: ${nf(p[1], 0)}`).join(" · ")}` +
      (r.T > tgtT() + 25 ? "<br>Хэт халсан — скрап эсвэл хүдэр (хөргөгч) нэм." : r.T < tgtT() - 25 ? "<br>Хүйтэн — скрапыг багасга (эсвэл Si өндөр ширэм, дахин үлээлэг)." : "") + (r.P > 0.02 ? "<br>P өндөр: шохой (CaO) нэмэх, фурмыг өндөрсгөж FeO-г өсгөх, T-г хэт өсгөхгүй байх." : ""));
    X.row([+(r.t / 60).toFixed(2), +r.o2.toFixed(1), +r.C.toFixed(3), +S.Si.toFixed(3), +r.P.toFixed(4), Math.round(r.T), +r.feo.toFixed(1), +r.B.toFixed(2)]); if (P.ch === "bal") setChart();
  }
  function ledger() {
    const S = st, E = S.E, z = !E || S.ph === "empty", k = z ? 0 : 1 / Math.max(1, S.mc), e = E || init(P).E, st1 = S.m * (1400 + 0.82 * (S.T - 1650)), sl = slagM(S) * (1.2 * (S.T - 25) + 100);
    return [["Ширмийн дулаан", +(e.hm * k).toFixed(0), "#94a3b8"], ["C → CO (+CO₂)", +((e.c + e.pc) * k).toFixed(0), "#f59e0b"], ["Si → SiO₂", +(e.si * k).toFixed(0), "#eab308"], ["Fe, Mn, P", +((e.fe + e.mnp) * k).toFixed(0), "#ef4444"],
      ["Ган (скрап орсон)", -Math.round(st1 * k), "#dc2626"], ["Шаар", -Math.round(sl * k), "#7c3aed"], ["Хий (CO, CO₂)", -Math.round(e.gas * k), "#0891b2"], ["Хүдэр (хөргөгч)", -Math.round(e.ore * k), "#475569"], ["Алдагдал, FeO ангижрал", -Math.round((e.loss + e.red) * k), "#64748b"]];
  }
  function setChart() {
    X.plotClear(); const ch = P.ch, tr = st.tr;
    if (ch === "bal") { X.chartCfg({ x: "Дулааны баланс (1 т цэнэгт)", y: "МЖ/т", type: "line", series: [{ n: "" }], lines: [], xr: undefined, yr: undefined }); X.bars(ledger()); return; }
    if (ch === "t") { X.chartCfg({ x: "t, мин", y: "T, °C", type: "line", series: [{ n: "Ванны T", c: "#dc2626" }, { n: "Дэд жад", c: "#2563eb" }], lines: [{ y: tgtT(), n: `Зорилт ${tgtT()} °C`, c: "#16a34a" }], xr: undefined, yr: undefined });
      X.plotSet(0, tr.map((p) => [p[0], p[4]])); X.plotSet(1, mT); return; }
    if (ch === "fe") { X.chartCfg({ x: "t, мин", y: "FeO, % · хөөс, м×5", type: "line", series: [{ n: "Шаарын FeO, %", c: "#b45309" }, { n: "Хөөсний өндөр ×5", c: "#7c3aed" }], lines: [{ y: FB * 5, n: "Чөлөөт өндөр (халилт)", c: "#e11d48" }], xr: undefined, yr: undefined });
      X.plotSet(0, tr.map((p) => [p[0], p[5]])); X.plotSet(1, tr.map((p) => [p[0], +(p[6] * 5).toFixed(2)])); return; }
    X.chartCfg({ x: "t, мин", y: "%", type: "line", series: [{ n: "C", c: "#0f766e" }, { n: "Si", c: "#2563eb" }, { n: "P ×10", c: "#e11d48" }, { n: "Дэд жад C", c: "#f59e0b" }], lines: [{ y: tgtC(), n: `C зорилт ${tgtC()}`, c: "#16a34a" }], xr: undefined, yr: undefined });
    X.plotSet(0, tr.map((p) => [p[0], p[1]])); X.plotSet(1, tr.map((p) => [p[0], p[2]])); X.plotSet(2, tr.map((p) => [p[0], +(p[3] * 10).toFixed(4)])); X.plotSet(3, mC);
  }
  const estC = () => st.C * (1 + drift), estT = () => st.T + biasT;
  function drawHMI() {
    const S = st;
    if (!drawKey(hmi.scr, `${S.ph}|${nf(S.t / 60, 1)}|${nf(S.o2 / S.mc, 1)}|${P.lh}|${P.qo}|${P.tgt}|${S.ph === "empty" ? "" : nf(estC(), 2) + nf(estT(), 0)}|${S.meas ? S.meas.t : ""}|${S.slop}|${S.reblow}|${nf(S.foam, 1)}|${S.tr.length}|${mC.length}`)) return;
    hmi.scr.set((c, W, H) => {
      c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
      txt(c, "КОНВЕРТЕР — HMI", 16, 24, { f: F(22, 800), c: "#93c5fd" }); txt(c, { empty: "ХООСОН", charged: "ЦЭНЭГЛЭСЭН", blow: "ҮЛЭЭЛЭГ", stop: "ЗОГСОЛТ", tapped: "ГАРГАСАН" }[S.ph], W - 16, 24, { f: F(19, 800), c: S.ph === "blow" ? "#fbbf24" : "#94a3b8", a: "right" });
      const L1 = [[`t = ${nf(S.t / 60, 1)} мин · O₂ ${nf(S.o2 / S.mc, 1)} Нм³/т`, "#e2e8f0"], [`Фурм ${nf(+P.lh, 1)} м · ${+P.qo} Нм³/мин`, "#cbd5e1"], [`Загвар: C ≈ ${S.ph === "empty" ? "—" : nf(estC(), 2)} % · T ≈ ${S.ph === "empty" ? "—" : nf(estT(), 0)} °C`, "#7dffb2"],
        [`Дэд жад: ${S.meas ? `C ${nf(S.meas.C, 3)} %, T ${nf(S.meas.T, 0)} °C` : "—"}`, "#fde68a"], [`Зорилт: C ${tgtC()} %, T ${tgtT()} °C`, "#93c5fd"], [`Халилт ${S.slop} · дахин үлээлэг ${S.reblow}`, S.slop ? "#f87171" : "#cbd5e1"]];
      L1.forEach(([s, col], i) => txt(c, s, 16, 62 + i * 31, { f: F(19, 700), c: col }));
      txt(c, "Хөөс / чөлөөт өндөр", 16, 262, { f: F(17, 700), c: "#cbd5e1" }); const fr = S.foam / FB; bar(c, 16, 276, W - 32, 20, fr, fr > 0.9 ? "#ef4444" : fr > 0.7 ? "#f59e0b" : "#22c55e");
      gplot(c, 6, 304, W - 12, H - 310, [{ pts: S.tr.map((p) => [p[0], p[1]]), c: "#34d399", w: 2 }, { pts: mC, c: "#fbbf24", dots: 5, line: false }], { fs: 16, bg: "#0f172a", grid: "#1e293b", fg: "#94a3b8", lc: "#cbd5e1", yr: [0, 4.6], xr: [0, 20], xl: "t, мин", yl: "C, %", l: 46, b: 36 });
    });
  }
  /* ---- дүрслэл ---- */
  const lvlL = (m) => -1.82 + 1.25 * Math.pow(clamp(m / 160, 0, 1.15), 0.8);
  let tilt = 0, lanceY = CY + 3.0, ladF = 0, emA = 0;
  const g5 = gate(5);
  function place(dt) {
    const S = st, an = anim, none = S.ph === "empty" || S.ph === "tapped", chg = an?.k === "chg";
    const liq = chg ? (an.s2 ? S.m : an.t > 2.5 ? +P.hm * clamp((an.t - 2.5) / 1.5, 0, 1) : 0) : an?.k === "tap" ? S.m * (1 - clamp((an.t - 1.5) / 3, 0, 1)) : none ? 0 : S.m;
    const scM0 = chg ? (an.t > 1.5 ? +P.scr : 0) : none ? 0 : S.mS, sF = chg ? (scM0 > 0 ? 1 : 0) : S.mS0 > 0 && !none ? S.mS / S.mS0 : 0, mv = liq + scM0 * 0.35;
    let tt = 0; if (an?.k === "chg") tt = an.t < 1.2 ? ease(an.t / 1.2) * TC : an.t < 4.0 ? TC : TC * (1 - ease((an.t - 4.0) / 1.0));
    if (an?.k === "tap") tt = an.t < 1.5 ? -ease(an.t / 1.5) * TT : an.t < 4.5 ? -TT : -TT * (1 - ease((an.t - 4.5) / 1.0));
    tilt = an ? tt : lerp(tilt, 0, 1 - Math.exp(-dt * 3)); ves.rotation.z = tilt;
    // ванны түвшин (дэлхийн y): босоо үед профайлаар, хэвтээ үед цилиндрийн сегментээр — хооронд нь sin²-ээр
    const L0 = lvlL(mv), fH = S.foam * SCL, s2 = Math.sin(tilt) ** 2, yW = lerp(CY + L0 * Math.cos(tilt), CY - 1.3 + 0.8 * Math.pow(clamp(mv / 160, 0, 1.1), 0.7), s2);
    pB.constant = liq > 0.5 ? yW : -99; pFb.constant = -(yW - 0.01); pFt.constant = yW + Math.max(0.02, fH);
    foamMesh.visible = liq > 0.5 && !an; surf.visible = liq > 0.5 && Math.abs(tilt) < 0.05;
    const rS = rAt(BTH, L0 + Math.max(0.02, fH)); surf.position.y = L0 + Math.max(0.02, fH); surf.scale.set(rS, 1, rS);
    scr.visible = sF > 0.02; if (scr.visible) { const k = Math.sqrt(sF); scr.scale.set(1, k, 1); scr.position.y = -1.72 * (1 - k); hotC(scM.emissive, S.T - 650 - 250 * k, 0.6); }
    hotC(bathM.emissive, S.T - 420, glowK(S.T)); hotV(molM.uniforms.uC.value, S.T - 450, 1.05); molM.uniforms.uS.value = clamp(0.35 + S.foam / 5, 0, 1); foamM.emissiveIntensity = 0.3 + 0.4 * clamp(S.rC / 9, 0, 1);
    // фурм
    const ly = blowing() && !an ? yW + 0.25 + +P.lh * SCL + Math.max(0, fH) * 0.1 : CY + 3.2; lanceY = lerp(lanceY, ly, 1 - Math.exp(-dt * 2.5)); lance.position.y = lanceY;
    const fI = blowing() && !an ? clamp(0.25 + S.rC / 8, 0, 1.4) * (S.slopOn ? 1.3 : 1) : 0; flM.uniforms.uI.value = fI; flame.visible = fI > 0.01; flame.scale.set(1.0 + 0.5 * fI, 1.6 + 2.0 * fI, 1);
    smM.uniforms.uI.value = blowing() && !an ? clamp(0.25 + (S.t < 180 ? 0.5 : 0) + (S.slopOn ? 0.6 : 0) + clamp((feo(S) - 18) / 20, 0, 0.5), 0, 1) : 0; smoke.visible = smM.uniforms.uI.value > 0.01;
    pl.intensity = fI * 1.4;
    // цэнэглэх, гаргах
    hml.visible = chg && an.t > 2.0 && an.t < 4.6; if (hml.visible) hml.rotation.z = -clamp((an.t - 2.1) / 0.5, 0, 1) * 1.6 * (an.t < 4.0 ? 1 : 1 - ease((an.t - 4.0) / 0.5));
    chute.visible = chg && an.t > 0.6 && an.t < 2.4 && +P.scr > 0; if (chute.visible) chute.rotation.z = -clamp((an.t - 1.0) / 0.5, 0, 1) * 0.8;
    cab1.visible = chute.visible; cab2.visible = hml.visible;
    const pourHM = hml.visible && an.t > 2.5 && an.t < 4.0, pourT = an?.k === "tap" && an.t > 1.5 && an.t < 4.5;
    strm.visible = pourHM || pourT;
    if (pourHM) { strm.position.set(CX - 1.8, CY + 1.94, 0); strm.scale.set(1.3, 0.95, 1.3); }
    if (pourT) { rot(THE[0], THE[1], tilt, _p); const yl = 0.38 + 1.06 * ladF; strm.position.set(_p[0], _p[1], 0); strm.scale.set(1, Math.max(0.2, _p[1] - yl), 1); }
    // шанагын тэрэг: гаргахад цоргоны доор ирээд буцна
    const lx = an?.k === "tap" ? (an.t < 1.4 ? lerp(LX, LT, ease(an.t / 1.4)) : an.t < 4.6 ? LT : lerp(LT, LX, ease((an.t - 4.6) / 0.9))) : LX; lad.position.x = lx;
    if (an?.k === "tap") ladF = clamp((an.t - 1.5) / 3, 0, 1) * 0.92; pL.constant = 0.38 + 1.06 * ladF; ladM.visible = ladF > 0.01; hotC(ladM.emissive, (S.res ? S.res.T : 1600) - 420, 1);
  }
  function effects(dt) {
    const S = st, an = anim, b = blowing() && !an, dry = feo(S) < 10 && S.t > 200;
    emA += dt * ((b ? 40 + (dry ? 160 : 0) + (S.slopOn ? 200 : 0) : 0) + (an?.k === "tap" && an.t > 1.5 && an.t < 4.5 ? 120 : 0) + (an?.k === "chg" && an.t > 2.5 && an.t < 4 ? 100 : 0));
    while (emA >= 1) { emA -= 1;
      if (an?.k === "tap") { fx.emit(lad.position.x + (Rv() - 0.5) * 0.5, 0.45 + 1.06 * ladF, (Rv() - 0.5) * 0.5, (Rv() - 0.5) * 3, 1 + Rv() * 3, (Rv() - 0.5) * 3, 0.5 + Rv() * 0.5, 0.05 + Rv() * 0.04); continue; }
      if (an?.k === "chg") { fx.emit(CX - 1.8 + (Rv() - 0.5) * 0.4, CY + 1.1, (Rv() - 0.5) * 0.4, (Rv() - 0.5) * 3, 1 + Rv() * 3, (Rv() - 0.5) * 3, 0.5 + Rv() * 0.4, 0.05 + Rv() * 0.03); continue; }
      const a = Rv() * TAU, sp = 2 + Rv() * (dry ? 6 : 3); fx.emit(CX + Math.cos(a) * 0.4, CY + 2.1, Math.sin(a) * 0.4, Math.cos(a) * sp * 0.6, 3 + Rv() * 4, Math.sin(a) * sp * 0.6, 0.6 + Rv() * 0.6, 0.05 + Rv() * 0.04);
    }
    fx.step(dt, 9.5, 0.4, 0.02);
  }

  const I = {
    title: "Хүчилтөрөгчийн конвертер (BOF): Si → C → P исэлдэлт, скрапаар хөргөх дулааны баланс, үлээлгийг зогсоох мөч",
    goal: "Ширэм, скрап, шохойн <b>цэнэгийг тооцож</b> (статик загвар), фурмын өндөр ба O₂ зарцуулалтаар <b>Si → C → P</b>-ийн исэлдэлтийг удирдах; C-ийн исэлдэлтийн 3 үе (эхлэл, O₂-оор хязгаарлагдах тогтмол хурд, масс дамжуулалтын үе), " +
      "Хилигийн тэгшитгэлээр P-ийн хуваарилалт, хөөсөрсөн шаар ба халилтыг ажиглах; дэд жадаар хэмжиж <b>зорилтот C ба T</b>-д онох мөчид үлээлгийг зогсоож гаргах.",
    kit: ["160 т конвертерийн зүсэлттэй загвар: цапфтай хазайлт, MgO–C доторлогоо", "Усан хөргөлттэй 5 хошуут O₂ фурм, тэрэг", "Утааны юүлүүр, хийн цэвэрлэгч", "Ширмийн шанага, скрапын хонхор", "Шохой, хүдэр (хөргөгч) бункер", "Дэд жад (sublance): C, T", "Ган шанага, тэрэг"],
    theory: "<p><b>Исэлдэлтийн дараалал:</b> эхэнд Si (≈ 28 МЖ/кг, хамгийн их дулаан) ба Mn, дараа нь C: [C] + ½O₂ → CO (≈ 11.1 МЖ/кг C, хэсэг нь CO₂ болж шатна — PCR). Үлдсэн O₂ төмрийг FeO болгоно; P-ийг шаарт шилжүүлнэ.</p>" +
      "<p><b>C-ийн хурд:</b> dC/dt = −min(1.07·η·Q<sub>O₂</sub>, k<sub>m</sub>·([C] − C<sub>e</sub>)) — I үе (Si ихтэй, хурд өсөх), II үе (O₂-оор хязгаарлагдах тогтмол хурд), III үе (C ≲ 0.3 %, масс дамжуулалт; FeO огцом өсөх). Фурм өндөр (зөөлөн үлээлэг) → FeO ↑, PCR ↑, хөөс ↑; нам (хатуу) → C хурд ↑, «хуурай» шаар, оч цацрал.</p>" +
      "<p><b>Фосфор (Хили):</b> lg((%P)/[%P]) = 22350/T − 16 + 0.08·(%CaO) + 2.5·lg(%Fe<sub>t</sub>); [P]<sub>e</sub> = P<sub>нийт</sub>/(W<sub>м</sub> + L<sub>P</sub>·W<sub>ш</sub>). Бага T, их CaO, FeO фосфоргүйжүүлэлтэд тустай.</p>" +
      "<p><b>Дулааны баланс:</b> ширмийн мэдрэгдэх дулаан + исэлдэлтийн дулаан = ган (≈ 1.40 ГЖ/т, 1650 °C) + шаар (≈ 2.0 ГЖ/т) + хий + алдагдал; илүүдлийг скрап (≈ 1.4 ГЖ/т), хүдэр (≈ 4.5 ГЖ/т) шингээнэ. Si +0.1 % ≈ скрап +1.5–2 %. Утгууд — сургалтын.</p>",
    safety: "Цэнэглэх скрап хуурай, битүү савгүй; ширэм цутгахад конвертерийн өмнө хүнгүй. Фурмын хөргөлтийн усны урсгал, даралт, буцах усны T-г тасралтгүй хянаж, ус алдагдвал O₂-г шууд хааж фурмыг өргөнө (ус + шингэн ган = дэлбэрэлт). " +
      "Хөөс хэт өсөх (халилт) үед O₂-г бууруулж фурмыг доошлуулна; CO-тэй утааны системийн нягтралыг шалгана. Гаргах, шаар асгахад хамгаалалтын хувцас, халхавч.",
    steps: ["Ширмийн жин, T, Si, P-ийг оруулж статик загвараар скрап, шохойг тооцно", "Скрап ба ширэм цэнэглэнэ", "Фурмын өндөр, O₂-оор үлээлэг эхлүүлж Si → C → P-ийн явцыг ажиглана", "Дэд жадаар C, T хэмжиж үлээлгийг зогсоох мөчийг сонгоно", "Хазайлгаж гаргаж үр дүнг (C, T, P, FeO) үнэлнэ"],
    params: [
      { k: "hm", n: "Ширэм", u: "т", min: 100, max: 150, step: 1, v: 132 },
      { k: "thm", n: "Ширмийн T", u: "°C", min: 1280, max: 1420, step: 5, v: 1340 },
      { k: "si", n: "Ширмийн Si", u: "%", min: 0.2, max: 1.0, step: 0.05, v: 0.45 },
      { k: "php", n: "Ширмийн P", u: "%", min: 0.06, max: 0.16, step: 0.01, v: 0.1 },
      { k: "scr", n: "Скрап", u: "т", min: 0, max: 45, step: 1, v: 24 },
      { k: "lime", n: "Шохой", u: "кг/т", min: 25, max: 90, step: 1, v: 40 },
      { k: "ore", n: "Хүдэр (хөргөгч)", u: "т", min: 0, max: 5, step: 0.5, v: 0 },
      { k: "lh", n: "Фурмын өндөр", u: "м", min: 1.0, max: 3.0, step: 0.1, v: 1.8 },
      { k: "qo", n: "O₂ зарцуулалт", u: "Нм³/мин", min: 400, max: 800, step: 10, v: 560 },
      { k: "tgt", n: "Зорилтот ган", opts: [[0.05, "Бага C: C 0.05 %, T 1665 °C"], [0.1, "Дунд C: C 0.10 %, T 1650 °C"]], v: 0.05 },
      { k: "spd", n: "Хурдасгал", opts: [[15, "1 с = 15 с"], [30, "1 с = 30 с"], [60, "1 с = 1 мин"]], v: 30 },
      { k: "ch", n: "График", opts: [["c", "Найрлага C, Si, P"], ["t", "Температур"], ["fe", "FeO ба хөөс"], ["bal", "Дулааны баланс"]], v: "c" },
    ],
    actions: [{ k: "plan", n: "Шихт тооцох (статик загвар)", icon: "check" }, { k: "chg", n: "Цэнэглэх (скрап + ширэм)", pri: true, icon: "plus" }, { k: "blow", n: "Үлээлэг эхлүүлэх", icon: "play" }, { k: "sub", n: "Дэд жадаар хэмжих (C, T)", icon: "eye" }, { k: "tap", n: "Хазайлгаж гаргах", icon: "drop" }],
    chart: { x: "t, мин", y: "%", type: "line", series: [{ n: "C", c: "#0f766e" }] },
    cols: ["t, мин", "O₂, Нм³/т", "C, %", "Si, %", "P, %", "T, °C", "FeO, %", "B"],
    view: { pos: [0.9, 6.4, 19.5], target: [0.6, 4.3, 0] },
    reset() { st = fresh(); anim = null; pendBlow = false; seed = newSeed(); R1 = rng(seed); Rv = rng(seed ^ 0x2545f491); drift = R1.g() * 0.12; biasT = R1.g() * 12; mC = []; mT = []; tilt = 0; ladF = 0; fx.clear(); X.result(null); X.act("blow", { n: "Үлээлэг эхлүүлэх", on: false }); setChart(); place(0.016); drawHMI(); },
    onParam(k) {
      if (k === "ch") return setChart();
      if (["hm", "thm", "si", "php", "scr", "lime", "ore"].includes(k) && st.ph !== "empty") X.note("Цэнэг аль хэдийн хийгдсэн — дараагийн хайлшид хамаарна");
      if (k === "lh" || k === "qo") X.step(2); if (k === "tgt") setChart(); drawHMI();
    },
    onAction(k) {
      if (k === "plan") { const r = plan(); X.setParam("scr", r.scr); X.setParam("lime", r.lime); X.step(0);
        X.result(`<b>Статик шихтийн тооцоо</b> (C → ${tgtC()} %, T → ${tgtT()} °C): скрап ≈ <b>${r.scr} т</b>, шохой ≈ <b>${r.lime} кг/т</b> (B ≈ 3.5); O₂ ≈ ${nf(r.o2, 0)} Нм³ (${nf(r.o2 / (+P.hm + r.scr), 1)} Нм³/т), үлээлэг ≈ ${nf(r.t / 60, 1)} мин; таамаг: T ≈ ${nf(r.T, 0)} °C, P ≈ ${nf(r.P, 4)} %, FeO ≈ ${nf(r.feo, 0)} %. Бодит явц загвараас зөрж болно — дэд жадаар шалга.`);
        if (st.ph !== "empty") X.note("Тооцоо дараагийн хайлшид хамаарна"); }
      else if (k === "chg") chargeAct(); else if (k === "blow") blowAct(); else if (k === "sub") subAct(); else if (k === "tap") tapAct();
    },
    tick(dt, t) {
      dt = Math.min(dt, 0.05); const S = st;
      if (anim) { anim.t += dt;
        if (anim.k === "chg") { if (!anim.s1 && anim.t >= 1.6) { anim.s1 = true; } if (!anim.s2 && anim.t >= 4.0) { anim.s2 = true; Object.assign(S, init(P), { tr: [], meas: null, res: null }); X.note(`Цэнэглэв: ширэм ${+P.hm} т (${+P.thm} °C), скрап ${+P.scr} т, шохой ${nf(S.limeU, 1)} т`); setChart(); } if (anim.t >= 5) { anim = null; if (pendBlow) { pendBlow = false; blowAct(); } } }
        else if (anim.k === "tap" && anim.t >= 5.5) { anim = null; finishTap(); } }
      if (S.ph === "blow" && !anim) { let rem = dt * +P.spd; while (rem > 1e-6) { const h = Math.min(1, rem); step(S, h, P); rem -= h; }
        if (S.slopNew) { S.slopNew = false; X.note("Шаар халилаа! Фурмыг доошлуул эсвэл O₂-г бууруул", true); }
        if (!S.tr.length || S.t / 60 - S.tr[S.tr.length - 1][0] >= 1 / 6) { S.tr.push([+(S.t / 60).toFixed(2), +S.C.toFixed(3), +S.Si.toFixed(3), +S.P.toFixed(4), Math.round(S.T), +feo(S).toFixed(1), +S.foam.toFixed(2)]); if (S.tr.length > 300) S.tr.shift(); dirty = true; }
        if (S.C <= 0.03 && S.t > 60) { S.ph = "stop"; X.act("blow", { n: "Дахин үлээх", on: false }); X.note("C хамгийн бага түвшинд хүрч автоматаар зогсов — хэт исэлдсэн (FeO өндөр)", true); } }
      flM.uniforms.uT.value = t; smM.uniforms.uT.value = t; molM.uniforms.uT.value = t;
      place(dt); effects(dt);
      if (g5(dt)) { drawHMI(); if (dirty && P.ch !== "bal") { dirty = false; const L1 = S.tr[S.tr.length - 1]; if (L1) { if (P.ch === "t") X.plot(0, L1[0], L1[4]); else if (P.ch === "fe") { X.plot(0, L1[0], L1[5]); X.plot(1, L1[0], +(L1[6] * 5).toFixed(2)); } else { X.plot(0, L1[0], L1[1]); X.plot(1, L1[0], L1[2]); X.plot(2, L1[0], +(L1[3] * 10).toFixed(4)); } } } }
      setL(lbl, S.ph === "blow" ? `C ≈ ${nf(estC(), 2)} % · ${nf(S.t / 60, 1)} мин` : { empty: "Цэнэглэ", charged: "Үлээлэг эхлүүл", stop: "Хэмжих / гаргах", tapped: "Гаргасан" }[S.ph]);
    },
    read() {
      const S = st, e = S.ph === "empty";
      return [["Төлөв", { empty: "хоосон", charged: "цэнэглэсэн", blow: "үлээлэг", stop: "зогссон", tapped: "гаргасан" }[S.ph]], ["Үлээлгийн хугацаа", nf(S.t / 60, 1), "мин"], ["O₂", e ? "—" : nf(S.o2 / S.mc, 1), "Нм³/т"],
        ["C (загвар, ±)", e ? "—" : nf(estC(), 2), "%"], ["T (загвар, ±)", e ? "—" : nf(estT(), 0), "°C"], ["Сүүлийн хэмжилт C / T", S.meas ? `${nf(S.meas.C, 3)} / ${nf(S.meas.T, 0)}` : "—"],
        ["Si / Mn / P", e ? "—" : `${nf(S.Si, 3)} / ${nf(S.Mn, 2)} / ${nf(S.P, 4)}`, "%"], ["Шаар: B / FeO", e ? "—" : `${nf(bas(S), 2)} / ${nf(feo(S), 1)} %`], ["L_P (Хили)", e ? "—" : nf(LP(S), 0)],
        ["Хөөс / чөлөөт өндөр", `${nf(S.foam, 1)} / ${FB}`, "м"], ["Скрап хайлсан", S.mS0 > 0 ? nf((1 - S.mS / S.mS0) * 100, 0) : "—", "%"], ["Халилт / дахин үлээлэг", `${S.slop} / ${S.reblow}`]];
    },
    busy: () => st.ph === "blow" || !!anim,
    snap: () => ({ s: Object.assign({}, st, { tr: st.tr.slice(-150) }), seed, drift, biasT, mC, mT }),
    load(s) {
      if (!s || !s.s) return; const o = fresh(); st = numK(Object.assign(o, s.s), fresh()); st.tr = Array.isArray(s.s.tr) ? s.s.tr : [];
      if (!["empty", "charged", "blow", "stop", "tapped"].includes(st.ph)) st.ph = "empty"; if (!st.E && st.ph !== "empty") st.E = init(P).E;
      seed = +s.seed || seed; R1 = rng(seed); Rv = rng(seed ^ 0x2545f491); drift = +s.drift || 0; biasT = +s.biasT || 0; mC = Array.isArray(s.mC) ? s.mC : []; mT = Array.isArray(s.mT) ? s.mT : []; anim = null; pendBlow = false; ladF = st.ph === "tapped" ? 0.92 : 0;
      X.act("blow", { n: st.ph === "blow" ? "Үлээлэг зогсоох" : st.ph === "stop" ? "Дахин үлээх" : "Үлээлэг эхлүүлэх", on: st.ph === "blow" }); setChart(); drawHMI();
    },
    dispose() {},
  };
  shadow(ves); shadow(lad); return I;
};

/* ======================= cast — Элсэн хэвэнд цутгах ======================= */
M.cast = (X) => {
  const P = X.p, lo = LOW();
  // 2D сечений тор: 60 × 45 нүд, Δx = 6 мм (360 × 270 мм). j = 0 — доод хайрцгийн ёроол. Хавтангийн гүн W = 100 мм (z).
  const NX = 60, NY = 45, N = NX * NY, DX = 0.006, W = 0.1, JP = 13, JT = NY - 1, FC = 0.7, LBL = 2, CD = 0.8, HS = (JT + 1 - 8) * DX + 0.04;
  const ALL = {   // шингэн/хатуугийн шугам, нягт, дулаан багтаамж, дулаан дамжуулалт, хайлалтын дулаан, агшилт β, шингэний агшилт β_l, Ниямагийн босго (сургалтын утга)
    st: { n: "Ган (0.3 % C)", s: "Ган", Tl: 1505, Ts: 1455, rho: 7300, cp: 750, k: 30, L: 270e3, b: 0.035, bl: 1.6e-4, ny: 1.0, hi: 1000, mu: 6e-3 },
    gi: { n: "Саарал ширэм (CE ≈ 3.9)", s: "Ширэм", Tl: 1200, Ts: 1145, rho: 7000, cp: 680, k: 40, L: 230e3, b: 0.008, bl: 1.5e-4, ny: 0.5, hi: 1000, mu: 5e-3 },
    al: { n: "A356 хөнгөн цагаан", s: "A356", Tl: 615, Ts: 555, rho: 2450, cp: 1050, k: 120, L: 389e3, b: 0.06, bl: 1.2e-4, ny: 0.3, hi: 1500, mu: 1.3e-3 } };
  const SAND = { k: 0.8, rc: 1.65e6 }, SLV = { k: 0.12, rc: 0.4e6 }, AIR = { k: 0.05, rc: 1.2e5 }, ES = Math.sqrt(SAND.k * SAND.rc), ESL = Math.sqrt(SLV.k * SLV.rc);
  const GR = { a: [2, 4, "1 : 2 : 4 (даралтгүй, өргөсгөсөн)"], b: [2, 2, "1 : 2 : 2 (даралтгүй)"], c: [1, 1, "1 : 1 : 1"], d: [0.8, 0.6, "1 : 0.8 : 0.6 (даралттай)"] };
  const typ = new Uint8Array(N), fil = new Uint8Array(N), mis = new Uint8Array(N), H = new Float64Array(N), dH = new Float64Array(N), Tt = new Float32Array(N), fs = new Float32Array(N), fsL = new Float32Array(N), TL = new Float32Array(N);
  const por = new Float32Array(N), dpd = new Float32Array(N), ny = new Float32Array(N), tf = new Float32Array(N), kc = new Float32Array(N), rc = new Float32Array(N), wz = new Float32Array(N), Vc = new Float32Array(N);
  const Gx = new Float32Array(N), Gy = new Float32Array(N), lab = new Int32Array(N), qu = new Int32Array(N);
  let A = ALL.st, ord = new Int32Array(0), G = null, S = null;   // G — геометр (тэжээгч), S — цутгалтын төлөв
  const isM = (c) => typ[c] >= 1 && typ[c] <= 3, met = (c) => isM(c) && fil[c] === 1, live = (c) => met(c) && por[c] < 1 && fs[c] < FC;
  const rcm = () => A.rho * A.cp, Hs = () => rcm() * (A.Ts - 25), Hl = () => rcm() * (A.Tl - 25) + A.rho * A.L;
  const Hm = (T) => rcm() * (T - 25) + A.rho * A.L * clamp((T - A.Ts) / (A.Tl - A.Ts), 0, 1);
  /* ---- геометр: шаталсан хавтан (зузаан 90 мм, нимгэн 36 мм), цутгуур, хөндлөн суваг, тэжээгч ---- */
  function geom(p) {
    A = ALL[p.al] || ALL.st; typ.fill(0); fil.fill(0); mis.fill(0); por.fill(0); dpd.fill(0); ny.fill(-1); fs.fill(0); fsL.fill(0); tf.fill(0);
    const rect = (i0, i1, j0, j1, t) => { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (i >= 0 && i < NX && j >= 0 && j < NY) typ[i + j * NX] = t; };
    rect(5, 24, 7, 21, 1); rect(25, 49, 7, 12, 1); rect(50, 56, 7, 9, 3); rect(55, 56, 10, JT, 3);
    const D = +p.rd, nD = Math.max(2, Math.round(D / 6)), slv = !!p.slv, pos = p.rp;
    let i0 = 0, i1 = -1, j0 = 0, j1 = -1;
    if (pos === "thick") { i0 = Math.round(14.5 - nD / 2 + 0.5); i1 = i0 + nD - 1; j0 = 22; }
    else if (pos === "thin") { i1 = 49; i0 = 50 - nD; j0 = 13; }
    if (pos !== "none") { j1 = Math.min(JT, j0 + Math.round(1.5 * nD) - 1); rect(i0, i1, j0, j1, 2);
      if (slv) for (let j = j0; j <= j1 + 1; j++) for (let i = i0 - 1; i <= i1 + 1; i++) { const c = i + j * NX; if (i >= 0 && i < NX && j < NY && typ[c] === 0) typ[c] = 4; } }
    const Dm = D / 1000, open = j1 === JT;
    for (let c = 0; c < N; c++) { const t = typ[c]; wz[c] = t === 1 ? W : t === 2 ? Math.PI / 4 * Dm : t === 3 ? 0.014 : 0; Vc[c] = DX * DX * wz[c];
      kc[c] = t === 4 ? SLV.k : isM(c) ? AIR.k : SAND.k; rc[c] = t === 4 ? SLV.rc : isM(c) ? AIR.rc : SAND.rc; H[c] = rc[c] * 0; }
    // дүүргэх дараалал: цутгуур (дээрээс), хөндлөн суваг, дараа нь хэвний хөндий доороос дээш (орох сувгийн талаас)
    const cav = []; for (let c = 0; c < N; c++) if (isM(c)) cav.push(c);
    const key = (c) => { const i = c % NX, j = (c / NX) | 0; if (typ[c] === 3) return i >= 55 && j >= 10 ? -1e6 + (NY - j) : -5e5 + (NX - i) + (9 - j) * 0.01; return j * 100 + (NX - i); };
    cav.sort((a, b) => key(a) - key(b)); ord = Int32Array.from(cav);
    for (let c = 0; c < N; c++) { updG(c); }
    // тэжээгч, хэмжилтийн цэгүүд
    const rcx = (i0 + i1) / 2, H3 = (j1 - j0 + 1) * 6;
    const tc = [14 + 14 * NX, 37 + 9 * NX, pos === "none" ? 50 + 8 * NX : Math.round(rcx) + Math.round((j0 + j1) / 2) * NX];
    let vC = 0, vR = 0, vG = 0; for (let c = 0; c < N; c++) { if (typ[c] === 1) vC += Vc[c]; else if (typ[c] === 2) vR += Vc[c]; else if (typ[c] === 3) vG += Vc[c]; }
    G = { D, nD, slv, pos, i0, i1, j0, j1, rcx, Hr: H3, open, tc, vC, vR, vG, al: p.al };
  }
  function kOf(c) { return isM(c) ? (fil[c] ? A.k : AIR.k) : kc[c]; }
  function gF(a, b) { const ka = kOf(a), kb = kOf(b), ri = (met(a) !== met(b)) && (met(a) || met(b)) ? 1 / A.hi : 0; return 1 / (0.5 / ka + 0.5 / kb + ri / DX); }
  function updG(c) { const i = c % NX, j = (c / NX) | 0;
    if (i < NX - 1) Gx[c] = gF(c, c + 1); if (i > 0) Gx[c - 1] = gF(c - 1, c); if (j < NY - 1) Gy[c] = gF(c, c + NX); if (j > 0) Gy[c - NX] = gF(c - NX, c); }
  function TofH(c) {
    if (!met(c)) { Tt[c] = 25 + H[c] / rc[c]; fs[c] = 0; return; }
    const h = H[c], a = Hs(), b = Hl();
    if (h <= a) { Tt[c] = 25 + h / rcm(); fs[c] = 1; } else if (h < b) { const u = (h - a) / (b - a); Tt[c] = A.Ts + u * (A.Tl - A.Ts); fs[c] = 1 - u; } else { Tt[c] = A.Tl + (h - b) / rcm(); fs[c] = 0; }
  }
  const pourQ = (p, lv) => { const ac = +p.ac * 1e-6, g = GR[p.gr] || GR.a, ach = Math.min(ac, ac * g[1]); const v = CD * Math.sqrt(2 * GW * Math.max(0.02, HS - lv)); return { q: ach * v, v, vg: ach * v / (ac * g[1]), vs: ach * v / ac }; };
  function fillCell(c, Tin) {
    let s = 0, n = 0, f = 0; const i = c % NX, j = (c / NX) | 0;
    for (let k = 0; k < 4; k++) { const d = k === 0 ? (i > 0 ? c - 1 : -1) : k === 1 ? (i < NX - 1 ? c + 1 : -1) : k === 2 ? (j > 0 ? c - NX : -1) : (j < NY - 1 ? c + NX : -1);
      if (d >= 0 && met(d) && por[d] < 1) { if (!n || Tt[d] > s) { s = Tt[d]; f = fs[d]; } n++; } }
    if (n === 0 && S.fi > 0) { mis[c] = 1; S.mis++; return; }
    if (n > 0 && f > 0.6) { mis[c] = 1; S.mis++; return; }                             // хамгийн шингэн хөрш ч хөлдсөн — урсгал зогсоно (дутуу цутгалт)
    const Tn = n ? 0.35 * Tin + 0.65 * s : Tin;                                        // ирж буй металл урсгалын замдаа хөрнө
    fil[c] = 1; H[c] = Hm(Tn); tf[c] = S.t; TofH(c); fsL[c] = fs[c]; TL[c] = Tt[c]; updG(c);
  }
  /* ---- энтальпийн арга: тодорхой (explicit) схем, Δt ≤ ρc·Δx²/(4k) ---- */
  function therm(h, p) {
    dH.fill(0);
    for (let j = 0; j < NY; j++) for (let i = 0, c = j * NX; i < NX - 1; i++, c++) { const q = Gx[c] * (Tt[c] - Tt[c + 1]); dH[c] -= q; dH[c + 1] += q; }
    for (let c = 0; c < N - NX; c++) { const q = Gy[c] * (Tt[c] - Tt[c + NX]); dH[c] -= q; dH[c + NX] += q; }
    const hTop = G.slv ? 40 : 200;
    for (let i = 0; i < NX; i++) { const a = i, b = i + JT * NX; dH[a] -= gb(a, 10) * (Tt[a] - 25); dH[b] -= gb(b, typ[b] === 2 && fil[b] ? hTop : 10) * (Tt[b] - 25); }
    for (let j = 0; j < NY; j++) { const a = j * NX, b = a + NX - 1; dH[a] -= gb(a, 10) * (Tt[a] - 25); dH[b] -= gb(b, 10) * (Tt[b] - 25); }
    const k2 = 1 / (DX * DX), sq = Math.sqrt(Math.PI);
    for (let c = 0; c < N; c++) {
      let d = dH[c] * k2;
      // 2.5D: z-чиглэлийн хоёр талын элс руу (хагас хязгааргүй элс: q = e·ΔT/√(πτ))
      if (met(c)) d -= 2 * (typ[c] === 2 && G.slv ? ESL : ES) * (Tt[c] - 25) / (sq * Math.sqrt(Math.max(1, S.t - tf[c])) * wz[c]);
      H[c] += d * h;
    }
    for (let c = 0; c < N; c++) TofH(c);
    S.t += h;
  }
  function gb(c, hb) { return 1 / (0.5 / kOf(c) + 1 / (hb * DX)); }
  function addNb(d, nc, qt) { if (lab[d] < 0 && live(d)) { lab[d] = nc; qu[qt++] = d; } return qt; }
  // тэжээгч/цутгуурын баганад дээш хатуурсан (хоосон биш) нүд байхгүй бол агаартай холбоотой (цорго дээрээс доош үүснэ)
  function openF(c) { for (let d = c + NX; d < N && typ[d] === typ[c]; d += NX) if (por[d] < 1 && lab[d] !== lab[c]) return false; return true; }
  // агшилтыг авах нүд: ил тэжээгч байвал түүний хамгийн дээд шингэн нүд (цорго), үгүй бол бүсийн хамгийн халуун нүд (дулааны төв → хөндий)
  function pick(qt) { let fc = -1, fj = -1, fd = 1e9, hc = -1, hT = -1;
    for (let k = 0; k < qt; k++) { const c = qu[k]; if (por[c] >= 1) continue; const j = (c / NX) | 0;
      if ((typ[c] === 2 || (typ[c] === 3 && c % NX >= 55)) && openF(c)) { const d = Math.abs((c % NX) - (typ[c] === 2 ? G.rcx : 55.5)); if (j > fj || (j === fj && d < fd)) { fj = j; fd = d; fc = c; } }
      if (Tt[c] > hT) { hT = Tt[c]; hc = c; } }
    return fc >= 0 ? fc : hc; }
  /* ---- тэжээлт: f_s < 0.7 шингэн бүсүүдийг холбоосоор ангилж, агшилтыг тэжээгчээс (цорго) эсвэл халуун цэгээс (хөндий) авна ---- */
  function feed() {
    lab.fill(-1); let nc = 0;
    for (let c0 = 0; c0 < N; c0++) {
      if (lab[c0] >= 0 || !live(c0)) continue;
      let qh = 0, qt = 0, dv = 0, carry = 0; qu[qt++] = c0; lab[c0] = nc;
      while (qh < qt) { const c = qu[qh++], i = c % NX, j = (c / NX) | 0;
        dv += (A.b * Math.max(0, fs[c] - fsL[c]) + A.bl * Math.max(0, TL[c] - Math.max(Tt[c], A.Tl))) * Vc[c]; carry += dpd[c]; dpd[c] = 0;
        if (i > 0) qt = addNb(c - 1, nc, qt); if (i < NX - 1) qt = addNb(c + 1, nc, qt); if (j > 0) qt = addNb(c - NX, nc, qt); if (j < NY - 1) qt = addNb(c + NX, nc, qt); }
      carry += dv;
      let tg = pick(qt), guard = 0;
      while (tg >= 0 && carry >= Vc[tg] * (1 - por[tg]) && guard++ < 40) { carry -= Vc[tg] * (1 - por[tg]); por[tg] = 1; tg = pick(qt); }
      if (tg >= 0) dpd[tg] += carry;
      nc++;
    }
    // Ниямагийн шалгуур Ny = G/√(dT/dt) — хатуурлын төгсгөлд; Ny < Ny_c бол бичил сүвшил
    const dtl = Math.max(0.5, S.t - S.tL);
    for (let c = 0; c < N; c++) {
      if (!met(c)) continue;
      if (dpd[c] > 0 && fs[c] >= FC) { por[c] = Math.min(1, por[c] + dpd[c] / Math.max(1e-12, Vc[c])); dpd[c] = 0; }
      if (ny[c] < 0 && fs[c] >= 0.98) {
        const i = c % NX, j = (c / NX) | 0, tx = (i < NX - 1 ? Tt[c + 1] : Tt[c]) - (i > 0 ? Tt[c - 1] : Tt[c]), ty = (j < NY - 1 ? Tt[c + NX] : Tt[c]) - (j > 0 ? Tt[c - NX] : Tt[c]);
        const g = Math.hypot(tx, ty) / (2 * DX * 1000), rate = Math.max(1e-3, (TL[c] - Tt[c]) / dtl), v = g / Math.sqrt(rate);
        ny[c] = fin(v, 0); if (por[c] < 1) por[c] = Math.min(1, por[c] + (1 - FC) * A.b * clamp(1 - ny[c] / A.ny, 0, 1));
      }
      fsL[c] = fs[c]; TL[c] = Tt[c];
    }
    S.tL = S.t;
  }
  // Чворинов: t = B·(V/A)², B = (π/4)·[ρ(L + c·ΔT)/(T_m − T₀)]² / (kρc)_элс
  function chv(p) {
    const a = ALL[p.al] || ALL.st, Tm = (a.Tl + a.Ts) / 2, B = Math.PI / 4 * (a.rho * (a.L + a.cp * (+p.sh + a.Tl - a.Ts)) / (Tm - 25)) ** 2 / (ES * ES);   // с/м² (L' = L + c·(ΔT + T_L − T_S))
    const D = +p.rd, Hr = G ? G.Hr : 1.5 * D, Ar = Math.PI * D * D / 4;
    const Mth = 1.08e6 / (60000 - (p.rp === "thick" ? Ar : 0)), Mtn = 5.4e5 / (44400 - (p.rp === "thin" ? Ar : 0)), fsl = p.slv ? 1.4 : 1, Mr = p.rp === "none" ? 0 : (Ar * Hr) / (Math.PI * D * Hr + Ar) * fsl;
    const t = (m) => B * (m / 1000) ** 2, Mc = p.rp === "thin" ? Mtn : Mth, Dreq = 1.2 * Mc / (0.214 * fsl);
    return { B, Bm: B / 60 / 1e4, Mth, Mtn, Mr, tth: t(Mth), ttn: t(Mtn), tr: t(Mr), ratio: Mr / Mc, Dreq };
  }

  /* ---- 3D: хоёр хайрцагтай элсэн хэв (зүсэлт), юүлүүр, шанага, термопар ---- */
  const U = DX * 10 * 1.8, MX0 = -4.4, MY0 = 0.12, GWd = NX * U, GHt = NY * U, ZB = (W / 2 + 0.06) * 18, YP = MY0 + JP * U, YT = MY0 + GHt;
  const cx = (i) => MX0 + (i + 0.5) * U, cy = (j) => MY0 + (j + 0.5) * U, R2 = rng(77);
  X.add(X.box(GWd + 1.0, 0.12, ZB + 0.6, "#8b6b47", { r: 0.8 }), MX0 + GWd / 2, 0, -ZB / 2);
  const cope = new T.Group(), drag = new T.Group(); X.add(cope); X.add(drag);
  const sandM = own(X, "#c9a66b", { r: 1 }), flM = X.mat("#475569", { m: 0.6, r: 0.4 });
  [[drag, MY0, YP], [cope, YP, YT]].forEach(([g, y0, y1]) => { const h = y1 - y0;
    const sb = new T.Mesh(new T.BoxGeometry(GWd, h, ZB - 0.02), sandM); sb.position.set(MX0 + GWd / 2, y0 + h / 2, -ZB / 2 - 0.02); g.add(sb);
    [-1, 1].forEach((s) => { const w = X.box(0.1, h, ZB + 0.06, flM); w.position.set(MX0 + GWd / 2 + s * (GWd / 2 + 0.05), y0, -ZB / 2); g.add(w);
      const lug = X.box(0.3, 0.16, 0.24, flM); lug.position.set(MX0 + GWd / 2 + s * (GWd / 2 + 0.22), y1 - 0.3, -ZB / 2); g.add(lug); });
    const bk = X.box(GWd + 0.2, h, 0.08, flM); bk.position.set(MX0 + GWd / 2, y0, -ZB - 0.03); g.add(bk); });
  X.tag(cope.children[0], "Дээд хайрцаг (cope): чийгтэй элс + бентонит"); X.tag(drag.children[0], "Доод хайрцаг (drag)");
  // зүсэлтийн нүүр (элс + хөндий), дээр нь T-ийн өнгөт тор
  const [scv, sctx] = canvas(600, 450), sTex = ctex(scv);
  const face = new T.Mesh(new T.PlaneGeometry(GWd, GHt), new T.MeshStandardMaterial({ map: sTex, roughness: 1 })); X.add(face, MX0 + GWd / 2, MY0 + GHt / 2, 0);
  X.tag(face, "Хэвийн зүсэлт: элс, хөндий, цутгуур, тэжээгч");
  function drawFace() {
    const c = sctx, R = rng(91); c.fillStyle = "#c9a66b"; c.fillRect(0, 0, 600, 450);
    for (let k = 0; k < 2600; k++) { c.fillStyle = R() < 0.5 ? "rgba(120,86,40,0.25)" : "rgba(240,215,160,0.3)"; c.fillRect(R() * 600, R() * 450, 2 + R() * 2, 2 + R() * 2); }
    for (let c0 = 0; c0 < N; c0++) { const t = typ[c0]; if (!t) continue; const i = c0 % NX, j = (c0 / NX) | 0; c.fillStyle = t === 4 ? "#e7e5e4" : "#2b2119"; c.fillRect(i * 10, (NY - 1 - j) * 10, 10, 10); }
    c.strokeStyle = "#5b4630"; c.lineWidth = 3; c.setLineDash([12, 8]); c.beginPath(); c.moveTo(0, (NY - JP) * 10); c.lineTo(600, (NY - JP) * 10); c.stroke(); c.setLineDash([]);
    sTex.needsUpdate = true;
  }
  const TPV = "attribute vec4 aC;varying vec4 vC;void main(){vC=aC;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}", TPF = "varying vec4 vC;void main(){if(vC.a<0.02)discard;gl_FragColor=vC;}";
  const pg = new T.PlaneGeometry(GWd, GHt, NX, NY), NV = (NX + 1) * (NY + 1), aC = new T.BufferAttribute(new Float32Array(NV * 4), 4); aC.setUsage(T.DynamicDrawUsage); pg.setAttribute("aC", aC);
  const tpl = new T.Mesh(pg, new T.ShaderMaterial({ vertexShader: TPV, fragmentShader: TPF, transparent: true, depthWrite: false })); tpl.renderOrder = 4; X.add(tpl, MX0 + GWd / 2, MY0 + GHt / 2, 0.008);
  X.tag(tpl, "Температурын талбар (энтальпийн арга, 2D ялгавар)");
  const CC = new Float32Array(N * 4), _q = [0, 0, 0];
  // цутгамлын арын хагас (задлахад харагдана) ба юүлүүрийн аяга
  const castM = own(X, "#9aa3ad", { m: 0.75, r: 0.45 }), bodies = new T.Group(); X.add(bodies); bodies.visible = false;
  const bx = (i0, i1, j0, j1, d) => { const m = new T.Mesh(new T.BoxGeometry(1, 1, 1), castM); m.scale.set((i1 - i0 + 1) * U, (j1 - j0 + 1) * U, d); m.position.set(MX0 + (i0 + i1 + 1) / 2 * U, MY0 + (j0 + j1 + 1) / 2 * U, -d / 2); bodies.add(m); return m; };
  bx(5, 24, 7, 21, W / 2 * 18); bx(25, 49, 7, 12, W / 2 * 18); bx(50, 56, 7, 9, 0.12); bx(55, 56, 10, JT, 0.12);
  const rB = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 24, 1, false, Math.PI / 2, Math.PI), castM); bodies.add(rB);
  const basin = new T.Mesh(lathe([[0.12, 0], [0.3, 0.05], [0.42, 0.38], [0.46, 0.42]], 24, Math.PI / 2, Math.PI), X.mat("#a8865a", { r: 1, side: 2 })); X.add(basin, cx(55.5), YT, 0); X.tag(basin, "Юүлэх аяга (цутгуурын дээд хэсэг)");
  const pBa = new T.Plane(new T.Vector3(0, -1, 0), 0), baM = new T.MeshStandardMaterial({ color: X.col("#ff9a4a"), emissive: X.col("#ff6a00"), emissiveIntensity: 1, clippingPlanes: [pBa], side: T.DoubleSide });
  const baL = new T.Mesh(lathe([[0.1, 0.02], [0.38, 0.36]], 24, Math.PI / 2, Math.PI), baM); X.add(baL, cx(55.5), YT, 0); baL.visible = false;
  const rTop = new T.Mesh(new T.CircleGeometry(1, 24), own(X, "#3a2a1c", { r: 0.9, e: "#000000" })); rTop.rotation.x = -Math.PI / 2; X.add(rTop); rTop.visible = false; X.tag(rTop, "Ил тэжээгчийн ам");
  // шанага (гар шанага)
  const lad = new T.Group(); X.add(lad, cx(55.5) + 0.36, YT + 1.15, -0.2);
  lad.add(new T.Mesh(lathe([[0.02, -0.5], [0.3, -0.48], [0.4, -0.2], [0.42, 0.08], [0.45, 0.12]], 24), X.mat("#3f3f46", { m: 0.5, r: 0.5, side: 2 })));
  const hnd = X.cyl(0.035, 0.035, 2.4, "#52525b", { m: 0.7, seg: 10 }); hnd.rotation.z = -Math.PI / 2 + 0.25; hnd.position.set(0.42, 0, 0); lad.add(hnd);
  const pLa = new T.Plane(new T.Vector3(0, -1, 0), 0), laM = new T.MeshStandardMaterial({ color: X.col("#ff9a4a"), emissive: X.col("#ff6a00"), emissiveIntensity: 1, clippingPlanes: [pLa], side: T.DoubleSide });
  lad.add(new T.Mesh(lathe([[0.02, -0.46], [0.27, -0.44], [0.37, -0.2], [0.39, 0.08]], 24), laM)); X.tag(lad, "Гар шанага (халаасан, хуурай)");
  const strM = new T.MeshBasicMaterial({ color: X.col("#ffb25a"), toneMapped: false }), strm = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, 1, 10, 1, true), strM); strm.geometry.translate(0, -0.5, 0); X.add(strm); strm.visible = false;
  const fx = pfx(X, lo ? 250 : 500, { col: sparkCol });
  // термопарууд ба бүртгэгч
  const tcM = X.mat("#e11d48", { m: 0.3 }), tcs = [0, 1, 2].map((k) => { const s = new T.Mesh(new T.SphereGeometry(0.06, 12, 8), tcM); X.add(s); return s; });
  const tcL = ["T1 (зузаан)", "T2 (нимгэн)", "T3"].map((s) => X.label(s, [0, 0, 0]));
  const logr = X.box(0.9, 0.5, 0.6, "#1f2937", { m: 0.3 }); X.add(logr, 3.0, 0, 0.9); X.tag(logr, "Термопарын бүртгэгч (K, B төрөл)");
  const hmi = board(X, 3.0, 2.6, { px: 640, y: 0.85 }); X.add(hmi.g, 5.5, 0, -1.4, -0.4); X.tag(hmi.g, "Тооцооны самбар: Бернулли, Чворинов, төлөв");
  // сүвшлийн цэгүүд (Points)
  const NP = lo ? 700 : 1500, ppg = new T.BufferGeometry(), pP = new Float32Array(NP * 3), pCl = new Float32Array(NP * 4), pZ = new Float32Array(NP);
  ppg.setAttribute("position", new T.BufferAttribute(pP, 3)); ppg.setAttribute("aCol", new T.BufferAttribute(pCl, 4)); ppg.setAttribute("aSz", new T.BufferAttribute(pZ, 1));
  const ppM = new T.ShaderMaterial({ uniforms: { uPx: { value: 500 } }, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false }), pts = new T.Points(ppg, ppM); pts.frustumCulled = false; pts.renderOrder = 6; X.add(pts); pts.visible = false;
  X.label("Дээд хайрцаг", [MX0 + 0.6, YT - 0.25, 0.1]); X.label("Доод хайрцаг", [MX0 + 0.6, MY0 + 0.25, 0.1]); X.label("Цутгуур", [cx(55.5) + 0.45, YT - 1.2, 0.1]);
  const lbl = X.label("", [MX0 + GWd / 2, YT + 0.9, 0.3], { cls: "big" });

  /* ---- дүрслэл ---- */
  function paint() {
    const vw = S.ph === "cut" ? "cut" : P.vw, Tp = S.Tp || A.Tl + 100;
    for (let c = 0; c < N; c++) {
      const o = c * 4, m = met(c); let r = 0, g = 0, b = 0, a = 0;
      if (m && por[c] >= 1) { r = g = b = 0.03; a = 1; }
      else if (vw === "t") { if (isM(c) && !m) a = 0; else { ramp(PALT, clamp((Tt[c] - 25) / (Tp - 25), 0, 1), _q); r = _q[0]; g = _q[1]; b = _q[2]; a = m ? 1 : 0.82; } }
      else if (m) {
        if (vw === "fs") { const f = fs[c]; r = lerp(1, 0.42, f); g = lerp(0.42, 0.47, f) + (f > 0.02 && f < 0.98 ? 0.18 : 0); b = lerp(0.1, 0.55, f); a = 1; }
        else if (vw === "nat") { ramp(HOT, Tt[c], _q); r = Math.max(_q[0], 0.24); g = Math.max(_q[1], 0.25); b = Math.max(_q[2], 0.27); a = 1; }
        else if (vw === "ny") { if (ny[c] < 0) { r = 0.35; g = 0.35; b = 0.38; } else { const u = clamp(ny[c] / (2 * A.ny), 0, 1); r = lerp(0.9, 0.1, u); g = lerp(0.15, 0.75, u); b = 0.2; } a = 1; }
        else { const k = 0.72 - 0.25 * clamp(por[c] * 40, 0, 1) + (((c * 7) % 5) - 2) * 0.012; r = k; g = k + 0.02; b = k + 0.05; a = 1; }
      }
      CC[o] = r; CC[o + 1] = g; CC[o + 2] = b; CC[o + 3] = a;
    }
    const v = aC.array;
    for (let vy = 0; vy <= NY; vy++) for (let vx = 0; vx <= NX; vx++) {
      let r = 0, g = 0, b = 0, a = 0, n = 0, mN = 0;
      for (let dj = -1; dj <= 0; dj++) for (let di = -1; di <= 0; di++) { const i = vx + di, j = vy + dj; if (i < 0 || j < 0 || i >= NX || j >= NY) continue; const o = (i + j * NX) * 4; if (CC[o + 3] > 0.9) mN++; }
      for (let dj = -1; dj <= 0; dj++) for (let di = -1; di <= 0; di++) { const i = vx + di, j = vy + dj; if (i < 0 || j < 0 || i >= NX || j >= NY) continue; const o = (i + j * NX) * 4;
        if (mN && CC[o + 3] <= 0.9 && vw !== "t") continue; r += CC[o]; g += CC[o + 1]; b += CC[o + 2]; a += CC[o + 3]; n++; }
      const o = (vx + (NY - vy) * (NX + 1)) * 4; n = n || 1; v[o] = r / n; v[o + 1] = g / n; v[o + 2] = b / n; v[o + 3] = a / n;
    }
    aC.needsUpdate = true;
  }
  function porPts() {
    const sz = X.size(); ppM.uniforms.uPx.value = sz.h * Math.min(devicePixelRatio || 1, 2) / (2 * Math.tan((X.fov || 40) * D2R / 2));
    let n = 0; const R = rng(S.seed ^ 0x3c6ef372);
    for (let c = 0; c < N && n < NP; c++) { if (!met(c) || por[c] >= 1 || por[c] < 0.002) continue; const k = Math.min(5, Math.ceil(por[c] * 220));
      for (let m = 0; m < k && n < NP; m++, n++) { pP[n * 3] = cx(c % NX) + (R() - 0.5) * U; pP[n * 3 + 1] = cy((c / NX) | 0) + (R() - 0.5) * U; pP[n * 3 + 2] = 0.014; pCl[n * 4] = 0.05; pCl[n * 4 + 1] = 0.04; pCl[n * 4 + 2] = 0.04; pCl[n * 4 + 3] = 0.9; pZ[n] = 0.03 + R() * 0.03; } }
    // турбулент урсгалаас орсон оксидын хальс (v_орох > 0.5 м/с) — орох сувгийн ойролцоо
    const ni = Math.round(clamp(((S.vMax || 0) - 0.5) / 1.0, 0, 1) * 60);
    for (let m = 0; m < ni && n < NP; m++, n++) { const i = 36 + Math.floor(R() * 14), j = 7 + Math.floor(R() * 6); pP[n * 3] = cx(i) + (R() - 0.5) * U; pP[n * 3 + 1] = cy(j) + (R() - 0.5) * U; pP[n * 3 + 2] = 0.014;
      pCl[n * 4] = 0.42; pCl[n * 4 + 1] = 0.3; pCl[n * 4 + 2] = 0.16; pCl[n * 4 + 3] = 0.95; pZ[n] = 0.025 + R() * 0.02; }
    for (let k = n; k < NP; k++) pZ[k] = 0;
    ppg.attributes.position.needsUpdate = ppg.attributes.aCol.needsUpdate = ppg.attributes.aSz.needsUpdate = true; ppg.setDrawRange(0, n);
  }
  function place3D() {
    const s = G, Hr = (s.j1 - s.j0 + 1) * U;
    rB.visible = s.pos !== "none"; if (rB.visible) { const r = s.D / 1000 * 18 / 2; rB.scale.set(r, Hr, r); rB.position.set(MX0 + (s.i0 + s.i1 + 1) / 2 * U, MY0 + s.j0 * U + Hr / 2, 0); }
    rTop.visible = s.pos !== "none" && s.open; rTop.scale.setScalar(s.D / 1000 * 18 / 2); rTop.position.set(MX0 + (s.i0 + s.i1 + 1) / 2 * U, YT + 0.045, -s.D / 1000 * 9);
    s.tc.forEach((c, k) => { tcs[k].position.set(cx(c % NX), cy((c / NX) | 0), 0.03); tcL[k].pos = [cx(c % NX) - 0.55, cy((c / NX) | 0) - 0.3, 0.05]; }); tcL[2].set(s.pos === "none" ? "T3 (орох суваг)" : "T3 (тэжээгч)");
    drawFace();
  }
  function hmiDraw() {
    const s = S, g = pourQ(P, 0), c = chv(P), ph = { ready: "БЭЛЭН", fill: "ЦУТГАЖ БАЙНА", cool: "ХАТУУРАЛТ", done: "ХАТУУРСАН", cut: "ЗҮСЭЛТ" }[s.ph];
    const L1 = [[`${A.n} · T_цут ${nf(A.Tl + +P.sh, 0)} °C`, "#e2e8f0"], [`Бернулли: v = ${nf(g.vs, 2)} м/с, Q = ${nf(g.q * 1000, 2)} л/с`, "#cbd5e1"], [`Орох суваг: v = ${nf(g.vg, 2)} м/с ${g.vg > 0.5 ? "> 0.5 ⚠" : "≤ 0.5 ✓"}`, g.vg > 0.5 ? "#fca5a5" : "#86efac"],
      [`Чворинов B = ${nf(c.Bm, 2)} мин/см²`, "#fde68a"], [`M: зузаан ${nf(c.Mth, 1)}, нимгэн ${nf(c.Mtn, 1)} мм`, "#e2e8f0"], [`M тэжээгч ${nf(c.Mr, 1)} мм → ${nf(c.ratio, 2)} × M ${c.ratio >= 1.2 ? "✓" : "< 1.2 ⚠"}`, c.ratio >= 1.2 ? "#86efac" : "#fca5a5"],
      [`t_s ≈ ${nf(c.tth / 60, 1)} (зузаан) / ${nf(c.tr / 60, 1)} (тэжээгч) мин`, "#cbd5e1"], [`${ph} · t = ${nf(s.t / 60, 1)} мин${s.ph === "fill" ? ` · ${nf(s.V / s.Vt * 100, 0)} %` : ""}`, "#93c5fd"]];
    if (!drawKey(hmi.scr, L1.map((l) => l[0]).join("|"))) return;
    hmi.scr.set((x, Wd, Hd) => { x.fillStyle = "#0b1220"; x.fillRect(0, 0, Wd, Hd); txt(x, "ЦУТГАЛТ — ТООЦОО", 16, 26, { f: F(22, 800), c: "#93c5fd" });
      L1.forEach(([t, col], i) => txt(x, t, 16, 72 + i * 50, { f: F(20, 700), c: col })); });
  }
  /* ---- төлөв, үйлдэл ---- */
  const fresh = () => ({ ph: "ready", t: 0, V: 0, Vt: 1, fi: 0, cum: 0, tp: 0, mis: 0, tL: 0, tr: [], frs: [], res: null, Tp: 0, vg: 0, ts: [0, 0, 0], seed: newSeed(), tr0: 0, cutT: 0 });
  function start() {
    geom(P); place3D(); S = Object.assign(fresh(), { ph: "fill", Tp: A.Tl + +P.sh }); Rv = rng(S.seed); S.Vt = G.vC + G.vR + G.vG; S.vg = pourQ(P, 0).vg;
    for (let c = 0; c < N; c++) { H[c] = 0; TofH(c); } setChart(); X.note(`Цутгалт: ${A.n}, ${nf(S.Tp, 0)} °C`); X.step(2);
  }
  function fillStep(h) {
    let lv = 0; for (let k = S.fi - 1; k >= 0 && k > S.fi - 4; k--) { const c = ord[k]; if (typ[c] !== 3) { lv = Math.max(lv, (((c / NX) | 0) - 8) * DX); break; } }
    const q = pourQ(P, lv).q; S.V += q * h; S.vMax = Math.max(S.vMax || 0, pourQ(P, lv).vg);
    while (S.fi < ord.length && S.cum + Vc[ord[S.fi]] <= S.V) { const c = ord[S.fi]; S.cum += Vc[c]; fillCell(c, S.Tp); S.fi++; }
    for (let c = 0; c < N; c++) if (typ[c] === 3 && fil[c]) { H[c] = Hm(S.Tp); TofH(c); }          // урсаж буй металл юүлэх системийг халуун байлгана
    if (S.fi >= ord.length) { S.ph = "cool"; S.tp = S.t; S.tL = S.t; for (let c = 0; c < N; c++) if (met(c)) { fsL[c] = fs[c]; TL[c] = Tt[c]; }
      X.note(`Хэв дүүрэв: ${nf(S.tp, 1)} с${S.mis ? ` — ${S.mis} нүд дүүрээгүй (дутуу цутгалт)` : ""}`, !!S.mis); X.step(3); }
  }
  function finish() {
    S.ph = "done"; feed();
    for (let c = 0; c < N; c++) if (dpd[c] > 0) { por[c] = Math.min(1, por[c] + dpd[c] / Math.max(1e-12, Vc[c])); dpd[c] = 0; }
    let mac = 0, mic = 0, nC = 0, pipe = 0, mxp = 0;
    for (let c = 0; c < N; c++) { if (typ[c] === 1) { nC++; if (por[c] >= 0.5) mac += Vc[c]; else { mic += por[c]; mxp = Math.max(mxp, por[c]); } } if (typ[c] === 2 && por[c] >= 1) pipe++; }
    const ga = GR[P.gr] || GR.a, mC = G.vC * A.rho, mR = G.vR * A.rho, mG = G.vG * A.rho + 0.004 * A.rho * 0.35, y = mC / (mC + mR + mG), micro = mic / Math.max(1, nC) * 100, sh = +P.sh;
    const pts = [["Цул (хөндийгүй)", 35 * clamp(1 - mac * 1e6 / 3, 0, 1)], ["Бичил сүвшил", 15 * clamp(1 - micro / 0.6, 0, 1)], ["Бүрэн дүүрсэн", S.mis ? Math.max(0, 15 - 3 * S.mis) : 15],
      ["v_орох ≤ 0.5 м/с", 10 * clamp((1.5 - S.vMax) / 1.0, 0, 1)], ["Гарц", 15 * clamp((y - 0.45) / 0.2, 0, 1)], ["Хэт халалт", 10 * clamp(1 - Math.max(0, Math.abs(sh - 100) - 40) / 50, 0, 1)]];
    const sum = pts.reduce((a, p) => a + p[1], 0), ts = S.ts.map((v) => (v ? v / 60 : NaN));
    S.res = { mac: mac * 1e6, micro, y, sum, pipe, mC, mR, mG };
    X.row([A.s, G.pos === "none" ? "байхгүй" : `${G.pos === "thick" ? "зузаан" : "нимгэн"} D${G.D}${G.slv ? " + ханцуй" : ""}`, +S.tp.toFixed(1), +S.vMax.toFixed(2), +fin(ts[0]).toFixed(1), G.pos === "none" ? "—" : +fin(ts[2]).toFixed(1), +(mac * 1e6).toFixed(1), +micro.toFixed(2), +(y * 100).toFixed(1)]);
    X.result(`<b>Хатуурлаа: оноо ${nf(sum, 0)}/100.</b> Цутгамал ${nf(mC, 1)} кг, тэжээгч ${nf(mR, 1)} кг, юүлэх систем ${nf(mG, 1)} кг → <b>гарц ${nf(y * 100, 1)} %</b>. ` +
      `Агшилтын хөндий цутгамалд: <b>${nf(mac * 1e6, 1)} см³</b>${mac > 0 ? " ⚠" : ""}; бичил сүвшил (Ниями) ${nf(micro, 2)} %; тэжээгчийн цорго ${pipe} нүд. Цутгалт ${nf(S.tp, 1)} с, v_орох ${nf(S.vMax, 2)} м/с${S.mis ? `, дутуу цутгалт ${S.mis} нүд` : ""}. ` +
      `t_s (T1 зузаан) = ${nf(ts[0], 1)} мин${G.pos !== "none" ? `, тэжээгч ${nf(ts[2], 1)} мин` : ""}.<br>${pts.map((p) => `${p[0]}: ${nf(p[1], 0)}`).join(" · ")}` +
      (mac > 0 ? `<br>Хөндий: тэжээгчийн модуль хангалтгүй эсвэл байрлал буруу — M_т ≥ 1.2·M_ц (D ≥ ${nf(chv(P).Dreq, 0)} мм), ханцуй хэрэглэх.` : "") + (S.vMax > 0.5 ? "<br>v_орох > 0.5 м/с — турбулент урсгал, оксидын хальс (bifilm): даралтгүй юүлэх систем (1:2:2), том орох суваг." : ""));
    X.step(4); setChart(); hmiDraw();
  }
  function setChart() {
    X.plotClear(); const ch = P.ch;
    if (ch === "bal") { const r = S.res; X.chartCfg({ x: r ? `Металлын баланс — гарц ${nf(r.y * 100, 1)} %` : "Металлын баланс (хатуурсны дараа)", y: "кг", type: "line", series: [{ n: "" }], lines: [], xr: undefined, yr: undefined });
      X.bars(r ? [["Цутгамал", +r.mC.toFixed(2), "#64748b"], ["Тэжээгч", +r.mR.toFixed(2), "#f59e0b"], ["Юүлэх систем", +r.mG.toFixed(2), "#0891b2"]] : [["Цутгамал", +(G.vC * A.rho).toFixed(2), "#64748b"], ["Тэжээгч", +(G.vR * A.rho).toFixed(2), "#f59e0b"], ["Юүлэх систем", +(G.vG * A.rho).toFixed(2), "#0891b2"]]); return; }
    if (ch === "fs") { X.chartCfg({ x: "t, мин", y: "хатуу фаз f_s, %", type: "line", series: [{ n: "Цутгамал", c: "#2563eb" }, { n: "Тэжээгч", c: "#f59e0b" }], lines: [{ y: FC * 100, n: "f_s = 70 % (тэжээлт зогсоно)", c: "#94a3b8" }], xr: undefined, yr: [0, 100] });
      X.plotSet(0, S.frs.map((p) => [p[0], p[1]])); X.plotSet(1, S.frs.map((p) => [p[0], p[2]])); return; }
    X.chartCfg({ x: "t, мин", y: "T, °C", type: "line", series: [{ n: "T1 зузаан", c: "#dc2626" }, { n: "T2 нимгэн", c: "#2563eb" }, { n: G.pos === "none" ? "T3 орох суваг" : "T3 тэжээгч", c: "#f59e0b" }],
      lines: [{ y: A.Tl, n: `T_L ${A.Tl}`, c: "#16a34a" }, { y: A.Ts, n: `T_S ${A.Ts}`, c: "#7c3aed" }], xr: undefined, yr: undefined });
    [0, 1, 2].forEach((k) => X.plotSet(k, S.tr.map((p) => [p[0], p[k + 1]])));
  }
  let gP = gate(8), dirty = true, cutA = 0;
  const I = {
    title: "Элсэн хэвэнд цутгах: юүлэх систем (Бернулли), тэжээгч (Чворинов), 2D хатуурал, агшилтын хөндий ба Ниямагийн шалгуур",
    goal: "Шаталсан хавтан цутгамалд <b>юүлэх систем</b> (цутгуурын ёроолын талбай, харьцаа) ба <b>тэжээгчийн</b> хэмжээ, байрлалыг сонгож цутгана; " +
      "энтальпийн аргаар 2D хатуурлыг тооцож термопарын муруй, <b>Чворинов</b>-ын хугацаатай харьцуулна; хэвийг задлаж зүсээд <b>агшилтын хөндий, бичил сүвшил</b> (Ниями) ба гарцыг үнэлнэ.",
    kit: ["Хоёр хайрцагтай чийгтэй элсэн хэв (зүсэлт)", "Юүлэх аяга, цутгуур, хөндлөн ба орох суваг", "Тэжээгч, тусгаарлагч ханцуй", "Гар шанага (халаасан)", "Пирометр, K/B төрлийн 3 термопар, бүртгэгч", "Хэв задлах тор, зүсэх хөрөө"],
    theory: "<p><b>Юүлэх систем:</b> v = C_d·√(2gh), Q = A_хомс·v, t_цут = V/Q. Даралтгүй (1:2:2) системд орох сувгийн хурд v_орох = Q/A_орох буурна; Кэмпбеллийн шалгуураар v_орох ≲ 0.5 м/с бол гадаргын оксидын хальс (bifilm) орохгүй.</p>" +
      "<p><b>Чворинов:</b> t_s = B·(V/A)², B = (π/4)·[ρ(L + c·ΔT)/(T_m − T₀)]²/(kρc)_элс. Тэжээгчийн дүрэм: M_т ≥ 1.2·M_ц; H = 1.5D цилиндрт M = 0.214·D, тусгаарлагч ханцуй модулийг ≈ 1.4 дахин (сургалтын утга).</p>" +
      "<p><b>Тоон загвар:</b> энтальпийн арга ∂H/∂t = ∇·(k∇T), H(T)-д L-ийг T_S…T_L-д шугамаар; тодорхой схем Δt ≤ ρc·Δx²/(4k). Металл–хэвийн заагт h ≈ 1000 Вт/(м²·К); z-чиглэлийн элс рүү q = e·ΔT/√(πτ) (2.5D). " +
      "f_s < 0.7 шингэн бүсүүдийн агшилтыг (β) тэжээгчээс авна, тусгаарлагдсан бүсэд халуун цэгт <b>хөндий</b> үүснэ. Ниями Ny = G/√(dT/dt) < Ny_c бол бичил сүвшил.</p>",
    safety: "Хэв, шанага, багаж бүрэн хуурай, урьдчилан халаасан байх — чийг шингэн металлтай уулзвал уурын дэлбэрэлт болно. Хөнгөн цагааны хайлмалд хуурай бус скрап хийхгүй. " +
      "Хөнгөн цагаан бүрээстэй хувцас, нүүрний хаалт, гуталны хамгаалалт; цутгах замыг чөлөөтэй байлга. Хэв задлахад цахиурын тоос (амьсгалын маск, сорох), холбогчоос CO ялгарна; задалсан цутгамал удаан халуун хэвээр байна.",
    steps: ["Хайлш, хэт халалт, цутгуурын талбай, юүлэх системийн харьцааг сонго", "Тэжээгчийн байрлал, диаметр, ханцуйг Чвориновын дүрмээр сонго", "Цутгаад термопарын муруй, f_s, температурын талбарыг ажигла", "Хатуурсны дараа хэвийг задлаж зүсээд хөндий, сүвшлийг хар", "Тэжээгчийг өөрчилж дахин цутган гарц ба чанарыг харьцуул"],
    params: [
      { k: "al", n: "Хайлш", opts: [["st", "Ган (0.3 % C)"], ["gi", "Саарал ширэм"], ["al", "A356 хөнгөн цагаан"]], v: "st" },
      { k: "sh", n: "Хэт халалт ΔT", u: "°C", min: 30, max: 200, step: 5, v: 90 },
      { k: "ac", n: "Цутгуурын ёроолын талбай", u: "мм²", min: 60, max: 400, step: 10, v: 150 },
      { k: "gr", n: "Цутгуур : хөндлөн : орох", opts: [["a", GR.a[2]], ["b", GR.b[2]], ["c", GR.c[2]], ["d", GR.d[2]]], v: "b" },
      { k: "rp", n: "Тэжээгчийн байрлал", opts: [["thick", "Зузаан хэсэг дээр"], ["thin", "Нимгэн төгсгөлд (орох сувгийн дэргэд)"], ["none", "Тэжээгчгүй"]], v: "thick" },
      { k: "rd", n: "Тэжээгчийн диаметр D", u: "мм", min: 36, max: 120, step: 6, v: 72 },
      { k: "slv", n: "Тусгаарлагч ханцуй", bool: true, v: false },
      { k: "spd", n: "Хурдасгал", opts: [[30, "1 с = 30 с"], [60, "1 с = 1 мин"], [120, "1 с = 2 мин"]], v: 60 },
      { k: "vw", n: "Харагдац", opts: [["t", "Температурын талбар"], ["fs", "Хатуу фаз f_s"], ["nat", "Улайсан өнгө"], ["ny", "Ниямагийн шалгуур"]], v: "t" },
      { k: "ch", n: "График", opts: [["tc", "Термопарын муруй"], ["fs", "Хатуурсан хувь"], ["bal", "Металлын баланс"]], v: "tc" },
    ],
    actions: [{ k: "pour", n: "Цутгах", pri: true, icon: "drop" }, { k: "cut", n: "Хэвийг задлаж зүсэх", icon: "eye" }, { k: "chv", n: "Чвориновын тооцоо", icon: "check" }],
    chart: { x: "t, мин", y: "T, °C", type: "line", series: [{ n: "T1", c: "#dc2626" }] },
    cols: ["Хайлш", "Тэжээгч", "t_цут, с", "v_орох, м/с", "t_s зузаан, мин", "t_s тэжээгч, мин", "Хөндий, см³", "Бичил сүвшил, %", "Гарц, %"],
    view: { pos: [-0.4, 4.4, 11.8], target: [-0.6, 2.9, 0] },
    reset() { geom(P); S = fresh(); for (let c = 0; c < N; c++) { H[c] = 0; TofH(c); } cope.position.y = 0; cope.visible = drag.visible = face.visible = true; bodies.visible = false; pts.visible = false; cutA = 0;
      lad.rotation.z = 0; strm.visible = baL.visible = false; fx.clear(); place3D(); paint(); X.result(null); setChart(); hmiDraw(); },
    onParam(k) {
      if (k === "ch") return setChart(); if (k === "vw") { dirty = true; return; }
      if (["al", "rp", "rd", "slv"].includes(k)) { if (S.ph === "ready") { geom(P); for (let c = 0; c < N; c++) { H[c] = 0; TofH(c); } place3D(); paint(); setChart(); } else X.note("Дараагийн цутгалтад хамаарна (одоогийн хэв цутгагдсан)"); }
      hmiDraw();
    },
    onAction(k) {
      if (k === "chv") { const c = chv(P);
        X.result(`<b>Чвориновын тооцоо</b> (${A.n}, ΔT ${+P.sh} °C): B = ${nf(c.Bm, 2)} мин/см². Модуль M = V/A: зузаан хэсэг <b>${nf(c.Mth, 1)} мм</b> (t_s ≈ ${nf(c.tth / 60, 1)} мин), нимгэн ${nf(c.Mtn, 1)} мм (${nf(c.ttn / 60, 1)} мин)` +
          (P.rp === "none" ? ", тэжээгчгүй." : `, тэжээгч D ${+P.rd} мм${P.slv ? " (ханцуй ×1.4)" : ""}: <b>${nf(c.Mr, 1)} мм</b> (${nf(c.tr / 60, 1)} мин) → M_т/M_ц = <b>${nf(c.ratio, 2)}</b> ${c.ratio >= 1.2 ? "≥ 1.2 — хангалттай" : "< 1.2 — хангалтгүй"}. Шаардлагатай D ≈ ${nf(c.Dreq, 0)} мм.`)); return; }
      if (k === "pour") { if (S.ph === "fill" || S.ph === "cool") return X.note("Хэв хатуурч байна — дуусахыг хүлээ", true);
        if (S.ph !== "ready") { cope.position.y = 0; cope.visible = drag.visible = face.visible = true; bodies.visible = false; pts.visible = false; cutA = 0; X.result(null); }
        start(); return; }
      if (k === "cut") { if (S.ph === "cut") return X.note("Аль хэдийн задалсан — «Цутгах»-аар шинэ хэв");
        if (S.ph !== "done") return X.note(S.ph === "ready" ? "Эхлээд цутга" : "Бүрэн хатуурахыг хүлээ (f_s = 1)", true);
        S.ph = "cut"; cutA = 0.001; porPts(); X.note("Хэвийг задалж цутгамлыг тэжээгчийн тэнхлэгээр зүслээ"); X.step(4); dirty = true; }
    },
    tick(dt) {
      dt = Math.min(dt, 0.05); const s = S;
      if (s.ph === "fill" || s.ph === "cool") {
        const hMax = 0.22 * rcm() * DX * DX / A.k, rate = s.ph === "fill" ? 1 : +P.spd; let rem = dt * rate, n = 0;
        while (rem > 1e-9 && n++ < 80) { const h = Math.min(hMax, rem); if (s.ph === "fill") fillStep(h); therm(h, P); rem -= h; if (s.ph === "cool" && s.t - s.tL >= LBL) feed(); }
        // термопар, хатуурлын хугацаа
        for (let k = 0; k < 3; k++) { const c = G.tc[k]; if (!s.ts[k] && met(c) && fs[c] >= 0.999) s.ts[k] = s.t; }
        if (!s.tr.length || s.t - s.tr0 >= 5) { s.tr0 = s.t; const tm = +(s.t / 60).toFixed(3); s.tr.push([tm, ...G.tc.map((c) => (met(c) ? Math.round(Tt[c]) : NaN))]);
          let a = 0, na = 0, b = 0, nb = 0; for (let c = 0; c < N; c++) { if (!met(c)) continue; if (typ[c] === 1) { a += fs[c]; na++; } else if (typ[c] === 2) { b += fs[c]; nb++; } }
          s.frs.push([tm, +(a / Math.max(1, na) * 100).toFixed(1), nb ? +(b / nb * 100).toFixed(1) : NaN]); if (s.tr.length > 600) { s.tr.shift(); s.frs.shift(); }
          const L1 = s.tr[s.tr.length - 1], F1 = s.frs[s.frs.length - 1]; if (P.ch === "tc") [0, 1, 2].forEach((k) => Number.isFinite(L1[k + 1]) && X.plot(k, L1[0], L1[k + 1])); else if (P.ch === "fs") { X.plot(0, F1[0], F1[1]); if (Number.isFinite(F1[2])) X.plot(1, F1[0], F1[2]); } }
        if (s.ph === "cool") { let all = true; for (let c = 0; c < N && all; c++) if (met(c) && por[c] < 1 && fs[c] < 0.999) all = false; if (all) finish(); }
        dirty = true;
      }
      // шанага, урсгал
      const pour = s.ph === "fill"; lad.rotation.z = lerp(lad.rotation.z, pour ? 1.05 : 0, 1 - Math.exp(-dt * 4));
      const lf = clamp(1 - (s.V || 0) / Math.max(1e-9, s.Vt), 0, 1); pLa.constant = lad.position.y + (s.ph === "ready" ? -0.02 : -0.35 + 0.3 * lf); laM.visible = s.ph === "ready" || (pour && lf > 0.02);
      hotC(laM.emissive, (s.Tp || A.Tl + +P.sh) - 300, 1); hotC(baM.emissive, (s.Tp || A.Tl + +P.sh) - 300, 1);
      strm.visible = pour && lad.rotation.z > 0.8; baL.visible = pour || (s.ph === "cool" && s.t - s.tp < 30); pBa.constant = YT + 0.34;
      if (strm.visible) { const a = lad.rotation.z, lx = lad.position.x - 0.45 * Math.cos(a) - 0.12 * Math.sin(a), ly = lad.position.y - 0.45 * Math.sin(a) + 0.12 * Math.cos(a); strm.position.set(lx, ly, -0.2); strm.scale.set(1, Math.max(0.2, ly - YT - 0.3), 1); }
      if (pour) { const em = dt * 60; for (let k = 0; k < em; k++) fx.emit(cx(55.5) + (Rv() - 0.5) * 0.3, YT + 0.4, -0.2 + (Rv() - 0.5) * 0.3, (Rv() - 0.5) * 2, 1 + Rv() * 2, (Rv() - 0.5) * 2, 0.4 + Rv() * 0.3, 0.035 + Rv() * 0.02); }
      fx.step(dt, 9.5, 0.3, YT);
      if (rTop.visible) { const c = G.tc[2]; hotC(rTop.material.emissive, met(c) ? Tt[c] - 250 : 0, 0.8); }
      // задлах хөдөлгөөн
      if (cutA > 0 && cutA < 1) { cutA = Math.min(1, cutA + dt / 1.6); cope.position.y = ease(cutA) * 3.2; if (cutA >= 1) { cope.visible = drag.visible = face.visible = false; bodies.visible = true; pts.visible = true; } }
      if (gP(dt) && dirty) { dirty = false; paint(); hmiDraw(); }
      setL(lbl, s.ph === "fill" ? `Цутгаж байна ${nf(s.V / s.Vt * 100, 0)} %` : s.ph === "cool" ? `Хатуурч байна · ${nf(s.t / 60, 1)} мин` : s.ph === "ready" ? "Цутгахад бэлэн" : s.ph === "done" ? "Хатуурсан — задалж зүс" : "Зүсэлт");
    },
    read() {
      const s = S, c0 = G.tc;
      return [["Төлөв", { ready: "бэлэн", fill: "цутгаж байна", cool: "хатуурч байна", done: "хатуурсан", cut: "зүсэлт" }[s.ph]], ["Хугацаа", nf(s.t / 60, 2), "мин"], ["Цутгах T", nf(A.Tl + +P.sh, 0), "°C"],
        ["T1 / T2 / T3", c0.map((c) => (met(c) ? nf(Tt[c], 0) : "—")).join(" / "), "°C"], ["Цутгалтын хугацаа", s.tp ? nf(s.tp, 1) : "—", "с"], ["v_орох (хамгийн их)", s.vMax ? nf(s.vMax, 2) : nf(pourQ(P, 0).vg, 2), "м/с"],
        ["Цутгамлын масс", nf(G.vC * A.rho, 2), "кг"], ["Тэжээгчийн масс", nf(G.vR * A.rho, 2), "кг"], ["Хөндий (цутгамалд)", s.res ? nf(s.res.mac, 1) : "—", "см³"], ["Гарц", s.res ? nf(s.res.y * 100, 1) : "—", "%"]];
    },
    busy: () => S.ph === "fill" || S.ph === "cool" || (cutA > 0 && cutA < 1),
    snap() {
      const T0 = [], F0 = [], P0 = []; for (let c = 0; c < N; c++) { T0.push(Math.round(Tt[c])); F0.push(fil[c]); P0.push(Math.round(por[c] * 1000)); }
      return { s: Object.assign({}, S, { tr: S.tr.slice(-200), frs: S.frs.slice(-200) }), T: T0, f: F0.join(""), p: P0, ny: Array.from(ny, (v) => Math.round(v * 100)), g: { al: G.al, pos: G.pos, D: G.D, slv: G.slv } };
    },
    load(o) {
      if (!o || !o.s || typeof o.s !== "object" || !o.g || typeof o.g !== "object" || !Array.isArray(o.T) || o.T.length !== N) return;
      const f0 = typeof o.f === "string" ? o.f : "", p0 = Array.isArray(o.p) ? o.p : [], n0 = Array.isArray(o.ny) ? o.ny : [];
      geom({ al: ALL[o.g.al] ? o.g.al : "st", rp: ["thick", "thin", "none"].includes(o.g.pos) ? o.g.pos : "thick", rd: clamp(fin(+o.g.D, 72), 36, 120), slv: !!o.g.slv }); S = numK(Object.assign(fresh(), o.s), fresh()); S.tr = Array.isArray(o.s.tr) ? o.s.tr : []; S.frs = Array.isArray(o.s.frs) ? o.s.frs : [];
      if (!["ready", "fill", "cool", "done", "cut"].includes(S.ph)) S.ph = "ready";
      for (let c = 0; c < N; c++) { fil[c] = f0[c] === "1" ? 1 : 0; por[c] = (+p0[c] || 0) / 1000; ny[c] = fin(+n0[c], -100) / 100; const T1 = +o.T[c] || 25; H[c] = met(c) ? Hm(T1) : rc[c] * (T1 - 25); updG(c); TofH(c); fsL[c] = fs[c]; TL[c] = Tt[c]; }
      cutA = S.ph === "cut" ? 1 : 0; cope.position.y = 0; cope.visible = drag.visible = face.visible = S.ph !== "cut"; bodies.visible = pts.visible = S.ph === "cut"; if (S.ph === "cut") porPts();
      place3D(); dirty = true; setChart(); hmiDraw();
    },
    dispose() { sTex.dispose(); },
  };
  let Rv = rng(5);
  shadow(cope); shadow(drag); shadow(lad); shadow(bodies); return I;
};

/* ======================= heat — Дулааны боловсруулалт ======================= */
M.heat = (X) => {
  const P = X.p, lo = LOW();
  // ган (EN 10083, найрлагын дундаж утга, масс %)
  const STL = {
    c45: { n: "C45", C: 0.45, Mn: 0.65, Si: 0.25, Ni: 0, Cr: 0.1, Mo: 0, col: "#dc2626" },
    c41: { n: "41Cr4", C: 0.41, Mn: 0.75, Si: 0.25, Ni: 0, Cr: 1.05, Mo: 0, col: "#2563eb" },
    c42: { n: "42CrMo4", C: 0.42, Mn: 0.75, Si: 0.25, Ni: 0, Cr: 1.05, Mo: 0.22, col: "#16a34a" },
    c34: { n: "34CrNiMo6", C: 0.34, Mn: 0.65, Si: 0.25, Ni: 1.5, Cr: 1.5, Mo: 0.22, col: "#a855f7" } };
  // хөргөх орчны h(T_гадаргуу), Вт/(м²·К) — сургалтын утга (уурын хальс → бөмбөлөгт буцлалт → конвекц)
  const MED = {
    water: { n: "Ус (20 °C)", s: "Ус", Tb: 20, h: [[20, 900], [100, 3500], [200, 9000], [300, 12000], [400, 11000], [500, 9000], [600, 6000], [700, 2500], [800, 900], [900, 450], [1200, 350]] },
    brine: { n: "Давсны уусмал 10 % (20 °C)", s: "Давс", Tb: 20, h: [[20, 1500], [100, 5000], [300, 14000], [500, 15000], [700, 9000], [800, 4000], [900, 1500], [1200, 800]] },
    oil: { n: "Хатаалтын тос (60 °C)", s: "Тос", Tb: 60, h: [[20, 250], [200, 350], [300, 600], [400, 1200], [500, 2200], [600, 2600], [700, 1500], [800, 500], [900, 350], [1200, 300]] },
    air: { n: "Тайван агаар (25 °C)", s: "Агаар", Tb: 25 },
    furn: { n: "Зуухтай хамт (60 K/ц)", s: "Зуух", Tb: 25 } };
  const NR = 21, RHOC = 4.6e6, KS = 30, QTR = 5.5e8, QM = 3.0e8, SIG = 5.67e-8, RG = 1.987;
  // Ли–Кирколдийн S(X) = ∫₀ˣ dX / (X^{0.4(1−X)}·(1−X)^{0.4X}) — хүснэгт, урвуу утгыг хоёртын хайлтаар
  const NS = 400, SXx = new Float64Array(NS), SXs = new Float64Array(NS);
  { const g = (x) => 1 / (Math.pow(x, 0.4 * (1 - x)) * Math.pow(1 - x, 0.4 * x)); let s = 0, x0 = 0;
    for (let k = 1; k < NS; k++) { const x = 0.999 * Math.pow(k / (NS - 1), 1.6); s = k === 1 ? Math.pow(x, 0.6) / 0.6 : s + (x - x0) / 6 * (g(x0) + 4 * g((x0 + x) / 2) + g(x)); SXx[k] = x; SXs[k] = s; x0 = x; } }
  function Sinv(s) { if (!(s > 0)) return 0; if (s >= SXs[NS - 1]) return 1; let a = 0, b = NS - 1; while (b - a > 1) { const m = (a + b) >> 1; if (SXs[m] > s) b = m; else a = m; } return lerp(SXx[a], SXx[b], (s - SXs[a]) / (SXs[b] - SXs[a])); }
  // шилжилтийн T (Кирколди–Венугопалан Ae₃/Ae₁/Bs, Стивен–Хейнс Ms) ба Ли-гийн загварын F(найрлага)/2^{aG}
  let sC = null;
  function steel(k, G) {
    const kk = STL[k] ? k : "c42", c = STL[kk]; G = Math.round(fin(G, 8) * 10) / 10; if (sC && sC.k === kk && sC.G === G) return sC;
    const { C, Mn, Si, Ni, Cr, Mo } = c;
    sC = { ...c, k: kk, G, Ae3: 912 - 203 * Math.sqrt(C) + 15.2 * Ni + 44.7 * Si + 31.5 * Mo - 30 * Mn - 11 * Cr, Ae1: 723 - 10.7 * Mn - 16.9 * Ni + 29.1 * Si + 16.9 * Cr,
      Bs: 656 - 58 * C - 35 * Mn - 75 * Si - 15 * Ni - 34 * Cr - 41 * Mo, Ms: 561 - 474 * C - 33 * Mn - 17 * Ni - 17 * Cr - 21 * Mo, Fmax: clamp((0.77 - C) / 0.75, 0, 1),
      kF: Math.exp(1 + 6.31 * C + 1.78 * Mn + 0.31 * Si + 1.12 * Ni + 2.7 * Cr + 4.06 * Mo) / Math.pow(2, 0.41 * G),
      kP: Math.exp(-4.25 + 4.12 * C + 4.36 * Mn + 0.44 * Si + 1.71 * Ni + 3.33 * Cr + 5.19 * Math.sqrt(Mo)) / Math.pow(2, 0.32 * G),
      kB: Math.exp(-10.23 + 10.18 * C + 0.85 * Mn + 0.55 * Ni + 0.9 * Cr + 0.36 * Mo) / Math.pow(2, 0.29 * G) };
    return sC;
  }
  // τ₁(T): S(X)-ээр үржүүлэхэд X хувьд хүрэх изотерм хугацаа, с
  const tF = (s, T) => (T >= s.Ae3 ? Infinity : s.kF / ((s.Ae3 - T) ** 3 * Math.exp(-23500 / (RG * (T + 273)))));
  const tP = (s, T) => (T >= s.Ae1 ? Infinity : s.kP / ((s.Ae1 - T) ** 3 * Math.exp(-27500 / (RG * (T + 273)))));
  const tB = (s, T) => (T >= s.Bs ? Infinity : s.kB / ((s.Bs - T) ** 2 * Math.exp(-27500 / (RG * (T + 273)))));
  // Майньегийн хатуулаг (HV); Vr — 700 °C дахь хөргөлтийн хурд, °C/ц
  const hvM = (s, Vr) => 127 + 949 * s.C + 27 * s.Si + 11 * s.Mn + 8 * s.Ni + 16 * s.Cr + 21 * lg(Math.max(1, Vr));
  const hvB = (s, Vr) => -323 + 185 * s.C + 330 * s.Si + 153 * s.Mn + 65 * s.Ni + 144 * s.Cr + 191 * s.Mo + (89 + 53 * s.C - 55 * s.Si - 22 * s.Mn - 10 * s.Ni - 20 * s.Cr - 33 * s.Mo) * lg(Math.max(1, Vr));
  const hvFP = (s, Vr) => 42 + 223 * s.C + 53 * s.Si + 30 * s.Mn + 12.6 * s.Ni + 7 * s.Cr + 19 * s.Mo + (10 - 19 * s.Si + 4 * s.Ni + 8 * s.Cr) * lg(Math.max(1, Vr));
  // HV → HRC (ASTM E140 хүснэгтээс)
  const E140 = [[200, 11], [240, 20.3], [260, 24], [280, 27.1], [300, 29.8], [320, 32.2], [340, 34.4], [360, 36.6], [380, 38.8], [400, 40.8], [420, 42.7], [440, 44.5], [460, 46.1], [480, 47.7], [500, 49.1], [520, 50.5], [540, 51.7], [560, 53], [580, 54.1], [600, 55.2], [620, 56.3], [640, 57.3], [660, 58.3], [680, 59.2], [700, 60.1], [720, 61], [740, 61.8], [760, 62.5], [800, 64], [900, 67]];
  const hrc = (hv) => tab(E140, hv);
  // чөлөөлөлт (Холломон–Жаффе P = T_K·(20 + lg t_ц)): Cr, Mo, Ni зөөлрөлтийг удаашруулна — коэффициент сургалтын утга
  function hvTemp(s, hv, Pj, f) { const a = f * (0.046 - 0.009 * s.Cr - 0.012 * s.Mo - 0.002 * s.Ni), hmin = 140 + 180 * s.C; return Math.max(Math.min(hv, hmin), hv - a * Math.max(0, Pj - 8000)); }
  /* ---- цилиндрийн радиаль далд (backward Euler) схем, Томасын алгоритм; Bi < 0.1 бол бөөгнөрсөн загвар ---- */
  const Tn = new Float64Array(NR), Tpv = new Float64Array(NR), aa = new Float64Array(NR), bb = new Float64Array(NR), cc = new Float64Array(NR), dd = new Float64Array(NR), cp2 = new Float64Array(NR), dp2 = new Float64Array(NR), Vn = new Float64Array(NR), Gf = new Float64Array(NR);
  const sF = new Float64Array(NR), sP = new Float64Array(NR), sB = new Float64Array(NR), fF = new Float64Array(NR), fP = new Float64Array(NR), fB = new Float64Array(NR), fM = new Float64Array(NR), A0 = new Float64Array(NR), Ams = new Float64Array(NR), Tmin = new Float64Array(NR), V7 = new Float64Array(NR), dq = new Float64Array(NR);
  const ARR = [sF, sP, sB, fF, fP, fB, fM, A0, Ams, Tmin, V7];
  let R0 = 0.0125;
  function geo(D) { R0 = clamp(fin(D, 25), 5, 100) / 2000; const dr = R0 / (NR - 1);
    for (let i = 0; i < NR; i++) { const r = i * dr, a = Math.max(0, r - dr / 2), b = Math.min(R0, r + dr / 2); Vn[i] = Math.PI * (b * b - a * a); Gf[i] = i < NR - 1 ? KS * 2 * Math.PI * (r + dr / 2) / dr : 0; } }
  function hOf(med, Ts, Tinf) {   // Вт/(м²·К); агаар/зуух — конвекц + цацраг (ε = 0.82)
    const m = MED[med]; if (m && m.h) return tab(m.h, Ts);
    const a = Ts + 273, b = Tinf + 273; return (med === "furnace" ? 15 : 10) + 0.82 * SIG * (a * a + b * b) * (a + b);
  }
  function thermStep(S, h, med, Tinf) {
    const hs = hOf(med, Tn[NR - 1], Tinf), Bi = hs * R0 / KS; S.bi = Bi; S.hs = hs;
    if (Bi < 0.1) {   // бөөгнөрсөн: ρc·(R/2)·dT/dt = h(T∞ − T) + q̇
      let Tm = 0, q = 0, Vt = 0; for (let i = 0; i < NR; i++) { Tm += Tn[i] * Vn[i]; q += dq[i] * Vn[i]; Vt += Vn[i]; } Tm /= Vt; q /= Vt;
      const k1 = 2 * hs / (RHOC * R0), T2 = (Tm + q / RHOC + h * k1 * Tinf) / (1 + h * k1); for (let i = 0; i < NR; i++) Tn[i] = fin(T2, Tinf); return;
    }
    for (let i = 0; i < NR; i++) { const C = RHOC * Vn[i] / h, gl = i > 0 ? Gf[i - 1] : 0, gr = Gf[i]; aa[i] = -gl; cc[i] = -gr; bb[i] = C + gl + gr; dd[i] = C * Tn[i] + dq[i] * Vn[i] / h; }
    const As = 2 * Math.PI * R0; bb[NR - 1] += hs * As; dd[NR - 1] += hs * As * Tinf;
    cp2[0] = cc[0] / bb[0]; dp2[0] = dd[0] / bb[0];
    for (let i = 1; i < NR; i++) { const m = bb[i] - aa[i] * cp2[i - 1]; cp2[i] = cc[i] / m; dp2[i] = (dd[i] - aa[i] * dp2[i - 1]) / m; }
    Tn[NR - 1] = fin(dp2[NR - 1], Tinf); for (let i = NR - 2; i >= 0; i--) Tn[i] = fin(dp2[i] - cp2[i] * Tn[i + 1], Tinf);
  }
  // нэг зангилааны хувирал: Шайлийн нэмэгдэх дүрэм Σ Δt/τ₁(T) = S(X); M_s-ээс доош Койстинен–Марбургер. Буцаах — ялгарсан дулаан, Ж/м³
  function trans(s, i, T, h) {
    if (T < Tmin[i]) Tmin[i] = T;
    let Au = A0[i] - fF[i] - fP[i] - fB[i] - fM[i]; if (Au <= 1e-6) return 0; let q = 0;
    if (T > s.Ms && Ams[i] < 0) {
      if (T < s.Ae3 && T > s.Bs && fP[i] < 0.01 * A0[i]) { sF[i] += h / tF(s, T); const Ft = Math.min(Sinv(sF[i]), clamp((s.Ae3 - T) / (s.Ae3 - s.Ae1), 0, 1)) * s.Fmax * A0[i];
        if (Ft > fF[i]) { const d = Math.min(Ft - fF[i], Au); fF[i] += d; Au -= d; q += QTR * d; } }
      if (T < s.Ae1 && T > s.Bs) { sP[i] += h / tP(s, T); const Pt = Sinv(sP[i]) * (A0[i] - fF[i]); if (Pt > fP[i]) { const d = Math.min(Pt - fP[i], Au); fP[i] += d; Au -= d; q += QTR * d; } }
      if (T < s.Bs) { sB[i] += h / tB(s, T); const Bt = Sinv(sB[i]) * (A0[i] - fF[i] - fP[i]); if (Bt > fB[i]) { const d = Math.min(Bt - fB[i], Au); fB[i] += d; q += QTR * d; } }
    } else {
      if (Ams[i] < 0) Ams[i] = Au;
      const Mt = Ams[i] * (1 - Math.exp(-0.011 * Math.max(0, s.Ms - Tmin[i]))); if (Mt > fM[i]) { const d = Math.min(Mt - fM[i], Au); fM[i] += d; q += QM * d; }
    }
    return q;
  }
  // зангилааны хатуулаг (HV): фазын хольцын дүрэм, чөлөөлсөн бол Холломон–Жаффе
  function hvNode(s, i, tmp) {
    const Vr = V7[i] || 3600, RA = Math.max(0, A0[i] - fF[i] - fP[i] - fB[i] - fM[i]), F0 = Math.max(0, 1 - A0[i]), hf = hvFP(s, Vr);
    let hm = hvM(s, Vr), hb = Math.max(hvB(s, Vr), hf), ha = 230;
    if (tmp) { hm = hvTemp(s, hm, tmp.P, 1); hb = hvTemp(s, hb, tmp.P, 0.25); if (tmp.T > 300) ha = Math.max(hf, hb); }
    return F0 * hvFP(s, 60) + (fF[i] + fP[i]) * hf + fB[i] * hb + fM[i] * hm + RA * ha;
  }
  // CCT: Ньютоны хөргөлтийн 18 муруйгаар 1 %-ийн эхлэлийн цэгүүд (t, с) ба эцсийн хатуулаг
  function cct(s, Ta) {
    const out = { F: [], P: [], B: [], tau: [], hv: [], Ta };
    for (let k = 0; k < 18; k++) {
      const tau = 0.4 * Math.pow(10, k * 0.3); let T = Ta, t = 0, sf = 0, sp = 0, sb = 0, F = 0, Pp = 0, B = 0, v7 = 0, a = 0, b = 0, c = 0, n = 0;
      while (T > s.Ms && t < 4e5 && n++ < 20000) {
        const h = Math.min(Math.max(0.002, tau / 300), 0.2 + t * 0.003), Tn1 = 25 + (Ta - 25) * Math.exp(-(t + h) / tau);
        if (!v7 && Tn1 <= 700) v7 = (T - Tn1) / h * 3600; T = Tn1; t += h; if (T <= s.Ms) break;
        if (1 - F - Pp - B < 0.01) break;
        if (Pp < 0.01 && T < s.Ae3 && T > s.Bs) { sf += h / tF(s, T); F = Math.max(F, Math.min(Sinv(sf), clamp((s.Ae3 - T) / (s.Ae3 - s.Ae1), 0, 1)) * s.Fmax); if (!a && F >= 0.01) { a = 1; out.F.push([+t.toPrecision(4), Math.round(T)]); } }
        if (T < s.Ae1 && T > s.Bs) { sp += h / tP(s, T); Pp = Math.max(Pp, Math.min(Sinv(sp) * (1 - F), 1 - F - B)); if (!b && Pp >= 0.01) { b = 1; out.P.push([+t.toPrecision(4), Math.round(T)]); } }
        if (T < s.Bs) { sb += h / tB(s, T); B = Math.max(B, Math.min(Sinv(sb) * (1 - F - Pp), 1 - F - Pp)); if (!c && B >= 0.01) { c = 1; out.B.push([+t.toPrecision(4), Math.round(T)]); } }
      }
      const Au = Math.max(0, 1 - F - Pp - B), Mf = Au * (1 - Math.exp(-0.011 * (s.Ms - 25))), vr = Math.max(1, v7);
      out.tau.push(tau); out.hv.push(Math.round(Mf * hvM(s, vr) + B * Math.max(hvB(s, vr), hvFP(s, vr)) + (F + Pp) * hvFP(s, vr) + (Au - Mf) * 230));
    }
    return out;
  }
  // Жомини (ISO 642): Ø25 × 100 мм, нэг төгсгөлөөс усан цацраг (h ≈ 2·10⁴), 1D тэнхлэгийн далд схем + хажуугийн цацраг
  const NJ = 51, JL = 0.1, JD = 0.025, JPOS = [1.5, 3, 5, 7, 9, 11, 13, 15, 20, 25, 30, 35, 40, 45, 50];
  function jominy(s, Ta) {
    const dx = JL / (NJ - 1), Tj = new Float64Array(NJ).fill(Ta), mk = () => new Float64Array(NJ);
    const a = mk(), b = mk(), c = mk(), d = mk(), cp = mk(), dp = mk(), sf = mk(), sp = mk(), sb = mk(), F = mk(), Pp = mk(), B = mk(), Mf = mk(), Tm = mk().fill(Ta), v7 = mk(), To = mk();
    const hist = [], histT = [], G = KS / dx, per = 4 / JD; let t = 0, nx = 0;
    while (t < 600) {
      const h = t < 30 ? 0.05 : 0.25;
      for (let i = 0; i < NJ; i++) { const Ti = Tj[i], w = i === 0 || i === NJ - 1 ? 0.5 : 1, C = RHOC * dx * w / h, hl = (10 + 0.82 * SIG * ((Ti + 273) ** 2 + 298 ** 2) * (Ti + 571)) * per * dx * w;
        To[i] = Ti; a[i] = i > 0 ? -G : 0; c[i] = i < NJ - 1 ? -G : 0; b[i] = C + (i > 0 ? G : 0) + (i < NJ - 1 ? G : 0) + hl; d[i] = C * Ti + hl * 25; }
      b[0] += 2e4; d[0] += 2e4 * 20; b[NJ - 1] += 15; d[NJ - 1] += 15 * 25;
      cp[0] = c[0] / b[0]; dp[0] = d[0] / b[0]; for (let i = 1; i < NJ; i++) { const m = b[i] - a[i] * cp[i - 1]; cp[i] = c[i] / m; dp[i] = (d[i] - a[i] * dp[i - 1]) / m; }
      Tj[NJ - 1] = dp[NJ - 1]; for (let i = NJ - 2; i >= 0; i--) Tj[i] = dp[i] - cp[i] * Tj[i + 1];
      t += h;
      for (let i = 0; i < NJ; i++) { const Ti = Tj[i]; if (Ti < Tm[i]) Tm[i] = Ti; if (!v7[i] && Ti <= 700 && To[i] > 700) v7[i] = (To[i] - Ti) / h * 3600;
        if (1 - F[i] - Pp[i] - B[i] - Mf[i] < 1e-6) continue;
        if (Ti > s.Ms && !Mf[i]) {
          if (Pp[i] < 0.01 && Ti < s.Ae3 && Ti > s.Bs) { sf[i] += h / tF(s, Ti); F[i] = Math.max(F[i], Math.min(Sinv(sf[i]), clamp((s.Ae3 - Ti) / (s.Ae3 - s.Ae1), 0, 1)) * s.Fmax); }
          if (Ti < s.Ae1 && Ti > s.Bs) { sp[i] += h / tP(s, Ti); Pp[i] = Math.max(Pp[i], Math.min(Sinv(sp[i]) * (1 - F[i]), 1 - F[i] - B[i])); }
          if (Ti < s.Bs) { sb[i] += h / tB(s, Ti); B[i] = Math.max(B[i], Math.min(Sinv(sb[i]) * (1 - F[i] - Pp[i]), 1 - F[i] - Pp[i])); }
        } else Mf[i] = Math.max(Mf[i], 1e-9, (1 - F[i] - Pp[i] - B[i]) * (1 - Math.exp(-0.011 * (s.Ms - Tm[i])))); }
      if (t >= nx) { nx += t < 30 ? 0.5 : 2; hist.push(Float32Array.from(Tj)); histT.push(t); }
      if (Tj[NJ - 1] < 200) break;
    }
    // 10 минутын дараа саваа бүрэн хөрнө (стандарт): үлдсэн аустенит → мартенсит (25 °C хүртэл)
    const hv = new Float64Array(NJ);
    for (let i = 0; i < NJ; i++) { const Au = Math.max(0, 1 - F[i] - Pp[i] - B[i]), M = Au * (1 - Math.exp(-0.011 * (s.Ms - 25))), Vr = Math.max(1, v7[i] || 1800);
      hv[i] = M * hvM(s, Vr) + B[i] * Math.max(hvB(s, Vr), hvFP(s, Vr)) + (F[i] + Pp[i]) * hvFP(s, Vr) + (Au - M) * 230; }
    const at = (mm) => { const u = clamp(mm / (dx * 1000), 0, NJ - 1), k = Math.min(NJ - 2, Math.floor(u)); return lerp(hv[k], hv[k + 1], u - k); };
    return { J: JPOS.map((x) => [x, +hrc(at(x)).toFixed(1)]), hist, histT, hrcN: Array.from(hv, (v) => hrc(v)) };
  }
  const ASTM = (dum) => -6.643856 * lg(dum / 1000) - 3.288;
  // физикийн нэг алхам (S — дээжийн төлөв); буцаах — үзэгдэл ("hold", "held", "done", "tdone" эсвэл "")
  function adv(s, h) {
    const ph = S.ph; let med = "furnace", Tinf = S.Tf;
    if (ph === "xfer" || (ph === "cool" && S.med === "air")) { med = "air"; Tinf = 25; }
    else if (ph === "cool" && S.med === "furn") { S.Tf = Math.max(25, S.Tf - h * 60 / 3600); Tinf = S.Tf; }
    else if (ph === "cool") { med = S.med; Tinf = MED[S.med].Tb; }
    for (let i = 0; i < NR; i++) Tpv[i] = Tn[i];
    thermStep(S, h, med, Tinf); S.t += h;
    if (ph === "heat" || ph === "hold") {
      for (let i = 0; i < NR; i++) { const Aeq = clamp((Tn[i] - s.Ae1) / (s.Ae3 - s.Ae1), 0, 1), tA = 120 * Math.exp(-Math.max(0, Tn[i] - s.Ae3) / 60); if (Aeq > A0[i]) A0[i] += (Aeq - A0[i]) * (1 - Math.exp(-h / tA)); }
      const Tg = Tn[NR - 1]; if (Tg > s.Ae1) S.d = Math.sqrt(S.d * S.d + 6.1e10 * A0[NR - 1] * h * Math.exp(-250e3 / (8.314 * (Tg + 273))));
      S.G = ASTM(S.d); S.Tmax = Math.max(S.Tmax, Tn[0]);
      if (ph === "heat" && Tn[0] >= S.Tf - 10) { S.ph = "hold"; S.hold = 0; return "hold"; }
      if (ph === "hold") { S.hold += h; if (!S.held && S.hold >= +P.th * 60) { S.held = 1; return "held"; } }
      return "";
    }
    if (ph === "cool" || ph === "xfer") {
      for (let i = 0; i < NR; i++) { if (!V7[i] && Tpv[i] > 700 && Tn[i] <= 700) V7[i] = Math.max(1, (Tpv[i] - Tn[i]) / h * 3600); dq[i] = trans(s, i, Tn[i], h); }
      if (ph === "cool" && Tn[0] < (S.med === "air" || S.med === "furn" ? 80 : MED[S.med].Tb + 25)) {
        for (let i = 0; i < NR; i++) { Tmin[i] = 25; trans(s, i, 25, h); Tn[i] = 25; dq[i] = 0; }   // өрөөний T хүртэл → үлдсэн аустенитийн нэг хэсэг мартенсит болно
        S.ph = "done"; S.mC0 = fM[0] * 100; return "done";
      }
      return "";
    }
    if (ph === "temp") { S.hold += h; if (S.hold >= +P.tth * 3600) { S.tmp = { T: +P.tt, h: +P.tth, P: Math.round((+P.tt + 273) * (20 + lg(+P.tth))) }; S.ph = "done"; Tn.fill(25); S.Tf = 25; return "tdone"; } }
    return "";
  }

  /* ---- 3D: камерын зуух, хатаах савнууд, агаарын тавиур, CCT самбар, Жоминигийн төхөөрөмж, хатуулаг хэмжигч ---- */
  const FXx = -5.4, FZ = -0.5, TKX = { water: -2.3, brine: -0.4, oil: 1.5 }, AIRX = 3.3, JX = 6.6, JZ = 0.4, HX = 5.0, HZ = 2.0, SS = 2;   // SS — дээжийн дүрслэлийн масштаб 2:1
  const fur = new T.Group(); X.add(fur, FXx, 0, FZ);
  [-1, 1].forEach((s) => { const l = X.box(0.14, 0.7, 1.7, "#374151", { m: 0.5 }); l.position.x = s * 1.05; fur.add(l); });
  const casM = X.mat("#64748b", { m: 0.4, r: 0.5 });
  [[0, 0.7, -0.6, 2.6, 2.1, 0.7], [-1.05, 0.7, 0.35, 0.5, 2.1, 1.2], [1.05, 0.7, 0.35, 0.5, 2.1, 1.2], [0, 0.7, 0.35, 1.6, 0.3, 1.2], [0, 2.1, 0.35, 1.6, 0.7, 1.2]].forEach(([x, y, z, w, h, d]) => { const b = X.box(w, h, d, casM); b.position.set(x, y, z); fur.add(b); });
  const chM = new T.MeshStandardMaterial({ color: X.col("#2a140c"), emissive: X.col("#000000"), roughness: 0.95, side: T.BackSide });
  const ch = new T.Mesh(new T.BoxGeometry(1.6, 1.1, 1.2), chM); ch.position.set(0, 1.55, 0.35); fur.add(ch);
  const door = X.box(1.9, 1.4, 0.14, "#475569", { m: 0.5 }); door.position.set(0, 0.85, 1.02); fur.add(door); X.tag(fur, "Камерын цахилгаан зуух (≤ 1150 °C), урьдчилан халаасан, хамгаалалтын хийн орчинтой");
  const con = X.box(0.75, 1.6, 0.5, "#334155", { m: 0.3 }); X.add(con, FXx + 1.75, 0, FZ + 0.4); const fpan = X.screen(0.62, 0.42, { px: 280, bg: "#0b1220", fg: "#fca5a5" }); X.add(fpan.mesh, FXx + 1.75, 1.3, FZ + 0.66); X.tag(con, "Зуухны удирдлага: тохируулсан T, барих хугацаа");
  const tanks = {};
  const tkG = new T.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1.2, 4, 1, true), tkM = X.mat("#94a3b8", { m: 0.6, r: 0.35, side: 2, flat: true }); tkG.rotateY(Math.PI / 4); tkG.translate(0, 0.6, 0);
  Object.entries(TKX).forEach(([k, x]) => { const g = new T.Group(); X.add(g, x, 0, 0.5);
    const wl = new T.Mesh(tkG, tkM); wl.scale.set(1.6, 1, 1.3); g.add(wl); g.add(X.box(1.6, 0.08, 1.3, tkM));   // 4 хана нэг тороор (draw call хэмнэнэ)
    const lq = new T.Mesh(new T.BoxGeometry(1.5, 1.0, 1.2), new T.MeshStandardMaterial({ color: X.col(k === "oil" ? "#8a5a1c" : k === "brine" ? "#a5d8f0" : "#4aa3df"), transparent: true, opacity: k === "oil" ? 0.8 : 0.42, roughness: 0.12, depthWrite: false }));
    lq.position.y = 0.6; lq.renderOrder = 3; g.add(lq); tanks[k] = g; X.tag(g, `Хатаах сав: ${MED[k].n}`); X.label(MED[k].s, [x, 1.45, 1.2]); });
  const rack = new T.Group(); X.add(rack, AIRX, 0, 0.5); [-0.5, 0.5].forEach((x) => { const p = X.cyl(0.04, 0.04, 2.0, "#64748b", { m: 0.6 }); p.position.x = x; rack.add(p); });
  const rb = X.cyl(0.035, 0.035, 1.1, "#64748b", { m: 0.6 }); rb.geometry.translate(0, -0.55, 0); rb.rotation.z = Math.PI / 2; rb.position.y = 2.0; rack.add(rb); rack.add(X.box(1.3, 0.06, 0.6, "#475569")); X.tag(rack, "Агаарт хөргөх тавиур (нормалчлал)"); X.label("Агаар", [AIRX, 2.3, 0.5]);
  const tray = X.box(1.1, 0.1, 0.9, "#52525b", { m: 0.5 }); X.add(tray, -3.8, 0, 1.7); X.tag(tray, "Дээжийн тавиур");
  // дээж: цилиндр (масштаб 2:1) + дээд нүүрэнд радиусын дагуух T эсвэл бүтэц
  const smpM = own(X, "#9ca3af", { m: 0.7, r: 0.4, e: "#000000" }), smp = new T.Group(); X.add(smp);
  const sBody = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 1, 32, 1, true), smpM); sBody.position.y = 0.5; smp.add(sBody);
  const capG = new T.RingGeometry(0.001, 0.5, 32, 10); capG.setAttribute("color", new T.BufferAttribute(new Float32Array(capG.attributes.position.count * 3), 3));
  const cap = new T.Mesh(capG, new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); cap.rotation.x = -Math.PI / 2; cap.position.y = 1.002; smp.add(cap);
  const capB = new T.Mesh(new T.CircleGeometry(0.5, 32), smpM); capB.rotation.x = Math.PI / 2; smp.add(capB);
  X.tag(smp, "Дээж (масштаб 2:1). Дээд нүүр: халуун үед T, хөрсний дараа бүтэц — мартенсит цайвар хөх, бейнит чидун, феррит+перлит хүрэн");
  const tong = X.cyl(0.028, 0.028, 2.0, "#3f3f46", { m: 0.7, seg: 8 }); X.add(tong); tong.visible = false;
  const hang = X.cyl(0.012, 0.012, 1, "#94a3b8", { m: 0.6, seg: 6 }); X.add(hang); hang.visible = false;
  // Жоминигийн төхөөрөмж: босоо Ø25 × 100 мм саваа (масштаб 1.5:1), доороос усан цацраг
  const jg = new T.Group(); X.add(jg, JX, 0, JZ);
  jg.add(X.box(1.4, 0.1, 1.0, "#475569", { m: 0.5 })); [-0.55, 0.55].forEach((x) => { const p = X.cyl(0.05, 0.05, 2.6, "#64748b", { m: 0.6 }); p.position.x = x; jg.add(p); });
  const jt = X.box(1.25, 0.12, 0.3, "#475569", { m: 0.5 }); jt.position.y = 2.5; jg.add(jt); const jh = X.cyl(0.07, 0.07, 0.3, "#334155", { m: 0.6 }); jh.position.y = 2.2; jg.add(jh);
  const noz = X.cyl(0.06, 0.08, 0.45, "#94a3b8", { m: 0.7 }); noz.position.y = 0.1; jg.add(noz);
  const JR = 0.1875, JH = 1.5, jbG = new T.CylinderGeometry(JR, JR, JH, 16, NJ - 1, false); jbG.translate(0, JH / 2, 0);
  jbG.setAttribute("color", new T.BufferAttribute(new Float32Array(jbG.attributes.position.count * 3), 3));
  const jbar = new T.Mesh(jbG, new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })); jbar.position.y = 0.7; jg.add(jbar);
  const jet = new T.Mesh(new T.CylinderGeometry(0.05, 0.07, 0.16, 10, 1, true), new T.MeshStandardMaterial({ color: X.col("#7dd3fc"), transparent: true, opacity: 0.6, depthWrite: false })); jet.position.y = 0.62; jg.add(jet); jet.visible = false;
  X.tag(jg, "Жоминигийн төхөөрөмж (ISO 642): саваа Ø25 × 100 мм, доод төгсгөлөөс 12.5 мм-ийн усан цацраг; хөрсний дараа өнгө — хатуулаг"); X.label("Жомини", [JX, 2.95, JZ]);
  // Роквеллийн хатуулаг хэмжигч
  const hg = new T.Group(); X.add(hg, HX, 0, HZ); hg.add(X.box(0.8, 0.5, 0.7, "#e2e8f0", { m: 0.2 }));
  const hcol = X.box(0.26, 1.6, 0.26, "#e2e8f0", { m: 0.2 }); hcol.position.z = -0.24; hg.add(hcol); const hhd = X.box(0.6, 0.36, 0.62, "#cbd5e1", { m: 0.2 }); hhd.position.set(0, 1.6, -0.05); hg.add(hhd);
  const ind = X.cyl(0.025, 0.045, 0.16, "#1f2937", { m: 0.8 }); ind.position.y = 1.44; hg.add(ind);
  const hscr = X.screen(0.56, 0.24, { px: 260, bg: "#0b1220", fg: "#7dffb2" }); hscr.mesh.position.set(0, 1.78, 0.27); hg.add(hscr.mesh); X.tag(hg, "Роквеллийн хатуулаг хэмжигч (HRC, алмаазан конус, 150 кгс)");
  const cctB = board(X, 4.4, 3.0, { px: 900, y: 1.0 }); X.add(cctB.g, 0.4, 0, -2.6); X.tag(cctB.g, "CCT диаграмм (Ли–Кирколди загвар) ба дээжийн гадаргуу/төвийн хөргөлтийн муруй");
  const fx = pfx(X, lo ? 500 : 1100, { add: false, grow: 3, col: (u, k, q) => { if (k === 2) { q[0] = 1; q[1] = 0.62 - u * 0.4; q[2] = 0.15; q[3] = (1 - u) * 0.9; } else if (k === 1) { q[0] = q[1] = q[2] = 0.32 - u * 0.12; q[3] = (1 - u) * 0.5; } else { q[0] = q[1] = q[2] = 0.96; q[3] = (1 - u) * 0.5; } } });
  const lbl = X.label("", [-1.2, 3.7, 0.6], { cls: "big" });

  /* ---- төлөв ---- */
  const POS = { furn: [FXx, 1.0, FZ + 0.35], air: [AIRX, 0.9, 0.5], water: [TKX.water, 0.15, 0.5], brine: [TKX.brine, 0.15, 0.5], oil: [TKX.oil, 0.15, 0.5], hrc: [HX, 0.5, HZ + 0.05], tray: [-3.8, 0.1, 1.7] };
  const _p = [0, 0, 0], _c = [0, 0, 0], jH = new Float32Array(NJ), JHC = [[20, 0.55, 0.33, 0.18], [40, 0.9, 0.72, 0.28], [60, 0.33, 0.55, 0.98]];   // HRC → өнгө (хүрэн → шар → хөх)
  let S = null, fromP = null, cc0 = null, ccKey = "", anim = null, Rv = rng(9), jRes = {}, jAnim = null, jHas = false, dirty = true, seed = 9;
  const gT = gate(8);
  const fresh = () => ({ ph: "idle", t: 0, at: "tray", d: 15, G: 8.8, Tf: 25, hold: 0, held: 0, tq: 0, med: "", tr: [], trc: [], prof: null, profT: null, tmp: null, Tmax: 25, mC0: 0, ast: 0, bi: 0, hs: 0 });
  function reset0() { geo(+P.dia); Tn.fill(25); ARR.forEach((a) => a.fill(0)); Ams.fill(-1); Tmin.fill(1e4); dq.fill(0); }
  const cur = () => steel(P.stl, S.G);
  const furT = () => (S.ph === "heat" || S.ph === "hold" || S.ph === "temp" || (S.ph === "cool" && S.med === "furn") ? S.Tf : +P.ta);
  const qMul = () => clamp((S.t - S.tq) / 5, 2, 30);   // шингэнд хатаах: эхэндээ удаан (×2), дараа нь ×30 хүртэл
  function setScale() { const sc = SS * clamp(+P.dia || 25, 5, 100) / 100; smp.scale.set(sc, Math.min(0.95, 3 * sc), sc); }
  function moveTo(at, then) { if (S.at === "furn" || at === "furn") door.userData.open = 1; anim = { a: fromP || POS[S.at] || POS.tray, b: POS[at], t: 0, at, then }; fromP = null; }
  // тавиур руу буцах хөдөлгөөнийг шинэ үйлдлээр тасалж болно; бусад үед хүлээлгэнэ
  function canGo() { if (!anim) return true; if (anim.at === "tray" && !anim.then) { fromP = _p.slice(); anim = null; S.at = "tray"; door.userData.open = 0; return true; } X.note("Дээж зөөгдөж байна — түр хүлээ", true); return false; }
  function setCCT() { const s = cur(), Ta = Math.max(+P.ta, s.Ae3 + 20), key = `${s.k}|${s.G}|${Math.round(Ta)}`; if (key !== ccKey || !cc0) { ccKey = key; cc0 = cct(s, Ta); } return cc0; }
  /* ---- үйлдлүүд ---- */
  function heatAct() {
    if (!canGo()) return;
    if (S.ph === "heat" || S.ph === "hold") return X.note("Дээж зууханд байна — «Гаргаж хөргөх»", true);
    if (S.ph === "cool" || S.ph === "temp" || S.ph === "xfer") return X.note("Хөргөлт/чөлөөлөлт дуусахыг хүлээ", true);
    const at = S.at; S = fresh(); S.at = at; reset0(); setScale(); S.Tf = +P.ta; S.G = ASTM(S.d); X.result(null); hscr.set("HRC —"); plotSample(); dirty = true;
    moveTo("furn", () => { S.ph = "heat"; X.note(`Зууханд: ${nf(+P.ta, 0)} °C; төв T хүрсний дараа ${+P.th} мин барина`); X.step(0); });
  }
  function quenchAct() {
    if (anim) return X.note("Дээж зөөгдөж байна — түр хүлээ", true);
    if (S.ph !== "hold" && S.ph !== "heat") return X.note(S.ph === "idle" || S.ph === "done" ? "Эхлээд «Зууханд халаах»" : "Дээж зууханд биш байна", true);
    if (S.ph === "heat") X.note("Төв T хүрээгүй — бүрэн аустенитжээгүй байж болно", true);
    else if (!S.held) X.note("Барих хугацаа дуусаагүй байна", true);
    const med = MED[P.med] ? P.med : "oil"; S.med = med; S.tq = S.t; S.tr = []; S.trc = []; S.prof = S.profT = null; S.tmp = null;
    for (let i = 0; i < NR; i++) { Tmin[i] = Tn[i]; Ams[i] = -1; V7[i] = sF[i] = sP[i] = sB[i] = fF[i] = fP[i] = fB[i] = fM[i] = dq[i] = 0; }
    plotSample();
    if (med === "furn") { S.ph = "cool"; X.note("Зуухыг унтраав — дээж зуухтай хамт 60 K/ц хурдаар хөрнө (бүрэн зөөлрүүлэх)"); return; }
    S.ph = "xfer";
    moveTo(med, () => { S.ph = "cool"; X.note(med === "air" ? "Агаарт хөргөж байна (нормалчлал)" : `${MED[med].n}-д хатааж байна — эхний секундүүдийг удаашруулж харуулна`); });
  }
  function temperAct() {
    if (!canGo()) return;
    if (S.ph !== "done") return X.note(S.ph === "idle" ? "Эхлээд хатаа" : "Одоогийн үе шат дуусахыг хүлээ", true);
    if (S.tmp) return X.note("Аль хэдийн чөлөөлсөн — шинэ дээж халаа", true);
    S.Tf = +P.tt; S.hold = 0;
    moveTo("furn", () => { S.ph = "temp"; X.note(`Чөлөөлөлт: ${+P.tt} °C, ${+P.tth} ц (P = ${nf((+P.tt + 273) * (20 + lg(+P.tth)), 0)})`); });
  }
  function hrcAct() {
    if (!canGo()) return;
    if (S.ph !== "done") return X.note(S.ph === "idle" ? "Дээж боловсруулаагүй байна" : "Дээж бүрэн хөрөөгүй байна", true);
    if (S.at !== "hrc") return moveTo("hrc", measure);
    measure();
  }
  function measure() {
    const s = cur(), Hs = hrc(hvNode(s, NR - 1, S.tmp)), Hc = hrc(hvNode(s, 0, S.tmp)), Hm = hrc(hvNode(s, NR >> 1, S.tmp)), fmtH = (h) => (h < 20 ? "< 20" : nf(h, 1));
    hscr.set([`${fmtH(Hs)} / ${fmtH(Hc)}`]);
    X.row([s.n, +P.dia, Math.round(S.Tmax), MED[S.med] ? MED[S.med].s : "—", S.tmp ? `${S.tmp.T} °C, ${S.tmp.h} ц` : "—", +Hs.toFixed(1), +Hc.toFixed(1), Math.round(fM[0] * 100), +S.G.toFixed(1)]);
    const dA = S.Tmax - (s.Ae3 + 65), okA = clamp(1 - Math.max(0, Math.abs(dA) - 25) / 40, 0, 1), Gr = +S.G.toFixed(1), okG = clamp((Gr - 4) / 2, 0, 1), thr = clamp((S.mC0 - 50) / 40, 0, 1);
    const inR = (h) => clamp(1 - Math.max(0, 28 - h, h - 34) / 6, 0, 1), crack = (S.med === "water" || S.med === "brine") && (s.Cr + 0.5 * s.Ni + s.Mo >= 0.9 || (S.med === "brine" && s.C >= 0.4));
    const pts = [["T_a = Ae₃ + 40…90 °C", 20 * okA], ["мөхлөг ASTM ≥ 6", 10 * okG], ["төвд мартенсит ≥ 90 %", 25 * thr], ["28–34 HRC гадаргуу ба төвд", S.tmp ? 15 * inR(Hs) + 15 * inR(Hc) : 0], ["хагарлын эрсдэлгүй", crack ? 0 : 15]];
    const sum = pts.reduce((a, p) => a + p[1], 0);
    X.result(`<b>HRC: гадаргуу ${fmtH(Hs)}, R/2 ${fmtH(Hm)}, төв ${fmtH(Hc)}</b> — ${S.tmp ? `чөлөөлсөн ${S.tmp.T} °C, ${S.tmp.h} ц (P = ${nf(S.tmp.P, 0)})` : "хатаасан төлөв"}. ` +
      `Төвд мартенсит ${nf(fM[0] * 100, 0)} %, бейнит ${nf(fB[0] * 100, 0)} %, феррит+перлит ${nf((fF[0] + fP[0] + Math.max(0, 1 - A0[0])) * 100, 0)} %; гадаргууд мартенсит ${nf(fM[NR - 1] * 100, 0)} %. Мөхлөг ASTM ${nf(S.G, 1)}. ` +
      `${s.n}: Ae₁ ${nf(s.Ae1, 0)}, Ae₃ ${nf(s.Ae3, 0)}, M_s ${nf(s.Ms, 0)} °C.<br>Сайжруулалтын зорилт (28–34 HRC): ${pts.map((p) => `${p[0]} ${nf(p[1], 0)}`).join(" · ")} → <b>${nf(sum, 0)}/100</b>` +
      (crack ? "<br>Хагарлын эрсдэл: хайлштай ганг ус/давсны уусмалд хатаахад гадаргуу ба төвийн мартенситийн хувирлын хугацааны зөрүүгээс суналтын хүчдэл ихэснэ — тосонд хатаа." : "") +
      (S.Tmax < s.Ae3 ? "<br>T_a < Ae₃: бүрэн аустенитжээгүй — феррит үлдэж хатуулаг буурна." : "") + (Gr < 6 ? "<br>Хэт халаалт: мөхлөг томорч (ASTM < 6) зуурамтгай чанар буурна." : "") +
      (S.tmp && S.tmp.T >= 250 && S.tmp.T <= 400 ? "<br>250–400 °C: мартенситийн чөлөөлөлтийн хэврэгшил (TME) — цохилтын бат бэх буурна." : ""));
    X.step(4); profile();
  }
  function profile() { const s = cur(), a = [], b = [];
    for (let k = -(NR - 1); k <= NR - 1; k++) { const i = Math.abs(k), r = +(k / (NR - 1)).toFixed(3); a.push([r, +hrc(hvNode(s, i, null)).toFixed(1)]); if (S.tmp) b.push([r, +hrc(hvNode(s, i, S.tmp)).toFixed(1)]); }
    S.prof = a; S.profT = S.tmp ? b : null; if (P.ch === "prof") setChart(); }
  function jomAct() {
    if (jAnim) return X.note("Жоминигийн сорил явагдаж байна", true);
    const s = steel(P.stl, S.ph === "idle" ? 8 : S.G), Ta = Math.max(+P.ta, s.Ae3 + 30), r = jominy(s, Ta); jRes[s.k] = r.J; jAnim = { t: 0, hist: r.hist, ht: r.histT, k: 0 }; jHas = false;
    for (let i = 0; i < NJ; i++) jH[i] = r.hrcN[i];
    X.note(`Жомини ${s.n} (${nf(Ta, 0)} °C): J1.5 = ${nf(r.J[0][1], 0)}, J9 = ${nf(r.J[4][1], 0)}, J25 = ${nf(r.J[9][1], 0)} HRC`); X.step(4);
    if (P.ch !== "jom") X.setParam("ch", "jom"); setChart();
  }
  function plotSample() { if (P.ch === "cool" || P.ch === "cct") setChart(); }
  function setChart() {
    X.plotClear(); const c = P.ch, s = cur();
    if (c === "cct") { const cc = setCCT(), L = (a) => a.map((p) => [+lg(p[0]).toFixed(3), p[1]]);
      X.chartCfg({ x: "lg t, с (T_a-аас)", y: "T, °C", type: "line", series: [{ n: "Феррит 1 %", c: "#2563eb" }, { n: "Перлит 1 %", c: "#16a34a" }, { n: "Бейнит 1 %", c: "#f59e0b" }, { n: "Дээж: гадаргуу", c: "#dc2626" }, { n: "Дээж: төв", c: "#7c3aed" }],
        lines: [{ y: s.Ae3, n: `Ae₃ ${nf(s.Ae3, 0)}`, c: "#94a3b8" }, { y: s.Ae1, n: `Ae₁ ${nf(s.Ae1, 0)}`, c: "#94a3b8" }, { y: s.Ms, n: `M_s ${nf(s.Ms, 0)}`, c: "#e11d48" }], xr: [-1, 5], yr: [0, 950] });
      X.plotSet(0, L(cc.F)); X.plotSet(1, L(cc.P)); X.plotSet(2, L(cc.B)); X.plotSet(3, S.trc.map((p) => [p[0], p[1]])); X.plotSet(4, S.trc.map((p) => [p[0], p[2]])); return; }
    if (c === "prof") { X.chartCfg({ x: "r/R (−1 … 1, огтлол)", y: "HRC", type: "both", series: [{ n: "Хатаасан", c: "#dc2626" }, { n: "Чөлөөлсөн", c: "#2563eb" }], lines: [{ y: 28, n: "28", c: "#16a34a" }, { y: 34, n: "34", c: "#16a34a" }], xr: [-1, 1], yr: [10, 66] });
      if (S.prof) X.plotSet(0, S.prof); if (S.profT) X.plotSet(1, S.profT); return; }
    if (c === "jom") { const ks = Object.keys(STL); X.chartCfg({ x: "Хатаасан төгсгөлөөс зай J, мм", y: "HRC", type: "both", series: ks.map((k) => ({ n: STL[k].n, c: STL[k].col })), lines: [], xr: [0, 50], yr: [10, 66] });
      ks.forEach((k, i) => { if (Array.isArray(jRes[k])) X.plotSet(i, jRes[k]); }); return; }
    X.chartCfg({ x: "t, с (хатаалт эхэлснээс)", y: "T, °C", type: "line", series: [{ n: "Гадаргуу", c: "#dc2626" }, { n: "R/2", c: "#f59e0b" }, { n: "Төв", c: "#2563eb" }], lines: [{ y: s.Ae1, n: "Ae₁", c: "#94a3b8" }, { y: s.Ms, n: "M_s", c: "#e11d48" }], xr: undefined, yr: undefined });
    [0, 1, 2].forEach((k) => X.plotSet(k, S.tr.map((p) => [p[0], p[k + 1]])));
  }
  function drawCCT() {
    const cc = setCCT(), s = cur(), key = `${ccKey}|${S.trc.length}|${S.med}`; if (!drawKey(cctB.scr, key)) return;
    cctB.scr.set((c, W, H) => { c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
      txt(c, `CCT: ${s.n}, T_a ${nf(cc.Ta, 0)} °C, ASTM ${nf(s.G, 1)}`, 20, 26, { f: F(26, 800), c: "#0f172a" });
      const cv = [];
      for (let k = 1; k < cc.tau.length; k += 2) { const tau = cc.tau[k], pts = []; for (let j = 0; j <= 40; j++) { const t = 0.1 * Math.pow(10, j * 0.15), T0 = 25 + (cc.Ta - 25) * Math.exp(-t / tau); if (T0 < 40) break; pts.push([t, T0]); } cv.push({ pts, c: "#cbd5e1", w: 2 }); }
      const trS = S.tr.filter((p) => p[0] >= 0.1), G2 = gplot(c, 6, 46, W - 12, H - 52, cv.concat([{ pts: cc.F, c: "#2563eb", w: 4 }, { pts: cc.P, c: "#16a34a", w: 4 }, { pts: cc.B, c: "#f59e0b", w: 4 },
        { pts: trS.map((p) => [p[0], p[1]]), c: "#dc2626", w: 4 }, { pts: trS.map((p) => [p[0], p[3]]), c: "#7c3aed", w: 4, dash: [12, 6] }]),
        { fs: 18, logx: true, xr: [0.1, 1e5], yr: [0, 950], xl: "t, с (T_a-аас, лог)", yl: "T, °C", lines: [{ y: s.Ae3, n: "Ae₃", c: "#64748b" }, { y: s.Ae1, n: "Ae₁", c: "#64748b" }, { y: s.Ms, n: "M_s", c: "#e11d48" }], l: 66, b: 52 });
      for (let k = 1; k < cc.tau.length; k += 4) { const tE = cc.tau[k] * Math.log((cc.Ta - 25) / 60); if (tE > 0.1 && tE < 1e5) txt(c, `${cc.hv[k]} HV`, G2.sx(tE), G2.sy(90), { f: F(16, 800), c: "#334155", a: "center", halo: "#ffffff" }); }
      [["Феррит", "#2563eb"], ["Перлит", "#16a34a"], ["Бейнит", "#f59e0b"], ["Гадаргуу", "#dc2626"], ["Төв", "#7c3aed"]].forEach(([n, col], k) => { c.fillStyle = col; c.fillRect(W - 190, 74 + k * 28, 24, 8); txt(c, n, W - 158, 78 + k * 28, { f: F(18, 700), c: "#0f172a", halo: "#ffffff" }); }); });
  }
  /* ---- дүрслэл ---- */
  function paintSample() {
    const colA = capG.attributes.color, pa = capG.attributes.position;
    for (let v = 0; v < pa.count; v++) { const r = Math.hypot(pa.getX(v), pa.getY(v)) / 0.5, i = Math.round(clamp(r, 0, 1) * (NR - 1)), T0 = Tn[i];
      if (T0 > 500) { ramp(HOT, T0, _h); colA.setXYZ(v, _h[0], _h[1], _h[2]); continue; }
      const m = fM[i], b = fB[i], f = Math.max(0, 1 - m - b); _c[0] = m * 0.78 + b * 0.56 + f * 0.52; _c[1] = m * 0.82 + b * 0.58 + f * 0.42; _c[2] = m * 0.9 + b * 0.42 + f * 0.34;
      colA.setXYZ(v, _c[0], _c[1], _c[2]); }
    colA.needsUpdate = true; hotC(smpM.emissive, Tn[NR - 1], glowK(Tn[NR - 1]));
  }
  function paintJom(Tj) {
    const col = jbG.attributes.color, pa = jbG.attributes.position;
    for (let v = 0; v < pa.count; v++) { const i = Math.round(clamp(pa.getY(v) / JH, 0, 1) * (NJ - 1));
      if (Tj && Tj[i] > 500) { ramp(HOT, Tj[i], _h); col.setXYZ(v, _h[0], _h[1], _h[2]); }
      else if (jHas) { ramp(JHC, jH[i], _h); col.setXYZ(v, _h[0], _h[1], _h[2]); } else col.setXYZ(v, 0.62, 0.64, 0.68); }
    col.needsUpdate = true;
  }
  function placeSample(dt) {
    const hgt = smp.scale.y; let p = POS[S.at] || POS.tray;
    if (anim) { anim.t += dt / 1.5; const u = ease(Math.min(1, anim.t)); _p[0] = lerp(anim.a[0], anim.b[0], u); _p[1] = lerp(anim.a[1], anim.b[1], u) + Math.sin(Math.PI * u) * 1.9; _p[2] = lerp(anim.a[2], anim.b[2], u); p = _p;
      if (anim.t >= 1) { S.at = anim.at; const f = anim.then; anim = null; door.userData.open = 0; p = POS[S.at]; if (f) f(); } }
    smp.position.set(p[0], p[1], p[2]);
    tong.visible = !!anim || (S.ph === "cool" && TKX[S.at] !== undefined); if (tong.visible) tong.position.set(p[0], p[1] + hgt * 0.7, p[2]);
    hang.visible = !anim && S.at === "air"; if (hang.visible) { hang.position.set(p[0], p[1] + hgt, p[2]); hang.scale.y = Math.max(0.05, 2.0 - p[1] - hgt); }
    door.position.y = lerp(door.position.y, door.userData.open ? 2.3 : 0.85, 1 - Math.exp(-dt * 5));
  }
  function fxStep(dt) {
    if (S.ph === "cool" && TKX[S.at] !== undefined) {
      const Ts = Tn[NR - 1], oil = S.at === "oil", rate = Ts > 110 ? (oil ? 70 : 140) * clamp((Ts - 100) / 500, 0.15, 1) * (lo ? 0.5 : 1) : 0, x = TKX[S.at];
      S.ast += dt * rate; while (S.ast >= 1) { S.ast -= 1; const k = oil ? (Ts > 450 && Rv() < 0.3 ? 2 : 1) : 0; fx.emit(x + (Rv() - 0.5) * 0.6, 1.12, 0.5 + (Rv() - 0.5) * 0.5, (Rv() - 0.5) * 0.25, 0.5 + Rv() * 0.7, (Rv() - 0.5) * 0.25, 1.1 + Rv() * 0.9, 0.12 + Rv() * 0.1, k); }
    }
    fx.step(dt, -0.25, 0.6);
  }
  function onEv(e) {
    if (e === "hold") X.note("Төв T хүрлээ — барих хугацаа эхэллээ");
    else if (e === "held") { X.note("Барих хугацаа дууслаа — орчноо сонгоод «Гаргаж хөргөх»"); X.step(1); }
    else if (e === "done") { X.note(`Хөрлөө (${nf((S.t - S.tq) / 60, 1)} мин): төвд мартенсит ${nf(fM[0] * 100, 0)} %, гадаргууд ${nf(fM[NR - 1] * 100, 0)} %`); X.step(2); if (S.at !== "air") moveTo("tray"); profile(); }
    else if (e === "tdone") { X.note(`Чөлөөлөлт дууслаа: P = ${nf(S.tmp.P, 0)} — «HRC хэмжих»`); X.step(3); moveTo("tray"); profile(); }
  }
  function record() {
    const tt = S.t - S.tq; if (S.tr.length && tt - S.tr[S.tr.length - 1][0] < Math.max(0.25, tt * 0.03)) return;
    const row = [+tt.toFixed(2), Math.round(Tn[NR - 1]), Math.round(Tn[NR >> 1]), Math.round(Tn[0])], lt = +lg(Math.max(0.1, tt)).toFixed(3);
    S.tr.push(row); S.trc.push([lt, row[1], row[3]]); if (S.tr.length > 400) { S.tr.shift(); S.trc.shift(); }
    if (P.ch === "cool") { X.plot(0, row[0], row[1]); X.plot(1, row[0], row[2]); X.plot(2, row[0], row[3]); } else if (P.ch === "cct") { X.plot(3, lt, row[1]); X.plot(4, lt, row[3]); }
  }
  function status() {
    switch (S.ph) {   // зөвхөн идэвхтэй төлөвийн мөрийг үүсгэнэ (8 Гц)
      case "idle": return "Дээж бэлэн — «Зууханд халаах»";
      case "heat": return `Халааж байна · төв ${nf(Tn[0], 0)} °C`;
      case "hold": return `Барьж байна ${nf(S.hold / 60, 0)}/${+P.th} мин · ASTM ${nf(S.G, 1)}`;
      case "xfer": return "Зуухнаас гаргаж байна";
      case "cool": return `${MED[S.med] ? MED[S.med].s : ""}: гадаргуу ${nf(Tn[NR - 1], 0)} / төв ${nf(Tn[0], 0)} °C${TKX[S.med] !== undefined ? ` · ×${nf(qMul(), 0)}` : ""}`;
      case "temp": return `Чөлөөлж байна ${nf(S.hold / 3600, 1)}/${+P.tth} ц`;
      case "done": return S.tmp ? "Чөлөөлсөн — «HRC хэмжих»" : "Хатаасан — чөлөөлөх эсвэл HRC хэмжих";
      default: return "";
    }
  }
  const I = {
    title: "Дулааны боловсруулалт: аустенитжуулах, ус/тос/агаарт хатаах (CCT, Шайлийн нэмэгдэх дүрэм), чөлөөлөх (Холломон–Жаффе), Жоминигийн сорил",
    goal: "Ган, диаметр, аустенитжуулах T ба хугацаа, хөргөх орчныг сонгож дээжийг <b>хатааж</b>, дараа нь <b>чөлөөлөөд</b> HRC-г гадаргуу ба төвд хэмжинэ. " +
      "Зорилт — сайжруулалт: бүх огтлолд <b>28–34 HRC</b>, төвд мартенсит ≥ 90 %, мөхлөг ASTM ≥ 6, хагарлын эрсдэлгүй. CCT диаграмм ба Жоминигийн муруйгаар гангуудын хатаагдах чанарыг харьцуул.",
    kit: ["Камерын зуух ≤ 1150 °C, термопар", "Хатаах сав: ус, 10 % давсны уусмал, тос (60 °C); агаарын тавиур", "Дээж: C45, 41Cr4, 42CrMo4, 34CrNiMo6 — Ø10, 25, 50 мм", "Жоминигийн төхөөрөмж (ISO 642 / ASTM A255)", "Роквеллийн хатуулаг хэмжигч (HRC)", "Хавчуур, нүүрний хаалт, халуунд тэсвэртэй бээлий"],
    theory: "<p><b>Хөргөлт:</b> урт цилиндрийн радиаль дулаан дамжуулал ρc·∂T/∂t = (1/r)·∂(r·k·∂T/∂r)/∂r + q̇, гадаргуу дээр −k·∂T/∂r = h(T_s)·(T_s − T_∞). h(T) нь уурын хальс, бөмбөлөгт буцлалт, конвекцын үетэй (ус, давс, тос — сургалтын утга); агаар ба зууханд конвекц + цацраг (ε = 0.82). Далд (backward Euler) схем, Томасын алгоритм; Bi = hR/k < 0.1 үед бөөгнөрсөн загвар. ρc = 4.6 МЖ/(м³·К), k = 30 Вт/(м·К) — сургалтын утга.</p>" +
      "<p><b>Аустенитжуулалт:</b> Ae₃ = 912 − 203√C + 15.2Ni + 44.7Si + 31.5Mo − 30Mn − 11Cr, Ae₁ = 723 − 10.7Mn − 16.9Ni + 29.1Si + 16.9Cr (Кирколди–Венугопалан), хөшүүргийн дүрмээр аустенитийн хувь. Мөхлөгийн өсөлт d² − d₀² = k·t·e^{−Q/RT} (Q = 250 кЖ/моль, сургалтын утга), ASTM G = −6.64·lg ℓ(мм) − 3.29 (ASTM E112).</p>" +
      "<p><b>Хувирал (Ли–Кирколди):</b> τ(X, T) = F(C, Mn, Si, Ni, Cr, Mo)·S(X) / (2^{aG}·ΔT^n·e^{−Q/RT}); феррит (ΔT = Ae₃ − T, n = 3), перлит (Ae₁ − T, n = 3), бейнит (B_s − T, n = 2). Тасралтгүй хөргөлтөд Шайлийн нэмэгдэх дүрэм Σ Δt/τ₁(T) = S(X). M_s = 561 − 474C − 33Mn − 17Ni − 17Cr − 21Mo (Стивен–Хейнс, 1956); доош нь Койстинен–Марбургер f_M = f_A·(1 − e^{−0.011(M_s − T)}). Хувирлын дулаан 550/300 МЖ/м³.</p>" +
      "<p><b>Хатуулаг (Майньер):</b> HV = Σ f_i·HV_i(C, Si, Mn, Ni, Cr, Mo, lg V_r), V_r — 700 °C-ийн хөргөлтийн хурд, °C/ц; HV → HRC — ASTM E140. <b>Чөлөөлөлт:</b> Холломон–Жаффе P = T_K·(20 + lg t_ц); P > 8000 үед мартенситийн HV шугамаар буурна, Cr, Mo, Ni удаашруулна (коэффициент — сургалтын утга). " +
      "<b>Жомини (ISO 642):</b> 1D тэнхлэгийн далд схем, хатаах төгсгөлд h ≈ 2·10⁴ Вт/(м²·К), хажуу нь агаарт; J-муруй нь гангийн хатаагдах чанар. CCT нь Ньютоны хөргөлтийн 18 муруйгаар тооцсон.</p>",
    safety: "Халуун дээжийг зөвхөн хуурай, халаасан хавчуураар барина; нүүрний хаалт, халуунд тэсвэртэй бээлий, хормогч, хаалттай гутал. Тосонд хатаахдаа дээжийг хурдан, бүрэн дүрнэ — хагас дүрвэл тос дүрэлзэнэ; сав тагтай, CO₂ эсвэл нунтаг гал унтраагуур бэлэн, тосны T дүрэлзэх цэгээс доош. " +
      "Ус, давсны уусмалын уур түлэгдэл үүсгэнэ; нойтон багаж халуун тос руу бүү оруул. Зуухны хаалгыг нээхэд цацраг дулаан — хажуунаас зогсож нүдний хамгаалалт зүү. Хамгаалалтын хийтэй зууханд CO/N₂ мэдрэгч, агааржуулалт. Хатаасан дээж хэврэг — чөлөөлөхөөс өмнө цохиж болохгүй.",
    steps: ["Ган, диаметр, T_a (Ae₃ + 40…90 °C), барих хугацааг сонгоод зууханд хийнэ", "Төвийг T_a хүртэл халааж барина (мөхлөгийн өсөлтийг ажигла)", "Орчныг сонгож хатаана — CCT дээр гадаргуу/төвийн муруйг хар", "Холломон–Жаффегийн P-ээр чөлөөлөх T, хугацааг сонгож чөлөөлнө", "HRC хэмжиж огтлолын профайл, Жоминигийн муруйтай харьцуулна"],
    params: [
      { k: "stl", n: "Ган", opts: Object.keys(STL).map((k) => [k, STL[k].n]), v: "c42" },
      { k: "dia", n: "Дээжийн диаметр", opts: [[10, "Ø10 мм"], [25, "Ø25 мм"], [50, "Ø50 мм"]], v: 25 },
      { k: "ta", n: "Аустенитжуулах T_a", u: "°C", min: 700, max: 1100, step: 5, v: 850 },
      { k: "th", n: "Барих хугацаа", u: "мин", min: 5, max: 120, step: 5, v: 30 },
      { k: "med", n: "Хөргөх орчин", opts: Object.keys(MED).map((k) => [k, MED[k].n]), v: "oil" },
      { k: "tt", n: "Чөлөөлөх T", u: "°C", min: 150, max: 700, step: 10, v: 500 },
      { k: "tth", n: "Чөлөөлөх хугацаа", u: "ц", min: 0.5, max: 4, step: 0.5, v: 2 },
      { k: "spd", n: "Зуух, агаарын хурдасгал", opts: [[60, "1 с = 1 мин"], [600, "1 с = 10 мин"], [3600, "1 с = 1 ц"]], v: 600 },
      { k: "ch", n: "График", opts: [["cool", "Хөргөлтийн муруй"], ["cct", "CCT + дээж"], ["prof", "Огтлолын HRC"], ["jom", "Жоминигийн муруй"]], v: "cool" },
    ],
    actions: [{ k: "heat", n: "Зууханд халаах", pri: true, icon: "fire" }, { k: "quench", n: "Гаргаж хөргөх", icon: "drop" }, { k: "temper", n: "Чөлөөлөх", icon: "timer" }, { k: "hrc", n: "HRC хэмжих", icon: "check" }, { k: "jom", n: "Жоминигийн сорил", icon: "zap" }],
    chart: { x: "t, с", y: "T, °C", type: "line", series: [{ n: "Гадаргуу", c: "#dc2626" }, { n: "R/2", c: "#f59e0b" }, { n: "Төв", c: "#2563eb" }] },
    cols: ["Ган", "D, мм", "T_a, °C", "Орчин", "Чөлөөлөлт", "HRC гадаргуу", "HRC төв", "M төвд, %", "ASTM G"],
    view: { pos: [0.4, 5.6, 14.4], target: [0.4, 1.5, -0.3] },
    reset() { S = fresh(); reset0(); setScale(); seed = newSeed(); Rv = rng(seed); anim = null; jAnim = null; jHas = false; door.userData.open = 0; door.position.y = 0.85; fx.clear(); ccKey = ""; cc0 = null;
      X.result(null); hscr.set("HRC —"); placeSample(0); paintSample(); paintJom(null); setChart(); drawCCT(); setS(fpan, [`${nf(+P.ta, 0)} °C`, "бэлэн"]); setL(lbl, status()); dirty = true; },
    onParam(k) {
      if (k === "ch") return setChart();
      if (k === "dia") { if (S.ph === "idle") { reset0(); setScale(); paintSample(); } else X.note("Диаметр дараагийн дээжид хамаарна"); }
      if (k === "stl") { if (S.ph !== "idle") X.note("Ган дараагийн дээжид хамаарна"); else setChart(); }
      if (k === "ta") { if (S.ph === "heat" || S.ph === "hold") { S.Tf = +P.ta; if (S.ph === "hold") { S.ph = "heat"; S.held = 0; } } if (P.ch === "cct") setChart(); }
      if (k === "med" && S.ph === "cool") X.note("Орчин дараагийн хатаалтад хамаарна");
      dirty = true;
    },
    onAction(k) { if (k === "heat") heatAct(); else if (k === "quench") quenchAct(); else if (k === "temper") temperAct(); else if (k === "hrc") hrcAct(); else if (k === "jom") jomAct(); },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (S.ph === "heat" || S.ph === "hold" || S.ph === "cool" || S.ph === "temp" || S.ph === "xfer") {
        const liq = S.ph === "cool" && TKX[S.med] !== undefined, hs = liq || S.ph === "xfer" ? 0.05 : 0.5, s = cur();
        let rem = dt * (S.ph === "xfer" ? 1 : liq ? qMul() : +P.spd || 600), n = 0;
        while (rem > 1e-9 && n++ < 1500) { const h = Math.min(hs, rem); rem -= h; const e = adv(s, h); if (S.ph === "cool" || S.ph === "xfer") record(); if (e) { onEv(e); break; } }
        dirty = true;
      }
      placeSample(dt); fxStep(dt);
      if (jAnim) { jAnim.t += dt; jet.visible = jAnim.t < 8; if (jAnim.t >= 8.5) { jAnim = null; jHas = true; jet.visible = false; paintJom(null); } }
      if (gT(dt)) {
        if (jAnim) { const ts = 300 * (Math.min(jAnim.t, 8) / 8) ** 2, ht = jAnim.ht; while (jAnim.k < ht.length - 1 && ht[jAnim.k + 1] <= ts) jAnim.k++; paintJom(jAnim.hist[jAnim.k]); }   // эхний минутуудыг удаан харуулна
        const fT = furT(); hotC(chM.emissive, fT, glowK(fT) * 1.1);
        if (dirty) { dirty = false; paintSample(); drawCCT(); setS(fpan, [`${nf(fT, 0)} °C`, S.ph === "hold" ? `${nf(S.hold / 60, 0)}/${+P.th} мин` : S.ph === "temp" ? `${nf(S.hold / 3600, 1)}/${+P.tth} ц` : S.ph === "heat" ? "халааж байна" : "бэлэн"]); }
        setL(lbl, status());
      }
    },
    read() {
      const s = cur();
      return [["Ae₁ / Ae₃", `${nf(s.Ae1, 0)} / ${nf(s.Ae3, 0)}`, "°C"], ["B_s / M_s", `${nf(s.Bs, 0)} / ${nf(s.Ms, 0)}`, "°C"], ["T гадаргуу / төв", `${nf(Tn[NR - 1], 0)} / ${nf(Tn[0], 0)}`, "°C"],
        ["Аустенит (төв)", nf(A0[0] * 100, 0), "%"], ["Мөхлөг", `ASTM ${nf(S.G, 1)} (${nf(S.d, 0)} мкм)`], ["h гадаргуу", nf(S.hs, 0), "Вт/(м²·К)"], ["Bi = hR/k", nf(S.bi, 2)],
        ["Төв: M / B / F+P", `${nf(fM[0] * 100, 0)} / ${nf(fB[0] * 100, 0)} / ${nf((fF[0] + fP[0]) * 100, 0)}`, "%"], ["V(700 °C) төв", V7[0] ? nf(V7[0] / 3600, 1) : "—", "K/с"],
        ["Холломон–Жаффе P", S.tmp ? nf(S.tmp.P, 0) : nf((+P.tt + 273) * (20 + lg(+P.tth)), 0)]];
    },
    busy: () => (S.ph !== "idle" && S.ph !== "done") || !!anim || !!jAnim,
    snap: () => ({ s: Object.assign({}, S, { tr: S.tr.slice(-150), trc: S.trc.slice(-150) }), T: Array.from(Tn, (v) => +v.toFixed(2)), a: ARR.map((x) => Array.from(x, (v) => +v.toPrecision(6))), j: jRes, seed }),
    load(o) {
      if (!o || !o.s || !Array.isArray(o.T) || !Array.isArray(o.a)) return; geo(+P.dia); setScale();
      S = numK(Object.assign(fresh(), o.s), fresh()); S.tr = Array.isArray(o.s.tr) ? o.s.tr : []; S.trc = Array.isArray(o.s.trc) ? o.s.trc : []; if (!POS[S.at]) S.at = "tray";
      S.tmp = S.tmp && typeof S.tmp === "object" ? { T: fin(+S.tmp.T, 600), h: fin(+S.tmp.h, 1), P: fin(+S.tmp.P, 0) } : null;
      if (!["idle", "heat", "hold", "xfer", "cool", "temp", "done"].includes(S.ph)) S.ph = "idle";
      if (S.ph === "xfer") { S.ph = "cool"; S.at = S.med === "furn" || !POS[S.med] ? "furn" : S.med; } if (S.ph === "cool" && !MED[S.med]) S.ph = "done";
      for (let i = 0; i < NR; i++) Tn[i] = fin(+o.T[i], 25); ARR.forEach((x, k) => { const src = Array.isArray(o.a[k]) ? o.a[k] : []; for (let i = 0; i < NR; i++) x[i] = fin(+src[i], k === 8 ? -1 : 0); }); dq.fill(0);
      jRes = o.j && typeof o.j === "object" ? o.j : {}; seed = (o.seed >>> 0) || 9; Rv = rng(seed); anim = null; jAnim = null; ccKey = ""; door.userData.open = 0; setChart(); dirty = true;
    },
    dispose() {},
  };
  shadow(fur); shadow(jg); shadow(hg); return I;
};

L.sim("metl", (X, mode, sub) => (M[mode] || M.eaf)(X, sub));
})();
