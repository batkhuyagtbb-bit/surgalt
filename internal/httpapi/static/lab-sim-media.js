/* surgalt.mn — лабораторийн хөдөлгүүр «media» (Бүтээлч урлаг, мультимедиа): харанхуй студийн тавцан дээрх 8 горим.
   color — өнгөний онол (RGB нийлбэр / CMY хасах холилт, өнгөний дугуй, зохицол, WCAG тодосгогч),
   vector — вектор зураг (куб Безье, де Кастельжо, вектор ба растр томруулалт, булийн үйлдэлтэй лого),
   anim — анимейшн (түлхүүр кадр, easing муруй, fps, сонгины хальс, шахалт-суналт),
   photo — экспозиц (диафрагм, хөшиг, ISO, EV, гүний тодрол, хөдөлгөөний бүдэгрэл, гистограмм),
   light — студийн гурван цэгийн гэрэлтүүлэг (гол/дүүргэгч/арын гэрэл, Кельвин → RGB, урвуу квадратын хууль),
   audio — аудио холигч (долгион нийлэгжүүлэлт, олон зам, дБFS, клиппинг, EQ, FFT, дискретчлэл/квантчлал),
   room — өрөөний төлөвлөлт (тавилга, давхцал, хаалганы эргэлт, явах зам ≥ 80 см, өдрийн гэрэл, 1:50 план),
   city — сүүдрийн судалгаа (нарны өндөр/азимут, сүүдрийн урт, нарны цаг — цацрагийн шалгалт, FAR, ногоон байгууламж).
   Бүх тооцоо JS дээр бодитоор хийгдэнэ. Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; };
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const nf = (v, d) => { if (v == null || !isFinite(v)) return "∞"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const hx2 = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0");
const rgb2hex = (r, g, b) => "#" + hx2(r) + hx2(g) + hx2(b);
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
function hsl2rgb(h, s, l) { h = ((h % 360) + 360) % 360; s /= 100; l /= 100; const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0) * 255, f(8) * 255, f(4) * 255].map(Math.round); }
function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0;
  if (d > 1e-9) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; } return [h, s * 100, l * 100]; }
const HUEN = ["улаан", "улбар шар", "шар", "шар ногоон", "ногоон", "ногоон цэнхэр", "циан (номин)", "цэнхэр", "хөх", "нил ягаан", "мажента", "ягаан улаан"];
function colName(r, g, b) { const [h, s, l] = rgb2hsl(r, g, b); if (l < 7) return "хар"; if (l > 95) return "цагаан"; if (s < 12) return "саарал"; return (l > 80 ? "цайвар " : l < 28 ? "бараан " : "") + HUEN[Math.round(h / 30) % 12]; }
const dB = (v) => 20 * Math.log10(Math.max(v, 1e-9));

/* ---------- 2D канвас ---------- */
const FN = "Manrope, system-ui, sans-serif", MONO = "ui-monospace, Menlo, Consolas, monospace";
function tx(c, s, x, y, o = {}) { c.font = `${o.w || 600} ${o.s || 15}px ${o.m ? MONO : FN}`; c.fillStyle = o.c || "#e2e8f0"; c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillText(String(s), x, y); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function pnl(c, x, y, w, h, t, sub) { rr(c, x, y, w, h, 10); c.fillStyle = "#0f172a"; c.fill(); c.strokeStyle = "#24324f"; c.lineWidth = 1.5; c.stroke(); if (t) tx(c, t, x + 12, y + 16, { s: 15, w: 700, c: "#93c5fd" }); if (sub) tx(c, sub, x + w - 12, y + 16, { s: 13, c: "#94a3b8", a: "right" }); }
function chrome(c, W, H, title, right) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0c1324"); g.addColorStop(1, "#080d18"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = "#141d33"; c.fillRect(0, 0, W, 34);
  ["#ef4444", "#f59e0b", "#22c55e"].forEach((cc, i) => { c.fillStyle = cc; c.beginPath(); c.arc(18 + i * 18, 17, 5.5, 0, TAU); c.fill(); });
  tx(c, title, 78, 17, { s: 16, w: 700, c: "#e2e8f0" });
  if (right) tx(c, right, W - 14, 17, { s: 15, c: "#93c5fd", a: "right", m: true });
}
function badge(c, x, y, w, t, ok) { rr(c, x, y, w, 30, 8); c.fillStyle = ok ? "#14532d" : "#7f1d1d"; c.fill(); tx(c, (ok ? "✓ " : "✗ ") + t, x + w / 2, y + 15, { s: 15, w: 700, c: ok ? "#86efac" : "#fca5a5", a: "center" }); }
function line(c, x0, y0, x1, y1, col, lw = 1, dash) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }

/* ---------- 3D туслах ---------- */
function texOf(X, cv, nearest) { const t = new X.T.CanvasTexture(cv); t.encoding = X.T.sRGBEncoding; t.anisotropy = 4; if (nearest) { t.magFilter = X.T.NearestFilter; t.minFilter = X.T.LinearFilter; t.generateMipmaps = false; } return t; }
function planeTex(X, w, h, cv, o = {}) {
  const T = X.T, tex = texOf(X, cv, o.nearest);
  const m = new T.Mesh(new T.PlaneGeometry(w, h), o.basic ? new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.tr, side: o.side ? T.DoubleSide : T.FrontSide }) : new T.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.6, metalness: 0, transparent: !!o.tr, side: o.side ? T.DoubleSide : T.FrontSide }));
  m.refresh = () => { tex.needsUpdate = true; }; return m;
}
const ownMat = (X, hex, o = {}) => { const m = new X.T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0 }); if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; } if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; } if (o.env != null) m.envMapIntensity = o.env; return m; };
const ledMat = (X, c, i = 1) => new X.T.MeshStandardMaterial({ color: X.col("#0a0a0a"), emissive: X.col(c), emissiveIntensity: i, roughness: 0.4 });
// a → b хоёр цэгийн хоорондох саваа (эцэг бүлгийн координатаар)
function rod(X, r, c, o, a, b) { const T = X.T, m = new T.Mesh(new T.CylinderGeometry(r, r, 1, 10), typeof c === "string" ? X.mat(c, o || {}) : c);
  m.setAB = (p, q) => { const d = new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = Math.max(1e-4, d.length()); m.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.multiplyScalar(1 / l)); return m; };
  if (a) m.setAB(a, b); return m; }
// Дэлгэц (X.monitor) + томоор харах цонх; draw(c, W, H)-г ≤10 Гц-ээр дуудна
function mkMon(X, x, z, ry, o = {}) {
  const mon = X.monitor({ w: o.w || 5.2, h: o.h || 3.2 }); X.add(mon.g, x, 0, z, ry || 0);
  const ov = X.overlay({ title: o.title || "Дэлгэц", w: 320, h: Math.round(320 * mon.H / mon.W), hidden: !!o.ovHidden || innerWidth < 760 });
  const D = { mon, ov, c: mon.ctx, W: mon.W, H: mon.H, draw: null, _d: true, _t: 9,
    dirty() { D._d = true; },
    paint() { if (!D.draw) return; const c = D.c; c.save(); try { D.draw(c, D.W, D.H); } catch (e) { console.error(e); } c.restore(); mon.refresh();
      if (!ov.el.hidden) { ov.ctx.clearRect(0, 0, ov.W, ov.H); ov.ctx.drawImage(mon.cv, 0, 0, ov.W, ov.H); } },
    tick(dt) { D._t += dt; if (D._d && D._t >= 0.1) { D._t = 0; D._d = false; D.paint(); } } };
  X.tag(mon.g, "Дэлгэц — дарж томоор харах", () => { ov.show(ov.el.hidden); D.paint(); });
  return D;
}
// Тайзны ерөнхий гэрлүүд (lab.js initGL): hemi, sun (сүүдэртэй), fill — өөрчилбөл dispose-д restore() дуудна
function sceneLights(X) {
  const sc = X.g.parent, S = { hemi: null, sun: null, fill: null, ok: false, restore() {} }; if (!sc) return S;
  for (const o of sc.children) { if (o.isHemisphereLight) S.hemi = o; else if (o.isDirectionalLight) { if (o.castShadow && !S.sun) S.sun = o; else if (!S.fill) S.fill = o; } }
  if (!S.hemi || !S.sun || !S.fill) return S;
  const sv = { hi: S.hemi.intensity, si: S.sun.intensity, fi: S.fill.intensity, sp: S.sun.position.clone(), sc: S.sun.color.clone(), hc: S.hemi.color.clone(), hg: S.hemi.groundColor.clone() };
  S.ok = true; S.restore = () => { S.hemi.intensity = sv.hi; S.sun.intensity = sv.si; S.fill.intensity = sv.fi; S.sun.position.copy(sv.sp); S.sun.color.copy(sv.sc); S.hemi.color.copy(sv.hc); S.hemi.groundColor.copy(sv.hg); };
  return S;
}
// Гурван хөлт тулгуур: толгойн өндөр h; → {g, head (Object3D — дээд цэг)}
function tripod(X, h = 2, spread = 0.75, c = "#1f2937") {
  const T = X.T, g = new T.Group();
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5; g.add(rod(X, 0.035, c, { m: 0.6, r: 0.35 }, [0, h * 0.72, 0], [Math.cos(a) * spread, 0, Math.sin(a) * spread])); const ft = X.sphere(0.055, "#0b0f16", { seg: 8 }); ft.position.set(Math.cos(a) * spread, 0.04, Math.sin(a) * spread); g.add(ft); }
  const col = X.cyl(0.045, 0.045, h * 0.34, "#9ca3af", { m: 0.8, r: 0.25, seg: 10 }); col.position.y = h * 0.66; g.add(col);
  const hub = X.cyl(0.09, 0.09, 0.12, c, { seg: 12 }); hub.position.y = h * 0.68; g.add(hub);
  const head = new T.Object3D(); head.position.y = h; g.add(head);
  return { g, head };
}
// DSLR камер: линз +z тийш; төв — биеийн доод тал (y=0). → {g, lens, rec, back}
function dslr(X, s = 1) {
  const T = X.T, g = new T.Group();
  g.add(X.rbox(0.92, 0.6, 0.42, 0.07, "#15181e", { r: 0.5 }));
  const grip = X.rbox(0.24, 0.6, 0.52, 0.08, "#0d0f13", { r: 0.7 }); grip.position.set(-0.36, 0, 0.06); g.add(grip);
  const prism = X.rbox(0.36, 0.2, 0.36, 0.06, "#15181e", { r: 0.5 }); prism.position.set(0.04, 0.58, -0.02); g.add(prism);
  const shoe = X.box(0.2, 0.03, 0.2, "#9ca3af", { m: 0.8, r: 0.3 }); shoe.position.set(0.04, 0.78, -0.04); g.add(shoe);
  const dial = X.cyl(0.11, 0.11, 0.07, "#272b33", { seg: 16, r: 0.4 }); dial.position.set(0.32, 0.6, 0); g.add(dial);
  const btn = X.cyl(0.05, 0.05, 0.04, "#b91c1c", { seg: 12 }); btn.position.set(-0.36, 0.6, 0.18); g.add(btn);
  const lens = new T.Group(); lens.position.set(0.04, 0.3, 0.21); g.add(lens);
  const part = (r0, r1, len, z, c, o) => { const m = X.cyl(r0, r1, len, c, o); m.rotation.x = Math.PI / 2; m.position.z = z; lens.add(m); return m; };
  part(0.25, 0.25, 0.1, 0, "#1b1e25", { r: 0.4 }); part(0.23, 0.24, 0.3, 0.1, "#101216", { r: 0.75 }); part(0.245, 0.245, 0.05, 0.25, "#b91c1c", { r: 0.4 }); part(0.25, 0.23, 0.22, 0.4, "#15181e", { r: 0.5 });
  part(0.19, 0.19, 0.012, 0.615, "#27405e", { m: 0.3, r: 0.05, e: "#12365e", ei: 0.5, seg: 24 });
  const rec = new T.Mesh(new T.SphereGeometry(0.035, 8, 6), ledMat(X, "#ef4444", 0.2)); rec.position.set(0.36, 0.44, 0.215); g.add(rec);
  const back = new T.Object3D(); back.position.set(0.02, 0.28, -0.215); g.add(back);
  const vf = X.rbox(0.16, 0.1, 0.06, 0.02, "#0b0d11"); vf.position.set(0.04, 0.6, -0.22); g.add(vf);
  g.scale.setScalar(s);
  return { g, lens, rec, back };
}
// Студийн гэрлийн тулгуур: суурь + сунадаг гол + толгой (kind: soft | umb | spot | panel); head нь +z тийш гэрэлтэнэ
function lightStand(X, kind, colHex = "#fff3d6") {
  const T = X.T, g = new T.Group();
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.3; g.add(rod(X, 0.03, "#111827", { m: 0.6, r: 0.35 }, [0, 0.55, 0], [Math.cos(a) * 0.6, 0.02, Math.sin(a) * 0.6])); }
  const pole = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1, 10), X.mat("#6b7280", { m: 0.8, r: 0.3 })); pole.geometry.translate(0, 0.5, 0); g.add(pole);
  const head = new T.Group(); g.add(head);
  const em = new T.MeshStandardMaterial({ color: X.col("#f8fafc"), emissive: X.col(colHex), emissiveIntensity: 1, roughness: 0.6 });
  if (kind === "soft") {
    const sh = new T.Mesh(new T.CylinderGeometry(0.18, 0.78, 0.6, 4, 1, true), X.mat("#0b0d11", { r: 0.8, side: 2 })); sh.rotation.set(Math.PI / 2, Math.PI / 4, 0); sh.position.z = 0.3; head.add(sh);
    const face = new T.Mesh(new T.PlaneGeometry(1.08, 1.08), em); face.position.z = 0.6; head.add(face);
    const rim = X.box(1.14, 1.14, 0.04, "#0b0d11"); rim.position.set(0, -0.57, 0.575); head.add(rim);
  } else if (kind === "umb") {
    const dome = new T.Mesh(new T.SphereGeometry(0.75, 16, 8, 0, TAU, 0, Math.PI * 0.42), em); dome.material.side = T.DoubleSide; dome.rotation.x = -Math.PI / 2; dome.position.z = 0.55; head.add(dome);
    head.add(rod(X, 0.015, "#9ca3af", { m: 0.8 }, [0, 0, 0], [0, 0, -0.25])); const lamp = X.cyl(0.1, 0.12, 0.25, "#111827"); lamp.rotation.x = Math.PI / 2; lamp.position.z = 0.02; head.add(lamp);
  } else if (kind === "panel") {
    const b = X.box(1.0, 0.62, 0.08, "#0b0d11"); b.position.y = -0.31; head.add(b); const face = new T.Mesh(new T.PlaneGeometry(0.92, 0.54), em); face.position.z = 0.045; head.add(face);
  } else {
    const can = X.cyl(0.2, 0.16, 0.5, "#111827", { r: 0.5 }); can.rotation.x = Math.PI / 2; can.position.z = -0.1; head.add(can);
    const face = new T.Mesh(new T.CircleGeometry(0.19, 20), em); face.position.z = 0.405; head.add(face);
    [[0, 0.24, 0.3, 0.02, 0.42, -0.5, 0], [0, -0.24, 0.3, 0.02, 0.42, 0.5, 0]].forEach(([x, y, w, h, z, rx]) => { const d = X.box(0.42, 0.02, 0.26, "#0b0d11"); d.position.set(x, y, z + 0.1); d.rotation.x = rx; head.add(d); });
  }
  return { g, pole, head, em, setH(h) { pole.scale.y = h; head.position.y = h; } };
}

const M = {};

/* ============================================================================================
   1. color — Өнгөний онол
   ============================================================================================ */
M.color = (X) => {
  const T = X.T, D = mkMon(X, -5.3, -1.7, 0.42, { title: "Өнгөний самбар — дэлгэц" });
  /* ---- проекцийн дэлгэц (нийлбэр холилт) ---- */
  const SX = 4.3, SZ = -2.5, SW = 4.4, SH = 3.3, SY = 0.95;
  const sg = new T.Group(); X.add(sg, SX, 0, SZ);
  [-1, 1].forEach((s) => { const p = X.cyl(0.05, 0.05, SY + SH + 0.25, "#6b7280", { m: 0.8, r: 0.3, seg: 10 }); p.position.set(s * (SW / 2 + 0.16), 0, -0.05); sg.add(p); const f = X.box(0.2, 0.06, 1.2, "#111827"); f.position.set(s * (SW / 2 + 0.16), 0, -0.05); sg.add(f); });
  const fr = X.box(SW + 0.2, SH + 0.2, 0.06, "#0b0d11"); fr.position.set(0, SY - 0.1, -0.05); sg.add(fr);
  const AW = 220, AH = 165, acv = canvas(AW, AH), actx = acv.getContext("2d"), aimg = actx.createImageData(AW, AH);
  const scr = planeTex(X, SW, SH, acv, { basic: true }); scr.position.set(0, SY + SH / 2, 0); sg.add(scr); X.tag(scr, "Цагаан дэлгэц — RGB гэрлийн нийлбэр холилт");
  const AC = [[0.5, 0.37], [0.37, 0.62], [0.63, 0.62]], AR = 0.3 * AH;
  // ферм ба 3 прожектор
  const TZ = 1.1, TY = 4.75;
  [-1, 1].forEach((s) => X.add(X.cyl(0.06, 0.06, TY, "#374151", { m: 0.7, r: 0.35, seg: 10 }), SX + s * 2.7, 0, TZ));
  [-1, 1].forEach((s) => X.add(X.cyl(0.45, 0.5, 0.08, "#111827", { seg: 16 }), SX + s * 2.7, 0, TZ));
  const bar = X.cyl(0.06, 0.06, 5.6, "#374151", { m: 0.7, r: 0.35, seg: 10 }); bar.rotation.z = Math.PI / 2; X.add(bar, SX + 2.8, TY, TZ);
  const coneGeo = new T.ConeGeometry(1, 1, 28, 1, true); coneGeo.translate(0, -0.5, 0); coneGeo.rotateX(-Math.PI / 2);
  const SPC = ["#ff2a2a", "#22ff44", "#3355ff"], SPN = ["Улаан (R)", "Ногоон (G)", "Хөх (B)"];
  const spots = SPC.map((c, k) => {
    const pos = new T.Vector3(SX + (k - 1) * 1.5, TY - 0.45, TZ), tgt = new T.Vector3(SX + (AC[k][0] - 0.5) * SW, SY + (1 - AC[k][1]) * SH, SZ + 0.02);
    const fx = new T.Group(); fx.position.copy(pos); X.g.add(fx); fx.lookAt(tgt);
    const can = X.cyl(0.2, 0.26, 0.6, "#111827", { r: 0.45, seg: 18 }); can.rotation.x = Math.PI / 2; can.position.z = -0.3; fx.add(can);
    const lm = ledMat(X, c, 1.5), lens = new T.Mesh(new T.CircleGeometry(0.24, 20), lm); lens.position.z = 0.305; fx.add(lens);
    X.add(X.box(0.08, 0.45, 0.08, "#374151"), pos.x, pos.y, pos.z);
    const cm = new T.MeshBasicMaterial({ color: X.col(c), transparent: true, opacity: 0.1, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false });
    const cone = new T.Mesh(coneGeo, cm); cone.position.copy(pos); X.g.add(cone); cone.lookAt(tgt); const d = pos.distanceTo(tgt), rw = AR / AH * SH; cone.scale.set(rw, rw, d); cone.renderOrder = 5;
    X.tag(fx, "Прожектор — " + SPN[k]);
    return { lm, cm };
  });
  /* ---- гэрлийн ширээ (хасах холилт) ---- */
  const LX = 4.4, LZ = 1.7, LW = 3.0, LD = 2.0, lg = new T.Group(); X.add(lg, LX, 0, LZ);
  lg.add(X.rbox(LW + 0.4, 0.3, LD + 0.4, 0.06, "#1f2937", { r: 0.5 }));
  const BW = 210, BH = 140, bcv = canvas(BW, BH), bctx = bcv.getContext("2d"), bimg = bctx.createImageData(BW, BH);
  const tbl = planeTex(X, LW, LD, bcv, { basic: true }); tbl.rotation.x = -Math.PI / 2; tbl.position.y = 0.306; lg.add(tbl); X.tag(tbl, "Гэрлийн ширээ — CMY шүүлтүүрийн хасах холилт");
  const BC = [[0.5, 0.36], [0.37, 0.63], [0.63, 0.63]], BR = 0.31 * BH, FLC = ["#22d3ee", "#ec4899", "#fde047"], FLN = ["Циан (C)", "Мажента (M)", "Шар (Y)"];
  BC.forEach(([u, v], k) => { const r = BR / BH * LD, ring = new T.Mesh(new T.TorusGeometry(r, 0.035, 8, 40), X.mat(FLC[k], { r: 0.4, m: 0.2 })); ring.rotation.x = Math.PI / 2; ring.position.set((u - 0.5) * LW, 0.34, (v - 0.5) * LD); lg.add(ring);
    const a = [-Math.PI / 2, Math.PI * 0.85, Math.PI * 0.15][k], hd = X.box(0.14, 0.05, 0.5, FLC[k]); hd.position.set(ring.position.x + Math.cos(a) * (r + 0.22), 0.32, ring.position.z + Math.sin(a) * (r + 0.22)); hd.rotation.y = -a + Math.PI / 2; lg.add(hd); X.tag(ring, "Шүүлтүүр — " + FLN[k]); });
  /* ---- өнгөний дугуй ---- */
  const WX = -0.7, WZ = 0.7, wg = new T.Group(); X.add(wg, WX, 0, WZ);
  wg.add(X.cyl(0.95, 1.05, 0.12, "#111827", { r: 0.4 })); const post = X.cyl(0.08, 0.08, 1.5, "#6b7280", { m: 0.8, r: 0.3, seg: 10 }); post.position.y = 0.1; wg.add(post);
  const wh = new T.Group(); wh.position.set(0, 2.55, 0); wh.rotation.x = -0.42; wg.add(wh);
  const back = X.cyl(1.95, 1.95, 0.08, "#0b0d11", { seg: 48 }); back.rotation.x = Math.PI / 2; back.position.z = -0.085; wh.add(back);
  const secGeo = (r0, r1) => { const a0 = Math.PI / 2 - 14.2 * RAD, a1 = Math.PI / 2 + 14.2 * RAD, s = new T.Shape(); s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); return new T.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false, curveSegments: 6 }); };
  // Дугуйн өнгө тооцоолсон утгаараа харагдах ёстой тул гэрэлд үл хамаарах (unlit, tone mapping-гүй) материал
  const flatMat = (hex) => new T.MeshBasicMaterial({ color: X.col(hex), toneMapped: false });
  const gOut = secGeo(1.1, 1.82), gIn = secGeo(0.5, 1.04), inner = [];
  for (let i = 0; i < 12; i++) {
    const [r, g, b] = hsl2rgb(i * 30, 100, 50), o = new T.Mesh(gOut, flatMat(rgb2hex(r, g, b))); o.rotation.z = -i * 30 * RAD; wh.add(o);
    const im = flatMat(rgb2hex(r, g, b)), n = new T.Mesh(gIn, im); n.rotation.z = -i * 30 * RAD; wh.add(n); inner.push(im);
    const pickHue = () => { X.setParam("h", i * 30); upd(); X.step(2); };
    X.tag(o, `${HUEN[i]} · ${i * 30}° — дарж сонгох`, pickHue); X.tag(n, `${HUEN[i]} · ${i * 30}° (S, L-ийн нөлөөтэй)`, pickHue);
  }
  const hubM = flatMat("#ff0000"), hub = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 0.16, 28), hubM); hub.rotation.x = Math.PI / 2; hub.position.z = 0.08; wh.add(hub);
  const needle = new T.Group(); needle.position.z = 0.14; wh.add(needle);
  const nb = X.box(0.07, 1.45, 0.04, "#f8fafc", { r: 0.3 }); nb.position.y = 0.42; needle.add(nb); const tip = new T.Mesh(new T.ConeGeometry(0.11, 0.24, 4), X.mat("#f8fafc", { r: 0.3 })); tip.position.y = 1.94; needle.add(tip);
  const pins = [0, 1, 2, 3].map(() => { const p = new T.Group(); p.position.z = 0.12; wh.add(p); const ring = new T.Mesh(new T.TorusGeometry(0.2, 0.045, 8, 24), X.mat("#ffffff", { r: 0.3 })); ring.position.y = 1.46; p.add(ring); const m = flatMat("#ffffff"), dot = new T.Mesh(new T.SphereGeometry(0.15, 14, 10), m); dot.position.set(0, 1.46, 0.02); p.add(dot); return { p, m, a: 0 }; });
  X.label("Нийлбэр холилт (RGB гэрэл)", [SX, SY + SH + 0.75, SZ]); X.label("Хасах холилт (CMY шүүлтүүр)", [LX, 0.95, LZ - 0.9]); X.label("Өнгөний дугуй", [WX, 4.9, WZ - 0.6]);

  /* ---- тооцоо ---- */
  const HARM = { comp: ["Нэмэлт (эсрэг)", [0, 180]], ana: ["Зэргэлдээ", [-30, 0, 30]], tri: ["Гурвал", [0, 120, 240]], split: ["Салаалсан нэмэлт", [0, 150, 210]], sq: ["Дөрвөл (квадрат)", [0, 90, 180, 270]] };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const contrast = (a, b) => { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };
  let S = { rgb: [255, 0, 0], pal: [], txt: [255, 255, 255], cr: 1, add: [0, 0, 0], sub: [255, 255, 255] }, nAng = 0;
  function drawAdd() {
    const I = [X.p.r * 2.55, X.p.g * 2.55, X.p.b * 2.55], d = aimg.data, cx = AC.map(([u]) => u * AW), cy = AC.map(([, v]) => v * AH);
    for (let y = 0, k = 0; y < AH; y++) for (let x = 0; x < AW; x++, k += 4) { let r = 9, g = 9, b = 12;
      const f0 = clamp((AR - Math.hypot(x - cx[0], y - cy[0])) / 2.5, 0, 1), f1 = clamp((AR - Math.hypot(x - cx[1], y - cy[1])) / 2.5, 0, 1), f2 = clamp((AR - Math.hypot(x - cx[2], y - cy[2])) / 2.5, 0, 1);
      r += f0 * I[0]; g += f1 * I[1]; b += f2 * I[2]; d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = 255; }
    actx.putImageData(aimg, 0, 0); scr.refresh(); S.add = I.map(Math.round);
    spots.forEach((s, k) => { const v = [X.p.r, X.p.g, X.p.b][k] / 100; s.lm.emissiveIntensity = 0.05 + v * 2.2; s.cm.opacity = 0.14 * v; });
  }
  function drawSub() {
    const A = [X.p.c / 100, X.p.m / 100, X.p.y / 100], d = bimg.data, cx = BC.map(([u]) => u * BW), cy = BC.map(([, v]) => v * BH);
    for (let y = 0, k = 0; y < BH; y++) for (let x = 0; x < BW; x++, k += 4) {
      const f0 = clamp((BR - Math.hypot(x - cx[0], y - cy[0])) / 2, 0, 1), f1 = clamp((BR - Math.hypot(x - cx[1], y - cy[1])) / 2, 0, 1), f2 = clamp((BR - Math.hypot(x - cx[2], y - cy[2])) / 2, 0, 1);
      d[k] = 250 * (1 - A[0] * f0); d[k + 1] = 250 * (1 - A[1] * f1); d[k + 2] = 246 * (1 - A[2] * f2); d[k + 3] = 255; }
    bctx.putImageData(bimg, 0, 0); tbl.refresh(); S.sub = A.map((a) => Math.round(255 * (1 - a)));
  }
  function upd() {
    const p = X.p; S.rgb = hsl2rgb(p.h, p.s, p.l); const H = HARM[p.harm] || HARM.comp;
    S.pal = H[1].map((d) => { const h = ((p.h + d) % 360 + 360) % 360; return { h, rgb: hsl2rgb(h, p.s, p.l) }; });
    S.txt = p.txt === "white" ? [255, 255, 255] : p.txt === "black" ? [0, 0, 0] : p.txt === "comp" ? hsl2rgb(p.h + 180, p.s, p.l) : (contrast(S.rgb, [255, 255, 255]) >= contrast(S.rgb, [0, 0, 0]) ? [255, 255, 255] : [0, 0, 0]);
    S.cr = contrast(S.rgb, S.txt);
    inner.forEach((m, i) => m.color.copy(X.col(rgb2hex(...hsl2rgb(i * 30, p.s, p.l))))); hubM.color.copy(X.col(rgb2hex(...S.rgb)));
    pins.forEach((q, i) => { q.p.visible = i < S.pal.length; if (i < S.pal.length) { q.a = S.pal[i].h; q.m.color.copy(X.col(rgb2hex(...S.pal[i].rgb))); } });
    X.bars([["R", S.add[0], "#ef4444"], ["G", S.add[1], "#22c55e"], ["B", S.add[2], "#3b82f6"], ["R′", S.sub[0], "#f87171"], ["G′", S.sub[1], "#4ade80"], ["B′", S.sub[2], "#60a5fa"]]);
    D.dirty();
  }
  const cmyk = ([r, g, b]) => { const k = 1 - Math.max(r, g, b) / 255; if (k >= 0.999) return [0, 0, 0, 100]; return [(1 - r / 255 - k) / (1 - k), (1 - g / 255 - k) / (1 - k), (1 - b / 255 - k) / (1 - k), k].map((v) => Math.round(v * 100)); };
  const hslTxt = () => `${Math.round(X.p.h)}°, ${Math.round(X.p.s)}%, ${Math.round(X.p.l)}%`;
  D.draw = (c, W, H) => {
    const p = X.p, hex = rgb2hex(...S.rgb).toUpperCase(), tc = lum(S.rgb) > 0.45 ? "#0f172a" : "#ffffff";
    chrome(c, W, H, "Өнгөний самбар · HSL ↔ RGB ↔ HEX", hex);
    pnl(c, 16, 46, 300, 568, "Сонгосон өнгө");
    rr(c, 30, 76, 272, 170, 12); c.fillStyle = hex; c.fill(); tx(c, hex, 166, 150, { s: 40, w: 800, c: tc, a: "center", m: true }); tx(c, colName(...S.rgb), 166, 190, { s: 17, c: tc, a: "center" });
    const ck = cmyk(S.rgb);
    [["HEX", hex], ["RGB", S.rgb.join(", ")], ["HSL", hslTxt()], ["CMYK", ck.join(", ") + " %"], ["Гэрэлтэлт L", nf(lum(S.rgb), 3)]].forEach(([n, v], i) => { tx(c, n, 32, 280 + i * 38, { s: 15, c: "#94a3b8" }); tx(c, v, 300, 280 + i * 38, { s: 18, w: 700, a: "right", m: true }); });
    [["R", S.rgb[0], "#ef4444"], ["G", S.rgb[1], "#22c55e"], ["B", S.rgb[2], "#3b82f6"]].forEach(([n, v, cc], i) => { const y = 484 + i * 38; tx(c, n, 32, y, { s: 15, w: 700, c: cc }); rr(c, 56, y - 8, 200, 16, 8); c.fillStyle = "#1e293b"; c.fill(); rr(c, 56, y - 8, Math.max(16, 200 * v / 255), 16, 8); c.fillStyle = cc; c.fill(); tx(c, v, 300, y, { s: 15, a: "right", m: true }); });
    pnl(c, 332, 46, 372, 250, "Зохицол — " + (HARM[p.harm] || HARM.comp)[0]);
    const n = S.pal.length, sw = (344 - (n - 1) * 8) / n;
    S.pal.forEach((q, i) => { const x = 346 + i * (sw + 8), hx = rgb2hex(...q.rgb).toUpperCase(); rr(c, x, 78, sw, 130, 10); c.fillStyle = hx; c.fill(); tx(c, hx, x + sw / 2, 228, { s: n > 3 ? 14 : 16, w: 700, a: "center", m: true }); tx(c, Math.round(q.h) + "°", x + sw / 2, 252, { s: 14, c: "#94a3b8", a: "center" }); tx(c, HUEN[Math.round(q.h / 30) % 12], x + sw / 2, 276, { s: 13, c: "#94a3b8", a: "center" }); });
    pnl(c, 332, 308, 372, 306, "Холилт");
    const mixRow = (y, ttl, chips, res, note) => { tx(c, ttl, 346, y, { s: 14, c: "#94a3b8" }); chips.forEach(([cc, t], i) => { rr(c, 346 + i * 62, y + 14, 54, 40, 8); c.fillStyle = cc; c.fill(); tx(c, t, 373 + i * 62, y + 34, { s: 13, w: 700, c: "#0f172a", a: "center" }); });
      tx(c, "→", 544, y + 34, { s: 22, c: "#94a3b8", a: "center" }); rr(c, 562, y + 14, 128, 40, 8); c.fillStyle = rgb2hex(...res); c.fill(); c.strokeStyle = "#475569"; c.lineWidth = 1; c.stroke(); tx(c, rgb2hex(...res).toUpperCase(), 626, y + 34, { s: 14, w: 700, c: lum(res) > 0.45 ? "#0f172a" : "#fff", a: "center", m: true }); tx(c, note, 346, y + 74, { s: 14, c: "#cbd5e1" }); };
    mixRow(344, "Нийлбэр: гэрэл нэмэгдэнэ (R + G + B)", [[rgb2hex(S.add[0], 0, 0), "R " + Math.round(p.r)], [rgb2hex(0, S.add[1], 0), "G " + Math.round(p.g)], [rgb2hex(0, 0, S.add[2]), "B " + Math.round(p.b)]], S.add, "Дунд хэсэг: " + colName(...S.add) + " (" + S.add.join(", ") + ")");
    mixRow(456, "Хасах: шүүлтүүр гэрлийг шингээнэ (C · M · Y)", [[rgb2hex(S.sub[0], 255, 255), "C " + Math.round(p.c)], [rgb2hex(255, S.sub[1], 255), "M " + Math.round(p.m)], [rgb2hex(255, 255, S.sub[2]), "Y " + Math.round(p.y)]], S.sub, "Дунд хэсэг: " + colName(...S.sub) + " (" + S.sub.join(", ") + ")");
    tx(c, "R′ = 255·(1−C)   G′ = 255·(1−M)   B′ = 255·(1−Y)", 346, 590, { s: 13, c: "#64748b", m: true });
    pnl(c, 720, 46, 288, 568, "Тодосгогч (WCAG 2)");
    const th = rgb2hex(...S.txt); rr(c, 734, 78, 260, 190, 12); c.fillStyle = hex; c.fill(); tx(c, "Аа Бб", 864, 130, { s: 54, w: 800, c: th, a: "center" }); tx(c, "Энгийн текстийн жишээ", 864, 196, { s: 18, c: th, a: "center" }); tx(c, "жижиг бичвэр 12 pt", 864, 232, { s: 13, c: th, a: "center" });
    tx(c, nf(S.cr, 2) + " : 1", 864, 318, { s: 46, w: 800, a: "center", m: true, c: S.cr >= 4.5 ? "#86efac" : S.cr >= 3 ? "#fde68a" : "#fca5a5" });
    tx(c, "(L₁ + 0.05) / (L₂ + 0.05)", 864, 360, { s: 14, c: "#94a3b8", a: "center", m: true });
    badge(c, 734, 392, 260, "AA — том текст ≥ 3 : 1", S.cr >= 3); badge(c, 734, 432, 260, "AA — энгийн текст ≥ 4.5 : 1", S.cr >= 4.5); badge(c, 734, 472, 260, "AAA — энгийн текст ≥ 7 : 1", S.cr >= 7);
    tx(c, "Дэвсгэр L = " + nf(lum(S.rgb), 3), 734, 530, { s: 14, c: "#94a3b8" }); tx(c, "Текст L = " + nf(lum(S.txt), 3) + "  " + th.toUpperCase(), 734, 556, { s: 14, c: "#94a3b8" });
    tx(c, S.cr >= 4.5 ? "Уншихад хангалттай" : "Тодосгогч сул — өнгөө солино уу", 734, 590, { s: 14, w: 700, c: S.cr >= 4.5 ? "#86efac" : "#fca5a5" });
  };
  const wcag = () => S.cr >= 7 ? "AAA" : S.cr >= 4.5 ? "AA" : S.cr >= 3 ? "AA (том)" : "тэнцээгүй";
  return {
    title: "Өнгөний онол: холилт, зохицол, тодосгогч",
    goal: "RGB гэрлийн <b>нийлбэр</b> ба CMY шүүлтүүрийн <b>хасах</b> холилтыг харьцуулж, өнгөний дугуйгаас зохицсон палитр сонгон, текст–дэвсгэрийн тодосгогчийг WCAG томьёогоор шалгана.",
    kit: ["RGB гурван прожектор, цагаан дэлгэц", "Гэрлийн ширээ, C / M / Y шүүлтүүр", "12 хэсэгтэй өнгөний дугуй (заагч, зохицлын тэмдэг)", "Өнгө хэмжих програмтай компьютер"],
    theory: "<b>Нийлбэр холилт</b> (гэрэл): R + G = шар, G + B = циан, R + B = мажента, R + G + B = цагаан.<br><b>Хасах холилт</b> (будаг, шүүлтүүр): циан нь улааныг, мажента нь ногооныг, шар нь хөхийг шингээнэ: R′ = 255·(1 − C), G′ = 255·(1 − M), B′ = 255·(1 − Y); C + M + Y = хар.<br><b>HSL → RGB</b>: a = S·min(L, 1 − L), f(n) = L − a·max(−1, min(k − 3, 9 − k, 1)), k = (n + H/30) mod 12; R = f(0), G = f(8), B = f(4).<br><b>Зохицол</b>: нэмэлт H + 180°, зэргэлдээ H ± 30°, гурвал H + 120°, + 240°, салаалсан нэмэлт H + 150°, + 210°.<br><b>Тодосгогч</b>: L = 0.2126·R + 0.7152·G + 0.0722·B (шугаман утгаар), харьцаа = (L<sub>цайвар</sub> + 0.05) / (L<sub>бараан</sub> + 0.05); AA ≥ 4.5 : 1, AAA ≥ 7 : 1.",
    safety: "Прожекторын гэрлийг нүд рүү шууд бүү чиглүүл. Халсан гэрлийн толгойд гар бүү хүр. Харанхуй студид кабельд бүдрэхээс болгоомжил.",
    steps: ["R, G, B гэрлийн хүчийг өөрчилж давхцсан хэсгийн өнгийг ажигла (R + G = ?)", "C, M, Y шүүлтүүрийн нягтыг өөрчилж хасах холилтыг харьцуул", "Өнгөний дугуйн хэсгийг дарж эсвэл H, S, L гулсуураар өнгө сонго", "Зохицлын төрлийг сольж палитраа «Палитр бүртгэх» товчоор хүснэгтэд нэм", "Текстийн өнгийг сольж тодосгогч AA (≥ 4.5 : 1) шаардлага хангах эсэхийг шалга", "«Гэрлээр гаргах» товчоор сонгосон өнгөө RGB прожектор, CMY шүүлтүүрээр гарга"],
    params: [
      { k: "r", n: "Улаан гэрэл R", u: "%", min: 0, max: 100, step: 1, v: 100 }, { k: "g", n: "Ногоон гэрэл G", u: "%", min: 0, max: 100, step: 1, v: 100 }, { k: "b", n: "Хөх гэрэл B", u: "%", min: 0, max: 100, step: 1, v: 100 },
      { k: "c", n: "Циан шүүлтүүр C", u: "%", min: 0, max: 100, step: 1, v: 100 }, { k: "m", n: "Мажента шүүлтүүр M", u: "%", min: 0, max: 100, step: 1, v: 100 }, { k: "y", n: "Шар шүүлтүүр Y", u: "%", min: 0, max: 100, step: 1, v: 100 },
      { k: "h", n: "Өнгөний тон H", u: "°", min: 0, max: 359, step: 1, v: 210 }, { k: "s", n: "Ханалт S", u: "%", min: 0, max: 100, step: 1, v: 80 }, { k: "l", n: "Цайвар байдал L", u: "%", min: 5, max: 95, step: 1, v: 45 },
      { k: "harm", n: "Зохицол", opts: Object.entries(HARM).map(([k, v]) => [k, v[0]]), v: "comp" },
      { k: "txt", n: "Текстийн өнгө", opts: [["white", "Цагаан"], ["black", "Хар"], ["comp", "Нэмэлт өнгө"], ["auto", "Автомат (хар/цагаан)"]], v: "white" },
    ],
    actions: [{ k: "rec", n: "Палитр бүртгэх", icon: "check", pri: true }, { k: "apply", n: "Гэрлээр гаргах", icon: "zap" }],
    chart: { x: "Нийлбэр (R G B)  ·  Хасах (R′ G′ B′)", y: "Утга (0–255)", yr: [0, 255] },
    cols: ["Зохицол", "Өнгөнүүд (HEX)", "HSL", "Тодосгогч", "WCAG"],
    view: { pos: [-0.4, 7.4, 15.9], target: [-0.4, 1.9, -0.2] },
    reset() { nAng = X.p.h; drawAdd(); drawSub(); upd(); X.result(null); },
    onParam(k) {
      if (k === "r" || k === "g" || k === "b") { drawAdd(); X.step(0); } else if (k === "c" || k === "m" || k === "y") { drawSub(); X.step(1); } else if (k === "h" || k === "s" || k === "l") X.step(2); else if (k === "txt") X.step(4);
      upd();
    },
    onAction(k) {
      if (k === "rec") { X.row([(HARM[X.p.harm] || HARM.comp)[0], S.pal.map((q) => rgb2hex(...q.rgb).toUpperCase()).join(" "), hslTxt(), nf(S.cr, 2) + " : 1", wcag()]); X.step(3);
        X.result(`Палитр: <b>${S.pal.map((q) => rgb2hex(...q.rgb).toUpperCase()).join(", ")}</b>. Текст–дэвсгэрийн тодосгогч <b>${nf(S.cr, 2)} : 1</b> — ${S.cr >= 4.5 ? "WCAG AA шаардлага хангана." : "WCAG AA (4.5 : 1)-д хүрэхгүй; L-ийг өөрчил эсвэл текстийн өнгөө соль."}`); }
      if (k === "apply") { const [r, g, b] = S.rgb; [["r", r], ["g", g], ["b", b]].forEach(([q, v]) => X.setParam(q, Math.round(v / 2.55))); [["c", r], ["m", g], ["y", b]].forEach(([q, v]) => X.setParam(q, Math.round(100 - v / 2.55)));
        drawAdd(); drawSub(); upd(); X.step(5);
        X.result(`${rgb2hex(r, g, b).toUpperCase()} өнгийг гэрлээр: R ${X.p.r}% + G ${X.p.g}% + B ${X.p.b}%; шүүлтүүрээр: C ${X.p.c}%, M ${X.p.m}%, Y ${X.p.y}% (C = 100 − R г.м). Хоёр арга ижил өнгө өгч байгааг дэлгэц ба гэрлийн ширээний дунд хэсгээс харьцуул.`); }
    },
    tick(dt) {
      let d = ((X.p.h - nAng + 540) % 360) - 180; nAng += d * Math.min(1, dt * 8); needle.rotation.z = -nAng * RAD;
      pins.forEach((q) => { if (!q.p.visible) return; const cur = -q.p.rotation.z / RAD, dd = ((q.a - cur + 540) % 360) - 180; q.p.rotation.z = -(cur + dd * Math.min(1, dt * 8)) * RAD; });
      D.tick(dt);
    },
    read: () => [["HEX", rgb2hex(...S.rgb).toUpperCase()], ["RGB", S.rgb.join(",")], ["Гэрлийн холимог", rgb2hex(...S.add).toUpperCase()], ["Шүүлтүүрийн холимог", rgb2hex(...S.sub).toUpperCase()], ["Тодосгогч", nf(S.cr, 2), ": 1"], ["WCAG", wcag()]],
    snap: () => ({ v: 1 }),
    load() { drawAdd(); drawSub(); upd(); },
  };
};

/* ============================================================================================
   2. vector — Вектор зураг
   ============================================================================================ */
M.vector = (X) => {
  const T = X.T, D = mkMon(X, -3.9, -1.6, 0.3, { w: 6.0, h: 3.7, title: "Вектор засварлагч — дэлгэц" });
  const PRE = {
    free: { n: "Нэг муруй", h: [30, 10, 70, 10], col: null }, s: { n: "S үсэг", h: [40, 5, 22, 38], col: null }, leaf: { n: "Навч", h: [15, 35, 55, 12], col: "#22c55e" },
    heart: { n: "Зүрх", h: [50, 12, 20, 8], col: "#ef4444" }, logo: { n: "Лого (дугуй + дөрвөлжин)", h: [30, 10, 70, 10], col: "#2563eb" },
  };
  const OPS = { union: ["Нэгтгэх (A ∪ B)", "source-over"], sub: ["Хасах (A − B)", "destination-out"], inter: ["Огтлолцол (A ∩ B)", "source-in"], xor: ["Ялгавар (A ⊕ B)", "xor"] };
  const KAP = 0.5522847;
  const circle = (cx, cy, r) => { const k = r * KAP; return { closed: true, segs: [[[cx + r, cy], [cx + r, cy + k], [cx + k, cy + r], [cx, cy + r]], [[cx, cy + r], [cx - k, cy + r], [cx - r, cy + k], [cx - r, cy]], [[cx - r, cy], [cx - r, cy - k], [cx - k, cy - r], [cx, cy - r]], [[cx, cy - r], [cx + k, cy - r], [cx + r, cy - k], [cx + r, cy]]] }; };
  const ln = (a, b) => [a, [lerp(a[0], b[0], 1 / 3), lerp(a[1], b[1], 1 / 3)], [lerp(a[0], b[0], 2 / 3), lerp(a[1], b[1], 2 / 3)], b];
  const rrect = (cx, cy, w, h, r) => { const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, k = r * (1 - KAP); return { closed: true, segs: [
    ln([x0 + r, y0], [x1 - r, y0]), [[x1 - r, y0], [x1 - k, y0], [x1, y0 + k], [x1, y0 + r]], ln([x1, y0 + r], [x1, y1 - r]), [[x1, y1 - r], [x1, y1 - k], [x1 - k, y1], [x1 - r, y1]],
    ln([x1 - r, y1], [x0 + r, y1]), [[x0 + r, y1], [x0 + k, y1], [x0, y1 - k], [x0, y1 - r]], ln([x0, y1 - r], [x0, y0 + r]), [[x0, y0 + r], [x0, y0 + k], [x0 + k, y0], [x0 + r, y0]]] }; };
  let P = { subs: [], logo: false, col: null }, G = { len: 0, nodes: 0, handles: 0, svg: "", svgB: 0, rasB: 0, area: NaN, B: [50, 50], seg: null, u: 0 }, play = false, tAnim = 0, penP = null;
  function build() {
    const p = X.p, c1 = [p.c1x, p.c1y], c2 = [p.c2x, p.c2y], k = p.pre;
    if (k === "logo") P = { logo: true, col: PRE.logo.col, subs: [circle(36, 50, 25), rrect(46 + p.off, 50, 40, 40, 9)] };
    else if (k === "s") P = { subs: [{ closed: false, segs: [[[72, 20], c1, c2, [50, 50]], [[50, 50], [78, 62], [60, 95], [28, 80]]] }] };
    else if (k === "leaf") P = { col: PRE.leaf.col, subs: [{ closed: true, segs: [[[15, 85], c1, c2, [88, 12]], [[88, 12], [88, 55], [60, 85], [15, 85]]] }] };
    else if (k === "heart") P = { col: PRE.heart.col, subs: [{ closed: true, segs: [[[50, 30], c1, c2, [12, 30]], [[12, 30], [5, 52], [35, 68], [50, 88]], [[50, 88], [65, 68], [95, 52], [88, 30]], [[88, 30], [80, 8], [50, 12], [50, 30]]] }] };
    else P = { subs: [{ closed: false, segs: [[[10, 70], c1, c2, [90, 70]]] }] };
    measure();
  }
  const bez = (s, u) => { const v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, d = u * u * u; return [a * s[0][0] + b * s[1][0] + c * s[2][0] + d * s[3][0], a * s[0][1] + b * s[1][1] + c * s[2][1] + d * s[3][1]]; };
  const allSegs = () => P.subs.flatMap((s) => s.segs);
  const r1 = (v) => +v.toFixed(1);
  const dOf = (sub) => `M${r1(sub.segs[0][0][0])} ${r1(sub.segs[0][0][1])}` + sub.segs.map((s) => `C${r1(s[1][0])} ${r1(s[1][1])} ${r1(s[2][0])} ${r1(s[2][1])} ${r1(s[3][0])} ${r1(s[3][1])}`).join("") + (sub.closed ? "Z" : "");
  const acv = canvas(200, 200), actx = acv.getContext("2d", { willReadFrequently: true });
  // Логоны SVG: булийн үйлдэл бүрийг SVG-ийн өөрийн хэрэгслээр (A ∪ B — хоёр зам, A − B — маск, A ∩ B — clipPath, A ⊕ B — evenodd)
  function logoSvg() {
    const a = dOf(P.subs[0]), b = dOf(P.subs[1]), c = P.col, op = X.p.op;
    if (op === "union") return `<g fill="${c}"><path d="${a}"/><path d="${b}"/></g>`;
    if (op === "inter") return `<clipPath id="b"><path d="${b}"/></clipPath><path d="${a}" fill="${c}" clip-path="url(#b)"/>`;
    if (op === "xor") return `<path d="${a}${b}" fill="${c}" fill-rule="evenodd"/>`;
    return `<mask id="b"><rect width="100" height="100" fill="#fff"/><path d="${b}"/></mask><path d="${a}" fill="${c}" mask="url(#b)"/>`;
  }
  function measure() {
    const segs = allSegs(); let len = 0;
    for (const s of segs) { let q = s[0]; for (let i = 1; i <= 64; i++) { const b = bez(s, i / 64); len += Math.hypot(b[0] - q[0], b[1] - q[1]); q = b; } }
    G.len = len; G.nodes = P.subs.reduce((n, s) => n + s.segs.length + (s.closed ? 0 : 1), 0); G.handles = segs.length * 2;
    G.svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` + (P.logo ? logoSvg() : `<path d="${P.subs.map(dOf).join("")}" fill="${P.col || "none"}" stroke="#0f172a" stroke-width="5"/>`) + `</svg>`;
    G.svgB = G.svg.length; G.rasB = X.p.res * X.p.res * 3 + 54;
    if (P.logo || P.subs[0].closed) { actx.clearRect(0, 0, 200, 200); art(actx, 2, 0, 0, true); const d = actx.getImageData(0, 0, 200, 200).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 127) n++; G.area = n / 4; } else G.area = NaN;
    const need = (z) => (X.p.res * z) ** 2 * 3 + 54;
    X.plotSet(0, [1, 2, 4, 8, 16, 32].map((z) => [z, G.svgB])); X.plotSet(1, [1, 2, 3, 4, 6, 8, 12, 16, 24, 32].map((z) => [z, need(z)])); X.chartCfg({ lines: [{ x: X.p.zoom, n: "×" + X.p.zoom, c: "#7c3aed" }] });
    locate();
  }
  function locate() { const segs = allSegs(), n = segs.length, t = clamp(X.p.t, 0, 1), i = Math.min(n - 1, Math.floor(t * n)), u = clamp(t * n - i, 0, 1); G.seg = segs[i]; G.u = u; G.si = i; G.B = bez(segs[i], u); }
  const pathOf = (c, sub, sc, ox, oy) => { const X_ = (v) => v * sc + ox, Y_ = (v) => v * sc + oy; c.moveTo(X_(sub.segs[0][0][0]), Y_(sub.segs[0][0][1])); for (const s of sub.segs) c.bezierCurveTo(X_(s[1][0]), Y_(s[1][1]), X_(s[2][0]), Y_(s[2][1]), X_(s[3][0]), Y_(s[3][1])); if (sub.closed) c.closePath(); };
  // Зургийг (тунгалаг дэвсгэр дээр) зурна: sc — масштаб, ox/oy — шилжилт; fillOnly — талбай хэмжихэд
  function art(c, sc, ox, oy, fillOnly) {
    c.save(); c.lineJoin = "round"; c.lineCap = "round";
    if (P.logo) { c.fillStyle = P.col; c.beginPath(); pathOf(c, P.subs[0], sc, ox, oy); c.fill(); c.globalCompositeOperation = (OPS[X.p.op] || OPS.union)[1]; c.beginPath(); pathOf(c, P.subs[1], sc, ox, oy); c.fill(); }
    else { c.beginPath(); P.subs.forEach((s) => pathOf(c, s, sc, ox, oy)); if (P.col) { c.fillStyle = P.col; c.fill(); } if (!fillOnly) { c.strokeStyle = P.col ? "#0f172a" : "#0f172a"; c.lineWidth = 5 * sc; c.stroke(); } }
    c.restore();
  }
  // Логоны composite үйлдэл зөвхөн хоосон (тунгалаг) канвас дээр зөв ажиллана: тусдаа канваст зурж, (x, y, w, h) хэсэгт нь буулгана
  const ocv = canvas(360, 360), octx = ocv.getContext("2d");
  function artIn(c, x, y, w, h, sc, ox, oy) { if (!P.logo) { art(c, sc, ox, oy); return; } octx.clearRect(0, 0, w, h); art(octx, sc, ox - x, oy - y); c.drawImage(ocv, 0, 0, w, h, x, y, w, h); }
  /* ---- 3D: үзэгт самбар, үзэг, хэвлэл ---- */
  const TX = 1.6, TZ = 1.0, TW = 3.9, TD = 2.8, tg = new T.Group(); X.add(tg, TX, 0, TZ, 0.12);
  tg.add(X.rbox(TW + 0.5, 0.14, TD + 0.5, 0.06, "#1f2430", { r: 0.5 }));
  const tcv = canvas(512, Math.round(512 * TD / TW)), tctx = tcv.getContext("2d"), tpl = planeTex(X, TW, TD, tcv, { basic: true }); tpl.rotation.x = -Math.PI / 2; tpl.position.y = 0.146; tg.add(tpl);
  [0, 1, 2, 3].forEach((i) => { const b = X.cyl(0.07, 0.07, 0.03, "#4b5563", { seg: 12 }); b.position.set(-TW / 2 - 0.12, 0.14, -0.7 + i * 0.45); tg.add(b); });
  X.tag(tg, "Үзэгт самбар — зангилаа ба удирдах цэгүүд");
  const pen = new T.Group(); X.g.add(pen); const pb = new T.Group(); pb.rotation.set(0.35, 0, -0.5); pen.add(pb);
  const nibm = new T.Mesh(new T.ConeGeometry(0.045, 0.2, 10), X.mat("#9ca3af", { m: 0.7, r: 0.3 })); nibm.rotation.x = Math.PI; nibm.position.y = 0.1; pb.add(nibm);
  const pbody = X.cyl(0.05, 0.045, 1.35, "#111827", { r: 0.4, seg: 12 }); pbody.position.y = 0.2; pb.add(pbody); const pbtn = X.box(0.03, 0.2, 0.05, "#38bdf8"); pbtn.position.set(0.045, 0.45, 0); pb.add(pbtn);
  X.tag(pen, "Цахим үзэг — муруйн B(t) цэгийг заана");
  const TS = TD * 300 / tcv.height, toWorld = (b) => { const lx = (b[0] - 50) / 100 * TS, lz = (b[1] - 50) / 100 * TS, cs = Math.cos(0.12), sn = Math.sin(0.12); return [TX + lx * cs + lz * sn, 0.15, TZ - lx * sn + lz * cs]; };
  // хэвлэсэн хоёр хувилбар (тавиур дээр)
  const eg = new T.Group(); X.add(eg, 5.6, 0, -1.3, -0.45); eg.add(X.box(2.9, 0.08, 0.7, "#374151")); const eb = X.box(2.9, 1.7, 0.06, "#e5e7eb", { r: 0.8 }); eb.position.set(0, 0.08, -0.2); eb.rotation.x = -0.2; eg.add(eb);
  const lip = X.box(2.9, 0.07, 0.1, "#374151"); lip.position.set(0, 0.08, -0.12); eg.add(lip); // хэвлэл тулах ирмэг
  // хэвлэл самбарын нүүрэн дээр (самбарын дагуу 0.745 өндөрт, нүүрнээс 0.008), доод ирмэг нь тулах ирмэг дээр
  const pcv = canvas(512, 256), pctx = pcv.getContext("2d"), ppl = planeTex(X, 2.7, 1.35, pcv, { basic: true }); ppl.position.set(0, 0.818, -0.311); ppl.rotation.x = -0.2; eg.add(ppl); X.tag(eg, "Хэвлэсэн зураг: зүүн — вектор, баруун — растр");
  // өнгөний хуудас, шугам
  [0, 1, 2, 3, 4].forEach((i) => { const sw = X.box(0.34, 0.02, 1.1, ["#ef4444", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7"][i]); X.add(sw, -2.6 + i * 0.1, 0.005 * i, 2.0 + i * 0.02, 0.5 - i * 0.22); });
  X.add(X.box(2.6, 0.03, 0.3, "#fde68a", { r: 0.4 }), 5.4, 0, 2.3, -0.2);
  X.label("Үзэгт самбар", [TX, 0.9, TZ - 1.6]); X.label("Вектор / растр хэвлэл", [5.6, 2.2, -1.5]);
  let rcv = canvas(32, 32), rctx = rcv.getContext("2d"); const vcv = canvas(290, 290), vctx = vcv.getContext("2d");
  function raster() { const n = X.p.res; if (rcv.width !== n) { rcv.width = rcv.height = n; } rctx.clearRect(0, 0, n, n); art(rctx, n / 100, 0, 0); }
  function drawHandles(c, sc, ox, oy, full) {
    const X_ = (v) => v * sc + ox, Y_ = (v) => v * sc + oy, e = P.logo ? null : P.subs[0].segs[0];
    for (const s of allSegs()) { line(c, X_(s[0][0]), Y_(s[0][1]), X_(s[1][0]), Y_(s[1][1]), s === e ? "#38bdf8" : "#64748b", 1.5); line(c, X_(s[3][0]), Y_(s[3][1]), X_(s[2][0]), Y_(s[2][1]), s === e ? "#38bdf8" : "#64748b", 1.5);
      [s[1], s[2]].forEach((q) => { c.beginPath(); c.arc(X_(q[0]), Y_(q[1]), s === e ? 5.5 : 3.5, 0, TAU); c.fillStyle = s === e ? "#38bdf8" : "#94a3b8"; c.fill(); });
      [s[0], s[3]].forEach((q) => { c.fillStyle = "#f8fafc"; c.fillRect(X_(q[0]) - 4.5, Y_(q[1]) - 4.5, 9, 9); c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; c.strokeRect(X_(q[0]) - 4.5, Y_(q[1]) - 4.5, 9, 9); }); }
    if (!full) return;
    // де Кастельжогийн байгуулалт
    const s = G.seg, u = G.u, lp = (a, b) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)], q0 = lp(s[0], s[1]), q1 = lp(s[1], s[2]), q2 = lp(s[2], s[3]), r0 = lp(q0, q1), r1_ = lp(q1, q2), b = lp(r0, r1_);
    line(c, X_(s[1][0]), Y_(s[1][1]), X_(s[2][0]), Y_(s[2][1]), "#475569", 1.5, [5, 4]);
    line(c, X_(q0[0]), Y_(q0[1]), X_(q1[0]), Y_(q1[1]), "#f59e0b", 2); line(c, X_(q1[0]), Y_(q1[1]), X_(q2[0]), Y_(q2[1]), "#f59e0b", 2); line(c, X_(r0[0]), Y_(r0[1]), X_(r1_[0]), Y_(r1_[1]), "#a855f7", 2.5);
    [[q0, "#f59e0b"], [q1, "#f59e0b"], [q2, "#f59e0b"], [r0, "#a855f7"], [r1_, "#a855f7"]].forEach(([q, cc]) => { c.beginPath(); c.arc(X_(q[0]), Y_(q[1]), 4.5, 0, TAU); c.fillStyle = cc; c.fill(); });
    c.beginPath(); c.arc(X_(b[0]), Y_(b[1]), 7, 0, TAU); c.fillStyle = "#e11d48"; c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke();
    [["P₀", s[0]], ["P₁", s[1]], ["P₂", s[2]], ["P₃", s[3]]].forEach(([n, q]) => tx(c, n, X_(q[0]) + 9, Y_(q[1]) - 11, { s: 14, w: 700, c: "#cbd5e1" }));
    tx(c, "B(t)", X_(b[0]) + 11, Y_(b[1]) + 14, { s: 14, w: 700, c: "#fda4af" });
  }
  function drawTablet() {
    const c = tctx, W = tcv.width, H = tcv.height, sc = 3, ox = (W - 300) / 2, oy = (H - 300) / 2;
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.strokeStyle = "#16233d"; c.lineWidth = 1; for (let x = ox % 30; x < W; x += 30) line(c, x, 0, x, H, "#16233d"); for (let y = oy % 30; y < H; y += 30) line(c, 0, y, W, y, "#16233d");
    c.fillStyle = "#f8fafc"; c.fillRect(ox, oy, 300, 300); artIn(c, ox, oy, 300, 300, sc, ox, oy); drawHandles(c, sc, ox, oy, false);
    c.beginPath(); c.arc(G.B[0] * sc + ox, G.B[1] * sc + oy, 7, 0, TAU); c.fillStyle = "#e11d48"; c.fill(); tpl.refresh();
  }
  function drawPrint() {
    const c = pctx, z = X.p.zoom; c.fillStyle = "#ffffff"; c.fillRect(0, 0, 512, 256);
    c.save(); c.beginPath(); c.rect(8, 8, 240, 240); c.clip(); artIn(c, 8, 8, 240, 240, 2.4 * z, 128 - G.B[0] * 2.4 * z, 128 - G.B[1] * 2.4 * z); c.restore();
    c.save(); c.beginPath(); c.rect(264, 8, 240, 240); c.clip(); c.imageSmoothingEnabled = false; c.translate(384, 128); const k = 240 * z / X.p.res; c.scale(k, k); c.drawImage(rcv, -G.B[0] * X.p.res / 100, -G.B[1] * X.p.res / 100); c.restore();
    c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.strokeRect(8, 8, 240, 240); c.strokeRect(264, 8, 240, 240); ppl.refresh();
  }
  D.draw = (c, W, H) => {
    const p = X.p, z = p.zoom;
    chrome(c, W, H, "Вектор засварлагч · куб Безье муруй", `t = ${nf(p.t, 2)} · ×${z}`);
    pnl(c, 16, 46, 400, H - 62, "Байгуулалт (де Кастельжо)", PRE[p.pre].n);
    const sc = 3.5, ox = 41, oy = 80; c.fillStyle = "#f8fafc"; rr(c, ox, oy, 350, 350, 6); c.fill();
    c.save(); c.beginPath(); c.rect(ox, oy, 350, 350); c.clip(); for (let i = 1; i < 10; i++) { line(c, ox + i * 35, oy, ox + i * 35, oy + 350, "#e2e8f0"); line(c, ox, oy + i * 35, ox + 350, oy + i * 35, "#e2e8f0"); }
    c.globalAlpha = 0.55; artIn(c, ox, oy, 350, 350, sc, ox, oy); c.globalAlpha = 1; drawHandles(c, sc, ox, oy, true); c.restore();
    const yb = oy + 372; [["Зангилаа / удирдах цэг", `${G.nodes} / ${G.handles}`], ["Замын урт (тоон интеграл)", nf(G.len, 1) + " нэгж"], ["Битүү талбай", isFinite(G.area) ? nf(G.area, 0) + " нэгж²" : "— (задгай зам)"], ["B(t) цэг", `(${nf(G.B[0], 1)}, ${nf(G.B[1], 1)})`]].forEach(([n, v], i) => { tx(c, n, 32, yb + i * 31, { s: 15, c: "#94a3b8" }); tx(c, v, 400, yb + i * 31, { s: 16, w: 700, a: "right", m: true }); });
    const px = 432, py = 78, ps = 280;
    pnl(c, px - 12, 46, ps + 24, 346, "Вектор ×" + z, "хурц"); pnl(c, px + ps + 20, 46, ps + 24, 346, "Растр ×" + z, `${p.res}×${p.res} px`);
    c.fillStyle = "#fff"; c.fillRect(px, py, ps, ps); c.fillRect(px + ps + 32, py, ps, ps);
    vctx.clearRect(0, 0, 290, 290); art(vctx, ps / 100 * z, ps / 2 - G.B[0] * ps / 100 * z, ps / 2 - G.B[1] * ps / 100 * z); c.drawImage(vcv, 0, 0, ps, ps, px, py, ps, ps);
    c.save(); c.beginPath(); c.rect(px + ps + 32, py, ps, ps); c.clip(); c.imageSmoothingEnabled = false; c.translate(px + ps + 32 + ps / 2, py + ps / 2); const k = ps * z / p.res; c.scale(k, k); c.drawImage(rcv, -G.B[0] * p.res / 100, -G.B[1] * p.res / 100); c.restore();
    tx(c, `1 пиксел = ${nf(ps * z / p.res, 1)} дэлгэцийн цэг`, px + ps + 32 + ps / 2, py + ps + 18, { s: 13, c: "#94a3b8", a: "center" }); tx(c, "томьёогоор дахин тооцож зурна", px + ps / 2, py + ps + 18, { s: 13, c: "#94a3b8", a: "center" });
    pnl(c, px - 12, 404, 2 * ps + 56, H - 420, "Файлын хэмжээ", "SVG ба BMP 24 бит");
    const need = (p.res * z) ** 2 * 3 + 54, mx = Math.log10(Math.max(need, 1e4)), bw = (v) => clamp(Math.log10(Math.max(v, 10)) / mx, 0.02, 1) * 370;
    [["Вектор (SVG текст)", G.svgB, "#22c55e"], [`Растр ${p.res}² px`, G.rasB, "#f59e0b"], [`Растр ×${z}-д хурц байх`, need, "#e11d48"]].forEach(([n, v, cc], i) => { const y = 448 + i * 34; tx(c, n, px, y, { s: 14, c: "#cbd5e1" }); rr(c, px + 190, y - 9, bw(v), 18, 6); c.fillStyle = cc; c.fill(); tx(c, v < 1e4 ? v + " Б" : v < 1e6 ? nf(v / 1024, 1) + " КБ" : nf(v / 1048576, 1) + " МБ", px + 2 * ps + 30, y, { s: 15, w: 700, a: "right", m: true }); });
    c.save(); c.beginPath(); c.rect(px, 548, 2 * ps + 30, 60); c.clip(); const code = G.svg.replace(/^<svg[^>]*>/, ""); tx(c, code.slice(0, 68), px, 562, { s: 13, c: "#7dd3fc", m: true }); tx(c, code.slice(68, 136) + (code.length > 136 ? "…" : ""), px, 584, { s: 13, c: "#7dd3fc", m: true }); c.restore();
  };
  function refresh(geom) { if (geom) { build(); raster(); } else locate(); drawTablet(); drawPrint(); D.dirty(); }
  return {
    title: "Вектор зураг: Безье муруй ба лого",
    goal: "Куб Безье муруйг зангилаа ба удирдах цэгээр байгуулж, <b>де Кастельжогийн алгоритмаар</b> B(t) цэгийг олох, вектор зураг томруулахад хурц хэвээр, растр зураг пикселжихийг харьцуулах, энгийн дүрсүүдийг булийн үйлдлээр нэгтгэн лого бүтээх.",
    kit: ["Үзэгт самбар (pen display), цахим үзэг", "Вектор засварлагчтай компьютер", "Вектор ба растр хэвлэлийн дээж", "Өнгөний хуудас, шугам"],
    theory: "<b>Куб Безье</b>: B(t) = (1−t)³P₀ + 3(1−t)²t·P₁ + 3(1−t)t²·P₂ + t³P₃, 0 ≤ t ≤ 1. P₀, P₃ — зангилаа; P₁, P₂ — удирдах цэг (муруй тэдгээр рүү «татагдана»).<br><b>Де Кастельжо</b>: Q<sub>i</sub> = (1−t)P<sub>i</sub> + t·P<sub>i+1</sub>, R<sub>i</sub> = (1−t)Q<sub>i</sub> + t·Q<sub>i+1</sub>, B = (1−t)R₀ + t·R₁.<br><b>Урт</b>: L ≈ Σ|B(t<sub>i+1</sub>) − B(t<sub>i</sub>)| (64 хэрчим).<br><b>Дугуй</b>-г 4 куб Безьегээр: удирдах цэгийн зай k = 0.5523·r.<br><b>Растр</b>-ийн хэмжээ = өргөн × өндөр × 3 байт; ×z томруулахад хурц байхын тулд (N·z)² пиксел хэрэгтэй — z²-аар өснө. <b>Вектор</b> файл томьёогоо л хадгалдаг тул хэмжээ нь өөрчлөгдөхгүй.",
    safety: "Үзэгт самбарын гадаргууг хурц зүйлээр бүү зур. Дэлгэцээс 50–70 см зайд сууж, 20 минут тутамд нүдээ амраа.",
    steps: ["Бэлэн дүрс сонгож зангилаа, удирдах цэгийг ажигла", "P₁, P₂ удирдах цэгийн координатыг өөрчилж муруй хэрхэн «татагдахыг» хар", "t-г өөрчлөх эсвэл «Байгуулах» товчоор де Кастельжогийн байгуулалтыг үз", "Томруулалтыг ихэсгэж вектор ба растр зургийг харьцуул; растрын нягтралыг соль", "«Лого» дүрсийг сонгож булийн үйлдэл ба зайг өөрчил", "«Бүртгэх» товчоор үр дүнг хүснэгтэд нэм"],
    params: [
      { k: "pre", n: "Дүрс", opts: Object.entries(PRE).map(([k, v]) => [k, v.n]), v: "free" },
      { k: "c1x", n: "P₁ удирдах цэг x", min: 0, max: 100, step: 1, v: 30 }, { k: "c1y", n: "P₁ удирдах цэг y", min: 0, max: 100, step: 1, v: 10 },
      { k: "c2x", n: "P₂ удирдах цэг x", min: 0, max: 100, step: 1, v: 70 }, { k: "c2y", n: "P₂ удирдах цэг y", min: 0, max: 100, step: 1, v: 10 },
      { k: "t", n: "Параметр t", min: 0, max: 1, step: 0.01, v: 0.4 }, { k: "zoom", n: "Томруулалт", u: "×", min: 1, max: 32, step: 1, v: 6 },
      { k: "res", n: "Растрын нягтрал", opts: [[16, "16 × 16 px"], [32, "32 × 32 px"], [64, "64 × 64 px"], [128, "128 × 128 px"]], v: 32 },
      { k: "op", n: "Лого: булийн үйлдэл", opts: Object.entries(OPS).map(([k, v]) => [k, v[0]]), v: "sub" }, { k: "off", n: "Лого: дөрвөлжний шилжилт", min: 0, max: 40, step: 1, v: 18 },
    ],
    actions: [{ k: "play", n: "Байгуулах (t: 0 → 1)", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "check" }],
    chart: { x: "Томруулалт, ×", y: "Файлын хэмжээ, байт", logy: true, series: [{ n: "Вектор (SVG)", c: "#16a34a" }, { n: "Растр (хурц байх)", c: "#e11d48" }] },
    cols: ["Дүрс", "Зангилаа", "Урт", "Талбай", "SVG, Б", "Растр, Б", "×z-д растр, Б"],
    view: { pos: [0, 7.2, 14.6], target: [0, 1.6, -0.2] },
    reset() { play = false; penP = null; refresh(true); X.result(null); },
    onParam(k, v) {
      if (k === "pre") { const h = PRE[v].h; ["c1x", "c1y", "c2x", "c2y"].forEach((q, i) => X.setParam(q, h[i])); X.step(v === "logo" ? 4 : 0); }
      if (k === "c1x" || k === "c1y" || k === "c2x" || k === "c2y") X.step(1);
      if (k === "t") X.step(2); if (k === "zoom" || k === "res") X.step(3); if (k === "op" || k === "off") { if (X.p.pre === "logo") X.step(4); }
      refresh(k !== "t" && k !== "zoom"); if (k === "zoom") X.chartCfg({ lines: [{ x: X.p.zoom, n: "×" + X.p.zoom, c: "#7c3aed" }] });
    },
    onAction(k) {
      if (k === "play") { play = !play; if (play) { tAnim = X.p.t >= 0.995 ? 0 : X.p.t; } X.act("play", { on: play }); X.step(2); }
      if (k === "rec") { const need = (X.p.res * X.p.zoom) ** 2 * 3 + 54; X.row([PRE[X.p.pre].n + (P.logo ? " · " + OPS[X.p.op][0] : ""), G.nodes, +G.len.toFixed(1), isFinite(G.area) ? Math.round(G.area) : "—", G.svgB, G.rasB, need]); X.step(5);
        X.result(`«${PRE[X.p.pre].n}»: ${G.nodes} зангилаа, урт ${nf(G.len, 1)} нэгж. SVG файл <b>${G.svgB} байт</b> — ямар ч томруулалтад хурц. Растр ×${X.p.zoom}-д хурц байхын тулд <b>${need.toLocaleString("en-US")} байт</b> (${nf(need / G.svgB, 0)} дахин их) хэрэгтэй.`); }
    },
    tick(dt) {
      if (play) { tAnim += dt / 4; if (tAnim >= 1) { tAnim = 1; play = false; X.act("play", { on: false }); } const v = +tAnim.toFixed(2); if (v !== X.p.t) { X.setParam("t", v); refresh(false); } }
      const w = toWorld(G.B); if (!penP) penP = w.slice(); for (let i = 0; i < 3; i++) penP[i] += (w[i] - penP[i]) * Math.min(1, dt * 10); pen.position.set(penP[0], penP[1], penP[2]);
      D.tick(dt);
    },
    read: () => [["Зангилаа", G.nodes], ["Урт", nf(G.len, 1), "нэгж"], ["B(t)", `${nf(G.B[0], 0)}, ${nf(G.B[1], 0)}`], ["SVG", G.svgB, "Б"], ["Растр", G.rasB, "Б"], ["Харьцаа", nf(((X.p.res * X.p.zoom) ** 2 * 3 + 54) / Math.max(1, G.svgB), 0), "×"]],
    busy: () => play,
    snap: () => ({ pl: play, t: +tAnim.toFixed(3) }),
    load(s) { if (!s) return; play = !!s.pl; tAnim = s.t || 0; X.act("play", { on: play }); refresh(true); },
  };
};

/* ============================================================================================
   3. anim — Анимейшн
   ============================================================================================ */
M.anim = (X) => {
  const T = X.T, D = mkMon(X, -5.4, -1.8, 0.42, { title: "Анимейшн — цагийн шугам" });
  const EASE = {
    lin: ["Шугаман (linear)", (t) => t], in: ["Аажим эхлэх (ease-in)", (t) => t * t * t], out: ["Аажим дуусах (ease-out)", (t) => 1 - (1 - t) ** 3],
    io: ["Аажим эхэлж дуусах (ease-in-out)", (t) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2],
    bounce: ["Үсрэлт (bounce)", (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; }],
    elastic: ["Уян (elastic)", (t) => t <= 0 ? 0 : t >= 1 ? 1 : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1],
  };
  const SC = 2.0, SWd = 9.2, FY = 0.2, R = 0.45, XA = -1.8, DIST = 7.2, ZB = 0.3, GA = 98.1;
  /* ---- тайз ---- */
  X.add(X.rbox(SWd, FY, 3.3, 0.05, "#2a2f3a", { r: 0.7 }), SC, 0, 0);
  const bcv = canvas(736, 288), bc = bcv.getContext("2d"), bgr = bc.createLinearGradient(0, 0, 0, 288); bgr.addColorStop(0, "#1f3b63"); bgr.addColorStop(1, "#122544"); bc.fillStyle = bgr; bc.fillRect(0, 0, 736, 288);
  for (let i = 0; i <= 9; i++) { const x = (XA - (SC - SWd / 2) + i) * 80; line(bc, x, 0, x, 288, i % 5 ? "rgba(148,197,255,.18)" : "rgba(148,197,255,.5)", 2); tx(bc, i + " дм", x + 5, 276, { s: 15, c: "#bfdbfe" }); }
  for (let j = 1; j <= 3; j++) { line(bc, 0, 288 - j * 80, 736, 288 - j * 80, "rgba(148,197,255,.25)", 2); tx(bc, j + " дм", 6, 288 - j * 80 - 10, { s: 15, c: "#bfdbfe" }); }
  const bd = planeTex(X, SWd, 3.6, bcv, { r: 0.95 }); X.add(bd, SC, FY + 1.8, -1.6); X.tag(bd, "Дэвсгэр — 1 дм-ийн тор (зай хэмжих)");
  [-1, 1].forEach((s) => X.add(X.cyl(0.05, 0.05, 4.0, "#374151", { m: 0.6, seg: 10 }), SC + s * (SWd / 2 + 0.06), 0, -1.62));
  [[XA, "#22c55e"], [XA + DIST, "#ef4444"]].forEach(([x, c]) => { X.add(X.box(0.08, 0.012, 0.7, c), x, FY, ZB + 0.9); X.add(X.box(0.5, 0.012, 0.08, c), x, FY, ZB + 0.9); });
  const ball = new T.Group(), spin = new T.Group(); ball.add(spin); X.g.add(ball);
  spin.add(new T.Mesh(new T.SphereGeometry(R, 28, 20), ownMat(X, "#f97316", { r: 0.4 })));
  const band = new T.Mesh(new T.TorusGeometry(R * 0.99, 0.03, 8, 40), X.mat("#fff7ed", { r: 0.4 })); band.rotation.y = Math.PI / 2; spin.add(band);
  [-1, 1].forEach((s) => { const e = new T.Mesh(new T.SphereGeometry(0.075, 10, 8), X.mat("#111827", { r: 0.3 })); e.position.set(s * 0.15, 0.13, R * 0.9); spin.add(e); });
  X.tag(ball, "Бөмбөг — анимейшний объект");
  const gGeo = new T.SphereGeometry(R, 18, 12), ghosts = Array.from({ length: 8 }, (_, i) => { const m = new T.Mesh(gGeo, ownMat(X, "#38bdf8", { op: 0.36 - i * 0.038, r: 0.6 })); m.visible = false; X.g.add(m); return m; });
  // стоп-моушн камер, LED гэрэл, хавчуур самбар
  const tp = tripod(X, 1.5); X.add(tp.g, -3.6, 0, 2.3); const cam = dslr(X, 0.85); cam.g.position.y = 1.5; cam.g.rotation.y = Math.atan2(5.6, -2.3); tp.g.add(cam.g); X.tag(tp.g, "Камер — кадр бүрийг нэг нэгээр буулгана");
  const ls = lightStand(X, "panel", "#e0f2fe"); ls.setH(3.3); X.add(ls.g, 5.9, 0, 2.5); ls.head.lookAt(SC + 0.8, FY + 0.7, ZB); X.tag(ls.g, "LED гэрэл — тайз руу чиглэсэн");
  const cl = new T.Group(); X.add(cl, -5.6, 0, 1.7, 0.4); const cb = X.box(1.2, 0.8, 0.05, "#111827"); cb.rotation.x = -0.25; cl.add(cb); const ct = X.box(1.2, 0.16, 0.06, "#f8fafc"); ct.position.set(0, 0.8, -0.2); ct.rotation.set(-0.25, 0, 0.12); cl.add(ct);
  for (let i = 0; i < 4; i++) { const s = X.box(0.14, 0.165, 0.065, "#111827"); s.position.set(-0.42 + i * 0.3, 0.8 + (i - 1.5) * 0.036, -0.2); s.rotation.set(-0.25, 0, 0.12); cl.add(s); } X.tag(cl, "Хавчуур самбар (clapperboard)");
  X.label("A", [XA, FY + 0.25, ZB + 1.35]); X.label("B", [XA + DIST, FY + 0.25, ZB + 1.35]); X.label("Тайз", [SC, 4.3, -1.6]);
  /* ---- төлөв, тооцоо ---- */
  let t = 0, playing = false, lastF = -1, NF = 1, TT = 2, FR = [], BN = null, ST = { vmax: 0, step: 0 };
  function hB(tt) { const a = BN.arcs; if (tt >= BN.T) return [0, 0]; let i = a.length - 1; while (i > 0 && a[i].t > tt) i--; const u = tt - a[i].t; return a[i].fall ? [X.p.h0 - GA * u * u / 2, -GA * u] : [a[i].v * u - GA * u * u / 2, a[i].v - GA * u]; }
  function pose(tt) {
    const p = X.p; tt = clamp(tt, 0, TT);
    if (p.scene === "move") { const E = EASE[p.ease][1], u = tt / TT, e = E(u), s = lerp(1, p.sc, clamp(e, -0.3, 1.5)); let sx = s, sy = s;
      if (p.sq) { const d = 0.004, v = Math.abs(E(Math.min(1, u + d)) - E(Math.max(0, u - d))) / (2 * d), k = Math.min(1, v / 2.5); sx = s * (1 + 0.3 * k); sy = s / Math.sqrt(1 + 0.3 * k); }
      // хөдөлгөөний чиглэл x; y ба z — хөндлөн тэнхлэгүүд тул ижил шахагдана: sx·sy·sz = s³ (эзлэхүүн хадгалагдана)
      return { x: XA + DIST * e, y: FY + R * sy, sx, sy, sz: sy, rot: p.rot * e * RAD, v: e }; }
    const [h, vy] = hB(tt); let sy = 1;
    if (p.sq) { sy = 1 + 0.32 * Math.min(1, Math.abs(vy) / BN.v0); for (const [ti, vin] of BN.imp) { const d = Math.abs(tt - ti); if (d < 0.045) { const k = 1 - d / 0.045; sy = lerp(sy, 1 - 0.42 * vin / BN.v0, k); } } }
    const x = XA + DIST * tt / TT, sh = 1 / Math.sqrt(sy); return { x, y: FY + R * sy + Math.max(0, h), sx: sh, sy, sz: sh, rot: (x - XA) / R, v: Math.max(0, h) };
  }
  function recalc() {
    const p = X.p;
    if (p.scene === "bounce") { const t0 = Math.sqrt(2 * p.h0 / GA), v0 = GA * t0, arcs = [{ t: 0, fall: true }], imp = []; let tt = t0, v = v0, n = 0;
      for (;;) { imp.push([tt, v]); v *= p.e; if (v < 6 || n++ >= 11) break; arcs.push({ t: tt, v }); tt += 2 * v / GA; }
      BN = { v0, arcs, imp, T: tt }; TT = tt; } else { BN = null; TT = p.dur; }
    NF = Math.max(1, Math.round(TT * p.fps)); FR = []; for (let i = 0; i <= NF; i++) FR.push(pose(Math.min(TT, i / p.fps)));
    let step = 0, vmax = 0; for (let i = 1; i <= NF; i++) step = Math.max(step, Math.hypot(FR[i].x - FR[i - 1].x, FR[i].y - FR[i - 1].y));
    let q = pose(0); for (let i = 1; i <= 400; i++) { const r = pose(TT * i / 400); vmax = Math.max(vmax, Math.hypot(r.x - q.x, r.y - q.y) / (TT / 400)); q = r; }
    ST = { vmax, step };
    const pts = []; for (let i = 0; i <= 120; i++) { const tt = TT * i / 120; pts.push([+tt.toFixed(4), pose(tt).v]); }
    X.plotSet(0, pts); X.plotSet(1, p.scene === "move" ? [[0, 0], [TT, 1]] : []);
    X.chartCfg({ y: p.scene === "move" ? "Явц (0 → 1)" : "Өндөр, дм" });
    t = Math.min(t, TT); lastF = -1; D.dirty();
  }
  function apply(f) {
    const P = FR[Math.min(f, NF)]; ball.position.set(P.x, P.y, ZB); ball.scale.set(P.sx, P.sy, P.sz); spin.rotation.z = -P.rot;
    ghosts.forEach((g, i) => { const k = f - 1 - i; g.visible = !!X.p.onion && k >= 0; if (g.visible) { const Q = FR[k]; g.position.set(Q.x, Q.y, ZB - 0.03 - i * 0.004); g.scale.set(Q.sx, Q.sy, Q.sz); } });
  }
  const curF = () => Math.min(NF, Math.floor(t * X.p.fps + 1e-6));
  const mvName = () => X.p.scene === "move" ? EASE[X.p.ease][0] : "Физик үсрэлт (e = " + X.p.e + ")";
  D.draw = (c, W, H) => {
    const p = X.p, mv = p.scene === "move", f = curF(), tq = Math.min(TT, f / p.fps);
    chrome(c, W, H, "Анимейшн · цагийн шугам", `кадр ${f} / ${NF} · ${p.fps} fps`);
    pnl(c, 16, 46, 470, 330, mv ? "Easing муруй" : "Үсрэлтийн өндөр h(t)", mv ? EASE[p.ease][0] : "g = 9.81 м/с²");
    const gx = 70, gy = 84, gw = 396, gh = 256, y0 = mv ? -0.35 : 0, y1 = mv ? 1.45 : p.h0 * 1.15, Xp = (v) => gx + v / TT * gw, Yp = (v) => gy + gh - (v - y0) / (y1 - y0) * gh;
    for (let i = 0; i <= 4; i++) { const v = TT * i / 4; line(c, Xp(v), gy, Xp(v), gy + gh, "#1c2840"); tx(c, nf(v, 2), Xp(v), gy + gh + 13, { s: 12, c: "#7c8aa5", a: "center" }); }
    (mv ? [0, 0.5, 1] : [0, p.h0 / 2, p.h0]).forEach((v) => { line(c, gx, Yp(v), gx + gw, Yp(v), v === 0 || v === 1 ? "#334155" : "#1c2840"); tx(c, nf(v, mv ? 1 : 1), gx - 6, Yp(v), { s: 12, c: "#7c8aa5", a: "right" }); });
    c.strokeStyle = "#334155"; c.lineWidth = 1; c.strokeRect(gx, gy, gw, gh); tx(c, "t, с", gx + gw - 4, gy + gh + 28, { s: 12, c: "#94a3b8", a: "right" });
    if (mv) line(c, Xp(0), Yp(0), Xp(TT), Yp(1), "#64748b", 1.5, [6, 5]);
    c.beginPath(); for (let i = 0; i <= 200; i++) { const tt = TT * i / 200, v = pose(tt).v; if (i) c.lineTo(Xp(tt), Yp(v)); else c.moveTo(Xp(tt), Yp(v)); } c.strokeStyle = "#38bdf8"; c.lineWidth = 3; c.stroke();
    const ds = Math.ceil(NF / 90); for (let i = 0; i <= NF; i += ds) { c.beginPath(); c.arc(Xp(Math.min(TT, i / p.fps)), Yp(FR[i].v), 3.2, 0, TAU); c.fillStyle = "#fbbf24"; c.fill(); }
    line(c, Xp(tq), gy, Xp(tq), gy + gh, "#e11d48", 2); c.beginPath(); c.arc(Xp(tq), Yp(FR[f].v), 7, 0, TAU); c.fillStyle = "#e11d48"; c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke();
    pnl(c, 502, 46, 506, 330, "Кадр хоорондын зай (spacing)", `${NF + 1} зураг`);
    const kx = 450 / (DIST + 1.2), ky = Math.min(kx, 150 / Math.max(1.2, (mv ? 1.6 * Math.max(1, p.sc) : p.h0 + 1))), SXp = (x) => 530 + (x - XA + 0.6) * kx, SYp = (y) => 258 - (y - FY) * ky;
    line(c, 522, 258, 990, 258, "#475569", 2);
    for (let i = 0; i <= NF; i += Math.ceil(NF / 140)) { const q = FR[i]; c.beginPath(); c.ellipse(SXp(q.x), SYp(q.y), Math.max(2, R * kx * q.sx * 0.5), Math.max(2, R * ky * q.sy * 0.5 * (kx / ky > 1.5 ? 1.3 : 1)), 0, 0, TAU); c.strokeStyle = i === f ? "#e11d48" : "rgba(251,191,36,.75)"; c.lineWidth = i === f ? 3 : 1.3; c.stroke(); if (i === f) { c.fillStyle = "rgba(225,29,72,.5)"; c.fill(); } }
    tx(c, "A", SXp(XA), 274, { s: 13, w: 700, c: "#86efac", a: "center" }); tx(c, "B", SXp(XA + DIST), 274, { s: 13, w: 700, c: "#fca5a5", a: "center" });
    [[`Шаардлагатай кадр = хугацаа × fps = ${nf(TT, 2)} × ${p.fps}`, "= " + NF], ["Нэг кадрын үргэлжлэх хугацаа", nf(1000 / p.fps, 1) + " мс"], ["Кадр хоорондын хамгийн их зай", nf(ST.step, 2) + " дм"]].forEach(([n, v], i) => { tx(c, n, 518, 302 + i * 25, { s: 14, c: "#94a3b8" }); tx(c, v, 994, 302 + i * 25, { s: 15, w: 700, a: "right", m: true }); });
    pnl(c, 16, 388, 992, 226, "Цагийн шугам (timeline)", `${nf(tq, 2)} с / ${nf(TT, 2)} с`);
    const t0 = 176, t1 = 984, TX = (v) => t0 + v / TT * (t1 - t0), tk = Math.ceil(NF / 200), lb = NF <= 12 ? 1 : NF <= 30 ? 5 : NF <= 72 ? 12 : NF <= 150 ? 24 : 60;
    for (let i = 0; i <= NF; i += tk) { const x = t0 + i / NF * (t1 - t0); line(c, x, 430, x, i % lb ? 437 : 444, "#64748b"); if (i % lb === 0) tx(c, i, x, 420, { s: 11, c: "#94a3b8", a: "center", m: true }); }
    const imp = BN ? BN.imp.map((q) => q[0]) : [], apex = BN ? BN.arcs.slice(1).map((a) => a.t + a.v / GA) : [];
    const tracks = mv ? [["Байрлал X", [0, TT], "#38bdf8"], ["Хэмжээ", p.sc !== 1 ? [0, TT] : [], "#a78bfa"], ["Эргэлт", p.rot ? [0, TT] : [], "#fbbf24"]] : [["Байрлал X", [0, TT], "#38bdf8"], ["Өндөр Y (тулах/оргил)", [0, ...imp, ...apex], "#34d399"], ["Шахалт-суналт", p.sq ? imp : [], "#f472b6"]];
    tracks.forEach(([n, ks, cc], r) => { const y = 472 + r * 44; tx(c, n, 30, y, { s: 14, c: "#cbd5e1" }); rr(c, t0 - 8, y - 14, t1 - t0 + 16, 28, 6); c.fillStyle = "#111c33"; c.fill();
      if (ks.length > 1) { const a = Math.min(...ks), b = Math.max(...ks); c.fillStyle = cc + "33"; c.fillRect(TX(a), y - 5, TX(b) - TX(a), 10); }
      ks.forEach((k) => { const x = TX(k); c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x + 8, y); c.lineTo(x, y + 9); c.lineTo(x - 8, y); c.closePath(); c.fillStyle = cc; c.fill(); }); });
    line(c, TX(tq), 426, TX(tq), 598, "#e11d48", 2.5); c.beginPath(); c.moveTo(TX(tq) - 7, 424); c.lineTo(TX(tq) + 7, 424); c.lineTo(TX(tq), 436); c.closePath(); c.fillStyle = "#e11d48"; c.fill();
  };
  return {
    title: "Анимейшн: түлхүүр кадр, easing, fps",
    goal: "Түлхүүр кадрын хоорондох хөдөлгөөнийг <b>easing муруйгаар</b> удирдаж, секундэд ногдох кадрын тоо (fps) хөдөлгөөний гөлгөр байдалд хэрхэн нөлөөлөхийг судлах; үсэрч буй бөмбөгийг физикийн хугацаагаар хөдөлгөж, «шахалт-суналт»-ын зарчмыг хэрэглэх.",
    kit: ["Тайз, 1 дм-ийн тортой дэвсгэр", "Бөмбөг (объект), A ба B тэмдэг", "Камер штативтай, LED гэрэл", "Цагийн шугамтай анимейшний програм", "Хавчуур самбар"],
    theory: "<b>Түлхүүр кадр</b>: эхлэл ба төгсгөлийн утгыг өгч, завсрыг x(t) = x₀ + (x₁ − x₀)·E(t/T) гэж тооцно. E — easing функц: шугаман E = u; ease-in E = u³; ease-out E = 1 − (1 − u)³; ease-in-out E = 4u³ (u &lt; ½), 1 − (2 − 2u)³/2.<br><b>Кадрын тоо</b> N = T × fps; нэг кадр = 1/fps секунд. Кино 24, видео 30/60, гар зургийн анимейшн ихэвчлэн 12 fps.<br><b>Үсрэлт</b>: унах хугацаа t₀ = √(2h/g), цохих хурд v₀ = g·t₀; n-р үсрэлт v<sub>n</sub> = e<sup>n</sup>·v₀, үргэлжлэх хугацаа 2v<sub>n</sub>/g, өндөр v<sub>n</sub>²/2g (e — сэргэлтийн коэффициент).<br><b>Шахалт-суналт</b>: эзлэхүүн хадгалагдана — нэг тэнхлэгийн дагуу s дахин сунавал нөгөө хоёр тэнхлэг 1/√s болно (s·(1/√s)² = 1): үсрэхэд босоо s<sub>y</sub>, хөндлөн s<sub>x</sub> = s<sub>z</sub> = 1/√s<sub>y</sub>; хурдан шилжихэд хөдөлгөөний дагуу сунана.",
    safety: "Гэрлийн тулгуур, штативын хөлд бүдрэхээс болгоомжил. LED гэрэл рүү ойроос удаан бүү хар.",
    steps: ["«Тоглуулах» товчоор хөдөлгөөнийг үз; «Кадр +1»-ээр нэг нэг кадраар ахиул", "Easing муруйг сольж хурдсах, удаашрахыг муруй ба кадрын зайгаар харьцуул", "fps-ийг 6, 12, 24, 60 болгож гөлгөр байдал ба шаардлагатай кадрын тоог ажигла", "«Сонгины хальс»-ыг асааж өмнөх кадруудын зайг хар", "«Үсрэх бөмбөг» хөдөлгөөнийг сонгож шахалт-суналтыг асааж/унтрааж харьцуул", "Хувилбаруудаа «Бүртгэх» товчоор хүснэгтэд нэм"],
    params: [
      { k: "scene", n: "Хөдөлгөөн", opts: [["move", "A → B шилжих (easing)"], ["bounce", "Үсрэх бөмбөг (физик)"]], v: "move" },
      { k: "ease", n: "Easing муруй", opts: Object.entries(EASE).map(([k, v]) => [k, v[0]]), v: "io" },
      { k: "fps", n: "Кадрын хурд", opts: [[6, "6 fps"], [12, "12 fps"], [24, "24 fps"], [60, "60 fps"]], v: 12 },
      { k: "dur", n: "Хугацаа T", u: "с", min: 0.5, max: 4, step: 0.1, v: 2 },
      { k: "sc", n: "Төгсгөлийн хэмжээ", u: "×", min: 0.5, max: 2, step: 0.05, v: 1 }, { k: "rot", n: "Төгсгөлийн эргэлт", u: "°", min: 0, max: 1080, step: 30, v: 360 },
      { k: "h0", n: "Үсрэлт: анхны өндөр", u: "дм", min: 1.5, max: 3, step: 0.1, v: 2.6 }, { k: "e", n: "Үсрэлт: сэргэлтийн коэфф. e", min: 0.4, max: 0.9, step: 0.05, v: 0.75 },
      { k: "slow", n: "Тоглуулах хурд", opts: [[1, "1× (бодит)"], [0.5, "0.5×"], [0.25, "0.25×"], [0.1, "0.1× (удаашруулсан)"]], v: 1 },
      { k: "onion", n: "Сонгины хальс (өмнөх кадрууд)", bool: true, v: true }, { k: "sq", n: "Шахалт-суналт (squash & stretch)", bool: true, v: false },
    ],
    actions: [{ k: "play", n: "Тоглуулах", icon: "play", pri: true }, { k: "step", n: "Кадр +1", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "check" }],
    chart: { x: "Хугацаа, с", y: "Явц (0 → 1)", series: [{ n: "Сонгосон", c: "#2563eb" }, { n: "Шугаман", c: "#94a3b8" }] },
    cols: ["Хөдөлгөөн", "fps", "T, с", "Кадр", "Их хурд, дм/с", "Их алхам, дм"],
    view: { pos: [-0.2, 7.2, 16.2], target: [-0.2, 1.6, -0.3] },
    reset() { t = 0; playing = false; recalc(); X.result(null); },
    onParam(k) { if (k === "ease") X.step(1); if (k === "fps") X.step(2); if (k === "onion") X.step(3); if (k === "scene" || k === "sq") { if (X.p.scene === "bounce") X.step(4); } if (k === "scene") t = 0; if (k === "slow") return; recalc(); },
    onAction(k) {
      if (k === "play") { playing = !playing; if (playing && t >= TT) t = 0; X.act("play", { n: playing ? "Зогсоох" : "Тоглуулах", icon: playing ? "stop" : "play", on: playing }); X.step(0); }
      if (k === "step") { playing = false; X.act("play", { n: "Тоглуулах", icon: "play", on: false }); const f = curF(); t = (f >= NF ? 0 : f + 1) / X.p.fps + 1e-4; X.step(0); }
      if (k === "rec") { X.row([mvName(), X.p.fps, +TT.toFixed(2), NF, +ST.vmax.toFixed(1), +ST.step.toFixed(2)]); X.step(5);
        X.result(`${mvName()}: ${nf(TT, 2)} с × ${X.p.fps} fps = <b>${NF} кадр</b>; хамгийн их хурд ${nf(ST.vmax, 1)} дм/с, кадр хоорондын хамгийн их зай <b>${nf(ST.step, 2)} дм</b>. ${ST.step > 0.9 ? "Алхам бөмбөгийн диаметрээс (0.9 дм) их — хөдөлгөөн тасалдаж харагдана; fps-ийг өсгө." : "Алхам бөмбөгийн диаметрээс бага — хөдөлгөөн гөлгөр харагдана."}`); }
    },
    tick(dt, tm) {
      if (playing) { t += dt * X.p.slow; if (t > TT + 0.6) t = 0; }
      const f = curF(); if (f !== lastF) { lastF = f; apply(f); D.dirty(); }
      cam.rec.material.emissiveIntensity = playing && Math.sin(tm * 9) > 0 ? 2.4 : 0.2; D.tick(dt);
    },
    read: () => [["Кадр", `${curF()} / ${NF}`], ["Хугацаа", nf(Math.min(TT, curF() / X.p.fps), 2), "с"], ["Нийт", nf(TT, 2), "с"], ["Нэг кадр", nf(1000 / X.p.fps, 1), "мс"], ["Их хурд", nf(ST.vmax, 1), "дм/с"], ["Их алхам", nf(ST.step, 2), "дм"]],
    busy: () => playing,
    snap: () => ({ t: +t.toFixed(3), pl: playing }),
    load(s) { if (!s) return; t = s.t || 0; playing = !!s.pl; X.act("play", { n: playing ? "Зогсоох" : "Тоглуулах", icon: playing ? "stop" : "play", on: playing }); recalc(); },
  };
};

/* ============================================================================================
   4. photo — Экспозиц
   ============================================================================================ */
M.photo = (X) => {
  // холбогдсон (tether) дэлгэц камерын ард баруун талд — алсын дэвсгэрийн ард нуугдахгүй
  const T = X.T, D = mkMon(X, 4.7, -2.45, -0.3, { w: 4.2, h: 2.58, title: "Камерын зураг — дэлгэц" });
  const AP = [1.8, 2.8, 4, 5.6, 8, 11, 16, 22], ISO = [100, 200, 400, 800, 1600, 3200, 6400];
  const SH = [[1 / 2000, "1/2000"], [1 / 1000, "1/1000"], [1 / 500, "1/500"], [1 / 250, "1/250"], [1 / 125, "1/125"], [1 / 60, "1/60"], [1 / 30, "1/30"], [1 / 15, "1/15"], [1 / 8, "1/8"], [1 / 4, "1/4"], [0.5, "1/2"], [1, "1"]];
  const shN = (t) => (SH.find((s) => s[0] === t) || [0, nf(t, 3)])[1] + " с";
  const PW = 360, PH = 240, NP = PW * PH, K = PW / 36, COC = 0.03, HC = 0.45, RPM = 240, FR_ = 0.25;
  // x — зураг дээрх хэвтээ шилжилт, м (+ — баруун). Камер −x тийш харж буй тул зургийн баруун тал = 3D-ийн −z тал:
  // байшин (z = AZ + 1.5) зүүн, мод (AZ − 2.0) ба сэнс (AZ − 1.1) баруун талд гарна
  const OBJ = [{ k: "bg", d: 200, x: 0 }, { k: "house", d: 15, x: -2.4 }, { k: "tree", d: 12, x: 3.0 }, { k: "fan", d: 5, x: 0.95 }, { k: "gnome", d: 2, x: -0.12 }];
  const lcv = canvas(PW, PH), lc = lcv.getContext("2d"), pcv = canvas(PW, PH), pc = pcv.getContext("2d", { willReadFrequently: true }), tcv = canvas(PW, PH), tc = tcv.getContext("2d");
  const hasF = typeof pc.filter === "string", nz = new Float32Array(NP), lut = new Float32Array(256), hist = new Float32Array(64);
  let C = { d: 0, evSet: 0, H: 1, near: 1, far: 2, theta: 0, mb: 0, hi: 0, lo: 0, blur: () => 0 }, need = true, fanPh = 0.4, flash = 0, seed = 7, eqN = 0;
  function noise() { const r = rng(seed++); for (let i = 0; i < NP; i++) { let u = 0; while (!u) u = r(); nz[i] = Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); } }
  function calc() {
    const p = X.p, f = p.fl, N = p.ap, s = p.fd * 1000, t = p.sh, w = TAU * RPM / 60;
    C.evSet = Math.log2(N * N / t); C.d = p.ev + Math.log2(p.iso / 100) - C.evSet;
    C.H = f * f / (N * COC) + f; C.near = s * (C.H - f) / (C.H + s - 2 * f); C.far = s >= C.H ? Infinity : s * (C.H - f) / (C.H - s);
    C.blur = (dm) => { const d = dm * 1000; return f * f * Math.abs(d - s) / (N * d * Math.max(1, s - f)); };
    C.theta = w * t; C.mb = w * FR_ * t * f / 5; C.mbpx = C.mb * 6000 / 36;
    const dofAt = (n) => { const h = f * f / (n * COC) + f; return [s * (h - f) / (h + s - 2 * f) / 1000, s >= h ? 30 : Math.min(30, s * (h - f) / (h - s) / 1000)]; };
    X.plotSet(0, AP.map((n) => [n, dofAt(n)[0]])); X.plotSet(1, AP.map((n) => [n, dofAt(n)[1]])); X.chartCfg({ lines: [{ y: p.fd, n: "фокус " + p.fd + " м", c: "#16a34a" }, { x: N, n: "f/" + N, c: "#7c3aed" }] });
    need = true; D.dirty(); place();
  }
  /* ---- зургийн давхаргууд (px; gx, gy — газар дээрх суурь цэг; s — px/м) ---- */
  const DRAW = {
    bg(c, gx, gy, s) { const hz = PH / 2 + HC * s, g = c.createLinearGradient(0, 0, 0, hz); g.addColorStop(0, "#5a9be0"); g.addColorStop(1, "#d6e8fa"); c.fillStyle = g; c.fillRect(0, 0, PW, hz + 1);
      c.fillStyle = "#fff"; [[-60, 62, 9], [45, 70, 7], [120, 55, 8]].forEach(([x, y, r]) => { c.beginPath(); c.ellipse(PW / 2 + x * s, hz - y * s, r * s * 1.8, r * s * 0.7, 0, 0, TAU); c.fill(); });
      [["#8aa3c4", 34, 31, 0], ["#5f7f6a", 18, 17, 2]].forEach(([cc, h, wl, ph]) => { c.fillStyle = cc; c.beginPath(); c.moveTo(0, hz); for (let x = 0; x <= PW; x += 3) { const xm = (x - PW / 2) / s; c.lineTo(x, hz - s * h * (0.5 + 0.32 * Math.sin(xm / wl + ph) + 0.18 * Math.sin(xm / (wl * 0.37) + 1 + ph))); } c.lineTo(PW, hz); c.fill(); });
      const g2 = c.createLinearGradient(0, hz, 0, PH); g2.addColorStop(0, "#86a85a"); g2.addColorStop(1, "#557d36"); c.fillStyle = g2; c.fillRect(0, hz, PW, PH - hz); },
    house(c, gx, gy, s) { const w = 4 * s, h = 2.6 * s; c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(gx, gy, w * 0.6, s * 0.25, 0, 0, TAU); c.fill();
      c.fillStyle = "#f0e2c4"; c.fillRect(gx - w / 2, gy - h, w, h); c.strokeStyle = "rgba(120,90,60,.45)"; c.lineWidth = Math.max(0.5, s * 0.03); for (let y = 0.3; y < 2.6; y += 0.3) { c.beginPath(); c.moveTo(gx - w / 2, gy - y * s); c.lineTo(gx + w / 2, gy - y * s); c.stroke(); }
      c.fillStyle = "#b3432b"; c.beginPath(); c.moveTo(gx - w / 2 - 0.3 * s, gy - h); c.lineTo(gx, gy - h - 1.5 * s); c.lineTo(gx + w / 2 + 0.3 * s, gy - h); c.fill(); c.fillStyle = "#7c3f2b"; c.fillRect(gx + 0.9 * s, gy - h - 1.5 * s, 0.4 * s, 1.0 * s);
      c.fillStyle = "#6b4423"; c.fillRect(gx - 0.45 * s, gy - 2 * s, 0.9 * s, 2 * s); [-1.35, 1.35].forEach((dx) => { c.fillStyle = "#9ed0f0"; c.fillRect(gx + (dx - 0.45) * s, gy - 1.9 * s, 0.9 * s, 0.9 * s); c.strokeStyle = "#fff"; c.lineWidth = Math.max(0.6, s * 0.06); c.strokeRect(gx + (dx - 0.45) * s, gy - 1.9 * s, 0.9 * s, 0.9 * s); c.beginPath(); c.moveTo(gx + dx * s, gy - 1.9 * s); c.lineTo(gx + dx * s, gy - 1.0 * s); c.stroke(); }); },
    tree(c, gx, gy, s) { c.fillStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.ellipse(gx, gy, s * 0.9, s * 0.2, 0, 0, TAU); c.fill(); c.fillStyle = "#6b4a2b"; c.fillRect(gx - 0.14 * s, gy - 1.3 * s, 0.28 * s, 1.3 * s);
      [[0, 2.0, 1.05, "#2f7d3a"], [-0.6, 1.6, 0.75, "#2a6f33"], [0.6, 1.7, 0.8, "#37894a"], [0.1, 2.7, 0.7, "#3f9a52"]].forEach(([x, y, r, cc]) => { c.fillStyle = cc; c.beginPath(); c.arc(gx + x * s, gy - y * s, r * s, 0, TAU); c.fill(); }); },
    fan(c, gx, gy, s) { const cy = gy - 1.05 * s, r = FR_ * s; c.fillStyle = "rgba(0,0,0,.28)"; c.beginPath(); c.ellipse(gx, gy, 0.3 * s, 0.07 * s, 0, 0, TAU); c.fill();
      c.fillStyle = "#374151"; c.beginPath(); c.ellipse(gx, gy - 0.03 * s, 0.22 * s, 0.05 * s, 0, 0, TAU); c.fill(); c.fillRect(gx - 0.025 * s, cy, 0.05 * s, 1.05 * s);
      c.fillStyle = "#e5e7eb"; c.beginPath(); c.arc(gx, cy, r * 1.08, 0, TAU); c.fill();
      const th = C.theta, be = 0.6; c.fillStyle = "#1d4ed8";
      if (th + be >= TAU / 3) { c.globalAlpha = Math.min(1, 3 * be / TAU + 0.06); c.beginPath(); c.arc(gx, cy, r * 0.95, 0, TAU); c.fill(); }
      else for (let i = 0; i < 3; i++) { const a = fanPh + i * TAU / 3; c.globalAlpha = be / (be + th * 0.85); c.beginPath(); c.moveTo(gx, cy); c.arc(gx, cy, r * 0.95, a, a + be + th); c.closePath(); c.fill(); }
      c.globalAlpha = 1; c.strokeStyle = "#4b5563"; c.lineWidth = Math.max(0.6, s * 0.012); for (let i = 0; i < 16; i++) { const a = i * TAU / 16; c.beginPath(); c.moveTo(gx, cy); c.lineTo(gx + Math.cos(a) * r * 1.08, cy + Math.sin(a) * r * 1.08); c.stroke(); }
      c.lineWidth = Math.max(1, s * 0.03); c.beginPath(); c.arc(gx, cy, r * 1.08, 0, TAU); c.stroke(); c.fillStyle = "#111827"; c.beginPath(); c.arc(gx, cy, r * 0.22, 0, TAU); c.fill(); },
    gnome(c, gx, gy, s) { const h = 0.7 * s; c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.ellipse(gx, gy, 0.26 * s, 0.05 * s, 0, 0, TAU); c.fill();
      c.fillStyle = "#3f3f46"; c.fillRect(gx - 0.17 * s, gy - 0.05 * s, 0.14 * s, 0.05 * s); c.fillRect(gx + 0.03 * s, gy - 0.05 * s, 0.14 * s, 0.05 * s);
      c.fillStyle = "#2563eb"; c.beginPath(); c.moveTo(gx - 0.2 * s, gy - 0.04 * s); c.quadraticCurveTo(gx - 0.24 * s, gy - 0.3 * s, gx - 0.12 * s, gy - 0.42 * s); c.lineTo(gx + 0.12 * s, gy - 0.42 * s); c.quadraticCurveTo(gx + 0.24 * s, gy - 0.3 * s, gx + 0.2 * s, gy - 0.04 * s); c.fill();
      c.fillStyle = "#1f2937"; c.fillRect(gx - 0.21 * s, gy - 0.2 * s, 0.42 * s, 0.035 * s); c.fillStyle = "#fbbf24"; c.fillRect(gx - 0.03 * s, gy - 0.21 * s, 0.06 * s, 0.055 * s);
      for (let i = 0; i < 3; i++) { c.fillStyle = "#fde68a"; c.beginPath(); c.arc(gx, gy - (0.26 + i * 0.05) * s, 0.012 * s, 0, TAU); c.fill(); }
      c.fillStyle = "#f2c9a0"; c.beginPath(); c.arc(gx, gy - 0.47 * s, 0.11 * s, 0, TAU); c.fill();
      c.fillStyle = "#f8fafc"; c.beginPath(); c.moveTo(gx - 0.11 * s, gy - 0.46 * s); c.quadraticCurveTo(gx, gy - 0.2 * s, gx + 0.11 * s, gy - 0.46 * s); c.quadraticCurveTo(gx, gy - 0.4 * s, gx - 0.11 * s, gy - 0.46 * s); c.fill();
      c.fillStyle = "#e9a07a"; c.beginPath(); c.arc(gx, gy - 0.455 * s, 0.028 * s, 0, TAU); c.fill(); c.fillStyle = "#111827"; [-1, 1].forEach((q) => { c.beginPath(); c.arc(gx + q * 0.045 * s, gy - 0.495 * s, 0.013 * s, 0, TAU); c.fill(); });
      c.fillStyle = "#dc2626"; c.beginPath(); c.moveTo(gx - 0.13 * s, gy - 0.53 * s); c.lineTo(gx + 0.02 * s, gy - h); c.lineTo(gx + 0.13 * s, gy - 0.53 * s); c.fill(); c.fillStyle = "#fff"; c.fillRect(gx - 0.13 * s, gy - 0.545 * s, 0.26 * s, 0.022 * s); },
  };
  function blit(sig) {
    if (sig < 0.35) { pc.drawImage(lcv, 0, 0); return; }
    if (hasF) { pc.filter = `blur(${sig.toFixed(2)}px)`; pc.drawImage(lcv, 0, 0); pc.filter = "none"; return; }
    const k = clamp(1 / (1 + sig * 0.6), 0.04, 1), w = Math.max(2, Math.round(PW * k)), h = Math.max(2, Math.round(PH * k)); tc.clearRect(0, 0, PW, PH); tc.drawImage(lcv, 0, 0, PW, PH, 0, 0, w, h); pc.drawImage(tcv, 0, 0, w, h, 0, 0, PW, PH);
  }
  function render() {
    const p = X.p, f = p.fl; need = false; pc.clearRect(0, 0, PW, PH);
    for (const o of OBJ) { lc.clearRect(0, 0, PW, PH); const s = f / o.d * K; lc.save(); DRAW[o.k](lc, PW / 2 + o.x * s, PH / 2 + HC * s, s); lc.restore(); if (o.k === "bg") pc.drawImage(lcv, 0, 0); blit(C.blur(o.d) * K / 2); }
    const img = pc.getImageData(0, 0, PW, PH), d = img.data, mul = 2 ** C.d, sg = 1.1 * Math.sqrt(p.iso / 100);
    for (let i = 0; i < 256; i++) lut[i] = 255 * Math.min(1, (i / 255) ** 2.2 * mul) ** (1 / 2.2);
    hist.fill(0); let hi = 0, lo = 0;
    for (let i = 0, j = 0; j < NP; i += 4, j++) { const r = clamp(lut[d[i]] + nz[j] * sg, 0, 255), g = clamp(lut[d[i + 1]] + nz[(j + 7919) % NP] * sg, 0, 255), b = clamp(lut[d[i + 2]] + nz[(j + 15013) % NP] * sg, 0, 255), l = 0.299 * r + 0.587 * g + 0.114 * b;
      d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; hist[Math.min(63, l >> 2)]++; if (l >= 250) hi++; else if (l <= 5) lo++; }
    pc.putImageData(img, 0, 0); C.hi = hi / NP * 100; C.lo = lo / NP * 100; rear.refresh();
  }
  /* ---- 3D ---- */
  const xOf = (d) => 5.4 - 8.9 * Math.log(clamp(d, 0.5, 20) / 0.5) / Math.log(40), AZ = 0.5;
  const tp = tripod(X, 1.5, 0.8); X.add(tp.g, 6.7, 0, AZ); const cam = dslr(X, 1); cam.g.position.y = 1.5; cam.g.rotation.y = -Math.PI / 2; tp.g.add(cam.g);
  const rear = planeTex(X, 0.62, 0.41, pcv, { basic: true }); rear.rotation.y = Math.PI; cam.back.add(rear); rear.position.z = -0.008;
  X.tag(tp.g, "DSLR камер штатив дээр — дарж зураг авах", () => shoot());
  // объект: цэцэрлэгийн одой (сандал дээр)
  const gn = new T.Group(); X.add(gn, xOf(2), 0, AZ, Math.PI / 2);
  gn.add(X.cyl(0.5, 0.55, 0.8, "#6b4a2b", { r: 0.7, seg: 20 }));
  const gb = X.lathe([[0, 0], [0.34, 0], [0.38, 0.3], [0.28, 0.66], [0.17, 0.8], [0, 0.82]], "#2563eb", { r: 0.6 }); gb.position.y = 0.8; gn.add(gb);
  const belt = X.cyl(0.365, 0.375, 0.07, "#1f2937", { seg: 24 }); belt.position.y = 1.12; gn.add(belt);
  const hd = X.sphere(0.22, "#f2c9a0", { r: 0.7 }); hd.position.y = 1.78; gn.add(hd);
  const beard = new T.Mesh(new T.ConeGeometry(0.2, 0.42, 14), X.mat("#f8fafc", { r: 0.9 })); beard.rotation.x = Math.PI; beard.position.set(0, 1.54, 0.12); gn.add(beard);
  const hat = new T.Mesh(new T.ConeGeometry(0.25, 0.62, 18), X.mat("#dc2626", { r: 0.6 })); hat.position.y = 2.2; gn.add(hat);
  const nose = X.sphere(0.055, "#e9a07a", { seg: 10 }); nose.position.set(0, 1.76, 0.22); gn.add(nose); X.tag(gn, "Гол объект — камераас 2 м");
  // сэнс
  const fg = new T.Group(); X.add(fg, xOf(5), 0, AZ - 1.1, Math.PI / 2);
  fg.add(X.cyl(0.42, 0.46, 0.08, "#374151", { seg: 20 })); const fpole = X.cyl(0.045, 0.045, 1.7, "#9ca3af", { m: 0.8, r: 0.3, seg: 10 }); fpole.position.y = 0.06; fg.add(fpole);
  const fh = new T.Group(); fh.position.y = 1.8; fg.add(fh); const mot = X.cyl(0.14, 0.12, 0.3, "#374151", { seg: 14 }); mot.rotation.x = Math.PI / 2; mot.position.z = -0.3; fh.add(mot);
  [0.04, -0.08].forEach((z) => { const cg = new T.Mesh(new T.TorusGeometry(0.52, 0.018, 6, 36), X.mat("#d1d5db", { m: 0.7, r: 0.3 })); cg.position.z = z; fh.add(cg); });
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; fh.add(rod(X, 0.008, "#d1d5db", { m: 0.7 }, [0, 0, 0.05], [Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.04])); }
  const blades = new T.Group(); fh.add(blades); for (let i = 0; i < 3; i++) { const b = X.box(0.2, 0.42, 0.02, "#1d4ed8", { r: 0.4 }); b.position.y = 0.06; const h = new T.Group(); h.rotation.z = i * TAU / 3; b.rotation.y = 0.3; h.add(b); blades.add(h); }
  const hubc = X.cyl(0.07, 0.07, 0.08, "#111827", { seg: 12 }); hubc.rotation.x = Math.PI / 2; hubc.position.z = -0.04; blades.add(hubc); X.tag(fg, "Сэнс — 5 м; 240 эрг/мин (хөдөлгөөний бүдэгрэл)");
  // мод, байшин, дэвсгэр
  const tr = new T.Group(); X.add(tr, xOf(12), 0, AZ - 2.0); tr.add(X.cyl(0.09, 0.12, 0.9, "#6b4a2b", { seg: 8 })); [[0, 1.3, 0.6], [0.2, 1.9, 0.42]].forEach(([x, y, r]) => { const s = new T.Mesh(new T.IcosahedronGeometry(r, 1), X.mat("#2f7d3a", { flat: true, r: 0.9 })); s.position.set(x, y, 0); tr.add(s); }); X.tag(tr, "Мод — 12 м");
  const hs = new T.Group(); X.add(hs, xOf(15), 0, AZ + 1.5, Math.PI / 2); hs.add(X.box(1.5, 1.0, 1.1, "#f0e2c4", { r: 0.8 })); const roof = new T.Mesh(new T.CylinderGeometry(0.02, 0.86, 0.6, 3, 1), X.mat("#b3432b", { r: 0.7, flat: true })); roof.rotation.set(Math.PI / 2, 0, Math.PI / 2); roof.scale.set(1, 1.7 / 1.5, 1); roof.geometry.rotateX(0);
  const roof2 = new T.Mesh(new T.ConeGeometry(1.15, 0.6, 4), X.mat("#b3432b", { r: 0.7, flat: true })); roof2.rotation.y = Math.PI / 4; roof2.scale.set(1, 1, 0.78); roof2.position.y = 1.3; hs.add(roof2);
  const door = X.box(0.3, 0.6, 0.03, "#6b4423"); door.position.z = 0.56; hs.add(door); [-0.48, 0.48].forEach((x) => { const w = X.box(0.3, 0.3, 0.03, "#9ed0f0", { r: 0.2 }); w.position.set(x, 0.42, 0.56); hs.add(w); }); X.tag(hs, "Байшин — 15 м");
  const bcv = canvas(400, 256), bcx = bcv.getContext("2d"); (() => { const sv = C.theta; DRAW.bg(bcx, 200, 128, 2.2); bcx.setTransform(1, 0, 0, 1, 0, 0); C.theta = sv; })();
  const bd = planeTex(X, 5.2, 3.3, bcv, { r: 0.95 }); bd.rotation.y = Math.PI / 2; X.add(bd, -4.0, 1.75, AZ); X.add(X.box(0.08, 3.5, 5.3, "#111827"), -4.06, 0, AZ); X.tag(bd, "Алсын дэвсгэр — уулс (∞)");
  const sb = lightStand(X, "soft"); sb.setH(3.2); X.add(sb.g, -1.5, 0, -2.75); sb.head.lookAt(xOf(2), 1.5, AZ); X.tag(sb.g, "Гэрэл — орчны гэрэлтүүлэг (EV)");
  const ubox = new T.BoxGeometry(1, 1, 1); ubox.translate(0, 0.5, 0);
  const zone = new T.Mesh(ubox, new T.MeshBasicMaterial({ color: X.col("#22c55e"), transparent: true, opacity: 0.14, depthWrite: false, toneMapped: false })); zone.renderOrder = 4; X.add(zone, 0, 0.02, AZ - 0.2);
  const fpl = new T.Mesh(ubox, new T.MeshBasicMaterial({ color: X.col("#86efac"), transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false })); fpl.scale.set(0.03, 2.9, 3.9); fpl.renderOrder = 5; X.add(fpl, 0, 0.02, AZ - 0.2);
  X.add(X.box(9.3, 0.02, 0.24, "#fde047", { r: 0.5 }), 0.95, 0, 2.85); [0.5, 1, 2, 5, 10, 20].forEach((d) => { X.add(X.box(0.03, 0.03, 0.34, "#111827"), xOf(d), 0, 2.85); X.label(d + " м", [xOf(d), 0.3, 2.85]); });
  X.label("Камер", [6.7, 2.75, AZ]); const fl = X.label("Фокус", fpl); X.label("Гүний тодролын бүс", [0.95, 3.3, AZ - 2.0]);
  function place() { const n = xOf(C.near / 1000), f = xOf(isFinite(C.far) ? C.far / 1000 : 20); zone.position.x = (n + f) / 2; zone.scale.set(Math.max(0.04, n - f), 2.8, 3.8); zone.visible = fpl.visible = !!X.p.zone; fl.show(!!X.p.zone); fpl.position.x = xOf(X.p.fd); fpl.position.y = 0.02; fl.set("Фокус " + X.p.fd + " м"); sb.em.emissiveIntensity = 0.15 + (X.p.ev - 3) / 13 * 2.2; }
  const dofTxt = () => `${nf(C.near / 1000, 2)} – ${isFinite(C.far) ? nf(C.far / 1000, 2) : "∞"}`;
  const expTxt = () => Math.abs(C.d) < 0.34 ? "зөв" : C.d > 0 ? "хэт гэрэлтсэн" : "дутуу гэрэлтсэн";
  function shoot() { noise(); fanPh = Math.random() * TAU; need = true; D.dirty(); flash = 0.35; const p = X.p;
    X.row(["f/" + p.ap, shN(p.sh), p.iso, +C.d.toFixed(2), +(C.near / 1000).toFixed(2), isFinite(C.far) ? +(C.far / 1000).toFixed(2) : "∞", +C.mbpx.toFixed(1)]); X.step(6);
    const sharp = (d) => d * 1000 >= C.near && d * 1000 <= C.far;
    X.result(`f/${p.ap}, ${shN(p.sh)}, ISO ${p.iso}: экспозиц <b>${C.d >= 0 ? "+" : ""}${nf(C.d, 1)} шат</b> (${expTxt()}). Гүний тодрол ${dofTxt()} м — одой ${sharp(2) ? "тод" : "бүдэг"}, сэнс ${sharp(5) ? "тод" : "бүдэг"}, байшин ${sharp(15) ? "тод" : "бүдэг"}. Сэнсний үзүүр мэдрэгч дээр ${nf(C.mb, 2)} мм (${nf(C.mbpx, 0)} px) зурайна — ${C.mbpx < 3 ? "хөдөлгөөн «хөлдсөн»" : "хөдөлгөөний бүдэгрэлтэй"}. ISO ${p.iso}-ийн шуугиан σ ≈ ${nf(1.1 * Math.sqrt(p.iso / 100), 1)} түвшин.`); }
  const nearest = (list, v, key = (q) => q) => list.reduce((a, b) => Math.abs(Math.log2(key(b) / v)) < Math.abs(Math.log2(key(a) / v)) ? b : a);
  D.draw = (c, W, H) => {
    if (need) render(); const p = X.p;
    chrome(c, W, H, "Камерын зураг · 36 × 24 мм мэдрэгч", `f/${p.ap} · ${shN(p.sh)} · ISO ${p.iso} · ${p.fl} мм`);
    c.imageSmoothingEnabled = true; c.drawImage(pcv, 16, 46, 588, 392); c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(16, 46, 588, 392);
    c.strokeStyle = "rgba(134,239,172,.9)"; c.lineWidth = 2; c.strokeRect(310 - 22, 242 - 16, 44, 32);
    if (C.hi > 2) tx(c, `⚠ ${nf(C.hi, 0)}% хэт цайсан`, 28, 66, { s: 15, w: 700, c: "#fecaca" }); if (C.lo > 20) tx(c, `⚠ ${nf(C.lo, 0)}% харласан`, 28, 66, { s: 15, w: 700, c: "#fde68a" });
    pnl(c, 16, 450, 588, 164, "Гүний тодрол (DOF)", dofTxt() + " м");
    const LX = (d) => 40 + 540 * Math.log(clamp(d, 0.5, 100) / 0.5) / Math.log(200), by = 520;
    line(c, 40, by, 580, by, "#475569", 2); [0.5, 1, 2, 5, 10, 20, 50, 100].forEach((d) => { line(c, LX(d), by - 5, LX(d), by + 5, "#64748b"); tx(c, d, LX(d), by + 18, { s: 12, c: "#7c8aa5", a: "center" }); });
    const xn = LX(C.near / 1000), xf = LX(isFinite(C.far) ? C.far / 1000 : 100); c.fillStyle = "rgba(34,197,94,.35)"; c.fillRect(xn, by - 22, Math.max(2, xf - xn), 44); line(c, LX(p.fd), by - 30, LX(p.fd), by + 30, "#86efac", 2.5);
    [[2, "одой"], [5, "сэнс"], [15, "байшин"]].forEach(([d, n]) => { const ok = d * 1000 >= C.near && d * 1000 <= C.far; c.beginPath(); c.arc(LX(d), by, 6, 0, TAU); c.fillStyle = ok ? "#22c55e" : "#f87171"; c.fill(); tx(c, n, LX(d), by - 36, { s: 13, w: 700, c: ok ? "#86efac" : "#fca5a5", a: "center" }); });
    tx(c, `Гиперфокал H = ${nf(C.H / 1000, 2)} м · бүдэгрэлийн тойрог: сэнс ${nf(C.blur(5), 3)} мм, байшин ${nf(C.blur(15), 3)} мм (c = 0.03 мм)`, 30, 590, { s: 13, c: "#94a3b8" });
    pnl(c, 620, 46, 388, 184, "Гистограмм", "гэрэлтэлт 0–255");
    const hm = Math.max(1, ...hist) * 0.75; for (let i = 0; i < 64; i++) { const h = Math.min(140, hist[i] / hm * 140); c.fillStyle = i < 2 || i > 61 ? "#f87171" : "#93c5fd"; c.fillRect(636 + i * 5.6, 220 - h, 4.6, h); }
    pnl(c, 620, 242, 388, 112, "Экспозиц хэмжигч", expTxt());
    for (let i = -3; i <= 3; i++) { const x = 814 + i * 52; line(c, x, 296, x, 310, "#94a3b8", 2); tx(c, i > 0 ? "+" + i : i, x, 326, { s: 13, c: "#94a3b8", a: "center", m: true }); } line(c, 658, 303, 970, 303, "#475569", 2);
    const mx = 814 + clamp(C.d, -3.2, 3.2) * 52; c.beginPath(); c.moveTo(mx, 296); c.lineTo(mx - 9, 278); c.lineTo(mx + 9, 278); c.closePath(); c.fillStyle = Math.abs(C.d) < 0.34 ? "#22c55e" : "#f59e0b"; c.fill();
    tx(c, (C.d >= 0 ? "+" : "") + nf(C.d, 1) + " шат", 994, 340, { s: 14, w: 700, a: "right", m: true });
    pnl(c, 620, 366, 388, 248, "Тооцоо");
    [["EV (тохиргоо) = log₂(N²/t)", nf(C.evSet, 1)], ["EV (орчин, ISO " + p.iso + ")", nf(p.ev + Math.log2(p.iso / 100), 1)], ["Харах өнцөг (хэвтээ)", nf(2 * Math.atan(18 / p.fl) / RAD, 1) + "°"], ["Хөдөлгөөний бүдэгрэл", nf(C.mb, 2) + " мм · " + nf(C.mbpx, 0) + " px"], ["Сэнсний эргэх өнцөг", nf(C.theta / RAD, 0) + "°"], ["Шуугиан σ", nf(1.1 * Math.sqrt(p.iso / 100), 1) + " түвшин"]].forEach(([n, v], i) => { tx(c, n, 634, 404 + i * 34, { s: 14, c: "#94a3b8" }); tx(c, v, 994, 404 + i * 34, { s: 15, w: 700, a: "right", m: true }); });
  };
  return {
    title: "Экспозицийн гурвалжин: диафрагм, хөшиг, ISO",
    goal: "Диафрагм, хөшигний хурд, ISO гурвын хослолоор зургийн <b>гэрэлтэлт</b>, <b>гүний тодрол</b>, <b>хөдөлгөөний бүдэгрэл</b>, <b>шуугиан</b> хэрхэн өөрчлөгдөхийг тооцоолж, ижил экспозиц өгөх өөр өөр хослолыг харьцуулна.",
    kit: ["DSLR камер (36 × 24 мм мэдрэгч), штатив", "Гол объект (2 м), сэнс (5 м), мод (12 м), байшин (15 м), алсын дэвсгэр", "Зайн тууз, студийн гэрэл", "Зураг харах дэлгэц (гистограмм, экспозиц хэмжигч)"],
    theory: "<b>Экспозицийн утга</b>: EV = log₂(N²/t); зөв экспозиц: EV = EV<sub>орчин</sub> + log₂(ISO/100). 1 шат (stop) = гэрэл 2 дахин. N-ийн эгнээ 1.8 → 2.8 → 4 → 5.6 … алхам бүр гэрлийг 2 дахин бууруулна.<br><b>Гүний тодрол</b>: гиперфокал зай H = f²/(N·c) + f; ойрын хязгаар D<sub>n</sub> = s(H − f)/(H + s − 2f); холын хязгаар D<sub>f</sub> = s(H − f)/(H − s) (s ≥ H бол ∞). c = 0.03 мм — бүдэгрэлийн зөвшөөрөгдөх тойрог.<br><b>Бүдэгрэлийн тойрог</b> d зайд: b = f²·|d − s| / (N·d·(s − f)).<br><b>Хөдөлгөөн</b>: мэдрэгч дээрх зураас = v·t·f/d (v = ω·r).<br><b>Шуугиан</b> ∝ √(ISO/100).",
    safety: "Камерыг нар, хүчтэй гэрэл рүү шууд бүү чиглүүл. Штативын хөлийг бүрэн түгжиж, оосрыг хүзүүндээ зүү. Эргэж буй сэнсэнд гар бүү хүргэ.",
    steps: ["«Гэрэл хэмжих» товчоор зөв экспозицийг тохируул (хэмжигч 0 дээр)", "Диафрагмыг f/1.8 → f/22 болгож гүний тодролын бүс ба арын бүдэгрэлийг ажигла", "Хөшигний хурдыг өөрчилж сэнсний далбааны бүдэгрэлийг ажигла", "ISO-г өсгөж шуугиан ба гистограммыг ажигла", "Фокусын зай, линзний фокусын уртыг өөрчилж аль объект тод гарахыг шалга", "«Тэнцүү экспозиц» товчийг хэд дарж ижил гэрэлтэлттэй өөр хослолуудыг харьцуул", "«Зураг авах» товчоор үр дүнгээ бүртгэ"],
    params: [
      { k: "ap", n: "Диафрагм", opts: AP.map((n) => [n, "f/" + n]), v: 5.6 }, { k: "sh", n: "Хөшигний хурд", opts: SH.map(([t, n]) => [t, n + " с"]), v: 1 / 125 }, { k: "iso", n: "ISO", opts: ISO.map((n) => [n, "ISO " + n]), v: 100 },
      { k: "fl", n: "Линзний фокусын урт", opts: [[24, "24 мм (өргөн)"], [35, "35 мм"], [50, "50 мм (энгийн)"], [85, "85 мм (хөрөг)"], [135, "135 мм (теле)"]], v: 50 },
      { k: "fd", n: "Фокусын зай", u: "м", min: 0.5, max: 20, step: 0.1, v: 2 }, { k: "ev", n: "Орчны гэрэл (EV₁₀₀)", min: 3, max: 16, step: 0.5, v: 12 },
      { k: "zone", n: "Гүний тодролын бүсийг харуулах", bool: true, v: true },
    ],
    actions: [{ k: "shoot", n: "Зураг авах", icon: "zap", pri: true }, { k: "meter", n: "Гэрэл хэмжих", icon: "timer" }, { k: "equiv", n: "Тэнцүү экспозиц", icon: "shuffle" }],
    chart: { x: "Диафрагм, f/N", y: "Зай, м", yr: [0, 30], series: [{ n: "Ойрын хязгаар", c: "#2563eb" }, { n: "Холын хязгаар (≤ 30)", c: "#e11d48" }], type: "both" },
    cols: ["Диафрагм", "Хөшиг", "ISO", "Δ, шат", "Тод: ойр, м", "хол, м", "Хөдөлгөөн, px"],
    view: { pos: [0.2, 7.6, 15.8], target: [-0.4, 1.5, -0.2] },
    reset() { noise(); eqN = 0; calc(); X.result(null); },
    onParam(k) { if (k === "ap") X.step(1); if (k === "sh") X.step(2); if (k === "iso") X.step(3); if (k === "fd" || k === "fl") X.step(4); calc(); },
    onAction(k) {
      const p = X.p;
      if (k === "shoot") shoot();
      if (k === "meter") { const tgt = p.ap * p.ap / 2 ** (p.ev + Math.log2(p.iso / 100)), s = nearest(SH, tgt, (q) => q[0]); X.setParam("sh", s[0]); calc(); X.step(0); X.note(`Гэрэл хэмжигч: f/${p.ap}, ISO ${p.iso}-д ${s[1]} с`); }
      if (k === "equiv") { const i = AP.indexOf(p.ap), n2 = AP[(i + 1) % AP.length], t2 = p.sh * (n2 / p.ap) ** 2, s = nearest(SH, t2, (q) => q[0]); X.setParam("ap", n2); X.setParam("sh", s[0]); calc(); eqN++; if (eqN >= 2) X.step(5);
        X.row(["f/" + n2, s[1] + " с", p.iso, +C.d.toFixed(2), +(C.near / 1000).toFixed(2), isFinite(C.far) ? +(C.far / 1000).toFixed(2) : "∞", +C.mbpx.toFixed(1)]);
        X.result(`Тэнцүү экспозиц: f/${n2} + ${s[1]} с — гэрэлтэлт бараг ижил (Δ = ${nf(C.d, 1)} шат), харин гүний тодрол ${dofTxt()} м, хөдөлгөөний бүдэгрэл ${nf(C.mbpx, 0)} px болж өөрчлөгдлөө.`); }
    },
    tick(dt, tm) { blades.rotation.z -= dt * 11; if (flash > 0) { flash -= dt; cam.rec.material.emissiveIntensity = flash > 0 ? 3 : 0.2; } D.tick(dt); },
    read: () => [["Экспозиц", (C.d >= 0 ? "+" : "") + nf(C.d, 1), "шат"], ["EV", nf(C.evSet, 1)], ["Гиперфокал", nf(C.H / 1000, 2), "м"], ["Тод бүс", dofTxt(), "м"], ["Бүдэгрэл", nf(C.mbpx, 0), "px"], ["Харах өнцөг", nf(2 * Math.atan(18 / X.p.fl) / RAD, 0), "°"]],
    snap: () => ({ sd: seed, ph: +fanPh.toFixed(3) }),
    load(s) { if (!s) return; if (s.sd && s.sd !== seed) { seed = s.sd - 1; noise(); } fanPh = s.ph ?? fanPh; calc(); },
  };
};

/* ============================================================================================
   5. light — Студийн гэрэлтүүлэг
   ============================================================================================ */
function kelvin(K) { const t = K / 100; let r, g, b; if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307; } else { r = 329.698727446 * (t - 60) ** -0.1332047592; g = 288.1221695283 * (t - 60) ** -0.0755148492; b = 255; } return [clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255)]; }
M.light = (X) => {
  const T = X.T, D = mkMon(X, -5.0, -1.7, 0.5, { title: "Гэрлийн төлөвлөгөө — дэлгэц" }), GL = sceneLights(X);
  const CX = 1.3, CZ = -0.5, HY = 2.75, I0 = 4000, FD = 1.5, BD = 1.2, WB = kelvin(5600);
  const PRE = { rem: ["Рембрандт", 45, 40, 80, 15, 30, 10], but: ["Эрвээхэй (butterfly)", 0, 50, 80, 25, 20, 30], split: ["Хуваасан (split)", 90, 5, 80, 0, 0, 5], loop: ["Гогцоо (loop)", 30, 30, 75, 35, 30, 30], hi: ["Цайвар өнгө аяс (high-key)", 20, 30, 90, 80, 50, 100], lo: ["Бараан өнгө аяс (low-key)", 70, 35, 60, 0, 35, 0], custom: ["Өөрийн тохиргоо"] };
  /* ---- манекен ---- */
  const bm = ownMat(X, "#d9d2c8", { r: 0.85, env: 0.06 }), bust = new T.Group(); X.add(bust, CX, 0, CZ);
  bust.add(X.cyl(0.5, 0.6, 1.0, "#1f2937", { r: 0.5 }));
  const tor = new T.Mesh(new T.LatheGeometry([[0.001, 0], [0.86, 0], [0.97, 0.22], [0.92, 0.5], [0.6, 0.76], [0.27, 0.9], [0.22, 1.0], [0.21, 1.32]].map(([r, y]) => new T.Vector2(r, y)), 36), bm); tor.scale.z = 0.58; tor.position.y = 1.0; bust.add(tor);
  const head = new T.Mesh(new T.SphereGeometry(0.5, 40, 30), bm); head.scale.set(0.8, 1.04, 0.9); head.position.y = HY; bust.add(head);
  const jaw = new T.Mesh(new T.SphereGeometry(0.34, 24, 18), bm); jaw.scale.set(0.9, 0.9, 0.95); jaw.position.set(0, HY - 0.26, 0.1); bust.add(jaw);
  const nose = new T.Mesh(new T.ConeGeometry(0.085, 0.3, 12), bm); nose.rotation.x = 0.55; nose.position.set(0, HY - 0.06, 0.47); bust.add(nose);
 
  [-1, 1].forEach((s) => { const e = new T.Mesh(new T.SphereGeometry(0.1, 12, 10), bm); e.scale.set(0.4, 1, 0.7); e.position.set(s * 0.41, HY - 0.02, 0); bust.add(e); });
  X.tag(bust, "Манекен — зураг авахуулагч");
  const bdm = ownMat(X, "#8d929b", { r: 0.95, env: 0.05 }), bdp = new T.Mesh(new T.PlaneGeometry(7.4, 5.2), bdm); X.add(bdp, CX, 2.6, -3.35); X.tag(bdp, "Дэвсгэр цаас");
  const roll = X.cyl(0.12, 0.12, 7.6, "#374151", { seg: 12 }); roll.rotation.z = Math.PI / 2; X.add(roll, CX + 3.8, 5.25, -3.35);
  const tp = tripod(X, 2.3, 0.8); X.add(tp.g, CX, 0, 2.9); const cam = dslr(X, 0.9); cam.g.position.y = 2.3; cam.g.rotation.y = Math.PI; tp.g.add(cam.g); X.tag(tp.g, "Камер — 5600 K цагаан баланс");
  /* ---- гэрлүүд ---- */
  const tgt = new T.Object3D(); X.add(tgt, CX, HY, CZ);
  const mkSpot = (ang, pen, shadow) => { const l = new T.SpotLight(X.col("#ffffff"), 0, 0, ang, pen, 1); l.target = tgt; if (shadow) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0015; l.shadow.camera.near = 0.6; l.shadow.camera.far = 12; } X.g.add(l); return l; };
  const LS = { key: { st: lightStand(X, "soft"), l: mkSpot(0.55, 0.6, true), n: "Гол гэрэл (key)" }, fill: { st: lightStand(X, "umb"), l: mkSpot(0.6, 0.8), n: "Дүүргэгч гэрэл (fill)" }, back: { st: lightStand(X, "spot"), l: mkSpot(0.32, 0.5, true), n: "Арын гэрэл (rim)" } };
  // Арын гэрэл: манекенд сүүдэр үүсгэж, хүрээ нь толгойн ард зогсоно (2.5 м-т толгой, 4.6 м-ээс цааш гэрэлгүй) —
  // толгойгоор нэвтэрч тавцан дээр гэрлийн толбо үүсгэхгүй (сүүдэргүй төхөөрөмж дээр ч)
  const BKD = 2.5, BKR = 4.6, BKA = 1 - BKD / BKR; LS.back.l.distance = BKR; LS.back.l.shadow.mapSize.set(512, 512);
  Object.values(LS).forEach((o, i) => { X.g.add(o.st.g); X.tag(o.st.g, o.n); const an = new T.Object3D(); an.position.y = i === 2 ? 0.95 : 0.15; o.st.head.add(an); o.lb = X.label(o.n, an); });
  const bgT = new T.Object3D(); X.add(bgT, CX, 2.6, -3.35); const bgL = new T.SpotLight(X.col("#ffffff"), 0, 0, 0.9, 0.9, 1); bgL.target = bgT; X.add(bgL, CX, 0.5, CZ - 1.5);
  const bgp = new T.Group(); X.add(bgp, CX, 0, CZ - 1.5); bgp.add(X.cyl(0.3, 0.34, 0.08, "#111827", { seg: 14 })); const bgc = X.cyl(0.16, 0.2, 0.4, "#111827", { seg: 14 }); bgc.rotation.x = -0.9; bgc.position.y = 0.3; bgp.add(bgc); X.tag(bgp, "Дэвсгэрийн гэрэл");
  const rv = (d) => 2.0 + (d - 0.5) * 0.72;
  let S = { Ek: 0, Ef: 0, Eb: 0, ratio: 0, stops: 0, ev: 0, fn: 0, lit: 0, side: 1, pat: "", col: [1, 1, 1], dirs: [] }, work = false, busyPre = false;
  const pcv = canvas(128, 128), pctx = pcv.getContext("2d"), pimg = pctx.createImageData(128, 128);
  function put(o, a, el, r) { const ar = a * RAD, er = el * RAD, x = CX + r * Math.cos(er) * Math.sin(ar), y = HY + r * Math.sin(er), z = CZ + r * Math.cos(er) * Math.cos(ar);
    o.st.g.position.set(x, 0, z); o.st.setH(Math.max(0.8, y)); o.st.head.lookAt(CX, HY, CZ); o.l.position.set(x, Math.max(0.8, y), z); return [Math.cos(er) * Math.sin(ar), Math.sin(er), Math.cos(er) * Math.cos(ar)]; }
  function upd() {
    const p = X.p, sg = p.ka >= 0 ? 1 : -1, k = kelvin(p.kt), cr = k.map((v, i) => v / WB[i]), cm = Math.max(...cr), col = cr.map((v) => v / cm), hex = rgb2hex(col[0] * 255, col[1] * 255, col[2] * 255);
    const dk = put(LS.key, p.ka, p.kh, rv(p.kd)), df = put(LS.fill, Math.abs(p.ka) < 12 ? -28 : -sg * 32, 8, rv(FD)), db = put(LS.back, -sg * 142, 38, BKD);
    S.Ek = I0 * p.kp / 100 / (p.kd * p.kd); S.Ef = I0 * p.fp / 100 / (FD * FD); S.Eb = I0 * p.bp / 100 / (BD * BD); S.col = col; S.dirs = [dk, df, db];
    S.ratio = S.Ef > 1 ? S.Ek / S.Ef : Infinity; S.stops = S.Ef > 1 && S.Ek > 1 ? Math.log2(S.Ek / S.Ef) : Infinity;
    const Em = S.Ek * Math.max(0, dk[2]) + S.Ef * Math.max(0, df[2]); S.Em = Em; S.ev = Em > 1 ? Math.log2(Em / 2.5) : 0; S.fn = Em > 1 ? Math.sqrt(2 ** S.ev / 125) : 0;
    LS.key.l.intensity = S.Ek / 1500; LS.fill.l.intensity = S.Ef / 1500; LS.back.l.intensity = S.Eb / 1500 / BKA; bgL.intensity = p.bg / 100 * 2.4;
    [LS.key, LS.fill].forEach((o) => { o.l.color.copy(X.col(hex)); o.st.em.emissive.copy(X.col(hex)); }); LS.key.st.em.emissiveIntensity = 0.1 + p.kp / 100 * 2; LS.fill.st.em.emissiveIntensity = 0.1 + p.fp / 100 * 2; LS.back.st.em.emissiveIntensity = 0.1 + p.bp / 100 * 2;
    LS.key.lb.set(`Гол гэрэл · ${Math.round(S.Ek)} лк`); LS.fill.lb.set(`Дүүргэгч · ${Math.round(S.Ef)} лк`); LS.back.lb.set(`Арын гэрэл · ${Math.round(S.Eb)} лк`);
    const a = Math.abs(p.ka); S.pat = a < 12 ? (p.kh >= 35 ? "Эрвээхэй (butterfly)" : "Нүүрэн (flat)") : a < 38 ? "Гогцоо (loop)" : a < 68 ? (p.kh >= 25 ? "Рембрандт" : "Хажуугийн (short/broad)") : "Хуваасан (split)";
    // бөмбөрцөг нүүрний урьдчилсан тооцоо (Ламберт): пиксел бүрд n·L
    const d = pimg.data, ex = Math.max(200, Em) * 1.15, E = [S.Ek, S.Ef, S.Eb]; let lit = 0, tot = 0, sl = 0, sr = 0, nl = 0, nr = 0;
    for (let y = 0, i = 0; y < 128; y++) for (let x = 0; x < 128; x++, i += 4) { const nx = (x - 63.5) / 60, ny = -(y - 63.5) / 60, r2 = nx * nx + ny * ny; if (r2 > 1) { d[i + 3] = 0; continue; } const nz = Math.sqrt(1 - r2); let er = 0, eg = 0, eb = 0, kk = 0;
      for (let q = 0; q < 3; q++) { const L_ = S.dirs[q], dt = Math.max(0, nx * L_[0] + ny * L_[1] + nz * L_[2]) * E[q]; if (q === 0) kk = dt; if (q < 2) { er += dt * col[0]; eg += dt * col[1]; eb += dt * col[2]; } else { er += dt; eg += dt; eb += dt; } }
      const l = (er + eg + eb) / 3; tot++; if (kk > 0) lit++; if (nx < -0.15) { sl += l; nl++; } else if (nx > 0.15) { sr += l; nr++; }
      d[i] = 255 * Math.min(1, er / ex * 0.5) ** (1 / 2.2); d[i + 1] = 255 * Math.min(1, eg / ex * 0.5) ** (1 / 2.2); d[i + 2] = 255 * Math.min(1, eb / ex * 0.5) ** (1 / 2.2); d[i + 3] = 255; }
    pctx.putImageData(pimg, 0, 0); S.lit = lit / tot * 100; const a1 = sl / Math.max(1, nl), a2 = sr / Math.max(1, nr); S.side = Math.max(a1, a2) / Math.max(1, Math.min(a1, a2));
    const pts = []; for (let q = 0.5; q <= 3.001; q += 0.1) pts.push([+q.toFixed(1), I0 * p.kp / 100 / (q * q)]); X.plotSet(0, pts); X.chartCfg({ lines: [{ x: p.kd, n: p.kd + " м → " + Math.round(S.Ek) + " лк", c: "#e11d48" }] });
    D.dirty();
  }
  function dim() { if (!GL.ok) return; if (work) GL.restore(); else { GL.hemi.intensity = 0.1; GL.sun.intensity = 0.05; GL.fill.intensity = 0.03; } }
  const ratioTxt = () => isFinite(S.ratio) ? (S.ratio >= 1 ? nf(S.ratio, 1) + " : 1" : "1 : " + nf(1 / S.ratio, 1)) : "∞ : 1";
  D.draw = (c, W, H) => {
    const p = X.p; chrome(c, W, H, "Гэрлийн төлөвлөгөө · гурван цэгийн гэрэлтүүлэг", S.pat);
    pnl(c, 16, 46, 400, 568, "Дээрээс харсан байрлал", "1 м ≈ 60 px");
    const ox = 216, oy = 300; c.fillStyle = "#475569"; c.fillRect(ox - 150, 84, 300, 8); tx(c, "дэвсгэр", ox, 104, { s: 12, c: "#94a3b8", a: "center" });
    [1, 2, 3].forEach((r) => { c.beginPath(); c.arc(ox, oy, r * 60, 0, TAU); c.strokeStyle = "#1c2840"; c.lineWidth = 1; c.stroke(); tx(c, r + " м", ox + r * 60 + 3, oy - 8, { s: 11, c: "#64748b" }); });
    c.beginPath(); c.ellipse(ox, oy, 20, 15, 0, 0, TAU); c.fillStyle = "#d9d2c8"; c.fill(); c.beginPath(); c.moveTo(ox - 5, oy + 14); c.lineTo(ox, oy + 24); c.lineTo(ox + 5, oy + 14); c.fill();
    const sg = p.ka >= 0 ? 1 : -1, items = [[p.ka, p.kd, "#fbbf24", "Гол", S.Ek], [Math.abs(p.ka) < 12 ? -28 : -sg * 32, FD, "#93c5fd", "Дүүргэгч", S.Ef], [-sg * 142, BD, "#f0abfc", "Арын", S.Eb]];
    items.forEach(([a, dd, cc, n, E]) => { const x = ox + Math.sin(a * RAD) * dd * 60, y = oy + Math.cos(a * RAD) * dd * 60; line(c, x, y, ox, oy, cc + (E > 1 ? "aa" : "33"), E > 1 ? 2 : 1, [6, 4]); c.save(); c.translate(x, y); c.rotate(Math.atan2(oy - y, ox - x)); c.fillStyle = E > 1 ? cc : "#475569"; c.fillRect(-16, -11, 16, 22); c.beginPath(); c.moveTo(0, -11); c.lineTo(12, -17); c.lineTo(12, 17); c.lineTo(0, 11); c.fill(); c.restore(); tx(c, `${n} ${Math.round(E)} лк`, clamp(x, 70, 350), y + (y > oy ? 30 : -26), { s: 13, w: 700, c: cc, a: "center" }); });
    c.fillStyle = "#e2e8f0"; c.fillRect(ox - 14, oy + 196, 28, 18); c.fillRect(ox - 6, oy + 186, 12, 10); tx(c, "камер", ox, oy + 228, { s: 12, c: "#94a3b8", a: "center" });
    tx(c, `Гол гэрлийн өнцөг ${p.ka}°, өндөр ${p.kh}°, зай ${p.kd} м`, 30, 574, { s: 14, c: "#cbd5e1" }); tx(c, `Өнгөний температур ${p.kt} K → RGB(${S.col.map((v) => Math.round(v * 255)).join(", ")})`, 30, 598, { s: 13, c: "#94a3b8" });
    pnl(c, 432, 46, 330, 300, "Кадр · гуравны дүрэм", { wide: "ерөнхий план", med: "дунд план", close: "ойрын план" }[p.shot]);
    const fx = 447, fy = 80, fw = 300, fh = 200, sc = { wide: 0.42, med: 0.8, close: 1.75 }[p.shot], hx = fx + fw / 2, hy = fy + fh / 3 + 6 * sc, hr = 44 * sc;
    c.save(); c.beginPath(); c.rect(fx, fy, fw, fh); c.clip(); const bgv = Math.round(30 + p.bg * 1.9); c.fillStyle = `rgb(${bgv},${bgv},${Math.round(bgv * 1.04)})`; c.fillRect(fx, fy, fw, fh);
    const tv = Math.round(40 + Math.min(1, S.Em / Math.max(200, S.Em) * 0.5) * 140); c.fillStyle = `rgb(${tv},${Math.round(tv * 0.97)},${Math.round(tv * 0.92)})`; c.beginPath(); c.ellipse(hx, hy + hr * 3.1, hr * 2.3, hr * 1.5, 0, 0, TAU); c.fill(); c.fillRect(hx - hr * 0.45, hy + hr * 0.6, hr * 0.9, hr * 1.4);
    c.drawImage(pcv, hx - hr * 1.07, hy - hr * 1.07, hr * 2.14, hr * 2.14); c.restore();
    c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 1; [1, 2].forEach((i) => { line(c, fx + fw * i / 3, fy, fx + fw * i / 3, fy + fh, "rgba(255,255,255,.55)"); line(c, fx, fy + fh * i / 3, fx + fw, fy + fh * i / 3, "rgba(255,255,255,.55)"); }); c.strokeStyle = "#e2e8f0"; c.lineWidth = 2; c.strokeRect(fx, fy, fw, fh);
    tx(c, "Нүд дээд гуравны шугам дээр", 447, 300, { s: 13, c: "#94a3b8" }); tx(c, `Нүүрний гэрэлтсэн хэсэг ${nf(S.lit, 0)}%`, 447, 324, { s: 13, c: "#94a3b8" });
    pnl(c, 778, 46, 230, 300, "Гэрэл хэмжигч");
    tx(c, Math.round(S.Em), 893, 110, { s: 46, w: 800, c: "#7dffb2", a: "center", m: true }); tx(c, "лк (объект дээр)", 893, 146, { s: 13, c: "#94a3b8", a: "center" });
    [["EV₁₀₀", nf(S.ev, 1)], ["1/125 с, ISO 100", S.fn ? "f/" + nf(S.fn, 1) : "—"], ["Гол : дүүргэгч", ratioTxt()], ["Зөрүү", isFinite(S.stops) ? nf(S.stops, 1) + " шат" : "∞"]].forEach(([n, v], i) => { tx(c, n, 792, 190 + i * 38, { s: 13, c: "#94a3b8" }); tx(c, v, 996, 190 + i * 38, { s: 16, w: 700, a: "right", m: true }); });
    pnl(c, 432, 358, 576, 256, "Урвуу квадратын хууль  E = I / d²");
    const gx = 490, gy = 396, gw = 490, gh = 170, Imax = I0 * Math.max(10, p.kp) / 100 / 0.25, GX = (v) => gx + (v - 0.5) / 2.5 * gw, GY = (v) => gy + gh - Math.min(1, v / Imax) * gh;
    c.strokeStyle = "#334155"; c.lineWidth = 1; c.strokeRect(gx, gy, gw, gh); [0.5, 1, 1.5, 2, 2.5, 3].forEach((v) => { line(c, GX(v), gy, GX(v), gy + gh, "#1c2840"); tx(c, v + " м", GX(v), gy + gh + 14, { s: 12, c: "#7c8aa5", a: "center" }); });
    [0, 0.5, 1].forEach((f) => tx(c, Math.round(Imax * f), gx - 6, gy + gh - f * gh, { s: 11, c: "#7c8aa5", a: "right" }));
    c.beginPath(); for (let q = 0.5; q <= 3.001; q += 0.05) { const y = GY(I0 * p.kp / 100 / (q * q)); if (q === 0.5) c.moveTo(GX(q), y); else c.lineTo(GX(q), y); } c.strokeStyle = "#fbbf24"; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.arc(GX(p.kd), GY(S.Ek), 7, 0, TAU); c.fillStyle = "#e11d48"; c.fill(); tx(c, `${p.kd} м → ${Math.round(S.Ek)} лк`, Math.min(GX(p.kd) + 12, gx + gw - 150), GY(S.Ek) - 14, { s: 14, w: 700, c: "#fda4af" });
    tx(c, "Зайг 2 дахин ихэсгэхэд гэрэлтүүлэг 4 дахин (2 шат) буурна", 446, 598, { s: 13, c: "#94a3b8" });
  };
  // Харагдац: урдаас, гэрэл зурагчны камерын дээгүүр (дүүргэгч шүхэр ба камерт халхлагдахгүй) — гол гэрлийн эсрэг
  // сүүдэртэй тал (Рембрандтын гурвалжин г.м) харагдана. Ерөнхий план — дэлгэц, бүх гэрлийн тулгуур багтана.
  const VIEW = { wide: [[CX - 1.2, 7.2, CZ + 11.4], [CX - 2.3, 2.3, CZ - 0.6]], med: [[CX - 0.2, 5.8, CZ + 7.6], [CX, 2.3, CZ]], close: [[CX - 0.25, 4.3, CZ + 4.3], [CX, 2.65, CZ]] };
  return {
    title: "Студийн гурван цэгийн гэрэлтүүлэг",
    goal: "Гол, дүүргэгч, арын гэрлийн <b>байрлал, хүч, өнгөний температурыг</b> тохируулж хөргийн сонгодог гэрэлтүүлгийн хэв маягуудыг (Рембрандт, эрвээхэй, хуваасан, гогцоо) бүтээх; гэрлийн харьцааг шатаар, объект дээрх гэрэлтүүлгийг <b>урвуу квадратын хуулиар</b> тооцоолох.",
    kit: ["Манекен (цээж баримал), саарал дэвсгэр цаас", "Гол гэрэл — софтбокс", "Дүүргэгч гэрэл — шүхэр", "Арын (хүрээний) гэрэл — прожектор", "Дэвсгэрийн гэрэл", "Камер штативтай, гэрэл хэмжигч"],
    theory: "<b>Урвуу квадратын хууль</b>: E = I / d² (E — гэрэлтүүлэг, лк; I — гэрлийн хүч, кд; d — зай, м). Зай 2 дахин өсөхөд E 4 дахин буурна (−2 шат).<br><b>Гэрлийн харьцаа</b> = E<sub>гол</sub> : E<sub>дүүргэгч</sub>; шатаар = log₂(E<sub>гол</sub>/E<sub>дүүргэгч</sub>). 2 : 1 — зөөлөн, 4 : 1 — сонгодог хөрөг, 8 : 1 ба түүнээс их — драмын (low-key).<br><b>Гэрэл хэмжигч</b>: EV₁₀₀ = log₂(E / 2.5); N = √(2<sup>EV</sup>·t).<br><b>Ламбертын хууль</b>: гадаргуугийн гэрэлтэлт ∝ cos θ = n·L.<br><b>Өнгөний температур</b> (K): 2700–3200 K — дулаан (улайсах чийдэн), 5600 K — өдрийн гэрэл, 7000 K+ — хүйтэн цэнхэр. Камерын цагаан баланс 5600 K үед бага K шаргал, өндөр K цэнхэр харагдана.<br><b>Хэв маяг</b>: гол гэрлийн өнцөг 0° + өндөр — эрвээхэй; 30° — гогцоо; 45° — Рембрандт (хацар дээр гэрлийн гурвалжин); 90° — хуваасан.",
    safety: "Студийн гэрлийн толгой халдаг — бээлийгүй бүү барь. Тулгуурын хөлийг бүрэн дэлгэж, кабелийг шаланд наа. Гэрэл рүү шууд бүү хар.",
    steps: ["Бэлэн хэв маягуудыг (Рембрандт, эрвээхэй, хуваасан, гогцоо) ээлжлэн сонгож манекены нүүрэн дээрх сүүдрийг ажигла", "Гол гэрлийн өнцөг, өндрийг өөрчилж хэв маяг хэрхэн солигдохыг хар", "Гол гэрлийн зайг 1 м → 2 м болгож гэрэлтүүлэг 4 дахин буурахыг шалга", "Дүүргэгч гэрлийн хүчээр гол : дүүргэгч харьцааг 2 : 1, 4 : 1, 8 : 1 болго", "Арын ба дэвсгэрийн гэрлээр объектыг дэвсгэрээс салга; өнгөний температурыг соль", "«Гэрэл хэмжих» товчоор экспозицийн утгыг авч «Бүртгэх» товчоор хүснэгтэд нэм"],
    params: [
      { k: "pre", n: "Хэв маяг", opts: Object.entries(PRE).map(([k, v]) => [k, v[0]]), v: "rem" },
      { k: "ka", n: "Гол гэрлийн өнцөг", u: "°", min: -90, max: 90, step: 5, v: 45 }, { k: "kh", n: "Гол гэрлийн өндрийн өнцөг", u: "°", min: 0, max: 60, step: 5, v: 40 },
      { k: "kd", n: "Гол гэрлийн зай", u: "м", min: 0.5, max: 3, step: 0.1, v: 1.5 }, { k: "kp", n: "Гол гэрлийн хүч", u: "%", min: 0, max: 100, step: 5, v: 80 },
      { k: "fp", n: "Дүүргэгч гэрлийн хүч", u: "%", min: 0, max: 100, step: 5, v: 15 }, { k: "bp", n: "Арын гэрлийн хүч", u: "%", min: 0, max: 100, step: 5, v: 30 }, { k: "bg", n: "Дэвсгэрийн гэрэл", u: "%", min: 0, max: 100, step: 5, v: 10 },
      { k: "kt", n: "Өнгөний температур", u: "K", min: 2700, max: 7500, step: 100, v: 5600 },
      { k: "shot", n: "Кадрын хэмжээ (харагдац)", opts: [["wide", "Ерөнхий план — бүх төхөөрөмж"], ["med", "Дунд план"], ["close", "Ойрын план — нүүр"]], v: "med" },
    ],
    actions: [{ k: "meter", n: "Гэрэл хэмжих", icon: "timer", pri: true }, { k: "rec", n: "Бүртгэх", icon: "check" }, { k: "work", n: "Ажлын гэрэл", icon: "zap" }],
    chart: { x: "Гол гэрлийн зай d, м", y: "Гэрэлтүүлэг E, лк", series: [{ n: "E = I/d²", c: "#f59e0b" }] },
    cols: ["Хэв маяг", "Өнцөг, °", "Зай, м", "E гол, лк", "Гол : дүүргэгч", "Шат", "f/N"],
    view: { pos: VIEW.med[0], target: VIEW.med[1] },
    reset() { work = false; dim(); upd(); X.result(null); },
    onParam(k, v) {
      if (k === "pre") { const q = PRE[v]; if (q && q.length > 1) { busyPre = true; ["ka", "kh", "kp", "fp", "bp", "bg"].forEach((n, i) => X.setParam(n, q[i + 1])); busyPre = false; } X.step(0); }
      else if (k === "shot") X.view(VIEW[v][0], VIEW[v][1]);
      else { if (!busyPre && k !== "kt" && X.p.pre !== "custom") X.setParam("pre", "custom"); if (k === "ka" || k === "kh") X.step(1); if (k === "kd") X.step(2); if (k === "fp") X.step(3); if (k === "bp" || k === "bg" || k === "kt") X.step(4); }
      upd();
    },
    onAction(k) {
      if (k === "work") { work = !work; dim(); X.act("work", { on: work }); }
      if (k === "meter") { X.step(5); X.note(`Гэрэл хэмжигч: ${Math.round(S.Em)} лк → EV ${nf(S.ev, 1)} → 1/125 с, ISO 100-д f/${nf(S.fn, 1)}`); }
      if (k === "rec") { X.row([S.pat, X.p.ka, X.p.kd, Math.round(S.Ek), ratioTxt(), isFinite(S.stops) ? +S.stops.toFixed(1) : "∞", S.fn ? "f/" + nf(S.fn, 1) : "—"]); X.step(5);
        X.result(`<b>${S.pat}</b>: гол гэрэл ${X.p.ka}° / ${X.p.kh}°, ${X.p.kd} м-ээс ${Math.round(S.Ek)} лк; гол : дүүргэгч = <b>${ratioTxt()}</b>${isFinite(S.stops) ? ` (${nf(S.stops, 1)} шат)` : ""} — ${!isFinite(S.stops) || S.stops >= 3 ? "тод сүүдэртэй, драмын аяс" : S.stops >= 1.5 ? "сонгодог хөргийн харьцаа" : "зөөлөн, жигд гэрэлтүүлэг"}. Экспозиц: 1/125 с, ISO 100, f/${nf(S.fn, 1)}.`); }
    },
    tick(dt) { D.tick(dt); },
    read: () => [["E гол", Math.round(S.Ek), "лк"], ["E дүүргэгч", Math.round(S.Ef), "лк"], ["Харьцаа", ratioTxt()], ["Зөрүү", isFinite(S.stops) ? nf(S.stops, 1) : "∞", "шат"], ["EV", nf(S.ev, 1)], ["f/N", S.fn ? nf(S.fn, 1) : "—"]],
    snap: () => ({ w: work }),
    load(s) { if (!s) return; work = !!s.w; dim(); X.act("work", { on: work }); upd(); },
    dispose() { GL.restore(); LS.key.l.shadow.map?.dispose?.(); LS.back.l.shadow.map?.dispose?.(); },
  };
};

/* ============================================================================================
   6. audio — Аудио холигч
   ============================================================================================ */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) { const ang = -TAU / len, wr = Math.cos(ang), wi = Math.sin(ang), h = len >> 1;
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = 0; k < h; k++) { const a = i + k, b = a + h, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
}
M.audio = (X) => {
  const T = X.T, D = mkMon(X, -5.3, -1.9, 0.45, { title: "Осциллограф ба спектр — дэлгэц" });
  const N = 2048, WV = { sine: "Синус", square: "Дөрвөлжин", saw: "Хөрөө", tri: "Гурвалжин" }, TRK = ["Хоолой", "Басс", "Бөмбөр", "Аялгуу"], TC = ["#f472b6", "#60a5fa", "#fbbf24", "#34d399"], BASE = [0.35, 0.42, 0.5, 0.4];
  const Lb = new Float32Array(N), Rb = new Float32Array(N), mono = new Float32Array(N), re = new Float32Array(N), im = new Float32Array(N), mag = new Float32Array(N / 2), hann = new Float32Array(N), nzt = new Float32Array(4096);
  for (let i = 0; i < N; i++) hann[i] = 0.5 - 0.5 * Math.cos(TAU * i / (N - 1)); { const r = rng(11); for (let i = 0; i < 4096; i++) nzt[i] = r() * 2 - 1; }
  let t0 = 0, acc = 9, chT = 9, S = { pkL: -99, pkR: -99, rmsL: -99, rmsR: -99, clip: 0, snr: 0, alias: 0, lv: [-99, -99, -99, -99], trig: 0 }, actx = null;
  const lin = (d) => 10 ** (d / 20), on = (i) => (X.p.solo === "all" || X.p.solo === String(i)) && X.p.mute !== String(i);
  const micDb = () => -20 * Math.log10(X.p.mic / 0.4);
  function synth(ts, n, fs, A, B) {
    const p = X.p, g = [on(1) ? lin(p.g1 + micDb()) : 0, on(2) ? lin(p.g2) : 0, on(3) ? lin(p.g3) : 0, on(4) ? lin(p.g4) : 0], th = (p.pan + 1) * Math.PI / 4, pl = Math.cos(th), pr = Math.sin(th), c = Math.SQRT1_2, f = p.freq, nh = p.nh, wv = p.wave;
    for (let i = 0; i < n; i++) { const t = ts + i / fs;
      const pv = TAU * 220 * t - 0.26 * Math.cos(TAU * 5 * t), v = (Math.sin(pv) + 0.5 * Math.sin(2 * pv) + 0.35 * Math.sin(3 * pv) + 0.12 * Math.sin(4 * pv) + 0.2 * Math.sin(5 * pv) + 0.08 * Math.sin(6 * pv)) / 1.75 * BASE[0];
      const b = (Math.sin(TAU * 55 * t) + 0.3 * Math.sin(TAU * 110 * t)) / 1.2 * BASE[1];
      const ph = t % 0.25, d = (Math.sin(TAU * (55 + 90 * Math.exp(-ph * 30)) * ph) * Math.exp(-ph * 16) * 0.75 + nzt[Math.floor(t * fs) & 4095] * Math.exp(-ph * 38) * 0.4) * BASE[2];
      const a = TAU * f * t; let m = 0;
      if (wv === "sine") m = Math.sin(a); else if (wv === "square") { for (let k = 1, q = 0; q < nh; k += 2, q++) m += Math.sin(k * a) / k; m *= 4 / Math.PI; } else if (wv === "saw") { for (let k = 1; k <= nh; k++) m += (k & 1 ? 1 : -1) * Math.sin(k * a) / k; m *= 2 / Math.PI; } else { for (let k = 1, q = 0; q < nh; k += 2, q++) m += (q & 1 ? -1 : 1) * Math.sin(k * a) / (k * k); m *= 8 / (Math.PI * Math.PI); }
      m *= BASE[3];
      A[i] = (v * g[0] + b * g[1]) * c + d * g[2] * 0.62 + m * g[3] * pl; B[i] = (v * g[0] + b * g[1]) * c + d * g[2] * 0.78 + m * g[3] * pr; }
    S.lv = g.map((q, i) => dB(q * BASE[i]));
  }
  function post(A, B, n, fs) {
    const p = X.p, q = 2 ** (p.bits - 1) - 1; let pk = [0, 0], sq = [0, 0], clip = 0, es = 0, ss = 0;
    [A, B].forEach((buf, ch) => {
      if (p.eq !== "off") { const al = 1 - Math.exp(-TAU * p.fc / fs); let y = buf[0]; for (let i = 0; i < n; i++) { const x = buf[i]; y += al * (x - y); buf[i] = p.eq === "lp" ? y : x - y; } }
      for (let i = 0; i < n; i++) { let x = buf[i]; const a = Math.abs(x); if (a > pk[ch]) pk[ch] = a; if (a > 1) { clip++; x = x > 0 ? 1 : -1; } const y = Math.round(x * q) / q; es += (y - x) * (y - x); ss += x * x; buf[i] = y; sq[ch] += y * y; } });
    return { pkL: dB(pk[0]), pkR: dB(pk[1]), rmsL: dB(Math.sqrt(sq[0] / n)), rmsR: dB(Math.sqrt(sq[1] / n)), clip: clip / (2 * n) * 100, snr: es > 0 ? 10 * Math.log10(ss / es) : 120 };
  }
  function compute() {
    const fs = X.p.fs; synth(t0, N, fs, Lb, Rb); Object.assign(S, post(Lb, Rb, N, fs));
    for (let i = 0; i < N; i++) { mono[i] = (Lb[i] + Rb[i]) / 2; re[i] = mono[i] * hann[i]; im[i] = 0; }
    fft(re, im); for (let i = 0; i < N / 2; i++) mag[i] = dB(Math.hypot(re[i], im[i]) * 4 / N);
    let tr = 0; for (let i = 1; i < N / 2; i++) if (mono[i - 1] < 0 && mono[i] >= 0) { tr = i; break; } S.trig = tr;
    const f = X.p.freq; S.alias = f > fs / 2 ? Math.abs(f - Math.round(f / fs) * fs) : 0;
    meters(); D.dirty();
  }
  function chart() { const fs = X.p.fs, pts = [], g = 4; for (let i = 1; i < N / 2; i += g) { let m = -200; for (let k = 0; k < g && i + k < N / 2; k++) m = Math.max(m, mag[i + k]); pts.push([+((i + g / 2) * fs / N / 1000).toFixed(3), Math.max(-100, +m.toFixed(1))]); } X.plotSet(0, pts); }
  /* ---- 3D: холигч ширээ ---- */
  const DX = 1.3, DZ = 0.7, dk = new T.Group(); X.add(dk, DX, 0, DZ);
  { const s = new T.Shape(); s.moveTo(1.6, 0); s.lineTo(1.6, 0.95); s.lineTo(-1.6, 0.3); s.lineTo(-1.6, 0); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: 5.6, bevelEnabled: false }); g.translate(0, 0, -2.8); g.rotateY(Math.PI / 2); dk.add(new T.Mesh(g, X.mat("#23272f", { r: 0.5 }))); }
  [-1, 1].forEach((s) => { const e = X.box(0.12, 1.0, 3.3, "#7c4a21", { r: 0.6 }); e.position.set(s * 2.86, 0, 0); dk.add(e); });
  const sf = new T.Group(); sf.position.set(0, 0.632, 0); sf.rotation.x = Math.atan(0.65 / 3.2); dk.add(sf);
  const scv = canvas(540, 320), sc = scv.getContext("2d"); sc.fillStyle = "#2b303a"; sc.fillRect(0, 0, 540, 320);
  const CHX = [-2.0, -1.1, -0.2, 0.7, 1.9], cx2 = (x) => 270 + x * 100, cz2 = (z) => 160 + z * 100;
  CHX.forEach((x, i) => { sc.fillStyle = "#353b47"; rr(sc, cx2(x) - 36, 8, 72, 304, 6); sc.fill(); sc.fillStyle = "#0b0d11"; sc.fillRect(cx2(x) - 3, cz2(0.2), 6, 120); for (let k = 0; k <= 7; k++) { sc.fillStyle = "#9ca3af"; sc.fillRect(cx2(x) - 22, cz2(0.25) + k * 15.7, 12, 1.5); } tx(sc, i < 4 ? TRK[i] : "Мастер", cx2(x), 20, { s: 13, w: 700, c: i < 4 ? TC[i] : "#f8fafc", a: "center" }); tx(sc, i < 4 ? "PAN" : "EQ", cx2(x), cz2(-0.52), { s: 10, c: "#9ca3af", a: "center" }); });
  const sp = planeTex(X, 5.4, 3.2, scv, { r: 0.7 }); sp.rotation.x = -Math.PI / 2; sp.position.y = 0.004; sf.add(sp);
  const caps = CHX.map((x, i) => { const c = X.box(0.3, 0.13, 0.17, i < 4 ? TC[i] : "#f8fafc", { r: 0.4 }); c.position.set(x, 0.005, 0.9); sf.add(c); return c; });
  const knobs = CHX.map((x, i) => { const k = new T.Group(); k.position.set(x, 0.005, -0.25); sf.add(k); k.add(X.cyl(0.13, 0.15, 0.14, "#111827", { seg: 16 })); const m = X.box(0.03, 0.15, 0.12, "#f8fafc"); m.position.z = -0.07; k.add(m); return k; });
  CHX.slice(0, 4).forEach((x) => { const k = X.cyl(0.1, 0.11, 0.12, "#1e3a8a", { seg: 14 }); k.position.set(x, 0.005, -0.8); sf.add(k); });
  const leds = CHX.slice(0, 4).map((x) => { const m = new T.Mesh(new T.BoxGeometry(0.2, 0.05, 0.12), ledMat(X, "#22c55e", 1.6)); m.position.set(x, 0.03, -1.25); sf.add(m); return m; });
  const br = X.box(5.6, 0.75, 0.14, "#15181e", { r: 0.5 }); br.position.set(0, 0.95, -1.67); dk.add(br);
  const ON = ["#22c55e", "#facc15", "#ef4444"].map((c) => ledMat(X, c, 2.2)), OFF = ["#22c55e", "#facc15", "#ef4444"].map((c) => ledMat(X, c, 0.06)), TH = [-36, -24, -18, -12, -9, -6, -3, 0], segG = new T.BoxGeometry(0.34, 0.055, 0.02);
  const cols = [-2.0, -1.1, -0.2, 0.7, 1.7, 2.1].map((x) => TH.map((_, k) => { const m = new T.Mesh(segG, OFF[0]); m.position.set(x, 1.05 + k * 0.075, -1.59); dk.add(m); return m; }));
  function meters() { const v = [...S.lv, Math.max(S.pkL, S.rmsL + 3), Math.max(S.pkR, S.rmsR + 3)]; cols.forEach((col, i) => col.forEach((m, k) => { const c = k < 5 ? 0 : k < 7 ? 1 : 2; m.material = v[i] >= TH[k] ? ON[c] : OFF[c]; })); }
  X.tag(dk, "Холигч ширээ — 4 зам + мастер (фейдер, PAN, түвшний заагч)");
  // студийн монитор (чанга яригч)
  const spk = [-1.9, 4.5].map((x, i) => { const g = new T.Group(); X.add(g, DX + x - 1.3, 0, -2.4, i ? -0.25 : 0.25); g.add(X.box(1.1, 0.35, 1.0, "#111827")); const b = X.rbox(1.5, 2.4, 1.3, 0.08, "#1b1e25", { r: 0.6 }); b.position.y = 0.35; g.add(b);
    const w = X.cyl(0.5, 0.5, 0.06, "#0b0d11", { seg: 28 }); w.rotation.x = Math.PI / 2; w.position.set(0, 1.25, 0.66); g.add(w); const cone = X.cyl(0.2, 0.44, 0.1, "#3f4654", { seg: 28, r: 0.7 }); cone.rotation.x = -Math.PI / 2; cone.position.set(0, 1.25, 0.74); g.add(cone);
    const tw = X.cyl(0.16, 0.16, 0.04, "#565f70", { seg: 20, m: 0.5, r: 0.3 }); tw.rotation.x = Math.PI / 2; tw.position.set(0, 2.25, 0.66); g.add(tw); const pw = new T.Mesh(new T.SphereGeometry(0.04, 8, 6), ledMat(X, "#38bdf8", 1.6)); pw.position.set(0.55, 0.6, 0.66); g.add(pw); X.tag(g, "Студийн монитор (" + (i ? "баруун" : "зүүн") + ")"); return cone; });
  // микрофон ба дууны эх үүсвэр
  const MX = 7.4, MZ = 1.5, mg = new T.Group(); X.add(mg, MX, 0, MZ); mg.add(X.cyl(0.4, 0.44, 0.07, "#111827", { seg: 18 })); const mp = X.cyl(0.035, 0.035, 2.5, "#9ca3af", { m: 0.8, r: 0.3, seg: 10 }); mg.add(mp);
  const mb = X.cyl(0.1, 0.085, 0.5, "#374151", { m: 0.6, r: 0.3, seg: 14 }); mb.rotation.z = Math.PI / 2; mb.position.set(0.1, 2.5, 0); mg.add(mb); const gr = X.sphere(0.14, "#9ca3af", { m: 0.8, r: 0.35, seg: 14 }); gr.position.set(-0.45, 2.5, 0); mg.add(gr);
  const pf = new T.Mesh(new T.TorusGeometry(0.24, 0.015, 6, 28), X.mat("#111827")); pf.rotation.y = Math.PI / 2; pf.position.set(-0.75, 2.5, 0); mg.add(pf); X.tag(mg, "Конденсатор микрофон (поп шүүлтүүртэй)");
  const src = new T.Group(); X.g.add(src); src.add(X.cyl(0.32, 0.36, 0.07, "#111827", { seg: 16 })); const spo = X.cyl(0.04, 0.04, 2.1, "#6b7280", { m: 0.7, seg: 10 }); src.add(spo); const sh = X.sphere(0.36, "#e7c9a5", { r: 0.7 }); sh.scale.set(0.85, 1.05, 0.9); sh.position.y = 2.5; src.add(sh);
  const mo = X.sphere(0.09, "#7f1d1d", { seg: 10 }); mo.scale.set(0.5, 0.7, 1.3); mo.position.set(0.28, 2.38, 0); src.add(mo); X.tag(src, "Дууны эх үүсвэр (дуучны загвар)"); const srcL = X.label("", [0, 0, 0]);
  const hp = new T.Group(); X.add(hp, -2.6, 0, 1.9, 0.5); [-0.42, 0.42].forEach((x) => { const c = X.cyl(0.3, 0.3, 0.18, "#111827", { seg: 18 }); c.rotation.z = Math.PI / 2; c.position.set(x, 0.3, 0); hp.add(c); }); hp.add(X.tube([[-0.42, 0.45, 0], [-0.3, 0.85, 0], [0, 1.0, 0], [0.3, 0.85, 0], [0.42, 0.45, 0]], 0.04, "#1f2937")); X.tag(hp, "Чихэвч");
  X.label("Холигч ширээ", [DX, 2.3, DZ - 1.7]); X.label("Микрофон", [MX, 3.1, MZ]);
  function place() { const p = X.p; [p.g1, p.g2, p.g3, p.g4, 0].forEach((g, i) => { caps[i].position.z = lerp(1.38, 0.28, (g + 30) / 42); }); knobs[3].rotation.y = -p.pan * 2.3; knobs[4].rotation.y = p.eq === "off" ? 0 : 2.3 - Math.log(p.fc / 100) / Math.log(80) * 4.6;
    leds.forEach((m, i) => { m.material.emissiveIntensity = on(i + 1) ? 1.8 : 0.05; });
    const sx = MX - 0.75 - 0.3 - Math.log2(p.mic / 0.1) * 0.34; src.position.set(sx, 0, MZ); srcL.pos = [sx, 3.15, MZ]; srcL.set(`${p.mic} м · ${micDb() >= 0 ? "+" : ""}${nf(micDb(), 1)} дБ`); }
  D.draw = (c, W, H) => {
    const p = X.p, fs = p.fs, ny = fs / 2;
    chrome(c, W, H, "Осциллограф · спектр анализатор", `fs ${fs} Гц · ${p.bits} бит`);
    pnl(c, 16, 46, 640, 270, "Долгионы хэлбэр (L + R)", "12 мс");
    const x0 = 36, w = 600, yc = 190, am = 92, nW = clamp(Math.round(fs * 0.012), 48, 1000), st = nW <= 220;
    [-1, 0, 1].forEach((v) => line(c, x0, yc - v * am, x0 + w, yc - v * am, v ? (S.clip > 0 ? "#ef4444" : "#475569") : "#1c2840", v ? 1.5 : 1, v ? [6, 4] : null)); tx(c, "0 дБFS", x0 + w - 4, yc - am - 10, { s: 11, c: S.clip > 0 ? "#fca5a5" : "#64748b", a: "right" });
    c.beginPath(); for (let i = 0; i < nW; i++) { const v = mono[S.trig + i] || 0, x = x0 + i / nW * w, y = yc - v * am; if (!i) c.moveTo(x, y); else if (st) { c.lineTo(x, c._py); c.lineTo(x, y); } else c.lineTo(x, y); c._py = y; } c.strokeStyle = "#7dffb2"; c.lineWidth = 2; c.stroke();
    if (st) for (let i = 0; i < nW; i++) { const v = mono[S.trig + i] || 0; c.fillStyle = Math.abs(v) >= 0.999 ? "#ef4444" : "#d1fae5"; c.fillRect(x0 + i / nW * w - 1.5, yc - v * am - 1.5, 3, 3); }
    if (S.clip > 0) { rr(c, 544, 54, 100, 22, 6); c.fillStyle = "#b91c1c"; c.fill(); tx(c, "CLIP " + nf(S.clip, 1) + "%", 594, 65, { s: 12, w: 800, c: "#fff", a: "center" }); }
    pnl(c, 16, 328, 640, 286, "Спектр (FFT, " + N + " цэг, Ханны цонх)", "Δf = " + nf(fs / N, 1) + " Гц");
    const fx0 = 62, fw = 574, fy0 = 360, fh = 222, FX = (f) => fx0 + fw * Math.log(clamp(f, 20, 22050) / 20) / Math.log(22050 / 20), FY = (d) => fy0 + clamp(-d / 100, 0, 1) * fh;
    [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].forEach((f) => { line(c, FX(f), fy0, FX(f), fy0 + fh, "#1c2840"); tx(c, f >= 1000 ? f / 1000 + "к" : f, FX(f), fy0 + fh + 13, { s: 11, c: "#7c8aa5", a: "center" }); });
    [0, -20, -40, -60, -80, -100].forEach((d) => { line(c, fx0, FY(d), fx0 + fw, FY(d), "#1c2840"); tx(c, d, fx0 - 6, FY(d), { s: 11, c: "#7c8aa5", a: "right" }); });
    if (ny < 22050) { c.fillStyle = "rgba(127,29,29,.35)"; c.fillRect(FX(ny), fy0, fx0 + fw - FX(ny), fh); tx(c, "fs/2-оос дээш бичигдэхгүй", Math.min(FX(ny) + 6, fx0 + fw - 180), fy0 + 14, { s: 12, c: "#fca5a5" }); }
    line(c, FX(ny), fy0, FX(ny), fy0 + fh, "#ef4444", 1.5, [5, 4]);
    c.save(); c.beginPath(); c.rect(fx0, fy0, fw, fh); c.clip(); c.beginPath(); c.moveTo(fx0, fy0 + fh); for (let i = 1; i < N / 2; i++) c.lineTo(FX(i * fs / N), FY(mag[i])); c.lineTo(FX(ny), fy0 + fh); c.fillStyle = "rgba(56,189,248,.25)"; c.fill(); c.strokeStyle = "#38bdf8"; c.lineWidth = 1.6; c.stroke(); c.restore();
    if (S.alias) { line(c, FX(S.alias), fy0, FX(S.alias), fy0 + fh, "#f59e0b", 1.5, [3, 3]); tx(c, "алиас " + Math.round(S.alias) + " Гц", FX(S.alias) + 5, fy0 + 32, { s: 12, w: 700, c: "#fbbf24" }); }
    pnl(c, 672, 46, 336, 270, "Гаралтын түвшин", "дБFS");
    const MY = (d) => 84 + clamp((6 - d) / 66, 0, 1) * 200; [6, 0, -6, -12, -24, -36, -48, -60].forEach((d) => { tx(c, d > 0 ? "+" + d : d, 712, MY(d), { s: 11, c: d === 0 ? "#fca5a5" : "#7c8aa5", a: "right", m: true }); line(c, 718, MY(d), 726, MY(d), "#475569"); });
    [["L", S.pkL, S.rmsL], ["R", S.pkR, S.rmsR]].forEach(([n, pk, rm], i) => { const x = 736 + i * 62; c.fillStyle = "#111c33"; c.fillRect(x, 84, 44, 200); const g = c.createLinearGradient(0, 284, 0, 84); g.addColorStop(0, "#16a34a"); g.addColorStop(0.72, "#facc15"); g.addColorStop(0.9, "#ef4444"); c.fillStyle = g; const yr = MY(rm); c.fillRect(x, yr, 44, 284 - yr); line(c, x - 2, MY(pk), x + 46, MY(pk), pk > 0 ? "#ef4444" : "#f8fafc", 3); tx(c, n, x + 22, 298, { s: 13, w: 700, c: "#cbd5e1", a: "center" }); });
    line(c, 730, MY(0), 848, MY(0), "#ef4444", 1, [4, 3]);
    [["Оргил L / R", nf(S.pkL, 1) + " / " + nf(S.pkR, 1)], ["RMS L / R", nf(S.rmsL, 1) + " / " + nf(S.rmsR, 1)], ["Оргил хүчин зүйл", nf(Math.max(S.pkL, S.pkR) - Math.max(S.rmsL, S.rmsR), 1) + " дБ"]].forEach(([n, v], i) => { tx(c, n, 866, 100 + i * 56, { s: 12, c: "#94a3b8" }); tx(c, v, 866, 122 + i * 56, { s: 15, w: 700, m: true }); });
    c.beginPath(); c.arc(884, 272, 13, 0, TAU); c.fillStyle = S.clip > 0 ? "#ef4444" : "#3f1d1d"; c.fill(); tx(c, "CLIP", 904, 272, { s: 14, w: 800, c: S.clip > 0 ? "#fca5a5" : "#64748b" });
    pnl(c, 672, 328, 336, 286, "Дижитал хувиргалт");
    [["Найквистын давтамж fs/2", nf(ny, 0) + " Гц"], ["Аялгуу: " + WV[p.wave], p.freq + " Гц × " + (p.wave === "sine" ? 1 : p.nh)], ["Алиас", S.alias ? Math.round(S.alias) + " Гц" : "байхгүй"], ["Квантчлалын түвшин 2ᵇ", String(2 ** p.bits)], ["SNR онол 6.02b + 1.76", nf(6.02 * p.bits + 1.76, 1) + " дБ"], ["SNR хэмжсэн", S.clip > 0 ? "клиппинг" : nf(S.snr, 1) + " дБ"], ["Шүүлтүүр", p.eq === "off" ? "унтраалттай" : (p.eq === "lp" ? "LP " : "HP ") + p.fc + " Гц"], ["Микрофон " + p.mic + " м", (micDb() >= 0 ? "+" : "") + nf(micDb(), 1) + " дБ"]].forEach(([n, v], i) => { tx(c, n, 686, 366 + i * 31, { s: 13, c: "#94a3b8" }); tx(c, v, 996, 366 + i * 31, { s: 14, w: 700, a: "right", m: true, c: n === "Алиас" && S.alias ? "#fbbf24" : "#e2e8f0" }); });
  };
  function playAudio() {
    if (!(navigator.userActivation && navigator.userActivation.isActive)) { X.note("Дууг сонсохын тулд товчийг өөрөө дарна уу"); return; }
    try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) { X.note("Энэ хөтөч дуу тоглуулахыг дэмжихгүй", true); return; } actx = actx || new AC(); if (actx.state === "suspended") actx.resume();
      const fs = X.p.fs, n = Math.round(fs * 1.5), buf = actx.createBuffer(2, n, fs), A = buf.getChannelData(0), B = buf.getChannelData(1), keep = S.lv; synth(0, n, fs, A, B); post(A, B, n, fs); S.lv = keep;
      const s = actx.createBufferSource(), g = actx.createGain(); g.gain.value = 0.25; s.buffer = buf; s.connect(g); g.connect(actx.destination); s.start(); X.note("Холимгийг 1.5 секунд тоглуулж байна (дууны түвшин багасгасан)"); } catch (e) { X.note("Дуу тоглуулж чадсангүй", true); }
  }
  return {
    title: "Аудио холигч: долгион, түвшин, спектр",
    goal: "Дууны дохиог <b>тоон аргаар нийлэгжүүлж</b> олон замыг холих; оргил ба RMS түвшнийг дБFS-ээр хэмжиж клиппингээс зайлсхийх; FFT спектрээр гармоник, шүүлтүүрийн нөлөөг харах; дискретчлэлийн давтамж ба битийн гүн дууны чанарт хэрхэн нөлөөлөхийг (алиас, квантчлалын шуугиан) судлах.",
    kit: ["4 сувгийн холигч ширээ (фейдер, PAN, EQ, түвшний заагч)", "Конденсатор микрофон, поп шүүлтүүр", "Хос студийн монитор, чихэвч", "Осциллограф / спектр анализаторын програм"],
    theory: "<b>Түвшин</b>: L = 20·log₁₀(A/A₀) дБ; 0 дБFS — тоон дээд хязгаар (|x| = 1). Оргил = max|x|, RMS = √(Σx²/N). +6 дБ ≈ далайц 2 дахин.<br><b>Фурьегийн цуваа</b>: дөрвөлжин = (4/π)·Σ sin(kωt)/k (k сондгой); хөрөө = (2/π)·Σ(−1)<sup>k+1</sup> sin(kωt)/k; гурвалжин = (8/π²)·Σ(±1) sin(kωt)/k² (k сондгой).<br><b>Найквист</b>: f<sub>max</sub> = f<sub>s</sub>/2; түүнээс өндөр давтамж f<sub>a</sub> = |f − n·f<sub>s</sub>| «алиас» болж буруу бичигдэнэ.<br><b>Квантчлал</b>: b бит → 2<sup>b</sup> түвшин, SNR ≈ 6.02·b + 1.76 дБ.<br><b>Нэг туйлт шүүлтүүр</b>: y[n] = y[n−1] + α(x[n] − y[n−1]), α = 1 − e<sup>−2πf<sub>c</sub>/f<sub>s</sub></sup> (нам давтамж нэвтрүүлэх); өндөр нэвтрүүлэх = x − y.<br><b>Микрофоны зай</b>: зай 2 дахин өсөхөд түвшин −6 дБ (L = −20·log₁₀(d/d₀)).<br><b>PAN</b> (тогтмол чадлын хууль): L = cos θ, R = sin θ.",
    safety: "Чихэвч, мониторын дууг эхлээд бага түвшнээс аажим нэм — 85 дБ-ээс чанга дууг удаан сонсох нь сонсголд хортой. Микрофоныг чанга яригч руу бүү чиглүүл (исгэрэх эргэх холбоо). «Сонсох» товч л дуу гаргана.",
    steps: ["Аялгууны долгионы хэлбэр, гармоникийн тоог өөрчилж спектрийг ажигла", "Давтамжийг fs/2-оос давуулж (эсвэл fs-ийг 8000 Гц болгож) алиас үүсэхийг хар", "Битийн гүнийг 16 → 4 болгож шатлал ба SNR-ийг харьцуул", "Фейдерүүдийг өргөж клиппинг (улаан CLIP) үүсэх хүртэл хол", "«Түвшин тааруулах» товчоор оргилыг −1 дБFS болго", "LP / HP шүүлтүүр, огтлох давтамжийг өөрчилж спектрийг харьцуул", "Микрофоны зайг өөрчилж (2 дахин → −6 дБ) үр дүнгээ «Бүртгэх»"],
    params: [
      { k: "wave", n: "Аялгуу: долгионы хэлбэр", opts: Object.entries(WV), v: "square" }, { k: "freq", n: "Аялгуу: давтамж", u: "Гц", min: 50, max: 6000, step: 10, v: 440 }, { k: "nh", n: "Гармоникийн тоо", min: 1, max: 20, step: 1, v: 5 },
      { k: "g1", n: "Фейдер 1 — Хоолой", u: "дБ", min: -30, max: 12, step: 1, v: -4 }, { k: "g2", n: "Фейдер 2 — Басс", u: "дБ", min: -30, max: 12, step: 1, v: -6 }, { k: "g3", n: "Фейдер 3 — Бөмбөр", u: "дБ", min: -30, max: 12, step: 1, v: -8 }, { k: "g4", n: "Фейдер 4 — Аялгуу", u: "дБ", min: -30, max: 12, step: 1, v: -8 },
      { k: "pan", n: "PAN (аялгуу): зүүн ↔ баруун", min: -1, max: 1, step: 0.1, v: 0.3 },
      { k: "mute", n: "Дуугүй болгох (mute)", opts: [["none", "Аль нь ч биш"], ["1", "Хоолой"], ["2", "Басс"], ["3", "Бөмбөр"], ["4", "Аялгуу"]], v: "none" },
      { k: "solo", n: "Сонсох зам (solo)", opts: [["all", "Бүгд (холимог)"], ["1", "Зөвхөн хоолой"], ["2", "Зөвхөн басс"], ["3", "Зөвхөн бөмбөр"], ["4", "Зөвхөн аялгуу"]], v: "all" },
      { k: "eq", n: "Шүүлтүүр (EQ)", opts: [["off", "Унтраалттай"], ["lp", "Нам давтамж нэвтрүүлэх (LP)"], ["hp", "Өндөр давтамж нэвтрүүлэх (HP)"]], v: "off" }, { k: "fc", n: "Огтлох давтамж", u: "Гц", min: 100, max: 8000, step: 50, v: 1000 },
      { k: "fs", n: "Дискретчлэлийн давтамж", opts: [[8000, "8 000 Гц (утас)"], [16000, "16 000 Гц"], [44100, "44 100 Гц (CD)"]], v: 44100 }, { k: "bits", n: "Битийн гүн", opts: [[16, "16 бит"], [8, "8 бит"], [4, "4 бит"], [3, "3 бит"]], v: 16 },
      { k: "mic", n: "Микрофоны зай", u: "м", min: 0.1, max: 3.2, step: 0.1, v: 0.4 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "check", pri: true }, { k: "norm", n: "Түвшин тааруулах", icon: "timer" }, { k: "play", n: "Сонсох", icon: "play" }],
    chart: { x: "Давтамж, кГц", y: "Түвшин, дБFS", yr: [-100, 0], series: [{ n: "Спектр", c: "#0891b2" }] },
    cols: ["Аялгуу", "f, Гц", "Оргил, дБFS", "RMS, дБFS", "Клип, %", "fs, Гц", "Бит", "SNR, дБ"],
    view: { pos: [0, 7.4, 16.4], target: [0, 1.4, -0.3] },
    reset() { t0 = 0; place(); compute(); chart(); X.result(null); },
    onParam(k) { if (k === "wave" || k === "nh") X.step(0); if (k === "freq" || k === "fs") { if (X.p.freq > X.p.fs / 2) X.step(1); } if (k === "bits") X.step(2); if (/^g\d$/.test(k)) { if (S.clip > 0) X.step(3); } if (k === "eq" || k === "fc") X.step(5); place(); compute(); chart(); if (/^g\d$/.test(k) && S.clip > 0) X.step(3); },
    onAction(k) {
      if (k === "play") playAudio();
      if (k === "norm") { const over = Math.max(S.pkL, S.pkR) + 1; ["g1", "g2", "g3", "g4"].forEach((q) => X.setParam(q, clamp(Math.round(X.p[q] - Math.ceil(over)), -30, 12))); place(); compute(); chart(); X.step(4); X.note(`Бүх фейдерийг ${-Math.ceil(over) >= 0 ? "+" : ""}${-Math.ceil(over)} дБ → оргил ${nf(Math.max(S.pkL, S.pkR), 1)} дБFS`); }
      if (k === "rec") { const pk = Math.max(S.pkL, S.pkR), rm = Math.max(S.rmsL, S.rmsR); X.row([WV[X.p.wave] + (X.p.wave === "sine" ? "" : " ×" + X.p.nh), X.p.freq, +pk.toFixed(1), +rm.toFixed(1), +S.clip.toFixed(1), X.p.fs, X.p.bits, S.clip > 0 ? "—" : +S.snr.toFixed(1)]); X.step(6);
        X.result(`Оргил <b>${nf(pk, 1)} дБFS</b>, RMS ${nf(rm, 1)} дБFS. ${S.clip > 0 ? `<b>Клиппинг ${nf(S.clip, 1)}%</b> — долгион тайрагдаж гажилт үүссэн; фейдерээ буулга.` : pk > -6 ? "Клиппинггүй, нөөц (headroom) " + nf(-pk, 1) + " дБ." : "Түвшин нам — нөөц " + nf(-pk, 1) + " дБ; фейдерээ өргөж болно."} ${S.alias ? `${X.p.freq} Гц нь fs/2 = ${X.p.fs / 2} Гц-ээс их тул <b>${Math.round(S.alias)} Гц</b> алиас болж бичигдлээ.` : ""} ${X.p.bits} бит: SNR ≈ ${nf(6.02 * X.p.bits + 1.76, 0)} дБ (онол)${S.clip > 0 ? "" : ", хэмжсэн " + nf(S.snr, 1) + " дБ"}.`); }
    },
    tick(dt, tm) { acc += dt; chT += dt; if (acc >= 0.1) { acc = 0; t0 += 0.1; compute(); } if (chT >= 0.6) { chT = 0; chart(); }
      const a = 10 ** (Math.max(S.rmsL, S.rmsR) / 20); spk.forEach((c, i) => { c.position.z = 0.74 + Math.sin(tm * 38 + i) * 0.035 * Math.min(1, a * 2.5); }); D.tick(dt); },
    read: () => [["Оргил", nf(Math.max(S.pkL, S.pkR), 1), "дБFS"], ["RMS", nf(Math.max(S.rmsL, S.rmsR), 1), "дБFS"], ["Клиппинг", nf(S.clip, 1), "%"], ["fs/2", X.p.fs / 2, "Гц"], ["SNR", S.clip > 0 ? "—" : nf(S.snr, 1), "дБ"], ["Мик", (micDb() >= 0 ? "+" : "") + nf(micDb(), 1), "дБ"]],
    snap: () => ({ t: +t0.toFixed(2) }),
    load(s) { if (!s) return; t0 = s.t || 0; place(); compute(); chart(); },
    dispose() { try { actx?.close(); } catch {} actx = null; },
  };
};

/* ============================================================================================
   7. room — Өрөөний төлөвлөлт
   ============================================================================================ */
M.room = (X) => {
  const T = X.T, D = mkMon(X, -4.6, -1.8, 0.4, { title: "Өрөөний план 1:50 — дэлгэц" });
  const SC = 1.3, RX = 2.4, CS = 0.1, DW = 0.9;
  const DEF = [
    { id: "bed", n: "Ор", w: 1.4, d: 2.0, h: 0.5, cost: 850 }, { id: "desk", n: "Ширээ", w: 1.2, d: 0.6, h: 0.75, cost: 320 }, { id: "chair", n: "Сандал", w: 0.45, d: 0.45, h: 0.9, cost: 150 },
    { id: "ward", n: "Шүүгээ", w: 1.2, d: 0.6, h: 2.0, cost: 980 }, { id: "sofa", n: "Буйдан", w: 1.8, d: 0.85, h: 0.8, cost: 1200 }, { id: "table", n: "Жижиг ширээ", w: 0.9, d: 0.5, h: 0.4, cost: 180 },
    { id: "shelf", n: "Номын тавиур", w: 0.8, d: 0.3, h: 1.8, cost: 260 }, { id: "rug", n: "Хивс", w: 2.0, d: 1.4, h: 0.02, cost: 240, flat: true }, { id: "lamp", n: "Шалны чийдэн", w: 0.35, d: 0.35, h: 1.6, cost: 90 },
  ], BY = Object.fromEntries(DEF.map((d) => [d.id, d]));
  // [x, z, эргэлт]: эргэлт 0 — нүүр (+z) өрөөний урд тал руу, 1 — −x (баруун хананаас), 2 — −z, 3 — +x (зүүн хананаас).
  // Сандлын суудал −z тийш харсан тул ширээний урд талд ширээтэй ижил эргэлттэй тавина. 3-р элемент — санал болгох өрөө [W, L, цонх].
  const LAY = {
    bed: ["Унтлагын өрөө", (W, L) => ({ bed: [W - 0.75, 1.05, 0], ward: [0.35, 0.65, 3], desk: [clamp(W / 2 - 0.4, 1.35, W - 2.15), 0.35, 0], chair: [clamp(W / 2 - 0.4, 1.35, W - 2.15), 0.95, 0], shelf: [W - 0.2, L - 0.6, 1], rug: [W / 2 - 0.3, L / 2 + 0.4, 0], lamp: [W - 0.25, 2.35, 0] })],
    live: ["Зочны / ажлын өрөө", (W, L) => ({ sofa: [W / 2, 0.5, 0], table: [W / 2, 1.5, 0], rug: [W / 2, 1.5, 0], shelf: [0.2, 0.6, 3], desk: [W - 0.35, L - 0.8, 1], chair: [W - 0.95, L - 0.8, 1], lamp: [W - 0.3, 0.3, 0] })],
    studio: ["Нэг өрөө байр (бүх тавилга)", (W, L) => ({ bed: [W - 0.75, 1.05, 0], ward: [0.35, 0.65, 3], desk: [clamp(W / 2 - 0.4, 1.35, W - 2.15), 0.35, 0], chair: [clamp(W / 2 - 0.4, 1.35, W - 2.15), 0.95, 0], shelf: [0.2, 1.75, 3], sofa: [W - 1.5, L - 0.45, 2], table: [W - 1.5, L - 1.35, 0], rug: [W / 2, L / 2 + 0.2, 0], lamp: [W - 0.3, L - 0.3, 0] }), [5.0, 4.0, 2.2]],
    bad: ["Буруу байрлал (засах даалгавар)", (W, L) => ({ bed: [0.85, L - 1.15, 0], ward: [W / 2, 0.35, 0], shelf: [W / 2 + 1.1, 0.2, 0], desk: [W - 0.35, 1.6, 1], chair: [W - 0.95, 1.6, 1], rug: [W / 2, L / 2, 0], lamp: [0.3, 1.2, 0] })],
    custom: ["Өөрийн байрлал", null],
  };
  /* ---- 3D макет (бүлэг доторх нэгж — метр) ---- */
  const rg = new T.Group(); rg.scale.setScalar(SC); X.g.add(rg);
  const ub = new T.BoxGeometry(1, 1, 1); ub.translate(0, 0.5, 0);
  const wallM = X.mat("#e9e5dc", { r: 0.9 }), setB = (m, x0, x1, y0, y1, z0, z1) => { m.visible = x1 - x0 > 0.005 && y1 - y0 > 0.005 && z1 - z0 > 0.005; m.position.set((x0 + x1) / 2, y0, (z0 + z1) / 2); m.scale.set(Math.max(0.001, x1 - x0), Math.max(0.001, y1 - y0), Math.max(0.001, z1 - z0)); };
  const mk = (m) => { const o = new T.Mesh(ub, m); rg.add(o); return o; };
  const slab = mk(X.mat("#6b7280", { r: 0.8 })), floor = mk(X.mat("#c9a877", { r: 0.7 })), walls = Array.from({ length: 10 }, () => mk(wallM));
  const glass = mk(ownMat(X, "#7dd3fc", { op: 0.35, r: 0.1 })), frame = [0, 1, 2].map(() => mk(X.mat("#f8fafc", { r: 0.5 })));
  const doorP = new T.Group(); rg.add(doorP); const leaf = X.box(0.04, 2.0, DW, "#8b5a2b", { r: 0.6 }); leaf.position.z = -DW / 2; doorP.add(leaf); const knob = X.sphere(0.04, "#facc15", { m: 0.8, r: 0.3, seg: 10 }); knob.position.set(0.05, 1.0, -DW + 0.1); doorP.add(knob); doorP.rotation.y = -1.0;
  const swM = new T.MeshBasicMaterial({ color: X.col("#22c55e"), transparent: true, opacity: 0.35, depthWrite: false, side: T.DoubleSide, toneMapped: false }), sw = new T.Mesh(new T.CircleGeometry(DW, 24, 0, Math.PI / 2), swM); sw.rotation.x = -Math.PI / 2; rg.add(sw);
  X.tag(doorP, "Хаалга (90 см) — дотогш нээгдэнэ"); X.tag(glass, "Цонх");
  const B = (g, w, h, d, c, x, y, z, o) => { const m = X.box(w, h, d, c, o); m.position.set(x, y, z); g.add(m); return m; };
  const legs = (g, w, d, h, c) => [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => B(g, 0.05, h, 0.05, c, sx * (w / 2 - 0.04), 0, sz * (d / 2 - 0.04))));
  const BUILD = {
    bed(g) { B(g, 1.4, 0.28, 2.0, "#8b5a2b", 0, 0, 0); B(g, 1.32, 0.2, 1.9, "#f8fafc", 0, 0.28, 0.03); B(g, 1.34, 0.07, 1.2, "#3b82f6", 0, 0.45, 0.37); B(g, 1.4, 0.9, 0.08, "#6b4423", 0, 0, -0.96); [-0.33, 0.33].forEach((x) => B(g, 0.5, 0.1, 0.32, "#e2e8f0", x, 0.48, -0.7)); },
    desk(g) { B(g, 1.2, 0.04, 0.6, "#d6b98a", 0, 0.72, 0); legs(g, 1.2, 0.6, 0.72, "#374151"); B(g, 0.35, 0.4, 0.5, "#b9975f", 0.38, 0.32, 0); B(g, 0.32, 0.02, 0.22, "#1f2937", -0.15, 0.76, 0.02); B(g, 0.32, 0.2, 0.015, "#0ea5e9", -0.15, 0.78, -0.1, { e: "#0ea5e9", ei: 0.6 }); },
    chair(g) { B(g, 0.42, 0.05, 0.42, "#ef4444", 0, 0.43, 0); B(g, 0.42, 0.45, 0.05, "#ef4444", 0, 0.48, 0.19); legs(g, 0.42, 0.42, 0.43, "#374151"); },
    ward(g) { B(g, 1.2, 2.0, 0.6, "#a47148", 0, 0, 0); B(g, 0.02, 1.9, 0.01, "#5b3a1e", 0, 0.05, 0.303); [-0.08, 0.08].forEach((x) => B(g, 0.03, 0.25, 0.03, "#e5e7eb", x, 0.95, 0.31)); },
    sofa(g) { B(g, 1.8, 0.42, 0.85, "#64748b", 0, 0, 0); B(g, 1.8, 0.4, 0.22, "#475569", 0, 0.42, -0.315); [-0.8, 0.8].forEach((x) => B(g, 0.2, 0.25, 0.85, "#475569", x, 0.42, 0)); [-0.35, 0.35].forEach((x) => B(g, 0.66, 0.1, 0.55, "#94a3b8", x, 0.42, 0.1)); },
    table(g) { B(g, 0.9, 0.04, 0.5, "#8b5a2b", 0, 0.38, 0); legs(g, 0.9, 0.5, 0.38, "#5b3a1e"); },
    shelf(g) { [-0.385, 0.385].forEach((x) => B(g, 0.03, 1.8, 0.3, "#b08968", x, 0, 0)); [0, 0.44, 0.88, 1.32, 1.77].forEach((y) => B(g, 0.8, 0.03, 0.3, "#b08968", 0, y, 0)); B(g, 0.8, 1.8, 0.02, "#9c7450", 0, 0, -0.14);
      [0.03, 0.47, 0.91, 1.35].forEach((y, r) => ["#dc2626", "#2563eb", "#16a34a", "#f59e0b", "#7c3aed"].forEach((c, i) => B(g, 0.1, 0.26 + ((i + r) % 3) * 0.04, 0.2, c, -0.28 + i * 0.13 + (r % 2) * 0.03, y, 0.02))); },
    rug(g) { B(g, 2.0, 0.012, 1.4, "#be123c", 0, 0, 0, { r: 0.95 }); B(g, 1.7, 0.016, 1.1, "#fda4af", 0, 0, 0, { r: 0.95 }); },
    lamp(g) { const b = X.cyl(0.15, 0.17, 0.03, "#374151", { seg: 16 }); g.add(b); const p = X.cyl(0.015, 0.015, 1.4, "#9ca3af", { m: 0.8, seg: 8 }); g.add(p); const s = X.cyl(0.1, 0.17, 0.26, "#fde68a", { e: "#fde68a", ei: 1.3, seg: 18 }); s.position.y = 1.36; g.add(s); },
  };
  const IT = {}, altM = new T.MeshBasicMaterial({ color: X.col("#ef4444"), transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false });
  DEF.forEach((d) => { const g = new T.Group(); BUILD[d.id](g); rg.add(g); const al = new T.Mesh(ub, altM); al.scale.set(d.w + 0.12, 0.02, d.d + 0.12); al.visible = false; g.add(al);
    IT[d.id] = { g, al, x: 1, z: 1, rot: 0, on: false }; X.tag(g, d.n + ` — ${d.w} × ${d.d} м (дарж сонгох)`, () => { X.setParam("sel", d.id); syncSel(); mark(); D.dirty(); }); });
  const selM = new T.Mesh(ub, new T.MeshBasicMaterial({ color: X.col("#facc15"), transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false })); rg.add(selM);
  const pathG = new T.BufferGeometry(), pathP = new Float32Array(900 * 3); pathG.setAttribute("position", new T.BufferAttribute(pathP, 3)); pathG.setDrawRange(0, 0);
  const pathM = new T.LineBasicMaterial({ color: X.col("#22c55e"), toneMapped: false }), pathL = new T.Line(pathG, pathM); pathL.frustumCulled = false; rg.add(pathL);
  const lbW = X.label("", [0, 0, 0]), lbL = X.label("", [0, 0, 0]);
  /* ---- геометрийн шалгалт ---- */
  const MAXC = 62 * 52, dist = new Float32Array(MAXC), par = new Int32Array(MAXC), que = new Int32Array(MAXC);
  let A = { area: 0, foot: 0, free: 0, walk: 0, df: 0, wr: 0, cost: 0, score: 0, ck: [], path: [], pr: 0.4, blocked: 0, ov: [], door: false }, vars = [];
  const rd = (r, x, z) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1));
  function analyze() {
    const p = X.p, W = p.W, L = p.L, H = p.H, ww = Math.min(p.ww, W - 0.6), Z1 = L - 0.3, R = [], bad = new Set();
    for (const d of DEF) { const it = IT[d.id]; if (!it.on) { it.r = null; continue; } const w = it.rot & 1 ? d.d : d.w, dd = it.rot & 1 ? d.w : d.d; it.r = { id: d.id, x0: it.x - w / 2, x1: it.x + w / 2, z0: it.z - dd / 2, z1: it.z + dd / 2, h: d.h, obs: !d.flat }; R.push(it.r); }
    const O = R.filter((r) => r.obs), ov = [];
    for (let i = 0; i < O.length; i++) for (let j = i + 1; j < O.length; j++) { const a = O[i], b = O[j]; if ((a.id === "chair" && b.id === "desk") || (a.id === "desk" && b.id === "chair")) continue; const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), oz = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0); if (ox > 0.02 && oz > 0.02) { ov.push(BY[a.id].n + " ∩ " + BY[b.id].n); bad.add(a.id); bad.add(b.id); } }
    let out = 0; for (const r of R) if (r.x0 < -0.01 || r.z0 < -0.01 || r.x1 > W + 0.01 || r.z1 > L + 0.01) { out++; bad.add(r.id); }
    let door = false; for (const r of O) { const ox = Math.min(r.x1, DW) - Math.max(r.x0, 0), oz = Math.min(r.z1, Z1) - Math.max(r.z0, Z1 - DW); if (ox > 0.01 && oz > 0.01 && rd(r, 0, Z1) < DW - 0.01) { door = true; bad.add(r.id); } }
    const nx = Math.round(W / CS), nz = Math.round(L / CS); let cov = 0;
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) { const x = (ix + 0.5) * CS, z = (iz + 0.5) * CS; let d = Math.min(x, W - x, z, L - z), inside = false; for (const r of O) { const q = rd(r, x, z); if (q === 0) inside = true; if (r.id !== "chair" && q < d) d = q; } dist[iz * nx + ix] = d; if (inside) cov++; }
    const reach = (r, tg) => { const sx = clamp(Math.floor((r + 0.06) / CS), 0, nx - 1), sz = clamp(Math.floor((Z1 - DW / 2) / CS), 0, nz - 1), s = sz * nx + sx; if (dist[s] < r) return null; par.fill(-2, 0, nx * nz); let h = 0, t = 0; que[t++] = s; par[s] = -1;
      while (h < t) { const c = que[h++], ix = c % nx, iz = (c / nx) | 0; if (rd(tg, (ix + 0.5) * CS, (iz + 0.5) * CS) <= r + 0.16) { const pts = []; for (let q = c; q >= 0; q = par[q]) pts.push([(q % nx + 0.5) * CS, (((q / nx) | 0) + 0.5) * CS]); return pts.reverse(); }
        if (ix > 0 && par[c - 1] === -2 && dist[c - 1] >= r) { par[c - 1] = c; que[t++] = c - 1; } if (ix < nx - 1 && par[c + 1] === -2 && dist[c + 1] >= r) { par[c + 1] = c; que[t++] = c + 1; }
        if (iz > 0 && par[c - nx] === -2 && dist[c - nx] >= r) { par[c - nx] = c; que[t++] = c - nx; } if (iz < nz - 1 && par[c + nx] === -2 && dist[c + nx] >= r) { par[c + nx] = c; que[t++] = c + nx; } }
      return null; };
    const tgs = []; if (IT.bed.r) tgs.push(["Ор", IT.bed.r]); if (IT.desk.r) tgs.push(["Ширээ", IT.desk.r]); if (IT.sofa.r) tgs.push(["Буйдан", IT.sofa.r]); if (IT.ward.r) tgs.push(["Шүүгээ", IT.ward.r]); if (!tgs.length) tgs.push(["Цонх", { x0: W / 2 - ww / 2, x1: W / 2 + ww / 2, z0: -0.1, z1: 0 }]);
    let walk = 999, wpath = [], wr = 0.4; const wl = [];
    for (const [n, tg] of tgs) { let got = 0, pts = []; for (const r of [0.6, 0.5, 0.45, 0.4, 0.35, 0.3, 0.25, 0.2, 0.15]) { const q = reach(r, tg); if (q) { got = r; pts = q; break; } } wl.push([n, got * 200]); if (got * 200 < walk) { walk = got * 200; wpath = pts; wr = got; } }
    let blk = 0; for (const r of O) if (r.h > 0.95 && r.z0 < 0.5) blk += Math.max(0, Math.min(r.x1, W / 2 + ww / 2) - Math.max(r.x0, W / 2 - ww / 2)); blk = clamp(blk / ww, 0, 1); for (const r of O) if (r.h > 0.95 && r.z0 < 0.5 && Math.min(r.x1, W / 2 + ww / 2) - Math.max(r.x0, W / 2 - ww / 2) > 0.02) bad.add(r.id);
    const wh = Math.min(1.4, H - 1.1), Aw = ww * wh * (1 - blk), At = 2 * (W * L + W * H + L * H), df = 0.7 * Aw * 65 / (At * (1 - 0.25)), area = W * L, foot = cov / (nx * nz) * 100, wratio = Aw / area;
    const cost = R.reduce((s, r) => s + BY[r.id].cost, 0);
    const ck = [["Тавилга давхцаагүй", !ov.length, ov.length ? ov.slice(0, 2).join("; ") : "давхцал 0"], ["Бүгд өрөөн дотор", !out, out ? out + " тавилга хананаас гарсан" : "тийм"], ["Хаалга чөлөөтэй нээгдэнэ", !door, door ? "эргэлтийн бүсэд саадтай" : "R = 90 см чөлөөтэй"],
      ["Явах зам ≥ 80 см", walk >= 80, wl.map(([n, v]) => `${n} ${v ? Math.round(v) : "✗"}`).join(" · ") + " см"], ["Цонх хаагдаагүй", blk < 0.05, blk < 0.05 ? "тийм" : nf(blk * 100, 0) + "% хаагдсан"],
      ["Тавилгын эзлэх талбай ≤ 40%", foot <= 40, nf(foot, 1) + "%"], ["Цонх / шал ≥ 1 : 8", wratio >= 0.125, "1 : " + nf(1 / Math.max(1e-3, wratio), 1)], ["Өдрийн гэрлийн коэфф. ≥ 2%", df >= 2, nf(df, 1) + "%"]];
    const score = clamp(Math.round(100 - Math.min(40, ov.length * 20) - out * 10 - (door ? 20 : 0) - (walk >= 80 ? 0 : walk >= 60 ? 10 : walk > 0 ? 20 : 30) - blk * 15 - (foot > 40 ? 10 : 0) - (wratio >= 0.125 ? 0 : 5) - (df >= 2 ? 0 : 5)), 0, 100);
    A = { area, foot, free: area * (1 - foot / 100), walk, df, wr: wratio, cost, score, ck, path: wpath, pr: wr, blocked: blk, ov, door, ww, bad };
    DEF.forEach((d) => { IT[d.id].al.visible = bad.has(d.id); }); swM.color.copy(X.col(door ? "#ef4444" : "#22c55e"));
    const n = Math.min(900, wpath.length); for (let i = 0; i < n; i++) { pathP[i * 3] = wpath[i][0]; pathP[i * 3 + 1] = 0.04; pathP[i * 3 + 2] = wpath[i][1]; } pathG.attributes.position.needsUpdate = true; pathG.setDrawRange(0, n); pathM.color.copy(X.col(walk >= 80 ? "#22c55e" : "#f59e0b"));
    D.dirty();
  }
  function shell() {
    const p = X.p, W = p.W, L = p.L, H = p.H, ww = Math.min(p.ww, W - 0.6), wx0 = W / 2 - ww / 2, wx1 = W / 2 + ww / 2, hd = Math.min(2.3, H - 0.2), Z1 = L - 0.3, Z0 = Z1 - DW, t = 0.1;
    rg.position.set(RX - W * SC / 2, 0.11, -L * SC / 2 + 0.1);
    setB(slab, -t - 0.05, W + t + 0.05, -0.08, -0.03, -t - 0.05, L + t + 0.05); setB(floor, 0, W, -0.03, 0, 0, L);
    setB(walls[0], -t, wx0, 0, H, -t, 0); setB(walls[1], wx1, W + t, 0, H, -t, 0); setB(walls[2], wx0, wx1, 0, 0.9, -t, 0); setB(walls[3], wx0, wx1, hd, H, -t, 0);
    setB(walls[4], -t, 0, 0, H, 0, Z0); setB(walls[5], -t, 0, 0, H, Z1, L + t); setB(walls[6], -t, 0, 2.05, H, Z0, Z1); setB(walls[7], W, W + t, 0, 0.14, 0, L + t); setB(walls[8], 0, W, 0, 0.14, L, L + t); setB(walls[9], 0, 0, 0, 0, 0, 0);
    setB(glass, wx0, wx1, 0.9, hd, -0.07, -0.04); setB(frame[0], wx0, wx1, 0.9, 0.95, -0.09, -0.01); setB(frame[1], wx0, wx1, hd - 0.05, hd, -0.09, -0.01); setB(frame[2], W / 2 - 0.025, W / 2 + 0.025, 0.9, hd, -0.09, -0.01);
    doorP.position.set(0, 0, Z1); sw.position.set(0, 0.012, Z1);
    lbW.pos = [RX, 0.5, L * SC / 2 + 0.55]; lbW.set(`Өргөн ${nf(W, 1)} м`); lbL.pos = [RX + W * SC / 2 + 0.55, 0.5, 0.1]; lbL.set(`Урт ${nf(L, 1)} м`);
  }
  function place() { DEF.forEach((d) => { const it = IT[d.id]; it.g.visible = it.on; it.g.position.set(it.x, d.flat ? 0.002 : 0, it.z); it.g.rotation.y = -it.rot * Math.PI / 2; }); mark(); }
  function mark() { const it = IT[X.p.sel], d = BY[X.p.sel]; selM.visible = !!(it && it.on); if (!selM.visible) return; const w = it.rot & 1 ? d.d : d.w, dd = it.rot & 1 ? d.w : d.d; selM.position.set(it.x, 0.004, it.z); selM.scale.set(w + 0.24, 0.012, dd + 0.24); }
  function applyLay(k) { const f = LAY[k] && LAY[k][1]; if (!f) return; const m = f(X.p.W, X.p.L); DEF.forEach((d) => { const it = IT[d.id], q = m[d.id]; it.on = !!q; if (q) { it.x = q[0]; it.z = q[1]; it.rot = q[2]; } }); syncSel(); }
  function syncSel() { const it = IT[X.p.sel]; if (!it) return; X.setParam("px", Math.round(clamp(it.x / X.p.W, 0, 1) * 100)); X.setParam("pz", Math.round(clamp(it.z / X.p.L, 0, 1) * 100)); X.setParam("rot", it.rot); }
  function all() { shell(); place(); analyze(); }
  D.draw = (c, W_, H_) => {
    const p = X.p, W = p.W, L = p.L; chrome(c, W_, H_, "Өрөөний план · М 1:50", `${nf(W, 1)} × ${nf(L, 1)} × ${nf(p.H, 1)} м`);
    pnl(c, 16, 46, 620, 568, "План (дээрээс)", "1 м = 2 см цаасан дээр");
    const k = Math.min(500 / (W + 0.2), 440 / (L + 0.2)), ox = 326 - W * k / 2 - 14, oy = 316 - L * k / 2, PX = (x) => ox + x * k, PZ = (z) => oy + z * k, ww = A.ww || p.ww, Z1 = L - 0.3;
    c.fillStyle = "#f8f5ee"; c.fillRect(PX(0), PZ(0), W * k, L * k); for (let i = 1; i < W; i++) line(c, PX(i), PZ(0), PX(i), PZ(L), "#e5dfd1"); for (let i = 1; i < L; i++) line(c, PX(0), PZ(i), PX(W), PZ(i), "#e5dfd1");
    c.strokeStyle = "#0f172a"; c.lineWidth = 7; c.strokeRect(PX(0) - 3.5, PZ(0) - 3.5, W * k + 7, L * k + 7);
    c.fillStyle = "#f8f5ee"; c.fillRect(PX(W / 2 - ww / 2), PZ(0) - 8, ww * k, 9); line(c, PX(W / 2 - ww / 2), PZ(0) - 6, PX(W / 2 + ww / 2), PZ(0) - 6, "#0284c7", 2); line(c, PX(W / 2 - ww / 2), PZ(0) - 2, PX(W / 2 + ww / 2), PZ(0) - 2, "#0284c7", 2);
    c.fillRect(PX(0) - 8, PZ(Z1 - DW), 9, DW * k); c.beginPath(); c.moveTo(PX(0), PZ(Z1)); c.arc(PX(0), PZ(Z1), DW * k, -Math.PI / 2, 0); c.closePath(); c.fillStyle = A.door ? "rgba(239,68,68,.3)" : "rgba(34,197,94,.22)"; c.fill(); c.strokeStyle = A.door ? "#dc2626" : "#16a34a"; c.lineWidth = 1.5; c.stroke(); line(c, PX(0), PZ(Z1), PX(DW), PZ(Z1), "#8b5a2b", 3);
    const COL = { bed: "#bfdbfe", desk: "#fde68a", chair: "#fecaca", ward: "#d6b48c", sofa: "#cbd5e1", table: "#e7c79b", shelf: "#d9c2a0", rug: "#fecdd3", lamp: "#fef08a" };
    ["rug", ...DEF.map((d) => d.id).filter((i) => i !== "rug")].forEach((id) => { const r = IT[id].r; if (!r) return; const x = PX(r.x0), y = PZ(r.z0), w = (r.x1 - r.x0) * k, h = (r.z1 - r.z0) * k; c.fillStyle = COL[id]; c.fillRect(x, y, w, h); c.strokeStyle = A.bad && A.bad.has(id) ? "#dc2626" : id === p.sel ? "#ca8a04" : "#475569"; c.lineWidth = A.bad && A.bad.has(id) ? 3.5 : id === p.sel ? 3 : 1.5; c.setLineDash(id === "rug" ? [6, 4] : []); c.strokeRect(x, y, w, h); c.setLineDash([]);
      if (id !== "rug" || !IT.table.r) tx(c, BY[id].n, x + w / 2, y + h / 2, { s: Math.min(14, Math.max(9, w / (BY[id].n.length * 0.62))), w: 700, c: "#1e293b", a: "center" }); });
    if (A.path.length > 1) { c.beginPath(); A.path.forEach(([x, z], i) => (i ? c.lineTo(PX(x), PZ(z)) : c.moveTo(PX(x), PZ(z)))); c.strokeStyle = A.walk >= 80 ? "rgba(22,163,74,.9)" : "rgba(217,119,6,.95)"; c.lineWidth = Math.max(3, A.pr * 2 * k * 0.35); c.lineCap = "round"; c.lineJoin = "round"; c.globalAlpha = 0.55; c.stroke(); c.globalAlpha = 1; }
    const dy = PZ(L) + 26, dx = PX(W) + 26; line(c, PX(0), dy, PX(W), dy, "#93c5fd", 1.5); [0, W].forEach((x) => line(c, PX(x) - 5, dy + 5, PX(x) + 5, dy - 5, "#93c5fd", 2)); tx(c, Math.round(W * 1000), PX(W / 2), dy - 10, { s: 14, w: 700, c: "#bfdbfe", a: "center", m: true });
    line(c, dx, PZ(0), dx, PZ(L), "#93c5fd", 1.5); [0, L].forEach((z) => line(c, dx - 5, PZ(z) + 5, dx + 5, PZ(z) - 5, "#93c5fd", 2)); c.save(); c.translate(dx + 12, PZ(L / 2)); c.rotate(-Math.PI / 2); tx(c, Math.round(L * 1000), 0, 0, { s: 14, w: 700, c: "#bfdbfe", a: "center", m: true }); c.restore();
    tx(c, "цонх " + Math.round(ww * 1000), PX(W / 2), PZ(0) - 20, { s: 12, c: "#7dd3fc", a: "center" }); tx(c, "хаалга 900", PX(0) + 6, PZ(Z1) + 14, { s: 12, c: "#86efac" });
    pnl(c, 652, 46, 356, 372, "Шалгалт");
    A.ck.forEach(([n, ok, v], i) => { const y = 82 + i * 42; c.beginPath(); c.arc(672, y, 9, 0, TAU); c.fillStyle = ok ? "#16a34a" : "#dc2626"; c.fill(); tx(c, ok ? "✓" : "✗", 672, y + 1, { s: 12, w: 800, c: "#fff", a: "center" }); tx(c, n, 690, y - 7, { s: 14, w: 700, c: "#e2e8f0" }); c.save(); c.beginPath(); c.rect(690, y + 2, 310, 18); c.clip(); tx(c, v, 690, y + 11, { s: 12, c: ok ? "#86efac" : "#fca5a5" }); c.restore(); });
    pnl(c, 652, 430, 356, 184, "Үзүүлэлт");
    [["Шалны талбай", nf(A.area, 1) + " м²"], ["Чөлөөт талбай", nf(A.free, 1) + " м²"], ["Өртөг", (A.cost / 1000).toFixed(2) + " сая ₮"]].forEach(([n, v], i) => { tx(c, n, 666, 468 + i * 30, { s: 14, c: "#94a3b8" }); tx(c, v, 996, 468 + i * 30, { s: 15, w: 700, a: "right", m: true }); });
    tx(c, "Оноо", 666, 578, { s: 15, c: "#94a3b8" }); tx(c, A.score + " / 100", 996, 574, { s: 34, w: 800, a: "right", m: true, c: A.score >= 85 ? "#86efac" : A.score >= 60 ? "#fde68a" : "#fca5a5" });
  };
  return {
    title: "Өрөөний төлөвлөлт: тавилга, зам, гэрэл",
    goal: "Өрөөний хэмжээ, хаалга, цонхыг харгалзан тавилгыг байрлуулж, <b>давхцал, хаалганы эргэлт, 80 см-ийн явах зам, цонхны гэрэл</b>-ийг геометрээр шалган, талбайн ашиглалт, өдрийн гэрлийн коэффициент, өртгийг тооцож хувилбаруудыг оноогоор харьцуулна.",
    kit: ["Өрөөний макет (хана, хаалга, цонх)", "Тавилгын загвар: ор, ширээ, сандал, шүүгээ, буйдан, жижиг ширээ, номын тавиур, хивс, чийдэн", "1 : 50 масштабын план зурах програм", "Хэмжээсийн шугам, гэрлийн тооцооны хүснэгт"],
    theory: "<b>Масштаб 1 : 50</b>: зураг дээрх 2 см = бодит 1 м.<br><b>Талбай</b>: S = өргөн × урт; тавилгын эзлэх хувь = S<sub>тавилга</sub>/S·100% (≤ 35–40% бол тухтай).<br><b>Явах зам</b>: хүн чөлөөтэй явахад ≥ 80 см, гол замд 90–120 см. Програм шалыг 10 см-ийн торонд хувааж, цэг бүрээс хамгийн ойрын саад хүртэлх зайг тооцон, хаалганаас ор, ширээ, буйдан, шүүгээ тус бүр хүртэл <b>BFS хайлтаар</b> өнгөрөх хамгийн өргөн замыг олно (сандлыг ширээн доор түлхэж болох тул замын саадад тооцохгүй).<br><b>Хаалга</b>: 90 см-ийн радиустай дөрөвний дугуй чөлөөтэй байх ёстой.<br><b>Байгалийн гэрэл</b>: цонхны талбай / шалны талбай ≥ 1 : 8. Өдрийн гэрлийн дундаж коэффициент DF = T·A<sub>ц</sub>·θ / (A<sub>нийт</sub>·(1 − R²)); T = 0.7 (шил), θ = 65° (тэнгэрийн харагдах өнцөг), R = 0.5 (гадаргуун ойлт), A<sub>нийт</sub> — өрөөний бүх гадаргуу. DF ≥ 2% бол гэрэлтэй өрөө.",
    safety: "Бодит тавилга зөөхдөө хоёулаа өргөж, нуруугаа шулуун байлга. Өндөр шүүгээ, тавиурыг хананд бэхэл. Гарах зам, хаалгыг хэзээ ч бүү хаа.",
    steps: ["Өрөөний өргөн, урт, өндөр, цонхны өргөнийг тохируул", "«Буруу байрлал» хувилбарыг сонгож улаанаар тэмдэглэгдсэн зөрчлүүдийг ол", "Тавилга сонгож (жагсаалтаас эсвэл макет дээр дарж) байрлал, эргэлтийг өөрчлөн зөрчлийг арилга", "Явах зам ≥ 80 см, хаалга чөлөөтэй, цонх хаагдаагүй эсэхийг планаас шалга", "Бусад хувилбарыг туршиж «Хувилбар бүртгэх» товчоор оноог харьцуул", "Хамгийн өндөр оноотой хувилбарыг сонгож дүгнэ"],
    params: [
      { k: "W", n: "Өрөөний өргөн", u: "м", min: 3, max: 6, step: 0.1, v: 4.2 }, { k: "L", n: "Өрөөний урт", u: "м", min: 3, max: 5, step: 0.1, v: 3.6 }, { k: "H", n: "Таазны өндөр", u: "м", min: 2.4, max: 3.2, step: 0.1, v: 2.7 }, { k: "ww", n: "Цонхны өргөн", u: "м", min: 0.8, max: 2.4, step: 0.1, v: 1.8 },
      { k: "lay", n: "Байрлалын хувилбар", opts: Object.entries(LAY).map(([k, v]) => [k, v[0]]), v: "bed" },
      { k: "sel", n: "Сонгосон тавилга", opts: DEF.map((d) => [d.id, d.n]), v: "desk" },
      { k: "px", n: "Байрлал X (өргөний дагуу)", u: "%", min: 0, max: 100, step: 1, v: 40 }, { k: "pz", n: "Байрлал Z (уртын дагуу)", u: "%", min: 0, max: 100, step: 1, v: 10 },
      { k: "rot", n: "Эргэлт", opts: [[0, "0°"], [1, "90°"], [2, "180°"], [3, "270°"]], v: 0 },
    ],
    actions: [{ k: "rec", n: "Хувилбар бүртгэх", icon: "check", pri: true }, { k: "tog", n: "Тавилга нэмэх / хасах", icon: "shuffle" }],
    chart: { x: "Хувилбар", y: "Оноо", yr: [0, 100], lines: [{ y: 85, n: "сайн", c: "#16a34a" }] },
    cols: ["Хувилбар", "Талбай, м²", "Тавилга, %", "Зам, см", "DF, %", "Өртөг, сая ₮", "Оноо"],
    view: { pos: [2.2, 9.8, 13.0], target: [0.8, 1.0, -0.3] },
    reset() { vars = []; applyLay(X.p.lay); all(); X.result(null); },
    onParam(k, v) {
      if (k === "W" || k === "L" || k === "H" || k === "ww") { X.step(0); if (X.p.lay !== "custom" && (k === "W" || k === "L")) applyLay(X.p.lay); else DEF.forEach((d) => { const it = IT[d.id]; it.x = Math.min(it.x, X.p.W); it.z = Math.min(it.z, X.p.L); }); }
      else if (k === "lay") { const sz = LAY[v] && LAY[v][2]; if (sz) { X.setParam("W", sz[0]); X.setParam("L", sz[1]); X.setParam("ww", sz[2]); X.note(`${LAY[v][0].split(" (")[0]}: жишиг өрөө ${nf(sz[0], 1)} × ${nf(sz[1], 1)} м, цонх ${nf(sz[2], 1)} м`); } applyLay(v); if (v === "bad") X.step(1); }
      else if (k === "sel") syncSel();
      else { const it = IT[X.p.sel]; if (it) { if (!it.on) it.on = true; it.x = X.p.px / 100 * X.p.W; it.z = X.p.pz / 100 * X.p.L; it.rot = +X.p.rot; if (X.p.lay !== "custom") X.setParam("lay", "custom"); X.step(2); } }
      all(); if (A.walk >= 80 && !A.door && A.blocked < 0.05) X.step(3);
    },
    onAction(k) {
      if (k === "tog") { const it = IT[X.p.sel]; it.on = !it.on; if (it.on) { it.x = X.p.px / 100 * X.p.W; it.z = X.p.pz / 100 * X.p.L; } if (X.p.lay !== "custom") X.setParam("lay", "custom"); all(); X.note(BY[X.p.sel].n + (it.on ? " нэмэгдлээ" : " хасагдлаа")); }
      if (k === "rec") { const nm = (LAY[X.p.lay] || LAY.custom)[0].split(" (")[0]; X.row([nm, +A.area.toFixed(1), +A.foot.toFixed(1), Math.round(A.walk), +A.df.toFixed(1), +(A.cost / 1000).toFixed(2), A.score]); vars.push(["№" + (vars.length + 1), A.score, A.score >= 85 ? "#16a34a" : A.score >= 60 ? "#f59e0b" : "#dc2626"]); X.bars(vars.slice(-8)); X.step(4);
        const fails = A.ck.filter((q) => !q[1]).map((q) => q[0]); if (vars.length >= 2) X.step(5);
        X.result(`«${nm}»: шал ${nf(A.area, 1)} м², тавилга ${nf(A.foot, 1)}%, хамгийн нарийн зам <b>${Math.round(A.walk)} см</b>, DF ${nf(A.df, 1)}%, өртөг ${(A.cost / 1000).toFixed(2)} сая ₮ → <b>${A.score} оноо</b>. ${fails.length ? "Зөрчил: " + fails.join(", ") + "." : "Бүх шалгуурыг хангасан."}`); }
    },
    tick(dt) { D.tick(dt); },
    read: () => [["Талбай", nf(A.area, 1), "м²"], ["Тавилга", nf(A.foot, 1), "%"], ["Зам", Math.round(A.walk), "см"], ["DF", nf(A.df, 1), "%"], ["Өртөг", (A.cost / 1000).toFixed(2), "сая ₮"], ["Оноо", A.score]],
    snap: () => ({ it: DEF.map((d) => { const it = IT[d.id]; return [it.on ? 1 : 0, +it.x.toFixed(2), +it.z.toFixed(2), it.rot]; }), n: vars.length }),
    load(s) { if (!s || !s.it) return; DEF.forEach((d, i) => { const q = s.it[i], it = IT[d.id]; if (q) { it.on = !!q[0]; it.x = q[1]; it.z = q[2]; it.rot = q[3]; } }); all(); },
  };
};

/* ============================================================================================
   8. city — Сүүдрийн судалгаа
   ============================================================================================ */
M.city = (X) => {
  const T = X.T, D = mkMon(X, -4.9, -2.3, 0.35, { w: 4.2, h: 2.58, title: "Нарны тооцоо — дэлгэц" }), GL = sceneLights(X);
  const U = 20, PXc = 2.3, SW = 200, SD = 136, ZN = -24, FH = 3, RULE = 2;
  const DATES = { win: [355, "12-р сарын 22 · өвлийн туйл"], nov: [305, "11-р сарын 1"], equ: [80, "3-р сарын 21 · тэнцэл"], sum: [172, "6-р сарын 22 · зуны туйл"] };
  const cg = new T.Group(); cg.scale.setScalar(1 / U); cg.position.set(PXc, 0.12, 0); X.g.add(cg);
  const ub = new T.BoxGeometry(1, 1, 1); ub.translate(0, 0.5, 0);
  const base = new T.Mesh(ub, X.mat("#4b5563", { r: 0.8 })); base.scale.set(SW + 4, 2.2, SD + 4); base.position.y = -2.3; cg.add(base);
  const gcv = canvas(600, 408), gc = gcv.getContext("2d"), gnd = planeTex(X, SW, SD, gcv, { r: 0.95 }); gnd.rotation.x = -Math.PI / 2; gnd.position.y = 0.02; cg.add(gnd); X.tag(gnd, "Хорооллын талбай 200 × 136 м (1 : 2000)");
  const wcv = canvas(64, 64), wc = wcv.getContext("2d"); wc.fillStyle = "#e7e2d8"; wc.fillRect(0, 0, 64, 64); wc.fillStyle = "#3b5b7a"; wc.fillRect(14, 16, 36, 32); wc.fillStyle = "#c9c3b6"; wc.fillRect(0, 60, 64, 4);
  const roofM = ownMat(X, "#9aa1ab", { r: 0.85, env: 0.45 }); gnd.material.envMapIntensity = 0.35;
  const mkB = (tint, name) => { const tex = texOf(X, wcv); tex.wrapS = tex.wrapT = T.RepeatWrapping; const sm = new T.MeshStandardMaterial({ map: tex, color: X.col(tint), roughness: 0.8, envMapIntensity: 0.45 }), m = new T.Mesh(ub, [sm, sm, roofM, roofM, sm, sm]); cg.add(m); const b = { m, tex, x0: 0, x1: 0, z0: 0, z1: 0, h: 0, fl: 1, res: true, name }; X.tag(m, name); return b; };
  const BL = [mkB("#f3e9d6", "Орон сууц (хойд эгнээ)"), mkB("#f6efe0", "Орон сууц (хойд эгнээ) — шалгах фасад"), mkB("#f3e9d6", "Орон сууц (хойд эгнээ)"), mkB("#e8d8c8", "Орон сууц (урд эгнээ)"), mkB("#f0dcc6", "Орон сууц (урд эгнээ)"), mkB("#e8d8c8", "Орон сууц (урд эгнээ)"), mkB("#fde2b8", "Цэцэрлэг"), mkB("#d9e6f2", "Дэлгүүр")];
  BL[6].res = BL[7].res = false;
  const setBld = (b, cx, cz, w, d, fl) => { b.fl = fl; b.h = fl * FH; b.x0 = cx - w / 2; b.x1 = cx + w / 2; b.z0 = cz - d / 2; b.z1 = cz + d / 2; b.m.position.set(cx, 0, cz); b.m.scale.set(w, b.h, d); b.tex.repeat.set(Math.max(2, Math.round(w / 4.4)), fl); };
  const trunkG = new T.CylinderGeometry(0.5, 0.7, 4, 6), crownG = new T.ConeGeometry(3.2, 8, 7), trM = X.mat("#6b4a2b"), crM = X.mat("#2f7d3a", { flat: true, r: 0.9 });
  const trees = Array.from({ length: 14 }, () => { const g = new T.Group(); const a = new T.Mesh(trunkG, trM); a.position.y = 2; g.add(a); const b = new T.Mesh(crownG, crM); b.position.y = 7.5; g.add(b); cg.add(g); return g; });
  // тоглоомын талбайн хэрэгсэл
  const pg = new T.Group(); cg.add(pg); { const sl = X.box(2, 3, 2, "#ef4444"); sl.position.set(-8, 0, 0); pg.add(sl); const rp = X.box(1.6, 0.3, 6, "#facc15"); rp.position.set(-8, 1.4, 3.6); rp.rotation.x = 0.42; pg.add(rp); [-1, 1].forEach((s) => { const p = X.box(0.4, 4, 0.4, "#2563eb"); p.position.set(6 + s * 3, 0, -2); pg.add(p); }); const tb = X.box(6.4, 0.4, 0.4, "#2563eb"); tb.position.set(6, 4, -2); pg.add(tb); const sb = X.cyl(3.2, 3.2, 0.4, "#fbbf24", { seg: 16 }); sb.position.set(4, 0, 6); pg.add(sb); } X.tag(pg, "Тоглоомын талбай — нарны цагийг шалгах хэсэг");
  const sunM = new T.Mesh(new T.SphereGeometry(0.22, 20, 14), new T.MeshBasicMaterial({ color: X.col("#fde047"), toneMapped: false })); X.g.add(sunM); const RS = 6.0;
  const arcP = new Float32Array(65 * 3), arcG = new T.BufferGeometry(); arcG.setAttribute("position", new T.BufferAttribute(arcP, 3)); const arcL = new T.Line(arcG, new T.LineBasicMaterial({ color: X.col("#fbbf24"), toneMapped: false })); arcL.frustumCulled = false; X.g.add(arcL);
  const rayP = new Float32Array(6), rayG = new T.BufferGeometry(); rayG.setAttribute("position", new T.BufferAttribute(rayP, 3)); const rayL = new T.Line(rayG, new T.LineBasicMaterial({ color: X.col("#fde047"), toneMapped: false })); rayL.frustumCulled = false; X.g.add(rayL);
  X.label("Хойд", [PXc, 0.5, -SD / U / 2 - 0.35]); X.label("Урд", [PXc, 0.5, SD / U / 2 + 0.45]); const sunLb = X.label("Нар", sunM), pgLb = X.label("Тоглоомын талбай", pg);
  /* ---- нарны тооцоо ---- */
  let Sn = { alt: 0, az: 0, dir: [0, 1, 0], decl: 0 }, R = { hours: 0, ctr: [], noonAlt: 0, noonSh: 0, rise: 6, set: 18, far: 0, bcr: 0, green: 0, dens: 0, hmax: 0, pz: 0, pd: 20 }, playing = false, tm = 12, lastQ = -1;
  const declOf = () => 23.44 * Math.sin(TAU * (284 + DATES[X.p.date][0]) / 365);
  function sunAt(h, out) { const ph = X.p.lat * RAD, de = Sn.decl * RAD, w = 15 * (h - 12) * RAD, sa = Math.sin(ph) * Math.sin(de) + Math.cos(ph) * Math.cos(de) * Math.cos(w), alt = Math.asin(clamp(sa, -1, 1)), ca = Math.cos(alt);
    let az = Math.acos(clamp((sa * Math.sin(ph) - Math.sin(de)) / Math.max(1e-6, ca * Math.cos(ph)), -1, 1)); if (w < 0) az = -az; out.alt = alt; out.az = az; out.dir = [-ca * Math.sin(az), sa, ca * Math.cos(az)]; return out; }
  const heights = (fl) => X.p.pre === "step" ? [Math.max(2, Math.round(fl * 0.5)), fl, Math.min(25, Math.round(fl * 1.5))] : X.p.pre === "tower" ? [5, fl, 5] : [fl, fl, fl];
  const hit = (px, py, pz, d, hs) => { for (let i = 0; i < BL.length; i++) { const b = BL[i], h = hs && i >= 3 && i <= 5 ? hs[i - 3] * FH : b.h; let t0 = 0.01, t1 = 1e9;
    if (Math.abs(d[0]) < 1e-9) { if (px < b.x0 || px > b.x1) continue; } else { let a = (b.x0 - px) / d[0], c = (b.x1 - px) / d[0]; if (a > c) { const q = a; a = c; c = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); }
    if (Math.abs(d[2]) < 1e-9) { if (pz < b.z0 || pz > b.z1) continue; } else { let a = (b.z0 - pz) / d[2], c = (b.z1 - pz) / d[2]; if (a > c) { const q = a; a = c; c = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); }
    { let a = (0 - py) / d[1], c = (h - py) / d[1]; if (a > c) { const q = a; a = c; c = q; } t0 = Math.max(t0, a); t1 = Math.min(t1, c); }
    if (t0 <= t1) return true; } return false; };
  const tmp = {};
  function targets() { const pts = []; if (X.p.tgt === "fac") { for (const x of [-16, -8, 0, 8, 16]) pts.push([x, 1.5, ZN + 0.3]); } else for (const x of [-10, 0, 10]) for (const z of [-0.3, 0, 0.3]) pts.push([x, 0.5, R.pz + z * R.pd]); return pts; }
  function dayHours(hs, tl) { const pts = targets(), fac = X.p.tgt === "fac", st = 1 / 6; let sum = 0; for (let h = 3; h <= 21.001; h += st) { sunAt(h + st / 2, tmp); let f = 0; if (tmp.alt > 0.5 * RAD && (!fac || tmp.dir[2] > 0.03)) { for (const q of pts) if (!hit(q[0], q[1], q[2], tmp.dir, hs)) f++; f /= pts.length; } else f = -1; if (tl) tl.push(f); if (f > 0) sum += f * st; } return sum; }
  function layout() {
    const p = X.p, gap = p.gap, hs = heights(p.fl), zs = ZN + gap + 7;
    [-56, 0, 56].forEach((x, i) => { setBld(BL[i], x, ZN - 7, 44, 14, 5); setBld(BL[3 + i], x, zs, 44, 14, hs[i]); }); setBld(BL[6], -60, -55, 30, 14, 2); setBld(BL[7], 50, -55, 24, 14, 1);
    R.pz = ZN + gap / 2; R.pd = Math.min(24, gap - 10); pg.position.set(0, 0.1, R.pz); pg.scale.setScalar(clamp(R.pd / 22, 0.45, 1));
    trees.forEach((t, i) => { if (i < 10) t.position.set(i < 5 ? -93 : 93, 0, -52 + (i % 5) * 26); else t.position.set(i < 12 ? -24 : 24, 0, R.pz + (i % 2 ? -1 : 1) * R.pd * 0.3); });
    // газрын зураг (3 px/м)
    const G = (x) => (x + SW / 2) * 3, Z = (z) => (z + SD / 2) * 3; gc.fillStyle = "#7fae52"; gc.fillRect(0, 0, 600, 408); gc.fillStyle = "#4b5563"; gc.fillRect(0, 0, 600, 24); gc.fillRect(0, 384, 600, 24); gc.fillRect(0, 0, 24, 408); gc.fillRect(576, 0, 24, 408);
    gc.strokeStyle = "#f8fafc"; gc.lineWidth = 1.5; gc.setLineDash([10, 8]); gc.strokeRect(12, 12, 576, 384); gc.setLineDash([]);
    gc.fillStyle = "#b9b4a8"; gc.fillRect(G(-92), Z(ZN), 552, 12); gc.fillRect(G(-92), Z(ZN + gap) - 12, 552, 12); gc.fillRect(G(-30), Z(ZN), 12, gap * 3); gc.fillRect(G(26), Z(ZN), 12, gap * 3);
    gc.fillStyle = "#e9d8a6"; rr(gc, G(-15), Z(R.pz - R.pd / 2), 90, R.pd * 3, 8); gc.fill(); gc.strokeStyle = "#ca8a04"; gc.lineWidth = 2; gc.stroke();
    gc.fillStyle = "#6b7280"; gc.fillRect(G(0), Z(-62), 90, 42); gc.strokeStyle = "#e5e7eb"; gc.lineWidth = 1; for (let i = 1; i < 6; i++) { gc.beginPath(); gc.moveTo(G(0) + i * 15, Z(-62)); gc.lineTo(G(0) + i * 15, Z(-62) + 42); gc.stroke(); }
    gc.fillStyle = "#374151"; gc.font = "800 20px " + FN; gc.textAlign = "center"; gc.fillText("Х", 300, 44); gc.beginPath(); gc.moveTo(300, 26); gc.lineTo(292, 34); gc.lineTo(308, 34); gc.fill(); gnd.refresh();
    const site = SW * SD, fp = BL.reduce((s, b) => s + (b.x1 - b.x0) * (b.z1 - b.z0), 0), gfa = BL.reduce((s, b) => s + (b.x1 - b.x0) * (b.z1 - b.z0) * b.fl, 0), res = BL.filter((b) => b.res).reduce((s, b) => s + (b.x1 - b.x0) * (b.z1 - b.z0) * b.fl, 0);
    R.bcr = fp / site * 100; R.far = gfa / site; R.green = Math.max(0, (SW - 16) * (SD - 16) - fp - 2 * 184 * 4 - 2 * 4 * gap - 30 * R.pd - 30 * 14) / site * 100; // доторх талбай − барилга − явган зам − тоглоомын талбай − зогсоол
    R.dens = res / 18 / (site / 1e4); R.hmax = Math.max(...hs) * FH; // 18 м² / хүн; урд эгнээний хамгийн өндөр барилга
  }
  function study() {
    Sn.decl = declOf(); const tl = []; R.hours = dayHours(null, tl); R.ctr = tl;
    sunAt(12, tmp); R.noonAlt = tmp.alt / RAD; R.noonSh = tmp.alt > 0.01 ? R.hmax / Math.tan(tmp.alt) : Infinity;
    const cw = -Math.tan(X.p.lat * RAD) * Math.tan(Sn.decl * RAD), hd = Math.acos(clamp(cw, -1, 1)) / RAD / 15; R.rise = 12 - hd; R.set = 12 + hd;
    for (let i = 0; i <= 64; i++) { sunAt(R.rise + (R.set - R.rise) * i / 64, tmp); arcP[i * 3] = PXc + tmp.dir[0] * RS; arcP[i * 3 + 1] = 0.12 + Math.max(0, tmp.dir[1]) * RS; arcP[i * 3 + 2] = tmp.dir[2] * RS; } arcG.attributes.position.needsUpdate = true;
    plot(); D.dirty();
  }
  function plot() {
    if (X.p.ch === "hours") { const pts = []; for (let f = 2; f <= 25; f += f < 12 ? 1 : 2) pts.push([f, +dayHours(heights(f)).toFixed(2)]); X.chartCfg({ x: "Урд эгнээний давхрын тоо", y: "Нарны цаг, ц", yr: [0, 16], lines: [{ y: RULE, n: "норм ≥ " + RULE + " ц", c: "#e11d48" }, { x: X.p.fl, n: X.p.fl + " давхар", c: "#7c3aed" }] }); X.plotSet(0, pts); }
    else { const pts = []; for (let h = Math.ceil(R.rise * 4) / 4; h <= R.set; h += 0.25) { sunAt(h, tmp); if (tmp.alt > 2 * RAD) pts.push([h, Math.min(400, R.hmax / Math.tan(tmp.alt))]); } X.chartCfg({ x: "Цаг (нарны)", y: "Сүүдрийн урт, м", yr: [0, 400], lines: [{ x: tm, n: nf(tm, 2) + " ц", c: "#7c3aed" }, { y: X.p.gap, n: "зай " + X.p.gap + " м", c: "#16a34a" }] }); X.plotSet(0, pts); }
  }
  function sunUpd() {
    sunAt(tm, Sn); const d = Sn.dir, up = Sn.alt > 0, k = clamp(Math.sin(Math.max(0, Sn.alt)) * 3, 0, 1);
    sunM.visible = up; sunLb.show(up); rayL.visible = up; if (up) { sunM.position.set(PXc + d[0] * RS, 0.12 + d[1] * RS, d[2] * RS); rayP.set([sunM.position.x, sunM.position.y, sunM.position.z, PXc, 0.2, R.pz / U]); rayG.attributes.position.needsUpdate = true; sunLb.set(`Нар · ${nf(Sn.alt / RAD, 1)}°`); }
    // чиглэлт гэрлийн зорилт — эх цэг (0,0,0): байрлал нь нарны чиглэлтэй яг давхцана (ширээний ±12 сүүдрийн хүрээ хотыг бүрхэнэ)
    if (GL.ok) { GL.sun.position.set(d[0] * 30, Math.max(0.5, d[1] * 30), d[2] * 30); GL.sun.intensity = up ? 0.4 + 1.25 * k : 0; GL.sun.color.copy(k < 0.5 ? SUNC[0] : SUNC[1]); GL.hemi.intensity = 0.14 + 0.3 * k; GL.fill.intensity = 0.06 + 0.1 * k; }
  }
  const SUNC = [X.col("#ffc98a"), X.col("#fff6e6")];
  const hm = (h) => { const m = Math.round(h * 60); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`; }; // 9.995 → 10:00
  const lenNow = () => Sn.alt > 0.01 ? R.hmax / Math.tan(Sn.alt) : Infinity;
  const scv = canvas(380, 262), sx = scv.getContext("2d");
  D.draw = (c, W, H) => {
    const p = X.p, up = Sn.alt > 0; chrome(c, W, H, "Сүүдрийн судалгаа · " + DATES[p.date][1], `φ ${nf(p.lat, 1)}° · ${hm(tm)}`);
    pnl(c, 16, 46, 596, 438, "Сүүдрийн план (хойд зүг дээр)", up ? "сүүдэр " + (isFinite(lenNow()) ? nf(Math.min(999, lenNow()), 0) : "∞") + " м" : "шөнө");
    const k = 2.85, ox = 29, oy = 80, PX = (x) => ox + (x + SW / 2) * k, PZ = (z) => oy + (z + SD / 2) * k;
    c.save(); c.beginPath(); c.rect(ox, oy, SW * k, SD * k); c.clip(); c.drawImage(gcv, ox, oy, SW * k, SD * k);
    if (up) { sx.clearRect(0, 0, 380, 262); sx.fillStyle = "#0f172a"; const s = 380 / (SW * k) * k, QX = (x) => (x + SW / 2) * s, QZ = (z) => (z + SD / 2) * s; for (const b of BL) { const L_ = Math.min(600, b.h / Math.tan(Math.max(0.02, Sn.alt))), n = Math.hypot(Sn.dir[0], Sn.dir[2]) || 1, dx = -Sn.dir[0] / n * L_, dz = -Sn.dir[2] / n * L_, cs = [[b.x0, b.z0], [b.x1, b.z0], [b.x1, b.z1], [b.x0, b.z1]];
      for (let i = 0; i < 4; i++) { const a = cs[i], q = cs[(i + 1) % 4]; sx.beginPath(); sx.moveTo(QX(a[0]), QZ(a[1])); sx.lineTo(QX(q[0]), QZ(q[1])); sx.lineTo(QX(q[0] + dx), QZ(q[1] + dz)); sx.lineTo(QX(a[0] + dx), QZ(a[1] + dz)); sx.closePath(); sx.fill(); } sx.fillRect(QX(b.x0 + dx), QZ(b.z0 + dz), (b.x1 - b.x0) * s, (b.z1 - b.z0) * s); }
      c.globalAlpha = 0.5; c.drawImage(scv, 0, 0, 380, 262, ox, oy, SW * k, SD * k); c.globalAlpha = 1; } else { c.fillStyle = "rgba(15,23,42,.6)"; c.fillRect(ox, oy, SW * k, SD * k); }
    BL.forEach((b, i) => { c.fillStyle = i >= 3 && i <= 5 ? "#f1c9a0" : i < 3 ? "#f8ecd4" : "#dbeafe"; c.fillRect(PX(b.x0), PZ(b.z0), (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); c.strokeStyle = "#334155"; c.lineWidth = 1.5; c.strokeRect(PX(b.x0), PZ(b.z0), (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); tx(c, b.fl + " д · " + b.h + " м", PX((b.x0 + b.x1) / 2), PZ((b.z0 + b.z1) / 2), { s: 13, w: 700, c: "#1e293b", a: "center" }); });
    targets().forEach((q) => { const lit = up && (p.tgt !== "fac" || Sn.dir[2] > 0.03) && !hit(q[0], q[1], q[2], Sn.dir); c.beginPath(); c.arc(PX(q[0]), PZ(q[2]), 5, 0, TAU); c.fillStyle = lit ? "#fde047" : "#475569"; c.fill(); c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; c.stroke(); });
    if (up) { const n = Math.hypot(Sn.dir[0], Sn.dir[2]) || 1, ax = PX(84), az = PZ(52); line(c, ax, az, ax + Sn.dir[0] / n * 30, az + Sn.dir[2] / n * 30, "#f59e0b", 3); c.beginPath(); c.arc(ax + Sn.dir[0] / n * 30, az + Sn.dir[2] / n * 30, 8, 0, TAU); c.fillStyle = "#fde047"; c.fill(); }
    c.restore(); c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(ox, oy, SW * k, SD * k); line(c, PX(-90), PZ(60), PX(-40), PZ(60), "#f8fafc", 3); tx(c, "50 м", PX(-65), PZ(60) - 10, { s: 12, w: 700, c: "#f8fafc", a: "center" });
    pnl(c, 16, 496, 992, 118, "Өдрийн нарны цаг — " + (p.tgt === "fac" ? "хойд эгнээний урд фасад (1-р давхар)" : "тоглоомын талбай"), `нийт ${nf(R.hours, 1)} ц · норм ≥ ${RULE} ц`);
    const tx0 = 60, tw = 920, TXh = (h) => tx0 + (h - 3) / 18 * tw; R.ctr.forEach((f, i) => { const h = 3 + i / 6; c.fillStyle = f < 0 ? "#1e293b" : f === 0 ? "#475569" : `rgba(250,204,21,${0.35 + 0.65 * f})`; c.fillRect(TXh(h), 540, tw / 108 + 0.6, 34); });
    for (let h = 4; h <= 20; h += 2) { line(c, TXh(h), 574, TXh(h), 582, "#94a3b8"); tx(c, h + ":00", TXh(h), 594, { s: 12, c: "#94a3b8", a: "center", m: true }); } line(c, TXh(tm), 532, TXh(tm), 582, "#e11d48", 3);
    badge(c, 820, 502, 176, R.hours >= RULE ? "Норм хангана" : "Норм хангахгүй", R.hours >= RULE);
    pnl(c, 628, 46, 380, 226, "Нарны зам (өндөр – цаг)", `мандах ${nf(R.rise, 1)} · жаргах ${nf(R.set, 1)}`);
    const gx = 668, gy = 80, gw = 322, gh = 160, GX = (h) => gx + (h - 3) / 18 * gw, GY = (a) => gy + gh - clamp(a, 0, 90) / 90 * gh; c.strokeStyle = "#334155"; c.lineWidth = 1; c.strokeRect(gx, gy, gw, gh);
    [0, 30, 60, 90].forEach((a) => { line(c, gx, GY(a), gx + gw, GY(a), "#1c2840"); tx(c, a + "°", gx - 6, GY(a), { s: 11, c: "#7c8aa5", a: "right" }); }); [6, 9, 12, 15, 18].forEach((h) => { line(c, GX(h), gy, GX(h), gy + gh, "#1c2840"); tx(c, h, GX(h), gy + gh + 12, { s: 11, c: "#7c8aa5", a: "center" }); });
    c.beginPath(); let st = false; for (let h = 3; h <= 21; h += 0.2) { sunAt(h, tmp); if (tmp.alt <= 0) continue; const x = GX(h), y = GY(tmp.alt / RAD); if (st) c.lineTo(x, y); else { c.moveTo(x, y); st = true; } } c.strokeStyle = "#fbbf24"; c.lineWidth = 3; c.stroke();
    if (up) { c.beginPath(); c.arc(GX(tm), GY(Sn.alt / RAD), 8, 0, TAU); c.fillStyle = "#fde047"; c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke(); }
    pnl(c, 628, 284, 380, 200, "Тооцоо");
    [["Нарны өндөр / азимут", up ? `${nf(Sn.alt / RAD, 1)}° / ${nf(Sn.az / RAD, 0)}°` : "тэнгэрийн хаяанаас доош"], ["Үд дундын өндөр 90° − φ + δ", nf(R.noonAlt, 1) + "°"], ["Сүүдрийн урт h / tan α (" + R.hmax + " м)", isFinite(lenNow()) ? nf(Math.min(9999, lenNow()), 0) + " м" : "∞"], ["Барилгажилт / FAR", nf(R.bcr, 1) + "% / " + nf(R.far, 2)], ["Ногоон байгууламж", nf(R.green, 1) + "%"], ["Нягтрал", nf(R.dens, 0) + " хүн/га"]].forEach(([n, v], i) => { tx(c, n, 642, 320 + i * 28, { s: 13, c: "#94a3b8" }); tx(c, v, 996, 320 + i * 28, { s: 14, w: 700, a: "right", m: true }); });
  };
  return {
    title: "Сүүдрийн судалгаа: нар, барилгын өндөр, зай",
    goal: "Өргөрөг, улирал, цагаас хамаарах <b>нарны өндөр ба азимутыг</b> тооцож, барилгын сүүдрийн уртыг h / tan α томьёогоор олох; тоглоомын талбай ба орон сууцны фасадад өдөрт хэдэн цаг нар тусахыг цацрагийн шалгалтаар тодорхойлж, барилгын өндөр, хоорондын зайг нормд нийцүүлэх.",
    kit: ["Хорооллын масс загвар 1 : 2000 (8 барилга, тоглоомын талбай, мод, зам)", "Нарны замыг дуурайх чиглэлт гэрэл (гелиодон)", "Нарны тооцооны програмтай компьютер"],
    theory: "<b>Нарны хазайлт</b>: δ = 23.44°·sin(360°·(284 + n)/365), n — жилийн өдөр.<br><b>Цагийн өнцөг</b>: ω = 15°·(t − 12).<br><b>Нарны өндөр</b>: sin α = sin φ·sin δ + cos φ·cos δ·cos ω; үд дунд α = 90° − φ + δ (Улаанбаатар φ = 47.9°: өвлийн туйлд 18.7°, зуны туйлд 65.5°).<br><b>Азимут</b> (урд зүгээс): cos A = (sin α·sin φ − sin δ)/(cos α·cos φ).<br><b>Сүүдрийн урт</b>: L = h / tan α. <b>Өдрийн урт</b>: 2·arccos(−tan φ·tan δ)/15 цаг.<br><b>Нарны цаг</b>: өдрийг 10 минутын алхмаар гүйлгэж, цэг бүрээс нар руу татсан цацраг барилгатай огтлолцох эсэхийг шалгана. Нарны цаг = Σ f·Δt (f — тухайн 10 минутад нартай байсан шалгах цэгийн хувь), өөрөөр хэлбэл шалгах цэгүүдийн дундаж нийт нарны цаг. Норм: тоглоомын талбай, орон сууцны цонхонд өдөрт нийт ≥ 2 цаг шууд нар.<br><b>FAR</b> (талбайн ашиглалтын коэфф.) = нийт давхрын талбай / газрын талбай; <b>барилгажилт</b> = барилгын суурийн талбай / газрын талбай.",
    safety: "Нар руу шууд бүү хар. Макетын хурц ирмэгтэй хэсгүүдийг болгоомжтой барь. Гелиодоны чийдэн халдаг.",
    steps: ["Өвлийн туйлын өдрийг сонгож «Өдрийг гүйлгэх» товчоор сүүдрийн хөдөлгөөнийг ажигла", "Цагийг 12:00 болгож үд дундын нарны өндөр, сүүдрийн уртыг h / tan α томьёогоор шалга", "Урд эгнээний давхрын тоог өсгөж тоглоомын талбайн нарны цаг хэрхэн буурахыг хар", "Барилга хоорондын зайг өөрчилж нормыг (≥ 2 цаг) хангах хамгийн бага зайг ол", "Тэнцэл, зуны туйл, өөр өргөрөгт харьцуул; шалгах цэгийг фасад болгож үз", "Хувилбаруудаа «Бүртгэх» товчоор хүснэгтэд нэмж FAR, ногоон байгууламжийг харьцуул"],
    params: [
      { k: "lat", n: "Өргөрөг φ (хойд)", u: "°", min: 0, max: 66, step: 0.1, v: 47.9 }, { k: "date", n: "Огноо", opts: Object.entries(DATES).map(([k, v]) => [k, v[1]]), v: "win" }, { k: "time", n: "Цаг (нарны)", u: "ц", min: 4, max: 21, step: 0.25, v: 12 },
      { k: "pre", n: "Урд эгнээний өндрийн хувилбар", opts: [["uni", "Ижил өндөр"], ["step", "Шаталсан (0.5× · 1× · 1.5×)"], ["tower", "Дундаа цамхаг (5 · N · 5)"]], v: "uni" },
      { k: "fl", n: "Урд эгнээний давхар N", min: 2, max: 25, step: 1, v: 9 }, { k: "gap", n: "Эгнээ хоорондын зай", u: "м", min: 20, max: 70, step: 2, v: 40 },
      { k: "tgt", n: "Шалгах хэсэг", opts: [["play", "Тоглоомын талбай"], ["fac", "Хойд эгнээний урд фасад"]], v: "play" }, { k: "ch", n: "График", opts: [["shadow", "Сүүдрийн урт – цаг"], ["hours", "Нарны цаг – давхрын тоо"]], v: "shadow" },
    ],
    actions: [{ k: "play", n: "Өдрийг гүйлгэх", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "check" }],
    chart: { x: "Цаг (нарны)", y: "Сүүдрийн урт, м", yr: [0, 400], series: [{ n: "", c: "#f59e0b" }] },
    cols: ["Огноо", "φ, °", "Давхар", "Зай, м", "Үдийн α, °", "Үдийн сүүдэр, м", "Нарны цаг", "Норм", "FAR", "Ногоон, %"],
    // ~55° дээрээс: урд эгнээний (27 м) ард орших хашаа, тоглоомын талбай ба сүүдэр харагдана; дэлгэц багтана
    view: { pos: [0.6, 14.4, 9.8], target: [0.8, 0.2, -0.6] },
    reset() { sunM.castShadow = false; sunM.receiveShadow = false; playing = false; tm = X.p.time; Sn.decl = declOf(); layout(); study(); sunUpd(); X.result(null); },
    onParam(k, v) {
      if (k === "time") { tm = v; sunUpd(); if (X.p.ch === "shadow") plot(); X.step(1); D.dirty(); return; }
      if (k === "fl" || k === "pre") X.step(2); if (k === "gap") X.step(3); if (k === "lat" || k === "date" || k === "tgt") { if (k !== "date" || v !== "win") X.step(4); }
      Sn.decl = declOf(); layout(); study(); sunUpd();
    },
    onAction(k) {
      if (k === "play") { playing = !playing; if (playing && (tm >= R.set || tm < R.rise - 0.5)) tm = Math.max(4, R.rise - 0.3); X.act("play", { n: playing ? "Зогсоох" : "Өдрийг гүйлгэх", icon: playing ? "stop" : "play", on: playing }); X.step(0); }
      if (k === "rec") { const ok = R.hours >= RULE; X.row([DATES[X.p.date][1].split(" ·")[0], X.p.lat, heights(X.p.fl).join("/"), X.p.gap, +R.noonAlt.toFixed(1), isFinite(R.noonSh) ? Math.round(R.noonSh) : "∞", +R.hours.toFixed(1), ok ? "✓" : "✗", +R.far.toFixed(2), +R.green.toFixed(1)]); X.step(5);
        X.result(`${DATES[X.p.date][1]}, φ = ${X.p.lat}°: үд дундын нарны өндөр <b>${nf(R.noonAlt, 1)}°</b>, ${R.hmax} м өндөр барилгын сүүдэр <b>${isFinite(R.noonSh) ? Math.round(R.noonSh) + " м" : "∞"}</b> (зай ${X.p.gap} м). ${X.p.tgt === "fac" ? "Фасад" : "Тоглоомын талбай"}д өдөрт <b>${nf(R.hours, 1)} цаг</b> нар тусна — норм (≥ ${RULE} ц) ${ok ? "хангана" : "хангахгүй; давхрыг бууруулах эсвэл зайг ихэсгэ"}. FAR ${nf(R.far, 2)}, барилгажилт ${nf(R.bcr, 1)}%, ногоон байгууламж ${nf(R.green, 1)}%.`); }
    },
    tick(dt) {
      if (playing) { tm += dt * 1.5; if (tm > Math.min(21, R.set + 0.4)) tm = Math.max(4, R.rise - 0.3); sunUpd(); const q = Math.round(tm * 4); if (q !== lastQ) { lastQ = q; X.setParam("time", clamp(q / 4, 4, 21)); if (X.p.ch === "shadow") X.chartCfg({ lines: [{ x: tm, n: hm(tm), c: "#7c3aed" }, { y: X.p.gap, n: "зай " + X.p.gap + " м", c: "#16a34a" }] }); D.dirty(); } }
      D.tick(dt);
    },
    read: () => [["Нарны өндөр", Sn.alt > 0 ? nf(Sn.alt / RAD, 1) : "—", "°"], ["Азимут", Sn.alt > 0 ? nf(Sn.az / RAD, 0) : "—", "°"], ["Сүүдэр", isFinite(lenNow()) ? nf(Math.min(9999, lenNow()), 0) : "∞", "м"], ["Нарны цаг", nf(R.hours, 1), "ц"], ["FAR", nf(R.far, 2)], ["Ногоон", nf(R.green, 0), "%"]],
    busy: () => playing,
    snap: () => ({ t: +tm.toFixed(2), pl: playing }),
    load(s) { if (!s) return; tm = s.t ?? tm; playing = !!s.pl; X.act("play", { n: playing ? "Зогсоох" : "Өдрийг гүйлгэх", icon: playing ? "stop" : "play", on: playing }); Sn.decl = declOf(); layout(); study(); sunUpd(); },
    dispose() { GL.restore(); },
  };
};

L.sim("media", (X, mode) => (M[mode] || M.color)(X));
})();
