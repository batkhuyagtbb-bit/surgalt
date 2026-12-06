/* surgalt.mn — лабораторийн хөдөлгүүр «comp» (МТ, хиймэл оюун ухаан, робот техник): компьютерын ширээн дээрх 12 горим.
   nn — нейрон сүлжээ (MLP), kmeans — кластерчлал, reg — олон гишүүнтийн регресс, conv — зургийн конволюц, crypto — шифрлэлт,
   qubit — кубит (Блохын бөмбөрцөг), cache — кэш санах ой, iot — MQTT мэдрэгчийн сүлжээ, mc — Монте-Карло, astar — A* ба Дейкстра,
   arm — роботын гар (урвуу кинематик), pid — PID удирдлага.
   Нийтлэг суурь desk(): дэлгэц (X.monitor — 2D програм, ≤10 Гц шинэчлэл), гар, хулгана, систем блок (LED, сэнс), томоор харах цонх (X.overlay).
   Бүх тооцоо JS дээр бодитоор хийгдэнэ (жижиг өгөгдөл, хурдан). Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const ease5 = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (10 + t * (6 * t - 15));
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gaussOf = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const seed0 = () => 1 + Math.floor(Math.random() * 2147483000);
const shuffle = (a, r = Math.random) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
const PALC = ["#3b82f6", "#f97316", "#22c55e", "#e11d48", "#a855f7", "#14b8a6", "#eab308", "#ec4899"];
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const p10 = (k) => "10" + String(k).replace("-", "⁻").replace(/\d/g, (d) => SUP[d]);
const nf = (v, d) => { if (v == null || !isFinite(v)) return "—"; const a = Math.abs(v); if (a !== 0 && (a >= 1e5 || a < 1e-3)) return v.toExponential(d ?? 1).replace("e+", "e"); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const sci = (v, d = 1) => { if (!isFinite(v)) return "∞"; if (v === 0) return "0"; const k = Math.floor(Math.log10(Math.abs(v))); if (k >= -2 && k < 5) return nf(v, d); return (v / 10 ** k).toFixed(d) + "·" + p10(k); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mixc = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; };
// Хугацааг уншигдахуйц болгох (с → мин/цаг/хоног/жил)
const dur = (s) => { if (!isFinite(s)) return "∞"; if (s < 1e-3) return sci(s * 1e6, 1) + " мкс"; if (s < 1) return nf(s * 1e3, 1) + " мс"; if (s < 120) return nf(s, 1) + " с"; if (s < 7200) return nf(s / 60, 1) + " мин"; if (s < 172800) return nf(s / 3600, 1) + " цаг"; if (s < 3.15e7 * 2) return nf(s / 86400, 0) + " хоног"; return sci(s / 3.156e7, 1) + " жил"; };

/* ---------- 2D канвас (дэлгэцийн програм) ---------- */
const FN = "Manrope, system-ui, sans-serif", MONO = "ui-monospace, Menlo, Consolas, monospace";
function tx(c, s, x, y, o = {}) { c.font = `${o.w || 600} ${o.s || 15}px ${o.m ? MONO : FN}`; c.fillStyle = o.c || "#e2e8f0"; c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillText(String(s), x, y); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function pnl(c, x, y, w, h, t, sub) { rr(c, x, y, w, h, 10); c.fillStyle = "#0f172a"; c.fill(); c.strokeStyle = "#24324f"; c.lineWidth = 1.5; c.stroke(); if (t) tx(c, t, x + 12, y + 15, { s: 14, w: 700, c: "#93c5fd" }); if (sub) tx(c, sub, x + w - 12, y + 15, { s: 13, c: "#94a3b8", a: "right" }); }
function chrome(c, W, H, title, right) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0c1324"); g.addColorStop(1, "#080d18"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = "#141d33"; c.fillRect(0, 0, W, 34);
  ["#ef4444", "#f59e0b", "#22c55e"].forEach((cc, i) => { c.fillStyle = cc; c.beginPath(); c.arc(18 + i * 18, 17, 5.5, 0, TAU); c.fill(); });
  tx(c, title, 78, 17, { s: 15, w: 700, c: "#e2e8f0" });
  if (right) tx(c, right, W - 14, 17, { s: 14, c: "#93c5fd", a: "right", m: true });
}
// axes(c, x, y, w, h, [x0,x1], [y0,y1], {logy, nx, ny, xl, yl, xf, yf}) → {X, Y} — тэнхлэг, тор, тэмдэглэгээ
function axes(c, x, y, w, h, xr, yr, o = {}) {
  const ly = !!o.logy, f = ly ? (v) => Math.log10(Math.max(v, 1e-300)) : (v) => v;
  const x0 = xr[0], x1 = xr[1], y0 = f(yr[0]), y1 = f(yr[1]);
  const X = (v) => x + (v - x0) / ((x1 - x0) || 1) * w, Y = (v) => y + h - (f(v) - y0) / ((y1 - y0) || 1) * h;
  c.lineWidth = 1; c.strokeStyle = "#1c2840";
  const nx = o.nx ?? 4, ny = o.ny ?? 4;
  for (let i = 0; i <= nx; i++) { const v = x0 + (x1 - x0) * i / nx, px = X(v); c.beginPath(); c.moveTo(px, y); c.lineTo(px, y + h); c.stroke(); tx(c, o.xf ? o.xf(v) : nf(v), px, y + h + 11, { s: 11, c: "#7c8aa5", a: "center" }); }
  if (ly) { const st = Math.max(1, Math.ceil((Math.floor(y1) - Math.ceil(y0)) / 5)); for (let k = Math.ceil(y0); k <= Math.floor(y1); k += st) { const py = y + h - (k - y0) / ((y1 - y0) || 1) * h; c.beginPath(); c.moveTo(x, py); c.lineTo(x + w, py); c.stroke(); tx(c, p10(k), x - 5, py, { s: 11, c: "#7c8aa5", a: "right" }); } }
  else for (let j = 0; j <= ny; j++) { const v = yr[0] + (yr[1] - yr[0]) * j / ny, py = Y(v); c.beginPath(); c.moveTo(x, py); c.lineTo(x + w, py); c.stroke(); tx(c, o.yf ? o.yf(v) : nf(v), x - 5, py, { s: 11, c: "#7c8aa5", a: "right" }); }
  c.strokeStyle = "#334155"; c.strokeRect(x, y, w, h);
  if (o.xl) tx(c, o.xl, x + w / 2, y + h + 25, { s: 12, c: "#94a3b8", a: "center" });
  if (o.yl) { c.save(); c.translate(x - (o.yo ?? 36), y + h / 2); c.rotate(-Math.PI / 2); tx(c, o.yl, 0, 0, { s: 12, c: "#94a3b8", a: "center" }); c.restore(); }
  return { X, Y };
}
function poly(c, pts, X, Y, col, lw = 2, dash) { if (pts.length < 2) return; c.beginPath(); for (let i = 0; i < pts.length; i++) { const px = X(pts[i][0]), py = Y(pts[i][1]); if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }
function dot(c, x, y, r, fill, stroke) { c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.6; c.stroke(); } }
function clip(c, x, y, w, h) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); }
function bar(c, x, y, w, h, f, col, bg = "#1e293b") { rr(c, x, y, w, h, h / 2); c.fillStyle = bg; c.fill(); if (f > 0) { rr(c, x, y, Math.max(h, w * clamp(f, 0, 1)), h, h / 2); c.fillStyle = col; c.fill(); } }
function wrapTx(c, s, x, y, mw, lh, o = {}, max = 9) { c.font = `${o.w || 600} ${o.s || 15}px ${o.m ? MONO : FN}`; const words = String(s).split(" "); let line = "", n = 0; for (const w of words) { const t = line ? line + " " + w : w; if (c.measureText(t).width > mw && line) { tx(c, line, x, y, o); y += lh; line = w; if (++n >= max) return y; } else line = t; } if (line) tx(c, line, x, y, o); return y + lh; }

/* ---------- 3D туслах ---------- */
function texOf(X, cv, nearest) { const t = new X.T.CanvasTexture(cv); t.encoding = X.T.sRGBEncoding; t.anisotropy = 4; if (nearest) { t.magFilter = X.T.NearestFilter; t.minFilter = X.T.LinearFilter; t.generateMipmaps = false; } return t; }
function planeTex(X, w, h, cv, o = {}) {
  const T = X.T, tex = texOf(X, cv, o.nearest);
  const m = new T.Mesh(new T.PlaneGeometry(w, h), o.basic ? new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.tr, side: o.side ? T.DoubleSide : T.FrontSide }) : new T.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.6, metalness: o.m ?? 0, transparent: !!o.tr, side: o.side ? T.DoubleSide : T.FrontSide }));
  m.userData.tex = tex; m.refresh = () => { tex.needsUpdate = true; }; return m;
}
const ledMat = (X, c, i = 1) => new X.T.MeshStandardMaterial({ color: X.col("#0a0a0a"), emissive: X.col(c), emissiveIntensity: i, roughness: 0.4 });
// cylinder тэнхлэг/саваа: a → b хоёр цэгийн хооронд (X.g координат)
function rod(X, r, c, o) { const T = X.T, m = new T.Mesh(new T.CylinderGeometry(r, r, 1, 10), typeof c === "string" ? X.mat(c, o || {}) : c); m.setAB = (a, b) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = Math.max(1e-4, d.length()); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.multiplyScalar(1 / l)); return m; }; return m; }

/* ======================= нийтлэг ширээ: дэлгэц, гар, хулгана, систем блок ======================= */
function desk(X, o = {}) {
  const T = X.T, mx = o.mx ?? -1.2, mz = o.mz ?? -1.3, kx = o.kx ?? mx, kz = o.kz ?? 1.05, twx = o.tx ?? mx - 4.4, twz = o.tz ?? -0.8;
  const mon = X.monitor({ w: o.mw || 5.2, h: o.mh || 3.2 }); X.add(mon.g, mx, 0, mz, o.mr || 0);
  // гар (клавиатур) — товчлуурууд канвас текстураар
  const kb = new T.Group(); kb.add(X.rbox(3.7, 0.13, 1.25, 0.05, "#252b35", { r: 0.5 }));
  const kc = canvas(512, 168), k2 = kc.getContext("2d"); k2.fillStyle = "#171b22"; k2.fillRect(0, 0, 512, 168);
  const key = (x, y, w) => { rr(k2, x, y, w, 27, 5); k2.fillStyle = "#3b4352"; k2.fill(); k2.fillStyle = "#4d5767"; k2.fillRect(x + 3, y + 2, w - 6, 3); };
  [14, 14, 13, 12].forEach((n, r) => { const w = (500 - (n - 1) * 4) / n; for (let i = 0; i < n; i++) key(6 + i * (w + 4), 6 + r * 32, w); });
  [[6, 44], [54, 44], [104, 44], [154, 206], [364, 44], [412, 44], [460, 46]].forEach(([x, w]) => key(x, 134, w));
  const kp = planeTex(X, 3.56, 1.14, kc); kp.rotation.x = -Math.PI / 2; kp.position.y = 0.136; kb.add(kp);
  X.add(kb, kx, 0, kz); X.tag(kb, "Гар (клавиатур)");
  // хулгана, дэвсгэр
  X.add(X.rbox(1.5, 0.03, 1.25, 0.03, "#1e3a5f", { r: 0.9 }), kx + 2.8, 0, kz + 0.05);
  const mouse = X.add(X.sphere(0.2, "#2b313b", { seg: 18, r: 0.35 }), kx + 2.8, 0.06, kz + 0.1); mouse.scale.set(0.82, 0.45, 1.3); X.tag(mouse, "Хулгана");
  // систем блок: урд самбар, RGB сэнс, LED
  const tw = new T.Group(); tw.add(X.rbox(1.25, 3.5, 3.1, 0.08, "#20242b", { r: 0.4, m: 0.25 }));
  const fc = canvas(128, 356), f2 = fc.getContext("2d"), fg = f2.createLinearGradient(0, 0, 0, 356); fg.addColorStop(0, "#2c313b"); fg.addColorStop(1, "#1a1d23"); f2.fillStyle = fg; f2.fillRect(0, 0, 128, 356);
  f2.fillStyle = "#11141a"; for (let y = 70; y < 190; y += 9) f2.fillRect(18, y, 92, 4);
  f2.fillStyle = "#3a404b"; f2.fillRect(14, 16, 100, 14); f2.fillRect(14, 36, 100, 14);
  f2.fillStyle = "#0b0d11"; f2.beginPath(); f2.arc(64, 263, 50, 0, TAU); f2.fill();
  const fp = planeTex(X, 1.15, 3.2, fc, { r: 0.5 }); fp.position.set(0, 1.75, 1.552); tw.add(fp);
  const ring = new T.Mesh(new T.TorusGeometry(0.42, 0.035, 8, 40), ledMat(X, "#22d3ee")); ring.position.set(0, 0.98, 1.56); tw.add(ring);
  const bc = canvas(128, 128), b2 = bc.getContext("2d"); b2.translate(64, 64); b2.fillStyle = "rgba(170,210,255,.75)";
  for (let i = 0; i < 7; i++) { b2.rotate(TAU / 7); b2.beginPath(); b2.ellipse(0, -30, 13, 30, 0.5, 0, TAU); b2.fill(); }
  b2.fillStyle = "#374151"; b2.beginPath(); b2.arc(0, 0, 15, 0, TAU); b2.fill();
  const fan = planeTex(X, 0.78, 0.78, bc, { tr: true }); fan.position.set(0, 0.98, 1.556); tw.add(fan);
  const pw = new T.Mesh(new T.SphereGeometry(0.045, 10, 8), ledMat(X, "#22c55e", 1.4)); pw.position.set(-0.3, 3.22, 1.56); tw.add(pw);
  const hd = new T.Mesh(new T.SphereGeometry(0.04, 10, 8), ledMat(X, "#f59e0b", 0.2)); hd.position.set(-0.12, 3.22, 1.56); tw.add(hd);
  const btn = X.cyl(0.1, 0.1, 0.04, "#9ca3af", { m: 0.7, r: 0.3 }); btn.rotation.x = Math.PI / 2; btn.position.set(0.26, 3.22, 1.55); tw.add(btn);
  X.add(tw, twx, 0, twz, o.tr ?? 0.3); X.tag(tw, "Систем блок — CPU, RAM, GPU (LED нь ачааллыг заана)");
  X.wire([twx + 0.3, 0.4, twz - 1.2], [mx - 0.2, 1.0, mz - 0.3], "#111827", { sag: 0.9, r: 0.03 });
  X.wire([twx + 0.5, 0.3, twz + 0.4], [kx - 1.6, 0.06, kz - 0.4], "#111827", { sag: 0.3, r: 0.025 });
  const ov = X.overlay({ title: o.title || "Дэлгэц", w: 320, h: Math.round(320 * mon.H / mon.W), hidden: !!o.ovHidden || innerWidth < 760 });
  let fanA = 0, tt = 0, pk = 0;
  const D = { mon, ov, c: mon.ctx, W: mon.W, H: mon.H, mouse, kb, tower: tw, draw: null, _d: true, _t: 9,
    dirty() { D._d = true; },
    poke() { pk = 0.2; D._d = true; },
    paint() {
      if (!D.draw) return;
      const c = D.c; c.save(); try { D.draw(c, D.W, D.H); } catch (e) { console.error(e); } c.restore(); mon.refresh();
      if (!ov.el.hidden) { ov.ctx.clearRect(0, 0, ov.W, ov.H); ov.ctx.drawImage(mon.cv, 0, 0, ov.W, ov.H); }
    },
    tick(dt, busy) {
      tt += dt; fanA += dt * (busy ? 24 : 6); fan.rotation.z = -fanA;
      hd.material.emissiveIntensity = busy ? (Math.sin(tt * 41) + Math.sin(tt * 27) > 0.3 ? 2.6 : 0.12) : (Math.sin(tt * 2.1) > 0.97 ? 1.6 : 0.12);
      ring.material.emissiveIntensity = 0.8 + 0.45 * Math.sin(tt * (busy ? 7 : 1.5));
      if (pk > 0) { pk -= dt; mouse.position.y = pk > 0.1 ? 0.035 : 0.06; }
      D._t += dt; if (D._d && D._t >= 0.1) { D._t = 0; D._d = false; D.paint(); }
    } };
  X.tag(mon.g, "Дэлгэц — дарж томоор харах", () => { ov.show(ov.el.hidden); D.paint(); });
  return D;
}
// Шилэн самбар (голограм): босоо шилэн хавтан + тавиур; map(u, v) → [x,y,z] (u,v ∈ [0,1])
function glassBoard(X, x, z, w, h, ry = 0, y0 = 0.6) {
  const T = X.T, g = new T.Group(); X.add(g, x, 0, z, ry);
  g.add(X.rbox(w + 0.5, 0.16, 0.9, 0.05, "#1f2937", { r: 0.4 }));
  const strip = X.box(w + 0.3, 0.04, 0.06, ledMat(X, "#38bdf8", 0.9)); strip.position.set(0, 0.16, 0.3); g.add(strip);
  [-1, 1].forEach((s) => { const p = X.cyl(0.05, 0.05, y0 + h, "#9ca3af", { m: 0.8, r: 0.3 }); p.position.set(s * (w / 2 + 0.1), 0.1, 0); g.add(p); });
  const gc = canvas(256, Math.round(256 * h / w)), gq = gc.getContext("2d"); gq.fillStyle = "rgba(14,30,60,.55)"; gq.fillRect(0, 0, gc.width, gc.height);
  gq.strokeStyle = "rgba(125,211,252,.35)"; gq.lineWidth = 1; for (let i = 1; i < 8; i++) { gq.beginPath(); gq.moveTo(i * gc.width / 8, 0); gq.lineTo(i * gc.width / 8, gc.height); gq.stroke(); gq.beginPath(); gq.moveTo(0, i * gc.height / 8); gq.lineTo(gc.width, i * gc.height / 8); gq.stroke(); }
  gq.strokeStyle = "rgba(125,211,252,.9)"; gq.lineWidth = 3; gq.strokeRect(1.5, 1.5, gc.width - 3, gc.height - 3);
  const pl = planeTex(X, w, h, gc, { basic: true, tr: true, side: true }); pl.material.depthWrite = false; pl.renderOrder = 1; pl.position.set(0, y0 + h / 2 + 0.1, 0); g.add(pl);
  return { g, plane: pl, map: (u, v, dz = 0.02) => [(u - 0.5) * w, y0 + 0.1 + v * h, dz] };
}

const M = {};

/* ======================= nn — нейрон сүлжээг эхнээс нь сургах ======================= */
M.nn = (X, D) => {
  const T = X.T, N = 240, NTR = 168, P = new Float64Array(N * 2), Yc = new Uint8Array(N);
  const DS = { spiral: "Спираль", moons: "Хоёр сар", circles: "Цагиргууд", xor: "XOR (4 бүс)" };
  let seed = seed0(), tr = [], te = [], H = 8, net = null, ep = 0, run = false, lossTr = NaN, lossTe = NaN, accTr = 0, accTe = 0, div = false, done = false, everRun = false;
  const A1 = new Float64Array(32), A2 = new Float64Array(32), DZ2 = new Float64Array(32);
  const hist = []; // [ep, train, test]
  function gen() {
    const r = rng(seed), ds = X.p.ds;
    for (let i = 0; i < N; i++) {
      const cl = i & 1; let x, y;
      if (ds === "spiral") { const t = 0.12 + 0.88 * (i >> 1) / (N / 2), a = t * 1.55 * TAU + cl * Math.PI; x = 0.95 * t * Math.cos(a) + gaussOf(r) * 0.03; y = 0.95 * t * Math.sin(a) + gaussOf(r) * 0.03; }
      else if (ds === "moons") { const a = r() * Math.PI; x = cl ? 1 - Math.cos(a) : Math.cos(a); y = cl ? 0.5 - Math.sin(a) : Math.sin(a); x = (x - 0.5) / 1.6 + gaussOf(r) * 0.06; y = (y - 0.25) / 1.6 + gaussOf(r) * 0.06; }
      else if (ds === "circles") { const a = r() * TAU, rad = (cl ? 0.8 : 0.33) + gaussOf(r) * 0.07; x = rad * Math.cos(a); y = rad * Math.sin(a); }
      else { do { x = r() * 2 - 1; y = r() * 2 - 1; } while (Math.abs(x) < 0.08 || Math.abs(y) < 0.08); if ((x * y > 0 ? 1 : 0) !== cl) x = -x; }
      P[i * 2] = x; P[i * 2 + 1] = y; Yc[i] = cl;
    }
    const idx = shuffle([...Array(N).keys()], r); tr = idx.slice(0, NTR); te = idx.slice(NTR);
  }
  function init() {
    H = X.p.hid; const u = (fi, fo) => (Math.random() * 2 - 1) * Math.sqrt(6 / (fi + fo)), F = (n, fi, fo) => Float64Array.from({ length: n }, () => fi ? u(fi, fo) : 0);
    const mk = () => ({ w1: F(H * 2), b1: F(H), w2: F(H * H), b2: F(H), w3: F(H), b3: 0 });
    net = { w1: F(H * 2, 2, H), b1: F(H), w2: F(H * H, H, H), b2: F(H), w3: F(H, H, 1), b3: 0, v: mk(), g: mk() };
    ep = 0; div = false; done = false; hist.length = 0; X.plotClear(); evalAll(); hist.push([0, lossTr, lossTe]); X.plot(0, 0, lossTr); X.plot(1, 0, lossTe); X.result(null); calcMap(); D.dirty();
  }
  function fwd(x, y) {
    const { w1, b1, w2, b2, w3 } = net; let s3 = net.b3;
    for (let j = 0; j < H; j++) A1[j] = Math.tanh(b1[j] + w1[2 * j] * x + w1[2 * j + 1] * y);
    for (let k = 0; k < H; k++) { let s = b2[k]; const o = k * H; for (let j = 0; j < H; j++) s += w2[o + j] * A1[j]; A2[k] = Math.tanh(s); s3 += w3[k] * A2[k]; }
    return 1 / (1 + Math.exp(-s3));
  }
  function epoch() {
    const lr = X.p.lr, mu = 0.9, B = 16, ord = shuffle(tr.slice()), { w1, b1, w2, b2, w3, v: V, g: G } = net;
    const upd = (w, v, g, f) => { for (let t = 0; t < w.length; t++) { v[t] = mu * v[t] - f * g[t]; w[t] += v[t]; } };
    for (let s = 0; s < ord.length; s += B) {
      G.w1.fill(0); G.b1.fill(0); G.w2.fill(0); G.b2.fill(0); G.w3.fill(0); let gb3 = 0; const m = Math.min(B, ord.length - s);
      for (let q = s; q < s + m; q++) {
        const i = ord[q], x = P[2 * i], y = P[2 * i + 1], d3 = fwd(x, y) - Yc[i]; gb3 += d3;
        for (let k = 0; k < H; k++) { G.w3[k] += d3 * A2[k]; DZ2[k] = d3 * w3[k] * (1 - A2[k] * A2[k]); G.b2[k] += DZ2[k]; }
        for (let j = 0; j < H; j++) { let dh = 0; for (let k = 0; k < H; k++) { dh += DZ2[k] * w2[k * H + j]; G.w2[k * H + j] += DZ2[k] * A1[j]; } const dz = dh * (1 - A1[j] * A1[j]); G.b1[j] += dz; G.w1[2 * j] += dz * x; G.w1[2 * j + 1] += dz * y; }
      }
      const f = lr / m; upd(w1, V.w1, G.w1, f); upd(b1, V.b1, G.b1, f); upd(w2, V.w2, G.w2, f); upd(b2, V.b2, G.b2, f); upd(w3, V.w3, G.w3, f);
      V.b3 = mu * V.b3 - f * gb3; net.b3 += V.b3;
    }
    ep++;
  }
  function evalSet(ids) { let Ls = 0, ok = 0; for (const i of ids) { const o = Math.min(1 - 1e-7, Math.max(1e-7, fwd(P[2 * i], P[2 * i + 1]))); Ls -= Yc[i] ? Math.log(o) : Math.log(1 - o); if ((o > 0.5) === !!Yc[i]) ok++; } return [Ls / ids.length, ok / ids.length]; }
  function evalAll() { [lossTr, accTr] = evalSet(tr); [lossTe, accTe] = evalSet(te); if (!isFinite(lossTr) || lossTr > 25) div = true; }
  // шийдвэрийн газрын зураг (GR×GR) + 0.5 түвшний контур
  const GR = 56, gcv = canvas(GR, GR), gctx = gcv.getContext("2d"), gimg = gctx.createImageData(GR, GR), PG = new Float32Array(GR * GR), EXT = 1.25;
  function calcMap() {
    const bg = [11, 18, 34], c0 = [37, 99, 235], c1 = [234, 88, 12];
    for (let r = 0; r < GR; r++) for (let q = 0; q < GR; q++) {
      const p = div ? 0.5 : fwd(-EXT + 2 * EXT * (q + 0.5) / GR, EXT - 2 * EXT * (r + 0.5) / GR), k = (r * GR + q) * 4, cc = p > 0.5 ? c1 : c0, s = 0.22 + 0.5 * Math.abs(2 * p - 1);
      PG[r * GR + q] = p; gimg.data[k] = bg[0] + (cc[0] - bg[0]) * s; gimg.data[k + 1] = bg[1] + (cc[1] - bg[1]) * s; gimg.data[k + 2] = bg[2] + (cc[2] - bg[2]) * s; gimg.data[k + 3] = 255;
    }
    gctx.putImageData(gimg, 0, 0);
  }
  function contour(c, x0, y0, cs) {
    c.beginPath();
    for (let r = 0; r < GR - 1; r++) for (let q = 0; q < GR - 1; q++) {
      const a = PG[r * GR + q] - 0.5, b = PG[r * GR + q + 1] - 0.5, cc = PG[(r + 1) * GR + q + 1] - 0.5, d = PG[(r + 1) * GR + q] - 0.5, pts = [];
      if ((a > 0) !== (b > 0)) pts.push([q + a / (a - b), r]);
      if ((b > 0) !== (cc > 0)) pts.push([q + 1, r + b / (b - cc)]);
      if ((cc > 0) !== (d > 0)) pts.push([q + 1 - cc / (cc - d), r + 1]);
      if ((d > 0) !== (a > 0)) pts.push([q, r + 1 - d / (d - a)]);
      for (let i = 0; i + 1 < pts.length; i += 2) { c.moveTo(x0 + pts[i][0] * cs, y0 + pts[i][1] * cs); c.lineTo(x0 + pts[i + 1][0] * cs, y0 + pts[i + 1][1] * cs); }
    }
    c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 2.2; c.stroke();
  }
  /* ---- 3D: нейрон сүлжээний «голограм» баримал ---- */
  const sg = new T.Group(); X.add(sg, 4.75, 0, -0.5, -0.32);
  sg.add(X.cyl(1.55, 1.65, 0.14, "#1f2937", { r: 0.4, m: 0.3 }));
  const hring = new T.Mesh(new T.TorusGeometry(1.5, 0.03, 8, 64), ledMat(X, "#a78bfa", 1.2)); hring.rotation.x = Math.PI / 2; hring.position.y = 0.15; sg.add(hring);
  const LN = [2, 6, 6, 1], NP = [];
  LN.forEach((n, l) => { for (let i = 0; i < n; i++) NP.push([(l - 1.5) * 0.95, 1.9 + (i - (n - 1) / 2) * 0.42, 0]); });
  const nim = new T.InstancedMesh(new T.SphereGeometry(0.12, 14, 10), new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.3, emissive: X.col("#334155"), emissiveIntensity: 0.6 }), NP.length);
  const m4 = new T.Matrix4(); NP.forEach((p, i) => { m4.makeTranslation(p[0], p[1], p[2]); nim.setMatrixAt(i, m4); nim.setColorAt(i, X.col("#94a3b8")); }); sg.add(nim);
  const EI = []; const off = [0, 2, 8, 14];
  for (let l = 0; l < 3; l++) for (let a = 0; a < LN[l]; a++) for (let b = 0; b < LN[l + 1]; b++) EI.push([off[l] + a, off[l + 1] + b, l, a, b]);
  const ePos = new Float32Array(EI.length * 6), eCol = new Float32Array(EI.length * 6);
  EI.forEach(([a, b], i) => { ePos.set(NP[a], i * 6); ePos.set(NP[b], i * 6 + 3); });
  const eg = new T.BufferGeometry(); eg.setAttribute("position", new T.BufferAttribute(ePos, 3)); eg.setAttribute("color", new T.BufferAttribute(eCol, 3));
  const edges = new T.LineSegments(eg, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, toneMapped: false })); sg.add(edges);
  X.tag(nim, "Нейрон сүлжээний загвар (2–H–H–1, эхний 6 нейрон) — дарж сургалт эхлүүлэх/зогсоох", () => toggle());
  X.label("MLP загвар", [4.75, 3.7, -0.5]);
  const cTmp = new T.Color(), cNeg = X.col("#ef4444"), cPos = X.col("#3b82f6"), cDim = X.col("#1e293b"), cA = X.col("#fb923c"), cB = X.col("#60a5fa"), cGray = X.col("#475569");
  let probe = 0, sculptT = 0;
  function sculpt() {
    if (!net) return;
    const i = tr[probe % tr.length]; probe++;
    const o = div ? 0.5 : fwd(P[2 * i], P[2 * i + 1]);
    const act = [Yc[i] ? 1 : -1, Yc[i] ? 1 : -1, ...Array.from({ length: 6 }, (_, j) => j < H ? A1[j] : 0), ...Array.from({ length: 6 }, (_, j) => j < H ? A2[j] : 0), o * 2 - 1];
    act.forEach((a, k) => { cTmp.copy(cGray).lerp(a > 0 ? cA : cB, Math.min(1, Math.abs(a))); nim.setColorAt(k, cTmp); });
    nim.instanceColor.needsUpdate = true;
    EI.forEach(([, , l, a, b], k) => {
      const w = l === 0 ? (a < 2 && b < H ? net.w1[b * 2 + a] : 0) : l === 1 ? (a < H && b < H ? net.w2[b * H + a] : 0) : (a < H ? net.w3[a] : 0);
      cTmp.copy(cDim).lerp(w > 0 ? cPos : cNeg, Math.min(1, Math.abs(w) / 1.5)); cTmp.toArray(eCol, k * 6); cTmp.toArray(eCol, k * 6 + 3);
    });
    eg.attributes.color.needsUpdate = true;
  }
  function toggle(on = !run) {
    if (on && (done || div)) { if (div) init(); else if (ep >= X.p.ep) { X.note("Эпохын хязгаарт хүрсэн — хязгаарыг нэмэх эсвэл «Жин дахин» дарна уу"); return; } }
    run = on; X.act("train", { on: run, n: run ? "Зогсоох" : "Сургах", icon: run ? "pause" : "play" });
    if (run) { everRun = true; X.step(2); }
  }
  function finish() {
    done = true; toggle(false); X.step(3);
    const gap = (accTr - accTe) * 100, te_ = (accTe * 100).toFixed(1);
    X.result(`Эпох ${ep}: сургалтын нарийвчлал <b>${(accTr * 100).toFixed(1)}%</b>, тестийн <b>${te_}%</b>, алдагдал ${lossTr.toFixed(3)} (H = ${H}, η = ${X.p.lr}). ` +
      (accTe < 0.8 ? "Дутуу тааруулалт — далд нейрон H эсвэл эпохыг нэмж үзээрэй." : gap > 6 ? `Сургалт ба тестийн зөрүү ${gap.toFixed(1)}% — хэт тааруулалтын шинж.` : "Шийдвэрийн хил өгөгдлийг сайн ялгаж, шинэ (тест) өгөгдөлд ерөнхийлж байна."));
  }
  const plotEvery = () => Math.max(1, Math.round(X.p.ep / 240));
  D.draw = (c, W, Hh) => {
    chrome(c, W, Hh, `Нейрон сүлжээ · MLP 2–${H}–${H}–1 (tanh → sigmoid) · ${DS[X.p.ds]}`, `эпох ${ep}`);
    pnl(c, 12, 42, 576, 576);
    const S = 556, x0 = 22, y0 = 52; c.imageSmoothingEnabled = true; c.drawImage(gcv, x0, y0, S, S);
    if (!div) contour(c, x0 + S / GR / 2, y0 + S / GR / 2, S / GR);
    const px = (x) => x0 + (x + EXT) / (2 * EXT) * S, py = (y) => y0 + (EXT - y) / (2 * EXT) * S;
    for (const i of tr) dot(c, px(P[2 * i]), py(P[2 * i + 1]), 4.6, Yc[i] ? "#fdba74" : "#93c5fd", "#0b1222");
    for (const i of te) { c.lineWidth = 2.2; dot(c, px(P[2 * i]), py(P[2 * i + 1]), 5, null, Yc[i] ? "#fb923c" : "#60a5fa"); }
    rr(c, x0 + 8, y0 + 8, 268, 28, 8); c.fillStyle = "rgba(8,13,24,.75)"; c.fill();
    tx(c, "Шийдвэрийн хил  ● сургалт  ○ тест", x0 + 18, y0 + 22, { s: 13, w: 700, c: "#e2e8f0" });
    // сүлжээний диаграм
    pnl(c, 600, 42, 412, 196, "Сүлжээ", `${H * H + 5 * H + 1} параметр`);
    const lx = [650, 770, 890, 985], sh = (n) => Math.min(n, 9), ny = (n, i) => 140 + (i - (sh(n) - 1) / 2) * Math.min(19, 150 / sh(n));
    const lays = [2, H, H, 1];
    for (let l = 0; l < 3; l++) for (let a = 0; a < sh(lays[l]); a++) for (let b = 0; b < sh(lays[l + 1]); b++) {
      const w = !net ? 0 : l === 0 ? net.w1[b * 2 + a] : l === 1 ? net.w2[b * H + a] : net.w3[a];
      c.strokeStyle = w > 0 ? `rgba(96,165,250,${Math.min(0.9, Math.abs(w) / 2 + 0.05)})` : `rgba(248,113,113,${Math.min(0.9, Math.abs(w) / 2 + 0.05)})`;
      c.lineWidth = 0.4 + Math.min(2.5, Math.abs(w)); c.beginPath(); c.moveTo(lx[l], ny(lays[l], a)); c.lineTo(lx[l + 1], ny(lays[l + 1], b)); c.stroke();
    }
    lays.forEach((n, l) => { for (let i = 0; i < sh(n); i++) dot(c, lx[l], ny(n, i), 6.5, l === 0 ? "#cbd5e1" : l === 3 ? "#fb923c" : "#a78bfa", "#0b1222"); if (n > 9) tx(c, `+${n - 9}`, lx[l] + 12, ny(n, 8), { s: 11, c: "#94a3b8" }); });
    tx(c, "x₁,x₂", lx[0], 226, { s: 12, c: "#94a3b8", a: "center" }); tx(c, `далд ${H}`, lx[1], 226, { s: 12, c: "#94a3b8", a: "center" }); tx(c, `далд ${H}`, lx[2], 226, { s: 12, c: "#94a3b8", a: "center" }); tx(c, "ŷ", lx[3], 226, { s: 12, c: "#94a3b8", a: "center" });
    // алдагдлын муруй
    pnl(c, 600, 246, 412, 230, "Алдагдал (BCE)", "— сургалт  — тест");
    const xs = Math.max(10, ep), ls = hist.flatMap((h) => [h[1], h[2]]).filter((v) => isFinite(v) && v > 0), lo = Math.max(1e-4, Math.min(...ls, 0.5) * 0.7), hi = Math.max(...ls, 0.8) * 1.3;
    const ax = axes(c, 650, 276, 344, 160, [0, xs], [lo, hi], { logy: true, nx: 4, xf: (v) => v.toFixed(0) });
    clip(c, 650, 276, 344, 160); poly(c, hist.map((h) => [h[0], h[1]]), ax.X, ax.Y, "#60a5fa", 2.2); poly(c, hist.map((h) => [h[0], h[2]]), ax.X, ax.Y, "#fb923c", 2.2); c.restore();
    // нарийвчлал
    pnl(c, 600, 484, 412, 134, "Нарийвчлал");
    tx(c, "Сургалт", 616, 528, { s: 14, c: "#94a3b8" }); bar(c, 700, 520, 220, 16, accTr, "#3b82f6"); tx(c, (accTr * 100).toFixed(1) + "%", 996, 528, { s: 16, w: 800, a: "right", m: true });
    tx(c, "Тест", 616, 558, { s: 14, c: "#94a3b8" }); bar(c, 700, 550, 220, 16, accTe, "#f97316"); tx(c, (accTe * 100).toFixed(1) + "%", 996, 558, { s: 16, w: 800, a: "right", m: true });
    tx(c, div ? "⚠ Сарнисан (η хэт их) — «Жин дахин»" : run ? `Сургаж байна… η = ${X.p.lr}, багц 16, импульс 0.9` : done ? "Сургалт дууссан" : `Бэлэн · η = ${X.p.lr}`, 616, 596, { s: 13, w: 700, c: div ? "#f87171" : run ? "#86efac" : "#cbd5e1" });
  };
  return {
    title: "Нейрон сүлжээг эхнээс нь сургах (MLP, буцаан тархалт)",
    goal: "Хоёр давхар далд давхаргатай перцептроныг (MLP) JS дээр эхнээс нь сургаж, сурах хурд, далд нейроны тоо, эпохын нөлөөг шийдвэрийн хил, алдагдлын муруй, сургалт/тестийн нарийвчлалаар судлах.",
    kit: ["Компьютер (CPU, JS тооцоолол)", "Дэлгэц — шийдвэрийн хил, сүлжээ, алдагдал", "2D өгөгдлийн багц: 240 цэг (168 сургалт / 72 тест)", "MLP 2–H–H–1: tanh далд, sigmoid гаралт", "Мини-багц SGD (16), импульс 0.9"],
    theory: "<p>Нейрон: a = φ(Σ w<sub>i</sub>x<sub>i</sub> + b). Далд давхаргад <b>tanh</b>, гаралтад <b>sigmoid</b> σ(z) = 1/(1+e<sup>−z</sup>) — ангийн магадлал ŷ.</p><p>Алдагдал (хоёртын кросс-энтропи): <b>L = −[y·ln ŷ + (1−y)·ln(1−ŷ)]</b>. Буцаан тархалтаар ∂L/∂w-г гинжин дүрмээр олж, жинг <b>w ← w − η·∂L/∂w</b> (импульстэй: v ← 0.9v − η∇L, w ← w + v) гэж шинэчилнэ.</p><p>η хэт бага бол удаан сурна, хэт их бол алдагдал хэлбэлзэж <b>сарнина</b>. H цөөн бол хил энгийн (дутуу тааруулалт), олон бол нарийн хил — сургалт ба тестийн зөрүү ихсэвэл <b>хэт тааруулалт</b>. Эпох = сургалтын өгөгдлийг бүтэн нэг удаа гүйх.</p>",
    steps: ["Өгөгдлийн багцаа сонгоно (спираль, хоёр сар, цагираг, XOR)", "Далд нейроны тоо H ба сурах хурд η-г тохируулна", "«Сургах» дарж алдагдал эпох тутам буурахыг ажиглана", "Дэлгэц дээрх шийдвэрийн хил өгөгдлийг хэрхэн хуваахыг харна", "«Бүртгэх»-ээр эпох, алдагдал, нарийвчлалыг хүснэгтэд оруулна", "η-г 0.8-аас их, H = 2 болгож дутуу тааруулалт/сарнилтыг харьцуулна"],
    params: [
      { k: "ds", n: "Өгөгдлийн багц", opts: Object.entries(DS), v: "spiral" },
      { k: "hid", n: "Далд нейрон (давхарга бүрт)", u: "", min: 2, max: 24, step: 1, v: 10 },
      { k: "lr", n: "Сурах хурд η", min: 0.005, max: 1.5, step: 0.005, v: 0.05 },
      { k: "ep", n: "Эпохын хязгаар", min: 50, max: 2000, step: 50, v: 600 },
    ],
    actions: [{ k: "train", n: "Сургах", pri: true, icon: "play" }, { k: "one", n: "1 эпох", icon: "plus" }, { k: "init", n: "Жин дахин", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Эпох", y: "Алдагдал L (BCE)", logy: true, type: "line", series: [{ n: "Сургалт" }, { n: "Тест", c: "#f97316" }] },
    cols: ["Багц", "H", "η", "Эпох", "L сург.", "Нарийв. сург., %", "Нарийв. тест, %"],
    view: { pos: [1.2, 6.6, 14.2], target: [0.6, 2.2, -0.4] },
    reset() { run = false; seed = seed0(); gen(); init(); X.step(0); },
    onParam(k) {
      if (k === "ds") { gen(); init(); X.step(0); }
      if (k === "hid") { init(); X.step(1); }
      if (k === "lr") X.step(1);
      if (k === "ep" && done && ep < X.p.ep) done = false;
    },
    onAction(k) {
      if (k === "train") toggle();
      else if (k === "one") { if (div) init(); epoch(); evalAll(); hist.push([ep, lossTr, lossTe]); X.plot(0, ep, lossTr); X.plot(1, ep, lossTe); calcMap(); X.step(2); }
      else if (k === "init") { run = false; toggle(false); init(); }
      else if (k === "rec") { X.row([DS[X.p.ds], H, X.p.lr, ep, +lossTr.toFixed(4), +(accTr * 100).toFixed(1), +(accTe * 100).toFixed(1)]); X.step(4); if (X.rows.length >= 3 && new Set(X.rows.map((r) => r[1] + "|" + r[2])).size >= 2) X.step(5); }
    },
    tick(dt) {
      if (run && net) {
        const per = Math.max(1, Math.round(X.p.ep / 300)), pe = plotEvery();
        for (let s = 0; s < per && ep < X.p.ep; s++) { epoch(); if (ep % pe === 0 || ep >= X.p.ep) { evalAll(); hist.push([ep, lossTr, lossTe]); if (hist.length > 400) hist.splice(1, 1); X.plot(0, ep, lossTr); X.plot(1, ep, lossTe); } if (div) break; }
        if (div) { toggle(false); X.note("Алдагдал сарнилаа — сурах хурд η хэт их байна", true); X.result(`Эпох ${ep}: алдагдал ∞ руу сарнилаа (η = ${X.p.lr}). Сурах хурдыг багасгаад «Жин дахин» дарна уу.`); }
        else { if (ep >= 100 && accTe > 0.9) X.step(3); if (ep >= X.p.ep) { evalAll(); finish(); } }
        D.dirty();
      }
      sculptT += dt; if (sculptT > (run ? 0.12 : 0.5)) { sculptT = 0; if (run) calcMap(); sculpt(); }
      hring.material.emissiveIntensity = run ? 1.2 + 0.8 * Math.sin(performance.now() / 120) : 0.9;
    },
    read: () => [["Эпох", String(ep)], ["Алдагдал L", div ? "∞" : lossTr.toFixed(4)], ["Сургалтын нарийвчлал", (accTr * 100).toFixed(1), "%"], ["Тестийн нарийвчлал", (accTe * 100).toFixed(1), "%"]],
    busy: () => run,
    snap: () => ({ s: seed, e: ep, a: [+(accTr * 100).toFixed(1), +(accTe * 100).toFixed(1)] }),
    load(s) { if (!s) return; if (s.s && s.s !== seed) { seed = s.s; gen(); init(); } },
  };
};

/* ======================= kmeans — k дундажийн кластерчлал ======================= */
// Цэвэр k-means (үзүүлэлтгүй): тохой муруйд олон эхлэлээр ашиглана
function kmPure(P, n, k, R, maxIt = 60) {
  const C = [], A = new Int16Array(n).fill(-1), d2 = new Float64Array(n);
  let f = Math.floor(R() * n); C.push([P[2 * f], P[2 * f + 1]]);
  while (C.length < k) { let s = 0; for (let i = 0; i < n; i++) { let m = Infinity; for (const c of C) m = Math.min(m, (P[2 * i] - c[0]) ** 2 + (P[2 * i + 1] - c[1]) ** 2); d2[i] = m; s += m; } let t = R() * s, j = 0; while (j < n - 1 && (t -= d2[j]) > 0) j++; C.push([P[2 * j], P[2 * j + 1]]); }
  for (let it = 0; it < maxIt; it++) {
    let ch = 0;
    for (let i = 0; i < n; i++) { let b = 0, m = Infinity; for (let q = 0; q < k; q++) { const d = (P[2 * i] - C[q][0]) ** 2 + (P[2 * i + 1] - C[q][1]) ** 2; if (d < m) { m = d; b = q; } } if (A[i] !== b) { A[i] = b; ch++; } }
    if (!ch && it) break;
    const S = C.map(() => [0, 0, 0]); for (let i = 0; i < n; i++) { const s = S[A[i]]; s[0] += P[2 * i]; s[1] += P[2 * i + 1]; s[2]++; }
    S.forEach((s, q) => { if (s[2]) C[q] = [s[0] / s[2], s[1] / s[2]]; });
  }
  let w = 0; for (let i = 0; i < n; i++) w += (P[2 * i] - C[A[i]][0]) ** 2 + (P[2 * i + 1] - C[A[i]][1]) ** 2;
  return { C, A, w };
}
M.kmeans = (X, D) => {
  const T = X.T, N = 300, P = new Float64Array(N * 2), A = new Int16Array(N).fill(-1);
  const DATA = { b3: ["3 бүлэг", 3], b4: ["4 бүлэг", 4], b5: ["5 бүлэг", 5], an: ["Сунасан 3 бүлэг", 3] };
  let resTxt = null, seed = seed0(), K = 3, C = [], Cd = [], trails = [], it = 0, phase = 0, conv = false, run = false, acc = 0, inertia = NaN, sil = NaN, inHist = [], elbow = null, kTrue = 4, lastCh = 0, elbowPts = [];
  function gen() {
    const r = rng(seed), kt = DATA[X.p.data][1], sd = X.p.sd, cs = [], an = X.p.data === "an"; kTrue = kt;
    while (cs.length < kt) { const c = [r() * 1.4 - 0.7, r() * 1.4 - 0.7]; if (cs.every((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) > (an ? 0.62 : 0.55)) || r() < 0.002) cs.push(c); }
    for (let i = 0; i < N; i++) { const c = cs[i % kt]; let gx = gaussOf(r) * sd, gy = gaussOf(r) * sd; if (an) { const u = gx * 2.1, v = gy * 0.45; gx = u * 0.8 - v * 0.6; gy = u * 0.6 + v * 0.8; } P[2 * i] = clamp(c[0] + gx, -1.1, 1.1); P[2 * i + 1] = clamp(c[1] + gy, -1.1, 1.1); }
  }
  const d2 = (i, c) => (P[2 * i] - c[0]) ** 2 + (P[2 * i + 1] - c[1]) ** 2;
  function initC() {
    K = X.p.k; C = []; A.fill(-1);
    if (X.p.init === "pp") { const f = Math.floor(Math.random() * N); C.push([P[2 * f], P[2 * f + 1]]); while (C.length < K) { const w = []; let s = 0; for (let i = 0; i < N; i++) { const m = Math.min(...C.map((c) => d2(i, c))); w.push(m); s += m; } let t = Math.random() * s, j = 0; while (j < N - 1 && (t -= w[j]) > 0) j++; C.push([P[2 * j], P[2 * j + 1]]); } }
    else { const ids = shuffle([...Array(N).keys()]).slice(0, K); ids.forEach((i) => C.push([P[2 * i], P[2 * i + 1]])); }
    Cd = C.map((c) => c.slice()); trails = C.map((c) => [c.slice()]); it = 0; phase = 0; conv = false; inHist = []; inertia = NaN; sil = NaN; lastCh = 0; X.result(elbow ? resTxt : null); D.dirty(); sync3();
  }
  function assign() { let ch = 0; for (let i = 0; i < N; i++) { let b = 0, m = Infinity; for (let q = 0; q < K; q++) { const d = d2(i, C[q]); if (d < m) { m = d; b = q; } } if (A[i] !== b) { A[i] = b; ch++; } } return ch; }
  function update() {
    const S = C.map(() => [0, 0, 0]); for (let i = 0; i < N; i++) { const s = S[A[i]]; s[0] += P[2 * i]; s[1] += P[2 * i + 1]; s[2]++; }
    S.forEach((s, q) => { if (s[2]) C[q] = [s[0] / s[2], s[1] / s[2]]; else { const j = Math.floor(Math.random() * N); C[q] = [P[2 * j], P[2 * j + 1]]; } trails[q].push(C[q].slice()); if (trails[q].length > 40) trails[q].shift(); });
  }
  const wcss = () => { let w = 0; for (let i = 0; i < N; i++) if (A[i] >= 0) w += d2(i, C[A[i]]); return w; };
  function silhouette() {
    if (K < 2) return NaN; let tot = 0;
    for (let i = 0; i < N; i++) { const sum = new Float64Array(K), cnt = new Int32Array(K); for (let j = 0; j < N; j++) { if (i === j) continue; const d = Math.hypot(P[2 * i] - P[2 * j], P[2 * i + 1] - P[2 * j + 1]); sum[A[j]] += d; cnt[A[j]]++; }
      const a = cnt[A[i]] ? sum[A[i]] / cnt[A[i]] : 0; let b = Infinity; for (let q = 0; q < K; q++) if (q !== A[i] && cnt[q]) b = Math.min(b, sum[q] / cnt[q]); tot += isFinite(b) ? (b - a) / Math.max(a, b) : 0; }
    return tot / N;
  }
  function stepOnce() {
    if (conv) return;
    if (phase === 0) { lastCh = assign(); phase = 1; if (it === 0) inertia = wcss(); if (it > 0 && lastCh === 0) { conv = true; finishRun(); } X.step(1); }
    else { update(); it++; phase = 0; inertia = wcss(); inHist.push([it, inertia]); if (it >= 60) { conv = true; finishRun(); } X.step(2); }
    sync3(); D.dirty();
  }
  function finishRun() {
    run = false; X.act("auto", { on: false, n: "Автомат", icon: "play" }); sil = silhouette(); X.plot(1, K, +inertia.toFixed(4)); X.step(3);
    if (!elbow) X.result(`k = ${K}: ${it} давталтаар нийлсэн, инерци J = ${inertia.toFixed(3)}, силуэт ${sil.toFixed(3)}. «Тохой муруй»-гаар оновчтой k-г тодорхойлно уу.`);
  }
  function elbowRun() {
    const pts = [];
    for (let k = 1; k <= 8; k++) { let best = Infinity; for (let r = 0; r < 4; r++) best = Math.min(best, kmPure(P, N, k, Math.random).w); pts.push([k, +best.toFixed(4)]); }
    // «Kneedle»: хэвийн болгосон муруйгаас эхний ба сүүлийн цэгийг холбосон шулуун хүртэлх хамгийн их зай
    const y0 = pts[0][1], y1 = pts[7][1]; let bk = 2, bd = -1;
    pts.forEach(([k, y]) => { const xn = (k - 1) / 7, yn = (y - y1) / ((y0 - y1) || 1), d = (1 - xn) - yn; if (d > bd) { bd = d; bk = k; } });
    elbow = bk; elbowPts = pts; X.plotSet(0, pts); X.chartCfg({ lines: [{ x: bk, n: `тохой k = ${bk}`, c: "#e11d48" }] });
    const r = kmPure(P, N, bk, Math.random); const save = { A: A.slice(), K, C };
    K = bk; C = r.C; A.set(r.A); const s = silhouette(); K = save.K; C = save.C; A.set(save.A);
    resTxt = `Тохойн арга: WCSS муруйн нугалаа <b>k = ${bk}</b> (өгөгдөл жинхэнэдээ ${kTrue} бүлэгтэй${bk === kTrue ? " — зөв олсон" : ""}); k = ${bk} үед J = ${pts[bk - 1][1].toFixed(3)}, силуэт ${s.toFixed(2)}. k-г цааш нэмэхэд J бага л буурна.`;
    X.result(resTxt); X.step(4);
  }
  /* ---- 3D: өгөгдлийн голограм самбар ---- */
  const gb = glassBoard(X, 4.75, -0.6, 2.9, 2.9, -0.3, 0.55);
  const pim = new T.InstancedMesh(new T.SphereGeometry(0.035, 8, 6), new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.4, emissive: X.col("#1e293b"), emissiveIntensity: 0.5 }), N);
  const cim = new T.InstancedMesh(new T.OctahedronGeometry(0.11), new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.3, emissive: X.col("#ffffff"), emissiveIntensity: 0.35 }), 8);
  gb.g.add(pim, cim);
  const m4 = new T.Matrix4(), cG = X.col("#94a3b8"), PCOL = PALC.map((h) => X.col(h));
  const at = (x, y, dz) => gb.map((x + 1.15) / 2.3, (y + 1.15) / 2.3, dz);
  for (let i = 0; i < N; i++) pim.setColorAt(i, cG); for (let q = 0; q < 8; q++) { cim.setColorAt(q, PCOL[q]); m4.makeScale(0, 0, 0); cim.setMatrixAt(q, m4); }
  X.tag(gb.plane, "Өгөгдлийн голограм — дарж нэг алхам хийх", () => { stepOnce(); });
  X.label("Өгөгдлийн самбар", [4.75, 4.05, -0.6]);
  function sync3() {
    for (let i = 0; i < N; i++) { const p = at(P[2 * i], P[2 * i + 1], 0.03); m4.makeTranslation(p[0], p[1], p[2]); pim.setMatrixAt(i, m4); pim.setColorAt(i, A[i] >= 0 ? PCOL[A[i] % 8] : cG); }
    pim.instanceMatrix.needsUpdate = true; pim.instanceColor.needsUpdate = true;
  }
  function syncC(t) {
    for (let q = 0; q < 8; q++) { if (q < Cd.length) { const p = at(Cd[q][0], Cd[q][1], 0.09); m4.makeRotationY(t * 2 + q); m4.setPosition(p[0], p[1], p[2]); } else m4.makeScale(0, 0, 0); cim.setMatrixAt(q, m4); }
    cim.instanceMatrix.needsUpdate = true;
  }
  const VG = 64, vcv = canvas(VG, VG), vctx = vcv.getContext("2d"), vimg = vctx.createImageData(VG, VG);
  D.draw = (c, W, H) => {
    chrome(c, W, H, `k дундаж (k-means) · ${N} цэг · k = ${K} · ${X.p.init === "pp" ? "k-means++" : "санамсаргүй эхлэл"}`, `давталт ${it}`);
    pnl(c, 12, 42, 576, 576);
    const S = 556, x0 = 22, y0 = 52, E = 1.15, px = (x) => x0 + (x + E) / (2 * E) * S, py = (y) => y0 + (E - y) / (2 * E) * S;
    if (Cd.length && (it > 0 || phase === 1)) {
      for (let r = 0; r < VG; r++) for (let q = 0; q < VG; q++) { const x = -E + 2 * E * (q + 0.5) / VG, y = E - 2 * E * (r + 0.5) / VG; let b = 0, m = Infinity; Cd.forEach((cc, k) => { const d = (x - cc[0]) ** 2 + (y - cc[1]) ** 2; if (d < m) { m = d; b = k; } }); const rgb = hex2rgb(PALC[b % 8]), k4 = (r * VG + q) * 4; vimg.data[k4] = 11 + rgb[0] * 0.2; vimg.data[k4 + 1] = 18 + rgb[1] * 0.2; vimg.data[k4 + 2] = 34 + rgb[2] * 0.2; vimg.data[k4 + 3] = 255; }
      vctx.putImageData(vimg, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(vcv, x0, y0, S, S); c.imageSmoothingEnabled = true;
    }
    for (let i = 0; i < N; i++) dot(c, px(P[2 * i]), py(P[2 * i + 1]), 4, A[i] >= 0 ? PALC[A[i] % 8] : "#94a3b8", "rgba(8,13,24,.8)");
    trails.forEach((tr, q) => { if (q < Cd.length) poly(c, tr.map((p) => [p[0], p[1]]), px, py, "rgba(255,255,255,.55)", 1.6, [4, 3]); });
    Cd.forEach((cc, q) => { const x = px(cc[0]), y = py(cc[1]); c.save(); c.translate(x, y); c.rotate(Math.PI / 4); c.fillStyle = PALC[q % 8]; c.strokeStyle = "#fff"; c.lineWidth = 3; c.fillRect(-9, -9, 18, 18); c.strokeRect(-9, -9, 18, 18); c.restore(); tx(c, "μ" + (q + 1), x + 13, y - 12, { s: 13, w: 800, c: "#fff" }); });
    // алгоритм
    pnl(c, 600, 42, 412, 182, "Алгоритм (Ллойд)");
    const lines = ["1. k төв сонгох (" + (X.p.init === "pp" ? "k-means++" : "санамсаргүй") + ")", "2. Цэг бүрийг хамгийн ойр төвд оноох", "3. Төвийг цэгүүдийнхээ дунджид шилжүүлэх", "4. Оноолт өөрчлөгдөхгүй болтол 2–3 давтах"];
    const hl = conv ? 3 : it === 0 && phase === 0 ? 0 : phase === 1 ? 1 : 2;
    lines.forEach((s, i) => { if (i === hl) { rr(c, 610, 62 + i * 30, 392, 26, 6); c.fillStyle = "rgba(59,130,246,.28)"; c.fill(); } tx(c, s, 620, 75 + i * 30, { s: 14, w: i === hl ? 800 : 600, c: i === hl ? "#fff" : "#cbd5e1" }); });
    tx(c, "J = Σ ‖xᵢ − μ_c(i)‖²  →  min", 620, 202, { s: 14, w: 700, c: "#fde68a", m: true });
    // инерци ↔ давталт
    pnl(c, 600, 232, 412, 186, "Инерци J ба давталт", conv ? `нийлсэн · ${lastCh} өөрчлөлт` : `өөрчлөгдсөн цэг: ${lastCh}`);
    const iv = inHist.map((p) => p[1]), axI = axes(c, 650, 262, 344, 120, [0, Math.max(5, it)], [0, Math.max(0.5, ...iv, inertia || 0) * 1.1], { nx: 5, ny: 3, xf: (v) => v.toFixed(0) });
    poly(c, inHist, axI.X, axI.Y, "#fde047", 2.4); inHist.forEach(([a, b]) => dot(c, axI.X(a), axI.Y(b), 3.2, "#fde047"));
    // тохой
    pnl(c, 600, 426, 412, 192, "Тохойн арга", elbow ? `k* = ${elbow}` : "«Тохой муруй» дарна уу");
    if (elbowPts.length) { const axE = axes(c, 650, 456, 344, 124, [1, 8], [0, elbowPts[0][1] * 1.1], { nx: 7, ny: 3, xf: (v) => v.toFixed(0) }); poly(c, elbowPts, axE.X, axE.Y, "#38bdf8", 2.4); elbowPts.forEach(([a, b]) => dot(c, axE.X(a), axE.Y(b), a === elbow ? 7 : 3.5, a === elbow ? "#e11d48" : "#38bdf8")); }
    else tx(c, `Жинхэнэ бүлэг: ${kTrue} · σ = ${X.p.sd}`, 620, 520, { s: 14, c: "#94a3b8" });
  };
  return {
    title: "Кластерчлал: k дундажийн алгоритм ба тохойн арга",
    goal: "k-means алгоритмыг алхам алхмаар ажиглаж (оноох → дундаж руу шилжүүлэх), инерци (WCSS) буурч нийлэхийг харж, тохойн арга ба силуэтийн коэффициентоор оновчтой кластерын тоог тодорхойлох.",
    kit: ["Компьютер, дэлгэц (кластерын зураг, инерцийн график)", "Өгөгдлийн голограм самбар (300 цэг)", "Синтетик 2D өгөгдөл (Гауссын бүлгүүд)", "Эхлэл: санамсаргүй (Forgy) эсвэл k-means++"],
    theory: "<p>Зорилго: <b>J = Σ<sub>i</sub> ‖x<sub>i</sub> − μ<sub>c(i)</sub>‖²</b> (инерци, WCSS)-ийг багасгах. Ллойдын давталт: (1) цэг бүрийг хамгийн ойр төвд <b>оноох</b>; (2) төв бүрийг өөрт оногдсон цэгүүдийн <b>дундаж</b> болгох. Алхам бүрт J буурах тул алгоритм заавал нийлнэ, гэхдээ орон нутгийн минимумд гацаж болно — <b>k-means++</b> эхлэл (D² жингээр) үүнийг багасгана.</p><p><b>Тохойн арга:</b> k = 1…8-д J-г зурж, буурах хурд огцом удааширсан «тохой» цэгийг сонгоно. <b>Силуэт</b> s = (b − a)/max(a, b) ∈ [−1, 1] — 1-д ойр бол кластерууд сайн тусгаарлагдсан.</p>",
    steps: ["Өгөгдөл, k ба эхлэлийн аргаа сонгоно", "«Алхам» — цэгүүд хамгийн ойр төвдөө оноогдоно", "Дахин «Алхам» — төвүүд дундаж руу шилжиж, J буурна", "Оноолт өөрчлөгдөхгүй болтол давтаж нийлүүлнэ (эсвэл «Автомат»)", "«Тохой муруй»-гаар k = 1…8-ийн J-г зурж оновчтой k-г олно", "Үр дүнгээ бүртгэж, k-means++ ба санамсаргүй эхлэлийг харьцуулна"],
    params: [
      { k: "k", n: "Кластерын тоо k", min: 1, max: 8, step: 1, v: 3 },
      { k: "data", n: "Өгөгдөл", opts: Object.entries(DATA).map(([k, v]) => [k, v[0]]), v: "b4" },
      { k: "init", n: "Эхлэл", opts: [["rnd", "Санамсаргүй (Forgy)"], ["pp", "k-means++"]], v: "rnd" },
      { k: "sd", n: "Бүлгийн тархалт σ", min: 0.04, max: 0.3, step: 0.01, v: 0.12 },
    ],
    actions: [{ k: "step", n: "Алхам", pri: true, icon: "plus" }, { k: "auto", n: "Автомат", icon: "play" }, { k: "new", n: "Шинэ эхлэл", icon: "shuffle" }, { k: "elbow", n: "Тохой муруй", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Кластерын тоо k", y: "Инерци J (WCSS)", type: "both", xr: [1, 8], series: [{ n: "Тохой муруй" }, { n: "Таны гүйлт", c: "#e11d48" }] },
    cols: ["k", "Эхлэл", "Давталт", "Инерци J", "Силуэт"],
    view: { pos: [1.2, 6.6, 14.2], target: [0.6, 2.2, -0.4] },
    reset() { seed = seed0(); elbow = null; elbowPts = []; resTxt = null; run = false; gen(); X.plotClear(); X.chartCfg({ lines: [] }); initC(); X.step(0); },
    onParam(k) {
      if (k === "data" || k === "sd") { gen(); elbow = null; elbowPts = []; resTxt = null; X.plotClear(); X.chartCfg({ lines: [] }); initC(); }
      else initC();
      X.step(0);
    },
    onAction(k) {
      if (k === "step") stepOnce();
      else if (k === "auto") { if (conv) initC(); run = !run; acc = 1; X.act("auto", { on: run, n: run ? "Зогсоох" : "Автомат", icon: run ? "pause" : "play" }); }
      else if (k === "new") { run = false; X.act("auto", { on: false, n: "Автомат", icon: "play" }); initC(); }
      else if (k === "elbow") elbowRun();
      else if (k === "rec") { if (!isFinite(sil) && conv) sil = silhouette(); X.row([K, X.p.init === "pp" ? "k-means++" : "санамсаргүй", it, +(inertia || 0).toFixed(4), isFinite(sil) ? +sil.toFixed(3) : "—"]); X.step(5); }
    },
    tick(dt, t) {
      if (run) { acc += dt; if (acc > 0.45) { acc = 0; stepOnce(); } }
      let mv = 0; const k = 1 - Math.exp(-dt * 7);
      Cd.forEach((cd, q) => { if (!C[q]) return; mv += Math.abs(C[q][0] - cd[0]) + Math.abs(C[q][1] - cd[1]); cd[0] += (C[q][0] - cd[0]) * k; cd[1] += (C[q][1] - cd[1]) * k; });
      if (mv > 1e-3) D.dirty(); syncC(t);
    },
    read: () => [["k", String(K)], ["Давталт", String(it)], ["Инерци J", isFinite(inertia) ? inertia.toFixed(3) : "—"], ["Силуэт", isFinite(sil) ? sil.toFixed(3) : "—"], ["Төлөв", conv ? "нийлсэн" : run ? "ажиллаж байна" : "алхамаар"]],
    busy: () => run,
    snap: () => ({ s: seed, C: C.map((c) => [+c[0].toFixed(4), +c[1].toFixed(4)]), it, ph: phase, cv: conv }),
    load(s) { if (!s) return; if (s.s !== seed) { seed = s.s; gen(); } if (Array.isArray(s.C)) { C = s.C.map((c) => c.slice()); K = C.length; Cd = C.map((c) => c.slice()); trails = C.map((c) => [c.slice()]); it = s.it || 0; phase = s.ph || 0; conv = !!s.cv; if (it > 0 || phase) assign(); inertia = it ? wcss() : NaN; sync3(); D.dirty(); } },
  };
};

/* ======================= reg — олон гишүүнтийн регресс, хэт тааруулалт ======================= */
function lsq(x, y, d) {
  const m = d + 1, A = Array.from({ length: m }, () => new Float64Array(m + 1)), pw = new Float64Array(2 * d + 1);
  for (let i = 0; i < x.length; i++) { pw[0] = 1; for (let k = 1; k <= 2 * d; k++) pw[k] = pw[k - 1] * x[i]; for (let a = 0; a < m; a++) { for (let b = 0; b < m; b++) A[a][b] += pw[a + b]; A[a][m] += pw[a] * y[i]; } }
  for (let a = 0; a < m; a++) A[a][a] += 1e-9 * (1 + A[a][a]);
  for (let i = 0; i < m; i++) { let p = i; for (let r = i + 1; r < m; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; const t = A[i]; A[i] = A[p]; A[p] = t; const piv = A[i][i] || 1e-300; for (let r = i + 1; r < m; r++) { const f = A[r][i] / piv; if (f) for (let c = i; c <= m; c++) A[r][c] -= f * A[i][c]; } }
  const c = new Float64Array(m); for (let i = m - 1; i >= 0; i--) { let s = A[i][m]; for (let k = i + 1; k < m; k++) s -= A[i][k] * c[k]; c[i] = s / (A[i][i] || 1e-300); }
  return c;
}
const pev = (c, x) => { let s = 0; for (let k = c.length - 1; k >= 0; k--) s = s * x + c[k]; return s; };
M.reg = (X, D) => {
  const T = X.T, FNS = { sin: ["sin(πx)", (x) => Math.sin(Math.PI * x)], cubic: ["x³ − 0.6x", (x) => x * x * x - 0.6 * x], runge: ["1/(1+25x²) — Рунге", (x) => 1 / (1 + 25 * x * x)], lin: ["0.8x + 0.2 — шугаман", (x) => 0.8 * x + 0.2] };
  let seed = seed0(), xs = [], ys = [], vx = [], vy = [], cur = null, curve = [], prev = [], morph = 1, sweep = null, sw = [], best = null, fitted = false;
  const NC = 120;
  function gen() { const r = rng(seed), n = X.p.n, sd = X.p.noise, f = FNS[X.p.fn][1]; xs = []; ys = []; vx = []; vy = []; for (let i = 0; i < n; i++) { const x = r() * 2 - 1; xs.push(x); ys.push(f(x) + gaussOf(r) * sd); } for (let i = 0; i < 60; i++) { const x = r() * 2 - 1; vx.push(x); vy.push(f(x) + gaussOf(r) * sd); } }
  const mse = (c, x, y) => { let s = 0; for (let i = 0; i < x.length; i++) s += (pev(c, x[i]) - y[i]) ** 2; return s / x.length; };
  function cv5(d) { const n = xs.length, idx = shuffle([...Array(n).keys()], rng(seed + 7)); let tot = 0, cnt = 0; for (let f = 0; f < 5; f++) { const tx_ = [], ty = [], hx = [], hy = []; idx.forEach((i, j) => (j % 5 === f ? (hx.push(xs[i]), hy.push(ys[i])) : (tx_.push(xs[i]), ty.push(ys[i])))); if (!hx.length || !tx_.length) continue; const c = lsq(tx_, ty, d); for (let i = 0; i < hx.length; i++) tot += (pev(c, hx[i]) - hy[i]) ** 2; cnt += hx.length; } return tot / Math.max(1, cnt); }
  function evalD(d) { const c = lsq(xs, ys, d), va = mse(c, vx, vy), mv = vy.reduce((s, v) => s + v, 0) / vy.length, st = vy.reduce((s, v) => s + (v - mv) ** 2, 0) / vy.length; return { d, c, tr: mse(c, xs, ys), va, cv: cv5(d), r2: 1 - va / (st || 1) }; }
  const sample = (c) => Array.from({ length: NC }, (_, i) => { const x = -1.02 + 2.04 * i / (NC - 1); return [x, c ? pev(c, x) : 0]; });
  function fitNow(d, anim = true) { cur = evalD(d); prev = curve.length ? curve.map((p) => p.slice()) : sample(null); curve = sample(cur.c); morph = anim ? 0 : 1; fitted = true; D.dirty(); }
  const shown = () => morph >= 1 ? curve : curve.map((p, i) => [p[0], lerp(prev[i]?.[1] ?? 0, p[1], ease(morph))]);
  /* ---- 3D: шилэн самбар дээрх цэгүүд ба муруй ---- */
  const gb = glassBoard(X, 4.7, -0.6, 3.2, 2.6, -0.3, 0.55), YR = 1.8;
  const at = (x, y, dz = 0.03) => gb.map((x + 1.05) / 2.1, clamp((y + YR) / (2 * YR), -0.02, 1.02), dz);
  const pim = new T.InstancedMesh(new T.SphereGeometry(0.045, 10, 8), X.mat("#60a5fa", { e: "#1d4ed8", ei: 0.6 }), 60); gb.g.add(pim);
  const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.BufferAttribute(new Float32Array(NC * 3), 3));
  const fitLine = new T.Line(lg, new T.LineBasicMaterial({ color: X.col("#4ade80"), toneMapped: false })); gb.g.add(fitLine);
  const tg = new T.BufferGeometry(); tg.setAttribute("position", new T.BufferAttribute(new Float32Array(NC * 3), 3));
  const trueLine = new T.Line(tg, new T.LineBasicMaterial({ color: X.col("#cbd5e1"), transparent: true, opacity: 0.55, toneMapped: false })); gb.g.add(trueLine);
  X.tag(gb.plane, "Регрессийн голограм — дарж одоогийн зэргээр тааруулах", () => fitNow(X.p.deg));
  X.label("Регрессийн самбар", [4.7, 3.75, -0.6]);
  const m4 = new T.Matrix4();
  function sync3() {
    for (let i = 0; i < 60; i++) { if (i < xs.length) { const p = at(xs[i], ys[i]); m4.makeTranslation(p[0], p[1], p[2]); } else m4.makeScale(0, 0, 0); pim.setMatrixAt(i, m4); } pim.instanceMatrix.needsUpdate = true;
    const f = FNS[X.p.fn][1], ta = tg.attributes.position; for (let i = 0; i < NC; i++) { const x = -1.02 + 2.04 * i / (NC - 1), p = at(x, f(x), 0.01); ta.setXYZ(i, p[0], p[1], p[2]); } ta.needsUpdate = true;
  }
  function syncLine() { fitLine.visible = fitted; if (!fitted || !curve.length) return; const a = lg.attributes.position, s = shown(); for (let i = 0; i < NC; i++) { const p = at(s[i][0], fitted ? s[i][1] : -9, 0.05); a.setXYZ(i, p[0], p[1], p[2]); } a.needsUpdate = true; }
  D.draw = (c, W, H) => {
    const d = cur?.d ?? X.p.deg;
    chrome(c, W, H, `Олон гишүүнтийн регресс · f(x) = ${FNS[X.p.fn][0]} · n = ${xs.length}, σ = ${X.p.noise}`, sweep ? `шүүрдэлт d = ${sweep.d}` : `d = ${d}`);
    pnl(c, 12, 42, 600, 576);
    const ax = axes(c, 62, 62, 530, 500, [-1, 1], [-YR, YR], { nx: 4, ny: 6, xl: "x", yl: "y", yo: 34 });
    clip(c, 62, 62, 530, 500);
    const f = FNS[X.p.fn][1]; poly(c, sample(null).map(([x]) => [x, f(x)]), ax.X, ax.Y, "rgba(203,213,225,.55)", 2, [7, 5]);
    vx.forEach((x, i) => dot(c, ax.X(x), ax.Y(vy[i]), 3.6, null, "rgba(251,146,60,.8)"));
    xs.forEach((x, i) => dot(c, ax.X(x), ax.Y(ys[i]), 5, "#60a5fa", "#0b1222"));
    if (fitted) poly(c, shown(), ax.X, ax.Y, "#4ade80", 3.2);
    c.restore();
    tx(c, "● сургалт   ○ баталгаажуулалт   - - жинхэнэ f(x)   — загвар", 72, 600, { s: 13, c: "#cbd5e1" });
    // алдааны хүснэгт
    pnl(c, 624, 42, 388, 236, `Зэрэг d = ${d}`, `${d + 1} коэффициент`);
    const rowsT = cur ? [["Сургалтын MSE", cur.tr, "#60a5fa"], ["Баталгаажуулалт MSE", cur.va, "#fb923c"], ["5-fold CV MSE", cur.cv, "#a78bfa"]] : [];
    rowsT.forEach(([n, v, cc], i) => { const y = 82 + i * 46; tx(c, n, 640, y, { s: 14, c: "#cbd5e1" }); tx(c, nf(v, 4), 996, y, { s: 16, w: 800, a: "right", m: true, c: cc }); bar(c, 640, y + 13, 356, 8, clamp((Math.log10(v) + 4) / 5, 0, 1), cc); });
    if (cur) { tx(c, `R² (баталгаажуулалт) = ${cur.r2.toFixed(3)}`, 640, 232, { s: 14, w: 700, c: cur.r2 > 0.9 ? "#86efac" : cur.r2 > 0.5 ? "#fde68a" : "#fca5a5" }); tx(c, cur.va > 3 * cur.tr && cur.d > 3 ? "⚠ Хэт тааруулалт: шуугианыг цээжилж байна" : cur.tr > 0.05 + X.p.noise ** 2 * 2 ? "Дутуу тааруулалт: загвар хэт энгийн" : "Тэнцвэртэй загвар", 640, 260, { s: 13, w: 700, c: "#e2e8f0" }); }
    else tx(c, "«Тааруулах» эсвэл «Зэрэг 1–10» дарна уу", 640, 120, { s: 14, c: "#94a3b8" });
    // коэффициентүүд
    pnl(c, 624, 286, 388, 332, "Коэффициент |cₖ| (лог)", "хөх +, улаан −");
    if (cur) { const n = cur.c.length, bw = Math.min(30, 340 / n); for (let k = 0; k < n; k++) { const v = cur.c[k], hgt = clamp((Math.log10(Math.abs(v) + 1e-6) + 3) / 7, 0, 1) * 220, x = 646 + k * (bw + 4); c.fillStyle = v >= 0 ? "#3b82f6" : "#ef4444"; c.fillRect(x, 560 - hgt, bw, hgt); tx(c, "c" + k, x + bw / 2, 574, { s: 11, c: "#94a3b8", a: "center" }); }
      tx(c, `max |c| = ${sci(Math.max(...Array.from(cur.c, Math.abs)), 1)}`, 640, 600, { s: 13, w: 700, c: "#fde68a" }); for (const [lv, lb] of [[0, "1"], [3, "10³"]]) { const yy = 560 - (lv + 3) / 7 * 220; c.strokeStyle = "rgba(148,163,184,.3)"; c.beginPath(); c.moveTo(640, yy); c.lineTo(1000, yy); c.stroke(); tx(c, lb, 1000, yy - 7, { s: 10, c: "#94a3b8", a: "right" }); } }
  };
  function finishSweep() {
    if (!sw.length) return; best = sw.reduce((a, b) => (b.cv < a.cv ? b : a)); const hi = sw[sw.length - 1], lo = sw[0];
    X.result(`5-fold кросс-валидацийн алдаа хамгийн бага: <b>d = ${best.d}</b> (CV MSE = ${best.cv.toFixed(4)}, шуугианы σ² = ${(X.p.noise ** 2).toFixed(4)}). d = ${hi.d}: сургалтын MSE ${hi.tr.toFixed(4)} ↓ боловч баталгаажуулалт ${hi.va.toFixed(3)} ↑ → <b>хэт тааруулалт</b>; d = ${lo.d}: хоёулаа их (${lo.tr.toFixed(3)}) → дутуу тааруулалт.`);
    X.step(4); X.setParam("deg", best.d); fitNow(best.d);
  }
  return {
    title: "Регресс ба таамаглал: олон гишүүнт, хэт тааруулалт, кросс-валидаци",
    goal: "Шуугиантай өгөгдөлд 1–10 зэргийн олон гишүүнтийг хамгийн бага квадратын аргаар тааруулж, сургалт/баталгаажуулалтын алдааны U муруй, 5-fold кросс-валидациар оновчтой загварыг сонгох, хэт тааруулалтыг таних.",
    kit: ["Компьютер, дэлгэц (тархалтын диаграм, алдааны хүснэгт)", "Регрессийн голограм самбар", "Сургалтын өгөгдөл n цэг + баталгаажуулалтын 60 цэг", "Хамгийн бага квадратын арга (нормаль тэгшитгэл, Гауссын арга)"],
    theory: "<p>Загвар: <b>ŷ = c<sub>0</sub> + c<sub>1</sub>x + … + c<sub>d</sub>x<sup>d</sup></b>. Коэффициентийг <b>(AᵀA)c = Aᵀy</b> нормаль тэгшитгэлээр олно (A — Вандермондын матриц).</p><p>Алдаа: MSE = (1/n)Σ(ŷ<sub>i</sub> − y<sub>i</sub>)². Зэрэг d өсөхөд <b>сургалтын</b> алдаа үргэлж буурна, харин шинэ өгөгдөл дээрх (<b>баталгаажуулалтын</b>) алдаа эхлээд буурч, дараа нь өснө — <b>хазайлт–хэлбэлзлийн тэнцвэр</b>. Хэт тааруулалтын үед коэффициентүүд асар том болж муруй цэгүүдийн хооронд хэлбэлзэнэ (Рунгегийн үзэгдэл).</p><p><b>k-fold кросс-валидаци:</b> өгөгдлийг 5 хэсэгт хувааж, 4-өөр сургаж 1-ээр шалгахыг 5 удаа давтан дундажлана — тусдаа тест өгөгдөлгүйгээр загвар сонгох арга.</p>",
    steps: ["Жинхэнэ функц, цэгийн тоо n, шуугиан σ-г сонгоно", "Зэрэг d = 1 үед «Тааруулах» — дутуу тааруулалтыг харна", "Зэргийг нэмж (d = 3…5) алдаа хэрхэн буурахыг ажиглана", "d = 10 үед муруйн хэлбэлзэл, коэффициентийн өсөлтийг харна", "«Зэрэг 1–10» — U муруйгаас CV-ээр оновчтой d-г олно", "Үр дүнг бүртгэж, n-ийг нэмэхэд хэт тааруулалт хэрхэн багасахыг шалгана"],
    params: [
      { k: "fn", n: "Жинхэнэ функц", opts: Object.entries(FNS).map(([k, v]) => [k, v[0]]), v: "sin" },
      { k: "deg", n: "Олон гишүүнтийн зэрэг d", min: 1, max: 10, step: 1, v: 1 },
      { k: "n", n: "Сургалтын цэг n", min: 8, max: 60, step: 1, v: 15 },
      { k: "noise", n: "Шуугиан σ", min: 0.02, max: 0.5, step: 0.01, v: 0.15 },
    ],
    actions: [{ k: "fit", n: "Тааруулах", pri: true, icon: "check" }, { k: "sweep", n: "Зэрэг 1–10", icon: "zap" }, { k: "new", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Олон гишүүнтийн зэрэг d", y: "MSE (лог)", logy: true, type: "both", xr: [1, 10], series: [{ n: "Сургалт" }, { n: "Баталгаажуулалт", c: "#f97316" }, { n: "5-fold CV", c: "#7c3aed" }] },
    cols: ["f(x)", "n", "σ", "d", "MSE сург.", "MSE батал.", "MSE CV"],
    view: { pos: [1.2, 6.6, 14.2], target: [0.6, 2.2, -0.4] },
    reset() { seed = seed0(); gen(); sweep = null; sw = []; best = null; fitted = false; cur = null; curve = []; X.plotClear(); X.result(null); sync3(); syncLine(); X.step(0); D.dirty(); },
    onParam(k) {
      if (k === "deg") { if (!sweep) { fitNow(X.p.deg); if (X.p.deg >= 3 && X.p.deg <= 5) X.step(2); if (X.p.deg >= 9) X.step(3); } return; }
      sweep = null; gen(); sync3(); sw = []; X.plotClear(); X.result(null); if (fitted) fitNow(cur?.d ?? X.p.deg, false); X.step(0);
    },
    onAction(k) {
      if (k === "fit") { fitNow(X.p.deg); X.step(X.p.deg === 1 ? 1 : X.p.deg >= 9 ? 3 : 2); }
      else if (k === "sweep") { if (sweep) return; sweep = { d: 0, t: 1 }; sw = []; X.plotClear(); }
      else if (k === "new") { sweep = null; seed = seed0(); gen(); sync3(); sw = []; X.plotClear(); X.result(null); if (fitted) fitNow(cur?.d ?? X.p.deg, false); }
      else if (k === "rec") { const e = cur || evalD(X.p.deg); X.row([FNS[X.p.fn][0].split(" — ")[0], xs.length, X.p.noise, e.d, +e.tr.toFixed(5), +e.va.toFixed(5), +e.cv.toFixed(5)]); X.step(5); }
    },
    tick(dt) {
      if (morph < 1) { morph = Math.min(1, morph + dt / 0.55); syncLine(); D.dirty(); }
      if (sweep) { sweep.t += dt; if (sweep.t > 0.45) { sweep.t = 0; sweep.d++; if (sweep.d > 10) { sweep = null; finishSweep(); } else { fitNow(sweep.d); sw.push(cur); X.plot(0, cur.d, cur.tr); X.plot(1, cur.d, cur.va); X.plot(2, cur.d, cur.cv); } } }
    },
    read: () => { const e = cur; return [["Зэрэг d", String(e?.d ?? X.p.deg)], ["Сургалтын MSE", e ? e.tr.toFixed(4) : "—"], ["Баталгаажуулалт MSE", e ? e.va.toFixed(4) : "—"], ["CV MSE (5-fold)", e ? e.cv.toFixed(4) : "—"], ["R² (батал.)", e ? e.r2.toFixed(3) : "—"]]; },
    busy: () => !!sweep,
    snap: () => ({ s: seed, d: cur?.d ?? 0 }),
    load(s) { if (!s) return; if (s.s !== seed) { seed = s.s; gen(); sync3(); } if (s.d) fitNow(s.d, false); },
  };
};

/* ======================= conv — зургийн конволюц, ирмэг, сегментчлэл ======================= */
M.conv = (X, D) => {
  const T = X.T, S = 96, NP = S * S, clean = new Float32Array(NP), inp = new Float32Array(NP), raw = new Float32Array(NP), out = new Float32Array(NP), lab = new Int32Array(NP), q = new Int32Array(NP);
  const KER = {
    id: ["Ижил (identity)", [0, 0, 0, 0, 1, 0, 0, 0, 0], 1, ""], box: ["Бүдгэрүүлэх (дундаж)", [1, 1, 1, 1, 1, 1, 1, 1, 1], 1 / 9, "1/9"], gauss: ["Гауссын бүдгэрүүлэлт", [1, 2, 1, 2, 4, 2, 1, 2, 1], 1 / 16, "1/16"],
    sharp: ["Хурцлах", [0, -1, 0, -1, 5, -1, 0, -1, 0], 1, ""], sobx: ["Собел Gx (босоо ирмэг)", [-1, 0, 1, -2, 0, 2, -1, 0, 1], 1, ""], soby: ["Собел Gy (хэвтээ ирмэг)", [-1, -2, -1, 0, 0, 0, 1, 2, 1], 1, ""],
    sobel: ["Собел |G| (бүх ирмэг)", null, 1, ""], lap: ["Лапласиан", [0, 1, 0, 1, -4, 1, 0, 1, 0], 1, ""], emb: ["Товойлгох (emboss)", [-2, -1, 0, -1, 1, 1, 0, 1, 2], 1, ""],
  };
  const IMG = { shapes: "Геометр дүрсүүд", cells: "Эсүүд (микроскоп)", text: "Бичвэр «ИИ»", scene: "Ландшафт" };
  const EDGE = new Set(["sobx", "soby", "sobel", "lap"]);
  let seed = seed0(), scan = -1, applied = false, segOn = false, nObj = 0, area = 0, psIn = NaN, psOut = NaN, otsuT = 128, edgePct = 0, kUsed = "gauss", sizes = [];
  const icv = canvas(S, S), ictx = icv.getContext("2d", { willReadFrequently: true });
  function gen() {
    const r = rng(seed), c = ictx, im = X.p.img, g = (v) => `rgb(${v},${v},${v})`;
    c.save(); c.fillStyle = "#000"; c.fillRect(0, 0, S, S);
    if (im === "shapes") { c.fillStyle = g(40); c.fillRect(0, 0, S, S); c.fillStyle = g(225); c.beginPath(); c.arc(27, 28, 16, 0, TAU); c.fill(); c.fillStyle = g(165); c.fillRect(52, 13, 32, 26); c.fillStyle = g(125); c.beginPath(); c.moveTo(12, 86); c.lineTo(36, 50); c.lineTo(58, 86); c.fill(); c.strokeStyle = g(200); c.lineWidth = 5; c.beginPath(); c.arc(74, 68, 13, 0, TAU); c.stroke(); }
    else if (im === "cells") { c.fillStyle = g(52); c.fillRect(0, 0, S, S); const cs = []; let tries = 0; while (cs.length < 11 && tries++ < 400) { const p = [10 + r() * 76, 10 + r() * 76, 6 + r() * 6]; if (cs.every((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) > o[2] + p[2] + 3)) cs.push(p); }
      cs.forEach(([x, y, rad]) => { c.fillStyle = g(175 + Math.floor(r() * 50)); c.beginPath(); c.ellipse(x, y, rad, rad * (0.75 + r() * 0.3), r() * 3, 0, TAU); c.fill(); c.fillStyle = g(110); c.beginPath(); c.arc(x + rad * 0.2, y - rad * 0.1, rad * 0.35, 0, TAU); c.fill(); }); }
    else if (im === "text") { c.fillStyle = g(28); c.fillRect(0, 0, S, S); c.fillStyle = g(232); c.font = "800 60px Manrope, system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("ИИ", 48, 42); c.fillStyle = g(150); c.fillRect(14, 78, 68, 6); }
    else { const sk = c.createLinearGradient(0, 0, 0, 60); sk.addColorStop(0, g(205)); sk.addColorStop(1, g(140)); c.fillStyle = sk; c.fillRect(0, 0, S, 62); c.fillStyle = g(250); c.beginPath(); c.arc(72, 18, 9, 0, TAU); c.fill();
      c.fillStyle = g(70); c.beginPath(); c.moveTo(0, 62); c.lineTo(22, 30); c.lineTo(40, 50); c.lineTo(60, 24); c.lineTo(96, 62); c.fill(); c.fillStyle = g(95); c.fillRect(0, 62, S, 34); c.fillStyle = g(60); for (let i = 0; i < 6; i++) c.fillRect(8 + i * 15, 70 + (i % 2) * 8, 6, 14); }
    c.restore();
    const d = c.getImageData(0, 0, S, S).data; for (let i = 0; i < NP; i++) clean[i] = d[i * 4];
    addNoise(); tex3();
  }
  const psnr = (a) => { let m = 0; for (let i = 0; i < NP; i++) m += (a[i] - clean[i]) ** 2; m /= NP; return m < 1e-6 ? 99 : 10 * Math.log10(65025 / m); };
  function addNoise() { const r = rng(seed + 99), sd = X.p.noise; for (let i = 0; i < NP; i++) inp[i] = clamp(clean[i] + gaussOf(r) * sd, 0, 255); psIn = psnr(inp); }
  function conv3(src, k, f, dst) { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let s = 0, n = 0; for (let j = -1; j <= 1; j++) { const yy = clamp(y + j, 0, S - 1) * S; for (let i = -1; i <= 1; i++) s += k[n++] * src[yy + clamp(x + i, 0, S - 1)]; } dst[y * S + x] = s * f; } }
  function histOf(a) { const h = new Array(32).fill(0); for (let i = 0; i < NP; i++) h[Math.min(31, Math.floor(a[i] / 8))]++; return h.map((v, i) => [i * 8 + 4, v]); }
  function otsu(a) { const h = new Float64Array(256); for (let i = 0; i < NP; i++) h[Math.round(a[i])]++; let sum = 0; for (let t = 0; t < 256; t++) sum += t * h[t]; let wB = 0, sB = 0, best = -1, bt = 128;
    for (let t = 0; t < 256; t++) { wB += h[t]; if (!wB) continue; const wF = NP - wB; if (!wF) break; sB += t * h[t]; const v = wB * wF * (sB / wB - (sum - sB) / wF) ** 2; if (v > best) { best = v; bt = t; } } return bt; }
  function compute() {
    const key = X.p.kern, K = KER[key]; kUsed = key;
    if (key === "sobel") { const gx = new Float32Array(NP), gy = new Float32Array(NP); conv3(inp, KER.sobx[1], 1, gx); conv3(inp, KER.soby[1], 1, gy); for (let i = 0; i < NP; i++) raw[i] = Math.hypot(gx[i], gy[i]); }
    else conv3(inp, K[1], K[2], raw);
    const edge = EDGE.has(key); let e = 0;
    for (let i = 0; i < NP; i++) { out[i] = clamp(edge ? Math.abs(raw[i]) : key === "emb" ? raw[i] + 128 : raw[i], 0, 255); if (out[i] > 100) e++; }
    edgePct = edge ? e / NP * 100 : NaN; psOut = edge || key === "emb" ? NaN : psnr(out); otsuT = otsu(out); segOn = false;
    X.plotSet(0, histOf(inp)); X.plotSet(1, histOf(out)); X.chartCfg({ lines: [{ x: X.p.thr, n: "T", c: "#e11d48" }, { x: otsuT, n: "Отсу", c: "#16a34a" }] });
  }
  function segment() {
    const th = X.p.thr; lab.fill(0); sizes = [0]; let fg = 0, n = 0;
    for (let i = 0; i < NP; i++) { if (out[i] <= th) continue; fg++; if (lab[i]) continue; n++; let h = 0, t = 0, cnt = 0; q[t++] = i; lab[i] = n;
      while (h < t) { const p = q[h++], x = p % S; cnt++; const nb = [x > 0 ? p - 1 : -1, x < S - 1 ? p + 1 : -1, p - S, p + S]; for (const j of nb) if (j >= 0 && j < NP && !lab[j] && out[j] > th) { lab[j] = n; q[t++] = j; } }
      sizes.push(cnt); }
    nObj = sizes.filter((s, i) => i && s >= 8).length; area = fg / NP * 100; segOn = true; X.chartCfg({ lines: [{ x: th, n: "T", c: "#e11d48" }, { x: otsuT, n: "Отсу", c: "#16a34a" }] });
    X.step(4);
    X.result(`Босго T = ${th}${th === otsuT ? " (Отсугийн арга)" : ""} → <b>${nObj} объект</b> (≥ 8 пиксел), талбай ${area.toFixed(1)}%. ${isFinite(psOut) ? `«${KER[kUsed][0]}» шүүлтүүр PSNR-ийг ${psIn.toFixed(1)} → <b>${psOut.toFixed(1)} дБ</b> болгосон.` : isFinite(edgePct) ? `Ирмэгийн пиксел ${edgePct.toFixed(1)}%.` : ""}`);
  }
  // массив → S×S канвас (reveal — хэдэн мөр харуулах)
  const ocv = canvas(S, S), octx = ocv.getContext("2d"), oimg = octx.createImageData(S, S), pcv = canvas(S, S), pctx = pcv.getContext("2d"), pimg = pctx.createImageData(S, S);
  function paintArr(a, img, ctx, cv, rows = S, seg = false) {
    for (let i = 0; i < NP; i++) { const k = i * 4, y = (i / S) | 0; let r, g, b;
      if (y >= rows) { r = 12; g = 18; b = 32; } else if (seg) { const l = lab[i]; if (l && sizes[l] >= 8) [r, g, b] = hex2rgb(PALC[(l - 1) % 8]); else if (l) { r = g = b = 90; } else { r = g = b = 15; } } else { r = g = b = a[i]; }
      img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b; img.data[k + 3] = 255; }
    ctx.putImageData(img, 0, 0); return cv;
  }
  /* ---- 3D: камер (штатив дээр) ба зурагт карт ---- */
  const card = new T.Group(); X.add(card, 5.3, 0, -1.0, -0.5);
  card.add(X.rbox(0.9, 0.14, 0.7, 0.04, "#374151", { r: 0.5 }));
  const cpost = X.cyl(0.05, 0.05, 1.1, "#9ca3af", { m: 0.8 }); cpost.position.y = 0.12; card.add(cpost);
  const frame = X.rbox(2.1, 2.1, 0.08, 0.05, "#f8fafc", { r: 0.6 }); frame.position.set(0, 1.15, -0.05); card.add(frame);
  const ccv = canvas(S, S), cardM = planeTex(X, 1.9, 1.9, ccv, { nearest: true, r: 0.7 }); cardM.position.set(0, 2.2, 0.0); card.add(cardM);
  X.tag(cardM, "Зурагт карт — камерын харж буй дүрс (дарж шинэ зураг)", () => { seed = seed0(); gen(); applied = false; segOn = false; scan = -1; X.result(null); D.dirty(); });
  const cam = new T.Group(); X.add(cam, 3.1, 0, 0.9);
  const head = new T.Vector3(3.1, 1.75, 0.9), cardC = new T.Vector3(); cardM.updateWorldMatrix(true, false); cardM.getWorldPosition(cardC);
  [0, 1, 2].forEach((i) => { const a = i * TAU / 3 + 0.4; const l = rod(X, 0.03, "#4b5563", { m: 0.6 }); l.setAB([0, 1.7, 0], [Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55]); cam.add(l); });
  const body = new T.Group(); body.position.set(0, 1.85, 0); cam.add(body);
  body.add(X.rbox(0.62, 0.42, 0.42, 0.06, "#111827", { r: 0.35 }).translateY(-0.21));
  const lens = X.cyl(0.15, 0.17, 0.32, "#1f2937", { m: 0.5, r: 0.25 }); lens.rotation.x = Math.PI / 2; lens.position.z = 0.2; body.add(lens);
  const glassL = X.cyl(0.11, 0.11, 0.02, "#0ea5e9", { m: 0.2, r: 0.05, e: "#0369a1", ei: 0.4 }); glassL.rotation.x = Math.PI / 2; glassL.position.z = 0.53; body.add(glassL);
  const rec = new T.Mesh(new T.SphereGeometry(0.035, 8, 6), ledMat(X, "#ef4444", 0.2)); rec.position.set(0.22, 0.13, 0.22); body.add(rec);
  body.lookAt(cardC);
  X.tag(body, "Камер — дарж зураг авч шүүлтүүр хэрэглэх", () => startScan());
  const fr = new Float32Array(24), frg = new T.BufferGeometry(); frg.setAttribute("position", new T.BufferAttribute(fr, 3));
  const fru = new T.LineSegments(frg, new T.LineBasicMaterial({ color: X.col("#22d3ee"), transparent: true, opacity: 0, toneMapped: false })); X.add(fru);
  { const lp = new T.Vector3(); glassL.updateWorldMatrix(true, false); glassL.getWorldPosition(lp); [[-0.95, -0.95], [0.95, -0.95], [0.95, 0.95], [-0.95, 0.95]].forEach(([u, v], i) => { const p = new T.Vector3(u, v, 0).applyMatrix4(cardM.matrixWorld); fr.set([lp.x, lp.y, lp.z, p.x, p.y, p.z], i * 6); }); frg.attributes.position.needsUpdate = true; }
  X.label("Камер", [3.1, 2.55, 0.9]); X.label("Дүрс", [5.3, 3.4, -1.0]);
  function tex3() { const c = ccv.getContext("2d"); c.drawImage(icv, 0, 0); cardM.refresh(); }
  function startScan() { if (scan >= 0) return; addNoise(); compute(); scan = 0; applied = false; X.result(null); X.step(1); }
  /* ---- дэлгэц ---- */
  D.draw = (c, W, H) => {
    const K = KER[X.p.kern], kk = applied || scan >= 0 ? KER[kUsed] : K;
    chrome(c, W, H, `Компьютерын хараа · 3×3 конволюц · ${kk[0]}`, scan >= 0 ? `скан ${Math.min(100, scan / S * 100).toFixed(0)}%` : `${S}×${S} пиксел`);
    const sy = scan >= 0 ? Math.floor(scan) : -1, sx = scan >= 0 ? Math.floor((scan % 1) * S) : -1;
    pnl(c, 12, 42, 330, 352, `Оролт (σ = ${X.p.noise})`, isFinite(psIn) ? `PSNR ${psIn.toFixed(1)} дБ` : "");
    c.imageSmoothingEnabled = false; c.drawImage(paintArr(inp, pimg, pctx, pcv), 27, 70, 300, 300);
    const px = 300 / S; if (sy >= 0 && sy < S) { c.strokeStyle = "#facc15"; c.lineWidth = 2; c.strokeRect(27 + (sx - 1) * px, 70 + (sy - 1) * px, 3 * px, 3 * px); }
    pnl(c, 682, 42, 330, 352, segOn ? `Сегмент (T = ${X.p.thr})` : "Гаралт", segOn ? `${nObj} объект` : isFinite(psOut) && applied ? `PSNR ${psOut.toFixed(1)} дБ` : "");
    if (applied || scan >= 0) c.drawImage(paintArr(out, oimg, octx, ocv, applied ? S : Math.max(0, sy), segOn), 697, 70, 300, 300); else { rr(c, 697, 70, 300, 300, 6); c.fillStyle = "#0b1222"; c.fill(); tx(c, "«Шүүлтүүр хэрэглэх» дарна уу", 847, 220, { s: 14, c: "#64748b", a: "center" }); }
    if (sy >= 0 && sy < S) { c.strokeStyle = "#facc15"; c.lineWidth = 2; c.strokeRect(697 + sx * px, 70 + sy * px, px, px); }
    c.imageSmoothingEnabled = true;
    // цөм
    pnl(c, 350, 42, 324, 352, "Цөм (kernel) 3×3");
    const grid = (k, x0, y0, cs, lbl) => { for (let i = 0; i < 9; i++) { const v = k[i], x = x0 + (i % 3) * cs, y = y0 + Math.floor(i / 3) * cs; rr(c, x + 2, y + 2, cs - 4, cs - 4, 6); c.fillStyle = v > 0 ? `rgba(59,130,246,${0.2 + Math.min(0.6, v / 5)})` : v < 0 ? `rgba(239,68,68,${0.2 + Math.min(0.6, -v / 3)})` : "#1e293b"; c.fill(); tx(c, v, x + cs / 2, y + cs / 2, { s: cs * 0.38, w: 800, a: "center", m: true }); } if (lbl) tx(c, lbl, x0 + cs * 1.5, y0 - 12, { s: 13, w: 700, c: "#cbd5e1", a: "center" }); };
    if ((applied || scan >= 0 ? kUsed : X.p.kern) === "sobel") { grid(KER.sobx[1], 366, 92, 46, "Gx"); grid(KER.soby[1], 522, 92, 46, "Gy"); tx(c, "|G| = √(Gx² + Gy²)", 512, 252, { s: 15, w: 700, c: "#fde68a", a: "center", m: true }); }
    else { if (kk[3]) tx(c, kk[3] + " ×", 380, 168, { s: 18, w: 800, c: "#fde68a", m: true }); grid(kk[1], kk[3] ? 440 : 410, 72, 62); }
    // цонхны тооцоо
    const cx = sy >= 0 ? clamp(sx, 1, S - 2) : 48, cy = sy >= 0 ? clamp(sy, 1, S - 2) : 48;
    tx(c, `Цонх (${cx}, ${cy}):`, 366, 290, { s: 13, c: "#94a3b8" });
    for (let i = 0; i < 9; i++) { const v = Math.round(inp[(cy - 1 + Math.floor(i / 3)) * S + cx - 1 + (i % 3)]); tx(c, String(v).padStart(3, " "), 370 + (i % 3) * 40, 314 + Math.floor(i / 3) * 20, { s: 13, m: true, c: "#e2e8f0" }); }
    tx(c, "Σ kᵢⱼ·xᵢⱼ =", 506, 314, { s: 14, c: "#94a3b8" }); tx(c, (applied || scan >= 0) ? raw[cy * S + cx].toFixed(1) : "—", 506, 340, { s: 20, w: 800, c: "#facc15", m: true });
    tx(c, "→ гаралт " + ((applied || scan >= 0) ? Math.round(out[cy * S + cx]) : "—"), 506, 366, { s: 13, c: "#94a3b8" });
    // гистограм
    pnl(c, 12, 402, 640, 216, "Гэрэлтэлтийн гистограм", "хөх: оролт · улбар: гаралт");
    const hi = histOf(inp), ho = applied ? histOf(out) : null, mx = Math.max(...hi.map((p) => p[1]), ...(ho || []).map((p) => p[1]), 1);
    const ax = axes(c, 62, 432, 570, 140, [0, 256], [0, mx * 1.05], { nx: 8, ny: 3, xf: (v) => v.toFixed(0), yf: (v) => v.toFixed(0) });
    hi.forEach(([x, v]) => { c.fillStyle = "rgba(96,165,250,.55)"; c.fillRect(ax.X(x - 4) + 1, ax.Y(v), ax.X(8) - ax.X(0) - 2, ax.Y(0) - ax.Y(v)); });
    if (ho) ho.forEach(([x, v]) => { c.strokeStyle = "#fb923c"; c.lineWidth = 2; c.strokeRect(ax.X(x - 4) + 2, ax.Y(v), ax.X(8) - ax.X(0) - 4, ax.Y(0) - ax.Y(v)); });
    c.strokeStyle = "#e11d48"; c.lineWidth = 2; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(ax.X(X.p.thr), 432); c.lineTo(ax.X(X.p.thr), 572); c.stroke(); c.setLineDash([]); tx(c, "T", ax.X(X.p.thr) + 4, 442, { s: 12, w: 800, c: "#fb7185" });
    if (applied) { c.strokeStyle = "#22c55e"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(ax.X(otsuT), 432); c.lineTo(ax.X(otsuT), 572); c.stroke(); tx(c, "Отсу", ax.X(otsuT) + 4, 458, { s: 11, c: "#86efac" }); }
    // үзүүлэлт
    pnl(c, 660, 402, 352, 216, "Үзүүлэлт");
    const L2 = [["Цөм", kk[0]], ["PSNR оролт", isFinite(psIn) ? psIn.toFixed(1) + " дБ" : "—"], ["PSNR гаралт", isFinite(psOut) && applied ? psOut.toFixed(1) + " дБ" : "—"], ["Ирмэгийн пиксел", isFinite(edgePct) && applied ? edgePct.toFixed(1) + " %" : "—"], ["Отсугийн босго", applied ? String(otsuT) : "—"], ["Объект / талбай", segOn ? `${nObj} / ${area.toFixed(1)}%` : "—"]];
    L2.forEach(([n, v], i) => { tx(c, n, 676, 440 + i * 28, { s: 13, c: "#94a3b8" }); tx(c, v, 996, 440 + i * 28, { s: 14, w: 800, a: "right", c: "#e2e8f0" }); });
  };
  return {
    title: "Зургийн шүүлтүүр: конволюц, ирмэг илрүүлэх, сегментчлэл",
    goal: "Камераар авсан (шуугиантай) зурган дээр 3×3 конволюцын цөмөөр бүдгэрүүлэх, хурцлах, Собелийн ирмэг илрүүлэлт хийж, PSNR-ээр чанарыг үнэлэн, босгоор (Отсугийн арга) сегментчилж объектуудыг тоолох.",
    kit: ["Вэб камер (штатив дээр)", "Зурагт карт (дүрс)", "Компьютер, дэлгэц: оролт, цөм, гаралт, гистограм", "Зураг: 96×96 саарал (0–255)", "3×3 цөмүүд: дундаж, Гаусс, хурцлах, Собел, Лапласиан"],
    theory: "<p>2D конволюц: <b>g(x, y) = Σ<sub>i,j</sub> k(i, j)·f(x+i, y+j)</b> — цөмийг пиксел бүр дээр гулсуулж, жинлэсэн нийлбэр авна (хүрээг ирмэгийн пикселээр дүүргэнэ). Энэ нь CNN-ий конволюцын давхаргын үндэс.</p><p>Дундаж/Гауссын цөм шуугианыг бууруулна (жингийн нийлбэр 1). <b>Собел</b>: G<sub>x</sub>, G<sub>y</sub> — гэрэлтэлтийн уламжлал; |G| = √(G<sub>x</sub>² + G<sub>y</sub>²) — ирмэгийн хүч. Лапласиан — 2-р уламжлал.</p><p><b>PSNR</b> = 10·lg(255²/MSE) дБ — цэвэр зурагтай харьцуулсан чанар. <b>Отсугийн арга</b> гистограмыг хоёр ангид хуваах ангийн хоорондох дисперс σ<sub>B</sub>² хамгийн их байх босго T-г сонгоно; T-ээс их пикселүүдийг холбоост бүрэлдэхүүнээр (4-хөрш) объект болгон тоолно.</p>",
    steps: ["Зураг ба камерын шуугиан σ-г сонгоно", "Цөмөө сонгоод «Шүүлтүүр хэрэглэх» — цонх зургийг мөр мөрөөр скан хийнэ", "Гауссын шүүлтүүрийн өмнө/дараах PSNR-ийг харьцуулна", "Собел цөмөөр ирмэгийг илрүүлнэ", "«Отсу» эсвэл гараар босго T тавьж сегментчилнэ, объектыг тоолно", "Үр дүнг бүртгэнэ"],
    params: [
      { k: "img", n: "Зураг", opts: Object.entries(IMG), v: "cells" },
      { k: "kern", n: "Цөм (kernel)", opts: Object.entries(KER).map(([k, v]) => [k, v[0]]), v: "gauss" },
      { k: "noise", n: "Камерын шуугиан σ", min: 0, max: 50, step: 1, v: 18 },
      { k: "thr", n: "Босго T", min: 0, max: 255, step: 1, v: 128 },
    ],
    actions: [{ k: "apply", n: "Шүүлтүүр хэрэглэх", pri: true, icon: "eye" }, { k: "otsu", n: "Отсу → сегмент", icon: "zap" }, { k: "seg", n: "Сегментчлэх", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Гэрэлтэлт (0–255)", y: "Пикселийн тоо", type: "line", xr: [0, 256], series: [{ n: "Оролт" }, { n: "Гаралт", c: "#f97316" }] },
    cols: ["Зураг", "Цөм", "σ", "PSNR оролт, дБ", "PSNR гаралт, дБ", "T", "Объект", "Талбай, %"],
    view: { pos: [1.4, 6.6, 14.2], target: [0.8, 2.2, -0.4] },
    reset() { seed = seed0(); scan = -1; applied = false; segOn = false; X.plotClear(); X.result(null); gen(); X.plotSet(0, histOf(inp)); X.step(0); D.dirty(); },
    onParam(k) {
      if (k === "img") { gen(); applied = false; segOn = false; scan = -1; X.result(null); X.plotSet(0, histOf(inp)); X.step(0); }
      else if (k === "noise") { addNoise(); applied = false; segOn = false; scan = -1; X.result(null); X.plotSet(0, histOf(inp)); X.step(0); }
      else if (k === "kern") { if (applied) { compute(); applied = true; if (kUsed === "gauss" || kUsed === "box") X.step(2); if (EDGE.has(kUsed)) X.step(3); } }
      else if (k === "thr") { X.chartCfg({ lines: [{ x: X.p.thr, n: "T", c: "#e11d48" }, { x: otsuT, n: "Отсу", c: "#16a34a" }] }); if (segOn) segment(); }
    },
    onAction(k) {
      if (k === "apply") startScan();
      else if (k === "otsu" || k === "seg") { if (!applied) { if (scan < 0) { addNoise(); compute(); } scan = -1; applied = true; } if (k === "otsu") X.setParam("thr", otsuT); segment(); }
      else if (k === "rec") { X.row([IMG[X.p.img], KER[kUsed][0], X.p.noise, +psIn.toFixed(2), applied && isFinite(psOut) ? +psOut.toFixed(2) : "—", X.p.thr, segOn ? nObj : "—", segOn ? +area.toFixed(1) : "—"]); X.step(5); }
    },
    tick(dt) {
      if (scan >= 0) { scan += dt * 42; D.dirty(); rec.material.emissiveIntensity = Math.sin(scan * 2) > 0 ? 2.2 : 0.3; fru.material.opacity = 0.35 + 0.25 * Math.sin(scan); if (scan >= S) { scan = -1; applied = true; if (kUsed === "gauss" || kUsed === "box") X.step(2); if (EDGE.has(kUsed)) X.step(3); X.result(isFinite(psOut) ? `«${KER[kUsed][0]}»: PSNR ${psIn.toFixed(1)} → <b>${psOut.toFixed(1)} дБ</b> (${psOut > psIn ? "шуугиан буурсан" : "шуугиан өссөн"}). Отсугийн босго T = ${otsuT}.` : `«${KER[kUsed][0]}»: ирмэгийн пиксел ${edgePct.toFixed(1)}%. Отсугийн босго T = ${otsuT} — «Отсу → сегмент»-ээр ирмэгийг ялгана.`); } }
      else { rec.material.emissiveIntensity = 0.15; fru.material.opacity = Math.max(0, fru.material.opacity - dt); }
    },
    read: () => [["Цөм", KER[applied ? kUsed : X.p.kern][0].split(" (")[0]], ["PSNR оролт", isFinite(psIn) ? psIn.toFixed(1) : "—", "дБ"], ["PSNR гаралт", applied && isFinite(psOut) ? psOut.toFixed(1) : "—", "дБ"], ["Босго T", String(X.p.thr)], ["Объект", segOn ? String(nObj) : "—"]],
    busy: () => scan >= 0,
    snap: () => ({ s: seed, a: applied, g: segOn }),
    load(s) { if (!s) return; if (s.s !== seed) { seed = s.s; gen(); } if (s.a) { compute(); applied = true; scan = -1; if (s.g) segment(); } D.dirty(); },
  };
};

/* ======================= crypto — шифрлэлт (зөвхөн боловсролын) ======================= */
M.crypto = (X, D) => {
  const T = X.T, AB = "АБВГДЕЁЖЗИЙКЛМНОӨПРСТУҮФХЦЧШЩЪЫЬЭЮЯ", NA = AB.length, IX = new Map([...AB].map((ch, i) => [ch, i]));
  const PT = "ШИФРЛЭЛТ НЬ МЭДЭЭЛЛИЙГ ЗӨВХӨН ТҮЛХҮҮР МЭДЭХ ХҮН УНШИХААР БОЛГОДОГ АРГА ЮМ. ЭРТНИЙ РОМД ЮЛИЙ ЦЕЗАРЬ ҮСЭГ БҮРИЙГ ГУРВААР ШИЛЖҮҮЛЖ ЗАХИДАЛ БИЧДЭГ БАЙЖЭЭ. ӨНӨӨДӨР БИД ИНТЕРНЭТЭЭР МӨНГӨ ШИЛЖҮҮЛЭХ БҮРТ ОРЧИН ҮЕИЙН ХҮЧТЭЙ ШИФР АШИГЛАДАГ.";
  const REF = "МОНГОЛ ХЭЛ НЬ АЛТАЙ ХЭЛНИЙ БҮЛД ХАМААРДАГ БӨГӨӨД ОРЧИН ҮЕД КИРИЛЛ ҮСГЭЭР БИЧДЭГ. СУРГУУЛИЙН СУРАГЧИД ХИМИ ФИЗИК БИОЛОГИЙН ЛАБОРАТОРИД ТУРШИЛТ ХИЙЖ ҮР ДҮНГЭЭ ХҮСНЭГТ ГРАФИКТ БУУЛГАДАГ. КОМПЬЮТЕРЫН ШИНЖЛЭХ УХААН НЬ АЛГОРИТМ ӨГӨГДЛИЙН БҮТЭЦ ПРОГРАМЧЛАЛЫН ХЭЛ СҮЛЖЭЭ МЭДЭЭЛЛИЙН АЮУЛГҮЙ БАЙДЛЫГ СУДАЛДАГ. ХОТЫН ТӨВД ОЛОН ДАВХАР БАРИЛГА БАЙДАГ БА ХӨДӨӨ ОРОН НУТАГТ МАЛЧИД ГЭРТЭЭ АМЬДАРДАГ. ЗУНЫ УЛИРАЛД ТАЛ НУТАГ НОГООРЧ ГОЛ МӨРӨН ДҮҮРЭН УСТАЙ БОЛДОГ. БАГШ НАР ХИЧЭЭЛЭЭ САЙН БЭЛТГЭЖ СУРАГЧДАДАА ОЙЛГОМЖТОЙ ТАЙЛБАРЛАДАГ. ЭЦЭГ ЭХ ХҮҮХДЭЭ ХАЙРЛАЖ ХҮМҮҮЖҮҮЛЭХ НЬ ЧУХАЛ ҮҮРЭГ ЮМ.";
  const cnt = (s) => { const c = new Array(NA).fill(0); for (const ch of s) if (IX.has(ch)) c[IX.get(ch)]++; return c; };
  const refC = cnt(REF), refN = refC.reduce((a, b) => a + b, 0), REFF = refC.map((v) => (v + 0.5) / (refN + NA * 0.5));
  const chi2 = (s) => { const c = cnt(s), n = c.reduce((a, b) => a + b, 0) || 1; return c.reduce((t, v, i) => t + (v - n * REFF[i]) ** 2 / (n * REFF[i]), 0); };
  const caesar = (s, k) => [...s].map((ch) => IX.has(ch) ? AB[((IX.get(ch) + k) % NA + NA) % NA] : ch).join("");
  const vig = (s, k, sg) => { let j = 0; return [...s].map((ch) => { if (!IX.has(ch)) return ch; const r = AB[((IX.get(ch) + sg * k[j % k.length]) % NA + NA) % NA]; j++; return r; }).join(""); };
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  const modinv = (a, m) => { let [r0, r1, s0, s1] = [a, m, 1, 0]; while (r1) { const q = Math.floor(r0 / r1); [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; } return ((s0 % m) + m) % m; };
  const modpow = (b, e, m) => { let r = 1; b %= m; while (e > 0) { if (e & 1) r = (r * b) % m; b = (b * b) % m; e = Math.floor(e / 2); } return r; };
  const PR = [53, 59, 61, 67, 71, 73, 79, 83, 89, 97, 101, 103, 107, 109, 113, 127, 131, 137, 139, 149, 151, 157, 163, 167, 173, 179, 181, 191, 193, 197, 199, 211, 223, 227, 229, 233, 239, 241];
  const CIPH = { caesar: "Цезарь (шилжүүлэлт)", vig: "Виженер (түлхүүр үг)", xor: "XOR (1 байт түлхүүр)", rsa: "RSA (жижиг анхны тоо)" };
  const SETS = [[10, "Цифр (10)"], [26, "Латин жижиг үсэг (26)"], [52, "Том+жижиг үсэг (52)"], [62, "Үсэг+цифр (62)"], [94, "Бүх тэмдэгт (94)"]];
  const enc8 = new TextEncoder(), dec8 = new TextDecoder("utf-8"), PB = enc8.encode(PT);
  let key = null, ct = "", ctB = null, ctN = null, st = null, outTxt = "", atk = null, lastAtk = null, opened = 0, openT = 0, diskA = 0, diskT = 0, encd = false;
  const kspace = () => ({ caesar: [NA - 1, "34"], vig: [NA ** (key?.k?.length || 4), `35^${key?.k?.length || 4}`], xor: [256, "2⁸ = 256"], rsa: [Math.sqrt(key?.n || 1e4), `√n ≈ ${Math.round(Math.sqrt(key?.n || 1e4))}`] }[X.p.cipher]);
  function newKey() {
    const c = X.p.cipher, R = Math.random;
    if (c === "caesar") key = { k: 1 + Math.floor(R() * (NA - 1)) };
    else if (c === "vig") { const W = ["НУУЦ", "ТҮЛХҮҮР", "МОНГОЛ", "ЛАБ", "ОДОН", "ХАМГААЛАЛТ"]; const w = W[Math.floor(R() * W.length)]; key = { w, k: [...w].map((ch) => IX.get(ch)) }; }
    else if (c === "xor") key = { b: 1 + Math.floor(R() * 255) };
    else { let p, q2, phi, e; do { p = PR[Math.floor(R() * PR.length)]; q2 = PR[Math.floor(R() * PR.length)]; phi = (p - 1) * (q2 - 1); e = [17, 5, 7, 11, 13, 19, 23, 3].find((x) => gcd(x, phi) === 1); } while (p === q2 || !e); key = { p, q: q2, n: p * q2, phi, e, d: modinv(e, phi) }; }
    ct = c === "caesar" ? caesar(PT, key.k) : c === "vig" ? vig(PT, key.k, 1) : "";
    ctB = c === "xor" ? PB.map((b) => b ^ key.b) : null;
    ctN = c === "rsa" ? [...PT].map((ch) => IX.has(ch) ? modpow(IX.get(ch) + 2, key.e, key.n) : null) : null;
    if (c === "xor") ct = Array.from(ctB.slice(0, 400), (b) => b.toString(16).padStart(2, "0")).join(" ");
    if (c === "rsa") ct = ctN.map((v) => v == null ? "·" : String(v)).join(" ");
    st = null; atk = null; outTxt = ""; encd = false; opened = 0; lastAtk = null; X.result(null); ui(); D.dirty();
  }
  const ctLen = () => X.p.cipher === "xor" ? ctB.length : X.p.cipher === "rsa" ? ctN.length : ct.length;
  const ctShown = (n) => X.p.cipher === "xor" ? Array.from(ctB.slice(0, n), (b) => b.toString(16).padStart(2, "0")).join(" ") : X.p.cipher === "rsa" ? ctN.slice(0, n).map((v) => v == null ? "·" : String(v)).join(" ") : ct.slice(0, n);
  function decryptWith(k) {
    const c = X.p.cipher;
    if (c === "caesar") return caesar(ct, -k); if (c === "vig") return vig(ct, k, -1);
    if (c === "xor") return dec8.decode(ctB.map((b) => b ^ k));
    return ctN.map((v) => v == null ? " " : AB[modpow(v, k.d, k.n) - 2] || "?").join("");
  }
  const xorScore = (s) => { let sc = 0; for (const ch of s) { if (IX.has(ch)) sc += 2; else if (ch === " " || ch === ".") sc += 1; else if (ch === "�") sc -= 6; else sc -= 1; } return sc; };
  function startAtk() {
    if (!encd) { X.note("Эхлээд «Шифрлэх» товчоор нууц бичвэр үүсгэнэ үү"); return; }
    const c = X.p.cipher; st = null;
    atk = { c, i: 0, t: 0, best: null, bestS: Infinity, tries: 0, col: 0, kw: [], cand: "", sc: 0, done: false };
    if (c === "vig") { const m = key.k.length; atk.m = m; atk.cols = Array.from({ length: m }, (_, j) => { let s = "", n = 0; for (const ch of ct) if (IX.has(ch)) { if (n % m === j) s += ch; n++; } return s; }); }
    if (c === "rsa") { atk.lim = Math.floor(Math.sqrt(key.n)); atk.i = 2; }
    X.step(3);
  }
  function atkStep() {
    const a = atk, c = a.c; a.tries++;
    if (c === "caesar") { const s = caesar(ct, -a.i), sc = chi2(s); a.cand = s; a.sc = sc; if (sc < a.bestS) { a.bestS = sc; a.best = a.i; } if (++a.i >= NA) finishAtk(); }
    else if (c === "xor") { const s = dec8.decode(ctB.slice(0, 60).map((b) => b ^ a.i)), sc = -xorScore(s); a.cand = s; a.sc = -sc; if (sc < a.bestS) { a.bestS = sc; a.best = a.i; } if (++a.i >= 256) finishAtk(); }
    else if (c === "vig") { const col = a.cols[a.col], s = caesar(col, -a.i), sc = chi2(s); a.cand = s.slice(0, 30); a.sc = sc; if (sc < a.bestS) { a.bestS = sc; a.best = a.i; } if (++a.i >= NA) { a.kw.push(a.best); a.col++; a.i = 0; a.bestS = Infinity; a.best = null; if (a.col >= a.m) finishAtk(); } }
    else { if (key.n % a.i === 0) { a.best = a.i; finishAtk(); } else if (++a.i > a.lim) finishAtk(); a.cand = `${key.n} mod ${a.i} = ${key.n % a.i}`; }
  }
  function finishAtk() {
    const a = atk, c = a.c; a.done = true; let rec, ok, kTxt;
    if (c === "caesar") { rec = caesar(ct, -a.best); kTxt = `k = ${a.best}`; }
    else if (c === "xor") { rec = dec8.decode(ctB.map((b) => b ^ a.best)); kTxt = `0x${a.best.toString(16).padStart(2, "0")}`; }
    else if (c === "vig") { rec = vig(ct, a.kw, -1); kTxt = a.kw.map((i) => AB[i]).join(""); }
    else { const p = a.best, q2 = key.n / p, phi = (p - 1) * (q2 - 1), d = modinv(key.e, phi); rec = decryptWith({ d, n: key.n }); kTxt = `n = ${p}×${q2}, d = ${d}`; }
    let same = 0, tot = 0; [...PT].forEach((ch, i) => { if (IX.has(ch)) { tot++; if (rec[i] === ch) same++; } });
    if (c === "xor") { same = rec === PT ? tot : Math.round(tot * [...rec].filter((ch, i) => ch === PT[i]).length / PT.length); }
    ok = same / tot > 0.97; outTxt = rec; opened = ok ? 1 : 0;
    lastAtk = { c, tries: a.tries, ok, kTxt, pct: same / tot * 100 };
    const meth = { caesar: "давтамжийн шинжилгээ (χ² бүх 35 шилжилтэд)", vig: `түлхүүрийн урт m = ${key.k.length} гэж үзээд багана бүрт давтамжийн шинжилгээ`, xor: "бүх 256 түлхүүрийг туршиж (brute-force)", rsa: "n-ийг хуваагчаар задлах (trial division)" }[c];
    const bits = X.p.bits, t9 = 2 ** (bits - 1) / 1e9, t12 = 2 ** (bits - 1) / 1e12;
    X.result(`${CIPH[c].split(" (")[0]}: ${meth} — <b>${a.tries} оролдлогоор</b> ${ok ? `тайллаа (${kTxt})` : `хэсэгчлэн тайлав (${(same / tot * 100).toFixed(0)}% үсэг зөв, ${kTxt})`}. Харьцуулбал ${bits} битийн түлхүүрийг 10⁹ түлхүүр/с хурдаар дунджаар ${dur(t9)}, 10¹²/с-ээр ${dur(t12)} шаардана.`);
    X.step(4); ui(); X.sync();
  }
  const ent = () => X.p.pwlen * Math.log2(X.p.cset);
  const strength = (h) => h < 28 ? ["маш сул", "#ef4444"] : h < 36 ? ["сул", "#f97316"] : h < 60 ? ["дунд", "#eab308"] : h < 128 ? ["хүчтэй", "#22c55e"] : ["маш хүчтэй", "#14b8a6"];
  function bfChart() {
    const s9 = [], s12 = []; for (let b = 8; b <= 256; b += 8) { s9.push([b, 2 ** (b - 1) / 1e9]); s12.push([b, 2 ** (b - 1) / 1e12]); }
    X.plotSet(0, s9); X.plotSet(1, s12); X.plotSet(2, [[X.p.bits, 2 ** (X.p.bits - 1) / 1e9]]);
  }
  function ui() {
    const e = (s) => String(s).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
    const box = "font:600 12.5px/1.45 ui-monospace,Menlo,Consolas,monospace;background:#0f172a;color:#e2e8f0;border-radius:10px;padding:8px 10px;margin:4px 0 8px;max-height:110px;overflow:auto;word-break:break-all;white-space:pre-wrap";
    X.ui(`<div><b>Ил бичвэр</b><div style="${box}">${e(PT)}</div><b>Нууц бичвэр</b> <small>(${CIPH[X.p.cipher]})</small><div style="${box};color:#fde68a">${encd ? e(ct) : "— «Шифрлэх» дарна уу —"}</div>${outTxt ? `<b>${lastAtk ? "Довтолгооны үр дүн" : "Тайлсан бичвэр"}</b><div style="${box};color:#86efac">${e(outTxt)}</div>` : ""}</div>`);
  }
  /* ---- 3D: Цезарийн шифрийн диск ба цоож ---- */
  const dg = new T.Group(); X.add(dg, 3.7, 0, 0.3, -0.25);
  dg.add(X.rbox(2.7, 0.16, 1.5, 0.06, "#3f2d1d", { r: 0.6 }));
  const tilt = new T.Group(); tilt.position.set(0, 1.35, 0); tilt.rotation.x = 1.05; dg.add(tilt);
  const sup_ = X.box(0.12, 1.25, 0.12, "#6b4f2e"); sup_.position.set(0, 0.12, -0.25); dg.add(sup_);
  const ringTex = (r0, r1, sz, bg, fg) => { const cv = canvas(512, 512), c = cv.getContext("2d"); c.fillStyle = bg; c.beginPath(); c.arc(256, 256, 256, 0, TAU); c.fill(); c.strokeStyle = "rgba(0,0,0,.35)"; c.lineWidth = 2; c.beginPath(); c.arc(256, 256, r0 * 256, 0, TAU); c.stroke();
    for (let i = 0; i < NA; i++) { const a = -Math.PI / 2 + i * TAU / NA; c.save(); c.translate(256 + Math.cos(a) * (r0 + r1) / 2 * 256, 256 + Math.sin(a) * (r0 + r1) / 2 * 256); c.rotate(a + Math.PI / 2); c.fillStyle = fg; c.font = `800 ${sz}px Manrope, system-ui, sans-serif`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(AB[i], 0, 0); c.restore();
      c.strokeStyle = "rgba(0,0,0,.25)"; c.beginPath(); const b = a + Math.PI / NA; c.moveTo(256 + Math.cos(b) * r0 * 256, 256 + Math.sin(b) * r0 * 256); c.lineTo(256 + Math.cos(b) * r1 * 256, 256 + Math.sin(b) * r1 * 256); c.stroke(); } return cv; };
  const outer = X.cyl(1.2, 1.2, 0.08, "#e8d9b8", { r: 0.7 }); tilt.add(outer);
  const otop = new T.Mesh(new T.CircleGeometry(1.2, 64), new T.MeshStandardMaterial({ map: texOf(X, ringTex(0.72, 1.0, 34, "#f3e7cb", "#3b2a14")), roughness: 0.75 })); otop.rotation.x = -Math.PI / 2; otop.position.y = 0.082; tilt.add(otop);
  const inner = new T.Group(); inner.position.y = 0.08; tilt.add(inner);
  inner.add(X.cyl(0.86, 0.86, 0.07, "#b08850", { r: 0.6 }));
  const itop = new T.Mesh(new T.CircleGeometry(0.86, 64), new T.MeshStandardMaterial({ map: texOf(X, ringTex(0.5, 1.0, 40, "#c9a265", "#1f1405")), roughness: 0.7 })); itop.rotation.x = -Math.PI / 2; itop.position.y = 0.072; inner.add(itop);
  const pin = X.cyl(0.1, 0.1, 0.12, "#9ca3af", { m: 0.8, r: 0.3 }); pin.position.y = 0.14; tilt.add(pin);
  X.tag(inner, "Цезарийн шифрийн диск — дотор дискийг k алхмаар эргүүлнэ (дарж шифрлэх)", () => startEnc());
  // цоож
  const lock = new T.Group(); X.add(lock, 6.0, 0, -0.6, -0.4);
  lock.add(X.rbox(1.0, 0.9, 0.42, 0.1, "#c9a23f", { m: 0.85, r: 0.28 }));
  const kh = X.cyl(0.08, 0.08, 0.02, "#1f2937"); kh.rotation.x = Math.PI / 2; kh.position.set(0, 0.5, 0.22); lock.add(kh);
  const kh2 = X.box(0.05, 0.16, 0.02, "#1f2937"); kh2.position.set(0, 0.32, 0.22); lock.add(kh2);
  const shG = new T.Group(); shG.position.set(-0.27, 0.9, 0); lock.add(shG);
  const sh = new T.Mesh(new T.TorusGeometry(0.27, 0.07, 12, 28, Math.PI), X.mat("#d1d5db", { m: 0.9, r: 0.2 })); sh.position.set(0.27, 0.3, 0); shG.add(sh);
  [0, 0.54].forEach((x) => { const l = X.cyl(0.07, 0.07, 0.38, "#d1d5db", { m: 0.9, r: 0.2 }); l.position.set(x, -0.08, 0); shG.add(l); });
  X.tag(lock, "Цоож — нууц бичвэр тайлагдвал онгойно");
  X.label("Шифрийн диск", [3.7, 2.55, 0.3]); X.label("Цоож", [6.0, 1.95, -0.6]);
  function startEnc() { if (st || atk && !atk.done) return; st = { k: "enc", i: 0 }; encd = false; outTxt = ""; lastAtk = null; opened = 0; X.result(null); X.step(1); }
  /* ---- дэлгэц ---- */
  D.draw = (c, W, H) => {
    const cph = X.p.cipher, A = atk && !atk.done ? atk : null;
    chrome(c, W, H, `Шифрлэлтийн лаборатори · ${CIPH[cph]}`, A ? `довтолгоо ${A.tries}` : st ? (st.k === "enc" ? "шифрлэж байна" : "тайлж байна") : "");
    pnl(c, 12, 42, 560, 576);
    // дээд: шифрийн «машин»
    if (cph === "caesar" || cph === "vig") {
      const cx = 140, cy = 172, ro = 112, ri = 80, sh0 = cph === "caesar" ? key.k : key.k[(st ? st.j || 0 : 0) % key.k.length];
      c.lineWidth = 2; dot(c, cx, cy, ro, "#f3e7cb", "#a16207"); dot(c, cx, cy, ri, "#c9a265", "#7c5a2b"); dot(c, cx, cy, 52, "#0f172a");
      for (let i = 0; i < NA; i++) { const a = -Math.PI / 2 + i * TAU / NA, hl = st && st.ch === AB[i]; tx(c, AB[i], cx + Math.cos(a) * 97, cy + Math.sin(a) * 97, { s: 13, w: 800, c: hl ? "#dc2626" : "#3b2a14", a: "center" }); const j = (i + sh0) % NA; tx(c, AB[j], cx + Math.cos(a) * 66, cy + Math.sin(a) * 66, { s: 12, w: 800, c: hl ? "#dc2626" : "#1f1405", a: "center" }); }
      tx(c, "k=" + sh0, cx, cy, { s: 16, w: 800, c: "#fde68a", a: "center", m: true });
      const info = cph === "caesar" ? [`Түлхүүр: k = ${key.k}`, "E(x) = (x + k) mod 35", "D(y) = (y − k) mod 35", "Түлхүүрийн орон зай: 34", "Монгол цагаан толгой: 35 үсэг"] : [`Түлхүүр үг: «${key.w}» (m = ${key.k.length})`, "Eᵢ = (xᵢ + kᵢ mod m) mod 35", `Орон зай: 35^${key.k.length} ≈ ${sci(NA ** key.k.length, 1)}`, "Олон цагаан толгойт орлуулалт", "Давтамжийг «тэгшилдэг»"];
      info.forEach((s, i) => tx(c, s, 280, 82 + i * 30, { s: i ? 14 : 16, w: i ? 600 : 800, c: i ? "#cbd5e1" : "#fde68a", m: i === 1 || i === 2 }));
    } else if (cph === "xor") {
      tx(c, `Түлхүүр байт: 0x${key.b.toString(16).padStart(2, "0")} = ${key.b.toString(2).padStart(8, "0")}₂`, 28, 70, { s: 16, w: 800, c: "#fde68a", m: true });
      tx(c, "c = m ⊕ k  ·  m = c ⊕ k  (UTF-8 байт)", 28, 98, { s: 14, c: "#cbd5e1", m: true });
      const n = st ? Math.min(12, st.i) : encd ? 12 : 0;
      for (let i = 0; i < 12; i++) { const x = 28 + i * 44; tx(c, PB[i].toString(16).padStart(2, "0"), x + 18, 140, { s: 15, m: true, c: "#93c5fd", a: "center" }); tx(c, "⊕" + key.b.toString(16).padStart(2, "0"), x + 18, 168, { s: 12, m: true, c: "#94a3b8", a: "center" }); tx(c, i < n ? ctB[i].toString(16).padStart(2, "0") : "··", x + 18, 196, { s: 15, w: 800, m: true, c: "#fde68a", a: "center" }); }
      tx(c, "ил", 20, 140, { s: 11, c: "#64748b", a: "right" }); tx(c, "нууц", 20, 196, { s: 11, c: "#64748b", a: "right" });
      tx(c, "Түлхүүрийн орон зай 2⁸ = 256 → секундын мянганы нэгд тайлагдана", 28, 236, { s: 13, c: "#fca5a5" });
      tx(c, "Нэг удаагийн дэвтэр (OTP): түлхүүр мессеж шиг урт, санамсаргүй бол тайлагдахгүй", 28, 262, { s: 12, c: "#86efac" });
    } else {
      const L4 = [`p = ${key.p},  q = ${key.q}  (анхны тоо)`, `n = p·q = ${key.n}`, `φ(n) = (p−1)(q−1) = ${key.phi}`, `e = ${key.e}  (gcd(e, φ) = 1) — нээлттэй`, `d = e⁻¹ mod φ = ${key.d}  — нууц`];
      L4.forEach((s, i) => tx(c, s, 28, 72 + i * 30, { s: 15, w: i >= 3 ? 800 : 600, m: true, c: i === 4 ? "#fca5a5" : i === 3 ? "#86efac" : "#e2e8f0" }));
      const li = st ? Math.max(0, Math.min(PT.length - 1, st.i - 1)) : 0, ch = [...PT][li] || "Ш", m = IX.has(ch) ? IX.get(ch) + 2 : 2;
      tx(c, `«${ch}» → m = ${m}:  c = m^e mod n = ${modpow(m, key.e, key.n)}`, 28, 232, { s: 14, m: true, c: "#fde68a" });
      tx(c, `Бодит RSA: n ≥ 2048 бит (≈617 оронтой); энд n нь ${Math.ceil(Math.log2(key.n))} бит`, 28, 262, { s: 12, c: "#94a3b8" });
    }
    // доод: бичвэрүүд
    c.strokeStyle = "#24324f"; c.beginPath(); c.moveTo(24, 290); c.lineTo(560, 290); c.stroke();
    tx(c, "Ил бичвэр", 28, 308, { s: 13, w: 700, c: "#93c5fd" });
    wrapTx(c, PT.slice(0, 150) + "…", 28, 330, 528, 20, { s: 14, c: "#e2e8f0" }, 4);
    tx(c, "Нууц бичвэр", 28, 432, { s: 13, w: 700, c: "#fde68a" });
    const shownC = st && st.k === "enc" ? ctShown(st.i) : encd ? ctShown(cph === "xor" ? 60 : cph === "rsa" ? 40 : 150) : "—";
    wrapTx(c, shownC.slice(0, 190), 28, 454, 528, 20, { s: 14, c: "#fde68a", m: true }, 4);
    if (outTxt || A) { tx(c, A ? "Таамаг:" : lastAtk ? (lastAtk.ok ? "✓ Тайлагдсан" : "≈ Хэсэгчлэн") : "Тайлсан", 28, 556, { s: 13, w: 700, c: "#86efac" }); wrapTx(c, (A ? A.cand : outTxt).slice(0, 110), 28, 578, 528, 20, { s: 13, c: "#86efac", m: true }, 2); }
    // баруун дээд: давтамж / довтолгоо
    pnl(c, 584, 42, 428, 300, A ? "Довтолгоо (brute-force)" : "Давтамжийн шинжилгээ", A ? `${A.tries} оролдлого` : "нууц бичвэр vs монгол хэл");
    if (A) {
      const tot = A.c === "caesar" ? NA : A.c === "xor" ? 256 : A.c === "vig" ? NA * A.m : A.lim;
      tx(c, A.c === "rsa" ? `Хуваагч d = ${A.i} / ${A.lim}` : A.c === "vig" ? `Багана ${A.col + 1}/${A.m}, шилжилт ${A.i}` : `Түлхүүр ${A.i} / ${tot}`, 600, 82, { s: 16, w: 800, c: "#fde68a", m: true });
      bar(c, 600, 100, 396, 12, A.tries / tot, "#f59e0b");
      tx(c, A.c === "rsa" ? A.cand : `${A.c === "xor" ? "оноо" : "χ²"} = ${nf(A.sc, 1)}  (хамгийн сайн: ${A.best ?? "—"})`, 600, 136, { s: 14, m: true, c: "#cbd5e1" });
      if (A.c === "vig") tx(c, "Олдсон үсгүүд: " + (A.kw.map((i) => AB[i]).join("") || "…"), 600, 164, { s: 14, w: 700, c: "#86efac" });
      wrapTx(c, A.cand.slice(0, 120), 600, 196, 396, 20, { s: 13, m: true, c: "#e2e8f0" }, 6);
    } else {
      const cc = cnt(encd && (cph === "caesar" || cph === "vig") ? ct : PT), n = cc.reduce((a, b) => a + b, 0) || 1, mx = Math.max(...cc.map((v) => v / n), ...REFF) * 1.1, bw = 396 / NA;
      for (let i = 0; i < NA; i++) { const h1 = cc[i] / n / mx * 200, h2 = REFF[i] / mx * 200, x = 600 + i * bw; c.fillStyle = encd && (cph === "caesar" || cph === "vig") ? "#f59e0b" : "#60a5fa"; c.fillRect(x + 1, 292 - h1, bw - 2, h1); c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.2; c.strokeRect(x + 1.5, 292 - h2, bw - 3, h2); if (i % 2 === 0) tx(c, AB[i], x + bw / 2, 306, { s: 10, c: "#94a3b8", a: "center" }); }
      tx(c, cph === "xor" || cph === "rsa" ? "□ монгол хэлний давтамж · ■ ил бичвэр (XOR/RSA байт/тоо)" : "□ монгол хэлний давтамж · ■ " + (encd ? "нууц бичвэр (шилжсэн)" : "ил бичвэр"), 600, 328, { s: 11.5, c: "#94a3b8" });
    }
    // баруун доод: түлхүүрийн хүч, нууц үгийн энтропи
    pnl(c, 584, 350, 428, 268, "Түлхүүрийн урт ба brute-force", "10⁹ түлхүүр/с");
    [40, 56, 64, 80, 128, 256].forEach((b, i) => { const y = 386 + i * 22, cur_ = b === X.p.bits; tx(c, `${b} бит`, 600, y, { s: 13, w: cur_ ? 800 : 600, c: cur_ ? "#fde68a" : "#cbd5e1", m: true }); tx(c, dur(2 ** (b - 1) / 1e9), 760, y, { s: 13, w: 700, c: b <= 56 ? "#fca5a5" : b < 100 ? "#fde68a" : "#86efac" }); tx(c, ["DES-аас сул", "DES", "", "", "AES-128", "AES-256"][i], 996, y, { s: 12, c: "#64748b", a: "right" }); });
    const h = ent(), [sn, scol] = strength(h);
    tx(c, `Нууц үг: L = ${X.p.pwlen}, N = ${X.p.cset} → H = L·log₂N = ${h.toFixed(1)} бит`, 600, 532, { s: 13, w: 700, c: "#e2e8f0" });
    bar(c, 600, 548, 396, 14, h / 128, scol); tx(c, sn, 600, 580, { s: 15, w: 800, c: scol });
    tx(c, `10¹⁰ таамаг/с-д: ${dur(2 ** (h - 1) / 1e10)}`, 996, 580, { s: 13, c: "#cbd5e1", a: "right" });
    tx(c, "⚠ Зөвхөн боловсролын симуляци", 600, 604, { s: 11, c: "#64748b" });
  };
  return {
    title: "Шифрлэлт: сонгодог шифр, XOR, RSA, түлхүүрийн урт ба энтропи",
    goal: "Цезарь, Виженер, XOR, жижиг анхны тоот RSA-аар шифрлэж тайлах, давтамжийн шинжилгээ ба brute-force-оор сул шифрийг хэрхэн тайлдгийг хянагдсан орчинд үзэж, түлхүүрийн урт (бит) болон нууц үгийн энтропи аюулгүй байдлыг хэрхэн тодорхойлдгийг тооцоолох.",
    kit: ["Компьютер, дэлгэц (шифрийн програм)", "Цезарийн шифрийн диск (35 үсэг)", "Цоож (тайлагдсан эсэхийн тэмдэг)", "Монгол хэлний үсгийн давтамжийн хүснэгт", "Ил бичвэр: 150 гаруй үсэгтэй монгол текст"],
    theory: "<p><b>Цезарь:</b> E(x) = (x + k) mod 35 — ердөө 34 түлхүүр. Үсэг бүр нэг ижил үсгээр солигддог тул <b>давтамжийн шинжилгээ</b> (χ² = Σ(Oᵢ − Eᵢ)²/Eᵢ) хэдхэн оролдлогоор тайлна. <b>Виженер:</b> m урт түлхүүр үгээр үсэг бүрийг өөр өөр шилжүүлнэ (35<sup>m</sup>); m мэдэгдвэл багана бүрийг Цезарь мэт тайлна.</p><p><b>XOR:</b> c = m ⊕ k; 1 байт түлхүүр = 256 хувилбар. <b>RSA:</b> n = pq, φ = (p−1)(q−1), ed ≡ 1 (mod φ); c = m<sup>e</sup> mod n, m = c<sup>d</sup> mod n. Аюулгүй байдал нь n-ийг задлахын хүндрэлд тулгуурладаг — n жижиг бол хэдхэн хуваалтаар задарна.</p><p>b битийн түлхүүрийг brute-force-оор олоход дунджаар <b>2<sup>b−1</sup>/v</b> секунд (v — түлхүүр/с). Нууц үгийн энтропи <b>H = L·log₂N</b> бит (L — урт, N — тэмдэгтийн олонлог).</p>",
    safety: "Энэ бол <b>зөвхөн боловсролын</b>, хяналттай орчны симуляци. Бусдын систем, данс, мэдээлэлд зөвшөөрөлгүй нэвтрэх, нууц үг таах нь хуулиар хориотой гэмт хэрэг. Бодит хэрэглээнд сонгодог шифр биш, AES-256, RSA-3072/ECC зэрэг батлагдсан стандарт, урт санамсаргүй нууц үг ба хоёр шатлалт баталгаажуулалт ашиглана.",
    steps: ["Шифрийн төрлөө сонгож, «Шинэ түлхүүр» үүсгэнэ", "«Шифрлэх» — ил бичвэр үсэг үсгээр нууц бичвэр болно", "«Тайлах» — түлхүүрээр буцааж сэргээнэ", "«Довтолгоо» — давтамжийн шинжилгээ / brute-force-оор түлхүүргүйгээр тайлахыг оролдоно", "Оролдлогын тоо ба түлхүүрийн урт (бит)-аас хамаарсан хугацааг харьцуулна", "Нууц үгийн урт, тэмдэгтийн олонлогоор энтропийг тооцож бүртгэнэ"],
    params: [
      { k: "cipher", n: "Шифр", opts: Object.entries(CIPH), v: "caesar" },
      { k: "bits", n: "Түлхүүрийн урт (харьцуулах)", u: "бит", min: 8, max: 256, step: 8, v: 56 },
      { k: "pwlen", n: "Нууц үгийн урт L", u: "тэмдэгт", min: 4, max: 24, step: 1, v: 8 },
      { k: "cset", n: "Тэмдэгтийн олонлог N", opts: SETS, v: 62 },
    ],
    actions: [{ k: "enc", n: "Шифрлэх", pri: true, icon: "bolt" }, { k: "dec", n: "Тайлах", icon: "check" }, { k: "atk", n: "Довтолгоо", icon: "zap" }, { k: "key", n: "Шинэ түлхүүр", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Түлхүүрийн урт, бит", y: "Brute-force хугацаа, с", logy: true, type: "line", series: [{ n: "10⁹ түлхүүр/с" }, { n: "10¹² түлхүүр/с", c: "#7c3aed" }, { n: "Сонгосон", c: "#e11d48" }], lines: [{ y: 3.156e7, n: "1 жил", c: "#64748b" }, { y: 4.35e17, n: "Орчлонгийн нас", c: "#16a34a" }] },
    cols: ["Шифр", "Түлхүүрийн орон зай", "Довтолгооны оролдлого", "Тайлагдсан", "Түлхүүр, бит", "BF хугацаа (10⁹/с)", "Нууц үг H, бит"],
    view: { pos: [1.2, 6.6, 14.2], target: [0.7, 2.1, -0.4] },
    reset() { newKey(); bfChart(); X.step(0); },
    onParam(k) { if (k === "cipher") { newKey(); X.step(0); } if (k === "bits") bfChart(); if (k === "pwlen" || k === "cset") X.step(5); },
    onAction(k) {
      if (k === "enc") startEnc();
      else if (k === "dec") { if (!encd) { X.note("Эхлээд шифрлэнэ үү"); return; } if (st) return; st = { k: "dec", i: 0 }; outTxt = ""; lastAtk = null; X.step(2); }
      else if (k === "atk") startAtk();
      else if (k === "key") { newKey(); X.step(0); }
      else if (k === "rec") { const ks = kspace(); X.row([CIPH[X.p.cipher].split(" (")[0], ks[1], lastAtk ? lastAtk.tries : "—", lastAtk ? (lastAtk.ok ? "тийм" : `${lastAtk.pct.toFixed(0)}%`) : "—", X.p.bits, dur(2 ** (X.p.bits - 1) / 1e9), +ent().toFixed(1)]); X.step(5); }
    },
    tick(dt) {
      if (st) {
        const L_ = ctLen(), rate = X.p.cipher === "xor" ? 90 : 55; st.i += dt * rate; const n = Math.floor(st.i);
        if (st.k === "enc") { let j = 0; for (let i = 0; i < Math.min(n, PT.length); i++) if (IX.has(PT[i])) j++; st.j = Math.max(0, j - 1); st.ch = PT[Math.min(PT.length - 1, n)]; if (n >= L_) { st = null; encd = true; X.step(1); ui(); } }
        else if (n >= L_) { st = null; outTxt = decryptWith(X.p.cipher === "caesar" ? key.k : X.p.cipher === "vig" ? key.k : X.p.cipher === "xor" ? key.b : key); opened = 1; X.result(`Түлхүүрээр тайлав: ${outTxt === PT ? "ил бичвэр <b>бүрэн сэргээгдлээ</b>" : "алдаатай"} (${CIPH[X.p.cipher]}).`); ui(); }
        D.dirty();
      }
      if (atk && !atk.done) { const rate = { caesar: 12, xor: 90, vig: 45, rsa: 70 }[atk.c]; atk.t += dt * rate; while (atk.t >= 1 && !atk.done) { atk.t -= 1; atkStep(); } D.dirty(); }
      // диск: Цезарь — k алхам; Виженер — одоогийн түлхүүр үсэг
      const target = X.p.cipher === "caesar" ? key.k : X.p.cipher === "vig" ? key.k[(st?.j || 0) % key.k.length] : 0;
      diskT = target * TAU / NA; diskA += (diskT - diskA) * (1 - Math.exp(-dt * 6)); inner.rotation.y = diskA;
      openT += ((opened ? 1 : 0) - openT) * (1 - Math.exp(-dt * 4)); shG.position.y = 0.9 + 0.28 * openT; shG.rotation.y = -1.6 * Math.max(0, openT - 0.4) / 0.6;
    },
    read: () => [["Шифр", CIPH[X.p.cipher].split(" (")[0]], ["Түлхүүрийн орон зай", kspace()[1]], ["BF хугацаа (" + X.p.bits + " бит)", dur(2 ** (X.p.bits - 1) / 1e9)], ["Нууц үгийн энтропи", ent().toFixed(1), "бит"], ["Довтолгоо", lastAtk ? `${lastAtk.tries} оролдлого` : atk && !atk.done ? "явж байна" : "—"]],
    busy: () => !!st || !!(atk && !atk.done),
    snap: () => ({ c: X.p.cipher, e: encd, o: opened }),
    load(s) { if (!s) return; encd = !!s.e; opened = s.o || 0; ui(); D.dirty(); },
  };
};

/* ======================= qubit — кубит, Блохын бөмбөрцөг, квант хаалга ======================= */
M.qubit = (X, D) => {
  const T = X.T, r2 = Math.SQRT1_2;
  const G = { H: [[r2, 0], [r2, 0], [r2, 0], [-r2, 0]], X: [[0, 0], [1, 0], [1, 0], [0, 0]], Y: [[0, 0], [0, -1], [0, 1], [0, 0]], Z: [[1, 0], [0, 0], [0, 0], [-1, 0]], S: [[1, 0], [0, 0], [0, 0], [0, 1]], T: [[1, 0], [0, 0], [0, 0], [r2, r2]] };
  const AXR = { H: [r2, 0, r2, Math.PI], X: [1, 0, 0, Math.PI], Y: [0, 1, 0, Math.PI], Z: [0, 0, 1, Math.PI], S: [0, 0, 1, Math.PI / 2], T: [0, 0, 1, Math.PI / 4] };
  const cmul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], cadd = (a, b) => [a[0] + b[0], a[1] + b[1]], ab2 = (a) => a[0] * a[0] + a[1] * a[1];
  let s = [], nq = 1, hist = [], counts = null, meas = null, anim = null, shownV = [[0, 0, 1], [0, 0, 1]];
  const LBL1 = ["|0⟩", "|1⟩"], LBL2 = ["|00⟩", "|01⟩", "|10⟩", "|11⟩"];
  function init() { nq = +X.p.sys; s = nq === 1 ? [[1, 0], [0, 0]] : [[1, 0], [0, 0], [0, 0], [0, 0]]; hist = []; counts = null; meas = null; anim = null; shownV = [[0, 0, 1], [0, 0, 1]]; X.plotClear(); X.bars(null); X.result(null); X.act("cnot", { disabled: nq === 1 }); layout(); syncVec(); ui(); D.dirty(); }
  function apply1(g, q) {
    const m = G[g];
    if (nq === 1) { const [a, b] = s; s = [cadd(cmul(m[0], a), cmul(m[1], b)), cadd(cmul(m[2], a), cmul(m[3], b))]; return; }
    const bit = q === 0 ? 2 : 1; for (let i = 0; i < 4; i++) if (!(i & bit)) { const j = i | bit, a = s[i], b = s[j]; s[i] = cadd(cmul(m[0], a), cmul(m[1], b)); s[j] = cadd(cmul(m[2], a), cmul(m[3], b)); }
  }
  function blochOf(q) {
    let p0, p1, r; // ρ00, ρ11, ρ01
    if (nq === 1) { p0 = ab2(s[0]); p1 = ab2(s[1]); r = cmul(s[0], [s[1][0], -s[1][1]]); }
    else if (q === 0) { p0 = ab2(s[0]) + ab2(s[1]); p1 = ab2(s[2]) + ab2(s[3]); r = cadd(cmul(s[0], [s[2][0], -s[2][1]]), cmul(s[1], [s[3][0], -s[3][1]])); }
    else { p0 = ab2(s[0]) + ab2(s[2]); p1 = ab2(s[1]) + ab2(s[3]); r = cadd(cmul(s[0], [s[1][0], -s[1][1]]), cmul(s[2], [s[3][0], -s[3][1]])); }
    return [2 * r[0], -2 * r[1], p0 - p1];
  }
  const probs = () => s.map(ab2);
  const conc = () => nq === 2 ? 2 * Math.sqrt(ab2(cadd(cmul(s[0], s[3]), cmul([-s[1][0], -s[1][1]], s[2])))) : 0;
  const rot = (v, ax, a) => { const [x, y, z] = v, [u, w, k] = ax, c = Math.cos(a), sn = Math.sin(a), d = u * x + w * y + k * z; return [x * c + (w * z - k * y) * sn + u * d * (1 - c), y * c + (k * x - u * z) * sn + w * d * (1 - c), z * c + (u * y - w * x) * sn + k * d * (1 - c)]; };
  function gate(g) {
    if (anim) finishAnim();
    const q = nq === 1 ? 0 : +X.p.tq, from = [blochOf(0), nq === 2 ? blochOf(1) : [0, 0, 1]];
    if (g === "CNOT") { if (nq === 1) return; const t = s[2]; s[2] = s[3]; s[3] = t; } else apply1(g, q);
    const to = [blochOf(0), nq === 2 ? blochOf(1) : [0, 0, 1]];
    anim = { g, q, from, to, t: 0 }; hist.push({ g, q }); if (hist.length > 14) hist.shift(); counts = null; meas = null; X.bars(null); X.result(null);
    X.step(g === "H" ? 1 : g === "CNOT" ? 4 : 2); if (g === "CNOT" && conc() > 0.99) X.step(4); ui(); D.dirty();
  }
  function finishAnim() { if (!anim) return; shownV = anim.to.map((v) => v.slice()); anim = null; syncVec(); }
  function measure() {
    if (anim) finishAnim();
    const N = X.p.shots, eps = X.p.err / 100, P = probs(); meas = { N, done: 0, c: new Array(P.length).fill(0), P, eps }; X.step(3);
  }
  function measStep(k) {
    const m = meas, P = m.P, nb = nq; for (let i = 0; i < k && m.done < m.N; i++, m.done++) { let r = Math.random(), o = 0; while (o < P.length - 1 && (r -= P[o]) > 0) o++; for (let b = 0; b < nb; b++) if (Math.random() < m.eps) o ^= 1 << b; m.c[o]++; }
    counts = m.c.slice(); X.bars(counts.map((v, i) => [(nq === 1 ? LBL1 : LBL2)[i], v, PALC[i]]));
    if (m.done >= m.N) { meas = null; resultTxt(); }
  }
  function resultTxt() {
    const N = X.p.shots, P = probs(), f = counts.map((v) => v / N);
    if (nq === 1) { const se = Math.sqrt(P[0] * (1 - P[0]) / N); X.result(`Хэлхээ ${circ() || "(хоосон)"}: P(|0⟩) онол <b>${P[0].toFixed(3)}</b>, хэмжсэн <b>${f[0].toFixed(3)}</b> ± ${se.toFixed(3)} (N = ${N}${X.p.err ? `, уншилтын алдаа ${X.p.err}%` : ""}). Статистик алдаа ∝ 1/√N.`); }
    else { const C = conc(); X.result(`Хэлхээ ${circ() || "(хоосон)"}: 00 → ${(f[0] * 100).toFixed(1)}%, 01 → ${(f[1] * 100).toFixed(1)}%, 10 → ${(f[2] * 100).toFixed(1)}%, 11 → ${(f[3] * 100).toFixed(1)}%. Конкуренц C = <b>${C.toFixed(2)}</b>${C > 0.99 ? " → <b>Беллийн (бүрэн орооцолдсон) төлөв</b>: хоёр кубит үргэлж ижил үр дүн өгч, кубит тус бүрийн Блохын вектор |r| = 0" : C > 0.05 ? " → хэсэгчлэн орооцолдсон" : " → салангид (орооцолдоогүй) төлөв"}.`); }
    X.step(5);
  }
  const circ = () => hist.map((h) => h.g === "CNOT" ? "CNOT" : nq === 2 ? `${h.g}${["₀", "₁"][h.q]}` : h.g).join("·");
  const cstr = (a) => { const re = Math.abs(a[0]) < 5e-4 ? 0 : a[0], im = Math.abs(a[1]) < 5e-4 ? 0 : a[1]; if (!im) return re.toFixed(3); if (!re) return (im === 1 ? "" : im === -1 ? "−" : im.toFixed(3)) + "i"; return `(${re.toFixed(3)}${im < 0 ? "−" : "+"}${Math.abs(im).toFixed(3)}i)`; };
  const ket = () => { const L_ = nq === 1 ? LBL1 : LBL2, parts = s.map((a, i) => ab2(a) > 1e-6 ? cstr(a) + L_[i] : null).filter(Boolean); return parts.join(" + ").replace(/\+ −/g, "− ").replace(/\+ \(-/g, "+ (−"); };
  function ui() { X.ui(`<div style="font:700 13px/1.5 ui-monospace,Menlo,Consolas,monospace;background:#0f172a;color:#e2e8f0;border-radius:10px;padding:8px 10px">|ψ⟩ = ${ket()}<br><span style="color:#94a3b8;font-weight:600">Хэлхээ: ${circ() || "—"}</span></div>`); }
  /* ---- 3D: Блохын бөмбөрцөг(үүд) ---- */
  const R = 1.15;
  function sphereRig(x) {
    const g = new T.Group(); X.add(g, x, 0, -0.3);
    g.add(X.cyl(0.55, 0.65, 0.18, "#1f2937", { m: 0.4, r: 0.35 }));
    const post = X.cyl(0.05, 0.05, 1.0, "#9ca3af", { m: 0.8 }); post.position.y = 0.18; g.add(post);
    const c = new T.Group(); c.position.y = 2.45; g.add(c);
    const sph = new T.Mesh(new T.SphereGeometry(R, 32, 20), X.mat("#93c5fd", { op: 0.16, r: 0.1 })); sph.renderOrder = 1; c.add(sph);
    [[Math.PI / 2, 0], [0, 0], [0, Math.PI / 2]].forEach(([rx, ry]) => { const t = new T.Mesh(new T.TorusGeometry(R, 0.009, 6, 80), X.mat("#cbd5e1", { op: 0.7 })); t.rotation.set(rx, ry, 0); c.add(t); });
    [["#16a34a", [1.42, 0, 0]], ["#2563eb", [0, 1.42, 0]], ["#dc2626", [0, 0, 1.42]]].forEach(([col, e]) => c.add(rod(X, 0.012, col).setAB(e.map((v) => -v), e)));
    const arr = new T.Group(); c.add(arr);
    const shaft = X.cyl(0.035, 0.035, R - 0.2, "#f59e0b", { m: 0.2, r: 0.3, e: "#b45309", ei: 0.4 }); arr.add(shaft);
    const cone = new T.Mesh(new T.ConeGeometry(0.09, 0.22, 16), X.mat("#f59e0b", { e: "#b45309", ei: 0.5 })); cone.position.y = R - 0.09; arr.add(cone);
    const tip = new T.Mesh(new T.SphereGeometry(0.055, 12, 8), ledMat(X, "#fde047", 1.6)); c.add(tip);
    const tg = new T.BufferGeometry(), tp = new Float32Array(80 * 3); tg.setAttribute("position", new T.BufferAttribute(tp, 3));
    const trail = new T.Line(tg, new T.LineBasicMaterial({ color: X.col("#fde047"), transparent: true, opacity: 0.85, toneMapped: false })); c.add(trail);
    const up = new T.Vector3(0, 1, 0), dir = new T.Vector3(); let tn = 0;
    return { g, c, sph, set(v) { const len = Math.hypot(...v); dir.set(v[1], v[2], v[0]); if (len > 1e-4) dir.multiplyScalar(1 / len); arr.quaternion.setFromUnitVectors(up, dir); arr.scale.set(1, Math.max(0.001, len), 1); arr.visible = len > 0.04; tip.position.set(v[1] * R, v[2] * R, v[0] * R); tip.scale.setScalar(len > 0.04 ? 1 : 1.6); },
      push(v) { for (let i = 79; i > 0; i--) { tp[i * 3] = tp[i * 3 - 3]; tp[i * 3 + 1] = tp[i * 3 - 2]; tp[i * 3 + 2] = tp[i * 3 - 1]; } tp[0] = v[1] * R; tp[1] = v[2] * R; tp[2] = v[0] * R; if (tn < 80) tn++; tg.setDrawRange(0, tn); tg.attributes.position.needsUpdate = true; },
      clear() { tn = 0; tg.setDrawRange(0, 0); } };
  }
  const S1 = sphereRig(3.9), S2 = sphereRig(6.0);
  X.tag(S1.sph, "Блохын бөмбөрцөг (q₀) — дарж H хаалга хэрэглэх", () => gate("H"));
  X.tag(S2.sph, "Блохын бөмбөрцөг (q₁) — дарж X хаалга", () => { X.setParam("tq", 1); gate("X"); });
  const l0 = X.label("|0⟩", [3.9, 3.95, -0.3]), l1 = X.label("|1⟩", [3.9, 0.95, -0.3]), lp = X.label("|+⟩", [3.9, 2.45, 1.25]), lq0 = X.label("q₀", [3.9, 0.55, 0.6]), lq1 = X.label("q₁", [6.0, 0.55, 0.6]);
  function layout() {
    const two = nq === 2, x1 = two ? 3.3 : 4.2; S1.g.position.x = x1; S2.g.visible = two; lq1.show(two); lq0.show(two);
    l0.pos[0] = l1.pos[0] = lp.pos[0] = lq0.pos[0] = x1; S1.clear(); S2.clear();
  }
  function syncVec() { S1.set(shownV[0]); S1.push(shownV[0]); if (nq === 2) { S2.set(shownV[1]); S2.push(shownV[1]); } }
  /* ---- дэлгэц ---- */
  D.draw = (c, W, H) => {
    chrome(c, W, H, `Квант хэлхээний симулятор · ${nq} кубит${nq === 2 ? " · 4 төлөвт вектор" : ""}`, `shots ${X.p.shots}`);
    pnl(c, 12, 42, 1000, 170, "Квант хэлхээ", circ() || "хаалга нэмнэ үү");
    const wy = nq === 1 ? [128] : [104, 168];
    wy.forEach((y, q) => { c.strokeStyle = "#64748b"; c.lineWidth = 2; c.beginPath(); c.moveTo(96, y); c.lineTo(930, y); c.stroke(); tx(c, `q${["₀", "₁"][q]} |0⟩`, 28, y, { s: 16, w: 800, c: "#cbd5e1" }); });
    hist.forEach((h, i) => { const x = 116 + i * 56;
      if (h.g === "CNOT") { c.strokeStyle = "#e2e8f0"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 20, wy[0]); c.lineTo(x + 20, wy[1] + 14); c.stroke(); dot(c, x + 20, wy[0], 7, "#e2e8f0"); dot(c, x + 20, wy[1], 14, "#0f172a", "#e2e8f0"); c.beginPath(); c.moveTo(x + 6, wy[1]); c.lineTo(x + 34, wy[1]); c.moveTo(x + 20, wy[1] - 14); c.lineTo(x + 20, wy[1] + 14); c.stroke(); return; }
      const y = wy[h.q] ?? wy[0], col = { H: "#3b82f6", X: "#ef4444", Y: "#22c55e", Z: "#a855f7", S: "#f59e0b", T: "#14b8a6" }[h.g]; rr(c, x, y - 20, 40, 40, 7); c.fillStyle = col; c.fill(); tx(c, h.g, x + 20, y, { s: 20, w: 800, c: "#fff", a: "center" }); });
    wy.forEach((y) => { rr(c, 938, y - 20, 50, 40, 7); c.fillStyle = "#1e293b"; c.fill(); c.strokeStyle = "#94a3b8"; c.lineWidth = 1.6; c.stroke(); c.beginPath(); c.arc(963, y + 10, 16, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); c.beginPath(); c.moveTo(963, y + 10); c.lineTo(975, y - 10); c.stroke(); });
    // төлөвийн вектор
    pnl(c, 12, 220, 490, 398, "Төлөвийн вектор |ψ⟩", nq === 2 ? `конкуренц C = ${conc().toFixed(2)}` : "");
    const P = probs(), L_ = nq === 1 ? LBL1 : LBL2;
    s.forEach((a, i) => { const y = 270 + i * (nq === 1 ? 80 : 56), m = Math.sqrt(ab2(a)), ph = Math.atan2(a[1], a[0]);
      tx(c, L_[i], 30, y, { s: 18, w: 800, c: "#e2e8f0", m: true });
      dot(c, 112, y, 20, "#1e293b", "#475569"); if (m > 1e-6) { dot(c, 112, y, 20 * m, "rgba(96,165,250,.55)"); c.strokeStyle = "#fde047"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(112, y); c.lineTo(112 + Math.cos(ph) * 20 * m, y - Math.sin(ph) * 20 * m); c.stroke(); }
      tx(c, cstr(a), 146, y - 8, { s: 14, m: true, c: "#cbd5e1" }); tx(c, `φ = ${(ph * 180 / Math.PI).toFixed(0)}°`, 146, y + 12, { s: 11, c: "#64748b" });
      bar(c, 300, y - 6, 140, 12, P[i], PALC[i]); tx(c, (P[i] * 100).toFixed(1) + "%", 488, y, { s: 14, w: 800, a: "right", m: true }); });
    const v0 = blochOf(0), th = Math.acos(clamp(v0[2] / Math.max(1e-9, Math.hypot(...v0)), -1, 1)), phi = Math.atan2(v0[1], v0[0]);
    tx(c, nq === 1 ? `Блох: θ = ${(th * 180 / Math.PI).toFixed(1)}°, φ = ${(phi * 180 / Math.PI).toFixed(1)}°` : `|r₀| = ${Math.hypot(...v0).toFixed(2)}, |r₁| = ${Math.hypot(...blochOf(1)).toFixed(2)} (1 — цэвэр, 0 — орооцолдсон)`, 30, 520, { s: 14, w: 700, c: "#fde68a" });
    tx(c, nq === 1 ? "|ψ⟩ = cos(θ/2)|0⟩ + e^{iφ}·sin(θ/2)|1⟩" : "Белл: (|00⟩ + |11⟩)/√2 = CNOT·(H⊗I)|00⟩", 30, 550, { s: 14, c: "#94a3b8", m: true });
    tx(c, "Дугуй: далайц |a| (хэмжээ), фаз φ (шугам)", 30, 588, { s: 12, c: "#64748b" });
    // гистограм
    pnl(c, 510, 220, 502, 398, "Хэмжилтийн гистограм", meas ? `хэмжиж байна ${meas.done}/${meas.N}` : counts ? `N = ${X.p.shots}` : "«Хэмжих» дарна уу");
    const nB = P.length, bw = 380 / nB, base = 560, Nn = X.p.shots;
    for (let i = 0; i < nB; i++) { const x = 560 + i * bw, hv = counts ? counts[i] / Nn * 280 : 0, ht = P[i] * 280; c.fillStyle = PALC[i]; c.fillRect(x + bw * 0.18, base - hv, bw * 0.64, hv); c.strokeStyle = "#e2e8f0"; c.setLineDash([5, 4]); c.lineWidth = 1.6; c.beginPath(); c.moveTo(x + bw * 0.1, base - ht); c.lineTo(x + bw * 0.9, base - ht); c.stroke(); c.setLineDash([]);
      tx(c, L_[i], x + bw / 2, base + 18, { s: 15, w: 800, a: "center", m: true }); if (counts) tx(c, String(counts[i]), x + bw / 2, base - hv - 12, { s: 13, w: 700, a: "center", c: "#e2e8f0" }); }
    c.strokeStyle = "#475569"; c.beginPath(); c.moveTo(550, base); c.lineTo(950, base); c.stroke();
    tx(c, "- - онолын магадлал P = |a|²", 530, 600, { s: 12, c: "#94a3b8" });
  };
  const gateActs = ["H", "X", "Y", "Z", "S", "T"].map((g) => ({ k: g, n: g, icon: "plus" }));
  return {
    title: "Кубит ба квант схем: Блохын бөмбөрцөг, хаалга, хэмжилт, Беллийн төлөв",
    goal: "Кубитын төлөвийг Блохын бөмбөрцөг дээр 3D-ээр ажиглаж, H, X, Y, Z, S, T хаалгын эргүүлэлтийг судлах, олон удаагийн (shots) хэмжилтийн гистограмыг онолын магадлалтай харьцуулах, 2 кубитаар Беллийн орооцолдсон төлөв үүсгэх.",
    kit: ["Квант хэлхээний симулятор (төлөвийн вектор, комплекс тоо)", "Блохын бөмбөрцөг (q₀, q₁)", "Квант хаалга: H, X, Y, Z, S, T, CNOT", "Хэмжилт: N удаагийн давтан туршилт, уншилтын алдаа"],
    theory: "<p>Кубит: <b>|ψ⟩ = α|0⟩ + β|1⟩</b>, |α|² + |β|² = 1. Блохын бөмбөрцөг дээр |ψ⟩ = cos(θ/2)|0⟩ + e<sup>iφ</sup>sin(θ/2)|1⟩ — хойд туйл |0⟩, өмнөд |1⟩, экватор — суперпозиц.</p><p>Хаалга = эргүүлэлт: <b>X, Y, Z</b> — харгалзах тэнхлэгээр 180°; <b>H</b> — (x+z)/√2 тэнхлэгээр 180° (|0⟩ → |+⟩); <b>S</b> = Z тэнхлэгээр 90°, <b>T</b> = 45° (зөвхөн фаз).</p><p>Хэмжилт: P(0) = |α|² (Борны дүрэм). Нэг хэмжилт төлөвийг нурааж, ганц бит өгнө — магадлалыг N давталтаар үнэлэх тул алдаа ≈ √(p(1−p)/N).</p><p>2 кубит: <b>CNOT·(H⊗I)|00⟩ = (|00⟩ + |11⟩)/√2</b> — Беллийн төлөв. Хоёр кубит үргэлж ижил үр дүн өгнө; конкуренц C = 2|α₀₀α₁₁ − α₀₁α₁₀| = 1, кубит тус бүрийн Блохын вектор бөмбөрцгийн төвд (|r| = 0) очно.</p>",
    steps: ["|0⟩ төлөвөөс эхэлнэ — вектор хойд туйлд", "H хаалгаар суперпозиц |+⟩ үүсгэнэ (экватор)", "Z, S, T-ээр фазыг эргүүлж, X, Y-ээр туйл солино", "«Хэмжих» — N удаагийн гистограмыг онолтой харьцуулна", "2 кубит горимд q₀-д H, дараа нь CNOT → Беллийн төлөв", "Хэмжилтийг бүртгэж, N-ээс хамаарах статистик алдааг шалгана"],
    params: [
      { k: "sys", n: "Систем", opts: [[1, "1 кубит"], [2, "2 кубит (Белл)"]], v: 1 },
      { k: "tq", n: "Хаалганы зорилтот кубит", opts: [[0, "q₀"], [1, "q₁"]], v: 0 },
      { k: "shots", n: "Хэмжилтийн тоо N (shots)", min: 10, max: 4000, step: 10, v: 1000 },
      { k: "err", n: "Уншилтын алдаа", u: "%", min: 0, max: 10, step: 0.5, v: 0 },
    ],
    actions: [...gateActs, { k: "cnot", n: "CNOT", icon: "plus" }, { k: "meas", n: "Хэмжих", pri: true, icon: "eye" }, { k: "zero", n: "|0⟩", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хэмжилтийн үр дүн", y: "Давтамж (shots)" },
    cols: ["Хэлхээ", "P онол", "P хэмжсэн", "N", "Конкуренц C"],
    view: { pos: [1.4, 6.4, 13.6], target: [1.0, 2.3, -0.4] },
    reset() { init(); X.step(0); },
    onParam(k) { if (k === "sys") { init(); X.step(nq === 2 ? 0 : 0); } else if (k === "shots" || k === "err") { if (counts) { counts = null; X.bars(null); X.result(null); } } },
    onAction(k) {
      if (G[k]) gate(k);
      else if (k === "cnot") gate("CNOT");
      else if (k === "meas") measure();
      else if (k === "zero") init();
      else if (k === "rec") { const P = probs(), f = counts ? counts.map((v) => v / X.p.shots) : null; X.row([circ() || "—", nq === 1 ? +P[0].toFixed(4) : `00:${P[0].toFixed(2)} 11:${P[3].toFixed(2)}`, f ? (nq === 1 ? +f[0].toFixed(4) : `00:${f[0].toFixed(2)} 11:${f[3].toFixed(2)}`) : "—", X.p.shots, +conc().toFixed(3)]); X.step(5); }
    },
    tick(dt) {
      if (anim) {
        anim.t += dt / 0.75; const e = ease(anim.t), A = AXR[anim.g];
        for (let q = 0; q < nq; q++) { const f = anim.from[q], to = anim.to[q]; shownV[q] = anim.g !== "CNOT" && (nq === 1 || q === anim.q) ? rot(f, A, A[3] * e) : f.map((v, i) => lerp(v, to[i], e)); }
        syncVec(); if (anim.t >= 1) finishAnim();
      }
      if (meas) { measStep(Math.max(1, Math.ceil(meas.N * dt / 1.2))); D.dirty(); }
    },
    read: () => { const P = probs(), v = blochOf(0); return nq === 1 ? [["P(|0⟩)", P[0].toFixed(3)], ["P(|1⟩)", P[1].toFixed(3)], ["Блох (x, y, z)", v.map((a) => a.toFixed(2)).join(", ")], ["Хаалга", String(hist.length)]] : [["P(00)", P[0].toFixed(3)], ["P(11)", P[3].toFixed(3)], ["P(01)+P(10)", (P[1] + P[2]).toFixed(3)], ["Конкуренц C", conc().toFixed(2)], ["|r₀|", Math.hypot(...v).toFixed(2)]]; },
    busy: () => !!anim || !!meas,
    snap: () => ({ s: s.map((a) => [+a[0].toFixed(5), +a[1].toFixed(5)]), h: hist.map((h) => h.g + h.q) }),
    load(o) { if (!o || !Array.isArray(o.s) || o.s.length !== s.length) return; s = o.s.map((a) => a.slice()); hist = (o.h || []).map((x) => ({ g: x.slice(0, -1), q: +x.slice(-1) })); anim = null; shownV = [blochOf(0), nq === 2 ? blochOf(1) : [0, 0, 1]]; syncVec(); ui(); D.dirty(); },
  };
};

/* ======================= cache — кэш санах ойн симуляци ======================= */
M.cache = (X, D) => {
  const T = X.T, BASE = 0x10000000;
  const PAT = { seq: "Дараалсан массив 16 КБ × 2", row: "Матриц 128×128 — мөрөөр", col: "Матриц 128×128 — баганаар", stride: "256 Б алхамтай", rand: "Санамсаргүй (64 КБ)", loop: "Жижиг давталт 4 КБ × 8", conf: "Зөрчил: A[i], B[i] (32 КБ зайтай)" };
  function trace(pat) {
    const a = [];
    if (pat === "seq") { for (let p = 0; p < 2; p++) for (let i = 0; i < 4096; i++) a.push(BASE + i * 4); }
    else if (pat === "row" || pat === "col") { const n = 128; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) a.push(BASE + (pat === "row" ? i * n + j : j * n + i) * 4); }
    else if (pat === "stride") { for (let p = 0; p < 4; p++) for (let i = 0; i < 512; i++) a.push(BASE + i * 256); }
    else if (pat === "rand") { const r = rng(12345); for (let i = 0; i < 8192; i++) a.push(BASE + Math.floor(r() * 16384) * 4); }
    else if (pat === "loop") { for (let p = 0; p < 8; p++) for (let i = 0; i < 1024; i++) a.push(BASE + i * 4); }
    else { for (let p = 0; p < 2; p++) for (let i = 0; i < 1024; i++) { a.push(BASE + i * 4); a.push(BASE + 32768 + i * 4); } }
    return a;
  }
  function mk(sizeKB, block, ways) { const lines = sizeKB * 1024 / block, W = ways ? Math.min(ways, lines) : lines; return { lines, S: lines / W, W, block, tags: new Float64Array(lines).fill(-1), lru: new Float64Array(lines), t: 0 }; }
  function acc(c, addr) {
    const blk = Math.floor(addr / c.block), set = blk % c.S, tag = Math.floor(blk / c.S), o = set * c.W; c.t++;
    for (let w = 0; w < c.W; w++) if (c.tags[o + w] === tag) { c.lru[o + w] = c.t; return { hit: 1, set, way: w, tag, blk }; }
    let v = 0, m = Infinity; for (let w = 0; w < c.W; w++) { if (c.tags[o + w] < 0) { v = w; break; } if (c.lru[o + w] < m) { m = c.lru[o + w]; v = w; } }
    c.tags[o + v] = tag; c.lru[o + v] = c.t; return { hit: 0, set, way: v, tag, blk };
  }
  const simAll = (tr, kb, bl, w) => { const c = mk(kb, bl, w); let h = 0; for (const a of tr) h += acc(c, a).hit; return h / tr.length * 100; };
  let dieMT = 0, tr = [], C = null, i = 0, run = false, st = null, last = null, ev = null, seen = null, fa = null, sweepDone = false, finished = false, flash = 0;
  const ways = () => +X.p.ways, waysN = () => ways() || "бүрэн";
  function init() {
    tr = trace(X.p.pat); C = mk(+X.p.size, +X.p.block, ways()); i = 0; run = false; last = null; finished = false;
    st = { n: 0, h: 0, comp: 0, cap: 0, conf: 0 }; ev = new Float32Array(C.lines).fill(-9); evT = new Uint8Array(C.lines); seen = new Set(); fa = new Map();
    X.act("run", { on: false, n: "Ажиллуулах", icon: "play" }); X.result(null); D.dirty();
  }
  let evT = null, simT = 0;
  function step1() {
    if (i >= tr.length) return false;
    const addr = tr[i++], r = acc(C, addr); st.n++;
    const inFA = fa.has(r.blk); if (inFA) fa.delete(r.blk); fa.set(r.blk, 1); if (fa.size > C.lines) fa.delete(fa.keys().next().value);
    if (r.hit) st.h++; else if (!seen.has(r.blk)) st.comp++; else if (inFA) st.conf++; else st.cap++;
    seen.add(r.blk); const line = r.set * C.W + r.way; ev[line] = simT; evT[line] = r.hit; last = { addr, ...r }; if (!r.hit) flash = 1;
    return true;
  }
  const hr = () => st.n ? st.h / st.n * 100 : 0, amat = () => 1 + (1 - hr() / 100) * 100;
  function finish() {
    finished = true; run = false; X.act("run", { on: false, n: "Ажиллуулах", icon: "play" }); X.step(3);
    const m = st.n - st.h, tip = { seq: "Хоёр дахь давталт кэшэд багтвал (≥16 КБ) бүгд оногдол болно.", row: "Мөрөөр уншихад блок бүрийн бүх үг ашиглагдана — орон зайн локал байдал.", col: "Баганаар уншихад алхам 512 Б тул блок бүрээс ганц үг ашиглагдана — кэш том биш бол алдалт их.", stride: "256 Б алхам ≥ блок тул бараг бүх хандалт алдана.", rand: "Санамсаргүй хандалтад локал байдал бага — оногдол ≈ кэш/өгөгдлийн харьцаа.", loop: "Ажлын олонлог (4 КБ) кэшэд багтвал зөвхөн заавал алдалт үлдэнэ.", conf: "A[i], B[i] нэг индекст буудаг тул шууд буулгалтад бие биеэ шахна — 2+ замт кэш зөрчлийг арилгана." }[X.p.pat];
    X.result(`${X.p.size} КБ, ${X.p.block} Б блок, ${waysN()}${ways() ? " замт" : " ассоциатив"}, «${PAT[X.p.pat]}»: оногдол <b>${hr().toFixed(1)}%</b> (${st.n} хандалт, алдалт ${m}: заавал ${st.comp}, багтаамж ${st.cap}, зөрчил ${st.conf}). AMAT = 1 + ${(m / st.n).toFixed(3)}·100 = <b>${amat().toFixed(1)} нс</b>. ${tip}`);
  }
  function sweep() {
    const t = trace(X.p.pat), bl = +X.p.block, d1 = [], d4 = [];
    for (let k = 0; k <= 6; k++) { const kb = 2 ** k; if (kb * 1024 / bl < 4) continue; d1.push([k, +simAll(t, kb, bl, 1).toFixed(2)]); d4.push([k, +simAll(t, kb, bl, 4).toFixed(2)]); }
    X.plotSet(0, d1); X.plotSet(1, d4); X.plotSet(2, [[Math.log2(+X.p.size), +simAll(t, +X.p.size, bl, ways()).toFixed(2)]]); sweepDone = true; X.step(4);
    const k8 = d1.find((p) => p[1] > 90);
    X.note(`Хэмжээгээр харьцууллаа: шууд буулгалт ${d1[0][1]}% → ${d1[d1.length - 1][1]}%, 4 замт ${d4[0][1]}% → ${d4[d4.length - 1][1]}%`);
    if (!finished) X.result(`«${PAT[X.p.pat]}», ${bl} Б блок: кэшийг 1 → 64 КБ болгоход оногдол (шууд) ${d1[0][1]}% → ${d1[d1.length - 1][1]}%, 4 замт ${d4[0][1]}% → ${d4[d4.length - 1][1]}%${k8 ? `; 90%-иас дээш гарах хамгийн бага хэмжээ ${2 ** k8[0]} КБ` : ""}.`);
  }
  /* ---- 3D: эх хавтан — CPU (кэш), RAM, өгөгдлийн урсгал ---- */
  const mb = new T.Group(); X.add(mb, 4.75, 0, -0.4, -0.25);
  const pcb = canvas(256, 192), pc = pcb.getContext("2d"); pc.fillStyle = "#14532d"; pc.fillRect(0, 0, 256, 192); pc.strokeStyle = "rgba(250,204,21,.45)"; pc.lineWidth = 1.2;
  for (let k = 0; k < 26; k++) { pc.beginPath(); const y = 20 + k * 6; pc.moveTo(110, y); pc.lineTo(150, y); pc.lineTo(160, y + 8); pc.lineTo(200, y + 8); pc.stroke(); }
  for (let k = 0; k < 40; k++) { pc.fillStyle = "rgba(203,213,225,.5)"; pc.fillRect((k * 53) % 240 + 8, (k * 37) % 176 + 8, 3, 2); }
  const board = X.box(4.2, 0.1, 3.1, "#14532d", { r: 0.6 }); mb.add(board);
  const bt = planeTex(X, 4.2, 3.1, pcb, { r: 0.55 }); bt.rotation.x = -Math.PI / 2; bt.position.y = 0.102; mb.add(bt);
  mb.add(X.rbox(1.45, 0.12, 1.45, 0.04, "#1f2937", { r: 0.5 }).translateX(-0.8));
  const die = canvas(256, 256), dc = die.getContext("2d"), dieM = planeTex(X, 1.15, 1.15, die, { r: 0.35, m: 0.4 }); dieM.rotation.x = -Math.PI / 2; dieM.position.set(-0.8, 0.235, 0); mb.add(dieM);
  const ihs = X.rbox(1.25, 0.03, 1.25, 0.02, "#9ca3af", { m: 0.85, r: 0.25 }); ihs.position.set(-0.8, 0.2, 0); mb.add(ihs);
  function paintDie() {
    dc.fillStyle = "#1e293b"; dc.fillRect(0, 0, 256, 256);
    [[8, 8], [132, 8], [8, 132], [132, 132]].forEach(([x, y], k) => { dc.fillStyle = "#334155"; dc.fillRect(x, y, 116, 76); dc.fillStyle = "#cbd5e1"; dc.font = "700 16px Manrope, sans-serif"; dc.fillText("Цөм " + (k + 1), x + 8, y + 22);
      const l1 = k === 0 ? (flash > 0.05 ? `rgba(239,68,68,${0.4 + flash * 0.6})` : last?.hit ? "#16a34a" : "#0e7490") : "#0e7490"; dc.fillStyle = l1; dc.fillRect(x + 8, y + 34, 48, 34); dc.fillStyle = "#fff"; dc.font = "800 14px Manrope, sans-serif"; dc.fillText("L1", x + 20, y + 56); dc.fillStyle = "#6d28d9"; dc.fillRect(x + 62, y + 34, 46, 34); dc.fillStyle = "#fff"; dc.fillText("L2", x + 74, y + 56); });
    dc.fillStyle = "#a16207"; dc.fillRect(8, 90, 240, 36); dc.fillStyle = "#fff"; dc.font = "800 16px Manrope, sans-serif"; dc.fillText("L3 кэш (хуваалцсан)", 50, 114); dieM.refresh();
  }
  const ramC = canvas(256, 64), rc = ramC.getContext("2d"); rc.fillStyle = "#065f46"; rc.fillRect(0, 0, 256, 64); for (let k = 0; k < 8; k++) { rc.fillStyle = "#111827"; rc.fillRect(8 + k * 31, 10, 24, 34); } rc.fillStyle = "#eab308"; rc.fillRect(0, 54, 256, 10);
  const ramT = texOf(X, ramC), ramM = new T.MeshStandardMaterial({ map: ramT, roughness: 0.5 });
  [0.75, 1.15].forEach((x) => { const sl = X.box(0.16, 0.14, 2.5, "#111827"); sl.position.set(x, 0.1, 0); mb.add(sl); const st_ = new T.Mesh(new T.BoxGeometry(0.05, 0.7, 2.4), ramM); st_.position.set(x, 0.55, 0); mb.add(st_); });
  [[-1.75, 0.9], [-1.75, -0.9], [0.15, 1.1], [0.15, -1.1]].forEach(([x, z]) => { const cp = X.cyl(0.09, 0.09, 0.32, "#1f2937", { m: 0.5 }); cp.position.set(x, 0.1, z); mb.add(cp); });
  const NPk = 28, pim = new T.InstancedMesh(new T.SphereGeometry(0.05, 8, 6), new T.MeshBasicMaterial({ color: X.col("#f87171"), toneMapped: false }), NPk); mb.add(pim);
  const pk = Array.from({ length: NPk }, () => ({ t: -1, z: 0 })), m4 = new T.Matrix4();
  X.tag(dieM, "CPU — L1 кэш (улаан анивчвал алдалт, ногоон — оногдол)"); X.tag(mb, "Эх хавтан: CPU, кэш, DRAM санах ой");
  X.label("CPU · L1 кэш", [3.95, 1.0, -0.2]); X.label("RAM", [5.85, 1.4, -0.85]);
  let spawnAcc = 0;
  /* ---- дэлгэц ---- */
  D.draw = (c, W, H) => {
    chrome(c, W, H, `Кэш симулятор · ${X.p.size} КБ · ${X.p.block} Б блок · ${waysN()}${ways() ? "-замт" : ""} · LRU`, `${st.n}/${tr.length}`);
    pnl(c, 12, 42, 600, 330, "Кэшийн мөрүүд", `${C.S} олонлог × ${C.W} зам = ${C.lines} мөр`);
    const cols = C.lines <= 64 ? 16 : C.lines <= 256 ? 32 : 64, rows = Math.ceil(C.lines / cols), cw = 576 / cols, ch = Math.min(40, 270 / rows), now = simT;
    for (let l = 0; l < C.lines; l++) { const x = 24 + (l % cols) * cw, y = 70 + Math.floor(l / cols) * ch, age = now - ev[l]; let col = C.tags[l] < 0 ? "#0b1222" : "#334155"; if (age < 0.6) col = evT[l] ? mixc("#22c55e", "#334155", age / 0.6) : mixc("#ef4444", "#334155", age / 0.6); c.fillStyle = col; c.fillRect(x + 0.5, y + 0.5, cw - 1, ch - 1); }
    if (C.W > 1 && C.W < cols) { c.strokeStyle = "rgba(147,197,253,.35)"; c.lineWidth = 1; for (let k = 0; k <= cols; k += C.W) { c.beginPath(); c.moveTo(24 + k * cw, 70); c.lineTo(24 + k * cw, 70 + rows * ch); c.stroke(); } }
    tx(c, "■ хоосон  ■ хүчинтэй  ■ оногдол  ■ алдалт", 24, 70 + rows * ch + 14, { s: 12, c: "#94a3b8" });
    // хаягийн задаргаа
    pnl(c, 12, 380, 600, 238, "Хаягийн задаргаа (32 бит)");
    const ob = Math.log2(+X.p.block), ib = Math.log2(C.S), tb = 32 - ob - ib;
    if (last) {
      const bits = (last.addr >>> 0).toString(2).padStart(32, "0"), cwB = 17;
      for (let k = 0; k < 32; k++) { const f = k < tb ? 0 : k < tb + ib ? 1 : 2; c.fillStyle = ["#7c3aed", "#0891b2", "#ca8a04"][f]; c.fillRect(30 + k * cwB, 424, cwB - 2, 30); tx(c, bits[k], 30 + k * cwB + (cwB - 2) / 2, 439, { s: 14, w: 800, a: "center", m: true, c: "#fff" }); }
      tx(c, `0x${(last.addr >>> 0).toString(16).toUpperCase()}`, 30, 478, { s: 18, w: 800, m: true, c: "#e2e8f0" });
      tx(c, `тег ${tb} бит = 0x${last.tag.toString(16)}`, 30, 508, { s: 14, c: "#c4b5fd", m: true }); tx(c, `индекс ${ib} бит = ${last.set}`, 260, 508, { s: 14, c: "#67e8f9", m: true }); tx(c, `шилжилт ${ob} бит = ${last.addr % +X.p.block}`, 440, 508, { s: 14, c: "#fde047", m: true });
      tx(c, last.hit ? "✓ ОНОГДОЛ (hit) — 1 нс" : "✗ АЛДАЛТ (miss) — DRAM-аас блок татна ≈100 нс", 30, 544, { s: 16, w: 800, c: last.hit ? "#86efac" : "#fca5a5" });
    } else tx(c, "«Алхам» эсвэл «Ажиллуулах» дарна уу", 30, 460, { s: 14, c: "#64748b" });
    tx(c, `Загвар: «${PAT[X.p.pat]}»`, 30, 590, { s: 13, c: "#94a3b8" });
    // статистик
    pnl(c, 624, 42, 388, 576, "Гүйцэтгэл");
    tx(c, "Оногдол (hit rate)", 640, 82, { s: 14, c: "#94a3b8" }); tx(c, hr().toFixed(1) + "%", 996, 118, { s: 40, w: 800, a: "right", m: true, c: hr() > 90 ? "#86efac" : hr() > 60 ? "#fde68a" : "#fca5a5" });
    bar(c, 640, 150, 356, 14, hr() / 100, "#22c55e");
    const m = st.n - st.h || 1, Ls = [["Заавал (compulsory)", st.comp, "#38bdf8"], ["Багтаамж (capacity)", st.cap, "#f59e0b"], ["Зөрчил (conflict)", st.conf, "#ef4444"]];
    tx(c, `Алдалт: ${st.n - st.h} — «3C» ангилал`, 640, 196, { s: 14, w: 700, c: "#e2e8f0" });
    let x0 = 640; Ls.forEach(([, v, col]) => { const w = 356 * v / m; if (st.n - st.h) { c.fillStyle = col; c.fillRect(x0, 212, w, 18); } x0 += w; });
    Ls.forEach(([n, v, col], k) => { c.fillStyle = col; c.fillRect(640, 252 + k * 28, 12, 12); tx(c, n, 660, 258 + k * 28, { s: 13, c: "#cbd5e1" }); tx(c, String(v), 996, 258 + k * 28, { s: 14, w: 800, a: "right", m: true }); });
    tx(c, "AMAT = t_hit + m·t_miss", 640, 360, { s: 14, c: "#94a3b8", m: true }); tx(c, `= 1 + ${(1 - hr() / 100).toFixed(3)}·100 = ${amat().toFixed(1)} нс`, 640, 386, { s: 15, w: 800, c: "#fde68a", m: true });
    // хандалтын зураглал
    tx(c, "Санах ойн хандалт (сүүлийн 120)", 640, 430, { s: 13, c: "#94a3b8" });
    const lo = Math.min(...tr.slice(0, 2000)), hi = Math.max(...tr.slice(0, 2000)) + 4 || lo + 1; c.fillStyle = "#1e293b"; c.fillRect(640, 444, 356, 26);
    for (let k = Math.max(0, i - 120); k < i; k++) { const a = tr[k], x = 640 + (a - lo) / Math.max(1, hi - lo) * 356; c.fillStyle = k === i - 1 ? "#fde047" : "rgba(96,165,250,.6)"; c.fillRect(Math.min(994, x), 446, 2, 22); }
    tx(c, `${C.lines} мөр · ${C.S} олонлог`, 640, 500, { s: 13, c: "#cbd5e1" }); tx(c, `тег/индекс/шилжилт = ${tb}/${ib}/${ob} бит`, 640, 526, { s: 13, c: "#cbd5e1", m: true });
    tx(c, run ? "▶ ажиллаж байна" : finished ? "✓ мөр дууссан" : "⏸ бэлэн", 640, 590, { s: 15, w: 800, c: run ? "#86efac" : "#cbd5e1" });
  };
  return {
    title: "Кэш санах ой: шууд ба олон замт буулгалт, хандалтын загвар, оногдол",
    goal: "Шууд буулгалттай болон олон замт (set-associative) кэшийн ажиллагааг хандалт бүрээр симуляцлах, кэшийн хэмжээ, блок, ассоциатив байдал ба хандалтын загвар (локал байдал) оногдлын хувь, алдалтын 3C төрөл, AMAT-д хэрхэн нөлөөлөхийг судлах.",
    kit: ["Эх хавтан: CPU (L1/L2/L3 кэш), DRAM санах ой", "Кэш симулятор (LRU солих бодлого)", "Хандалтын мөр: массив, матриц, санамсаргүй, давталт", "32 битийн хаяг: тег | индекс | шилжилт"],
    theory: "<p>Хаяг → <b>блок = ⌊A/B⌋</b>, <b>индекс = блок mod S</b>, <b>тег = ⌊блок/S⌋</b> (B — блокийн хэмжээ, S = мөр/зам — олонлогийн тоо). Шууд буулгалт: олонлог бүрт 1 мөр; k-замт: k мөр, LRU-гаар солино; бүрэн ассоциатив: S = 1.</p><p>Алдалтын <b>3C</b>: <b>заавал</b> — блок анх удаа; <b>багтаамж</b> — ажлын олонлог кэшээс том; <b>зөрчил</b> — ижил индекст буусан блокууд бие биеэ шахах (бүрэн ассоциатив кэш оногдох байсан).</p><p>Дундаж хандалтын хугацаа: <b>AMAT = t<sub>hit</sub> + m·t<sub>miss</sub></b> (энд 1 нс + m·100 нс). Цаг хугацааны ба орон зайн <b>локал байдал</b> — кэш ажиллах үндэс: матрицыг мөрөөр уншвал блок бүр бүрэн ашиглагдана.</p>",
    steps: ["Кэшийн хэмжээ, блок, замын тоо ба хандалтын загвараа сонгоно", "«Алхам» — нэг хандалтын хаягийг тег/индекс/шилжилт болгон задлахыг харна", "«Ажиллуулах» — бүх мөрийг гүйлгэж оногдлын хувь, 3C алдалтыг ажиглана", "Мөрийн төгсгөлд AMAT-ыг тооцоолно", "«Хэмжээгээр харьцуулах» — 1–64 КБ-д шууд ба 4 замт кэшийг харьцуулна", "Мөр ↔ багана, «зөрчил» загварт 1 ↔ 2+ замыг харьцуулж бүртгэнэ"],
    params: [
      { k: "size", n: "Кэшийн хэмжээ", opts: [1, 2, 4, 8, 16, 32].map((v) => [v, v + " КБ"]), v: 4 },
      { k: "block", n: "Блокийн хэмжээ", opts: [16, 32, 64, 128].map((v) => [v, v + " Б"]), v: 64 },
      { k: "ways", n: "Ассоциатив байдал", opts: [[1, "Шууд буулгалт (1 зам)"], [2, "2 замт"], [4, "4 замт"], [8, "8 замт"], [0, "Бүрэн ассоциатив"]], v: 1 },
      { k: "pat", n: "Хандалтын загвар", opts: Object.entries(PAT), v: "row" },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", pri: true, icon: "play" }, { k: "step", n: "Алхам", icon: "plus" }, { k: "sweep", n: "Хэмжээгээр харьцуулах", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Кэшийн хэмжээ, log₂(КБ)", y: "Оногдол, %", type: "both", xr: [0, 6], yr: [0, 100], series: [{ n: "Шууд (1 зам)" }, { n: "4 замт", c: "#7c3aed" }, { n: "Одоогийн", c: "#e11d48" }] },
    cols: ["Хэмжээ, КБ", "Блок, Б", "Зам", "Загвар", "Оногдол, %", "Заавал", "Багтаамж", "Зөрчил", "AMAT, нс"],
    view: { pos: [1.2, 6.8, 14.0], target: [0.7, 2.0, -0.4] },
    reset() { X.plotClear(); sweepDone = false; init(); paintDie(); X.step(0); },
    onParam() { init(); if (sweepDone) sweep(); X.step(0); },
    onAction(k) {
      if (k === "run") { if (finished) init(); run = !run; X.act("run", { on: run, n: run ? "Зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play" }); if (run) X.step(2); }
      else if (k === "step") { if (finished) init(); step1(); X.step(1); if (i >= tr.length) finish(); }
      else if (k === "sweep") sweep();
      else if (k === "rec") { X.row([+X.p.size, +X.p.block, ways() || "бүрэн", PAT[X.p.pat], +hr().toFixed(2), st.comp, st.cap, st.conf, +amat().toFixed(2)]); X.step(5); }
    },
    tick(dt) {
      simT += dt;
      if (run) { const K = Math.ceil(tr.length / 240); let miss = 0; for (let k = 0; k < K; k++) { if (!step1()) break; if (!last.hit) miss++; } spawnAcc += Math.min(3, miss * 0.25); if (i >= tr.length) finish(); D.dirty(); }
      if (flash > 0) { flash = Math.max(0, flash - dt * 3); }
      if (run || flash > 0) { dieMT += dt; if (dieMT > 0.12) { dieMT = 0; paintDie(); } }
      // өгөгдлийн бөөм: RAM → CPU (алдалт бүрт)
      while (spawnAcc >= 1) { spawnAcc -= 1; const p = pk.find((q) => q.t < 0); if (p) { p.t = 0; p.z = (Math.random() - 0.5) * 2; } }
      pk.forEach((p, k) => { if (p.t >= 0) { p.t += dt * 1.6; if (p.t >= 1) p.t = -1; } if (p.t < 0) m4.makeScale(0, 0, 0); else { const u = p.t; m4.makeTranslation(lerp(0.95, -0.8, u), 0.3 + Math.sin(u * Math.PI) * 0.6, lerp(p.z, 0, u)); } pim.setMatrixAt(k, m4); });
      pim.instanceMatrix.needsUpdate = true;
    },
    read: () => [["Хандалт", `${st.n}/${tr.length}`], ["Оногдол", hr().toFixed(1), "%"], ["Алдалт (З/Б/Зөр)", `${st.comp}/${st.cap}/${st.conf}`], ["AMAT", amat().toFixed(1), "нс"]],
    busy: () => run,
    snap: () => ({ i }),
    load(s) { if (!s) return; const n = s.i | 0; if (n < i) init(); while (i < n && step1()); if (i >= tr.length && !finished) finish(); D.dirty(); },
  };
};

/* ======================= iot — MQTT мэдрэгчийн сүлжээ ======================= */
M.iot = (X, D) => {
  const T = X.T, SPEED = 10, CAP = 2500, SELF = CAP * 0.03 / 8760;
  const RAD = { wifi: ["Wi-Fi (ESP32)", 160, 0.8, 0.010], ble: ["BLE 5.0", 8, 0.004, 0.002], zig: ["Zigbee", 30, 0.006, 0.003], lora: ["LoRa (SF7)", 40, 0.06, 0.0015] };
  const NODES = [
    { id: "temp", n: "Температур", topic: "lab/room1/temp", u: "°C", pos: [3.55, 1.15, -2.08], v: (t) => 21.5 + 1.2 * Math.sin(t / 900) + X.noise(0.08), d: 1 },
    { id: "hum", n: "Чийгшил", topic: "lab/room1/humidity", u: "%", pos: [5.75, 1.15, -2.08], v: (t) => 38 + 4 * Math.sin(t / 1300 + 1) + X.noise(0.3), d: 1 },
    { id: "co2", n: "CO₂", topic: "lab/room1/co2", u: "ppm", pos: [4.95, 0.62, -0.55], v: (t) => 620 + 260 * Math.max(0, Math.sin(t / 700)) + X.noise(8), d: 0 },
    { id: "pir", n: "Хөдөлгөөн", topic: "lab/room1/motion", u: "", pos: [2.82, 1.5, -0.4], v: () => (Math.random() < 0.25 ? 1 : 0), d: 0 },
    { id: "lux", n: "Гэрэлтүүлэг", topic: "lab/room1/light", u: "лк", pos: [4.65, 1.55, -2.08], v: (t) => 420 + 180 * Math.sin(t / 2000) + X.noise(6), d: 0 },
  ];
  let simT = 0, run = false, stt = null, log = [], hist = {}, lastV = {}, next = [], pkts = [], ev = 0;
  const qos = () => +X.p.qos, p = () => X.p.loss / 100;
  const tries = () => qos() ? (1 - p() ** 4) / (1 - p() || 1e-9) : 1;
  const pdel = () => qos() ? 1 - p() ** 4 : 1 - p();
  function iavg(rk = X.p.radio, Tp = X.p.period) { const [, it, tt, isl] = RAD[rk], Q = it * tt * (qos() ? 1.3 : 1) + 0.075; return isl + Q * tries() / Tp + SELF; }
  const lifeD = (rk, Tp) => CAP / iavg(rk, Tp) / 24;
  function init() {
    simT = 0; stt = { sent: 0, deliv: 0, lost: 0, retx: 0, pub: 0 }; log = []; hist = {}; lastV = {}; NODES.forEach((nd, k) => { hist[nd.id] = []; next[k] = k * 0.7; });
    pkts.forEach((q) => (q.on = false)); X.result(null); chartLife(); D.dirty();
  }
  function chartLife() {
    const Ts = [1, 2, 3, 5, 7, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240, 300];
    Object.keys(RAD).forEach((rk, k) => X.plotSet(k, Ts.map((t) => [t, +lifeD(rk, t).toPrecision(4)])));
    X.chartCfg({ lines: [{ x: X.p.period, n: `T = ${X.p.period} с`, c: "#e11d48" }] });
  }
  const fmtT = (t) => { const s = Math.floor(t), h = 12 + Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return `${String(h % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
  /* ---- 3D: өрөө, мэдрэгчийн зангилаа, брокер, пакетууд ---- */
  const room = new T.Group(); X.add(room);
  const fl = X.box(4.4, 0.08, 3.4, "#d6b48a", { r: 0.8 }); fl.position.set(4.65, 0, -0.55); room.add(fl);
  const wb = X.box(4.4, 1.9, 0.08, "#bfd3ea", { r: 0.9 }); wb.position.set(4.65, 0.08, -2.25); room.add(wb);
  const wl = X.box(0.08, 1.9, 3.4, "#a9c0dc", { r: 0.9 }); wl.position.set(2.45, 0.08, -0.55); room.add(wl);
  const win = X.box(1.3, 0.8, 0.02, X.mat("#93c5fd", { e: "#60a5fa", ei: 0.35 })); win.position.set(4.65, 0.9, -2.2); room.add(win);
  const tbl = X.box(1.2, 0.05, 0.8, "#8b5e34"); tbl.position.set(4.95, 0.5, -0.55); room.add(tbl);
  [[-0.5, -0.32], [0.5, -0.32], [-0.5, 0.32], [0.5, 0.32]].forEach(([x, z]) => { const lg = X.box(0.06, 0.45, 0.06, "#6b4423"); lg.position.set(4.95 + x, 0.06, -0.55 + z); room.add(lg); });
  const nodeM = NODES.map((nd) => {
    const g = new T.Group(); g.position.set(...nd.pos); room.add(g);
    g.add(X.rbox(0.32, 0.22, 0.16, 0.04, "#f8fafc", { r: 0.5 }).translateY(-0.11));
    const led = new T.Mesh(new T.SphereGeometry(0.03, 8, 6), ledMat(X, "#22c55e", 0.3)); led.position.set(0.1, 0.05, 0.085); g.add(led);
    const ant = X.cyl(0.012, 0.012, 0.28, "#111827"); ant.position.set(-0.11, 0.1, 0); g.add(ant);
    X.tag(g, `${nd.n} мэдрэгч (${nd.topic}) — дарж хэмжилт илгээх`, () => publish(NODES.indexOf(nd), true));
    return { g, led, flash: 0 };
  });
  const bx = 1.95, bz = -1.75;
  const broker = new T.Group(); X.add(broker, bx, 0, bz, 0.4);
  broker.add(X.rbox(0.95, 0.32, 0.7, 0.05, "#be123c", { r: 0.45 }));
  const bled = [0, 1, 2].map((k) => { const l = new T.Mesh(new T.SphereGeometry(0.03, 8, 6), ledMat(X, ["#22c55e", "#f59e0b", "#38bdf8"][k], 0.3)); l.position.set(-0.3 + k * 0.12, 0.2, 0.36); broker.add(l); return l; });
  [-0.3, 0.3].forEach((x) => { const a = X.cyl(0.02, 0.025, 0.7, "#111827"); a.position.set(x, 0.32, -0.25); a.rotation.z = x * 0.6; broker.add(a); });
  X.tag(broker, "MQTT брокер (Mosquitto, порт 1883) — мессежийг захиалагчид дамжуулна");
  X.label("MQTT брокер", [bx, 1.25, bz]); X.label("Мэдрэгчийн өрөө", [4.65, 2.35, -1.6]);
  const brokerP = [bx, 0.45, bz], monP = [-1.2, 2.7, -1.2];
  const NPK = 40, pim = new T.InstancedMesh(new T.SphereGeometry(0.06, 10, 8), new T.MeshBasicMaterial({ color: X.col("#ffffff"), toneMapped: false }), NPK); X.add(pim);
  const cOK = X.col("#22d3ee"), cDn = X.col("#a3e635"), cLost = X.col("#ef4444"), cRe = X.col("#f59e0b"), m4 = new T.Matrix4();
  for (let k = 0; k < NPK; k++) { pkts.push({ on: false }); pim.setColorAt(k, cOK); m4.makeScale(0, 0, 0); pim.setMatrixAt(k, m4); }
  function launch(o) { const q = pkts.find((x) => !x.on); if (!q) return null; Object.assign(q, { on: true, t: 0, fall: 0, vy: 0, y: 0, lf: false }, o); return q; }
  function publish(k, manual) {
    const nd = NODES[k], val = nd.v(simT); lastV[nd.id] = val; stt.pub++; nodeM[k].flash = 1;
    sendTry(k, val, 0);
    if (manual) X.step(1);
  }
  function sendTry(k, val, tryN) {
    stt.sent++; if (tryN) stt.retx++;
    const lost = Math.random() < p(), nd = NODES[k];
    const q = launch({ k, val, tryN, lost, lossAt: 0.35 + Math.random() * 0.4, a: nd.pos.slice(), b: brokerP, ph: 1, dur: 1.1 });
    if (!q) { if (lost) onLost(k, val, tryN); else onArrive(k, val, tryN); }
  }
  function onLost(k, val, tryN) {
    stt.lost++; const nd = NODES[k];
    if (qos() && tryN < 3) { log.unshift([simT, nd.topic, "алдагдсан → дахин илгээнэ (PUBACK ирсэнгүй)", 2]); setTimeout0(() => sendTry(k, val, tryN + 1), 0.6); }
    else log.unshift([simT, nd.topic, `${fmtV(nd, val)} — алдагдсан${qos() ? " (3 удаа)" : " (QoS 0)"}`, 1]);
    if (log.length > 40) log.length = 40;
  }
  function onArrive(k, val, tryN) {
    stt.deliv++; const nd = NODES[k], h = hist[nd.id]; h.push(val); if (h.length > 40) h.shift();
    log.unshift([simT, nd.topic, `${fmtV(nd, val)}  QoS${qos()}${tryN ? " ↻" + tryN : ""}`, 0]); if (log.length > 40) log.length = 40;
    launch({ k, val, ph: 2, a: brokerP, b: monP, dur: 0.6, lost: false });
  }
  const fmtV = (nd, v) => nd.id === "pir" ? (v ? "ХӨДӨЛГӨӨН" : "тайван") : v.toFixed(nd.d) + " " + nd.u;
  const timers = []; const setTimeout0 = (fn, dt) => timers.push({ fn, t: dt });
  function deliveredPct() { return stt.pub ? Math.min(100, stt.deliv / stt.pub * 100) : 0; }
  function maybeResult() {
    if (stt.pub < 40 || stt.res) return; stt.res = 1;
    const life = lifeD(X.p.radio, X.p.period), yrs = life / 365;
    X.result(`T = ${X.p.period} с, ${RAD[X.p.radio][0]}, QoS ${qos()}, алдагдал ${X.p.loss}%: ${stt.pub} хэмжилтээс <b>${deliveredPct().toFixed(1)}%</b> хүрсэн (онол ${(pdel() * 100).toFixed(2)}%), дахин илгээлт ${stt.retx}. Дундаж гүйдэл <b>${(iavg() * 1000).toFixed(1)} мкА</b> → 2×AA (${CAP} мА·ц) ≈ <b>${life < 60 ? life.toFixed(1) + " хоног" : yrs.toFixed(1) + " жил"}</b>.`);
    X.step(3);
  }
  D.draw = (c, W, H) => {
    chrome(c, W, H, `MQTT хяналтын самбар · broker 192.168.1.10:1883 · ${RAD[X.p.radio][0]} · QoS ${qos()}`, fmtT(simT));
    NODES.forEach((nd, k) => {
      const x = 12 + k * 202, y = 42; pnl(c, x, y, 194, 156); tx(c, nd.n, x + 12, y + 18, { s: 14, w: 800, c: "#93c5fd" }); tx(c, nd.topic.replace("lab/room1/", ".../"), x + 182, y + 18, { s: 11, c: "#64748b", a: "right", m: true });
      const v = hist[nd.id]?.slice(-1)[0]; tx(c, v == null ? "—" : fmtV(nd, v), x + 12, y + 56, { s: nd.id === "pir" ? 18 : 24, w: 800, c: v == null ? "#64748b" : "#e2e8f0", m: true });
      const h = hist[nd.id] || []; if (h.length > 1) { const lo = Math.min(...h), hi = Math.max(...h) + 1e-9; c.beginPath(); h.forEach((q, j) => { const px = x + 12 + j / 39 * 170, py = y + 140 - (q - lo) / (hi - lo) * 50; if (j) c.lineTo(px, py); else c.moveTo(px, py); }); c.strokeStyle = PALC[k]; c.lineWidth = 2; c.stroke(); }
      dot(c, x + 178, y + 56, 6, nodeM[k].flash > 0.2 ? "#22c55e" : "#334155");
    });
    pnl(c, 12, 206, 600, 412, "Мессежийн бүртгэл (subscribe: lab/room1/#)");
    log.slice(0, 16).forEach(([t, tp, msg, bad], j) => { const y = 238 + j * 23; tx(c, fmtT(t), 24, y, { s: 12.5, m: true, c: "#64748b" }); tx(c, tp.replace("lab/room1/", ""), 100, y, { s: 12.5, m: true, c: bad ? "#fca5a5" : "#93c5fd" }); tx(c, msg, 200, y, { s: 12.5, m: true, c: bad === 1 ? "#f87171" : bad === 2 ? "#fbbf24" : "#e2e8f0" }); });
    if (!log.length) tx(c, "«Сүлжээг асаах» дарна уу — мэдрэгчүүд T секунд тутам publish хийнэ", 24, 260, { s: 13, c: "#64748b" });
    pnl(c, 624, 206, 388, 412, "Статистик ба эрчим хүч");
    const S_ = [["Хэмжилт (publish)", stt.pub], ["Илгээлт (дахин орсон)", `${stt.sent} (${stt.retx})`], ["Хүрсэн", stt.deliv], ["Алдагдсан пакет", stt.lost]];
    S_.forEach(([n, v], j) => { tx(c, n, 640, 244 + j * 26, { s: 13, c: "#94a3b8" }); tx(c, String(v), 996, 244 + j * 26, { s: 14, w: 800, a: "right", m: true }); });
    tx(c, "Хүргэлт", 640, 360, { s: 13, c: "#94a3b8" }); tx(c, `${deliveredPct().toFixed(1)}% (онол ${(pdel() * 100).toFixed(1)}%)`, 996, 360, { s: 14, w: 800, a: "right", c: "#86efac" }); bar(c, 640, 374, 356, 10, deliveredPct() / 100, "#22c55e");
    tx(c, `Ī = I_унт + Q·E[илгээлт]/T = ${(iavg() * 1000).toFixed(1)} мкА`, 640, 410, { s: 13, w: 700, c: "#fde68a", m: true });
    Object.keys(RAD).forEach((rk, j) => { const d = lifeD(rk, X.p.period), y = 440 + j * 40, f = clamp(Math.log10(d) / 4, 0, 1); tx(c, RAD[rk][0], 640, y, { s: 13, w: rk === X.p.radio ? 800 : 600, c: rk === X.p.radio ? "#fff" : "#94a3b8" }); bar(c, 640, y + 10, 270, 10, f, PALC[j]); tx(c, d < 60 ? d.toFixed(1) + " хоног" : (d / 365).toFixed(1) + " жил", 996, y + 14, { s: 13, w: 800, a: "right" }); });
    tx(c, "2×AA 2500 мА·ц, өөрөө цэнэг алдалт 3%/жил", 640, 604, { s: 11, c: "#64748b" });
  };
  return {
    title: "IoT мэдрэгчийн сүлжээ: MQTT, түүвэрлэлт, батерейн хугацаа, пакет алдагдал",
    goal: "Өрөөнд байрлуулсан утасгүй мэдрэгчийн зангилаанууд MQTT брокер руу мэдээлэл илгээх (publish/subscribe) явцыг ажиглаж, түүвэрлэлтийн үе, радио технологи, QoS ба пакет алдагдал нь хүргэлтийн найдвартай байдал, дундаж гүйдэл, батерейн хугацаанд хэрхэн нөлөөлөхийг тооцоолох.",
    kit: ["5 мэдрэгчийн зангилаа (температур, чийг, CO₂, хөдөлгөөн, гэрэл)", "MQTT брокер (Mosquitto, 1883 порт)", "Компьютер — хяналтын самбар (subscriber)", "Тэжээл: 2×AA (2500 мА·ц)", "Радио: Wi-Fi, BLE, Zigbee, LoRa"],
    theory: "<p><b>MQTT</b> — publish/subscribe протокол: зангилаа «lab/room1/temp» сэдэвт мессеж илгээж, брокер тухайн сэдвийг захиалсан (subscribe) клиентүүдэд дамжуулна. <b>QoS 0</b> — «нэг удаа, баталгаагүй»; <b>QoS 1</b> — PUBACK ирэхгүй бол дахин илгээнэ (энд 3 хүртэл).</p><p>Хүргэлтийн магадлал: QoS 0 — 1 − p; QoS 1 — 1 − p⁴. Дундаж илгээлтийн тоо E = (1 − p⁴)/(1 − p).</p><p>Дундаж гүйдэл: <b>Ī = I<sub>унт</sub> + (I<sub>TX</sub>·t<sub>TX</sub> + Q<sub>мэдрэгч</sub>)·E / T</b>; батерейн хугацаа <b>t = C / Ī</b>. Зангилаа ихэнх хугацаандаа гүн унтдаг тул T-г 2 дахин нэмэхэд хугацаа бараг 2 дахин уртасна — Wi-Fi (160 мА × 0.8 с) нь BLE/Zigbee-ээс мянга гаруй дахин их цэнэг зарцуулна.</p>",
    steps: ["Түүвэрлэлтийн үе T, радио, QoS-ээ сонгоно", "«Сүлжээг асаах» — пакетууд мэдрэгчээс брокер, дараа нь дэлгэц рүү нисэхийг ажиглана", "Пакет алдагдлыг нэмж, QoS 0 үед мессеж гээгдэхийг харна", "QoS 1 болгож хүргэлт ба эрчим хүчний зардлыг харьцуулна", "Радио ба T-ээс хамаарах батерейн хугацааг графикаас уншина", "Үр дүнг бүртгэнэ"],
    params: [
      { k: "period", n: "Түүвэрлэлтийн үе T", u: "с", min: 1, max: 60, step: 1, v: 10 },
      { k: "loss", n: "Пакет алдагдал", u: "%", min: 0, max: 40, step: 1, v: 8 },
      { k: "qos", n: "MQTT QoS", opts: [[0, "QoS 0 — баталгаагүй"], [1, "QoS 1 — PUBACK, дахин илгээх"]], v: 0 },
      { k: "radio", n: "Радио технологи", opts: Object.entries(RAD).map(([k, v]) => [k, v[0]]), v: "zig" },
    ],
    actions: [{ k: "run", n: "Сүлжээг асаах", pri: true, icon: "play" }, { k: "evt", n: "Хөдөлгөөн үүсгэх", icon: "bolt" }, { k: "clr", n: "Тоолуур тэглэх", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Түүвэрлэлтийн үе T, с", y: "Батерейн хугацаа, хоног", logy: true, type: "line", xr: [0, 300], series: Object.values(RAD).map((r, k) => ({ n: r[0].split(" ")[0], c: PALC[k] })) },
    cols: ["T, с", "Алдагдал, %", "QoS", "Радио", "Хүргэлт, %", "Ī, мкА", "Батерей, хоног"],
    view: { pos: [1.6, 6.8, 13.6], target: [1.2, 1.9, -0.6] },
    reset() { run = false; init(); X.step(0); },
    onParam(k) { chartLife(); stt.res = 0; if (k === "loss") X.step(2); if (k === "qos" && qos()) X.step(3); if (k === "radio" || k === "period") X.step(4); X.result(null); },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { on: run, n: run ? "Унтраах" : "Сүлжээг асаах", icon: run ? "pause" : "play" }); if (run) X.step(1); }
      else if (k === "evt") { lastV.pir = 1; const kk = 3; stt.pub++; nodeM[kk].flash = 1; sendTry(kk, 1, 0); }
      else if (k === "clr") init();
      else if (k === "rec") { X.row([X.p.period, X.p.loss, qos(), RAD[X.p.radio][0], +deliveredPct().toFixed(1), +(iavg() * 1000).toFixed(1), +lifeD(X.p.radio, X.p.period).toFixed(1)]); X.step(5); }
    },
    tick(dt) {
      if (run) {
        simT += dt * SPEED;
        NODES.forEach((nd, k) => { if (simT >= next[k]) { next[k] += X.p.period; if (next[k] < simT) next[k] = simT + X.p.period; publish(k); } });
        maybeResult();
      }
      for (let j = timers.length - 1; j >= 0; j--) { timers[j].t -= dt; if (timers[j].t <= 0) { const f = timers[j].fn; timers.splice(j, 1); f(); } }
      let any = false;
      pkts.forEach((q, j) => {
        if (!q.on) { m4.makeScale(0, 0, 0); pim.setMatrixAt(j, m4); return; }
        any = true; q.t += dt / q.dur; const u = Math.min(1, q.t), a = q.a, b = q.b, h = q.ph === 1 ? 1.1 : 0.8;
        let x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * h, z = lerp(a[2], b[2], u);
        if (q.lost && u >= q.lossAt) { if (!q.lf) { q.lf = true; q.fall = 0; q.fx = x; q.fz = z; q.y = y; pim.setColorAt(j, cLost); onLost(q.k, q.val, q.tryN); } q.vy -= 9 * dt; q.y = Math.max(0.05, q.y + q.vy * dt); x = q.fx; z = q.fz; y = q.y; q.fall += dt; if (q.fall > 1.4) q.on = false; }
        else { pim.setColorAt(j, q.ph === 2 ? cDn : q.tryN ? cRe : cOK); if (u >= 1) { q.on = false; if (q.ph === 1) onArrive(q.k, q.val, q.tryN); } }
        const s = q.lf ? Math.max(0.01, 1 - q.fall / 1.4) : 1; m4.makeScale(s, s, s); m4.setPosition(x, y, z); pim.setMatrixAt(j, m4);
      });
      pim.instanceMatrix.needsUpdate = true; if (pim.instanceColor) pim.instanceColor.needsUpdate = true;
      nodeM.forEach((nm) => { nm.flash = Math.max(0, nm.flash - dt * 2.5); nm.led.material.emissiveIntensity = 0.25 + nm.flash * 2.5; });
      ev += dt; bled[0].material.emissiveIntensity = 1.2; bled[1].material.emissiveIntensity = any && Math.sin(ev * 30) > 0 ? 2.4 : 0.2; bled[2].material.emissiveIntensity = run ? 0.8 + 0.6 * Math.sin(ev * 3) : 0.2;
      if (run || any) D.dirty();
    },
    read: () => [["Хэмжилт / хүрсэн", `${stt.pub} / ${stt.deliv}`], ["Хүргэлт", deliveredPct().toFixed(1), "%"], ["Дундаж гүйдэл", (iavg() * 1000).toFixed(1), "мкА"], ["Батерейн хугацаа", (() => { const d = lifeD(X.p.radio, X.p.period); return d < 60 ? d.toFixed(1) + " хоног" : (d / 365).toFixed(1) + " жил"; })()]],
    busy: () => run,
    snap: () => ({ t: +simT.toFixed(1), s: { ...stt } }),
    load(s) { if (!s) return; simT = s.t || 0; if (s.s) Object.assign(stt, s.s); D.dirty(); },
  };
};

/* ======================= mc — Монте-Карло симуляци ======================= */
M.mc = (X, D) => {
  const T = X.T, NS = 16, EX = { pi: "π-г сумаар үнэлэх", walk: "Санамсаргүй алхалт (диффуз)", twin: "Дижитал ихэр: насосны систем" };
  const MT = { a: 2, b: 2, c: 5, t: 1 }, Rex = (1 - (1 - Math.exp(-MT.t / MT.a)) * (1 - Math.exp(-MT.t / MT.b))) * Math.exp(-MT.t / MT.c);
  let N = 0, hit = new Float64Array(NS), run = false, nextCk = 10, ck = [], th = [], acc = 0, done = false, est = NaN;
  const NW = 400; let wx = new Int32Array(NW), wy = new Int32Array(NW), paths = [], hl = new Float64Array(24);
  const dots = canvas(400, 400), dctx = dots.getContext("2d");
  let lastDots = [], lastScen = null;
  const nmax = () => X.p.ex === "walk" ? Math.min(1e4, 10 ** X.p.nmax) : 10 ** X.p.nmax;
  const lg = Math.log10;
  function init() {
    N = 0; hit = new Float64Array(NS); run = false; nextCk = X.p.ex === "walk" ? 1 : 10; ck = []; th = []; acc = 0; done = false; est = NaN; wx = new Int32Array(NW); wy = new Int32Array(NW); paths = Array.from({ length: 24 }, () => [[0, 0]]); hl = new Float64Array(24); lastDots = []; lastScen = null;
    dctx.fillStyle = "#0b1222"; dctx.fillRect(0, 0, 400, 400); if (X.p.ex === "pi") { dctx.fillStyle = "#13233f"; dctx.beginPath(); dctx.arc(200, 200, 198, 0, TAU); dctx.fill(); dctx.strokeStyle = "#60a5fa"; dctx.lineWidth = 2; dctx.stroke(); }
    X.plotClear(); X.result(null);
    const cfg = { pi: ["lg N (түүврийн тоо)", "|π̂ − π| (RMS, 16 гүйлт)", ["RMS алдаа", "σ/√N онол"]], walk: ["lg n (алхам)", "RMS зай, алхам", ["Хэмжсэн (400 алхагч)", "√n онол"]], twin: ["lg N (сценари)", "|R̂ − R| (RMS)", ["RMS алдаа", "√(R(1−R)/N) онол"]] }[X.p.ex];
    X.chartCfg({ x: cfg[0], y: cfg[1], series: [{ n: cfg[2][0] }, { n: cfg[2][1], c: "#e11d48" }] });
    X.act("run", { on: false, n: "Эхлүүлэх", icon: "play" }); syncBoard(); D.dirty();
  }
  function samplePi(k) {
    for (let j = 0; j < k; j++) { for (let s = 0; s < NS; s++) { const x = Math.random() * 2 - 1, y = Math.random() * 2 - 1, inn = x * x + y * y <= 1; if (inn) hit[s]++; if (s === 0) { if (N < 30000) { dctx.fillStyle = inn ? "#4ade80" : "#f87171"; dctx.fillRect(200 + x * 198 - 1, 200 - y * 198 - 1, 2, 2); } lastDots.push([x, y, inn]); if (lastDots.length > 40) lastDots.shift(); } } N++; checkpoint(); }
  }
  function sampleTwin(k) {
    for (let j = 0; j < k; j++) { for (let s = 0; s < NS; s++) { const A = -MT.a * Math.log(1 - Math.random()), B = -MT.b * Math.log(1 - Math.random()), Cc = -MT.c * Math.log(1 - Math.random()), life = Math.min(Math.max(A, B), Cc); if (life > MT.t) hit[s]++; if (s === 0) { const b = Math.min(23, Math.floor(life / 0.25)); hl[b]++; lastScen = { A, B, C: Cc, life }; } } N++; checkpoint(); }
  }
  function stepWalk(k) {
    for (let j = 0; j < k; j++) { for (let w = 0; w < NW; w++) { const r = Math.random() * 4 | 0; if (r === 0) wx[w]++; else if (r === 1) wx[w]--; else if (r === 2) wy[w]++; else wy[w]--; if (w < 24 && paths[w].length < 3000) paths[w].push([wx[w], wy[w]]); } N++; checkpoint(); }
  }
  function errNow() {
    const ex = X.p.ex;
    if (ex === "pi") { let s2 = 0; for (let s = 0; s < NS; s++) s2 += (4 * hit[s] / N - Math.PI) ** 2; return [Math.sqrt(s2 / NS), 4 * Math.sqrt((Math.PI / 4) * (1 - Math.PI / 4) / N)]; }
    if (ex === "twin") { let s2 = 0; for (let s = 0; s < NS; s++) s2 += (hit[s] / N - Rex) ** 2; return [Math.sqrt(s2 / NS), Math.sqrt(Rex * (1 - Rex) / N)]; }
    let s2 = 0; for (let w = 0; w < NW; w++) s2 += wx[w] * wx[w] + wy[w] * wy[w]; return [Math.sqrt(s2 / NW), Math.sqrt(N)];
  }
  function checkpoint() {
    if (N < nextCk) return;
    const [e, t] = errNow(); if (e > 0) { ck.push([lg(N), e]); th.push([lg(N), t]); X.plot(0, +lg(N).toFixed(3), e); X.plot(1, +lg(N).toFixed(3), t); }
    const m = nextCk / 10 ** Math.floor(lg(nextCk) + 1e-9); nextCk = Math.round(m < 1.5 ? nextCk * 2 : m < 3 ? nextCk * 2.5 : nextCk * 2);
  }
  const slope = () => { const f = X.linfit(ck.map(([a, b]) => [a, lg(b)])); return f ? f.a : NaN; };
  function estimate() { const ex = X.p.ex; if (ex === "pi") return 4 * hit[0] / Math.max(1, N); if (ex === "twin") return hit[0] / Math.max(1, N); return errNow()[0]; }
  function finish() {
    done = true; run = false; X.act("run", { on: false, n: "Эхлүүлэх", icon: "play" }); const sl = slope(), [e, t] = errNow(), ex = X.p.ex; est = estimate(); X.step(4);
    if (ex === "pi") X.result(`N = ${sci(N, 0)}: π̂ = <b>${est.toFixed(5)}</b> (алдаа ${Math.abs(est - Math.PI).toFixed(5)}); 16 бие даасан гүйлтийн RMS алдаа ${e.toPrecision(2)} ≈ σ/√N = ${t.toPrecision(2)}. log–log налалт <b>${sl.toFixed(2)}</b> ≈ −½ → алдаа ∝ 1/√N: нарийвчлалыг 10 дахин сайжруулахад 100 дахин олон түүвэр хэрэгтэй.`);
    else if (ex === "walk") X.result(`n = ${sci(N, 0)} алхамын дараа RMS зай <b>${e.toFixed(1)}</b> (√n = ${t.toFixed(1)}); налалт <b>${sl.toFixed(2)}</b> ≈ +½ → R<sub>rms</sub> ∝ √n (диффуз: ⟨r²⟩ = n·a²).`);
    else X.result(`${sci(N, 0)} сценари: системийн 1 жилийн найдвартай ажиллагаа R̂ = <b>${est.toFixed(4)}</b>, аналитик R = (1 − (1 − e<sup>−t/2</sup>)²)·e<sup>−t/5</sup> = <b>${Rex.toFixed(4)}</b>; RMS алдаа ${e.toPrecision(2)}, налалт ${sl.toFixed(2)} ≈ −½. Илүүдэл (зэрэгцээ) насос R-ийг ${(Math.exp(-0.5) * Math.exp(-0.2)).toFixed(3)} → ${Rex.toFixed(3)} болгосон.`);
  }
  /* ---- 3D: самбар (бай), сум, дижитал ихрийн төхөөрөмж ---- */
  const bdG = new T.Group(); X.add(bdG, 4.9, 0, -1.0, -0.42);
  bdG.add(X.rbox(1.2, 0.14, 0.8, 0.05, "#374151", { r: 0.5 }));
  const post = X.cyl(0.06, 0.06, 1.0, "#9ca3af", { m: 0.8 }); post.position.y = 0.12; bdG.add(post);
  const frame = X.rbox(2.75, 2.75, 0.14, 0.06, "#7c2d12", { r: 0.6 }); frame.position.set(0, 1.0, -0.09); bdG.add(frame);
  const bcv = canvas(256, 256), bctx = bcv.getContext("2d"), boardM = planeTex(X, 2.6, 2.6, bcv, { r: 0.8 }); boardM.position.set(0, 2.37, -0.015); bdG.add(boardM);
  X.tag(boardM, "Бай (квадрат ба багтсан тойрог) — дарж 1000 түүвэр нэмэх", () => burst(1000));
  const NDT = 40, dim = new T.InstancedMesh(new T.ConeGeometry(0.035, 0.22, 8), X.mat("#facc15", { m: 0.3, r: 0.4 }), NDT); bdG.add(dim);
  const fly = new T.Group(); fly.add(new T.Mesh(new T.ConeGeometry(0.04, 0.24, 8), X.mat("#facc15", { m: 0.3 }))); const fin = X.box(0.12, 0.08, 0.01, "#ef4444"); fin.position.y = -0.14; fly.add(fin); X.add(fly); fly.visible = false;
  const m4 = new T.Matrix4(), q4 = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), -Math.PI / 2), v3 = new T.Vector3(), s3 = new T.Vector3(1, 1, 1);
  const twinG = new T.Group(); X.add(twinG, 3.0, 0, 0.9);
  const pumps = [["Насос A", -0.55, 0], ["Насос B", 0.55, 0], ["Мотор C", 0, -0.9]].map(([n, x, z]) => { const g = new T.Group(); g.position.set(x, 0, z); twinG.add(g); const b = X.cyl(0.3, 0.32, 0.55, n.startsWith("М") ? "#1d4ed8" : "#0f766e", { m: 0.5, r: 0.35 }); b.rotation.z = Math.PI / 2; b.position.y = 0.32; g.add(b); const l = new T.Mesh(new T.SphereGeometry(0.06, 10, 8), ledMat(X, "#22c55e", 1.2)); l.position.set(0, 0.7, 0); g.add(l); X.tag(g, n + " — найдвартай ажиллагааны загвар (MTBF " + (n.startsWith("М") ? 5 : 2) + " жил)"); return { g, l }; });
  const pipe = X.tube([[-0.55, 0.32, 0], [0, 0.32, -0.5], [0.55, 0.32, 0]], 0.05, "#64748b"); twinG.add(pipe);
  const pipe2 = rod(X, 0.05, "#64748b").setAB([0, 0.32, -0.5], [0, 0.32, -0.9]); twinG.add(pipe2);
  const lblB = X.label("Бай", [4.9, 4.0, -1.0]), lblT = X.label("Дижитал ихэр", [3.0, 1.35, 0.9]);
  let flyT = -1, flyTo = null, boardT = 0, shownScen = null; const cOn = X.col("#22c55e"), cOff = X.col("#ef4444");
  function syncBoard() {
    const ex = X.p.ex, c = bctx; dim.visible = ex === "pi"; twinG.visible = ex === "twin"; lblT.show(ex === "twin");
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 256, 256);
    if (ex === "pi") { c.drawImage(dots, 0, 0, 256, 256); }
    else if (ex === "walk") { c.fillStyle = "#0b1222"; c.fillRect(0, 0, 256, 256); const sc = 120 / Math.max(8, 3 * Math.sqrt(Math.max(1, N))); paths.forEach((pp, k) => { c.strokeStyle = PALC[k % 8]; c.lineWidth = 1.2; c.beginPath(); pp.forEach(([x, y], j) => { const px = 128 + x * sc, py = 128 - y * sc; if (j) c.lineTo(px, py); else c.moveTo(px, py); }); c.stroke(); }); c.strokeStyle = "rgba(255,255,255,.5)"; c.setLineDash([4, 4]); c.beginPath(); c.arc(128, 128, Math.sqrt(Math.max(1, N)) * sc, 0, TAU); c.stroke(); c.setLineDash([]); }
    else { c.fillStyle = "#0b1222"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#e2e8f0"; c.font = "800 18px Manrope, sans-serif"; c.fillText("Насос A ‖ B → Мотор C", 22, 32); const mx = Math.max(...hl, 1); for (let b = 0; b < 24; b++) { const h = hl[b] / mx * 160; c.fillStyle = b * 0.25 < MT.t ? "#f87171" : "#4ade80"; c.fillRect(16 + b * 9.5, 230 - h, 8, h); } c.strokeStyle = "#fde047"; c.lineWidth = 2; c.beginPath(); c.moveTo(16 + 4 * 9.5, 60); c.lineTo(16 + 4 * 9.5, 232); c.stroke(); c.fillStyle = "#fde047"; c.font = "700 14px Manrope, sans-serif"; c.fillText("t = 1 жил", 60, 70); }
    boardM.refresh();
  }
  function burst(k) { if (done) init(); const ex = X.p.ex, kk = ex === "walk" ? Math.min(k, 2000) : k; if (ex === "pi") samplePi(kk); else if (ex === "twin") sampleTwin(kk); else stepWalk(kk); est = estimate(); if (N >= nmax()) finish(); syncBoard(); D.dirty(); X.step(3); }
  /* ---- дэлгэц ---- */
  D.draw = (c, W, H) => {
    const ex = X.p.ex, [e, t] = N ? errNow() : [NaN, NaN];
    chrome(c, W, H, `Монте-Карло симуляци · ${EX[ex]}`, `N = ${N}`);
    pnl(c, 12, 42, 500, 576);
    if (ex === "pi") { c.drawImage(dots, 62, 92, 400, 400); c.strokeStyle = "#475569"; c.strokeRect(62, 92, 400, 400); tx(c, "π̂ = 4·N_тойрог / N", 262, 70, { s: 15, w: 700, c: "#93c5fd", a: "center", m: true }); tx(c, N ? (4 * hit[0] / N).toFixed(5) : "—", 262, 540, { s: 34, w: 800, c: "#fde047", a: "center", m: true }); tx(c, `жинхэнэ π = 3.14159 · тойрог дотор ${hit[0]} / ${N}`, 262, 584, { s: 13, c: "#94a3b8", a: "center" }); }
    else if (ex === "walk") { const sc = 200 / Math.max(8, 3 * Math.sqrt(Math.max(1, N))); clip(c, 22, 52, 480, 480); paths.forEach((pp, k) => { c.strokeStyle = PALC[k % 8]; c.lineWidth = 1.2; c.beginPath(); for (let j = 0; j < pp.length; j += pp.length > 1500 ? 2 : 1) { const px = 262 + pp[j][0] * sc, py = 292 - pp[j][1] * sc; if (j) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); }); c.strokeStyle = "rgba(255,255,255,.6)"; c.setLineDash([5, 5]); c.beginPath(); c.arc(262, 292, Math.sqrt(Math.max(1, N)) * sc, 0, TAU); c.stroke(); c.setLineDash([]); c.restore(); tx(c, "24 алхагчийн зам · тасархай тойрог r = √n", 262, 62, { s: 13, c: "#94a3b8", a: "center" }); tx(c, N ? `R_rms = ${e.toFixed(2)}  ·  √n = ${t.toFixed(2)}` : "—", 262, 560, { s: 20, w: 800, c: "#fde047", a: "center", m: true }); }
    else {
      tx(c, "Систем: (A ‖ B) → C", 30, 72, { s: 16, w: 800, c: "#93c5fd" });
      const bx_ = (x, y, n, ok) => { rr(c, x, y, 110, 54, 8); c.fillStyle = ok == null ? "#1e293b" : ok ? "#14532d" : "#7f1d1d"; c.fill(); c.strokeStyle = "#475569"; c.stroke(); tx(c, n, x + 55, y + 27, { s: 15, w: 800, a: "center" }); };
      const sc_ = lastScen; bx_(60, 100, "Насос A", sc_ ? sc_.A > MT.t : null); bx_(60, 180, "Насос B", sc_ ? sc_.B > MT.t : null); bx_(300, 140, "Мотор C", sc_ ? sc_.C > MT.t : null);
      c.strokeStyle = "#64748b"; c.lineWidth = 2; c.beginPath(); c.moveTo(30, 167); c.lineTo(45, 167); c.lineTo(45, 127); c.lineTo(60, 127); c.moveTo(45, 167); c.lineTo(45, 207); c.lineTo(60, 207); c.moveTo(170, 127); c.lineTo(190, 127); c.lineTo(190, 207); c.lineTo(170, 207); c.moveTo(190, 167); c.lineTo(300, 167); c.moveTo(410, 167); c.lineTo(470, 167); c.stroke();
      tx(c, `MTBF: A, B = ${MT.a} жил, C = ${MT.c} жил · хугацаа t = ${MT.t} жил`, 30, 270, { s: 13, c: "#cbd5e1" });
      const mx = Math.max(...hl, 1), ax = axes(c, 62, 300, 420, 200, [0, 6], [0, mx], { nx: 6, ny: 3, xl: "Системийн насжилт, жил", xf: (v) => v.toFixed(0), yf: (v) => v.toFixed(0) });
      for (let b = 0; b < 24; b++) { c.fillStyle = b * 0.25 < MT.t ? "#f87171" : "#4ade80"; c.fillRect(ax.X(b * 0.25) + 1, ax.Y(hl[b]), ax.X(0.25) - ax.X(0) - 2, ax.Y(0) - ax.Y(hl[b])); }
      tx(c, N ? `R̂ = ${(hit[0] / N).toFixed(4)}  ·  R = ${Rex.toFixed(4)}` : "—", 262, 576, { s: 20, w: 800, c: "#fde047", a: "center", m: true });
    }
    pnl(c, 524, 42, 488, 380, ex === "walk" ? "RMS зай ↔ алхам (log–log)" : "Алдаа ↔ N (log–log)", ck.length > 2 ? `налалт ${slope().toFixed(2)}` : "");
    const xr = [ex === "walk" ? 0 : 1, Math.max(3, X.p.nmax)], ys = ck.concat(th).map((p) => p[1]).filter((v) => v > 0), lo = ys.length ? Math.min(...ys) * 0.5 : 1e-3, hi = ys.length ? Math.max(...ys) * 2 : 1;
    const ax = axes(c, 584, 72, 408, 300, xr, [lo, hi], { logy: true, nx: xr[1] - xr[0], xl: ex === "walk" ? "lg n" : "lg N", xf: (v) => v.toFixed(0) });
    poly(c, th.map(([a, b]) => [a, b]), (v) => ax.X(v), ax.Y, "#fb7185", 2, [6, 4]); poly(c, ck, (v) => ax.X(v), ax.Y, "#60a5fa", 2.6); ck.forEach(([a, b]) => dot(c, ax.X(a), ax.Y(b), 3.4, "#60a5fa"));
    pnl(c, 524, 430, 488, 188, "Үнэлгээ");
    const rows = ex === "pi" ? [["π̂ (1-р гүйлт)", N ? (4 * hit[0] / N).toFixed(5) : "—"], ["RMS алдаа (16 гүйлт)", N ? e.toPrecision(3) : "—"], ["σ/√N онол", N ? t.toPrecision(3) : "—"]] : ex === "walk" ? [["Алхам n", String(N)], ["R_rms", N ? e.toFixed(2) : "—"], ["√n", N ? t.toFixed(2) : "—"]] : [["R̂ (1-р гүйлт)", N ? (hit[0] / N).toFixed(4) : "—"], ["R аналитик", Rex.toFixed(4)], ["RMS алдаа / онол", N ? `${e.toPrecision(2)} / ${t.toPrecision(2)}` : "—"]];
    rows.forEach(([n, v], j) => { tx(c, n, 540, 468 + j * 32, { s: 14, c: "#94a3b8" }); tx(c, v, 996, 468 + j * 32, { s: 17, w: 800, a: "right", m: true }); });
    bar(c, 540, 572, 456, 12, N ? lg(N) / X.p.nmax : 0, "#a855f7"); tx(c, `N → ${sci(nmax(), 0)}`, 996, 600, { s: 12, c: "#94a3b8", a: "right" }); tx(c, run ? "▶ түүвэрлэж байна" : done ? "✓ дууссан" : "⏸", 540, 600, { s: 13, w: 800, c: run ? "#86efac" : "#cbd5e1" });
  };
  return {
    title: "Монте-Карло симуляци: π, санамсаргүй алхалт, дижитал ихэр",
    goal: "Санамсаргүй түүврээр (Монте-Карло) π-г үнэлж, алдаа 1/√N хуулиар буурахыг log–log графикаар батлах; санамсаргүй алхалтын диффузийг (R ∝ √n) ажиглах; насосны системийн дижитал ихрээр найдвартай ажиллагааг аналитик томьёотой харьцуулах.",
    kit: ["Компьютер — псевдо-санамсаргүй тоо үүсгэгч", "Бай (квадрат + багтсан тойрог), сум", "16 бие даасан гүйлт (алдааны RMS)", "Дижитал ихэр: насос A, B (зэрэгцээ), мотор C"],
    theory: "<p><b>π-г үнэлэх:</b> [−1, 1]² квадратад жигд цэг шидэхэд тойрогт орох магадлал p = π/4 ⇒ <b>π̂ = 4·N<sub>тойрог</sub>/N</b>. Биномын тархалтаас стандарт хазайлт σ<sub>π̂</sub> = 4√(p(1−p)/N) ≈ 1.64/√N — алдаа <b>∝ 1/√N</b> (log–log налалт −½).</p><p><b>Санамсаргүй алхалт:</b> 2D торон дээр n алхмын дараа ⟨r²⟩ = n ⇒ R<sub>rms</sub> = √n — диффузийн хууль (Эйнштейн: ⟨x²⟩ = 2Dt).</p><p><b>Дижитал ихэр:</b> эд анги бүрийн насжилт экспоненциал, R<sub>i</sub>(t) = e<sup>−t/MTBF</sup>. Зэрэгцээ: 1 − (1−R<sub>A</sub>)(1−R<sub>B</sub>); цуваа: үржвэр. Монте-Карло нь аналитик шийдгүй нарийн системд ч ажилладаг.</p>",
    steps: ["Жишээгээ сонгоно (π, санамсаргүй алхалт, дижитал ихэр)", "«Эхлүүлэх» — түүвэр хуримтлагдах явцыг ажиглана", "Графикт алдаа ба онолын σ/√N муруйг харьцуулна", "«+10 000» эсвэл бай дээр дарж түүврийг хурдан нэмнэ", "N хязгаарт хүрэхэд log–log налалтаас 1/√N хуулийг батална", "Үр дүнг бүртгэнэ"],
    params: [
      { k: "ex", n: "Жишээ", opts: Object.entries(EX), v: "pi" },
      { k: "speed", n: "Эхний хурд (дараа нь хурдасна)", u: "түүвэр/с", min: 10, max: 5000, step: 10, v: 600 },
      { k: "nmax", n: "N хязгаар", opts: [[3, "10³"], [4, "10⁴"], [5, "10⁵"], [6, "10⁶"]], v: 5 },
    ],
    actions: [{ k: "run", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "burst", n: "+10 000", icon: "plus" }, { k: "clr", n: "Тэглэх", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "lg N (түүврийн тоо)", y: "|π̂ − π| (RMS)", logy: true, type: "both", series: [{ n: "RMS алдаа" }, { n: "σ/√N онол", c: "#e11d48" }] },
    cols: ["Жишээ", "N", "Үнэлгээ", "RMS алдаа", "Онол"],
    view: { pos: [1.4, 6.8, 14.0], target: [0.9, 2.1, -0.4] },
    reset() { init(); X.step(0); },
    onParam(k) { if (k === "ex" || k === "nmax") { init(); X.step(0); } },
    onAction(k) {
      if (k === "run") { if (done) init(); run = !run; X.act("run", { on: run, n: run ? "Зогсоох" : "Эхлүүлэх", icon: run ? "pause" : "play" }); if (run) X.step(1); }
      else if (k === "burst") burst(10000);
      else if (k === "clr") init();
      else if (k === "rec") { const [e, t] = N ? errNow() : [NaN, NaN]; X.row([EX[X.p.ex].split(":")[0], N, N ? +estimate().toPrecision(6) : "—", N ? +e.toPrecision(3) : "—", N ? +t.toPrecision(3) : "—"]); X.step(5); }
    },
    tick(dt) {
      if (run) {
        acc += dt * Math.max(X.p.speed * (X.p.ex === "walk" ? 0.25 : 1), N * (X.p.ex === "walk" ? 0.3 : 0.5)); const k = Math.floor(acc); acc -= k;
        if (k > 0) { const kk = Math.min(k, nmax() - N); if (X.p.ex === "pi") samplePi(kk); else if (X.p.ex === "twin") sampleTwin(kk); else stepWalk(kk); X.step(2); }
        if (N >= nmax()) finish(); D.dirty();
        boardT += dt; if (boardT > 0.15) { boardT = 0; syncBoard(); }
        if (X.p.ex === "pi" && flyT < 0 && lastDots.length) { flyT = 0; flyTo = lastDots[lastDots.length - 1]; }
      }
      if (X.p.ex === "pi") {
        lastDots.forEach((d, j) => { v3.set(d[0] * 1.27, 2.37 + d[1] * 1.27, 0.09); m4.compose(v3, q4, s3); dim.setMatrixAt(j, m4); }); for (let j = lastDots.length; j < NDT; j++) { m4.makeScale(0, 0, 0); dim.setMatrixAt(j, m4); } dim.instanceMatrix.needsUpdate = true;
        if (flyT >= 0 && flyTo) { flyT += dt * 3; const tgt = new T.Vector3(flyTo[0] * 1.27, 2.37 + flyTo[1] * 1.27, 0.1).applyMatrix4(bdG.matrixWorld), st = new T.Vector3(2.2, 2.6, 2.0), u = Math.min(1, flyT); fly.visible = true; fly.position.set(lerp(st.x, tgt.x, u), lerp(st.y, tgt.y, u) + Math.sin(u * Math.PI) * 0.6, lerp(st.z, tgt.z, u)); fly.lookAt(tgt); fly.rotateX(Math.PI / 2); if (u >= 1) { flyT = -1; fly.visible = false; } }
      } else fly.visible = false;
      if (X.p.ex === "twin" && lastScen && lastScen !== shownScen) { shownScen = lastScen; pumps.forEach((p, j) => { const ok = [lastScen.A, lastScen.B, lastScen.C][j] > MT.t; p.l.material.emissive.copy(ok ? cOn : cOff); }); }
    },
    read: () => { const ex = X.p.ex, [e, t] = N ? errNow() : [NaN, NaN]; return ex === "pi" ? [["N", String(N)], ["π̂", N ? (4 * hit[0] / N).toFixed(5) : "—"], ["RMS алдаа", N ? e.toPrecision(3) : "—"], ["σ/√N", N ? t.toPrecision(3) : "—"]] : ex === "walk" ? [["Алхам n", String(N)], ["RMS зай", N ? e.toFixed(2) : "—"], ["√n", N ? t.toFixed(2) : "—"], ["Налалт", ck.length > 2 ? slope().toFixed(2) : "—"]] : [["Сценари N", String(N)], ["R̂", N ? (hit[0] / N).toFixed(4) : "—"], ["R онол", Rex.toFixed(4)], ["RMS алдаа", N ? e.toPrecision(3) : "—"]]; },
    busy: () => run,
    snap: () => ({ N, d: done }),
    load() { D.dirty(); },
  };
};

/* ======================= astar — A*, Дейкстра, шунахай хайлт (газрын зураг) ======================= */
M.astar = (X, D) => {
  const T = X.T, CO = 37, RO = 23, NC = CO * RO, SQ2 = Math.SQRT2, CELL_M = 5;
  const ALG = { am: "A* (Манхэттэн h)", ae: "A* (Евклид h)", dj: "Дейкстра (h = 0)", gr: "Шунахай (зөвхөн h)" };
  const MAPS = { rand: "Санамсаргүй саад", maze: "Төөрдөг байшин", city: "Хотын гудамж" };
  let seed = seed0(), wall = new Uint8Array(NC), S = 0, G = 0, srch = null, run = false, path = [], veh = null, results = {}, optCost = NaN, lastRun = null, hgt = new Float32Array(NC);
  const ix = (x, y) => y * CO + x, cx = (i) => i % CO, cy = (i) => (i / CO) | 0;
  function genMap() {
    for (let tries = 0; tries < 30; tries++) {
      const r = rng(seed + tries * 7919), m = X.p.map, dens = X.p.dens / 100; wall.fill(0);
      if (m === "rand") for (let i = 0; i < NC; i++) wall[i] = r() < dens ? 1 : 0;
      else if (m === "maze") { wall.fill(1); const st = [[1, 1]]; wall[ix(1, 1)] = 0; while (st.length) { const [x, y] = st[st.length - 1], nb = [[2, 0], [-2, 0], [0, 2], [0, -2]].map(([dx, dy]) => [x + dx, y + dy, dx, dy]).filter(([a, b]) => a > 0 && b > 0 && a < CO - 1 && b < RO - 1 && wall[ix(a, b)]); if (!nb.length) { st.pop(); continue; } const [a, b, dx, dy] = nb[Math.floor(r() * nb.length)]; wall[ix(x + dx / 2, y + dy / 2)] = 0; wall[ix(a, b)] = 0; st.push([a, b]); }
        for (let k = 0; k < NC * dens * 0.25; k++) { const x = 1 + Math.floor(r() * (CO - 2)), y = 1 + Math.floor(r() * (RO - 2)); if ((x + y) % 2 === 1) wall[ix(x, y)] = 0; } }
      else { for (let y = 0; y < RO; y++) for (let x = 0; x < CO; x++) wall[ix(x, y)] = x % 4 === 1 || y % 4 === 1 ? 0 : 1; for (let i = 0; i < NC; i++) if (!wall[i] && r() < dens * 0.45) wall[i] = 1; }
      for (let i = 0; i < NC; i++) hgt[i] = m === "city" ? 0.25 + r() * 0.75 : m === "maze" ? 0.2 : 0.22 + r() * 0.12;
      S = nearestFree(1, RO - 2); G = nearestFree(CO - 2, 1);
      if (bfs(S, G)) break;
    }
    srch = null; path = []; veh = null; results = {}; optCost = NaN; lastRun = null; X.bars(null); X.result(null); sync3(); paintBoard(); D.dirty();
  }
  function nearestFree(x0, y0) { let best = ix(x0, y0), bd = Infinity; for (let i = 0; i < NC; i++) if (!wall[i]) { const d = Math.abs(cx(i) - x0) + Math.abs(cy(i) - y0); if (d < bd) { bd = d; best = i; } } wall[best] = 0; return best; }
  function bfs(a, b) { const seen = new Uint8Array(NC), q = [a]; seen[a] = 1; while (q.length) { const c = q.shift(); if (c === b) return true; for (const n of nbrs(c, false)) if (!seen[n[0]]) { seen[n[0]] = 1; q.push(n[0]); } } return false; }
  function nbrs(i, diag) {
    const x = cx(i), y = cy(i), out = [], free = (a, b) => a >= 0 && b >= 0 && a < CO && b < RO && !wall[ix(a, b)];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (free(x + dx, y + dy)) out.push([ix(x + dx, y + dy), 1]);
    if (diag) for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (free(x + dx, y + dy) && free(x + dx, y) && free(x, y + dy)) out.push([ix(x + dx, y + dy), SQ2]);
    return out;
  }
  function hf(alg, i) { const dx = Math.abs(cx(i) - cx(G)), dy = Math.abs(cy(i) - cy(G)); if (alg === "dj") return 0; if (alg === "ae") return Math.hypot(dx, dy); return dx + dy; }
  // хоёртын овоолго (f, h-ээр эрэмбэлэх)
  function heap() { const a = []; const less = (p, q) => p[0] < q[0] - 1e-9 || (Math.abs(p[0] - q[0]) <= 1e-9 && p[1] < q[1]);
    return { a, push(e) { a.push(e); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (less(a[i], a[p])) { [a[i], a[p]] = [a[p], a[i]]; i = p; } else break; } },
      pop() { const top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && less(a[l], a[m])) m = l; if (r < a.length && less(a[r], a[m])) m = r; if (m === i) break; [a[i], a[m]] = [a[m], a[i]]; i = m; } } return top; } }; }
  function newSearch(alg) { const s = { alg, diag: !!X.p.diag, g: new Float64Array(NC).fill(Infinity), par: new Int32Array(NC).fill(-1), closed: new Uint8Array(NC), inOpen: new Uint8Array(NC), open: heap(), exp: 0, done: false, found: false, cur: -1 }; s.g[S] = 0; s.open.push([hf(alg, S), hf(alg, S), S]); s.inOpen[S] = 1; return s; }
  function expand(s) {
    while (s.open.a.length) {
      const [, , c] = s.open.pop(); if (s.closed[c]) continue; s.closed[c] = 1; s.inOpen[c] = 0; s.exp++; s.cur = c;
      if (c === G) { s.done = s.found = true; return; }
      for (const [n, w] of nbrs(c, s.diag)) { if (s.closed[n]) continue; const ng = s.g[c] + w; if (ng < s.g[n] - 1e-12) { s.g[n] = ng; s.par[n] = c; const h = hf(s.alg, n); s.open.push([s.alg === "gr" ? h : ng + h, h, n]); s.inOpen[n] = 1; } }
      return;
    }
    s.done = true;
  }
  const pathOf = (s) => { const p = []; for (let c = G; c !== -1; c = s.par[c]) p.push(c); return p.reverse(); };
  function solveAll(alg) { const s = newSearch(alg); while (!s.done) expand(s); return { exp: s.exp, cost: s.found ? s.g[G] : Infinity, len: s.found ? pathOf(s).length - 1 : 0 }; }
  function onFound() {
    run = false; X.act("run", { on: false, n: "Хайх", icon: "play" }); path = pathOf(srch); veh = { k: 0, t: 0 };
    if (!isFinite(optCost)) optCost = solveAll("dj").cost;
    const c = srch.g[G], dev = (c - optCost) / optCost * 100; lastRun = { alg: srch.alg, exp: srch.exp, cost: c, len: path.length - 1, dev };
    results[srch.alg] = srch.exp; X.bars(Object.keys(ALG).map((k) => [ALG[k].split(" (")[0] + (k === "am" ? "·М" : k === "ae" ? "·Е" : ""), results[k] || 0, { am: "#2563eb", ae: "#0891b2", dj: "#7c3aed", gr: "#f59e0b" }[k]]));
    X.step(2); X.step(3);
    X.result(`${ALG[srch.alg]}: <b>${srch.exp} зангилаа</b> тэлж, ${path.length - 1} нүд (${(c * CELL_M).toFixed(0)} м) замыг оллоо — ${Math.abs(dev) < 1e-6 ? "<b>оновчтой</b> (Дейкстратай ижил зардал)" : `оновчтойгоос <b>${dev.toFixed(1)}%</b> урт`}.${srch.alg === "am" && srch.diag ? " Диагональтай үед Манхэттэн h хэт үнэлдэг (зөвшөөрөгдөхгүй) тул оновчтой байх баталгаагүй." : ""}`);
  }
  function compare() {
    const R_ = {}; Object.keys(ALG).forEach((k) => (R_[k] = solveAll(k))); optCost = R_.dj.cost;
    Object.keys(ALG).forEach((k) => (results[k] = R_[k].exp));
    X.bars(Object.keys(ALG).map((k) => [ALG[k].split(" (")[0] + (k === "am" ? "·М" : k === "ae" ? "·Е" : ""), R_[k].exp, { am: "#2563eb", ae: "#0891b2", dj: "#7c3aed", gr: "#f59e0b" }[k]]));
    const a = R_.am, d = R_.dj, g = R_.gr;
    X.result(`Харьцуулалт (${MAPS[X.p.map]}${X.p.diag ? ", диагональтай" : ""}): A* (Манхэттэн) <b>${a.exp}</b>, A* (Евклид) ${R_.ae.exp}, Дейкстра <b>${d.exp}</b>, шунахай ${g.exp} зангилаа тэлсэн — A* Дейкстрагаас ${(d.exp / Math.max(1, a.exp)).toFixed(1)} дахин бага. Зардал: A*·М ${a.cost.toFixed(1)}, Дейкстра ${d.cost.toFixed(1)} (оновчтой), шунахай ${g.cost.toFixed(1)} (${((g.cost / d.cost - 1) * 100).toFixed(0)}% урт).`);
    X.step(4); D.dirty();
  }
  /* ---- 3D: хотын/газрын зургийн самбар, барилгууд, дрон/машин ---- */
  const BW = 5.6, BD = 3.48, BX = 4.0, BZ = -0.85, cs = BW / CO;
  const wpos = (i, y = 0) => [BX - BW / 2 + (cx(i) + 0.5) * cs, y, BZ - BD / 2 + (cy(i) + 0.5) * cs];
  X.add(X.rbox(BW + 0.3, 0.12, BD + 0.3, 0.05, "#1f2937", { r: 0.5 }), BX, 0, BZ);
  const bcv = canvas(512, 512), bctx = bcv.getContext("2d"), boardM = planeTex(X, BW, BD, bcv, { r: 0.85 }); boardM.rotation.x = -Math.PI / 2; boardM.position.set(BX, 0.125, BZ); X.add(boardM);
  X.tag(boardM, "Газрын зураг — дарж зорилгыг шилжүүлэх", () => { const fr = []; for (let i = 0; i < NC; i++) if (!wall[i] && i !== S && Math.abs(cx(i) - cx(S)) + Math.abs(cy(i) - cy(S)) > 15) fr.push(i); if (!fr.length) return; for (let k = 0; k < 20; k++) { const g = fr[Math.floor(Math.random() * fr.length)]; if (bfs(S, g)) { G = g; break; } } srch = null; path = []; veh = null; results = {}; optCost = NaN; X.bars(null); X.result(null); paintBoard(); sync3(); D.dirty(); });
  const bim = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.6 }), NC); X.add(bim);
  const m4 = new T.Matrix4(), cT = new T.Color();
  for (let i = 0; i < NC; i++) { m4.makeScale(0, 0, 0); bim.setMatrixAt(i, m4); bim.setColorAt(i, cT.set(0xffffff)); }
  const flag = (c) => { const g = new T.Group(); const p_ = X.cyl(0.015, 0.015, 0.5, "#e5e7eb"); g.add(p_); const f = X.box(0.18, 0.12, 0.01, c); f.position.set(0.09, 0.38, 0); g.add(f); X.add(g); return g; };
  const fS = flag("#22c55e"), fG = flag("#ef4444");
  const drone = new T.Group(); X.add(drone);
  drone.add(X.rbox(0.22, 0.07, 0.22, 0.03, "#111827", { r: 0.4 }).translateY(-0.035));
  const rotors = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => { const arm = rod(X, 0.012, "#374151").setAB([0, 0, 0], [a * 0.17, 0, b * 0.17]); drone.add(arm); const r_ = X.cyl(0.08, 0.08, 0.008, X.mat("#93c5fd", { op: 0.55 })); r_.position.set(a * 0.17, 0.03, b * 0.17); drone.add(r_); return r_; });
  const dled = new T.Mesh(new T.SphereGeometry(0.02, 8, 6), ledMat(X, "#22d3ee", 2)); dled.position.set(0.11, 0, 0); drone.add(dled);
  const car = new T.Group(); X.add(car);
  car.add(X.rbox(0.26, 0.07, 0.14, 0.03, "#dc2626", { r: 0.35 }).translateY(0.02)); const cab = X.rbox(0.13, 0.06, 0.12, 0.03, "#1e293b", { r: 0.2 }); cab.position.set(-0.02, 0.085, 0); car.add(cab);
  [[0.08, 0.07], [0.08, -0.07], [-0.08, 0.07], [-0.08, -0.07]].forEach(([x, z]) => { const w = X.cyl(0.03, 0.03, 0.03, "#111827"); w.rotation.x = Math.PI / 2; w.position.set(x, 0.03, z); car.add(w); });
  X.tag(drone, "Дрон — олсон замаар нисэнэ"); X.tag(car, "Өөрөө жолоодох машин — гудамжаар явна");
  X.label("Газрын зураг", [BX, 1.5, BZ - BD / 2]);
  function sync3() {
    const m = X.p.map;
    for (let i = 0; i < NC; i++) { if (wall[i]) { const h = hgt[i], p = wpos(i, 0.12); m4.makeScale(cs * 0.94, h, cs * 0.94); m4.setPosition(p[0], 0.12 + h / 2, p[2]); bim.setColorAt(i, cT.copy(X.col(m === "maze" ? "#15803d" : m === "city" ? ["#64748b", "#94a3b8", "#475569", "#7dd3fc"][i % 4] : "#57534e"))); } else m4.makeScale(0, 0, 0); bim.setMatrixAt(i, m4); }
    bim.instanceMatrix.needsUpdate = true; bim.instanceColor.needsUpdate = true;
    const ps = wpos(S, 0.12), pg = wpos(G, 0.12); fS.position.set(...ps); fG.position.set(...pg);
    const city = m === "city"; car.visible = city; drone.visible = !city; placeVeh(S, S, 0);
  }
  function placeVeh(a, b, u) { const pa = wpos(a), pb = wpos(b), x = lerp(pa[0], pb[0], u), z = lerp(pa[2], pb[2], u); if (car.visible) { car.position.set(x, 0.125, z); if (a !== b) car.rotation.y = Math.atan2(-(pb[2] - pa[2]), pb[0] - pa[0]); } else { drone.position.set(x, 1.15 + Math.sin(performance.now() / 300) * 0.03, z); if (a !== b) drone.rotation.y = Math.atan2(-(pb[2] - pa[2]), pb[0] - pa[0]); } }
  function paintBoard() {
    const c = bctx, w = 512 / CO, h = 512 / RO; c.fillStyle = X.p.map === "city" ? "#334155" : "#e7e5e4"; c.fillRect(0, 0, 512, 512);
    if (X.p.map === "city") { c.fillStyle = "#475569"; for (let i = 0; i < NC; i++) if (!wall[i]) c.fillRect(cx(i) * w, cy(i) * h, w, h); c.strokeStyle = "rgba(250,204,21,.6)"; c.setLineDash([4, 4]); c.lineWidth = 1.5; for (let y = 1; y < RO; y += 4) { c.beginPath(); c.moveTo(0, (y + 0.5) * h); c.lineTo(512, (y + 0.5) * h); c.stroke(); } for (let x = 1; x < CO; x += 4) { c.beginPath(); c.moveTo((x + 0.5) * w, 0); c.lineTo((x + 0.5) * w, 512); c.stroke(); } c.setLineDash([]); }
    if (srch) for (let i = 0; i < NC; i++) { if (srch.closed[i]) { c.fillStyle = "rgba(37,99,235,.55)"; c.fillRect(cx(i) * w, cy(i) * h, w, h); } else if (srch.inOpen[i]) { c.fillStyle = "rgba(34,211,238,.75)"; c.fillRect(cx(i) * w, cy(i) * h, w, h); } }
    if (path.length) { c.strokeStyle = "#facc15"; c.lineWidth = 5; c.lineJoin = "round"; c.beginPath(); path.forEach((p, k) => { const x = (cx(p) + 0.5) * w, y = (cy(p) + 0.5) * h; if (k) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); }
    boardM.refresh();
  }
  let boardT = 0;
  /* ---- дэлгэц ---- */
  D.draw = (c, W, H) => {
    const s = srch;
    chrome(c, W, H, `Замын төлөвлөлт · ${ALG[s ? s.alg : X.p.algo]} · ${MAPS[X.p.map]}${X.p.diag ? " · 8 чиглэл" : " · 4 чиглэл"}`, s ? `тэлсэн ${s.exp}` : "");
    const cw = 23, x0 = 14, y0 = 44;
    c.fillStyle = "#0b1222"; c.fillRect(x0, y0, CO * cw, RO * cw);
    let gmax = 1; if (s) for (let i = 0; i < NC; i++) if (s.closed[i] && isFinite(s.g[i])) gmax = Math.max(gmax, s.g[i]);
    for (let i = 0; i < NC; i++) { const x = x0 + cx(i) * cw, y = y0 + cy(i) * cw; let col = null;
      if (wall[i]) col = X.p.map === "maze" ? "#166534" : "#475569"; else if (s && s.closed[i]) col = mixc("#1e3a8a", "#7c3aed", s.g[i] / gmax); else if (s && s.inOpen[i]) col = "#0e7490";
      if (col) { c.fillStyle = col; c.fillRect(x + 0.5, y + 0.5, cw - 1, cw - 1); } }
    c.strokeStyle = "rgba(148,163,184,.08)"; c.lineWidth = 1; for (let x = 0; x <= CO; x++) { c.beginPath(); c.moveTo(x0 + x * cw, y0); c.lineTo(x0 + x * cw, y0 + RO * cw); c.stroke(); } for (let y = 0; y <= RO; y++) { c.beginPath(); c.moveTo(x0, y0 + y * cw); c.lineTo(x0 + CO * cw, y0 + y * cw); c.stroke(); }
    if (path.length) { c.strokeStyle = "#facc15"; c.lineWidth = 5; c.lineJoin = "round"; c.beginPath(); path.forEach((p, k) => { const x = x0 + (cx(p) + 0.5) * cw, y = y0 + (cy(p) + 0.5) * cw; if (k) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); }
    if (s && !s.done && s.cur >= 0) { c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.strokeRect(x0 + cx(s.cur) * cw + 2, y0 + cy(s.cur) * cw + 2, cw - 4, cw - 4); }
    [[S, "#22c55e", "S"], [G, "#ef4444", "G"]].forEach(([i, col, t]) => { dot(c, x0 + (cx(i) + 0.5) * cw, y0 + (cy(i) + 0.5) * cw, 10, col, "#fff"); tx(c, t, x0 + (cx(i) + 0.5) * cw, y0 + (cy(i) + 0.5) * cw + 1, { s: 13, w: 800, a: "center", c: "#fff" }); });
    const sx = x0 + CO * cw + 12, sw = W - sx - 10; pnl(c, sx, 44, sw, 574, "Үзүүлэлт");
    const L4 = [["Тэлсэн", s ? s.exp : "—"], ["Нээлттэй", s ? s.open.a.length : "—"], ["g(G)", s && s.found ? s.g[G].toFixed(1) : "—"], ["Зам, нүд", path.length ? path.length - 1 : "—"], ["Зам, м", path.length ? (s.g[G] * CELL_M).toFixed(0) : "—"], ["Оновчтой", lastRun ? (Math.abs(lastRun.dev) < 1e-6 ? "тийм" : `+${lastRun.dev.toFixed(0)}%`) : "—"]];
    L4.forEach(([n, v], k) => { tx(c, n, sx + 10, 84 + k * 48, { s: 12, c: "#94a3b8" }); tx(c, String(v), sx + 10, 104 + k * 48, { s: 18, w: 800, m: true }); });
    const lg = [["#0e7490", "нээлттэй"], ["#4338ca", "хаалттай"], ["#facc15", "зам"], [X.p.map === "maze" ? "#166534" : "#475569", "саад"]];
    lg.forEach(([col, n], k) => { c.fillStyle = col; c.fillRect(sx + 10, 384 + k * 24, 12, 12); tx(c, n, sx + 28, 390 + k * 24, { s: 12, c: "#cbd5e1" }); });
    tx(c, "f = g + h", sx + 10, 500, { s: 14, w: 800, c: "#fde68a", m: true }); tx(c, X.p.algo === "dj" ? "h = 0" : X.p.algo === "ae" ? "h = √(Δx²+Δy²)" : "h = |Δx|+|Δy|", sx + 10, 524, { s: 11, c: "#cbd5e1", m: true });
    tx(c, `1 нүд = ${CELL_M} м`, sx + 10, 556, { s: 11, c: "#64748b" }); tx(c, run ? "▶ хайж байна" : veh ? "🚁 хөдөлж байна" : "", sx + 10, 590, { s: 12, w: 800, c: "#86efac" });
  };
  return {
    title: "Замын төлөвлөлт: A*, Дейкстра, шунахай хайлт (дрон, өөрөө жолоодох машин)",
    goal: "Саадтай торон газрын зураг дээр A* (Манхэттэн/Евклид эвристик), Дейкстра, шунахай хайлтын алгоритмуудаар эхлэлээс зорилго хүртэлх замыг олж, тэлсэн зангилааны тоо, замын урт, оновчтой эсэхийг харьцуулах; олсон замаар дрон/машиныг хөдөлгөх.",
    kit: ["Газрын зургийн самбар (37×23 нүд, 1 нүд = 5 м)", "Дрон (саадтай газар) / өөрөө жолоодох машин (хот)", "Компьютер — хайлтын дүрслэл", "Алгоритм: A*, Дейкстра, шунахай; хоёртын овоолго (priority queue)"],
    theory: "<p>Граф дээрх хайлт: зангилаа бүрт <b>g(n)</b> — эхлэлээс ирсэн бодит зардал, <b>h(n)</b> — зорилго хүртэлх үнэлгээ (эвристик). Нээлттэй жагсаалтаас хамгийн бага <b>f(n) = g(n) + h(n)</b>-тэйг тэлнэ.</p><p><b>Дейкстра</b> (h = 0) — бүх чиглэлд жигд тэлж, оновчтой замыг баталгаатай олно. <b>A*</b> — h нь зөвшөөрөгдөх (h ≤ жинхэнэ зардал) бол мөн оновчтой, гэхдээ зорилго руу чиглэж цөөн зангилаа тэлнэ. 4 чиглэлд Манхэттэн h = |Δx| + |Δy| яг тохирно; 8 чиглэлд (диагональ √2) Манхэттэн хэт үнэлдэг. <b>Шунахай</b> хайлт зөвхөн h-ээр явж хурдан боловч оновчтой бус зам өгч болно.</p>",
    steps: ["Газрын зургийн төрөл, саадын нягт, алгоритмаа сонгоно", "«Хайх» — нээлттэй (цэнхэр) ба хаалттай (хөх) зангилаа тэлэхийг ажиглана", "Зам олдоход дрон/машин замаар хөдөлнө, урт ба зардлыг уншина", "Бусад алгоритмыг туршиж тэлсэн зангилааг харьцуулна", "«Бүгдийг харьцуулах» — 4 алгоритмын үр дүнг баганан графикаар харна", "Диагональ хөдөлгөөнийг асааж оновчтой эсэхийг шалгаж бүртгэнэ"],
    params: [
      { k: "map", n: "Газрын зураг", opts: Object.entries(MAPS), v: "rand" },
      { k: "algo", n: "Алгоритм", opts: Object.entries(ALG), v: "am" },
      { k: "diag", n: "Диагональ хөдөлгөөн (8 чиглэл)", bool: true, v: false },
      { k: "dens", n: "Саадын нягт", u: "%", min: 0, max: 40, step: 1, v: 26 },
    ],
    actions: [{ k: "run", n: "Хайх", pri: true, icon: "play" }, { k: "step", n: "Алхам", icon: "plus" }, { k: "cmp", n: "Бүгдийг харьцуулах", icon: "zap" }, { k: "new", n: "Шинэ газрын зураг", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Алгоритм", y: "Тэлсэн зангилааны тоо" },
    cols: ["Газрын зураг", "Алгоритм", "Диагональ", "Тэлсэн", "Зардал g(G)", "Оновчтой"],
    view: { pos: [1.4, 7.2, 13.8], target: [1.0, 1.6, -0.6] },
    reset() { seed = seed0(); genMap(); X.step(0); },
    onParam(k) { if (k === "map" || k === "dens") { genMap(); } else { srch = null; path = []; veh = null; run = false; X.act("run", { on: false, n: "Хайх", icon: "play" }); optCost = NaN; if (k === "diag") results = {}; paintBoard(); X.result(null); } if (k === "diag" && X.p.diag) X.step(5); X.step(0); },
    onAction(k) {
      if (k === "run") { if (!srch || srch.done) { srch = newSearch(X.p.algo); path = []; veh = null; } run = !run; X.act("run", { on: run, n: run ? "Зогсоох" : "Хайх", icon: run ? "pause" : "play" }); X.step(1); }
      else if (k === "step") { if (!srch || srch.done) { srch = newSearch(X.p.algo); path = []; veh = null; } expand(srch); if (srch.done && srch.found) onFound(); paintBoard(); X.step(1); }
      else if (k === "cmp") compare();
      else if (k === "new") { seed = seed0(); genMap(); }
      else if (k === "rec") { const r = lastRun; X.row([MAPS[X.p.map], ALG[r ? r.alg : X.p.algo], X.p.diag ? "тийм" : "үгүй", r ? r.exp : "—", r ? +r.cost.toFixed(2) : "—", r ? (Math.abs(r.dev) < 1e-6 ? "тийм" : `+${r.dev.toFixed(1)}%`) : "—"]); X.step(5); }
    },
    tick(dt) {
      if (run && srch && !srch.done) { for (let k = 0; k < 5 && !srch.done; k++) expand(srch); if (srch.done) { if (srch.found) onFound(); else { run = false; X.act("run", { on: false, n: "Хайх", icon: "play" }); X.result("Зам олдсонгүй — зорилго саадаар хүрээлэгдсэн байна."); } } D.dirty(); boardT += dt; if (boardT > 0.12) { boardT = 0; paintBoard(); } }
      if (veh && path.length > 1) { veh.t += dt * 5; while (veh.t >= 1 && veh.k < path.length - 1) { veh.t -= 1; veh.k++; } if (veh.k >= path.length - 1) { placeVeh(path[path.length - 1], path[path.length - 1], 0); veh = null; D.dirty(); } else placeVeh(path[veh.k], path[veh.k + 1], veh.t); }
      rotors.forEach((r_, k) => (r_.rotation.y += dt * (20 + k)));
      if (drone.visible && !veh) drone.position.y = 1.15 + Math.sin(performance.now() / 300) * 0.03;
    },
    read: () => [["Тэлсэн зангилаа", srch ? String(srch.exp) : "—"], ["Нээлттэй жагсаалт", srch ? String(srch.open.a.length) : "—"], ["Замын урт", path.length ? `${path.length - 1} нүд (${(srch.g[G] * CELL_M).toFixed(0)} м)` : "—"], ["Зардал g(G)", srch && srch.found ? srch.g[G].toFixed(2) : "—"]],
    busy: () => run || !!veh,
    snap: () => ({ s: seed, g: G }),
    load(o) { if (!o) return; if (o.s !== seed) { seed = o.s; genMap(); } if (o.g != null && o.g !== G && !wall[o.g]) { G = o.g; sync3(); paintBoard(); } D.dirty(); },
  };
};

/* ======================= arm — роботын гар, урвуу кинематик ======================= */
M.arm = (X, D) => {
  const T = X.T, BX = 3.9, BZ = 0.25, H0 = 0.95, LG = 0.52, CUBE = 0.34, PAD = 0.03;
  let trailN = 0, th = [0, 1.2, -1.9], A = null, B = null, seq = null, tSeq = 0, cycle = 0, held = false, trail = [], lastIK = null, plotT = 0, homeTh = null;
  const deg = (r) => r * 180 / Math.PI;
  const L1 = () => X.p.L1 / 10, L2 = () => X.p.L2 / 10; // см → дм
  /* ---- 3D ---- */
  const base = X.add(X.cyl(0.62, 0.72, 0.3, "#1f2937", { m: 0.4, r: 0.35 }), BX, 0, BZ);
  const yawG = new T.Group(); X.add(yawG, BX, 0.3, BZ);
  yawG.add(X.cyl(0.5, 0.52, 0.28, "#f59e0b", { m: 0.3, r: 0.4 }));
  const shG = new T.Group(); shG.position.y = H0 - 0.3; yawG.add(shG);
  const tower_ = X.box(0.34, H0 - 0.3 - 0.02, 0.5, "#f59e0b", { m: 0.3, r: 0.4 }); tower_.position.y = 0.0; yawG.add(tower_);
  const jM = (r, w) => { const j = X.cyl(r, r, w, "#374151", { m: 0.6, r: 0.3 }); j.geometry.translate(0, -w / 2, 0); j.rotation.x = Math.PI / 2; return j; };
  shG.add(jM(0.2, 0.56));
  const linkGeo = () => { const g = new T.BoxGeometry(1, 0.2, 0.22); g.translate(0.5, 0, 0); return g; };
  const link1 = new T.Mesh(linkGeo(), X.mat("#fbbf24", { m: 0.25, r: 0.35 })); shG.add(link1);
  const elG = new T.Group(); shG.add(elG); elG.add(jM(0.16, 0.44));
  const link2 = new T.Mesh(new T.BoxGeometry(1, 0.16, 0.18).translate(0.5, 0, 0), X.mat("#fbbf24", { m: 0.25, r: 0.35 })); elG.add(link2);
  const wrG = new T.Group(); elG.add(wrG); wrG.add(jM(0.12, 0.3));
  const grip = new T.Group(); wrG.add(grip);
  const palm = X.box(0.12, 0.22, 0.12, "#374151", { m: 0.5 }); palm.position.y = -0.24; grip.add(palm);
  const bar_ = X.box(0.5, 0.06, 0.14, "#4b5563", { m: 0.5 }); bar_.position.y = -0.3; grip.add(bar_);
  const fingers = [-1, 1].map((sg) => { const f = X.box(0.05, 0.24, 0.12, "#9ca3af", { m: 0.7, r: 0.3 }); f.position.set(sg * 0.22, -0.54, 0); grip.add(f); return f; });
  const gripTip = new T.Object3D(); gripTip.position.y = -LG; grip.add(gripTip);
  X.tag(link1, "Роботын гар — дарж барьж зөөх даалгавар эхлүүлэх", () => startTask()); X.tag(link2, "Роботын гар (2-р холбоос)", () => startTask());
  const cube = X.add(X.rbox(CUBE, CUBE, CUBE, 0.04, "#2563eb", { r: 0.35 }), 0, 0, 0); X.tag(cube, "Зөөх объект (3.4 см куб)");
  const padA = X.add(X.cyl(0.32, 0.32, PAD, "#16a34a", { r: 0.5 }), 0, 0, 0), padB = X.add(X.cyl(0.32, 0.32, PAD, "#dc2626", { r: 0.5 }), 0, 0, 0);
  const ring = X.add(new T.Mesh(new T.RingGeometry(0.3, 0.36, 40), X.mat("#ffffff", { op: 0.6, side: 2 })), 0, PAD + 0.002, 0); ring.rotation.x = -Math.PI / 2;
  X.tag(padB, "Зорилтот байрлал B"); X.tag(padA, "Эхлэх байрлал A");
  const wsG = X.add(new T.Mesh(new T.RingGeometry(1, 1.02, 96), X.mat("#38bdf8", { op: 0.45, side: 2 })), BX, 0.02, BZ); wsG.rotation.x = -Math.PI / 2;
  const tg = new T.BufferGeometry(), tp = new Float32Array(160 * 3); tg.setAttribute("position", new T.BufferAttribute(tp, 3));
  const trailL = new T.Line(tg, new T.LineBasicMaterial({ color: X.col("#f43f5e"), toneMapped: false })); X.add(trailL);
  const lblA = X.label("A", [0, 0.6, 0]), lblB = X.label("B", [0, 0.6, 0]); X.label("Роботын гар", [BX, 3.4, BZ]);
  const tipW = new T.Vector3();
  function rebuild() { link1.scale.x = L1(); elG.position.x = L1(); link2.scale.x = L2(); wrG.position.x = L2(); const R = L1() + L2(); wsG.scale.set(R, R, 1); }
  function pose(t3, gOpen) {
    yawG.rotation.y = t3[0]; shG.rotation.z = t3[1]; elG.rotation.z = t3[2]; wrG.rotation.z = -(t3[1] + t3[2]);
    const o = 0.08 + 0.16 * gOpen; fingers[0].position.x = -o; fingers[1].position.x = o;
  }
  // FK (гарын хавтгай дахь r, y) ба IK
  const fk = (t3) => { const a = t3[1], b = t3[1] + t3[2], r = L1() * Math.cos(a) + L2() * Math.cos(b), y = H0 + L1() * Math.sin(a) + L2() * Math.sin(b) - LG; return { r, y, ex: L1() * Math.cos(a), ey: H0 + L1() * Math.sin(a) }; };
  function ik(x, y, z) {
    const dx = x - BX, dz = z - BZ, dof3 = +X.p.dof === 3, yaw = dof3 ? Math.atan2(-dz, dx) : 0, r = dof3 ? Math.hypot(dx, dz) : dx, h = y + LG - H0;
    const Dv = (r * r + h * h - L1() ** 2 - L2() ** 2) / (2 * L1() * L2());
    if (Math.abs(Dv) > 1) return { ok: false, r, h, D: Dv };
    let up = X.p.elbow === "up"; const sol = (u) => { const t2 = (u ? -1 : 1) * Math.acos(Dv), t1 = Math.atan2(h, r) - Math.atan2(L2() * Math.sin(t2), L1() + L2() * Math.cos(t2)); return [yaw, t1, t2]; };
    let s = sol(up), f = fk(s), note = "";
    if (f.ey < 0.12) { s = sol(!up); f = fk(s); note = "тохой тавцанд хүрэх тул эсрэг шийдийг сонгов"; }
    const err = Math.hypot(f.r - r, f.y - y) * 100; // мм (1 дм = 100 мм)
    return { ok: true, th: s, r, h, D: Dv, err, note };
  }
  function samplePos(avoid) {
    const R = L1() + L2(), dof3 = +X.p.dof === 3;
    for (let k = 0; k < 200; k++) {
      const r = 1.35 + Math.random() * (R * 0.82 - 1.35);
      let x, z; if (dof3) { const a = (Math.random() * 2 - 1) * 2.2; x = BX + r * Math.cos(a); z = BZ - r * Math.sin(a); } else { x = BX + (Math.random() < 0.5 ? -1 : 1) * r; z = BZ; }
      if (z < -2.8 || z > 2.9 || x > 7.6 || x < 0.4) continue;
      if (avoid && Math.hypot(x - avoid[0], z - avoid[2]) < 1.2) continue;
      if (dof3 && avoid && Math.abs(Math.atan2(-(z - BZ), x - BX) - Math.atan2(-(avoid[2] - BZ), avoid[0] - BX)) < 0.7) continue;
      if (ik(x, CUBE + PAD + 0.9, z).ok && ik(x, PAD + CUBE / 2, z).ok) return [x, PAD, z];
    }
    return dof3 ? [BX + 1.8, PAD, BZ + 1.0] : [BX + 1.8, PAD, BZ];
  }
  function placeAB(keepCube) {
    A = samplePos(null); B = samplePos(A);
    padA.position.set(A[0], 0, A[2]); padB.position.set(B[0], 0, B[2]); ring.position.set(B[0], PAD + 0.003, B[2]);
    if (!keepCube) { if (held) { X.g.attach(cube); held = false; } cube.rotation.set(0, 0, 0); cube.position.set(A[0], PAD, A[2]); }
    lblA.pos.splice(0, 3, A[0], 0.55, A[2]); lblB.pos.splice(0, 3, B[0], 0.55, B[2]); D.dirty();
  }
  function plan() {
    const top = PAD + CUBE, up = top + 0.85, grabY = PAD + CUBE * 0.5;
    const wps = [["above", A, up], ["down", A, grabY], ["close"], ["lift", A, up], ["move", B, up], ["down2", B, grabY + 0.005], ["open"], ["lift2", B, up], ["home"]];
    const out = []; let cur = th.slice();
    for (const w of wps) {
      if (w[0] === "close" || w[0] === "open") { out.push({ k: w[0], from: cur.slice(), to: cur.slice(), d: 0.45 }); continue; }
      const tgt = w[0] === "home" ? homeTh : (() => { const s = ik(w[1][0], w[2], w[1][2]); if (!s.ok) return null; lastIK = s; return s.th; })();
      if (!tgt) return null;
      let to = tgt.slice(); to[0] = cur[0] + (((to[0] - cur[0]) % TAU) + 3 * Math.PI) % TAU - Math.PI;
      const dmax = Math.max(...to.map((v, i) => Math.abs(v - cur[i])));
      out.push({ k: w[0], from: cur.slice(), to, d: Math.max(0.55, dmax / 1.1) }); cur = to;
    }
    return out;
  }
  function startTask() {
    if (seq) return; if (held) { X.g.attach(cube); held = false; cube.position.set(A[0], PAD, A[2]); cube.rotation.set(0, 0, 0); }
    if (Math.hypot(cube.position.x - A[0], cube.position.z - A[2]) > 0.05) { cube.position.set(A[0], PAD, A[2]); cube.rotation.set(0, 0, 0); }
    const p = plan(); if (!p) { X.note("Зорилт ажлын мужаас гадуур — L₁, L₂-ийг нэмэх эсвэл «Шинэ байрлал»", true); X.result(`Хүрэх боломжгүй: r² + h² > (L₁ + L₂)² — cos θ₂ = D, |D| > 1.`); return; }
    seq = { list: p, i: 0, t: 0, T0: 0 }; tSeq = 0; trail = []; X.plotClear(); X.result(null); X.step(2);
  }
  function finishTask() {
    seq = null; cycle++; const s = ik(B[0], PAD + CUBE * 0.5, B[2]), e = s.err + Math.abs(X.noise(0.04));
    const dof3 = +X.p.dof === 3, rB = Math.hypot(B[0] - BX, B[2] - BZ), phiB = deg(Math.atan2(-(B[2] - BZ), B[0] - BX));
    lastDone = { t: tSeq, e, s };
    X.result(`Объектыг A → B зөөлөө (${tSeq.toFixed(1)} с). B цэгт: r = ${(rB * 10).toFixed(1)} см${dof3 ? `, θ₀ = ${phiB.toFixed(1)}°` : ""}, h = ${(s.h * 10).toFixed(1)} см → cos θ₂ = ${s.D.toFixed(3)}, <b>θ₂ = ${deg(s.th[2]).toFixed(1)}°</b>, <b>θ₁ = ${deg(s.th[1]).toFixed(1)}°</b>; урвуу кинематикийн байрлалын алдаа <b>${e.toFixed(2)} мм</b> (серво нарийвчлал).${s.note ? " " + s.note + "." : ""}`);
    X.step(4); X.sync();
  }
  let lastDone = null;
  /* ---- дэлгэц ---- */
  D.draw = (c, W, H) => {
    const dof3 = +X.p.dof === 3, f = fk(th);
    chrome(c, W, H, `Роботын гар · ${X.p.dof} чөлөөний зэрэг · L₁ = ${X.p.L1} см, L₂ = ${X.p.L2} см · тохой ${X.p.elbow === "up" ? "дээш" : "доош"}`, seq ? seq.list[seq.i]?.k || "" : `мөчлөг ${cycle}`);
    pnl(c, 12, 42, 600, 576, "Хажуу харагдац (гарын хавтгай)");
    const sc = 120, ox = dof3 ? 140 : 310, oy = 520, P = (r, y) => [ox + r * sc, oy - y * sc];
    c.strokeStyle = "#475569"; c.lineWidth = 2; c.beginPath(); c.moveTo(24, oy); c.lineTo(600, oy); c.stroke();
    for (let g = -3; g <= 4; g++) { const [x] = P(g, 0); if (x > 24 && x < 600) { c.strokeStyle = "rgba(148,163,184,.12)"; c.beginPath(); c.moveTo(x, 70); c.lineTo(x, oy); c.stroke(); tx(c, g * 10, x, oy + 14, { s: 11, c: "#64748b", a: "center" }); } }
    tx(c, "r, см", 590, oy + 30, { s: 11, c: "#94a3b8", a: "right" });
    const [sx, sy] = P(0, H0); c.setLineDash([6, 5]); c.strokeStyle = "rgba(56,189,248,.5)"; c.lineWidth = 1.4; c.beginPath(); c.arc(sx, sy, (L1() + L2()) * sc, 0, TAU); c.stroke(); c.beginPath(); c.arc(sx, sy, Math.abs(L1() - L2()) * sc, 0, TAU); c.stroke(); c.setLineDash([]);
    [[A, "A", "#22c55e"], [B, "B", "#ef4444"]].forEach(([p, n, col]) => { if (!p) return; const r = dof3 ? Math.hypot(p[0] - BX, p[2] - BZ) : p[0] - BX, [x, y] = P(r, PAD + CUBE / 2); c.strokeStyle = col; c.lineWidth = 2; c.strokeRect(x - CUBE * sc / 2, y - CUBE * sc / 2, CUBE * sc, CUBE * sc); tx(c, n, x, y - CUBE * sc / 2 - 12, { s: 15, w: 800, c: col, a: "center" }); });
    c.fillStyle = "#334155"; c.fillRect(ox - 40, oy - 0.3 * sc, 80, 0.3 * sc); c.fillStyle = "#b45309"; c.fillRect(ox - 20, oy - H0 * sc, 40, (H0 - 0.3) * sc);
    const [ex, ey] = P(f.ex, f.ey), [wx, wy] = P(f.r, f.y + LG), [gx, gy] = P(f.r, f.y);
    if (trail.length > 1) { c.strokeStyle = "rgba(244,63,94,.7)"; c.lineWidth = 2; c.beginPath(); trail.forEach(([r, y], k) => { const [x, yy] = P(r, y); if (k) c.lineTo(x, yy); else c.moveTo(x, yy); }); c.stroke(); }
    c.lineCap = "round"; c.strokeStyle = "#fbbf24"; c.lineWidth = 16; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke(); c.lineWidth = 12; c.beginPath(); c.moveTo(ex, ey); c.lineTo(wx, wy); c.stroke();
    c.strokeStyle = "#9ca3af"; c.lineWidth = 6; c.beginPath(); c.moveTo(wx, wy); c.lineTo(gx, gy); c.stroke(); c.lineCap = "butt";
    [[sx, sy], [ex, ey], [wx, wy]].forEach(([x, y]) => dot(c, x, y, 8, "#1f2937", "#e2e8f0"));
    c.strokeStyle = "#fde68a"; c.lineWidth = 1.6; c.beginPath(); c.arc(sx, sy, 40, -th[1], 0, th[1] < 0); c.stroke(); tx(c, `θ₁ ${deg(th[1]).toFixed(1)}°`, sx + 46, sy - 18, { s: 13, w: 700, c: "#fde68a" });
    c.beginPath(); c.arc(ex, ey, 30, -th[1], -th[1] - th[2], th[2] > 0); c.stroke(); tx(c, `θ₂ ${deg(th[2]).toFixed(1)}°`, ex + 34, ey + 4, { s: 13, w: 700, c: "#fde68a" });
    tx(c, `Үзүүр: r = ${(f.r * 10).toFixed(1)} см, h = ${(f.y * 10).toFixed(1)} см`, 28, 70, { s: 14, w: 700, c: "#e2e8f0", m: true });
    // дээрээс харагдац
    pnl(c, 624, 42, 388, 270, dof3 ? "Дээрээс (θ₀ — суурийн эргэлт)" : "Дээрээс (2 DOF: θ₀ = 0)");
    const tcx = 818, tcy = 186, ts = 26; c.setLineDash([5, 4]); c.strokeStyle = "rgba(56,189,248,.5)"; c.beginPath(); c.arc(tcx, tcy, (L1() + L2()) * ts, 0, TAU); c.stroke(); c.setLineDash([]);
    [[A, "A", "#22c55e"], [B, "B", "#ef4444"]].forEach(([p, n, col]) => { if (!p) return; const x = tcx + (p[0] - BX) * ts, y = tcy + (p[2] - BZ) * ts; dot(c, x, y, 7, col, "#fff"); tx(c, n, x + 10, y - 10, { s: 13, w: 800, c: col }); });
    const hx = tcx + Math.cos(th[0]) * f.r * ts, hy = tcy - Math.sin(th[0]) * f.r * ts; c.strokeStyle = "#fbbf24"; c.lineWidth = 8; c.lineCap = "round"; c.beginPath(); c.moveTo(tcx, tcy); c.lineTo(hx, hy); c.stroke(); c.lineCap = "butt"; dot(c, tcx, tcy, 10, "#374151", "#e2e8f0");
    tx(c, `θ₀ = ${deg(th[0]).toFixed(1)}°`, 640, 296, { s: 14, w: 700, c: "#fde68a", m: true });
    // урвуу кинематик
    pnl(c, 624, 320, 388, 298, "Урвуу кинематик (IK)");
    const s = lastIK; const L5 = s ? [`r = ${(s.r * 10).toFixed(1)} см,  h = ${(s.h * 10).toFixed(1)} см`, `D = (r²+h²−L₁²−L₂²)/(2L₁L₂)`, `  = ${s.D.toFixed(4)}`, `θ₂ = ${X.p.elbow === "up" ? "−" : "+"}arccos D = ${deg(s.th[2]).toFixed(2)}°`, `θ₁ = atan2(h, r) − atan2(L₂ sin θ₂,`, `      L₁ + L₂ cos θ₂) = ${deg(s.th[1]).toFixed(2)}°`, dof3 ? `θ₀ = atan2(−Δz, Δx) = ${deg(s.th[0]).toFixed(2)}°` : "θ₀ = 0 (хавтгай гар)", `FK шалгалт: алдаа ${s.err.toFixed(4)} мм`] : ["«Барьж зөөх» дарна уу"];
    L5.forEach((t_, k) => tx(c, t_, 640, 356 + k * 30, { s: 13.5, m: true, c: k === 3 || k === 5 ? "#fde68a" : k === 7 ? "#86efac" : "#cbd5e1" }));
  };
  return {
    title: "Роботын гар: урвуу кинематик, объект барьж зөөх",
    goal: "2–3 чөлөөний зэрэгтэй роботын гарын урвуу кинематикийг (IK) аналитик аргаар бодож, объектыг A цэгээс барьж B цэгт тавих хөдөлгөөнийг төлөвлөх, үений өнцгийн муруй, ажлын муж, тохойн шийдийн сонголтыг судлах.",
    kit: ["Роботын гар: эргэдэг суурь (θ₀), мөр (θ₁), тохой (θ₂), барьц", "Серво мотор (нарийвчлал ≈ 0.05 мм)", "Объект — 3.4 см куб, A/B тавцан", "Компьютер — хажуу/дээрээс харагдац, IK тооцоо"],
    theory: "<p><b>Шууд кинематик (FK):</b> r = L₁cos θ₁ + L₂cos(θ₁+θ₂), h = L₁sin θ₁ + L₂sin(θ₁+θ₂).</p><p><b>Урвуу кинематик (IK):</b> косинусын теоремоор <b>cos θ₂ = (r² + h² − L₁² − L₂²)/(2L₁L₂)</b>; θ₂ = ±arccos(…) — «тохой дээш/доош» хоёр шийд. <b>θ₁ = atan2(h, r) − atan2(L₂sin θ₂, L₁ + L₂cos θ₂)</b>. 3 DOF-д суурийн эргэлт <b>θ₀ = atan2(−Δz, Δx)</b>, r = √(Δx² + Δz²).</p><p>Ажлын муж: |L₁ − L₂| ≤ √(r² + h²) ≤ L₁ + L₂ (|cos θ₂| ≤ 1). Хөдөлгөөнийг үений орон зайд 5-р зэргийн олон гишүүнтээр (хурд, хурдатгал 0-ээс эхэлж 0-ээр дуусах) жигд интерполяцлана.</p>",
    steps: ["Чөлөөний зэрэг, холбоосын урт L₁, L₂, тохойн шийдээ сонгоно", "«Шинэ байрлал» — A (ногоон) ба B (улаан) цэгийг санамсаргүй сонгоно", "«Барьж зөөх» — гар дээрээс ойртож, барьж, өргөж зөөнө", "Дэлгэц дээр IK тооцоо, графикт үений өнцгийн муруйг ажиглана", "Объект B-д тавигдахад байрлалын алдааг уншина", "L₁, L₂, тохойн шийдийг өөрчилж дахин туршиж бүртгэнэ"],
    params: [
      { k: "dof", n: "Чөлөөний зэрэг", opts: [[3, "3 DOF (суурь + мөр + тохой)"], [2, "2 DOF (хавтгай)"]], v: 3 },
      { k: "L1", n: "Мөрний холбоос L₁", u: "см", min: 15, max: 30, step: 1, v: 24 },
      { k: "L2", n: "Тохойн холбоос L₂", u: "см", min: 15, max: 30, step: 1, v: 22 },
      { k: "elbow", n: "Тохойн шийд", opts: [["up", "Тохой дээш"], ["down", "Тохой доош"]], v: "up" },
    ],
    actions: [{ k: "go", n: "Барьж зөөх", pri: true, icon: "play" }, { k: "rnd", n: "Шинэ байрлал", icon: "shuffle" }, { k: "home", n: "Эх байрлал", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "Үений өнцөг, °", type: "line", series: [{ n: "θ₀" }, { n: "θ₁", c: "#e11d48" }, { n: "θ₂", c: "#16a34a" }] },
    cols: ["Мөчлөг", "DOF", "L₁/L₂, см", "θ₁(B), °", "θ₂(B), °", "Хугацаа, с", "Алдаа, мм"],
    view: { pos: [2.6, 6.6, 13.6], target: [2.2, 1.7, -0.2] },
    reset() { rebuild(); homeTh = [0, 1.25, -2.0]; th = homeTh.slice(); pose(th, 1); seq = null; cycle = 0; trail = []; lastIK = null; X.plotClear(); X.result(null); placeAB(false); X.step(0); X.step(1); D.dirty(); },
    onParam(k) { if (seq) { seq = null; } rebuild(); if (k === "dof") placeAB(false); X.step(0); if (k === "L1" || k === "L2" || k === "elbow") X.step(5); lastIK = null; D.dirty(); },
    onAction(k) {
      if (k === "go") startTask();
      else if (k === "rnd") { if (seq) return; placeAB(false); trail = []; X.step(1); }
      else if (k === "home") { if (seq) return; seq = { list: [{ k: "home", from: th.slice(), to: homeTh.slice(), d: 1.2 }], i: 0, t: 0, homeOnly: true }; tSeq = 0; }
      else if (k === "rec") { const d = lastDone; X.row([cycle, X.p.dof, `${X.p.L1}/${X.p.L2}`, d ? +deg(d.s.th[1]).toFixed(1) : "—", d ? +deg(d.s.th[2]).toFixed(1) : "—", d ? +d.t.toFixed(1) : "—", d ? +d.e.toFixed(3) : "—"]); X.step(5); }
    },
    tick(dt) {
      let gOpen = held ? 0 : 1;
      if (seq) {
        const sg = seq.list[seq.i]; seq.t += dt; tSeq += dt; const u = ease5(seq.t / sg.d);
        th = sg.from.map((v, i) => lerp(v, sg.to[i], u));
        if (sg.k === "close") gOpen = 1 - u; else if (sg.k === "open") gOpen = u;
        if (seq.t >= sg.d) {
          if (sg.k === "close") { grip.updateWorldMatrix(true, true); grip.attach(cube); held = true; X.step(2); }
          if (sg.k === "open") { X.g.attach(cube); held = false; cube.position.y = PAD; cube.rotation.x = cube.rotation.z = 0; }
          seq.i++; seq.t = 0; if (seq.i >= seq.list.length) { const ho = seq.homeOnly; seq = null; if (!ho) finishTask(); }
        }
        plotT += dt; if (plotT > 0.06) { plotT = 0; X.plot(0, +tSeq.toFixed(2), +deg(th[0]).toFixed(1)); X.plot(1, +tSeq.toFixed(2), +deg(th[1]).toFixed(1)); X.plot(2, +tSeq.toFixed(2), +deg(th[2]).toFixed(1)); X.step(3); }
        const f = fk(th); trail.push([f.r, f.y]); if (trail.length > 300) trail.shift();
        D.dirty();
      }
      pose(th, gOpen);
      gripTip.updateWorldMatrix(true, false); gripTip.getWorldPosition(tipW);
      if (seq) { for (let i = 159; i > 0; i--) { tp[i * 3] = tp[i * 3 - 3]; tp[i * 3 + 1] = tp[i * 3 - 2]; tp[i * 3 + 2] = tp[i * 3 - 1]; } tp[0] = tipW.x; tp[1] = tipW.y; tp[2] = tipW.z; tg.attributes.position.needsUpdate = true; trailN = Math.min(160, trailN + 1); tg.setDrawRange(0, trailN); }
    },
    read: () => { const f = fk(th); return [["θ₀", deg(th[0]).toFixed(1), "°"], ["θ₁", deg(th[1]).toFixed(1), "°"], ["θ₂", deg(th[2]).toFixed(1), "°"], ["Үзүүр (r, h)", `${(f.r * 10).toFixed(1)}, ${(f.y * 10).toFixed(1)}`, "см"], ["Төлөв", seq ? (held ? "зөөж байна" : "хөдөлж байна") : held ? "барьсан" : "бэлэн"]]; },
    busy: () => !!seq,
    snap: () => ({ th: th.map((v) => +v.toFixed(4)), A, B }),
    load(s) { if (!s) return; if (Array.isArray(s.A) && Array.isArray(s.B) && !seq) { A = s.A; B = s.B; padA.position.set(A[0], 0, A[2]); padB.position.set(B[0], 0, B[2]); ring.position.set(B[0], PAD + 0.003, B[2]); if (!held) cube.position.set(A[0], PAD, A[2]); lblA.pos.splice(0, 3, A[0], 0.55, A[2]); lblB.pos.splice(0, 3, B[0], 0.55, B[2]); } if (Array.isArray(s.th) && !seq) th = s.th.slice(); D.dirty(); },
  };
};

/* ======================= pid — PID удирдлага: халаагч, мотор, дрон ======================= */
M.pid = (X, D) => {
  const T = X.T;
  const PL = {
    heat: { n: "Халаагч (ус 0.5 л, 1 кВт)", y0: 20, r: 60, span: 100, umin: 0, umax: 1, win: 600, dt: 0.1, delay: 3, tf: 2, sf: 60, unit: "°C", yl: "T, °C", gains: [1, -3, -3], dist: "Хүйтэн ус нэмэх (−8 °C)",
      init: (y) => [y, y], meas: (s) => s[1], f(s, u, d, dt) { s[0] = Math.min(100, s[0] + dt * (1000 * u - 2.5 * (s[0] - 20)) / 2093); s[1] += dt * (s[0] - s[1]) / 8; }, kick(s) { s[0] -= 8; }, u0: (r) => (r - 20) * 2.5 / 1000 },
    motor: { n: "Тогтмол гүйдлийн мотор (24 В)", y0: 0, r: 3000, span: 5000, umin: -1, umax: 1, win: 0.6, dt: 0.0002, delay: 0.001, tf: 0.002, sf: 0.06, unit: "эрг/мин", yl: "n, эрг/мин", gains: [0.5, -3, -3], dist: "Ачааллын момент (0.1 Н·м)",
      init: (y) => [y * Math.PI / 30, y * Math.PI / 30], meas: (s) => s[1] * 30 / Math.PI, f(s, u, d, dt) { const w = s[0], i = (24 * u - 0.05 * w) / 1.0; s[0] += dt * (0.05 * i - 1e-5 * w - d) / 2e-4; s[1] += dt * (s[0] - s[1]) / 0.002; }, kick() {}, load: 0.1, u0: (r) => r / 4566 },
    drone: { n: "Дроны өндөр (1.2 кг)", y0: 0, r: 5, span: 10, umin: 0, umax: 1, win: 12, dt: 0.005, delay: 0.02, tf: 0.05, sf: 1.2, unit: "м", yl: "h, м", gains: [0.5, -3, -3], dist: "Салхины түлхэлт (−8 Н, 0.6 с)",
      init: (y) => [y, 0, y > 0 ? 1.2 * 9.81 : 0, y], meas: (s) => s[3], f(s, u, d, dt) { const m = 1.2, g = 9.81; s[2] += dt * (u * 2 * m * g - s[2]) / 0.08; const a = (s[2] - m * g - 0.4 * s[1] + d) / m; s[1] += a * dt; s[0] += s[1] * dt; if (s[0] <= 0) { s[0] = 0; if (s[1] < 0) s[1] = 0; } s[3] += dt * (s[0] - s[3]) / 0.05; }, kick() {}, gust: -8, u0: () => 0.5 },
  };
  const gk = (v, min) => v <= min + 1e-9 ? 0 : 10 ** v;
  const Kp = () => 10 ** X.p.kp, Ki = () => gk(X.p.ki, -3), Kd = () => gk(X.p.kd, -3);
  let P = PL.heat, st = null, run = false, t = 0, I = 0, yf = 0, buf = [], bi = 0, u = 0, ym = 0, rr_ = 60, dist = 0, distEnd = -1, winEnd = 0, hist = [], uh = [], plotT = 0, met = null, terms = [0, 0, 0], ang = 0, iae = 0, zn = null;
  function initPlant() { P = PL[X.p.plant]; st = P.init(P.y0); const nd = Math.max(1, Math.round(P.delay / P.dt)); buf = new Array(nd).fill(P.meas(st)); bi = 0; I = 0; yf = P.y0 / P.span; u = 0; ym = P.meas(st); t = 0; dist = 0; distEnd = -1; hist = []; uh = []; met = null; iae = 0; rr_ = P.y0; run = false; }
  function stepSim(dt) {
    const v0 = buf[bi]; buf[bi] = P.meas(st); bi = (bi + 1) % buf.length; ym = v0;
    const yn = ym / P.span, e = (rr_ - ym) / P.span, dyf = (yn - yf) / P.tf; yf += dyf * dt;
    const p_ = Kp() * e, d_ = -Kd() * dyf, v = p_ + I + d_; u = clamp(v, P.umin, P.umax);
    if (!((v > P.umax && e > 0) || (v < P.umin && e < 0))) I += Ki() * e * dt;
    terms = [p_, I, d_];
    const dd = P === PL.motor ? dist : (distEnd > t ? P.gust || 0 : 0);
    P.f(st, u, dd, dt); t += dt; iae += Math.abs(rr_ - ym) * dt;
  }
  function startStep() {
    initPlant(); rr_ = P.r; run = true; winEnd = P.win; X.plotClear(); X.plot(0, 0, P.r); X.plot(1, 0, P.y0); X.result(null); X.act("step", { on: true }); X.step(2);
    if (Ki() > 0) X.step(3); if (Kd() > 0) X.step(4);
  }
  function metrics() {
    const y0 = P.y0, r = rr_, dy = r - y0, h = hist.filter((p) => p[0] <= P.win); let t10 = null, t90 = null, pk = -Infinity, ts = 0;
    for (const [tt, y] of h) { const f = (y - y0) / dy; if (t10 == null && f >= 0.1) t10 = tt; if (t90 == null && f >= 0.9) t90 = tt; pk = Math.max(pk, f); if (Math.abs(y - r) > 0.02 * Math.abs(dy)) ts = tt; }
    const tail = h.slice(-Math.max(3, Math.floor(h.length / 10))), ess = r - tail.reduce((a, b) => a + b[1], 0) / tail.length;
    return { rise: t90 != null && t10 != null ? t90 - t10 : NaN, os: Math.max(0, (pk - 1) * 100), ts: ts >= P.win * 0.98 ? NaN : ts, ess, iae };
  }
  const fT = (v) => !isFinite(v) ? "—" : P === PL.motor ? (v * 1000).toFixed(0) + " мс" : v.toFixed(P === PL.heat ? 0 : 2) + " с";
  const fY = (v) => P === PL.motor ? v.toFixed(0) : v.toFixed(P === PL.heat ? 1 : 2);
  function finishWin() {
    run = false; X.act("step", { on: false }); met = metrics(); const m = met;
    X.result(`${P.n}: K<sub>p</sub> = ${nf(Kp(), 2)}, K<sub>i</sub> = ${nf(Ki(), 3)}, K<sub>d</sub> = ${nf(Kd(), 3)} → өсөх хугацаа <b>${fT(m.rise)}</b>, хэтрэлт <b>${m.os.toFixed(1)}%</b>, тогтворжих (±2%) <b>${fT(m.ts)}</b>, тогтмол алдаа <b>${fY(m.ess)} ${P.unit}</b>. ` +
      (Math.abs(m.ess) > 0.01 * P.span && Ki() === 0 ? "P удирдлагад тогтмол алдаа үлддэг — K<sub>i</sub> нэмнэ үү." : m.os > 15 ? "Хэтрэлт их — K<sub>d</sub> нэмэх эсвэл K<sub>p</sub>, K<sub>i</sub>-г багасгана уу." : !isFinite(m.ts) ? "Систем тогтворжсонгүй (хэлбэлзэж байна) — өсгөлтийг багасгана уу." : "Сайн тааруулсан хариу."));
    X.sync();
  }
  function relayZN() {
    P = PL[X.p.plant]; const u0 = P.u0(P.r), d = Math.min(u0 - P.umin, P.umax - u0) * 0.8, s = P.init(P.r), nd = Math.max(1, Math.round(P.delay / P.dt)), b = new Array(nd).fill(P.meas(s)); let k = 0, rs = 1, tt = 0; const ys = [];
    const N = Math.round(P.win * 3 / P.dt); for (let n = 0; n < N; n++) { const y = b[k]; b[k] = P.meas(s); k = (k + 1) % nd; const e = (P.r - y) / P.span; if (e > 0.002) rs = 1; else if (e < -0.002) rs = -1; P.f(s, u0 + rs * d, 0, P.dt); tt += P.dt; if (n > N / 2) ys.push([tt, y]); }
    let lo = Infinity, hi = -Infinity; const zc = []; for (let n = 1; n < ys.length; n++) { lo = Math.min(lo, ys[n][1]); hi = Math.max(hi, ys[n][1]); if (ys[n - 1][1] < P.r && ys[n][1] >= P.r) zc.push(ys[n][0]); }
    const a = (hi - lo) / 2 / P.span, Tu = zc.length > 1 ? (zc[zc.length - 1] - zc[0]) / (zc.length - 1) : NaN, Ku = 4 * d / (Math.PI * a);
    if (!isFinite(Ku) || !isFinite(Tu)) { X.note("Реле туршилт хэлбэлзэл үүсгэсэнгүй", true); return; }
    zn = { Ku, Tu }; const kp = 0.6 * Ku, ki = 1.2 * Ku / Tu, kd = 0.075 * Ku * Tu, lg = (v) => Math.round(Math.log10(v) * 20) / 20;
    X.setParam("kp", clamp(lg(kp), -1, 2.5)); X.setParam("ki", clamp(lg(ki), -3, 4)); X.setParam("kd", clamp(lg(kd), -3, 2.5));
    X.note(`Реле туршилт: Kᵤ = ${nf(Ku, 3)}, Tᵤ = ${fT(Tu)} → Зиглер–Николс PID`); X.step(6);
    startStep();
  }
  /* ---- 3D: халаагч / мотор / дрон ---- */
  const PX = 4.2, PZ = -0.3;
  const gH = new T.Group(), gM = new T.Group(), gD = new T.Group(); X.add(gH, PX, 0, PZ); X.add(gM, PX, 0, PZ); X.add(gD, PX, 0, PZ);
  const hp = X.hotplate({ color: "#f1f5f9" }); gH.add(hp.g);
  const bk = X.vessel("beaker", { r: 0.62, h: 1.25, color: "#bfdbfe", op: 0.45, level: 0.62 }); bk.g.position.y = hp.topY; gH.add(bk.g);
  const probe = X.cyl(0.03, 0.03, 1.7, "#e5e7eb", { m: 0.6, r: 0.25 }); probe.position.set(0.25, hp.topY + 0.15, 0.1); probe.rotation.z = -0.12; gH.add(probe);
  const ctl = X.device({ w: 1.7, h: 1.1, d: 1.0, color: "#e2e8f0", label: "PID", screen: { w: 1.35, h: 0.5, y: 0.75 }, knobs: [[-0.5, 0.25], [0, 0.25], [0.5, 0.25]] }); ctl.g.position.set(-2.0, 0, 0.6); ctl.g.rotation.y = 0.35; gH.add(ctl.g);
  X.wire([PX + 0.4, hp.topY + 1.8, PZ + 0.1], [PX - 2.0, 0.8, PZ + 0.4], "#1f2937", { sag: 0.8 });
  const bub = X.bubbles({ parent: bk.g, r: 0.45, y0: 0.08, y1: () => bk.y, size: 0.035, n: 40, speed: 1.2 });
  X.tag(hp.g, "Халаагч (1 кВт) — гэрэлтэлт = удирдлагын дохио u"); X.tag(bk.g, "Устай стакан (0.5 л)"); X.tag(probe, "Термопар (8 с хоцрогдолтой мэдрэгч)");
  // мотор
  gM.add(X.rbox(2.6, 0.2, 1.3, 0.05, "#334155", { r: 0.5 }));
  const mb = X.cyl(0.42, 0.42, 1.3, "#1f2937", { m: 0.6, r: 0.3 }); mb.rotation.z = Math.PI / 2; mb.position.set(-0.3, 0.68, 0); gM.add(mb);
  const cap = X.cyl(0.44, 0.44, 0.08, "#9ca3af", { m: 0.8 }); cap.rotation.z = Math.PI / 2; cap.position.set(-0.98, 0.68, 0); gM.add(cap);
  const shaft = X.cyl(0.05, 0.05, 0.7, "#d1d5db", { m: 0.9 }); shaft.rotation.z = -Math.PI / 2; shaft.position.set(0.35, 0.68, 0); gM.add(shaft);
  const wcv = canvas(256, 256), wc = wcv.getContext("2d"); wc.fillStyle = "#cbd5e1"; wc.beginPath(); wc.arc(128, 128, 128, 0, TAU); wc.fill(); wc.fillStyle = "#dc2626"; wc.fillRect(118, 6, 20, 100); wc.fillStyle = "#334155"; for (let k = 0; k < 24; k++) { wc.save(); wc.translate(128, 128); wc.rotate(k * TAU / 24); wc.fillRect(-3, -124, 6, 14); wc.restore(); }
  const wheel = new T.Group(); wheel.position.set(0.9, 0.68, 0); gM.add(wheel);
  const wd = X.cyl(0.62, 0.62, 0.14, "#94a3b8", { m: 0.8, r: 0.3 }); wd.rotation.z = Math.PI / 2; wd.position.x = -0.07; wheel.add(wd);
  const wf = new T.Mesh(new T.CircleGeometry(0.6, 48), new T.MeshStandardMaterial({ map: texOf(X, wcv), roughness: 0.5, metalness: 0.3 })); wf.rotation.y = Math.PI / 2; wf.position.x = 0.075; wheel.add(wf);
  const drv = X.box(0.8, 0.08, 0.6, "#166534"); drv.position.set(-0.6, 0.2, 0.0); drv.position.z = 0.0; gM.add(drv);
  X.tag(mb, "Тогтмол гүйдлийн мотор (24 В, Kt = 0.05 Н·м/А)"); X.tag(wheel, "Нисэх дугуй + энкодер (эргэлт = хурд, удаашруулсан ×1/16)");
  // дрон
  const pad_ = X.cyl(0.85, 0.85, 0.05, "#1f2937", { r: 0.6 }); gD.add(pad_);
  const hcv = canvas(128, 128), hc = hcv.getContext("2d"); hc.fillStyle = "#1f2937"; hc.fillRect(0, 0, 128, 128); hc.strokeStyle = "#facc15"; hc.lineWidth = 6; hc.beginPath(); hc.arc(64, 64, 56, 0, TAU); hc.stroke(); hc.fillStyle = "#facc15"; hc.font = "900 64px Manrope, sans-serif"; hc.textAlign = "center"; hc.textBaseline = "middle"; hc.fillText("H", 64, 68);
  const hm = new T.Mesh(new T.CircleGeometry(0.8, 40), new T.MeshStandardMaterial({ map: texOf(X, hcv), roughness: 0.7 })); hm.rotation.x = -Math.PI / 2; hm.position.y = 0.052; gD.add(hm);
  const mcv = canvas(64, 512), mc_ = mcv.getContext("2d"); mc_.fillStyle = "#f8fafc"; mc_.fillRect(0, 0, 64, 512); mc_.fillStyle = "#111827"; mc_.font = "700 22px Manrope, sans-serif";
  for (let m = 0; m <= 10; m++) { const y = 504 - m * 49.6; mc_.fillRect(0, y - 2, m % 5 ? 20 : 34, 4); if (m % 2 === 0) mc_.fillText(String(m), 36, y + 8); }
  const mast = planeTex(X, 0.32, 4.4, mcv); mast.position.set(-1.25, 2.47, 0); gD.add(mast); const mpost = X.box(0.34, 4.5, 0.06, "#64748b"); mpost.position.set(-1.25, 0.22, -0.05); gD.add(mpost);
  const spRing = new T.Mesh(new T.TorusGeometry(0.75, 0.02, 6, 48), ledMat(X, "#22c55e", 1.2)); spRing.rotation.x = Math.PI / 2; gD.add(spRing);
  const dr = new T.Group(); gD.add(dr);
  dr.add(X.rbox(0.5, 0.14, 0.5, 0.05, "#111827", { r: 0.35 }).translateY(-0.07));
  const props = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => { dr.add(rod(X, 0.025, "#374151").setAB([0, 0, 0], [a * 0.42, 0, b * 0.42])); const mo = X.cyl(0.06, 0.06, 0.1, "#4b5563", { m: 0.5 }); mo.position.set(a * 0.42, -0.03, b * 0.42); dr.add(mo); const pr = X.cyl(0.24, 0.24, 0.01, X.mat("#cbd5e1", { op: 0.45 })); pr.position.set(a * 0.42, 0.08, b * 0.42); dr.add(pr); return pr; });
  const dled = new T.Mesh(new T.SphereGeometry(0.035, 8, 6), ledMat(X, "#22c55e", 2)); dled.position.set(0.26, 0, 0); dr.add(dled);
  X.tag(dr, "Квадрокоптер (1.2 кг, түлхэлт/жин = 2)"); X.tag(mast, "Өндрийн хэмжүүр (0–10 м)");
  const hY = (h) => 0.12 + h * 0.44;
  const lblP = X.label("", [PX, 3.0, PZ]);
  function show() { const k = X.p.plant; gH.visible = k === "heat"; gM.visible = k === "motor"; gD.visible = k === "drone"; lblP.set(PL[k].n); lblP.pos[1] = k === "drone" ? 5.1 : k === "motor" ? 1.8 : 2.6; spRing.position.set(-1.25, hY(PL.drone.r), 0); }
  function scr3() { if (ctl.scr) ctl.scr.set([`T ${ym.toFixed(1)} °C → ${rr_.toFixed(0)}`, `u ${(u * 100).toFixed(0)}%`]); }
  let scrT = 0;
  /* ---- дэлгэц ---- */
  D.draw = (c, W, H) => {
    chrome(c, W, H, `PID удирдлагын студи · ${P.n}`, `t = ${P === PL.motor ? (t * 1000).toFixed(0) + " мс" : t.toFixed(1) + " с"}`);
    pnl(c, 12, 42, 640, 370, "Алхам хариу y(t)", `тохируулга r = ${fY(rr_ === P.y0 ? P.r : rr_)} ${P.unit}`);
    const xr = [0, Math.max(P.win, winEnd)], ys = hist.map((p) => p[1]), lo = Math.min(P.y0, ...ys), hi = Math.max(P.r * 1.25, ...ys) || 1;
    const tf = (v) => P === PL.motor ? (v * 1000).toFixed(0) : v.toFixed(P === PL.heat ? 0 : 1);
    const ax = axes(c, 72, 72, 560, 290, xr, [lo - (hi - lo) * 0.05, hi], { nx: 6, ny: 5, xl: P === PL.motor ? "t, мс" : "t, с", yl: P.yl, xf: tf, yf: (v) => fY(v) });
    c.fillStyle = "rgba(34,197,94,.12)"; const b1 = ax.Y(P.r + 0.02 * (P.r - P.y0)), b2 = ax.Y(P.r - 0.02 * (P.r - P.y0)); c.fillRect(72, b1, 560, b2 - b1);
    c.strokeStyle = "#f43f5e"; c.setLineDash([7, 5]); c.lineWidth = 1.8; c.beginPath(); c.moveTo(72, ax.Y(P.r)); c.lineTo(632, ax.Y(P.r)); c.stroke(); c.setLineDash([]);
    clip(c, 72, 72, 560, 290); poly(c, hist, ax.X, ax.Y, "#38bdf8", 2.6); c.restore();
    if (met) { if (isFinite(met.ts)) { c.strokeStyle = "#a3e635"; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(ax.X(met.ts), 72); c.lineTo(ax.X(met.ts), 362); c.stroke(); c.setLineDash([]); tx(c, "tₛ", ax.X(met.ts) + 4, 84, { s: 12, w: 800, c: "#a3e635" }); } }
    pnl(c, 12, 420, 640, 198, "Удирдлагын дохио u(t)", P.umin < 0 ? "−100…100%" : "0…100%");
    const au = axes(c, 72, 448, 560, 130, xr, [P.umin * 100, P.umax * 100], { nx: 6, ny: 2, xf: tf, yf: (v) => v.toFixed(0) });
    clip(c, 72, 448, 560, 130); poly(c, uh, au.X, au.Y, "#f59e0b", 2.2); c.restore();
    // бүдүүвч
    pnl(c, 664, 42, 348, 576, "Хаалттай хүрээ");
    const bx = (x, y, w, t_, col) => { rr(c, x, y, w, 40, 8); c.fillStyle = col; c.fill(); tx(c, t_, x + w / 2, y + 20, { s: 13, w: 800, a: "center" }); };
    tx(c, "r", 680, 100, { s: 15, w: 800, c: "#f43f5e" }); dot(c, 714, 100, 12, "#0f172a", "#e2e8f0"); tx(c, "Σ", 714, 101, { s: 14, w: 800, a: "center" });
    bx(744, 80, 86, "PID", "#1d4ed8"); bx(860, 80, 136, P === PL.heat ? "Халаагч" : P === PL.motor ? "Мотор" : "Дрон", "#7c2d12");
    c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.beginPath(); c.moveTo(690, 100); c.lineTo(702, 100); c.moveTo(726, 100); c.lineTo(744, 100); c.moveTo(830, 100); c.lineTo(860, 100); c.moveTo(996, 100); c.lineTo(1004, 100); c.lineTo(1004, 146); c.lineTo(714, 146); c.lineTo(714, 112); c.stroke();
    tx(c, "мэдрэгч (хоцрогдол)", 860, 158, { s: 11, c: "#94a3b8", a: "center" }); tx(c, "−", 722, 124, { s: 14, w: 800, c: "#fca5a5" });
    tx(c, `u = Kp·e + Ki∫e dt − Kd·dy/dt`, 680, 192, { s: 12.5, w: 700, c: "#fde68a", m: true });
    [["Kp", Kp(), terms[0], "#3b82f6"], ["Ki", Ki(), terms[1], "#a855f7"], ["Kd", Kd(), terms[2], "#14b8a6"]].forEach(([n, g, term, col], k) => { const y = 226 + k * 40; tx(c, `${n} = ${nf(g, g && g < 0.01 ? 4 : 3)}`, 680, y, { s: 14, w: 800, m: true }); const w = clamp(term, -1, 1) * 70; c.fillStyle = col; c.fillRect(w >= 0 ? 924 : 924 + w, y - 7, Math.abs(w), 14); c.strokeStyle = "#475569"; c.beginPath(); c.moveTo(924, y - 10); c.lineTo(924, y + 10); c.stroke(); });
    tx(c, "P / I / D гишүүний хувь нэмэр", 680, 336, { s: 11, c: "#64748b" });
    const m = met; const L6 = [["Өсөх хугацаа (10–90%)", m ? fT(m.rise) : "—"], ["Хэтрэлт", m ? m.os.toFixed(1) + " %" : "—"], ["Тогтворжих (±2%)", m ? fT(m.ts) : "—"], ["Тогтмол алдаа", m ? fY(m.ess) + " " + P.unit : "—"], ["IAE", m ? nf(m.iae, 2) : "—"]];
    L6.forEach(([n, v], k) => { tx(c, n, 680, 372 + k * 30, { s: 13, c: "#94a3b8" }); tx(c, v, 996, 372 + k * 30, { s: 14, w: 800, a: "right", m: true }); });
    tx(c, zn ? `З–Н реле: Kᵤ = ${nf(zn.Ku, 3)}, Tᵤ = ${fT(zn.Tu)}` : "Зиглер–Николс: «З–Н тааруулах»", 680, 534, { s: 12, c: "#cbd5e1" });
    tx(c, `y = ${fY(ym)} ${P.unit}`, 680, 568, { s: 18, w: 800, c: "#38bdf8", m: true }); tx(c, `u = ${(u * 100).toFixed(0)}%`, 996, 568, { s: 18, w: 800, c: "#f59e0b", m: true, a: "right" });
    tx(c, run ? "▶ симуляц явж байна" : "⏸", 680, 600, { s: 12, w: 800, c: run ? "#86efac" : "#64748b" });
  };
  const fmtG = (min) => (v) => (v <= min + 1e-9 ? "0" : nf(10 ** v, 10 ** v < 0.01 ? 4 : 3));
  return {
    title: "PID удирдлага: халаагч, мотор, дроны өндөр — алхам хариу",
    goal: "Халаагчийн температур, моторын хурд, дроны өндрийг PID удирдлагаар тогтоож, K<sub>p</sub>, K<sub>i</sub>, K<sub>d</sub> өсгөлт нь алхам хариуны өсөх хугацаа, хэтрэлт, хэлбэлзэл, тогтворжих хугацаа, тогтмол алдаанд хэрхэн нөлөөлөхийг судлах; Зиглер–Николсын реле аргаар тааруулах.",
    kit: ["PID хянагч (дижитал)", "Объект: 1 кВт халаагч + 0.5 л ус / 24 В тогтмол гүйдлийн мотор / квадрокоптер", "Мэдрэгч: термопар, энкодер, барометр (хоцрогдолтой)", "Компьютер — алхам хариу, удирдлагын дохионы график"],
    theory: "<p>Алдаа e = r − y. <b>u(t) = K<sub>p</sub>e + K<sub>i</sub>∫e dt + K<sub>d</sub>de/dt</b>. P — алдаатай пропорциональ хариу (ганцаараа тогтмол алдаа үлдээнэ); I — алдааны нийлбэрээр тогтмол алдааг арилгана (их бол хэтрэлт, хэлбэлзэл); D — өөрчлөлтийн хурдаар «тоормослож» хэтрэлтийг бууруулна (шуугианд мэдрэг). Энд D-г хэмжилтээс (derivative on measurement) шүүлтүүртэй тооцож, интегралын хуримтлалыг ханалтын үед зогсооно (anti-windup).</p><p>Үзүүлэлт: <b>өсөх хугацаа</b> (10→90%), <b>хэтрэлт</b> M<sub>p</sub> = (y<sub>max</sub> − r)/(r − y₀), <b>тогтворжих хугацаа</b> (±2% мужид үлдэх), тогтмол алдаа.</p><p><b>Зиглер–Николс (реле арга):</b> реле удирдлагаар хэлбэлзэл үүсгэж, далайц a ба үе T<sub>u</sub>-г хэмжинэ: K<sub>u</sub> = 4d/(πa); PID: K<sub>p</sub> = 0.6K<sub>u</sub>, K<sub>i</sub> = 1.2K<sub>u</sub>/T<sub>u</sub>, K<sub>d</sub> = 0.075K<sub>u</sub>T<sub>u</sub>.</p>",
    steps: ["Удирдах объектоо сонгоно (халаагч, мотор, дрон)", "Зөвхөн K<sub>p</sub>-ээр эхэлж өсгөлтийг тохируулна", "«Алхам өгөх» — y(t), u(t)-г ажиглана", "K<sub>i</sub> нэмж тогтмол алдааг арилгана", "K<sub>d</sub> нэмж хэтрэлтийг бууруулна", "«Саад» — гадны нөлөөг хянагч хэрхэн засахыг харна", "«З–Н тааруулах» — реле аргаар автоматаар тааруулж харьцуулна"],
    params: [
      { k: "plant", n: "Удирдах объект", opts: Object.entries(PL).map(([k, v]) => [k, v.n]), v: "heat" },
      { k: "kp", n: "Kp (пропорциональ)", min: -1, max: 2.5, step: 0.05, v: 1, fmt: fmtG(-99) },
      { k: "ki", n: "Ki (интеграл), 1/с", min: -3, max: 4, step: 0.05, v: -3, fmt: fmtG(-3) },
      { k: "kd", n: "Kd (дифференциал), с", min: -3, max: 2.5, step: 0.05, v: -3, fmt: fmtG(-3) },
    ],
    actions: [{ k: "step", n: "Алхам өгөх", pri: true, icon: "play" }, { k: "dist", n: "Саад", icon: "bolt" }, { k: "zn", n: "З–Н тааруулах", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "T, °C", type: "line", series: [{ n: "Тохируулга r", c: "#e11d48" }, { n: "Хэмжсэн y", c: "#2563eb" }] },
    cols: ["Объект", "Kp", "Ki", "Kd", "Хэтрэлт, %", "Өсөх, с", "Тогтворжих, с", "Тогтмол алдаа"],
    view: { pos: [2.0, 6.8, 14.4], target: [1.6, 2.0, -0.4] },
    reset() { zn = null; initPlant(); show(); X.chartCfg({ x: P === PL.motor ? "t, с" : "t, с", y: P.yl }); X.plotClear(); X.result(null); X.step(0); D.dirty(); },
    onParam(k) {
      if (k === "plant") { const g = PL[X.p.plant].gains; X.setParam("kp", g[0]); X.setParam("ki", g[1]); X.setParam("kd", g[2]); zn = null; initPlant(); show(); X.chartCfg({ y: P.yl }); X.plotClear(); X.result(null); X.step(0); }
      else { X.step(k === "kp" ? 1 : k === "ki" ? 3 : 4); }
    },
    onAction(k) {
      if (k === "step") startStep();
      else if (k === "dist") { if (!run && !hist.length) startStep(); if (P === PL.heat) P.kick(st); else if (P === PL.motor) dist = dist ? 0 : P.load; else distEnd = t + 0.6; winEnd = Math.max(winEnd, t + P.win * 0.6); run = true; met = null; X.act("step", { on: true }); X.step(5); }
      else if (k === "zn") relayZN();
      else if (k === "rec") { const m = met || (hist.length ? metrics() : null); X.row([P.n.split(" (")[0], +nf(Kp(), 3), +nf(Ki(), 4) || 0, +nf(Kd(), 4) || 0, m ? +m.os.toFixed(1) : "—", m && isFinite(m.rise) ? +m.rise.toPrecision(3) : "—", m && isFinite(m.ts) ? +m.ts.toPrecision(3) : "—", m ? +m.ess.toPrecision(3) : "—"]); X.step(6); }
    },
    tick(dt) {
      if (run) {
        const simDt = dt * P.sf, n = Math.max(1, Math.round(simDt / P.dt));
        for (let k = 0; k < n; k++) stepSim(P.dt);
        ym += X.noise(P.span * 0.0004);
        plotT += simDt; if (plotT >= Math.max(P.win, winEnd) / 260) { plotT = 0; hist.push([t, ym]); uh.push([t, u * 100]); X.plot(0, +t.toPrecision(4), rr_); X.plot(1, +t.toPrecision(4), +ym.toPrecision(5)); }
        if (t >= winEnd) finishWin();
        D.dirty();
      }
      // 3D
      if (gH.visible) { hp.set(u); const lv = 0.62; bk.setLevel(lv); bk.setColor(mixc("#bfdbfe", "#fecaca", (st[0] - 20) / 80), 0.45); bub.set(st[0] > 96 ? 0.8 : st[0] > 70 ? 0.08 : 0); scrT += dt; if (scrT > 0.15) { scrT = 0; scr3(); } }
      if (gM.visible) { ang += st[0] * dt * P.sf; wheel.rotation.x = -ang; }
      if (gD.visible) { const h = st[0]; dr.position.set(0, hY(h) + 0.1, 0); dr.rotation.z = (st[1] || 0) * 0.02; const sp = (st[2] || 0) / 23.5; props.forEach((p, k) => (p.rotation.y += dt * (sp * 60 + (k % 2 ? 3 : -3)))); dled.material.emissiveIntensity = run ? (Math.sin(t * 12) > 0 ? 2.5 : 0.4) : 1; }
    },
    read: () => [["y", fY(ym), P.unit], ["Тохируулга r", fY(rr_ === P.y0 ? P.r : rr_), P.unit], ["u", (u * 100).toFixed(0), "%"], ["Хэтрэлт", met ? met.os.toFixed(1) : "—", "%"], ["Тогтворжих", met ? fT(met.ts) : "—"]],
    busy: () => run,
    snap: () => ({ t: +t.toPrecision(5), y: +ym.toPrecision(5), r: run }),
    load(s) { if (!s) return; D.dirty(); },
  };
};

L.sim("comp", (X, mode) => {
  const LAY = {
    nn: { title: "Нейрон сүлжээ — дэлгэц" }, kmeans: { title: "k-means — дэлгэц" }, reg: { title: "Регресс — дэлгэц" },
    conv: { title: "Компьютерын хараа — дэлгэц" }, crypto: { title: "Шифрлэлт — дэлгэц" }, qubit: { title: "Квант симулятор — дэлгэц", mx: -2.2, tx: -5.8 },
    cache: { title: "Кэш симулятор — дэлгэц" }, iot: { title: "MQTT самбар — дэлгэц" }, mc: { title: "Монте-Карло — дэлгэц" },
    astar: { title: "Замын төлөвлөлт — дэлгэц", mx: -3.0, tx: -6.6 }, arm: { title: "Роботын гар — дэлгэц", mx: -2.6, tx: -6.3 }, pid: { title: "PID — дэлгэц", mx: -2.4, tx: -6.2 },
  };
  const D = desk(X, LAY[mode] || {});
  const inst = (M[mode] || M.nn)(X, D);
  const tk = inst.tick, bz = inst.busy, oa = inst.onAction, op = inst.onParam;
  inst.tick = (dt, t) => { tk?.(dt, t); D.tick(dt, bz ? !!bz() : false); };
  inst.onAction = (k, down) => { if (down !== false) D.poke(); oa?.(k, down); D.dirty(); };
  inst.onParam = (k, v) => { op?.(k, v); D.dirty(); };
  return inst;
});
})();
