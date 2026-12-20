/* surgalt.mn — лабораторийн хөдөлгүүр «lthr»: арьс шир боловсруулалт, үйлдвэрлэлийн технологи (ангилал «Арьс боловсруулалт»).
   struct — түүхий арьсны давхаргын бүтэц (эпидерм, хялгасан, хүрээний, махан давхарга), коллагены багцын нэхэлтийн өнцөг, ISO 2418
            албан ёсны байрлал, ISO 2589 цаг хэлбэрийн хэмжигчээр зузааны тархалт (CV, хэвлий/сээр), төлөв солигдоход зузааны өөрчлөлт
   mech   — физик-механик сорил: ISO 3376 суналт (дамббель), ISO 3377-2 давхар ирмэгийн урагдалт, ISO 5402-1 нугалалт (флексометр),
            ISO 2419 нөхцөлжүүлэлт (RH), нурууны дагуу/хөндлөн чиглэлийн анизотропи, шаардлагатай тулгалт
   beam   — усан цех: дэвтээлт (чийг шингээлт, давс ялгаралт, °Bé), шохойжуулалт (Na₂S + Ca(OH)₂ — үс уусгалт, хавдалт, нээгдэл),
            шохой ялгалт + ферментлэх ((NH₄)₂SO₄ эсвэл CO₂, фенолфталейны огтлол) — зузааны дагуух 1D тархалт–урвалын загвар
   tan    — хромын идээлгэ: пикель (pH, ≥ 6 °Bé, бромкрезолын ногоон огтлол), BCS 33 % суурьшилт, нэвчилт ба бэхжилтийн өрсөлдөөн,
            MgO-оор суурьшуулах, Cr₂O₃ шингээлт, шавхалт, агшилтын температур Ts (ISO 3380)
   dye    — саармагжуулах, будах, тосжуулах, шоргоолжны хүчлээр бэхжүүлэх: орон нутгийн pH → будгийн нэвчилт/холбогдолт, CIELAB ΔE,
            зөөлрөл (ISO 17235), өнгөлгөөний хальс ба Veslic үрэлтийн тогтвор (ISO 11640, саарал шатлал)
   qc     — сорт ангилал: гэрлийн ширээн дээр налуу гэрлээр согог (тамга, хачиг, өргөст утас, нүх, хуулалтын зүсэлт, судал, үрчлээ,
            арьсны ялааны сорви) тэмдэглэж ашиглагдах талбай, сорт, ISO 11646 талбай, үнэлгээ
   chem   — химийн шинжилгээ: Cr(VI) ISO 17075-1 (дифенилкарбазид, 540 нм, тохируулгын муруй), чийг ISO 4684, тос ISO 4048 (Сокслет),
            Cr₂O₃ ISO 5398-1 (исэлдүүлж иодометрээр титрлэх)
   prod   — гутал/цүнхний эсгүүрийг арьсан дээр чанарын бүс, суналтын чиглэл, согог, зайг тооцож байрлуулах (nesting), клик пресс,
            гарц ба нэг хос/цүнхэнд ногдох ft²
   flow   — арьс ширний үйлдвэрийн урсгалын масс баланс: 9 үе шатны ус, химийн бодис, хатуу хаягдал, COD, Cr, N, сульфид;
            уламжлалт ба цэвэр технологи (үс хадгалах, CO₂, хромын эргэлт, багцаар угаах), EU BREF-ийн жишигтэй харьцуулах
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм (диорамын масштаб); тооцоо мм, г/л, %, ц, м³/т-оор.
   Кадр бүрд геометр, материал үүсгэхгүй; давтагдах биет — InstancedMesh; санамсаргүй тоо — seed-тэй mulberry32 (snap/load-д хадгална). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => { const x = +v; return Number.isFinite(x) ? clamp(x, a, b) : d; };
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => Number.isFinite(v) ? String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—";
const mean = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN;
const sdev = (a) => { if (a.length < 2) return NaN; const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const isLow = () => innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
const oneOf = (v, list, d) => list.includes(v) ? v : d;
// seed-тэй санамсаргүй тоо (mulberry32) — хамтрагчид ижил өгөгдөл харна; .g() — стандарт хэвийн
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Math.random() * 2 ** 31) >>> 0) || 1;
// seed-тэй 2D утгын шуугиан (n×n тор, хоёр шугаман) → [−1, 1]; u, v ∈ [−1, 1]
function noise2(seed, n = 9) {
  const r = rng(seed), g = new Float32Array(n * n); for (let k = 0; k < g.length; k++) g[k] = r() * 2 - 1;
  return (u, v) => { const x = clamp((u + 1) / 2 * (n - 1), 0, n - 1.001), y = clamp((v + 1) / 2 * (n - 1), 0, n - 1.001), i = x | 0, j = y | 0, fx = x - i, fy = y - j;
    return lerp(lerp(g[j * n + i], g[j * n + i + 1], fx), lerp(g[(j + 1) * n + i], g[(j + 1) * n + i + 1], fx), fy); };
}
// Аррениусын хүчин зүйл: Ea (кЖ/моль), 25 °C-тэй харьцуулна
const arr = (Ea, Tc) => Math.exp(-Ea * 1000 / 8.314 * (1 / (Tc + 273.15) - 1 / 298.15));
// 1D тархалт (Фикийн 2-р хууль, явцуу схем): хил a[0] = b0, a[n−1] = b1; k = D·dt/dx² ≤ 0.4 байхаар subN-ээр хуваана
function diffuse(a, tmp, k, b0, b1) { const n = a.length; a[0] = b0; a[n - 1] = b1; for (let i = 1; i < n - 1; i++) tmp[i] = a[i] + k * (a[i - 1] - 2 * a[i] + a[i + 1]); for (let i = 1; i < n - 1; i++) a[i] = tmp[i]; }
const subN = (D, dx, dt) => Math.min(300, Math.max(1, Math.ceil(D * dt / (0.4 * dx * dx))));
// CIELAB (D65) → sRGB hex
function lab2hex(Ls, a, b) {
  const fy = (Ls + 16) / 116, fx = fy + a / 500, fz = fy - b / 200, f = (t) => t > 0.206897 ? t * t * t : (t - 16 / 116) / 7.787;
  const X0 = 0.95047 * f(fx), Y0 = f(fy), Z0 = 1.08883 * f(fz);
  const rl = 3.2406 * X0 - 1.5372 * Y0 - 0.4986 * Z0, gl = -0.9689 * X0 + 1.8758 * Y0 + 0.0415 * Z0, bl = 0.0557 * X0 - 0.204 * Y0 + 1.057 * Z0;
  const g = (c) => { c = Math.max(0, fin(c)); return Math.round(255 * clamp(c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055, 0, 1)); };
  return "#" + [rl, gl, bl].map((c) => g(c).toString(16).padStart(2, "0")).join("");
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(20); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.mw) { const w = c.measureText(s).width; if (w > o.mw) c.font = (o.f || F(20)).replace(/(\d+(\.\d+)?)px/, (m, p) => Math.max(12, (+p * o.mw / w) | 0) + "px"); } c.fillStyle = o.c || "#e2e8f0"; c.fillText(s, x, y); }
// канвас доторх жижиг график: pts [[x,y],…], хүрээ xr, yr
function spark(c, pts, x, y, w, h, xr, yr, col, lw = 3) {
  if (!pts || pts.length < 2) return; c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
  pts.forEach((p, i) => { const px = x + (p[0] - xr[0]) / (xr[1] - xr[0] || 1) * w, py = y + h - (clamp(p[1], yr[0], yr[1]) - yr[0]) / (yr[1] - yr[0] || 1) * h; i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke();
}

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); return m; }
function put(im, i, x, y, z, sx = 1, sy = sx, sz = sx, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function putE(im, i, x, y, z, rx, ry, rz, sx = 1, sy = 1, sz = 1) { _e.set(rx, ry, rz, "YXZ"); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hideI(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
function done(im) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
// урьдчилан хуваарилсан буфертэй шугам (Line): set([[x,y,z],…])
function pline(X, n, hex, o = {}) {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(a, 3)); g.setDrawRange(0, 0);
  const ln = new (o.loop ? T.LineLoop : T.Line)(g, new T.LineBasicMaterial({ color: X.col(hex), transparent: o.op != null, opacity: o.op ?? 1, toneMapped: false })); ln.frustumCulled = false; ln.renderOrder = 4; (o.parent || X.g).add(ln);
  return { ln, set(pts) { const m = Math.min(n, pts.length); for (let i = 0; i < m; i++) { a[i * 3] = pts[i][0]; a[i * 3 + 1] = pts[i][1]; a[i * 3 + 2] = pts[i][2]; } g.attributes.position.needsUpdate = true; g.setDrawRange(0, m); } };
}
// хөлтэй самбар (X.screen): {g, scr}
function board(X, w, h, y0, o = {}) {
  const g = new T.Group(), scr = X.screen(w, h, { px: o.px || 768, bg: o.bg || "#0b1220" });
  const back = X.rbox(w + 0.16, h + 0.16, 0.08, 0.03, "#1f2937", { r: 0.5 }); back.position.set(0, y0 - 0.08, -0.05); g.add(back);
  scr.mesh.position.set(0, y0 + h / 2, 0); g.add(scr.mesh);
  if (y0 > 0.05) { const leg = X.cyl(0.05, 0.06, y0, "#475569", { m: 0.5 }); leg.position.z = -0.06; g.add(leg); const ft = X.box(Math.min(1.2, w * 0.5), 0.04, 0.5, "#334155"); ft.position.z = -0.06; g.add(ft); }
  return { g, scr };
}
// заагчийн цохилт: ptr.hit(obj) — сүүлийн даралтын туяагаар объектыг огтолно (uv, point)
function ptrTrack(X) {
  const P = { e: null, rc: new T.Raycaster() }, h = (e) => { P.e = { clientX: e.clientX, clientY: e.clientY }; };
  addEventListener("pointerdown", h, true); addEventListener("pointerup", h, true);
  P.hit = (obj) => { if (!P.e) return null; const r = X.ray(P.e); if (!r) return null; P.rc.ray.copy(r); return P.rc.intersectObject(obj, false)[0] || null; };
  P.off = () => { removeEventListener("pointerdown", h, true); removeEventListener("pointerup", h, true); };
  return P;
}
// лабораторийн туршилтын бөмбөр (тэнхлэг z, урд таг тунгалаг, дотор шон): {g, cy, step(dt, rpm), setFloat(hex, f, op), setHide(hex), swell(k)}
function drum(X, o = {}) {
  const R = o.r || 1.4, D = o.d || 1.2, n = o.n || 7, g = new T.Group(), cy = R + 0.5, rIn = R * 0.8;
  g.add(X.rbox(R * 2 + 0.7, 0.24, D + 1.4, 0.05, "#3f4a5a", { r: 0.5, m: 0.3 }));
  const post = X.rbox(0.9, cy + 0.2, 0.55, 0.05, "#64748b", { r: 0.45, m: 0.35 }); post.position.set(0, 0.24, -D / 2 - 0.5); g.add(post);
  const mot = X.rbox(0.8, 0.6, 0.7, 0.06, "#1f6f8b", { r: 0.4, m: 0.4 }); mot.position.set(0, 0.24, -D / 2 - 0.5 + 0.0); mot.position.x = R * 0.9; g.add(mot);
  const rot = new T.Group(); rot.position.set(0, cy, 0); g.add(rot);
  const [cv, c] = canvas(512, 64);
  for (let i = 0; i < 24; i++) { c.fillStyle = i % 2 ? "#9b6b3c" : "#8b5e34"; c.fillRect(i * 512 / 24, 0, 512 / 24 + 1, 64); c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(i * 512 / 24, 0, 1.5, 64); }
  c.fillStyle = "#2b2f36"; c.fillRect(0, 4, 512, 7); c.fillRect(0, 53, 512, 7);
  const tex = ctex(cv); tex.wrapS = T.RepeatWrapping;
  const bg = new T.CylinderGeometry(R, R, D, 48, 1, true); bg.rotateX(Math.PI / 2);
  rot.add(new T.Mesh(bg, new T.MeshStandardMaterial({ map: tex, roughness: 0.8, side: T.DoubleSide })));
  const back = new T.Mesh(new T.CircleGeometry(R, 48), X.mat("#6f4a2a", { r: 0.85 })); back.position.z = -D / 2; rot.add(back);
  const door = X.rbox(0.7, 0.06, D * 0.5, 0.02, "#374151", { m: 0.6 }); door.position.set(0, R - 0.02, 0); rot.add(door);
  const pegs = new T.InstancedMesh(new T.CylinderGeometry(0.06, 0.06, D * 0.92, 8).rotateX(Math.PI / 2), X.mat("#5b3b1f", { r: 0.8 }), 6);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; _m4.makeTranslation(Math.cos(a) * (R - 0.1), Math.sin(a) * (R - 0.1), 0); pegs.setMatrixAt(i, _m4); } rot.add(pegs);
  const glass = new T.Mesh(new T.CircleGeometry(R, 48), X.glass()); glass.position.set(0, cy, D / 2); glass.renderOrder = 5; g.add(glass);
  const ring = new T.Mesh(new T.TorusGeometry(R, 0.07, 8, 56), X.mat("#9ca3af", { m: 0.85, r: 0.3 })); ring.position.set(0, cy, D / 2); g.add(ring);
  // хөвөгч (float) — тойргийн сегмент; түвшин өөрчлөгдөхөд л геометрийг дахин барина
  const fm = new T.MeshStandardMaterial({ color: X.col("#c9d6c4"), transparent: true, opacity: 0.6, roughness: 0.15, depthWrite: false });
  const fl = new T.Mesh(new T.BufferGeometry(), fm); fl.position.set(0, cy, 0); fl.renderOrder = 3; g.add(fl);
  let lvl = -1;
  function setFloat(hex, f, op) {
    fm.color.copy(X.col(hex)); if (op != null) fm.opacity = op; f = clamp(fin(f), 0, 0.6); if (Math.abs(f - lvl) < 1e-3) return; lvl = f; fl.visible = f > 0.01; if (!fl.visible) return;
    const r0 = R * 0.97, yl = -r0 + f * 2 * r0, b = Math.acos(clamp(-yl / r0, -1, 1)), sh = new T.Shape();
    for (let k = 0; k <= 28; k++) { const t = -b + 2 * b * k / 28, x = r0 * Math.sin(t), y = -r0 * Math.cos(t); if (k) sh.lineTo(x, y); else sh.moveTo(x, y); }
    sh.closePath(); const eg = new T.ExtrudeGeometry(sh, { depth: D * 0.96, bevelEnabled: false, curveSegments: 4 }); eg.translate(0, 0, -D * 0.48); fl.geometry.dispose(); fl.geometry = eg;
  }
  const pm = X.mat("#efe3cf", { r: 0.7 }), pcs = imesh(X, new T.BoxGeometry(0.62, 0.05, D * 0.6), pm, n, g); pcs.position.set(0, cy, 0);
  const S = Array.from({ length: n }, (_, i) => ({ m: 0, a: i / n * 1.2 - 0.5, x: 0, y: -rIn, vx: 0, vy: 0, sp: 0, z: (i % 3 - 1) * D * 0.17, rel: 1.25 + (i % 4) * 0.13 }));
  let sw = 1;
  function step(dt, rpm) {
    const w = rpm * TAU / 60; rot.rotation.z += w * dt;
    for (let i = 0; i < n; i++) {
      const p = S[i];
      if (p.m === 0) { p.a += w * dt; if (w <= 0.05 && p.a > 0.5) p.a -= dt * 0.8; p.x = rIn * Math.sin(p.a); p.y = -rIn * Math.cos(p.a); p.sp = p.a;
        if (w > 0.05 && p.a > p.rel) { p.m = 1; p.vx = w * rIn * Math.cos(p.a) * 0.6; p.vy = w * rIn * Math.sin(p.a) * 0.6; } }
      else { p.vy -= 22 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.sp += 4 * dt; const r2 = p.x * p.x + p.y * p.y;
        if (r2 >= rIn * rIn) { if (p.y < 0) { p.m = 0; p.a = Math.atan2(p.x, -p.y); } else { const k = rIn / Math.sqrt(r2); p.x *= k; p.y *= k; p.vx *= -0.3; } } }
      putE(pcs, i, p.x, p.y, p.z, 0, 0, p.sp, 1, sw, 1);
    }
    pcs.instanceMatrix.needsUpdate = true;
  }
  step(0, 0);
  return { g, cy, R, D, step, setFloat, setHide: (hex) => pm.color.copy(X.col(hex)), swell: (k) => { sw = clamp(fin(k, 1), 0.5, 3); }, extra: [tex] };
}
// шилэн лонхнууд (урвалж): list [[шошго, өнгө], …] → group
function bottles(X, list, x0, z, dx = 0.75) { const g = new T.Group(); list.forEach(([lb, c], i) => { const b = X.bottle({ label: lb, color: c, h: 1.0, r: 0.27 }); b.position.set(x0 + i * dx, 0, z); g.add(b); }); X.g.add(g); return g; }

/* ---------- арьсны хэлбэр: u — нурууны дагуу (сүүл −1 … толгой +1), v — нурууны шугамаас хэвлий хүртэл (−1 … 1) ---------- */
const BUMPS = [[1.0, 0.2, 0.13], [-1.0, 0.2, 0.13], [2.3, 0.22, 0.13], [-2.3, 0.22, 0.13], [0, 0.1, 0.33], [Math.PI, 0.1, 0.07], [-Math.PI, 0.1, 0.07], [Math.PI / 2, -0.05, 0.3], [-Math.PI / 2, -0.05, 0.3]];
const ell = (th) => 1 / Math.sqrt((Math.cos(th) / 0.86) ** 2 + (Math.sin(th) / 0.74) ** 2);
function hideR0(th, w = 0) { let r = ell(th); for (const [a, h, sg] of BUMPS) { let d = th - a; d = Math.atan2(Math.sin(d), Math.cos(d)); r += h * Math.exp(-d * d / (2 * sg * sg)); } return r * (1 + 0.025 * Math.sin(3 * th + w)); }
// хүснэгтээр (1024 өнцөг, w бүрт нэг удаа) — пиксел/торын нүд бүрт дуудагддаг тул
const HRN = 1024, HRT = new Map();
function hideR(th, w = 0) {
  if (!Number.isInteger(w) || w < 0 || w > 64) return hideR0(th, w);
  let t = HRT.get(w); if (!t) { t = new Float32Array(HRN + 1); for (let i = 0; i <= HRN; i++) t[i] = hideR0(-Math.PI + i / HRN * TAU, w); HRT.set(w, t); }
  const x = clamp((th + Math.PI) / TAU, 0, 1) * HRN, i = Math.min(HRN - 1, x | 0); return t[i] + (t[i + 1] - t[i]) * (x - i);
}
const inHide = (u, v, w = 0) => Math.hypot(u, v) <= hideR(Math.atan2(v, u), w);
// бүс: 0 — сээр (крупон), 1 — мөр, 2 — хүзүү, 3 — хэвлий, 4 — хөл (шанк)
const ZN = ["Сээр (крупон)", "Мөр", "Хүзүү", "Хэвлий", "Хөл (шанк)"], ZC = ["#16a34a", "#65a30d", "#ca8a04", "#ea580c", "#dc2626"];
function zoneOf(u, v) { const th = Math.atan2(v, u), r = Math.hypot(u, v); if (r > ell(th) * 0.98 && Math.abs(v) > 0.35) return 4; if (Math.abs(v) > 0.46) return 3; if (u > 0.55) return 2; if (u > 0.12) return 1; return 0; }
let AU = 0; // нормчилсон хэлбэрийн талбай (u·v нэгж²)
function hideArea() { if (AU) return AU; let n = 0; const N = 160; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (inHide((i + 0.5) / N * 2 - 1, (j + 0.5) / N * 2 - 1)) n++; return (AU = n / (N * N) * 4); }
// арьсны канвас (ImageData): fn(u, v, k) → бичнэ d[k..k+2]; гадна — тунгалаг
function paintHide(ctx, W, H, w, fn) {
  const img = ctx.createImageData(W, H), d = img.data;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = (i + 0.5) / W * 2 - 1, v = (j + 0.5) / H * 2 - 1, k = (j * W + i) * 4; if (!inHide(u, v, w)) { d[k + 3] = 0; continue; } fn(u, v, d, k); d[k + 3] = 255; }
  ctx.putImageData(img, 0, 0);
}
const hex3 = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const HEAT = ["#1e3a8a", "#0ea5e9", "#22c55e", "#facc15", "#ef4444"].map(hex3);
const heat = (t) => { t = clamp(fin(t), 0, 1) * (HEAT.length - 1); const k = Math.min(HEAT.length - 2, t | 0), f = t - k; return [0, 1, 2].map((c) => HEAT[k][c] + (HEAT[k + 1][c] - HEAT[k][c]) * f); };

const M = {};

/* ======================= struct — арьсны давхаргын бүтэц, зузааны тархалт ======================= */
M.struct = (X) => {
  const P = X.p, S = 3.2, CX = -3.5, CZ = 0.1, low = isLow(), ptr = ptrTrack(X);
  // T0 — сээрийн зузаан (мм, давсалсан түүхий), A — талбай (м²), g0 — хялгасан давхаргын хувь, A0 — сээрийн нэхэлтийн өнцөг (°), fat — тос (%), hair — огтлолд харагдах уутны тоо
  const AN = { cow: { n: "Үхэр (насанд хүрсэн)", T0: 5.4, A: 4.3, g0: 0.19, A0: 54, fat: 2, hair: 18 }, calf: { n: "Тугал", T0: 2.3, A: 1.3, g0: 0.28, A0: 60, fat: 1.5, hair: 22 },
    sheep: { n: "Хонь", T0: 2.8, A: 0.8, g0: 0.5, A0: 28, fat: 14, hair: 40 }, goat: { n: "Ямаа", T0: 2.1, A: 0.65, g0: 0.4, A0: 47, fat: 3, hair: 28 } };
  const ST = { raw: { n: "Давсалсан түүхий", k: 1, epi: 1, fl: 0.12 }, lime: { n: "Шохойжсон (хавдсан)", k: 1.65, epi: 0, fl: 0.1 }, blue: { n: "Хромоор идээлсэн (wet-blue)", k: 0.78, epi: 0, fl: 0 } };
  const PT = [["P1 ISO 2418", -0.36, 0.2], ["P2 сээрийн төв", -0.62, 0.06], ["P3 сээрийн зах", -0.22, 0.4], ["P4 мөр", 0.3, 0.14], ["P5 хүзүү", 0.7, 0.05], ["P6 хэвлий", -0.18, 0.62], ["P7 өвчүү", 0.22, 0.58], ["P8 гуяны хажуу", -0.55, 0.5], ["P9 урд хөл", 0.48, 0.74]];
  let seed = 1, nz = noise2(1), sel = 0, meas = [], mr = rng(3), anim = null, queue = [], ov = null, microOn = false;
  const an = () => AN[P.an] || AN.cow, st = () => ST[P.st] || ST.raw;
  const thick = (u, v) => { const a = an(), av = Math.abs(v); return a.T0 * (1 - 0.36 * Math.pow(sstep(0.1, 0.95, av), 1.2) + 0.09 * sstep(0.45, 0.95, u) - 0.07 * sstep(-0.55, -0.98, u)) * (1 + 0.045 * nz(u, v)) * st().k; };
  const weave = (u, v) => clamp(an().A0 * (1 - 0.42 * sstep(0.2, 0.95, Math.abs(v))) + 8 * sstep(0.4, 0.9, u) + 3 * nz(v, u), 10, 85);
  const grainF = (u, v) => clamp(an().g0 * (1 + 0.25 * sstep(0.2, 0.9, Math.abs(v))), 0.1, 0.7);
  const looseI = (u, v) => grainF(u, v) * (1 - weave(u, v) / 90) * (1 + an().fat / 8);
  const unitM = () => Math.sqrt(an().A / hideArea());
  const LIn = (x) => x < 0.15 ? "бага" : x < 0.35 ? "дунд" : "өндөр";

  /* ---- 3D: арьс, хэмжих цэг, зузаан хэмжигч, томруулсан огтлол, самбар ---- */
  X.add(X.box(2 * S + 0.3, 0.02, 2 * S + 0.2, "#30403a", { r: 0.9 }), CX, 0, CZ);
  const [hcv, hcx] = canvas(256, 256), htex = ctex(hcv);
  const hm = new T.Mesh(new T.PlaneGeometry(2 * S, 2 * S), new T.MeshStandardMaterial({ map: htex, transparent: true, alphaTest: 0.5, roughness: 0.85 }));
  hm.rotation.x = -Math.PI / 2; X.add(hm, CX, 0.035, CZ);
  X.tag(hm, "Арьс — дарж хэмжих цэгээ сонгоно", () => { const h = ptr.hit(hm); if (!h || !h.uv) return; const u = h.uv.x * 2 - 1, v = (1 - h.uv.y) * 2 - 1;
    let bi = 0, bd = 1e9; PT.forEach((p, i) => { const d = (p[1] - u) ** 2 + (p[2] - v) ** 2; if (d < bd) { bd = d; bi = i; } }); X.setParam("pt", String(bi)); choose(bi); });
  const mk = imesh(X, new T.CylinderGeometry(0.15, 0.15, 0.04, 18), X.mat("#ffffff", { r: 0.4 }), 9);
  PT.forEach((p, i) => put(mk, i, CX + p[1] * S, 0.06, CZ + p[2] * S));
  const ring = X.add(new T.Mesh(new T.TorusGeometry(0.26, 0.035, 8, 32), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.6 })), 0, 0.08, 0); ring.rotation.x = Math.PI / 2;
  const cG = X.col("#94a3b8"), cD = X.col("#22c55e"), cS = X.col("#f59e0b");
  const selL = X.label("", [0, 0.5, 0]);
  // цаг хэлбэрийн зузаан хэмжигч (ISO 2589): иш, хөл, цифер, бариул
  const gz = new T.Group(); X.g.add(gz);
  gz.add(X.cyl(0.035, 0.035, 0.95, "#d1d5db", { m: 0.85, r: 0.25 })); gz.add(X.cyl(0.11, 0.11, 0.05, "#9ca3af", { m: 0.8 }));
  const arm = X.box(0.16, 0.5, 0.16, "#334155"); arm.position.y = 0.85; gz.add(arm);
  const hous = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.16, 32), X.mat("#1f2937", { m: 0.4, r: 0.4 })); hous.rotation.x = Math.PI / 2; hous.position.y = 1.75; gz.add(hous);
  const dial = X.screen(0.86, 0.86, { px: 256, bg: "#f8fafc" }); dial.mesh.position.set(0, 1.75, 0.085); gz.add(dial.mesh);
  const hdl = X.rbox(0.9, 0.18, 0.2, 0.06, "#b91c1c"); hdl.position.set(0.7, 1.1, 0); gz.add(hdl);
  const PARK = [0.6, 0.45, 2.7]; gz.position.set(...PARK);
  X.tag(hous, "Зузаан хэмжигч ISO 2589 (0.01 мм) — дарж сонгосон цэгийг хэмжинэ", () => startMeasure([sel]));
  function drawDial(t) {
    dial.set((c, W, H) => { c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(W / 2, H / 2, W * 0.48, 0, TAU); c.fill(); c.strokeStyle = "#111827"; c.lineWidth = 6; c.stroke();
      for (let k = 0; k < 100; k += 2) { const a = -Math.PI / 2 + k / 100 * TAU, r1 = W * 0.44, r2 = k % 10 ? W * 0.4 : W * 0.35; c.strokeStyle = "#111827"; c.lineWidth = k % 10 ? 2 : 4; c.beginPath(); c.moveTo(W / 2 + Math.cos(a) * r1, H / 2 + Math.sin(a) * r1); c.lineTo(W / 2 + Math.cos(a) * r2, H / 2 + Math.sin(a) * r2); c.stroke(); }
      const a = -Math.PI / 2 + (fin(t) % 1) * TAU; c.strokeStyle = "#dc2626"; c.lineWidth = 5; c.beginPath(); c.moveTo(W / 2, H / 2); c.lineTo(W / 2 + Math.cos(a) * W * 0.4, H / 2 + Math.sin(a) * W * 0.4); c.stroke();
      txt(c, t == null ? "— мм" : nf(t, 2) + " мм", W / 2, H * 0.7, { a: "center", f: F(34, 800), c: "#0f172a" }); txt(c, "0.01 мм", W / 2, H * 0.3, { a: "center", f: F(20), c: "#475569" }); });
  }
  // томруулсан огтлолын блок: махан, хүрээний, хялгасан давхарга, эпидерм; коллагены багц, хялгасны уут, хялгас, булчирхай, өөхний эс
  const BX = 4.4, BZ = 0.9, BW = 2.8, BD = 1.6, ub = new T.BoxGeometry(1, 1, 1); ub.translate(0, 0.5, 0);
  const LY = [["Махан давхарга", "#f2d79a", "#c9dcd8"], ["Хүрээний давхарга", "#e4b49c", "#8fbcc4"], ["Хялгасан давхарга", "#f0cbbb", "#a9cfd4"], ["Эпидерм", "#7a5a4c", "#7a5a4c"]];
  const lay = LY.map(([, c]) => X.add(new T.Mesh(ub, X.mat(c, { r: 0.8, op: 0.92 })), BX, 0, BZ));
  const lbl = LY.map(([n]) => X.label(n, [BX + BW / 2 + 0.9, 0, BZ]));
  const NB = low ? 80 : 150, NF = 40, NG = 14, NFt = 60, rb = rng(12345), R5 = (n) => Float32Array.from({ length: n }, () => rb());
  const bun = imesh(X, new T.CylinderGeometry(0.03, 0.03, 0.62, 6), X.mat("#fff1e6", { r: 0.55 }), NB);
  const fol = imesh(X, new T.CylinderGeometry(0.035, 0.022, 1, 6).translate(0, -0.5, 0), X.mat("#7c4a2d", { r: 0.7 }), NF);
  const hair = imesh(X, new T.CylinderGeometry(0.012, 0.02, 1, 5).translate(0, 0.5, 0), X.mat("#3b2a20", { r: 0.8 }), NF);
  const gla = imesh(X, new T.SphereGeometry(0.07, 10, 8), X.mat("#c084fc", { r: 0.5 }), NG);
  const fat = imesh(X, new T.SphereGeometry(0.08, 10, 8), X.mat("#fde68a", { r: 0.35 }), NFt);
  const BXr = R5(NB), BYr = R5(NB), BZr = R5(NB), BAz = R5(NB), BJ = R5(NB), FXr = R5(NF), FZr = R5(NF), FAz = R5(NF), GXr = R5(NG), GZr = R5(NG), TXr = R5(NFt), TYr = R5(NFt), TZr = R5(NFt);
  const bd = board(X, 3.2, 1.7, 0.3); X.add(bd.g, 1.6, 0, -2.6);

  function layout() {
    const p = PT[sel], t = thick(p[1], p[2]), s = st(), a = an(), g = grainF(p[1], p[2]), w = weave(p[1], p[2]) * D2R;
    const Hv = 3.6 * Math.pow(t / 9, 0.8), fe = s.epi * 0.025, ff = s.fl, fg = g * (1 - fe - ff), fc = 1 - fe - ff - fg, hs = [ff, fc, fg, fe].map((f) => f * Hv);
    let y = 0; lay.forEach((m, k) => { m.visible = hs[k] > 0.004; m.position.y = y; m.scale.set(BW, Math.max(0.004, hs[k]), BD); m.material.color.copy(X.col(LY[k][P.st === "blue" ? 2 : 1])); lbl[k].pos[1] = y + hs[k] / 2 + 0.1; lbl[k].show(hs[k] > 0.004); y += hs[k]; });
    const y0c = hs[0], hc = hs[1], ls = Math.min(1, 0.85 * hc / (0.62 * Math.sin(w) + 0.02));
    for (let i = 0; i < NB; i++) { const al = w + (BJ[i] - 0.5) * 0.25, sg = i % 2 ? 1 : -1; putE(bun, i, BX + (BXr[i] - 0.5) * (BW - 0.6), y0c + (0.1 + 0.8 * BYr[i]) * hc, BZ + (BZr[i] - 0.5) * (BD - 0.5), sg * (Math.PI / 2 - al), BAz[i] * Math.PI, 0, 1, ls, 1); }
    const yTop = hs[0] + hs[1] + hs[2], dep = 0.85 * hs[2], nfo = Math.min(NF, Math.round(a.hair * (low ? 0.6 : 1)));
    for (let i = 0; i < NF; i++) { if (i >= nfo || dep < 0.01) { hideI(fol, i); hideI(hair, i); continue; } const x = BX + (FXr[i] - 0.5) * (BW - 0.3), z = BZ + (FZr[i] - 0.5) * (BD - 0.3);
      putE(fol, i, x, yTop + hs[3], z, 0.45, FAz[i] * TAU, 0, 1, dep / Math.cos(0.45), 1);
      if (P.st === "raw") putE(hair, i, x, yTop + hs[3], z, 0.45, FAz[i] * TAU, 0, 1, P.an === "sheep" ? 1.1 : 0.45, 1); else hideI(hair, i); }
    for (let i = 0; i < NG; i++) { if (hs[2] < 0.05) { hideI(gla, i); continue; } put(gla, i, BX + (GXr[i] - 0.5) * (BW - 0.3), hs[0] + hs[1] + 0.12 * hs[2] + 0.06, BZ + (GZr[i] - 0.5) * (BD - 0.3)); }
    const nFat = Math.min(NFt, Math.round(8 + a.fat * 3));
    for (let i = 0; i < NFt; i++) { let yy = -1; if (i < nFat) { if (P.an === "sheep" && i % 2) yy = hs[0] + hs[1] - 0.06 + 0.12 * TYr[i]; else if (hs[0] > 0.04) yy = (0.15 + 0.7 * TYr[i]) * hs[0]; }
      if (yy < 0) hideI(fat, i); else put(fat, i, BX + (TXr[i] - 0.5) * (BW - 0.3), yy, BZ + (TZr[i] - 0.5) * (BD - 0.3), 0.7 + 0.6 * TYr[i]); }
    [bun, fol, hair, gla, fat].forEach(done);
  }
  function paintHideTex() {
    const a = an(), lo = a.T0 * st().k * 0.55, hi = a.T0 * st().k * 1.12, base = hex3(P.st === "blue" ? "#9cc3c9" : P.st === "lime" ? "#f1ece0" : "#d8c3a0");
    paintHide(hcx, 256, 256, seed % 7, (u, v, d, k) => {
      let c; if (P.map === "thick") c = heat((thick(u, v) - lo) / (hi - lo)); else if (P.map === "zone") { const z = hex3(ZC[zoneOf(u, v)]); c = [z[0] * 0.75 + base[0] * 0.25, z[1] * 0.75 + base[1] * 0.25, z[2] * 0.75 + base[2] * 0.25]; }
      else { const f = 1 + 0.06 * nz(u * 3, v * 3) - (Math.abs(v) < 0.015 ? 0.12 : 0); c = [base[0] * f, base[1] * f, base[2] * f]; }
      d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; });
    htex.needsUpdate = true;
  }
  function paintMk() { const ms = new Set(meas.filter((m) => m.an === P.an && m.st === P.st).map((m) => m.i)); for (let i = 0; i < 9; i++) mk.setColorAt(i, i === sel ? cS : ms.has(i) ? cD : cG); done(mk); }
  function drawBoard() {
    const p = PT[sel], z = zoneOf(p[1], p[2]), m = [...meas].reverse().find((q) => q.i === sel && q.an === P.an && q.st === P.st), a = an();
    bd.scr.set((c, W, H) => {
      txt(c, `${a.n} · ${st().n}`, 24, 34, { f: F(28, 800), c: "#f8fafc", mw: W - 48 });
      txt(c, `${p[0]} — ${ZN[z]}`, 24, 82, { f: F(26), c: "#fbbf24", mw: W - 48 });
      const rows = m ? [["Зузаан (ISO 2589)", nf(m.t, 2) + " мм"], ["Хялгасан давхарга", `${nf(m.g, 2)} мм (${nf(m.g / m.t * 100, 0)} %)`], ["Нэхэлтийн өнцөг α", nf(m.w, 0) + "°"], ["Сулралын индекс LI", `${nf(m.li, 2)} — ${LIn(m.li)}`]]
        : [["Зузаан", "хэмжээгүй — «Цэг хэмжих»"], ["Нэхэлтийн өнцөг", "огтлол харах"], ["", ""], ["", ""]];
      rows.forEach(([k, v], i) => { txt(c, k, 24, 132 + i * 44, { f: F(23), c: "#94a3b8" }); txt(c, v, W - 24, 132 + i * 44, { f: F(24, 800), a: "right", c: "#e2e8f0" }); });
      const cur = meas.filter((q) => q.an === P.an && q.st === P.st), ts = cur.map((q) => q.t);
      txt(c, cur.length ? `Хэмжсэн ${cur.length} цэг · x̄ ${nf(mean(ts), 2)} мм · CV ${nf(sdev(ts) / mean(ts) * 100, 1)} %` : `Талбай ≈ ${nf(a.A, 1)} м² · тос ≈ ${a.fat} %`, 24, H - 30, { f: F(22), c: "#7dd3fc", mw: W - 48 });
    });
  }
  function drawMicro() {
    if (!ov || !microOn) return; const c = ov.ctx, W = ov.W, H = ov.H, p = PT[sel], t = thick(p[1], p[2]), g = grainF(p[1], p[2]), w = weave(p[1], p[2]), s = st(), a = an(), blue = P.st === "blue";
    c.fillStyle = "#fdf7f2"; c.fillRect(0, 0, W, H); const top = 30, bot = H - 34, hh = bot - top, fe = s.epi * 0.025, ff = s.fl, fg = g * (1 - fe - ff), r = rng(seed ^ (sel * 97 + 7));
    let y = top; if (fe > 0) { c.fillStyle = "#6d3a7c"; c.fillRect(0, y, W, Math.max(3, fe * hh)); y += Math.max(3, fe * hh); }
    const yg = y, hg = fg * hh, yc = yg + hg, hc = (1 - fe - ff - fg) * hh, yf = yc + hc, hf = ff * hh;
    c.fillStyle = blue ? "#b9d8dc" : "#f2c6d4"; c.fillRect(0, yg, W, hg); c.fillStyle = blue ? "#9cc6cc" : "#e9a7bd"; c.fillRect(0, yc, W, hc); if (hf > 0) { c.fillStyle = "#fbeff3"; c.fillRect(0, yf, W, hf); }
    c.strokeStyle = blue ? "#2f6f78" : "#7c2d55"; c.fillStyle = c.strokeStyle; c.lineWidth = 3; const nfo = Math.round(a.hair / 3);
    for (let k = 0; k < nfo; k++) { const x = (k + r()) / nfo * W; c.beginPath(); c.moveTo(x, yg); c.lineTo(x - hg * 0.35, yg + hg * 0.85); c.stroke(); c.beginPath(); c.arc(x - hg * 0.36, yg + hg * 0.86, 4, 0, TAU); c.fill(); }
    c.strokeStyle = blue ? "#1f5961" : "#a0335f"; c.lineWidth = 2.5; const ar = w * D2R, L0 = Math.min(30, hc * 0.5);
    for (let k = 0; k < 80; k++) { const x = r() * W, yy = yc + (0.1 + 0.8 * r()) * hc, sg = k % 2 ? 1 : -1, dx = Math.cos(ar) * L0 * sg, dy = Math.sin(ar) * L0; c.beginPath(); c.moveTo(x - dx / 2, yy - dy / 2); c.quadraticCurveTo(x + 4, yy, x + dx / 2, yy + dy / 2); c.stroke(); }
    if (hf > 0) { c.strokeStyle = "#d4a373"; c.lineWidth = 2; for (let k = 0; k < 8 + a.fat * 2; k++) { c.beginPath(); c.arc(r() * W, yf + r() * hf, 4 + r() * 5, 0, TAU); c.stroke(); } }
    const px = hh / Math.max(0.3, t) * 0.5; c.fillStyle = "#0f172a"; c.fillRect(W - 16 - px, H - 18, px, 5);
    txt(c, "0.5 мм", W - 16 - px / 2, H - 28, { a: "center", f: F(16), c: "#0f172a" }); txt(c, `${p[0]} · ${nf(t, 2)} мм · α ${nf(w, 0)}°`, 8, 15, { f: F(16), c: "#0f172a", mw: W - 16 });
    txt(c, blue ? "Cr(III)-ийн хөх ногоон өнгө" : "H&E будаг", 8, H - 26, { f: F(16), c: "#475569" });
  }
  function choose(i) { sel = clamp(i | 0, 0, 8); const p = PT[sel]; ring.position.set(CX + p[1] * S, 0.08, CZ + p[2] * S); selL.pos[0] = CX + p[1] * S; selL.pos[1] = 0.45; selL.pos[2] = CZ + p[2] * S; selL.set(`${p[0]} — ${ZN[zoneOf(p[1], p[2])]}`); paintMk(); layout(); drawBoard(); drawMicro(); }
  function startMeasure(list) { if (anim && anim.i >= 0) return; queue = list.slice(); nextMeasure(); }
  function nextMeasure() { if (!queue.length) { anim = { i: -1, t: 0, x0: gz.position.x, z0: gz.position.z, x1: PARK[0], z1: PARK[2] }; return; } const i = queue.shift(); choose(i); X.setParam("pt", String(i)); anim = { i, t: 0, x0: gz.position.x, z0: gz.position.z, x1: CX + PT[i][1] * S, z1: CZ + PT[i][2] * S + 0.0, rec: false }; }
  function record(i) {
    const p = PT[i], t = Math.round((thick(p[1], p[2]) + mr.g() * 0.02) * 100) / 100, g = t * grainF(p[1], p[2]) * (1 - st().epi * 0.025 - st().fl), w = Math.round(weave(p[1], p[2])), li = looseI(p[1], p[2]);
    meas.push({ i, an: P.an, st: P.st, t, g, w, li }); if (meas.length > 60) meas.shift();
    X.row([p[0], ZN[zoneOf(p[1], p[2])], st().n.split(" (")[0], t, +nf(g, 2), +nf(g / t * 100, 0), w, `${nf(li, 2)} (${LIn(li)})`]);
    drawDial(t); paintMk(); drawBoard(); setChart();
    if (i === 0) X.step(1); const cur = new Set(meas.filter((q) => q.an === P.an && q.st === P.st).map((q) => q.i)); if (cur.size >= 5) { X.step(2); verdict(); }
    if (new Set(meas.filter((q) => q.an === P.an).map((q) => q.st)).size >= 2) X.step(4);
  }
  function verdict() {
    const cur = meas.filter((q) => q.an === P.an && q.st === P.st), by = new Map(); cur.forEach((q) => by.set(q.i, q)); const L0 = [...by.values()]; if (L0.length < 5) return;
    const ts = L0.map((q) => q.t), m = mean(ts), cv = sdev(ts) / m * 100, butt = L0.filter((q) => zoneOf(PT[q.i][1], PT[q.i][2]) === 0).map((q) => q.t), bel = L0.filter((q) => zoneOf(PT[q.i][1], PT[q.i][2]) === 3).map((q) => q.t);
    const ratio = butt.length && bel.length ? mean(bel) / mean(butt) : NaN, hiLI = L0.filter((q) => q.li >= 0.35).map((q) => PT[q.i][0].split(" ")[0]);
    X.result(`<b>${an().n}, ${st().n}: ${L0.length} цэг</b> — x̄ = ${nf(m, 2)} мм, s = ${nf(sdev(ts), 2)} мм, CV = ${nf(cv, 1)} % (${cv < 12 ? "жигд" : cv < 22 ? "дунд зэрэг" : "жигд бус"}); хэвлий/сээр = ${nf(ratio, 2)}. ` +
      `${hiLI.length ? `Нүүр хөндийрөх (looseness) эрсдэл өндөр: ${hiLI.join(", ")} — хэвлий, тостой арьсанд коллагены нэхэлт сул (α бага).` : "Сулралын индекс бүх цэгт хүлцэх хэмжээнд."} ` +
      `Сээр (α ${nf(weave(-0.4, 0.15), 0)}°) — гутлын нүүр, ул; мөр — цүнх, бүрээс; хэвлий (α ${nf(weave(-0.1, 0.65), 0)}°) — доторлогоо, жижиг эдлэл. Хуваах түвшинг ${P.st === "lime" ? "шохойжсон хавдсан зузаанаар (хуваах машин)" : "хэмжсэн зузааны тархалтаар"} тохируулна.`);
    X.step(5);
  }
  function setChart() {
    X.plotClear(); const a = an(), um = unitM() * 100;
    if (P.cv === "comp") { const k = (100 - a.fat) / 98; X.chartCfg({ x: "Бүрэлдэхүүн", y: "% (түүхий арьсны жинд)", type: "line", series: [{ n: "" }] });
      X.bars([["Ус", 64 * k, "#38bdf8"], ["Коллаген", 29.5 * k, "#e11d48"], ["Бусад уураг", 3.5 * k, "#f472b6"], ["Тос", a.fat, "#f59e0b"], ["Эрдэс, бусад", 1 * k, "#64748b"]]); return; }
    const isW = P.cv === "weave", f = isW ? weave : thick, line = (u) => { const o = []; for (let v = 0; v <= 1; v += 0.025) { if (!inHide(u, v, seed % 7)) break; o.push([+(v * um).toFixed(1), +f(u, v).toFixed(isW ? 1 : 2)]); } return o; };
    X.chartCfg({ x: "Нурууны шугамаас хэвлий рүү, см", y: isW ? "Нэхэлтийн өнцөг α, °" : "Зузаан, мм", type: "line", series: [{ n: "Сээрийн огтлол", c: "#2563eb" }, { n: "Мөрний огтлол", c: "#16a34a" }, { n: "Хэмжсэн цэг", c: "#e11d48" }] });
    X.plotSet(0, line(-0.4)); X.plotSet(1, line(0.3));
    X.plotSet(2, meas.filter((q) => q.an === P.an && q.st === P.st).map((q) => [+(PT[q.i][2] * um).toFixed(1), isW ? q.w : q.t]).sort((p, q) => p[0] - q[0]));
  }
  function rebuild() { nz = noise2(seed); mr = rng(seed ^ 0x9e3779b9); paintHideTex(); choose(sel); setChart(); }

  const I = {
    title: "Арьсны давхаргын бүтэц, коллагены нэхэлт ба зузааны тархалт (ISO 2418, ISO 2589)",
    goal: "Үхэр, тугал, хонь, ямааны арьсны <b>давхаргын бүтэц</b> (эпидерм, хялгасан, хүрээний, махан давхарга), <b>коллагены багцын нэхэлтийн өнцөг</b>-ийг огтлолоор судалж, ISO 2418-ийн албан ёсны байрлал ба сээр, мөр, хүзүү, хэвлий, хөлийн цэгүүдэд <b>ISO 2589</b>-ийн дагуу зузааныг хэмжин тархалт (CV, хэвлий/сээр), сулралын эрсдэлийг үнэлж, арьсны хэсэг бүрийн хэрэглээг тодорхойлох; түүхий → шохойжсон → wet-blue төлөвт зузаан, давхарга хэрхэн өөрчлөгдөхийг харьцуулах.",
    kit: ["Давсалсан түүхий, шохойжсон, wet-blue арьс (бүтэн)", "Цаг хэлбэрийн зузаан хэмжигч ISO 2589 (Ø10 мм хөл, 393 г, 0.01 мм)", "Гэрлийн микроскоп, микротом, H&E будаг", "Нөхцөлжүүлэх камер ISO 2419 (23 °C, 50 % RH)", "Хэмжих соронзон хэмжүүр, тэмдэглэгээний шохой", "Хамгаалалтын бээлий, хормогч"],
    theory: "<p><b>Арьсны бүтэц:</b> эпидерм (кератинжсэн хучуур эд, зузааны 1–2 %) ба хялгас; <b>хялгасан (папилляр, термостат) давхарга</b> — хялгасны уут, хөлс, өөхний булчирхай, нарийн коллагены ширхэг, арьсны нүүрийг (grain) бүрдүүлнэ; <b>хүрээний (ретикуляр) давхарга</b> — I хэлбэрийн коллагены зузаан багцууд гурван хэмжээст нэхэлттэй, бат бөхийг тодорхойлно; <b>махан давхарга</b> (subcutis) — сул холбогч эд, өөх, усан цехэд махлаж авна.</p>" +
      "<p><b>Нэхэлтийн өнцөг</b> α — коллагены багцын нүүрний хавтгайтай үүсгэх өнцөг: α &gt; 60° нягт, бага сунадаг; 30–60° тэнцвэртэй; α &lt; 30° сул, сунамтгай (хэвлий). Сулралын индекс LI = f<sub>хялгасан</sub>·(1 − α/90°)·(1 + тос/8) — нүүр хөндийрөх (looseness, pipiness) эрсдэлийн чанарын үзүүлэлт (сургалтын).</p>" +
      "<p><b>Зузаан ISO 2589:</b> Ø10 мм хөлтэй, 393 г ачаалалтай (≈ 49 кПа) цаг хэлбэрийн хэмжигч, 0.01 мм; сорьцыг <b>ISO 2419</b>-өөр нөхцөлжүүлж, <b>ISO 2418</b>-ийн албан ёсны байрлалаас (сээр, нуруу ба сүүлний үндэснээс тогтоосон зайд) авна. Жигд бус байдал CV = s/x̄·100 %.</p>" +
      "<p><b>Түүхий арьсны найрлага</b> (үхэр): ус ≈ 64 %, уураг ≈ 33 % (коллаген ≈ 29 %), тос 2–3 %, эрдэс 0.5 %; хонины арьсанд тос 10–30 %. Шохойжуулахад коллаген хавдаж зузаан 1.5–2 дахин өснө, wet-blue нь түүхий зузааны ≈ 0.8 (сургалтын утга).</p>",
    safety: "Түүхий арьс боом (Bacillus anthracis) зэрэг зоонозын эх үүсвэр байж болзошгүй — малын эмнэлгийн гэрчилгээтэй арьсаар ажиллаж, бээлий, хормогч өмсөнө; шохойжсон арьс шүлтлэг (pH 12–13) тул нүд, арьсыг хамгаална; микротомын ир, хутгыг хамгаалалттай хадгална; формалин, будагтай хийх ажлыг татах шүүгээнд гүйцэтгэнэ.",
    steps: ["Амьтны төрөл ба арьсны төлвийг сонгоно", "ISO 2418-ийн албан ёсны байрлал (P1)-д ISO 2589-ийн дагуу зузааныг хэмжинэ", "Сээр, мөр, хүзүү, хэвлий, хөлийн дор хаяж 5 цэгийг хэмжинэ", "Огтлолыг микроскопоор харж давхарга, нэхэлтийн өнцгийг тодорхойлно", "Өөр төлөвт (шохойжсон, wet-blue) хэмжиж харьцуулна", "CV, хэвлий/сээрийн харьцаа, сулралын эрсдэлээр дүгнэнэ"],
    params: [
      { k: "an", n: "Амьтны төрөл", opts: [["cow", "Үхэр (насанд хүрсэн)"], ["calf", "Тугал"], ["sheep", "Хонь"], ["goat", "Ямаа"]], v: "cow" },
      { k: "st", n: "Арьсны төлөв", opts: [["raw", "Давсалсан түүхий"], ["lime", "Шохойжсон (хавдсан)"], ["blue", "Хромоор идээлсэн (wet-blue)"]], v: "raw" },
      { k: "pt", n: "Хэмжих цэг", opts: PT.map((p, i) => [String(i), p[0]]), v: "0" },
      { k: "map", n: "Арьсны зураглал", opts: [["thick", "Зузааны дулааны зураг"], ["zone", "Бүсүүд"], ["nat", "Байгалийн өнгө"]], v: "thick" },
      { k: "cv", n: "График", opts: [["prof", "Зузааны профиль"], ["weave", "Нэхэлтийн өнцгийн профиль"], ["comp", "Түүхий арьсны найрлага"]], v: "prof" },
    ],
    actions: [{ k: "meas", n: "Цэг хэмжих (ISO 2589)", pri: true, icon: "play" }, { k: "all", n: "Бүх 9 цэгийг хэмжих", icon: "zap" }, { k: "micro", n: "Огтлол — микроскоп", icon: "eye" }, { k: "new", n: "Шинэ арьс", icon: "shuffle" }],
    chart: { x: "Нурууны шугамаас хэвлий рүү, см", y: "Зузаан, мм", type: "line", series: [{ n: "Сээрийн огтлол" }, { n: "Мөрний огтлол" }, { n: "Хэмжсэн цэг" }] },
    cols: ["Цэг", "Бүс", "Төлөв", "Зузаан, мм", "Хялгасан, мм", "Хялгасан, %", "Нэхэлт α, °", "Сулралын индекс"],
    view: { pos: [-0.2, 11.0, 12.4], target: [-0.2, 0.4, 0.4] },
    reset() { seed = newSeed(); meas = []; anim = null; queue = []; gz.position.set(...PARK); sel = clamp(+P.pt | 0, 0, 8); drawDial(null); rebuild(); X.result(null); },
    onParam(k) {
      if (k === "pt") { choose(+P.pt | 0); return; }
      if (k === "an" || k === "st") { X.step(0); paintHideTex(); choose(sel); setChart(); verdict(); return; }
      if (k === "map") { paintHideTex(); return; }
      if (k === "cv") setChart();
    },
    onAction(k) {
      if (k === "meas") startMeasure([sel]);
      else if (k === "all") startMeasure([0, 1, 2, 3, 4, 5, 6, 7, 8]);
      else if (k === "micro") { if (!ov) ov = X.overlay({ title: "Арьсны огтлол — микроскоп", w: 320, h: 320, onClose: () => { microOn = false; } }); microOn = !microOn || ov.el.hidden; ov.show(microOn); drawMicro(); if (microOn) X.step(3); }
      else if (k === "new") { seed = newSeed(); meas = []; X.clearRows(); rebuild(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); if (!anim) return; const A = anim; A.t += dt;
      const f = sstep(0, 0.9, A.t); gz.position.x = lerp(A.x0, A.x1, f); gz.position.z = lerp(A.z0, A.z1, f);
      if (A.i < 0) { gz.position.y = PARK[1]; if (A.t >= 0.9) anim = null; return; }
      gz.position.y = 0.45 - 0.39 * sstep(0.9, 1.25, A.t) + 0.39 * sstep(1.55, 1.8, A.t);
      if (!A.rec && A.t >= 1.3) { A.rec = true; record(A.i); }
      if (A.t >= 1.8) nextMeasure();
    },
    read() {
      const p = PT[sel], u = p[1], v = p[2];
      return [["Цэг", `${p[0]} — ${ZN[zoneOf(u, v)]}`], ["Загварын зузаан", nf(thick(u, v), 2), "мм"], ["Хялгасан давхаргын хувь", nf(grainF(u, v) * 100, 0), "%"], ["Нэхэлтийн өнцөг α", nf(weave(u, v), 0), "°"], ["Арьсны талбай", nf(an().A, 2), "м²"], ["Хэмжсэн цэг (энэ төлөвт)", String(new Set(meas.filter((q) => q.an === P.an && q.st === P.st).map((q) => q.i)).size)]];
    },
    busy: () => !!anim,
    snap: () => ({ seed, sel, meas: meas.slice(-40).map((q) => [q.i, q.an, q.st, q.t]) }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = (+s.seed >>> 0) || seed, sl = clamp(+s.sel | 0, 0, 8), chg = sd !== seed;
      if (chg) { seed = sd; nz = noise2(seed); mr = rng(seed ^ 0x9e3779b9); }
      meas =(Array.isArray(s.meas) ? s.meas.slice(-40) : []).filter((q) => Array.isArray(q) && Object.hasOwn(AN, q[1]) && Object.hasOwn(ST, q[2])).map((q) => {
        const i = clamp(q[0] | 0, 0, 8), a0 = P.an, s0 = P.st; P.an = q[1]; P.st = q[2]; const p = PT[i], t = num(q[3], 0.1, 20, 1), r = { i, an: q[1], st: q[2], t, g: t * grainF(p[1], p[2]) * (1 - ST[q[2]].epi * 0.025 - ST[q[2]].fl), w: Math.round(weave(p[1], p[2])), li: looseI(p[1], p[2]) }; P.an = a0; P.st = s0; return r; });
      sel = sl; if (chg) rebuild(); else { choose(sel); setChart(); }
    },
    dispose() { ptr.off(); htex.dispose(); if (ov) ov.el.remove(); },
  };
  drawDial(null);
  return I;
};

/* ======================= mech — физик-механик сорил: суналт, урагдалт, нугалалт ======================= */
M.mech = (X) => {
  const P = X.p, K = 0.02, ACC = 2.5, L0 = 50, YLG = 1.6, FLEXR = 8000;
  // sb — суналтын бат бөх (Н/мм²) [∥, ⊥], eb — тасрах суналт (%), tear — давхар ирмэгийн урагдалтын ачаалал (Н), flex — нүүр хагарах дундаж мөчлөг; req — сургалтын шаардлага
  const LT = {
    upper: { n: "Гутлын нүүрний хромын арьс", t: 1.6, sb: [24, 19], eb: [45, 62], tear: [88, 72], flex: 2.2e5, req: { s: 20, e: [40, 80], tr: 60, fx: 1e5 }, c: "#5b3a24" },
    nappa: { n: "Хувцасны наппа (хонины)", t: 0.8, sb: [14, 11], eb: [55, 72], tear: [32, 26], flex: 3e5, req: { s: 12, e: [35, 90], tr: 25, fx: 1e5 }, c: "#7a2e2e" },
    sole: { n: "Ургамлын идээлгэтэй улын шир", t: 4.2, sb: [27, 24], eb: [22, 28], tear: [260, 230], flex: 9e3, req: { s: 20, e: [10, 40], tr: 150, fx: 5e3 }, c: "#b07a45" },
    suede: { n: "Хуваасан замш (split)", t: 1.3, sb: [13, 9], eb: [52, 68], tear: [38, 28], flex: 1.2e5, req: { s: 10, e: [35, 90], tr: 30, fx: 5e4 }, c: "#8d6e52" } };
  const TN = { ten: "Суналт ISO 3376", tear: "Урагдалт ISO 3377-2", flex: "Нугалалт ISO 5402-1" }, DN = { par: "∥ нуруунд", perp: "⊥ нуруунд" };
  const CPS = [1e3, 5e3, 1e4, 2e4, 5e4, 1e5, 1.5e5, 2e5], GR = ["гэмтэлгүй", "бага зэргийн үрчлээ", "нүүрний хагарал", "өнгөлгөө хуулрах, ширхэг тасрах"];
  let seed = 1, rs = rng(1), res = [], k = 0, run = null, queue = [], wait = 0, fph = 0, lastT = null;
  const lt = () => LT[P.lt] || LT.upper, gt = gate(8);

  /* ---- 3D: суналтын машин (UTM), хавчаар, сорьц, дэгээ, флексометр, самбар ---- */
  const UX = -1.6;
  X.add(X.rbox(3.0, 0.7, 1.6, 0.08, "#dbe3ea", { r: 0.5 }), UX, 0, 0);
  [-1, 1].forEach((s) => X.add(X.cyl(0.11, 0.11, 5.6, "#cbd5e1", { m: 0.85, r: 0.2 }), UX + s * 1.05, 0.7, 0));
  X.add(X.rbox(3.0, 0.55, 1.2, 0.06, "#dbe3ea", { r: 0.5 }), UX, 6.25, 0);
  X.add(X.cyl(0.16, 0.2, 0.2, "#64748b", { m: 0.5 }), UX, 0.7, 0);
  X.tag(X.add(X.rbox(0.7, 0.7, 0.5, 0.04, "#374151", { m: 0.5, r: 0.35 }), UX, YLG - 0.7, 0), "Доод хавчаар (тогтмол)");
  const ch = new T.Group(); X.add(ch, UX, YLG + 1.0, 0);
  ch.add(X.rbox(0.7, 0.7, 0.5, 0.04, "#374151", { m: 0.5, r: 0.35 }));
  const lc = X.cyl(0.14, 0.14, 0.3, "#9ca3af", { m: 0.8 }); lc.position.y = 0.7; ch.add(lc); X.tag(lc, "Ачааллын мэдрэгч 1 кН (ISO 7500-1, 1-р анги)");
  const cb = X.rbox(2.4, 0.4, 0.8, 0.05, "#1f6f8b", { r: 0.4, m: 0.3 }); cb.position.y = 1.0; ch.add(cb);
  const lm = X.mat(lt().c, { r: 0.65 });
  const sB = new T.Mesh(new T.BufferGeometry(), lm), sT = new T.Mesh(new T.BufferGeometry(), lm); sT.rotation.z = Math.PI; X.add(sB, UX, YLG - 0.6, 0); X.add(sT, UX, YLG + 1.6, 0);
  X.tag(sB, "Дамббель сорьц ISO 3376: 110 мм, нарийн хэсэг 10 × 50 мм");
  // урагдалтын сорьц (50 × 25 мм, голдоо ховилтой): дээд/доод хагас, хоёр үзүүрийн холбоос; дэгээ
  const tU = X.add(new T.Mesh(new T.BoxGeometry(1.0, 0.2, 0.06), lm), UX, 0, 0), tL = X.add(new T.Mesh(new T.BoxGeometry(1.0, 0.2, 0.06), lm), UX, 0, 0), lig = imesh(X, new T.BoxGeometry(1, 1, 0.06), lm, 2);
  // дэгээ: босоо саваа (дээд нь доош, доод нь дээш) + хэвтээ хөл; хөлийг цилиндрийн суурийг тойруулан эргүүлсэн тул x = 0.33-аас −0.33 хүртэл
  const hk = (dir) => { const g = new T.Group(), rod = X.cyl(0.025, 0.025, 0.55, "#e5e7eb", { m: 0.9 }); rod.position.x = -0.32 * dir; if (dir > 0) rod.rotation.z = Math.PI; g.add(rod);
    const ft = X.cyl(0.022, 0.022, 0.66, "#e5e7eb", { m: 0.9 }); ft.rotation.z = Math.PI / 2; ft.position.set(0.33, -0.55 * dir, 0); g.add(ft); return g; };
  const hU = hk(1), hL = hk(-1); X.g.add(hU, hL);
  // флексометр (Bally): тогтмол доод хавчаар, хэлбэлзэх дээд хавчаар, нугалсан сорьц
  const FX = 3.8, FZ = 0.7;
  X.tag(X.add(X.rbox(2.2, 1.1, 1.3, 0.08, "#e5e7eb", { r: 0.5 }), FX, 0, FZ), "Флексометр ISO 5402-1: 100 мөчлөг/мин, 22.5°");
  X.add(X.rbox(0.5, 0.35, 0.5, 0.04, "#374151", { m: 0.5 }), FX - 0.45, 1.1, FZ);
  const fs1m = X.mat(lt().c, { r: 0.6 }), fs1 = X.add(new T.Mesh(new T.BoxGeometry(0.06, 0.55, 0.45), fs1m), FX - 0.45, 1.72, FZ);
  const fArm = new T.Group(); X.add(fArm, FX - 0.45, 2.0, FZ);
  const fs2 = new T.Mesh(new T.BoxGeometry(0.55, 0.06, 0.45), fs1m); fs2.position.set(0.3, 0, 0); fArm.add(fs2);
  const fcl = X.rbox(0.4, 0.4, 0.5, 0.04, "#1f6f8b", { m: 0.4 }); fcl.position.set(0.7, -0.2, 0); fArm.add(fcl);
  const bd = board(X, 3.2, 1.6, 0.35); X.add(bd.g, 3.6, 0, -2.4);

  function buildSpec() { const t = lt().t, s = new T.Shape(); [[-12.5, 0], [12.5, 0], [12.5, 30], [8, 33], [5, 37], [5, 55], [-5, 55], [-5, 37], [-8, 33], [-12.5, 30]].forEach(([x, y], i) => (i ? s.lineTo(x * K, y * K) : s.moveTo(x * K, y * K))); s.closePath();
    const d = Math.max(0.025, t * K * 1.5), g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); sB.geometry.dispose(); sB.geometry = g; sT.geometry = g; lm.color.copy(X.col(lt().c)); fs1m.color.copy(X.col(lt().c)); }
  function place() {
    const R = run, ty = R ? R.ty : P.ty, ext = R ? Math.min(R.x, ty === "ten" ? 60 : 40) * K : 0, yUG = YLG + 1.0 + ext;
    ch.position.y = yUG; const ten = ty === "ten", tr = ty === "tear"; sB.visible = sT.visible = ten; tU.visible = tL.visible = lig.visible = hU.visible = hL.visible = tr;
    if (ten) { const br = R && R.done, sc = br ? 1 + 0.004 * R.em : (1.1 + ext / 2) / 1.1; sB.scale.y = sT.scale.y = sc; sT.position.y = yUG + 0.6; sB.position.y = YLG - 0.6; }
    if (tr) { const p = R ? clamp((R.x - 2) / 26, 0, 1) : 0, mid = YLG + 0.5; hL.position.set(UX, YLG, 0); hU.position.set(UX, yUG, 0);
      tL.position.y = mid - 0.13; tU.position.y = mid + 0.13 + ext; const gh = 0.06 + ext, wl = 0.12 * (1 - p);
      [-1, 1].forEach((s, i) => { if (wl < 0.005) hideI(lig, i); else put(lig, i, UX + s * (0.5 - wl / 2), mid + ext / 2, 0, wl, gh, 1); }); done(lig); }
  }
  function spec(dir) {
    const L1 = lt(), d = dir === "par" ? 0 : 1, h = (+P.rh - 50) / 50, fRH = 1 - 0.1 * h * h - 0.03 * h, fv = 1 + 0.035 * Math.log(+P.v / 100), g1 = rs.g(), g2 = rs.g(), g3 = rs.g();
    return { dir, t: L1.t * (1 + 0.05 * g1), w: 10, sb: L1.sb[d] * fRH * fv * (1 + 0.08 * g2), eb: L1.eb[d] * (1 + 0.22 * h) * (1 + 0.07 * g3), tr: L1.tear[d] * fRH * (1 + 0.1 * g2), nf: L1.flex * Math.exp(0.45 * g3) * (1 - 0.35 * Math.max(0, -h)) };
  }
  function start(dir) {
    if (run) return; const ty = oneOf(P.ty, ["ten", "tear", "flex"], "ten"); k++; const sp = spec(dir || P.dir);
    run = { ty, sp, x: 0, lx: 0, F: 0, Fm: 0, em: 0, pts: [[0, 0]], cp: 0, done: false, hold: 0, sum: 0, ns: 0 };
    if (dir && dir !== P.dir) X.setParam("dir", dir); X.step(0); X.note(`${TN[ty]}: сорьц №${k}, ${DN[sp.dir]}, t = ${nf(sp.t, 2)} мм`);
  }
  function finish() {
    const R = run, sp = R.sp, L1 = lt(); R.done = true; R.hold = 1.2; let r;
    if (R.ty === "ten") { const s = R.Fm / (sp.w * sp.t); r = { ty: "ten", lt: P.lt, dir: sp.dir, t: sp.t, F: R.Fm, s, e: R.em };
      X.row([k, "Суналт", DN[sp.dir], +nf(sp.t, 2), +nf(R.Fm, 0), +nf(s, 1), +nf(R.em, 0), s >= L1.req.s && R.em >= L1.req.e[0] && R.em <= L1.req.e[1] ? "тэнцсэн" : "тэнцээгүй"]); X.step(2); }
    else if (R.ty === "tear") { r = { ty: "tear", lt: P.lt, dir: sp.dir, t: sp.t, F: R.Fm, s: R.Fm / sp.t, e: R.ns ? R.sum / R.ns : NaN };
      X.row([k, "Урагдалт", DN[sp.dir], +nf(sp.t, 2), +nf(R.Fm, 0), +nf(R.Fm / sp.t, 1), "—", R.Fm >= L1.req.tr ? "тэнцсэн" : "тэнцээгүй"]); X.step(3); }
    else { const n = R.n2 || 2.1e5; r = { ty: "flex", lt: P.lt, dir: sp.dir, t: sp.t, F: NaN, s: NaN, e: n };
      X.row([k, "Нугалалт", DN[sp.dir], +nf(sp.t, 2), "—", "—", R.n2 ? grp(R.n2) : "> 200 000", n >= L1.req.fx ? "тэнцсэн" : "тэнцээгүй"]); X.step(4); }
    res.push(r); if (res.length > 60) res.shift(); lastT = r; verdict(); drawBoard();
  }
  function stepRun(dt) {
    const R = run, sp = R.sp;
    if (R.done) { R.hold -= dt; if (R.hold <= 0) { run = null; if (queue.length) wait = 0.5; } return; }
    if (R.ty === "ten") {
      R.x += +P.v / 60 * dt * ACC; const e = R.x / L0 * 100, r = e / sp.eb, Fb = sp.sb * sp.w * sp.t;
      R.F = r <= 1 ? Fb * Math.pow(r, 1.55) * (1 - 0.06 * sstep(0.85, 1, r)) : Fb * 0.94 * Math.exp(-(r - 1) / 0.05);
      if (R.F > R.Fm) { R.Fm = R.F; R.em = e; } if (R.x - R.lx >= 0.25) { R.lx = R.x; R.pts.push([+R.x.toFixed(2), +R.F.toFixed(1)]); if (R.pts.length > 400) R.pts.shift(); X.plotSet(sp.dir === "par" ? 0 : 1, R.pts); }
      if (r > 1 && R.F < 0.03 * Fb) finish();
    } else if (R.ty === "tear") {
      R.x += +P.v / 60 * dt * ACC; const x = R.x, ph = (x / 1.3 + sp.t) % 1, saw = ph < 0.8 ? ph / 0.8 : (1 - ph) / 0.2;
      R.F = x < 28 ? sp.tr * (1 - Math.exp(-x / 2)) * (0.84 + 0.16 * saw) : sp.tr * 0.85 * Math.exp(-(x - 28) / 0.8);
      if (R.F > R.Fm) R.Fm = R.F; if (x > 5 && x < 25) { R.sum += R.F; R.ns++; }
      if (R.x - R.lx >= 0.2) { R.lx = R.x; R.pts.push([+R.x.toFixed(2), +R.F.toFixed(1)]); if (R.pts.length > 400) R.pts.shift(); X.plotSet(sp.dir === "par" ? 0 : 1, R.pts); }
      if (x > 30) finish();
    } else {
      R.x += FLEXR * dt; fph += dt * 10; fArm.rotation.z = 0.39 * Math.sin(fph);
      while (R.cp < CPS.length && R.x >= CPS[R.cp]) { const c = CPS[R.cp], g = c < 0.6 * sp.nf ? 0 : c < sp.nf ? 1 : c < 1.8 * sp.nf ? 2 : 3;
        R.pts.push([c / 1000, g]); X.plotSet(sp.dir === "par" ? 0 : 1, R.pts.slice(1)); fs1m.color.copy(X.col(g >= 2 ? "#3f2a1c" : lt().c));
        X.row([k, "Нугалалт (үзлэг)", DN[sp.dir], +nf(sp.t, 2), "—", "—", grp(c), GR[g]]); R.cp++;
        if (g >= 2) { R.n2 = c; finish(); return; } }
      if (R.cp >= CPS.length) finish();
    }
  }
  function verdict() {
    const L1 = lt(), ty = P.ty, A = res.filter((r) => r.ty === ty && r.lt === P.lt), par = A.filter((r) => r.dir === "par"), perp = A.filter((r) => r.dir === "perp");
    if (par.length && perp.length) X.step(1); if (A.length < 3 || !par.length || !perp.length) return;
    const f = (a, k1) => a.map((r) => r[k1]), ms = (a, k1, d) => `${nf(mean(f(a, k1)), d)} ± ${nf(sdev(f(a, k1)), d)}`;
    let h;
    if (ty === "ten") { const s1 = mean(f(par, "s")), s2 = mean(f(perp, "s")), e1 = mean(f(par, "e")), e2 = mean(f(perp, "e")), ok = Math.min(s1, s2) >= L1.req.s && Math.min(e1, e2) >= L1.req.e[0] && Math.max(e1, e2) <= L1.req.e[1];
      h = `<b>${L1.n}, ISO 3376:</b> σ∥ = ${ms(par, "s", 1)} Н/мм², σ⊥ = ${ms(perp, "s", 1)} Н/мм²; ε∥ = ${nf(e1, 0)} %, ε⊥ = ${nf(e2, 0)} %; анизотропи σ∥/σ⊥ = ${nf(s1 / s2, 2)}, ε⊥/ε∥ = ${nf(e2 / e1, 2)}. Шаардлага σ ≥ ${L1.req.s} Н/мм², ε ${L1.req.e[0]}–${L1.req.e[1]} % → <b>${ok ? "тэнцсэн" : "тэнцээгүй"}</b>. Нуруунд зэрэгцээ чиглэлд коллагены багц илүү чиглэсэн тул бат бөх өндөр, суналт бага — гутлын хошууг энэ чиглэлээр эсгэнэ.`; }
    else if (ty === "tear") { const m1 = mean(f(par, "F")), m2 = mean(f(perp, "F")), ok = Math.min(m1, m2) >= L1.req.tr;
      h = `<b>${L1.n}, ISO 3377-2 (давхар ирмэг):</b> F∥ = ${ms(par, "F", 0)} Н, F⊥ = ${ms(perp, "F", 0)} Н; зузаанд ногдох ${nf(m1 / mean(f(par, "t")), 1)} / ${nf(m2 / mean(f(perp, "t")), 1)} Н/мм. Шаардлага ≥ ${L1.req.tr} Н → <b>${ok ? "тэнцсэн" : "тэнцээгүй"}</b>. Урагдал оёдол, нүхэлгээ, сүвний бат бөхийг тодорхойлно.`; }
    else { const n1 = Math.min(...f(par, "e")), n2 = Math.min(...f(perp, "e")), ok = Math.min(n1, n2) >= L1.req.fx;
      h = `<b>${L1.n}, ISO 5402-1:</b> нүүр хагарах хүртэлх мөчлөг ∥ ${n1 > 2e5 ? "> 200 000" : grp(n1)}, ⊥ ${n2 > 2e5 ? "> 200 000" : grp(n2)}; шаардлага ≥ ${grp(L1.req.fx)} мөчлөг → <b>${ok ? "тэнцсэн" : "тэнцээгүй"}</b>. Хуурай (RH бага) нөхцөлд тос, чийг багасч нүүр эрт хагарна.`; }
    X.result(h + ` Нөхцөлжүүлэлт RH ${P.rh} % ${Math.abs(+P.rh - 50) > 5 ? "— ISO 2419-өөс (50 ± 5 %) зөрсөн тул үр дүн хүчингүй" : "(ISO 2419 хангасан)"}.`); X.step(5);
  }
  function drawBoard() {
    const R = run, sp = R ? R.sp : null;
    bd.scr.set((c, W, H) => {
      txt(c, `${TN[R ? R.ty : P.ty]} · ${lt().n}`, 22, 32, { f: F(24, 800), c: "#f8fafc", mw: W - 44 });
      if (R && R.ty !== "flex") { const A = R.pts; txt(c, `F = ${nf(R.F, 1)} Н`, 22, 80, { f: F(34, 800), c: "#7dffb2" }); txt(c, `Δl = ${nf(R.x, 1)} мм · ${DN[sp.dir]}`, W - 22, 80, { a: "right", f: F(24), c: "#cbd5e1" });
        c.strokeStyle = "#334155"; c.strokeRect(22, 110, W - 44, H - 160); spark(c, A, 22, 110, W - 44, H - 160, [0, R.ty === "ten" ? Math.max(20, sp.eb * 0.6) : 32], [0, (R.ty === "ten" ? sp.sb * sp.w * sp.t : sp.tr) * 1.1], "#38bdf8"); }
      else if (R) { txt(c, `${grp(R.x)} мөчлөг`, 22, 80, { f: F(34, 800), c: "#7dffb2" }); txt(c, `${DN[sp.dir]} · үзлэг ${R.cp}/${CPS.length}`, W - 22, 80, { a: "right", f: F(24), c: "#cbd5e1" }); txt(c, `Сүүлийн үзлэг: ${R.cp ? GR[R.pts[R.pts.length - 1][1]] : "—"}`, 22, 140, { f: F(24), c: "#fbbf24", mw: W - 44 }); }
      else txt(c, lastT ? `Сүүлийн сорьц: ${lastT.ty === "flex" ? grp(lastT.e) + " мөчлөг" : nf(lastT.F, 0) + " Н"} (${DN[lastT.dir]})` : "Сорьц бэлэн — «Туршилт эхлүүлэх»", 22, 90, { f: F(24), c: "#cbd5e1", mw: W - 44 });
      txt(c, `RH ${P.rh} % · 23 °C · ${P.v} мм/мин · сорьц ${k}`, 22, H - 26, { f: F(22), c: "#94a3b8", mw: W - 44 });
    });
  }
  function setChart() {
    const ty = P.ty; X.plotClear();
    if (ty === "flex") X.chartCfg({ x: "Мөчлөг, мянга", y: "Гэмтлийн зэрэг (0–3)", type: "both", yr: [0, 3], xr: [0, 200], series: [{ n: "∥ нуруунд", c: "#2563eb" }, { n: "⊥ нуруунд", c: "#e11d48" }] });
    else X.chartCfg({ x: "Шилжилт Δl, мм", y: "Хүч F, Н", type: "line", yr: undefined, xr: undefined, series: [{ n: "∥ нуруунд (сүүлийн)", c: "#2563eb" }, { n: "⊥ нуруунд (сүүлийн)", c: "#e11d48" }] });
  }

  const I = {
    title: "Арьсны физик-механик сорил: суналт ISO 3376, урагдалт ISO 3377-2, нугалалт ISO 5402-1",
    goal: "Арьсны төрлөөс хамааран <b>суналтын бат бөх</b>, <b>тасрах суналт</b> (ISO 3376, дамббель), <b>давхар ирмэгийн урагдалтын ачаалал</b> (ISO 3377-2) ба <b>нугалалтын тэсвэр</b> (ISO 5402-1, флексометр)-ийг нуруунд зэрэгцээ ба перпендикуляр чиглэлд хэмжиж, анизотропи, нөхцөлжүүлэлтийн (ISO 2419) нөлөөг тогтоон бүтээгдэхүүний шаардлагатай тулгах.",
    kit: ["Бүх нийтийн суналтын машин, 1 кН ачааллын мэдрэгч", "Дамббель зүсэгч хутга (ISO 3376), урагдлын хэвтэй хутга (ISO 3377-2)", "Урагдлын L хэлбэрийн дэгээ (хос)", "Флексометр (Bally) ISO 5402-1", "Зузаан хэмжигч ISO 2589", "Нөхцөлжүүлэх камер 23 °C, 50 % RH (ISO 2419)"],
    theory: "<p><b>Суналт ISO 3376:</b> σ = F<sub>max</sub>/(w·t) (Н/мм²), w = 10 мм, t — ISO 2589 зузаан; тасрах суналт ε<sub>b</sub> = Δl/l<sub>0</sub>·100 %, хавчаарын зай l<sub>0</sub> = 50 мм, хурд 100 ± 20 мм/мин. Арьсны σ–ε муруй «J» хэлбэртэй: эхэндээ коллагены багц чиглэж (зөөлөн хэсэг), дараа нь ширхэг сунаж, эцэст нь аажмаар тасарна — энд F = F<sub>b</sub>(ε/ε<sub>b</sub>)<sup>1.55</sup>.</p>" +
      "<p><b>Урагдалт ISO 3377-2 (Baumann):</b> 50 × 25 мм сорьцын ховилд хоёр дэгээ оруулж, хоёр ирмэгээр нь зэрэг урах хамгийн их ачаалал F (Н) ба F/t (Н/мм). <b>Нугалалт ISO 5402-1:</b> 70 × 45 мм сорьцыг нугалж хавчаад 100 мөчлөг/мин хурдаар 22.5° хэлбэлзүүлэн тогтоосон мөчлөгт нүүрийг шалгана.</p>" +
      "<p><b>Анизотропи:</b> нуруунд зэрэгцээ (∥) чиглэлд σ өндөр, ε бага; ⊥ чиглэлд эсрэгээр. Чийг: RH буурахад σ, ε, нугалалтын тэсвэр буурна (энд σ·(1 − 0.1h² − 0.03h), h = (RH − 50)/50 — сургалтын загвар). Шаардлагын тоо (гутлын нүүр σ ≥ 20 Н/мм², урагдал ≥ 60 Н, нугалалт ≥ 100 000 г.м.) — сургалтын утга, ISO/TR 20879-ийн зөвлөмжийн түвшинд.</p>",
    safety: "Суналтын машины хавчаарын хооронд гар оруулахгүй, хамгаалалтын хаалтыг хааж эхлүүлнэ; яаралтай зогсоох товчийг шалгана; зүсэгч хутгыг гар прессээр, хурууны хамгаалалттай ажиллуулна; флексометрийн хөдлөх хэсэгт үс, ханцуй орохоос сэргийлнэ.",
    steps: ["ISO 2419-өөр нөхцөлжүүлж (23 °C, 50 % RH), ISO 2589-өөр зузааныг хэмжинэ", "Нуруунд зэрэгцээ ба перпендикуляр чиглэлд сорьц зүснэ", "ISO 3376 суналтыг 100 мм/мин хурдаар хийнэ", "ISO 3377-2 давхар ирмэгийн урагдалтыг хийнэ", "ISO 5402-1 флексометрээр нугалалтыг шалгана", "Дундаж, s, анизотропийг тооцож шаардлагатай тулгана"],
    params: [
      { k: "ty", n: "Сорил", opts: [["ten", "Суналт ISO 3376"], ["tear", "Урагдалт ISO 3377-2"], ["flex", "Нугалалт ISO 5402-1"]], v: "ten" },
      { k: "lt", n: "Арьсны төрөл", opts: Object.keys(LT).map((k1) => [k1, LT[k1].n]), v: "upper" },
      { k: "dir", n: "Сорьцын чиглэл", opts: [["par", "Нуруунд зэрэгцээ (∥)"], ["perp", "Нуруунд перпендикуляр (⊥)"]], v: "par" },
      { k: "rh", n: "Нөхцөлжүүлэлтийн харьцангуй чийг", u: "%", min: 20, max: 90, step: 5, v: 50 },
      { k: "v", n: "Траверсын хурд", u: "мм/мин", min: 50, max: 300, step: 10, v: 100 },
    ],
    actions: [{ k: "go", n: "Туршилт эхлүүлэх", pri: true, icon: "play" }, { k: "ser", n: "Цуврал: 3 ∥ + 3 ⊥ сорьц", icon: "zap" }, { k: "stop", n: "Зогсоох", icon: "x" }, { k: "new", n: "Шинэ багц арьс", icon: "shuffle" }],
    chart: { x: "Шилжилт Δl, мм", y: "Хүч F, Н", type: "line", series: [{ n: "∥ нуруунд (сүүлийн)" }, { n: "⊥ нуруунд (сүүлийн)" }] },
    cols: ["№", "Сорил", "Чиглэл", "t, мм", "Fmax, Н", "σ, Н/мм² · Н/мм", "ε_b, % · мөчлөг", "Дүгнэлт"],
    view: { pos: [0.8, 5.6, 11.2], target: [0.6, 2.2, 0] },
    reset() { seed = newSeed(); rs = rng(seed); res = []; k = 0; run = null; queue = []; lastT = null; fArm.rotation.z = 0; buildSpec(); place(); setChart(); drawBoard(); X.result(null); },
    onParam(k1) {
      if (run && (k1 === "ty" || k1 === "lt")) { run = null; queue = []; }
      if (k1 === "lt") { buildSpec(); verdict(); }
      if (k1 === "ty") { setChart(); place(); verdict(); }
      if (k1 === "rh") X.step(0);
      drawBoard();
    },
    onAction(k1) {
      if (k1 === "go") start(null);
      else if (k1 === "ser") { if (run) return; queue = P.ty === "flex" ? ["par", "perp"] : ["par", "par", "par", "perp", "perp", "perp"]; wait = 0; }
      else if (k1 === "stop") { run = null; queue = []; fArm.rotation.z = 0; place(); drawBoard(); }
      else if (k1 === "new") { seed = newSeed(); rs = rng(seed); res = []; k = 0; run = null; queue = []; lastT = null; X.clearRows(); setChart(); place(); drawBoard(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (!run && queue.length) { wait -= dt; if (wait <= 0) start(queue.shift()); }
      if (run) { stepRun(dt); place(); if (gt(dt)) drawBoard(); }
      else if (fArm.rotation.z) fArm.rotation.z *= 0.9;
    },
    read() {
      const L1 = lt(), R = run; const r = [["Арьс", L1.n], ["Нэрлэсэн зузаан", nf(L1.t, 1), "мм"]];
      if (R && R.ty !== "flex") r.push(["Хүч F", nf(R.F, 1), "Н"], ["Шилжилт Δl", nf(R.x, 1), "мм"], ["Хамгийн их F", nf(R.Fm, 1), "Н"]);
      else if (R) r.push(["Мөчлөг", grp(R.x)]);
      r.push(["Туршсан сорьц", String(res.filter((q) => q.lt === P.lt && q.ty === P.ty).length)]); return r;
    },
    busy: () => !!run || queue.length > 0,
    snap: () => ({ seed, k, res: res.slice(-30).map((r) => [r.ty, r.lt, r.dir, +nf(r.t, 3), +nf(r.F, 2), +nf(r.s, 3), +nf(r.e, 2)]) }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; rs = rng(seed); } k = clamp(+s.k | 0, 0, 9999); run = null; queue = [];
      res = (Array.isArray(s.res) ? s.res.slice(-30) : []).filter((r) => Array.isArray(r) && ["ten", "tear", "flex"].includes(r[0]) && Object.hasOwn(LT, r[1]) && (r[2] === "par" || r[2] === "perp"))
        .map((r) => ({ ty: r[0], lt: r[1], dir: r[2], t: num(r[3], 0, 20, 1), F: num(r[4], 0, 1e5, NaN), s: num(r[5], 0, 1e4, NaN), e: num(r[6], 0, 1e7, NaN) }));
      lastT = res[res.length - 1] || null; buildSpec(); place(); verdict(); drawBoard();
    },
    dispose() { sB.geometry.dispose(); },
  };
  return I;
};

/* ======================= beam — усан цех: дэвтээлт, шохойжуулалт, шохой ялгалт (1D тархалт–урвал) ======================= */
M.beam = (X) => {
  const P = X.p, N = 31, RPM = { soak: 4, lime: 3, del: 10 }, TDEF = { soak: 25, lime: 26, del: 35 }, THK = { soak: 1, lime: 1.3, del: 0.65 };
  const SN = { soak: "Дэвтээлт", lime: "Шохойжуулалт, үс уусгах", del: "Шохой ялгалт, ферментлэх" }, SG = ["soak", "lime", "del"];
  let seed = 1, stg = "soak", tH = 0, run = false, hist = [], fl = {}, B = {}, okShown = false, lastH = -1;
  let carry = { m: 0.62, open: 16, W: 0, cod: 0, S: 0, Nn: 0 };
  const c1 = new Float64Array(N), c2 = new Float64Array(N), tmp = new Float64Array(N), gt = gate(6);
  const Lm = () => +P.th * THK[stg] / 1000, dxm = () => Lm() / (N - 1), midv = (a) => a[(N - 1) / 2];
  const avg = (a) => { let s = 0; for (let i = 0; i < N; i++) s += a[i]; return s / N; };
  const limePH = () => clamp(12.45 + 0.12 * +P.na2s, 12.4, 12.95);
  const nodePH = (i) => stg === "lime" ? 7.6 + (limePH() - 7.6) * c1[i] : stg === "del" ? clamp((P.co2 ? 7.6 : 8.2) + 4.3 * Math.pow(Math.max(0, c1[i]), 0.6) - (P.co2 ? 0.3 : 0.5) * Math.min(1, c2[i]), 6.5, 12.8) : 7.5;
  const delPH = () => clamp((P.co2 ? 7.8 : 8.3) + 4.2 * Math.pow(Math.max(0, avg(c1)), 1.5) - 0.4 * Math.min(1, (B.nb || 0) / 10), 7.0, 12.6);
  const clear = () => { let n = 0; for (let i = 0; i < N; i++) if (nodePH(i) < 8.9) n++; return n / N; };

  /* ---- 3D: туршилтын бөмбөр, урвалж, огтлолын сорьц, pH хэмжигч, самбар ---- */
  const dr = drum(X, { r: 1.5, d: 1.3, n: 7 }); X.add(dr.g, -4.2, 0, -0.2); X.tag(dr.g.children[0], "Туршилтын бөмбөр (тунгалаг таг)");
  bottles(X, [["Na₂S", "#a16207"], ["Ca(OH)₂", "#d1d5db"], ["(NH₄)₂SO₄", "#93c5fd"], ["Фермент", "#86efac"], ["Бактерицид", "#fca5a5"]], -1.6, 2.6, 0.78);
  X.add(X.box(3.0, 0.06, 1.3, "#f8fafc", { r: 0.3 }), 2.0, 0, 1.6);
  const slab = X.add(X.box(2.4, 0.4, 0.5, "#efe6d6", { r: 0.7 }), 2.0, 0.06, 1.6);
  const [scv, scx] = canvas(16, 64), stex = ctex(scv); stex.magFilter = T.LinearFilter;
  const face = new T.Mesh(new T.PlaneGeometry(2.4, 0.4), new T.MeshBasicMaterial({ map: stex, toneMapped: false })); X.add(face, 2.0, 0.26, 1.852);
  X.tag(slab, "Огтлолын сорьц: дэвтээлт — чийг, шохойжуулалт — pH, шохой ялгалт — фенолфталейн (дээд тал — нүүр)");
  const sL = X.label("Огтлол", [2.0, 0.9, 1.6]);
  const meter = X.device({ w: 1.5, h: 1.0, d: 1.0, screen: { w: 1.2, h: 0.5, px: 320 }, label: "pH · °Bé" }); X.add(meter.g, 5.4, 0, 1.2);
  const probe = X.add(X.cyl(0.04, 0.04, 1.4, "#1f2937", { r: 0.4 }), 4.4, 0, 1.6); probe.rotation.z = 0.15;
  const bk = X.vessel("beaker", { r: 0.35, h: 0.75, color: "#d9d2bd", level: 0.6 }); X.add(bk.g, 4.5, 0, 1.6);
  const bd = board(X, 3.6, 2.0, 0.3); X.add(bd.g, 2.4, 0, -2.5);

  function init(s) {
    stg = oneOf(s, SG, "soak"); tH = 0; run = false; hist = []; fl = {}; okShown = false; lastH = -1; const V = +P.fl / 100;
    if (stg === "soak") { c1.fill(0.45); c2.fill(270); B = { V, Cb: 0, St: 0.45 * 270, bact: 0, ch: 0, W: V }; }
    else if (stg === "lime") { c1.fill(0); c2.fill(0); B = { V, Sb: 10 * +P.na2s / V, hair: 0, open: 0, W: V, sw: 1 }; }
    else { c1.fill(1); c2.fill(0); B = { V, nb: 10 * +P.amm / V, Nt: 10 * +P.amm, cons: 0, bate: 0, W: V }; }
    X.act("run", { n: "Эхлүүлэх", on: false }); setChart(); paint(); drawBoard();
  }
  function sim(dtH) {
    const Tc = +P.T, dx = dxm(), dts = dtH * 3600, V = B.V;
    if (stg === "soak") {
      const f = 1 + 0.02 * RPM.soak, Dm = 2.5e-10 * arr(20, Tc) * f, Ds = 4e-10 * arr(18, Tc) * f, n = subN(Ds, dx, dts), h = dts / n;
      for (let s = 0; s < n; s++) { diffuse(c1, tmp, Dm * h / (dx * dx), 0.66, 0.66); diffuse(c2, tmp, Ds * h / (dx * dx), B.Cb, B.Cb); let sh = 0; for (let i = 0; i < N; i++) sh += c2[i] * c1[i]; B.Cb = Math.max(0, (B.St - sh / N) / V); }
      B.bact += dtH * 0.08 * arr(70, Tc) * (P.bio ? 0.15 : 1) * (B.Cb > 30 ? 0.3 : 1);
      if (B.bact >= 1 && !fl.bac) { fl.bac = true; X.note("Нянгийн идэвх: хялгас суларч, нүүр гэмтэж эхэллээ (бактерицидгүй, дулаан, удаан дэвтээлт)", true); }
    } else if (stg === "lime") {
      const pHb = limePH(), Da = 1.8e-10 * arr(25, Tc) * (1 + 0.01 * RPM.lime) * clamp(carry.m / 0.62, 0.5, 1), n = subN(Da, dx, dts), h = dts / n;
      for (let s = 0; s < n; s++) diffuse(c1, tmp, Da * h / (dx * dx), 1, 1);
      const kh = 0.55 * (B.Sb / 10) * arr(50, Tc) * (P.hs ? 0.7 : 1) * (pHb > 12.2 ? 1 : 0.4); B.hair += (1 - B.hair) * (1 - Math.exp(-kh * dtH));
      B.Sb *= Math.exp(-0.02 * dtH); const ma = avg(c1); B.open += ma * dtH * arr(40, Tc); B.sw = 1 + 0.75 * ma * (1 + 0.04 * (Tc - 25));
      if (Tc > 30 && ma > 0.5 && !fl.hot) { fl.hot = true; X.note("Шохойжуулалт > 30 °C: хэт хавдалт, нүүр «татагдах» (drawn grain) эрсдэл", true); }
      if (B.open > 28 && !fl.over) { fl.over = true; X.note("Хэт шохойжуулалт: хэвлий, хажуу сулрах (looseness), бат бөх буурна", true); }
    } else {
      const co2 = !!P.co2, Dn = 8e-10 * arr(20, Tc) * (1 + 0.01 * RPM.del) * (co2 ? 0.7 : 1) * clamp(0.8 + 0.2 * carry.open / 16, 0.7, 1.2), kr = 3.0 * arr(30, Tc) * (co2 ? 0.6 : 1), n = subN(Dn, dx, dts), h = dts / n, hH = h / 3600;
      for (let s = 0; s < n; s++) {
        const nb = B.nb / 10; diffuse(c2, tmp, Dn * h / (dx * dx), nb, nb); let cons = 0, hn = 0;
        for (let i = 0; i < N; i++) { const d = Math.min(kr * c2[i] * c1[i] * hH, c1[i]); c1[i] -= d; c2[i] = Math.max(0, c2[i] - 3 * d); cons += 3 * d; hn += c2[i]; }
        B.cons += cons / N * 10 * 0.66; B.nb = Math.max(0, (B.Nt - hn / N * 10 * 0.66 - B.cons) / V);
      }
      const pHb = delPH(), A = +P.bate * Math.exp(-(((pHb - 8.5) / 0.8) ** 2)) * Math.exp(-(((Tc - 37) / 6) ** 2)); B.bate += A * dtH * 1.2;
      if (B.bate > 1.6 && !fl.ob) { fl.ob = true; X.note("Хэт ферментлэлт: нүүр сулрах, гарц буурах эрсдэл", true); }
    }
    tH += dtH;
  }
  // үе шатны гол үзүүлэлт ба шалгуур
  function kpi() {
    if (stg === "soak") { const m = avg(c1), ok = m >= 0.62 && B.Cb < 15 && !fl.bac; return { fl: `${nf(B.Cb / 10, 1)} °Bé`, mid: `${nf(midv(c1) * 100, 1)} % чийг`, k: `дундаж ${nf(m * 100, 1)} %, ус солисон ${B.ch}`, ok, why: m < 0.62 ? "чийг дутуу (< 62 %)" : B.Cb >= 15 ? "давс их — ус сол" : fl.bac ? "нянгийн гэмтэл" : "" }; }
    if (stg === "lime") { const pm = nodePH((N - 1) / 2), ok = B.hair >= 0.98 && pm >= 12 && B.open >= 10 && B.open <= 28 && !fl.hot; return { fl: `pH ${nf(limePH(), 2)}, Na₂S ${nf(B.Sb, 1)} г/л`, mid: `pH ${nf(pm, 1)}`, k: `үс ${nf(B.hair * 100, 0)} %, хавдалт ×${nf(B.sw, 2)}, нээгдэл ${nf(B.open, 0)}`, ok, why: B.hair < 0.98 ? "үс бүрэн уусаагүй" : pm < 12 ? "төв хүртэл шүлт нэвчээгүй" : B.open < 10 ? "нээгдэл дутуу" : B.open > 28 ? "хэт шохойжуулалт" : fl.hot ? "хэт халуун" : "" }; }
    const pb = delPH(), cl = clear(), ok = cl >= 0.9 && pb >= 7.8 && pb <= 9.2 && B.bate >= 0.5 && !fl.ob;
    return { fl: `pH ${nf(pb, 2)}${P.co2 ? " (CO₂)" : ""}`, mid: `pH ${nf(nodePH((N - 1) / 2), 1)}`, k: `өнгөгүй огтлол ${nf(cl * 100, 0)} %, фермент ${nf(B.bate, 2)}`, ok, why: cl < 0.9 ? "огтлолын төв ягаан хэвээр" : pb > 9.2 ? "хөвөгчийн pH өндөр" : B.bate < 0.5 ? "ферментлэлт дутуу" : fl.ob ? "хэт ферментлэлт" : "" };
  }
  function sample() {
    const q = kpi(); X.row([SN[stg], +nf(tH, 2), +P.T, q.fl, q.mid, q.k, q.ok ? "хангасан" : "хангаагүй: " + q.why]);
    if (stg === "soak" && q.ok) X.step(0); if (stg === "lime") { if (B.hair >= 0.98) X.step(1); if (q.ok) X.step(2); } if (stg === "del") { if (clear() >= 0.9) X.step(3); if (B.bate >= 0.5) X.step(4); }
    verdict(q);
  }
  function verdict(q) {
    if (!q.ok) return; okShown = true;
    if (stg === "soak") X.result(`<b>Дэвтээлт ${nf(tH, 1)} ц:</b> дундаж чийг ${nf(avg(c1) * 100, 1)} % (түүхий ≈ 64 %), хөвөгч ${nf(B.Cb / 10, 1)} °Bé, ус ${nf(B.W, 1)} м³/т. Давсалсан арьсанд 1–2 удаа ус сольж давсыг зайлуулна; бактерицидгүй, > 28 °C-д удаан дэвтээвэл ялзралын нян хялгасыг сулруулна. Дараагийн шат — шохойжуулалт.`);
    else if (stg === "lime") { const cod = 25 + 52 * B.hair * (P.hs ? 0.2 : 0.95); X.result(`<b>Шохойжуулалт ${nf(tH, 1)} ц:</b> үс ${nf(B.hair * 100, 1)} % арилсан, огтлолын төвийн pH ${nf(nodePH((N - 1) / 2), 1)}, хавдалт ×${nf(B.sw, 2)}, нээгдлийн индекс ${nf(B.open, 0)} (зорилт 10–28). Бохир усны COD ≈ ${nf(cod, 0)} кг/т, сульфид ≈ ${nf(B.Sb * B.V * 0.41, 1)} кг/т${P.hs ? " — үс хадгалах аргаар үсийг шүүж авсан тул COD бага" : ""}. Дараа нь махлах, хуваах (машин) → шохой ялгалт.`); }
    else { const N2 = P.co2 ? 0.1 : 2.12 * +P.amm; X.result(`<b>Шохой ялгалт ${nf(tH, 2)} ц:</b> фенолфталейнээр огтлолын ${nf(clear() * 100, 0)} % өнгөгүй, хөвөгчийн pH ${nf(delPH(), 2)}, ферментлэлт ${nf(B.bate, 2)}. Аммонийн азот ≈ ${nf(N2, 1)} кг N/т${P.co2 ? " (CO₂-оор шохой ялгаснаар NH₄⁺-гүй)" : ""}. Нийт усан цехийн ус ≈ ${nf(carry.W + B.W, 1)} м³/т. Арьс пикельд бэлэн.`); X.step(5); }
  }
  function paint() {
    const img = scx.createImageData(16, 64), d = img.data;
    for (let j = 0; j < 64; j++) { const i = Math.round(j / 63 * (N - 1)); let c;
      if (stg === "soak") { const t = clamp((c1[i] - 0.45) / 0.21, 0, 1); c = [lerp(201, 239, t), lerp(180, 230, t), lerp(143, 214, t)]; }
      else if (stg === "lime") { const p = nodePH(i), t = clamp((p - 7.5) / 5.2, 0, 1); c = t < 0.5 ? [lerp(183, 59, t * 2), lerp(211, 130, t * 2), lerp(107, 246, t * 2)] : [lerp(59, 109, t * 2 - 1), lerp(130, 40, t * 2 - 1), lerp(246, 217, t * 2 - 1)]; }
      else { const t = sstep(8.6, 9.8, nodePH(i)); c = [lerp(244, 224, t), lerp(239, 33, t), lerp(232, 138, t)]; }
      for (let x = 0; x < 16; x++) { const k = (j * 16 + x) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; } }
    scx.putImageData(img, 0, 0); stex.needsUpdate = true;
    const sw = stg === "lime" ? B.sw || 1 : stg === "del" ? 1.1 : 1; slab.scale.y = sw; face.scale.y = sw; face.position.y = 0.06 + 0.2 * sw;
    sL.set(stg === "soak" ? "Огтлол: чийг" : stg === "lime" ? "Огтлол: pH (заагч)" : "Огтлол: фенолфталейн"); sL.pos[1] = 0.5 + 0.4 * sw;
    if (stg === "soak") { dr.setFloat(B.ch ? "#cfd6c8" : "#b9a682", +P.fl / 400 * 0.5 + 0.12, 0.72); dr.setHide(lab2hex(lerp(70, 88, clamp((avg(c1) - 0.45) / 0.21, 0, 1)), 3, 16)); dr.swell(1); bk.setColor(B.ch ? "#d7dccf" : "#c2b08c"); }
    else if (stg === "lime") { dr.setFloat("#eeeee8", +P.fl / 400 * 0.5 + 0.12, 0.92); dr.setHide("#f2efe6"); dr.swell(B.sw || 1); bk.setColor("#f1f1ec", 0.92); }
    else { dr.setFloat("#e3e8e4", +P.fl / 400 * 0.5 + 0.12, 0.6); dr.setHide("#f3e4dc"); dr.swell(lerp(1.5, 1.0, 1 - avg(c1))); bk.setColor("#e7ece8", 0.6); }
    const q = kpi(); meter.scr.set([stg === "soak" ? q.fl : q.fl.split(",")[0], `${+P.T} °C · ${nf(tH, 1)} ц`]);
  }
  function drawBoard() {
    const q = kpi();
    bd.scr.set((c, W, H) => {
      txt(c, `${SN[stg]} · ${nf(tH, 2)} ц · ${+P.T} °C · ${RPM[stg]} эрг/мин`, 22, 32, { f: F(26, 800), c: "#f8fafc", mw: W - 44 });
      txt(c, `Хөвөгч (${+P.fl} %): ${q.fl}`, 22, 78, { f: F(24), c: "#7dd3fc", mw: W - 44 }); txt(c, `Огтлолын төв: ${q.mid}`, 22, 116, { f: F(24), c: "#e2e8f0", mw: W - 44 });
      txt(c, q.k, 22, 154, { f: F(22), c: "#fbbf24", mw: W - 44 });
      const y0 = 190, h = H - y0 - 54, w = W - 44; c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(22, y0, w, h);
      const val = (i) => stg === "soak" ? c1[i] * 100 : nodePH(i), yr = stg === "soak" ? [40, 70] : [6.5, 13], pts = []; for (let i = 0; i < N; i++) pts.push([i, val(i)]);
      spark(c, pts, 22, y0, w, h, [0, N - 1], yr, "#38bdf8", 4);
      if (stg === "del") { const yy = y0 + h - (8.9 - yr[0]) / (yr[1] - yr[0]) * h; c.strokeStyle = "#e11d48"; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(22, yy); c.lineTo(22 + w, yy); c.stroke(); c.setLineDash([]); }
      txt(c, "нүүр", 26, H - 34, { f: F(18), c: "#94a3b8" }); txt(c, stg === "soak" ? "чийг, % — зузааны дагуу" : "pH — зузааны дагуу", W / 2, H - 34, { a: "center", f: F(18), c: "#94a3b8" }); txt(c, "мах", W - 26, H - 34, { a: "right", f: F(18), c: "#94a3b8" });
      txt(c, q.ok ? "✓ шат хангасан" : run ? "явж байна…" : "зогссон", W - 22, 116, { a: "right", f: F(22, 800), c: q.ok ? "#4ade80" : "#94a3b8" });
    });
  }
  function setChart() {
    X.plotClear(); const prof = P.cv === "prof";
    if (prof) X.chartCfg({ x: "Гүн: нүүр → мах, %", y: stg === "soak" ? "Чийг, %" : "pH", type: "line", xr: [0, 100], yr: stg === "soak" ? [40, 70] : [6.5, 13], series: [{ n: stg === "soak" ? "Чийг" : "pH", c: "#2563eb" }, { n: stg === "del" ? "NH₄⁺ (харьцангуй ×5)" : "", c: "#16a34a" }] });
    else X.chartCfg({ x: "Процессын хугацаа, ц", y: stg === "soak" ? "Чийг, %; давс, г/л" : "pH", type: "line", xr: undefined, yr: stg === "soak" ? [0, 100] : [6.5, 13.5], series: stg === "soak" ? [{ n: "Төвийн чийг, %", c: "#2563eb" }, { n: "Хөвөгчийн давс, г/л", c: "#e11d48" }] : [{ n: "Огтлолын төвийн pH", c: "#2563eb" }, { n: "Хөвөгчийн pH", c: "#e11d48" }] });
    plotNow();
  }
  function plotNow() {
    if (P.cv === "prof") { const a = [], b = []; for (let i = 0; i < N; i++) { const x = i / (N - 1) * 100; a.push([+x.toFixed(1), stg === "soak" ? +(c1[i] * 100).toFixed(2) : +nodePH(i).toFixed(2)]); if (stg === "del") b.push([+x.toFixed(1), +(6.5 + Math.min(1.3, c2[i]) * 5).toFixed(2)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else { X.plotSet(0, hist.map((h) => [h[0], h[1]])); X.plotSet(1, hist.map((h) => [h[0], h[2]])); }
  }
  function record() { const v1 = stg === "soak" ? midv(c1) * 100 : nodePH((N - 1) / 2), v2 = stg === "soak" ? B.Cb : stg === "lime" ? limePH() : delPH(); hist.push([+tH.toFixed(3), +v1.toFixed(2), +v2.toFixed(2)]); if (hist.length > 400) hist.shift(); }
  function next() {
    const i = SG.indexOf(stg); if (i >= 2) { X.note("Сүүлийн шат — «Шинэ багц»-аар эхнээс нь"); return; }
    if (stg === "soak") { carry.m = avg(c1); carry.W = B.W; carry.cod = 30; } else { carry.open = B.open; carry.W += B.W; carry.cod += 25 + 52 * B.hair * (P.hs ? 0.2 : 0.95); carry.S = B.Sb * B.V * 0.41; }
    const ns = SG[i + 1]; X.setParam("stg", ns); X.setParam("T", TDEF[ns]); init(ns);
  }

  const I = {
    title: "Усан цехийн химийн процесс: дэвтээлт, шохойжуулалт, шохой ялгалт — зузааны дагуух тархалт",
    goal: "Давсалсан түүхий арьсыг <b>дэвтээж</b> (чийг сэргээх, давс ялгах), <b>Na₂S + Ca(OH)₂</b>-ээр шохойжуулж үсийг уусгах, коллагеныг нээх, дараа нь <b>(NH₄)₂SO₄ эсвэл CO₂</b>-оор шохой ялгаж <b>фенолфталейн</b>-ий огтлолоор шалгаж, ферментээр зөөлрүүлэх; ус, температур, тун, хугацааны нөлөөг зузааны дагуух 1D тархалт–урвалын загвараар судалж, хөвөгчийн pH, °Bé, COD, сульфид, аммонийн азотыг үнэлэх.",
    kit: ["Туршилтын бөмбөр (тунгалаг таг, 2–20 эрг/мин, термостат)", "pH метр, ареометр (°Bé), термометр", "Na₂S, Ca(OH)₂, (NH₄)₂SO₄, ферментийн бэлдмэл, бактерицид, гадаргын идэвхт бодис", "Фенолфталейн 1 %-ийн спиртийн уусмал, хутга (огтлол)", "Жин, хэмжээст шил", "Нүүрний хамгаалалт, шүлтэд тэсвэртэй бээлий"],
    theory: "<p><b>Тархалт:</b> арьсны зузааны дагуу ∂c/∂t = D·∂²c/∂x², хоёр тал хөвөгчтэй (c(0) = c(L) = c<sub>хөв</sub>); D = D<sub>0</sub>·exp(−E<sub>a</sub>/R·(1/T − 1/298))·(1 + k·эрг) — бөмбөрийн механик үйлчлэл гадаргын давхаргыг нимгэлнэ. Шинж хугацаа t ≈ (L/2)²/D: зузааныг 2 дахин ихэсгэвэл 4 дахин удаашрна.</p>" +
      "<p><b>Дэвтээлт:</b> чийг 45 → 62–65 %, давс хөвөгч рүү гарна: C<sub>хөв</sub> = (S<sub>нийт</sub> − S<sub>арьс</sub>)/V; °Bé ≈ C(г/л)/10. Нян: ус дулаан, давс бага, бактерицидгүй үед идэвхжинэ. <b>Шохойжуулалт:</b> Na₂S (S²⁻, HS⁻) кератины дисульфидын холбоог тасалж үсийг уусгана, Ca(OH)₂ pH ≈ 12.4–12.9-д коллагеныг хавдааж «нээнэ»; үс уусах хурд k ∝ [Na₂S]·exp(−E/RT). <b>Шохой ялгалт:</b> Ca(OH)₂ + (NH₄)₂SO₄ → CaSO₄ + 2NH₃ + 2H₂O, pH 12.5 → 8–9; фенолфталейн pH &lt; 8.6–9-д өнгөгүй тул огтлолын өнгөгүй хувиар нэвчилтийг үнэлнэ. CO₂ (H₂CO₃) нь аммонигүй боловч удаан. <b>Фермент (трипсин төст):</b> идэвх pH 8–9, 35–37 °C-д хамгийн их.</p>" +
      "<p>Энд D, хурдны тогтмол, COD (≈ 25 + 52·үс кг/т), сульфидын тоо — сургалтын утга (EU BREF «Tanning of hides and skins»-ийн түвшинд).</p>",
    safety: "Na₂S хүчилтэй холилдоход маш хортой H₂S ялгарна — шохойжуулалт, шохой ялгалтын хөвөгчийг хүчилтэй хэзээ ч бүү холь, агааржуулалт, H₂S мэдрэгчтэй ажиллана; шүлт (pH 12–13), шохойн тоосноос нүд, арьсыг хамгаалж нүүрний хаалт, бээлий өмсөнө; аммонийн давснаас NH₃ ялгарна; эргэж буй бөмбөрийн хаалгыг онгойлгохгүй.",
    steps: ["Дэвтээж, ус сольж чийгийг ≥ 62 %, хөвөгчийг < 1.5 °Bé болгоно", "Na₂S, Ca(OH)₂-ээр шохойжуулж үсийг ≥ 98 % уусгана", "Огтлолын төвийн pH ≥ 12, хавдалт, нээгдлийг шалгана", "Шохой ялгаж фенолфталейн огтлолыг ≥ 90 % өнгөгүй болгоно", "Ферментээр (pH 8–9, 35–37 °C) зөөлрүүлнэ", "Ус, COD, сульфид, аммонийн азотын ачааллыг дүгнэнэ"],
    params: [
      { k: "stg", n: "Үе шат", opts: SG.map((s) => [s, SN[s]]), v: "soak" },
      { k: "th", n: "Түүхий арьсны зузаан", u: "мм", min: 3, max: 7, step: 0.5, v: 5 },
      { k: "fl", n: "Хөвөгч (арьсны жинд)", u: "%", min: 50, max: 400, step: 25, v: 200 },
      { k: "T", n: "Температур", u: "°C", min: 15, max: 40, step: 1, v: 25 },
      { k: "bio", n: "Бактерицид (дэвтээлт)", bool: true, v: true },
      { k: "na2s", n: "Na₂S (шохойжуулалт)", u: "%", min: 0.5, max: 4, step: 0.25, v: 2.5 },
      { k: "hs", n: "Үс хадгалах арга (hair-save)", bool: true, v: false },
      { k: "amm", n: "(NH₄)₂SO₄ (шохой ялгалт)", u: "%", min: 0.5, max: 4, step: 0.25, v: 2.0 },
      { k: "co2", n: "CO₂-оор шохой ялгах", bool: true, v: false },
      { k: "bate", n: "Фермент (bate)", u: "%", min: 0, max: 1.5, step: 0.1, v: 0.5 },
      { k: "spd", n: "Хурдасгал (1 сек = … мин)", u: "мин", min: 2, max: 30, step: 1, v: 10 },
      { k: "cv", n: "График", opts: [["time", "Хугацааны муруй"], ["prof", "Зузааны дагуух профиль"]], v: "time" },
    ],
    actions: [{ k: "run", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "smp", n: "Огтлол, хөвөгчийн дээж", icon: "eye" }, { k: "wash", n: "Хөвөгчийг солих (угаах)", icon: "dl" }, { k: "next", n: "Дараагийн шат", icon: "check" }, { k: "new", n: "Шинэ багц", icon: "shuffle" }],
    chart: { x: "Процессын хугацаа, ц", y: "Чийг, %; давс, г/л", type: "line", series: [{ n: "Төвийн чийг, %" }, { n: "Хөвөгчийн давс, г/л" }] },
    cols: ["Шат", "Хугацаа, ц", "T, °C", "Хөвөгч", "Огтлолын төв", "Үзүүлэлт", "Дүгнэлт"],
    view: { pos: [0.1, 7.6, 13.0], target: [0.1, 1.1, 0] },
    reset() { seed = newSeed(); carry = { m: 0.62, open: 16, W: 0, cod: 0, S: 0, Nn: 0 }; init(P.stg); X.result(null); },
    onParam(k) {
      if (k === "stg") { init(P.stg); return; }
      if (k === "fl") { const V = +P.fl / 100; if (stg === "soak") { const sh = avg(c1.map((m, i) => m * c2[i])); B.St = sh + B.Cb * V; } else if (stg === "lime") B.Sb = B.Sb * B.V / V; else B.nb = B.nb * B.V / V; B.W += Math.max(0, V - B.V); B.V = V; }
      if (k === "na2s" && stg === "lime" && tH === 0) B.Sb = 10 * +P.na2s / B.V;
      if (k === "amm" && stg === "del" && tH === 0) { B.Nt = 10 * +P.amm; B.nb = B.Nt / B.V; }
      if (k === "th") { init(stg); return; }
      if (k === "cv") { setChart(); return; }
      paint(); drawBoard();
    },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run }); }
      else if (k === "smp") { sample(); paint(); drawBoard(); }
      else if (k === "wash") {
        if (stg === "soak") { let sh = 0; for (let i = 0; i < N; i++) sh += c2[i] * c1[i]; B.St = sh / N; B.Cb = 0; B.ch++; }
        else if (stg === "lime") { B.Sb = 0; X.note("Шохойн хөвөгчийг шавхаж угаалаа — үс уусах зогсоно"); }
        else { B.Nt -= B.nb * B.V; B.nb = 0; }
        B.W += B.V; X.row([SN[stg], +nf(tH, 2), +P.T, "хөвөгч солив", "—", `ус +${nf(B.V, 1)} м³/т`, "—"]); paint(); drawBoard();
      }
      else if (k === "next") next();
      else if (k === "new") { seed = newSeed(); carry = { m: 0.62, open: 16, W: 0, cod: 0, S: 0, Nn: 0 }; X.setParam("stg", "soak"); X.setParam("T", TDEF.soak); X.clearRows(); init("soak"); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); dr.step(dt, run ? RPM[stg] * 2.5 : 0);
      if (!run) return; const dtH = dt * +P.spd / 60; sim(dtH);
      if (tH - lastH >= 0.1) { lastH = tH; record(); if (P.cv !== "prof") plotNow(); }
      if (gt(dt)) { paint(); drawBoard(); if (P.cv === "prof") plotNow(); const q = kpi(); if (q.ok && !okShown) { sample(); X.note(`${SN[stg]}: шалгуур хангагдлаа`); } }
      if (tH > 48) { run = false; X.act("run", { n: "Үргэлжлүүлэх", on: false }); X.note("48 ц-ийн хязгаарт хүрлээ"); }
    },
    read() { const q = kpi(); return [["Үе шат", SN[stg]], ["Процессын хугацаа", nf(tH, 2), "ц"], ["Хөвөгч", q.fl], ["Огтлолын төв", q.mid], ["Үзүүлэлт", q.k], ["Зузаан (энэ шатанд)", nf(Lm() * 1000, 1), "мм"]]; },
    busy: () => run,
    snap: () => ({ seed, stg, tH: +tH.toFixed(4), run, c1: Array.from(c1, (v) => +v.toFixed(5)), c2: Array.from(c2, (v) => +v.toFixed(4)), B: Object.fromEntries(Object.entries(B).map(([k, v]) => [k, +(+v).toFixed(5)])), carry, fl: Object.keys(fl) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; const ns = oneOf(s.stg, SG, stg); if (ns !== stg) init(ns);
      if (Array.isArray(s.c1) && s.c1.length === N) for (let i = 0; i < N; i++) c1[i] = num(s.c1[i], -1, 400, c1[i]);
      if (Array.isArray(s.c2) && s.c2.length === N) for (let i = 0; i < N; i++) c2[i] = num(s.c2[i], 0, 400, c2[i]);
      if (s.B && typeof s.B === "object") for (const k of Object.keys(B)) if (Object.hasOwn(s.B, k)) B[k] = num(s.B[k], -1e3, 1e5, B[k]);
      B.V = Math.max(0.3, B.V || 1); tH = num(s.tH, 0, 60, tH); run = !!s.run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run });
      if (s.carry && typeof s.carry === "object") for (const k of Object.keys(carry)) if (Object.hasOwn(s.carry, k)) carry[k] = num(s.carry[k], 0, 1e4, carry[k]);
      fl = {}; if (Array.isArray(s.fl)) for (const k of s.fl.slice(0, 6)) if (["bac", "hot", "over", "ob"].includes(k)) fl[k] = true;
      paint(); drawBoard(); plotNow();
    },
    dispose() { stex.dispose(); dr.extra.forEach((t) => t.dispose()); },
  };
  return I;
};

/* ======================= tan — хромын идээлгэ: пикель, нэвчилт, суурьшуулалт, Ts ======================= */
M.tan = (X) => {
  const P = X.p, N = 21, BMAX = 16, RPM = 8, DRY = 3; // b (г Cr₂O₃/кг пелт) / 3 = % хуурай жинд (≈ 300 г хуурай бодис/кг)
  const PHN = ["Шохой ялгасан пелт", "Пикель", "Хромын нэвчилт", "Суурьшуулалт, бэхжилт"];
  let seed = 1, phase = 0, tH = 0, run = false, hist = [], pHb = 8.5, pEq = 8.5, Ctot = 0, pre = 0, mU = 0, mD = 0, be = 0, fl = {}, tsm = [], tsR = null, lastH = -1, mgoN = 0;
  const tsmC = [], hp =new Float64Array(N).fill(8.5), fr = new Float64Array(N), bo = new Float64Array(N), tmp = new Float64Array(N), dc = new Float64Array(N), gt = gate(6);
  const V = () => +P.fl / 100, avg = (a) => { let s = 0; for (let i = 0; i < N; i++) s += a[i]; return s / N; };
  const pEqOf = (a) => 2.35 + 1.9 * Math.exp(-1.6 * (a - 0.4));
  const Cf = () => Ctot > 0 ? Math.max(0, (Ctot - pre - (avg(fr) * 0.7 + avg(bo))) / V()) : 0;
  const crDry = () => avg(bo) / DRY, crMin = () => { let m = 1e9; for (let i = 0; i < N; i++) m = Math.min(m, bo[i]); return m / DRY; };
  const pen = () => { let n = 0; for (let i = 0; i < N; i++) if (bo[i] + 0.7 * fr[i] >= 2) n++; return n / N; };
  const exh = () => Ctot > 0 ? clamp(1 - Cf() * V() / Ctot, 0, 1) : 0;
  const tsOf = () => 58 + 52 * (1 - Math.exp(-(0.6 * crDry() + 0.4 * crMin()) / 1.5)) - (fl.sw ? 3 : 0);
  const pickled = () => { let s = 0; for (let i = 0; i < N; i++) s += hp[i] < 3.8 ? 1 : 0; return s / N; };

  /* ---- 3D: бөмбөр, урвалж, огтлол, Ts төхөөрөмж (ISO 3380), самбар ---- */
  const dr = drum(X, { r: 1.5, d: 1.3, n: 7 }); X.add(dr.g, -4.2, 0, -0.2);
  bottles(X, [["NaCl", "#e5e7eb"], ["HCOOH", "#fde68a"], ["H₂SO₄", "#fca5a5"], ["BCS 33 %", "#4d7c6f"], ["MgO", "#f5f5f4"]], -1.9, 2.6, 0.78);
  X.add(X.box(3.0, 0.06, 1.3, "#f8fafc", { r: 0.3 }), 1.4, 0, 1.6);
  const slab = X.add(X.box(2.4, 0.4, 0.5, "#f1ebe2", { r: 0.7 }), 1.4, 0.06, 1.6);
  const [scv, scx] = canvas(16, 64), stex = ctex(scv);
  const face = new T.Mesh(new T.PlaneGeometry(2.4, 0.4), new T.MeshBasicMaterial({ map: stex, toneMapped: false })); X.add(face, 1.4, 0.26, 1.852);
  X.tag(slab, "Огтлол: пикельд — бромкрезолын ногоон (шар — pH < 3.8), хромд — хөх ногоон өнгөөр нэвчилт");
  const sL = X.label("Огтлол", [1.4, 0.9, 1.6]);
  const hpl = X.hotplate(); X.add(hpl.g, 5.0, 0, 0.6);
  const bk = X.vessel("beaker", { r: 0.5, h: 1.0, color: "#f8f5e6", level: 0.72, op: 0.5 }); X.add(bk.g, 5.0, hpl.topY, 0.6);
  X.add(X.cyl(0.06, 0.06, 3.6, "#c7ccd4", { m: 0.85 }), 6.5, 0, 0.6); const arm = X.add(X.cyl(0.04, 0.04, 1.5, "#c7ccd4", { m: 0.85 }), 6.5, 3.1, 0.6); arm.rotation.z = Math.PI / 2;
  const strip = new T.Mesh(new T.BoxGeometry(0.1, 2.0, 0.025).translate(0, -1.0, 0), X.mat("#f1ebe2", { r: 0.6 })); X.add(strip, 5.0, 3.05, 0.6);
  X.tag(strip, "Агшилтын температурын сорьц (50 × 3 мм) — ISO 3380, 2 °C/мин");
  const ptrN = X.add(X.box(0.5, 0.03, 0.03, "#dc2626"), 5.0, 3.12, 0.62); const scale = X.add(X.box(0.04, 0.6, 0.02, "#111827"), 5.5, 2.85, 0.62);
  X.add(X.cyl(0.05, 0.05, 2.3, X.glass()), 5.3, 0.75, 0.6); const tcol = X.add(X.cyl(0.026, 0.026, 1, "#dc2626", { e: "#dc2626", ei: 0.4 }), 5.3, 0.8, 0.6);
  const bd = board(X, 3.6, 2.0, 0.3); X.add(bd.g, 1.8, 0, -2.5);

  function init() {
    phase = 0; tH = 0; run = false; hist = []; pHb = 8.5; pEq = 8.5; Ctot = 0; pre = 0; mU = 0; mD = 0; be = 0; fl = {}; tsm = []; tsR = null; lastH = -1; mgoN = 0;
    hp.fill(8.5); fr.fill(0); bo.fill(0); X.act("run", { n: "Эхлүүлэх", on: false }); setChart(); paint(); drawBoard();
  }
  function sim(dtH) {
    const Tc = +P.T, dx = +P.th / 1000 / (N - 1), dts = dtH * 3600, Vv = V();
    if (mU > 0) { const d = mU * (1 - Math.exp(-dtH / 0.6)); mU -= d; mD += d; }
    const tg = phase === 0 ? 8.5 : pEq + 1.7 * mD; pHb += (tg - pHb) * (1 - Math.exp(-dtH / 0.25)); if (phase > 0) pHb = Math.max(pHb, pEq);
    const Dh = 6e-10 * arr(20, Tc), dA = 2.4e-10 * arr(25, Tc) * (1 + 0.02 * RPM); let mn = 9; for (let i = 0; i < N; i++) mn = Math.min(mn, hp[i]);
    const n = subN(Math.max(Dh, dA * Math.exp(-(Math.max(2.2, mn) - 2.8))), dx, dts), h = dts / n, hH = h / 3600, k0 = 0.05 * arr(60, Tc), K2 = h / (dx * dx);
    for (let s = 0; s < n; s++) {
      diffuse(hp, tmp, Dh * K2, pHb, pHb); if (Ctot <= 0) continue;
      const cf = Cf(); fr[0] = fr[N - 1] = cf; for (let i = 0; i < N; i++) dc[i] = dA * Math.exp(-(Math.max(2.2, hp[i]) - 2.8));
      for (let i = 1; i < N - 1; i++) tmp[i] = fr[i] + K2 * (0.5 * (dc[i] + dc[i + 1]) * (fr[i + 1] - fr[i]) - 0.5 * (dc[i] + dc[i - 1]) * (fr[i] - fr[i - 1]));
      for (let i = 1; i < N - 1; i++) fr[i] = Math.max(0, tmp[i]);
      for (let i = 0; i < N; i++) { const kf = k0 * Math.exp(2.3 * (hp[i] - 3.0)), db = Math.min(kf * fr[i] * 0.7 * Math.max(0, 1 - bo[i] / BMAX) * hH, fr[i] * 0.7); bo[i] += db; fr[i] -= db / 0.7; }
      if (pHb > 4.3) { const dp = Math.min(0.4 * (pHb - 4.3) * cf * Vv * hH, cf * Vv); pre += dp; if (!fl.ppt) { fl.ppt = true; X.note("pH > 4.3: хөвөгчид Cr(OH)₃ тунадас үүсч, нүүрэнд ногоон толбо үүсэх эрсдэл", true); } }
    }
    tH += dtH;
  }
  function act(k) {
    const Vv = V();
    if (k === "pick") {
      if (phase > 0) { X.note("Пикель аль хэдийн хийгдсэн"); return; } be = +P.salt / Vv; pEq = pEqOf(+P.acid); phase = 1;
      if (be < 6) { fl.sw = true; X.note(`Давс ${nf(be, 1)} °Bé < 6: хүчлийн хавдалт (acid swelling) — нүүр сулрах эрсдэл!`, true); }
      if (pEq < 2.6) { fl.op = true; X.note("Хэт пикель (pH < 2.6): хром удаан бэхжиж, нүүр хатуурна", true); }
      log("Пикель: NaCl " + P.salt + " %, хүчил " + P.acid + " %"); X.step(0);
    } else if (k === "cr") {
      if (phase < 1) { X.note("Эхлээд пикельдэнэ (давс + хүчил)", true); return; } if (Ctot > 0) { X.note("Хром аль хэдийн нэмсэн"); return; }
      if (pickled() < 0.9) X.note(`Огтлол бүрэн пикельдээгүй (${nf(pickled() * 100, 0)} %) — хром нэвчих нь жигд бус болно`, true);
      Ctot = 2.5 * +P.bcs; phase = 2; log(`BCS ${P.bcs} % (Cr₂O₃ ${nf(Ctot, 1)} г/кг пелт)`);
    } else if (k === "mgo") {
      if (phase < 2) { X.note("Эхлээд хром нэмнэ", true); return; } if (mgoN >= 6) { X.note("MgO 6 хэсгээс илүү нэмэхгүй"); return; }
      if (pen() < 0.95 && !fl.ch) { fl.ch = true; X.note(`Хром бүрэн нэвчээгүй (${nf(pen() * 100, 0)} %) байхад суурьшуулбал гадаргуу хэт идээлж, төв дутуу үлдэнэ`, true); }
      mU += +P.mgo; mgoN++; phase = 3; log(`MgO ${P.mgo} % (${mgoN}-р хэсэг)`); if (mgoN >= 2) X.step(2);
    }
    paint(); drawBoard();
  }
  function log(what) { X.row([+nf(tH, 2), what, +nf(pHb, 2), +nf(Cf(), 2), +nf(exh() * 100, 1), +nf(pen() * 100, 0), +nf(crDry(), 2), "—"]); }
  function section() { log("Огтлол шалгав"); const p = pen(); if (phase === 1 && pickled() >= 0.9) X.step(0); if (phase >= 2 && p >= 0.95) X.step(1); verdict(); }
  function verdict() {
    if (!tsm.length) return; const ts = tsm[tsm.length - 1], e = exh(), cr = crDry(), ok = ts >= 100 && e >= 0.75 && cr >= 3.5 && !fl.ppt && !fl.sw;
    X.result(`<b>${ok ? "Wet-blue шаардлага хангасан" : "Шаардлага хангаагүй"}:</b> Ts = ${nf(ts, 0)} °C (≥ 100 °C буцалгах сорил), Cr₂O₃ = ${nf(cr, 2)} % хуурай жинд (зорилт ≥ 3.5 %), шавхалт ${nf(e * 100, 1)} %, хөвөгчийн үлдэгдэл ${nf(Cf(), 1)} г/л Cr₂O₃, нэвчилт ${nf(pen() * 100, 0)} %, pH ${nf(pHb, 2)}. ` +
      `${fl.ch ? "Хромыг бүрэн нэвчүүлэхээс өмнө суурьшуулсан тул гадаргуу хэт, төв дутуу идээлсэн. " : ""}${fl.ppt ? "pH 4.3-аас давж хром тунасан. " : ""}${fl.sw ? "Давс дутуу пикельдэж хүчлийн хавдалт үүссэн. " : ""}Шавхалтыг өндөр суурьшилтын (self-basifying) MgO, 38–40 °C, урт бэхжилт, богино хөвөгчөөр нэмэгдүүлж, бохир усны Cr-ыг бууруулна.`);
    if (ok) X.step(5);
  }
  function paint() {
    const img = scx.createImageData(16, 64), d = img.data, crPh = phase >= 2;
    for (let j = 0; j < 64; j++) { const i = Math.round(j / 63 * (N - 1)); let c;
      if (crPh) { const t = clamp((bo[i] + 0.7 * fr[i]) / 12, 0, 1); c = [lerp(241, 74, t), lerp(235, 140, t), lerp(226, 150, t)]; }
      else if (phase === 1) { const t = sstep(3.8, 5.4, hp[i]); c = [lerp(234, 37, t), lerp(200, 99, t), lerp(40, 235, t)]; }
      else c = [241, 235, 226];
      for (let x = 0; x < 16; x++) { const k = (j * 16 + x) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; } }
    scx.putImageData(img, 0, 0); stex.needsUpdate = true; sL.set(crPh ? "Огтлол: хромын нэвчилт" : phase === 1 ? "Огтлол: бромкрезолын ногоон" : "Огтлол");
    const tc = clamp(crDry() / 4.5, 0, 1), hc = lab2hex(lerp(90, 70, tc), lerp(1, -14, tc), lerp(6, -8, tc));
    dr.setHide(hc); dr.setFloat(Ctot > 0 ? lab2hex(lerp(55, 85, exh()), lerp(-28, -6, exh()), lerp(-6, 2, exh())) : phase ? "#e9ecef" : "#e3e8e4", V() / 1.5 * 0.4 + 0.1, Ctot > 0 ? 0.85 : 0.55); dr.swell(fl.sw ? 1.4 : 1);
    strip.material.color.copy(X.col(hc));
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      txt(c, `${PHN[phase]} · ${nf(tH, 2)} ц · ${+P.T} °C`, 22, 32, { f: F(26, 800), c: "#f8fafc", mw: W - 44 });
      const rows = [["Хөвөгчийн pH", nf(pHb, 2)], ["Давс", be ? nf(be, 1) + " °Bé" : "—"], ["Cr₂O₃ хөвөгчид", nf(Cf(), 1) + " г/л"], ["Шавхалт", nf(exh() * 100, 1) + " %"], ["Нэвчилт / пикель", `${nf(pen() * 100, 0)} % / ${nf(pickled() * 100, 0)} %`], ["Cr₂O₃ арьсанд (хуурай)", nf(crDry(), 2) + " %"], ["Сүүлийн Ts", tsm.length ? nf(tsm[tsm.length - 1], 0) + " °C" : "—"]];
      rows.forEach(([k, v], i) => { txt(c, k, 22, 78 + i * 40, { f: F(22), c: "#94a3b8" }); txt(c, v, W / 2 + 40, 78 + i * 40, { f: F(23, 800), c: "#e2e8f0" }); });
      const x0 = W - 170, y0 = 66, h = H - 110; c.strokeStyle = "#334155"; c.strokeRect(x0, y0, 140, h);
      for (let i = 0; i < N; i++) { const t = clamp(bo[i] / BMAX, 0, 1), y = y0 + i / N * h; c.fillStyle = `rgb(${lerp(241, 50, t) | 0},${lerp(235, 140, t) | 0},${lerp(226, 150, t) | 0})`; c.fillRect(x0 + 1, y, 138 * Math.max(0.05, t), h / N + 1); }
      txt(c, "нүүр", x0 + 70, y0 - 14, { a: "center", f: F(18), c: "#94a3b8" }); txt(c, "мах", x0 + 70, y0 + h + 16, { a: "center", f: F(18), c: "#94a3b8" });
      if (tsR) txt(c, `Ts сорил: ${nf(tsR.T, 0)} °C${tsR.done ? " — агшив" : ""}`, 22, H - 24, { f: F(22, 800), c: "#fbbf24" });
    });
  }
  function setChart() {
    X.plotClear(); const cv = P.cv;
    if (cv === "prof") X.chartCfg({ x: "Гүн: нүүр → мах, %", y: "Cr₂O₃, % хуурай жинд", type: "line", xr: [0, 100], yr: [0, 6], series: [{ n: "Холбогдсон Cr₂O₃", c: "#0f766e" }, { n: "Чөлөөт Cr (г/л ÷ 10)", c: "#84cc16" }] });
    else if (cv === "ts") X.chartCfg({ x: "Cr₂O₃, % хуурай жинд", y: "Ts, °C", type: "both", xr: [0, 6], yr: [50, 125], series: [{ n: "Загвар", c: "#94a3b8" }, { n: "Хэмжсэн Ts", c: "#e11d48" }], lines: [{ y: 100, n: "буцалгах сорил", c: "#16a34a" }] });
    else if (cv === "cr") X.chartCfg({ x: "Хугацаа, ц", y: "Cr₂O₃: хөвөгчид, г/л · арьсанд, %", type: "line", xr: undefined, yr: undefined, series: [{ n: "Хөвөгчид, г/л", c: "#0f766e" }, { n: "Арьсанд, % (хуурай)", c: "#e11d48" }] });
    else X.chartCfg({ x: "Хугацаа, ц", y: "pH", type: "line", xr: undefined, yr: [2, 9], series: [{ n: "Хөвөгчийн pH", c: "#2563eb" }, { n: "Огтлолын төвийн pH", c: "#f59e0b" }] });
    plotNow();
  }
  function plotNow() {
    const cv = P.cv;
    if (cv === "prof") { const a = [], b = []; for (let i = 0; i < N; i++) { const x = +(i / (N - 1) * 100).toFixed(1); a.push([x, +(bo[i] / DRY).toFixed(3)]); b.push([x, +(fr[i] / 10).toFixed(3)]); } X.plotSet(0, a); X.plotSet(1, b); }
    else if (cv === "ts") { const m = []; for (let c = 0; c <= 6; c += 0.25) m.push([c, +(58 + 52 * (1 - Math.exp(-c / 1.5))).toFixed(1)]); X.plotSet(0, m); X.plotSet(1, tsm.map((t, i) => [tsmC[i] ?? 0, t])); }
    else if (cv === "cr") { X.plotSet(0, hist.map((h) => [h[0], h[3]])); X.plotSet(1, hist.map((h) => [h[0], h[4]])); }
    else { X.plotSet(0, hist.map((h) => [h[0], h[1]])); X.plotSet(1, hist.map((h) => [h[0], h[2]])); }
  }
  function record() { hist.push([+tH.toFixed(3), +pHb.toFixed(3), +hp[(N - 1) / 2].toFixed(3), +Cf().toFixed(3), +crDry().toFixed(3)]); if (hist.length > 400) hist.shift(); }
  function tsTick(dt) {
    const R = tsR; if (!R) return; if (R.done) { R.hold -= dt; if (R.hold <= 0) { tsR = null; strip.scale.y = 1; ptrN.rotation.z = 0; hpl.set(0); } }
    else { R.T += 6 * dt; hpl.set(0.8); if (R.T >= R.Ts) { R.done = true; R.hold = 2.5; R.T = R.Ts; const ts = Math.round(R.Ts * 2) / 2; tsm.push(ts); tsmC.push(+crDry().toFixed(2)); if (tsm.length > 20) { tsm.shift(); tsmC.shift(); }
      X.row([+nf(tH, 2), "Ts сорил (ISO 3380)", +nf(pHb, 2), +nf(Cf(), 2), +nf(exh() * 100, 1), +nf(pen() * 100, 0), +nf(crDry(), 2), R.Ts >= 125 ? "> 125" : ts]); if (ts >= 100) X.step(4); verdict(); if (P.cv === "ts") plotNow(); }
      else if (R.T >= 125) { R.Ts = 125; } }
    const sh = R && R.done ? 0.82 : 1; strip.scale.y = lerp(strip.scale.y, sh, 0.15); ptrN.rotation.z = (1 - strip.scale.y) * 3; tcol.scale.y = clamp((R ? R.T : 25) / 130, 0.05, 1) * 2.0;
  }

  const I = {
    title: "Хромын идээлгэ: пикель, нэвчилт, суурьшуулалт, Cr₂O₃ шингээлт ба агшилтын температур (ISO 3380)",
    goal: "Шохой ялгасан пелтийг <b>давс + хүчлээр пикельдэж</b> (pH 2.8–3.2, ≥ 6 °Bé), <b>суурьшилт 33 %-ийн хромын сульфат (BCS)</b>-аар идээлж огтлолоор нэвчилтийг шалгах, <b>MgO</b>-оор хэсэглэн суурьшуулж pH 3.8–4.2 хүргэх, температураар бэхжүүлэх; хромын шавхалт, хөвөгчийн үлдэгдэл Cr₂O₃, арьсан дахь Cr₂O₃ ба <b>агшилтын температур Ts</b>-ийг (ISO 3380) тодорхойлж, процессын дарааллын алдааны (хүчлийн хавдалт, гадаргын хэт идээлэлт, тунадас) нөлөөг судлах.",
    kit: ["Туршилтын бөмбөр (термостат, 8 эрг/мин)", "NaCl, шоргоолжны хүчил, хүхрийн хүчил, BCS (33 % суурьшилт, 25 % Cr₂O₃), MgO", "pH метр, ареометр (°Bé), бромкрезолын ногоон заагч", "Агшилтын температурын төхөөрөмж ISO 3380 (глицерин–ус, 2 °C/мин)", "Хромын шинжилгээний багаж (ISO 5398)", "Хүчилд тэсвэртэй бээлий, нүдний шил"],
    theory: "<p><b>Пикель:</b> пелтийн pH-ийг 2.8–3.2 болгож коллагены карбоксилыг (–COOH) протонжуулж хром гадаргууд хэт хурдан холбогдохоос сэргийлнэ; NaCl ≥ 6 °Bé нь хүчлийн хавдалтыг дарна. Тэнцвэрийн pH энд pH<sub>eq</sub> = 2.35 + 1.9·e<sup>−1.6(хүчил − 0.4)</sup> (сургалтын).</p>" +
      "<p><b>Нэвчилт ба бэхжилтийн өрсөлдөөн:</b> чөлөөт хром тархана: ∂c/∂t = ∂/∂x(D(pH)·∂c/∂x), D ∝ e<sup>−(pH − 2.8)</sup> (суурьшилт өсөхөд комплекс томорно); бэхжилт db/dt = k<sub>0</sub>·e<sup>2.3(pH − 3)</sup>·e<sup>−Ea/RT</sup>·c·(1 − b/b<sub>max</sub>). Бага pH-д эхлээд нэвчиж, дараа нь MgO-оор pH өсгөхөд хром коллагенд холбогдоно (олацжилт, суурьшилт ↑). Эрт суурьшуулбал гадаргуу хэт, төв дутуу идээлнэ.</p>" +
      "<p><b>Үзүүлэлт:</b> шавхалт E = 1 − C<sub>хөв</sub>·V/m<sub>Cr</sub>; Cr₂O₃ (%, хуурай) — ISO 5398; агшилтын температур (ISO 3380): пелт ≈ 58–60 °C, wet-blue ≥ 100 °C (энд Ts = 58 + 52·(1 − e<sup>−Cr/1.5</sup>), Cr — гадаргуу ба төвийн жигнэсэн дундаж). Уламжлалт идээлгийн шавхалт 60–75 %, өндөр шавхалттай аргаар 90 %+ (сургалтын утга).</p>",
    safety: "Хүхрийн хүчлийг үргэлж усанд аажмаар хийнэ (эсрэгээр биш); хүчлийн уур, хромын тоос амьсгалахаас сэргийлж агааржуулалт, амны хаалт хэрэглэнэ; Cr(III)-ийн уусмал арьс цочрооно — бээлий, нүдний шил; Ts төхөөрөмжийн халуун глицеринээс түлэгдэхээс болгоомжил; хромтой бохир усыг тусад нь цуглуулна.",
    steps: ["Пикель: давс (≥ 6 °Bé), дараа нь хүчил — огтлол бүрэн шар (pH < 3.8)", "BCS нэмж 2–3 ц нэвчүүлж огтлолыг бүрэн хөхрүүлнэ", "MgO-г хэсэглэн нэмж pH 3.8–4.2 хүргэнэ", "Температурыг 38–40 °C болгож бэхжүүлнэ", "ISO 3380-аар Ts ≥ 100 °C-ийг шалгана", "Шавхалт, хөвөгчийн Cr₂O₃, арьсан дахь Cr₂O₃-ийг дүгнэнэ"],
    params: [
      { k: "th", n: "Пелтийн зузаан (хуваасан)", u: "мм", min: 2, max: 5, step: 0.5, v: 3 },
      { k: "fl", n: "Хөвөгч (пелтийн жинд)", u: "%", min: 40, max: 150, step: 10, v: 70 },
      { k: "salt", n: "NaCl", u: "%", min: 3, max: 10, step: 0.5, v: 6 },
      { k: "acid", n: "Хүчил (шоргоолжны + хүхрийн)", u: "%", min: 0.4, max: 2.0, step: 0.1, v: 1.0 },
      { k: "bcs", n: "BCS (33 %, 25 % Cr₂O₃)", u: "%", min: 4, max: 10, step: 0.5, v: 8 },
      { k: "mgo", n: "MgO нэг хэсэг", u: "%", min: 0.1, max: 0.6, step: 0.05, v: 0.3 },
      { k: "T", n: "Температур", u: "°C", min: 18, max: 45, step: 1, v: 25 },
      { k: "spd", n: "Хурдасгал (1 сек = … мин)", u: "мин", min: 2, max: 30, step: 1, v: 10 },
      { k: "cv", n: "График", opts: [["ph", "pH — хугацаа"], ["cr", "Cr₂O₃ — хугацаа"], ["prof", "Зузааны дагуух хром"], ["ts", "Ts — Cr₂O₃"]], v: "ph" },
    ],
    actions: [{ k: "run", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "pick", n: "Давс + хүчил (пикель)", icon: "plus" }, { k: "cr", n: "Хром нэмэх (BCS)", icon: "plus" }, { k: "mgo", n: "MgO нэмэх (суурьшуулах)", icon: "plus" }, { k: "sec", n: "Огтлол шалгах", icon: "eye" }, { k: "ts", n: "Ts сорил (ISO 3380)", icon: "zap" }, { k: "new", n: "Шинэ багц", icon: "shuffle" }],
    chart: { x: "Хугацаа, ц", y: "pH", type: "line", series: [{ n: "Хөвөгчийн pH" }, { n: "Огтлолын төвийн pH" }] },
    cols: ["Хугацаа, ц", "Үйлдэл", "pH", "Cr₂O₃ хөвөгчид, г/л", "Шавхалт, %", "Нэвчилт, %", "Cr₂O₃ (хуурай), %", "Ts, °C"],
    view: { pos: [0.2, 7.6, 13.2], target: [0.2, 1.2, 0] },
    reset() { seed = newSeed(); tsmC.length = 0; init(); X.result(null); },
    onParam(k) {
      if (k === "th") { if (phase === 0) init(); return; }
      if (k === "T" && +P.T >= 38 && phase === 3) X.step(3);
      if (k === "salt" && phase > 0) be = +P.salt / V();
      if (k === "cv") { setChart(); return; }
      paint(); drawBoard();
    },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run }); }
      else if (k === "pick" || k === "cr" || k === "mgo") act(k);
      else if (k === "sec") { section(); paint(); drawBoard(); }
      else if (k === "ts") { if (tsR) return; tsR = { T: 25, Ts: Math.min(125, tsOf()), done: false, hold: 0 }; X.note(`Ts сорил: сорьцыг глицерин–усанд 2 °C/мин-аар халаана`); }
      else if (k === "new") { seed = newSeed(); X.clearRows(); tsmC.length = 0; init(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); dr.step(dt, run ? RPM * 1.5 : 0); tsTick(dt);
      if (!run) return; sim(dt * +P.spd / 60);
      if (tH - lastH >= 0.1) { lastH = tH; record(); if (P.cv === "ph" || P.cv === "cr") plotNow(); }
      if (gt(dt)) { paint(); drawBoard(); if (P.cv === "prof") plotNow(); if (phase === 3 && +P.T >= 38 && mD > 0.3) X.step(3); }
      if (tH > 30) { run = false; X.act("run", { n: "Үргэлжлүүлэх", on: false }); X.note("30 ц-ийн хязгаарт хүрлээ"); }
    },
    read() { return [["Шат", PHN[phase]], ["Хугацаа", nf(tH, 2), "ц"], ["Хөвөгчийн pH", nf(pHb, 2)], ["Cr₂O₃ хөвөгчид", nf(Cf(), 2), "г/л"], ["Шавхалт", nf(exh() * 100, 1), "%"], ["Cr₂O₃ (хуурай)", nf(crDry(), 2), "%"], ["Тооцоот Ts", nf(tsOf(), 0), "°C"]]; },
    busy: () => run || !!tsR,
    snap: () => ({ seed, phase, tH: +tH.toFixed(4), run, pHb: +pHb.toFixed(4), pEq: +pEq.toFixed(4), Ctot, pre: +pre.toFixed(4), mU: +mU.toFixed(4), mD: +mD.toFixed(4), be: +be.toFixed(3), mgoN,
      hp: Array.from(hp, (v) => +v.toFixed(4)), fr: Array.from(fr, (v) => +v.toFixed(4)), bo: Array.from(bo, (v) => +v.toFixed(4)), fl: Object.keys(fl), tsm: tsm.slice(-10), tsmC: tsmC.slice(-10) }),
    load(s) {
      if (!s) return; seed = (+s.seed >>> 0) || seed; phase = clamp(+s.phase | 0, 0, 3); tH = num(s.tH, 0, 40, tH); run = !!s.run; pHb = num(s.pHb, 1, 13, pHb); pEq = num(s.pEq, 1, 13, pEq);
      Ctot = num(s.Ctot, 0, 40, Ctot); pre = num(s.pre, 0, 40, pre); mU = num(s.mU, 0, 5, mU); mD = num(s.mD, 0, 5, mD); be = num(s.be, 0, 40, be); mgoN = clamp(+s.mgoN | 0, 0, 6);
      for (const [k, a, lo, hi] of [["hp", hp, 1, 13], ["fr", fr, 0, 200], ["bo", bo, 0, BMAX]]) if (Array.isArray(s[k]) && s[k].length === N) for (let i = 0; i < N; i++) a[i] = num(s[k][i], lo, hi, a[i]);
      fl = {}; if (Array.isArray(s.fl)) for (const k of s.fl.slice(0, 6)) if (["sw", "op", "ch", "ppt"].includes(k)) fl[k] = true;
      if (Array.isArray(s.tsm) && Array.isArray(s.tsmC)) { tsm = s.tsm.slice(-10).map((v) => num(v, 40, 130, 60)); tsmC.length = 0; s.tsmC.slice(-10).forEach((v) => tsmC.push(num(v, 0, 10, 0))); while (tsmC.length < tsm.length) tsmC.push(0); }
      X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run }); paint(); drawBoard(); plotNow();
    },
    dispose() { stex.dispose(); dr.extra.forEach((t) => t.dispose()); },
  };
  return I;
};

/* ======================= dye — саармагжуулах, будах, тосжуулах, бэхжүүлэх, өнгөлөх ======================= */
M.dye = (X) => {
  const P = X.p, N = 21, FLV = 1.5, low = isLow();
  const PHS = [["Саармагжуулалт", 40], ["Будалт", 60], ["Тосжуулалт", 45], ["Хүчлээр бэхжүүлэлт", 35]];
  const DYE = { brown: { n: "Хүрэн (анион, хүчлийн)", h: 62, C: 34, Lk: 0.62 }, black: { n: "Хар", h: 250, C: 3, Lk: 0.95 }, red: { n: "Улаан", h: 28, C: 52, Lk: 0.5 }, navy: { n: "Хар хөх", h: 268, C: 30, Lk: 0.78 } };
  let seed = 1, rx = 1, S = null, run = false, hist = [], lastM = -1, std = [60, 10, 20], lab = [86, -2, 6], fin0 = null, coat = 0, xl = false, rub = { d: null, w: null }, sprayA = null, rubA = null, qN = 3.7;
  const tmp = new Float64Array(N), dcv = new Float64Array(N), gt = gate(6), dy = () => DYE[P.dc] || DYE.brown;
  const mkS = (th, r) => ({ th, rx: r, q: new Float64Array(N).fill(3.7), f: new Float64Array(N), b: new Float64Array(N), Dt: 0, U: 0, fo: 0, ph: 0, tM: 0, tot: 0, qN: 3.7 });
  const avgA = (a) => { let s = 0; for (let i = 0; i < N; i++) s += a[i]; return s / N; };
  const bath = (s) => s.Dt > 0 ? Math.max(0, (s.Dt - avgA(s.f) * 0.6 - avgA(s.b)) / FLV) : 0;
  const exhS = (s) => s.Dt > 0 ? clamp(1 - bath(s) * FLV / s.Dt, 0, 1) : 0;
  const penS = (s) => { let m = 0, n = 0; for (let i = 0; i < N; i++) m = Math.max(m, s.b[i]); if (m < 0.1) return 0; for (let i = 0; i < N; i++) if (s.b[i] >= 0.25 * m) n++; return n / N; };
  const fatS = (s) => 0.9 * s.fo * s.U;
  // нэг алхам (dtMin минут): орон нутгийн pH, будгийн тархалт (D(pH)), холбогдолт k(pH), тос шингээлт
  function stepS(s, dtMin, pr) {
    if (s.ph > 3) return; if (s.ph === 1 && !s.Dt) s.Dt = 10 * pr.dye; if (s.ph === 2 && !s.fo) s.fo = pr.fat;
    const Tc = pr.T, dx = s.th / 1000 / (N - 1), dts = dtMin * 60, bnd = s.ph >= 3 ? 3.6 : pr.pn, Dq = 5e-10 * arr(20, Tc), dA = 1.2e-10 * arr(25, Tc) / s.rx;
    const n = subN(Math.max(Dq, dA * Math.exp(0.7 * 2.5)), dx, dts), h = dts / n, hH = h / 3600, K2 = h / (dx * dx), kA = 0.6 * arr(40, Tc) * s.rx;
    for (let k = 0; k < n; k++) {
      diffuse(s.q, tmp, Dq * K2, bnd, bnd); if (!s.Dt) continue; const cd = bath(s); s.f[0] = s.f[N - 1] = cd;
      for (let i = 0; i < N; i++) dcv[i] = dA * Math.exp(0.7 * (clamp(s.q[i], 3, 7) - 4.5));
      for (let i = 1; i < N - 1; i++) tmp[i] = s.f[i] + K2 * (0.5 * (dcv[i] + dcv[i + 1]) * (s.f[i + 1] - s.f[i]) - 0.5 * (dcv[i] + dcv[i - 1]) * (s.f[i] - s.f[i - 1]));
      for (let i = 1; i < N - 1; i++) s.f[i] = Math.max(0, tmp[i]);
      for (let i = 0; i < N; i++) { const kb = kA * Math.exp(-0.9 * (s.q[i] - 4.5)), db = Math.min(kb * s.f[i] * 0.6 * Math.max(0, 1 - s.b[i] / 60) * hH, s.f[i] * 0.6); s.b[i] += db; s.f[i] -= db / 0.6; }
    }
    if (s.ph >= 2) s.U += (1 - s.U) * (1 - Math.exp(-dtMin / (14 * (pr.pn > 5 ? 1 : 1.3) * (s.ph === 3 ? 0.5 : 1))));
    s.tM += dtMin; s.tot += dtMin; if (s.tM >= PHS[s.ph][1]) { if (s.ph === 0) s.qN = avgA(s.q); s.ph++; s.tM = 0; }
  }
  function shade(s) {
    const d = dy(), ks = (s.b[0] + s.b[1] + s.b[N - 1] + s.b[N - 2]) / 4 / 10, e = Math.exp(-ks / 0.5), ch = d.C * (1 - Math.exp(-ks / 0.8));
    return [86 - 62 * d.Lk * (1 - Math.exp(-ks / 1.2)), -2 * e + ch * Math.cos(d.h * D2R), 6 * e + ch * Math.sin(d.h * D2R)];
  }
  function stdLab() { const s = mkS(1.4, 1), pr = { pn: 5.0, T: 50, dye: 2.5, fat: 8 }; for (let i = 0; i < 180 && s.ph <= 3; i++) stepS(s, 1, pr); return shade(s); }
  const dE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const finLab = () => { const w = coat ? clamp((coat - 20) / 80, 0, 0.85) : 0; return [lerp(lab[0], std[0] + 0.4, w), lerp(lab[1], std[1] - 0.3, w), lerp(lab[2], std[2] + 0.3, w)]; };
  const soft = () => S ? 2.0 + 4.5 * (1 - Math.exp(-fatS(S) / 4.5)) + 0.4 * (S.qN - 5) : NaN;
  const fixF = () => { if (!S || !S.Dt) return 0; const fb = avgA(S.b), ff = avgA(S.f) * 0.6; return fb / Math.max(1e-6, fb + ff + bath(S) * FLV); };
  const resist = () => { const f = fatS(S || mkS(1, 1)), fx = 0.6 + 0.4 * fixF(), fp = 1 - 0.05 * Math.max(0, f - 7); return coat ? 220 * Math.pow(coat / 60, 0.8) * (xl ? 1.8 : 1) * fp * fx : 60 * fixF() * fp; };
  const grade = (S1) => Math.round(clamp(5 - 2.2 * Math.log10(1 + 3 * S1), 1, 5) * 2) / 2;

  /* ---- 3D: бөмбөр, самбар, шүршигч ба хавтан, Veslic үрэлтийн төхөөрөмж, зөөлрөл хэмжигч ---- */
  const dr = drum(X, { r: 1.2, d: 1.1, n: 6 }); X.add(dr.g, -5.0, 0, -0.3);
  const bd = board(X, 3.6, 2.0, 0.3); X.add(bd.g, -0.8, 0, -2.5);
  const panM = X.mat("#c9b9a6", { r: 0.55 }), pan = X.add(new T.Mesh(new T.BoxGeometry(1.9, 0.04, 1.2), panM), -1.2, 0.02, 1.8); X.tag(pan, "Өнгөлгөөний хавтан (crust) — шүршиж өнгөлнө");
  const gun = new T.Group(); X.add(gun, -2.2, 1.7, 1.8); gun.add(X.cyl(0.07, 0.09, 0.5, "#475569", { m: 0.6 })); const cup = X.cyl(0.18, 0.16, 0.35, "#94a3b8", { m: 0.5 }); cup.position.y = 0.5; gun.add(cup); const noz = X.cyl(0.04, 0.02, 0.2, "#1f2937", { m: 0.7 }); noz.rotation.x = Math.PI; gun.add(noz);
  const NM = low ? 200 : 450, mg = new T.BufferGeometry(), mpos = new Float32Array(NM * 3), mr0 = rng(77), mph = Float32Array.from({ length: NM }, () => mr0()), mdx = Float32Array.from({ length: NM }, () => mr0() - 0.5), mdz = Float32Array.from({ length: NM }, () => mr0() - 0.5);
  mg.setAttribute("position", new T.BufferAttribute(mpos, 3)); const mist = new T.Points(mg, new T.PointsMaterial({ color: X.col("#d6c7b2"), size: 0.05, transparent: true, opacity: 0.55, depthWrite: false })); mist.visible = false; mist.frustumCulled = false; X.g.add(mist);
  const VX = 3.4, VZ = 0.5; X.tag(X.add(X.rbox(2.8, 0.5, 1.3, 0.06, "#e5e7eb", { r: 0.5 }), VX, 0, VZ), "Veslic үрэлтийн төхөөрөмж ISO 11640: эсгий 15 × 15 мм, 1 кг ачаа, 40 удаа/мин");
  const bedM = X.mat("#8a5a3a", { r: 0.5 }), bed = X.add(new T.Mesh(new T.BoxGeometry(1.8, 0.06, 0.5), bedM), VX, 0.53, VZ);
  const car = new T.Group(); X.add(car, VX, 0.56, VZ); car.add(X.rbox(0.5, 0.25, 0.5, 0.04, "#1f6f8b", { m: 0.3 })); const wgt = X.cyl(0.16, 0.16, 0.45, "#6b7280", { m: 0.8 }); wgt.position.y = 0.25; car.add(wgt);
  const feltM = X.mat("#f8fafc", { r: 0.95 }), felt = new T.Mesh(new T.BoxGeometry(0.15, 0.06, 0.15), feltM); felt.position.y = -0.03; car.add(felt);
  [-1, 1].forEach((s) => X.add(X.cyl(0.04, 0.04, 1.4, "#c7ccd4", { m: 0.8 }), VX + s * 1.25, 0.5, VZ - 0.45));
  const sg = X.device({ w: 1.3, h: 1.4, d: 1.0, screen: { w: 1.0, h: 0.5, px: 320 }, label: "ISO 17235" }); X.add(sg.g, 6.4, 0, 1.2); X.tag(sg.g.children[0], "Зөөлрөл хэмжигч ISO 17235 (BLC): 25 мм цагираг, 530 г ачаа");
  const sp = X.device({ w: 1.3, h: 0.9, d: 1.0, screen: { w: 1.0, h: 0.42, px: 320 }, label: "CIELAB" }); X.add(sp.g, 6.4, 0, -1.2); X.tag(sp.g.children[0], "Спектрофотометр (D65/10°) — ΔE*ab");

  function init() {
    rx = 0.88 + 0.24 * rng(seed)(); S = mkS(+P.th, rx); run = false; hist = []; lastM = -1; coat = 0; xl = false; rub = { d: null, w: null }; sprayA = null; rubA = null; fin0 = null;
    std = stdLab(); lab = shade(S); feltM.color.copy(X.col("#f8fafc")); X.act("run", { n: "Бөмбөр эхлүүлэх", on: false }); setChart(); paint(); drawBoard();
  }
  const pr = () => ({ pn: +P.pn, T: +P.T, dye: +P.dye, fat: +P.fat });
  function sample(what) {
    const e = dE(finLab(), std); X.row([what, +nf(S.ph > 3 ? 3.6 : +P.pn, 1), +nf(exhS(S) * 100, 1), +nf(penS(S) * 100, 0), +nf(e, 2), +nf(soft(), 1), rub.d != null || rub.w != null ? `${rub.d ?? "—"} / ${rub.w ?? "—"}` : "—"]);
  }
  function verdict() {
    if (!S || S.ph <= 3) return; const e = dE(finLab(), std), s = soft(), f = fatS(S), okE = e <= 1.5, okS = s >= 3.5 && s <= 5.5, okR = rub.d != null && rub.w != null && rub.d >= 4 && rub.w >= 3;
    X.result(`<b>Гутлын нүүрний арьс (${dy().n}):</b> шавхалт ${nf(exhS(S) * 100, 1)} %, нэвчилт ${nf(penS(S) * 100, 0)} %${penS(S) >= 0.95 ? " (бүрэн будагдсан)" : " (гадаргын будалт)"}, ΔE*ab = ${nf(e, 2)} ${okE ? "≤" : ">"} 1.5; тос ${nf(f, 1)} %, зөөлрөл ${nf(s, 1)} мм (3.5–5.5) ${okS ? "✓" : "✗"}; ` +
      `Veslic (эсгийн будагдалт, саарал шатлал) хуурай ${rub.d ?? "—"} (≥ 4), нойтон ${rub.w ?? "—"} (≥ 3) ${okR ? "✓" : rub.d == null || rub.w == null ? "— шалгаагүй" : "✗"}. ` +
      `${coat ? `Өнгөлгөө ${coat} г/м²${xl ? " + изоцианат хөндлөн холбогч" : ""} — пигмент өнгийн зөрүүг ${nf(dE(lab, std) - e, 2)}-оор бууруулсан.` : "Өнгөлгөөгүй (анилин) — будгийн бэхжилт ба тос үрэлтийн тогтворыг шууд тодорхойлно."} Саармагжуулах pH ↑ → гүн нэвчилт, цайвар өнгө; T ↑ ба pH ↓ → гадаргын хурц өнгө.`);
    if (okE && okS && okR) X.step(5);
  }
  function paint() {
    lab = shade(S); const hx = lab2hex(...lab); dr.setHide(hx); dr.setFloat(S.Dt ? lab2hex(lerp(90, lab[0] + 10, clamp(bath(S) * FLV / S.Dt, 0, 1)), lab[1] * 0.6 * clamp(bath(S) * 2 / S.Dt, 0, 1), lab[2] * 0.6 * clamp(bath(S) * 2 / S.Dt, 0, 1)) : "#dfe6ea", 0.28, 0.75);
    const fl0 = finLab(), fh = lab2hex(...fl0); panM.color.copy(X.col(S.ph > 3 ? fh : hx)); panM.roughness = coat ? (xl ? 0.25 : 0.35) : 0.6; bedM.color.copy(X.col(S.ph > 3 ? fh : hx));
    sg.scr.set([S.ph > 3 ? nf(soft(), 1) + " мм" : "— мм", "зөөлрөл"]); sp.scr.set([S.ph > 3 ? `ΔE ${nf(dE(fl0, std), 2)}` : "ΔE —", `L* ${nf(fl0[0], 1)}`]);
  }
  function drawBoard() {
    bd.scr.set((c, W, H) => {
      const ph = S.ph > 3 ? "Дууссан" : PHS[S.ph][0];
      txt(c, `${ph} · ${nf(S.tot, 0)} мин · ${+P.T} °C · pH ${S.ph > 2 ? "3.6" : P.pn}`, 22, 32, { f: F(26, 800), c: "#f8fafc", mw: W - 44 });
      txt(c, `Шавхалт ${nf(exhS(S) * 100, 1)} % · нэвчилт ${nf(penS(S) * 100, 0)} % · тос ${nf(fatS(S), 1)} %`, 22, 76, { f: F(23), c: "#7dd3fc", mw: W - 44 });
      const y0 = 104, h = H - y0 - 50, w = (W - 66) / 2; c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(22, y0, w, h);
      let mx = 0.1; for (let i = 0; i < N; i++) mx = Math.max(mx, S.b[i]);
      for (let i = 0; i < N; i++) { const t = S.b[i] / mx, y = y0 + i / N * h; c.fillStyle = lab2hex(lerp(86, lab[0], t), lerp(-2, lab[1], t), lerp(6, lab[2], t)); c.fillRect(23, y, w - 2, h / N + 1); }
      txt(c, "огтлол: нүүр ↑ мах ↓", 22 + w / 2, H - 28, { a: "center", f: F(18), c: "#94a3b8" });
      const x2 = 44 + w; c.strokeRect(x2, y0, w, h); const qp = []; for (let i = 0; i < N; i++) qp.push([i, S.q[i]]); spark(c, qp, x2, y0, w, h, [0, N - 1], [3, 7], "#fbbf24", 3);
      txt(c, "орон нутгийн pH (3–7)", x2 + w / 2, H - 28, { a: "center", f: F(18), c: "#94a3b8" });
      c.fillStyle = lab2hex(...std); c.fillRect(W - 120, 12, 44, 36); c.fillStyle = lab2hex(...finLab()); c.fillRect(W - 66, 12, 44, 36); txt(c, "стд", W - 98, 58, { a: "center", f: F(16), c: "#94a3b8" });
    });
  }
  function setChart() {
    X.plotClear();
    if (P.cv === "prof") X.chartCfg({ x: "Гүн: нүүр → мах, %", y: "Холбогдсон будаг, г/кг · pH", type: "line", xr: [0, 100], yr: undefined, series: [{ n: "Холбогдсон будаг", c: "#7c2d12" }, { n: "Орон нутгийн pH", c: "#f59e0b" }] });
    else X.chartCfg({ x: "Хугацаа, мин", y: "%", type: "line", xr: [0, 180], yr: [0, 100], series: [{ n: "Шавхалт", c: "#2563eb" }, { n: "Нэвчилт", c: "#e11d48" }, { n: "Тос шингээлт", c: "#f59e0b" }] });
    plotNow();
  }
  function plotNow() {
    if (P.cv === "prof") { const a = [], b = []; for (let i = 0; i < N; i++) { const x = +(i / (N - 1) * 100).toFixed(1); a.push([x, +S.b[i].toFixed(3)]); b.push([x, +S.q[i].toFixed(2)]); } X.plotSet(0, a); X.plotSet(1, b); return; }
    X.plotSet(0, hist.map((h) => [h[0], h[1]])); X.plotSet(1, hist.map((h) => [h[0], h[2]])); X.plotSet(2, hist.map((h) => [h[0], h[3]]));
  }
  function spray() {
    if (!S || S.ph <= 3) { X.note("Эхлээд бөмбөрийн процессыг дуусгана (crust)", true); return; } if (sprayA) return;
    sprayA = { t: 0 }; mist.visible = true; mist.material.color.copy(X.col(lab2hex(...std)));
  }
  function rubT(wet) {
    if (!S || S.ph <= 3) { X.note("Эхлээд бөмбөрийн процессыг дуусгана", true); return; } if (rubA) return;
    const cyc = +P.cyc, R = resist(), G = grade(cyc / (R * (wet ? 0.3 : 1)));
    rubA = { t: 0, wet, G, cyc }; feltM.color.copy(X.col(wet ? "#e2e8f0" : "#f8fafc"));
  }

  const I = {
    title: "Арьс будах, тосжуулах, өнгөлөх: нэвчилт, ΔE, зөөлрөл (ISO 17235), үрэлтийн тогтвор (ISO 11640)",
    goal: "Хусуулсан wet-blue-г <b>саармагжуулах pH</b>, температур, будгийн тунгаар будаж <b>будгийн нэвчилт</b> (огтлол), шавхалт ба стандарт өнгөтэй <b>ΔE*ab</b>-ийн зөрүүг тодорхойлох; тосны эмульсээр тосжуулж <b>зөөлрөл</b>-ийг (ISO 17235) тохируулах; шоргоолжны хүчлээр бэхжүүлж, өнгөлгөө (пигмент, хөндлөн холбогч) шүршээд <b>Veslic үрэлтийн тогтвор</b>-ыг (ISO 11640, саарал шатлал ISO 105-A03) хуурай ба нойтон эсгийгээр шалгаж, гутлын нүүрний арьсны шаардлагатай тулгах.",
    kit: ["Будгийн туршилтын бөмбөр (термостат)", "Анион (хүчлийн) будаг, саармагжуулагч (натрийн формиат, бикарбонат), тосны эмульс, шоргоолжны хүчил", "Шүршигч буу, өнгөлгөөний пигмент, полиуретан холбогч, изоцианат хөндлөн холбогч", "Veslic үрэлтийн төхөөрөмж ISO 11640, эсгий, саарал шатлал", "Зөөлрөл хэмжигч ISO 17235", "Спектрофотометр (CIELAB, D65/10°)"],
    theory: "<p><b>Саармагжуулалт:</b> wet-blue (pH ≈ 3.7) хромын катион цэнэгтэй тул анион будгийг гадаргууд шууд холбоно. Саармагжуулах pH ↑ → эерэг цэнэг ↓ → будаг гүн нэвчиж (D ∝ e<sup>0.7(pH − 4.5)</sup>), холбогдолт удааширна (k ∝ e<sup>−0.9(pH − 4.5)</sup>); T ↑ → хоёулаа хурдсах ч холбогдолт илүү (гадаргын будалт). Шоргоолжны хүчлээр pH 3.6 болгоход үлдсэн будаг, тос бэхжинэ.</p>" +
      "<p><b>Өнгө:</b> CIELAB, ΔE*ab = √(ΔL*² + Δa*² + Δb*²); арилжааны хүлцэл ≈ 1–1.5 (сургалтын). Өнгө гадаргын холбогдсон будгаар (K/S) тодорхойлогдоно. <b>Тосжуулалт:</b> тос коллагены ширхгийн хооронд нэвтэрч гулсалт өгнө — зөөлрөл (ISO 17235, мм) ≈ 2.0 + 4.5·(1 − e<sup>−тос/4.5</sup>); тос &gt; 9 % бол өнгөлгөөний наалдац муудаж тосны цагаан бүрхүүл (fat spew) гарна.</p>" +
      "<p><b>Үрэлт ISO 11640:</b> 15 × 15 мм эсгийг 1 кг ачаагаар арьсан дээгүүр 40 удаа/мин үрж, эсгийн будагдалтыг саарал шатлалаар (5 — будагдаагүй … 1 — их) үнэлнэ; нойтон эсгий илүү хүнд. Энд үнэлгээ = 5 − 2.2·lg(1 + 3·n/R), R — өнгөлгөөний хальсны эсэргүүцэл (зузаан, хөндлөн холбогч, бэхжилт, тос). Шаардлагын тоо — сургалтын утга.</p>",
    safety: "Будгийн нунтгийг тоос сорогчтой жинлэж, амны хаалт өмсөнө; шоргоолжны хүчил идэмхий — бээлий, нүдний шил; шүршилтийг агааржуулалттай шүршлэгийн бүхээгт хийж, изоцианат хөндлөн холбогчийн уураас хамгаалах амьсгалын хаалт хэрэглэнэ; уусгагчтай өнгөлгөөг галаас хол хадгална.",
    steps: ["Саармагжуулах pH, будгийн тун, температурыг тохируулж бөмбөрийг эхлүүлнэ", "Огтлолоор будгийн нэвчилт, шавхалтыг шалгана", "Тосжуулж, хүчлээр бэхжүүлээд зөөлрөлийг хэмжинэ", "Өнгөлгөө шүршиж ΔE-г стандарттай тулгана", "Veslic үрэлтийг хуурай ба нойтон эсгийгээр хийнэ", "ΔE ≤ 1.5, зөөлрөл 3.5–5.5 мм, үрэлт ≥ 4 / ≥ 3 шаардлагыг хангана"],
    params: [
      { k: "th", n: "Хусуулсан зузаан", u: "мм", min: 1.0, max: 2.4, step: 0.1, v: 1.4 },
      { k: "pn", n: "Саармагжуулах pH", min: 4.0, max: 6.5, step: 0.1, v: 5.0 },
      { k: "T", n: "Будах температур", u: "°C", min: 30, max: 65, step: 1, v: 50 },
      { k: "dc", n: "Будгийн өнгө", opts: Object.keys(DYE).map((k) => [k, DYE[k].n]), v: "brown" },
      { k: "dye", n: "Будгийн тун (хусуулсан жинд)", u: "%", min: 0.5, max: 5, step: 0.1, v: 2.5 },
      { k: "fat", n: "Тосны эмульс", u: "%", min: 2, max: 14, step: 0.5, v: 8 },
      { k: "coat", n: "Өнгөлгөөний хальс", u: "г/м²", min: 0, max: 120, step: 5, v: 60 },
      { k: "xl", n: "Изоцианат хөндлөн холбогч", bool: true, v: true },
      { k: "cyc", n: "Veslic үрэлтийн тоо", min: 20, max: 500, step: 10, v: 150 },
      { k: "spd", n: "Хурдасгал (1 сек = … мин)", u: "мин", min: 1, max: 12, step: 1, v: 5 },
      { k: "cv", n: "График", opts: [["time", "Хугацааны муруй"], ["prof", "Огтлолын профиль"]], v: "time" },
    ],
    actions: [{ k: "run", n: "Бөмбөр эхлүүлэх", pri: true, icon: "play" }, { k: "sec", n: "Огтлол, өнгө хэмжих", icon: "eye" }, { k: "fin", n: "Өнгөлгөө шүрших", icon: "zap" }, { k: "rubD", n: "Veslic — хуурай эсгий", icon: "check" }, { k: "rubW", n: "Veslic — нойтон эсгий", icon: "check" }, { k: "new", n: "Шинэ багц wet-blue", icon: "shuffle" }],
    chart: { x: "Хугацаа, мин", y: "%", type: "line", series: [{ n: "Шавхалт" }, { n: "Нэвчилт" }, { n: "Тос шингээлт" }] },
    cols: ["Үйлдэл", "pH", "Шавхалт, %", "Нэвчилт, %", "ΔE*ab", "Зөөлрөл, мм", "Үрэлт (хуурай / нойтон)"],
    view: { pos: [0.6, 8.0, 14.6], target: [0.6, 1.0, 0] },
    reset() { seed = newSeed(); init(); X.result(null); },
    onParam(k) {
      if (k === "th") { if (S.tot === 0) init(); return; }
      if (k === "dc") { std = stdLab(); paint(); drawBoard(); verdict(); return; }
      if (k === "cv") { setChart(); return; }
      paint(); drawBoard();
    },
    onAction(k) {
      if (k === "run") { if (S.ph > 3) { X.note("Процесс дууссан — «Шинэ багц»"); return; } run = !run; X.act("run", { n: run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run }); if (run) X.step(0); }
      else if (k === "sec") { sample("Огтлол, өнгө"); if (S.Dt) X.step(1); verdict(); }
      else if (k === "fin") spray();
      else if (k === "rubD") rubT(false);
      else if (k === "rubW") rubT(true);
      else if (k === "new") { seed = newSeed(); X.clearRows(); init(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); dr.step(dt, run ? 14 : 0);
      if (run && S.ph <= 3) {
        const dm = dt * +P.spd * 60 / 60, ph0 = S.ph; stepS(S, dm, pr());
        if (S.ph !== ph0) { if (S.ph <= 3) X.note(`${PHS[S.ph][0]} эхэллээ`); sample(PHS[ph0][0] + " дууслаа"); if (ph0 === 1) X.step(1); }
        if (S.tot - lastM >= 1) { lastM = S.tot; hist.push([+S.tot.toFixed(1), +(exhS(S) * 100).toFixed(2), +(penS(S) * 100).toFixed(1), +(S.U * 100).toFixed(1)]); if (hist.length > 400) hist.shift(); if (P.cv !== "prof") plotNow(); }
        if (S.ph > 3) { run = false; X.act("run", { n: "Дууссан", on: false }); X.step(2); paint(); verdict(); }
      }
      if (sprayA) { const A = sprayA; A.t += dt; const gx = -2.2 + 2.0 * sstep(0, 2.2, A.t); gun.position.x = gx; gun.position.z = 1.8 + 0.35 * Math.sin(A.t * 6);
        for (let i = 0; i < NM; i++) { const u = (mph[i] + A.t * 1.6) % 1; mpos[i * 3] = gx + mdx[i] * u * 0.9; mpos[i * 3 + 1] = 1.55 - u * 1.5; mpos[i * 3 + 2] = gun.position.z + mdz[i] * u * 0.9; } mg.attributes.position.needsUpdate = true;
        if (A.t >= 2.4) { sprayA = null; mist.visible = false; gun.position.set(-2.2, 1.7, 1.8); coat = +P.coat; xl = !!P.xl; rub = { d: null, w: null }; paint(); sample(`Өнгөлгөө ${coat} г/м²${xl ? " + хөндлөн холбогч" : ""}`); X.step(3); verdict(); } }
      if (rubA) { const A = rubA; A.t += dt; car.position.x = VX + 0.55 * Math.sin(A.t * 11); const st = (5 - A.G) / 4 * sstep(0, 2.5, A.t);
        feltM.color.copy(X.col(lab2hex(lerp(A.wet ? 90 : 96, finLab()[0], st), finLab()[1] * st, finLab()[2] * st)));
        if (A.t >= 2.6) { rubA = null; car.position.x = VX; if (A.wet) rub.w = A.G; else rub.d = A.G; sample(`Veslic ${A.wet ? "нойтон" : "хуурай"} ${A.cyc} удаа: ${A.G}`); if (rub.d != null && rub.w != null) X.step(4); verdict(); } }
      if (gt(dt)) { if (run) paint(); drawBoard(); if (run && P.cv === "prof") plotNow(); }
    },
    read() { return [["Шат", S.ph > 3 ? "Дууссан" : PHS[S.ph][0]], ["Хугацаа", nf(S.tot, 0), "мин"], ["Шавхалт", nf(exhS(S) * 100, 1), "%"], ["Нэвчилт", nf(penS(S) * 100, 0), "%"], ["ΔE*ab (стандарт)", nf(dE(finLab(), std), 2)], ["Тос", nf(fatS(S), 1), "%"], ["Зөөлрөл", S.ph > 3 ? nf(soft(), 1) : "—", "мм"]]; },
    busy: () => run || !!sprayA || !!rubA,
    snap: () => ({ seed, run, coat, xl, rub, S: { th: S.th, rx: S.rx, Dt: S.Dt, U: +S.U.toFixed(5), fo: S.fo, ph: S.ph, tM: +S.tM.toFixed(3), tot: +S.tot.toFixed(3), qN: +S.qN.toFixed(4), q: Array.from(S.q, (v) => +v.toFixed(4)), f: Array.from(S.f, (v) => +v.toFixed(4)), b: Array.from(S.b, (v) => +v.toFixed(4)) } }),
    load(s) {
      if (!s || !s.S || typeof s.S !== "object") return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; std = stdLab(); }
      const z = s.S; S.th = num(z.th, 1, 2.4, S.th); S.rx = num(z.rx, 0.8, 1.2, S.rx); rx = S.rx; S.Dt = num(z.Dt, 0, 60, S.Dt); S.U = num(z.U, 0, 1, S.U); S.fo = num(z.fo, 0, 14, S.fo); S.ph = clamp(+z.ph | 0, 0, 4); S.tM = num(z.tM, 0, 100, S.tM); S.tot = num(z.tot, 0, 300, S.tot); S.qN = num(z.qN, 3, 7, S.qN);
      for (const [k, a, lo, hi] of [["q", S.q, 3, 7], ["f", S.f, 0, 100], ["b", S.b, 0, 60]]) if (Array.isArray(z[k]) && z[k].length === N) for (let i = 0; i < N; i++) a[i] = num(z[k][i], lo, hi, a[i]);
      run = !!s.run && S.ph <= 3; coat = num(s.coat, 0, 120, 0); xl = !!s.xl; const g = (v) => v == null ? null : num(v, 1, 5, null); rub = { d: g(s.rub?.d), w: g(s.rub?.w) };
      X.act("run", { n: S.ph > 3 ? "Дууссан" : run ? "Түр зогсоох" : "Үргэлжлүүлэх", on: run }); paint(); drawBoard(); plotNow(); verdict();
    },
    dispose() { dr.extra.forEach((t) => t.dispose()); },
  };
  return I;
};

/* ======================= qc — сорт ангилал: согог илрүүлэх, ашиглагдах талбай, ISO 11646 ======================= */
M.qc = (X) => {
  const P = X.p, S = 3.3, CX = -1.4, CZ = 0.1, low = isLow(), ptr = ptrTrack(X), TW = low ? 384 : 512, G = 96, CN = 2 / G, NR = 24;
  // av — налуу гэрэлд харагдах чадвар, sev — ноцтой байдал
  const DT = { brand: { n: "Тамга (түлэгдлийн сорви)", c: "#dc2626", av: 0.9 }, tick: { n: "Хачгийн сорви", c: "#f97316", av: 0.5 }, wire: { n: "Өргөст утасны зураас", c: "#eab308", av: 0.8 }, hole: { n: "Нүх", c: "#7c3aed", av: 1 },
    flay: { n: "Хуулалтын зүсэлт", c: "#0ea5e9", av: 0.7 }, vein: { n: "Судал (венийн ул)", c: "#14b8a6", av: 0.4 }, wrin: { n: "Ургалтын үрчлээ", c: "#84cc16", av: 0.45 }, grub: { n: "Арьсны ялааны сорви", c: "#ec4899", av: 0.6 } };
  const USE = { upper: { n: "Гутлын нүүр (A анги)", m: 0.03, tol: [], shank: true }, bag: { n: "Цүнх, жижиг эдлэл", m: 0.02, tol: ["wrin"], shank: false }, lining: { n: "Доторлогоо", m: 0.01, tol: ["vein", "wrin", "tick"], shank: false } };
  const GRN = ["I сорт", "II сорт", "III сорт", "IV сорт", "Сортгүй"], GRT = [0.9, 0.8, 0.68, 0.55], PRICE = [1, 0.85, 0.68, 0.5, 0.25], P0 = 6000;
  let seed = 1, w = 0, nz = noise2(1), defs = [], falseN = 0, hints = 0, AREA = 4.3, meas = null, graded = null;
  const uq = () => USE[P.use] || USE.upper, unitM = () => Math.sqrt(AREA / hideArea());
  const gIdx = (p) => { for (let i = 0; i < 4; i++) if (p >= GRT[i]) return i; return 4; };

  /* ---- 3D: гэрлийн ширээ, арьс (канвас), тэмдэглэгээний цагираг, налуу гэрлийн чийдэн ---- */
  X.add(X.rbox(7.2, 0.45, 7.0, 0.08, "#475569", { r: 0.5, m: 0.2 }), CX, 0, CZ);
  X.add(X.box(6.9, 0.04, 6.7, "#ffffff", { e: "#fff8e7", ei: 1.1 }), CX, 0.45, CZ);
  const [hcv, hcx] = canvas(TW, TW), htex = ctex(hcv);
  const hm = new T.Mesh(new T.PlaneGeometry(2 * S, 2 * S), new T.MeshStandardMaterial({ map: htex, transparent: true, alphaTest: 0.5, roughness: 0.55 })); hm.rotation.x = -Math.PI / 2; X.add(hm, CX, 0.5, CZ);
  X.tag(hm, "Арьс — согог харагдвал дарж тэмдэглэнэ", () => { const h = ptr.hit(hm); if (h && h.uv) mark(h.uv.x * 2 - 1, (1 - h.uv.y) * 2 - 1); });
  const rg = imesh(X, new T.TorusGeometry(1, 0.07, 6, 28).rotateX(Math.PI / 2), X.mat("#ffffff", { e: "#ffffff", ei: 0.35 }), NR);
  const lampG = new T.Group(); X.g.add(lampG); const head = X.cyl(0.35, 0.22, 0.5, "#1f2937", { m: 0.5 }); head.rotation.z = Math.PI / 2; lampG.add(head);
  const bulb = new T.Mesh(new T.CircleGeometry(0.3, 20), X.mat("#fff7d6", { e: "#fff3b0", ei: 1.5 })); bulb.rotation.y = -Math.PI / 2; bulb.position.x = -0.02; lampG.add(bulb);
  const spot = new T.SpotLight(X.col("#fff4dc"), 1.4, 20, 0.6, 0.5, 1.2), tgt = new T.Object3D(); tgt.position.set(CX, 0.5, CZ); X.g.add(tgt); spot.target = tgt; X.g.add(spot);
  X.tag(head, "Налуу гэрлийн чийдэн — өнцгийг параметрээр тохируулна");
  const bd = board(X, 3.6, 2.2, 0.2); X.add(bd.g, 5.4, 0, -1.6); bd.g.rotation.y = -0.35;

  function zig(u, v, L, a, r) { const o = [], n = 9; for (let k = 0; k <= n; k++) { const t = k / n - 0.5, j = (k % 2 ? 1 : -1) * 0.012 * r(); o.push([u + Math.cos(a) * L * t - Math.sin(a) * j, v + Math.sin(a) * L * t + Math.cos(a) * j]); } return o; }
  function gen() {
    const r = rng(seed); w = seed % 7; nz = noise2(seed ^ 0x51ed); AREA = 3.8 + r() * 1.0; defs = []; falseN = 0; hints = 0; meas = null; graded = null;
    const pt = (f) => { for (let k = 0; k < 400; k++) { const u = r() * 2 - 1, v = r() * 2 - 1; if (Math.hypot(u, v) < hideR(Math.atan2(v, u), w) * 0.92 && f(u, v)) return [u, v]; } return [-0.2, 0.2]; };
    const add = (t, u, v, o) => defs.push(Object.assign({ t, u, v, found: 0, r: 0.02, seg: null, pts: null }, o));
    const cl = (n, R) => Array.from({ length: n }, () => { const a = r() * TAU, d = Math.sqrt(r()) * R; return [Math.cos(a) * d, Math.sin(a) * d * 0.7]; });
    if (r() < 0.75) { const [u, v] = pt((u, v) => u < 0.1 && u > -0.7 && Math.abs(v) > 0.15 && Math.abs(v) < 0.42); add("brand", u, v, { r: 0.075, a: r() * TAU }); }
    for (let k = 0, n = 1 + ((r() * 3) | 0); k < n; k++) { const [u, v] = pt((u, v) => Math.abs(v) > 0.45 || u > 0.5); add("tick", u, v, { r: 0.06, pts: cl(10 + ((r() * 12) | 0), 0.055) }); }
    for (let k = 0, n = 1 + ((r() * 3) | 0); k < n; k++) { const [u, v] = pt(() => true); add("wire", u, v, { r: 0.012, seg: zig(u, v, 0.12 + r() * 0.2, r() * Math.PI, r) }); }
    for (let k = 0, n = (r() * 2.6) | 0; k < n; k++) { const [u, v] = pt(() => true); add("hole", u, v, { r: 0.013 }); }
    for (let k = 0, n = 1 + ((r() * 2) | 0); k < n; k++) { const th = r() * TAU, R0 = hideR(th, w) * 0.9, u = R0 * Math.cos(th), v = R0 * Math.sin(th), s = Math.sin(th) * 0.045, c = Math.cos(th) * 0.045; add("flay", u, v, { r: 0.01, seg: [[u - s, v + c], [u + s * 0.2, v - c * 0.2 + 0.004], [u + s, v - c]] }); }
    for (let k = 0, n = (r() * 2.4) | 0; k < n; k++) { const [u, v] = pt((u, v) => Math.abs(v) > 0.3); const seg = [[u, v]]; let a = r() * TAU, x = u, y = v; for (let q = 0; q < 8; q++) { a += (r() - 0.5) * 0.9; x += Math.cos(a) * 0.035; y += Math.sin(a) * 0.035; seg.push([x, y]); } add("vein", u, v, { r: 0.015, seg }); }
    if (r() < 0.6) { const [u, v] = pt((u) => u > 0.55); add("wrin", u, v, { r: 0.09 }); }
    if (r() < 0.55) { const [u, v] = pt((u, v) => Math.abs(v) < 0.15 && u > -0.5 && u < 0.3); add("grub", u, v, { r: 0.1, pts: cl(6 + ((r() * 7) | 0), 0.09) }); }
  }
  function dDist(d, u, v) {
    if (!d.seg) return Math.max(0, Math.hypot(u - d.u, v - d.v) - d.r);
    let m = 1e9; for (let k = 1; k < d.seg.length; k++) { const [ax, ay] = d.seg[k - 1], [bx, by] = d.seg[k], dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9, t = clamp(((u - ax) * dx + (v - ay) * dy) / L2, 0, 1); m = Math.min(m, Math.hypot(u - ax - t * dx, v - ay - t * dy)); }
    return Math.max(0, m - d.r);
  }
  const ext = (d) => d.seg ? 0.05 : d.r;
  function evalMask(list) {
    const um = unitM(), U = uq(), mg = U.m / um, trim = 0.03 / um, lost = {}; let ins = 0, ok = 0;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const u = (i + 0.5) * CN - 1, v = (j + 0.5) * CN - 1, r0 = Math.hypot(u, v), R0 = hideR(Math.atan2(v, u), w); if (r0 > R0) continue; ins++;
      if (r0 > R0 - trim) { lost.trim = (lost.trim || 0) + 1; continue; } if (U.shank && zoneOf(u, v) === 4) { lost.shank = (lost.shank || 0) + 1; continue; }
      let hit = null; for (const d of list) { if (U.tol.includes(d.t)) continue; if (dDist(d, u, v) <= mg) { hit = d.t; break; } } if (hit) { lost[hit] = (lost[hit] || 0) + 1; continue; } ok++;
    }
    return { ins, ok, pct: ok / Math.max(1, ins), lost, cellM2: (CN * um) ** 2 };
  }
  function paintTex() {
    const dark = P.fin === "dark", vis = (0.2 + 0.8 * Math.pow(clamp(1 - (+P.ang - 10) / 80, 0, 1), 1.2)) * (dark ? 0.55 : 1), base = hex3(dark ? "#2b211b" : "#8a5a3c"), c = hcx, W = TW;
    paintHide(c, W, W, w, (u, v, d, k) => { const h = (((k * 2654435761) >>> 0) / 4294967296 - 0.5) * 0.08, f = 1 + 0.07 * nz(u * 3, v * 3) + h - (Math.abs(v) < 0.012 ? 0.06 : 0); d[k] = base[0] * f; d[k + 1] = base[1] * f; d[k + 2] = base[2] * f; });
    const px = (u) => (u + 1) / 2 * W, sc = W / 2;
    for (const d of defs) {
      const a = clamp(0.12 + 0.88 * vis * DT[d.t].av, 0.08, 1); c.save(); c.globalAlpha = a; c.lineCap = "round";
      if (d.t === "hole") { c.globalCompositeOperation = "destination-out"; c.globalAlpha = 1; c.beginPath(); c.ellipse(px(d.u), px(d.v), d.r * sc, d.r * sc * 0.8, 0.4, 0, TAU); c.fill(); }
      else if (d.t === "brand") { c.strokeStyle = dark ? "#5a4636" : "#c9a27a"; c.lineWidth = d.r * sc * 0.18; c.translate(px(d.u), px(d.v)); c.rotate(d.a); c.beginPath(); c.arc(0, 0, d.r * sc * 0.75, 0.3, 5.6); c.moveTo(-d.r * sc * 0.5, 0); c.lineTo(d.r * sc * 0.5, 0); c.moveTo(0, -d.r * sc * 0.5); c.lineTo(0, d.r * sc * 0.4); c.stroke(); }
      else if (d.seg) { c.strokeStyle = d.t === "vein" ? (dark ? "#3c2f26" : "#a3734f") : d.t === "flay" ? "#2a170d" : (dark ? "#5b4a3d" : "#c9a37f"); c.lineWidth = d.t === "flay" ? 3.5 : d.t === "vein" ? 3 : 2.2; c.beginPath(); d.seg.forEach(([u, v], i) => (i ? c.lineTo(px(u), px(v)) : c.moveTo(px(u), px(v)))); c.stroke(); }
      else if (d.pts) { c.fillStyle = d.t === "grub" ? "#2a1a10" : (dark ? "#4b3b30" : "#b88a64"); for (const [x, y] of d.pts) { c.beginPath(); c.arc(px(d.u + x), px(d.v + y), d.t === "grub" ? 3.5 : 2.2, 0, TAU); c.fill(); } }
      else if (d.t === "wrin") { c.strokeStyle = dark ? "#3a2d24" : "#6d452c"; c.lineWidth = 2; for (let k = -3; k <= 3; k++) { c.beginPath(); for (let q = 0; q <= 12; q++) { const t = q / 12 - 0.5, x = d.u + t * d.r * 2, y = d.v + k * d.r * 0.25 + Math.sin(t * 9 + k) * 0.008; q ? c.lineTo(px(x), px(y)) : c.moveTo(px(x), px(y)); } c.stroke(); } }
      c.restore();
    }
    if (P.ovl) { const um = unitM(), U = uq(), mg = U.m / um, list = defs.filter((d) => d.found), cw = W / G; c.fillStyle = "rgba(239,68,68,.38)";
      for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const u = (i + 0.5) * CN - 1, v = (j + 0.5) * CN - 1, r0 = Math.hypot(u, v), R0 = hideR(Math.atan2(v, u), w); if (r0 > R0) continue;
        if (r0 > R0 - 0.03 / um || (U.shank && zoneOf(u, v) === 4) || list.some((d) => !U.tol.includes(d.t) && dDist(d, u, v) <= mg)) c.fillRect(i * cw, j * cw, cw + 0.5, cw + 0.5); } }
    htex.needsUpdate = true;
  }
  function paintRings() { const f = defs.filter((d) => d.found); for (let i = 0; i < NR; i++) { const d = f[i]; if (!d) { hideI(rg, i); continue; } const e = Math.max(0.06, ext(d) + 0.03) * S; put(rg, i, CX + d.u * S, 0.53, CZ + d.v * S, e, 1, e); rg.setColorAt(i, X.col(d.found === 2 ? "#94a3b8" : DT[d.t].c)); } done(rg); }
  function lamp() { const el = +P.ang * D2R, R = 6.2; lampG.position.set(CX + R * Math.cos(el), 0.5 + R * Math.sin(el), CZ); lampG.rotation.z = el; spot.position.copy(lampG.position); }
  function mark(u, v) {
    let bi = -1, bd0 = 1e9; defs.forEach((d, i) => { if (d.found) return; const q = dDist(d, u, v) - (d.seg ? 0.04 : 0.035); if (q < bd0) { bd0 = q; bi = i; } });
    if (bi >= 0 && bd0 <= 0) found(defs[bi], 1); else { falseN++; X.note("Энэ хэсэгт согог тэмдэглэгдсэнгүй (хуурамч тэмдэглэгээ)", true); X.row(["—", "Хуурамч тэмдэглэгээ", ZN[zoneOf(u, v)], "—", "—", `нийт ${falseN}`]); }
    drawBoard();
  }
  function found(d, how) {
    d.found = how; const um = unitM(), one = evalMask([d]), base = evalMask([]), lostD = Math.max(0, base.ok - one.ok) * one.cellM2 * 100, size = (d.seg ? 0.2 : d.r * 2) * um * 100;
    X.row([defs.filter((q) => q.found).length, DT[d.t].n, ZN[zoneOf(d.u, d.v)], `${nf(size, 0)} см`, `${nf(lostD, 1)} дм²`, how === 2 ? "зөвлөгөөгөөр" : "олсон"]);
    paintRings(); if (P.ovl) paintTex(); const n = defs.filter((q) => q.found).length; if (n >= 1) X.step(1); if (n >= defs.length) X.step(2);
  }
  function grade(quiet) {
    const me = evalMask(defs.filter((d) => d.found)), tr = evalMask(defs), gu = gIdx(me.pct), gt0 = gIdx(tr.pct), am = meas ? meas.m2 : AREA, ft = am / 0.092903, fnd = defs.filter((d) => d.found === 1).length;
    graded = { gu, gt: gt0, pu: me.pct, pt: tr.pct }; const val = ft * P0 * PRICE[gu], valT = ft * P0 * PRICE[gt0], score = clamp(Math.round(100 * fnd / Math.max(1, defs.length) - 6 * falseN - 4 * hints), 0, 100);
    if (!quiet) X.row(["—", "Ангилал (" + uq().n + ")", "—", `${nf(me.pct * 100, 1)} % ашиглагдах`, `${nf(ft, 1)} ft²`, `${GRN[gu]} (бодит ${GRN[gt0]})`]);
    const L = tr.lost, k = tr.cellM2 * 100, bars = [["Ирмэг", (L.trim || 0) * k, "#64748b"]]; if (uq().shank) bars.push(["Шанк", (L.shank || 0) * k, "#94a3b8"]);
    for (const t of Object.keys(DT)) if (L[t]) bars.push([DT[t].n.split(" ")[0], L[t] * k, DT[t].c]); X.chartCfg({ x: "Талбай алдагдсан шалтгаан", y: "Талбай, дм²", type: "line", series: [{ n: "" }] }); X.bars(bars);
    X.result(`<b>${GRN[gu]}</b> (таны үнэлгээ) — ашиглагдах талбай ${nf(me.pct * 100, 1)} %; <b>бодит: ${GRN[gt0]}</b> (${nf(tr.pct * 100, 1)} %, ${defs.length} согог). Илрүүлсэн ${fnd}/${defs.length}, зөвлөгөө ${hints}, хуурамч ${falseN} → оноо <b>${score}</b>/100. ` +
      `Талбай ${nf(am, 2)} м² = ${nf(ft, 1)} ft² (ISO 11646${meas ? "" : " — хэмжээгүй, нэрлэсэн"}); үнэ ${grp(val)} ₮ ${gu !== gt0 ? `(бодит сортоор ${grp(valT)} ₮ — ${gu < gt0 ? "хэт өндөр үнэлсэн: хэрэглэгчийн гомдол" : "дутуу үнэлсэн: алдагдал"})` : "— зөв ангилсан"}. Хэрэглээ: ${uq().n} — ирмэгээс 3 см, согогоос ${uq().m * 100} см зай авсан${uq().tol.length ? `; ${uq().tol.map((t) => DT[t].n).join(", ")}-г зөвшөөрнө` : ""}.`);
    X.step(4); if (score >= 70 && gu === gt0) X.step(5); drawBoard();
  }
  function drawBoard() {
    const n = defs.filter((d) => d.found).length;
    bd.scr.set((c, W, H) => {
      txt(c, `Ангилал: ${uq().n}`, 22, 32, { f: F(26, 800), c: "#f8fafc", mw: W - 44 });
      txt(c, `Налуу гэрэл ${P.ang}° · ${P.fin === "dark" ? "хар өнгөлгөөтэй" : "crust (байгалийн)"}`, 22, 74, { f: F(22), c: "#94a3b8", mw: W - 44 });
      txt(c, `Тэмдэглэсэн согог: ${n}`, 22, 118, { f: F(26, 800), c: "#fbbf24" }); txt(c, `Зөвлөгөө ${hints} · хуурамч ${falseN}`, W - 22, 118, { a: "right", f: F(22), c: "#cbd5e1" });
      txt(c, meas ? `Талбай: ${nf(meas.m2, 2)} м² = ${nf(meas.m2 / 0.092903, 1)} ft²` : "Талбай: хэмжээгүй (ISO 11646)", 22, 162, { f: F(24), c: "#7dd3fc", mw: W - 44 });
      if (graded) { txt(c, `${GRN[graded.gu]} · ${nf(graded.pu * 100, 1)} %`, 22, 214, { f: F(34, 800), c: graded.gu === graded.gt ? "#4ade80" : "#f87171" }); txt(c, `бодит ${GRN[graded.gt]}`, W - 22, 214, { a: "right", f: F(24), c: "#cbd5e1" }); }
      const lg = Object.keys(DT); lg.forEach((t, i) => { const x = 22 + (i % 2) * (W / 2), y = 262 + ((i / 2) | 0) * 34; c.fillStyle = DT[t].c; c.fillRect(x, y - 9, 18, 18); txt(c, DT[t].n, x + 28, y, { f: F(19), c: "#cbd5e1", mw: W / 2 - 60 }); });
    });
  }

  const I = {
    title: "Арьсны сорт ангилал: согог илрүүлэх, ашиглагдах талбай, ISO 11646 талбайн хэмжилт",
    goal: "Гэрлийн ширээн дээр crust арьсыг <b>налуу гэрлээр</b> шалгаж тамга, хачгийн сорви, өргөст утасны зураас, нүх, хуулалтын зүсэлт, судал, үрчлээ, арьсны ялааны сорвийг илрүүлэн тэмдэглэх; эцсийн хэрэглээний шаардлагаар (гутлын нүүр, цүнх, доторлогоо) согог тойрсон зай, ирмэг, шанкийг хасаж <b>ашиглагдах талбайн хувь</b>, <b>сорт</b>, <b>ISO 11646</b> талбай (ft²), үнийг тодорхойлж, бодит ангилалтай тулгах.",
    kit: ["Гэрлийн (ар талаас гэрэлтүүлэгтэй) ангилах ширээ", "Налуу гэрлийн чийдэн (өнцөг тохируулгатай)", "Талбай хэмжих электрон машин ISO 11646", "Тэмдэглэгээний шохой, сортын шошго", "Арьсны сортын дүрэм (үйлдвэрийн), согогийн атлас"],
    theory: "<p><b>Согогийн гарал:</b> амьд малд — тамга, хачиг, арьсны ялаа (Hypoderma), өргөст утас, ургалтын үрчлээ, судал; нядалгаа, хуулалтад — хуулалтын зүсэлт, нүх; хадгалалтад — ялзрал, давсны толбо. Налуу (5–30°) гэрэл гадаргын гүдгэр, хотгорыг сүүдрээр тодруулна; хар өнгөлгөө согогийг нууж ангиллыг алдагдуулна — ангиллыг crust төлөвт хийнэ.</p>" +
      "<p><b>Ашиглагдах талбай:</b> A<sub>аш</sub> = A − A<sub>ирмэг</sub> − ∪ A(согог ⊕ зай) (зай: гутлын нүүр 3 см, цүнх 2 см, доторлогоо 1 см; доторлогоонд судал, үрчлээ, хачгийг зөвшөөрнө); энд 96 × 96 торын нүдээр тооцно. Сорт: I ≥ 90 %, II ≥ 80 %, III ≥ 68 %, IV ≥ 55 %, бусад — сортгүй (үйлдвэрийн дүрмийн сургалтын утга).</p>" +
      "<p><b>Талбай ISO 11646:</b> электрон машинаар ±0.5 %-ийн нарийвчлалтай хэмжиж ft² (1 ft² = 0.0929 м²)-аар илэрхийлнэ; арьс ширний үнэ = талбай × үнэ/ft² × сортын коэффициент (энд 6 000 ₮/ft², I–сортгүй 1.0–0.25 — сургалтын).</p>",
    safety: "Гэрлийн ширээний чийдэн халж болзошгүй — гараа хамгаалж, удаан харахгүй (нүд ядрах); хүнд арьсыг хоёр хүн өргөнө; зүсэгч хутга, тэмдэглэгээний хэрэгслийг хамгаалалттай хадгална.",
    steps: ["Арьсыг гэрлийн ширээнд дэлгэж налуу гэрлийн өнцгийг (15–30°) тохируулна", "Согог олдвол арьсан дээр дарж тэмдэглэнэ", "Бүх согогийг илрүүлнэ (сүүдэрлэх өнцгийг өөрчилж шалгана)", "Талбайг ISO 11646-аар хэмжинэ", "Хэрэглээний шаардлагаар ашиглагдах талбай, сортыг тогтооно", "Бодит ангилалтай тохирч, оноо ≥ 70 авна"],
    params: [
      { k: "ang", n: "Налуу гэрлийн өнцөг (гадаргаас)", u: "°", min: 10, max: 90, step: 5, v: 25 },
      { k: "fin", n: "Арьсны төлөв", opts: [["crust", "Crust (байгалийн өнгө)"], ["dark", "Хар өнгөлгөөтэй"]], v: "crust" },
      { k: "use", n: "Эцсийн хэрэглээ", opts: Object.keys(USE).map((k) => [k, USE[k].n]), v: "upper" },
      { k: "ovl", n: "Ашиглах боломжгүй бүсийг харуулах", bool: true, v: false },
    ],
    actions: [{ k: "hint", n: "Дараагийн согогийг заах (зөвлөгөө)", icon: "search" }, { k: "area", n: "Талбай хэмжих (ISO 11646)", icon: "zap" }, { k: "grade", n: "Ангилах (сорт)", pri: true, icon: "check" }, { k: "new", n: "Шинэ арьс", icon: "shuffle" }],
    chart: { x: "Талбай алдагдсан шалтгаан", y: "Талбай, дм²", type: "line", series: [{ n: "" }] },
    cols: ["№", "Үйлдэл / согог", "Бүс", "Хэмжээ", "Талбай", "Тайлбар"],
    view: { pos: [0.6, 11.0, 10.4], target: [0.6, 0.3, 0.3] },
    reset() { seed = newSeed(); gen(); lamp(); paintTex(); paintRings(); X.plotClear(); drawBoard(); X.result(null); },
    onParam(k) { if (k === "ang") { lamp(); X.step(0); } if (k === "use" && graded) grade(); paintTex(); drawBoard(); },
    onAction(k) {
      if (k === "hint") { const d = defs.find((q) => !q.found); if (!d) { X.note("Бүх согог тэмдэглэгдсэн"); return; } hints++; found(d, 2); X.note(`Зөвлөгөө: ${DT[d.t].n} — ${ZN[zoneOf(d.u, d.v)]}`); drawBoard(); }
      else if (k === "area") { const r = rng(seed ^ 0xa11a), m2 = AREA * (1 + 0.004 * r.g()); meas = { m2 }; X.row(["—", "Талбай ISO 11646", "—", `${nf(m2, 3)} м²`, `${nf(m2 / 0.092903, 1)} ft²`, "электрон, ±0.5 %"]); X.step(3); drawBoard(); }
      else if (k === "grade") grade();
      else if (k === "new") { seed = newSeed(); gen(); X.clearRows(); X.plotClear(); paintTex(); paintRings(); drawBoard(); X.result(null); }
    },
    tick() {},
    read() { const n = defs.filter((d) => d.found).length; return [["Тэмдэглэсэн согог", `${n}`], ["Зөвлөгөө / хуурамч", `${hints} / ${falseN}`], ["Хэрэглээ", uq().n], ["Талбай (хэмжсэн)", meas ? nf(meas.m2, 2) : "—", "м²"], ["Сорт", graded ? GRN[graded.gu] : "—"]]; },
    busy: () => false,
    snap: () => ({ seed, f: defs.map((d) => d.found), falseN, hints, meas: meas ? +meas.m2.toFixed(4) : null, gr: !!graded }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; gen(); }
      graded = null; if (Array.isArray(s.f)) defs.forEach((d, i) => { const v = s.f[i] | 0; d.found = v === 1 || v === 2 ? v : 0; });
      falseN = clamp(+s.falseN | 0, 0, 999); hints = clamp(+s.hints | 0, 0, 99); meas = s.meas == null ? null : { m2: num(s.meas, 1, 10, AREA) };
      paintTex(); paintRings(); if (s.gr) grade(true); else drawBoard();
    },
    dispose() { ptr.off(); htex.dispose(); },
  };
  return I;
};

/* ======================= chem — химийн шинжилгээ: Cr(VI), чийг, тос, Cr₂O₃ ======================= */
M.chem = (X) => {
  const P = X.p, ANS = ["cr6", "moist", "fat", "cr2o3"];
  const AN = { cr6: "Cr(VI) — ISO 17075-1", moist: "Чийг — ISO 4684", fat: "Тос (дихлорметан) — ISO 4048", cr2o3: "Cr₂O₃ — ISO 5398-1" };
  // w — чийг %, f — тос % (хуурай), cr — Cr₂O₃ % (хуурай), c6 — Cr(VI) мг/кг, ac — хандын хүчиллэг (pH/г)
  const SMP = { wb: { n: "Wet-blue", w: [52, 58], f: [0.4, 1.5], cr: [3.8, 4.6], c6: [0, 0.8], ac: 0.45 }, crust: { n: "Crust (будсан, тосжуулсан)", w: [12, 16], f: [4, 9], cr: [3.4, 4.2], c6: [0, 4], ac: 0.15 }, fin: { n: "Өнгөлсөн арьс", w: [13, 17], f: [3.5, 8], cr: [3.2, 4.0], c6: [0, 5], ac: 0.12 } };
  const MDEF = { cr6: 2.0, moist: 3.0, fat: 10.0, cr2o3: 1.0 }, RL = { cr6: 1, moist: 0.5, fat: 0.3, cr2o3: 0.1 };
  const DEV = { bal: [-5.8, 0.8], oven: [-3.5, -0.4], sox: [-1.1, 0.0], tit: [1.5, 0.3], spec: [4.0, 0.3], shk: [6.3, 0.7] };
  let seed = 1, tv = { w: 14, f: 6, cr: 4, c6: 1 }, st = 0, rep = 1, R = {}, resA = { cr6: [], moist: [], fat: [], cr2o3: [] }, job = null, auto = false, curve = [], cal = null, fit = null;
  const an = () => oneOf(P.an, ANS, "cr6"), gt = gate(8);

  /* ---- 3D: жин, хатаах шүүгээ, Сокслет, титрлэлт, спектрофотометр, сэгсрэгч, самбар ---- */
  const at = (k, o, y = 0) => X.add(o, DEV[k][0], y, DEV[k][1]);
  const bal = X.device({ w: 1.4, h: 0.55, d: 1.6, screen: { w: 0.9, h: 0.3, y: 0.3, px: 320 } }); at("bal", bal.g); X.tag(bal.g.children[0], "Аналитик жин 0.1 мг");
  const pan = X.cyl(0.38, 0.38, 0.03, "#cbd5e1", { m: 0.8 }); at("bal", pan, 0.55); const shield = X.box(1.2, 1.0, 1.3, X.glass()); at("bal", shield, 0.55);
  const ovn = X.rbox(1.9, 1.7, 1.4, 0.06, "#e5e7eb", { r: 0.5 }); at("oven", ovn); X.tag(ovn, "Хатаах шүүгээ 102 ± 2 °C / муфель 600 °C");
  const glowM = new T.MeshBasicMaterial({ color: X.col("#fb923c"), transparent: true, opacity: 0.08, toneMapped: false }), glow = new T.Mesh(new T.PlaneGeometry(1.4, 1.1), glowM); at("oven", glow, 0.95); glow.position.z += 0.71;
  const door = new T.Mesh(new T.PlaneGeometry(1.5, 1.2), X.glass()); at("oven", door, 0.95); door.position.z += 0.72; door.renderOrder = 4;
  X.add(X.cyl(0.55, 0.6, 0.5, "#374151", { r: 0.5 }), DEV.sox[0], 0, DEV.sox[1]);
  const fl = X.vessel("rbf", { r: 0.42, color: "#fef3c7", level: 0.45, op: 0.6 }); at("sox", fl.g, 0.42);
  const ext = X.vessel("tube", { r: 0.2, h: 1.1, color: "#fde68a", level: 0.1, op: 0.55 }); at("sox", ext.g, 1.45);
  const cond = X.cyl(0.13, 0.13, 1.2, X.glass()); at("sox", cond, 2.6); X.tag(cond, "Сокслетын экстрактор, буцаах хөргөгч (дихлорметан)");
  X.add(X.cyl(0.05, 0.05, 4.0, "#c7ccd4", { m: 0.85 }), DEV.sox[0] - 0.8, 0, DEV.sox[1] - 0.4);
  const stir = X.hotplate(); at("tit", stir.g); stir.g.scale.setScalar(0.7);
  const fk = X.vessel("flask", { r: 0.42, color: "#f8fafc", level: 0.35, op: 0.7 }); at("tit", fk.g, 0.48);
  const bur = X.vessel("burette", { color: "#f1f5f9", level: 0.92, op: 0.35, marks: 50 }); at("tit", bur.g, 1.75); X.tag(bur.glass, "Бюретка 50 мл — Na₂S₂O₃ 0.1 моль/л");
  X.add(X.cyl(0.05, 0.05, 4.6, "#c7ccd4", { m: 0.85 }), DEV.tit[0] - 0.6, 0, DEV.tit[1] - 0.4);
  const spc = X.device({ w: 2.2, h: 0.9, d: 1.6, screen: { w: 1.2, h: 0.42, y: 0.62, px: 320 }, label: "UV-Vis 540 нм" }); at("spec", spc.g); X.tag(spc.g.children[0], "Спектрофотометр, 4 см кювет");
  const cuvM = X.mat("#f8fafc", { op: 0.85 }), cuv = X.add(new T.Mesh(new T.BoxGeometry(0.16, 0.34, 0.16), cuvM), DEV.spec[0] + 0.6, 1.07, DEV.spec[1] - 0.2);
  const shk = new T.Group(); at("shk", X.rbox(1.9, 0.4, 1.3, 0.06, "#e2e8f0", { r: 0.5 })); at("shk", shk, 0.4); shk.add(X.rbox(1.8, 0.06, 1.2, 0.03, "#94a3b8", { m: 0.3 }));
  [-0.55, 0, 0.55].forEach((x) => { const b = X.bottle({ label: "", color: "#e0f2fe", h: 0.7, r: 0.2, amber: false }); b.position.set(x, 0.06, 0); shk.add(b); }); X.tag(shk.children[0], "Сэгсрэгч — 3 ц, фосфатын буфер pH 8.0");
  const hl = X.add(new T.Mesh(new T.TorusGeometry(1.1, 0.05, 6, 40), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.9 })), 0, 0.03, 0); hl.rotation.x = Math.PI / 2;
  const bd = board(X, 3.6, 2.2, 0.2); X.add(bd.g, -0.2, 0, -2.6);

  function truth() {
    const r = rng(seed), s = SMP[P.smp] || SMP.wb, Lr = (a) => a[0] + r() * (a[1] - a[0]);
    let c6 = 0; const w = Lr(s.w), f = Lr(s.f), cr = Lr(s.cr); c6 = Lr(s.c6); if (P.age) c6 = c6 * 2.2 + (P.smp === "wb" ? 0.5 : 2.5); if (P.ao) c6 *= 0.25; tv = { w, f, cr, c6 };
  }
  const L2 = (pts) => { const n = pts.length, sx = pts.reduce((a, p) => a + p[0], 0), sy = pts.reduce((a, p) => a + p[1], 0), sxx = pts.reduce((a, p) => a + p[0] * p[0], 0), sxy = pts.reduce((a, p) => a + p[0] * p[1], 0), a = (n * sxy - sx * sy) / (n * sxx - sx * sx), b = (sy - a * sx) / n, my = sy / n;
    const ssr = pts.reduce((q, p) => q + (p[1] - a * p[0] - b) ** 2, 0), sst = pts.reduce((q, p) => q + (p[1] - my) ** 2, 0); return { a, b, r2: 1 - ssr / (sst || 1) }; };
  const dry = () => 1 - tv.w / 100;
  const STEPS = {
    moist: [
      { n: "Бюксийг хатааж, эксикаторт хөргөөд жинлэх", dev: "bal", f: (r) => { R.mb = 28 + r() * 6; return ["m(бюкс)", R.mb, "г", 4]; } },
      { n: "Дээжийг бюксэнд жинлэх — m₀", dev: "bal", f: (r) => { R.m0 = +P.m * (1 + 0.02 * r.g()); return ["m₀", R.m0, "г", 4]; } },
      { n: "102 ± 2 °C-д 5 ц хатааж жинлэх — m₁", dev: "oven", dur: 2.4, f: (r) => { R.m1 = R.m0 * (1 - tv.w / 100 * (1 - Math.exp(-5 / 1.2))) + 0.0001 * r.g(); return ["m₁ (5 ц)", R.m1, "г", 4]; } },
      { n: "Дахин 1 ц хатааж тогтмол жинг шалгах — m₂", dev: "oven", dur: 1.6, f: (r) => { R.m2 = R.m0 * (1 - tv.w / 100 * (1 - Math.exp(-6 / 1.2))) + 0.0001 * r.g(); R.d = (R.m1 - R.m2) / R.m0 * 100; return [`m₂ (6 ц), Δ = ${nf(R.d, 3)} %`, R.m2, "г", 4]; } },
      { n: "w = (m₀ − m₂)/m₀ · 100", dev: "bal", f: () => { R.res = (R.m0 - R.m2) / R.m0 * 100; return ["Чийг w", R.res, "%", 2]; } }],
    fat: [
      { n: "Экстракцийн колбыг хатааж жинлэх — m₁", dev: "bal", f: (r) => { R.m1 = 110 + r() * 10; return ["m₁ (колбо)", R.m1, "г", 4]; } },
      { n: "Нунтагласан дээжийг гильзэнд жинлэх — m₀", dev: "bal", f: (r) => { R.m0 = +P.m * (1 + 0.02 * r.g()); return ["m₀", R.m0, "г", 4]; } },
      { n: "Дихлорметанаар Сокслетоор 5 ц экстракц (≈ 30 сифон)", dev: "sox", dur: 3.0, f: () => { R.fat = R.m0 * tv.f * dry() / 100 * (1 - Math.exp(-30 / 7)); return ["Сифоны тоо", 30, "удаа", 0]; } },
      { n: "Уусгагчийг ууршуулж 102 °C-д хатааж жинлэх — m₂", dev: "oven", dur: 1.6, f: (r) => { R.m2 = R.m1 + R.fat + 0.0002 * r.g(); return ["m₂ (колбо + тос)", R.m2, "г", 4]; } },
      { n: "Тос = (m₂ − m₁)/m₀ · 100, хуурай жинд", dev: "bal", f: () => { R.res = (R.m2 - R.m1) / R.m0 * 100 / dry(); return ["Тос (хуурай жинд)", R.res, "%", 2]; } }],
    cr2o3: [
      { n: "Дээжийг жинлэх — m", dev: "bal", f: (r) => { R.m0 = +P.m * (1 + 0.02 * r.g()); return ["m", R.m0, "г", 4]; } },
      { n: "Муфельд 600 °C-д үнсжүүлэх", dev: "oven", dur: 2.0, f: () => ["Үнс", "бэлэн", "", null] },
      { n: "HClO₄ + H₂SO₄-оор исэлдүүлэх: Cr³⁺ → Cr₂O₇²⁻", dev: "tit", dur: 1.6, col: "#f59e0b", f: () => ["Уусмал", "улбар шар", "", null] },
      { n: "Хлорыг буцалгаж зайлуулах, KI нэмэх: I₂ ялгарна", dev: "tit", dur: 1.2, col: "#7c2d12", f: () => ["Уусмал", "бор (I₂)", "", null] },
      { n: "Na₂S₂O₃ 0.1 моль/л-ээр титрлэх (цардуул: хөх → ногоон)", dev: "tit", dur: 3.0, tit: true, f: (r) => { R.V = tv.cr * dry() * R.m0 / (0.1 * 2.533) + 0.05 + 0.02 * r.g(); if (R.V > 50) X.note("V > 50 мл — бюретка хүрэлцэхгүй: дээжийн жинг багасга", true); return ["V(Na₂S₂O₃)", R.V, "мл", 2]; } },
      { n: "Cr₂O₃ = (V − V₀)·c·2.533/m, хуурай жинд", dev: "bal", f: () => { R.res = (R.V - 0.05) * 0.1 * 2.533 / R.m0 / dry(); return ["Cr₂O₃ (хуурай)", R.res, "%", 2]; } }],
    cr6: [
      { n: "Дээжийг жинлэх (≈ 2 г)", dev: "bal", f: (r) => { R.m0 = +P.m * (1 + 0.02 * r.g()); return ["m", R.m0, "г", 4]; } },
      { n: "Фосфатын буфер pH 8.0 (Ar) 100 мл — 3 ц сэгсрэх", dev: "shk", dur: 2.6, f: () => ["Ханд", "100 мл", "", null] },
      { n: "0.45 мкм шүүлтүүрээр шүүх, хандын pH (7.0–8.0)", dev: "shk", dur: 0.8, f: (r) => { R.pH = 8.0 - (SMP[P.smp] || SMP.wb).ac * R.m0 + 0.05 * r.g(); if (R.pH < 7 || R.pH > 8) X.note(`Хандын pH ${nf(R.pH, 2)} — 7.0–8.0-оос гадуур: дээжийн жинг багасгаж давтана`, true); return ["Хандын pH", R.pH, "", 2]; } },
      { n: "Тохируулга: Cr(VI) 0–0.4 мг/л + DPC → A₅₄₀", dev: "spec", dur: 2.0, f: (r) => { cal = [0, 0.025, 0.05, 0.1, 0.2, 0.4].map((c) => [c, 3.0 * c + 0.004 + 0.0015 * r.g()]); fit = L2(cal); return [`a = ${nf(fit.a, 3)}, b = ${nf(fit.b, 4)}, R²`, fit.r2, "", 4]; } },
      { n: "Хоосон (DPC-гүй) ханд — өнгөний залруулга A₀", dev: "spec", dur: 1.0, f: (r) => { R.A0 = (P.smp === "wb" ? 0.006 : 0.03) + 0.004 * r(); return ["A₀", R.A0, "", 4]; } },
      { n: "DPC нэмж 15 мин → A₅₄₀, Cr(VI) тооцох", dev: "spec", dur: 1.4, f: (r) => { if (!fit) fit = { a: 3.0, b: 0.004, r2: 1 }; if (R.A0 == null) R.A0 = 0.006; const C = tv.c6 * R.m0 / 100; R.A = 3.0 * C + 0.004 + R.A0 + 0.0015 * r.g(); R.C = Math.max(0, (R.A - R.A0 - fit.b) / fit.a); R.res = R.C * 100 / R.m0; return [`A = ${nf(R.A, 4)}, C = ${nf(R.C, 4)} мг/л → Cr(VI)`, R.res, "мг/кг", 2]; } }],
  };
  const steps = () => STEPS[an()];
  function setChart() {
    X.plotClear(); const a = an();
    if (a === "moist") X.chartCfg({ x: "Хатаах хугацаа, ц", y: "Үлдэгдэл жин, % (m/m₀)", type: "both", xr: [0, 6], yr: undefined, series: [{ n: "Загвар", c: "#94a3b8" }, { n: "Хэмжсэн", c: "#e11d48" }], lines: [] });
    else if (a === "fat") X.chartCfg({ x: "Сифоны тоо", y: "Ялгарсан тос, %", type: "line", xr: [0, 30], yr: [0, 100], series: [{ n: "Экстракцийн бүрэн байдал", c: "#f59e0b" }, { n: "", c: "#e11d48" }], lines: [] });
    else if (a === "cr2o3") X.chartCfg({ x: "V(Na₂S₂O₃), мл", y: "I₂ үлдэгдэл, %", type: "line", xr: undefined, yr: [0, 100], series: [{ n: "Титрлэлт", c: "#7c2d12" }, { n: "", c: "#e11d48" }], lines: [] });
    else X.chartCfg({ x: "Cr(VI), мг/л", y: "A₅₄₀ (4 см)", type: "both", xr: [0, 0.42], yr: undefined, series: [{ n: "Тохируулга", c: "#7c3aed" }, { n: "Дээж", c: "#e11d48" }], lines: [] });
    plotNow();
  }
  function plotNow() {
    const a = an(), c0 = [];
    if (a === "moist") { for (let h = 0; h <= 6; h += 0.25) c0.push([h, +(100 * (1 - tv.w / 100 * (1 - Math.exp(-h / 1.2)))).toFixed(2)]); X.plotSet(0, c0); const m = [[0, 100]]; if (R.m1) m.push([5, +(R.m1 / R.m0 * 100).toFixed(2)]); if (R.m2) m.push([6, +(R.m2 / R.m0 * 100).toFixed(2)]); X.plotSet(1, st > 1 ? m : []); }
    else if (a === "fat") { if (st > 2) { for (let n = 0; n <= 30; n++) c0.push([n, +(100 * (1 - Math.exp(-n / 7))).toFixed(2)]); } X.plotSet(0, c0); }
    else if (a === "cr2o3") { if (R.V) { for (let v = 0; v <= R.V * 1.2; v += R.V / 40) c0.push([+v.toFixed(2), +(v < R.V ? 100 * (1 - v / R.V) : 0).toFixed(2)]); } X.plotSet(0, c0); }
    else { X.plotSet(0, cal ? cal.map((p) => [p[0], +p[1].toFixed(4)]) : []); X.plotSet(1, R.C != null && R.A != null ? [[+R.C.toFixed(4), +(R.A - R.A0).toFixed(4)]] : []); }
  }
  function drawBoard() {
    const L0 = steps();
    bd.scr.set((c, W, H) => {
      txt(c, `${AN[an()]} · ${(SMP[P.smp] || SMP.wb).n} · давталт ${rep}`, 20, 30, { f: F(24, 800), c: "#f8fafc", mw: W - 40 });
      L0.forEach((s, i) => { const y = 72 + i * 44, cur = i === st, dn = i < st; c.fillStyle = cur ? "rgba(245,158,11,.18)" : "transparent"; c.fillRect(12, y - 20, W - 24, 40);
        txt(c, `${dn ? "✓" : cur ? "▶" : "·"} ${i + 1}. ${s.n}`, 22, y, { f: F(21, cur ? 800 : 600), c: dn ? "#4ade80" : cur ? "#fbbf24" : "#94a3b8", mw: W - 44 }); });
      const rs = resA[an()]; if (rs.length) txt(c, `Үр дүн: ${rs.map((q) => nf(q.v, 2)).join(" · ")} ${an() === "cr6" ? "мг/кг" : "%"}`, 22, H - 26, { f: F(24, 800), c: "#7dd3fc", mw: W - 44 });
    });
  }
  function finishRep() {
    const a = an(), v = R.res; resA[a].push({ rep, v }); if (resA[a].length > 6) resA[a].shift(); const rs = resA[a].map((q) => q.v), m = mean(rs);
    const req = a === "cr6" ? `REACH XVII, 47-р зүйл: арьстай харьцах эдлэлд Cr(VI) &lt; 3 мг/кг; ${v < 3 ? "илрүүлэх хязгаараас (LOQ 3 мг/кг) бага — <b>тэнцсэн</b>" : "<b>хэтэрсэн</b> — тосжуулагчийн исэлдэлт, pH, гэрэл/дулааны хөгшрөлтөөс Cr(III) → Cr(VI)"}`
      : a === "moist" ? `crust, өнгөлсөн арьсны чийг ихэвчлэн 10–18 % (сургалтын); wet-blue 50–60 %` : a === "fat" ? `гутлын нүүрний арьсанд тос 3–8 % (сургалтын); их тос — өнгөлгөөний наалдац муудна` : `хромын идээлгэтэй арьсанд Cr₂O₃ ≥ 2.5 % (хуурай, сургалтын) — ${v >= 2.5 ? "тэнцсэн" : "дутуу идээлсэн"}`;
    let h = `<b>${AN[a]}, давталт ${rep}:</b> ${a === "cr6" ? (v < 3 ? `< 3 мг/кг (хэмжсэн ${nf(v, 2)})` : nf(v, 2) + " мг/кг") : nf(v, 2) + " %"}. ${req}.`;
    if (rs.length >= 2) { const d = Math.abs(rs[rs.length - 1] - rs[rs.length - 2]), lim = a === "cr6" ? Math.max(RL.cr6, 0.2 * m) : RL[a]; h += ` Параллелийн дундаж ${nf(m, 2)}, зөрүү ${nf(d, 2)} ${d <= lim ? "≤" : ">"} давтагдах чанарын хязгаар ${nf(lim, 2)} → ${d <= lim ? "<b>хүлээн авна</b>" : "<b>дахин шинжил</b>"}.`; X.step(4); if (d <= lim) X.step(5); }
    else h += " Хоёр дахь параллель дээжээр давтана.";
    X.result(h); X.step(3);
  }
  function doStep() {
    const L0 = steps(), s = L0[st]; if (!s || job) return false;
    job = { t: 0, dur: s.dur || 0.9, s }; X.look([DEV[s.dev][0], 1.0, DEV[s.dev][1]]); hl.position.set(DEV[s.dev][0], 0.03, DEV[s.dev][1]);
    if (s.col) fk.setColor(s.col, 0.85); if (st === 0) X.step(0); return true;
  }
  function endStep() {
    const s = job.s, ai = ANS.indexOf(an()), r = rng((seed ^ (rep * 7919 + st * 131 + ai * 104729)) >>> 0), out = s.f(r); job = null;
    if (out) X.row([AN[an()].split(" —")[0], rep, st + 1, out[0], typeof out[1] === "number" ? +out[1].toFixed(out[3] ?? 4) : out[1], out[2]]);
    if (s.dev === "bal" && R.m0) bal.scr.set([nf(s.n.includes("колбо") || s.n.includes("Бюкс") ? (R.mb || R.m1 || R.m0) : R.m0, 4) + " г"]);
    if (s.dev === "spec") spc.scr.set([`A = ${nf(R.A ?? R.A0 ?? (cal ? cal[cal.length - 1][1] : 0), 4)}`, "540 нм"]);
    st++; if (st >= steps().length) { finishRep(); auto = false; } else if (st >= 2) X.step(1); if (st >= 3) X.step(2);
    plotNow(); drawBoard();
  }
  function resetProc() { st = 0; rep = 1; R = {}; job = null; auto = false; cal = null; fit = null; fk.setColor("#f8fafc", 0.7); bur.setLevel(0.92); ext.setLevel(0.1); cuvM.color.copy(X.col("#f8fafc")); setChart(); drawBoard(); }

  const I = {
    title: "Арьс ширний химийн шинжилгээ: Cr(VI) ISO 17075-1, чийг ISO 4684, тос ISO 4048, Cr₂O₃ ISO 5398-1",
    goal: "Wet-blue, crust, өнгөлсөн арьсны дээжинд <b>зургаан валент хром Cr(VI)</b>-ийг дифенилкарбазидын (DPC) фотометрийн аргаар (ISO 17075-1, тохируулгын муруй, өнгөний залруулга), <b>чийг</b>-ийг тогтмол жин хүртэл хатааж (ISO 4684), <b>тос</b>-ыг дихлорметанаар Сокслетоор (ISO 4048), <b>хромын исэл Cr₂O₃</b>-ыг исэлдүүлж иодометрээр (ISO 5398-1) тодорхойлох; хуурай жинд шилжүүлж, параллелийн давтагдах чанарыг шалгаж, REACH-ийн Cr(VI) хязгаар ба чанарын шаардлагатай тулгах.",
    kit: ["Аналитик жин (0.1 мг), бюкс, эксикатор", "Хатаах шүүгээ 102 °C, муфель 600 °C", "Сокслетын төхөөрөмж, дихлорметан", "HClO₄, H₂SO₄, KI, Na₂S₂O₃ 0.1 моль/л, цардуул, 50 мл бюретка", "K₂HPO₄ буфер pH 8.0, аргон, 1,5-дифенилкарбазид, K₂Cr₂O₇ стандарт", "Спектрофотометр 540 нм, 4 см кювет, 0.45 мкм шүүлтүүр, сэгсрэгч"],
    theory: "<p><b>Cr(VI), ISO 17075-1:</b> 2 г дээжийг 100 мл фосфатын буфер (pH 8.0, Ar-оор агааргүйжүүлсэн)-ээр 3 ц ханд гаргаж, шүүнэ; Cr(VI) хүчиллэг орчинд 1,5-дифенилкарбазидтай улаан ягаан комплекс (λ = 540 нм) үүсгэнэ. A = a·C + b; C = (A − A<sub>0</sub> − b)/a, A<sub>0</sub> — DPC-гүй хандын (будгийн) шингээлт; Cr(VI) = C·V/m (мг/кг). LOQ = 3 мг/кг; хандын pH 7.0–8.0 байх ёстой. Хөгшрүүлэлт (ISO 10195, 80 °C, 24 ц) ба ханаагүй тосжуулагч Cr(III)-ыг исэлдүүлэх эрсдэлтэй; ургамлын идээ, антиоксидант бууруулна.</p>" +
      "<p><b>Чийг ISO 4684:</b> w = (m<sub>0</sub> − m<sub>2</sub>)/m<sub>0</sub>·100, 102 ± 2 °C-д тогтмол жин (Δ ≤ 0.1 %). <b>Тос ISO 4048:</b> тос = (m<sub>2</sub> − m<sub>1</sub>)/m<sub>0</sub>·100, хуурай жинд: ÷(1 − w/100).</p>" +
      "<p><b>Cr₂O₃ ISO 5398-1:</b> 2Cr³⁺ → Cr₂O₇²⁻ (HClO₄), Cr₂O₇²⁻ + 6I⁻ + 14H⁺ → 2Cr³⁺ + 3I₂ + 7H₂O, I₂ + 2S₂O₃²⁻ → 2I⁻ + S₄O₆²⁻; нэг моль Cr₂O₃ ≡ 6 моль S₂O₃²⁻ → Cr₂O₃ (%) = (V − V<sub>0</sub>)·c·2.533/m (152/6 = 25.33 г/экв). Давтагдах чанарын хязгаар, шаардлагын тоо — сургалтын утга.</p>",
    safety: "Cr(VI) хорт хавдар үүсгэгч — бээлий, татах шүүгээнд ажиллана; хлорт хүчил (HClO₄) исэлдүүлэгч, органик бодистой тэсрэх аюултай — зөвхөн тусгай шүүгээнд, халуун үед органик бодис бүү нэм; дихлорметаныг агааржуулалттай, галаас хол; муфель, хатаах шүүгээнээс халуун савыг хямсаагаар авна; хаягдлыг ангилж хадгална.",
    steps: ["Шинжилгээ, дээжийг сонгож эхний алхмыг (жинлэх) хийнэ", "Бэлтгэл (хатаах, ханд гаргах, экстракц, үнсжүүлэх)-ийг гүйцэтгэнэ", "Хэмжилт (жин, титр, шингээлт)-ийг хийнэ", "Үр дүнг тооцож шаардлагатай тулгана", "Параллель дээжээр давтана", "Давтагдах чанар хангагдсан үр дүнг хүлээн авна"],
    params: [
      { k: "an", n: "Шинжилгээ", opts: ANS.map((k) => [k, AN[k]]), v: "cr6" },
      { k: "smp", n: "Дээж", opts: Object.keys(SMP).map((k) => [k, SMP[k].n]), v: "crust" },
      { k: "age", n: "Хөгшрүүлэлт ISO 10195 (80 °C, 24 ц)", bool: true, v: false },
      { k: "ao", n: "Антиоксидант / ургамлын идээ", bool: true, v: false },
      { k: "m", n: "Дээжийн жин", u: "г", min: 0.5, max: 12, step: 0.1, v: 2.0 },
    ],
    actions: [{ k: "next", n: "Дараагийн алхам", pri: true, icon: "play" }, { k: "auto", n: "Бүх алхмыг гүйцэтгэх", icon: "zap" }, { k: "rep", n: "Параллель дээж", icon: "plus" }, { k: "new", n: "Шинэ дээж", icon: "shuffle" }],
    chart: { x: "Cr(VI), мг/л", y: "A₅₄₀ (4 см)", type: "both", series: [{ n: "Тохируулга" }, { n: "Дээж" }] },
    cols: ["Шинжилгээ", "Давталт", "Алхам", "Хэмжигдэхүүн", "Утга", "Нэгж"],
    view: { pos: [0.3, 8.4, 13.4], target: [0.3, 1.0, 0] },
    reset() { seed = newSeed(); truth(); resA = { cr6: [], moist: [], fat: [], cr2o3: [] }; resetProc(); X.result(null); },
    onParam(k) {
      if (k === "an") { X.setParam("m", MDEF[an()]); resetProc(); X.look([DEV[steps()[0].dev][0], 1.0, DEV[steps()[0].dev][1]]); return; }
      if (k === "smp" || k === "age" || k === "ao") { truth(); resA = { cr6: [], moist: [], fat: [], cr2o3: [] }; resetProc(); X.result(null); return; }
    },
    onAction(k) {
      if (k === "next") { if (st >= steps().length) { X.note("Давталт дууссан — «Параллель дээж» эсвэл «Шинэ дээж»"); return; } doStep(); }
      else if (k === "auto") { if (st >= steps().length) { X.note("Давталт дууссан"); return; } auto = true; doStep(); }
      else if (k === "rep") { if (st < steps().length) { X.note("Эхлээд энэ давталтыг дуусгана", true); return; } if (rep >= 4) { X.note("4 давталтаас илүүгүй"); return; } rep++; st = 0; R = {}; cal = null; fit = null; fk.setColor("#f8fafc", 0.7); bur.setLevel(0.92); plotNow(); drawBoard(); }
      else if (k === "new") { seed = newSeed(); truth(); resA = { cr6: [], moist: [], fat: [], cr2o3: [] }; X.clearRows(); resetProc(); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const J = job;
      glowM.opacity = J && J.s.dev === "oven" ? 0.45 + 0.15 * Math.sin(J.t * 8) : 0.08; shk.position.x = DEV.shk[0] + (J && J.s.dev === "shk" ? 0.12 * Math.sin(J.t * 18) : 0);
      if (!J) return; J.t += dt; const f = clamp(J.t / J.dur, 0, 1);
      if (J.s.dev === "sox") ext.setLevel(0.1 + 0.8 * ((J.t * 1.4) % 1));
      if (J.s.tit) { const Vt = tv.cr * dry() * (R.m0 || 1) / 0.2533; bur.setLevel(0.92 - clamp(Vt / 50, 0, 0.9) * f); fk.setColor(f < 0.7 ? "#7c2d12" : f < 0.85 ? "#1e3a8a" : "#86efac", 0.85); }
      if (J.s.dev === "spec") cuvM.color.copy(X.col(lab2hex(lerp(95, 70, f * clamp(tv.c6 / 8, 0.1, 1)), 40 * f * clamp(tv.c6 / 8, 0.1, 1), -20 * f * clamp(tv.c6 / 8, 0.1, 1))));
      if (J.t >= J.dur) { endStep(); if (auto && st < steps().length) doStep(); }
    },
    read() { const rs = resA[an()]; return [["Шинжилгээ", AN[an()]], ["Алхам", `${Math.min(st + 1, steps().length)}/${steps().length}`], ["Давталт", String(rep)], ["Сүүлийн үр дүн", rs.length ? nf(rs[rs.length - 1].v, 2) : "—", an() === "cr6" ? "мг/кг" : "%"]]; },
    busy: () => !!job || auto,
    snap: () => ({ seed, st, rep, R: Object.fromEntries(Object.entries(R).filter(([, v]) => Number.isFinite(v)).map(([k, v]) => [k, +v.toFixed(6)])), res: resA, cal: cal ? cal.map((p) => [+p[0].toFixed(4), +p[1].toFixed(5)]) : null }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; truth(); } job = null; auto = false;
      st = clamp(+s.st | 0, 0, steps().length); rep = clamp(+s.rep | 0, 1, 4); R = {};
      if (s.R && typeof s.R === "object") for (const k of ["mb", "m0", "m1", "m2", "d", "fat", "V", "pH", "A0", "A", "C", "res"]) if (Object.hasOwn(s.R, k)) R[k] = num(s.R[k], -1e3, 1e4, 0);
      if (s.res && typeof s.res === "object") for (const a of ANS) resA[a] = Array.isArray(s.res[a]) ? s.res[a].slice(-6).filter((q) => q && typeof q === "object").map((q) => ({ rep: clamp(+q.rep | 0, 1, 4), v: num(q.v, -100, 1e4, 0) })) : [];
      cal = Array.isArray(s.cal) ? s.cal.slice(0, 8).filter((p) => Array.isArray(p)).map((p) => [num(p[0], 0, 1, 0), num(p[1], -1, 5, 0)]) : null; fit = cal && cal.length >= 2 ? L2(cal) : null;
      plotNow(); drawBoard();
    },
    dispose() {},
  };
  return I;
};

/* ======================= prod — эсгүүрийг арьсан дээр байрлуулах (nesting), гарц ======================= */
M.prod = (X) => {
  const P = X.p, S = 3.2, CX = -2.0, CZ = 0.1, low = isLow(), TW = low ? 512 : 768, GS = 10;
  const rr2 = (w, h, r = 18) => { const o = []; for (let q = 0; q < 4; q++) { const cx = q === 0 || q === 3 ? w - r : r, cy = q < 2 ? h - r : r, a0 = q * Math.PI / 2; for (let k = 0; k <= 3; k++) { const a = a0 + k / 3 * Math.PI / 2; o.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } } return o; };
  // [нэр, полигон (мм, гутлын хэмжээ 40), тоо, зөвшөөрөх бүс, суналтын чиглэл (нуруунд ∥ ±15°), өнгө]
  const PARTS = {
    shoe: [["Хошуу (vamp)", [[0, 10], [60, 0], [170, 5], [235, 25], [262, 70], [235, 115], [170, 135], [60, 140], [0, 130], [25, 70]], 2, [0, 1], true, "#2563eb"],
      ["Тал (quarter)", [[0, 0], [190, 0], [200, 40], [150, 85], [40, 95], [0, 60]], 4, [0, 1, 2], false, "#16a34a"],
      ["Хэл (tongue)", [[0, 15], [150, 0], [165, 30], [150, 60], [0, 45]], 2, [0, 1, 2, 3], true, "#f59e0b"],
      ["Өсгийн тууз", [[0, 0], [110, 0], [120, 45], [0, 50]], 2, [0, 1, 2, 3], false, "#a855f7"]],
    bag: [["Нүүр хавтан", rr2(280, 220), 1, [0, 1], false, "#2563eb"], ["Хаалт (flap)", rr2(280, 170), 1, [0, 1], true, "#0ea5e9"], ["Ар хавтан", rr2(280, 220), 1, [0, 1, 2, 3], false, "#16a34a"],
      ["Хажуу тууз", rr2(700, 70, 10), 1, [0, 1, 2, 3], true, "#f59e0b"], ["Бариул", rr2(380, 30, 8), 2, [0, 1], true, "#a855f7"]] };
  let seed = 1, w = 0, AREA = 4.2, um = 1.4, cs = 0, nu = 0, grid = null, zon = null, cand = null, defs = [], placed = [], queue = [], setN = 0, setsOK = 0, curSet = null, prev = [], cur = [], press = null, cutQ = [], viol = 0, acc = 0, autoOn = false, partA = 0, insN = 0, startQ = new Int32Array(8);
  const rcache = new Map(), parts = () => PARTS[P.prod] || PARTS.shoe, kS = () => P.prod === "shoe" ? 1 + 0.025 * (+P.sz - 40) : 1, gt = gate(6);
  const polyA = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; a += x1 * y2 - x2 * y1; } return Math.abs(a) / 2; };
  const inPoly = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const edgeD = (p, x, y) => { let m = 1e9; for (let i = 0; i < p.length; i++) { const [ax, ay] = p[i], [bx, by] = p[(i + 1) % p.length], dx = bx - ax, dy = by - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); m = Math.min(m, Math.hypot(x - ax - t * dx, y - ay - t * dy)); } return m; };
  const ANG = (dir) => { const m = P.rot; if (m === "free") return Array.from({ length: 24 }, (_, i) => i * 15); const b = dir ? [0, 180] : [0, 180, 90, 270]; if (m === "fix") return b; const o = b.slice(); for (const d of [5, 10, 15]) for (const a of b) o.push(a + d, a - d); return o; };

  /* ---- 3D: эсгэх ширээ (поли блок), арьс (канвас), явуулын толгойтой пресс, хутганы контур, самбар ---- */
  X.add(X.rbox(2 * S + 0.5, 0.5, 2 * S + 0.4, 0.05, "#f1f5f9", { r: 0.6 }), CX, 0, CZ);
  const [hcv, hcx] = canvas(TW, TW), htex = ctex(hcv);
  const hm = new T.Mesh(new T.PlaneGeometry(2 * S, 2 * S), new T.MeshStandardMaterial({ map: htex, transparent: true, alphaTest: 0.5, roughness: 0.7 })); hm.rotation.x = -Math.PI / 2; X.add(hm, CX, 0.52, CZ); X.tag(hm, "Арьс — бүс, согог, байрлуулсан эсгүүр");
  [-1, 1].forEach((sz) => { X.add(X.box(2 * S + 1.0, 0.22, 0.25, "#475569", { m: 0.5 }), CX, 2.0, CZ + sz * (S + 0.45)); [-1, 1].forEach((sx) => X.add(X.box(0.25, 2.0, 0.25, "#64748b", { m: 0.4 }), CX + sx * (S + 0.4), 0, CZ + sz * (S + 0.45))); });
  const bridge = X.add(X.box(0.5, 0.35, 2 * S + 1.1, "#1f6f8b", { m: 0.4, r: 0.4 }), CX + S, 2.05, CZ); X.tag(bridge, "Явуулын толгойтой гидравлик эсгэх пресс (travelling head)");
  const head = X.add(X.rbox(0.8, 0.55, 0.8, 0.05, "#0f3d4e", { m: 0.5 }), CX + S, 1.4, CZ);
  const die = pline(X, 32, "#f43f5e", { loop: true });
  const bd = board(X, 3.0, 2.2, 0.2); X.add(bd.g, 5.4, 0, -1.2); bd.g.rotation.y = -0.3;
  const px = (u) => (u + 1) / 2 * TW;

  function gen() {
    const r = rng(seed); w = seed % 7; AREA = +P.area; defs = [];
    const pt = (f) => { for (let k = 0; k < 400; k++) { const u = r() * 2 - 1, v = r() * 2 - 1; if (Math.hypot(u, v) < hideR(Math.atan2(v, u), w) * 0.9 && f(u, v)) return [u, v]; } return [0, 0.3]; };
    if (r() < 0.8) { const [u, v] = pt((u, v) => u < 0 && Math.abs(v) > 0.15 && Math.abs(v) < 0.4); defs.push({ t: "brand", u, v, r: 0.07 }); }
    for (let k = 0, n = 1 + ((r() * 3) | 0); k < n; k++) { const [u, v] = pt(() => true); defs.push({ t: "hole", u, v, r: 0.014 }); }
    for (let k = 0, n = 1 + ((r() * 2) | 0); k < n; k++) { const [u, v] = pt(() => true), a = r() * Math.PI, L0 = 0.1 + r() * 0.15; defs.push({ t: "wire", u, v, r: 0.012, a, L: L0 }); }
    if (r() < 0.6) { const [u, v] = pt((u, v) => Math.abs(v) < 0.15 && u > -0.5 && u < 0.3); defs.push({ t: "grub", u, v, r: 0.08 }); }
    if (r() < 0.7) { const [u, v] = pt((u, v) => Math.abs(v) > 0.5); defs.push({ t: "tick", u, v, r: 0.06 }); }
  }
  const dD = (d, u, v) => { if (d.t !== "wire") return Math.hypot(u - d.u, v - d.v) - d.r; const ax = d.u - Math.cos(d.a) * d.L / 2, ay = d.v - Math.sin(d.a) * d.L / 2, dx = Math.cos(d.a) * d.L, dy = Math.sin(d.a) * d.L, t = clamp(((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(u - ax - t * dx, v - ay - t * dy) - d.r; };
  function buildGrid() {
    um = Math.sqrt(AREA / hideArea()); cs = GS / 1000 / um; nu = Math.min(400, Math.ceil(2 / cs)); grid = new Uint8Array(nu * nu); zon = new Uint8Array(nu * nu); rcache.clear();
    const trim = 0.015 / um, mg = 0.01 / um, c = [];
    for (let j = 0; j < nu; j++) for (let i = 0; i < nu; i++) {
      const u = -1 + (i + 0.5) * cs, v = -1 + (j + 0.5) * cs, r0 = Math.hypot(u, v), R0 = hideR(Math.atan2(v, u), w), k = j * nu + i; if (r0 > R0) continue;
      zon[k] = zoneOf(u, v); grid[k] = r0 > R0 - trim ? 4 : 1; if (grid[k] === 1) for (const d of defs) if (dD(d, u, v) <= mg) { grid[k] = 2; break; }
      if (grid[k] === 1 && !(i % 2) && !(j % 2)) c.push(k);
    }
    const key = { bl: (k) => (k % nu) * nu + ((k / nu) | 0), zone: (k) => { const u = -1 + (k % nu + 0.5) * cs, v = -1 + (((k / nu) | 0) + 0.5) * cs; return (u + 0.35) ** 2 + 1.6 * v * v; } };
    cand = { bl: Int32Array.from(c.slice().sort((a, b) => key.bl(a) - key.bl(b))), zone: Int32Array.from(c.slice().sort((a, b) => key.zone(a) - key.zone(b))) };
    insN = 0; for (let k = 0; k < grid.length; k++) if (grid[k]) insN++; partA = 0; startQ = new Int32Array(8);
  }
  function raster(pi, ang) {
    const key = `${P.prod}|${pi}|${ang}|${P.gap}|${P.sz}|${nu}`; if (rcache.has(key)) return rcache.get(key);
    const pt = parts()[pi], k = kS(), p0 = pt[1].map(([x, y]) => [x * k, y * k]), A = polyA(p0); let cx = 0, cy = 0; p0.forEach(([x, y]) => { cx += x; cy += y; }); cx /= p0.length; cy /= p0.length;
    const ca = Math.cos(ang * D2R), sa = Math.sin(ang * D2R), poly = p0.map(([x, y]) => [(x - cx) * ca - (y - cy) * sa, (x - cx) * sa + (y - cy) * ca]), g = +P.gap;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; poly.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    const cl = [], cmm = GS * cs * um * 1000 / GS; // торын нүдний хэмжээ (мм)
    for (let dj = Math.floor((y0 - g) / cmm); dj <= Math.ceil((y1 + g) / cmm); dj++) for (let di = Math.floor((x0 - g) / cmm); di <= Math.ceil((x1 + g) / cmm); di++) { const x = di * cmm, y = dj * cmm; if (inPoly(poly, x, y) || edgeD(poly, x, y) <= g + cmm * 0.35) cl.push(di, dj); }
    // захын нүдийг эхэлж шалгана (давхцал ихэвчлэн захад) — эрт татгалзана
    const ord = []; for (let q = 0; q < cl.length; q += 2) ord.push([cl[q], cl[q + 1], cl[q] * cl[q] + cl[q + 1] * cl[q + 1]]); ord.sort((p, q) => q[2] - p[2]);
    const c = new Int16Array(ord.length * 2); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; ord.forEach(([di, dj], q) => { c[q * 2] = di; c[q * 2 + 1] = dj; a0 = Math.min(a0, di); a1 = Math.max(a1, di); b0 = Math.min(b0, dj); b1 = Math.max(b1, dj); });
    const out = { c, A, poly, a0, a1, b0, b1 }; rcache.set(key, out); return out;
  }
  function fits(r, k0, mask) { const i0 = k0 % nu, j0 = (k0 / nu) | 0, c = r.c; if (i0 + r.a0 < 0 || j0 + r.b0 < 0 || i0 + r.a1 >= nu || j0 + r.b1 >= nu) return false;
    for (let q = 0; q < c.length; q += 2) { const k = (j0 + c[q + 1]) * nu + i0 + c[q]; if (grid[k] !== 1 || !(mask & (1 << zon[k]))) return false; } return true; }
  // торын нүд зөвхөн дүүрдэг (1 → 3) тул нэг хэсэгт тохирохгүй байсан нэр дэвшигч дахин тохирохгүй: эхлэх индексийг хадгална
  function placeOne(pi) {
    const pt = parts()[pi], mask = pt[3].reduce((m, z) => m | (1 << z), 0), angs = ANG(pt[4]), C = cand[P.strat === "zone" ? "zone" : "bl"];
    for (let q = startQ[pi] || 0; q < C.length; q++) { const k0 = C[q]; if (grid[k0] !== 1) continue; for (const a of angs) { const r = raster(pi, a); if (!fits(r, k0, mask)) continue; startQ[pi] = q;
      const i0 = k0 % nu, j0 = (k0 / nu) | 0; for (let s = 0; s < r.c.length; s += 2) grid[(j0 + r.c[s + 1]) * nu + i0 + r.c[s]] = 3;
      const dev = Math.min(Math.abs(((a % 180) + 180) % 180), 180 - Math.abs(((a % 180) + 180) % 180)), bad = pt[4] && dev > 15; if (bad) viol++;
      const rec = { pi, k: k0, a, set: setN, cut: false, bad }; placed.push(rec); partA += r.A; drawPart(rec); return rec; } }
    startQ[pi] = C.length; return null;
  }
  const worldOf = (rec) => { const u = -1 + (rec.k % nu + 0.5) * cs, v = -1 + (((rec.k / nu) | 0) + 0.5) * cs; return [CX + u * S, CZ + v * S, u, v]; };
  function polyNorm(rec) { const r = raster(rec.pi, rec.a), [, , u, v] = worldOf(rec); return r.poly.map(([x, y]) => [u + x / 1000 / um, v + y / 1000 / um]); }
  function drawPart(rec) {
    const pts = polyNorm(rec), col = parts()[rec.pi][5], c = hcx; c.beginPath(); pts.forEach(([u, v], i) => (i ? c.lineTo(px(u), px(v)) : c.moveTo(px(u), px(v)))); c.closePath();
    c.globalAlpha = rec.cut ? 0.85 : 0.45; c.fillStyle = rec.cut ? "#1f2937" : col; c.fill(); c.globalAlpha = 1; c.lineWidth = rec.bad ? 4 : 2; c.strokeStyle = rec.bad ? "#dc2626" : rec.cut ? "#e5e7eb" : col; c.stroke(); htex.needsUpdate = true;
  }
  function paintHide0() {
    const base = hex3("#a8743f"), nzz = noise2(seed ^ 0x3c3c);
    paintHide(hcx, TW, TW, w, (u, v, d, k) => { let c = base, f = 1 + 0.06 * nzz(u * 3, v * 3) + ((((k * 2654435761) >>> 0) / 4294967296) - 0.5) * 0.05; if (P.zones) { const z = hex3(ZC[zoneOf(u, v)]); c = [base[0] * 0.55 + z[0] * 0.45, base[1] * 0.55 + z[1] * 0.45, base[2] * 0.55 + z[2] * 0.45]; } d[k] = c[0] * f; d[k + 1] = c[1] * f; d[k + 2] = c[2] * f; });
    const c = hcx, sc = TW / 2;
    for (const d of defs) { c.save(); c.strokeStyle = "#3b2414"; c.fillStyle = "#2a170d"; c.lineWidth = 3;
      if (d.t === "hole") { c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(px(d.u), px(d.v), d.r * sc, 0, TAU); c.fill(); }
      else if (d.t === "wire") { c.beginPath(); c.moveTo(px(d.u - Math.cos(d.a) * d.L / 2), px(d.v - Math.sin(d.a) * d.L / 2)); c.lineTo(px(d.u + Math.cos(d.a) * d.L / 2), px(d.v + Math.sin(d.a) * d.L / 2)); c.stroke(); }
      else { c.setLineDash([6, 5]); c.beginPath(); c.arc(px(d.u), px(d.v), d.r * sc, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 0.5; c.fill(); }
      c.restore(); }
    placed.forEach(drawPart); htex.needsUpdate = true;
  }
  const hideM2 = () => insN * (cs * um) ** 2;
  const setArea = () => parts().reduce((a, p, i) => a + raster(i, 0).A * p[2], 0) / 1e6;
  function stats() { const H = hideM2(), A = setsOK * setArea(), all = partA / 1e6, ft = H / 0.092903; return { H, A, all, y: A / H * 100, yAll: all / H * 100, ft, per: setsOK ? ft / setsOK : NaN }; }
  function enqueueSet() { const L0 = []; parts().forEach((p, i) => { for (let q = 0; q < p[2]; q++) L0.push(i); }); const pa = parts();
    L0.sort((a, b) => P.strat === "zone" ? pa[a][3].length - pa[b][3].length || raster(b, 0).A - raster(a, 0).A : raster(b, 0).A - raster(a, 0).A); setN++; curSet = { n: setN, need: L0.length, got: 0, fail: 0 }; queue.push(...L0.map((pi) => ({ pi, set: setN }))); }
  function closeSet(ok) {
    const s = stats(); if (ok) { setsOK++; const s2 = stats(); cur.push([setsOK, +s2.y.toFixed(2)]); X.plotSet(0, cur); X.row([setsOK, curSet.need, +nf(setArea() * 100, 1), +nf(s2.y, 1), viol, P.prod === "shoe" ? `EU ${P.sz}, ${nf(s2.per, 2)} ft²/хос` : `${nf(s2.per, 2)} ft²/цүнх`]); if (setsOK >= 1) X.step(1); }
    else { X.row([`${curSet.n} (бүрэн бус)`, curSet.got, "—", +nf(s.y, 1), viol, "хэсэг багтсангүй"]); }
    curSet = null;
  }
  function finishAuto() {
    autoOn = false; queue = []; const s = stats(); X.step(2); if (P.strat === "zone") X.step(3);
    X.result(`<b>${setsOK} ${P.prod === "shoe" ? "хос гутал" : "цүнх"}</b> — арьс ${nf(s.H, 2)} м² (${nf(s.ft, 1)} ft²), иж бүрдлийн гарц <b>${nf(s.y, 1)} %</b> (бүх хэсэг ${nf(s.yAll, 1)} %), зарцуулалт ${nf(s.per, 2)} ft²/${P.prod === "shoe" ? "хос" : "ш"}. ` +
      `Хаягдал ${nf(100 - s.yAll, 1)} %: ирмэг 15 мм, согогоос 10 мм, бүсийн шаардлага (хошуу, нүүр хавтан — сээр/мөр), эсгүүрийн зай ${P.gap} мм. Суналтын чиглэлийн зөрчил: <b>${viol}</b>${viol ? " — эдлэл суналт, хэлбэрээ алдана" : ""}. ${prev.length ? `Өмнөх оролдлого: ${prev[prev.length - 1][1]} %.` : ""} Арга: ${P.strat === "zone" ? "бүсийн шаардлага хатуу хэсгийг сээрээс эхлэн" : "том хэсгийг эхэнд, сүүлнээс толгой руу (BL)"}, эргүүлэлт ${P.rot === "fix" ? "0/180°" : P.rot === "tol" ? "±15°" : "чөлөөт"}.`);
    if (viol === 0 && s.y > 0) X.step(5); drawBoard();
  }
  function clearAll(keepPrev) { if (keepPrev && cur.length) { prev = cur.slice(); X.plotSet(1, prev); } cur = []; X.plotSet(0, []); placed = []; queue = []; setN = 0; setsOK = 0; curSet = null; viol = 0; autoOn = false; cutQ = []; press = null; buildGrid(); paintHide0(); die.ln.visible = false; drawBoard(); }
  function drawBoard() {
    const s = stats(), cnt = parts().map((p, i) => placed.filter((q) => q.pi === i).length);
    bd.scr.set((c, W, H) => {
      txt(c, `${P.prod === "shoe" ? `Гутал EU ${P.sz}` : "Цүнх"} · ${nf(s.H, 2)} м² (${nf(s.ft, 0)} ft²)`, 20, 30, { f: F(24, 800), c: "#f8fafc", mw: W - 40 });
      txt(c, `Иж бүрдэл: ${setsOK}${autoOn ? " …" : ""}`, 20, 76, { f: F(30, 800), c: "#7dffb2" }); txt(c, `Гарц ${nf(s.y, 1)} %`, W - 20, 76, { a: "right", f: F(26, 800), c: "#fbbf24" });
      parts().forEach((p, i) => { const y = 122 + i * 38; c.fillStyle = p[5]; c.fillRect(20, y - 10, 20, 20); txt(c, `${p[0]} ×${p[2]}`, 50, y, { f: F(20), c: "#cbd5e1", mw: W - 150 }); txt(c, String(cnt[i]), W - 20, y, { a: "right", f: F(22, 800), c: "#e2e8f0" }); });
      txt(c, `Зөрчил ${viol} · зай ${P.gap} мм · ${nf(s.per, 2)} ft²/иж`, 20, H - 24, { f: F(20), c: "#94a3b8", mw: W - 40 });
    });
  }

  const I = {
    title: "Арьсан бүтээгдэхүүний эсгүүр байрлуулалт: чанарын бүс, суналтын чиглэл, гарц ба зарцуулалт",
    goal: "Гутлын (хошуу, тал, хэл, өсгийн тууз) эсвэл цүнхний эсгүүрийг арьсан дээр <b>чанарын бүс</b> (сээр, мөр, хүзүү, хэвлий, шанк), <b>согог</b>, ирмэг, <b>суналтын чиглэл</b> (хошуу, бариулыг нуруунд зэрэгцээ ±15°), эсгүүрийн хоорондын зайг тооцож байрлуулах (nesting); байрлуулах стратеги, эргүүлэлтийн эрх чөлөө, зайн нөлөөг харьцуулж <b>гарц</b>, нэг хос/цүнхэнд ногдох <b>ft²</b>-ийг тооцоод пресс-хутгаар эсгэх.",
    kit: ["Явуулын толгойтой гидравлик эсгэх пресс", "Эсгэх хутга (хэвэн хутга) — хошуу, тал, хэл, өсгийн тууз / цүнхний хэсгүүд", "Поли эсгэх блок", "Ангилсан арьс (бүс, согогийн тэмдэглэгээтэй)", "Хэмжээний шатлал (EU 36–46)"],
    theory: "<p><b>Гарц:</b> η = ΣA<sub>эсгүүр</sub>/A<sub>арьс</sub>·100 %; арьсны хувьд хэлбэр жигд бус, согог, бүсийн чанарын ялгаа, суналтын чиглэлээс болж η ≈ 70–80 % (даавуунд 85–90 %) — сургалтын утга. Зарцуулалт = A<sub>арьс</sub>(ft²)/иж бүрдэл.</p>" +
      "<p><b>Бүсийн дүрэм:</b> хошуу, нүүр хавтан — сээр/мөр (нягт, жигд); тал — хүзүү хүртэл; хэл, өсгийн тууз, ар хавтан, хажуу тууз — хэвлий хүртэл; шанк ашиглахгүй. <b>Суналт:</b> арьс нуруунд зэрэгцээ чиглэлд бага сунана — хошууны хуруу–өсгийн шугам, бариул, хажуу туузыг нуруунд зэрэгцээ (±15°) байрлуулна.</p>" +
      "<p><b>Байрлуулалт:</b> 10 мм-ийн тор дээр эсгүүрийг (зай + торын нүд) растержуулж, нэр дэвшигч байрлалуудыг BL (сүүлнээс толгой руу) эсвэл сээрээс эхэлсэн зайн эрэмбээр шалгана — эхний багтах байрлал (first-fit), эргүүлэлт: 0/180°, ±15° эсвэл 15°-ийн алхамтай.</p>",
    safety: "Пресс хоёр гарын товчоор ажиллана — хутга, толгойн доор гар оруулахгүй; гэрлийн хаалт (light curtain) идэвхтэй эсэхийг шалгана; хурц хэвэн хутгыг тусгай тавиурт хадгалж, хамгаалалтын бээлий өмсөнө.",
    steps: ["Бүтээгдэхүүн, хэмжээ, зай, эргүүлэлтийг сонгоно", "Нэг иж бүрдлийг байрлуулна", "Арьсыг бүхэлд нь автоматаар байрлуулж гарцыг тооцно", "Бүсийн стратегиар дахин байрлуулж харьцуулна", "Прессээр эсгэнэ", "Суналтын чиглэлийн зөрчилгүй, гарц хамгийн их хувилбарыг сонгоно"],
    params: [
      { k: "prod", n: "Бүтээгдэхүүн", opts: [["shoe", "Гутлын нүүр (хос)"], ["bag", "Цүнх"]], v: "shoe" },
      { k: "sz", n: "Гутлын хэмжээ (EU)", min: 36, max: 46, step: 1, v: 41 },
      { k: "area", n: "Арьсны талбай", u: "м²", min: 3.6, max: 5.0, step: 0.1, v: 4.2 },
      { k: "gap", n: "Эсгүүр хоорондын зай", u: "мм", min: 2, max: 10, step: 1, v: 4 },
      { k: "rot", n: "Эргүүлэлт", opts: [["fix", "0° / 180° (хатуу)"], ["tol", "±15° хүлцэлтэй"], ["free", "Чөлөөт (15° алхам)"]], v: "tol" },
      { k: "strat", n: "Байрлуулах стратеги", opts: [["bl", "Том нь эхэлж, сүүлнээс (BL)"], ["zone", "Бүсийн шаардлагаар, сээрээс"]], v: "zone" },
      { k: "zones", n: "Бүсийг харуулах", bool: true, v: true },
      { k: "spd", n: "Байрлуулах хурд", u: "хэсэг/с", min: 2, max: 30, step: 1, v: 10 },
    ],
    actions: [{ k: "auto", n: "Автомат байрлуулах", pri: true, icon: "play" }, { k: "one", n: "Нэг иж бүрдэл нэмэх", icon: "plus" }, { k: "cut", n: "Прессээр эсгэх", icon: "zap" }, { k: "clr", n: "Цэвэрлэх", icon: "x" }, { k: "new", n: "Шинэ арьс", icon: "shuffle" }],
    chart: { x: "Иж бүрдэл №", y: "Хуримтлагдсан гарц, %", type: "both", series: [{ n: "Одоогийн" }, { n: "Өмнөх" }] },
    cols: ["Иж №", "Хэсэг, ш", "Иж бүрдлийн талбай, дм²", "Хуримтлагдсан гарц, %", "Чиглэлийн зөрчил", "Тайлбар"],
    view: { pos: [0.6, 11.2, 10.6], target: [0.6, 0.4, 0.3] },
    reset() { seed = newSeed(); gen(); prev = []; X.plotClear(); clearAll(false); X.result(null); },
    onParam(k) {
      if (k === "zones") { paintHide0(); return; } if (k === "spd") return;
      if (k === "area") { gen(); } X.step(0); clearAll(true); X.result(null);
    },
    onAction(k) {
      if (k === "auto") { if (autoOn) return; autoOn = true; if (!queue.length) enqueueSet(); }
      else if (k === "one") { if (autoOn || queue.length) return; enqueueSet(); }
      else if (k === "cut") { cutQ = placed.filter((q) => !q.cut); if (!cutQ.length) { X.note("Эсгэх эсгүүр алга — эхлээд байрлуулна", true); return; } press = null; }
      else if (k === "clr") { clearAll(true); X.result(null); }
      else if (k === "new") { seed = newSeed(); gen(); X.clearRows(); clearAll(true); X.result(null); }
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (queue.length) {
        acc = Math.min(acc + dt * +P.spd, 6); let n = 0; const t0 = performance.now();
        while (acc >= 1 && queue.length && n < 6 && (n === 0 || performance.now() - t0 < 8)) { acc -= 1; n++; const q = queue.shift(), rec = placeOne(q.pi); if (curSet) { if (rec) curSet.got++; else curSet.fail++; }
          if (rec) { const [x, z] = worldOf(rec); bridge.position.x = x; head.position.set(x, 1.4, z); }
          if (curSet && !queue.some((e) => e.set === curSet.n)) { const ok = curSet.fail === 0; closeSet(ok); if (ok && autoOn) enqueueSet(); else if (autoOn) finishAuto(); } }
        if (gt(dt)) drawBoard();
      } else acc = 0;
      if (cutQ.length || press) {
        if (!press) { const rec = cutQ.shift(); const [x, z] = worldOf(rec); press = { rec, t: 0, x0: bridge.position.x, z0: head.position.z, x, z }; die.set(polyNorm(rec).map(([u, v]) => [CX + u * S, 0.56, CZ + v * S])); die.ln.visible = true; }
        const A = press; A.t += dt; const f = sstep(0, 0.12, A.t); bridge.position.x = lerp(A.x0, A.x, f); head.position.x = bridge.position.x; head.position.z = lerp(A.z0, A.z, f); head.position.y = 1.4 - 0.75 * sstep(0.12, 0.18, A.t) + 0.75 * sstep(0.2, 0.26, A.t);
        if (A.t >= 0.19 && !A.rec.cut) { A.rec.cut = true; drawPart(A.rec); }
        if (A.t >= 0.28) { press = null; if (!cutQ.length) { die.ln.visible = false; X.step(4); const n = placed.length; X.row(["—", n, "—", "—", viol, `эсгэв: ${n} хэсэг × 4 с ≈ ${nf(n * 4 / 60, 1)} мин`]); } }
      }
    },
    read() { const s = stats(); return [["Иж бүрдэл", String(setsOK)], ["Гарц (иж бүрдэл)", nf(s.y, 1), "%"], ["Гарц (бүх хэсэг)", nf(s.yAll, 1), "%"], ["Зарцуулалт", nf(s.per, 2), "ft²/иж"], ["Арьс", `${nf(s.H, 2)} м² · ${nf(s.ft, 1)} ft²`], ["Чиглэлийн зөрчил", String(viol)]]; },
    busy: () => queue.length > 0 || cutQ.length > 0 || !!press,
    snap: () => ({ seed, pl: placed.slice(0, 400).map((q) => [q.pi, q.k, q.a, q.set, q.cut ? 1 : 0]), setN, setsOK, viol, cur, prev, q: queue.slice(0, 200).map((e) => [e.pi, e.set]), auto: autoOn }),
    load(s) {
      if (!s) return; const sd = (+s.seed >>> 0) || seed; if (sd !== seed) { seed = sd; gen(); }
      AREA = +P.area; buildGrid(); placed = []; partA = 0; viol = 0; const pa = parts();
      for (const q of Array.isArray(s.pl) ? s.pl.slice(0, 400) : []) { if (!Array.isArray(q)) continue; const pi = clamp(q[0] | 0, 0, pa.length - 1), k = clamp(q[1] | 0, 0, nu * nu - 1), a = clamp(q[2] | 0, -360, 360), r = raster(pi, a), i0 = k % nu, j0 = (k / nu) | 0; let ok = true;
        for (let t = 0; t < r.c.length && ok; t += 2) { const ii = i0 + r.c[t], jj = j0 + r.c[t + 1]; if (ii < 0 || jj < 0 || ii >= nu || jj >= nu) ok = false; } if (!ok) continue;
        for (let t = 0; t < r.c.length; t += 2) grid[(j0 + r.c[t + 1]) * nu + i0 + r.c[t]] = 3; const dev = Math.min(((a % 180) + 180) % 180, 180 - ((a % 180) + 180) % 180), bad = pa[pi][4] && dev > 15; if (bad) viol++; partA += r.A; placed.push({ pi, k, a, set: clamp(q[3] | 0, 0, 999), cut: !!q[4], bad }); }
      setN = clamp(+s.setN | 0, 0, 999); setsOK = clamp(+s.setsOK | 0, 0, 999);
      const pts = (a) => Array.isArray(a) ? a.slice(-200).filter((p) => Array.isArray(p)).map((p) => [num(p[0], 0, 999, 0), num(p[1], 0, 100, 0)]) : [];
      cur = pts(s.cur); prev = pts(s.prev); X.plotSet(0, cur); X.plotSet(1, prev);
      queue = (Array.isArray(s.q) ? s.q.slice(0, 200) : []).filter((e) => Array.isArray(e)).map((e) => ({ pi: clamp(e[0] | 0, 0, pa.length - 1), set: clamp(e[1] | 0, 0, 999) }));
      autoOn = !!s.auto && queue.length > 0; curSet = queue.length ? { n: queue[0].set, need: queue.filter((e) => e.set === queue[0].set).length, got: 0, fail: 0 } : null;
      cutQ = []; press = null; die.ln.visible = false; paintHide0(); drawBoard();
    },
    dispose() { htex.dispose(); },
  };
  return I;
};

/* ======================= flow — үйлдвэрийн урсгалын масс баланс: ус, хими, хаягдал, бохир ус ======================= */
M.flow = (X) => {
  const P = X.p, NS = 9, low = isLow(), X0 = -6.6, DX = 1.65, NP = low ? 70 : 140, ND = low ? 27 : 54, NH = 5, ZD = -0.2, YP = 2.45;
  // 1 т давсалсан түүхий арьсанд ногдох уламжлалт технологийн ачаалал (сургалтын утга, EU BREF-ийн түвшинд)
  const ST = [
    { n: "Дэвтээлт", s: "Дэвтээлт", W: 9, C: 6, Sd: 15, COD: 25, Cr: 0, S: 0, N: 1.5, TDS: 150, wet: 1, sol: "шороо, давс" },
    { n: "Шохойжуулалт, үс арилгах", s: "Шохойжуулалт", W: 6, C: 110, Sd: 0, COD: 110, Cr: 0, S: 5, N: 6, TDS: 15, wet: 1, sol: "—" },
    { n: "Махлах, хуваах", s: "Махлах", W: 1, C: 0, Sd: 230, COD: 6, Cr: 0, S: 0.3, N: 1, TDS: 0, wet: 0, sol: "махны хаягдал, шохойтой хуваалт" },
    { n: "Шохой ялгах, ферментлэх", s: "Шохой ялгах", W: 5, C: 30, Sd: 0, COD: 14, Cr: 0, S: 0.5, N: 7, TDS: 20, wet: 1, sol: "—" },
    { n: "Пикель, хромын идээлгэ", s: "Идээлгэ", W: 3, C: 160, Sd: 0, COD: 10, Cr: 4.0, S: 0, N: 1, TDS: 90, wet: 1, sol: "—" },
    { n: "Шахах, хусах", s: "Хусах", W: 0.5, C: 0, Sd: 95, COD: 2, Cr: 0.1, S: 0, N: 0.2, TDS: 0, wet: 0, sol: "хромтой хусмал" },
    { n: "Дахин идээлэх, будах, тосжуулах", s: "Будах", W: 8, C: 85, Sd: 0, COD: 45, Cr: 0.7, S: 0, N: 1.5, TDS: 25, wet: 1, sol: "—" },
    { n: "Хатаах, зөөлрүүлэх, засах", s: "Хатаах", W: 0, C: 0, Sd: 25, COD: 0, Cr: 0, S: 0, N: 0, TDS: 0, wet: 0, sol: "засалтын хаягдал" },
    { n: "Өнгөлгөө", s: "Өнгөлгөө", W: 1, C: 35, Sd: 6, COD: 6, Cr: 0, S: 0, N: 0.3, TDS: 0, wet: 0, sol: "өнгөлгөөний лаг, тоос" }];
  const KEYS = ["W", "C", "Sd", "COD", "Cr", "S", "N", "TDS"], KN = { W: "Ус, м³/т", C: "Химийн бодис, кг/т", Sd: "Хатуу хаягдал, кг/т", COD: "COD, кг/т", Cr: "Cr, кг/т", S: "Сульфид S²⁻, кг/т", N: "Азот (TKN), кг/т", TDS: "Давс (TDS), кг/т" };
  const TR = { none: { n: "Цэвэрлэгээгүй", COD: 0, Cr: 0, S: 0, N: 0 }, prim: { n: "Анхдагч (Cr тунгаах, S исэлдүүлэх)", COD: 0.35, Cr: 0.6, S: 0.8, N: 0.15 }, full: { n: "Бүрэн (анхдагч + биологи, азотгүйжүүлэх)", COD: 0.9, Cr: 0.98, S: 0.99, N: 0.8 } };
  const LP = 220, AR = 125; // өнгөлсөн арьс кг/т, нүүрэн арьсны талбай м²/т (сургалтын)
  let batch = null, ph = 0, cur = ST, cum = [], lastK = -2;
  const xs = (i) => X0 + i * DX, trt = () => (Object.hasOwn(TR, P.trt) ? TR[P.trt] : TR.prim), gt = gate(8), unit = (k) => KN[k].split(", ")[1];
  const drR = (s) => clamp(0.4 + 0.037 * s.W, 0.4, 0.74);
  function cfg(conv) {
    const o = ST.map((s) => Object.assign({}, s)); if (conv) return o;
    if (P.raw === "fresh") { o[0].TDS *= 0.12; o[0].W *= 0.8; o[4].TDS *= 0.9; }
    if (P.hs) { o[1].COD *= 0.45; o[1].S *= 0.4; o[1].C *= 0.85; o[1].N *= 0.6; o[1].Sd += 70; o[1].sol = "үс (дахин ашиглана)"; }
    if (P.co2) { o[3].N *= 0.15; o[3].C *= 0.5; o[3].COD *= 0.9; }
    if (P.cr) { o[4].Cr *= 0.08; o[4].C *= 0.8; o[4].TDS *= 0.7; o[6].Cr *= 0.5; }
    if (P.bw) for (const i of [0, 1, 3, 4, 6]) o[i].W *= 0.6;
    return o;
  }
  const tot = (o) => { const t = {}; for (const k of KEYS) t[k] = o.reduce((a, s) => a + s[k], 0); return t; };

  /* ---- 3D: 9 үе шатны диорам — бөмбөр/машин, усны хоолой, бохир усны суваг, хатуу хаягдлын сав, арьсны багц ---- */
  X.add(X.box(NS * DX + 0.6, 0.06, 4.2, "#cbd5e1", { r: 0.8 }), 0, 0, 0);
  const NW = ST.filter((s) => s.wet).length, drG = new T.CylinderGeometry(1, 1, 0.9, 28); drG.rotateX(Math.PI / 2);
  const drums = imesh(X, drG, X.mat("#8b5e34", { r: 0.75 }), NW), doors = imesh(X, new T.BoxGeometry(0.62, 0.42, 0.05), X.mat("#475569", { r: 0.4, m: 0.6 }), NW), mach =imesh(X, new T.BoxGeometry(1.2, 1, 1.1).translate(0, 0.5, 0), X.mat("#64748b", { r: 0.45, m: 0.3 }), NS - NW);
  const ped = imesh(X, new T.BoxGeometry(0.9, 1, 0.9).translate(0, 0.5, 0), X.mat("#475569", { r: 0.5 }), NW);
  const bins = imesh(X, new T.BoxGeometry(0.7, 1, 0.5).translate(0, 0.5, 0), X.mat("#ffffff", { r: 0.6 }), NS);
  X.tag(X.add(X.tube([[X0 - 0.7, YP, -0.5], [xs(NS - 1) + 0.7, YP, -0.5]], 0.08, "#2563eb", { seg: 8 })), "Цэвэр усны шугам (м³/т)");
  X.tag(X.add(X.box(NS * DX + 0.4, 0.12, 0.45, "#334155", { r: 0.6 }), 0, 0.06, 1.55), "Бохир усны суваг → цэвэрлэх байгууламж");
  const parts = imesh(X, new T.SphereGeometry(0.06, 6, 5), X.mat("#ffffff", { r: 0.3 }), NP), drops = imesh(X, new T.SphereGeometry(0.045, 6, 5), X.mat("#60a5fa", { r: 0.2 }), ND);
  const hides = imesh(X, new T.BoxGeometry(0.7, 0.06, 0.5), X.mat("#e8d9bf", { r: 0.7 }), NH);
  const lbls = ST.map((s, i) => X.label(`${i + 1}. ${s.s}`, [xs(i), 2.6 + (i % 2) * 0.32, 0]));
  const hl = X.add(new T.Mesh(new T.TorusGeometry(0.85, 0.05, 6, 36), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.9 })), 0, 0.1, ZD); hl.rotation.x = Math.PI / 2; hl.visible = false;
  const bd = board(X, 9.6, 3.2, 1.9, { px: 1400 }); X.add(bd.g, 0, 0, -3.2);
  const PS = Array.from({ length: NP }, (_, i) => ({ x: X0 + (i / NP) * NS * DX, z: 1.45 + (i % 5) * 0.05 })), DS = Array.from({ length: ND }, (_, i) => ({ i: i % NS, y: YP - 0.1 - (i / ND) * 0.5 }));
  const COLS = { cod: X.col("#8b5a2b"), cr: X.col("#16a34a"), s: X.col("#eab308"), n: X.col("#a855f7"), cl: X.col("#cbd5e1") }, CB = [X.col("#e5e7eb"), X.col("#d97706"), X.col("#b45309")];

  function layout() {
    cur = cfg(false); let a = 0, b = 0;
    cur.forEach((s, i) => { if (s.wet) { put(ped, a, xs(i), 0.06, ZD, 0.9, 0.55, 0.9); a++; } else { put(mach, b, xs(i), 0.06, ZD, 1, 0.9 + 0.2 * (i % 2), 1); b++; }
      put(bins, i, xs(i), 0.06, 0.75, 1, 0.06 + s.Sd / 260, 1); bins.setColorAt(i, CB[s.Sd > 80 ? 2 : s.Sd > 10 ? 1 : 0]); });
    spin(); [mach, ped, bins].forEach(done);
    const ef = cur.map((s) => s.W + 0.05), ws = ef.reduce((p, q) => p + q, 0); let c = 0; cum = ef.map((e) => (c += e / ws));
  }
  // бөмбөрүүд (тэнхлэг z) ба урд талын таг эргэлдэнэ; радиус — үе шатны усны зарцуулалтаар
  function spin() { let a = 0; for (let i = 0; i < NS; i++) { const s = cur[i]; if (!s.wet) continue; const r = drR(s), th = ph * (0.6 + i * 0.07), cy = 0.55 + r;
    putE(drums, a, xs(i), cy, ZD, 0, 0, th, r, r, 1); putE(doors, a, xs(i) + Math.cos(th) * r * 0.45, cy + Math.sin(th) * r * 0.45, ZD + 0.47, 0, 0, th, r, r, 1); a++; } done(drums); done(doors); }
  function spawnP(i, r) { const p = PS[i]; let k = 0; while (k < NS - 1 && r > cum[k]) k++; const s = cur[k], t = trt(); p.x = xs(k) + ((r * 37) % 1 - 0.5) * 0.6;
    parts.setColorAt(i, s.Cr * (1 - t.Cr) > 0.2 ? COLS.cr : s.S * (1 - t.S) > 0.5 ? COLS.s : s.COD * (1 - t.COD) > 5 ? COLS.cod : s.TDS > 30 ? COLS.cl : COLS.n); }
  function drawBoard() {
    const c0 = tot(cfg(true)), c1 = tot(cur), t = trt(), cap = +P.cap;
    bd.scr.set((c, W, H) => {
      txt(c, `1 т давсалсан түүхий арьсанд · ${cap} т/өдөр · ${t.n}`, 20, 32, { f: F(26, 800), c: "#f8fafc", mw: W * 0.86 });
      const cols = [W * 0.47, W * 0.6, W * 0.7, W * 0.84], dy = (H - 110) / KEYS.length;
      ["Уламжлалт", "Одоогийн", "Δ, %", "Өдөрт"].forEach((h, i) => txt(c, h, cols[i], 72, { a: "right", f: F(20, 800), c: "#94a3b8" }));
      KEYS.forEach((k, i) => { const y = 108 + i * dy, d = c0[k] ? (c1[k] / c0[k] - 1) * 100 : 0; txt(c, KN[k], 20, y, { f: F(22), c: "#cbd5e1", mw: cols[0] - 170 });
        txt(c, nf(c0[k], 1), cols[0], y, { a: "right", f: F(22), c: "#e2e8f0" }); txt(c, nf(c1[k], 1), cols[1], y, { a: "right", f: F(22, 800), c: "#7dffb2" });
        txt(c, (d > 0 ? "+" : "") + nf(d, 0), cols[2], y, { a: "right", f: F(22, 800), c: d < -1 ? "#4ade80" : d > 1 ? "#f87171" : "#94a3b8" });
        txt(c, k === "W" ? nf(c1[k] * cap, 0) + " м³" : nf(c1[k] * cap / 1000, 2) + " т", cols[3], y, { a: "right", f: F(20), c: "#cbd5e1" }); });
      const bx = W * 0.88, bw = W * 0.09, y0 = 80, hh = H - 120, yv = (v) => y0 + hh - clamp(v / 40, 0, 1) * hh;
      c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(bx, y0, bw, hh); c.fillStyle = "rgba(34,197,94,.25)"; c.fillRect(bx, yv(25), bw, yv(10) - yv(25));
      c.fillStyle = "#38bdf8"; c.fillRect(bx + bw * 0.25, yv(c1.W), bw * 0.5, yv(0) - yv(c1.W)); c.fillStyle = "#94a3b8"; c.fillRect(bx, yv(c0.W) - 1, bw, 3);
      txt(c, "ус, м³/т", bx + bw / 2, y0 - 16, { a: "center", f: F(18), c: "#94a3b8" }); txt(c, "BAT 10–25", bx + bw / 2, H - 20, { a: "center", f: F(17), c: "#4ade80" });
    });
  }
  function setChart() {
    const k = oneOf(P.ind, KEYS, "W"); X.plotClear(); X.chartCfg({ x: "Үе шат №", y: KN[k], type: "both", xr: [1, NS], series: [{ n: "Одоогийн технологи", c: "#16a34a" }, { n: "Уламжлалт", c: "#94a3b8" }] });
    X.plotSet(0, cur.map((s, i) => [i + 1, +s[k].toFixed(3)])); X.plotSet(1, cfg(true).map((s, i) => [i + 1, +s[k].toFixed(3)]));
  }
  function refresh() { layout(); setChart(); drawBoard(); for (let i = 0; i < NP; i++) spawnP(i, (i * 0.618 + 0.1) % 1); done(parts); }
  function balance() {
    const o = cur, t = tot(o), tr = trt(), fresh = P.raw === "fresh", salt = fresh ? 20 : 150, inW = t.W * 1000, hideW = fresh ? 640 : 450, evap = 300, solW = 0.6 * t.Sd, prodW = 0.14 * LP;
    const eff = inW + hideW - evap - solW - prodW, diss = t.TDS + t.COD / 1.4 + 0.35 * t.C, codO = t.COD * (1 - tr.COD), crO = t.Cr * (1 - tr.Cr), sO = t.S * (1 - tr.S), nO = t.N * (1 - tr.N), sl = 0.25 * (t.COD - codO) + 10 * (t.Cr - crO) + 2 * (t.S - sO), m3 = eff / 1000;
    X.row(["Оролт", "Түүхий арьс", 1000, "кг/т", `үүнээс ус ${hideW}, давс ${salt}`, "—"]);
    X.row(["Оролт", "Ус", +nf(inW, 0), "кг/т", `${nf(t.W, 1)} м³/т`, t.W <= 25 ? "BAT хүрээнд" : "BAT-аас их"]);
    X.row(["Оролт", "Химийн бодис", +nf(t.C, 0), "кг/т", `${nf(t.C / LP, 2)} кг/кг арьс`, "—"]);
    X.row(["Гаралт", "Өнгөлсөн арьс", LP, "кг/т", `${AR} м² (${nf(AR / 0.092903, 0)} ft²)`, `түүхий жингийн ${nf(LP / 10, 0)} %`]);
    X.row(["Гаралт", "Хатуу хаягдал", +nf(t.Sd, 0), "кг/т", o.filter((s) => s.Sd > 0).map((s) => s.sol).join(", "), `Cr-тай ${nf(o[5].Sd, 0)} кг`]);
    X.row(["Гаралт", "Ууршилт (хатаах)", evap, "кг/т", "—", "—"]);
    X.row(["Гаралт", "Бохир ус", +nf(eff, 0), "кг/т", `уусмал ${nf(diss, 0)} кг/т`, `COD ${nf(codO / m3 * 1000, 0)} мг/л, Cr ${nf(crO / m3 * 1000, 1)} мг/л`]);
    X.row(["Гаралт", "Цэвэрлэгээний лаг (хуурай)", +nf(sl, 0), "кг/т", tr.n, "—"]);
    X.result(`<b>Масс баланс (1 т давсалсан түүхий арьс):</b> оролт = 1000 кг арьс + ${nf(t.W, 1)} м³ ус + ${nf(t.C, 0)} кг химийн бодис; гаралт = <b>${LP} кг арьс</b> (${AR} м²), ${nf(t.Sd, 0)} кг хатуу хаягдал, ${nf(m3, 1)} м³ бохир ус (COD ${nf(t.COD, 0)} → ${nf(codO, 0)} кг/т, Cr ${nf(t.Cr, 2)} → ${nf(crO, 2)} кг/т, S²⁻ ${nf(t.S, 1)} → ${nf(sO, 2)}, N ${nf(t.N, 1)} → ${nf(nO, 1)} кг/т), ${nf(sl, 0)} кг лаг. ` +
      `Түүхий арьсны зөвхөн ~${nf(LP / 10, 0)} % нь бүтээгдэхүүн болдог тул хатуу хаягдлыг (мах — желатин, биогаз; үс — бордоо; хусмал — хромын эргэлт) ашиглах нь чухал. Ус ${t.W <= 25 ? "BAT-ын 10–25 м³/т хүрээнд" : `BAT-аас ${nf(t.W - 25, 1)} м³/т их — багцаар угаах, хөвөгчийн эргэлтийг хэрэглэ`}.`);
    X.step(3); if (P.trt === "full") X.step(4);
  }
  function compare() {
    const a = tot(cfg(true)), b = tot(cur);
    for (const k of KEYS) X.row(["Харьцуулалт", KN[k].split(",")[0], +nf(b[k], 2), unit(k), `уламжлалт ${nf(a[k], 2)}`, a[k] ? `${nf((b[k] / a[k] - 1) * 100, 0)} %` : "—"]);
    const on = [P.hs && "үс хадгалах", P.co2 && "CO₂ шохой ялгалт", P.cr && "хромын эргэлт", P.bw && "багцаар угаах", P.raw === "fresh" && "давсгүй хадгалалт"].filter(Boolean);
    const top = KEYS.filter((k) => a[k]).map((k) => [k, b[k] / a[k]]).sort((p, q) => p[1] - q[1]).slice(0, 2).filter((x) => x[1] < 0.995);
    X.result(`<b>Цэвэр технологи (${on.length ? on.join(", ") : "сонгоогүй"}):</b> ус ${nf(a.W, 1)} → ${nf(b.W, 1)} м³/т, COD ${nf(a.COD, 0)} → ${nf(b.COD, 0)}, Cr ${nf(a.Cr, 2)} → ${nf(b.Cr, 2)}, сульфид ${nf(a.S, 1)} → ${nf(b.S, 1)}, азот ${nf(a.N, 1)} → ${nf(b.N, 1)}, давс ${nf(a.TDS, 0)} → ${nf(b.TDS, 0)} кг/т. ` +
      (top.length ? `Хамгийн их бууралт: ${top.map(([k, r]) => `${KN[k].split(",")[0]} −${nf((1 - r) * 100, 0)} %`).join(", ")}. ` : "Цэвэр технологи сонгоогүй тул уламжлалттай ижил. ") +
      `Технологийн сонголт бохир ус цэвэрлэх зардал, лагийн хэмжээг шууд тодорхойлно${on.length >= 3 && b.W <= 25 ? " — <b>BAT-д нийцсэн шийдэл</b>" : ""}.`);
    X.step(2); if (on.length >= 3 && b.W <= 25) X.step(5);
  }
  function stopBatch() { batch = null; hl.visible = false; for (let i = 0; i < NH; i++) hideI(hides, i); done(hides); lastK = -2; }

  const I = {
    title: "Арьс ширний үйлдвэрлэлийн урсгал: масс баланс, ус ба химийн зарцуулалт, хаягдал, цэвэр технологи",
    goal: "Дэвтээлтээс өнгөлгөө хүртэлх <b>9 үе шат</b>-ны 1 т түүхий арьсанд ногдох <b>ус, химийн бодис, хатуу хаягдал, COD, Cr, сульфид, азот, давс</b>-ыг тооцож <b>масс баланс</b> гаргах; үс хадгалах, CO₂-оор шохой ялгах, хромын эргэлт, багцаар угаах, давсгүй хадгалалт зэрэг <b>цэвэр технологи</b> ба бохир ус цэвэрлэгээний нөлөөг уламжлалт технологи, EU BREF-ийн BAT-тай харьцуулах.",
    kit: ["Үйлдвэрийн технологийн карт (үе шат бүрийн жор)", "Ус, химийн бодисын тоолуур, жин", "Бохир усны дээж: COD, Cr, S²⁻, TKN, TDS шинжилгээ", "Хатуу хаягдлын жин, ангилал", "EU BREF «Tanning of Hides and Skins» (2013)-ийн BAT жишиг"],
    theory: "<p><b>Масс баланс:</b> Σ оролт = Σ гаралт: m<sub>арьс</sub> + m<sub>ус</sub> + m<sub>хими</sub> = m<sub>бүтээгдэхүүн</sub> + m<sub>хатуу</sub> + m<sub>бохир ус</sub> + m<sub>ууршилт</sub>. Үе шат бүрийн ачаалал L<sub>i</sub> (кг/т) → өдрийн ачаалал L<sub>i</sub>·Q (т/өдөр); бохир усны концентрац C = ΣL / ΣV (кг/м³ = г/л).</p>" +
      "<p><b>Уламжлалт технологи</b> (сургалтын утга): ус 30–40 м³/т, хими ≈ 400–450 кг/т, 1 т түүхий арьснаас ≈ 200–250 кг арьс; COD-ын ~50 % шохойжуулалтаас (үс уусгах), Cr — идээлгээс, азот — аммонийн давсаар шохой ялгахаас, давс — давсалсан арьснаас. <b>Цэвэр технологи:</b> үс хадгалах (шохойжуулалтын COD −55 %, S −60 %), CO₂ (N −85 %), хромын эргэлт/өндөр шавхалт (Cr −90 %), багцаар угаах (ус −40 %), давсгүй хадгалалт (TDS −88 %). BAT: ус 10–25 м³/т (үхрийн арьс).</p>" +
      "<p><b>Цэвэрлэгээ:</b> анхдагч — Cr(OH)₃ тунгаах (pH 8–9), сульфидыг Mn²⁺ катализатороор исэлдүүлэх; хоёрдогч — идэвхтэй лаг, нитрификац–денитрификац. Лаг ≈ 0.25·ΔCOD + 10·ΔCr + 2·ΔS (сургалтын).</p>",
    safety: "Шохойжуулалтын (сульфидтой) ба хүчиллэг (пикель, хромын) хөвөгчийг нэг сувагт холихгүй — H₂S үүснэ; бохир усны худаг, тунгаагуурт ороход хийн хэмжүүр, агааржуулалт, хамгаалах бүс; хромтой хусмал, лагийг аюултай хаягдлын журмаар хадгална.",
    steps: ["Хүчин чадал ба түүхий арьсны хадгалалтыг сонгоно", "Багцыг 9 үе шатаар явуулж үе шат бүрийн ачааллыг бүртгэнэ", "Цэвэр технологийг сонгож уламжлалттай харьцуулна", "Масс баланс, бохир усны концентрацыг тооцно", "Бүрэн цэвэрлэгээгээр гаргах ачааллыг бууруулна", "Ус ≤ 25 м³/т (BAT), 3+ цэвэр технологиор шийдэл санал болгоно"],
    params: [
      { k: "cap", n: "Хүчин чадал", u: "т/өдөр", min: 2, max: 30, step: 1, v: 10 },
      { k: "raw", n: "Түүхий арьс", opts: [["salt", "Давсалсан"], ["fresh", "Шинэ, хөргөсөн (давсгүй)"]], v: "salt" },
      { k: "hs", n: "Үс хадгалах шохойжуулалт", bool: true, v: false },
      { k: "co2", n: "CO₂-оор шохой ялгах", bool: true, v: false },
      { k: "cr", n: "Хромын эргэлт / өндөр шавхалт", bool: true, v: false },
      { k: "bw", n: "Урсгал усны оронд багцаар угаах", bool: true, v: false },
      { k: "trt", n: "Бохир ус цэвэрлэгээ", opts: Object.keys(TR).map((k) => [k, TR[k].n]), v: "prim" },
      { k: "ind", n: "Графикийн үзүүлэлт", opts: KEYS.map((k) => [k, KN[k]]), v: "W" },
    ],
    actions: [{ k: "run", n: "Багц явуулах", pri: true, icon: "play" }, { k: "bal", n: "Масс баланс", icon: "check" }, { k: "cmp", n: "Уламжлалттай харьцуулах", icon: "zap" }, { k: "rst", n: "Эхнээс", icon: "shuffle" }],
    chart: { x: "Үе шат №", y: "Ус, м³/т", type: "both", xr: [1, NS], series: [{ n: "Одоогийн технологи" }, { n: "Уламжлалт" }] },
    cols: ["Төрөл", "Үзүүлэлт", "Утга", "Нэгж", "Тайлбар", "Дүгнэлт"],
    view: { pos: [0, 9.2, 17.2], target: [0, 1.4, -0.4] },
    reset() { stopBatch(); refresh(); X.result(null); },
    onParam(k) { if (k === "cap" || k === "raw") X.step(0); if (k === "ind") { setChart(); return; } refresh(); },
    onAction(k) {
      if (k === "run") { if (batch) return; batch = { t: 0, k: -1 }; hl.visible = true; }
      else if (k === "bal") balance();
      else if (k === "cmp") compare();
      else if (k === "rst") { X.clearRows(); I.reset(); }
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); ph += dt * 1.6; const o = cur;
      spin();
      const r0 = (fin(t) * 7.31) % 1;
      for (let i = 0; i < NP; i++) { const p = PS[i]; p.x += dt * 1.4; if (p.x > xs(NS - 1) + 0.6) { spawnP(i, (r0 + i * 0.618) % 1); if (parts.instanceColor) parts.instanceColor.needsUpdate = true; } put(parts, i, p.x, 0.16, p.z); }
      parts.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < ND; i++) { const d = DS[i]; d.y -= dt * 1.2; if (d.y < YP - 0.65) { d.y = YP - 0.1; d.i = (d.i + 1 + ((i * 7) % 3)) % NS; }
        const s = o[d.i]; if (s.W < 0.3) hideI(drops, i); else put(drops, i, xs(d.i) + ((i % 3) - 1) * 0.12, d.y, -0.5, clamp(0.6 + s.W / 10, 0.6, 1.4)); }
      drops.instanceMatrix.needsUpdate = true;
      if (batch) { const B = batch; B.t += dt; const k = Math.min(NS - 1, Math.floor(B.t / 1.1));
        if (k !== B.k) { B.k = k; const s = o[k]; hl.position.set(xs(k), 0.1, ZD); X.row(["Үе шат " + (k + 1), s.n, +nf(s.W, 2), "м³/т", `хими ${nf(s.C, 0)} кг, хатуу ${nf(s.Sd, 0)} кг (${s.sol})`, `COD ${nf(s.COD, 0)}, Cr ${nf(s.Cr, 2)}, S ${nf(s.S, 1)}, N ${nf(s.N, 1)} кг/т`]); }
        const f = (B.t / 1.1) % 1; for (let i = 0; i < NH; i++) put(hides, i, xs(k) - 0.4 + f * 0.8 + (i - 2) * 0.12, 0.8 + 0.25 * Math.abs(Math.sin(B.t * 5 + i)), 0.45 + (i - 2) * 0.05, 1, 1, 1, i * 0.4); hides.instanceMatrix.needsUpdate = true;
        if (B.t >= NS * 1.1) { stopBatch(); X.step(1); const T0 = tot(o); X.result(`<b>Багц 9 үе шатыг дууслаа:</b> 1 т түүхий арьсанд ус ${nf(T0.W, 1)} м³, химийн бодис ${nf(T0.C, 0)} кг, хатуу хаягдал ${nf(T0.Sd, 0)} кг, COD ${nf(T0.COD, 0)} кг, Cr ${nf(T0.Cr, 2)} кг. «Масс баланс» ба «Уламжлалттай харьцуулах»-аар дүгнэнэ.`); } }
      const kk = batch ? batch.k : -1; if (kk !== lastK && gt(dt)) { lastK = kk; lbls.forEach((l, i) => l.set(`${i + 1}. ${ST[i].s}${kk === i ? " ◀" : ""}`)); }
    },
    read() { const t = tot(cur); return [["Ус", nf(t.W, 1), "м³/т"], ["Химийн бодис", nf(t.C, 0), "кг/т"], ["Хатуу хаягдал", nf(t.Sd, 0), "кг/т"], ["COD / Cr", `${nf(t.COD, 0)} / ${nf(t.Cr, 2)}`, "кг/т"], ["Өдрийн ус", nf(t.W * +P.cap, 0), "м³"]]; },
    busy: () => !!batch,
    snap: () => ({ b: batch ? +batch.t.toFixed(3) : -1 }),
    load(s) { if (!s || typeof s !== "object") return; const b = num(s.b, -1, NS * 1.1, -1); stopBatch(); if (b >= 0) { batch = { t: b, k: -1 }; hl.visible = true; } refresh(); },
    dispose() {},
  };
  return I;
};

L.sim("lthr", (X, mode, sub) => (M[mode] || M.struct)(X, sub));
})();
