/* surgalt.mn — лабораторийн хөдөлгүүр (сургуулийн хими, 6–12-р анги): schem
   Горимууд: glass (шил сав таних, хэмжээст цилиндрийн заалт, спиртэн дэн), mixsep (холимог ялгах),
   salt (саармагжуулж давс гарган авах, талсжуулах), gas (O₂, H₂, CO₂ хий гарган авах, цуглуулах, таних, урвалын хурд).
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = Math.min(1, Math.max(0, t)); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const c01 = (v) => Math.max(0, Math.min(1, v));
const ease = (k) => k * k * (3 - 2 * k);
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const nf = (v, d = 1) => fin(v).toFixed(d);
const tabL = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return t[t.length - 1][1]; };
const tabC = (t, p) => { if (p <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (p <= t[i][0]) return mix(t[i - 1][1], t[i][1], (p - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[t.length - 1][1]; };
// универсал индикаторын өнгө (pH 0…14)
const UNI = ["#c8102e", "#d7191c", "#e8431f", "#f26a21", "#f7941d", "#f9c623", "#d9d928", "#4caf50", "#2a9d7a", "#1f8aa5", "#2563c9", "#3949ab", "#4b3aa8", "#5e2aa0", "#5b1a8b"].map((c, i) => [i, c]);
const uniName = (p) => p < 2.5 ? "улаан" : p < 4.5 ? "улбар шар" : p < 6.5 ? "шар" : p < 7.5 ? "ногоон" : p < 9.5 ? "хөх ногоон" : p < 11.5 ? "хөх" : "нил ягаан";
// давтагдах санамсаргүй тоо (snap-д seed хадгална)
const rng = (seed) => { let a = seed >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const WATER = "#dcebfa";
const MODES = {};

/* ======================= дундын туслахууд ======================= */
function kit(X) {
  const T = X.T, q = [];
  const K = {
    // дараалсан хөдөлгөөн: seq(хугацаа, fn(зөөлрүүлсэн k, шугаман k), дуусахад)
    seq(d, fn, done) { q.push({ d, fn, done, t: 0 }); return K; },
    wait(d, done) { return K.seq(d, null, done); },
    hop(o, to, top, d, done) {
      let f = null;
      return K.seq(d, (e, k) => { if (!f) f = [o.position.x, o.position.y, o.position.z];
        const up = Math.max(0, top - Math.max(f[1], to[1]));
        o.position.set(f[0] + (to[0] - f[0]) * e, f[1] + (to[1] - f[1]) * e + up * Math.sin(Math.PI * k), f[2] + (to[2] - f[2]) * e); }, done);
    },
    // эргүүлэх (rotation.x/y/z → утга)
    turn(o, ax, to, d, done) { let f = null; return K.seq(d, (e) => { if (f == null) f = o.rotation[ax]; o.rotation[ax] = f + (to - f) * e; }, done); },
    run(dt) { let left = dt, n = 0; while (q.length && left > 0 && n++ < 24) { const a = q[0]; a.t += left; const k = a.d > 0 ? Math.min(1, a.t / a.d) : 1; if (a.fn) a.fn(ease(k), k); if (k >= 1) { left = Math.max(0, a.t - a.d); q.shift(); if (a.done) a.done(); } else left = 0; } },
    busy: () => q.length > 0,
    clear() { q.length = 0; K.pend.length = 0; },
    pend: [], // завгүй үед дарсан товч — өмнөх үйлдэл дуусмагц гүйцэтгэнэ
    defer(k) { if (q.length) { if (K.pend.length < 4 && K.pend[K.pend.length - 1] !== k) K.pend.push(k); return true; } return false; },
    next(fn) { if (!q.length && K.pend.length) fn(K.pend.shift()); },
    // өөрийн (хуваалцдаггүй) материал — өнгийг нь өөрчилж болно; X.g дотор байгаа тул core чөлөөлнө
    own(hex, o = {}) { const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 }); if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 0; } if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; } if (o.side) m.side = T.DoubleSide; return m; },
    glow(hex, op) { return new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide }); },
    paint(m, hex) { m.color.set(hex).convertSRGBToLinear(); },
    // бүлгийг нуух / харуулах. lab.js-ийн дарж сонгох (raycast) нь зөвхөн mesh-ийн өөрийн visible-ийг шалгадаг тул нуусан бүлгийн
    // эд ангийг 0-р давхаргаас гаргана — эс бөгөөс үл үзэгдэх багажийн нэр гарч, дарагдана. Эцэг бүлгээ эхэлж, дотоод бүлгээ дараа нь дуудна.
    vis(o, on) { on = !!on; o.visible = on; o.traverse((c) => { if (on) c.layers.enable(0); else c.layers.disable(0); }); },
    // шошгын текстийг зөвхөн өөрчлөгдөхөд шинэчилнэ (кадр бүр DOM-д бичихгүй)
    lab(l, t) { if (l._t !== t) { l._t = t; l.set(t); } },
    // хажуугийн самбар: тухайн хэсэгт хамаарах параметр, товчийг л харуулна (самбар бэлэн бол)
    uiHtml: "",
    ui(html) { K.uiHtml = html; X.ui(html); },
    show(ps, acts) {
      const box = X.ui(K.uiHtml), sb = box && box.parentElement; if (!sb) return;
      sb.querySelectorAll("[data-p]").forEach((el) => { const w = el.closest(".lab-pr"); if (w) w.hidden = !ps.includes(el.dataset.p); });
      sb.querySelectorAll(".lab-acts [data-act]").forEach((b) => { b.hidden = !acts.includes(b.dataset.act); });
    },
    // шилэн савхны тунгалаг дарагдах орон (нимгэн зүйлийг дарахад хялбар)
    proxy(w, h, d) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); m.geometry.translate(0, h / 2, 0); return m; },
    // дөлийн дусал хэлбэр (lathe): r — өргөн, h — өндөр
    flameGeo(r, h) { return new T.LatheGeometry([[0, 0], [r * 0.55, h * 0.04], [r * 0.95, h * 0.2], [r, h * 0.36], [r * 0.78, h * 0.62], [r * 0.36, h * 0.86], [0, h]].map(([x, y]) => new T.Vector2(Math.max(x, 0.0005), y)), 18); },
    // спиртэн дэн → {g, cap (тусдаа бүлэг), wickY, flameH, set(0..1)} — дөл: гадна (хөхөвтөр), дунд (гэрэлтэх шар), дотоод (харанхуй)
    lamp(o = {}) {
      const g = new T.Group(), s = o.s || 1;
      const body = X.lathe([[0, 0], [0.4 * s, 0], [0.445 * s, 0.05 * s], [0.45 * s, 0.3 * s], [0.4 * s, 0.45 * s], [0.2 * s, 0.55 * s], [0.17 * s, 0.58 * s]], X.glass(), { seg: 36 }); body.renderOrder = 2; g.add(body);
      const alc = X.lathe([[0, 0.02 * s], [0.4 * s, 0.02 * s], [0.425 * s, 0.06 * s], [0.425 * s, 0.27 * s], [0, 0.27 * s]], K.own("#c7ddf7", { op: 0.45, r: 0.1 }), { seg: 30 }); g.add(alc);
      const wk = X.cyl(0.03 * s, 0.03 * s, 0.5 * s, "#f5f5f4", { r: 0.95, seg: 10 }); wk.position.y = 0.06 * s; g.add(wk);
      const col = X.cyl(0.17 * s, 0.17 * s, 0.1 * s, "#a3a9b3", { m: 0.8, r: 0.3 }); col.position.y = 0.55 * s; g.add(col);
      const tube = X.cyl(0.06 * s, 0.06 * s, 0.1 * s, "#a3a9b3", { m: 0.8, r: 0.3, seg: 14 }); tube.position.y = 0.65 * s; g.add(tube);
      const wick = X.cyl(0.042 * s, 0.045 * s, 0.07 * s, "#f5f5f4", { r: 0.95, seg: 12 }); wick.position.y = 0.73 * s; g.add(wick);
      const char = X.cyl(0.036 * s, 0.042 * s, 0.02 * s, "#3f3a36", { seg: 12 }); char.position.y = 0.79 * s; g.add(char);
      const wickY = 0.81 * s, flameH = 0.56 * s;
      const cap = new T.Group(); const cm = X.lathe([[0.2 * s, 0], [0.2 * s, 0.2 * s], [0.16 * s, 0.32 * s], [0.07 * s, 0.38 * s], [0, 0.39 * s]], X.glass(), { seg: 28 }); cm.renderOrder = 2; cap.add(cm);
      const rim = new T.Mesh(new T.TorusGeometry(0.2 * s, 0.012 * s, 6, 28), X.mat("#cbd5e1", { r: 0.2 })); rim.rotation.x = Math.PI / 2; cap.add(rim);
      cap.position.y = 0.52 * s; g.add(cap);
      const fl = new T.Group(); fl.position.y = wickY; g.add(fl);
      const fo = new T.Mesh(K.flameGeo(0.13 * s, flameH), K.glow("#7aa2ff", 0.34)); fl.add(fo);
      const fm = new T.Mesh(K.flameGeo(0.085 * s, flameH * 0.55), K.glow("#ffb347", 0.62)); fm.position.y = 0.02 * s; fl.add(fm);
      const fi = new T.Mesh(K.flameGeo(0.05 * s, flameH * 0.24), K.glow("#2c3e9e", 0.55)); fl.add(fi);
      let lv = 0, flick = 1;
      X.anim((dt, t) => { const f = lv * flick * (0.93 + 0.06 * Math.sin(t * 21) + 0.04 * Math.sin(t * 37 + 1)); fl.visible = lv > 0.01; if (fl.visible) fl.scale.set(Math.max(0.001, lv * (0.97 + 0.03 * Math.sin(t * 17))), Math.max(0.001, f), Math.max(0.001, lv)); });
      const flOn = (on) => fl.traverse((c) => { if (on) c.layers.enable(0); else c.layers.disable(0); }); flOn(false);
      return { g, cap, fl, wickY, flameH, alc, set(v) { const was = lv > 0.01; lv = c01(v); if (was !== lv > 0.01) flOn(lv > 0.01); }, flick(v) { flick = v; }, get on() { return lv > 0.01; } };
    },
    // гурван хөлт тулгуур + төмөр тор → {g, topY}
    tripod(h = 0.95, r = 0.42, gauze = true) {
      const g = new T.Group();
      const ring = new T.Mesh(new T.TorusGeometry(r, 0.025, 6, 32), X.mat("#3f4651", { m: 0.6, r: 0.4 })); ring.rotation.x = Math.PI / 2; ring.position.y = h; g.add(ring);
      for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, leg = X.cyl(0.022, 0.022, h + 0.02, "#3f4651", { m: 0.6, r: 0.4, seg: 8 }); leg.position.set(Math.cos(a) * r * 1.08, 0, Math.sin(a) * r * 1.08); leg.rotation.set(Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08); g.add(leg); }
      let gz = null;
      if (gauze) { gz = new T.Group(); const cv = document.createElement("canvas"); cv.width = cv.height = 128; const c = cv.getContext("2d");
        c.fillStyle = "#6b7280"; c.fillRect(0, 0, 128, 128); c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; for (let i = 0; i < 128; i += 6) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); }
        c.fillStyle = "#e7e2d9"; c.beginPath(); c.arc(64, 64, 34, 0, 7); c.fill();
        const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
        const sq = new T.Mesh(new T.BoxGeometry(r * 2.3, 0.012, r * 2.3), new T.MeshStandardMaterial({ map: tex, roughness: 0.8, metalness: 0.3 })); sq.position.y = 0.006; gz.add(sq);
        gz.position.y = h + 0.026; g.add(gz); }
      return { g, gauze: gz, topY: h + (gauze ? 0.04 : 0.03) };
    },
    // шаазан аяга (ууршуулах) → {g, liq (шингэний гадаргуу), setLiq(0..1, hex), topY, r}
    dish(r = 0.42) {
      const g = new T.Group(), d = r * 0.42;
      const shell = X.lathe([[0, 0], [r * 0.4, 0.004], [r * 0.82, d * 0.42], [r, d], [r * 1.04, d * 1.04], [r * 0.95, d * 0.98], [r * 0.78, d * 0.42], [r * 0.38, 0.03], [0, 0.026]], "#f8f6f1", { r: 0.35, seg: 36 }); g.add(shell);
      const lm = K.own("#dbeafe", { op: 0.75, r: 0.1 }), liq = new T.Mesh(new T.CircleGeometry(1, 30), lm); liq.rotation.x = -Math.PI / 2; liq.renderOrder = 2; liq.visible = false; g.add(liq);
      const D = { g, liq, lm, topY: d, r, set(f, hex, op) { f = c01(f); liq.visible = f > 0.004; if (!liq.visible) return; const y = 0.03 + (d * 0.9 - 0.03) * Math.sqrt(f), rr = Math.max(0.05, r * 0.38 + (r * 0.92 - r * 0.38) * (y / d)); liq.position.y = y; liq.scale.set(rr, rr, 1); if (hex) K.paint(lm, hex); if (op != null) lm.opacity = op; } };
      return D;
    },
    // юүлүүр (шүүлтүүрийн цаастай) → {g, paper, res (тунадас), liq (шингэн), stemY (иш доод үзүүр, сөрөг)}
    funnel(r = 0.36, paper = true) {
      const g = new T.Group(), h = r * 1.05;
      const gl = X.lathe([[0.03, -0.62], [0.034, -0.62], [0.034, 0], [r * 1.0, h], [r * 1.06, h + 0.02]], X.glass(), { seg: 30 }); gl.renderOrder = 2; g.add(gl);
      const lm = K.own("#dbeafe", { op: 0.6, r: 0.1 }), liq = new T.Mesh(new T.ConeGeometry(r * 0.86, h * 0.86, 24, 1, true), lm); liq.rotation.x = Math.PI; liq.position.y = h * 0.43 + 0.03; liq.renderOrder = 1; liq.visible = false; g.add(liq);
      let pp = null; if (paper) { pp = X.lathe([[0.01, 0.05], [r * 0.9, h * 0.88], [r * 0.93, h * 1.06]], K.own("#fbfaf5", { op: 0.92, r: 0.9, side: 1 }), { seg: 24 }); pp.renderOrder = 3; g.add(pp); }
      const rm = K.own("#c9a66b", { r: 0.95 }), res = new T.Mesh(new T.ConeGeometry(r * 0.5, h * 0.48, 18), rm); res.rotation.x = Math.PI; res.position.y = h * 0.29; res.visible = false; g.add(res);
      return { g, paper: pp, liq, lm, res, rm, h, stemY: -0.62, setLiq(f) { liq.visible = f > 0.01; liq.scale.set(c01(f) ** 0.5, c01(f) ** 0.5, c01(f) ** 0.5); liq.position.y = 0.06 + h * 0.43 * c01(f) ** 0.5; } };
    },
    // хуруу шилний модон хавчаар (эх нь хавчих хэсэг, бариул +x тийш)
    holder() {
      const g = new T.Group(), wd = X.mat("#c08a4e", { r: 0.8 });
      const a = X.box(1.25, 0.05, 0.12, wd); a.position.set(0.55, 0.03, 0); g.add(a);
      const b = X.box(1.0, 0.05, 0.12, wd); b.position.set(0.5, -0.06, 0); g.add(b);
      const sp = X.cyl(0.04, 0.04, 0.12, "#9ca3af", { m: 0.8, seg: 10 }); sp.rotation.x = Math.PI / 2; sp.position.set(0.95, -0.01, -0.06); g.add(sp);
      const ring = new T.Mesh(new T.TorusGeometry(0.11, 0.02, 6, 18), X.mat("#9ca3af", { m: 0.8, r: 0.3 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.0; g.add(ring);
      return g;
    },
    // электрон жин → {g, panY, show("12.34 г")}
    balance() {
      const g = new T.Group(); let last = null;
      g.add(X.rbox(2.2, 0.36, 2.0, 0.1, "#eef2f7", { r: 0.5 }));
      const con = X.rbox(2.2, 0.56, 0.7, 0.1, "#e2e8f0", { r: 0.5 }); con.position.z = 1.3; g.add(con);
      const stem = X.cyl(0.12, 0.12, 0.12, "#64748b", { m: 0.6 }); stem.position.y = 0.36; g.add(stem);
      const pan = X.cyl(0.85, 0.85, 0.05, "#d7dce3", { m: 0.85, r: 0.22, seg: 40 }); pan.position.y = 0.48; g.add(pan);
      const bez = X.rbox(1.5, 0.42, 0.04, 0.03, "#111827"); bez.position.set(0, 0.08, 1.66); g.add(bez);
      const scr = X.screen(1.38, 0.32, { px: 360 }); scr.mesh.position.set(0, 0.29, 1.685); g.add(scr.mesh);
      return { g, panY: 0.53, show(s) { if (s !== last) { last = s; scr.set(s); } } };
    },
    // спиртэн термометр (0 … max °C) → {g, set(°C)}; эх нь бөмбөлөг. Шкал канвас дээр нэг удаа зурагдана
    thermo(h = 2.6, max = 110) {
      const g = new T.Group(); const gl = X.cyl(0.045, 0.045, h, X.glass(), { seg: 12 }); gl.renderOrder = 2; g.add(gl);
      g.add(X.sphere(0.075, "#dc2626", { seg: 12 }));
      const back = X.box(0.18, h * 0.86, 0.012, "#f8fafc", { r: 0.6 }); back.position.set(0.05, h * 0.13, -0.05); g.add(back);
      const c = X.cyl(0.018, 0.018, 1, "#dc2626", { seg: 8, e: "#7f1d1d", ei: 0.4 }); g.add(c);
      const yt = (t) => h * (0.14 + 0.72 * c01(t / max)), y0 = h * 0.13, y1 = h * 0.99, pw = 0.11, ph = y1 - y0, W = 64, H = Math.round(W * ph / pw);
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const cx = cv.getContext("2d"), py = (t) => (y1 - yt(t)) / ph * H;
      cx.strokeStyle = cx.fillStyle = "#334155"; cx.textBaseline = "middle"; cx.textAlign = "left"; cx.font = "800 20px Manrope, system-ui, sans-serif";
      for (let t = 0; t <= max; t += 2) { const y = py(t), big = t % 10 === 0; cx.lineWidth = big ? 3 : 1.6; cx.beginPath(); cx.moveTo(0, y); cx.lineTo(W * (big ? 0.34 : 0.16), y); cx.stroke(); if (t % 20 === 0) cx.fillText(String(t), W * 0.38, y); }
      const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
      const sc = new T.Mesh(new T.PlaneGeometry(pw, ph), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
      sc.position.set(0.03 + pw / 2, (y0 + y1) / 2, -0.042); sc.renderOrder = 3; g.add(sc);
      return { g, set(t) { c.scale.y = yt(fin(t, 20)); } };
    },
    // нунтгийн овоолго (хагас бөмбөлөг, суурь y=0)
    pile(hex, r = 0.3, k = 0.5, m) { const p = new T.Mesh(new T.SphereGeometry(1, 18, 8, 0, 6.2832, 0, 1.5708), m || X.mat(hex, { r: 0.95 })); p.scale.set(r, r * k, r); return p; },
    // цагны шил
    watch(r = 0.45) { const m = X.lathe([[0, 0], [r * 0.6, 0.015], [r, 0.11], [r * 0.97, 0.13], [r * 0.58, 0.04], [0, 0.025]], X.glass()); m.renderOrder = 2; return m; },
    // бодисын шилэн сав (шошготой)
    jar(hex, label, o = {}) {
      const g = new T.Group(), r = o.r || 0.32, h = o.h || 0.75;
      const body = X.cyl(r, r, h, X.glass(), { seg: 26 }); body.renderOrder = 2; g.add(body);
      const fill = X.cyl(r * 0.9, r * 0.9, h * (o.fill ?? 0.55), hex, { r: 0.9 }); fill.position.y = 0.03; g.add(fill);
      const lid = X.cyl(r * 1.06, r * 1.06, 0.12, o.lid || "#1f2937", { r: 0.5 }); lid.position.y = h; g.add(lid);
      if (label) { const t = X.text(label, { w: Math.min(r * 1.7, 0.12 * (label.length + 1.2)), size: 54, bg: "#fffbeb" }); t.position.set(0, h * 0.45, r + 0.02); g.add(t); }
      return g;
    },
    // халбага-шпатель (эх нь халбаганы толгой)
    spoon(hex = "#111827") {
      const g = new T.Group(); const h = X.cyl(0.022, 0.022, 1.1, "#c7ccd4", { m: 0.85, r: 0.25, seg: 10 }); h.rotation.z = -Math.PI / 2 + 0.35; g.add(h);
      const b = X.sphere(1, "#c7ccd4", { m: 0.85, r: 0.25, seg: 14 }); b.scale.set(0.12, 0.03, 0.09); g.add(b);
      const lm = K.own(hex, { r: 0.95 }), load = K.pile(hex, 0.09, 0.6, lm); load.position.y = 0.02; load.visible = false; g.add(load);
      return { g, load, fill(c) { K.paint(lm, c); load.visible = true; }, empty() { load.visible = false; } };
    },
    // талст (InstancedMesh): kind — cube (NaCl), tri (CuSO₄·5H₂O), hex (CaCl₂·6H₂O); place(list [[x,y,z,s,ry],…])
    crystals(n, kind, hex) {
      let geo;
      if (kind === "hex") { geo = new T.CylinderGeometry(0.5, 0.5, 1, 6); geo.scale(0.55, 1.9, 0.55); geo.rotateZ(Math.PI / 2 - 0.15); }
      else if (kind === "tri") { geo = new T.BoxGeometry(1.2, 0.55, 0.8); geo.applyMatrix4(new T.Matrix4().set(1, 0.4, 0.15, 0, 0, 1, 0, 0, 0.25, 0, 1, 0, 0, 0, 0, 1)); }
      else geo = new T.BoxGeometry(1, 1, 1);
      const mt = new T.MeshPhysicalMaterial({ color: X.col(hex), roughness: 0.15, metalness: 0, transparent: true, opacity: kind === "tri" ? 0.88 : 0.82, clearcoat: 0.6 });
      const im = new T.InstancedMesh(geo, mt, n); im.count = 0; im.renderOrder = 3; const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3();
      return { mesh: im, mt, place(list) { const k = Math.min(n, list.length); for (let i = 0; i < k; i++) { const [x, y, z, s, ry] = list[i]; e3.set(0.12 * Math.sin(i), ry, 0.1 * Math.cos(i * 1.7)); q4.setFromEuler(e3); m4.compose(v3.set(x, y, z), q4, s3.set(s, s, s)); im.setMatrixAt(i, m4); } im.count = k; im.instanceMatrix.needsUpdate = true; } };
    },
  };
  return K;
}

/* ======================= glass — шил сав, хэмжээст цилиндр, спиртэн дэн ======================= */
MODES.glass = (X, K) => {
  const T = X.T, BZ = -1.95;
  const ITEMS = [
    { k: "flask", n: "Конус колбо", d: "уусмал холих, титрлэх; нарийн хүзүү нь цацагдахаас хамгаална", u: "Аль сав нь хүзүү нарийн, ёроол өргөн — уусмал холих, титрлэхэд хэрэглэдэг вэ?" },
    { k: "beaker", n: "Химийн аяга", d: "бодис уусгах, уусмал бэлтгэх, тор дээр халаах (хуваарь нь ойролцоо)", u: "Бодис уусгах, уусмал бэлтгэх, халаахад хэрэглэдэг, хошуутай өргөн амсартай аяга аль нь вэ?" },
    { k: "tube", n: "Сорьцны хуруу шил", d: "бага хэмжээний бодисоор урвал явуулах, халаах", u: "Бага хэмжээний бодисоор урвал явуулдаг нарийн шил аль нь вэ?" },
    { k: "cyl", n: "Хэмжээст цилиндр", d: "шингэний эзлэхүүнийг хэмжих (±0.5 мл); халааж болохгүй", u: "Шингэний эзлэхүүнийг хуваариар нь хэмждэг өндөр сав аль нь вэ?" },
    { k: "pip", n: "Пипетка", d: "тодорхой эзлэхүүнтэй шингэнийг соруулж авч шилжүүлэх (резинэн шахуургаар)", u: "Тодорхой эзлэхүүнтэй шингэнийг соруулж авч шилжүүлдэг багаж аль нь вэ?" },
    { k: "bur", n: "Бюретка", d: "шингэнийг дуслаар нэмж, зарцуулсныг 0.1 мл нарийвчлалтай хэмжих (титрлэлт)", u: "Шингэнийг дуслаар нэмж, зарцуулсныг 0.1 мл нарийвчлалтай хэмждэг цоргот хоолой аль нь вэ?" },
    { k: "fun", n: "Юүлүүр", d: "шингэн юүлэх; шүүлтүүрийн цаас тавьж шүүх", u: "Шингэн юүлэх, шүүлтүүрийн цаас тавьж шүүхэд хэрэглэдэг нь аль вэ?" },
    { k: "dish", n: "Шаазан аяга", d: "уусмалыг ууршуулж хатуу бодис, талст гарган авах", u: "Уусмалыг ууршуулж талст гарган авдаг халуунд тэсвэртэй аяга аль нь вэ?" },
    { k: "stand", n: "Штатив", d: "бюретка, юүлүүр, колбыг хавчаараар бэхэлж барих", u: "Бюретка, юүлүүр, колбыг хавчаараар бэхэлж барьдаг тулгуур аль нь вэ?" },
    { k: "hold", n: "Хуруу шилний хавчаар", d: "хуруу шилийг халаахдаа амсрын ойролцоо хавчиж барих", u: "Хуруу шилийг халаахдаа барьдаг модон багаж аль нь вэ?" },
    { k: "gauze", n: "Төмөр тор", d: "шилэн савыг халаахдаа доор нь тавьж дулааныг жигд тараах", u: "Шилэн савыг халаахдаа доор нь тавьж дулааныг жигд тараадаг нь аль вэ?" },
    { k: "lamp", n: "Спиртэн дэн", d: "бодис халаах; таг нь унтраагуур болно", u: "Бодис халаах, таг нь унтраагуур болдог халаагуур аль нь вэ?" },
  ];
  const IK = ITEMS.map((i) => i.k), byK = (k) => ITEMS[IK.indexOf(k)];

  /* ---- 3D: арын эгнээ (таних шил сав) ---- */
  const obj = {};
  const sd = X.stand(5.0); X.add(sd.g, -6.0, 0, BZ + 0.35); obj.stand = sd.g;
  const bur = X.vessel("burette", { r: 0.075, h: 3.4, color: "#e0f2fe", op: 0.4, level: 0.82, marks: 50, every: 10, markLabels: (i) => 50 - i });
  sd.clamp(4.55, 1.1).add(bur.g); bur.g.position.y = -3.35; obj.bur = bur.g;
  const BX = -6.0 - 1.05 + 1.1, BZr = BZ + 0.35 - 0.55;
  const flask = X.vessel("flask", { r: 0.5, h: 1.05, color: "#fde2e4", op: 0.5, level: 0.3 }); X.add(flask.g, BX, 0.22, BZr); obj.flask = flask.g;
  const bk = X.vessel("beaker", { r: 0.42, h: 0.95, color: WATER, op: 0.3, level: 0.5, marks: 10, every: 5 }); X.add(bk.g, -3.65, 0, BZ); obj.beaker = bk.g;
  const rk = X.rack(3, { gap: 0.42 }); X.add(rk.g, -2.25, 0, BZ);
  const tg = new T.Group(); X.add(tg, 0, 0, 0); obj.tube = tg;
  ["#fde68a", WATER, "#bbf7d0"].forEach((c, i) => { const v = X.vessel("tube", { r: 0.085, h: 1.25, color: c, op: 0.55, level: 0.35 }); v.g.position.set(-2.25 + rk.slots[i][0], 0.08, BZ); tg.add(v.g); });
  // пипетка — тавиурт босоо
  const pg = new T.Group(); X.add(pg, -0.95, 0, BZ);
  pg.add(X.cyl(0.26, 0.28, 0.08, "#475569", { r: 0.5 })); const pp = X.cyl(0.03, 0.03, 1.5, "#94a3b8", { m: 0.7 }); pp.position.set(-0.2, 0.08, 0); pg.add(pp);
  const parm = X.box(0.3, 0.05, 0.08, "#475569"); parm.position.set(-0.08, 1.35, 0); pg.add(parm);
  const pip = X.lathe([[0.008, 0], [0.022, 0.1], [0.022, 0.55], [0.075, 0.68], [0.08, 0.82], [0.075, 0.96], [0.022, 1.08], [0.022, 1.75], [0.026, 1.76]], X.glass(), { seg: 16 }); pip.renderOrder = 2; pip.position.set(0.04, 0.1, 0); pg.add(pip);
  const pmark = X.cyl(0.024, 0.024, 0.012, "#1f2937", { seg: 10 }); pmark.position.set(0.04, 1.6, 0); pg.add(pmark);
  const ppx = K.proxy(0.34, 1.9, 0.3); ppx.position.set(0.04, 0, 0); pg.add(ppx); obj.pip = pg;
  // юүлүүр — жижиг модон тавиурт
  const fs = new T.Group(); X.add(fs, 0.55, 0, BZ); fs.add(X.box(0.9, 0.06, 0.75, "#c08a4e")); const fpost = X.box(0.08, 1.15, 0.08, "#a16207"); fpost.position.set(0, 0.06, -0.3); fs.add(fpost);
  const fpl = X.box(0.08, 0.05, 0.3, "#a16207"); fpl.position.set(0, 1.12, -0.27); fs.add(fpl); const fring = new T.Mesh(new T.TorusGeometry(0.16, 0.025, 6, 24), X.mat("#a16207", { r: 0.7 })); fring.rotation.x = Math.PI / 2; fring.position.set(0, 1.16, 0); fs.add(fring);
  const fun = K.funnel(0.3, false); X.add(fun.g, 0.55, 1.0, BZ); obj.fun = fun.g;
  const dish = K.dish(0.4); X.add(dish.g, 1.95, 0, BZ); obj.dish = dish.g;
  const tp = K.tripod(0.9, 0.4); X.add(tp.g, 3.45, 0, BZ); obj.gauze = tp.gauze;

  /* ---- 3D: цилиндрийн хэсэг (зүүн урд) ---- */
  const CX = -3.6, CZ = 1.2, RIN = 13.5, DEYE = 300, MMML = 1.75; // 100 мл цилиндр: дотоод радиус 13.5 мм, 1 мл = 1.75 мм
  const cyl = X.vessel("cyl", { r: 0.24, h: 3.1, color: "#93c5fd", op: 0.55, level: 0.5, marks: 100, every: 10, markLabels: (i) => i });
  X.add(cyl.g, CX, 0, CZ); obj.cyl = cyl.g;
  const wb = X.lathe([[0, 0], [0.3, 0], [0.32, 0.05], [0.32, 0.7], [0.22, 0.85], [0.08, 0.9], [0.08, 0.98]], K.own("#e2e8f0", { op: 0.8, r: 0.4 }), { seg: 24 }); X.add(wb, CX - 1.35, 0, CZ - 0.2);
  const nz = X.tube([[CX - 1.35, 0.98, CZ - 0.2], [CX - 1.35, 1.1, CZ - 0.2], [CX - 1.05, 1.05, CZ - 0.1]], 0.015, "#e2e8f0"); X.g.add(nz);
  const eye = new T.Group(); const ew = X.sphere(1, "#f8fafc", { seg: 16, r: 0.4 }); ew.scale.set(0.13, 0.09, 0.09); eye.add(ew);
  const iris = new T.Mesh(new T.CircleGeometry(0.05, 18), X.mat("#1e3a8a")); iris.position.z = -0.088; iris.rotation.y = Math.PI; eye.add(iris);
  const pup = new T.Mesh(new T.CircleGeometry(0.024, 14), X.mat("#020617")); pup.position.z = -0.09; pup.rotation.y = Math.PI; eye.add(pup);
  X.add(eye, CX, 1.5, CZ + 2.0); eye.scale.setScalar(1.8); // жижиг нүд алсаас харагдахгүй тул томруулж үзүүлнэ
  const lgeo = new T.BufferGeometry(); lgeo.setAttribute("position", new T.BufferAttribute(new Float32Array(6), 3));
  const sight = new T.Line(lgeo, new T.LineDashedMaterial({ color: X.col("#f59e0b"), dashSize: 0.08, gapSize: 0.06, toneMapped: false })); X.g.add(sight);

  /* ---- 3D: спиртэн дэнгийн хэсэг (баруун урд) ---- */
  const LX = 3.0, LZ = 1.0;
  const lamp = K.lamp(); X.add(lamp.g, LX, 0, LZ); obj.lamp = lamp.g;
  const capRest = [LX + 0.75, 0, LZ + 0.55];
  const mbox = new T.Group(); mbox.add(X.box(0.5, 0.16, 0.34, "#b91c1c", { r: 0.7 })); const strip = X.box(0.5, 0.1, 0.012, "#3f2a1d", { r: 1 }); strip.position.set(0, 0.03, 0.172); mbox.add(strip); X.add(mbox, LX - 1.25, 0, LZ + 1.2);
  const match = new T.Group(); const mst = X.box(0.46, 0.022, 0.022, "#f5deb3"); mst.position.x = -0.23; match.add(mst); const mh = X.sphere(0.024, "#7f1d1d", { seg: 8 }); match.add(mh);
  const mfl = new T.Mesh(K.flameGeo(0.035, 0.13), K.glow("#ffb347", 0.85)); mfl.visible = false; match.add(mfl);
  const MREST = [LX - 1.0, 0.2, LZ + 1.2]; X.add(match, ...MREST);
  const lamp2 = K.lamp(); X.add(lamp2.g, LX + 2.4, 0, LZ - 1.0); lamp2.cap.position.set(0.55, 0, 0.3); lamp2.set(1);
  // хуруу шил + хавчаар (эргэх цэг — ёроол)
  const piv = new T.Group(); X.g.add(piv);
  const tt = X.vessel("tube", { r: 0.09, h: 1.5, color: WATER, op: 0.4, level: 0.3 }); piv.add(tt.g);
  const hold = K.holder(); hold.position.set(0, 1.22, 0); tt.g.add(hold); obj.hold = hold;
  const ttb = X.bubbles({ parent: tt.g, x: 0, z: 0, r: 0.05, y0: 0.06, y1: () => tt.y, size: 0.014, n: 26, speed: 0.9 });
  const steam = new T.Mesh(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: X.col("#ffffff"), transparent: true, opacity: 0, depthWrite: false })); steam.scale.set(0.12, 0.2, 0.12); steam.position.y = 1.6; tt.g.add(steam);
  const trk = new T.Group(); trk.add(X.box(0.5, 0.08, 0.5, "#64748b", { r: 0.6 })); const trp = X.box(0.5, 0.06, 0.5, "#94a3b8"); trp.position.y = 0.55; trk.add(trp);
  [-0.2, 0.2].forEach((x) => { const l = X.box(0.06, 0.6, 0.06, "#64748b"); l.position.set(x, 0, -0.2); trk.add(l); });
  const TREST = [LX - 1.55, 0.09, LZ - 0.35]; X.add(trk, TREST[0], 0, TREST[2]);
  // термопар (дижитал термометр)
  const dev = X.device({ w: 1.2, h: 0.7, d: 0.8, screen: { w: 0.9, h: 0.3, y: 0.45, px: 300 }, label: "°C" }); X.add(dev.g, LX + 3.0, 0, LZ + 1.8, -0.5);
  const probe = new T.Group(); const prod = X.cyl(0.012, 0.012, 0.9, "#d1d5db", { m: 0.85, r: 0.25, seg: 8 }); prod.rotation.z = Math.PI / 2; prod.position.x = 0.9; probe.add(prod); // rotation.z = +90° → −x тийш сунана: үзүүр нь x = 0 (дөлд орох цэг), нөгөө үзүүр бариултай залгана
  const phd = X.box(0.32, 0.07, 0.07, "#1f2937"); phd.position.x = 0.95; probe.add(phd);
  const PREST = [LX + 1.75, 0.06, LZ + 2.2]; X.add(probe, ...PREST);
  const cable = X.tube([[LX + 2.85, 0.08, LZ + 2.2], [LX + 3.15, 0.03, LZ + 2.5], [LX + 3.4, 0.03, LZ + 2.45], [LX + 3.3, 0.15, LZ + 2.15]], 0.015, "#111827"); X.g.add(cable);
  const fire = new T.Mesh(new T.CircleGeometry(0.5, 20), K.glow("#ff7a1a", 0)); fire.rotation.x = -Math.PI / 2; fire.position.set(LX + 1.2, 0.02, LZ - 0.45); fire.visible = false; X.g.add(fire);
  const fire2 = new T.Mesh(K.flameGeo(0.25, 0.5), K.glow("#ffa53a", 0)); fire2.position.set(LX + 1.2, 0.01, LZ - 0.45); fire2.visible = false; X.g.add(fire2);
  const marker = new T.Mesh(new T.ConeGeometry(0.15, 0.32, 4), K.own("#f59e0b", { e: "#f59e0b", ei: 0.6 })); marker.rotation.x = Math.PI; marker.visible = false; X.g.add(marker);
  const qLbl = X.label("", [-0.8, 3.3, BZ], { cls: "big" }); qLbl.show(false);
  Object.assign(qLbl.el.style, { whiteSpace: "normal", width: "max-content", maxWidth: "min(430px, 78%)", textAlign: "center" }); // урт асуулт мөр хугарна
  const eyeLbl = X.label("Нүд", eye); eyeLbl.show(false);
  // дарж хариулах
  ITEMS.forEach((it) => { X.tag(obj[it.k], it.n, () => answer(it.k)); });
  // бусад шошготой зүйлс: [объект, нэр, хариултын түлхүүр]
  const EXTRA = [[rk.g, "Хуруу шилний тавиур", "tube"], [tp.g, "Гурван хөлт тулгуур", "gauze"], [fs, "Юүлүүрийн модон тавиур", "fun"], [lamp.cap, "Дэнгийн таг (унтраагуур)", "lamp"], [lamp2.g, "Асаалттай өөр спиртэн дэн", "lamp"], [trk, "Хуруу шилний тавиур", "tube"], [tt.g, "Сорьцны хуруу шил (устай)", "tube"], [mbox, "Шүдэнз", null], [probe, "Термопарын мэдрэгч", null], [dev.g, "Дижитал термометр (термопар)", null], [wb, "Угаагуур лонх (нэрмэл ус)", null], [eye, "Нүдний байрлал — «Нүдний түвшин» гулсуураар өөрчилнө", null]];
  EXTRA.forEach(([o, n, k]) => X.tag(o, n, () => { if (k && S.qActive) answer(k); else if (k === "lamp" && o === lamp.cap && part() === "lamp") act("cap"); else X.note(n); }));

  /* ---- 2D цонх: цилиндрийн томруулсан харагдац, дөлийн бүс ---- */
  const ovC = X.overlay({ title: "Цилиндрийн хуваарь (томруулсан)", w: 250, h: 240, hidden: true });
  const ovF = X.overlay({ title: "Спиртэн дэнгийн дөлийн бүсүүд", w: 260, h: 245, hidden: true });

  /* ---- загвар ---- */
  // дөлийн тэнхлэгийн температур (h мм — зулын дээрээс): доод харанхуй бүс ~300–500, дунд ~500–750, дээд гадна бүс ~900 °C
  const TFT = [[0, 290], [5, 380], [12, 510], [20, 640], [28, 760], [35, 870], [41, 905], [48, 860], [55, 760], [62, 600], [70, 470], [80, 340]];
  const TF = (h) => tabL(TFT, h);
  const zoneOf = (h) => h < 12 ? "доод харанхуй бүс" : h < 30 ? "дунд гэрэлтэх бүс" : h <= 55 ? "дээд (гадна) бүс" : "дөлөөс дээш";
  const FILL = { third: { n: "⅓ хүртэл", m: 6, lv: 0.3 }, half: { n: "½", m: 9, lv: 0.5 }, full: { n: "бараг дүүрэн", m: 16, lv: 0.9 } };
  const MOUTH = { away: "хүнгүй тал руу", self: "өөр рүүгээ", nb: "хөрш рүү" };
  const CHK = [["cap", "Тагийг авч, хажууд нь тавьсан"], ["match", "Шүдэнзээр асаасан (өөр дэнгээс биш)"], ["fill", "Шингэн ⅓-ээс ихгүй"], ["tilt", "Хуруу шилийг 30–60° налуулж барьсан"], ["mouth", "Амсрыг өөрөөсөө, бусдаас зайлуулсан"], ["shake", "Сэгсэрч, жигд халаасан"], ["zone", "Дөлийн дээд (халуун) хэсэгт халаасан"], ["ext", "Тагаар бүрхэж унтраасан (үлээгээгүй)"]];
  let S = null;
  const fresh = (seed) => ({ seed, qOrder: [], qi: -1, qAns: [], qActive: false, vTrue: 50, cylPts: [], nChk: 0, capOn: true, lit: false, heating: false, Tw: 20, tHeat: 0, bumped: false, spilled: false,
    probeIn: false, probeT: 20, probePts: [], chk: chkOf(null), fireT: 0, hintT: 0 });
  // шалгах хуудас: бүх түлхүүр үргэлж байна (null — хийгээгүй); хамтрагчийн snap-аас зөвхөн true/false авна
  function chkOf(c) { return Object.fromEntries(CHK.map(([k]) => [k, c && (c[k] === true || c[k] === false) ? c[k] : null])); }
  const part = () => X.p.part;
  const parallax = (e) => RIN * e / DEYE / MMML; // мл
  const curUse = () => S.qi >= 0 && S.qi < S.qOrder.length ? S.qOrder[S.qi] : null;

  // шалгалтын үед бүх шошгыг нууна (нэр нь хариултыг илчлэхгүй)
  function setTags() { ITEMS.forEach((it) => { obj[it.k].userData.tag = S.qActive ? "❓ Энэ мөн бол дарна уу" : it.n; }); EXTRA.forEach(([o, n]) => { o.userData.tag = S.qActive ? "❓ Энэ мөн бол дарна уу" : n; }); }
  function qText(q) { if (!q) return ""; const it = byK(q.k); return q.byUse ? it.u : `«${it.n}» аль нь вэ? Олж дарна уу.`; }
  function startQuiz() {
    const r = rng(S.seed + 7 + S.qAns.length); const ord = IK.slice().sort(() => r() - 0.5);
    S.qOrder = ord.map((k, i) => ({ k, byUse: i % 2 === 1 })); S.qi = 0; S.qAns = []; S.qActive = true; setTags(); uiRender();
  }
  function nextQ() { S.qi++; S.qActive = S.qi < S.qOrder.length; setTags(); if (!S.qActive) quizDone(); uiRender(); }
  function quizDone() {
    const ok = S.qAns.filter((a) => a.ok).length; X.step(0); summary();
    X.note(`Шалгалт дууслаа: ${ok} / ${ITEMS.length} зөв`, ok < ITEMS.length * 0.6);
  }
  function showMarker(k, t = 1.6) { const o = obj[k]; o.updateWorldMatrix(true, false); const b = new T.Box3().setFromObject(o); marker.position.set((b.min.x + b.max.x) / 2, b.max.y + 0.3, (b.min.z + b.max.z) / 2); marker.visible = true; S.hintT = t; }
  function answer(k) {
    const q = curUse();
    if (!S.qActive || !q) { const it = byK(k); X.note(`${it.n} — ${it.d}`); return; }
    if (K.busy()) return;
    const ok = k === q.k, it = byK(q.k);
    S.qAns.push({ k: q.k, a: k, ok }); X.row(["Таних", q.byUse ? "хэрэглээ → " + it.n : it.n, byK(k).n, ok ? "✓ зөв" : "✗ буруу"]);
    X.note(ok ? `✓ Зөв! ${it.n}` : `✗ Энэ бол «${byK(k).n}». Зөв хариулт — «${it.n}»`, !ok);
    if (!ok) showMarker(q.k); S.qActive = false; setTags(); bars(); uiRender();
    K.wait(ok ? 0.7 : 1.6, () => { if (S.qi >= 0) nextQ(); });
  }
  function skip() { const q = curUse(); if (K.busy()) return; if (!S.qActive || !q) { X.note("Одоо асуулт алга — «Шалгалт эхлүүлэх» дарна уу"); return; } const it = byK(q.k); S.qAns.push({ k: q.k, a: null, ok: false }); X.row(["Таних", it.n, "— (алгассан)", "зөв хариулт заагдав"]); showMarker(q.k); X.note(`Энэ бол «${it.n}»`); S.qActive = false; setTags(); bars(); K.wait(1.6, () => { if (S.qi >= 0) nextQ(); }); }
  function bars() { if (part() !== "quiz") return; const ok = S.qAns.filter((a) => a.ok).length, bad = S.qAns.length - ok; X.bars([["Зөв", ok, "#16a34a"], ["Буруу", bad, "#dc2626"], ["Үлдсэн", ITEMS.length - S.qAns.length, "#94a3b8"]]); }

  function drawCyl() {
    const c = ovC.ctx, W = ovC.W, H = ovC.H, e = +X.p.eye, span = 22, ppm = H / span, top = S.vTrue + span / 2, Y = (v) => (top - v) * ppm;
    const gx0 = 44, gx1 = W - 44, app = S.vTrue + parallax(e), yb = Y(app), rise = 0.75 * ppm, ry = Math.abs(parallax(e)) * ppm * 1.1;
    c.fillStyle = "#dfe7f1"; c.fillRect(0, 0, W, H); c.fillStyle = "#f8fbff"; c.fillRect(gx0, 0, gx1 - gx0, H);
    c.fillStyle = "rgba(96,165,250,.55)"; c.beginPath(); c.moveTo(gx0, H); c.lineTo(gx0, yb - rise);
    for (let i = 0; i <= 30; i++) { const u = i / 15 - 1; c.lineTo(gx0 + (gx1 - gx0) * i / 30, yb - rise * Math.abs(u) ** 3); } c.lineTo(gx1, H); c.closePath(); c.fill();
    if (ry > 1.5) { c.fillStyle = "rgba(59,130,246,.35)"; c.beginPath(); c.ellipse((gx0 + gx1) / 2, yb - rise * 0.35 - (e > 0 ? 0 : 0), (gx1 - gx0) / 2, ry, 0, 0, 7); c.fill(); }
    c.strokeStyle = "#1d4ed8"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 30; i++) { const u = i / 15 - 1, x = gx0 + (gx1 - gx0) * i / 30, y = yb - rise * Math.abs(u) ** 3; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    c.strokeStyle = "#0f172a"; c.fillStyle = "#0f172a"; c.font = "800 15px Manrope, system-ui, sans-serif"; c.textBaseline = "middle"; c.textAlign = "left";
    for (let v = Math.ceil(top - span); v <= top; v++) { if (v < 0 || v > 100) continue; const y = Y(v), mj = v % 10 === 0, md = v % 5 === 0; c.lineWidth = mj ? 2.4 : 1.3; c.beginPath(); c.moveTo(gx0, y); c.lineTo(gx0 + (mj ? 62 : md ? 44 : 26), y); c.stroke(); if (mj) c.fillText(String(v), gx0 + 68, y); }
    c.strokeStyle = "#94a3b8"; c.lineWidth = 3; c.beginPath(); c.moveTo(gx0, 0); c.lineTo(gx0, H); c.moveTo(gx1, 0); c.lineTo(gx1, H); c.stroke();
    c.fillStyle = "rgba(15,23,42,.75)"; c.fillRect(0, H - 24, W, 24); c.fillStyle = "#fde68a"; c.font = "700 12px Manrope, system-ui, sans-serif"; c.textAlign = "center";
    c.fillText(Math.abs(e) <= 5 ? "Нүд менискийн түвшинд" : `Нүд менискээс ${Math.abs(e)} мм ${e > 0 ? "дээр" : "доор"}`, W / 2, H - 12);
  }
  function drawFlame() {
    const c = ovF.ctx, W = ovF.W, H = ovF.H, h = +X.p.h, base = H - 40, ppm = 3.0, cx = 58, Y = (mm) => base - mm * ppm;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#94a3b8"; c.fillRect(cx - 16, base, 32, 26); c.fillStyle = "#e7e5e4"; c.fillRect(cx - 6, base - 6, 12, 8);
    const drop = (r, hh, col, y0 = 0) => { c.fillStyle = col; c.beginPath(); c.moveTo(cx, Y(y0)); c.bezierCurveTo(cx + r * 1.4, Y(y0 + hh * 0.15), cx + r, Y(y0 + hh * 0.7), cx, Y(y0 + hh)); c.bezierCurveTo(cx - r, Y(y0 + hh * 0.7), cx - r * 1.4, Y(y0 + hh * 0.15), cx, Y(y0)); c.fill(); };
    const on = S.lit;
    drop(26, 56, on ? "rgba(120,150,255,.55)" : "rgba(120,150,255,.12)"); drop(17, 31, on ? "rgba(255,190,80,.85)" : "rgba(255,190,80,.15)"); drop(10, 13, on ? "rgba(40,60,160,.95)" : "rgba(40,60,160,.25)");
    c.font = "700 11px Manrope, system-ui, sans-serif"; c.textAlign = "left"; c.textBaseline = "middle";
    [[45, "Дээд (гадна) бүс", "~900 °C, хамгийн халуун", "#93c5fd"], [22, "Дунд бүс (гэрэлтэх)", "~600–750 °C", "#fcd34d"], [6, "Доод харанхуй бүс", "~300–500 °C, хамгийн сэрүүн", "#a5b4fc"]].forEach(([mm, a, b, col]) => {
      c.strokeStyle = col; c.lineWidth = 1; c.beginPath(); c.moveTo(cx + 4, Y(mm)); c.lineTo(cx + 34, Y(mm)); c.stroke(); c.fillStyle = col; c.fillText(a, cx + 38, Y(mm) - 7); c.fillStyle = "#cbd5e1"; c.fillText(b, cx + 38, Y(mm) + 7); });
    c.strokeStyle = "#f43f5e"; c.lineWidth = 2; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(10, Y(h)); c.lineTo(cx + 30, Y(h)); c.stroke(); c.setLineDash([]);
    c.fillStyle = "#f43f5e"; c.textAlign = "left"; c.fillText(`h = ${h} мм`, 6, Y(h) - 9);
    c.fillStyle = "#e2e8f0"; c.textAlign = "center"; c.fillText(on ? "Дэн асаалттай" : "Дэн унтарсан", W / 2, H - 10);
  }

  function place() {
    // цилиндр: шингэн, нүд, харах шугам
    cyl.setLevel(S.vTrue / 100);
    const P = cyl.prof, ym = P.y0 + (P.y1 - P.y0) * S.vTrue / 100, e = +X.p.eye, ye = ym + e / DEYE * 2.0;
    eye.position.set(CX, ye, CZ + 2.0); eye.lookAt(CX, ym, CZ); eye.rotateY(Math.PI);
    const a = lgeo.attributes.position.array; a[0] = CX; a[1] = ye; a[2] = CZ + 1.9; a[3] = CX; a[4] = ym; a[5] = CZ; lgeo.attributes.position.needsUpdate = true; lgeo.computeBoundingSphere(); sight.computeLineDistances();
    sight.visible = part() === "cyl";
    // хуруу шил
    const f = FILL[X.p.fill] || FILL.third; tt.setLevel(S.spilled ? Math.min(f.lv, 0.12) : f.lv);
    if (S.heating) { const tl = (+X.p.tilt) * Math.PI / 180, m = X.p.mouth; piv.position.set(LX, lamp.wickY + (+X.p.h) / 100, LZ);
      piv.rotation.set(m === "away" ? -tl : m === "self" ? tl : 0, 0, m === "nb" ? -tl : 0); }
    else if (!K.busy()) { piv.position.set(...TREST); piv.rotation.set(0, 0, 0); }
  }
  function uiRender() {
    const p = part();
    if (p === "quiz") { const ok = S.qAns.filter((a) => a.ok).length, q = curUse();
      K.ui(`<p style="margin:0 0 6px"><b>Асуулт ${Math.min(S.qi + 1, ITEMS.length)} / ${ITEMS.length}</b> · зөв: <b>${ok}</b></p>${S.qActive && q ? `<p style="margin:0;padding:8px 10px;border-radius:10px;background:#eef2ff;font-weight:700">❓ ${qText(q)}</p>` : S.qi >= ITEMS.length ? `<p style="margin:0">Шалгалт дууслаа — «Шалгалт эхлүүлэх» дарж дахин оролдож болно. Сав, багаж дээр дарвал нэр, хэрэглээ нь гарна.</p>` : S.qi < 0 ? `<p style="margin:0">Эхлээд 3D талбар дээрх сав, багаж бүрийг дарж <b>нэр, хэрэглээг</b> нь уншаарай. Бэлэн болмогц <b>«Шалгалт эхлүүлэх»</b> дарна — 12 асуултад зөв сав, багажийг дарж хариулна.</p>` : ""}`); }
    else if (p === "lamp") { const nOk = CHK.filter(([k]) => S.chk[k] === true).length;
      K.ui(`<p style="margin:0 0 4px"><b>Аюулгүй ажиллагааны шалгах хуудас — ${nOk} / ${CHK.length}</b></p><ul style="margin:0;padding-left:4px;list-style:none;line-height:1.55">${CHK.map(([k, n]) => `<li>${S.chk[k] === true ? "✅" : S.chk[k] === false ? "❌" : "⬜"} ${n}</li>`).join("")}</ul><p style="margin:6px 0 0;color:#64748b">Хамгийн сүүлийн оролдлогыг харуулна — ❌ гарсан үйлдлээ зөв давтвал ✅ болно. Алдаа бүр хүснэгтэд бүртгэгдэнэ.</p>`); }
    else K.ui(`<p style="margin:0">Нүдээ менискийн <b>доод хэсгийн</b> түвшинд барьж, хамгийн ойрын хуваарийг (1 мл, тал хуваарь 0.5 мл) уншина. Дээрээс харвал заалт ихэсч, доороос харвал багасна.</p>`);
  }
  function chartFor() {
    const p = part(); X.plotClear();
    if (p === "quiz") { X.chartCfg({ x: "Хариулт", y: "Асуултын тоо", type: "line", xr: undefined, yr: [0, 12], series: [{ n: "" }] }); bars(); }
    else if (p === "cyl") { X.chartCfg({ x: "Нүдний байрлал (менискээс), мм", y: "Уншилтын алдаа, мл", type: "both", xr: [-60, 60], yr: [-2.5, 2.5], series: [{ n: "Хэмжсэн", c: "#e11d48" }, { n: "Онол: ΔV = r·e/(D·1.75)", c: "#94a3b8" }] });
      X.plotSet(0, S.cylPts); X.plotSet(1, [[-60, parallax(-60)], [60, parallax(60)]]); }
    else { X.chartCfg({ x: "Дэнгийн голоос дээших өндөр h, мм", y: "Температур, °C", type: "both", xr: [0, 80], yr: [0, 1000], series: [{ n: "Дөлийн температур", c: "#ea580c" }] }); X.plotSet(0, S.probePts.slice().sort((a, b) => a[0] - b[0])); }
  }
  const PS = { quiz: ["part"], cyl: ["part", "eye", "rd"], lamp: ["part", "light", "fill", "tilt", "mouth", "shake", "h", "ext"] };
  const AS = { quiz: ["quiz", "skip"], cyl: ["smp", "chk"], lamp: ["cap", "light", "probe", "heat", "ext"] };
  function setPart(look) {
    const p = part(); ovC.show(p === "cyl"); ovF.show(p === "lamp"); eyeLbl.show(p === "cyl"); K.vis(eye, p === "cyl"); qLbl.show(p === "quiz" && S.qActive);
    K.show(PS[p], AS[p]); uiRender(); chartFor(); place(); if (p === "cyl") drawCyl(); if (p === "lamp") drawFlame();
    if (look) { if (p === "quiz") X.view([0.4, 6.6, 14.2], [0, 1.4, -0.3]); else if (p === "cyl") X.view([CX + 2.6, 2.6, CZ + 6.4], [CX + 0.3, 1.25, CZ + 0.4]); else X.view([LX + 4.9, 4.3, LZ + 6.9], [LX + 0.9, 0.85, LZ + 0.5]); }
  }
  function judge() {
    const tl = +X.p.tilt, h = +X.p.h;
    S.chk.fill = X.p.fill === "third"; S.chk.tilt = tl >= 30 && tl <= 60; S.chk.mouth = X.p.mouth === "away"; S.chk.shake = !!X.p.shake; S.chk.zone = h >= 30 && h <= 55;
  }
  function summary() {
    const ok = S.qAns.filter((a) => a.ok).length, nOk = CHK.filter(([k]) => S.chk[k] === true).length, good = S.cylPts.filter((p) => Math.abs(p[0]) <= 5 && Math.abs(p[1]) <= 0.5).length;
    X.result(`<b>Дүн:</b> шил сав таних ${ok} / ${ITEMS.length}` + (S.cylPts.length ? ` · цилиндрийн зөв уншилт ${good} / ${S.cylPts.length}` : "") + ` · аюулгүй ажиллагаа ${nOk} / ${CHK.length}.` +
      (S.cylPts.length >= 3 ? `<br>Параллакс: нүдээ дээш барихад заалт ихэсч, доош барихад багасна — алдаа нүдний өндөрт шууд пропорциональ (ΔV ≈ ${nf(parallax(30), 2)} мл / 30 мм).` : "") +
      (S.probePts.length >= 3 ? `<br>Дөл: хамгийн өндөр температур (${Math.round(Math.max(...S.probePts.map((p) => p[1])))} °C) — дөлийн дээд гуравны нэг хэсэгт; доод харанхуй бүс хамгийн хүйтэн.` : ""));
  }

  function onParam(k) {
    if (k === "part") return setPart(true);
    if (k === "eye") { place(); drawCyl(); }
    if (k === "h") { drawFlame(); place(); }
    if (["fill", "tilt", "mouth", "shake", "h"].includes(k)) { if (S.heating) { judge(); uiRender(); } place(); }
  }
  function act(k, down) {
    if (down === false) return;
    if (k === "quiz") { if (K.busy() && part() !== "quiz") return X.note("Үйлдэл дуусахыг хүлээнэ үү", true); K.clear(); marker.visible = false; S.hintT = 0; startQuiz(); bars(); qLbl.show(part() === "quiz"); return; }
    if (k === "skip") return skip();
    if (k === "smp") { const r = rng(S.seed + 101 + S.nChk * 13 + Math.round(S.vTrue * 2)); S.vTrue = Math.round((18 + r() * 70) * 2) / 2; X.setParam("rd", 50); place(); drawCyl(); X.note(`Шинэ дээж: цилиндрт өнгөт ус хийлээ — заалтыг уншина уу`); return; }
    if (k === "chk") {
      const e = +X.p.eye, rd = +X.p.rd, err = rd - S.vTrue, lvl = Math.abs(e) <= 5, ok = lvl && Math.abs(err) <= 0.5; S.nChk++;
      S.cylPts.push([e, +err.toFixed(2)]); if (part() === "cyl") X.plot(0, e, +err.toFixed(2));
      X.row(["Цилиндр", `нүд ${e > 0 ? "+" : ""}${e} мм`, `${nf(rd, 1)} мл (жинхэнэ ${nf(S.vTrue, 1)})`, ok ? "✓ зөв уншлаа" : !lvl ? `параллакс: ${err > 0 ? "+" : ""}${nf(err, 1)} мл` : `✗ алдаа ${err > 0 ? "+" : ""}${nf(err, 1)} мл`]);
      X.note(ok ? "✓ Зөв! Нүд түвшинд, менискийн доод хэсгээр уншлаа" : !lvl ? `Нүд менискийн түвшинд биш — параллаксын алдаа (${err > 0 ? "+" : ""}${nf(err, 1)} мл)` : `Заалт ${nf(Math.abs(err), 1)} мл зөрүүтэй — менискийн доод хэсгийг дахин ажигла`, !ok);
      if (ok) X.step(1); const es = new Set(S.cylPts.map((p) => Math.sign(Math.round(p[0] / 10)))); if (S.cylPts.length >= 3 && es.size >= 2 && S.cylPts.some((p) => Math.abs(p[0]) >= 20)) X.step(2);
      summary(); return;
    }
    if (K.defer(k)) return;
    if (k === "cap") {
      if (S.lit) { X.setParam("ext", "cap"); return act("ext"); }
      if (S.capOn) { K.hop(lamp.cap, [capRest[0] - LX, 0, capRest[2] - LZ], 0.9, 0.6, () => { S.capOn = false; S.chk.cap = true; uiRender(); X.note("Таг авлаа — хажууд нь тавив (спирт ууршихаас сэргийлж удаан задгай бүү орхи)"); }); }
      else { K.hop(lamp.cap, [0, 0.52, 0], 0.9, 0.6, () => { S.capOn = true; }); }
      return;
    }
    if (k === "light") {
      if (S.lit) return X.note("Дэн аль хэдийн асаалттай");
      if (S.capOn) { S.chk.cap = false; uiRender(); return X.note("Эхлээд тагийг нь авна!", true); }
      if (X.p.light === "match") {
        K.hop(match, [LX - 0.75, 0.35, LZ + 1.05], 0.5, 0.35, () => { mfl.visible = true; });
        K.hop(match, [LX + 0.1, lamp.wickY + 0.05, LZ + 0.02], 1.2, 0.6); K.wait(0.35, () => { lamp.set(1); S.lit = true; S.chk.match = true; uiRender(); drawFlame(); X.step(3); X.note("Шүдэнзээр асаалаа ✓"); });
        K.hop(match, [MREST[0], MREST[1], MREST[2]], 0.8, 0.5, () => { mfl.visible = false; });
      } else {
        const p0 = lamp2.g.position.clone();
        K.hop(lamp2.g, [LX + 0.55, 0.5, LZ - 0.05], 1.0, 0.7);
        K.seq(0.5, (e) => { lamp2.g.rotation.z = 1.0 * e; }, () => { S.fireT = 3.2; lamp.set(1); S.lit = true; S.chk.match = false; uiRender(); drawFlame(); X.row(["Дэн", "өөр дэнгээс асаасан", "—", "✗ спирт асгарч гал гарлаа"]); X.note("⚠ АЮУЛТАЙ! Асаалттай дэнг хазайлгахад спирт асгарч шатлаа. Зөвхөн шүдэнзээр асаана!", true); });
        K.seq(0.5, (e) => { lamp2.g.rotation.z = 1.0 * (1 - e); }); K.hop(lamp2.g, [p0.x, p0.y, p0.z], 1.0, 0.7);
      }
      return;
    }
    if (k === "probe") {
      if (!S.lit) return X.note("Дэн асаагүй байна — эхлээд асаана", true);
      const h = +X.p.h; S.probeIn = true;
      K.hop(probe, [LX, lamp.wickY + h / 100, LZ], 1.3, 0.7); K.wait(2.2, () => {
        const v = Math.round(S.probeT); S.probePts = S.probePts.filter((p) => p[0] !== h); S.probePts.push([h, v]); if (part() === "lamp") X.plotSet(0, S.probePts.slice().sort((a, b) => a[0] - b[0]));
        X.row(["Дөл", `h = ${h} мм`, `${v} °C`, zoneOf(h)]); if (S.probePts.length >= 4) X.step(4); summary(); });
      K.hop(probe, PREST, 0.4, 0.6, () => { S.probeIn = false; });
      return;
    }
    if (k === "heat") {
      if (S.heating) { S.heating = false; K.hop(piv, TREST, lamp.wickY + 1.8, 0.7, () => { piv.rotation.set(0, 0, 0); place(); }); X.row(["Халаах", `${FILL[X.p.fill].n}, ${X.p.tilt}°, ${MOUTH[X.p.mouth]}${X.p.shake ? ", сэгсэрсэн" : ""}`, `${nf(S.Tw, 0)} °C · ${nf(S.tHeat, 0)} с`, S.bumped || S.spilled ? "✗ шингэн үсэрсэн" : S.Tw >= 99 ? "буцалсан ✓" : "халаасан"]); summary(); return; }
      if (!S.lit) return X.note("Дэн асаагүй байна — эхлээд асаана", true);
      judge(); S.tHeat = 0; S.Tw = 20; S.bumped = S.spilled = S.boilNoted = false; uiRender(); place(); // оролдлого бүрд шинэ хүйтэн ус
      const tl = +X.p.tilt;
      K.hop(piv, [LX, lamp.wickY + (+X.p.h) / 100, LZ], lamp.wickY + 1.8, 0.8, () => { S.heating = true; place();
        if (tl > 70 && !S.spilled) { S.spilled = true; X.note("⚠ Хуруу шил хэт хэвтээ — шингэн амсраар асгарлаа!", true); }
        else if ((+X.p.h) < 5) X.note("⚠ Хуруу шил дэнгийн голд хүрч байна — хүйтэн гол халуун шилэнд хүрвэл шил хагарна, хөө тортог сууна", true);
        else if (!S.chk.zone) X.note("Дөлийн доод хэсэг хүйтэн — дээд (халуун) хэсэгт барина", true);
        if (X.p.mouth !== "away") X.note("⚠ Амсрыг хэн нэг рүү бүү чиглүүл!", true); });
      return;
    }
    if (k === "ext") {
      if (!S.lit) return X.note("Дэн асаагүй байна");
      if (S.heating) act("heat");
      if (X.p.ext === "cap") {
        K.hop(lamp.cap, [0, 0.52, 0], 0.9, 0.6, () => { lamp.set(0); S.lit = false; S.capOn = true; S.chk.ext = true; uiRender(); drawFlame(); X.step(6); summary();
          X.note("Тагаар бүрхэж унтраалаа ✓ — тагийг нэг удаа өргөөд дахин тавина (дотор нь сийрэгжил үүсэхгүй)"); });
      } else {
        K.seq(0.8, (e) => { lamp.flick(1 + 0.8 * Math.sin(e * 20) * (1 - e)); }, () => { lamp.flick(1); lamp.set(0); S.lit = false; S.chk.ext = false; uiRender(); drawFlame(); summary();
          X.row(["Дэн", "үлээж унтраасан", "—", "✗ аюултай"]); X.note("⚠ Үлээж болохгүй! Дөл дэнгийн дотор орж спиртийн уур дэлбэрч болно. Зөвхөн тагаар бүрхэнэ.", true); });
      }
    }
  }

  return {
    title: "Шил сав, хэмжээст цилиндр, спиртэн дэнгийн зөв хэрэглээ",
    goal: "Сургуулийн химийн лабораторийн шил сав, багажийг нэрлэж хэрэглээг нь таних; хэмжээст цилиндрийн заалтыг менискээр зөв унших, параллаксын алдааг хэмжих; спиртэн дэнг аюулгүй асааж, дөлийн бүсийн температурыг хэмжин, хуруу шилэнд шингэнийг зөв халааж, зөв унтраах.",
    kit: ["Конус колбо, химийн аяга, сорьцны хуруу шил, хэмжээст цилиндр (100 мл)", "Пипетка, бюретка, юүлүүр, шаазан аяга", "Штатив (хавчаартай), гурван хөлт тулгуур, төмөр тор", "Спиртэн дэн, шүдэнз, хуруу шилний модон хавчаар", "Дижитал термометр (термопар, 0–1200 °C)", "Нэрмэл ус, угаагуур лонх"],
    theory: "<p><b>Шил сав.</b> Хэмжих сав (цилиндр, пипетка, бюретка) нарийвчлалтай боловч халааж болохгүй; халаах сав — хуруу шил, химийн аяга, колбо (тор дээр), шаазан аяга.</p>" +
      "<p><b>Мениск.</b> Ус шилийг норгодог тул гадаргуу нь хонхор (мениск) болно. Заалтыг <b>менискийн доод хэсгээр</b>, нүдээ яг түвшинд барьж уншина. Хуваарь шилний гадна талд, мениск дотор талд (r ≈ 13.5 мм гүнд) байдаг тул нүдээ e мм дээш барихад заалт ΔV ≈ r·e / (D·1.75 мм/мл) мл-ээр ихэснэ (D ≈ 300 мм — нүдний зай). Энэ бол <b>параллаксын алдаа</b>.</p>" +
      "<p><b>Спиртэн дэнгийн дөл</b> 3 бүстэй: доод харанхуй бүс (шатаагүй спиртийн уур, ~300–500 °C), дунд гэрэлтэх бүс (~600–750 °C), дээд гадна бүс (агаартай бүрэн шатна, ~900 °C — хамгийн халуун). C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O.</p>" +
      "<p><b>Хуруу шил халаах:</b> шингэн ⅓-ээс ихгүй, хавчаараар амсрын ойролцоо барина, 30–60° налуулна, амсрыг өөрөөсөө болон хүнээс зайлуулна, эхлээд бүхэлд нь сэгсэрч жигд халаагаад дараа нь ёроолыг дөлийн дээд хэсэгт халаана.</p>",
    safety: "Спиртэн дэнг <b>зөвхөн шүдэнзээр</b> асаана — асаалттай дэнгээс асаавал спирт асгарч гал гарна. Асаалттай дэнг зөөхгүй, спирт нэмэхгүй. <b>Тагаар бүрхэж</b> унтраана — үлээвэл дөл дотогш орж дэлбэрч болно. Хамгаалалтын шил зүүнэ, урт үсээ боож, гал асвал нойтон даавуугаар бүрхэнэ.",
    steps: ["Шил сав таних: асуулт бүрт 3D дээр зөв сав, багажийг дарна (12 асуулт)", "Хэмжээст цилиндрийн заалтыг нүдээ менискийн түвшинд барьж зөв уншина", "Нүдээ дээш, доош барьж параллаксын алдааг хэмжиж графикт тэмдэглэнэ (≥ 3 цэг)", "Спиртэн дэнгийн тагийг авч, шүдэнзээр асаана", "Дөлийн өөр өөр өндөрт температурыг хэмжинэ (≥ 4 цэг)", "Хуруу шилэнд ⅓ ус хийж, зөв налуу, чиглэлээр сэгсэрч халаана", "Дэнг тагаар бүрхэж унтраана"],
    params: [
      { k: "part", n: "Хэсэг", opts: [["quiz", "1. Шил сав таних"], ["cyl", "2. Цилиндрийн заалт унших"], ["lamp", "3. Спиртэн дэн, халаах"]], v: "quiz" },
      { k: "eye", n: "Нүдний түвшин (менискээс)", u: "мм", min: -60, max: 60, step: 5, v: 0 },
      { k: "rd", n: "Миний уншсан заалт", u: "мл", min: 0, max: 100, step: 0.5, v: 50 },
      { k: "light", n: "Асаах арга", opts: [["match", "Шүдэнзээр"], ["lamp", "Асаалттай өөр дэнгээс"]], v: "match" },
      { k: "fill", n: "Хуруу шил дэх шингэн", opts: [["third", "⅓ хүртэл"], ["half", "Тал хүртэл"], ["full", "Бараг дүүрэн"]], v: "third" },
      { k: "tilt", n: "Хуруу шилний налуу (босоо тэнхлэгээс)", u: "°", min: 0, max: 85, step: 5, v: 45 },
      { k: "mouth", n: "Амсрын чиглэл", opts: [["away", "Хүнгүй тал руу"], ["self", "Өөр рүүгээ"], ["nb", "Хөрш рүү"]], v: "away" },
      { k: "shake", n: "Сэгсэрч жигд халаах", bool: true, v: true },
      { k: "h", n: "Дөлд барих өндөр h (дэнгийн голоос дээш)", u: "мм", min: 0, max: 80, step: 2, v: 40 },
      { k: "ext", n: "Унтраах арга", opts: [["cap", "Тагаар бүрхэх"], ["blow", "Үлээх"]], v: "cap" },
    ],
    actions: [{ k: "quiz", n: "Шалгалт эхлүүлэх", icon: "play", pri: true }, { k: "skip", n: "Мэдэхгүй — зөв хариуг харах", icon: "eye" },
      { k: "smp", n: "Шинэ дээж", icon: "drop", pri: true }, { k: "chk", n: "Заалт шалгах", icon: "check" },
      { k: "cap", n: "Таг авах / тавих", icon: "plus" }, { k: "light", n: "Асаах", icon: "fire", pri: true }, { k: "probe", n: "Дөлийн температур хэмжих", icon: "timer" }, { k: "heat", n: "Халаах / зогсоох", icon: "fire" }, { k: "ext", n: "Унтраах", icon: "stop" }],
    chart: { x: "Хариулт", y: "Асуултын тоо", yr: [0, 12] },
    cols: ["Хэсэг", "Даалгавар / нөхцөл", "Хариулт / хэмжилт", "Дүгнэлт"],
    view: { pos: [0.4, 6.6, 14.2], target: [0, 1.4, -0.3] },
    reset() {
      K.clear(); S = fresh((Math.random() * 1e9) | 0); const r = rng(S.seed); S.vTrue = Math.round((25 + r() * 60) * 2) / 2;
      lamp.set(0); lamp.cap.position.set(0, 0.52, 0); lamp2.g.rotation.set(0, 0, 0); lamp2.g.position.set(LX + 2.4, 0, LZ - 1.0); match.position.set(...MREST); mfl.visible = false; probe.position.set(...PREST);
      marker.visible = false; X.result(null); setTags(); setPart(false);
    },
    onParam, onAction: act,
    tick(dt, t) {
      K.run(dt); K.next(act); const p = part();
      if (S.hintT > 0) { S.hintT -= dt; marker.position.y += Math.sin(t * 8) * 0.004; if (S.hintT <= 0) marker.visible = false; }
      const q = curUse(); if (p === "quiz") { qLbl.show((S.qActive && !!q) || S.qi < 0); if (S.qActive && q) K.lab(qLbl, `❓ ${S.qi + 1}/${ITEMS.length}. ` + (q.byUse ? byK(q.k).u : `«${byK(q.k).n}» аль нь вэ? Олж дарна уу`)); else if (S.qi < 0) K.lab(qLbl, "Сав, багаж дээр дарж нэр, хэрэглээг нь үзээрэй → «Шалгалт эхлүүлэх»"); } else qLbl.show(false);
      // галын толбо (өөр дэнгээс асаахад)
      if (S.fireT > 0) { S.fireT -= dt; const a = c01(S.fireT / 3.2); fire.visible = fire2.visible = a > 0.01; fire.material.opacity = 0.55 * a * (0.8 + 0.2 * Math.sin(t * 25)); fire2.material.opacity = 0.6 * a; fire2.scale.set(1, (0.7 + 0.3 * Math.sin(t * 19)) * a + 0.01, 1); }
      // термопар
      const h = +X.p.h, tgt = S.probeIn && S.lit && Math.abs(probe.position.y - (lamp.wickY + h / 100)) < 0.05 ? TF(h) + 6 * Math.sin(t * 3.1) : 20;
      S.probeT += (tgt - S.probeT) * Math.min(1, dt / 0.6); const shown = Math.round(S.probeT); if (dev.scr && shown !== S.shown) { S.shown = shown; dev.scr.set(`${shown} °C`); }
      // хуруу шил халаах (×8 хурдасгасан)
      if (S.heating) {
        const ds = dt * 8, f = FILL[X.p.fill] || FILL.third, hh = +X.p.h, P = 18 * c01((TF(hh) - 260) / 640) * (S.lit ? 1 : 0), C = f.m * 4.18 + 10;
        S.tHeat += ds; S.Tw = Math.min(100, S.Tw + (P - 0.06 * (S.Tw - 20)) * ds / C);
        if (S.Tw >= 96 && !S.bumped && (!X.p.shake || X.p.fill === "full")) { S.bumped = true; S.spilled = true; S.chk.shake = X.p.shake ? S.chk.shake : false; if (X.p.fill === "full") S.chk.fill = false; uiRender();
          X.note(X.p.mouth === "away" ? "⚠ Шингэн огцом буцалж үсэрч гарлаа! (сэгсрээгүй / хэт дүүрэн)" : "⚠ Халуун шингэн хүн рүү цацагдлаа — түлэгдэх аюултай!", true); }
        if (S.Tw >= 99.5 && !S.boilNoted) { S.boilNoted = true; const all = ["fill", "tilt", "mouth", "shake", "zone"].every((kk) => S.chk[kk]) && !S.spilled; if (all) { X.step(5); X.note("Ус жигд буцалж байна ✓ — зөв халаалаа"); } summary(); }
      }
      if (!S.heating && S.Tw > 20) S.Tw = Math.max(20, S.Tw - (S.Tw - 20) * dt * 0.02);
      ttb.set(S.heating && S.Tw > 92 ? (S.Tw - 92) / 8 : 0); steam.material.opacity = S.heating && S.Tw > 95 ? 0.25 + 0.1 * Math.sin(t * 4) : 0;
    },
    read: () => { const p = part();
      if (p === "quiz") return [["Асуулт", `${Math.min(S.qi + 1, ITEMS.length)} / ${ITEMS.length}`], ["Зөв", S.qAns.filter((a) => a.ok).length], ["Буруу", S.qAns.filter((a) => !a.ok).length]];
      if (p === "cyl") return [["Нүд", `${+X.p.eye > 0 ? "+" : ""}${X.p.eye}`, "мм"], ["Миний заалт", nf(+X.p.rd, 1), "мл"], ["Шалгасан", S.nChk]];
      return [["Дэн", S.lit ? "асаалттай" : S.capOn ? "тагтай" : "таггүй"], ["Термопар", Math.round(S.probeT), "°C"], ["Хуруу шил дэх ус", Math.round(S.Tw), "°C"], ["Шалгах хуудас", `${CHK.filter(([kk]) => S.chk[kk] === true).length} / ${CHK.length}`]]; },
    busy: () => K.busy() || S.heating || S.fireT > 0,
    snap: () => ({ seed: S.seed, qOrder: S.qOrder, qi: S.qi, qAns: S.qAns, qActive: S.qActive, vTrue: S.vTrue, cylPts: S.cylPts, nChk: S.nChk, capOn: S.capOn, lit: S.lit, Tw: +S.Tw.toFixed(1), probePts: S.probePts, chk: S.chk, spilled: S.spilled, bumped: S.bumped, heating: S.heating, boilNoted: !!S.boilNoted, pend: K.pend.slice(0, 6) }),
    load(s) { if (!s) return; K.clear(); Object.assign(S, s, { heating: !!s.heating && !!s.lit, probeIn: false, fireT: 0, hintT: 0, chk: chkOf(s.chk) }); delete S.pend;
      // хүлээгдэж буй үйлдлүүд (хөдөлгөөн дундуур авсан snap) — зөвхөн энэ горимын үйлдлийн нэр
      (Array.isArray(s.pend) ? s.pend.slice(0, 6) : []).forEach((a) => { if (Object.values(AS).flat().includes(a) || a === "quiz") K.pend.push(a); }); marker.visible = false; fire.visible = fire2.visible = false; lamp2.g.rotation.set(0, 0, 0); lamp2.g.position.set(LX + 2.4, 0, LZ - 1.0); mfl.visible = false; lamp.set(S.lit ? 1 : 0); lamp.cap.position.set(...(S.capOn ? [0, 0.52, 0] : [capRest[0] - LX, 0, capRest[2] - LZ])); probe.position.set(...PREST); match.position.set(...MREST);
      setTags(); setPart(false); summary(); },
  };
};

/* ======================= mixsep — холимог ялгах ======================= */
MODES.mixsep = (X, K) => {
  const T = X.T;
  const MIX = {
    sand: { n: "Элс + хоолны давс", ok: "уусгах → шүүх → ууршуулах" },
    fes: { n: "Төмрийн үртэс + хүхрийн нунтаг", ok: "соронзоор татах" },
    ink: { n: "Хар бэх (будгийн холимог)", ok: "цаасан хроматографи (уусгагчийг нэрж болно)" },
    mud: { n: "Шавартай ус", ok: "шүүх → нэрэх" },
  };
  const MN = { mag: "Соронзоор татах", diss: "Усанд уусгах", filter: "Шүүх", evap: "Ууршуулах", dist: "Нэрэх", chrom: "Цаасан хроматографи" };
  const DYES = [{ n: "шар", c: "#eab308", rf: 0.86 }, { n: "ягаан", c: "#db2777", rf: 0.55 }, { n: "хөх", c: "#2563eb", rf: 0.31 }];
  const SAND = "#c9a66b", SULF = "#e9d634", IRON = "#5b5f66", MUD = "#8b6b47", INK = "#1e2a5a", SALTSOL = "#e4eef8";

  /* ---- 3D ---- */
  // нэг дусал давтан унана (шүүлт, нэрмэл): set(0..1) — эрчим
  function dripper(p, yEnd, hex) { const d = X.sphere(0.035, hex, { seg: 8 }); d.scale.y = 1.4; d.position.set(...p); d.visible = false; X.g.add(d); let on = 0, y = p[1], v = 0, wait = 0;
    X.anim((dt) => { if (on <= 0 && y >= p[1]) { d.visible = false; return; } if (wait > 0) { wait -= dt; d.visible = false; return; } d.visible = true; v += 18 * dt; y -= v * dt; if (y <= yEnd) { y = p[1]; v = 0; wait = 0.5 / Math.max(0.2, on); } d.position.y = y; });
    return { set(k) { on = k; } }; }
  const B1P = [-5.6, 0, 1.3];
  const b1 = X.vessel("beaker", { r: 0.5, h: 1.15, color: WATER, op: 0.35, level: 0, marks: 10, every: 5 }); X.add(b1.g, ...B1P); X.tag(b1.g, "Холимогтой химийн аяга");
  const pileM = K.own(SAND, { r: 0.95 }), pile = K.pile(SAND, 0.36, 0.5, pileM); pile.position.y = 0.05; b1.g.add(pile);
  const floatM = K.own(SULF, { r: 0.9 }), floatL = X.cyl(0.42, 0.42, 0.03, floatM, { seg: 30 }); floatL.visible = false; b1.g.add(floatL);
  const rod = X.cyl(0.025, 0.025, 1.6, X.glass(), { seg: 8 }); rod.renderOrder = 2; rod.position.set(0.18, 0.06, 0); rod.rotation.z = -0.22; b1.g.add(rod);
  const wb = X.lathe([[0, 0], [0.3, 0], [0.32, 0.05], [0.32, 0.75], [0.22, 0.9], [0.08, 0.95], [0.08, 1.02]], K.own("#e2e8f0", { op: 0.8, r: 0.4 }), { seg: 24 }); X.add(wb, -7.0, 0, 0.4); X.tag(wb, "Угаагуур лонх (нэрмэл ус)");
  X.g.add(X.tube([[-7.0, 1.02, 0.4], [-7.0, 1.14, 0.4], [-6.72, 1.08, 0.5]], 0.015, "#e2e8f0"));
  // соронз (цаасаар ороосон) ба цагны шил
  const mag = new T.Group(); const mr = X.box(0.42, 0.14, 0.16, "#dc2626", { r: 0.5 }); mr.position.x = 0.21; mag.add(mr); const mb = X.box(0.42, 0.14, 0.16, "#2563eb", { r: 0.5 }); mb.position.x = -0.21; mag.add(mb);
  const wrap = X.box(0.9, 0.17, 0.19, K.own("#fbfaf5", { op: 0.35, r: 0.9 })); wrap.position.y = -0.015; mag.add(wrap);
  const ironM = K.own(IRON, { r: 0.7, m: 0.5 }), ironOn = K.pile(IRON, 0.16, 0.5, ironM); ironOn.rotation.x = Math.PI; ironOn.position.set(0.36, -0.01, 0); ironOn.visible = false; mag.add(ironOn);
  const MAGP = [-4.25, 0.07, 2.45]; X.add(mag, ...MAGP); X.tag(mag, "Соронз (цаасаар ороосон — төмрийг амархан салгана)");
  const wg = K.watch(0.42); X.add(wg, -3.25, 0, 2.5); X.tag(wg, "Цагны шил — ялгасан төмөр");
  const ironG = K.pile(IRON, 0.26, 0.45, ironM); ironG.position.set(-3.25, 0.04, 2.5); ironG.visible = false; X.g.add(ironG);
  // шүүх: штатив + юүлүүр + хүлээн авах аяга
  const s1 = X.stand(3.4); X.add(s1.g, -4.4, 0, -1.3); X.tag(s1.g, "Штатив");
  const fa = s1.clamp(1.85, 1.05); const fun = K.funnel(0.38); fa.add(fun.g); X.tag(fun.g, "Юүлүүр (шүүлтүүрийн цаастай)");
  const fring = new T.Mesh(new T.TorusGeometry(0.2, 0.025, 6, 24), X.mat("#475569", { m: 0.6 })); fring.rotation.x = Math.PI / 2; fring.position.y = 0.2; fa.add(fring);
  const B2P = [-4.4 - 1.05 + 1.05, 0.22, -1.3 - 0.55];
  const b2 = X.vessel("beaker", { r: 0.42, h: 0.95, color: SALTSOL, op: 0.4, level: 0 }); X.add(b2.g, ...B2P); X.tag(b2.g, "Шүүгдсэн уусмалын аяга (шүүгдэс)");
  const drip = dripper([B2P[0], 1.2, B2P[2]], 0.35, "#bfdbfe");
  // ууршуулах: тулгуур + тор + шаазан аяга + дэн
  const EVP = [-1.9, 0, -1.6];
  const tp = K.tripod(1.3, 0.42); X.add(tp.g, ...EVP); X.tag(tp.g, "Гурван хөлт тулгуур, төмөр тор");
  const lp1 = K.lamp(); X.add(lp1.g, ...EVP); lp1.cap.position.set(0.62, -0.52 * 0, 0.5); lp1.cap.position.y = 0; X.tag(lp1.g, "Спиртэн дэн");
  const dish = K.dish(0.46); X.add(dish.g, EVP[0], tp.topY, EVP[2]); X.tag(dish.g, "Шаазан аяга — ууршуулах");
  const resM = K.own(SAND, { r: 0.95 }), dRes = K.pile(SAND, 0.2, 0.3, resM); dRes.position.y = 0.03; dRes.visible = false; dish.g.add(dRes);
  const crys = K.crystals(70, "cube", "#f8fafc"); dish.g.add(crys.mesh);
  const steam = new T.Mesh(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: X.col("#ffffff"), transparent: true, opacity: 0, depthWrite: false })); steam.scale.set(0.35, 0.25, 0.35); steam.position.y = 0.45; dish.g.add(steam);
  // нэрэх: хоёр штатив (суурь нь z тэнхлэгийн дагуу), дэн, тор, дугуй ёроолтой колбо, термометр, хөргөгч, хүлээн авагч
  const d1 = X.stand(3.8); X.add(d1.g, 1.25, 0, -1.3, -Math.PI / 2); X.tag(d1.g, "Штатив");
  const dr = d1.clamp(1.62, 0.85); const dring = new T.Mesh(new T.TorusGeometry(0.4, 0.025, 6, 28), X.mat("#3f4651", { m: 0.6 })); dring.rotation.x = Math.PI / 2; dr.add(dring);
  const dgz = K.tripod(0.01, 0.4, true); dgz.g.children[0].visible = false; dgz.g.children.slice(1, 4).forEach((l) => (l.visible = false)); dgz.g.position.y = -0.02; dr.add(dgz.g);
  d1.clamp(3.15, 0.85);
  const DFP = [1.8, 1.67, -1.5];
  const lp2 = K.lamp(); X.add(lp2.g, DFP[0], 0.22, DFP[2]); lp2.cap.position.set(0.55, 0, -0.55); X.tag(lp2.g, "Спиртэн дэн");
  const fl = X.vessel("rbf", { r: 0.45, h: 2.0, color: WATER, op: 0.5, level: 0 }); X.add(fl.g, ...DFP); X.tag(fl.g, "Дугуй ёроолтой колбо (буцалгах чулуутай)");
  const stp = X.cyl(0.15, 0.13, 0.16, "#7f1d1d", { r: 0.8 }); stp.position.y = 2.0; fl.g.add(stp);
  const chips = [0, 1, 2].map((i) => { const c = X.sphere(0.04, "#78716c", { seg: 8 }); c.position.set(-0.12 + i * 0.12, 0.05, 0.05 * (i - 1)); fl.g.add(c); return c; });
  const flb = X.bubbles({ parent: fl.g, x: 0, z: 0, r: 0.28, y0: 0.08, y1: () => fl.y, size: 0.03, n: 30, speed: 1.1 });
  const ARMY = DFP[1] + 1.7; // салаа хоолойн түвшин
  const th = K.thermo(2.2, 110); X.add(th.g, DFP[0], ARMY - 0.05, DFP[2] + 0.02); X.tag(th.g, "Термометр (0–110 °C)");
  const P0 = [2.35, ARMY - 0.12], P1 = [5.05, 1.78], dxC = P1[0] - P0[0], dyC = P1[1] - P0[1], LC = Math.hypot(dxC, dyC), angC = Math.atan2(dyC, dxC), CZ = DFP[2];
  const atC = (t) => [P0[0] + dxC * t, P0[1] + dyC * t, CZ];
  const arm = X.tube([[DFP[0] + 0.1, ARMY, CZ], [DFP[0] + 0.3, ARMY, CZ], [P0[0], P0[1], CZ]], 0.04, X.glass()); arm.renderOrder = 2; X.g.add(arm);
  const cond = new T.Group(); cond.position.set(...atC(0.5)); cond.rotation.z = angC; X.g.add(cond); X.tag(cond, "Либихийн хөргөгч (усан хүрэмтэй)");
  const jk = X.cyl(0.15, 0.15, LC * 0.78, X.glass(), { seg: 24 }); jk.rotation.z = -Math.PI / 2; jk.position.x = -LC * 0.39; jk.renderOrder = 2; cond.add(jk);
  const inner = X.cyl(0.045, 0.045, LC, X.glass(), { seg: 12 }); inner.rotation.z = -Math.PI / 2; inner.position.x = -LC / 2; inner.renderOrder = 2; cond.add(inner);
  const cwM = K.own("#7dd3fc", { op: 0.32, r: 0.1 }), cw = X.cyl(0.135, 0.135, LC * 0.76, cwM, { seg: 20 }); cw.rotation.z = -Math.PI / 2; cw.position.x = -LC * 0.38; cond.add(cw);
  const vapM = K.own("#ffffff", { op: 0, r: 0.2 }), vap = X.cyl(0.035, 0.035, LC * 0.9, vapM, { seg: 8 }); vap.rotation.z = -Math.PI / 2; vap.position.x = -LC * 0.45; cond.add(vap);
  [[-0.32, 1], [0.32, -1]].forEach(([x]) => { const pt = X.cyl(0.035, 0.035, 0.2, X.glass(), { seg: 8 }); pt.position.set(x * LC, 0.12, 0); pt.renderOrder = 2; cond.add(pt); });
  const pLo = atC(0.82), pHi = atC(0.18), up = (p) => [p[0] - Math.sin(angC) * 0.32, p[1] + Math.cos(angC) * 0.32, CZ];
  const hoseLo = X.tube([up(pLo), [pLo[0] + 0.3, pLo[1] + 0.5, CZ - 0.4], [6.4, 1.2, -2.6], [7.2, 0.05, -2.9]], 0.035, "#1f2937"); X.g.add(hoseLo);
  const hoseHi = X.tube([up(pHi), [pHi[0] + 0.4, pHi[1] + 0.6, CZ - 0.5], [5.6, 2.8, -2.7], [7.4, 0.9, -3.1]], 0.035, "#1f2937"); X.g.add(hoseHi);
  const tap = X.cyl(0.1, 0.12, 0.6, "#94a3b8", { m: 0.8, r: 0.3 }); X.add(tap, 7.2, 0, -2.9); X.tag(tap, "Усны цорго (хөргөх ус)");
  const lIn = X.label("хөргөх ус орно (доороос)", up(pLo)), lOut = X.label("ус гарна (дээрээс)", up(pHi));
  const d2 = X.stand(3.0); X.add(d2.g, 3.35, 0, -1.3, -Math.PI / 2); d2.clamp(atC(0.564)[1], 0.85); X.tag(d2.g, "Штатив");
  const adp = X.tube([[P1[0], P1[1], CZ], [P1[0] + 0.25, P1[1] - 0.15, CZ], [5.45, 1.25, CZ], [5.45, 0.98, CZ]], 0.04, X.glass()); adp.renderOrder = 2; X.g.add(adp);
  const rcv = X.vessel("flask", { r: 0.45, h: 1.0, color: "#eef6ff", op: 0.35, level: 0, marks: 10, every: 5 }); X.add(rcv.g, 5.45, 0, CZ); X.tag(rcv.g, "Хүлээн авах колбо — нэрмэл");
  const dripD = dripper([5.45, 0.95, CZ], 0.12, "#dbeafe");
  // хроматографи: өндөр аяга, цаасан тууз, шилэн савх
  const CHP = [0.35, 0, 1.55];
  const cj = X.vessel("beaker", { r: 0.42, h: 1.6, color: "#dbeafe", op: 0.45, level: 0 }); X.add(cj.g, ...CHP); X.tag(cj.g, "Хроматографийн сав (уусгагч — ус)");
  const crod = X.cyl(0.025, 0.025, 1.1, X.glass(), { seg: 8 }); crod.rotation.z = Math.PI / 2; crod.position.set(CHP[0] + 0.55, 1.66, CHP[2]); // rotation.z = +90° → савх −x тийш сунана: савны амсар дээр голлуулна crod.renderOrder = 2; X.g.add(crod);
  const pcv = document.createElement("canvas"); pcv.width = 96; pcv.height = 384; const pcx = pcv.getContext("2d"), ptex = new T.CanvasTexture(pcv); ptex.encoding = T.sRGBEncoding;
  const paper = new T.Mesh(new T.PlaneGeometry(0.34, 1.6), new T.MeshStandardMaterial({ map: ptex, roughness: 0.9, side: T.DoubleSide })); paper.position.set(CHP[0], 1.66 - 0.8, CHP[2] + 0.02); X.g.add(paper); X.tag(paper, "Хроматографийн цаас (харандаагаар эхлэлийн шугам татсан)");
  // жин
  const bal = K.balance(); X.add(bal.g, 3.7, 0, 1.75); X.tag(bal.g, "Электрон жин (0.01 г)");
  const prodM = K.own("#f8fafc", { r: 0.9 }), prod = K.pile("#f8fafc", 0.3, 0.4, prodM); prod.position.set(3.7, bal.panY, 1.75); prod.visible = false; X.g.add(prod);
  const LBL_B = [B1P[0], 1.75, B1P[2]], LBL_D = [EVP[0], tp.topY + 0.95, EVP[2]], lbl = X.label("", LBL_B);

  /* ---- загвар ---- */
  let S = null, thermV = null;
  const SPD = { evap: 90, dist: 60, chrom: 25 };
  function fresh(seed) {
    const r = rng(seed); const salt0 = +(3 + r() * 2).toFixed(2), sand0 = +(10 - salt0).toFixed(2), fe0 = +(4 + r() * 1.5).toFixed(2), s0 = +(8 - fe0).toFixed(2);
    return { seed, salt0, sand0, fe0, s0, st: "start", log: [], fail: null, b1: { solid: 1, V: 0 }, filt: null, dishC: null, flask: null, rcvV: 0, proc: null, chromY: 0, chromOK: null, ironRec: 0, done: {}, res: null, pend: null };
  }
  const M = () => X.p.mix;
  const step = (k) => { S.log.push(k); };
  function setLabel() { const m = M(), st = S.st;
    const t = { start: MIX[m].n, slurry: "холимог + ус (давс уусчээ)", wet: "хүхэр хөвж, төмөр ёроолд", fes: "FeS — шинэ бодис!", sep: "хүхэр (төмрийг ялгасан)", empty: "хоосон", filtered: "шүүсэн" }[st] || MIX[m].n; K.lab(lbl, t); lbl.pos = st === "fes" ? LBL_D : LBL_B; }
  function renderB1() {
    const m = M(), st = S.st, b = S.b1;
    const solidCol = m === "sand" ? (st === "slurry" ? SAND : "#d7c49c") : m === "fes" ? (st === "fes" ? "#1c1917" : st === "sep" ? SULF : "#a39f6a") : MUD;
    K.paint(pileM, solidCol); pile.visible = (m === "sand" || m === "fes") && b.solid > 0.02 || (m === "mud" && b.V > 1 && st === "start");
    const sc = m === "mud" ? 0.3 : 0.36 * Math.cbrt(Math.max(0.05, b.solid)); pile.scale.set(sc, sc * (m === "mud" ? 0.25 : 0.5), sc);
    b1.setLevel(c01(b.V / 250));
    const lc = m === "ink" ? INK : m === "mud" ? MUD : m === "sand" ? SALTSOL : WATER, lop = m === "ink" ? 0.92 : m === "mud" ? 0.88 : 0.35;
    b1.setColor(lc, lop);
    floatL.visible = m === "fes" && st === "wet" && b.solid > 0.02; floatL.position.y = b1.y - 0.02; const rr = b1.radiusAt(b1.y) / 0.42; floatL.scale.set(rr, 1, rr);
    setLabel();
  }
  function drawPaper() {
    const c = pcx, W = 96, H = 384, y0 = H - 44, yF = y0 - S.chromY * 24, run = S.chromY > 0;
    c.fillStyle = "#fbfaf5"; c.fillRect(0, 0, W, H);
    if (run) { c.fillStyle = "rgba(186,214,240,.55)"; c.fillRect(0, yF, W, H - yF); c.strokeStyle = "rgba(59,130,246,.6)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, yF); c.lineTo(W, yF); c.stroke(); }
    c.strokeStyle = "#6b7280"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(8, y0); c.lineTo(W - 8, y0); c.stroke(); // харандааны шугам
    const bad = S.chromOK === false;
    if (!run) { c.fillStyle = INK; c.beginPath(); c.arc(W / 2, y0, 9, 0, 7); c.fill(); }
    else if (bad) { c.fillStyle = "rgba(30,42,90,.25)"; c.beginPath(); c.arc(W / 2, y0, 7, 0, 7); c.fill(); }
    else DYES.forEach((d) => { const y = y0 - d.rf * S.chromY * 24, rr = 8 + 5 * d.rf * S.chromY / 7; c.fillStyle = d.c; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(W / 2, y, rr * 1.2, rr, 0, 0, 7); c.fill(); c.globalAlpha = 1; });
    ptex.needsUpdate = true;
  }
  function crystalList(seed) { const r = rng(seed), out = []; for (let i = 0; i < 70; i++) { const a = r() * 6.283, rr = Math.sqrt(r()) * 0.3; out.push([Math.cos(a) * rr, 0.035 + (0.3 - rr) * 0.12, Math.sin(a) * rr, 0.025 + r() * 0.03, r() * 3]); } return out; }
  let CL = null;
  function renderDish() {
    const d = S.dishC; if (!d) { dish.set(0); dRes.visible = false; crys.place([]); return; }
    dish.set(d.V / 50, d.col, d.op);
    const solidN = d.kind === "salt" ? Math.round(70 * c01(d.cr)) : 0; crys.place(CL.slice(0, solidN));
    dRes.visible = d.res > 0.01; if (dRes.visible) { K.paint(resM, d.resCol); const s = 0.18 + 0.1 * c01(d.res / 5); dRes.scale.set(s, s * 0.25, s); }
  }
  function sum() {
    const parts = [];
    if (S.done.sand) parts.push(`<b>Элс + давс:</b> давс ${nf(S.done.sand.rec, 2)} г / ${nf(S.salt0, 2)} г (${nf(S.done.sand.pct, 1)} %), цэвэр байдал ${nf(S.done.sand.pur, 0)} %`);
    if (S.done.fes) parts.push(`<b>Төмөр + хүхэр:</b> төмөр ${nf(S.done.fes.rec, 2)} г / ${nf(S.fe0, 2)} г (${nf(S.done.fes.pct, 1)} %)`);
    if (S.done.ink) parts.push(`<b>Бэх:</b> ${DYES.map((d) => `${d.n} Rf ≈ ${nf(d.rf, 2)}`).join(", ")}`);
    if (S.done.mud) parts.push(`<b>Шавартай ус:</b> нэрмэл ус ${nf(S.done.mud.V, 1)} мл, ууссан давс ${nf(S.done.mud.tds, 0)} мг/л (анх 640 мг/л)`);
    if (parts.length) X.result(parts.join("<br>") + (Object.keys(S.done).length >= 2 ? "<br>Дүгнэлт: ялгах аргыг бүрэлдэхүүн хэсгийн <b>шинж чанарын ялгаа</b>гаар (уусах, соронзонд татагдах, буцлах температур, цаасанд шингэх) сонгоно." : ""));
  }
  const VIEWS = { b1: [[-3.6, 4.2, 7.8], [-5.0, 0.8, 1.4]], filter: [[-2.8, 4.4, 4.8], [-4.4, 1.5, -1.4]], evap: [[-3.4, 4.4, 5.0], [-1.9, 1.3, -1.4]], dist: [[3.4, 4.8, 7.4], [3.4, 2.1, -1.4]], chrom: [[1.3, 3.0, 6.0], [0.35, 1.1, 1.4]], weigh: [[4.2, 4.8, 9.4], [3.0, 0.9, 0.4]], all: [[-0.2, 7.4, 14.6], [-0.3, 1.5, -0.3]] };
  // X.look (X.view биш): харах цэг, зайг л шилжүүлнэ — «анхны харагдац» товч үргэлж бүх тавцанг харуулна
  const focus = (k) => { if (!X.p.follow) return; const [p, t] = VIEWS[k]; X.look(t, Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2])); };
  const rec = (res, v) => X.row([MIX[M()].n, S.log.map((k) => MN[k]).join(" → "), res, v]);
  function fail(msg) { S.fail = msg; X.note(msg, true); X.row([MIX[M()].n, S.log.map((k) => MN[k]).join(" → "), "—", "✗ " + msg.replace(/^⚠ ?/, "")]); }

  // ---- арга бүр ----
  function doMag() {
    const m = M();
    if (m !== "fes") return X.note(m === "sand" ? "Элс, давс аль нь ч соронзонд татагдахгүй — өөр арга сонгоно" : "Энэ холимогт соронзонд татагдах бодис алга", true);
    if (S.st === "fes") return X.note("FeS (төмрийн сульфид) соронзонд татагдахгүй — шинэ бодис болсон тул ялгах боломжгүй", true);
    if (S.st === "sep") return X.note("Төмрийг аль хэдийн ялгачихсан");
    if (S.st === "fesWet") return X.note("Холимог одоо шүүлтүүрийн цаасан дээр нойтон байна — аяганд татах зүйл алга. Холимгоо дахин сонгож, хуурай холимгийг шууд соронзоор ялгана.", true);
    step("mag"); focus("b1");
    K.hop(mag, [B1P[0], 0.75, B1P[2]], 1.6, 0.7); K.turn(mag, "z", 0.0, 0.1);
    K.seq(1.0, (e) => { mag.position.y = 0.75 - 0.35 * Math.sin(Math.PI * e); mag.position.x = B1P[0] + 0.12 * Math.sin(e * 12); }, () => { ironOn.visible = true; S.b1.solid = S.s0 / (S.fe0 + S.s0); S.st = "sep"; renderB1(); });
    K.hop(mag, [-3.25, 0.4, 2.5], 1.6, 0.8); K.wait(0.3, () => { ironOn.visible = false; ironG.visible = true; const r = rng(S.seed + 3)(); S.ironRec = S.fe0 * (0.965 + 0.025 * r);
      rec("төмөр соронзонд, хүхэр аяганд", "ялгарав ✓ — «Жинлэх / дүгнэх»"); X.note("Төмрийн үртэс соронзонд татагдаж, хүхэр аяганд үлдлээ ✓"); });
    K.hop(mag, MAGP, 0.8, 0.6);
  }
  function doDiss() {
    const m = M(), w = +X.p.water;
    if (m === "ink" || m === "mud") return X.note("Энэ холимог аль хэдийн усан уусмал (эсвэл булингар) — дахин ус нэмэх нь зөвхөн шингэлнэ", true);
    if (S.st === "fes") return X.note("FeS усанд уусахгүй", true);
    if (S.st !== "start" && S.st !== "slurry" && S.st !== "wet" && S.st !== "sep") return X.note("Аяга хоосон байна — холимгийг аль хэдийн шилжүүлсэн", true);
    if (S.b1.V + w > 240) return X.note("Аяга дүүрэх гэж байна", true);
    step("diss"); focus("b1");
    S.b1.V0 = S.b1.V; K.seq(1.0, (e) => { S.b1.V = S.b1.V0 + w * e; renderB1(); });
    K.seq(1.4, (e) => { rod.rotation.y = e * 12; rod.position.x = 0.18 * Math.cos(e * 12); rod.position.z = 0.18 * Math.sin(e * 12); }, () => {
      rod.position.set(0.18, 0.06, 0); rod.rotation.y = 0;
      if (m === "sand") { const V = S.b1.V, dis = Math.min(S.salt0, 0.36 * V); S.b1.dis = dis; S.b1.solid = (S.sand0 + (S.salt0 - dis)) / 10; S.st = "slurry"; renderB1();
        rec(`${nf(V, 0)} мл ус: ${nf(dis, 2)} г давс уусав`, dis >= S.salt0 - 1e-6 ? "давс бүрэн уусав, элс ёроолд ✓" : "ус хангалтгүй — давсны нэг хэсэг уусаагүй");
        X.note(dis >= S.salt0 - 1e-6 ? `Давс бүрэн уусав (${nf(V, 0)} мл усанд ${nf(S.salt0, 1)} г ≤ ${nf(0.36 * V, 1)} г), элс уусахгүй ёроолд үлдэв ✓` : `Ус хангалтгүй: ${nf(V, 0)} мл усанд зөвхөн ${nf(dis, 1)} г давс уусна (36 г/100 мл) — дахин ус нэмж болно`, dis < S.salt0 - 1e-6); }
      else { S.st = S.st === "sep" ? "sep" : "wet"; renderB1(); rec("хүхэр хөвж, төмөр живэв", "уусахгүй — ялгагдсангүй"); X.note(S.st === "wet" ? "Төмөр, хүхэр хоёулаа усанд уусахгүй: хүхэр хөвж, төмөр живлээ — бүрэн ялгагдсангүй" : "Хүхэр усанд уусахгүй, хөвж байна"); }
    });
  }
  // савыг (бүлэг v) зорилтын урд талд аваачиж −z тийш хазайлган юүлнэ
  function pour(v, target, dur, onE, done) {
    const p0 = v.position.clone();
    K.hop(v, [target[0], target[1], target[2] + 0.95], target[1] + 0.8, 0.7);
    K.turn(v, "x", -1.2, 0.5); K.seq(dur, (e) => { if (onE) onE(e); }); K.turn(v, "x", 0, 0.45);
    K.hop(v, [p0.x, p0.y, p0.z], target[1] + 0.8, 0.7, done);
  }
  function doFilter() {
    const m = M();
    if (m === "ink") { step("filter"); return fail("Бэхний будаг усанд ууссан байгаа тул шүүлтүүрийн цаасаар нэвтэрч гарна — ялгарсангүй"); }
    if (m === "fes" && S.st !== "wet") return X.note("Хуурай нунтгийг шүүх боломжгүй; төмөр, хүхэр хоёулаа хатуу тул шүүлтүүр дээр хамт үлдэнэ", true);
    if (m === "sand" && S.st === "start") return X.note("Хуурай холимгийг шүүх боломжгүй — эхлээд усанд уусгана", true);
    if (S.filt) return X.note("Аль хэдийн шүүсэн");
    if (S.st === "fes") return X.note("FeS — шүүхэд ялгарах зүйл алга", true);
    if (S.b1.V < 1) return X.note("Аяганд шүүх шингэн алга", true);
    step("filter"); focus("filter");
    const V = S.b1.V, fp = [-4.4, 1.85 + 0.5, -1.85];
    pour(b1.g, fp, 1.6, (e) => { S.b1.V = V * (1 - e); fun.setLiq(0.9 * Math.sin(Math.PI * Math.min(1, e * 1.2))); renderB1(); if (e > 0.3) { fun.res.visible = true; K.paint(fun.rm, m === "mud" ? MUD : m === "fes" ? "#a39f6a" : SAND); } });
    K.seq(2.0, (e) => { const keep = X.p.wash ? 0.02 : 0.08; b2.setLevel(c01((V * (1 - keep) * e) / 120)); drip.set(1 - e * 0.6); fun.setLiq(0.5 * (1 - e)); if (e > 0.1) b2.setColor(m === "mud" ? "#e9eef3" : SALTSOL, 0.4); }, () => {
      drip.set(0); fun.setLiq(0);
      const keep = X.p.wash && m !== "fes" ? 0.02 : 0.08, Vf = V * (1 - keep) + (X.p.wash ? 6 : 0);
      if (m === "sand") { S.filt = { kind: "salt", V: Vf, salt: S.b1.dis * (1 - keep), sandIn: 0 }; S.sandRec = S.sand0 * (0.985 + 0.01 * rng(S.seed + 5)()); S.st = "empty"; b2.setColor(SALTSOL, 0.35);
        rec(`шүүгдэс ${nf(Vf, 0)} мл (давс ${nf(S.filt.salt, 2)} г), тунадас — элс`, "уусмал ба уусдаггүй бодис ялгарав ✓");
        X.note(`Элс шүүлтүүрийн цаасан дээр үлдэж, давсны тунгалаг уусмал (шүүгдэс) аяганд гоожлоо ✓${X.p.wash ? " Тунадсыг угаасан тул давс бага алдагдав." : ""}`); }
      else if (m === "mud") { S.filt = { kind: "water", V: Vf, tds: 640, turb: 0 }; S.st = "empty"; b2.setColor("#e9eef3", 0.4); rec(`тунгалаг шүүгдэс ${nf(Vf, 0)} мл`, "шавар ялгарав; ууссан давс үлдсэн"); X.note("Шавар цаасан дээр үлдэж, тунгалаг шүүгдэс гарлаа ✓ — гэхдээ ууссан давс байсаар (цэвэр ус биш)"); }
      else { S.filt = { kind: "water", V: Vf, tds: 0 }; S.st = "fesWet"; fail("Төмөр, хүхэр хоёулаа шүүлтүүр дээр хамт үлдэв — шүүх нь энэ холимгийг ялгахгүй"); }
      b2.setLevel(c01(Vf / 120)); S.b1.V = 0; S.b1.solid = 0; renderB1();
    });
  }
  function srcLiquid() { // ууршуулах / нэрэхэд юу хийх вэ
    const m = M();
    if (S.filt && (S.filt.kind === "salt" || S.filt.kind === "water") && S.filt.V > 1) return { from: "b2", kind: S.filt.kind, V: S.filt.V, salt: S.filt.salt || 0, sand: 0, tds: S.filt.tds || 0, mud: 0 };
    if (S.b1.V > 1) return { from: "b1", kind: m === "sand" ? "slurry" : m, V: S.b1.V, salt: S.b1.dis || 0, sand: m === "sand" ? S.sand0 : 0, tds: m === "mud" ? 640 : 0, mud: m === "mud" ? 3 : 0 };
    return null;
  }
  function doEvap() {
    const m = M();
    if (S.proc) return X.note("Өөр процесс явж байна — дуусахыг хүлээнэ", true);
    if (m === "fes" && S.st === "wet") return X.note("Нойтон холимгийг халаавал ус ууршаад, хуурайшмагц Fe + S урвалд орж FeS үүснэ — халааж болохгүй. Соронз хэрэглэнэ.", true);
    if (m === "fes" && S.st === "start") { step("evap"); focus("evap"); // хуурай холимгийг шаазан аяганд хийж дэн дээр халаана
      const mk = (res, col) => ({ kind: "fes", V: 0, V0: 0, salt: 0, sand: 0, mud: 0, tds: 0, cr: 0, res, resCol: col, col: WATER, op: 0, lost: 0, spat: 0 });
      pour(b1.g, [EVP[0], tp.topY + 0.32, EVP[2]], 1.0, (e) => { S.b1.solid = 1 - e; S.dishC = mk(8 * e, "#a39f6a"); renderB1(); renderDish(); }, () => { S.b1.solid = 0; renderB1(); });
      K.wait(0.2, () => { lp1.set(1); resM.emissive.copy(X.col("#ff5a1f")); });
      K.seq(2.0, (e) => { K.paint(resM, mix("#a39f6a", "#1c1917", e)); resM.emissiveIntensity = Math.sin(Math.PI * e) * 0.8; }, () => { resM.emissiveIntensity = 0; lp1.set(0); S.dishC = mk(8, "#1c1917"); S.st = "fes"; renderB1(); renderDish();
        fail("⚠ Халаахад Fe + S → FeS урвал явж шинэ бодис (төмрийн сульфид) үүслээ! Холимог биш нэгдэл болсон тул соронзоор ялгах боломжгүй"); });
      return; }
    if (m === "fes") return X.note(S.st === "sep" ? "Хүхрийг халаавал 115 °C-д хайлна — ялгахад хэрэггүй" : S.st === "fes" ? "FeS аль хэдийн үүссэн — буцааж ялгах боломжгүй. Холимгоо дахин сонгож эхэлнэ." : "Халаах шаардлагагүй", true);
    if (m === "sand" && S.st === "start") return X.note("Хуурай холимгийг халаахад юу ч ялгарахгүй — эхлээд усанд уусгана", true);
    const L = srcLiquid(); if (!L) return X.note("Ууршуулах уусмал алга", true);
    if (S.dishC && S.dishC.V > 0.5) return X.note("Шаазан аяга завгүй байна", true);
    step("evap"); focus("evap");
    const target = [EVP[0], tp.topY + 0.32, EVP[2]];
    // давсны уусмалыг бүгдийг нь ууршуулна (50 мл-ээс их бол аяганд хэсэг хэсгээр нэмнэ — удаан); бусад шингэнээс 50 мл-ийг л авна
    const salty = L.kind === "salt" || L.kind === "slurry", Vd = salty ? L.V : Math.min(50, L.V), fr = Vd / L.V;
    if (Vd > 52) X.note(`Уусмал их (${nf(Vd, 0)} мл) тул шаазан аяганд хэсэг хэсгээр нэмж ууршуулна — удаан үргэлжилнэ. Давсыг уусгахад хүрэлцэх хэмжээний л ус хэрэглэвэл зохино.`);
    const fill = (e) => { S.dishC = { kind: salty ? "salt" : L.kind, V: Vd * e, V0: Vd, salt: L.salt * fr, sand: L.sand, mud: L.mud * fr, tds: L.tds, cr: 0, res: 0,
      col: L.kind === "ink" ? INK : L.kind === "mud" ? MUD : L.kind === "slurry" ? "#d6c7a5" : SALTSOL, op: L.kind === "ink" || L.kind === "mud" ? 0.9 : 0.5, resCol: L.kind === "ink" ? "#111827" : L.kind === "mud" ? MUD : SAND, lost: 0, spat: 0 }; renderDish(); };
    if (L.from === "b1") { const V = S.b1.V, all = V - Vd < 1; pour(b1.g, target, 1.2, (e) => { S.b1.V = V - Vd * e; if (e > 0.5 && all) S.b1.solid = 0; renderB1(); fill(e); }, () => { S.b1.V = all ? 0 : V - Vd; if (all) { S.b1.solid = 0; S.st = "empty"; } renderB1(); }); }
    else { const V = S.filt.V, left = V - Vd < 1 ? 0 : V - Vd; pour(b2.g, target, 1.2, (e) => { b2.setLevel(c01((V - Vd * e) / 120)); fill(e); }, () => { S.filt.V = left; if (S.filt.salt) S.filt.salt *= left / V; b2.setLevel(c01(left / 120)); }); }
    K.wait(0.2, () => { lp1.set(1); S.proc = { k: "evap", t: 0, strong: X.p.evap === "strong" }; X.chartCfg({ x: "Хугацаа, мин", y: "Ууршуулах уусмал, мл", type: "line", xr: undefined, yr: [0, Math.max(55, Math.ceil(Vd * 1.1 / 10) * 10)], series: [{ n: "Уусмалын эзлэхүүн", c: "#0891b2" }] }); X.bars(null); X.plotClear(); });
  }
  function doDist() {
    const m = M();
    if (S.proc) return X.note("Өөр процесс явж байна — дуусахыг хүлээнэ", true);
    if (m === "fes") return X.note("Хатуу бодисыг нэрэх боломжгүй — нэрэлт нь шингэнийг буцалгаж уурыг нь хөргөнө", true);
    if (m === "sand" && S.st === "start") return X.note("Хуурай холимгийг нэрэх боломжгүй", true);
    const L = srcLiquid(); if (!L) return X.note("Нэрэх шингэн алга", true);
    step("dist"); focus("dist");
    const Vt = Math.min(60, L.V);
    S.flask = { kind: L.kind, V: Vt, T: 20, Tth: 20, col: L.kind === "ink" ? INK : L.kind === "mud" ? MUD : L.kind === "slurry" ? "#d6c7a5" : WATER, op: L.kind === "ink" || L.kind === "mud" ? 0.88 : 0.4, dirty: L.kind === "mud" || L.kind === "slurry", salt: L.salt * Math.min(1, Vt / L.V) };
    const keep = Math.max(0, 1 - Vt / L.V);
    if (L.from === "b1") { S.b1.V = Math.max(0, S.b1.V - Vt); if (S.b1.dis) S.b1.dis *= keep; if (S.b1.V < 1) { S.st = "empty"; S.b1.solid = L.kind === "slurry" ? S.b1.solid : 0; } renderB1(); } else { S.filt.V -= Vt; if (S.filt.salt) S.filt.salt *= keep; b2.setLevel(c01(S.filt.V / 120)); }
    fl.setLevel(Vt / 140); fl.setColor(S.flask.col, S.flask.op); S.rcvV = 0; S.lostV = 0; rcv.setLevel(0);
    X.note(`${nf(Vt, 0)} мл шингэнийг колбонд хийж, буцалгах чулуу нэмлээ. Дэн асаалаа.`);
    if (S.flask.dirty) X.note("Анхаар: шүүгээгүй шингэнийг нэрвэл колбо бохирдож, огцом буцалж үсэрнэ — эхлээд шүүх нь дээр", true);
    lp2.set(1); S.proc = { k: "dist", t: 0, last: -1 }; X.chartCfg({ x: "Хугацаа, мин", y: "T, °C · нэрмэл, мл", type: "line", xr: undefined, yr: [0, 110], series: [{ n: "Термометр, °C", c: "#dc2626" }, { n: "Нэрмэл, мл", c: "#2563eb" }] }); X.bars(null); X.plotClear();
  }
  function doChrom() {
    const m = M();
    if (S.proc) return X.note("Өөр процесс явж байна — дуусахыг хүлээнэ", true);
    if (m !== "ink") return X.note(m === "mud" ? "Хроматографи нь өнгөт бодис (будаг)-ыг ялгана; шавартай усанд тохирохгүй" : "Хроматографи нь уусдаг өнгөт бодисын холимгийг ялгана — энэ холимогт тохирохгүй", true);
    step("chrom"); focus("chrom");
    const high = X.p.chrom === "above"; S.chromOK = !high; S.chromY = 0; drawPaper();
    K.seq(1.2, (e) => { cj.setLevel((high ? 0.28 : 0.06) * e); }, () => { S.proc = { k: "chrom", t: 0 }; X.chartCfg({ x: "Будаг", y: "Rf", yr: [0, 1], series: [{ n: "" }] }); });
  }
  function doWeigh() {
    const m = M();
    if (K.busy() || S.proc) return X.note("Процесс дуусахыг хүлээнэ", true);
    focus(m === "ink" ? "chrom" : m === "mud" ? "dist" : "weigh");
    if (m === "sand") {
      const d = S.dishC;
      if (!d || d.V > 0.5 || d.kind !== "salt") return X.note("Жинлэх бүтээгдэхүүн алга — давсыг ууршуулж гарган авна", true);
      const rec = Math.max(0, d.saltOut), sandIn = d.sand, pur = 100 * rec / Math.max(1e-6, rec + sandIn), pct = 100 * rec / S.salt0;
      S.wt = { t: `${nf(rec + sandIn, 2)} г`, c: sandIn > 0.1 ? "#d6c7a5" : "#f8fafc" }; prod.visible = true; K.paint(prodM, S.wt.c); bal.show(S.wt.t);
      X.row([MIX[m].n, S.log.map((k) => MN[k]).join(" → "), `${sandIn > 0.1 ? "давс + элс" : "давс"} ${nf(rec + sandIn, 2)} г`, sandIn > 0.1 ? `✗ элстэй холилдсон (цэвэр ${nf(pur, 0)} %)` : `${nf(pct, 1)} % гарц ✓`]);
      X.chartCfg({ x: "", y: "Масс, г", yr: undefined }); X.bars([["Давс (анх)", S.salt0, "#94a3b8"], ["Давс (ялгасан)", rec, "#16a34a"], ["Элс (анх)", S.sand0, "#d6b57a"], ["Элс (ялгасан)", S.sandRec || 0, "#a16207"]]);
      if (sandIn <= 0.1) { S.done.sand = { rec, pct, pur }; X.step(2); X.step(1); } else fail("Давс элстэй холилдсон — уусгасны дараа шүүх ёстой байсан");
    } else if (m === "fes") {
      if (S.st !== "sep") return X.note(S.st === "fes" ? "FeS үүссэн — ялгасан бүтээгдэхүүн алга" : "Эхлээд төмрийг ялгана", true);
      const rec = S.ironRec, pct = 100 * rec / S.fe0, sPur = 100 * S.s0 / (S.s0 + (S.fe0 - rec));
      S.wt = { t: `${nf(rec, 2)} г`, c: IRON }; prod.visible = true; K.paint(prodM, IRON); bal.show(S.wt.t);
      X.row([MIX[m].n, S.log.map((k) => MN[k]).join(" → "), `төмөр ${nf(rec, 2)} г`, `${nf(pct, 1)} % · хүхрийн цэвэр байдал ${nf(sPur, 1)} %`]);
      X.chartCfg({ x: "", y: "Масс, г", yr: undefined }); X.bars([["Төмөр (анх)", S.fe0, "#94a3b8"], ["Төмөр (ялгасан)", rec, IRON], ["Хүхэр (анх)", S.s0, "#fde68a"], ["Хүхэрт үлдсэн Fe", S.fe0 - rec, "#dc2626"]]);
      S.done.fes = { rec, pct }; X.step(3); X.step(1);
    } else if (m === "ink") {
      if (!(S.chromY >= 6.9 && S.chromOK)) return X.note(S.chromOK === false ? "Уусгагч эхлэлийн шугамаас дээш байсан — толбо уусч алга болсон. Дахин эхнээс" : "Эхлээд хроматографи хийнэ", true);
      const r = rng(S.seed + 11); const front = 70; DYES.forEach((d) => { const dist = d.rf * front + (r() - 0.5) * 2.4; X.row(["Хар бэх", `${d.n} будаг`, `${nf(dist, 0)} мм / ${front} мм`, `Rf = ${nf(dist / front, 2)}`]); });
      X.bars(DYES.map((d) => [d.n, d.rf, d.c])); S.done.ink = 1; X.step(4); X.step(1);
    } else {
      if (!(S.rcvV > 5)) return X.note("Эхлээд нэрмэл ус гарган авна", true);
      const tds = S.flaskDirtyRun ? 25 : 2;
      X.row([MIX[m].n, S.log.map((k) => MN[k]).join(" → "), `нэрмэл ус ${nf(S.rcvV, 1)} мл`, `ууссан давс ${tds} мг/л (анх 640) ✓`]);
      X.chartCfg({ x: "", y: "Ууссан давс, мг/л", yr: undefined }); X.bars(S.filt ? [["Шавартай ус", 640, MUD], ["Шүүгдэс", 640, "#94a3b8"], ["Нэрмэл ус", tds, "#2563eb"]] : [["Шавартай ус", 640, MUD], ["Нэрмэл ус", tds, "#2563eb"]]);
      S.done.mud = { V: S.rcvV, tds }; X.step(5); X.step(1);
    }
    X.step(6); sum();
  }

  function onParam(k) {
    if (k === "mix") { newMix(); X.view(...VIEWS.all); return; }
    if (k === "follow" && !X.p.follow) X.view(...VIEWS.all);
    if (k === "cool") coolVis();
  }
  function coolVis() { const ok = X.p.cool === "low"; lIn.set(ok ? "хөргөх ус орно (доороос)" : "✗ хөргөх ус орно (дээрээс)"); lOut.set(ok ? "ус гарна (дээрээс)" : "ус гарна (доороос)"); lIn.pos = ok ? up(pLo) : up(pHi); lOut.pos = ok ? up(pHi) : up(pLo); cw.scale.y = ok ? 1 : 0.5; cw.position.x = ok ? -LC * 0.38 : -LC * 0.38 + LC * 0.19; }
  function newMix() {
    K.clear(); const keepDone = S ? S.done : {}; const seed = S ? S.seed : (Math.random() * 1e9) | 0; S = fresh(seed); S.done = keepDone;
    const m = M();
    S.b1 = { solid: m === "sand" || m === "fes" ? 1 : 0, V: m === "ink" ? 40 : m === "mud" ? 100 : 0, dis: 0, V0: 0 };
    b1.g.position.set(...B1P); b1.g.rotation.set(0, 0, 0); b2.g.position.set(...B2P); b2.g.rotation.set(0, 0, 0); b2.setLevel(0); rod.position.set(0.18, 0.06, 0); rod.rotation.set(0, 0, -0.22); mag.rotation.set(0, 0, 0); fun.setLiq(0); fun.res.visible = false; fl.setLevel(0); rcv.setLevel(0); dish.set(0);
    mag.position.set(...MAGP); ironOn.visible = ironG.visible = false; prod.visible = false; bal.show("0.00 г"); lp1.set(0); lp2.set(0); flb.set(0); drip.set(0); dripD.set(0); th.set(20);
    paper.position.y = 1.66 - 0.8; crod.position.y = 1.66; cj.setLevel(0); S.chromOK = null; drawPaper();
    pileM.emissiveIntensity = 0; resM.emissiveIntensity = 0; vapM.opacity = 0; steam.material.opacity = 0; renderB1(); renderDish(); coolVis();
    const ps = { sand: ["mix", "water", "wash", "evap"], fes: ["mix"], ink: ["mix", "chrom", "cool", "therm"], mud: ["mix", "wash", "cool", "therm"] }[m].concat("follow");
    K.show(ps, ["mag", "diss", "filter", "evap", "dist", "chrom", "weigh"]); K.ui(`<p style="margin:0"><b>Холимог:</b> ${MIX[m].n}. Бүрэлдэхүүн хэсгүүдийн шинж чанарыг бодож, тохирох аргыг <b>зөв дарааллаар</b> сонго.</p>`);
    X.chartCfg({ x: "Хугацаа, мин", y: "T, °C · мл", type: "line", xr: undefined, yr: [0, 110], series: [{ n: "" }] }); X.plotClear();
    X.step(0); sum();
  }
  function act(k, down) {
    if (down === false) return;
    if (k === "weigh") return doWeigh();
    if (K.defer(k)) return;
    ({ mag: doMag, diss: doDiss, filter: doFilter, evap: doEvap, dist: doDist, chrom: doChrom })[k]?.();
  }
  function tickProc(dt, t) {
    const P = S.proc; if (!P) return;
    if (P.k === "evap") {
      const d = S.dishC, ds = dt * SPD.evap * (d.V > 55 ? 3 : 1); P.t += ds; const rate = (P.strong ? 1.8 : 1.15) / 60; // мл/с
      if (d.V > 0) { const gentleEnd = !P.strong && d.kind === "salt" && d.V <= 4; d.V = Math.max(0, d.V - rate * ds * (gentleEnd ? 0.35 : 1));
        if (gentleEnd && !P.slow) { P.slow = true; lp1.set(0.0); X.note("Талст үүсч эхэллээ — халаалтыг зогсоож, үлдсэн усыг аажим ууршуулна (үсрэхээс сэргийлнэ)"); }
        if (d.kind === "salt") { const sat = 0.36 * d.V; d.cr = d.salt > 0 ? c01((d.salt - sat) / d.salt) : 0; if (P.strong && d.V < 6 && d.salt > 0) { d.spat = Math.min(0.14, d.spat + ds * 0.0009); } }
        else d.res = (d.kind === "ink" ? 0.6 : d.mud + 0.06) * (1 - d.V / Math.max(1, d.V0));
        if (P.strong && d.V < 6 && Math.floor(P.t / 20) !== P.lastPop && d.kind === "salt") { P.lastPop = Math.floor(P.t / 20); if (!P.popNoted) { P.popNoted = true; X.note("⚠ Хүчтэй халаахад талст тасралтгүй үсэрч байна — давс алдагдана!", true); } }
        steam.material.opacity = d.V > 0.5 ? 0.18 + 0.06 * Math.sin(t * 5) : 0;
        if (Math.floor(P.t / 30) !== P.lastPt) { P.lastPt = Math.floor(P.t / 30); X.plot(0, +(P.t / 60).toFixed(2), +d.V.toFixed(1)); }
        renderDish(); }
      if (d.V <= 0) { lp1.set(0); steam.material.opacity = 0; S.proc = null;
        if (d.kind === "salt") { d.saltOut = d.salt * (1 - d.spat) * (0.985 + 0.01 * rng(S.seed + 9)()); d.cr = 1; d.res = d.sand > 0 ? d.sand / 3 : 0; d.resCol = SAND; renderDish();
          const mixd = d.sand > 0.1; X.row([MIX[M()].n, S.log.map((kk) => MN[kk]).join(" → "), mixd ? "давс + элс" : `давсны талст (${P.strong ? "хүчтэй" : "зөөлөн"} халаалт)`, mixd ? "✗ шүүгээгүй — элс давстай холилдов" : P.strong ? `талст үсэрч ${nf(d.spat * 100, 0)} % алдагдав` : "цагаан шоо талст ✓"]);
          X.note(mixd ? "Давс элстэй холилдсон хэвээр — эхлээд шүүх ёстой байсан!" : "Ус ууршиж, давсны цагаан шоо талст үлдлээ. «Жинлэх» дарна.", mixd); }
        else { const w = d.kind === "water"; X.row([MIX[M()].n, S.log.map((kk) => MN[kk]).join(" → "), d.kind === "ink" ? "хатсан будаг" : w ? "бага зэрэг давсны үлдэгдэл" : "шавар + давс", "✗ ус алдагдсан — цэвэр ус гарсангүй"]);
          X.note(d.kind === "ink" ? "Ууршуулахад ус алдагдаж, бүх будаг хамт хатлаа — будгуудыг ялгахад хроматографи хэрэгтэй" : w ? "Ус ууршиж, ууссан давс бага зэрэг үлдлээ — цэвэр ус гарган авах бол нэрнэ" : "Ууршуулахад ус алдагдаж, шавар ба давс үлдэв — цэвэр ус авах бол нэрнэ", true); }
      }
    } else if (P.k === "dist") {
      const f = S.flask, ds = dt * SPD.dist; P.t += ds; const Pw = 42, C = f.V * 4.18 + 120, bp = f.kind === "slurry" || f.kind === "salt" ? 100.6 : f.kind === "mud" ? 100.1 : 100;
      if (f.T < bp) f.T = Math.min(bp, f.T + (Pw - 0.08 * (f.T - 20)) * ds / C);
      const boiling = f.T >= bp - 0.01, inLiq = X.p.therm === "liquid";
      let evap = 0; if (boiling) { evap = Pw / 2260 * ds; f.V = Math.max(0, f.V - evap); }
      const eff = X.p.cool === "low" ? 0.97 : 0.62; S.rcvV += evap * eff; S.lostV = (S.lostV || 0) + evap * (1 - eff);
      const vapTop = boiling ? 100 : f.T > 80 ? 20 + (f.T - 80) * 0.5 : 20;
      const tgt = inLiq ? f.T + (boiling ? 0.8 + 0.6 * Math.sin(t * 2.3) : 0) : vapTop; f.Tth += (tgt - f.Tth) * Math.min(1, ds / 25); th.set(f.Tth);
      fl.setLevel(f.V / 140); rcv.setLevel(c01(S.rcvV / 110)); flb.set(boiling ? 0.8 : 0); dripD.set(boiling ? 0.7 : 0); vapM.opacity = boiling ? 0.25 : 0; S.flaskDirtyRun = S.flaskDirtyRun || f.dirty;
      if (Math.floor(P.t / 30) !== P.last) { P.last = Math.floor(P.t / 30); X.plot(0, +(P.t / 60).toFixed(2), +f.Tth.toFixed(1)); X.plot(1, +(P.t / 60).toFixed(2), +S.rcvV.toFixed(1)); }
      if (boiling && !P.bn) { P.bn = true; X.note(inLiq ? "⚠ Термометр шингэнд дүрэгдсэн — уурын температурыг биш, буцалж буй шингэнийг хэмжиж байна" : "Буцалж эхэллээ — уур хөргөгчид өтгөрч дусал болж байна"); }
      if (boiling && X.p.cool !== "low" && !P.cn) { P.cn = true; X.note("⚠ Хөргөх усыг дээрээс оруулбал хүрэм бүрэн дүүрэхгүй — уурын нэг хэсэг өтгөрөлгүй алдагдана", true); }
      if (S.rcvV >= 20 || f.V <= 18) { lp2.set(0); flb.set(0); dripD.set(0); vapM.opacity = 0; S.proc = null;
        const m = M(); X.row([MIX[m].n, S.log.map((kk) => MN[kk]).join(" → "), `нэрмэл ${nf(S.rcvV, 1)} мл · ${inLiq ? "термометр шингэнд" : "T(уур) ≈ 100 °C"}`, X.p.cool === "low" ? (inLiq ? "✗ термометрийн байрлал буруу" : m === "ink" ? "уусгагч (ус) ялгарав; будгууд хамт үлдэв" : "өнгөгүй цэвэр ус ✓") : `✗ ${nf(S.lostV, 1)} мл уур алдагдав`]);
        X.note(m === "ink" ? "Ус (уусгагч) нэрэгдэж ялгарлаа, будаг колбонд өтгөрөв. Будгуудыг хооронд нь ялгахад хроматографи хэрэгтэй." : m === "mud" ? "Нэрмэл ус гарлаа — «Жинлэх / дүгнэх» дарж цэвэр байдлыг шалгана." : "Ус нэрэгдэж, давс колбонд үлдлээ (давсыг ууршуулж авах нь хялбар).");
      }
    } else if (P.k === "chrom") {
      const ds = dt * SPD.chrom; P.t += ds; const y = 7.25 * (1 - Math.exp(-P.t / 80)); if (Math.abs(y - S.chromY) > 0.05 || y >= 7) { S.chromY = Math.min(7, y); drawPaper(); }
      if (S.chromY >= 6.9) { S.chromY = 7; drawPaper(); S.proc = null;
        if (S.chromOK) { X.note("Уусгагч 7 см өгсөж, будаг 3 толбо болж ялгарлаа ✓ — «Жинлэх / дүгнэх» дарж Rf-ийг бүртгэнэ"); X.bars(DYES.map((d) => [d.n, d.rf, d.c])); }
        else fail("⚠ Уусгагчийн түвшин эхлэлийн шугамаас дээш байсан — бэхний толбо уусгагчид уусаж алга болов"); }
    }
  }

  return {
    title: "Холимгийг ялгах: уусгах, шүүх, ууршуулах, нэрэх, соронз, хроматографи",
    goal: "Холимгийн бүрэлдэхүүн хэсгүүдийн шинж чанарын ялгааг (усанд уусах, соронзонд татагдах, буцлах температур, цаасанд шингэх хурд) ашиглан зөв аргуудыг зөв дарааллаар сонгож ялгах; ялгасан бодисын масс, гарц (%), цэвэр байдлыг тооцох.",
    kit: ["Химийн аяга (250 мл) 2, шилэн савх, угаагуур лонх", "Штатив, юүлүүр, шүүлтүүрийн цаас", "Гурван хөлт тулгуур, төмөр тор, шаазан аяга, спиртэн дэн 2", "Дугуй ёроолтой колбо, буцалгах чулуу, термометр (0–110 °C), Либихийн хөргөгч, хүлээн авах колбо", "Соронз (цаасаар ороосон), цагны шил", "Хроматографийн цаас, харандаа, өндөр шилэн сав", "Электрон жин (0.01 г)"],
    theory: "<p><b>Холимог</b> — бодисууд химийн холбоогүй, шинж чанараа хадгалсан байдаг тул физик аргаар ялгана.</p><ul>" +
      "<li><b>Соронз</b> — төмөр татагдана, хүхэр татагдахгүй. Халаавал Fe + S → FeS (шинэ бодис) — дахин ялгах боломжгүй.</li>" +
      "<li><b>Уусгах → шүүх</b> — давс усанд уусна (20 °C-д 36 г / 100 мл), элс уусахгүй тул шүүлтүүрийн цаасан дээр үлдэнэ (тунадас), уусмал нэвтэрнэ (шүүгдэс).</li>" +
      "<li><b>Ууршуулах</b> — шүүгдсийг шаазан аяганд халааж усыг ууршуулбал давсны шоо талст үлдэнэ. Талст гарч эхэлмэгц халаалтыг багасгана — эс бөгөөс талст үсэрч алдагдана.</li>" +
      "<li><b>Нэрэх</b> — шингэнийг буцалгаж, уурыг хөргөгчид өтгөрүүлж цэвэр шингэн (нэрмэл) гаргана. Термометрийн бөмбөлөг салаа хоолойн түвшинд (уурын температур), хөргөх ус <b>доороос орж дээрээс гарна</b> (хүрэм бүтэн дүүрнэ).</li>" +
      "<li><b>Цаасан хроматографи</b> — будгууд цаасанд өөр өөр хурдаар шилжинэ: R<sub>f</sub> = (толбоны явсан зай) / (уусгагчийн явсан зай); R<sub>f</sub> үргэлж 0-ээс 1-ийн хооронд, бодис бүрд өөр. Эхлэлийн шугамыг харандаагаар татаж, уусгагч шугамаас доош байна.</li></ul>" +
      "<p><b>Гарц</b> = ялгасан масс / анхны масс × 100 %.</p>",
    safety: "Нүдний шил зүүнэ. Халуун шаазан аяга, торыг хавчаараар барина. Нэрэх үед колбонд буцалгах чулуу хийж, хуурай болтол бүү нэр; системийг битүүмжилж болохгүй (хүлээн авагч задгай). Хүхрийн уур хортой — халаахгүй. Спиртэн дэнг тагаар унтраана.",
    steps: ["Холимгоо сонгож, бүрэлдэхүүн хэсгийн шинж чанарыг (уусах, соронзонд татагдах, өнгө) бодож үзнэ", "Зөв аргуудыг зөв дарааллаар гүйцэтгэнэ", "Элс + давс: уусгах → шүүх → ууршуулах; давсыг жинлэж гарцыг тооцно", "Төмөр + хүхэр: соронзоор ялгана (халаавал FeS үүснэ!)", "Бэх: цаасан хроматографиар будгуудыг ялгаж Rf тооцно", "Шавартай ус: шүүгээд нэрж цэвэр ус гаргана (термометр салаа хоолойн түвшинд, хөргөх ус доороос)", "Үр дүнгээ жинлэж/хэмжиж дүгнэнэ"],
    params: [
      { k: "mix", n: "Холимог", opts: Object.keys(MIX).map((k) => [k, MIX[k].n]), v: "sand" },
      { k: "water", n: "Уусгах усны хэмжээ", u: "мл", min: 5, max: 60, step: 5, v: 30 },
      { k: "wash", n: "Шүүлтүүр дээрх тунадсыг бага усаар угаах", bool: true, v: true },
      { k: "evap", n: "Ууршуулах горим", opts: [["gentle", "Талст гармагц зөөлөн хатаах"], ["strong", "Хуурай болтол хүчтэй халаах"]], v: "gentle" },
      { k: "chrom", n: "Уусгагчийн түвшин", opts: [["below", "Эхлэлийн шугамаас доош"], ["above", "Эхлэлийн шугамаас дээш"]], v: "below" },
      { k: "cool", n: "Хөргөх ус", opts: [["low", "Доороос орж, дээрээс гарна"], ["high", "Дээрээс орж, доороос гарна"]], v: "low" },
      { k: "therm", n: "Термометрийн бөмбөлөг", opts: [["arm", "Салаа хоолойн түвшинд"], ["liquid", "Шингэнд дүрсэн"]], v: "arm" },
      { k: "follow", n: "Камер ажиллаж буй багаж руу шилжинэ", bool: true, v: true },
    ],
    actions: [{ k: "mag", n: MN.mag, icon: "zap" }, { k: "diss", n: MN.diss, icon: "drop" }, { k: "filter", n: MN.filter, icon: "drop" }, { k: "evap", n: MN.evap, icon: "fire" }, { k: "dist", n: MN.dist, icon: "fire" }, { k: "chrom", n: MN.chrom, icon: "play" }, { k: "weigh", n: "Жинлэх / дүгнэх", icon: "check", pri: true }],
    chart: { x: "Хугацаа, мин", y: "T, °C · мл", yr: [0, 110] },
    cols: ["Холимог", "Аргын дараалал", "Үр дүн", "Дүгнэлт"],
    view: { pos: [-0.2, 7.4, 14.6], target: [-0.3, 1.5, -0.3] },
    reset() { S = null; CL = crystalList(7); newMix(); X.result(null); },
    onParam, onAction: act,
    tick(dt, t) {
      K.run(dt); K.next(act); tickProc(dt, t);
      if (S.proc?.k !== "dist") { const f = S.flask; if (f && f.Tth > 20) { f.Tth += (20 - f.Tth) * Math.min(1, dt * 0.3); th.set(f.Tth); } }
      if (thermV !== X.p.therm) { thermV = X.p.therm; th.g.position.y = X.p.therm === "liquid" ? DFP[1] + 0.3 : ARMY - 0.05; }
    },
    read: () => { const m = M(), d = S.dishC, f = S.flask;
      const r = [["Холимог", MIX[m].n.split(" (")[0]], ["Хийсэн", S.log.length ? S.log.map((k) => MN[k].split(" ")[0]).join("→") : "—"]];
      if (S.proc?.k === "dist" || (f && S.rcvV > 0)) r.push(["Термометр", nf(f ? f.Tth : 20, 1), "°C"], ["Нэрмэл", nf(S.rcvV, 1), "мл"]);
      else if (d && d.kind !== "fes") r.push(["Шаазан аяганд", nf(d.V, 1), "мл"]);
      if (m === "ink") r.push(["Уусгагчийн зам", nf(S.chromY * 10, 0), "мм"]);
      return r; },
    busy: () => K.busy() || !!S.proc,
    snap: () => ({ seed: S.seed, st: S.st, log: S.log, b1: S.b1, filt: S.filt, dishC: S.dishC, rcvV: +S.rcvV.toFixed(2), chromY: S.chromY, chromOK: S.chromOK, ironRec: S.ironRec, sandRec: S.sandRec, done: S.done, fail: S.fail, lostV: S.lostV, dirty: !!S.flaskDirtyRun, wt: S.wt, flask: S.flask && { kind: S.flask.kind, V: S.flask.V, col: S.flask.col, op: S.flask.op, Tth: S.flask.Tth } }),
    load(s) { if (!s) return; K.clear(); Object.assign(S, s, { proc: null, flaskDirtyRun: !!s.dirty });
      const f0 = fresh(S.seed), m = M(); S.salt0 = f0.salt0; S.sand0 = f0.sand0; S.fe0 = f0.fe0; S.s0 = f0.s0; // анхны массууд seed-ээс гарна — хамтрагчтай ижил байх ёстой
      lp1.set(0); lp2.set(0); flb.set(0); drip.set(0); dripD.set(0); vapM.opacity = 0; steam.material.opacity = 0; pileM.emissiveIntensity = 0; resM.emissiveIntensity = 0; fun.setLiq(0);
      b1.g.position.set(...B1P); b1.g.rotation.set(0, 0, 0); b2.g.position.set(...B2P); b2.g.rotation.set(0, 0, 0); rod.position.set(0.18, 0.06, 0); rod.rotation.set(0, 0, -0.22); mag.position.set(...MAGP); mag.rotation.set(0, 0, 0); ironOn.visible = false;
      ironG.visible = S.st === "sep"; renderB1(); renderDish(); drawPaper(); b2.setLevel(c01((S.filt?.V || 0) / 120)); b2.setColor(m === "mud" ? "#e9eef3" : SALTSOL, 0.4); rcv.setLevel(c01(S.rcvV / 110));
      fun.res.visible = !!S.filt; if (S.filt) K.paint(fun.rm, m === "mud" ? MUD : m === "fes" ? "#a39f6a" : SAND); cj.setLevel(S.chromY > 0 ? (S.chromOK === false ? 0.28 : 0.06) : 0);
      prod.visible = !!S.wt; bal.show(S.wt ? S.wt.t : "0.00 г"); if (S.wt) K.paint(prodM, S.wt.c); if (!S.flask) { fl.setLevel(0); th.set(20); }
      if (S.flask) { fl.setLevel(S.flask.V / 140); fl.setColor(S.flask.col, S.flask.op); th.set(S.flask.Tth); } if (S.chromY > 0) { paper.position.y = 1.66 - 0.8; crod.position.y = 1.66; } sum(); },
  };
};

/* ======================= salt — саармагжуулж давс гарган авах, талсжуулах ======================= */
MODES.salt = (X, K) => {
  const T = X.T;
  // s20, s100 — 100 г усанд уусах усгүй давсны масс (г); rh — талстын ус / усгүй давс (массын харьцаа)
  const SALT = {
    nacl: { n: "Натрийн хлорид NaCl", f: "NaCl", word: "давсны хүчил + натрийн гидроксид → натрийн хлорид + ус", eq: "HCl + NaOH → NaCl + H₂O", Ma: 58.44, Mh: 58.44, rh: 0, s20: 35.9, s100: 39.2,
      col: "#f8fafc", kind: "cube", shape: "цагаан шоо (куб) талст", start: "NaOH 1.00 М — 25.0 мл + универсал индикатор", reag: "HCl 1.00 М (бюретка)", unit: "мл", nMax: 0.025 },
    cuso4: { n: "Зэсийн сульфат CuSO₄·5H₂O", f: "CuSO₄·5H₂O", word: "хүхрийн хүчил + зэс(II) исэл → зэсийн сульфат + ус", eq: "H₂SO₄ + CuO → CuSO₄ + H₂O", Ma: 159.6, Mh: 249.7, rh: 90.08 / 159.6, s20: 20.7, s100: 75.4,
      col: "#1d6fe0", kind: "tri", shape: "тод хөх, ташуу призм (триклин) талст", start: "H₂SO₄ 1.00 М — 25.0 мл", reag: "CuO (хар нунтаг)", unit: "г", Mr: 79.55, nMax: 0.025 },
    cacl2: { n: "Кальцийн хлорид CaCl₂·6H₂O", f: "CaCl₂·6H₂O", word: "кальцийн карбонат + давсны хүчил → кальцийн хлорид + ус + нүүрсхүчлийн хий", eq: "CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑", Ma: 110.98, Mh: 219.08, rh: 108.09 / 110.98, s20: 74.5, s100: 159,
      col: "#eef2f6", kind: "hex", shape: "өнгөгүй зүү хэлбэрийн талст (чийг татна)", start: "HCl 2.00 М — 25.0 мл", reag: "CaCO₃ (гантигийн жижиг хэсэг)", unit: "г", Mr: 100.09, nMax: 0.025 },
  };
  const SK = Object.keys(SALT);

  /* ---- 3D ---- */
  // титрлэлтийн хэсэг (NaCl)
  const tg = new T.Group(); X.g.add(tg);
  const sd = X.stand(5.0); sd.g.position.set(-4.4, 0, -0.6); tg.add(sd.g); X.tag(sd.g, "Штатив");
  const bur = X.vessel("burette", { r: 0.08, h: 3.6, color: "#eef6ff", op: 0.35, level: 0.9, marks: 50, every: 10, markLabels: (i) => 50 - i });
  sd.clamp(4.6, 1.1).add(bur.g); bur.g.position.y = -3.6; X.tag(bur.g, "Бюретка — HCl 1.00 М");
  const FX = -4.4 - 1.05 + 1.1, FZ = -0.6 - 0.55;
  const tile = X.box(1.2, 0.03, 1.2, "#ffffff", { r: 0.6 }); tile.position.set(FX, 0.22, FZ); tg.add(tile);
  const fk = X.vessel("flask", { r: 0.55, h: 1.15, color: "#5e2aa0", op: 0.7, level: 0.22 }); fk.g.position.set(FX, 0.25, FZ); tg.add(fk.g); X.tag(fk.g, "Конус колбо — NaOH + индикатор");
  // урвалын хэсэг (CuO, CaCO₃): тулгуур + тор + химийн аяга + дэн
  const rg = new T.Group(); X.g.add(rg); const RP = [-4.6, 0, -0.9];
  const tp1 = K.tripod(1.3, 0.45); tp1.g.position.set(...RP); rg.add(tp1.g); X.tag(tp1.g, "Гурван хөлт тулгуур, тор");
  const lp1 = K.lamp(); lp1.g.position.set(...RP); rg.add(lp1.g); lp1.cap.position.set(0.62, 0, 0.45); X.tag(lp1.g, "Спиртэн дэн");
  const rb = X.vessel("beaker", { r: 0.48, h: 1.05, color: "#eef6ff", op: 0.35, level: 0.32 }); rb.g.position.set(RP[0], tp1.topY, RP[2]); rg.add(rb.g); X.tag(rb.g, "Химийн аяга — хүчил");
  const exM = K.own("#1c1917", { r: 0.95 }), exPile = K.pile("#1c1917", 0.3, 0.35, exM); exPile.position.y = 0.05; exPile.visible = false; rb.g.add(exPile);
  const rbub = X.bubbles({ parent: rb.g, x: 0, z: 0, r: 0.3, y0: 0.08, y1: () => rb.y, size: 0.025, n: 40, speed: 1.2 });
  const rrod = X.cyl(0.024, 0.024, 1.5, X.glass(), { seg: 8 }); rrod.position.set(0.2, 0.05, 0.05); rrod.rotation.z = -0.25; rrod.renderOrder = 2; rb.g.add(rrod);
  const jarCu = K.jar("#1c1917", "CuO", { r: 0.3, h: 0.6 }), jarCa = K.jar("#e7e5e4", "CaCO₃", { r: 0.3, h: 0.6 });
  X.add(jarCu, -6.9, 0, 1.0); X.add(jarCa, -6.9, 0, 1.0); X.tag(jarCu, "Зэс(II) исэл CuO — хар нунтаг"); X.tag(jarCa, "Кальцийн карбонат CaCO₃ — гантиг");
  const spoon = K.spoon("#1c1917"), SPR = [-6.2, 0.05, 1.7]; X.add(spoon.g, ...SPR, 0.4); X.tag(spoon.g, "Шпатель");
  const acid = X.bottle({ h: 0.9, r: 0.28, amber: false, label: "H₂SO₄" }); X.add(acid, -6.9, 0, -0.4); X.tag(acid, "Хүхрийн хүчил H₂SO₄ 1.00 М");
  const acid2 = X.bottle({ h: 0.9, r: 0.28, amber: false, label: "HCl" }); X.add(acid2, -6.9, 0, -0.4); X.tag(acid2, "Давсны хүчил HCl 2.00 М");
  // pH метр
  const phm = X.device({ w: 1.3, h: 0.75, d: 0.9, screen: { w: 1.0, h: 0.32, y: 0.48, px: 300 }, label: "pH" }); X.add(phm.g, -2.7, 0, 0.9, -0.3); X.tag(phm.g, "pH метр");
  const pel = new T.Group(); const pe1 = X.cyl(0.04, 0.04, 1.3, "#e5e7eb", { r: 0.3, seg: 10 }); pel.add(pe1); const pe2 = X.cyl(0.05, 0.05, 0.12, "#111827"); pe2.position.y = 1.3; pel.add(pe2); X.g.add(pel); X.tag(pel, "pH-ийн электрод");
  // шүүх хэсэг
  const s2 = X.stand(3.4); X.add(s2.g, -0.6, 0, -1.3); X.tag(s2.g, "Штатив");
  const fa = s2.clamp(1.85, 1.05); const fun = K.funnel(0.38); fa.add(fun.g); X.tag(fun.g, "Юүлүүр (шүүлтүүрийн цаастай)");
  const fr = new T.Mesh(new T.TorusGeometry(0.2, 0.025, 6, 24), X.mat("#475569", { m: 0.6 })); fr.rotation.x = Math.PI / 2; fr.position.y = 0.2; fa.add(fr);
  const B2P = [-0.6, 0.22, -1.85];
  const b2 = X.vessel("beaker", { r: 0.42, h: 0.95, color: "#eef6ff", op: 0.35, level: 0 }); X.add(b2.g, ...B2P); X.tag(b2.g, "Шүүгдэс (давсны уусмал)");
  // ууршуулах хэсэг
  const EP = [2.6, 0, -1.4];
  const tp2 = K.tripod(1.3, 0.42); X.add(tp2.g, ...EP); X.tag(tp2.g, "Гурван хөлт тулгуур, тор");
  const lp2 = K.lamp(); X.add(lp2.g, ...EP); lp2.cap.position.set(0.62, 0, 0.45); X.tag(lp2.g, "Спиртэн дэн");
  const dish = K.dish(0.5); X.add(dish.g, EP[0], tp2.topY, EP[2]); X.tag(dish.g, "Шаазан аяга — ууршуулах, талсжуулах");
  const crysA = { cube: K.crystals(60, "cube", "#f8fafc"), tri: K.crystals(60, "tri", "#1d6fe0"), hex: K.crystals(60, "hex", "#eef2f6") };
  Object.values(crysA).forEach((c) => dish.g.add(c.mesh));
  const crustM = K.own("#ffffff", { r: 0.95 }), crust = X.cyl(0.36, 0.36, 0.02, crustM, { seg: 28 }); crust.position.y = 0.04; crust.visible = false; dish.g.add(crust);
  const steam = new T.Mesh(new T.SphereGeometry(1, 12, 8), new T.MeshBasicMaterial({ color: X.col("#ffffff"), transparent: true, opacity: 0, depthWrite: false })); steam.scale.set(0.38, 0.28, 0.38); steam.position.y = 0.48; dish.g.add(steam);
  const grod = X.cyl(0.022, 0.022, 1.3, X.glass(), { seg: 8 }); grod.renderOrder = 2; grod.rotation.z = Math.PI / 2 - 0.08; const GRR = [EP[0] + 1.45, 0.06, EP[2] + 1.1]; X.add(grod, ...GRR); X.tag(grod, "Шилэн савх — талсжих цэгийг шалгах");
  const rodTip = X.sphere(0.04, "#ffffff", { seg: 8 }); rodTip.visible = false; grod.add(rodTip); rodTip.position.y = 0.02;
  // жин
  const bal = K.balance(); X.add(bal.g, 5.6, 0, 1.3); X.tag(bal.g, "Электрон жин (0.01 г)");
  const wgl = K.watch(0.5); X.add(wgl, 5.6, bal.panY, 1.3);
  const prM = K.own("#f8fafc", { r: 0.6 }), prPile = K.pile("#ffffff", 0.3, 0.35, prM); prPile.position.set(5.6, bal.panY + 0.03, 1.3); prPile.visible = false; X.g.add(prPile);
  // талстын томруулсан харагдац
  const ov = X.overlay({ title: "Талст (томруулсан, ×10)", w: 250, h: 190, hidden: true });
  const lb = X.label("", [-4.4, 2.4, -0.9]);

  /* ---- загвар ---- */
  let S = null;
  const SP = () => SALT[X.p.salt];
  const fresh = () => ({ add: 0, nX: 0, und: 0, Tr: 20, warm: false, V: 25, pts: [], filtered: false, filt: null, dishW: 0, dishA: 0, dishExtra: 0, dishImp: null, heating: false, heatT: 0, dryHot: false, spat: 0, crHot: false, cooled: false, cryst: null, weighed: null, rodPos: false, proc: null, seed: (Math.random() * 1e9) | 0, rcount: 0, done: {} });
  // pH — хүчтэй хүчил/шүлтийн яг тооцоо (Kw = 1e-14)
  const pH = () => X.clamp(pH0(), 0, 14);
  function pH0() {
    const s = X.p.salt, Vl = S.V / 1000;
    if (s === "nacl") { const nH = S.add * 0.001, x = (nH - 0.025) / Vl, h = (x + Math.sqrt(x * x + 4e-14)) / 2; return -Math.log10(h); }
    const nA = s === "cuso4" ? 2 * (0.025 - S.nX) : 0.05 - 2 * S.nX; // H⁺ үлдэгдэл
    if (nA > 1e-5) return -Math.log10(nA / Vl);
    return s === "cuso4" ? 4.1 : 5.9; // Cu²⁺-ийн гидролиз / ууссан CO₂
  }
  const prodN = () => X.p.salt === "nacl" ? Math.min(S.add * 0.001, 0.025) : S.nX; // давсны моль
  const theo = () => 0.025 * SP().Mh; // бүрэн саармагжсан үеийн гарц (г, талстаар) — дүрслэлийн масштаб
  // хязгаарлагч урвалж ба түүнээр тооцсон онолын гарц: {n, who}
  function lim0() { const s = X.p.salt;
    if (s === "nacl") { const nH = S.add * 0.001; return nH < 0.025 ? { n: nH, who: "HCl" } : { n: 0.025, who: "NaOH" }; }
    const nS = (S.addM || 0) / SP().Mr; return nS < 0.025 ? { n: nS, who: s === "cuso4" ? "CuO" : "CaCO₃" } : { n: 0.025, who: s === "cuso4" ? "H₂SO₄" : "HCl" }; }
  // Талсжуулалт. W — аяган дахь ус (г ≈ мл), m — ууссан усгүй давс (г). 20 °C хүртэл хөргөхөд уусмалд x г давс үлдэнэ:
  // x = s20·(W − rh·(m − x))/100 (талст өөртөө rh·(m − x) г ус авна) → x = s20·(W − rh·m)/(100 − s20·rh).
  // → {mc: талстын масс (талстын устай), f: давсны талсжсан хэсэг 0…1}
  function crys20(W, m) {
    const sp = SP(), rh = sp.rh; if (!(m > 0)) return { mc: 0, f: 0 };
    if (!rh && W <= 1) return { mc: m, f: 1 }; // NaCl: үлдсэн бага усыг аяганы үлдэгдэл дулаан ууршуулна
    if (W < rh * m) return { mc: m + W, f: 1 }; // талстын усанд ч хүрэлцэхгүй — хэт ууршуулсан
    const x = c01(sp.s20 * (W - rh * m) / (100 - sp.s20 * rh) / m) * m; return { mc: (m - x) * (1 + rh), f: (m - x) / m };
  }
  // усны босго (мл): hot — буцалж буй уусмал ханана; over — үүнээс бага бол хэт ууршуулсан (талстын устай давсанд);
  // rod — хөргөхөд давсны тал нь талсжина («талсжих цэг»: савхан дээрх дусал хөрөхөд талст үүснэ)
  let LM = { a: -1, s: "" };
  function lim() {
    if (LM.a !== S.dishA || LM.s !== X.p.salt) { const sp = SP(), m = S.dishA, hot = 100 * m / sp.s100;
      LM = { a: m, s: X.p.salt, hot, over: sp.rh > 0 ? Math.max(hot, sp.rh * m) : 0, rod: sp.rh * m + 0.5 * m * (100 - sp.s20 * sp.rh) / sp.s20, cr: sp.rh > 0 ? Math.max(hot, sp.rh * m) : hot }; }
    return LM;
  }
  function solCol() {
    const s = X.p.salt;
    if (s === "nacl") return S.filtered ? "#eef6ff" : tabC(UNI, pH());
    if (s === "cuso4") return mix("#eef6ff", "#1e6fd9", c01(S.nX / 0.025) * 0.85);
    return "#eef6ff";
  }
  function render() {
    const s = X.p.salt, sp = SP();
    fk.setLevel(c01(S.V / 120)); fk.setColor(solCol(), 0.7); bur.setLevel(c01(1 - S.add / 50)); // хуваарь 0 (дээр) … 50 мл (доор): заалт = нэмсэн HCl
    rb.setLevel(c01(S.V / 90)); rb.setColor(solCol(), s === "cuso4" ? 0.75 : 0.35);
    exPile.visible = s !== "nacl" && S.und > 0.01 && !S.filtered; if (exPile.visible) { K.paint(exM, s === "cuso4" ? "#1c1917" : "#e7e5e4"); const k = 0.18 + 0.22 * c01(S.und / 1.5); exPile.scale.set(k, k * 0.4, k); }
    if (S.filtered && S.filt?.V > 0.5) { b2.setLevel(c01(S.filt.V / 70)); b2.setColor(S.filt.col, X.p.salt === "cuso4" ? 0.7 : 0.35); } else b2.setLevel(0);
    const ph = pH(), phs = S.filtered && !S.filt?.V ? "—" : nf(ph, 2); if (phm.scr && phs !== S.phs) { S.phs = phs; phm.scr.set(phs); }
    const ep = s === "nacl" ? [FX, 0.35, FZ] : [RP[0] + 0.18, tp1.topY + 0.1, RP[2]]; pel.position.set(...ep); pe1.visible = pe2.visible = pel.visible = !S.filtered && s !== "nacl";
    const acidLeft = 0.025 - S.nX > 1e-5, rn = s === "cuso4" ? "CuO" : "CaCO₃";
    K.lab(lb, s === "nacl" ? `pH ${nf(ph, 1)} · ${uniName(ph)}` : S.und > 0.01 ? (acidLeft ? `уусаагүй ${rn} ${nf(S.und, 2)} г · pH ${nf(ph, 1)}` : `илүүдэл ${rn} ${nf(S.und, 2)} г — урвал дууссан`) : `pH ${nf(ph, 1)}`);
    lb.pos = s === "nacl" ? [FX, 1.75, FZ] : [RP[0], tp1.topY + 1.35, RP[2]]; lb.show(!S.filtered);
    renderDish();
  }
  function renderDish() {
    const sp = SP(); dish.set(c01(S.dishW / 50), S.dishImp === "acid" ? "#dbeafe" : X.p.salt === "cuso4" ? mix("#cfe4ff", "#1e6fd9", c01(0.4 + 0.6 * S.dishA / 4)) : "#eef6ff", X.p.salt === "cuso4" ? 0.8 : 0.45);
    Object.entries(crysA).forEach(([k, c]) => { if (k !== sp.kind) c.place([]); });
    const c = crysA[sp.kind]; K.paint(c.mt, S.dryHot && X.p.salt === "cuso4" ? "#f1f5f9" : S.dishImp === "ind" ? "#a3d9a5" : sp.col);
    let n = 0, big = 1;
    if (S.cryst) { n = Math.round(60 * c01(S.cryst.m / theo())); big = S.cryst.big ? 1.6 : 0.8; }
    else if (S.crHot) { n = Math.round(30 * c01(1 - S.dishW / Math.max(0.1, lim().cr))); big = 0.7; }
    c.place(CL.slice(0, n).map(([x, y, z, sc, ry]) => [x, y, z, sc * big, ry]));
    crust.visible = (S.dryHot || (S.cryst && !S.cryst.big)) && n > 0; if (crust.visible) K.paint(crustM, S.dryHot && X.p.salt === "cuso4" ? "#f1f5f9" : sp.col);
  }
  let CL = null;
  function drawCrystal() {
    const c = ov.ctx, W = ov.W, H = ov.H, sp = SP(), cr = S.cryst; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    if (!cr) return; const r = rng(S.seed + 21), anh = S.dryHot && sp.rh > 0;
    const col = anh && X.p.salt === "cuso4" ? "#f1f5f9" : S.dishImp === "ind" ? "#a3d9a5" : sp.col, n = cr.big ? 7 : 26, sz = cr.big ? 28 : 9;
    c.lineWidth = 1.5;
    for (let i = 0; i < n; i++) { const x = 20 + r() * (W - 40), y = 20 + r() * (H - 46), s = sz * (0.6 + r() * 0.7), a = r() * 3;
      c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = col; c.strokeStyle = "rgba(255,255,255,.75)"; c.globalAlpha = 0.9;
      if (anh) { c.beginPath(); c.arc(0, 0, s * 0.35, 0, 7); c.fill(); }
      else if (sp.kind === "cube") { c.fillRect(-s / 2, -s / 2, s, s); c.strokeRect(-s / 2, -s / 2, s, s); c.globalAlpha = 0.45; c.fillStyle = "#94a3b8"; c.beginPath(); c.moveTo(-s / 2, -s / 2); c.lineTo(-s / 2 + s * 0.3, -s / 2 - s * 0.3); c.lineTo(s / 2 + s * 0.3, -s / 2 - s * 0.3); c.lineTo(s / 2, -s / 2); c.fill(); }
      else if (sp.kind === "tri") { c.beginPath(); c.moveTo(-s * 0.7, s * 0.4); c.lineTo(-s * 0.3, -s * 0.45); c.lineTo(s * 0.75, -s * 0.45); c.lineTo(s * 0.35, s * 0.4); c.closePath(); c.fill(); c.stroke(); }
      else { c.fillRect(-s * 1.1, -s * 0.12, s * 2.2, s * 0.24); c.strokeRect(-s * 1.1, -s * 0.12, s * 2.2, s * 0.24); }
      c.restore(); }
    c.globalAlpha = 1; c.fillStyle = "rgba(15,23,42,.8)"; c.fillRect(0, H - 22, W, 22); c.fillStyle = "#fde68a"; c.font = "700 11.5px Manrope, system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    const cap = anh ? (X.p.salt === "cuso4" ? "цагаан нунтаг — усгүй CuSO₄" : "усгүй давс — цагаан нунтаг") : `${sp.shape}${cr.big ? "" : " (жижиг)"}`;
    let fs = 11.5; while (fs > 8 && c.measureText(cap).width > W - 12) { fs -= 0.5; c.font = `700 ${fs}px Manrope, system-ui, sans-serif`; } c.fillText(cap, W / 2, H - 11);
  }
  // юүлэх хөдөлгөөний үеэр сав X.g рүү түр шилждэг — дараалал тасалдвал (давс солих, хамтрагчийн төлөв) байранд нь буцаана
  const HOME = [fk.g, rb.g, b2.g, spoon.g].map((o) => ({ o, par: o.parent, p: o.position.clone(), r: o.rotation.clone() }));
  function homeVessels() { HOME.forEach((h) => { if (h.o.parent !== h.par) { h.o.parent.remove(h.o); h.par.add(h.o); } h.o.position.copy(h.p); h.o.rotation.copy(h.r); }); spoon.empty(); }
  const VIEWS = { react: [[-2.4, 4.6, 7.6], [-4.2, 1.5, -0.7]], filter: [[0.8, 4.6, 6.6], [-0.6, 1.5, -1.4]], evap: [[1.2, 4.6, 6.2], [2.6, 1.3, -1.2]], weigh: [[5.0, 4.4, 8.4], [4.4, 0.8, 0.5]], all: [[0.2, 7.0, 13.8], [0, 1.5, -0.3]] };
  // X.look (X.view биш): харах цэг, зайг л шилжүүлнэ — «анхны харагдац» товч үргэлж бүх тавцанг харуулна
  const focus = (k) => { if (!X.p.follow) return; const [p, t] = VIEWS[k]; X.look(t, Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2])); };
  function newSalt() {
    K.clear(); homeVessels(); const keep = S ? S.done : {}; S = fresh(); S.done = keep; const s = X.p.salt;
    S.V = 25;
    lp1.set(0); lp2.set(0); rbub.set(0); steam.material.opacity = 0; fun.setLiq(0); fun.res.visible = false; prPile.visible = false; bal.show("0.00 г"); rodTip.visible = false; grod.position.set(...GRR); grod.rotation.set(0, 0, Math.PI / 2 - 0.08);
    K.vis(tg, s === "nacl"); K.vis(rg, s !== "nacl"); K.vis(jarCu, s === "cuso4"); K.vis(jarCa, s === "cacl2"); K.vis(acid, s === "cuso4"); K.vis(acid2, s === "cacl2"); ov.show(false); X.plotClear();
    X.chartCfg({ x: s === "nacl" ? "Нэмсэн HCl, мл" : `Нэмсэн ${s === "cuso4" ? "CuO" : "CaCO₃"}, г`, y: "pH", type: "both", xr: s === "nacl" ? [0, 40] : [0, s === "cuso4" ? 3 : 4], yr: [0, 14], lines: [{ y: 7, n: "саармаг", c: "#16a34a" }], series: [{ n: "pH", c: "#7c3aed" }] });
    S.pts = [[0, +pH().toFixed(2)]]; X.plotSet(0, S.pts);
    K.show(s === "nacl" ? ["salt", "dv", "follow"] : ["salt", "dm", "follow"], s === "cuso4" ? ["add", "warm", "filter", "evap", "rod", "cool", "weigh"] : ["add", "filter", "evap", "rod", "cool", "weigh"]);
    const sp = SP(); K.ui(`<p style="margin:0 0 4px"><b>${sp.n}</b></p><p style="margin:0 0 4px">${sp.word}</p><p style="margin:0;font-weight:800">${sp.eq}</p><p style="margin:4px 0 0;color:#64748b">Эхлэл: ${sp.start}; урвалж: ${sp.reag}.</p>`);
    render(); X.step(0);
  }
  function addR() {
    const s = X.p.salt;
    if (S.filtered) return X.note("Уусмалыг аль хэдийн шүүсэн — урвалж нэмэх шаардлагагүй", true);
    focus("react");
    if (s === "nacl") {
      const dv = +X.p.dv; if (S.add + dv > 50) return X.note("Бюретка хоосорлоо", true);
      for (let i = 0; i < Math.min(5, Math.ceil(dv / 0.5)); i++) K.wait(0.12, () => X.drop([FX, 1.55, FZ], 0.25 + fk.level * 1.0, "#eef6ff"));
      K.wait(0.35, () => { S.add = +(S.add + dv).toFixed(2); S.V = 25 + S.add; const ph = pH(); S.pts.push([S.add, +ph.toFixed(2)]); X.plot(0, S.add, +ph.toFixed(2)); X.step(1);
        X.row([SP().f, `+${nf(dv, 1)} мл HCl (нийт ${nf(S.add, 1)} мл)`, `pH ${nf(ph, 2)}`, `${uniName(ph)} — ${ph > 7.5 ? "шүлтлэг" : ph < 6.5 ? "хүчиллэг (илүүдэл HCl)" : "саармаг ✓"}`]);
        if (ph >= 6.5 && ph <= 7.5) { X.note("Индикатор ногоон боллоо — саармагжих цэг ✓"); X.step(2); }
        else if (ph < 6.5 && S.pts.length > 1 && S.pts[S.pts.length - 2][1] > 7.5) X.note("Саармагжих цэгийг давлаа — HCl илүүдэлтэй. Дараагийн удаа ойртоход дуслаар нэмнэ", true);
        render(); });
      return;
    }
    const dm = +X.p.dm;
    K.hop(spoon.g, [-6.9, 0.7, 1.0], 1.2, 0.5, () => spoon.fill(s === "cuso4" ? "#1c1917" : "#e7e5e4"));
    K.hop(spoon.g, [RP[0] + 0.1, tp1.topY + 1.25, RP[2]], 2.6, 0.8); K.turn(spoon.g, "x", 0.9, 0.3, () => { spoon.empty(); S.und += dm; S.addM = +((S.addM || 0) + dm).toFixed(2); render(); });
    K.turn(spoon.g, "x", 0, 0.2); K.hop(spoon.g, SPR, 2.6, 0.7, () => { X.step(1); S.lastAddT = 0; S.recPending = true; });
  }
  function filter() {
    const s = X.p.salt;
    if (S.filtered) return X.note("Аль хэдийн шүүсэн");
    if (s !== "nacl" && S.nX < 0.002) return X.note("Урвал хараахан явагдаагүй — эхлээд урвалж нэмнэ", true);
    if (s === "nacl" && S.add < 1) return X.note("Эхлээд саармагжуулна", true);
    focus("filter");
    const src = s === "nacl" ? fk.g : rb.g, p0 = src.position.clone(), r0 = src.rotation.clone(), tgt = [-0.6, 1.85 + 0.5, -1.85];
    const parent = s === "nacl" ? tg : rg; const wp = new T.Vector3(); src.getWorldPosition(wp); parent.remove(src); X.g.add(src); src.position.copy(wp);
    K.hop(src, [tgt[0], tgt[1], tgt[2] + 0.95], tgt[1] + 0.8, 0.7); K.turn(src, "x", -1.2, 0.5);
    const V0 = S.V; K.seq(1.4, (e) => { const lv = c01(V0 * (1 - e) / (s === "nacl" ? 120 : 90)); (s === "nacl" ? fk : rb).setLevel(lv); fun.setLiq(0.85 * Math.sin(Math.PI * Math.min(1, e * 1.2))); if (e > 0.3 && (S.und > 0.01 || s === "nacl")) { fun.res.visible = true; K.paint(fun.rm, s === "nacl" ? "#1f2937" : s === "cuso4" ? "#1c1917" : "#e7e5e4"); } });
    K.turn(src, "x", 0, 0.45); K.hop(src, [wp.x, wp.y, wp.z], tgt[1] + 0.8, 0.7, () => { X.g.remove(src); parent.add(src); src.position.copy(p0); src.rotation.copy(r0); });
    K.seq(1.2, (e) => { fun.setLiq(0.45 * (1 - e)); }, () => {
      fun.setLiq(0); S.filtered = true;
      S.filt = { V: S.V * 0.95, col: s === "nacl" ? "#eef6ff" : solCol(), acid: s === "cuso4" ? Math.max(0, 0.025 - S.nX) : 0, base: s === "nacl" ? Math.max(0, 0.025 - S.add * 0.001) : 0, n: prodN() * 0.95, exc: 0 };
      if (s === "nacl") X.note("Идэвхжүүлсэн нүүрсээр индикаторыг шингээж шүүлээ — өнгөгүй NaCl уусмал ✓");
      else if (S.und > 0.01) X.note(`Илүүдэл ${s === "cuso4" ? "CuO" : "CaCO₃"} (${nf(S.und, 2)} г) шүүлтүүрт үлдэж, тунгалаг ${s === "cuso4" ? "хөх" : "өнгөгүй"} шүүгдэс гарлаа ✓`);
      else X.note("⚠ Илүүдэл урвалж байгаагүй — шүүгдэст урвалд ороогүй хүчил үлдсэн байна!", true);
      X.step(3); render();
    });
  }
  function evapToggle() {
    if (S.heating) { S.heating = false; lp2.set(0); X.note(`Халаалтыг зогсоолоо. Аяганд ${nf(S.dishW, 1)} мл ус үлдсэн.`); return; }
    if (S.cooled) return X.note("Талсжуулалт дууссан — «Талст жинлэх» дарна", true);
    if (S.dishW <= 0.05 && S.dishA > 0) return X.note("Аяганд ус үлдээгүй", true);
    focus("evap");
    if (S.dishA <= 0) {
      const s = X.p.salt;
      if (s === "nacl" ? S.add < 1 : S.nX < 0.002) return X.note(s === "cuso4" && S.und > 0.05 ? "Урвал бараг явагдаагүй байна — CuO хүйтэн хүчилд маш удаан уусна, бүлээцүүлнэ" : "Ууршуулах давсны уусмал алга — эхлээд урвал явуулна", true);
      if (!S.filtered) {
        S.dishImp = s === "nacl" ? "ind" : S.und > 0.01 ? "solid" : null;
        if (S.dishImp) X.note(s === "nacl" ? "⚠ Шүүгээгүй — индикатор давсыг будна" : `⚠ Шүүгээгүй — илүүдэл ${s === "cuso4" ? "CuO" : "CaCO₃"} давсанд холилдоно`, true);
        S.filt = { V: S.V, col: solCol(), acid: s === "cuso4" ? Math.max(0, 0.025 - S.nX) : 0, base: s === "nacl" ? Math.max(0, 0.025 - S.add * 0.001) : 0, n: prodN(), exc: S.und }; S.filtered = true; S.direct = true;
      }
      const f = S.filt, from = S.direct ? (s === "nacl" ? fk : rb) : b2, src = from.g, wp = new T.Vector3(); src.getWorldPosition(wp); const par = src.parent, p0 = src.position.clone(); par.remove(src); X.g.add(src); src.position.copy(wp);
      const tgt = [EP[0], tp2.topY + 0.36, EP[2]], V0 = f.V;
      K.hop(src, [tgt[0], tgt[1], tgt[2] + 0.95], tgt[1] + 0.8, 0.7); K.turn(src, "x", -1.2, 0.5);
      K.seq(1.2, (e) => { from.setLevel(c01(V0 * (1 - e) / 90)); S.dishW = Math.min(50, V0) * e; S.dishA = f.n * SP().Ma; renderDish(); });
      K.turn(src, "x", 0, 0.45); K.hop(src, [wp.x, wp.y, wp.z], tgt[1] + 0.8, 0.7, () => { X.g.remove(src); par.add(src); src.position.copy(p0); f.V = 0; render(); });
      K.wait(0.1, () => { S.dishW = Math.min(50, V0); S.dishExtra = f.exc; if (f.acid > 0.0005) S.dishImp = "acid"; startHeat(); });
      return;
    }
    startHeat();
  }
  function startHeat() { S.heating = true; lp2.set(1); X.step(4); X.note("Ууршуулж байна — талсжих цэгийг шилэн савхаар шалгана"); }
  function rodTest() {
    if (S.dishA <= 0) return X.note("Аяганд уусмал алга", true);
    focus("evap");
    if (S.dryHot) return X.note("Аяга аль хэдийн хуурай болсон — «Хөргөж талсжуулах» дарна", true);
    // савхыг дүрэх агшин дахь усны хэмжээгээр дүгнэнэ (халаалт үргэлжилж байгаа тул)
    const sp = SP(), m = S.dishA; let W = S.dishW, pos = false, over = false, hotSat = false, dry = false;
    const rUp = [EP[0] + 0.12, tp2.topY + 0.95, EP[2]], rDip = [EP[0] + 0.12, tp2.topY + 0.09, EP[2]];
    K.hop(grod, rUp, tp2.topY + 1.5, 0.5); K.turn(grod, "z", 0.3, 0.25); K.hop(grod, rDip, 0, 0.3); K.wait(0.25, () => {
      W = S.dishW; const L = lim(); dry = S.dryHot || W <= 0.02; pos = !dry && crys20(W, m).f >= 0.5; over = !dry && sp.rh > 0 && W < L.over; hotSat = W < L.hot; rodTip.visible = pos; K.paint(rodTip.material, sp.col); });
    K.hop(grod, rUp, 0, 0.3); K.turn(grod, "z", Math.PI / 2 - 0.08, 0.25); K.hop(grod, GRR, tp2.topY + 1.5, 0.5, () => {
      S.rodPos = pos;
      const msg = dry ? "Аяга хуурайшчихжээ — савхаар шалгах уусмал үлдсэнгүй" : over ? "Савхан дээр тэр дороо зузаан хальс тогтлоо — хэт ууршуулсан байна! Халаалтыг нэн даруй зогсооно." :
        pos ? "Савхан дээрх дусал хөрөхөд талст үүслээ — талсжих цэгт хүрсэн ✓ Халаалтыг зогсоож хөргөнө." + (sp.rh ? "" : " (NaCl-ийн үлдсэн бага усыг аяганы үлдэгдэл дулаан ууршуулна)") :
        !sp.rh && hotSat ? "Уусмал ханаж талст гарч эхэлсэн. Гэхдээ NaCl-ийн уусах чанар температураас бараг хамаардаггүй тул одоо хөргөвөл бага талст гарна — ихэнх усыг ууршуулаад, хуурайшихын өмнөхөн зогсооно." :
        "Савхан дээр талст үүссэнгүй — уусмал ханаагүй, үргэлжлүүлэн ууршуулна";
      X.note(msg, !pos || over);
      X.row([sp.f, "шилэн савхаар шалгав", `аяганд ${nf(W, 1)} мл ус`, dry ? "✗ хуурайшсан" : over ? "✗ хэт ууршуулсан" : pos ? "талсжих цэг ✓" : !sp.rh && hotSat ? "ханасан — үргэлжлүүлэн ууршуулна" : "ханаагүй"]); if (pos && !over) X.step(5); });
  }
  function cool() {
    if (S.heating) return X.note("Эхлээд халаалтыг зогсооно («Ууршуулах / зогсоох»)", true);
    if (S.dishA <= 0) return X.note("Аяганд уусмал алга", true);
    if (S.cooled) return X.note("Аль хэдийн талсжсан");
    focus("evap");
    const sp = SP(), m = S.dishA, W = S.dishW;
    let mc, big, over = false, f = 1;
    if (S.dryHot) { mc = m * (1 - S.spat); big = false; over = sp.rh > 0; }
    else { const c = crys20(W, m); f = c.f; mc = c.mc * (1 - S.spat); over = sp.rh > 0 && W < lim().over; big = !over && mc > 0; }
    const tot = mc + (S.dishExtra || 0), few = mc < 0.05 * theo();
    K.seq(2.5, (e) => { S.cryst = { m: mc * e, big, over, tot: tot * e }; renderDish(); }, () => { S.cryst = { m: mc, big, over, tot }; S.cooled = true; renderDish(); drawCrystal(); ov.show(true); if (!few && big) X.step(5);
      X.note(few ? "Хөргөхөд талст бараг гарсангүй — уусмал хэт шингэн байсан (талсжих цэг хүртэл ууршуулаагүй). Давс уусмалдаа үлдлээ." :
        big ? `Хөргөхөд том талст ургалаа ✓ — ${sp.shape}` + (f < 0.5 ? " Гэхдээ цөөн — давсны ихэнх нь уусмалдаа үлдлээ (арай илүү ууршуулах байсан)." : "") :
        S.dryHot ? "Хуурай болтол халаасан тул том талст ургасангүй — жижиг ширхэгтэй давс үлдлээ" : "Талст жижиг, хальс хэлбэртэй — хэт их ууршуулсан", few || !big); });
  }
  function weigh() {
    if (!S.cooled) return X.note("Эхлээд хөргөж талсжуулна", true);
    if (S.weighed) return X.note(`Талстыг аль хэдийн жинлэсэн: ${nf(S.weighed, 2)} г. Дахин туршихдаа давсаа дахин сонгоно (эсвэл «Эхнээс»).`);
    focus("weigh");
    // жингийн заалт: шүүлтүүр, саванд наалдсан бага зэргийн алдагдал (0.5–2 %) — гарц онолынхоос хэзээ ч хэтрэхгүй
    const sp = SP(), LR = lim0(), th = Math.max(1e-6, LR.n * sp.Mh), r = rng(S.seed + 5)(), kw = 0.98 + 0.015 * r, m = S.cryst.tot * kw, pct = 100 * S.cryst.m * kw / th;
    let pur = 100, why = "";
    if (S.dishExtra > 0.01) { pur = 100 * S.cryst.m / Math.max(1e-6, S.cryst.m + S.dishExtra); why = `илүүдэл ${X.p.salt === "cuso4" ? "CuO" : "CaCO₃"} холилдсон`; }
    if (S.dishImp === "ind") { pur = Math.min(pur, 98); why = "индикатороор будагдсан"; }
    if (S.dishImp === "acid") { pur = Math.min(pur, 85); why = "урвалд ороогүй хүчил үлдсэн"; }
    if (X.p.salt === "nacl" && S.filt?.base > 0.0003) { const mb = S.filt.base * 40; pur = Math.min(pur, 100 * S.cryst.m / (S.cryst.m + mb)); why = "саармагжуулаагүй NaOH үлдсэн"; }
    if (S.dryHot && sp.rh > 0) { why = why || "талстын ус алдагдсан (усгүй давс)"; }
    else if (S.cryst.over) why = why || "хэт ууршуулсан — талст жижиг, талстын ус дутуу";
    prPile.visible = true; K.paint(prM, S.dryHot && X.p.salt === "cuso4" ? "#f1f5f9" : S.dishImp === "ind" ? "#a3d9a5" : sp.col); const k = 0.18 + 0.2 * c01(m / th); prPile.scale.set(k, k * 0.4, k); bal.show(`${nf(m, 2)} г`);
    X.row([sp.f, `онолын ${nf(th, 2)} г`, `бодит ${nf(m, 2)} г`, `гарц ${nf(pct, 0)} %${why ? " · ✗ " + why : " ✓"}`]);
    S.done[X.p.salt] = { m, pct, pur, why, big: S.cryst.big, th }; S.weighed = m; X.step(6);
    const parts = Object.entries(S.done).map(([k, d]) => `<b>${SALT[k].f}:</b> ${nf(d.m, 2)} г / онолын ${nf(d.th || 0.025 * SALT[k].Mh, 2)} г — гарц ${nf(d.pct, 0)} %${d.why ? ` (${d.why})` : d.big ? ", том талст" : ""}`);
    X.result(parts.join("<br>") + `<br><b>${sp.eq}</b>. Хязгаарлагч урвалж — ${LR.who}: онолын гарц = n·M = ${nf(LR.n, 4)} моль × ${nf(sp.Mh, 1)} г/моль = ${nf(th, 2)} г. Бодит гарц бага байдаг шалтгаан: эх уусмалд үлдсэн давс (хүйтэн усанд ч уусна), шүүлтүүр, саванд наалдсан, үсэрч алдагдсан хэсэг.`);
  }
  function act(k, down) {
    if (down === false) return;
    if (k === "warm") { if (X.p.salt !== "cuso4") return; S.warm = !S.warm; lp1.set(S.warm ? 1 : 0); X.note(S.warm ? "Хүчлийг 60–70 °C хүртэл бүлээцүүлж байна — CuO хурдан урвалд орно" : "Халаалтыг зогсоолоо"); return; }
    if (k === "evap" && S.heating) return evapToggle();
    if (K.defer(k)) return;
    ({ add: addR, filter, evap: evapToggle, rod: rodTest, cool, weigh })[k]?.();
  }
  function onParam(k) { if (k === "salt") { newSalt(); X.view(...VIEWS.all); } else if (k === "follow" && !X.p.follow) X.view(...VIEWS.all); }

  return {
    title: "Саармагжих урвалаар давс гарган авч талсжуулах",
    goal: "Хүчлийг шүлт, суурилаг исэл эсвэл карбонаттай саармагжуулж (индикатор, pH-аар саармагжих цэгийг тогтоож), илүүдэл урвалжийг шүүж, уусмалыг талсжих цэг хүртэл ууршуулан хөргөж талст гарган авах; онолын ба бодит гарцыг харьцуулах.",
    kit: ["Бюретка, штатив, конус колбо, цагаан хавтан", "NaOH 1.00 М, HCl 1.00 М ба 2.00 М, H₂SO₄ 1.00 М, универсал индикатор", "CuO нунтаг, CaCO₃ (гантиг), шпатель", "Химийн аяга, гурван хөлт тулгуур, тор, спиртэн дэн 2", "Юүлүүр, шүүлтүүрийн цаас, идэвхжүүлсэн нүүрс", "Шаазан аяга, шилэн савх, электрон жин, pH метр"],
    theory: "<p><b>Давс гарган авах аргууд</b> — хүчлийг шүлт, суурилаг исэл эсвэл карбонатаар саармагжуулна:</p><ul><li>хүчил + шүлт → давс + ус: <b>HCl + NaOH → NaCl + H₂O</b> — хоёулаа уусмал тул <b>индикатороор</b> саармагжих цэгийг (pH 7) олно.</li><li>хүчил + суурилаг исэл → давс + ус: <b>H₂SO₄ + CuO → CuSO₄ + H₂O</b> — CuO-ийг <b>илүүдэлтэй</b> нэмж (хар нунтаг уусахаа больтол), бүлээцүүлж урвалыг хурдасгаад, илүүдлийг шүүнэ.</li><li>хүчил + карбонат → давс + ус + CO₂: <b>CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑</b> — хөөсрөх нь зогстол илүүдэлтэй нэмнэ.</li></ul>" +
      "<p><b>Талсжуулах:</b> шүүгдсийг <b>талсжих цэг</b> хүртэл (шилэн савхан дээрх дусал хөрөхөд талст үүсэх) ууршуулж, дараа нь аажим хөргөнө — уусах чанар буурч том талст ургана. CuSO₄·5H₂O, CaCl₂·6H₂O нь талстын устай; хуурай болтол халаавал талстын усаа алдана.</p>" +
      "<p><b>Гарц:</b> n(давс) = n(хязгаарлагч урвалж); онолын масс = n·M; гарц % = бодит / онолын × 100.</p>",
    safety: "Хүчил, шүлт идэмхий — нүдний шил, бээлий заавал. Хүчлийг халаахдаа буцалгахгүй, савыг өөрөөсөө хол барина. CuSO₄ хортой — амсахгүй, гараа угаана. Ууршуулахдаа шаазан аяга руу бөхийхгүй (үсэрнэ). Спиртэн дэнг тагаар унтраана.",
    steps: ["Давсаа сонгож, урвалын тэгшитгэлийг (үгээр ба томьёогоор) уншина", "Урвалжийг хэсэгчлэн нэмж, pH-ийн өөрчлөлтийг графикт тэмдэглэнэ", "Саармагжих цэгийг тогтооно (NaCl: индикатор ногоон, pH 7; CuO/CaCO₃: илүүдэл уусахаа болино)", "Илүүдэл урвалж (эсвэл индикатор)-ийг шүүж авна", "Шүүгдсийг шаазан аяганд ууршуулна", "Талсжих цэгийг шилэн савхаар шалгаад, халаалтыг зогсоож хөргөж талсжуулна", "Талстыг жинлэж онолын ба бодит гарцыг харьцуулна"],
    params: [
      { k: "salt", n: "Гарган авах давс", opts: SK.map((k) => [k, SALT[k].n]), v: "nacl" },
      { k: "dv", n: "Нэг удаад нэмэх HCl", u: "мл", min: 0.1, max: 5, step: 0.1, v: 2 },
      { k: "dm", n: "Нэг халбага нунтаг", u: "г", min: 0.1, max: 1.0, step: 0.1, v: 0.5 },
      { k: "follow", n: "Камер ажиллаж буй багаж руу шилжинэ", bool: true, v: true },
    ],
    actions: [{ k: "add", n: "Урвалж нэмэх", icon: "drop", pri: true }, { k: "warm", n: "Бүлээцүүлэх / зогсоох", icon: "fire" }, { k: "filter", n: "Шүүх", icon: "drop" }, { k: "evap", n: "Ууршуулах / зогсоох", icon: "fire" }, { k: "rod", n: "Шилэн савхаар шалгах", icon: "eye" }, { k: "cool", n: "Хөргөж талсжуулах", icon: "timer" }, { k: "weigh", n: "Талст жинлэх", icon: "check" }],
    chart: { x: "Нэмсэн HCl, мл", y: "pH", type: "both", xr: [0, 40], yr: [0, 14] },
    cols: ["Давс", "Үйлдэл", "Хэмжилт", "Дүгнэлт"],
    view: { pos: [0.2, 7.0, 13.8], target: [0, 1.5, -0.3] },
    reset() { S = null; CL = (() => { const r = rng(17), o = []; for (let i = 0; i < 60; i++) { const a = r() * 6.283, rr = Math.sqrt(r()) * 0.33; o.push([Math.cos(a) * rr, 0.04 + (0.33 - rr) * 0.1, Math.sin(a) * rr, 0.03 + r() * 0.025, r() * 3]); } return o; })(); newSalt(); X.result(null); },
    onParam, onAction: act,
    tick(dt, t) {
      K.run(dt); K.next(act); const s = X.p.salt;
      // CuO / CaCO₃ урвал (×10 хурдасгасан)
      if (s !== "nacl" && !S.filtered && S.und > 0) {
        const ds = dt * 10; S.Tr += ((S.warm ? 65 : 20) - S.Tr) * Math.min(1, ds / 60);
        const left = s === "cuso4" ? 0.025 - S.nX : 0.025 - S.nX, k = s === "cuso4" ? 0.004 * Math.exp((S.Tr - 20) / 14) : 0.05, M = SP().Mr;
        let dmr = 0; if (left > 1e-6) { dmr = Math.min(S.und, left * M, k * S.und * (Math.sqrt(c01(left / 0.025)) + 0.05) * ds); S.und -= dmr; S.nX += dmr / M; }
        rbub.set(s === "cacl2" && left > 1e-5 && S.und > 0.01 ? c01(0.3 + left / 0.025) : 0);
        const settled = left < 1e-5 || S.und < 0.005;
        if (left < 1e-5 && S.und > 0.02 && !S.exNoted) { S.exNoted = true; X.step(2); X.note(s === "cuso4" ? "Хар CuO уусахаа больж, уусмал хөх боллоо — хүчил дууссан ✓" : "Хөөсрөлт зогсож, гантиг үлдлээ — хүчил дууссан ✓"); }
        if (S.recPending && ((S.lastAddT = (S.lastAddT || 0) + ds) > 60 || settled)) { S.recPending = false; const ph = pH(); S.pts.push([S.addM, +ph.toFixed(2)]); X.plot(0, S.addM, +ph.toFixed(2));
          const ex = S.und > 0.02 && left < 1e-5; X.row([SP().f, `+${nf(S.addM - (S.recM || 0), 1)} г (нийт ${nf(S.addM, 1)} г)`, `pH ${nf(ph, 2)} · ${nf(S.Tr, 0)} °C`, ex ? "илүүдэл үлдэв — урвал дууссан ✓" : S.und > 0.02 ? (s === "cuso4" && !S.warm ? "удаан уусч байна — бүлээцүүл" : "урвал явж байна") : "бүрэн урвалд орлоо — дахин нэмнэ"]); S.recM = S.addM; }
        render();
      } else rbub.set(0);
      // ууршуулах: эхэндээ ×90–150 хурдасгана; талсжих цэг ойртоход удаашруулна — савхаар шалгаж, цагт нь зогсоох боломжтой байхаар
      // (rod → over завсрыг ~7 секундэд туулна)
      if (S.heating) {
        const L = lim(), win = Math.max(0.2, L.rod - L.over), W0 = S.dishW, near = W0 <= L.rod + 0.6 * win && W0 > L.over - 0.25 * win;
        const spd = near ? X.clamp(win / 7 * 48, 3, 90) : W0 > 15 ? 150 : 90, ds = dt * spd, rate = 1.25 / 60; S.dishW = Math.max(0, W0 - rate * ds);
        if (near && !S.nearNoted) { S.nearNoted = true; X.note("Уусмал өтгөрч, талсжих цэг ойртлоо — одоо шилэн савхаар шалгаж, цагт нь халаалтыг зогсооно"); }
        if (S.dishW < L.cr && !S.crHot) { S.crHot = true; if (s === "nacl") X.note("Халуун уусмалд NaCl-ийн талст үүсч эхэллээ — ихэнх усыг ууршуулаад, бүрэн хуурайшихын өмнөхөн халаалтыг зогсооно"); else X.note("Халуун уусмалд талст, хальс тогтож эхэллээ — хэт ууршууллаа! Талсжих цэгт (савхаар шалгаад) зогсоох ёстой байсан", true); }
        if (S.dishW < 1 && S.dishW > 0) S.spat = Math.min(0.12, S.spat + ds * 0.0006);
        if (S.dishW <= 0) { S.heating = false; lp2.set(0); S.dryHot = true; S.spat = Math.max(S.spat, 0.08);
          X.note(SP().rh > 0 ? "⚠ Хуурай болтол халаалаа — талст үсэрч, талстын ус алдагдлаа (усгүй давс)!" : "⚠ Хуурай болтол хүчтэй халаалаа — давс үсэрч алдагдлаа", true); }
        steam.material.opacity = S.dishW > 0.3 ? 0.18 + 0.06 * Math.sin(t * 5) : 0; renderDish();
      } else steam.material.opacity = 0;
    },
    read: () => { const s = X.p.salt, r = [["pH", S.filtered && !S.filt?.V ? "—" : nf(pH(), 2)]];
      if (s === "nacl") r.push(["HCl нэмсэн", nf(S.add, 1), "мл"]); else r.push([s === "cuso4" ? "CuO нэмсэн" : "CaCO₃ нэмсэн", nf(S.addM || 0, 1), "г"], ["Уусаагүй", nf(S.und, 2), "г"]);
      if (S.dishA > 0) r.push(["Аяганд ус", nf(S.dishW, 1), "мл"]); if (S.cryst) r.push(["Талст", nf(S.cryst.tot, 2), "г"]);
      return r; },
    busy: () => K.busy() || S.heating || (X.p.salt !== "nacl" && !S.filtered && S.und > 0.01 && S.nX < 0.0249),
    snap: () => ({ add: S.add, addM: S.addM, nX: S.nX, und: S.und, V: S.V, pts: S.pts, filtered: S.filtered, filt: S.filt, dishW: S.dishW, dishA: S.dishA, dishExtra: S.dishExtra, dishImp: S.dishImp, dryHot: S.dryHot, spat: S.spat, crHot: S.crHot, cooled: S.cooled, cryst: S.cryst, seed: S.seed, done: S.done, direct: S.direct, weighed: S.weighed, recM: S.recM, Tr: Math.round(S.Tr), exNoted: S.exNoted, nearNoted: S.nearNoted }),
    load(s) { if (!s) return; K.clear(); homeVessels(); Object.assign(S, s, { heating: false, warm: false, recPending: false }); lp1.set(0); lp2.set(0); grod.position.set(...GRR); grod.rotation.set(0, 0, Math.PI / 2 - 0.08); rodTip.visible = false;
      const sk = X.p.salt; fun.res.visible = !!S.filtered && !S.direct && (sk === "nacl" || S.und > 0.01); if (fun.res.visible) K.paint(fun.rm, sk === "nacl" ? "#1f2937" : sk === "cuso4" ? "#1c1917" : "#e7e5e4");
      render(); X.plotSet(0, S.pts || []); ov.show(!!S.cooled); if (S.cooled) drawCrystal();
      prPile.visible = !!S.weighed; bal.show(S.weighed ? `${nf(S.weighed, 2)} г` : "0.00 г");
      if (S.weighed) { K.paint(prM, S.dryHot && sk === "cuso4" ? "#f1f5f9" : S.dishImp === "ind" ? "#a3d9a5" : SP().col); const k = 0.18 + 0.2 * c01(S.weighed / theo()); prPile.scale.set(k, k * 0.4, k); } },
  };
};

/* ======================= gas — хий гарган авах, цуглуулах, таних, урвалын хурд ======================= */
MODES.gas = (X, K) => {
  const T = X.T;
  const GAS = {
    o2p: { g: "O₂", n: "Хүчилтөрөгч O₂ — H₂O₂ + MnO₂ (катализатор)", eq: "2H₂O₂ —(MnO₂)→ 2H₂O + O₂↑", M: 32, liq: "H₂O₂", solid: "MnO₂", sc: "#1c1917" },
    o2k: { g: "O₂", n: "Хүчилтөрөгч O₂ — KMnO₄ халаах", eq: "2KMnO₄ —(t°)→ K₂MnO₄ + MnO₂ + O₂↑", M: 32, liq: null, solid: "KMnO₄", sc: "#3b0a45" },
    h2: { g: "H₂", n: "Устөрөгч H₂ — Zn + HCl", eq: "Zn + 2HCl → ZnCl₂ + H₂↑", M: 2, liq: "HCl", solid: "Zn", sc: "#9ca3af" },
    co2: { g: "CO₂", n: "Нүүрсхүчлийн хий CO₂ — CaCO₃ + HCl", eq: "CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑", M: 44, liq: "HCl", solid: "CaCO₃", sc: "#f1f5f9" },
  };
  const COLL = { water: "Усыг түрэх (устай тэвшинд)", up: "Агаар түрэх — сав хөмөрсөн", down: "Агаар түрэх — сав дээш амсартай", syr: "Хийн тариур (эзлэхүүн хэмжих)" };
  // цуглуулалтын үр ашиг ба цэвэр байдал (хийн нягт: H₂ 2 ≪ агаар 29 < O₂ 32 < CO₂ 44; CO₂ усанд дунд зэрэг уусна)
  const EFF = { water: { "O₂": [0.97, 0.97], "H₂": [0.97, 0.97], "CO₂": [0.72, 0.95] }, up: { "O₂": [0.35, 0.45], "H₂": [0.92, 0.88], "CO₂": [0.08, 0.15] }, down: { "O₂": [0.78, 0.7], "H₂": [0.05, 0.08], "CO₂": [0.92, 0.9] }, syr: { "O₂": [0.99, 0.6], "H₂": [0.99, 0.6], "CO₂": [0.99, 0.6] } };
  const CONC = { lo: { n: "Шингэрүүлсэн (H₂O₂ 1 % · HCl 0.5 М)", p: 1, c: 0.5 }, mid: { n: "Дунд (H₂O₂ 2 % · HCl 1.0 М)", p: 2, c: 1.0 }, hi: { n: "Өтгөн (H₂O₂ 3 % · HCl 1.5 М)", p: 3, c: 1.5 } };
  const TEST = { glow: "Цогтой цучил", burn: "Асаалттай цучил", lime: "Шохойн ус Ca(OH)₂" };
  const VM = 24000, VH2O2 = 8, VHCL = 5; // тасалгааны нөхцөл дэх молийн эзлэхүүн (мл/моль); авах уусмалын эзлэхүүн (мл)
  // үүсэх хийн онолын хэмжээ → {n: моль, txt: тооцооны тайлбар}
  function theoGas(gk, conc, m) {
    const cc = CONC[conc], mm = (x) => nf(x * 1000, 2);
    if (gk === "o2p") { const nP = cc.p / 100 * VH2O2 / 34, n = nP / 2; return { n, nA: nP, txt: `${VH2O2} мл ${cc.p} %-ийн H₂O₂ (≈ ${nf(cc.p / 100 * VH2O2, 2)} г) → n(H₂O₂) = ${mm(nP)} ммоль → n(O₂) = ½·n = ${mm(n)} ммоль` }; }
    if (gk === "o2k") { const nK = m / 158, n = nK / 2; return { n, nA: nK, txt: `${nf(m, 1)} г KMnO₄ (M = 158 г/моль) → n = ${mm(nK)} ммоль → n(O₂) = ½·n = ${mm(n)} ммоль` }; }
    const M = gk === "h2" ? 65.4 : 100.1, nH = VHCL / 1000 * cc.c, nS = m / M, n = Math.min(nH / 2, nS), sn = GAS[gk].solid;
    return { n, nH, txt: `${VHCL} мл ${nf(cc.c, 1)} М HCl → n(HCl) = ${mm(nH)} ммоль; ${nf(m, 1)} г ${sn} (M = ${gk === "h2" ? 65 : 100} г/моль) → ${mm(nS)} ммоль; хязгаарлагч нь ${nH / 2 <= nS ? "HCl" : sn} → n(${GAS[gk].g}) = ${mm(n)} ммоль` };
  }
  const GX = -4.3, GZ = 0.3, CX = 0.9, CZ = 0.4;

  /* ---- 3D: хий үүсгэгч (колбо + юүлүүр) ---- */
  const gf = new T.Group(); X.g.add(gf);
  const fk = X.vessel("flask", { r: 0.6, h: 1.3, color: "#eef6ff", op: 0.35, level: 0.22 }); fk.g.position.set(GX, 0, GZ); gf.add(fk.g); X.tag(fk.g, "Конус колбо — хий үүсгэгч");
  const solM = K.own("#1c1917", { r: 0.9 }), sol = K.pile("#1c1917", 0.28, 0.35, solM); sol.position.y = 0.05; fk.g.add(sol);
  const fbub = X.bubbles({ parent: fk.g, x: 0, z: 0, r: 0.3, y0: 0.08, y1: () => fk.y, size: 0.03, n: 40, speed: 1.3 });
  const stp = X.cyl(0.2, 0.16, 0.24, "#7f1d1d", { r: 0.8 }); stp.position.set(GX, 1.22, GZ); gf.add(stp);
  const thG = new T.Group(); gf.add(thG); // урт/богино иштэй юүлүүр
  const thStem = X.cyl(0.03, 0.03, 1, X.glass(), { seg: 8 }); thStem.renderOrder = 2; thG.add(thStem);
  const thBowl = X.lathe([[0.03, 0], [0.07, 0.06], [0.2, 0.24], [0.23, 0.34], [0.25, 0.36]], X.glass(), { seg: 24 }); thBowl.renderOrder = 2; thG.add(thBowl);
  thG.position.set(GX - 0.07, 0, GZ); X.tag(thG, "Юүлүүр");
  const dfG = new T.Group(); gf.add(dfG); // цоргот (дусаагч) юүлүүр
  const dfb = X.lathe([[0.03, 0], [0.1, 0.12], [0.22, 0.38], [0.2, 0.55], [0.07, 0.7], [0.07, 0.78]], X.glass(), { seg: 24 }); dfb.renderOrder = 2; dfb.position.y = 1.95; dfG.add(dfb);
  const dfl = X.cyl(0.18, 0.12, 0.25, K.own("#eef6ff", { op: 0.4, r: 0.1 }), { seg: 20 }); dfl.position.y = 2.1; dfG.add(dfl);
  const dfs = X.cyl(0.028, 0.028, 1.1, X.glass(), { seg: 8 }); dfs.position.y = 0.9; dfs.renderOrder = 2; dfG.add(dfs);
  const dft = X.cyl(0.035, 0.035, 0.3, "#1f2937"); dft.rotation.z = Math.PI / 2; dft.position.y = 1.78; dfG.add(dft);
  dfG.position.set(GX - 0.07, 0, GZ); X.tag(dfG, "Цоргот (дусаагч) юүлүүр — шингэнийг тохируулж нэмнэ");
  // KMnO₄ — халаах хуруу шил (штатив, дэн)
  const kg = new T.Group(); X.g.add(kg);
  const ks = X.stand(2.6); ks.g.position.set(-3.0, 0, -1.1); kg.add(ks.g); X.tag(ks.g, "Штатив");
  const ka = ks.clamp(1.3, 1.95, -Math.PI / 2);
  const kt = X.vessel("tube", { r: 0.12, h: 1.5, color: "#eef6ff", op: 0.2, level: 0 }); kt.g.position.set(GX - 0.6, 1.3, GZ); kt.g.rotation.z = -Math.PI / 2 - 0.07; kg.add(kt.g); X.tag(kt.g, "Халуунд тэсвэртэй хуруу шил — KMnO₄");
  const kp = K.pile("#3b0a45", 0.1, 0.6); kp.position.y = 0.12; kp.rotation.z = Math.PI / 2; kt.g.add(kp);
  const cot = X.sphere(0.09, "#ffffff", { r: 1, seg: 10 }); cot.position.y = 1.2; kt.g.add(cot);
  const kst = X.cyl(0.13, 0.11, 0.2, "#7f1d1d", { r: 0.8 }); kst.position.y = 1.45; kt.g.add(kst);
  const klp = K.lamp(); klp.g.position.set(GX - 0.2, 0, GZ); kg.add(klp.g); klp.cap.position.set(0.6, 0, 0.45); X.tag(klp.g, "Спиртэн дэн");
  // урвалжийн лонх, сав (арын эгнээ)
  [["H₂O₂", -6.8, "#eef6ff"], ["HCl", -6.0, "#eef6ff"]].forEach(([l, x]) => { const b = X.bottle({ h: 0.85, r: 0.26, amber: l === "H₂O₂", color: "#7c4a1e", label: l }); X.add(b, x, 0, -2.7); X.tag(b, l === "H₂O₂" ? "Устөрөгчийн хэт исэл H₂O₂" : "Давсны хүчил HCl"); });
  [["MnO₂", "#1c1917"], ["Zn", "#9ca3af"], ["CaCO₃", "#f1f5f9"], ["KMnO₄", "#3b0a45"]].forEach(([l, c], i) => { const j = K.jar(c, l, { r: 0.26, h: 0.55 }); X.add(j, 3.3 + i * 0.75, 0, -2.6); X.tag(j, l); });

  /* ---- 3D: цуглуулагч ---- */
  const jarGeo = (h) => [[0.32, 0], [0.32, h], [0.3, h + 0.02], [0, h + 0.02]];
  // усан ванн
  const wg = new T.Group(); X.g.add(wg);
  const trough = X.box(2.4, 0.9, 1.3, X.glass()); trough.renderOrder = 2; trough.position.set(CX, 0, CZ); wg.add(trough);
  const tw = X.box(2.34, 0.68, 1.24, K.own("#7dd3fc", { op: 0.3, r: 0.1 })); tw.position.set(CX, 0.02, CZ); wg.add(tw);
  const shelf = X.cyl(0.42, 0.45, 0.45, "#e7e5e4", { r: 0.7 }); shelf.position.set(CX + 0.3, 0.02, CZ); wg.add(shelf);
  const wj = X.lathe(jarGeo(1.4), X.glass(), { seg: 28 }); wj.renderOrder = 2; wj.position.set(CX + 0.3, 0.47, CZ); wg.add(wj);
  const wjw = X.cyl(0.3, 0.3, 1.38, K.own("#7dd3fc", { op: 0.35, r: 0.1 }), { seg: 24 }); wjw.position.set(CX + 0.3, 0.47, CZ); wg.add(wjw);
  const wbub = X.bubbles({ parent: wg, x: CX + 0.3, z: CZ, r: 0.08, y0: 0.5, y1: () => 0.47 + 1.38 * wjw.scale.y, size: 0.035, n: 20, speed: 1.4 });
  X.tag(wg, "Устай тэвш, хөмөрсөн хийн сав (усаар дүүргэсэн)");
  // хөмөрсөн сав (штативт) — хөнгөн хий
  const ug = new T.Group(); X.g.add(ug);
  const us = X.stand(3.2); us.g.position.set(CX + 1.45, 0, CZ - 0.75); ug.add(us.g);
  const ua = us.clamp(1.75, 1.3, -Math.PI / 2); const uj = X.lathe(jarGeo(1.4), X.glass(), { seg: 28 }); uj.renderOrder = 2; uj.rotation.x = Math.PI; uj.position.y = 0.85; ua.add(uj);
  X.tag(ug, "Хөмөрсөн хийн сав (штативт)");
  // босоо сав — хүнд хий
  const dg = new T.Group(); X.g.add(dg);
  const dj = X.lathe(jarGeo(1.4), X.glass(), { seg: 28 }); dj.renderOrder = 2; dj.rotation.x = Math.PI; dj.position.set(CX, 1.42, CZ); dg.add(dj);
  const djb = X.cyl(0.34, 0.34, 0.03, X.glass(), { seg: 28 }); djb.position.set(CX, 0, CZ); djb.renderOrder = 2; dg.add(djb);
  const cover = X.box(0.8, 0.02, 0.8, X.glass()); cover.renderOrder = 2; cover.position.set(CX + 0.35, 1.44, CZ); dg.add(cover);
  X.tag(dg, "Амсар нь дээшээ хийн сав (шилэн хавтгай таглаатай)");
  // хийн тариур (100 мл)
  const sg = new T.Group(); X.g.add(sg); const SY = 1.5, SX0 = CX - 1.0;
  const barrel = X.cyl(0.19, 0.19, 2.6, X.glass(), { seg: 24 }); barrel.rotation.z = -Math.PI / 2; barrel.position.set(SX0, SY, CZ); barrel.renderOrder = 2; sg.add(barrel);
  const noz = X.cyl(0.04, 0.04, 0.3, X.glass(), { seg: 8 }); noz.rotation.z = Math.PI / 2; noz.position.set(SX0, SY, CZ); noz.renderOrder = 2; sg.add(noz);
  const plunger = new T.Group(); plunger.position.set(SX0 + 0.05, SY, CZ); sg.add(plunger);
  const pd = X.cyl(0.175, 0.175, 0.08, "#1f2937", { r: 0.6 }); pd.rotation.z = Math.PI / 2; plunger.add(pd);
  const prod = X.cyl(0.04, 0.04, 2.8, "#e5e7eb", { r: 0.4 }); prod.rotation.z = -Math.PI / 2; plunger.add(prod);
  const pk = X.cyl(0.16, 0.16, 0.05, "#1f2937"); pk.rotation.z = Math.PI / 2; pk.position.x = 2.8; plunger.add(pk);
  for (let v = 0; v <= 100; v += 20) { const t = X.text(String(v), { w: 0.2, size: 48, color: "#0f172a" }); t.position.set(SX0 + 0.05 + v / 100 * 2.4, SY + 0.27, CZ + 0.02); sg.add(t); const tk = X.box(0.012, 0.08, 0.01, "#0f172a"); tk.position.set(SX0 + 0.05 + v / 100 * 2.4, SY + 0.12, CZ + 0.18); sg.add(tk); }
  [SX0 + 0.4, SX0 + 2.2].forEach((x) => { const sup = X.box(0.16, SY - 0.19, 0.5, "#64748b"); sup.position.set(x, 0, CZ); sg.add(sup); const cr = new T.Mesh(new T.TorusGeometry(0.2, 0.03, 6, 20, Math.PI), X.mat("#64748b")); cr.rotation.set(0, Math.PI / 2, Math.PI); cr.position.set(x, SY, CZ); sg.add(cr); });
  X.tag(sg, "Хийн тариур (0–100 мл)");
  let dtube = null;
  // таних: цучил, шохойн ус
  const spl = new T.Group(); const sw = X.box(1.0, 0.035, 0.035, "#d6a463"); sw.position.x = -0.5; spl.add(sw);
  const emb = X.sphere(0.028, K.own("#7f1d1d", { e: "#ff6a00", ei: 1.6 }), { seg: 8 }); spl.add(emb);
  const sfl = new T.Mesh(K.flameGeo(0.06, 0.22), K.glow("#ffb347", 0.8)); sfl.rotation.z = -Math.PI / 2 + 0.4; spl.add(sfl);
  const SPR = [3.5, 0.05, 2.0]; X.add(spl, ...SPR); X.tag(spl, "Модон цучил");
  const flash = new T.Mesh(new T.SphereGeometry(0.35, 16, 12), K.glow("#ffd27a", 0)); flash.visible = false; X.g.add(flash);
  const lrk = X.rack(2, { gap: 0.45 }); X.add(lrk.g, 4.6, 0, 1.2);
  const lw = X.vessel("tube", { r: 0.11, h: 1.3, color: "#f1f5f9", op: 0.25, level: 0.5 }); const LWP = [4.6 + lrk.slots[0][0], 0.08, 1.2]; X.add(lw.g, ...LWP); X.tag(lw.g, "Шохойн ус Ca(OH)₂ (тунгалаг)");
  const lwt = X.tube([[0, 0.6, 0], [0, 1.6, 0], [0.25, 1.9, 0], [0.6, 1.95, 0]], 0.025, X.glass()); lwt.renderOrder = 2; lw.g.add(lwt); lwt.visible = false;
  const TJP = [2.9, 0, 1.6];
  const tj = X.lathe(jarGeo(1.4), X.glass(), { seg: 28 }); tj.renderOrder = 2; tj.visible = false; X.g.add(tj); X.tag(tj, "Цуглуулсан хийтэй сав (сорил)");
  // хөмөрсөн савыг барих жижиг штатив (хөнгөн хийг амсрыг нь доош харуулж барина) — зөвхөн тийм сорилын үед харагдана
  const tjh = new T.Group(); X.add(tjh, TJP[0], 0, TJP[2]); X.tag(tjh, "Штатив — хөмөрсөн савыг барина");
  { const bs = X.rbox(1.3, 0.1, 1.0, 0.04, "#2b3340", { r: 0.4 }); bs.position.set(0, 0, -0.25); tjh.add(bs);
    const rd = X.cyl(0.045, 0.045, 2.5, "#c7ccd4", { m: 0.85, r: 0.25, seg: 12 }); rd.position.set(0, 0.08, -0.65); tjh.add(rd);
    const am = X.box(0.06, 0.06, 0.34, "#475569", { m: 0.4 }); am.position.set(0, 1.77, -0.49); tjh.add(am);
    const rg = new T.Mesh(new T.TorusGeometry(0.335, 0.022, 6, 28), X.mat("#475569", { m: 0.5, r: 0.4 })); rg.rotation.x = Math.PI / 2; rg.position.y = 1.8; tjh.add(rg); }
  const showTJ = (on, inv) => { tj.visible = on; K.vis(tjh, on && !!inv); };
  const lbl = X.label("", [CX, 2.7, CZ]);

  /* ---- загвар ---- */
  let S = null;
  const G = () => GAS[X.p.gas];
  const fresh = () => ({ runs: [], run: null, jar: null, tests: [], seed: (Math.random() * 1e9) | 0, idn: {} });
  function buildTube() {
    if (dtube) { X.g.remove(dtube); dtube.geometry.dispose(); }
    const k = X.p.gas === "o2k", c = X.p.coll, s = k ? [GX + 0.95, 1.2, GZ] : [GX + 0.08, 1.46, GZ], p = [s];
    if (k) p.push([GX + 1.3, 1.22, GZ]); else p.push([GX + 0.08, 1.95, GZ], [GX + 0.35, 2.15, GZ]);
    if (c === "water") p.push([CX - 1.4, 2.0, CZ], [CX - 1.15, 1.6, CZ], [CX - 1.05, 0.3, CZ], [CX - 0.6, 0.12, CZ], [CX + 0.2, 0.15, CZ], [CX + 0.28, 0.6, CZ]);
    else if (c === "up") p.push([CX - 0.6, 1.8, CZ], [CX - 0.1, 0.45, CZ], [CX + 0.3, 0.45, CZ], [CX + 0.38, 0.9, CZ], [CX + 0.4, 2.3, CZ]);
    else if (c === "down") p.push([CX - 0.8, 2.3, CZ], [CX - 0.15, 2.0, CZ], [CX - 0.05, 1.6, CZ], [CX - 0.02, 0.2, CZ]);
    else p.push([SX0 - 1.0, 2.0, CZ], [SX0 - 0.45, SY, CZ], [SX0 - 0.12, SY, CZ]);
    dtube = X.tube(p, 0.035, X.glass(), { seg: 96 }); dtube.renderOrder = 2; X.g.add(dtube); X.tag(dtube, "Хий дамжуулах хоолой");
  }
  function setup() {
    const gk = X.p.gas, k = gk === "o2k", c = X.p.coll, sp = G();
    K.vis(gf, !k); K.vis(kg, k); K.vis(wg, c === "water"); K.vis(ug, c === "up"); K.vis(dg, c === "down"); K.vis(sg, c === "syr");
    const f = X.p.fun; K.vis(thG, !k && f !== "drop"); K.vis(dfG, !k && f === "drop");
    const bot = f === "long" ? 0.12 : 0.62; thStem.scale.y = 2.75 - bot; thStem.position.y = bot; thBowl.position.y = 2.75;
    K.paint(solM, sp.sc); const zn = gk === "h2"; sol.scale.set(0.28, zn ? 0.14 : 0.1, 0.28);
    fk.setLevel(0.1); buildTube(); render();
    K.show(k ? ["gas", "coll", "solid", "test"] : ["gas", "fun", "coll", "conc", "solid", "test"], ["start", "test", "clear"]);
    uiText();
  }
  function uiText() {
    const sp = G(), th = theoGas(X.p.gas, X.p.conc, +X.p.solid);
    K.ui(`<p style="margin:0 0 4px"><b>${sp.n}</b></p><p style="margin:0;font-weight:800">${sp.eq}</p><p style="margin:4px 0 0"><b>Онолын тооцоо:</b> ${th.txt} → V = n·V<sub>m</sub> ≈ <b>${nf(th.n * VM, 0)} мл</b> (V<sub>m</sub> ≈ 24 л/моль, 20 °C).</p><p style="margin:4px 0 0;color:#64748b">Молийн масс: H₂ 2, агаар ≈ 29, O₂ 32, CO₂ 44 г/моль — агаараас хөнгөн хийг хөмөрсөн саванд, хүнд хийг амсар нь дээш харсан саванд цуглуулна. Усанд бага уусдаг хийг (O₂, H₂) ус түрж цуглуулна.</p>`);
  }
  function render() {
    const r = S.run, j = S.jar, c = X.p.coll;
    const fill = r ? c01(r.Vc / 100) : j && j.coll === c ? c01(j.V / 100) : 0;
    wjw.scale.y = Math.max(0.001, 1 - fill); wjw.visible = fill < 0.995;
    plunger.position.x = SX0 + 0.05 + 2.4 * c01((r ? r.Vc : j && j.coll === "syr" ? j.V : 0) / 100);
    const v = r ? r.Vc : j && j.coll === c ? j.V : 0;
    K.lab(lbl, v > 0.5 ? `${(r || j).g}: ${nf(v, 0)} мл${c === "syr" ? "" : ` · ${nf(fill * 100, 0)} %`}` : ""); lbl.show(v > 0.5);
    lbl.pos = c === "syr" ? [SX0 + 1.2, SY + 0.8, CZ] : c === "up" ? [CX + 0.4, 3.0, CZ] : [CX + (c === "water" ? 0.3 : 0), c === "water" ? 2.25 : 1.95, CZ];
  }
  function rateOf(q) { const p = q.pts || [], i0 = p.findIndex((x) => x[1] > 0.5); if (i0 < 0) return 0; const a = p[Math.max(0, i0 - 1)], b = p.find((x) => x[0] >= a[0] + 10) || p[p.length - 1]; return b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) : 0; }
  function runName(r) { return `${r.i}: ${r.gk === "o2k" ? `KMnO₄ ${nf(r.m, 1)} г` : `${r.gk === "o2p" ? `H₂O₂ ${CONC[r.conc].p} %` : `HCl ${nf(CONC[r.conc].c, 1)} М`}, ${GAS[r.gk].solid} ${nf(r.m, 1)} г`}`; }
  function chartRuns() {
    const rs = S.runs.slice(-5);
    X.chartCfg({ x: "Хугацаа, с", y: "Хийн эзлэхүүн, мл", type: "line", xr: [0, 150], yr: [0, 110], series: rs.map((r, i) => ({ n: runName(r), c: ["#2563eb", "#e11d48", "#16a34a", "#f59e0b", "#7c3aed"][i] })) });
    rs.forEach((r, i) => X.plotSet(i, r.pts));
  }
  function start() {
    if (S.run) return X.note("Урвал явж байна — дуусахыг хүлээнэ", true);
    const gk = X.p.gas, sp = G(), c = X.p.coll, cc = CONC[X.p.conc], m = +X.p.solid;
    if (gk !== "o2p" && m <= 0) return X.note(`Хатуу бодис (${sp.solid}) нэмээгүй — урвал явагдахгүй. «Хатуу бодис» гулсуурыг ихэсгэнэ.`, true);
    const r = { i: S.runs.length + 1, gk, g: sp.g, coll: c, conc: X.p.conc, m, fun: X.p.fun, t: 0, T: 20, Vp: 0, Vc: 0, pts: [[0, 0]], lastP: 0 };
    const th = theoGas(gk, X.p.conc, m); r.Vth = th.n * VM;
    if (gk === "o2p" || gk === "o2k") { r.nA = th.nA; r.n0 = r.nA; } // задрах бодисын моль (H₂O₂ 8 мл эсвэл KMnO₄)
    else { r.nH = th.nH; r.mS = m; r.n0 = th.n; } // 5 мл HCl + хатуу бодис
    S.run = r; S.runs.push(r); S.jar = null; chartRuns(); X.step(0); X.step(1); X.step(2);
    if (gk === "o2k") klp.set(1);
    if (gk !== "o2k" && X.p.fun === "short") X.note("⚠ Юүлүүрийн иш шингэнд дүрэгдээгүй — хий юүлүүрээр гарч алдагдана!", true);
    if (gk === "o2p" && m === 0) X.note("Катализатор (MnO₂) нэмээгүй — H₂O₂ маш удаан задарна");
    if (gk === "h2") X.note("⚠ H₂ агаартай холилдвол тэсрэх аюултай — галаас хол, бага хэмжээгээр туршина", true);
    // шингэнийг юүлүүрээр нэмэх
    if (gk !== "o2k") K.seq(0.8, (e) => { fk.setLevel(0.1 + 0.14 * e); });
  }
  function finish() {
    const r = S.run; S.run = null; klp.set(0); fbub.set(0); wbub.set(0);
    const changed = r.gk !== X.p.gas || r.coll !== X.p.coll || r.fun !== X.p.fun;
    const ef = EFF[r.coll][r.g], rate0 = rateOf(r);
    S.jar = { g: r.g, coll: r.coll, V: r.Vc, pur: r.coll === "syr" ? ef[1] : ef[1] * (r.fun === "short" && r.gk !== "o2k" ? 0.85 : 1) };
    const lost = r.Vp - r.Vc, bad = r.coll !== "syr" && ef[0] < 0.5;
    X.row([`${r.i}. ${r.g} (${GAS[r.gk].solid})`, `${COLL[r.coll]}${r.gk !== "o2k" ? `; ${CONC[r.conc].n.split(" (")[0].toLowerCase()}` : ""}; ${nf(r.m, 1)} г`, `V = ${nf(r.Vc, 0)} мл (онолоор ${nf(r.Vth || 0, 0)} мл) · анхны хурд ${nf(rate0, 2)} мл/с`,
      bad ? `✗ буруу арга — ${nf(lost, 0)} мл алдагдав` : r.Vc > 99.5 && r.coll === "syr" ? "тариур дүүрэв — бодисыг багасга" : r.coll === "syr" ? "хэмжилт ✓" : r.g === "CO₂" && r.coll === "water" ? `цуглуулсан, гэхдээ ≈ ${nf(lost, 0)} мл нь усанд уусч алдагдав` : `цуглуулсан ✓ (цэвэр ≈ ${nf(S.jar.pur * 100, 0)} %)`]);
    if (bad) X.note(r.g === "H₂" ? "H₂ агаараас 14 дахин хөнгөн — дээшээ амсартай савнаас гарч алдагдлаа. Савыг хөмөрнө!" : `${r.g} агаараас хүнд — хөмөрсөн савнаас доош асгарч алдагдлаа. Савыг дээш амсартай тавина!`, true);
    else X.step(3);
    const syr = S.runs.filter((q) => q.coll === "syr" && !q.run);
    if (syr.length >= 2) { X.step(5); concl(); }
    if (changed) { S.jar = null; setup(); } render();
  }
  function concl() {
    const syr = S.runs.filter((q) => q.coll === "syr"), idn = Object.keys(S.idn).length ? `<b>Танигдсан хий:</b> ${Object.entries(S.idn).map(([g, o]) => `${g} — ${o}`).join("; ")}.` : "";
    if (syr.length < 2) { if (idn) X.result(idn); return; }
    const rate = rateOf;
    const best = syr.reduce((a, b) => rate(a) > rate(b) ? a : b), worst = syr.reduce((a, b) => rate(a) < rate(b) ? a : b);
    X.step(6);
    X.result(`<b>Урвалын хурд:</b> хамгийн хурдан — ${runName(best)} (${nf(rate(best), 2)} мл/с), хамгийн удаан — ${runName(worst)} (${nf(rate(worst), 2)} мл/с).<br>Концентраци ихсэх тусам бөөмсийн мөргөлдөөн олширч хурд нэмэгдэнэ; катализатор (MnO₂) ба хатуу бодисын гадаргуу ихсэхэд хурд өснө. Нийт хийн хэмжээ нь хязгаарлагч урвалжийн хэмжээгээр тодорхойлогдоно (графикийн хэвтээ хэсэг).` +
      (idn ? "<br>" + idn : ""));
  }
  function test() {
    const j = S.jar, tk = X.p.test;
    if (S.run) return X.note("Урвал дуусахыг хүлээнэ", true);
    if (!j) return X.note("Эхлээд хий цуглуулна", true);
    if (j.coll === "syr") return X.note("Тариурын хийг сорилд ашиглахгүй — савандаа цуглуулж сорил хийнэ", true);
    // ус түрж цуглуулсан хий савандаа цэвэр; агаар түрэх аргад сав дүүрээгүй бол агаартай холимог байна
    const fill = c01(j.V / 100), g = j.g, cg = j.coll === "water" ? j.pur : j.pur * fill, enough = j.V >= 12;
    const inv = g === "H₂" || j.coll === "up", jp = inv ? [TJP[0], 0.9, TJP[2]] : [TJP[0], 1.42, TJP[2]];
    tj.rotation.x = inv ? 0 : Math.PI; tj.position.set(TJP[0], inv ? 0.9 : 1.42, TJP[2]); showTJ(true, inv);
    let obs, ok = false, fx = null, verdict = "";
    if (tk === "lime") {
      const milky = g === "CO₂" && enough && cg > 0.15; obs = milky ? "шохойн ус цайвар булингартай болов (CaCO₃↓)" : "өөрчлөлтгүй — тунгалаг хэвээр";
      ok = g === "CO₂" && milky; lwt.visible = true;
      K.hop(lw.g, [jp[0] + 0.75, 0.08, jp[2] + 0.1], 2.2, 0.7); K.seq(1.6, (e) => { lw.setColor(milky ? mix("#f1f5f9", "#e7e5e4", e) : "#f1f5f9", milky ? 0.25 + 0.6 * e : 0.25); });
      K.hop(lw.g, LWP, 2.2, 0.7, () => { lwt.visible = false; showTJ(false); });
    } else {
      const glow = tk === "glow"; emb.visible = true; sfl.visible = !glow;
      const tgt = inv ? [jp[0], jp[1] - 0.1, jp[2]] : [jp[0], jp[1] - 0.15, jp[2]];
      K.seq(0.01, () => { spl.rotation.z = inv ? 0.5 : -0.6; sfl.rotation.z = -spl.rotation.z; }); K.hop(spl, tgt, 2.4, 0.8);
      if (g === "O₂") { const rich = enough && cg > 0.45; ok = glow && rich; obs = !enough ? "хий хангалтгүй — өөрчлөлтгүй" : glow ? (rich ? "цогтой цучил дахин дүрэлзэн асав" : "цог нь бага зэрэг тодров (агаартай холимог)") : "цучил илүү хурц гэрэлтэн дүрэлзэж шатав"; fx = !enough ? null : glow ? (rich ? "relight" : null) : "bright";
        if (!glow && enough) verdict = "шаталтыг дэмждэг хий (O₂ байж болно) — цогтой цучлаар батална"; }
      else if (g === "H₂") { const has = enough && cg > 0.08, pure = cg > 0.6; ok = !glow && has; obs = !has ? "хий хангалтгүй — юу ч болсонгүй" : glow ? "цог унтарлаа (H₂ шаталтыг дэмждэггүй)" : pure ? "«пүд» хийсэн намуухан дуу гарч, амсарт цэнхэрдүү дөл анивчив" : "исгэрсэн хурц дуугаар тэсэрч шатав (агаартай холилдсон H₂ — тэсрэх хий)"; fx = !has ? null : glow ? "out" : "pop"; }
      else { const has = enough && cg > 0.2; ok = false; obs = has ? (glow ? "цог унтарлаа" : "асаалттай цучил унтарлаа") : "цучил шатсаар (хий хангалтгүй)"; fx = has ? "out" : null;
        if (has) verdict = glow ? "шаталтыг дэмжихгүй хий — шохойн усаар батална" : "CO₂-ын шинж ✓ (шаталтыг дэмжихгүй) — шохойн усаар бүрэн батална"; }
      K.seq(0.9, (e) => { if (fx === "relight" || fx === "bright") { sfl.visible = true; sfl.scale.setScalar(fx === "bright" ? 1 + e * 0.8 : e * 1.3 + 0.05); } else if (fx === "out") { sfl.scale.setScalar(Math.max(0.01, 1 - e)); emb.material.emissiveIntensity = 1.6 * (1 - e); }
        else if (fx === "pop") { flash.visible = true; flash.position.set(...jp); flash.material.opacity = 0.8 * Math.sin(Math.PI * Math.min(1, e * 2)); flash.scale.setScalar(0.6 + e); } }, () => { flash.visible = false; });
      K.hop(spl, SPR, 2.4, 0.8, () => { spl.rotation.z = 0; sfl.rotation.z = -Math.PI / 2 + 0.4; sfl.scale.setScalar(1); sfl.visible = false; emb.material.emissiveIntensity = 1.6; showTJ(false); });
    }
    K.wait(0.1, () => {
      if (ok) S.idn[g] = TEST[tk][0].toLowerCase() + TEST[tk].slice(1) + ": " + obs.split(" (")[0]; // томьёог (Ca(OH)₂) жижиг үсгээр бичихгүй
      X.row([`Сорил: ${g}`, TEST[tk], obs, verdict || (ok ? `${g} батлагдав ✓` : "энэ сорил энэ хийг батлахгүй")]); X.note((ok ? "✓ " : "") + obs[0].toUpperCase() + obs.slice(1), !ok && !verdict); if (ok) X.step(4);
      S.tests.push([g, tk, ok]); j.V *= 0.7; render(); concl(); // j — сорил эхлэх үеийн сав (энэ хооронд тохиргоо солигдсон ч алдаа гарахгүй)
      if (g === "H₂" && tk === "burn") X.note("Анхаар: их хэмжээний H₂-ыг галд ойртуулж болохгүй — тэсэрнэ!", true);
    });
  }
  function act(k, down) {
    if (down === false) return;
    if (k === "clear") { if (S.run) return X.note("Урвал дуусахыг хүлээнэ", true); S.runs = []; S.jar = null; X.plotClear(); chartRuns(); render(); X.note("Графикийг цэвэрлэлээ"); return; }
    if (K.defer(k)) return;
    if (k === "start") start(); else if (k === "test") test();
  }
  function onParam(k) { if (k === "conc" || k === "solid") uiText(); if (["gas", "coll", "fun"].includes(k)) { if (!S.run) { if (k !== "fun") S.jar = null; setup(); } else X.note("Урвал дуусахыг хүлээгээд өөрчилнө (дууссаны дараа шинэчлэгдэнэ)", true); } }

  return {
    title: "Хий гарган авах, цуглуулах, таних (O₂, H₂, CO₂)",
    goal: "Лабораторид хүчилтөрөгч, устөрөгч, нүүрсхүчлийн хийг гарган авч, хийн нягт ба усанд уусах чанарт тохирсон аргаар цуглуулах; цогтой ба асаалттай цучил, шохойн усаар таних; концентраци ба катализатор урвалын хурдад хэрхэн нөлөөлөхийг хийн тариураар хэмжих.",
    kit: ["Конус колбо, нүхтэй резинэн бөглөө, урт иштэй ба цоргот юүлүүр, хий дамжуулах хоолой", "Халуунд тэсвэртэй хуруу шил, штатив, спиртэн дэн, хөвөн", "Устай тэвш, хийн сав 100 мл, шилэн таглаа, хийн тариур 100 мл", "H₂O₂ (1–3 %), HCl (0.5–1.5 М), MnO₂, Zn мөхлөг, CaCO₃ (гантиг), KMnO₄", "Модон цучил, шүдэнз, шохойн ус Ca(OH)₂", "Секундомер"],
    theory: "<p><b>Гарган авах:</b></p><ul><li>O₂: 2H₂O₂ → 2H₂O + O₂ (MnO₂ — катализатор, өөрөө зарцуулагдахгүй); 2KMnO₄ —t°→ K₂MnO₄ + MnO₂ + O₂</li><li>H₂: Zn + 2HCl → ZnCl₂ + H₂</li><li>CO₂: CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂</li></ul>" +
      "<p><b>Цуглуулах:</b> хийн молийн массыг агаарынхтай (≈ 29 г/моль) харьцуулна. H₂ (2) агаараас хөнгөн — савыг хөмөрч (амсрыг доош харуулж) цуглуулна; CO₂ (44), O₂ (32) агаараас хүнд — савны амсрыг дээш харуулна. O₂, H₂ усанд бага уусдаг тул <b>усыг түрэх</b> аргаар хамгийн цэвэр цуглуулна; CO₂ усанд нэлээд уусдаг тул энэ аргаар нэг хэсэг нь алдагдана. Юүлүүрийн иш шингэнд дүрэгдсэн байх ёстой — эс бөгөөс хий юүлүүрээр гарна.</p>" +
      "<p><b>Хийн хэмжээ:</b> V = n·V<sub>m</sub>; тасалгааны нөхцөлд (20 °C) V<sub>m</sub> ≈ 24 л/моль. Туршилтад 8 мл H₂O₂ уусмал эсвэл 5 мл HCl авна; үүсэх хийн хэмжээг <b>хязгаарлагч урвалж</b> тодорхойлно.</p>" +
      "<p><b>Таних:</b> O₂ — цогтой цучил дүрэлзэн асна; H₂ — асаалттай цучил ойртуулахад «пүд» хийсэн дуугаар шатна (агаартай холилдсон бол исгэрсэн хурц дуугаар тэсэрнэ); CO₂ — шохойн ус булингартана: Ca(OH)₂ + CO₂ → CaCO₃↓ + H₂O; асаалттай цучил унтарна (N₂ зэрэг бусад хий ч унтраадаг тул CO₂-ыг шохойн усаар батална).</p>" +
      "<p><b>Урвалын хурд</b> = ΔV/Δt (мл/с). Концентраци, температур, хатуу бодисын гадаргуу ихсэх, катализатор нэмэхэд хурд өснө.</p>",
    safety: "Хамгаалалтын шил заавал. H₂ агаартай холилдвол тэсрэнэ — галаас хол, зөвхөн жижиг хуруу шилээр туршина. KMnO₄-тэй хуруу шилийг жигд халааж, амсрыг бага зэрэг доош харуулна; дэнг унтраахаас өмнө хоолойг уснаас гаргана (ус буцаж сорогдохоос сэргийлнэ). H₂O₂, HCl арьсанд хүрвэл их усаар угаана.",
    steps: ["Хийгээ сонгож, урвалж ба катализаторыг тодорхойлно", "Багаж угсарна: колбо + юүлүүр (иш нь шингэнд дүрэгдсэн эсвэл цорготой) + хий дамжуулах хоолой", "Хийн нягт, уусах чанарт тохирох цуглуулах аргыг сонгоно", "Урвалыг эхлүүлж хий цуглуулна", "Таних сорил хийж ажиглалтаа бүртгэнэ", "Хийн тариураар 2-оос дээш нөхцөлд (концентраци, катализатор) V(t) графикийг авна", "Урвалын хурдыг харьцуулж дүгнэнэ"],
    params: [
      { k: "gas", n: "Гарган авах хий", opts: Object.keys(GAS).map((k) => [k, GAS[k].n]), v: "o2p" },
      { k: "fun", n: "Юүлүүр", opts: [["drop", "Цоргот (дусаагч) юүлүүр"], ["long", "Урт иштэй — шингэнд дүрсэн"], ["short", "Богино иштэй — шингэнээс дээш"]], v: "long" },
      { k: "coll", n: "Цуглуулах арга", opts: Object.keys(COLL).map((k) => [k, COLL[k]]), v: "water" },
      { k: "conc", n: "Уусмалын концентраци", opts: Object.keys(CONC).map((k) => [k, CONC[k].n]), v: "mid" },
      { k: "solid", n: "Хатуу бодис: MnO₂ / Zn / CaCO₃ / KMnO₄", u: "г", min: 0, max: 1, step: 0.1, v: 0.5 },
      { k: "test", n: "Таних сорил", opts: Object.keys(TEST).map((k) => [k, TEST[k]]), v: "glow" },
    ],
    actions: [{ k: "start", n: "Урвал эхлүүлэх", icon: "play", pri: true }, { k: "test", n: "Сорил хийх", icon: "fire" }, { k: "clear", n: "Графикийг цэвэрлэх", icon: "reset" }],
    chart: { x: "Хугацаа, с", y: "Хийн эзлэхүүн, мл", xr: [0, 150], yr: [0, 110] },
    cols: ["Хий / туршилт", "Нөхцөл / сорил", "Хэмжилт / ажиглалт", "Дүгнэлт"],
    view: { pos: [-0.3, 6.2, 12.2], target: [-0.3, 1.3, 0.1] },
    reset() { K.clear(); S = fresh(); spl.position.set(...SPR); spl.rotation.z = 0; sfl.rotation.z = -Math.PI / 2 + 0.4; showTJ(false); sfl.visible = false; flash.visible = false; lw.g.position.set(...LWP); lw.setColor("#f1f5f9", 0.25); cover.position.set(CX + 0.35, 1.44, CZ); klp.set(0); setup(); chartRuns(); X.result(null); },
    onParam, onAction: act,
    tick(dt, t) {
      K.run(dt); K.next(act);
      const r = S.run; if (!r) return;
      const ds = dt * 8; r.t += ds; let dn = 0; // үүссэн хийн моль (×8 хурдасгасан)
      if (r.gk === "o2p") { const k = 0.0003 + 0.1 * r.m; const d = Math.min(r.nA, k * r.nA * ds); r.nA -= d; dn = d / 2; }
      else if (r.gk === "o2k") { r.T += (480 - r.T) * Math.min(1, ds / 25); const k = r.T > 220 ? 0.045 * (r.T - 220) / 260 : 0; const d = Math.min(r.nA, k * r.nA * ds); r.nA -= d; dn = d / 2; }
      else { const M = r.gk === "h2" ? 65.4 : 100.1, kk = r.gk === "h2" ? 1.1e-4 : 2.0e-4, cH = r.nH / 0.005; const rate = r.mS > 0 && r.nH > 0 ? kk * cH * Math.pow(r.mS, 2 / 3) : 0; dn = Math.min(rate * ds, r.nH / 2, r.mS / M); r.nH -= 2 * dn; r.mS -= dn * M; }
      const Vd = dn * 24000, fe = r.gk !== "o2k" && r.fun === "short" ? 0.45 : 1, ce = EFF[r.coll][r.g][0];
      r.Vp += Vd * fe; r.Vc = Math.min(100, r.Vc + Vd * fe * ce); // тариур, хийн сав хоёулаа 100 мл
      const rateMl = Vd / Math.max(1e-6, ds); fbub.set(r.gk === "o2k" ? 0 : c01(rateMl / 2.5)); wbub.set(r.coll === "water" ? c01(rateMl * fe / 2) : 0);
      if (r.t - r.lastP >= 2) { r.lastP = r.t; r.pts.push([+r.t.toFixed(1), +r.Vc.toFixed(1)]); X.plot(Math.min(4, S.runs.slice(-5).indexOf(r)), +r.t.toFixed(1), +r.Vc.toFixed(1)); }
      render();
      const left = r.gk === "o2p" || r.gk === "o2k" ? r.nA : Math.min(r.nH, r.mS / (r.gk === "h2" ? 65.4 : 100.1));
      if (r.t >= 150 || left < Math.max(1e-6, 0.015 * (r.n0 || 0)) || (r.t > 20 && rateMl < 0.004)) finish();
    },
    read: () => { const r = S.run, j = S.jar; const out = [["Хий", G().g], ["Арга", { water: "ус түрэх", up: "хөмөрсөн сав", down: "босоо сав", syr: "тариур" }[X.p.coll]]];
      if (r) out.push(["Хугацаа", nf(r.t, 0), "с"], ["Эзлэхүүн", nf(r.Vc, 1), "мл"]); else if (j) out.push(["Цуглуулсан", nf(j.V, 0), "мл"]);
      if (r && r.gk === "o2k") out.push(["Хуруу шил", nf(r.T, 0), "°C"]); return out; },
    busy: () => K.busy() || !!S.run,
    snap: () => ({ runs: S.runs.map((r) => Object.assign({}, r)), jar: S.jar, tests: S.tests, idn: S.idn }),
    load(s) { if (!s) return; K.clear(); showTJ(false); spl.position.set(...SPR); spl.rotation.z = 0; sfl.visible = false; flash.visible = false; lw.g.position.set(...LWP); lwt.visible = false; klp.set(0); fbub.set(0); wbub.set(0); S.runs = (s.runs || []).filter((r) => r.pts); S.run = null; S.jar = s.jar || null; S.tests = s.tests || []; S.idn = s.idn || {}; setup(); chartRuns(); concl(); },
  };
};

L.sim("schem", (X, mode, sub) => (MODES[mode] || MODES.glass)(X, kit(X), sub));
})();
