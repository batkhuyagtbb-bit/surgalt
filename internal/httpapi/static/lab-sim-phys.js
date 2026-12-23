/* surgalt.mn — лабораторийн хөдөлгүүрүүд (физик): цахилгаан хэлхээ (circ), механик (mech), оптик (optic).
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд; жишиг загвар — lab-sim-chem.js (titr).
   Бүтэц: горим бүр CIRC/MECH/OPTIC хүснэгтэд (X, sub, K) => инстанс функц; K = kit(X) — физикийн нийтлэг 3D багаж
   (тэжээлийн блок, мультиметр, туршилтын самбар, резистор, LED, чийдэн, стрелкэн хэмжүүр, утас + цэнэгийн урсгал,
   оптик вандан, лазер, туяа). Файлын төгсгөлд L.sim("circ" | "mech" | "optic") бүртгэнэ. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, "0")).join(""); };
// every(hz) → (dt) => true хамгийн ихдээ hz удаа/сек (канвас дэлгэцийг ≤10 Гц шинэчлэх)
const every = (hz) => { let a = 1e9; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
// Долгионы урт (нм) → өнгө (#hex) — үзэгдэх муж 380–780 нм
function wl2hex(nm) {
  let r = 0, g = 0, b = 0;
  if (nm >= 380 && nm < 440) { r = -(nm - 440) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = -(nm - 645) / 65; } else if (nm <= 780) r = 1;
  const f = nm < 380 || nm > 780 ? 0 : nm < 420 ? 0.3 + 0.7 * (nm - 380) / 40 : nm > 700 ? 0.3 + 0.7 * (780 - nm) / 80 : 1;
  const c = (v) => Math.round(255 * Math.pow(v * f, 0.8)).toString(16).padStart(2, "0");
  return "#" + c(r) + c(g) + c(b);
}
// Канвас дээр текст
function txt(c, s, x, y, px, color = "#e5e7eb", align = "left", w = 700, fam = "Manrope, system-ui, sans-serif") {
  c.font = `${w} ${px}px ${fam}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y);
}
const MONO = "ui-monospace, Menlo, Consolas, monospace";
// plotOn(ctx, x, y, w, h, {xr, yr, grid:[nx,ny], bg, gridC, frame, traces:[{pts | f, c, w, dash, glow, dots, n}], xl, yl, tc, ticks})
//   — төхөөрөмжийн дэлгэц дээр (осциллограф, спектрометр, дифрактометр…) график зурна
function plotOn(c, x0, y0, w, h, o) {
  const [xa, xb] = o.xr, [ya, yb] = o.yr, gx = o.grid?.[0] ?? 10, gy = o.grid?.[1] ?? 8;
  const X = (v) => (v - xa) / (xb - xa) * w, Y = (v) => h - (v - ya) / (yb - ya) * h;
  c.save(); c.translate(x0, y0);
  if (o.bg) { c.fillStyle = o.bg; c.fillRect(0, 0, w, h); }
  c.strokeStyle = o.gridC || "rgba(140,255,190,.16)"; c.lineWidth = 1;
  for (let i = 0; i <= gx; i++) { const x = Math.round(i * w / gx) + 0.5; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  for (let j = 0; j <= gy; j++) { const y = Math.round(j * h / gy) + 0.5; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  if (o.frame) { c.strokeStyle = o.frame; c.strokeRect(0.5, 0.5, w - 1, h - 1); }
  if (o.ticks) {
    const tc = o.tc || "rgba(220,255,235,.75)", fs = Math.max(10, Math.round(h / 16));
    for (let i = 0; i <= gx; i += o.ticks[0] || 2) txt(c, String(+(xa + (xb - xa) * i / gx).toPrecision(3)), X(xa + (xb - xa) * i / gx), h - fs * 0.6, fs, tc, i === 0 ? "left" : i === gx ? "right" : "center", 600);
    for (let j = 0; j <= gy; j += o.ticks[1] || 2) if (j) txt(c, String(+(ya + (yb - ya) * j / gy).toPrecision(3)), 4, Y(ya + (yb - ya) * j / gy) + fs * 0.6, fs, tc, "left", 600);
  }
  c.beginPath(); c.rect(0, 0, w, h); c.clip();
  for (const t of o.traces || []) {
    let pts = t.pts;
    if (t.f) { pts = []; const n = t.n || 200; for (let i = 0; i <= n; i++) { const x = xa + (xb - xa) * i / n; pts.push([x, t.f(x)]); } }
    if (!pts || !pts.length) continue;
    c.strokeStyle = c.fillStyle = t.c || "#7dffb2"; c.lineWidth = t.w || 2; c.lineJoin = "round"; c.shadowColor = t.c || "#7dffb2"; c.shadowBlur = t.glow ?? 6;
    if (t.dash) c.setLineDash(t.dash);
    if (!t.dots || t.line) { c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(X(a), Y(b)) : c.moveTo(X(a), Y(b)))); c.stroke(); }
    if (t.dots) pts.forEach(([a, b]) => { c.beginPath(); c.arc(X(a), Y(b), t.dots, 0, TAU); c.fill(); });
    c.setLineDash([]); c.shadowBlur = 0;
  }
  c.restore();
  if (o.xl) txt(c, o.xl, x0 + w - 4, y0 + h - Math.max(10, h / 16) * 1.8, Math.max(10, Math.round(h / 15)), o.tc || "rgba(220,255,235,.85)", "right", 700);
  if (o.yl) txt(c, o.yl, x0 + 4, y0 + Math.max(10, h / 16), Math.max(10, Math.round(h / 15)), o.tc || "rgba(220,255,235,.85)", "left", 700);
  return { X: (v) => x0 + X(v), Y: (v) => y0 + Y(v) };
}
// Мультиметрийн LCD: том тоо, нэгж, дээд жижиг бичиг
const lcdDraw = (big, unit = "", top = "", fg = "#141b10") => (c, W, H) => {
  txt(c, top, W * 0.05, H * 0.2, H * 0.2, fg, "left", 800);
  txt(c, big, W * 0.78, H * 0.62, Math.min(H * 0.52, W * 0.74 / (Math.max(4, String(big).length) * 0.6)), fg, "right", 700, MONO);
  txt(c, unit, W * 0.8, H * 0.66, H * 0.24, fg, "left", 800);
};
// Резисторын өнгөн код (4 зурвас): 2 цифр, үржвэр, 5% алт
const BAND = ["#111111", "#7a3e12", "#d42020", "#f07c16", "#f2d024", "#2e9a3a", "#2357d6", "#7b3fbf", "#8a8a8a", "#f5f5f5"];
function bandsFor(R) { const e = Math.floor(Math.log10(R)) - 1, d = Math.round(R / 10 ** e); return [BAND[Math.floor(d / 10) % 10], BAND[d % 10], BAND[clamp(e, 0, 9)], "#c9a227"]; }

/* ======================= K — физикийн нийтлэг 3D багаж ======================= */
function kit(X) {
  const T = X.T, K = {};
  const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
  const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; };
  K.ctex = ctex; K.canvas = canvas;
  // Гэрэлтэх (additive) ба emissive материал — тус бүр өөрийн материал (анимацид)
  K.glowMat = (c, op = 0.8) => new T.MeshBasicMaterial({ color: X.col(c), transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  K.emMat = (c, ei = 0, o = {}) => new T.MeshStandardMaterial({ color: X.col(o.base || c), emissive: X.col(c), emissiveIntensity: ei, roughness: o.r ?? 0.35, metalness: o.m ?? 0, transparent: o.op != null, opacity: o.op ?? 1 });
  K.mesh = (geo, m) => new T.Mesh(geo, m);
  // halo(c, size) → Sprite — зөөлөн гэрлийн туяаралт (радиал градиент, additive); .set(op)
  let GT = null;
  const glowTex = () => GT || (GT = (() => { const cv = canvas(128, 128), c = cv.getContext("2d"), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, "rgba(255,255,255,.55)"); gr.addColorStop(0.6, "rgba(255,255,255,.12)"); gr.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); return new T.CanvasTexture(cv); })());
  K.halo = (c = "#ffffff", size = 1) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: X.col(c), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.scale.set(size, size, 1); sp.renderOrder = 8; sp.visible = false; sp.set = (op) => { sp.material.opacity = clamp(op, 0, 1); sp.visible = op > 0.01; }; return sp; };
  // at(obj, [lx,ly,lz]) — объектын локал цэгийг X.g-ийн координатад
  K.at = (o, p = [0, 0, 0]) => { o.updateWorldMatrix(true, false); const v = new T.Vector3(p[0], p[1], p[2]); o.localToWorld(v); return [v.x, v.y, v.z]; };
  // tex(w, h, draw(ctx, w, h)) → {tex, cv, ctx, redraw(fn?)} — канвас бүхий текстур
  K.tex = (w, h, draw) => { const cv = canvas(w, h), ctx = cv.getContext("2d"), tex = ctex(cv); const R = { tex, cv, ctx, redraw(fn = draw) { if (fn) fn(ctx, w, h); tex.needsUpdate = true; } }; R.redraw(); return R; };
  // plane(w, h, tex, {basic, op}) — +z тийш харсан хавтгай
  K.plane = (w, h, tex, o = {}) => { const m = o.basic === false ? new T.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.6, transparent: !!o.op, opacity: o.op ?? 1 }) : new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.op, opacity: o.op ?? 1, side: o.side === 2 ? T.DoubleSide : T.FrontSide }); return new T.Mesh(new T.PlaneGeometry(w, h), m); };

  // ---- утас ба цэнэгийн урсгал ----
  // cable(a, b, c, {sag, r, dz}) → {mesh, pts, remove()} — тавцан дээр хэвтэх унжсан утас
  K.cable = (a, b, c = "#dc2626", o = {}) => {
    const sag = o.sag ?? 0.5, m = [(a[0] + b[0]) / 2, Math.max(0.05, Math.min(a[1], b[1]) - sag), (a[2] + b[2]) / 2 + (o.dz || 0)];
    const q = (p, t) => [lerp(p[0], m[0], 0.5), Math.max(0.05, lerp(p[1], m[1], t)), lerp(p[2], m[2], 0.5)];
    const pts = [a, q(a, 0.7), m, q(b, 0.7), b];
    const mesh = X.add(X.tube(pts, o.r || 0.032, c, { r: 0.45, seg: 40 }));
    return { mesh, pts, remove() { X.g.remove(mesh); mesh.geometry.dispose(); } };
  };
  // flow(pts, {n, c, r, closed}) → {set(хурд дм/с; 0 — нуух), remove()} — утсаар гүйх цэнэгийн цэгүүд
  K.flow = (pts, o = {}) => {
    const n = o.n || 12, curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])), !!o.closed), len = Math.max(0.1, curve.getLength());
    const im = new T.InstancedMesh(new T.SphereGeometry(o.r || 0.045, 8, 6), new T.MeshBasicMaterial({ color: X.col(o.c || "#fde047"), toneMapped: false }), n);
    im.frustumCulled = false; im.renderOrder = 4; im.visible = false; X.g.add(im);
    const m4 = new T.Matrix4(), v = new T.Vector3(); let u = 0, sp = 0;
    const f = X.anim((dt) => {
      im.visible = Math.abs(sp) > 1e-4; if (!im.visible) return;
      u = (((u + sp * dt / len) % 1) + 1) % 1;
      for (let i = 0; i < n; i++) { curve.getPointAt((u + i / n) % 1, v); m4.makeTranslation(v.x, v.y, v.z); im.setMatrixAt(i, m4); }
      im.instanceMatrix.needsUpdate = true;
    });
    return { mesh: im, set(s) { sp = s; }, remove() { X.g.remove(im); im.geometry.dispose(); im.material.dispose(); const a = X._anims, k = a.indexOf(f); if (k >= 0) a.splice(k, 1); } };
  };
  // link(a, b, c, {sag, flow:true, fc}) → {set(хурд), remove()} — утас + урсгал хамт
  K.link = (a, b, c, o = {}) => { const cb = K.cable(a, b, c, o), fl = o.flow === false ? null : K.flow(cb.pts, { c: o.fc, n: o.n || 10 }); return { cb, fl, set(s) { fl?.set(s); }, remove() { cb.remove(); fl?.remove(); } }; };

  // ---- тэжээлийн блок ----
  // psu(x, z, ry, {label, ch2}) → {g, set(U, I, mode, on), pos, neg, knobs}
  K.psu = (x, z, ry = 0, o = {}) => {
    const d = X.device({ w: 2.5, h: 1.55, d: 1.7, color: o.color || "#e6eaf0", label: o.label || "Тэжээлийн блок", labelY: 0.18, screen: { w: 1.9, h: 0.56, y: 1.14, bg: "#120a06", px: 384 }, knobs: [[-0.85, 0.55], [-0.35, 0.55]] });
    X.add(d.g, x, 0, z, ry);
    const fz = d.d / 2;
    const post = (px, c) => { const p = X.cyl(0.08, 0.08, 0.18, c, { r: 0.35 }); p.rotation.x = Math.PI / 2; p.position.set(px, 0.55, fz); d.g.add(p); const h = X.cyl(0.035, 0.035, 0.24, "#c9a227", { m: 0.9, r: 0.3 }); h.rotation.x = Math.PI / 2; h.position.set(px, 0.55, fz + 0.04); d.g.add(h); return p; };
    post(0.45, "#dc2626"); post(0.9, "#111827");
    const ledM = K.emMat("#22c55e", 0); const led = new T.Mesh(new T.SphereGeometry(0.045, 10, 8), ledM); led.position.set(0.1, 0.55, fz + 0.02); d.g.add(led);
    X.tag(d.g, o.tag || "Тэжээлийн блок (тогтмол гүйдэл)");
    let last = "";
    return { g: d.g, scr: d.scr, knobs: d.knobs, pos: K.at(d.g, [0.45, 0.55, fz + 0.16]), neg: K.at(d.g, [0.9, 0.55, fz + 0.16]),
      set(U, I, mode = "CV", on = true) {
        const key = U.toFixed(2) + "|" + I.toFixed(3) + mode + on; if (key === last) return; last = key; ledM.emissiveIntensity = on ? 2 : 0;
        d.knobs[0].rotation.y = -U * 0.25;
        d.scr.set((c, W, H) => {
          if (!on) { txt(c, "OFF", W / 2, H / 2, H * 0.4, "#5b3a2a", "center", 800, MONO); return; }
          c.shadowBlur = 8; c.shadowColor = "#ff5a4f"; txt(c, U.toFixed(2), W * 0.42, H * 0.55, H * 0.42, "#ff5a4f", "right", 700, MONO); txt(c, "V", W * 0.435, H * 0.62, H * 0.22, "#ff8a7f", "left", 800);
          c.shadowColor = "#57ff8a"; txt(c, I.toFixed(3), W * 0.9, H * 0.55, H * 0.42, "#57ff8a", "right", 700, MONO); txt(c, "A", W * 0.915, H * 0.62, H * 0.22, "#9dffbb", "left", 800);
          c.shadowBlur = 0; txt(c, mode, W * 0.5, H * 0.14, H * 0.17, mode === "CC" ? "#fbbf24" : "#94a3b8", "center", 800);
        });
      } };
  };

  // ---- мультиметр (босоо, бага зэрэг хазайсан) ----
  // dmm(x, z, ry, {label, color}) → {g, set(big, unit, top), jR, jB}
  K.dmm = (x, z, ry = 0, o = {}) => {
    const g = new T.Group(); X.add(g, x, 0, z, ry);
    const inner = new T.Group(); inner.rotation.x = -0.22; inner.position.z = 0.12; g.add(inner);
    inner.add(X.rbox(1.06, 1.92, 0.36, 0.12, o.color || "#f2b600", { r: 0.65 }));
    const face = X.rbox(0.9, 1.72, 0.04, 0.05, "#25282d", { r: 0.5 }); face.position.set(0, 0.1, 0.17); inner.add(face);
    const scr = X.screen(0.78, 0.42, { px: 256, bg: "#b8c6a2" }); scr.mesh.position.set(0, 1.5, 0.215); inner.add(scr.mesh);
    const dial = X.cyl(0.27, 0.27, 0.08, "#1f2937", { r: 0.5 }); dial.rotation.x = Math.PI / 2; dial.position.set(0, 0.78, 0.2); inner.add(dial);
    const ptr = X.box(0.05, 0.22, 0.03, "#f8fafc"); ptr.position.set(0, 0.78, 0.25); ptr.rotation.z = o.dial ?? 0.6; inner.add(ptr);
    const jacks = [[-0.3, "#dc2626"], [0, "#111827"], [0.3, "#dc2626"]].map(([jx, c]) => { const j = X.cyl(0.07, 0.07, 0.05, c, { r: 0.4 }); j.rotation.x = Math.PI / 2; j.position.set(jx, 0.28, 0.21); inner.add(j); return j; });
    const t = X.text(o.label || "МУЛЬТИМЕТР", { w: 0.62, size: 40, color: "#e5e7eb" }); t.position.set(0, 1.18, 0.195); inner.add(t);
    const leg = X.box(0.7, 0.06, 0.7, "#3f3f46"); leg.position.set(0, 0, -0.3); g.add(leg);
    X.tag(g, o.tag || o.label || "Мультиметр");
    let last = "";
    return { g, scr, jR: K.at(inner, [o.jack === "A" ? -0.3 : 0.3, 0.28, 0.25]), jB: K.at(inner, [0, 0.28, 0.25]),
      set(big, unit = "", top = "") { const k = big + unit + top; if (k === last) return; last = k; scr.set(lcdDraw(big, unit, top)); } };
  };

  // ---- туршилтын самбар (breadboard) ----
  // board(x, z, w, d) → {g, top} — цагаан, нүхтэй, улаан/цэнхэр шугамтай
  K.board = (x, z, w = 3.6, d = 1.3) => {
    const g = new T.Group(); X.add(g, x, 0, z);
    g.add(X.rbox(w, 0.2, d, 0.04, "#f4f4ef", { r: 0.75 }));
    const tw = 512, th = Math.round(512 * d / w);
    const tx = K.tex(tw, th, (c) => {
      c.fillStyle = "#f4f4ef"; c.fillRect(0, 0, tw, th);
      c.fillStyle = "#e3e3dc"; c.fillRect(0, th * 0.47, tw, th * 0.06);
      [[0.04, "#dc2626"], [0.155, "#2563eb"], [0.845, "#dc2626"], [0.96, "#2563eb"]].forEach(([fy, cc]) => { c.fillStyle = cc; c.fillRect(tw * 0.03, th * fy, tw * 0.94, 2); });
      c.fillStyle = "#3f3f46"; const s = tw / 64;
      for (let i = 2; i < 62; i++) { for (const fy of [0.075, 0.12, 0.88, 0.925]) if (i % 6) c.fillRect(i * s, th * fy - 1.5, 3, 3); for (let r = 0; r < 10; r++) c.fillRect(i * s, th * (0.22 + r * 0.06 + (r > 4 ? 0.04 : 0)) - 1.5, 3, 3); }
    });
    const top = K.plane(w * 0.995, d * 0.99, tx.tex, { basic: false, r: 0.8 }); top.rotation.x = -Math.PI / 2; top.position.y = 0.202; g.add(top);
    X.tag(g, "Туршилтын самбар (breadboard)");
    return { g, top: 0.2 };
  };
  // resistor(R, {len, film}) → {g, setR(R)} — өнгөн зурвастай резистор (x тэнхлэгийн дагуу, хөл нь доош 0.14)
  K.resistor = (R = 100, o = {}) => {
    const g = new T.Group(), len = o.len || 0.5;
    const tx = K.tex(128, 32, null), draw = (Rv) => tx.redraw((c) => { c.fillStyle = o.film === false ? "#d8c39a" : "#7fb0d8"; c.fillRect(0, 0, 128, 32); bandsFor(Rv).forEach((bc, i) => { c.fillStyle = bc; c.fillRect([22, 40, 58, 96][i], 0, 10, 32); }); });
    draw(R);
    const body = new T.Mesh(new T.CylinderGeometry(0.065, 0.065, len * 0.5, 18), new T.MeshStandardMaterial({ map: tx.tex, roughness: 0.5 })); body.rotation.z = Math.PI / 2; body.position.y = 0.14; g.add(body);
    const lead = X.cyl(0.009, 0.009, len, "#b8bcc4", { m: 0.85, r: 0.3 }); lead.rotation.z = Math.PI / 2; lead.position.set(len / 2, 0.14, 0); g.add(lead);
    [-1, 1].forEach((s) => { const l = X.cyl(0.009, 0.009, 0.14, "#b8bcc4", { m: 0.85, r: 0.3 }); l.position.set(s * len / 2, 0, 0); g.add(l); });
    return { g, len, setR: draw };
  };
  // led(c) → {g, set(0..1)} — гэрэлтдэг диод (хөл y=0)
  K.led = (c = "#ef4444", o = {}) => {
    const g = new T.Group(), m = K.emMat(c, 0.04, { op: 0.92, r: 0.2 }), s = o.s || 1;
    const body = new T.Mesh(new T.CylinderGeometry(0.07 * s, 0.078 * s, 0.12 * s, 16), m); body.position.y = 0.16 * s; g.add(body);
    const dome = new T.Mesh(new T.SphereGeometry(0.07 * s, 16, 8, 0, TAU, 0, Math.PI / 2), m); dome.position.y = 0.22 * s; g.add(dome);
    [-1, 1].forEach((k) => { const l = X.cyl(0.008, 0.008, 0.1 * s, "#b8bcc4", { m: 0.85 }); l.position.x = k * 0.03 * s; g.add(l); });
    const halo = K.halo(c, 0.7 * s); halo.position.y = 0.2 * s; g.add(halo);
    return { g, set(v) { v = clamp(v, 0, 1); m.emissiveIntensity = 0.04 + 2.6 * v; halo.set(0.9 * v); const k = (0.35 + 0.65 * v) * 0.7 * s; halo.scale.set(k, k, 1); } };
  };
  // bulb() → {g, set(0..1)} — улайсах чийдэн цоколь дээр (суурь y=0)
  K.bulb = (o = {}) => {
    const g = new T.Group(), s = o.s || 1;
    g.add(X.cyl(0.17 * s, 0.2 * s, 0.2 * s, "#1f2937", { r: 0.5 }));
    const th = X.cyl(0.11 * s, 0.11 * s, 0.16 * s, "#c3c7ce", { m: 0.85, r: 0.3 }); th.position.y = 0.2 * s; g.add(th);
    const gl = new T.Mesh(new T.SphereGeometry(0.24 * s, 22, 14), X.glass()); gl.position.y = 0.58 * s; gl.renderOrder = 2; g.add(gl);
    const fm = new T.MeshBasicMaterial({ color: X.col("#3a3a3a"), toneMapped: false });
    const fil = new T.Mesh(new T.TorusGeometry(0.07 * s, 0.01 * s, 6, 18, Math.PI), fm); fil.position.y = 0.55 * s; g.add(fil);
    const sup = X.cyl(0.006, 0.006, 0.22 * s, "#9ca3af"); sup.position.y = 0.36 * s; g.add(sup);
    const halo = K.halo("#ffd9a0", 1.6 * s); halo.position.y = 0.56 * s; g.add(halo);
    const cD = X.col("#3a3a3a"), cR = X.col("#ff5a1f"), cW = X.col("#fff4d6");
    return { g, set(v) { v = clamp(v, 0, 1); if (v < 0.35) fm.color.copy(cD).lerp(cR, v / 0.35); else fm.color.copy(cR).lerp(cW, (v - 0.35) / 0.65); halo.set(0.95 * v ** 1.3); const k = (0.6 + 0.9 * v) * 1.6 * s; halo.scale.set(k, k, 1); } };
  };
  // gauge({w, h, d, min, max, unit, label, ticks, color}) → {g, set(v)} — стрелкэн хэмжүүр (гальванометр, аналог амперметр)
  K.gauge = (o = {}) => {
    const w = o.w || 1.6, h = o.h || 1.3, d = o.d || 0.7, g = new T.Group(), mn = o.min ?? 0, mx = o.max ?? 1, A = 0.85;
    g.add(X.rbox(w, h, d, 0.1, o.color || "#f1f5f9", { r: 0.5 }));
    const fw = w * 0.86, fh = h * 0.62, tw = 384, th = Math.round(384 * fh / fw);
    const face = K.tex(tw, th, (c) => {
      c.fillStyle = "#fffdf6"; c.fillRect(0, 0, tw, th);
      const cx = tw / 2, cy = th * 0.95, R = th * 0.78, n = o.ticks || 10;
      c.strokeStyle = "#111827"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R, -Math.PI / 2 - A, -Math.PI / 2 + A); c.stroke();
      for (let i = 0; i <= n * 5; i++) { const a = -Math.PI / 2 - A + 2 * A * i / (n * 5), big = i % 5 === 0, r2 = R - (big ? 18 : 9); c.lineWidth = big ? 2.4 : 1.2; c.beginPath(); c.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); c.stroke();
        if (big) txt(c, String(+(mn + (mx - mn) * i / (n * 5)).toPrecision(3)), cx + Math.cos(a) * (R - 34), cy + Math.sin(a) * (R - 34), th * 0.085, "#111827", "center", 700); }
      txt(c, o.unit || "", cx, cy - R * 0.35, th * 0.14, "#1e3a8a", "center", 800);
      if (o.label) txt(c, o.label, cx, th * 0.1, th * 0.08, "#475569", "center", 700);
    });
    const fp = K.plane(fw, fh, face.tex, { basic: false, r: 0.7 }); fp.position.set(0, h * 0.58, d / 2 + 0.005); g.add(fp);
    const piv = new T.Group(); piv.position.set(0, h * 0.58 - fh / 2 + fh * 0.05, d / 2 + 0.02); g.add(piv);
    const ndl = X.box(0.018, fh * 0.78, 0.01, "#dc2626"); piv.add(ndl);
    const hub = X.cyl(0.05, 0.05, 0.03, "#111827"); hub.rotation.x = Math.PI / 2; piv.add(hub);
    let cur = 0;
    return { g, set(v, dt) { const tgt = clamp((v - mn) / (mx - mn), -0.02, 1.02); cur = dt ? cur + (tgt - cur) * (1 - Math.exp(-dt * 8)) : tgt; piv.rotation.z = A - 2 * A * cur; } };
  };

  // ---- оптик ----
  // rail(x0, x1, z) → {g, y} — оптик вандан (мм хуваарьтай хөнгөн цагаан рельс)
  K.rail = (x0, x1, z = 0, o = {}) => {
    const len = x1 - x0, g = new T.Group(); X.add(g, (x0 + x1) / 2, 0, z);
    [-1, 1].forEach((s) => { const f = X.rbox(0.3, 0.12, 1.1, 0.03, "#374151"); f.position.x = s * (len / 2 - 0.3); g.add(f); });
    const r = X.rbox(len, 0.16, 0.42, 0.03, "#a7b0bb", { m: 0.6, r: 0.35 }); r.position.y = 0.12; g.add(r);
    const sc = K.tex(1024, 32, (c) => { c.fillStyle = "#d9dee5"; c.fillRect(0, 0, 1024, 32); c.fillStyle = "#111827"; const n = Math.round(len * 10); for (let i = 0; i <= n; i++) { const x = 4 + i * 1016 / n; c.fillRect(x, 0, 1.4, i % 10 === 0 ? 20 : i % 5 === 0 ? 13 : 7); if (i % 10 === 0 && o.labels !== false) { c.font = "700 11px Manrope, sans-serif"; c.textAlign = "center"; c.fillText(String(i), x, 27); } } });
    const sp = K.plane(len, 0.12, sc.tex, { basic: false }); sp.rotation.x = -Math.PI / 2; sp.position.set(0, 0.285, 0.13); g.add(sp);
    X.tag(g, o.tag || "Оптик вандан (см хуваарьтай)");
    return { g, y: 0.28 };
  };
  // carrier(x, z, h) → Group (дээд хэсэг нь y = 0.28 + h; дээр нь багажаа add хий: obj.position.y = h)
  K.carrier = (x, z, h = 1.4, o = {}) => {
    const g = new T.Group(); X.add(g, x, 0.28, z);
    g.add(X.rbox(0.5, 0.16, 0.58, 0.04, "#2b3340", { r: 0.4 }));
    const p = X.cyl(0.045, 0.045, h - 0.1, "#c3c9d1", { m: 0.85, r: 0.25 }); p.position.y = 0.12; g.add(p);
    return g;
  };
  // laser(c, {len, label}) → {g, tip: [x,y,z] локал (+x), dot} — лазерын модуль (+x чиглэлд гэрэлтэнэ)
  K.laser = (c = "#ff2a2a", o = {}) => {
    const g = new T.Group(), len = o.len || 1.1;
    const b = X.cyl(0.13, 0.13, len, o.body || "#1f2937", { m: 0.5, r: 0.35 }); b.rotation.z = -Math.PI / 2; b.position.x = -len / 2; g.add(b);
    const cap = X.cyl(0.08, 0.1, 0.12, "#9ca3af", { m: 0.85, r: 0.25 }); cap.rotation.z = -Math.PI / 2; cap.position.x = len / 2 - 0.02; g.add(cap);
    const dm = K.emMat(c, 0, { r: 0.2 }); const dot = new T.Mesh(new T.CircleGeometry(0.035, 12), dm); dot.rotation.y = Math.PI / 2; dot.position.x = len / 2 + 0.105; g.add(dot);
    const band = X.cyl(0.135, 0.135, 0.08, c, { r: 0.4 }); band.rotation.z = -Math.PI / 2; band.position.x = -len / 2 + 0.25; g.add(band);
    return { g, tip: [len / 2 + 0.11, 0, 0], on(v) { dm.emissiveIntensity = v ? 3 : 0; } };
  };
  // beam(c, {r, op}) → {mesh, set(a, b, op?)} — гэрлийн туяа (additive цилиндр + сүүдэр туяа)
  K.beam = (c = "#ff2a2a", o = {}) => {
    const r = o.r || 0.016, geo = new T.CylinderGeometry(r, r, 1, 6, 1, true); geo.translate(0, 0.5, 0); geo.rotateX(Math.PI / 2);
    const m = K.glowMat(c, o.op ?? 0.9), mesh = new T.Mesh(geo, m); mesh.renderOrder = 6; mesh.frustumCulled = false; X.g.add(mesh);
    const hg = new T.CylinderGeometry(r * 3.2, r * 3.2, 1, 8, 1, true); hg.translate(0, 0.5, 0); hg.rotateX(Math.PI / 2);
    const hm = K.glowMat(c, (o.op ?? 0.9) * 0.18), halo = new T.Mesh(hg, hm); halo.renderOrder = 6; halo.frustumCulled = false; mesh.add(halo);
    const tv = new T.Vector3(); let base = o.op ?? 0.9;
    return { mesh, color(hex) { m.color.copy(X.col(hex)); hm.color.copy(m.color); },
      set(a, b, op) { const L2 = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); mesh.visible = L2 > 1e-4 && (op == null || op > 0.003); if (!mesh.visible) return; mesh.position.set(a[0], a[1], a[2]); mesh.scale.set(1, 1, L2); tv.set(b[0], b[1], b[2]); mesh.lookAt(tv); if (op != null) { m.opacity = base * clamp(op, 0, 1); hm.opacity = m.opacity * 0.18; } } };
  };
  // spot(c, r) → {mesh, set(op)} — гадаргуу дээрх гэрлийн толбо (+z тийш харна)
  K.spot = (c = "#ff2a2a", r = 0.07) => { const m = K.glowMat(c, 0.9), mesh = new T.Mesh(new T.CircleGeometry(r, 18), m); mesh.renderOrder = 7; return { mesh, set(op) { m.opacity = clamp(op, 0, 1); mesh.visible = op > 0.01; } }; };
  return K;
}

const CIRC = {}, MECH = {}, OPTIC = {};

/* ======================= circ.res — Омын хууль, хувийн эсэргүүцэл ======================= */
CIRC.res = (X, sub, K) => {
  const SAMP = { r100: ["Резистор 100 Ом", 100], r470: ["Резистор 470 Ом", 470], bulb: ["Улайсах чийдэн 12 В / 3 Вт"], nicr: ["Нихром утас, d = 0.30 мм", 0, 1.10e-6], kon: ["Константан утас, d = 0.30 мм", 0, 4.9e-7] };
  const D = 0.30e-3, AREA = Math.PI * D * D / 4, RA = 0.5, ILIM = 1.5;
  const Rtrue = { r100: 100 * (1 + X.rand(-0.012, 0.012)), r470: 470 * (1 + X.rand(-0.012, 0.012)) };
  const isWire = () => X.p.s === "nicr" || X.p.s === "kon";

  /* ---- 3D ---- */
  const psu = K.psu(-4.7, -1.6, 0.3);
  X.tag(psu.g, "Тэжээлийн блок — дарж гаралтыг асаах/унтраах", () => toggle());
  const bb = K.board(-1.3, -1.0, 3.8, 1.3);
  const res = K.resistor(100); X.add(res.g, -2.25, 0.2, -1.05); X.tag(res.g, "Резистор (2 Вт, ±1%)");
  const bulb = K.bulb({ s: 0.9 }); X.add(bulb.g, -0.25, 0.2, -1.1); X.tag(bulb.g, "Улайсах чийдэн 12 В / 3 Вт (вольфрам утас)");
  const amm = K.dmm(2.3, -1.6, -0.12, { label: "АМПЕРМЕТР", jack: "A", dial: -0.5, tag: "Амперметр (цуваа холбоно)" });
  const vm = K.dmm(4.1, -1.4, -0.32, { label: "ВОЛЬТМЕТР", color: "#e8b400", dial: 0.9, tag: "Вольтметр (зэрэгцээ холбоно)" });
  // 1 м эсэргүүцлийн утастай самбар (метр шугам + гулсагч контакт)
  const wz = 1.95;
  X.add(X.rbox(10.7, 0.14, 0.95, 0.04, "#c9a36b", { r: 0.7 }), 0, 0, wz);
  const sc = K.tex(1024, 40, (c) => { c.fillStyle = "#f8f3e6"; c.fillRect(0, 0, 1024, 40); c.fillStyle = "#1f2937"; for (let i = 0; i <= 100; i++) { const x = 12 + i * 10; c.fillRect(x, 0, 1.5, i % 10 ? (i % 5 ? 9 : 14) : 20); if (i % 10 === 0) txt(c, String(i), x, 30, 13, "#1f2937", "center", 700); } });
  const scp = K.plane(10.24, 0.4, sc.tex, { basic: false }); scp.rotation.x = -Math.PI / 2; scp.position.set(-0.0, 0.142, wz + 0.24); X.g.add(scp);
  const wire = X.add(X.cyl(0.012, 0.012, 10.0, "#9aa1aa", { m: 0.8, r: 0.3 }), 5.0, 0.26, wz); wire.rotation.z = Math.PI / 2;
  X.tag(wire, "Эсэргүүцлийн утас 1.00 м, d = 0.30 мм");
  [-5.12, 5.12].forEach((x) => X.add(X.cyl(0.08, 0.08, 0.34, "#c9a227", { m: 0.85, r: 0.3 }), x, 0.14, wz));
  const jockey = new X.T.Group(); X.add(jockey, 0, 0.27, wz);
  jockey.add(X.rbox(0.34, 0.26, 0.52, 0.05, "#1f2937", { r: 0.4 }));
  const tip = X.cyl(0.0, 0.05, 0.08, "#c9a227", { m: 0.9 }); tip.position.y = -0.06; jockey.add(tip);
  X.tag(jockey, "Гулсагч контакт — дарж уртыг 10 см-ээр өөрчлөх", () => { const v = X.p.Lc >= 100 ? 10 : Math.min(100, X.p.Lc + 10); X.setParam("Lc", v); onLen(); });
  const lblM = X.label("", [-1.3, 1.6, -1.0], { cls: "big" });
  X.label("Тэжээл", [-5.0, 2.0, -1.5]); X.label("Эсэргүүцлийн утас 1 м", [-3.6, 0.6, wz]);

  /* ---- хэлхээ ---- */
  let on = false, U = 0, I = 0, Vs = 0, mode = "CV", rI = 0, rV = 0, sweep = null, links = [], data = [], warned = false;
  const ends = () => {
    if (isWire()) { const jx = -5.0 + X.p.Lc / 10; return [[-5.12, 0.48, wz], [jx, 0.55, wz]]; }
    return X.p.s === "bulb" ? [[-0.62, 0.24, -0.72], [0.12, 0.24, -0.72]] : [[-2.55, 0.24, -0.72], [-1.95, 0.24, -0.72]];
  };
  function wireUp() {
    links.forEach((l) => l.remove());
    const [s1, s2] = ends(), off = (p, dx, dz) => [p[0] + dx, p[1], p[2] + dz];
    links = [K.link(psu.pos, amm.jR, "#dc2626", { sag: 0.4 }), K.link(amm.jB, s1, "#ef4444", { sag: 0.3 }), K.link(s2, psu.neg, "#1f2937", { sag: 0.3, fc: "#fde047" }),
      K.link(vm.jR, off(s1, 0.04, -0.12), "#f97316", { flow: false, sag: 0.25 }), K.link(vm.jB, off(s2, -0.04, -0.12), "#334155", { flow: false, sag: 0.25 })];
  }
  function Rs(Ub) {
    const s = X.p.s;
    if (s === "bulb") return 4 + 44 * Math.pow(clamp(Ub / 12, 0, 1.2), 0.45); // вольфрам: R хүйтэн 4 Ом → 12 В-д 48 Ом
    if (isWire()) return SAMP[s][2] * (X.p.Lc / 100) / AREA + 0.03;
    return Rtrue[s];
  }
  function solve() {
    U = on ? X.p.U : 0; mode = "CV";
    let R = Rs(U);
    if (X.p.s === "bulb") { let ub = U; for (let i = 0; i < 25; i++) { R = Rs(ub); ub = U * R / (R + RA); } }
    I = U / (R + RA);
    if (I > ILIM) { I = ILIM; mode = "CC"; }
    Vs = I * R;
    if (!warned && X.p.s !== "bulb" && !isWire() && I * I * R > 2) { warned = true; X.note("Резисторын чадал 2 Вт-аас хэтэрлээ — халж эвдэрч болзошгүй!", true); }
  }
  const meas = () => { rI = I > 0 ? I * (1 + X.noise(0.0015)) + X.noise(0.00005) : 0; rV = Vs > 0 ? Vs * (1 + X.noise(0.0008)) + X.noise(0.0004) : 0; };
  const iStr = () => rI < 0.2 ? [(rI * 1000).toFixed(1), "mA", "DC 200m"] : [rI.toFixed(3), "A", "DC 10A"];
  function screens() {
    psu.set(on ? (mode === "CC" ? I * (Rs(Vs) + RA) : U) : 0, on ? I : 0, mode, on);
    amm.set(...iStr()); vm.set(rV.toFixed(rV < 20 ? 3 : 2), "V", "DC 20V");
    lblM.set(on ? `U = ${rV.toFixed(2)} В · I = ${(rI * 1000).toFixed(1)} мА` : "Тэжээл унтраастай");
  }
  function toggle(v = !on) { on = v; X.act("on", { on, n: on ? "Тэжээл унтраах" : "Тэжээл асаах" }); if (on) X.step(1); }
  const name = () => SAMP[X.p.s][0];
  function chartFor() {
    X.chartCfg(isWire() ? { x: "L, см", y: "R, Ом", fit: true, type: "scatter", xr: [0, 100], yr: null } : { x: "U, В", y: "I, мА", fit: X.p.s !== "bulb", type: X.p.s === "bulb" ? "both" : "scatter", xr: [0, 12], yr: null });
    X.plotClear();
    const pts = data.filter((d) => d.s === X.p.s).map((d) => isWire() ? [d.L, d.V / d.I] : [d.V, d.I * 1000]).sort((a, b) => a[0] - b[0]);
    if (pts.length) X.plotSet(0, pts);
  }
  function rec() {
    if (!on || I <= 0) { X.note("Эхлээд тэжээлийг асааж, хүчдэл өгнө үү", true); return; }
    solve(); meas();
    const d = { s: X.p.s, L: isWire() ? X.p.Lc : null, V: rV, I: rI };
    data.push(d); X.row([name(), d.L ?? "—", +rV.toFixed(3), +(rI * 1000).toFixed(2), +(rV / rI).toFixed(isWire() ? 3 : 1)]);
    chartFor(); X.step(2); analyze();
  }
  function analyze() {
    const ds = data.filter((d) => d.s === X.p.s);
    if (isWire()) {
      const Ls = new Set(ds.map((d) => d.L)); if (Ls.size < 3) return;
      const f = X.linfit(ds.map((d) => [d.L / 100, d.V / d.I])); if (!f) return;
      const rho = f.a * AREA, ref = SAMP[X.p.s][2], err = (rho - ref) / ref * 100;
      X.step(5); X.result(`R–L налалт k = ${f.a.toFixed(2)} Ом/м → ρ = k·S = k·πd²/4 = <b>${(rho * 1e6).toFixed(3)}·10⁻⁶ Ом·м</b> (${X.p.s === "nicr" ? "нихромын" : "константаны"} лавлах утга ${(ref * 1e6).toFixed(2)}·10⁻⁶, алдаа ${err >= 0 ? "+" : ""}${err.toFixed(1)}%), R² = ${f.r2.toFixed(4)}.`);
      return;
    }
    const pts = ds.filter((d) => d.V > 0.05); if (new Set(pts.map((d) => d.V.toFixed(1))).size < 3) return;
    if (X.p.s === "bulb") {
      const lo = pts.reduce((a, b) => (b.V < a.V ? b : a)), hi = pts.reduce((a, b) => (b.V > a.V ? b : a)); if (hi.V - lo.V < 3) return;
      X.step(4); X.result(`Чийдэнгийн эсэргүүцэл ${lo.V.toFixed(1)} В-д <b>${(lo.V / lo.I).toFixed(1)} Ом</b> → ${hi.V.toFixed(1)} В-д <b>${(hi.V / hi.I).toFixed(1)} Ом</b> болж өссөн: вольфрам утас халахад R нэмэгддэг тул I–U муруй шулуун биш — чийдэн <b>Омын хуульд захирагдахгүй</b> (омын бус элемент).`);
      return;
    }
    const f = X.linfit(pts.map((d) => [d.V, d.I])); if (!f || f.a <= 0) return;
    const R = 1 / f.a, nom = SAMP[X.p.s][1], err = (R - nom) / nom * 100;
    X.step(3); X.result(`I–U шулууны налалт ${(f.a * 1000).toFixed(3)} мА/В → R = 1/налалт = <b>${R.toFixed(1)} Ом</b> (нэрлэсэн ${nom} Ом, зөрүү ${err >= 0 ? "+" : ""}${err.toFixed(1)}% — ±1% хүлцэлд ${Math.abs(err) <= 1.5 ? "багтана" : "багтахгүй"}), R² = ${f.r2.toFixed(5)}. Шулуун координатын эхээр дайрна — Омын хууль биелж байна.`);
  }
  function onSample() {
    res.g.visible = X.p.s === "r100" || X.p.s === "r470"; if (res.g.visible) res.setR(SAMP[X.p.s][1]);
    jockey.position.x = -5.0 + X.p.Lc / 10; wireUp(); chartFor(); X.result(null); analyze();
  }
  function onLen() { jockey.position.x = -5.0 + X.p.Lc / 10; if (isWire()) wireUp(); }
  const tk = every(8);

  return {
    title: "Омын хууль ба утасны хувийн эсэргүүцэл",
    goal: "Дамжуулагчийн гүйдлийн хүч хүчдэлээс хэрхэн хамаарахыг хэмжиж (I–U график), эсэргүүцлийг тодорхойлох; омын ба омын бус элементийг ялгах; утасны уртаас эсэргүүцлийн хамаарлаар хувийн эсэргүүцэл ρ-г олох.",
    kit: ["Тогтмол гүйдлийн тэжээлийн блок 0–12 В, 1.5 А", "Дижитал амперметр, вольтметр (мультиметр)", "Туршилтын самбар (breadboard), холбох утсууд", "Резистор 100 Ом, 470 Ом (2 Вт, ±1%)", "Улайсах чийдэн 12 В / 3 Вт", "1 м эсэргүүцлийн утастай самбар (нихром, константан, d = 0.30 мм), гулсагч контакт", "Микрометр"],
    theory: "<p><b>Омын хууль:</b> I = U / R. Омын элементийн I–U график координатын эхээр дайрсан шулуун, налалт нь 1/R.</p><p>Улайсах чийдэнгийн вольфрам утас халахад эсэргүүцэл нь R = R₀(1 + αΔT) (α ≈ 4.5·10⁻³ К⁻¹) дагуу өсдөг тул муруй хэвтээ тийш нугардаг — <b>омын бус</b> элемент.</p><p><b>Утасны эсэргүүцэл:</b> R = ρ·L / S, S = πd²/4. R–L график шулуун, налалт k = ρ/S ⇒ <b>ρ = k·S</b>.</p><p>Хувийн эсэргүүцэл (20 °C): зэс 1.7·10⁻⁸, константан 4.9·10⁻⁷, нихром 1.10·10⁻⁶ Ом·м.</p><p>Амперметрийг цуваа (дотоод эсэргүүцэл бага), вольтметрийг зэрэгцээ (дотоод эсэргүүцэл их) холбоно.</p>",
    safety: "Хэлхээг тэжээл унтраастай үед угсарч, өөрчилнө. Резисторын зөвшөөрөгдөх чадлаас (P = UI) хэтрүүлэхгүй — халж түлэгдэх аюултай. Нимгэн утсанд их гүйдэл өгвөл халдаг тул утасны туршилтад 2 В-оос бага хүчдэл хэрэглэнэ.",
    steps: ["Хэлхээг угсарна: тэжээл → амперметр → дээж → тэжээл; вольтметрийг дээжтэй зэрэгцээ холбоно (бэлэн)", "Тэжээлийг асааж, хүчдэлийг 0-ээс алхамчлан нэмнэ", "U ба I-г хэмжиж «Бүртгэх» дарна (дор хаяж 5 цэг эсвэл «Автомат хэмжилт»)", "I–U шулууны налалтаас резисторын эсэргүүцлийг олно", "Чийдэнг сонгож I–U муруйг байгуулан омын бус шинжийг харьцуулна", "Утсыг сонгож, уртыг өөрчлөн R–L графикаас ρ-г тооцоолно"],
    params: [
      { k: "s", n: "Дээж", opts: Object.entries(SAMP).map(([k, v]) => [k, v[0]]), v: "r100" },
      { k: "U", n: "Тэжээлийн хүчдэл U", u: "В", min: 0, max: 12, step: 0.1, v: 3 },
      { k: "Lc", n: "Утасны урт L (гулсагч)", u: "см", min: 10, max: 100, step: 5, v: 50 },
    ],
    actions: [{ k: "on", n: "Тэжээл асаах", pri: true, icon: "bolt" }, { k: "sweep", n: "Автомат хэмжилт", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "U, В", y: "I, мА", type: "scatter", fit: true, xr: [0, 12] },
    cols: ["Дээж", "L, см", "U, В", "I, мА", "R = U/I, Ом"],
    view: { pos: [-0.4, 7.0, 12.2], target: [-0.5, 0.4, 0.2] },
    reset() { on = false; sweep = null; data = []; warned = false; toggle(false); X.plotClear(); X.result(null); X.step(0); onSample(); solve(); meas(); screens(); },
    onParam(k) { if (k === "s") onSample(); if (k === "Lc") onLen(); },
    onAction(k) {
      if (k === "on") toggle();
      else if (k === "sweep") { if (!on) toggle(true); sweep = { k: isWire() ? 2 : 1, t: 0 }; X.act("sweep", { disabled: true }); }
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (sweep && (sweep.t += dt) > 0.6) {
        sweep.t = 0;
        if (isWire()) { X.setParam("U", 1.0); X.setParam("Lc", sweep.k * 10); onLen(); } else X.setParam("U", sweep.k);
        solve(); rec(); sweep.k += isWire() ? 2 : 1;
        if (sweep.k > (isWire() ? 10 : 12)) { sweep = null; X.act("sweep", { disabled: false }); }
      }
      solve();
      const sp = I > 0 ? 0.5 + 5 * Math.min(1, I / 0.15) : 0; links.forEach((l) => l.set(sp));
      bulb.set(X.p.s === "bulb" ? Math.pow(clamp(Vs * I / 3, 0, 1.1), 0.6) : 0);
      if (tk(dt)) { meas(); screens(); }
    },
    read: () => [["Тэжээл U", on ? X.p.U.toFixed(1) : "0.0", "В"], ["Гүйдэл I", (rI * 1000).toFixed(1), "мА"], ["Дээжийн хүчдэл", rV.toFixed(3), "В"], ["R = U/I", rI > 1e-5 ? (rV / rI).toFixed(isWire() ? 3 : 1) : "—", "Ом"], ["Чадал P", (rV * rI).toFixed(3), "Вт"]],
    busy: () => !!sweep,
    snap: () => ({ on, data: data.slice(-40) }),
    load(s) { if (!s) return; toggle(!!s.on); data = s.data || []; chartFor(); analyze(); },
  };
};

{
const pm = (v, d = 1) => (v >= 0 ? "+" : "") + v.toFixed(d);
/* ======================= circ.rc — конденсатор цэнэглэх/цэнэг алдах; sub supercap ======================= */
CIRC.rc = (X, sub, K) => {
  const SC = sub === "supercap", TS = SC ? 20 : 1, ESR = 0.12;
  const psu = K.psu(-4.6, -1.5, 0.3);
  K.board(-0.9, -0.9, 3.8, 1.3);
  const res = K.resistor(SC ? 22 : 10000); X.add(res.g, -1.9, 0.2, -0.95); X.tag(res.g, "Резистор R");
  const cap = new X.T.Group(); X.add(cap, -0.6, 0.2, -0.95);
  cap.add(X.cyl(SC ? 0.3 : 0.2, SC ? 0.3 : 0.2, SC ? 0.75 : 0.6, SC ? "#1e3a8a" : "#1f2937", { r: 0.35 }));
  const top = X.cyl(SC ? 0.3 : 0.2, SC ? 0.3 : 0.2, 0.02, "#c3c7ce", { m: 0.8 }); top.position.y = SC ? 0.75 : 0.6; cap.add(top);
  const st = X.box(0.06, SC ? 0.7 : 0.55, 0.02, "#e5e7eb"); st.position.set(0, 0.03, SC ? 0.3 : 0.2); cap.add(st);
  X.tag(cap, SC ? "Суперконденсатор (EDLC) 2.7 В" : "Электролит конденсатор C");
  const sw = new X.T.Group(); X.add(sw, 0.45, 0.2, -0.95); sw.add(X.box(0.4, 0.12, 0.25, "#374151"));
  const lev = X.cyl(0.03, 0.03, 0.3, "#e5e7eb", { m: 0.8 }); lev.position.y = 0.1; sw.add(lev);
  X.tag(sw, "Сэлгүүр — дарж цэнэглэх/цэнэг алдах", () => go(ph === "chg" ? "dis" : "chg"));
  const led = K.led("#22c55e", { s: 1.3 }); X.add(led.g, -1.2, 0.2, -0.6); X.tag(led.g, "LED — гүйдэл урсахад асна");
  const vm = K.dmm(2.4, -1.5, -0.15, { label: "ВОЛЬТМЕТР", dial: 0.9 }), am = K.dmm(4.1, -1.3, -0.32, { label: "АМПЕРМЕТР", jack: "A", dial: -0.5 });
  const tm = X.device({ w: 2.0, h: 1.0, d: 1.1, label: "Секундомер", labelY: 0.14, screen: { w: 1.5, h: 0.42, y: 0.72 } }); X.add(tm.g, 1.9, 0, 1.3, -0.1); X.tag(tm.g, "Электрон секундомер");
  const l1 = K.link(psu.pos, [-2.25, 0.24, -0.7], "#dc2626", { sag: 0.3 }), l2 = K.link([0.45, 0.3, -0.8], psu.neg, "#1f2937", { sag: 0.3 });
  K.cable(vm.jR, [-0.75, 0.3, -0.7], "#f97316", { sag: 0.2 }); K.cable(vm.jB, [-0.4, 0.3, -0.7], "#334155", { sag: 0.2 }); K.cable(am.jR, [0.2, 0.3, -1.2], "#ef4444", { sag: 0.2 }); K.cable(am.jB, [0.6, 0.3, -1.2], "#111827", { sag: 0.2 });
  const lbl = X.label("", [-0.9, 1.7, -0.9], { cls: "big" }); X.label(SC ? "Суперконденсатор" : "RC хэлхээ", [-0.6, 1.25, -0.95]);
  let ph = "idle", V = 0, I = 0, t = 0, nextRow = 0, nRow = 0, runs = [], V0 = 0, tau63 = null, lastPlot = -1;
  const R = () => +X.p.R, C = () => +X.p.C * (SC ? 1 : 1e-6), U = () => X.p.U, tau = () => (R() + (SC ? ESR : 0)) * C();
  function go(p) { ph = p; t = 0; nextRow = 0; nRow = 0; V0 = V; tau63 = null; lastPlot = -1; X.plotClear(); X.chartCfg({ lines: [{ y: p === "chg" ? V0 + (U() - V0) * 0.632 : V0 * 0.368, n: p === "chg" ? "63.2%" : "36.8%", c: "#e11d48" }] }); X.step(p === "chg" ? 1 : 3); X.act("chg", { on: p === "chg" }); X.act("dis", { on: p === "dis" }); lev.rotation.z = p === "chg" ? 0.5 : -0.5; }
  const row = () => { X.row([ph === "chg" ? "цэнэглэх" : ph === "dis" ? "цэнэг алдах" : "—", +t.toFixed(SC ? 0 : 2), +(V + X.noise(0.003)).toFixed(3), +(I * 1000).toFixed(SC ? 1 : 3), +(0.5 * C() * V * V).toFixed(SC ? 2 : 5)]); X.step(2); };
  const tk = every(8);
  return {
    title: SC ? "Суперконденсатор: багтаамж, энерги, ESR" : "Конденсаторыг цэнэглэх ба цэнэг алдуулах (RC хэлхээ)",
    goal: SC ? "Суперконденсаторыг резистороор цэнэглэж, цэнэг алдуулан V(t) муруйгаас багтаамж C, хуримтлагдсан энерги E = ½CV², дотоод эсэргүүцэл (ESR)-ийг тодорхойлох." : "RC хэлхээний V(t) муруйг хэмжиж, хугацааны тогтмол τ = RC-г туршилтаар тодорхойлон онолтой харьцуулах.",
    kit: ["Тэжээлийн блок", SC ? "Суперконденсатор 1–10 Ф, 2.7 В" : "Электролит конденсатор 100–1000 мкФ", SC ? "Резистор 10–47 Ом (5 Вт)" : "Резистор 10–47 кОм", "Сэлгүүр, LED", "Вольтметр, амперметр", "Секундомер", "Туршилтын самбар"],
    theory: `<p>Цэнэглэх: <b>V(t) = U(1 − e<sup>−t/τ</sup>)</b>, цэнэг алдах: <b>V(t) = V₀e<sup>−t/τ</sup></b>, τ = RC. t = τ үед цэнэглэлт 63.2%-д хүрнэ; 5τ-д бараг бүрэн (99.3%).</p><p>Гүйдэл: I = (U − V)/R. Энерги: <b>E = ½CV²</b>.</p>${SC ? "<p>Суперконденсатор (давхар цахилгаан давхаргат, EDLC) нь фарадын багтаамжтай боловч ажлын хүчдэл бага (2.7 В). Эквивалент цуваа эсэргүүцэл (<b>ESR</b>) нь сэлгэх агшинд ΔV = I·ESR үсрэлт үүсгэнэ. Хувийн энерги ~5 Вт·ц/кг — батерейгаас бага, харин чадал өндөр, мөчлөгийн нөөц их. (Симуляцийн хугацаа 20 дахин хурдассан.)</p>" : ""}`,
    safety: SC ? "Суперконденсаторын хүчдэлийг 2.7 В-оос хэтрүүлэхгүй, туйлыг зөв холбоно. Цэнэгтэй үед гаралтыг богино холбож болохгүй — их гүйдэл гарч халана." : "Электролит конденсаторын туйлыг (+/−) зөв холбож, нэрлэсэн хүчдэлээс хэтрүүлэхгүй — буруу холбовол дэлбэрч болзошгүй. Туршилтын дараа конденсаторыг резистороор цэнэг алдуулна.",
    steps: ["Хэлхээг угсарна: тэжээл → R → C; вольтметр C-тэй зэрэгцээ (бэлэн)", "«Цэнэглэх» дарж V(t)-г ажиглана", "Хэмжилт автоматаар (τ/4 тутам) болон «Бүртгэх»-ээр хүснэгтэд орно", "«Цэнэг алдах» дарж унах муруйг хэмжинэ", "63.2% (36.8%)-д хүрэх хугацаагаар τ-г олж RC-тэй харьцуулна", "R, C-г өөрчилж τ хэрхэн өөрчлөгдөхийг шалгана"],
    params: SC ? [{ k: "R", n: "Резистор R", opts: [["10", "10 Ом"], ["22", "22 Ом"], ["47", "47 Ом"]], v: "22" }, { k: "C", n: "Багтаамж C", opts: [["1", "1 Ф"], ["5", "5 Ф"], ["10", "10 Ф"]], v: "5" }, { k: "U", n: "Цэнэглэх хүчдэл U", u: "В", min: 1, max: 2.7, step: 0.1, v: 2.5 }]
      : [{ k: "R", n: "Резистор R", opts: [["10000", "10 кОм"], ["22000", "22 кОм"], ["47000", "47 кОм"]], v: "10000" }, { k: "C", n: "Багтаамж C", opts: [["100", "100 мкФ"], ["470", "470 мкФ"], ["1000", "1000 мкФ"]], v: "470" }, { k: "U", n: "Тэжээлийн хүчдэл U", u: "В", min: 3, max: 12, step: 0.5, v: 9 }],
    actions: [{ k: "chg", n: "Цэнэглэх", pri: true, icon: "bolt" }, { k: "dis", n: "Цэнэг алдах", icon: "minus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "V, В", type: "line" }, cols: ["Үе шат", "t, с", "V, В", "I, мА", "E, Ж"],
    view: { pos: [-0.2, 6.2, 11.2], target: [-0.3, 0.5, 0] },
    reset() { V = 0; I = 0; ph = "idle"; t = 0; runs = []; X.plotClear(); X.result(null); X.step(0); res.setR(R()); X.act("chg", { on: false }); X.act("dis", { on: false }); },
    onParam(k) { if (k === "R") res.setR(R()); },
    onAction(k) { if (k === "chg" || k === "dis") go(k); else row(); },
    tick(dt) {
      const sdt = dt * TS, Rt = R() + (SC ? ESR : 0);
      if (ph === "chg") { I = (U() - V) / Rt; V += I / C() * sdt; } else if (ph === "dis") { I = -V / Rt; V += I / C() * sdt; } else I = 0;
      V = clamp(V, 0, 13);
      if (ph !== "idle") {
        t += sdt;
        if (t - lastPlot > tau() / 60) { lastPlot = t; X.plot(0, +t.toFixed(3), +V.toFixed(4)); }
        if (t >= nextRow && nRow < 16) { nextRow += tau() / 4; nRow++; row(); }
        const tgt = ph === "chg" ? V0 + (U() - V0) * 0.632 : V0 * 0.368;
        if (tau63 == null && (ph === "chg" ? V >= tgt : V <= tgt) && Math.abs(ph === "chg" ? U() - V0 : V0) > 0.5) {
          tau63 = t * (1 + X.noise(0.01)); const th = tau(), err = (tau63 - th) / th * 100, Cm = tau63 / R(); X.step(4);
          X.result(`${ph === "chg" ? "63.2%" : "36.8%"}-д хүрсэн хугацаа: τ = <b>${tau63.toFixed(SC ? 1 : 2)} с</b>; онолоор RC = ${th.toFixed(SC ? 1 : 2)} с (зөрүү ${pm(err)}%). ` + (SC ? `Багтаамж C = τ/R = <b>${Cm.toFixed(2)} Ф</b>; ${U().toFixed(1)} В-д хуримтлагдах энерги E = ½CV² = <b>${(0.5 * Cm * U() * U()).toFixed(1)} Ж</b>; ESR ≈ ${ESR} Ом (сэлгэх агшны ΔV = I·ESR).` : `C = τ/R = ${(Cm * 1e6).toFixed(0)} мкФ.`));
          runs.push(tau63); if (runs.length > 1) X.step(5);
        }
        if (t > 8 * tau()) ph = "idle";
      }
      led.set(Math.min(1, Math.abs(I) / (U() / Rt) * 1.2)); const sp = Math.abs(I) > 1e-9 ? 0.4 + 4 * Math.abs(I) * Rt / U() : 0; l1.set(ph === "chg" ? sp : 0); l2.set(ph === "chg" ? sp : 0);
      if (tk(dt)) { psu.set(U(), ph === "chg" ? I : 0, "CV", true); vm.set((V + (SC && ph !== "idle" ? I * ESR : 0)).toFixed(3), "V", "DC"); am.set(SC ? (I * 1000).toFixed(1) : (I * 1e6).toFixed(0), SC ? "mA" : "µA", "DC"); tm.scr.set([t.toFixed(SC ? 0 : 2) + " с"]); lbl.set(`V = ${V.toFixed(2)} В`); }
    },
    read: () => [["V(C)", V.toFixed(3), "В"], ["Гүйдэл", SC ? (I * 1000).toFixed(1) : (I * 1e6).toFixed(0), SC ? "мА" : "мкА"], ["t", t.toFixed(SC ? 0 : 2), "с"], ["τ = RC", tau().toFixed(SC ? 1 : 2), "с"], ["E = ½CV²", (0.5 * C() * V * V).toFixed(SC ? 2 : 4), "Ж"]],
    busy: () => ph !== "idle", snap: () => ({ ph, V, t, V0 }), load(s) { if (!s) return; ph = s.ph; V = s.V; t = s.t; V0 = s.V0 || 0; lastPlot = t; },
  };
};

/* ======================= circ.ind — цахилгаан соронзон индукц ======================= */
CIRC.ind = (X, sub, K) => {
  const T = X.T, cx = -1.2, cy = 1.3;
  X.add(X.rbox(3.2, 0.2, 1.8, 0.05, "#2b3340"), cx, 0, 0);
  [-0.9, 0.9].forEach((dx) => X.add(X.box(0.12, 0.75, 1.2, "#475569"), cx + dx, 0.2, 0));
  const bob = X.add(X.cyl(0.42, 0.42, 1.7, "#e5e7eb", { op: 0.35, open: true }), cx + 0.85, cy, 0); bob.rotation.z = Math.PI / 2;
  const coils = []; for (let i = 0; i < 16; i++) { const c = new T.Mesh(new T.TorusGeometry(0.5, 0.05, 8, 28), X.mat("#c2692a", { m: 0.6, r: 0.35 })); c.rotation.y = Math.PI / 2; c.position.set(cx - 0.75 + i * 0.1, cy, 0); X.g.add(c); coils.push(c); }
  X.tag(bob, "Ороомог (N ороодос)");
  const mag = new T.Group(); X.add(mag, cx - 3, cy, 0);
  const mN = X.box(0.9, 0.3, 0.3, "#dc2626"); mN.position.set(0.45, -0.15, 0); mag.add(mN); const mS = X.box(0.9, 0.3, 0.3, "#2563eb"); mS.position.set(-0.45, -0.15, 0); mag.add(mS);
  const tN = X.text("N", { w: 0.3, color: "#ffffff" }); tN.position.set(0.45, 0, 0.16); mag.add(tN); const tS = X.text("S", { w: 0.3, color: "#ffffff" }); tS.position.set(-0.45, 0, 0.16); mag.add(tS);
  X.tag(mag, "Тууз соронз (NdFeB) — дарж хөдөлгөөнийг эхлүүлэх/зогсоох", () => tog());
  const gal = K.gauge({ w: 1.9, h: 1.5, d: 0.8, min: -1, max: 1, unit: "G", label: "Гальванометр", ticks: 4 }); X.add(gal.g, 2.6, 0, -0.9, -0.25); X.tag(gal.g, "Гальванометр (тэг голдоо)");
  const vm = K.dmm(4.6, -0.6, -0.4, { label: "ВОЛЬТМЕТР" });
  const led = K.led("#ef4444", { s: 1.6 }); X.add(led.g, 1.2, 0, 1.2); const led2 = K.led("#22c55e", { s: 1.6 }); X.add(led2.g, 1.6, 0, 1.2); X.tag(led.g, "LED (нэг чиглэл)"); X.tag(led2.g, "LED (эсрэг чиглэл)");
  const gA = K.at(gal.g, [-0.5, 0.2, 0.42]), gB = K.at(gal.g, [0.5, 0.2, 0.42]);
  const la = K.link([cx - 0.75, cy - 0.5, 0.2], gA, "#dc2626", { sag: 0.6 }), lb = K.link(gB, [cx + 0.75, cy - 0.5, 0.2], "#1f2937", { sag: 0.6 });
  K.cable(vm.jR, gA, "#f97316", { sag: 0.2 }); K.cable(vm.jB, gB, "#334155", { sag: 0.2 });
  const lbl = X.label("", [cx, 2.6, 0], { cls: "big" }); X.label("Ороомог", [cx, 2.05, 0]); X.label("Гальванометр", [2.6, 1.8, -0.9]);
  const PHI0 = 4.0e-5, A0 = 0.035; // нэг ороодсыг нэвтрэх хамгийн их урсгал (Вб), соронзны шинж урт (м)
  let run = false, t = 0, emf = 0, pk = 0, data = [], lp = 0, au = null;
  const gen = () => X.p.m === "gen", N = () => +X.p.N;
  function tog(v = !run) { run = v; X.act("run", { on: run, n: run ? "Зогсоох" : "Эхлүүлэх" }); if (run) { X.step(1); pk = 0; } }
  function rec() {
    if (pk <= 0) { X.note("Эхлээд соронзыг хөдөлгөнө үү", true); return; }
    const x = gen() ? X.p.v * 10 : X.p.v, e = pk * (1 + X.noise(0.015)); data.push({ m: X.p.m, N: N(), x, e }); X.row([gen() ? "генератор" : "соронз", N(), +x.toFixed(1), +e.toFixed(1)]); X.step(2);
    const ds = data.filter((d) => d.m === X.p.m && d.N === N()); if (new Set(ds.map((d) => d.x)).size < 3) return;
    const f = X.linfit(ds.map((d) => [d.x, d.e])); if (!f) return; X.step(3); X.step(5); if (new Set(data.filter((d) => d.m === X.p.m).map((d) => d.N)).size > 1) X.step(4);
    X.result(`N = ${N()}: оргил ЦХХ нь ${gen() ? "давтамжтай" : "соронзны хурдтай"} шугаман хамааралтай — налалт <b>${f.a.toFixed(1)} мВ/(${gen() ? "Гц" : "м/с"})</b>, R² = ${f.r2.toFixed(4)}. ε ∝ dΦ/dt (Фарадейн хууль) батлагдлаа${gen() ? `; NBS = ε₀/(2πf) = ${(f.a / TAU).toFixed(2)} мВб` : ""}. Ороодсын тоог 2 дахин нэмэхэд ЦХХ мөн 2 дахин өснө.`);
  }
  const tk = every(8);
  return {
    title: "Цахилгаан соронзон индукц (Фарадейн хууль)",
    goal: "Соронзыг ороомгоор оруулж гаргах болон генераторын горимд индукцийн ЦХХ нь соронзон урсгалын өөрчлөлтийн хурд ба ороодсын тоотой пропорциональ (ε = −N·dΦ/dt) болохыг шалгах.",
    kit: ["Ороомог 200/400/800 ороодос", "Тууз соронз", "Гальванометр (тэг голдоо)", "Вольтметр", "Хос LED (эсрэг чиглэлд)", "Хөтлөгч механизм / эргүүлэгч", "Холбох утас"],
    theory: "<p><b>Фарадейн хууль:</b> ε = −N·dΦ/dt. <b>Ленцийн дүрэм:</b> индукцийн гүйдэл өөрийг нь үүсгэсэн урсгалын өөрчлөлтийг эсэргүүцэх чиглэлтэй — соронз орох, гарахад гальванометрийн зүү эсрэг тийш хазайна.</p><p>Соронз хөдлөхөд ε = −N·(dΦ/dx)·v — оргил утга нь хурд v-тэй шууд пропорциональ.</p><p><b>Генератор:</b> жигд эргэхэд Φ = BS·cos ωt ⇒ ε = NBSω·sin ωt, далайц ε₀ = 2πf·NBS — давтамжтай шууд пропорциональ хувьсах гүйдэл.</p>",
    steps: ["Ороомгийг гальванометр, вольтметртэй холбоно (бэлэн)", "«Эхлүүлэх» дарж соронзыг хөдөлгөнө — зүүний хазайлтын чиглэлийг ажиглана", "Оргил ЦХХ-г «Бүртгэх»-ээр тэмдэглэнэ", "Хурдыг (давтамжийг) өөрчилж 3-аас дээш хэмжилт хийнэ (эсвэл «Автомат цуврал»)", "Ороодсын тоог өөрчилж харьцуулна", "ε оргил – v хамаарлын шугаман чанарыг шалгана"],
    params: [{ k: "m", n: "Горим", opts: [["mag", "Соронз оруулж гаргах"], ["gen", "Генератор (соронз эргэх)"]], v: "mag" }, { k: "N", n: "Ороодсын тоо N", opts: [["200", "200"], ["400", "400"], ["800", "800"]], v: "400" }, { k: "v", n: "Хурд v (генераторт f = 10·v Гц)", u: "м/с", min: 0.1, max: 1.5, step: 0.1, v: 0.5 }],
    actions: [{ k: "run", n: "Эхлүүлэх", pri: true }, { k: "auto", n: "Автомат цуврал", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "ε, мВ", type: "line" }, cols: ["Горим", "N", "v, м/с | f, Гц", "ε оргил, мВ"],
    view: { pos: [0.4, 5.6, 10.6], target: [0.6, 1.0, 0] },
    reset() { tog(false); t = 0; lp = 0; data = []; pk = 0; au = null; X.plotClear(); X.result(null); X.step(0); this.onParam("N"); },
    onParam(k) { coils.forEach((c, i) => (c.visible = i < (N() === 200 ? 6 : N() === 400 ? 11 : 16))); mag.rotation.set(0, 0, 0); pk = 0; if (k === "m") X.plotClear(); },
    onAction(k) { if (k === "run") tog(); else if (k === "rec") rec(); else if (k === "auto") { au = { i: 0, t: 1.6 }; tog(true); X.act("auto", { disabled: true }); } },
    tick(dt) {
      if (au && (au.t += dt) > 1.6) { au.t = 0; if (au.i > 0) rec(); if (au.i >= 5) { au = null; X.act("auto", { disabled: false }); } else { X.setParam("v", [0.3, 0.6, 0.9, 1.2, 1.5][au.i]); pk = 0; au.i++; } }
      if (run) {
        t += dt;
        if (gen()) { const w = TAU * X.p.v * 10; mag.position.x = cx - 1.75; mag.rotation.z = w * t / 6; emf = N() * PHI0 * 0.5 * w * Math.sin(w * t) * 1000; pk = N() * PHI0 * 0.5 * w * 1000; }
        else { const Am = 0.12, w = X.p.v / Am, xm = Am * Math.cos(w * t), vx = -Am * w * Math.sin(w * t), u = xm / A0; // xm — соронзны төв ороомгийн төвөөс (м)
          mag.position.x = cx - 1.2 + xm * 10; emf = -N() * PHI0 * (-3 * u / A0) * Math.pow(1 + u * u, -2.5) * vx * 1000; pk = Math.max(pk, Math.abs(emf)); }
        emf += X.noise(0.3);
        if (t - lp > 0.02) { lp = t; X.plot(0, +t.toFixed(3), +emf.toFixed(2)); }
      } else emf *= Math.exp(-dt * 10);
      gal.set(clamp(emf / (pk || 50), -1, 1) * 0.9, dt); led.set(clamp(emf / 150, 0, 1)); led2.set(clamp(-emf / 150, 0, 1)); la.set(emf / 40); lb.set(emf / 40);
      if (tk(dt)) { vm.set(emf.toFixed(1), "mV", gen() ? "AC" : "DC"); lbl.set(`ε = ${emf.toFixed(0)} мВ`); }
    },
    read: () => [["ЦХХ ε", emf.toFixed(1), "мВ"], ["Оргил ε", pk.toFixed(1), "мВ"], ["N", String(N())], [gen() ? "Давтамж" : "Хурд", gen() ? (X.p.v * 10).toFixed(0) : X.p.v.toFixed(1), gen() ? "Гц" : "м/с"]],
    busy: () => run, snap: () => ({ run, data: data.slice(-30) }), load(s) { if (!s) return; tog(!!s.run); data = s.data || []; },
  };
};

/* ======================= circ.diode — диодын шууд I–V характеристик ======================= */
CIRC.diode = (X, sub, K) => {
  const DT = { si: ["Цахиурын диод (1N4148)", 2e-9, 1.9, 1.12], ge: ["Германийн диод (1N34A)", 2e-6, 1.3, 0.67], red: ["Улаан LED", 1e-18, 2.0, 1.9], blue: ["Цэнхэр LED", 1e-26, 2.2, 2.8] }, RS = 100, kB = 8.617e-5;
  const psu = K.psu(-4.6, -1.5, 0.3); K.board(-1.0, -0.9, 3.8, 1.3);
  const res = K.resistor(100); X.add(res.g, -2.1, 0.2, -0.95); X.tag(res.g, "Хязгаарлах резистор 100 Ом");
  const dio = new X.T.Group(); X.add(dio, -0.6, 0.34, -0.95); const db = X.cyl(0.06, 0.06, 0.3, "#1f2937"); db.rotation.z = Math.PI / 2; db.position.x = 0.15; dio.add(db); const dk = X.cyl(0.062, 0.062, 0.05, "#e5e7eb"); dk.rotation.z = Math.PI / 2; dk.position.x = 0.1; dio.add(dk); const dl = X.cyl(0.008, 0.008, 0.6, "#b8bcc4", { m: 0.85 }); dl.rotation.z = Math.PI / 2; dl.position.x = 0.3; dio.add(dl); X.tag(dio, "Диод (анод → катод)");
  const leds = { red: K.led("#ef4444", { s: 1.8 }), blue: K.led("#3b82f6", { s: 1.8 }) }; for (const k in leds) { X.add(leds[k].g, -0.6, 0.2, -0.95); X.tag(leds[k].g, DT[k][0]); }
  const am = K.dmm(2.3, -1.6, -0.12, { label: "АМПЕРМЕТР", jack: "A", dial: -0.5 }), vm = K.dmm(4.1, -1.4, -0.32, { label: "ВОЛЬТМЕТР", dial: 0.9 });
  const ls = [K.link(psu.pos, am.jR, "#dc2626", { sag: 0.4 }), K.link(am.jB, [-2.4, 0.24, -0.7], "#ef4444", { sag: 0.3 }), K.link([-0.2, 0.24, -0.7], psu.neg, "#1f2937", { sag: 0.3 })];
  K.cable(vm.jR, [-0.85, 0.24, -0.6], "#f97316", { sag: 0.25 }); K.cable(vm.jB, [-0.3, 0.24, -0.6], "#334155", { sag: 0.25 });
  const lbl = X.label("", [-1, 1.5, -0.9], { cls: "big" }); X.label("Диод", [-0.6, 0.95, -0.95]);
  let on = false, Vd = 0, I = 0, rV = 0, rI = 0, sweep = null, data = [];
  const Id = (v) => { const d = DT[X.p.d], Tk = X.p.T + 273.15, Is = d[1] * Math.pow(Tk / 293.15, 3) * Math.exp(d[3] / (d[2] * kB) * (1 / 293.15 - 1 / Tk)); return Is * (Math.exp(v / (d[2] * kB * Tk)) - 1); };
  function solve() { const U = on ? X.p.U : 0; let lo = 0, hi = U; for (let i = 0; i < 48; i++) { const m = (lo + hi) / 2; if (Id(m) > (U - m) / RS) hi = m; else lo = m; } Vd = (lo + hi) / 2; I = (U - Vd) / RS; }
  const meas = () => { rV = Vd * (1 + X.noise(0.001)) + (on ? X.noise(0.0005) : 0); rI = Math.max(0, I * (1 + X.noise(0.002)) + (on ? X.noise(2e-6) : 0)); };
  function tog(v = !on) { on = v; X.act("on", { on, n: on ? "Тэжээл унтраах" : "Тэжээл асаах" }); if (on) X.step(1); }
  function show() { const led = X.p.d === "red" || X.p.d === "blue"; dio.visible = !led; for (const k in leds) leds[k].g.visible = k === X.p.d; X.plotClear(); const p = data.filter((d) => d.d === X.p.d && d.T === X.p.T).map((d) => [d.V, d.I * 1000]).sort((a, b) => a[0] - b[0]); if (p.length) X.plotSet(0, p); X.result(null); analyze(); }
  function rec() { if (!on) { X.note("Эхлээд тэжээлийг асаана уу", true); return; } solve(); meas(); data.push({ d: X.p.d, T: X.p.T, V: rV, I: rI }); X.row([DT[X.p.d][0], X.p.T, +rV.toFixed(3), +(rI * 1000).toFixed(3)]); X.step(2); show(); }
  function analyze() {
    const p = data.filter((d) => d.d === X.p.d && d.T === X.p.T).sort((a, b) => a.V - b.V); if (p.length < 5) return; const k = p.findIndex((d) => d.I >= 1e-3); if (k < 1) return;
    const a = p[k - 1], hi = p[k], V1 = a.V + (hi.V - a.V) * clamp(Math.log(1e-3 / Math.max(a.I, 1e-9)) / Math.log(hi.I / Math.max(a.I, 1e-9)), 0, 1); X.step(3);
    if (new Set(data.map((d) => d.d)).size > 1) X.step(4);
    X.result(`${DT[X.p.d][0]}, ${X.p.T} °C: нээгдэх хүчдэл (I = 1 мА үед) <b>U₀ ≈ ${V1.toFixed(2)} В</b>. ${X.p.d === "si" ? "Цахиурын диодод ≈ 0.6–0.7 В." : X.p.d === "ge" ? "Германид ≈ 0.2–0.3 В — хориотой бүс нарийн (0.67 эВ)." : "LED-ийн U₀ нь фотоны энерги hc/(λe)-тэй ойролцоо — долгионы урт богино байх тусам их."} Температур өсөхөд U₀ ≈ 2 мВ/°C-ээр буурна.`);
  }
  const tk = every(8);
  return {
    title: "Хагас дамжуулагч диодын вольт-ампер характеристик",
    goal: "Si, Ge диод болон LED-ийн шууд чиглэлийн I–U муруйг хэмжиж, нээгдэх хүчдэлийг тодорхойлон харьцуулах; температурын нөлөөг ажиглах.",
    kit: ["Тэжээлийн блок 0–5 В", "Диод: 1N4148 (Si), 1N34A (Ge), улаан ба цэнхэр LED", "Хязгаарлах резистор 100 Ом", "Амперметр, вольтметр", "Туршилтын самбар"],
    theory: "<p><b>Шоклийн тэгшитгэл:</b> I = I<sub>s</sub>(e<sup>U/(nU<sub>T</sub>)</sup> − 1), U<sub>T</sub> = kT/q ≈ 25 мВ (20 °C), n = 1…2.</p><p>p–n шилжилтийн потенциал саадыг давах хүртэл гүйдэл маш бага; <b>нээгдэх хүчдэл</b>: Ge ≈ 0.3 В, Si ≈ 0.6–0.7 В, улаан LED ≈ 1.8 В, цэнхэр LED ≈ 3 В (хориотой бүсийн өргөн E<sub>g</sub>-ээс хамаарна).</p><p>Температур өсөхөд I<sub>s</sub> огцом өсөж, шууд хүчдэл ≈ −2 мВ/°C буурна. Резистор гүйдлийг хязгаарлана: I = (U − U<sub>д</sub>)/R.</p>",
    safety: "Диод, LED-ийг хязгаарлах резисторгүйгээр тэжээлд шууд холбож болохгүй — их гүйдлээр шатна. Туйлыг (анод/катод) зөв холбоно.",
    steps: ["Хэлхээг угсарна: тэжээл → амперметр → R → диод; вольтметр диодтой зэрэгцээ (бэлэн)", "Тэжээлийг асаана", "Хүчдэлийг бага алхмаар нэмж U, I-г бүртгэнэ (эсвэл «Автомат хэмжилт»)", "I–U муруйгаас нээгдэх хүчдэлийг (I = 1 мА) олно", "Өөр диод сонгож харьцуулна"],
    params: [{ k: "d", n: "Диод", opts: Object.entries(DT).map(([k, v]) => [k, v[0]]), v: "si" }, { k: "U", n: "Тэжээлийн хүчдэл U", u: "В", min: 0, max: 5, step: 0.05, v: 1 }, { k: "T", n: "Температур", u: "°C", min: 20, max: 80, step: 10, v: 20 }],
    actions: [{ k: "on", n: "Тэжээл асаах", pri: true, icon: "bolt" }, { k: "sweep", n: "Автомат хэмжилт", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "U диод, В", y: "I, мА", type: "both" }, cols: ["Диод", "T, °C", "U, В", "I, мА"],
    view: { pos: [-0.4, 6.4, 11.4], target: [-0.4, 0.5, 0] },
    reset() { data = []; sweep = null; tog(false); X.step(0); show(); },
    onParam(k) { if (k !== "U") show(); },
    onAction(k) { if (k === "on") tog(); else if (k === "rec") rec(); else { tog(true); sweep = { i: 1, t: 0 }; X.act("sweep", { disabled: true }); } },
    tick(dt) {
      if (sweep && (sweep.t += dt) > 0.2) { sweep.t = 0; X.setParam("U", +(sweep.i * 0.25).toFixed(2)); rec(); if (++sweep.i > 20) { sweep = null; X.act("sweep", { disabled: false }); } }
      solve(); const lv = clamp(I / 0.02, 0, 1); for (const k in leds) leds[k].set(k === X.p.d ? Math.pow(lv, 0.7) : 0); ls.forEach((l) => l.set(I > 1e-5 ? 0.4 + 5 * lv : 0));
      if (tk(dt)) { meas(); psu.set(on ? X.p.U : 0, I, "CV", on); am.set(rI < 0.002 ? (rI * 1e6).toFixed(0) : (rI * 1000).toFixed(2), rI < 0.002 ? "µA" : "mA", "DC"); vm.set(rV.toFixed(3), "V", "DC 2V"); lbl.set(`U = ${rV.toFixed(3)} В · I = ${(rI * 1000).toFixed(2)} мА`); }
    },
    read: () => [["Тэжээл", on ? X.p.U.toFixed(2) : "0", "В"], ["U диод", rV.toFixed(3), "В"], ["Гүйдэл", (rI * 1000).toFixed(3), "мА"], ["Чадал", (rV * rI * 1000).toFixed(2), "мВт"]],
    busy: () => !!sweep, snap: () => ({ on, data: data.slice(-60) }), load(s) { if (!s) return; tog(!!s.on); data = s.data || []; show(); },
  };
};

/* ======================= circ.hall — Холлын эффект ======================= */
CIRC.hall = (X, sub, K) => {
  const SM = { nge: ["n-Ge (сурьмаар хольцолсон)", -1.0e21], pge: ["p-Ge (галлиар хольцолсон)", 6.0e20], nsi: ["n-Si", -4.0e20], unk: ["Үл мэдэгдэх дээж", 2.5e20] }, q = 1.602e-19, TH = 5e-4;
  // цахилгаан соронзон: буулга + хоёр ороомог, завсарт дээж
  X.add(X.rbox(4.2, 0.5, 1.4, 0.06, "#374151", { m: 0.4 }), 0, 0, -0.6);
  [-1, 1].forEach((s) => { X.add(X.box(0.7, 2.2, 1.2, "#4b5563", { m: 0.4 }), s * 1.75, 0.5, -0.6); const pole = X.add(X.cyl(0.42, 0.42, 1.25, "#6b7280", { m: 0.6 }), s * 1.4, 2.0, -0.6); pole.rotation.z = s * Math.PI / 2; const c = X.add(X.cyl(0.72, 0.72, 0.85, "#b45f24", { m: 0.5, r: 0.4 }), s * 1.3, 2.0, -0.6); c.rotation.z = s * Math.PI / 2; X.tag(c, "Цахилгаан соронзны ороомог"); });
  const pcb = X.add(X.box(0.04, 1.9, 0.7, "#166534"), 0, 1.55, -0.6); const chip = X.add(X.box(0.05, 0.5, 0.36, "#9ca3af", { m: 0.7, r: 0.3 }), 0, 1.75, -0.6); X.tag(chip, "Холлын дээж (хагас дамжуулагч хавтан, t = 0.5 мм)"); X.tag(pcb, "Дээжийн баригч хавтан");
  const fl = [0.15, -0.15].map((dy) => K.flow([[-0.75, 2.0 + dy, -0.6], [0, 2.0 + dy, -0.6], [0.75, 2.0 + dy, -0.6]], { c: "#60a5fa", n: 6, r: 0.035 }));
  const cs = K.psu(-4.9, -1.2, 0.35, { label: "Гүйдлийн эх үүсвэр", tag: "Дээжийн гүйдлийн эх үүсвэр (мА)" }), mp = K.psu(-4.6, 1.4, 0.2, { label: "Соронзны тэжээл", tag: "Цахилгаан соронзны тэжээл" });
  const vm = K.dmm(3.4, -0.4, -0.3, { label: "V_H (мВ)", dial: 0.9, tag: "Милливольтметр — Холлын хүчдэл" });
  const tm = X.device({ w: 2.0, h: 1.1, d: 1.2, label: "Тесламетр", labelY: 0.15, screen: { w: 1.5, h: 0.45, y: 0.78 } }); X.add(tm.g, 4.6, 0, 1.2, -0.4); X.tag(tm.g, "Тесламетр (соронзон индукц B)");
  const li = K.link(cs.pos, [0.02, 3.4, -0.45], "#dc2626", { sag: 1.2 }); K.cable([0.02, 3.4, -0.75], cs.neg, "#1f2937", { sag: 1.4 }); K.cable(vm.jR, [0.04, 3.2, -0.3], "#f97316", { sag: 1.0 }); K.cable(vm.jB, [0.04, 3.2, -0.9], "#334155", { sag: 1.2, dz: 0.8 }); K.cable(mp.pos, [-1.3, 1.3, 0], "#ef4444", { sag: 0.6 }); K.cable(mp.neg, [1.3, 1.3, 0], "#111827", { sag: 0.9 });
  const lbl = X.label("", [0, 4.1, -0.6], { cls: "big" }); X.label("Цахилгаан соронзон", [1.6, 2.95, -0.6]);
  let VH = 0, rV = 0, sweep = null, data = [];
  const calc = () => { VH = (X.p.I / 1000) * X.p.B / (SM[X.p.s][1] * q * TH) * 1000 + 0.35 * X.p.I / 10; }; // мВ; + контактын тэгш бус байрлалын омын шилжилт
  function show() { X.plotClear(); const p = data.filter((d) => d.s === X.p.s && d.I === X.p.I).map((d) => [d.B, d.V]).sort((a, b) => a[0] - b[0]); if (p.length) X.plotSet(0, p); X.result(null);
    if (new Set(p.map((d) => d[0])).size < 4) return; const f = X.linfit(p); if (!f) return; const RH = f.a / 1000 * TH / (X.p.I / 1000), n = 1 / (Math.abs(RH) * q), ref = Math.abs(SM[X.p.s][1]); X.step(3); X.step(4);
    X.result(`V<sub>H</sub>–B налалт ${f.a.toFixed(1)} мВ/Тл → Холлын тогтмол R<sub>H</sub> = k·t/I = <b>${RH.toExponential(2)} м³/Кл</b>; цэнэг зөөгчийн нягт n = 1/(|R<sub>H</sub>|q) = <b>${n.toExponential(2)} м⁻³</b>${X.p.s === "unk" ? "" : ` (жинхэнэ ${ref.toExponential(1)}, алдаа ${pm((n - ref) / ref * 100)}%)`}. Тэмдэг ${RH < 0 ? "сөрөг → <b>n төрөл</b> (электрон)" : "эерэг → <b>p төрөл</b> (нүх)"}. R² = ${f.r2.toFixed(4)}.`); }
  function rec() { calc(); const v = VH * (1 + X.noise(0.006)) + X.noise(0.05); data.push({ s: X.p.s, I: X.p.I, B: X.p.B, V: v }); X.row([SM[X.p.s][0], X.p.I, +X.p.B.toFixed(2), +v.toFixed(2)]); X.step(2); show(); }
  const tk = every(8);
  return {
    title: "Холлын эффект: цэнэг зөөгчийн нягт ба төрөл",
    goal: "Хагас дамжуулагч хавтангийн Холлын хүчдэл соронзон индукц ба гүйдлээс хэрхэн хамаарахыг хэмжиж, Холлын тогтмол, цэнэг зөөгчийн нягт, дамжууллын төрлийг (n/p) тодорхойлох.",
    kit: ["Цахилгаан соронзон (буулга, 2 ороомог)", "Холлын дээж: n-Ge, p-Ge, n-Si (t = 0.5 мм)", "Тогтмол гүйдлийн эх үүсвэр 0–30 мА", "Милливольтметр", "Тесламетр", "Соронзны тэжээл"],
    theory: "<p>Гүйдэлтэй хавтанг соронзон оронд хөндлөн байрлуулахад Лоренцын хүч F = qvB цэнэг зөөгчдийг нэг ирмэг рүү хазайлгаж, хөндлөн <b>Холлын хүчдэл</b> үүснэ:</p><p><b>V<sub>H</sub> = I·B / (n·q·t) = R<sub>H</sub>·I·B / t</b>, R<sub>H</sub> = 1/(nq).</p><p>V<sub>H</sub>-ийн тэмдэг нь зөөгчийн тэмдгийг заана: электрон (n төрөл) — сөрөг, нүх (p төрөл) — эерэг. Металлд n ~ 10²⁸ м⁻³ тул V<sub>H</sub> маш бага; хагас дамжуулагчид n ~ 10²⁰–10²² м⁻³ тул мВ-оор хэмжигдэнэ. B = 0 үеийн үлдэгдэл хүчдэл нь контактын тэгш бус байрлалаас үүснэ (налалтад нөлөөлөхгүй).</p>",
    safety: "Дээжийн гүйдлийг 30 мА-аас хэтрүүлэхгүй (халж гэмтэнэ). Хүчтэй соронзны ойролцоо төмөр багаж, цаг, карт бүү ойртуул. Ороомгийн гүйдлийг аажим бууруулж унтраана.",
    steps: ["Дээжийг соронзны завсарт хавтгайгаар нь оронд перпендикуляр байрлуулна (бэлэн)", "Дээжийн гүйдэл I-г тогтооно (бэлэн)", "B-г алхамчлан өөрчилж V_H-г бүртгэнэ (эсвэл «Автомат хэмжилт»)", "V_H–B шулууны налалтаас R_H, n-г тооцоолно", "Тэмдгээр дамжууллын төрлийг тогтооно", "Өөр дээжтэй харьцуулна"],
    params: [{ k: "s", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "nge" }, { k: "I", n: "Дээжийн гүйдэл I", u: "мА", min: 5, max: 30, step: 5, v: 20 }, { k: "B", n: "Соронзон индукц B", u: "Тл", min: 0, max: 0.5, step: 0.05, v: 0.2 }],
    actions: [{ k: "sweep", n: "Автомат хэмжилт", pri: true, icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "B, Тл", y: "V_H, мВ", type: "scatter", fit: true, xr: [0, 0.5] }, cols: ["Дээж", "I, мА", "B, Тл", "V_H, мВ"],
    view: { pos: [0.6, 6.4, 11.6], target: [-0.2, 1.3, 0] },
    reset() { data = []; sweep = null; X.step(0); X.step(1); show(); calc(); },
    onParam(k) { if (k !== "B") { show(); if (new Set(data.map((d) => d.s)).size > 1) X.step(5); } },
    onAction(k) { if (k === "rec") rec(); else { sweep = { i: 0, t: 0 }; X.act("sweep", { disabled: true }); } },
    tick(dt) {
      if (sweep && (sweep.t += dt) > 0.3) { sweep.t = 0; X.setParam("B", +(sweep.i * 0.05).toFixed(2)); rec(); if (++sweep.i > 10) { sweep = null; X.act("sweep", { disabled: false }); } }
      calc(); fl.forEach((f) => f.set(X.p.B * 6)); li.set(X.p.I / 10);
      if (tk(dt)) { rV = VH * (1 + X.noise(0.004)) + X.noise(0.04); cs.set(1.2 * X.p.I / 10, X.p.I / 1000, "CC", true); mp.set(X.p.B * 24, X.p.B * 6, "CV", true); vm.set(rV.toFixed(2), "mV", "DC 200m"); tm.scr.set([(X.p.B * 1000).toFixed(0) + " мТл"]); lbl.set(`V_H = ${rV.toFixed(1)} мВ`); }
    },
    read: () => [["V_H", rV.toFixed(2), "мВ"], ["B", (X.p.B * 1000).toFixed(0), "мТл"], ["I", String(X.p.I), "мА"], ["Тэмдэг", rV < -0.5 ? "сөрөг" : rV > 0.5 ? "эерэг" : "≈ 0"]],
    busy: () => !!sweep, snap: () => ({ data: data.slice(-60) }), load(s) { if (!s) return; data = s.data || []; show(); },
  };
};

/* ======================= circ.solar — нарны зайн I–V, P–V муруй ======================= */
CIRC.solar = (X, sub, K) => {
  const T = X.T, NS = 6, AREA = 0.012, ISC0 = 0.70, VOC0 = 3.66, NID = 1.3, RSER = 0.15, kq = 8.617e-5;
  const st = X.stand(6.2); X.add(st.g, -4.6, 0, -0.8); const lampG = new T.Group(); lampG.position.set(-3.2, 5.2, -0.6); lampG.rotation.z = -0.75; X.g.add(lampG);
  const arm = X.add(X.cyl(0.04, 0.04, 2.6, "#c7ccd4", { m: 0.85 }), -5.65, 5.6, -1.35); arm.rotation.z = -Math.PI / 2; arm.rotation.y = -0.3;
  lampG.add(X.cyl(0.25, 0.7, 0.8, "#374151", { m: 0.5, open: true, side: 2 })); const bl = new T.Mesh(new T.SphereGeometry(0.28, 16, 12), K.emMat("#fff3c4", 1)); bl.position.y = 0.15; lampG.add(bl);
  const halo = K.halo("#ffe9a8", 3.2); halo.position.y = 0.1; lampG.add(halo); X.tag(lampG, "Галоген чийдэн — нарны гэрлийн загвар");
  const cone = new T.Mesh(new T.ConeGeometry(2.3, 5.2, 24, 1, true), K.glowMat("#ffe9a8", 0.08)); cone.position.set(-1.43, 3.3, -0.5); cone.rotation.z = -0.75 + Math.PI; cone.renderOrder = 6; X.g.add(cone);
  const pan = new T.Group(); X.add(pan, 0.3, 0, -0.4); const tilt = new T.Group(); tilt.position.y = 0.9; tilt.rotation.z = 0.5; pan.add(tilt);
  const ptx = K.tex(512, 340, (c) => { c.fillStyle = "#dfe5ec"; c.fillRect(0, 0, 512, 340); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = 14 + i * 164, y = 14 + j * 160; c.fillStyle = "#12235a"; c.fillRect(x, y, 156, 152); c.strokeStyle = "#c9d2e0"; c.lineWidth = 2; for (let k = 1; k < 3; k++) { c.beginPath(); c.moveTo(x + k * 52, y); c.lineTo(x + k * 52, y + 152); c.stroke(); } c.strokeStyle = "rgba(200,210,230,.35)"; c.lineWidth = 1; for (let k = 1; k < 12; k++) { c.beginPath(); c.moveTo(x, y + k * 12.6); c.lineTo(x + 156, y + k * 12.6); c.stroke(); } } });
  tilt.add(X.rbox(3.0, 0.1, 2.0, 0.04, "#aab3bf", { m: 0.6 })); const pf = K.plane(2.9, 1.92, ptx.tex, { basic: false, r: 0.25 }); pf.rotation.x = -Math.PI / 2; pf.position.y = 0.105; tilt.add(pf);
  const leg = X.box(0.1, 1.6, 1.2, "#6b7280"); leg.position.set(0.9, 0, 0); pan.add(leg); pan.add(X.rbox(2.8, 0.1, 1.8, 0.03, "#374151")); X.tag(pan, "Нарны зайн модуль (6 моно-Si эс, 120 см²)");
  const load = X.device({ w: 2.2, h: 1.3, d: 1.5, label: "Ачаалал", labelY: 0.15, screen: { w: 1.6, h: 0.45, y: 0.95 }, knobs: [[0, 0.45]] }); X.add(load.g, 2.9, 0, 1.5, -0.2); X.tag(load.g, "Хувьсах ачаалал (реостат)");
  const am = K.dmm(3.6, -1.4, -0.25, { label: "АМПЕРМЕТР", jack: "A", dial: -0.5 }), vm = K.dmm(5.2, -1.0, -0.45, { label: "ВОЛЬТМЕТР", dial: 0.9 });
  const pyr = X.device({ w: 1.9, h: 1.0, d: 1.0, label: "Пиранометр", labelY: 0.13, screen: { w: 1.5, h: 0.4, y: 0.72 } }); X.add(pyr.g, -1.6, 0, 1.8, 0.2); X.tag(pyr.g, "Пиранометр — гэрлийн эрчим (Вт/м²), эсийн температур");
  const ls = [K.link([1.7, 0.15, 0.2], am.jR, "#dc2626", { sag: 0.3 }), K.link(am.jB, K.at(load.g, [0.7, 0.3, 0.78]), "#ef4444", { sag: 0.3 }), K.link(K.at(load.g, [-0.7, 0.3, 0.78]), [1.5, 0.15, 0.5], "#1f2937", { sag: 0.3 })];
  K.cable(vm.jR, [1.7, 0.15, 0.0], "#f97316", { sag: 0.3 }); K.cable(vm.jB, [1.7, 0.15, -0.3], "#334155", { sag: 0.3 });
  const lbl = X.label("", [0.3, 2.9, -0.4], { cls: "big" }); X.label("Чийдэн", [-3.0, 6.3, -0.6]);
  let V = 0, I = 0, rV = 0, rI = 0, sweep = null, data = [];
  const Rl = () => Math.pow(10, X.p.lr);
  const prm = () => { const Tk = X.p.T + 273.15, dT = X.p.T - 25, G = X.p.G / 1000, Isc = ISC0 * G * (1 + 0.0005 * dT), nv = NID * NS * kq * Tk, Voc = VOC0 - 0.0022 * NS * dT + nv * Math.log(Math.max(G, 0.01)); return { Isc, nv, Voc, I0: Isc / (Math.exp(Voc / nv) - 1) }; };
  const Iof = (v, P) => { let i = P.Isc; for (let k = 0; k < 30; k++) i = 0.5 * i + 0.5 * (P.Isc - P.I0 * (Math.exp((v + i * RSER) / P.nv) - 1)); return i; };
  function solve() { const P = prm(), R = Rl(); let lo = 0, hi = P.Voc * 1.02; for (let k = 0; k < 44; k++) { const m = (lo + hi) / 2; if (Iof(m, P) > m / R) lo = m; else hi = m; } V = (lo + hi) / 2; I = V / R; }
  function show() { const ds = data.filter((d) => d.G === X.p.G && d.T === X.p.T).sort((a, b) => a.V - b.V); X.plotSet(0, ds.map((d) => [d.V, d.I])); X.plotSet(1, ds.map((d) => [d.V, d.V * d.I])); X.result(null); X.chartCfg({ lines: [] }); if (ds.length < 8) return;
    const m = ds.reduce((a, b) => (b.V * b.I > a.V * a.I ? b : a)), Isc = Math.max(...ds.map((d) => d.I)), Voc = Math.max(...ds.map((d) => d.V)), Pm = m.V * m.I, FF = Pm / (Isc * Voc), eta = Pm / (X.p.G * AREA) * 100; X.step(3); X.step(4);
    X.chartCfg({ lines: [{ x: m.V, n: "MPP", c: "#16a34a" }] });
    X.result(`G = ${X.p.G} Вт/м², T = ${X.p.T} °C: I<sub>БХ</sub> ≈ ${Isc.toFixed(3)} А, U<sub>ХЯ</sub> ≈ ${Voc.toFixed(2)} В. Хамгийн их чадлын цэг (MPP): <b>P<sub>max</sub> = ${Pm.toFixed(2)} Вт</b> (U = ${m.V.toFixed(2)} В, I = ${m.I.toFixed(3)} А). Дүүргэлтийн коэффициент <b>FF = ${FF.toFixed(2)}</b>; ашигт үйлийн коэффициент η = P<sub>max</sub>/(G·S) = <b>${eta.toFixed(1)}%</b>.`); }
  function rec() { solve(); const d = { G: X.p.G, T: X.p.T, V: V * (1 + X.noise(0.002)), I: I * (1 + X.noise(0.003)) }; data.push(d); X.row([X.p.G, X.p.T, +Rl().toPrecision(3), +d.V.toFixed(3), +d.I.toFixed(4), +(d.V * d.I).toFixed(3)]); X.step(2); show(); }
  const tk = every(8);
  return {
    title: "Нарны зайн I–V ба P–V характеристик",
    goal: "Нарны зайн модулийн ачааллыг өөрчилж I–V, P–V муруйг байгуулан хамгийн их чадлын цэг (MPP), дүүргэлтийн коэффициент, ашигт үйлийн коэффициентийг тодорхойлох; гэрлийн эрчим ба температурын нөлөөг судлах.",
    kit: ["Нарны зайн модуль (6 эс, 120 см²)", "Галоген чийдэн штативтай", "Хувьсах ачаалал 0.3–300 Ом", "Амперметр, вольтметр", "Пиранометр, термометр"],
    theory: "<p>Нэг диодын загвар: <b>I = I<sub>ф</sub> − I₀(e<sup>(U + I·R<sub>s</sub>)/(nN·U<sub>T</sub>)</sup> − 1)</b>. Богино холболтын гүйдэл I<sub>БХ</sub> ∝ G (гэрлийн эрчим); хоосон явалтын хүчдэл U<sub>ХЯ</sub> ∝ ln G.</p><p>Чадал P = U·I нь <b>MPP</b> цэгт хамгийн их. <b>FF = P<sub>max</sub>/(U<sub>ХЯ</sub>·I<sub>БХ</sub>)</b> (Si-д 0.70–0.82). <b>η = P<sub>max</sub>/(G·S)</b>.</p><p>Температур өсөхөд U<sub>ХЯ</sub> ≈ −2.2 мВ/°C (эс бүрт) буурч, чадал ≈ −0.4 %/°C буурна — халуун өдөр панелийн гарц багасдаг шалтгаан.</p>",
    safety: "Галоген чийдэн маш халуун — гараар хүрэхгүй, шатамхай зүйлээс хол байлгана. Чийдэн рүү шууд удаан харахгүй.",
    steps: ["Модулийг чийдэнгийн доор байрлуулж, амперметр (цуваа), вольтметр (зэрэгцээ), ачааллыг холбоно (бэлэн)", "Гэрлийн эрчим, температурыг тогтооно (бэлэн)", "Ачааллын эсэргүүцлийг богино холболтоос хоосон явалт хүртэл өөрчилж U, I-г бүртгэнэ (эсвэл «Автомат скан»)", "P = U·I-г тооцож MPP-г олно", "FF ба η-г тодорхойлно", "Эрчим, температурыг өөрчилж муруйг харьцуулна"],
    params: [{ k: "G", n: "Гэрлийн эрчим G", u: "Вт/м²", min: 200, max: 1000, step: 100, v: 1000 }, { k: "T", n: "Эсийн температур", u: "°C", min: 15, max: 75, step: 5, v: 25 }, { k: "lr", n: "Ачааллын эсэргүүцэл R", min: -0.5, max: 2.5, step: 0.05, v: 0.7, fmt: (v) => Math.pow(10, v).toPrecision(3) + " Ом" }],
    actions: [{ k: "sweep", n: "Автомат скан", pri: true, icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "U, В", y: "I, А  ·  P, Вт", type: "both", series: [{ n: "I–V", c: "#2563eb" }, { n: "P–V", c: "#e11d48" }] }, cols: ["G, Вт/м²", "T, °C", "R, Ом", "U, В", "I, А", "P, Вт"],
    view: { pos: [1.2, 7.2, 12.8], target: [0.2, 2.0, 0] },
    reset() { data = []; sweep = null; X.plotClear(); X.result(null); X.step(0); X.step(1); solve(); },
    onParam(k) { if (k !== "lr") { show(); if (new Set(data.map((d) => d.G + "|" + d.T)).size > 1) X.step(5); } },
    onAction(k) { if (k === "rec") rec(); else { sweep = { i: 0, t: 0 }; X.act("sweep", { disabled: true }); } },
    tick(dt) {
      if (sweep && (sweep.t += dt) > 0.14) { sweep.t = 0; X.setParam("lr", +(-0.5 + sweep.i * 0.125).toFixed(3)); rec(); if (++sweep.i > 24) { sweep = null; X.act("sweep", { disabled: false }); } }
      solve(); const g = X.p.G / 1000; bl.material.emissiveIntensity = 0.4 + 2.2 * g; halo.set(0.25 + 0.6 * g); cone.material.opacity = 0.03 + 0.09 * g; ls.forEach((l) => l.set(I > 0.002 ? 0.5 + 6 * I : 0)); load.knobs[0].rotation.y = X.p.lr * 1.5;
      if (tk(dt)) { rV = V * (1 + X.noise(0.001)); rI = I * (1 + X.noise(0.002)); am.set(rI.toFixed(3), "A", "DC"); vm.set(rV.toFixed(3), "V", "DC 20V"); load.scr.set([Rl().toPrecision(3) + " Ом", (rV * rI).toFixed(2) + " Вт"]); pyr.scr.set([X.p.G + " Вт/м²", X.p.T + " °C"]); lbl.set(`P = ${(rV * rI).toFixed(2)} Вт`); }
    },
    read: () => [["U", rV.toFixed(3), "В"], ["I", rI.toFixed(3), "А"], ["P = U·I", (rV * rI).toFixed(3), "Вт"], ["R ачаалал", Rl().toPrecision(3), "Ом"], ["η", (rV * rI / (X.p.G * AREA) * 100).toFixed(1), "%"]],
    busy: () => !!sweep, snap: () => ({ data: data.slice(-80) }), load(s) { if (!s) return; data = s.data || []; show(); },
  };
};
}

/* ======================= circ: osc · logic · xfmr · fcell · bat ======================= */
{
const fmtF = (f) => f >= 1000 ? (f / 1000).toFixed(f >= 1e4 ? 1 : 2) + " кГц" : f.toFixed(f >= 100 ? 0 : 1) + " Гц";
const fmtT = (s) => s >= 1e-3 ? +(s * 1e3).toPrecision(3) + " мс" : +(s * 1e6).toPrecision(3) + " мкс";
const step125 = (x) => { const e = Math.floor(Math.log10(x)), m = x / 10 ** e; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * 10 ** e; };
// sock — төхөөрөмжийн нүүрэн дээрх залгуур/BNC (+z тийш цухуйна)
const sock = (X, g, x, y, z, c, r = 0.07) => { const s = X.cyl(r, r, 0.1, c, { r: 0.35 }); s.rotation.x = Math.PI / 2; s.position.set(x, y, z); g.add(s); return s; };

/* ---------------- circ.osc — функцийн генератор, осциллограф, RC шүүлтүүрийн Боде график ---------------- */
CIRC.osc = (X, sub, K) => {
  const A = 2, VPP = 2 * A; // генераторын гаралт 4 Vpp
  const WN = { sin: "СИНУС", sq: "ТЭГШ ӨНЦӨГТ", tri: "ГУРВАЛЖИН" };
  const CODE = { "1e-8": "103", "1e-7": "104", "0.000001": "105", "1e-6": "105" };

  /* ---- 3D ---- */
  const gen = X.device({ w: 2.7, h: 1.35, d: 1.7, color: "#dfe4ea", label: "Функцийн генератор", labelY: 0.2, screen: { w: 1.55, h: 0.56, x: -0.42, y: 0.92, bg: "#06121f", px: 320 }, knobs: [[0.78, 0.92], [0.42, 0.45], [-0.95, 0.45], [-0.5, 0.45]] });
  X.add(gen.g, -4.6, 0, -1.3, 0.32); sock(X, gen.g, 0.95, 0.45, gen.d / 2, "#c0c6cf", 0.08);
  X.tag(gen.g, "Функцийн генератор (синус, тэгш өнцөгт, гурвалжин · 4 Vpp, 50 Ом)");
  X.tag(gen.knobs[0], "Давтамжийн бариул — дарж ¼ декад нэмэх", () => { let v = X.p.lf + 0.25; if (v > 5.001) v = 1; X.setParam("lf", +v.toFixed(2)); X.step(1); });
  const sco = X.device({ w: 4.4, h: 2.75, d: 1.9, color: "#e7ebf0", label: "Осциллограф", labelY: 0.22, screen: { w: 3.0, h: 2.0, x: -0.55, y: 1.52, bg: "#03100a", px: 640 }, knobs: [[1.5, 2.35], [1.9, 2.35], [1.5, 1.85], [1.9, 1.85], [1.5, 1.35], [1.9, 1.35]] });
  X.add(sco.g, 2.75, 0, -1.35, -0.26);
  sock(X, sco.g, 1.5, 0.75, sco.d / 2, "#facc15", 0.08); sock(X, sco.g, 1.9, 0.75, sco.d / 2, "#22d3ee", 0.08);
  const runM = K.emMat("#22c55e", 2); const run = new X.T.Mesh(new X.T.SphereGeometry(0.05, 10, 8), runM); run.position.set(1.7, 0.4, sco.d / 2 + 0.02); sco.g.add(run);
  X.tag(sco.g, "Хоёр сувагтай дижитал осциллограф (CH1 — оролт, CH2 — конденсатор)");
  K.board(-0.9, 0.75, 3.0, 1.1);
  const res = K.resistor(1000); X.add(res.g, -1.5, 0.2, 0.62); X.tag(res.g, "Резистор R (±1%)");
  const capG = new X.T.Group(); X.add(capG, -0.55, 0.2, 0.62);
  const cbx = X.rbox(0.36, 0.34, 0.17, 0.03, "#d97706", { r: 0.5 }); cbx.position.y = 0.1; capG.add(cbx);
  [-1, 1].forEach((s) => { const l = X.cyl(0.008, 0.008, 0.12, "#b8bcc4", { m: 0.85 }); l.position.x = s * 0.1; capG.add(l); });
  const capT = K.tex(128, 64, null), capP = K.plane(0.3, 0.15, capT.tex, { basic: false }); capP.position.set(0, 0.29, 0.087); capG.add(capP);
  X.tag(capG, "Хальсан конденсатор C");
  K.cable([-1.25, 0.21, 0.62], [-0.65, 0.21, 0.62], "#16a34a", { sag: -0.12, r: 0.018 });
  K.cable([-0.45, 0.21, 0.62], [-0.2, 0.21, 1.15], "#1f2937", { sag: -0.1, r: 0.018 });
  const nIn = [-1.78, 0.22, 0.85], nOut = [-0.95, 0.24, 0.72], nG = [-0.2, 0.22, 1.18];
  const bnc = K.at(gen.g, [0.95, 0.45, gen.d / 2 + 0.1]), c1 = K.at(sco.g, [1.5, 0.75, sco.d / 2 + 0.1]), c2 = K.at(sco.g, [1.9, 0.75, sco.d / 2 + 0.1]);
  K.cable(bnc, nIn, "#dc2626", { sag: 0.3 }); K.cable([bnc[0] + 0.05, bnc[1] - 0.05, bnc[2]], nG, "#111827", { sag: 0.35, dz: 0.5 });
  K.cable(c1, [nIn[0] + 0.04, nIn[1], nIn[2] + 0.06], "#eab308", { sag: 0.3, dz: 0.4 }); K.cable(c2, nOut, "#06b6d4", { sag: 0.25, dz: 0.3 });
  X.label("RC шүүлтүүр", [-0.9, 0.9, 0.75]); const lblF = X.label("", [-4.6, 1.85, -1.3], { cls: "big" });

  /* ---- дохио ---- */
  const R = () => +X.p.R, C = () => +X.p.C, f = () => 10 ** X.p.lf, tau = () => R() * C(), fcT = () => 1 / (TAU * tau());
  const rcKey = () => X.p.R + "|" + X.p.C;
  function out(t) { // [оролт u(t), гаралт y(t)] — тогтвортой горим
    const w = TAU * f(), T0 = 1 / f(), ta = tau();
    if (X.p.wave === "sin") { const wt = w * ta; return [A * Math.sin(w * t), A / Math.sqrt(1 + wt * wt) * Math.sin(w * t - Math.atan(wt))]; }
    if (X.p.wave === "sq") { const ph = ((t % T0) + T0) % T0, h = T0 / 2, Y0 = A * Math.tanh(T0 / (4 * ta)); return ph < h ? [A, A - (A + Y0) * Math.exp(-ph / ta)] : [-A, -A + (A + Y0) * Math.exp(-(ph - h) / ta)]; }
    let u = 0, y = 0;
    for (let n = 1; n <= 31; n += 2) { const an = 8 * A / (Math.PI * Math.PI * n * n) * (((n - 1) / 2) % 2 ? -1 : 1), wt = n * w * ta; u += an * Math.sin(n * w * t); y += an / Math.sqrt(1 + wt * wt) * Math.sin(n * w * t - Math.atan(wt)); }
    return [u, y];
  }
  function U2pp() {
    const wt = TAU * f() * tau();
    if (X.p.wave === "sin") return VPP / Math.sqrt(1 + wt * wt);
    if (X.p.wave === "sq") return 2 * A * Math.tanh(1 / (4 * f() * tau()));
    let mx = 0; for (let i = 0; i < 120; i++) mx = Math.max(mx, out(i / 120 / f())[1]); return 2 * mx;
  }
  let rU1 = VPP, rU2 = 0, rK = 0, rPh = 0, data = [], scan = null, lastG = "";
  function meas() {
    rU1 = VPP * (1 + X.noise(0.003)); rU2 = Math.max(1e-4, U2pp() * (1 + X.noise(0.006)) + X.noise(0.0015));
    rK = 20 * Math.log10(rU2 / rU1); rPh = -Math.atan(TAU * f() * tau()) * 180 / Math.PI + X.noise(0.7);
  }
  function screens() {
    const T0 = 1 / f(), tdiv = step125(2.5 * T0 / 10), span = 10 * tdiv, u2 = U2pp(), v2 = [1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01].find((v) => u2 / v >= 2.5) || 0.01;
    const p1 = [], p2 = [];
    for (let i = 0; i <= 300; i++) { const t = span * i / 300, [u, y] = out(t); p1.push([t, u + X.noise(0.025)]); p2.push([t, y / v2 + X.noise(0.025)]); }
    sco.scr.set((c, W, H) => {
      const top = 34, bot = 42;
      plotOn(c, 8, top, W - 16, H - top - bot, { xr: [0, span], yr: [-4, 4], grid: [10, 8], gridC: "rgba(120,255,170,.16)", frame: "rgba(120,255,170,.5)", traces: [{ pts: p1, c: "#facc15", w: 2.2 }, { pts: p2, c: "#22d3ee", w: 2.2 }] });
      txt(c, "CH1 1 В/дел", 10, 17, 17, "#facc15", "left", 800); txt(c, `CH2 ${v2 >= 1 ? v2 + " В" : Math.round(v2 * 1000) + " мВ"}/дел`, 170, 17, 17, "#22d3ee", "left", 800);
      txt(c, `${fmtT(tdiv)}/дел`, W - 10, 17, 17, "#e5e7eb", "right", 800);
      txt(c, `f = ${fmtF(f())}`, 10, H - 20, 18, "#e5e7eb", "left", 800); txt(c, `CH2 ${rU2.toFixed(rU2 < 1 ? 3 : 2)} Vpp`, W * 0.5, H - 20, 18, "#22d3ee", "center", 800);
      txt(c, X.p.wave === "sin" ? `Δφ = ${rPh.toFixed(0)}°` : `τ = ${fmtT(tau())}`, W - 10, H - 20, 18, "#facc15", "right", 800);
    });
    const gk = X.p.wave + X.p.lf;
    if (gk !== lastG) { lastG = gk; gen.scr.set((c, W, H) => { txt(c, WN[X.p.wave], 12, H * 0.25, H * 0.2, "#7dd3fc", "left", 800); txt(c, fmtF(f()), W - 12, H * 0.52, H * 0.36, "#e0f2fe", "right", 700, MONO); txt(c, "4.00 Vpp · 50 Ом", 12, H * 0.84, H * 0.17, "#7dd3fc", "left", 700); }); }
    lblF.set(`f = ${fmtF(f())} · K = ${rK.toFixed(1)} дБ`);
  }
  function setRC() {
    res.setR(R()); capT.redraw((c) => { c.fillStyle = "#d97706"; c.fillRect(0, 0, 128, 64); txt(c, CODE[String(C())] || "104", 64, 22, 26, "#1f1300", "center", 800); txt(c, "J 63V", 64, 48, 18, "#1f1300", "center", 700); });
  }
  const theoryPts = () => { const pts = []; for (let lf = 1; lf <= 5.001; lf += 0.125) { const wt = TAU * 10 ** lf * tau(); pts.push([+lf.toFixed(3), -10 * Math.log10(1 + wt * wt)]); } return pts; };
  function replot() {
    const ds = data.filter((d) => d.key === rcKey()).sort((a, b) => a.lf - b.lf);
    X.plotClear(); X.plotSet(1, ds.map((d) => [d.lf, d.K])); X.plotSet(2, ds.map((d) => [d.lf, d.ph]));
  }
  function rec() {
    meas(); const sin = X.p.wave === "sin";
    X.row([+f().toPrecision(4), +rU1.toFixed(3), +rU2.toFixed(4), +rK.toFixed(2), sin ? +rPh.toFixed(1) : "—", WN[X.p.wave].toLowerCase()]);
    if (sin) { data = data.filter((d) => !(d.key === rcKey() && Math.abs(d.lf - X.p.lf) < 1e-6)); data.push({ key: rcKey(), lf: +X.p.lf.toFixed(3), K: +rK.toFixed(2), ph: +rPh.toFixed(1) }); replot(); }
    X.step(2); analyze();
  }
  function analyze() {
    const ds = data.filter((d) => d.key === rcKey()).sort((a, b) => a.lf - b.lf); if (ds.length < 5) return;
    let x = null; for (let i = 0; i < ds.length - 1; i++) if (ds[i].K >= -3 && ds[i + 1].K < -3) { x = lerp(ds[i].lf, ds[i + 1].lf, (ds[i].K + 3) / (ds[i].K - ds[i + 1].K)); break; }
    if (x == null) return;
    const fcm = 10 ** x, fct = fcT(), err = (fcm - fct) / fct * 100, hi = ds.filter((d) => d.lf >= x + 0.7), sl = hi.length >= 2 ? X.linfit(hi.map((d) => [d.lf, d.K])) : null;
    X.plotSet(0, theoryPts()); X.chartCfg({ lines: [{ y: -3, n: "−3 дБ", c: "#16a34a" }, { x, n: "f_c", c: "#7c3aed" }] });
    X.step(3); X.step(4);
    X.result(`Боде графикийн −3 дБ цэг: <b>f<sub>c</sub> = ${fmtF(fcm)}</b>; онол f<sub>c</sub> = 1/(2πRC) = ${fmtF(fct)} (зөрүү ${err >= 0 ? "+" : ""}${err.toFixed(1)}%).${sl ? ` f ≫ f<sub>c</sub> мужид налалт <b>${sl.a.toFixed(1)} дБ/декад</b> (онол −20 дБ/декад — нэгдүгээр эрэмбийн шүүлтүүр).` : ""} f<sub>c</sub>-д фазын шилжилт ≈ −45°.`);
  }
  const tk = every(8);
  return {
    title: "Осциллограф ба RC бага давтамжийн шүүлтүүр",
    goal: "Функцийн генератор, осциллограф ашиглан RC бага давтамжийн шүүлтүүрийн давтамжийн характеристик (Боде график)-ийг хэмжиж, огтлолын давтамж f<sub>c</sub> = 1/(2πRC)-г туршилтаар тодорхойлох.",
    kit: ["Функцийн генератор (10 Гц–100 кГц, 4 Vpp)", "Хоёр сувагтай дижитал осциллограф, BNC утас", "Туршилтын самбар (breadboard)", "Резистор 1 кОм, 4.7 кОм, 10 кОм", "Хальсан конденсатор 10 нФ, 100 нФ, 1 мкФ"],
    theory: "<p>RC бага давтамжийн шүүлтүүрийн дамжуулах функц: <b>K = U₂/U₁ = 1/√(1 + (ωRC)²)</b>, фаз <b>φ = −arctg(ωRC)</b>, ω = 2πf.</p><p>Огтлолын давтамж <b>f<sub>c</sub> = 1/(2πRC)</b>: энэ үед K = 1/√2 (−3 дБ), φ = −45°. K(дБ) = 20·lg(U₂/U₁). f ≪ f<sub>c</sub> үед дохио бараг сулрахгүй, f ≫ f<sub>c</sub> үед декад тутам 20 дБ-ээр сулрана.</p><p>Тэгш өнцөгт дохиогоор конденсатор τ = RC хугацааны тогтмолоор экспоненциал цэнэглэгдэж/цэнэг алдаж буйг харна.</p>",
    safety: "Генераторын гаралтыг богино холбохгүй. BNC утасны газардуулгыг (хар хавчаар) нэг цэгт холбоно.",
    steps: ["RC шүүлтүүрийг самбарт угсарч, генераторыг оролтод, CH1-ийг оролтод, CH2-ыг конденсаторт холбоно (бэлэн)", "Генераторын давтамжийг өөрчилж, осциллограф дээр хоёр дохиог харьцуулна", "U₁, U₂-г хэмжиж «Бүртгэх» — 10 Гц–100 кГц мужид олон цэг (эсвэл «Давтамжийн скан»)", "Боде графикаас −3 дБ цэгээр f<sub>c</sub>-г олно", "f<sub>c</sub>-г 1/(2πRC)-тэй харьцуулж, налалтыг (−20 дБ/декад) шалгана", "Тэгш өнцөгт дохиогоор конденсаторын цэнэглэлтийг (τ = RC) ажиглана"],
    params: [
      { k: "lf", n: "Давтамж f", min: 1, max: 5, step: 0.05, v: 3, fmt: (v) => fmtF(10 ** v) },
      { k: "R", n: "Эсэргүүцэл R", opts: [[1000, "1 кОм"], [4700, "4.7 кОм"], [10000, "10 кОм"]], v: 1000 },
      { k: "C", n: "Багтаамж C", opts: [[1e-8, "10 нФ"], [1e-7, "100 нФ"], [1e-6, "1 мкФ"]], v: 1e-7 },
      { k: "wave", n: "Дохионы хэлбэр", opts: [["sin", "Синус"], ["sq", "Тэгш өнцөгт"], ["tri", "Гурвалжин"]], v: "sin" },
    ],
    actions: [{ k: "scan", n: "Давтамжийн скан", pri: true, icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "lg f  (f, Гц)", y: "K, дБ · φ, °", type: "both", xr: [1, 5], yr: [-90, 5], series: [{ n: "Онол K", c: "#cbd5e1" }, { n: "K, дБ", c: "#2563eb" }, { n: "φ, °", c: "#e11d48" }], lines: [{ y: -3, n: "−3 дБ", c: "#16a34a" }] },
    cols: ["f, Гц", "U₁, Vpp", "U₂, Vpp", "K, дБ", "φ, °", "Дохио"],
    view: { pos: [-0.6, 6.6, 11.6], target: [-0.5, 1.0, -0.1] },
    reset() { scan = null; data = []; lastG = ""; X.plotClear(); X.result(null); X.step(0); setRC(); X.chartCfg({ lines: [{ y: -3, n: "−3 дБ", c: "#16a34a" }] }); meas(); screens(); },
    onParam(k) {
      if (k === "lf") X.step(1);
      if (k === "R" || k === "C") { setRC(); X.result(null); X.chartCfg({ lines: [{ y: -3, n: "−3 дБ", c: "#16a34a" }] }); replot(); analyze(); }
      if (k === "wave" && X.p.wave === "sq") X.step(5);
      meas();
    },
    onAction(k) {
      if (k === "scan") { scan = { lf: 1, t: 0.3 }; X.setParam("wave", "sin"); X.act("scan", { disabled: true }); }
      else if (k === "rec") rec();
    },
    tick(dt, t) {
      if (scan && (scan.t += dt) > 0.3) { scan.t = 0; X.setParam("lf", +scan.lf.toFixed(2)); X.step(1); meas(); rec(); scan.lf += 0.2; if (scan.lf > 5.001) { scan = null; X.act("scan", { disabled: false }); } }
      runM.emissiveIntensity = Math.sin(t * 6) > 0 ? 2.2 : 0.3;
      if (tk(dt)) { meas(); screens(); }
    },
    read: () => [["Давтамж f", fmtF(f())], ["U₁ (CH1)", rU1.toFixed(2), "Vpp"], ["U₂ (CH2)", rU2.toFixed(rU2 < 1 ? 3 : 2), "Vpp"], ["K = U₂/U₁", rK.toFixed(1), "дБ"], ["Фаз Δφ", X.p.wave === "sin" ? rPh.toFixed(0) : "—", "°"]],
    busy: () => !!scan,
    snap: () => ({ data: data.slice(-60) }),
    load(s) { if (!s) return; data = s.data || []; replot(); analyze(); },
  };
};

/* ---------------- circ.logic — логик элементүүд, үнэний хүснэгт, хагас нэмэгч ---------------- */
CIRC.logic = (X, sub, K) => {
  const G = {
    and: ["AND (БА)", "74HC08", (a, b) => a & b, "Q = A·B", "зөвхөн A = B = 1 үед 1"],
    or: ["OR (ЭСВЭЛ)", "74HC32", (a, b) => a | b, "Q = A + B", "дор хаяж нэг оролт 1 бол 1"],
    not: ["NOT (ҮГҮЙСГЭЛ)", "74HC04", (a) => 1 - a, "Q = ¬A", "оролтын эсрэг утгыг өгнө"],
    nand: ["NAND (БА-ҮГҮЙ)", "74HC00", (a, b) => 1 - (a & b), "Q = ¬(A·B)", "зөвхөн A = B = 1 үед 0 — бүх нийтийн (universal) элемент"],
    xor: ["XOR (онцгой ЭСВЭЛ)", "74HC86", (a, b) => a ^ b, "Q = A ⊕ B", "оролтууд ялгаатай үед 1"],
    half: ["Хагас нэмэгч", "74HC86 + 74HC08", null, "S = A ⊕ B, C = A·B", "нэг оронтой хоёр тоог нэмнэ"],
  };
  const zc = 0.35, X1 = 0.35, X2 = 1.75, zA = zc - 0.38, zB = zc + 0.38;
  /* ---- 3D ---- */
  const psu = K.psu(-4.1, -1.7, 0.35, { tag: "Тэжээлийн блок — +5.00 В (74HC цуврал)" });
  K.board(0.8, zc, 5.6, 1.7);
  const flat = (str, w, size, color, x, z) => { const t = X.text(str, { w, size, color }); t.rotation.x = -Math.PI / 2; t.position.set(x, 0.205, z); X.g.add(t); return t; };
  const sw = ["A", "B"].map((nm, i) => {
    const g = new X.T.Group(); X.add(g, -1.45, 0.2, i ? zB : zA);
    g.add(X.rbox(0.42, 0.18, 0.3, 0.04, "#1f2937", { r: 0.4 }));
    const pv = new X.T.Group(); pv.position.y = 0.17; g.add(pv);
    pv.add(X.cyl(0.028, 0.04, 0.26, "#e5e7eb", { m: 0.75, r: 0.25 })); const kn = X.sphere(0.05, "#ef4444"); kn.position.y = 0.27; pv.add(kn);
    X.tag(g, `${nm} сэлгүүр — дарж 0 ↔ 1`, () => { X.setParam(nm, !X.p[nm]); X.step(1); });
    flat(nm, 0.22, 64, "#111827", -1.9, i ? zB : zA);
    return pv;
  });
  const inL = [zA, zB].map((z) => { const l = K.led("#22c55e", { s: 0.8 }); X.add(l.g, -0.85, 0.2, z); return l; });
  function chip(x) {
    const g = new X.T.Group(); X.add(g, x, 0.2, zc);
    const b = X.rbox(1.15, 0.14, 0.42, 0.03, "#18181b", { r: 0.4 }); b.position.y = 0.05; g.add(b);
    [-1, 1].forEach((s) => { const p = X.box(1.02, 0.07, 0.05, "#cbd5e1", { m: 0.8, r: 0.3 }); p.position.set(0, 0, s * 0.23); g.add(p); });
    const tx = K.tex(256, 64, null), pl = K.plane(1.0, 0.25, tx.tex, { basic: false, r: 0.6 }); pl.rotation.x = -Math.PI / 2; pl.position.y = 0.192; g.add(pl);
    const nt = X.cyl(0.04, 0.04, 0.005, "#52525b"); nt.position.set(-0.47, 0.19, 0.1); g.add(nt);
    return { g, set(s) { tx.redraw((c) => { c.fillStyle = "#18181b"; c.fillRect(0, 0, 256, 64); txt(c, s, 128, 34, 34, "#d4d4d8", "center", 800); }); } };
  }
  const ic1 = chip(X1), ic2 = chip(X2);
  const outQ = K.led("#ef4444"), outC = K.led("#f59e0b"); X.add(outQ.g, 2.85, 0.2, zc - 0.15); X.add(outC.g, 3.3, 0.2, zc - 0.15);
  [2.85, 3.3].forEach((x) => { const r = K.resistor(330, { len: 0.4 }); X.add(r.g, x, 0.2, zc + 0.42, Math.PI / 2); });
  const tQ = flat("Q", 0.2, 64, "#b91c1c", 2.85, zc - 0.55), tC = flat("C", 0.2, 64, "#b45309", 3.3, zc - 0.55);
  const hQ = K.halo("#ff3b3b", 1.1), hC = K.halo("#ffb020", 1.1); hQ.position.set(2.85, 0.42, zc - 0.15); hC.position.set(3.3, 0.42, zc - 0.15); X.g.add(hQ, hC);
  X.tag(outQ.g, "Гаралтын LED (330 Ом-оор хязгаарласан)"); X.tag(outC.g, "Шилжүүлгийн (C) LED");
  const lblO = X.label("", [1.2, 1.3, zc], { cls: "big" });
  X.label("+5 В", [-4.1, 2.0, -1.7]);
  /* ---- утаснууд ---- */
  let links = [], pw = [];
  const pin = (x, k) => [x - 0.45 + k * 0.15, 0.21, zc + 0.31];
  function wireUp() {
    links.forEach((l) => l.remove());
    const half = X.p.gate === "half", one = X.p.gate === "not", o = { sag: -0.22, r: 0.02, n: 6 };
    links = [K.link([-1.22, 0.21, zA], pin(X1, 0), "#eab308", o)];
    links.push(one ? null : K.link([-1.22, 0.21, zB], pin(X1, 1), "#2563eb", o));
    links.push(K.link(pin(X1, 2), [2.82, 0.21, zc - 0.02], "#16a34a", o));
    if (half) links.push(K.link([-1.22, 0.21, zA + 0.05], pin(X2, 0), "#eab308", { ...o, sag: -0.4 }), K.link([-1.22, 0.21, zB + 0.05], pin(X2, 1), "#2563eb", { ...o, sag: -0.32 }), K.link(pin(X2, 2), [3.27, 0.21, zc - 0.02], "#ea580c", o));
    links = links.filter(Boolean);
  }
  pw = [K.link(psu.pos, [-2.0, 0.21, zc - 0.78], "#dc2626", { sag: 0.3 }), K.link([-2.0, 0.21, zc - 0.62], psu.neg, "#1f2937", { sag: 0.3 })];
  /* ---- логик ---- */
  let a = 0, b = 0, q = 0, cc = 0, Iq = 0, seen = {}, auto = null, tt = 0, tp = 0, rV = 0;
  const half = () => X.p.gate === "half";
  function logic() {
    a = X.p.A ? 1 : 0; b = X.p.B ? 1 : 0;
    if (half()) { q = a ^ b; cc = a & b; } else { q = G[X.p.gate][2](a, b); cc = 0; }
    Iq = 0.0002 + (a + b) * 0.0045 + q * 0.0092 + cc * 0.0092;
  }
  function onGate() {
    const g = G[X.p.gate]; ic1.set(half() ? "74HC86" : g[1]); ic2.set("74HC08"); ic2.g.visible = outC.g.visible = tC.visible = half();
    wireUp(); X.result(null); check();
    X.chartCfg({ series: [{ n: "A", c: "#ca8a04" }, { n: "B", c: "#2563eb" }, { n: half() ? "S" : "Q", c: "#16a34a" }].concat(half() ? [{ n: "C", c: "#ea580c" }] : []) });
  }
  function rec() {
    logic(); const g = X.p.gate, one = g === "not";
    X.row([G[g][0], String(a), one ? "—" : String(b), String(q), half() ? String(cc) : "—", (q ? 4.96 : 0.02).toFixed(2)]);
    (seen[g] ||= new Set()).add(one ? String(a) : a + "" + b); X.step(2); check();
  }
  function check() {
    const g = X.p.gate, need = g === "not" ? 2 : 4, s = seen[g]; if (!s || s.size < need) return;
    X.step(3); if (Object.keys(seen).filter((k) => seen[k].size >= (k === "not" ? 2 : 4)).length >= 2) X.step(4);
    if (half()) { X.step(5); X.result(`Үнэний хүснэгт бүрэн (4/4): <b>Хагас нэмэгч</b> — <b>S = A ⊕ B</b> (XOR, 74HC86), <b>C = A·B</b> (AND, 74HC08). 0+0 = 00, 0+1 = 1+0 = 01, A = B = 1 үед S = 0, C = 1 → <b>1 + 1 = 10₂</b> (аравтын 2).`); return; }
    X.result(`Үнэний хүснэгт бүрэн (${need}/${need}): <b>${G[g][0]}</b> — <b>${G[g][3]}</b>; гаралт ${G[g][4]}. Чип ${G[g][1]} (14 хөлт, +5 В — 14-р, GND — 7-р хөл).`);
  }
  const SEQ = () => X.p.gate === "not" ? [[0, 0], [1, 0]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
  return {
    title: "Дижитал логик элементүүд ба хагас нэмэгч",
    goal: "AND, OR, NOT, NAND, XOR логик элементийн үнэний хүснэгтийг сэлгүүр, LED ашиглан туршилтаар байгуулж, Буль илэрхийллийг тогтоох; XOR ба AND-аас хагас нэмэгч угсарч хоёртын нэмэхийг шалгах.",
    kit: ["Тэжээлийн блок +5 В", "Туршилтын самбар (breadboard)", "74HC00, 74HC04, 74HC08, 74HC32, 74HC86 чипүүд", "Сэлгүүр (2 ш), 10 кОм татах резистор", "LED (улаан, шар, ногоон), 330 Ом резистор", "Холбох утас"],
    theory: "<p>Логик түвшин (74HC, +5 В): <b>0</b> — 0…1.5 В, <b>1</b> — 3.5…5 В.</p><p>AND: Q = A·B · OR: Q = A + B · NOT: Q = ¬A · NAND: Q = ¬(A·B) · XOR: Q = A ⊕ B = A·¬B + ¬A·B.</p><p>NAND (эсвэл NOR) нь <b>бүх нийтийн</b> элемент: зөвхөн NAND-аар бусад бүх элементийг угсарч болно.</p><p><b>Хагас нэмэгч</b>: нийлбэр S = A ⊕ B, шилжүүлэг C = A·B. 1 + 1 = 10₂ (S = 0, C = 1).</p><p>LED-ийн гүйдлийг резистороор хязгаарлана: I = (5 − 2) В / 330 Ом ≈ 9 мА.</p>",
    safety: "Чипийг тэжээл унтраастай үед суулгаж, сугална. Тэжээлийн туйлыг солиход чип эвдэрнэ. CMOS чипийг статик цэнэгээс хамгаална.",
    steps: ["Чипийг самбарт суулгаж, 14-р хөлд +5 В, 7-р хөлд GND холбоно (бэлэн)", "A, B сэлгүүрийг (3D дээр дарж) оролтыг өөрчилнө", "Гаралтын LED-ийг ажиглаж «Бүртгэх» дарна", "Бүх хослолыг шалгаж үнэний хүснэгтийг бөглөнө («Бүх хослол»)", "Өөр элемент (OR, NOT, NAND, XOR) сонгож харьцуулна", "XOR ба AND-аас хагас нэмэгч угсарч 1 + 1 = 10₂-г шалгана"],
    params: [
      { k: "gate", n: "Логик элемент", opts: Object.entries(G).map(([k, v]) => [k, v[0] + (k === "half" ? " (XOR + AND)" : " — " + v[1])]), v: "and" },
      { k: "A", n: "A оролт (сэлгүүр)", bool: true, v: false },
      { k: "B", n: "B оролт (сэлгүүр)", bool: true, v: false },
    ],
    actions: [{ k: "auto", n: "Бүх хослол", pri: true, icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "Логик түвшин", type: "line", yr: [-0.3, 5.8], series: [{ n: "A", c: "#ca8a04" }, { n: "B", c: "#2563eb" }, { n: "Q", c: "#16a34a" }, { n: "C", c: "#ea580c" }] },
    cols: ["Элемент", "A", "B", "Q / S", "C", "U_гар, В"],
    view: { pos: [0.5, 6.8, 8.6], target: [0.5, 0.2, 0.1] },
    reset() { seen = {}; auto = null; tt = 0; tp = 0; X.plotClear(); X.result(null); X.step(0); onGate(); logic(); },
    onParam(k) { if (k === "gate") { onGate(); X.plotClear(); tt = 0; } else X.step(1); logic(); },
    onAction(k) {
      if (k === "auto") { auto = { i: 0, t: 0, ph: 0 }; X.act("auto", { disabled: true }); }
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (auto) {
        auto.t += dt; const s = SEQ();
        if (auto.ph === 0 && auto.t > 0.1) { X.setParam("A", !!s[auto.i][0]); X.setParam("B", !!s[auto.i][1]); X.step(1); auto.ph = 1; }
        else if (auto.ph === 1 && auto.t > 0.55) { rec(); auto.ph = 0; auto.t = 0; if (++auto.i >= s.length) { auto = null; X.act("auto", { disabled: false }); } }
      }
      logic(); tt += dt;
      sw.forEach((pv, i) => { const tg = (i ? b : a) ? -0.5 : 0.5; pv.rotation.z += (tg - pv.rotation.z) * Math.min(1, dt * 14); });
      inL[0].set(a); inL[1].set(X.p.gate === "not" ? 0 : b); outQ.set(q); outC.set(cc); hQ.set(q * 0.75); hC.set(cc * 0.75);
      links.forEach((l, i) => { const on = half() ? [a, b, q, a, b, cc][i] : (X.p.gate === "not" ? [a, q][i] : [a, b, q][i]); l.set(on ? 1.4 : 0); });
      pw.forEach((l) => l.set(0.6 + Iq * 80));
      if ((tp += dt) >= 0.1) { tp = 0; X.plot(0, +tt.toFixed(2), 4.5 + a); if (X.p.gate !== "not") X.plot(1, +tt.toFixed(2), 3 + b); X.plot(2, +tt.toFixed(2), 1.5 + q); if (half()) X.plot(3, +tt.toFixed(2), cc); }
      rV = q ? 4.96 + X.noise(0.01) : 0.02 + Math.abs(X.noise(0.005));
      psu.set(5.0, Iq + Math.abs(X.noise(0.00005)), "CV", true);
      lblO.set(half() ? `A=${a} B=${b} → S=${q} C=${cc}` : `${G[X.p.gate][3].split(" =")[0]} = ${q}`);
    },
    read: () => [["A", String(a)], ["B", X.p.gate === "not" ? "—" : String(b)], [half() ? "S (нийлбэр)" : "Q (гаралт)", `${q} · ${rV.toFixed(2)} В`], half() ? ["C (шилжүүлэг)", String(cc)] : ["Чип", G[X.p.gate][1]], ["Тэжээлийн гүйдэл", (Iq * 1000).toFixed(1), "мА"]],
    busy: () => !!auto,
    snap: () => ({ seen: Object.fromEntries(Object.entries(seen).map(([k, v]) => [k, [...v]])) }),
    load(s) { if (!s) return; seen = {}; for (const [k, v] of Object.entries(s.seen || {})) seen[k] = new Set(v); check(); },
  };
};

/* ---------------- circ.xfmr — трансформатор ---------------- */
CIRC.xfmr = (X, sub, K) => {
  const FREQ = 50, WT = TAU * FREQ, W = 2.6, H = 2.4, t = 0.42, D = 0.55, by = 0.22, KAP = 0.965;
  /* ---- 3D ---- */
  X.add(X.rbox(3.4, 0.22, 1.35, 0.05, "#9a6b3c", { r: 0.7 }), 0, 0, 0);
  const lam = K.tex(64, 64, (c) => { c.fillStyle = "#525a66"; c.fillRect(0, 0, 64, 64); c.fillStyle = "#363c45"; for (let i = 0; i < 64; i += 4) c.fillRect(0, i, 64, 1.4); });
  lam.tex.wrapS = lam.tex.wrapT = X.T.RepeatWrapping; lam.tex.repeat.set(2, 5);
  const cm = new X.T.MeshStandardMaterial({ map: lam.tex, roughness: 0.45, metalness: 0.55 });
  const core = new X.T.Group(); X.add(core, 0, 0, 0);
  [[W, t, 0, by], [W, t, 0, by + H - t]].forEach(([w, h, x, y]) => { const m = X.box(w, h, D, cm); m.position.set(x, y, 0); core.add(m); });
  [-1, 1].forEach((s) => { const m = X.box(t, H - 2 * t, D, cm); m.position.set(s * (W - t) / 2, by + t, 0); core.add(m); });
  X.tag(core, "Ламинатан цахиурт гангийн цөм (U + I хэлбэр) — эргүүлгэн гүйдлийн алдагдлыг багасгана");
  function coil(sx, nm) {
    const g = new X.T.Group(); X.add(g, sx * (W - t) / 2, by + t + 0.02, 0);
    [0, 1.36].forEach((y) => { const fl = X.cyl(0.6, 0.6, 0.06, "#1f2937", { r: 0.5 }); fl.position.y = y; g.add(fl); });
    const tx = K.tex(64, 256, null), m = new X.T.Mesh(new X.T.CylinderGeometry(0.5, 0.5, 1.3, 32, 1, true), new X.T.MeshStandardMaterial({ map: tx.tex, roughness: 0.35, metalness: 0.6 }));
    m.position.y = 0.71; g.add(m);
    [-0.22, 0.22].forEach((x, i) => { const p = X.cyl(0.06, 0.06, 0.2, i ? "#111827" : "#dc2626", { r: 0.4 }); p.position.set(x, 1.42, 0.42); g.add(p); });
    X.tag(g, nm);
    return { g, set(N) { tx.redraw((c) => { c.fillStyle = "#b8642a"; c.fillRect(0, 0, 64, 256); const n = Math.min(90, Math.round(N / 14)); c.fillStyle = "rgba(60,25,5,.55)"; for (let i = 0; i < n; i++) c.fillRect(0, i * 256 / n, 64, Math.max(1, 128 / n)); }); },
      a: K.at(g, [-0.22, 1.62, 0.42]), b: K.at(g, [0.22, 1.62, 0.42]) };
  }
  const c1 = coil(-1, "Анхдагч ороомог N₁ (зэс утас)"), c2 = coil(1, "Хоёрдогч ороомог N₂ (зэс утас)");
  const fz = D / 2 + 0.05, xl = (W - t) / 2, y0 = by + t / 2, y1 = by + H - t / 2;
  const flux = K.flow([[-xl, y0, fz], [0, y0, fz], [xl, y0, fz], [xl, (y0 + y1) / 2, fz], [xl, y1, fz], [0, y1, fz], [-xl, y1, fz], [-xl, (y0 + y1) / 2, fz]], { closed: true, n: 18, c: "#c084fc", r: 0.05 });
  const src = X.device({ w: 2.8, h: 1.6, d: 1.8, color: "#e3e8ee", label: "Хувьсах хүчдэлийн эх үүсвэр", labelY: 0.18, screen: { w: 2.1, h: 0.82, y: 1.07, bg: "#0b1220", px: 400 }, knobs: [[-1.0, 0.47], [-0.55, 0.47]] });
  X.add(src.g, -4.5, 0, -1.3, 0.3); sock(X, src.g, 0.6, 0.47, src.d / 2, "#dc2626"); sock(X, src.g, 1.0, 0.47, src.d / 2, "#111827");
  X.tag(src.g, "Хувьсах хүчдэлийн эх үүсвэр 0–24 В ~50 Гц (U₁, I₁, P₁ хэмжигчтэй)");
  X.tag(src.knobs[0], "U₁ бариул — дарж 2 В нэмэх", () => { X.setParam("U1", X.p.U1 >= 24 ? 2 : Math.min(24, X.p.U1 + 2)); X.step(1); });
  const vm = K.dmm(3.3, -1.7, -0.2, { label: "ВОЛЬТМЕТР ~", tag: "Вольтметр U₂ (хувьсах)" }), am = K.dmm(4.9, -1.45, -0.4, { label: "АМПЕРМЕТР ~", jack: "A", color: "#e8b400", tag: "Амперметр I₂ (хувьсах)" });
  // ачаалал: реостат + чийдэн
  const rh = new X.T.Group(); X.add(rh, 3.9, 0, 1.25);
  [-1.1, 1.1].forEach((x) => { const p = X.box(0.25, 0.95, 0.5, "#374151", { r: 0.5 }); p.position.x = x; rh.add(p); });
  const wtx = K.tex(256, 32, (c) => { c.fillStyle = "#e7e5e4"; c.fillRect(0, 0, 256, 32); c.fillStyle = "#78716c"; for (let i = 0; i < 256; i += 3) c.fillRect(i, 0, 1.4, 32); });
  const tube = new X.T.Mesh(new X.T.CylinderGeometry(0.27, 0.27, 2.0, 24), new X.T.MeshStandardMaterial({ map: wtx.tex, roughness: 0.5, metalness: 0.3 })); tube.rotation.z = Math.PI / 2; tube.position.y = 0.55; rh.add(tube);
  const rod = X.box(2.3, 0.06, 0.06, "#c3c9d1", { m: 0.85 }); rod.position.y = 0.95; rh.add(rod);
  const sld = X.rbox(0.22, 0.24, 0.66, 0.04, "#1f2937"); sld.position.y = 0.76; rh.add(sld);
  X.tag(rh, "Ачааллын реостат (гулсагчтай)");
  const bulb = K.bulb({ s: 1.0 }); X.add(bulb.g, 1.9, 0, 1.75); X.tag(bulb.g, "Ачааллын чийдэн 12 В / 5 Вт");
  const lN1 = X.label("", [-xl, by + H + 0.35, 0]), lN2 = X.label("", [xl, by + H + 0.35, 0]);
  /* ---- утас ---- */
  let links = [], pl = [];
  pl = [K.link(K.at(src.g, [0.6, 0.47, src.d / 2 + 0.1]), c1.a, "#dc2626", { sag: 0.4, fc: "#fde047" }), K.link(c1.b, K.at(src.g, [1.0, 0.47, src.d / 2 + 0.1]), "#1f2937", { sag: 0.45, fc: "#fde047" })];
  const sldX = { 100: -0.75, 47: -0.2, 22: 0.35, 10: 0.8 };
  function wireUp() {
    links.forEach((l) => l.remove());
    const L = X.p.load, e1 = L === "lamp" ? [1.78, 0.14, 1.95] : [2.8, 0.97, 1.25], e2 = L === "lamp" ? [2.02, 0.14, 1.95] : [3.9 + (sldX[L] ?? 0), 0.9, 1.25];
    if (L !== "open") sld.position.x = sldX[L] ?? 0.8;
    links = [K.link(c2.a, am.jR, "#dc2626", { sag: 0.35 }), K.link(vm.jR, [c2.a[0] - 0.05, c2.a[1], c2.a[2]], "#f97316", { flow: false, sag: 0.5 }), K.link(vm.jB, [c2.b[0] + 0.04, c2.b[1], c2.b[2]], "#334155", { flow: false, sag: 0.5 })];
    if (L !== "open") links.push(K.link(am.jB, e1, "#ef4444", { sag: 0.3 }), K.link(e2, c2.b, "#1f2937", { sag: 0.3 }));
  }
  /* ---- физик ---- */
  let s = {}, rU1 = 0, rI1 = 0, rU2 = 0, rI2 = 0, data = [], auto = null, warned = false, tt = 0;
  const lampR = (u) => 3 + 25.8 * Math.pow(clamp(u / 12, 0, 1.3), 0.45);
  function solve() {
    const N1 = +X.p.N1, N2 = +X.p.N2, k = N2 / N1, U1 = X.p.U1, R1 = 2.5 * (N1 / 600) ** 2, R2 = 2.5 * (N2 / 600) ** 2;
    const vt = U1 / N1, sat = 1 + (vt / 0.06) ** 6, Xm = WT * 4.17e-6 * N1 * N1 / sat, Rc = 2200 * (N1 / 600) ** 2, E2 = KAP * k * U1, Rs = R2 + k * k * R1;
    let RL = Infinity, U2 = E2;
    if (X.p.load === "lamp") { for (let i = 0; i < 20; i++) { RL = lampR(U2); U2 = E2 * RL / (RL + Rs); } } else if (X.p.load !== "open") { RL = +X.p.load; U2 = E2 * RL / (RL + Rs); }
    const I2 = isFinite(RL) ? U2 / RL : 0, P2 = U2 * I2, Pcu = I2 * I2 * Rs, Pfe = U1 * U1 / Rc, P1 = P2 + Pcu + Pfe;
    const I1 = U1 > 0 ? Math.sqrt((P1 / U1) ** 2 + (U1 / Xm) ** 2) : 0;
    s = { N1, N2, k, U1, U2, I1, I2, P1, P2, Pcu, Pfe, eta: P1 > 0 ? P2 / P1 : 0, cos: U1 * I1 > 0 ? P1 / (U1 * I1) : 1, sat, vt };
    if (!warned && sat > 1.6) { warned = true; X.note("Цөм соронзон ханалтад орлоо — ороодос тутмын хүчдэл хэт их, I₁ огцом өсөв!", true); }
  }
  function meas() { rU1 = s.U1 * (1 + X.noise(0.002)); rI1 = s.I1 * (1 + X.noise(0.004)); rU2 = s.U2 * (1 + X.noise(0.002)) + Math.abs(X.noise(0.001)); rI2 = s.I2 > 0 ? s.I2 * (1 + X.noise(0.003)) : 0; }
  function screens() {
    src.scr.set((c, W2, H2) => { txt(c, `U₁ ${rU1.toFixed(2)} В  ~${FREQ} Гц`, 14, H2 * 0.2, H2 * 0.19, "#fbbf24", "left", 800, MONO); txt(c, `I₁ ${rI1.toFixed(3)} А`, 14, H2 * 0.5, H2 * 0.19, "#86efac", "left", 800, MONO); txt(c, `P₁ ${s.P1.toFixed(2)} Вт  cosφ ${s.cos.toFixed(2)}`, 14, H2 * 0.8, H2 * 0.17, "#93c5fd", "left", 800, MONO); });
    vm.set(rU2.toFixed(rU2 < 20 ? 3 : 2), "V", "AC 200V"); am.set(...(rI2 < 0.2 ? [(rI2 * 1000).toFixed(1), "mA", "AC 200m"] : [rI2.toFixed(3), "A", "AC 10A"]));
    lN1.set(`N₁ = ${s.N1}`); lN2.set(`N₂ = ${s.N2}`);
  }
  const loadName = () => ({ open: "сул явалт", lamp: "чийдэн" }[X.p.load] || X.p.load + " Ом");
  function rec() {
    solve(); meas(); if (rU1 < 0.5) { X.note("U₁ хүчдэл өгнө үү", true); return; }
    const d = { k: s.k, r: rU2 / rU1, eta: s.eta, open: X.p.load === "open", load: loadName() };
    data.push(d); X.row([s.N1, s.N2, +s.k.toFixed(4), +rU1.toFixed(2), +rU2.toFixed(3), +(rI2 * 1000).toFixed(1), +d.r.toFixed(4), d.open ? "—" : +(s.eta * 100).toFixed(1)]);
    X.plot(0, +s.k.toFixed(4), +d.r.toFixed(4)); X.step(2); if (!d.open) X.step(4); analyze();
  }
  function analyze() {
    const op = data.filter((d) => d.open), use = new Set(op.map((d) => d.k)).size >= 3 ? op : data;
    if (new Set(use.map((d) => d.k)).size < 3) return;
    const f = X.linfit(use.map((d) => [d.k, d.r])); if (!f) return;
    const best = data.filter((d) => !d.open).sort((p, q) => q.eta - p.eta)[0];
    X.step(3); if (best) X.step(5);
    X.result(`U₂/U₁ = <b>${f.a.toFixed(3)}</b>·(N₂/N₁) ${f.b >= 0 ? "+" : "−"} ${Math.abs(f.b).toFixed(3)} (R² = ${f.r2.toFixed(4)}) — хувиргалтын коэффициент ороодсын тооны харьцаатай пропорциональ (налалт ≈ 1; ${((1 - f.a) * 100).toFixed(1)}% зөрүү — тархалтын урсгал${use === op ? "" : ", ороомгийн эсэргүүцэл дээрх уналт"}). ${best ? `Ачаалалтай (${best.load}) үед ашигт үйлийн коэффициент <b>η = P₂/P₁ = ${(best.eta * 100).toFixed(1)}%</b> (зэсийн ба цөмийн алдагдал).` : "Ачаалал залгаж η = P₂/P₁-г хэмжинэ үү."}`);
  }
  const tk = every(8);
  return {
    title: "Трансформатор: хувиргалтын коэффициент ба ашигт үйлийн коэффициент",
    goal: "Ороомгийн ороодсын тоо N₂/N₁-ээс хоёрдогч хүчдэлийн хамаарлыг (U₂/U₁ = N₂/N₁) шалгаж, ачаалалтай үед трансформаторын ашигт үйлийн коэффициент η = P₂/P₁-г тодорхойлох.",
    kit: ["Задардаг U + I цөм (ламинатан ган)", "Ороомгууд: 75, 150, 300, 600, 1200 ороодос", "Хувьсах хүчдэлийн эх үүсвэр 0–24 В ~50 Гц (ваттметртэй)", "Хувьсах гүйдлийн вольтметр, амперметр", "Ачааллын реостат 10–100 Ом, чийдэн 12 В / 5 Вт", "Холбох утас"],
    theory: "<p>Анхдагч ороомгийн хувьсах гүйдэл цөмд хувьсах соронзон урсгал Φ үүсгэж, ороодос бүрт ижил ЭХХ e = −dΦ/dt индукцлэнэ. Иймд <b>U₂/U₁ ≈ N₂/N₁ = k</b> (сул явалтад).</p><p>Ачаалалтай үед: P₁ = P₂ + P<sub>Cu</sub> + P<sub>Fe</sub>; P<sub>Cu</sub> = I²R — ороомгийн (зэсийн) алдагдал, P<sub>Fe</sub> — цөмийн (гистерезис, эргүүлгэн гүйдэл) алдагдал. <b>η = P₂/P₁</b>, бодит трансформаторт 85–99%.</p><p>Цөмийн соронзон индукц B ∝ U₁/(N₁·f): ороодос тутмын хүчдэл хэт их бол цөм ханаж, соронзлох гүйдэл огцом өснө.</p>",
    safety: "Хэлхээг эх үүсвэр унтраастай үед угсарна. Өсгөх трансформаторын хоёрдогч талд аюултай хүчдэл үүсч болно — нүцгэн контактад хүрэхгүй. Реостат, чийдэн халдаг.",
    steps: ["Цөм дээр ороомгуудыг суулгаж, анхдагчийг эх үүсвэрт, хоёрдогчид вольтметр, амперметр, ачааллыг холбоно (бэлэн)", "U₁ хүчдэлийг тохируулна", "U₁, U₂-г хэмжиж «Бүртгэх» — N₂-ыг сольж дор хаяж 3 харьцаа (эсвэл «Автомат хэмжилт»)", "U₂/U₁ ба N₂/N₁-ийн графикаас хувиргалтын коэффициентийг шалгана", "Ачаалал залгаж I₂, P₂-г хэмжинэ", "η = P₂/P₁-г тооцоолж, алдагдлыг үнэлнэ"],
    params: [
      { k: "N1", n: "Анхдагч ороомог N₁", opts: [[300, "300 ороодос"], [600, "600 ороодос"], [1200, "1200 ороодос"]], v: 600 },
      { k: "N2", n: "Хоёрдогч ороомог N₂", opts: [[75, "75 ороодос"], [150, "150 ороодос"], [300, "300 ороодос"], [600, "600 ороодос"], [1200, "1200 ороодос"]], v: 300 },
      { k: "U1", n: "Анхдагч хүчдэл U₁", u: "В", min: 0, max: 24, step: 0.5, v: 12 },
      { k: "load", n: "Ачаалал", opts: [["open", "Сул явалт (ачаалалгүй)"], ["100", "Реостат 100 Ом"], ["47", "Реостат 47 Ом"], ["22", "Реостат 22 Ом"], ["10", "Реостат 10 Ом"], ["lamp", "Чийдэн 12 В / 5 Вт"]], v: "open" },
    ],
    actions: [{ k: "auto", n: "Автомат хэмжилт", pri: true, icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "N₂/N₁", y: "U₂/U₁", type: "scatter", fit: true, xr: [0, 4.2] },
    cols: ["N₁", "N₂", "N₂/N₁", "U₁, В", "U₂, В", "I₂, мА", "U₂/U₁", "η, %"],
    view: { pos: [0.2, 6.6, 12.4], target: [0, 1.1, 0] },
    reset() { auto = null; data = []; warned = false; X.plotClear(); X.result(null); X.step(0); c1.set(+X.p.N1); c2.set(+X.p.N2); wireUp(); solve(); meas(); screens(); },
    onParam(k) { if (k === "N1") c1.set(+X.p.N1); if (k === "N2") c2.set(+X.p.N2); if (k === "load") wireUp(); if (k === "U1") X.step(1); solve(); },
    onAction(k) {
      if (k === "auto") { auto = { i: 0, t: 0 }; X.act("auto", { disabled: true }); if (X.p.U1 < 1) X.setParam("U1", 12); }
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (auto && (auto.t += dt) > 0.55) { const L = [75, 150, 300, 600, 1200]; auto.t = 0; X.setParam("N2", L[auto.i]); c2.set(L[auto.i]); solve(); rec(); if (++auto.i >= L.length) { auto = null; X.act("auto", { disabled: false }); } }
      solve(); tt += dt;
      const ph = Math.cos(TAU * 0.8 * tt);
      flux.set(clamp(s.vt / 0.04, 0, 2.5) * 1.6 * ph * Math.min(4, Math.sqrt(s.sat)));
      pl.forEach((l) => l.set(Math.min(1, s.I1 / 0.15) * 3 * ph)); links.forEach((l) => l.set(Math.min(1, s.I2 / 0.15) * 3 * ph));
      bulb.set(X.p.load === "lamp" ? Math.pow(clamp(s.P2 / 5, 0, 1.1), 0.6) : 0);
      if (tk(dt)) { meas(); screens(); }
    },
    read: () => [["U₁", rU1.toFixed(2), "В"], ["I₁", (rI1 * 1000).toFixed(0), "мА"], ["U₂", rU2.toFixed(2), "В"], ["I₂", (rI2 * 1000).toFixed(0), "мА"], ["η = P₂/P₁", X.p.load === "open" ? "—" : (s.eta * 100).toFixed(1), "%"]],
    busy: () => !!auto,
    snap: () => ({ data: data.slice(-40) }),
    load(st) { if (!st) return; data = st.data || []; X.plotClear(); data.forEach((d) => X.plot(0, +d.k.toFixed(4), +d.r.toFixed(4))); analyze(); },
  };
};

/* ---------------- circ.fcell — PEM түлшний элементийн поляризацийн муруй ---------------- */
CIRC.fcell = (X, sub, K) => {
  const AREA = 25, F = 96485, RG = 8.314, HHV = 1.481, VM = 22414; // см², Кл/моль, Ж/(моль·К), В, мл/моль (ХЗН)
  /* ---- 3D ---- */
  const hg = new X.T.Group(); X.add(hg, -5.7, 0, -2.0);
  hg.add(X.cyl(0.42, 0.42, 3.9, "#b91c1c", { r: 0.35, m: 0.2 })); const sh = X.sphere(0.42, "#b91c1c", { r: 0.35 }); sh.position.y = 3.9; sh.scale.y = 0.55; hg.add(sh);
  const vl = X.cyl(0.08, 0.1, 0.4, "#c9a227", { m: 0.85, r: 0.3 }); vl.position.y = 4.1; hg.add(vl);
  const rg = X.rbox(0.4, 0.32, 0.32, 0.05, "#9ca3af", { m: 0.7, r: 0.3 }); rg.position.y = 4.45; hg.add(rg);
  const gf = X.cyl(0.15, 0.15, 0.05, "#f8fafc"); gf.rotation.x = Math.PI / 2; gf.position.set(0, 4.62, 0.16); hg.add(gf);
  const ht = X.text("H₂", { w: 0.55, size: 72, color: "#ffffff" }); ht.position.set(0, 2.5, 0.43); hg.add(ht);
  X.tag(hg, "Устөрөгчийн баллон (H₂, 99.999%) + даралт бууруулагч");
  const fm = X.device({ w: 1.6, h: 1.05, d: 1.0, color: "#e2e8f0", label: "Урсгал хэмжүүр", labelY: 0.15, screen: { w: 1.25, h: 0.42, y: 0.68, bg: "#04121c", px: 256 } });
  X.add(fm.g, -3.9, 0, -1.9, 0.2); X.tag(fm.g, "Хийн массын урсгал хэмжүүр/тохируулагч (H₂)");
  const hum = X.vessel("beaker", { r: 0.36, h: 1.0, color: "#bfdbfe", op: 0.45, level: 0.7 }); X.add(hum.g, -2.5, 0, -0.9);
  const hc = X.cyl(0.39, 0.39, 0.08, "#334155"); X.add(hc, -2.5, 1.02, -0.9);
  const bub = X.bubbles({ parent: hum.g, r: 0.1, y0: 0.08, y1: () => hum.y, size: 0.035, n: 36, speed: 0.9 });
  X.tag(hum.g, "Чийгшүүлэгч (H₂-ийг усаар бөмбөлөглүүлнэ — мембраныг чийгтэй байлгана)");
  const cx = 0.3, cz = 0.3, fc = new X.T.Group(); X.add(fc, cx, 0, cz);
  fc.add(X.box(1.9, 0.12, 1.3, "#374151"));
  const layers = [[0.3, 1.7, "#a3abb5", { m: 0.7, r: 0.35 }], [0.06, 1.95, "#c2703d", { m: 0.85, r: 0.3 }], [0.2, 1.5, "#2b2d31", { r: 0.6 }], [0.05, 1.56, "#d4a017", {}], [0.04, 1.42, "#111827", {}], [0.05, 1.56, "#d4a017", {}], [0.2, 1.5, "#2b2d31", { r: 0.6 }], [0.06, 1.95, "#c2703d", { m: 0.85, r: 0.3 }], [0.3, 1.7, "#a3abb5", { m: 0.7, r: 0.35 }]];
  const tot = layers.reduce((a, l) => a + l[0], 0); let xx = -tot / 2; const xs = [];
  layers.forEach(([w, h, c, o]) => { const m = X.rbox(w, h, h > 1.9 ? 0.9 : Math.min(1.6, h), 0.02, c, o); m.position.set(xx + w / 2, 0.12, 0); fc.add(m); xs.push(xx + w / 2); xx += w; });
  [[0.3, 0.55], [0.3, -0.55], [1.55, 0.55], [1.55, -0.55]].forEach(([y, z]) => { const r = X.cyl(0.035, 0.035, tot + 0.2, "#d1d5db", { m: 0.9, r: 0.25 }); r.rotation.z = Math.PI / 2; r.position.set(tot / 2 + 0.1, y + 0.12, z); fc.add(r); });
  const port = (x, y, s) => { const p = X.cyl(0.06, 0.06, 0.25, "#9ca3af", { m: 0.8 }); p.rotation.z = -s * Math.PI / 2; p.position.set(x, y, 0); fc.add(p); };
  port(-tot / 2, 1.5, -1); port(-tot / 2, 0.45, -1); port(tot / 2, 1.5, 1); port(tot / 2, 0.45, 1);
  X.tag(fc, "PEM түлшний элемент 25 см² (биполяр графит хавтан, Nafion MEA, Pt/C катализатор)");
  const aIn = [cx - tot / 2 - 0.25, 1.5, cz], cOut = [cx + tot / 2 + 0.25, 0.45, cz];
  const hPath = [[-5.7, 4.45, -1.8], [-5.2, 3.0, -1.7], [-4.7, 0.55, -1.75], [-3.1, 0.55, -1.6], [-2.6, 1.3, -1.0], [-2.5, 1.06, -0.9]], aPath = [[-2.45, 1.06, -0.85], [-1.8, 1.9, -0.2], [-1.2, 1.7, cz], aIn];
  X.add(X.tube(hPath, 0.035, "#93c5fd", { r: 0.3 })); X.add(X.tube(aPath, 0.035, "#93c5fd", { r: 0.3 }));
  X.add(X.tube([[1.6, 1.6, -3.0], [1.6, 1.8, -0.8], [cx + tot / 2 + 0.25, 1.5, cz]], 0.035, "#cbd5e1", { r: 0.3 }));
  const fH1 = K.flow(hPath, { c: "#e0f2fe", n: 10, r: 0.05 }), fH2 = K.flow(aPath, { c: "#e0f2fe", n: 8, r: 0.05 });
  const wb = X.vessel("beaker", { r: 0.22, h: 0.5, color: "#dbeafe", op: 0.5, level: 0.05 }); X.add(wb.g, cOut[0] + 0.2, 0, cz);
  X.tag(wb.g, "Катодын гаралт: үүссэн ус (2H₂ + O₂ → 2H₂O)");
  const ld = X.device({ w: 2.9, h: 1.6, d: 1.8, color: "#e3e8ee", label: "Электрон ачаалал", labelY: 0.18, screen: { w: 2.2, h: 0.82, y: 1.07, bg: "#0b1220", px: 400 }, knobs: [[-1.05, 0.47]] });
  X.add(ld.g, 3.9, 0, -1.3, -0.3); sock(X, ld.g, 0.6, 0.47, ld.d / 2, "#dc2626"); sock(X, ld.g, 1.0, 0.47, ld.d / 2, "#111827");
  X.tag(ld.g, "Электрон ачаалал (тогтмол гүйдлийн горим)");
  X.tag(ld.knobs[0], "Ачааллын гүйдэл — дарж 2.5 А нэмэх", () => { X.setParam("I", X.p.I >= 37.5 ? 0 : X.p.I + 2.5); });
  const tabA = [cx + xs[1], 2.07, cz], tabC = [cx + xs[7], 2.07, cz];
  const lp = K.link(tabC, K.at(ld.g, [0.6, 0.47, ld.d / 2 + 0.1]), "#dc2626", { sag: 0.6 }), ln = K.link(K.at(ld.g, [1.0, 0.47, ld.d / 2 + 0.1]), tabA, "#1f2937", { sag: 0.7 });
  const lbl = X.label("", [cx, 2.7, cz], { cls: "big" }); X.label("H₂", [-5.7, 5.0, -2.0]); X.label("Анод (−) · Катод (+)", [cx, 2.3, cz + 0.9]);
  /* ---- загвар ---- */
  const iLim = () => { const ih = 2 * F * (X.p.Q / VM / 60) / AREA * 0.95; return Math.pow(1.5 ** -4 + ih ** -4, -0.25); };
  function model(i) {
    const T = X.p.T + 273.15, E = 1.229 - 0.85e-3 * (T - 298.15) + RG * T / (2 * F) * Math.log(Math.sqrt(0.21));
    const i0 = 5e-6 * Math.exp(-66000 / RG * (1 / T - 1 / 333.15)), b = RG * T / (0.82 * F), Ro = 0.10 * Math.exp(1268 * (1 / T - 1 / 333.15)), iL = iLim();
    const act = b * Math.log((i + 0.002) / i0), ohm = i * Ro, con = -0.05 * Math.log(Math.max(1e-4, 1 - i / iL));
    return { E, act, ohm, con, Ro, iL, V: Math.max(0, E - act - ohm - con) };
  }
  let I = 0, M = model(0), rV = 0, cons = 0, data = [], scan = null, dropT = 0, water = 0.05, warned = false;
  const key = () => X.p.T + "|" + X.p.Q;
  function solve() {
    const lim = 0.985 * iLim() * AREA; I = Math.min(X.p.I, lim);
    if (X.p.I > lim + 0.05 && !warned) { warned = true; X.note("H₂-ийн урсгал хүрэлцэхгүй (түлшний дутагдал) — ачаалал гүйдлийг хязгаарлалаа", true); }
    M = model(I / AREA); cons = I / (2 * F) * VM * 60;
  }
  const meas = () => { rV = Math.max(0, M.V + X.noise(0.0015)); };
  function screens() {
    ld.scr.set((c, W, H) => { txt(c, `${rV.toFixed(3)} В`, W * 0.06, H * 0.24, H * 0.24, "#fbbf24", "left", 800, MONO); txt(c, `${I.toFixed(2)} А  CC`, W * 0.06, H * 0.55, H * 0.22, "#86efac", "left", 800, MONO); txt(c, `${(rV * I).toFixed(2)} Вт`, W * 0.06, H * 0.84, H * 0.2, "#93c5fd", "left", 800, MONO); });
    fm.scr.set((c, W, H) => { txt(c, `H₂ ${X.p.Q.toFixed(0)} мл/мин`, W / 2, H * 0.35, H * 0.3, "#67e8f9", "center", 800, MONO); txt(c, `зарц. ${cons.toFixed(1)} · U_f ${(cons / X.p.Q * 100).toFixed(0)}%`, W / 2, H * 0.75, H * 0.2, "#a5f3fc", "center", 700); });
    lbl.set(`U = ${rV.toFixed(3)} В · i = ${(I / AREA).toFixed(2)} А/см²`);
  }
  function chartLines() { const iL = iLim(); X.chartCfg({ lines: [{ x: 0.1, n: "идэвх. | омын муж", c: "#94a3b8" }, { x: +(0.85 * iL).toFixed(3), n: "концентр.", c: "#f59e0b" }] }); }
  function replot() { const ds = data.filter((d) => d.key === key()).sort((a, b) => a.i - b.i); X.plotClear(); X.plotSet(0, ds.map((d) => [d.i, d.V])); X.plotSet(1, ds.map((d) => [d.i, d.P])); }
  function rec() {
    solve(); meas(); const i = I / AREA, P = rV * i;
    data = data.filter((d) => !(d.key === key() && Math.abs(d.i - i) < 1e-4)); data.push({ key: key(), i: +i.toFixed(4), V: +rV.toFixed(4), P: +P.toFixed(4) });
    X.row([+I.toFixed(2), +i.toFixed(3), +rV.toFixed(3), +P.toFixed(3), +cons.toFixed(1), +(rV / HHV * 100).toFixed(1)]);
    replot(); X.step(2); if (I > 0) X.step(1); analyze();
  }
  function analyze() {
    const ds = data.filter((d) => d.key === key()).sort((a, b) => a.i - b.i), iL = iLim();
    if (ds.length < 6 || ds[ds.length - 1].i < 0.6 * iL) return;
    const pm = ds.reduce((a, b) => (b.P > a.P ? b : a)), mid = ds.filter((d) => d.i > 0.25 * iL && d.i < 0.65 * iL), f = mid.length >= 2 ? X.linfit(mid.map((d) => [d.i, d.V])) : null;
    const ocv = ds[0].i < 0.005 ? ds[0].V : model(0).V;
    X.step(3); X.step(4); X.step(5);
    X.result(`Нээлттэй хэлхээний хүчдэл ${ocv.toFixed(3)} В (онол E = ${model(0).E.toFixed(3)} В — H₂ нэвчилт, идэвхжүүлэлтийн алдагдал). <b>P<sub>max</sub> = ${pm.P.toFixed(3)} Вт/см²</b> (нийт ${(pm.P * AREA).toFixed(1)} Вт) i = ${pm.i.toFixed(2)} А/см², U = ${pm.V.toFixed(3)} В-д; энэ цэгт <b>η = U/1.48 = ${(pm.V / HHV * 100).toFixed(1)}%</b>.${f ? ` Омын мужийн налалт ${Math.abs(f.a).toFixed(3)} Ом·см² (R<sub>ом</sub> = ${M.Ro.toFixed(3)} Ом·см² + Тафелийн хувь).` : ""} Хязгаарын гүйдэл ≈ ${iL.toFixed(2)} А/см².`);
  }
  const FR = [0, 0.004, 0.01, 0.02, 0.04, 0.07, 0.1, 0.15, 0.22, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.88, 0.94, 0.975];
  const tk = every(8);
  return {
    title: "PEM түлшний элементийн поляризацийн муруй",
    goal: "Протон солилцох мембрантай (PEM) түлшний элементийн хүчдэл–гүйдлийн нягтын (поляризацийн) муруй ба чадлын нягтын муруйг байгуулж, идэвхжүүлэлтийн, омын, концентрацийн алдагдлын мужийг ялгах, хамгийн их чадал ба ашигт үйлийн коэффициентийг тодорхойлох.",
    kit: ["PEM түлшний элемент 25 см² (Nafion 212, Pt/C)", "Устөрөгчийн баллон, даралт бууруулагч", "Хийн урсгал хэмжүүр/тохируулагч", "Чийгшүүлэгч", "Электрон ачаалал (CC горим)", "Температурын хянагч, агаарын шахуурга"],
    theory: "<p>Анод: H₂ → 2H⁺ + 2e⁻; катод: ½O₂ + 2H⁺ + 2e⁻ → H₂O. Онолын хүчдэл E⁰ = 1.229 В (25 °C).</p><p>Поляризацийн муруй: <b>U = E − (RT/αF)·ln(i/i₀) − i·R<sub>ом</sub> − c·ln(1 − i/i<sub>L</sub>)</b> — идэвхжүүлэлтийн (бага гүйдэлд), омын (дунд мужид шулуун), концентрацийн (i → i<sub>L</sub>) алдагдал.</p><p>Чадлын нягт P = U·i; устөрөгчийн зарцуулалт ṅ = I/(2F). Ашигт үйлийн коэффициент (дээд илчлэгээр) <b>η = U/1.48 В</b>. Температур өсөхөд i₀ өсч, мембраны дамжуулалт сайжирна.</p>",
    safety: "Устөрөгч маш шатамхай (агаарт 4–75%) — баллоны холболтыг савантай усаар шалгаж, сайн агааржуулалттай өрөөнд, галаас хол ажиллана. Баллоныг босоо бэхэлнэ. Хэлхээг богино холбохгүй.",
    steps: ["H₂ баллон → урсгал хэмжүүр → чийгшүүлэгч → анод; катодод агаар өгч, элементийг ачаалалд холбоно (бэлэн)", "Ачааллын гүйдлийг алхамчлан нэмж хүчдэлийг тогтворжуулна", "U, I-г «Бүртгэх» — 0-ээс хязгаарын гүйдэл хүртэл (эсвэл «Поляризацийн скан»)", "U(i) муруйн гурван мужийг ялгана", "P(i) муруйгаас хамгийн их чадлыг олно", "η = U/1.48-ыг тооцоолж, температур ба H₂ урсгалын нөлөөг харьцуулна"],
    params: [
      { k: "I", n: "Ачааллын гүйдэл I", u: "А", min: 0, max: 40, step: 0.1, v: 0 },
      { k: "T", n: "Элементийн температур", u: "°C", min: 25, max: 80, step: 5, v: 60 },
      { k: "Q", n: "H₂ урсгал", u: "мл/мин", min: 100, max: 600, step: 10, v: 450 },
    ],
    actions: [{ k: "scan", n: "Поляризацийн скан", pri: true, icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "i, А/см²", y: "U, В · P, Вт/см²", type: "both", xr: [0, 1.6], yr: [0, 1.1], series: [{ n: "U, В", c: "#2563eb" }, { n: "P, Вт/см²", c: "#e11d48" }] },
    cols: ["I, А", "i, А/см²", "U, В", "P, Вт/см²", "H₂, мл/мин", "η, %"],
    view: { pos: [-0.4, 6.8, 12.6], target: [-0.6, 1.3, -0.2] },
    reset() { scan = null; data = []; water = 0.05; warned = false; X.plotClear(); X.result(null); X.step(0); chartLines(); solve(); meas(); screens(); },
    onParam(k) { if (k === "I") X.step(1); if (k === "T" || k === "Q") { chartLines(); replot(); X.result(null); analyze(); if (data.length) X.step(5); } solve(); },
    onAction(k) {
      if (k === "scan") { scan = { k: 0, t: 0.35 }; X.act("scan", { disabled: true }); }
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (scan && (scan.t += dt) > 0.35) { scan.t = 0; X.setParam("I", +(FR[scan.k] * 0.985 * iLim() * AREA).toFixed(1)); solve(); rec(); if (++scan.k >= FR.length) { scan = null; X.act("scan", { disabled: false }); } }
      solve();
      bub.set(clamp(X.p.Q / 600, 0.15, 1)); fH1.set(0.5 + X.p.Q / 200); fH2.set(0.5 + X.p.Q / 200);
      const sp = I > 0 ? 0.6 + 4 * Math.min(1, I / 20) : 0; lp.set(sp); ln.set(sp);
      if (I > 0.2 && (dropT += dt) > clamp(5 / I, 0.18, 6)) { dropT = 0; X.drop([cOut[0] + 0.15, 0.42, cz], wb.y + 0.02, "#bfdbfe", () => { water = Math.min(0.9, water + 0.004); }); }
      wb.setLevel(water);
      if (tk(dt)) { meas(); screens(); }
    },
    read: () => [["U (эсийн)", rV.toFixed(3), "В"], ["I", I.toFixed(2), "А"], ["P", (rV * I).toFixed(2), "Вт"], ["H₂ зарцуулалт", cons.toFixed(1), "мл/мин"], ["η = U/1.48", (rV / HHV * 100).toFixed(1), "%"]],
    busy: () => !!scan,
    snap: () => ({ data: data.slice(-60) }),
    load(s) { if (!s) return; data = s.data || []; replot(); analyze(); },
  };
};

/* ---------------- circ.bat — батерейн цэнэг/ялгаралт (sub li — Li-ion 18650) ---------------- */
CIRC.bat = (X, sub, K) => {
  const LI = sub === "li", SPEED = 120, SC = 1.6; // 1 с = 2 мин; эсийг 1.6 дахин томруулж харуулна
  const B = LI
    ? { nm: "Li-ion 18650 (NMC)", Q0: 2500, Vmin: 3.0, Vmax: 4.2, R0: 0.045, R1: 0.03, tau: 40, Cth: 45, hA: 0.06, life: 1000, ce: 0.995, wrap: "#1d4ed8", len: 0.65, r: 0.09, txt: ["Li-ion 18650", "3.6 V · 2500 mAh"], Tmin: -10,
        ocv: (s) => 3.4 + 0.65 * s + 0.15 * s * s - 0.4 * Math.exp(-s / 0.06) }
    : { nm: "Ni-MH AA", Q0: 2000, Vmin: 1.0, Vmax: 1.5, R0: 0.03, R1: 0.02, tau: 60, Cth: 26, hA: 0.035, life: 500, ce: 0.9, wrap: "#15803d", len: 0.5, r: 0.0725, txt: ["Ni-MH AA", "1.2 V · 2000 mAh"], Tmin: 0,
        ocv: (s) => 1.22 + 0.08 * s + 0.06 * Math.exp((s - 1) / 0.04) - 0.25 * Math.exp(-s / 0.05) };
  const C1 = B.Q0 / 1000; // 1C гүйдэл, А
  /* ---- 3D ---- */
  const an = X.device({ w: 3.2, h: 1.8, d: 1.9, color: "#e3e8ee", label: "Батерейн анализатор", labelY: 0.2, screen: { w: 2.5, h: 0.92, y: 1.2, bg: "#06131f", px: 512 }, knobs: [[-1.2, 0.47], [-0.75, 0.47]] });
  X.add(an.g, -3.2, 0, -1.2, 0.22);
  [[0.35, "#dc2626"], [0.65, "#f97316"], [0.95, "#64748b"], [1.25, "#111827"]].forEach(([x, c]) => sock(X, an.g, x, 0.47, an.d / 2, c, 0.065));
  const stM = K.emMat("#22c55e", 1.5), cAmb = X.col("#f59e0b"), cGrn = X.col("#22c55e"), cRed = X.col("#ef4444"); const st = new X.T.Mesh(new X.T.SphereGeometry(0.06, 10, 8), stM); st.position.set(-0.25, 0.47, an.d / 2 + 0.02); an.g.add(st);
  X.tag(an.g, "Батерейн анализатор: CC/CV цэнэглэгч + электрон ачаалал, 4 утсан (Кельвин) хэмжилт");
  const fx = 1.4, fz = 0.55, L = B.len * SC, r = B.r * SC, cy = 0.12 + r + 0.02;
  X.add(X.rbox(L + 0.7, 0.12, 0.62, 0.04, "#1f2937", { r: 0.5 }), fx, 0, fz);
  [-1, 1].forEach((s) => X.add(X.box(0.12, cy + r * 0.6, 0.34, "#c9a227", { m: 0.85, r: 0.3 }), fx + s * (L / 2 + 0.08), 0.12, fz));
  const wt = K.tex(256, 256, (c) => {
    c.fillStyle = B.wrap; c.fillRect(0, 0, 256, 256); c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(0, 0, 256, 18);
    c.save(); c.translate(128, 128); c.rotate(Math.PI / 2); txt(c, B.txt[0], 0, -22, 30, "#ffffff", "center", 800); txt(c, B.txt[1], 0, 18, 22, "#e0f2fe", "center", 700); txt(c, "+", 112, 0, 40, "#ffffff", "center", 800); c.restore();
  });
  const cm = new X.T.MeshStandardMaterial({ map: wt.tex, roughness: 0.35, emissive: X.col("#ff3b1f"), emissiveIntensity: 0 });
  const cell = new X.T.Group(); X.add(cell, fx, cy, fz); cell.rotation.z = -Math.PI / 2;
  const body = new X.T.Mesh(new X.T.CylinderGeometry(r, r, L, 32), cm); body.rotation.y = Math.PI; cell.add(body);
  const cap = X.cyl(r * 0.45, r * 0.45, 0.03, "#d1d5db", { m: 0.9, r: 0.2 }); cap.position.y = L / 2; cell.add(cap);
  X.tag(cell, `${B.nm} эс`);
  const thm = K.dmm(4.4, -1.1, -0.35, { label: "ТЕРМОМЕТР", color: "#94a3b8", tag: "Термопарын термометр (эсийн гадаргуу)" });
  K.cable([fx, cy + r, fz], thm.jR, "#a16207", { sag: 0.25, r: 0.014 });
  const pT = [fx + L / 2 + 0.1, cy, fz], nT = [fx - L / 2 - 0.1, cy, fz], sA = (x) => K.at(an.g, [x, 0.47, an.d / 2 + 0.1]);
  const lP = K.link(pT, sA(0.35), "#dc2626", { sag: 0.35, r: 0.04 }), lN = K.link(sA(1.25), nT, "#1f2937", { sag: 0.3, r: 0.04 });
  K.cable([pT[0], pT[1] + 0.12, pT[2] - 0.12], sA(0.65), "#f97316", { sag: 0.45, r: 0.016 }); K.cable([nT[0], nT[1] + 0.12, nT[2] - 0.12], sA(0.95), "#64748b", { sag: 0.4, r: 0.016 });
  const lbl = X.label("", [fx, cy + 0.6, fz], { cls: "big" }); X.label(LI ? "18650 эс" : "AA эс", [fx - 0.9, cy + 0.25, fz + 0.3]);
  /* ---- загвар ---- */
  let s = 1, Vp = 0, T = 25, I = 0, V = 0, mode = "idle", tmin = 0, Qp = 0, E = 0, Vpk = 0, ov = 0, plotT = 0, rowT = 0, tcc = null, Qcc = 0, Ri = null, pulse = 0, rV = 0, rT = 25, done = "";
  const Qcap = () => B.Q0 * (1 - 0.2 * Math.pow(X.p.n / B.life, 0.9)) * (T < 25 ? 1 - 0.008 * (25 - T) : 1);
  const R0e = () => B.R0 * (1 + 0.7 * X.p.n / B.life) * Math.exp(2400 * (1 / (T + 273.15) - 1 / 298.15));
  const Iset = () => X.p.c * C1;
  const MN = { idle: "ЗОГСОЛТ", dis: "ЦЭНЭГ АЛДАЛТ · CC", cc: "ЦЭНЭГЛЭЛТ · CC", cv: "ЦЭНЭГЛЭЛТ · CV 4.20 В" };
  function start(m) {
    if (mode === m || (m === "cc" && (mode === "cv"))) { stop(); return; }
    if (m === "cc" && LI && X.p.T < 0) { X.note("0 °C-аас доош Li-ion эсийг цэнэглэхийг хориглоно — анод дээр литийн металл бүрхүүл үүснэ!", true); return; }
    mode = m; tmin = 0; Qp = 0; E = 0; Vpk = 0; ov = 0; plotT = 0; rowT = 0; tcc = null; Qcc = 0; done = "";
    X.plotClear(); X.result(null); X.step(m === "dis" ? 2 : 5); btns();
  }
  function stop(msg) { mode = "idle"; btns(); if (msg) { done = msg; X.result(msg); X.note("Процесс дууслаа"); } }
  function btns() { X.act("dis", { on: mode === "dis", n: mode === "dis" ? "Зогсоох" : "Цэнэг алдах" }); X.act("chg", { on: mode === "cc" || mode === "cv", n: mode === "cc" || mode === "cv" ? "Зогсоох" : "Цэнэглэх" }); }
  function step(h) { // h — симуляцийн секунд
    const R0 = R0e(), Q = Qcap() / 1000 * 3600; // Кл
    if (mode === "dis") I = Iset();
    else if (mode === "cc") I = -Iset();
    else if (mode === "cv") I = clamp((B.ocv(s) - Vp - B.Vmax) / R0, -Iset(), 0);
    else I = 0;
    Vp += (I * B.R1 - Vp) * (1 - Math.exp(-h / B.tau));
    if (I > 0) s = Math.max(0, s - I * h / Q);
    else if (I < 0) { const ds = B.ce * -I * h / Q; if (s + ds > 1) { ov += (s + ds - 1); s = 1; } else s += ds; }
    V = B.ocv(s) - I * R0 - Vp - (LI ? 0 : 0.012 * Math.min(ov / 0.025, 4));
    let P = I * I * R0 + Math.abs(I * Vp); if (I < 0 && !LI) P += (1 - B.ce) * -I * V + (ov > 0 ? -I * V * 0.9 : 0);
    T += (P - B.hA * (T - X.p.T)) * h / B.Cth;
    if (mode !== "idle") { tmin += h / 60; Qp += Math.abs(I) * h / 3.6; if (I > 0) E += V * I * h / 3600; }
    if (mode === "dis" && V <= B.Vmin) finishDis();
    else if (mode === "cc") {
      if (LI && V >= B.Vmax) { mode = "cv"; tcc = tmin; Qcc = Qp; btns(); }
      else if (!LI) { Vpk = Math.max(Vpk, V); if (ov > 0.005 && Vpk - V >= 0.005) finishChg("dv"); else if (T >= 55) finishChg("T"); }
    } else if (mode === "cv" && -I < 0.05 * C1) finishChg("cv");
    if (mode !== "idle" && T > 60) stop("⚠️ Дулааны хамгаалалт: эсийн температур 60 °C-аас хэтэрсэн тул процессыг зогсоолоо.");
  }
  function finishDis() {
    const pct = Qp / B.Q0 * 100; X.step(3); if (X.p.n > 0 || X.p.T !== 25) X.step(6);
    stop(`Цэнэг алдалт (${X.p.c.toFixed(1)}C = ${Iset().toFixed(2)} А, ${X.p.T} °C, ${X.p.n} мөчлөг): <b>Q = ${Qp.toFixed(0)} мА·ц</b> (нэрлэсэн ${B.Q0} → ${pct.toFixed(0)}%), <b>E = ${E.toFixed(2)} Вт·ц</b>, дундаж хүчдэл ${(E / Qp * 1000).toFixed(3)} В, хугацаа ${tmin.toFixed(0)} мин.${Ri ? ` Дотоод эсэргүүцэл Rᵢ = ${(Ri * 1000).toFixed(0)} мОм.` : ""}`);
    rowNow("Төгсгөл");
  }
  function finishChg(why) {
    X.step(5); rowNow("Цэнэглэгдсэн");
    if (why === "cv") stop(`CC-CV цэнэглэлт ${tmin.toFixed(0)} мин: CC үе шат ${tcc?.toFixed(0) ?? "—"} мин (${Qcc.toFixed(0)} мА·ц — ${(Qcc / Math.max(1, Qp) * 100).toFixed(0)}%), CV (4.20 В) үед гүйдэл ${(0.05 * C1).toFixed(3)} А (C/20) хүртэл буурч зогсов; нийт <b>Q = ${Qp.toFixed(0)} мА·ц</b>, эсийн T = ${T.toFixed(1)} °C.`);
    else if (why === "dv") stop(`<b>−ΔV = ${((Vpk - V) * 1000).toFixed(1)} мВ</b> илэрч цэнэглэлт зогсов: ${tmin.toFixed(0)} мин, өгсөн цэнэг Q = ${Qp.toFixed(0)} мА·ц (${(Qp / Qcap() * 100).toFixed(0)}% — цэнэглэлтийн үр ашиг ≈ 90% тул илүү цэнэг өгнө); хэт цэнэглэлтэд эс ${T.toFixed(1)} °C хүртэл халсан.`);
    else stop(`Температурын хязгаар (55 °C) хүрч цэнэглэлт зогсов: ${tmin.toFixed(0)} мин, Q = ${Qp.toFixed(0)} мА·ц.`);
  }
  function rowNow(tag) { X.row([tag || MN[mode], +tmin.toFixed(1), +rV.toFixed(3), +Math.abs(I).toFixed(3), +Qp.toFixed(0), +T.toFixed(1)]); }
  function doPulse() {
    const dI = 0.5 * C1, Rm = (R0e() + B.R1 * (1 - Math.exp(-1 / B.tau))) * (1 + X.noise(0.01)), dU = Rm * dI;
    Ri = Rm; pulse = 0.6; X.step(4);
    X.row(["Импульс ΔI", +tmin.toFixed(1), +dU.toFixed(4), +dI.toFixed(3), `Rᵢ ${(Rm * 1000).toFixed(1)} мОм`, +T.toFixed(1)]);
    X.note(`ΔU = ${(dU * 1000).toFixed(1)} мВ, ΔI = ${dI.toFixed(2)} А → Rᵢ = ΔU/ΔI = ${(Rm * 1000).toFixed(1)} мОм`);
  }
  function screens() {
    an.scr.set((c, W, H) => {
      txt(c, MN[mode] + (pulse > 0 ? " · ИМПУЛЬС" : ""), 14, H * 0.14, H * 0.13, mode === "idle" ? "#94a3b8" : "#fbbf24", "left", 800);
      txt(c, `${rV.toFixed(3)} V`, 14, H * 0.44, H * 0.3, "#7dffb2", "left", 700, MONO);
      txt(c, `${Math.abs(I).toFixed(3)} A   ${Qp.toFixed(0)} mAh   ${tmin.toFixed(0)} мин`, 14, H * 0.8, H * 0.14, "#e0f2fe", "left", 700, MONO);
      const bx = W - 92, by = H * 0.24, bh = H * 0.42; c.strokeStyle = "#e0f2fe"; c.lineWidth = 3; c.strokeRect(bx, by, 70, bh); c.fillRect(bx + 70, by + bh * 0.3, 6, bh * 0.4);
      c.fillStyle = s > 0.2 ? "#22c55e" : "#ef4444"; c.fillRect(bx + 4, by + 4, 62 * s, bh - 8); txt(c, `${(s * 100).toFixed(0)}%`, bx + 35, by + bh + 16, 16, "#e0f2fe", "center", 800);
    });
    thm.set(rT.toFixed(1), "°C", "TEMP K");
    lbl.set(`U = ${rV.toFixed(3)} В · ${(s * 100).toFixed(0)}%`);
  }
  const tk = every(8);
  return {
    title: LI ? "Li-ion 18650 эс: CC-CV цэнэглэлт, багтаамж, хуучрал" : "Ni-MH батерейн цэнэглэлт ба цэнэг алдалт",
    goal: LI ? "Li-ion эсийн цэнэг алдалтын муруй (3.0–4.2 В), багтаамж, энерги, дотоод эсэргүүцлийг хэмжиж; CC-CV цэнэглэлтийн үе шат, мөчлөгийн хуучрал ба температурын нөлөөг судлах." : "Ni-MH аккумуляторын цэнэг алдалтын муруйг байгуулж багтаамж (мА·ц), энерги, дотоод эсэргүүцлийг тодорхойлох; −ΔV төгсгөлтэй цэнэглэлтийг ажиглах.",
    kit: [`${B.nm} эс (${B.Q0} мА·ц)`, "Батерейн анализатор (CC/CV цэнэглэгч + электрон ачаалал)", "4 утсан (Кельвин) хавчаар, эсийн тавиур", "Термопар, термометр", "Цаг хэмжигч (симуляцид 1 с = 2 мин)"],
    theory: LI ? "<p>Li-ion эс: LiC₆ + Li<sub>1−x</sub>MO₂ ⇌ C₆ + LiMO₂. Нэрлэсэн 3.6–3.7 В, ажлын муж <b>3.0–4.2 В</b>.</p><p><b>Багтаамж</b> Q = ∫I·dt (мА·ц), <b>энерги</b> E = ∫U·I·dt (Вт·ц). Хүчдэл U = E<sub>оцв</sub>(SOC) − I·Rᵢ — их гүйдэлд хүчдэл буурч, ялгарах багтаамж багасна.</p><p><b>CC-CV</b>: эхлээд тогтмол гүйдлээр (CC) 4.20 В хүртэл, дараа нь тогтмол хүчдэлээр (CV) гүйдэл C/20 хүртэл буурах хүртэл цэнэглэнэ.</p><p>Дотоод эсэргүүцэл <b>Rᵢ = ΔU/ΔI</b> (импульсийн арга). Мөчлөг бүрт SEI давхарга зузаарч багтаамж буурч, Rᵢ өснө (≈1000 мөчлөгт 80%). Хүйтэнд Rᵢ огцом өснө.</p>"
      : "<p>Ni-MH: NiOOH + MH ⇌ Ni(OH)₂ + M, нэрлэсэн 1.2 В, цэнэг алдалтын төгсгөл 1.0 В.</p><p><b>Багтаамж</b> Q = ∫I·dt (мА·ц), <b>энерги</b> E = ∫U·I·dt. C-хэмжээ: 1C = нэрлэсэн багтаамжийг 1 цагт ялгаруулах гүйдэл (2000 мА·ц → 2 А).</p><p>Цэнэглэлтийн үр ашиг ≈ 90% тул ≈110% цэнэг өгнө. Бүрэн цэнэглэгдэхэд хүчдэл оргилд хүрээд бага зэрэг буурна (<b>−ΔV ≈ 5 мВ</b>) ба температур огцом өснө — цэнэглэгч үүгээр зогсдог.</p><p>Дотоод эсэргүүцэл <b>Rᵢ = ΔU/ΔI</b>.</p>",
    safety: LI ? "Li-ion эсийг 4.2 В-оос дээш цэнэглэх, 2.5 В-оос доош цэнэг алдуулах, 0 °C-аас доош цэнэглэх, богино холбох, цоолох, халаахыг хатуу хориглоно — <b>дулааны хяналтгүй задрал</b> (thermal runaway), гал, хорт утаа үүсч болно. Галд тэсвэртэй тавиур дээр, хяналттай ажиллана." : "Аккумуляторыг богино холбохгүй, хэт цэнэглэхгүй — халж, хий ялгаруулна. Гэмтсэн эсийг ашиглахгүй.",
    steps: ["Эсийг тавиурт суулгаж, 4 утсан (Кельвин) холболтоор анализаторт холбоно (бэлэн)", "Гүйдэл (C-хэмжээ), орчны температурыг тохируулна", `«Цэнэг алдах» дарж ${B.Vmin.toFixed(1)} В хүртэл цэнэг алдуулна`, "Багтаамж (мА·ц) ба энергийг (Вт·ц) тооцоолно", "«Rᵢ импульс» — дотоод эсэргүүцлийг хэмжинэ", LI ? "«Цэнэглэх»: CC → CV үе шатыг ажиглана" : "«Цэнэглэх»: −ΔV төгсгөлийг ажиглана", "Хуучрал (мөчлөг) ба температурын нөлөөг харьцуулна"],
    params: [
      { k: "c", n: "Гүйдэл (C-хэмжээ)", u: "C", min: 0.2, max: 2, step: 0.1, v: 0.5 },
      { k: "T", n: "Орчны температур", u: "°C", min: B.Tmin, max: 45, step: 1, v: 25 },
      { k: "n", n: "Хуучрал (мөчлөгийн тоо)", min: 0, max: LI ? 1500 : 800, step: 50, v: 0 },
    ],
    actions: [{ k: "dis", n: "Цэнэг алдах", pri: true, icon: "play" }, { k: "chg", n: "Цэнэглэх", icon: "bolt" }, { k: "pulse", n: "Rᵢ импульс", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, мин", y: "U, В · I, А", type: "line", series: [{ n: "U, В", c: "#2563eb" }, { n: "I, А", c: "#e11d48" }] },
    cols: ["Горим", "t, мин", "U, В", "I, А", "Q, мА·ц", "T, °C"],
    view: { pos: [0.4, 5.6, 9.2], target: [-0.1, 0.7, 0] },
    reset() { s = 1; Vp = 0; T = X.p.T; I = 0; mode = "idle"; tmin = 0; Qp = 0; E = 0; Ri = null; pulse = 0; done = ""; btns(); X.plotClear(); X.result(null); X.step(0); step(0.01); rV = V; rT = T; screens(); },
    onParam() { X.step(1); },
    onAction(k) {
      if (k === "dis") start("dis");
      else if (k === "chg") start("cc");
      else if (k === "pulse") doPulse();
      else if (k === "rec") { rowNow(); }
    },
    tick(dt, t) {
      let rem = dt * (mode === "idle" ? 1 : SPEED); while (rem > 1e-6) { const h = Math.min(2, rem); step(h); rem -= h; }
      if (mode !== "idle") {
        if (tmin - plotT >= 1 || plotT === 0) { plotT = tmin || 1e-6; X.plot(0, +tmin.toFixed(1), +V.toFixed(4)); X.plot(1, +tmin.toFixed(1), +Math.abs(I).toFixed(4)); }
        if (tmin - rowT >= 10) { rowT = tmin; rV = V; rowNow(); }
      }
      pulse = Math.max(0, pulse - dt);
      const sp = (I + (pulse > 0 ? 0.5 * C1 : 0)) / C1 * 2.5; lP.set(sp); lN.set(sp);
      cm.emissiveIntensity = clamp((T - 35) / 25, 0, 1) * 0.9;
      stM.emissive.copy(mode === "dis" ? cAmb : mode === "idle" ? cGrn : cRed); stM.emissiveIntensity = mode === "idle" ? 1.5 : (Math.sin(t * 5) > 0 ? 2.2 : 0.3);
      if (tk(dt)) { rV = V + X.noise(0.0005) - (pulse > 0 ? 0.5 * C1 * (Ri || R0e()) : 0); rT = T + X.noise(0.05); screens(); }
    },
    read: () => [["Хүчдэл U", rV.toFixed(3), "В"], ["Гүйдэл I", Math.abs(I).toFixed(3), "А"], ["Багтаамж Q", Qp.toFixed(0), "мА·ц"], ["Температур", rT.toFixed(1), "°C"], ["Дотоод эсэргүүцэл Rᵢ", Ri ? (Ri * 1000).toFixed(1) : "—", "мОм"]],
    busy: () => mode !== "idle",
    snap: () => ({ s: +s.toFixed(5), T: +T.toFixed(2), mode, tmin, Qp, E, Ri }),
    load(st) { if (!st) return; s = st.s ?? s; T = st.T ?? T; mode = st.mode || "idle"; tmin = st.tmin || 0; Qp = st.Qp || 0; E = st.E || 0; Ri = st.Ri ?? Ri; btns(); },
  };
};
}

/* ======================= MECH — механик: fall, incline, pend, visc, shake, dens ======================= */
{
const G = 9.805; // Улаанбаатар (φ ≈ 47.9°, 1350 м)
const pct = (a, b) => { const e = (a - b) / b * 100; return (e >= 0 ? "+" : "") + e.toFixed(1) + "%"; };
// photogate(X, K, {reach}) → {g, set(blocked)} — U хэлбэрийн фотохаалга; туяа локал (0.05, 0, 0)-д z тэнхлэгийн дагуу, нуруу −x талд
function photogate(X, K, o = {}) {
  const g = new X.T.Group(), dk = o.color || "#1f2937";
  const back = X.box(0.16, 0.34, 1.02, dk, { r: 0.5 }); back.position.set(-0.52, -0.17, 0); g.add(back);
  [-1, 1].forEach((s) => { const a = X.box(0.72, 0.34, 0.14, dk, { r: 0.5 }); a.position.set(-0.17, -0.17, s * 0.44); g.add(a); });
  const em = K.emMat("#ef4444", 0.4), led = new X.T.Mesh(new X.T.SphereGeometry(0.035, 10, 8), em); led.position.set(-0.3, 0.19, 0.44); g.add(led);
  const bm = X.cyl(0.006, 0.006, 0.74, K.glowMat("#ff3b3b", 0.45)); bm.rotation.x = Math.PI / 2; bm.position.set(0.05, 0, -0.37); g.add(bm);
  if (o.reach) { const bar = X.cyl(0.035, 0.035, o.reach, "#c7ccd4", { m: 0.85, r: 0.25 }); bar.rotation.z = Math.PI / 2; bar.position.set(-0.6, 0, 0); g.add(bar); const boss = X.box(0.22, 0.22, 0.22, "#374151", { m: 0.5 }); boss.position.set(-0.6 - o.reach, -0.11, 0); g.add(boss); }
  X.tag(g, o.tag || "Фотохаалга (ИУ гэрэл + фотодиод)");
  return { g, set(b) { em.emissiveIntensity = b ? 3 : 0.4; } };
}
// timer(X, x, z, ry, label) → {g, set(том, жижиг)} — дижитал дэлгэцтэй хэмжүүр
function timer(X, x, z, ry = 0, label = "Электрон секундомер", o = {}) {
  const w = o.w || 2.6, d = X.device({ w, h: 1.45, d: 1.5, color: o.color || "#e9edf3", label, labelY: 0.24, screen: { w: w * 0.82, h: 0.64, y: 0.95, px: 384 }, knobs: [] });
  X.add(d.g, x, 0, z, ry);
  [-0.6, 0, 0.6].forEach((bx, i) => { const b = X.cyl(0.09, 0.09, 0.06, ["#16a34a", "#dc2626", "#475569"][i]); b.position.set(bx, 1.45, 0.3); d.g.add(b); });
  X.tag(d.g, o.tag || label);
  let last = "";
  return { g: d.g, set(big, small = "") { const k = big + "|" + small; if (k === last) return; last = k;
    d.scr.set((c, W, H) => { c.shadowColor = "#7dffb2"; c.shadowBlur = 8; txt(c, big, W / 2, H * 0.4, Math.min(H * 0.48, W * 0.92 / (Math.max(6, big.length) * 0.6)), "#7dffb2", "center", 700, MONO); c.shadowBlur = 0; txt(c, small, W / 2, H * 0.83, Math.min(H * 0.17, W * 0.95 / (Math.max(10, small.length) * 0.55)), "#9fe8c0", "center", 700); }); } };
}
// polyfit2([[x,y],…]) → [c0, c1, c2] (y = c0 + c1·x + c2·x²)
function polyfit2(pts) {
  const S = [0, 0, 0, 0, 0], B = [0, 0, 0];
  for (const [x, y] of pts) { let p = 1; for (let k = 0; k < 5; k++) { S[k] += p; if (k < 3) B[k] += p * y; p *= x; } }
  const M = [[S[0], S[1], S[2], B[0]], [S[1], S[2], S[3], B[1]], [S[2], S[3], S[4], B[2]]];
  for (let i = 0; i < 3; i++) {
    let pv = i; for (let r = i + 1; r < 3; r++) if (Math.abs(M[r][i]) > Math.abs(M[pv][i])) pv = r;
    [M[i], M[pv]] = [M[pv], M[i]]; if (Math.abs(M[i][i]) < 1e-12) return null;
    for (let r = 0; r < 3; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let c = i; c < 4; c++) M[r][c] -= f * M[i][c]; }
  }
  return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]];
}
// Цуврал хэмжилтийн товчийг идэвхжүүлэх/хаах
const serBtn = (X, on) => X.act("ser", { disabled: on, on });

/* ----------------------- fall — чөлөөт уналт ----------------------- */
MECH.fall = (X, sub, K) => {
  const BALL = { s16: ["Ган бөмбөлөг ⌀16 мм", 0.008, 7850 * 4 / 3 * Math.PI * 0.008 ** 3, "#d4d8de"], s25: ["Ган бөмбөлөг ⌀25 мм", 0.0125, 7850 * 4 / 3 * Math.PI * 0.0125 ** 3, "#cfd4da"], pp: ["Хөндий хуванцар бөмбөлөг ⌀40 мм, 2.7 г", 0.02, 0.0027, "#f8fafc"] };
  const RHO_AIR = 1.05, CD = 0.47, DELAY = 0.0008 + X.rand(0, 0.0006), rodX = -1.35, bz = -0.2, lx = 0.15, yM = 11.9, padY = 0.47;
  const rB = () => BALL[X.p.ball][1] * 10, kd = () => { const [, r, m] = BALL[X.p.ball]; return RHO_AIR * CD * Math.PI * r * r / (2 * m); };
  /* ---- 3D ---- */
  X.add(X.rbox(3.4, 0.22, 2.2, 0.08, "#2b3340", { r: 0.4 }), -0.55, 0, bz);
  X.tag(X.add(X.cyl(0.07, 0.07, 12.8, "#c7ccd4", { m: 0.85, r: 0.25 }), rodX, 0.2, bz), "Штатив (1.3 м)");
  X.add(X.cyl(0.04, 0.04, 1.5, "#c7ccd4", { m: 0.85 }), rodX, yM + 0.66, bz).rotation.z = -Math.PI / 2;
  X.add(X.box(0.24, 0.24, 0.24, "#374151", { m: 0.5 }), rodX, yM + 0.54, bz);
  const coil = X.add(X.cyl(0.2, 0.2, 0.5, "#b45309", { r: 0.35, m: 0.4 }), lx, yM + 0.1, bz);
  X.add(X.cyl(0.07, 0.07, 0.12, "#9ca3af", { m: 0.85, r: 0.3 }), lx, yM, bz);
  const coilM = K.emMat("#22c55e", 2); const cled = X.add(new X.T.Mesh(new X.T.SphereGeometry(0.04, 10, 8), coilM), lx + 0.2, yM + 0.45, bz + 0.08);
  X.tag(coil, "Цахилгаан соронзон суллагч — дарж бөмбөлгийг суллах", () => release());
  const ball = X.add(X.sphere(1, "#d4d8de", { m: 0.9, r: 0.18, seg: 22 }), lx, 0, bz); X.tag(ball, "Бөмбөлөг");
  const gA = photogate(X, K, { reach: 0.85, tag: "1-р фотохаалга (эхлэл)" }), gB = photogate(X, K, { reach: 0.85, tag: "2-р фотохаалга (төгсгөл) — өндрийг h параметрээр" });
  X.add(gA.g); X.add(gB.g);
  X.tag(X.add(X.rbox(0.9, 0.25, 0.9, 0.06, "#7c2d12", { r: 0.9 }), lx, 0.22, bz), "Буух дэвсгэр (резин)");
  const tm = timer(X, 3.1, 0.6, -0.4);
  const lblH = X.label("", gB.g, { cls: "big" }); X.label("Цахилгаан соронз", [lx, yM + 1.25, bz]);
  /* ---- төлөв ---- */
  let st = "hang", y = 0, v = 0, t = 0, tMeas = null, vB = 0, landT = 0, data = [], series = null, links = [];
  const y0 = () => yM - 2 * rB(), yA = () => y0() - 0.03, yB = () => y0() - X.p.h / 10;
  function place() {
    const r = rB(); ball.scale.setScalar(Math.max(r, 0.11)); ball.material = X.mat(BALL[X.p.ball][3], X.p.ball === "pp" ? { r: 0.5 } : { m: 0.9, r: 0.18 });
    gA.g.position.set(lx - 0.05, yA(), bz); gB.g.position.set(lx - 0.05, yB(), bz);
    if (st === "hang") y = y0();
    links.forEach((l) => l.remove());
    const tp = K.at(tm.g, [-1.0, 0.7, -0.76]);
    links = [K.cable(K.at(gA.g, [-0.52, 0.0, 0.5]), tp, "#1f2937", { sag: 1.2 }), K.cable(K.at(gB.g, [-0.52, 0.0, 0.5]), [tp[0] + 0.3, tp[1], tp[2]], "#dc2626", { sag: 0.6 }), K.cable([lx, yM + 0.62, bz], [tp[0] + 0.6, tp[1], tp[2]], "#2563eb", { sag: 1.5 })];
    lblH.set(`h = ${X.p.h} см`);
  }
  function release() { if (st !== "hang") return false; st = "fall"; y = y0(); v = 0; t = 0; tMeas = null; coilM.emissiveIntensity = 0; X.step(1); return true; }
  const replot = () => X.plotSet(0, data.filter((d) => d.b === X.p.ball).map((d) => [+(d.t ** 2).toFixed(5), d.h]).sort((a, b) => a[0] - b[0]));
  function rec() {
    if (tMeas == null) { X.note("Эхлээд бөмбөлгийг суллаж хугацааг хэмжинэ үү", true); return; }
    const h = X.p.h / 100; data.push({ b: X.p.ball, h, t: tMeas });
    X.row([BALL[X.p.ball][0].split(",")[0], X.p.h, +tMeas.toFixed(4), +(tMeas ** 2).toFixed(5), +(2 * h / tMeas ** 2).toFixed(3)]);
    replot(); X.step(3); analyze();
  }
  function analyze() {
    const ds = data.filter((d) => d.b === X.p.ball); if (new Set(ds.map((d) => d.h)).size < 3) return;
    const f = X.linfit(ds.map((d) => [d.t ** 2, d.h])); if (!f) return;
    const g = 2 * f.a; X.step(4);
    X.result(`h–t² шулууны налалт ${f.a.toFixed(4)} м/с² → <b>g = 2·налалт = ${g.toFixed(3)} м/с²</b> (Улаанбаатарт g ≈ ${G} м/с², зөрүү ${pct(g, G)}), R² = ${f.r2.toFixed(5)}.` + (X.p.ball === "pp" ? " Хөнгөн бөмбөлөгт агаарын эсэргүүцэл мэдэгдэхүйц тул хурдатгал багасч, g бага гарна." : " Ган бөмбөлөгт агаарын эсэргүүцэл ба соронзны үлдэгдэл саатлын нөлөө 0.5%-иас бага."));
  }
  const tk = every(10);
  return {
    title: "Чөлөөт уналтын хурдатгал g-г фотохаалгаар тодорхойлох",
    goal: "Бөмбөлгийн унах хугацааг өөр өөр өндөрт хэмжиж, h–t² хамаарлын налалтаас чөлөөт уналтын хурдатгал g-г тодорхойлох; агаарын эсэргүүцлийн нөлөөг үнэлэх.",
    kit: ["Штатив 1.3 м, хавчаарууд", "Цахилгаан соронзон суллагч", "Фотохаалга 2 ш", "Электрон секундомер (0.1 мс)", "Ган бөмбөлөг ⌀16, ⌀25 мм; хөнгөн хуванцар бөмбөлөг", "Метр шугам", "Буух резин дэвсгэр"],
    theory: "<p>Анхны хурдгүй чөлөөт уналт: <b>h = g·t²/2</b> ⇒ h–t² график координатын эхээр дайрсан шулуун, налалт нь g/2, иймд <b>g = 2·налалт</b>.</p><p>Агаарын эсэргүүцэл F = ½ρC<sub>x</sub>Sv² нь хөнгөн, том биед мэдэгдэхүйц (хуванцар бөмбөлгийн эцсийн хурд ≈ 8.6 м/с).</p><p>g өргөрөг ба өндрөөс хамаарна: g ≈ 9.780(1 + 0.0053·sin²φ) − 3.1·10⁻⁶·H. Улаанбаатарт (φ = 47.9°, H ≈ 1350 м) <b>g ≈ 9.805 м/с²</b>.</p>",
    safety: "Бөмбөлөг унах замд гар, толгой бүү оруул. Штативыг тавцан дээр бат бэх тогтоож, унахаас сэргийлнэ.",
    steps: ["Фотохаалганы өндрийг h болгон тохируулж, бөмбөлгийг соронзонд өлгөнө (бэлэн)", "«Суллах» дарж бөмбөлгийг унагана — секундомер соронз салгахад эхэлнэ", "Бөмбөлөг 2-р фотохаалгыг огтлоход хугацаа t зогсно", "«Бүртгэх» — h, t-г хүснэгтэд нэмж, өндрийг өөрчлөн дор хаяж 5 удаа давтана", "h–t² графикийн налалтаас g = 2·налалт-ыг тооцоолно"],
    params: [{ k: "h", n: "Хаалга хоорондын өндөр h", u: "см", min: 20, max: 100, step: 5, v: 60 }, { k: "ball", n: "Бөмбөлөг", opts: Object.entries(BALL).map(([k, v]) => [k, v[0]]), v: "s16" }],
    actions: [{ k: "drop", n: "Суллах", pri: true, icon: "play" }, { k: "ser", n: "Цуврал (h = 20…100 см)", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t², с²", y: "h, м", type: "scatter", fit: true },
    cols: ["Бөмбөлөг", "h, см", "t, с", "t², с²", "2h/t², м/с²"],
    view: { pos: [5.5, 9.0, 21.5], target: [0.6, 6.0, 0] },
    reset() { st = "hang"; t = 0; tMeas = null; series = null; data = []; coilM.emissiveIntensity = 2; serBtn(X, false); X.plotClear(); X.result(null); X.step(0); place(); },
    onParam(k) { if (k === "ball") { place(); replot(); X.result(null); analyze(); } if (k === "h") place(); },
    onAction(k) {
      if (k === "drop") { if (!release()) X.note("Бөмбөлгийг соронзонд буцааж өлгөж байна…"); }
      else if (k === "ser") { series = { hs: [20, 40, 60, 80, 100], i: 0, go: false, rec: false }; serBtn(X, true); }
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (series) {
        if (st === "hang" && series.go && series.rec) { series.i++; series.go = series.rec = false; }
        if (st === "hang" && !series.go) { if (series.i >= series.hs.length) { series = null; serBtn(X, false); } else { X.setParam("h", series.hs[series.i]); place(); release(); series.go = true; } }
        else if (st === "land" && series.go && landT > 0.12 && !series.rec) { rec(); series.rec = true; }
      }
      if (st === "fall") {
        const n = Math.ceil(dt / 0.002), ds = dt / n, k = kd(), yb = yB();
        for (let i = 0; i < n; i++) {
          const yo = y; v += (G - k * v * Math.abs(v)) * ds; y -= v * ds * 10; t += ds;
          if (tMeas == null && yo > yb && y <= yb) { tMeas = t - ds + (yo - yb) / (yo - y) * ds + DELAY + X.noise(0.00012); vB = v; X.step(2); }
          if (y <= padY) { y = padY; st = "land"; landT = 0; break; }
        }
      } else if (st === "land") { landT += dt; if (landT > (series ? 0.25 : 1.2)) st = "ret"; }
      else if (st === "ret") { y = Math.min(y0(), y + dt * (series ? 30 : 14)); if (y >= y0()) { st = "hang"; coilM.emissiveIntensity = 2; } }
      const r = rB(); ball.position.y = y + r;
      gA.set(y <= yA() && y + 2 * r >= yA()); gB.set(y <= yB() && y + 2 * r >= yB());
      if (tk(dt)) tm.set(st === "fall" && tMeas == null ? (t + DELAY).toFixed(4) + " с" : tMeas != null ? tMeas.toFixed(4) + " с" : "0.0000 с", st === "hang" ? "БЭЛЭН · соронз асаалттай" : tMeas != null ? "ЗОГССОН · 2-р хаалга" : "ХЭМЖИЖ БАЙНА…");
    },
    read: () => [["Өндөр h", (X.p.h / 100).toFixed(3), "м"], ["Хугацаа t", tMeas != null ? tMeas.toFixed(4) : "—", "с"], ["2h/t²", tMeas ? (2 * X.p.h / 100 / tMeas ** 2).toFixed(3) : "—", "м/с²"], ["Хурд (2-р хаалга)", tMeas ? vB.toFixed(2) : "—", "м/с"]],
    busy: () => st !== "hang" || !!series,
    snap: () => ({ data: data.slice(-40), tMeas }),
    load(s) { if (!s) return; data = s.data || []; tMeas = s.tMeas ?? null; replot(); analyze(); },
  };
};

/* ----------------------- incline — налуу хавтгай ----------------------- */
MECH.incline = (X, sub, K) => {
  const SURF = { cart: ["Дугуйтай тэрэг, хөнгөн цагаан зам", 0.004, 0.008], tef: ["Модон блок, тефлон зам", 0.07, 0.1], wood: ["Модон блок, модон зам", 0.3, 0.42], rub: ["Резин ултай блок, модон зам", 0.62, 0.8] };
  const Lt = 10, DIST = 0.7, PX = 3.4, PY = 0.32, S0 = 0.15, T = X.T;
  /* ---- 3D ---- */
  X.add(X.rbox(0.7, 0.32, 1.2, 0.04, "#374151", { r: 0.4 }), PX - 0.15, 0, 0);
  const trk = X.add(new T.Group(), PX, PY, 0);
  const body = X.rbox(Lt, 0.1, 0.9, 0.03, "#b9c0c9", { m: 0.55, r: 0.35 }); body.position.x = -Lt / 2; trk.add(body); X.tag(body, "Налуу зам 1.0 м");
  [-0.33, 0.33].forEach((z) => { const r = X.box(Lt, 0.05, 0.04, "#8b95a1", { m: 0.7 }); r.position.set(-Lt / 2, 0.1, z); trk.add(r); });
  const sc = K.tex(1024, 32, (c) => { c.fillStyle = "#e7ebf0"; c.fillRect(0, 0, 1024, 32); for (let i = 0; i <= 100; i++) { const x = 8 + i * 10.08; c.fillStyle = "#1f2937"; c.fillRect(x, 0, 1.4, i % 10 ? (i % 5 ? 7 : 11) : 17); if (i % 10 === 0) txt(c, String(i), x, 25, 11, "#1f2937", "center", 700); } });
  const scp = K.plane(Lt, 0.1, sc.tex, { basic: false }); scp.rotation.x = -Math.PI / 2; scp.position.set(-Lt / 2, 0.101, 0.4); trk.add(scp);
  const bump = X.rbox(0.14, 0.32, 0.8, 0.03, "#dc2626"); bump.position.set(-0.07, 0.1, 0); trk.add(bump);
  const sen = new T.Group(); sen.position.set(-Lt + 0.05, 0.1, 0); trk.add(sen);
  sen.add(X.rbox(0.42, 0.5, 0.62, 0.05, "#1e293b", { r: 0.4 }));
  const grill = X.cyl(0.2, 0.2, 0.05, "#9ca3af", { m: 0.6 }); grill.rotation.z = -Math.PI / 2; grill.position.set(0.42, 0.25, 0); sen.add(grill);
  const senM = K.emMat("#22c55e", 0.3), sled = new T.Mesh(new T.SphereGeometry(0.03, 8, 6), senM); sled.position.set(0.2, 0.52, 0.2); sen.add(sled);
  X.tag(sen, "Хэт авианы хөдөлгөөний мэдрэгч (25 Гц)");
  const cart = new T.Group(); trk.add(cart);
  const cartG = new T.Group(); cart.add(cartG);
  const cb = X.rbox(1.0, 0.24, 0.6, 0.05, "#2563eb", { r: 0.45 }); cb.position.y = 0.12; cartG.add(cb);
  const wheels = [[-0.33, -1], [0.33, -1], [-0.33, 1], [0.33, 1]].map(([wx, s]) => { const w = X.cyl(0.085, 0.085, 0.06, "#111827", { r: 0.6 }); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.085, s > 0 ? 0.3 : -0.36); cartG.add(w); return w; });
  const blockG = new T.Group(); cart.add(blockG);
  blockG.add(X.rbox(0.9, 0.38, 0.56, 0.04, "#b98552", { r: 0.75 }));
  const sole = X.box(0.9, 0.04, 0.56, "#1f2937", { r: 0.9 }); blockG.add(sole);
  const wts = [0, 1, 2].map((i) => { const w = X.cyl(0.13, 0.13, 0.12, "#c9a227", { m: 0.85, r: 0.3 }); w.position.set(0, 0.38 + i * 0.125, 0); cart.add(w); return w; });
  X.tag(cart, "Тэрэг / блок — дарж суллах", () => go());
  const sup = X.add(new T.Group(), 0, 0, -0.78);
  sup.add(X.rbox(0.9, 0.15, 0.9, 0.04, "#2b3340", { r: 0.4 }));
  const rod = X.cyl(0.06, 0.06, 8.6, "#c7ccd4", { m: 0.85, r: 0.25 }); rod.position.y = 0.15; sup.add(rod);
  const boss = X.box(0.22, 0.22, 0.22, "#374151", { m: 0.5 }); sup.add(boss);
  const pin = X.cyl(0.035, 0.035, 0.78, "#c7ccd4", { m: 0.85 }); pin.rotation.x = Math.PI / 2; sup.add(pin);
  X.tag(sup, "Өндөр тохируулах штатив");
  const lg = X.device({ w: 2.8, h: 1.9, d: 1.3, label: "Мэдээлэл цуглуулагч", labelY: 0.22, screen: { w: 2.45, h: 1.25, y: 1.12, px: 448 } });
  X.add(lg.g, 5.3, 0, -1.2, -0.45); X.tag(lg.g, "Мэдээлэл цуглуулагч — s(t), v(t)");
  const lblTh = X.label("", [PX + 0.2, 0.05, 1.3], { cls: "big" }); X.label("Хөдөлгөөний мэдрэгч", sen);
  /* ---- төлөв ---- */
  let st = "idle", s = 0, v = 0, t = 0, endT = 0, samp = [], acc = 0, aMeas = null, runTh = 0, data = [], series = null, link = null;
  const th = () => X.p.th * Math.PI / 180, mus = () => SURF[X.p.sf];
  function setAngle() {
    const a = th(); trk.rotation.z = -a;
    const ex = PX - Lt * Math.cos(a), ey = PY + Lt * Math.sin(a);
    sup.position.x = ex; boss.position.set(0, ey - 0.11, 0); pin.position.set(0, ey - 0.06, 0);
    link?.remove(); link = K.cable(K.at(sen, [0, 0.3, -0.3]), K.at(lg.g, [-1.1, 0.6, -0.66]), "#1f2937", { sag: 0.8 });
    lblTh.set(`θ = ${X.p.th}°  ·  sin θ = ${Math.sin(a).toFixed(3)}`);
  }
  function setBody() { const c = X.p.sf === "cart"; cartG.visible = c; blockG.visible = !c; sole.visible = X.p.sf === "rub"; const n = clamp(Math.round((X.p.m - 0.25) / 0.25), 0, 3); wts.forEach((w, i) => { w.visible = i < n; w.position.y = (c ? 0.24 : 0.38) + i * 0.125; }); }
  function go() {
    if (st === "run" || st === "ret") return;
    if (st !== "idle") { st = "ret"; X.note("Эхлэл рүү буцааж байна — дахин дарна уу"); return; }
    st = "run"; s = 0; v = 0; t = 0; acc = 0; samp = [[0, S0 + X.noise(0.0008)]]; aMeas = null; runTh = X.p.th; X.step(1);
  }
  function finish(moved) {
    endT = 0;
    if (!moved) { st = "stuck"; aMeas = 0; X.note(`Хөдлөхгүй: tan θ = ${Math.tan(th()).toFixed(3)} нь тайван үрэлтийн коэффициентээс бага`); return; }
    st = "end"; const c = polyfit2(samp); aMeas = c ? 2 * c[2] : null; X.step(2);
  }
  const replot = () => X.plotSet(0, data.filter((d) => d.sf === X.p.sf && d.a > 0).map((d) => { const a = d.th * Math.PI / 180; return [+Math.tan(a).toFixed(4), +(d.a / Math.cos(a)).toFixed(4)]; }).sort((p, q) => p[0] - q[0]));
  function rec() {
    if (aMeas == null || (st !== "end" && st !== "stuck")) { X.note("Эхлээд тэргийг суллаж хөдөлгөөнийг хэмжинэ үү", true); return; }
    const a = runTh * Math.PI / 180; data.push({ sf: X.p.sf, th: runTh, a: aMeas });
    X.row([SURF[X.p.sf][0].split(",")[0], runTh, X.p.m, +aMeas.toFixed(3), +Math.tan(a).toFixed(4), +(aMeas / Math.cos(a)).toFixed(3)]);
    replot(); X.step(3); analyze();
  }
  function analyze() {
    const ds = data.filter((d) => d.sf === X.p.sf), mv = ds.filter((d) => d.a > 0), stk = ds.filter((d) => d.a <= 0);
    if (new Set(mv.map((d) => d.th)).size < 3) return;
    const f = X.linfit(mv.map((d) => { const a = d.th * Math.PI / 180; return [Math.tan(a), d.a / Math.cos(a)]; })); if (!f) return;
    const g = f.a, mu = -f.b / f.a, mk = SURF[X.p.sf][1]; X.step(4);
    const thS = stk.length ? Math.max(...stk.map((d) => d.th)) : null, thM = Math.min(...mv.map((d) => d.th));
    X.result(`a/cos θ = g·tan θ − μg шулуун: налалт → <b>g = ${g.toFixed(2)} м/с²</b> (${pct(g, G)}), огтлолоос <b>μ<sub>гулс</sub> = ${Math.max(0, mu).toFixed(3)}</b> (лавлах ≈ ${mk}), R² = ${f.r2.toFixed(4)}.` + (thS != null ? ` Тайван үрэлт: ${thS}°-д хөдлөөгүй, ${thM}°-д хөдөлсөн ⇒ ${Math.tan(thS * Math.PI / 180).toFixed(2)} < μ<sub>тайван</sub> < ${Math.tan(thM * Math.PI / 180).toFixed(2)}.` : "") + " Масс хурдатгалд нөлөөлөхгүй.");
  }
  const tk = every(8);
  function screen() {
    lg.scr.set((c, W, H) => {
      const tmx = Math.max(1.5, Math.ceil((samp.length ? samp[samp.length - 1][0] : 0) * 2) / 2), ph = H * 0.36;
      txt(c, aMeas != null ? `a = ${aMeas.toFixed(3)} м/с²` : st === "run" ? "Хэмжиж байна…" : "Бэлэн", 10, H * 0.07, H * 0.075, "#fde68a", "left", 800);
      txt(c, `t ≤ ${tmx} с`, W - 10, H * 0.07, H * 0.06, "#94a3b8", "right", 700);
      plotOn(c, 8, H * 0.14, W - 16, ph, { xr: [0, tmx], yr: [0, 1], grid: [6, 4], bg: "#08130e", traces: [{ pts: samp, c: "#4ade80", w: 2 }], yl: "s, м", xl: "t, с" });
      const vs = []; for (let i = 2; i < samp.length; i++) vs.push([samp[i - 1][0], (samp[i][1] - samp[i - 2][1]) / (samp[i][0] - samp[i - 2][0])]);
      plotOn(c, 8, H * 0.58, W - 16, ph, { xr: [0, tmx], yr: [0, 3], grid: [6, 4], bg: "#08130e", traces: [{ pts: vs, c: "#facc15", w: 2 }], yl: "v, м/с", xl: "t, с" });
    });
  }
  return {
    title: "Налуу хавтгай дээрх хөдөлгөөн ба үрэлт",
    goal: "Налуу хавтгай дээрх биеийн хурдатгалыг хөдөлгөөний мэдрэгчээр хэмжиж, a = g(sin θ − μ cos θ) хамаарлыг шалгах; g ба гулсах үрэлтийн коэффициент μ-г тодорхойлох, тайван үрэлтийн хязгаарын өнцгийг олох.",
    kit: ["Хөнгөн цагаан налуу зам 1.0 м (см хуваарьтай)", "Дугуйтай тэрэг, модон блок (мод, тефлон, резин ул)", "Нэмэлт ачаа 0.25 кг × 3", "Хэт авианы хөдөлгөөний мэдрэгч", "Мэдээлэл цуглуулагч", "Штатив, өнцөг хэмжигч"],
    theory: "<p>Налуу дээр биед хүндийн хүчний бүрдэл mg·sin θ, үрэлтийн хүч F = μN = μmg·cos θ үйлчилнэ: <b>a = g(sin θ − μ cos θ)</b> — масс хамаарахгүй.</p><p>Шугаман хэлбэр: <b>a / cos θ = g·tan θ − μg</b> ⇒ налалт = g, огтлол = −μg.</p><p>Тайван үрэлт: tan θ ≤ μ<sub>тайван</sub> үед бие хөдлөхгүй (μ<sub>тайван</sub> &gt; μ<sub>гулс</sub>). Ойролцоо утга: мод–мод 0.25–0.5, тефлон 0.04–0.1, резин–мод 0.6–0.9; дугуйтай тэрэг (өнхрөх) ≈ 0.005.</p><p>Мэдрэгч s(t)-г 25 Гц-ээр хэмжинэ; s = s₀ + v₀t + at²/2 квадрат тааруулгаас a-г олно.</p>",
    steps: ["Замын өнцгийг θ болгож, тэрэг/блокыг дээд хэсэгт байрлуулна (бэлэн)", "«Суллах» дарж хөдөлгөөнийг мэдрэгчээр бүртгэнэ", "s(t) квадрат тааруулгаас хурдатгал a-г олно", "«Бүртгэх» — өнцгийг өөрчилж дор хаяж 4 удаа давтана", "a/cos θ – tan θ графикаас g ба μ-г тооцоолно"],
    params: [{ k: "th", n: "Налалтын өнцөг θ", u: "°", min: 3, max: 45, step: 1, v: 20 }, { k: "sf", n: "Бие / гадаргуу", opts: Object.entries(SURF).map(([k, v]) => [k, v[0]]), v: "cart" }, { k: "m", n: "Биеийн масс m", u: "кг", min: 0.25, max: 1.0, step: 0.25, v: 0.5 }],
    actions: [{ k: "go", n: "Суллах", pri: true, icon: "play" }, { k: "ser", n: "Цуврал (5 өнцөг)", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "tan θ", y: "a / cos θ, м/с²", type: "scatter", fit: true },
    cols: ["Бие", "θ, °", "m, кг", "a, м/с²", "tan θ", "a/cos θ"],
    view: { pos: [-0.2, 7.2, 16.2], target: [-0.4, 2.4, 0] },
    reset() { st = "idle"; s = v = t = 0; samp = []; aMeas = null; data = []; series = null; serBtn(X, false); X.plotClear(); X.result(null); X.step(0); setAngle(); setBody(); screen(); },
    onParam(k) { if (k === "th") { if (st !== "idle") st = "ret"; setAngle(); } if (k === "sf" || k === "m") { setBody(); if (k === "sf") { replot(); X.result(null); analyze(); } } },
    onAction(k) {
      if (k === "go") go();
      else if (k === "ser") { const t0 = Math.ceil(Math.atan(SURF[X.p.sf][2]) * 180 / Math.PI) + 3, ths = [0, 1, 2, 3, 4].map((i) => Math.min(45, Math.round(t0 + (42 - t0) * i / 4))); series = { ths, i: 0, go: false, rec: false }; serBtn(X, true); if (st !== "idle") st = "ret"; }
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (series) {
        if (st === "idle" && series.go && series.rec) { series.i++; series.go = series.rec = false; }
        if (st === "idle" && !series.go) { if (series.i >= series.ths.length) { series = null; serBtn(X, false); } else { X.setParam("th", series.ths[series.i]); setAngle(); go(); series.go = true; } }
        else if ((st === "end" || st === "stuck") && series.go && !series.rec && endT > 0.15) { rec(); series.rec = true; st = "ret"; }
      }
      const [, mk, ms] = mus(), a0 = th(), moving = Math.tan(a0) > ms, a = moving ? G * (Math.sin(a0) - mk * Math.cos(a0)) : 0;
      if (st === "run") {
        t += dt; s += v * dt + a * dt * dt / 2; v += a * dt; acc += dt;
        while (acc >= 0.04) { acc -= 0.04; const tt = samp.length * 0.04; if (tt <= t) samp.push([+tt.toFixed(3), S0 + Math.min(s, DIST) + X.noise(0.0008)]); }
        if (s >= DIST) { s = DIST; finish(true); } else if (!moving && t > 1.5) finish(false);
      } else if (st === "end" || st === "stuck") endT += dt;
      else if (st === "ret") { s = Math.max(0, s - dt * (series ? 2.5 : 1.0)); v = 0; if (s <= 0) { st = "idle"; samp = []; } }
      cart.position.set(-Lt + 1.0 + s * 10, 0.1, 0);
      const wa = -s * 10 / 0.085; wheels.forEach((w) => (w.rotation.y = wa));
      senM.emissiveIntensity = st === "run" ? (Math.sin(t * 60) > 0 ? 3 : 0.3) : 0.3;
      if (tk(dt)) screen();
    },
    read: () => [["Өнцөг θ", String(X.p.th), "°"], ["Зам s", (s * 100).toFixed(1), "см"], ["Хурд v", v.toFixed(2), "м/с"], ["Хурдатгал a", aMeas != null ? aMeas.toFixed(3) : "—", "м/с²"], ["tan θ", Math.tan(th()).toFixed(3)]],
    busy: () => st === "run" || st === "ret" || !!series,
    snap: () => ({ data: data.slice(-40) }),
    load(s2) { if (!s2) return; data = s2.data || []; replot(); analyze(); },
  };
};

/* ----------------------- pend — математик дүүжин ----------------------- */
MECH.pend = (X, sub, K) => {
  const BOB = { st: ["Ган бөмбөлөг ⌀25 мм, 64 г", 0.125, "#cfd4da", 0.004], br: ["Гууль бөмбөлөг ⌀25 мм, 70 г", 0.125, "#c9a227", 0.004], wd: ["Модон бөмбөлөг ⌀40 мм, 20 г", 0.2, "#b98552", 0.03] };
  const PX = 0, PY = 11.8, PZ = -0.3, T = X.T, LOFF = X.noise(0.0006);
  /* ---- 3D ---- */
  X.add(X.rbox(3.2, 0.22, 2.2, 0.08, "#2b3340", { r: 0.4 }), -1.3, 0, PZ);
  X.tag(X.add(X.cyl(0.07, 0.07, 12.4, "#c7ccd4", { m: 0.85, r: 0.25 }), -2.4, 0.2, PZ), "Штатив");
  X.add(X.cyl(0.045, 0.045, 2.4, "#c7ccd4", { m: 0.85 }), -2.4, PY + 0.32, PZ).rotation.z = -Math.PI / 2;
  X.add(X.box(0.24, 0.24, 0.24, "#374151", { m: 0.5 }), -2.4, PY + 0.2, PZ);
  X.tag(X.add(X.box(0.32, 0.3, 0.32, "#374151", { m: 0.5 }), PX, PY, PZ), "Хавчих тулгуур (хуваагдсан шаант)");
  const pro = K.tex(512, 256, (c) => {
    c.clearRect(0, 0, 512, 256); c.fillStyle = "rgba(230,240,255,.55)"; c.beginPath(); c.moveTo(6, 0); c.arc(256, 0, 250, 0, Math.PI); c.closePath(); c.fill();
    c.strokeStyle = "#1e3a8a"; c.lineWidth = 2; c.beginPath(); c.arc(256, 0, 248, 0, Math.PI); c.stroke();
    for (let d = -90; d <= 90; d++) { const a = Math.PI / 2 + d * Math.PI / 180, r2 = 248 - (d % 10 ? (d % 5 ? 10 : 18) : 28); c.lineWidth = d % 10 ? 1 : 2; c.beginPath(); c.moveTo(256 + Math.cos(a) * 248, Math.sin(a) * 248); c.lineTo(256 + Math.cos(a) * r2, Math.sin(a) * r2); c.stroke(); if (d % 10 === 0 && Math.abs(d) < 90) txt(c, String(Math.abs(d)), 256 + Math.cos(a) * 200, Math.sin(a) * 200, 15, "#1e3a8a", "center", 700); }
  });
  const prot = K.plane(2.6, 1.3, pro.tex, { op: 0.95, side: 2 }); prot.position.set(PX, PY - 0.65, PZ - 0.08); X.g.add(prot); X.tag(prot, "Өнцөг хэмжигч (транспортир)");
  const pv = X.add(new T.Group(), PX, PY, PZ);
  const str = X.cyl(0.008, 0.008, 1, "#f1f5f9", { r: 0.8 }); pv.add(str);
  const bob = X.sphere(1, "#cfd4da", { m: 0.9, r: 0.2, seg: 22 }); pv.add(bob); X.tag(bob, "Дүүжингийн бөмбөлөг — дарж суллах", () => release());
  const gate = photogate(X, K, { tag: "Фотохаалга (тэнцвэрийн байрлалд)" }); gate.g.rotation.z = Math.PI / 2; X.add(gate.g);
  X.add(X.rbox(0.8, 0.12, 0.8, 0.04, "#2b3340"), PX, 0, PZ);
  const post = X.add(X.cyl(0.04, 0.04, 1, "#c7ccd4", { m: 0.85 }), PX, 0.12, PZ);
  const tm = timer(X, 3.4, 0.6, -0.4, "Фотохаалганы таймер");
  const lblL = X.label("", [PX + 0.9, PY - 0.3, PZ], { cls: "big" });
  /* ---- төлөв ---- */
  let th = 0, om = 0, swing = false, pull = null, tS = 0, N = 0, t0 = 0, t10 = null, data = [], series = null, link = null, aRel = 0;
  const Lm = () => X.p.L / 100 + LOFF, rb = () => BOB[X.p.bob][1], gam = () => BOB[X.p.bob][3];
  const accF = (a, w) => -(G / Lm()) * Math.sin(a) - gam() * w;
  function rk(h) { const k1a = om, k1b = accF(th, om), k2a = om + k1b * h / 2, k2b = accF(th + k1a * h / 2, k2a), k3a = om + k2b * h / 2, k3b = accF(th + k2a * h / 2, k3a), k4a = om + k3b * h, k4b = accF(th + k3a * h, k4a); th += h / 6 * (k1a + 2 * k2a + 2 * k3a + k4a); om += h / 6 * (k1b + 2 * k2b + 2 * k3b + k4b); }
  function place() {
    const L = X.p.L / 10, r = rb(); str.scale.y = L - r; str.position.y = -(L - r); bob.position.y = -L; bob.scale.setScalar(Math.max(r * 1.5, 0.18)); bob.material = X.mat(BOB[X.p.bob][2], X.p.bob === "wd" ? { r: 0.7 } : { m: 0.9, r: 0.2 });
    const gy = PY - L - 0.05; gate.g.position.set(PX, gy, PZ); post.scale.y = Math.max(0.1, gy - 0.6 - 0.12);
    link?.remove(); link = K.cable(K.at(gate.g, [-0.52, 0, 0.5]), K.at(tm.g, [-1.0, 0.7, -0.76]), "#1f2937", { sag: 0.6 });
    lblL.set(`L = ${X.p.L} см`);
  }
  function release() { pull = { t: 0, from: th, to: X.p.a0 * Math.PI / 180 }; swing = false; t10 = null; N = 0; X.step(1); }
  const replot = () => X.plotSet(0, data.map((d) => [d.L / 100, +(d.T ** 2).toFixed(5)]).sort((a, b) => a[0] - b[0]));
  function rec() {
    if (t10 == null) { X.note("Эхлээд 10 хэлбэлзлийн хугацааг хэмжинэ үү", true); return; }
    const T1 = t10 / 10; data.push({ L: X.p.L, a: aRel, T: T1 });
    X.row([X.p.L, aRel, +t10.toFixed(3), +T1.toFixed(4), +(T1 * T1).toFixed(4)]); replot(); X.step(4); analyze();
  }
  function analyze() {
    const sm = data.filter((d) => d.a <= 15), ds = new Set(sm.map((d) => d.L)).size >= 3 ? sm : data;
    if (new Set(ds.map((d) => d.L)).size < 3) return;
    const f = X.linfit(ds.map((d) => [d.L / 100, d.T * d.T])); if (!f) return;
    const g = 4 * Math.PI * Math.PI / f.a; let extra = "";
    for (const d1 of data) for (const d2 of data) if (d1.L === d2.L && d2.a - d1.a >= 15 && !extra) { const th0 = d2.a * Math.PI / 180, t1 = d1.a * Math.PI / 180, thr = (1 + th0 * th0 / 16) / (1 + t1 * t1 / 16); extra = ` Далайцын нөлөө: L = ${d1.L} см-д θ₀ ${d1.a}° → ${d2.a}° болоход T ${((d2.T / d1.T - 1) * 100).toFixed(2)}% өссөн (онол 1 + θ₀²/16 ⇒ ${((thr - 1) * 100).toFixed(2)}%).`; }
    X.result(`T²–L шулууны налалт ${f.a.toFixed(3)} с²/м → <b>g = 4π²/налалт = ${g.toFixed(3)} м/с²</b> (Улаанбаатарт ${G}, зөрүү ${pct(g, G)}), R² = ${f.r2.toFixed(5)}.` + extra);
  }
  const tk = every(10);
  return {
    title: "Математик дүүжингээр g-г тодорхойлох",
    goal: "Дүүжингийн хэлбэлзлийн үе урт L-ээс хэрхэн хамаарахыг фотохаалгаар хэмжиж, T²–L графикийн налалтаас g-г тодорхойлох; далайц ба массын нөлөөг шалгах.",
    kit: ["Штатив, хавчих тулгуур", "Сунадаггүй нимгэн утас", "Ган, гууль, модон бөмбөлөг", "Фотохаалга ба таймер (0.1 мс)", "Өнцөг хэмжигч (транспортир)", "Метр шугам"],
    theory: "<p>Бага далайцтай математик дүүжин: <b>T = 2π√(L/g)</b> ⇒ T² = (4π²/g)·L — T²–L шулуун, налалт k = 4π²/g ⇒ <b>g = 4π²/k</b>.</p><p>Далайц ихсэхэд үе уртасна: T ≈ T₀(1 + θ₀²/16 + 11θ₀⁴/3072) (θ₀ радианаар) — 10°-д 0.2%, 30°-д 1.7%.</p><p>Үе масс, бодисоос хамаарахгүй; харин агаарын эсэргүүцэл далайцыг аажим бууруулна (унтралт). 10 хэлбэлзлийн хугацааг хэмжиж T = t₁₀/10 гэж хэмжилтийн харьцангуй алдааг багасгана.</p>",
    steps: ["Утасны уртыг L болгож, бөмбөлгийн төвөөс тулгуур хүртэл хэмжинэ (бэлэн)", "«Суллах» — бөмбөлгийг θ₀ өнцөгт татаж тавина", "Фотохаалга 10 бүтэн хэлбэлзлийн хугацаа t₁₀-ыг хэмжинэ", "Өөр уртаар (дор хаяж 4) давтана", "«Бүртгэх» — T = t₁₀/10, T²-ыг хүснэгтэд нэмж, T²–L графикаас g-г олно"],
    params: [{ k: "L", n: "Утасны урт L", u: "см", min: 20, max: 100, step: 5, v: 60 }, { k: "a0", n: "Эхний өнцөг θ₀", u: "°", min: 3, max: 40, step: 1, v: 8 }, { k: "bob", n: "Бөмбөлөг", opts: Object.entries(BOB).map(([k, v]) => [k, v[0]]), v: "st" }],
    actions: [{ k: "rel", n: "Суллах", pri: true, icon: "play" }, { k: "ser", n: "Цуврал (L = 30…90 см)", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "L, м", y: "T², с²", type: "scatter", fit: true },
    cols: ["L, см", "θ₀, °", "t₁₀, с", "T, с", "T², с²"],
    view: { pos: [4.6, 8.6, 21.0], target: [0.3, 6.2, 0] },
    reset() { th = om = 0; swing = false; pull = null; t10 = null; N = 0; data = []; series = null; serBtn(X, false); X.plotClear(); X.result(null); X.step(0); place(); },
    onParam(k) { if (k === "L" || k === "bob") { swing = false; pull = null; th = om = 0; t10 = null; place(); } },
    onAction(k) {
      if (k === "rel") release();
      else if (k === "ser") { X.setParam("a0", 8); series = { Ls: [30, 50, 70, 90], i: 0, go: false }; serBtn(X, true); }
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (series && !pull) {
        if (series.go && t10 != null) { rec(); series.i++; series.go = false; }
        if (!series.go) { if (series.i >= series.Ls.length) { series = null; serBtn(X, false); } else { X.setParam("L", series.Ls[series.i]); swing = false; th = om = 0; place(); release(); series.go = true; } }
      }
      if (pull) { pull.t += dt; const k = Math.min(1, pull.t / 0.5); th = lerp(pull.from, pull.to, k * k * (3 - 2 * k)); if (k >= 1) { pull = null; swing = true; om = 0; tS = 0; N = 0; aRel = X.p.a0; } }
      else if (swing) {
        const h = 1 / 400, n = Math.ceil(dt * (series ? 8 : 1) / h);
        for (let i = 0; i < n; i++) {
          const pth = th; rk(h); tS += h;
          if (pth !== 0 && Math.sign(pth) !== Math.sign(th) && t10 == null) {
            const tc = tS - h + Math.abs(pth) / (Math.abs(pth) + Math.abs(th)) * h;
            if (N === 0) { t0 = tc; X.step(2); } N++;
            if (N === 21) { t10 = tc - t0 + X.noise(0.0002); X.step(3); }
          }
        }
      }
      pv.rotation.z = th;
      gate.set(Math.abs(Math.sin(th)) * X.p.L / 10 < rb());
      if (tk(dt)) {
        const per = Math.max(0, Math.floor((N - 1) / 2));
        if (t10 != null) tm.set(`10T = ${t10.toFixed(3)} с`, `T = ${(t10 / 10).toFixed(4)} с · θ₀ = ${aRel}°`);
        else if (swing && N > 0) tm.set(`${(tS - t0).toFixed(3)} с`, `хэлбэлзэл ${per} / 10`);
        else tm.set("0.000 с", swing ? "эхний огтлолтыг хүлээж байна" : "БЭЛЭН");
      }
    },
    read: () => [["Урт L", (X.p.L / 100).toFixed(2), "м"], ["Хазайлт θ", (th * 180 / Math.PI).toFixed(1), "°"], ["Хэлбэлзэл", String(Math.max(0, Math.min(10, Math.floor((N - 1) / 2)))), "/ 10"], ["Үе T", t10 != null ? (t10 / 10).toFixed(4) : "—", "с"], ["2π√(L/g)", (2 * Math.PI * Math.sqrt(X.p.L / 100 / G)).toFixed(4), "с"]],
    busy: () => swing || !!pull || !!series,
    snap: () => ({ data: data.slice(-40), t10 }),
    load(s) { if (!s) return; data = s.data || []; t10 = s.t10 ?? null; replot(); analyze(); },
  };
};
/* ----------------------- visc — унах бөмбөлгийн (Стоксын) вискозиметр ----------------------- */
MECH.visc = (X, sub, K) => {
  const OIL = sub === "oil", T = X.T;
  const GLY = [[0, 12.07], [10, 3.95], [15, 2.33], [20, 1.41], [25, 0.934], [30, 0.612], [35, 0.418], [40, 0.284], [45, 0.2], [50, 0.142], [60, 0.0813]];
  const SAE = { "0w20": ["SAE 0W-20", 44, 8.4, 0.846], "5w30": ["SAE 5W-30", 64, 10.9, 0.853], "10w40": ["SAE 10W-40", 96, 14.4, 0.866], "15w40": ["SAE 15W-40", 110, 14.8, 0.874], s50: ["SAE 50 (нэг зэрэглэлийн)", 200, 18.5, 0.889] };
  const J300 = [[20, 6.9, 9.3], [30, 9.3, 12.5], [40, 12.5, 16.3], [50, 16.3, 21.9], [60, 21.9, 26.1]];
  const BALLS = OIL ? { g05: ["Шилэн ⌀0.5 мм", 0.25e-3, 2500], g1: ["Шилэн ⌀1 мм", 0.5e-3, 2500], g2: ["Шилэн ⌀2 мм", 1.0e-3, 2500], s2: ["Ган ⌀2 мм", 1.0e-3, 7850] }
    : { s2: ["Ган ⌀2 мм", 1.0e-3, 7850], s3: ["Ган ⌀3 мм", 1.5e-3, 7850], s4: ["Ган ⌀4 мм", 2.0e-3, 7850], s5: ["Ган ⌀5 мм", 2.5e-3, 7850] };
  const RT = 0.032, DIST = 0.4, cx = -1.2, yS = 6.5, yA = 5.7, yB = 1.7, yBot = 0.26, U = OIL ? 1000 : 1, UN = OIL ? "мПа·с" : "Па·с";
  const visG = (t) => { for (let i = 1; i < GLY.length; i++) if (t <= GLY[i][0] || i === GLY.length - 1) { const [t0, a] = GLY[i - 1], [t1, b] = GLY[i]; return Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * (t - t0) / (t1 - t0)); } return 1; };
  const rhoF = (t) => OIL ? SAE[X.p.g][3] * 1000 * (1 - 0.00065 * (t - 15)) : 1261 - 0.65 * (t - 20);
  function nuOil(t) { const [, n40, n100] = SAE[X.p.g], Z = (n) => Math.log10(Math.log10(n + 0.7)), l1 = Math.log10(313.15), l2 = Math.log10(373.15), B = (Z(n40) - Z(n100)) / (l2 - l1), A = Z(n40) + B * l1; return 10 ** (10 ** (A - B * Math.log10(t + 273.15))) - 0.7; }
  const etaT = (t) => OIL ? nuOil(t) * 1e-6 * rhoF(t) : visG(t);
  const fwall = (r) => { const k = r / RT; return 1 - 2.104 * k + 2.09 * k ** 3 - 0.95 * k ** 5; };
  // Шиллер–Науманн: C_D = 24/Re·(1 + 0.15·Re^0.687) — эцсийн хурд + хананы (Факсен) нөлөө
  function vTerm(t, bk = X.p.b) {
    const [, r, rb] = BALLS[bk], rf = rhoF(t), eta = etaT(t), vs = 2 * r * r * (rb - rf) * G / (9 * eta);
    let v = vs; for (let i = 0; i < 80; i++) { const Re = rf * v * 2 * r / eta; v = 0.5 * v + 0.5 * vs / (1 + 0.15 * Re ** 0.687); }
    const fw = fwall(r); return { v: v * fw, eta, rf, rb, r, fw, Re: rf * v * fw * 2 * r / eta };
  }
  const liqC = () => OIL ? mix("#e0a43a", "#6b3509", Object.keys(SAE).indexOf(X.p.g) / 4) : "#f5efc9";
  /* ---- 3D ---- */
  const cyl = X.vessel("cyl", { r: 0.34, h: 7.2, color: liqC(), op: OIL ? 0.8 : 0.42, level: 0.929, marks: 68, every: 10, markLabels: (i) => i });
  X.add(cyl.g, cx, 0, 0); X.tag(cyl.g, OIL ? "Шилэн цилиндр ⌀64 мм — моторын тос" : "Шилэн цилиндр ⌀64 мм — глицерин (≥99%)");
  const jk = X.add(X.cyl(0.56, 0.56, 6.3, X.glass(), { open: true, seg: 36 }), cx, 0.35, 0); jk.renderOrder = 2; X.tag(jk, "Усан хүрэм — термостатаас ус эргэлдэнэ");
  [0.3, 6.6].forEach((y) => X.add(X.cyl(0.58, 0.58, 0.14, "#334155", { open: true, r: 0.6 }), cx, y, 0));
  const ring = (y, n) => { const m = X.add(new T.Mesh(new T.TorusGeometry(0.355, 0.028, 8, 36), X.mat("#111827", { r: 0.8 })), cx, y, 0); m.rotation.x = Math.PI / 2; X.tag(m, n); };
  ring(yA, "А тэмдэг (резин цагираг) — эндээс хугацааг эхлүүлнэ"); ring(yB, "Б тэмдэг — хугацааг зогсооно (зай 40 см)");
  const ball = X.add(X.sphere(1, "#cfd4da", { m: 0.9, r: 0.2, seg: 16 }), cx, yS + 0.35, 0.05); X.tag(ball, "Бөмбөлөг — дарж хаях", () => drop());
  const thm = X.add(X.cyl(0.032, 0.032, 6.1, X.glass(), { seg: 12 }), cx - 0.2, 0.6, -0.12); thm.renderOrder = 2; X.tag(thm, "Термометр (0.1 °C)");
  const thr = X.add(X.cyl(0.012, 0.012, 1, "#dc2626"), cx - 0.2, 0.7, -0.12);
  const ts = X.device({ w: 1.9, h: 1.3, d: 1.4, label: "Термостат", labelY: 0.22, screen: { w: 1.4, h: 0.45, y: 0.86, px: 256, bg: "#1a0b05" }, knobs: [[0.6, 0.38]] });
  X.add(ts.g, 3.7, 0, -1.5, -0.45); X.tag(ts.g, "Термостат (усны баня)");
  const tp = K.at(ts.g, [-0.95, 0.5, 0]), tp2 = K.at(ts.g, [-0.95, 0.9, 0]);
  K.cable(tp, [cx + 0.5, 0.7, -0.2], "#94a3b8", { sag: 0.2, r: 0.045 }); K.cable(tp2, [cx + 0.5, 6.2, -0.2], "#94a3b8", { sag: 0.1, r: 0.045 });
  const tm = timer(X, 1.7, 1.0, -0.3, "Секундомер");
  const pd = X.petri({ r: 0.5, lid: false }); X.add(pd.g, -0.2, 0, 2.0); X.tag(pd.g, "Бөмбөлгүүд (Петрийн аяга)");
  for (let i = 0; i < 26; i++) { const a = X.rand(0, TAU), rr = Math.sqrt(X.rand(0, 1)) * 190; pd.ctx.fillStyle = OIL && i % 3 ? "#cfe3f5" : "#8a9099"; pd.ctx.beginPath(); pd.ctx.arc(256 + Math.cos(a) * rr, 256 + Math.sin(a) * rr, 9, 0, TAU); pd.ctx.fill(); }
  pd.refresh();
  X.label("А", [cx + 0.5, yA, 0]); X.label("Б", [cx + 0.5, yB, 0]);
  const lblV = X.label("", [cx, yS + 1.2, 0], { cls: "big" });
  /* ---- төлөв ---- */
  let st = "idle", y = yS + 0.35, v = 0, tA = null, tS = 0, tMeas = null, spd = 1, cur = null, data = [], series = null;
  function drop() {
    if (st === "fall") return;
    cur = vTerm(X.p.T); st = "fall"; y = yS + 0.35; v = 0; tA = null; tS = 0; tMeas = null;
    const tExp = DIST / cur.v; spd = series ? Math.max(1, tExp / 2.2) : Math.max(1, tExp / 25);
    prep(); X.step(1);
  }
  function prep() { const [, r, rb] = BALLS[X.p.b]; ball.scale.setScalar(Math.max(0.06, r * 10 * 3)); ball.material = X.mat(rb > 5000 ? "#cfd4da" : "#dbeafe", rb > 5000 ? { m: 0.9, r: 0.2 } : { r: 0.1, op: 0.85 }); }
  const calc = (t, d = { b: X.p.b, wall: X.p.wall, T: X.p.T }) => { const [, r, rb] = BALLS[d.b], rf = rhoF(d.T), vm = DIST / t, eta = 2 * r * r * (rb - rf) * G / (9 * vm) * (d.wall ? fwall(r) : 1); return { vm, eta, Re: rf * vm * 2 * r / eta, rf }; };
  function setT() {
    ts.scr.set((c, W, H) => { c.shadowColor = "#ff8a4c"; c.shadowBlur = 8; txt(c, X.p.T.toFixed(1) + " °C", W / 2, H * 0.55, H * 0.6, "#ff8a4c", "center", 700, MONO); });
    thr.scale.y = 0.6 + X.p.T / (OIL ? 110 : 50) * 4.6;
  }
  function refCurve() {
    const pts = []; for (let t = OIL ? 20 : 15; t <= (OIL ? 100 : 45) + 0.1; t += OIL ? 10 : 5) pts.push([t, +(etaT(t) * U).toPrecision(4)]);
    X.plotSet(1, pts); X.plotSet(0, data.filter((d) => !OIL || d.g === X.p.g).map((d) => [d.T, +(d.eta * U).toPrecision(4)]).sort((a, b) => a[0] - b[0]));
  }
  function rec() {
    if (tMeas == null) { X.note("Эхлээд бөмбөлгийг хаяж А–Б хоорондох хугацааг хэмжинэ үү", true); return; }
    const c = calc(tMeas), d = { T: X.p.T, b: X.p.b, g: X.p.g, t: tMeas, eta: c.eta, Re: c.Re, rf: c.rf };
    data.push(d);
    X.row(OIL ? [SAE[X.p.g][0], X.p.T, BALLS[X.p.b][0], +tMeas.toFixed(2), +(c.eta * 1000).toFixed(2), +(c.eta / c.rf * 1e6).toFixed(2), +c.Re.toFixed(3)]
      : [X.p.T, BALLS[X.p.b][0], +tMeas.toFixed(2), +(c.vm * 1000).toFixed(2), +c.eta.toFixed(4), +c.Re.toFixed(3)]);
    refCurve(); X.step(4); analyze();
  }
  function analyze() {
    const ds = data.filter((d) => !OIL || d.g === X.p.g); if (!ds.length) return;
    const L = ds[ds.length - 1], tr = etaT(L.T), k = BALLS[L.b][1] / RT;
    let s = `T = ${L.T} °C: <b>η = ${(L.eta * U).toPrecision(4)} ${UN}</b> (лавлах ${(tr * U).toPrecision(4)}, зөрүү ${pct(L.eta, tr)}), Re = ${L.Re.toFixed(3)}`;
    s += L.Re > 1 ? " — <b>Re &gt; 1: Стоксын хууль хэрэгжихгүй</b>, жижиг/хөнгөн бөмбөлөг сонго." : " (&lt; 1, Стоксын муж)" + (L.Re > 0.1 ? `; инерцийн (Озеений) залруулга 1 + 3Re/16 ≈ +${(3 * L.Re / 16 * 100).toFixed(0)}%.` : ".");
    if (!X.p.wall) s += ` Хананы залруулгагүй: r/R = ${k.toFixed(3)} тул η ≈ ${((1 - fwall(BALLS[L.b][1])) * 100).toFixed(0)}% их гарна.`;
    const Ts = [...new Set(ds.map((d) => d.T))];
    if (!OIL && Ts.length >= 3) { const f = X.linfit(ds.map((d) => [1 / (d.T + 273.15), Math.log(d.eta)])); if (f) { s += ` ln η – 1/T налалтаас (Андраде) идэвхжлийн энерги <b>E<sub>a</sub> = ${(f.a * 8.314 / 1000).toFixed(1)} кЖ/моль</b>.`; X.step(5); } }
    if (OIL) {
      const h = ds.filter((d) => Math.abs(d.T - 100) <= 2 && d.Re <= 1.5).pop(), w = ds.filter((d) => Math.abs(d.T - 40) <= 2).pop();
      if (w) s += ` ν(40 °C) = ${(w.eta / w.rf * 1e6).toFixed(1)} мм²/с.`;
      if (h) { const nu = h.eta / h.rf * 1e6, cl = J300.find(([, a, b]) => nu >= a && nu < b); s += ` ν(100 °C) = <b>${nu.toFixed(1)} мм²/с</b> → SAE J300 халуун ангилал: <b>${cl ? "SAE " + cl[0] + ` (${cl[1]}–${cl[2]})` : "хүснэгтээс гадна"}</b>.`; X.step(5); }
      if (Ts.length >= 2) { const a = ds.reduce((p, q) => (q.T < p.T ? q : p)), b = ds.reduce((p, q) => (q.T > p.T ? q : p)); s += ` ${a.T}→${b.T} °C-д зуурамтгай чанар ${(a.eta / b.eta).toFixed(1)} дахин буурав.`; }
    }
    X.result(s);
  }
  function chooseBall(t) {
    let best = null, bs = 1e9;
    for (const bk of Object.keys(BALLS)) { const c = vTerm(t, bk), tt = DIST / c.v, sc = (c.Re < 0.8 ? 0 : 50) + Math.abs(Math.log(tt / 15)); if (sc < bs) { bs = sc; best = bk; } }
    return best;
  }
  const tk = every(10);
  const params = [];
  if (OIL) params.push({ k: "g", n: "Тосны зэрэглэл (SAE)", opts: Object.entries(SAE).map(([k, v]) => [k, v[0]]), v: "5w30" });
  params.push({ k: "T", n: "Температур (термостат)", u: "°C", min: OIL ? 20 : 15, max: OIL ? 100 : 45, step: OIL ? 5 : 1, v: OIL ? 40 : 20 }, { k: "b", n: "Бөмбөлөг", opts: Object.entries(BALLS).map(([k, v]) => [k, v[0]]), v: OIL ? "g1" : "s3" }, { k: "wall", n: "Хананы залруулга (Факсен)", bool: true, v: true });
  return {
    title: OIL ? "Моторын тосны зуурамтгай чанар ба температур" : "Глицерины зуурамтгай чанарыг Стоксын аргаар тодорхойлох",
    goal: OIL ? "Моторын тосны динамик ба кинематик зуурамтгай чанарыг унах бөмбөлгийн аргаар өөр температурт хэмжиж, SAE зэрэглэлийн ялгаа, температурын хамаарлыг (Вальтерийн тэгшитгэл) судлах; 100 °C дахь ν-ээр SAE J300 ангиллыг тогтоох." : "Глицеринд унах бөмбөлгийн тогтмол хурдыг хэмжиж Стоксын томьёогоор динамик зуурамтгай чанар η-г тодорхойлох; температураас хамаарлыг судалж, идэвхжлийн энергийг үнэлэх; Re < 1 нөхцөлийг шалгах.",
    kit: ["Шилэн цилиндр ⌀64 мм, 70 см (усан хүрэмтэй)", "Термостат, термометр (0.1 °C)", OIL ? "Моторын тос: SAE 0W-20, 5W-30, 10W-40, 15W-40, 50" : "Глицерин (≥99%)", OIL ? "Шилэн бөмбөлөг ⌀0.5–2 мм, ган ⌀2 мм" : "Ган бөмбөлөг ⌀2–5 мм (ρ = 7850 кг/м³)", "Секундомер", "Микрометр, соронзон бөмбөлөг сугалагч", "Резин тэмдэг цагираг 2 ш (зай 40 см)"],
    theory: "<p>Бага Рейнольдсын тоонд (Re = ρ<sub>ш</sub>vd/η &lt; 1) бөмбөлөгт <b>Стоксын хүч F = 6πηrv</b> үйлчилнэ. Хүндийн хүч = түлхэх хүч + Стоксын хүч үед тогтмол хурдтай:</p><p><b>η = 2r²(ρ<sub>б</sub> − ρ<sub>ш</sub>)g / (9v)</b>, v = l/t.</p><p>Хананы нөлөө (Факсен): v = v<sub>∞</sub>(1 − 2.104·r/R + 2.09(r/R)³ − …) — залруулгагүй бол η их гарна.</p>" + (OIL ? "<p>Кинематик зуурамтгай чанар ν = η/ρ (1 мм²/с = 1 сСт). Температурын хамаарал — <b>Вальтерийн тэгшитгэл</b>: lg lg(ν + 0.7) = A − B·lg T. SAE J300: «W» — хүйтэн үеийн, хоёр дахь тоо — 100 °C дахь ν-ийн анги (30: 9.3–12.5 мм²/с, 40: 12.5–16.3).</p>" : "<p>Шингэний зуурамтгай чанар температур өсөхөд экспоненциал буурна (Андраде): <b>η = A·e<sup>E<sub>a</sub>/RT</sup></b>. Глицерин: 20 °C-д 1.41, 30 °C-д 0.61, 40 °C-д 0.28 Па·с.</p>"),
    safety: OIL ? "Халуун тос (80–100 °C) түлэгдэх аюултай — хамгаалалтын бээлий, нүдний шил хэрэглэ. Асгарсан тосыг шууд арчина." : "Глицерин хор багатай ч гулгамтгай — асгарвал арчина. Шилэн цилиндрийг унагахаас болгоомжил.",
    steps: ["Цилиндрийг шингэнээр дүүргэж, термостатаар температурыг тогтооно (бэлэн)", "«Бөмбөлөг хаях» — бөмбөлгийг цилиндрийн төвд гадаргууд ойртуулж тавина", "Бөмбөлөг А тэмдгийг өнгөрөхөд секундомер эхэлнэ (тогтмол хурд)", "Б тэмдэгт хүрэхэд зогсооно — t, v = l/t", "«Бүртгэх» — Стоксын томьёогоор η, Re-г тооцоолно", OIL ? "Өөр температурт давтаж, 100 °C дахь ν-ээр SAE ангиллыг тогтооно" : "3-аас доошгүй температурт давтаж, η(T) хамаарлаас E<sub>a</sub>-г олно"],
    params,
    actions: [{ k: "drop", n: "Бөмбөлөг хаях", pri: true, icon: "drop" }, { k: "ser", n: OIL ? "Цуврал (20…100 °C)" : "Цуврал (20…40 °C)", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "T, °C", y: `η, ${UN}`, type: "both", logy: true, series: [{ n: "Хэмжсэн", c: "#e11d48" }, { n: "Лавлах", c: "#94a3b8" }] },
    cols: OIL ? ["Тос", "T, °C", "Бөмбөлөг", "t, с", "η, мПа·с", "ν, мм²/с", "Re"] : ["T, °C", "Бөмбөлөг", "t, с", "v, мм/с", "η, Па·с", "Re"],
    view: { pos: [3.4, 6.4, 14.2], target: [0.2, 3.3, 0] },
    reset() { st = "idle"; tMeas = null; data = []; series = null; serBtn(X, false); X.plotClear(); X.result(null); X.step(0); cyl.setColor(liqC(), OIL ? 0.8 : 0.42); setT(); refCurve(); y = yS + 0.35; tA = null; prep(); },
    onParam(k) { if (k === "T") setT(); if (k === "g") { cyl.setColor(liqC(), 0.8); X.result(null); analyze(); } if (k === "T" || k === "g") refCurve(); if (st === "fall" || k === "b") { st = "idle"; y = yS + 0.35; tA = null; tMeas = null; prep(); } },
    onAction(k) {
      if (k === "drop") drop();
      else if (k === "ser") { series = { Ts: OIL ? [20, 40, 60, 80, 100] : [20, 25, 30, 35, 40], i: 0, go: false }; serBtn(X, true); }
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (series) {
        if (series.go && st === "rest") { rec(); series.i++; series.go = false; }
        if (!series.go && st !== "fall") { if (series.i >= series.Ts.length) { series = null; serBtn(X, false); } else { const t = series.Ts[series.i]; X.setParam("T", t); setT(); if (OIL) X.setParam("b", chooseBall(t)); refCurve(); drop(); series.go = true; } }
      }
      if (st === "fall") {
        const dts = dt * spd, n = Math.ceil(dts / 0.002), h = dts / n, tau = Math.max(1e-4, cur.v / (G * (1 - cur.rf / cur.rb)));
        for (let i = 0; i < n; i++) {
          const yo = y;
          if (y > yS) v += G * h; else v = cur.v + (v - cur.v) * Math.exp(-h / tau);
          y -= v * h * 10; tS += h;
          if (tA == null && yo > yA && y <= yA) { tA = tS - h + (yo - yA) / (yo - y) * h; X.step(2); }
          if (tA != null && tMeas == null && yo > yB && y <= yB) { tMeas = Math.max(0.05, tS - h + (yo - yB) / (yo - y) * h - tA + X.noise(0.05)); X.step(3); }
          if (y <= yBot) { y = yBot; st = "rest"; break; }
        }
      }
      ball.position.y = y;
      if (tk(dt)) {
        tm.set((tMeas != null ? tMeas : tA != null ? tS - tA : 0).toFixed(2) + " с", tMeas != null ? "ЗОГССОН · Б тэмдэг" : tA != null ? `ХЭМЖИЖ БАЙНА${spd > 1.05 ? ` · ×${spd.toFixed(0)} хурдасгав` : ""}` : st === "fall" ? "тогтмол хурдад хүрч байна…" : "БЭЛЭН");
        lblV.set(tMeas != null ? `v = ${(DIST / tMeas * 1000).toFixed(2)} мм/с` : st === "fall" ? `v = ${(v * 1000).toFixed(1)} мм/с` : `${X.p.T} °C`);
      }
    },
    read: () => { const c = tMeas != null ? calc(tMeas) : null; return [["Температур", X.p.T.toFixed(1), "°C"], ["Хугацаа t (40 см)", tMeas != null ? tMeas.toFixed(2) : "—", "с"], ["Хурд v", c ? (c.vm * 1000).toFixed(2) : "—", "мм/с"], ["η (Стокс)", c ? (c.eta * U).toPrecision(4) : "—", UN], ["Re", c ? c.Re.toFixed(3) : "—"]]; },
    busy: () => st === "fall" || !!series,
    snap: () => ({ data: data.slice(-40), tMeas }),
    load(s) { if (!s) return; data = s.data || []; tMeas = s.tMeas ?? null; refCurve(); analyze(); },
  };
};

/* ----------------------- shake — чичиргээний тавцан ----------------------- */
MECH.shake = (X, sub, K) => {
  const T = X.T, HS = 1.35, MF = 0.8, KS = 1600, NMAX = 5, PX = 0.6;
  const DAMP = { "0.01": "Ган хүрээ (ζ ≈ 1%)", "0.03": "Төмөр бетон (ζ ≈ 3%)", "0.1": "Наалдамхай унтраагчтай (ζ ≈ 10%)" };
  /* ---- 3D ---- */
  X.tag(X.add(X.rbox(5.2, 0.32, 3.0, 0.06, "#334155", { m: 0.4, r: 0.45 }), PX, 0, 0), "Чичиргээний тавцангийн суурь");
  [-0.9, 0.9].forEach((z) => X.add(X.box(5.0, 0.06, 0.12, "#9ca3af", { m: 0.85, r: 0.25 }), PX, 0.32, z));
  const plat = X.add(new T.Group(), PX, 0.38, 0);
  plat.add(X.rbox(4.0, 0.2, 2.4, 0.05, "#cbd5e1", { m: 0.5, r: 0.35 })); X.tag(plat, "Хөдлөх тавцан (нэг тэнхлэгт)");
  const mot = X.device({ w: 1.7, h: 1.25, d: 1.5, color: "#1e293b", label: "Хөдөлгүүр", labelColor: "#e2e8f0", labelY: 0.2, screen: { w: 1.3, h: 0.36, y: 0.9, px: 256 } });
  X.add(mot.g, -2.9, 0, 0); X.tag(mot.g, "Цахилгаан хөдөлгүүр + эксцентрик (давтамжийн хувиргагч)");
  const fly = X.add(new T.Group(), -2.9, 0.68, 0.82);
  const fw = X.cyl(0.45, 0.45, 0.1, "#9ca3af", { m: 0.85, r: 0.3 }); fw.rotation.x = Math.PI / 2; fly.add(fw);
  const fp = X.cyl(0.06, 0.06, 0.14, "#dc2626"); fp.rotation.x = Math.PI / 2; fp.position.set(0.32, 0, 0.02); fly.add(fp);
  const rod = X.add(X.box(1.25, 0.1, 0.1, "#94a3b8", { m: 0.8 }), -1.6, 0.42, 0);
  const bld = new T.Group(); bld.position.y = 0.2; plat.add(bld);
  bld.add(X.rbox(1.9, 0.1, 1.5, 0.03, "#64748b", { m: 0.5 }));
  const slabs = [], cols = [], CP = [[-0.75, -0.55], [0.75, -0.55], [-0.75, 0.55], [0.75, 0.55]];
  for (let i = 0; i < NMAX; i++) {
    const s = X.rbox(1.8, 0.12, 1.4, 0.03, "#e2e8f0", { r: 0.6 }); s.position.y = (i + 1) * HS; bld.add(s); slabs.push(s);
    const w = X.box(0.7, 0.12, 0.55, "#475569", { m: 0.6 }); w.position.y = 0.12; s.add(w);
    cols.push(CP.map(([x, z]) => { const c = X.box(0.06, 1, 0.06, "#94a3b8", { m: 0.6, r: 0.35 }); c.position.set(x, i * HS + 0.1, z); bld.add(c); return c; }));
  }
  X.tag(bld, "Олон давхар барилгын загвар (давхар бүр 0.8 кг)");
  const accT = X.box(0.22, 0.12, 0.22, "#dc2626"), accB = X.box(0.22, 0.12, 0.22, "#2563eb"); plat.add(accB); accB.position.set(1.6, 0.2, 0.8);
  X.tag(accT, "Хурдатгал мэдрэгч (орой)"); X.tag(accB, "Хурдатгал мэдрэгч (суурь)");
  const topMk = new T.Object3D(); bld.add(topMk);
  const mon = X.monitor({ w: 3.6, h: 2.2 }); X.add(mon.g, 4.9, 0, -1.4, -0.5); X.tag(mon.g, "Хурдатгалын долгион (суурь ба орой)");
  const lblTop = X.label("", topMk, { cls: "big" }), lblF = X.label("", [-2.9, 1.9, 0]);
  /* ---- динамик: M ü + C u̇ + K u = −M·1·ẍ_g (Рэйлийн унтралт C = αM + βK) ---- */
  const u = new Float64Array(NMAX), w = new Float64Array(NMAX), ac = new Float64Array(NMAX), BUF = 300, bA = new Float32Array(BUF), tA = new Float32Array(BUF);
  let N = 3, zeta = 0.03, al = 0, be = 0, ph = 0, tS = 0, sAcc = 0, bi = 0, env = 0, aMax = 0, data = [], scan = null, scanPts = [], warned = false, fNow = 1.5;
  const om = (r) => 2 * Math.sqrt(KS / MF) * Math.sin((2 * r - 1) * Math.PI / (4 * N + 2));
  function setModel() {
    N = +X.p.n; zeta = +X.p.z; const w1 = om(1), w2 = N > 1 ? om(2) : 3 * w1; al = 2 * zeta * w1 * w2 / (w1 + w2); be = 2 * zeta / (w1 + w2);
    u.fill(0); w.fill(0); env = 0; aMax = 0;
    slabs.forEach((s, i) => { s.visible = i < N; cols[i].forEach((c) => (c.visible = i < N)); });
    slabs[N - 1].add(accT); accT.position.set(-0.6, 0.12, 0.45); topMk.position.set(0, N * HS + 0.6, 0);
  }
  function stepSim(h, ag) {
    for (let i = 0; i < N; i++) {
      const ui = u[i], um = i ? u[i - 1] : 0, up = i < N - 1 ? u[i + 1] : ui, wi = w[i], wm = i ? w[i - 1] : 0, wp = i < N - 1 ? w[i + 1] : wi;
      ac[i] = (-(KS * (ui - um) - KS * (up - ui)) - (al * MF * wi + be * (KS * (wi - wm) - KS * (wp - wi)))) / MF - ag;
    }
    for (let i = 0; i < N; i++) { w[i] += ac[i] * h; u[i] += w[i] * h; }
  }
  // Тогтвортой төлөвийн АЧХ: (K − Ω²M + iΩC)·U = Ω²·A·M·1 (комплекс гурван диагональт — Томасын арга)
  function frf(f) {
    const Om = 2 * Math.PI * f, A = 1, kc = [KS, KS * Om * be], mc = [-MF * Om * Om, MF * Om * al];
    const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, sub2 = (a, b) => [a[0] - b[0], a[1] - b[1]];
    const off = [-kc[0], -kc[1]], cp = [], dp = [], rhs = [Om * Om * A * MF, 0];
    for (let i = 0; i < N; i++) {
      const kd = i < N - 1 ? 2 : 1, diag = [kd * kc[0] + mc[0], kd * kc[1] + mc[1]];
      const m = i ? sub2(diag, mul(off, cp[i - 1])) : diag;
      cp[i] = div(off, m); dp[i] = div(i ? sub2(rhs, mul(off, dp[i - 1])) : rhs, m);
    }
    let x = dp[N - 1]; for (let i = N - 2; i >= 0; i--) dp[i] = sub2(dp[i], mul(cp[i], dp[i + 1]));
    x = dp[N - 1]; return Math.hypot(x[0] + A, x[1]) / A;
  }
  function draw() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, `f = ${fNow.toFixed(2)} Гц · A = ${X.p.A} мм · ${N} давхар · ζ = ${(zeta * 100).toFixed(0)}%`, 20, 34, 26, "#e2e8f0", "left", 800);
    txt(c, `Оройн далайц ${(env * 1000).toFixed(1)} мм · өсөлт ×${(env / (X.p.A / 1000)).toFixed(2)}`, W - 20, 34, 24, "#fca5a5", "right", 800);
    let mx = 0.5; for (let i = 0; i < BUF; i++) mx = Math.max(mx, Math.abs(tA[i]), Math.abs(bA[i]));
    mx = Math.ceil(mx * 1.15 * 2) / 2;
    const pb = [], pt = []; for (let i = 0; i < BUF; i++) { const k = (bi + i) % BUF; pb.push([i / 100, bA[k]]); pt.push([i / 100, tA[k]]); }
    plotOn(c, 20, 64, W - 40, H - 84, { xr: [0, 3], yr: [-mx, mx], grid: [6, 4], bg: "#060b16", gridC: "rgba(148,163,184,.18)", traces: [{ pts: pb, c: "#60a5fa", w: 3 }, { pts: pt, c: "#f87171", w: 3 }], ticks: [2, 2], xl: "t, с (сүүлийн 3 с)", yl: "a, м/с²  — суурь (цэнхэр), орой (улаан)", tc: "rgba(226,232,240,.8)" });
    mon.refresh();
    mot.scr.set((cc, w2, h2) => txt(cc, fNow.toFixed(2) + " Гц", w2 / 2, h2 / 2, h2 * 0.6, "#7dffb2", "center", 700, MONO));
  }
  const replot = () => X.plotSet(1, data.filter((d) => d.n === N && d.z === zeta).map((d) => [d.f, d.r]).sort((a, b) => a[0] - b[0]));
  function rec() {
    const r = env / (X.p.A / 1000); data.push({ n: N, z: zeta, f: fNow, r });
    X.row([N, +(zeta * 100).toFixed(0), +fNow.toFixed(2), X.p.A, +(env * 1000).toFixed(2), +r.toFixed(2), +aMax.toFixed(2)]);
    replot(); X.step(2);
  }
  function analyzeScan() {
    if (scanPts.length < 10 || scanPts[0][0] > 1) return;
    let k = 0; scanPts.forEach((p, i) => { if (p[1] > scanPts[k][1]) k = i; });
    const [fr, rm] = scanPts[k], hp = rm / Math.SQRT2;
    let fl = null, fh = null;
    for (let i = k; i > 0; i--) if (scanPts[i - 1][1] < hp) { const [a, ra] = scanPts[i - 1], [b, rb] = scanPts[i]; fl = a + (hp - ra) / (rb - ra) * (b - a); break; }
    for (let i = k; i < scanPts.length - 1; i++) if (scanPts[i + 1][1] < hp) { const [a, ra] = scanPts[i], [b, rb] = scanPts[i + 1]; fh = a + (ra - hp) / (ra - rb) * (b - a); break; }
    const f1 = om(1) / (2 * Math.PI);
    let s = `АЧХ-ийн оргил: <b>f₀ = ${fr.toFixed(2)} Гц</b> (онол f₁ = (1/π)√(k/m)·sin(π/${4 * N + 2}) = ${f1.toFixed(2)} Гц), өсөлт ×${rm.toFixed(1)}`;
    if (fl != null && fh != null) { const Q = fr / (fh - fl); s += `; хагас чадлын зурвас Δf = ${(fh - fl).toFixed(2)} Гц → <b>Q = ${Q.toFixed(1)}</b>, ζ ≈ 1/(2Q) = <b>${(100 / (2 * Q)).toFixed(1)}%</b> (тохируулсан ${(zeta * 100).toFixed(0)}%)`; X.step(4); }
    X.chartCfg({ lines: [{ x: fr, n: "f₀", c: "#e11d48" }] });
    X.result(s + ". Газар хөдлөлтийн давтамж барилгын өөрийн давтамжтай давхцахад резонанс үүсэж хамгийн их эвдрэл учирна — унтраагч оргилыг бууруулна.");
  }
  const tk = every(10);
  return {
    title: "Чичиргээний тавцан: барилгын загварын резонанс",
    goal: "Олон давхар барилгын загварыг чичиргээний тавцан дээр өөр давтамжаар хэлбэлзүүлж, далайц–давтамжийн муруй (АЧХ) байгуулах; өөрийн (резонансын) давтамж, чанарын коэффициент Q ба унтралтын коэффициент ζ-г тодорхойлох; унтраагчийн нөлөөг харьцуулах.",
    kit: ["Нэг тэнхлэгт чичиргээний тавцан (0.5–10 Гц, ±5 мм)", "Давтамжийн хувиргагчтай хөдөлгүүр", "2–5 давхар барилгын загвар (ган багана, давхар бүр 0.8 кг)", "Хурдатгал мэдрэгч 2 ш", "Өгөгдөл цуглуулах систем, дэлгэц", "Наалдамхай унтраагч (сонголтоор)"],
    theory: "<p>Нэг чөлөөний зэрэгтэй систем: <b>f₀ = (1/2π)·√(k/m)</b>. Суурийн хэлбэлзэл x<sub>g</sub> = A·sin ωt үед далайцын өсөлт резонанс дээр ≈ <b>1/(2ζ)</b>.</p><p>N давхар жигд «зүсэлтийн» барилгын хэлбэлзлийн хэлбэрүүд: ω<sub>r</sub> = 2√(k/m)·sin((2r − 1)π/(4N + 2)) — давхар нэмэгдэхэд өөрийн давтамж буурна (бодит барилгад T ≈ 0.1·N с).</p><p>Чанарын коэффициент <b>Q = f₀/Δf ≈ 1/(2ζ)</b>, Δf — далайц A<sub>max</sub>/√2-оос их байх давтамжийн зурвас.</p>",
    safety: "Тавцан хөдөлж байхад гар, хуруугаа хөдлөх хэсэгт бүү ойртуул. Резонанс дээр загвар хэт их хэлбэлзэх тул далайцыг бага (≤2 мм) байлгаж эхэлнэ.",
    steps: ["Давхрын тоо, унтралтыг сонгож загварыг тавцан дээр бэхэлнэ (бэлэн)", "Давтамж f, далайц A-г тохируулж хөдөлгөөнийг ажиглана", "Тогтвортой хэлбэлзэлд оройн далайцыг «Бүртгэх»-ээр тэмдэглэнэ", "«Давтамжийн скан» (0.5–10 Гц) хийж АЧХ муруйг байгуулна", "Оргилоос f₀, хагас чадлын зурвасаас Q ба ζ-г тооцоолно", "Унтралтыг өөрчилж резонансын оргилыг харьцуулна"],
    params: [{ k: "f", n: "Давтамж f", u: "Гц", min: 0.5, max: 10, step: 0.05, v: 1.5 }, { k: "A", n: "Тавцангийн далайц A", u: "мм", min: 0.5, max: 5, step: 0.5, v: 2 }, { k: "n", n: "Давхрын тоо", opts: [["2", "2 давхар"], ["3", "3 давхар"], ["4", "4 давхар"], ["5", "5 давхар"]], v: "3" }, { k: "z", n: "Бүтэц / унтралт", opts: Object.entries(DAMP), v: "0.03" }],
    actions: [{ k: "scan", n: "Давтамжийн скан", pri: true, icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "f, Гц", y: "Өсөлт A_орой / A_суурь", type: "both", xr: [0, 10], series: [{ n: "Скан (АЧХ)", c: "#2563eb" }, { n: "Бүртгэсэн", c: "#e11d48" }] },
    cols: ["Давхар", "ζ, %", "f, Гц", "A, мм", "Оройн далайц, мм", "Өсөлт", "a_max, м/с²"],
    view: { pos: [2.4, 6.6, 14.0], target: [0.6, 2.8, 0] },
    reset() { data = []; scan = null; scanPts = []; warned = false; ph = 0; bA.fill(0); tA.fill(0); fNow = X.p.f; X.act("scan", { disabled: false }); X.plotClear(); X.chartCfg({ lines: [] }); X.result(null); X.step(0); setModel(); draw(); },
    onParam(k) { if (k === "n" || k === "z") { setModel(); scanPts = []; if (scan) scan = { f: 0.5, last: 0 }; X.plotClear(); replot(); X.chartCfg({ lines: [] }); X.result(null); } if (k === "f" && !scan) { fNow = X.p.f; X.step(1); } if (k === "A") env = 0; },
    onAction(k) {
      if (k === "scan") { scan = { f: 0.5, last: 0 }; scanPts = []; X.plotSet(0, []); X.act("scan", { disabled: true }); X.step(1); }
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (scan) {
        scan.f += dt * 1.6; fNow = Math.min(10, scan.f);
        if (fNow - scan.last >= 0.2 || fNow >= 10) { scan.last = fNow; scanPts.push([+fNow.toFixed(2), +(frf(fNow) * (1 + X.noise(0.015))).toFixed(3)]); X.plotSet(0, scanPts); X.setParam("f", +fNow.toFixed(2)); }
        if (fNow >= 10) { scan = null; X.act("scan", { disabled: false }); X.step(3); analyzeScan(); }
      }
      const Om = 2 * Math.PI * fNow, A = X.p.A / 1000, n = Math.ceil(dt / 0.0005), h = dt / n;
      for (let i = 0; i < n; i++) {
        ph += Om * h; if (ph > TAU * 1000) ph -= TAU * 1000;
        const ag = -A * Om * Om * Math.sin(ph); stepSim(h, ag); tS += h; sAcc += h;
        if (sAcc >= 0.01) { sAcc -= 0.01; bA[bi] = ag; tA[bi] = ac[N - 1] + ag; bi = (bi + 1) % BUF; }
      }
      const xg = A * Math.sin(ph), top = u[N - 1] + xg;
      env = Math.max(Math.abs(top), env * Math.exp(-dt / 1.5)); aMax = Math.max(Math.abs(ac[N - 1] - A * Om * Om * Math.sin(ph)), aMax * Math.exp(-dt / 1.5));
      if (!warned && env > 0.06) { warned = true; X.note("Резонанс! Оройн хэлбэлзэл 6 см-ээс давлаа — бодит барилга эвдэрнэ", true); }
      plat.position.x = PX + xg * 10;
      for (let i = 0; i < N; i++) {
        const x0 = i ? u[i - 1] * 10 : 0, x1 = u[i] * 10, dx = x1 - x0, L0 = HS - 0.12 - (i ? 0 : -0.02);
        slabs[i].position.x = x1;
        cols[i].forEach((c, j) => { c.position.x = CP[j][0] + x0; c.scale.y = Math.hypot(dx, L0); c.rotation.z = -Math.atan2(dx, L0); });
      }
      topMk.position.x = u[N - 1] * 10;
      fly.rotation.z = -ph; rod.position.x = -1.6 + xg * 10;
      if (tk(dt)) { draw(); lblTop.set(`орой ±${(env * 1000).toFixed(1)} мм`); lblF.set(`f = ${fNow.toFixed(2)} Гц`); }
    },
    read: () => [["Давтамж f", fNow.toFixed(2), "Гц"], ["Оройн далайц", (env * 1000).toFixed(1), "мм"], ["Өсөлт", (env / (X.p.A / 1000)).toFixed(2), "×"], ["Оройн хурдатгал", aMax.toFixed(2), "м/с²"], ["Онолын f₁", (om(1) / (2 * Math.PI)).toFixed(2), "Гц"]],
    busy: () => !!scan,
    snap: () => ({ data: data.slice(-40), scanPts }),
    load(s) { if (!s) return; data = s.data || []; scanPts = s.scanPts || []; X.plotSet(0, scanPts); replot(); if (scanPts.length > 10) analyzeScan(); },
  };
};

/* ----------------------- dens — Архимедийн аргаар нягт ----------------------- */
MECH.dens = (X, sub, K) => {
  const T = X.T, cx = -1.1;
  const MAT = { qtz: ["Кварц SiO₂", 2.65, "min", "#e9e4da"], cal: ["Кальцит CaCO₃", 2.71, "min", "#f2e8cc"], flu: ["Флюорит CaF₂", 3.18, "min", "#9b7fd1"], pyr: ["Пирит FeS₂", 5.01, "min", "#c9a943"], mag: ["Магнетит Fe₃O₄", 5.18, "min", "#2f3033"], hem: ["Гематит Fe₂O₃", 5.26, "min", "#6b2f27"], gal: ["Галенит PbS", 7.58, "min", "#808892"], por: ["Шаазан (фарфор)", 2.4, "cer", "#f8fafc"], alo: ["Хөнгөн цагааны исэл Al₂O₃", 3.95, "cer", "#efe9dc"], pla: ["3D хэвлэсэн PLA", 1.24, "pla", "#f97316"], al: ["Хөнгөн цагаан", 2.7, "met", "#c4c9d0"], cu: ["Зэс", 8.96, "met", "#c8763d"] };
  const UNK = { unk1: "Үл мэдэгдэх дээж А", unk2: "Үл мэдэгдэх дээж Б", unk3: "Үл мэдэгдэх дээж В" };
  const lab = X.lab?.id || "", pool = Object.keys(MAT).filter((k) => k !== "pla" && (lab.startsWith("geo") ? MAT[k][2] === "min" : true));
  const secret = {}; Object.keys(UNK).forEach((u) => (secret[u] = pool[Math.floor(Math.random() * pool.length)]));
  const VOL = {}, vol = (k) => (VOL[k] ??= +(X.rand(6, 15)).toFixed(3));
  const mk = () => secret[X.p.s] || X.p.s, info = () => MAT[mk()];
  const rhoS = () => info()[2] === "pla" ? 1.24 * (0.45 + 0.55 * X.p.inf / 100) : info()[1];
  const rhoW = (t) => 0.999974950 * (1 - (t + 288.9414) * (t - 3.9863) ** 2 / (508929.2 * (t + 68.12963)));
  const SNK = { m: 20.0, V: 20.0 / 8.4 };
  /* ---- 3D ---- */
  [-2.75, 0.55].forEach((x) => X.add(X.box(0.22, 4.2, 1.5, "#d6dbe2", { r: 0.6 }), x, 0, 0));
  X.add(X.rbox(3.7, 0.2, 1.7, 0.04, "#e2e8f0", { r: 0.6 }), cx, 4.2, 0);
  const bal = X.device({ w: 2.0, h: 0.62, d: 1.9, color: "#f8fafc", screen: { w: 1.15, h: 0.32, y: 0.36, px: 256, bg: "#08160d" } });
  X.add(bal.g, cx, 4.4, 0); X.add(X.cyl(0.62, 0.62, 0.05, "#cbd5e1", { m: 0.75, r: 0.25 }), cx, 5.02, -0.1);
  X.tag(bal.g, "Аналитик жин (0.01 г) — доод дэгээтэй");
  const hook = X.add(new T.Mesh(new T.TorusGeometry(0.05, 0.012, 6, 16), X.mat("#9ca3af", { m: 0.8 })), cx, 4.12, 0);
  const thread = X.add(X.cyl(0.005, 0.005, 1, "#f1f5f9"), cx, 2, 0);
  let smp = null;
  const snk = X.add(X.cyl(0.12, 0.12, 0.26, "#c9a227", { m: 0.85, r: 0.3 }), cx, 0, 0); X.tag(snk, "Живүүлэгч (гууль, 20.00 г)");
  X.add(X.rbox(1.8, 0.12, 1.8, 0.04, "#334155", { r: 0.4 }), cx, 0, 0);
  const jg = X.add(new T.Group(), cx, 0.3, 0);
  jg.add(X.rbox(1.8, 0.1, 1.8, 0.04, "#475569", { r: 0.4 }));
  const arms = [0, 1, 2, 3].map(() => X.add(X.box(1.5, 0.05, 0.06, "#94a3b8", { m: 0.8 }), cx, 0.2, 0));
  const knob = X.add(X.cyl(0.1, 0.1, 0.4, "#111827"), cx + 0.9, 0.2, 0); knob.rotation.z = Math.PI / 2;
  X.tag(arms[0], "Лабораторийн өргөгч — дарж өргөх/буулгах", () => (mode === "air" ? setMode("water") : setMode("air")));
  const bk = X.vessel("beaker", { r: 0.75, h: 1.9, color: "#9fd0ff", op: 0.5, level: 0.55 }); bk.g.position.y = 0.1; jg.add(bk.g); X.tag(bk.g, "Нэрмэл устай аяга 600 мл");
  const thm = X.cyl(0.03, 0.03, 2.2, X.glass(), { seg: 10 }); thm.position.set(0.48, 0.1, -0.3); thm.rotation.z = 0.12; jg.add(thm);
  const thr = X.cyl(0.011, 0.011, 1, "#dc2626"); thr.position.set(0.48, 0.15, -0.3); thr.rotation.z = 0.12; jg.add(thr);
  const tray = X.add(new T.Group(), 2.3, 0, 1.3); tray.add(X.rbox(1.7, 0.08, 1.0, 0.03, "#e2e8f0"));
  ["#9b7fd1", "#c9a943", "#6b2f27", "#e9e4da"].forEach((c, i) => { const m = new T.Mesh(new T.IcosahedronGeometry(0.16, 0), X.mat(c, { flat: true, r: 0.6 })); m.position.set(-0.55 + i * 0.37, 0.2, (i % 2) * 0.2 - 0.1); m.scale.set(1, 0.8, 1.15); m.rotation.set(i, i * 2, 0); tray.add(m); });
  X.tag(tray, "Дээжийн тавиур");
  const card = X.text("Нягт, г/см³ (20 °C)\nкварц 2.65 · кальцит 2.71\nфлюорит 3.18 · пирит 5.01\nмагнетит 5.18 · гематит 5.26\nгаленит 7.58 · шаазан 2.40\nAl₂O₃ 3.95 · PLA 1.24\nAl 2.70 · Cu 8.96", { w: 2.0, size: 40, bg: "#fffbeb", color: "#1f2937", bold: false });
  X.add(card, 3.5, 1.15, -1.9, -0.35); X.add(X.box(0.1, 0.25, 0.3, "#64748b"), 3.5, 0, -1.95);
  X.tag(card, "Нягтын лавлах хүснэгт");
  const lblM = X.label("", [cx, 5.35, 0.95], { cls: "big" }), lblS = X.label("", [cx + 0.75, 2.2, 0.4]);
  /* ---- төлөв ---- */
  let fWarn = false, jh = 0.3, jt = 0.3, mode = "air", rd = 0, tgt = 0, mAir = null, mWat = null, stable = 0, floatF = false, hs = 0.3, ys = 2.2, data = [];
  const JL = () => (X.p.sink ? 1.06 : 0.3), JH = () => (X.p.sink ? 1.72 : 1.5);
  const WT0 = 0.1 + 0.05 + 0.55 * (1.9 * 0.97 - 0.05);
  function build() {
    if (smp) { X.g.remove(smp); smp.geometry.dispose(); }
    const [, , kind, c] = info(), s = 0.22 * Math.cbrt(vol(X.p.s)); let geo, mt;
    if (kind === "min") { geo = new T.IcosahedronGeometry(s * 0.62, 0); geo.scale(1, 0.85, 1.12); mt = X.mat(c, { flat: true, r: 0.55, m: ["pyr", "gal", "hem", "mag"].includes(mk()) ? 0.55 : 0 }); hs = s * 1.05; }
    else if (kind === "pla") { geo = new T.BoxGeometry(s, s, s); mt = X.mat(c, { r: 0.7 }); hs = s; }
    else { geo = new T.CylinderGeometry(s * 0.5, s * 0.5, s * 1.1, 24); mt = X.mat(c, kind === "met" ? { m: 0.9, r: 0.3 } : { r: 0.3 }); hs = s * 1.1; }
    smp = new T.Mesh(geo, mt); smp.castShadow = true; X.g.add(smp); X.tag(smp, (UNK[X.p.s] || MAT[X.p.s][0]) + ` — V ≈ ${vol(X.p.s).toFixed(1)} см³`);
    ys = X.p.sink ? 2.55 : 2.2; snk.visible = !!X.p.sink;
    lblS.set(UNK[X.p.s] || MAT[X.p.s][0]);
  }
  // Жингийн бодит заалт (г): дээжийн жин − түлхэх хүч (+ живүүлэгч — усанд тарласан)
  function physics() {
    const V = vol(X.p.s), rs = rhoS(), m = rs * V, rw = rhoW(X.p.T), bot = ys - hs / 2;
    const sub = (wt, b, h) => clamp((wt - b) / h, 0, 1);
    const wt = jh + WT0, phi = sub(wt, bot, hs);
    const snBot = bot - 0.45, phk = X.p.sink ? sub(wt, snBot, 0.26) : 0;
    let read = m - 0.0012 * V - rw * V * phi + (phi > 0 || phk > 0 ? 0.008 : 0);
    if (X.p.sink) read += (SNK.m - rw * SNK.V * phk) - (SNK.m - rw * SNK.V);
    floatF = !X.p.sink && read < 0;
    let y = ys;
    if (floatF) { read = 0.003; const pf = rs / rw; y = Math.max(ys, wt + hs / 2 - pf * hs); }
    return { read, y, wt, phi };
  }
  function setMode(md) { mode = md; fWarn = false; jt = md === "water" ? JH() : JL(); stable = 0; X.step(md === "water" ? 2 : 1); }
  function rec() {
    if (mAir == null || mWat == null) { X.note("Эхлээд дээжийг агаарт, дараа нь усанд жигнэнэ үү", true); return; }
    const rw = rhoW(X.p.T), dm = mAir - mWat;
    if (dm <= 0.02) { X.note("Хэмжилт буруу — дээж бүрэн усанд ороогүй", true); return; }
    const rho = rw * mAir / dm, near = Object.entries(MAT).reduce((a, b) => (Math.abs(b[1][1] - rho) < Math.abs(a[1][1] - rho) ? b : a));
    const name = UNK[X.p.s] || MAT[X.p.s][0];
    data.push({ s: X.p.s, n: name, rho, near: near[0], c: info()[3] });
    X.row([name, +mAir.toFixed(2), +mWat.toFixed(2), +rho.toFixed(3), near[1][0]]);
    X.bars(data.slice(-10).map((d) => [d.n.replace("Үл мэдэгдэх дээж ", "№").split(" ")[0], +d.rho.toFixed(3), d.c]));
    X.step(3); X.step(4);
    const tr = rhoS(), isU = !!UNK[X.p.s];
    let s = `ρ = ρ<sub>ус</sub>·m<sub>агаар</sub>/(m<sub>агаар</sub> − m<sub>ус</sub>) = ${rw.toFixed(4)}·${mAir.toFixed(2)}/${dm.toFixed(2)} = <b>${rho.toFixed(3)} г/см³</b> → хамгийн ойр: <b>${near[1][0]} (${near[1][1]})</b>.`;
    if (isU) s += ` Жинхэнэ дээж: ${info()[0]} (${tr.toFixed(2)}) — ${near[0] === mk() ? "зөв таньлаа ✓" : "буруу таньсан ✗"}.`;
    else s += ` Лавлах ${tr.toFixed(3)} г/см³, зөрүү ${pct(rho, tr)}.`;
    if (info()[2] === "pla") s += ` Хэвлэсэн PLA-ийн илэрхий нягт: дүүргэлт ≈ ${Math.round(clamp((rho / 1.24 - 0.45) / 0.55, 0, 1) * 100)}% (цул PLA 1.24).`;
    X.result(s);
  }
  const tk = every(8);
  const defS = lab.startsWith("mat-12") ? "pla" : lab.startsWith("mat-4") ? "unk1" : "unk1";
  return {
    title: "Архимедийн аргаар нягт тодорхойлж материалыг таних",
    goal: "Дээжийг агаарт ба усанд жигнэж түлхэх хүчээр эзлэхүүнийг олон нягтыг тодорхойлох, лавлах хүснэгттэй харьцуулж эрдэс/материалыг таних; 3D хэвлэсэн эдлэлийн илэрхий нягт ба дүүргэлтийг үнэлэх.",
    kit: ["Аналитик жин 0.01 г (доод дэгээтэй)", "Жингийн гүүр (тавиур)", "Нэрмэл устай аяга 600 мл, термометр", "Лабораторийн өргөгч", "Нимгэн загасны утас", "Гууль живүүлэгч 20 г", "Дээж: эрдэс, керамик, металл, 3D хэвлэсэн PLA"],
    theory: "<p><b>Архимедийн хууль:</b> шингэнд дүрсэн биед түүний шахсан шингэний жинтэй тэнцүү түлхэх хүч үйлчилнэ: F<sub>A</sub> = ρ<sub>ус</sub>·V·g.</p><p>Агаарт m<sub>агаар</sub>, усанд m<sub>ус</sub> = m<sub>агаар</sub> − ρ<sub>ус</sub>V ⇒ V = (m<sub>агаар</sub> − m<sub>ус</sub>)/ρ<sub>ус</sub>, <b>ρ = ρ<sub>ус</sub>·m<sub>агаар</sub> / (m<sub>агаар</sub> − m<sub>ус</sub>)</b>.</p><p>Усны нягт температураас: 4 °C-д 0.99997, 20 °C-д 0.99821, 30 °C-д 0.99565 г/см³. Уснаас хөнгөн дээжид живүүлэгчийг усанд дүрсэн байдалд нь тарлаж (тэглэж) хэмжинэ — тэгвэл m<sub>ус</sub> сөрөг гарна.</p><p>Эрдсийн нягт таних шинж: кварц 2.65, кальцит 2.71, флюорит 3.18, пирит 5.01, магнетит 5.18, гематит 5.26, галенит 7.58 г/см³.</p>",
    safety: "Жинг доргиохгүй, агаарын урсгалгүй газар тавина. Галенит (PbS) хар тугалгатай — бээлийтэй барьж, дараа нь гараа угаана.",
    steps: ["Жинг тэглэж, дээжийг дэгээнд нимгэн утсаар өлгөнө (бэлэн)", "«Агаарт жигнэх» — аяга доошоо, заалт тогтворжиход m<sub>агаар</sub>-ыг бүртгэнэ", "«Усанд жигнэх» — өргөгчөөр аягыг өргөж, дээжийг бүрэн дүрээд (ханад хүргэхгүй) m<sub>ус</sub>-ыг бүртгэнэ", "«Бүртгэх» — ρ-г тооцоолно", "Лавлах хүснэгттэй харьцуулж материалыг таньж, өөр дээжээр давтана"],
    params: [{ k: "s", n: "Дээж", opts: Object.entries(UNK).concat(Object.entries(MAT).map(([k, v]) => [k, v[0]])), v: defS }, { k: "T", n: "Усны температур", u: "°C", min: 5, max: 35, step: 1, v: 20 }, { k: "inf", n: "PLA дүүргэлт (зөвхөн PLA)", u: "%", min: 10, max: 100, step: 5, v: 20 }, { k: "sink", n: "Живүүлэгч (усанд тарласан)", bool: true, v: defS === "pla" }],
    actions: [{ k: "air", n: "Агаарт жигнэх", icon: "minus" }, { k: "water", n: "Усанд жигнэх", pri: true, icon: "drop" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Дээж", y: "ρ, г/см³", lines: [{ y: 1, n: "ус", c: "#0891b2" }] },
    cols: ["Дээж", "m агаарт, г", "m усанд, г", "ρ, г/см³", "Хамгийн ойр"],
    view: { pos: [1.6, 5.4, 11.0], target: [-0.5, 2.5, 0] },
    reset() { data = []; mAir = mWat = null; mode = "air"; jh = jt = JL(); build(); const p = physics(); rd = tgt = p.read; X.result(null); X.step(0); },
    onParam(k) {
      if (k === "s" || k === "sink") { mAir = mWat = null; X.result(null); mode = "air"; jt = JL(); if (k === "sink") jh = jt; build(); }
      if (k === "inf" && info()[2] === "pla") { mAir = mWat = null; }
      if (k === "T") { mWat = null; }
    },
    onAction(k) { if (k === "air") setMode("air"); else if (k === "water") setMode("water"); else if (k === "rec") rec(); },
    tick(dt) {
      jh += clamp(jt - jh, -dt * 2.2, dt * 2.2);
      const p = physics(); tgt = p.read + X.noise(0.002);
      rd += (tgt - rd) * (1 - Math.exp(-dt * 7));
      const moving = Math.abs(jt - jh) > 1e-3; stable = !moving && Math.abs(tgt - rd) < 0.01 ? stable + dt : 0;
      if (stable > 0.3) {
        const v = Math.round(rd * 100) / 100;
        if (mode === "air" && mAir == null) { mAir = v; X.note(`m агаарт = ${v.toFixed(2)} г`); }
        if (mode === "water" && mWat == null && p.phi >= 0.999) { if (floatF) { if (!fWarn) { fWarn = true; X.note("Дээж хөвж байна (ρ < ρ ус) — «Живүүлэгч»-ийг асаана уу!", true); } } else { mWat = v; X.note(`m усанд = ${v.toFixed(2)} г`); } }
      }
      jg.position.y = jh; const Hs = jh - 0.12, phA = Math.asin(clamp(Hs / 1.5, 0.05, 0.99));
      arms.forEach((a, i) => { a.position.set(cx, 0.12 + Hs / 2 - 0.025, i < 2 ? 0.62 : -0.62); a.rotation.z = i % 2 ? phA : -phA; });
      knob.position.y = 0.12 + Hs / 2 - 0.2;
      smp.position.set(cx, p.y, 0); smp.rotation.y += dt * 0.05;
      snk.position.y = ys - hs / 2 - 0.45;
      const top = X.p.sink ? snk.position.y + 0.26 : p.y + hs / 2; thread.position.y = top; thread.scale.y = Math.max(0.01, 4.12 - top);
      thr.scale.y = 0.4 + X.p.T / 40 * 1.4;
      if (tk(dt)) {
        const s = (rd < 0 ? "−" : "") + Math.abs(rd).toFixed(2);
        bal.scr.set((c, W, H) => { c.shadowColor = "#7dffb2"; c.shadowBlur = 6; txt(c, s, W * 0.78, H * 0.55, H * 0.62, "#7dffb2", "right", 700, MONO); txt(c, "g", W * 0.82, H * 0.62, H * 0.32, "#7dffb2", "left", 800); txt(c, stable > 0.3 ? "●" : "○", W * 0.06, H * 0.3, H * 0.26, "#7dffb2", "left", 800); });
        lblM.set(`${s} г` + (mode === "water" ? " (усанд)" : " (агаарт)"));
      }
    },
    read: () => [["Жингийн заалт", rd.toFixed(2), "г"], ["m агаарт", mAir != null ? mAir.toFixed(2) : "—", "г"], ["m усанд", mWat != null ? mWat.toFixed(2) : "—", "г"], ["ρ ус (T)", rhoW(X.p.T).toFixed(4), "г/см³"], ["ρ дээж", mAir != null && mWat != null && mAir - mWat > 0.02 ? (rhoW(X.p.T) * mAir / (mAir - mWat)).toFixed(3) : "—", "г/см³"]],
    busy: () => Math.abs(jt - jh) > 1e-3,
    snap: () => ({ data: data.slice(-20), mode, mAir, mWat, jh: +jh.toFixed(4), rd: +rd.toFixed(4) }),
    load(s) { // хамтрагчийн өгөгдөл — итгэлгүй: тоо, сонголт, массивыг баталгаажуулна
      if (!s) return; const fin = (v) => (typeof v === "number" && Number.isFinite(v) ? v : null);
      data = (Array.isArray(s.data) ? s.data.slice(-20) : []).filter((d) => d && typeof d.n === "string" && fin(d.rho) != null)
        .map((d) => ({ s: String(d.s ?? ""), n: d.n, rho: d.rho, near: String(d.near ?? ""), c: typeof d.c === "string" ? d.c : "#64748b" }));
      mAir = fin(s.mAir); mWat = fin(s.mWat); if (s.mode === "air" || s.mode === "water") setMode(s.mode);
      if (fin(s.jh) != null) jh = clamp(s.jh, 0, 2); if (fin(s.rd) != null) rd = clamp(s.rd, -500, 5000);
      if (data.length) X.bars(data.slice(-10).map((d) => [d.n.replace("Үл мэдэгдэх дээж ", "№").split(" ")[0], +d.rho.toFixed(3), d.c])); },
  };
};
// ---- (mech end) ----
}

/* ======================= optic (A): хугарал, интерференц, поляризац, дифракцийн тор, фотоэффект ======================= */
{
const D2R = Math.PI / 180;
const LSAFE = "Лазерын туяаг (шууд болон ойсон) нүд рүү хэзээ ч бүү чиглүүл — 1 мВт-ын туяа ч торлог бүрхэвчийг гэмтээж болно. Туяаны өндрийг нүдний түвшнээс доор барьж, гялалзсан (толин) эд зүйлийг туяаны замаас зайлуул. Ажил дуусмагц лазерыг унтраана.";
// Френелийн ойлтын коэффициент (туйлшраагүй гэрэл), a — тусгалын өнцөг (рад)
function fres(n1, n2, a) { const s = n1 / n2 * Math.sin(a); if (s >= 1) return 1; const ci = Math.cos(a), ct = Math.sqrt(1 - s * s), rs = (n1 * ci - n2 * ct) / (n1 * ci + n2 * ct), rp = (n1 * ct - n2 * ci) / (n1 * ct + n2 * ci); return (rs * rs + rp * rp) / 2; }
const half = (v) => Math.round(v * 2) / 2;
// NB — K.beam-ийн орлуулга: гол туяа энгийн (normal) холилттой тул цагаан дэвсгэр дээр ч өнгөө хадгална, гадна сүүдэр нь additive
function NB(X, c = "#ff2a2a", o = {}) {
  const T = X.T, r = o.r || 0.016, base = o.op ?? 0.9, cg = (rr) => { const g = new T.CylinderGeometry(rr, rr, 1, 8, 1, true); g.translate(0, 0.5, 0); g.rotateX(Math.PI / 2); return g; };
  const m = new T.MeshBasicMaterial({ color: X.col(c), transparent: true, opacity: base, depthWrite: false, toneMapped: false }), mesh = new T.Mesh(cg(r), m); mesh.renderOrder = 6; mesh.frustumCulled = false; X.g.add(mesh);
  const hm = new T.MeshBasicMaterial({ color: X.col(c), transparent: true, opacity: base * 0.25, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), halo = new T.Mesh(cg(r * 3), hm); halo.renderOrder = 6; halo.frustumCulled = false; mesh.add(halo);
  const tv = new T.Vector3();
  return { mesh, color(hex) { m.color.copy(X.col(hex)); hm.color.copy(m.color); },
    set(a, b, op) { const L2 = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); mesh.visible = L2 > 1e-4 && (op == null || op > 0.003); if (!mesh.visible) return; mesh.position.set(a[0], a[1], a[2]); mesh.scale.set(1, 1, L2); tv.set(b[0], b[1], b[2]); mesh.lookAt(tv); if (op != null) { m.opacity = base * clamp(op, 0, 1); hm.opacity = m.opacity * 0.25; } } };
}

/* ---------- refr — Снеллийн хууль, бүрэн дотоод ойлт (Гартлийн оптик диск) ---------- */
OPTIC.refr = (X, sub, K) => {
  const T = X.T, MAT = { acr: ["Акрил (органик шил)", 1.490], bk7: ["Титэм шил (BK7)", 1.517], flint: ["Флинт шил (F2)", 1.620], unk: ["Үл мэдэгдэх шил", +(1.46 + Math.random() * 0.2).toFixed(3)] };
  const C = [0, 3.3, 0], RD = 2.2, RB = 1.25, ZR = 0.2, RT = 2.3;
  /* ---- 3D ---- */
  X.add(X.rbox(2.4, 0.18, 1.2, 0.06, "#2b3340", { r: 0.4 }), 0, 0, -0.35);
  X.add(X.cyl(0.08, 0.1, C[1] - 0.18, "#c7ccd4", { m: 0.85, r: 0.25 }), 0, 0.18, -0.3);
  const body = X.add(X.cyl(RD, RD, 0.06, "#e2e8f0", { r: 0.5, seg: 64 }), C[0], C[1], -0.06); body.rotation.x = Math.PI / 2;
  const rgl = RB / (RD * 0.98);
  const dt = K.tex(1024, 1024, (c, W) => {
    const m = W / 2, R = m - 6, rb = R * rgl;
    c.clearRect(0, 0, W, W); c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(m, m, R, 0, TAU); c.fill(); c.strokeStyle = "#1e293b"; c.lineWidth = 4; c.stroke();
    c.fillStyle = "rgba(14,165,233,.07)"; c.beginPath(); c.moveTo(m - rb, m); c.arc(m, m, rb, Math.PI, 0, true); c.fill();
    c.strokeStyle = "#1e293b";
    for (let a = 0; a < 360; a++) { const s = Math.sin(a * D2R), co = Math.cos(a * D2R), L = a % 10 === 0 ? 34 : a % 5 === 0 ? 22 : 12; c.lineWidth = a % 10 ? 1.5 : 3; c.beginPath(); c.moveTo(m + s * R, m - co * R); c.lineTo(m + s * (R - L), m - co * (R - L)); c.stroke();
      if (a % 10 === 0) { const q = a % 180, v = q <= 90 ? q : 180 - q; txt(c, String(v), m + s * (R - 58), m - co * (R - 58), 24, "#0f172a", "center", 800); } }
    c.setLineDash([12, 9]); c.strokeStyle = "#64748b"; c.lineWidth = 2; c.beginPath(); c.moveTo(m, m - R + 80); c.lineTo(m, m + R - 80); c.stroke(); c.setLineDash([]);
    c.strokeStyle = "#334155"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(m - R + 80, m); c.lineTo(m + R - 80, m); c.stroke();
    txt(c, "нормаль", m + 10, m - R + 100, 22, "#64748b", "left", 700); txt(c, "АГААР", m - R * 0.5, m - R * 0.62, 30, "#94a3b8", "center", 800); txt(c, "ШИЛ", m - R * 0.52, m + R * 0.62, 30, "#7dd3fc", "center", 800);
    txt(c, "Гартлийн оптик диск", m + R * 0.42, m - R * 0.72, 22, "#94a3b8", "center", 700);
  });
  const face = K.mesh(new T.CircleGeometry(RD * 0.98, 72), new T.MeshStandardMaterial({ map: dt.tex, roughness: 0.75 })); X.add(face, C[0], C[1], 0.005);
  X.tag(face, "Гартлийн оптик диск (0.5° уншилттай өнцгийн хуваарь)");
  const sh = new T.Shape(); sh.moveTo(RB, 0); sh.absarc(0, 0, RB, 0, Math.PI, true); sh.lineTo(RB, 0);
  const bgeo = new T.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false, curveSegments: 48 });
  const blk = K.mesh(bgeo, new T.MeshStandardMaterial({ color: X.col("#bfe6ff"), transparent: true, opacity: 0.38, roughness: 0.08, depthWrite: false })); blk.renderOrder = 2; X.add(blk, C[0], C[1], 0.05);
  blk.add(new T.LineSegments(new T.EdgesGeometry(bgeo, 25), new T.LineBasicMaterial({ color: X.col("#38bdf8"), transparent: true, opacity: 0.9 })));
  const arm = new T.Group(); X.add(arm, C[0], C[1], 0);
  const bar = X.box(0.14, RT + 0.6, 0.05, "#475569", { m: 0.5 }); bar.position.z = -0.14; arm.add(bar);
  const hub = X.cyl(0.17, 0.17, 0.08, "#1f2937", { m: 0.4 }); hub.rotation.x = Math.PI / 2; hub.position.z = -0.24; arm.add(hub);
  const brk = X.box(0.22, 0.26, 0.42, "#334155", { m: 0.4 }); brk.position.set(0, RT + 0.3, 0.03); arm.add(brk);
  const las = K.laser("#ff2a2a", { len: 0.7 }); las.g.rotation.z = -Math.PI / 2; las.g.position.set(0, RT + 0.46, ZR); arm.add(las.g); las.on(true);
  X.tag(las.g, "Лазер 650 нм — дарж тусгалын өнцгийг 10°-аар өөрчлөх", () => { X.setParam("i", X.p.i >= 80 ? 0 : Math.floor(X.p.i / 10) * 10 + 10); geom(); X.step(1); });
  X.tag(blk, "Хагас дугуй шил — дарж оруулах талыг солих", () => { X.setParam("side", X.p.side === "flat" ? "curved" : "flat"); geom(); });
  const pr = new T.Shape(); pr.moveTo(-0.45, 0); pr.lineTo(0.45, 0); pr.lineTo(0, 0.78); pr.lineTo(-0.45, 0);
  const prism = K.mesh(new T.ExtrudeGeometry(pr, { depth: 0.5, bevelEnabled: false }), new T.MeshStandardMaterial({ color: X.col("#d6f0ff"), transparent: true, opacity: 0.45, roughness: 0.05, depthWrite: false })); X.add(prism, 3.6, 0, 0.7); prism.rotation.y = 0.5; X.tag(prism, "Гурвалжин призм (нэмэлт дээж)");
  const plate = X.add(X.rbox(1.3, 0.28, 0.75, 0.03, X.mat("#d6f0ff", { op: 0.45, r: 0.05 })), 4.9, 0, -0.4, -0.3); X.tag(plate, "Тэгш өнцөгт шилэн хавтан (нэмэлт дээж)");
  const pw = X.add(X.rbox(1.1, 0.5, 0.8, 0.06, "#e5e7eb", { r: 0.5 }), -3.6, 0, -0.6, 0.3); X.tag(pw, "Лазерын тэжээл 3 В");
  const bI = NB(X, "#ff2a2a"), bL = NB(X, "#ff2a2a"), bR = NB(X, "#ff2a2a");
  const hal = K.halo("#ff5050", 0.5); X.add(hal, C[0], C[1], ZR + 0.03); hal.set(0.85);
  const lblA = X.label("", [C[0] - 2.9, C[1] + 2.0, 0.3], { cls: "big" });
  X.label("Хагас дугуй шил", [C[0] + 1.5, C[1] - 1.2, 0.4]);

  /* ---- оптик ---- */
  let st = {}, rdN = 0, data = [], ic = null, auto = null, crit = null;
  const nOf = () => MAT[X.p.m][1];
  function optics() {
    const n = nOf(), i = X.p.i * D2R;
    if (X.p.side === "flat") { const r = Math.asin(Math.sin(i) / n); return { n, i, r, R: fres(1, n, i), tir: false }; }
    const s = n * Math.sin(i); if (s >= 1) return { n, i, r: null, R: 1, tir: true };
    return { n, i, r: Math.asin(s), R: fres(n, 1, i), tir: false };
  }
  function geom() {
    st = optics(); rdN = X.noise(0.2);
    const { i, r, R, tir } = st, flat = X.p.side === "flat", psi = flat ? i : Math.PI - i; arm.rotation.z = psi;
    const P = [C[0], C[1], ZR], at = (dx, dy) => [C[0] + dx * RT, C[1] + dy * RT, ZR];
    bI.set([C[0] - RT * Math.sin(psi), C[1] + RT * Math.cos(psi), ZR], P, 1);
    const rop = clamp(0.14 + R * 4, 0.14, 1);
    if (flat) { bL.set(P, at(Math.sin(i), Math.cos(i)), rop); bR.set(P, at(Math.sin(r), -Math.cos(r)), 1 - R); }
    else { bL.set(P, at(Math.sin(i), -Math.cos(i)), tir ? 1 : rop); if (tir) bR.set(P, P, 0); else bR.set(P, at(Math.sin(r), Math.cos(r)), clamp(1 - R, 0.04, 1)); }
    const rv = rAng();
    lblA.set(`i = ${fmt1(X.p.i)}° · r = ${rv == null ? "БДО" : fmt1(rv) + "°"}`);
  }
  const fmt1 = (v) => (Math.round(v * 2) / 2).toFixed(1);
  const rAng = () => st.tir ? null : half(st.r / D2R + rdN);
  const sideN = () => X.p.side === "flat" ? "Хавтгай" : "Муруй";
  function rec() {
    const flat = X.p.side === "flat", i = X.p.i;
    if (st.tir) { X.row([sideN(), i, "БДО", +Math.sin(i * D2R).toFixed(4), "—"]); X.step(2); return; }
    const r = half(st.r / D2R + X.noise(0.2)), sg = Math.sin((flat ? r : i) * D2R), sa = Math.sin((flat ? i : r) * D2R);
    data.push({ f: flat, i, r, sg, sa }); X.row([sideN(), i, r, +sg.toFixed(4), +sa.toFixed(4)]); X.plot(0, +sg.toFixed(4), +sa.toFixed(4)); X.step(2); analyze();
  }
  function analyze() {
    const pts = data.filter((d) => d.sg > 0.03), n = nOf();
    let html = "";
    if (new Set(pts.map((d) => d.sg.toFixed(3))).size >= 4) {
      const f = X.linfit(pts.map((d) => [d.sg, d.sa])); if (f) { const err = (f.a - n) / n * 100; X.step(3);
        html = `sin α – sin β шулууны налалт → хугарлын илтгэгч <b>n = ${f.a.toFixed(3)}</b> (R² = ${f.r2.toFixed(4)}; ${X.p.m === "unk" ? "жинхэнэ" : MAT[X.p.m][0] + "-ийн лавлах"} утга ${n.toFixed(3)}, алдаа ${err >= 0 ? "+" : ""}${err.toFixed(1)}%).`; }
    }
    if (ic != null) { const nc = 1 / Math.sin(ic * D2R), icT = Math.asin(1 / n) / D2R; X.step(4); if (html) X.step(5);
      html += `${html ? " " : ""}Хязгаарын өнцөг <b>i<sub>кр</sub> = ${ic.toFixed(1)}°</b> (онол ${icT.toFixed(1)}°) → n = 1/sin i<sub>кр</sub> = <b>${nc.toFixed(3)}</b>.`; }
    X.result(html || null);
  }
  const replot = () => { X.plotClear(); if (data.length) X.plotSet(0, data.map((d) => [+d.sg.toFixed(4), +d.sa.toFixed(4)]).sort((a, b) => a[0] - b[0])); };

  return {
    title: "Гэрлийн хугарал: Снеллийн хууль ба бүрэн дотоод ойлт",
    goal: "Хагас дугуй шилээр гэрлийн хугарлыг судалж, Снеллийн хуулиар шилний хугарлын илтгэгч n-ийг олох; туяаг шилнээс агаарт гаргахад үүсэх хязгаарын өнцөг ба бүрэн дотоод ойлтыг ажиглаж n-ийг хоёр аргаар харьцуулах.",
    kit: ["Гартлийн оптик диск (өнцгийн хуваарьтай, эргэдэг гартай)", "Хагас дугуй шил (акрил, BK7, флинт)", "Лазер 650 нм, 1 мВт (II анги) ба тэжээл", "Гурвалжин призм, тэгш өнцөгт шилэн хавтан"],
    theory: "<p><b>Снеллийн хууль:</b> n₁·sin α = n₂·sin β. Агаараас (n₁ ≈ 1) шилэнд: <b>n = sin α / sin β</b> — sin α–sin β график координатын эхээр дайрсан шулуун, налалт нь n.</p><p>Хагас дугуй шилийн төв рүү чиглэсэн туяа муруй гадаргуу дээр нормалийн дагуу тусдаг тул хугардаггүй — зөвхөн хавтгай гадаргуу дээр хугарна.</p><p>Шилнээс агаарт гарахад β &gt; α; <b>sin i<sub>кр</sub> = 1/n</b> үед хугарсан туяа гадаргуугаар гулсаж, i &gt; i<sub>кр</sub> үед <b>бүрэн дотоод ойлт</b> болно (оптик шилэн кабель, призмт дуран).</p><p>Ойлтын хэсэг Френелийн томьёогоор: хэвийн тусгалд R = ((n−1)/(n+1))² ≈ 4%, хязгаарын өнцөгт ойртоход R → 1.</p>",
    safety: LSAFE,
    steps: ["Хагас дугуй шилийг дискийн төвд, хавтгай талыг 90°–90° шугамаар байрлуулна (бэлэн)", "Тусгалын өнцөг i-г 10°-аас 80° хүртэл өөрчилж, хугарлын өнцөг r-ийг дискийн хуваариас уншина", "Хэмжилт бүрийг «Бүртгэх» товчоор хүснэгтэд оруулна", "sin α – sin β графикийн налалтаас хугарлын илтгэгч n-ийг олно", "Туяаг муруй талаас оруулж, хугарсан туяа алга болох хязгаарын өнцгийг олно", "n = 1/sin i<sub>кр</sub>-ээр шалгаж, хоёр аргын үр дүнг харьцуулна"],
    params: [
      { k: "m", n: "Шилний төрөл", opts: Object.entries(MAT).map(([k, v]) => [k, v[0]]), v: "acr" },
      { k: "side", n: "Туяа оруулах тал", opts: [["flat", "Хавтгай талаас (агаар → шил)"], ["curved", "Муруй талаас (шил → агаар)"]], v: "flat" },
      { k: "i", n: "Тусгалын өнцөг i", u: "°", min: 0, max: 89, step: 0.5, v: 30 },
    ],
    actions: [{ k: "auto", n: "Автомат цуврал", icon: "timer", pri: true }, { k: "crit", n: "Хязгаарын өнцөг хайх", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "sin β (шилэн дэх өнцөг)", y: "sin α (агаар дахь өнцөг)", type: "scatter", fit: true, xr: [0, 1], yr: [0, 1] },
    cols: ["Тал", "i, °", "r, °", "sin β (шил)", "sin α (агаар)"],
    view: { pos: [0.8, 4.6, 10.8], target: [0, 3.0, 0] },
    reset() { data = []; ic = null; auto = crit = null; X.plotClear(); X.result(null); X.step(0); geom(); },
    onParam(k) { if (k === "m") { data = []; ic = null; replot(); X.result(null); } if (k === "i") X.step(1); geom(); },
    onAction(k) {
      if (k === "auto") { crit = null; const flat = X.p.side === "flat"; auto = { list: flat ? [10, 20, 30, 40, 50, 60, 70, 80] : [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 60, 70], t: 0.4 }; X.act("auto", { disabled: true }); }
      else if (k === "crit") { auto = null; X.act("auto", { disabled: false }); X.setParam("side", "curved"); crit = { i: Math.max(0, Math.floor(Math.asin(1 / nOf()) / D2R) - 8), t: 0 }; X.setParam("i", crit.i); geom(); X.act("crit", { disabled: true }); }
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (auto && (auto.t += dt) > 0.45) { auto.t = 0; const i = auto.list.shift(); X.setParam("i", i); X.step(1); geom(); rec(); if (!auto.list.length) { auto = null; X.act("auto", { disabled: false }); } }
      if (crit && (crit.t += dt) > 0.12) {
        crit.t = 0; crit.i += 0.5; X.setParam("i", crit.i); geom();
        if (st.tir || crit.i >= 89) { ic = crit.i - 0.25 + X.noise(0.12); X.row(["Муруй (i_кр)", +ic.toFixed(1), "БДО эхлэв", +Math.sin(ic * D2R).toFixed(4), "1"]); crit = null; X.act("crit", { disabled: false }); X.note(`Хязгаарын өнцөг ≈ ${ic.toFixed(1)}°`); analyze(); }
      }
      hal.material.opacity = 0.75 + 0.1 * Math.sin(performance.now() / 180);
    },
    read: () => { const r = rAng(); return [["Тусгалын өнцөг i", fmt1(X.p.i), "°"], ["Хугарлын өнцөг r", r == null ? "БДО" : r.toFixed(1), r == null ? "" : "°"], ["Ойлтын эрчим R", (st.R * 100).toFixed(1), "%"], ["Хязгаарын өнцөг", ic != null ? ic.toFixed(1) : "—", ic != null ? "°" : ""]]; },
    busy: () => !!(auto || crit),
    snap: () => ({ data: data.slice(-30), ic }),
    load(s) { if (!s) return; data = s.data || []; ic = s.ic ?? null; geom(); replot(); analyze(); },
  };
};

/* ---------- slit — давхар/дан ан цавын интерференц, дифракц ---------- */
OPTIC.slit = (X, sub, K) => {
  const T = X.T, LAS = { r: [650, "#ff2a2a", "Улаан лазер 650 нм"], g: [532, "#2bff5a", "Ногоон лазер 532 нм"], v: [405, "#8b5cff", "Ягаан-хөх лазер 405 нм"] };
  const SL = { d25: ["Давхар ан цав d = 0.25 мм (a = 0.04 мм)", 0.25, 0.04], d50: ["Давхар ан цав d = 0.50 мм (a = 0.04 мм)", 0.5, 0.04], s8: ["Дан ан цав a = 0.08 мм", 0, 0.08], s4: ["Дан ан цав a = 0.04 мм", 0, 0.04] };
  const XS = -4.0, Y = 1.5, h = Y - 0.28;
  /* ---- 3D ---- */
  K.rail(-6.5, 6.5, 0, { tag: "Оптик вандан 1.3 м (см хуваарьтай)" });
  const lc = K.carrier(-5.7, 0, h), las = K.laser("#ff2a2a", { len: 0.9 }); las.g.position.y = h; lc.add(las.g);
  X.tag(las.g, "Лазер — дарж асаах/унтраах", () => toggle());
  const sc = K.carrier(XS, 0, h);
  const fr = X.rbox(0.1, 0.95, 0.95, 0.03, "#1f2937", { r: 0.5 }); fr.position.y = h - 0.475; sc.add(fr);
  const stx = K.tex(256, 256, null), slide = K.plane(0.66, 0.66, stx.tex, { side: 2 }); slide.rotation.y = Math.PI / 2; slide.position.set(0.065, h, 0); sc.add(slide);
  X.tag(sc, "Ан цавтай слайд (шилэн хавтан дээрх хар бүрхүүлд зүссэн ан цав)");
  const scr = K.carrier(XS + 8, 0, 0.5);
  const board = X.rbox(0.06, 1.5, 2.6, 0.02, "#f8fafc", { r: 0.8 }); board.position.y = 0.47; scr.add(board);
  const PW = 1024, PH = 192, ptx = K.tex(PW, PH, null), pat = K.plane(2.5, 0.9, ptx.tex); pat.rotation.y = -Math.PI / 2; pat.position.set(-0.035, Y - 0.28, 0); scr.add(pat);
  X.tag(scr, "Дэлгэц (±125 мм) — зураглалыг томруулсан цонхонд харна");
  const ruler = X.add(X.rbox(4.0, 0.03, 0.3, 0.01, "#facc15", { r: 0.6 }), 1.2, 0, 1.6, 0.15); X.tag(ruler, "Метр шугам ба штангенциркуль");
  const bIn = NB(X, "#ff2a2a"), bC = NB(X, "#ff2a2a", { op: 0.7 }), bF1 = NB(X, "#ff2a2a", { op: 0.25 }), bF2 = NB(X, "#ff2a2a", { op: 0.25 });
  const hal = K.halo("#ff3030", 0.55); X.g.add(hal); const hin = K.halo("#ff3030", 0.3); X.add(hin, XS - 0.05, Y, 0);
  const ov = X.overlay({ title: "Дэлгэц — томруулсан харагдац", w: 300, h: 150, hidden: innerWidth < 760 });
  const lblD = X.label("", [XS + 8, Y + 1.15, 0], { cls: "big" });
  X.label("Ан цав", [XS, Y + 0.75, 0]); X.label("Лазер", [-5.7, Y + 0.45, 0]);

  /* ---- физик ---- */
  let on = false, data = [], auto = null;
  const lam = () => LAS[X.p.las][0], S = () => SL[X.p.sl];
  // I(y) — y мм-ээр, дэлгэц хүртэл L м
  function I(ymm) {
    const [, d, a] = S(), k = Math.PI * ymm * 1e-3 / (lam() * 1e-9 * X.p.L), b = k * a * 1e-3, s = Math.abs(b) < 1e-9 ? 1 : Math.sin(b) / b;
    let v = s * s; if (d) { const c = Math.cos(k * d * 1e-3); v *= c * c; } return v;
  }
  const dY = () => lam() * 1e-6 * X.p.L * 1e3 / S()[1];       // судлын зай Δy, мм
  const y1 = () => lam() * 1e-6 * X.p.L * 1e3 / S()[2];       // дан ан цавын 1-р минимум, мм
  const ext = () => S()[1] ? 1.3 * y1() : 2.5 * y1();
  const col = () => LAS[X.p.las][1];
  function drawSlide() {
    const [, d, a] = S();
    stx.redraw((c) => { c.fillStyle = "#0f172a"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#cbd5e1"; c.font = "700 20px Manrope, sans-serif"; c.textAlign = "center";
      c.fillText(d ? `d = ${d} мм` : `a = ${a} мм`, 128, 232); c.fillStyle = "#f8fafc"; const w = Math.max(2, a * 40);
      if (d) [-1, 1].forEach((s) => c.fillRect(128 + s * d * 40 - w / 2, 40, w, 160)); else c.fillRect(128 - w / 2, 40, w, 160); });
  }
  function drawScreen() {
    const ctx = ptx.ctx, img = ctx.createImageData(PW, PH), [cr, cg, cb] = hex2rgbL(col()), bg = [236, 239, 243], col1 = new Float32Array(PW);
    for (let x = 0; x < PW; x++) { let s = 0; for (let k = 0; k < 4; k++) s += I(((x + (k + 0.5) / 4) / PW - 0.5) * 250); col1[x] = on ? s / 4 : 0; }
    for (let y = 0; y < PH; y++) { const g = Math.exp(-(((y - PH / 2) / (PH * 0.16)) ** 2)); for (let x = 0; x < PW; x++) { const v = Math.min(1, col1[x] * g * 1.15), w = Math.max(0, v - 0.8) * 3, o = (y * PW + x) * 4;
      img.data[o] = bg[0] + (cr - bg[0]) * v + (255 - cr) * w * v; img.data[o + 1] = bg[1] + (cg - bg[1]) * v + (255 - cg) * w * v * 0.6; img.data[o + 2] = bg[2] + (cb - bg[2]) * v + (255 - cb) * w * v * 0.6; img.data[o + 3] = 255; } }
    ctx.putImageData(img, 0, 0); ctx.fillStyle = "#334155"; for (let mm = -120; mm <= 120; mm += 5) ctx.fillRect(PW / 2 + mm * PW / 250, PH - (mm % 50 ? 10 : 22), 1.5, mm % 50 ? 10 : 22);
    ptx.redraw(null);
    // томруулсан цонх
    const c = ov.ctx, W = ov.W, H = ov.H, Yo = S()[1] ? Math.min(1.3 * y1(), 5.5 * dY()) : 2.2 * y1();
    c.fillStyle = "#05070d"; c.fillRect(0, 0, W, H);
    if (on) for (let x = 0; x < W; x++) { const v = Math.min(1, I((x / W - 0.5) * 2 * Yo)); c.fillStyle = `rgba(${cr},${cg},${cb},${v})`; c.fillRect(x, 18, 1, H - 58); if (v > 0.75) { c.fillStyle = `rgba(255,255,255,${(v - 0.75) * 1.6})`; c.fillRect(x, 40, 1, H - 102); } }
    c.fillStyle = "#e2e8f0"; const stp = Yo > 12 ? 5 : Yo > 4 ? 1 : 0.5;
    for (let v = -Math.floor(Yo / stp) * stp; v <= Yo + 1e-9; v += stp) { const x = W / 2 + v / Yo * W / 2, big = Math.abs(v / (stp * 5) - Math.round(v / (stp * 5))) < 1e-6; c.fillRect(x, H - 38, 1, big ? 12 : 6); if (big) txt(c, String(+v.toFixed(1)), x, H - 18, 10, "#cbd5e1", "center", 700); }
    txt(c, on ? (S()[1] ? `Δy = ${dY().toFixed(2)} мм` : `2y₁ = ${(2 * y1()).toFixed(1)} мм`) : "Лазер унтраастай", 6, 9, 11, "#fbbf24", "left", 800); txt(c, "мм", W - 6, H - 18, 10, "#94a3b8", "right", 700);
  }
  function hex2rgbL(hx) { const n = parseInt(hx.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function layout() {
    const xs = XS + X.p.L * 10; scr.position.x = xs; lblD.set(on ? (S()[1] ? `Δy = ${dY().toFixed(2)} мм` : `2y₁ = ${(2 * y1()).toFixed(1)} мм`) : "L = " + X.p.L.toFixed(2) + " м");
    const c = col(); [bIn, bC, bF1, bF2].forEach((b) => b.color(c)); hal.material.color.copy(X.col(c)); hin.material.color.copy(X.col(c)); las.on(on);
    const tip = [-5.7 + 0.56, Y, 0], P = [XS - 0.02, Y, 0], E = [xs - 0.04, Y, 0], fz = Math.min(1.2, y1() / 100 * 1.0 + 0.02);
    bIn.set(tip, P, on ? 1 : 0); bC.set(P, E, on ? 1 : 0); bF1.set(P, [E[0], Y, fz], on ? 1 : 0); bF2.set(P, [E[0], Y, -fz], on ? 1 : 0);
    hal.position.set(xs - 0.06, Y, 0); hal.set(on ? 0.7 : 0); hin.set(on ? 0.8 : 0);
    drawScreen(); plotProfile();
  }
  function plotProfile() { const Y0 = ext(), pts = []; for (let k = 0; k <= 400; k++) { const y = -Y0 + 2 * Y0 * k / 400; pts.push([+y.toFixed(3), on ? +I(y).toFixed(4) : 0]); } X.chartCfg({ xr: [-+Y0.toFixed(1), +Y0.toFixed(1)] }); X.plotSet(0, pts); }
  function toggle(v = !on) { on = v; X.act("on", { on, n: on ? "Лазер унтраах" : "Лазер асаах" }); if (on) X.step(1); layout(); }
  function rec() {
    if (!on) { X.note("Эхлээд лазерыг асаана уу", true); return; }
    const [nm, d, a] = S(), dbl = !!d, sp = dbl ? dY() * (1 + X.noise(0.008)) : 2 * y1() * (1 + X.noise(0.015));
    const lc2 = dbl ? sp * d / X.p.L * 1e3 : sp / 2 * a / X.p.L * 1e3;
    data.push({ las: X.p.las, sl: X.p.sl, L: X.p.L, sp, lc: lc2 });
    X.row([nm.split(" (")[0], lam(), +X.p.L.toFixed(2), +sp.toFixed(3), +lc2.toFixed(1)]); X.step(dbl ? 2 : 5); analyze();
  }
  function analyze() {
    const ds = data.filter((d) => d.las === X.p.las && d.sl === X.p.sl); if (!ds.length) return;
    const [, d, a] = S(), Ls = new Set(ds.map((q) => q.L)); if (Ls.size >= 3) X.step(3);
    const mean = ds.reduce((s, q) => s + q.lc, 0) / ds.length;
    let html = `Дундаж λ = <b>${mean.toFixed(1)} нм</b> (${ds.length} хэмжилт, лазерын λ = ${lam()} нм, алдаа ${((mean - lam()) / lam() * 100).toFixed(1)}%).`;
    if (Ls.size >= 3) { const f = X.linfit(ds.map((q) => [q.L, q.sp])); if (f) { const lk = d ? f.a * d * 1e3 : f.a / 2 * a * 1e3; X.step(4);
      html = `${d ? "Δy" : "2y₁"}–L налалт ${f.a.toFixed(3)} мм/м (R² = ${f.r2.toFixed(4)}) → λ = ${d ? "налалт·d" : "налалт·a/2"} = <b>${lk.toFixed(1)} нм</b> (лазер ${lam()} нм, алдаа ${((lk - lam()) / lam() * 100).toFixed(1)}%). ` + html; } }
    if (ds.length >= 2) X.result(html);
  }

  return {
    title: "Гэрлийн интерференц ба дифракц (Юнгийн туршилт)",
    goal: "Давхар ан цавын интерференцийн зураглалаас судлын зай Δy-г хэмжиж, Δy = λL/d хамаарлаар лазерын долгионы уртыг тодорхойлох; дан ан цавын дифракцийн төв максимумын өргөнийг ан цавын өргөнтэй харьцуулах.",
    kit: ["Оптик вандан 1.3 м", "Лазер 650 / 532 / 405 нм (≤1 мВт)", "Ан цавтай слайд (давхар d = 0.25, 0.50 мм; дан a = 0.04, 0.08 мм)", "Цагаан дэлгэц", "Метр шугам, штангенциркуль"],
    theory: "<p><b>Давхар ан цав:</b> хоёр когерент долгионы замын зөрүү Δ = d·sinθ = mλ үед максимум. Жижиг өнцөгт y = L·tanθ ≈ L·sinθ ⇒ судлын зай <b>Δy = λL/d</b> ⇒ <b>λ = Δy·d/L</b>.</p><p>Эрчмийн тархалт: I(y) = I₀·cos²(πdy/λL)·sinc²(πay/λL) — cos² гишүүн нь интерференцийн судал, sinc² нь ан цав бүрийн дифракцийн бүрхүүл.</p><p><b>Дан ан цав:</b> a·sinθ = mλ (m = ±1, ±2…) үед минимум; төв максимумын өргөн <b>2y₁ = 2λL/a</b> — ан цав нарийсах тусам зураглал өргөсдөг.</p><p>Нарийвчлал нэмэхийн тулд 10 судлын нийт зайг хэмжиж 10-д хуваана.</p>",
    safety: LSAFE,
    steps: ["Лазер, ан цавтай слайд, дэлгэцийг вандан дээр нэг тэнхлэгт байрлуулна (бэлэн)", "Лазерыг асааж, дэлгэц дээрх зураглалыг ажиглана", "Давхар ан цавын судлын зай Δy-г (10 судлаар) хэмжиж «Бүртгэх» дарна", "L-ийг 0.5–1.0 м хооронд өөрчилж хэмжилтээ давтана", "Δy–L налалтаас λ = d·Δy/L-ийг тооцоолж, лазерын λ-тай харьцуулна", "Дан ан цавын төв максимумын өргөн 2λL/a-г хэмжиж харьцуулна"],
    params: [
      { k: "las", n: "Лазер", opts: Object.entries(LAS).map(([k, v]) => [k, v[2]]), v: "r" },
      { k: "sl", n: "Слайд", opts: Object.entries(SL).map(([k, v]) => [k, v[0]]), v: "d25" },
      { k: "L", n: "Ан цаваас дэлгэц хүртэл L", u: "м", min: 0.4, max: 1.0, step: 0.05, v: 0.8 },
    ],
    actions: [{ k: "on", n: "Лазер асаах", pri: true, icon: "bolt" }, { k: "auto", n: "Автомат цуврал (L)", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "y, мм (дэлгэц дээрх байрлал)", y: "I / I₀", type: "line", yr: [0, 1.05] },
    cols: ["Слайд", "λ(лазер), нм", "L, м", "Δy эсвэл 2y₁, мм", "λ(тооцсон), нм"],
    view: { pos: [-3.4, 6.6, 13.6], target: [-0.4, 1.2, 0] },
    reset() { on = false; data = []; auto = null; X.result(null); X.step(0); drawSlide(); toggle(false); },
    onParam(k) { if (k === "sl") drawSlide(); layout(); if (k !== "L") analyze(); },
    onAction(k) {
      if (k === "on") toggle();
      else if (k === "auto") { if (!on) toggle(true); auto = { list: [0.5, 0.6, 0.7, 0.8, 0.9, 1.0], t: 0.3 }; X.act("auto", { disabled: true }); }
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (auto && (auto.t += dt) > 0.5) { auto.t = 0; X.setParam("L", auto.list.shift()); layout(); rec(); if (!auto.list.length) { auto = null; X.act("auto", { disabled: false }); } }
      if (on) hin.material.opacity = 0.7 + 0.12 * Math.sin(performance.now() / 140);
    },
    read: () => [["Долгионы урт λ", lam(), "нм"], ["Зай L", X.p.L.toFixed(2), "м"], S()[1] ? ["Судлын зай Δy = λL/d", on ? dY().toFixed(2) : "—", "мм"] : ["Төв максимум 2λL/a", on ? (2 * y1()).toFixed(1) : "—", "мм"], ["Бүрхүүлийн 1-р минимум", on ? y1().toFixed(1) : "—", "мм"]],
    busy: () => !!auto,
    snap: () => ({ on, data: data.slice(-30) }),
    load(s) { if (!s) return; data = s.data || []; toggle(!!s.on); analyze(); },
  };
};

/* ---------- polar — Малюсын хууль ---------- */
OPTIC.polar = (X, sub, K) => {
  const T = X.T, SRC = { lamp: ["Чийдэн + конденсор (туйлшраагүй)", "#fff1c4"], laser: ["He-Ne лазер 633 нм (туйлширсан, 0°)", "#ff3030"] };
  const Y = 1.5, XP = -2.6, XA = 0.6, XD = 3.4, XSRC = -5.6;
  /* ---- 3D ---- */
  K.rail(-6.5, 4.4, 0);
  const lampG = new T.Group(); X.add(lampG, XSRC, 0.28, 0);
  lampG.add(X.rbox(1.1, 1.7, 0.95, 0.08, "#334155", { r: 0.45 }));
  const lt = X.cyl(0.2, 0.2, 0.45, "#1f2937", { m: 0.4 }); lt.rotation.z = -Math.PI / 2; lt.position.set(0.5, Y - 0.28, 0); lampG.add(lt);
  const lens = K.mesh(new T.CircleGeometry(0.17, 24), K.emMat("#fff1c4", 1.6)); lens.rotation.y = Math.PI / 2; lens.position.set(0.96, Y - 0.28, 0); lampG.add(lens);
  const fins = X.box(0.8, 0.12, 0.7, "#475569"); fins.position.y = 1.7; lampG.add(fins);
  X.tag(lampG, "Чийдэн, конденсор линз (туйлшраагүй гэрэл)");
  const lasC = K.carrier(XSRC, 0, Y - 0.28), las = K.laser("#ff3030", { len: 1.1, body: "#7f1d1d" }); las.g.position.y = Y - 0.28; lasC.add(las.g); las.on(true);
  X.tag(las.g, "He-Ne лазер 633 нм (шугаман туйлширсан, босоо)");
  const scaleTex = K.tex(512, 512, (c) => { const m = 256; c.clearRect(0, 0, 512, 512); c.fillStyle = "#e5e7eb"; c.beginPath(); c.arc(m, m, 256, 0, TAU); c.arc(m, m, 256 * 0.6 / 0.75, 0, TAU, true); c.fill(); c.strokeStyle = "#111827";
    for (let a = 0; a < 360; a += 5) { const s = Math.sin(a * D2R), co = Math.cos(a * D2R), L = a % 30 === 0 ? 30 : 14; c.lineWidth = a % 30 ? 2 : 4; c.beginPath(); c.moveTo(m + s * 252, m - co * 252); c.lineTo(m + s * (252 - L), m - co * (252 - L)); c.stroke(); if (a % 30 === 0) txt(c, String(a), m + s * 196, m - co * 196, 22, "#111827", "center", 800); } });
  const filmTex = K.tex(256, 256, (c) => { c.clearRect(0, 0, 256, 256); c.fillStyle = "rgba(51,65,85,.82)"; c.beginPath(); c.arc(128, 128, 128, 0, TAU); c.fill(); c.strokeStyle = "rgba(148,163,184,.35)"; c.lineWidth = 2; for (let x = 16; x < 256; x += 14) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 256); c.stroke(); }
    c.strokeStyle = "#fbbf24"; c.lineWidth = 6; c.beginPath(); c.moveTo(128, 14); c.lineTo(128, 242); c.stroke(); c.fillStyle = "#fbbf24"; c.beginPath(); c.moveTo(128, 2); c.lineTo(116, 24); c.lineTo(140, 24); c.fill(); });
  function holder(x, name, pickFn) {
    K.carrier(x, 0, Y - 0.75 - 0.28);
    const H = new T.Group(); H.position.set(x, Y, 0); H.rotation.y = Math.PI / 2; X.g.add(H);
    const ring = K.mesh(new T.TorusGeometry(0.76, 0.05, 8, 48), X.mat("#1f2937", { r: 0.4, m: 0.3 })); H.add(ring);
    const sc = K.mesh(new T.RingGeometry(0.6, 0.75, 48), new T.MeshStandardMaterial({ map: scaleTex.tex, transparent: true, side: T.DoubleSide, roughness: 0.6 })); H.add(sc);
    const film = new T.Group(); H.add(film);
    const fm = K.mesh(new T.CircleGeometry(0.58, 40), new T.MeshStandardMaterial({ map: filmTex.tex, transparent: true, side: T.DoubleSide, roughness: 0.4, depthWrite: false })); fm.renderOrder = 3; film.add(fm);
    const idx = X.box(0.05, 0.12, 0.05, "#dc2626"); idx.position.set(0, 0.56, 0.03); film.add(idx);
    X.tag(H, name, pickFn); return film;
  }
  const filmP = holder(XP, "Поляризатор — дарж 15°-аар эргүүлэх", () => { X.setParam("phi", X.p.phi + 15 > 180 ? 0 : X.p.phi + 15); X.step(5); beams(); });
  const filmA = holder(XA, "Анализатор — дарж 15°-аар эргүүлэх", () => { X.setParam("th", X.p.th + 15 > 360 ? 0 : X.p.th + 15); beams(); });
  const dc = K.carrier(XD, 0, Y - 0.22 - 0.28);
  const head = X.cyl(0.22, 0.22, 0.5, "#111827", { r: 0.4 }); head.rotation.z = Math.PI / 2; head.position.set(0.25, Y - 0.28, 0); dc.add(head);
  const ap = K.mesh(new T.CircleGeometry(0.13, 24), X.mat("#1e3a8a", { r: 0.1, m: 0.3 })); ap.rotation.y = -Math.PI / 2; ap.position.set(-0.255, Y - 0.28, 0); dc.add(ap);
  X.tag(dc, "Фотоэлемент (фотодиод) — гэрлийн эрчим хэмжигч");
  const dev = X.device({ w: 2.2, h: 1.45, d: 1.5, label: "Фотометр", screen: { w: 1.7, h: 0.55, y: 1.0, px: 320 }, knobs: [[-0.75, 0.42], [0.75, 0.42]] }); X.add(dev.g, 5.3, 0, 1.7, -0.75);
  X.tag(dev.g, "Фотометр (мкА)");
  K.cable([XD + 0.5, Y, 0], K.at(dev.g, [-0.75, 0.42, 0.8]), "#111827", { sag: 0.9 });
  const bm = (c, r, op) => [NB(X, c, { r, op }), NB(X, c, { r, op }), NB(X, c, { r, op })];
  const BL = bm("#ffc928", 0.07, 0.6), BZ = bm("#ff3030", 0.016, 0.9);
  const hl = K.halo("#fff1c4", 0.9); X.add(hl, XSRC + 0.98, Y, 0);
  const lblI = X.label("", [XD, Y + 0.75, 0], { cls: "big" });
  X.label("Поляризатор", [XP, Y + 1.0, 0]); X.label("Анализатор", [XA, Y + 1.0, 0]);

  /* ---- физик ---- */
  let rI = 0, aCur = 0, pCur = 0, data = [], auto = null;
  const lamp = () => X.p.src === "lamp";
  function inten() {
    const phi = X.p.phi * D2R, th = X.p.th * D2R, ex = 0.0012, I0 = lamp() ? 262 : 236;
    const I1 = lamp() ? I0 * 0.5 * 0.9 : I0 * (0.9 * Math.cos(phi) ** 2 + ex);
    return { I0, I1, I2: I1 * (0.9 * Math.cos(th - phi) ** 2 + ex) };
  }
  const meas = () => { const { I2 } = inten(); rI = Math.max(0, I2 * (1 + X.noise(0.003)) + 0.04 + X.noise(0.02)); };
  function beams() {
    const { I0, I1, I2 } = inten(), L = lamp(), set = L ? BL : BZ, off = L ? BZ : BL;
    off.forEach((b) => b.set([0, 0, 0], [0, 0, 0], 0));
    const x0 = XSRC + (L ? 0.98 : 0.67);
    set[0].set([x0, Y, 0], [XP, Y, 0], 1); set[1].set([XP, Y, 0], [XA, Y, 0], Math.max(0.02, I1 / I0)); set[2].set([XA, Y, 0], [XD - 0.26, Y, 0], I2 / I0 > 0.004 ? Math.max(0.03, I2 / I0) : 0);
    lampG.visible = L; lasC.visible = L === false; hl.set(L ? 0.9 : 0);
  }
  const d2 = () => { let d = ((X.p.th - X.p.phi) % 360 + 360) % 360; return d; };
  const c2 = () => Math.cos(d2() * D2R) ** 2;
  function replot() {
    const cos = X.p.cm === "cos";
    X.chartCfg(cos ? { x: "cos²(θ − φ)", xr: [0, 1], type: "scatter", fit: true } : { x: "Анализаторын өнцөг θ, °", xr: [0, 360], type: "both", fit: false });
    X.plotClear(); const pts = data.map((d) => cos ? [+d.c2.toFixed(4), +d.I.toFixed(2)] : [d.th, +d.I.toFixed(2)]).sort((a, b) => a[0] - b[0]); if (pts.length) X.plotSet(0, pts);
  }
  function rec() {
    meas(); const d = { th: X.p.th, d: d2(), c2: c2(), I: rI, src: X.p.src, phi: X.p.phi };
    data = data.filter((q) => !(q.th === d.th && q.src === d.src && q.phi === d.phi)); data.push(d);
    X.row([SRC[X.p.src][0].split(" ")[0], X.p.phi, X.p.th, +d.c2.toFixed(4), +rI.toFixed(2)]);
    if (d.d % 180 === 0) X.step(1); if (data.length >= 3) X.step(2); if (Math.abs(d.d % 180 - 90) < 1) X.step(4);
    replot(); analyze();
  }
  function analyze() {
    const ds = data.filter((q) => q.src === X.p.src && q.phi === X.p.phi); if (ds.length < 6) return;
    const cs = ds.map((q) => q.c2); if (Math.max(...cs) - Math.min(...cs) < 0.6) return;
    const f = X.linfit(ds.map((q) => [q.c2, q.I])); if (!f) return; X.step(3);
    const { I0 } = inten(), mn = ds.reduce((a, b) => (b.c2 < a.c2 ? b : a));
    X.result(`I–cos²(θ−φ) шулуун: <b>I = ${f.a.toFixed(1)}·cos²(θ−φ) ${f.b < 0 ? "−" : "+"} ${Math.abs(f.b).toFixed(2)} мкА</b>, R² = ${f.r2.toFixed(4)} — <b>Малюсын хууль</b> биелж байна. I<sub>max</sub> = ${f.a.toFixed(1)} мкА; хөндлөн байрлалд (θ−φ = ${mn.d}°) I = ${mn.I.toFixed(2)} мкА. ` +
      (lamp() ? `Туйлшраагүй гэрэл поляризатороор өнгөрөхөд эрчим ≈ 2 дахин буурна (I₀ = ${I0} → ${(I0 * 0.45).toFixed(0)} мкА).` : `Лазерын гэрэл аль хэдийн туйлширсан тул поляризатор дээр ч Малюсын хууль үйлчилнэ: I₁ = I₀cos²φ (φ = ${X.p.phi}°).`));
  }
  const tk = every(8);

  return {
    title: "Гэрлийн туйлшрал: Малюсын хууль",
    goal: "Хоёр поляризатороор (поляризатор ба анализатор) өнгөрсөн гэрлийн эрчим анализаторын өнцгөөс хэрхэн хамаарахыг хэмжиж, Малюсын хууль I = I₀cos²θ-г туршилтаар батлах; туйлшраагүй ба туйлширсан гэрлийг харьцуулах.",
    kit: ["Оптик вандан", "Чийдэн, конденсор линз / He-Ne лазер 633 нм", "Поляризатор ба анализатор (360° хуваарьтай эргэдэг шүүлтүүр)", "Фотоэлемент (фотодиод), фотометр (мкА)"],
    theory: "<p>Байгалийн гэрэлд цахилгаан орны вектор E бүх чиглэлд хэлбэлздэг. Поляризатор нь зөвхөн тэнхлэгийнхээ дагуух бүрдлийг нэвтрүүлж <b>шугаман туйлширсан</b> гэрэл үүсгэнэ; туйлшраагүй гэрлийн эрчим <b>2 дахин</b> буурна.</p><p>Анализаторын тэнхлэг туйлшралын хавтгайтай θ өнцөг үүсгэхэд E<sub>∥</sub> = E₀cosθ нэвтэрнэ; эрчим ∝ E²: <b>I = I₀·cos²θ</b> (Малюсын хууль). θ = 90°-д гэрэл бараг бүрэн унтарна.</p><p>Бодит поляризатор тэнхлэгийнхээ дагуух гэрлийн ~90%-ийг нэвтрүүлж, хөндлөн бүрдлийн ~0.1%-ийг алгасдаг (унтраалтын харьцаа ~1000:1).</p>",
    safety: LSAFE + " Чийдэнгийн бүрхүүл халдаг — гараар бүү хүр.",
    steps: ["Гэрлийн эх, поляризатор, анализатор, фотометрийг нэг тэнхлэгт байрлуулна (бэлэн)", "Анализаторыг θ = φ (хамгийн их гэрэл) байрлалд тавьж I₀-ийг хэмжинэ", "Анализаторыг 15°-аар эргүүлж I-г бүртгэнэ (0°–180°)", "I–cos²θ графикийг байгуулж шугаман хамаарлыг шалгана", "Хөндлөн (θ − φ = 90°) байрлалд гэрэл бараг бүрэн унтрахыг ажиглана", "Гэрлийн эх эсвэл поляризаторын өнцгийг өөрчилж үр дүнг харьцуулна"],
    params: [
      { k: "src", n: "Гэрлийн эх", opts: Object.entries(SRC).map(([k, v]) => [k, v[0]]), v: "lamp" },
      { k: "phi", n: "Поляризаторын өнцөг φ", u: "°", min: 0, max: 180, step: 5, v: 0 },
      { k: "th", n: "Анализаторын өнцөг θ", u: "°", min: 0, max: 360, step: 5, v: 0 },
      { k: "cm", n: "График", opts: [["th", "I – θ"], ["cos", "I – cos²(θ − φ)"]], v: "th" },
    ],
    actions: [{ k: "auto", n: "Автомат эргүүлэх (0–180°)", icon: "timer", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Анализаторын өнцөг θ, °", y: "I, мкА", type: "both", xr: [0, 360] },
    cols: ["Эх", "φ, °", "θ, °", "cos²(θ−φ)", "I, мкА"],
    view: { pos: [-6.4, 5.6, 10.6], target: [-0.9, 1.3, 0] },
    reset() { data = []; auto = null; X.result(null); X.step(0); aCur = X.p.th * D2R; pCur = X.p.phi * D2R; replot(); beams(); meas(); },
    onParam(k) { if (k === "src" || k === "phi") { X.step(5); X.result(null); analyze(); } if (k === "cm") { if (X.p.cm === "cos") X.step(3); replot(); } beams(); },
    onAction(k) {
      if (k === "auto") { auto = { th: 0, t: 0.3 }; X.setParam("th", 0); X.act("auto", { disabled: true }); }
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (auto && (auto.t += dt) > 0.32) { auto.t = 0; X.setParam("th", auto.th); aCur = auto.th * D2R; beams(); rec(); auto.th += 15; if (auto.th > 180) { auto = null; X.act("auto", { disabled: false }); } }
      const k = 1 - Math.exp(-dt * 7); aCur += (X.p.th * D2R - aCur) * k; pCur += (X.p.phi * D2R - pCur) * k; filmA.rotation.z = -aCur; filmP.rotation.z = -pCur;
      if (tk(dt)) { meas(); beams(); dev.scr.set([`I  ${rI.toFixed(2)} мкА`, `θ ${X.p.th}°  φ ${X.p.phi}°`]); lblI.set(`I = ${rI.toFixed(1)} мкА`); }
    },
    read: () => [["Анализатор θ", X.p.th, "°"], ["θ − φ", d2(), "°"], ["cos²(θ − φ)", c2().toFixed(3)], ["Фотогүйдэл I", rI.toFixed(2), "мкА"]],
    busy: () => !!auto,
    snap: () => ({ data: data.slice(-40) }),
    load(s) { if (!s) return; data = s.data || []; replot(); analyze(); beams(); },
  };
};

/* ---------- laser — дифракцийн тороор лазерын долгионы урт ---------- */
OPTIC.laser = (X, sub, K) => {
  const T = X.T, LAS = { r: [650, "#ff2a2a", "Улаан диод лазер 650 нм, 1 мВт"], g: [532, "#2bff5a", "Ногоон DPSS лазер 532 нм, 1 мВт"] };
  const XG = -2.8, Y = 1.5, h = Y - 0.28, P0 = 1.0, MMAX = 5;
  /* ---- 3D ---- */
  K.rail(-6.6, 6.0, 0);
  const lc = K.carrier(-5.8, 0, h), las = K.laser("#ff2a2a", { len: 1.0 }); las.g.position.y = h; lc.add(las.g);
  X.tag(las.g, "Лазер — дарж асаах/унтраах", () => toggle());
  const gc = K.carrier(XG, 0, h);
  const gf = X.rbox(0.1, 0.9, 0.9, 0.03, "#334155", { r: 0.5 }); gf.position.y = h - 0.45; gc.add(gf);
  const gtx = K.tex(256, 256, null), gp = K.plane(0.6, 0.6, gtx.tex, { side: 2, op: 0.92 }); gp.rotation.y = Math.PI / 2; gp.position.set(0.06, h, 0); gc.add(gp);
  X.tag(gc, "Дифракцийн тор (слайдын хүрээнд)");
  const sg = new T.Group(); X.add(sg, 1.2, 0, 0);
  [-2.85, 2.85].forEach((z) => { const f = X.box(0.5, 0.06, 0.5, "#374151"); f.position.z = z; sg.add(f); const p = X.box(0.08, 0.72, 0.08, "#9ca3af", { m: 0.7 }); p.position.set(0, 0.06, z); sg.add(p); });
  const sbd = X.rbox(0.08, 1.6, 6.3, 0.02, "#f8fafc", { r: 0.85 }); sbd.position.y = 0.7; sg.add(sbd);
  const SW = 2048, SH = 512, stx = K.tex(SW, SH, null), spl = K.plane(6.1, 1.52, stx.tex); spl.rotation.y = -Math.PI / 2; spl.position.set(-0.045, 1.5, 0); sg.add(spl);
  X.tag(sg, "Дэлгэц (±30 см хуваарьтай)");
  const rod = X.cyl(0.025, 0.025, 6.0, "#c7ccd4", { m: 0.85, r: 0.25 }); rod.rotation.x = Math.PI / 2; rod.position.set(-0.32, Y - 0.32, -3.0); sg.add(rod);
  const pm = new T.Group(); sg.add(pm);
  const pmh = X.cyl(0.15, 0.15, 0.28, "#111827", { r: 0.4 }); pmh.rotation.z = Math.PI / 2; pmh.position.set(-0.14, Y, 0); pm.add(pmh);
  const pmb = X.box(0.12, 0.3, 0.12, "#374151"); pmb.position.set(-0.32, Y - 0.32, 0); pm.add(pmb);
  const pmf = K.mesh(new T.CircleGeometry(0.1, 20), X.mat("#475569", { m: 0.6, r: 0.3 })); pmf.rotation.y = -Math.PI / 2; pmf.position.set(-0.43, Y, 0); pm.add(pmf);
  X.tag(pm, "Лазерын чадал хэмжигчийн мэдрэгч (фотодиод) — сонгосон эрэмбийн толбон дээр");
  const dev = X.device({ w: 2.2, h: 1.4, d: 1.5, label: "Чадал хэмжигч", screen: { w: 1.7, h: 0.55, y: 0.98, px: 320 }, knobs: [[-0.75, 0.4], [0.75, 0.4]] }); X.add(dev.g, -4.4, 0, -2.0, 0.25);
  X.tag(dev.g, "Лазерын чадал хэмжигч (мВт)");
  const beams = [], halos = [];
  const bIn = NB(X, "#ff2a2a");
  for (let i = 0; i <= 2 * MMAX; i++) { beams.push(NB(X, "#ff2a2a", { op: 0.85 })); const hh = K.halo("#ff2a2a", 0.35); X.g.add(hh); halos.push(hh); }
  const lblL = X.label("", [XG, Y + 1.25, 0], { cls: "big" });
  X.label("Лазер", [-5.8, Y + 0.45, 0]); X.label("Дэлгэц", [1.2, 2.55, 2.4]);

  /* ---- физик ---- */
  let on = false, cab = null, data = [], auto = null, rP = 0;
  const lam = () => LAS[X.p.las][0], col = () => LAS[X.p.las][1], dmm = () => 1 / X.p.N; // d, мм
  function orders() {
    const lm = lam() * 1e-9, d = 1e-3 / X.p.N, Ld = X.p.L * 10, list = []; let sum = 0;
    for (let m = -14; m <= 14; m++) { const s = m * lm / d; if (Math.abs(s) >= 1) continue; const b = Math.PI * 0.35 * m, e = m === 0 ? 1 : (Math.sin(b) / b) ** 2; list.push({ m, s, th: Math.asin(s), e }); sum += e; }
    list.forEach((o) => { o.e /= sum; o.z = Ld * Math.tan(o.th); o.on = Math.abs(o.z) <= 3.0; });
    return list;
  }
  const ordOf = (m) => orders().find((o) => o.m === m);
  function drawGrating() {
    gtx.redraw((c) => { c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, 256, 256); c.fillStyle = "rgba(100,116,139,.55)"; const st = X.p.N >= 600 ? 3 : X.p.N >= 300 ? 5 : 9; for (let x = 40; x < 216; x += st) c.fillRect(x, 40, 1.2, 150);
      c.fillStyle = "#0f172a"; c.font = "800 26px Manrope, sans-serif"; c.textAlign = "center"; c.fillText(`${X.p.N} зураас/мм`, 128, 226); });
  }
  function drawScreen(list) {
    const c = stx.ctx, [r, g, b] = (() => { const n = parseInt(col().slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; })(), pxmm = SW / 610;
    c.fillStyle = "#f3f4f6"; c.fillRect(0, 0, SW, SH);
    c.fillStyle = "#334155"; for (let mm = -300; mm <= 300; mm += 5) { const x = SW / 2 + mm * pxmm, big = mm % 50 === 0; c.fillRect(x, SH - (big ? 70 : mm % 10 ? 22 : 38), big ? 3 : 1.6, big ? 70 : mm % 10 ? 22 : 38); if (big) txt(c, String(mm / 10), x, SH - 92, 30, "#1f2937", "center", 800); }
    txt(c, "см", SW - 30, SH - 92, 28, "#475569", "right", 700); c.fillStyle = "rgba(51,65,85,.35)"; c.fillRect(SW / 2 - 1, 0, 2, SH - 110);
    if (on) for (const o of list) { if (!o.on) continue; const x = SW / 2 + o.z * 100 * pxmm, y = SH * 0.42, R = 26 + 60 * Math.sqrt(o.e), gr = c.createRadialGradient(x, y, 0, x, y, R);
      gr.addColorStop(0, `rgba(255,255,255,${Math.min(1, o.e * 4)})`); gr.addColorStop(0.18, `rgba(${r},${g},${b},${Math.min(1, 0.35 + o.e * 3)})`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); c.fillStyle = gr; c.fillRect(x - R, y - R, 2 * R, 2 * R);
      txt(c, `m=${o.m}`, x, y + 74, 24, "#475569", "center", 700); }
    stx.redraw(null);
  }
  function layout() {
    const xs = XG + X.p.L * 10; sg.position.x = xs; las.on(on); const cc = col(); bIn.color(cc);
    const list = orders(), tip = [-5.8 + 0.61, Y, 0], G = [XG - 0.02, Y, 0];
    bIn.set(tip, G, on ? 1 : 0);
    for (let i = 0; i <= 2 * MMAX; i++) {
      const m = i - MMAX, o = list.find((q) => q.m === m), b = beams[i], hh = halos[i]; b.color(cc); hh.material.color.copy(X.col(cc));
      if (!on || !o) { b.set(G, G, 0); hh.set(0); continue; }
      const op = clamp(0.25 + Math.sqrt(o.e) * 1.2, 0.2, 1);
      if (o.on) { b.set(G, [xs - 0.05, Y, o.z], op); hh.position.set(xs - 0.08, Y, o.z); hh.set(clamp(0.3 + o.e * 2, 0.3, 0.95)); }
      else { const t = 3.4 / Math.abs(Math.sin(o.th)); b.set(G, [XG + t * Math.cos(o.th), Y, Math.sign(o.z) * 3.4], op * 0.7); hh.set(0); }
    }
    const om = list.find((q) => q.m === X.p.pm), zm = om && om.on ? om.z : clamp(om ? om.z : X.p.pm * 1.0, -2.9, 2.9);
    pm.position.z = clamp(zm, -2.9, 2.9);
    cab?.remove(); cab = K.cable(K.at(pm, [-0.05, Y - 0.1, 0]), K.at(dev.g, [-0.75, 0.4, 0.8]), "#111827", { sag: 0.6 });
    lblL.set(`d = ${(1000 / X.p.N).toFixed(2)} мкм · L = ${X.p.L.toFixed(2)} м`);
    drawScreen(list);
  }
  const power = () => { const o = ordOf(X.p.pm); return on && o && o.on ? P0 * 0.88 * o.e : 0; };
  const measP = () => { const p = power(); rP = Math.max(0, p * (1 + X.noise(0.01)) + 0.0004 + X.noise(0.0002)); };
  function toggle(v = !on) { on = v; X.act("on", { on, n: on ? "Лазер унтраах" : "Лазер асаах" }); if (on) X.step(1); layout(); }
  function replot() { X.plotClear(); const pts = data.filter((d) => d.las === X.p.las && d.N === X.p.N && d.m !== 0).map((d) => [d.m, +d.s.toFixed(5)]); pts.push([0, 0]); X.plotSet(0, pts.sort((a, b) => a[0] - b[0])); }
  function rec() {
    if (!on) { X.note("Эхлээд лазерыг асаана уу", true); return; }
    const m = X.p.pm, o = ordOf(m);
    if (!o || !o.on) { X.note(`m = ${m} эрэмбийн толбо дэлгэцэнд буухгүй байна (sinθ = mλ/d ${o ? "> дэлгэцийн хэмжээ" : "> 1"})`, true); return; }
    measP(); const Lmm = X.p.L * 1000, x = o.z * 100 + X.noise(0.4), s = x / Math.hypot(x, Lmm), lc = m ? dmm() * 1e6 * s / m : null;
    data.push({ las: X.p.las, N: X.p.N, L: X.p.L, m, x, s, lc, P: rP });
    X.row([X.p.las === "r" ? "Улаан" : "Ногоон", X.p.N, +X.p.L.toFixed(2), m, +x.toFixed(1), +s.toFixed(4), lc ? +lc.toFixed(1) : "—", +rP.toFixed(4)]);
    X.step(2); if (m) X.step(3); if (new Set(data.map((d) => d.m)).size >= 2) X.step(4); if (new Set(data.map((d) => d.las)).size >= 2) X.step(5);
    replot(); analyze();
  }
  function analyze() {
    const ds = data.filter((d) => d.las === X.p.las && d.N === X.p.N && d.m !== 0); if (ds.length < 2) return;
    const ls = ds.map((d) => d.lc), mean = ls.reduce((a, b) => a + b, 0) / ls.length, sd = Math.sqrt(ls.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, ls.length - 1)), err = (mean - lam()) / lam() * 100;
    let html = `λ = d·sinθ/m: дундаж <b>λ = ${mean.toFixed(1)} ± ${sd.toFixed(1)} нм</b> (${ds.length} хэмжилт; ${LAS[X.p.las][2].split(",")[0]}, алдаа ${err >= 0 ? "+" : ""}${err.toFixed(2)}%).`;
    const f = X.linfit(ds.map((d) => [d.m, d.s]).concat([[0, 0]])); if (f && new Set(ds.map((d) => d.m)).size >= 2) html += ` sinθ–m налалт ${f.a.toFixed(4)} → λ = налалт·d = <b>${(f.a * dmm() * 1e6).toFixed(1)} нм</b>.`;
    const p0 = data.find((d) => d.m === 0 && d.las === X.p.las && d.N === X.p.N), p1 = data.find((d) => Math.abs(d.m) === 1 && d.las === X.p.las && d.N === X.p.N);
    if (p0 && p1 && p0.P > 0) html += ` Чадал: P₀ = ${p0.P.toFixed(3)} мВт, P₁ = ${p1.P.toFixed(3)} мВт (P₁/P₀ = ${(p1.P / p0.P).toFixed(2)}).`;
    X.result(html);
  }
  const tk = every(8);

  return {
    title: "Дифракцийн тороор лазерын долгионы урт тодорхойлох",
    goal: "Дифракцийн торны дараах m-р эрэмбийн толбуудын байрлалыг хэмжиж d·sinθ = mλ томьёогоор улаан ба ногоон лазерын долгионы уртыг тодорхойлох; эрэмбэ бүрт ногдох чадлыг чадал хэмжигчээр хэмжих.",
    kit: ["Оптик вандан", "Улаан диод лазер 650 нм, ногоон DPSS лазер 532 нм (≤1 мВт, II анги)", "Дифракцийн тор 100, 300, 600 зураас/мм", "Хуваарьтай дэлгэц (±30 см)", "Лазерын чадал хэмжигч (фотодиод мэдрэгч)", "Метр шугам"],
    theory: "<p>Торны үе <b>d = 1/N</b> (N — 1 мм дахь зураасын тоо). Хөрш зураасуудаас ирэх туяаны замын зөрүү d·sinθ = mλ үед үндсэн максимум: <b>d·sinθ = mλ</b>, m = 0, ±1, ±2…</p><p>Дэлгэц хүртэлх зай L, толбын төвөөс зай x бол <b>sinθ = x / √(x² + L²)</b> (тор өнцөг их тул tanθ ≈ sinθ ойролцооллыг хэрэглэхгүй). ⇒ <b>λ = d·sinθ / m</b>.</p><p>|mλ/d| &lt; 1 нөхцөлөөр ажиглагдах эрэмбийн хамгийн их тоо m<sub>max</sub> = ⌊d/λ⌋. Эрэмбүүдийн чадлын хуваарилалт ан цавын өргөнөөс хамаарна (sinc² бүрхүүл); ногоон гэрэл (λ бага) улаанаас бага өнцгөөр сарнина.</p>",
    safety: LSAFE + " Ногоон DPSS лазер үл үзэгдэх хэт улаан туяа ялгаруулж болзошгүй — шүүлтүүртэйг хэрэглэнэ.",
    steps: ["Лазер, дифракцийн тор, дэлгэцийг нэг шулуун дээр перпендикуляр байрлуулна (бэлэн)", "Лазерыг асааж, дэлгэц дээрх m = 0, ±1, ±2 толбуудыг ажиглана", "Тороос дэлгэц хүртэлх L ба толбын төвөөс зай x-ийг хэмжиж «Бүртгэх» дарна", "sinθ = x/√(x² + L²), λ = d·sinθ/m-ээр долгионы уртыг тооцоолно", "Чадал хэмжигчийг эрэмбэ бүрт тавьж чадлыг хэмжинэ", "Нөгөө лазераар давтаж, улаан ба ногоон гэрлийн λ-г харьцуулна"],
    params: [
      { k: "las", n: "Лазер", opts: Object.entries(LAS).map(([k, v]) => [k, v[2]]), v: "r" },
      { k: "N", n: "Дифракцийн тор", opts: [[100, "100 зураас/мм (d = 10 мкм)"], [300, "300 зураас/мм (d = 3.33 мкм)"], [600, "600 зураас/мм (d = 1.67 мкм)"]], v: 300 },
      { k: "L", n: "Тороос дэлгэц хүртэл L", u: "м", min: 0.2, max: 0.8, step: 0.05, v: 0.4 },
      { k: "pm", n: "Чадал хэмжигч: эрэмбэ m", min: -3, max: 3, step: 1, v: 1 },
    ],
    actions: [{ k: "on", n: "Лазер асаах", pri: true, icon: "bolt" }, { k: "auto", n: "Автомат (m = 0, ±1, ±2)", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Эрэмбэ m", y: "sin θ", type: "scatter", fit: true, xr: [-3, 3], yr: [-1, 1] },
    cols: ["Лазер", "N, /мм", "L, м", "m", "x, мм", "sin θ", "λ, нм", "P, мВт"],
    view: { pos: [-5.2, 6.6, 11.6], target: [-0.6, 1.2, 0] },
    reset() { on = false; data = []; auto = null; X.result(null); X.step(0); drawGrating(); toggle(false); replot(); },
    onParam(k) { if (k === "N") drawGrating(); layout(); if (k === "las" || k === "N") { replot(); X.result(null); analyze(); } },
    onAction(k) {
      if (k === "on") toggle();
      else if (k === "auto") { if (!on) toggle(true); const list = [0, 1, -1, 2, -2].filter((m) => ordOf(m)?.on); auto = { list, t: 0.2 }; X.act("auto", { disabled: true }); }
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (auto && (auto.t += dt) > 0.6) { auto.t = 0; if (auto.list.length) { X.setParam("pm", auto.list.shift()); layout(); rec(); } if (!auto.list.length) { auto = null; X.act("auto", { disabled: false }); } }
      if (tk(dt)) { measP(); dev.scr.set([`P  ${rP.toFixed(3)} мВт`, `m = ${X.p.pm}   λ ${lam()} нм`]); }
    },
    read: () => { const o = ordOf(X.p.pm); return [["Торны үе d", (1000 / X.p.N).toFixed(2), "мкм"], ["Толбын зай x (m = " + X.p.pm + ")", on && o && o.on ? (o.z * 100).toFixed(1) : "—", "мм"], ["Дифракцийн өнцөг θ", o ? (o.th / D2R).toFixed(1) : "—", o ? "°" : ""], ["Чадал P", rP.toFixed(3), "мВт"], ["Ажиглагдах m_max", Math.floor(1e-3 / X.p.N / (lam() * 1e-9))]]; },
    busy: () => !!auto,
    snap: () => ({ on, data: data.slice(-30) }),
    load(s) { if (!s) return; data = s.data || []; toggle(!!s.on); replot(); analyze(); },
  };
};

/* ---------- photo — фотоэффект: зогсоох хүчдэл, Планкийн тогтмол ---------- */
OPTIC.photo = (X, sub, K) => {
  const T = X.T, HC = 1239.84, HCONST = 6.62607e-34, QE = 1.602177e-19, CL = 2.99792458e8;
  const HG = { 365: 0.9, 405: 0.75, 436: 1.0, 546: 1.0, 577: 0.65 };
  const FC = { 365: "#6d28d9", 405: wl2hex(405), 436: wl2hex(436), 546: wl2hex(546), 577: wl2hex(577) };
  const CAT = { cs: ["Цези (Cs)", 2.14], na: ["Натри (Na)", 2.36], ca: ["Кальци (Ca)", 2.87] };
  const Y = 1.3, XL = -5.3, XF = -3.4, XT = -0.6;
  /* ---- 3D ---- */
  const lamp = new T.Group(); X.add(lamp, XL, 0, 0);
  lamp.add(X.rbox(1.3, 1.9, 1.1, 0.1, "#475569", { r: 0.45 }));
  [0.25, 0.45, 0.65].forEach((y) => { const v = X.box(0.9, 0.05, 1.12, "#334155"); v.position.y = 1.9 - y + 0.1; lamp.add(v); });
  const iris = X.cyl(0.3, 0.3, 0.08, "#111827", { m: 0.4 }); iris.rotation.z = -Math.PI / 2; iris.position.set(0.66, Y, 0); lamp.add(iris);
  const win = K.mesh(new T.CircleGeometry(0.2, 24), K.emMat("#dbe4ff", 2)); win.rotation.y = Math.PI / 2; win.position.set(0.745, Y, 0); lamp.add(win);
  X.tag(lamp, "Мөнгөн усны чийдэн (Hg) — гэрлийн хаалттай (ирис)");
  const hl = K.halo("#c7d2fe", 0.9); X.add(hl, XL + 0.78, Y, 0);
  const drs = X.add(X.rbox(1.1, 0.6, 0.8, 0.06, "#e5e7eb", { r: 0.5 }), XL, 0, -2.3); X.tag(drs, "Чийдэнгийн тэжээл (дроссель)");
  K.cable([XL + 0.1, 0.3, -1.95], [XL, 0.3, -0.55], "#111827", { sag: 0.2 });
  X.add(X.cyl(0.05, 0.05, Y - 0.4, "#c7ccd4", { m: 0.85 }), XF, 0.1, 0); X.add(X.cyl(0.28, 0.3, 0.1, "#374151"), XF, 0, 0);
  const ff = X.add(X.rbox(0.07, 0.8, 0.8, 0.03, "#1f2937", { r: 0.5 }), XF, Y - 0.4, 0);
  const fmat = new T.MeshBasicMaterial({ color: X.col(FC[436]), transparent: true, opacity: 0.8, side: T.DoubleSide, toneMapped: false }), filt = K.mesh(new T.PlaneGeometry(0.56, 0.56), fmat); filt.rotation.y = Math.PI / 2; X.add(filt, XF + 0.045, Y, 0);
  X.tag(ff, "Шүүлтүүр — дарж дараагийн долгионы уртыг сонгох", () => { const ks = Object.keys(HG), i = (ks.indexOf(String(X.p.lam)) + 1) % ks.length; X.setParam("lam", ks[i]); onLam(); });
  const rack = new T.Group(); X.add(rack, -3.3, 0, 2.1, 0.15); rack.add(X.rbox(2.2, 0.16, 0.5, 0.04, "#334155"));
  const spare = Object.keys(HG).map((k, i) => { const p = K.mesh(new T.PlaneGeometry(0.34, 0.34), new T.MeshBasicMaterial({ color: X.col(FC[k]), transparent: true, opacity: 0.85, side: T.DoubleSide, toneMapped: false })); p.position.set(-0.8 + i * 0.4, 0.33, 0); rack.add(p); return p; });
  X.tag(rack, "Шүүлтүүрийн иж бүрдэл: 365, 405, 436, 546, 577 нм");
  const tube = new T.Group(); X.add(tube, XT, 0, 0);
  tube.add(X.cyl(0.46, 0.5, 0.3, "#1f2937", { r: 0.5 }));
  const env = X.cyl(0.42, 0.42, 1.25, X.glass(), { seg: 32, open: true }); env.position.y = 0.3; env.renderOrder = 2; tube.add(env);
  const dome = K.mesh(new T.SphereGeometry(0.42, 24, 10, 0, TAU, 0, Math.PI / 2), X.glass()); dome.position.y = 1.55; dome.renderOrder = 2; tube.add(dome);
  const cath = K.mesh(new T.CylinderGeometry(0.3, 0.3, 0.8, 24, 1, true, 0, Math.PI), new T.MeshStandardMaterial({ color: X.col("#9a7b4f"), metalness: 0.7, roughness: 0.35, side: T.DoubleSide })); cath.position.y = Y; tube.add(cath);
  const anode = X.cyl(0.018, 0.018, 0.95, "#d1d5db", { m: 0.9, r: 0.2 }); anode.position.set(-0.04, Y - 0.47, 0); tube.add(anode);
  X.tag(tube, "Вакуум фотоэлемент: хагас цилиндр катод, төвд анод утас");
  const dev = X.device({ w: 2.7, h: 1.6, d: 1.6, label: "Фотоэлементийн хэмжүүр", labelY: 0.22, screen: { w: 2.1, h: 0.72, y: 1.12, px: 384, bg: "#0a0f0a" }, knobs: [[-0.85, 0.5], [0, 0.5]] }); X.add(dev.g, 2.7, 0, -0.6, -0.3);
  X.tag(dev.g, "Удаашруулах хүчдэлийн эх ба пикоамперметр");
  K.cable([XT + 0.3, 0.15, 0.25], K.at(dev.g, [0.75, 0.5, 0.8]), "#dc2626", { sag: 0.1 }); K.cable([XT + 0.3, 0.15, -0.25], K.at(dev.g, [1.05, 0.5, 0.8]), "#111827", { sag: 0.1 });
  const bA = NB(X, "#dbe4ff", { r: 0.06, op: 0.4 }), bB = NB(X, FC[436], { r: 0.06, op: 0.55 });
  const NE = 40, eim = new T.InstancedMesh(new T.SphereGeometry(0.036, 6, 5), new T.MeshBasicMaterial({ color: X.col("#38bdf8"), toneMapped: false }), NE); eim.frustumCulled = false; eim.renderOrder = 5; X.g.add(eim);
  const EL = Array.from({ length: NE }, () => ({ a: 0, y: 0, p: -1, pm: 1, back: false, v: 1 })), m4 = new T.Matrix4(), z0 = new T.Matrix4().makeScale(0, 0, 0);
  const lblU = X.label("", [XT, 2.35, 0], { cls: "big" });
  X.label("Hg чийдэн", [XL, 2.25, 0]); X.label("Шүүлтүүр", [XF, Y + 0.65, 0]);

  /* ---- физик ---- */
  let rI = 0, sw = null, queue = [], curves = [], sweeps = [], lastU0 = null, spawnAcc = 0;
  const Eph = () => HC / +X.p.lam, A = () => CAT[X.p.cat][1], apf = () => +X.p.ap / 100, fHz = () => CL / (+X.p.lam * 1e-9);
  function model(U) {
    const Ek = Eph() - A(); if (Ek <= 0) return { I: 0, Isat: 0, U0: null };
    const Isat = 38 * HG[X.p.lam] * apf() * Math.min(1, 0.25 + Ek / 1.2);
    const f = U <= -Ek ? 0 : U < 0 ? 0.55 * (1 + U / Ek) ** 2 : 1 - 0.45 * Math.exp(-U / 0.9);
    return { I: Isat * f - (U <= -Ek ? 0.006 * Isat * clamp((-U - Ek) / 0.5, 0, 1) : 0), Isat, U0: Ek };
  }
  const meas = (U) => model(U).I + 0.002 + X.noise(0.006);
  function onLam() { const c = FC[X.p.lam]; fmat.color.copy(X.col(c)); bB.color(c); spare.forEach((p, i) => (p.visible = Object.keys(HG)[i] !== String(X.p.lam))); X.step(1); beams(); }
  function beams() { const a = apf(); bA.set([XL + 0.78, Y, 0], [XF - 0.02, Y, 0], 0.35 + 0.65 * a); bB.set([XF + 0.06, Y, 0], [XT + 0.22, Y, 0], (X.p.lam == 365 ? 0.45 : 0.85) * (0.3 + 0.7 * a)); win.scale.setScalar(Math.sqrt(a)); hl.set(0.5 + 0.4 * a); }
  function setSeries() { X.chartCfg({ series: curves.map((c) => ({ n: c.n, c: c.c })) }); curves.forEach((c, i) => X.plotSet(i, c.pts)); }
  function startSweep() {
    if (sw) return; curves.push({ n: X.p.ap == 100 ? String(X.p.lam) : `${X.p.lam}·${X.p.ap}%`, c: X.p.lam == 365 ? "#7c3aed" : FC[X.p.lam] === "#000000" ? "#64748b" : FC[X.p.lam], pts: [] });
    if (curves.length > 6) curves.shift(); setSeries(); sw = { U: -2.5, acc: 0, i: curves.length - 1 }; X.act("curve", { disabled: true }); X.step(1);
  }
  function endSweep() {
    const cv = curves[sw.i], pts = cv.pts, Isat = Math.max(0, ...pts.map((p) => p[1])); sw = null; X.act("curve", { disabled: !!queue.length });
    let U0 = null;
    if (Isat > 0.1) { const sel = pts.filter(([u, i]) => u < 0 && i > 0.03 * Isat && i < 0.35 * Isat).map(([u, i]) => [u, Math.sqrt(i)]); const f = sel.length >= 3 ? X.linfit(sel) : null;
      if (f && f.a > 0) U0 = f.b / f.a; else { const p = pts.find(([, i]) => i > 0.03 * Isat); U0 = p ? Math.max(0, -p[0]) : null; } }
    X.step(2);
    const row = [+X.p.lam, +(fHz() / 1e14).toFixed(3), +X.p.ap, "муруй", +Isat.toFixed(2), U0 != null ? +U0.toFixed(3) : "—"]; X.row(row);
    if (U0 == null) X.note(`${X.p.lam} нм: фотоэффект ажиглагдсангүй — фотоны энерги ${Eph().toFixed(2)} эВ < A = ${A()} эВ (улаан хил λ₀ = ${(HC / A()).toFixed(0)} нм)`, true);
    else { lastU0 = U0; X.step(3); sweeps.push({ lam: +X.p.lam, ap: +X.p.ap, cat: X.p.cat, U0, Isat, f: fHz() }); lblU.set(`U₀ = ${U0.toFixed(2)} В`); }
    analyze();
  }
  function analyze() {
    const ss = sweeps.filter((s) => s.cat === X.p.cat), by = {}; ss.forEach((s) => (by[s.lam] = s));
    const pts = Object.values(by); let html = "";
    if (pts.length >= 3) { const f = X.linfit(pts.map((s) => [s.f, s.U0])); if (f) { const h = f.a * QE, Aw = -f.b, err = (h - HCONST) / HCONST * 100; X.step(4);
      html = `U₀–f шулуун (${pts.length} шүүлтүүр, R² = ${f.r2.toFixed(4)}): налалт h/e = ${(f.a * 1e15).toFixed(3)}·10⁻¹⁵ В·с → <b>h = ${(h * 1e34).toFixed(3)}·10⁻³⁴ Ж·с</b> (лавлах 6.626·10⁻³⁴, алдаа ${err >= 0 ? "+" : ""}${err.toFixed(1)}%); огтлолоос гаралтын ажил <b>A = ${Aw.toFixed(2)} эВ</b> (${CAT[X.p.cat][0]} ${A()} эВ), улаан хил λ₀ = hc/A = ${(HC / Aw).toFixed(0)} нм.`; } }
    for (const lam of Object.keys(HG)) { const s2 = ss.filter((s) => s.lam === +lam); const lo = s2.reduce((a, b) => (!a || b.ap < a.ap ? b : a), null), hi = s2.reduce((a, b) => (!a || b.ap > a.ap ? b : a), null);
      if (lo && hi && hi.ap > lo.ap) { X.step(5); html += ` ${lam} нм-д хаалт ${lo.ap}% → ${hi.ap}%: ханасан гүйдэл ${lo.Isat.toFixed(1)} → ${hi.Isat.toFixed(1)} нА болсон ч U₀ = ${lo.U0.toFixed(2)} ба ${hi.U0.toFixed(2)} В — <b>зогсоох хүчдэл гэрлийн эрчмээс хамаарахгүй</b>.`; break; } }
    X.result(html.trim() || null);
  }
  function rec() {
    const U = X.p.U, I = meas(U); rI = I;
    const u0 = U < 0 && Math.abs(I) < 0.05 && model(U).Isat > 0 ? -U : null;
    X.row([+X.p.lam, +(fHz() / 1e14).toFixed(3), +X.p.ap, +U.toFixed(2), +I.toFixed(3), u0 != null ? +u0.toFixed(2) : "—"]);
    if (u0 != null) { lastU0 = u0; X.step(3); }
  }
  function electrons(dt) {
    const md = model(X.p.U), Ek = md.U0, U = X.p.U, rate = md.Isat > 0 ? Math.min(70, 4 + md.Isat * 2.2) : 0;
    spawnAcc += rate * dt;
    for (let k = 0; k < NE; k++) {
      const e = EL[k];
      if (e.p < 0) { if (spawnAcc >= 1) { spawnAcc -= 1; e.a = 0.35 + Math.random() * (Math.PI - 0.7); e.y = Y - 0.35 + Math.random() * 0.7; e.p = 0; e.back = false; const ef = Math.sqrt(Math.random()); e.pm = U >= 0 ? 1.1 : clamp(ef * Ek / Math.max(1e-6, -U), 0, 1.1); e.v = 1.2 + (U > 0 ? U * 0.5 : 0) + ef; } else { eim.setMatrixAt(k, z0); continue; } }
      if (!e.back) { e.p += e.v * dt * 1.4; if (e.p >= e.pm && e.pm < 1) e.back = true; if (e.p >= 1) e.p = -1; } else { e.p -= e.v * dt * 1.2; if (e.p <= 0) e.p = -1; }
      if (e.p < 0) { eim.setMatrixAt(k, z0); continue; }
      const r = 0.28 * (1 - e.p) + 0.03 * e.p; m4.makeTranslation(XT + r * Math.sin(e.a), e.y, r * Math.cos(e.a)); eim.setMatrixAt(k, m4);
    }
    eim.instanceMatrix.needsUpdate = true;
  }
  const tk = every(8);

  return {
    title: "Фотоэффект: зогсоох хүчдэл ба Планкийн тогтмол",
    goal: "Мөнгөн усны чийдэнгийн өөр өөр долгионы урттай гэрлээр фотоэлементийн зогсоох хүчдэл U₀-г хэмжиж, Эйнштейний тэгшитгэл eU₀ = hf − A-аар Планкийн тогтмол h ба катодын гаралтын ажил A-г тодорхойлох; гэрлийн эрчим U₀-д нөлөөлөхгүйг шалгах.",
    kit: ["Мөнгөн усны чийдэн, тэжээл (дроссель), гэрлийн хаалт (ирис)", "Интерференцийн шүүлтүүр 365, 405, 436, 546, 577 нм", "Вакуум фотоэлемент (Cs / Na / Ca катод)", "Тохируулгат удаашруулах хүчдэлийн эх (−2.5…+3 В)", "Пикоамперметр (нА)"],
    theory: "<p><b>Эйнштейний тэгшитгэл:</b> hf = A + E<sub>k,max</sub>. Фотоэлектроныг анод хүрэхээс сэргийлэх удаашруулах хүчдэл: <b>eU₀ = E<sub>k,max</sub> = hf − A</b>.</p><p>⇒ <b>U₀ = (h/e)·f − A/e</b>: U₀–f график шулуун, налалт h/e, f тэнхлэгтэй огтлолцох цэг — улаан хил f₀ = A/h. Фотоны энерги E = hc/λ = 1239.8/λ[нм] эВ.</p><p>Гэрлийн эрчим нэмэгдэхэд фотоны <b>тоо</b> өсөж ханасан гүйдэл ихэсдэг ч нэг фотоны энерги (hf) өөрчлөгдөхгүй тул <b>U₀ эрчмээс хамаарахгүй</b>. λ &gt; λ₀ = hc/A үед ямар ч эрчимд фотоэффект ажиглагдахгүй.</p><p>U₀-ийн ойролцоо гүйдэл ∝ (U + U₀)² байдгаар √I–U шулууныг тэг рүү экстраполяцлан U₀-г нарийвчилж олно. Бодит хоолойд контактын потенциалын зөрүү A-ийн утгыг бага зэрэг шилжүүлдэг.</p><p>Тогтмол: h = 6.626·10⁻³⁴ Ж·с, e = 1.602·10⁻¹⁹ Кл, c = 2.998·10⁸ м/с.</p>",
    safety: "Мөнгөн усны чийдэн хэт ягаан (UV) туяа ялгаруулдаг — гэрэл рүү шууд бүү хар, UV хамгаалалттай шил зүүнэ. Чийдэнгийн бүрхүүл маш халдаг. Чийдэн хагарвал мөнгөн устай хаягдлыг тусгай журмаар цэвэрлэнэ.",
    steps: ["Мөнгөн усны чийдэнг асааж 5–10 мин халаана (бэлэн)", "Шүүлтүүрийг суулгаж, фотоэлемент рүү нэг долгионы урттай гэрэл тусгана", "Хүчдэлийг −2.5-аас +3 В хүртэл өөрчилж I–U муруй авна («I–U муруй» товч)", "Гүйдэл тэг болох зогсоох хүчдэл U₀-г тодорхойлно", "Дор хаяж 3 шүүлтүүрээр давтаж, U₀–f графикаас h ба A-г тооцоолно", "Гэрлийн хаалтыг өөрчилж, ханасан гүйдэл өөрчлөгдөх боловч U₀ хэвээр байхыг шалгана"],
    params: [
      { k: "lam", n: "Шүүлтүүр (Hg шугам)", opts: [["365", "365 нм (хэт ягаан)"], ["405", "405 нм (ягаан)"], ["436", "436 нм (хөх)"], ["546", "546 нм (ногоон)"], ["577", "577 нм (шар)"]], v: "436" },
      { k: "ap", n: "Гэрлийн хаалт (эрчим)", opts: [["25", "25%"], ["50", "50%"], ["100", "100%"]], v: "100" },
      { k: "U", n: "Хүчдэл U (сөрөг — удаашруулах)", u: "В", min: -2.5, max: 3, step: 0.02, v: 0 },
      { k: "cat", n: "Катодын материал", opts: Object.entries(CAT).map(([k, v]) => [k, `${v[0]}, A = ${v[1]} эВ`]), v: "cs" },
    ],
    actions: [{ k: "curve", n: "I–U муруй авах", icon: "play", pri: true }, { k: "all", n: "Бүх шүүлтүүрээр", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "U, В", y: "I, нА", type: "line", xr: [-2.5, 3], series: [{ n: "" }] },
    cols: ["λ, нм", "f, ×10¹⁴ Гц", "Хаалт, %", "U, В", "I, нА", "U₀, В"],
    view: { pos: [-1.2, 5.4, 10.2], target: [-1.0, 1.1, 0] },
    reset() { sw = null; queue = []; curves = []; sweeps = []; lastU0 = null; X.chartCfg({ series: [] }); X.result(null); X.step(0); X.act("curve", { disabled: false }); X.act("all", { disabled: false }); onLam(); lblU.set("U₀ = —"); rI = meas(X.p.U); },
    onParam(k) {
      if (k === "lam") onLam(); if (k === "ap") beams();
      if (k === "cat") { sw = null; queue = []; curves = []; sweeps = []; lastU0 = null; setSeries(); X.result(null); X.act("curve", { disabled: false }); X.act("all", { disabled: false }); tube.userData.tag = `Вакуум фотоэлемент: ${CAT[X.p.cat][0]} катод`; }
    },
    onAction(k) {
      if (k === "curve") startSweep();
      else if (k === "all") { if (sw) return; queue = Object.keys(HG); X.act("all", { disabled: true }); X.setParam("lam", queue.shift()); onLam(); startSweep(); }
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (sw) {
        sw.acc += dt * 90;
        while (sw && sw.acc >= 1) { sw.acc -= 1; const U = sw.U, I = meas(U); curves[sw.i].pts.push([+U.toFixed(2), +I.toFixed(3)]); X.plot(sw.i, +U.toFixed(2), +I.toFixed(3)); X.setParam("U", +U.toFixed(2));
          sw.U += U < 0 ? 0.02 : 0.1; if (sw.U > 3.0001) { endSweep(); if (queue.length) { X.setParam("lam", queue.shift()); onLam(); startSweep(); } else X.act("all", { disabled: false }); } }
      }
      electrons(dt);
      if (tk(dt)) { rI = meas(X.p.U); dev.scr.set((c, W, H) => { c.shadowBlur = 8; c.shadowColor = "#fbbf24"; txt(c, `U ${X.p.U >= 0 ? "+" : "−"}${Math.abs(X.p.U).toFixed(2)} В`, W * 0.06, H * 0.3, H * 0.3, "#fbbf24", "left", 700, MONO);
        c.shadowColor = "#57ff8a"; txt(c, `I ${rI.toFixed(2)} нА`, W * 0.06, H * 0.72, H * 0.3, "#57ff8a", "left", 700, MONO); c.shadowBlur = 0; txt(c, `${X.p.lam} нм`, W * 0.95, H * 0.3, H * 0.17, "#94a3b8", "right", 700); }); }
    },
    read: () => [["λ / f", `${X.p.lam} нм / ${(fHz() / 1e14).toFixed(2)}·10¹⁴`, "Гц"], ["Фотоны энерги hf", Eph().toFixed(3), "эВ"], ["Хүчдэл U", X.p.U.toFixed(2), "В"], ["Фотогүйдэл I", rI.toFixed(2), "нА"], ["U₀ (сүүлийн)", lastU0 != null ? lastU0.toFixed(3) : "—", lastU0 != null ? "В" : ""]],
    busy: () => !!sw || queue.length > 0,
    snap: () => ({ sweeps: sweeps.slice(-12), lastU0, c: curves.map((c) => ({ n: c.n, c: c.c })) }),
    load(s) { if (!s) return; sweeps = s.sweeps || []; lastU0 = s.lastU0 ?? null; curves = (s.c || []).map((c) => ({ ...c, pts: [] })); X.chartCfg({ series: curves.map((c) => ({ n: c.n, c: c.c })) }); analyze(); },
  };
};
}

/* ======================= optic (2-р хэсэг): fh, spec, star, xrd, xrf ======================= */
{
const sigm = (x) => 1 / (1 + Math.exp(-x));
const fmtDeg = (d) => { const a = Math.abs(d), g = Math.floor(a), mi = (a - g) * 60; return (d < 0 ? "−" : "") + g + "°" + mi.toFixed(1).padStart(4, "0") + "′"; };
// monAt(X, x, z, ry, w, h) — компьютерын дэлгэц байрлуулна
const monAt = (X, x, z, ry, w = 4.2, h = 2.6) => { const m = X.monitor({ w, h }); X.add(m.g, x, 0, z, ry); return m; };
// Дэлгэцийн толгой мөр
const monHead = (c, W, left, right) => { c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, 2000); c.fillStyle = "#16213d"; c.fillRect(0, 0, W, 44); txt(c, left, 16, 23, 21, "#e2e8f0", "left", 800); if (right) txt(c, right, W - 16, 23, 19, "#93c5fd", "right", 700); };
// Gauss–Jordan урвуу матриц (n×n); олдохгүй бол null
function invMat(M) {
  const n = M.length, A = M.map((r, i) => r.concat(Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (!(Math.abs(A[p][c]) > 1e-300)) return null;
    const tmp = A[c]; A[c] = A[p]; A[p] = tmp;
    const d = A[c][c]; for (let j = 0; j < 2 * n; j++) A[c][j] /= d;
    for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c]; if (f) for (let j = 0; j < 2 * n; j++) A[r][j] -= f * A[c][j]; }
  }
  return A.map((r) => r.slice(n));
}
// Улаан/шар анхааруулгын гэрэл (рентген, өндөр хүчдэл)
function warnLamp(X, K, x, y, z, c = "#ef4444") {
  const m = K.emMat(c, 0, { r: 0.3 }), s = new X.T.Mesh(new X.T.SphereGeometry(0.11, 14, 10), m), h = K.halo(c, 0.9);
  X.add(X.cyl(0.09, 0.11, 0.1, "#1f2937"), x, y - 0.1, z); X.add(s, x, y + 0.04, z); X.add(h, x, y + 0.04, z);
  return { set(v) { m.emissiveIntensity = v ? 2.6 : 0; h.set(v ? 0.8 : 0); } };
}

/* ---------- fh — Франк–Герцийн туршилт ---------- */
OPTIC.fh = (X, sub, K) => {
  const T3 = X.T, EX = 4.89, UC = X.rand(1.8, 2.4);
  const pHg = (Tc) => 10 ** (10.122 - 3190 / (Tc + 273.15)); // Hg ханасан уурын даралт, Па
  /* ---- 3D: зуух + хоолой ---- */
  const ox = -3.9, oz = -0.5, oven = new T3.Group(); X.add(oven, ox, 0, oz);
  oven.add(X.rbox(2.4, 0.3, 1.8, 0.06, "#4b5563", { m: 0.4, r: 0.4 }));
  const lid = X.rbox(2.4, 0.3, 1.8, 0.06, "#6b7280", { m: 0.5, r: 0.35 }); lid.position.y = 2.6; oven.add(lid);
  const back = X.box(2.3, 2.32, 0.08, "#a1a8b3", { m: 0.6, r: 0.3 }); back.position.set(0, 0.28, -0.84); oven.add(back);
  [-1.15, 1.15].forEach((x) => { const s = X.box(0.1, 2.32, 1.8, "#6b7280", { m: 0.5, r: 0.35 }); s.position.set(x, 0.28, 0); oven.add(s); });
  const win = new T3.Mesh(new T3.PlaneGeometry(2.2, 2.3), X.glass()); win.position.set(0, 1.44, 0.9); win.renderOrder = 2; oven.add(win);
  const heatM = K.emMat("#ff4d1a", 0, { base: "#3b2a24" });
  [0.7, 1.4, 2.1].forEach((y) => { const h = X.cyl(0.03, 0.03, 2.0, heatM); h.rotation.z = Math.PI / 2; h.position.set(1.0, y, -0.72); oven.add(h); });
  const tb = new T3.Group(); tb.position.set(0, 0.3, 0.05); oven.add(tb);
  tb.add(X.cyl(0.36, 0.4, 0.28, "#1f2937", { r: 0.5 }));
  const gl = X.cyl(0.3, 0.3, 1.7, X.glass(), { seg: 28 }); gl.position.y = 0.28; gl.renderOrder = 2; tb.add(gl);
  const dome = new T3.Mesh(new T3.SphereGeometry(0.3, 20, 10, 0, TAU, 0, Math.PI / 2), X.glass()); dome.position.y = 1.98; dome.renderOrder = 2; tb.add(dome);
  const cathM = K.emMat("#ff8a2a", 1.6, { base: "#7c2d12" }); const cath = X.cyl(0.05, 0.05, 0.22, cathM); cath.position.y = 0.42; tb.add(cath);
  const grid = new T3.Mesh(new T3.TorusGeometry(0.22, 0.014, 6, 32), X.mat("#cbd5e1", { m: 0.8, r: 0.3 })); grid.rotation.x = Math.PI / 2; grid.position.y = 1.35; tb.add(grid);
  const gm = X.cyl(0.22, 0.22, 0.006, "#94a3b8", { op: 0.45, m: 0.6 }); gm.position.y = 1.35; tb.add(gm);
  const anode = X.cyl(0.24, 0.24, 0.05, "#d1d5db", { m: 0.85, r: 0.25 }); anode.position.y = 1.72; tb.add(anode);
  const hg = X.sphere(0.07, "#e5e7eb", { m: 1, r: 0.08 }); hg.scale.y = 0.45; hg.position.set(0.13, 0.31, 0.06); tb.add(hg);
  const haze = new T3.Mesh(new T3.CylinderGeometry(0.26, 0.26, 1.15, 20, 1, true), K.glowMat("#8b7bff", 0)); haze.position.y = 1.05; haze.renderOrder = 5; tb.add(haze);
  const thermo = X.screen(1.2, 0.26, { px: 256, bg: "#160606", fg: "#ff7a59" }); thermo.mesh.position.set(0, 2.75, 0.905); oven.add(thermo.mesh);
  X.tag(oven, "Халаах зуух — Hg уурын даралтыг температураар тохируулна");
  X.tag(tb, "Франк–Герцийн хоолой: халаагууртай катод K, тор G, анод A; дотор нь хэдэн дусал мөнгөн ус");
  /* ---- удирдлага, осциллограф ---- */
  const ctl = X.device({ w: 2.6, h: 1.6, d: 1.6, label: "Франк–Герц удирдлага", labelY: 0.2, screen: { w: 2.0, h: 0.62, y: 1.15, px: 384, bg: "#06121f", fg: "#7dd3fc" }, knobs: [[-0.85, 0.6], [-0.3, 0.6], [0.25, 0.6], [0.8, 0.6]] });
  X.add(ctl.g, -0.55, 0, -0.7, 0.1); X.tag(ctl.g, "Удирдлагын блок: U₁ (сүлжээ), U₂ хурдасгах 0–30 В, U₃ саатуулах, зуухны халаалт — дарж скан эхлүүлэх", () => startScan());
  const sc = X.device({ w: 3.0, h: 2.1, d: 1.7, color: "#d6dbe3", label: "Осциллограф (XY)", labelY: 0.17, screen: { w: 2.1, h: 1.4, x: -0.3, y: 1.2, px: 512, bg: "#03140b" }, knobs: [[1.15, 1.55], [1.15, 1.1], [1.15, 0.65]] });
  X.add(sc.g, 3.4, 0, -0.6, -0.32); X.tag(sc.g, "Осциллограф XY горимд: X — U₂, Y — анодын гүйдэл (пикоамперметрийн гаралт)");
  [["#dc2626", 0.6, 0.35], ["#111827", 0.85, 0.25], ["#eab308", 1.1, 0.15]].forEach(([c, y, dz], i) => K.cable([ox + 1.2, y, oz + dz], K.at(ctl.g, [-1.0 + i * 0.22, 0.25, 0.82]), c, { sag: 0.3 }));
  [["#2563eb", 0.7], ["#111827", 0.95]].forEach(([c, x]) => K.cable(K.at(ctl.g, [x, 0.25, 0.82]), K.at(sc.g, [-1.2, 0.3, 0.86]), c, { sag: 0.25 }));
  X.label("Hg хоолой (зуухан дотор)", [ox, 3.3, oz]);
  const lbl = X.label("", [0.6, 2.4, -0.6], { cls: "big" });

  /* ---- физик ---- */
  // Анодын гүйдэл (нА): контактын потенциал UC-ээр шилжсэн энерги, 4.89 эВ тутам уян бус мөргөлдөөн,
  // U₃ — саатуулах потенциал, p — мөргөлдөөнгүй өнгөрөх магадлал (Hg уурын даралтаас), энергийн тархалт ±0.6 эВ
  const QN = [-1.6, -0.8, 0, 0.8, 1.6], QW = [0.11, 0.24, 0.3, 0.24, 0.11];
  function IA(U2, Tc, U3) {
    const e0 = U2 - UC; if (e0 <= 0) return 0;
    const P = pHg(Tc), pn = Math.exp(-P / 320), amp = 42 * Math.exp(-P / 2600), w = 0.3;
    let s = 0;
    for (let i = 0; i < 5; i++) { const e = e0 + QN[i] * 0.4; if (e <= 0) continue; s += QW[i] * ((1 - pn) * sigm(((e % EX) - U3) / w) + pn * sigm((e - U3) / w)); }
    const ion = Tc < 155 && e0 > 12 ? Math.exp((U2 - 27) / 2) * (155 - Tc) / 12 : 0; // бага T-д иончлол (10.4 эВ) → нурангын цэнэг
    return amp * 0.8 * (0.2 + Math.min(e0, 30) / 25) * s * (1 + ion);
  }
  let Tc = 150, U = 0, I = 0, scan = null, pts = [], peaks = [], dU = null, maxI = 10, warnIon = false, conds = new Set(), rI = 0;
  const tk = every(8);
  function measI() { I = IA(U, Tc, X.p.U3); rI = Math.max(0, I * (1 + X.noise(0.008)) + X.noise(0.04)); return rI; }
  function startScan() {
    if (scan) return;
    if (Tc < 140) { X.note("Зуух хангалттай халаагүй байна", true); return; }
    scan = { u: 0 }; pts = []; peaks = []; dU = null; maxI = 10; X.plotClear(); X.chartCfg({ lines: [] }); X.result(null); X.step(2); X.act("scan", { disabled: true });
  }
  function finish() {
    scan = null; X.act("scan", { disabled: false });
    const sm = pts.map((p, i) => { let s = 0, n = 0; for (let k = -2; k <= 2; k++) { const q = pts[i + k]; if (q) { s += q[1]; n++; } } return s / n; });
    peaks = [];
    for (let i = 5; i < sm.length - 20; i++) {
      if (pts[i][0] < UC + 3) continue;
      let ok = sm[i] > 0.4; for (let k = 1; k <= 5 && ok; k++) if (sm[i] < sm[i - k] || sm[i] < sm[i + k]) ok = false;
      if (!ok) continue;
      let mn = sm[i]; for (let k = i; k < Math.min(sm.length, i + 35); k++) mn = Math.min(mn, sm[k]);
      if (mn > sm[i] * 0.93) continue;
      const den = sm[i - 1] - 2 * sm[i] + sm[i + 1], off = den ? clamp(0.5 * (sm[i - 1] - sm[i + 1]) / den, -1, 1) : 0;
      peaks.push([pts[i][0] + off * 0.1, sm[i]]); i += 15;
    }
    peaks.forEach(([u, i], k) => X.row([+u.toFixed(2), +i.toFixed(2), +Tc.toFixed(0), X.p.U3, `${k + 1}-р оргил`]));
    X.chartCfg({ lines: peaks.map(([u], k) => ({ x: u, n: k ? "" : "оргил", c: "#e11d48" })) });
    conds.add(Math.round(Tc / 5) + "|" + X.p.U3); if (conds.size >= 2) X.step(5);
    if (peaks.length < 3) { X.result(`Зөвхөн ${peaks.length} оргил ялгарлаа — зуухны температурыг 170–190 °C, U₃ ≈ 1–2 В болгож дахин скан хийнэ үү.`); return; }
    X.step(3); X.step(4);
    const f = X.linfit(peaks.map(([u], k) => [k + 1, u])); dU = f.a;
    const lam = 1239.84 / dU, err = (lam - 253.65) / 253.65 * 100;
    X.result(`Оргилууд: ${peaks.map(([u]) => u.toFixed(2)).join(", ")} В → U<sub>n</sub>–n налалт <b>ΔU = ${dU.toFixed(3)} В</b> ⇒ өдөөлтийн энерги ΔE = eΔU = ${dU.toFixed(2)} эВ (Hg 6¹S₀→6³P₁). Цацрах гэрэл λ = hc/ΔE = <b>${lam.toFixed(1)} нм</b> — хэт ягаан (лавлах 253.7 нм, алдаа ${err >= 0 ? "+" : ""}${err.toFixed(1)}%). Шулууны огтлол ${f.b.toFixed(2)} В ⇒ контактын потенциалын ялгавар ≈ ${(f.b).toFixed(1)} В.`);
    X.note("Скан дууслаа — оргилуудыг хүснэгтэд бүртгэлээ");
  }
  function drawScope() {
    sc.scr.set((c, W, H) => {
      const ym = Math.max(10, Math.ceil(maxI / 10) * 10);
      const P = plotOn(c, 26, 10, W - 36, H - 28, { xr: [0, 30], yr: [0, ym], grid: [6, 5], traces: [{ pts, c: "#5dff9d", w: 2.6, glow: 9 }], ticks: [1, 1], xl: "U₂, В", yl: "I, нА" });
      c.fillStyle = "#eaffef"; c.beginPath(); c.arc(P.X(U), P.Y(Math.min(ym, rI)), 4, 0, TAU); c.fill();
    });
    ctl.scr.set([`U₂ ${U.toFixed(2)} В  U₃ ${(+X.p.U3).toFixed(1)} В`, `U₁ 1.5 В  I ${rI.toFixed(2)} нА`]);
    thermo.set(`T = ${Tc.toFixed(1)} °C`);
    lbl.set(`U₂ = ${U.toFixed(2)} В · I_A = ${rI.toFixed(2)} нА`);
  }

  return {
    title: "Франк–Герцийн туршилт: мөнгөн усны атомын энергийн түвшин",
    goal: "Удаашруулах (саатуулах) потенциалтай хоолойд электрон Hg атомтай уян бус мөргөлдөхийг анодын гүйдлийн I<sub>A</sub>(U₂) муруйгаар илрүүлж, атомын өдөөлтийн энерги ΔE ≈ 4.9 эВ болон цацрах гэрлийн долгионы уртыг тодорхойлох — атомын энергийн түвшин дискрет болохыг батлах.",
    kit: ["Франк–Герцийн Hg хоолой (катод, тор, анод)", "Термостаттай халаах зуух 140–200 °C, дижитал термометр", "Удирдлагын блок: U₁ 0–5 В, U₂ 0–30 В, U₃ 0–3 В, катодын халаалт", "Пикоамперметр (тогтмол гүйдлийн өсгөгч)", "Осциллограф (XY горим) эсвэл компьютерын интерфейс", "Холбох утсууд"],
    theory: "<p>Катодоос гарсан электрон тор хүртэл U₂ хүчдэлээр хурдасч eU₂ энерги авна. Энерги нь Hg атомын анхны өдөөлтийн энерги <b>ΔE = 4.89 эВ</b> хүрмэгц уян бус мөргөлдөж энергиэ алдаж, тор–анодын саатуулах U₃ потенциалыг давж чадахгүй — анодын гүйдэл огцом буурна.</p><p>U₂ өсөхөд нэг электрон 2, 3, … удаа мөргөлдөх тул гүйдлийн оргил <b>ΔU = ΔE/e ≈ 4.9 В</b> тутам давтагдана: U<sub>n</sub> = U<sub>c</sub> + n·ΔU (U<sub>c</sub> — катод ба торын контактын потенциалын ялгавар).</p><p>Өдөөгдсөн атом λ = hc/ΔE = 1239.8 эВ·нм / 4.89 эВ ≈ <b>253.7 нм</b> хэт ягаан гэрэл цацруулна.</p><p>Температур ↑ → Hg уурын даралт ↑ → чөлөөт гүйлтийн зам ↓: хонхор гүнзгий, гүйдэл бага. Температур бага бол электрон 10.4 эВ-д хүрч атомыг ионжуулж хийн цэнэг үүснэ.</p>",
    safety: "Зуухны гадаргуу 200 °C хүртэл халдаг — халуунд хамгаалах бээлий хэрэглэнэ. Хоолой мөнгөн устай: хагалахгүй, хагарвал өрөөг агааржуулж мөнгөн усыг тусгай аргаар цуглуулна. Зуух бүрэн халахаас өмнө (&lt;150 °C) U₂-ийг их өгвөл ионжилтын цэнэг үүсэж хоолой гэмтэнэ.",
    steps: ["Зуухыг 170–190 °C хүртэл халааж, Hg уурын даралтыг тогтворжуулна", "U₁ ≈ 1.5 В, саатуулах хүчдэл U₃ ≈ 1.5 В тохируулна (бэлэн)", "U₂-ийг 0 → 30 В өсгөж I_A(U₂) муруйг бичнэ («Скан»)", "Гүйдлийн оргилуудын U₂-ийг бүртгэнэ", "Оргил хоорондын зайнаас ΔE ба λ = hc/ΔE-г тооцоолно", "Температур эсвэл U₃-ийг өөрчилж дахин скан хийж муруйг харьцуулна"],
    params: [
      { k: "T", n: "Зуухны температур", u: "°C", min: 140, max: 200, step: 1, v: 180 },
      { k: "U3", n: "Саатуулах хүчдэл U₃", u: "В", min: 0, max: 3, step: 0.1, v: 1.5 },
      { k: "U2", n: "Хурдасгах хүчдэл U₂ (гараар)", u: "В", min: 0, max: 30, step: 0.1, v: 0 },
    ],
    actions: [{ k: "scan", n: "Скан U₂: 0 → 30 В", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "U₂, В", y: "I_A, нА", type: "line", xr: [0, 30] },
    cols: ["U₂, В", "I_A, нА", "T, °C", "U₃, В", "Тэмдэглэл"],
    view: { pos: [0.2, 6.6, 11.6], target: [-0.3, 1.4, -0.4] },
    reset() { Tc = 150; U = 0; scan = null; pts = []; peaks = []; dU = null; maxI = 10; warnIon = false; conds = new Set(); X.plotClear(); X.result(null); X.step(1); measI(); drawScope(); },
    onParam(k, v) { if (k === "U2" && !scan) { U = v; if (v > 10) X.step(2); } if (scan && (k === "U3" || k === "T")) { scan = null; startScan(); X.note("Нөхцөл өөрчлөгдсөн тул скан дахин эхэллээ"); } },
    onAction(k) {
      if (k === "scan") startScan();
      else if (k === "rec") { measI(); X.row([+U.toFixed(2), +rI.toFixed(2), +Tc.toFixed(0), X.p.U3, scan ? "скан" : "гараар"]); if (!scan) X.plot(0, +U.toFixed(2), +rI.toFixed(3)); }
    },
    tick(dt, t) {
      const Ts = X.p.T; Tc += (Ts - Tc) * (1 - Math.exp(-dt / 3)); heatM.emissiveIntensity = 0.4 + 1.6 * clamp((Ts - Tc) / 10, 0, 1) + 0.15 * Math.sin(t * 3);
      if (Math.abs(Ts - Tc) < 2 && Tc >= 150) X.step(0);
      if (scan) {
        for (let s = 0; s < 2; s++) { U = Math.min(30, scan.u += 0.1); measI(); pts.push([+U.toFixed(2), +rI.toFixed(3)]); X.plot(0, +U.toFixed(2), +rI.toFixed(3)); maxI = Math.max(maxI, rI); if (U >= 30) break; }
        if (U >= 30) finish();
      } else measI();
      if (!warnIon && Tc < 155 && U > 26) { warnIon = true; X.note("Ионжилт! Hg уурын даралт бага — хийн цэнэг үүсэж гүйдэл огцом өсөв", true); }
      const P = pHg(Tc), coll = U > UC + EX ? (1 - Math.exp(-P / 320)) * Math.min(1, (U - UC) / 25) : 0;
      haze.material.opacity = 0.05 + 0.22 * coll * (0.85 + 0.15 * Math.sin(t * 40)); cathM.emissiveIntensity = 1.4 + 0.1 * Math.sin(t * 9);
      if (tk(dt)) drawScope();
    },
    read: () => [["U₂", U.toFixed(2), "В"], ["Анодын гүйдэл I_A", rI.toFixed(2), "нА"], ["Зуухны T", Tc.toFixed(1), "°C"], ["Hg уурын даралт", pHg(Tc).toFixed(0), "Па"], ["ΔU (оргил хооронд)", dU ? dU.toFixed(3) : "—", dU ? "В" : ""]],
    busy: () => !!scan,
    snap: () => ({ Tc, dU, pk: peaks.map(([u, i]) => [+u.toFixed(2), +i.toFixed(2)]) }),
    load(s) { if (!s) return; Tc = s.Tc ?? Tc; dU = s.dU ?? null; peaks = s.pk || []; },
  };
};

/* ---------- spec — атомын шугаман спектр (торон спектроскоп) ---------- */
OPTIC.spec = (X, sub, K) => {
  const T3 = X.T;
  const GAS = {
    H: ["Устөрөгч (H₂)", "#e56ad6", [[656.28, 1], [486.13, 0.4], [434.05, 0.2], [410.17, 0.09]]],
    He: ["Гели (He)", "#ffc6a0", [[706.52, 0.3], [667.82, 0.45], [587.56, 1], [501.57, 0.35], [492.19, 0.15], [471.31, 0.15], [447.15, 0.45], [402.62, 0.12]]],
    Na: ["Натри (Na)", "#ffae2a", [[615.42, 0.07], [589.59, 0.6], [589.0, 1], [568.82, 0.1], [498.28, 0.07]]],
    Hg: ["Мөнгөн ус (Hg)", "#b7c6ff", [[579.07, 0.4], [576.96, 0.36], [546.07, 1], [491.6, 0.07], [435.83, 0.8], [407.78, 0.1], [404.66, 0.35]]],
    Ne: ["Неон (Ne)", "#ff5f2e", [[703.24, 0.5], [692.95, 0.3], [667.83, 0.35], [659.9, 0.3], [650.65, 0.6], [640.22, 1], [638.3, 0.5], [633.44, 0.45], [626.65, 0.4], [621.73, 0.2], [616.36, 0.25], [614.31, 0.5], [609.62, 0.35], [607.43, 0.35], [603.0, 0.2], [594.48, 0.4], [588.19, 0.25], [585.25, 0.6], [540.06, 0.2]]],
  };
  const BAL = { 656.28: 3, 486.13: 4, 434.05: 5, 410.17: 6 };
  const UNK = ["He", "Na", "Hg", "Ne", "H"][Math.floor(Math.random() * 5)];
  const gk = () => (X.p.g === "unk" ? UNK : X.p.g);
  const gName = () => (X.p.g === "unk" ? "Үл мэдэгдэх хий X" : GAS[X.p.g][0]);
  const dnm = () => 1e6 / +X.p.N;
  const D2R = Math.PI / 180;
  let LL = [];
  const buildLines = () => { LL = GAS[gk()][2].filter((l) => l[1] >= 0.06 && l[0] < dnm()).map(([wl, I]) => ({ wl, I, th: Math.asin(wl / dnm()) / D2R })).filter((l) => l.th < 40).sort((a, b) => a.th - b.th); };
  /* ---- 3D: өндөр хүчдэлийн тэжээл + цэнэгийн хоолой ---- */
  const hv = X.device({ w: 2.0, h: 0.9, d: 1.5, label: "Тэжээл 5 кВ", labelY: 0.16, screen: { w: 1.3, h: 0.34, y: 0.6, px: 256, bg: "#1a0b05", fg: "#ffb547" } });
  X.add(hv.g, -4.4, 0, -0.05, 0.25); X.tag(hv.g, "Цэнэгийн хоолойн өндөр хүчдэлийн тэжээл (5 кВ)");
  const tx = -4.15, tz = 0.15, tyc = 1.62;
  X.add(X.box(0.42, 1.72, 0.08, "#111827", { r: 0.6 }), tx, 0.9, tz - 0.22);
  const capG = X.add(X.cyl(0.05, 0.05, 0.95, X.glass(), { seg: 16 }), tx, 1.15, tz); capG.renderOrder = 2;
  const coreM = new T3.MeshBasicMaterial({ color: X.col("#e56ad6"), toneMapped: false });
  const core = X.add(new T3.Mesh(new T3.CylinderGeometry(0.024, 0.024, 0.95, 10), coreM), tx, 1.625, tz);
  const bulbG = K.glowMat("#e56ad6", 0.3);
  [1.05, 2.2].forEach((y) => { const b = X.add(X.sphere(0.13, X.glass(), { seg: 16 }), tx, y, tz); b.renderOrder = 2; X.add(new T3.Mesh(new T3.SphereGeometry(0.1, 12, 8), bulbG), tx, y, tz); X.add(X.cyl(0.075, 0.075, 0.16, "#9ca3af", { m: 0.85, r: 0.3 }), tx, y < 1.5 ? 0.9 : 2.3, tz); });
  const halo = K.halo("#e56ad6", 1.5); X.add(halo, tx, tyc, tz + 0.05); halo.set(0.8);
  X.tag(core, "Цэнэгийн хоолой (капилляр) — хий цахилгаан цэнэгт өдөөгдөж гэрэлтэнэ");
  /* ---- спектроскоп ---- */
  const sx = 0.3, sz = 0.25, ay = 1.62;
  X.add(X.cyl(0.95, 1.05, 0.18, "#1f2937", { r: 0.5 }), sx, 0, sz);
  X.add(X.cyl(0.13, 0.16, 1.12, "#374151", { m: 0.4 }), sx, 0.18, sz);
  const ring = K.tex(512, 512, (c) => {
    c.clearRect(0, 0, 512, 512); c.fillStyle = "#d4dae2"; c.beginPath(); c.arc(256, 256, 255, 0, TAU); c.fill();
    c.fillStyle = "#1f2937"; c.beginPath(); c.arc(256, 256, 140, 0, TAU); c.fill(); c.strokeStyle = "#111827";
    for (let i = 0; i < 360; i++) { const a = -i * D2R, big = i % 10 === 0, r2 = big ? 222 : i % 5 === 0 ? 232 : 241; c.lineWidth = big ? 2.2 : 1; c.beginPath(); c.moveTo(256 + Math.cos(a) * 252, 256 + Math.sin(a) * 252); c.lineTo(256 + Math.cos(a) * r2, 256 + Math.sin(a) * r2); c.stroke();
      if (big) txt(c, String(i), 256 + Math.cos(a) * 200, 256 + Math.sin(a) * 200, 15, "#111827", "center", 700); }
  });
  const disc = X.add(new T3.Mesh(new T3.CircleGeometry(1.15, 64), new T3.MeshStandardMaterial({ map: ring.tex, roughness: 0.6, transparent: true })), sx, 1.29, sz); disc.rotation.x = -Math.PI / 2;
  X.tag(disc, "Өнцгийн хуваарь (1′ нониустай)");
  X.add(X.cyl(0.6, 0.6, 0.08, "#4b5563", { m: 0.5, r: 0.4 }), sx, 1.3, sz);
  const grat = X.add(X.box(0.035, 0.46, 0.42, "#a5b4fc", { m: 0.6, r: 0.12 }), sx, 1.38, sz);
  X.tag(grat, "Дифракцийн тор (тунгалаг, зураас/мм)");
  const col = X.add(X.cyl(0.11, 0.11, 1.7, "#334155", { m: 0.4, r: 0.4 }), sx - 0.35, ay, sz); col.rotation.z = Math.PI / 2;
  X.add(X.box(0.08, 0.36, 0.3, "#111827"), sx - 2.1, ay - 0.18, sz);
  X.add(X.cyl(0.05, 0.05, ay - 0.1, "#64748b", { m: 0.6 }), sx - 1.5, 0, sz);
  X.tag(col, "Коллиматор: ан цав + линз — параллель туяа үүсгэнэ");
  const tel = new T3.Group(); X.add(tel, sx, 0, sz);
  const arm = X.box(2.0, 0.08, 0.16, "#475569", { m: 0.4 }); arm.position.set(1.05, 1.2, 0); tel.add(arm);
  const post = X.cyl(0.05, 0.05, 0.4, "#64748b", { m: 0.6 }); post.position.set(1.6, 1.22, 0); tel.add(post);
  const ttube = X.cyl(0.12, 0.12, 1.5, "#1e3a8a", { m: 0.35, r: 0.35 }); ttube.rotation.z = -Math.PI / 2; ttube.position.set(0.45, ay, 0); tel.add(ttube);
  const eye = X.cyl(0.065, 0.065, 0.35, "#111827", { r: 0.4 }); eye.rotation.z = -Math.PI / 2; eye.position.set(1.95, ay, 0); tel.add(eye);
  const vern = X.box(0.04, 0.02, 0.22, "#f59e0b"); vern.position.set(1.12, 1.31, 0); tel.add(vern);
  X.tag(tel, "Телескоп (окуляр) — дарж дараагийн шугам руу эргүүлэх", () => next());
  const b1 = K.beam("#e56ad6", { r: 0.025, op: 0.45 }); b1.set([tx, tyc, tz], [sx - 2.1, ay, sz]);
  const b2 = K.beam("#ffffff", { r: 0.022, op: 0.85 });
  X.label("Цэнэгийн хоолой", [tx, 2.75, tz]);
  const lblT = X.label("", eye, { cls: "big" });
  const ov = X.overlay({ title: "Окуляр — телескопын харагдац", w: 300, h: 150 });

  /* ---- төлөв ---- */
  let th = 0, mv = null, auto = null, data = [], dirty = true, curC = "", lastI = 0;
  const tk = every(10);
  const nearest = () => { let b = null, bd = 1e9; for (const l of LL) { const d = Math.abs(l.th - th); if (d < bd) { bd = d; b = l; } } return [b, bd]; };
  function setGas() {
    buildLines(); const c = GAS[gk()][1]; coreM.color.copy(X.col(c)); bulbG.color.copy(X.col(c)); halo.material.color.copy(X.col(c)); b1.color(c);
    hv.scr.set(["4.8 кВ · 6 мА", gName().replace(/ \(.*/, "")]); dirty = true;
  }
  function next() {
    if (!LL.length) return;
    const l = LL.find((q) => q.th > th + 0.05) || LL[0]; mv = { to: l.th + X.noise(0.012) }; X.step(2);
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, F = 1.3;
    c.fillStyle = "#020308"; c.fillRect(0, 0, W, H);
    const zero = Math.abs(th) < F; if (zero) { c.shadowBlur = 14; c.shadowColor = GAS[gk()][1]; c.fillStyle = GAS[gk()][1]; c.fillRect(W / 2 - th / F * W / 2 - 2.5, 10, 5, H - 34); }
    for (const l of LL) { const x = W / 2 + (l.th - th) / F * (W / 2); if (x < -6 || x > W + 6) continue; const col = wl2hex(l.wl); c.shadowBlur = 12; c.shadowColor = col; c.globalAlpha = Math.pow(l.I, 0.55); c.fillStyle = col; c.fillRect(x - 1.6, 10, 3.2, H - 34); }
    c.globalAlpha = 1; c.shadowBlur = 0;
    c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1; c.beginPath(); c.moveTo(W / 2 + 0.5, 4); c.lineTo(W / 2 + 0.5, H - 22); c.moveTo(W / 2 - 30, (H - 22) / 2); c.lineTo(W / 2 + 30, (H - 22) / 2); c.stroke();
    txt(c, "θ = " + fmtDeg(th), 8, H - 10, 12, "#fde68a", "left", 800); txt(c, X.p.N + " зур/мм · m = 1", W - 8, H - 10, 11, "#94a3b8", "right", 700);
  }
  function chartFor() {
    const ds = data.filter((d) => d.g === X.p.g);
    if (X.p.g === "H") { X.chartCfg({ x: "1/2² − 1/n²", y: "1/λ, мкм⁻¹", type: "scatter", fit: true, xr: [0, 0.25], yr: [0, 2.8], lines: [] }); X.plotClear(); X.plotSet(0, ds.filter((d) => BAL[d.ref]).map((d) => [0.25 - 1 / BAL[d.ref] ** 2, 1000 / d.wl])); }
    else { X.chartCfg({ x: "λ, нм", y: "Харьцангуй эрчим", type: "scatter", fit: false, xr: [380, 720], yr: [0, 1.1], lines: [] }); X.plotClear(); X.plotSet(0, ds.map((d) => [d.wl, d.I]).sort((a, b) => a[0] - b[0])); }
  }
  function analyze() {
    const ds = data.filter((d) => d.g === X.p.g), refs = new Set(ds.map((d) => d.ref)); if (refs.size < 3) return;
    X.step(3);
    if (X.p.g === "H") {
      const pts = ds.filter((d) => BAL[d.ref]).map((d) => [0.25 - 1 / BAL[d.ref] ** 2, 1000 / d.wl]); if (new Set(pts.map((p) => p[0])).size < 3) return;
      const f = X.linfit(pts), R = f.a * 1e6, err = (R - 1.09678e7) / 1.09678e7 * 100;
      X.step(4); X.result(`Бальмерын ${refs.size} шугам: 1/λ = R<sub>H</sub>(1/2² − 1/n²) налалтаас <b>R<sub>H</sub> = ${(R / 1e7).toFixed(4)}·10⁷ м⁻¹</b> (лавлах 1.0968·10⁷, алдаа ${err >= 0 ? "+" : ""}${err.toFixed(2)}%), R² = ${f.r2.toFixed(5)}. Устөрөгчийн иончлолын энерги hcR<sub>H</sub> = <b>${(1239.84e-9 * R).toFixed(2)} эВ</b>.`);
      return;
    }
    let best = null, bs = 1e9;
    for (const [k, g] of Object.entries(GAS)) { const refL = g[2].filter((l) => l[1] >= 0.06).map((l) => l[0]); const s = ds.reduce((a, d) => a + Math.min(...refL.map((r) => Math.abs(r - d.wl))), 0) / ds.length; if (s < bs) { bs = s; best = k; } }
    X.chartCfg({ lines: GAS[best][2].filter((l) => l[1] >= 0.15).map((l, i) => ({ x: l[0], n: i ? "" : best, c: "#94a3b8" })) });
    const lst = [...refs].sort((a, b) => b - a).slice(0, 6).map((r) => ds.find((d) => d.ref === r).wl.toFixed(1)).join(", ");
    if (X.p.g === "unk") X.step(5);
    X.result(`Хэмжсэн шугамууд (${lst} нм…) лавлах спектртэй харьцуулахад дундаж зөрүү ${bs.toFixed(2)} нм — ${X.p.g === "unk" ? "үл мэдэгдэх хий бол" : "хоолой дахь хий:"} <b>${GAS[best][0]}</b>.${best === gk() ? "" : " (Дахин хэмжинэ үү — шугамууд хангалтгүй)"}`);
  }
  function rec() {
    const [l, d] = nearest();
    if (!l || d > 0.25) { X.note("Загалмай шугамтай давхцах спектрийн шугам алга — телескопыг шугамд тааруулна уу", true); return; }
    const thm = th + X.noise(0.006), wl = dnm() * Math.sin(thm * D2R);
    data.push({ g: X.p.g, wl, I: l.I, ref: l.wl });
    X.row([gName(), +X.p.N, +thm.toFixed(3), +wl.toFixed(1), l.I >= 0.7 ? "хүчтэй" : l.I >= 0.3 ? "дунд" : "сул"]);
    chartFor(); analyze();
  }

  return {
    title: "Атомын шугаман спектр: торон спектроскоп",
    goal: "Цэнэгийн хоолойд өдөөгдсөн хийн шугаман спектрийн шугам бүрийн дифракцийн өнцгийг хэмжиж λ = d·sinθ долгионы уртыг тодорхойлох; устөрөгчийн Бальмерын цувралаас Ридбергийн тогтмолыг олох; үл мэдэгдэх хийг спектрээр нь таних.",
    kit: ["Цэнэгийн хоолойнууд: H₂, He, Na, Hg, Ne + үл мэдэгдэх", "Өндөр хүчдэлийн тэжээл 5 кВ", "Гониометр-спектроскоп (коллиматор, телескоп, 1′ нониус)", "Дифракцийн тор 300 ба 600 зураас/мм", "Харанхуйлах хөшиг"],
    theory: "<p>Дифракцийн торын тэгшитгэл: <b>d·sinθ = m·λ</b>, d = 1/N (N — 1 мм дэх зураасны тоо). 600 зур/мм торын d = 1.667 мкм.</p><p>Атом зөвхөн тодорхой энергийн түвшинтэй тул шилжилт бүрт hν = E<sub>n</sub> − E<sub>k</sub> тодорхой долгионы урттай шугам гарна — элемент бүр өөрийн «хурууны хээ» спектртэй.</p><p>Устөрөгчийн Бальмерын цуврал (n → 2): <b>1/λ = R<sub>H</sub>(1/2² − 1/n²)</b>: Hα 656.3, Hβ 486.1, Hγ 434.0, Hδ 410.2 нм; R<sub>H</sub> = 1.0968·10⁷ м⁻¹.</p><p>Гол шугамууд: Na — D₁/D₂ 589.6/589.0 нм; Hg — 404.7, 435.8, 546.1, 577.0/579.1 нм; He — 587.6, 667.8, 501.6, 447.1 нм; Ne — 585.2–703.2 нм олон улаан шугам.</p>",
    safety: "Тэжээл 5 кВ хүчдэлтэй — хоолой солихдоо тэжээлийг унтрааж, 30 с хүлээнэ. Хоолой ажиллахдаа халдаг. Мөнгөн усны хоолой хэт ягаан гэрэл цацруулдаг тул нүдээ шууд бүү харуул; хагарвал мөнгөн ус асгарна.",
    steps: ["Цэнэгийн хоолойг тэжээлд залгаж асаана (бэлэн)", "Коллиматорын ан цавыг хоолойн гэрэлд тааруулж, 0-р эрэмбийн дүрсийг олно (бэлэн)", "Телескопыг эргүүлж 1-р эрэмбийн шугамыг загалмай шугамтай давхцуулна", "Нониусаар θ-г уншиж «Бүртгэх» — λ = d·sinθ (≥3 шугам)", "Устөрөгчийн Бальмерын шугамуудаас Ридбергийн тогтмолыг олно", "Үл мэдэгдэх хийн шугамуудыг лавлахтай харьцуулж таних"],
    params: [
      { k: "g", n: "Цэнэгийн хоолой", opts: Object.entries(GAS).map(([k, v]) => [k, v[0]]).concat([["unk", "Үл мэдэгдэх хий X"]]), v: "H" },
      { k: "N", n: "Дифракцийн тор", opts: [["300", "300 зураас/мм"], ["600", "600 зураас/мм"]], v: "600" },
      { k: "th", n: "Телескопын өнцөг θ", u: "°", min: 0, max: 40, step: 0.01, v: 0 },
    ],
    actions: [{ k: "next", n: "Дараагийн шугам", pri: true, icon: "play" }, { k: "auto", n: "Бүх шугамыг хэмжих", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "1/2² − 1/n²", y: "1/λ, мкм⁻¹", type: "scatter", fit: true, xr: [0, 0.25], yr: [0, 2.8] },
    cols: ["Хий", "Тор, зур/мм", "θ, °", "λ, нм", "Эрчим"],
    view: { pos: [-0.4, 5.8, 10.4], target: [-1.0, 1.3, -0.2] },
    reset() { th = 0; mv = null; auto = null; data = []; X.result(null); X.step(0); X.step(1); setGas(); chartFor(); },
    onParam(k, v) { if (k === "th") { th = v; mv = null; dirty = true; } if (k === "g" || k === "N") { setGas(); chartFor(); X.result(null); analyze(); } },
    onAction(k) {
      if (k === "next") { auto = null; next(); }
      else if (k === "auto") { auto = { i: 0, w: 0 }; mv = null; X.act("auto", { disabled: true }); }
      else if (k === "rec") rec();
    },
    tick(dt, t) {
      if (auto && !mv) {
        if (auto.i >= LL.length) { auto = null; X.act("auto", { disabled: false }); }
        else if (auto.w === 0) { mv = { to: LL[auto.i].th + X.noise(0.01) }; auto.w = 1; }
        else if ((auto.w += dt) > 0.35) { rec(); auto.i++; auto.w = 0; }
      }
      if (mv) { const d = mv.to - th, st = Math.sign(d) * Math.min(Math.abs(d), 14 * dt); th += st; dirty = true; if (Math.abs(mv.to - th) < 1e-4) { th = mv.to; mv = null; X.setParam("th", +th.toFixed(2)); } }
      tel.rotation.y = th * D2R;
      const [l, d] = nearest(), zero = Math.abs(th) < 0.3, a = th * D2R, e = [sx + 2.3 * Math.cos(a), ay, sz - 2.3 * Math.sin(a)];
      const want = zero ? GAS[gk()][1] : l ? wl2hex(l.wl) : "#ffffff", I = zero ? 0.9 : l ? l.I * Math.exp(-((d / 0.12) ** 2)) : 0;
      if (want !== curC) { curC = want; b2.color(want); }
      b2.set([sx, ay, sz], e, I); lastI = I;
      if (!zero && l && d < 0.04) X.step(2);
      halo.set(0.75 + 0.06 * Math.sin(t * 47) + 0.04 * Math.sin(t * 71));
      if (tk(dt) && dirty) { dirty = false; drawOv(); lblT.set(`θ = ${fmtDeg(th)}`); }
    },
    read: () => [["Телескопын өнцөг θ", fmtDeg(th), ""], ["Торын тогтмол d", (dnm() / 1000).toFixed(4), "мкм"], ["λ = d·sinθ", th > 0.2 ? (dnm() * Math.sin(th * D2R)).toFixed(1) : "—", th > 0.2 ? "нм" : ""], ["Бүртгэсэн шугам", String(data.filter((d) => d.g === X.p.g).length), ""]],
    busy: () => !!(mv || auto),
    snap: () => ({ th, data: data.slice(-40).map((d) => ({ g: d.g, wl: +d.wl.toFixed(2), I: d.I, ref: d.ref })) }),
    load(s) { if (!s) return; th = s.th ?? th; data = s.data || []; dirty = true; chartFor(); analyze(); },
  };
};

/* ---------- star — одны спектр, ангилал, Виний хууль, Доплер ---------- */
OPTIC.star = (X, sub, K) => {
  const T3 = X.T, CC = 2.998e5, HA = 656.28;
  const ballT = (bv) => 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));
  const bvOf = (T) => { let lo = -0.4, hi = 2.3; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (ballT(m) > T) lo = m; else hi = m; } return Math.max(-0.33, (lo + hi) / 2); };
  // [нэр, лавлах ангилал, T К, m_V, B−V, v_r км/с, az, alt, галактик?]
  const OBJ = {
    mint: ["Минтака (δ Ori)", "O9.5 II", 29500, 2.23, -0.22, 16.0, 2.55, 0.62],
    rig: ["Ригел (β Ori)", "B8 Ia", 12100, 0.13, -0.03, 17.8, 2.65, 0.5],
    sir: ["Сириус (α CMa)", "A1 V", 9940, -1.46, 0.0, -5.5, 2.8, 0.42],
    pro: ["Процион (α CMi)", "F5 IV-V", 6530, 0.34, 0.42, -3.2, 2.92, 0.58],
    acen: ["α Кентавр A (Нартай төстэй)", "G2 V", 5790, -0.01, 0.71, -21.4, 3.02, 0.38],
    arc: ["Арктур (α Boo)", "K1.5 III", 4290, -0.05, 1.23, -5.2, 2.45, 0.85],
    bet: ["Бетелгейз (α Ori)", "M1–2 Ia", 3600, 0.42, 1.85, 21.9, 2.6, 0.72],
    gal: ["Алс галактик NGC 4889", "E4 (хуучин K одод)", 4900, 11.4, 1.0, 6500, 2.75, 0.95, 1],
  };
  const uT = [33000, 16000, 8800, 6700, 5600, 4500, 3300][Math.floor(Math.random() * 7)] * X.rand(0.95, 1.05);
  OBJ.unk = ["Үл мэдэгдэх од", "?", uT, +X.rand(1, 5).toFixed(2), bvOf(uT), +X.rand(-60, 60).toFixed(1), 2.7, 0.66];
  const cls = (T) => { const R = [["O", 50000, 30000], ["B", 30000, 10000], ["A", 10000, 7500], ["F", 7500, 6000], ["G", 6000, 5200], ["K", 5200, 3700], ["M", 3700, 2400]]; for (const [c, a, b] of R) if (T >= b || c === "M") { const s = clamp(Math.floor(10 * (Math.log10(a) - Math.log10(T)) / (Math.log10(a) - Math.log10(b))), 0, 9); return c + s; } return "?"; };
  const bv2hex = (bv) => { const S = [[-0.3, "#9db4ff"], [0, "#cad7ff"], [0.4, "#f8f7ff"], [0.65, "#fff4e8"], [1.0, "#ffd9a8"], [1.5, "#ffbe7a"], [2.0, "#ff9e55"]]; for (let i = 1; i < S.length; i++) if (bv <= S[i][0]) return mix(S[i - 1][1], S[i][1], (bv - S[i - 1][0]) / (S[i][0] - S[i - 1][0])); return S[S.length - 1][1]; };
  // шингээлтийн шугамууд: [λ нм, төрөл]
  const LN = [[656.28, "H"], [486.13, "H"], [434.05, "H"], [410.17, "H"], [397.01, "H"], [447.15, "He"], [402.62, "He"], [587.56, "He"], [492.19, "He"], [468.57, "HeII"], [541.15, "HeII"], [454.2, "HeII"],
    [393.37, "Ca"], [396.85, "Ca"], [422.67, "CaI"], [589.0, "Na"], [589.59, "Na"], [516.73, "Mg"], [517.27, "Mg"], [518.36, "Mg"], [430.8, "G"], [527.04, "Fe"], [438.35, "Fe"], [495.76, "Fe"], [819.5, "Na"]];
  const TIO = [476.1, 495.4, 516.7, 544.8, 589.7, 615.8, 670.5, 705.4, 759.0, 843.2];
  function depth(k, T) {
    const lt = Math.log10(T), gs = (c, w) => Math.exp(-(((lt - c) / w) ** 2));
    return k === "H" ? 0.72 * gs(3.98, 0.2) : k === "He" ? 0.38 * gs(4.3, 0.13) : k === "HeII" ? 0.32 * sigm((T - 30000) / 2500) : k === "Ca" ? 0.85 * gs(3.68, 0.13) + 0.2 * gs(3.9, 0.1)
      : k === "CaI" ? 0.5 * sigm((4400 - T) / 400) : k === "Na" ? 0.55 * gs(3.6, 0.12) : k === "Mg" ? 0.4 * gs(3.67, 0.12) : 0.42 * gs(3.7, 0.12);
  }
  const planck = (l, T) => { const x = l * 1e-9; return 1 / (x ** 5 * (Math.exp(1.4388e-2 / (x * T)) - 1)); };
  // Одны «жинхэнэ» спектр (z — улаан шилжилт, si — багажийн σ нм)
  function flux(l, o, si) {
    const T = o[2], z = o[5] / CC, lr = l / (1 + z); let f = planck(lr, T);
    for (const [l0, k] of LN) { const d = depth(k, T); if (d < 0.01) continue; const w0 = k === "H" ? 0.35 + 1.6 * Math.exp(-(((Math.log10(T) - 3.98) / 0.15) ** 2)) : 0.22, w = Math.sqrt(w0 * w0 + si * si * (1 + z) ** -2); const dx = lr - l0; if (Math.abs(dx) < 5 * w) f *= 1 - d * Math.exp(-0.5 * (dx / w) ** 2); }
    const dt = 0.62 * sigm((3900 - T) / 180); if (dt > 0.01) for (const h of TIO) { const dx = lr - h; if (dx >= 0 && dx < 40) f *= 1 - dt * Math.exp(-dx / 14); }
    return f;
  }
  /* ---- 3D: дуран, тулгуур, спектрограф, дэлгэц ---- */
  const tx = -2.6, tz = 0.2, hubY = 1.95;
  const up = new T3.Vector3(0, 1, 0);
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5, v = new T3.Vector3(-1.25 * Math.cos(a), hubY, -1.25 * Math.sin(a)), len = v.length(); const leg = X.cyl(0.045, 0.06, len, "#475569", { m: 0.6, r: 0.35 }); leg.quaternion.setFromUnitVectors(up, v.normalize()); X.add(leg, tx + 1.25 * Math.cos(a), 0, tz + 1.25 * Math.sin(a)); }
  X.add(X.cyl(0.3, 0.3, 0.22, "#1f2937", { m: 0.4 }), tx, hubY - 0.1, tz);
  X.add(X.box(0.5, 0.5, 0.5, "#334155", { m: 0.5, r: 0.35 }), tx, hubY + 0.12, tz);
  const az = new T3.Group(); X.add(az, tx, hubY + 0.75, tz);
  const alt = new T3.Group(); az.add(alt);
  const tube = X.cyl(0.42, 0.42, 3.6, "#f1f5f9", { r: 0.35, m: 0.1 }); tube.rotation.z = -Math.PI / 2; tube.position.x = -1.5; alt.add(tube);
  const dew = X.cyl(0.45, 0.45, 0.5, "#1f2937", { r: 0.5 }); dew.rotation.z = -Math.PI / 2; dew.position.x = 1.9; alt.add(dew);
  const ap = new T3.Mesh(new T3.CircleGeometry(0.4, 28), X.mat("#05070d", { r: 0.9 })); ap.rotation.y = Math.PI / 2; ap.position.x = 2.3; alt.add(ap);
  const spg = X.rbox(0.8, 0.62, 0.72, 0.06, "#334155", { m: 0.3, r: 0.45 }); spg.position.set(-1.95, -0.31, 0); alt.add(spg);
  const ccd = X.box(0.3, 0.5, 0.5, "#94a3b8", { m: 0.7, r: 0.3 }); ccd.position.set(-2.45, -0.25, 0); alt.add(ccd);
  const fnd = X.cyl(0.07, 0.07, 1.0, "#111827", { r: 0.4 }); fnd.rotation.z = -Math.PI / 2; fnd.position.set(0.3, 0.55, 0); alt.add(fnd);
  const sh = X.cyl(0.035, 0.035, 1.3, "#9ca3af", { m: 0.8 }); sh.rotation.x = Math.PI / 2; sh.position.set(0, -0.45, -0.1); az.add(sh);
  const cw = X.cyl(0.22, 0.22, 0.3, "#475569", { m: 0.6 }); cw.rotation.x = Math.PI / 2; cw.position.set(0, -0.45, 0.85); az.add(cw);
  X.tag(tube, "Толин дуран (D = 0.3 м, F = 3 м) — дарж ажиглалт эхлүүлэх", () => observe());
  X.tag(spg, "Спектрограф (ан цав, дифракцийн тор) + хөргөлттэй CCD камер");
  X.tag(cw, "Экваторын тулгуур, тэнцвэржүүлэх ачаа (одыг дагаж эргэнэ)");
  const mon = monAt(X, 3.3, -0.7, -0.35, 4.6, 2.8); X.tag(mon.g, "Компьютер: CCD спектр, Планкийн муруй, шугамын таних");
  K.cable([tx + 0.2, hubY - 0.2, tz], [3.0, 0.3, -0.6], "#111827", { sag: 0.4 });
  X.label("Дуран + спектрограф", [tx, 4.3, tz]);
  const lbl = X.label("", [0.5, 3.4, -0.5], { cls: "big" });
  const fov = X.overlay({ title: "Хайгч дурангийн харагдац", w: 200, h: 200, round: true });

  /* ---- төлөв ---- */
  let st = null, cur = null, meas = {}, azv = 2.7, altv = 0.6, seen = new Set(), dirty = true;
  const tk = every(10);
  const O = () => OBJ[X.p.obj];
  const range = () => (X.p.res === "high" ? [640, 690] : [350, 1000]);
  const snr = () => clamp(400 * Math.sqrt(X.p.exp / 10) * 10 ** (-0.2 * (O()[3] - 2)), 4, 900);
  function observe() {
    if (st) return; const o = O(); st = { k: "slew", t: 0, az: o[6], alt: o[7] }; X.step(0); X.act("obs", { disabled: true }); dirty = true;
  }
  function expose() {
    const o = O(), [a, b] = range(), n = 560, si = X.p.res === "high" ? 0.014 : 0.25, S = snr();
    const wl = [], fx = []; let mx = 0;
    for (let i = 0; i < n; i++) { const l = a + (b - a) * i / (n - 1), f = flux(l, o, si); wl.push(l); fx.push(f); }
    let cmx = 0; for (let i = 0; i < n; i++) cmx = Math.max(cmx, planck(wl[i] / (1 + o[5] / CC), o[2]));
    for (let i = 0; i < n; i++) { fx[i] = fx[i] / cmx * (1 + X.noise(1 / S)); mx = Math.max(mx, fx[i]); }
    // континуумын хоёр өнгөний харьцаа → T (Планк тааруулалт)
    const r = (planck(450, o[2]) / planck(800, o[2])) * (1 + X.noise(0.6 / S)); let lo = 1500, hi = 80000;
    for (let i = 0; i < 60; i++) { const m = Math.sqrt(lo * hi); if (planck(450, m) / planck(800, m) < r) lo = m; else hi = m; }
    const Tf = Math.sqrt(lo * hi), lmax = 2.898e6 / Tf;
    // λ_max ажиглалтаар (бага нарийвчлал): гөлгөршүүлсэн спектрийн оргил
    let lobs = null; if (X.p.res !== "high") { let bi = 0, bv = -1; for (let i = 8; i < n - 8; i++) { let s = 0; for (let k = -8; k <= 8; k++) s += fx[i + k]; if (s > bv) { bv = s; bi = i; } } lobs = wl[bi] < 362 ? null : wl[bi]; }
    const sH = (X.p.res === "high" ? 0.004 : 0.06) * Math.sqrt(clamp(300 / S, 0.3, 30));
    const ha = HA * (1 + o[5] / CC) + X.noise(sH), v = (ha - HA) / HA * CC;
    const fit = wl.map((l) => planck(l, Tf)), fm = Math.max(...fit);
    cur = { key: X.p.obj, res: X.p.res, wl, fx, mx, Tf, lmax, lobs, ha, v, mV: o[3] + X.noise(0.6 / Math.sqrt(S)), bv: o[4] + X.noise(0.8 / Math.sqrt(S)), S, fit: fit.map((f) => f / fm) };
    // өндөр нарийвчлалд континуумыг 1 болгож хэвийнжүүлнэ
    if (X.p.res === "high") { const c0 = planck(665 / (1 + o[5] / CC), o[2]) / cmx; cur.fx = cur.fx.map((f) => f / c0); cur.fit = cur.fit.map(() => 1); }
    meas[X.p.obj] = cur;
    X.plotSet(0, wl.map((l, i) => [+l.toFixed(2), +cur.fx[i].toFixed(4)]));
    X.plotSet(1, wl.map((l, i) => [+l.toFixed(2), +cur.fit[i].toFixed(4)]));
    X.chartCfg({ xr: range(), lines: [...(X.p.res !== "high" && lmax > 350 ? [{ x: lmax, n: "λmax", c: "#e11d48" }] : []), { x: HA, n: "Hα₀", c: "#64748b" }] });
    X.step(1); dirty = true;
  }
  function rec() {
    const m = meas[X.p.obj]; if (!m || m.res !== X.p.res) { X.note("Эхлээд «Ажиглах» дарж энэ обьектын спектрийг авна уу", true); return; }
    const o = O(), c = cls(m.Tf), gal = o[8];
    X.row([o[0], m.lobs ? +m.lobs.toFixed(0) : m.lmax < 350 ? `<350 (${m.lmax.toFixed(0)})` : +m.lmax.toFixed(0), Math.round(m.Tf / 10) * 10, c, +m.bv.toFixed(2), +m.ha.toFixed(3), +m.v.toFixed(gal ? 0 : 1)]);
    X.step(2); X.step(3); if (m.res === "high" || gal) X.step(4); seen.add(X.p.obj); if (seen.size >= 4) X.step(5);
    const wien = m.lobs ? `спектрийн оргил λ<sub>max</sub> ≈ ${m.lobs.toFixed(0)} нм → Виний хуулиар T = 2.898·10⁻³/λ<sub>max</sub> ≈ ${(2.898e6 / m.lobs).toFixed(0)} К; Планкийн муруйгаар тааруулахад` : `λ<sub>max</sub> = ${m.lmax.toFixed(0)} нм (хэт ягаан мужид, CCD-ийн хүрээнээс гадна) тул Планкийн муруйгаар тааруулж`;
    const dop = gal ? `Шугамууд улаан тийш шилжсэн: Hα ${m.ha.toFixed(2)} нм → z = Δλ/λ = ${((m.ha - HA) / HA).toFixed(4)} → v = cz ≈ <b>${m.v.toFixed(0)} км/с</b>; Хабблын хуулиар d = v/H₀ ≈ <b>${(m.v / 70).toFixed(0)} Мпк</b> (H₀ = 70 км/с/Мпк).`
      : `Hα ${m.ha.toFixed(3)} нм → Δλ = ${(m.ha - HA >= 0 ? "+" : "") + (m.ha - HA).toFixed(3)} нм → v<sub>r</sub> = cΔλ/λ = <b>${m.v >= 0 ? "+" : ""}${m.v.toFixed(1)} км/с</b> (${m.v >= 0 ? "холдож" : "ойртож"} байна)${m.res === "high" ? "" : " — нарийвчлал бага, «Hα орчим» горимд нарийвчилна"}.`;
    X.result(`<b>${o[0]}</b>: ${wien} <b>T ≈ ${(Math.round(m.Tf / 10) * 10).toLocaleString("en-US").replace(/,/g, " ")} К</b> → спектрийн анги <b>${c}</b>${o[1] !== "?" ? ` (лавлах ${o[1]}, ${o[2]} К)` : ""}. B−V = ${m.bv.toFixed(2)} → T<sub>өнгө</sub> ≈ ${ballT(m.bv).toFixed(0)} К. ${dop}`);
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, o = O(), [a, b] = range(), m = meas[X.p.obj], show = m && m.res === X.p.res ? m : null;
    monHead(c, W, `CCD спектр — ${o[0]}`, st ? (st.k === "slew" ? "Дуран эргэж байна…" : `Экспоз ${Math.min(X.p.exp, st.t / st.T * X.p.exp).toFixed(0)}/${X.p.exp} с`) : show ? `SNR ≈ ${show.S.toFixed(0)}` : "Бэлэн");
    const x0 = 70, x1 = W - 24, sy = 62, sh2 = 54;
    if (show || (st && st.k === "exp")) {
      const src = show || meas[X.p.obj], fx = show ? show.fx : null;
      for (let px = x0; px < x1; px++) { const u = (px - x0) / (x1 - x0), l = a + (b - a) * u, i = Math.round(u * 559); let f = fx ? fx[i] / (show.mx || 1) : 0.25 + 0.2 * Math.random() * (st ? st.t / st.T : 0); c.globalAlpha = clamp(f, 0, 1); c.fillStyle = l >= 380 && l <= 760 ? wl2hex(l) : "#4b5563"; c.fillRect(px, sy, 1, sh2); }
      c.globalAlpha = 1;
      if (show) {
        const ym = X.p.res === "high" ? 1.2 : Math.max(1.05, show.mx * 1.08), pts = show.wl.map((l, i) => [l, show.fx[i]]), fp = show.wl.map((l, i) => [l, show.fit[i]]);
        const P = plotOn(c, x0, 130, x1 - x0, H - 175, { xr: [a, b], yr: [0, ym], grid: [10, 5], bg: "#060b16", gridC: "rgba(148,163,184,.18)", traces: [{ pts: fp, c: "#fb7185", w: 2, dash: [10, 7], glow: 0 }, { pts, c: "#7dd3fc", w: 2, glow: 4 }], ticks: [2, 1], tc: "rgba(226,232,240,.8)" });
        txt(c, "λ, нм", x1, H - 18, 18, "#cbd5e1", "right", 700); txt(c, "Урсгал", 8, 140, 17, "#cbd5e1", "left", 700);
        const hx = P.X(show.ha); if (hx > x0 && hx < x1) { c.strokeStyle = "#fbbf24"; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(hx, 130); c.lineTo(hx, H - 45); c.stroke(); c.setLineDash([]); txt(c, "Hα", hx + 5, 146, 17, "#fbbf24", "left", 800); }
        if (X.p.res !== "high" && show.lmax > a) { const lx = P.X(show.lmax); c.strokeStyle = "#fb7185"; c.beginPath(); c.moveTo(lx, 130); c.lineTo(lx, H - 45); c.stroke(); txt(c, "λmax", lx + 5, 166, 17, "#fb7185", "left", 800); }
      }
    } else txt(c, "«Ажиглах» дарж CCD-ээр спектр авна", W / 2, H / 2, 26, "#64748b", "center", 700);
    if (st && st.k === "exp") { c.fillStyle = "#1e293b"; c.fillRect(70, H - 30, W - 94, 12); c.fillStyle = "#38bdf8"; c.fillRect(70, H - 30, (W - 94) * st.t / st.T, 12); }
    mon.refresh();
  }
  function drawFov() {
    const c = fov.ctx, W = fov.W, H = fov.H, o = O(); c.fillStyle = "#03040a"; c.fillRect(0, 0, W, H);
    const off = st && st.k === "slew" ? (1 - Math.min(1, st.t / 0.7)) * 70 : 0;
    let s = (o[2] * 7 + 13) % 997; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < 26; i++) { const x = rnd() * W + off, y = rnd() * H - off * 0.6, r = rnd() * 1.4 + 0.3; c.fillStyle = `rgba(255,255,255,${0.35 + rnd() * 0.5})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
    const cx = W / 2 + off, cy = H / 2 - off * 0.6, br = clamp(3.5 - 0.6 * o[3], 1.2, 5.5), col = bv2hex(o[4]);
    if (o[8]) { const g = c.createRadialGradient(cx, cy, 0, cx, cy, 26); g.addColorStop(0, "rgba(255,226,190,.9)"); g.addColorStop(1, "rgba(255,226,190,0)"); c.fillStyle = g; c.save(); c.translate(cx, cy); c.scale(1.6, 1); c.beginPath(); c.arc(0, 0, 26, 0, TAU); c.restore(); c.fill(); }
    else { const g = c.createRadialGradient(cx, cy, 0, cx, cy, br * 6); g.addColorStop(0, "#ffffff"); g.addColorStop(0.18, col); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.beginPath(); c.arc(cx, cy, br * 6, 0, TAU); c.fill();
      c.strokeStyle = col; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(cx - br * 9, cy); c.lineTo(cx + br * 9, cy); c.moveTo(cx, cy - br * 9); c.lineTo(cx, cy + br * 9); c.stroke(); c.globalAlpha = 1; }
    c.strokeStyle = "rgba(248,113,113,.8)"; c.lineWidth = 1; c.beginPath(); c.arc(W / 2, H / 2, 16, 0, TAU); c.moveTo(W / 2, 0); c.lineTo(W / 2, H / 2 - 16); c.moveTo(W / 2, H / 2 + 16); c.lineTo(W / 2, H); c.moveTo(0, H / 2); c.lineTo(W / 2 - 16, H / 2); c.moveTo(W / 2 + 16, H / 2); c.lineTo(W, H / 2); c.stroke();
    txt(c, `m = ${o[3].toFixed(1)}`, W / 2, H - 22, 12, "#cbd5e1", "center", 700);
  }

  return {
    title: "Одны спектр: ангилал, температур, радиал хурд",
    goal: "Дуран + спектрографаар од (ба алс галактик)-ын спектр авч, тасралтгүй спектрээс Виний хууль/Планкийн муруйгаар гадаргын температурыг, шингээлтийн шугамуудаар спектрийн ангиллыг (O B A F G K M), Hα шугамын Доплерийн шилжилтээр радиал хурдыг тодорхойлох; фотометрээр од харагдах зэрэг ба B−V өнгөний индексийг хэмжих.",
    kit: ["Толин дуран D = 0.3 м, экваторын тулгуур, хөтлөгч", "Ан цавтай спектрограф (бага ба өндөр нарийвчлал)", "Хөргөлттэй CCD камер", "Долгионы уртын эталон (Ne–Ar чийдэн)", "B ба V шүүлтүүртэй фотометр", "Компьютер, спектр боловсруулах программ"],
    theory: "<p><b>Виний шилжилтийн хууль:</b> λ<sub>max</sub>·T = b = 2.898·10⁻³ м·К. Халуун од хөх, хүйтэн од улаан. Халуун одны (T &gt; 8300 К) оргил хэт ягаан мужид орох тул T-г Планкийн муруйг тааруулж олно: B(λ,T) = 2hc²/λ⁵ · 1/(e<sup>hc/λkT</sup> − 1).</p><p><b>Спектрийн ангилал:</b> O (&gt;30 000 К, He II) → B (He I) → A (~10 000 К, H Бальмер хамгийн хүчтэй) → F → G (~5800 К, Ca II H&amp;K, Нар) → K (металл шугам, Na D) → M (&lt;3700 К, TiO молекулын зурвас).</p><p><b>Доплерийн эффект:</b> z = Δλ/λ₀ = v<sub>r</sub>/c (v ≪ c); Δλ &gt; 0 — холдож (улаан шилжилт). Галактикийн хувьд Хабблын хууль v = H₀·d.</p><p><b>Од гэрлийн хэмжилт:</b> m₁ − m₂ = −2.5·lg(F₁/F₂); B−V өнгөний индекс ↑ → T ↓ (T ≈ 4600 К·[1/(0.92(B−V)+1.7) + 1/(0.92(B−V)+0.62)]).</p>",
    safety: "Нарыг дурангаар хэзээ ч шууд бүү хар — тусгай нарны шүүлтүүргүй бол нүд хором зуурт гэмтэнэ. Шөнийн ажиглалтад дулаан хувцаслаж, CCD-ийн хөргөлтийг зааврын дагуу асааж унтраана. Тулгуурын ачааг тэнцвэржүүлж, дуран унахаас сэргийлнэ.",
    steps: ["Дурангаа обьект руу чиглүүлнэ («Ажиглах» — тулгуур автоматаар эргэнэ)", "Экспозицийн хугацааг тохируулж CCD-ээр спектр авна", "Тасралтгүй спектрийн оргилоос (λ_max) Виний хуулиар эсвэл Планкийн муруйгаар T-г олно", "Шингээлтийн шугамуудаар (H, He, Ca II, Na, TiO) спектрийн ангиллыг тогтооно", "Hα шугамын шилжилтээс радиал хурд v = cΔλ/λ-г тооцоолно («Hα орчим» горим)", "Дор хаяж 4 обьект харьцуулж O → M дарааллыг баталгаажуулна"],
    params: [
      { k: "obj", n: "Обьект", opts: Object.entries(OBJ).map(([k, v]) => [k, v[0]]), v: "sir" },
      { k: "exp", n: "Экспозицийн хугацаа", u: "с", min: 1, max: 60, step: 1, v: 10 },
      { k: "res", n: "Спектрограф", opts: [["low", "Бага нарийвчлал R≈1500 (350–1000 нм)"], ["high", "Өндөр нарийвчлал R≈20 000 (Hα орчим)"]], v: "low" },
    ],
    actions: [{ k: "obs", n: "Ажиглах (экспоз)", pri: true, icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "λ, нм", y: "Харьцангуй урсгал", type: "line", xr: [350, 1000], series: [{ n: "Ажигласан спектр", c: "#2563eb" }, { n: "Планкийн муруй", c: "#e11d48" }] },
    cols: ["Обьект", "λmax, нм", "T, К", "Анги", "B−V", "Hα, нм", "v_r, км/с"],
    view: { pos: [0.6, 6.4, 11.6], target: [0.0, 2.2, -0.4] },
    reset() { st = null; cur = null; meas = {}; seen = new Set(); X.plotClear(); X.result(null); X.act("obs", { disabled: false }); dirty = true; drawMon(); drawFov(); },
    onParam(k) { if (k === "obj" || k === "res") { X.plotClear(); X.result(null); X.chartCfg({ xr: range(), lines: [] }); dirty = true; } },
    onAction(k) { if (k === "obs") observe(); else if (k === "rec") rec(); },
    tick(dt, t) {
      if (st) {
        st.t += dt;
        if (st.k === "slew") { const k = 1 - Math.exp(-dt * 6); azv += (st.az - azv) * k; altv += (st.alt - altv) * k; if (st.t > 0.6 && Math.abs(st.az - azv) < 0.03) { st = { k: "exp", t: 0, T: 0.4 + X.p.exp / 40 }; } }
        else if (st.t >= st.T) { st = null; expose(); X.act("obs", { disabled: false }); }
        dirty = true;
      } else azv += dt * 0.0006;
      az.rotation.y = azv; alt.rotation.z = altv;
      if (tk(dt) && dirty) { dirty = !!st; drawMon(); drawFov(); const m = meas[X.p.obj]; lbl.set(m ? `T ≈ ${(Math.round(m.Tf / 10) * 10)} К · ${cls(m.Tf)} · v = ${m.v.toFixed(m.v > 1000 ? 0 : 1)} км/с` : O()[0]); }
    },
    read: () => { const m = meas[X.p.obj]; return [["Обьект", O()[0], ""], ["T (Планк)", m ? (Math.round(m.Tf / 10) * 10).toFixed(0) : "—", m ? "К" : ""], ["Спектрийн анги", m ? cls(m.Tf) : "—", ""], ["m_V · B−V", m ? `${m.mV.toFixed(2)} · ${m.bv.toFixed(2)}` : "—", ""], ["Радиал хурд v_r", m ? m.v.toFixed(m.v > 1000 ? 0 : 1) : "—", m ? "км/с" : ""]]; },
    busy: () => !!st,
    snap: () => ({ az: azv, alt: altv }),
    load(s) { if (!s) return; azv = s.az ?? azv; altv = s.alt ?? altv; dirty = true; },
  };
};

/* ---------- xrd — рентген дифрактометр (нунтгийн арга) ---------- */
OPTIC.xrd = (X, sub, K) => {
  const T3 = X.T, LAM = 1.5406, D2R = Math.PI / 180, BI = 0.07, TT0 = 10, TT1 = 80, STEP = 0.02, NP = Math.round((TT1 - TT0) / STEP) + 1;
  const cubic = (a, L) => L.map(([h, k, l, I]) => [a / Math.sqrt(h * h + k * k + l * l), I, `(${h}${k}${l})`]);
  const PH = {
    nacl: ["Галит NaCl", cubic(5.640, [[1, 1, 1, 13], [2, 0, 0, 100], [2, 2, 0, 55], [3, 1, 1, 2], [2, 2, 2, 15], [4, 0, 0, 6], [3, 3, 1, 1], [4, 2, 0, 11]])],
    qtz: ["Кварц α-SiO₂", [[4.255, 22, "(100)"], [3.343, 100, "(101)"], [2.457, 8, "(110)"], [2.282, 8, "(102)"], [2.237, 4, "(111)"], [2.127, 6, "(200)"], [1.980, 4, "(201)"], [1.818, 14, "(112)"], [1.541, 9, "(211)"], [1.382, 7, "(203)"], [1.375, 5, "(212)"]]],
    si: ["Цахиур Si", cubic(5.431, [[1, 1, 1, 100], [2, 2, 0, 55], [3, 1, 1, 30], [4, 0, 0, 6], [3, 3, 1, 11]])],
    cal: ["Кальцит CaCO₃", [[3.855, 8, "(012)"], [3.035, 100, "(104)"], [2.844, 3, "(006)"], [2.495, 14, "(110)"], [2.285, 18, "(113)"], [2.095, 18, "(202)"], [1.913, 17, "(018)"], [1.875, 17, "(116)"], [1.626, 4, "(211)"], [1.604, 8, "(122)"], [1.525, 5, "(214)"], [1.44, 5, "(300)"]]],
  };
  const tt = (d) => 2 * Math.asin(LAM / (2 * d)) / D2R;
  const SAMP = { nacl: ["Хоолны давс (галит)", [["nacl", 1]]], qtz: ["Кварцын нунтаг", [["qtz", 1]]], si: ["Цахиурын нунтаг", [["si", 1]]], cal: ["Шохойн чулуу (кальцит)", [["cal", 1]]], mix: ["Элсэн чулуу (кварц + кальцит)", [["qtz", 0.62], ["cal", 0.38]]] };
  SAMP.unk = ["Үл мэдэгдэх эрдэс", SAMP[["nacl", "qtz", "si", "cal", "mix"][Math.floor(Math.random() * 5)]][1]];
  const sampCol = { nacl: "#f8fafc", qtz: "#e7e5e4", si: "#475569", cal: "#fef3c7", mix: "#e9dcc0", unk: "#d6d3d1" };
  /* ---- 3D: шүүгээ, гониометр, хоолой, детектор ---- */
  const gx = -1.5, gz = -0.4, cy = 2.62;
  X.add(X.rbox(5.4, 1.0, 2.9, 0.1, "#e5e7eb", { r: 0.55 }), gx, 0, gz);
  X.add(X.box(5.0, 0.04, 0.05, "#64748b"), gx, 0.5, gz + 1.46);
  const fscr = X.screen(1.7, 0.42, { px: 320, bg: "#04121e", fg: "#7dd3fc" }); X.add(fscr.mesh, gx + 1.4, 0.55, gz + 1.462);
  const gdisc = X.add(X.cyl(1.6, 1.6, 0.14, "#cbd5e1", { m: 0.4, r: 0.35, seg: 48 }), gx, cy, gz - 0.85); gdisc.rotation.x = Math.PI / 2;
  const dial = K.tex(512, 512, (c) => {
    c.clearRect(0, 0, 512, 512); c.fillStyle = "#e2e8f0"; c.beginPath(); c.arc(256, 256, 254, 0, TAU); c.fill(); c.strokeStyle = "#1f2937";
    for (let i = 0; i <= 90; i++) { const big = i % 10 === 0, r2 = big ? 222 : i % 5 ? 240 : 232, cs = Math.cos(i * D2R), sn = Math.sin(i * D2R); c.lineWidth = big ? 2.4 : 1;
      [1, -1].forEach((s) => { c.beginPath(); c.moveTo(256 + s * cs * 252, 256 - sn * 252); c.lineTo(256 + s * cs * r2, 256 - sn * r2); c.stroke(); if (big) txt(c, String(i), 256 + s * cs * 200, 256 - sn * 200, 16, "#1f2937", "center", 700); }); }
    c.fillStyle = "#94a3b8"; c.beginPath(); c.arc(256, 256, 60, 0, TAU); c.fill(); txt(c, "θ – θ", 256, 330, 22, "#334155", "center", 800);
  });
  X.add(K.plane(3.1, 3.1, dial.tex, { basic: false }), gx, cy, gz - 0.705);
  X.tag(gdisc, "Гониометр (Брэгг–Брентано θ–θ): хоолой ба детектор тус бүр θ өнцгөөр эргэнэ");
  X.add(X.box(0.12, 0.12, 0.72, "#9ca3af", { m: 0.6 }), gx, cy - 0.18, gz - 0.36);
  const holder = X.add(X.cyl(0.34, 0.34, 0.06, "#cbd5e1", { m: 0.7, r: 0.3 }), gx, cy - 0.06, gz);
  const smat = X.mat("#f8fafc", { r: 0.9 }); X.add(new T3.Mesh(new T3.CylinderGeometry(0.24, 0.24, 0.02, 28), smat), gx, cy + 0.01, gz);
  X.tag(holder, "Дээжийн тавцан — нунтаг дээж тэгш гадаргуутай");
  const armT = new T3.Group(), armD = new T3.Group(); X.add(armT, gx, cy, gz); X.add(armD, gx, cy, gz);
  const mkArm = (g, s) => { const b = X.box(1.55, 0.12, 0.08, "#475569", { m: 0.5 }); b.position.set(s * 0.8, -0.06, -0.62); g.add(b); const br = X.box(0.12, 0.12, 0.62, "#475569", { m: 0.5 }); br.position.set(s * 1.3, -0.06, -0.31); g.add(br); };
  mkArm(armT, -1); mkArm(armD, 1);
  const xt = X.cyl(0.2, 0.2, 0.95, "#1f2937", { m: 0.5, r: 0.35 }); xt.rotation.z = Math.PI / 2; xt.position.x = -0.78; armT.add(xt);
  const xs = X.cyl(0.205, 0.205, 0.14, "#facc15", { r: 0.4 }); xs.rotation.z = Math.PI / 2; xs.position.x = -1.15; armT.add(xs);
  const fins = X.cyl(0.26, 0.26, 0.2, "#94a3b8", { m: 0.7 }); fins.rotation.z = Math.PI / 2; fins.position.x = -1.55; armT.add(fins);
  X.tag(xt, "Рентген хоолой (Cu анод, 40 кВ · 30 мА) — Cu Kα λ = 1.5406 Å");
  const det = X.rbox(0.55, 0.32, 0.34, 0.05, "#0f172a", { r: 0.4 }); det.position.set(1.3, -0.16, 0); armD.add(det);
  const dsl = X.box(0.05, 0.26, 0.2, "#9ca3af", { m: 0.7 }); dsl.position.set(0.9, -0.13, 0); armD.add(dsl);
  X.tag(det, "Детектор (сцинтилляцийн тоолуур) — 2θ өнцөгт ойсон туяаг тоолно");
  const cover = X.add(X.box(3.9, 3.0, 2.4, X.glass()), gx, 1.0, gz + 0.05); cover.renderOrder = 2;
  X.add(X.box(3.95, 0.08, 2.45, "#334155", { m: 0.4 }), gx, 4.0, gz + 0.05);
  X.tag(cover, "Хар тугалгатай шилэн хамгаалалтын хаалга (блоклогчтой)");
  const lamp = warnLamp(X, K, gx + 1.75, 4.2, gz + 0.9);
  X.add(X.text("X-RAY", { w: 0.6, size: 48, color: "#b91c1c", bg: "#fde047" }), gx + 1.75, 3.86, gz + 1.27);
  const bIn = K.beam("#c4b5fd", { r: 0.02, op: 0.55 }), bOut = K.beam("#a78bfa", { r: 0.02, op: 0.9 });
  const mon = monAt(X, 3.9, -0.6, -0.42, 4.2, 2.6); X.tag(mon.g, "Компьютер: дифрактограм, оргил хайх, фазын мэдээллийн сан");
  K.cable([gx + 2.7, 0.6, gz + 0.3], [3.6, 0.25, -0.7], "#111827", { sag: 0.2 });
  X.label("Гониометр", [gx, 4.5, gz]);
  const lbl = X.label("", [gx + 2.3, 3.1, gz + 0.6], { cls: "big" });

  /* ---- физик ---- */
  let peaksT = [], data = null, cps = 0, ang = TT0, scan = null, found = [], Dfit = null, dirty = true, recd = false;
  const tk = every(10);
  function buildPeaks() {
    const D = X.p.D * 10; peaksT = [];
    for (const [ph, fr] of SAMP[X.p.s][1]) for (const [d, I, hkl] of PH[ph][1]) { const t2 = tt(d); if (t2 < TT0 - 1 || t2 > TT1 + 1) continue; const th = t2 / 2 * D2R, bs = 0.9 * LAM / (D * Math.cos(th)) / D2R, w = Math.sqrt(BI * BI + bs * bs); peaksT.push({ t2, d, I: I * fr, hkl, ph, w }); }
    smat.color.copy(X.col(sampCol[X.p.s] || "#e5e7eb"));
  }
  const tc = () => (X.p.sp === "slow" ? 2 : 0.5);
  function rate(t2) { // имп/с: фон (агаарын сарнилт, аморф хэсэг) + псевдо-Войгт оргилууд
    let r = 25 + 380 * Math.exp(-(t2 - 8) / 5.5); if (SAMP[X.p.s][1].length > 1) r += 40 * Math.exp(-(((t2 - 24) / 7) ** 2));
    for (const p of peaksT) { const x = (t2 - p.t2) / (p.w / 2); if (Math.abs(x) < 40) r += 5200 * p.I / 100 * (0.5 / (1 + x * x) + 0.5 * Math.exp(-0.6931 * x * x)); }
    return r;
  }
  const countAt = (t2) => { const n = rate(t2) * tc(); return Math.max(0, n + X.noise(Math.sqrt(n))) / tc(); };
  function bins() { const out = [], B = 6; for (let i = 0; i < NP && data; i += B) { let m = -1; for (let k = i; k < Math.min(NP, i + B); k++) if (data[k] >= 0) m = Math.max(m, data[k]); if (m >= 0) out.push([+(TT0 + i * STEP).toFixed(2), +m.toFixed(1)]); } return out; }
  function startScan() { if (scan) return; buildPeaks(); data = new Float32Array(NP).fill(-1); scan = { i: 0 }; found = []; Dfit = null; recd = false; X.plotClear(); X.chartCfg({ lines: [] }); X.result(null); X.step(1); X.act("scan", { disabled: true }); }
  function findPeaks() {
    const sm = Array.from(data, (v, i) => (data[Math.max(0, i - 1)] + v + data[Math.min(NP - 1, i + 1)]) / 3), mx = Math.max(...sm), pk = [];
    for (let i = 12; i < NP - 12; i++) {
      let ok = sm[i] > mx * 0.02; for (let k = 1; k <= 12 && ok; k++) if (sm[i] < sm[i - k] || sm[i] < sm[i + k]) ok = false; if (!ok) continue;
      let bg = 1e9; for (let k = Math.max(0, i - 75); k < Math.min(NP, i + 75); k++) bg = Math.min(bg, sm[k]);
      const h = sm[i] - bg; if (h < 6 * Math.sqrt(Math.max(bg, 1) / tc()) + 15) continue;
      const half = bg + h / 2; let l = i, r = i; while (l > 0 && sm[l] > half) l--; while (r < NP - 1 && sm[r] > half) r++;
      const fl = l + (half - sm[l]) / (sm[l + 1] - sm[l] || 1), fr = r - (half - sm[r]) / (sm[r - 1] - sm[r] || 1);
      const den = sm[i - 1] - 2 * sm[i] + sm[i + 1], off = den ? clamp(0.5 * (sm[i - 1] - sm[i + 1]) / den, -1, 1) : 0, t2 = TT0 + (i + off) * STEP;
      pk.push({ t2, d: LAM / (2 * Math.sin(t2 / 2 * D2R)), h, fw: Math.max(0.02, (fr - fl) * STEP) }); i += 6;
    }
    const hm = Math.max(1, ...pk.map((p) => p.h));
    pk.forEach((p) => { p.I = p.h / hm * 100; let b = null, bd = 0.2; for (const P of Object.values(PH)) for (const [d, , hkl] of P[1]) { const dd = Math.abs(tt(d) - p.t2); if (dd < bd) { bd = dd; b = `${hkl} ${P[0].split(" ")[0]}`; } } p.as = b || "?"; });
    found = pk.filter((p) => p.I >= 1.5).slice(0, 16);
  }
  function finish() {
    scan = null; X.act("scan", { disabled: false }); findPeaks(); X.plotSet(0, bins()); X.step(2); dirty = true;
    X.chartCfg({ lines: found.filter((p) => p.I > 25).map((p) => ({ x: +p.t2.toFixed(2), n: p.as.split(" ")[0], c: "#e11d48" })) });
    X.note(`Скан дууслаа — ${found.length} оргил илэрлээ. «Бүртгэх» дарж хүснэгтэд оруулна.`);
  }
  function rec() {
    if (scan || !found.length) { X.note("Эхлээд 2θ скан хийж дууссаны дараа бүртгэнэ", true); return; }
    if (!recd) { found.forEach((p) => X.row([+p.t2.toFixed(2), +p.d.toFixed(4), +p.I.toFixed(0), +p.fw.toFixed(3), p.as])); recd = true; }
    X.step(3);
    const ids = [];
    for (const P of Object.values(PH)) { const strong = P[1].filter(([d, I]) => I >= 10 && tt(d) < TT1); const m = strong.filter(([d]) => found.some((p) => Math.abs(p.t2 - tt(d)) < 0.15)).length; if (m / strong.length >= 0.75) ids.push([P[0], m, strong.length]); }
    const top = found.reduce((a, b) => (b.I > a.I ? b : a)), th = top.t2 / 2 * D2R, bc = Math.sqrt(Math.max(1e-6, top.fw ** 2 - BI ** 2)) * D2R;
    Dfit = 0.9 * LAM / (bc * Math.cos(th)) / 10;
    X.step(4); X.step(5);
    X.result(`${SAMP[X.p.s][0]}: ${found.length} оргил, хамгийн хүчтэй нь 2θ = ${top.t2.toFixed(2)}° → Брэгг: d = λ/(2·sinθ) = <b>${top.d.toFixed(3)} Å</b>. Лавлах өгөгдөлтэй харьцуулахад илэрсэн фаз: <b>${ids.length ? ids.map(([n, m, s]) => `${n} (${m}/${s} гол оргил)`).join(" + ") : "тодорхойгүй"}</b>. Шеррер: β = ${top.fw.toFixed(3)}° (багажийн ${BI}° хассан) → D = Kλ/(β·cosθ) ≈ <b>${Dfit.toFixed(0)} нм</b>${X.p.s === "unk" ? "" : ` (тохируулсан ${X.p.D} нм)`}.`);
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H;
    monHead(c, W, `XRD — Cu Kα (λ = 1.5406 Å) · ${SAMP[X.p.s][0]}`, scan ? `2θ = ${ang.toFixed(2)}°` : found.length ? `${found.length} оргил` : "Бэлэн");
    const pts = data ? bins() : [], ym = Math.max(500, ...pts.map((p) => p[1])) * 1.12;
    const P = plotOn(c, 70, 60, W - 94, H - 110, { xr: [TT0, TT1], yr: [0, ym], grid: [14, 5], bg: "#060b16", gridC: "rgba(148,163,184,.16)", traces: [{ pts, c: "#a5f3fc", w: 2, glow: 5 }], ticks: [2, 1], tc: "rgba(226,232,240,.8)" });
    txt(c, "2θ, °", W - 24, H - 18, 18, "#cbd5e1", "right", 700); txt(c, "имп/с", 8, 72, 16, "#cbd5e1", "left", 700);
    if (!scan) for (const p of found.filter((q) => q.I > 12).slice(0, 10)) txt(c, p.as.split(" ")[0], P.X(p.t2), Math.max(70, P.Y(p.h + 30) - 14), 15, "#fda4af", "center", 800);
    if (scan) { const x = P.X(ang); c.strokeStyle = "rgba(250,204,21,.7)"; c.beginPath(); c.moveTo(x, 60); c.lineTo(x, H - 50); c.stroke(); }
    mon.refresh();
    fscr.set([`40 кВ · 30 мА · Cu Kα`, `2θ = ${ang.toFixed(2)}°  ${cps.toFixed(0)} имп/с`]);
    lbl.set(`2θ = ${ang.toFixed(2)}° · ${cps.toFixed(0)} имп/с`);
  }
  function pose() {
    const th = ang / 2 * D2R, c = Math.cos(th), s = Math.sin(th), on = !!scan; armT.rotation.z = -th; armD.rotation.z = th;
    bIn.set([gx - 0.78 * c, cy + 0.78 * s, gz], [gx, cy + 0.02, gz], on ? 1 : 0);
    bOut.set([gx, cy + 0.02, gz], [gx + 0.88 * c, cy + 0.88 * s, gz], on ? clamp(cps / 2500, 0.04, 1) : 0);
  }

  return {
    title: "Рентген дифракц (XRD): Брэггийн хууль, фаз таних",
    goal: "Нунтаг дээжийн дифрактограмыг 2θ = 10–80° мужид хэмжиж, оргил бүрийн хавтгай хоорондын зай d-г Брэггийн хуулиар тооцоолох; лавлах өгөгдөлтэй харьцуулж талст фазыг (NaCl, кварц, Si, кальцит) таних; оргилын өргөнөөс Шеррерийн томьёогоор талстын хэмжээг үнэлэх.",
    kit: ["Нунтгийн рентген дифрактометр (Брэгг–Брентано, θ–θ гониометр)", "Cu анодтой рентген хоолой 40 кВ, 30 мА; Ni шүүлтүүр (Kβ хасна)", "Сцинтилляцийн / хагас дамжуулагч детектор", "Дээжийн тавцан, агат уур нунтаглагч", "Лавлах өгөгдлийн сан (ICDD PDF)"],
    theory: "<p><b>Брэггийн хууль:</b> nλ = 2d·sinθ — талстын хавтгайнуудаас ойсон рентген туяа фаз нь давхцахад хүчтэй оргил өгнө. Cu Kα: λ = 1.5406 Å (Kα₂ хасагдсан).</p><p>Куб торд d<sub>hkl</sub> = a/√(h² + k² + l²): NaCl (a = 5.640 Å) — (200) 31.7°, (220) 45.4°; Si (a = 5.431 Å) — (111) 28.44°, (220) 47.30°, (311) 56.12°. Кварц (101) 26.64° (хамгийн хүчтэй), кальцит (104) 29.41°.</p><p>Фаз таних: хэмжсэн d ба харьцангуй интенсивийн багцыг лавлах картай харьцуулна (хурууны хээ шиг).</p><p><b>Шеррерийн томьёо:</b> D = Kλ / (β·cosθ), K ≈ 0.9, β — оргилын хагас өндрийн өргөн (радиан, багажийн өргөнийг хассан). Талст жижиг бол оргил өргөн.</p><p>Рентген туяа нүдэнд үл харагдана — 3D-д дүрслэлийн зорилгоор ягаан өнгөөр үзүүлэв.</p>",
    safety: "Рентген туяа ионжуулах цацраг — хамгаалалтын хаалга хаалттай үед л хоолой асна (блоклогч). Хаалгыг скан дуустал бүү нээ. Дозиметр зүүнэ. Өндөр хүчдэлийн генератор, хоолойн хөргөлтийн усыг шалгана. Нунтаглахдаа кварцын тоосноос (силикоз) хамгаалж амны хаалт зүүнэ.",
    steps: ["Нунтаг дээжийг дээжийн тавцанд тэгшлэн байрлуулна (бэлэн)", "Хамгаалалтын хаалгыг хааж, рентген хоолойг (40 кВ, 30 мА) асаана", "2θ = 10–80° скан хийж дифрактограм бичнэ", "Оргилуудын 2θ-аас Брэггийн хуулиар d = λ/(2 sinθ)-г тооцоолж бүртгэнэ", "d утгуудыг лавлах өгөгдөлтэй харьцуулж фазыг тодорхойлно", "Хамгийн хүчтэй оргилын өргөнөөс Шеррерийн томьёогоор талстын хэмжээг олно"],
    params: [
      { k: "s", n: "Дээж", opts: Object.entries(SAMP).map(([k, v]) => [k, v[0]]), v: "nacl" },
      { k: "D", n: "Талстын хэмжээ (дээж бэлтгэл)", u: "нм", min: 10, max: 200, step: 10, v: 60 },
      { k: "sp", n: "Скан", opts: [["fast", "Хурдан (0.5 с/алхам)"], ["slow", "Нарийн (2 с/алхам, шуугиан бага)"]], v: "fast" },
    ],
    actions: [{ k: "scan", n: "Скан 2θ: 10 → 80°", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх (оргилууд)", icon: "rec" }],
    chart: { x: "2θ, °", y: "Интенсив, имп/с", type: "line", xr: [TT0, TT1] },
    cols: ["2θ, °", "d, Å", "I/I₀, %", "FWHM, °", "(hkl) фаз"],
    view: { pos: [1.0, 6.4, 11.6], target: [0.6, 2.0, -0.5] },
    reset() { scan = null; data = null; found = []; Dfit = null; recd = false; ang = TT0; cps = 0; buildPeaks(); X.plotClear(); X.result(null); X.step(0); lamp.set(false); pose(); drawMon(); },
    onParam() { buildPeaks(); if (!scan) { data = null; found = []; recd = false; X.plotClear(); X.result(null); X.chartCfg({ lines: [] }); } dirty = true; },
    onAction(k) { if (k === "scan") startScan(); else if (k === "rec") rec(); },
    tick(dt) {
      if (scan) {
        const spd = X.p.sp === "slow" ? 7 : 14, to = Math.min(NP - 1, scan.i + Math.ceil(spd * dt / STEP));
        for (; scan.i <= to; scan.i++) data[scan.i] = countAt(TT0 + scan.i * STEP);
        ang = TT0 + Math.min(NP - 1, scan.i) * STEP; cps = data[Math.min(NP - 1, scan.i - 1)];
        if (scan.i >= NP) finish(); dirty = true;
      }
      lamp.set(!!scan); pose();
      if (tk(dt) && (dirty || scan)) { dirty = false; drawMon(); if (scan) X.plotSet(0, bins()); }
    },
    read: () => { const top = found.length ? found.reduce((a, b) => (b.I > a.I ? b : a)) : null; return [["2θ", ang.toFixed(2), "°"], ["Интенсив", cps.toFixed(0), "имп/с"], ["Илэрсэн оргил", String(found.length), ""], ["d (хамгийн хүчтэй)", top ? top.d.toFixed(3) : "—", top ? "Å" : ""], ["Талстын хэмжээ D", Dfit ? Dfit.toFixed(0) : "—", Dfit ? "нм" : ""]]; },
    busy: () => !!scan,
    snap: () => ({ ang, Dfit }),
    load(s) { if (!s) return; ang = s.ang ?? ang; Dfit = s.Dfit ?? null; dirty = true; },
  };
};

/* ---------- xrf — рентген флуоресценцийн спектрометр ---------- */
OPTIC.xrf = (X, sub, K) => {
  const T3 = X.T, NCH = 800, DE = 0.02, SPEED = 25;
  // [тэмдэг, α кэВ, β кэВ, β/α, шингээлтийн ирмэг кэВ, мэдрэмж имп/с/% (40 кВ)]
  const EL = [["Si", 1.740, 1.836, 0.05, 1.839, 6], ["S", 2.308, 2.464, 0.08, 2.472, 14], ["K", 3.314, 3.59, 0.11, 3.608, 45], ["Ca", 3.692, 4.013, 0.12, 4.038, 60], ["Ti", 4.511, 4.932, 0.13, 4.966, 95], ["Mn", 5.899, 6.49, 0.14, 6.539, 150],
    ["Fe", 6.404, 7.058, 0.14, 7.112, 180], ["Cu", 8.048, 8.905, 0.15, 8.979, 240], ["Zn", 8.639, 9.572, 0.15, 9.659, 260], ["Pb", 10.551, 12.614, 0.85, 13.035, 120], ["Rb", 13.395, 14.961, 0.17, 15.2, 280], ["Sr", 14.165, 15.835, 0.17, 16.105, 290]];
  const ROCK = {
    gran: ["Боржин", "#cdb3a5", { Si: 33.5, K: 3.6, Ca: 1.3, Ti: 0.18, Mn: 0.04, Fe: 1.9, Zn: 0.005, Rb: 0.02, Sr: 0.03 }],
    bas: ["Базальт", "#3f3f46", { Si: 23.5, K: 0.7, Ca: 7.4, Ti: 1.1, Mn: 0.15, Fe: 8.6, Cu: 0.012, Zn: 0.011, Sr: 0.045 }],
    lime: ["Шохойн чулуу", "#e7e1cf", { Si: 1.8, K: 0.15, Ca: 37.5, Fe: 0.35, Mn: 0.03, Sr: 0.06 }],
    cu: ["Зэсийн хүдэр (порфир)", "#5f8f6d", { Si: 24.0, S: 4.8, K: 2.1, Ca: 1.0, Ti: 0.25, Fe: 8.5, Cu: 4.2, Zn: 0.15, Mn: 0.05 }],
    pbzn: ["Хар тугалга–цайрын хүдэр", "#6b7280", { Si: 12.0, S: 9.5, Ca: 3.0, Fe: 5.2, Cu: 0.3, Zn: 8.0, Pb: 6.2, Mn: 0.2 }],
  };
  const RX = ["gran", "bas", "lime", "cu", "pbzn"], uk = RX[Math.floor(Math.random() * 5)], ucomp = {}; for (const [e, v] of Object.entries(ROCK[uk][2])) ucomp[e] = v * X.rand(0.8, 1.2);
  ROCK.unk = ["Үл мэдэгдэх дээж X", "#78716c", ucomp];
  const fwhm = (E) => Math.sqrt(0.0064 + 0.00054 * E);
  const xf = (edge, kV) => (kV > edge ? Math.pow(1 - edge / kV, 1.7) / Math.pow(1 - edge / 40, 1.7) : 0);
  const gch = (E, E0, area) => { const s = fwhm(E0) / 2.3548; return area * DE / (s * 2.5066) * Math.exp(-0.5 * ((E - E0) / s) ** 2); };
  /* ---- 3D: спектрометр, дээжүүд, дэлгэц ---- */
  const ux = -1.5, uz = -0.5;
  const body = X.add(X.rbox(3.4, 1.2, 2.6, 0.14, "#e5e7eb", { r: 0.5 }), ux, 0, uz);
  X.tag(body, "XRF спектрометр: Rh хоолой (10–50 кВ), SDD детектор (140 эВ @ Mn Kα)");
  X.add(X.rbox(1.6, 0.06, 1.6, 0.04, "#94a3b8", { m: 0.4 }), ux - 0.6, 1.18, uz);
  X.add(X.cyl(0.55, 0.55, 0.03, "#111827", { r: 0.6 }), ux - 0.6, 1.22, uz);
  const cup = new T3.Group(); X.add(cup, ux - 0.6, 1.1, uz);
  cup.add(X.cyl(0.3, 0.3, 0.38, "#f8fafc", { op: 0.6, r: 0.2 }));
  const pm = X.mat("#cdb3a5", { r: 0.95 }), powder = new T3.Mesh(new T3.CylinderGeometry(0.27, 0.27, 0.16, 24), pm); powder.position.y = 0.09; cup.add(powder);
  const film = X.cyl(0.31, 0.31, 0.03, "#cbd5e1", { op: 0.5 }); film.position.y = 0.37; cup.add(film);
  X.tag(cup, "Дээжийн аяга (нунтаг чулуулаг, 4 мкм хальс)");
  const hinge = new T3.Group(); X.add(hinge, ux - 0.6, 1.2, uz - 0.8);
  const lid = X.rbox(1.62, 0.5, 1.62, 0.08, "#334155", { r: 0.45 }); lid.position.z = 0.8; hinge.add(lid);
  const lidW = new T3.Mesh(new T3.PlaneGeometry(0.7, 0.4), X.glass()); lidW.rotation.x = -Math.PI / 2; lidW.position.set(0, 0.505, 0.8); hinge.add(lidW);
  X.tag(lid, "Цацрагийн хамгаалалтын таг (хаагдсан үед л хоолой асна)");
  X.add(X.box(1.3, 0.2, 0.7, "#cbd5e1"), ux + 0.95, 1.2, uz + 0.4).rotation.x = -0.4;
  const pan = X.screen(1.15, 0.5, { px: 320, bg: "#04121e", fg: "#7dd3fc" }); pan.mesh.rotation.x = -0.75; X.add(pan.mesh, ux + 0.95, 1.5, uz + 0.48);
  const lamp = warnLamp(X, K, ux + 1.35, 1.4, uz - 0.95);
  X.add(X.text("XRF спектрометр", { w: 1.6, size: 48, color: "#334155" }), ux, 0.6, uz + 1.31);
  const glowIn = K.halo("#a78bfa", 1.4); X.add(glowIn, ux - 0.6, 1.5, uz + 0.1);
  const rocks = {};
  RX.forEach((k, i) => { const r = new T3.Mesh(new T3.IcosahedronGeometry(0.26, 0), X.mat(ROCK[k][1], { r: 0.85, flat: true, m: k === "pbzn" ? 0.5 : 0 })); r.scale.set(1.2, 0.75, 1); r.rotation.set(i, i * 2, 0); X.add(r, -4.4 + i * 1.0, 0.2, 2.0); X.tag(r, `Дээж: ${ROCK[k][0]} — дарж сонгох`, () => { X.setParam("s", k); onSample(); }); rocks[k] = r; });
  const ub = X.bottle({ label: "X", color: "#57534e", h: 0.6, r: 0.22 }); X.add(ub, 0.7, 0, 2.0); X.tag(ub, "Үл мэдэгдэх дээж X — дарж сонгох", () => { X.setParam("s", "unk"); onSample(); }); rocks.unk = ub;
  const mon = monAt(X, 3.7, -0.6, -0.4, 4.4, 2.7); X.tag(mon.g, "Компьютер: энергийн спектр, оргилын тааруулалт, найрлага");
  K.cable([ux + 1.7, 0.5, uz], [3.4, 0.25, -0.7], "#111827", { sag: 0.2 });
  X.label("Чулуулгийн дээжүүд", [-2.4, 0.9, 2.0]);
  const lbl = X.label("", [ux, 2.9, uz], { cls: "big" });

  /* ---- физик ---- */
  let rates = null, N = new Float64Array(NCH), tm = 0, st = null, res = null, lidA = -1.1, dirty = true;
  const tk = every(10), E = (i) => (i + 0.5) * DE;
  const bgAt = (e, kV) => 1.6 * (e / (e + 1.2)) * Math.pow(Math.max(0, 1 - e / kV), 1.4);
  function shapes(kV) { // элемент бүрийн нэгж хэлбэр (Kα+Kβ, детекторын ялгах чадвартай) + фон + Rh Lα сарнилт
    const cols = [];
    EL.forEach(([s, a, b, r, edge, S]) => { const f = xf(edge, kV); if (f < 1e-3) return; const col = new Float64Array(NCH); for (let i = 0; i < NCH; i++) { const e = E(i); col[i] = gch(e, a, 1 / (1 + r)) + gch(e, b, r / (1 + r)); } cols.push({ s, S, f, col }); });
    const bg = new Float64Array(NCH), rh = new Float64Array(NCH); for (let i = 0; i < NCH; i++) { bg[i] = bgAt(E(i), kV); rh[i] = gch(E(i), 2.697, 1); }
    cols.push({ s: "_bg", col: bg }, { s: "_rh", col: rh }); return cols;
  }
  function buildRates() {
    const kV = X.p.kV, comp = ROCK[X.p.s][2], cols = shapes(kV); rates = new Float64Array(NCH);
    for (const c of cols) { const a = c.s === "_bg" ? 1 : c.s === "_rh" ? 260 * kV / 40 : (comp[c.s] || 0) * c.S * c.f; for (let i = 0; i < NCH; i++) rates[i] += a * c.col[i]; }
  }
  function quant() { // жигнэсэн шугаман хамгийн бага квадрат: бүх оргил + фоныг зэрэг тааруулна (давхцал ялгана)
    const kV = X.p.kV, cols = shapes(kV), n = cols.length, t = Math.max(1, tm), A = Array.from({ length: n }, () => new Float64Array(n)), bv = new Float64Array(n);
    for (let i = 0; i < NCH; i++) { const w = t * t / Math.max(1, N[i]), y = N[i] / t; for (let j = 0; j < n; j++) { const aj = cols[j].col[i]; if (!aj) continue; bv[j] += w * aj * y; for (let k = j; k < n; k++) A[j][k] += w * aj * cols[k].col[i]; } }
    for (let j = 0; j < n; j++) for (let k = 0; k < j; k++) A[j][k] = A[k][j];
    const inv = invMat(A.map((r) => Array.from(r))); if (!inv) return null;
    const out = {};
    cols.forEach((c, j) => { if (c.s[0] === "_") return; let a = 0; for (let k = 0; k < n; k++) a += inv[j][k] * bv[k]; const sd = Math.sqrt(Math.max(0, inv[j][j])), d = c.S * c.f; out[c.s] = { c: a / d, sd: sd / d, det: a > 3 * sd && a > 0 }; });
    EL.forEach(([s, , , , edge]) => { if (!out[s]) out[s] = { c: 0, sd: 0, det: false, nx: xf(edge, kV) < 1e-3 }; });
    return out;
  }
  function onSample() { pm.color.copy(X.col(ROCK[X.p.s][1])); Object.entries(rocks).forEach(([k, r]) => (r.visible = k !== X.p.s)); if (!st) { res = null; X.result(null); } dirty = true; }
  function measure() {
    if (st) return; buildRates(); N = new Float64Array(NCH); tm = 0; res = null; X.result(null); X.plotClear(); X.chartCfg({ lines: [] }); st = { k: "close", t: 0 }; X.step(1); X.act("meas", { disabled: true });
  }
  const plotChart = () => { const p = []; for (let i = 0; i < NCH; i += 2) p.push([+(E(i) + DE / 2).toFixed(3), Math.max(1, N[i] + N[i + 1])]); X.plotSet(0, p); };
  function done() {
    res = quant(); st = { k: "open", t: 0 }; X.act("meas", { disabled: false }); X.step(2); X.step(3);
    const det = res ? EL.filter(([s]) => res[s].det) : [];
    X.chartCfg({ lines: det.map(([s, a]) => ({ x: a, n: s, c: "#e11d48" })) }); plotChart(); dirty = true;
    X.note(`Хэмжилт дууслаа: ${det.map(([s]) => s).join(", ") || "элемент илрээгүй"}`);
  }
  const pct = (s) => (res && res[s] && res[s].det ? +res[s].c.toFixed(res[s].c < 1 ? 3 : 2) : "—");
  function rec() {
    if (!res) { X.note("Эхлээд «Хэмжих» дарж спектр бичнэ үү", true); return; }
    const other = ["S", "Ti", "Mn", "Rb", "Sr"].filter((s) => res[s].det).map((s) => `${s} ${res[s].c.toFixed(res[s].c < 0.1 ? 3 : 2)}`).join(", ");
    X.row([ROCK[X.p.s][0], pct("Si"), pct("K"), pct("Ca"), pct("Fe"), pct("Cu"), pct("Zn"), pct("Pb"), other || "—"]); X.step(4);
    const meas = {}; EL.forEach(([s]) => (meas[s] = res[s].det ? res[s].c : 0));
    let best = null, bd = 1e9; for (const k of RX) { const ref = ROCK[k][2]; let d = 0; for (const [s] of EL) d += (Math.log10((meas[s] || 0) + 0.01) - Math.log10((ref[s] || 0) + 0.01)) ** 2; if (d < bd) { bd = d; best = k; } }
    const main = EL.filter(([s]) => res[s].det).sort((a, b) => res[b[0]].c - res[a[0]].c), sum = main.reduce((a, [s]) => a + res[s].c, 0);
    const lst = main.slice(0, 6).map(([s]) => `${s} ${res[s].c.toFixed(res[s].c < 1 ? 3 : 1)} ± ${res[s].sd.toFixed(res[s].sd < 0.01 ? 3 : 2)}%`).join(", ");
    const nx = EL.filter(([s]) => res[s].nx).map(([s]) => s);
    if (X.p.s === "unk") X.step(5);
    X.result(`${ROCK[X.p.s][0]} (${X.p.kV} кВ, ${tm.toFixed(0)} с): ${lst}. Хэмжигдсэн элементийн нийлбэр ${sum.toFixed(1)}% — үлдэх нь O, Al, Mg, Na (хөнгөн элемент, агаарт XRF-ээр хэмжигдэхгүй).${nx.length ? ` ${nx.join(", ")} — хоолойн хүчдэл шингээлтийн ирмэгээс бага тул өдөөгдөөгүй.` : ""} Найрлага <b>${ROCK[best][0].toLowerCase()}</b>-д хамгийн ойр${X.p.s === "unk" ? " — үл мэдэгдэх дээжийг ингэж танилаа" : ""}.`);
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; let mx = 10; for (let i = 0; i < NCH; i++) mx = Math.max(mx, N[i]);
    const meas = st && st.k === "meas";
    monHead(c, W, `XRF спектр — ${ROCK[X.p.s][0]}`, meas ? `t = ${tm.toFixed(0)} / ${X.p.tm} с` : res ? `t = ${tm.toFixed(0)} с · ${X.p.kV} кВ` : "Бэлэн");
    const ly = Math.max(2, Math.ceil(Math.log10(mx + 1) + 0.15)), pts = []; for (let i = 0; i < NCH; i++) pts.push([E(i), Math.log10(N[i] + 1)]);
    const P = plotOn(c, 70, 60, W - 94, H - 110, { xr: [0, 16], yr: [0, ly], grid: [16, ly], bg: "#060b16", gridC: "rgba(148,163,184,.16)", traces: [{ pts, c: "#fde68a", w: 1.6, glow: 4 }], ticks: [2, 1], tc: "rgba(226,232,240,.8)" });
    txt(c, "E, кэВ", W - 24, H - 18, 18, "#cbd5e1", "right", 700); txt(c, "lg N", 8, 72, 16, "#cbd5e1", "left", 700);
    const lab = res ? EL.filter(([s]) => res[s].det) : tm > 2 ? EL.filter(([, a]) => N[Math.round(a / DE - 0.5)] > 40) : [];
    for (const [s, a] of lab) { const i = Math.round(a / DE - 0.5); txt(c, s, P.X(a), Math.max(74, P.Y(Math.log10(N[i] + 1)) - 16), 17, "#fda4af", "center", 800); }
    if (meas) { c.fillStyle = "#1e293b"; c.fillRect(70, H - 30, W - 94, 12); c.fillStyle = "#a78bfa"; c.fillRect(70, H - 30, (W - 94) * tm / X.p.tm, 12); }
    mon.refresh();
    pan.set([`${meas ? X.p.kV : 0} кВ · ${meas ? 50 : 0} мкА`, `t ${tm.toFixed(0)} / ${X.p.tm} с`]);
  }

  return {
    title: "Рентген флуоресценц (XRF): чулуулгийн элементийн найрлага",
    goal: "Рентген туяагаар өдөөгдсөн атомын хоёрдогч (флуоресценцийн) цацрагийн энергийн спектрээс элементүүдийг (Kα, Kβ, Lα шугамаар) таньж, оргилын талбайгаар агуулгыг (%) тооцоолох; чулуулгийн төрлийг найрлагаар нь тодорхойлох.",
    kit: ["Ширээний энерги-дисперсийн XRF спектрометр (Rh анод 10–50 кВ)", "Цахиурын дрейфийн детектор (SDD), ~140 эВ ялгах чадвар", "Дээжийн аяга, 4 мкм полипропилен хальс", "Чулуулгийн нунтаг: боржин, базальт, шохойн чулуу, зэс ба хар тугалга–цайрын хүдэр", "Стандарт дээж (калибровк)"],
    theory: "<p>Рентген фотон атомын дотоод (K, L) бүрхүүлийн электроныг гаргахад илүү гадна бүрхүүлийн электрон шилжиж, элемент бүрт өвөрмөц энергитэй <b>флуоресценцийн</b> фотон цацруулна: L→K — Kα, M→K — Kβ, M→L — Lα.</p><p>Мозлигийн хууль: √E ∝ (Z − 1) — атомын дугаар ихсэх тусам шугамын энерги өснө: Si 1.74, K 3.31, Ca 3.69, Ti 4.51, Fe 6.40, Cu 8.05, Zn 8.64 кэВ, Pb Lα 10.55 кэВ, Sr 14.17 кэВ.</p><p>Элементийг өдөөхөд хоолойн хүчдэл шингээлтийн ирмэгээс их байх ёстой (жишээ нь Pb L₃ 13.0 кэВ, Sr K 16.1 кэВ).</p><p>Агуулга: C ≈ N<sub>оргил</sub> / (t · S), S — мэдрэмж (стандартаар калибровкдоно). Харьцангуй алдаа ≈ 1/√N тул хэмжилтийн хугацаа ↑ → нарийвчлал ↑. Давхцсан оргилыг (K Kβ – Ca Kα) хамт тааруулж ялгана.</p>",
    safety: "Рентген цацраг: таг хаалттай үед л хоолой асна, блоклогчийг хэзээ ч бүү хаа. Гар XRF-ийг хүн рүү бүү чиглүүл. Хүдрийн нунтаг (хар тугалга!) хортой — бээлий, амны хаалт хэрэглэж, гараа угаана.",
    steps: ["Чулуулгийн дээжийг нунтаглаж, аяганд хийн хальсаар бүрхэнэ (бэлэн)", "Дээжийг камерт байрлуулж, хамгаалалтын тагийг хаана", "Хоолойн хүчдэл, хэмжилтийн хугацааг тохируулж спектр бичнэ", "Оргилуудыг энергиээр нь элементэд хамааруулна (Kα, Kβ, Lα)", "Оргилын талбайгаар агуулгыг (%) тооцоолж бүртгэнэ", "Үл мэдэгдэх дээжийн найрлагыг лавлахтай харьцуулж таних"],
    params: [
      { k: "s", n: "Дээж", opts: Object.entries(ROCK).map(([k, v]) => [k, v[0]]), v: "gran" },
      { k: "kV", n: "Хоолойн хүчдэл", u: "кВ", min: 10, max: 50, step: 5, v: 40 },
      { k: "tm", n: "Хэмжилтийн хугацаа", u: "с", min: 10, max: 120, step: 10, v: 30 },
    ],
    actions: [{ k: "meas", n: "Хэмжих", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "E, кэВ", y: "Тоолол (лог)", type: "line", logy: true, xr: [0, 16] },
    cols: ["Дээж", "Si %", "K %", "Ca %", "Fe %", "Cu %", "Zn %", "Pb %", "Бусад, %"],
    view: { pos: [0.4, 6.2, 11.4], target: [0.2, 1.2, 0.0] },
    reset() { st = null; res = null; tm = 0; N = new Float64Array(NCH); lidA = -1.1; X.plotClear(); X.result(null); X.step(0); onSample(); lamp.set(false); drawMon(); },
    onParam(k) { if (k === "s") onSample(); else if (!st) { res = null; X.result(null); } dirty = true; },
    onAction(k) { if (k === "meas") measure(); else if (k === "rec") rec(); },
    tick(dt, t) {
      if (st) {
        st.t += dt;
        if (st.k === "close") { lidA = Math.min(0, lidA + dt * 3); if (lidA >= 0) st = { k: "meas", t: 0 }; }
        else if (st.k === "meas") {
          const dtm = Math.min(dt * SPEED, X.p.tm - tm); tm += dtm;
          for (let i = 0; i < NCH; i++) { const l = rates[i] * dtm; N[i] = Math.max(0, N[i] + l + X.noise(Math.sqrt(l))); }
          if (tm >= X.p.tm - 1e-9) done();
        } else { lidA = Math.max(-1.1, lidA - dt * 3); if (lidA <= -1.1) st = null; }
        dirty = true;
      }
      hinge.rotation.x = lidA; const on = !!(st && st.k === "meas"); lamp.set(on); glowIn.set(on ? 0.35 + 0.1 * Math.sin(t * 30) : 0);
      if (tk(dt) && dirty) { dirty = !!st; drawMon(); if (on) plotChart(); lbl.set(on ? `Хэмжиж байна… ${tm.toFixed(0)} с` : res ? `${ROCK[X.p.s][0]} · ${EL.filter(([s]) => res[s].det).length} элемент` : ROCK[X.p.s][0]); }
    },
    read: () => { let tot = 0; for (let i = 0; i < NCH; i++) tot += N[i]; const fe = res && res.Fe; return [["Хэмжилтийн хугацаа", tm.toFixed(0), "с"], ["Нийт тоолол", tot > 1e5 ? (tot / 1e3).toFixed(0) + "·10³" : tot.toFixed(0), ""], ["Илэрсэн элемент", res ? EL.filter(([s]) => res[s].det).map(([s]) => s).join(" ") || "—" : "—", ""], ["Fe", fe && fe.det ? `${fe.c.toFixed(2)} ± ${fe.sd.toFixed(2)}` : "—", fe && fe.det ? "%" : ""]]; },
    busy: () => !!st,
    snap: () => ({ tm, lid: lidA }),
    load(s) { if (!s) return; tm = s.tm ?? tm; lidA = s.lid ?? lidA; dirty = true; },
  };
};
}

/* ======================= бүртгэл ======================= */
const run = (TAB, def) => (X, mode, sub) => {
  const f = TAB[mode] || TAB[def];
  if (!f) return { title: "Бэлтгэгдэж байна", goal: "Энэ туршилт удахгүй нэмэгдэнэ.", chart: null };
  return f(X, sub || "", kit(X));
};
L.sim("circ", run(CIRC, "res"));
L.sim("mech", run(MECH, "fall"));
L.sim("optic", run(OPTIC, "refr"));
})();
