/* surgalt.mn — лабораторийн хөдөлгүүр (сургуулийн физик, 6–12-р анги, ЕБС): sphys.
   Горимууд: buoy (Архимедийн хүч, хөвөх нөхцөл), circuit (цуваа ба зэрэгцээ хэлхээ угсрах), motor (тогтмол гүйдлийн хөдөлгүүр),
   prism (призмээр гэрэл задлах, хамгийн бага хазайлт), lens (цуглуулагч ба сарниулагч линз).
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Бүтэц: P[горим] = (X, sub, K) => инстанс; K = kit(X) — энэ файлын нийтлэг 3D багаж. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const TAU = Math.PI * 2, D2R = Math.PI / 180, G = 9.8;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const every = (hz) => { let a = 1e9; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const pct = (a, b) => { if (!b) return "—"; const e = (a - b) / b * 100; return (e >= 0 ? "+" : "−") + Math.abs(e).toFixed(1) + "%"; };
const MONO = "ui-monospace, Menlo, Consolas, monospace", SANS = "Manrope, system-ui, sans-serif";
function txt(c, s, x, y, px, color = "#e5e7eb", align = "left", w = 700, fam = SANS) {
  c.font = `${w} ${px}px ${fam}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y);
}
const f2 = (v, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : "—");
const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);

/* ======================= K — нийтлэг 3D багаж ======================= */
function kit(X) {
  const T = X.T, K = {};
  const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; };
  const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
  K.canvas = canvas; K.ctex = ctex;
  K.glowMat = (c, op = 0.85, add = true) => new T.MeshBasicMaterial({ color: X.col(c), transparent: true, opacity: op, blending: add ? T.AdditiveBlending : T.NormalBlending, depthWrite: false, toneMapped: false });
  K.emMat = (c, ei = 0, o = {}) => new T.MeshStandardMaterial({ color: X.col(o.base || c), emissive: X.col(c), emissiveIntensity: ei, roughness: o.r ?? 0.35, metalness: o.m ?? 0 });
  K.own = (c, o = {}) => { const m = new T.MeshStandardMaterial({ color: X.col(c), roughness: o.r ?? 0.55, metalness: o.m ?? 0 }); if (o.op != null && o.op < 1) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; } if (o.side === 2) m.side = T.DoubleSide; return m; };
  K.glass = (o = {}) => new T.MeshPhysicalMaterial({ color: X.col(o.c || "#ffffff"), roughness: 0.05, metalness: 0, transparent: true, opacity: o.op ?? 0.28, clearcoat: 1, clearcoatRoughness: 0.05, side: T.DoubleSide, depthWrite: false });
  // tex(w, h, draw(ctx, w, h)) → {tex, cv, ctx, redraw(fn?)}
  K.tex = (w, h, draw) => { const cv = canvas(w, h), ctx = cv.getContext("2d"), tex = ctex(cv); const R = { tex, cv, ctx, redraw(fn = draw) { if (fn) fn(ctx, w, h); tex.needsUpdate = true; } }; R.redraw(); return R; };
  // plane(w, h, tex, {lit, tr, side}) — +z тийш харсан хавтгай
  K.plane = (w, h, tex, o = {}) => new T.Mesh(new T.PlaneGeometry(w, h), o.lit
    ? new T.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.7, transparent: !!o.tr, side: o.side === 2 ? T.DoubleSide : T.FrontSide })
    : new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.tr, side: o.side === 2 ? T.DoubleSide : T.FrontSide, depthWrite: !o.tr }));
  // curve({n, rs, r, color}) → {mesh, r, set(fn(t, out), m?)} — оройнуудаа байранд нь шинэчилдэг хоолой (утас, пүрш)
  K.curve = (o = {}) => {
    const n = o.n || 80, rs = o.rs || 6, ref = o.ref || [0, 0, 1], NV = (n + 1) * rs;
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
  // beam(c, {r, op, solid, add}) → {mesh, set(a, b, op?)} — гэрлийн туяа (нимгэн цилиндр)
  K.beam = (c = "#ff2a2a", o = {}) => {
    const r = o.r || 0.018, geo = new T.CylinderGeometry(r, r, 1, 6, 1, true); geo.translate(0, 0.5, 0); geo.rotateX(Math.PI / 2);
    const base = o.op ?? 0.9, m = K.glowMat(c, base, !o.solid), mesh = new T.Mesh(geo, m); mesh.renderOrder = 6; mesh.frustumCulled = false; (o.parent || X.g).add(mesh);
    const tv = new T.Vector3();
    return { mesh, mat: m, set(a, b, op) { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); mesh.visible = d > 1e-4 && (op == null || op > 0.003); if (!mesh.visible) return;
      mesh.position.set(a[0], a[1], a[2]); mesh.scale.set(1, 1, d); tv.set(b[0], b[1], b[2]); if (mesh.parent !== X.g) mesh.parent.localToWorld(tv); mesh.lookAt(tv); if (op != null) m.opacity = base * clamp(op, 0, 1); } };
  };
  // arrow(c, {r}) → {g, set(from, dir, len)} — 3D сум (геометр нэг удаа, зөвхөн хувиргалт)
  K.arrow = (c, o = {}) => {
    const g = new T.Group(), r = o.r || 0.03, m = o.mat || K.emMat(c, 0.55, { r: 0.4 });
    const sh = new T.Mesh(new T.CylinderGeometry(r, r, 1, 10), m); sh.position.y = 0.5; const hd = new T.Mesh(new T.ConeGeometry(r * 2.6, 1, 14), m);
    g.add(sh, hd); (o.parent || X.g).add(g); const up = new T.Vector3(0, 1, 0), dv = new T.Vector3();
    return { g, set(p, d, len) { g.visible = len > 1e-3; if (!g.visible) return; const hl = Math.min(r * 7, len * 0.45); g.position.set(p[0], p[1], p[2]); dv.set(d[0], d[1], d[2]).normalize(); g.quaternion.setFromUnitVectors(up, dv);
      sh.scale.y = len - hl; sh.position.y = (len - hl) / 2; hd.scale.y = hl; hd.position.y = len - hl / 2; } };
  };
  // cable(a, b, c, {sag, r, dz, lo}) — тавцан дээр унжсан утас (шинэ геометр — зөвхөн өөрчлөлтөөр)
  K.cable = (a, b, c = "#1f2937", o = {}) => {
    const sag = o.sag ?? 0.5, lo = o.lo ?? 0.05, m = [(a[0] + b[0]) / 2, Math.max(lo, Math.min(a[1], b[1]) - sag), (a[2] + b[2]) / 2 + (o.dz || 0)];
    const q = (p, t) => [lerp(p[0], m[0], 0.5), Math.max(lo, lerp(p[1], m[1], t)), lerp(p[2], m[2], 0.5)];
    return X.add(X.tube([a, q(a, 0.7), m, q(b, 0.7), b], o.r || 0.032, c, { r: 0.45, seg: o.seg || 40 }));
  };
  // terminal(c) — клемм (боолттой холбох шон)
  K.terminal = (c = "#b91c1c") => { const g = new T.Group(); g.add(X.cyl(0.07, 0.08, 0.1, "#9ca3af", { m: 0.8, r: 0.3 })); const k = X.cyl(0.075, 0.075, 0.12, c, { r: 0.4 }); k.position.y = 0.1; g.add(k); return g; };
  return K;
}

const P = {};

/* ======================= buoy — Архимедийн хүч, хөвөх нөхцөл ======================= */
P.buoy = (X, sub, K) => {
  const T = X.T;
  const BODY = { al: ["Хөнгөн цагаан", 2.70, "#c3c8cf", { m: 0.8, r: 0.32 }], st: ["Ган", 7.80, "#7f8892", { m: 0.85, r: 0.3 }], br: ["Гууль", 8.50, "#c9a23a", { m: 0.85, r: 0.3 }],
    pl: ["Органик шил", 1.18, "#8fc9e6", { r: 0.18 }], wax: ["Лав (парафин)", 0.90, "#e6c46e", { r: 0.6 }], wood: ["Нарс мод", 0.50, "#d6ad72", { r: 0.75 }], cork: ["Үйс", 0.24, "#b5875a", { r: 0.92 }],
    unk: ["Үл мэдэгдэх бие", +(2.2 + Math.random() * 5.6).toFixed(2), "#5b4b8a", { r: 0.42, m: 0.3 }] };
  const LIQ = { w: ["Цэвэр ус", 1.00, "#3d9de0", 0.5], salt: ["Давстай ус", 1.10, "#4fb0cf", 0.52], oil: ["Ургамлын тос", 0.92, "#e0b322", 0.72], alc: ["Спирт", 0.79, "#c9def5", 0.38], gly: ["Глицерин", 1.26, "#d9d6a6", 0.58], mix: ["Ус + спирт холимог", 0.90, "#86c0ee", 0.4] };
  const RNG = { 1: 0.02, 2: 0.05, 5: 0.1, 10: 0.2 };
  // геометр (дм): тавиурын өндөр PH, савны дотоод ёроол FL, цутгах хоолойн түвшин SP (ёроолоос, см), савны дотоод радиус RC (см), биеийн радиус RB (см)
  const PH = 0.95, FL = PH + 0.05, SP = 12.5, RC = 3.7, RB = 1.8, AC = Math.PI * RC * RC, AB = Math.PI * RB * RB, EXT = 0.6, TH = 0.45, CMAX = 4.6;
  const MX = 0.82, MR = 0.15, MA = Math.PI * 1.5 * 1.5, MH0 = 0.15, SC_C = 1.33, SC_H = 1.3, HM = 1.5, LAB = { 1: 0.2, 2: 0.5, 5: 1, 10: 2 }; // мензур: төв x, дотоод радиус (дм), талбай (см²), 0 мл-ийн түвшин
  /* ---- 3D ---- */
  // штатив: суурь ар талд, саваа, урагш сунасан гар
  X.add(X.rbox(2.0, 0.2, 1.5, 0.08, "#2b3340", { r: 0.4 }), 0, 0, -1.75);
  const rod = X.add(X.cyl(0.065, 0.065, 7.2, "#c7ccd4", { m: 0.85, r: 0.25 }), 0, 0.2, -2.05);
  X.tag(rod, "Штатив");
  const armG = X.add(new T.Group(), 0, 0, 0);
  const boss = X.box(0.24, 0.26, 0.24, "#374151", { m: 0.5 }); boss.position.set(0, -0.13, -2.05); armG.add(boss);
  const arm = X.cyl(0.035, 0.035, 2.1, "#c7ccd4", { m: 0.85, r: 0.25 }); arm.rotation.x = Math.PI / 2; arm.position.set(0, 0, -2.05); armG.add(arm);
  const armEnd = X.box(0.1, 0.1, 0.12, "#475569", { m: 0.4 }); armEnd.position.set(0, -0.05, 0); armG.add(armEnd);
  // динамометр (хоолой 0…2.0, тэг заалт 1.7, суналт EXT)
  const dyn = X.add(new T.Group(), 0, 3.5, 0);
  const tube = X.cyl(0.13, 0.13, 2.0, K.glass({ op: 0.22 }), { seg: 24 }); tube.renderOrder = 2; dyn.add(tube);
  [0, 2.0].forEach((y) => { const cap = X.cyl(0.15, 0.15, 0.08, "#1f2937", { r: 0.4 }); cap.position.y = y - 0.04; dyn.add(cap); });
  const ring = new T.Mesh(new T.TorusGeometry(0.06, 0.014, 6, 16), X.mat("#c7ccd4", { m: 0.85, r: 0.25 })); ring.position.y = 2.1; dyn.add(ring);
  const scale = K.tex(96, 768, () => {}); const scaleM = K.plane(0.16, SC_H, scale.tex, { lit: true }); scaleM.position.set(0, SC_C, 0.092); dyn.add(scaleM);
  const spring = K.curve({ n: 120, rs: 5, r: 0.008, color: "#9ca3af", metal: true, ref: [1, 0, 0] }); dyn.add(spring.mesh);
  const ptrG = new T.Group(); dyn.add(ptrG);
  const ptr = X.box(0.13, 0.02, 0.04, "#dc2626"); ptr.position.set(0, -0.01, 0.105); ptrG.add(ptr);
  const prod = X.cyl(0.012, 0.012, 1.86, "#c7ccd4", { m: 0.85, r: 0.25 }); prod.position.y = -1.86; ptrG.add(prod);
  const hook = new T.Mesh(new T.TorusGeometry(0.045, 0.011, 6, 14, Math.PI * 1.5), X.mat("#c7ccd4", { m: 0.85, r: 0.25 })); hook.rotation.z = Math.PI * 0.75; hook.position.y = -1.9; ptrG.add(hook);
  X.tag(dyn, "Динамометр (пүршин хүч хэмжигч)");
  const thread = K.curve({ n: 24, rs: 4, r: 0.006, color: "#f5f5f4", ref: [1, 0, 0] }); X.g.add(thread.mesh);
  // бие: нэгж өндөртэй цилиндр + өлгүүр гогцоо
  const body = X.add(new T.Group(), 0, 2, 0);
  const bodyM = K.own("#c3c8cf", { m: 0.8, r: 0.3 }), bodyCyl = new T.Mesh(new T.CylinderGeometry(RB / 10, RB / 10, 1, 28), bodyM); bodyCyl.position.y = -0.5; body.add(bodyCyl);
  const eye = new T.Mesh(new T.TorusGeometry(0.035, 0.009, 6, 14), X.mat("#9ca3af", { m: 0.8, r: 0.3 })); eye.position.y = 0.035; body.add(eye);
  X.tag(body, "Туршилтын бие (цилиндр, ⌀ 3.6 см)");
  // тавиур + цутгалтай сав
  X.tag(X.add(X.rbox(0.9, PH, 0.9, 0.04, "#b98a55", { r: 0.8 }), 0, 0, 0), "Модон тавиур");
  const can = X.add(new T.Group(), 0, PH, 0);
  const canGl = X.lathe([[0, 0], [0.4, 0], [0.4, 1.45], [0.41, 1.46], [0.38, 1.46], [0.38, 0.05], [0, 0.05]], K.glass({ op: 0.25 })); canGl.renderOrder = 2; can.add(canGl);
  const spout = X.cyl(0.04, 0.04, 0.42, K.glass({ op: 0.35 }), { seg: 12, open: true }); spout.rotation.z = -Math.PI / 2 - 0.55; spout.position.set(0.38, 1.27, 0); spout.renderOrder = 2; can.add(spout);
  const liqM = new T.MeshPhysicalMaterial({ color: X.col("#7cc4f4"), roughness: 0.1, transparent: true, opacity: 0.45, depthWrite: false, side: T.DoubleSide });
  const liq = new T.Mesh(new T.CylinderGeometry(RC / 10, RC / 10, 1, 40), liqM); liq.renderOrder = 1; can.add(liq);
  X.tag(can, "Цорготой (халих) сав — шингэнийг цорго хүртэл дүүргэсэн");
  // мензур 100 мл
  const men = X.add(new T.Group(), MX, 0, 0);
  const menGl = X.lathe([[0, 0.12], [MR + 0.02, 0.12], [MR + 0.02, 1.76], [MR + 0.04, 1.78], [MR, 1.78], [MR, 0.15], [0, 0.15]], K.glass({ op: 0.26 })); menGl.renderOrder = 2; men.add(menGl);
  const mb = X.cyl(0.28, 0.3, 0.12, K.glass({ op: 0.35 }), { seg: 6 }); mb.renderOrder = 2; men.add(mb);
  const mk = K.tex(128, 1024, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "#1e293b"; for (let v = 0; v <= 100; v += 2) { const y = (HM - 0.03 - v / MA / 10) / HM * h, big = v % 10 === 0; c.fillRect(0, y - 1.5, big ? 52 : 30, 3); if (big && v) txt(c, String(v), 60, y, 30, "#1e293b", "left", 800); } });
  const mkm = new T.Mesh(new T.CylinderGeometry(MR + 0.022, MR + 0.022, HM, 24, 1, true, -0.6, 1.2), new T.MeshBasicMaterial({ map: mk.tex, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
  mkm.position.y = MH0 - 0.03 + HM / 2; mkm.renderOrder = 3; men.add(mkm);
  const mLiqM = liqM.clone(); const mLiq = new T.Mesh(new T.CylinderGeometry(MR - 0.004, MR - 0.004, 1, 24), mLiqM); mLiq.renderOrder = 1; men.add(mLiq);
  X.tag(men, "Мензур 100 мл (хуваарийн үнэ 2 мл)");
  const stream = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1, 6), mLiqM); stream.renderOrder = 1; X.g.add(stream);
  // шингэний лонхнууд, биеийн иж бүрдэл (чимэглэл)
  Object.entries(LIQ).slice(0, 5).forEach(([k, l], i) => X.add(X.bottle({ color: l[2], label: l[0].split(" ")[0], h: 1.1, r: 0.3 }), -5.6 + i * 0.75, 0, -1.6 + (i % 2) * 0.5));
  const tray = X.add(X.rbox(2.6, 0.08, 1.2, 0.04, "#334155"), 3.4, 0, 0.6); X.tag(tray, "Туршилтын биеийн иж бүрдэл (ижил хэмжээтэй)");
  ["al", "st", "br", "pl", "wax", "wood", "cork"].forEach((k, i) => X.add(X.cyl(0.13, 0.13, 0.5, BODY[k][2], BODY[k][3]), 2.4 + (i % 4) * 0.62, 0.08, 0.35 + Math.floor(i / 4) * 0.5));
  const lblS = X.label("", [-1.25, 2.3, 0.4], { cls: "big" }), lblD = X.label("", [0, 0, 0], { cls: "hot" });
  X.label("Мензур", [MX + 0.25, 1.95, 0]);
  // томруулсан хуваарь
  const ov = X.overlay({ title: "Хуваарь (томруулсан)", w: 230, h: 200 });

  /* ---- физик ---- */
  let C = CMAX, Lc = SP * AC, cyl = 0, hung = true, rel = { y: 0, v: 0 }, flow = 0, pAir = null, data = [], used = [], series = null, last = {}, ovKey = "", lbK = "";
  const bd = () => BODY[X.p.body], lq = () => LIQ[X.p.liq], hb = () => X.p.V / AB, W = () => bd()[1] * X.p.V / 1000 * G, rhoL = () => lq()[1], Fm = () => +X.p.rng;
  const extOf = (Tn) => clamp(Tn / Fm(), 0, 1.04) * EXT;
  // савны түвшин s (см, ёроолоос) ба биеийн дүрэгдсэн өндөр sub (см), биеийн дээд y (дм) өгөгдөхөд
  const lev = { s: 0, sub: 0 };
  function level(yt, L0) {
    const h = hb(), zb = (yt - FL) * 10 - h, s0 = L0 / AC;
    if (s0 <= zb) { lev.s = s0; lev.sub = 0; return lev; }
    const s1 = (L0 - AB * zb) / (AC - AB);
    if (s1 < zb + h) { lev.s = s1; lev.sub = Math.max(0, s1 - zb); return lev; }
    lev.s = (L0 + AB * h) / AC; lev.sub = h; return lev;
  }
  const FA = (sub) => rhoL() * AB * sub / 1000 * G;
  const st = { yt: 2, Tn: 0, sub: 0, s: SP, slack: false };
  function solve() {
    const top0 = C - 0.6, w = W();
    if (!hung) { level(rel.y, Lc); st.yt = rel.y; st.Tn = 0; st.sub = lev.sub; st.s = lev.s; st.slack = true; return; }
    level(top0, Lc);
    if (w - FA(lev.sub) <= 0 && state() !== "hover") { // сул утас: бие хөвнө (нягт тэнцүү бол бие байрандаа тэнцвэртэй — утас таталтгүй)
      const h = hb(), hs = Math.min(h, h * bd()[1] / rhoL());
      let s = (Lc + AB * hs) / AC, zb = s - hs, sub = hs;
      if (zb < 0) { zb = 0; s = Lc / (AC - AB); sub = Math.min(s, h); if (s > h) s = (Lc + AB * h) / AC; }
      st.yt = Math.min(FL + (zb + h) / 10, top0 + 0.4); level(st.yt, Lc); st.sub = lev.sub; st.s = lev.s; st.Tn = 0; st.slack = true; return;
    }
    let lo = top0 - EXT * 1.05 - 0.002, hi = top0;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; level(m, Lc); const f = m - (top0 - extOf(w - FA(lev.sub))); if (f > 0) hi = m; else lo = m; }
    st.yt = (lo + hi) / 2; level(st.yt, Lc); st.sub = lev.sub; st.s = lev.s; st.Tn = Math.max(0, w - FA(lev.sub)); st.slack = false;
  }
  function cRange() {
    // Доод хязгаар: бүрэн дүрэгдсэн бие ёроолоос 3 мм дээр зогсоно. Шингэн дотор Архимедийн хүч пүршийг сулруулж биеийг өргөдөг тул
    // агаар дахь биш, ШИНГЭН ДЭХ суналтаар тооцно (эс бөгөөс хөнгөн бие, мэдрэг динамометртэй үед бие бүрэн дүрэгдэхгүй үлдэнэ).
    const h = hb() / 10, b = bd(), lqd = rhoL(); let cmin = Math.max(2.5, FL + 0.03 + h + 0.6 + extOf(Math.max(0, W() - FA(hb()))));
    if (b[1] < lqd) { const hs = h * b[1] / lqd; cmin = Math.max(cmin, FL + SP / 10 - hs + h + 0.35); }
    return [Math.min(cmin, CMAX - 0.5), CMAX];
  }
  const cTarget = () => { const [a, b] = cRange(); return lerp(b, a, X.p.low / 100); };
  const fitRng = () => [1, 2, 5, 10].find((r) => r >= W() * 1.04) || 10; // биеийн жинд тохирох хамгийн мэдрэг динамометр
  const reading = () => (hung && !st.slack ? st.Tn : 0);
  const shown = () => { const d = RNG[X.p.rng] / 2; return Math.round(Math.min(reading(), Fm() * 1.02) / d) * d; };
  const over = () => hung && reading() > Fm() * 1.001;
  const state = () => { const b = bd()[1], l = rhoL(); return Math.abs(b - l) < 0.005 ? "hover" : b > l ? "sink" : "float"; };
  const stName = { sink: "живнэ", float: "хөвнө", hover: "умбана (шингэн дотор тэнцвэртэй)" };
  function drawScale() {
    const fm = Fm(), dv = RNG[X.p.rng], lb = LAB[X.p.rng];
    scale.redraw((c, w, h) => { c.fillStyle = "#f8fafc"; c.fillRect(0, 0, w, h); const y0 = (SC_C + SC_H / 2 - 1.7) / SC_H * h, py = EXT / SC_H * h;
      for (let i = 0, n = Math.round(fm / dv); i <= n; i++) { const v = i * dv, y = y0 + v / fm * py, big = Math.abs(v / lb - Math.round(v / lb)) < 1e-6;
        c.fillStyle = "#111827"; c.fillRect(0, y - 1.5, big ? 46 : 26, big ? 3.5 : 2); if (big) txt(c, (+v.toFixed(1)).toString(), 94, y, 24, "#111827", "right", 800); }
      txt(c, "Н", 70, y0 - 42, 30, "#334155", "center", 800); txt(c, "0–" + fm + " Н", 48, h - 34, 24, "#475569", "center", 800); });
  }
  function setBody() {
    const b = bd(); bodyM.color.copy(X.col(b[2])); bodyM.metalness = b[3].m || 0; bodyM.roughness = b[3].r ?? 0.5; bodyCyl.scale.y = 1; bodyCyl.scale.set(1, hb() / 10, 1); bodyCyl.position.y = -hb() / 20;
    const l = lq(); liqM.color.copy(X.col(l[2])); liqM.opacity = l[3]; mLiqM.color.copy(X.col(l[2])); mLiqM.opacity = Math.min(0.85, l[3] + 0.3);
  }
  function refill(quiet) { Lc = SP * AC; cyl = 0; flow = 0; hung = true; rel.v = 0; pAir = null; X.act("rel", { n: "Утсыг тайлах" }); if (!quiet) X.note("Савыг цорго хүртэл дүүргэж, мензурыг хоослов"); }
  function place(dt) {
    solve();
    const ext = hung && !st.slack ? extOf(st.Tn) : 0, hookY = C - 0.2 - ext;
    dyn.position.y = C; armG.position.y = C + 2.16; ptrG.position.y = 1.7 - ext;
    spring.set((t, o) => { const y0 = 1.96, y1 = 1.7 - ext + 0.01; o[0] = Math.cos(t * TAU * 22) * 0.07; o[2] = Math.sin(t * TAU * 22) * 0.07; o[1] = lerp(y0, y1, t); });
    body.position.y = st.yt;
    const yb = st.yt + 0.065;
    if (hung && !st.slack) thread.set((t, o) => { o[0] = 0; o[2] = 0; o[1] = lerp(hookY - 0.04, yb, t); });
    else if (hung) { const gap = Math.max(0, (hookY - 0.04) - yb), sl = Math.max(0, TH - gap); thread.set((t, o) => { o[0] = Math.sin(t * Math.PI) * sl * 0.45; o[2] = Math.sin(t * Math.PI) * sl * 0.12; o[1] = lerp(hookY - 0.04, yb, t); }); }
    else thread.set((t, o) => { o[0] = Math.sin(t * 2.2) * 0.03; o[2] = 0; o[1] = hookY - 0.04 - t * 0.3; });
    const sy = st.s / 10; liq.scale.y = Math.max(0.001, sy); liq.position.y = 0.05 + sy / 2;
    const mh = cyl / MA / 10; mLiq.visible = cyl > 0.05; mLiq.scale.y = Math.max(0.001, mh); mLiq.position.y = MH0 + mh / 2;
    stream.visible = flow > 0.3; if (stream.visible) { const tx = 0.74, ty = PH + 1.04, by = MH0 + mh; stream.position.set(tx, (ty + by) / 2, 0); stream.scale.set(clamp(flow / 40, 0.4, 1.4), Math.max(0.01, ty - by), clamp(flow / 40, 0.4, 1.4)); }
    lblD.pos[0] = 0.32; lblD.pos[1] = C + 0.9; lblD.pos[2] = 0.15;
    const s = state(), b = bd(), l = rhoL(), rd = over() ? "ХЭТ АЧААЛАЛ!" : `${shown().toFixed(X.p.rng <= 2 ? 2 : 1)} Н`, k = s + b[1] + l + rd; if (k === lbK) return; lbK = k; // шошгыг зөвхөн өөрчлөгдөхөд шинэчилнэ
    lblS.set(`ρ бие ${b[1].toFixed(2)} ${s === "sink" ? ">" : s === "float" ? "<" : "≈"} ρ шингэн ${l.toFixed(2)} г/см³ → ${stName[s]}`); lblD.set(rd);
  }
  function drawOv() {
    const P0 = shown(), vm = cyl, key = P0.toFixed(3) + "|" + vm.toFixed(1) + "|" + X.p.rng + over(); if (key === ovKey) return; ovKey = key;
    const c = ov.ctx, W0 = ov.W, H0 = ov.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W0, H0);
    // динамометр: заалтын орчмын хуваарь
    const fm = Fm(), dv = RNG[X.p.rng], ppn = 9 / dv, cy = H0 / 2;
    c.fillStyle = "#f8fafc"; c.fillRect(14, 10, 86, H0 - 20); c.save(); c.beginPath(); c.rect(14, 10, 86, H0 - 20); c.clip();
    const pv = Math.min(reading(), fm * 1.04);
    for (let i = 0, n = Math.round(fm / dv); i <= n; i++) { const v = i * dv, y = cy + (v - pv) * ppn; if (y < 0 || y > H0) continue; const big = Math.abs(v / LAB[X.p.rng] - Math.round(v / LAB[X.p.rng])) < 1e-6; c.fillStyle = "#111827"; c.fillRect(14, y - 1, big ? 30 : 18, big ? 2.5 : 1.5); if (big) txt(c, (+v.toFixed(2)).toString(), 96, y, 13, "#111827", "right", 800); }
    c.fillStyle = "#dc2626"; c.fillRect(14, cy - 1.5, 86, 3); c.restore();
    txt(c, "Динамометр", 57, H0 - 4, 10, "#94a3b8", "center", 700);
    txt(c, over() ? "ХЭТ!" : P0.toFixed(fm <= 2 ? 2 : 1) + " Н", 57, 22, 13, over() ? "#f87171" : "#7dffb2", "center", 800, MONO);
    // мензур: менискийн орчим
    const x0 = 128, x1 = W0 - 14, ppm = 7, vc = vm; c.fillStyle = "#dbeafe"; c.fillRect(x0, 10, x1 - x0, H0 - 20); c.save(); c.beginPath(); c.rect(x0, 10, x1 - x0, H0 - 20); c.clip();
    const yl = cy; c.fillStyle = "rgba(56,140,220,.45)"; c.fillRect(x0, yl, x1 - x0, H0); c.strokeStyle = "#1d4ed8"; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, yl - 4); c.quadraticCurveTo((x0 + x1) / 2, yl + 5, x1, yl - 4); c.stroke();
    for (let v = 0; v <= 100; v += 2) { const y = cy - (v - vc) * ppm; if (y < 0 || y > H0) continue; const big = v % 10 === 0; c.fillStyle = "#0f172a"; c.fillRect(x0, y - 1, big ? 28 : 16, big ? 2.5 : 1.5); if (big) txt(c, String(v), x0 + 32, y, 13, "#0f172a", "left", 800); }
    c.restore(); txt(c, "Мензур, мл", (x0 + x1) / 2, H0 - 4, 10, "#94a3b8", "center", 700);
  }
  const key = () => X.p.body + "|" + X.p.V + "|" + X.p.rng;
  const stable = () => Math.abs(C - cTarget()) < 0.004 && flow < 0.2 && (hung || Math.abs(rel.v) < 0.01);
  const replot = () => { if (!used.length) return; X.chartCfg({ series: used.map((k) => ({ n: LIQ[k][0] })) });
    used.forEach((k, i) => X.plotSet(i, data.filter((d) => d.l === k).map((d) => [d.v, d.fa]).sort((a, b) => a[0] - b[0]))); };
  function analyze() {
    if (!data.length) return; const d = data[data.length - 1], b = BODY[d.b];
    const okA = d.pw > 0 && Math.abs(d.fa - d.pw) <= Math.max(0.1 * d.pw, RNG[d.r || X.p.rng] * 0.75);
    let h = `F<sub>A</sub> = P₀ − P₁ = ${d.fa.toFixed(2)} Н; түрэгдсэн шингэний жин ρ<sub>ш</sub>·g·V = ${d.pw.toFixed(2)} Н (зөрүү ${pct(d.fa, d.pw)}) — ` + (okA ? "<b>Архимедийн хууль биелэв</b> (хэмжилтийн алдааны хүрээнд). " : "зөрүү их байна: динамометрийн хуваарийн үнэ том тул илүү мэдрэг динамометр эсвэл том эзэлхүүнтэй бие сонгож давтана уу. ");
    if (d.fl) h += `Бие хөвж байна (утас сул, P₁ = 0): F<sub>A</sub> = P₀, дүрэгдсэн хэсэг V<sub>д</sub>/V = ${(d.v / d.V).toFixed(2)} ≈ ρ<sub>бие</sub>/ρ<sub>ш</sub> ⇒ ρ<sub>бие</sub> ≈ <b>${d.rho.toFixed(2)} г/см³</b>. `;
    else if (d.part) h += `Бие хэсэгчлэн дүрэгдсэн (V<sub>д</sub> = ${d.v} см³) — F<sub>A</sub> зөвхөн дүрэгдсэн хэсгийн эзэлхүүнээр тодорхойлогдоно. Нягтыг олохын тулд биеийг бүрэн дүрнэ. `;
    else h += (d.hv ? "P₁ ≈ 0: F<sub>A</sub> = P₀ — бие шингэн дотор хаана ч тэнцвэртэй үлдэнэ (умбана). " : "") + (Number.isFinite(d.rho) ? `ρ<sub>бие</sub> = ρ<sub>ш</sub>·P₀/F<sub>A</sub> = <b>${d.rho.toFixed(2)} г/см³</b>` + (d.b === "unk" ? ` (бодит утга ${b[1].toFixed(2)}, зөрүү ${pct(d.rho, b[1])}). ` : ` (хүснэгтийн утга ${b[1].toFixed(2)}). `) : "");
    const sl = used.map((k) => { const pts = data.filter((q) => q.l === k), vs = pts.map((q) => q.v); const f = pts.length >= 3 && Math.max(...vs) - Math.min(...vs) >= 20 ? X.linfit(pts.map((q) => [q.v, q.fa])) : null; return f ? `${LIQ[k][0]}: F<sub>A</sub>/V = ${(Math.abs(f.a) * 1000).toFixed(2)} мН/см³ (онол ρ<sub>ш</sub>·g = ${(LIQ[k][1] * G).toFixed(2)})` : ""; }).filter(Boolean);
    if (sl.length) { h += "Графикийн налалт: " + sl.join("; ") + ". F<sub>A</sub> нь дүрэгдсэн эзэлхүүн ба шингэний нягттай шууд пропорциональ, биеийн материалаас хамаарахгүй."; X.step(5); }
    X.result(h);
  }
  function rec(quiet) {
    if (!hung) { if (!quiet) X.note("Биеийг дэгээнд өлгөж хэмжинэ («Дэгээнд өлгөх»)", true); return false; }
    if (!stable()) { if (!quiet) X.note("Заалт тогтворжихыг (шингэн урсаж дуусахыг) хүлээнэ үү", true); return false; }
    if (over()) { if (!quiet) X.note("Динамометрийн хязгаар хэтэрсэн — илүү том хязгаартай динамометр сонгоно уу", true); return false; }
    if (!pAir || pAir.k !== key()) { if (!quiet) X.note("Эхлээд биеийг агаарт жинлэнэ үү — динамометрийг дээш өргөнө", true); return false; }
    if (st.sub < 0.01) { if (!quiet) X.note("Бие шингэнд дүрэгдээгүй байна — динамометрийг доошлуулна уу", true); return false; }
    const part = !st.slack && st.sub < hb() - 0.01; // хэсэгчлэн дүрэгдсэн: F_A-г хэмжиж болно, нягтыг бодохгүй
    if (part && quiet) return false;
    const d = RNG[X.p.rng] / 2, p1 = st.slack ? 0 : Math.max(0, Math.round((st.Tn + X.noise(d * 0.25)) / d) * d), p0 = pAir.v, vm = Math.max(0, Math.round(cyl + X.noise(0.3))), fa = Math.max(0, p0 - p1), pw = rhoL() * vm / 1000 * G;
    const rho = part ? NaN : st.slack ? rhoL() * vm / X.p.V : (fa > 1e-6 ? rhoL() * p0 / fa : NaN);
    data.push({ b: X.p.body, l: X.p.liq, V: X.p.V, v: vm, p0, p1, fa: +fa.toFixed(3), pw, rho, fl: st.slack, part, hv: state() === "hover", r: X.p.rng }); if (!used.includes(X.p.liq)) used.push(X.p.liq);
    X.row([bd()[0], lq()[0], String(vm), p0.toFixed(2), p1.toFixed(2), fa.toFixed(2), pw.toFixed(2), part ? "— (хэсэгчлэн дүрсэн)" : Number.isFinite(rho) ? rho.toFixed(2) + (st.slack ? " (хөвнө)" : "") : "—"]);
    if (!part) X.step(3); replot(); analyze(); return true;
  }
  function release() {
    if (!hung) { hung = true; rel.v = 0; X.act("rel", { n: "Утсыг тайлах" }); return; }
    if (st.sub < 0.01) { X.note("Эхлээд биеийг шингэнд хэсэгчлэн ч болов дүрнэ үү", true); return; }
    hung = false; rel.y = st.yt; rel.v = 0; X.act("rel", { n: "Дэгээнд өлгөх" }); X.step(4);
  }
  function relStep(dt) {
    const m = W() / G, w = W(), n = 4, h = dt / n;
    for (let i = 0; i < n; i++) { level(rel.y, Lc); const fa = FA(lev.sub), a = (fa - w) / (m + rhoL() * AB * lev.sub / 2000) * 10 - 30 * rel.v * (lev.sub > 0 ? 1 : 0.1); rel.v += a * h; rel.y += rel.v * h;
      const ymin = FL + hb() / 10; if (rel.y < ymin) { rel.y = ymin; if (rel.v < 0) rel.v = 0; } const ymax = C - 0.2; if (rel.y > ymax) { rel.y = ymax; if (rel.v > 0) rel.v = 0; } }
  }
  const tk = every(15);
  return {
    title: "Архимедийн хүч ба биеийн хөвөх нөхцөл",
    goal: "Шингэнд дүрсэн биед үйлчлэх түлхэх (Архимедийн) хүчийг динамометрээр хэмжиж, түрэгдсэн шингэний жинтэй харьцуулах; хүч биеийн эзэлхүүн, шингэний нягтаас хэрхэн хамаарахыг судлах; хөвөх, живэх нөхцөлийг ажиглаж үл мэдэгдэх биеийн нягтыг олох.",
    kit: ["Штатив, хавчаар", "Динамометр 1, 2, 5, 10 Н", "Ижил хэлбэртэй биенүүд (хөнгөн цагаан, ган, гууль, органик шил, лав, мод, үйс) ба үл мэдэгдэх бие", "Цорготой (халих) сав", "Мензур 100 мл", "Шингэн: ус, давстай ус, ургамлын тос, спирт, глицерин", "Утас"],
    theory: "<p>Шингэнд дүрсэн биед доороос дээш <b>Архимедийн хүч</b> үйлчилнэ: <b>F<sub>A</sub> = ρ<sub>ш</sub>·g·V<sub>д</sub></b> (ρ<sub>ш</sub> — шингэний нягт, V<sub>д</sub> — биеийн дүрэгдсэн хэсгийн эзэлхүүн, g = 9.8 Н/кг). Энэ нь биеийн түрэн гаргасан шингэний жинтэй тэнцүү.</p><p>Динамометрээр: <b>F<sub>A</sub> = P₀ − P₁</b> (P₀ — агаар дахь жин, P₁ — шингэн дэх жин). Бүрэн дүрэгдсэн биеийн нягт: <b>ρ<sub>бие</sub> = ρ<sub>ш</sub>·P₀ / F<sub>A</sub></b>.</p><p>Хөвөх нөхцөл: ρ<sub>бие</sub> &gt; ρ<sub>ш</sub> — живнэ; ρ<sub>бие</sub> = ρ<sub>ш</sub> — шингэн дотор хаана ч тэнцвэртэй байна (умбана); ρ<sub>бие</sub> &lt; ρ<sub>ш</sub> — хөвнө, дүрэгдсэн хэсэг V<sub>д</sub>/V = ρ<sub>бие</sub>/ρ<sub>ш</sub>.</p>",
    safety: "Шилэн сав, мензурыг болгоомжтой барина. Спирт шатамхай — галаас хол байлгана. Асгарсан шингэнийг даруй арчина. Динамометрийг хязгаараас нь хэтрүүлж ачаалахгүй.",
    steps: ["Биеийн материал, эзэлхүүн, шингэн, динамометрийн хязгаарыг сонгоно", "Биеийг агаарт өлгөж P₀ жинг уншина", "Динамометрийг доошлуулж биеийг шингэнд бүрэн дүрнэ — P₁ ба мензурын эзэлхүүнийг уншина", "«Бүртгэх» — F<sub>A</sub> = P₀ − P₁-ийг түрэгдсэн шингэний жинтэй харьцуулна", "«Утсыг тайлах» — бие живэх, хөвөх эсэхийг ажиглана", "Өөр эзэлхүүн, шингэнээр (эсвэл биеийг хэсэгчлэн дүрж) давтан F<sub>A</sub>(V) графикийг байгуулна; үл мэдэгдэх биеийн нягтыг олно"],
    params: [{ k: "body", n: "Бие", opts: Object.entries(BODY).map(([k, v]) => [k, v[0] + (k === "unk" ? "" : ` (${v[1].toFixed(2)} г/см³)`)]), v: "al" },
      { k: "V", n: "Биеийн эзэлхүүн V", u: "см³", min: 10, max: 100, step: 10, v: 50 },
      { k: "liq", n: "Шингэн", opts: Object.entries(LIQ).map(([k, v]) => [k, `${v[0]} (${v[1].toFixed(2)} г/см³)`]), v: "w" },
      { k: "rng", n: "Динамометр", opts: [["1", "0–1 Н (хуваарийн үнэ 0.02 Н)"], ["2", "0–2 Н (хуваарийн үнэ 0.05 Н)"], ["5", "0–5 Н (хуваарийн үнэ 0.1 Н)"], ["10", "0–10 Н (хуваарийн үнэ 0.2 Н)"]], v: "2" },
      { k: "low", n: "Динамометрийг доошлуулах", u: "%", min: 0, max: 100, step: 1, v: 0 }],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "rel", n: "Утсыг тайлах", icon: "zap" }, { k: "ser", n: "Цуврал: V = 20…100 см³", icon: "timer" }, { k: "fill", n: "Сав дүүргэх, мензур хоослох", icon: "reset" }],
    chart: { x: "Түрэгдсэн шингэний эзэлхүүн V, см³", y: "Архимедийн хүч F_A, Н", type: "both", series: [{ n: "Цэвэр ус" }] },
    cols: ["Бие", "Шингэн", "V, см³", "P₀, Н", "P₁, Н", "F_A, Н", "ρ_ш·g·V, Н", "ρ_бие, г/см³"],
    view: { pos: [1.9, 4.9, 11.2], target: [0.2, 3.3, 0] },
    reset() { data = []; used = []; series = null; X.plotClear(); X.result(null); refill(true); setBody(); drawScale(); C = cTarget(); X.act("ser", { disabled: false, on: false }); place(0); ovKey = ""; drawOv(); X.step(0); },
    onParam(k) {
      if (k === "body" || k === "V" || k === "liq") { // бие/шингэн солихдоо динамометрийг дээш өргөнө: шинэ бие агаарт эхэлж (P₀), дүүрэн савнаас шингэн урьдчилан асгарахгүй
        if (X.p.low > 0) X.setParam("low", 0); C = cTarget(); setBody(); refill(true); C = cTarget(); if (k !== "liq") X.note("Биеийг сольсон тул савыг дүүргэж, мензурыг хоосолсон — дахин агаарт жинлэнэ үү"); else X.note(LIQ[X.p.liq][0] + " хийсэн шинэ сав бэлтгэлээ"); X.step(0); }
      if (k === "rng") { drawScale(); ovKey = ""; X.step(0); }
          },
    onAction(k) {
      if (k === "rec") rec();
      else if (k === "rel") release();
      else if (k === "fill") refill();
      else if (k === "ser") { series = { vs: [20, 40, 60, 80, 100], i: 0, ph: 0, w: 0 }; X.act("ser", { disabled: true, on: true }); X.note("Цуврал: бие бүрийн жинд тохирох хамгийн мэдрэг динамометрийг автоматаар сонгоно"); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (series) {
        const S = series; S.w += dt;
        if (S.ph === 0) { if (S.i >= S.vs.length) { series = null; X.act("ser", { disabled: false, on: false }); } else { X.setParam("V", S.vs[S.i]); X.setParam("low", 0); C = cTarget(); setBody(); refill(true); const fr = String(fitRng()); if (X.p.rng !== fr) { X.setParam("rng", fr); drawScale(); ovKey = ""; lbK = ""; } S.ph = 1; S.w = 0; } }
        else if (S.ph === 1 && S.w > 0.4 && stable()) { S.ph = 2; S.w = 0; X.setParam("low", 100); }
        else if (S.ph === 2 && S.w > 0.5 && stable()) { rec(true); S.i++; S.ph = 0; }
        else if (S.w > 8) { S.i++; S.ph = 0; }
      }
      const tg = cTarget(), sp = series ? 3.5 : 2.2; C = Math.abs(tg - C) < 0.002 ? tg : C + clamp(tg - C, -sp * dt, sp * dt);
      if (!hung) relStep(dt);
      solve();
      if (st.s > SP) { const q = Math.min((st.s - SP) * AC * 6, 150) * dt; Lc -= q; cyl = Math.min(100, cyl + q); flow = q / Math.max(dt, 1e-4); } else flow = Math.max(0, flow - dt * 200);
      if (hung && st.sub < 1e-3 && stable() && !over()) { const d = RNG[X.p.rng] / 2; if (!pAir || pAir.k !== key()) { pAir = { k: key(), v: Math.round((st.Tn + X.noise(d * 0.25)) / d) * d }; X.step(1); } }
      if (hung && !st.slack && st.sub >= hb() - 0.01 && stable()) X.step(2);
      if (over() && last.ov !== true) X.note("Динамометрийн хязгаар хэтэрлээ! Илүү том хязгаартайг сонгоно уу", true); last.ov = over();
      place(dt); if (tk(dt)) drawOv();
    },
    read: () => { const s = state(); return [["Динамометрийн заалт", over() ? "хэтэрсэн" : shown().toFixed(X.p.rng <= 2 ? 2 : 1), "Н"], ["Агаар дахь жин P₀", pAir && pAir.k === key() ? pAir.v.toFixed(2) : "—", "Н"], ["Дүрэгдсэн хэсэг", (st.sub / hb() * 100).toFixed(0), "%"], ["Мензур дахь шингэн", Math.round(cyl).toString(), "мл"], ["ρ бие / ρ шингэн", (bd()[1] / rhoL()).toFixed(2)], ["Нөхцөл", stName[s]], ["Бие", hung ? (st.slack ? "утас сул — хөвж байна" : s === "hover" && st.sub >= hb() - 0.01 ? "утас таталтгүй — умбаж байна" : "дэгээнд өлгөөтэй") : "чөлөөтэй (утсыг тайлсан)"]]; },
    busy: () => !!series || !stable(),
    snap: () => ({ data: data.slice(-60), used, unk: BODY.unk[1], hung, Lc: +Lc.toFixed(2), cyl: +cyl.toFixed(2), pAir }),
    load(s) { if (!s) return; data = s.data || []; used = s.used || []; if (s.unk) BODY.unk[1] = s.unk;
      if (Number.isFinite(s.Lc) && Number.isFinite(s.cyl)) { Lc = s.Lc; cyl = s.cyl; } if (s.pAir !== undefined) pAir = s.pAir || null;
      if (s.hung != null && !!s.hung !== hung) { if (hung) { solve(); rel.y = st.yt; } hung = !!s.hung; rel.v = 0; X.act("rel", { n: hung ? "Утсыг тайлах" : "Дэгээнд өлгөх" }); }
      lbK = ""; ovKey = ""; replot(); analyze(); },
  };
};

/* ======================= circuit — цуваа ба зэрэгцээ хэлхээ угсрах ======================= */
// Шугаман тэгшитгэлийн систем A·x = b (хэсэгчилсэн тулгууртай Гауссын арга), A — n×n Float64Array (эвдэгдэнэ)
function gaussSolve(A, b, n) {
  for (let c = 0; c < n; c++) {
    let p = c, mx = Math.abs(A[c * n + c]); for (let r = c + 1; r < n; r++) { const v = Math.abs(A[r * n + c]); if (v > mx) { mx = v; p = r; } }
    if (mx < 1e-18) continue;
    if (p !== c) { for (let k = 0; k < n; k++) { const t = A[c * n + k]; A[c * n + k] = A[p * n + k]; A[p * n + k] = t; } const t = b[c]; b[c] = b[p]; b[p] = t; }
    const d = A[c * n + c];
    for (let r = c + 1; r < n; r++) { const f = A[r * n + c] / d; if (!f) continue; for (let k = c; k < n; k++) A[r * n + k] -= f * A[c * n + k]; b[r] -= f * b[c]; }
  }
  const x = new Float64Array(n);
  for (let r = n - 1; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < n; k++) s -= A[r * n + k] * x[k]; const d = A[r * n + r]; x[r] = Math.abs(d) > 1e-18 ? s / d : 0; }
  return x;
}
P.circuit = (X, sub, K) => {
  const T = X.T, BY = 0.12, WY = 0.17, PY = 0.3, RIN = 0.08, ILIM = 3, RA = 0.05, RV = 10000, UN = 6.3, PN = 1.89, RH = UN * UN / PN, RCOLD = RH / 10;
  const TOPO = { s2: "Цуваа: 2 элемент", s3: "Цуваа: 3 элемент", p2: "Зэрэгцээ: 2 элемент", p3: "Зэрэгцээ: 3 элемент", mix: "Холимог: R₁ + (R₂ ∥ R₃)" };
  const TS = { s2: "Цуваа 2", s3: "Цуваа 3", p2: "Зэрэгцээ 2", p3: "Зэрэгцээ 3", mix: "Холимог" };
  const EOPT = [["10", "Резистор 10 Ом"], ["15", "Резистор 15 Ом"], ["20", "Резистор 20 Ом"], ["30", "Резистор 30 Ом"], ["47", "Резистор 47 Ом"], ["100", "Резистор 100 Ом"], ["L", "Чийдэн 6.3 В; 0.3 А"]];
  const AOPT = [["main", "Гол хэлхээнд (нийт гүйдэл)"], ["b1", "1-р элементтэй цуваа (I₁)"], ["b2", "2-р элементтэй цуваа (I₂)"], ["b3", "3-р элементтэй цуваа (I₃)"], ["par1", "1-р элементтэй зэрэгцээ (буруу!)"]];
  const VOPT = [["src", "Тэжээлийн гаралт дээр (нийт U)"], ["e1", "1-р элемент дээр"], ["e2", "2-р элемент дээр"], ["e3", "3-р элемент дээр"], ["ser", "Хэлхээнд цуваа (буруу!)"]];
  const nEl = () => (X.p.topo === "s2" || X.p.topo === "p2" ? 2 : 3);
  /* ---- 3D: суурь хэсгүүд ---- */
  X.tag(X.add(X.rbox(9.2, BY, 4.6, 0.05, "#c89b62", { r: 0.75 }), 0.4, 0, -0.4), "Угсралтын самбар");
  const psu = X.device({ w: 2.2, h: 1.3, d: 1.5, color: "#dfe5ec", label: "0–12 В · 3 А", screen: { w: 1.5, h: 0.42, y: 0.92, px: 320 }, knobs: [[-0.55, 0.4], [0.05, 0.4]] });
  X.add(psu.g, -6.0, 0, -1.0); X.tag(psu.g, "Тогтмол гүйдлийн тэжээлийн блок 0–12 В (гүйдлийн хязгаар 3 А)");
  const tP = K.terminal("#dc2626"), tN = K.terminal("#111827"); tP.rotation.x = tN.rotation.x = Math.PI / 2; tP.position.set(0.55, 0.4, 0.76); tN.position.set(0.88, 0.4, 0.76); psu.g.add(tP, tN);
  const SP = [-5.45, 0.4, -0.06], SN = [-5.12, 0.4, -0.06];
  // нийтлэг геометр (нэг удаа үүсгэж олон торонд хэрэглэнэ)
  const wireGeo = new T.CylinderGeometry(0.022, 0.022, 1, 8), postGeo = new T.CylinderGeometry(0.06, 0.07, PY - BY, 12), capGeo = new T.CylinderGeometry(0.07, 0.07, 0.05, 12), jGeo = new T.BoxGeometry(1, 0.03, 0.08);
  postGeo.translate(0, (PY - BY) / 2, 0);
  const wmP = X.mat("#dc2626", { r: 0.45 }), wmN = X.mat("#1f2937", { r: 0.45 }), wmB = X.mat("#2563eb", { r: 0.45 }), wmY = X.mat("#ca8a04", { r: 0.45 }), postM = X.mat("#b8bec7", { m: 0.85, r: 0.3 }), capM = X.mat("#7f1d1d", { r: 0.4 }), jM = X.mat("#d4a017", { m: 0.8, r: 0.3 });
  const wg = X.add(new T.Group()), up = new T.Vector3(0, 1, 0), tv = new T.Vector3(), m4 = new T.Matrix4();
  const seg = (a, b, m, r = 1) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz); if (l < 1e-6) return null; const w = new T.Mesh(wireGeo, m); w.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); tv.set(dx / l, dy / l, dz / l); w.quaternion.setFromUnitVectors(up, tv); w.scale.set(r, l, r); wg.add(w); return w; };
  const post = (x, z, c) => { const p = new T.Mesh(postGeo, postM); p.position.set(x, BY, z); wg.add(p); const k = new T.Mesh(capGeo, c || capM); k.position.set(x, PY + 0.02, z); wg.add(k); };
  // түлхүүр (хутган унтраалга): A(-3.6) — S(-2.6)
  const swG = X.add(new T.Group(), -3.1, BY, -2.2);
  swG.add(X.rbox(1.2, 0.06, 0.4, 0.02, "#1f2937", { r: 0.5 }));
  [-0.42, 0.42].forEach((x) => { const b = X.box(0.08, 0.22, 0.14, "#b8bec7", { m: 0.85, r: 0.3 }); b.position.set(x, 0.06, 0); swG.add(b); });
  const blade = new T.Group(); blade.position.set(-0.42, 0.24, 0); swG.add(blade);
  const bl = X.box(0.86, 0.04, 0.05, "#d1d5db", { m: 0.9, r: 0.2 }); bl.position.set(0.43, -0.02, 0); blade.add(bl);
  const hdl = X.cyl(0.05, 0.05, 0.22, "#111827"); hdl.position.set(0.86, 0, 0); blade.add(hdl);
  X.tag(swG, "Түлхүүр (хутган унтраалга) — дарж нээх/хаах", () => { X.setParam("sw", !X.p.sw); onP("sw"); });
  // элементийн модуль: резистор ба чийдэн (байрлалыг л солино)
  const mods = [1, 2, 3].map((k) => {
    const g = X.add(new T.Group()); g.add(X.rbox(1.1, 0.06, 0.36, 0.02, "#334155", { r: 0.5 }));
    const res = new T.Group(); g.add(res);
    const heatM = K.emMat("#ff6a00", 0, { base: "#d9c7a0", r: 0.6 });
    const rb = X.cyl(0.085, 0.085, 0.62, heatM); rb.rotation.z = Math.PI / 2; rb.position.set(0.31, 0.22, 0); res.add(rb);
    [-1, 1].forEach((s) => { const l = X.cyl(0.012, 0.012, 0.2, "#9ca3af", { m: 0.8 }); l.rotation.z = Math.PI / 2; l.position.set(s * 0.4 + 0.1, 0.21, 0); res.add(l); });
    const bands = [0, 1, 2].map((i) => { const m = K.own("#000000", { r: 0.5 }); const b = new T.Mesh(new T.CylinderGeometry(0.088, 0.088, 0.05, 20), m); b.rotation.z = Math.PI / 2; b.position.set(-0.17 + i * 0.11, 0.22, 0); res.add(b); return m; });
    const bulb = new T.Group(); g.add(bulb);
    bulb.add(X.cyl(0.12, 0.13, 0.12, "#1f2937", { r: 0.5 })); const sock = X.cyl(0.09, 0.09, 0.14, "#c0c6cf", { m: 0.85, r: 0.3 }); sock.position.y = 0.12; bulb.add(sock);
    const gl = new T.Mesh(new T.SphereGeometry(0.21, 20, 14), K.glass({ op: 0.3 })); gl.position.y = 0.44; gl.renderOrder = 2; bulb.add(gl);
    const filM = K.emMat("#ffb347", 0, { base: "#6b4f2a" }), fil = new T.Mesh(new T.TorusGeometry(0.05, 0.008, 6, 16, Math.PI), filM); fil.position.y = 0.42; bulb.add(fil);
    const glowM = K.glowMat("#ffd27a", 0), glow = new T.Mesh(new T.SphereGeometry(0.34, 16, 12), glowM); glow.position.y = 0.44; glow.renderOrder = 5; bulb.add(glow);
    [-0.5, 0.5].forEach((x) => { const p = new T.Mesh(postGeo, postM); p.position.set(x, 0, 0); g.add(p); const c = new T.Mesh(capGeo, capM); c.position.set(x, PY - BY + 0.02, 0); g.add(c); });
    X.tag(g, k + "-р элемент");
    const lbl = X.label("", [0, 0, 0]);
    return { k, g, res, bulb, bands, heatM, filM, glowM, lbl, glow: 0, tb: 0 };
  });
  const BC = ["#000000", "#8b4513", "#ef4444", "#f97316", "#facc15", "#16a34a", "#2563eb", "#7c3aed", "#9ca3af", "#ffffff"];
  // аналог хэмжүүр (амперметр, вольтметр): статик шкал + эргэдэг зүү
  const meter = (x, name, unit) => {
    const d = X.device({ w: 1.6, h: 1.35, d: 0.9, color: "#e8edf3", screen: false }); X.add(d.g, x, 0, 2.75); X.tag(d.g, name);
    const face = K.tex(320, 220, () => {}); const fp = K.plane(1.34, 0.92, face.tex); fp.position.set(0, 0.76, 0.452); d.g.add(fp);
    const piv = new T.Group(); piv.position.set(0, 0.76 - 0.46 + 0.092, 0.47); d.g.add(piv);
    const ndl = X.box(0.012, 0.6, 0.01, "#111827"); piv.add(ndl); const hub = X.cyl(0.035, 0.035, 0.02, "#111827"); hub.rotation.x = Math.PI / 2; piv.add(hub);
    const tp = K.terminal("#dc2626"), tn = K.terminal("#111827"); tp.position.set(0.45, 1.35, 0.15); tn.position.set(-0.45, 1.35, 0.15); d.g.add(tp, tn);
    const M = { g: d.g, face, piv, unit, rng: 0, th: 0, w: 0, tgt: 0, over: false, pos: [x + 0.45, 1.56, 2.9], neg: [x - 0.45, 1.56, 2.9],
      drawFace(c, W, H, rng) { c.fillStyle = "#fbfaf5"; c.fillRect(0, 0, W, H); const cx = W / 2, cy = H * 0.9, R = H * 0.68, a0 = -0.85, a1 = 0.85, n = 30;
        c.strokeStyle = "#111827"; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R, -Math.PI / 2 + a0, -Math.PI / 2 + a1); c.stroke();
        for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + a0 + (a1 - a0) * i / n, big = i % 5 === 0, r1 = R + (big ? 14 : 7);
          c.lineWidth = big ? 2.2 : 1.2; c.beginPath(); c.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.stroke();
          if (big) txt(c, String(+(rng * i / n).toFixed(2)), cx + Math.cos(a) * (R + 30), cy + Math.sin(a) * (R + 30), 17, "#111827", "center", 800); }
        txt(c, unit, cx, cy - R * 0.42, 40, "#1e3a8a", "center", 800); txt(c, "0–" + rng + " " + (unit === "A" ? "А" : "В"), cx, cy - R * 0.12, 15, "#475569", "center", 700); },
      setRange(r) { if (r === M.rng) return; M.rng = r; face.redraw((c, W, H) => M.drawFace(c, W, H, r)); },
      upd(dt) { const k = 70, cd = 13; M.w += (k * (M.tgt - M.th) - cd * M.w) * dt; M.th += M.w * dt; if (Math.abs(M.tgt - M.th) < 1e-4 && Math.abs(M.w) < 1e-3) { M.th = M.tgt; M.w = 0; } piv.rotation.z = -(-0.85 + 1.7 * clamp(M.th, -0.03, 1.04)); } };
    M.setRange(unit === "A" ? 3 : 15); return M;
  };
  const AM = meter(-1.8, "Амперметр (0–0.6 / 0–3 А, дотоод эсэргүүцэл 0.05 Ом)", "A"), VM = meter(1.6, "Вольтметр (0–3 / 0–15 В, дотоод эсэргүүцэл 10 кОм)", "V");
  const lblW = X.label("", [0, 2.2, 2.75], { cls: "hot" }); lblW.show(false);
  // гүйдлийн цэгүүд (InstancedMesh, кадр бүр зөвхөн матриц)
  const ND = 420, dotM = new T.MeshBasicMaterial({ color: X.col("#facc15"), toneMapped: false }), dots = new T.InstancedMesh(new T.SphereGeometry(0.035, 8, 6), dotM, ND); dots.frustumCulled = false; dots.count = 0; X.g.add(dots);
  const ov = X.overlay({ title: "Амперметр ба вольтметрийн заалт", w: 296, h: 104 });
  const lead = []; // хэмжүүр, тэжээлийн утас (шинэ геометр — зөвхөн холболт өөрчлөгдөхөд)
  /* ---- хэлхээний граф ---- */
  let NP = [], ED = [], ELN = [], gapN = {}, net = null, warnA = "", warnV = "", dirty = true;
  const nd = (x, z, y = WY) => (NP.push([x, y, z]), NP.length - 1);
  const edge = (a, b, t, o = {}) => { const e = Object.assign({ a, b, t, path: [NP[a], NP[b]], I: 0, ph: 0, g: 0 }, o); ED.push(e); return e; };
  const wire = (a, b, m = wmB) => { seg(NP[a], NP[b], m); return edge(a, b, "w"); };
  function gap(name, a, b) { post(NP[a][0], NP[a][2]); post(NP[b][0], NP[b][2]); gapN[name] = [a, b]; }
  function branch(k, n0, Q, d, m) { // n0 → завсар (k) → элемент k → Q; d — нэгж вектор [dx, dz]
    const P0 = [NP[n0][0], NP[n0][2]], at = (s) => [P0[0] + d[0] * s, P0[1] + d[1] * s];
    const g1 = nd(...at(0.5)), e0 = nd(...at(0.85)), e1 = nd(...at(1.85)), n1 = nd(...Q);
    gap("b" + k, n0, g1); wire(g1, e0, m); ELN[k] = [e0, e1]; wire(e1, n1, m);
    const md = mods[k - 1], c = at(1.35); md.g.position.set(c[0], BY, c[1]); md.g.rotation.y = d[0] ? (d[0] > 0 ? 0 : Math.PI) : (d[1] > 0 ? -Math.PI / 2 : Math.PI / 2); md.g.visible = true;
    return n1;
  }
  const link = (a, b) => { const j = new T.Mesh(jGeo, jM), pa = NP[a], pb = NP[b], l = Math.hypot(pb[0] - pa[0], pb[2] - pa[2]); j.position.set((pa[0] + pb[0]) / 2, PY + 0.06, (pa[2] + pb[2]) / 2); j.scale.x = l + 0.12; j.rotation.y = -Math.atan2(pb[2] - pa[2], pb[0] - pa[0]); wg.add(j); return edge(a, b, "w", { path: [[pa[0], PY + 0.08, pa[2]], [pb[0], PY + 0.08, pb[2]]] }); };
  // sag < 0 — самбар дээгүүр нум үүсгэн өргөгдсөн утас (вольтметрийн утас); sag > 0 — самбар дээр унжиж хэвтсэн утас
  function cablePts(a, b, sag = 0.45) { const m = [(a[0] + b[0]) / 2, sag < 0 ? lerp(a[1], b[1], 0.5) - sag : Math.max(0.26, Math.min(a[1], b[1]) - sag), (a[2] + b[2]) / 2]; const q = (p, t) => [lerp(p[0], m[0], 0.5), Math.max(0.26, lerp(p[1], m[1], t)), lerp(p[2], m[2], 0.5)];
    return new T.CatmullRomCurve3([a, q(a, 0.7), m, q(b, 0.7), b].map((p) => new T.Vector3(...p))).getPoints(18).map((v) => [v.x, v.y, v.z]); }
  function addTube(pts, c, r = 0.03) { const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), 30, r, 6, false), X.mat(c, { r: 0.45 })); X.g.add(tube); lead.push(tube); return pts; }
  const top = (n) => [NP[n][0], PY + 0.04, NP[n][2]];
  function meterIn(a, b, M, t) { const p1 = addTube(cablePts(M.pos, top(a)), "#dc2626"), p2 = addTube(cablePts(M.neg, top(b)), "#1f2937"); const m = nd(M.pos[0], M.pos[2], M.pos[1]), m2 = nd(M.neg[0], M.neg[2], M.neg[1]); edge(a, m, "w", { path: p1.slice().reverse() }); edge(m, m2, t, { path: null }); edge(m2, b, "w", { path: p2 }); }
  function build() {
    wg.clear(); lead.forEach((t) => { X.g.remove(t); t.geometry.dispose(); }); lead.length = 0;
    NP = []; ED = []; ELN = []; gapN = {}; mods.forEach((m) => (m.g.visible = false));
    const topo = X.p.topo, ne = nEl(); let amm = X.p.amm, vm = X.p.vm; warnA = warnV = "";
    if (amm === "b3" && ne < 3) amm = "main"; if (vm === "e3" && ne < 3) vm = "src";
    const sP = nd(SP[0], SP[2], SP[1]), sN = nd(SN[0], SN[2], SN[1]);
    const A = nd(-3.6, -2.2), B = nd(-3.6, 1.4); post(-3.6, -2.2, wmP); post(-3.6, 1.4, wmN);
    edge(sP, A, "w", { path: addTube(cablePts(SP, top(A), 0.3), "#dc2626", 0.035) }); edge(B, sN, "w", { path: addTube(cablePts(SN, top(B), 0.3), "#1f2937", 0.035).slice().reverse() });
    const S = nd(-2.6, -2.2); if (X.p.sw) edge(A, S, "w", { path: [[-3.52, PY + 0.06, -2.2], [-2.68, PY + 0.06, -2.2]] }); else edge(A, S, "open", { path: null });
    const g1a = nd(-2.0, -2.2), g1b = nd(-1.4, -2.2), gva = nd(-1.0, -2.2), gvb = nd(-0.4, -2.2), N0 = nd(-0.2, -2.2);
    wire(S, g1a, wmP); gap("main", g1a, g1b); wire(g1b, gva, wmP); gap("ser", gva, gvb); wire(gvb, N0, wmP);
    if (topo === "s2" || topo === "s3") {
      const b1 = branch(1, N0, [2.4, -2.2], [1, 0], wmB), c1 = nd(4.2, -2.2); wire(b1, c1, wmB);
      const q2 = branch(2, c1, [4.2, 1.4], [0, 1], wmY);
      if (topo === "s2") wire(q2, B, wmN); else { const q3 = branch(3, q2, [1.0, 1.4], [-1, 0], wmY); wire(q3, B, wmN); }
    } else {
      const xs = topo === "p2" ? [1.2, 3.4] : topo === "p3" ? [0.6, 2.2, 3.8] : [2.8, 4.2]; let prevT = topo === "mix" ? branch(1, N0, [2.4, -2.2], [1, 0], wmB) : N0, prevB = B;
      xs.forEach((x, i) => { const t = nd(x, -2.2); wire(prevT, t, topo === "mix" ? wmB : wmP); const q = branch(topo === "mix" ? i + 2 : i + 1, t, [x, 1.4], [0, 1], i % 2 ? wmY : wmB); wire(q, prevB, wmN); prevT = t; prevB = q; });
    }
    for (let k = 1; k <= ne; k++) { const [a, b] = ELN[k], v = X.p["e" + k]; edge(a, b, "el", { k, R: v === "L" ? RH : +v, bulb: v === "L", path: null }); }
    for (const [name, [a, b]] of Object.entries(gapN)) { if (amm === name) meterIn(a, b, AM, "amm"); else if (vm === "ser" && name === "ser") meterIn(a, b, VM, "vm"); else link(a, b); }
    if (amm === "par1") { const [a, b] = ELN[1]; addTube(cablePts(AM.pos, top(a)), "#dc2626"); addTube(cablePts(AM.neg, top(b)), "#1f2937"); edge(a, b, "amm", { path: null });
      warnA = "Амперметрийг 1-р элементтэй ЗЭРЭГЦЭЭ холбосон! Түүний эсэргүүцэл маш бага (0.05 Ом) тул элементийг богино холбож, бараг бүх гүйдэл амперметрээр гүйнэ. Амперметрийг ҮРГЭЛЖ цуваа холбоно."; }
    if (vm !== "ser") { let a, b; if (vm === "src") { a = A; b = B; } else [a, b] = ELN[+vm.slice(1)]; addTube(cablePts(VM.pos, top(a), -0.42), "#dc2626", 0.02); addTube(cablePts(VM.neg, top(b), -0.42), "#1f2937", 0.02); edge(a, b, "vm", { path: null }); }
    else warnV = "Вольтметрийг хэлхээнд ЦУВАА холбосон! Дотоод эсэргүүцэл нь их (10 кОм) тул гүйдэл бараг гүйхгүй, чийдэн асахгүй; вольтметр тэжээлийн хүчдэлийг л заана. Вольтметрийг элементтэй ЗЭРЭГЦЭЭ холбоно.";
    net = { sP, sN, A, B, amm, vm };
    ED.forEach((e) => { if (!e.path) return; let L0 = 0; e.cum = [0]; for (let i = 1; i < e.path.length; i++) { const p = e.path[i - 1], q = e.path[i]; L0 += Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); e.cum.push(L0); } e.len = L0; });
    solve(); dirty = false;
  }
  /* ---- тооцоо (зангилааны потенциалын арга; чийдэнгийн эсэргүүцэл халалтаас хамаарна; тэжээл гүйдлийг 3 А-р хязгаарлана) ---- */
  let Ueff = 6, Isrc = 0, limit = false, Vn = null;
  const meas = { I: 0, U: 0, el: [] }; let warn = [], ovKey = "", data = [], series = null, rngNote = false;
  function solveOnce(U) {
    const n = NP.length, sN = net.sN, gi = (i) => (i === sN ? -1 : i < sN ? i : i - 1), m = n - 1, A = new Float64Array(m * m), b = new Float64Array(m);
    const stamp = (a, c, gg) => { const i = gi(a), j = gi(c); if (i >= 0) A[i * m + i] += gg; if (j >= 0) A[j * m + j] += gg; if (i >= 0 && j >= 0) { A[i * m + j] -= gg; A[j * m + i] -= gg; } };
    for (let i = 0; i < m; i++) A[i * m + i] += 1e-9;
    for (const e of ED) { e.g = e.t === "w" ? 500 : e.t === "open" ? 1e-9 : e.t === "amm" ? 1 / RA : e.t === "vm" ? 1 / RV : 1 / e.R; stamp(e.a, e.b, e.g); }
    stamp(net.sP, sN, 1 / RIN); b[gi(net.sP)] += U / RIN;
    const x = gaussSolve(A, b, m), V = new Float64Array(n); for (let i = 0; i < n; i++) V[i] = i === sN ? 0 : x[gi(i)];
    return V;
  }
  function solve() {
    const U = X.p.U, bulbs = ED.filter((e) => e.bulb); let Ue = U; bulbs.forEach((e) => (e.R = RH));
    for (let it = 0; it < 50; it++) {
      Vn = solveOnce(Ue); const Is = (Ue - (Vn[net.sP] - Vn[net.sN])) / RIN;
      let ch = 0; bulbs.forEach((e) => { const v = Math.abs(Vn[e.a] - Vn[e.b]), Rn = Math.max(RCOLD, RH * Math.pow(v / UN, 0.42)); ch = Math.max(ch, Math.abs(Rn - e.R) / e.R); e.R = lerp(e.R, Rn, 0.6); });
      const Un = Is > 1e-9 ? Math.min(U, Ue * ILIM / Is) : U, du = Math.abs(Un - Ue); Ue = lerp(Ue, Un, 0.7);
      if (ch < 1e-5 && du < 1e-6 && it > 2) break;
    }
    Vn = solveOnce(Ue); Ueff = Ue; Isrc = (Ue - (Vn[net.sP] - Vn[net.sN])) / RIN; limit = Ue < U - 0.01;
    for (const e of ED) e.I = (Vn[e.a] - Vn[e.b]) * e.g;
    const ea = ED.find((e) => e.t === "amm"), ev = ED.find((e) => e.t === "vm");
    meas.I = ea ? ea.I : 0; meas.U = ev ? Vn[ev.a] - Vn[ev.b] : 0;
    meas.el = [0, 1, 2, 3].map((k) => { const e = ED.find((q) => q.t === "el" && q.k === k); return e ? { U: Vn[e.a] - Vn[e.b], I: e.I, R: e.R, P: e.I * e.I * e.R, bulb: e.bulb } : null; });
    const ar = Math.abs(meas.I) <= 0.6 ? 0.6 : 3, vr = Math.abs(meas.U) <= 3 ? 3 : 15;
    if (rngNote && !series && (ar !== AM.rng || vr !== VM.rng)) X.note((ar !== AM.rng ? `Амперметрийн хязгаар 0–${ar} А` : `Вольтметрийн хязгаар 0–${vr} В`) + " болж солигдлоо — шинэ хуваариар уншина");
    AM.setRange(ar); VM.setRange(vr);
    AM.tgt = clamp(meas.I / ar, -0.03, 1.04); VM.tgt = clamp(meas.U / vr, -0.03, 1.04); AM.over = Math.abs(meas.I) > ar * 1.0001; ovKey = "";
    const sv = [Ueff.toFixed(1) + " В", Math.max(0, Isrc).toFixed(2) + " А" + (limit ? "  CC" : "")];
    psu.scr.set((c, W, H) => { txt(c, sv[0], W * 0.06, H * 0.3, H * 0.36, "#7dffb2", "left", 700, MONO); txt(c, sv[1], W * 0.06, H * 0.74, H * 0.3, limit ? "#f87171" : "#7dffb2", "left", 700, MONO); });
    mods.forEach((md, i) => { const el = meas.el[i + 1]; if (!el) { md.lbl.show(false); md.tb = 0; return; } const v = X.p["e" + (i + 1)]; md.res.visible = v !== "L"; md.bulb.visible = v === "L";
      if (v !== "L") { const ds = String(v), mul = ds.length - 2; [ds[0], ds[1] || "0", String(Math.max(0, mul))].forEach((dd, j) => md.bands[j].color.copy(X.col(BC[+dd]))); md.heatM.emissiveIntensity = clamp((el.P - 3) / 6, 0, 0.9); }
      md.tb = v === "L" ? clamp(el.P / PN, 0, 1.6) : 0; md.lbl.show(true); md.lbl.pos = [md.g.position.x, 0.62, md.g.position.z]; md.lbl.set(v === "L" ? `Л${"₁₂₃"[i]} (чийдэн)` : `R${"₁₂₃"[i]} = ${v} Ом`); });
    const els = meas.el.filter(Boolean);
    warn = [warnA, warnV, limit ? "Тэжээлийн блок гүйдлийг 3 А-р хязгаарлаж байна (CC) — хүчдэлийг бууруул эсвэл холболтоо шалга." : "", AM.over && !warnA ? "Амперметрийн хязгаар хэтэрлээ!" : "",
      els.some((e) => !e.bulb && e.P > 4) ? "Резистор хэт халж байна (P > 4 Вт) — хүчдэлийг бууруулна уу." : "", els.some((e) => e.bulb && e.P > PN * 1.35) ? "Чийдэнгийн хүчдэл нэрлэсэн 6.3 В-оос их — чийдэн шатаж болзошгүй!" : ""].filter(Boolean);
    lblW.show(!!warn.length); if (warn.length) lblW.set(warn[0].split("!")[0].split(" — ")[0].slice(0, 64) + (warn[0].includes("!") ? "!" : ""));
  }
  const onP = (k) => { dirty = true; if (k === "sw") X.step(X.p.sw ? 1 : 0); };
  function drawOv() {
    const k = AM.th.toFixed(4) + VM.th.toFixed(4) + AM.rng + VM.rng; if (k === ovKey) return; ovKey = k;
    const c = ov.ctx; c.fillStyle = "#0b1020"; c.fillRect(0, 0, ov.W, ov.H);
    [[AM, 4], [VM, 152]].forEach(([M, x0]) => { c.save(); c.translate(x0, 4); c.scale(0.44, 0.44); M.drawFace(c, 320, 220, M.rng); const cx = 160, cy = 198, a = -Math.PI / 2 - 0.85 + 1.7 * clamp(M.th, -0.03, 1.04);
      c.strokeStyle = "#111827"; c.lineWidth = 3.5; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * 146, cy + Math.sin(a) * 146); c.stroke(); c.fillStyle = "#111827"; c.beginPath(); c.arc(cx, cy, 9, 0, TAU); c.fill(); c.restore(); });
  }
  const PL = { main: "Гол хэлхээ", b1: "1-р элементтэй цуваа", b2: "2-р элементтэй цуваа", b3: "3-р элементтэй цуваа", par1: "1-р элементтэй зэрэгцээ (буруу)", src: "Тэжээл", e1: "1-р элемент", e2: "2-р элемент", e3: "3-р элемент", ser: "Цуваа (буруу)" };
  const cfgKey = () => [X.p.topo, X.p.U, X.p.e1, X.p.e2, X.p.e3].join("|");
  const rdI = () => { const r = AM.rng / 30; return Math.round((meas.I + X.noise(r * 0.08)) / (r / 4)) * (r / 4); }, rdU = () => { const r = VM.rng / 30; return Math.round((meas.U + X.noise(r * 0.08)) / (r / 4)) * (r / 4); };
  function rec(quiet) {
    if (dirty) build();
    if (Math.abs(AM.th - AM.tgt) > 0.01 || Math.abs(VM.th - VM.tgt) > 0.01) { if (!quiet) X.note("Зүү тогтворжихыг хүлээнэ үү", true); return false; }
    if (!X.p.sw) { if (!quiet) X.note("Түлхүүр нээлттэй — хэлхээнд гүйдэл алга. Эхлээд түлхүүрийг хаана уу", true); return false; }
    const I = Math.max(0, rdI()), U = Math.max(0, rdU()), ap = net.amm, vp = net.vm, same = (ap === "main" && vp === "src") || (ap[0] === "b" && vp === "e" + ap[1]);
    data.push({ key: cfgKey(), topo: X.p.topo, U0: X.p.U, ap, vp, I, U, same, el: [X.p.e1, X.p.e2, X.p.e3] });
    X.row([TS[X.p.topo], X.p.U.toFixed(1), PL[ap], I.toFixed(3), PL[vp], U.toFixed(2), same && I > 1e-3 ? (U / I).toFixed(1) : "—"]);
    X.step(3); replot(); analyze(); return true;
  }
  const replot = () => { [["main", "src"], ["b1", "e1"], ["b2", "e2"], ["b3", "e3"]].forEach(([a, v], i) => X.plotSet(i, data.filter((d) => d.ap === a && d.vp === v && d.I > 0).map((d) => [d.I, d.U]).sort((p, q) => p[0] - q[0]))); };
  function analyze() {
    const k = cfgKey(), cur = data.filter((d) => d.key === k), get = (ap, vp) => { const r = cur.filter((d) => (ap ? d.ap === ap : true) && (vp ? d.vp === vp : true)); return r.length ? r[r.length - 1] : null; };
    const I0 = get("main"), U0 = get(null, "src"), Ib = [1, 2, 3].map((i) => get("b" + i)), Ue = [1, 2, 3].map((i) => get(null, "e" + i)), ne = nEl(), t = X.p.topo, out = [], f = (v, d = 2) => v.toFixed(d);
    if (t[0] === "s") { const is = [I0, ...Ib.slice(0, ne)].filter(Boolean).map((d) => d.I); if (is.length >= 2) out.push(`Цуваа хэлхээнд гүйдэл хаа сайгүй ижил: ${is.map((v) => f(v, 3)).join(" ≈ ")} А`);
      if (U0 && Ue.slice(0, ne).every(Boolean)) out.push(`U = ${f(U0.U)} В ≈ ${Ue.slice(0, ne).map((d) => f(d.U)).join(" + ")} = ${f(Ue.slice(0, ne).reduce((s, d) => s + d.U, 0))} В`); }
    else if (t[0] === "p") { if (I0 && Ib.slice(0, ne).every(Boolean)) out.push(`I = ${f(I0.I, 3)} А ≈ ${Ib.slice(0, ne).map((d) => f(d.I, 3)).join(" + ")} = ${f(Ib.slice(0, ne).reduce((s, d) => s + d.I, 0), 3)} А`);
      const us = [U0, ...Ue.slice(0, ne)].filter(Boolean).map((d) => d.U); if (us.length >= 2) out.push(`Зэрэгцээ салаануудын хүчдэл ижил: ${us.map((v) => f(v)).join(" ≈ ")} В`); }
    else { if (Ib[0] && Ib[1] && Ib[2]) out.push(`I₁ = ${f(Ib[0].I, 3)} А ≈ I₂ + I₃ = ${f(Ib[1].I + Ib[2].I, 3)} А`); if (U0 && Ue[0] && Ue[1]) out.push(`U = ${f(U0.U)} В ≈ U₁ + U₂ = ${f(Ue[0].U + Ue[1].U)} В`); if (Ue[1] && Ue[2]) out.push(`U₂ = U₃: ${f(Ue[1].U)} ≈ ${f(Ue[2].U)} В`); }
    const tot = cur.filter((d) => d.ap === "main" && d.vp === "src" && d.I > 1e-3).pop();
    if (tot) { const rs = [1, 2, 3].slice(0, ne).map((i) => X.p["e" + i]), hasL = rs.includes("L");
      const th = hasL ? null : t[0] === "s" ? rs.reduce((s, r) => s + +r, 0) : t[0] === "p" ? 1 / rs.reduce((s, r) => s + 1 / +r, 0) : +rs[0] + 1 / (1 / +rs[1] + 1 / +rs[2]);
      out.push(`Эквивалент эсэргүүцэл R = U/I = <b>${f(tot.U / tot.I, 1)} Ом</b>` + (th ? ` (онол: ${f(th, 1)} Ом${t[0] === "s" ? " = R₁ + R₂" + (ne > 2 ? " + R₃" : "") : t[0] === "p" ? "; 1/R = 1/R₁ + 1/R₂" + (ne > 2 ? " + 1/R₃" : "") : " = R₁ + R₂R₃/(R₂ + R₃)"})` : " (чийдэнгийн эсэргүүцэл хүчдэлээс хамаарч өөрчлөгддөг)")); }
    const oh = [1, 2, 3].map((i) => { const r = data.filter((d) => d.ap === "b" + i && d.vp === "e" + i && d.I > 1e-3 && d.el[i - 1] === X.p["e" + i]); if (r.length < 2 || new Set(r.map((d) => d.U0)).size < 2) return "";
      const q = r.map((d) => d.U / d.I); return X.p["e" + i] === "L" ? `Л${"₁₂₃"[i - 1]}: U/I = ${f(Math.min(...q), 1)}…${f(Math.max(...q), 1)} Ом — гүйдэл ихсэхэд эсэргүүцэл өсдөг (улайсах утас халдаг)` : `R${"₁₂₃"[i - 1]}: U/I = ${f(mean(q), 1)} Ом — тогтмол (Омын хууль)`; }).filter(Boolean);
    if (oh.length) { out.push(oh.join("; ")); X.step(5); }
    if (out.length) { X.result(out.join(". ") + "."); X.step(4); }
  }
  const tk = every(20);
  return {
    title: "Цахилгаан хэлхээ: цуваа ба зэрэгцээ холболт",
    goal: "Угсралтын самбар дээр резистор, чийдэнгээр цуваа, зэрэгцээ, холимог хэлхээ угсарч амперметр, вольтметрээр хэмжих; цуваа холболтод I = I₁ = I₂, U = U₁ + U₂, зэрэгцээ холболтод U = U₁ = U₂, I = I₁ + I₂ болохыг шалгаж, эквивалент эсэргүүцэл ба Омын хуулийг баталгаажуулах.",
    kit: ["Тогтмол гүйдлийн тэжээлийн блок 0–12 В (3 А хязгаартай)", "Түлхүүр (хутган унтраалга)", "Резистор 10, 15, 20, 30, 47, 100 Ом", "Чийдэн 6.3 В; 0.3 А (3 ш)", "Амперметр 0–0.6 / 0–3 А (хязгаар автоматаар солигдоно)", "Вольтметр 0–3 / 0–15 В (хязгаар автоматаар солигдоно)", "Холбох утас, богино холбогч (гүүр), угсралтын самбар"],
    theory: "<p><b>Омын хууль:</b> I = U / R. Амперметрийг хэмжих хэсэгтэй <b>цуваа</b>, вольтметрийг <b>зэрэгцээ</b> холбоно.</p><p><b>Цуваа холболт:</b> I = I₁ = I₂ = …; U = U₁ + U₂ + …; R = R₁ + R₂ + …</p><p><b>Зэрэгцээ холболт:</b> U = U₁ = U₂ = …; I = I₁ + I₂ + …; 1/R = 1/R₁ + 1/R₂ + …</p><p>Чийдэнгийн улайсах утас халахад эсэргүүцэл нь ихэсдэг (хүйтэн үедээ ≈ 2 Ом, 6.3 В-д ≈ 21 Ом) тул түүний U(I) график шулуун биш. Чадал P = U·I — чийдэн их чадалд илүү тод гэрэлтэнэ.</p>",
    safety: "Хэлхээг түлхүүр нээлттэй үед угсарч, багшаар шалгуулсны дараа л хаана. Амперметрийг хэзээ ч тэжээлд шууд эсвэл элементтэй зэрэгцээ холбохгүй — богино холболт үүснэ. Хэмжүүрийн хязгаарыг хэтрүүлэхгүй. Резистор, чийдэн халдаг — гараар бүү барь.",
    steps: ["Хэлхээний төрөл, элементүүд, тэжээлийн хүчдэлийг сонгоно", "Түлхүүрийг хааж гүйдлийг гүйлгэнэ (чийдэн асна)", "Амперметрийг гол хэлхээнд эсвэл аль нэг элементтэй цуваа, вольтметрийг тэжээл эсвэл элементтэй зэрэгцээ холбоно", "Байрлал бүрт «Бүртгэх» (эсвэл «Бүх цэгт хэмжих»)", "Цуваа/зэрэгцээ холболтын дүрмийг хэмжилтээр шалгана", "Хүчдэлийг өөрчилж U(I) графикаас эсэргүүцлийг олно (Омын хууль)"],
    params: [{ k: "topo", n: "Хэлхээ", opts: Object.entries(TOPO), v: "s2" }, { k: "U", n: "Тэжээлийн хүчдэл U₀", u: "В", min: 1.5, max: 12, step: 0.5, v: 6 },
      { k: "e1", n: "1-р элемент", opts: EOPT, v: "10" }, { k: "e2", n: "2-р элемент", opts: EOPT, v: "L" }, { k: "e3", n: "3-р элемент", opts: EOPT, v: "20" },
      { k: "amm", n: "Амперметр", opts: AOPT, v: "main" }, { k: "vm", n: "Вольтметр", opts: VOPT, v: "src" },
      { k: "sw", n: "Түлхүүр хаалттай", bool: true, v: true }, { k: "dots", n: "Гүйдлийн чиглэл (+ → −) харуулах", bool: true, v: true }],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "all", n: "Бүх цэгт хэмжих", icon: "check" }, { k: "ser", n: "U цуврал: 2…12 В", icon: "timer" }],
    chart: { x: "Гүйдэл I, А", y: "Хүчдэл U, В", type: "both", series: [{ n: "Нийт хэлхээ" }, { n: "1-р элемент" }, { n: "2-р элемент" }, { n: "3-р элемент" }] },
    cols: ["Хэлхээ", "U₀, В", "Амперметр", "I, А", "Вольтметр", "U, В", "U/I, Ом"],
    view: { pos: [-1.0, 9.2, 11.6], target: [-0.9, 0.3, 0.1] },
    reset() { data = []; series = null; rngNote = false; X.plotClear(); X.result(null); build(); rngNote = true; AM.th = AM.tgt; VM.th = VM.tgt; ovKey = ""; drawOv(); X.act("all", { disabled: false }); X.act("ser", { disabled: false, on: false }); X.step(0); if (X.p.sw) X.step(1); },
    onParam(k) { onP(k); if (k === "amm" || k === "vm") X.step(2); if ((k === "amm" && X.p.amm === "b3" || k === "vm" && X.p.vm === "e3") && nEl() < 3) X.note("Энэ хэлхээнд 3-р элемент алга — хэмжүүрийг гол хэлхээнд үлдээв", true); },
    onAction(k) {
      if (k === "rec") rec();
      else if (k === "all" || k === "ser") { if (!X.p.sw) { X.setParam("sw", true); onP("sw"); } const ne = nEl(), pl = [["main", "src"]]; for (let i = 1; i <= ne; i++) pl.push(["b" + i, "e" + i]);
        series = { pl, us: k === "ser" ? [2, 4, 6, 8, 10, 12] : [X.p.U], i: 0, j: 0, w: 0, go: false }; X.act("all", { disabled: true }); X.act("ser", { disabled: true, on: k === "ser" }); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (series) { const S = series;
        if (!S.go) { if (S.j >= S.us.length) { series = null; X.act("all", { disabled: false }); X.act("ser", { disabled: false, on: false }); }
          else { const [a, v] = S.pl[S.i]; X.setParam("U", S.us[S.j]); X.setParam("amm", a); X.setParam("vm", v); dirty = true; S.go = true; S.w = 0; } }
        else if (((S.w += dt) > 0.3 && rec(true)) || S.w > 4) { S.go = false; if (++S.i >= S.pl.length) { S.i = 0; S.j++; } }
      }
      if (dirty) build();
      blade.rotation.z = lerp(blade.rotation.z, X.p.sw ? 0 : 0.75, 1 - Math.exp(-dt * 12));
      AM.upd(dt); VM.upd(dt);
      mods.forEach((m) => { if (!m.bulb.visible) return; m.glow = lerp(m.glow, m.tb, 1 - Math.exp(-dt * 8)); const b = m.glow, c = clamp(b, 0, 1); m.filM.emissiveIntensity = b * 3; m.filM.emissive.setRGB(1, lerp(0.35, 0.85, c), lerp(0.05, 0.55, c)); m.glowM.opacity = clamp(b, 0, 1.3) * 0.5; });
      let n = 0;
      if (X.p.dots) for (const e of ED) { if (!e.path || !e.len || Math.abs(e.I) < 2e-3) continue; const v = clamp(e.I * 2.2, -2.4, 2.4); e.ph = (e.ph + v * dt) % 0.3; if (e.ph < 0) e.ph += 0.3;
        for (let s = e.ph; s < e.len && n < ND; s += 0.3) { let i = 1; while (i < e.cum.length - 1 && e.cum[i] < s) i++; const p = e.path[i - 1], q = e.path[i], f = (s - e.cum[i - 1]) / Math.max(1e-6, e.cum[i] - e.cum[i - 1]);
          m4.makeTranslation(lerp(p[0], q[0], f), lerp(p[1], q[1], f) + 0.03, lerp(p[2], q[2], f)); dots.setMatrixAt(n++, m4); } }
      dots.count = n; dots.instanceMatrix.needsUpdate = true;
      if (tk(dt)) drawOv();
    },
    read: () => { const e = meas.el; return [["Амперметр", AM.over ? "хэт их" : Math.max(0, meas.I).toFixed(3), "А"], ["Вольтметр", Math.max(0, meas.U).toFixed(2), "В"], ["Тэжээлийн гүйдэл", Math.max(0, Isrc).toFixed(3), "А"],
      ...[1, 2, 3].filter((k) => e[k]).map((k) => [`${e[k].bulb ? "Л" : "R"}${"₁₂₃"[k - 1]}: U; I; P`, `${Math.abs(e[k].U).toFixed(2)} В; ${Math.abs(e[k].I).toFixed(3)} А; ${e[k].P.toFixed(2)} Вт`]), ["Анхааруулга", warn.length ? warn[0] : "—"]]; },
    busy: () => !!series || Math.abs(AM.th - AM.tgt) > 0.005 || Math.abs(VM.th - VM.tgt) > 0.005,
    snap: () => ({ data: data.slice(-80) }),
    load(s) { if (!s) return; data = s.data || []; replot(); analyze(); },
    dispose() { lead.forEach((t) => t.geometry.dispose()); wireGeo.dispose(); postGeo.dispose(); capGeo.dispose(); jGeo.dispose(); },
  };
};

/* ======================= motor — тогтмол гүйдлийн хөдөлгүүр ======================= */
P.motor = (X, sub, K) => {
  // Ороомог: 7 см (тэнхлэгийн дагуу) × 8 см, тэнхлэгийн өндөр YC (дм). Цахилгаан: R = R0 + RT·N; k = N·B·S; үрэлт TC (Н·м), сэнсний ачаалал BV (Н·м·с)
  const T = X.T, YC = 0.75, W2 = 0.4, LZ = 0.35, AREA = 0.07 * 0.08, GAP = 5 * D2R, R0 = 2.0, RT = 0.04, TC = 1.0e-3, BV = 4e-4;
  const MAG = { w: ["Сул феррит соронз (B ≈ 0.05 Тл)", 0.05, "Сул феррит"], f: ["Феррит соронз (B ≈ 0.10 Тл)", 0.10, "Феррит"], nd: ["Неодим соронз (B ≈ 0.20 Тл)", 0.20, "Неодим"] };
  /* ---- 3D ---- */
  X.tag(X.add(X.rbox(4.2, 0.15, 2.8, 0.06, "#b98a55", { r: 0.8 }), 0, 0, 0.1), "Модон суурь");
  [-0.7, 0.62].forEach((z) => { X.add(X.box(0.14, YC - 0.03, 0.14, "#9a6b3c", { r: 0.7 }), 0, 0.15, z); const br = new T.Mesh(new T.TorusGeometry(0.05, 0.018, 8, 18), X.mat("#c9a23a", { m: 0.85, r: 0.3 })); X.add(br, 0, YC, z + (z > 0 ? -0.08 : 0.08)); });
  // соронз: N (улаан), S (цэнхэр)
  const magG = X.add(new T.Group()), mN = K.own("#dc2626", { r: 0.45 }), mS = K.own("#2563eb", { r: 0.45 });
  const blk = (m, lt) => { const g = new T.Group(); g.add(X.box(0.5, 1.2, 0.9, m)); const t = X.text(lt, { w: 0.34, size: 90, color: "#ffffff" }); t.rotation.x = -Math.PI / 2; t.position.y = 1.205; g.add(t); magG.add(g); return g; };
  const bN = blk(mN, "N"), bS = blk(mS, "S"); X.tag(magG, "Байнгын соронз (N — улаан, S — цэнхэр)");
  // ротор: тэнхлэг, ороомог, коллектор, сэнс
  const rotor = X.add(new T.Group(), 0, YC, 0);
  const ax = X.cyl(0.03, 0.03, 2.3, "#c7ccd4", { m: 0.9, r: 0.25 }); ax.rotation.x = Math.PI / 2; ax.position.z = -1.15; rotor.add(ax);
  const cuM = X.mat("#b8732e", { m: 0.75, r: 0.35 }), ub = new T.BoxGeometry(1, 1, 1);
  const sideA = new T.Mesh(ub, cuM), sideB = new T.Mesh(ub, cuM), endF = new T.Mesh(ub, cuM), endB = new T.Mesh(ub, cuM); rotor.add(sideA, sideB, endF, endB);
  const frame = X.box(0.82, 0.03, 0.06, "#e5e7eb", { r: 0.6 }); frame.position.set(0, -0.015, 0); rotor.add(frame);
  const comm = new T.Group(); rotor.add(comm);
  const halves = [0, 1].map((i) => { const g = new T.CylinderGeometry(0.1, 0.1, 0.22, 20, 1, false, Math.PI / 2 - (Math.PI - 2 * GAP) / 2 + i * Math.PI, Math.PI - 2 * GAP); const m = new T.Mesh(g, X.mat(i ? "#c2410c" : "#d97706", { m: 0.8, r: 0.3 })); m.rotation.x = Math.PI / 2; comm.add(m); return m; });
  const ins = X.cyl(0.085, 0.085, 0.24, "#3f3f46", { r: 0.7 }); ins.rotation.x = Math.PI / 2; ins.position.z = -0.12; comm.add(ins);
  const rings = [0.88, 1.02].map((z, i) => { const r = X.cyl(0.1, 0.1, 0.08, i ? "#c2410c" : "#d97706", { m: 0.8, r: 0.3 }); r.rotation.x = Math.PI / 2; r.position.z = z - 0.95 - 0.04; comm.add(r); return r; });
  const lA = X.cyl(0.008, 0.008, 0.5, "#b8732e", { m: 0.7 }), lB = lA.clone(); [lA, lB].forEach((l, i) => { l.rotation.x = Math.PI / 2; l.position.set(i ? -0.05 : 0.05, 0.02, 0.35); rotor.add(l); });
  const fan = new T.Group(); fan.position.z = -1.05; rotor.add(fan); [0, 1].forEach((i) => { const b = X.box(0.5, 0.02, 0.1, "#94a3b8", { r: 0.5 }); b.rotation.set(0.35, 0, i * Math.PI); b.position.x = i ? -0.25 : 0.25; b.position.y = -0.01; fan.add(b); });
  X.tag(rotor, "Ротор (якорь): тэнхлэг дээрх ороомог, ар талд нь ачааллын сэнс");
  // сойз (2 ш)
  const brG = X.add(new T.Group()); const brushes = [-1, 1].map((s) => { const g = new T.Group(); brG.add(g); g.add(X.box(0.1, 0.42, 0.1, "#1f2937", { r: 0.5 })); g.position.set(s * 0.5, 0.15, 0.95);
    const st = X.box(0.42, 0.016, 0.07, "#d4a017", { m: 0.85, r: 0.3 }); const dx = -s * (0.5 - 0.105), dy = YC - 0.15 - 0.4, L0 = Math.hypot(dx, dy); st.scale.x = L0 / 0.42; st.position.set(dx / 2, 0.4 + dy / 2, 0); st.rotation.z = Math.atan2(dy, dx); g.add(st); return g; });
  X.tag(brG, "Сойз (графит эсвэл зэс ялтас) — коллекторт шүргэж гүйдэл дамжуулна");
  // тэжээл, түлхүүр, тахометр
  const psu = X.device({ w: 1.5, h: 0.9, d: 1.0, color: "#dfe5ec", label: "0–6 В", screen: { w: 1.1, h: 0.32, y: 0.64, px: 256 } }); X.add(psu.g, -3.3, 0, -0.5, 0.35); X.tag(psu.g, "Тогтмол гүйдлийн тэжээл 0–6 В");
  const ptP = K.terminal("#dc2626"), ptN = K.terminal("#111827"); ptP.rotation.x = ptN.rotation.x = Math.PI / 2; ptP.position.set(0.5, 0.22, 0.5); ptN.position.set(0.18, 0.22, 0.5); psu.g.add(ptP, ptN);
  const wpos = (o) => { o.updateWorldMatrix(true, false); const v = new T.Vector3(0, 0.14, 0); o.localToWorld(v); return [v.x, v.y, v.z]; };
  const swG = X.add(new T.Group(), -2.0, 0, 1.25); swG.add(X.rbox(0.8, 0.06, 0.34, 0.02, "#1f2937")); const blade = new T.Group(); blade.position.set(-0.28, 0.2, 0); swG.add(blade);
  [-0.28, 0.28].forEach((x) => { const b = X.box(0.06, 0.18, 0.12, "#b8bec7", { m: 0.85 }); b.position.set(x, 0.05, 0); swG.add(b); });
  const bl = X.box(0.6, 0.035, 0.045, "#d1d5db", { m: 0.9, r: 0.2 }); bl.position.set(0.3, -0.02, 0); blade.add(bl); const hd = X.cyl(0.04, 0.04, 0.16, "#111827"); hd.position.x = 0.58; blade.add(hd);
  X.tag(swG, "Түлхүүр — дарж нээх/хаах", () => { X.setParam("sw", !X.p.sw); settle = 0; });
  const tach = X.device({ w: 1.5, h: 0.95, d: 0.8, color: "#1f2937", label: "", screen: { w: 1.3, h: 0.6, y: 0.55, px: 320 } }); X.add(tach.g, -2.1, 0, -1.9, 0.3); X.tag(tach.g, "Оптик тахометр ба амперметр");
  const tachLaser = K.beam("#ff2a2a", { r: 0.006, op: 0.7 });
  const cables = []; let cabKey = "";
  function buildCables() {
    const k = X.p.pol + "|" + (stage >= 5) + "|" + X.p.comm; if (k === cabKey) return; cabKey = k; cables.forEach((c) => { X.g.remove(c); c.geometry.dispose(); }); cables.length = 0; if (stage < 5) return;
    const pP = wpos(ptP), pN = wpos(ptN), r = !!X.p.pol;
    // + (улаан): тэжээл → түлхүүр → зүүн сойз; − (хар): тэжээл → баруун сойз (урдуур тойрно) — утаслалт нь F, B, I сумтай (зүүн гарын дүрэм) тохирно
    cables.push(K.cable(r ? pN : pP, [-2.3, 0.15, 1.25], "#dc2626", { sag: 0.2, lo: 0.04 }), K.cable([-1.7, 0.15, 1.25], [-0.5, 0.57, brushes[0].position.z], "#dc2626", { sag: 0.3, lo: 0.19 }), K.cable(r ? pP : pN, [0.5, 0.57, brushes[1].position.z], "#1f2937", { sag: 0.4, lo: 0.19, dz: 1.15 }));
  }
  [psu, tach].forEach((d) => d.scr.set(""));
  // зүүн гарын дүрмийн сумнууд
  const arI = [K.arrow("#dc2626", { r: 0.022 }), K.arrow("#dc2626", { r: 0.022 })], arF = [K.arrow("#16a34a", { r: 0.028 }), K.arrow("#16a34a", { r: 0.028 })], arB = K.arrow("#2563eb", { r: 0.03 });
  const lF = X.label("F", arF[0].g, { cls: "hot" }), lI = X.label("I", arI[0].g), lB2 = X.label("B", arB.g);
  const lblDir = X.label("", [0, 1.95, 0], { cls: "big" });
  /* ---- угсралт ---- */
  const PARTS = [
    { n: "Байнгын соронз", g: magG, rest: [3.4, 0, -1.4, 0], txt: "Хоёр соронзыг N ба S туйлаар нь эсрэгцүүлэн тавив — тэдгээрийн хооронд жигд соронзон орон (B) үүснэ." },
    { n: "Ротор (тэнхлэгтэй ороомог)", g: rotor, rest: [3.5, 0.07, 1.3, 0], txt: "Тэнхлэг дээрх тэгш өнцөгт ороомгийг холхивчид суулгав. Гүйдэлтэй дамжуулагчид соронзон орны зүгээс хүч (F) үйлчилнэ." },
    { n: "Коллектор", g: comm, rest: null, txt: "Коллектор — хоёр хагас цагираг. Ороомог хагас эргэх бүрт гүйдлийн чиглэлийг сольж, эргүүлэх момент нэг чиглэлд байхыг хангана." },
    { n: "Сойз", g: brG, rest: [1.6, -0.15, 2.0, 0], txt: "Хоёр сойз коллекторт шүргэж, гүйдлийг эргэлдэж буй ороомогт дамжуулна." },
    { n: "Тэжээл ба утас", g: null, rest: null, txt: "Тэжээл, түлхүүр, сойзыг утсаар холбов. Түлхүүрийг хаахад хөдөлгүүр эргэнэ." },
  ];
  let stage = 0, anim = null;
  const ease = (t) => t * t * (3 - 2 * t);
  function placeParts() {
    PARTS.forEach((p, i) => { if (!p.g) return; const on = stage > i, a = anim && anim.i === i ? ease(anim.t) : on ? 1 : 0;
      if (p.g === comm) { comm.position.z = lerp(2.15, 0.95, a); comm.visible = stage >= 3 || !!(anim && anim.i === 2); return; }
      const m = p.g === rotor ? [0, YC, 0] : [0, 0, 0], r = p.rest, lift = Math.sin(a * Math.PI) * 0.9;
      p.g.position.set(lerp(r[0], m[0], a), lerp(r[1], m[1], a) + lift, lerp(r[2], m[2], a)); if (p.g === rotor) rotor.rotation.z = lerp(0, al, a); });
  }
  function next(all) {
    if (anim) { anim.t = 1; stage = anim.i + 1; anim = null; }
    if (all) { stage = 5; X.note("Хөдөлгүүр бүрэн угсрагдлаа"); }
    else if (stage < 5) { anim = { i: stage, t: 0 }; X.note(PARTS[stage].n + ": " + PARTS[stage].txt); }
    else X.note("Бүх хэсэг угсрагдсан. Түлхүүрийг хааж туршина уу");
    placeParts(); buildCables(); if (stage >= 5) X.step(0);
  }
  /* ---- физик ---- */
  let al = 0.6, om = 0, rpmE = 0, iE = 0, iInst = 0, settle = 0, data = [], combos = [], series = null, lastStuck = 0, push = 0;
  const N = () => +X.p.N, Bv = () => MAG[X.p.mag][1], Rr = () => R0 + RT * N(), kk = () => N() * Bv() * AREA, J = () => 6e-5 + 2e-7 * N();
  const pS = () => (X.p.pol ? -1 : 1), mS2 = () => (X.p.mrev ? -1 : 1), running = () => stage >= 5 && !anim && X.p.sw;
  function sgnC(a) { const c = Math.cos(a); if (X.p.comm === "slip") return 1; return Math.abs(c) < Math.sin(GAP) ? 0 : Math.sign(c); }
  function step(h) {
    const ks = kk() * mS2(), c = Math.cos(al), s = sgnC(al), U = running() ? X.p.U * pS() : 0, R = Rr();
    const ic = s ? (s * U - ks * om * c) / R : 0; iInst = Math.abs(ic);
    if (push) { om += push; push = 0; } let tq = ks * ic * c - BV * om * (1 + Math.abs(om) / 400);
    if (Math.abs(om) < 1e-3) { if (Math.abs(tq) <= TC * 1.3) { om = 0; return; } tq -= Math.sign(tq) * TC; } else tq -= Math.sign(om) * TC;
    const om1 = om + tq / J() * h; if (om !== 0 && Math.sign(om1) !== Math.sign(om) && Math.abs(om1) < 0.5) om = 0; else om = om1;
    al += om * h; if (al > TAU) al -= TAU; else if (al < 0) al += TAU;
  }
  function setMag() {
    const b = MAG[X.p.mag][1], nd = X.p.mag === "nd"; [mN, mS].forEach((m) => { m.metalness = nd ? 0.7 : 0.1; m.roughness = nd ? 0.25 : 0.55; });
    mN.color.copy(X.col(b < 0.08 ? "#f87171" : "#dc2626")); mS.color.copy(X.col(b < 0.08 ? "#60a5fa" : "#2563eb"));
    bN.position.x = X.p.mrev ? 0.85 : -0.85; bS.position.x = X.p.mrev ? -0.85 : 0.85;
    const r = 0.016 + 0.00035 * N(); sideA.scale.set(2 * r, 2 * r, 2 * LZ + 2 * r); sideB.scale.copy(sideA.scale); sideA.position.set(W2, 0, 0); sideB.position.set(-W2, 0, 0);
    endF.scale.set(2 * W2 + 2 * r, 2 * r, 2 * r); endB.scale.copy(endF.scale); endF.position.set(0, 0, LZ); endB.position.set(0, 0, -LZ);
    const sl = X.p.comm === "slip"; halves.forEach((h) => (h.visible = !sl)); rings.forEach((r2) => (r2.visible = sl)); brushes[0].position.z = sl ? 0.88 : 0.95; brushes[1].position.z = sl ? 1.02 : 0.95;
    settle = 0;
  }
  const dirName = () => (Math.abs(om) < 0.3 ? "зогсож байна" : om > 0 ? "цагийн зүүний эсрэг ↺" : "цагийн зүүний дагуу ↻");
  const comboKey = () => X.p.N + "|" + X.p.mag + "|" + X.p.comm, comboName = (k) => { const [n, m, c] = k.split("|"); return `N = ${n}, ${MAG[m][2]}` + (c === "slip" ? ", цагираг" : ""); };
  function replot() { if (!combos.length) return; X.chartCfg({ series: combos.map((k) => ({ n: comboName(k) })) }); combos.forEach((k, i) => X.plotSet(i, data.filter((d) => d.k === k).map((d) => [d.U, d.rpm]).sort((a, b) => a[0] - b[0]))); }
  function analyze() {
    const k = comboKey(), ds = data.filter((d) => d.k === k), out = [];
    if (new Set(ds.map((d) => d.U)).size >= 3) { const pts = ds.filter((d) => d.rpm > 5).map((d) => [d.U, d.rpm]); const f = pts.length >= 2 ? X.linfit(pts) : null;
      if (f && f.a > 0) { out.push(`${comboName(k)}: эргэлтийн давтамж хүчдэлтэй бараг шугаман өснө — n ≈ ${f.a.toFixed(0)}·U ${f.b < 0 ? "−" : "+"} ${Math.abs(f.b).toFixed(0)} эрг/мин (R² = ${f.r2.toFixed(3)}); шулууныг n = 0 хүртэл сунгахад U₀ ≈ ${Math.max(0, -f.b / f.a).toFixed(2)} В — үрэлтийн моментыг давахад шаардагдах хүчдэл (бодит хөдөлгүүр «үхсэн цэг»-ийг давахын тулд үүнээс арай их хүчдэлд эргэж эхэлнэ)`); X.step(4); } }
    const U = X.p.U, same = combos.map((c) => data.filter((d) => d.k === c && d.U === U).pop()).filter(Boolean);
    if (same.length >= 2) { out.push(`U = ${U.toFixed(1)} В үед: ` + same.map((d) => `${comboName(d.k)} → ${d.rpm.toFixed(0)} эрг/мин`).join("; ") + ". Соронз хүчтэй, ороодос олон байх тусам эргүүлэх момент M = N·B·I·S их болж, хөдөлгүүр бага хүчдэлд эргэж эхэлдэг. Гэхдээ хурд дагаад хязгааргүй өсөхгүй: эргэж буй ороомогт гүйдлийг сааруулах эсрэг чиглэлтэй индукцийн ЦХХ (N·B·S ба эргэлтийн хурдтай пропорциональ) үүсдэг, мөн ороодос нэмэхэд утасны эсэргүүцэл өсдөг. Иймээс N ба B хоёулаа их үед хурд буурч ч болохыг хүснэгтээс харьцуулна уу"); X.step(5); }
    if (ds.some((d) => d.k.endsWith("slip"))) out.push("Коллекторгүй (бүтэн цагираг) үед гүйдлийн чиглэл солигдохгүй — ороомог тэнцвэрийн байрлалын орчим хэлбэлзэж зогсоно");
    if (out.length) X.result(out.join(". ") + ".");
  }
  function rec(quiet) {
    if (!running()) { if (!quiet) X.note(stage < 5 ? "Эхлээд хөдөлгүүрийг бүрэн угсарна уу" : "Түлхүүрийг хаана уу", true); return false; }
    if (settle < 1.5) { if (!quiet) X.note("Эргэлт тогтворжихыг хүлээнэ үү", true); return false; }
    const rpm = Math.max(0, rpmE * (1 + X.noise(0.008))), d = { k: comboKey(), U: X.p.U, rpm, I: iE, dir: dirName() }; data.push(d); if (!combos.includes(d.k)) combos.push(d.k);
    X.row([X.p.U.toFixed(1), String(N()), MAG[X.p.mag][2], X.p.comm === "slip" ? "Бүтэн цагираг" : "Коллектор", rpm < 3 ? "—" : dirName().split(" ↺")[0].split(" ↻")[0], iE.toFixed(3), rpm.toFixed(0)]);
    X.step(3); replot(); analyze(); return true;
  }
  const tk = every(10);
  let shownKey = "";
  function updArrows() {
    const show = !!X.p.arrows && stage >= 2 && !anim; const s = sgnC(al), c = Math.cos(al), sn = Math.sin(al), U = running() ? X.p.U * pS() : 0, ic = s ? (s * U - kk() * mS2() * om * c) / Rr() : 0;
    const on = show && Math.abs(ic) > 1e-3, ms = mS2();
    [1, -1].forEach((sd, i) => { const px = sd * W2 * c, py = YC + sd * W2 * sn, iz = sd * Math.sign(ic), fy = sd * Math.sign(ic) * ms;
      arI[i].set([px, py, -iz * 0.2], [0, 0, iz], on ? 0.4 : 0); arF[i].set([px, py, 0], [0, fy, 0], on ? 0.45 : 0); });
    arB.set([-0.56 * ms, YC + 0.55, 0], [ms, 0, 0], show ? 1.12 : 0); lF.show(on); lI.show(on); lB2.show(show);
  }
  return {
    title: "Тогтмол гүйдлийн цахилгаан хөдөлгүүр",
    goal: "Энгийн тогтмол гүйдлийн хөдөлгүүрийг хэсэг хэсгээр нь угсарч ажиллах зарчмыг ойлгох: соронзон орон дахь гүйдэлтэй дамжуулагчид үйлчлэх хүч (зүүн гарын дүрэм), коллекторын үүрэг, эргэлтийн чиглэл ба хурд хүчдэл, ороодсын тоо, соронзны хүчээс хэрхэн хамаарахыг судлах.",
    kit: ["Модон суурь, холхивчтой 2 тулгуур", "Байнгын соронз (феррит, неодим)", "Тэнхлэгтэй ороомог (20, 50, 100 ороодос)", "Коллектор (2 хагас цагираг) ба бүтэн 2 цагираг", "Сойз 2 ш", "Тэжээл 0–6 В (эсвэл 1.5 В-ын 4 батарей), түлхүүр, утас", "Оптик тахометр, амперметр"],
    theory: "<p>Соронзон орон дахь гүйдэлтэй дамжуулагчид <b>Амперын хүч</b> үйлчилнэ: <b>F = B·I·L</b> (N ороодостой ороомогт F = N·B·I·L). Чиглэлийг <b>зүүн гарын дүрмээр</b> олно: соронзон орны шугам (N-ээс S рүү) зүүн гарын алга руу орж, дөрвөн хуруу гүйдлийн чиглэлийг заах үед 90° тэнийлгэсэн эрхий хуруу хүчний чиглэлийг заана.</p><p>Ороомгийн хоёр талд эсрэг чиглэлтэй хүч үйлчилж эргүүлэх момент M = N·B·I·S·cos α үүсгэнэ (S — ороомгийн талбай, α — ороомгийн хавтгай ба соронзон орны шугамын хоорондох өнцөг). Ороомог хагас эргэх бүрт <b>коллектор</b> гүйдлийн чиглэлийг сольдог тул момент үргэлж нэг тийш чиглэж, ороомог тасралтгүй эргэнэ. Коллекторгүй бол ороомог тэнцвэрийн байрлалын орчим хэлбэлзэж зогсоно.</p><p>Тэжээлийн туйл эсвэл соронзны туйлыг солиход эргэлтийн чиглэл эсрэгээр солигдоно. Хүчдэл ихсэхэд гүйдэл, момент ихсэж хурд өснө. Эргэж буй ороомогт гүйдлийг сааруулах индукцийн ЦХХ үүсдэг тул хурд хязгааргүй өсөхгүй — эргүүлэх момент үрэлт, ачааллын моменттой тэнцэх үед хурд тогтворжино.</p>",
    safety: "Тэжээлийн хүчдэлийг 6 В-оос хэтрүүлэхгүй. Эргэж буй ороомог, сэнсэнд хуруу, үс бүү ойртуул. Неодим соронз хүчтэй татдаг — хуруу хавчуулахаас болгоомжил. Удаан зогсоосон (гацсан) хөдөлгүүрийн ороомог халдаг.",
    steps: ["«Дараагийн хэсэг»-ээр соронз, ротор, коллектор, сойз, утсыг дарааллан угсарна", "Түлхүүрийг хааж хөдөлгүүрийг эргүүлнэ — F, B, I сумаар зүүн гарын дүрмийг шалгана", "Тэжээлийн эсвэл соронзны туйлыг сольж эргэлтийн чиглэлийг ажиглана", "Хүчдэл бүрт эргэлтийн давтамжийг «Бүртгэх» (эсвэл «Хүчдэлийн цуврал»)", "n(U) графикаас эргэж эхлэх хүчдэлийг олно", "Ороодсын тоо, соронзны хүчийг өөрчилж харьцуулна; коллекторыг бүтэн цагирагаар сольж үзнэ"],
    params: [{ k: "U", n: "Тэжээлийн хүчдэл U", u: "В", min: 0, max: 6, step: 0.5, v: 3 }, { k: "N", n: "Ороомгийн ороодсын тоо N", opts: [["20", "20 ороодос"], ["50", "50 ороодос"], ["100", "100 ороодос"]], v: "50" },
      { k: "mag", n: "Соронз", opts: Object.entries(MAG).map(([k, v]) => [k, v[0]]), v: "f" }, { k: "comm", n: "Гүйдэл дамжуулах хэсэг", opts: [["split", "Коллектор (2 хагас цагираг)"], ["slip", "Бүтэн 2 цагираг (коллекторгүй)"]], v: "split" },
      { k: "pol", n: "Тэжээлийн туйлыг солих", bool: true, v: false }, { k: "mrev", n: "Соронзны туйлыг солих", bool: true, v: false },
      { k: "sw", n: "Түлхүүр хаалттай", bool: true, v: true }, { k: "arrows", n: "F, B, I сум (зүүн гарын дүрэм)", bool: true, v: true }, { k: "slow", n: "10 дахин удаашруулж харуулах", bool: true, v: false }],
    actions: [{ k: "next", n: "Дараагийн хэсэг угсрах", icon: "plus", pri: true }, { k: "all", n: "Бүгдийг угсрах", icon: "check" }, { k: "push", n: "Гараар түлхэх", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "ser", n: "Хүчдэлийн цуврал 1…6 В", icon: "timer" }],
    chart: { x: "Хүчдэл U, В", y: "Эргэлтийн давтамж n, эрг/мин", type: "both", series: [{ n: "N = 50, Феррит" }] },
    cols: ["U, В", "N", "Соронз", "Коллектор/цагираг", "Эргэлтийн чиглэл", "I, А", "n, эрг/мин"],
    view: { pos: [0.8, 4.0, 7.4], target: [0.45, 0.6, 0.2] },
    reset() { stage = 0; anim = null; al = 0.6; om = 0; rpmE = 0; iE = 0; data = []; combos = []; series = null; cabKey = ""; X.plotClear(); X.result(null); setMag(); placeParts(); buildCables(); X.act("ser", { disabled: false, on: false }); },
    onParam(k) { if (k === "N" || k === "mag" || k === "comm" || k === "mrev") setMag(); if (k === "pol" || k === "comm") { buildCables(); settle = 0; } if (k === "U" || k === "sw") settle = 0; if (k === "pol" || k === "mrev") X.step(2); if (k === "N" || k === "mag" || k === "comm") { replot(); analyze(); } },
    onAction(k) {
      if (k === "next") next(false); else if (k === "all") next(true);
      else if (k === "push") { if (stage < 2) X.note("Эхлээд роторыг суулгана уу", true); else { push = 6 * (Math.abs(om) > 0.3 ? Math.sign(om) : pS() * mS2()); settle = 0; } }
      else if (k === "rec") rec();
      else if (k === "ser") { if (stage < 5) next(true); if (!X.p.sw) X.setParam("sw", true); series = { us: [1, 2, 3, 4, 5, 6], i: 0, w: 0, go: false }; X.act("ser", { disabled: true, on: true }); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (anim) { anim.t += dt / 0.8; if (anim.t >= 1) { stage = anim.i + 1; anim = null; buildCables(); if (stage >= 5) { X.note("Угсралт дууслаа — түлхүүрийг хааж туршина уу"); X.step(0); } } placeParts(); }
      if (running() && rpmE > 20) X.step(1);
      if (series) { const S = series; if (!S.go) { if (S.i >= S.us.length) { series = null; X.act("ser", { disabled: false, on: false }); } else { X.setParam("U", S.us[S.i]); settle = 0; S.go = true; S.w = 0; } }
        else if (((S.w += dt) > 0.2 && rec(true)) || S.w > 8) { S.i++; S.go = false; } }
      const sim = dt * (X.p.slow && !series ? 0.1 : 1), nsub = Math.min(80, Math.ceil(Math.abs(om) * sim / 0.04) + 2), h = sim / nsub;
      let iSum = 0; for (let i = 0; i < nsub; i++) { step(h); iSum += iInst; }
      const a = 1 - Math.exp(-sim / 0.45); rpmE = lerp(rpmE, Math.abs(om) * 60 / TAU, a); iE = lerp(iE, iSum / nsub, a); settle += sim;
      if (stage >= 2 && !(anim && anim.i === 1)) rotor.rotation.z = al;
      blade.rotation.z = lerp(blade.rotation.z, X.p.sw ? 0 : 0.8, 1 - Math.exp(-dt * 12));
      if (running() && Math.abs(om) < 1e-3 && X.p.U > 0.4 && X.p.comm === "split" && sgnC(al) === 0) { lastStuck += dt; if (series && lastStuck > 0.4) { push = 6 * pS() * mS2(); lastStuck = 0; } else if (lastStuck > 1.2 && lastStuck < 1.2 + dt * 1.5) X.note("Ороомог «үхсэн цэг» дээр (сойз коллекторын завсарт) зогсжээ — «Гараар түлхэх»", true); } else lastStuck = 0;
      updArrows();
      tachLaser.set([-1.75, 0.55, -1.5], [-0.02, YC, -1.05], running() ? 1 : 0);
      if (tk(dt)) { const r = running() ? rpmE : 0, k2 = r.toFixed(0) + "|" + iE.toFixed(2) + "|" + X.p.U + X.p.pol;
        if (k2 !== shownKey) { shownKey = k2; const ii = (running() ? iE : 0).toFixed(2); tach.scr.set((c, W2, H2) => { txt(c, r.toFixed(0) + " эрг/мин", W2 / 2, H2 * 0.32, H2 * 0.3, "#7dffb2", "center", 700, MONO); txt(c, "I = " + ii + " А", W2 / 2, H2 * 0.76, H2 * 0.24, "#7dffb2", "center", 700, MONO); }); psu.scr.set((X.p.pol ? "−" : "") + X.p.U.toFixed(1) + " В"); }
        lblDir.set(stage < 5 ? `Угсралт: ${stage}/5` : !X.p.sw ? "Түлхүүр нээлттэй" : X.p.comm === "slip" && Math.abs(om) < 2 ? "Коллекторгүй: хэлбэлзээд зогсоно" : dirName()); }
    },
    read: () => [["Эргэлтийн давтамж", running() ? rpmE.toFixed(0) : "0", "эрг/мин"], ["Гүйдэл (дундаж)", running() ? iE.toFixed(3) : "0", "А"], ["Эргэлтийн чиглэл (урдаас харахад)", dirName()], ["Ороомгийн эсэргүүцэл", Rr().toFixed(2), "Ом"], ["Эхлэх үеийн хамгийн их момент N·B·I·S", (kk() * X.p.U / Rr() * 1000).toFixed(2), "мН·м"], ["Угсралт", stage >= 5 ? "бэлэн" : stage + "/5"]],
    busy: () => !!series || !!anim || (running() && settle < 2), // зөвхөн шилжилтийн үед (тогтсон эргэлтийг секунд тутам илгээх шаардлагагүй)
    snap: () => ({ data: data.slice(-60), combos, stage }),
    load(s) { if (!s) return; data = s.data || []; combos = s.combos || []; if (s.stage != null) { stage = s.stage; anim = null; placeParts(); buildCables(); } replot(); analyze(); },
    dispose() { cables.forEach((c) => c.geometry.dispose()); ub.dispose(); },
  };
};

/* ======================= prism — призмээр гэрэл задлах ======================= */
// Долгионы урт (нм) → sRGB [0..1] (Брутоны ойролцоолол)
function wl2rgb(l) {
  let r = 0, g = 0, b = 0;
  if (l < 440) { r = -(l - 440) / 60; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = -(l - 510) / 20; } else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = -(l - 645) / 65; } else r = 1;
  const f = l < 420 ? 0.35 + 0.65 * (l - 380) / 40 : l > 680 ? 0.35 + 0.65 * (720 - l) / 40 : 1; return [clamp(r, 0, 1) * f, clamp(g, 0, 1) * f, clamp(b, 0, 1) * f];
}
P.prism = (X, sub, K) => {
  // 2D туяа мөрдөлт хэвтээ хавтгайд: (x, y) = (дэлхийн x − C.x, C.z − дэлхийн z); призм 60°, тал S дм; дэлгэц ширээний төвөөс RS зайд
  const T = X.T, C = [-1.0, 0.73, 1.6], S = 0.6, HT = S * Math.sqrt(3) / 2, RS = 4.2, A = 60, SW = 2.0;
  const GL = { crown: ["Крон шил (n_D = 1.517)", 1.5046, 0.00420], flint: ["Хүнд флинт шил (n_D = 1.66)", 1.6200, 0.0135] };
  const FIL = { none: ["Шүүлтүүргүй (цагаан гэрэл)", 0, "#ffffff"], r: ["Улаан шүүлтүүр (650 нм)", 650, "#ef4444"], y: ["Шар шүүлтүүр (589 нм)", 589, "#facc15"], g: ["Ногоон шүүлтүүр (530 нм)", 530, "#22c55e"], b: ["Хөх шүүлтүүр (470 нм)", 470, "#3b82f6"], v: ["Нил ягаан шүүлтүүр (420 нм)", 420, "#8b5cf6"] };
  const nOf = (l) => GL[X.p.mat][1] + GL[X.p.mat][2] / ((l / 1000) ** 2);
  const LS = []; for (let l = 400; l <= 700; l += 5) LS.push(l);
  const REP = [[690, "#ff2a2a"], [625, "#ff7a1a"], [585, "#ffd21a"], [540, "#2ee05a"], [495, "#20c8e8"], [455, "#3a5bff"], [415, "#8a3cff"]];
  /* ---- 3D ---- */
  const W = (x, y) => [C[0] + x, C[1], C[2] - y]; // туяаны хавтгайн цэг → дэлхий
  // гэрлийн эх үүсвэр, ангархай, коллиматор линз, шүүлтүүрийн тавиур
  const lamp = X.add(X.rbox(0.9, 1.15, 0.8, 0.06, "#1f2937", { r: 0.5 }), -6.75, 0.15, C[2]); X.tag(lamp, "Гэрлийн эх үүсвэр (улайсах чийдэн, цагаан гэрэл)");
  X.add(X.box(0.5, 0.15, 0.6, "#374151"), -6.75, 0, C[2]);
  const glowW = new T.Mesh(new T.CircleGeometry(0.2, 24), K.glowMat("#fff6d8", 0.9, false)); glowW.rotation.y = Math.PI / 2; X.add(glowW, -6.29, C[1], C[2]);
  const holder = (x, h) => { const g = X.add(new T.Group(), x, 0, C[2]); g.add(X.cyl(0.22, 0.25, 0.06, "#374151", { m: 0.4 })); const p = X.cyl(0.03, 0.03, h, "#c3c9d1", { m: 0.85, r: 0.25 }); p.position.y = 0.06; g.add(p); return g; };
  const sl = holder(-5.8, 0.4); [-1, 1].forEach((s) => { const b = X.box(0.03, 0.6, 0.32, "#111827"); b.position.set(0, C[1] - 0.3, s * 0.17); sl.add(b); }); X.tag(sl, "Ангархай (нарийн завсар)");
  const ln = holder(-5.0, 0.32); const lpts = []; for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + Math.PI * i / 12; lpts.push([0.28 * Math.cos(a), 0.04 * Math.sin(a)]); }
  const lensM = X.lathe(lpts, K.glass({ c: "#dff4ff", op: 0.4 })); lensM.rotation.z = Math.PI / 2; lensM.position.y = C[1]; lensM.renderOrder = 2; ln.add(lensM);
  const lr = new T.Mesh(new T.TorusGeometry(0.29, 0.025, 8, 28), X.mat("#1f2937", { r: 0.4 })); lr.rotation.y = Math.PI / 2; lr.position.y = C[1]; ln.add(lr); X.tag(ln, "Цуглуулагч линз (коллиматор) — параллель цацраг үүсгэнэ");
  const fh = holder(-4.3, 0.3); const fM = K.own("#ef4444", { op: 0.55, r: 0.2 }); const fPl = X.box(0.03, 0.5, 0.5, fM); fPl.position.y = C[1] - 0.25; fPl.renderOrder = 2; fh.add(fPl); X.tag(fh, "Гэрлийн шүүлтүүр (өнгөт шил)");
  // эргэдэг ширээ (өнцгийн хуваарьтай), призм
  X.add(X.cyl(0.55, 0.6, 0.05, "#374151", { m: 0.4 }), C[0], 0, C[2]); X.add(X.cyl(0.08, 0.08, 0.36, "#9ca3af", { m: 0.85 }), C[0], 0.05, C[2]);
  X.add(X.cyl(0.95, 0.95, 0.06, "#1f2937", { r: 0.5 }), C[0], 0.37, C[2]);
  const scl = K.tex(768, 768, (c, w) => { const cx = w / 2, R = w / 2 - 4; c.fillStyle = "#e5e7eb"; c.beginPath(); c.arc(cx, cx, R, 0, TAU); c.fill(); c.fillStyle = "#cbd5e1"; c.beginPath(); c.arc(cx, cx, R * 0.62, 0, TAU); c.fill();
    c.strokeStyle = "#111827"; for (let d = 0; d < 360; d++) { const a = -d * D2R, big = d % 10 === 0, mid = d % 5 === 0, r1 = R - (big ? 34 : mid ? 22 : 12); c.lineWidth = big ? 3 : 1.4; c.beginPath(); c.moveTo(cx + Math.cos(a) * R, cx + Math.sin(a) * R); c.lineTo(cx + Math.cos(a) * r1, cx + Math.sin(a) * r1); c.stroke();
      if (big) { const dd = d <= 180 ? d : d - 360; txt(c, String(dd), cx + Math.cos(a) * (R - 54), cx + Math.sin(a) * (R - 54), 24, "#111827", "center", 800); } } });
  const sclM = new T.Mesh(new T.CircleGeometry(0.94, 64), new T.MeshStandardMaterial({ map: scl.tex, roughness: 0.6 })); sclM.rotation.x = -Math.PI / 2; X.add(sclM, C[0], 0.431, C[2]); X.tag(sclM, "Эргэдэг ширээ (градусын хуваарьтай)");
  const prM = new T.MeshPhysicalMaterial({ color: X.col("#e8f6ff"), roughness: 0.04, transparent: true, opacity: 0.38, clearcoat: 1, side: T.DoubleSide, depthWrite: false });
  const prGeo = new T.CylinderGeometry(S / Math.sqrt(3), S / Math.sqrt(3), 0.6, 3); prGeo.translate(0, 0.3, 0);
  const pr1 = new T.Mesh(prGeo, prM); pr1.renderOrder = 2; X.add(pr1, C[0], 0.43, C[2]); X.tag(pr1, "Шилэн призм (оройн өнцөг 60°)");
  const pr2 = new T.Mesh(prGeo, prM); pr2.renderOrder = 2; X.add(pr2, C[0], 0.43, C[2]); pr2.visible = false; X.tag(pr2, "2-р урвуу призм (Ньютоны туршилт)");
  const pedge = new T.LineSegments(new T.EdgesGeometry(prGeo), new T.LineBasicMaterial({ color: X.col("#7dd3fc"), transparent: true, opacity: 0.6 })); pr1.add(pedge);
  const pedge2 = new T.LineSegments(pedge.geometry, pedge.material); pr2.add(pedge2);
  // дэлгэцийн гар (ширээний төвөөр эргэнэ)
  const arm = X.add(new T.Group(), C[0], 0, C[2]);
  const armB = X.box(RS + 0.1, 0.05, 0.14, "#64748b", { m: 0.5, r: 0.4 }); armB.position.set((RS + 0.1) / 2 + 0.05, 0.15, 0); arm.add(armB);
  const col = X.cyl(0.13, 0.13, 0.1, "#475569", { m: 0.5 }); col.position.y = 0.12; arm.add(col);
  const ptr = X.box(0.04, 0.3, 0.025, "#dc2626"); ptr.position.set(0.985, 0.18, 0); arm.add(ptr); const ptrT = new T.Mesh(new T.ConeGeometry(0.03, 0.06, 4), X.mat("#dc2626")); ptrT.rotation.z = Math.PI / 2; ptrT.position.set(0.965, 0.44, 0); arm.add(ptrT);
  const sp = X.cyl(0.035, 0.035, C[1] - 0.5, "#c3c9d1", { m: 0.85 }); sp.position.set(RS, 0.17, 0); arm.add(sp);
  const foot = X.box(0.4, 0.15, 0.4, "#374151"); foot.position.set(RS, 0, 0); arm.add(foot);
  const frameS = X.box(0.04, 1.1, SW + 0.1, "#111827", { r: 0.5 }); frameS.position.set(RS + 0.03, C[1] - 0.55, 0); arm.add(frameS);
  const scv = K.tex(512, 256, () => {}); const scr = K.plane(SW, 1.0, scv.tex, { side: 2 }); scr.rotation.y = -Math.PI / 2; scr.position.set(RS - 0.001, C[1], 0); arm.add(scr);
  X.tag(arm, "Дэлгэц (бараан, загалмай зураастай) эргэдэг гар дээр");
  // туяа: орох цагаан туяа + 7 өнгийн төлөөлөх туяа (тус бүр 6 хүртэл хэрчим)
  const inBeam = K.beam("#fff7e0", { r: 0.022, op: 0.85, solid: true }), inBeam0 = K.beam("#fff7e0", { r: 0.03, op: 0.7, solid: true }), outW = K.beam("#fff7e0", { r: 0.02, op: 0.9, solid: true });
  const rays = REP.map(([, c]) => Array.from({ length: 6 }, () => K.beam(c, { r: 0.009, op: 0.95, solid: true })));
  const ov = X.overlay({ title: "Дэлгэц (томруулсан, ±2.5 см)", w: 300, h: 96 });
  const lblD = X.label("", [0, 0, 0], { cls: "big" }); X.label("Призм", [C[0], 1.55, C[2]]); X.label("Цагаан гэрэл", [-5.4, 1.25, C[2]]);
  /* ---- туяа мөрдөлт ---- */
  function tri(cx, cy, rot, flip) { const r = S / Math.sqrt(3), out = []; for (let k = 0; k < 3; k++) { const a0 = (flip ? 90 : -90) + k * 120, a = a0 * D2R, x = r * Math.cos(a), y = r * Math.sin(a); out.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); } return out; }
  let polys = [];
  const RIN = S / (2 * Math.sqrt(3)); // призмийн төвөөс тал хүртэлх зай
  function setGeom() {
    // Призмийн байрлал: орох (зүүн) талын дунд цэг туяаны шугам y = 0 дээр — i₁ = 25…85°-ын аль ч утгад туяа яг энэ талаар орно
    // (төвөөр нь эргүүлбэл i₁ > 60° үед туяа өөр талаар орж, «i₁» гэсэн утга худал болно). Үүний дараа призмийг туяаны дагуу
    // шилжүүлж, хэмжиж буй өнгийн гарах туяаг ширээний тэнхлэгээр (дэлгэцийн гарын эргэх төв) дайруулна: тэгвэл загалмай дээр
    // тааруулсан гарын өнцөг нь хазайлтын өнцөг δ-тэй яг тэнцэнэ (параллаксын алдаагүй). Туяаны дагуух шилжилт оптикийг өөрчлөхгүй.
    const phi = (X.p.i1 - 30) * D2R, a1 = phi + 30 * D2R; let cx = RIN * Math.cos(a1); const cy = RIN * Math.sin(a1);
    polys = [tri(cx, cy, phi, false)];
    const r = trace(nOf(FIL[X.p.fil][1] || 589)), sh = r.ok && Math.abs(r.dy) > 1e-3 ? r.px - r.py * r.dx / r.dy : cx; // гарах туяа y = 0-ийг огтлох цэг
    cx -= sh; polys = [tri(cx, cy, phi, false)];
    prM.color.copy(X.col(X.p.mat === "flint" ? "#f6efc8" : "#e8f6ff")); prM.opacity = X.p.mat === "flint" ? 0.46 : 0.38; // флинт шил бага зэрэг шаргал, нягт харагдана
    pr1.position.set(C[0] + cx, 0.43, C[2] - cy); pr1.rotation.y = phi; // y-хавтгай = −z тул rotation.y = phi нь (x, y)-д цагийн зүүний эсрэг эргэлт
    if (X.p.newton) { // 2-р призм: 1-рийг гарах талын цаана төвөөр нь тусгасан (талууд параллель, завсар 6 мм) — хоёул нийлээд параллель хавтан
      const a2 = phi - 30 * D2R, off = 2 * RIN + 0.06, c2 = [cx + off * Math.cos(a2), cy + off * Math.sin(a2)];
      polys.push(tri(c2[0], c2[1], phi, true)); pr2.position.set(C[0] + c2[0], 0.43, C[2] - c2[1]); pr2.rotation.y = phi + Math.PI; pr2.visible = true;
    } else pr2.visible = false;
  }
  function trace(n) {
    let px = -5.8 - C[0], py = 0, dx = 1, dy = 0, inside = -1, refl = 0; const path = [[px, py]];
    for (let ev = 0; ev < 10; ev++) {
      let best = Infinity, bn = null, bk = -1;
      polys.forEach((t, k) => { for (let e = 0; e < 3; e++) { const a = t[e], b = t[(e + 1) % 3], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) continue;
        const tt = ((a[0] - px) * ey - (a[1] - py) * ex) / den, u = ((a[0] - px) * dy - (a[1] - py) * dx) / den; if (tt > 1e-7 && u >= 0 && u <= 1 && tt < best) {
          const l = Math.hypot(ex, ey); let nx = ey / l, ny = -ex / l; const cx = (t[0][0] + t[1][0] + t[2][0]) / 3, cy = (t[0][1] + t[1][1] + t[2][1]) / 3; if (nx * (a[0] - cx) + ny * (a[1] - cy) < 0) { nx = -nx; ny = -ny; } best = tt; bn = [nx, ny]; bk = k; } } });
      if (!bn) break;
      px += dx * best; py += dy * best; path.push([px, py]);
      const ent = inside < 0, Nx = ent ? bn[0] : -bn[0], Ny = ent ? bn[1] : -bn[1], eta = ent ? 1 / n : n, ci = -(dx * Nx + dy * Ny), k2 = 1 - eta * eta * (1 - ci * ci);
      if (k2 < 0) { dx += 2 * ci * Nx; dy += 2 * ci * Ny; refl++; continue; } // бүрэн дотоод ойлт
      const f = eta * ci - Math.sqrt(k2); dx = eta * dx + f * Nx; dy = eta * dy + f * Ny; const dl = Math.hypot(dx, dy); dx /= dl; dy /= dl; inside = ent ? bk : -1;
    }
    // ok — туяа ойлтгүйгээр, зөвхөн хугарч гарсан (1 призм: 2 гадаргуу, 2 призм: 4 гадаргуу); эс бөгөөс хазайлтын өнцөг гэж үзэхгүй
    return { path, px, py, dx, dy, tir: inside >= 0, refl, ok: inside < 0 && refl === 0 && path.length === 1 + 2 * polys.length };
  }
  const th = () => X.p.th * D2R, U = () => [Math.cos(th()), Math.sin(th())], Wd = () => [-Math.sin(th()), Math.cos(th())];
  function hit(r) { const u = U(), w = Wd(), du = r.dx * u[0] + r.dy * u[1]; if (r.tir || du < 0.05) return null; const t = ((RS * u[0] - r.px) * u[0] + (RS * u[1] - r.py) * u[1]) / du; if (t < 0) return null;
    const hx = r.px + r.dx * t, hy = r.py + r.dy * t; return { x: hx, y: hy, s: (hx - RS * u[0]) * w[0] + (hy - RS * u[1]) * w[1] }; }
  const devOf = (r) => Math.atan2(r.dy, r.dx) / D2R;
  const tr = (l) => { const f = FIL[X.p.fil]; return f[1] ? Math.exp(-(((l - f[1]) / 11) ** 2)) : 1; };
  let spots = [], devs = {}, dirty = true, ovKey = "", ovT = "";
  function render() {
    setGeom(); spots = []; devs = {}; arm.rotation.y = th();
    for (const l of LS) { const r = trace(nOf(l)), h = hit(r); devs[l] = r.ok ? devOf(r) : NaN; if (h && Math.abs(h.s) < SW / 2 + 0.05) spots.push([h.s, l, tr(l)]); }
    for (const k in FIL) { const l = FIL[k][1]; if (l && devs[l] == null) { const r = trace(nOf(l)); devs[l] = r.ok ? devOf(r) : NaN; } }
    // 3D туяа
    const pin = trace(nOf(589)); inBeam0.set([-6.29, C[1], C[2]], [-4.3, C[1], C[2]]); inBeam.set([-4.3, C[1], C[2]], W(...pin.path[1] || [0, 0]), 1); inBeam.mat.color.copy(X.col(X.p.fil === "none" ? "#fff7e0" : FIL[X.p.fil][2]));
    REP.forEach(([l], i) => { const r = trace(nOf(l)), h = hit(r), op = tr(l), segs = rays[i], pts = r.path.slice(1); if (!r.tir) { if (h && Math.abs(h.s) < SW / 2) pts.push([h.x, h.y]); else pts.push([r.px + r.dx * (RS + 1.2), r.py + r.dy * (RS + 1.2)]); }
      const nw = X.p.newton && !r.tir && r.path.length >= 5; // 2-р призмийн дараа өнгөнүүд нийлж цагаан (эсвэл шүүлтүүрийн өнгөтэй) нэг цацраг болно
      segs.forEach((b, k) => { if (k < pts.length - 1 - (nw ? 1 : 0) && op > 0.04) b.set(W(...pts[k]), W(...pts[k + 1]), op); else b.mesh.visible = false; });
      if (i === 2) { if (nw) { outW.set(W(...pts[pts.length - 2]), W(...pts[pts.length - 1]), 1); outW.mat.color.copy(X.col(X.p.fil === "none" ? "#fff7e0" : FIL[X.p.fil][2])); } else outW.mesh.visible = false; } });
    // дэлгэцийн дүрс
    const N = 512, acc = new Float32Array(N * 3), pxs = SW / N, sg = Math.max(1.4, 0.004 / pxs); let mx = 0;
    for (const [s, l, w] of spots) { if (w < 0.01) continue; const c = wl2rgb(l), p0 = (0.5 - s / SW) * N; for (let i = Math.max(0, Math.floor(p0 - 4 * sg)); i < Math.min(N, p0 + 4 * sg); i++) { const g = w * Math.exp(-(((i + 0.5 - p0) / sg) ** 2) / 2); acc[3 * i] += c[0] * g; acc[3 * i + 1] += c[1] * g; acc[3 * i + 2] += c[2] * g; } }
    for (let i = 0; i < N * 3; i++) mx = Math.max(mx, acc[i]);
    scv.redraw((c, w, h) => { c.fillStyle = "#15171f"; c.fillRect(0, 0, w, h); if (mx > 0) for (let i = 0; i < N; i++) { const r = acc[3 * i] / mx, g = acc[3 * i + 1] / mx, b = acc[3 * i + 2] / mx, a = Math.max(r, g, b); if (a < 0.02) continue;
        c.fillStyle = `rgb(${Math.round(25 + 230 * Math.min(1, r * 1.15))},${Math.round(25 + 230 * Math.min(1, g * 1.15))},${Math.round(30 + 225 * Math.min(1, b * 1.15))})`; c.fillRect(i, h * 0.22, 1, h * 0.56); }
      c.fillStyle = "rgba(255,255,255,.75)"; c.fillRect(w / 2 - 1, 0, 2, h); c.fillRect(w / 2 - 14, h / 2 - 1, 28, 2);
      for (let cm = -10; cm <= 10; cm++) { const x = w / 2 - cm / 10 / SW * w * 1; c.fillRect(x - 0.5, h - (cm % 5 ? 10 : 18), 1, cm % 5 ? 10 : 18); } });
    ovKey = ""; drawOv();
    const lf = FIL[X.p.fil][1] || 589, d = devs[lf]; lblD.pos = [C[0] + (RS + 0.2) * Math.cos(th()), C[1] + 0.85, C[2] - (RS + 0.2) * Math.sin(th())];
    lblD.set(Number.isFinite(d) ? (X.p.newton ? (X.p.fil === "none" ? "2 призм: дахин цагаан гэрэл" : "2 призм: туяа параллель шилжив") + ` · δ = ${Math.abs(d).toFixed(1)}°` : `δ(${lf} нм) = ${d.toFixed(2)}°  ·  гар ${X.p.th.toFixed(2)}°`) : X.p.newton ? "Туяа 2-р призмд тусахгүй — i₁-ийг өөрчил" : "Бүрэн дотоод ойлт — i₁-ийг ихэсгэ");
    dirty = false;
  }
  function drawOv() {
    // Томруулсан цонх: крон шилний спектр нарийн (≈ 1 см) тул ±1.5 см, флинтэд ±4 см. Ньютоны туршилтад параллель шилжсэн цагаан зурвас
    // загалмайгаас хол (≈ 2 см) буудаг тул цонхыг зурвас дээр төвлөрүүлнэ. Тэнхлэг: загалмайгаас хэмжсэн зай (см), их хазайлт зүүн талд.
    const c = ov.ctx, w = ov.W, h = ov.H, R = X.p.mat === "crown" ? 0.15 : 0.4, N = 300; c.fillStyle = "#15171f"; c.fillRect(0, 0, w, h);
    let s0 = 0; if (X.p.newton) { let sw = 0, ss = 0; for (const [s, , wt] of spots) { sw += wt; ss += wt * s; } if (sw > 0 && Math.abs(ss / sw) > R * 0.6) s0 = Math.round(ss / sw * 20) / 20; }
    const tt = `Дэлгэц (томруулсан, ±${(R * 10).toFixed(1).replace(".0", "")} см)`; if (tt !== ovT) { ovT = tt; ov.title(tt); }
    const acc = new Float32Array(N * 3), sg = 0.0035 / (2 * R / N); let mx = 0;
    for (const [s, l, wt] of spots) { if (wt < 0.01 || Math.abs(s - s0) > R + 0.05) continue; const col = wl2rgb(l), p0 = (0.5 - (s - s0) / (2 * R)) * N; for (let i = Math.max(0, Math.floor(p0 - 4 * sg)); i < Math.min(N, p0 + 4 * sg); i++) { const g = wt * Math.exp(-(((i + 0.5 - p0) / sg) ** 2) / 2); acc[3 * i] += col[0] * g; acc[3 * i + 1] += col[1] * g; acc[3 * i + 2] += col[2] * g; } }
    for (let i = 0; i < N * 3; i++) mx = Math.max(mx, acc[i]);
    if (mx > 0) for (let i = 0; i < N; i++) { const r = acc[3 * i] / mx, g = acc[3 * i + 1] / mx, b = acc[3 * i + 2] / mx; if (Math.max(r, g, b) < 0.02) continue; c.fillStyle = `rgb(${Math.round(255 * Math.min(1, r * 1.15))},${Math.round(255 * Math.min(1, g * 1.15))},${Math.round(255 * Math.min(1, b * 1.15))})`; c.fillRect(i, 10, 1, h - 40); }
    const xOf = (s) => w / 2 - (s - s0) / (2 * R) * w; // s — загалмайгаас хэмжсэн зай, дм
    if (Math.abs(s0) < R) { c.fillStyle = "#ffffff"; c.fillRect(xOf(0) - 1, 4, 2, h - 30); }
    const m0 = Math.ceil((s0 - R) * 100), m1 = Math.floor((s0 + R) * 100), lab = R > 0.2 ? 10 : 5;
    for (let mm = m0; mm <= m1; mm++) { const x = xOf(mm / 100); c.fillStyle = "#cbd5e1"; c.fillRect(x - 0.5, h - 26, 1, mm % 10 === 0 ? 12 : mm % 5 === 0 ? 8 : 4); if (mm % lab === 0 && x > 10 && x < w - 24) txt(c, String(mm / 10), x, h - 8, 11, "#cbd5e1", "center", 700); }
    txt(c, "см", w - 12, h - 8, 10, "#94a3b8", "center", 700);
  }
  /* ---- хэмжилт ---- */
  let data = [], series = null, hold = 0, hT = 0;
  const curL = () => FIL[X.p.fil][1] || 589;
  const iSym = (l) => Math.asin(clamp(nOf(l) * Math.sin(A / 2 * D2R), -1, 1)) / D2R;
  const off = () => { const l = curL(), r = trace(nOf(l)), h = r.ok ? hit(r) : null; return h ? h.s : NaN; };
  // Аналитик хазайлт (шалгалт, цувралын өнцөг сонгоход): δ = i₁ + i₂ − A; бүрэн дотоод ойлттой бол NaN
  const devA = (n, i1) => { const r2 = A * D2R - Math.asin(Math.sin(i1 * D2R) / n), s2 = n * Math.sin(r2); return Math.abs(s2) >= 1 ? NaN : i1 + Math.asin(s2) / D2R - A; };
  function align(quiet) { if (dirty) render(); const d = devs[curL()]; if (!Number.isFinite(d)) { if (!quiet) X.note(X.p.newton ? "Туяа 2-р призмийг дайрахгүй байна — i₁-ийг өөрчилнө үү" : "Энэ тусгалын өнцөгт туяа 2-р талаар гарахгүй (бүрэн дотоод ойлт) — i₁-ийг ихэсгэнэ үү", true); return false; }
    if (d < -0.03 || d > 80) { if (!quiet) X.note("Туяа дэлгэцийн гарын хүрэх өнцгөөс (0…80°) гадна байна", true); return false; }
    X.setParam("th", clamp(+(Math.round((d + X.noise(0.012)) / 0.05) * 0.05).toFixed(2), 0, 80)); dirty = true; X.step(2); return true; }
  function rec(quiet) {
    if (dirty) render();
    if (X.p.fil === "none") { if (!quiet) X.note("Хазайлтыг нэг өнгөөр хэмжинэ — шүүлтүүр сонгоно уу", true); return false; }
    if (X.p.newton) { if (!quiet) X.note("Хэмжилтийг нэг призмээр хийнэ — 2-р призмийг авна уу", true); return false; }
    const o = off(); if (!Number.isFinite(o) || Math.abs(o) > 0.006) { if (!quiet) X.note(Number.isFinite(o) ? `Өнгөт зураас загалмайгаас ${Math.abs(o * 100).toFixed(1)} мм зайтай — дэлгэцийг тааруулна уу («Тааруулах»)` : "Зураас дэлгэцэнд тусахгүй байна — дэлгэцийг эргүүлнэ үү", true); return false; }
    const l = curL(), dm = X.p.th + X.noise(0.03), atMin = Math.abs(X.p.i1 - iSym(l)) < 1.6, n = Math.sin((A + dm) / 2 * D2R) / Math.sin(A / 2 * D2R);
    data.push({ f: X.p.fil, l, i1: X.p.i1, d: +dm.toFixed(2), n, atMin, mat: X.p.mat });
    X.row([FIL[X.p.fil][0].split(" (")[0].replace(" шүүлтүүр", ""), String(l), X.p.i1.toFixed(1), dm.toFixed(2), atMin ? n.toFixed(4) : "—"]);
    X.step(3); replot(); analyze(); return true;
  }
  const FK = ["r", "y", "g", "b", "v"];
  function chartSet() { if (X.p.graph === "lam") X.chartCfg({ x: "Долгионы урт λ, нм", y: "Хамгийн бага хазайлт δ_min, °", type: "both", series: [{ n: "Крон шил", c: "#2563eb" }, { n: "Флинт шил", c: "#e11d48" }] });
    else X.chartCfg({ x: "Тусгалын өнцөг i₁, °", y: "Хазайлтын өнцөг δ, °", type: "both", series: FK.map((k) => ({ n: FIL[k][0].split(" шүүлтүүр")[0], c: FIL[k][2] === "#facc15" ? "#ca8a04" : FIL[k][2] })) }); replot(); }
  function replot() {
    if (X.p.graph === "lam") ["crown", "flint"].forEach((m, i) => { const byL = {}; data.filter((d) => d.mat === m && d.atMin).forEach((d) => (byL[d.l] = d.d)); X.plotSet(i, Object.entries(byL).map(([l, d]) => [+l, d]).sort((a, b) => a[0] - b[0])); });
    else FK.forEach((k, i) => X.plotSet(i, data.filter((d) => d.f === k && d.mat === X.p.mat).map((d) => [d.i1, d.d]).sort((a, b) => a[0] - b[0])));
  }
  function analyze() {
    const out = [], m = X.p.mat, mins = {}; data.filter((d) => d.mat === m && d.atMin).forEach((d) => (mins[d.l] = d));
    const ls = Object.keys(mins).map(Number).sort((a, b) => b - a);
    if (ls.length >= 2) { out.push(`${GL[m][0].split(" (")[0]}: δ<sub>min</sub> ` + ls.map((l) => `${l} нм → ${mins[l].d.toFixed(2)}° (n = ${mins[l].n.toFixed(4)})`).join("; ") + `. Долгионы урт багасах тусам хугарлын илтгэгч n ихсэж, гэрэл илүү хазайна: улаан хамгийн бага, нил ягаан хамгийн их хазайдаг — <b>гэрлийн дисперс</b>`); X.step(4); }
    const fk = X.p.fil; const pts = data.filter((d) => d.f === fk && d.mat === m); if (new Set(pts.map((d) => d.i1)).size >= 4) { const b = pts.reduce((a, d) => (d.d < a.d ? d : a)); out.push(`${FIL[fk][0].split(" (")[0]}: хазайлт i₁ ≈ ${b.i1.toFixed(1)}° үед хамгийн бага (${b.d.toFixed(2)}°) — энэ үед туяа призмд тэгш хэмтэй (суурьтай параллель) явна; онолоор i₁ = ${iSym(FIL[fk][1]).toFixed(1)}°`); X.step(4); }
    if (out.length) X.result(out.join(". ") + ".");
  }
  return {
    title: "Гэрлийн задрал (дисперс) — шилэн призм",
    goal: "Цагаан гэрлийг шилэн призмээр өнгөт спектр болгон задлах; өнгө тус бүрийн хазайлтын өнцгийг хэмжиж хугарлын илтгэгч долгионы уртаас хамаардгийг (дисперс) тогтоох; призмийг эргүүлж хамгийн бага хазайлтыг олох; урвуу 2-р призмээр өнгөнүүдийг буцааж цагаан гэрэл болгох (Ньютоны туршилт).",
    kit: ["Гэрлийн эх үүсвэр (улайсах чийдэн), ангархай, цуглуулагч линз", "Шилэн призм 60° (крон, флинт) — 2 ш", "Градусын хуваарьтай эргэдэг ширээ", "Эргэдэг гар дээрх бараан дэлгэц (загалмай зураастай)", "Өнгөт шүүлтүүр: улаан, шар, ногоон, хөх, нил ягаан"],
    theory: "<p>Призмийн гадаргуу бүр дээр гэрэл хугарна: <b>sin i = n·sin r</b>. Хоёр гадаргууг дамжсаны дараах нийт <b>хазайлт δ = i₁ + i₂ − A</b> (A = 60° — оройн өнцөг).</p><p>Шилний хугарлын илтгэгч долгионы уртаас хамаарна (<b>дисперс</b>, Кошигийн томьёо n(λ) ≈ a + b/λ²): нил ягаан гэрэлд n их, улаан гэрэлд n бага. Тиймээс цагаан гэрэл <b>улаан, улбар шар, шар, ногоон, цэнхэр, хөх, нил ягаан</b> өнгөт тасралтгүй спектр болж задарна.</p><p>Туяа призмд тэгш хэмтэй явах үед хазайлт хамгийн бага: <b>n = sin((A + δ<sub>min</sub>)/2) / sin(A/2)</b>. Урвуу байрлуулсан ижил 2-р призм задарсан өнгөнүүдийг эргүүлэн нийлүүлж цагаан гэрэл болгодог (И. Ньютон, 1666).</p>",
    safety: "Гэрлийн эх үүсвэрийн чийдэн халуун — гараар бүү хүр. Призмийг ирмэгээс нь барьж, унагахаас болгоомжил (шил хагарч зүсэж болно). Хүчтэй гэрэл рүү шууд бүү хар.",
    steps: ["Цагаан гэрлийг призмд тусгаж дэлгэц дээрх спектрийн өнгөний дарааллыг ажиглана", "Шүүлтүүр сонгож, дэлгэцийн гарыг эргүүлэн өнгөт зураасыг загалмай дээр тааруулна", "Хазайлтын өнцгийг «Бүртгэх»", "Призмийг эргүүлж (i₁) хазайлт хамгийн бага болох байрлалыг олно; өнгө бүрээр давтана", "δ<sub>min</sub>(λ) графикаас дисперсийг дүгнэж, n-ийг тооцно", "2-р урвуу призм тавьж өнгөнүүд дахин цагаан гэрэл болохыг ажиглана"],
    params: [{ k: "mat", n: "Призмийн шил", opts: Object.entries(GL).map(([k, v]) => [k, v[0]]), v: "crown" }, { k: "fil", n: "Шүүлтүүр", opts: Object.entries(FIL).map(([k, v]) => [k, v[0]]), v: "none" },
      { k: "i1", n: "Тусгалын өнцөг i₁ (призм эргүүлэх)", u: "°", min: 25, max: 85, step: 0.5, v: 49.5 }, { k: "th", n: "Дэлгэцийн гарын өнцөг", u: "°", min: 0, max: 80, step: 0.05, v: 38.6 },
      { k: "newton", n: "2-р урвуу призм (Ньютоны туршилт)", bool: true, v: false }, { k: "graph", n: "График", opts: [["lam", "δ_min(λ) — дисперс"], ["inc", "δ(i₁) — хамгийн бага хазайлт"]], v: "lam" }],
    actions: [{ k: "align", n: "Тааруулах", icon: "eye", pri: true }, { k: "dn", n: "Гар −0.05°", icon: "minus", hold: true }, { k: "up", n: "Гар +0.05°", icon: "plus", hold: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "ser", n: "Цуврал хэмжилт", icon: "timer" }],
    chart: { x: "Долгионы урт λ, нм", y: "Хамгийн бага хазайлт δ_min, °", type: "both", series: [{ n: "Крон шил", c: "#2563eb" }, { n: "Флинт шил", c: "#e11d48" }] },
    cols: ["Шүүлтүүр", "λ, нм", "i₁, °", "δ, °", "n (δ_min үед)"],
    view: { pos: [-2.0, 7.4, 10.6], target: [-1.9, 0.5, 0.0] },
    reset() { data = []; series = null; hold = 0; X.plotClear(); X.result(null); chartSet(); fM.color.copy(X.col(FIL[X.p.fil][2])); fh.visible = X.p.fil !== "none"; render(); X.act("ser", { disabled: false, on: false }); X.step(0); },
    onParam(k) { dirty = true;
      if (k === "fil") { fM.color.copy(X.col(FIL[X.p.fil][2])); fh.visible = X.p.fil !== "none"; if (X.p.fil !== "none") X.step(1); }
      if (k === "newton") { if (X.p.newton) { X.setParam("th", 0); X.note("2-р призм өнгөнүүдийг нийлүүлэв — дэлгэцийг 0° руу эргүүллээ"); X.step(5); } else { render(); align(true); } }
      if (k === "graph") chartSet(); if (k === "mat") { replot(); analyze(); if (!X.p.newton) X.note("Шил солигдоход хазайлт өөрчлөгдөнө — дэлгэцийн гарыг эргүүлж («Тааруулах») спектрийг олно уу"); } if (k === "i1") X.step(3); },
    onAction(k, down) {
      if (k === "dn" || k === "up") { hold = down ? (k === "up" ? 1 : -1) : 0; hT = 0; if (down) { X.setParam("th", clamp(+(X.p.th + hold * 0.05).toFixed(2), 0, 80)); dirty = true; } return; }
      if (k === "align") align(); else if (k === "rec") rec();
      else if (k === "ser") { if (X.p.newton) { X.setParam("newton", false); dirty = true; }
        const sf = X.p.fil === "none" ? "y" : X.p.fil, nf = nOf(FIL[sf][1]); // δ(i₁) цуврал: бүрэн дотоод ойлтгүй, гар хүрэх (δ ≤ 80°) өнцгүүд
        const list = X.p.graph === "lam" ? FK.map((f) => ({ f, i: null })) : [30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80].filter((i) => devA(nf, i) <= 79.5).map((i) => ({ f: sf, i }));
        series = { list, k: 0, w: 0, ph: 0 }; X.act("ser", { disabled: true, on: true }); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (hold) { hT += dt; if (hT > 0.35) { X.setParam("th", clamp(+(X.p.th + hold * 0.05).toFixed(2), 0, 80)); dirty = true; } }
      if (series) { const S = series; S.w += dt;
        if (S.ph === 0) { if (S.k >= S.list.length) { series = null; X.act("ser", { disabled: false, on: false }); } else { const it = S.list[S.k]; X.setParam("fil", it.f); fM.color.copy(X.col(FIL[it.f][2])); fh.visible = true; X.setParam("i1", it.i != null ? it.i : Math.round(iSym(FIL[it.f][1]) * 2) / 2); dirty = true; render(); align(true); S.ph = 1; S.w = 0; } }
        else if (S.w > 0.35) { rec(true); S.k++; S.ph = 0; } }
      if (dirty) render();
    },
    read: () => { const l = curL(), d = devs[l], n = nOf(l), o = off(); return [["Тусгалын өнцөг i₁", X.p.i1.toFixed(1), "°"], [`Хазайлт δ (${l} нм)`, Number.isFinite(d) ? d.toFixed(2) : "—", "°"], ["Дэлгэцийн гар", X.p.th.toFixed(2), "°"],
      ["Зураас — загалмайн зөрүү", Number.isFinite(o) ? (Math.abs(o) < 0.0005 ? "0.0" : (o * 100).toFixed(1)) : "—", "мм"], [`n(${l} нм)`, n.toFixed(4)], ["δ улаан (700) / нил ягаан (400)", `${f2(devs[700])}° / ${f2(devs[400])}°`], ["Хамгийн бага хазайлтын i₁", iSym(l).toFixed(1), "°"]]; },
    busy: () => !!series || !!hold,
    snap: () => ({ data: data.slice(-60) }),
    load(s) { if (!s) return; data = s.data || []; replot(); analyze(); },
  };
};

/* ======================= lens — цуглуулагч ба сарниулагч линз ======================= */
P.lens = (X, sub, K) => {
  // XO — лааны байрлал (дм), AX — оптик тэнхлэгийн өндөр (дм), HO — биет (лаа + дөл) өндөр, см; DA — линзийн нээлхий, см; BT — тод дүрсийн сарнилын хязгаар, см
  const T = X.T, XO = -6.0, AX = 2.0, RTOP = 0.28, HO = 4, DA = 9, BT = 0.2, SMAX = 128, PPC = 12.8;
  // Үл мэдэгдэх Y (сарниулагч): |f| ≥ 16 см — +10 см линзтэй хавсаргахад нийт F ≤ 26.7 см болж, бодит дүрс 1.28 м вандан дээр багтана (4F ≤ 128 см)
  const unkP = +(12 + Math.random() * 9).toFixed(1), unkN = -(16 + Math.random() * 7).toFixed(1);
  const LENS = { p10: ["Цуглуулагч f = +10 см", 10], p15: ["Цуглуулагч f = +15 см", 15], p20: ["Цуглуулагч f = +20 см", 20], n10: ["Сарниулагч f = −10 см", -10], n15: ["Сарниулагч f = −15 см", -15], n20: ["Сарниулагч f = −20 см", -20], X: ["Үл мэдэгдэх линз X", unkP], Y: ["Үл мэдэгдэх линз Y", unkN] };
  const fL = () => LENS[X.p.lens][1] * (X.p.lens === "X" || X.p.lens === "Y" ? 1 : fErr[X.p.lens]);
  const fErr = {}; for (const k in LENS) fErr[k] = 1 + X.rand(-0.012, 0.012);
  const Pw = () => 1 / fL() + (X.p.combo ? 1 / 10 : 0); // нийт оптик хүч, см⁻¹
  const Fe = () => (Math.abs(Pw()) < 1e-6 ? Infinity : 1 / Pw());
  /* ---- 3D: оптик вандан ---- */
  [-6.6, 6.6].forEach((x) => X.add(X.rbox(0.3, 0.12, 1.1, 0.03, "#374151"), x, 0, 0));
  X.tag(X.add(X.rbox(14.2, 0.16, 0.42, 0.03, "#a7b0bb", { m: 0.6, r: 0.35 }), 0, 0.12, 0), "Оптик вандан 1.4 м (см хуваарьтай)");
  const rul = K.tex(2048, 48, (c, w, h) => { c.fillStyle = "#e8ecf1"; c.fillRect(0, 0, w, h); c.fillStyle = "#1f2937"; for (let cm = 0; cm <= 140; cm++) { const x = 8 + cm * (w - 16) / 140, big = cm % 10 === 0; c.fillRect(x - 0.7, 0, big ? 2 : 1.2, big ? h * 0.5 : cm % 5 ? h * 0.22 : h * 0.34); if (big) txt(c, String(cm), x, h * 0.75, h * 0.4, "#1f2937", "center", 700); } });
  const rm = K.plane(14.0, 0.14, rul.tex, { lit: true }); rm.rotation.x = -Math.PI / 2; X.add(rm, 0, RTOP + 0.004, 0.14);
  const carrier = (x, h) => { const g = X.add(new T.Group(), x, RTOP, 0); g.add(X.rbox(0.5, 0.16, 0.58, 0.04, "#2b3340", { r: 0.4 })); const p = X.cyl(0.045, 0.045, h, "#c3c9d1", { m: 0.85, r: 0.25 }); p.position.y = 0.14; g.add(p); return g; };
  const AY = AX - RTOP;
  // лаа
  const cC = carrier(XO, AY - 0.16); const dish = X.cyl(0.14, 0.11, 0.04, "#9ca3af", { m: 0.7 }); dish.position.y = AY - 0.04; cC.add(dish);
  const cBody = X.cyl(0.06, 0.06, 0.28, "#fdf6e3", { r: 0.7 }); cBody.position.y = AY; cC.add(cBody);
  const wick = X.cyl(0.006, 0.006, 0.035, "#111827"); wick.position.y = AY + 0.28; cC.add(wick);
  const flame = new T.Group(); flame.position.y = AY + 0.3; cC.add(flame);
  const fo = new T.Mesh(new T.SphereGeometry(0.045, 14, 10), K.glowMat("#ff9a2e", 0.9, false)); fo.scale.set(1, 2.1, 1); fo.position.y = 0.05; flame.add(fo);
  const fi = new T.Mesh(new T.SphereGeometry(0.025, 10, 8), K.glowMat("#fff3b0", 0.95, false)); fi.renderOrder = 4; fo.renderOrder = 3; fi.scale.set(1, 1.8, 1); fi.position.y = 0.035; flame.add(fi);
  const halo = new T.Mesh(new T.SphereGeometry(0.12, 14, 10), K.glowMat("#ffcf6b", 0.07)); halo.position.y = 0.06; flame.add(halo);
  X.tag(cC, "Лаа — биет (лаа ба дөлний өндөр 4 см)");
  X.anim((dt, t) => { const f = 1 + 0.07 * Math.sin(t * 17) + 0.05 * Math.sin(t * 29); flame.scale.set(1, f, 1); flame.rotation.z = 0.04 * Math.sin(t * 7); });
  // линз (цуглуулагч / сарниулагч), хавсрах +10 см линз
  const cLn = carrier(0, AY - 0.6); const ring = new T.Mesh(new T.TorusGeometry(0.47, 0.04, 10, 40), X.mat("#1f2937", { r: 0.4, m: 0.3 })); ring.rotation.y = Math.PI / 2; ring.position.y = AY; cLn.add(ring);
  const glassM = new T.MeshPhysicalMaterial({ color: X.col("#8fd0f2"), roughness: 0.03, transparent: true, opacity: 0.55, clearcoat: 1, side: T.DoubleSide, depthWrite: false });
  const lensProf = (R, t0, te) => { const pts = []; for (let i = 0; i <= 12; i++) { const r = R * i / 12; pts.push([r, -(t0 + (te - t0) * (r / R) ** 2)]); } pts.push([R, te]); for (let i = 12; i >= 0; i--) { const r = R * i / 12; pts.push([r, t0 + (te - t0) * (r / R) ** 2]); } return pts; };
  const lConv = X.lathe(lensProf(0.45, 0.07, 0.008), glassM), lDiv = X.lathe(lensProf(0.45, 0.012, 0.07), glassM), lCombo = X.lathe(lensProf(0.45, 0.06, 0.006), glassM);
  [lConv, lDiv, lCombo].forEach((m) => { m.rotation.z = Math.PI / 2; m.position.y = AY; m.renderOrder = 3; cLn.add(m); }); lCombo.position.x = 0.13;
  const ring2 = new T.Mesh(new T.TorusGeometry(0.47, 0.025, 8, 36), X.mat("#475569", { r: 0.4 })); ring2.rotation.y = Math.PI / 2; ring2.position.set(0.13, AY, 0); cLn.add(ring2);
  X.tag(cLn, "Линз (хүрээтэй, ⌀ 9 см)");
  // дэлгэц
  const cS = carrier(2, AY - 1.1); const card = X.box(0.04, 2.1, 2.1, "#f4f4ee", { r: 0.9 }); card.position.y = AY - 1.05; cS.add(card);
  const icv = K.canvas(256, 256), ictx = icv.getContext("2d"), itex = K.ctex(icv), tcv = K.canvas(256, 256), tctx = tcv.getContext("2d");
  const img = K.plane(2.0, 2.0, itex); img.rotation.y = -Math.PI / 2; img.position.set(-0.024, AY, 0); cS.add(img); X.tag(cS, "Цагаан дэлгэц (20 × 20 см)");
  // фокусын тэмдэг, тэнхлэг, 3D туяа, хуурмаг дүрс
  const fm = [0, 1].map(() => X.add(X.box(0.05, 0.22, 0.46, "#f59e0b"), 0, RTOP, 0)); const lblF = fm.map((m) => X.label("F", m, { cls: "hot" }));
  const axis = K.beam("#94a3b8", { solid: true, r: 0.005, op: 0.5 }); axis.set([XO - 0.4, AX, 0], [7.05, AX, 0]);
  const RC3 = ["#ef4444", "#16a34a", "#2563eb"], rin = RC3.map((c) => K.beam(c, { solid: true, r: 0.012, op: 0.95 })), rout = RC3.map((c) => K.beam(c, { solid: true, r: 0.012, op: 0.95 })), rvi = RC3.map((c) => K.beam(c, { solid: true, r: 0.007, op: 0.55 }));
  rvi.forEach((b) => { b.mesh.material.depthTest = false; b.mesh.renderOrder = 7; });
  const drawCandle = (c, cx, cy, hp, lw) => { // cy — суурийн y, дээш нь hp пикселийн өндөр (канвасын y доошоо)
    const bw = hp * 0.22, bh = hp * 0.66; c.fillStyle = "rgba(255,244,214,.35)"; c.fillRect(cx - bw / 2, cy - bh, bw, bh);
    const fy = cy - bh, fh = hp * 0.34; c.fillStyle = "#ffd27a"; c.beginPath(); c.moveTo(cx, fy - fh); c.quadraticCurveTo(cx + fh * 0.45, fy - fh * 0.3, cx, fy); c.quadraticCurveTo(cx - fh * 0.45, fy - fh * 0.3, cx, fy - fh); c.fill();
    c.fillStyle = "#fffbe8"; c.beginPath(); c.ellipse(cx, fy - fh * 0.32, fh * 0.12, fh * 0.24, 0, 0, TAU); c.fill(); void lw; };
  const vtx = K.tex(64, 256, (c) => { c.clearRect(0, 0, 64, 256); c.globalAlpha = 0.75; drawCandle(c, 32, 250, 244); c.globalAlpha = 1; });
  const vimg = K.plane(1, 1, vtx.tex, { tr: true, side: 2 }); vimg.renderOrder = 7; vimg.material.depthTest = false; X.g.add(vimg); vimg.visible = false;
  const lblV = X.label("Хуурмаг дүрс", vimg), lblU = X.label("", [0, 0, 0], { cls: "big" });
  const ovR = X.overlay({ title: "Туяаны зураглал · дэлгэц дээрх дүрс", w: 330, h: 124 }), ovS = { ctx: ovR.ctx, W: 104, H: 104, title() {} };
  /* ---- оптик ---- */
  let dC = 30, sC = 25, dirty = true, data = [], cfgs = [], series = null, wait = 0;
  const sEff = () => Math.min(X.p.s, SMAX - X.p.d);
  const blur = (u, s) => DA / 2 * Math.abs(1 - s * (Pw() - 1 / u));
  const sharp = () => 1 / (1 + (blur(dC, sC) / (0.8 * BT)) ** 2);
  const imgD = (u) => { const q = Pw() - 1 / u; return Math.abs(q) < 1e-9 ? Infinity : 1 / q; }; // d′ (+ бодит, − хуурмаг)
  function renderScreen() {
    const u = dC, s = sC, b = blur(u, s), M = s / u, hp = HO * M * PPC, bp = b * PPC;
    const n = clamp(Math.round(256 / Math.max(1, bp / 1.3)), 4, 256), k = n / 256, al = clamp(1.3 / (0.5 + 0.8 * M), 0.25, 1) * clamp(4 / (4 + bp), 0.06, 1);
    tctx.setTransform(1, 0, 0, 1, 0, 0); tctx.clearRect(0, 0, 256, 256); tctx.setTransform(k, 0, 0, -k, 0, 256 * k); // урвуу
    drawCandle(tctx, 128, 128, Math.max(hp, 2 / k));
    ictx.globalAlpha = 1; ictx.fillStyle = "#bdbab0"; ictx.fillRect(0, 0, 256, 256); ictx.imageSmoothingEnabled = true; ictx.imageSmoothingQuality = "high";
    ictx.globalAlpha = al; ictx.drawImage(tcv, 0, 0, n, n, 0, 0, 256, 256); ictx.globalAlpha = al * 0.6; ictx.drawImage(tcv, 0, 0, n, n, 0, 0, 256, 256); ictx.globalAlpha = 1;
    itex.needsUpdate = true; const zm = hp < 60 ? 2 : 1; const oc = ovR.ctx; oc.fillStyle = "#0b1020"; oc.fillRect(222, 0, 108, 124); oc.drawImage(icv, 128 - 128 / zm, 128 - 128 / zm, 256 / zm, 256 / zm, 225, 4, 102, 102); txt(oc, zm > 1 ? "дэлгэц (×2)" : "дэлгэц", 276, 116, 10, "#94a3b8", "center", 700);
  }
  function drawRays() {
    const c = ovR.ctx, W0 = 220, H0 = ovR.H, u = dC, P0 = Pw(), F = Fe(), dp = imgD(u), s = sC, h = HO;
    const xs = [-u - 3, s + 3, 8]; if (Number.isFinite(F)) xs.push(-Math.abs(F) - 3, Math.abs(F) + 3); if (Number.isFinite(dp) && Math.abs(dp) < 250) xs.push(dp - 3, dp + 3);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), hi = Number.isFinite(dp) && Math.abs(dp) <= 250 ? Math.min(40, Math.max(h, Math.abs(h * dp / u))) : h, ym = Math.max(DA / 2, hi) * 1.25 + 1;
    const X0 = (x) => 8 + (x - x0) / (x1 - x0) * (W0 - 16), Y0 = (y) => H0 / 2 - y / ym * (H0 / 2 - 10);
    c.save(); c.beginPath(); c.rect(0, 0, W0, H0); c.clip(); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W0, H0); c.lineCap = "round";
    c.strokeStyle = "#475569"; c.lineWidth = 1; c.beginPath(); c.moveTo(0, Y0(0)); c.lineTo(W0, Y0(0)); c.stroke();
    // дэлгэцийн байрлал
    c.strokeStyle = "rgba(226,232,240,.35)"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(X0(s), 8); c.lineTo(X0(s), H0 - 8); c.stroke(); c.setLineDash([]);
    // линз
    const lx = X0(0), ly = Y0(DA / 2), conv = P0 > 0;
    c.strokeStyle = "rgba(125,211,252,.45)"; c.lineWidth = 1; c.setLineDash([2, 3]); c.beginPath(); c.moveTo(lx, 4); c.lineTo(lx, H0 - 4); c.stroke(); c.setLineDash([]); // линзийн гол хавтгайн үргэлжлэл (байгуулалтын туяа линзийн ирмэгээс гадуур өнгөрч болно)
    c.strokeStyle = "#7dd3fc"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx, Y0(-DA / 2)); c.stroke();
    [[ly, 1], [Y0(-DA / 2), -1]].forEach(([yy, sg]) => { c.beginPath(); const d = conv ? sg : -sg; c.moveTo(lx - 6, yy + d * 6); c.lineTo(lx, yy); c.lineTo(lx + 6, yy + d * 6); c.stroke(); });
    if (Number.isFinite(F)) [-1, 1].forEach((sg) => { const fx = X0(sg * Math.abs(F)); c.fillStyle = "#f59e0b"; c.beginPath(); c.arc(fx, Y0(0), 3, 0, TAU); c.fill(); txt(c, sg < 0 ? "F" : "F′", fx, Y0(0) + 12, 11, "#f59e0b", "center", 800);
      const f2x = X0(sg * 2 * Math.abs(F)); if (f2x > 4 && f2x < W0 - 4) { c.fillStyle = "#94a3b8"; c.beginPath(); c.arc(f2x, Y0(0), 2, 0, TAU); c.fill(); txt(c, "2F", f2x, Y0(0) + 12, 10, "#94a3b8", "center", 700); } });
    // биет
    const arrow = (x, y, col, dash) => { c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2.5; c.setLineDash(dash ? [4, 3] : []); c.beginPath(); c.moveTo(X0(x), Y0(0)); c.lineTo(X0(x), Y0(y)); c.stroke(); c.setLineDash([]); const sg = y >= 0 ? 1 : -1; c.beginPath(); c.moveTo(X0(x), Y0(y)); c.lineTo(X0(x) - 4, Y0(y) + sg * 7); c.lineTo(X0(x) + 4, Y0(y) + sg * 7); c.closePath(); c.fill(); };
    arrow(-u, h, "#fbbf24"); txt(c, "Лаа", X0(-u), Y0(h) - 8, 10, "#fbbf24", "center", 700);
    // гурван гол туяа
    const ms = [0, -h / u]; if (Number.isFinite(F) && Math.abs(u - F) > 0.05) ms.push(-h / (u - F));
    ms.forEach((m, i) => { const y0 = h + m * u, mo = m - y0 * P0, col = RC3[i];
      if (Math.abs(y0) > ym * 1.2) return;
      c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath(); c.moveTo(X0(-u), Y0(h)); c.lineTo(lx, Y0(y0)); const xe = x1; c.lineTo(X0(xe), Y0(y0 + mo * xe)); c.stroke();
      if (Number.isFinite(dp) && dp < 0) { c.setLineDash([3, 3]); c.globalAlpha = 0.7; c.beginPath(); c.moveTo(lx, Y0(y0)); c.lineTo(X0(x0), Y0(y0 + mo * x0)); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; } });
    if (Number.isFinite(dp) && Math.abs(dp) <= FAR && Math.abs(dp) < (x1 - x0) * 2) { const hy = -h * dp / u; arrow(dp, clamp(hy, -ym, ym), "#c084fc", dp < 0); txt(c, dp < 0 ? "хуурмаг дүрс" : "бодит дүрс", clamp(X0(dp), 42, W0 - 42), Y0(clamp(hy, -ym, ym)) + (hy >= 0 ? -8 : 10), 10, "#c084fc", "center", 700); }
    else txt(c, "Дүрс үүсэхгүй (туяа параллель)", W0 / 2, 12, 11, "#c084fc", "center", 700);
    c.restore();
  }
  function place() {
    const u = dC / 10, s = sC / 10, xl = XO + u, xs = xl + s, show = !!X.p.rays, F = Fe(), unk = X.p.lens === "X" || X.p.lens === "Y", P0 = Pw();
    cLn.position.x = xl; cS.position.x = xs; const conv = fL() > 0; lConv.visible = conv; lDiv.visible = !conv; lCombo.visible = ring2.visible = !!X.p.combo;
    const fa = Math.abs(fL()); lConv.scale.y = clamp(12 / fa, 0.6, 1.6); lDiv.scale.y = clamp(12 / fa, 0.6, 1.6);
    fm.forEach((m, i) => { m.position.x = xl + (i ? 1 : -1) * (Number.isFinite(F) ? Math.abs(F) / 10 : 99); m.visible = !unk && Number.isFinite(F) && Math.abs(m.position.x) < 7; lblF[i].show(m.visible); });
    const dp = imgD(dC), virt = Number.isFinite(dp) && dp < 0, Ot = [XO, AX + HO / 10, 0], h = HO / 10;
    const ms = [0, -h / u]; if (Number.isFinite(F) && Math.abs(dC - F) > 0.05) ms.push(-h / (u - F / 10));
    for (let k = 0; k < 3; k++) { const m = ms[k]; if (m === undefined || !show) { rin[k].set(Ot, Ot, 0); rout[k].set(Ot, Ot, 0); rvi[k].set(Ot, Ot, 0); continue; }
      const y0 = h + m * u, mo = m - y0 * P0 * 10, ok = Math.abs(y0) <= 0.45, Pk = [xl, AX + y0, 0], xe = Math.min(xs, 7.0) - xl;
      rin[k].set(Ot, Pk, ok ? 1 : 0); rout[k].set(Pk, [xl + xe, AX + y0 + mo * xe, 0], ok ? 1 : 0);
      const vx = Math.max(dp / 10, XO - 4.5 - xl); rvi[k].set(Pk, [xl + vx, AX + y0 + mo * vx, 0], ok && virt ? 1 : 0); }
    const hv = h * Math.abs(dp / dC); vimg.visible = show && virt && xl + dp / 10 > XO - 4.5 && hv < 2.5; lblV.show(vimg.visible);
    if (vimg.visible) { vimg.scale.set(Math.max(0.12, hv * 0.26), hv * 1.04, 1); vimg.position.set(xl + dp / 10, AX + hv / 2, 0.02); }
    lblU.pos[0] = xl; lblU.pos[1] = AX + 0.75; lblU.set(`d = ${dC.toFixed(1)} см · дэлгэц ${sC.toFixed(1)} см`);
  }
  const FAR = 250; // |d′| > 2.5 м: биет фокус дээр (d ≈ F) — гарах туяа бараг параллель, дүрс «хязгааргүйд»
  const mns = (v, d = 1) => (v < 0 ? "−" : "") + Math.abs(v).toFixed(d);
  const nature = (u) => { const dp = imgD(u); if (!Number.isFinite(dp) || Math.abs(dp) > FAR) return "Дүрс үүсэхгүй (d ≈ F: туяа параллель)"; if (dp < 0) return "Хуурмаг, шулуун, " + (Math.abs(dp) / u > 1.02 ? "томорсон" : "жижгэрсэн"); const M = dp / u; return "Бодит, урвуу, " + (M > 1.05 ? "томорсон" : M < 0.95 ? "жижгэрсэн" : "ижил хэмжээтэй"); };
  const moved = () => Math.abs(dC - X.p.d) < 0.05 && Math.abs(sC - sEff()) < 0.05;
  const cfgKey = () => X.p.lens + (X.p.combo ? "+10" : ""), cfgName = (k) => LENS[k.replace("+10", "")][0].replace("Цуглуулагч ", "").replace("Сарниулагч ", "").replace("Үл мэдэгдэх линз ", "") + (k.endsWith("+10") ? " ⊕ +10" : "");
  function replot() { if (!cfgs.length) return; X.chartCfg({ series: cfgs.map((k) => ({ n: cfgName(k) })) }); cfgs.forEach((k, i) => X.plotSet(i, data.filter((d) => d.k === k && d.v > 0).map((d) => [+(100 / d.u).toFixed(3), +(100 / d.v).toFixed(3)]).sort((a, b) => a[0] - b[0]))); }
  function focus(quiet) {
    const u = X.p.d, dp = imgD(u);
    if (!Number.isFinite(dp) || dp <= 0) { if (!quiet) X.note(fL() < 0 && !X.p.combo ? "Сарниулагч линз бодит дүрс үүсгэхгүй — дүрс дэлгэц дээр буухгүй (линзээр харж хуурмаг дүрсийг ажиглана)" : Pw() <= 1e-6 ? "Хоёр линзийн нийт оптик хүч ≤ 0 — бодит дүрс үүсэхгүй" : "d ≤ F үед бодит дүрс үүсэхгүй — лааг линзээс холдуулна уу", true); return false; }
    if (u + dp > SMAX || dp > 110) { if (!quiet) X.note("Дүрс вандангийн гадна үүснэ — лааг линзээс холдуулна уу", true); return false; }
    X.setParam("s", clamp(Math.round((dp + X.noise(0.004 * dp + 0.08)) * 2) / 2, 5, 110)); dirty = true; X.step(2); return true;
  }
  function rec() {
    if (!moved()) { X.note("Линз, дэлгэц байрандаа очихыг хүлээнэ үү", true); return false; }
    const u = X.p.d, s = sEff(), dp = imgD(u), k = cfgKey();
    if (!Number.isFinite(dp) || Math.abs(dp) > FAR) { data.push({ k, u, v: 0 }); X.row([cfgName(k), u.toFixed(1), "∞", (100 / u).toFixed(2), "0", "—", nature(u)]); return true; }
    if (dp <= 0) { // хуурмаг дүрс: дэлгэцээр хэмжих боломжгүй. Мэдэгдэж буй линзэд томьёогоор тооцсон утгыг хаалтанд (сөрөг d′) бичнэ; үл мэдэгдэх линзэд «—»
      const calc = X.p.lens !== "X" && X.p.lens !== "Y"; data.push({ k, u, v: 0 });
      X.row([cfgName(k), u.toFixed(1), calc ? `(${mns(dp)})` : "—", (100 / u).toFixed(2), calc ? `(${mns(100 / dp, 2)})` : "—", calc ? `(${(Math.abs(dp) / u).toFixed(2)})` : "—", nature(u)]);
      X.note(calc ? "Хуурмаг дүрс дэлгэц дээр буухгүй. Хаалтан дахь d′, Γ — нимгэн линзийн томьёогоор тооцсон утга (d′ < 0)" : "Хуурмаг дүрс дэлгэц дээр буухгүй — d′-г шууд хэмжих боломжгүй"); X.step(4); return true; }
    if (blur(u, s) > BT) { X.note("Дүрс тод биш — дэлгэцийг шилжүүлж тодруулна уу («Тодруулах»)", true); return false; }
    const M = s / u * (1 + X.noise(0.015)); data.push({ k, u, v: s }); if (!cfgs.includes(k)) cfgs.push(k);
    X.row([cfgName(k), u.toFixed(1), s.toFixed(1), (100 / u).toFixed(2), (100 / s).toFixed(2), M.toFixed(2), nature(u)]);
    X.step(3); replot(); analyze(); return true;
  }
  function analyze() {
    const k = cfgKey(), ds = data.filter((d) => d.k === k && d.v > 0); if (new Set(ds.map((d) => d.u)).size < 3) return;
    const f = X.linfit(ds.map((d) => [100 / d.u, 100 / d.v])); if (!f || f.b <= 0) return; X.step(5);
    const F = 100 / f.b, lk = k.replace("+10", ""), nom = LENS[lk][1]; let h = `1/d′ – 1/d шулууны налалт ${mns(f.a, 3)} (онол −1), 1/d′ тэнхлэгийг огтлох цэг D = 1/F = ${f.b.toFixed(2)} дптр ⇒ <b>F = ${F.toFixed(1)} см</b>. `;
    if (k.endsWith("+10")) { const D2 = f.b - 10, f2v = 100 / D2; h += `Нягт хавсаргасан хоёр линзийн оптик хүч нийлбэрээр тодорхойлогдоно: D = D₁ + D₂ (D₁ = +10 дптр — хавсаргасан линз) ⇒ D₂ = ${f.b.toFixed(2)} − 10 = ${mns(D2, 2)} дптр, <b>f₂ = ${mns(f2v)} см</b>` + (lk === "X" || lk === "Y" ? ` (жинхэнэ утга ${mns(nom)} см, зөрүү ${pct(f2v, nom)}).` : ` (нэрлэсэн ${mns(nom, 0)} см).`) + (D2 < 0 ? " Сөрөг оптик хүч — сарниулагч линз." : ""); }
    else h += lk === "X" || lk === "Y" ? `Үл мэдэгдэх линзийн жинхэнэ f = ${nom} см (зөрүү ${pct(F, nom)}).` : `Нэрлэсэн f = ${nom} см (зөрүү ${pct(F, nom)}).`;
    X.result(h + " d > 2F — жижгэрсэн, F < d < 2F — томорсон бодит дүрс; d < F болон сарниулагч линзэд — хуурмаг, шулуун дүрс.");
  }
  const tk = every(14);
  return {
    title: "Цуглуулагч ба сарниулагч линзээр дүрс байгуулах",
    goal: "Оптик вандан дээр лаа, линз, дэлгэцээр цуглуулагч ба сарниулагч линзийн өгөх дүрсийг судлах; гурван гол туяагаар дүрс байгуулах; нимгэн линзийн томьёо 1/F = 1/d + 1/d′, өсгөлтийг шалгах; үл мэдэгдэх линзийн фокусын зайг, мөн сарниулагч линзийнхийг цуглуулагч линзтэй хавсаргаж тодорхойлох.",
    kit: ["Оптик вандан 1.4 м (см хуваарьтай), гулсагч суурь 3 ш", "Лаа (биет, 4 см)", "Цуглуулагч линз f = +10, +15, +20 см", "Сарниулагч линз f = −10, −15, −20 см", "Үл мэдэгдэх линз X, Y", "Хавсрах цуглуулагч линз +10 см", "Цагаан дэлгэц"],
    theory: "<p>Нимгэн линзийн томьёо: <b>1/F = 1/d + 1/d′</b> (d — биетийн зай, d′ — дүрсийн зай; бодит дүрсэд d′ &gt; 0, хуурмагт d′ &lt; 0). Цуглуулагч линзэд F &gt; 0, сарниулагч линзэд F &lt; 0. Оптик хүч <b>D = 1/F</b> (дптр, F метрээр). Өсгөлт <b>Γ = H/h = |d′|/d</b>.</p><p>Гурван гол туяа: ① гол тэнхлэгтэй параллель туяа линзийн дараа фокусыг дайрна (сарниулагч линзэд — урд фокусаас гарч буй мэт сарнина); ② оптик төвийг дайрсан туяа хугарахгүй; ③ урд фокусыг дайрсан (сарниулагч линзэд — цаад фокус руу чиглэсэн) туяа линзийн дараа гол тэнхлэгтэй параллель болно.</p><p>Цуглуулагч линз: d &gt; 2F — бодит, урвуу, жижгэрсэн; F &lt; d &lt; 2F — бодит, урвуу, томорсон; d &lt; F — хуурмаг, шулуун, томорсон (томруулагч шил). Сарниулагч линз үргэлж хуурмаг, шулуун, жижгэрсэн дүрс өгнө — дэлгэц дээр буухгүй.</p><p>Хавсарсан линзийн оптик хүч: <b>D = D₁ + D₂</b>. Сарниулагч линзийг +10 дптр-ийн линзтэй хавсаргаж нийт D-г хэмжээд D₂ = D − D₁-ээр олно.</p>",
    safety: "Лааны дөлөнд үс, хувцас, цаас бүү ойртуул; лааг тогтвортой суурьтай тавина. Линзийг ирмэгээс нь барина. Линзээр нар луу бүү хар.",
    steps: ["Линзээ сонгож лаанаас d зайд байрлуулна", "Дэлгэцийг шилжүүлж лааны дүрсийг хамгийн тод болгоно («Тодруулах»)", "Туяаны зураглалаар дүрсийн шинжийг тайлбарлана", "«Бүртгэх» — d, d′, өсгөлтийг тэмдэглэж 5-аас дээш d-д давтана («Цуврал»)", "Сарниулагч линз, d &lt; F үед хуурмаг дүрсийг ажиглана (дэлгэц дээр дүрс буухгүй)", "1/d′–1/d графикаас F-ийг олно; сарниулагч линзийг +10 см линзтэй хавсаргаж түүний f-ийг тодорхойлно"],
    params: [{ k: "lens", n: "Линз", opts: Object.entries(LENS).map(([k, v]) => [k, v[0]]), v: "p15" }, { k: "combo", n: "+10 см линз хавсаргах", bool: true, v: false },
      { k: "d", n: "Лаа–линзийн зай d", u: "см", min: 5, max: 70, step: 0.5, v: 30 }, { k: "s", n: "Линз–дэлгэцийн зай", u: "см", min: 5, max: 110, step: 0.5, v: 25 }, { k: "rays", n: "Туяаг 3D-д харуулах", bool: true, v: true }],
    actions: [{ k: "foc", n: "Тодруулах", icon: "eye", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "ser", n: "Цуврал (6 байрлал)", icon: "timer" }],
    chart: { x: "1/d, м⁻¹", y: "1/d′, м⁻¹", type: "both", series: [{ n: "+15 см" }] },
    cols: ["Линз", "d, см", "d′, см", "1/d, м⁻¹", "1/d′, м⁻¹", "Өсгөлт Γ", "Дүрсийн шинж"],
    view: { pos: [-8.6, 5.4, 14.0], target: [-0.9, 1.3, 0] },
    reset() { dC = X.p.d; sC = sEff(); data = []; cfgs = []; series = null; X.plotClear(); X.result(null); X.act("ser", { disabled: false, on: false }); place(); renderScreen(); drawRays(); dirty = false; X.step(0); },
    onParam(k) { dirty = true; if ((k === "d" || k === "s") && X.p.s > SMAX - X.p.d) X.setParam("s", SMAX - X.p.d); if (k === "d") X.step(0); if (k === "s") X.step(1);
      if (k === "lens" || k === "combo") { replot(); X.result(null); analyze(); if (fL() < 0 && !X.p.combo) X.step(4); } },
    onAction(k) {
      if (k === "foc") focus(); else if (k === "rec") rec();
      else if (k === "ser") { const F = Fe(); if (!Number.isFinite(F) || F <= 0) { X.note(fL() < 0 ? "Сарниулагч линз бодит дүрс өгөхгүй — «+10 см линз хавсаргах»-ыг асаана уу" : "Нийт оптик хүч ≤ 0 — бодит дүрс үүсэхгүй", true); return; }
        const cand = []; for (let u = Math.ceil(F * 1.15 * 2) / 2; u <= 70; u += 0.5) { const dp = imgD(u); if (dp > 0 && dp <= 110 && u + dp <= SMAX) cand.push(u); }
        if (cand.length < 3) { X.note("Энэ линзээр вандан дээр хангалттай байрлал олдсонгүй", true); return; }
        const us = [0, 1, 2, 3, 4, 5].map((i) => cand[Math.round(i * (cand.length - 1) / 5)]); series = { us: [...new Set(us)], i: 0, go: false }; X.act("ser", { disabled: true, on: true }); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.05);
      if (series) {
        if (!series.go) { if (series.i >= series.us.length) { series = null; X.act("ser", { disabled: false, on: false }); } else { X.setParam("d", series.us[series.i]); if (X.p.s > SMAX - X.p.d) X.setParam("s", SMAX - X.p.d); if (!focus(true)) series.i++; else { series.go = true; wait = 0; } } }
        else if ((wait += dt) > 0.25 && moved()) { rec(); series.i++; series.go = false; }
      }
      const tu = X.p.d, ts = sEff(), kk = 1 - Math.exp(-dt * 9);
      if (dC !== tu || sC !== ts) { dC = Math.abs(tu - dC) < 0.02 ? tu : lerp(dC, tu, kk); sC = Math.abs(ts - sC) < 0.02 ? ts : lerp(sC, ts, kk); dirty = true; place(); }
      if (dirty && tk(dt)) { dirty = dC !== tu || sC !== ts; place(); renderScreen(); drawRays(); }
    },
    read: () => { const u = X.p.d, s = sEff(), dp = imgD(u), real = Number.isFinite(dp) && dp > 0, F = Fe(), unk = X.p.lens === "X" || X.p.lens === "Y";
      // Үл мэдэгдэх линзэд тооцоолсон Γ-г харуулахгүй (Γ, d-ээс f шууд олдоно) — зөвхөн тод дүрстэй үед хэмжсэн Γ = d′/d
      const far = !Number.isFinite(dp) || Math.abs(dp) > FAR, G0 = far ? "—" : unk ? (real && blur(u, s) <= BT ? (s / u).toFixed(2) : "?") : (Math.abs(dp) / u).toFixed(2);
      return [["Лааны зай d", u.toFixed(1), "см"], ["Дэлгэцийн зай", s.toFixed(1), "см"], ["Фокусын зай F", unk ? "?" : Number.isFinite(F) ? mns(F) : "∞", "см"], ["Оптик хүч D", unk ? "?" : mns(Pw() * 100, 2), "дптр"], ["Тод байдал", real && !far ? (sharp() * 100).toFixed(0) : "0", "%"], ["Дүрсийн шинж", nature(u)], ["Өсгөлт Γ", G0, "×"]]; },
    busy: () => !!series || !moved(),
    snap: () => ({ data: data.slice(-60), cfgs, unkP: LENS.X[1], unkN: LENS.Y[1], fe: fErr }),
    load(s) { if (!s) return; data = s.data || []; cfgs = s.cfgs || []; if (s.unkP) LENS.X[1] = s.unkP; if (s.unkN) LENS.Y[1] = s.unkN; if (s.fe) for (const k in fErr) if (Number.isFinite(s.fe[k])) fErr[k] = s.fe[k]; dirty = true; replot(); analyze(); },
  };
};

/* ======================= бүртгэл ======================= */
L.sim("sphys", (X, mode, sub) => { const f = P[mode] || P.buoy; return f(X, sub || "", kit(X)); });
})();
