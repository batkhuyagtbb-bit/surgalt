/* surgalt.mn — лабораторийн хөдөлгүүр (сургуулийн физик, 6–12-р анги): kphys.
   Горимууд: energy (энерги хадгалагдах хууль), hooke (Гукийн хууль), magnet (соронзны орны шугам), emag (цахилгаан соронзон),
   mirror (гэрлийн ойлт), lens (линзээр дүрс байгуулах), sound (резонансын хоолойгоор дууны хурд), string (утасны тогтсон долгион).
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Бүтэц: P[горим] = (X, sub, K) => инстанс; K = kit(X) — энэ файлын нийтлэг 3D багаж
   (канвас текстур, шугам, хэмжүүрийн дэлгэц, туяа, байрандаа шинэчлэгддэг муруй хоолой — пүрш/ороомог/уян хоолой/утас, ачааны өлгүүр). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const TAU = Math.PI * 2, D2R = Math.PI / 180, G = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const every = (hz) => { let a = 1e9; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const pct = (a, b) => { const e = (a - b) / b * 100; return (e >= 0 ? "+" : "−") + Math.abs(e).toFixed(1) + "%"; };
const MONO = "ui-monospace, Menlo, Consolas, monospace";
function txt(c, s, x, y, px, color = "#e5e7eb", align = "left", w = 700, fam = "Manrope, system-ui, sans-serif") {
  c.font = `${w} ${px}px ${fam}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y);
}
const serBtn = (X, on) => X.act("ser", { disabled: on, on });
const uniq = (a) => new Set(a).size;
const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);

/* ======================= K — нийтлэг 3D багаж ======================= */
function kit(X) {
  const T = X.T, K = {};
  const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; };
  const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
  K.canvas = canvas; K.ctex = ctex;
  K.glowMat = (c, op = 0.85, add = true) => new T.MeshBasicMaterial({ color: X.col(c), transparent: true, opacity: op, blending: add ? T.AdditiveBlending : T.NormalBlending, depthWrite: false, toneMapped: false });
  K.emMat = (c, ei = 0, o = {}) => new T.MeshStandardMaterial({ color: X.col(o.base || c), emissive: X.col(c), emissiveIntensity: ei, roughness: o.r ?? 0.35, metalness: o.m ?? 0 });
  // at(obj, [lx,ly,lz]) — объектын локал цэгийг X.g-ийн координатад
  K.at = (o, p = [0, 0, 0]) => { o.updateWorldMatrix(true, false); const v = new T.Vector3(p[0], p[1], p[2]); o.localToWorld(v); return [v.x, v.y, v.z]; };
  // tex(w, h, draw(ctx, w, h)) → {tex, cv, ctx, redraw(fn?)}
  K.tex = (w, h, draw) => { const cv = canvas(w, h), ctx = cv.getContext("2d"), tex = ctex(cv); const R = { tex, cv, ctx, redraw(fn = draw) { if (fn) fn(ctx, w, h); tex.needsUpdate = true; } }; R.redraw(); return R; };
  // plane(w, h, tex, {lit, tr, side}) — +z тийш харсан хавтгай
  K.plane = (w, h, tex, o = {}) => new T.Mesh(new T.PlaneGeometry(w, h), o.lit
    ? new T.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.7, transparent: !!o.tr, side: o.side === 2 ? T.DoubleSide : T.FrontSide })
    : new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.tr, side: o.side === 2 ? T.DoubleSide : T.FrontSide }));
  // ruler(уртСм, {w, mm, every, unit:"mm", rev, bg}) — хуваарьтай шугам (урт нь x тэнхлэгээр, тэг нь зүүн үзүүрт: x = −урт/2)
  K.ruler = (lenCm, o = {}) => {
    const ppc = o.ppc || Math.max(6, Math.min(16, Math.floor(2000 / lenCm))), PAD = 8, W = Math.round(lenCm * ppc) + 2 * PAD, H = o.hpx || 56, ev = o.every || 10;
    const tx = K.tex(W, H, (c) => {
      c.fillStyle = o.bg || "#f8f3e6"; c.fillRect(0, 0, W, H); c.fillStyle = "#1f2937";
      const n = o.mm ? lenCm * 10 : lenCm;
      for (let i = 0; i <= n; i++) {
        const cm = o.mm ? i / 10 : i, x = PAD + cm * ppc, big = o.mm ? i % 10 === 0 : i % 10 === 0 || ev === 1, mid = o.mm ? i % 5 === 0 : i % 5 === 0;
        c.fillRect(x - 0.6, 0, big ? 1.7 : 1.1, big ? H * 0.44 : mid ? H * 0.32 : H * 0.2);
        if (Number.isInteger(cm) && cm % ev === 0) { const v = o.rev ? lenCm - cm : cm; txt(c, String(o.unit === "mm" ? v * 10 : v), x, H * 0.74, H * 0.34, "#1f2937", "center", 700); }
      }
    });
    const m = K.plane(W / ppc / 10, o.w || 0.3, tx.tex, { lit: true }); m.userData.len = lenCm / 10; return m;
  };
  // cable(a, b, c, {sag, r, dz}) — тавцан дээр унжсан хөдөлгөөнгүй утас
  K.cable = (a, b, c = "#1f2937", o = {}) => {
    const sag = o.sag ?? 0.5, lo = o.lo ?? 0.05, m = [(a[0] + b[0]) / 2, Math.max(lo, Math.min(a[1], b[1]) - sag), (a[2] + b[2]) / 2 + (o.dz || 0)];
    const q = (p, t) => [lerp(p[0], m[0], 0.5), Math.max(lo, lerp(p[1], m[1], t)), lerp(p[2], m[2], 0.5)];
    return X.add(X.tube([a, q(a, 0.7), m, q(b, 0.7), b], o.r || 0.032, c, { r: 0.45, seg: 40 }));
  };
  // curve({n, rs, r, color, metal, ref}) → {mesh, r, set(fn(t, out), m?)} — геометрээ ДАХИН ҮҮСГЭХГҮЙ, оройнуудаа байранд нь шинэчилдэг хоолой
  //   (пүрш, ороомог, уян хоолой, чичрэх утас). fn нь t∈[0,1]-д out[0..2]-д цэг бичнэ; ref — хөндлөн огтлолын чиглүүлэгч вектор (шүргэгчтэй параллель байж болохгүй)
  K.curve = (o = {}) => {
    const n = o.n || 80, rs = o.rs || 6, ref = o.ref || [0, 1, 0], NV = (n + 1) * rs;
    const pos = new Float32Array(NV * 3), nor = new Float32Array(NV * 3), idx = new (NV > 65535 ? Uint32Array : Uint16Array)(n * rs * 6), P = new Float32Array((n + 1) * 3), tmp = [0, 0, 0];
    const CS = [], SN = []; for (let j = 0; j < rs; j++) { CS.push(Math.cos(j / rs * TAU)); SN.push(Math.sin(j / rs * TAU)); }
    let q = 0; for (let i = 0; i < n; i++) for (let j = 0; j < rs; j++) { const a = i * rs + j, b = i * rs + (j + 1) % rs; idx[q++] = a; idx[q++] = a + rs; idx[q++] = b; idx[q++] = b; idx[q++] = a + rs; idx[q++] = b + rs; }
    const geo = new T.BufferGeometry(), pa = new T.BufferAttribute(pos, 3), na = new T.BufferAttribute(nor, 3);
    geo.setAttribute("position", pa); geo.setAttribute("normal", na); geo.setIndex(new T.BufferAttribute(idx, 1)); geo.boundingSphere = new T.Sphere(new T.Vector3(), 1e4);
    const mesh = new T.Mesh(geo, o.mat || X.mat(o.color || "#374151", { r: o.rough ?? 0.45, m: o.metal ? 0.8 : 0, side: 2 })); mesh.frustumCulled = false;
    const C = { mesh, r: o.r || 0.03, n, set(fn, m = n) {
      m = Math.min(n, m); const r = C.r;
      for (let i = 0; i <= m; i++) { fn(i / m, tmp); P[3 * i] = tmp[0]; P[3 * i + 1] = tmp[1]; P[3 * i + 2] = tmp[2]; }
      for (let i = 0; i <= m; i++) {
        const a = Math.max(0, i - 1) * 3, b = Math.min(m, i + 1) * 3;
        let tx = P[b] - P[a], ty = P[b + 1] - P[a + 1], tz = P[b + 2] - P[a + 2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
        let nx = ref[1] * tz - ref[2] * ty, ny = ref[2] * tx - ref[0] * tz, nz = ref[0] * ty - ref[1] * tx, nl = Math.hypot(nx, ny, nz);
        if (nl < 1e-6) { nx = 1; ny = 0; nz = 0; nl = 1; } nx /= nl; ny /= nl; nz /= nl;
        const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx;
        for (let j = 0; j < rs; j++) { const k = (i * rs + j) * 3, vx = CS[j] * nx + SN[j] * bx, vy = CS[j] * ny + SN[j] * by, vz = CS[j] * nz + SN[j] * bz;
          nor[k] = vx; nor[k + 1] = vy; nor[k + 2] = vz; pos[k] = P[3 * i] + r * vx; pos[k + 1] = P[3 * i + 1] + r * vy; pos[k + 2] = P[3 * i + 2] + r * vz; }
      }
      geo.setDrawRange(0, m * rs * 6); pa.needsUpdate = true; na.needsUpdate = true;
    } };
    return C;
  };
  // beam(c, {r, op, solid}) → {mesh, set(a, b, op?)} — гэрлийн туяа (нимгэн цилиндр; solid: цагаан цаасан дээр харагдах энгийн холилт)
  K.beam = (c = "#ff2a2a", o = {}) => {
    const r = o.r || 0.018, geo = new T.CylinderGeometry(r, r, 1, 6, 1, true); geo.translate(0, 0.5, 0); geo.rotateX(Math.PI / 2);
    const base = o.op ?? 0.9, m = K.glowMat(c, base, !o.solid), mesh = new T.Mesh(geo, m); mesh.renderOrder = 6; mesh.frustumCulled = false; X.g.add(mesh);
    const tv = new T.Vector3();
    return { mesh, set(a, b, op) { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); mesh.visible = d > 1e-4 && (op == null || op > 0.003); if (!mesh.visible) return;
      mesh.position.set(a[0], a[1], a[2]); mesh.scale.set(1, 1, d); tv.set(b[0], b[1], b[2]); mesh.lookAt(tv); if (op != null) m.opacity = base * clamp(op, 0, 1); } };
  };
  // meter(x, z, ry, {label, w, h, d, tag, color}) → {g, d, set(том, жижиг, өнгө)} — дижитал хэмжүүр (заалт өөрчлөгдөхөд л дахин зурна)
  K.meter = (x, z, ry = 0, o = {}) => {
    const w = o.w || 2.4, h = o.h || 1.4, d = X.device({ w, h, d: o.d || 1.3, color: o.color || "#e9edf3", label: o.label || "", labelY: h * 0.17, screen: { w: w * 0.84, h: h * 0.46, y: h * 0.66, px: 384, bg: o.bg }, knobs: o.knobs || [] });
    X.add(d.g, x, 0, z, ry); X.tag(d.g, o.tag || o.label || "Хэмжүүр");
    let last = "";
    return { g: d.g, d, set(big, small = "", c = "#7dffb2") { const k = big + "|" + small + c; if (k === last) return; last = k;
      d.scr.set((cx, W, H) => { txt(cx, big, W / 2, small ? H * 0.4 : H / 2, Math.min(H * 0.5, W / (Math.max(5, String(big).length) * 0.62)), c, "center", 700, MONO); if (small) txt(cx, small, W / 2, H * 0.83, H * 0.16, "#9fb3a8", "center", 700); }); } };
  };
  // hanger(nMax, {r, th}) → {g, len, set(n)} — дэгээтэй өлгүүр (дээд дэгээ y=0) ба зүсэлттэй ачаанууд
  K.hanger = (nMax = 10, o = {}) => {
    const g = new T.Group(), th = o.th || 0.09, r = o.r || 0.22, len = nMax * th + 0.36;
    const rod = X.cyl(0.02, 0.02, len, "#c7ccd4", { m: 0.85, r: 0.25 }); rod.position.y = -len; g.add(rod);
    const hook = new T.Mesh(new T.TorusGeometry(0.05, 0.013, 6, 14), X.mat("#c7ccd4", { m: 0.85, r: 0.25 })); hook.position.y = 0.04; g.add(hook);
    const base = X.cyl(r, r, 0.06, "#b08d2a", { m: 0.85, r: 0.3 }); base.position.y = -len; g.add(base);
    const discs = Array.from({ length: nMax }, (_, i) => { const d = X.cyl(r, r, th * 0.9, i % 2 ? "#c9a227" : "#d8b63a", { m: 0.85, r: 0.3 }); d.position.y = -len + 0.065 + i * th; d.visible = false; g.add(d); return d; });
    return { g, len, set(n) { discs.forEach((d, i) => (d.visible = i < n)); } };
  };
  return K;
}

const P = {};

/* ======================= energy — энерги хадгалагдах хууль ======================= */
P.energy = (X, sub, K) => {
  const T = X.T, HL = 0.5, SL = 0.55, FL = 0.25, SR = 0.55, HR = 0.5, XT = SL + FL + SR, FW = 0.02, XG1 = SL + FL / 2;
  // Замын хэлбэр (м): зүүн налуу → тэгш хэсэг → баруун налуу (косинусан, гөлгөр)
  const yT = (x) => x < SL ? HL * (1 + Math.cos(Math.PI * x / SL)) / 2 : x <= SL + FL ? 0 : HR * (1 - Math.cos(Math.PI * (x - SL - FL) / SR)) / 2;
  const dyT = (x) => x < SL ? -HL * Math.PI / (2 * SL) * Math.sin(Math.PI * x / SL) : x <= SL + FL ? 0 : HR * Math.PI / (2 * SR) * Math.sin(Math.PI * (x - SL - FL) / SR);
  const xStart = (h) => SL / Math.PI * Math.acos(clamp(2 * h / HL - 1, -1, 1));
  const xGate2 = (h) => SL + FL + SR / Math.PI * Math.acos(clamp(1 - 2 * h / HR, -1, 1));
  const X0 = -XT * 5, Y0 = 0.6, TZ = 0.3;
  /* ---- 3D ---- */
  X.add(X.rbox(XT * 10 + 0.7, 0.1, 1.6, 0.03, "#8b6b43", { r: 0.7 }), 0, 0, TZ);
  const sh = new T.Shape(), NS = 96;
  for (let i = 0; i <= NS; i++) { const x = XT * i / NS, wx = X0 + x * 10, wy = Y0 + yT(x) * 10; if (i) sh.lineTo(wx, wy); else sh.moveTo(wx, wy); }
  for (let i = NS; i >= 0; i--) { const x = XT * i / NS; sh.lineTo(X0 + x * 10, Y0 + yT(x) * 10 - 0.16); }
  const tg = new T.ExtrudeGeometry(sh, { depth: 0.9, bevelEnabled: false, curveSegments: 1 }); tg.translate(0, 0, -0.45);
  const track = X.add(new T.Mesh(tg, X.mat("#b9c0c9", { m: 0.55, r: 0.35 })), 0, 0, TZ); X.tag(track, "Муруй зам (хөнгөн цагаан, 1.35 м)");
  for (let i = 0; i <= 10; i++) { const x = XT * i / 10, h = Y0 + yT(x) * 10 - 0.25; if (h > 0.04) X.add(X.box(0.1, h, 0.8, "#6b7280", { m: 0.5, r: 0.4 }), X0 + x * 10 + (i === 0 ? 0.06 : i === 10 ? -0.06 : 0), 0.1, TZ); }
  X.add(X.rbox(0.14, 0.32, 0.8, 0.03, "#dc2626"), X0 + 0.07, Y0 + HL * 10, TZ); X.add(X.rbox(0.14, 0.32, 0.8, 0.03, "#dc2626"), -X0 - 0.07, Y0 + HR * 10, TZ);
  // босоо шугам ба өндрийн заагч
  const RX = X0 - 0.45, RZ = TZ - 0.1;
  X.add(X.box(0.5, Y0 + 5.75, 0.05, "#d6c7a1", { r: 0.7 }), RX, 0, RZ - 0.03); X.add(X.rbox(0.9, 0.1, 0.7, 0.03, "#2b3340"), RX, 0, RZ);
  const rul = K.ruler(55, { w: 0.44, every: 10 }); rul.rotation.z = Math.PI / 2; X.add(rul, RX, Y0 + 2.75, RZ); X.tag(rul, "Босоо шугам (см) — тэг нь замын тэгш хэсгийн түвшинд");
  const hMark = X.add(X.box(0.62, 0.05, 0.1, "#dc2626"), RX, 0, RZ + 0.03);
  const hLine = X.add(new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1, 6), K.glowMat("#f59e0b", 0.55, false)), 0, 0, TZ - 0.6); hLine.rotation.z = Math.PI / 2; hLine.renderOrder = 5;
  // тэрэг
  const cart = X.add(new T.Group(), 0, 0, TZ);
  const cb = X.rbox(0.9, 0.2, 0.56, 0.05, "#2563eb", { r: 0.45 }); cb.position.y = 0.07; cart.add(cb);
  const wheels = [[-0.3, -1], [0.3, -1], [-0.3, 1], [0.3, 1]].map(([wx, s]) => { const w = X.cyl(0.085, 0.085, 0.06, "#111827", { r: 0.6 }); w.rotation.x = Math.PI / 2; w.position.set(wx, 0.085, s > 0 ? 0.3 : -0.36); cart.add(w); return w; });
  const flag = X.box(FW * 10, 0.55, 0.03, "#111827"); flag.position.set(0, 0.27, 0.12); cart.add(flag);
  const wts = [0, 1, 2].map((i) => { const w = X.cyl(0.13, 0.13, 0.1, "#c9a227", { m: 0.85, r: 0.3 }); w.position.set(-0.24, 0.27 + i * 0.105, -0.1); cart.add(w); return w; });
  X.tag(cart, "Тэрэг (2 см өргөн тугтай) — дарж суллах", () => go());
  // гэрлийн хаалга
  function mkGate(tag) {
    const g = X.add(new T.Group(), 0, 0, TZ);
    const posts = [-1, 1].map((s) => { const p = X.cyl(0.04, 0.04, 1, "#c7ccd4", { m: 0.85, r: 0.25 }); p.position.z = s * 0.66; g.add(p); return p; });
    const heads = [-1, 1].map((s) => { const b = X.box(0.2, 0.22, 0.16, "#1f2937", { r: 0.5 }); b.position.z = s * 0.58; g.add(b); return b; });
    const bar = X.box(0.1, 0.07, 1.4, "#374151", { m: 0.4 }); g.add(bar);
    const em = K.emMat("#ef4444", 0.4), led = new T.Mesh(new T.SphereGeometry(0.045, 10, 8), em); g.add(led);
    const bm = X.cyl(0.007, 0.007, 1.0, K.glowMat("#ff3b3b", 0.5)); bm.rotation.x = Math.PI / 2; g.add(bm);
    X.tag(g, tag);
    return { g, set(x) { const wx = X0 + x * 10, wy = Y0 + yT(x) * 10; g.position.x = wx; posts.forEach((p) => (p.scale.y = wy + 1.12)); heads.forEach((b) => (b.position.y = wy + 0.5)); bar.position.y = wy + 1.1; led.position.set(0, wy + 1.21, 0.58); bm.position.set(0, wy + 0.61, -0.5); },
      on(b) { em.emissiveIntensity = b ? 3 : 0.4; bm.visible = !b; } };
  }
  const g1 = mkGate("1-р гэрлийн хаалга (замын доод цэг, h = 0)"), g2 = mkGate("2-р гэрлийн хаалга (баруун налуу, h₂ өндөрт)"); g1.set(XG1);
  // компьютер — энергийн баланс
  const mon = X.monitor({ w: 4.6, h: 2.8 }); X.add(mon.g, 0, 0, -2.4); X.tag(mon.g, "Компьютер — энергийн баланс (бодит хугацаанд)");
  K.cable([X0 + XG1 * 10, 0.12, TZ - 0.7], [0.3, 0.1, -2.3], "#1f2937", { sag: 0.05, dz: -0.2 });
  const lblH = X.label("", hMark, { cls: "big" }), lbl2 = X.label("", g2.g);
  X.label("1-р хаалга", g1.g);

  /* ---- төлөв ---- */
  // TSTOP — энэ хугацааны дараа тэрэг хөдөлсөөр байвал (μ ≈ 0) сурагч гараараа зөөлөн тоормослож зогсооно (энерги нь Q-д орно)
  const TSTOP = 14;
  let st = "idle", x = 0, v = 0, t = 0, Q = 0, v1 = null, v2 = null, hold = 0, turned = false, runP = null, data = [], series = null, monDirty = true, monSt = "";
  const h0 = () => X.p.h0 / 100;
  const gateV = (vv) => { const tb = Math.max(1e-5, Math.round(FW / vv * (1 + X.noise(0.002)) / 1e-5) * 1e-5); return FW / tb; };
  function pose() {
    const y = yT(x); cart.position.set(X0 + x * 10, Y0 + y * 10, TZ); cart.rotation.z = Math.atan(dyT(x));
    const wa = -x * 10 / 0.085; wheels.forEach((w) => (w.rotation.y = wa));
  }
  function place() {
    x = xStart(h0()); v = 0; Q = 0; t = 0; pose();
    const hy = Y0 + h0() * 10; hMark.position.y = hy; hLine.position.set(0, hy + 0.3, TZ - 0.62); hLine.scale.y = XT * 10;
    g2.set(xGate2(X.p.h2 / 100)); lblH.set(`h₀ = ${X.p.h0} см`); lbl2.set(`2-р хаалга · h₂ = ${X.p.h2} см`);
    const n = clamp(Math.round((X.p.m - 0.25) / 0.25), 0, 3); wts.forEach((w, i) => (w.visible = i < n));
    monDirty = true;
  }
  function go() {
    if (st === "run" || st === "hold") return false;
    place(); st = "hold"; hold = 0; v1 = v2 = null; turned = false; runP = { h0: X.p.h0, mu: X.p.mu, m: X.p.m, h2: X.p.h2 }; X.step(1); return true;
  }
  function phys(dt) {
    const n = Math.ceil(dt / 0.0004), ds = dt / n, mu = X.p.mu, m = X.p.m, xg2 = xGate2(X.p.h2 / 100);
    for (let i = 0; i < n; i++) {
      const s = dyT(x), cs = 1 / Math.sqrt(1 + s * s), drive = -G * s * cs, fr = mu * G * cs, cb = t > TSTOP ? Math.min(3, (t - TSTOP) * 1.5) : 0; let a;
      if (Math.abs(v) < 1e-7) { if (Math.abs(drive) <= fr + 1e-9) { v = 0; return true; } a = drive - Math.sign(drive) * fr; } else a = drive - Math.sign(v) * fr - cb * v;
      const vo = v, xo = x; v += a * ds; if (vo * v < 0 && Math.abs(drive) <= fr) v = 0;
      const vm = (vo + v) / 2; x += vm * cs * ds; Q += (fr * Math.abs(vm) + cb * vm * vm) * m * ds; t += ds;
      // тоормослолтын үед доод тэгш хэсэгт бараг зогсоход бүрэн зогсооно (μ = 0 үед ч)
      if (cb > 0 && Math.abs(v) < 0.004 && Math.abs(s) < 0.02) { Q += 0.5 * m * v * v; v = 0; return true; }
      if (v1 == null && xo < XG1 && x >= XG1) { v1 = gateV(Math.abs(v)); X.step(2); }
      if (v2 == null && xo < xg2 && x >= xg2) v2 = gateV(Math.abs(v));
      if (vo > 0 && v <= 0) turned = true;
      x = clamp(x, 0.0005, XT - 0.0005);
    }
    return false;
  }
  const replot = () => X.plotSet(0, data.filter((d) => d.mu === X.p.mu).map((d) => [d.h / 100, +(d.v1 * d.v1).toFixed(4)]).sort((a, b) => a[0] - b[0]));
  function rec() {
    if (v1 == null || !runP) { X.note("Эхлээд тэргийг суллаж 1-р хаалгаар хурдыг хэмжинэ үү", true); return; }
    const p = runP, E0 = p.m * G * p.h0 / 100, Ek = 0.5 * p.m * v1 * v1;
    data.push({ h: p.h0, mu: p.mu, m: p.m, v1, v2, h2: p.h2 });
    X.row([p.h0, p.mu, +v1.toFixed(3), +(v1 * v1).toFixed(3), +E0.toFixed(3), +Ek.toFixed(3), p.h2, v2 != null ? +v2.toFixed(3) : "—"]);
    replot(); X.step(3); analyze();
  }
  function analyze() {
    const ds = data.filter((d) => d.mu === X.p.mu); if (uniq(ds.map((d) => d.h)) < 3) return;
    const f = X.linfit(ds.map((d) => [d.h / 100, d.v1 * d.v1])); if (!f) return;
    const gE = f.a / 2, eta = mean(ds.map((d) => 0.5 * d.v1 * d.v1 / (G * d.h / 100))), w2 = ds.filter((d) => d.v2 != null && d.h2 > 0);
    X.step(4); if (uniq(data.map((d) => d.mu)) > 1) X.step(5);
    let s = `v₁²–h₀ шулууны налалт ${f.a.toFixed(2)} м/с² → <b>g = налалт/2 = ${gE.toFixed(2)} м/с²</b> (хүлээн зөвшөөрөгдсөн ${G}, зөрүү ${pct(gE, G)}), R² = ${f.r2.toFixed(4)}. Доод цэгт потенциал энергийн дунджаар <b>${(eta * 100).toFixed(1)}%</b> нь кинетик энерги болсон`;
    s += X.p.mu <= 0.002 ? " — үрэлт бараг үгүй тул механик энерги хадгалагдаж байна." : `, үлдсэн ${((1 - eta) * 100).toFixed(1)}% нь үрэлтээр дулаан (Q) болжээ (μ = ${X.p.mu}).`;
    if (w2.length) s += ` 2-р хаалган дээр (½v₂² + gh₂)/(gh₀) = ${mean(w2.map((d) => (0.5 * d.v2 * d.v2 + G * d.h2 / 100) / (G * d.h / 100))).toFixed(3)}.`;
    X.result(s);
  }
  const tk = every(10);
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, m = X.p.m, E0 = Math.max(1e-6, m * G * h0()), pe = m * G * yT(x), ke = 0.5 * m * v * v;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "ЭНЕРГИЙН БАЛАНС", 34, 50, 36, "#e2e8f0", "left", 800); txt(c, `m = ${m} кг · h₀ = ${X.p.h0} см · μ = ${X.p.mu}`, W - 34, 50, 26, "#94a3b8", "right", 700);
    const rows = [["Eₚ = mgh", pe, "#38bdf8"], ["Eₖ = ½mv²", ke, "#f97316"], ["Q (дулаан)", Q, "#ef4444"], ["Нийт", pe + ke + Q, "#22c55e"]], rh = (H - 210) / 4;
    rows.forEach(([n, val, cc], i) => { const y = 100 + i * rh, bh = rh * 0.62; txt(c, n, 34, y + bh / 2, 30, "#cbd5e1", "left", 700); c.fillStyle = "#1e293b"; c.fillRect(270, y, W - 500, bh); c.fillStyle = cc; c.fillRect(270, y, (W - 500) * clamp(val / E0, 0, 1.04), bh); txt(c, val.toFixed(3) + " Ж", W - 34, y + bh / 2, 32, "#f8fafc", "right", 700, MONO); });
    txt(c, `v₁ = ${v1 != null ? v1.toFixed(3) + " м/с" : "—"}`, 34, H - 56, 34, "#fde68a", "left", 700, MONO); txt(c, `v₂ = ${v2 != null ? v2.toFixed(3) + " м/с" : "—"}`, W / 2 - 40, H - 56, 34, "#fde68a", "left", 700, MONO);
    txt(c, st === "run" ? (t > TSTOP ? "тоормослож байна…" : `t = ${t.toFixed(2)} с`) : st === "idle" ? "БЭЛЭН" : st === "hold" ? "…" : "ЗОГССОН", W - 34, H - 56, 30, "#7dffb2", "right", 800);
    mon.refresh(); monDirty = false; monSt = st;
  }
  return {
    title: "Механик энерги хадгалагдах хууль",
    goal: "Муруй замаар өнхрөх тэрэгний хурдыг гэрлийн хаалгаар хэмжиж, потенциал энерги кинетик энергид (мөн буцаад) шилжихийг шалгах; үрэлтийн улмаас дулаан болон алдагдах энергийг тооцоолох.",
    kit: ["U хэлбэрийн муруй зам 1.35 м (хөнгөн цагаан)", "Бага үрэлттэй тэрэг, 2 см өргөн тугтай", "Нэмэлт ачаа 0.25 кг × 3", "Гэрлийн хаалга 2 ш, таймер (0.01 мс)", "Босоо шугам (см)", "Компьютер — энергийн баланс"],
    theory: "<p>Потенциал энерги <b>E<sub>p</sub> = mgh</b>, кинетик энерги <b>E<sub>k</sub> = ½mv²</b>. Үрэлтгүй үед бүрэн механик энерги хадгалагдана: mgh₀ = ½mv² + mgh ⇒ <b>v² = 2g(h₀ − h)</b> — массаас хамаарахгүй.</p><p>Гэрлийн хаалга d = 2 см өргөн туг туяаг хаасан хугацаа t-г хэмжинэ: <b>v = d / t</b>.</p><p>Үрэлттэй үед механик энергийн хэсэг дулаан болно: mgh₀ = E<sub>k</sub> + E<sub>p</sub> + Q, Q = F<sub>үр</sub>·s = μmg·cos θ·s. Дулааныг оролцуулсан <b>бүрэн энерги үргэлж хадгалагдана</b>; тэрэг эхний өндөртөө дахин хүрч чадахгүй.</p>",
    safety: "Замыг тавцан дээр бат бэх тогтооно. Төгсгөлийн улаан тулгуурыг шалгаж, тэрэг замаас гарч унахаас сэргийлнэ. Хуруугаа дугуй, замын хооронд бүү хавчуул.",
    steps: ["Тэргийг зүүн налуугийн h₀ өндөрт байрлуулна (босоо шугамаар уншина)", "«Суллах» — тэрэг анхны хурдгүй хөдөлнө", "1-р хаалга доод цэгийн хурд v₁-ийг, 2-р хаалга h₂ өндөр дэх v₂-ыг хэмжинэ", "«Бүртгэх» — h₀-ыг өөрчилж дор хаяж 4 удаа давтана", "v₁²–h₀ графикийн налалтаас g-г олж, E<sub>k</sub>/E<sub>p</sub> харьцааг үнэлнэ", "Үрэлтийн коэффициент μ-г ихэсгэж давтан, дулаан болсон энерги Q-г харьцуулна"],
    params: [{ k: "h0", n: "Суллах өндөр h₀", u: "см", min: 8, max: 45, step: 1, v: 30 }, { k: "h2", n: "2-р хаалганы өндөр h₂", u: "см", min: 0, max: 35, step: 1, v: 12 },
      { k: "m", n: "Тэрэгний масс m", u: "кг", min: 0.25, max: 1.0, step: 0.25, v: 0.5 }, { k: "mu", n: "Үрэлтийн коэффициент μ", min: 0, max: 0.06, step: 0.005, v: 0.005 }],
    actions: [{ k: "go", n: "Суллах", pri: true, icon: "play" }, { k: "ser", n: "Цуврал (h₀ = 10…45 см)", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "h₀, м", y: "v₁², м²/с²", type: "scatter", fit: true },
    cols: ["h₀, см", "μ", "v₁, м/с", "v₁², м²/с²", "Eₚ₀, Ж", "Eₖ₁, Ж", "h₂, см", "v₂, м/с"],
    view: { pos: [0.4, 6.8, 17.6], target: [-0.3, 2.7, 0] },
    reset() { st = "idle"; v1 = v2 = null; runP = null; data = []; series = null; serBtn(X, false); X.plotClear(); X.result(null); X.step(0); place(); g1.on(false); g2.on(false); drawMon(); },
    onParam(k) {
      if (k === "h2" && st === "run") { g2.set(xGate2(X.p.h2 / 100)); lbl2.set(`2-р хаалга · h₂ = ${X.p.h2} см`); }
      else { if (series) { series = null; serBtn(X, false); X.note("Параметр өөрчлөгдсөн тул цуврал хэмжилт зогслоо"); } st = "idle"; place(); }
      if (k === "mu") { replot(); X.result(null); analyze(); }
      monDirty = true;
    },
    onAction(k) {
      if (k === "go") go();
      else if (k === "ser") { series = { hs: [10, 17, 24, 31, 38, 45], i: 0, go: false }; serBtn(X, true); st = "idle"; }
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (series) {
        if (!series.go && st !== "run" && st !== "hold") { if (series.i >= series.hs.length) { series = null; serBtn(X, false); st = "idle"; place(); } else { X.setParam("h0", series.hs[series.i]); go(); series.go = true; } }
        else if (series.go && st === "run" && v1 != null && (v2 != null || turned || t > 2.5)) { rec(); series.i++; series.go = false; st = "end"; }
      }
      if (st === "hold") { hold += dt; if (hold > 0.3) st = "run"; }
      else if (st === "run") { if (phys(dt)) st = "end"; else if (t > 60) { v = 0; st = "end"; } }
      pose();
      const xg2 = xGate2(X.p.h2 / 100); g1.on(st === "run" && Math.abs(x - XG1) < 0.014); g2.on(st === "run" && Math.abs(x - xg2) < 0.014);
      // монитор: хөдөлгөөний үед 10 Гц, бусад үед зөвхөн төлөв/параметр өөрчлөгдөхөд нэг удаа
      if (st === "run" || st === "hold" ? tk(dt) : monDirty || st !== monSt) drawMon();
    },
    read: () => { const m = X.p.m, pe = m * G * yT(x), ke = 0.5 * m * v * v; return [["Өндөр h", (yT(x) * 100).toFixed(1), "см"], ["Хурд v", Math.abs(v).toFixed(2), "м/с"], ["Eₚ", pe.toFixed(3), "Ж"], ["Eₖ", ke.toFixed(3), "Ж"], ["Q (дулаан)", Q.toFixed(3), "Ж"], ["Нийт", (pe + ke + Q).toFixed(3), "Ж"], ["v₁", v1 != null ? v1.toFixed(3) : "—", "м/с"], ["v₂", v2 != null ? v2.toFixed(3) : "—", "м/с"]]; },
    busy: () => st === "run" || st === "hold" || !!series,
    snap: () => ({ data: data.slice(-40), v1, v2, runP }),
    load(s) { if (!s) return; data = s.data || []; v1 = s.v1 ?? null; v2 = s.v2 ?? null; runP = s.runP || null; monDirty = true; replot(); analyze(); },
  };
};

/* ======================= hooke — Гукийн хууль ======================= */
P.hooke = (X, sub, K) => {
  const T = X.T, MH = 0.05, MS = 0.012, M1 = 0.05, TX = -0.45, TY = 10.0, TZ = 0.35, L0 = 1.2, RT = TY - 0.5, TURNS = 22;
  // [нэр, k (Н/м), уян харимхайн хязгаар (Н), өнгө, ороодсын радиус (дм), утасны радиус (дм)]
  const SPR = { a: ["Зөөлөн пүрш (15 Н/м)", 15, 4.2, "#aab2bd", 0.17, 0.011], b: ["Дунд пүрш (28 Н/м)", 28, 5.2, "#c9a227", 0.15, 0.014], c: ["Хатуу пүрш (50 Н/м)", 50, 99, "#64748b", 0.13, 0.018], u: ["Үл мэдэгдэх пүрш", Math.round(18 + Math.random() * 20), 99, "#b45309", 0.15, 0.014] };
  const kTrue = {}; for (const k in SPR) kTrue[k] = SPR[k][1] * (1 + X.rand(-0.025, 0.025));
  /* ---- 3D ---- */
  const stand = X.stand(11); X.add(stand.g, 0.6, 0, 0); X.tag(stand.g, "Штатив, хавчаар");
  stand.clamp(TY + 0.11, 0.9, -Math.PI / 2);
  const spr = K.curve({ n: TURNS * 16, rs: 6, r: 0.014, color: "#aab2bd", metal: true }); spr.mesh.position.set(TX, TY, TZ); X.g.add(spr.mesh); X.tag(spr.mesh, "Пүрш");
  const ld = X.add(new T.Group(), TX, TY - L0, TZ);
  const ptr = X.box(0.5, 0.03, 0.03, "#dc2626"); ptr.position.set(0.28, -0.015, 0); ld.add(ptr);
  ld.add(X.cyl(0.07, 0.07, 0.04, "#374151", { m: 0.5 }));
  const hg = K.hanger(12); hg.g.position.y = -0.1; ld.add(hg.g); X.tag(ld, "Өлгүүр (50 г) ба зүсэлттэй ачаа (50 г × n) — дарж ачаа нэмэх", () => { if (series) return; X.setParam("n", X.p.n >= 12 ? 0 : X.p.n + 1); onN(); });
  const lAnchor = new T.Object3D(); lAnchor.position.set(1.7, 0.15, 0); ld.add(lAnchor);
  // шугам (мм хуваарьтай, тэг нь дээд талдаа)
  const RX = TX + 0.77;
  X.add(X.box(0.5, RT + 0.15 - 0.22, 0.04, "#d6c7a1", { r: 0.7 }), RX, 0.22, TZ - 0.04); X.add(X.rbox(0.7, 0.12, 0.5, 0.03, "#2b3340"), RX, 0.22, TZ - 0.04);
  const rul = K.ruler(60, { mm: true, w: 0.44, every: 5, unit: "mm", rev: true }); rul.rotation.z = Math.PI / 2; X.add(rul, RX, RT - 3, TZ - 0.015); X.tag(rul, "Шугам (мм хуваарьтай, 0 нь дээд талд)");
  const tm = K.meter(3.5, 1.0, -0.35, { label: "Секундомер", w: 2.3, tag: "Электрон секундомер (0.01 с)" });
  const lblP = X.label("", lAnchor, { cls: "big" });

  /* ---- төлөв ---- */
  let ext = 0, vel = 0, xp = 0, Fmax = 0, warned = false, osc = null, T10 = null, lRef = 70, data = [], series = null, drawnL = -1, wait = 0;
  const kk = () => kTrue[X.p.sp], F = () => X.p.n * M1 * G, meff = () => MH + X.p.n * M1 + MS / 3, xeq = () => F() / kk() + xp;
  const lNow = () => 70 + ext * 1000;
  const settled = () => Math.abs(vel) < 0.003 && Math.abs(ext - xeq()) < 0.0005;
  function drawSpring() {
    const Ld = L0 + ext * 10; if (Math.abs(Ld - drawnL) < 2e-4) return; drawnL = Ld;
    const R = SPR[X.p.sp][4];
    spr.set((t, o) => { const a = TAU * TURNS * t, k = Math.min(1, t / 0.035, (1 - t) / 0.035) * R; o[0] = k * Math.cos(a); o[1] = -Ld * t; o[2] = k * Math.sin(a); });
    ld.position.y = TY - Ld;
  }
  function onN() {
    hg.set(X.p.n); osc = null; const f = F(), lim = SPR[X.p.sp][2];
    if (f > Fmax) { Fmax = f; const np = 0.02 * Math.max(0, Fmax - lim) ** 2; if (np > xp) { xp = np; if (!warned) { warned = true; X.note("Уян харимхайн хязгаар давлаа — пүрш үлдэгдэл хэв гажилттай боллоо", true); X.step(5); } } }
    if (X.p.n > 0) X.step(1);
  }
  function newSpring() {
    xp = 0; Fmax = 0; warned = false; osc = null; T10 = null; spr.r = SPR[X.p.sp][5]; spr.mesh.material = X.mat(SPR[X.p.sp][3], { r: 0.3, m: 0.8, side: 2 });
    onN(); ext = xeq(); vel = 0; drawnL = -1; lRef = 70 + X.noise(0.2);
  }
  const mine = () => data.filter((d) => d.sp === X.p.sp);
  function replot() { const ds = mine().filter((d) => d.T == null); X.plotSet(0, ds.filter((d) => d.lin).map((d) => [d.x, d.F]).sort((a, b) => a[0] - b[0])); X.plotSet(1, ds.filter((d) => !d.lin).map((d) => [d.x, d.F])); }
  function rec(Tm) {
    if (osc && Tm == null) { X.note("Хэлбэлзэл дуусахыг хүлээнэ үү", true); return; }
    if (Tm == null && !settled()) { X.note("Ачаа тогтворжихыг хүлээгээд уншина уу", true); return; }
    const l = Math.round((lNow() + (Tm == null ? X.noise(0.3) : 0)) * 2) / 2, x = l - Math.round(lRef * 2) / 2, f = F();
    data.push({ sp: X.p.sp, n: X.p.n, F: f, x: x / 1000, lin: xp === 0, T: Tm ?? null, me: meff() });
    X.row([SPR[X.p.sp][0].split(" (")[0], X.p.n * 50, +f.toFixed(3), l, x, Tm != null ? +Tm.toFixed(3) : "—"]);
    replot(); X.step(2); analyze();
  }
  function analyze() {
    const ds = mine(), lin = ds.filter((d) => d.lin && d.T == null), over = ds.filter((d) => !d.lin), osd = ds.filter((d) => d.T != null);
    if (uniq(lin.map((d) => d.n)) < 3) return;
    const f = X.linfit(lin.map((d) => [d.x, d.F])); if (!f) return; const k = f.a, nom = SPR[X.p.sp][1]; X.step(3);
    let s = `F–x шулууны налалт → <b>k = ${k.toFixed(1)} Н/м</b>` + (X.p.sp === "u" ? ` (үл мэдэгдэх пүршний жинхэнэ хат ≈ ${kTrue.u.toFixed(1)} Н/м, зөрүү ${pct(k, kTrue.u)})` : ` (пүршний нэрлэсэн хат ${nom} Н/м ± 3%, зөрүү ${pct(k, nom)})`) + `, R² = ${f.r2.toFixed(4)} — суналт хүчтэй шууд пропорциональ (Гукийн хууль).`;
    if (over.length) s += ` F > ${SPR[X.p.sp][2]} Н үед цэгүүд шулуунаас хазайв (улбар шар) — <b>уян харимхайн хязгаар</b> давж, пүрш үлдэгдэл хэв гажилттай болсон.`;
    if (osd.length) { const d = osd[osd.length - 1], Tt = TAU * Math.sqrt(d.me / k); s += ` Хэлбэлзэл: T = ${d.T.toFixed(3)} с, онол 2π√(m/k) = ${Tt.toFixed(3)} с (m = ${(d.me * 1000).toFixed(0)} г — өлгүүр, пүршний ⅓ массыг оролцуулсан), зөрүү ${pct(d.T, Tt)}.`; X.step(4); }
    X.result(s);
  }
  const tk = every(10);
  return {
    title: "Гукийн хууль — пүршний хат",
    goal: "Пүршинд өлгөсөн ачааны хүч ба суналтын хамаарлыг хэмжиж F = kx хуулийг шалгах, F–x графикийн налалтаас пүршний хат k-г тодорхойлох; уян харимхайн хязгаар болон пүршин дүүжингийн үеийг судлах.",
    kit: ["Штатив, хавчаар", "Пүрш 3 ш (15, 28, 50 Н/м) ба үл мэдэгдэх пүрш", "Өлгүүр 50 г, зүсэлттэй ачаа 50 г × 12", "Шугам (мм хуваарьтай), заагч сум", "Электрон секундомер"],
    theory: "<p>Уян харимхай хэв гажилтын үед пүршний суналт үйлчлэх хүчтэй шууд пропорциональ: <b>F = k·x</b> (Гукийн хууль). k — пүршний хат (Н/м). Ачаа тэнцвэрт байхад F = mg.</p><p>F–x график координатын эхээр дайрсан шулуун, налалт нь k. Хүч <b>уян харимхайн хязгаараас</b> давбал суналт хурдан өсөж, ачааг авахад пүрш анхны уртдаа эргэж ирэхгүй (үлдэгдэл хэв гажилт).</p><p>Пүршин дүүжингийн үе: <b>T = 2π√(m/k)</b>, энд m = ачаа + өлгүүр + пүршний массын ⅓.</p>",
    safety: "Пүршийг хэт их ачаалж бүү гэмтээ. Ачаа унаж хөл дээр буухаас болгоомжил; пүрш тасарч үсрэхээс нүдээ хамгаал.",
    steps: ["Пүршээ сонгож, ачаагүй (зөвхөн өлгүүртэй) үеийн заалтыг «Бүртгэх» — эхлэл", "Ачааг 50 г-аар нэмнэ (гулсуур эсвэл өлгүүр дээр дарна)", "Тогтворжсоны дараа шугамын заалт l-ийг «Бүртгэх»; дор хаяж 5 ачаанд давтана", "F–x графикийн налалтаас k-г тодорхойлно", "«Хэлбэлзүүлэх» — 10 хэлбэлзлийн хугацаагаар T-г хэмжиж 2π√(m/k)-тай харьцуулна", "Зөөлөн пүршийг 450 г-аас дээш ачаалж уян харимхайн хязгаарыг ажиглана"],
    params: [{ k: "sp", n: "Пүрш", opts: Object.entries(SPR).map(([k, v]) => [k, v[0]]), v: "a" }, { k: "n", n: "Ачааны тоо (50 г тус бүр)", u: "ш", min: 0, max: 12, step: 1, v: 0 }],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "rec" }, { k: "ser", n: "Цуврал (0…500 г)", icon: "timer" }, { k: "osc", n: "Хэлбэлзүүлэх", icon: "play" }],
    chart: { x: "x, м", y: "F, Н", type: "scatter", fit: true, series: [{ n: "Уян харимхай муж", c: "#2563eb" }, { n: "Хязгаараас давсан", c: "#f59e0b" }] },
    cols: ["Пүрш", "m, г", "F, Н", "l, мм", "x, мм", "T, с"],
    view: { pos: [4.6, 7.6, 19.5], target: [0.9, 5.2, 0] },
    reset() { data = []; series = null; serBtn(X, false); X.plotClear(); X.result(null); newSpring(); X.step(0); drawSpring(); tm.set("0.00 с", "БЭЛЭН"); },
    onParam(k) { if (k === "sp") { newSpring(); replot(); X.result(null); analyze(); } else onN(); },
    onAction(k) {
      if (k === "rec") rec();
      else if (k === "ser") { series = { i: 0, go: false }; serBtn(X, true); osc = null; }
      else if (k === "osc") { if (series) return; if (!settled() && !osc) { X.note("Ачаа тогтворжихыг хүлээнэ үү", true); return; } T10 = null; osc = { t: 0, n: 0, t0: 0 }; ext = xeq() + Math.min(0.03, 0.01 + xeq() * 0.25); vel = 0; }
    },
    tick(dt) {
      if (series) {
        if (!series.go) { if (series.i > 10) { series = null; serBtn(X, false); } else { X.setParam("n", series.i); onN(); series.go = true; wait = 0; } }
        else { wait += dt; if (wait > 0.3 && settled()) { rec(); series.i++; series.go = false; } }
      }
      const w2 = kk() / meff(), w = Math.sqrt(w2), z = osc ? 0.004 : series ? 0.8 : 0.3, n = Math.ceil(dt / 0.002), h = dt / n;
      for (let i = 0; i < n; i++) {
        const eq = xeq(), po = ext - eq; vel += (-w2 * po - 2 * z * w * vel) * h; ext += vel * h;
        if (osc) { osc.t += h; const d = ext - eq;
          if (po < 0 && d >= 0) { const tc = osc.t - h + (-po) / (d - po) * h; if (osc.n === 0) osc.t0 = tc; else if (osc.n === 10) { T10 = tc - osc.t0 + X.noise(0.01); osc = null; rec(T10 / 10); break; } osc.n++; } }
      }
      drawSpring();
      if (tk(dt)) {
        if (osc) tm.set((osc.n ? osc.t - osc.t0 : 0).toFixed(2) + " с", `хэлбэлзэл ${Math.max(0, osc.n - 1)} / 10`); else if (T10 != null) tm.set(`10T = ${T10.toFixed(2)} с`, `T = ${(T10 / 10).toFixed(3)} с`); else tm.set("0.00 с", "БЭЛЭН");
        lblP.set(`l = ${lNow().toFixed(1)} мм`);
      }
    },
    read: () => { const x = lNow() - lRef; return [["Ачаа m", String(X.p.n * 50), "г"], ["Хүч F = mg", F().toFixed(3), "Н"], ["Заалт l", lNow().toFixed(1), "мм"], ["Суналт x", x.toFixed(1), "мм"], ["F / x", X.p.n > 0 && x > 1 ? (F() / (x / 1000)).toFixed(1) : "—", "Н/м"], ["Үе T", T10 != null ? (T10 / 10).toFixed(3) : "—", "с"]]; },
    busy: () => !!osc || !!series || !settled(),
    snap: () => ({ data: data.slice(-50), xp, Fmax, T10 }),
    load(s) { if (!s) return; data = s.data || []; xp = s.xp || 0; Fmax = s.Fmax || 0; T10 = s.T10 ?? null; hg.set(X.p.n); replot(); analyze(); },
  };
};

/* ======================= magnet — соронзны орны шугам ======================= */
P.magnet = (X, sub, K) => {
  const T = X.T, KM = 1e-7, MOM = 5.0, LM = 0.15, DP = 0.12, QP = MOM / DP, EPS2 = 0.005 ** 2, BE = 1.8e-5, BW = 1.0, BH = 0.6, YB = 0.064, HWM = 0.0175;
  const CFG = { one: "Нэг соронз", ns: "Хоёр соронз: N–S (эсрэг туйл)", nn: "Хоёр соронз: N–N (ижил туйл)" };
  let poles = [], mags = [], seed = 12345;
  const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  function layout() {
    const c = X.p.cfg, g = X.p.gap / 100; poles = []; mags = [];
    if (c === "one") mags.push([0, 1]); else { const cx = g / 2 + LM / 2; mags.push([-cx, 1]); mags.push([cx, c === "ns" ? 1 : -1]); }
    for (const [cx, d] of mags) { poles.push([cx + d * DP / 2, 0, QP]); poles.push([cx - d * DP / 2, 0, -QP]); }
  }
  // Хоёр туйлын (соронзон цэнэгийн) загвар: B = (μ₀/4π)·Σ qᵢ·(r − rᵢ)/|r − rᵢ|³
  const fb = [0, 0];
  function field(x, y) { let bx = 0, by = 0; for (const p of poles) { const dx = x - p[0], dy = y - p[1], r2 = dx * dx + dy * dy + EPS2, k = KM * p[2] / (r2 * Math.sqrt(r2)); bx += k * dx; by += k * dy; } fb[0] = bx; fb[1] = by; return fb; }
  const inMag = (x, y, pad = 0) => mags.some(([cx]) => Math.abs(x - cx) < LM / 2 + pad && Math.abs(y) < HWM + pad);
  /* ---- 3D ---- */
  X.add(X.rbox(10.3, 0.06, 6.3, 0.02, "#c9a36b", { r: 0.75 }), 0, 0, 0);
  const PW = 1280, PH = 768, S = PW / BW;
  const ptx = K.tex(PW, PH, null), paper = K.plane(BW * 10, BH * 10, ptx.tex, { lit: true, r: 0.9 }); paper.rotation.x = -Math.PI / 2; X.add(paper, 0, 0.062, 0); X.tag(paper, "Цагаан цаас (см тор) — төмрийн үртэс, орны шугам");
  function mkMag() {
    const g = X.add(new T.Group(), 0, YB, 0), n = X.rbox(LM * 5, 0.2, HWM * 20, 0.02, "#dc2626", { r: 0.4 }), s = X.rbox(LM * 5, 0.2, HWM * 20, 0.02, "#2563eb", { r: 0.4 }); g.add(n, s);
    const tn = X.text("N", { w: 0.3, size: 72, color: "#ffffff" }), ts = X.text("S", { w: 0.3, size: 72, color: "#ffffff" }); tn.rotation.x = ts.rotation.x = -Math.PI / 2; g.add(tn, ts);
    X.tag(g, "Шулуун соронз (15 см, улаан — N туйл, цэнхэр — S туйл)");
    return { g, set(cx, d) { g.position.x = cx * 10; n.position.x = d * LM * 2.5; s.position.x = -d * LM * 2.5; tn.position.set(d * LM * 3, 0.205, 0); ts.position.set(-d * LM * 3, 0.205, 0); } };
  }
  const M1 = mkMag(), M2 = mkMag();
  // луужингууд
  const CPOS = []; for (const x of [-0.4, -0.2, 0, 0.2, 0.4]) for (const y of [-0.22, 0.22]) CPOS.push([x, y]);
  CPOS.push([-0.44, 0], [0.44, 0], [-0.3, 0.11], [0.3, 0.11], [-0.3, -0.11], [0.3, -0.11], [0, 0.1], [0, -0.1], [-0.1, 0.13], [0.1, 0.13], [-0.1, -0.13], [0.1, -0.13]);
  function mkCompass(hot) {
    const g = X.add(new T.Group(), 0, YB, 0); g.add(X.cyl(0.2, 0.2, 0.07, hot ? "#f59e0b" : "#cbd5e1", { m: 0.5, r: 0.35 }));
    const face = X.cyl(0.17, 0.17, 0.075, "#ffffff", { r: 0.6 }); g.add(face);
    const nd = new T.Group(); nd.position.y = 0.085; g.add(nd);
    const a = X.box(0.15, 0.014, 0.045, "#dc2626"); a.position.x = 0.075; nd.add(a); const b = X.box(0.15, 0.014, 0.045, "#334155"); b.position.x = -0.075; nd.add(b);
    const pv = X.cyl(0.02, 0.02, 0.03, "#c9a227", { m: 0.9 }); nd.add(pv);
    X.tag(g, hot ? "Мэдрэгчтэй хамт зөөгдөх луужин" : "Луужин — улаан үзүүр орны чиглэлийг заана");
    return { g, nd, a: Math.PI / 2, om: 0, x: 0, y: 0 };
  }
  const comps = CPOS.map(([x, y]) => { const c = mkCompass(false); c.x = x; c.y = y; c.g.position.set(x * 10, YB, -y * 10); return c; }), pc = mkCompass(true);
  // Холлын мэдрэгч (саваа), тесламетр
  const wand = X.add(new T.Group(), 0, YB, 0); wand.rotation.y = -1.1;
  const blade = X.box(1.3, 0.03, 0.14, "#b9824a", { r: 0.6 }); blade.position.x = 0.65; wand.add(blade);
  const sens = X.box(0.09, 0.034, 0.09, "#111827"); sens.position.x = 0.045; wand.add(sens);
  const hnd = X.cyl(0.09, 0.09, 1.3, "#1f2937", { r: 0.5 }); hnd.rotation.z = -Math.PI / 2; hnd.position.set(1.3, 0.09, 0); wand.add(hnd);
  X.tag(wand, "Холлын мэдрэгч — үзүүр дэх хар цэг дээрх B-г хэмжинэ");
  const tes = K.meter(6.55, -1.5, -0.5, { label: "Тесламетр", w: 2.2, tag: "Тесламетр (Холлын мэдрэгчтэй), нарийвчлал 0.001 мТл" });
  const jack = K.at(tes.g, [-0.8, 0.35, 0.66]);
  const cab = K.curve({ n: 30, rs: 5, r: 0.03, color: "#1f2937" }); X.g.add(cab.mesh);
  const lblB = X.label("", sens, { cls: "big" });
  X.label("Тесламетр", [6.55, 1.75, -1.5]);

  /* ---- зураг: төмрийн үртэс ба орны шугам ---- */
  const lp = [];
  function trace(x, y, sgn) {
    lp.length = 0; lp.push(x, y); const h = 0.004;
    for (let i = 0; i < 900; i++) {
      let b = field(x, y), m = Math.hypot(b[0], b[1]) || 1e-12; const kx = sgn * b[0] / m, ky = sgn * b[1] / m;
      b = field(x + kx * h / 2, y + ky * h / 2); m = Math.hypot(b[0], b[1]) || 1e-12; x += sgn * b[0] / m * h; y += sgn * b[1] / m * h; lp.push(x, y);
      if (Math.abs(x) > BW / 2 + 0.02 || Math.abs(y) > BH / 2 + 0.02) return 0;
      for (const p of poles) if (p[2] * sgn < 0 && (x - p[0]) ** 2 + (y - p[1]) ** 2 < 0.008 ** 2) return 1;
    }
    return 0;
  }
  function drawPaper() {
    const c = ptx.ctx, cx = PW / 2, cy = PH / 2, PX = (x) => cx + x * S, PY = (y) => cy - y * S, show = X.p.show;
    c.fillStyle = "#fbfbf6"; c.fillRect(0, 0, PW, PH);
    for (let i = -10; i <= 10; i++) { c.strokeStyle = i % 2 ? "rgba(100,116,139,.13)" : "rgba(100,116,139,.3)"; c.lineWidth = 1; c.beginPath(); c.moveTo(PX(i * 0.05), 0); c.lineTo(PX(i * 0.05), PH); c.stroke(); if (i % 2 === 0 && Math.abs(i) < 10) txt(c, String(i * 5), PX(i * 0.05) + 4, PH - 12, 15, "#64748b", "left", 700); }
    for (let j = -6; j <= 6; j++) { c.strokeStyle = j % 2 ? "rgba(100,116,139,.13)" : "rgba(100,116,139,.3)"; c.beginPath(); c.moveTo(0, PY(j * 0.05)); c.lineTo(PW, PY(j * 0.05)); c.stroke(); if (j % 2 === 0 && j && Math.abs(j) < 6) txt(c, String(j * 5), 6, PY(j * 0.05) - 10, 15, "#64748b", "left", 700); }
    txt(c, "x, см", PW - 10, PH - 12, 15, "#475569", "right", 800); txt(c, "y, см", 6, 14, 15, "#475569", "left", 800);
    if (show !== "fil") {
      c.strokeStyle = "rgba(29,78,216,.95)"; c.fillStyle = "rgba(29,78,216,1)"; c.lineWidth = 3; c.lineJoin = "round";
      for (const p of poles) { const sgn = p[2] > 0 ? 1 : -1, NL = 16;
        for (let k = 0; k < NL; k++) { const a = (k + 0.5) / NL * TAU, end = trace(p[0] + 0.011 * Math.cos(a), p[1] + 0.011 * Math.sin(a), sgn); if (sgn < 0 && end === 1) continue; if (lp.length < 12) continue;
          c.beginPath(); for (let i = 0; i < lp.length; i += 2) { if (i) c.lineTo(PX(lp[i]), PY(lp[i + 1])); else c.moveTo(PX(lp[i]), PY(lp[i + 1])); } c.stroke();
          for (let i = 40; i < lp.length - 8; i += 60) { const x1 = PX(lp[i]), y1 = PY(lp[i + 1]), an = Math.atan2(PY(lp[i + 3]) - PY(lp[i - 1]), PX(lp[i + 2]) - PX(lp[i - 2])) + (sgn < 0 ? Math.PI : 0); if (inMag(lp[i], lp[i + 1], 0.004)) continue;
            c.beginPath(); c.moveTo(x1 + Math.cos(an) * 9, y1 + Math.sin(an) * 9); c.lineTo(x1 + Math.cos(an + 2.5) * 8, y1 + Math.sin(an + 2.5) * 8); c.lineTo(x1 + Math.cos(an - 2.5) * 8, y1 + Math.sin(an - 2.5) * 8); c.closePath(); c.fill(); } } }
    }
    if (show !== "lin") {
      c.strokeStyle = "rgba(20,22,28,.92)"; c.lineWidth = 2; c.beginPath();
      for (let i = 0; i < 24000; i++) { const x = (rnd() - 0.5) * BW, y = (rnd() - 0.5) * BH, r1 = rnd(), r2 = rnd(), r3 = rnd(); if (inMag(x, y, 0.002)) continue;
        const b = field(x, y), m = Math.hypot(b[0], b[1]) || 1e-12, pr = clamp(0.1 + 0.28 * Math.log10(m / 1e-5), 0.04, 1); if (r1 > pr) continue;
        const an = Math.atan2(-b[1], b[0]) + (r2 - 0.5) * 0.9 * (1 - pr), len = 4 + 3 * r3, dx = Math.cos(an) * len, dy = Math.sin(an) * len, px = PX(x), py = PY(y);
        c.moveTo(px - dx, py - dy); c.lineTo(px + dx, py + dy); }
      c.stroke();
    }
    ptx.tex.needsUpdate = true;
  }

  /* ---- төлөв ---- */
  let rd = { bx: 0, b: 0 }, data = [], series = null, wait = 0;
  const cfgN = () => X.p.cfg === "one" ? "Нэг" : X.p.cfg === "ns" ? "N–S" : "N–N";
  // Мэдрэгчтэй хамт зөөгдөх луужингийн байрлал: дээш/доош/хажуу 5 см-ийн аль нь цаасан дээр, соронз болон бусад луужинтай давхцахгүй байгааг сонгоно
  const PCO = [[0, 0.05], [0, -0.05], [-0.05, 0], [0.05, 0]], CR = 0.02;
  const pcFree = (x, y) => Math.abs(x) <= BW / 2 - CR && Math.abs(y) <= BH / 2 - CR && !inMag(x, y, CR + 0.004) && !comps.some((c) => c.g.visible && Math.hypot(c.x - x, c.y - y) < 2 * CR + 0.004);
  // Саваа (мэдрэгч → бариулын үзүүр 2.6 дм) соронзны дээгүүр гарах эсэх — тэгвэл соронзны орой дээгүүр өргөнө
  const wDir = [Math.cos(1.1), Math.sin(1.1)];   // цаасны (x, y) координатаар: +x, −y тийш
  const wandOverMag = (x, y) => { for (let s = 0; s <= 0.26; s += 0.01) if (inMag(x + wDir[0] * s, y - wDir[1] * s, 0.009)) return true; return false; };
  function setProbe() {
    const x = X.p.px / 100, y = X.p.py / 100;
    // саваа луужингуудын орой (YB + 0.115 дм) дээгүүр, соронз дээгүүр гарвал соронзны орой (YB + 0.2 дм) дээгүүр
    wand.position.set(x * 10, YB + (wandOverMag(x, y) ? 0.215 : 0.12), -y * 10);
    const off = PCO.find(([dx, dy]) => pcFree(x + dx, y + dy));
    pc.g.visible = !!off; if (off) { pc.x = x + off[0]; pc.y = y + off[1]; pc.g.position.set(pc.x * 10, YB, -pc.y * 10); }
    const e = K.at(wand, [2.6, 0.09, 0]);
    cab.set((t, o) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, cc = 3 * u * t * t, d = t * t * t; o[0] = a * e[0] + b * (e[0] + 0.5) + cc * (jack[0] - 0.6) + d * jack[0]; o[1] = a * e[1] + b * 0.2 + cc * 0.2 + d * jack[1]; o[2] = a * e[2] + b * (e[2] + 0.9) + cc * (jack[2] + 1.0) + d * jack[2]; });
    // дуу шуугиан мэдрэгчийн бүрэлдэхүүн тус бүрд — |B| = √(Bₓ² + B_y²) нь үргэлж |Bₓ|-ээс багагүй
    const b = field(x, y), bx = b[0] * 1e3 + X.noise(0.0008), by = b[1] * 1e3 + X.noise(0.0008);
    rd = { bx, b: Math.hypot(bx, by), in: inMag(x, y) };
    lblB.set(rd.in ? "соронзон дотор" : `Bₓ = ${rd.bx.toFixed(3)} мТл`);
    tes.set(rd.in ? "— — —" : rd.bx.toFixed(3) + " мТл", rd.in ? "мэдрэгч соронз дээр байна" : `|B| = ${rd.b.toFixed(3)} мТл · x = ${X.p.px}, y = ${X.p.py} см`);
  }
  function setup() {
    layout(); M1.set(mags[0][0], mags[0][1]); M2.g.visible = mags.length > 1; if (mags[1]) M2.set(mags[1][0], mags[1][1]);
    comps.forEach((c) => (c.g.visible = !inMag(c.x, c.y, 0.024)));
    drawPaper(); setProbe();
  }
  function chart() { if (X.p.cfg === "one") X.chartCfg({ x: "lg r  (r, м)", y: "lg B  (B, Тл)", type: "scatter", fit: true, series: [{ n: "B(r)" }] }); else X.chartCfg({ x: "x, см", y: "Bₓ, мТл", type: "both", fit: false, series: [{ n: "Bₓ(x)" }] }); replot(); }
  const mine = () => data.filter((d) => d.c === X.p.cfg && d.y === 0 && (d.c === "one" || d.g === X.p.gap));
  function replot() {
    if (X.p.cfg === "one") X.plotSet(0, mine().filter((d) => Math.abs(d.x) >= 9 && d.b > 0).map((d) => [+Math.log10(Math.abs(d.x) / 100).toFixed(4), +Math.log10(d.b * 1e-3).toFixed(4)]).sort((a, b) => a[0] - b[0]));
    else X.plotSet(0, mine().map((d) => [d.x, d.bx]).sort((a, b) => a[0] - b[0]));
  }
  function rec() {
    if (rd.in) { X.note("Мэдрэгчийг соронзны гадна байрлуулна уу", true); return; }
    data.push({ c: X.p.cfg, g: X.p.gap, x: X.p.px, y: X.p.py, bx: +rd.bx.toFixed(4), b: +rd.b.toFixed(4) });
    X.row([cfgN(), X.p.px, X.p.py, +rd.bx.toFixed(3), +rd.b.toFixed(3)]); replot(); X.step(3); analyze();
  }
  function analyze() {
    const ds = mine();
    if (X.p.cfg === "one") {
      const pts = ds.filter((d) => Math.abs(d.x) >= 9 && d.b > 0).map((d) => [Math.log10(Math.abs(d.x) / 100), Math.log10(d.b * 1e-3)]), far = pts.filter((p) => p[0] >= Math.log10(0.2) - 1e-9);
      if (uniq(pts.map((p) => p[0])) < 4) return; const fa = X.linfit(pts), ff = uniq(far.map((p) => p[0])) >= 3 ? X.linfit(far) : null; if (!fa) return; X.step(4);
      const dl = ds.reduce((a, d) => (Math.abs(d.x) > Math.abs(a.x) ? d : a), ds[0]), mom = dl.b * 1e-3 * (Math.abs(dl.x) / 100) ** 3 / (2 * KM);
      X.result(`Тэнхлэг дээр lg B – lg r хамаарлын налалт бүх цэгээр <b>${fa.a.toFixed(2)}</b>` + (ff ? `, алсын оронд (r ≥ 20 см) <b>${ff.a.toFixed(2)}</b>` : "") + ` — соронзноос холдоход орон <b>B ∝ 1/r³</b> (диполь, онолын налалт −3)-д ойртоно; туйлд ойрхон үед туйл тус бүрийн 1/r² орон давамгайлж налалт эгц болно. Хамгийн алсын цэгээс соронзон момент m ≈ B·r³·4π/(2μ₀) = <b>${mom.toFixed(1)} А·м²</b> (жинхэнэ утга ${MOM.toFixed(1)}).`);
    } else {
      const s = ds.slice().sort((a, b) => a.x - b.x); if (s.length < 5) return; X.step(4);
      if (X.p.cfg === "nn") { let x0 = null; for (let i = 1; i < s.length; i++) if (s[i - 1].bx * s[i].bx <= 0 && s[i - 1].bx !== s[i].bx) x0 = s[i - 1].x + (s[i].x - s[i - 1].x) * s[i - 1].bx / (s[i - 1].bx - s[i].bx);
        X.result(`Ижил туйлууд (N–N) түлхэлцэнэ: орны шугамууд хоорондоо нийлэхгүй, хажуу тийш тонгойно. Bₓ тэмдгээ ${x0 != null ? `<b>x ≈ ${x0.toFixed(1)} см</b>-д` : "голд"} сольж, тэнд <b>саармаг цэг (B = 0)</b> үүснэ — луужин тэнд зөвхөн дэлхийн орныг заана.`); }
      else { const mid = s.reduce((a, d) => (Math.abs(d.x) < Math.abs(a.x) ? d : a), s[0]), mn = Math.min(...s.map((d) => Math.abs(d.bx)));
        X.result(`Эсрэг туйлууд (N–S) таталцана: орны шугамууд N-ээс S рүү завсрыг шууд гатална. Завсрын голд Bₓ = <b>${mid.bx.toFixed(2)} мТл</b>, хамгийн бага утга ${mn.toFixed(2)} мТл — хоёр соронзны орон нэг чиглэлтэй тул нэмэгдэж, завсарт бараг жигд орон үүсгэнэ.`); }
    }
  }
  return {
    title: "Соронзны орны шугам ба луужин",
    goal: "Шулуун соронзны орчмын орны шугамыг төмрийн үртэс, луужингаар дүрслэн харж, туйлуудын харилцан үйлчлэлийг судлах; Холлын мэдрэгчээр соронзон индукц B зайнаас хэрхэн хамаарахыг хэмжих.",
    kit: ["Шулуун соронз 15 см × 2 ш", "Цагаан цаас (см тор) бүхий хавтан", "Төмрийн үртэс", "Жижиг луужин 20 ш", "Холлын мэдрэгчтэй тесламетр (0.001 мТл)"],
    theory: "<p>Соронзон орныг <b>орны шугамаар</b> дүрсэлнэ: шугам соронзны гадна <b>N туйлаас гарч S туйлд орно</b>, шүргэгч нь B-ийн чиглэл, нягт нь орны хүчийг илэрхийлнэ. Луужингийн зүү (улаан үзүүр — N) орны шугамын дагуу тогтоно; төмрийн үртэс соронзлогдож жижиг зүү мэт шугамын дагуу эгнэнэ.</p><p>Шулуун соронзыг хоёр туйлын загвараар: <b>B = (μ₀/4π)·Σ q·r̂/r²</b>. Тэнхлэг дээр алсад (r ≫ соронзны урт) <b>B ≈ μ₀·2m/(4πr³)</b> — зайн кубт урвуу пропорциональ; m — соронзон момент.</p><p>Эсрэг туйлууд таталцаж, ижил туйлууд түлхэлцэнэ; ижил туйлын хооронд B = 0 байх саармаг цэг үүснэ. Дэлхийн соронзон орон ≈ 0.02 мТл тул соронзноос хол луужингууд хойд зүг рүү эргэнэ (тесламетрийг тэглэсэн).</p>",
    safety: "Хүчтэй соронзыг утас, цаг, банкны карт, зүрхний аппаратаас хол байлга. Төмрийн үртсийг нүд, амандаа бүү оруул — соронзон дээр шууд бүү цац, цаасаар тусгаарла.",
    steps: ["Соронзны байрлалыг сонгоно (нэг соронз / N–S / N–N)", "«Үртэс цацаж тогших» — төмрийн үртэс орны шугамын дагуу эгнэхийг ажиглана", "Луужингуудын улаан үзүүр N-ээс S рүү чиглэхийг шалгаж, орны шугамтай харьцуулна", "Мэдрэгчийг тэнхлэгийн дагуу (y = 0) зөөж B-г «Бүртгэх», эсвэл «Цуврал»", "Графикаас B зайнаас хамаарах хуулийг (нэг соронз: налалт ≈ −3; хоёр соронз: саармаг цэг) тодорхойлно"],
    params: [{ k: "cfg", n: "Байрлал", opts: Object.entries(CFG), v: "one" }, { k: "gap", n: "Туйлуудын хоорондын зай", u: "см", min: 4, max: 20, step: 1, v: 10 },
      { k: "show", n: "Дүрслэл", opts: [["both", "Төмрийн үртэс + орны шугам"], ["fil", "Зөвхөн төмрийн үртэс"], ["lin", "Зөвхөн орны шугам"]], v: "both" },
      { k: "px", n: "Мэдрэгч x", u: "см", min: -48, max: 48, step: 0.5, v: 20 }, { k: "py", n: "Мэдрэгч y", u: "см", min: -28, max: 28, step: 0.5, v: 0 }],
    actions: [{ k: "tap", n: "Үртэс цацаж тогших", icon: "shuffle" }, { k: "ser", n: "Цуврал (тэнхлэгийн дагуу)", pri: true, icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "lg r  (r, м)", y: "lg B  (B, Тл)", type: "scatter", fit: true },
    cols: ["Байрлал", "x, см", "y, см", "Bₓ, мТл", "|B|, мТл"],
    view: { pos: [0.6, 11.2, 8.6], target: [0.6, 0, 0.2] },
    reset() { data = []; series = null; serBtn(X, false); X.plotClear(); X.result(null); seed = 12345; setup(); chart(); X.step(0); },
    onParam(k) { if (k === "px" || k === "py") { setProbe(); return; } if (k === "cfg" || k === "gap") { setup(); if (k === "cfg") chart(); else replot(); X.result(null); analyze(); if (k === "cfg") X.step(0); } else drawPaper(); },
    onAction(k) {
      if (k === "tap") { seed = (Math.random() * 1e9) | 0; if (X.p.show === "lin") X.setParam("show", "both"); drawPaper(); X.step(1); X.step(2); }
      else if (k === "rec") rec();
      else if (k === "ser") { const g = X.p.gap, xs = X.p.cfg === "one" ? [10, 12, 14, 17, 20, 24, 28, 33, 38, 44] : Array.from({ length: 9 }, (_, i) => Math.round((-(g / 2 - 1) + (g - 2) * i / 8) * 2) / 2); series = { xs, i: 0, go: false }; serBtn(X, true); }
    },
    tick(dt) {
      if (series) {
        if (!series.go) { if (series.i >= series.xs.length) { series = null; serBtn(X, false); } else { X.setParam("px", series.xs[series.i]); X.setParam("py", 0); setProbe(); series.go = true; wait = 0; } }
        else if ((wait += dt) > 0.3) { rec(); series.i++; series.go = false; }
      }
      const upd = (c) => { if (!c.g.visible) return; const b = field(c.x, c.y), bx = b[0], by = b[1] + BE, m = Math.hypot(bx, by), tg = Math.atan2(by, bx);
        let d = tg - c.a; d = Math.atan2(Math.sin(d), Math.cos(d)); const w2 = 70 * clamp(m / 3e-5, 0.4, 5);
        c.om += (w2 * Math.sin(d) - 1.1 * Math.sqrt(w2) * c.om) * dt; c.a += c.om * dt; c.nd.rotation.y = c.a; };
      comps.forEach(upd); upd(pc);
    },
    read: () => { const r = Math.hypot(X.p.px, X.p.py); return [["Мэдрэгч (x; y)", `${X.p.px}; ${X.p.py}`, "см"], ["Төвөөс зай r", r.toFixed(1), "см"], ["Bₓ", rd.in ? "—" : rd.bx.toFixed(3), "мТл"], ["|B|", rd.in ? "—" : rd.b.toFixed(3), "мТл"], ["Луужингийн чиглэл", ((pc.a / D2R % 360 + 360) % 360).toFixed(0), "°"]]; },
    busy: () => !!series,
    snap: () => ({ data: data.slice(-60), seed }),
    load(s) { if (!s) return; data = s.data || []; if (s.seed && s.seed !== seed) { seed = s.seed; drawPaper(); } replot(); analyze(); },
  };
};

/* ======================= emag — цахилгаан соронзон ======================= */
P.emag = (X, sub, K) => {
  const T = X.T, MU0 = 4e-7 * Math.PI, LEN = 0.08, MUE = 80 * (1 + X.rand(-0.04, 0.04)), BS = 0.25, AP = 1.96e-5, WC = 0.0005 * G, NC = 40;
  const CX = 0, CZ = 0.5, YTIP = 4.0, YC0 = 5.05, HCO = 0.8, PUP = 3.68, PDN = 2.3;
  /* ---- 3D ---- */
  const stand = X.stand(8.6); X.add(stand.g, 0.6, 0, -1.3); X.tag(stand.g, "Штатив, хавчаар");
  stand.clamp(5.25, 2.33, -1.382); stand.clamp(5.62, 2.3, -1.382);
  const former = X.add(X.cyl(0.085, 0.085, 1.25, "#f1f0e8", { r: 0.8, seg: 20 }), CX, 4.12, CZ); X.tag(former, "Ороомгийн хуванцар хоолой");
  const core = X.add(new T.Group(), CX, YTIP, CZ); core.add(X.cyl(0.07, 0.07, 1.48, "#8b929b", { m: 0.85, r: 0.35, seg: 20 }));
  const head = X.cyl(0.13, 0.13, 0.05, "#8b929b", { m: 0.85, r: 0.35 }); head.position.y = 1.47; core.add(head); X.tag(core, "Зөөлөн төмөр цөм (хадаас ⌀14 мм)");
  const coil = K.curve({ n: 600, rs: 5, r: 0.013, color: "#b87333", metal: true, rough: 0.35 }); coil.mesh.position.set(CX, YC0, CZ); X.g.add(coil.mesh); X.tag(coil.mesh, "Зэс утсан ороомог (паалантай утас ⌀0.5 мм)");
  const hall = X.add(X.box(0.2, 0.05, 0.16, "#111827"), CX, 5.52, CZ); X.tag(hall, "Холлын мэдрэгч — ороомгийн (цөмийн) үзүүр дэх B");
  // өргөгч тавцан + скрепкийн таваг
  X.add(X.rbox(1.9, 0.12, 1.6, 0.04, "#374151", { m: 0.3 }), CX, 0, CZ);
  const col = X.add(X.cyl(0.16, 0.2, 1, "#9ca3af", { m: 0.8, r: 0.3 }), CX, 0.12, CZ);
  const plat = X.add(new T.Group(), CX, PDN, CZ); plat.add(X.rbox(1.9, 0.1, 1.6, 0.03, "#4b5563", { m: 0.3 }).translateY(-0.1));
  const dish = X.cyl(0.85, 0.8, 0.14, "#e2e8f0", { r: 0.5, seg: 36 }); plat.add(dish); X.tag(plat, "Өргөгч тавцан ба скрепкийн таваг — дарж өргөж тоолох", () => lift());
  const im = new T.InstancedMesh(new T.TorusGeometry(0.085, 0.016, 5, 14), X.mat("#5b6470", { m: 0.9, r: 0.3 }), NC); im.frustumCulled = false; X.g.add(im);
  const clips = Array.from({ length: NC }, (_, i) => { const a = X.rand(0, TAU), r = Math.sqrt(X.rand(0, 1)) * 0.6, ch = i % 6, lk = Math.floor(i / 6), ca = ch / 6 * TAU + lk * 0.5;
    return { dx: Math.cos(a) * r, dz: Math.sin(a) * r, dy: 0.15 + (i % 3) * 0.022, dr: X.rand(0, TAU), ax: Math.cos(ca) * 0.045 * (1 + lk * 0.35), az: Math.sin(ca) * 0.045 * (1 + lk * 0.35), ay: -0.1 - lk * 0.17, ar: X.rand(0, TAU), att: false, u: 0 }; });
  const dm = new T.Object3D();
  // хэмжүүр, тэжээл
  const psu = X.device({ w: 2.5, h: 1.5, d: 1.6, label: "Тэжээлийн блок", labelY: 0.2, screen: { w: 1.9, h: 0.56, y: 1.08, bg: "#120a06", px: 384 }, knobs: [[-0.8, 0.5], [-0.3, 0.5]] });
  X.add(psu.g, -5.0, 0, -0.6, 0.35); X.tag(psu.g, "Тэжээлийн блок (тогтмол гүйдэл 0–3 А) — дарж залгах/салгах", () => toggle());
  const ledM = K.emMat("#22c55e", 0), led = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), ledM); led.position.set(0.3, 0.5, 0.82); psu.g.add(led);
  const amm = K.meter(-2.6, 1.6, 0.25, { label: "Амперметр", w: 2.0, h: 1.25, d: 1.1, tag: "Амперметр (цуваа)" });
  const tes = K.meter(3.7, 0.9, -0.4, { label: "Тесламетр", w: 2.2, tag: "Тесламетр (Холлын мэдрэгчтэй)" });
  K.cable(K.at(psu.g, [0.7, 0.5, 0.85]), K.at(amm.g, [-0.6, 0.3, 0.57]), "#dc2626", { sag: 0.4 });
  // ороомгийн хоёр утас: хавчаарын дагуу штативын саваа руу, саваагаар доош, суурин дээгүүр тавцан руу — өргөгч тавцан, тавагтай огтлолцохгүй
  { const ja = K.at(amm.g, [0.6, 0.3, 0.57]), jp = K.at(psu.g, [1.0, 0.5, 0.85]), lead = (pts, c) => X.add(X.tube(pts, 0.03, c, { r: 0.45, seg: 90 }));
    lead([[CX + 0.1, YC0, CZ], [0.2, 5.0, 0.3], [0.1, 4.85, -0.5], [-0.25, 4.5, -1.55], [-0.3, 3.2, -1.72], [-0.3, 0.9, -1.72], [-0.4, 0.3, -1.5], [-0.8, 0.27, -0.75],
      [-0.98, 0.22, -0.58], [-1.15, 0.05, -0.2], [-1.2, 0.04, 1.0], [-1.25, 0.04, 2.15], [-1.6, 0.1, 2.25], ja], "#dc2626");
    lead([[CX - 0.1, YC0 - HCO, CZ], [-0.2, 4.2, 0.3], [-0.35, 4.1, -0.5], [-0.62, 3.8, -1.55], [-0.62, 2.6, -1.78], [-0.62, 0.9, -1.78], [-0.7, 0.3, -1.6], [-0.85, 0.27, -1.4],
      [-0.99, 0.2, -1.3], [-1.2, 0.04, -1.1], [-2.4, 0.04, -0.3], [-3.3, 0.04, 0.35], [-3.62, 0.2, 0.15], jp], "#1f2937"); }
  K.cable(K.at(stand.g, [-1.05, 5.62, -0.55]), K.at(tes.g, [-0.8, 0.35, 0.66]), "#475569", { sag: 2.5, dz: -0.3 });
  // орны шугамын бүдүүвч (гүйдэлтэй үед тодорно)
  const flm = new T.LineBasicMaterial({ color: X.col("#60a5fa"), transparent: true, opacity: 0, depthWrite: false });
  for (const s of [-1, 1]) for (const w of [0.45, 0.8, 1.2]) { const pts = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU; pts.push(new T.Vector3(CX + s * w * (1 - Math.cos(a)) * 0.9, 4.74 + Math.sin(a) * (0.75 + w * 0.5), CZ + 0.02)); } const ln = new T.Line(new T.BufferGeometry().setFromPoints(pts), flm); ln.renderOrder = 5; X.g.add(ln); }
  const lblN = X.label("", [CX + 0.3, YC0 + 0.95, CZ], { cls: "big" }), lblC = X.label("", [CX + 1.3, PDN + 1.4, CZ + 0.4]);
  X.label("Тэжээл", [-5.0, 1.85, -0.6]);

  /* ---- физик ---- */
  let on = false, py = PDN, ph = null, nAtt = 0, counted = null, data = [], series = null, rdB = 0, drawnN = -1;
  const Rc = () => 0.3 + 0.02 * X.p.N, I = () => (on ? X.p.I : 0);
  // Мэдрэгч ороомгийн үзүүрт: цөмгүй B ≈ ½·μ₀NI/ℓ (урт ороомгийн үзүүрт орон дотор талынхын тал);
  // цөмтэй B = B_s·tanh(μ_эфф·½·μ₀NI / (ℓ·B_s)) — мөн ½ коэффициенттэй, бага гүйдэлд шугаман, их үед ханана ⇒ харьцаа = μ_эфф
  const Bof = (N, i, c) => { const b0 = 0.5 * MU0 * N * i / LEN; return c ? BS * Math.tanh(MUE * b0 / BS) : b0; };
  const B = () => Bof(X.p.N, I(), X.p.core);
  const cap = () => (X.p.core ? Math.min(NC - 4, Math.floor(0.62 * B() ** 2 * AP / (2 * MU0) / WC)) : 0);
  function drawCoil() { if (drawnN === X.p.N) return; drawnN = X.p.N; const tn = X.p.N / 2; coil.set((t, o) => { const a = TAU * tn * t; o[0] = 0.1 * Math.cos(a); o[1] = -HCO * t; o[2] = 0.1 * Math.sin(a); }, Math.round(tn * 12)); lblN.set(`N = ${X.p.N} ороодос`); }
  function setAtt(n) { n = clamp(n, 0, NC); nAtt = n; clips.forEach((c, i) => (c.att = i < n)); }
  function refresh() {
    core.visible = !!X.p.core; hall.position.y = X.p.core ? 5.52 : 5.37; ledM.emissiveIntensity = on ? 2.2 : 0;
    const i = I(), U = i * Rc(); rdB = B() * 1e3 * (1 + X.noise(0.004)) + X.noise(0.03) * (on ? 1 : 0.3);
    psu.scr.set((c, W, H) => { if (!on) { txt(c, "САЛГААТАЙ", W / 2, H / 2, H * 0.34, "#6b4a3a", "center", 800); return; }
      txt(c, U.toFixed(2), W * 0.42, H * 0.55, H * 0.42, "#ff5a4f", "right", 700, MONO); txt(c, "В", W * 0.435, H * 0.62, H * 0.22, "#ff8a7f", "left", 800); txt(c, i.toFixed(2), W * 0.9, H * 0.55, H * 0.42, "#57ff8a", "right", 700, MONO); txt(c, "А", W * 0.915, H * 0.62, H * 0.22, "#9dffbb", "left", 800); txt(c, "ТОГТМОЛ ГҮЙДЭЛ", W * 0.5, H * 0.14, H * 0.16, "#fbbf24", "center", 800); });
    amm.set(i.toFixed(2) + " А", on ? "тогтмол гүйдэл" : "хэлхээ салгаатай"); tes.set(rdB.toFixed(rdB >= 100 ? 1 : 2) + " мТл", "цөмийн үзүүрт");
    if (nAtt > cap()) { setAtt(cap()); if (counted != null) counted = nAtt; }
    X.act("sw", { n: on ? "Гүйдэл салгах" : "Гүйдэл залгах", on });
  }
  // тоолсон скрепкийн тоо зөвхөн тухайн I, N, цөмд хүчинтэй — гүйдэл/параметр өөрчлөгдөхөд дахин өргөж тоолох хүртэл «—»
  function toggle() { on = !on; counted = null; if (on) X.step(1); refresh(); }
  function lift() { if (ph) return; if (!on) { on = true; refresh(); X.step(1); } ph = { k: "up", t: 0 }; counted = null; }
  const mine = () => data.filter((d) => d.N != null);
  const isLin = (d) => MUE * 0.5 * MU0 * d.N * d.I / LEN < 0.45 * BS;
  function replot() { const ds = mine(); X.plotSet(0, ds.filter((d) => d.core && isLin(d)).map((d) => [d.N * d.I, d.B]).sort((a, b) => a[0] - b[0])); X.plotSet(1, ds.filter((d) => d.core && !isLin(d)).map((d) => [d.N * d.I, d.B]).sort((a, b) => a[0] - b[0])); X.plotSet(2, ds.filter((d) => !d.core).map((d) => [d.N * d.I, d.B]).sort((a, b) => a[0] - b[0])); }
  function rec() {
    if (!on) { X.note("Эхлээд гүйдлээ залгана уу", true); return; }
    data.push({ core: !!X.p.core, N: X.p.N, I: X.p.I, B: +rdB.toFixed(2), n: counted });
    X.row([X.p.core ? "Төмөр цөмтэй" : "Цөмгүй", X.p.N, X.p.I, +(X.p.N * X.p.I).toFixed(1), +rdB.toFixed(2), counted != null ? counted : "—"]); replot(); X.step(3); analyze();
  }
  function analyze() {
    const ds = mine(), lin = ds.filter((d) => d.core && isLin(d)), sat = ds.filter((d) => d.core && !isLin(d)), air = ds.filter((d) => !d.core && d.I > 0);
    if (uniq(lin.map((d) => d.N * d.I)) < 3) return; const f = X.linfit(lin.map((d) => [d.N * d.I, d.B])); if (!f) return; X.step(4);
    const mu = 2 * f.a * 1e-3 * LEN / MU0;
    let s = `Шугаман мужид B нь N·I-тэй шууд пропорциональ: налалт <b>${f.a.toFixed(3)} мТл/(А·ороодос)</b>, R² = ${f.r2.toFixed(4)} ⇒ үзүүрт B = ½·μ<sub>эфф</sub>μ₀NI/ℓ тул цөмийн үр дүнтэй нэвтрүүлэлт μ<sub>эфф</sub> = 2·налалт·ℓ/μ₀ ≈ <b>${mu.toFixed(0)}</b> (урт/диаметр ≈ 10 зөөлөн төмөр саваанд 50–100).`;
    if (sat.length) { const d = sat.reduce((a, q) => (q.N * q.I > a.N * a.I ? q : a), sat[0]); s += ` N·I = ${(d.N * d.I).toFixed(0)} А·ороодост B = ${d.B} мТл нь шулуунаас ${(100 * (1 - d.B / (f.a * d.N * d.I + f.b))).toFixed(0)}%-иар бага — цөм <b>ханаж</b> эхэлжээ.`; }
    if (air.length) { const ra = mean(air.map((d) => d.B / (d.N * d.I))); s += ` Цөмгүй ороомогт B/(N·I) = ${ra.toFixed(4)} мТл/(А·ороодос) (онол ½·μ₀/ℓ = ${(0.5 * MU0 / LEN * 1e3).toFixed(4)}) — төмөр цөм орныг ≈ <b>${(f.a / ra).toFixed(0)} дахин</b> хүчжүүлж байна; энэ харьцаа нь μ<sub>эфф</sub>-тэй тэнцүү байх ёстой.`; X.step(5); }
    const cl = ds.filter((d) => d.core && d.n != null && d.n > 0); if (cl.length >= 2) s += ` Өргөсөн скрепкийн тоо B²-тай пропорциональ өснө (таталцлын хүч F = B²S/2μ₀).`;
    X.result(s);
  }
  const tk = every(8);
  return {
    title: "Цахилгаан соронзон — ороомог ба төмөр цөм",
    goal: "Гүйдэлтэй ороомгийн соронзон орон гүйдлийн хүч I, ороодсын тоо N болон төмөр цөмөөс хэрхэн хамаарахыг тесламетр ба өргөсөн скрепкийн тоогоор судлах.",
    kit: ["Зөөлөн төмөр цөм (том хадаас ⌀14 мм)", "Паалантай зэс утсан ороомог 20–100 ороодос (урт 8 см)", "Тогтмол гүйдлийн тэжээлийн блок 0–3 А", "Амперметр", "Холлын мэдрэгчтэй тесламетр", "Скрепк (0.5 г) 40 ш, таваг, өргөгч тавцан", "Штатив, хавчаар"],
    theory: "<p>Гүйдэлтэй ороомог (соленоид) доторх орон: <b>B = μ₀·N·I / ℓ</b> — гүйдэл ба ороодсын тоонд шууд пропорциональ (N·I — «ампер-ороодос»). Холлын мэдрэгч ороомгийн үзүүрт байрлана; урт ороомгийн үзүүрт орон дотор талынхаас 2 дахин сул: <b>B<sub>үзүүр</sub> ≈ ½·μ₀·N·I / ℓ</b>.</p><p>Зөөлөн төмөр цөм соронзлогдож орныг олон дахин хүчжүүлнэ: <b>B = μ<sub>эфф</sub>·μ₀·N·I / ℓ</b> (үзүүрт мөн ½ коэффициенттэй) — цөмтэй ба цөмгүй орны харьцаа μ<sub>эфф</sub>. Гүйдэл их болоход төмрийн бүх домэйн эгнэж <b>ханалт</b> үүсэх тул B цааш бараг өсөхгүй.</p><p>Туйлын таталцлын хүч <b>F = B²S / (2μ₀)</b> — өргөх скрепкийн тоо B²-тай пропорциональ. Гүйдлийг салгахад зөөлөн төмөр бараг бүрэн соронзгүйжиж скрепкүүд унана.</p>",
    safety: "Ороомогт 3 А-аас их гүйдэл бүү өг, удаан залгаатай орхивол утас халж түлж болзошгүй. Залгаатай үед утасны ил үзүүрт бүү хүр; туршилтын хооронд гүйдлээ салга.",
    steps: ["Ороодсын тоо N, гүйдэл I-г тохируулж хэлхээг шалгана", "«Гүйдэл залгах» — амперметр, тесламетрийн заалтыг уншина", "«Өргөж тоолох» — тавгийг цөмд хүргээд буулгаж, зүүгдсэн скрепкийг тоолно", "«Бүртгэх» — I эсвэл N-ийг өөрчилж дор хаяж 5 удаа давтана (эсвэл «Цуврал»)", "B – N·I графикаас шугаман хамаарал ба ханалтыг тодорхойлно", "Төмөр цөмийг авч давтан хэмжиж, цөмийн нөлөөг харьцуулна"],
    params: [{ k: "I", n: "Гүйдлийн хүч I", u: "А", min: 0, max: 3, step: 0.1, v: 1.5 }, { k: "N", n: "Ороодсын тоо N", u: "", min: 20, max: 100, step: 20, v: 60 }, { k: "core", n: "Төмөр цөмтэй", bool: true, v: true }],
    actions: [{ k: "sw", n: "Гүйдэл залгах", pri: true, icon: "bolt" }, { k: "lift", n: "Өргөж тоолох", icon: "play" }, { k: "ser", n: "Цуврал (I = 0.5…3 А)", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "N·I, А·ороодос", y: "B, мТл", type: "scatter", fit: true, series: [{ n: "Цөмтэй (шугаман муж)", c: "#2563eb" }, { n: "Цөмтэй (ханалт)", c: "#f59e0b" }, { n: "Цөмгүй", c: "#16a34a" }] },
    cols: ["Цөм", "N", "I, А", "N·I", "B, мТл", "Скрепк, ш"],
    view: { pos: [0.4, 6.0, 12.2], target: [-0.4, 2.9, 0] },
    reset() { on = false; py = PDN; ph = null; counted = null; data = []; series = null; serBtn(X, false); setAtt(0); clips.forEach((c) => (c.u = 0)); X.plotClear(); X.result(null); drawnN = -1; drawCoil(); refresh(); X.step(0); },
    onParam(k) { counted = null; if (k === "N") drawCoil(); if (k === "core" && !X.p.core) setAtt(0); refresh(); },
    onAction(k) {
      if (k === "sw") toggle();
      else if (k === "lift") lift();
      else if (k === "rec") rec();
      else if (k === "ser") { series = { is: [0.5, 1, 1.5, 2, 2.5, 3], i: 0, go: false }; serBtn(X, true); }
    },
    tick(dt) {
      if (series && !ph) {
        if (series.go) { rec(); series.i++; series.go = false; }
        if (series.i >= series.is.length) { series = null; serBtn(X, false); } else { X.setParam("I", series.is[series.i]); on = true; setAtt(0); refresh(); lift(); series.go = true; }
      }
      if (ph) { ph.t += dt;
        if (ph.k === "up") { py = lerp(PDN, PUP, Math.min(1, ph.t / 0.4)); if (ph.t >= 0.4) { const c = cap(); setAtt(c > 0 ? clamp(c + Math.round(X.noise(0.6)), 1, NC - 2) : 0); ph = { k: "hold", t: 0 }; } }
        else if (ph.k === "hold") { if (ph.t >= 0.25) ph = { k: "down", t: 0 }; }
        else { py = lerp(PUP, PDN, Math.min(1, ph.t / 0.4)); if (ph.t >= 0.4) { ph = null; counted = nAtt; X.step(2); } }
      }
      plat.position.y = py; col.scale.y = Math.max(0.1, py - 0.22);
      // өлгөөтэй скрепк (босоо, хагас өндөр ≈ 0.17) тавгийн гадаргуугаас (py + 0.14) доош орохгүй — тавцан буух тусам гинж уртасна
      for (let i = 0; i < NC; i++) { const c = clips[i]; c.u = clamp(c.u + (c.att ? dt / 0.22 : -dt / 0.3), 0, 1); const u = c.u * c.u * (3 - 2 * c.u);
        const y = Math.max(lerp(py + c.dy, YTIP + c.ay, u), py + (u > 0.5 ? 0.315 : 0.15));
        dm.position.set(lerp(CX + c.dx, CX + c.ax, u), y, lerp(CZ + c.dz, CZ + c.az, u));
        if (u > 0.5) dm.rotation.set(0, c.ar + (Math.floor(i / 6) % 2) * 1.57, Math.PI / 2); else dm.rotation.set(Math.PI / 2, 0, c.dr);
        dm.scale.set(1.7, 0.62, 1); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); }
      im.instanceMatrix.needsUpdate = true;
      flm.opacity = clamp(B() / 0.16, 0, 1) * 0.75;
      if (tk(dt)) { if (on) { rdB = B() * 1e3 * (1 + X.noise(0.004)) + X.noise(0.03); tes.set(rdB.toFixed(rdB >= 100 ? 1 : 2) + " мТл", "цөмийн үзүүрт"); } lblC.set(ph ? "тоолж байна…" : `Зүүгдсэн скрепк: ${nAtt}`); }
    },
    read: () => [["Гүйдэл I", I().toFixed(2), "А"], ["Хүчдэл U", (I() * Rc()).toFixed(2), "В"], ["N·I", (X.p.N * I()).toFixed(0), "А·ор."], ["B (үзүүрт)", rdB.toFixed(2), "мТл"], ["Скрепк", counted != null ? String(counted) : "—", "ш"], ["Ороомгийн R", Rc().toFixed(2), "Ом"]],
    busy: () => !!ph || !!series,
    snap: () => ({ data: data.slice(-50), on, nAtt, counted }),
    load(s) { if (!s) return; data = s.data || []; on = !!s.on; counted = s.counted ?? null; setAtt(s.nAtt || 0); refresh(); replot(); analyze(); },
  };
};

/* ======================= mirror — гэрлийн ойлт ======================= */
P.mirror = (X, sub, K) => {
  const T = X.T, RC = 2.0, YP = 0.06, YR = 0.1, RD = 2.6, RA = 2.65, PHM = Math.asin(1.2 / RC), O = [0, YR, 0];
  const MIR = { pl: "Хавтгай толь", cc: "Хүнхэр толь (R = 20 см)", cv: "Гүдгэр толь (R = 20 см)" }, SHORT = { pl: "Хавтгай", cc: "Хүнхэр", cv: "Гүдгэр" };
  const half = (v) => Math.round(v * 2) / 2;
  /* ---- 3D ---- */
  X.add(X.cyl(3.45, 3.45, YP, "#eef2f6", { r: 0.8, seg: 72 }), 0, 0, 0);
  const dtx = K.tex(1024, 1024, (c, W) => {
    const m = W / 2, R = m - 6; c.clearRect(0, 0, W, W); c.fillStyle = "#fdfdfb"; c.beginPath(); c.arc(m, m, R, 0, TAU); c.fill(); c.strokeStyle = "#1e293b"; c.lineWidth = 4; c.stroke();
    for (let a = 0; a < 360; a++) { const s = Math.sin(a * D2R), co = Math.cos(a * D2R), ln = a % 10 === 0 ? 34 : a % 5 === 0 ? 22 : 12; c.lineWidth = a % 10 ? 1.5 : 3; c.beginPath(); c.moveTo(m + s * R, m + co * R); c.lineTo(m + s * (R - ln), m + co * (R - ln)); c.stroke();
      if (a % 10 === 0) { const q = a % 180, v = q <= 90 ? q : 180 - q; txt(c, String(v), m + s * (R - 60), m + co * (R - 60), 25, "#0f172a", "center", 800); } }
    c.setLineDash([14, 10]); c.strokeStyle = "#64748b"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(m, m - R + 90); c.lineTo(m, m + R - 90); c.stroke(); c.setLineDash([]);
    c.strokeStyle = "#334155"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(m - R + 90, m); c.lineTo(m + R - 90, m); c.stroke();
    txt(c, "нормаль", m + 14, m + R - 120, 24, "#64748b", "left", 700); txt(c, "тусах туяа", m - R * 0.56, m + R * 0.42, 24, "#94a3b8", "center", 700); txt(c, "ойсон туяа", m + R * 0.56, m + R * 0.42, 24, "#94a3b8", "center", 700);
  });
  const disc = new T.Mesh(new T.CircleGeometry(RD, 72), new T.MeshStandardMaterial({ map: dtx.tex, roughness: 0.85 })); disc.rotation.x = -Math.PI / 2; X.add(disc, 0, YP + 0.004, 0); X.tag(disc, "Өнцгийн хуваарьтай цаасан диск (нормалиас 0–90°)");
  const silver = new T.MeshStandardMaterial({ color: X.col("#eef3f8"), metalness: 1, roughness: 0.07, side: T.DoubleSide }), backM = X.mat("#334155", { r: 0.6, side: 2 });
  const mPl = X.add(new T.Group(), 0, YP, 0);
  { const f = X.box(2.4, 0.8, 0.03, silver); f.position.z = -0.015; mPl.add(f); const b = X.box(2.5, 0.84, 0.05, "#334155", { r: 0.6 }); b.position.z = -0.056; mPl.add(b); [-1.1, 1.1].forEach((x) => { const h = X.rbox(0.3, 0.16, 0.36, 0.03, "#1f2937"); h.position.set(x, 0, -0.1); mPl.add(h); }); }
  const arcM = (r, a0, m) => { const g = new T.CylinderGeometry(r, r, 0.8, 40, 1, true, a0, 2 * PHM); g.translate(0, 0.4, 0); return new T.Mesh(g, m); };
  const mCc = X.add(new T.Group(), 0, YP, RC); mCc.add(arcM(RC, Math.PI - PHM, silver), arcM(RC + 0.04, Math.PI - PHM, backM));
  const mCv = X.add(new T.Group(), 0, YP, -RC); mCv.add(arcM(RC, -PHM, silver), arcM(RC - 0.04, -PHM, backM));
  [mCc, mCv].forEach((g, k) => [-1, 1].forEach((s) => { const h = X.rbox(0.3, 0.16, 0.36, 0.03, "#1f2937"); h.position.set(s * 1.15, 0, k ? RC * Math.cos(PHM) - 0.15 : -RC * Math.cos(PHM) - 0.15); g.add(h); }));
  X.tag(mPl, MIR.pl); X.tag(mCc, MIR.cc); X.tag(mCv, MIR.cv);
  const arm = X.add(new T.Group(), 0, YP, 0);
  // хайрцаг 0.6 дм гүн (арын булан нь суурь дугуйн ирмэгээс гарахгүй); муруй толины үед 3 туяаг (±h) багтаахаар өргөсдөг
  const rb = X.rbox(1.0, 0.5, 0.6, 0.05, "#1f2937", { r: 0.5 }); rb.position.z = RA + 0.3; arm.add(rb);
  const sl = X.box(0.9, 0.36, 0.02, "#e5e7eb", { m: 0.6, r: 0.4 }); sl.position.set(0, 0.04, RA - 0.01); arm.add(sl);
  const lampM = K.emMat("#fff3b0", 2.5), lamp = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.06, 16), lampM); lamp.position.set(0, 0.53, RA + 0.3); arm.add(lamp);
  X.tag(arm, "Гэрлийн хайрцаг (12 В чийдэн, ангархай) — дарж өнцгийг 10°-аар өөрчлөх", () => { if (X.p.mir !== "pl" || series) return; X.setParam("i", X.p.i >= 80 ? 0 : Math.floor(X.p.i / 10) * 10 + 10); change(); });
  const psu = X.device({ w: 1.8, h: 1.0, d: 1.2, label: "12 В", labelY: 0.5, screen: false }); X.add(psu.g, -4.6, 0, -1.6, 0.9); X.tag(psu.g, "Гэрлийн хайрцгийн тэжээл 12 В");
  const jack = K.at(psu.g, [0.5, 0.3, 0.62]), JA = Math.atan2(-jack[0], jack[2]), JR = Math.hypot(jack[0], jack[2]), cab = K.curve({ n: 30, rs: 5, r: 0.03, color: "#1f2937" }); X.g.add(cab.mesh);
  const RED = "#e11d48", inc = [0, 1, 2].map(() => K.beam(RED, { solid: true, r: 0.022, op: 0.95 })), ref = [0, 1, 2].map(() => K.beam(RED, { solid: true, r: 0.022, op: 0.95 }));
  const virt = [0, 1].map(() => K.beam("#f59e0b", { solid: true, r: 0.014, op: 0.8 })), nrm = [0, 1].map(() => K.beam("#475569", { solid: true, r: 0.01, op: 0.8 }));
  const fdot = X.add(new T.Mesh(new T.SphereGeometry(0.06, 14, 10), K.glowMat("#f59e0b", 1, false)), 0, YR, 0); fdot.renderOrder = 7;
  const lblA = X.label("", [0, 1.7, -1.6], { cls: "big" }), lblF = X.label("F", fdot, { cls: "hot" });
  X.label("Гэрлийн хайрцаг", lamp);

  /* ---- төлөв ---- */
  let ic = 30, rdN = { i: 0, r: 0, f: 0 }, zf = 0, data = [], series = null, wait = 0;
  const curved = () => X.p.mir !== "pl", iTrue = () => (curved() ? Math.asin(X.p.h / 10 / RC) / D2R : X.p.i);
  const iMeas = () => (curved() ? Math.max(0, half(iTrue() + rdN.i)) : X.p.i), rMeas = () => Math.max(0, half(iTrue() + rdN.r)), fMeas = () => Math.abs(zf) * 10 + rdN.f;
  function geom() {
    const mode = X.p.mir, pl = mode === "pl"; mPl.visible = pl; mCc.visible = mode === "cc"; mCv.visible = mode === "cv";
    arm.rotation.y = pl ? -ic * D2R : 0;
    const bw = pl ? 1 : Math.max(1, 2 * X.p.h / 10 + 0.24); rb.scale.x = bw; sl.scale.x = pl ? 1 : Math.max(1, (2 * X.p.h / 10 + 0.16) / 0.9);
    // утас хайрцгийн араас дискийг тойрч (нумын куб Безье: k = 4/3·tan(Δ/4)) тэжээл рүү — өнцгийн хуваарьтай цаасан дээгүүр гарахгүй
    const a = pl ? ic * D2R : 0, e = K.at(arm, [0, 0.25, RA + 0.62]), k = 4 / 3 * Math.tan(Math.max(0.2, JA - a) / 4);
    const p1x = e[0] - Math.sin(a) * 0.3 - Math.cos(a) * k * 3.25, p1z = e[2] + Math.cos(a) * 0.3 - Math.sin(a) * k * 3.25, p2x = jack[0] + Math.cos(JA) * k * JR, p2z = jack[2] + Math.sin(JA) * k * JR;
    cab.set((t, o) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, cc = 3 * u * t * t, d = t * t * t; o[0] = a * e[0] + b * p1x + cc * p2x + d * jack[0]; o[1] = a * e[1] + b * 0.1 + cc * 0.1 + d * jack[1]; o[2] = a * e[2] + b * p1z + cc * p2z + d * jack[2]; });
    if (pl) {
      const a = ic * D2R; inc[0].set([-RA * Math.sin(a), YR, RA * Math.cos(a)], O, 1); ref[0].set(O, [2.85 * Math.sin(a), YR, 2.85 * Math.cos(a)], 1);
      for (let k = 1; k < 3; k++) { inc[k].set(O, O, 0); ref[k].set(O, O, 0); } virt.forEach((b) => b.set(O, O, 0)); nrm.forEach((b) => b.set(O, O, 0)); fdot.visible = false; lblF.show(false);
      lblA.set(`i = ${X.p.i.toFixed(1)}° · r = ${rMeas().toFixed(1)}°`);
    } else {
      const h = X.p.h / 10, sg = mode === "cc" ? 1 : -1;
      [0, 1, -1].forEach((s, k) => {
        const xk = s * h, th = Math.asin(xk / RC), zk = sg * (RC - Math.sqrt(RC * RC - xk * xk)), Pk = [xk, YR, zk]; inc[k].set([xk, YR, RA], Pk, 1);
        if (!s) { ref[0].set(O, O, 0); return; }
        const dx = -sg * Math.sin(2 * th), dz = Math.cos(2 * th); ref[k].set(Pk, [xk + dx * 3.0, YR, zk + dz * 3.0], 1);
        const zc = zk + sg * (xk / Math.sin(2 * th)) * dz; if (s > 0) zf = zc;
        virt[k - 1].set(Pk, [0, YR, zc], sg < 0 ? 0.75 : 0); nrm[k - 1].set(Pk, [xk - sg * Math.sin(th) * 1.1, YR, zk + Math.cos(th) * 1.1], 0.7);
      });
      fdot.visible = true; fdot.position.set(0, YR, zf); lblF.show(true);
      lblA.set(`h = ${X.p.h.toFixed(1)} см · i = ${iMeas().toFixed(1)}° · r = ${rMeas().toFixed(1)}° · F = ${fMeas().toFixed(1)} см`);
    }
  }
  function change() { rdN = { i: X.noise(0.2), r: X.noise(0.35), f: X.noise(0.08) }; if (curved()) geom(); X.step(1); }
  const replot = () => X.plotSet(0, data.filter((d) => d.m === X.p.mir).map((d) => [d.i, d.r]).sort((a, b) => a[0] - b[0]));
  function rec() {
    const i = iMeas(), r = rMeas(), cv = curved(), F = cv ? +fMeas().toFixed(1) : null;
    data.push({ m: X.p.mir, i, r, h: cv ? X.p.h : null, F });
    X.row([SHORT[X.p.mir], cv ? X.p.h : "—", i, r, +(r - i).toFixed(1), cv ? F : "—"]); replot(); X.step(2); analyze();
  }
  function analyze() {
    const ds = data.filter((d) => d.m === X.p.mir); if (uniq(ds.map((d) => d.i)) < 4) return;
    const f = X.linfit(ds.map((d) => [d.i, d.r])); if (!f) return; X.step(3);
    let s = `r–i шулууны налалт <b>${f.a.toFixed(3)}</b> (онол 1.000), огтлол ${f.b.toFixed(2)}°, |r − i|-ийн дундаж ${mean(ds.map((d) => Math.abs(d.r - d.i))).toFixed(2)}° (уншилтын алдаа ±0.5°) ⇒ <b>ойлтын өнцөг тусгалын өнцөгтэй тэнцүү: r = i</b>; тусах туяа, ойсон туяа, нормаль нэг хавтгайд оршино.`;
    if (X.p.mir !== "pl") { const a = ds.reduce((p, d) => (d.h < p.h ? d : p), ds[0]), b = ds.reduce((p, d) => (d.h > p.h ? d : p), ds[0]); X.step(4);
      s += ` Муруй толины цэг бүрд хууль мөн биелнэ (нормаль — муруйлтын төв рүү). Тэнхлэгт ойр туяа (h = ${a.h} см) тэнхлэгийг толиноос <b>${a.F} см</b>-т огтолно — фокусын зай f = R/2 = 10 см${X.p.mir === "cv" ? " (гүдгэр толинд хуурмаг фокус — ойсон туяаны үргэлжлэл толины ард огтлолцоно)" : ""}; захын туяа (h = ${b.h} см) ${b.F} см-т огтолж байгаа нь <b>бөмбөлөг аберраци</b>.`; }
    X.result(s);
  }
  return {
    title: "Гэрлийн ойлтын хууль",
    goal: "Гэрлийн хайрцгийн нарийн туяаг толинд тусгаж, тусгалын ба ойлтын өнцгийг хэмжин ойлтын хуулийг (r = i) шалгах; хүнхэр, гүдгэр толины фокусыг туяагаар байгуулж тодорхойлох.",
    kit: ["Гэрлийн хайрцаг (12 В чийдэн, 1 ба 3 ангархайтай)", "Тэжээл 12 В", "Хавтгай толь", "Хүнхэр ба гүдгэр цилиндр толь (R = 20 см)", "Өнцгийн хуваарьтай цаасан диск (0.5° уншилт)", "Шугам"],
    theory: "<p><b>Ойлтын хууль:</b> тусах туяа, ойсон туяа болон тусгалын цэгт татсан нормаль нэг хавтгайд оршино; <b>ойлтын өнцөг тусгалын өнцөгтэй тэнцүү: r = i</b> (өнцгүүдийг нормалиас хэмжинэ).</p><p>Муруй толины жижиг хэсэг бүр хавтгай толь шиг ойлгоно; нормаль нь муруйлтын төвийг дайрна. Гол тэнхлэгтэй параллель туяанууд <b>хүнхэр толиноос</b> ойгоод фокус F-д цугларна, <b>гүдгэр толиноос</b> сарниж, үргэлжлэл нь толины ард хуурмаг фокуст огтлолцоно: <b>f = R/2</b>.</p><p>Тэнхлэгээс хол туссан туяа толинд арай ойр огтолно: зай = R − R/(2cos θ), sin θ = h/R — бөмбөлөг аберраци.</p>",
    safety: "Гэрлийн хайрцгийн чийдэн халуун — гараар бүү хүр. Толины ирмэг хурц байж болно; толийг унагаж хагалахаас болгоомжил. Туяаг нүд рүү бүү чиглүүл.",
    steps: ["Толийг дискийн голд, 90°–90° шугамын дагуу тавина (бэлэн)", "Гэрлийн хайрцгийг эргүүлж тусгалын өнцөг i-г тохируулна", "Ойсон туяаны өнцөг r-ийг дискээс уншиж «Бүртгэх»; 10°–80° хооронд давтана (эсвэл «Цуврал»)", "r–i графикийн налалт 1 болохыг шалгана", "Хүнхэр / гүдгэр толийг сонгож, параллель туяагаар фокусыг олж R/2-той харьцуулна"],
    params: [{ k: "mir", n: "Толь", opts: Object.entries(MIR), v: "pl" }, { k: "i", n: "Тусгалын өнцөг i (хавтгай толь)", u: "°", min: 0, max: 85, step: 1, v: 30 }, { k: "h", n: "Туяаны тэнхлэгээс зай h (муруй толь)", u: "см", min: 1, max: 9, step: 0.5, v: 4 }],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "rec" }, { k: "ser", n: "Цуврал хэмжилт", icon: "timer" }],
    chart: { x: "Тусгалын өнцөг i, °", y: "Ойлтын өнцөг r, °", type: "scatter", fit: true },
    cols: ["Толь", "h, см", "i, °", "r, °", "r − i, °", "F зай, см"],
    view: { pos: [0, 8.8, 7.4], target: [0, 0, 0.3] },
    reset() { ic = X.p.i; data = []; series = null; serBtn(X, false); X.plotClear(); X.result(null); rdN = { i: X.noise(0.2), r: X.noise(0.35), f: X.noise(0.08) }; geom(); X.step(0); },
    onParam(k) { change(); if (k === "mir") { ic = X.p.i; replot(); X.result(null); analyze(); } geom(); },
    onAction(k) {
      if (k === "rec") { if (!curved() && Math.abs(ic - X.p.i) > 0.3) { X.note("Гэрлийн хайрцаг байрандаа очихыг хүлээнэ үү", true); return; } rec(); }
      else if (k === "ser") { series = { vs: curved() ? [1, 2, 3, 4, 5, 6, 7, 8] : [10, 20, 30, 40, 50, 60, 70, 80], i: 0, go: false }; serBtn(X, true); }
    },
    tick(dt) {
      if (series) {
        if (!series.go) { if (series.i >= series.vs.length) { series = null; serBtn(X, false); } else { X.setParam(curved() ? "h" : "i", series.vs[series.i]); change(); geom(); series.go = true; wait = 0; } }
        else if ((curved() || Math.abs(ic - X.p.i) < 0.01) && (wait += dt) > 0.22) { rec(); series.i++; series.go = false; }
      }
      if (!curved() && ic !== X.p.i) { const d = X.p.i - ic, st = 160 * dt; ic = Math.abs(d) <= st ? X.p.i : ic + Math.sign(d) * st; geom(); }
    },
    read: () => (curved() ? [["Туяаны зай h", X.p.h.toFixed(1), "см"], ["Тусгалын өнцөг i", iMeas().toFixed(1), "°"], ["Ойлтын өнцөг r", rMeas().toFixed(1), "°"], ["Огтлолын зай F", fMeas().toFixed(1), "см"], ["R/2", (RC * 5).toFixed(1), "см"]]
      : [["Тусгалын өнцөг i", X.p.i.toFixed(1), "°"], ["Ойлтын өнцөг r", rMeas().toFixed(1), "°"], ["r − i", (rMeas() - X.p.i).toFixed(1), "°"]]),
    busy: () => !!series || (!curved() && ic !== X.p.i),
    snap: () => ({ data: data.slice(-50), rdN }),
    load(s) { if (!s) return; data = s.data || []; if (s.rdN) rdN = s.rdN; geom(); replot(); analyze(); },
  };
};

/* ======================= lens — линзээр дүрс байгуулах ======================= */
P.lens = (X, sub, K) => {
  // DA — линзийн нээлхийн диаметр, см (зурсан линз ⌀ 9.2 см); BT — дүрсийг тод гэж тооцох сарнилын дугуйн радиусын дээд хязгаар, см;
  // XVMIN — хуурмаг дүрсийн байгуулалтыг харуулах хамгийн зүүн x (вандангийн гадна агаарт байж болно — энэ нь зөвхөн байгуулалт)
  const T = X.T, XO = -6.0, AX = 2.3, HO = 0.2, DA = 9.2, BT = 0.2, RTOP = 0.28, SMAX = 129, PPC = 12.8, XVMIN = -10.5;
  const LENS = { f10: ["Линз f = 10 см (+10 дптр)", 10], f15: ["Линз f = 15 см (+6.7 дптр)", 15], f20: ["Линз f = 20 см (+5 дптр)", 20], unk: ["Үл мэдэгдэх линз", +(11 + Math.random() * 7).toFixed(1)] };
  const fT = {}; for (const k in LENS) fT[k] = LENS[k][1] * (k === "unk" ? 1 : 1 + X.rand(-0.01, 0.01));
  /* ---- 3D: оптик вандан ---- */
  [-6.6, 6.6].forEach((x) => X.add(X.rbox(0.3, 0.12, 1.1, 0.03, "#374151"), x, 0, 0));
  X.tag(X.add(X.rbox(14.2, 0.16, 0.42, 0.03, "#a7b0bb", { m: 0.6, r: 0.35 }), 0, 0.12, 0), "Оптик вандан 1.4 м (см хуваарьтай)");
  const sc = K.ruler(140, { w: 0.13, every: 10, ppc: 14, hpx: 30, bg: "#d9dee5" }); sc.rotation.x = -Math.PI / 2; X.add(sc, 0, RTOP + 0.004, 0.14);
  const carrier = (x, h) => { const g = X.add(new T.Group(), x, RTOP, 0); g.add(X.rbox(0.5, 0.16, 0.58, 0.04, "#2b3340", { r: 0.4 })); const p = X.cyl(0.045, 0.045, h, "#c3c9d1", { m: 0.85, r: 0.25 }); p.position.y = 0.14; g.add(p); return g; };
  const AY = AX - RTOP;
  // гэрэлтүүлэгч + сумтай слайд (объект)
  const cL = carrier(XO - 0.5, AY - 0.6); const lampB = X.rbox(1.0, 1.0, 0.9, 0.06, "#1f2937", { r: 0.5 }); lampB.position.y = AY - 0.5; cL.add(lampB);
  const drawArrow = (c, cx, cy, hp, lw, col) => { c.strokeStyle = col; c.fillStyle = col; c.lineWidth = lw; c.lineCap = "round"; c.lineJoin = "round"; cy += hp / 2;
    c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy - hp * 0.8); c.moveTo(cx, cy - hp * 0.4); c.lineTo(cx - hp * 0.3, cy - hp * 0.4); c.stroke();
    c.beginPath(); c.moveTo(cx, cy - hp); c.lineTo(cx - hp * 0.2, cy - hp * 0.7); c.lineTo(cx + hp * 0.2, cy - hp * 0.7); c.closePath(); c.fill(); c.stroke(); };
  const otx = K.tex(128, 128, (c) => { c.fillStyle = "#0b0b0d"; c.fillRect(0, 0, 128, 128); c.shadowColor = "#ffe9a8"; c.shadowBlur = 8; drawArrow(c, 64, 64, 128 * 2 * HO / 0.9, 5, "#fff6cf"); c.shadowBlur = 0; });
  const slide = K.plane(0.9, 0.9, otx.tex); slide.rotation.y = Math.PI / 2; slide.position.set(0.506, AY, 0); cL.add(slide); X.tag(cL, "Гэрэлтүүлэгч ба сумтай слайд — биет (өндөр 4 см)");
  // линз
  const cLn = carrier(0, AY - 0.56); const ring = new T.Mesh(new T.TorusGeometry(0.5, 0.05, 10, 40), X.mat("#1f2937", { r: 0.4, m: 0.3 })); ring.rotation.y = Math.PI / 2; ring.position.y = AY; cLn.add(ring);
  const lpts = []; for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 + Math.PI * i / 16; lpts.push([0.46 * Math.cos(a), 0.075 * Math.sin(a)]); }
  const glassM = new T.MeshPhysicalMaterial({ color: X.col("#cfeeff"), roughness: 0.03, transparent: true, opacity: 0.42, clearcoat: 1, side: T.DoubleSide, depthWrite: false });
  const lensM = X.lathe(lpts, glassM); lensM.rotation.z = Math.PI / 2; lensM.position.y = AY; lensM.renderOrder = 3; cLn.add(lensM); X.tag(cLn, "Цуглуулагч (гүдгэр) линз, ⌀ 9.2 см");
  // дэлгэц
  const cS = carrier(2, AY - 1.1); const card = X.box(0.04, 2.1, 2.1, "#f4f4ee", { r: 0.9 }); card.position.y = AY - 1.05; cS.add(card);
  const icv = K.canvas(256, 256), ictx = icv.getContext("2d"), itex = K.ctex(icv), tcv = K.canvas(256, 256), tctx = tcv.getContext("2d");
  const img = K.plane(2.0, 2.0, itex); img.rotation.y = -Math.PI / 2; img.position.set(-0.024, AY, 0); cS.add(img); X.tag(cS, "Цагаан дэлгэц (20 × 20 см)");
  // фокусын тэмдэг, оптик тэнхлэг, туяанууд
  const fm = [0, 1].map(() => X.add(X.box(0.05, 0.22, 0.46, "#f59e0b"), 0, RTOP, 0));
  const axis = K.beam("#94a3b8", { solid: true, r: 0.006, op: 0.55 }); axis.set([XO, AX, 0], [7.05, AX, 0]);
  const RC3 = ["#ef4444", "#16a34a", "#2563eb"], rin = RC3.map((c) => K.beam(c, { solid: true, r: 0.014, op: 0.95 })), rout = RC3.map((c) => K.beam(c, { solid: true, r: 0.014, op: 0.95 })), rvi = RC3.map((c) => K.beam(c, { solid: true, r: 0.008, op: 0.6 }));
  const vtx = K.tex(64, 256, (c) => { c.clearRect(0, 0, 64, 256); drawArrow(c, 40, 128, 244, 7, "rgba(124,58,237,.75)"); });
  const vimg = K.plane(1, 1, vtx.tex, { tr: true, side: 2 }); vimg.renderOrder = 7; X.g.add(vimg); vimg.visible = false;
  // хуурмаг дүрс биетийн ард (гэрэлтүүлэгчийн хайрцаг дотор/ард) үүсдэг тул байгуулалтын шугам, сумыг хайрцгаар халхлуулахгүй
  vimg.material.depthTest = false; rvi.forEach((b) => { b.mesh.material.depthTest = false; b.mesh.renderOrder = 7; });
  const ov = X.overlay({ title: "Дэлгэцийн дүрс", w: 200, h: 200 });
  const lblU = X.label("", [0, 0, 0], { cls: "big" }), lblF = fm.map((m) => X.label("F", m, { cls: "hot" })), lblV = X.label("Хуурмаг дүрс", vimg);
  X.label("Биет", [XO, AX + 0.5, 0]);

  /* ---- оптик ---- */
  let uC = 30, sC = 25, dirty = true, data = [], series = null, wait = 0;
  const F = () => fT[X.p.lens], sEff = () => Math.min(X.p.s, SMAX - X.p.u);
  const blur = (u, s) => DA / 2 * Math.abs(1 - s * (1 / F() - 1 / u));     // дэлгэц дээрх сарнилын дугуйн радиус, см
  const sharp = () => 1 / (1 + (blur(uC, sC) / (0.8 * BT)) ** 2);
  function render() {
    const u = uC, s = sC, b = blur(u, s), M = s / u, hp = 2 * HO * 10 * M * PPC, bp = b * PPC, lw = Math.max(1.5, 0.3 * M * PPC);
    const n = clamp(Math.round(256 / Math.max(1, bp / 1.3)), 6, 256), k = n / 256, al = clamp(1.25 / (0.5 + 0.75 * M), 0.3, 1) * clamp(lw / (lw + 1.5 * bp), 0.1, 1);
    tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.clearRect(0, 0, 256, 256); tctx.setTransform(k, 0, 0, -k, 0, 256 * k);           // урвуу (дээд талаараа доош), толин тусгалтай
    drawArrow(tctx, 128, 128, hp, Math.max(lw, 1.4 / k), "#fff3c4");
    ictx.globalAlpha = 1; ictx.fillStyle = "#bdbab0"; ictx.fillRect(0, 0, 256, 256); ictx.imageSmoothingEnabled = true; ictx.imageSmoothingQuality = "high";
    ictx.globalAlpha = al; ictx.drawImage(tcv, 0, 0, n, n, 0, 0, 256, 256); ictx.globalAlpha = al * 0.6; ictx.drawImage(tcv, 0, 0, n, n, 0, 0, 256, 256); ictx.globalAlpha = 1;
    itex.needsUpdate = true; const zm = hp < 60 ? 2 : 1; ov.ctx.drawImage(icv, 128 - 128 / zm, 128 - 128 / zm, 256 / zm, 256 / zm, 0, 0, ov.W, ov.H); ov.title(zm > 1 ? "Дэлгэцийн дүрс (×2)" : "Дэлгэцийн дүрс");
  }
  function place() {
    const u = uC / 10, s = sC / 10, f = F() / 10, xl = XO + u, xs = xl + s, show = !!X.p.rays, unk = X.p.lens === "unk";
    cLn.position.x = xl; cS.position.x = xs; lensM.scale.y = clamp(1.6 / f, 0.6, 1.8);
    fm[0].position.x = xl - f; fm[1].position.x = xl + f; fm.forEach((m, i) => { m.visible = !unk && Math.abs(m.position.x) < 7; lblF[i].show(m.visible); });
    const inv = 1 / f - 1 / u, virt = inv < -1e-6, v = virt ? 1 / inv : 0, xv = xl + v, ys = [HO, 0, Math.abs(u - f) > 1e-3 ? -HO * f / (u - f) : 99], Ot = [XO, AX + HO, 0];
    ys.forEach((yk, k) => {
      const ok = show && Math.abs(yk) <= 0.46, mIn = (yk - HO) / u, mOut = mIn - yk / f, Pk = [xl, AX + yk, 0];
      rin[k].set(Ot, Pk, ok ? 1 : 0); rout[k].set(Pk, [xs, AX + yk + mOut * s, 0], ok ? 1 : 0);
      rvi[k].set(Pk, [xv, AX + yk + mOut * v, 0], ok && virt && xv > XVMIN ? 1 : 0);
    });
    const hv = HO * Math.abs(v / u); vimg.visible = show && virt && xv > XVMIN && hv < 2; lblV.show(vimg.visible);
    if (vimg.visible) { vimg.scale.set(Math.max(0.25, hv * 0.5), 2 * hv, 1); vimg.position.set(xv, AX, 0); }
    lblU.pos[0] = xl; lblU.pos[1] = AX + 0.95; lblU.set(`u = ${uC.toFixed(1)} см · v = ${sC.toFixed(1)} см`);
  }
  const nature = (u) => (u > F() * 1.001 ? "Бодит, урвуу" : u < F() * 0.999 ? "Хуурмаг, шулуун, томорсон" : "Дүрс үүсэхгүй (u = f)");
  const moved = () => Math.abs(uC - X.p.u) < 0.05 && Math.abs(sC - sEff()) < 0.05;
  const replot = () => X.plotSet(0, data.filter((d) => d.l === X.p.lens).map((d) => [+(100 / d.u).toFixed(4), +(100 / d.v).toFixed(4)]).sort((a, b) => a[0] - b[0]));
  function focus(quiet) {
    const u = X.p.u, inv = 1 / F() - 1 / u; if (inv <= 1e-4) { if (!quiet) X.note("u ≤ f үед бодит дүрс үүсэхгүй — линзийг биетээс холдуулна уу", true); return false; }
    const v = 1 / inv; if (u + v > SMAX || v > 110) { if (!quiet) X.note("Дүрс вандангийн гадна үүснэ — линзийг биетээс холдуулна уу", true); return false; }
    X.setParam("s", clamp(Math.round((v + X.noise(0.004 * v + 0.08)) * 2) / 2, 5, 110)); X.step(2); return true;
  }
  function rec() {
    if (!moved()) { X.note("Линз, дэлгэц байрандаа очихыг хүлээнэ үү", true); return; }
    const u = X.p.u, s = sEff(), name = LENS[X.p.lens][0].split(" (")[0];
    if (1 / F() - 1 / u <= 1e-4) { X.row([name, u, "—", +(100 / u).toFixed(3), "—", "—", nature(u)]); X.step(5); return; }
    if (blur(u, s) > BT) { X.note("Дүрс тод биш байна — дэлгэцийг шилжүүлж тодруулна уу («Тодруулах»)", true); return; }
    const M = s / u * (1 + X.noise(0.015)); data.push({ l: X.p.lens, u, v: s });
    X.row([name, u, s, +(100 / u).toFixed(3), +(100 / s).toFixed(3), +M.toFixed(2), "Бодит, урвуу, " + (M > 1.05 ? "томорсон" : M < 0.95 ? "жижгэрсэн" : "ижил хэмжээтэй")]);
    replot(); X.step(3); analyze();
  }
  function analyze() {
    const ds = data.filter((d) => d.l === X.p.lens); if (uniq(ds.map((d) => d.u)) < 3) return;
    const f = X.linfit(ds.map((d) => [100 / d.u, 100 / d.v])); if (!f || f.b <= 0) return; X.step(4);
    const fe = 100 / f.b, fm2 = mean(ds.map((d) => d.u * d.v / (d.u + d.v))), nom = LENS[X.p.lens][1];
    X.result(`1/v – 1/u шулууны налалт ${f.a.toFixed(3)} (онол −1), огтлол 1/f = ${f.b.toFixed(3)} м⁻¹ ⇒ <b>f = ${fe.toFixed(1)} см</b>, оптик хүч D = ${f.b.toFixed(2)} дптр; uv/(u+v)-ийн дундаж ${fm2.toFixed(1)} см. ` + (X.p.lens === "unk" ? `Үл мэдэгдэх линзийн жинхэнэ фокусын зай ${nom} см (зөрүү ${pct(fe, nom)}).` : `Линзийн нэрлэсэн f = ${nom} см (зөрүү ${pct(fe, nom)}).`) + ` u &gt; 2f үед дүрс жижгэрсэн, f &lt; u &lt; 2f үед томорсон, u &lt; f үед хуурмаг (дэлгэц дээр буухгүй).`);
  }
  const tk = every(14);
  return {
    title: "Цуглуулагч линзээр дүрс байгуулах",
    goal: "Оптик вандан дээр биет, линз, дэлгэцийг байрлуулж тод дүрс гарган u, v зайг хэмжих; нимгэн линзийн томьёо 1/u + 1/v = 1/f-ийг шалгаж фокусын зай, өсгөлтийг тодорхойлох; дүрсийн шинжийг туяаны зураглалаар тайлбарлах.",
    kit: ["Оптик вандан 1.4 м (см хуваарьтай), гулсагч суурь 3 ш", "Гэрэлтүүлэгч, сумтай слайд (4 см)", "Цуглуулагч линз f = 10, 15, 20 см ба үл мэдэгдэх линз", "Цагаан дэлгэц", "Шугам"],
    theory: "<p>Нимгэн линзийн томьёо: <b>1/u + 1/v = 1/f</b> (u — биетийн зай, v — дүрсийн зай, f — фокусын зай). Шугаман өсгөлт <b>M = h′/h = v/u</b>; оптик хүч D = 1/f (дптр, f метрээр).</p><p>Дүрс байгуулах гурван туяа: ① гол тэнхлэгтэй параллель туяа линзийн дараа арын фокусыг дайрна; ② линзийн төвийг дайрсан туяа хугарахгүй; ③ урд фокусыг дайрсан туяа линзийн дараа тэнхлэгтэй параллель болно.</p><p>u &gt; 2f: бодит, урвуу, жижгэрсэн · u = 2f: ижил хэмжээтэй (v = 2f) · f &lt; u &lt; 2f: бодит, урвуу, томорсон · u &lt; f: хуурмаг, шулуун, томорсон (томруулагч шил).</p><p>1/v = −1/u + 1/f тул 1/v–1/u график налалт −1, огтлол 1/f бүхий шулуун.</p>",
    safety: "Гэрэлтүүлэгчийн чийдэн халуун — гараар бүү хүр. Линзийг ирмэгээс нь барьж, гадаргууд хуруугаа бүү хүргэ. Линзээр нар луу бүү хар.",
    steps: ["Линзээ сонгож, биетээс u зайд байрлуулна", "Дэлгэцийг шилжүүлж сумны дүрсийг хамгийн тод болгоно", "«Тодруулах» товч дэлгэцийг тод дүрсийн байрлалд аваачна (гараар ч олж болно)", "«Бүртгэх» — u, v, өсгөлт, дүрсийн шинжийг тэмдэглэж, 5-аас дээш u-д давтана", "1/v–1/u графикийн огтлолоос f-ийг олно", "u &lt; f болгож хуурмаг дүрсийг туяаны зураглалаар ажиглана"],
    params: [{ k: "lens", n: "Линз", opts: Object.entries(LENS).map(([k, v]) => [k, v[0]]), v: "f15" }, { k: "u", n: "Биет–линзийн зай u", u: "см", min: 6, max: 60, step: 0.5, v: 30 }, { k: "s", n: "Линз–дэлгэцийн зай", u: "см", min: 5, max: 110, step: 0.5, v: 24 }, { k: "rays", n: "Туяаны зураглал харуулах", bool: true, v: true }],
    actions: [{ k: "foc", n: "Тодруулах", pri: true, icon: "eye" }, { k: "ser", n: "Цуврал (6 байрлал)", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "1/u, м⁻¹", y: "1/v, м⁻¹", type: "scatter", fit: true },
    cols: ["Линз", "u, см", "v, см", "1/u, м⁻¹", "1/v, м⁻¹", "Өсгөлт M", "Дүрсийн шинж"],
    view: { pos: [-2.0, 7.8, 16.4], target: [-1.6, 2.8, 0] },
    reset() { uC = X.p.u; sC = sEff(); data = []; series = null; serBtn(X, false); X.plotClear(); X.result(null); place(); render(); dirty = false; X.step(0); },
    // дэлгэц вандангийн төгсгөлөөс цааш явахгүй — гулсуурыг бодит байрлалтай нь тааруулна
    onParam(k) { dirty = true; if ((k === "u" || k === "s") && X.p.s > SMAX - X.p.u) X.setParam("s", SMAX - X.p.u); if (k === "u") X.step(0); if (k === "s") X.step(1); if (k === "lens") { replot(); X.result(null); analyze(); } },
    onAction(k) {
      if (k === "foc") focus();
      else if (k === "rec") rec();
      else if (k === "ser") { const f = LENS[X.p.lens][1]; series = { us: [1.25, 1.5, 1.75, 2, 2.5, 3].map((m) => Math.min(60, Math.round(f * m * 2) / 2)), i: 0, go: false }; serBtn(X, true); }
    },
    tick(dt) {
      if (series) {
        if (!series.go) { if (series.i >= series.us.length) { series = null; serBtn(X, false); } else { X.setParam("u", series.us[series.i]); if (!focus(true)) series.i++; else { series.go = true; wait = 0; } } }
        else if ((wait += dt) > 0.25 && moved()) { rec(); series.i++; series.go = false; }
      }
      const tu = X.p.u, ts = sEff(), k = 1 - Math.exp(-dt * 9);
      if (uC !== tu || sC !== ts) { uC = Math.abs(tu - uC) < 0.02 ? tu : lerp(uC, tu, k); sC = Math.abs(ts - sC) < 0.02 ? ts : lerp(sC, ts, k); dirty = true; place(); }
      if (dirty && tk(dt)) { dirty = uC !== tu || sC !== ts; place(); render(); }
    },
    read: () => { const u = X.p.u, s = sEff(), real = u > F() * 1.001; return [["Биетийн зай u", u.toFixed(1), "см"], ["Дэлгэцийн зай v", s.toFixed(1), "см"], ["Тод байдал", (sharp() * 100).toFixed(0), "%"], ["Дүрсийн өндөр", real ? (4 * s / u).toFixed(1) : "—", "см"], ["Өсгөлт v/u", real ? (s / u).toFixed(2) : "—", "×"], ["Дүрс", nature(u)], ["uv/(u+v)", real && sharp() > 0.7 ? (u * s / (u + s)).toFixed(1) : "—", "см"]]; },
    busy: () => !!series || !moved(),
    snap: () => ({ data: data.slice(-50) }),
    load(s) { if (!s) return; data = s.data || []; dirty = true; replot(); analyze(); },
  };
};

/* ======================= sound — резонансын хоолойгоор дууны хурд ======================= */
P.sound = (X, sub, K) => {
  const T = X.T, YB = 0.7, YT = 12.7, RTU = 0.2, EC = 0.6 * 0.02, LMAX = 110, DEL = 0.07, RODX = -0.9, RODZ = -0.6, DX = 0.832, DZ = 0.555;
  const FORKS = [[256, "256 Гц (до¹)"], [320, "320 Гц (ми¹)"], [384, "384 Гц (соль¹)"], [440, "440 Гц (ля¹)"], [512, "512 Гц (до²)"]];
  const vS = () => 331.3 + 0.606 * X.p.T, kw = () => TAU * X.p.f / vS();
  const resp = (Lc) => 1 / Math.sqrt(Math.cos(kw() * (Lc / 100 + EC)) ** 2 + DEL * DEL);
  const dB = (Lc, amp) => 10 * Math.log10(10 ** 3.4 + 10 ** ((50 + 20 * Math.log10(Math.max(1e-4, resp(Lc) * amp))) / 10));
  /* ---- 3D ---- */
  const stand = X.stand(13.7); X.add(stand.g, 0.15, 0, -0.05); X.tag(stand.g, "Штатив");
  stand.clamp(4.5, 0.92, -0.588); stand.clamp(10.2, 0.92, -0.588);
  X.add(X.cyl(0.4, 0.46, YB - 0.22, "#1f2937", { r: 0.5 }), 0, 0.22, 0);
  const nip = X.add(X.cyl(0.07, 0.07, 0.3, "#475569"), 0.3, 0.5, 0); nip.rotation.z = -Math.PI / 2;
  const tube = X.add(X.cyl(RTU, RTU, YT - YB, X.glass(), { open: true, seg: 32 }), 0, YB, 0); tube.renderOrder = 2; X.tag(tube, "Шилэн резонансын хоолой (⌀ 4 см, 1.2 м)");
  const wM = new T.MeshStandardMaterial({ color: X.col("#4a9fe0"), transparent: true, opacity: 0.72, roughness: 0.15, depthWrite: false });
  const water = X.add(X.cyl(RTU * 0.93, RTU * 0.93, 1, wM, { seg: 24 }), 0, YB, 0); water.renderOrder = 1;
  const rul = K.ruler(110, { w: 0.3, every: 10, rev: true }); rul.rotation.z = Math.PI / 2; X.add(rul, -0.38, YT - 5.5, 0.06); X.tag(rul, "Шугам (см) — 0 нь хоолойн амсарт");
  X.add(X.box(0.34, 11.2, 0.03, "#d6c7a1", { r: 0.7 }), -0.38, YT - 11.1, 0.03);
  // камертон (сэрээ)
  const YF = YT + 0.3, fork = X.add(new T.Group(), RODX + 0.4 * DX, YF, RODZ + 0.4 * DZ); fork.rotation.y = -0.588;
  const steel = { m: 0.9, r: 0.22 }; const stem = X.cyl(0.035, 0.035, 0.38, "#cfd4da", steel); stem.rotation.z = Math.PI / 2; fork.add(stem);
  const yoke = X.box(0.08, 0.07, 0.24, "#cfd4da", steel); yoke.position.y = -0.035; fork.add(yoke);
  const prongs = [-1, 1].map((s) => { const g = new T.Group(); g.position.z = s * 0.09; const b = X.box(1, 0.07, 0.055, "#cfd4da", steel); b.position.set(0.5, -0.035, 0); g.add(b); fork.add(g); return g; });
  stand.clamp(YF + 0.11, 0.22, -0.588); X.tag(fork, "Камертон — дарж цохих", () => hit());
  // микрофон + дууны түвшин хэмжигч
  stand.clamp(YT - 0.5, 0.67, -0.838);
  X.tag(X.add(X.cyl(0.07, 0.07, 0.62, "#111827", { r: 0.5 }), RODX + 0.67 * 0.669, YT - 0.58, RODZ + 0.67 * 0.743), "Микрофон");
  X.add(X.sphere(0.1, "#374151", { r: 0.95 }), RODX + 0.67 * 0.669, YT + 0.1, RODZ + 0.67 * 0.743);
  const slm = K.meter(5.3, 1.3, -0.45, { label: "Дууны түвшин хэмжигч", w: 2.7, tag: "Дууны түвшин хэмжигч (дБ)" });
  K.cable([RODX + 0.45, YT - 0.58, RODZ + 0.5], K.at(slm.g, [-1.0, 0.4, -0.66]), "#1f2937", { sag: 4, dz: -0.6 });
  const thm = K.meter(-3.0, 0.4, 0.3, { label: "Термометр", w: 1.9, h: 1.15, d: 0.9, tag: "Агаарын температур" });
  // нөөцийн сав (холбогдсон савны зарчмаар усны түвшинг өөрчилнө)
  X.add(X.rbox(1.7, 0.2, 1.5, 0.05, "#2b3340", { r: 0.4 }), 2.9, 0, -0.2); X.add(X.cyl(0.06, 0.06, 13.2, "#c7ccd4", { m: 0.85, r: 0.25 }), 2.9, 0.2, -0.6);
  const resv = X.add(new T.Group(), 2.9, 5, 0);
  { const gl = X.cyl(0.55, 0.5, 1.5, X.glass(), { open: true, seg: 32 }); gl.position.z = 0.1; gl.renderOrder = 2; resv.add(gl); const bt = X.cyl(0.5, 0.5, 0.05, "#94a3b8", { r: 0.4 }); bt.position.z = 0.1; resv.add(bt);
    const w = X.cyl(0.49, 0.47, 0.9, wM, { seg: 24 }); w.position.set(0, 0.05, 0.1); w.renderOrder = 1; resv.add(w);
    const boss = X.box(0.24, 0.24, 0.24, "#374151", { m: 0.5 }); boss.position.set(0, 0.5, -0.6); resv.add(boss); const ar = X.box(0.08, 0.1, 0.3, "#475569", { m: 0.4 }); ar.position.set(0, 0.57, -0.4); resv.add(ar); }
  X.tag(resv, "Нөөцийн сав — өргөж/буулгахад хоолой дахь усны түвшин дагана");
  const hose = K.curve({ n: 40, rs: 6, r: 0.06, color: "#b45309", ref: [0, 0, 1], rough: 0.7 }); X.g.add(hose.mesh); X.tag(hose.mesh, "Резин хоолой");
  // тогтсон долгионы дүрслэл (агаарын бөөмсийн шилжилтийн далайц)
  const NW = 60, wl = [0, 1].map(() => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array((NW + 1) * 3), 3)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e4);
    const l = new T.Line(g, new T.LineBasicMaterial({ color: X.col("#f43f5e"), transparent: true, opacity: 0.9, depthWrite: false })); l.frustumCulled = false; l.renderOrder = 6; X.g.add(l); return l; });
  const lblL = X.label("", [0.9, YT - 2, 0.3], { cls: "big" }); X.label("Камертон", [0.3, YF + 0.75, 0]); X.label("Нөөцийн сав", resv);

  /* ---- төлөв ---- */
  let Lc = 30, amp = 0, ph = 0, lev = 34, marks = [], found = [], data = [], series = null, drawnY = -1;
  const yw = () => YT - Lc / 10;
  function geom() {
    const y = yw(); if (Math.abs(y - drawnY) < 1e-4) return; drawnY = y;
    water.scale.y = Math.max(0.01, y - YB); const yr = clamp(y - 0.95, 0.75, 11.4); resv.position.y = yr;
    hose.set((t, o) => { const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; o[0] = a * 0.6 + b * 1.6 + c * 2.9 + d * 2.9; o[1] = a * 0.5 + b * 0.36 + c * Math.max(0.3, yr - 1.6) + d * yr; o[2] = d * 0.1 + c * 0.1; });
    lblL.pos = [0.95, y + 0.25, 0.3]; lblL.set(`L = ${Lc.toFixed(1)} см`);
  }
  function setFork() { const pl = 0.95 * Math.sqrt(256 / X.p.f) + 0.1; prongs.forEach((p) => { p.children[0].scale.x = pl; p.children[0].position.x = pl / 2; }); thm.set(X.p.T.toFixed(1) + " °C", "агаар"); }
  function hit() { amp = 1; X.step(1); }
  function lines() { X.chartCfg({ lines: found.map((l, i) => ({ x: l, n: "L" + "₁₂₃₄"[i], c: "#e11d48" })) }); }
  // Тэмдэглэсэн хоёр резонансын дугаарыг (n_a < n_b) олно: Lₙ + e = (2n − 1)·λ/4, e ≈ 0.6r ≪ λ.
  // Эхлээд дараалсан (n_b = n_a + 1) гэж үзнэ; e нь λ/4-ийн 40%-иас их зөрвөл дундаа нэг резонанс алгассан (n_b = n_a + 2) гэж тооцно.
  function harm(La, Lb) {
    const pick = (d) => { const q = (Lb - La) / (2 * d), na = Math.max(1, Math.round((La / q + 1) / 2)); return { na, nb: na + d, lam: 4 * q / 100, e: (2 * na - 1) * q - La, q }; };
    const h1 = pick(1); if (Math.abs(h1.e - EC * 100) < 0.4 * h1.q) return h1;
    const h2 = pick(2); return Math.abs(h2.e - EC * 100) < Math.abs(h1.e - EC * 100) ? h2 : h1;
  }
  function addRow(Ls, how) {
    const f = X.p.f, h = harm(Ls[0], Ls[1]), v = f * h.lam;
    data.push({ f, T: X.p.T, L1: Ls[0], L2: Ls[1], v, e: h.e });
    X.row([f, X.p.T, +Ls[0].toFixed(1), +Ls[1].toFixed(1), +h.lam.toFixed(3), +v.toFixed(1), +h.e.toFixed(1), `${how} · n = ${h.na}, ${h.nb}`]); X.step(4); analyze();
  }
  function mark() {
    if (series) { X.note("Автомат хайлт дуусахыг хүлээнэ үү"); return; }
    if (amp < 0.05) { X.note("Эхлээд камертоныг цохино уу", true); return; }
    if (Math.abs(Math.cos(kw() * (Lc / 100 + EC))) > 0.13) { X.note("Энд дуу хамгийн чанга биш байна — усны түвшинг бага багаар өөрчилж хамгийн чанга цэгийг олно уу", true); return; }
    const l = Lc + X.noise(0.15); if (marks.some((m) => Math.abs(m - l) < 5)) { X.note("Энэ резонансыг аль хэдийн тэмдэглэсэн — дараагийнхыг олно уу"); return; }
    marks.push(l); marks.sort((a, b) => a - b); found = marks.slice(0, 4); lines(); X.step(3); X.note(`Резонанс тэмдэглэгдлээ: L = ${l.toFixed(1)} см`);
    if (marks.length === 2) addRow(marks, "гараар");
  }
  function analyze() {
    const ds = data.filter((d) => d.T === X.p.T); if (!ds.length) return; const v = mean(ds.map((d) => d.v)), vt = vS();
    X.result(`λ = 2(L₂ − L₁) тул <b>v = 2f(L₂ − L₁) = ${v.toFixed(1)} м/с</b>${ds.length > 1 ? ` (${ds.length} хэмжилтийн дундаж)` : ""}; ${X.p.T} °C-ийн агаарт хүлээн зөвшөөрөгдсөн утга 331.3 + 0.606·t = ${vt.toFixed(1)} м/с (зөрүү ${pct(v, vt)}). Амсрын засвар e = (2n − 1)·λ/4 − Lₙ (n = 1 үед (L₂ − 3L₁)/2) ≈ ${mean(ds.map((d) => d.e ?? harm(d.L1, d.L2).e)).toFixed(1)} см (онол 0.6r = 1.2 см) — тогтсон долгионы гүдгэр хоолойн амсраас бага зэрэг гадна оршино.` + (uniq(data.map((d) => d.f)) > 1 ? " Өөр давтамжийн камертонд λ өөрчлөгдөвч v ижил гарч байна." : ""));
  }
  function clearRun() { marks = []; found = []; lines(); X.plotSet(0, []); man.clear(); X.plotSet(1, []); }
  // гараар хайх үед (камертон дуугарч байхад) 0.5 см-ийн алхам бүрийн сүүлийн түвшинг 2-р муруйд зурна
  const man = new Map(), byL = (a, b) => a[0] - b[0];
  function manPlot() { const b = Math.round(Lc * 2) / 2, o = man.get(b); if (o != null && Math.abs(o - lev) < 0.3) return; man.set(b, +lev.toFixed(1)); X.plotSet(1, [...man].sort(byL)); }
  const tk = every(10);
  return {
    title: "Резонансын хоолойгоор дууны хурдыг тодорхойлох",
    goal: "Нэг үзүүр нь битүү агаарын баганын уртыг усны түвшнээр өөрчилж, камертоны дуу хамгийн чанга сонсогдох (резонансын) байрлалуудыг олох; v = 2f(L₂ − L₁) томьёогоор агаар дахь дууны хурдыг тодорхойлж, температураас хамаарахыг шалгах.",
    kit: ["Шилэн резонансын хоолой 1.2 м, ⌀ 4 см, см хуваарьтай", "Нөөцийн сав, резин хоолой, ус", "Камертон 256, 320, 384, 440, 512 Гц, резин алх", "Микрофонтой дууны түвшин хэмжигч", "Термометр", "Штатив 2 ш"],
    theory: "<p>Нэг үзүүр нь битүү (усны гадарга), нөгөө нь нээлттэй агаарын баганад <b>тогтсон долгион</b> үүснэ: усны гадарга дээр шилжилтийн зангилаа, амсарт гүдгэр. Резонансын нөхцөл: <b>L<sub>n</sub> + e = (2n − 1)·λ/4</b>, e ≈ 0.6r — амсрын засвар.</p><p>Дараалсан хоёр резонансын зөрүү хагас долгионы урт: L₂ − L₁ = λ/2 ⇒ <b>v = f·λ = 2f(L₂ − L₁)</b> — амсрын засвар хасагдана.</p><p>Агаар дахь дууны хурд температураас хамаарна: <b>v ≈ 331.3 + 0.606·t</b> м/с (t — °C); 20 °C-д ≈ 343 м/с.</p>",
    safety: "Камертоныг зөвхөн резин алхаар цохино — шилэн хоолойд бүү хүргэ. Ус асгарвал шалыг даруй арчина. Шилэн хоолойг штативт бат бэх хавчина.",
    steps: ["Камертоноо сонгож, өрөөний температурыг тэмдэглэнэ", "«Камертон цохих» — амсрын дээр чичрэх камертоныг барина", "Нөөцийн савыг буулгаж усны түвшинг аажим доошлуулан дуу огцом чангарах байрлалыг хайна (дууны түвшин–L муруй график дээр зурагдана)", "Хамгийн чанга цэг дээр «Резонанс тэмдэглэх» — L₁, дараа нь L₂-г олно (эсвэл «Автомат хайлт»)", "v = 2f(L₂ − L₁)-ийг тооцоолж, 331.3 + 0.606·t-тэй харьцуулна"],
    params: [{ k: "f", n: "Камертон", opts: FORKS, v: 384 }, { k: "L", n: "Агаарын баганын урт L", u: "см", min: 5, max: LMAX, step: 0.5, v: 30 }, { k: "T", n: "Агаарын температур", u: "°C", min: 0, max: 40, step: 1, v: 20 }],
    actions: [{ k: "hit", n: "Камертон цохих", pri: true, icon: "bolt" }, { k: "ser", n: "Автомат хайлт (түвшинг буулгах)", icon: "timer" }, { k: "mark", n: "Резонанс тэмдэглэх", icon: "rec" }],
    chart: { x: "Агаарын баганын урт L, см", y: "Дууны түвшин, дБ", type: "line", xr: [0, LMAX], yr: [30, 80], series: [{ n: "Автомат хайлт", c: "#2563eb" }, { n: "Гараар (камертон дуугарах үед)", c: "#e11d48" }] },
    cols: ["f, Гц", "t, °C", "L₁, см", "L₂, см", "λ, м", "v, м/с", "e, см", "Арга"],
    view: { pos: [7.2, 9.4, 25.6], target: [2.2, 6.9, 0] },
    reset() { Lc = X.p.L; amp = 0; data = []; series = null; serBtn(X, false); X.plotClear(); man.clear(); X.result(null); marks = []; found = []; lines(); drawnY = -1; geom(); setFork(); X.step(0); },
    onParam(k) { if (k === "L") { if (!series) Lc = X.p.L; X.step(2); return; } setFork(); if (series) { series = null; serBtn(X, false); } clearRun(); if (k === "T") { X.result(null); analyze(); } },
    onAction(k) {
      if (k === "hit") hit();
      else if (k === "mark") mark();
      else if (k === "ser") { clearRun(); series = { pts: [], last: -9, t: 0 }; Lc = 5; amp = 1; serBtn(X, true); X.step(1); X.step(2); }
    },
    tick(dt, t) {
      if (series) {
        Lc = Math.min(LMAX, Lc + 16 * dt); amp = 1; const d = dB(Lc, 1) + X.noise(0.25);
        if (Lc - series.last >= 0.35 || Lc >= LMAX) { series.last = Lc; series.pts.push([Lc, d]); X.plot(0, +Lc.toFixed(2), +d.toFixed(2)); }
        if ((series.t += dt) > 0.12) { series.t = 0; X.setParam("L", Math.round(Lc * 2) / 2); }
        if (Lc >= LMAX) {
          const p = series.pts, pk = []; for (let i = 3; i < p.length - 3; i++) { let mx = true; for (let j = i - 3; j <= i + 3; j++) if (p[j][1] > p[i][1]) mx = false; if (mx && p[i][1] > 64 && (!pk.length || p[i][0] - pk[pk.length - 1] > 8)) { let sw = 0, sx = 0; for (let j = i - 3; j <= i + 3; j++) { const w = 10 ** (p[j][1] / 10); sw += w; sx += w * p[j][0]; } pk.push(sx / sw + X.noise(0.12)); } }
          series = null; serBtn(X, false); X.setParam("L", LMAX); found = pk.slice(0, 4); marks = found.slice(); lines(); X.step(3);
          if (pk.length >= 2) addRow(pk, "автомат"); else X.note("Хоолойн уртад хоёр резонанс багтсангүй", true);
        }
      } else amp *= Math.exp(-dt / 5);
      geom();
      ph += dt * 5; const A = amp * resp(Lc), k = kw(), Lm = Lc / 100, vis = clamp(A * DEL, 0, 1) * 0.16, sw = Math.cos(ph);
      wl.forEach((l, s) => { l.visible = amp > 0.03; if (!l.visible) return; const a = l.geometry.attributes.position; for (let i = 0; i <= NW; i++) { const dpt = Lm * i / NW; a.setXYZ(i, (s ? -1 : 1) * vis * Math.sin(k * (Lm - dpt)) * sw, YT - dpt * 10, 0); } a.needsUpdate = true; l.material.opacity = 0.35 + 0.6 * clamp(A * DEL, 0, 1); });
      prongs.forEach((p, s) => (p.rotation.y = (s ? 1 : -1) * 0.035 * amp * Math.sin(t * 70)));
      if (tk(dt)) { lev = dB(Lc, amp) + X.noise(0.2); slm.set(lev.toFixed(1) + " дБ", `f = ${X.p.f} Гц`, lev > 66 ? "#fde047" : "#7dffb2"); if (!series && amp > 0.05) manPlot(); }
    },
    read: () => [["Давтамж f", String(X.p.f), "Гц"], ["Баганын урт L", Lc.toFixed(1), "см"], ["Дууны түвшин", lev.toFixed(1), "дБ"], ["Температур", String(X.p.T), "°C"], ["L₁", found[0] != null ? found[0].toFixed(1) : "—", "см"], ["L₂", found[1] != null ? found[1].toFixed(1) : "—", "см"], ["v = f·λ", found.length > 1 ? (X.p.f * harm(found[0], found[1]).lam).toFixed(1) : "—", "м/с"]],
    busy: () => !!series || amp > 0.05,
    snap: () => ({ data: data.slice(-40), found, marks, Lc: +Lc.toFixed(2) }),
    load(s) { if (!s) return; data = s.data || []; found = s.found || []; marks = s.marks || []; if (!series && s.Lc != null) Lc = s.Lc; lines(); analyze(); },
  };
};

/* ======================= string — утасны тогтсон долгион ======================= */
P.string = (X, sub, K) => {
  // Дүрслэлийн далайцын томруулалт: резонанс биш үед ≤ VS дахин; резонанст ойртох тусам (Лоренцын жин w) гүдгэр ≈ 0.5 дм хүртэл (0.05/amax)
  const T = X.T, XA = -5, YS = 3.2, LS = 1.0, LEFF = 1.006, NP = 160, NM = 12, QF = 25, A0 = 0.0004, VS = 3;
  const STR = { a: ["Нимгэн утас (μ = 0.6 г/м)", 0.6e-3, "#2563eb"], b: ["Дунд утас (μ = 1.2 г/м)", 1.2e-3, "#fde047"], c: ["Бүдүүн утас (μ = 2.4 г/м)", 2.4e-3, "#fb923c"] };
  const muT = {}; for (const k in STR) muT[k] = STR[k][1] * (1 + X.rand(-0.02, 0.02));
  const SN = Array.from({ length: NM }, (_, n) => { const a = new Float32Array(NP + 1); for (let i = 0; i <= NP; i++) a[i] = Math.sin((n + 1) * Math.PI * i / NP); return a; });
  /* ---- 3D ---- */
  X.add(X.rbox(1.7, 1.5, 1.5, 0.06, "#8b6b43", { r: 0.75 }), XA, 0, 0);
  const vib = X.add(X.cyl(0.62, 0.66, 1.0, "#1f2937", { r: 0.45, m: 0.3 }), XA, 1.5, 0); X.tag(vib, "Механик чичиргээ үүсгэгч");
  X.add(X.cyl(0.22, 0.22, 0.08, "#9ca3af", { m: 0.8, r: 0.3 }), XA, 2.5, 0);
  const pin = X.add(X.cyl(0.03, 0.03, YS - 2.5 + 0.06, "#c7ccd4", { m: 0.9, r: 0.25 }), XA, 2.5, 0);
  const gen = X.device({ w: 2.7, h: 1.5, d: 1.4, label: "Дохионы генератор", labelY: 0.24, screen: { w: 1.9, h: 0.6, y: 1.02, px: 384 }, knobs: [[1.1, 1.02]] }); X.add(gen.g, -2.4, 0, 2.0); X.tag(gen.g, "Дохионы генератор (синус, 0.1 Гц алхамтай)");
  K.cable(K.at(gen.g, [-1.1, 0.4, -0.7]), [XA + 0.5, 1.9, 0.4], "#dc2626", { sag: 0.5 });
  // арын самбар (см хуваарьтай)
  const bt = K.tex(1024, 164, (c, W, H) => { c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); for (let i = 0; i <= 100; i++) { const x = 12 + i * 10; c.fillStyle = i % 10 ? "rgba(100,116,139,.25)" : "rgba(51,65,85,.55)"; c.fillRect(x - 0.5, 0, i % 10 ? 1 : 2, H); if (i % 10 === 0) txt(c, String(i), x + 4, H - 14, 17, "#334155", "left", 800); }
    c.fillStyle = "rgba(51,65,85,.45)"; c.fillRect(0, H / 2 - 0.5, W, 1); });
  const brd = K.plane(10.24, 1.64, bt.tex, { lit: true }); X.add(brd, 0, YS, -0.36); X.tag(brd, "Арын самбар (см хуваарьтай)"); X.add(X.box(10.3, 1.7, 0.05, "#cbd5e1"), 0, YS - 0.85, -0.39);
  [-4.6, 4.6].forEach((x) => { X.add(X.box(0.1, YS - 0.85, 0.06, "#94a3b8", { m: 0.5 }), x, 0, -0.39); X.add(X.rbox(0.6, 0.08, 0.8, 0.03, "#2b3340"), x, 0, -0.39); });
  // дамар, ачаа
  const XB = XA + LS * 10;
  X.add(X.rbox(1.2, 0.15, 1.0, 0.04, "#2b3340", { r: 0.4 }), XB, 0, -0.3); X.add(X.cyl(0.06, 0.06, YS - 0.3, "#c7ccd4", { m: 0.85, r: 0.25 }), XB, 0.1, -0.3);
  const axl = X.add(X.cyl(0.03, 0.03, 0.4, "#475569", { m: 0.6 }), XB, YS - 0.3, -0.32); axl.rotation.x = Math.PI / 2;
  const pul = X.add(X.cyl(0.3, 0.3, 0.1, "#e2e8f0", { r: 0.4, seg: 32 }), XB, YS - 0.3, -0.05); pul.rotation.x = Math.PI / 2; X.tag(pul, "Дамар (бага үрэлттэй)");
  const strMat = new T.MeshStandardMaterial({ color: X.col("#fde047"), roughness: 0.6, side: T.DoubleSide });
  X.add(X.tube([[XB, YS, 0], [XB + 0.21, YS - 0.09, 0], [XB + 0.3, YS - 0.3, 0], [XB + 0.3, YS - 1.3, 0]], 0.014, strMat, { seg: 24 }));
  const hg = K.hanger(9); X.add(hg.g, XB + 0.3, YS - 1.3, 0); X.tag(hg.g, "Өлгүүр (50 г) ба ачаа — утасны таталтын хүч T = mg");
  const str = K.curve({ n: NP, rs: 5, r: 0.014, mat: strMat, ref: [0, 0, 1] }); X.g.add(str.mesh); X.tag(str.mesh, "Утас (ажлын урт L = 1.00 м)");
  const eg = new T.BufferGeometry(), ePos = new Float32Array((NP + 1) * 6), eIdx = new Uint16Array(NP * 6);
  for (let i = 0; i < NP; i++) { const a = 2 * i; eIdx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], i * 6); }
  const eAttr = new T.BufferAttribute(ePos, 3); eg.setAttribute("position", eAttr); eg.setIndex(new T.BufferAttribute(eIdx, 1)); eg.boundingSphere = new T.Sphere(new T.Vector3(), 1e4);
  const envM = new T.MeshBasicMaterial({ color: X.col("#fde047"), transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false, toneMapped: false }), env = new T.Mesh(eg, envM); env.frustumCulled = false; env.renderOrder = 4; X.g.add(env);
  const nodes = new T.InstancedMesh(new T.SphereGeometry(0.05, 10, 8), new T.MeshBasicMaterial({ color: X.col("#dc2626"), toneMapped: false }), NM + 1); nodes.frustumCulled = false; X.g.add(nodes);
  const m4 = new T.Matrix4(), lblN = X.label("", [0, YS + 1.25, 0], { cls: "big" });
  X.label("Чичиргээ үүсгэгч", [XA, YS + 0.6, 0]); X.label("Дамар", [XB, YS + 0.5, 0]);

  /* ---- физик ---- */
  const Cc = new Float32Array(NP + 1), Dd = new Float32Array(NP + 1), En = new Float32Array(NP + 1);
  let amax = 0, nres = 0, qual = 0, vsc = VS, phi = 0, data = [], series = null, wait = 0;
  const Tn = () => X.p.m / 1000 * G, f1 = () => Math.sqrt(Tn() / muT[X.p.str]) / (2 * LEFF);
  function solve() {
    const f = X.p.f, fa = f1(); Dd.fill(0); let best = 0; nres = 0;
    for (let i = 0; i <= NP; i++) Cc[i] = 2 * A0 * (1 - i / NP);
    for (let n = 1; n <= NM; n++) { const r = f / (n * fa), re = 1 - r * r, imv = r / QF, den = Math.sqrt(re * re + imv * imv), A = A0 / Math.sqrt(n) / den, cp = re / den, sp = imv / den, S = SN[n - 1];
      for (let i = 0; i <= NP; i++) { Cc[i] += A * cp * S[i]; Dd[i] += A * sp * S[i]; } if (A > best) { best = A; nres = n; } }
    amax = 0; for (let i = 0; i <= NP; i++) { En[i] = Math.hypot(Cc[i], Dd[i]); if (En[i] > amax) amax = En[i]; }
    const df = Math.abs(f - nres * fa) / (nres * fa), w = 1 / (1 + (2 * QF * df) ** 2); qual = df < 0.9 / QF ? Math.sqrt(w) : 0; if (qual === 0) nres = 0;
    const vn = 0.05 / (amax || 1e-6); vsc = lerp(Math.min(VS, vn), vn, w);
    for (let i = 0; i <= NP; i++) { const x = XA + i / NP * 10, e = En[i] * 10 * vsc; ePos[6 * i] = x; ePos[6 * i + 1] = YS + e; ePos[6 * i + 2] = 0; ePos[6 * i + 3] = x; ePos[6 * i + 4] = YS - e; ePos[6 * i + 5] = 0; }
    eAttr.needsUpdate = true;
    for (let k = 0; k <= NM; k++) { if (nres && k <= nres) m4.makeTranslation(XA + k / nres * 10, YS, 0.02); else m4.makeScale(0, 0, 0); nodes.setMatrixAt(k, m4); } nodes.instanceMatrix.needsUpdate = true;
    lblN.set(nres ? `n = ${nres} · f = ${f.toFixed(1)} Гц · λ = ${(2 * LS / nres).toFixed(3)} м` : `f = ${f.toFixed(1)} Гц — тогтсон долгион үүсээгүй`);
    gen.scr.set((c, W, H) => { txt(c, f.toFixed(1), W * 0.7, H * 0.52, H * 0.62, "#7dffb2", "right", 700, MONO); txt(c, "Гц", W * 0.73, H * 0.58, H * 0.3, "#9fb3a8", "left", 800); });
  }
  function setBody() { hg.set(clamp(Math.round(X.p.m / 50) - 1, 0, 9)); const c = STR[X.p.str][2]; strMat.color.copy(X.col(c)); envM.color.copy(X.col(c)); str.r = X.p.str === "a" ? 0.011 : X.p.str === "b" ? 0.014 : 0.019; }
  const mine = () => data.filter((d) => d.m === X.p.m && d.s === X.p.str);
  const replot = () => X.plotSet(0, mine().map((d) => [d.n, d.f]).sort((a, b) => a[0] - b[0]));
  function rec() {
    if (!nres) { X.note("Тогтсон долгион үүсээгүй байна — давтамжийг аажим өөрчилж гогцоонууд тод үүсэх цэгийг олно уу", true); return; }
    if (qual < 0.7) { X.note("Далайц хамгийн их биш байна — давтамжийг ±0.1 Гц-ээр нарийн тааруулна уу", true); return; }
    const f = X.p.f, lam = 2 * LS / nres; if (mine().some((d) => d.n === nres && Math.abs(d.f - f) < 0.05)) { X.note("Энэ горимыг аль хэдийн бүртгэсэн"); return; }
    data.push({ m: X.p.m, s: X.p.str, n: nres, f }); X.row([X.p.m, +Tn().toFixed(3), nres, f, +lam.toFixed(3), +(f * lam).toFixed(2)]); replot(); X.step(3); analyze();
  }
  function analyze() {
    const ds = mine(); if (uniq(ds.map((d) => d.n)) < 3) return; const f = X.linfit(ds.map((d) => [d.n, d.f])); if (!f) return; X.step(4);
    const v = 2 * LS * f.a, vt = Math.sqrt(Tn() / STR[X.p.str][1]), mu = Tn() / (v * v);
    let s = `f–n шулууны налалт (үндсэн давтамж) <b>f₁ = ${f.a.toFixed(2)} Гц</b>, R² = ${f.r2.toFixed(4)} — давтамжууд f<sub>n</sub> = n·f₁ гармоник цуваа үүсгэнэ. Долгионы хурд <b>v = 2L·f₁ = ${v.toFixed(1)} м/с</b>; онол √(T/μ) = ${vt.toFixed(1)} м/с (зөрүү ${pct(v, vt)}). Эндээс утасны шугаман нягт μ = T/v² = <b>${(mu * 1000).toFixed(2)} г/м</b> (нэрлэсэн ${(STR[X.p.str][1] * 1000).toFixed(1)} г/м).`;
    const ot = data.filter((d) => d.s === X.p.str && d.m !== X.p.m); if (ot.length) { const d = ot[ot.length - 1]; s += ` Ачаа ${d.m} г үед f/n = ${(d.f / d.n).toFixed(2)} Гц байсан — онолоор f₁ ∝ √T тул харьцаа ${Math.sqrt(X.p.m / d.m).toFixed(2)} байх ёстой, хэмжилтээр ${(f.a / (d.f / d.n)).toFixed(2)}.`; X.step(5); }
    X.result(s);
  }
  const fset = (v) => { X.setParam("f", clamp(Math.round(v * 10) / 10, 5, 150)); solve(); X.step(1); if (nres && qual > 0.7) X.step(2); };
  return {
    title: "Утасны тогтсон долгион (Мельдийн туршилт)",
    goal: "Хоёр үзүүр нь бэхлэгдсэн татсан утсыг чичиргээ үүсгэгчээр хэлбэлзүүлж тогтсон долгионы гармоникуудыг гарган авах; резонансын давтамж горимын дугаар, таталтын хүч, утасны нягтаас хэрхэн хамаарахыг судалж долгионы хурдыг тодорхойлох.",
    kit: ["Механик чичиргээ үүсгэгч", "Дохионы генератор (5–150 Гц, 0.1 Гц алхам)", "Утас 3 төрөл (0.6; 1.2; 2.4 г/м), ажлын урт 1.00 м", "Дамар, өлгүүр 50 г, ачаа 50 г × 9", "Арын цагаан самбар (см хуваарьтай)"],
    theory: "<p>Татсан утсаар тархах хөндлөн долгионы хурд: <b>v = √(T/μ)</b> (T — таталтын хүч, μ — нэгж уртын масс).</p><p>Хоёр үзүүр нь бэхлэгдсэн L урттай утсанд тусах ба ойсон долгион давхцаж <b>тогтсон долгион</b> үүснэ. Үзүүрүүд зангилаа байх нөхцөл: L = n·λ/2 ⇒ <b>f<sub>n</sub> = (n/2L)·√(T/μ)</b>, n = 1, 2, 3… — гогцооны тоо. Зангилаа — хөдөлгөөнгүй цэг, гүдгэр — хамгийн их далайцтай цэг; зэргэлдээ зангилааны зай λ/2.</p><p>f–n график координатын эхээр дайрсан шулуун, налалт нь үндсэн давтамж f₁ = v/2L. Таталтыг 4 дахин ихэсгэхэд f₁ 2 дахин өснө. (Утасны хөдөлгөөнийг стробоскопоор удаашруулсан мэт харуулав; далайцыг томруулсан.)</p>",
    safety: "Ачааг өлгүүрээс унагаж хөл дээр буулгахаас болгоомжил. Чичиргээ үүсгэгчийг хэт их далайцаар бүү ажиллуул — утас тасарч ташуурдаж болзошгүй, нүдээ хамгаал.",
    steps: ["Утас, ачааны массыг сонгоно (таталтын хүч T = mg)", "Генераторын давтамжийг бага утгаас аажим өсгөнө", "Нэг гогцоо (n = 1) хамгийн өргөн болох давтамжийг ±0.1 Гц товчоор нарийн тааруулна", "«Бүртгэх»; n = 2, 3, 4… гармоникуудыг олж давтана (эсвэл «Цуврал»)", "f–n графикийн налалтаас f₁, v = 2L·f₁-ийг олж √(T/μ)-тай харьцуулна", "Ачааг өөрчилж f₁ ∝ √T хамаарлыг шалгана"],
    params: [{ k: "f", n: "Давтамж f", u: "Гц", min: 5, max: 150, step: 0.1, v: 18 }, { k: "m", n: "Ачааны масс m (өлгүүртэй)", u: "г", min: 50, max: 500, step: 50, v: 200 }, { k: "str", n: "Утас", opts: Object.entries(STR).map(([k, v]) => [k, v[0]]), v: "b" }],
    actions: [{ k: "dn", n: "−0.1 Гц", icon: "minus" }, { k: "up", n: "+0.1 Гц", icon: "plus" }, { k: "ser", n: "Цуврал (гармоникууд)", pri: true, icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Горимын дугаар n", y: "Резонансын давтамж f, Гц", type: "scatter", fit: true },
    cols: ["m, г", "T, Н", "n", "f, Гц", "λ, м", "v = fλ, м/с"],
    view: { pos: [0.6, 5.6, 14.2], target: [0.3, 2.5, 0] },
    reset() { data = []; series = null; serBtn(X, false); X.plotClear(); X.result(null); setBody(); solve(); X.step(0); },
    onParam(k) { if (k !== "f") { setBody(); replot(); X.result(null); analyze(); } else X.step(1); solve(); if (nres && qual > 0.7) X.step(2); },
    onAction(k) {
      if (k === "dn") fset(X.p.f - 0.1); else if (k === "up") fset(X.p.f + 0.1);
      else if (k === "rec") rec();
      else if (k === "ser") { const fa = f1(), ns = []; for (let n = 1; n <= 7 && n * fa <= 149; n++) ns.push(n); series = { ns, i: 0, go: false, tg: 0 }; serBtn(X, true); }
    },
    tick(dt) {
      if (series) {
        if (!series.go) { if (series.i >= series.ns.length) { series = null; serBtn(X, false); } else { series.tg = Math.round((series.ns[series.i] * f1() + X.noise(0.06)) * 10) / 10; series.go = true; wait = 0; } }
        else if (Math.abs(X.p.f - series.tg) > 0.05) { const d = series.tg - X.p.f, st = Math.max(0.1, Math.abs(d) * dt * 9); X.setParam("f", Math.round((Math.abs(d) <= st ? series.tg : X.p.f + Math.sign(d) * st) * 10) / 10); solve(); }
        else if ((wait += dt) > 0.4) { rec(); series.i++; series.go = false; }
      }
      phi += dt * TAU * 1.3; const c = Math.cos(phi), s = Math.sin(phi), k = 10 * vsc;
      str.set((t, o) => { const i = Math.round(t * NP); o[0] = XA + t * 10; o[1] = YS + (Cc[i] * c + Dd[i] * s) * k; o[2] = 0; });
      pin.scale.y = 1 + 2 * A0 * c * k / 0.76;
    },
    read: () => [["Давтамж f", X.p.f.toFixed(1), "Гц"], ["Таталт T = mg", Tn().toFixed(3), "Н"], ["Гогцооны тоо n", nres ? String(nres) : "—"], ["Долгионы урт λ", nres ? (2 * LS / nres).toFixed(3) : "—", "м"], ["Далайц", (amax * 1000).toFixed(1), "мм"], ["v = fλ", nres ? (X.p.f * 2 * LS / nres).toFixed(1) : "—", "м/с"]],
    busy: () => !!series,
    snap: () => ({ data: data.slice(-60) }),
    load(s) { if (!s) return; data = s.data || []; replot(); analyze(); },
  };
};

/* ======================= бүртгэл ======================= */
L.sim("kphys", (X, mode, sub) => { const f = P[mode] || P.energy; return f(X, sub || "", kit(X)); });
})();
