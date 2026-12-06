/* surgalt.mn — лабораторийн хөдөлгүүрүүд (инженерчлэл): материалын механик туршилт (tens), Гейгер–Мюллерийн тоолуур (geig),
   урсгал, турбин, аэродинамик, шүүрэлт (turb). Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд; бүтэц — lab-sim-chem.js-ийн titr жишгээр. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;

/* ======================= нийтлэг туслахууд ======================= */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / ((b - a) || 1e-9), 0, 1); return t * t * (3 - 2 * t); };
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const poisson = (lam) => { if (!(lam > 0)) return 0; if (lam > 40) return Math.max(0, Math.round(lam + Math.sqrt(lam) * gauss())); const q = Math.exp(-lam); let k = 0, p = Math.random(); while (p > q) { k++; p *= Math.random(); } return k; };
const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const sci = (v, d = 2) => { if (!isFinite(v)) return "∞"; const a = Math.abs(v); if (a < 1e4) return String(Math.round(v)); const e = Math.floor(Math.log10(a)); return (v / 10 ** e).toFixed(d) + "·10" + String(e).replace(/-/g, "⁻").replace(/\d/g, (c) => SUP[c]); };
const opts = (o) => Object.entries(o).map(([k, v]) => [k, v.n]);
const mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const stdev = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)); };
const fmtF = (F) => Math.abs(F) < 1000 ? F.toFixed(1) + " Н" : (F / 1000).toFixed(2) + " кН";
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const ctex = (X, cv) => { const t = new X.T.CanvasTexture(cv); t.encoding = X.T.sRGBEncoding; t.anisotropy = 4; return t; };
const gam1 = (x) => 1 - 0.5772 * x + 0.989 * x * x - 0.9076 * x ** 3 + 0.9818 * x ** 4; // Γ(1+x), 0<x<0.5
function quadfit(pts) { // y = a·x² + b·x + c (хамгийн бага квадрат)
  if (pts.length < 3) return null;
  const s = [0, 0, 0, 0, 0], t = [0, 0, 0];
  for (const [x, y] of pts) { let p = 1; for (let i = 0; i < 5; i++) { s[i] += p; if (i < 3) t[i] += p * y; p *= x; } }
  const M = [[s[4], s[3], s[2], t[2]], [s[3], s[2], s[1], t[1]], [s[2], s[1], s[0], t[0]]];
  for (let i = 0; i < 3; i++) { let piv = i; for (let r = i + 1; r < 3; r++) if (Math.abs(M[r][i]) > Math.abs(M[piv][i])) piv = r; [M[i], M[piv]] = [M[piv], M[i]]; if (Math.abs(M[i][i]) < 1e-12) return null;
    for (let r = 0; r < 3; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let c = i; c < 4; c++) M[r][c] -= f * M[i][c]; } }
  return { a: M[0][3] / M[0][0], b: M[1][3] / M[1][1], c: M[2][3] / M[2][2] };
}
const niceStep = (range, n) => { const s0 = (range || 1) / n, m = 10 ** Math.floor(Math.log10(s0)), r = s0 / m; return (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * m; };
// scope(ctx, W, H, {title, xl, yl, xr, yr, ser:[{pts, c, w}], dot:[x,y], info:[…]}) — 3D дэлгэц дээрх график (компьютер, хянагч)
function scope(ctx, W, H, o) {
  ctx.fillStyle = o.bg || "#0b1220"; ctx.fillRect(0, 0, W, H);
  const fs = Math.round(W * (o.fs || 0.032)), l = fs * 3.4, r = fs * 1.1, t = fs * 2.5, b = fs * 2.3, pw = W - l - r, ph = H - t - b;
  const [xa, xb] = o.xr, [ya, yb] = o.yr, PX = (v) => l + (v - xa) / ((xb - xa) || 1) * pw, PY = (v) => t + ph - (v - ya) / ((yb - ya) || 1) * ph;
  const sx = niceStep(xb - xa, 5), sy = niceStep(yb - ya, 4);
  ctx.font = `600 ${Math.round(fs * 0.78)}px ui-monospace, Consolas, monospace`; ctx.lineWidth = 1; ctx.strokeStyle = "#1c2a3e"; ctx.fillStyle = "#7d8ba1";
  ctx.textAlign = "center"; ctx.textBaseline = "top";
  for (let v = Math.ceil(xa / sx - 1e-9) * sx; v <= xb + 1e-9; v += sx) { ctx.beginPath(); ctx.moveTo(PX(v), t); ctx.lineTo(PX(v), t + ph); ctx.stroke(); ctx.fillText(String(+v.toFixed(5)), PX(v), t + ph + fs * 0.3); }
  ctx.textAlign = "right"; ctx.textBaseline = "middle";
  for (let v = Math.ceil(ya / sy - 1e-9) * sy; v <= yb + 1e-9; v += sy) { ctx.beginPath(); ctx.moveTo(l, PY(v)); ctx.lineTo(l + pw, PY(v)); ctx.stroke(); ctx.fillText(String(+v.toFixed(5)), l - fs * 0.3, PY(v)); }
  ctx.strokeStyle = "#475569"; ctx.strokeRect(l, t, pw, ph);
  ctx.font = `800 ${fs}px Manrope, system-ui, sans-serif`; ctx.fillStyle = "#e2e8f0"; ctx.textAlign = "right"; ctx.textBaseline = "middle"; ctx.fillText(o.title || "", l + pw, t * 0.45);
  ctx.font = `700 ${Math.round(fs * 0.82)}px Manrope, system-ui, sans-serif`; ctx.fillStyle = "#94a3b8"; ctx.fillText(o.xl || "", l + pw, H - fs * 0.55);
  ctx.textAlign = "left"; ctx.fillText(o.yl || "", fs * 0.4, t * 0.45);
  ctx.save(); ctx.beginPath(); ctx.rect(l, t, pw, ph); ctx.clip();
  for (const s of o.ser || []) { const P = s.pts; if (!P || P.length < 2) continue; const k = Math.max(1, Math.ceil(P.length / 500));
    ctx.strokeStyle = s.c || "#38bdf8"; ctx.lineWidth = s.w || Math.max(2, fs * 0.16); ctx.lineJoin = "round"; ctx.beginPath();
    for (let i = 0; i < P.length; i += k) i ? ctx.lineTo(PX(P[i][0]), PY(P[i][1])) : ctx.moveTo(PX(P[0][0]), PY(P[0][1]));
    ctx.lineTo(PX(P[P.length - 1][0]), PY(P[P.length - 1][1])); ctx.stroke(); }
  for (const s of o.pts || []) { ctx.fillStyle = s.c || "#f472b6"; for (const [x, y] of s.pts) { ctx.beginPath(); ctx.arc(PX(x), PY(y), fs * 0.3, 0, 7); ctx.fill(); } }
  if (o.dot) { ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(PX(o.dot[0]), PY(o.dot[1]), fs * 0.36, 0, 7); ctx.fill(); }
  ctx.restore();
  ctx.font = `700 ${Math.round(fs * 0.86)}px ui-monospace, Consolas, monospace`; ctx.fillStyle = "#7dffb2"; ctx.textAlign = o.infoL ? "left" : "right";
  (o.info || []).forEach((s, i) => ctx.fillText(s, o.infoL ? l + fs * 0.5 : l + pw - fs * 0.4, t + fs * (0.95 + i * 1.12)));
}
// Хагарлын текстур: base(ctx,W,H) — суурь зураг, cracks:[{p:[[x,y],…], w, t0}] — d (0..1) хэмжээгээр зурна
function crackTex(X, W, H, base, cracks) {
  const cv = canvas(W, H), c = cv.getContext("2d"), t = ctex(X, cv), bc = canvas(W, H); base(bc.getContext("2d"), W, H);
  const R = { cv, t, d: -1, cracks, draw(d, force) { if (!force && Math.abs(d - R.d) < 0.015) return; R.d = d; c.drawImage(bc, 0, 0); c.lineCap = "round"; c.lineJoin = "round";
    for (const cr of R.cracks) { const f = clamp((d - cr.t0) / (1 - cr.t0), 0, 1), n = Math.floor(cr.p.length * f); if (n < 2) continue;
      c.strokeStyle = "rgba(25,22,20,.92)"; c.lineWidth = cr.w * (0.5 + f); c.beginPath(); for (let i = 0; i < n; i++) i ? c.lineTo(cr.p[i][0], cr.p[i][1]) : c.moveTo(cr.p[0][0], cr.p[0][1]); c.stroke(); }
    t.needsUpdate = true; } };
  R.draw(0, true); return R;
}
const crackPath = (r, x0, y0, x1, y1, n = 14, j = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, e = i && i < n; return [lerp(x0, x1, t) + (e ? (r() - 0.5) * j : 0), lerp(y0, y1, t) + (e ? (r() - 0.5) * j : 0)]; });
const speckle = (col, dots, seed = 7) => (c, W, H) => { const r = rng(seed); c.fillStyle = col; c.fillRect(0, 0, W, H); for (const [cc, n, s] of dots) { c.fillStyle = cc; for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, z = s * (0.4 + r()); c.beginPath(); c.ellipse(x, y, z, z * (0.6 + r() * 0.6), r() * 3, 0, 7); c.fill(); } } };

/* ---------- бүх нийтийн туршилтын машин (УТМ): хоёр багана, хөдлөх хөндлөвч, ачааны мэдрэгч ---------- */
function buildUTM(X, o = {}) {
  const T = X.T, mx = o.x ?? -2.3, hw = o.hw ?? 1.5, H = o.H ?? 8.4, g = new T.Group(); X.add(g, mx, 0, 0);
  const put = (m, x, y, z, p = g) => { m.position.set(x, y, z); p.add(m); return m; };
  const base = put(X.rbox(hw * 2 + 1.4, 1.25, 2.3, 0.12, "#e2e6ec", { r: 0.5 }), 0, 0, 0);
  put(X.box(hw * 2 + 0.8, 0.34, 0.03, "#1e293b"), 0, 0.52, 1.16);
  put(X.text((o.name || "УТМ") + " · " + (o.cap || "100 кН"), { w: 1.9, size: 44, color: "#e2e8f0" }), 0, 0.69, 1.185);
  for (const s of [-1, 1]) put(X.cyl(0.16, 0.16, H - 1.25, "#d7dce3", { m: 0.85, r: 0.18 }), s * hw, 1.25, 0);
  put(X.rbox(hw * 2 + 1.0, 0.8, 1.3, 0.1, "#e2e6ec", { r: 0.5 }), 0, H, 0);
  const xh = put(new T.Group(), 0, 6, 0);
  xh.add(X.rbox(hw * 2 + 0.72, 0.56, 1.05, 0.08, "#3d4858", { r: 0.45, m: 0.2 }));
  for (const s of [-1, 1]) put(X.cyl(0.27, 0.27, 0.66, "#222a35", { m: 0.4, r: 0.4 }), s * hw, -0.05, 0, xh);
  const cell = put(X.cyl(0.3, 0.3, 0.38, "#1f2937", { m: 0.5, r: 0.35 }), 0, -0.38, 0, xh);
  put(X.cyl(0.312, 0.312, 0.06, "#cbd5e1", { m: 0.8, r: 0.25 }), 0, -0.22, 0, xh);
  X.tag(base, "Туршилтын машин — " + (o.cap || "100 кН")); X.tag(xh, "Хөдлөх хөндлөвч"); X.tag(cell, "Ачааны мэдрэгч (тензо хэмжүүр)");
  return { g, xh, cell, mx, hw, H, top: 1.25, set(y) { xh.position.y = y; } };
}
// Хянагч (дэлгэцтэй) + компьютерын дэлгэц
function buildConsole(X, o = {}) {
  const ctl = X.device({ w: 2.2, h: 1.3, d: 1.1, color: "#eef2f7", label: o.label || "Хянагч", labelY: 0.24, screen: { w: 1.8, h: 0.7, y: 0.83, px: 400 } });
  X.add(ctl.g, o.cx ?? 1.0, 0, o.cz ?? 1.5, o.cr ?? -0.22); X.tag(ctl.g, o.tag || "Хянагч — ачаалал, шилжилтийн дэлгэц");
  const led = X.sphere(0.05, "#16a34a"); led.position.set(0.85, 0.24, 0.56); ctl.g.add(led);
  let mon = null;
  if (o.mon !== false) { mon = X.monitor({ w: o.mw || 4.0, h: o.mh || 2.5 }); X.add(mon.g, o.mx ?? 4.5, 0, o.mz ?? -1.2, o.mr ?? -0.42); X.tag(mon.g, o.mtag || "Компьютер — муруй бодит цагаар"); }
  return { ctl, scr: ctl.scr, mon, led, setLed(on) { led.material = X.mat(on ? "#22c55e" : "#14532d", on ? { e: "#22c55e", ei: 1.4 } : {}); } };
}
// Шаантаг хавчаар (up — дээд, адаптертай)
function wedgeGrip(X, up) {
  const g = new X.T.Group(), dark = "#2f3946";
  for (const s of [-1, 1]) { const j = X.rbox(0.36, 0.8, 0.7, 0.05, dark, { m: 0.5, r: 0.35 }); j.position.x = s * 0.21; g.add(j); }
  const pl = X.box(0.82, 0.12, 0.72, "#3b4552", { m: 0.5 }); pl.position.y = up ? 0.8 : -0.12; g.add(pl);
  const lev = X.cyl(0.04, 0.04, 0.5, "#111827"); lev.rotation.x = Math.PI / 2; lev.position.set(0.3, 0.55, 0.5); g.add(lev);
  if (up) { const a = X.cyl(0.13, 0.13, 0.2, "#9aa4b1", { m: 0.85, r: 0.3 }); a.position.y = 0.92; g.add(a); }
  return g;
}
// Хэв гажих дээж (хоёр хагас, уулзвар = хүзүү/хугарлын хавтгай): o {flat, rg, rG, th, Le, Ls, g2, rs, mat}
function buildBar(X, o) {
  const T = X.T, rs = o.flat ? 4 : o.rs || 22, Lh = o.Le + o.Ls + o.g2, prof = (u) => u <= o.g2 ? o.rg : o.rg + (o.rG - o.rg) * sstep(o.g2, o.g2 + Math.max(0.01, o.Ls), u);
  const mk = (top) => {
    const geo = new T.CylinderGeometry(1, 1, 1, rs, 44, false); if (o.flat) geo.rotateY(Math.PI / 4);
    const P = geo.attributes.position, n = P.count, U = new Float32Array(n), CX = new Float32Array(n), CZ = new Float32Array(n);
    for (let i = 0; i < n; i++) { const y = P.getY(i); U[i] = (top ? y + 0.5 : 0.5 - y) * Lh; CX[i] = P.getX(i); CZ[i] = P.getZ(i); }
    const m = new T.Mesh(geo, o.mat); m.frustumCulled = false; X.g.add(m); return { m, P, U, CX, CZ, s: top ? 1 : -1 };
  };
  const H = [mk(true), mk(false)];
  const B = { top: H[0].m, bot: H[1].m, Lh, o,
    shape(eu, ev, na, nw, draw) {
      for (const h of H) { const { P, U, CX, CZ, s } = h, a = P.array;
        for (let i = 0; i < U.length; i++) {
          const u = U[i], y = u <= o.g2 ? u * (1 + ev) : o.g2 * (1 + ev) + (u - o.g2);
          const lat = 1 - (1 - 1 / Math.sqrt(1 + eu)) * (1 - sstep(o.g2, o.g2 + Math.max(0.05, o.Ls), u));
          const nf = na > 0 ? (draw ? 1 - na * (1 - sstep(nw - 0.06, nw + 0.06, u)) : 1 - na * Math.exp(-((u / nw) ** 2))) : 1, r = prof(u) * lat * nf;
          a[i * 3] = o.flat ? Math.sign(CX[i]) * r : CX[i] * r; a[i * 3 + 1] = s * y; a[i * 3 + 2] = o.flat ? Math.sign(CZ[i]) * o.th * lat * nf : CZ[i] * r;
        }
        P.needsUpdate = true; if (!o.flat) h.m.geometry.computeVertexNormals();
      }
    },
    dispose() { for (const h of H) { X.g.remove(h.m); h.m.traverse((c) => c.geometry?.dispose()); } },
  };
  B.shape(0, 0, 0, 0.1, false);
  return B;
}
// Хугарлын ширхгүүд (нүүрстөрөгч хуванцар) — хагасын уулзвараас гарна
function fiberTuft(X, parent, dir, n = 14, r0 = 0.22) {
  const T = X.T, geo = new T.CylinderGeometry(1, 1, 1, 5, 1); geo.translate(0, -0.5 * dir, 0);
  const im = new T.InstancedMesh(geo, X.mat("#2b2f36", { r: 0.35, m: 0.3 }), n), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), r = rng(n * 31 + (dir > 0 ? 1 : 2));
  for (let i = 0; i < n; i++) { e.set((r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5); q.setFromEuler(e); m4.compose(new T.Vector3((r() - 0.5) * r0 * 1.6, 0, (r() - 0.5) * 0.05), q, new T.Vector3(0.012, 0.08 + r() * 0.28, 0.012)); im.setMatrixAt(i, m4); }
  im.visible = false; parent.add(im); return im;
}

/* ======================= tens — материалын механик туршилт ======================= */
// Инженерийн σ(ε): plat — урсалтын талбайтай ган, round — жигд урсалт (Al, Cu, хальс), brit — шугаман хэврэг, poly — хүйтэн татагдалттай полимер
function sigTen(m, e) {
  if (e <= 0) return 0;
  if (m.kind === "plat") {
    const eh = 1.07 * m.sy / m.E;
    if (e < eh) return m.E * e;
    if (e < eh + 0.002) return lerp(1.07 * m.sy, m.sy, (e - eh) / 0.002);
    if (e < m.eL) return m.sy * (1 + 0.005 * Math.sin(e * 2600));
    if (e < m.eu) return m.sy + (m.su - m.sy) * (1 - (1 - (e - m.eL) / (m.eu - m.eL)) ** 2.3);
    return m.su * (1 - (1 - m.sfr) * Math.min(1, (e - m.eu) / (m.ef - m.eu)) ** 1.8);
  }
  if (m.kind === "round") {
    const sp = 0.65 * m.sy, ep = sp / m.E;
    if (e < ep) return m.E * e;
    if (e < m.eu) return sp + (m.su - sp) * (1 - (1 - (e - ep) / (m.eu - ep)) ** m.nn);
    return m.su * (1 - (1 - m.sfr) * Math.min(1, (e - m.eu) / Math.max(1e-6, m.ef - m.eu)) ** 1.8);
  }
  if (m.kind === "brit") return m.E * e * (1 - m.nl * e / m.ef);
  const p = m.E * m.ey / m.sy, d0 = m.ey + 0.15, sd2 = m.sd * (1 + 0.025 * Math.max(0, m.eh - d0));
  if (e < m.ey) return m.sy * (1 - (1 - e / m.ey) ** p);
  if (e < d0) return m.sy - (m.sy - m.sd) * sstep(0, 1, (e - m.ey) / 0.15);
  if (e < m.eh) return m.sd * (1 + 0.025 * (e - d0));
  return sd2 + (m.sb - sd2) * ((e - m.eh) / Math.max(0.01, m.ef - m.eh)) ** 1.6;
}

/* ---------- tens.tension — суналтын туршилт ---------- */
function tTension(X, sub) {
  const S = ["polymer", "cfrp", "pla", "film", "rebar"].includes(sub) ? sub : "", T = X.T;
  const MET = {
    st3: { n: "Ст3 — бага нүүрстөрөгчит ган", s: "Ст3", kind: "plat", E: 200e3, sy: 250, su: 400, eu: 0.2, ef: 0.31, eL: 0.02, sfr: 0.74, Z: 0.62, col: "#9aa3ad", ref: "E ≈ 200 ГПа, σт ≈ 250 МПа, σб ≈ 400 МПа" },
    st45: { n: "Ган 45 — дунд нүүрстөрөгчит", s: "Ган 45", kind: "plat", E: 205e3, sy: 360, su: 610, eu: 0.13, ef: 0.19, eL: 0.012, sfr: 0.8, Z: 0.45, col: "#8a939e", ref: "E ≈ 205 ГПа, σт ≥ 355 МПа, σб ≥ 600 МПа" },
    al: { n: "Хөнгөн цагаан 6061-T6", s: "Al 6061", kind: "round", E: 69e3, sy: 276, su: 310, eu: 0.08, ef: 0.13, sfr: 0.85, Z: 0.38, col: "#d0d5dc", ref: "E ≈ 69 ГПа, σ₀.₂ ≈ 276 МПа, σб ≈ 310 МПа" },
    cu: { n: "Зэс М1 (зөөлрүүлсэн)", s: "Зэс", kind: "round", E: 117e3, sy: 70, su: 220, eu: 0.33, ef: 0.46, sfr: 0.68, Z: 0.72, col: "#c47c4b", ref: "E ≈ 117 ГПа, σ₀.₂ ≈ 70 МПа, σб ≈ 220 МПа" },
  };
  const POL = {
    hdpe: { n: "HDPE — их нягттай полиэтилен", s: "HDPE", kind: "poly", E: 1000, sy: 26, ey: 0.09, sd: 17, eh: 4, sb: 31, ef: 7, col: "#f1f5f9" },
    ldpe: { n: "LDPE — бага нягттай полиэтилен", s: "LDPE", kind: "poly", E: 220, sy: 10, ey: 0.16, sd: 9, eh: 2.5, sb: 14, ef: 5.5, col: "#e0f2fe" },
    pp: { n: "PP — полипропилен", s: "PP", kind: "poly", E: 1500, sy: 33, ey: 0.1, sd: 24, eh: 3.5, sb: 32, ef: 5, tgB: -10, col: "#fef3c7" },
    pvc: { n: "Хатуу ПВХ", s: "ПВХ", kind: "poly", E: 3000, sy: 50, ey: 0.04, sd: 38, eh: 0.35, sb: 46, ef: 0.6, col: "#cbd5e1" },
  };
  const FILM = {
    ldpe: { n: "LDPE хальс 50 мкм", s: "LDPE", h: 0.05, md: { kind: "poly", E: 200, sy: 10, ey: 0.12, sd: 9.6, eh: 1.2, sb: 22, ef: 4.6 }, td: { kind: "poly", E: 230, sy: 10.5, ey: 0.12, sd: 10, eh: 1.6, sb: 18, ef: 5.6 }, col: "#dbeafe" },
    bopp: { n: "BOPP хальс 25 мкм", s: "BOPP", h: 0.025, md: { kind: "round", E: 2000, sy: 60, su: 145, eu: 1.6, ef: 1.6, sfr: 1 }, td: { kind: "round", E: 3800, sy: 120, su: 255, eu: 0.6, ef: 0.6, sfr: 1 }, col: "#f1f5f9" },
    pet: { n: "PET хальс 12 мкм", s: "PET", h: 0.012, md: { kind: "round", E: 4200, sy: 100, su: 200, eu: 1.1, ef: 1.1, sfr: 1 }, td: { kind: "round", E: 4500, sy: 105, su: 230, eu: 0.9, ef: 0.9, sfr: 1 }, col: "#fefce8" },
  };
  const REB = {
    a240: { n: "A240 (A-I) — гөлгөр", s: "A240", sy: 250, su: 390, eu: 0.17, ef: 0.28, eL: 0.022, req: [235, 373, 25, 0] },
    a400: { n: "A400 (A-III) — хээтэй", s: "A400", sy: 415, su: 615, eu: 0.11, ef: 0.19, eL: 0.014, req: [390, 590, 14, 0] },
    a500: { n: "A500C — гагнагддаг", s: "A500C", sy: 535, su: 640, eu: 0.085, ef: 0.165, eL: 0.01, req: [500, 600, 14, 1.08] },
  };
  const speed = (min, max, step, v) => ({ k: "v", n: "Хөндлөвчийн хурд", u: "мм/мин", min, max, step, v });
  const PAR = {
    "": [{ k: "mat", n: "Материал", opts: opts(MET), v: "st3" }, { k: "d0", n: "Дээжийн диаметр d₀", u: "мм", min: 6, max: 12, step: 1, v: 10 }, speed(1, 20, 1, 5)],
    polymer: [{ k: "mat", n: "Полимер", opts: opts(POL), v: "hdpe" }, { k: "temp", n: "Температур", u: "°C", min: -20, max: 80, step: 5, v: 23 }, speed(5, 100, 5, 50)],
    cfrp: [{ k: "lay", n: "Давхаргын бүтэц", opts: [["ud", "Нэг чиглэлт 0°"], ["wov", "Нэхмэл 0/90°"], ["qi", "Квази-изотроп [0/±45/90]"], ["t90", "Нэг чиглэлт 90° (хөндлөн)"]], v: "ud" }, { k: "vf", n: "Ширхгийн эзлэх хувь V_f", u: "%", min: 40, max: 65, step: 1, v: 60 }, speed(1, 5, 0.5, 2)],
    pla: [{ k: "infill", n: "Дүүргэлт", u: "%", min: 20, max: 100, step: 5, v: 100 }, { k: "orient", n: "Хэвлэх чиглэл", opts: [["xy", "Хэвтээ (XY)"], ["edge", "Ирмэгээр босгосон"], ["z", "Босоо (Z — давхарга хөндлөн)"]], v: "xy" }, speed(1, 10, 1, 5)],
    film: [{ k: "mat", n: "Хальс", opts: opts(FILM), v: "ldpe" }, { k: "dir", n: "Зүссэн чиглэл", opts: [["md", "Машины чиглэл (MD)"], ["td", "Хөндлөн чиглэл (TD)"]], v: "md" }, speed(50, 500, 50, 500)],
    rebar: [{ k: "grade", n: "Арматурын анги", opts: opts(REB), v: "a500" }, { k: "d", n: "Диаметр", opts: [["10", "Ø10 мм"], ["12", "Ø12 мм"], ["16", "Ø16 мм"], ["20", "Ø20 мм"], ["25", "Ø25 мм"]], v: "16" }, speed(2, 20, 1, 10)],
  }[S];
  const V0 = PAR[2].v;
  function makeMat() {
    const p = X.p, vk = Math.log10(p.v / V0); let m, shape, b = 0, h = 0, d = 0, L0 = 50, rm;
    if (S === "") { m = { ...MET[p.mat] }; d = p.d0; L0 = 5 * d; shape = "round"; rm = 0.015; }
    else if (S === "rebar") { m = { kind: "plat", E: 200e3, sfr: 0.78, Z: 0.52, col: "#5b4636", ...REB[p.grade] }; d = +p.d; L0 = 5 * d; shape = "bar"; rm = 0.015; }
    else if (S === "polymer") { const B = POL[p.mat], t0 = p.temp, f = clamp(1 - 0.011 * (t0 - 23), 0.25, 1.7);
      m = { ...B, E: B.E * f ** 1.3, sy: B.sy * f, sd: B.sd * f, sb: B.sb * f ** 0.6, ef: B.ef / Math.sqrt(f) };
      if (B.tgB != null && t0 <= B.tgB) { m.ef = m.ey * 1.04; m.cold = true; }
      if (p.mat === "pvc" && t0 >= 70) { m.E *= 0.25; m.sy *= 0.3; m.sd *= 0.3; m.sb *= 0.4; m.ef *= 3; m.eh *= 3; }
      shape = "dog"; b = 10; h = 4; rm = 0.05; }
    else if (S === "pla") { const inf = p.infill / 100, of = { xy: [1, 1, 0.25], edge: [0.93, 0.97, 0.22], z: [0.55, 0.92, 0.1] }[p.orient];
      m = { s: "PLA", kind: "brit", E: 3300 * (0.45 + 0.55 * inf) * of[1], su: 58 * (0.35 + 0.65 * inf) * of[0], nl: of[2], col: "#f97316" }; shape = "dog"; b = 10; h = 4; rm = 0.03; }
    else if (S === "cfrp") { const vf = p.vf / 100, E1 = vf * 230e3 + (1 - vf) * 3500, s1 = vf * 2600, LY = { ud: [1, 1, 0.03], wov: [0.47, 0.45, 0.08], qi: [0.38, 0.38, 0.1] }[p.lay];
      m = p.lay === "t90" ? { kind: "brit", E: 1 / (vf / 15e3 + (1 - vf) / 3500), su: 48 * (1.15 - 0.3 * vf), nl: 0.15 } : { kind: "brit", E: E1 * LY[0], su: s1 * LY[1], nl: LY[2] };
      m.s = "НХП " + { ud: "0°", wov: "0/90°", qi: "КИ", t90: "90°" }[p.lay]; m.col = "#23272d"; m.fib = p.lay !== "t90"; shape = "strip"; b = 15; h = p.lay === "t90" ? 2 : 1.2; rm = 0.01; }
    else { const F = FILM[p.mat]; m = { ...F[p.dir], col: F.col, s: F.s + " " + p.dir.toUpperCase() }; shape = "film"; b = 15; h = F.h; rm = 0.03; }
    const rf = 1 + rm * vk, k = 1 + X.noise(m.kind === "brit" ? 0.045 : 0.015);
    for (const q of ["sy", "su", "sd", "sb"]) if (m[q]) m[q] *= rf * k;
    m.E *= 1 + X.noise(0.01);
    if (m.kind === "brit") m.ef = m.su / (m.E * (1 - m.nl)); else if (!m.cold) m.ef *= 1 + X.noise(0.035);
    if (m.kind === "round") { const sp = 0.65 * m.sy, ep = sp / m.E, r = (m.sy - sp) / (m.su - sp), t02 = (m.sy / m.E + 0.002 - ep) / (m.eu - ep); m.nn = Math.max(1.5, Math.log(1 - r) / Math.log(1 - t02)); if (m.eu >= m.ef) m.eu = m.ef * 1.0001; }
    m.A0 = shape === "round" || shape === "bar" ? Math.PI * d * d / 4 : b * h; m.L0 = L0; m.shape = shape; m.d = d; m.b = b; m.h = h;
    m.SU = Math.max(m.su || 0, (m.sy || 0) * 1.07, m.sb || 0);
    m.ey = m.kind === "poly" ? m.ey : m.kind === "brit" ? m.ef : m.sy / m.E;
    m.neck = m.kind === "poly" ? (m.cold ? "none" : "draw") : m.kind === "brit" || m.eu >= m.ef ? "none" : "loc";
    m.na = m.neck === "draw" ? clamp((m.sy - m.sd) / m.sy * 2.5, 0.1, 0.42) : m.neck === "loc" ? 1 - Math.sqrt(1 - (m.Z || 0.4)) : 0;
    return m;
  }
  const VIS = {
    round: () => ({ rg: 0.12, rG: 0.2, Le: 0.55, Ls: 0.25, g2: 0.55, rs: 22 }),
    bar: (m) => ({ rg: 0.07 + 0.0045 * m.d, rG: 0.07 + 0.0045 * m.d, Le: 0.55, Ls: 0.02, g2: 0.78, rs: 12 }),
    dog: () => ({ flat: true, rg: 0.17, rG: 0.32, th: 0.07, Le: 0.55, Ls: 0.25, g2: 0.55 }),
    strip: (m) => ({ flat: true, rg: 0.27, rG: 0.27, th: m.h > 1.5 ? 0.05 : 0.032, Le: 0.55, Ls: 0.02, g2: 0.78 }),
    film: () => ({ flat: true, rg: 0.3, rG: 0.3, th: 0.006, Le: 0.55, Ls: 0.02, g2: 0.78 }),
  };
  const vis = (e) => Math.min(2, e < 0.3 ? e : 0.3 + (e - 0.3) * 0.27);

  /* ---- 3D ---- */
  const cap = { "": "100 кН", polymer: "5 кН", cfrp: "100 кН", pla: "5 кН", film: "500 Н", rebar: "600 кН" }[S];
  const U = buildUTM(X, { cap }), yB = 1.75;
  X.add(X.cyl(0.24, 0.3, 0.35, "#2f3946", { m: 0.5 }), U.mx, 1.25, 0);
  const gL = X.add(wedgeGrip(X, false), U.mx, 1.6, 0), gU = X.add(wedgeGrip(X, true), U.mx, 4, 0);
  X.tag(gL, "Доод шаантаг хавчаар"); X.tag(gU, "Дээд шаантаг хавчаар");
  const ext = new T.Group(); X.add(ext, U.mx, 3, 0.05);
  const eb = X.box(0.1, 0.72, 0.16, "#e5e7eb", { r: 0.4 }); eb.position.set(0, -0.36, 0); ext.add(eb);
  for (const s of [-1, 1]) { const a = X.box(0.2, 0.035, 0.05, "#334155", { m: 0.5 }); a.position.set(-0.11, s * 0.3, 0); ext.add(a); }
  X.tag(ext, "Экстензометр — суналтыг L₀ хэмжүүрийн уртад хэмжинэ");
  const con = buildConsole(X, { label: "Хянагч", mtag: "Компьютер — σ–ε муруй бодит цагаар" });
  const anchor = new T.Object3D(); X.g.add(anchor);
  X.label("Дээж", anchor); X.label("σ–ε муруй", [4.5, 4.1, -1.0]);
  const lblF = X.label("", U.cell, { cls: "big" });

  /* ---- төлөв ---- */
  let m, B = null, tuft = [], eps = 0, sig = 0, run = false, broke = false, tReal = 0, DE = [], DS = [], lastP = [0, 0], extra = 0, extraT = 0, recoil = 0;
  let Jb = 0, topB = 0, res = null, prev = [], cur = [], scrT = 1, extOn = true, shapeE = -1, nSpec = 0, stage = 0;
  function newSpecimen(keep) {
    B?.dispose(); m = makeMat(); nSpec++;
    const v = VIS[m.shape](m), metal = S === "" || S === "rebar";
    const mt = m.shape === "film" ? X.mat(m.col, { op: 0.72, side: 2, r: 0.2 }) : X.mat(m.col, { m: metal ? 0.75 : 0.05, r: metal ? 0.33 : 0.42, flat: !!v.flat || m.shape === "bar" });
    B = buildBar(X, { ...v, mat: mt });
    tuft = m.fib ? [fiberTuft(X, B.top, 1, 16, v.rg), fiberTuft(X, B.bot, -1, 16, v.rg)] : [];
    eps = sig = tReal = extra = extraT = recoil = 0; broke = run = false; DE = []; DS = []; res = null; extOn = true; shapeE = -1; stage = 0;
    ext.visible = true; ext.position.x = U.mx + v.rg + 0.17;
    if (keep && cur.length > 2) { prev = cur; X.plotSet(1, prev); }
    cur = [[0, 0]]; lastP = [0, 0]; X.plotSet(0, cur.slice());
    X.act("run", { n: "Эхлүүлэх", icon: "play", on: false, disabled: false }); X.result(null); con.setLed(false); render(0);
  }
  const TT = () => 16 * (V0 / X.p.v) ** 0.3;
  function step(h) {
    const slow = m.kind === "brit" ? 1 : clamp(1.3 * m.ey * TT() / (1.5 * m.ef), 0.03, 1), de = m.ef / TT() * (eps < 1.3 * m.ey ? slow : 1) * h;
    eps += de; tReal += de * m.L0 / (X.p.v / 60);
    if (eps >= m.ef) return fracture();
    sig = sigTen(m, eps) * (1 + X.noise(0.0012)) + X.noise(m.SU * 0.0008);
    DE.push(eps + X.noise(2e-6)); DS.push(sig);
    if (Math.abs(eps - lastP[0]) > m.ef / 320 || Math.abs(sig - lastP[1]) > m.SU / 60) { lastP = [eps, sig]; const pt = [+(eps * 100).toFixed(4), +sig.toFixed(2)]; cur.push(pt); X.plot(0, pt[0], pt[1]); }
    if (stage < 3 && (eps > 1.2 * m.ey || sig > 0.75 * m.SU)) { stage = 3; X.step(3); }
    if (extOn && m.kind !== "brit" && eps > Math.min(0.03, m.ef * 0.4)) { extOn = false; ext.visible = false; X.note("Экстензометрийг авлаа — цааш хөндлөвчийн шилжилтээр хэмжинэ"); }
  }
  function fracture() {
    Jb = jun(); topB = Jb + B.Lh + B.o.g2 * vis(eps); broke = true; recoil = m.kind === "brit" ? 0.1 : 0.05;
    const e100 = +(eps * 100).toFixed(4); X.plot(0, e100, +sig.toFixed(2)); X.plot(0, e100, 0); cur.push([e100, sig], [e100, 0]); sig = 0;
    tuft.forEach((t) => (t.visible = true)); ext.visible = false; res = analyse(); X.result(res.html); X.note("💥 Дээж тасарлаа!"); X.step(3); X.sync();
  }
  function analyse() {
    const n = DE.length; let iM = 0; for (let i = 1; i < n; i++) if (DS[i] > DS[iM]) iM = i;
    const su = DS[iM], fit = [];
    for (let i = 0; i < n; i++) {
      if (m.kind === "plat" && DE[i] < 0.95 * m.ey && DS[i] > 0.1 * m.sy && DS[i] < 0.6 * m.sy) fit.push([DE[i], DS[i]]);
      else if (m.kind === "round" && DS[i] > 0.1 * m.sy && DS[i] < 0.55 * m.sy && DE[i] < m.ey) fit.push([DE[i], DS[i]]);
      else if ((m.kind === "poly" || m.kind === "brit") && DE[i] >= 0.0005 && DE[i] <= 0.0025) fit.push([DE[i], DS[i]]);
    }
    const f = X.linfit(fit), E = f ? f.a : m.E;
    let sy = null, syH = null;
    if (m.kind === "plat") { let iH = 0; for (let i = 1; i < n; i++) { if (DS[i] > DS[iH]) iH = i; else if (DS[i] < DS[iH] * 0.96) break; } syH = DS[iH];
      const pl = []; for (let i = iH; i < n && DE[i] < m.eL; i++) if (DE[i] > DE[iH] + 0.003) pl.push(DS[i]); sy = pl.length ? mean(pl) : syH; }
    else if (m.kind === "round") { for (let i = 0; i < n; i++) if (DE[i] > 0.0025 && DS[i] <= E * (DE[i] - 0.002)) { sy = DS[i]; break; } }
    else if (m.kind === "poly") { let iy = 0; for (let i = 1; i < n && DE[i] < m.ey * 1.6; i++) if (DS[i] > DS[iy]) iy = i; sy = DS[iy]; }
    const sLast = DS[n - 1] || 0, elong = (m.kind === "poly" || m.kind === "brit" || m.neck === "none" ? eps : eps - sLast / E) * 100, Agt = DE[iM] * 100;
    const Z = m.neck === "loc" ? (1 - (1 - m.na) ** 2) * 100 : null, Eg = E / 1000, FM = su * m.A0;
    const lab = m.s + (m.shape === "round" || m.shape === "bar" ? ` Ø${m.d}` : "");
    let html;
    if (S === "" || S === "rebar") {
      html = `E = <b>${Eg.toFixed(0)} ГПа</b>, ${m.kind === "plat" ? `σт = <b>${sy.toFixed(0)} МПа</b> (дээд ${syH.toFixed(0)})` : `σ₀.₂ = <b>${(sy || 0).toFixed(0)} МПа</b>`}, σб = <b>${su.toFixed(0)} МПа</b> (F<sub>max</sub> = ${fmtF(FM)}), δ = <b>${elong.toFixed(1)}%</b>, Z = ${Z.toFixed(0)}% → уян хатан хугарал (аяга–конус).`;
      if (S === "") html += ` Лавлах: ${m.ref}.`;
      else { const q = m.req, ok = [sy >= q[0], su >= q[1], elong >= q[2], !q[3] || su / sy >= q[3]], all = ok.every(Boolean);
        html += ` ${m.s} шаардлага: σт ≥ ${q[0]} ${ok[0] ? "✓" : "✗"}, σв ≥ ${q[1]} ${ok[1] ? "✓" : "✗"}, δ₅ ≥ ${q[2]}% ${ok[2] ? "✓" : "✗"}${q[3] ? `, σв/σт = ${(su / sy).toFixed(2)} ≥ ${q[3]} ${ok[3] ? "✓" : "✗"}` : ""} → <b>${all ? "ТЭНЦСЭН" : "ТЭНЦЭЭГҮЙ"}</b>; A<sub>gt</sub> = ${Agt.toFixed(1)}%.`; }
    } else if (m.kind === "poly") html = m.cold ? `Шилжилтийн температураас доош (${X.p.temp} °C) PP хэврэг болж урсах хязгаартаа <b>σ = ${su.toFixed(1)} МПа, ε = ${elong.toFixed(1)}%</b>-д хугарлаа — хүйтэн татагдалт үүссэнгүй.`
      : `E = <b>${(Eg).toFixed(2)} ГПа</b> (ε 0.05–0.25% хөвч), урсах хязгаар σт = <b>${sy.toFixed(1)} МПа</b>, тасрах үеийн суналт ε<sub>б</sub> = <b>${elong.toFixed(0)}%</b>, σ<sub>max</sub> = ${su.toFixed(1)} МПа — хүзүү үүсч, дээжийн уртаар тархах <b>хүйтэн татагдалт</b> ажиглагдлаа.`;
    else if (m.kind === "brit") html = `E = <b>${Eg.toFixed(Eg < 10 ? 2 : 0)} ГПа</b>, бат бэхийн хязгаар σб = <b>${su.toFixed(0)} МПа</b>, тасрах суналт ${elong.toFixed(2)}% — шугаман, <b>хэврэг хугарал</b>${S === "cfrp" ? (m.fib ? " (ширхэг тасарч сойз хэлбэрийн хугарал)" : " (матриц хөндлөн хагарсан)") : ` (дүүргэлт ${X.p.infill}%, ${X.p.orient === "z" ? "давхаргын наалдац сул — босоо чиглэл хамгийн сул" : "давхарга ачааны дагуу"})`}.`;
    else html = `σб = <b>${su.toFixed(0)} МПа</b> (F<sub>max</sub> = ${fmtF(FM)}), тасрах үеийн суналт <b>${elong.toFixed(0)}%</b>${sy ? `, σ₀.₂/σт = ${sy.toFixed(0)} МПа` : ""}, E = ${Eg.toFixed(2)} ГПа — ${X.p.dir === "md" ? "машины чиглэлд" : "хөндлөн чиглэлд"} зүссэн хальс.`;
    return { E: Eg, sy, su, elong, Z, html, row: [lab, +Eg.toFixed(Eg < 10 ? 2 : 0), sy ? +sy.toFixed(1) : "—", +su.toFixed(1), +elong.toFixed(1)] };
  }
  const jun = () => yB + B.Lh + B.o.g2 * vis(eps);
  const topEnd = () => broke ? topB + extra : jun() + B.Lh + B.o.g2 * vis(eps);
  function render(dt) {
    if (!broke && Math.abs(eps - shapeE) > 1e-4) { shapeE = eps;
      const eu = m.neck === "draw" ? Math.min(eps, m.ey) * 0.5 : m.neck === "loc" ? Math.min(eps, m.eu) : Math.min(eps, m.ef) * 0.4;
      const na = m.neck === "loc" ? m.na * clamp((eps - m.eu) / (m.ef - m.eu), 0, 1) ** 1.2 : m.neck === "draw" ? m.na * sstep(m.ey, m.ey + 0.15, eps) : 0;
      const nw = m.neck === "draw" ? Math.min(B.o.g2 + 0.1, 0.06 + (B.o.g2 + 0.04) * clamp((eps - m.ey) / Math.max(0.05, m.eh - m.ey), 0, 1)) : 0.16;
      B.shape(eu, vis(eps), na, nw, m.neck === "draw"); }
    const J = broke ? Jb : jun(), te = topEnd();
    recoil *= Math.exp(-(dt || 0) * 8);
    B.bot.position.set(U.mx, J, 0); B.top.position.set(U.mx, broke ? Jb + extra + recoil : J, 0);
    gU.position.y = te - 0.65 + (broke ? recoil : 0); U.set(gU.position.y + 1.12 + 0.38); ext.position.y = J + 0.36; anchor.position.set(U.mx + 0.55, J + 0.25, 0.3);
  }
  function screens() {
    const F = sig * m.A0, dl = eps * m.L0, s = Math.floor(tReal);
    con.scr.set([`F  ${fmtF(F)}`, `Δl ${dl.toFixed(dl < 10 ? 3 : 1)} мм`, `${run ? "▶" : broke ? "✕" : "■"} ${X.p.v} мм/мин  ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`]);
    lblF.set(`F = ${fmtF(F)}`);
    const M = con.mon; scope(M.ctx, M.W, M.H, { title: "σ–ε муруй · " + m.s, xl: "ε, %", yl: "σ, МПа", xr: [0, m.ef * 100 * 1.06], yr: [0, m.SU * 1.18],
      ser: [{ pts: prev, c: "#64748b" }, { pts: cur, c: "#38bdf8" }], dot: broke ? null : [eps * 100, sig], info: [`σ = ${sig.toFixed(1)} МПа`, `ε = ${(eps * 100).toFixed(eps < 0.1 ? 3 : 1)} %`] }); M.refresh();
  }

  const KIT = { "": "Дугуй дээж (ГОСТ 1497, L₀ = 5d₀)", polymer: "Дамбель дээж ISO 527-2 1A (10×4 мм)", cfrp: "Тууз дээж ASTM D3039 (15 мм, табтай)", pla: "3D хэвлэсэн дамбель ISO 527-2 1A", film: "Хальсан тууз 15 мм (ISO 527-3)", rebar: "Арматурын саваа (L₀ = 5d)" }[S];
  const TH = {
    "": "<p><b>Хүчдэл</b> σ = F/A₀, <b>харьцангуй суналт</b> ε = Δl/L₀. Уян харимхай мужид Хукийн хууль: <b>σ = E·ε</b>.</p><p>Бага нүүрстөрөгчит ган урсалтын <b>талбайтай</b> (дээд ба доод урсах хязгаар, Людерсийн зурвас); Al, Cu-д тод талбай байхгүй тул 0.2% үлдэгдэл суналтын шугамаар <b>σ₀.₂</b> тодорхойлно. <b>σб = F<sub>max</sub>/A₀</b> — бат бэхийн хязгаар; дараа нь <b>хүзүүлэлт</b> эхэлж, хүчдэл буурна.</p><p>Тасарсны дараах суналт <b>δ = (L<sub>к</sub> − L₀)/L₀·100%</b>, хөндлөн огтлолын нарийсалт <b>Z = (A₀ − A<sub>к</sub>)/A₀·100%</b>.</p>",
    rebar: "<p>σ = F/A<sub>н</sub> (нэрлэсэн огтлол A = πd²/4), ε = Δl/L₀, L₀ = 5d. Уян мужид σ = E·ε (E ≈ 200 ГПа).</p><p>Арматурт шаардлага: урсах хязгаар <b>σт</b>, түр эсэргүүцэл <b>σв</b>, тасарсны дараах суналт <b>δ₅</b>, хамгийн их ачаалал дахь бүрэн суналт <b>A<sub>gt</sub></b>, хувийн харьцаа <b>σв/σт</b> (газар хөдлөлтөд тэсвэртэй байдлыг илэрхийлнэ).</p>",
    polymer: "<p>Полимерын σ–ε муруй хурд ба температураас хүчтэй хамаарна (вязко-уян). Урсах цэгт (σт) хүзүү үүсч, хүчдэл бууран <b>хүйтэн татагдалт</b> — хүзүү дээжийн уртаар тархаж, молекул гинжүүд чиглэлд жигдэрнэ; эцэст нь <b>бэхжилт</b> үүсч тасарна.</p><p>Модуль E-г ε = 0.05–0.25%-ийн хөвчөөр (ISO 527): <b>E = (σ₂ − σ₁)/(ε₂ − ε₁)</b>. Шилжилтийн температураас (T<sub>g</sub>) доош PP хэврэг болдог.</p>",
    cfrp: "<p>Холимог материалын модуль — <b>холимгийн дүрэм</b>: E₁ = V<sub>f</sub>E<sub>f</sub> + (1 − V<sub>f</sub>)E<sub>m</sub> (ширхгийн дагуу), E₂ = 1/(V<sub>f</sub>/E<sub>f2</sub> + V<sub>m</sub>/E<sub>m</sub>) (хөндлөн).</p><p>Нүүрстөрөгч хуванцар бараг <b>шугаман-хэврэг</b>: урсах хязгааргүй, σб = F<sub>max</sub>/A. Давхаргын бүтэц (0°, 0/90°, квази-изотроп, 90°) модуль ба бат бэхийг хэдэн арав дахин өөрчилнө.</p>",
    pla: "<p>3D хэвлэсэн PLA-ийн бат бэх дүүргэлт ба давхаргын чиглэлээс хамаарна: ачаа давхаргын дагуу (XY, ирмэг) бол ширхэгүүд, хөндлөн (Z) бол давхарга хоорондын <b>наалдац</b> ачааг даана — хамгийн сул.</p><p>σб = F<sub>max</sub>/A₀; хатуу PLA ≈ 50–60 МПа, E ≈ 3–3.5 ГПа, тасрах суналт 2–5%.</p>",
    film: "<p>Савлагааны хальсны суналтын туршилт (ISO 527-3, ASTM D882): σб = F<sub>max</sub>/(b·h), тасрах үеийн суналт ε<sub>б</sub> = ΔL/L₀·100%.</p><p>Чиглүүлсэн хальс (BOPP, PET) <b>анизотроп</b>: машины (MD) ба хөндлөн (TD) чиглэлд бат бэх, суналт ялгаатай. LDPE уян, их сунадаг.</p>",
  }[S];
  return {
    title: { "": "Металлын суналтын туршилт", polymer: "Полимерын суналтын туршилт", cfrp: "Нүүрстөрөгч хуванцрын суналт", pla: "3D хэвлэсэн PLA-ийн суналт", film: "Савлагааны хальсны суналт", rebar: "Барилгын арматурын суналт" }[S] + " (σ–ε муруй)",
    goal: { "": "Металлын дээжийг тасартал сунгаж σ–ε муруй байгуулах; уян харимхайн модуль E, урсах хязгаар σт (σ₀.₂), бат бэхийн хязгаар σб, суналт δ, нарийсалт Z-ийг тодорхойлох.", polymer: "Полимерын урсах хязгаар, модуль, тасрах үеийн суналтыг хэмжиж, температур ба хурдны нөлөөг судлах.", cfrp: "Давхаргын бүтэц ба ширхгийн эзлэх хувиас хамааран нүүрстөрөгч хуванцрын E, σб-г тодорхойлж, холимгийн дүрэмтэй харьцуулах.", pla: "Дүүргэлт ба хэвлэх чиглэл 3D хэвлэсэн эдлэлийн бат бэхэд хэрхэн нөлөөлөхийг тодорхойлох.", film: "Савлагааны хальсны бат бэх (МПа), тасрах суналт (%)-ыг MD/TD чиглэлд хэмжиж харьцуулах.", rebar: "Арматурын урсах хязгаар, түр эсэргүүцэл, суналтыг тодорхойлж стандартын ангид тэнцэх эсэхийг шалгах." }[S],
    kit: [`Бүх нийтийн туршилтын машин (${cap})`, "Ачааны мэдрэгч, хянагч, компьютер", "Шаантаг хавчаар", "Экстензометр", "Штангенциркуль, микрометр", KIT],
    theory: TH,
    safety: "Туршилтын үед машины хамгаалалтын хаалтыг хааж, хавчаарын хооронд гар оруулахгүй. Хэврэг дээж (нүүрстөрөгч хуванцар, PLA) тасрахад хэлтэрхий үсэрнэ — хамгаалалтын шил зүүнэ.",
    steps: ["Дээжийн хэмжээг (d₀ эсвэл b×h, L₀) хэмжиж, хавчаарт босоо хавчина (бэлэн)", "Экстензометр зүүж, ачааны мэдрэгчийг тэглэнэ (бэлэн)", "«Эхлүүлэх» — хөндлөвч тогтмол хурдаар дээшилж дээжийг сунгана", "Уян мужийг, урсалт, бэхжилт, хүзүүлэлтийг σ–ε муруйгаас ажиглана", "Тасарсны дараа E, σт, σб, δ-г уншиж «Бүртгэх»", "Өөр материал/нөхцөлөөр «Шинэ дээж» туршиж харьцуулна"],
    params: PAR,
    actions: [{ k: "run", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "new", n: "Шинэ дээж", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "ε, %", y: "σ, МПа", type: "line", series: [{ n: "Одоогийн дээж", c: "#2563eb" }, { n: "Өмнөх дээж", c: "#94a3b8" }] },
    cols: ["Дээж", "E, ГПа", S === "" || S === "rebar" ? "σт, МПа" : "σт/σ₀.₂, МПа", "σб, МПа", S === "film" || S === "polymer" ? "ε_б, %" : "δ, %"],
    view: { pos: [3.4, 6.4, 16], target: [-0.6, 4.0, 0] },
    reset() { X.plotClear(); prev = []; cur = []; newSpecimen(false); X.step(0); X.step(1); },
    onParam(k) { if (k === "v" && run) return; newSpecimen(true); },
    onAction(k) {
      if (k === "run") { if (broke) return X.note("Дээж тасарсан — «Шинэ дээж» дарна уу", true); run = !run; X.act("run", { n: run ? "Зогсоох" : "Үргэлжлүүлэх", icon: run ? "pause" : "play", on: run }); con.setLed(run); if (run) X.step(2); }
      else if (k === "new") newSpecimen(true);
      else if (k === "rec") {
        if (res) X.row(res.row);
        else { let mx = 0; for (const s of DS) mx = Math.max(mx, s); X.row([m.s + " (явцад)", "—", "—", +mx.toFixed(1), +(eps * 100).toFixed(2)]); }
        X.step(4); if (X.rows.length >= 2) X.step(5);
      }
    },
    tick(dt) {
      if (run && !broke) for (let i = 0; i < 6; i++) { step(dt / 6); if (broke) break; }
      else if (run && broke) { extra += dt * 0.22; extraT += dt; if (extraT > 0.9) { run = false; X.act("run", { n: "Эхлүүлэх", icon: "play", on: false }); con.setLed(false); } }
      render(dt); scrT += dt; if (scrT > 0.1) { scrT = 0; screens(); }
    },
    read: () => [["F", fmtF(sig * m.A0)], ["Δl", (eps * m.L0).toFixed(eps * m.L0 < 10 ? 3 : 1), "мм"], ["σ", sig.toFixed(1), "МПа"], ["ε", (eps * 100).toFixed(eps < 0.1 ? 3 : 1), "%"], ["Төлөв", broke ? "тасарсан" : run ? (stage >= 3 ? "урсалт/бэхжилт" : "уян муж") : "бэлэн"]],
    busy: () => run && !broke,
    snap: () => ({ e: +eps.toFixed(6), b: broke, r: run }),
    load(s) { if (!s) return; if (!broke && s.b) { eps = s.e; render(0); fracture(); } else if (!s.b) { eps = s.e || 0; sig = sigTen(m, eps); } run = !!s.r && !broke; },
  };
}

/* ---------- tens.comp — шахалтын туршилт ---------- */
function tComp(X, sub) {
  const S = ["rock", "mortar", "brick"].includes(sub) ? sub : "concrete", T = X.T;
  const CLS = { c20: { n: "C20/25", f: 25 }, c25: { n: "C25/30", f: 30 }, c30: { n: "C30/37", f: 37 }, c35: { n: "C35/45", f: 45 }, c40: { n: "C40/50", f: 50 } };
  const ROCK = { gr: { n: "Боржин", mu: 170, sd: 35, lo: 100, hi: 250, MR: 420, wet: 0.9, col: "#bdb6ae" }, ss: { n: "Элсэн чулуу", mu: 75, sd: 35, lo: 20, hi: 170, MR: 280, wet: 0.65, col: "#c9a77c" },
    ls: { n: "Шохойн чулуу", mu: 90, sd: 30, lo: 40, hi: 180, MR: 520, wet: 0.85, col: "#dcd6c6" }, bs: { n: "Базальт", mu: 210, sd: 40, lo: 120, hi: 300, MR: 380, wet: 0.92, col: "#4a4d52" } };
  const CEM = { c32: { n: "ЦЕМ I 32.5N", c: 32.5, f: 43 }, c42: { n: "ЦЕМ I 42.5N", c: 42.5, f: 53 }, c52: { n: "ЦЕМ I 52.5N", c: 52.5, f: 62 } };
  const BRK = { full: { n: "Шатаасан шавар тоосго (бүтэн)", f: 18, cv: 0.13, col: "#b4532a" }, hollow: { n: "Хөндийтэй шавар тоосго", f: 12, cv: 0.15, col: "#c4683a" }, sil: { n: "Силикат тоосго", f: 16, cv: 0.1, col: "#e4e0d5" }, klink: { n: "Клинкер тоосго", f: 30, cv: 0.12, col: "#7c2d12" } };
  const beta = (t, s = 0.25) => Math.exp(s * (1 - Math.sqrt(28 / t)));
  const PAR = {
    concrete: [{ k: "cls", n: "Бетоны анги", opts: opts(CLS), v: "c25" }, { k: "age", n: "Нас", opts: [["3", "3 хоног"], ["7", "7 хоног"], ["14", "14 хоног"], ["28", "28 хоног"]], v: "28" }, { k: "cap", n: "Дээжийн гадаргуу тэгш (өнгөлсөн)", bool: true, v: true }],
    rock: [{ k: "rock", n: "Чулуулаг", opts: opts(ROCK), v: "gr" }, { k: "ld", n: "Дээжийн харьцаа L/D", opts: [["2.5", "2.5 (ISRM)"], ["2", "2.0 (ASTM)"], ["1", "1.0 (богино)"]], v: "2.5" }, { k: "wet", n: "Усаар ханасан", bool: true, v: false }],
    mortar: [{ k: "cem", n: "Цемент", opts: opts(CEM), v: "c42" }, { k: "wc", n: "Ус/цементийн харьцаа W/C", min: 0.35, max: 0.65, step: 0.05, v: 0.5 }, { k: "age", n: "Нас", opts: [["2", "2 хоног"], ["7", "7 хоног"], ["28", "28 хоног"]], v: "28" }],
    brick: [{ k: "brk", n: "Тоосгоны төрөл", opts: opts(BRK), v: "full" }, { k: "wet", n: "Усанд 48 цаг дэвтээсэн", bool: true, v: false }],
  }[S];
  const DIM = { concrete: { w: 1.3, h: 1.3, d: 1.3, A: 22500, nm: "150×150×150 мм шоо" }, mortar: { w: 1.3, h: 0.65, d: 0.65, A: 1600, nm: "40×40×80 мм призмийн хагас" }, brick: { w: 2.0, h: 0.52, d: 0.96, A: 30000, nm: "250×120×65 мм" }, rock: { r: 0.34, A: Math.PI * 27 * 27, nm: "Ø54 мм цөм" } }[S];
  function makeSpec() {
    const p = X.p; let s;
    if (S === "concrete") { const fk = CLS[p.cls].f, fm = (fk + 6) * beta(+p.age) * (1 + X.noise(0.06)), ok = !!p.cap, fc = fm * (ok ? 1 : 0.8), fcy = 0.8 * fc, Ec = 22e3 * (fcy / 10) ** 0.3 * (0.9 + 0.1 * beta(+p.age)), ec1 = 0.0007 * fcy ** 0.31;
      s = { fp: fc, ep: ec1, k: clamp(1.05 * Ec * ec1 / fc, 1.2, 2.6), yf: ok ? 0.76 : 0.92, mode: ok ? "sat" : "unsat", col: "#a8a8a2" }; }
    else if (S === "rock") { const R = ROCK[p.rock], ucs0 = clamp(R.mu + R.sd * X.noise(1), R.lo, R.hi), ucs = ucs0 * (p.wet ? R.wet : 1) * (0.88 + 0.24 / +p.ld) / 0.976, E = R.MR * ucs0 * (p.wet ? 0.9 : 1);
      s = { fp: ucs, ep: 1.08 * ucs / E, k: 1.08, yf: 0, closure: 0.25, mode: "shear", col: R.col, E }; }
    else if (S === "mortar") { const C = CEM[p.cem], f = C.f * 14 ** (0.5 - p.wc) * beta(+p.age) * (1 + X.noise(0.04)); s = { fp: f, ep: 0.0026, k: 1.5, yf: 0.85, mode: "sat", col: "#b9b5ab" }; }
    else { const B = BRK[p.brk], f = B.f * (p.wet ? 0.85 : 1) * (1 + X.noise(B.cv)); s = { fp: f, ep: 0.0032, k: 1.3, yf: 0.86, mode: "split", col: B.col }; }
    s.A = DIM.A; return s;
  }
  const curve = (s, n) => { let y = (s.k * n - n * n) / (1 + (s.k - 2) * n); if (s.closure) y *= (1 - s.closure * Math.exp(-n / 0.12)) / (1 - s.closure * Math.exp(-1 / 0.12)); return y; };

  /* ---- 3D ---- */
  const U = buildUTM(X, { name: "Пресс", cap: { concrete: "2000 кН", rock: "1000 кН", mortar: "250 кН", brick: "2000 кН" }[S], hw: 1.6 });
  X.add(X.cyl(0.32, 0.38, 0.35, "#2f3946", { m: 0.5 }), U.mx, 1.25, 0);
  const pl = X.add(X.rbox(2.3, 0.25, 1.6, 0.04, "#8b95a3", { m: 0.85, r: 0.3 }), U.mx, 1.6, 0); X.tag(pl, "Доод шахах хавтан");
  let yP = 1.85;
  const gU = X.add(new T.Group(), U.mx, 5, 0), upl = X.rbox(2.3, 0.25, 1.6, 0.04, "#8b95a3", { m: 0.85, r: 0.3 }); gU.add(upl);
  const seat = X.cyl(0.36, 0.3, 0.3, "#4b5563", { m: 0.7, r: 0.3 }); seat.position.y = 0.25; gU.add(seat); X.tag(gU, "Дээд хавтан (бөмбөрцөг суурьтай)");
  if (S === "mortar") { const jl = X.add(X.box(0.7, 0.1, 0.8, "#6b7280", { m: 0.8, r: 0.3 }), U.mx, yP, 0); X.tag(jl, "40×40 мм шахах тоноглол"); yP += 0.1; }
  const jig = S === "mortar" ? X.add(X.box(0.7, 0.1, 0.8, "#6b7280", { m: 0.8, r: 0.3 }), U.mx, 3, 0) : null;
  const con = buildConsole(X, { label: "Хянагч", mtag: "Компьютер — ачаалал, хүчдэл–деформацын муруй" });
  const anchor = new T.Object3D(); X.g.add(anchor); X.label("Дээж — " + DIM.nm, anchor); const lblF = X.label("", U.cell, { cls: "big" });
  // хагарлын хээ
  const r = rng(S.length * 97 + 3), W = 256, cr = [];
  if (S === "rock") { cr.push({ p: crackPath(r, 30, 20, 220, 236, 18, 14), w: 4, t0: 0.05 }, { p: crackPath(r, 90, 0, 120, 256, 16, 12), w: 2.5, t0: 0.3 }, { p: crackPath(r, 180, 0, 160, 200, 14, 12), w: 2, t0: 0.5 }); }
  else if (S === "brick") { for (let i = 0; i < 6; i++) cr.push({ p: crackPath(r, 30 + i * 40 + r() * 20, 0, 30 + i * 40 + r() * 20, 256, 12, 16), w: 3, t0: i * 0.1 }); }
  else { for (const [x0, x1] of [[0, 128], [256, 128]]) for (const [y0, y1] of [[0, 128], [256, 128]]) cr.push({ p: crackPath(r, x0, y0, x1 + (r() - 0.5) * 40, y1 + (r() - 0.5) * 40, 12, 14), w: 4, t0: 0.05 });
    for (let i = 0; i < 4; i++) cr.push({ p: crackPath(r, 40 + i * 58, 20 + r() * 30, 50 + i * 55, 230 - r() * 30, 12, 12), w: 2.5, t0: 0.35 + i * 0.1 }); }
  const unsat = [0, 1, 2].map((i) => ({ p: crackPath(r, 60 + i * 70, 0, 70 + i * 65, 256, 14, 10), w: 4, t0: 0.1 * i }));
  const baseCol = { concrete: "#a9a9a3", rock: "#888", mortar: "#bab6ab", brick: "#b4532a" }[S];
  let spec = null, pieces = [], frags = [], CT = null, s0;
  const fragGeo = new T.DodecahedronGeometry(1, 0);
  function buildSpec() {
    pieces.forEach((pc) => { X.g.remove(pc.m); pc.m.geometry.dispose(); pc.m.material.dispose(); }); pieces = []; frags.forEach((f) => X.g.remove(f.m)); frags = [];
    CT?.t.dispose();
    const col = S === "rock" ? ROCK[X.p.rock].col : S === "brick" ? BRK[X.p.brk].col : baseCol;
    const dots = S === "rock" ? (X.p.rock === "gr" ? [["#3b3b3b", 240, 2.4], ["#f3efe9", 260, 2.2], ["#d6a28a", 90, 2.4]] : X.p.rock === "bs" ? [["#2c2e31", 300, 1.6], ["#6b6f75", 120, 1.4]] : [["rgba(0,0,0,.1)", 300, 1.5], ["rgba(255,255,255,.18)", 200, 1.5]])
      : S === "brick" ? [["rgba(60,20,5,.25)", 160, 2.2], ["rgba(255,220,180,.18)", 120, 1.6]] : [["#8a8a84", 260, 3], ["#c9c7bf", 220, 2.4], ["#6f6d66", 120, 3.5]];
    CT = crackTex(X, W, W, speckle(col, dots, 11), s0.mode === "unsat" ? unsat : cr);
    if (S === "rock") {
      const H = 0.68 * +X.p.ld, n = new T.Vector3(Math.sin(1.0), Math.cos(1.0), 0).normalize(), p0 = new T.Vector3(U.mx, yP + H / 2, 0);
      for (const sg of [1, -1]) { const pln = new T.Plane(n.clone().multiplyScalar(sg), -sg * n.dot(p0)), geo = new T.CylinderGeometry(DIM.r, DIM.r, H, 36, 1); geo.translate(0, H / 2, 0);
        const mm = new T.MeshStandardMaterial({ map: CT.t, roughness: 0.8, clippingPlanes: [pln], side: T.DoubleSide }); const mesh = new T.Mesh(geo, mm); mesh.position.set(U.mx, yP, 0); X.g.add(mesh); X.tag(mesh, "Чулуулгийн цөм — " + ROCK[X.p.rock].n);
        pieces.push({ m: mesh, pln, sg, n, p0, H }); }
      spec = { h: H };
    } else {
      const geo = new T.BoxGeometry(DIM.w, DIM.h, DIM.d, 4, 6, 4); geo.translate(0, DIM.h / 2, 0); const P = geo.attributes.position, O = Float32Array.from(P.array);
      const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ map: CT.t, roughness: 0.85 })); mesh.position.set(U.mx, yP, 0); X.g.add(mesh); mesh.frustumCulled = false;
      X.tag(mesh, { concrete: "Бетон шоо 150 мм", mortar: "Цементийн зуурмагийн призм", brick: "Тоосго" }[S]); pieces.push({ m: mesh, P, O }); spec = { h: DIM.h };
      for (let i = 0; i < 7; i++) { const fm = new T.Mesh(fragGeo, X.mat(col, { flat: true, r: 0.85 })); fm.visible = false; X.g.add(fm); frags.push({ m: fm, v: new T.Vector3(), w: new T.Vector3(), on: false }); }
    }
    cast();
  }
  const cast = () => pieces.forEach((pc) => { pc.m.castShadow = pc.m.receiveShadow = true; });

  /* ---- төлөв ---- */
  let s, phase = 0, gap = 0.18, eta = 0, sig = 0, peak = 0, F = 0, DE = [], DS = [], cur = [], prev = [], fail = 0, slide = 0, res = null, scrT = 1, lastP = [0, 0], nSpec = 0;
  function newSpec(keep) {
    s = s0 = makeSpec(); nSpec++; buildSpec(); phase = 0; gap = 0.18; eta = sig = peak = F = fail = slide = 0; DE = []; DS = []; res = null;
    if (keep && cur.length > 2) { prev = cur; X.plotSet(1, prev); } cur = [[0, 0]]; lastP = [0, 0]; X.plotSet(0, cur.slice());
    X.act("run", { n: "Эхлүүлэх", icon: "play", on: false }); X.result(null); con.setLed(false); render(0);
  }
  const eps = () => eta * s.ep;
  function failNow() {
    phase = 3; fail = 0.001; CT.draw(1, true); X.plot(0, +(eps() * 1000).toFixed(3), +sig.toFixed(2)); X.plot(0, +(eps() * 1000).toFixed(3), 0); cur.push([eps() * 1000, 0]);
    const c = new T.Vector3(U.mx, yP + spec.h * 0.5, 0);
    frags.forEach((f, i) => { const a = i / frags.length * 6.283 + Math.random() * 0.5, sc = 0.08 + Math.random() * 0.1; f.m.scale.set(sc, sc * 0.8, sc); f.m.position.set(c.x + Math.cos(a) * DIM.w * 0.48, c.y + (Math.random() - 0.5) * spec.h * 0.6, Math.sin(a) * DIM.d * 0.48);
      f.v.set(Math.cos(a) * (0.6 + Math.random()), 0.6 + Math.random() * 1.2, Math.sin(a) * (0.6 + Math.random())); f.w.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); f.on = s.mode !== "unsat" || i < 2; f.m.visible = f.on; });
    res = analyse(); X.result(res.html); X.note("💥 Дээж эвдэрлээ!"); X.step(4); X.sync();
  }
  function analyse() {
    const fc = peak, Fm = fc * s.A / 1000, pts = []; for (let i = 0; i < DE.length; i++) if (DS[i] >= 0.1 * fc && DS[i] <= fc / 3 && DE[i] < s.ep) pts.push([DE[i], DS[i]]);
    const f = X.linfit(pts), E = f ? f.a / 1000 : 0, p = X.p; let html, row;
    if (S === "concrete") { const req = CLS[p.cls].f, t = +p.age, f28 = fc / beta(t);
      html = `F<sub>max</sub> = ${Fm.toFixed(0)} кН → f<sub>c,шоо</sub> = F/A = <b>${fc.toFixed(1)} МПа</b>; E<sub>c</sub> ≈ ${E.toFixed(1)} ГПа. ${t < 28 ? `${t} хоногт β(t) = ${beta(t).toFixed(2)} тул 28 хоногийн таамаг ≈ <b>${f28.toFixed(1)} МПа</b>. ` : ""}${CLS[p.cls].n} анги (f<sub>ck,шоо</sub> = ${req} МПа): ${(t < 28 ? f28 : fc) >= req ? "✓ тэнцэнэ" : "✗ тэнцэхгүй"}. Хагарал: ${s.mode === "sat" ? "<b>хоёр конус (элсэн цаг)</b> — зөв хэлбэр" : "<b>босоо ан цав</b> — гадаргуу тэгш бус, буруу хэлбэр (бат бэх дутуу гарна)"}.`;
      row = [CLS[p.cls].n, t, +Fm.toFixed(0), +fc.toFixed(1), s.mode === "sat" ? "конус" : "босоо цав"]; }
    else if (S === "rock") { const cl = fc < 25 ? "сул" : fc < 50 ? "дунд бат" : fc < 100 ? "бат" : fc < 250 ? "маш бат" : "онц бат";
      html = `UCS = F<sub>max</sub>/A = ${Fm.toFixed(0)} кН / ${(s.A).toFixed(0)} мм² = <b>${fc.toFixed(0)} МПа</b> (ISRM ангилал: <b>${cl}</b>), E<sub>50</sub> ≈ ${E.toFixed(0)} ГПа. ${p.wet ? `Усаар ханасан үед бат бэх ${((1 - ROCK[p.rock].wet) * 100).toFixed(0)}% хүртэл буурдаг (зөөлрөлтийн коэффициент ${ROCK[p.rock].wet}). ` : ""}${+p.ld < 2 ? "L/D = 1 богино дээж: үзүүрийн үрэлтээс болж бат бэх өндөр гарна — L/D ≥ 2 байх ёстой. " : ""}Хэврэг зүсэлтийн хавтгайгаар хугарлаа (≈ 45° + φ/2).`;
      row = [ROCK[p.rock].n + (p.wet ? " (нойтон)" : ""), "L/D " + p.ld, +Fm.toFixed(0), +fc.toFixed(0), +E.toFixed(0)]; }
    else if (S === "mortar") { const C = CEM[p.cem], t = +p.age, need = t === 28 ? C.c : t === 7 ? (C.c === 32.5 ? 16 : null) : (C.c === 32.5 ? null : C.c === 42.5 ? 10 : 20);
      html = `f<sub>c</sub> = F/1600 мм² = <b>${fc.toFixed(1)} МПа</b> (${t} хоног, W/C = ${(+p.wc).toFixed(2)}). ${need ? `EN 196: ${C.n}-ийн ${t} хоногийн шаардлага ≥ ${need} МПа → ${fc >= need ? "✓" : "✗"}. ` : ""}Абрамсын хууль: W/C 0.05-аар өсөхөд бат бэх ≈ ${((1 - 14 ** -0.05) * 100).toFixed(0)}% буурна.`;
      row = [C.n, +(+p.wc).toFixed(2), t, +fc.toFixed(1)]; }
    else { const M = [300, 250, 200, 175, 150, 125, 100, 75].find((v) => fc * 10.2 >= v) || 50;
      html = `F<sub>max</sub> = ${Fm.toFixed(0)} кН → f = F/(250×120 мм²) = <b>${fc.toFixed(1)} МПа</b> ≈ ${(fc * 10.2).toFixed(0)} кгс/см² → тоосгоны <b>марк M${M}</b>.${X.p.wet ? " Нойтон тоосгоны бат бэх ≈ 15% бага." : ""} Босоо ан цаваар хуваагдлаа.`;
      row = [BRK[p.brk].n.split(" (")[0] + (p.wet ? " (нойтон)" : ""), +Fm.toFixed(0), +fc.toFixed(1), "M" + M]; }
    return { html, row };
  }
  function render(dt) {
    const ev = clamp(eps() * 12, 0, 0.1), H = spec.h, top = yP + H * (1 - ev);
    if (S === "rock") {
      pieces.forEach((pc) => { pc.m.scale.y = 1 - ev; pc.m.position.y = yP; });
      if (phase === 3) { slide = Math.min(0.32, slide + (dt || 0) * 0.9); const pc = pieces[0], d = new T.Vector3(-pc.n.y, pc.n.x, 0).multiplyScalar(-slide); pc.m.position.add(d); pc.pln.constant = -pc.n.dot(pc.p0.clone().add(d)); }
    } else {
      const pc = pieces[0], { P, O } = pc, a = P.array, sp = phase === 3 && s.mode !== "unsat" ? Math.min(1, fail * 3) : 0, bul = S === "brick" ? 0.02 : 0.05;
      for (let i = 0; i < a.length; i += 3) { const yy = O[i + 1] / H, mid = 1 - (2 * yy - 1) ** 2, f = 1 + 0.2 * ev + bul * ev / 0.1 * mid * (phase === 3 ? 1 : eta > 0.8 ? 1 : 0.4) - sp * 0.26 * (1 - Math.abs(2 * yy - 1)) ** 1.3;
        a[i] = O[i] * f; a[i + 1] = O[i + 1] * (1 - ev); a[i + 2] = O[i + 2] * f; }
      P.needsUpdate = true; pc.m.geometry.computeVertexNormals();
      for (const fr of frags) if (fr.on) { const d = dt || 0; fr.v.y -= 9.8 * d * 0.5; fr.m.position.addScaledVector(fr.v, d); fr.m.rotation.x += fr.w.x * d; fr.m.rotation.z += fr.w.z * d;
        const fl = Math.abs(fr.m.position.x - U.mx) < 1.15 && Math.abs(fr.m.position.z) < 0.8 ? 1.85 : 1.3; if (fr.m.position.y < fl + 0.05) { fr.m.position.y = fl + 0.05; fr.v.multiplyScalar(0.3); fr.v.y = Math.abs(fr.v.y) * 0.2; fr.w.multiplyScalar(0.5); } }
    }
    if (S === "mortar") jig.position.y = top;
    const y0 = top + (S === "mortar" ? 0.1 : 0) + gap; gU.position.y = y0; U.set(y0 + 0.55 + 0.38);
    anchor.position.set(U.mx + 0.9, yP + H * 0.8, 0.5);
    if (phase >= 2) CT.draw(phase === 3 ? 1 : sstep(0.72, 1, sig / s.fp) * 0.55 + (eta > 1 ? 0.45 * clamp((eta - 1) / 0.4, 0, 1) : 0));
  }
  function screens() {
    con.scr.set([`F  ${(F / 1000).toFixed(1)} кН`, `σ  ${sig.toFixed(2)} МПа`, phase === 1 ? "▶ ойртож байна" : phase === 2 ? "▶ ачаалж байна" : phase === 3 ? "✕ эвдэрсэн" : "■ бэлэн"]);
    lblF.set(`F = ${(F / 1000).toFixed(1)} кН`);
    const M = con.mon; scope(M.ctx, M.W, M.H, { title: "σ–ε муруй (шахалт)", xl: "ε, ‰", yl: "σ, МПа", xr: [0, s.ep * 1000 * (S === "rock" ? 1.3 : 1.9)], yr: [0, s.fp * 1.25], ser: [{ pts: prev, c: "#64748b" }, { pts: cur, c: "#f59e0b" }], dot: phase === 2 ? [eps() * 1000, sig] : null, info: [`σ = ${sig.toFixed(1)} МПа`, `σmax = ${peak.toFixed(1)}`] }); M.refresh();
  }
  const NAME = { concrete: "Бетоны шоо дээжийн шахалт", rock: "Чулуулгийн нэг тэнхлэгийн шахалт (UCS)", mortar: "Цементийн зуурмагийн шахалт (EN 196-1)", brick: "Тоосгоны шахалтын бат бэх" }[S];
  return {
    title: NAME,
    goal: { concrete: "Бетон шоо дээжийг эвдэртэл шахаж шахалтын бат бэх f_c-г тодорхойлох, бетоны ангид тэнцэх эсэхийг, насжилтын нөлөө ба хагарлын хэлбэрийг үнэлэх.", rock: "Чулуулгийн цөм дээжийн нэг тэнхлэгийн шахалтын бат бэх (UCS) ба уян харимхайн модулийг тодорхойлж, чулуулгийн төрөл, чийг, L/D-ийн нөлөөг харьцуулах.", mortar: "Цементийн зуурмагийн бат бэхийг 2/7/28 хоногт хэмжиж, цементийн анги ба W/C-ийн нөлөөг судлах.", brick: "Тоосгоны шахалтын бат бэхийг тодорхойлж маркийг (M100…M300) тогтоох." }[S],
    kit: [`Шахалтын пресс (${{ concrete: "2000 кН", rock: "1000 кН", mortar: "250 кН", brick: "2000 кН" }[S]})`, "Бөмбөрцөг суурьтай дээд хавтан", "Ачааны мэдрэгч, хянагч, компьютер", "Штангенциркуль, шугам", "Дээж: " + DIM.nm].concat(S === "concrete" ? ["Чийгтэй хадгалах камер (20 °C, 95%)"] : S === "mortar" ? ["40×40 мм шахах тоноглол"] : []),
    theory: { concrete: "<p>Шахалтын бат бэх <b>f<sub>c</sub> = F<sub>max</sub>/A</b> (A = 150×150 = 22500 мм²). Бетоны анги C25/30 гэдэг нь цилиндрийн f<sub>ck</sub> = 25, шооны f<sub>ck,шоо</sub> = 30 МПа.</p><p>Насжилтын коэффициент (EN 1992): <b>β(t) = exp[s(1 − √(28/t))]</b>, s ≈ 0.25 (N цемент): 7 хоногт ≈ 0.78, 3 хоногт ≈ 0.60.</p><p>σ–ε муруй (Саргин): σ/f<sub>c</sub> = (kη − η²)/(1 + (k − 2)η), η = ε/ε<sub>c1</sub>, ε<sub>c1</sub> ≈ 2‰. Зөв эвдрэлд хавтангийн үрэлтээс болж <b>хоёр конус (элсэн цаг)</b> хэлбэр үүснэ.</p>",
      rock: "<p>Нэг тэнхлэгийн шахалтын бат бэх <b>UCS = F<sub>max</sub>/A</b>. ISRM ангилал: &lt;25 сул, 25–50 дунд, 50–100 бат, 100–250 маш бат, &gt;250 МПа онц бат.</p><p>Эхэндээ бичил ан цав хаагдах (муруй хотгор), дараа нь шугаман уян муж, ≈ 0.8·UCS-ээс хагарал хөгжиж, оргилын дараа хэврэг эвдэрнэ. E<sub>50</sub> — 50% UCS дахь налалт.</p><p>Хэлбэрийн засвар (ASTM): UCS<sub>L/D=2</sub> = UCS/(0.88 + 0.24·D/L). Ус сүвэрхэг чулуулгийн (элсэн чулуу) бат бэхийг их бууруулна.</p>",
      mortar: "<p>EN 196-1: 40×40×160 мм призмийг 28 хоног усанд хадгалж, гулзайлгасны дараах хагасуудыг 40×40 мм талбайгаар шахна: <b>f<sub>c</sub> = F/1600</b> (МПа).</p><p>Абрамсын хууль: <b>f = A/B<sup>W/C</sup></b> — ус/цементийн харьцаа өсөх тусам бат бэх экспоненциалаар буурна. Цементийн анги 42.5 гэдэг нь 28 хоногт ≥ 42.5 МПа.</p>",
      brick: "<p>Тоосгоны шахалтын бат бэх <b>R = F<sub>max</sub>/A</b>, A — хэвтээ гадаргуу (250×120 мм). Марк M100 гэдэг нь R ≥ 100 кгс/см² ≈ 10 МПа.</p><p>Дээжийг цементийн зуурмагаар тэгшилж, хоёр тоосгыг давхарлан шахах нь стандарт арга (ГОСТ 8462). Чийглэг тоосгоны бат бэх буурна.</p>" }[S],
    safety: "Хамгаалалтын тор/хаалтыг хааж, хэлтэрхий үсрэхээс хамгаална. Бетон, чулуулаг гэнэт эвдэрч хэлтэрхий цацагдана — хамгаалалтын шил зүүнэ.",
    steps: ["Дээжийн хэмжээг хэмжиж, талбайг (A) тооцно (бэлэн)", "Дээжийг доод хавтангийн төвд тавина (бэлэн)", "«Эхлүүлэх» — дээд хавтан ойртож, тогтмол хурдаар ачаална", "Хүчдэл–деформацын муруй, ан цав үүсэхийг ажиглана", "Эвдэрсний дараа бат бэхийг тооцож, хагарлын хэлбэрийг үнэлнэ", "«Бүртгэх» — өөр нөхцөлөөр (анги, нас, төрөл) давтан харьцуулна"],
    params: PAR,
    actions: [{ k: "run", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "new", n: "Шинэ дээж", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "ε, ‰", y: "σ, МПа", type: "line", series: [{ n: "Одоогийн дээж", c: "#d97706" }, { n: "Өмнөх дээж", c: "#94a3b8" }] },
    cols: { concrete: ["Анги", "Нас, хон", "F_max, кН", "f_c, МПа", "Хагарал"], rock: ["Чулуулаг", "L/D", "F_max, кН", "UCS, МПа", "E, ГПа"], mortar: ["Цемент", "W/C", "Нас, хон", "f_c, МПа"], brick: ["Тоосго", "F_max, кН", "f, МПа", "Марк"] }[S],
    view: { pos: [3.4, 6.0, 15.5], target: [-0.6, 3.4, 0] },
    reset() { X.plotClear(); prev = []; cur = []; newSpec(false); X.step(0); X.step(1); },
    onParam() { newSpec(true); },
    onAction(k) {
      if (k === "run") { if (phase === 3) return X.note("Дээж эвдэрсэн — «Шинэ дээж» дарна уу", true); if (phase === 0) { phase = 1; X.step(2); } else phase = phase === -1 ? 2 : phase === -2 ? 1 : phase === 2 ? -1 : -2;
        const on = phase > 0; X.act("run", { n: on ? "Зогсоох" : "Үргэлжлүүлэх", icon: on ? "pause" : "play", on }); con.setLed(on); }
      else if (k === "new") newSpec(true);
      else if (k === "rec") { X.row(res ? res.row : ["(явцад)", "—", +(F / 1000).toFixed(0), +peak.toFixed(1), "—"].slice(0, this.cols.length)); X.step(5); }
    },
    tick(dt) {
      if (phase === 1) { gap -= dt * 0.3; if (gap <= 0) { gap = 0; phase = 2; } }
      else if (phase === 2) { for (let i = 0; i < 4; i++) { eta += dt / 4 / 9.5; const y = curve(s, eta); sig = Math.max(0, s.fp * y * (1 + X.noise(0.002))); peak = Math.max(peak, sig); F = sig * s.A;
          DE.push(eps()); DS.push(sig); if (Math.abs(sig - lastP[1]) > s.fp / 70 || eps() - lastP[0] > s.ep / 60) { lastP = [eps(), sig]; const pt = [+(eps() * 1000).toFixed(4), +sig.toFixed(2)]; cur.push(pt); X.plot(0, pt[0], pt[1]); }
          if (sig > 0.7 * s.fp) X.step(3);
          if ((S === "rock" && eta > 1.015) || (eta > 1 && y < s.yf) || eta > 2.2) { failNow(); break; } } }
      else if (phase === 3) { fail += dt; sig = Math.max(0, sig - dt * s.fp * 3); F = sig * s.A; if (fail < 0.6) gap = fail * 0.12; }
      render(dt); scrT += dt; if (scrT > 0.1) { scrT = 0; screens(); }
    },
    read: () => [["F", (F / 1000).toFixed(1), "кН"], ["σ", sig.toFixed(2), "МПа"], ["ε", (eps() * 1000).toFixed(3), "‰"], ["σ_max", peak.toFixed(1), "МПа"], ["Төлөв", phase === 3 ? "эвдэрсэн" : phase === 2 ? "ачаалж байна" : phase === 1 ? "ойртож байна" : phase < 0 ? "түр зогссон" : "бэлэн"]],
    busy: () => phase === 1 || phase === 2,
    snap: () => ({ e: +eta.toFixed(5), ph: phase, pk: +peak.toFixed(3) }),
    load(q) { if (!q) return; if (q.ph === 3 && phase !== 3) { eta = q.e; peak = q.pk; sig = peak * 0.9; failNow(); } else if (q.ph !== 3) { eta = q.e || 0; phase = q.ph || 0; peak = q.pk || 0; sig = s.fp * curve(s, eta); F = sig * s.A; if (phase === 2) gap = 0; } },
  };
}

/* ---------- tens.bend — 3 цэгийн гулзайлт ---------- */
function tBend(X, sub) {
  const S = ["composite", "wood", "beam"].includes(sub) ? sub : "ceramic", T = X.T;
  const CER = { al2o3: { n: "Al₂O₃ (96%) керамик", sf: 360, m: 10, E: 350e3, col: "#f4f1e8" }, zro2: { n: "ZrO₂ (Y-TZP) керамик", sf: 950, m: 14, E: 205e3, col: "#fbfaf7" }, porc: { n: "Фарфор", sf: 85, m: 8, E: 70e3, col: "#f1f5f9" }, glass: { n: "Натри-шохойн шил", sf: 75, m: 6, E: 72e3, col: "#bfe3df", op: 0.7 } };
  const CMP = { gfrp: { n: "Шилэн хуванцар (GFRP)", sf: 560, E: 24e3, G: 4e3, col: "#dfe9c8" }, cfrp: { n: "Нүүрстөрөгч хуванцар (CFRP, нэхмэл)", sf: 880, E: 58e3, G: 4.5e3, col: "#25292f" }, bfrp: { n: "Базальт хуванцар (BFRP)", sf: 640, E: 30e3, G: 4.2e3, col: "#5b4b3b" } };
  const WD = { pine: { n: "Нарс", mor: 86, moe: 12e3, col: "#e9cb9b" }, larch: { n: "Шинэс", mor: 102, moe: 13.5e3, col: "#d8a46c" }, birch: { n: "Хус", mor: 110, moe: 14e3, col: "#efdab6" }, cedar: { n: "Хуш", mor: 66, moe: 8.5e3, col: "#e2b98b" } };
  const BM = { plain: { n: "Бетон (арматургүй)" }, rc10: { n: "Төмөр бетон 2Ø10 A400", As: 157 }, rc12: { n: "Төмөр бетон 2Ø12 A400", As: 226 }, rc16: { n: "Төмөр бетон 2Ø16 A400", As: 402 }, ipe: { n: "Ган I-дам нуруу IPE100 (С245)" } };
  const PAR = {
    ceramic: [{ k: "mat", n: "Материал", opts: opts(CER), v: "al2o3" }, { k: "span", n: "Тулгуурын зай L", opts: [["40", "40 мм (B хэлбэр)"], ["20", "20 мм (A хэлбэр)"]], v: "40" }],
    composite: [{ k: "mat", n: "Холимог материал", opts: opts(CMP), v: "gfrp" }, { k: "ratio", n: "Зай/зузаан L/d", opts: [["16", "16 : 1 (ASTM D790)"], ["32", "32 : 1 (ASTM D7264)"]], v: "16" }],
    wood: [{ k: "sp", n: "Модны төрөл", opts: opts(WD), v: "pine" }, { k: "mc", n: "Чийгшил W", u: "%", min: 8, max: 30, step: 1, v: 12 }, { k: "dir", n: "Ачааны чиглэл", opts: [["along", "Ширхгийн дагуу (стандарт)"], ["across", "Ширхгийн хөндлөн"]], v: "along" }],
    beam: [{ k: "type", n: "Дам нуруу", opts: opts(BM), v: "rc12" }],
  }[S];
  // загвар → {b, d, L (мм), kind, ...}; F(δ) муруй, δ — мм
  function makeSpec() {
    const p = X.p;
    if (S === "ceramic") { const M = CER[p.mat], L = +p.span, b = 4, d = 3, s0 = M.sf / gam1(1 / M.m) * (40 / L) ** (1 / M.m), sf = s0 * (-Math.log(1 - Math.random())) ** (1 / M.m), I = b * d ** 3 / 12, kel = 48 * M.E * I / L ** 3;
      return { b, d, L, k: kel, Ff: 2 * sf * b * d * d / (3 * L), kind: "brit", col: M.col, op: M.op, nm: M.n.split(" ")[0], vk: 0.45, vis: [2.6, 0.16, 0.22] }; }
    if (S === "composite") { const M = CMP[p.mat], d = 3.2, b = 13, L = +p.ratio * d, I = b * d ** 3 / 12, kb = 48 * M.E * I / L ** 3, ks = 4 * (5 / 6) * M.G * b * d / L, k = 1 / (1 / kb + 1 / ks), sf = M.sf * (1 + X.noise(0.05));
      return { b, d, L, k, Ff: 2 * sf * b * d * d / (3 * L), kind: "comp", col: M.col, nm: M.n.split(" (")[0], vk: 0.034, vis: [2.6, 0.13, 0.42], Etrue: M.E }; }
    if (S === "wood") { const M = WD[p.sp], W = Math.min(p.mc, 28), ax = p.dir === "across", mor = M.mor / (1 + 0.04 * (W - 12)) * (ax ? 0.075 : 1) * (1 + X.noise(0.08)), moe = M.moe / (1 + 0.015 * (W - 12)) * (ax ? 0.07 : 1) * (1 + X.noise(0.05)), b = 20, d = 20, L = 240;
      return { b, d, L, k: 48 * moe * (b * d ** 3 / 12) / L ** 3, Ff: 2 * mor * b * d * d / (3 * L), kind: "wood", col: M.col, nm: M.n, vk: 0.022, vis: [2.6, 0.3, 0.3], W }; }
    const tp = p.type, L = 1200;
    if (tp === "ipe") { const E = 210e3, I = 171e4, kel = 48 * E * I / L ** 3, Py = 4 * 245 * 34.2e3 / L, Pp = 4 * 245 * 39.4e3 / L; return { L, b: 55, d: 100, k: kel, Py, Pp, dy: Py / kel, kind: "steel", col: "#56687a", nm: "IPE100", vk: 0.0065, vis: [2.8, 0.42, 0.3] }; }
    const fc = 25 * (1 + X.noise(0.06)), Ec = 4700 * Math.sqrt(fc), fr = 0.62 * Math.sqrt(fc), b = 150, h = 200, d = 170, Ig = b * h ** 3 / 12, Pcr = 4 * fr * Ig / (h / 2) / L, kel = 48 * Ec * Ig / L ** 3;
    const o = { L, b, d: h, k: kel, Pcr, dcr: Pcr / kel, col: "#a9a8a2", nm: BM[tp].n.split(" A")[0], vk: 0.0095, vis: [2.8, 0.42, 0.32], kind: tp === "plain" ? "plain" : "rc" };
    if (tp !== "plain") { const As = BM[tp].As, fy = 400 * (1 + X.noise(0.03)), n = 200e3 / Ec, r = As / (b * d), kd = (Math.sqrt(2 * n * r + (n * r) ** 2) - n * r) * d, Icr = b * kd ** 3 / 3 + n * As * (d - kd) ** 2, a = As * fy / (0.85 * fc * b);
      o.Py = 4 * As * fy * (d - a / 2) / L; o.kcr = 48 * Ec * Icr / L ** 3; o.dy = o.dcr + (o.Py - Pcr) / (o.kcr * 1.15); o.Pu = o.Py * 1.1; o.du = o.dy * clamp(14 - r * 600, 3.5, 9); o.As = As; }
    return o;
  }
  // F(δ) — хүч (Н), δ — мм; drops — композитын давхаргын хугарал, модны ширхэг тасрах
  function force(s, dl) {
    if (s.kind === "brit") return s.k * dl;
    if (s.kind === "comp") { const df = s.Ff / (s.k * 0.94); if (dl < df) return s.k * dl * (1 - 0.06 * (dl / df) ** 2); return s.Ff * Math.max(0.25, 0.38 - 0.4 * (dl - df) / df); }
    if (s.kind === "wood") { const Fp = 0.55 * s.Ff, dp = Fp / s.k, dm = dp * 2.4; if (dl < dp) return s.k * dl; if (dl < dm) return Fp + (s.Ff - Fp) * (1 - (1 - (dl - dp) / (dm - dp)) ** 2); return s.Ff * Math.max(0.2, 1 - 0.75 * (dl - dm) / dm); }
    if (s.kind === "steel") { if (dl < s.dy) return s.k * dl; const t = (dl - s.dy) / (2.5 * s.dy); return dl < 13 * s.dy ? s.Py + (s.Pp - s.Py) * (1 - Math.exp(-t * 2)) : s.Pp * (1 - 0.06 * (dl - 13 * s.dy) / s.dy); }
    if (s.kind === "plain") return s.k * dl;
    if (dl < s.dcr) return s.k * dl;
    if (dl < s.dy) return s.Pcr * 0.92 + (s.Py - s.Pcr * 0.92) * (dl - s.dcr) / (s.dy - s.dcr);
    return s.Py + (s.Pu - s.Py) * (1 - Math.exp(-(dl - s.dy) / (0.3 * (s.du - s.dy))));
  }
  const endOf = (s) => s.kind === "brit" || s.kind === "plain" ? (s.Ff || s.Pcr) / s.k * 1.06 : s.kind === "comp" ? s.Ff / (s.k * 0.94) * 1.35 : s.kind === "wood" ? 0.55 * s.Ff / s.k * 2.4 * 1.9 : s.kind === "steel" ? 15 * s.dy : s.du;
  /* ---- 3D ---- */
  const U = buildUTM(X, { cap: S === "beam" ? "300 кН" : S === "wood" ? "10 кН" : "5 кН", hw: 1.8 });
  const yF = 1.25, fx = X.add(X.rbox(3.0, 0.32, 0.9, 0.05, "#4b5563", { m: 0.6, r: 0.35 }), U.mx, yF, 0); X.tag(fx, "3 цэгийн гулзайлтын тоноглол");
  const Sh = 1.1, yS = yF + 0.32 + 0.38;
  for (const sx of [-1, 1]) { X.add(X.box(0.24, 0.3, 0.7, "#6b7280", { m: 0.7 }), U.mx + sx * Sh, yF + 0.32, 0); const rl = X.add(X.cyl(0.08, 0.08, 0.8, "#cbd5e1", { m: 0.9, r: 0.2 }), U.mx + sx * Sh, yS - 0.08, -0.4); rl.rotation.x = Math.PI / 2; rl.position.set(U.mx + sx * Sh, yS - 0.08, 0.4); X.tag(rl, "Тулгуурын гулсуур"); }
  const nose = new T.Group(); X.add(nose, U.mx, 4, 0);
  const nr = X.cyl(0.08, 0.08, 0.8, "#cbd5e1", { m: 0.9, r: 0.2 }); nr.rotation.x = Math.PI / 2; nr.position.set(0, 0.08, 0.4); nose.add(nr);
  const nb = X.box(0.22, 0.45, 0.5, "#6b7280", { m: 0.7 }); nb.position.y = 0.12; nose.add(nb); const nrod = X.cyl(0.1, 0.1, 0.5, "#9aa4b1", { m: 0.85 }); nrod.position.y = 0.55; nose.add(nrod); X.tag(nose, "Ачаалах хошуу (гулсуур)");
  const con = buildConsole(X, { label: "Хянагч", mtag: "Компьютер — ачаа–хотойлтын муруй" });
  const anchor = new T.Object3D(); X.g.add(anchor); X.label("Дээж", anchor); const lblF = X.label("", U.cell, { cls: "big" });
  let halves = [], CT = null, spl = null, s, cracks = [];
  function buildSpec() {
    halves.forEach((h) => { X.g.remove(h.m); h.m.geometry.dispose(); }); halves = []; CT?.t.dispose(); CT = null; if (spl) { X.g.remove(spl); spl = null; }
    const [Lv, dv, bv] = s.vis, r = rng(77);
    let side = X.mat(s.col, s.op ? { op: s.op, r: 0.1 } : { r: s.kind === "steel" ? 0.4 : 0.6, m: s.kind === "steel" ? 0.55 : 0 }), face = side;
    if (s.kind === "rc" || s.kind === "plain") { cracks = []; const base = speckle("#a9a8a2", [["#8c8b85", 380, 2], ["#c6c4bc", 300, 1.8]], 5);
      const n = 11; for (let i = 0; i < n; i++) { const u = 0.5 + (i - (n - 1) / 2) * 0.075 + (r() - 0.5) * 0.02, x = u * 1024; cracks.push({ u, p: crackPath(r, x, 128, x + (r() - 0.5) * 30, 128 - 128 * (0.55 + r() * 0.2), 10, 8), w: 3, t0: 0 }); }
      CT = crackTex(X, 1024, 128, base, []); face = new T.MeshStandardMaterial({ map: CT.t, roughness: 0.85 }); }
    if (s.kind === "wood") { const cv = canvas(512, 64), c = cv.getContext("2d"); c.fillStyle = s.col; c.fillRect(0, 0, 512, 64); for (let i = 0; i < 14; i++) { c.strokeStyle = `rgba(120,70,30,${0.15 + r() * 0.2})`; c.lineWidth = 1 + r() * 2; c.beginPath(); const y = r() * 64; c.moveTo(0, y); for (let x = 0; x <= 512; x += 32) c.lineTo(x, y + Math.sin(x / 60 + i) * 3); c.stroke(); }
      side = face = new T.MeshStandardMaterial({ map: ctex(X, cv), roughness: 0.7 }); }
    for (const sg of [-1, 1]) {
      let geo;
      if (s.kind === "steel") { const sh = new T.Shape(), H = dv / 2, B = bv / 2, tf = 0.045, tw = 0.032; sh.moveTo(-B, -H); sh.lineTo(B, -H); sh.lineTo(B, -H + tf); sh.lineTo(tw / 2, -H + tf); sh.lineTo(tw / 2, H - tf); sh.lineTo(B, H - tf); sh.lineTo(B, H); sh.lineTo(-B, H); sh.lineTo(-B, H - tf); sh.lineTo(-tw / 2, H - tf); sh.lineTo(-tw / 2, -H + tf); sh.lineTo(-B, -H + tf); sh.lineTo(-B, -H);
        geo = new T.ExtrudeGeometry(sh, { depth: Lv / 2, steps: 24, bevelEnabled: false }); geo.rotateY(sg < 0 ? -Math.PI / 2 : Math.PI / 2); }
      else { geo = new T.BoxGeometry(Lv / 2, dv, bv, 24, 2, 2); geo.translate(sg * Lv / 4, 0, 0);
        const uv = geo.attributes.uv, P = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setX(i, (P.getX(i) + Lv / 2) / Lv); }
      const P = geo.attributes.position, X0 = new Float32Array(P.count), Y0 = new Float32Array(P.count); for (let i = 0; i < P.count; i++) { X0[i] = P.getX(i); Y0[i] = P.getY(i); }
      const mesh = new T.Mesh(geo, s.kind === "steel" ? side : [side, side, side, side, face, face]); mesh.frustumCulled = false; X.g.add(mesh); mesh.castShadow = mesh.receiveShadow = true;
      X.tag(mesh, "Дээж — " + s.nm + (s.L ? `, L = ${s.L} мм` : "")); halves.push({ m: mesh, P, X0, Y0, sg, th: 0 });
    }
    if (s.kind === "wood" || s.kind === "comp") { spl = new T.Group(); X.g.add(spl); spl.visible = false; const r2 = rng(5);
      for (let i = 0; i < 7; i++) { const b = X.box(0.012, s.kind === "wood" ? 0.012 : 0.006, s.vis[2] * 0.9, s.kind === "wood" ? "#c08a50" : "#111827"); b.scale.x = 8 + r2() * 14; b.rotation.z = (r2() - 0.5) * 0.6; b.position.set((r2() - 0.5) * 0.25, -s.vis[1] / 2 - r2() * 0.05, 0); spl.add(b); } }
  }
  function shape(dv) {
    const dvv = s.vis[1];
    for (const h of halves) { const { P, X0, Y0 } = h, a = P.array;
      for (let i = 0; i < X0.length; i++) { const x = X0[i], xi = (Sh - Math.abs(x)) / (2 * Sh), w = xi >= 0 ? 3 * xi - 4 * xi ** 3 : 3 * xi; a[i * 3 + 1] = Y0[i] - dv * w; }
      P.needsUpdate = true; if (s.kind !== "steel") h.m.geometry.computeVertexNormals();
      h.m.position.set(U.mx, yS + dvv / 2, 0); }
  }
  /* ---- төлөв ---- */
  let dl = 0, F = 0, run = false, done = false, peak = 0, pkD = 0, DD = [], DF = [], cur = [], prev = [], res = null, scrT = 1, fall = 0, lastP = [0, 0], dropT = 0, drops = 0, firstCr = null, strengths = [];
  function newSpec(keep) {
    s = makeSpec(); buildSpec(); dl = F = peak = pkD = fall = dropT = drops = 0; run = done = false; DD = []; DF = []; res = null; firstCr = null;
    if (keep && cur.length > 2) { prev = cur; X.plotSet(1, prev); } cur = [[0, 0]]; lastP = [0, 0]; X.plotSet(0, cur.slice());
    X.act("run", { n: "Эхлүүлэх", icon: "play", on: false }); X.result(null); con.setLed(false); shape(0); render(0);
  }
  const sigma = (Fv) => s.kind === "rc" || s.kind === "plain" || s.kind === "steel" ? Fv * s.L / 4 / 1e6 : 3 * Fv * s.L / (2 * s.b * s.d * s.d);
  function finish(msg) {
    done = true; run = false; X.act("run", { n: "Эхлүүлэх", icon: "play", on: false }); con.setLed(false); if (spl) spl.visible = true;
    res = analyse(); X.result(res.html); if (msg) X.note(msg); X.step(4); X.sync();
  }
  function analyse() {
    const pts = []; for (let i = 0; i < DD.length; i++) if (DF[i] > 0.1 * peak && DF[i] < 0.4 * peak && DD[i] <= pkD) pts.push([DD[i], DF[i]]);
    const f = X.linfit(pts), kk = f ? f.a : s.k, sf = sigma(peak), p = X.p;
    if (S === "ceramic" || S === "composite" || S === "wood") {
      const Ef = kk * s.L ** 3 / (4 * s.b * s.d ** 3) / 1000;
      if (S === "ceramic") { strengths.push(sf); let wb = ""; if (strengths.length >= 4) { const ss = strengths.slice().sort((a, b) => a - b), n = ss.length, w = X.linfit(ss.map((v, i) => [Math.log(v), Math.log(-Math.log(1 - (i + 0.5) / n))])); wb = ` ${n} дээжийн дундаж ${mean(ss).toFixed(0)} ± ${stdev(ss).toFixed(0)} МПа, <b>Вейбуллын модуль m ≈ ${w ? w.a.toFixed(1) : "—"}</b> (лавлах ${CER[p.mat].m}).`; }
        return { html: `σ<sub>f</sub> = 3FL/(2bd²) = 3·${peak.toFixed(0)}·${s.L}/(2·${s.b}·${s.d}²) = <b>${sf.toFixed(0)} МПа</b>, E = L³m/(4bd³) ≈ <b>${Ef.toFixed(0)} ГПа</b> — хэврэг, гэнэт хоёр хуваагдлаа.${wb}`, row: [s.nm, s.L, +peak.toFixed(1), +sf.toFixed(0), +Ef.toFixed(0)] }; }
      if (S === "composite") return { html: `σ<sub>f</sub> = <b>${sf.toFixed(0)} МПа</b>, гулзайлтын модуль E<sub>f</sub> ≈ <b>${Ef.toFixed(1)} ГПа</b> (жинхэнэ ${(s.Etrue / 1000).toFixed(0)} ГПа${+p.ratio === 16 ? " — L/d = 16-д зүсэлтийн хотойлт модулийг бууруулна, 32 : 1 илүү нарийвчлалтай" : ""}). Давхаргын хугарлаар ачаа шатлан буурч, доод талд ан цав, давхарга салалт ажиглагдлаа.`, row: [s.nm, "L/d " + p.ratio, +peak.toFixed(0), +sf.toFixed(0), +Ef.toFixed(1)] };
      const m12 = sf * (1 + 0.04 * (s.W - 12)); return { html: `Гулзайлтын бат бэх (MOR) = <b>${sf.toFixed(1)} МПа</b> (W = ${s.W}%), 12% чийгшилд шилжүүлбэл σ₁₂ = σ<sub>W</sub>[1 + 0.04(W − 12)] = <b>${m12.toFixed(1)} МПа</b>; MOE ≈ ${Ef.toFixed(1)} ГПа. ${p.dir === "across" ? "Ширхгийн хөндлөн чиглэлд бат бэх 10–15 дахин бага — мод <b>анизотроп</b>." : "Суналтын талд ширхэг тасарч (хэлтэрхий) шатлан эвдэрлээ."}`, row: [s.nm + (p.dir === "across" ? " ⊥" : ""), s.W, +peak.toFixed(0), +sf.toFixed(1), +Ef.toFixed(1)] };
    }
    const Mu = peak * s.L / 4 / 1e6;
    if (s.kind === "plain") return { html: `Арматургүй бетон анхны ан цав үүсмэгц (P = <b>${(peak / 1000).toFixed(1)} кН</b>, M = ${Mu.toFixed(2)} кН·м) <b>гэнэт хугарлаа</b> — бетон суналтад сул (f<sub>r</sub> ≈ 0.62√f<sub>c</sub> ≈ 3 МПа). Арматур яагаад хэрэгтэйг харуулж байна.`, row: [s.nm, +(peak / 1000).toFixed(1), "—", +(peak / 1000).toFixed(1), +dl.toFixed(1)] };
    if (s.kind === "steel") return { html: `Ган IPE100: уян муж P<sub>y</sub> ≈ ${(s.Py / 1000).toFixed(1)} кН хүртэл, дараа нь <b>пластик шарнир</b> үүсч P<sub>max</sub> = <b>${(peak / 1000).toFixed(1)} кН</b> (M<sub>p</sub> = f<sub>y</sub>W<sub>pl</sub> ≈ ${(s.Pp * s.L / 4 / 1e6).toFixed(2)} кН·м). Их хотойлттой уян хатан эвдрэл, δ<sub>max</sub> = ${dl.toFixed(0)} мм.`, row: [s.nm, "—", +(s.Py / 1000).toFixed(1), +(peak / 1000).toFixed(1), +dl.toFixed(1)] };
    const mu = dl / s.dy;
    return { html: `Анхны ан цав P<sub>cr</sub> ≈ <b>${((firstCr || s.Pcr) / 1000).toFixed(1)} кН</b>, арматур урсах P<sub>y</sub> ≈ ${(s.Py / 1000).toFixed(1)} кН, эвдрэх P<sub>max</sub> = <b>${(peak / 1000).toFixed(1)} кН</b> (M<sub>u</sub> = ${Mu.toFixed(1)} кН·м). Уян хатан чанар μ = δ<sub>u</sub>/δ<sub>y</sub> ≈ ${mu.toFixed(1)} — ${mu > 5 ? "дутуу арматуржуулсан, уян хатан эвдрэл (анхааруулга өгнө)" : "арматур их, эвдрэл харьцангуй хэврэг"}. Дээд талд бетон бутарлаа.`, row: [s.nm, +((firstCr || s.Pcr) / 1000).toFixed(1), +(s.Py / 1000).toFixed(1), +(peak / 1000).toFixed(1), +dl.toFixed(1)] };
  }
  function render(dt) {
    const dv = Math.min(0.42, dl * s.vk), [Lv, dvv] = s.vis;
    const brk = done && (s.kind === "brit" || s.kind === "plain");
    if (!brk) shape(dv);
    else { fall = Math.min(1, fall + (dt || 0) * 2.5); const th = 0.3 * fall * fall;
      for (const h of halves) { const ph = h.sg * th, px = h.sg * Sh, py = -dvv / 2; h.m.rotation.z = ph; h.m.position.set(U.mx + px - (px * Math.cos(ph) - py * Math.sin(ph)), yS - (px * Math.sin(ph) + py * Math.cos(ph)), 0); } }
    nose.position.y = yS + dvv - dv + (done ? Math.min(0.25, fall * 0.25 + (brk ? 0 : 0.1)) : 0); U.set(nose.position.y + 0.8 + 0.38);
    if (spl) spl.position.set(U.mx, yS + dvv / 2 - dv, 0);
    anchor.position.set(U.mx - 1.25, yS + dvv + 0.25, 0.3);
    if (CT && s.kind === "rc") { const list = [];
      if (dl > s.dcr) { const Mcr = s.Pcr * s.L / 4; for (const c of cracks) { const xm = Math.abs(c.u - 0.5) * s.L; if (Math.max(peak, F) / 2 * (s.L / 2 - xm) > Mcr) list.push({ p: c.p, w: 2 + 3 * clamp(dl / s.du, 0, 1), t0: 0 }); } }
      if (done) { const cx = 512, top = [[cx - 70, 0], [cx - 40, 14], [cx, 22], [cx + 45, 12], [cx + 75, 0]]; list.push({ p: top, w: 9, t0: 0 }); }
      const nc = list.length; CT.cracks = list; CT.draw(clamp(0.45 + 0.55 * dl / (s.dy * 2), 0, 1), nc !== CT.nc); CT.nc = nc; }
    if (CT && s.kind === "plain" && dl >= s.dcr * 0.98 && !CT.nc) { const c = cracks[5].p; CT.cracks = [{ p: c.concat([[c[c.length - 1][0], 0]]), w: 4, t0: 0 }]; CT.nc = 1; CT.draw(1, true); }
  }
  function screens() {
    const big = S === "beam", Fu = big ? (F / 1000).toFixed(2) + " кН" : F.toFixed(1) + " Н";
    con.scr.set([`F  ${Fu}`, `δ  ${dl.toFixed(dl < 1 ? 3 : 2)} мм`, run ? "▶ ачаалж байна" : done ? "✕ дууссан" : "■ бэлэн"]); lblF.set(`F = ${Fu}`);
    const M = con.mon, fx = big ? 1 / 1000 : 1; scope(M.ctx, M.W, M.H, { title: "Ачаа–хотойлт", xl: "δ, мм", yl: big ? "F, кН" : "F, Н", xr: [0, endOf(s) * 1.1], yr: [0, (s.Ff || s.Pu || s.Pp || s.Pcr) * 1.25 * fx], ser: [{ pts: prev, c: "#64748b" }, { pts: cur, c: "#a78bfa" }], dot: run ? [dl, F * fx] : null, info: [`F = ${Fu}`, `σ = ${sigma(F).toFixed(1)} ${big ? "кН·м" : "МПа"}`] }); M.refresh();
  }
  const rate = () => endOf(s) / 14;
  return {
    title: { ceramic: "Керамикийн 3 цэгийн гулзайлт", composite: "Холимог материалын гулзайлт (ASTM D790)", wood: "Модны гулзайлтын бат бэх (MOR, MOE)", beam: "Дам нурууны туршилт: ачаа–хотойлт, хагарал" }[S],
    goal: { ceramic: "Хэврэг керамикийн гулзайлтын бат бэх ба модулийг тодорхойлж, хэд хэдэн дээжээр бат бэхийн тархалт (Вейбуллын модуль)-ыг үнэлэх.", composite: "Холимог хавтангийн гулзайлтын бат бэх ба модулийг тодорхойлж, L/d харьцааны нөлөөг судлах.", wood: "Модны гулзайлтын бат бэх (MOR), модуль (MOE)-ийг тодорхойлж, чийгшил ба ширхгийн чиглэлийн нөлөөг судлах.", beam: "Төмөр бетон ба ган дам нурууны ачаа–хотойлтын муруй, ан цав үүсэх, арматур урсах, эвдрэх шатыг ажиглаж, арматургүй бетонтой харьцуулах." }[S],
    kit: ["Туршилтын машин, 3 цэгийн тоноглол (гулсуур тулгуур, ачаалах хошуу)", "Ачааны мэдрэгч, хотойлт хэмжигч (LVDT)", "Хянагч, компьютер", "Штангенциркуль", "Дээж: " + { ceramic: "4×3×45 мм", composite: "13×3.2 мм хавтан", wood: "20×20×300 мм (ГОСТ 16483.3)", beam: "150×200×1500 мм дам нуруу / IPE100" }[S]],
    theory: S === "beam" ? "<p>Голдоо ачаалсан энгийн тулгууртай дам нуруу: <b>M<sub>max</sub> = PL/4</b>, хотойлт <b>δ = PL³/(48EI)</b>.</p><p>Төмөр бетон: (1) ан цавгүй — бүтэн огтлол I<sub>g</sub>; (2) M &gt; M<sub>cr</sub> = f<sub>r</sub>I<sub>g</sub>/y<sub>t</sub> үед суналтын талд <b>гулзайлтын ан цав</b> үүсч, хатуулаг I<sub>cr</sub> хүртэл буурна; (3) арматур урсана: M<sub>y</sub> ≈ A<sub>s</sub>f<sub>y</sub>(d − a/2); (4) дээд талын бетон бутарч эвдэрнэ.</p><p>Ган дам нуруу: M<sub>y</sub> = f<sub>y</sub>W<sub>el</sub>, пластик момент M<sub>p</sub> = f<sub>y</sub>W<sub>pl</sub> — пластик шарнир.</p>"
      : `<p>3 цэгийн гулзайлтын бат бэх: <b>σ<sub>f</sub> = 3FL/(2bd²)</b>, модуль <b>E = L³m/(4bd³)</b> (m — F–δ муруйн уян мужийн налалт).</p>${S === "ceramic" ? "<p>Керамикийн бат бэх согог (бичил ан цав)-оос хамаарч тархалттай — <b>Вейбуллын тархалт</b>: P = 1 − exp[−(σ/σ₀)<sup>m</sup>]. m их байх тусам найдвартай. Том эзэлхүүнтэй дээж (L их) дунджаар сул.</p>" : S === "composite" ? "<p>Богино зайд (L/d = 16) зүсэлтийн хотойлт δ<sub>s</sub> = FL/(4kGA) нэмэгдэж, модулийг бодитоос бага гаргана. Давхаргын хоорондын зүсэлтийн хүчдэл τ = 3F/(4bd).</p>" : "<p>Модны бат бэх чийгшлээс хамаарна (ширхгийн ханалтын цэг ≈ 28% хүртэл): <b>σ₁₂ = σ<sub>W</sub>[1 + α(W − 12)]</b>, α = 0.04. Ширхгийн дагуу ба хөндлөн бат бэх эрс ялгаатай — анизотроп.</p>"}`,
    safety: "Хамгаалалтын хаалтыг хааж ажиллана. Керамик, шил хугарахад хэлтэрхий үсэрнэ — хамгаалалтын шил зүүнэ. Том дам нурууны туршилтад ачааны доор зогсохгүй.",
    steps: ["Дээжийн хэмжээ (b, d), тулгуурын зай L-ийг хэмжинэ (бэлэн)", "Дээжийг хоёр гулсуур дээр тэгш хэмтэй тавина (бэлэн)", "«Эхлүүлэх» — хошуу тогтмол хурдаар доошилж ачаална", "Ачаа–хотойлтын муруй, хотойлт, ан цавыг ажиглана", "Эвдэрсний дараа бат бэх, модулийг тооцно", "«Бүртгэх», өөр дээж/нөхцөлөөр давтана"],
    params: PAR,
    actions: [{ k: "run", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "new", n: "Шинэ дээж", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "δ, мм", y: S === "beam" ? "F, кН" : "F, Н", type: "line", series: [{ n: "Одоогийн дээж", c: "#7c3aed" }, { n: "Өмнөх дээж", c: "#94a3b8" }] },
    cols: S === "beam" ? ["Дам нуруу", "P_cr, кН", "P_y, кН", "P_max, кН", "δ_max, мм"] : S === "ceramic" ? ["Материал", "L, мм", "F_max, Н", "σ_f, МПа", "E, ГПа"] : S === "composite" ? ["Материал", "L/d", "F_max, Н", "σ_f, МПа", "E_f, ГПа"] : ["Мод", "W, %", "F_max, Н", "MOR, МПа", "MOE, ГПа"],
    view: { pos: [3.4, 5.6, 15], target: [-0.6, 3.0, 0] },
    reset() { X.plotClear(); prev = []; cur = []; strengths = []; newSpec(false); X.step(0); X.step(1); },
    onParam() { newSpec(true); },
    onAction(k) {
      if (k === "run") { if (done) return X.note("Туршилт дууссан — «Шинэ дээж» дарна уу", true); run = !run; X.act("run", { n: run ? "Зогсоох" : "Үргэлжлүүлэх", icon: run ? "pause" : "play", on: run }); con.setLed(run); if (run) X.step(2); }
      else if (k === "new") newSpec(true);
      else if (k === "rec") { X.row(res ? res.row : [s.nm + " (явцад)", "—", "—", +(S === "beam" ? peak / 1000 : peak).toFixed(1), +dl.toFixed(2)]); X.step(5); }
    },
    tick(dt) {
      if (run && !done) for (let i = 0; i < 4; i++) {
        dl += rate() * dt / 4; let f = force(s, dl);
        if (s.kind === "comp" && dl > 0.8 * s.Ff / s.k && dl < s.Ff / (s.k * 0.94)) { dropT -= dt / 4; if (dropT <= 0) { dropT = 0.4 + Math.random() * 0.8; drops = 0.06 + Math.random() * 0.06; } f *= 1 - drops; drops *= 0.9; }
        if (s.kind === "wood" && dl > 0.55 * s.Ff / s.k * 2.4) f *= 1 - 0.08 * (Math.sin(dl * 13) > 0.85 ? 1 : 0);
        if (s.kind === "rc" && !firstCr && dl > s.dcr) firstCr = F;
        F = Math.max(0, f * (1 + X.noise(0.002))); if (F > peak) { peak = F; pkD = dl; } DD.push(dl); DF.push(F);
        if (Math.abs(dl - lastP[0]) > endOf(s) / 250 || Math.abs(F - lastP[1]) > peak / 50) { lastP = [dl, F]; const pt = [+dl.toFixed(4), +(S === "beam" ? F / 1000 : F).toFixed(3)]; cur.push(pt); X.plot(0, pt[0], pt[1]); }
        if (F > 0.5 * peak && peak > 0) X.step(3);
        if ((s.kind === "brit" && F >= s.Ff) || (s.kind === "plain" && F >= s.Pcr)) { const pt = [+dl.toFixed(4), 0]; cur.push(pt); X.plot(0, pt[0], 0); F = 0; finish("💥 Дээж хугарлаа!"); break; }
        if (dl >= endOf(s)) { finish(s.kind === "steel" ? "Пластик шарнир — туршилт дууслаа" : "Эвдрэл — туршилт дууслаа"); break; }
      }
      render(dt); scrT += dt; if (scrT > 0.1) { scrT = 0; screens(); }
    },
    read: () => [["F", S === "beam" ? (F / 1000).toFixed(2) : F.toFixed(1), S === "beam" ? "кН" : "Н"], ["δ", dl.toFixed(dl < 1 ? 3 : 2), "мм"], [S === "beam" ? "M" : "σ", sigma(F).toFixed(S === "beam" ? 2 : 1), S === "beam" ? "кН·м" : "МПа"], ["F_max", S === "beam" ? (peak / 1000).toFixed(2) : peak.toFixed(1), S === "beam" ? "кН" : "Н"], ["Төлөв", done ? "эвдэрсэн" : run ? "ачаалж байна" : "бэлэн"]],
    busy: () => run,
    snap: () => ({ d: +dl.toFixed(5), r: run, dn: done }),
    load(q) { if (!q) return; dl = q.d || 0; F = force(s, dl); run = !!q.r; if (q.dn && !done) finish(); },
  };
}

/* ---------- tens.fatigue — ядрал (S–N муруй) ---------- */
function tFatigue(X) {
  const T = X.T;
  const MAT = { st45: { n: "Ган 45 (нормальчилсан)", s: "Ган 45", su: 610, sf: 930, b: -0.085, Se: 275, col: "#9aa3ad" }, al: { n: "Хөнгөн цагаан 2024-T3", s: "Al 2024", su: 470, sf: 900, b: -0.102, Se: 0, col: "#d0d5dc" }, ti: { n: "Титан Ti-6Al-4V", s: "Ti-6Al-4V", su: 950, sf: 1650, b: -0.095, Se: 510, col: "#a8a29e" } };
  const U = buildUTM(X, { name: "Сервогидравлик машин", cap: "100 кН · 20 Гц" }), yB = 1.75;
  const act = X.add(X.cyl(0.2, 0.2, 0.6, "#9aa4b1", { m: 0.9, r: 0.2 }), U.mx, 1.05, 0); X.tag(act, "Гидравлик поршень — мөчлөгт ачаалал өгнө");
  X.add(X.rbox(1.0, 0.5, 0.6, 0.05, "#1d4ed8", { r: 0.4 }), U.mx + 1.0, 1.25, 0.65).castShadow = true;
  const gL = X.add(wedgeGrip(X, false), U.mx, 1.6, 0), gU = X.add(wedgeGrip(X, true), U.mx, 4, 0); X.tag(gL, "Доод хавчаар (поршень дээр)"); X.tag(gU, "Дээд хавчаар");
  const B = buildBar(X, { rg: 0.12, rG: 0.2, Le: 0.55, Ls: 0.25, g2: 0.55, rs: 22, mat: X.mat("#9aa3ad", { m: 0.75, r: 0.3 }) });
  const crk = X.add(X.cyl(0.125, 0.125, 0.012, "#111827", { seg: 22 }), U.mx, 3, 0); crk.visible = false; X.tag(crk, "Ядралын ан цав");
  const con = buildConsole(X, { label: "Мөчлөг тоолуур", mtag: "Компьютер — S–N муруй" });
  X.label("Дээж", [U.mx + 0.6, 3.4, 0.3]); const lblN = X.label("", U.cell, { cls: "big" });
  const J0 = yB + B.Lh;
  let m, run = false, done = false, lgN = 0, Nf = 0, N = 0, ph = 0, broke = false, gapT = 0, res = null, scrT = 1, data = [];
  const life = () => { const p = X.p, sa = p.sa, sm = p.sm, sar = sa / Math.max(0.05, 1 - sm / m.su); if (sa + sm >= m.su * 0.98) return 1; if (m.Se && sar < m.Se) return Infinity; return Math.max(1, 0.5 * (sar / m.sf) ** (1 / m.b) * 10 ** (0.18 * X.noise(1))); };
  function newSpec() { m = MAT[X.p.mat]; B.top.material = B.bot.material = X.mat(m.col, { m: 0.75, r: 0.3 }); run = done = broke = false; lgN = N = gapT = 0; Nf = life(); res = null; crk.visible = false; X.act("run", { n: "Эхлүүлэх", icon: "play", on: false }); con.setLed(false); X.result(null); }
  function replot() {
    const f = data.filter((d) => isFinite(d.N) && !d.ro && d.mat === X.p.mat), r = data.filter((d) => d.ro && d.mat === X.p.mat);
    X.plotSet(0, f.map((d) => [+Math.log10(d.N).toFixed(3), d.sa])); X.plotSet(1, r.map((d) => [7, d.sa]));
    const fit = f.length >= 3 ? X.linfit(f.map((d) => [Math.log10(2 * d.N), Math.log10(d.sa)])) : null;
    if (fit && fit.a < 0) { const sf = 10 ** fit.b, b = fit.a, pts = []; for (let x = 2; x <= 7.001; x += 0.12) pts.push([+x.toFixed(2), +(sf * (2 * 10 ** x) ** b).toFixed(1)]); X.plotSet(2, pts);
      X.result(`Баскуины хууль σ<sub>a</sub> = σ′<sub>f</sub>(2N)<sup>b</sup>: σ′<sub>f</sub> ≈ <b>${sf.toFixed(0)} МПа</b>, b ≈ <b>${b.toFixed(3)}</b> (R² = ${fit.r2.toFixed(3)}; лавлах σ′<sub>f</sub> = ${m.sf}, b = ${m.b}).${m.Se ? ` Ядралын хязгаар ≈ ${m.Se} МПа-аас доош тасраагүй (10⁷ мөчлөг).` : " Хөнгөн цагаанд ядралын тод хязгаар байхгүй — 10⁷-оос хойш ч бат бэх буурсаар."}`); X.step(5); }
    else X.plotSet(2, []);
  }
  function fail() { broke = done = true; run = false; crk.visible = false; con.setLed(false); X.act("run", { n: "Эхлүүлэх", icon: "play", on: false }); X.note(`💥 Дээж ${sci(N)} мөчлөгт хугарлаа`); X.step(4); X.sync(); }
  function runout() { done = true; run = false; con.setLed(false); X.act("run", { n: "Эхлүүлэх", icon: "play", on: false }); X.note("10⁷ мөчлөгт тасраагүй (runout)"); X.step(4); }
  function render(dt) {
    const amp = run ? 0.04 * X.p.sa / 600 : 0, osc = Math.sin(ph) * amp, ev = -osc / (2 * 0.55);
    gapT = broke ? Math.min(0.18, gapT + (dt || 0) * 0.6) : 0;
    B.shape(0, ev, 0, 0.16, false);
    const J = J0 + osc / 2; B.bot.position.set(U.mx, J, 0); B.top.position.set(U.mx, J + gapT, 0); gL.position.y = 1.6 + osc; act.position.y = 1.05 + osc;
    gU.position.y = J0 + B.Lh - 0.65 + gapT; U.set(gU.position.y + 1.5); crk.position.y = J;
    if (run && N / Nf > 0.85) { crk.visible = true; const f = clamp((N / Nf - 0.85) / 0.15, 0, 1); crk.scale.set(0.3 + 0.75 * f, 1, 0.3 + 0.75 * f); }
  }
  function screens() {
    const p = X.p, smax = p.sm + p.sa, smin = p.sm - p.sa;
    con.scr.set([`N ${sci(N)}`, `σa ${p.sa} σm ${p.sm} МПа`, run ? "▶ 20 Гц" : broke ? "✕ хугарсан" : done ? "○ тасраагүй" : "■ бэлэн"]); lblN.set(`N = ${sci(N)}`);
    const M = con.mon, f = data.filter((d) => d.mat === p.mat && !d.ro && isFinite(d.N)).map((d) => [Math.log10(d.N), d.sa]), r = data.filter((d) => d.mat === p.mat && d.ro).map((d) => [7, d.sa]);
    const ser = [{ pts: Array.from({ length: 25 }, (_, i) => { const x = 0.3 + i * 0.29; return [x, Math.max(m.Se, Math.min(m.su, m.sf * (2 * 10 ** x) ** m.b))]; }), c: "#334155", w: 2 }];
    scope(M.ctx, M.W, M.H, { title: "S–N муруй · " + m.s, xl: "lg N", yl: "σa, МПа", xr: [0, 7.4], yr: [0, m.su * 1.05], ser, pts: [{ pts: f, c: "#f87171" }, { pts: r, c: "#94a3b8" }], dot: run ? [Math.log10(Math.max(1, N)), p.sa] : null, info: [`σmax = ${smax} МПа`, `σmin = ${smin} МПа`, `R = ${(smin / smax).toFixed(2)}`] }); M.refresh();
  }
  return {
    title: "Ядралын туршилт: S–N муруй, Баскуины хууль",
    goal: "Ачааллын далайц σa-ийг өөрчилж хугарах хүртэлх мөчлөгийн тоо N-ийг тодорхойлж, S–N (Вёлерийн) муруй байгуулах, Баскуины хуулийн тогтмолуудыг ба ядралын хязгаарыг олох.",
    kit: ["Сервогидравлик ядралын машин (100 кН, 20 Гц)", "Ачааны мэдрэгч, мөчлөг тоолуур", "Өнгөлсөн дугуй дээж (Ø6 мм)", "Компьютер — S–N муруй"],
    theory: "<p>Мөчлөгт ачаалалд материал бат бэхийн хязгаараас <b>бага</b> хүчдэлд ч ан цав үүсч, ургаж хугардаг — <b>ядрал</b>. Далайц σ<sub>a</sub> = (σ<sub>max</sub> − σ<sub>min</sub>)/2, дундаж σ<sub>m</sub>, R = σ<sub>min</sub>/σ<sub>max</sub>.</p><p><b>Баскуины хууль</b>: σ<sub>a</sub> = σ′<sub>f</sub>(2N<sub>f</sub>)<sup>b</sup>, b ≈ −0.05…−0.12. lg σ<sub>a</sub> – lg 2N шугаман.</p><p>Ган, титанд <b>ядралын хязгаар</b> (≈ 0.5σб) байдаг — түүнээс доош 10⁷ мөчлөгт хугардаггүй; хөнгөн цагаанд байхгүй. Дундаж хүчдэлийн нөлөө (Гудман): σ<sub>ar</sub> = σ<sub>a</sub>/(1 − σ<sub>m</sub>/σ<sub>б</sub>).</p>",
    safety: "Гидравлик машин өндөр даралттай — хамгаалалтын хаалтыг хааж, ажиллаж байхад хавчаарт хүрэхгүй.",
    steps: ["Дээжийг хавчааранд хавчиж, тэгшилнэ (бэлэн)", "Ачааллын далайц σa, дундаж σm-ийг тохируулна", "«Эхлүүлэх» — мөчлөгийг тоолно (хурдасгасан)", "Хугарах эсвэл 10⁷ мөчлөгт хүрэхэд зогсоно", "«Бүртгэх» — цэгийг S–N графикт нэмнэ, «Шинэ дээж»", "Дор хаяж 4–5 өөр далайцаар давтаж Баскуины тогтмолыг олно"],
    params: [{ k: "mat", n: "Материал", opts: opts(MAT), v: "st45" }, { k: "sa", n: "Ачааллын далайц σa", u: "МПа", min: 100, max: 600, step: 10, v: 340 }, { k: "sm", n: "Дундаж хүчдэл σm", u: "МПа", min: 0, max: 200, step: 10, v: 0 }],
    actions: [{ k: "run", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "new", n: "Шинэ дээж", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "lg N", y: "σa, МПа", type: "scatter", xr: [0, 7.5], series: [{ n: "Хугарсан", c: "#e11d48" }, { n: "Тасраагүй", c: "#94a3b8" }, { n: "Баскуин", c: "#2563eb" }] },
    cols: ["Материал", "σa, МПа", "σm, МПа", "N", "Үр дүн"],
    view: { pos: [3.4, 6.2, 15.5], target: [-0.6, 3.8, 0] },
    reset() { data = []; X.plotClear(); newSpec(); render(0); X.step(0); },
    onParam(k) { if (k === "mat") { newSpec(); replot(); } else if (!run && !done) Nf = life(); X.step(1); },
    onAction(k) {
      if (k === "run") { if (done) return X.note("«Бүртгэх» эсвэл «Шинэ дээж» дарна уу", true); if (!run && N === 0) Nf = life(); run = !run; X.act("run", { n: run ? "Зогсоох" : "Үргэлжлүүлэх", icon: run ? "pause" : "play", on: run }); con.setLed(run); if (run) X.step(2); }
      else if (k === "new") newSpec();
      else if (k === "rec") { if (!done) return X.note("Туршилт дуусаагүй байна", true); const ro = !broke; data.push({ mat: X.p.mat, sa: X.p.sa, sm: X.p.sm, N: ro ? 1e7 : Math.round(N), ro }); X.row([m.s, X.p.sa, X.p.sm, ro ? "> 1·10⁷" : sci(N), ro ? "тасраагүй" : "хугарсан"]); replot(); newSpec(); }
    },
    tick(dt) {
      if (run) { ph += dt * 2 * Math.PI * 3.2; lgN += dt * 0.62; N = Math.min(10 ** lgN, 1e7); if (N >= Nf) { N = Nf; fail(); } else if (N >= 1e7) runout(); }
      render(dt); scrT += dt; if (scrT > 0.1) { scrT = 0; screens(); }
    },
    read: () => [["N", sci(N), "мөчлөг"], ["σa", X.p.sa, "МПа"], ["σmax", X.p.sm + X.p.sa, "МПа"], ["Төлөв", broke ? "хугарсан" : done ? "тасраагүй (runout)" : run ? "ачаалж байна" : "бэлэн"]],
    busy: () => run,
    snap: () => ({ l: +lgN.toFixed(4), r: run, b: broke, d: done, Nf: isFinite(Nf) ? Nf : -1, data }),
    load(s) { if (!s) return; lgN = s.l; N = Math.min(10 ** lgN, 1e7); run = s.r; broke = s.b; done = s.d; Nf = s.Nf < 0 ? Infinity : s.Nf; data = s.data || data; },
  };
}

/* ---------- tens.hard — Бринеллийн хатуулаг ---------- */
function tBrinell(X) {
  const T = X.T;
  const MAT = { st3: { n: "Ст3 ган", HB: 130, col: "#9aa3ad", k: 3.4, r: 30 }, st45: { n: "Ган 45 (нормальчилсан)", HB: 200, col: "#8a939e", k: 3.4, r: 30 }, ci: { n: "Саарал ширэм СЧ20", HB: 190, col: "#6b7280", k: 1.05, r: 30 },
    br: { n: "Гууль ЛС59-1", HB: 110, col: "#d4a83a", k: 3.6, r: 10 }, al: { n: "Хөнгөн цагаан 6061-T6", HB: 95, col: "#d0d5dc", k: 3.3, r: 10 }, cu: { n: "Зэс (зөөлрүүлсэн)", HB: 45, col: "#c47c4b", k: 4.9, r: 10 } };
  const mx = -1.6, body = "#3f5f7f";
  X.add(X.rbox(2.6, 0.7, 2.4, 0.1, body, { r: 0.45 }), mx, 0, 0);
  const colm = X.add(X.rbox(1.5, 5.0, 1.0, 0.1, body, { r: 0.45 }), mx, 0.6, -0.8); X.tag(colm, "Бринеллийн хатуулаг хэмжигч (жингийн хөшүүрэгтэй)");
  X.add(X.rbox(1.6, 1.5, 2.2, 0.12, body, { r: 0.45 }), mx, 5.3, -0.1);
  const scr = X.screen(1.1, 0.5, { px: 320 }); scr.mesh.position.set(mx, 6.1, 1.012); X.g.add(scr.mesh);
  X.add(X.text("HBW · ISO 6506", { w: 1.2, size: 40, color: "#e2e8f0" }), mx, 5.55, 1.012);
  const anvY = 2.55, spH = 0.45, spTop = anvY + 0.18 + spH;
  X.add(X.cyl(0.16, 0.16, anvY - 0.7, "#cbd5e1", { m: 0.85, r: 0.25 }), mx, 0.7, 0.3);
  const wheel = X.add(new T.Mesh(new T.TorusGeometry(0.5, 0.05, 8, 32), X.mat("#1f2937", { m: 0.5 })), mx, 1.5, 0.3); wheel.rotation.x = Math.PI / 2; X.tag(wheel, "Ширээ өргөх дугуй");
  const anv = X.add(X.cyl(0.55, 0.55, 0.18, "#9aa4b1", { m: 0.85, r: 0.3 }), mx, anvY, 0.3); X.tag(anv, "Ширээ (дөш)");
  const spec = X.add(X.cyl(0.72, 0.72, spH, "#9aa3ad", { m: 0.75, r: 0.3, seg: 40 }), mx, anvY + 0.18, 0.3); X.tag(spec, "Дээж — өнгөлсөн гадаргуу");
  const ind = new T.Group(); X.add(ind, mx, spTop + 0.6, 0.3);
  const ball = X.sphere(0.12, "#e5e7eb", { m: 0.9, r: 0.12 }); ball.position.y = 0.12; ind.add(ball);
  const sh = X.cyl(0.085, 0.085, 2.0, "#cbd5e1", { m: 0.85, r: 0.25 }); sh.position.y = 0.22; ind.add(sh); X.tag(ind, "Индентор — хатуу хайлшин бөмбөлөг");
  const hanger = new T.Group(); X.add(hanger, mx + 1.0, 1.2, -0.8); hanger.add(X.cyl(0.04, 0.04, 4.1, "#9aa4b1", { m: 0.8 }));
  const discs = []; for (let i = 0; i < 6; i++) { const d = X.cyl(0.32, 0.32, 0.13, i % 2 ? "#374151" : "#4b5563", { m: 0.6 }); d.position.y = 0.3 + i * 0.14; hanger.add(d); discs.push(d); } X.tag(hanger, "Ачааны жин (хөшүүргээр)");
  const mic = new T.Group(); X.add(mic, 2.2, 0, 1.0, -0.4);
  mic.add(X.cyl(0.42, 0.45, 0.12, "#1f2937", { m: 0.4 })); const mt = X.cyl(0.16, 0.16, 1.1, "#334155", { m: 0.5 }); mt.position.y = 0.1; mic.add(mt); const me = X.cyl(0.12, 0.12, 0.3, "#111827"); me.position.y = 1.2; mic.add(me);
  X.tag(mic, "Бринеллийн микроскоп ×20 — дарж хэмжинэ", () => measure());
  X.add(X.bottle({ label: "Спирт", color: "#0e7490", h: 0.9, r: 0.26 }), 3.4, 0, -1.6);
  const indents = [], idGeo = new T.CircleGeometry(1, 30); idGeo.rotateX(-Math.PI / 2);
  const ov = X.overlay({ title: "Бринеллийн микроскоп ×20", round: true, w: 260, h: 260, hidden: true });
  X.label("Индентор", [mx + 0.5, spTop + 1.6, 0.6]); X.label("Микроскоп", [2.2, 1.7, 1.0]);
  let ph = 0, pt = 0, depth = 0, d = 0, d1 = 0, d2 = 0, HB = 0, meas = false, res = null, scrT = 1, nInd = 0, bars = [];
  const Fk = () => +X.p.F, D = () => +X.p.D, M = () => MAT[X.p.mat];
  const dOf = (F, Dd, hb) => { const q = Dd - 2 * F / (Math.PI * Dd * hb); return q <= 0 ? Dd * 0.99 : Math.min(Dd * 0.99, Math.sqrt(Dd * Dd - q * q)); };
  const hbOf = (F, Dd, dd) => 2 * F / (Math.PI * Dd * (Dd - Math.sqrt(Math.max(0, Dd * Dd - dd * dd))));
  function setup() { spec.material = X.mat(M().col, { m: 0.75, r: 0.28 }); const n = { 250: 1, 500: 2, 1000: 3, 3000: 6 }[Fk()] || 2; discs.forEach((q, i) => (q.visible = i < n)); ball.scale.setScalar(D() / 10 * 0.6 + 0.4); }
  function clearIndents() { indents.forEach((m) => X.g.remove(m)); indents.length = 0; nInd = 0; }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, pxmm = D() >= 10 ? 22 : 44; c.fillStyle = "#cfd5dc"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(90,100,110,${0.08 + (i % 5) * 0.03})`; c.beginPath(); c.moveTo(0, i * 4.5); c.lineTo(W, i * 4.5 + 30); c.stroke(); }
    if (d) { const r1 = d1 / 2 * pxmm, r2 = d2 / 2 * pxmm, g = c.createRadialGradient(W / 2 - r1 * 0.3, H / 2 - r1 * 0.3, r1 * 0.1, W / 2, H / 2, r1); g.addColorStop(0, "#9aa3ad"); g.addColorStop(0.7, "#4b5563"); g.addColorStop(1, "#1f2937");
      c.fillStyle = g; c.beginPath(); c.ellipse(W / 2, H / 2, r1, r2, 0, 0, 7); c.fill(); c.strokeStyle = "#0f172a"; c.lineWidth = 2; c.stroke(); }
    c.strokeStyle = "#111827"; c.fillStyle = "#111827"; c.lineWidth = 1; c.font = "600 10px ui-monospace, monospace"; c.textAlign = "center";
    const span = W * 0.8 / pxmm, x0 = W / 2 - span / 2 * pxmm; c.beginPath(); c.moveTo(x0, H * 0.78); c.lineTo(x0 + span * pxmm, H * 0.78); c.stroke();
    for (let i = 0; i <= Math.round(span * 10); i++) { const x = x0 + i / 10 * pxmm, mj = i % 10 === 0; c.beginPath(); c.moveTo(x, H * 0.78); c.lineTo(x, H * 0.78 - (mj ? 10 : i % 5 === 0 ? 7 : 4)); c.stroke(); if (mj) c.fillText(String(i / 10), x, H * 0.78 + 12); }
    c.strokeStyle = "rgba(220,38,38,.8)"; c.beginPath(); c.moveTo(W / 2, 20); c.lineTo(W / 2, H - 20); c.moveTo(20, H / 2); c.lineTo(W - 20, H / 2); c.stroke();
    if (d) { c.fillStyle = "#7f1d1d"; c.font = "700 12px Manrope, sans-serif"; c.fillText(`d₁ = ${d1.toFixed(2)} мм   d₂ = ${d2.toFixed(2)} мм`, W / 2, 28); }
  }
  function measure() {
    if (!d) return X.note("Эхлээд «Ачаалах» дарж ул мөр гаргана уу", true);
    meas = true; ov.show(true); drawOv(); HB = hbOf(Fk(), D(), (d1 + d2) / 2); const dm = (d1 + d2) / 2, ok = dm >= 0.24 * D() && dm <= 0.6 * D(), ratio = Fk() / D() ** 2;
    res = `d = (d₁ + d₂)/2 = (${d1.toFixed(2)} + ${d2.toFixed(2)})/2 = ${dm.toFixed(2)} мм → <b>HBW ${D()}/${Fk()} = ${HB.toFixed(0)}</b>; σб ≈ ${M().k}·HB ≈ ${(M().k * HB).toFixed(0)} МПа.` +
      (ok ? "" : ` ⚠️ d/D = ${(dm / D()).toFixed(2)} нь 0.24–0.6 мужаас гадуур — ачааллыг ${dm > 0.6 * D() ? "багасгах" : "нэмэгдүүлэх"} хэрэгтэй.`) + (Math.abs(ratio - M().r) > 1 ? ` F/D² = ${ratio.toFixed(1)} (энэ материалд ${M().r} зөвлөмжтэй).` : "");
    X.result(res); X.step(4); X.sync();
  }
  return {
    title: "Бринеллийн хатуулаг (HBW)",
    goal: "Хатуу бөмбөлгийг тогтоосон хүчээр дарж үлдээсэн ул мөрийн диаметрийг микроскопоор хэмжиж Бринеллийн хатуулаг HB-г тооцох, материалуудыг харьцуулж бат бэхийг ойролцоолох.",
    kit: ["Бринеллийн хатуулаг хэмжигч (187.5–3000 кгс)", "Хатуу хайлшин бөмбөлөг Ø10, Ø5, Ø2.5 мм", "Бринеллийн микроскоп ×20 (0.05 мм хуваарь)", "Өнгөлсөн дээжүүд", "Спирт, даавуу"],
    theory: "<p>Бринеллийн хатуулаг: <b>HB = 2F/(πD(D − √(D² − d²)))</b>, F — кгс, D — бөмбөлгийн, d — ул мөрийн диаметр (мм). SI-д HBW = 0.102·2F/(πD(D − √(D² − d²))), F — Н.</p><p>Хүчийг материалын дагуу сонгоно: <b>F/D² = 30</b> (ган, ширэм), 10 (зэс, гууль, хөнгөн цагааны хайлш), 5…2.5 (зөөлөн металл). Хүчинтэй хэмжилтэд <b>0.24D ≤ d ≤ 0.6D</b>. Ачааг 10–15 с барина.</p><p>Ганд бат бэхийн хязгаар ойролцоогоор <b>σб ≈ 3.4·HB</b> (МПа).</p>",
    safety: "Ачаалах үед индентор ба дээжийн хооронд гар оруулахгүй. Жин хөшүүргийг гэнэт сулруулахгүй.",
    steps: ["Дээжийн гадаргууг өнгөлж, спиртээр арчина (бэлэн)", "Бөмбөлгийн диаметр D ба хүч F-ийг материалын дагуу сонгоно", "«Ачаалах» — индентор доошилж, ачааг 12 с барина", "Ачааг аваад ул мөр үлдэнэ", "«Хэмжих» — микроскопоор d₁, d₂-г уншиж HB-г тооцно", "«Бүртгэх» — өөр материал, ачаагаар давтан харьцуулна"],
    params: [{ k: "mat", n: "Материал", opts: opts(MAT), v: "st3" }, { k: "F", n: "Ачаа F", opts: [["3000", "3000 кгс (29.42 кН)"], ["1000", "1000 кгс (9.81 кН)"], ["500", "500 кгс (4.90 кН)"], ["250", "250 кгс (2.45 кН)"]], v: "3000" }, { k: "D", n: "Бөмбөлгийн диаметр D", opts: [["10", "10 мм"], ["5", "5 мм"], ["2.5", "2.5 мм"]], v: "10" }],
    actions: [{ k: "load", n: "Ачаалах", pri: true, icon: "play" }, { k: "meas", n: "Хэмжих", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Материал", y: "HB", type: "line" },
    cols: ["Материал", "D/F", "d₁, мм", "d₂, мм", "HB"],
    view: { pos: [3.0, 5.6, 13.5], target: [-0.4, 3.0, 0] },
    reset() { ph = 0; d = d1 = d2 = HB = 0; meas = false; res = null; bars = []; clearIndents(); setup(); ov.show(false); X.result(null); X.bars([]); X.step(0); X.step(1); },
    onParam(k) { if (ph) return; if (k === "mat") { clearIndents(); d = 0; ov.show(false); } setup(); },
    onAction(k) {
      if (k === "load") { if (ph) return; if (nInd >= 7) { clearIndents(); X.note("Дээжийг эргүүлж шинэ гадаргуу гаргалаа"); } ph = 1; pt = 0; d = 0; meas = false; ov.show(false); X.step(2); }
      else if (k === "meas") measure();
      else if (k === "rec") { if (!meas) return X.note("Эхлээд ул мөрийг хэмжинэ үү", true); X.row([M().n.split(" (")[0], `${D()}/${Fk()}`, +d1.toFixed(2), +d2.toFixed(2), +HB.toFixed(0)]);
        bars.push([M().n.split(" ")[0], +HB.toFixed(0), M().col]); if (bars.length > 8) bars.shift(); X.bars(bars.map((b) => [b[0], b[1], b[2] === "#d0d5dc" ? "#94a3b8" : b[2]])); X.step(5); }
    },
    tick(dt) {
      const hv = (D() - Math.sqrt(Math.max(0, D() ** 2 - dOf(Fk(), D(), M().HB) ** 2))) / 2 * 0.025;
      if (ph === 1) { pt += dt; ind.position.y = spTop + 0.6 * (1 - Math.min(1, pt / 1.0)); if (pt >= 1) { ph = 2; pt = 0; } }
      else if (ph === 2) { pt += dt; depth = hv * Math.min(1, pt / 1.2); ind.position.y = spTop - depth; hanger.position.y = 1.2 - 0.15 * Math.min(1, pt / 1.2); if (pt >= 1.2) { ph = 3; pt = 0; X.step(3); } }
      else if (ph === 3) { pt += dt; if (pt >= 3) { ph = 4; pt = 0; } }
      else if (ph === 4) { pt += dt; ind.position.y = spTop - depth + 0.6 * Math.min(1, pt); hanger.position.y = 1.05 + 0.15 * Math.min(1, pt);
        if (pt >= 1) { ph = 0; d = dOf(Fk(), D(), M().HB * (1 + X.noise(0.015))); d1 = d * (1 + X.noise(0.006)); d2 = d * (1 + X.noise(0.006));
          const a = nInd * 1.05, rr = nInd ? 0.42 : 0, m = new T.Mesh(idGeo, X.mat("#30353c", { m: 0.6, r: 0.5 })); m.scale.setScalar(Math.max(0.02, d * 0.024 * (10 / D()) ** 0.3)); m.position.set(mx + Math.cos(a) * rr, spTop + 0.003, 0.3 + Math.sin(a) * rr); X.g.add(m); indents.push(m); nInd++;
          ind.position.y = spTop + 0.6; X.note("Ул мөр үлдлээ — «Хэмжих» (эсвэл микроскоп дээр дарна)"); } }
      scrT += dt; if (scrT > 0.1) { scrT = 0; scr.set([`F ${Fk()} кгс  D ${D()} мм`, ph === 3 ? `Барих ${Math.min(12, pt * 4).toFixed(0)} / 12 с` : ph ? "Ачаалж байна…" : meas ? `HB ${HB.toFixed(0)}` : "Бэлэн"]); }
    },
    read: () => [["F", (Fk() * 9.80665 / 1000).toFixed(2), "кН"], ["d", d ? ((d1 + d2) / 2).toFixed(2) : "—", d ? "мм" : ""], ["HB", meas ? HB.toFixed(0) : "—"], ["Төлөв", ph === 3 ? `ачаа барьж байна ${Math.min(12, pt * 4).toFixed(0)} с` : ph ? "ачаалж байна" : d ? (meas ? "хэмжсэн" : "ул мөр бэлэн") : "бэлэн"]],
    busy: () => ph > 0,
    snap: () => ({ ph, d: +d.toFixed(4), d1: +d1.toFixed(4), d2: +d2.toFixed(4), m: meas }),
    load(s) { if (!s) return; ph = s.ph; d = s.d; d1 = s.d1; d2 = s.d2; if (s.m && !meas && d) measure(); meas = s.m; },
  };
}

/* ---------- tens.hard:mohs — Моосын хатуулгийн шкал ---------- */
function tMohs(X) {
  const T = X.T;
  const REF = [["Тальк", 1, "#e7e5e4"], ["Гипс", 2, "#f5f5f4"], ["Кальцит", 3, "#fef3c7"], ["Флюорит", 4, "#a78bfa"], ["Апатит", 5, "#86efac"], ["Ортоклаз", 6, "#fecaca"], ["Кварц", 7, "#e0f2fe"], ["Топаз", 8, "#fcd34d"], ["Корунд", 9, "#60a5fa"], ["Алмаз", 10, "#f8fafc"]];
  const TOOLS = [["nail", "Хумс", 2.5], ["coin", "Зэс зоос", 3.5], ["knife", "Ган хутга", 5.5], ["glass", "Шил", 5.5], ["plate", "Шаазан хавтан", 6.5]];
  const UNK = { a: { n: "Дээж A — цагаан, сувдан гялбаа, хавтгай талст", id: "Гипс", H: 2, streak: "цагаан", col: "#f1efe9" }, b: { n: "Дээж B — тунгалаг цагаан, шилэн, ромбоэдр хагарал", id: "Кальцит", H: 3, streak: "цагаан", col: "#fbf5df" },
    c: { n: "Дээж C — ягаан-нил, шилэн, куб талст", id: "Флюорит", H: 4, streak: "цагаан", col: "#9f7aea" }, d: { n: "Дээж D — хар, металлын гялбаа, соронзонд татагдана", id: "Магнетит", H: 6, streak: "хар", col: "#2b2b2e" },
    e: { n: "Дээж E — улаан хүрэн, хагас металлын гялбаа", id: "Гематит", H: 5.8, streak: "улаан хүрэн", col: "#5b2a24" }, f: { n: "Дээж F — тунгалаг, шилэн, хясаан хугарал", id: "Кварц", H: 7, streak: "—", col: "#eef6fb" },
    g: { n: "Дээж G — хар улаан, шилэн, 12 талт талст", id: "Гранат", H: 7.5, streak: "—", col: "#7f1d1d" }, h: { n: "Дээж H — хөх, шилэн, зургаан өнцөгт", id: "Корунд (сапфир)", H: 9, streak: "—", col: "#1d4ed8" } };
  const MIN = [["Тальк", 1], ["Гипс", 2], ["Галит", 2.5], ["Кальцит", 3], ["Флюорит", 4], ["Апатит", 5], ["Гематит", 5.8], ["Магнетит", 6], ["Ортоклаз", 6], ["Кварц", 7], ["Гранат", 7.5], ["Топаз", 8], ["Корунд (сапфир)", 9], ["Алмаз", 10]];
  const TST = TOOLS.map(([k, n, h]) => [k, n, h]).concat(REF.map(([n, h], i) => ["m" + (i + 1), n, h]));
  /* ---- 3D ---- */
  const tray = X.add(X.rbox(6.4, 0.18, 1.3, 0.05, "#8b5a2b", { r: 0.7 }), -0.6, 0, -1.7); X.tag(tray, "Моосын шкалын эталон эрдсүүд (1–10)");
  X.add(X.text("Моосын шкал", { w: 1.9, size: 50, color: "#78350f" }), -0.6, 0.6, -2.36);
  const rest = {}, meshes = {}, ico = new T.IcosahedronGeometry(1, 0), dod = new T.DodecahedronGeometry(1, 0);
  REF.forEach(([n, h, c], i) => { const m = new T.Mesh(i % 2 ? dod : ico, X.mat(c, { flat: true, r: h >= 7 ? 0.15 : 0.5, m: 0, op: h === 7 || h === 10 ? 0.8 : 1 })); m.scale.set(0.2, 0.17, 0.2); X.add(m, -3.3 + i * 0.6, 0.35, -1.7); m.rotation.set(i, i * 2, 0);
    X.tag(m, `${h} — ${n}`); meshes["m" + (i + 1)] = m; rest["m" + (i + 1)] = m.position.clone(); const t = X.text(String(h), { w: 0.26, size: 48, color: "#fff7ed" }); t.position.set(-3.3 + i * 0.6, 0.1, -1.04); X.g.add(t); });
  const nail = new T.Group(); nail.add(X.cyl(0.09, 0.09, 0.6, "#e8b796", { r: 0.7 })); const nt = X.sphere(0.09, "#f5d0c5"); nt.position.y = 0.6; nail.add(nt);
  const coin = X.cyl(0.2, 0.2, 0.04, "#b87333", { m: 0.85, r: 0.3 });
  const knife = new T.Group(); const bl = X.box(0.7, 0.02, 0.14, "#d1d5db", { m: 0.9, r: 0.2 }); bl.position.x = 0.35; knife.add(bl); const hd = X.box(0.45, 0.07, 0.16, "#111827"); hd.position.x = -0.22; knife.add(hd);
  const glass = X.box(0.8, 0.03, 0.55, X.glass()); const plate = X.box(0.6, 0.05, 0.4, "#f8fafc", { r: 0.8 });
  [["nail", nail, 3.1, 0.4], ["coin", coin, 3.9, 0.4], ["knife", knife, 4.9, 0.4], ["glass", glass, 3.5, 1.4], ["plate", plate, 4.7, 1.4]].forEach(([k, m, x, z]) => { X.add(m, x, k === "nail" ? 0.1 : 0.02, z); if (k === "nail") m.rotation.z = Math.PI / 2; meshes[k] = m; rest[k] = m.position.clone(); X.tag(m, TOOLS.find((t) => t[0] === k).slice(1).join(" — H ≈ ")); });
  X.add(X.cyl(0.6, 0.65, 0.12, "#1f2937", { r: 0.8 }), -0.4, 0, 0.9);
  const smp = new T.Mesh(dod, X.mat("#ffffff", { flat: true, r: 0.4 })); smp.scale.set(0.5, 0.36, 0.45); X.add(smp, -0.4, 0.45, 0.9); X.tag(smp, "Үл мэдэгдэх эрдэс");
  const scratch = X.add(X.box(0.5, 0.012, 0.035, "#1f2937"), -0.4, 0.82, 0.95); scratch.rotation.y = 0.4; scratch.visible = false;
  const streak = X.add(X.box(0.32, 0.006, 0.06, "#ffffff"), 4.7, 0.075, 1.4); streak.visible = false;
  const lens = new T.Group(); X.add(lens, 1.4, 0.05, 1.6, 0.5); const lr = new T.Mesh(new T.TorusGeometry(0.28, 0.035, 8, 28), X.mat("#111827")); lr.rotation.x = Math.PI / 2; lens.add(lr); const lg = X.cyl(0.27, 0.27, 0.02, X.glass()); lens.add(lg); X.tag(lens, "Томруулдаг шил ×10");
  X.label("Үл мэдэгдэх эрдэс", [-0.4, 1.3, 0.9]); X.label("Зураасны хавтан", [4.7, 0.5, 1.4]);
  /* ---- төлөв ---- */
  let anim = null, last = null, tests = [], strk = null;
  const U0 = () => UNK[X.p.smp], tester = () => TST.find((t) => t[0] === X.p.tst);
  function bracket() { let lo = 0, hi = 10.5; for (const t of tests) { if (t.r > 0) hi = Math.min(hi, t.h); else if (t.r < 0) lo = Math.max(lo, t.h); else { lo = Math.max(lo, t.h - 0.25); hi = Math.min(hi, t.h + 0.25); } } return [lo, hi]; }
  function showBars() { X.bars(tests.map((t) => [t.n.slice(0, 7), t.h, t.r > 0 ? "#16a34a" : t.r < 0 ? "#e11d48" : "#f59e0b"])); const [lo, hi] = bracket(); X.chartCfg({ lines: [lo > 0 ? { y: lo, n: "доод " + lo, c: "#e11d48" } : null, hi < 10.5 ? { y: hi, n: "дээд " + hi, c: "#16a34a" } : null].filter(Boolean) }); }
  function conclude() {
    const [lo, hi] = bracket(); if (lo <= 0 || hi > 10) return X.result(null);
    const cand = MIN.filter(([, h]) => h >= lo - 0.01 && h <= hi + 0.01), u = U0();
    X.result(`Зураасны туршилтаас <b>${lo} ≤ H ≤ ${hi}</b>. Энэ мужид: ${cand.map(([n, h]) => `${n} (${h})`).join(", ") || "—"}.${cand.length <= 3 && cand.some(([n]) => n === u.id) ? ` Гялбаа, өнгө${strk ? ", зураасны өнгө (" + strk + ")" : ""}-ийг тооцвол → <b>${u.id}</b> (Моос ${u.H}).` : " Мужийг нарийсгахын тулд өөр эталоноор зурна уу."}`);
    if (hi - lo <= 2) X.step(4);
  }
  function setSample() { const u = U0(); smp.material = X.mat(u.col, { flat: true, r: u.H >= 7 ? 0.12 : 0.45, m: u.id === "Магнетит" || u.id === "Гематит" ? 0.6 : 0, op: u.id === "Кварц" ? 0.85 : 1 }); scratch.visible = false; streak.visible = false; tests = []; strk = null; last = null; showBars(); X.result(null); }
  return {
    title: "Моосын хатуулгийн шкал: зураасны туршилт, эрдэс таних",
    goal: "Үл мэдэгдэх эрдсийг Моосын эталон эрдэс болон энгийн багажаар (хумс, зоос, хутга, шил) зурж харьцангуй хатуулгийг тогтоох, зураасны өнгө ба гялбаагаар эрдсийг таних.",
    kit: ["Моосын шкалын эталон 1–10 (тальк … алмаз)", "Хумс (2.5), зэс зоос (3.5), ган хутга (5.5), шил (5.5)", "Шаазан хавтан (6.5) — зураасны өнгө", "Томруулдаг шил ×10", "Үл мэдэгдэх эрдсийн дээжүүд"],
    theory: "<p><b>Моосын шкал</b> — харьцангуй (эрэмбийн) хатуулаг: эрдэс өөрөөсөө зөөлөн эрдсийг зурдаг. 1 тальк, 2 гипс, 3 кальцит, 4 флюорит, 5 апатит, 6 ортоклаз, 7 кварц, 8 топаз, 9 корунд, 10 алмаз.</p><p>Шкал шугаман биш: үнэмлэхүй хатуулгаар (Кнуп) корунд ≈ 2000, алмаз ≈ 7000 — 9→10 алхам хамгийн том.</p><p>Хэрэв A нь B-г зурвал H<sub>A</sub> &gt; H<sub>B</sub>. Зураас мөн эсэхийг хуруугаар арчиж шалгана (зөөлөн эрдсийн нунтаг арчигдана). <b>Зураасны өнгө</b> (шаазан хавтан дээр) өнгөнөөс илүү найдвартай: гематит — улаан хүрэн, магнетит — хар.</p>",
    safety: "Хурц ирмэгтэй эрдэс, хутга, шилийг болгоомжтой барина. Нүдэнд нунтаг орохоос сэргийлнэ.",
    steps: ["Үл мэдэгдэх дээжийг сонгож гадаад шинжийг (өнгө, гялбаа, хэлбэр) тэмдэглэнэ", "Багаж/эталон сонгоод «Зурах» — дээж дээр зураас үлдэх эсэхийг харна", "Зураас үлдвэл багаж илүү хатуу, үлдээгүй бол дээж илүү хатуу", "Хатуулгийн мужийг нарийсгах хүртэл өөр эталоноор давтана", "«Зураасны өнгө» туршилт хийж, эрдсийг тодорхойлно", "Үр дүнг «Бүртгэх»"],
    params: [{ k: "smp", n: "Үл мэдэгдэх дээж", opts: opts(UNK), v: "c" }, { k: "tst", n: "Зурах багаж / эталон", opts: TST.map(([k, n, h]) => [k, `${n} (${h})`]), v: "coin" }],
    actions: [{ k: "scr", n: "Зурах", pri: true, icon: "play" }, { k: "streak", n: "Зураасны өнгө", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Туршсан багаж", y: "Моосын хатуулаг", yr: [0, 10], type: "line" },
    cols: ["Дээж", "Багаж", "H", "Үр дүн"],
    view: { pos: [1.0, 6.2, 10.5], target: [0.4, 0.4, 0] },
    reset() { anim = null; Object.entries(rest).forEach(([k, p]) => meshes[k].position.copy(p)); setSample(); X.step(0); },
    onParam(k) { if (k === "smp") setSample(); },
    onAction(k) {
      if (anim) return;
      if (k === "scr") { const [key, n, h] = tester(), u = U0(), r = h > u.H + 0.25 ? 1 : h < u.H - 0.25 ? -1 : 0; anim = { k: key, t: 0, to: new T.Vector3(-0.4, 0.95, 0.9), r }; last = { n, h, r }; X.step(1); }
      else if (k === "streak") { anim = { k: "smp", t: 0, to: new T.Vector3(4.7, 0.3, 1.4), from: smp.position.clone() }; }
      else if (k === "rec") { if (!last) return X.note("Эхлээд «Зурах» дарна уу", true); const u = U0(); X.row([X.p.smp.toUpperCase(), last.n, last.h, last.r > 0 ? "зурсан (багаж хатуу)" : last.r < 0 ? "зураагүй (дээж хатуу)" : "хоёулаа бага зэрэг"]);
        if (!tests.some((t) => t.n === last.n)) tests.push(last); showBars(); conclude(); X.step(5); void u; }
    },
    tick(dt) {
      if (!anim) return; anim.t += dt; const a = anim, m = a.k === "smp" ? smp : meshes[a.k], home = a.k === "smp" ? a.from : rest[a.k], T1 = 0.7, T2 = 1.6, T3 = 2.3;
      if (a.t < T1) m.position.lerpVectors(home, a.to, sstep(0, 1, a.t / T1)).y += Math.sin(Math.PI * a.t / T1) * 0.6;
      else if (a.t < T2) { m.position.copy(a.to); m.position.x += Math.sin((a.t - T1) * 14) * 0.18; if (a.k === "smp" && a.t > T1 + 0.3) { const u = U0(); streak.visible = true; streak.material = X.mat(u.H < 6.5 ? (u.streak === "хар" ? "#1f2937" : u.streak === "улаан хүрэн" ? "#8b2e1a" : "#e7e5e4") : "#9ca3af", {}); } }
      else if (a.t < T3) m.position.lerpVectors(a.to, home, sstep(0, 1, (a.t - T2) / (T3 - T2)));
      else { m.position.copy(home); if (a.k === "smp") { const u = U0(); strk = u.H < 6.5 ? u.streak : "зураасгүй (хавтангаас хатуу)"; X.note("Зураасны өнгө: " + strk); X.step(4); conclude(); }
        else { scratch.visible = a.r >= 0; X.note(a.r > 0 ? "✓ Дээж дээр зураас үлдлээ — багаж илүү хатуу" : a.r < 0 ? "✗ Зураас үлдсэнгүй, багаж дээр нунтаг — дээж илүү хатуу" : "≈ Хоёулаа бага зэрэг зурагдлаа — хатуулаг ойролцоо"); X.step(2); X.step(3); }
        anim = null; }
    },
    read: () => { const [lo, hi] = bracket(), t = tester(); return [["Багаж", `${t[1]} (${t[2]})`], ["Сүүлийн үр дүн", last ? (last.r > 0 ? "зурсан" : last.r < 0 ? "зураагүй" : "ойролцоо") : "—"], ["Хатуулгийн муж", lo > 0 || hi <= 10 ? `${lo}–${Math.min(hi, 10)}` : "—"], ["Зураасны өнгө", strk || "—"]]; },
    busy: () => !!anim,
    snap: () => ({ tests, strk }),
    load(s) { if (!s) return; tests = s.tests || []; strk = s.strk || null; showBars(); conclude(); },
  };
}

/* ---------- tens.impact — Шарпигийн цохилтын туршилт ---------- */
function tImpact(X) {
  const T = X.T, m = 20.5, Lr = 0.8, g = 9.81, a0 = 150 * Math.PI / 180, E0 = m * g * Lr * (1 - Math.cos(a0)), Ef = 0.9;
  const MAT = { s275: { n: "Ган S275 (ОСТ — BCC)", s: "S275", US: 160, LS: 6, T0: -15, C: 16, col: "#9aa3ad" }, s355: { n: "Ган S355J2 (нарийн ширхэгт, BCC)", s: "S355J2", US: 210, LS: 8, T0: -45, C: 14, col: "#8a939e" },
    al: { n: "Хөнгөн цагаан 6061-T6 (FCC)", s: "Al 6061", US: 19, LS: 15, T0: -100, C: 60, col: "#d0d5dc" }, ss: { n: "Зэвэрдэггүй ган 304 (FCC)", s: "AISI 304", US: 215, LS: 180, T0: -160, C: 60, col: "#c4c9cf" } };
  const KVof = (M, t) => M.LS + (M.US - M.LS) / 2 * (1 + Math.tanh((t - M.T0) / M.C));
  const mx = -1.4, yP = 6.4, Lv = 4.6, yI = yP - Lv;
  X.add(X.rbox(3.6, 0.6, 2.2, 0.1, "#334155", { r: 0.45 }), mx, 0, 0);
  const col = X.add(X.rbox(0.8, 6.3, 0.6, 0.08, "#475569", { r: 0.45 }), mx, 0.6, -0.9); X.tag(col, `Шарпигийн дүүжин цохилтын машин (${E0.toFixed(0)} Ж)`);
  const hub = X.add(X.cyl(0.3, 0.3, 0.75, "#1f2937", { m: 0.5 }), mx, yP, -0.75); hub.rotation.x = Math.PI / 2;
  const pend = new T.Group(); X.add(pend, mx, yP, 0);
  const arm = X.box(0.12, Lv - 0.3, 0.1, "#cbd5e1", { m: 0.85, r: 0.25 }); arm.position.y = -(Lv - 0.05); pend.add(arm);
  const ham = X.cyl(0.55, 0.55, 0.32, "#b91c1c", { m: 0.4, r: 0.4 }); ham.rotation.x = Math.PI / 2; ham.position.set(0, -Lv, -0.16); pend.add(ham);
  const edge = X.box(0.14, 0.24, 0.32, "#e5e7eb", { m: 0.9, r: 0.2 }); edge.position.set(0.55, -Lv - 0.12, 0); pend.add(edge);
  X.tag(pend, "Дүүжин алх (m = 20.5 кг, L = 0.8 м)");
  for (const z of [-0.42, 0.42]) X.add(X.box(0.5, yI - 0.6 - 0.1, 0.24, "#64748b", { m: 0.6 }), mx + 0.75, 0.6, z);
  const dial = new T.Group(); X.add(dial, mx, yP, 0.32);
  const dc = canvas(512, 512), dx = dc.getContext("2d"); dx.fillStyle = "#f8fafc"; dx.beginPath(); dx.arc(256, 256, 250, 0, 7); dx.fill(); dx.strokeStyle = "#0f172a"; dx.fillStyle = "#0f172a"; dx.font = "700 26px Manrope, sans-serif"; dx.textAlign = "center"; dx.textBaseline = "middle";
  for (let a = 0; a <= 180; a += 5) { const r = a * Math.PI / 180, big = a % 30 === 0, sn = Math.sin(r), cs = Math.cos(r); dx.lineWidth = big ? 4 : 2; dx.beginPath(); dx.moveTo(256 + sn * 240, 256 + cs * 240); dx.lineTo(256 + sn * (big ? 200 : 222), 256 + cs * (big ? 200 : 222)); dx.stroke(); if (big) dx.fillText(String(a), 256 + sn * 168, 256 + cs * 168); }
  dx.fillStyle = "#b91c1c"; dx.font = "800 30px Manrope, sans-serif"; dx.fillText("β, °", 330, 120);
  const dm = new T.Mesh(new T.CircleGeometry(0.9, 40), new T.MeshBasicMaterial({ map: ctex(X, dc), toneMapped: false })); dial.add(dm);
  const ptr = new T.Group(); dial.add(ptr); const pb = X.box(0.025, 0.85, 0.01, "#dc2626"); pb.position.set(0, -0.85, 0.01); ptr.add(pb); X.tag(dial, "Өнцгийн хуваарь, чирэгдэх заагч");
  const ctl = X.device({ w: 2.0, h: 1.2, d: 1.0, label: "Энерги", labelY: 0.22, screen: { w: 1.7, h: 0.66, y: 0.78 } }); X.add(ctl.g, 1.6, 0, 1.4, -0.25); X.tag(ctl.g, "Кодлогч — шингээсэн энергийн дэлгэц");
  const th = X.device({ w: 1.8, h: 1.1, d: 1.4, label: "Термостат", labelY: 0.2, screen: { w: 1.3, h: 0.45, y: 0.8 } }); X.add(th.g, 3.9, 0, -0.9, -0.3); X.tag(th.g, "Термостат (−80…+100 °C)");
  const bath = X.vessel("beaker", { r: 0.55, h: 1.0, color: "#bfdbfe", op: 0.55, level: 0.75 }); X.add(bath.g, 3.9, 1.1, -0.9); X.tag(bath.g, "Хөргөлтийн/халаалтын ванн — дээжүүд");
  const bub = X.bubbles({ parent: bath.g, r: 0.4, y0: 0.08, y1: () => bath.y, size: 0.03, n: 30 });
  for (let i = 0; i < 3; i++) { const b = X.box(0.1, 0.55, 0.1, "#9aa3ad", { m: 0.7 }); b.position.set(-0.2 + i * 0.2, 0.1, 0); b.rotation.z = 0.15 * (i - 1); bath.g.add(b); }
  const halves = []; for (const s of [-1, 1]) { const h = X.box(0.2, 0.2, 0.55, "#9aa3ad", { m: 0.7, r: 0.35 }); h.geometry.translate(0, -0.1, s * 0.275); halves.push({ m: h, s, v: new T.Vector3(), w: new T.Vector3() }); X.g.add(h); X.tag(h, "Дээж 10×10×55 мм, V ховилтой"); }
  const notch = X.box(0.05, 0.2, 0.05, "#111827"); notch.rotation.y = Math.PI / 4; X.g.add(notch);
  X.label("Дүүжин алх", [mx - 1.2, yI + 0.6, 0.4]); X.label("Дээж (V ховил)", [mx + 0.7, yI + 0.5, 0.5]); const lblE = X.label("", [mx, yP + 1.2, 0.3], { cls: "big" });
  /* ---- төлөв ---- */
  let ph = 0, theta = a0, om = 0, hit = false, betaMax = 0, KV = 0, KVm = 0, free = false, pt = 0, Mt, data = [], res = null, scrT = 1, last = null, cal = 0;
  const M = () => MAT[X.p.mat];
  function placeSpec() { halves.forEach((h) => { h.m.position.set(mx + 0.7, yI + 0.1, 0); h.m.rotation.set(0, 0, 0); h.v.set(0, 0, 0); h.w.set(0, 0, 0); h.m.visible = true; h.m.material = X.mat(M().col, { m: 0.7, r: 0.35 }); }); notch.position.set(mx + 0.8, yI + 0.1, 0); notch.visible = true; }
  function bathColor() { const t = X.p.T; bath.setColor(t < 0 ? "#bfdbfe" : t > 40 ? "#fcd34d" : "#dbeafe", 0.55); bub.set(t < -30 ? 0.8 : t > 60 ? 0.4 : 0); }
  function arm0() { ph = 0; theta = a0; om = 0; hit = false; betaMax = 0; free = false; placeSpec(); }
  function impact() {
    hit = true; const t = X.p.T, Mm = M(), kv = free ? 0 : Math.max(2, KVof(Mm, t) * (1 + X.noise(Math.abs(t - Mm.T0) < 2 * Mm.C ? 0.12 : 0.05)));
    const I = m * Lr * Lr, ek = 0.5 * I * om * om, rem = Math.max(0, ek - kv - Ef); om = -Math.sqrt(2 * rem / I) * Math.sign(om || 1) * -1; if (om > 0) om = -om; KV = kv;
    if (!free) { const sfa = clamp((kv - Mm.LS) / (Mm.US - Mm.LS || 1), 0, 1), brittle = sfa < 0.35 && Mm.US > 40;
      halves.forEach((h) => { h.v.set(brittle ? 2.6 + Math.random() : 1.6, brittle ? 1.2 : 0.4, brittle ? h.s * (0.8 + Math.random() * 0.6) : 0); h.w.set(brittle ? (Math.random() - 0.5) * 8 : 0, brittle ? h.s * 6 : 0, brittle ? -4 : 0); h.bend = brittle ? 0 : 0.35 + 0.6 * sfa; });
      notch.visible = false; last = { kv, sfa, brittle }; }
  }
  function finish() {
    const beta = betaMax, Em = m * g * Lr * (Math.cos(beta) - Math.cos(a0));
    if (free) { cal = Em; X.note(`Сул савлалт: үрэлтийн алдагдал ${cal.toFixed(1)} Ж — дараагийн хэмжилтээс хасна`); return; }
    KVm = Math.max(0, Em - cal); const Mm = M(), sfa = last ? last.sfa : 0, type = !last ? "—" : last.brittle ? "хэврэг" : sfa > 0.8 ? "уян хатан" : "холимог";
    res = { row: [Mm.s, X.p.T, +KVm.toFixed(1), Math.round(sfa * 100), type] };
    X.result(`β = ${(beta * 180 / Math.PI).toFixed(1)}° → KV = mgL(cos β − cos α)${cal ? " − E<sub>үр</sub>" : ""} = <b>${KVm.toFixed(1)} Ж</b> (${X.p.T} °C), ширхэглэг хэсэг ≈ ${Math.round(sfa * 100)}% — <b>${type}</b> хугарал.${cal ? "" : " (Үрэлтийн алдагдлыг «Сул савлалт»-аар тодорхойлбол илүү нарийвчлалтай.)"}`); X.step(3); X.sync();
  }
  function fit() {
    const pts = data.filter((d) => d.mat === X.p.mat); if (pts.length < 5) return null;
    let best = null; for (let T0 = -90; T0 <= 60; T0 += 1) for (let C = 6; C <= 40; C += 1) { const q = pts.map((d) => [Math.tanh((d.t - T0) / C), d.kv]), f = X.linfit(q); if (!f) continue; const e = q.reduce((s, [x, y]) => s + (y - (f.a * x + f.b)) ** 2, 0); if (!best || e < best.e) best = { e, T0, C, A: f.b, B: f.a }; }
    return best;
  }
  function replot() {
    const pts = data.filter((d) => d.mat === X.p.mat); X.plotSet(0, pts.map((d) => [d.t, d.kv])); const f = fit();
    if (f && f.B > 3) { const c = []; for (let t = -80; t <= 80; t += 3) c.push([t, +(f.A + f.B * Math.tanh((t - f.T0) / f.C)).toFixed(1)]); X.plotSet(1, c);
      const us = f.A + f.B, ls = f.A - f.B, t27 = 27 > ls && 27 < us ? f.T0 + f.C * Math.atanh((27 - f.A) / f.B) : null;
      X.result(`tanh муруй: дээд тавиур ≈ <b>${us.toFixed(0)} Ж</b>, доод ≈ ${ls.toFixed(0)} Ж, уян–хэврэг шилжилтийн температур <b>T₅₀ ≈ ${f.T0.toFixed(0)} °C</b>${t27 != null ? `, T<sub>27Ж</sub> ≈ ${t27.toFixed(0)} °C` : ""}. ${M().US < 60 || M().LS > 100 ? "FCC металлд шилжилт бараг ажиглагдахгүй." : "BCC ган хүйтэнд хэврэгшдэг — хүйтэн бүс нутгийн бүтээцэд T₂₇Ж бага ган сонгоно."}`); X.step(5); }
    else X.plotSet(1, []);
  }
  return {
    title: "Шарпигийн цохилтын туршилт: шингээсэн энерги ба температур",
    goal: "V ховилтой дээжийг дүүжин алхаар хугалж шингээсэн энерги KV-г тодорхойлох; температурыг өөрчилж уян–хэврэг шилжилтийн муруй байгуулах, BCC ба FCC металлыг харьцуулах.",
    kit: [`Шарпигийн дүүжин машин (${E0.toFixed(0)} Ж, α = 150°)`, "V ховилтой дээж 10×10×55 мм (ISO 148-1)", "Термостат ванн (спирт + хуурай мөс / тос)", "Хавчуур, термометр", "Кодлогч — энергийн дэлгэц"],
    theory: "<p>Дүүжинг α өнцгөөс суллахад потенциал энерги E₀ = mgL(1 − cos α). Дээжийг хугалсны дараа β өнцөгт өргөгдөнө; шингээсэн энерги <b>KV = mgL(cos β − cos α)</b> (үрэлтийн алдагдлыг хасна).</p><p>BCC ган (S275, S355) температур буурахад <b>уян хатнаас хэврэг</b> рүү шилждэг: KV(T) = LS + (US − LS)/2·[1 + tanh((T − T₀)/C)]. FCC металл (Al, аустенит ган) шилжилтгүй.</p><p>Хугарлын гадаргуу: ширхэглэг (уян, бүдэг) ба талст (хэврэг, гялалзсан) хэсгийн харьцаа. S355<b>J2</b> гэдэг нь −20 °C-д KV ≥ 27 Ж.</p>",
    safety: "Дүүжингийн савлах мужид хэн ч зогсохгүй, хамгаалалтын торыг хааж суллана. Хуурай мөс (−78 °C), халуун тос хэрэглэхэд хамгаалалтын бээлий өмсөнө. Дээжийг 5 секундэд багтааж ванн­аас тавина.",
    steps: ["Термостатад дээжийг сонгосон температурт 10 мин барина", "Дээжийг тулгуур дээр ховилыг алхаас эсрэг харуулж тавина (бэлэн)", "«Суллах» — дүүжин унаж дээжийг хугална", "Өргөгдсөн өнцөг β-аас KV-г тооцно", "«Бүртгэх» — өөр температурт давтана (−60…+60 °C)", "KV–T муруйгаас шилжилтийн температурыг тодорхойлно"],
    params: [{ k: "mat", n: "Материал", opts: opts(MAT), v: "s275" }, { k: "T", n: "Дээжийн температур", u: "°C", min: -80, max: 80, step: 5, v: 20 }],
    actions: [{ k: "rel", n: "Суллах", pri: true, icon: "play" }, { k: "free", n: "Сул савлалт", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "T, °C", y: "KV, Ж", type: "scatter", xr: [-80, 80], series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "tanh муруй", c: "#93c5fd" }] },
    cols: ["Материал", "T, °C", "KV, Ж", "Ширхэглэг, %", "Хугарал"],
    view: { pos: [3.6, 5.6, 14.5], target: [0.2, 3.2, 0] },
    reset() { data = []; res = null; cal = 0; arm0(); bathColor(); X.plotClear(); X.result(null); X.step(0); X.step(1); },
    onParam(k) { if (k === "T") bathColor(); if (ph === 0) placeSpec(); if (k === "mat") replot(); },
    onAction(k) {
      if (k === "rel" || k === "free") { if (ph !== 0) return; free = k === "free"; if (free) halves.forEach((h) => (h.m.visible = false)), (notch.visible = false); ph = 1; om = 0; hit = false; betaMax = 0; res = null; KV = 0; X.step(2); }
      else if (k === "rec") { if (!res) return X.note("Эхлээд дээжийг хугална уу", true); X.row(res.row); data.push({ mat: X.p.mat, t: X.p.T, kv: res.row[2] }); res = null; replot(); X.step(4); }
    },
    tick(dt) {
      const n = 8; for (let i = 0; i < n; i++) { const h = dt / n;
        if (ph === 1 || ph === 2) { const prev = theta; om += -(g / Lr) * Math.sin(theta) * h; theta += om * h;
          if (ph === 1 && !hit && prev > 0 && theta <= 0) impact();
          if (hit && theta < 0) betaMax = Math.max(betaMax, -theta);
          if (ph === 1 && hit && om >= 0 && theta < 0) { ph = 2; finish(); pt = 0; } }
        else if (ph === 3) { om *= Math.exp(-h * 4); om += -(g / Lr) * Math.sin(theta) * h; theta += om * h; }
      }
      if (ph === 2) { pt += dt; if (pt > 1.0 && theta > 0) { ph = 3; pt = 0; } }
      else if (ph === 3) { pt += dt; if (pt > 2.2) { ph = 4; pt = 0; Mt = theta; } }
      else if (ph === 4) { pt += dt; theta = lerp(Mt, a0, sstep(0, 1, pt / 2)); if (pt >= 2) arm0(); }
      pend.rotation.z = -theta; ptr.rotation.z = betaMax;
      if (hit && !free) for (const h of halves) { h.v.y -= 9.8 * dt * 0.6; h.m.position.addScaledVector(h.v, dt); h.m.rotation.x += h.w.x * dt; h.m.rotation.y = h.bend ? -h.s * h.bend : h.m.rotation.y + h.w.y * dt; h.m.rotation.z += h.w.z * dt;
        if (h.m.position.y < 0.7 && Math.abs(h.m.position.x - mx) < 1.8) { h.m.position.y = 0.7; h.v.multiplyScalar(0.4); h.v.y = 0; h.w.multiplyScalar(0.6); } else if (h.m.position.y < 0.1) { h.m.position.y = 0.1; h.v.set(0, 0, 0); h.w.set(0, 0, 0); } }
      scrT += dt; if (scrT > 0.1) { scrT = 0; const b = betaMax * 180 / Math.PI;
        ctl.scr.set([`KV ${hit && ph >= 2 ? KVm.toFixed(1) : "---.-"} Ж`, `β ${b.toFixed(1)}°  α 150°`, ph === 0 ? "■ бэлэн (түгжээтэй)" : ph === 1 ? "▶ савлаж байна" : ph === 4 ? "↻ өргөж байна" : "✓ хэмжсэн"]);
        th.scr.set([`${X.p.T > 0 ? "+" : ""}${X.p.T.toFixed(0)} °C`]); lblE.set(hit && ph >= 2 && !free ? `KV = ${KVm.toFixed(1)} Ж` : `E₀ = ${E0.toFixed(0)} Ж`); }
    },
    read: () => [["T", X.p.T, "°C"], ["β", (betaMax * 180 / Math.PI).toFixed(1), "°"], ["KV", hit && ph >= 2 && !free ? KVm.toFixed(1) : "—", "Ж"], ["Үрэлтийн засвар", cal ? cal.toFixed(1) : "—", "Ж"], ["Төлөв", ["бэлэн", "савлаж байна", "хэмжсэн", "тоормослож байна", "өргөж байна"][ph]]],
    busy: () => ph > 0,
    snap: () => ({ ph, th: +theta.toFixed(4), b: +betaMax.toFixed(4), kv: +KVm.toFixed(2), data, cal }),
    load(s) { if (!s) return; data = s.data || data; cal = s.cal || 0; KVm = s.kv; betaMax = s.b; if (s.ph === 0 && ph !== 0) arm0(); replot(); },
  };
}

/* ---------- tens.shear — хөрсний шууд зүсэлт ---------- */
function tShear(X) {
  const T = X.T;
  const SOIL = { dsand: { n: "Нягт элс", c: 0, phi: 38, phr: 32, dp: 2.5, dil: 1, col: "#d6b47a" }, lsand: { n: "Сийрэг элс", c: 0, phi: 30, phr: 30, dp: 7, dil: -1, col: "#e0c48f" },
    silt: { n: "Тоосорхог шавранцар", c: 14, phi: 26, phr: 23, dp: 4, dil: 0, col: "#a8865a" }, clay: { n: "Шавар", c: 28, phi: 17, phr: 13, dp: 5, dil: -0.5, col: "#8c6a4a" } };
  const x0 = -0.8;
  X.add(X.rbox(6.4, 0.55, 2.0, 0.08, "#475569", { r: 0.45 }), x0, 0, 0);
  for (const z of [-0.45, 0.45]) X.add(X.box(4.0, 0.06, 0.08, "#cbd5e1", { m: 0.9 }), x0, 0.55, z);
  const car = new T.Group(); X.add(car, x0, 0.61, 0);
  car.add(X.box(2.3, 0.1, 1.5, "#9aa4b1", { m: 0.8, r: 0.3 }));
  for (const [w, d, x, z] of [[2.3, 0.06, 0, 0.72], [2.3, 0.06, 0, -0.72], [0.06, 1.5, 1.12, 0], [0.06, 1.5, -1.12, 0]]) { const wl = X.box(w, 0.5, d, "#9aa4b1", { m: 0.8, r: 0.3 }); wl.position.set(x, 0.1, z); car.add(wl); }
  const water = X.box(2.2, 0.4, 1.38, "#93c5fd", { op: 0.45, r: 0.1 }); water.position.y = 0.1; car.add(water);
  const lower = X.box(1.1, 0.42, 1.1, "#c9a24a", { m: 0.75, r: 0.3 }); lower.position.y = 0.1; car.add(lower);
  const screw = X.cyl(0.07, 0.07, 1.9, "#cbd5e1", { m: 0.9, r: 0.2 }); screw.rotation.z = Math.PI / 2; screw.position.set(-1.15, 0.3, 0); car.add(screw); X.tag(car, "Доод хайрцаг + усны тэвш (хөдөлнө)");
  const motor = X.add(X.rbox(1.2, 1.0, 1.0, 0.08, "#1e3a8a", { r: 0.4 }), x0 - 2.55, 0.55, 0); X.tag(motor, "Хөтлөгч мотор (тогтмол хурд)");
  const upY = 0.61 + 0.1 + 0.42 + 0.02, upper = X.add(X.box(1.1, 0.42, 1.1, "#c9a24a", { m: 0.75, r: 0.3 }), x0, upY, 0); X.tag(upper, "Дээд хайрцаг — 60×60 мм хөрсний дээж");
  const soilTop = X.add(X.box(1.0, 0.04, 1.0, "#a8865a", { r: 0.9 }), x0, upY + 0.38, 0);
  const capG = new T.Group(); X.add(capG, x0, upY + 0.42, 0);
  capG.add(X.box(1.0, 0.1, 1.0, "#6b7280", { m: 0.8 })); const bl = X.sphere(0.09, "#e5e7eb", { m: 0.9 }); bl.position.y = 0.15; capG.add(bl);
  const rod = X.cyl(0.05, 0.05, 1.1, "#cbd5e1", { m: 0.85 }); rod.position.y = 0.2; capG.add(rod);
  const hp = X.cyl(0.55, 0.55, 0.06, "#374151", { m: 0.6 }); hp.position.y = 1.3; capG.add(hp);
  const wts = []; for (let i = 0; i < 12; i++) { const w = X.cyl(0.48, 0.48, 0.1, i % 2 ? "#64748b" : "#475569", { m: 0.5 }); w.position.y = 1.36 + i * 0.105; capG.add(w); wts.push(w); } X.tag(capG, "Хэвийн ачааны жин (σₙ)");
  const vd = new T.Group(); X.add(vd, x0 + 0.45, upY + 1.0, 0.35); vd.add(X.cyl(0.2, 0.2, 0.08, "#f8fafc")); vd.children[0].rotation.x = Math.PI / 2; const vn = X.box(0.012, 0.16, 0.01, "#dc2626"); vn.position.set(0, 0.06, 0.06); vd.add(vn); X.tag(vd, "Босоо шилжилтийн индикатор");
  const stand = X.add(X.box(0.35, 1.7, 0.7, "#334155", { m: 0.4 }), x0 + 2.75, 0.55, 0);
  const ringC = new T.Vector3(x0 + 2.05, upY + 0.21, 0), ring = X.add(new T.Mesh(new T.TorusGeometry(0.36, 0.05, 10, 36), X.mat("#cbd5e1", { m: 0.9, r: 0.2 })), ringC.x, ringC.y, 0); X.tag(ring, "Динамометрийн цагираг (зүсэх хүч)");
  const r1 = X.add(X.cyl(0.04, 0.04, 1.15, "#cbd5e1", { m: 0.9 }), x0 + 0.55, upY + 0.21, 0); r1.rotation.z = -Math.PI / 2;
  const r2 = X.add(X.cyl(0.04, 0.04, 0.35, "#cbd5e1", { m: 0.9 }), ringC.x + 0.36, upY + 0.21, 0); r2.rotation.z = -Math.PI / 2; void stand;
  const hd = new T.Group(); X.add(hd, ringC.x, ringC.y, 0.06); const hdb = X.cyl(0.14, 0.14, 0.06, "#f8fafc"); hdb.rotation.x = Math.PI / 2; hd.add(hdb); const hn = X.box(0.01, 0.11, 0.01, "#dc2626"); hn.position.set(0, 0.04, 0.07); hd.add(hn);
  const dev = X.device({ w: 2.2, h: 1.3, d: 1.1, label: "Мэдээлэл цуглуулагч", labelY: 0.22, screen: { w: 1.85, h: 0.75, y: 0.82, px: 400 } }); X.add(dev.g, 3.8, 0, 1.2, -0.3); X.tag(dev.g, "Мэдээлэл цуглуулагч — τ, δ, Δh");
  X.label("Зүсэлтийн хайрцаг", [x0, upY + 0.9, 0.7]); X.label("Хэвийн ачаа σₙ", [x0 - 0.9, upY + 2.6, 0]);
  /* ---- төлөв ---- */
  let run = false, done = false, dl = 0, tau = 0, dh = 0, pk = 0, pkD = 0, nTest = 0, sp = null, res = null, scrT = 1, data = [], lastP = [0, 0];
  const S0 = () => SOIL[X.p.soil];
  function mk() { const s = S0(), sn = X.p.sn, k = 1 + X.noise(0.03); return { s, sn, tf: (s.c + sn * Math.tan(s.phi * Math.PI / 180)) * k, tr: (s.c * 0.3 + sn * Math.tan(s.phr * Math.PI / 180)) * k }; }
  function tauOf(dd) { const { s, tf, tr } = sp; if (s.dil > 0 || s.phi > s.phr + 1) { if (dd <= s.dp) return tf * Math.sin(Math.PI / 2 * dd / s.dp) ** 0.8; return tr + (tf - tr) * Math.exp(-(dd - s.dp) / 3); } return tf * (1 - Math.exp(-3 * dd / s.dp)); }
  const dhOf = (dd) => { const s = sp.s; return s.dil > 0 ? -0.05 * sstep(0, 1, dd) + 0.45 * sstep(1, 8, dd) * (100 / (sp.sn + 50)) : s.dil < 0 ? -0.35 * (1 - Math.exp(-dd / 3)) * (s.dil === -1 ? 1 : 0.6) : -0.12 * (1 - Math.exp(-dd / 3)); };
  function setW() { const n = Math.round(X.p.sn / 25); wts.forEach((w, i) => (w.visible = i < n)); soilTop.material = X.mat(S0().col, { r: 0.9 }); }
  function begin() { sp = mk(); dl = tau = dh = pk = pkD = 0; done = false; run = true; res = null; X.plotSet(nTest % 4, [[0, 0]]); lastP = [0, 0]; }
  function fitMC() {
    const pts = data.filter((d) => d.soil === X.p.soil); const uniq = new Set(pts.map((d) => d.sn)); if (uniq.size < 2) return;
    const f = X.linfit(pts.map((d) => [d.sn, d.tf])); if (!f) return; const phi = Math.atan(f.a) * 180 / Math.PI, s = S0();
    X.result(`Мор–Кулоны шулуун <b>τ<sub>f</sub> = c + σₙ·tan φ</b>: c = <b>${Math.max(0, f.b).toFixed(1)} кПа</b>, φ = <b>${phi.toFixed(1)}°</b> (R² = ${f.r2.toFixed(3)}, ${pts.length} цэг)${uniq.size < 3 ? " — найдвартай болгохын тулд 3 дахь σₙ-ээр туршина уу" : ""}. Лавлах: ${s.n} — c ≈ ${s.c} кПа, φ ≈ ${s.phi}°.`); X.step(5);
  }
  return {
    title: "Хөрсний шууд зүсэлт: Мор–Кулоны c ба φ",
    goal: "Хөрсний дээжийг өөр өөр хэвийн ачаалалд зүсэж оргил зүсэлтийн хүчдэл τf-г тодорхойлж, Мор–Кулоны шулуунаас наалдац c ба дотоод үрэлтийн өнцөг φ-г олох.",
    kit: ["Шууд зүсэлтийн аппарат (60×60 мм хайрцаг)", "Хэвийн ачааны жин", "Динамометрийн цагираг / хүчний мэдрэгч", "Хэвтээ ба босоо шилжилтийн индикатор", "Сүвэрхэг чулуу, усны тэвш", "Хөрсний дээж"],
    theory: "<p>Хайрцгийн хоёр хагасын хоорондох хэвтээ хавтгайгаар хөрсийг хүчээр зүснэ: <b>σₙ = N/A</b>, <b>τ = T/A</b> (A = 36 см²).</p><p><b>Мор–Кулоны нөхцөл</b>: τ<sub>f</sub> = c + σₙ·tan φ. Гурваас доошгүй σₙ-д τ<sub>f</sub>-г хэмжиж шулуун татахад огтлол c, налалт tan φ.</p><p>Нягт элс оргилын дараа зөөлрөх ба <b>тэлдэг</b> (дилатанс, Δh &gt; 0); сийрэг элс оргилгүй, <b>агшдаг</b>. Шавар наалдацтай (c &gt; 0), φ бага.</p>",
    safety: "Жинг болгоомжтой өлгөж, хөл дээр унагахгүй. Моторыг ажиллуулж байхад хайрцганд хүрэхгүй.",
    steps: ["Хөрсийг хайрцганд нягтруулж, дээд тагийг тавина (бэлэн)", "Хэвийн ачаа σₙ-ийг жингээр өгнө", "«Эхлүүлэх» — доод хайрцгийг 1 мм/мин хурдаар түлхэнэ", "τ–δ муруйгаас оргил τf-г тэмдэглэнэ", "«Бүртгэх», өөр σₙ-ээр (дор хаяж 3) давтана", "τf–σₙ шулуунаас c ба φ-г тодорхойлно"],
    params: [{ k: "soil", n: "Хөрс", opts: opts(SOIL), v: "dsand" }, { k: "sn", n: "Хэвийн хүчдэл σₙ", u: "кПа", min: 25, max: 300, step: 25, v: 100 }],
    actions: [{ k: "run", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "δ, мм", y: "τ, кПа", type: "line", xr: [0, 10], series: [{ n: "1-р", c: "#2563eb" }, { n: "2-р", c: "#e11d48" }, { n: "3-р", c: "#16a34a" }, { n: "4-р", c: "#f59e0b" }] },
    cols: ["Хөрс", "σₙ, кПа", "τf, кПа", "δ_оргил, мм"],
    view: { pos: [1.6, 5.2, 12.5], target: [0.2, 1.4, 0] },
    reset() { run = done = false; dl = tau = dh = pk = 0; nTest = 0; data = []; sp = mk(); setW(); X.plotClear(); X.result(null); X.step(0); },
    onParam() { setW(); if (!run) sp = mk(); X.step(1); },
    onAction(k) {
      if (k === "run") { if (!run && (done || dl === 0)) { if (done) nTest++; begin(); X.step(2); } else run = !run; X.act("run", { n: run ? "Зогсоох" : done ? "Шинэ туршилт" : "Үргэлжлүүлэх", icon: run ? "pause" : "play", on: run }); }
      else if (k === "rec") { if (pk <= 0) return X.note("Эхлээд зүсэлт хийнэ үү", true); X.row([sp.s.n, sp.sn, +pk.toFixed(1), +pkD.toFixed(2)]); data.push({ soil: X.p.soil, sn: sp.sn, tf: pk }); fitMC(); X.step(4); }
    },
    tick(dt) {
      if (run) { for (let i = 0; i < 4; i++) { dl += dt / 4 * 0.85; tau = Math.max(0, tauOf(dl) + X.noise(0.25)); dh = dhOf(dl); if (tau > pk) { pk = tau; pkD = dl; }
          if (dl - lastP[0] > 0.05 || Math.abs(tau - lastP[1]) > 2) { lastP = [dl, tau]; X.plot(nTest % 4, +dl.toFixed(3), +tau.toFixed(2)); } }
        if (pk > 0 && tau < pk * 0.995 && dl > pkD + 0.3) X.step(3);
        if (dl >= 10) { run = false; done = true; X.act("run", { n: "Шинэ туршилт", icon: "play", on: false }); X.note(`Зүсэлт дууслаа: τf = ${pk.toFixed(1)} кПа`); X.sync(); } }
      car.position.x = x0 + dl * 0.03; if (run) screw.rotation.x += dt * 6; capG.position.y = upY + 0.42 + dh * 0.12; vn.rotation.z = -dh * 3; hn.rotation.z = -tau / 60;
      ring.scale.set(1 - tau / 2500, 1 + tau / 4000, 1);
      scrT += dt; if (scrT > 0.1) { scrT = 0; dev.scr.set([`τ  ${tau.toFixed(1)} кПа`, `δ  ${dl.toFixed(2)} мм`, `Δh ${dh >= 0 ? "+" : ""}${dh.toFixed(3)} мм  σₙ ${X.p.sn}`]); }
    },
    read: () => [["σₙ", sp ? sp.sn : X.p.sn, "кПа"], ["τ", tau.toFixed(1), "кПа"], ["δ", dl.toFixed(2), "мм"], ["Δh", (dh >= 0 ? "+" : "") + dh.toFixed(3), "мм"], ["τ_оргил", pk.toFixed(1), "кПа"]],
    busy: () => run,
    snap: () => ({ d: +dl.toFixed(4), r: run, dn: done, pk: +pk.toFixed(3), n: nTest, data }),
    load(s) { if (!s) return; dl = s.d; run = s.r; done = s.dn; pk = s.pk; nTest = s.n; data = s.data || data; if (!sp) sp = mk(); fitMC(); },
  };
}

/* ---------- tens.proctor — нягтруулалт (Проктор) ---------- */
function tProctor(X) {
  const T = X.T, Vm = 944, Mm0 = 4250;
  const SOIL = { sw: { n: "Сайн ангилсан элс (SW)", omc: 9.5, mdd: 2.02, Gs: 2.65, kl: 0.0016, kr: 0.0034, dm: 0.06, dw: 2 }, sm: { n: "Тоосорхог элс (SM)", omc: 12, mdd: 1.9, Gs: 2.67, kl: 0.0013, kr: 0.0028, dm: 0.09, dw: 2.5 },
    cl: { n: "Шавранцар (CL)", omc: 17, mdd: 1.74, Gs: 2.7, kl: 0.0009, kr: 0.0017, dm: 0.13, dw: 4 }, ch: { n: "Тослог шавар (CH)", omc: 23, mdd: 1.55, Gs: 2.72, kl: 0.0006, kr: 0.0011, dm: 0.15, dw: 5 } };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mixc = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, "0")).join("");
  const mx = -1.8, mz = 0.3;
  const mold = new T.Group(); X.add(mold, mx, 0, mz);
  mold.add(X.box(1.5, 0.1, 1.5, "#374151", { m: 0.6 }));
  const tube = X.cyl(0.53, 0.53, 1.16, "#9aa4b1", { m: 0.85, r: 0.3, open: true, side: 2, seg: 36 }); tube.position.y = 0.1; mold.add(tube);
  const soil = X.cyl(0.51, 0.51, 1, "#b08a5a", { r: 0.95, seg: 32 }); soil.position.y = 0.1; mold.add(soil);
  for (const s of [-1, 1]) { const r = X.cyl(0.03, 0.03, 1.9, "#cbd5e1", { m: 0.9 }); r.position.set(s * 0.68, 0.1, 0); mold.add(r); }
  X.tag(mold, "Прокторын хэв (Ø101.6 мм, V = 944 см³)");
  const collar = X.add(X.cyl(0.53, 0.53, 0.55, "#7c8796", { m: 0.85, r: 0.3, open: true, side: 2, seg: 36 }), mx, 1.27, mz); X.tag(collar, "Хэвний хүзүүвч");
  const ram = new T.Group(); X.add(ram, mx, 1.3, mz);
  const foot = X.cyl(0.25, 0.25, 0.12, "#6b7280", { m: 0.8 }); ram.add(foot); const sleeve = X.cyl(0.12, 0.12, 2.3, "#cbd5e1", { m: 0.85, r: 0.25 }); sleeve.position.y = 0.12; ram.add(sleeve);
  const hrod = X.cyl(0.055, 0.055, 0.5, "#374151", { m: 0.6 }); hrod.position.y = 2.42; ram.add(hrod); const knob = X.cyl(0.14, 0.14, 0.12, "#111827"); knob.position.y = 2.9; ram.add(knob); X.tag(ram, "Нягтруулагч алх (2.5 кг, 305 мм уналт)");
  const sc = X.device({ w: 1.8, h: 0.5, d: 1.6, label: "Жин, г", labelY: 0.12, screen: { w: 1.0, h: 0.26, y: 0.32, px: 256 } }); X.add(sc.g, 1.0, 0, 0.9); X.add(X.box(1.4, 0.05, 1.2, "#cbd5e1", { m: 0.85 }), 1.0, 0.5, 0.85); X.tag(sc.g, "Техникийн жин (0.1 г)");
  const tray = X.add(X.box(2.0, 0.12, 1.3, "#94a3b8", { m: 0.7 }), -4.3, 0, -1.2); X.tag(tray, "Хөрс холих тэвш");
  const heap = X.add(new T.Mesh(new T.ConeGeometry(0.75, 0.55, 20), X.mat("#b08a5a", { r: 0.95, flat: true })), -4.3, 0.39, -1.2); void heap;
  X.add(X.bottle({ label: "H₂O", color: "#38bdf8", amber: false, h: 1.1, r: 0.3 }), -3.0, 0, -1.6);
  const oven = X.add(X.rbox(1.8, 1.7, 1.5, 0.08, "#e5e7eb", { r: 0.5 }), 3.7, 0, -1.4); X.tag(oven, "Хатаах шүүгээ 105 °C (чийг тодорхойлох)");
  const win = X.add(X.box(1.0, 0.7, 0.02, "#1f2937", { e: "#f97316", ei: 0 }), 3.7, 0.65, -0.64); const ovs = X.screen(0.7, 0.25, { px: 200 }); ovs.mesh.position.set(3.7, 1.45, -0.64); X.g.add(ovs.mesh);
  X.label("Прокторын хэв", [mx - 0.9, 1.6, mz]); X.label("Жин", [1.0, 1.0, 0.9]);
  /* ---- төлөв ---- */
  let ph = 0, pt = 0, blow = 0, layer = 0, hgt = 0, M1 = 0, wm = 0, rho = 0, rhod = 0, res = null, data = [], scrT = 1, lift = 0;
  const S0 = () => SOIL[X.p.soil], mod = () => X.p.eff === "mod";
  const nB = () => mod() ? 25 : 25, nL = () => mod() ? 5 : 3;
  function trueRd(w) { const s = S0(), omc = s.omc - (mod() ? s.dw : 0), mdd = s.mdd + (mod() ? s.dm : 0), k = w < omc ? s.kl : s.kr, zav = s.Gs / (1 + w / 100 * s.Gs); return Math.min(mdd * Math.exp(-k * (w - omc) ** 2), 0.97 * zav); }
  function colorSoil() { const c = mixc("#c9a66f", "#4a2f19", X.p.w / 34); soil.material = X.mat(c, { r: 0.95 - X.p.w / 80 }); }
  function emptyMold() { ph = 0; blow = layer = 0; hgt = 0; soil.visible = false; collar.visible = true; collar.position.set(mx, 1.27, mz); mold.position.set(mx, 0, mz); ram.visible = true; ram.position.set(mx, 1.3, mz); M1 = 0; colorSoil(); }
  function replot() {
    const s = S0(), pts = data.filter((d) => d.soil === X.p.soil && d.eff === X.p.eff).sort((a, b) => a.w - b.w); X.plotSet(0, pts.map((d) => [d.w, d.rd]));
    const zav = []; for (let w = 4; w <= 34; w += 1) zav.push([w, +(s.Gs / (1 + w / 100 * s.Gs)).toFixed(3)]); X.plotSet(1, zav);
    const q = pts.length >= 4 ? quadfit(pts.map((d) => [d.w, d.rd])) : null;
    if (q && q.a < 0) { const omc = -q.b / (2 * q.a), mdd = q.c - q.b * q.b / (4 * q.a), lo = pts[0].w, hi = pts[pts.length - 1].w, c = [];
      for (let w = lo - 1; w <= hi + 1; w += 0.5) c.push([w, +(q.a * w * w + q.b * w + q.c).toFixed(3)]); X.plotSet(2, c);
      if (omc > lo && omc < hi) { const e = s.Gs / mdd - 1, Sr = omc / 100 * s.Gs / e * 100;
        X.result(`Хоёрдугаар зэргийн тэгшитгэлийн оргилоос: <b>OMC = ${omc.toFixed(1)}%</b>, <b>MDD = ${mdd.toFixed(3)} г/см³</b> (${mod() ? "сайжруулсан" : "стандарт"} Проктор). OMC дахь ханалт S<sub>r</sub> ≈ ${Sr.toFixed(0)}%. Талбайд нягтруулалтын коэффициент K = ρ<sub>d</sub>/MDD ≥ 0.95 байх ёстой.`); X.step(5); }
      else X.result("Оргилын хоёр талд цэг дутуу байна — чийгийг өөрчилж дахин туршина уу."); }
    else X.plotSet(2, []);
  }
  return {
    title: "Хөрсний нягтруулалт: Прокторын туршилт (OMC, MDD)",
    goal: "Хөрсийг өөр өөр чийгтэйгээр стандарт энергиэр нягтруулж хуурай нягт ρd-г тодорхойлох; нягтруулалтын муруйгаас оновчтой чийг (OMC) ба хамгийн их хуурай нягт (MDD)-ыг олох.",
    kit: ["Прокторын хэв Ø101.6 мм, 944 см³ (хүзүүвчтэй)", "Нягтруулагч алх 2.5 кг / 305 мм (сайжруулсан: 4.54 кг / 457 мм)", "Техникийн жин 0.1 г", "Хатаах шүүгээ 105 °C, чийгийн хайрцаг", "Холих тэвш, ус, хусуур, шулуун ирмэг"],
    theory: "<p>Нойтон нягт <b>ρ = (M₁ − M₀)/V</b>, хуурай нягт <b>ρ<sub>d</sub> = ρ/(1 + w)</b>.</p><p>Чийг бага үед ширхэгүүд үрэлтээр бие биеэ барьж нягтрахгүй; ус тосолгоо болж нягт өснө; <b>OMC</b>-оос дээш ус сүвийг эзэлж нягт буурна. Муруй нь <b>агаар-сүвгүй (ZAV) шугамаас</b> доор оршино: ρ<sub>d,ZAV</sub> = G<sub>s</sub>ρ<sub>w</sub>/(1 + wG<sub>s</sub>).</p><p>Стандарт Проктор: 3 давхарга × 25 цохилт (≈ 600 кЖ/м³); сайжруулсан: 5 × 25 (≈ 2700 кЖ/м³) — MDD өсөж, OMC буурна.</p>",
    safety: "Алхыг хуруу дарахгүйгээр босоо барина. Шүүгээний халуун хайрцгийг бээлийтэй авна.",
    steps: ["Хөрсөнд тооцоот хэмжээний ус хольж жигдэлнэ (чийг w-г сонгоно)", "«Нягтруулах» — хэвэнд давхарга бүрийг 25 удаа цохино", "Хүзүүвчийг авч, илүүдлийг тэгшилнэ", "Хэвийг хөрстэй нь жинлэж ρ-г тооцно", "Чийгийн дээжийг 105 °C-д хатааж w-г тодорхойлно", "«Бүртгэх» — 5–6 өөр чийгээр давтаж муруй байгуулна"],
    params: [{ k: "soil", n: "Хөрс", opts: opts(SOIL), v: "cl" }, { k: "w", n: "Чийг w", u: "%", min: 4, max: 32, step: 0.5, v: 13 }, { k: "eff", n: "Нягтруулах энерги", opts: [["std", "Стандарт (3×25, 2.5 кг)"], ["mod", "Сайжруулсан (5×25, 4.54 кг)"]], v: "std" }],
    actions: [{ k: "comp", n: "Нягтруулах", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "w, %", y: "ρd, г/см³", type: "scatter", series: [{ n: "Хэмжилт", c: "#b45309" }, { n: "ZAV (Sr = 100%)", c: "#94a3b8" }, { n: "Муруй", c: "#2563eb" }] },
    cols: ["Хөрс", "w, %", "ρ, г/см³", "ρd, г/см³"],
    view: { pos: [1.0, 5.6, 12.5], target: [-0.6, 1.4, 0] },
    reset() { data = []; res = null; emptyMold(); X.plotClear(); replot(); X.result(null); X.step(0); },
    onParam(k) { if (ph === 0 || ph === 6) { if (ph === 6) emptyMold(); colorSoil(); } if (k !== "w") replot(); X.step(0); },
    onAction(k) {
      if (k === "comp") { if (ph > 0 && ph < 6) return; emptyMold(); ph = 1; pt = 0; soil.visible = true; res = null; X.step(1); }
      else if (k === "rec") { if (!res) return X.note("Эхлээд нягтруулж, жинлэнэ үү", true); X.row(res.row); data.push(res.d); res = null; replot(); X.step(5); }
    },
    tick(dt) {
      const L = nL(), B = nB(), Hm = 1.16;
      if (ph === 1) { pt += dt; const per = 9 / (L * B); while (pt >= per && ph === 1) { pt -= per; blow++; if (blow >= B) { blow = 0; layer++; if (layer >= L) { ph = 2; pt = 0; } } }
        const comp = clamp(blow / B, 0, 1), lh = (Hm + 0.08) / L; hgt = lh * layer + (ph === 1 ? lh * (1.45 - 0.45 * comp) : 0);
        const a = (layer * B + blow) * 2.4, r = blow % 6 === 5 ? 0 : 0.24; ram.position.set(mx + Math.cos(a) * r, 0.1 + hgt, mz + Math.sin(a) * r); lift = (pt / per); hrod.position.y = 2.42 + (lift < 0.8 ? 0.3 * lift / 0.8 : 0.3 * (1 - (lift - 0.8) / 0.2)); }
      else if (ph === 2) { pt += dt; ram.position.y = 0.1 + hgt + pt * 1.5; collar.position.y = 1.27 + Math.min(1, pt) * 0.8; collar.position.x = mx + Math.max(0, pt - 1) * 1.5; if (pt > 1.6) { ram.visible = false; collar.visible = false; hgt = Hm; ph = 3; pt = 0; } }
      else if (ph === 3) { pt += dt; const t = sstep(0, 1, pt / 1.2); mold.position.set(lerp(mx, 1.0, t), Math.sin(Math.PI * t) * 1.2 + t * 0.53, lerp(mz, 0.85, t)); if (pt >= 1.2) { ph = 4; pt = 0;
          const w = X.p.w, rd = trueRd(w) * (1 + X.noise(0.004)); rho = rd * (1 + w / 100); M1 = Mm0 + rho * Vm; X.step(2); X.step(3); } }
      else if (ph === 4) { pt += dt; win.material = X.mat("#1f2937", { e: "#f97316", ei: 0.4 + 0.4 * Math.sin(pt * 6) }); if (pt >= 1.8) { ph = 6; win.material = X.mat("#1f2937", { e: "#f97316", ei: 0 }); wm = X.p.w + X.noise(0.15); rhod = rho / (1 + wm / 100); X.step(4);
          res = { row: [S0().n.split(" (")[0], +wm.toFixed(1), +rho.toFixed(3), +rhod.toFixed(3)], d: { soil: X.p.soil, eff: X.p.eff, w: +wm.toFixed(2), rd: +rhod.toFixed(3) } };
          X.result(`M₁ = ${M1.toFixed(1)} г, M₀ = ${Mm0} г → ρ = (M₁ − M₀)/V = ${rho.toFixed(3)} г/см³; хатаалтаар w = ${wm.toFixed(1)}% → <b>ρ<sub>d</sub> = ρ/(1 + w) = ${rhod.toFixed(3)} г/см³</b>. «Бүртгэх» дарж графикт нэмнэ.`); X.sync(); } }
      soil.scale.y = Math.max(0.001, Math.min(hgt, 1.24)); if (!(ph >= 1)) soil.visible = false;
      scrT += dt; if (scrT > 0.1) { scrT = 0; sc.scr.set([ph >= 4 ? M1.toFixed(1) + " г" : "0.0 г"]); ovs.set([ph === 4 ? "105 °C ▶" : "105 °C"]); }
    },
    read: () => [["w (тохируулсан)", X.p.w, "%"], ["Цохилт", ph === 1 ? `${layer + 1}/${nL()} давхарга · ${blow}/${nB()}` : ph >= 2 ? "дууссан" : "—"], ["M₁", M1 ? M1.toFixed(1) : "—", "г"], ["ρ", ph >= 4 ? rho.toFixed(3) : "—", "г/см³"], ["ρd", ph === 6 ? rhod.toFixed(3) : "—", "г/см³"]],
    busy: () => ph > 0 && ph < 6,
    snap: () => ({ data }),
    load(s) { if (!s) return; data = s.data || data; replot(); },
  };
}

/* ---------- tens.marshall — асфальтбетоны Маршаллын туршилт ---------- */
function tMarshall(X) {
  const T = X.T, Gse = 2.7, Gb = 1.02, Gsb = 2.65;
  const mx = -1.8;
  X.add(X.rbox(2.6, 1.0, 2.0, 0.1, "#2c4a6b", { r: 0.45 }), mx, 0, 0);
  for (const s of [-1, 1]) X.add(X.cyl(0.09, 0.09, 4.2, "#d7dce3", { m: 0.85, r: 0.2 }), mx + s * 0.85, 1.0, -0.1);
  X.add(X.rbox(2.2, 0.4, 0.7, 0.06, "#2c4a6b", { r: 0.45 }), mx, 5.2, -0.1);
  const ringY = 4.45, ring = X.add(new T.Mesh(new T.TorusGeometry(0.42, 0.06, 10, 36), X.mat("#cbd5e1", { m: 0.9, r: 0.2 })), mx, ringY, 0); X.tag(ring, "Динамометрийн цагираг (50 кН)");
  const dl = new T.Group(); X.add(dl, mx, ringY, 0.06); const db = X.cyl(0.18, 0.18, 0.06, "#f8fafc"); db.rotation.x = Math.PI / 2; dl.add(db); const dn = X.box(0.012, 0.14, 0.01, "#dc2626"); dn.position.set(0, 0.05, 0.07); dl.add(dn);
  X.add(X.cyl(0.08, 0.08, 0.5, "#cbd5e1", { m: 0.9 }), mx, ringY + 0.42, 0); const urod = X.add(X.cyl(0.08, 0.08, 0.6, "#cbd5e1", { m: 0.9 }), mx, ringY - 1.02, 0);
  const jawM = X.mat("#6b7280", { m: 0.8, r: 0.3 }), shell = (up) => { const gg = new T.Group(); const sh = new T.Mesh(new T.CylinderGeometry(0.56, 0.56, 0.72, 28, 1, true, up ? -Math.PI / 2 : Math.PI / 2, Math.PI), jawM); sh.rotation.x = Math.PI / 2; sh.material.side = T.DoubleSide; gg.add(sh); const b = X.box(1.3, 0.3, 0.72, "#4b5563", { m: 0.7 }); b.position.y = up ? 0.5 : -0.8; gg.add(b); return gg; };
  const yC = 2.85, upJ = X.add(shell(true), mx, yC, 0), loJ = X.add(shell(false), mx, yC, 0); X.tag(upJ, "Хугалах толгой (дээд хагас)"); X.tag(loJ, "Хугалах толгой (доод хагас)");
  for (const s of [-1, 1]) X.add(X.cyl(0.035, 0.035, 1.9, "#e5e7eb", { m: 0.9 }), mx + s * 0.55, yC - 0.95, 0.3);
  const ramM = X.add(X.cyl(0.2, 0.2, 1.2, "#cbd5e1", { m: 0.9, r: 0.2 }), mx, 1.0, 0); X.tag(ramM, "Ачаалах поршень (50.8 мм/мин)");
  const scv = canvas(256, 128), sx = scv.getContext("2d"); speckle("#1c1c1e", [["#4b4b4f", 260, 3], ["#6b6b70", 140, 2.4], ["#2a2a2e", 200, 2]], 9)(sx, 256, 128);
  const smat = new T.MeshStandardMaterial({ map: ctex(X, scv), roughness: 0.75 });
  const spec = X.add(new T.Mesh(new T.CylinderGeometry(0.508, 0.508, 0.635, 32), [smat, X.mat("#202024", { r: 0.6 }), X.mat("#202024", { r: 0.6 })]), mx, yC, 0); spec.rotation.x = Math.PI / 2; X.tag(spec, "Маршаллын дээж Ø101.6 × 63.5 мм");
  const bath = X.add(X.rbox(2.2, 1.1, 1.5, 0.08, "#e5e7eb", { r: 0.5 }), 2.0, 0, -1.3); X.tag(bath, "Усан ванн 60 °C (30–40 мин)");
  X.add(X.box(2.0, 0.02, 1.3, "#7dd3fc", { op: 0.55 }), 2.0, 1.05, -1.3);
  for (let i = 0; i < 3; i++) X.add(new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 0.5, 24), X.mat("#1c1c1e", { r: 0.7 })), 1.4 + i * 0.6, 0.75, -1.3).rotation.x = Math.PI / 2;
  const bs = X.screen(0.8, 0.28, { px: 200 }); bs.mesh.position.set(2.0, 0.6, -0.54); X.g.add(bs.mesh);
  const dev = X.device({ w: 2.4, h: 1.6, d: 1.1, label: "Ачаа–урсалт", labelY: 0.2, screen: { w: 2.1, h: 1.05, y: 0.95, px: 512 } }); X.add(dev.g, 2.4, 0, 1.3, -0.3); X.tag(dev.g, "Ачаа–урсалтын бичигч");
  X.label("Маршаллын дээж", [mx + 1.0, yC + 0.3, 0.5]); X.label("Динамометр", [mx, ringY + 0.8, 0.2]);
  /* ---- загвар ---- */
  function props(pb, blows) { const bf = { 35: [0.8, -0.03, 0.4], 50: [0.9, -0.015, 0.2], 75: [1, 0, 0] }[blows]; const Gmm = 100 / ((100 - pb) / Gse + pb / Gb), Gmb = (2.4 - 0.012 * (pb - 5.8) ** 2 + bf[1]) * (1 + X.noise(0.002));
    const Va = 100 * (1 - Gmb / Gmm), VMA = 100 - Gmb * (100 - pb) / Gsb, VFA = 100 * (VMA - Va) / VMA, S = (12.2 - 1.1 * (pb - 5.0) ** 2) * bf[0] * (1 + X.noise(0.04)), F = (2.0 + 0.45 * Math.max(0, pb - 3.5) ** 1.3 + bf[2]) * (1 + X.noise(0.04));
    return { pb, Gmm, Gmb, Va, VMA, VFA, S: Math.max(2, S), F }; }
  /* ---- төлөв ---- */
  let ph = 0, pt = 0, d = 0, P = 0, pk = 0, cur = null, res = null, data = [], scrT = 1, curve = [];
  function replot() {
    const pts = data.filter((q) => q.bl === X.p.bl).sort((a, b) => a.pb - b.pb);
    X.plotSet(0, pts.map((q) => [q.pb, q.S])); X.plotSet(1, pts.map((q) => [q.pb, q.F])); X.plotSet(2, pts.map((q) => [q.pb, q.Va]));
    const uniq = new Set(pts.map((q) => q.pb)); if (uniq.size < 4) return;
    const qs = quadfit(pts.map((q) => [q.pb, q.S])), qg = quadfit(pts.map((q) => [q.pb, q.Gmb])); let pVa = null;
    for (let i = 1; i < pts.length; i++) if ((pts[i - 1].Va - 4) * (pts[i].Va - 4) <= 0) { const a = pts[i - 1], b = pts[i]; pVa = a.pb + (4 - a.Va) * (b.pb - a.pb) / ((b.Va - a.Va) || 1); break; }
    const p1 = qs && qs.a < 0 ? -qs.b / (2 * qs.a) : null, p2 = qg && qg.a < 0 ? -qg.b / (2 * qg.a) : null, list = [p1, p2, pVa].filter((v) => v != null && v > 3 && v < 8);
    if (list.length < 2) return; const opt = mean(list), o = props(opt, +X.p.bl);
    X.result(`Оновчтой битумын агуулга (Асфальтын хүрээлэнгийн арга): S<sub>max</sub> үед ${p1 ? p1.toFixed(2) : "—"}%, G<sub>mb,max</sub> үед ${p2 ? p2.toFixed(2) : "—"}%, V<sub>a</sub> = 4% үед ${pVa ? pVa.toFixed(2) : "—"}% → <b>P<sub>b,opt</sub> ≈ ${opt.toFixed(1)}%</b>. Энэ үед тогтвортой байдал ≈ ${o.S.toFixed(1)} кН (≥ 8 ✓), урсалт ≈ ${o.F.toFixed(1)} мм (2–4), VMA ≈ ${o.VMA.toFixed(1)}%, VFA ≈ ${o.VFA.toFixed(0)}%.`); X.step(5);
  }
  return {
    title: "Асфальтбетоны Маршаллын туршилт: тогтвортой байдал ба урсалт",
    goal: "Өөр өөр битумын агуулгатай дээжийн Маршаллын тогтвортой байдал (кН), урсалт (мм), нягт ба агаарын хөндийг тодорхойлж, оновчтой битумын агуулгыг олох.",
    kit: ["Маршаллын пресс (50 кН, 50.8 мм/мин)", "Хугалах толгой, динамометрийн цагираг", "Урсалт хэмжигч (0.01 мм)", "Усан ванн 60 °C", "Маршаллын нягтруулагч (4.54 кг, 457 мм)", "Дээж Ø101.6 × 63.5 мм"],
    theory: "<p>Дээжийг 60 °C-д 30–40 мин барьж, хажуугаар нь хугалах толгойд 50.8 мм/мин хурдаар ачаална. <b>Тогтвортой байдал</b> — хамгийн их ачаа (кН); <b>урсалт</b> — тэр үеийн деформац (мм).</p><p>Эзэлхүүний үзүүлэлт: G<sub>mm</sub> = 100/(P<sub>s</sub>/G<sub>se</sub> + P<sub>b</sub>/G<sub>b</sub>), агаарын хөндий <b>V<sub>a</sub> = 100(1 − G<sub>mb</sub>/G<sub>mm</sub>)</b>, VMA = 100 − G<sub>mb</sub>P<sub>s</sub>/G<sub>sb</sub>, VFA = 100(VMA − V<sub>a</sub>)/VMA.</p><p>Битум нэмэхэд урсалт өсөж, тогтвортой байдал ба нягт оргилд хүрээд буурна. Оновчтой агуулга ≈ (P<sub>S,max</sub> + P<sub>Gmb,max</sub> + P<sub>Va=4%</sub>)/3.</p>",
    safety: "60 °C-ын ус, халуун дээжийг бээлийтэй авна. Ачаалж байхад толгойд гар хүргэхгүй.",
    steps: ["Битумын агуулгыг сонгож дээж бэлтгэнэ (нягтруулах цохилтын тоо)", "Дээжийг 60 °C-ын усанд барина (бэлэн)", "«Туршилт» — дээжийг толгойд тавьж ачаална", "Хамгийн их ачаа (тогтвортой байдал) ба урсалтыг уншина", "«Бүртгэх» — нягт, V_a, VMA-г тооцно", "4–5 өөр агуулгаар давтаж оновчтой хэмжээг олно"],
    params: [{ k: "pb", n: "Битумын агуулга P_b", u: "%", min: 3.5, max: 7.5, step: 0.5, v: 5.0 }, { k: "bl", n: "Нягтруулалт (тал бүрт)", opts: [["75", "75 цохилт (хүнд ачаалал)"], ["50", "50 цохилт (дунд)"], ["35", "35 цохилт (хөнгөн)"]], v: "75" }],
    actions: [{ k: "test", n: "Туршилт", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "P_b, %", y: "кН · мм · %", type: "both", series: [{ n: "Тогтвортой байдал, кН", c: "#2563eb" }, { n: "Урсалт, мм", c: "#e11d48" }, { n: "V_a, %", c: "#16a34a" }] },
    cols: ["P_b, %", "G_mb", "V_a, %", "S, кН", "F, мм"],
    view: { pos: [2.2, 5.0, 12.5], target: [-0.2, 2.2, 0] },
    reset() { data = []; ph = 0; d = P = pk = 0; res = null; curve = []; X.plotClear(); X.result(null); spec.position.set(mx, yC, 0); X.step(0); },
    onParam(k) { if (k === "bl") replot(); X.step(0); },
    onAction(k) {
      if (k === "test") { if (ph > 0 && ph < 3) return; cur = props(X.p.pb, +X.p.bl); ph = 1; pt = 0; d = P = pk = 0; curve = []; res = null; X.step(1); }
      else if (k === "rec") { if (!res) return X.note("Эхлээд туршилт хийнэ үү", true); X.row(res.row); data.push(res.d); res = null; replot(); X.step(4); }
    },
    tick(dt) {
      if (ph === 1) { pt += dt; const t = sstep(0, 1, pt / 1.2); spec.position.set(lerp(2.0, mx, t), lerp(0.9, yC, t) + Math.sin(Math.PI * t) * 1.2, lerp(-1.3, 0, t)); if (pt >= 1.2) { ph = 2; pt = 0; X.step(2); } }
      else if (ph === 2) { d += dt * 0.85; P = Math.max(0, cur.S * (d / cur.F) * Math.exp(1 - d / cur.F) * (1 + X.noise(0.004))); if (P > pk) pk = P; curve.push([d, P]);
        if (d > cur.F * 1.5) { ph = 3; X.step(3);
          res = { row: [cur.pb, +cur.Gmb.toFixed(3), +cur.Va.toFixed(1), +pk.toFixed(1), +cur.F.toFixed(2)], d: { pb: cur.pb, bl: X.p.bl, S: +pk.toFixed(2), F: +cur.F.toFixed(2), Va: +cur.Va.toFixed(2), Gmb: cur.Gmb } };
          X.result(`P<sub>b</sub> = ${cur.pb}%: тогтвортой байдал <b>S = ${pk.toFixed(1)} кН</b>, урсалт <b>F = ${cur.F.toFixed(2)} мм</b>, G<sub>mb</sub> = ${cur.Gmb.toFixed(3)}, G<sub>mm</sub> = ${cur.Gmm.toFixed(3)}, V<sub>a</sub> = ${cur.Va.toFixed(1)}%, VMA = ${cur.VMA.toFixed(1)}%, VFA = ${cur.VFA.toFixed(0)}%.`); X.sync(); } }
      const dv = ph >= 2 ? Math.min(d, cur.F * 1.5) * 0.03 : 0; loJ.position.y = yC + dv; ramM.position.y = 1.0 + dv; spec.scale.set(1 + dv * 0.5, 1, 1 - dv * 0.7); if (ph >= 2) spec.position.y = yC + dv * 0.5;
      ring.scale.set(1 + P / 300, 1 - P / 200, 1); dn.rotation.z = -P / 4; void urod;
      scrT += dt; if (scrT > 0.1) { scrT = 0; bs.set(["60.0 °C"]);
        scope(dev.scr.ctx, dev.scr.W, dev.scr.H, { title: "Ачаа–урсалт", xl: "δ, мм", yl: "P, кН", xr: [0, 7], yr: [0, 16], ser: [{ pts: curve, c: "#38bdf8" }], dot: ph === 2 ? [d, P] : null, info: [`P = ${P.toFixed(2)} кН`, `S = ${pk.toFixed(2)} кН`], fs: 0.045 }); dev.scr.mesh.material.map.needsUpdate = true; }
    },
    read: () => [["P", P.toFixed(2), "кН"], ["δ (урсалт)", d.toFixed(2), "мм"], ["Тогтвортой байдал", pk.toFixed(2), "кН"], ["V_a", cur && ph === 3 ? cur.Va.toFixed(1) : "—", "%"], ["Төлөв", ["бэлэн", "дээж тавьж байна", "ачаалж байна", "дууссан"][ph]]],
    busy: () => ph === 1 || ph === 2,
    snap: () => ({ data }),
    load(s) { if (!s) return; data = s.data || data; replot(); },
  };
}

/* ---------- tens.buckle — баганын тогтворжилт (Эйлер) ---------- */
function tBuckle(X) {
  const T = X.T, b = 20, t = 3, I = b * t ** 3 / 12, A = b * t;
  const MAT = { st: { n: "Ган (E = 205 ГПа)", E: 205e3, col: "#9aa3ad" }, al: { n: "Хөнгөн цагаан (E = 70 ГПа)", E: 70e3, col: "#d0d5dc" }, br: { n: "Гууль (E = 100 ГПа)", E: 100e3, col: "#d4a83a" } };
  const END = { pp: { n: "Үе — үе (K = 1)", K: 1 }, fp: { n: "Хатуу — үе (K = 0.7)", K: 0.699 }, ff: { n: "Хатуу — хатуу (K = 0.5)", K: 0.5 }, fr: { n: "Хатуу — чөлөөт (K = 2)", K: 2 } };
  const shapeFn = (k) => { if (k === "pp") return (x) => Math.sin(Math.PI * x); if (k === "ff") return (x) => (1 - Math.cos(2 * Math.PI * x)) / 2; if (k === "fr") return (x) => 1 - Math.cos(Math.PI * x / 2);
    const q = 4.4934, f = (x) => Math.sin(q * x) - q * x - q * (Math.cos(q * x) - 1); let mxv = 0; for (let i = 0; i <= 100; i++) mxv = Math.max(mxv, Math.abs(f(i / 100))); return (x) => f(x) / mxv; };
  const xm = -1.4, sc = 0.0072;
  X.add(X.rbox(3.2, 0.3, 1.8, 0.06, "#334155", { r: 0.45 }), xm, 0, 0);
  for (const s of [-1, 1]) X.add(X.box(0.2, 7.0, 0.25, "#64748b", { m: 0.5 }), xm + s * 1.2, 0.3, -0.55);
  const cross = X.add(X.rbox(2.8, 0.36, 0.6, 0.05, "#475569", { r: 0.4 }), xm, 6, -0.3); X.tag(cross, "Дээд хөндлөвч (баганын уртаар тохируулна)");
  const top = new T.Group(); X.add(top, xm, 5, 0);
  const cell = X.cyl(0.18, 0.18, 0.3, "#1f2937", { m: 0.5 }); cell.position.y = 0.12; top.add(cell); const scw = X.cyl(0.07, 0.07, 1.2, "#cbd5e1", { m: 0.9 }); scw.position.y = 0.42; top.add(scw);
  const hw = new T.Mesh(new T.TorusGeometry(0.35, 0.04, 8, 28), X.mat("#b91c1c", { m: 0.4 })); hw.rotation.x = Math.PI / 2; hw.position.y = 1.62; top.add(hw); X.tag(top, "Ачаалах шураг + хүчний мэдрэгч");
  const fitTop = new T.Group(); top.add(fitTop); const fitBot = new T.Group(); X.add(fitBot, xm, 0.3, 0);
  const mkFit = (gp, up, fixed) => { gp.clear(); if (fixed) { const bl = X.box(0.5, 0.3, 0.45, "#475569", { m: 0.7 }); bl.position.y = up ? -0.3 : 0; gp.add(bl); for (const s of [-1, 1]) { const bo = X.cyl(0.04, 0.04, 0.5, "#e5e7eb", { m: 0.9 }); bo.rotation.x = Math.PI / 2; bo.position.set(s * 0.17, up ? -0.15 : 0.15, -0.25); gp.add(bo); } }
    else { const v = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.45, 3), X.mat("#6b7280", { m: 0.8 })); v.rotation.x = Math.PI / 2; v.rotation.z = up ? 0 : Math.PI; v.position.y = up ? -0.1 : 0.1; gp.add(v); const p = X.box(0.5, 0.08, 0.45, "#475569", { m: 0.7 }); p.position.y = up ? -0.04 : 0.16; gp.add(p); } };
  const dg = new T.Group(); X.add(dg, xm + 0.75, 3, 0.2); const dr = X.cyl(0.03, 0.03, 0.5, "#94a3b8", { m: 0.8 }); dr.rotation.z = Math.PI / 2; dr.position.x = -0.25; dg.add(dr);
  const dbody = X.cyl(0.22, 0.22, 0.08, "#f8fafc"); dbody.rotation.x = Math.PI / 2; dbody.position.x = 0.2; dg.add(dbody); const dnd = X.box(0.012, 0.18, 0.01, "#dc2626"); dnd.position.set(0.2, 0.07, 0.05); dg.add(dnd); X.tag(dg, "Хажуугийн хотойлтын индикатор (0.01 мм)");
  const pole = X.add(X.cyl(0.03, 0.03, 3, "#94a3b8", { m: 0.8 }), xm + 1.0, 0.3, 0.2);
  const dev = X.device({ w: 2.0, h: 1.2, d: 1.0, label: "P, δ", labelY: 0.2, screen: { w: 1.7, h: 0.68, y: 0.78 } }); X.add(dev.g, 2.4, 0, 1.0, -0.3); X.tag(dev.g, "Хүч ба хотойлтын дэлгэц");
  X.label("Багана (ган тууз 20×3 мм)", [xm - 1.2, 3.2, 0.3]); const lblP = X.label("", [xm, 7.2, 0], { cls: "big" });
  let strut = null, P0 = null, X0 = null, Y0 = null, Lv = 3, fshape = null;
  function build() {
    if (strut) { X.g.remove(strut); strut.geometry.dispose(); }
    Lv = X.p.L * sc; const geo = new T.BoxGeometry(0.045, Lv, 0.22, 1, 40, 1); geo.translate(0, Lv / 2, 0); P0 = geo.attributes.position; X0 = Float32Array.from({ length: P0.count }, (_, i) => P0.getX(i)); Y0 = Float32Array.from({ length: P0.count }, (_, i) => P0.getY(i));
    strut = new T.Mesh(geo, X.mat(MAT[X.p.mat].col, { m: 0.75, r: 0.3 })); strut.frustumCulled = false; X.add(strut, xm, 0.6, 0); strut.castShadow = true; X.tag(strut, `Багана L = ${X.p.L} мм`);
    const k = X.p.end; fshape = shapeFn(k); mkFit(fitBot, false, k !== "pp"); mkFit(fitTop, true, k === "ff"); fitTop.visible = k !== "fr" || true;
    let xmx = 0.5; if (k === "fr") xmx = 1; else if (k === "fp") { let bv = 0; for (let i = 0; i <= 100; i++) if (Math.abs(fshape(i / 100)) > bv) { bv = Math.abs(fshape(i / 100)); xmx = i / 100; } }
    dg.position.y = 0.6 + Lv * Math.min(0.97, xmx); pole.scale.y = (dg.position.y - 0.3) / 3; meas.xm = xmx;
  }
  const meas = { xm: 0.5 };
  /* ---- төлөв ---- */
  let u = 0, P = 0, a = 0, a0 = 0, hold = false, unl = false, cur = [], prev = [], res = null, scrT = 1, lastP = [0, 0], data = [], E = 205e3, Le = 1, Pcr = 1, umax = 1;
  const geom = () => { E = MAT[X.p.mat].E; Le = END[X.p.end].K * X.p.L; Pcr = Math.PI ** 2 * E * I / Le ** 2; };
  const uOf = (p) => { const aa = a0 / (1 - p / Pcr); return p * X.p.L / (E * A) + Math.PI ** 2 * (aa * aa - a0 * a0) / (4 * Le); };
  function solveP(uu) { let lo = 0, hi = Pcr * 0.99999; for (let i = 0; i < 48; i++) { const m = (lo + hi) / 2; if (uOf(m) < uu) lo = m; else hi = m; } return (lo + hi) / 2; }
  function newTest(keep) { geom(); build(); a0 = X.p.L / 800 * (0.6 + Math.random() * 0.8); u = P = 0; a = a0; res = null; umax = uOf(Pcr * (1 - a0 / 13)); if (keep && cur.length > 3) { prev = cur; X.plotSet(1, prev); } cur = [[0, 0]]; lastP = [0, 0]; X.plotSet(0, cur.slice());
    X.chartCfg({ lines: [{ y: Pcr, n: `P_cr (Эйлер) = ${Pcr.toFixed(0)} Н`, c: "#e11d48" }] }); X.result(null); render(); }
  function southwell() {
    const pts = []; for (const [dd, pp] of cur) if (pp > 0.35 * Pcr && dd > 0.05) pts.push([dd / pp, dd]); const f = pts.length > 5 ? X.linfit(pts) : null; if (!f) return null; return { P: f.a, a0: -f.b };
  }
  function render() {
    const vis = Math.min(0.5, (a - a0 * 0) * 0.02 * 2.2), arr = P0.array;
    for (let i = 0; i < X0.length; i++) arr[i * 3] = X0[i] + vis * fshape(Y0[i] / Lv); P0.needsUpdate = true; strut.geometry.computeVertexNormals();
    const shrink = u * sc; top.position.set(xm + (X.p.end === "fr" ? vis : 0), 0.6 + Lv - shrink, 0); cross.position.y = 0.6 + Lv + 1.1; hw.rotation.z = u * 40;
    dnd.rotation.z = -(a - a0) * 0.9;
  }
  return {
    title: "Баганын тогтворжилт: Эйлерийн критик хүч",
    goal: "Нарийн баганыг тэнхлэгийн дагуу ачаалж хажуугийн хотойлтыг хэмжих, Саутвелийн аргаар критик хүчийг тодорхойлж Эйлерийн томьёо P_cr = π²EI/(KL)²-тэй харьцуулах; урт ба бэхэлгээний нөхцөлийн нөлөөг судлах.",
    kit: ["Баганын тогтворжилтын төхөөрөмж (2 кН)", "Ган/Al/гууль тууз 20×3 мм, L = 300–750 мм", "Үе (V ирмэг) ба хатуу бэхэлгээ", "Хүчний мэдрэгч, дэлгэц", "Хотойлтын индикатор 0.01 мм"],
    theory: "<p><b>Эйлерийн критик хүч</b>: P<sub>cr</sub> = π²EI/(KL)², I = bt³/12. Бэхэлгээний коэффициент K: үе–үе 1, хатуу–үе 0.7, хатуу–хатуу 0.5, хатуу–чөлөөт 2.</p><p>Бодит багана анхны муруйлттай (a₀) тул хотойлт P<sub>cr</sub>-д ойртох тусам хурдан өснө: <b>δ = a₀·(P/P<sub>cr</sub>)/(1 − P/P<sub>cr</sub>)</b>.</p><p><b>Саутвелийн график</b>: δ = P<sub>cr</sub>·(δ/P) − a₀ — δ ба δ/P-ийн шулууны налалт = P<sub>cr</sub>. Уян чанар λ = KL/i, i = t/√12.</p>",
    safety: "Хотойлтыг хэт ихэсгэвэл тууз уян бус хэв гажина — индикатор 12 мм-ээс их болохоос өмнө ачааг буулгана.",
    steps: ["Баганын урт L ба бэхэлгээг сонгож, хоёр үзүүрт суурилуулна (бэлэн)", "Индикаторыг тэглэнэ (бэлэн)", "«Ачаалах»-ыг дарж байгаад шургийг эргүүлж ачаална", "P ба хажуугийн хотойлт δ-г ажиглана — P_cr-д ойртоход δ хурдан өснө", "«Бүртгэх» — Саутвелийн аргаар P_cr-г тодорхойлно", "Өөр урт/бэхэлгээгээр давтаж Эйлерийн хуулийг шалгана"],
    params: [{ k: "L", n: "Баганын урт L", u: "мм", min: 300, max: 750, step: 50, v: 500 }, { k: "end", n: "Бэхэлгээ", opts: opts(END), v: "pp" }, { k: "mat", n: "Материал", opts: opts(MAT), v: "st" }],
    actions: [{ k: "load", n: "Ачаалах", hold: true, pri: true, icon: "plus" }, { k: "unl", n: "Буулгах", icon: "minus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "δ, мм", y: "P, Н", type: "line", series: [{ n: "Одоогийн", c: "#2563eb" }, { n: "Өмнөх", c: "#94a3b8" }] },
    cols: ["L, мм", "Бэхэлгээ", "P_cr (Саутвел), Н", "P_cr (Эйлер), Н", "Зөрүү, %"],
    view: { pos: [3.0, 5.4, 13.5], target: [0.0, 3.2, 0] },
    reset() { data = []; prev = []; X.plotClear(); newTest(false); X.step(0); X.step(1); },
    onParam() { newTest(true); },
    onAction(k, down) {
      if (k === "load") { hold = !!down; unl = false; if (down) X.step(2); }
      else if (k === "unl") { unl = true; hold = false; }
      else if (k === "rec") { const s = southwell(); if (!s) return X.note("P_cr-ийн 40%-иас дээш ачаалж хотойлтыг хэмжинэ үү", true); const err = (s.P - Pcr) / Pcr * 100;
        X.row([X.p.L, END[X.p.end].n.split(" (")[0], +s.P.toFixed(0), +Pcr.toFixed(0), +err.toFixed(1)]); data.push({ L: X.p.L, end: X.p.end, mat: X.p.mat, P: s.P }); X.step(4);
        const same = data.filter((q) => q.end === X.p.end && q.mat === X.p.mat); let extra = "";
        if (new Set(same.map((q) => q.L)).size >= 3) { const f = X.linfit(same.map((q) => [1 / (q.L * q.L), q.P])); if (f) { const Ee = f.a * END[X.p.end].K ** 2 / (Math.PI ** 2 * I); extra = ` P<sub>cr</sub>–1/L² налалтаас E = <b>${(Ee / 1000).toFixed(0)} ГПа</b> (лавлах ${(MAT[X.p.mat].E / 1000).toFixed(0)} ГПа, R² = ${f.r2.toFixed(3)}).`; X.step(5); } }
        X.result(`Саутвелийн график (δ ба δ/P): налалт → <b>P<sub>cr</sub> = ${s.P.toFixed(0)} Н</b>, огтлол → анхны муруйлт a₀ ≈ ${s.a0.toFixed(2)} мм. Эйлер: π²EI/(KL)² = ${Pcr.toFixed(0)} Н, зөрүү ${err >= 0 ? "+" : ""}${err.toFixed(1)}%. Уян чанар λ = KL/i = ${(Le / (t / Math.sqrt(12))).toFixed(0)}.${extra}`); }
    },
    tick(dt) {
      if (hold && u < umax) { for (let i = 0; i < 4; i++) { u = Math.min(umax, u + umax / 9 * dt / 4 * (0.25 + u / umax)); P = solveP(u) * (1 + X.noise(0.002)); a = a0 / (1 - Math.min(0.9999, P / Pcr));
          const dd = Math.max(0, a - a0 + X.noise(0.004)); if (Math.abs(dd - lastP[0]) > 0.04 || Math.abs(P - lastP[1]) > Pcr / 60) { lastP = [dd, P]; cur.push([+dd.toFixed(3), +P.toFixed(1)]); X.plot(0, +dd.toFixed(3), +P.toFixed(1)); } }
        if (P > 0.6 * Pcr) X.step(3); if (u >= umax) { hold = false; X.note("Хотойлт 12 мм-т хүрлээ — ачааллыг зогсоож, «Буулгах»", true); } }
      if (unl) { u = Math.max(0, u - umax * dt * 0.8); P = u > 0 ? solveP(u) : 0; a = a0 / (1 - P / Pcr); if (u <= 0) { unl = false; newTest(true); } }
      render(); scrT += dt; if (scrT > 0.1) { scrT = 0; dev.scr.set([`P ${P.toFixed(1)} Н`, `δ ${(a - a0).toFixed(2)} мм`]); lblP.set(`P = ${P.toFixed(0)} Н`); }
    },
    read: () => [["P", P.toFixed(1), "Н"], ["δ", (a - a0).toFixed(2), "мм"], ["P/P_cr (Эйлер)", (P / Pcr).toFixed(3)], ["P_cr (Эйлер)", Pcr.toFixed(0), "Н"], ["λ = KL/i", (Le / (t / Math.sqrt(12))).toFixed(0)]],
    busy: () => hold || unl,
    snap: () => ({ u: +u.toFixed(6), a0: +a0.toFixed(5), data }),
    load(s) { if (!s) return; data = s.data || data; a0 = s.a0 || a0; u = s.u || 0; P = u > 0 ? solveP(u) : 0; a = a0 / (1 - P / Pcr); },
  };
}

const TENS = { tension: tTension, comp: tComp, bend: tBend, fatigue: tFatigue, hard: (X, sub) => sub === "mohs" ? tMohs(X) : tBrinell(X), impact: tImpact, shear: tShear, proctor: tProctor, marshall: tMarshall, buckle: tBuckle };
L.sim("tens", (X, mode, sub) => (TENS[mode] || tTension)(X, sub));

/* ======================= geig — Гейгер–Мюллерийн тоолуур ======================= */
const TAU = 90e-6; // хоолойн үхсэн хугацаа, с
// ГМ хоолой (цонх нь локал x=0, бие +x тийш)
function gmTube(X, len = 1.3) {
  const T = X.T, g = new T.Group();
  const b = X.cyl(0.16, 0.16, len, "#c7ccd4", { m: 0.85, r: 0.25 }); b.rotation.z = -Math.PI / 2; g.add(b);
  const c = X.cyl(0.19, 0.19, 0.14, "#1f2937", { m: 0.4 }); c.rotation.z = -Math.PI / 2; g.add(c);
  const w = X.cyl(0.11, 0.11, 0.01, "#7c4a1e", { r: 0.3 }); w.rotation.z = Math.PI / 2; w.position.x = 0.002; g.add(w);
  const e = X.cyl(0.13, 0.13, 0.3, "#111827"); e.rotation.z = -Math.PI / 2; e.position.x = len; g.add(e);
  return g;
}
// Тоолуур (скалер): дэлгэц, LED, чанга яригч
function scaler(X, x, z, ry, label = "Тоолуур / скалер") {
  const T = X.T, d = X.device({ w: 2.4, h: 1.35, d: 1.2, label: "ГМ тоолуур", labelY: 0.2, screen: { w: 1.9, h: 0.72, y: 0.84, px: 400 } }); X.add(d.g, x, 0, z, ry); X.tag(d.g, label + " — тоолох «тик»");
  const led = X.sphere(0.06, "#7f1d1d"); led.position.set(0.95, 0.3, 0.61); d.g.add(led);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const h = X.cyl(0.025, 0.025, 0.02, "#111827"); h.rotation.x = Math.PI / 2; h.position.set(-0.98 + i * 0.08, 0.22 + j * 0.08, 0.6); d.g.add(h); }
  const kn = X.cyl(0.12, 0.12, 0.1, "#334155"); kn.rotation.x = Math.PI / 2; kn.position.set(0.6, 0.3, 0.62); d.g.add(kn);
  let fl = 0; return { ...d, led, flash() { fl = 0.04; }, upd(dt) { const on = fl > 0; fl -= dt; led.material = X.mat(on ? "#ef4444" : "#7f1d1d", on ? { e: "#ff2d2d", ei: 2 } : {}); } };
}
// Цацрагийн «тик»-ийн дүрслэл: эх үүсвэрээс хоолой руу нисэх цэгүүд
function ticks(X, n = 24, color = "#facc15") {
  const T = X.T, im = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), new T.MeshBasicMaterial({ color: X.col(color), toneMapped: false }), n), m4 = new T.Matrix4(), P = Array.from({ length: n }, () => ({ t: 2, a: new T.Vector3(), b: new T.Vector3() }));
  im.frustumCulled = false; X.g.add(im); let k = 0;
  return { emit(a, b, spread = 0.08) { const p = P[k++ % n]; p.t = 0; p.a.copy(a); p.b.set(b.x, b.y + (Math.random() - 0.5) * spread, b.z + (Math.random() - 0.5) * spread); },
    upd(dt) { for (let i = 0; i < n; i++) { const p = P[i]; p.t += dt / 0.14; if (p.t > 1) m4.makeScale(0, 0, 0); else { m4.makeScale(0.022, 0.022, 0.022); m4.setPosition(lerp(p.a.x, p.b.x, p.t), lerp(p.a.y, p.b.y, p.t), lerp(p.a.z, p.b.z, p.t)); } im.setMatrixAt(i, m4); } im.instanceMatrix.needsUpdate = true; } };
}
function trefoil(X, s = 0.4) {
  const cv = canvas(128, 128), c = cv.getContext("2d"); c.fillStyle = "#facc15"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#111827";
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 3; c.beginPath(); c.moveTo(64, 64); c.arc(64, 64, 52, a - 0.52, a + 0.52); c.closePath(); c.fill(); }
  c.fillStyle = "#facc15"; c.beginPath(); c.arc(64, 64, 16, 0, 7); c.fill(); c.fillStyle = "#111827"; c.beginPath(); c.arc(64, 64, 11, 0, 7); c.fill();
  return new X.T.Mesh(new X.T.PlaneGeometry(s, s), new X.T.MeshBasicMaterial({ map: ctex(X, cv), toneMapped: false }));
}
// Тоолох: true rate R → үхсэн хугацаатай хэмжигдэх хурд, Пуассоны тоолол
const countN = (R, dtReal) => poisson(R / (1 + R * TAU) * dtReal);

/* ---------- geig.dist — урвуу квадратын хууль ---------- */
function gDist(X) {
  const T = X.T, SRC = { co: { n: "Co-60 (γ, 1.17/1.33 МэВ)", s: "Co-60", k: 5000, mu: [0, 0] }, cs: { n: "Cs-137 (γ, 0.662 МэВ)", s: "Cs-137", k: 3200, mu: [0, 0] }, sr: { n: "Sr-90/Y-90 (β)", s: "Sr-90", k: 16000, mu: [0.041, 0.0077] } };
  const d0 = 0.6, B0 = 0.4, xs = -4.6, yA = 0.75, zA = 0.3, sc = 0.17;
  const rail = X.add(X.box(6.6, 0.22, 0.6, "#cbd5e1", { m: 0.6, r: 0.35 }), -1.6, 0, zA); X.tag(rail, "Оптик вандан (сантиметрийн хуваарьтай)");
  const rc = canvas(1024, 64), rx = rc.getContext("2d"); rx.fillStyle = "#f8fafc"; rx.fillRect(0, 0, 1024, 64); rx.fillStyle = "#0f172a"; rx.font = "700 20px Manrope, sans-serif"; rx.textAlign = "center";
  for (let c = 0; c <= 38; c++) { const x = (0.35 + c * sc) / 6.6 * 1024; rx.fillRect(x - 1, 0, 2, c % 5 ? 14 : 26); if (c % 5 === 0) rx.fillText(String(c), x, 50); }
  const rs = new T.Mesh(new T.PlaneGeometry(6.6, 0.3), new T.MeshBasicMaterial({ map: ctex(X, rc), toneMapped: false })); rs.rotation.x = -Math.PI / 2; rs.position.set(-1.6, 0.225, zA + 0.15); X.g.add(rs);
  const castle = X.add(X.rbox(0.8, 1.15, 0.9, 0.04, "#4b5563", { m: 0.4, r: 0.6 }), xs - 0.45, 0.22, zA); X.tag(castle, "Хар тугалган сав — эх үүсвэрийн байр");
  const src = X.add(X.cyl(0.11, 0.11, 0.04, "#d4d4d8", { m: 0.8 }), xs, yA, zA); src.rotation.z = Math.PI / 2; X.tag(src, "Цацрагийн эх үүсвэр (битүүмжилсэн)");
  const tf = trefoil(X, 0.38); tf.position.set(xs - 0.45, 0.95, zA + 0.456); X.g.add(tf);
  const pig = X.add(X.cyl(0.35, 0.38, 0.8, "#374151", { m: 0.5 }), -5.6, 0, -1.6); X.tag(pig, "Хар тугалган хадгалах сав"); const tf2 = trefoil(X, 0.3); tf2.position.set(-5.6, 0.45, -1.21); X.g.add(tf2);
  const car = new T.Group(); X.add(car, 0, 0.22, zA); car.add(X.rbox(0.7, 0.18, 0.62, 0.04, "#1f2937", { m: 0.4 })); const post = X.cyl(0.05, 0.05, 0.4, "#9aa4b1", { m: 0.8 }); post.position.y = 0.15; car.add(post);
  const tube = gmTube(X); tube.position.set(0, yA - 0.22, 0); car.add(tube); X.tag(car, "ГМ хоолой (слюдан цонхтой) — тэрэг дээр");
  const sca = scaler(X, 2.6, 0.9, -0.3); X.wire([1.5, yA, zA], [1.5, 0.7, 0.85], "#111827", { sag: 0.4 }); const tk = ticks(X);
  X.label("Эх үүсвэр", [xs, 1.55, zA]); X.label("ГМ хоолой", car); const lblD = X.label("", [0, 1.55, zA], { cls: "big" });
  let run = false, bgRun = false, N = 0, t = 0, Bm = null, res = null, scrT = 1, data = [], srcOut = true;
  const D = () => X.p.d, S0 = () => SRC[X.p.src], acc = 4;
  const rate = () => { if (!srcOut) return B0; const s = S0(), d = D(); return s.k / (d + d0) ** 2 * (s.mu[0] ? 0.5 * Math.exp(-s.mu[0] * d) + 0.5 * Math.exp(-s.mu[1] * d) : 1) + B0; };
  function place() { car.position.x = xs + 0.02 + D() * sc; lblD.set(`d = ${D()} см`); }
  function replot() {
    const pts = data.filter((q) => q.src === X.p.src && q.net > 0); X.plotSet(0, pts.map((q) => [+(1 / q.d ** 2).toFixed(5), +q.net.toFixed(3)])); if (pts.length < 4) return;
    const f = X.linfit(pts.map((q) => [1 / q.d ** 2, q.net])), g = X.linfit(pts.map((q) => [Math.log(q.d), Math.log(q.net)])), g2 = X.linfit(pts.map((q) => [Math.log(q.d + d0), Math.log(q.net)]));
    X.result(`R − B ∝ 1/d²: шугаман тохируулга R² = <b>${f.r2.toFixed(4)}</b>. lg(R − B) – lg d налалт n = <b>${g.a.toFixed(2)}</b>${X.p.src === "sr" ? " — β тоосонцор агаарт шингэдэг тул −2-оос их хазайна" : Math.abs(g.a + 2) < 0.12 ? " ≈ −2 ✓ урвуу квадратын хууль" : ""}; хоолойн доторх эффектив гүнийг (d₀ ≈ 0.6 см) нэмбэл n = ${g2.a.toFixed(2)}.`); X.step(5);
  }
  return {
    title: "Цацрагийн эрчим ба зай: урвуу квадратын хууль",
    goal: "ГМ хоолойгоор цэгэн γ эх үүсвэрээс өөр өөр зайд тооллын хурдыг хэмжиж, дэвсгэрийг хасаад R ∝ 1/d² хуулийг шалгах; β эх үүсвэрийн агаарт шингэлтийг харьцуулах.",
    kit: ["Гейгер–Мюллерийн хоолой (слюдан цонх), тэрэг", "Тоолуур/скалер (≈ 400 В)", "Оптик вандан, сантиметрийн хуваарь", "Битүүмжилсэн эх үүсвэр: Co-60, Cs-137, Sr-90", "Хар тугалган сав, хавчуур, секундомер"],
    theory: "<p>Цэгэн эх үүсвэрийн цацраг бүх чиглэлд жигд тархах тул r зайн бөмбөрцгийн гадаргуугаар (4πr²) хуваагдана: <b>I ∝ 1/r²</b>. Тооллын хурд R = N/t, цэвэр хурд <b>R − B</b> (B — дэвсгэр).</p><p>Шулуун: R − B = k·(1/d²); логарифмаар lg(R − B) = lg k − 2·lg d. Тоолол Пуассоны тархалттай: σ<sub>N</sub> = √N, харьцангуй алдаа 1/√N.</p><p>Их хурдад хоолойн <b>үхсэн хугацаа</b> (τ ≈ 90 мкс) тооллыг бууруулна: R<sub>жинх</sub> = R/(1 − Rτ).</p>",
    safety: "Эх үүсвэрийг зөвхөн хавчуураар барина, бие рүү бүү чиглүүл. Ажлын бус үед хар тугалган саванд хадгална. Цацрагийн хамгаалалтын 3 зарчим: <b>хугацаа, зай, хаалт</b>.",
    steps: ["«Дэвсгэр» — эх үүсвэргүйгээр дэвсгэрийн хурд B-г хэмжинэ", "Эх үүсвэрийг саванд байрлуулж, хоолойг d зайд тавина", "«Тоолох» — тогтоосон хугацаанд импульс N-ийг тоолно", "R = N/t, R − B-г тооцож «Бүртгэх»", "Зайг 2–30 см-ээр өөрчилж (5–6 цэг) давтана", "R − B ба 1/d²-ийн графикаас хуулийг шалгана"],
    params: [{ k: "src", n: "Эх үүсвэр", opts: opts(SRC), v: "co" }, { k: "d", n: "Зай d", u: "см", min: 2, max: 30, step: 1, v: 5 }, { k: "tc", n: "Тоолох хугацаа", opts: [["10", "10 с"], ["30", "30 с"], ["60", "60 с"], ["100", "100 с"]], v: "30" }],
    actions: [{ k: "cnt", n: "Тоолох", pri: true, icon: "timer" }, { k: "bg", n: "Дэвсгэр", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "1/d², см⁻²", y: "R − B, имп/с", type: "scatter", fit: true },
    cols: ["Эх үүсвэр", "d, см", "t, с", "N", "R, имп/с", "R − B"],
    view: { pos: [0.6, 4.8, 10.5], target: [-1.2, 0.8, 0] },
    reset() { run = bgRun = false; N = t = 0; Bm = null; res = null; data = []; srcOut = true; src.position.set(xs, yA, zA); place(); X.plotClear(); X.result(null); X.step(1); },
    onParam(k) { if (run || bgRun) { run = bgRun = false; N = t = 0; } place(); if (k === "src") replot(); },
    onAction(k) {
      if (k === "cnt") { if (bgRun) return; srcOut = true; src.position.set(xs, yA, zA); run = !run; if (run) { N = 0; t = 0; res = null; X.step(2); } }
      else if (k === "bg") { if (run) return; srcOut = false; src.position.set(-5.6, 0.85, -1.6); bgRun = true; N = 0; t = 0; X.step(0); }
      else if (k === "rec") { if (!res) return X.note("Эхлээд тоолох хугацааг дуусгана уу", true); X.row(res.row); data.push(res.d); res = null; replot(); X.step(3); if (data.length >= 3) X.step(4); }
    },
    tick(dt) {
      const tc = +X.p.tc;
      if (run || bgRun) { const dr = Math.min(dt * acc, tc - t), n = countN(rate(), dr); N += n; t += dr;
        for (let i = 0; i < Math.min(n, 3); i++) { if (srcOut) tk.emit(new T.Vector3(xs, yA, zA), new T.Vector3(car.position.x, yA, zA)); sca.flash(); }
        if (t >= tc - 1e-9) { const R = N / tc;
          if (bgRun) { Bm = R; bgRun = false; srcOut = true; src.position.set(xs, yA, zA); X.note(`Дэвсгэр B = ${R.toFixed(2)} имп/с (${(R * 60).toFixed(0)} имп/мин)`); }
          else { run = false; const net = R - (Bm ?? 0); res = { row: [S0().s, D(), tc, N, +R.toFixed(2), +net.toFixed(2)], d: { src: X.p.src, d: D(), net } }; if (Bm == null) X.note("Анхаар: дэвсгэрийг хэмжээгүй тул B = 0 гэж үзлээ", true); X.sync(); } } }
      sca.upd(dt); tk.upd(dt);
      scrT += dt; if (scrT > 0.1) { scrT = 0; sca.scr.set([`N  ${String(N).padStart(6, " ")}`, `t  ${t.toFixed(1)} / ${tc} с`, bgRun ? "ДЭВСГЭР" : run ? "▶ тоолж байна" : `R ${(t ? N / t : 0).toFixed(2)} имп/с`]); }
    },
    read: () => [["d", D(), "см"], ["N", N], ["t", t.toFixed(1), "с"], ["R = N/t", t ? (N / t).toFixed(2) : "—", "имп/с"], ["B (дэвсгэр)", Bm != null ? Bm.toFixed(2) : "—", "имп/с"]],
    busy: () => run || bgRun,
    snap: () => ({ N, t: +t.toFixed(3), r: run, b: bgRun, B: Bm, data }),
    load(s) { if (!s) return; N = s.N; t = s.t; run = s.r; bgRun = s.b; Bm = s.B; data = s.data || data; replot(); },
  };
}

/* ---------- geig.decay — Ba-137m-ийн хагас задрал ---------- */
function gDecay(X) {
  const T = X.T, Th = 2.552, lam = Math.LN2 / Th, B0 = 0.45, Bcs = 0.25, acc = 15;
  const st = X.stand(6.5); X.add(st.g, -1.4, 0, 0); const cl = st.clamp(3.2, 1.25);
  const tube = gmTube(X, 1.3); tube.rotation.z = Math.PI / 2; tube.position.set(0, -0.0, 0); cl.add(tube); X.tag(tube, "ГМ хоолой — цонх доош");
  const pl = X.add(X.cyl(0.32, 0.3, 0.06, "#cbd5e1", { m: 0.85, r: 0.3 }), -0.15, 0.22, -0.55); X.tag(pl, "Планшет (элюат)");
  const liq = X.add(X.cyl(0.27, 0.27, 0.02, "#dbeafe", { op: 0.8, r: 0.1 }), -0.15, 0.26, -0.55); liq.visible = false;
  const st2 = X.stand(4.5); X.add(st2.g, 1.8, 0, -0.2); const cl2 = st2.clamp(2.2, 1.0);
  const gen = X.cyl(0.16, 0.16, 0.9, "#e5e7eb", { m: 0.2, r: 0.3 }); gen.position.y = -0.5; cl2.add(gen); const gtip = X.cyl(0.03, 0.06, 0.2, "#e5e7eb"); gtip.position.y = -0.7; cl2.add(gtip); X.tag(gen, "Cs-137/Ba-137m изотоп үүсгүүр");
  const tf = trefoil(X, 0.24); tf.position.set(0, -0.05, 0.17); cl2.add(tf);
  X.add(X.bottle({ label: "Элюент", color: "#0e7490", h: 1.0, r: 0.28 }), 3.2, 0, -1.4);
  const sca = scaler(X, 3.3, 1.0, -0.35); X.wire([-0.1, 4.6, -0.55], [2.4, 0.8, 1.0], "#111827", { sag: 1.6 }); const tk = ticks(X, 20, "#a3e635");
  X.label("ГМ хоолой", [-0.1, 4.7, -0.55]); X.label("Изотоп үүсгүүр", [1.8, 2.6, -0.2]);
  let A0 = 0, te = -1, run = false, bgRun = false, N = 0, tI = 0, Bm = null, last = null, pts = [], scrT = 1, dropT = 0, res = null;
  const Rtrue = (t) => (te >= 0 ? A0 * Math.exp(-lam * t / 60) : 0) + B0 + (te >= 0 ? Bcs : 0);
  function refit() {
    X.plotSet(0, pts.map((p) => [p.tm, p.y])); if (pts.length < 5) return;
    const f = X.linfit(pts.map((p) => [p.tm, p.y])); if (!f || f.a >= 0) return; const l = -f.a, th = Math.LN2 / l, err = (th - Th) / Th * 100;
    res = `ln(R − B) = ln R₀ − λt шулууны налалт: λ = <b>${l.toFixed(3)} мин⁻¹</b> → T½ = ln2/λ = <b>${th.toFixed(2)} мин</b> (лавлах 2.55 мин, ${err >= 0 ? "+" : ""}${err.toFixed(1)}%), R² = ${f.r2.toFixed(3)}.${Bm == null ? " Дэвсгэрийг хэмжээгүй тул сүүлийн цэгүүд муруйж байна — «Дэвсгэр»-ийг хэмжинэ үү." : ""}`; X.result(res); X.step(5);
  }
  return {
    title: "Хагас задралын хугацаа: Ba-137m (изотоп үүсгүүр)",
    goal: "Cs-137/Ba-137m үүсгүүрээс шинэ элюат авч тооллын хурдны бууралтыг хэмжих; ln(R − B) ба t-ийн графикаас задралын тогтмол λ ба хагас задралын хугацаа T½-г тодорхойлох.",
    kit: ["ГМ хоолой, тоолуур (интервалын горим)", "Cs-137/Ba-137m изотоп үүсгүүр", "Элюент (0.04 М HCl + NaCl)", "Планшет, штатив", "Секундомер (хурдасгасан ×15)"],
    theory: "<p>Цацраг идэвхт задрал: <b>N = N₀e<sup>−λt</sup></b>, идэвх A = λN. Хагас задралын хугацаа <b>T½ = ln2/λ</b>.</p><p>¹³⁷Cs (T½ = 30 жил) β задралаар ¹³⁷ᵐBa үүсгэнэ; метатогтворгүй ¹³⁷ᵐBa 662 кэВ γ цацруулж <b>T½ = 2.55 мин</b>-д задарна. Үүсгүүрээс Ba-г угааж (элюцлах) авбал зөвхөн Ba-ийн задралыг хэмжинэ.</p><p>ln(R − B) = ln R₀ − λt шулуун; налалт = −λ. Дэвсгэрийг хасахгүй бол сүүлийн цэгүүд хэвтээ шулуун руу муруйна.</p>",
    safety: "Элюатыг хаалттай планшетад авна, арьсанд хүргэхгүй. Туршилтын дараа элюатыг цацраг идэвхт хаягдлын саванд хийнэ. Үүсгүүрийг хар тугалган саванд хадгална.",
    steps: ["«Дэвсгэр» — элюатгүйгээр дэвсгэр B-г хэмжинэ", "«Элюцлах» — үүсгүүрээс 3–5 дусал элюатыг планшетад дусаана", "Интервал бүрийн тоолол автоматаар хийгдэнэ (t = 0 элюцлах мөч)", "Цэг бүрийг «Бүртгэх» — хүснэгтэд нэмнэ", "8–10 минут (3–4 хагас задрал) үргэлжлүүлнэ", "ln(R − B) – t графикаас λ, T½-г тооцно"],
    params: [{ k: "iv", n: "Тоолох интервал", opts: [["10", "10 с"], ["20", "20 с"], ["30", "30 с"]], v: "20" }],
    actions: [{ k: "elute", n: "Элюцлах", pri: true, icon: "drop" }, { k: "bg", n: "Дэвсгэр", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, мин", y: "ln(R − B)", type: "scatter", fit: true },
    cols: ["t, мин", "N", "R, имп/с", "ln(R − B)"],
    view: { pos: [2.6, 5.4, 11.5], target: [0.4, 2.0, 0] },
    reset() { te = -1; run = bgRun = false; N = tI = 0; Bm = null; last = null; pts = []; liq.visible = false; res = null; X.plotClear(); X.result(null); },
    onParam() { N = 0; tI = 0; },
    onAction(k) {
      if (k === "elute") { if (bgRun) return; A0 = 420 * (1 + X.noise(0.08)); te = 0; run = true; N = 0; tI = 0; pts = []; last = null; dropT = 0.01; X.plotClear(); X.result(null); X.step(1); X.step(2); }
      else if (k === "bg") { if (run) return X.note("Элюат байх үед дэвсгэрийг хэмжих боломжгүй", true); bgRun = true; N = 0; tI = 0; X.step(0); }
      else if (k === "rec") { if (!last) return X.note("Интервал дуусахыг хүлээнэ үү", true); X.row([+last.tm.toFixed(2), last.N, +last.R.toFixed(2), +last.y.toFixed(3)]); X.step(3); if (X.rows.length >= 6) X.step(4); }
    },
    tick(dt) {
      const iv = +X.p.iv, dr = dt * acc;
      if (dropT > 0) { dropT += dt; if (dropT < 1.2 && Math.floor(dropT * 4) !== Math.floor((dropT - dt) * 4)) X.drop([1.8 + 1.0, 1.45, -0.2], 0.3, "#dbeafe"); if (dropT > 0.3) liq.visible = true; if (dropT > 1.4) dropT = 0; }
      if (run || bgRun) { if (run) te += dr; const n = countN(Rtrue(te), dr); N += n; tI += dr; for (let i = 0; i < Math.min(n, 2); i++) { if (run) tk.emit(new T.Vector3(-0.15, 0.3, -0.55), new T.Vector3(-0.15, 3.0, -0.55), 0.15); sca.flash(); }
        if (tI >= iv) { const R = N / iv;
          if (bgRun) { Bm = R; bgRun = false; X.note(`Дэвсгэр B = ${R.toFixed(2)} имп/с`); }
          else { const tm = (te - iv / 2) / 60, net = R - (Bm ?? 0); if (net > 0) { last = { tm, N, R, y: Math.log(net) }; pts.push(last); refit(); } if (te / 60 > 12) { run = false; X.note("12 минут өнгөрлөө — хэмжилт дууслаа"); } }
          N = 0; tI = 0; } }
      sca.upd(dt); tk.upd(dt);
      scrT += dt; if (scrT > 0.1) { scrT = 0; const m = Math.floor(Math.max(0, te)), mm = Math.floor(m / 60); sca.scr.set([`N  ${N}`, `${bgRun ? "ДЭВСГЭР" : `t ${mm}:${String(m % 60).padStart(2, "0")}`}  [${tI.toFixed(0)}/${X.p.iv} с]`, last ? `R ${last.R.toFixed(1)} имп/с` : run ? "▶ тоолж байна" : "■"]); }
    },
    read: () => [["t", te >= 0 ? (te / 60).toFixed(2) : "—", "мин"], ["Интервалын N", N], ["R (сүүлийн)", last ? last.R.toFixed(2) : "—", "имп/с"], ["A/A₀", te >= 0 ? Math.exp(-lam * te / 60).toFixed(3) : "—"], ["B", Bm != null ? Bm.toFixed(2) : "—", "имп/с"]],
    busy: () => run || bgRun,
    snap: () => ({ te: +te.toFixed(2), A0: +A0.toFixed(2), r: run, B: Bm, pts }),
    load(s) { if (!s) return; te = s.te; A0 = s.A0; run = s.r; Bm = s.B; pts = s.pts || []; last = pts[pts.length - 1] || null; liq.visible = te >= 0; refit(); },
  };
}

/* ---------- geig.shield — цацрагийн сулралт, хагас сулралтын зузаан ---------- */
function gShield(X) {
  const T = X.T;
  const SRC = { am: { n: "Am-241 (α, 5.5 МэВ)", s: "Am-241 α", R0: 160 }, sr: { n: "Sr-90/Y-90 (β, 2.28 МэВ)", s: "Sr-90 β", R0: 320 }, co: { n: "Co-60 (γ, 1.25 МэВ)", s: "Co-60 γ", R0: 230 } };
  const MATS = { pap: { n: "Цаас (ρ = 0.8 г/см³)", s: "цаас", rho: 0.8, Z: 7, ra: 0.04, mg: 0.0045, m59: 0.015, col: "#f8fafc", step: 0.5 }, al: { n: "Хөнгөн цагаан (ρ = 2.7)", s: "Al", rho: 2.7, Z: 13, ra: 0.02, mg: 0.0153, m59: 0.076, col: "#cbd5e1", step: 1 }, pb: { n: "Хар тугалга (ρ = 11.35)", s: "Pb", rho: 11.35, Z: 82, ra: 0.012, mg: 0.0667, m59: 5.7, col: "#4b5563", step: 2.5 } };
  const B0 = 0.4, xs = -3.4, yA = 0.75, zA = 0.2;
  X.add(X.box(5.6, 0.22, 0.6, "#cbd5e1", { m: 0.6, r: 0.35 }), -1.6, 0, zA);
  X.add(X.rbox(0.8, 1.15, 0.9, 0.04, "#4b5563", { m: 0.4, r: 0.6 }), xs - 0.45, 0.22, zA); const tf = trefoil(X, 0.36); tf.position.set(xs - 0.45, 0.95, zA + 0.456); X.g.add(tf);
  const src = X.add(X.cyl(0.11, 0.11, 0.04, "#d4d4d8", { m: 0.8 }), xs, yA, zA); src.rotation.z = Math.PI / 2; X.tag(src, "Битүүмжилсэн эх үүсвэр");
  const hold = new T.Group(); X.add(hold, xs + 0.1, 0.22, zA); for (const z of [-0.36, 0.36]) { const p = X.box(0.6, 0.9, 0.05, "#1f2937", { m: 0.4 }); p.position.set(0.26, 0, z); hold.add(p); } X.tag(hold, "Хаалтын хавтангийн тавиур");
  const plates = []; for (let i = 0; i < 12; i++) { const p = X.box(0.032, 0.62, 0.62, "#cbd5e1", { m: 0.6 }); p.position.set(0.06 + i * 0.038, 0.22, 0); p.visible = false; hold.add(p); plates.push(p); }
  const car = new T.Group(); X.add(car, xs + 0.82, 0.22, zA); car.add(X.rbox(0.7, 0.18, 0.62, 0.04, "#1f2937", { m: 0.4 })); const tube = gmTube(X); tube.position.set(0, yA - 0.22, 0); car.add(tube); X.tag(car, "ГМ хоолой");
  const sca = scaler(X, 2.4, 0.9, -0.3); X.wire([xs + 2.3, yA, zA], [1.3, 0.7, 0.85], "#111827", { sag: 0.4 }); const tk = ticks(X, 24, "#f472b6");
  X.label("Эх үүсвэр", [xs, 1.55, zA]); X.label("Хаалт", [xs + 0.45, 1.45, zA]); X.label("ГМ хоолой", [xs + 1.4, 1.35, zA]);
  let run = false, bgRun = false, N = 0, t = 0, Bm = null, res = null, data = [], scrT = 1;
  const S = () => X.p.src, M = () => MATS[X.p.mat], x = () => X.p.x;
  function rate() {
    const m = M(), xx = x(), rho = m.rho, ad = rho * xx / 10;
    if (S() === "am") return SRC.am.R0 * Math.max(0, 1 - xx / m.ra) ** 1.5 + 3.2 * Math.exp(-m.m59 * xx) + B0;
    if (S() === "sr") { const y = 0.5 * Math.exp(-34 * ad) * (1 - sstep(0.12, 0.16, ad)) + 0.5 * Math.exp(-6.4 * ad) * (1 - sstep(0.8, 1.1, ad)), br = 0.006 * m.Z / 13 * (1 - y) * Math.exp(-0.16 * xx * rho / 11.35); return SRC.sr.R0 * (y + br) + B0; }
    return SRC.co.R0 * Math.exp(-m.mg * xx) + B0;
  }
  function place() { const m = M(), n = x() <= 0 ? 0 : Math.min(S() === "am" ? 6 : 12, Math.max(1, Math.ceil(x() / m.step))); plates.forEach((p, i) => { p.visible = i < n; p.material = X.mat(m.col, m === MATS.pap ? { r: 0.9 } : { m: 0.7, r: 0.35 }); }); car.position.x = xs + (S() === "am" ? 0.42 : 0.82); }
  function replot() {
    const pts = data.filter((q) => q.src === S() && q.mat === X.p.mat && q.net > 0); X.plotSet(0, pts.map((q) => [q.x, +Math.log(q.net).toFixed(4)]));
    if (S() === "am") { if (pts.some((q) => q.x > 0)) X.result(`α тоосонцор (5.5 МэВ) <b>${M().s}</b>-ын ${Math.min(...pts.filter((q) => q.x > 0).map((q) => q.x))} мм-д бүрэн шингэлээ — нэг хуудас цаас ч α-г зогсооно (агаарт гүйлт ≈ 4 см). Үлдсэн бага тоолол нь Am-241-ийн 59.5 кэВ γ ба дэвсгэр.`); return; }
    const use = pts.filter((q) => q.net > 2 * Math.sqrt((Bm ?? B0) / 30) + 0.3); if (use.length < 4) return; const f = X.linfit(use.map((q) => [q.x, Math.log(q.net)])); if (!f || f.a >= 0) return;
    const mu = -f.a * 10, hvl = Math.LN2 / mu * 10, mm = mu / M().rho, ref = S() === "co" ? M().mg * 10 : null;
    X.result(`ln(R − B) – x налалтаас μ = <b>${mu.toFixed(3)} см⁻¹</b>, массын сулралтын коэффициент μ/ρ = ${mm.toFixed(3)} см²/г, <b>хагас сулралтын зузаан x½ = ln2/μ = ${hvl.toFixed(hvl < 1 ? 2 : 1)} мм</b>${ref ? ` (лавлах μ = ${ref.toFixed(3)} см⁻¹, x½ = ${(Math.LN2 / ref * 10).toFixed(1)} мм)` : " — β-гийн сулралт ойролцоогоор экспоненциал, гүйлтийн төгсгөлд огцом тасарна"}. R² = ${f.r2.toFixed(3)}.${S() === "sr" && X.p.mat === "pb" ? " Pb-д β тоормослох рентген цацраг (bremsstrahlung) үүсгэдэг тул β-аас хамгаалахад эхлээд хөнгөн материал хэрэглэнэ." : ""}`); X.step(5);
  }
  return {
    title: "Цацрагийн сулралт: α, β, γ ба хагас сулралтын зузаан",
    goal: "Цаас, хөнгөн цагаан, хар тугалганы зузааныг өөрчилж α, β, γ цацрагийн тооллын хурдыг хэмжих; сулралтын коэффициент μ ба хагас сулралтын зузаан x½-ийг тодорхойлж, цацрагийн нэвтрэх чадварыг харьцуулах.",
    kit: ["ГМ хоолой (нимгэн слюдан цонх), тоолуур", "Эх үүсвэр: Am-241 (α), Sr-90 (β), Co-60 (γ)", "Хаалтын хавтан: цаас, Al (0.1–5 мм), Pb (1–10 мм)", "Микрометр, тавиур, хар тугалган сав"],
    theory: "<p>Нарийн цацрагийн хувьд <b>R = R₀e<sup>−μx</sup></b>, μ — шугаман сулралтын коэффициент, <b>x½ = ln2/μ</b>. Массын коэффициент μ/ρ материалын нягтаас бараг хамааралгүй (γ-д).</p><p><b>α</b> — богино гүйлттэй: агаарт ≈ 4 см, цаас бүрэн зогсооно. <b>β</b> — тодорхой хамгийн их гүйлттэй (Sr-90/Y-90: ≈ 1.1 г/см², Al-д ≈ 4 мм). <b>γ</b> — экспоненциал сулрана, Pb-д Co-60-ийн x½ ≈ 10 мм.</p><p>ln(R − B) ба x-ийн шулууны налалт −μ.</p>",
    safety: "Эх үүсвэрийг хавчуураар барьж, хоолойн цонхонд хүргэхгүй (слюда маш нимгэн). Хар тугалганы хавтанг бээлийтэй барьж, дараа нь гараа угаана.",
    steps: ["«Дэвсгэр» — эх үүсвэргүй дэвсгэр B-г хэмжинэ", "Эх үүсвэр ба материалыг сонгоно, x = 0-д тоолно", "Хавтангийн зузааныг нэмэн (5–7 цэг) «Тоолох»", "R − B-г тооцож «Бүртгэх»", "ln(R − B) – x графикаас μ ба x½-г тодорхойлно", "Өөр цацраг/материалаар давтаж харьцуулна"],
    params: [{ k: "src", n: "Эх үүсвэр", opts: opts(SRC), v: "co" }, { k: "mat", n: "Хаалтын материал", opts: opts(MATS), v: "pb" }, { k: "x", n: "Зузаан x", u: "мм", min: 0, max: 40, step: 0.1, v: 0 }, { k: "tc", n: "Тоолох хугацаа", opts: [["10", "10 с"], ["30", "30 с"], ["60", "60 с"]], v: "30" }],
    actions: [{ k: "cnt", n: "Тоолох", pri: true, icon: "timer" }, { k: "bg", n: "Дэвсгэр", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "x, мм", y: "ln(R − B)", type: "scatter", fit: true },
    cols: ["Эх үүсвэр", "Материал", "x, мм", "R, имп/с", "R − B"],
    view: { pos: [0.6, 4.4, 9.5], target: [-1.4, 0.8, 0] },
    reset() { run = bgRun = false; N = t = 0; Bm = null; res = null; data = []; place(); X.plotClear(); X.result(null); X.step(1); },
    onParam(k) { if (run || bgRun) { run = bgRun = false; N = t = 0; } place(); if (k !== "x" && k !== "tc") { X.result(null); replot(); } },
    onAction(k) {
      if (k === "cnt") { if (bgRun) return; run = !run; if (run) { N = 0; t = 0; res = null; X.step(2); } }
      else if (k === "bg") { if (run) return; bgRun = true; N = 0; t = 0; src.visible = false; X.step(0); }
      else if (k === "rec") { if (!res) return X.note("Эхлээд тоолох хугацааг дуусгана уу", true); X.row(res.row); data.push(res.d); res = null; replot(); X.step(3); if (data.length >= 4) X.step(4); }
    },
    tick(dt) {
      const tc = +X.p.tc, acc = 4;
      if (run || bgRun) { const dr = Math.min(dt * acc, tc - t), n = countN(bgRun ? B0 : rate(), dr); N += n; t += dr;
        for (let i = 0; i < Math.min(n, 3); i++) { if (!bgRun) tk.emit(new T.Vector3(xs, yA, zA), new T.Vector3(car.position.x, yA, zA)); sca.flash(); }
        if (t >= tc - 1e-9) { const R = N / tc;
          if (bgRun) { Bm = R; bgRun = false; src.visible = true; X.note(`Дэвсгэр B = ${R.toFixed(2)} имп/с`); }
          else { run = false; const net = R - (Bm ?? 0); res = { row: [SRC[S()].s, M().s, x(), +R.toFixed(2), +net.toFixed(2)], d: { src: S(), mat: X.p.mat, x: x(), net } }; X.sync(); } } }
      sca.upd(dt); tk.upd(dt);
      scrT += dt; if (scrT > 0.1) { scrT = 0; sca.scr.set([`N  ${N}`, `t  ${t.toFixed(1)} / ${tc} с`, bgRun ? "ДЭВСГЭР" : run ? "▶ тоолж байна" : `R ${(t ? N / t : 0).toFixed(2)} имп/с`]); }
    },
    read: () => [["x", x().toFixed(1), "мм"], ["Гадаргын нягт ρx", (M().rho * x() / 10).toFixed(3), "г/см²"], ["N", N], ["R = N/t", t ? (N / t).toFixed(2) : "—", "имп/с"], ["B", Bm != null ? Bm.toFixed(2) : "—", "имп/с"]],
    busy: () => run || bgRun,
    snap: () => ({ N, t: +t.toFixed(3), r: run, B: Bm, data }),
    load(s) { if (!s) return; N = s.N; t = s.t; run = s.r; Bm = s.B; data = s.data || data; replot(); },
  };
}

/* ---------- geig.bg — байгалийн дэвсгэр цацраг, радон ---------- */
function gBg(X) {
  const T = X.T, K = 150; // имп/мин нь 1 мкЗв/ц-д (SBM-20 төрлийн хоолой)
  const LOC = { lab: { n: "Лаборатори (2-р давхар)", s: "Лаборатори", D: 0.11, c: "#2563eb" }, base: { n: "Подвал — агааржуулалтгүй (радон)", s: "Подвал", D: 0.3, c: "#7c3aed" }, basev: { n: "Подвал — 1 цаг агааржуулсны дараа", s: "Подвал+агаар", D: 0.16, c: "#a78bfa" },
    out: { n: "Гадна задгай талбай", s: "Гадна", D: 0.09, c: "#16a34a" }, gran: { n: "Боржин чулуун хөшөөний дэргэд", s: "Боржин", D: 0.28, c: "#b45309" }, kcl: { n: "Калийн бордоо (KCl) уутны дэргэд", s: "KCl", D: 0.21, c: "#db2777" }, air: { n: "Онгоцонд (10 км, сансрын цацраг)", s: "Онгоц", D: 2.5, c: "#0891b2" } };
  const bd = canvas(768, 400), bx = bd.getContext("2d"), btex = ctex(X, bd);
  const board = X.add(new T.Mesh(new T.PlaneGeometry(7.2, 3.75), new T.MeshBasicMaterial({ map: btex, toneMapped: false })), -0.6, 2.0, -2.6); X.tag(board, "Хэмжилтийн байршил");
  X.add(X.box(7.4, 3.95, 0.08, "#334155"), -0.6, 0.05, -2.68);
  const dev = X.device({ w: 1.5, h: 0.6, d: 2.4, color: "#facc15", label: "", screen: { w: 1.1, h: 0.4, y: 0.42, px: 300 } }); X.add(dev.g, -0.6, 0, 0.6, -0.15); X.tag(dev.g, "Гар дозиметр — Гейгерийн тоолуур");
  const tube = gmTube(X, 1.6); tube.position.set(-0.85, 0.3, -0.2); tube.rotation.y = Math.PI / 2; dev.g.add(tube);
  const led = X.sphere(0.05, "#7f1d1d"); led.position.set(0.5, 0.45, 1.21); dev.g.add(led);
  const gran = X.add(X.rbox(1.6, 1.5, 1.0, 0.1, "#b9b0a6", { r: 0.8 }), 2.6, 0, -1.2); const gcv = canvas(256, 256); speckle("#bdb4aa", [["#2f2f2f", 260, 2.6], ["#f5efe8", 300, 2.4], ["#d29a86", 120, 2.6]], 3)(gcv.getContext("2d"), 256, 256); gran.material = new T.MeshStandardMaterial({ map: ctex(X, gcv), roughness: 0.7 }); X.tag(gran, "Боржин чулуу (U, Th, K-40 агуулна)");
  const bag = X.add(X.rbox(1.2, 1.3, 0.7, 0.2, "#f8fafc", { r: 0.9 }), -3.6, 0, -1.3); X.add(X.text("KCl\nбордоо", { w: 0.7, size: 46, color: "#be185d" }), -3.6, 0.7, -0.94); X.tag(bag, "Калийн бордоо (K-40, 0.012%)");
  X.label("Дозиметр", [-0.6, 1.2, 0.6]); const lblL = X.label("", [-0.6, 4.1, -2.6], { cls: "big" });
  function drawBoard(k) {
    const c = bx, W = 768, H = 400, sky = (a, b) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, H); };
    if (k === "out" || k === "gran") { sky("#7dd3fc", "#e0f2fe"); c.fillStyle = "#fde68a"; c.beginPath(); c.arc(640, 80, 40, 0, 7); c.fill(); c.fillStyle = "#65a30d"; c.fillRect(0, 300, W, 100); c.fillStyle = "#a3a3a3"; c.beginPath(); c.moveTo(0, 300); c.lineTo(160, 170); c.lineTo(320, 300); c.fill(); c.beginPath(); c.moveTo(250, 300); c.lineTo(420, 140); c.lineTo(600, 300); c.fill();
      if (k === "gran") { const r = rng(5); c.fillStyle = "#b9b0a6"; c.fillRect(300, 120, 170, 190); c.fillRect(270, 300, 230, 30); for (let i = 0; i < 500; i++) { c.fillStyle = ["#2f2f2f", "#f5efe8", "#d29a86"][i % 3]; c.fillRect(270 + r() * 230, 120 + r() * 210, 3, 3); } } }
    else if (k === "base" || k === "basev") { c.fillStyle = "#4b5563"; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 50) for (let x = (y / 50) % 2 ? -50 : 0; x < W; x += 100) { c.strokeStyle = "#374151"; c.lineWidth = 3; c.strokeRect(x, y, 100, 50); }
      c.fillStyle = "#57534e"; c.fillRect(0, 330, W, 70); c.strokeStyle = "#9ca3af"; c.lineWidth = 12; c.beginPath(); c.moveTo(0, 60); c.lineTo(W, 60); c.stroke(); c.fillStyle = k === "basev" ? "#fef9c3" : "#fde68a"; c.beginPath(); c.arc(384, 120, 22, 0, 7); c.fill();
      if (k === "basev") { c.fillStyle = "#cbd5e1"; c.fillRect(600, 100, 120, 90); c.strokeStyle = "#1f2937"; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(605, 110 + i * 22); c.lineTo(715, 110 + i * 22); c.stroke(); } } else { c.fillStyle = "rgba(167,139,250,.35)"; for (let i = 0; i < 30; i++) { c.beginPath(); c.arc(80 + i * 23, 260 - (i % 5) * 30, 10, 0, 7); c.fill(); } c.fillStyle = "#ede9fe"; c.font = "800 34px Manrope, sans-serif"; c.fillText("Rn-222", 60, 220); } }
    else if (k === "kcl") { c.fillStyle = "#e7e5e4"; c.fillRect(0, 0, W, H); c.fillStyle = "#a8a29e"; c.fillRect(0, 320, W, 80); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { c.fillStyle = "#f8fafc"; c.fillRect(40 + i * 115, 150 + j * 58 - (j ? 0 : 0), 105, 52); c.fillStyle = "#be185d"; c.font = "700 20px Manrope, sans-serif"; c.fillText("KCl", 70 + i * 115, 182 + j * 58); } }
    else if (k === "air") { c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H); for (let i = 0; i < 5; i++) { const x = 70 + i * 140; const g = c.createLinearGradient(0, 90, 0, 250); g.addColorStop(0, "#38bdf8"); g.addColorStop(1, "#f0f9ff"); c.fillStyle = g; c.beginPath(); c.ellipse(x + 45, 170, 42, 70, 0, 0, 7); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.ellipse(x + 40, 200, 30, 10, 0, 0, 7); c.fill(); } c.fillStyle = "#94a3b8"; c.fillRect(0, 300, W, 100); }
    else { c.fillStyle = "#f1f5f9"; c.fillRect(0, 0, W, H); c.fillStyle = "#bae6fd"; c.fillRect(470, 60, 220, 180); c.strokeStyle = "#64748b"; c.lineWidth = 8; c.strokeRect(470, 60, 220, 180); c.beginPath(); c.moveTo(580, 60); c.lineTo(580, 240); c.stroke(); c.fillStyle = "#cbd5e1"; c.fillRect(40, 250, 360, 30); c.fillStyle = "#7c3aed"; c.fillRect(0, 20, W, 10); }
    c.fillStyle = "rgba(15,23,42,.75)"; c.fillRect(0, H - 52, W, 52); c.fillStyle = "#fff"; c.font = "800 28px Manrope, sans-serif"; c.textAlign = "left"; c.fillText(LOC[k].n, 20, H - 17); btex.needsUpdate = true;
    gran.visible = k === "gran"; bag.visible = k === "kcl"; lblL.set(LOC[k].s);
  }
  let run = false, N = 0, t = 0, last = null, data = [], scrT = 1, fl = 0;
  const L0 = () => LOC[X.p.loc], acc = 20, cpm = () => L0().D * K + 3;
  function bars() { const by = {}; for (const q of data) (by[q.loc] ||= []).push(q.D); X.bars(Object.entries(by).map(([k, v]) => [LOC[k].s, +mean(v).toFixed(3), LOC[k].c]));
    const same = data.filter((q) => q.loc === X.p.loc); if (same.length >= 3) { const Ns = same.map((q) => q.N), m = mean(Ns), s = stdev(Ns);
      X.result(`${L0().s}: ${same.length} давталтын N̄ = ${m.toFixed(0)}, стандарт хазайлт s = ${s.toFixed(1)}, √N̄ = ${Math.sqrt(m).toFixed(1)} — ${Math.abs(s / Math.sqrt(m) - 1) < 0.5 ? "тоолол <b>Пуассоны тархалттай</b> тохирч байна (s ≈ √N)." : "санамсаргүй хэлбэлзэл их — илүү урт хугацаагаар тоолно уу."} Тунгийн чадал ${mean(same.map((q) => q.D)).toFixed(3)} мкЗв/ц → жилд ≈ ${(mean(same.map((q) => q.D)) * 8.76).toFixed(2)} мЗв.`); X.step(5); } }
  return {
    title: "Байгалийн дэвсгэр цацраг, радон (мкЗв/ц)",
    goal: "Гар дозиметрээр өөр өөр байршилд дэвсгэр цацрагийг хэмжиж тунгийн чадлыг (мкЗв/ц) тооцох; подвалын радон, боржин, калийн бордоо, сансрын цацрагийн нөлөөг харьцуулах, тооллын Пуассоны статистикийг шалгах.",
    kit: ["Гар дозиметр (Гейгерийн хоолой SBM-20 төрлийн)", "Секундомер (хурдасгасан ×20)", "Хэмжилтийн тэмдэглэл"],
    theory: "<p>Байгалийн цацраг: сансрын цацраг (далайн түвшинд ≈ 0.03 мкЗв/ц, 10 км-т ≈ 2–5), хөрс, чулуулгийн ⁴⁰K, ²³⁸U, ²³²Th (боржинд их), агаар дахь <b>радон ²²²Rn</b> ба түүний задралын бүтээгдэхүүн (подвалд хуримтлагдана — агааржуулалт бууруулна).</p><p>Тооллын хурдыг тунгийн чадалд шилжүүлэх: <b>Ḣ = R/K</b>, энд K ≈ 150 имп/мин нь 1 мкЗв/ц (хоолойн калибровк). Жилийн тун ≈ Ḣ·8760 ц. Дэлхийн дундаж байгалийн тун ≈ 2.4 мЗв/жил (тал нь радон).</p><p>Тоолол Пуассоны: σ = √N, харьцангуй алдаа 1/√N — урт хугацаагаар тоолох тусам нарийвчлал өснө.</p>",
    safety: "Подвалд удаан байх, тамхи татах нь радоны эрсдэлийг нэмэгдүүлнэ — байрыг тогтмол агааржуулна. Хүн амын хиймэл цацрагийн тунгийн хязгаар 1 мЗв/жил.",
    steps: ["Байршлыг сонгоно", "Тоолох хугацааг сонгоод «Хэмжих»", "Имп/мин ба мкЗв/ц-ийг тэмдэглэж «Бүртгэх»", "Нэг байршилд 3–5 удаа давтаж Пуассоны тархалтыг шалгана", "Бусад байршилд хэмжиж графикт харьцуулна", "Жилийн тунг тооцож, дэлхийн дундажтай харьцуулна"],
    params: [{ k: "loc", n: "Байршил", opts: opts(LOC), v: "lab" }, { k: "tc", n: "Тоолох хугацаа", opts: [["60", "1 мин"], ["120", "2 мин"], ["300", "5 мин"]], v: "60" }],
    actions: [{ k: "cnt", n: "Хэмжих", pri: true, icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Байршил", y: "Ḣ, мкЗв/ц", type: "line" },
    cols: ["Байршил", "t, с", "N", "имп/мин", "мкЗв/ц"],
    view: { pos: [0.4, 4.2, 10], target: [-0.4, 1.6, -0.6] },
    reset() { run = false; N = t = 0; last = null; data = []; drawBoard(X.p.loc); X.bars([]); X.result(null); },
    onParam(k) { if (k === "loc") { drawBoard(X.p.loc); run = false; N = t = 0; last = null; X.result(null); X.step(0); } },
    onAction(k) {
      if (k === "cnt") { run = !run; if (run) { N = 0; t = 0; last = null; X.step(1); } }
      else if (k === "rec") { if (!last) return X.note("Хэмжилт дуусахыг хүлээнэ үү", true); X.row(last.row); data.push(last.d); last = null; bars(); X.step(2); X.step(4); if (data.filter((q) => q.loc === X.p.loc).length >= 3) X.step(3); }
    },
    tick(dt) {
      const tc = +X.p.tc;
      if (run) { const dr = Math.min(dt * acc, tc - t), n = poisson(cpm() / 60 * dr); N += n; t += dr; if (n) fl = 0.05;
        if (t >= tc - 1e-9) { run = false; const c = N / tc * 60, D = (c - 3) / K, err = Math.sqrt(N) / tc * 60 / K; last = { row: [L0().s, tc, N, +c.toFixed(1), +D.toFixed(3)], d: { loc: X.p.loc, N, D } };
          X.result(`N = ${N} имп / ${tc} с → <b>${c.toFixed(1)} имп/мин</b> → Ḣ = (R − R<sub>хоолой</sub>)/K = <b>${D.toFixed(3)} ± ${err.toFixed(3)} мкЗв/ц</b> (жилд ≈ ${(D * 8.76).toFixed(2)} мЗв).`); X.sync(); } }
      fl -= dt; led.material = X.mat(fl > 0 ? "#ef4444" : "#7f1d1d", fl > 0 ? { e: "#ff2d2d", ei: 2 } : {});
      scrT += dt; if (scrT > 0.1) { scrT = 0; const c = t ? N / t * 60 : 0; dev.scr.set([run ? `${c.toFixed(0)} имп/мин` : last ? `${last.d.D.toFixed(2)} мкЗв/ц` : "0.00 мкЗв/ц", `${t.toFixed(0)}/${tc} с  N ${N}`]); }
    },
    read: () => [["Байршил", L0().s], ["N", N], ["t", t.toFixed(0), "с"], ["Хурд", t ? (N / t * 60).toFixed(1) : "—", "имп/мин"], ["Ḣ", last ? last.d.D.toFixed(3) : "—", "мкЗв/ц"]],
    busy: () => run,
    snap: () => ({ N, t: +t.toFixed(2), r: run, data }),
    load(s) { if (!s) return; N = s.N; t = s.t; run = s.r; data = s.data || data; bars(); },
  };
}

/* ---------- geig.date — радиометрийн нас (C-14, K-Ar, U-Pb) ---------- */
function gDate(X) {
  const T = X.T, T14 = 5730, l14 = Math.LN2 / T14, lK = 5.543e-10, lKe = 0.581e-10, lU = 1.55125e-10;
  const SMP = { wood: { n: "C-14: өнөөгийн мод (стандарт)", m: "c14", age: 0, s: "Өнөөгийн мод" }, hun: { n: "C-14: Хүннүгийн булшны дүнз", m: "c14", age: 2050, s: "Хүннүгийн дүнз" }, khir: { n: "C-14: Хиргисүүрийн морины яс", m: "c14", age: 3000, s: "Хиргисүүрийн яс" },
    neo: { n: "C-14: Неолитын голомтын нүүрс", m: "c14", age: 6800, s: "Неолитын нүүрс" }, mam: { n: "C-14: Мамонтын соёо", m: "c14", age: 28000, s: "Мамонтын соёо" },
    bas: { n: "K-Ar: Хангайн залуу базальт", m: "kar", age: 1.4e6, s: "Хангайн базальт" }, tuf: { n: "K-Ar: Цэрдийн галавын туф", m: "kar", age: 95e6, s: "Цэрдийн туф" },
    zr: { n: "U-Pb: Боржингийн циркон (Алтай)", m: "upb", age: 305e6, s: "Боржингийн циркон" }, gn: { n: "U-Pb: Эртний гнейсийн циркон", m: "upb", age: 2.6e9, s: "Гнейсийн циркон" } };
  const R0 = 13.56 * 4 * 0.85, Bt = 3.0; // имп/мин: 4 г нүүрстөрөгч, ашигт үйлийн коэф. 0.85; дэвсгэр (эсрэг давхцлын хамгаалалттай)
  const castle = new T.Group(); X.add(castle, -2.4, 0, -0.2);
  for (const [w, h, d, x, y, z] of [[2.2, 0.35, 1.8, 0, 0, 0], [2.2, 0.35, 1.8, 0, 1.75, 0], [0.35, 1.4, 1.8, -0.93, 0.35, 0], [0.35, 1.4, 1.8, 0.93, 0.35, 0], [1.5, 1.4, 0.35, 0, 0.35, -0.73]]) { const b = X.box(w, h, d, "#52525b", { m: 0.35, r: 0.65 }); b.position.set(x, y, z); castle.add(b); }
  const inner = X.cyl(0.25, 0.25, 0.8, "#c7ccd4", { m: 0.85 }); inner.position.set(0, 0.9, 0); castle.add(inner); const plan = X.cyl(0.3, 0.3, 0.05, "#9aa4b1", { m: 0.8 }); plan.position.set(0, 0.36, 0.2); castle.add(plan);
  const smpM = X.cyl(0.24, 0.24, 0.04, "#3f2a1a", { r: 0.9 }); smpM.position.set(0, 0.41, 0.2); castle.add(smpM); X.tag(castle, "Бага дэвсгэртэй тоолуур — хар тугалган хамгаалалт, эсрэг давхцлын хоолой");
  const sca = scaler(X, 0.6, 1.2, -0.15, "Тоолуур"); const tk = ticks(X, 16, "#facc15");
  const ms = X.device({ w: 2.4, h: 1.6, d: 1.5, color: "#e2e8f0", label: "Масс-спектрометр", labelY: 0.22, screen: { w: 2.0, h: 0.9, y: 1.0, px: 512 } }); X.add(ms.g, 3.6, 0, -1.0, -0.35); X.tag(ms.g, "Масс-спектрометр — изотопын харьцаа (K-Ar, U-Pb)");
  const jars = [["#7c5a3a", -4.8, 1.2], ["#e7e5e4", -4.2, 1.5], ["#1f2937", -3.6, 1.3]].map(([c, x, z]) => { const j = X.add(X.cyl(0.22, 0.22, 0.45, X.glass()), x, 0, z); const f = X.add(X.cyl(0.18, 0.18, 0.25, c, { r: 0.9, flat: true }), x, 0.02, z); X.tag(j, "Дээжийн сав"); return f; }); void jars;
  X.label("Бага дэвсгэртэй тоолуур", [-2.4, 2.5, -0.2]); X.label("Масс-спектрометр", [3.6, 2.0, -1.0]);
  let run = false, bgRun = false, N = 0, t = 0, Nb = null, tb = 0, last = null, data = [], scrT = 1;
  const S0 = () => SMP[X.p.smp], meth = () => S0().m, tc = () => +X.p.tc;
  function chartFor() {
    const m = meth(), pts = [];
    if (m === "c14") { for (let a = 0; a <= 50; a += 1) pts.push([a, +Math.exp(-l14 * a * 1000).toFixed(4)]); X.chartCfg({ x: "Нас, мянган жил", y: "A/A₀ (¹⁴C)", xr: [0, 50], yr: [0, 1] }); }
    else if (m === "kar") { const top = S0().age > 1e7 ? 200 : 5; for (let a = 0; a <= top; a += top / 50) pts.push([+a.toFixed(3), +((lKe / lK) * (Math.exp(lK * a * 1e6) - 1)).toExponential(4)]); X.chartCfg({ x: "Нас, сая жил", y: "⁴⁰Ar*/⁴⁰K", xr: [0, top], yr: null }); }
    else { for (let a = 0; a <= 4.5; a += 0.1) pts.push([+a.toFixed(2), +(Math.exp(lU * a * 1e9) - 1).toFixed(4)]); X.chartCfg({ x: "Нас, тэрбум жил", y: "²⁰⁶Pb*/²³⁸U", xr: [0, 4.5], yr: null }); }
    X.plotSet(0, pts); X.chartCfg({ lines: [] });
  }
  function setup() { const s = S0(); smpM.material = X.mat(s.m === "c14" ? (s.s.includes("яс") || s.s.includes("соёо") ? "#e7e5e4" : "#3f2a1a") : s.m === "kar" ? "#27272a" : "#d97706", { r: 0.9 }); chartFor(); last = null; X.result(null); }
  function measureMS() {
    const s = S0(), rel = 0.006 * Math.sqrt(100 / tc()); let ratio, age, sig, txt;
    if (s.m === "kar") { const r0 = (lKe / lK) * (Math.exp(lK * s.age) - 1); ratio = r0 * (1 + X.noise(rel)); age = Math.log(1 + ratio * lK / lKe) / lK; sig = age * rel;
      txt = `⁴⁰Ar*/⁴⁰K = ${ratio.toExponential(3)} → t = (1/λ)·ln(1 + (λ/λ<sub>e</sub>)·⁴⁰Ar*/⁴⁰K) = <b>${(age / 1e6).toFixed(age > 1e7 ? 1 : 2)} ± ${(sig / 1e6).toFixed(age > 1e7 ? 1 : 2)} сая жил</b> (λ = 5.543·10⁻¹⁰ жил⁻¹, ⁴⁰K-ийн T½ = 1.25 тэрбум жил).`; }
    else { const r0 = Math.exp(lU * s.age) - 1; ratio = r0 * (1 + X.noise(rel)); age = Math.log(1 + ratio) / lU; sig = age * rel / Math.max(0.1, Math.log(1 + r0) / r0 * (1 + r0) * 1);
      txt = `²⁰⁶Pb*/²³⁸U = ${ratio.toFixed(5)} → t = (1/λ₂₃₈)·ln(1 + Pb/U) = <b>${age >= 1e9 ? (age / 1e9).toFixed(3) + " тэрбум" : (age / 1e6).toFixed(1) + " сая"} жил</b> ± ${(sig / 1e6).toFixed(1)} сая (²³⁸U-ийн T½ = 4.47 тэрбум жил). Циркон талсжихдаа Pb авдаггүй тул бүх Pb* нь задралаас үүссэн.`; }
    return { ratio, age, sig, txt };
  }
  function finishC14() {
    const R = N / tc(), net = R - (Nb != null ? Nb / tb : 0), sR = Math.sqrt(N / tc() ** 2 + (Nb != null ? Nb / tb ** 2 : 0)), f = net / R0, s = S0();
    if (net <= 2 * sR) { last = { row: [s.s, "C-14", "< 2σ", "> " + (Math.log(R0 / (2 * sR)) / l14 / 1000).toFixed(0) + " мянга", "—"], txt: `Цэвэр хурд R − B = ${net.toFixed(2)} имп/мин нь алдааны 2σ (${(2 * sR).toFixed(2)})-аас бага — <b>насыг тогтоох боломжгүй</b> (> ${(Math.log(R0 / (2 * sR)) / l14 / 1000).toFixed(0)} мянган жил). Тоолох хугацааг уртасгаж, дэвсгэрийг нарийн хэмжинэ үү.` }; }
    else { const age = Math.log(R0 / net) / l14, sig = sR / net / l14;
      last = { row: [s.s, "C-14", +f.toFixed(4), Math.round(age), Math.round(sig)], txt: `R − B = ${net.toFixed(2)} ± ${sR.toFixed(2)} имп/мин, орчин үеийн стандарт R₀ = ${R0.toFixed(1)} → A/A₀ = ${f.toFixed(3)}; t = (T½/ln2)·ln(A₀/A) = <b>${Math.round(age).toLocaleString("mn")} ± ${Math.round(sig)} жил</b>${Nb == null ? " ⚠️ дэвсгэрийг хасаагүй тул нас залуу гарсан" : ""}. (Радио-нүүрстөрөгчийн насыг модны цагиргаар хуанлийн нас руу калибровлоно.)` };
      X.chartCfg({ lines: [{ y: f, n: "хэмжсэн", c: "#e11d48" }, { x: age / 1000, n: Math.round(age) + " жил", c: "#e11d48" }] }); }
    X.result(last.txt); X.step(3); X.sync();
  }
  return {
    title: "Радиометрийн нас: ¹⁴C, K-Ar, U-Pb",
    goal: "Дээжийн ¹⁴C-ийн үлдэгдэл идэвхийг бага дэвсгэртэй тоолуураар (эсвэл эртний чулуулгийн изотопын харьцааг масс-спектрометрээр) хэмжиж, задралын хуулиар насыг тооцох, хэмжилтийн статистик алдааг үнэлэх.",
    kit: ["Бага дэвсгэртэй пропорционал/ГМ тоолуур (хар тугалган хамгаалалт, эсрэг давхцал)", "Нүүрстөрөгчийн дээж (4 г C, бензол/графит)", "Орчин үеийн стандарт (оксалийн хүчил)", "Масс-спектрометр (Ar, Pb/U изотоп)", "Цирконы талст, базальт, туфын дээж"],
    theory: "<p>Амьд биет агаараас ¹⁴C-г тогтмол шингээж A₀ ≈ 13.6 задрал/мин·г C идэвхтэй; үхсэний дараа задарна: <b>A = A₀e<sup>−λt</sup></b>, T½ = 5730 жил → <b>t = (T½/ln2)·ln(A₀/A)</b>. Хэрэглэх хязгаар ≈ 50 мянган жил.</p><p><b>K-Ar</b>: ⁴⁰K (T½ = 1.25 тэрбум жил) → ⁴⁰Ar (10.7%); t = (1/λ)ln(1 + (λ/λ<sub>e</sub>)·⁴⁰Ar*/⁴⁰K). Галт уулын чулуулаг хайлахдаа Ar-аа алддаг тул «цаг» тэглэгдэнэ.</p><p><b>U-Pb</b>: ²³⁸U → ²⁰⁶Pb (T½ = 4.47 тэрбум жил); t = (1/λ)ln(1 + ²⁰⁶Pb*/²³⁸U) — циркон хамгийн найдвартай «цаг».</p><p>Тооллын алдаа σ<sub>R</sub> = √(N<sub>s</sub>/t<sub>s</sub>² + N<sub>b</sub>/t<sub>b</sub>²), σ<sub>t</sub> = σ<sub>R</sub>/(λR).</p>",
    safety: "Дээжийг цэвэр бээлийтэй барина — орчин үеийн нүүрстөрөгчөөр бохирдуулбал нас залуу гарна. Хар тугалган блокийг болгоомжтой зөөнө.",
    steps: ["Дээжийг сонгоно (арга нь дээжээс хамаарна)", "C-14: «Дэвсгэр» — хоосон планшетыг тоолж B-г хэмжинэ", "«Хэмжих» — дээжийг тоолох (эсвэл изотопын харьцааг хэмжих)", "Насыг томьёогоор тооцож, алдааг үнэлнэ", "«Бүртгэх» — графикаас насыг шалгана", "Өөр дээжээр давтаж аргуудын хэрэглэх мужийг харьцуулна"],
    params: [{ k: "smp", n: "Дээж (арга)", opts: opts(SMP), v: "hun" }, { k: "tc", n: "Тоолох / хэмжих хугацаа", opts: [["100", "100 мин"], ["500", "500 мин"], ["1000", "1000 мин"], ["3000", "3000 мин"]], v: "500" }],
    actions: [{ k: "cnt", n: "Хэмжих", pri: true, icon: "timer" }, { k: "bg", n: "Дэвсгэр", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Нас, мянган жил", y: "A/A₀ (¹⁴C)", type: "line", series: [{ n: "Задралын/хуримтлалын муруй", c: "#2563eb" }] },
    cols: ["Дээж", "Арга", "Хэмжсэн харьцаа", "Нас, жил", "± жил"],
    view: { pos: [0.4, 4.8, 11], target: [-0.4, 1.2, -0.4] },
    reset() { run = bgRun = false; N = t = 0; Nb = null; tb = 0; data = []; setup(); X.step(0); },
    onParam(k) { if (run || bgRun) { run = bgRun = false; N = t = 0; } if (k === "smp") setup(); },
    onAction(k) {
      if (k === "cnt") { if (run || bgRun) return; last = null; if (meth() === "c14") { run = true; N = 0; t = 0; X.step(2); } else { const r = measureMS(); last = { row: [S0().s, meth() === "kar" ? "K-Ar" : "U-Pb", +r.ratio.toPrecision(4), Math.round(r.age), Math.round(r.sig)], txt: r.txt };
          const ax = meth() === "kar" ? r.age / 1e6 : r.age / 1e9; X.chartCfg({ lines: [{ y: r.ratio, n: "хэмжсэн", c: "#e11d48" }, { x: ax, n: "t", c: "#e11d48" }] }); X.result(r.txt); X.step(2); X.step(3); X.sync(); } }
      else if (k === "bg") { if (meth() !== "c14") return X.note("Дэвсгэр зөвхөн ¹⁴C тоололд хэрэгтэй", true); if (run) return; bgRun = true; N = 0; t = 0; X.step(1); }
      else if (k === "rec") { if (!last) return X.note("Эхлээд хэмжилт хийнэ үү", true); X.row(last.row); data.push(last.row); last = null; X.step(4); if (data.length >= 3) X.step(5); }
    },
    tick(dt) {
      if (run || bgRun) { const dur = tc(), acc = dur / 5, dr = Math.min(dt * acc, dur - t), rate = bgRun ? Bt : R0 * Math.exp(-l14 * S0().age) + Bt, n = poisson(rate * dr); N += n; t += dr;
        if (n) { sca.flash(); tk.emit(new T.Vector3(-2.4, 0.45, 0.0), new T.Vector3(-2.4, 0.9, -0.2), 0.2); }
        if (t >= dur - 1e-9) { if (bgRun) { bgRun = false; Nb = N; tb = dur; X.note(`Дэвсгэр B = ${(N / dur).toFixed(2)} имп/мин`); } else { run = false; finishC14(); } } }
      sca.upd(dt); tk.upd(dt);
      scrT += dt; if (scrT > 0.12) { scrT = 0; sca.scr.set([`N  ${N}`, `t ${t.toFixed(0)}/${tc()} мин`, bgRun ? "ДЭВСГЭР" : run ? "▶ тоолж байна" : `R ${(t ? N / t : 0).toFixed(2)} имп/мин`]);
        const m = meth(); ms.scr.set((c, W, H) => { c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.fillStyle = "#94a3b8"; c.font = "700 22px Manrope, sans-serif"; c.fillText(m === "c14" ? "Сул зогсолт" : m === "kar" ? "Ar изотоп: 36 · 38 · 40" : "Pb/U: 204 · 206 · 207 · 238", 16, 30);
          if (m !== "c14") { const pk = m === "kar" ? [[0.2, 0.15], [0.45, 0.3], [0.75, 0.9]] : [[0.15, 0.08], [0.38, 0.7], [0.55, 0.3], [0.85, 0.95]]; c.strokeStyle = "#38bdf8"; c.lineWidth = 3; c.beginPath(); c.moveTo(10, H - 20);
            for (let x = 10; x < W - 10; x += 2) { const u = x / W; let y = 0; for (const [p, h] of pk) y += h * Math.exp(-(((u - p) / 0.018) ** 2)); c.lineTo(x, H - 20 - y * (H - 70) * (0.97 + 0.03 * Math.random())); } c.stroke(); } }); }
    },
    read: () => { const m = meth(); return [["Арга", m === "c14" ? "¹⁴C тоолол" : m === "kar" ? "K-Ar (масс-спектр)" : "U-Pb (масс-спектр)"], ["N", m === "c14" ? N : "—"], ["Хурд", m === "c14" && t ? (N / t).toFixed(2) : "—", m === "c14" ? "имп/мин" : ""], ["Дэвсгэр B", Nb != null ? (Nb / tb).toFixed(2) : "—", "имп/мин"], ["Нас", last && typeof last.row[3] === "number" ? last.row[3].toLocaleString("mn") : "—", "жил"]]; },
    busy: () => run || bgRun,
    snap: () => ({ N, t: +t.toFixed(2), r: run, b: bgRun, Nb, tb }),
    load(s) { if (!s) return; N = s.N; t = s.t; run = s.r; bgRun = s.b; Nb = s.Nb; tb = s.tb; },
  };
}
const GEIG = { dist: gDist, decay: gDecay, shield: gShield, bg: gBg, date: gDate };
L.sim("geig", (X, mode) => (GEIG[mode] || gDist)(X));

/* ======================= turb — урсгал, турбин, аэродинамик, шүүрэлт ======================= */
const G0 = 9.81;
// Урсгалын тоосонцор (утаа, будаг): upd(fn) — fn(p) цэг бүрийн x, y, z, s-г тавина
function flowDots(X, n, color, size = 0.03, op = 0.85) {
  const T = X.T, im = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), new T.MeshBasicMaterial({ color: X.col(color), transparent: op < 1, opacity: op, toneMapped: false }), n), m4 = new T.Matrix4();
  im.frustumCulled = false; X.g.add(im); const P = Array.from({ length: n }, (_, i) => ({ i, x: 0, y: 0, z: 0, s: 1, u: Math.random(), k: Math.random() }));
  return { P, im, upd(fn) { for (const p of P) { fn(p); const s = size * p.s; m4.makeScale(s, s, s); m4.setPosition(p.x, p.y, p.z); im.setMatrixAt(p.i, m4); } im.instanceMatrix.needsUpdate = true; } };
}
// Салхин хоолой: шилэн ажлын хэсэг, оролтын конфузор, сорох сэнс
function windTunnel(X) {
  const T = X.T, g = new T.Group(); X.g.add(g);
  const put = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  for (const x of [-3.2, 2.6]) put(X.box(0.3, 1.0, 2.2, "#475569", { m: 0.4 }), x, 0, 0);
  put(X.box(6.4, 0.1, 2.3, "#64748b", { m: 0.5 }), -0.3, 1.0, 0);
  const gl = put(X.box(5.0, 2.4, 2.2, X.glass()), 0, 1.1, 0); gl.renderOrder = 5; X.tag(gl, "Салхин хоолойн ажлын хэсэг (шилэн)");
  for (const z of [-1.1, 1.1]) for (const y of [1.1, 3.5]) put(X.box(5.0, 0.06, 0.06, "#1f2937"), 0, y, z);
  const inl = put(X.cyl(1.25, 1.75, 1.0, "#e2e8f0", { r: 0.5, open: true, side: 2, seg: 4 }), -2.5, 2.3, 0); inl.rotation.z = -Math.PI / 2; inl.rotation.x = Math.PI / 4; X.tag(inl, "Оролтын конфузор, зөгийн сархинаг");
  const fanH = put(X.cyl(1.3, 1.3, 1.1, "#334155", { m: 0.4, open: true, side: 2, seg: 28 }), 2.5, 2.3, 0); fanH.rotation.z = -Math.PI / 2; X.tag(fanH, "Сорох сэнс");
  const fan = new T.Group(); put(fan, 3.1, 2.3, 0);
  for (let i = 0; i < 5; i++) { const h = new T.Group(); h.rotation.x = i * 1.2566; const bb = X.box(0.04, 1.15, 0.38, "#94a3b8", { m: 0.6 }); bb.rotation.y = 0.5; h.add(bb); fan.add(h); }
  const hub = X.cyl(0.2, 0.2, 0.3, "#1f2937"); hub.rotation.z = Math.PI / 2; fan.add(hub);
  return { g, fan, y0: 2.3 };
}

/* ---------- turb.pipe — хоолойн урсгал, Вентури ---------- */
function uPipe(X) {
  const T = X.T, nu = 1.0e-6, Lp = 1.0, D1 = 0.025, d2 = 0.0125, CdV = 0.97;
  const yP = 2.2, xa = -4.6, xb = 3.4;
  const tank = X.add(X.rbox(3.0, 1.2, 2.0, 0.08, "#cbd5e1", { r: 0.5 }), -3.2, 0, -0.3); X.tag(tank, "Гидравлик вандан — нөөцийн сав");
  X.add(X.box(2.8, 0.02, 1.8, "#38bdf8", { op: 0.6 }), -3.2, 1.21, -0.3);
  const pump = X.add(X.rbox(1.1, 0.8, 0.8, 0.08, "#1d4ed8", { r: 0.4 }), -5.4, 0, 0.9); X.tag(pump, "Төвөөс зугтаах насос — дарж асаах/унтраах", () => toggle());
  const mot = X.add(X.cyl(0.3, 0.3, 0.7, "#334155", { m: 0.5 }), -4.85, 0.4, 0.9); mot.rotation.z = Math.PI / 2;
  X.add(X.tube([[-5.4, 0.8, 0.9], [-5.4, 1.6, 0.6], [-5.2, yP, 0], [xa, yP, 0]], 0.09, "#64748b", { m: 0.5 }), 0, 0, 0);
  const pipe = X.add(X.cyl(0.13, 0.13, 3.6, X.glass(), { seg: 20 }), xa, yP, 0); pipe.rotation.z = -Math.PI / 2; pipe.renderOrder = 4; X.tag(pipe, "Туршилтын хоолой L = 1.0 м (тунгалаг)");
  const wat = X.add(X.cyl(0.11, 0.11, 3.6, "#7dd3fc", { op: 0.35, seg: 16 }), xa, yP, 0); wat.rotation.z = -Math.PI / 2;
  const vx = 0.4, ven = X.add(X.lathe([[0.16, 0], [0.16, 0.3], [0.08, 0.7], [0.08, 0.95], [0.16, 2.0], [0.16, 2.3]], X.glass(), { seg: 24 }), vx - 1.4, yP, 0); ven.rotation.z = -Math.PI / 2; ven.renderOrder = 4; X.tag(ven, "Вентурийн хоолой (25 → 12.5 мм)");
  X.add(X.tube([[vx + 0.9, yP, 0], [xb - 0.6, yP, 0], [xb, yP - 0.3, 0], [xb, 1.3, -0.3], [-1.9, 1.3, -0.3]], 0.09, "#64748b", { m: 0.5 }), 0, 0, 0);
  const valve = X.add(new T.Mesh(new T.TorusGeometry(0.28, 0.045, 8, 24), X.mat("#dc2626", { m: 0.3 })), xb - 0.9, yP + 0.45, 0); valve.rotation.x = Math.PI / 2; X.add(X.cyl(0.04, 0.04, 0.4, "#9aa4b1", { m: 0.8 }), xb - 0.9, yP + 0.05, 0); X.tag(valve, "Тохируулах хавхлага");
  const bd = X.add(X.box(4.6, 3.4, 0.08, "#f8fafc", { r: 0.8 }), -0.8, 2.9, -1.2); X.tag(bd, "Пьезометрийн самбар (мм усны багана)");
  const taps = [xa + 0.6, xa + 3.0, vx - 1.25, vx - 0.6, vx + 0.7], cols = taps.map((x, i) => { const mxx = -2.6 + i * 0.9; X.add(X.cyl(0.05, 0.05, 3.0, X.glass(), { seg: 10 }), mxx, 3.1, -1.1).renderOrder = 4; const w = X.add(X.box(0.07, 1, 0.07, "#2563eb"), mxx, 3.1, -1.1); X.add(X.tube([[x, yP + 0.12, 0], [x, 2.8, -0.6], [mxx, 3.1, -1.1]], 0.02, "#94a3b8"), 0, 0, 0); X.add(X.text(["h₁", "h₂", "A", "B", "C"][i], { w: 0.3, size: 50, color: "#334155" }), mxx, 6.05, -1.15); return w; });
  const rot = X.add(X.cyl(0.14, 0.1, 1.6, X.glass(), { seg: 14 }), xb, 2.4, 1.0); rot.renderOrder = 4; const flt = X.add(X.cyl(0.07, 0.03, 0.12, "#dc2626"), xb, 2.45, 1.0); X.tag(rot, "Ротаметр (зарцуулалт)");
  const dev = X.device({ w: 2.2, h: 1.3, d: 1.0, label: "Δp мэдрэгч", labelY: 0.22, screen: { w: 1.85, h: 0.72, y: 0.82, px: 400 } }); X.add(dev.g, 1.4, 0, 1.6, -0.2); X.tag(dev.g, "Даралтын зөрүү, зарцуулалтын дэлгэц");
  const dye = flowDots(X, 70, "#e11d48", 0.035); X.label("Будгийн урсгал (Рейнольдс)", [-2.8, yP + 0.5, 0.2]); X.label("Вентури", [vx - 0.3, yP - 0.5, 0.2]); const lblR = X.label("", [-0.8, 6.6, -1.1], { cls: "big" });
  let on = false, q = 0, scrT = 1, data = [], ph = 0;
  const Dm = () => +X.p.D / 1000, eps = () => X.p.rough === "r" ? 0.0003 : 1.5e-6;
  const fTh = (Re, e, D) => { if (Re < 1) return 0; const lam = 64 / Re, tur = 0.25 / Math.log10(e / (3.7 * D) + 5.74 / Re ** 0.9) ** 2; return Re < 2300 ? lam : Re > 4000 ? tur : lerp(lam, tur, (Re - 2300) / 1700); };
  const st = () => { const Q = q / 60000, D = Dm(), v = Q / (Math.PI * D * D / 4), Re = v * D / nu, f = fTh(Re, eps(), D), hf = f * Lp / D * v * v / (2 * G0), A2 = Math.PI * d2 * d2 / 4, hv = (Q / (CdV * A2)) ** 2 * (1 - (d2 / D1) ** 4) / (2 * G0); return { Q, v, Re, f, hf, hv }; };
  function toggle() { on = !on; X.act("pump", { n: on ? "Насос зогсоох" : "Насос асаах", on }); if (on) X.step(1); }
  function curve() { const pts = []; for (let x = 2.6; x <= 5.4; x += 0.05) pts.push([+x.toFixed(2), +fTh(10 ** x, eps(), Dm()).toFixed(4)]); X.plotSet(1, pts); X.plotSet(0, data.filter((r) => r.D === X.p.D && r.rough === X.p.rough).map((r) => [r.lg, r.f])); }
  return {
    title: "Хоолойн урсгал: даралтын алдагдал, Рейнольдсын тоо, Вентури",
    goal: "Зарцуулалтыг өөрчилж шулуун хоолойн даралтын алдагдлыг хэмжих, Дарси–Вейсбахын үрэлтийн коэффициент f ба Рейнольдсын тоог тооцож ламинар/турбулент горимыг тодорхойлох; Вентурийн хоолойн зарцуулалтын коэффициентийг олох.",
    kit: ["Гидравлик вандан (насос, нөөцийн сав)", "Тунгалаг туршилтын хоолой Ø10/16/25 мм, L = 1 м", "Пьезометрийн самбар, Δp мэдрэгч", "Вентурийн хоолой 25/12.5 мм", "Ротаметр, тохируулах хавхлага, будаг шахагч"],
    theory: "<p><b>Рейнольдсын тоо</b> Re = vD/ν. Re &lt; 2300 — ламинар (будгийн шугам шулуун), Re &gt; 4000 — турбулент (будаг холилдоно).</p><p><b>Дарси–Вейсбах</b>: h<sub>f</sub> = f·(L/D)·v²/(2g). Ламинарт f = 64/Re; турбулентэд гөлгөр хоолойд Блазиус f ≈ 0.316/Re<sup>0.25</sup>, барзгар хоолойд f = 0.25/[lg(ε/3.7D + 5.74/Re<sup>0.9</sup>)]².</p><p><b>Вентури</b> (Бернулли + тасралтгүйн тэгшитгэл): Q = C<sub>d</sub>A₂√(2gΔh/(1 − (d/D)⁴)).</p>",
    safety: "Усны ойролцоо цахилгаан залгуурыг хуурай байлгана. Насосыг хуурай ажиллуулахгүй, хавхлагыг аажим нээнэ.",
    steps: ["Хоолойн диаметр, барзгаржилтыг сонгоно", "Насосыг асааж, хавхлагаар зарцуулалт Q-г тохируулна", "Будгийн урсгалаар горимыг (ламинар/турбулент) ажиглана", "Пьезометрийн h₁ − h₂ ба Вентурийн A − B зөрүүг уншина", "«Бүртгэх» — f ба Re-г тооцно", "Q-г 6–8 утгаар өөрчилж f–Re (Мүүдийн) графикийг байгуулна"],
    params: [{ k: "Q", n: "Зарцуулалт Q", u: "л/мин", min: 0.2, max: 30, step: 0.2, v: 4 }, { k: "D", n: "Хоолойн диаметр", opts: [["16", "16 мм"], ["10", "10 мм"], ["25", "25 мм"]], v: "16" }, { k: "rough", n: "Хоолойн хана", opts: [["s", "Гөлгөр (ε ≈ 0.0015 мм)"], ["r", "Барзгар (ε = 0.3 мм)"]], v: "s" }],
    actions: [{ k: "pump", n: "Насос асаах", pri: true, icon: "bolt" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "lg Re", y: "f", type: "scatter", series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "Онол", c: "#93c5fd" }] },
    cols: ["Q, л/мин", "v, м/с", "Re", "h_f, мм", "f", "Δh_V, мм"],
    view: { pos: [0.6, 5.2, 12.5], target: [-0.6, 2.6, 0] },
    reset() { on = false; q = 0; data = []; X.plotClear(); curve(); X.result(null); X.step(0); },
    onParam(k) { if (k !== "Q") curve(); },
    onAction(k) {
      if (k === "pump") toggle();
      else if (k === "rec") { if (q < 0.05) return X.note("Эхлээд насосыг асаана уу", true); const s = st(), hf = s.hf * (1 + X.noise(0.02)) + X.noise(0.0003), hv = s.hv * (1 + X.noise(0.015)), f = Math.max(0, hf) * Dm() / Lp * 2 * G0 / (s.v * s.v);
        X.row([+q.toFixed(1), +s.v.toFixed(3), Math.round(s.Re), +(hf * 1000).toFixed(1), +f.toFixed(4), +(hv * 1000).toFixed(0)]); data.push({ D: X.p.D, rough: X.p.rough, lg: +Math.log10(s.Re).toFixed(3), f: +f.toFixed(4), Q: s.Q, hv, Re: s.Re }); curve(); X.step(3); X.step(4);
        const dd = data.filter((r) => r.hv > 0.002); if (dd.length >= 4) { const fv = X.linfit(dd.map((r) => [Math.sqrt(2 * G0 * r.hv / (1 - (d2 / D1) ** 4)) * Math.PI * d2 * d2 / 4, r.Q])), lamN = data.filter((r) => r.Re < 2300).length;
          if (fv) { X.result(`Вентури: Q – A₂√(2gΔh/(1 − β⁴)) шулууны налалт C<sub>d</sub> = <b>${fv.a.toFixed(3)}</b> (лавлах 0.97–0.98). ${data.length} хэмжилтээс ${lamN} нь ламинар (Re &lt; 2300, f ≈ 64/Re), бусад нь шилжилтийн/турбулент горимд — f нь Мүүдийн муруйг дагаж байна.`); X.step(5); } } }
    },
    tick(dt) {
      q += ((on ? X.p.Q : 0) - q) * (1 - Math.exp(-dt * 2.5)); const s = st(); ph += dt;
      const lv = [1.4 + s.hf * 0.5, 1.4 - s.hf * 0.5, 1.5, 1.5 - s.hv * 1.1, 1.5 - s.hv * 0.12].map((h) => clamp(q > 0.02 ? h : 1.2, 0.05, 2.9));
      cols.forEach((w, i) => { w.scale.y += (lv[i] - w.scale.y) * 0.15; }); flt.position.y = 2.45 + clamp(q / 30, 0, 1) * 1.35; valve.rotation.z = X.p.Q * 0.3; if (on) mot.rotation.x += dt * 30;
      const turb = sstep(2000, 4200, s.Re), sp = clamp(s.v * 1.2, 0, 6);
      dye.upd((p) => { p.u = (p.u + dt * sp * (0.22 + 0.04 * p.k)) % 1; const j = turb * p.u * 0.09; p.x = xa + 0.1 + p.u * 3.4; p.y = yP + Math.sin(p.k * 40 + ph * 9 + p.u * 30) * j + (turb > 0.02 && turb < 0.9 ? Math.sin(p.u * 14 - ph * 6) * 0.03 : 0); p.z = Math.cos(p.k * 70 + ph * 7) * j; p.s = q > 0.05 ? 1 + turb * p.u : 0; });
      scrT += dt; if (scrT > 0.1) { scrT = 0; dev.scr.set([`Q ${q.toFixed(1)} л/мин`, `Δp ${(s.hf * 9.81).toFixed(2)} кПа`, `Re ${Math.round(s.Re)}`]); lblR.set(q < 0.05 ? "Насос унтраалттай" : `Re = ${Math.round(s.Re)} — ${s.Re < 2300 ? "ламинар" : s.Re < 4000 ? "шилжилтийн" : "турбулент"}`); }
    },
    read: () => { const s = st(); return [["Q", q.toFixed(1), "л/мин"], ["v", s.v.toFixed(3), "м/с"], ["Re", Math.round(s.Re)], ["h₁ − h₂", (s.hf * 1000).toFixed(1), "мм"], ["Горим", q < 0.05 ? "—" : s.Re < 2300 ? "ламинар" : s.Re < 4000 ? "шилжилтийн" : "турбулент"]]; },
    busy: () => false,
    snap: () => ({ on, data }),
    load(s) { if (!s) return; if (!!s.on !== on) toggle(); data = s.data || data; curve(); },
  };
}

/* ---------- turb.wind — салхин турбин ---------- */
function uWind(X) {
  const T = X.T, rho = 1.2, Rr = 0.2, A = Math.PI * Rr * Rr, kg = 0.12, Ri = 2, J = 0.004;
  const W = windTunnel(X), y0 = W.y0;
  X.add(X.cyl(0.06, 0.09, 1.2, "#e5e7eb", { m: 0.3 }), 0.4, 1.1, 0); const nac = X.add(X.cyl(0.14, 0.11, 0.6, "#f8fafc", { r: 0.4 }), 0.1, y0, 0); nac.rotation.z = -Math.PI / 2; X.tag(nac, "Генератор (гондол)");
  const rotor = new T.Group(); X.add(rotor, 0.05, y0, 0); const blades = [];
  for (let i = 0; i < 3; i++) { const h = new T.Group(); h.rotation.x = i * 2.0944; const b = X.box(0.03, 0.95, 0.16, "#f1f5f9", { r: 0.35 }); b.position.y = 0.08; h.add(b); rotor.add(h); blades.push(b); }
  const hubc = new T.Mesh(new T.ConeGeometry(0.13, 0.3, 16), X.mat("#dc2626", { r: 0.4 })); hubc.rotation.z = Math.PI / 2; hubc.position.x = -0.12; rotor.add(hubc); X.tag(rotor, "Роторын ир (R = 0.2 м) — налуугийн өнцөг β");
  const an = X.add(X.cyl(0.03, 0.03, 0.7, "#334155"), -1.6, 2.9, 0.6); X.tag(an, "Питогийн хоолой / анемометр");
  const dev = X.device({ w: 2.4, h: 1.4, d: 1.1, label: "Электрон ачаалал", labelY: 0.2, screen: { w: 2.0, h: 0.8, y: 0.88, px: 420 } }); X.add(dev.g, 4.6, 0, 1.4, -0.4); X.tag(dev.g, "Электрон ачаалал — U, I, P");
  X.wire([0.4, 1.1, 0], [3.8, 0.7, 1.3], "#e11d48", { sag: 0.5 });
  const smoke = flowDots(X, 90, "#e2e8f0", 0.03, 0.7); X.label("Турбин", [0.1, 3.9, 0]); const lblP = X.label("", [0.1, 4.6, 0], { cls: "big" });
  let on = false, v = 0, om = 0, ang = 0, fa = 0, scrT = 1, data = [];
  const cp = (l, b) => { if (l < 0.05) return 0; const li = 1 / (1 / (l + 0.08 * b) - 0.035 / (b ** 3 + 1)); return clamp(0.22 * (116 / li - 0.4 * b - 5) * Math.exp(-12.5 / li), -0.05, 0.593); };
  const lam = () => v > 0.3 ? om * Rr / v : 0, Pm = () => kg * kg * om * om / (X.p.R + Ri), Pe = () => kg * kg * om * om * X.p.R / (X.p.R + Ri) ** 2;
  return {
    title: "Салхин турбин: чадлын коэффициент ба Бецийн хязгаар",
    goal: "Салхины хурд, ирний налуу, ачааллыг өөрчилж турбины чадал P ба чадлын коэффициент C_p-г хэмжих; C_p–λ муруйг байгуулж оновчтой хурдны харьцаа (TSR) ба Бецийн хязгаартай харьцуулах.",
    kit: ["Салхин хоолой (сорох сэнстэй, 2–14 м/с)", "Гурван иртэй жижиг турбин R = 0.2 м, налуу тохируулагчтай", "Тогтмол гүйдлийн генератор", "Электрон ачаалал (вольтметр, амперметр)", "Анемометр, тахометр"],
    theory: "<p>Роторын талбайгаар өнгөрөх салхины чадал: P<sub>салхи</sub> = ½ρAv³. Турбины авах чадал <b>P = ½ρAv³·C<sub>p</sub></b>.</p><p><b>Бецийн хязгаар</b>: C<sub>p,max</sub> = 16/27 ≈ <b>59.3%</b> — салхийг бүрэн зогсоож болохгүй. Бодит турбин 0.35–0.48.</p><p><b>Хурдны харьцаа (TSR)</b>: λ = ωR/v. C<sub>p</sub> нь λ ба ирний налуу β-аас хамаарна; гурван иртэй турбинд оновчтой λ ≈ 6–8. Ачааллын эсэргүүцлээр ω-г (λ-г) удирдана. Чадал v³-тэй пропорциональ — хурд 2 дахин өсөхөд чадал 8 дахин.</p>",
    safety: "Ротор эргэж байхад ажлын хэсгийн хаалгыг нээхгүй. Сэнсний оролт, гаралтын өмнө сул эд зүйл тавихгүй.",
    steps: ["Сэнсийг асааж, салхины хурдыг тохируулна", "Ирний налуу β-г сонгоно (0° оновчтой)", "Ачааллын эсэргүүцэл R-ийг өөрчилж эргэлтийг тогтворжуулна", "U, I, n-ийг уншиж P, λ, C_p-г тооцон «Бүртгэх»", "R-ийг 6–8 утгаар өөрчилж C_p–λ муруй байгуулна", "Хамгийн их C_p-г Бецийн хязгаартай харьцуулна"],
    params: [{ k: "v", n: "Салхины хурд v", u: "м/с", min: 2, max: 14, step: 0.5, v: 8 }, { k: "beta", n: "Ирний налуу β", u: "°", min: 0, max: 30, step: 1, v: 0 }, { k: "R", n: "Ачааллын эсэргүүцэл R", u: "Ом", min: 2, max: 150, step: 1, v: 40 }],
    actions: [{ k: "fan", n: "Сэнс асаах", pri: true, icon: "bolt" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "λ (TSR)", y: "C_p", type: "scatter", yr: [0, 0.65], xr: [0, 14], lines: [{ y: 0.593, n: "Бецийн хязгаар 59.3%", c: "#e11d48" }], series: [{ n: "Хэмжилт", c: "#2563eb" }] },
    cols: ["v, м/с", "β, °", "R, Ом", "n, эрг/мин", "λ", "P, Вт", "C_p"],
    view: { pos: [1.6, 4.6, 11.5], target: [0.6, 2.0, 0] },
    reset() { on = false; v = om = 0; data = []; X.plotClear(); X.result(null); },
    onParam() { X.step(1); X.step(2); },
    onAction(k) {
      if (k === "fan") { on = !on; X.act("fan", { n: on ? "Сэнс зогсоох" : "Сэнс асаах", on }); if (on) X.step(0); }
      else if (k === "rec") { if (v < 1) return X.note("Эхлээд сэнсийг асаана уу", true); const P = Pm() * (1 + X.noise(0.015)), l = lam(), c = P / (0.5 * rho * A * v ** 3);
        X.row([+v.toFixed(1), X.p.beta, X.p.R, Math.round(om * 9.549), +l.toFixed(2), +P.toFixed(2), +c.toFixed(3)]); data.push({ l, c, b: X.p.beta }); X.plotSet(0, data.map((d) => [+d.l.toFixed(2), +d.c.toFixed(3)])); X.step(3);
        if (data.length >= 5) { const best = data.reduce((a, b) => (b.c > a.c ? b : a)); X.result(`Хамгийн их C<sub>p</sub> = <b>${best.c.toFixed(3)}</b> (λ = ${best.l.toFixed(1)}, β = ${best.b}°) — Бецийн хязгаарын (0.593) ${(best.c / 0.593 * 100).toFixed(0)}%. Оновчтой λ-аас бага үед ир <b>стол</b>-д орж, их үед эсэргүүцэл өсөж C<sub>p</sub> буурна.`); X.step(4); X.step(5); } }
    },
    tick(dt) {
      v += ((on ? X.p.v : 0) - v) * (1 - Math.exp(-dt * 1.2)); fa += dt * v * 3; W.fan.rotation.x = fa;
      for (let i = 0; i < 6; i++) { const h = dt / 6, l = lam(), c = cp(l, X.p.beta), Ta = l > 0.4 ? 0.5 * rho * A * v ** 3 * c / Math.max(om, 1) : 0.5 * rho * A * Rr * v * v * 0.012 * Math.cos(X.p.beta * 0.03), Tg = kg * kg * om / (X.p.R + Ri) + 2e-5 * om + (om > 0 ? 0.0006 : 0); om = Math.max(0, om + (Ta - Tg) / J * h); }
      ang += Math.min(om, 40) * dt; rotor.rotation.x = ang; blades.forEach((b) => (b.rotation.y = 0.25 + X.p.beta * Math.PI / 180));
      smoke.upd((p) => { p.u = (p.u + dt * v * 0.045 * (p.u > 0.55 ? 0.7 : 1)) % 1; p.x = -2.4 + p.u * 4.8; const r = 0.15 + p.k * 0.85, a = p.i * 2.4, e = p.u > 0.55 ? 1.12 : 1; p.y = y0 + Math.cos(a) * r * e; p.z = Math.sin(a) * r * e; p.s = v > 0.3 ? 1 : 0; });
      scrT += dt; if (scrT > 0.1) { scrT = 0; const U = kg * om * X.p.R / (X.p.R + Ri), I = kg * om / (X.p.R + Ri); dev.scr.set([`U ${U.toFixed(1)} В   I ${I.toFixed(2)} А`, `P ${Pe().toFixed(1)} Вт`, `n ${Math.round(om * 9.549)} эрг/мин`]); lblP.set(`P = ${Pm().toFixed(1)} Вт · C_p = ${(v > 1 ? Pm() / (0.5 * rho * A * v ** 3) : 0).toFixed(2)}`); }
    },
    read: () => [["v", v.toFixed(1), "м/с"], ["n", Math.round(om * 9.549), "эрг/мин"], ["λ = ωR/v", lam().toFixed(2)], ["P", Pm().toFixed(2), "Вт"], ["C_p", (v > 1 ? Pm() / (0.5 * rho * A * v ** 3) : 0).toFixed(3)]],
    busy: () => false,
    snap: () => ({ on, data }),
    load(s) { if (!s) return; on = !!s.on; data = s.data || data; X.plotSet(0, data.map((d) => [+d.l.toFixed(2), +d.c.toFixed(3)])); },
  };
}

/* ---------- turb.foil — далавчны аэродинамик ---------- */
function uFoil(X) {
  const T = X.T, rho = 1.2, S = 0.03, AR = 3;
  const PR = { n2412: { n: "NACA 2412 (муруйлттай)", cl0: 0.24, a: 0.1, as: 15, cm: 1.55, cd0: 0.008, cam: 0.02, th: 0.12 }, n0012: { n: "NACA 0012 (тэгш хэмтэй)", cl0: 0, a: 0.1, as: 14, cm: 1.35, cd0: 0.009, cam: 0, th: 0.12 }, plate: { n: "Хавтгай хавтан", cl0: 0, a: 0.09, as: 8, cm: 0.75, cd0: 0.015, cam: 0, th: 0.02 } };
  const W = windTunnel(X), y0 = W.y0, ch = 1.5;
  X.add(X.cyl(0.05, 0.05, 1.2, "#9aa4b1", { m: 0.8 }), 0, 1.1, 0); const bal = X.add(X.rbox(0.9, 0.5, 0.9, 0.05, "#1e3a8a", { r: 0.4 }), 0, 0.4, 0); X.tag(bal, "Аэродинамик жин (өргөх, эсэргүүцэх хүч)");
  const fg = new T.Group(); X.add(fg, 0, y0, 0); let foil = null;
  function build() { if (foil) { fg.remove(foil); foil.geometry.dispose(); } const p = PR[X.p.prof], sh = new T.Shape(), up = [], lo = [];
    for (let i = 0; i <= 30; i++) { const x = (1 - Math.cos(Math.PI * i / 30)) / 2, yt = 5 * p.th * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1015 * x ** 4), yc = p.cam ? (x < 0.4 ? p.cam / 0.16 * (0.8 * x - x * x) : p.cam / 0.36 * (0.2 + 0.8 * x - x * x)) : 0; up.push([(x - 0.25) * ch, (yc + yt) * ch]); lo.push([(x - 0.25) * ch, (yc - yt) * ch]); }
    sh.moveTo(up[0][0], up[0][1]); up.forEach(([x, y]) => sh.lineTo(x, y)); lo.reverse().forEach(([x, y]) => sh.lineTo(x, y));
    const geo = new T.ExtrudeGeometry(sh, { depth: 1.8, bevelEnabled: false, curveSegments: 4 }); geo.translate(0, 0, -0.9); foil = new T.Mesh(geo, X.mat("#f59e0b", { r: 0.35 })); foil.castShadow = true; fg.add(foil); X.tag(foil, "Далавчны загвар — " + p.n + " (хөвч 100 мм)"); }
  const dev = X.device({ w: 2.4, h: 1.4, d: 1.1, label: "Аэродинамик жин", labelY: 0.2, screen: { w: 2.0, h: 0.8, y: 0.88, px: 420 } }); X.add(dev.g, 4.6, 0, 1.4, -0.4); X.tag(dev.g, "Хүчний дэлгэц — L, D");
  const NL = 9, NP = 14, smoke = flowDots(X, NL * NP, "#f1f5f9", 0.032, 0.8); const lblA = X.label("", [0, 4.5, 0], { cls: "big" }); X.label("Утааны урсгалын шугам", [-1.7, 3.6, 0.9]);
  let on = false, v = 0, data = [], scrT = 1, tt = 0;
  const co = (al) => { const p = PR[X.p.prof], a0 = al + p.cl0 / p.a, sg = a0 >= 0 ? 1 : -1, ae = Math.abs(a0), as = (sg > 0 ? p.as + p.cl0 / p.a : p.as - p.cl0 / p.a - 2), pk = Math.min(p.cm + (sg > 0 ? 0 : -0.35), p.a * as * 0.93); let cl = p.a * ae;
    if (ae > as - 3) cl = ae < as ? lerp(p.a * (as - 3), pk, sstep(as - 3, as, ae)) : pk * (0.62 + 0.38 * Math.exp(-(ae - as) / 2.5));
    cl *= sg; const cd = p.cd0 + cl * cl / (Math.PI * 0.85 * AR) + (ae > as ? 0.03 * (ae - as) + 0.02 : 0); return { cl, cd, stall: ae > as }; };
  function replot() { const pts = data.filter((d) => d.prof === X.p.prof).sort((a, b) => a.al - b.al); X.plotSet(0, pts.map((d) => [d.al, d.cl])); X.plotSet(1, pts.map((d) => [d.al, d.cd]));
    if (pts.length >= 6) { const lin = pts.filter((d) => d.al >= -4 && d.al <= 8), f = lin.length >= 3 ? X.linfit(lin.map((d) => [d.al, d.cl])) : null, mx = pts.reduce((a, b) => (b.cl > a.cl ? b : a)), ld = pts.reduce((a, b) => (b.cl / b.cd > a.cl / a.cd ? b : a));
      X.result(`${f ? `Шугаман мужийн налалт dC<sub>L</sub>/dα = <b>${f.a.toFixed(3)} град⁻¹</b> (нимгэн далавчны онол 2π рад⁻¹ ≈ 0.110). ` : ""}C<sub>L,max</sub> = <b>${mx.cl.toFixed(2)}</b> α ≈ ${mx.al}°-д — үүнээс цааш урсгал тасарч <b>стол</b> үүснэ. Хамгийн их L/D = ${(ld.cl / ld.cd).toFixed(1)} (α = ${ld.al}°).`); X.step(5); } }
  return {
    title: "Далавчны аэродинамик: өргөх ба эсэргүүцэх хүч, стол",
    goal: "Довтолгооны өнцөг α-г өөрчилж далавчны өргөх хүч L, эсэргүүцэх хүч D-г хэмжих; C_L, C_D-г тооцож C_L–α муруй, столын өнцөг, хамгийн их L/D-г тодорхойлох, утаагаар урсгалын тасралтыг ажиглах.",
    kit: ["Салхин хоолой (5–30 м/с)", "Далавчны загвар: NACA 0012, NACA 2412, хавтгай хавтан (хөвч 100 мм, урт 300 мм)", "Хоёр бүрэлдэхүүнт аэродинамик жин", "Утаа үүсгэгч, өнцөг тохируулагч", "Питогийн хоолой, микроманометр"],
    theory: "<p>Өргөх хүч <b>L = ½ρv²S·C<sub>L</sub></b>, эсэргүүцэх хүч <b>D = ½ρv²S·C<sub>D</sub></b>; q = ½ρv² — динамик даралт.</p><p>Бага өнцөгт C<sub>L</sub> ≈ C<sub>L0</sub> + a·α шугаман (нимгэн далавчны онол: a = 2π рад⁻¹). α ≈ 12–16°-д дээд гадаргуугийн хилийн давхарга <b>тасарч</b> (стол) өргөх хүч огцом буурч, эсэргүүцэл өснө.</p><p>Индукцийн эсэргүүцэл: C<sub>D</sub> = C<sub>D0</sub> + C<sub>L</sub>²/(πeAR). Муруйлттай профиль α = 0-д ч өргөх хүч үүсгэнэ.</p>",
    safety: "Загварыг сайн бэхэлсний дараа сэнсийг асаана. Утааны шингэн халуун — хошуунд хүрэхгүй.",
    steps: ["Профилийг сонгож жинг тэглэнэ (бэлэн)", "Сэнсийг асааж хурдыг тохируулна", "α = −4°-аас эхлэн 2°-аар нэмж L, D-г «Бүртгэх»", "Утааны шугамаар урсгалын тасралтыг ажиглана", "Столын дараа 2–3 цэг нэмж хэмжинэ", "C_L, C_D–α графикаас налалт, C_L,max, L/D-г тодорхойлно"],
    params: [{ k: "al", n: "Довтолгооны өнцөг α", u: "°", min: -6, max: 22, step: 1, v: 4 }, { k: "v", n: "Урсгалын хурд v", u: "м/с", min: 5, max: 30, step: 1, v: 20 }, { k: "prof", n: "Профиль", opts: opts(PR), v: "n2412" }],
    actions: [{ k: "fan", n: "Сэнс асаах", pri: true, icon: "bolt" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "α, °", y: "C_L, C_D", type: "both", series: [{ n: "C_L", c: "#2563eb" }, { n: "C_D", c: "#e11d48" }] },
    cols: ["α, °", "v, м/с", "L, Н", "D, Н", "C_L", "C_D", "L/D"],
    view: { pos: [1.2, 4.2, 10.5], target: [0.4, 2.1, 0] },
    reset() { on = false; v = 0; data = []; build(); X.plotClear(); X.result(null); X.step(0); },
    onParam(k) { if (k === "prof") { build(); replot(); } },
    onAction(k) {
      if (k === "fan") { on = !on; X.act("fan", { n: on ? "Сэнс зогсоох" : "Сэнс асаах", on }); if (on) X.step(1); }
      else if (k === "rec") { if (v < 2) return X.note("Эхлээд сэнсийг асаана уу", true); const c = co(X.p.al), q = 0.5 * rho * v * v, Lf = q * S * c.cl * (1 + X.noise(c.stall ? 0.04 : 0.01)) + X.noise(0.01), Df = q * S * c.cd * (1 + X.noise(c.stall ? 0.05 : 0.015)), cl = Lf / (q * S), cd = Df / (q * S);
        X.row([X.p.al, +v.toFixed(1), +Lf.toFixed(2), +Df.toFixed(3), +cl.toFixed(3), +cd.toFixed(4), +(cl / cd).toFixed(1)]); const i = data.findIndex((d) => d.prof === X.p.prof && d.al === X.p.al), d = { prof: X.p.prof, al: X.p.al, cl: +cl.toFixed(3), cd: +cd.toFixed(4) }; if (i >= 0) data[i] = d; else data.push(d); replot(); X.step(2); if (c.stall) { X.step(3); X.step(4); } }
    },
    tick(dt) {
      v += ((on ? X.p.v : 0) - v) * (1 - Math.exp(-dt * 1.5)); tt += dt; W.fan.rotation.x += dt * v * 2; const al = X.p.al * Math.PI / 180, c = co(X.p.al); fg.rotation.z = -al;
      smoke.upd((p) => { const ln = p.i % NL, k = (p.i / NL | 0) / NP; p.u = (k + tt * v * 0.02) % 1; const x = -2.4 + p.u * 4.8, yb = (ln - (NL - 1) / 2) * 0.24 + 0.03, near = Math.exp(-((x / ch * 1.1) ** 2)), th = PR[X.p.prof].th * ch * 0.75 + Math.abs(Math.sin(al)) * 0.35;
        let y = yb + (yb >= -0.02 ? 1 : -1) * th * near * Math.exp(-Math.abs(yb) * 1.6) + c.cl * 0.1 * near * Math.exp(-Math.abs(yb) * 0.8) - c.cl * 0.2 * sstep(-0.2, 1.4, x) * Math.exp(-Math.abs(yb) * 0.9), z = 0.7;
        if (c.stall && x > -0.1 && yb > -0.05 && yb < 0.75) { const a = (x + 0.1) * 0.25; y += Math.sin(p.i * 12.9 + tt * 11) * a; z += Math.cos(p.i * 7.1 + tt * 9) * a * 0.6; }
        p.x = x; p.y = y0 + y; p.z = z; p.s = v > 1 ? 1 : 0; });
      scrT += dt; if (scrT > 0.1) { scrT = 0; const q = 0.5 * rho * v * v; dev.scr.set([`L ${(q * S * c.cl).toFixed(2)} Н`, `D ${(q * S * c.cd).toFixed(3)} Н`, `q ${q.toFixed(0)} Па  α ${X.p.al}°`]); lblA.set(`α = ${X.p.al}°${c.stall && v > 2 ? " — СТОЛ" : ""}`); }
    },
    read: () => { const c = co(X.p.al), q = 0.5 * rho * v * v; return [["L", (q * S * c.cl).toFixed(2), "Н"], ["D", (q * S * c.cd).toFixed(3), "Н"], ["C_L", v > 2 ? c.cl.toFixed(3) : "—"], ["C_D", v > 2 ? c.cd.toFixed(4) : "—"], ["Re", sci(v * 0.1 / 1.5e-5)]]; },
    busy: () => false,
    snap: () => ({ on, data }),
    load(s) { if (!s) return; on = !!s.on; data = s.data || data; replot(); },
  };
}

/* ---------- turb.darcy — нэвчимтгий чанар (Дарсийн хууль) ---------- */
function uDarcy(X) {
  const Dc = 0.038, Lc = 0.076, Ac = Math.PI * Dc * Dc / 4, DARCY = 9.869e-13;
  const SMP = { ss1: { n: "Элсэн чулуу (сайн коллектор)", k: 2.2e-13, phi: 0.22, col: "#c9a77c", b: 0 }, ss2: { n: "Нягт элсэн чулуу", k: 6e-15, phi: 0.09, col: "#a88c6c", b: 0 }, fs: { n: "Нарийн элс (уст давхарга)", k: 2.5e-12, phi: 0.36, col: "#e0c48f", b: 2e4 }, cs: { n: "Том ширхэгт элс", k: 2.4e-11, phi: 0.33, col: "#d9b877", b: 3e5 }, silt: { n: "Тоосорхог шавранцар", k: 4e-15, phi: 0.42, col: "#9c7b55", b: 0 }, clay: { n: "Шавар", k: 2e-18, phi: 0.48, col: "#7a5a40", b: 0 } };
  const FL = { w: { n: "Ус, 20 °C (μ = 1.0 мПа·с)", mu: 1.0e-3, rho: 998 }, br: { n: "Давсны уусмал (μ = 1.3 мПа·с)", mu: 1.3e-3, rho: 1070 }, oil: { n: "Керосин (μ = 2.0 мПа·с)", mu: 2.0e-3, rho: 800 } };
  const yC = 2.0;
  const reg = X.device({ w: 2.0, h: 2.4, d: 1.3, color: "#e2e8f0", label: "Даралтын үүсгүүр", labelY: 0.3, screen: { w: 1.6, h: 0.6, y: 1.7 } }); X.add(reg.g, -4.4, 0, -0.3, 0.2); X.tag(reg.g, "Тогтмол даралтын насос / регулятор");
  X.add(X.tube([[-3.5, 1.2, 0], [-3.0, yC, 0], [-2.2, yC, 0]], 0.05, "#64748b", { m: 0.5 }), 0, 0, 0);
  for (const x of [-1.9, 0.9]) X.add(X.box(0.2, yC - 0.3, 0.8, "#475569", { m: 0.4 }), x, 0, 0);
  X.add(X.box(3.4, 0.12, 1.0, "#334155"), -0.5, 0, 0);
  const holder = X.add(X.cyl(0.48, 0.48, 2.4, "#9aa4b1", { m: 0.85, r: 0.28, seg: 32 }), -1.7, yC, 0); holder.rotation.z = -Math.PI / 2; X.tag(holder, "Цөм баригч (Хасслерийн төрлийн)");
  for (const x of [-1.8, 0.6]) { const fl = X.add(X.cyl(0.6, 0.6, 0.18, "#6b7280", { m: 0.8, seg: 8 }), x, yC, 0); fl.rotation.z = -Math.PI / 2; }
  X.add(X.box(1.5, 0.5, 0.05, "#111827"), -0.5, yC - 0.25, 0.46); const core = X.add(X.cyl(0.21, 0.21, 1.4, "#c9a77c", { r: 0.95, seg: 20 }), -1.2, yC, 0.4); core.rotation.z = -Math.PI / 2; X.tag(core, "Цөмийн дээж Ø38 × 76 мм");
  const gauges = [-2.1, 1.0].map((x, i) => { const s = X.screen(0.7, 0.36, { px: 220 }); s.mesh.position.set(x + 0.15, yC + 1.15, 0.2); X.g.add(s.mesh); X.add(X.rbox(0.85, 0.5, 0.2, 0.04, "#1f2937"), x + 0.15, yC + 0.9, 0.08); X.add(X.cyl(0.03, 0.03, 0.5, "#9aa4b1", { m: 0.8 }), x + 0.15, yC + 0.4, 0); X.tag(s.mesh, i ? "Гаралтын даралт P₂" : "Оролтын даралт P₁"); return s; });
  X.add(X.tube([[0.7, yC, 0], [1.6, yC, 0], [2.2, yC - 0.2, 0.3], [2.4, yC - 0.5, 0.5]], 0.04, "#94a3b8"), 0, 0, 0);
  const cyl = X.vessel("cyl", { r: 0.3, h: 1.5, color: "#7dd3fc", op: 0.6, level: 0.02, marks: 20, every: 5, markLabels: (i) => i * 5 }); X.add(cyl.g, 2.4, 0, 0.5); X.tag(cyl.g, "Хэмжих цилиндр 100 мл");
  const sw = X.device({ w: 1.2, h: 0.5, d: 0.9, label: "", screen: { w: 0.9, h: 0.26, y: 0.32, px: 220 } }); X.add(sw.g, 4.0, 0, 1.2, -0.3); X.tag(sw.g, "Секундомер");
  const bl = X.device({ w: 1.6, h: 0.45, d: 1.4, label: "", screen: { w: 0.9, h: 0.24, y: 0.3, px: 220 } }); X.add(bl.g, 4.2, 0, -1.2, -0.2); X.tag(bl.g, "Аналитик жин — сүвэрхэг чанар");
  const c2 = X.add(X.cyl(0.19, 0.19, 0.76, "#c9a77c", { r: 0.95 }), 4.2, 0.46, -1.2); c2.visible = false;
  X.label("Цөм баригч", [-0.5, yC + 0.9, 0.3]); X.label("Хэмжих цилиндр", [2.4, 2.0, 0.5]);
  let open = false, Qc = 0, vol = 0, tq = 0, dropA = 0, scrT = 1, data = [], por = null, pT = 0;
  const S0 = () => SMP[X.p.smp], F0 = () => FL[X.p.fl];
  const Qof = () => { const s = S0(), f = F0(), gr = X.p.dp * 1000 / Lc, a = s.b * f.rho, bq = f.mu / s.k, v = a > 0 ? (-bq + Math.sqrt(bq * bq + 4 * a * gr)) / (2 * a) : gr / bq; return v * Ac; }; // м³/с (Дарси–Форхгеймер)
  function fit() { const pts = data.filter((d) => d.smp === X.p.smp && d.fl === X.p.fl); X.plotSet(0, pts.map((d) => [d.dp, d.q])); if (pts.length < 3) return; const f = X.linfit(pts.map((d) => [d.dp, d.q]).concat([[0, 0]])); if (!f || f.a <= 0) return;
    const k = f.a / 60e6 / 1000 * F0().mu * Lc / Ac, K = k * 998 * G0 / 1.0e-3, s = S0(), lo = pts.reduce((a, b) => (b.dp < a.dp ? b : a)), hi = pts.reduce((a, b) => (b.dp > a.dp ? b : a)), nl = s.b && hi.dp > 2 * lo.dp && hi.q / hi.dp < 0.9 * lo.q / lo.dp;
    X.result(`Q–ΔP шулууны налалтаас k = QμL/(AΔP) = <b>${(k / DARCY * 1000).toPrecision(3)} мД</b> (${k.toExponential(2)} м²); усны гидравлик дамжуулалт K = kρg/μ = <b>${K.toExponential(2)} м/с</b>${por != null ? `, сүвэрхэг чанар φ = ${(por * 100).toFixed(1)}%` : ""}. R² = ${f.r2.toFixed(3)}.${nl ? " Их даралтад Q шугаман хамаарлаас доош хазайж байна — инерцийн (Форхгеймерийн) алдагдал; Дарсийн хууль зөвхөн бага хурдад (Re &lt; 1–10) хүчинтэй." : ""}${k < 1e-16 ? " Шавар бараг ус үл нэвтрүүлэх давхарга (аквиклюд) — буурах түвшний аргаар хэмждэг." : ""}`); X.step(5); }
  return {
    title: "Нэвчимтгий чанар: Дарсийн хууль, сүвэрхэг чанар",
    goal: "Цөмийн дээжээр шингэн шүүрүүлж зарцуулалт Q ба даралтын зөрүү ΔP-ийн хамаарлаас нэвчимтгий чанар k (мД) ба гидравлик дамжуулалт K (м/с)-г тодорхойлох; сүвэрхэг чанарыг ханалтын аргаар хэмжиж, чулуулаг/хөрсийг харьцуулах.",
    kit: ["Цөм баригч (Ø38 × 76 мм дээж)", "Тогтмол даралтын насос, даралт хэмжигч 2 ш", "Хэмжих цилиндр 100 мл, секундомер", "Аналитик жин, вакуум ханаагч", "Дээж: элсэн чулуу, элс, шавранцар, шавар"],
    theory: "<p><b>Дарсийн хууль</b>: Q = kA·ΔP/(μL) → <b>k = QμL/(AΔP)</b>. Нэгж: 1 Дарси = 0.987·10⁻¹² м² (1 мД = 10⁻³ Д).</p><p>Гидрогеологид <b>гидравлик дамжуулалт</b> K = kρg/μ (м/с): хайрга 10⁻²–10⁻³, элс 10⁻³–10⁻⁵, шавранцар 10⁻⁶–10⁻⁹, шавар &lt; 10⁻⁹ м/с. Шүүрэлтийн хурд v = K·i.</p><p><b>Сүвэрхэг чанар</b> φ = V<sub>сүв</sub>/V = (m<sub>ханасан</sub> − m<sub>хуурай</sub>)/(ρ<sub>ш</sub>·V). Сүвэрхэг их боловч нэвчимтгий бага байж болно (шавар). Их хурдад Форхгеймер: ΔP/L = μv/k + βρv².</p>",
    safety: "Даралттай шугамыг задлахын өмнө даралтыг буулгана. Керосинтэй ажиллахад гал, оч гаргахгүй, агааржуулна.",
    steps: ["Дээжийг хатааж жинлээд, шингэнээр ханааж дахин жинлэнэ — «Сүвэрхэг чанар»", "Дээжийг цөм баригчид суулгаж, ΔP-г тохируулна", "«Хавхлага нээх» — урсгал тогтворжихыг хүлээнэ", "Хэмжих цилиндрт хуримтлагдах эзэлхүүн ба хугацаанаас Q-г уншиж «Бүртгэх»", "ΔP-г 4–5 утгаар өөрчилж давтана", "Q–ΔP шулуунаас k, K-г тооцож дээжүүдийг харьцуулна"],
    params: [{ k: "smp", n: "Дээж", opts: opts(SMP), v: "ss1" }, { k: "dp", n: "Даралтын зөрүү ΔP", u: "кПа", min: 5, max: 200, step: 5, v: 50 }, { k: "fl", n: "Шингэн", opts: opts(FL), v: "w" }],
    actions: [{ k: "valve", n: "Хавхлага нээх", pri: true, icon: "drop" }, { k: "por", n: "Сүвэрхэг чанар", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "ΔP, кПа", y: "Q, мл/мин", type: "scatter", fit: true },
    cols: ["Дээж", "ΔP, кПа", "Q, мл/мин", "k, мД", "K, м/с"],
    view: { pos: [0.8, 4.6, 11], target: [0.2, 1.6, 0] },
    reset() { open = false; Qc = vol = tq = 0; data = []; por = null; core.material = X.mat(S0().col, { r: 0.95 }); X.plotClear(); X.result(null); },
    onParam(k) { if (k === "smp") { core.material = X.mat(S0().col, { r: 0.95 }); por = null; } if (k !== "dp") { X.result(null); fit(); } vol = 0; tq = 0; },
    onAction(k) {
      if (k === "valve") { open = !open; X.act("valve", { n: open ? "Хавхлага хаах" : "Хавхлага нээх", on: open }); vol = 0; tq = 0; if (open) { X.step(1); X.step(2); } }
      else if (k === "por") { const s = S0(), Vb = Ac * Lc * 1e6, md = Vb * (1 - s.phi) * 2.65, ms = md + s.phi * Vb * F0().rho / 1000; por = (ms * (1 + X.noise(0.0008)) - md) / (F0().rho / 1000 * Vb); pT = 2.5; c2.visible = true; c2.material = X.mat(s.col, { r: 0.95 });
        X.note(`m хуурай = ${md.toFixed(2)} г, m ханасан = ${ms.toFixed(2)} г → φ = ${(por * 100).toFixed(1)}%`); X.step(0); }
      else if (k === "rec") { if (!open || tq < 2) return X.note("Хавхлагыг нээж урсгал тогтворжтол хүлээнэ үү", true); const q = Qof() * 60e6 * (1 + X.noise(0.015)), k2 = q / 60e6 * F0().mu * Lc / (Ac * X.p.dp * 1000), K = k2 * 998 * G0 / 1e-3;
        X.row([S0().n.split(" (")[0], X.p.dp, +q.toPrecision(4), +(k2 / DARCY * 1000).toPrecision(3), K.toExponential(2)]); data.push({ smp: X.p.smp, fl: X.p.fl, dp: X.p.dp, q: +q.toPrecision(4) }); fit(); X.step(3); if (data.length >= 3) X.step(4); }
    },
    tick(dt) {
      const Qt = open ? Qof() * 60e6 : 0; Qc += (Qt - Qc) * (1 - Math.exp(-dt * 2)); if (open) { tq += dt; vol += Qc / 60 * dt * 10; if (vol > 100) vol = 0; } cyl.setLevel(clamp(vol / 100, 0.02, 1));
      dropA += dt * clamp(Qc / 4, 0, 14); if (Qc > 0.01 && dropA > 1) { dropA = 0; X.drop([2.4, yC - 0.55, 0.5], 0.2 + cyl.y, "#7dd3fc"); }
      if (pT > 0) { pT -= dt; if (pT <= 0) c2.visible = false; }
      scrT += dt; if (scrT > 0.12) { scrT = 0; reg.scr.set([`${X.p.dp} кПа`, open ? "▶ урсаж байна" : "■ хаалттай"]); gauges[0].set([`${(101 + X.p.dp).toFixed(0)} кПа`]); gauges[1].set(["101 кПа"]); sw.scr.set([`${(tq * 10).toFixed(0)} с`]); bl.scr.set([pT > 0 ? (Ac * Lc * 1e6 * ((1 - S0().phi) * 2.65 + S0().phi * F0().rho / 1000)).toFixed(2) + " г" : "0.00 г"]); }
    },
    read: () => [["ΔP", X.p.dp, "кПа"], ["Q", Qc < 0.01 && Qc > 0 ? Qc.toExponential(1) : Qc.toFixed(2), "мл/мин"], ["Цилиндр", vol.toFixed(1), "мл"], ["v = Q/A", (Qc / 60e6 / Ac * 1000).toFixed(3), "мм/с"], ["φ", por != null ? (por * 100).toFixed(1) : "—", "%"]],
    busy: () => false,
    snap: () => ({ open, data, por }),
    load(s) { if (!s) return; open = !!s.open; data = s.data || data; por = s.por ?? null; fit(); },
  };
}

/* ---------- turb.weir — задгай сувгийн урсгал, хаалт ---------- */
function uWeir(X) {
  const T = X.T, SC = 8, Pc = 0.15, Bw = 0.3, Lw = 0.2, Cd = 0.62, CdV = 0.585;
  const TY = { rect: { n: "Тэгш өнцөгт хаалт (L = 200 мм)", n0: 1.5 }, v90: { n: "V хэлбэрийн 90°", th: 90, n0: 2.5 }, v60: { n: "V хэлбэрийн 60°", th: 60, n0: 2.5 } };
  const Qth = (H, k) => k === "rect" ? Cd * 2 / 3 * Math.sqrt(2 * G0) * Math.max(0.01, Lw - 0.2 * H) * H ** 1.5 : 8 / 15 * CdV * Math.sqrt(2 * G0) * Math.tan(TY[k].th * Math.PI / 360) * H ** 2.5;
  const Hof = (Q, k) => { let lo = 0, hi = 0.3; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (Qth(m, k) < Q) lo = m; else hi = m; } return (lo + hi) / 2; };
  const x0 = -5.4, xw = 2.0, yF = 1.0, hz = Bw * SC / 2, yCr = yF + Pc * SC, LX = xw - x0 + 1.9, CX = (x0 + xw + 1.9) / 2;
  for (const x of [-4.6, 0.8]) X.add(X.box(0.25, yF - 0.1, 2.0, "#475569", { m: 0.4 }), x, 0, 0);
  X.add(X.box(LX, 0.1, hz * 2 + 0.2, "#64748b", { m: 0.5 }), CX, yF - 0.1, 0);
  for (const z of [-hz, hz]) { const g = X.add(X.box(LX, 2.8, 0.05, X.glass()), CX, yF, z); g.renderOrder = 5; if (z > 0) X.tag(g, "Шилэн ханатай суваг (өргөн 300 мм)"); }
  X.add(X.box(0.08, 2.8, hz * 2, "#334155"), x0, yF, 0);
  const water = X.add(X.box(xw - x0, 1, hz * 2 - 0.06, "#38bdf8", { op: 0.5, r: 0.08 }), (x0 + xw) / 2, yF, 0); water.renderOrder = 3; X.tag(water, "Ус");
  const dwn = X.add(X.box(1.8, 0.25, hz * 2 - 0.06, "#38bdf8", { op: 0.5, r: 0.08 }), xw + 0.95, yF, 0); dwn.renderOrder = 3;
  let plate = null;
  function buildPlate() { if (plate) { X.g.remove(plate); plate.geometry.dispose(); } const k = X.p.type, sh = new T.Shape(), H = 2.7; sh.moveTo(-hz, 0); sh.lineTo(hz, 0); sh.lineTo(hz, H);
    if (k === "rect") { const l = Lw * SC / 2; sh.lineTo(l, H); sh.lineTo(l, Pc * SC); sh.lineTo(-l, Pc * SC); sh.lineTo(-l, H); } else { const t = Math.tan(TY[k].th * Math.PI / 360), w = Math.min(hz - 0.05, (H - Pc * SC) * t); sh.lineTo(w, Pc * SC + w / t); sh.lineTo(0, Pc * SC); sh.lineTo(-w, Pc * SC + w / t); if (w / t < H - Pc * SC - 0.01) { sh.lineTo(-w, H); } }
    sh.lineTo(-hz, H); sh.lineTo(-hz, 0); const geo = new T.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }); geo.rotateY(Math.PI / 2); plate = new T.Mesh(geo, X.mat("#b45309", { m: 0.7, r: 0.35, side: 2 })); plate.castShadow = true; X.add(plate, xw, yF, 0); X.tag(plate, "Хурц ирмэгт хаалт — " + TY[k].n); }
  const nap = flowDots(X, 60, "#7dd3fc", 0.06, 0.75), flo = flowDots(X, 14, "#f8fafc", 0.045);
  const hk = new T.Group(); X.add(hk, -1.0, 0, 0); const hr = X.cyl(0.03, 0.03, 2.2, "#cbd5e1", { m: 0.9 }); hk.add(hr); const hp = new T.Mesh(new T.ConeGeometry(0.05, 0.16, 10), X.mat("#e11d48")); hp.rotation.x = Math.PI; hp.position.y = -0.08; hk.add(hp);
  const hb = X.add(X.box(0.5, 0.35, hz * 2 + 0.3, "#1f2937", { m: 0.4 }), -1.0, yF + 2.8, 0); X.tag(hb, "Зүү түвшин хэмжигч (нониустай, 0.1 мм)"); X.tag(hk, "Хэмжих зүү — усны гадаргуу");
  const pump = X.add(X.rbox(1.2, 0.8, 0.9, 0.08, "#1d4ed8", { r: 0.4 }), -5.6, 0, 1.9); X.tag(pump, "Насос");
  X.add(X.tube([[-5.6, 0.8, 1.9], [-5.6, 2.6, 1.6], [-5.3, 4.2, 0.6], [-5.0, 3.6, 0]], 0.09, "#64748b", { m: 0.5 }), 0, 0, 0);
  const dev = X.device({ w: 2.2, h: 1.3, d: 1.0, label: "Зарцуулалт хэмжигч", labelY: 0.22, screen: { w: 1.85, h: 0.72, y: 0.82, px: 400 } }); X.add(dev.g, 3.6, 0, 2.2, -0.3); X.tag(dev.g, "Цахилгаан соронзон зарцуулалт хэмжигч");
  X.label("Хаалт", [xw, yF + 3.1, 0]); const lblH = X.label("", [-1.0, yF + 3.5, 0], { cls: "big" });
  let on = false, q = 0, H = 0, scrT = 1, data = [], tt = 0;
  function fit() { const pts = data.filter((d) => d.type === X.p.type); X.plotSet(0, pts.map((d) => [+Math.log10(d.H).toFixed(4), +Math.log10(d.Q).toFixed(4)])); if (pts.length < 4) return; const f = X.linfit(pts.map((d) => [Math.log10(d.H), Math.log10(d.Q)])); if (!f) return; const k = X.p.type, C = 10 ** f.b;
    X.result(`lg Q = lg C + n·lg H: зэрэг <b>n = ${f.a.toFixed(2)}</b> (онол ${TY[k].n0}), C = ${C.toFixed(3)} (SI). ${k === "rect" ? `Q = C·L·H<sup>1.5</sup> → C/L ≈ ${(C / Lw).toFixed(2)} (онол (2/3)C<sub>d</sub>√(2g) ≈ 1.83)` : `Q = (8/15)C<sub>d</sub>√(2g)·tan(θ/2)·H<sup>2.5</sup> → C<sub>d</sub> ≈ <b>${(C / (8 / 15 * Math.sqrt(2 * G0) * Math.tan(TY[k].th * Math.PI / 360))).toFixed(3)}</b>`}; R² = ${f.r2.toFixed(4)}. V хаалт бага зарцуулалтад илүү мэдрэг.`); X.step(5); }
  return {
    title: "Задгай сувгийн урсгал: хурц ирмэгт хаалтаар зарцуулалт хэмжих",
    goal: "Тэгш өнцөгт ба V хэлбэрийн хаалтын дээгүүрх усны түрэлт H ба зарцуулалт Q-ийн хамаарлыг хэмжиж, Q = C·H^n хуулийн зэрэг n ба зарцуулалтын коэффициент C_d-г тодорхойлох.",
    kit: ["Шилэн ханатай суваг (өргөн 300 мм)", "Хурц ирмэгт хаалт: тэгш өнцөгт L = 200 мм, V 90°, V 60°", "Зүү түвшин хэмжигч (нониус 0.1 мм)", "Насос, зарцуулалт хэмжигч", "Хүлээн авах сав"],
    theory: "<p>Хаалтын ирмэгээс дээших түрэлт H-ээр зарцуулалтыг тодорхойлно (Торричелли v = √(2gh)-г огтлолоор интеграллана).</p><p><b>Тэгш өнцөгт</b>: Q = (2/3)C<sub>d</sub>√(2g)·L·H<sup>3/2</sup> ≈ 1.84·L·H<sup>1.5</sup> (хажуугийн шахалттай үед L → L − 0.2H, Фрэнсис).</p><p><b>V хэлбэрийн</b>: Q = (8/15)C<sub>d</sub>√(2g)·tan(θ/2)·H<sup>5/2</sup>; 90°-д Q ≈ 1.38·H<sup>2.5</sup>.</p><p>H-г хаалтаас 3–4H зайд дээш (гадаргуу муруйгаагүй газар) хэмжинэ. lg Q – lg H шулууны налалт n.</p>",
    safety: "Шилэн хананд тулахгүй. Шал нойтон бол хальтирна — асгарсан усыг арчина.",
    steps: ["Хаалтын төрлийг сонгож суурилуулна", "Зүү хэмжигчийг хаалтын ирмэгийн түвшинд тэглэнэ (бэлэн)", "Насосыг асааж зарцуулалт Q-г тохируулна", "Түвшин тогтворжсоны дараа H-г уншиж «Бүртгэх»", "Q-г 5–7 утгаар өөрчилж давтана", "lg Q – lg H графикаас n, C_d-г тодорхойлно"],
    params: [{ k: "Q", n: "Зарцуулалт Q", u: "л/с", min: 0.2, max: 6, step: 0.1, v: 2 }, { k: "type", n: "Хаалт", opts: opts(TY), v: "rect" }],
    actions: [{ k: "pump", n: "Насос асаах", pri: true, icon: "bolt" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "lg H (м)", y: "lg Q (м³/с)", type: "scatter", fit: true },
    cols: ["Хаалт", "Q, л/с", "H, мм", "Q_онол, л/с", "C_d"],
    view: { pos: [1.4, 5.2, 12.5], target: [-0.6, 2.2, 0] },
    reset() { on = false; q = 0; H = 0; data = []; buildPlate(); X.plotClear(); X.result(null); X.step(1); },
    onParam(k) { if (k === "type") { buildPlate(); fit(); X.step(0); } },
    onAction(k) {
      if (k === "pump") { on = !on; X.act("pump", { n: on ? "Насос зогсоох" : "Насос асаах", on }); if (on) X.step(2); }
      else if (k === "rec") { const Ht = Hof(q / 1000, X.p.type); if (q < 0.05 || Math.abs(H - Ht) > 0.004) return X.note(q < 0.05 ? "Эхлээд насосыг асаана уу" : "Түвшин тогтворжоогүй байна — түр хүлээнэ үү", true);
        const Hm = H + X.noise(0.0003), Qm = q / 1000 * (1 + X.noise(0.01)), k = X.p.type, cd = Qm / (Qth(Hm, k) / (k === "rect" ? Cd : CdV)); X.row([TY[k].n.split(" (")[0], +(Qm * 1000).toFixed(2), +(Hm * 1000).toFixed(1), +(Qth(Hm, k) * 1000).toFixed(2), +cd.toFixed(3)]); data.push({ type: k, H: Hm, Q: Qm }); fit(); X.step(3); if (data.length >= 4) X.step(4); }
    },
    tick(dt) {
      tt += dt; q += ((on ? X.p.Q : 0) - q) * (1 - Math.exp(-dt * 3)); const Ht = Hof(q / 1000, X.p.type); H += (Ht - H) * (1 - Math.exp(-dt * 0.9));
      const hv = Math.max(0.02, (Pc + H) * SC + (q > 0.05 ? Math.sin(tt * 3) * 0.004 : 0)); water.scale.y = hv; hk.position.y = yF + hv + 0.16; hr.scale.y = Math.max(0.05, (yF + 2.8 - hk.position.y) / 2.2); dwn.scale.y = 1 + q * 0.25;
      const k = X.p.type, v0 = Math.sqrt(2 * G0 * Math.max(H, 0.001)) * 0.7 * SC * 0.35, wN = k === "rect" ? Lw * SC / 2 : Math.min(hz - 0.1, H * SC * Math.tan(TY[k].th * Math.PI / 360));
      nap.upd((p) => { p.u = (p.u + dt * 1.6) % 1; const t = p.u * 0.62, top = yCr + H * SC * (0.25 + 0.6 * p.k); p.x = xw + 0.06 + v0 * t; p.y = Math.max(yF + 0.2, top - 0.5 * G0 * SC * 0.5 * t * t); p.z = (p.i % 7 / 3 - 1) * wN * (k === "rect" ? 1 : p.k); p.s = H > 0.003 ? 0.6 + H * 8 : 0; });
      flo.upd((p) => { p.u = (p.u + dt * q * 0.02) % 1; p.x = x0 + 0.3 + p.u * (xw - x0 - 0.5); p.y = yF + hv + 0.02; p.z = (p.k - 0.5) * hz * 1.5; p.s = 1; });
      scrT += dt; if (scrT > 0.1) { scrT = 0; dev.scr.set([`Q ${q.toFixed(2)} л/с`, `H ${(H * 1000).toFixed(1)} мм`, on ? "▶ насос" : "■"]); lblH.set(`H = ${(H * 1000).toFixed(1)} мм`); }
    },
    read: () => [["Q", q.toFixed(2), "л/с"], ["H", (H * 1000).toFixed(1), "мм"], ["Гүн (P + H)", ((Pc + H) * 1000).toFixed(0), "мм"], ["Ойртох хурд", (q / 1000 / (Bw * (Pc + Math.max(H, 0.001)))).toFixed(3), "м/с"], ["Төлөв", Math.abs(H - Hof(q / 1000, X.p.type)) > 0.004 ? "түвшин өөрчлөгдөж байна" : "тогтворжсон"]],
    busy: () => on && Math.abs(H - Hof(q / 1000, X.p.type)) > 0.004,
    snap: () => ({ on, data }),
    load(s) { if (!s) return; on = !!s.on; data = s.data || data; fit(); },
  };
}
const TURB = { pipe: uPipe, wind: uWind, foil: uFoil, darcy: uDarcy, weir: uWeir };
L.sim("turb", (X, mode) => (TURB[mode] || uPipe)(X));

})();
