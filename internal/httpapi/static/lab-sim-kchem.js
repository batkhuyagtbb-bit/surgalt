/* surgalt.mn — лабораторийн хөдөлгүүр (сургуулийн хими, 6–12-р анги): kchem
   Горимууд: prop (бодисын шинж чанар), conc (уусмал бэлтгэх), sat (уусалт ба температур), ind (pH индикатор),
   signs (урвалын шинж тэмдэг), metal (металлын идэвхийн эгнээ), mol (молекулын 3D загвар), mole (молийн тооцоо),
   flame (дөлийн өнгөний сорил), ion (ион таних урвал).  Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = Math.min(1, Math.max(0, t)); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const c01 = (v) => Math.max(0, Math.min(1, v));
const ease = (k) => k * k * (3 - 2 * k);
const NA = 6.022e23, WATER = "#dcebfa";
const sup = (n) => String(n).replace(/[-0-9]/g, (c) => "⁻⁰¹²³⁴⁵⁶⁷⁸⁹"["-0123456789".indexOf(c)]);
const sci = (v) => { if (!v) return "0"; const e = Math.floor(Math.log10(v)); return (v / 10 ** e).toFixed(2) + "·10" + sup(e); };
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
    run(dt) { let left = dt, n = 0; while (q.length && left > 0 && n++ < 24) { const a = q[0]; a.t += left; const k = a.d > 0 ? Math.min(1, a.t / a.d) : 1; if (a.fn) a.fn(ease(k), k); if (k >= 1) { left = Math.max(0, a.t - a.d); q.shift(); if (a.done) a.done(); } else left = 0; } },
    busy: () => q.length > 0,
    clear() { q.length = 0; },
    pend: [], // завгүй үед дарсан товчнууд — дараалалд орж, өмнөх үйлдэл дуусмагц гүйцэтгэгдэнэ
    defer(k) { if (q.length) { if (K.pend.length < 4 && K.pend[K.pend.length - 1] !== k) K.pend.push(k); return true; } return false; },
    next(fn) { if (!q.length && K.pend.length) fn(K.pend.shift()); },
    // шингэний өнгийг зөөлөн шилжүүлэх
    fade(v, hex, op, k) { v._c = v._c ? mix(v._c, hex, k) : hex; v._o = v._o == null ? op : v._o + (op - v._o) * k; v.setColor(v._c, v._o); },
    liq(v, hex, op) { v._c = hex; v._o = op; v.setColor(hex, op); },
    // өөрийн (хуваалцдаггүй) материал — өнгийг нь кадр бүр өөрчилж болно
    own(hex, o = {}) { const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 }); if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 0; } if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; } return m; },
    paint(m, hex) { m.color.set(hex).convertSRGBToLinear(); },
    // электрон жин → {g, panY, panZ, show("12.34 g")}
    balance() {
      const g = new T.Group(); let last = null;
      g.add(X.rbox(2.5, 0.4, 2.2, 0.1, "#eef2f7", { r: 0.5 }));
      const con = X.rbox(2.5, 0.62, 0.8, 0.1, "#e2e8f0", { r: 0.5 }); con.position.z = 1.45; g.add(con);
      const stem = X.cyl(0.14, 0.14, 0.14, "#64748b", { m: 0.6 }); stem.position.y = 0.4; g.add(stem);
      const pan = X.cyl(0.95, 0.95, 0.05, "#d7dce3", { m: 0.85, r: 0.22, seg: 40 }); pan.position.y = 0.53; g.add(pan);
      const bez = X.rbox(1.62, 0.44, 0.04, 0.03, "#111827"); bez.position.set(0, 0.1, 1.85); g.add(bez);
      const scr = X.screen(1.5, 0.34, { px: 360 }); scr.mesh.position.set(0, 0.32, 1.875); g.add(scr.mesh);
      [-1.0, 1.0].forEach((x) => { const b = X.cyl(0.07, 0.07, 0.04, x < 0 ? "#0ea5e9" : "#f59e0b"); b.rotation.x = Math.PI / 2; b.position.set(x, 0.32, 1.86); g.add(b); });
      return { g, panY: 0.58, show(s) { if (s !== last) { last = s; scr.set(s); } } };
    },
    // шилэн (спиртэн) термометр 0–100 °C → {g, set(°C)}; эх нь бөмбөлөг. Шкалын зураас, тоо нь баганатай нэг томьёогоор:
    //   y(t) = h·(0.14 + 0.72·t/100) — канвас дээр нэг удаа зурна (кадр бүр шинэчлэхгүй)
    thermo(h = 3.4) {
      const g = new T.Group(); const gl = X.cyl(0.05, 0.05, h, X.glass(), { seg: 12 }); gl.renderOrder = 2; g.add(gl);
      g.add(X.sphere(0.085, "#dc2626", { seg: 12 }));
      const back = X.box(0.2, h * 0.86, 0.012, "#f8fafc", { r: 0.6 }); back.position.set(0.05, h * 0.13, -0.05); g.add(back);
      const c = X.cyl(0.02, 0.02, 1, "#dc2626", { seg: 8, e: "#7f1d1d", ei: 0.4 }); g.add(c);
      const yt = (t) => h * (0.14 + 0.72 * t / 100), y0 = h * 0.13, y1 = h * 0.99, pw = 0.12, ph = y1 - y0, W = 64, H = Math.round(W * ph / pw);
      const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const cx = cv.getContext("2d"), py = (t) => (y1 - yt(t)) / ph * H;
      cx.strokeStyle = cx.fillStyle = "#334155"; cx.textBaseline = "middle"; cx.textAlign = "left"; cx.font = "800 20px Manrope, system-ui, sans-serif";
      for (let t = 0; t <= 100; t += 2) { const y = py(t), big = t % 10 === 0; cx.lineWidth = big ? 3 : 1.6; cx.beginPath(); cx.moveTo(0, y); cx.lineTo(W * (big ? 0.34 : t % 10 === 5 ? 0.24 : 0.15), y); cx.stroke(); if (t % 20 === 0) cx.fillText(String(t), W * 0.38, y); }
      const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
      const sc = new T.Mesh(new T.PlaneGeometry(pw, ph), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false }));
      sc.position.set(0.03 + pw / 2, (y0 + y1) / 2, -0.043); sc.renderOrder = 3; g.add(sc);
      return { g, set(t) { c.scale.y = yt(c01(t / 100) * 100); } };
    },
    // нунтгийн овоолго (хагас бөмбөлөг, суурь y=0)
    pile(hex, r = 0.3, k = 0.5) { const m = new T.Mesh(new T.SphereGeometry(1, 18, 8, 0, 6.2832, 0, 1.5708), X.mat(hex, { r: 0.95 })); m.scale.set(r, r * k, r); return m; },
    // цагны шил / жигнүүрийн аяга
    watch(r = 0.5, c) { const m = X.lathe([[0, 0], [r * 0.6, 0.015], [r, 0.11], [r * 0.97, 0.13], [r * 0.58, 0.04], [0, 0.025]], c || X.glass()); if (!c) m.renderOrder = 2; return m; },
    // бодисын шилэн сав (шошготой)
    jar(hex, label, o = {}) {
      const g = new T.Group(), r = o.r || 0.36, h = o.h || 0.85;
      const body = X.cyl(r, r, h, X.glass(), { seg: 28 }); body.renderOrder = 2; g.add(body);
      const fill = X.cyl(r * 0.9, r * 0.9, h * (o.fill ?? 0.6), hex, { r: 0.9 }); fill.position.y = 0.03; g.add(fill);
      if (o.lid !== false) { const lid = X.cyl(r * 1.06, r * 1.06, 0.14, o.lid || "#1f2937", { r: 0.5 }); lid.position.y = h; g.add(lid); }
      if (label) { const t = X.text(label, { w: 0.135 * (label.length + 1.2), size: 54, bg: "#fffbeb" }); t.position.set(0, h * 0.42, r + 0.02); g.add(t); }
      return g;
    },
    // халбага/шпатель — эх нь халбаганы толгой; load — зөөж буй бодис
    spoon() {
      const g = new T.Group(); const h = X.cyl(0.025, 0.025, 1.3, "#c7ccd4", { m: 0.85, r: 0.25, seg: 10 }); h.rotation.z = -Math.PI / 2 + 0.35; g.add(h);
      const b = X.sphere(1, "#c7ccd4", { m: 0.85, r: 0.25, seg: 14 }); b.scale.set(0.13, 0.03, 0.1); g.add(b);
      const load = K.pile("#ffffff", 0.1, 0.6); load.position.y = 0.02; load.visible = false; g.add(load);
      return { g, load, fill(hex) { load.material = X.mat(hex, { r: 0.95 }); load.visible = true; }, empty() { load.visible = false; } };
    },
    // дусаагуур (резинэн толгойтой) — эх нь үзүүр
    dropper(hex = "#b45309") {
      const g = new T.Group(); const t = X.lathe([[0.012, 0], [0.04, 0.25], [0.04, 0.95], [0.055, 0.97]], X.glass(), { seg: 14 }); t.renderOrder = 2; g.add(t);
      const liq = X.cyl(0.026, 0.026, 0.5, K.own(hex, { op: 0.85 }), { seg: 10 }); liq.position.y = 0.22; g.add(liq);
      const bulb = X.sphere(1, "#7c2d12", { r: 0.7, seg: 14 }); bulb.scale.set(0.1, 0.17, 0.1); bulb.position.y = 1.1; g.add(bulb);
      return { g, liq };
    },
    // жижиг ширхгүүдийн сан (унах мөхлөг): n ширхэг
    grains(n = 12, r = 0.04) {
      const list = Array.from({ length: n }, () => { const m = X.sphere(r, "#ffffff", { seg: 8 }); m.visible = false; X.g.add(m); return { m, v: 0, on: false, floor: 0, slow: 0 }; });
      return { drop(x, y, z, hex, floor, slowY, spread = 0.22) { const mt = X.mat(hex, { r: 0.9 }); list.forEach((p, i) => { p.m.material = mt; p.m.position.set(x + X.rand(-spread, spread), y + i * 0.07, z + X.rand(-spread, spread)); p.v = 0; p.on = true; p.floor = floor; p.slow = slowY ?? -99; p.m.visible = true; }); },
        tick(dt) { for (const p of list) { if (!p.on) continue; p.v += 22 * dt; if (p.m.position.y < p.slow) p.v = Math.min(p.v, 1.6); p.m.position.y -= p.v * dt; if (p.m.position.y <= p.floor) { p.on = false; p.m.visible = false; } } },
        hide() { for (const p of list) { p.on = false; p.m.visible = false; } } };
    },
  };
  return K;
}

/* ======================= prop — бодисын шинж чанар ======================= */
MODES.prop = (X, K) => {
  const T = X.T;
  const SUB = {
    salt: { n: "Хоолны давс", s: "Давс", f: "NaCl", c: "#f8fafc", look: "цагаан талст, хатуу", cs: "цагаан", ss: "хатуу", sh: "уусна", kind: "sol", sol: "#e2edf9", op: 0.3, I: 86, res: "бүрэн уусна — өнгөгүй тунгалаг уусмал", cls: "уусдаг · электролит (ионы нэгдэл)" },
    sugar: { n: "Элсэн чихэр", s: "Чихэр", f: "C₁₂H₂₂O₁₁", c: "#fdfdf6", look: "цагаан талст, хатуу", cs: "цагаан", ss: "хатуу", sh: "уусна", kind: "sol", sol: "#e6eff8", op: 0.3, I: 0, res: "бүрэн уусна — өнгөгүй тунгалаг уусмал", cls: "уусдаг · электролит биш (молекулын нэгдэл)" },
    sand: { n: "Элс", s: "Элс", f: "SiO₂", c: "#c9a66b", look: "шаргал бор ширхэг, хатуу", cs: "шаргал", ss: "хатуу", sh: "уусахгүй", kind: "ins", I: 0, res: "уусахгүй — ёроолд тунана", cls: "уусдаггүй · дамжуулахгүй" },
    cuso4: { n: "Зэсийн байван", s: "CuSO₄", f: "CuSO₄·5H₂O", c: "#1d6fe0", look: "хөх талст, хатуу", cs: "хөх", ss: "хатуу", sh: "уусна", kind: "sol", sol: "#2f86e6", op: 0.66, I: 64, res: "бүрэн уусна — хөх тунгалаг уусмал", cls: "уусдаг · электролит (ионы нэгдэл)" },
    chalk: { n: "Шохой (нунтаг)", s: "Шохой", f: "CaCO₃", c: "#f1f5f9", look: "цагаан нунтаг, хатуу", cs: "цагаан", ss: "хатуу", sh: "булингар", kind: "susp", I: 0.3, res: "уусахгүй — цагаан булингар (суспенз) үүсгээд аажим тунана", cls: "уусдаггүй · бараг дамжуулахгүй" },
    oil: { n: "Ургамлын тос", s: "Тос", f: "өөх тос", c: "#e8b923", look: "шар өтгөн шингэн", cs: "шар", ss: "шингэн", sh: "давхарга", kind: "float", I: 0, res: "уусахгүй — усны дээр давхарга үүсгэнэ (сэгсрэхэд эмульс)", cls: "уусдаггүй · дамжуулахгүй" },
    iodine: { n: "Иод", s: "Иод", f: "I₂", c: "#3b2a4a", look: "хар саарал гялгар талст", cs: "хар саарал", ss: "хатуу", sh: "бага уусна", kind: "slight", sol: "#e3c275", op: 0.42, I: 0, res: "маш бага уусна — цайвар шар бор уусмал, талст үлдэнэ", cls: "бага уусдаг · электролит биш" },
    kmno4: { n: "Калийн перманганат", s: "KMnO₄", f: "KMnO₄", c: "#3b0a45", look: "хар ягаан талст, хатуу", cs: "хар ягаан", ss: "хатуу", sh: "уусна", kind: "sol", sol: "#a21caf", op: 0.82, I: 52, res: "бүрэн уусна — ягаан нил уусмал", cls: "уусдаг · электролит (ионы нэгдэл)" },
    etoh: { n: "Этилийн спирт", s: "Спирт", f: "C₂H₅OH", c: "#eef6ff", look: "өнгөгүй шингэн, өвөрмөц үнэртэй", cs: "өнгөгүй", ss: "шингэн", sh: "холилдоно", kind: "misc", sol: "#e2edf9", op: 0.3, I: 0, res: "ямар ч харьцаагаар холилдоно — өнгөгүй уусмал", cls: "уусдаг · электролит биш (молекулын нэгдэл)" },
  };
  const keys = Object.keys(SUB), BX = 0, BZ = 1.0, JZ = -2.3, jx = (k) => -4.8 + keys.indexOf(k) * 1.2;

  /* ---- 3D ---- */
  const bk = X.vessel("beaker", { r: 0.95, h: 2.0, color: WATER, op: 0.28, level: 0.6 }); X.add(bk.g, BX, 0, BZ); X.tag(bk.g, "Шилэн аяга — 150 мл нэрмэл ус");
  const isLiq = (s) => s.kind === "float" || s.kind === "misc";
  keys.forEach((k) => { const s = SUB[k], j = K.jar(s.c, s.s, { lid: false, fill: isLiq(s) ? 0.75 : 0.5 }); X.add(j, jx(k), 0, JZ); X.tag(j, `${s.n} (${s.f}) — дарж сонгох`, () => { X.setParam("sub", k); onParam("sub"); }); });
  const mark = X.add(new T.Mesh(new T.ConeGeometry(0.15, 0.32, 4), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.5 })), 0, 1.5, JZ); mark.rotation.x = Math.PI;
  const tray = X.add(X.rbox(11.2, 0.06, 1.2, 0.03, "#94a3b8", { r: 0.6 }), 0, -0.02, JZ); tray.position.y = 0; X.tag(tray, "Бодисын тавиур");
  const pileB = K.pile("#ffffff", 0.5, 0.35); pileB.position.y = 0.05; pileB.visible = false; bk.g.add(pileB);
  const oilM = K.own("#e8b923", { op: 0.82, r: 0.2 }); const oil = X.cyl(0.9, 0.9, 0.16, oilM, { seg: 36 }); oil.visible = false; oil.renderOrder = 2; bk.g.add(oil);
  const rodP = new T.Group(); rodP.position.set(BX, 0, BZ); X.g.add(rodP);
  const rod = X.cyl(0.04, 0.04, 2.9, X.glass(), { seg: 10 }); rod.renderOrder = 2; rod.position.set(0.3, 0.1, 0); rod.rotation.z = -0.2; rodP.add(rod); X.tag(rod, "Шилэн савх — хутгахад");
  const spoon = K.spoon(), SREST = [-2.2, 0.04, 2.0]; X.add(spoon.g, ...SREST, 0.5); X.tag(spoon.g, "Халбага");
  // шингэн бодисыг (тос, спирт) дусаагуураар нэмнэ — дусаагуур тавиурынхаа нүхэнд босоо зогсоно
  const drp = K.dropper("#e8b923"), DREST = [-3.55, 0.08, 1.55]; drp.liq.visible = false; X.add(drp.g, ...DREST); X.tag(drp.g, "Дусаагуур — шингэн бодис нэмэхэд");
  X.tag(X.add(X.rbox(0.42, 0.3, 0.42, 0.06, "#64748b", { r: 0.6 }), DREST[0], 0, DREST[2]), "Дусаагуурын тавиур");
  const grains = K.grains(14, 0.045);
  // дамжуулал шалгагч: 2 графит электрод + батарей + чийдэн + мА заалт (амрах байрлал нь бодисын савны эгнээг халхлахгүй баруун урд)
  const tst = new T.Group(), TREST = [4.5, 0.42, 1.5], TIN = [BX - 0.3, 0.42, BZ + 0.15];
  [-0.16, 0.16].forEach((x) => { const e = X.cyl(0.045, 0.045, 1.6, "#1f2937", { r: 0.5, seg: 12 }); e.position.x = x; tst.add(e); });
  const tb = X.rbox(0.7, 0.95, 0.36, 0.07, "#facc15", { r: 0.5 }); tb.position.y = 1.55; tst.add(tb);
  const tscr = X.screen(0.56, 0.24, { px: 220 }); tscr.mesh.position.set(0, 2.0, 0.19); tst.add(tscr.mesh);
  const lampM = K.own("#fff7d6", { e: "#ffd84a", ei: 0, r: 0.2 }); const lamp = new T.Mesh(new T.SphereGeometry(0.16, 18, 12), lampM); lamp.position.y = 2.68; tst.add(lamp);
  const sock = X.cyl(0.1, 0.1, 0.1, "#64748b", { m: 0.7 }); sock.position.y = 2.5; tst.add(sock);
  X.add(tst, ...TREST); X.tag(tst, "Дамжуулал шалгагч — дарж уусмалд дүрэх/гаргах", () => act("probe"));
  const hold = X.add(X.rbox(1.1, 0.42, 0.7, 0.06, "#475569", { r: 0.6 }), TREST[0], 0, TREST[2]); X.tag(hold, "Шалгагчийн суурь");
  const lbS = X.label("", [0, 1.95, JZ]), lbI = X.label("", tst, { cls: "big" }); lbI.show(false);
  const lbW = X.label("Нэрмэл ус", [BX, 2.35, BZ]);

  /* ---- загвар ---- */
  let cur = null, amt = 0, diss = 0, turb = 0, emul = 0, stirT = 0, stirring = false, probe = false, inPos = false, Ishow = 0, nT = 0, lastScr = "", log = {};
  const frac = () => { const s = cur && SUB[cur]; if (!s) return 0; return s.kind === "sol" ? diss * amt : s.kind === "susp" ? 0.4 + 0.6 * turb : 0; };
  const Itrue = () => (cur ? SUB[cur].I * frac() : 0) + 0.02;
  function status() {
    const s = cur && SUB[cur]; if (!s) return "—";
    if (stirT < 0.4) return "хутгаагүй";
    if (s.kind === "sol") return diss > 0.97 ? s.res : "уусаж байна…";
    return s.res;
  }
  // шууд заалтын хавтанд багтах богино хэлбэр (бүтэн тайлбар — 3D шошго, хүснэгтэд)
  function statusShort() {
    const s = cur && SUB[cur]; if (!s) return "—";
    if (stirT < 0.4) return "хутгаагүй";
    return s.kind === "sol" ? (diss > 0.97 ? "уусна" : "уусаж буй") : s.sh;
  }
  let lastW = "";
  function render(dt) {
    const s = cur && SUB[cur]; let hex = WATER, op = 0.28, pl = 0;
    if (s) {
      if (s.kind === "sol" || s.kind === "misc") { hex = mix(WATER, s.sol, diss * amt); op = X.lerp(0.28, s.op, diss * amt); pl = s.kind === "sol" ? (1 - diss) * amt : 0; }
      else if (s.kind === "slight") { hex = mix(WATER, s.sol, diss); op = X.lerp(0.28, s.op, diss); pl = amt * (1 - 0.12 * diss); }
      else if (s.kind === "ins") { hex = mix(WATER, "#d9c7a0", turb * 0.6); op = 0.28 + 0.3 * turb; pl = amt * (1 - 0.55 * turb); }
      else if (s.kind === "susp") { hex = mix(WATER, "#f4f6f8", turb); op = 0.28 + 0.64 * turb; pl = amt * (1 - turb); }
      else if (s.kind === "float") { hex = mix(WATER, "#efe2a0", emul); op = 0.28 + 0.45 * emul; }
    }
    K.fade(bk, hex, op, 1 - Math.exp(-dt * 6));
    pileB.visible = pl > 0.02; if (pileB.visible) { const r = 0.14 + 0.5 * Math.sqrt(pl); pileB.scale.set(r, r * 0.38, r); pileB.material = X.mat(s.c, { r: 0.95 }); }
    const ol = s && s.kind === "float" ? amt * (1 - emul) : 0; oil.visible = ol > 0.03; if (oil.visible) { oil.position.y = bk.y; oil.scale.y = ol; }
    const on = probe && inPos, I = on ? Ishow : 0, str = on ? I.toFixed(1) + " mA" : "--.- mA";
    if (str !== lastScr) { lastScr = str; tscr.set(str); }
    lampM.emissiveIntensity += ((on ? c01(I / 55) * 3 : 0) - lampM.emissiveIntensity) * Math.min(1, dt * 8);
    lbI.show(on); if (on) lbI.set(`I = ${I.toFixed(1)} мА${I > 5 ? " — чийдэн асна" : ""}`);
    const w = s ? `${s.s} + ус: ${status()}` : "Нэрмэл ус"; if (w !== lastW) { lastW = w; lbW.set(w); }
  }
  function showSel() { const s = SUB[X.p.sub]; mark.position.x = jx(X.p.sub); lbS.pos[0] = jx(X.p.sub); lbS.set(`${s.n} · ${s.f}`); }
  function wash() { cur = null; amt = diss = turb = emul = stirT = 0; stirring = false; grains.hide(); if (probe) { probe = inPos = false; K.hop(tst, TREST, 3.4, 0.5); } X.act("probe", { on: false }); }
  function onParam(k) { if (k === "sub") { showSel(); X.step(0); } }
  function summary() {
    const ks = Object.keys(log); if (ks.length < 4) return;
    const nm = (f) => ks.filter(f).map((k) => SUB[k].s).join(", ") || "—";
    X.result(`<b>Ангилал (${ks.length} бодис).</b> Усанд уусдаг: ${nm((k) => ["sol", "misc"].includes(SUB[k].kind))}. Уусдаггүй/бага уусдаг: ${nm((k) => !["sol", "misc"].includes(SUB[k].kind))}.<br>Уусмал нь гүйдэл дамжуулдаг (<b>электролит</b>): ${nm((k) => log[k] > 5)}. Дамжуулдаггүй: ${nm((k) => log[k] != null && log[k] <= 5)}.<br>Ионы нэгдэл (давс) усанд ион болон задардаг тул гүйдэл дамжуулна; молекулын нэгдэл (чихэр, спирт) уусавч ион үүсгэхгүй.`);
    if (ks.length >= 6) X.step(5);
  }
  function act(k, down) {
    if (k === "stir") { stirring = !!down && !!cur; if (down && !cur) X.note("Эхлээд бодисоо усанд хийнэ", true); if (stirring && probe) { probe = inPos = false; X.act("probe", { on: false }); K.hop(tst, TREST, 3.4, 0.45); } return; }
    if (down === false) return;
    if (k === "add") {
      if (K.busy()) return; if (cur) return X.note("Аяганд бодис байна — эхлээд «Ус солих» дарна", true);
      const key = X.p.sub, s = SUB[key];
      if (isLiq(s)) { // шингэн: дусаагуураар сорж аваад аяга руу дусаана
        K.hop(drp.g, [jx(key), 0.3, JZ], 2.0, 0.5, () => { K.paint(drp.liq.material, s.c); drp.liq.scale.y = 1; drp.liq.visible = true; });
        K.wait(0.25);
        K.hop(drp.g, [BX - 0.15, 2.25, BZ], 3.0, 0.6, () => { cur = key; amt = diss = turb = emul = stirT = 0; grains.drop(BX - 0.15, 2.2, BZ, s.c, bk.y, bk.y, 0.05); X.step(1); });
        K.seq(0.7, (e) => { amt = e; drp.liq.scale.y = Math.max(0.02, 1 - e); }, () => { drp.liq.visible = false; });
        K.hop(drp.g, DREST, 2.8, 0.5);
      } else {
        K.hop(spoon.g, [jx(key), 0.62, JZ], 2.0, 0.5, () => spoon.fill(s.c));
        K.hop(spoon.g, [BX - 0.15, 2.45, BZ], 3.0, 0.6, () => { spoon.empty(); cur = key; amt = diss = turb = emul = stirT = 0; grains.drop(BX, 2.3, BZ, s.c, 0.12, bk.y, 0.2); X.step(1); });
        K.seq(0.7, (e) => { amt = e; });
        K.hop(spoon.g, SREST, 2.8, 0.5);
      }
    } else if (k === "probe") {
      if (K.busy()) return; probe = !probe; inPos = false; stirring = false; X.act("probe", { on: probe });
      if (probe) { rodP.rotation.y = 0; K.hop(tst, TIN, 3.4, 0.75, () => { inPos = true; Ishow = Math.max(0, Itrue() * (1 + X.noise(0.012))); X.step(3); }); } else K.hop(tst, TREST, 3.4, 0.5);
    } else if (k === "rec") {
      if (!cur) return X.note("Эхлээд бодисоо усанд хийж ажиглана", true);
      if (stirT < 0.4) return X.note("Эхлээд «Хутгах» товчийг дарж уусах эсэхийг ажиглана", true);
      const s = SUB[cur], pr = probe && inPos; log[cur] = pr ? +Ishow.toFixed(1) : (log[cur] ?? null);
      X.row([`${s.n} (${s.f})`, s.look, s.res, pr ? Ishow.toFixed(1) : "хэмжээгүй", pr || !["sol", "misc"].includes(s.kind) ? s.cls : s.cls.split(" · ")[0]]);
      X.bars(Object.keys(log).filter((q2) => log[q2] != null).map((q2) => [SUB[q2].s, log[q2], SUB[q2].kind === "sol" && SUB[q2].sol !== "#e2edf9" && SUB[q2].sol !== "#e6eff8" ? SUB[q2].sol : "#64748b"]));
      X.step(4); summary();
    } else if (k === "wash") { if (K.busy()) return; wash(); X.note("Аяга угааж, шинэ нэрмэл ус хийлээ"); }
  }

  return {
    title: "Бодисын физик шинж чанар: өнгө, төлөв, уусах чанар, цахилгаан дамжуулал",
    goal: "Ахуйн болон лабораторийн бодисуудын өнгө, төлөв байдал, усанд уусах чанар, уусмалын цахилгаан дамжуулах чанарыг ажиглаж, шинж чанараар нь ангилах.",
    kit: ["Шилэн аяга 250 мл, нэрмэл ус", "Шилэн савх, халбага, дусаагуур", "Дамжуулал шалгагч (графит электрод, чийдэн, мА-метр)", "Бодис: NaCl, элсэн чихэр, элс, CuSO₄·5H₂O, шохой, тос, иод, KMnO₄, спирт"],
    theory: "<p><b>Физик шинж чанар</b> — бодисын найрлагыг өөрчлөхгүйгээр ажиглаж, хэмжиж болох шинж: өнгө, төлөв, үнэр, нягт, уусах чанар, цахилгаан дамжуулал.</p><p><b>Уусмал</b> — нэгэн төрлийн тунгалаг холимог (давс + ус). <b>Суспенз</b> — хатуу жижиг хэсгүүд шингэнд тархсан булингар холимог (шохой + ус), тунадаг. <b>Эмульс</b> — үл холилдох хоёр шингэний холимог (тос + ус), давхаргаар салдаг.</p><p><b>Электролит</b>: NaCl → Na⁺ + Cl⁻, CuSO₄ → Cu²⁺ + SO₄²⁻. Чөлөөт ионууд цэнэг зөөж гүйдэл дамжуулна. Чихэр, спирт молекулаараа уусдаг тул ион үүсгэхгүй — <b>электролит биш</b>. «Төстэй нь төстэйдөө уусна»: туйлт ус нь туйлт/ионы бодисыг уусгаж, туйлгүй тос, иодыг бараг уусгахгүй.</p>",
    safety: "Бодисыг амталж, шууд үнэрлэж болохгүй. KMnO₄, иод арьс, хувцас будна — бээлий өмсөнө. CuSO₄ хортой. Цахилгаан шалгагчийг нойтон гараар барихгүй; электродыг туршилт бүрийн дараа нэрмэл усаар зайлна.",
    steps: ["Бодисоо сонгож (савыг дарж болно) өнгө, төлөв байдлыг ажиглана", "«Бодис нэмэх» — нэг халбага бодисыг (шингэнийг дусаагуураар) нэрмэл усанд хийнэ", "«Хутгах» товчийг дарж байгаад уусах эсэхийг ажиглана", "«Дамжуулал шалгах» — электродыг дүрж гүйдэл, чийдэнг ажиглана", "Ажиглалтаа бүртгээд «Ус солих» дарж дараагийн бодисыг туршина", "6-аас дээш бодисыг уусдаг/уусдаггүй, электролит/электролит биш гэж ангилна"],
    params: [{ k: "sub", n: "Бодис", opts: keys.map((k) => [k, `${SUB[k].n} — ${SUB[k].f}`]), v: "salt" }],
    actions: [{ k: "add", n: "Бодис нэмэх", pri: true, icon: "plus" }, { k: "stir", n: "Хутгах", hold: true, icon: "shuffle" }, { k: "probe", n: "Дамжуулал шалгах", icon: "bolt" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "wash", n: "Ус солих", icon: "drop" }],
    chart: { x: "Бодис", y: "Гүйдэл, мА", yr: [0, 100], lines: [{ y: 5, n: "чийдэн асах босго", c: "#f59e0b" }] },
    cols: ["Бодис", "Өнгө, төлөв", "Усанд", "I, мА", "Ангилал"],
    view: { pos: [0.9, 7.0, 10.4], target: [0.5, 0.9, -0.5] },
    reset() { K.clear(); log = {}; wash(); K.clear(); spoon.empty(); spoon.g.position.set(...SREST); drp.g.position.set(...DREST); drp.liq.visible = false; tst.position.set(...TREST); rodP.rotation.y = 0; K.liq(bk, WATER, 0.28); X.plotClear(); X.result(null); showSel(); render(1); },
    onParam, onAction: act,
    tick(dt) {
      K.run(dt); grains.tick(dt);
      const s = cur && SUB[cur];
      if (s) {
        const st = stirring; if (st) { stirT += dt; X.step(2); }
        if (s.kind === "sol") diss = c01(diss + dt * (st ? 0.9 : 0.03)); else if (s.kind === "misc") diss = c01(diss + dt * (st ? 2 : 0.3)); else if (s.kind === "slight") diss = c01(diss + dt * (st ? 0.5 : 0.02));
        else if (s.kind === "ins") turb = c01(turb + dt * (st ? 2 : -1.1)); else if (s.kind === "susp") turb = c01(turb + dt * (st ? 1.5 : -0.05)); else if (s.kind === "float") emul = c01(emul + dt * (st ? 1.5 : -0.3));
      }
      if (stirring) rodP.rotation.y += dt * 9;
      if (probe && inPos) { nT += dt; if (nT > 0.5) { nT = 0; Ishow = Math.max(0, Itrue() * (1 + X.noise(0.012))); } }
      render(dt);
    },
    read: () => { const s = cur && SUB[cur], v = SUB[X.p.sub]; return [["Сонгосон", v.s], ["Өнгө", v.cs], ["Төлөв", v.ss], ["Усанд", s ? statusShort() : "—"], ["Гүйдэл", probe && inPos ? Ishow.toFixed(1) : "—", probe && inPos ? "мА" : ""]]; },
    busy: () => stirring || K.busy(),
    snap: () => ({ cur, amt, diss, turb, emul, stirT, probe, log }),
    load(s) { if (!s) return; K.clear(); cur = s.cur || null; amt = s.amt || 0; diss = s.diss || 0; turb = s.turb || 0; emul = s.emul || 0; stirT = s.stirT || 0; log = s.log || {}; probe = inPos = !!s.probe; tst.position.set(...(probe ? TIN : TREST)); spoon.g.position.set(...SREST); spoon.empty(); drp.g.position.set(...DREST); drp.liq.visible = false; Ishow = Itrue(); X.act("probe", { on: probe }); showSel(); },
  };
};

/* ======================= conc — уусмал бэлтгэх, концентраци ======================= */
MODES.conc = (X, K) => {
  const T = X.T;
  // S — 20 °C дахь уусалт (г/л), wf — талст гидрат дахь усгүй давсны массын хувь
  // Өнгө: шингээлт A = ε·l·C (≈8 см колба) → харагдах эрчим t = 1 − e^(−k·C); k ≈ ε·l·ln10-ийн «нүдэнд харагдах» хэсэг:
  //   KMnO₄ (ε₅₂₅ ≈ 2400 М⁻¹см⁻¹) k = 2000 — 3·10⁻⁴ М ч ягаан; CuSO₄ (ε₈₀₀ ≈ 12) k = 20 — 0.08 М тод хөх, 0.008 М цайвар хөх
  const SOL = {
    cuso4: { n: "Зэсийн байван", f: "CuSO₄·5H₂O", fs: "CuSO₄", M: 249.69, wf: 0.6392, S: 320, c: "#1d6fe0", mid: "#4f9de8", deep: "#0b4fc0", k: 20 },
    kmno4: { n: "Калийн перманганат", f: "KMnO₄", fs: "KMnO₄", M: 158.03, wf: 1, S: 64, c: "#3b0a45", mid: "#c21fb0", deep: "#33033f", k: 2000 },
    nacl: { n: "Хоолны давс", f: "NaCl", fs: "NaCl", M: 58.44, wf: 1, S: 359, c: "#f8fafc", deep: "#dbe7f5", k: 0.2 },
  };
  const keys = Object.keys(SOL), colorOf = (s, C) => {
    if (!s.mid) return [mix("#e4eefa", s.deep, 1 - Math.exp(-s.k * C)), 0.3];
    const t = Math.pow(1 - Math.exp(-s.k * C), 0.7); // нүдний мэдрэмж (логарифм маягийн) — шингэлсэн уусмал цайвар боловч өнгөтэй
    return [t < 0.5 ? mix("#e4eefa", s.mid, t * 2) : mix(s.mid, s.deep, t * 2 - 1), C > 0 ? 0.32 + 0.63 * t : 0.3];
  };
  const sig = (v) => !v ? "0" : v >= 1e-4 ? v.toPrecision(3) : sci(v); // 3 чухал оронтой
  const AX = -0.7, AZ = 0.2, BX = 3.3, BZ = 0.4, HA = 3.3, HB = 2.5, SC = { 100: 0.74, 250: 1, 500: 1.26 };

  /* ---- 3D ---- */
  const bal = K.balance(); X.add(bal.g, -4.3, 0, 0.3); X.tag(bal.g, "Электрон жин (0.01 г)");
  const BOAT = [-4.3, bal.panY, 0.3];
  const boat = new T.Group(); boat.add(K.watch(0.55, X.mat("#f8fafc", { r: 0.4 }))); const pile = K.pile("#1d6fe0", 0.2, 0.5); pile.position.y = 0.03; pile.visible = false; boat.add(pile); X.add(boat, ...BOAT); X.tag(boat, "Жигнүүрийн аяга");
  const jx = (k) => -6.6 + keys.indexOf(k) * 0.95;
  keys.forEach((k) => { const j = K.jar(SOL[k].c, SOL[k].fs, { lid: false }); X.add(j, jx(k), 0, -2.1); X.tag(j, `${SOL[k].n} (${SOL[k].f}) — дарж сонгох`, () => { X.setParam("sol", k); onParam("sol"); }); });
  const mark = X.add(new T.Mesh(new T.ConeGeometry(0.14, 0.3, 4), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.5 })), 0, 1.4, -2.1); mark.rotation.x = Math.PI;
  const spoon = K.spoon(), SREST = [-2.6, 0.04, 2.2]; X.add(spoon.g, ...SREST, 0.4); X.tag(spoon.g, "Шпатель");
  // Хэмжээст колба: хавтгай ёроол, лийр хэлбэрийн их бие (бөмбөрцөг доод хэсэг + хотгор мөр), урт нарийн хүзүүн дээр тэмдгийн цагираг.
  // Шингэн нь дотоод профилийн lathe-ийг хэвтээ хавтгайгаар таслах замаар (X.vessel-тэй ижил арга) — геометр кадр бүр үүсгэхгүй.
  const vfProf = (Rs, nk, yb, top, R) => {
    const yc = 0.72 * R, a0 = Math.asin(X.clamp((yb + 0.012 - yc) / Rs, -1, 1)), a1 = 35 * Math.PI / 180, r0 = Rs * Math.cos(a0), P = [[0, yb], [r0 - 0.035, yb], [r0 - 0.008, yb + 0.006]];
    for (let i = 0; i <= 10; i++) { const a = a0 + (a1 - a0) * i / 10; P.push([Rs * Math.cos(a), yc + Rs * Math.sin(a)]); }
    const p0 = P[P.length - 1], sa = Math.sin(a1), ca = Math.cos(a1), tt = (p0[0] - nk - 0.05 * R) / sa, p1 = [p0[0] - sa * tt, p0[1] + ca * tt], p2 = [nk, p1[1] + 0.25 * R];
    for (let i = 1; i <= 8; i++) { const u = i / 8, w0 = (1 - u) * (1 - u), w1 = 2 * u * (1 - u), w2 = u * u; P.push([w0 * p0[0] + w1 * p1[0] + w2 * p2[0], w0 * p0[1] + w1 * p1[1] + w2 * p2[1]]); }
    P.push([nk, top]); return P;
  };
  const radP = (P, y) => { for (let i = 1; i < P.length; i++) { const [r0, y0] = P[i - 1], [r1, y1] = P[i]; if (y <= y1) return y1 === y0 ? r1 : X.lerp(r0, r1, X.clamp((y - y0) / (y1 - y0), 0, 1)); } return P[P.length - 1][0]; };
  const vflask = (R, H) => {
    const n = 0.22 * R, out = vfProf(R, n, 0, H, R).concat([[n * 1.16, H + 0.03]]), inn = vfProf(R - 0.03, n - 0.022, 0.035, H, R);
    const vg = new T.Group(), gl = X.lathe(out, X.glass(), { seg: 44 }); gl.renderOrder = 2; vg.add(gl);
    const plane = new T.Plane(new T.Vector3(0, -1, 0), 0), wp = new T.Vector3(), y0 = 0.045, y1 = H * 0.96;
    const lm = new T.MeshPhysicalMaterial({ color: X.col(WATER), roughness: 0.12, metalness: 0, transparent: true, opacity: 0.3, clippingPlanes: [plane], side: T.DoubleSide, depthWrite: false, envMapIntensity: 0.8 });
    const liq = X.lathe(inn, lm, { seg: 44 }); liq.renderOrder = 1; vg.add(liq);
    const sm = new T.MeshPhysicalMaterial({ color: X.col(WATER), roughness: 0.05, transparent: true, opacity: 0.38, depthWrite: false, side: T.DoubleSide });
    const surf = new T.Mesh(new T.CircleGeometry(1, 40), sm); surf.rotation.x = -Math.PI / 2; surf.renderOrder = 1; vg.add(surf);
    const V = { g: vg, level: 0, h: H, setLevel(f) { V.level = X.clamp(f, 0, 1); },
      setColor(hex, op) { lm.color.set(hex).convertSRGBToLinear(); sm.color.set(hex).convertSRGBToLinear(); if (op != null) { lm.opacity = op; sm.opacity = Math.min(1, op + 0.08); } },
      get y() { return X.lerp(y0, y1, V.level); },
      upd() { const y = V.y, on = V.level > 0.002; liq.visible = surf.visible = on; if (!on) return;
        vg.updateWorldMatrix(true, false); plane.constant = wp.set(0, y, 0).applyMatrix4(vg.matrixWorld).y; const r = radP(inn, y); surf.position.y = y; surf.scale.set(r, r, 1); } };
    return { V, y0, y1, n };
  };
  const mkFlask = (r, H, x, z, name) => {
    const { V: v, y0, y1, n } = vflask(r, H), g = new T.Group(); g.add(v.g);
    const mk = new T.Mesh(new T.TorusGeometry(n + 0.004, 0.009, 6, 28), X.mat("#1e293b")); mk.rotation.x = Math.PI / 2; mk.position.y = H * 0.86; v.g.add(mk);
    const und = K.pile("#ffffff", 0.2, 0.4); und.position.y = 0.04; und.visible = false; v.g.add(und);
    X.add(g, x, 0, z); X.tag(g, name);
    return { v, g, und, markLv: (H * 0.86 - y0) / (y1 - y0), H };
  };
  const fa = mkFlask(0.9, HA, AX, AZ, "Хэмжээст колба — үндсэн уусмал"), fb = mkFlask(0.66, HB, BX, BZ, "Хэмжээст колба 100 мл — шингэлсэн уусмал");
  const wb = X.bottle({ amber: false, label: "H₂O", h: 1.25, r: 0.42, cap: "#2563eb" }), WREST = [1.6, 0, -2.0]; X.add(wb, ...WREST); X.tag(wb, "Угаагуур — нэрмэл ус");
  const spout = X.tube([[0, 1.6, 0], [0, 1.95, 0], [-0.35, 2.0, 0], [-0.6, 1.8, 0]], 0.025, "#2563eb", { seg: 16 }); wb.add(spout);
  const pip = new T.Group(), PREST = [1.3, 0.16, 1.5], PUP = [PREST[0], PREST[1] + 2.35, PREST[2]];
  const pg = X.lathe([[0.012, 0], [0.035, 0.2], [0.035, 0.9], [0.09, 1.05], [0.09, 1.5], [0.035, 1.65], [0.035, 2.4]], X.glass(), { seg: 14 }); pg.renderOrder = 2; pip.add(pg);
  const plM = K.own("#2f86e6", { op: 0.85 }), pl = X.cyl(0.028, 0.028, 1, plM, { seg: 8 }); pl.position.y = 0.1; pl.visible = false; pip.add(pl);
  const pb = X.sphere(0.13, "#dc2626", { r: 0.7, seg: 14 }); pb.position.y = 2.5; pip.add(pb);
  X.add(pip, ...PREST); X.tag(pip, "Пипетка (хэмжээст) — аликвот авах");
  // пипеткийн тавиур: суурь + үзүүр суух аяга + босоо савх, дээд талын цагираг пипеткийг босоо барина
  const ps = new T.Group(); ps.add(X.rbox(0.8, 0.1, 0.8, 0.04, "#334155", { r: 0.5 }));
  const pcup = X.cyl(0.09, 0.1, 0.12, "#475569", { r: 0.5 }); pcup.position.y = 0.1; ps.add(pcup);
  const prod = X.cyl(0.03, 0.03, 2.05, "#c7ccd4", { m: 0.85, r: 0.25 }); prod.position.set(-0.32, 0.1, 0); ps.add(prod);
  const parm = X.cyl(0.018, 0.018, 0.262, "#c7ccd4", { m: 0.85, r: 0.25 }); parm.rotation.z = -Math.PI / 2; parm.position.set(-0.32, 2.05, 0); ps.add(parm);
  const pring = new T.Mesh(new T.TorusGeometry(0.06, 0.013, 6, 20), X.mat("#475569", { m: 0.5 })); pring.rotation.x = Math.PI / 2; pring.position.set(0, 2.05, 0); ps.add(pring);
  X.tag(X.add(ps, PREST[0], 0, PREST[2]), "Пипеткийн тавиур");
  const lbM = X.label("", [-4.3, 1.5, 0.3], { cls: "big" }), lbA = X.label("", [AX, 4.2, AZ]), lbB = X.label("", [BX, 3.0, BZ]), lbC = X.label("", [AX + 1.2, 1.6, AZ + 0.6], { cls: "big" }), lbD = X.label("", [BX + 1.0, 1.3, BZ + 0.5], { cls: "big" });

  /* ---- загвар ---- */
  let st = 0, mR = 0, pk = 0, lvA = 0, lvB = 0, cA = 0, cB = 0, fillP = 0, recA = false, recB = false, res = null;
  const S = () => SOL[X.p.sol], Vml = () => +X.p.V;
  function calc() {
    const s = S(), V = Vml() / 1000, md = Math.min(mR, s.S * V), g1 = md / V, C1 = md / s.M / V, rho = 1 + 0.00065 * g1, w1 = s.wf * g1 / (rho * 1000) * 100;
    const f = X.p.v1 / 100, C2 = C1 * f, g2 = g1 * f, w2 = s.wf * g2 / ((1 + 0.00065 * g2) * 1000) * 100;
    res = { md, und: mR - md, g1, C1, w1, rho, C2, g2, w2 };
  }
  function render(dt) {
    const s = S(), k = 1 - Math.exp(-dt * 5);
    pile.visible = pk > 0.02; if (pile.visible) { const r = 0.105 * Math.cbrt(Math.max(0.3, X.p.m)) * Math.cbrt(pk) * 1.25; pile.scale.set(r, r * 0.55, r); pile.material = X.mat(s.c, { r: 0.95 }); }
    fa.v.setLevel(lvA * fa.markLv); fb.v.setLevel(lvB * fb.markLv);
    const [ha, oa] = colorOf(s, res ? res.C1 * cA / Math.max(0.15, lvA) : 0), [hb, ob] = colorOf(s, res ? res.C2 * cB / Math.max(0.15, lvB) : 0);
    K.fade(fa.v, ha, oa, k); K.fade(fb.v, hb, ob, k); fa.v.upd(); fb.v.upd();
    fa.und.visible = !!res && res.und > 0.05 && cA > 0.5; if (fa.und.visible) { const r = 0.12 + 0.07 * Math.cbrt(res.und); fa.und.scale.set(r, r * 0.4, r); fa.und.material = X.mat(s.c, { r: 0.95 }); }
    pl.visible = fillP > 0.02; if (pl.visible) { pl.scale.y = 1.4 * fillP; K.paint(plM, ha); }
    bal.show(st >= 1 && pk > 0.98 && boat.position.y < bal.panY + 0.02 ? mR.toFixed(2) + " g" : boat.position.y < bal.panY + 0.02 ? "0.00 g" : "-" + "0.85 g");
    lbM.set(st === 1 && !K.busy() ? `m = ${mR.toFixed(2)} г` : ""); lbM.show(st === 1 && !K.busy());
    lbA.set(`Хэмжээст колба ${Vml()} мл`); lbA.pos[1] = topA() + 0.55; lbB.set("Шингэлэх колба 100 мл");
    lbC.show(st >= 2); if (st >= 2) lbC.set(`C₁ = ${sig(res.C1)} М · ω = ${res.w1.toFixed(2)} %`);
    lbD.show(st >= 3); if (st >= 3) lbD.set(`C₂ = ${sig(res.C2)} М`);
  }
  // бодис бүрийн бүртгэсэн цэг: a — бүх цэг (шулууныг үүгээр татна), b — шингэлсэн цэг (улаанаар давхарлана)
  let P = {};
  const pts = () => P[X.p.sol] || (P[X.p.sol] = { a: [], b: [] });
  function chartFor() {
    const s = S(), d = pts();
    X.chartCfg({ series: [{ n: `${s.fs} — үндсэн`, c: "#2563eb" }, { n: `${s.fs} — шингэлсэн`, c: "#e11d48" }] }); X.plotSet(0, d.a); X.plotSet(1, d.b);
  }
  function clearPrep() { K.clear(); st = 0; mR = pk = lvA = lvB = cA = cB = fillP = 0; recA = recB = false; res = null; boat.position.set(...BOAT); boat.rotation.z = 0; spoon.g.position.set(...SREST); spoon.empty(); wb.position.set(...WREST); wb.rotation.z = 0; pip.position.set(...PREST); fa.g.rotation.y = 0; }
  function onParam(k) {
    if (k === "sol") { mark.position.x = jx(X.p.sol); chartFor(); }
    if (k === "V") fa.g.scale.setScalar(SC[Vml()] || 1);
    if (k === "sol" || k === "m" || k === "V") { if (st > 0) clearPrep(); }
    else if (k === "v1" && st === 3) { st = 2; lvB = cB = 0; recB = false; calc(); }
    if (res) calc();
  }
  const topA = () => (HA + 0.07) * (SC[Vml()] || 1);
  function water(x, z, top, set, done) {
    K.hop(wb, [x + 0.95, top + 0.2, z], top + 1.2, 0.5); K.seq(0.2, (e) => { wb.rotation.z = 0.5 * e; });
    K.seq(1.0, (e) => set(e)); K.seq(0.2, (e) => { wb.rotation.z = 0.5 * (1 - e); }); K.hop(wb, WREST, top + 1.2, 0.5, done);
  }
  function act(k, down) {
    if (down === false) return;
    if (K.defer(k)) return;
    const s = S();
    if (k === "weigh") {
      clearPrep();
      K.hop(spoon.g, [jx(X.p.sol), 0.6, -2.1], 2.0, 0.4, () => spoon.fill(s.c));
      K.hop(spoon.g, [BOAT[0] + 0.05, BOAT[1] + 0.35, BOAT[2]], 2.2, 0.45, () => { spoon.empty(); mR = Math.max(0.01, X.p.m + X.noise(0.006)); st = 1; });
      K.seq(0.4, (e) => { pk = e; }); K.hop(spoon.g, SREST, 2.2, 0.4, () => { X.step(0); X.step(1); });
    } else if (k === "make") {
      if (st < 1) return X.note("Эхлээд бодисоо жигнэнэ", true);
      if (st >= 2) return X.note("Уусмал бэлэн — шинээр бэлтгэх бол «Жигнэх» дарна");
      const top = topA(); calc();
      K.hop(boat, [AX + 0.42, top + 0.45, AZ], top + 1.3, 0.6); K.seq(0.25, (e) => { boat.rotation.z = 0.9 * e; });
      K.seq(0.4, (e) => { pk = 1 - e; cA = e * 0.3; lvA = e * 0.06; }); K.seq(0.2, (e) => { boat.rotation.z = 0.9 * (1 - e); }); K.hop(boat, BOAT, top + 1.3, 0.6);
      water(AX, AZ, top, (e) => { lvA = 0.06 + 0.94 * e; cA = 0.3 + 0.5 * e; });
      K.seq(0.8, (e, kk) => { fa.g.rotation.y = Math.sin(kk * 18) * 0.25 * (1 - kk); cA = 0.8 + 0.2 * e; }, () => { st = 2; X.step(2); X.step(3);
        if (res.und > 0.05) X.note(`20 °C-д ${s.fs} ${Vml()} мл-т ${res.md.toFixed(1)} г-аас илүү уусахгүй — ${res.und.toFixed(1)} г тунадас үлдлээ`, true); });
    } else if (k === "dil") {
      if (st < 2) return X.note("Эхлээд үндсэн уусмалаа бэлтгэнэ", true);
      const top = topA(); calc(); lvB = cB = 0; recB = false; st = 2;
      K.hop(pip, PUP, 0, 0.35); // тавиурын цагирагаас босоогоор сугална
      K.hop(pip, [AX, top - 1.3 * (SC[Vml()] || 1), AZ], top + 0.4, 0.6); K.seq(0.4, (e) => { fillP = e; });
      K.hop(pip, [BX, HB - 0.9, BZ], Math.max(top, HB) + 2.9, 0.8); K.seq(0.4, (e) => { fillP = 1 - e; lvB = 0.1 * e * X.p.v1 / 10; cB = 1; });
      K.hop(pip, PUP, HB + 2.9, 0.6); K.hop(pip, PREST, 0, 0.35);
      const l0 = () => 0.1 * X.p.v1 / 10; let a0 = 0;
      water(BX, BZ, HB + 0.07, (e) => { if (!a0) a0 = Math.min(0.9, l0()); lvB = a0 + (1 - a0) * e; }, () => { st = 3; X.step(4); });
    } else if (k === "rec") {
      if (st < 2) return X.note("Эхлээд уусмалаа бэлтгэнэ", true);
      if (recA && (st < 3 || recB)) return X.note("Энэ уусмалыг бүртгэсэн — масс, эзэлхүүнээ өөрчилж дахин бэлтгэнэ");
      const d = pts();
      if (!recA) { recA = true; X.row([`${s.fs} — үндсэн`, +res.md.toFixed(2), Vml(), +res.w1.toFixed(3), sig(res.C1)]); d.a.push([res.g1, res.C1]); }
      if (st >= 3 && !recB) { recB = true; X.row([`${s.fs} — шингэлсэн (V₁ = ${X.p.v1} мл)`, +(res.md * X.p.v1 / Vml()).toFixed(3), 100, +res.w2.toFixed(3), sig(res.C2)]); d.a.push([res.g2, res.C2]); d.b.push([res.g2, res.C2]); }
      if (d.a.length > 40) d.a.splice(0, d.a.length - 40); if (d.b.length > 40) d.b.splice(0, d.b.length - 40);
      X.plotSet(0, d.a); X.plotSet(1, d.b); X.step(5);
      const f = d.a.length >= 2 ? X.linfit(d.a) : null;
      X.result(`<b>${s.f}</b>: m = ${res.md.toFixed(2)} г, V = ${Vml()} мл → n = m/M = ${sig(res.md / s.M)} моль, <b>C = n/V = ${sig(res.C1)} моль/л</b>, ω(${s.fs}) = <b>${res.w1.toFixed(2)} %</b> (ρ ≈ ${res.rho.toFixed(3)} г/мл).` + (st >= 3 ? `<br>Шингэлэлт: C₁V₁ = C₂V₂ → C₂ = ${sig(res.C1)}·${X.p.v1}/100 = <b>${sig(res.C2)} моль/л</b> — ${Math.round(100 / X.p.v1 * 10) / 10} дахин шингэрч өнгө нь цайрсан.` : "") + `<br>График: C = γ/M — ${s.fs}-ийн цэгүүд нэг шулуун дээр (налуу 1/M = ${(1 / s.M).toPrecision(3)} моль/г)` + (f ? `; таны ${d.a.length} цэгийн налуу = <b>${f.a.toPrecision(3)} моль/г</b> → M ≈ ${(1 / f.a).toFixed(1)} г/моль.` : "."));
    }
  }

  return {
    title: "Өгөгдсөн концентрацитай уусмал бэлтгэх, шингэлэх",
    goal: "Бодисыг жигнэж хэмжээст колбонд уусган уусмал бэлтгэх, массын хувь ба молийн концентрацийг тооцоолох, C₁V₁ = C₂V₂ томьёогоор шингэлэх; өнгөний эрчим концентрациас хамаарахыг ажиглах.",
    kit: ["Электрон жин (0.01 г), жигнүүрийн аяга, шпатель", "Хэмжээст колба 100 / 250 / 500 мл (хавтгай ёроолтой, хүзүүндээ тэмдэгтэй)", "Хэмжээст колба 100 мл (шингэлэхэд)", "Хэмжээст пипетка, шахуурга, пипеткийн тавиур", "Угаагуур — нэрмэл ус", "CuSO₄·5H₂O, KMnO₄, NaCl"],
    theory: "<p><b>Массын хувь</b>: ω = m(ууссан бодис) / m(уусмал) · 100 %.  <b>Молийн концентраци</b>: C = n / V = m / (M·V), нэгж моль/л (М).</p><p>Талст гидрат CuSO₄·5H₂O (M = 249.7 г/моль) уусахад талстын ус уусгагчид нийлнэ: ω(CuSO₄) = m·(159.6/249.7) / m(уусмал).</p><p><b>Шингэлэлт</b>: ууссан бодисын моль хадгалагдана — <b>C₁V₁ = C₂V₂</b>.</p><p>Өнгөт уусмалын өнгөний эрчим концентрацитай шууд хамааралтай (Бугер–Ламберт–Берийн хууль: A = ε·l·C). KMnO₄ маш эрчимтэй өнгөтэй (ε ≈ 2400 М⁻¹·см⁻¹) тул 0.001 М уусмал ч тод ягаан, CuSO₄-ийнх (ε ≈ 12) сул тул 0.01 М уусмал цайвар хөх.</p><p>Хэмжээст колбыг тэмдэг хүртэл (менискийн доод зах тэмдэгтэй давхцтал) дүүргэж, таглаад хэд хэдэн удаа эргүүлж холино.</p>",
    safety: "KMnO₄ хүчтэй исэлдүүлэгч, арьс хувцас будна; CuSO₄ хортой — бээлий, нүдний шил хэрэглэнэ. Пипеткийг амаар сорохгүй, шахуурга хэрэглэнэ. Хэмжээст колбыг халааж болохгүй.",
    steps: ["Бодис, масс, колбын эзэлхүүнээ сонгоно", "«Жигнэх» — бодисыг жигнүүрийн аяганд жигнэнэ", "«Уусмал бэлтгэх» — колбонд шилжүүлж бага усанд уусгана", "Тэмдэг хүртэл нэрмэл усаар дүүргэж сэгсэрнэ; C, ω-г тооцно", "«Шингэлэх» — V₁ мл аликвотыг 100 мл колбонд шингэлнэ (C₁V₁ = C₂V₂)", "Бүртгээд масс/эзэлхүүнээ өөрчилж давтан, C–γ графикийг байгуулна"],
    params: [{ k: "sol", n: "Ууссан бодис", opts: keys.map((k) => [k, `${SOL[k].n} — ${SOL[k].f} (M = ${SOL[k].M})`]), v: "cuso4" }, { k: "m", n: "Бодисын масс", u: "г", min: 0.5, max: 20, step: 0.5, v: 5 },
      { k: "V", n: "Хэмжээст колба", opts: [["100", "100 мл"], ["250", "250 мл"], ["500", "500 мл"]], v: "250" }, { k: "v1", n: "Шингэлэх аликвот V₁", u: "мл", min: 5, max: 50, step: 5, v: 10 }],
    actions: [{ k: "weigh", n: "Жигнэх", pri: true, icon: "plus" }, { k: "make", n: "Уусмал бэлтгэх", icon: "flask" }, { k: "dil", n: "Шингэлэх", icon: "drop" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Массын концентраци γ, г/л", y: "C, моль/л", type: "scatter", fit: true, series: [{ n: "Үндсэн уусмал", c: "#2563eb" }, { n: "Шингэлсэн", c: "#e11d48" }] },
    cols: ["Уусмал", "m, г", "V, мл", "ω, %", "C, моль/л"],
    view: { pos: [-0.6, 5.8, 12.4], target: [-0.7, 1.55, 0] },
    reset() { clearPrep(); K.pend.length = 0; P = {}; X.plotClear(); chartFor(); X.result(null); mark.position.x = jx(X.p.sol); fa.g.scale.setScalar(SC[Vml()] || 1); fa.v._c = fb.v._c = null; render(1); },
    onParam, onAction: act,
    tick(dt) { K.run(dt); K.next(act); render(dt); },
    read: () => [["Жин", st >= 1 ? mR.toFixed(2) : "0.00", "г"], ["V", Vml(), "мл"], ["ω", st >= 2 ? res.w1.toFixed(2) : "—", st >= 2 ? "%" : ""], ["C₁", st >= 2 ? sig(res.C1) : "—", st >= 2 ? "М" : ""], ["C₂", st >= 3 ? sig(res.C2) : "—", st >= 3 ? "М" : ""]],
    busy: () => K.busy(),
    snap: () => ({ st, mR, recA, recB, P }),
    load(s) { if (!s) return; clearPrep(); st = s.st || 0; mR = s.mR || 0; recA = !!s.recA; recB = !!s.recB; P = s.P && typeof s.P === "object" ? s.P : {}; pk = st === 1 ? 1 : 0; if (st >= 2) { lvA = cA = 1; calc(); } if (st >= 3) lvB = cB = 1; chartFor(); },
  };
};

/* ======================= sat — уусалт ба температур ======================= */
MODES.sat = (X, K) => {
  const T = X.T, TS = [0, 20, 40, 60, 80, 100];
  const SALT = {
    kno3: { n: "Калийн нитрат", f: "KNO₃", c: "#f8fafc", S: [13.3, 31.6, 63.9, 110, 169, 246], pc: "#2563eb" },
    nacl: { n: "Хоолны давс", f: "NaCl", c: "#f8fafc", S: [35.7, 35.9, 36.4, 37.1, 38.0, 39.2], pc: "#16a34a" },
    cuso4: { n: "Зэс(II)-ийн сульфат", f: "CuSO₄", c: "#1d6fe0", S: [14.3, 20.5, 28.7, 39.5, 55.5, 75.4], pc: "#0891b2", deep: "#0b56c9" },
    nh4cl: { n: "Аммонийн хлорид", f: "NH₄Cl", c: "#f1f5f9", S: [29.4, 37.2, 45.8, 55.3, 65.6, 77.3], pc: "#f59e0b" },
  };
  const keys = Object.keys(SALT), NP = 8;
  const Sat = (k, t) => { const S = SALT[k].S, x = X.clamp(t, 0, 100) / 20, i = Math.min(4, Math.floor(x)); return X.lerp(S[i], S[i + 1], x - i); };
  const HX = -0.5, HZ = 0.5;

  /* ---- 3D ---- */
  const hp = X.hotplate(); X.add(hp.g, HX, 0, HZ); X.tag(hp.g, "Халаагч хавтан, соронзон хутгагч");
  const by = hp.topY;
  const bk = X.vessel("beaker", { r: 0.95, h: 1.95, color: WATER, op: 0.28, level: 0.5 }); X.add(bk.g, HX, by, HZ); X.tag(bk.g, "Шилэн аяга — 100 г ус");
  const bar = X.cyl(0.05, 0.05, 0.42, "#ffffff", { r: 0.3 }); bar.rotation.z = Math.PI / 2; bar.position.set(0, 0.1, 0); const barP = new T.Group(); barP.add(bar); barP.position.y = 0.02; bk.g.add(barP);
  const sp = K.pile("#ffffff", 0.4, 0.35); sp.position.y = 0.05; sp.visible = false; bk.g.add(sp);
  const xg = new T.BoxGeometry(0.09, 0.07, 0.09), xs = Array.from({ length: 26 }, (_, i) => { const m = new T.Mesh(xg, X.mat("#ffffff", { r: 0.35 })); const a = i * 2.4, r = 0.2 + 0.62 * Math.sqrt((i + 0.5) / 26); m.position.set(Math.cos(a) * r, 0.09, Math.sin(a) * r); m.rotation.set(i, i * 1.7, i * 0.6); m.visible = false; bk.g.add(m); return m; });
  const stand = X.stand(6.2); X.add(stand.g, HX + 1.05, 0, HZ - 2.4); X.tag(stand.g, "Штатив");
  const cl = stand.clamp(4.3, 3.2, -1.478), th = K.thermo(3.5); th.g.position.set(0, by + 0.32 - 4.3, 0); cl.add(th.g); X.tag(th.g, "Термометр 0–100 °C");
  const jx = (k) => 2.6 + keys.indexOf(k) * 1.0;
  keys.forEach((k) => { const j = K.jar(SALT[k].c, SALT[k].f, { lid: false }); X.add(j, jx(k), 0, -1.6); X.tag(j, `${SALT[k].n} (${SALT[k].f}) — дарж сонгох`, () => { X.setParam("salt", k); onParam("salt"); }); });
  const mark = X.add(new T.Mesh(new T.ConeGeometry(0.14, 0.3, 4), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.5 })), 0, 1.4, -1.6); mark.rotation.x = Math.PI;
  const spoon = K.spoon(), SREST = [2.6, 0.04, 1.2]; X.add(spoon.g, ...SREST, 0.4); X.tag(spoon.g, "Халбага");
  const grains = K.grains(14, 0.05);
  const lbT = X.label("", [HX + 1.7, 3.3, HZ], { cls: "big" }), lbS = X.label("", [HX - 1.9, 1.9, HZ + 0.6]);
  X.label("Давснууд", [4.1, 1.75, -1.6]);

  /* ---- загвар ---- */
  let Tc = 20, madd = 0, dis = 0, pend = 0, np = 0, mpts = [], cooled = false, lastDot = "", sawX = false;
  const key = () => X.p.salt, und = () => Math.max(0, madd - dis);
  // хэмжсэн цэг бүр [t, S, давс] — давсныхаа муруйн өнгөөр (бараан өнгөөр) тэмдэглэгдэнэ
  const SER0 = keys.map((k) => ({ n: SALT[k].f, c: SALT[k].pc })).concat([{ n: "", c: "#e11d48" }]);
  function curves() {
    X.chartCfg({ series: SER0.concat(mpts.map((p) => ({ n: "", c: mix(SALT[p[2]].pc, "#000000", 0.35) }))) });
    keys.forEach((k, i) => X.plotSet(i, TS.map((t, j) => [t, SALT[k].S[j]]))); mpts.forEach((p, i) => X.plotSet(5 + i, [[p[0], p[1]]]));
    X.plotSet(4, [[+Tc.toFixed(1), +dis.toFixed(1)]]);
  }
  function render(dt) {
    const s = SALT[key()], u = und(), k = 1 - Math.exp(-dt * 5);
    bk.setLevel(0.5 + Math.min(0.42, madd / 560));
    const t = s.deep ? c01(dis / 60) : 0; K.fade(bk, s.deep ? mix("#cfe3fa", s.deep, t) : mix(WATER, "#eef4fb", c01(dis / 80)), 0.28 + (s.deep ? 0.5 * t : 0.1 * c01(dis / 80)), k);
    sp.visible = u > 0.4; if (sp.visible) { const r = 0.2 + 0.11 * Math.cbrt(u); sp.scale.set(Math.min(0.85, r), r * 0.36, Math.min(0.85, r)); sp.material = X.mat(s.c, { r: 0.9 }); }
    const n = Math.min(xs.length, Math.ceil(u / 2.5)), xm = X.mat(s.c, { r: 0.35 }); xs.forEach((m, i) => { m.visible = i < n; if (m.visible) m.material = xm; });
    th.set(Tc); hp.set(X.p.T > Tc + 1 ? 0.8 : 0);
    lbT.set(`t = ${Tc.toFixed(1)} °C`);
    lbS.set(u > 0.4 ? `Ханасан · тунадас ${u.toFixed(1)} г` : madd > 0 ? "Ханаагүй уусмал" : "100 г ус");
    const dot = Tc.toFixed(0) + "|" + dis.toFixed(0); if (dot !== lastDot) { lastDot = dot; X.plotSet(4, [[+Tc.toFixed(1), +dis.toFixed(1)]]); }
  }
  function newWater() { K.clear(); madd = dis = pend = 0; cooled = sawX = false; grains.hide(); spoon.g.position.set(...SREST); spoon.empty(); }
  function onParam(k) {
    if (k === "salt") { mark.position.x = jx(key()); if (madd > 0) { newWater(); X.note("Давс солигдсон тул шинэ ус авлаа"); } }
  }
  function add(g) {
    if (K.busy()) return; if (madd + g > 260) return X.note("Аяга дүүрлээ — «Шинэ ус» дарна", true);
    const s = SALT[key()];
    K.hop(spoon.g, [jx(key()), 0.6, -1.6], 2.0, 0.45, () => spoon.fill(s.c));
    K.hop(spoon.g, [HX + 0.1, by + 2.4, HZ], by + 3.0, 0.55, () => { spoon.empty(); madd += g; grains.drop(HX, by + 2.2, HZ, s.c, by + 0.15, by + bk.y, 0.2); X.step(0); });
    K.hop(spoon.g, SREST, by + 2.6, 0.45);
  }
  function act(k, down) {
    if (down === false) return;
    if (k === "a10") add(10); else if (k === "a25") add(25);
    else if (k === "cool") { X.setParam("T", 20); cooled = true; X.note("Халаагчийг унтрааж, 20 °C хүртэл хөргөж байна"); }
    else if (k === "new") { newWater(); X.note("Шинэ 100 г ус авлаа"); }
    else if (k === "rec") {
      if (madd <= 0) return X.note("Эхлээд давс нэмнэ", true);
      const tg = Math.min(madd, Sat(key(), Tc));
      if (Math.abs(Tc - X.p.T) > 0.8 || Math.abs(dis - tg) > 0.4 || K.busy()) return X.note("Температур, уусалт тогтворжихыг хүлээнэ үү", true);
      const s = SALT[key()], u = und(), sat = u > 0.4, dm = +(dis + (sat ? X.noise(0.5) : 0)).toFixed(1);
      X.row([s.f, +Tc.toFixed(1), dm, +u.toFixed(1), sat ? "ханасан" : "ханаагүй"]);
      if (sat) { X.step(1); X.step(2); mpts.push([+Tc.toFixed(1), dm, key()]); if (mpts.length > NP) mpts.shift(); curves(); if (mpts.length >= 3) X.step(3); }
      else X.note("Уусмал ханаагүй байна — ёроолд талст үлдтэл давс нэмнэ");
      if (mpts.length >= 2) { X.step(5);
        const grp = keys.filter((q) => mpts.some((p) => p[2] === q)).map((q) => { const ps = mpts.filter((p) => p[2] === q), dev = ps.reduce((a, p) => a + Math.abs(p[1] - Sat(q, p[0])), 0) / ps.length; return `${SALT[q].f} — ${ps.length} цэг (лавлах утгаас дунджаар ±${dev.toFixed(1)} г)`; }).join("; ");
        X.result(`<b>Уусалтын муруй.</b> Таны ${mpts.length} цэг тус бүр өөрийн давсны лавлах муруйн дагуу буулаа: ${grp}. ${s.f}: 20 °C-д ${Sat(key(), 20).toFixed(1)}, 60 °C-д ${Sat(key(), 60).toFixed(1)}, 80 °C-д ${Sat(key(), 80).toFixed(1)} г/100 г ус. KNO₃-ийн уусалт температур өсөхөд огцом нэмэгддэг бол NaCl-ийнх бараг өөрчлөгддөггүй. Халуун ханасан уусмалыг хөргөхөд илүүдэл давс <b>талстжин</b> ялгардаг — дахин талсжуулж цэвэршүүлэх аргын үндэс.`); }
    }
  }

  return {
    title: "Хатуу бодисын уусалт температураас хамаарах нь — уусалтын муруй",
    goal: "100 г усанд давсыг ханатал уусгаж, янз бүрийн температурт уусалтыг (г/100 г ус) хэмжин уусалтын муруй байгуулах; ханасан уусмалыг хөргөхөд талст ялгарахыг ажиглах.",
    kit: ["Халаагч хавтан, соронзон хутгагч", "Шилэн аяга 250 мл — 100 г нэрмэл ус", "Термометр 0–100 °C, штатив", "Халбага, жин", "KNO₃, NaCl, CuSO₄, NH₄Cl"],
    theory: "<p><b>Уусалт</b> — тухайн температурт 100 г уусгагчид уусаж ханасан уусмал үүсгэх бодисын хамгийн их масс (г/100 г ус).</p><p><b>Ханасан уусмал</b> — уусаагүй талсттайгаа тэнцвэрт байгаа уусмал; <b>ханаагүй</b> — дахин уусгах чадвартай.</p><p>Ихэнх давсны уусалт температур өсөхөд нэмэгдэнэ (уусах процесс дулаан шингээдэг): KNO₃ 20 °C-д 31.6 г, 80 °C-д 169 г. NaCl-ийнх 35.9 → 38.0 г — бараг өөрчлөгдөхгүй.</p><p>Хөргөхөд ялгарах талст: m = S(t₁) − S(t₂) (100 г усанд).</p>",
    safety: "Халуун хавтан, аяганд гар хүрэхгүй — хавчуур, бээлий хэрэглэнэ. KNO₃ исэлдүүлэгч — шатамхай зүйлээс хол байлгана. CuSO₄ хортой. Халуун уусмал үсрэхээс нүдний шил зүүнэ.",
    steps: ["Давсаа сонгож, 100 г усанд хэсэглэн нэмж хутгана", "Ёроолд уусаагүй талст үлдвэл уусмал ханасан — үүнийг ажиглана", "Температур тогтмол болоход ханасан уусмалыг бүртгэнэ", "Температурыг өсгөж, давс нэмж дахин ханаана — 3–4 цэг авна", "«Хөргөх» — халуун ханасан уусмалаас талст ялгарахыг ажиглана", "Цэгүүдээ лавлах муруйтай харьцуулж дүгнэнэ"],
    params: [{ k: "salt", n: "Давс", opts: keys.map((k) => [k, `${SALT[k].n} — ${SALT[k].f}`]), v: "kno3" }, { k: "T", n: "Халаагчийн температур", u: "°C", min: 20, max: 95, step: 5, v: 20 }],
    actions: [{ k: "a10", n: "+10 г давс", pri: true, icon: "plus" }, { k: "a25", n: "+25 г давс", icon: "plus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "cool", n: "Хөргөх (20 °C)", icon: "timer" }, { k: "new", n: "Шинэ ус", icon: "drop" }],
    chart: { x: "t, °C", y: "Уусалт, г/100 г ус", type: "line", xr: [0, 100], yr: [0, 250], series: SER0 },
    cols: ["Давс", "t, °C", "Ууссан, г/100 г", "Тунадас, г", "Төлөв"],
    view: { pos: [1.6, 5.6, 11.2], target: [0.9, 1.9, 0] },
    reset() { newWater(); Tc = 20; dis = 0; mpts = []; lastDot = ""; mark.position.x = jx(key()); X.plotClear(); curves(); X.result(null); bk._c = null; render(1); },
    onParam, onAction: act,
    tick(dt) {
      K.run(dt); grains.tick(dt);
      Tc += (X.p.T - Tc) * (1 - Math.exp(-dt * (X.p.T > Tc ? 0.55 : 0.4))) + (Math.abs(X.p.T - Tc) > 0.3 ? Math.sign(X.p.T - Tc) * dt * 1.2 : 0);
      if (Math.abs(X.p.T - Tc) < 0.3) Tc = X.p.T + 0;
      const tg = Math.min(madd, Sat(key(), Tc)), d = tg - dis; dis += X.clamp(d, -dt * 14, dt * 22);
      if (d < -0.5 && madd > 0 && !sawX) { sawX = true; X.note("❄ Хөргөхөд илүүдэл давс талстжиж байна"); X.step(4); }
      barP.rotation.y += dt * 12;
      render(dt);
    },
    read: () => [["t", Tc.toFixed(1), "°C"], ["Нэмсэн", madd.toFixed(0), "г"], ["Ууссан", dis.toFixed(1), "г/100 г"], ["Тунадас", und().toFixed(1), "г"], ["Уусалт S(t)", Sat(key(), Tc).toFixed(1), "г"]],
    busy: () => K.busy() || Math.abs(X.p.T - Tc) > 0.5,
    snap: () => ({ Tc, madd, dis, mpts }),
    load(s) { if (!s) return; K.clear(); Tc = s.Tc ?? 20; madd = s.madd || 0; dis = s.dis || 0; mpts = (s.mpts || []).filter((p) => Array.isArray(p)).map((p) => [p[0], p[1], SALT[p[2]] ? p[2] : key()]); lastDot = ""; mark.position.x = jx(key()); curves(); },
  };
};

/* ======================= ind — pH индикатор ======================= */
MODES.ind = (X, K) => {
  const T = X.T;
  const SUBS = [
    { k: "lemon", n: "Нимбэгний шүүс", s: "Нимбэг", pH: 2.3, c: "#f1e88f", op: 0.55 },
    { k: "vinegar", n: "Цагаан цуу (9 %)", s: "Цуу", pH: 2.5, c: "#f1f3ea", op: 0.3 },
    { k: "cola", n: "Кола ундаа", s: "Кола", pH: 2.7, c: "#3b1f12", op: 0.92, mask: 0.12 },
    { k: "coffee", n: "Хар кофе", s: "Кофе", pH: 5.0, c: "#4a2c17", op: 0.9, mask: 0.15 },
    { k: "milk", n: "Сүү", s: "Сүү", pH: 6.6, c: "#fbfbf4", op: 0.95, mask: 0.7 },
    { k: "water", n: "Нэрмэл ус", s: "Ус", pH: 7.0, c: WATER, op: 0.28 },
    { k: "soda", n: "Хүнсний сод (NaHCO₃)", s: "Сод", pH: 8.4, c: "#eef3f8", op: 0.32 },
    { k: "soap", n: "Савангийн уусмал", s: "Саван", pH: 10.0, c: "#e6ecf0", op: 0.5 },
    { k: "ammonia", n: "Шил цэвэрлэгч (NH₃)", s: "NH₃", pH: 11.4, c: "#cfe6fb", op: 0.42 },
    { k: "drain", n: "Хоолой цэвэрлэгч (NaOH)", s: "NaOH", pH: 13.6, c: "#eef2f6", op: 0.35 },
  ];
  const tab = (t, p) => { if (p <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (p <= t[i][0]) return mix(t[i - 1][1], t[i][1], (p - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[t.length - 1][1]; };
  const UNI = ["#c8102e", "#d7191c", "#e8431f", "#f26a21", "#f7941d", "#f9c623", "#d9d928", "#4caf50", "#2a9d7a", "#1f8aa5", "#2563c9", "#3949ab", "#4b3aa8", "#5e2aa0", "#5b1a8b"].map((c, i) => [i, c]);
  const CAB = [[1, "#e0314b"], [3, "#d6408f"], [5, "#a04fb5"], [7, "#6a4fc0"], [8, "#3f6fd0"], [10, "#2aa37a"], [12, "#b5c934"], [14, "#e8d53a"]];
  const uniName = (p) => p < 2.5 ? "улаан" : p < 4.5 ? "улбар шар" : p < 6.5 ? "шар" : p < 7.5 ? "ногоон" : p < 9.5 ? "хөх ногоон" : p < 11.5 ? "хөх" : "нил ягаан";
  const cls = (p) => p < 3 ? "хүчтэй хүчиллэг" : p < 6.5 ? "сул хүчиллэг" : p <= 7.5 ? "саармаг" : p <= 11 ? "сул шүлтлэг" : "хүчтэй шүлтлэг";
  const numObs = (v) => ({ hex: tab(UNI, v), name: uniName(v), est: "≈ " + v, num: v, cls: cls(v) });
  // шууд заалтын хавтанд багтах богино орчин (бүтэн нэр — хүснэгт, 3D шошгонд)
  const clsShort = (c) => /эсвэл/.test(c) ? "шүлт биш" : /–/.test(c) ? "хүчтэй биш" : /хүчиллэг/.test(c) ? "хүчиллэг" : /шүлтлэг/.test(c) ? "шүлтлэг" : "саармаг";
  const IND = {
    uni: { n: "Универсал индикатор (уусмал)", s: "Унив.", c: "#4a8f3c", obs: (p) => numObs(X.clamp(Math.round(p + X.noise(0.3)), 0, 14)) },
    paper: { n: "pH-ийн цаас (универсал)", s: "pH цаас", c: "#f5e7a1", obs: (p) => numObs(Math.round(p)) },
    litmus: { n: "Лакмус", s: "Лакмус", c: "#7a4fb0", obs: (p) => p < 4.5 ? { hex: "#e0344a", name: "улаан", est: "< 5", num: null, cls: "хүчиллэг" } : p > 8.3 ? { hex: "#3b5bd6", name: "хөх", est: "> 8", num: null, cls: "шүлтлэг" } : { hex: "#8b5fbf", name: "нил ягаан", est: "5 – 8", num: null, cls: "саармаг орчим" } },
    php: { n: "Фенолфталеин", s: "Ф.фт", c: "#f3f4f6", obs: (p) => p < 8.2 ? { hex: null, name: "өнгөгүй", est: "< 8.2", num: null, cls: "хүчиллэг эсвэл саармаг" } : { hex: mix("#f6c1dd", "#e0218a", (p - 8.2) / 1.8), name: p < 9.5 ? "цайвар ягаан" : "час ягаан", sh: p < 9.5 ? "ягаавтар" : "час ягаан", est: "> 8.2", num: null, cls: "шүлтлэг" } },
    mo: { n: "Метил улбар шар", s: "М.оранж", c: "#f08a24", obs: (p) => p < 3.1 ? { hex: "#e23b3b", name: "улаан", est: "< 3.1", num: null, cls: "хүчтэй хүчиллэг" } : p < 4.4 ? { hex: "#f0832c", name: "улбар шар", est: "3.1 – 4.4", num: null, cls: "хүчиллэг" } : { hex: "#f4c63c", name: "шар", est: "> 4.4", num: null, cls: "сул хүчиллэг – шүлтлэг" } },
    cab: { n: "Улаан байцааны шүүс (байгалийн)", s: "Байцаа", c: "#6b3fa0", obs: (p) => ({ hex: tab(CAB, p), sh: p < 3.5 ? "улаавтар" : null, name: p < 3.5 ? "улаан ягаан" : p < 6.3 ? "нил ягаан" : p < 9 ? "хөх" : p < 11.8 ? "ногоон" : "шар", est: p < 3.5 ? "1 – 3" : p < 6.3 ? "4 – 6" : p < 9 ? "7 – 8" : p < 11.8 ? "9 – 11" : "12 – 14", num: null, cls: cls(p < 3.5 ? 2 : p < 6.3 ? 5 : p < 7.6 ? 7 : p < 11.8 ? 9 : 13) }) },
  };
  const ikeys = Object.keys(IND).filter((k) => k !== "paper"), RX0 = -1.3, RZ = 0.9, GAP = 0.62, BZ2 = 1.0, bx = (k) => 3.1 + ikeys.indexOf(k) * 0.78;

  /* ---- 3D ---- */
  const rk = X.rack(SUBS.length, { gap: GAP }); X.add(rk.g, RX0, 0, RZ); X.tag(rk.g, "Сорьцны тавиур");
  const tx = (i) => RX0 + rk.slots[i][0], TY = rk.slots[0][1], TOP = TY + 1.72;
  const tubes = SUBS.map((s, i) => {
    const v = X.vessel("tube", { r: 0.2, h: 1.7, color: s.c, op: s.op, level: 0.55 }); X.add(v.g, tx(i), TY, RZ);
    X.tag(v.g, `${i + 1}. ${s.n} — дарж сонгох`, () => { X.setParam("tube", s.k); onParam("tube"); });
    X.add(X.text(String(i + 1), { w: i > 8 ? 0.26 : 0.18, size: 60, color: "#1e293b" }), tx(i), 0.42, RZ + 0.36);
    return { v, ind: null, t: 0, obs: null };
  });
  // pH-ийн хуваарь (самбар)
  const SX = 0.6, SZ = -2.3, px = (p) => SX - 4.2 + p * 0.6;
  X.tag(X.add(X.rbox(9.6, 2.25, 0.12, 0.05, "#f8fafc", { r: 0.6 }), SX, 1.5, SZ), "pH-ийн хуваарь: 0 (хүчтэй хүчил) … 7 (саармаг) … 14 (хүчтэй шүлт)");
  [-4.3, 4.3].forEach((x) => { X.add(X.box(0.14, 1.5, 0.14, "#64748b", { m: 0.4 }), SX + x, 0, SZ - 0.05); X.add(X.box(0.6, 0.08, 1.0, "#475569"), SX + x, 0, SZ - 0.05); });
  UNI.forEach(([p, c]) => { X.add(X.box(0.56, 0.7, 0.05, c, { r: 0.5 }), px(p), 2.45, SZ + 0.07); X.add(X.text(String(p), { w: p > 9 ? 0.34 : 0.2, size: 60, color: "#0f172a" }), px(p), 2.2, SZ + 0.08); });
  X.add(X.text("ХҮЧИЛЛЭГ", { w: 1.7, size: 56, color: "#b91c1c" }), px(2.5), 3.42, SZ + 0.08); X.add(X.text("СААРМАГ", { w: 1.5, size: 56, color: "#15803d" }), px(7), 3.42, SZ + 0.08); X.add(X.text("ШҮЛТЛЭГ", { w: 1.55, size: 56, color: "#4338ca" }), px(11.5), 3.42, SZ + 0.08);
  const ptr = X.add(new T.Mesh(new T.ConeGeometry(0.17, 0.34, 4), X.mat("#0f172a")), px(7), 1.78, SZ + 0.12); ptr.visible = false;
  ikeys.forEach((k) => { const b = X.bottle({ h: 0.62, r: 0.25, color: k === "php" ? "#9aa3ad" : IND[k].c, label: IND[k].s }); X.add(b, bx(k), 0, BZ2); X.tag(b, `${IND[k].n} — дарж сонгох`, () => { X.setParam("ind", k); onParam("ind"); }); });
  const dr = K.dropper(), dpos = () => [bx(X.p.ind === "paper" ? "uni" : X.p.ind), 0.55, BZ2]; X.add(dr.g, ...dpos()); X.tag(dr.g, "Дусаагуур");
  const PB = [4.6, 0, 2.4]; const pbox = X.add(X.rbox(1.2, 0.26, 0.6, 0.05, "#fde68a", { r: 0.7 }), ...PB); X.tag(pbox, "pH-ийн цаас — дарж сонгох", () => { X.setParam("ind", "paper"); onParam("ind"); });
  const pbt = X.text("pH 0–14", { w: 0.8, size: 56, color: "#92400e" }); pbt.rotation.x = -Math.PI / 2; X.add(pbt, PB[0], 0.275, PB[2]);
  const strip = new T.Group(), SREST = [PB[0] - 0.9, 0.03, PB[2] + 0.45]; strip.add(X.box(0.13, 1.0, 0.012, "#f5e7a1", { r: 0.8 }));
  const tipM = K.own("#f5e7a1", { r: 0.8 }), tip = X.box(0.135, 0.3, 0.016, tipM); strip.add(tip); X.add(strip, ...SREST); strip.rotation.x = -Math.PI / 2; X.tag(strip, "pH-ийн цаасан тууз");
  const sel = X.add(new T.Mesh(new T.ConeGeometry(0.12, 0.26, 4), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.5 })), 0, TOP + 0.75, RZ); sel.rotation.x = Math.PI;
  const lbSel = X.label("", [RX0, TOP + 1.05, RZ], { cls: "big" }); // тавиурын голд тогтмол — сум (sel) нь сонгосон хуруу шилийг заана
  X.label("Индикаторууд", [bx("php"), 1.55, BZ2]);

  /* ---- загвар ---- */
  let paper = null, done = {}, last = null;
  const idx = () => Math.max(0, SUBS.findIndex((s) => s.k === X.p.tube));
  const obsOf = (i) => X.p.ind === "paper" ? (paper && paper.i === i ? paper.obs : null) : (tubes[i].ind === X.p.ind && tubes[i].t > 0.6 ? tubes[i].obs : null);
  function showSel() {
    const i = idx(), s = SUBS[i], o = obsOf(i); sel.position.x = tx(i);
    lbSel.set(`${i + 1}. ${s.n}` + (o ? ` — ${s.mask && s.mask < 0.3 && X.p.ind !== "paper" ? "өнгө ялгагдахгүй" : o.name + ", pH " + o.est}` : ""));
  }
  function point(o) { last = o; if (o && o.num != null) { ptr.visible = true; ptr.position.x = px(o.num); } }
  function render(dt) {
    const k = 1 - Math.exp(-dt * 5);
    tubes.forEach((tb, i) => { const s = SUBS[i]; if (tb.ind) tb.t = Math.min(1, tb.t + dt * 1.4);
      const h = tb.ind && tb.obs.hex ? mix(s.c, tb.obs.hex, (s.mask ?? 1) * tb.t) : s.c; K.fade(tb.v, h, tb.ind && tb.obs.hex ? Math.max(s.op, 0.3 + 0.48 * tb.t) : s.op, k); tb.v.setLevel(0.55 + (tb.ind ? 0.04 : 0)); });
    showSel();
  }
  function recRow(i) {
    const s = SUBS[i], o = obsOf(i); if (!o) return false;
    const masked = s.mask && s.mask < 0.3 && X.p.ind !== "paper";
    X.row([s.n, IND[X.p.ind].s, masked ? "ялгагдахгүй (бараан уусмал)" : o.name, masked ? "—" : o.est, masked ? "pH цаасаар шалга" : o.cls]);
    if (!masked && o.num != null) { done[s.k] = o.num; X.bars(SUBS.filter((q) => done[q.k] != null).map((q) => [q.s, done[q.k], tab(UNI, done[q.k])])); }
    X.step(3);
    const n = Object.keys(done).length;
    if (n >= 5) { X.step(4); const nm = (f) => SUBS.filter((q) => done[q.k] != null && f(done[q.k])).map((q) => `${q.s} (${done[q.k]})`).join(", ") || "—";
      // хамгийн хүчиллэг бүртгэсэн бодисыг нэрмэл устай харьцуулна (бүртгэсэн утгаар)
      const ac = SUBS.filter((q) => done[q.k] != null && done[q.k] < 6.5).sort((a, b) => done[a.k] - done[b.k])[0], grp = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
      X.result(`<b>Ангилал (${n} бодис).</b> Хүчиллэг (pH &lt; 7): ${nm((v) => v < 6.5)}.<br>Саармаг (pH ≈ 7): ${nm((v) => v >= 6.5 && v <= 7.5)}.<br>Шүлтлэг (pH &gt; 7): ${nm((v) => v > 7.5)}.<br>pH нэг нэгжээр буурахад [H⁺] 10 дахин өснө` + (ac ? `: ${ac.n.toLowerCase()} (pH ≈ ${done[ac.k]}) нэрмэл уснаас (pH 7) 10<sup>${7 - done[ac.k]}</sup> = <b>${grp(Math.round(10 ** (7 - done[ac.k])))}</b> дахин хүчиллэг.` : ".")); }
    return true;
  }
  function test(i, rec) {
    const s = SUBS[i], ik = X.p.ind;
    if (ik === "paper") {
      K.seq(0.01, null, () => { strip.rotation.x = 0; K.paint(tipM, "#f5e7a1"); });
      K.hop(strip, [tx(i), TY + 0.4, RZ], TOP + 1.3, rec ? 0.3 : 0.5, () => { const o = IND.paper.obs(s.pH); paper = { i, obs: o }; K.paint(tipM, o.hex); point(o); X.step(1); X.step(2); });
      K.hop(strip, [tx(i), TOP + 0.55, RZ + 0.25], TOP + 0.8, rec ? 0.2 : 0.4, () => { if (rec) recRow(i); });
      K.wait(rec ? 0.1 : 0.35); layStrip(i, rec ? 0.35 : 0.6);
    } else {
      const tb = tubes[i];
      K.hop(dr.g, [tx(i), TOP + 0.12, RZ], TOP + 1.2, rec ? 0.3 : 0.5, () => {
        if (tb.ind !== ik) { tb.ind = ik; tb.t = 0; tb.obs = IND[ik].obs(s.pH); }
        X.drop([tx(i), TOP + 0.1, RZ], TY + tb.v.y, IND[ik].c); X.step(1); X.step(2); point(tb.obs);
        if (s.mask && s.mask < 0.3) X.note(`${s.n} өөрөө бараан өнгөтэй тул индикаторын өнгө ялгагдахгүй — pH-ийн цаас хэрэглэнэ`, true);
      });
      K.wait(rec ? 0.75 : 0.5, () => { if (rec) recRow(i); });
    }
  }
  // уншсан туузыг тухайн хуруу шилийн урд тавцан дээр хэвтүүлнэ (өнгөт үзүүр нь урагшаа — харагдана)
  const lay = (i) => [tx(i), 0.012, RZ + 1.55];
  function layStrip(i, d) {
    let f = null; const to = lay(i);
    K.seq(d, (e, k) => { if (!f) f = [strip.position.x, strip.position.y, strip.position.z, strip.rotation.x];
      strip.position.set(X.lerp(f[0], to[0], e), X.lerp(f[1], to[1], e) + 0.5 * Math.sin(Math.PI * k), X.lerp(f[2], to[2], e)); strip.rotation.x = X.lerp(f[3], -Math.PI / 2, e); });
  }
  function home() { if (X.p.ind === "paper") K.hop(dr.g, dpos(), TOP + 1.2, 0.4); else K.hop(dr.g, dpos(), TOP + 1.2, 0.45); }
  function onParam(k) {
    if (k === "ind" && !K.busy()) { dr.g.position.set(...dpos()); K.paint(dr.liq.material, IND[X.p.ind === "paper" ? "uni" : X.p.ind].c); }
    if (k === "tube") X.step(0);
    showSel();
  }
  function act(k, down) {
    if (down === false) return; if (K.defer(k)) return;
    if (k === "test") { test(idx(), false); if (X.p.ind !== "paper") home(); }
    else if (k === "all") { SUBS.forEach((_, i) => test(i, true)); if (X.p.ind !== "paper") home(); else K.wait(0.1); }
    else if (k === "rec") { if (!recRow(idx())) X.note("Энэ сорьцыг сонгосон индикатороор хараахан шалгаагүй байна — «Шалгах» дарна", true); }
    else if (k === "wash") { tubes.forEach((tb) => { tb.ind = null; tb.t = 0; tb.obs = null; }); paper = null; ptr.visible = false; strip.position.set(...SREST); strip.rotation.x = -Math.PI / 2; K.paint(tipM, "#f5e7a1"); X.note("Сорьцуудыг шинэчиллээ"); }
  }

  return {
    title: "Ахуйн бодисын орчныг индикатороор тодорхойлох (pH)",
    goal: "Ахуйн 10 бодисын уусмалын орчныг универсал индикатор, pH-ийн цаас, лакмус, фенолфталеин, метил улбар шар, байгалийн индикатороор шалгаж, pH-ийн хуваарьт байрлуулан хүчиллэг, саармаг, шүлтлэг гэж ангилах.",
    kit: ["Сорьцны тавиур, 10 хуруу шил", "Дусаагуур", "Универсал индикатор, лакмус, фенолфталеин, метил улбар шар", "Улаан байцааны шүүс (байгалийн индикатор)", "pH-ийн цаас (0–14), өнгөний хуваарь", "Дээж: нимбэг, цуу, кола, кофе, сүү, ус, сод, саван, шил цэвэрлэгч, хоолой цэвэрлэгч"],
    theory: "<p><b>pH = −lg[H⁺]</b>. Саармаг орчинд [H⁺] = [OH⁻] = 10⁻⁷ моль/л → pH = 7. Хүчиллэг орчинд pH &lt; 7, шүлтлэг орчинд pH &gt; 7. pH нэг нэгжээр өөрчлөгдөхөд [H⁺] <b>10 дахин</b> өөрчлөгдөнө.</p><p><b>Индикатор</b> — орчноос хамаарч өнгөө өөрчилдөг сул органик хүчил/суурь: HInd ⇌ H⁺ + Ind⁻.</p><ul><li>Лакмус: хүчилд улаан, шүлтэд хөх (шилжих муж pH 5–8)</li><li>Фенолфталеин: pH &lt; 8.2 өнгөгүй, шүлтэд час ягаан</li><li>Метил улбар шар: pH &lt; 3.1 улаан, &gt; 4.4 шар</li><li>Универсал индикатор: улаан (0) → шар (5) → ногоон (7) → хөх (10) → нил ягаан (14)</li></ul><p>Улаан байцааны антоциан нь байгалийн универсал индикатор.</p>",
    safety: "Хоолой цэвэрлэгч (NaOH), шил цэвэрлэгч (NH₃) идэмхий — нүдний шил, бээлий заавал. Ахуйн химийн бодисуудыг хооронд нь хольж болохгүй (хортой хий ялгарна). Дээжийг амталж болохгүй. Дусаагуурыг дээж бүрийн дараа зайлна.",
    steps: ["Сорьцоо сонгоно (хуруу шилийг дарж болно)", "Индикатороо сонгож «Шалгах» дарна — 2–3 дусал нэмэх эсвэл pH цаас дүрэх", "Өнгийг pH-ийн хуваарьтай харьцуулж pH-ийг тодорхойлно", "Ажиглалтаа бүртгэнэ («Бүгдийг шалгах» — бүх сорьцыг дараалан)", "5-аас дээш бодисыг хүчиллэг / саармаг / шүлтлэг гэж ангилна", "Өөр индикатороор давтаж, шилжих мужийг харьцуулна"],
    params: [{ k: "tube", n: "Сорьц", opts: SUBS.map((s, i) => [s.k, `${i + 1}. ${s.n}`]), v: "lemon" }, { k: "ind", n: "Индикатор", opts: ["uni", "paper", "litmus", "php", "mo", "cab"].map((k) => [k, IND[k].n]), v: "uni" }],
    actions: [{ k: "test", n: "Шалгах", pri: true, icon: "drop" }, { k: "all", n: "Бүгдийг шалгах", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "wash", n: "Шинэ сорьц", icon: "reset" }],
    chart: { x: "Бодис", y: "pH", yr: [0, 14], lines: [{ y: 7, n: "саармаг", c: "#16a34a" }] },
    cols: ["Бодис", "Индикатор", "Өнгө", "pH", "Орчин"],
    view: { pos: [0.6, 5.8, 12.2], target: [0.5, 1.6, -0.5] },
    reset() { K.clear(); K.pend.length = 0; tubes.forEach((tb, i) => { tb.ind = null; tb.t = 0; tb.obs = null; tb.v._c = null; }); paper = null; done = {}; last = null; ptr.visible = false; dr.g.position.set(...dpos()); strip.position.set(...SREST); strip.rotation.x = -Math.PI / 2; K.paint(tipM, "#f5e7a1"); X.plotClear(); X.result(null); onParam("ind"); render(1); },
    onParam, onAction: act,
    tick(dt) { K.run(dt); K.next(act); render(dt); },
    read: () => { const i = idx(), o = obsOf(i), s = SUBS[i], m = s.mask && s.mask < 0.3 && X.p.ind !== "paper"; return [["Сорьц", s.s], ["Индикатор", IND[X.p.ind].s], ["Өнгө", o ? (m ? "бүрхэг" : o.sh || o.name) : "—"], ["pH", o && !m ? o.est : "—"], ["Орчин", o && !m ? clsShort(o.cls) : "—"]]; },
    busy: () => K.busy(),
    snap: () => ({ t: tubes.map((tb) => tb.ind ? [tb.ind, tb.obs] : 0), paper, done }),
    load(s) { if (!s) return; K.clear(); (s.t || []).forEach((v, i) => { const tb = tubes[i]; if (!tb) return; if (v) { tb.ind = v[0]; tb.obs = v[1]; tb.t = 1; } else { tb.ind = null; tb.t = 0; tb.obs = null; } }); paper = s.paper || null; done = s.done || {};
      if (paper) { strip.rotation.x = -Math.PI / 2; strip.position.set(...lay(paper.i)); K.paint(tipM, paper.obs.hex); point(paper.obs); } },
  };
};

/* ======================= signs — химийн урвалын шинж тэмдэг ======================= */
MODES.signs = (X, K) => {
  const T = X.T, CL = "#eef3f8", T0 = 22;
  // A — аяган дахь бодис [нэр, өнгө, тунгалаг бус байдал]; B — нэмэх бодис (solid: хатуу); tau — урвалын хугацаа (с)
  const RX = {
    agcl: { n: "AgNO₃ + NaCl", A: ["AgNO₃ уусмал", CL, 0.3], B: ["NaCl уусмал", CL, 0.3], eq: "AgNO₃ + NaCl → AgCl↓ + NaNO₃", ion: "Ag⁺ + Cl⁻ → AgCl↓", ppt: ["#f4f4f1", "цагаан ээдэмцэр", "цагаан"], dT: 0.3, tau: 0.8 },
    cuoh: { n: "CuSO₄ + NaOH", A: ["CuSO₄ уусмал", "#2f86e6", 0.6], B: ["NaOH уусмал", CL, 0.3], eq: "CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄", ion: "Cu²⁺ + 2OH⁻ → Cu(OH)₂↓", ppt: ["#4f9be6", "цэнхэр царцмаг", "цэнхэр"], after: ["#dbe8f6", 0.35], dT: 0.6, tau: 1.0 },
    baso4: { n: "BaCl₂ + Na₂SO₄", A: ["BaCl₂ уусмал", CL, 0.3], B: ["Na₂SO₄ уусмал", CL, 0.3], eq: "BaCl₂ + Na₂SO₄ → BaSO₄↓ + 2NaCl", ion: "Ba²⁺ + SO₄²⁻ → BaSO₄↓", ppt: ["#ffffff", "цагаан нарийн талст", "цагаан"], dT: 0.2, tau: 0.8 },
    feoh: { n: "FeCl₃ + NaOH", A: ["FeCl₃ уусмал", "#e3a81c", 0.55], B: ["NaOH уусмал", CL, 0.3], eq: "FeCl₃ + 3NaOH → Fe(OH)₃↓ + 3NaCl", ion: "Fe³⁺ + 3OH⁻ → Fe(OH)₃↓", ppt: ["#8a3b12", "улаан хүрэн", "хүрэн"], after: ["#efe6d8", 0.35], dT: 0.5, tau: 1.0 },
    pbi2: { n: "Pb(NO₃)₂ + KI", A: ["Pb(NO₃)₂ уусмал", CL, 0.3], B: ["KI уусмал", CL, 0.3], eq: "Pb(NO₃)₂ + 2KI → PbI₂↓ + 2KNO₃", ion: "Pb²⁺ + 2I⁻ → PbI₂↓", ppt: ["#f6c800", "тод шар («алтан бороо»)", "тод шар"], after: ["#f3eeb5", 0.4], dT: 0.2, tau: 0.8 },
    co2: { n: "Na₂CO₃ + HCl", A: ["HCl уусмал", CL, 0.3], B: ["Na₂CO₃ уусмал", CL, 0.3], eq: "Na₂CO₃ + 2HCl → 2NaCl + H₂O + CO₂↑", ion: "CO₃²⁻ + 2H⁺ → H₂O + CO₂↑", gas: ["CO₂", 1.0], dT: 1.4, tau: 4 },
    marble: { n: "CaCO₃ (гантиг) + HCl", A: ["HCl уусмал", CL, 0.3], B: ["Гантигийн үйрмэг CaCO₃", "#e8e6df", 0], solid: 0.35, eq: "CaCO₃ + 2HCl → CaCl₂ + H₂O + CO₂↑", ion: "CaCO₃ + 2H⁺ → Ca²⁺ + H₂O + CO₂↑", gas: ["CO₂", 0.7], dT: 1.6, tau: 9 },
    zn: { n: "Zn + HCl", A: ["HCl уусмал", CL, 0.3], B: ["Цайрын мөхлөг Zn", "#9aa3ad", 0], solid: 0.55, eq: "Zn + 2HCl → ZnCl₂ + H₂↑", ion: "Zn + 2H⁺ → Zn²⁺ + H₂↑", gas: ["H₂", 0.8], dT: 6.2, tau: 9 },
    neut: { n: "NaOH (+ фенолфталеин) + HCl", A: ["NaOH + фенолфталеин", "#e0218a", 0.62], B: ["HCl уусмал", CL, 0.3], eq: "NaOH + HCl → NaCl + H₂O + Q", ion: "H⁺ + OH⁻ → H₂O", col: [CL, 0.3, "час ягаан → өнгөгүй"], dT: 6.7, tau: 0.9 },
    scn: { n: "FeCl₃ + KSCN", A: ["FeCl₃ уусмал", "#ecc45a", 0.45], B: ["KSCN уусмал", CL, 0.3], eq: "FeCl₃ + 3KSCN ⇌ Fe(SCN)₃ + 3KCl", ion: "Fe³⁺ + 3SCN⁻ ⇌ Fe(SCN)₃", col: ["#8f0d12", 0.9, "шар → цусан улаан"], dT: 0.1, tau: 0.7 },
    nh4: { n: "NH₄NO₃ + H₂O (уусах)", A: ["Нэрмэл ус", WATER, 0.28], B: ["NH₄NO₃ талст", "#f8fafc", 0], solid: 0, eq: "NH₄NO₃(т) → NH₄⁺(у) + NO₃⁻(у) − Q", ion: "дулаан шингээх (эндотерм) уусалт", dT: -9.6, tau: 5, phys: true },
  };
  const keys = Object.keys(RX), AX = -0.8, AZ = 0.6, AY = 0.06, BREST = [1.9, 0, 1.1], POUR = [AX + 1.19, 2.93, AZ], TH = 1.75;

  /* ---- 3D ---- */
  X.tag(X.add(X.rbox(2.5, AY, 2.5, 0.02, "#f8fafc", { r: 0.35 }), AX, 0, AZ), "Цагаан хавтан — өнгийг тод харахад");
  const va = X.vessel("beaker", { r: 0.85, h: 1.8, color: CL, op: 0.3, level: 0.36 }); X.add(va.g, AX, AY, AZ); X.tag(va.g, "Шилэн аяга — урвалж A");
  const vb = X.vessel("beaker", { r: 0.5, h: 1.05, color: CL, op: 0.3, level: 0.6 }); X.add(vb.g, ...BREST); X.tag(vb.g, "Жижиг аяга — урвалж B (дарж холих)", () => act("mix"));
  const sedM = K.own("#ffffff", { r: 0.95 }), sed = X.cyl(0.78, 0.8, 1, sedM, { seg: 32 }); sed.position.y = 0.05; sed.visible = false; va.g.add(sed);
  const flk = X.bubbles({ parent: va.g, r: 0.68, y0: 1.0, y1: 1.12, size: 0.04, n: 70, speed: -0.38, color: "#ffffff" });
  const gas = X.bubbles({ parent: va.g, r: 0.62, y0: 0.14, y1: () => va.y, size: 0.035, n: 80, speed: 1.15 });
  const cg = new T.DodecahedronGeometry(0.12, 0), chM = K.own("#e8e6df", { r: 0.7 });
  const chA = Array.from({ length: 7 }, (_, i) => { const m = new T.Mesh(cg, chM); const a = i * 0.9; m.position.set(Math.cos(a) * (0.2 + 0.07 * i), 0.14, Math.sin(a) * (0.2 + 0.07 * i)); m.rotation.set(i, i * 2, i * 3); m.visible = false; va.g.add(m); return m; });
  const chB = Array.from({ length: 6 }, (_, i) => { const m = new T.Mesh(cg, chM); const a = i * 1.05; m.position.set(Math.cos(a) * 0.22, 0.13 + (i % 2) * 0.1, Math.sin(a) * 0.22); m.rotation.set(i * 2, i, i * 3); m.visible = false; vb.g.add(m); return m; });
  const stM = K.own(CL, { op: 0.75, r: 0.1 }), stream = X.cyl(0.04, 0.03, 1, stM, { seg: 8 }); X.add(stream, AX + 0.25, 0, AZ); stream.visible = false;
  const grains = K.grains(8, 0.08);
  const stand = X.stand(6); X.add(stand.g, AX + 1.5, 0, AZ - 2.35); X.tag(stand.g, "Штатив");
  // термометр A аягын зүүн-хойд хэсэгт (≈ AX − 0.35, AZ − 0.1) — B аягыг асгахад (баруун талаас) хүрэхгүй
  const cl = stand.clamp(3.9, 2.91, -1.85), th = K.thermo(3.4); th.g.position.set(0, AY + 0.3 - 3.9, 0); cl.add(th.g); X.tag(th.g, "Термометр");
  ["HCl", "NaOH", "AgNO₃", "CuSO₄", "FeCl₃", "KI"].forEach((n, i) => X.tag(X.add(X.bottle({ label: n, h: 1.05, r: 0.34, color: ["#7c5a2b", "#0e7490", "#4b3621", "#1d4ed8", "#a16207", "#7c5a2b"][i] }), 2.6 + i * 0.85, 0, -2.2), `Урвалж: ${n}`));
  const lbA = X.label("", [AX - 1.5, 1.5, AZ + 0.4]), lbB = X.label("", vb.g), lbT = X.label("", [AX - 1.55, 3.25, AZ - 0.1], { cls: "big" });

  /* ---- загвар ---- */
  let mixed = false, p = 0, settle = 0, Tc = T0, tm = 0, ext = 0, lastP = -1, fin = false, pour = 0, Tsh = T0, nT = 0, recd = {};
  const R = () => RX[X.p.rx];
  function load0() {
    const r = R(); K.clear(); K.pend.length = 0; mixed = fin = false; p = settle = tm = ext = pour = 0; Tc = Tsh = T0; lastP = -1;
    vb.g.position.set(...BREST); vb.g.rotation.z = 0; grains.hide(); stream.visible = false;
    va._c = vb._c = null; K.liq(va, r.A[1], r.A[2]); va.setLevel(0.36);
    if (r.solid != null) { vb.setLevel(0); K.paint(chM, r.B[1]); chB.forEach((m) => { m.visible = true; }); } else { vb.setLevel(0.6); K.liq(vb, r.B[1], r.B[2]); chB.forEach((m) => { m.visible = false; }); }
    chA.forEach((m) => { m.visible = false; m.scale.setScalar(1); }); sed.visible = false;
    lbA.set("A: " + r.A[0]); lbB.set("B: " + r.B[0]);
    X.plotClear(); X.plot(0, 0, T0); X.result(null);
  }
  function render(dt) {
    const r = R(), k = 1 - Math.exp(-dt * 6);
    let hex = r.A[1], op = r.A[2];
    if (mixed) {
      if (r.col) { hex = mix(r.A[1], r.col[0], p); op = X.lerp(r.A[2], r.col[1], p); }
      else if (r.after) { hex = mix(r.A[1], r.after[0], p); op = X.lerp(r.A[2], r.after[1], p); }
      if (r.ppt) { const cloud = p * (1 - 0.8 * settle); hex = mix(hex, r.ppt[0], cloud); op = X.lerp(op, 0.92, cloud); }
    }
    K.fade(va, hex, op, k);
    sed.visible = !!r.ppt && settle * p > 0.02; if (sed.visible) { sed.scale.y = 0.24 * settle * p; K.paint(sedM, r.ppt[0]); }
    flk.set(r.ppt && mixed && settle < 0.97 ? p * (1 - settle) : 0); if (r.ppt) K.paint(flk.mesh.material, r.ppt[0]);
    gas.set(r.gas && mixed && p < 1 ? r.gas[1] * Math.pow(1 - p, 0.6) + 0.05 : 0);
    if (r.solid != null && mixed) { const sc = Math.max(0.001, 1 - (1 - r.solid) * p); chA.forEach((m) => { m.visible = sc > 0.03; m.scale.setScalar(sc); }); }
    stream.visible = pour > 0.02 && pour < 0.98 && r.solid == null; if (stream.visible) { const y0 = AY + va.y; stream.position.y = y0; stream.scale.y = 2.25 - y0; K.paint(stM, r.B[1]); }
    th.set(Tc); lbT.set(`t = ${Tsh.toFixed(1)} °C`);
  }
  function finish() {
    const r = R(); fin = true; X.step(2); X.step(3);
    const sg = []; if (r.ppt) sg.push(`<b>тунадас</b> — ${r.ppt[1]}`); if (r.gas) sg.push(`<b>хий</b> ялгарсан (${r.gas[0]}↑)`); if (r.col) sg.push(`<b>өнгө</b> өөрчлөгдсөн (${r.col[2]})`); if (r.after && !r.ppt) sg.push("<b>өнгө</b> өөрчлөгдсөн");
    if (Math.abs(r.dT) >= 1) sg.push(`<b>дулаан</b> ${r.dT > 0 ? "ялгарсан — экзотерм" : "шингээгдсэн — эндотерм"} (Δt ≈ ${ext >= 0 ? "+" : ""}${ext.toFixed(1)} °C)`);
    X.result(`<b>${r.eq}</b><br>${r.ion}<br>Шинж тэмдэг: ${sg.join("; ")}.` + (r.phys ? "<br><i>Анхаар:</i> энэ бол уусах үзэгдэл — шинэ бодис үүсээгүй. Дулааны өөрчлөлт дангаараа химийн урвалын баталгаа биш." : ""));
  }
  function onParam(k) { if (k === "rx") load0(); }
  function act(k, down) {
    if (down === false) return;
    if (k === "new") return load0();
    if (K.defer(k)) return;
    const r = R();
    if (k === "mix") {
      if (mixed) return X.note("Аль хэдийн холисон — «Шинээр» дарж сав суулгаа солино");
      X.step(0);
      K.hop(vb.g, POUR, 3.5, 0.6); K.seq(0.3, (e) => { vb.g.rotation.z = TH * e; if (r.solid == null) vb.setLevel(0.6 * (1 - e * 0.5)); }, () => {
        mixed = true; tm = 0; X.step(1);
        if (r.solid != null) { chB.forEach((m) => { m.visible = false; }); grains.drop(AX + 0.25, 2.2, AZ, r.B[1], AY + 0.2, AY + va.y, 0.12); } });
      K.seq(0.6, (e) => { pour = e; if (r.solid == null) { vb.setLevel(0.3 * (1 - e)); va.setLevel(0.36 + 0.26 * e); } });
      K.seq(0.3, (e) => { vb.g.rotation.z = TH * (1 - e); }); K.hop(vb.g, BREST, 3.5, 0.6);
    } else if (k === "rec") {
      if (!mixed || p < 0.6) return X.note("Эхлээд урвалжуудаа холиод урвал явагдахыг ажиглана", true);
      recd[X.p.rx] = 1;
      X.row([r.n, r.ppt ? r.ppt[1] : "—", r.gas ? r.gas[0] + "↑" : "—", r.col ? r.col[2] : r.after ? "өөрчлөгдсөн" : "—", (ext >= 0 ? "+" : "") + ext.toFixed(1), r.eq]);
      X.step(4); if (Object.keys(recd).length >= 4) X.step(5);
    }
  }

  return {
    title: "Химийн урвалын шинж тэмдэг: тунадас, хий, өнгө, дулаан",
    goal: "Хоёр бодисыг холиход тунадас үүсэх, хий ялгарах, өнгө өөрчлөгдөх, дулаан ялгарах/шингээгдэх зэрэг шинж тэмдгээр химийн урвал явагдсаныг таньж, урвалын тэгшитгэлийг бичих.",
    kit: ["Шилэн аяга 250 мл, 100 мл", "Термометр, штатив", "Цагаан хавтан", "Уусмал: AgNO₃, NaCl, CuSO₄, NaOH, BaCl₂, Na₂SO₄, FeCl₃, Pb(NO₃)₂, KI, HCl, Na₂CO₃, KSCN", "Хатуу бодис: гантиг (CaCO₃), цайр, NH₄NO₃", "Фенолфталеин"],
    theory: "<p><b>Химийн урвал</b> — шинэ бодис үүсэх хувирал. Шинж тэмдэг:</p><ul><li><b>Тунадас</b> үүсэх: Ag⁺ + Cl⁻ → AgCl↓ (цагаан), Cu²⁺ + 2OH⁻ → Cu(OH)₂↓ (цэнхэр), Ba²⁺ + SO₄²⁻ → BaSO₄↓, Fe³⁺ + 3OH⁻ → Fe(OH)₃↓ (хүрэн), Pb²⁺ + 2I⁻ → PbI₂↓ (шар)</li><li><b>Хий</b> ялгарах: CO₃²⁻ + 2H⁺ → H₂O + CO₂↑; Zn + 2H⁺ → Zn²⁺ + H₂↑</li><li><b>Өнгө</b> өөрчлөгдөх: Fe³⁺ + 3SCN⁻ ⇌ Fe(SCN)₃ (цусан улаан)</li><li><b>Дулаан</b> ялгарах (экзотерм, Q &gt; 0): H⁺ + OH⁻ → H₂O + 57 кЖ/моль; шингээх (эндотерм)</li></ul><p>Q = c·m·Δt (c = 4.18 Ж/(г·°C)). Ионы солилцооны урвал нь тунадас, хий эсвэл ус үүсэх үед эцсээ хүртэл явагдана.</p>",
    safety: "Нүдний шил, бээлий, халад өмсөнө. AgNO₃ арьсыг харлуулна; Pb(NO₃)₂, BaCl₂ хортой — хаягдлыг тусгай саванд цуглуулна. HCl, NaOH идэмхий. H₂ шатамхай — ил галаас хол. Урвалжийг нүүрнээс хол барьж аажим нэмнэ.",
    steps: ["Урвалаа сонгож, A ба B бодисын анхны өнгө, төлөвийг ажиглана", "«Холих» — B-г A руу нэмнэ (жижиг аягыг дарж болно)", "Тунадас, хий, өнгөний өөрчлөлтийг ажиглана", "Термометрийн заалт, t(τ) графикаас дулааны өөрчлөлтийг тодорхойлно", "Ажиглалтаа бүртгэж, тэгшитгэлийг бичнэ", "4-өөс дээш урвалыг туршиж шинж тэмдгээр нь ангилна"],
    params: [{ k: "rx", n: "Урвал", opts: keys.map((k) => [k, RX[k].n]), v: "cuoh" }],
    actions: [{ k: "mix", n: "Холих", pri: true, icon: "flask" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "new", n: "Шинээр", icon: "reset" }],
    chart: { x: "τ, с", y: "t, °C", type: "line", yr: [10, 32], lines: [{ y: T0, n: "тасалгааны t", c: "#94a3b8" }] },
    cols: ["Урвал", "Тунадас", "Хий", "Өнгө", "Δt, °C", "Тэгшитгэл"],
    view: { pos: [1.2, 5.2, 10.6], target: [0.6, 1.7, 0] },
    reset() { recd = {}; load0(); render(1); },
    onParam, onAction: act,
    tick(dt) {
      K.run(dt); K.next(act); grains.tick(dt);
      const r = R();
      if (mixed) {
        tm += dt; const dp = Math.min(1 - p, dt / r.tau); p += dp; Tc += r.dT * dp;
        if (p >= 0.9 && r.ppt) settle = Math.min(1, settle + dt / 7);
        if (Math.abs(Tc - T0) > Math.abs(ext)) ext = Tc - T0;
        if (tm - lastP >= 0.25 && tm < 90) { lastP = tm; X.plot(0, +tm.toFixed(2), +(Tc + X.noise(0.04)).toFixed(2)); }
        if (!fin && p >= 1) finish();
      }
      Tc -= (Tc - T0) * 0.018 * dt;
      nT += dt; if (nT > 0.3) { nT = 0; Tsh = Tc + X.noise(0.05); }
      render(dt);
    },
    read: () => { const r = R(); return [["t", Tsh.toFixed(1), "°C"], ["Δt", (ext >= 0 ? "+" : "") + ext.toFixed(1), "°C"], ["Тунадас", mixed && r.ppt && p > 0.3 ? r.ppt[2] : "—"], ["Хий", mixed && r.gas && p > 0.05 ? r.gas[0] + "↑" : "—"]]; },
    busy: () => K.busy() || (mixed && (p < 1 || settle < 1 && !!R().ppt)),
    snap: () => ({ mixed, p, settle, Tc, tm, ext, recd }),
    load(s) { if (!s) return; const was = mixed; if (!!s.mixed !== was) { load0(); } mixed = !!s.mixed; p = s.p || 0; settle = s.settle || 0; Tc = s.Tc ?? T0; tm = s.tm || 0; ext = s.ext || 0; recd = s.recd || {}; lastP = tm; fin = p >= 1;
      if (mixed) { const r = R(); va.setLevel(r.solid == null ? 0.62 : 0.36); vb.setLevel(0); chB.forEach((m) => { m.visible = false; }); } },
  };
};

/* ======================= metal — металлын идэвхийн эгнээ ======================= */
MODES.metal = (X, K) => {
  const T = X.T;
  const MET = [
    { k: "Mg", n: "Магни", c: "#dfe3e8", E: -2.37, h2: 48, hr: 0.085, ion: null },
    { k: "Zn", n: "Цайр", c: "#a9b4be", E: -0.76, h2: 9.5, hr: 0.03, ion: null },
    { k: "Fe", n: "Төмөр", c: "#6b7280", E: -0.44, h2: 2.2, hr: 0.012, ion: ["#cfe8c4", 0.5] },
    { k: "Cu", n: "Зэс", c: "#c5713a", E: 0.34, h2: 0, hr: 0, ion: ["#2f86e6", 0.6] },
    { k: "Ag", n: "Мөнгө", c: "#ececef", E: 0.80, h2: 0, hr: 0, ion: null },
  ];
  const SOLN = {
    hcl: { n: "Давсны хүчил", f: "HCl", E: 0, c: [WATER, 0.28] },
    znso4: { n: "Цайрын сульфат", f: "ZnSO₄", E: -0.76, c: ["#eef3f8", 0.3], dep: ["#8d99a6", "Zn↓ саарал"] },
    feso4: { n: "Төмөр(II)-ийн сульфат", f: "FeSO₄", E: -0.44, c: ["#cfe8c4", 0.5], dep: ["#3f4650", "Fe↓ хар саарал"] },
    cuso4: { n: "Зэс(II)-ийн сульфат", f: "CuSO₄", E: 0.34, c: ["#2f86e6", 0.62], dep: ["#b5532a", "Cu↓ улаан хүрэн"] },
    agno3: { n: "Мөнгөний нитрат", f: "AgNO₃", E: 0.80, c: ["#eef3f8", 0.3], dep: ["#c9ccd3", "Ag↓ мөнгөлөг талст"] },
  };
  const skeys = Object.keys(SOLN), HW = ["H₂↑ маш хүчтэй", "H₂↑ дунд зэрэг", "H₂↑ сул"], HS = ["хүчтэй", "дунд", "сул"], RZ = 0.4, DL = 2.05, LEN = 2.0;
  const reacts = (i, sk) => MET[i].E < SOLN[sk].E - 0.01;

  /* ---- 3D ---- */
  const rk = X.rack(5, { gap: 1.5 }); X.add(rk.g, 0, 0, RZ); X.tag(rk.g, "Сорьцны тавиур");
  const tx = (i) => rk.slots[i][0], TY = rk.slots[0][1];
  const tubes = MET.map((m, i) => { const v = X.vessel("tube", { r: 0.34, h: 2.3, color: WATER, op: 0.28, level: 0.5 }); X.add(v.g, tx(i), TY, RZ); X.tag(v.g, `Хуруу шил ${i + 1} — ${m.n} (${m.k})`); return v; });
  const bubs = tubes.map((v) => X.bubbles({ parent: v.g, r: 0.16, y0: 0.45, y1: () => v.y, size: 0.03, n: 44, speed: 0.95 }));
  [-4.45, 4.45].forEach((x) => { X.add(X.cyl(0.07, 0.07, 5.3, "#c7ccd4", { m: 0.85, r: 0.25 }), x, 0.1, RZ); X.add(X.rbox(0.9, 0.12, 1.3, 0.04, "#2b3340", { r: 0.4 }), x, 0, RZ); });
  const lift = new T.Group(); X.g.add(lift);
  const barM = X.rbox(9.3, 0.16, 0.26, 0.05, "#8b5e34", { r: 0.8 }); barM.position.set(0, 4.5, RZ); lift.add(barM); X.tag(barM, "Металл хавтгайнуудын баригч — дарж дүрэх/гаргах", () => act("dip"));
  const sg = new T.BoxGeometry(0.26, LEN, 0.05); sg.translate(0, -LEN / 2, 0); const cgm = new T.BoxGeometry(0.3, 0.8, 0.09);
  const strips = MET.map((m, i) => {
    const mt = K.own(m.c, { m: 0.85, r: 0.3 }), s = new T.Mesh(sg, mt); s.position.set(tx(i), 4.5, RZ); lift.add(s); X.tag(s, `${m.n} (${m.k}) хавтгай`);
    const cm = K.own("#b5532a", { op: 0, r: 0.85 }), coat = new T.Mesh(cgm, cm); coat.position.set(0, -LEN + 0.4, 0); coat.visible = false; s.add(coat);
    const clip = X.box(0.34, 0.14, 0.34, "#374151"); clip.position.set(tx(i), 4.42, RZ); lift.add(clip);
    const a = new T.Object3D(); a.position.set(tx(i), 5.05, RZ); lift.add(a); X.label(m.k, a, { cls: "big" });
    return { s, mt, coat, cm };
  });
  skeys.forEach((k, i) => X.tag(X.add(X.bottle({ label: SOLN[k].f, h: 1.1, r: 0.36, color: ["#7c5a2b", "#64748b", "#4d7c0f", "#1d4ed8", "#4b3621"][i] }), 5.5 + (i % 3) * 0.9 + (i > 2 ? 0.45 : 0), 0, i > 2 ? 1.1 : -0.3), `${SOLN[k].n} — дарж сонгох`, () => { X.setParam("sol", k); onParam("sol"); }));
  const lbS = X.label("", [0, 0.2, RZ + 1.5], { cls: "big" });

  /* ---- загвар ---- */
  let dipped = false, dp = 0, dipT = 0, p = [0, 0, 0, 0, 0], rec = {}, rates = null;
  const sk = () => X.p.sol;
  function fresh() { K.clear(); dipped = false; dp = dipT = 0; p = [0, 0, 0, 0, 0]; tubes.forEach((v) => { v._c = null; }); X.act("dip", { n: "Металлыг дүрэх", on: false }); }
  function render(dt) {
    const s = SOLN[sk()], k = 1 - Math.exp(-dt * 5), hcl = sk() === "hcl", inL = dp > 0.9;
    lift.position.y = -DL * dp;
    MET.forEach((m, i) => {
      const r = reacts(i, sk()); let hex = s.c[0], op = s.c[1];
      if (r && !hcl) { const ic = m.ion || ["#eef3f8", 0.3]; hex = mix(hex, ic[0], p[i]); op = X.lerp(op, ic[1], p[i]); }
      if (r && hcl && m.ion && m.k === "Fe") { hex = mix(hex, "#dcecd2", p[i]); op = X.lerp(op, 0.38, p[i]); }
      K.fade(tubes[i], hex, op, k);
      const st = strips[i]; st.coat.visible = !hcl && r && p[i] > 0.02; if (st.coat.visible) { K.paint(st.cm, s.dep[0]); st.cm.opacity = Math.min(0.97, p[i] * 1.3); }
      st.s.scale.y = hcl && i === 0 ? 1 - 0.36 * p[i] : 1;
      bubs[i].set(hcl && r && inL && p[i] < 1 ? [1, 0.42, 0.16][i] : 0);
    });
    lbS.set(`Уусмал: ${s.f}${hcl ? " 1 М" : " 0.5 М"}`);
  }
  function onParam(k) { if (k === "sol") { fresh(); X.step(0); } }
  function series() {
    const ks = Object.keys(rec); if (ks.length < 3) return X.note(`Одоогоор ${ks.length} уусмал бүртгэсэн — дор хаяж 3 уусмалд туршиж бүртгэнэ`, true);
    // 1) урвалд орсон уусмалын тоогоор; 2) тэнцвэл HCl дахь H₂ ялгарах хурдаар (бүртгэсэн бол) ялгана
    const hr = rec.hcl ? (rates || MET.map((m) => m.h2)) : null;
    const sc = MET.map((m, i) => ({ k: m.k, n: ks.reduce((a, q) => a + (rec[q][i] ? 1 : 0), 0), h: rec.hcl ? rec.hcl[i] : null, r: hr ? hr[i] : 0 })).sort((a, b) => b.n - a.n || b.r - a.r);
    let out = "", byRate = false; sc.forEach((m, i) => { if (i) { const pr = sc[i - 1], same = pr.n === m.n && pr.r === m.r; if (pr.n === m.n && !same) byRate = true; out += rec.hcl && pr.h && !m.h ? " &gt; <i>(H)</i> &gt; " : same ? " ≈ " : " &gt; "; } out += `<b>${m.k}</b>`; });
    const full = ks.length === skeys.length, amb = /≈/.test(out);
    X.result(`<b>Идэвхийн эгнээ (таны ${ks.length} уусмалын дүнгээр):</b> ${out}.<br>` + (byRate ? `Ижил тооны уусмалд урвалд орсон металлуудыг HCl дахь H₂ ялгарах хурдаар ялгав (${sc.filter((m) => m.r > 0).map((m) => `${m.k} ${m.r} мл/мин`).join(", ")}). ` : "") + `${full ? "Бүх уусмалд туршсан — эгнээ бүрэн тодорхойлогдлоо. " : amb ? "«≈» тэмдэгтэй металлуудыг ялгахын тулд үлдсэн уусмалуудад туршина. " : ""}Идэвхтэй металл нь идэвх султайгаа давсных нь уусмалаас түрж гаргана: Fe + CuSO₄ → FeSO₄ + Cu↓; Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag↓. Устөрөгчийн өмнөх металл хүчлээс H₂ ялгаруулна: Zn + 2HCl → ZnCl₂ + H₂↑; Cu, Ag урвалд орохгүй.`);
    X.step(4); if (full) X.step(5);
  }
  function act(k, down) {
    if (down === false) return;
    if (k === "series") return series();
    if (k === "dip") {
      if (K.busy()) return; dipped = !dipped; X.act("dip", { n: dipped ? "Металлыг гаргах" : "Металлыг дүрэх", on: dipped });
      const a = dp, b = dipped ? 1 : 0; K.seq(0.8, (e) => { dp = a + (b - a) * e; }); if (dipped) X.step(1);
    } else if (k === "rec") {
      if (dipT < 1) return X.note("Металлуудыг уусмалд дүрээд хэсэг ажиглана", true);
      const s = sk(), hcl = s === "hcl", r = MET.map((_, i) => reacts(i, s)); rec[s] = r;
      X.row([SOLN[s].f].concat(r.map((v, i) => v ? (hcl ? HW[i] : SOLN[s].dep[1]) : "урвалгүй")));
      if (hcl) { rates = MET.map((m) => +(m.h2 * (m.h2 ? 1 + X.noise(0.06) : 0)).toFixed(1)); X.bars(MET.map((m, i) => [m.k, rates[i], m.k === "Cu" ? "#c5713a" : "#64748b"])); }
      X.step(2); if (Object.keys(rec).length >= 3) X.step(3);
    }
  }

  return {
    title: "Металлын идэвхийн эгнээ: хүчил ба давсны уусмалтай харилцан үйлчлэл",
    goal: "Mg, Zn, Fe, Cu, Ag-ийг давсны хүчил болон бие биеийнх нь давсны уусмалд дүрж, хий ялгарах хурд, металл түрэгдэн ялгарахыг ажиглан идэвхийн эгнээг туршилтаар байгуулах.",
    kit: ["Том хуруу шил 5 ш, тавиур", "Металл хавтгай: Mg, Zn, Fe, Cu, Ag (зүлгүүрдсэн)", "HCl 1 М", "ZnSO₄, FeSO₄, CuSO₄, AgNO₃ 0.5 М уусмал", "Баригч, хямсаа, зүлгүүр"],
    theory: "<p><b>Идэвхийн (хүчдэлийн) эгнээ</b>: K, Ca, Na, <b>Mg</b>, Al, <b>Zn</b>, <b>Fe</b>, Ni, Sn, Pb, <b>(H)</b>, <b>Cu</b>, Hg, <b>Ag</b>, Au — зүүнээс баруун тийш металлын электрон өгөх (исэлдэх) чадвар буурна.</p><p>1) Устөрөгчийн <b>өмнө</b> байрлах металл хүчлээс H₂ түрнэ: Mg + 2HCl → MgCl₂ + H₂↑. Идэвхтэй байх тусам хий хурдан ялгарна.</p><p>2) Идэвхтэй металл нь идэвх султайгаа давсных нь уусмалаас түрнэ: Zn + CuSO₄ → ZnSO₄ + Cu↓ (хөх уусмал цайрч, улаан хүрэн зэс сууна). Урвуу урвал явагдахгүй: Cu + ZnSO₄ ↛.</p><p>Стандарт потенциал E°, В: Mg −2.37; Zn −0.76; Fe −0.44; H 0; Cu +0.34; Ag +0.80.</p>",
    safety: "HCl идэмхий, AgNO₃ арьс харлуулна, CuSO₄ хортой — нүдний шил, бээлий өмсөнө. Mg + HCl урвал хүчтэй, дулаан ялгаруулна; H₂ шатамхай тул ил гал байж болохгүй. Металлыг хямсаагаар барина.",
    steps: ["Уусмалаа сонгоно (эхлээд HCl)", "«Металлыг дүрэх» — таван металлыг зэрэг дүрнэ", "Хийн бөмбөлөг, металлын гадаргуу, уусмалын өнгийг ажиглаж бүртгэнэ", "Дор хаяж 3 (боломжтой бол 5) уусмалд давтана", "«Идэвхийн эгнээ» дарж дүнгээ нэгтгэнэ", "Бүх 5 уусмалын дүнгээр эгнээг бүрэн тогтооно"],
    params: [{ k: "sol", n: "Уусмал", opts: skeys.map((k) => [k, `${SOLN[k].f} — ${SOLN[k].n}`]), v: "hcl" }],
    actions: [{ k: "dip", n: "Металлыг дүрэх", pri: true, icon: "drop" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "series", n: "Идэвхийн эгнээ", icon: "check" }],
    chart: { x: "Металл (HCl 1 М-д)", y: "H₂ ялгарах хурд, мл/мин" },
    cols: ["Уусмал", "Mg", "Zn", "Fe", "Cu", "Ag"],
    view: { pos: [1.4, 5.8, 13.2], target: [0.9, 2.3, 0] },
    reset() { rec = {}; rates = null; fresh(); X.plotClear(); X.result(null); render(1); },
    onParam, onAction: act,
    tick(dt) {
      K.run(dt);
      if (dp > 0.9) { dipT += dt; const s = sk(), hcl = s === "hcl"; MET.forEach((m, i) => { if (reacts(i, s)) p[i] = Math.min(1, p[i] + dt * (hcl ? m.hr : 0.05 + 0.2 * (SOLN[s].E - m.E))); }); }
      render(dt);
    },
    read: () => { const s = sk(), hcl = s === "hcl", on = dp > 0.9; return MET.map((m, i) => { const r = on && reacts(i, s); return [m.k, !on ? "—" : r ? (hcl ? HS[i] : Math.round(p[i] * 100) + " %") : "урвалгүй", r ? (hcl ? "H₂↑" : "бүрх.") : ""]; }); },
    busy: () => K.busy() || (dp > 0.9 && p.some((v, i) => reacts(i, sk()) && v < 1)),
    snap: () => ({ dipped, dipT, p, rec, rates }),
    load(s) { if (!s) return; K.clear(); dipped = !!s.dipped; dp = dipped ? 1 : 0; dipT = s.dipT || 0; p = s.p || [0, 0, 0, 0, 0]; rec = s.rec || {}; rates = s.rates || null; X.act("dip", { n: dipped ? "Металлыг гаргах" : "Металлыг дүрэх", on: dipped }); },
  };
};

/* ======================= mol — молекулын 3D загвар ======================= */
MODES.mol = (X, K) => {
  const T = X.T, V = (x, y, z) => new T.Vector3(x, y, z), D = Math.PI / 180, TET = 109.47 * D, CY = 4.3, Yv = V(0, 1, 0), Zv = V(0, 0, 1);
  const EL = { C: { c: "#2b2f36", r: 0.36, w: 1.7, m: 12.011, n: "Нүүрстөрөгч" }, H: { c: "#f4f4f5", r: 0.23, w: 1.15, m: 1.008, n: "Устөрөгч" }, O: { c: "#e11d1d", r: 0.34, w: 1.52, m: 15.999, n: "Хүчилтөрөгч" }, N: { c: "#2f55d8", r: 0.34, w: 1.55, m: 14.007, n: "Азот" } };
  const S = 0.8166, C = 0.5772; // тетраэдрийн хагас өнцгийн sin, cos
  const ch3 = (m, i, j) => m.sub(i, j, "H", 1.09, TET, 3);
  const DEF = {
    ch4: { f: "CH₄", n: "Метан", cl: "алкан", cs: "алкан", an: "H–C–H", av: "109.5°", ang: "H–C–H = 109.5°", shape: "тетраэдр", hyb: "sp³", mk(m) { const c = m.a("C", V(0, 0, 0)), h = m.a("H", V(0, 1.09, 0)); m.b(c, h); m.sub(c, h, "H", 1.09, TET, 3); } },
    c2h6: { f: "C₂H₆", n: "Этан", cl: "алкан", cs: "алкан", an: "H–C–H", av: "109.5°", ang: "H–C–H ≈ 109.5°", shape: "хоёр тетраэдр", hyb: "sp³", mk(m) { const a = m.a("C", V(-0.77, 0, 0)), b = m.a("C", V(0.77, 0, 0)); m.b(a, b); ch3(m, a, b); ch3(m, b, a); } },
    c3h8: { f: "C₃H₈", n: "Пропан", cl: "алкан", cs: "алкан", an: "C–C–C", av: "112°", ang: "C–C–C ≈ 112°, H–C–H ≈ 109.5°", shape: "зиг-заг гинж", hyb: "sp³", mk(m) { const hs = Math.sin(56 * D), hc = Math.cos(56 * D); /* C–C–C = 112° */ const b = m.a("C", V(0, 0, 0)), a = m.a("C", V(-1.53 * hs, -1.53 * hc, 0)), c = m.a("C", V(1.53 * hs, -1.53 * hc, 0)); m.b(a, b); m.b(b, c); [1, -1].forEach((s) => m.b(b, m.a("H", V(0, 1.09 * C, s * 1.09 * S)))); ch3(m, a, b); ch3(m, c, b); } },
    c2h4: { f: "C₂H₄", n: "Этен (этилен)", cl: "алкен", cs: "алкен", an: "H–C=C", av: "121°", ang: "H–C–H ≈ 117°, H–C=C ≈ 121°", shape: "хавтгай", hyb: "sp²", mk(m) { const a = m.a("C", V(-0.67, 0, 0)), b = m.a("C", V(0.67, 0, 0)); m.b(a, b, 2); m.sub(a, b, "H", 1.085, 121.3 * D, 2, Math.PI / 2); m.sub(b, a, "H", 1.085, 121.3 * D, 2, Math.PI / 2); } },
    c2h2: { f: "C₂H₂", n: "Этин (ацетилен)", cl: "алкин", cs: "алкин", an: "H–C≡C", av: "180°", ang: "H–C≡C = 180°", shape: "шугаман", hyb: "sp", mk(m) { const a = m.a("C", V(-0.6, 0, 0)), b = m.a("C", V(0.6, 0, 0)); m.b(a, b, 3); m.b(a, m.a("H", V(-1.66, 0, 0))); m.b(b, m.a("H", V(1.66, 0, 0))); } },
    c6h6: { f: "C₆H₆", n: "Бензол", cl: "арен (үнэрт нүүрсустөрөгч)", cs: "арен", an: "C–C–C", av: "120°", ang: "C–C–C = 120°", shape: "хавтгай зургаан өнцөгт", hyb: "sp²", arom: 0.88, mk(m) { const c = []; for (let i = 0; i < 6; i++) { const a = i * 60 * D + 30 * D; c.push(m.a("C", V(1.395 * Math.cos(a), 1.395 * Math.sin(a), 0))); m.b(c[i], m.a("H", V(2.48 * Math.cos(a), 2.48 * Math.sin(a), 0))); } for (let i = 0; i < 6; i++) m.b(c[i], c[(i + 1) % 6], 1.5); } }, // үнэрт: 6 ижил C⋯C (эрэмбэ 1.5) + дотоод цагираг
    etoh: { f: "C₂H₅OH", n: "Этанол (этилийн спирт)", cl: "спирт (–OH)", cs: "спирт", an: "C–O–H", av: "108.5°", ang: "C–C–O ≈ 109.5°, C–O–H ≈ 108.5°", shape: "тетраэдр төвүүд", hyb: "sp³", mk(m) { const b = m.a("C", V(0, 0, 0)), a = m.a("C", V(-1.52 * S, -1.52 * C, 0)), o = m.a("O", V(1.43 * S, -1.43 * C, 0)); m.b(a, b); m.b(b, o); [1, -1].forEach((s) => m.b(b, m.a("H", V(0, 1.09 * C, s * 1.09 * S)))); ch3(m, a, b); m.sub(o, b, "H", 0.96, 108.5 * D, 1, Math.PI / 2); } },
    acoh: { f: "CH₃COOH", n: "Цууны хүчил (этаны хүчил)", cl: "карбоксилын хүчил (–COOH)", cs: "хүчил", an: "O=C–O", av: "120°", ang: "O=C–O ≈ 120°, H–C–H ≈ 109.5°", shape: "карбоксил бүлэг хавтгай", hyb: "sp³ + sp²", mk(m) { const b = m.a("C", V(0, 0, 0)), a = m.a("C", V(-1.5, 0, 0)), o1 = m.a("O", V(0.605, 1.048, 0)), o2 = m.a("O", V(0.68, -1.178, 0)); m.b(a, b); m.b(b, o1, 2); m.b(b, o2); m.b(o2, m.a("H", V(0.68 + 0.945, -1.178 + 0.218, 0))); ch3(m, a, b); } },
    h2o: { f: "H₂O", n: "Ус", cl: "исэл", cs: "исэл", an: "H–O–H", av: "104.5°", ang: "H–O–H = 104.5°", shape: "өнцөгт (V хэлбэр)", hyb: "sp³", mk(m) { const o = m.a("O", V(0, 0, 0)); [1, -1].forEach((s) => m.b(o, m.a("H", V(s * 0.757, -0.587, 0)))); } },
    co2: { f: "CO₂", n: "Нүүрстөрөгчийн давхар исэл", cl: "исэл", cs: "исэл", an: "O=C=O", av: "180°", ang: "O=C=O = 180°", shape: "шугаман", hyb: "sp", mk(m) { const c = m.a("C", V(0, 0, 0)); [1, -1].forEach((s) => m.b(c, m.a("O", V(s * 1.16, 0, 0)), 2)); } },
    nh3: { f: "NH₃", n: "Аммиак", cl: "устөрөгчит нэгдэл", cs: "гидрид", an: "H–N–H", av: "107°", ang: "H–N–H = 107°", shape: "гурвалжин пирамид", hyb: "sp³", mk(m) { const n = m.a("N", V(0, 0, 0)), b = 68.2 * D; for (let i = 0; i < 3; i++) m.b(n, m.a("H", V(1.01 * Math.sin(b) * Math.cos(i * 120 * D), -1.01 * Math.cos(b), 1.01 * Math.sin(b) * Math.sin(i * 120 * D)))); } },
  };
  const keys = Object.keys(DEF);
  const around = (b, ang, n, phi0 = 0) => { const u = (Math.abs(b.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0)).cross(b).normalize(), v = b.clone().cross(u);
    return Array.from({ length: n }, (_, i) => { const f = phi0 + i * 2 * Math.PI / n; return b.clone().multiplyScalar(Math.cos(ang)).addScaledVector(u, Math.sin(ang) * Math.cos(f)).addScaledVector(v, Math.sin(ang) * Math.sin(f)); }); };

  /* ---- 3D ---- */
  X.tag(X.add(X.cyl(1.6, 1.75, 0.22, "#1f2937", { r: 0.4, seg: 48 }), 0, 0, 0), "Эргэдэг тавцан");
  X.add(X.cyl(1.45, 1.45, 0.04, "#475569", { r: 0.3, m: 0.5, seg: 48 }), 0, 0.22, 0);
  const rodG = X.add(X.cyl(0.05, 0.05, CY - 0.25, X.glass(), { seg: 10 }), 0, 0.25, 0); rodG.renderOrder = 2;
  const pivot = new T.Group(); pivot.position.set(0, CY, 0); X.g.add(pivot); const inner = new T.Group(); inner.rotation.x = 0.18; pivot.add(inner);
  const TR = [-4.6, 0, 2.0]; X.tag(X.add(X.rbox(2.6, 0.3, 1.7, 0.08, "#0e7490", { r: 0.6 }), ...TR), "Молекулын загварын иж бүрдэл");
  X.add(X.rbox(2.4, 0.06, 1.5, 0.04, "#e2e8f0", { r: 0.7 }), TR[0], 0.27, TR[2]);
  ["C", "C", "C", "H", "H", "H", "H", "O", "O", "N", "H", "C"].forEach((e, i) => { const b = X.sphere(EL[e].r * 0.62, EL[e].c, { r: 0.3, seg: 16 }); X.add(b, TR[0] - 0.9 + (i % 6) * 0.36, 0.33 + EL[e].r * 0.62, TR[2] - 0.35 + Math.floor(i / 6) * 0.5); X.tag(b, `${EL[e].n} (${e}) атом`); });
  [0, 1, 2].forEach((i) => { const s = X.cyl(0.03, 0.03, 0.7, "#aeb4bd", { m: 0.4, r: 0.35, seg: 8 }); s.rotation.z = Math.PI / 2; X.add(s, TR[0] + 0.5, 0.36, TR[2] + 0.55 - i * 0.12); });
  const sgU = new T.SphereGeometry(1, 28, 20), cgU = new T.CylinderGeometry(1, 1, 1, 14);
  const built = {}; let curM = null;
  function build(key) {
    const d = DEF[key], at = [], bd = [];
    const m = { a(el, p) { at.push({ el, p }); return at.length - 1; }, b(i, j, o = 1) { bd.push([i, j, o]); },
      sub(i, j, el, len, ang, n, phi0) { const b = at[j].p.clone().sub(at[i].p).normalize(); return around(b, ang, n, phi0).map((dv) => { const k = m.a(el, at[i].p.clone().addScaledVector(dv, len)); m.b(i, k); return k; }); } };
    d.mk(m);
    const c = V(0, 0, 0); at.forEach((a) => c.add(a.p)); c.multiplyScalar(1 / at.length); at.forEach((a) => a.p.sub(c));
    const g = new T.Group(); g.visible = false; inner.add(g);
    const atoms = at.map((a, i) => { const e = EL[a.el], me = new T.Mesh(sgU, X.mat(e.c, { r: 0.28 })); me.castShadow = true; X.tag(me, `${e.n} (${a.el})`); g.add(me);
      return { me, el: a.el, fin: a.p, st: V(TR[0] + X.rand(-0.9, 0.9), -CY + 0.6, TR[2] + X.rand(-0.5, 0.5)), dl: i / at.length * 0.5 }; });
    const bonds = [], cnt = {};
    bd.forEach(([i, j, o]) => {
      const a = at[i].p, b = at[j].p, dir = b.clone().sub(a), len = dir.length(); dir.normalize(); let pp = dir.clone().cross(Zv); if (pp.lengthSq() < 0.01) pp = dir.clone().cross(Yv); pp.normalize();
      const r = o <= 1.5 ? 0.075 : 0.055, nm = [at[i].el, at[j].el].sort().join(o === 1.5 ? "⋯" : ["", "–", "=", "≡"][o]); cnt[nm] = (cnt[nm] || 0) + 1;
      (o <= 1.5 ? [0] : o === 2 ? [-0.11, 0.11] : [-0.17, 0, 0.17]).forEach((of) => { const me = new T.Mesh(cgU, X.mat("#aeb4bd", { r: 0.35, m: 0.4 })); me.position.copy(a).add(b).multiplyScalar(0.5).addScaledVector(pp, of); me.quaternion.setFromUnitVectors(Yv, dir); me.scale.set(r, len, r); g.add(me); bonds.push({ me, r, len }); });
    });
    // үнэрт цагираг (бензол): π электрон бүх цагирагт жигд тархсаныг заах дотоод тойрог
    let ring = null; if (d.arom) { ring = new T.Mesh(new T.TorusGeometry(d.arom, 0.04, 8, 48), X.mat("#aeb4bd", { r: 0.35, m: 0.4 })); g.add(ring); }
    const comp = {}; let M = 0; at.forEach((a) => { comp[a.el] = (comp[a.el] || 0) + EL[a.el].m; M += EL[a.el].m; });
    const rB = Math.max(...at.map((a) => a.p.length() + EL[a.el].r)), rS = Math.max(...at.map((a) => a.p.length() + EL[a.el].w * 0.92)); // хүрээний радиус (камер)
    return { g, atoms, bonds, ring, M, comp, rB, rS, n: at.length, bsum: Object.entries(cnt).map(([k, v]) => `${k} ×${v}` + (k.includes("⋯") ? " (эрэмбэ 1.5)" : "")).join(", ") };
  }
  const lbF = X.label("", [0, 7.7, 0], { cls: "big" }), lbG = X.label("", [0, 0.75, 0]);
  const pool = Array.from({ length: 12 }, () => { const l = X.label("", [0, 0, 0]); l.show(false); return l; });

  /* ---- загвар ---- */
  let bt = 1, sk = 0, recd = {};
  function show() {
    const key = X.p.mol, d = DEF[key]; if (!built[key]) built[key] = build(key);
    if (curM && curM !== built[key]) curM.g.visible = false; curM = built[key]; curM.g.visible = true;
    lbF.set(`${d.f} — ${d.n} · M = ${curM.M.toFixed(2)} г/моль`); lbG.set(`${d.shape} · ${d.ang} · ${d.hyb}`); frame();
    pool.forEach((l, i) => { const a = curM.atoms[i]; if (a) { l.obj = a.me; l.pos = null; l.set(a.el); } l.show(!!a && !!X.p.lbl); });
    X.bars(Object.entries(curM.comp).map(([e, v]) => [e, +(v / curM.M * 100).toFixed(1), e === "H" ? "#94a3b8" : EL[e].c]));
    X.step(0);
  }
  // камерыг молекулын хэмжээнд тааруулна (загварын хэлбэрээс хамаарсан радиус) — молекул харагдацын ~40 %-ийг эзэлнэ
  function frame() {
    if (!curM) return; const R = X.p.style === "sf" ? curM.rS : curM.rB;
    lbF.pos[1] = CY + R + 0.45; lbG.pos[1] = CY - R - 0.5; X.look([0, CY, 0], X.clamp(R * 5.4, 7.2, 22));
  }
  function pose() {
    if (!curM) return; const e = sk * sk * (3 - 2 * sk);
    for (const a of curM.atoms) { const k = ease(c01(bt * 1.5 - a.dl)); a.me.position.lerpVectors(a.st, a.fin, k); const r = X.lerp(EL[a.el].r, EL[a.el].w * 0.92, e); a.me.scale.setScalar(r); }
    const bk = c01((bt - 0.8) / 0.2) * (1 - c01(e * 2.2));
    for (const b of curM.bonds) { b.me.visible = bk > 0.02; if (b.me.visible) b.me.scale.set(b.r * bk, b.len, b.r * bk); }
    if (curM.ring) { curM.ring.visible = bk > 0.02; curM.ring.scale.set(1, 1, Math.max(0.01, bk)); }
  }
  function onParam(k) { if (k === "mol") { bt = 1; show(); } if (k === "lbl") show(); if (k === "style") { X.step(2); frame(); } }
  function act(k, down) {
    if (down === false) return;
    const key = X.p.mol, d = DEF[key];
    if (k === "build") { bt = 0; pivot.rotation.y = 0; X.step(1); X.look([-1.8, 2.7, 0.7], 14); } // угсрах үед иж бүрдлээс нисэх атомуудыг харуулна
    else if (k === "next") { const nk = keys[(keys.indexOf(key) + 1) % keys.length]; X.setParam("mol", nk); onParam("mol"); }
    else if (k === "rec") {
      if (recd[key]) return X.note("Энэ молекулыг бүртгэсэн — өөр молекул сонгоно");
      recd[key] = 1; X.row([d.f, d.n, +curM.M.toFixed(2), curM.bsum, d.ang, `${d.shape}; ${d.hyb}`]); X.step(3);
      const n = Object.keys(recd).length;
      if (n >= 3) { X.step(4); X.result(`<b>${n} молекул харьцууллаа.</b> Дан холбоо (C–C, sp³): өнцөг 109.5°, тетраэдр — алкан. Давхар холбоо (C=C, sp²): 120°, хавтгай — алкен. Гурвалсан холбоо (C≡C, sp): 180°, шугаман — алкин. Бензолын 6 C⋯C холбоо ижил (эрэмбэ 1.5, үнэрт цагираг). Дан электрон хос (H₂O-д 2, NH₃-т 1) өнцгийг 109.5°-аас багасгадаг. Функциональ бүлэг: –OH (спирт), –COOH (карбоксилын хүчил).`); }
      if (n >= 6) X.step(5);
    }
  }

  return {
    title: "Молекулын бөмбөлөг-савхан ба эзэлхүүнт 3D загвар",
    goal: "Нүүрсустөрөгч, спирт, карбоксилын хүчил болон энгийн молекулуудын орон зайн бүтцийг 3D загвараар судалж, холбоосын төрөл, өнцөг, хэлбэр, молийн массыг тодорхойлон харьцуулах.",
    kit: ["Молекулын загварын иж бүрдэл (C — хар, H — цагаан, O — улаан, N — хөх)", "Холбоосын савх (дан, давхар, гурвалсан)", "Эргэдэг тавцан"],
    theory: "<p><b>CPK өнгө</b>: C — хар, H — цагаан, O — улаан, N — хөх. Нүүрстөрөгч органик нэгдэлд <b>IV валенттай</b>.</p><ul><li><b>sp³</b> (4 дан холбоо): тетраэдр, 109.5° — CH₄, C₂H₆, C₃H₈ (алкан CₙH₂ₙ₊₂)</li><li><b>sp²</b> (давхар холбоо): хавтгай, 120° — C₂H₄ (алкен CₙH₂ₙ); бензол C₆H₆-д 6 π электрон цагирагт жигд тархсан (үнэрт систем) тул 6 C⋯C холбоо бүгд ижил — 0.139 нм, эрэмбэ 1.5 (загварт дотоод цагирагаар)</li><li><b>sp</b> (гурвалсан холбоо): шугаман, 180° — C₂H₂ (алкин CₙH₂ₙ₋₂)</li></ul><p>Холбоосын урт: C–C 0.154 нм &gt; C=C 0.134 нм &gt; C≡C 0.120 нм. Дан электрон хос холбоосын хосуудыг түлхдэг тул H₂O-д 104.5°, NH₃-т 107°.</p><p><b>Молийн масс</b> M = ΣAᵣ; элементийн массын хувь ω(Э) = n·Aᵣ(Э) / M · 100 %.</p>",
    safety: "Загварын жижиг эд ангийг аманд хийхгүй. Жинхэнэ бодисууд: метан, этен, этин шатамхай хий; бензол хортой; аммиак цочмог үнэртэй — зөвхөн татах шүүгээнд ажиллана.",
    steps: ["Молекулаа сонгож, чирж эргүүлэн бүх талаас нь ажиглана", "«Угсрах» — атомууд хэрхэн холбогдохыг үзнэ", "Загварын хэлбэрийг (бөмбөлөг-савхан ↔ эзэлхүүнт) сольж харьцуулна", "Томьёо, M, холбоосын төрөл, өнцгийг бүртгэнэ", "3-аас дээш молекулын бүтцийг харьцуулна (дан/давхар/гурвалсан холбоо)", "6 молекулыг ангиар нь (алкан, алкен, алкин, арен, спирт, хүчил) ангилна"],
    params: [{ k: "mol", n: "Молекул", opts: keys.map((k) => [k, `${DEF[k].f} — ${DEF[k].n}`]), v: "ch4" }, { k: "style", n: "Загварын хэлбэр", opts: [["bs", "Бөмбөлөг-савхан"], ["sf", "Эзэлхүүнт (Ван-дер-Ваальс)"]], v: "bs" }, { k: "spin", n: "Автоматаар эргүүлэх", bool: true, v: true }, { k: "lbl", n: "Атомын тэмдэг харуулах", bool: true, v: false }],
    actions: [{ k: "build", n: "Угсрах", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "next", n: "Дараагийн молекул", icon: "shuffle" }],
    chart: { x: "Элемент", y: "Массын хувь, %", yr: [0, 100] },
    cols: ["Томьёо", "Нэр", "M, г/моль", "Холбоос", "Өнцөг", "Хэлбэр"],
    view: { pos: [0.55, 5.85, 7.9], target: [0, 4.3, 0] },
    reset() { recd = {}; bt = 1; sk = X.p.style === "sf" ? 1 : 0; pivot.rotation.y = 0.5; X.result(null); show(); pose(); },
    onParam, onAction: act,
    tick(dt) {
      if (bt < 1) { bt = Math.min(1, bt + dt / 2.2); if (bt >= 1) frame(); } else if (X.p.spin) pivot.rotation.y += dt * 0.45;
      const tg = X.p.style === "sf" ? 1 : 0; sk += X.clamp(tg - sk, -dt * 1.6, dt * 1.6);
      pose();
    },
    read: () => { const d = DEF[X.p.mol]; return curM ? [["Томьёо", d.f], ["M", curM.M.toFixed(2), "г/моль"], ["Атом", curM.n], ["Анги", d.cs], ["Өнцөг " + d.an, d.av]] : []; },
    busy: () => bt < 1,
    snap: () => ({ recd, bt: bt < 1 ? 0 : 1 }),
    load(s) { if (!s) return; recd = s.recd || {}; if (s.bt === 0 && bt >= 1) bt = 0; show(); },
  };
};

/* ======================= mole — молийн тооцоо ======================= */
MODES.mole = (X, K) => {
  const T = X.T, MMG = 24.305, MMGO = 40.304;
  const SUB = {
    nacl: { n: "Хоолны давс", f: "NaCl", M: 58.44, rho: 2.16, c: "#f8fafc", u: "томьёоны нэгж" },
    h2o: { n: "Ус", f: "H₂O", M: 18.015, rho: 1.0, c: "#9fd3ff", u: "молекул", liq: true },
    cu: { n: "Зэс", f: "Cu", M: 63.546, rho: 8.96, c: "#c5713a", u: "атом", met: true },
    c: { n: "Нүүрс (бал чулуу)", f: "C", M: 12.011, rho: 2.2, c: "#1f2937", u: "атом" },
    sugar: { n: "Элсэн чихэр", f: "C₁₂H₂₂O₁₁", M: 342.30, rho: 1.59, c: "#fdfdf6", u: "молекул" },
    fe: { n: "Төмөр", f: "Fe", M: 55.845, rho: 7.87, c: "#6b7280", u: "атом", met: true },
    s: { n: "Хүхэр", f: "S", M: 32.06, rho: 2.07, c: "#f2d21b", u: "атом" },
    caco3: { n: "Шохойн чулуу", f: "CaCO₃", M: 100.09, rho: 2.71, c: "#eeeae0", u: "томьёоны нэгж" },
  };
  const keys = Object.keys(SUB), BX = -3.4, BZ = 0.5, TX = 3.4, TZ = 0.4, RY = 2.62;

  /* ---- 3D ---- */
  const bal = K.balance(); X.add(bal.g, BX, 0, BZ); X.tag(bal.g, "Электрон жин (0.01 г)");
  const PAN = [BX, bal.panY, BZ];
  const wg = K.watch(0.62); X.add(wg, ...PAN); X.tag(wg, "Цагны шил");
  const pile = K.pile("#ffffff", 0.2, 0.5); pile.visible = false; X.add(pile, PAN[0], PAN[1] + 0.03, PAN[2]);
  const jx = (k) => -7.0 + keys.indexOf(k) * 0.92;
  keys.forEach((k) => { const j = K.jar(SUB[k].c, SUB[k].f.length > 6 ? "Чихэр" : SUB[k].f, { lid: false }); X.add(j, jx(k), 0, -2.2); X.tag(j, `${SUB[k].n} (${SUB[k].f}), M = ${SUB[k].M} г/моль — дарж сонгох`, () => { X.setParam("sub", k); onParam("sub"); }); });
  const mark = X.add(new T.Mesh(new T.ConeGeometry(0.14, 0.3, 4), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.5 })), 0, 1.4, -2.2); mark.rotation.x = Math.PI;
  const spoon = K.spoon(), SREST = [-1.4, 0.04, 2.3]; X.add(spoon.g, ...SREST, 0.4); X.tag(spoon.g, "Халбага");
  // шатаах хэсэг: гурван хөлт, шаазан гурвалжин, тигель, шатаагч
  const ring = new T.Mesh(new T.TorusGeometry(0.62, 0.04, 8, 32), X.mat("#4b5563", { m: 0.7, r: 0.35 })); ring.rotation.x = Math.PI / 2; X.add(ring, TX, RY - 0.04, TZ); X.tag(ring, "Гурван хөлт тавиур");
  [0, 1, 2].forEach((i) => { const a = i * 2.094 + 0.5; X.g.add(X.tube([[TX + Math.cos(a) * 0.62, RY - 0.04, TZ + Math.sin(a) * 0.62], [TX + Math.cos(a) * 1.0, 0, TZ + Math.sin(a) * 1.0]], 0.035, "#4b5563", { m: 0.7, r: 0.35, seg: 4 }));
    const b = a + 1.047; X.g.add(X.tube([[TX + Math.cos(b - 1.05) * 0.7, RY, TZ + Math.sin(b - 1.05) * 0.7], [TX + Math.cos(b + 1.05) * 0.7, RY, TZ + Math.sin(b + 1.05) * 0.7]], 0.03, "#f1f5f9", { seg: 4, r: 0.8 })); });
  const bn = X.burner(); X.add(bn.g, TX, 0, TZ); X.tag(bn.g, "Шатаагч");
  const cr = new T.Group(), CRT = [TX, RY - 0.12, TZ], CBAL = [PAN[0], PAN[1], PAN[2]];
  const crM = K.own("#f5f5f0", { e: "#ff5a1f", ei: 0, r: 0.45 }); const crB = X.lathe([[0, 0], [0.2, 0], [0.4, 0.52], [0.36, 0.52], [0.17, 0.06], [0, 0.06]], crM, { seg: 28 }); cr.add(crB);
  const lid = new T.Group(); lid.add(X.cyl(0.43, 0.43, 0.05, "#f5f5f0", { r: 0.45, seg: 28 })); const kn = X.sphere(0.07, "#f5f5f0", { r: 0.45, seg: 12 }); kn.position.y = 0.09; lid.add(kn); lid.position.y = 0.52; cr.add(lid);
  const rib = new T.Mesh(new T.TorusGeometry(0.12, 0.028, 6, 20), X.mat("#d7dbe0", { m: 0.85, r: 0.3 })); rib.rotation.x = Math.PI / 2; rib.position.y = 0.12; rib.visible = false; cr.add(rib);
  const ash = K.pile("#fbfbfb", 0.16, 0.6); ash.position.y = 0.07; ash.visible = false; cr.add(ash);
  const flM = new T.MeshBasicMaterial({ color: X.col("#ffffff"), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), flash = new T.Mesh(new T.SphereGeometry(0.5, 16, 12), flM); flash.position.y = 0.45; flash.visible = false; cr.add(flash);
  X.add(cr, ...CRT); X.tag(cr, "Шаазан тигель (тагтай)");
  X.add(X.rbox(1.3, 0.05, 0.9, 0.02, "#e2e8f0", { r: 0.7 }), 5.6, 0, 1.6); const coil = new T.Mesh(new T.TorusGeometry(0.2, 0.03, 6, 24), X.mat("#d7dbe0", { m: 0.85, r: 0.3 })); coil.rotation.x = Math.PI / 2; const COILP = [5.6, 0.08, 1.6]; X.add(coil, ...COILP); X.tag(coil, "Магнийн тууз (зүлгүүрдсэн)");
  const lbM = X.label("", [BX, 1.75, BZ], { cls: "big" }), lbN = X.label("", [BX + 2.3, 1.1, BZ + 0.8], { cls: "big" }); const crA = new T.Object3D(); crA.position.y = 1.0; cr.add(crA); const lbCr = X.label("Тигель", crA), lbRib = X.label("Mg тууз", [5.6, 0.6, 1.6]);
  let coilMv = false; // тууз хавтангаас тигель рүү зөөгдөж буй эсэх

  /* ---- загвар ---- */
  let wN = null, pk = 0, ph = 0, mCr = 18.4, m1 = 0, m2 = 0, yl = 1, bk = 0, heat = 0, onBal = false, pts = [], nrec = {}, done = false;
  const part = () => X.p.part, S = () => SUB[X.p.sub];
  const mMg = () => m1 - mCr, mMgO = () => m2 - mCr;
  function chartFor() {
    if (part() === "mg") { X.chartCfg({ x: "m(Mg), г", y: "m(MgO), г", type: "scatter", fit: true, xr: [0, 3.2], yr: [0, 5.5], lines: [] }); X.bars(null); X.plotSet(0, pts); }
    else { X.chartCfg({ x: "Бодис", y: "n, моль", type: "scatter", fit: false, xr: null, yr: null, lines: [{ y: 1, n: "1 моль = 6.02·10²³", c: "#e11d48" }] }); X.plotSet(0, []); X.bars(Object.keys(nrec).map((k) => [SUB[k].f.length > 6 ? "чихэр" : SUB[k].f, nrec[k], SUB[k].c === "#f8fafc" || SUB[k].c === "#fdfdf6" || SUB[k].c === "#eeeae0" ? "#94a3b8" : SUB[k].c])); }
  }
  function layout() {
    const mg = part() === "mg"; wg.visible = !mg; if (mg) { pile.visible = false; } mark.visible = !mg;
    if (!K.busy()) { cr.position.set(...(mg && ph !== 2 ? CBAL : CRT)); onBal = mg && ph !== 2; }
  }
  function render(dt) {
    const mg = part() === "mg", s = S();
    pile.visible = !mg && pk > 0.02 && !!wN; if (pile.visible) { const r = 0.135 * Math.cbrt(wN.m / SUB[wN.k].rho) * Math.cbrt(pk), q = SUB[wN.k]; pile.scale.set(r, r * (q.liq ? 0.3 : 0.55), r); pile.material = q.liq ? X.mat(q.c, { op: 0.75, r: 0.08 }) : X.mat(q.c, { r: q.met ? 0.35 : 0.95, m: q.met ? 0.8 : 0 }); }
    if (!coilMv) coil.visible = !mg || ph === 0; lbRib.show(coil.visible && !coilMv); lbCr.show(!onBal); // тууз тигельд орсон бол хавтан дээр давхардуулахгүй; жин дээрх том шошготой давхцуулахгүй
    rib.visible = ph >= 1 && bk < 0.6; ash.visible = bk > 0.3; if (ash.visible) { const r = 0.1 + 0.1 * bk; ash.scale.set(r, r * 0.6, r); }
    const burning = ph === 2 && bk > 0.02 && bk < 0.98;
    flash.visible = burning; if (burning) { flM.opacity = (0.55 + 0.35 * Math.sin(bk * 90)) * Math.sin(Math.PI * bk); flash.scale.setScalar(0.7 + 0.5 * Math.sin(Math.PI * bk)); }
    lid.position.y = burning ? 0.62 : coilMv ? 0.8 : 0.52; lid.rotation.z = burning ? 0.3 : coilMv ? 0.85 : 0; lid.position.x = burning ? 0.12 : coilMv ? 0.4 : 0; // тууз хийх үед тагийг хавчаараар өргөнө
    crM.emissiveIntensity += ((ph === 2 ? heat * 0.9 : 0) - crM.emissiveIntensity) * Math.min(1, dt * 2);
    bn.set(ph === 2 ? heat : 0);
    let rd = 0; if (mg) rd = onBal ? (ph === 0 ? mCr : ph === 1 ? m1 : ph === 3 ? m2 : 0) : 0; else rd = wN && pk > 0.98 ? wN.mr : 0;
    bal.show(rd.toFixed(2) + " g");
    lbM.set(mg ? (onBal ? (ph === 0 ? `хоосон тигель: ${mCr.toFixed(2)} г` : ph === 1 ? `m₁ (тигель + Mg) = ${m1.toFixed(2)} г` : `m₂ (тигель + MgO) = ${m2.toFixed(2)} г`) : "") : (wN && pk > 0.98 ? `m = ${wN.mr.toFixed(2)} г` : "")); lbM.show(mg ? onBal : !!wN && pk > 0.98);
    const sn = !mg && wN && pk > 0.98; lbN.show(!!sn); if (sn) lbN.set(`n = ${X.fmt(wN.mr / SUB[wN.k].M, 4)} моль · N = ${sci(wN.mr / SUB[wN.k].M * NA)}`);
  }
  function onParam(k) {
    if (k === "sub") { mark.position.x = jx(X.p.sub); if (wN && wN.k !== X.p.sub) { wN = null; pk = 0; } }
    if (k === "part") { layout(); chartFor(); }
    if (k === "mg" && ph === 1) { ph = 0; }
  }
  function weighN(mExact) {
    const s = S(), k = X.p.sub, m = mExact || X.p.m; wN = null; pk = 0;
    K.hop(spoon.g, [jx(k), 0.6, -2.2], 2.0, 0.4, () => spoon.fill(s.c));
    K.hop(spoon.g, [PAN[0], PAN[1] + 0.5, PAN[2]], 2.3, 0.5, () => { spoon.empty(); wN = { k, m, mr: Math.max(0.01, m + X.noise(0.004)) }; X.step(0); });
    K.seq(0.4, (e) => { pk = e; }, () => X.step(1)); K.hop(spoon.g, SREST, 2.3, 0.4);
  }
  function act(k, down) {
    if (down === false) return; if (K.defer(k)) return;
    const mg = part() === "mg";
    if (k === "mol1") { if (mg) return X.note("«1 моль» — эхний хэсэгт (молийн тоо) ашиглана", true); const M = S().M; X.setParam("m", Math.min(350, Math.round(M))); return weighN(M); } // яг M грамм (гулсуурын алхам 1 г тул тойруулсан утга харагдана)
    if (k === "weigh") {
      if (!mg) return weighN();
      if (ph === 2) return; ph = 0; bk = 0; done = false; cr.position.set(...CBAL); onBal = true;
      coilMv = true; coil.visible = true; coil.position.set(...COILP);
      K.hop(coil, [CBAL[0] - 0.05, CBAL[1] + 0.2, CBAL[2]], 3.1, 0.8, () => { coilMv = false; coil.position.set(...COILP); m1 = mCr + Math.max(0.05, X.p.mg + X.noise(0.006)); ph = 1; yl = X.rand(0.955, 0.995); X.step(2); });
    } else if (k === "burn") {
      if (!mg) return X.note("Шатаах туршилт — «Туршилт» сонголтоос «Mg шатаах»-ыг сонгоно", true);
      if (ph !== 1) return X.note(ph === 3 ? "Шатаасан — «Бүртгэх», дараа нь шинэ Mg жигнэнэ" : "Эхлээд тигель + Mg-ээ жигнэнэ", true);
      onBal = false; K.hop(cr, CRT, RY + 1.6, 0.6, () => { ph = 2; });
      K.seq(0.7, (e) => { heat = e; }); K.seq(2.6, (e, kk) => { bk = kk; }, () => X.step(3)); K.seq(0.6, (e) => { heat = 1 - e; });
      K.hop(cr, CBAL, RY + 1.6, 0.6, () => { ph = 3; onBal = true; m2 = mCr + mMg() * (MMGO / MMG) * yl + X.noise(0.006); });
    } else if (k === "rec") {
      if (!mg) {
        if (!wN || pk < 0.98) return X.note("Эхлээд бодисоо жигнэнэ", true);
        const q = SUB[wN.k], n = wN.mr / q.M; nrec[wN.k] = +n.toFixed(4);
        X.row([`${q.n} (${q.f})`, +wN.mr.toFixed(2), q.M, +n.toFixed(4), `${sci(n * NA)} ${q.u}`]); chartFor(); X.step(1);
        X.result(`<b>${q.f}</b>: n = m / M = ${wN.mr.toFixed(2)} / ${q.M} = <b>${X.fmt(n, 4)} моль</b>; N = n·N<sub>A</sub> = ${X.fmt(n, 4)} · 6.022·10²³ = <b>${sci(n * NA)}</b> ${q.u}.` + (Object.keys(nrec).length >= 3 ? "<br>Ижил масстай өөр бодисууд өөр тооны бөөмс агуулна: M бага байх тусам моль их. 1 моль ямар ч бодис 6.022·10²³ бөөмстэй, масс нь тоон утгаараа M-тэй тэнцүү." : ""));
      } else {
        if (ph !== 3) return X.note("Mg-ээ жигнээд шатаасны дараа бүртгэнэ", true); if (done) return X.note("Бүртгэсэн — Mg-ийн массыг өөрчилж дахин жигнэнэ");
        done = true; const a = mMg(), b = mMgO(), o = b - a; pts.push([+a.toFixed(2), +b.toFixed(2)]); X.plotSet(0, pts);
        X.row(["2Mg + O₂ → 2MgO", +a.toFixed(2), MMG, +(a / MMG).toFixed(4), `m(MgO) = ${b.toFixed(2)} г; m(O) = ${o.toFixed(2)} г; n(O) = ${(o / 15.999).toFixed(4)} моль`]); X.step(4);
        const f = pts.length >= 2 ? X.linfit(pts) : null, ratio = f ? f.a : b / a;
        X.result(`m(Mg) = ${a.toFixed(2)} г, m(MgO) = ${b.toFixed(2)} г → нэгдсэн хүчилтөрөгч m(O) = <b>${o.toFixed(2)} г</b> (масс хадгалагдах хууль: m(Mg) + m(O₂) = m(MgO)).<br>n(Mg) : n(O) = ${(a / MMG).toFixed(4)} : ${(o / 15.999).toFixed(4)} ≈ <b>1 : ${(o / 15.999 / (a / MMG)).toFixed(2)}</b> → томьёо <b>MgO</b>.<br>m(MgO)/m(Mg) = <b>${ratio.toFixed(3)}</b>${f ? " (графикийн налуу)" : ""}; онолын утга M(MgO)/M(Mg) = 40.30/24.31 = 1.658. Бага зэрэг дутуу гарах нь MgO утаа болж алдагдсантай холбоотой.`);
        if (pts.length >= 3) X.step(5);
      }
    }
  }

  return {
    title: "Молийн тоо, бөөмсийн тоо ба урвалын массын харьцаа",
    goal: "Бодисыг жигнэж молийн тоо (n = m/M), бөөмсийн тоог (N = n·N<sub>A</sub>) тооцоолох; магнийг тигельд шатааж масс хадгалагдах хууль, урвалын массын харьцаа ба MgO-ийн томьёог туршилтаар батлах.",
    kit: ["Электрон жин (0.01 г), цагны шил, халбага", "NaCl, H₂O, Cu, C, элсэн чихэр, Fe, S, CaCO₃", "Шаазан тигель тагтай, гурван хөлт, шаазан гурвалжин", "Шатаагч, тигелийн хавчаар", "Магнийн тууз, зүлгүүр"],
    theory: "<p><b>Моль</b> — 6.022·10²³ (Авогадрогийн тоо N<sub>A</sub>) бөөмс агуулах бодисын хэмжээ. <b>Молийн масс</b> M (г/моль) тоон утгаараа харьцангуй молекул масстай тэнцүү.</p><p><b>n = m / M</b>,  <b>N = n · N<sub>A</sub></b>.</p><p><b>Масс хадгалагдах хууль</b> (Ломоносов, Лавуазье): урвалд орсон бодисуудын массын нийлбэр = үүссэн бодисуудын массын нийлбэр.</p><p>2Mg + O₂ → 2MgO: 48.6 г Mg + 32.0 г O₂ → 80.6 г MgO. m(MgO)/m(Mg) = 40.30/24.31 = <b>1.658</b>. Тигелийн масс нэмэгдэж байгаа нь агаарын хүчилтөрөгч нэгдсэнийх.</p>",
    safety: "Шатаж буй магнийн гэрэл рүү шууд харж болохгүй — нүд гэмтээнэ. Халуун тигелийг зөвхөн хавчаараар барьж, хөрсний дараа жигнэнэ. Шатаж буй магнийг усаар унтрааж болохгүй. Үс, ханцуйгаа галаас хол байлгана.",
    steps: ["Бодис, массаа сонгож «Жигнэх» дарна", "n = m/M, N = n·N_A-г тооцож бүртгэнэ; «1 моль» жигнэж харьцуулна", "«Mg шатаах» туршилтыг сонгож, тигель + Mg-ээ жигнэнэ (m₁)", "«Шатаах» — Mg цагаан гэрэл гарган шатаж MgO болохыг ажиглана", "Хөрсний дараа жигнэж (m₂) бүртгэнэ: m(O) = m₂ − m₁", "Mg-ийн массыг өөрчилж 3 удаа давтан m(MgO)–m(Mg) графикийн налууг олно"],
    params: [{ k: "part", n: "Туршилт", opts: [["n", "1. Молийн тоо: n = m / M"], ["mg", "2. Mg шатаах: 2Mg + O₂ → 2MgO"]], v: "n" }, { k: "sub", n: "Бодис (1-р хэсэг)", opts: keys.map((k) => [k, `${SUB[k].n} — ${SUB[k].f} (M = ${SUB[k].M})`]), v: "nacl" },
      { k: "m", n: "Масс (1-р хэсэг)", u: "г", min: 1, max: 350, step: 1, v: 20 }, { k: "mg", n: "Mg-ийн масс (2-р хэсэг)", u: "г", min: 0.3, max: 3, step: 0.1, v: 1.2 }],
    actions: [{ k: "weigh", n: "Жигнэх", pri: true, icon: "plus" }, { k: "mol1", n: "1 моль жигнэх", icon: "check" }, { k: "burn", n: "Шатаах", icon: "fire" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Бодис", y: "n, моль", type: "scatter" },
    cols: ["Бодис / урвал", "m, г", "M, г/моль", "n, моль", "Бөөмсийн тоо N / бүтээгдэхүүн"],
    view: { pos: [-0.3, 6.6, 14.8], target: [-0.5, 1.4, 0] },
    reset() { K.clear(); K.pend.length = 0; coilMv = false; coil.position.set(...COILP); wN = null; pk = ph = bk = heat = 0; m1 = m2 = 0; done = false; pts = []; nrec = {}; mCr = 18.4 + X.rand(-0.25, 0.25); spoon.g.position.set(...SREST); spoon.empty(); mark.position.x = jx(X.p.sub); X.plotClear(); X.result(null); layout(); chartFor(); render(1); },
    onParam, onAction: act,
    tick(dt) { K.run(dt); K.next(act); render(dt); },
    read: () => { if (part() === "mg") return [["m(Mg)", ph >= 1 ? mMg().toFixed(2) : "—", ph >= 1 ? "г" : ""], ["m(MgO)", ph === 3 ? mMgO().toFixed(2) : "—", ph === 3 ? "г" : ""], ["m(O)", ph === 3 ? (mMgO() - mMg()).toFixed(2) : "—", ph === 3 ? "г" : ""], ["m(MgO)/m(Mg)", ph === 3 ? (mMgO() / mMg()).toFixed(3) : "—"]];
      const q = wN && SUB[wN.k], ok = wN && pk > 0.98; return [["m", ok ? wN.mr.toFixed(2) : "0.00", "г"], ["M", S().M, "г/моль"], ["n", ok ? X.fmt(wN.mr / q.M, 4) : "—", ok ? "моль" : ""], ["N", ok ? sci(wN.mr / q.M * NA) : "—"]]; },
    busy: () => K.busy(),
    snap: () => ({ wN, ph, mCr, m1, m2, pts, nrec, done }),
    load(s) { if (!s) return; K.clear(); coilMv = false; coil.position.set(...COILP); wN = s.wN || null; pk = wN ? 1 : 0; ph = s.ph === 2 ? 1 : s.ph || 0; mCr = s.mCr || 18.4; m1 = s.m1 || 0; m2 = s.m2 || 0; pts = s.pts || []; nrec = s.nrec || {}; done = !!s.done; bk = ph === 3 ? 1 : 0; heat = 0; layout(); chartFor(); },
  };
};

/* ======================= flame — дөлийн өнгөний сорил ======================= */
MODES.flame = (X, K) => {
  const T = X.T;
  const ION = {
    Li: { ion: "Li⁺", salt: "LiCl", c: "#e0143c", nm: "ягаавтар час улаан", sh: "час улаан", wl: 670.8 },
    Na: { ion: "Na⁺", salt: "NaCl", c: "#ffb000", nm: "тод шар", sh: "тод шар", wl: 589.0 },
    K: { ion: "K⁺", salt: "KCl", c: "#b98cf0", nm: "цайвар нил ягаан", sh: "нил ягаан", wl: 766.5 },
    Ca: { ion: "Ca²⁺", salt: "CaCl₂", c: "#f0622a", nm: "тоосгон улаан (улбар)", sh: "тоосгон", wl: 622 },
    Sr: { ion: "Sr²⁺", salt: "SrCl₂", c: "#ff2a1a", nm: "тод улаан", sh: "тод улаан", wl: 650 },
    Ba: { ion: "Ba²⁺", salt: "BaCl₂", c: "#a8e04e", nm: "шаргал ногоон", sh: "ногоовтор", wl: 554 },
    Cu: { ion: "Cu²⁺", salt: "CuCl₂", c: "#18d8a8", nm: "хөх ногоон", sh: "хөх ногоон", wl: 515 },
    NaK: { ion: "Na⁺ + K⁺", salt: "NaCl + KCl", c: "#ffb000", nm: "тод шар", sh: "тод шар", wl: 589 },
  };
  const KNOWN = ["Li", "Na", "K", "Ca", "Sr", "Ba", "Cu"], UNK = ["X", "Y", "Z"], SAMP = KNOWN.concat(UNK), POOL = ["Li", "Na", "K", "Ca", "Sr", "Ba", "NaK"];
  const sx = (s) => -5.4 + SAMP.indexOf(s) * 1.2, SZ = 2.3, FX = 0, FZ = 0.3, FY = 1.9;
  // sh — шууд заалтын хавтанд багтах богино нэр (бүтэн нэр — 3D шошго, хүснэгтэд)
  const seen = (k, cob) => { const q = ION[k]; if (!cob) return { hex: q.c, nm: q.nm, sh: q.sh };
    if (k === "Na") return { hex: "#27357a", nm: "бараг харагдахгүй (шар гэрэл шингэсэн)", sh: "бараг үгүй" }; if (k === "K" || k === "NaK") return { hex: "#d07cf5", nm: "ягаан нил (кобальт шилээр)", sh: "ягаан нил" }; if (k === "Li") return { hex: "#c2185b", nm: "хүрэн ягаан улаан", sh: "улаавтар" };
    return { hex: mix(q.c, "#3f4bc0", 0.62), nm: q.nm + " (бүдэг, хөхөвтөр)", sh: "бүдэг" }; };

  /* ---- 3D ---- */
  X.tag(X.add(X.rbox(6.6, 4.9, 0.12, 0.05, "#0f172a", { r: 0.95 }), FX, 0, -1.7), "Хар дэвсгэр — дөлийн өнгийг тод харахад");
  const bg = new T.Group(); bg.add(X.cyl(0.55, 0.62, 0.16, "#374151", { m: 0.6, r: 0.35 }));
  const brl = X.cyl(0.13, 0.13, 1.72, "#b8bec7", { m: 0.85, r: 0.25 }); brl.position.y = 0.16; bg.add(brl); const colr = X.cyl(0.175, 0.175, 0.26, "#6b7280", { m: 0.8, r: 0.3 }); colr.position.y = 0.42; bg.add(colr);
  const inl = X.cyl(0.05, 0.05, 0.5, "#b8bec7", { m: 0.85, r: 0.25 }); inl.rotation.z = -Math.PI / 2; inl.position.set(0.1, 0.3, 0); bg.add(inl);
  X.add(bg, FX, 0, FZ); X.tag(bg, "Бунзений шатаагч — гэрэлгүй (хөх) дөл");
  X.g.add(X.tube([[FX + 0.6, 0.3, FZ], [FX + 1.5, 0.1, FZ - 0.3], [FX + 2.6, 0.06, FZ - 1.0], [FX + 4.2, 0.06, FZ - 1.3], [FX + 5.0, 0.5, FZ - 1.6]], 0.06, "#ea580c", { r: 0.7 }));
  const tap = X.add(X.cyl(0.12, 0.14, 0.75, "#eab308", { m: 0.6, r: 0.4 }), FX + 5.0, 0, FZ - 1.6); X.tag(tap, "Хийн цорго");
  const fl = new T.Group(); fl.position.set(FX, FY, FZ); X.g.add(fl);
  const fm = (hex, op) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide });
  const fo = new T.Mesh(new T.ConeGeometry(0.2, 1.5, 20, 1, true), fm("#4f7dff", 0.42)); fo.position.y = 0.75; fl.add(fo);
  const fi = new T.Mesh(new T.ConeGeometry(0.1, 0.62, 18, 1, true), fm("#8fe0ff", 0.8)); fi.position.y = 0.31; fl.add(fi);
  const manM = fm("#ffb000", 0), man = new T.Mesh(new T.ConeGeometry(0.34, 2.1, 22, 1, true), manM); man.position.y = 1.3; fl.add(man);
  const man2M = fm("#ffb000", 0), man2 = new T.Mesh(new T.SphereGeometry(0.36, 16, 12), man2M); man2.position.y = 0.72; man2.scale.set(1, 1.5, 1); fl.add(man2);
  const loop = new T.Group(), LREST = [2.3, 0.3, 1.0], LFL = [FX + 0.02, FY + 0.72, FZ];
  const lr = new T.Mesh(new T.TorusGeometry(0.07, 0.014, 6, 18), X.mat("#9ca3af", { m: 0.85, r: 0.3 })); loop.add(lr);
  const lw = X.cyl(0.013, 0.013, 1.1, "#9ca3af", { m: 0.85, r: 0.3, seg: 6 }); lw.rotation.z = -Math.PI / 2; lw.position.x = 0.07; loop.add(lw);
  const lh = X.cyl(0.05, 0.05, 1.3, X.glass(), { seg: 10 }); lh.rotation.z = -Math.PI / 2; lh.position.x = 1.15; lh.renderOrder = 2; loop.add(lh);
  const ldM = K.own("#ffffff", { r: 0.9 }), ld = new T.Mesh(new T.SphereGeometry(0.06, 10, 8), ldM); ld.visible = false; loop.add(ld);
  X.add(loop, ...LREST); X.tag(loop, "Нихром гогцоо (шилэн бариултай)");
  X.tag(X.add(X.rbox(0.5, 0.26, 0.4, 0.05, "#f1f5f9", { r: 0.5 }), LREST[0] + 1.6, 0, LREST[2]), "Гогцооны тавиур");
  const hcl = X.vessel("beaker", { r: 0.42, h: 0.85, color: "#eef3f8", op: 0.3, level: 0.6 }), HP = [-2.3, 0, 0.5]; X.add(hcl.g, ...HP); X.tag(hcl.g, "HCl (конц.) — гогцоо цэвэрлэх", () => act("clean")); X.label("HCl", [HP[0], 1.3, HP[2]]);
  SAMP.forEach((s) => { const u = UNK.includes(s), g = new T.Group(); g.add(K.watch(0.44)); const p = K.pile(s === "Cu" ? "#3fb8a0" : "#f8fafc", 0.2, 0.5); p.position.y = 0.03; g.add(p);
    X.add(g, sx(s), 0, SZ); X.tag(g, (u ? `Үл мэдэгдэх давс ${s}` : `${ION[s].salt} — ${ION[s].ion}`) + " — дарж сонгох", () => { X.setParam("s", s); onParam("s"); });
    const t = X.text(u ? s : ION[s].salt, { w: u ? 0.3 : 0.135 * (ION[s].salt.length + 1.2), size: 56, color: u ? "#b91c1c" : "#0f172a", bg: "#fffbeb" }); t.rotation.x = -Math.PI / 2; X.add(t, sx(s), 0.01, SZ + 0.68); });
  const mark = X.add(new T.Mesh(new T.ConeGeometry(0.13, 0.28, 4), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.5 })), 0, 0.75, SZ); mark.rotation.x = Math.PI;
  // кобальтын шил ажиглагдах бүх дөлийг (FY … FY + 2.4) халхлах өндөртэй: 1.9 × 3.2, доод ирмэгээр нь хавчаарт суулгасан
  const cob = new T.Group(); const cbM = K.own("#1e2fa8", { op: 0.62, r: 0.1 }); const plate = X.box(1.9, 3.2, 0.05, cbM); plate.position.y = 1.2; plate.renderOrder = 5; cob.add(plate);
  cob.add(X.rbox(0.9, 0.12, 0.5, 0.04, "#475569")); const post = X.cyl(0.04, 0.04, 1.0, "#94a3b8", { m: 0.7 }); post.position.y = 0.1; cob.add(post);
  const pclip = X.box(0.36, 0.16, 0.14, "#334155", { m: 0.4 }); pclip.position.y = 1.08; cob.add(pclip); X.add(cob, FX, 0, FZ + 1.05); X.tag(cob, "Кобальтын хөх шил — натрийн шар гэрлийг шингээнэ");
  const lbF = X.label("", [FX, FY + 2.7, FZ], { cls: "big" });

  /* ---- загвар ---- */
  let unk = { X: "Na", Y: "K", Z: "Sr" }, clean = true, residue = null, burnT = 0, bKey = null, bMix = null, lastObs = null, shown = "#ffb000", glow = 0, recd = {}, okU = {};
  const tk = (s) => unk[s] || s;
  const curHex = () => { if (!bKey) return shown; const a = seen(bKey, X.p.cob).hex; return bMix ? mix(a, seen(bMix, X.p.cob).hex, 0.5) : a; };
  function render(dt, t) {
    const f = 0.93 + 0.07 * Math.sin(t * 23) + 0.05 * Math.sin(t * 37.3); fl.scale.set(1, f, 1);
    const on = burnT > 0; glow += ((on ? 1 : 0) - glow) * Math.min(1, dt * (on ? 5 : 2.2));
    shown = mix(shown, curHex(), Math.min(1, dt * 8)); K.paint(manM, shown); K.paint(man2M, shown);
    manM.opacity = 0.62 * glow * (0.85 + 0.15 * Math.sin(t * 31)); man2M.opacity = 0.5 * glow; man.visible = man2.visible = glow > 0.01;
    cob.visible = !!X.p.cob;
    mark.position.x = sx(X.p.s);
    const o = on && bKey ? seen(bKey, X.p.cob) : null; lbF.show(!!o); if (o) lbF.set(bMix ? "холимог өнгө — гогцоо бохир байна!" : o.nm);
  }
  function onParam(k) { if (k === "s") X.step(0); }
  function summary() {
    const ks = KNOWN.filter((k) => recd[k]); if (ks.length >= 4) { X.step(3); const all = UNK.every((u) => okU[u]);
      X.result(`<b>Дөлийн өнгө (${ks.length} давс):</b> ${ks.map((k) => `${ION[k].ion} — ${ION[k].nm}`).join("; ")}.<br>Өнгийг металлын катион тодорхойлно (анион биш): халсан атомын электрон өдөөгдөж, буцахдаа тодорхой долгионы урттай гэрэл цацруулна.` + (all ? `<br><b>Үл мэдэгдэх давснууд бүгд зөв танигдлаа:</b> ${UNK.map((u) => `${u} = ${ION[unk[u]].salt}`).join(", ")}.` : "")); }
  }
  function act(k, down) {
    if (down === false) return;
    const s = X.p.s, isU = UNK.includes(s);
    if (k === "rec") {
      if (!lastObs) return X.note("Эхлээд дээжээ дөлд барьж ажиглана", true);
      const o = lastObs, u = UNK.includes(o.s), q = ION[o.tk], sn = seen(o.tk, X.p.cob);
      X.row([u ? `Үл мэдэгдэх ${o.s}` : q.salt, o.dirty ? "холимог (гогцоо бохир)" : sn.nm, X.p.cob ? "тийм" : "үгүй", o.dirty ? "давтах — гогцоог HCl-ээр цэвэрлэ" : u ? "? — таамаглаад «Хариу шалгах»" : `${q.ion} · λ ≈ ${q.wl} нм`]);
      if (!u && !o.dirty) { recd[o.s] = 1; X.bars(KNOWN.filter((kk) => recd[kk]).map((kk) => [ION[kk].ion, ION[kk].wl, ION[kk].c])); }
      X.step(2); summary(); return;
    }
    if (k === "check") {
      if (!isU) return X.note("«Хариу шалгах» нь үл мэдэгдэх X, Y, Z дээжид зориулагдсан — дээжээ сонгоно", true);
      const g = X.p.g, ok = g === unk[s]; okU[s] = ok;
      X.row([`Үл мэдэгдэх ${s}`, "таамаг: " + ION[g].ion, "—", ok ? `✓ зөв — ${ION[g].salt}` : "✗ буруу — дахин ажигла" + (unk[s] === "NaK" || g === "Na" ? " (кобальт шилээр хар)" : "")]);
      X.note(ok ? `✓ Зөв! ${s} = ${ION[g].salt}` : "✗ Буруу — дөлийн өнгийг стандарт давснуудтай дахин харьцуул", !ok); X.step(4);
      if (UNK.every((u) => okU[u])) { X.step(5); summary(); if (KNOWN.filter((q) => recd[q]).length < 4) X.result(`<b>Үл мэдэгдэх давснууд бүгд зөв танигдлаа:</b> ${UNK.map((u) => `${u} = ${ION[unk[u]].salt}`).join(", ")}.`); }
      return;
    }
    if (K.defer(k)) return;
    if (k === "clean") {
      K.hop(loop, [HP[0], 0.4, HP[2]], 2.0, 0.5, () => { ld.visible = false; }); K.wait(0.2);
      K.hop(loop, LFL, FY + 1.6, 0.55, () => { if (residue) { bKey = residue; bMix = null; burnT = 0.5; } }); K.wait(0.6, () => { clean = true; residue = null; });
      K.hop(loop, LREST, FY + 1.6, 0.5, () => X.note("Гогцоо цэвэр боллоо — дөл өнгөгүй"));
    } else if (k === "test") {
      const key = tk(s), dirty = !clean && !!residue && residue !== key && !(residue === "NaK" && key === "Na");
      K.hop(loop, [sx(s), 0.2, SZ], 2.2, 0.5, () => { ld.visible = true; K.paint(ldM, s === "Cu" ? "#3fb8a0" : "#f8fafc"); }); K.wait(0.12);
      K.hop(loop, LFL, FY + 1.6, 0.6, () => { bKey = key; bMix = dirty ? residue : null; burnT = 3.3; lastObs = { s, tk: key, dirty }; residue = key; clean = false; X.step(1);
        if (dirty) X.note("Гогцоог цэвэрлээгүй тул өмнөх давсны өнгө холилдлоо — HCl-д дүрж цэвэрлэнэ", true); });
      K.wait(3.0, () => { ld.visible = false; }); K.hop(loop, LREST, FY + 1.6, 0.5);
    }
  }

  return {
    title: "Дөлийн өнгөөр металлын ионыг таних",
    goal: "Шүлтийн ба шүлтлэг шороон металл, зэсийн давсыг Бунзений шатаагчийн гэрэлгүй дөлд оруулж дөлийн өвөрмөц өнгийг ажиглан, үл мэдэгдэх X, Y, Z давсны катионыг таних.",
    kit: ["Бунзений шатаагч, хийн хоолой", "Нихром (эсвэл цагаан алт) гогцоо", "HCl (конц.) — гогцоо цэвэрлэх", "LiCl, NaCl, KCl, CaCl₂, SrCl₂, BaCl₂, CuCl₂", "Үл мэдэгдэх давс X, Y, Z", "Кобальтын хөх шил, цагны шил"],
    theory: "<p>Халуун дөлд металлын атомын гадаад электрон <b>өдөөгдөж</b> дээд түвшинд шилжээд, буцахдаа ялгаа энергийг тодорхой долгионы урттай гэрлээр цацруулна: <b>ΔE = hν = hc/λ</b>. Элемент бүрийн шугаман спектр өвөрмөц.</p><ul><li>Li⁺ — час улаан (671 нм)</li><li>Na⁺ — тод шар (589 нм)</li><li>K⁺ — нил ягаан (766, 404 нм)</li><li>Ca²⁺ — тоосгон улаан</li><li>Sr²⁺ — тод улаан</li><li>Ba²⁺ — шаргал ногоон</li><li>Cu²⁺ — хөх ногоон</li></ul><p>Натрийн шар өнгө маш эрчимтэй тул калийн нил ягааныг дардаг. <b>Кобальтын хөх шил</b> шар гэрлийг шингээж, калийн өнгийг харагдуулна.</p>",
    safety: "Нүдний шил зүүж, үс, ханцуйгаа боож ажиллана. Конц. HCl идэмхий, уур нь цочроогч — татах шүүгээнд. BaCl₂, CuCl₂ хортой. Халсан гогцоонд гар хүрэхгүй; шатаагчийг хараа хяналтгүй орхихгүй.",
    steps: ["Дээжээ сонгоно (цагны шилийг дарж болно)", "«Дөлд барих» — гогцоогоор давс авч дөлийн гадна хэсэгт барина", "Дөлийн өнгийг ажиглаж бүртгэнэ; дээж бүрийн өмнө «Гогцоо цэвэрлэх»", "Мэдэгдэж буй 4-өөс дээш давсны өнгийг бүртгэж жишиг болгоно", "X, Y, Z-г туршиж таамгаа сонгоод «Хариу шалгах» дарна", "Шар дөлтэй дээжийг кобальтын шилээр харж K⁺ байгаа эсэхийг шалгана — гурвууланг зөв таних"],
    params: [{ k: "s", n: "Дээж", opts: SAMP.map((s) => [s, UNK.includes(s) ? `Үл мэдэгдэх давс ${s}` : `${ION[s].salt} (${ION[s].ion})`]), v: "Li" }, { k: "cob", n: "Кобальтын хөх шилээр харах", bool: true, v: false },
      { k: "g", n: "Үл мэдэгдэх давсны таамаг", opts: POOL.map((k) => [k, `${ION[k].ion} — ${ION[k].salt}`]), v: "Li" }],
    actions: [{ k: "clean", n: "Гогцоо цэвэрлэх", icon: "drop" }, { k: "test", n: "Дөлд барих", pri: true, icon: "fire" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "check", n: "Хариу шалгах", icon: "check" }],
    chart: { x: "Ион", y: "Гол шугамын λ, нм", yr: [400, 800] },
    cols: ["Дээж", "Дөлийн өнгө", "Кобальт шил", "Дүгнэлт"],
    view: { pos: [0.3, 6.4, 14.6], target: [0, 1.7, 0.3] },
    reset() { K.clear(); K.pend.length = 0; const p = POOL.slice().sort(() => Math.random() - 0.5); unk = { X: p[0], Y: p[1], Z: p[2] }; if (!Object.values(unk).some((v) => v === "NaK" || v === "K")) unk.Z = "NaK";
      clean = true; residue = null; burnT = 0; bKey = bMix = lastObs = null; glow = 0; recd = {}; okU = {}; loop.position.set(...LREST); ld.visible = false; X.plotClear(); X.result(null); render(0.016, 0); },
    onParam, onAction: act,
    tick(dt, t) { K.run(dt); K.next(act); if (burnT > 0) { burnT -= dt; if (burnT <= 0) { burnT = 0; } } render(dt, t); },
    read: () => { const o = burnT > 0 && bKey ? seen(bKey, X.p.cob) : null, s = X.p.s; return [["Дээж", UNK.includes(s) ? s : ION[s].salt], ["Дөл", o ? (bMix ? "холимог" : o.sh) : "өнгөгүй"], ["Гогцоо", clean ? "цэвэр" : "бохир"], ["Танигдсан", `${UNK.filter((u) => okU[u]).length} / 3`]]; },
    busy: () => K.busy() || burnT > 0,
    snap: () => ({ unk, clean, residue, lastObs, recd, okU }),
    load(s) { if (!s) return; if (s.unk) unk = s.unk; clean = s.clean !== false; residue = s.residue || null; lastObs = s.lastObs || null; recd = s.recd || {}; okU = s.okU || {}; },
  };
};

/* ======================= ion — ион таних чанарын урвал ======================= */
MODES.ion = (X, K) => {
  const T = X.T, CL = "#eef3f8";
  const SALT = {
    nacl: { f: "NaCl", ions: "Na⁺, Cl⁻", c: [CL, 0.3], cn: "өнгөгүй", cs: "өнгөгүй", cl: 1 },
    na2so4: { f: "Na₂SO₄", ions: "Na⁺, SO₄²⁻", c: [CL, 0.3], cn: "өнгөгүй", cs: "өнгөгүй", so4: 1 },
    na2co3: { f: "Na₂CO₃", ions: "Na⁺, CO₃²⁻", c: [CL, 0.3], cn: "өнгөгүй", cs: "өнгөгүй", co3: 1 },
    cuso4: { f: "CuSO₄", ions: "Cu²⁺, SO₄²⁻", c: ["#2f86e6", 0.6], cn: "хөх", cs: "хөх", cu: 1, so4: 1 },
    feso4: { f: "FeSO₄", ions: "Fe²⁺, SO₄²⁻", c: ["#cfe8c4", 0.5], cn: "цайвар ногоон", cs: "ногоовтор", fe2: 1, so4: 1 },
    fecl3: { f: "FeCl₃", ions: "Fe³⁺, Cl⁻", c: ["#e3b93a", 0.5], cn: "шар", cs: "шар", fe3: 1, cl: 1 },
    nh4cl: { f: "NH₄Cl", ions: "NH₄⁺, Cl⁻", c: [CL, 0.3], cn: "өнгөгүй", cs: "өнгөгүй", nh4: 1, cl: 1 },
  };
  const RG = { agno3: { f: "AgNO₃", n: "AgNO₃ (+ HNO₃)", c: "#4b3621" }, bacl2: { f: "BaCl₂", n: "BaCl₂", c: "#7c5a2b" }, naoh: { f: "NaOH", n: "NaOH (+ халаах, лакмус)", c: "#0e7490" }, hcl: { f: "HCl", n: "HCl", c: "#a16207" }, nh3: { f: "NH₃·H₂O", n: "NH₃·H₂O (илүүдэл)", c: "#6d28d9" } };
  const skeys = Object.keys(SALT), rkeys = Object.keys(RG), N = 6, RX0 = -1.7, RZ = 0.8, bx = (k) => 2.5 + rkeys.indexOf(k) * 0.9, BZ2 = 0.7;
  // s — шууд заалтын хавтанд багтах богино ажиглалт; heat — халаасны дараах үр дүн (хий/лакмус халаалтын явцаар)
  const hyd = (s) => s.cu ? { ppt: "#4f9be6", s: "цэнхэр ↓", obs: "цэнхэр царцмаг тунадас — Cu(OH)₂↓", con: "Cu²⁺ байна" } : s.fe2 ? { ppt: "#6f8f5a", s: "ногоон ↓", obs: "бохир ногоон тунадас — Fe(OH)₂↓ (агаарт хүрэнтэнэ)", con: "Fe²⁺ байна" } : s.fe3 ? { ppt: "#8a3b12", s: "хүрэн ↓", obs: "улаан хүрэн тунадас — Fe(OH)₃↓", con: "Fe³⁺ байна" } : null;
  const none = (con) => ({ s: "урвалгүй", obs: "өөрчлөлтгүй", con });
  function rx(sk, r, warm) {
    const s = SALT[sk];
    // HNO₃-аар хүчиллэсэн AgNO₃: карбонат хүчилд задарч CO₂ ялгаруулна, Ag₂CO₃ тунадас үүсэхгүй (тиймээс Cl⁻-ийн сорил хүчиллэг орчинд)
    if (r === "agno3") return s.cl ? { ppt: "#f4f4f1", s: "цагаан ↓", obs: "цагаан ээдэмцэр тунадас — AgCl↓ (HNO₃-т уусахгүй)", con: "Cl⁻ байна" } : s.co3 ? { gas: 0.6, s: "CO₂↑ хий", obs: "хий ялгарна (CO₂↑), тунадас үүсэхгүй", con: "Cl⁻ байхгүй; CO₃²⁻ байж болно — HCl-ээр батал" } : none("Cl⁻ байхгүй");
    if (r === "bacl2") return s.so4 ? { ppt: "#ffffff", s: "цагаан ↓", obs: "цагаан нарийн тунадас — BaSO₄↓ (хүчилд уусахгүй)", con: "SO₄²⁻ байна" } : s.co3 ? { ppt: "#fafafa", s: "цагаан ↓", obs: "цагаан тунадас — BaCO₃↓ (хүчилд хий ялгаруулан уусна)", con: "CO₃²⁻ (эсвэл SO₄²⁻) — HCl-ээр ялга" } : none("SO₄²⁻, CO₃²⁻ байхгүй");
    if (r === "naoh") return hyd(s) || (s.nh4 ? (warm ? { gas: 0.35, heat: true, lit: true, s: "NH₃↑ хий", obs: "халаахад цочмог үнэртэй хий — NH₃↑; нойтон улаан лакмус хөхөрсөн", con: "NH₄⁺ байна" }
      : { s: "халаана", obs: "үзэгдэх өөрчлөлтгүй — халааж, амсар дээрх лакмусаар шалгана", con: "Cu²⁺, Fe²⁺, Fe³⁺ байхгүй; NH₄⁺-ийг халааж шалгана" })
      : warm ? { heat: true, lit: false, s: "урвалгүй", obs: "халаахад ч өөрчлөлтгүй; лакмус улаан хэвээр", con: "Cu²⁺, Fe²⁺, Fe³⁺, NH₄⁺ байхгүй" } : { s: "урвалгүй", obs: "өөрчлөлтгүй (NH₄⁺-ийг халааж шалгана)", con: "Cu²⁺, Fe²⁺, Fe³⁺ байхгүй" });
    if (r === "hcl") return s.co3 ? { gas: 1, s: "CO₂↑ хий", obs: "хий хүчтэй ялгарна — CO₂↑ (өнгө, үнэргүй)", con: "CO₃²⁻ байна" } : none("CO₃²⁻ байхгүй");
    return s.cu ? { col: ["#1e3fae", 0.88], s: "хөх ягаан", obs: "тод хөх ягаан уусмал — [Cu(NH₃)₄]²⁺", con: "Cu²⁺ байна" } : hyd(s) || none("Cu²⁺, Fe²⁺, Fe³⁺ байхгүй");
  }

  /* ---- 3D ---- */
  const rk = X.rack(N, { gap: 0.8 }); X.add(rk.g, RX0, 0, RZ); X.tag(rk.g, "Сорьцны тавиур");
  const tx = (i) => RX0 + rk.slots[i][0], TY = rk.slots[0][1], TOP = TY + 1.82;
  const tubes = Array.from({ length: N }, (_, i) => {
    const v = X.vessel("tube", { r: 0.22, h: 1.8, color: CL, op: 0.3, level: 0.5 }); X.add(v.g, tx(i), TY, RZ); X.tag(v.g, `Сорьц ${i + 1} — дарж сонгох`, () => { X.setParam("tube", String(i + 1)); onParam("tube"); });
    X.add(X.text(String(i + 1), { w: 0.2, size: 60, color: "#1e293b" }), tx(i), 0.42, RZ + 0.36);
    const sm = K.own("#ffffff", { r: 0.95 }), sed = X.cyl(0.17, 0.12, 1, sm, { seg: 16 }); sed.position.y = 0.1; sed.visible = false; v.g.add(sed);
    const flk = X.bubbles({ parent: v.g, r: 0.13, y0: 0.82, y1: 0.95, size: 0.028, n: 26, speed: -0.3 }), gas = X.bubbles({ parent: v.g, r: 0.13, y0: 0.2, y1: () => v.y, size: 0.026, n: 30, speed: 0.9 });
    return { v, sm, sed, flk, gas, rg: null, t: 0, settle: 0, w: 0 };
  });
  const RX = (i) => rx(order[i], tubes[i].rg, tubes[i].w > 0.05);
  rkeys.forEach((k) => { const b = X.bottle({ h: 0.8, r: 0.3, color: RG[k].c, label: RG[k].f.replace("·H₂O", "") }); X.add(b, bx(k), 0, BZ2); X.tag(b, `Урвалж: ${RG[k].n} — дарж сонгох`, () => { X.setParam("rg", k); onParam("rg"); }); });
  const dr = K.dropper("#dbeafe"), dpos = () => [bx(X.p.rg), 0.72, BZ2]; X.add(dr.g, ...dpos()); X.tag(dr.g, "Дусаагуур");
  // нойтон улаан лакмус — хуруу шилний амсар дээр хөндлөн тавина (хуруу шилтэй хамт хөдөлнө)
  const litM = K.own("#e0566b", { r: 0.8 }), lit = X.box(0.14, 0.5, 0.012, litM); lit.geometry.translate(0, -0.25, 0); lit.rotation.order = "ZYX"; lit.visible = false; X.add(lit, 0, TOP + 0.01, RZ); X.tag(lit, "Нойтон улаан лакмусын цаас (амсар дээр)");
  // спирт дэн (шилэн сав, түрхэц, гэрэлтэй дөл) ба модон хавчаар — NaOH нэмсэн хэсгийг халаахад
  const LP = [1.65, 0, 1.35], lampG = new T.Group();
  const lbody = X.lathe([[0, 0], [0.3, 0], [0.34, 0.06], [0.34, 0.3], [0.24, 0.47], [0.11, 0.53], [0.11, 0.58]], X.glass(), { seg: 28 }); lbody.renderOrder = 2; lampG.add(lbody);
  lampG.add(X.lathe([[0, 0.02], [0.31, 0.02], [0.31, 0.27], [0.18, 0.37], [0, 0.37]], X.mat("#cfe6f7", { op: 0.5, r: 0.1 }), { seg: 24 }));
  const lcol = X.cyl(0.125, 0.125, 0.1, "#9ca3af", { m: 0.8, r: 0.3 }); lcol.position.y = 0.55; lampG.add(lcol);
  const lwick = X.cyl(0.035, 0.035, 0.12, "#f5f5f0", { r: 0.9 }); lwick.position.y = 0.65; lampG.add(lwick);
  const lfl = new T.Group(); lfl.position.y = 0.76; lampG.add(lfl); lfl.visible = false;
  const lfm = (hex, op) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const lfo = new T.Mesh(new T.ConeGeometry(0.08, 0.44, 14, 1, true), lfm("#ffb347", 0.6)); lfo.position.y = 0.22; lfl.add(lfo);
  const lfi = new T.Mesh(new T.ConeGeometry(0.042, 0.18, 12, 1, true), lfm("#6fb6ff", 0.75)); lfi.position.y = 0.09; lfl.add(lfi);
  X.add(lampG, ...LP); X.tag(lampG, "Спирт дэн — халаахад");
  const holder = new T.Group(); holder.visible = false; X.g.add(holder); // хуруу шилэнд түр зүүгдэнэ
  const hclip = new T.Mesh(new T.TorusGeometry(0.245, 0.03, 6, 20), X.mat("#8b5e34", { r: 0.8 })); hclip.rotation.x = Math.PI / 2; hclip.position.y = 1.45; holder.add(hclip);
  const hstick = X.box(1.15, 0.07, 0.09, "#b08968", { r: 0.85 }); hstick.position.set(0.85, 1.415, 0); holder.add(hstick);
  const sel = X.add(new T.Mesh(new T.ConeGeometry(0.12, 0.26, 4), X.mat("#f59e0b", { e: "#f59e0b", ei: 0.5 })), 0, TOP + 1.0, RZ); sel.rotation.x = Math.PI;
  const lbS = X.label("", [0, TOP + 1.25, RZ], { cls: "big" }); X.label("Урвалжууд", [bx("naoh"), 1.85, BZ2]);

  /* ---- загвар ---- */
  let order = skeys.slice(0, N), guesses = [], litAt = -1, score = null, lampOn = 0;
  const idx = () => X.clamp((+X.p.tube || 1) - 1, 0, N - 1);
  function render(dt) {
    const k = 1 - Math.exp(-dt * 5);
    tubes.forEach((tb, i) => {
      const s = SALT[order[i]], r = tb.rg ? RX(i) : null; let hex = s.c[0], op = s.c[1], p = tb.t;
      if (r) { tb.t = Math.min(1, tb.t + dt / (r.gas ? 4.5 : 1.1)); if (r.ppt && tb.t >= 0.9) tb.settle = Math.min(1, tb.settle + dt / 6);
        if (r.col) { hex = mix(hex, r.col[0], p); op = X.lerp(op, r.col[1], p); }
        if (r.ppt) { const cloud = p * (1 - 0.75 * tb.settle); hex = mix(hex, r.ppt, cloud); op = X.lerp(op, 0.92, cloud); } }
      K.fade(tb.v, hex, op, k); tb.v.setLevel(tb.rg ? 0.6 : 0.5);
      tb.sed.visible = !!(r && r.ppt) && tb.settle * p > 0.03; if (tb.sed.visible) { tb.sed.scale.y = 0.3 * tb.settle; K.paint(tb.sm, r.ppt); }
      tb.flk.set(r && r.ppt && tb.settle < 0.95 ? p * (1 - tb.settle) : 0); if (r && r.ppt) K.paint(tb.flk.mesh.material, r.ppt);
      const pg = r && r.heat ? tb.w : tb.t; tb.gas.set(r && r.gas && pg < 1 ? r.gas * (1 - 0.6 * pg) : 0);
    });
    const i = idx(); sel.position.x = tx(i); lbS.pos[0] = tx(i); lbS.set(`Сорьц ${i + 1} · ${SALT[order[i]].cn}`);
    lit.visible = litAt >= 0 && tubes[litAt].rg === "naoh";
    if (lit.visible) { const tb = tubes[litAt], g = tb.v.g, th = g.rotation.z, L = TOP - TY + 0.012; lit.position.set(g.position.x - Math.sin(th) * L, g.position.y + Math.cos(th) * L, g.position.z); lit.rotation.set(-Math.PI / 2, 0, th);
      const r = RX(litAt); K.paint(litM, r.lit ? mix("#e0566b", "#3b5bd6", c01(tb.w * 1.6)) : "#e0566b"); }
    lfl.visible = lampOn > 0.02;
  }
  function home(i) { const tb = tubes[i]; tb.v.g.position.set(tx(i), TY, RZ); tb.v.g.rotation.z = 0; }
  function onParam(k) {
    if (k === "tube") { X.setParam("g", guesses[idx()] || "none"); X.step(0); }
    if (k === "g") { guesses[idx()] = X.p.g; }
    if (k === "rg" && !K.busy()) dr.g.position.set(...dpos());
  }
  function act(k, down) {
    if (down === false) return;
    const i = idx(), tb = tubes[i];
    if (k === "new") { if (K.busy() && holder.parent === tb.v.g) return X.note("Халааж дуусахыг хүлээнэ үү", true); tb.rg = null; tb.t = tb.settle = tb.w = 0; if (litAt === i) litAt = -1; return X.note(`Сорьц ${i + 1}-ийн шинэ хэсэг авлаа`); }
    if (k === "rec") {
      if (!tb.rg || tb.t < 0.4) return X.note("Эхлээд энэ сорьцод урвалж нэмж ажиглана", true);
      const r = RX(i); X.row([`${i + 1} (${SALT[order[i]].cn})`, RG[tb.rg].f + (tb.w >= 1 ? " + халаах" : ""), r.obs, r.con]); X.step(2); if (X.rows.length >= 6) X.step(3); return;
    }
    if (k === "check") {
      const n = guesses.filter((g) => g && g !== "none").length; if (!n) return X.note("Эхлээд сорьц бүрийн таамгаа «Миний таамаг» сонголтоос сонгоно", true);
      let ok = 0; const lines = tubes.map((_, j) => { const g = guesses[j]; if (!g || g === "none") return `Сорьц ${j + 1}: — таамаглаагүй`; if (g === order[j]) { ok++; return `Сорьц ${j + 1}: ✓ <b>${SALT[g].f}</b> (${SALT[g].ions})`; } return `Сорьц ${j + 1}: ✗ ${SALT[g].f} биш — дахин шинжил`; });
      score = ok; X.step(4); if (ok === N) X.step(5);
      X.result(`<b>${ok} / ${N} зөв.</b><br>${lines.join("<br>")}` + (ok === N ? "<br>Бүх давсыг зөв танилаа! Cl⁻ — AgNO₃ (цагаан AgCl↓); SO₄²⁻ — BaCl₂ (цагаан BaSO₄↓); CO₃²⁻ — HCl (CO₂↑); Cu²⁺, Fe²⁺, Fe³⁺ — NaOH (цэнхэр, ногоон, хүрэн тунадас); NH₄⁺ — NaOH + халаах (NH₃↑)." : ""));
      return X.note(ok === N ? "🎉 Бүгд зөв!" : `${ok} / ${N} зөв`, ok < n);
    }
    if (K.defer(k)) return;
    if (k === "add") {
      const rg = X.p.rg; if (tb.rg === rg) return X.note("Энэ урвалжийг аль хэдийн нэмсэн — өөр урвалж сонгох эсвэл «Шинэ хэсэг» дарна");
      const again = !!tb.rg;
      K.hop(dr.g, [tx(i), TOP + 0.12, RZ], TOP + 1.2, 0.5, () => { tb.rg = rg; tb.t = tb.settle = tb.w = 0; tb.v._c = null; if (rg === "naoh") litAt = i; else if (litAt === i) litAt = -1;
        X.drop([tx(i), TOP + 0.1, RZ], TY + tb.v.y, "#dbeafe"); X.step(1); if (again) X.note(`Сорьц ${i + 1}-ийн шинэ хэсэгт ${RG[rg].f} нэмлээ`); if (rg === "naoh" && !hyd(SALT[order[i]])) X.note("Тунадас үүссэнгүй — NH₄⁺ байгаа эсэхийг «Халаах»-аар шалгана"); });
      K.wait(0.4); K.hop(dr.g, dpos(), TOP + 1.2, 0.45);
    } else if (k === "heat") {
      if (tb.rg !== "naoh") return X.note("Халаалт нь NaOH нэмсэн хэсэгт NH₄⁺-ийг (NH₃↑) шалгахад хэрэгтэй — эхлээд NaOH нэмнэ", true);
      if (hyd(SALT[order[i]])) return X.note("Гидроксидын тунадас үүссэн — халаах шаардлагагүй (Cu(OH)₂ халаахад CuO болж харлана); давсанд нэг л катион байдаг тул NH₄⁺ байхгүй", true);
      if (tb.w >= 1) return X.note("Энэ хэсгийг халаасан — дахин шалгах бол «Шинэ хэсэг» авна");
      const g = tb.v.g, up = [tx(i), TY + 2.15, RZ], over = [LP[0], 1.12, LP[2]], hi = [LP[0], TY + 2.15, LP[2]];
      K.seq(0.01, null, () => { g.add(holder); holder.visible = true; litAt = i; }); // нойтон лакмус энэ хуруу шилний амсар дээр
      K.hop(g, up, 0, 0.45); K.hop(g, hi, TY + 2.4, 0.7); K.hop(g, over, 0, 0.4);
      K.seq(0.35, (e) => { g.rotation.z = 0.45 * e; lampOn = e; });
      K.seq(2.2, (e, kk) => { tb.w = Math.max(tb.w, kk); g.rotation.z = 0.45 + 0.04 * Math.sin(kk * 26); }, () => { tb.w = 1; X.step(1); });
      K.seq(0.35, (e) => { g.rotation.z = 0.45 * (1 - e); lampOn = 1 - e; });
      K.hop(g, hi, 0, 0.4); K.hop(g, up, TY + 2.4, 0.7); K.hop(g, [tx(i), TY, RZ], 0, 0.45, () => { holder.visible = false; X.g.add(holder); home(i); });
    }
  }

  return {
    title: "Чанарын урвалаар үл мэдэгдэх давсны ионыг таних",
    goal: "Дугаарласан 6 хуруу шилэн дэх үл мэдэгдэх давсны уусмалд AgNO₃, BaCl₂, NaOH, HCl, NH₃·H₂O урвалж нэмж, тунадасны өнгө, ялгарах хийгээр Cl⁻, SO₄²⁻, CO₃²⁻, Cu²⁺, Fe²⁺, Fe³⁺, NH₄⁺ ионыг илрүүлэн давс бүрийг таних.",
    kit: ["Сорьцны тавиур, 6 хуруу шил (үл мэдэгдэх уусмал)", "Дусаагуур", "Урвалж: AgNO₃ (HNO₃-аар хүчиллэсэн), BaCl₂, NaOH, HCl, NH₃·H₂O", "Улаан лакмусын цаас, спирт дэн, хуруу шилний модон хавчаар", "Боломжит давс: NaCl, Na₂SO₄, Na₂CO₃, CuSO₄, FeSO₄, FeCl₃, NH₄Cl"],
    theory: "<p><b>Чанарын урвал</b> — тухайн ионд өвөрмөц, нүдэнд харагдах шинж тэмдэгтэй урвал.</p><ul><li><b>Cl⁻</b>: Ag⁺ + Cl⁻ → AgCl↓ цагаан ээдэмцэр. AgNO₃-ийг HNO₃-аар хүчиллэдэг: CO₃²⁻ хүчилд CO₂ болж задардаг тул Ag₂CO₃ тунадас үүсч төөрөгдүүлэхгүй</li><li><b>SO₄²⁻</b>: Ba²⁺ + SO₄²⁻ → BaSO₄↓ цагаан, хүчилд уусахгүй</li><li><b>CO₃²⁻</b>: CO₃²⁻ + 2H⁺ → H₂O + CO₂↑</li><li><b>Cu²⁺</b>: Cu²⁺ + 2OH⁻ → Cu(OH)₂↓ цэнхэр; илүүдэл NH₃-тай [Cu(NH₃)₄]²⁺ тод хөх</li><li><b>Fe²⁺</b>: Fe²⁺ + 2OH⁻ → Fe(OH)₂↓ бохир ногоон</li><li><b>Fe³⁺</b>: Fe³⁺ + 3OH⁻ → Fe(OH)₃↓ улаан хүрэн</li><li><b>NH₄⁺</b>: NH₄⁺ + OH⁻ → NH₃↑ + H₂O (халаахад; нойтон лакмус хөхөрнө)</li></ul><p>Уусмалын анхны өнгө ч сэжүүр болно: Cu²⁺ хөх, Fe²⁺ цайвар ногоон, Fe³⁺ шар. Давс бүр катион, анион хоёртой тул хоёуланг нь илрүүлнэ.</p>",
    safety: "Нүдний шил, бээлий өмсөнө. AgNO₃ арьс, хувцсыг харлуулна; BaCl₂ хортой; NaOH, HCl, NH₃ идэмхий, NH₃ цочмог үнэртэй — гараар сэвж үнэрлэнэ. Урвалж бүрд тусдаа дусаагуур хэрэглэж, хаягдлыг тусгай саванд хийнэ.",
    steps: ["Сорьцоо сонгож анхны өнгийг ажиглана", "Урвалжаа сонгож «Урвалж нэмэх» дарна (урвалж бүрд шинэ хэсэг авна); NaOH нэмээд тунадас үүсээгүй бол «Халаах» — амсар дээрх нойтон лакмусаар NH₃-ийг шалгана", "Тунадас, хий, өнгөний өөрчлөлтийг бүртгэнэ", "Сорьц бүрд 2–3 урвалж туршиж катион, анионыг тогтооно", "«Миний таамаг»-т давсаа сонгоод «Хариу шалгах» дарна", "6 сорьцыг бүгдийг зөв танина"],
    params: [{ k: "tube", n: "Сорьц", opts: Array.from({ length: N }, (_, i) => [String(i + 1), `Сорьц ${i + 1}`]), v: "1" }, { k: "rg", n: "Урвалж", opts: rkeys.map((k) => [k, RG[k].n]), v: "agno3" },
      { k: "g", n: "Миний таамаг (сонгосон сорьцод)", opts: [["none", "— сонгоогүй —"]].concat(skeys.map((k) => [k, `${SALT[k].f} (${SALT[k].ions})`])), v: "none" }],
    actions: [{ k: "add", n: "Урвалж нэмэх", pri: true, icon: "drop" }, { k: "heat", n: "Халаах (спирт дэн)", icon: "fire" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ хэсэг", icon: "reset" }, { k: "check", n: "Хариу шалгах", icon: "check" }],
    chart: null,
    cols: ["Сорьц", "Урвалж", "Ажиглалт", "Дүгнэлт"],
    view: { pos: [1.0, 5.6, 13.0], target: [0.9, 1.3, 0.2] },
    reset() { K.clear(); K.pend.length = 0; order = skeys.slice().sort(() => Math.random() - 0.5).slice(0, N); guesses = []; litAt = -1; score = null; lampOn = 0; holder.visible = false; X.g.add(holder); tubes.forEach((tb, i) => { tb.rg = null; tb.t = tb.settle = tb.w = 0; tb.v._c = null; home(i); }); dr.g.position.set(...dpos()); X.setParam("g", "none"); X.result(null); render(1); },
    onParam, onAction: act,
    tick(dt, t) { K.run(dt); K.next(act); render(dt); if (lfl.visible) { const f = 0.9 + 0.08 * Math.sin(t * 23) + 0.05 * Math.sin(t * 37); lfl.scale.set(lampOn, lampOn * f, lampOn); } },
    read: () => { const i = idx(), tb = tubes[i], r = tb.rg ? RX(i) : null; return [["Сорьц", i + 1], ["Өнгө", SALT[order[i]].cs], ["Урвалж", tb.rg ? RG[tb.rg].f : "—"], ["Ажиглалт", r && tb.t > 0.4 ? r.s : "—"], ["Таамагласан", `${guesses.filter((g) => g && g !== "none").length} / ${N}`]]; },
    busy: () => K.busy() || tubes.some((tb, i) => tb.rg && (tb.t < 1 || tb.settle < 1 && !!RX(i).ppt)),
    snap: () => ({ order, guesses, litAt, t: tubes.map((tb) => tb.rg ? [tb.rg, +tb.t.toFixed(2), +tb.settle.toFixed(2), tb.w >= 1 ? 1 : 0] : 0) }),
    load(s) { if (!s) return; K.clear(); lampOn = 0; holder.visible = false; X.g.add(holder); if (s.order && s.order.length === N) order = s.order; guesses = s.guesses || []; litAt = s.litAt ?? -1; tubes.forEach((tb, i) => home(i));
      (s.t || []).forEach((v, i) => { const tb = tubes[i]; if (!tb) return; if (v) { tb.rg = v[0]; tb.t = v[1]; tb.settle = v[2]; tb.w = v[3] ? 1 : 0; } else { tb.rg = null; tb.t = tb.settle = tb.w = 0; } }); X.setParam("g", guesses[idx()] || "none"); },
  };
};

L.sim("kchem", (X, mode, sub) => (MODES[mode] || MODES.prop)(X, kit(X), sub));
})();
