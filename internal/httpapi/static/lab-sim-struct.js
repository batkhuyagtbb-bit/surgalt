/* surgalt.mn — лабораторийн хөдөлгүүр «struct» (барилга, иргэний инженерчлэл — их сургуулийн бакалаврын түвшин).
   rc    — төмөр бетон дам нуруу 150×300×3000 мм-ийн 4 цэгийн гулзайлт: фибер огтлолын M–φ (EN 1992 σ–ε), Уитнигийн блок (ACI 318),
           цууралтын явц, ган урсах / бетон няцрах / зүсэлтийн эвдрэл, P–δ ба M–φ график;
   frame — хүрээ, тасралтгүй дам нуруу, Уоррен фермийн хатуулгийн арга (3 ЧЗ/зангилаа): M/Q/N эпюр, урвал, гар тооцоотой харьцуулалт;
   plate — хавтгай хүчдэлийн FEM (CST / Q4, CSR + PCG бодогч): өндөр дам нуруу, цонхтой хана, нүхтэй хавтан (Kt), торын нийлэлт;
   dyn   — олон давхар барилгын модаль шинжилгээ (Якоби), Ньюмарк-β хугацааны хариу, LRB тусгаарлагч, TMD, хариу үйлдлийн спектр;
   elec  — орон сууцны цахилгааны ачаалал, кабелийн огтлол, ΔU, MCB/RCD-ийн сонголт, хэт ачаалал/богино холболт/алдагдлын загварчлал.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; том бүтээцийг масштабтайгаар харуулна (тайлбарт заасан). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, G = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const nf = (v, d) => { if (v == null || !isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : "") + t; }; // −0.0-ийг «0.0» гэж харуулна
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const seed0 = () => 1 + Math.floor(Math.random() * 2147483000);
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
// seg(mesh, a, b) — суурь нь y=0, өндөр нь 1 цилиндр/хайрцгийг a → b хооронд байрлуулна (кадр бүрд геометр үүсгэхгүй)
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.y = len; m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
function ctex(cv) { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
// cplane(w, h, pxW, {alpha}) → {mesh, cv, ctx, W, H, refresh()} — канвас бүхий хавтгай (+z тийш харна)
function cplane(w, h, W, o = {}) {
  const H = Math.round(W * h / w), cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d"), tex = ctex(cv);
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.alpha, depthWrite: !o.alpha, side: o.side2 ? T.DoubleSide : T.FrontSide }));
  if (o.alpha) mesh.renderOrder = 3;
  return { mesh, cv, ctx, W, H, tex, refresh() { tex.needsUpdate = true; } };
}
const FN = "Manrope, system-ui, sans-serif", MONO = "ui-monospace, Menlo, Consolas, monospace";
function tx(c, s, x, y, o = {}) { c.font = `${o.w || 600} ${o.s || 15}px ${o.m ? MONO : FN}`; c.fillStyle = o.c || "#e2e8f0"; c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillText(String(s), x, y); }
// txf — tx, гэхдээ өргөн нь mw-ээс хэтрэх бол үсгийн хэмжээг багасгана
function txf(c, s, x, y, mw, o = {}) { let sz = o.s || 15; c.font = `${o.w || 600} ${sz}px ${o.m ? MONO : FN}`; const w = c.measureText(String(s)).width; if (w > mw && w > 0) sz = Math.max(9, Math.floor(sz * mw / w)); tx(c, s, x, y, Object.assign({}, o, { s: sz })); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function own(X, hex, o = {}) { return new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0, transparent: o.op != null, opacity: o.op ?? 1, depthWrite: o.op == null, side: o.side2 ? T.DoubleSide : T.FrontSide }); }
// arrow(X, өнгө) → {g, set(x,y,z, dx,dy,dz, урт, толгой)} — сум (цилиндр + конус), X.g-д нэмэгдэнэ
function arrow(X, c, r = 0.045, parent) {
  const g = new T.Group(), m = typeof c === "string" ? own(X, c, { r: 0.4 }) : c;
  const sh = X.cyl(r, r, 1, m, { seg: 8 }), hd = X.cyl(0, r * 2.7, 1, m, { seg: 12 }); g.add(sh, hd); (parent || X.g).add(g);
  return { g, mat: m, set(x, y, z, dx, dy, dz, len, hl) { const l = Math.hypot(dx, dy, dz); if (!(l > 1e-9) || !(len > 1e-3)) { g.visible = false; return; }
    g.visible = true; g.position.set(x, y, z); _d.set(dx / l, dy / l, dz / l); g.quaternion.setFromUnitVectors(UP, _d);
    const h = Math.min(hl ?? r * 6, len * 0.6); sh.scale.y = Math.max(1e-4, len - h); hd.position.y = len - h; hd.scale.y = h; } };
}
// Гауссын арилгалт (тэргүүлэх элемент сонгож) — A: n×n Float64Array (эвдэрнэ), b: n → x эсвэл null (сингуляр)
function gsolve(A, b, n) {
  let sc = 0; for (let i = 0; i < n * n; i++) sc = Math.max(sc, Math.abs(A[i])); if (!(sc > 0)) return null;
  for (let k = 0; k < n; k++) {
    let p = k, mx = Math.abs(A[k * n + k]); for (let i = k + 1; i < n; i++) { const v = Math.abs(A[i * n + k]); if (v > mx) { mx = v; p = i; } }
    if (!(mx > sc * 1e-13)) return null;
    if (p !== k) { for (let j = 0; j < n; j++) { const t = A[k * n + j]; A[k * n + j] = A[p * n + j]; A[p * n + j] = t; } const t = b[k]; b[k] = b[p]; b[p] = t; }
    const akk = A[k * n + k];
    for (let i = k + 1; i < n; i++) { const f = A[i * n + k] / akk; if (!f) continue; for (let j = k; j < n; j++) A[i * n + j] -= f * A[k * n + j]; b[i] -= f * b[k]; }
  }
  const x = new Float64Array(n); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i * n + j] * x[j]; x[i] = s / A[i * n + i]; }
  for (let i = 0; i < n; i++) if (!isFinite(x[i])) return null;
  return x;
}
// Turbo өнгийн шкал (sRGB 0..1)
function turbo(t) { t = clamp(t, 0, 1);
  return [clamp(0.13572138 + t * (4.6153926 + t * (-42.66032258 + t * (132.13108234 + t * (-152.94239396 + t * 59.28637943)))), 0, 1),
    clamp(0.09140261 + t * (2.19418839 + t * (4.84296658 + t * (-14.18503333 + t * (4.27729857 + t * 2.82956604)))), 0, 1),
    clamp(0.1066733 + t * (12.64194608 + t * (-60.58204836 + t * (110.36276771 + t * (-89.90310912 + t * 27.34824973)))), 0, 1)]; }
const lin = (v) => Math.pow(v, 2.2);
const hexOf = (c) => "#" + c.map((v) => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, "0")).join("");
// hall(X) — бүтээцийн лабораторийн танхимын реакцын хана (strong wall): тавцангийн ард, 0.5 м алхамтай анкерийн нүх, угсармал хавтангийн заадас.
// Барилгын талбайн (гадна) өрөөнд бүх зүйл X.g дотор тул туршилт солигдоход хамт устгагдана.
function hall(X, o = {}) {
  const W = o.w || 22, H = 23, y0 = -9.2, z = o.z ?? -4.1, D = 1.0, PX = 1024, cv = document.createElement("canvas"); cv.width = PX; cv.height = PX; const c = cv.getContext("2d"), r = rng(911);
  const kx = PX / W, ky = PX / H, Y = (y) => (H - (y - y0)) * ky; // дэлхийн y → канвас
  c.fillStyle = "#a3a7ad"; c.fillRect(0, 0, PX, PX);
  for (let i = 0; i < 6000; i++) { const v = 140 + Math.floor(r() * 46); c.fillStyle = `rgba(${v},${v + 3},${v + 8},${0.16 + r() * 0.24})`; c.fillRect(r() * PX, r() * PX, 1 + r() * 3, 1 + r() * 2); }
  for (let i = 0; i < 260; i++) { c.fillStyle = "rgba(70,74,82,.28)"; c.beginPath(); c.arc(r() * PX, r() * PX, 0.6 + r() * 1.4, 0, TAU); c.fill(); }
  c.strokeStyle = "rgba(52,56,64,.55)"; c.lineWidth = 2.5; // угсармал хавтангийн заадас (2.25 × 4.5 дм)
  for (let x = 0; x <= W + 1e-6; x += W / 5) { c.beginPath(); c.moveTo(x * kx, 0); c.lineTo(x * kx, PX); c.stroke(); }
  for (let y = 0; y <= 13; y += 4.5) { c.beginPath(); c.moveTo(0, Y(y)); c.lineTo(PX, Y(y)); c.stroke(); }
  const sp = 2.2; // анкерийн нүх (бодит 500 мм алхам, загварын масштабаар)
  for (let gx = sp / 2; gx < W; gx += sp) for (let gy = 0.9; gy < 12.6; gy += sp) { const px = gx * kx, py = Y(gy);
    c.fillStyle = "rgba(205,208,213,.85)"; c.beginPath(); c.arc(px, py, 7.5, 0, TAU); c.fill(); c.fillStyle = "#3b4048"; c.beginPath(); c.arc(px, py, 4.6, 0, TAU); c.fill(); }
  c.fillStyle = "#f2c230"; c.fillRect(0, Y(0.5), PX, Y(0) - Y(0.5)); c.fillStyle = "#1f2937"; for (let x = -30; x < PX; x += 34) { c.beginPath(); c.moveTo(x, Y(0)); c.lineTo(x + 17, Y(0)); c.lineTo(x + 34, Y(0.5)); c.lineTo(x + 17, Y(0.5)); c.closePath(); c.fill(); }
  const tex = ctex(cv), m = new T.MeshStandardMaterial({ map: tex, roughness: 0.95, metalness: 0 }), side = X.mat("#8e9298", { r: 0.95 });
  const geo = new T.BoxGeometry(W, H, D); geo.translate(0, H / 2, 0);
  const wall = X.add(new T.Mesh(geo, [side, side, side, side, m, side]), 0, y0, z - D / 2); wall.receiveShadow = true;
  X.tag(wall, "Реакцын (strong) хана — бүтээцийн лабораторийн танхим, анкерийн нүх 500 мм алхамтай");
  if (o.crane !== false) { const yb = X.mat("#eab308", { m: 0.35, r: 0.5 }); // гүүрэн кран (танхимын дээд хэсэгт)
    const gx = X.add(X.box(W + 0.6, 0.55, 0.55, yb), 0, 12.2, z + 0.4); X.tag(gx, "Гүүрэн кран 10 т — дээж, тоноглол зөөх"); X.add(X.box(0.9, 0.5, 0.8, X.mat("#374151", { m: 0.4 })), o.cx ?? -6.5, 11.7, z + 0.45); }
  return wall;
}

/* ======================= rc — төмөр бетон дам нуруу (4 цэгийн гулзайлт) ======================= */
const RC = (X) => {
  const p = X.p;
  const B = 150, H = 300, LB = 3000, LS = 2700, AV = 900, COV = 25, DS = 6, ES = 200000, DT2 = 10, FYT = 240;
  const SC = 0.0045, AMP = 4, VCAP = 400, YB = 1.5, OV = (LB - LS) / 2; // 1 мм = 0.0045 дм; хотойлтыг ×4 хүртэл өсгөж харуулна (их хотойлтод зөөлөн хязгаарлана); дам нурууны доод тал y = 1.5
  const STL = { 300: { n: "A300 (A-II)", fu: 1.35, esh: 0.02, esu: 0.14 }, 400: { n: "A400 (A-III)", fu: 1.25, esh: 0.015, esu: 0.1 }, 500: { n: "B500C", fu: 1.15, esh: 0.01, esu: 0.075 } };
  const CLS = { 20: "C20/25", 25: "C25/30", 30: "C30/37", 35: "C35/45", 40: "C40/50" };
  const xm = (xmm) => (xmm - LB / 2) * SC; // дам нурууны зүүн үзүүрээс (мм) → дэлгэцийн x
  /* ---- 3D: ачааллын хүрээ, тулгуур, дам нуруу ---- */
  const steel = X.mat("#4b5563", { m: 0.55, r: 0.4 }), dark = X.mat("#2b3340", { m: 0.5, r: 0.45 }), blue = X.mat("#1e40af", { m: 0.45, r: 0.4 });
  hall(X);
  X.tag(X.add(X.box(15.4, 0.45, 2.3, dark), 0, 0, 0), "Хүчний шал / суурь дам нуруу");
  for (const s of [-1, 1]) {
    X.tag(X.add(X.box(0.5, 6.95, 0.62, blue), s * 7.4, 0.45, 0), "Ачааллын хүрээний багана (HEB 300)");
    X.add(X.box(0.9, 0.12, 1.2, dark), s * 7.4, 0.45, 0);
  }
  const head = X.add(X.box(15.3, 0.65, 0.75, blue), 0, 7.4, 0); X.tag(head, "Ачааллын хүрээний хөндлөвч (урвалын дам нуруу)");
  // тулгуур: зүүн — нугас, баруун — булт
  const xs1 = xm(OV), xs2 = xm(OV + LS);
  for (const [x, roller] of [[xs1, false], [xs2, true]]) {
    X.tag(X.add(X.box(0.62, 0.8, 1.05, steel), x, 0.45, 0), roller ? "Булт (гулсах) тулгуур — хэвтээ шилжилтийг чөлөөлнө" : "Нугасан тулгуур — эргэлтийг чөлөөлнө");
    X.add(X.box(0.55, 0.06, 0.9, dark), x, 1.25, 0);
    const c = X.add(X.cyl(0.085, 0.085, 0.86, "#cbd5e1", { m: 0.85, r: 0.25 }), x, 1.395, -0.43); c.rotation.x = Math.PI / 2;
    if (!roller) { X.add(X.box(0.12, 0.1, 0.86, dark), x - 0.13, 1.31, 0); X.add(X.box(0.12, 0.1, 0.86, dark), x + 0.13, 1.31, 0); }
    X.add(X.box(0.5, 0.02, 0.8, dark), x, YB - 0.02, 0);
  }
  // дам нуруу: 60 хэрчимтэй хайрцаг — хотойлтоор оройнуудыг хөдөлгөнө
  const bw = LB * SC, bh = H * SC, bd = B * SC;
  const cv = document.createElement("canvas"); cv.width = 1536; cv.height = 154; const cc = cv.getContext("2d"), ctexB = ctex(cv);
  const base = document.createElement("canvas"); base.width = 1536; base.height = 154; const bc = base.getContext("2d");
  const conc = X.mat("#a19c93", { r: 0.92 }), faceM = new T.MeshStandardMaterial({ map: ctexB, roughness: 0.9 });
  const bgeo = new T.BoxGeometry(bw, bh, bd, 60, 2, 1); bgeo.translate(0, bh / 2, 0);
  const beam = X.add(new T.Mesh(bgeo, [conc, conc, conc, conc, faceM, faceM]), 0, YB, 0); X.tag(beam, "Төмөр бетон дам нуруу 150×300×3000 мм (цууралтын тор 100 мм)");
  const bpos = bgeo.attributes.position, by0 = Float32Array.from(bpos.array), bst = new Int16Array(bpos.count);
  for (let i = 0; i < bpos.count; i++) bst[i] = clamp(Math.round((by0[i * 3] / SC + LB / 2) / 50), 0, 60);
  // тархаагч дам нуруу (I огтлол), хүчний мэдрэгч, домкрат
  const spr = new T.Group(); X.add(spr);
  spr.add(X.box(5.0, 0.07, 0.7, steel)); const web = X.box(5.0, 0.36, 0.07, steel); web.position.y = 0.07; spr.add(web);
  const fl2 = X.box(5.0, 0.07, 0.7, steel); fl2.position.y = 0.43; spr.add(fl2);
  for (const x of [-2.2, -1.1, 0, 1.1, 2.2]) for (const z of [-0.16, 0.16]) { const st = X.box(0.04, 0.36, 0.28, steel); st.position.set(x, 0.07, z); spr.add(st); } // хавирга
  for (const s of [-1, 1]) { const r = X.cyl(0.07, 0.07, 0.8, "#cbd5e1", { m: 0.85, r: 0.25 }); r.rotation.x = Math.PI / 2; r.position.set(s * AV / 2 * SC, -0.07, -0.4); spr.add(r);
    const pl = X.box(0.42, 0.04, 0.72, dark); pl.position.set(s * AV / 2 * SC, -0.18, 0); spr.add(pl); }
  X.tag(spr, "Тархаагч дам нуруу — P ачааг гуравны нэг цэгт P/2 + P/2 болгон хуваана");
  const cell = X.add(X.cyl(0.24, 0.24, 0.36, "#e5e7eb", { m: 0.6, r: 0.3 }), 0, 0, 0); X.tag(cell, "Хүчний мэдрэгч (load cell) 300 кН");
  const rod = X.add(X.cyl(0.11, 0.11, 1, "#d1d5db", { m: 0.9, r: 0.15 })); X.tag(rod, "Домкратын бүлүүр");
  const jack = X.add(X.cyl(0.34, 0.34, 2.05, "#b91c1c", { m: 0.4, r: 0.35 }), 0, 5.35, 0); X.tag(jack, "Гидравлик домкрат 300 кН (шилжилтийн удирдлага)");
  X.add(X.cyl(0.42, 0.42, 0.14, dark), 0, 7.26, 0);
  // LVDT — дунд цэгт, дам нурууны доор
  X.add(X.box(0.34, 0.16, 0.34, "#111827"), 0, 0.45, 0); X.add(X.cyl(0.03, 0.03, 0.42, "#9ca3af", { m: 0.8 }), 0, 0.61, 0);
  const lvdt = X.add(X.cyl(0.075, 0.075, 0.42, "#f59e0b", { m: 0.4, r: 0.35 }), 0, 0.9, 0); X.tag(lvdt, "LVDT ±50 мм — дунд цэгийн хотойлт");
  const probe = X.add(X.cyl(0.022, 0.022, 1, "#e5e7eb", { m: 0.9 }));
  // насос, өгөгдөл цуглуулагч
  const pump = X.device({ w: 1.5, h: 1.0, d: 1.0, color: "#1f2937", screen: false, label: "", knobs: [[-0.45, 0.42, "#dc2626"]] }); X.add(pump.g, -6.85, 0, 2.6); X.tag(pump.g, "Гидравлик насосны станц (70 МПа)");
  const gauge = X.cyl(0.22, 0.22, 0.05, "#f8fafc", { r: 0.3 }); gauge.rotation.x = Math.PI / 2; gauge.position.set(0.3, 0.6, 0.5); pump.g.add(gauge);
  const needle = X.box(0.02, 0.17, 0.01, "#dc2626"); needle.position.set(0.3, 0.53, 0.53); pump.g.add(needle);
  const motor = X.cyl(0.24, 0.24, 0.85, "#374151", { m: 0.5 }); motor.rotation.z = Math.PI / 2; motor.position.set(0.42, 1.24, 0); pump.g.add(motor);
  // өндөр даралтын шланг: насос (урд зүүн) → хүчний шал → хүрээний зүүн багана дагуу → хөндлөвчийн доогуур → домкратын порт (дам нуруутай огтлолцохгүй)
  X.add(X.tube([[-6.35, 0.88, 2.08], [-6.45, 0.62, 1.7], [-6.7, 0.5, 1.25], [-6.95, 0.5, 0.82], [-7.06, 0.95, 0.46], [-7.08, 3.2, 0.42], [-7.08, 6.5, 0.42], [-6.8, 7.1, 0.5], [-3.6, 7.14, 0.56], [-1.0, 7.1, 0.52], [-0.5, 6.96, 0.32], [-0.3, 6.86, 0.16]], 0.045, "#111827", { seg: 120 }));
  X.add(X.box(0.14, 2.65, 0.14, "#64748b", { m: 0.5 }), 4.8, 0, -2.55);
  const log = X.device({ w: 2.3, h: 1.35, d: 0.7, color: "#e5e7eb", screen: { w: 1.9, h: 0.8, y: 0.8, bg: "#06140d", px: 360 }, label: "DAQ" }); X.add(log.g, 4.8, 2.65, -2.55, -0.2); X.tag(log.g, "Өгөгдөл цуглуулагч: хүч, LVDT, тензометр");
  // LVDT-ийн кабель: хүчний шал → тавцан → өгөгдөл цуглуулагчийн тулгуур
  X.add(X.tube([[0.17, 0.53, 0.02], [0.7, 0.47, -0.35], [3.4, 0.47, -0.9], [4.25, 0.47, -1.08], [4.5, 0.28, -1.26], [4.62, 0.05, -1.75], [4.68, 0.05, -2.3], [4.7, 0.5, -2.44], [4.7, 2.2, -2.44], [4.62, 2.72, -2.24]], 0.02, "#1f2937", { seg: 90 }));
  const lbP = X.label("", [0, 9.0, 0], { cls: "big" });
  X.label("Гидравлик домкрат", [1.15, 6.6, 0.3]); X.label("Тархаагч дам нуруу", [-4.3, 3.35, 0.4]); X.label("LVDT", [0.62, 0.95, 0.2]);
  X.label("Нугасан тулгуур", [xs1, 0.95, 0.7]); X.label("Булт тулгуур", [xs2, 0.95, 0.7]); X.label("Насосны станц", [-6.85, 1.85, 2.6]);
  const lbA = X.label("P/2", [-AV / 2 * SC, 3.9, 0.3], { cls: "hot" }), lbB = X.label("P/2", [AV / 2 * SC, 3.9, 0.3], { cls: "hot" });
  const lbS = X.label("", [3.6, 4.75, 0.4]);

  /* ---- огтлолын шинжилгээ ---- */
  let S = null, HD = null, F = null, path = null, seed = seed0(), dirty = true, run = false, dNow = 0, kp = 0, Pmax = 0, ev = {}, modes = new Set(), cracks = [], cvDirty = true, tcv = 0, lastPlot = -1, state = null, tested = 0, Vtest = 0, shR = null;
  function sect() {
    const fck = +p.fc, fcm = fck + 8, fctm = 0.3 * Math.pow(fck, 2 / 3), Ec = 22000 * Math.pow(fcm / 10, 0.3);
    const ec1 = Math.min(0.0028, 0.0007 * Math.pow(fcm, 0.31)), ecu = 0.0035, kk = 1.05 * Ec * ec1 / fcm, ecr = fctm / Ec;
    const fy = +p.fy, st = STL[fy] || STL[400], fu = fy * st.fu, ey = fy / ES;
    const nb = +p.nb, db = +p.db, As = nb * Math.PI * db * db / 4, As2 = 2 * Math.PI * DT2 * DT2 / 4;
    const clear = B - 2 * COV - 2 * DS, need = nb * db + (nb - 1) * Math.max(21, db), two = need > clear; // EN 1992 8.2: цэвэр зай ≥ max(φ, d_g + 5, 20) мм
    const d = H - COV - DS - db / 2 - (two ? (db + 25) / 2 : 0), d2 = COV + DS + DT2 / 2;
    const s = +p.s, stir = s < 400, Av = 2 * Math.PI * DS * DS / 4;
    return { fck, fcm, fctm, Ec, ec1, ecu, kk, ecr, fy, fu, ey, esh: st.esh, esu: st.esu, st, nb, db, As, As2, two, d, d2, s, stir, Av };
  }
  function hand(S) {
    const { fck, fctm, Ec, fy, As, As2, d, d2 } = S, n = ES / Ec;
    const At = B * H + (n - 1) * (As + As2), yc = (B * H * H / 2 + (n - 1) * (As * d + As2 * d2)) / At;
    const Iut = B * H ** 3 / 12 + B * H * (H / 2 - yc) ** 2 + (n - 1) * (As * (d - yc) ** 2 + As2 * (yc - d2) ** 2);
    const Mcr = fctm * Iut / (H - yc) / 1e6;
    const qa = B / 2, qb = (n - 1) * As2 + n * As, qc = -((n - 1) * As2 * d2 + n * As * d), x = (-qb + Math.sqrt(qb * qb - 4 * qa * qc)) / (2 * qa);
    const Icr = B * x ** 3 / 3 + (n - 1) * As2 * (x - d2) ** 2 + n * As * (d - x) ** 2;
    const My = fy * Icr / (n * (d - x)) / 1e6;
    const b1 = clamp(0.85 - 0.05 * (fck - 28) / 7, 0.65, 0.85);
    let a = As * fy / (0.85 * fck * B), c = a / b1, et = 0.003 * (d - c) / c, fs = fy;
    if (et < fy / ES) { const A2 = 0.85 * fck * B * b1, B2 = As * ES * 0.003, C2 = -As * ES * 0.003 * d; c = (-B2 + Math.sqrt(B2 * B2 - 4 * A2 * C2)) / (2 * A2); a = b1 * c; et = 0.003 * (d - c) / c; fs = ES * et; }
    const Mn = As * fs * (d - a / 2) / 1e6, ety = fy / ES, phi = et >= 0.005 ? 0.9 : et <= ety ? 0.65 : 0.65 + 0.25 * (et - ety) / (0.005 - ety);
    const rho = As / (B * d), rmin = Math.max(0.25 * Math.sqrt(fck) / fy, 1.4 / fy), rb = 0.85 * b1 * fck / fy * 600 / (600 + fy), rmax = 0.85 * b1 * fck / fy * 0.003 / 0.007;
    const Vc = 0.17 * Math.sqrt(fck) * B * d / 1000, Vs = S.stir ? S.Av * FYT * d / S.s / 1000 : 0, Vsm = 0.66 * Math.sqrt(fck) * B * d / 1000, Vn = Vc + Math.min(Vs, Vsm);
    const k2 = 2 / (AV / 1000);
    return { n, Iut, yc, Mcr, x, Icr, My, b1, a, c, et, fs, Mn, phi, rho, rmin, rb, rmax, Vc, Vs, Vn, Pcr: k2 * Mcr, Py: k2 * My, Pn: k2 * Mn, Pv: 2 * Vn };
  }
  // Фибер огтлол: бетон — EN 1992-1-1 3.1.5 (Саргин), суналтад f_ctm хүртэл шугаман; ган — уян-хуванцар + бэхжилт
  function fiber(S) {
    const NL = 60, dy = H / NL, Ac = B * dy;
    const sarg = (e) => { const q = e / S.ec1; return Math.max(0, S.fcm * (S.kk * q - q * q) / (1 + (S.kk - 2) * q)); };
    const s0 = sarg(S.ecu), e9 = 1.8 * S.ecu;
    const sc = (e) => e >= 0 ? (e <= S.ecu ? sarg(e) : e < e9 ? s0 * (e9 - e) / (e9 - S.ecu) : 0) : (-e <= S.ecr ? S.Ec * e : 0);
    const ss = (e) => { const a = Math.abs(e); let s; if (a <= S.ey) s = ES * a; else if (a <= S.esh) s = S.fy; else if (a <= S.esu) { const r = (S.esu - a) / (S.esu - S.esh); s = S.fu - (S.fu - S.fy) * r * r; } else s = 0; return e < 0 ? -s : s; };
    const out = { M: 0 };
    const force = (phi, c, o) => { let N = 0, M = 0; for (let k = 0; k < NL; k++) { const y = (k + 0.5) * dy, f = sc(phi * (c - y)) * Ac; N += f; M += f * (H / 2 - y); }
      const f2 = ss(phi * (c - S.d2)) * S.As2, f1 = ss(phi * (c - S.d)) * S.As; N += f1 + f2; if (o) o.M = M + f2 * (H / 2 - S.d2) + f1 * (H / 2 - S.d); return N; };
    const R = { phi: [], M: [], c: [], et: [], es: [] };
    let phi = 3e-8, Mx = 0, iPk = 0, iCr = -1, iY = -1, iU = -1, iF = -1;
    for (let k = 0; k < 420; k++) {
      let lo = 0.01, hi = H * 1.25;
      for (let it = 0; it < 46; it++) { const mid = (lo + hi) / 2; if (force(phi, mid) > 0) hi = mid; else lo = mid; }
      const c = (lo + hi) / 2; force(phi, c, out); const M = out.M / 1e6, et = phi * c, es = phi * (S.d - c);
      R.phi.push(phi); R.M.push(M); R.c.push(c); R.et.push(et); R.es.push(es); const i = R.M.length - 1;
      if (iCr < 0 && phi * (H - c) > S.ecr) iCr = i;
      if (iY < 0 && es >= S.ey) iY = i;
      if (iU < 0 && et >= S.ecu) iU = i;
      if (iF < 0 && es > S.esu) iF = i;
      if (M > Mx) { Mx = M; iPk = i; }
      if (et > 1.6 * S.ecu || iF >= 0 || (i > iPk + 3 && M < 0.7 * Mx && et > S.ecu)) break;
      phi *= 1.04;
    }
    // ачаалах салааны (монотон) бүрхүүл — урвуу хайлтад
    const eP = [0], eM = [0], eC = [R.c[0]], eS = [0];
    for (let i = 0; i <= iPk; i++) if (R.M[i] > eM[eM.length - 1] + 1e-9) { eP.push(R.phi[i]); eM.push(R.M[i]); eC.push(R.c[i]); eS.push(R.es[i]); }
    return { R, iCr: iCr < 0 ? 1 : iCr, iY, iU, iF, iPk, Mx, eP, eM, eC, eS, Mcr: iCr > 0 ? Math.max(...R.M.slice(0, iCr)) : R.M[0] };
  }
  function envAt(arr, M) { const eM = F.eM, n = eM.length; if (M <= 0) return arr === F.eC ? arr[0] : 0; if (M >= eM[n - 1]) return arr[n - 1];
    let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (eM[m] > M) hi = m; else lo = m; } const f = (M - eM[lo]) / (eM[hi] - eM[lo] || 1); return lerp(arr[lo], arr[hi], f); }
  const phiAt = (M, Mm) => M >= Mm - 1e-9 ? envAt(F.eP, M) : Math.max(0, envAt(F.eP, Mm) - (Mm - M) * 1e6 / (S.Ec * HD.Icr));
  function deflAt(P, Pm, phic) { // дунд цэгийн хотойлт (мм) = ∫ φ·m̄ dx, m̄ — дунд цэгт нэгж хүчний момент
    const hs = LS / 2, n = 24, hx = AV / n; let s = 0;
    for (let k = 0; k <= n; k++) { const x = k * hx, w = k === 0 || k === n ? 1 : k % 2 ? 4 : 2; s += w * phiAt(P / 2 * x / 1000, Pm / 2 * x / 1000) * x; }
    return s * hx / 3 + phic * (hs * hs - AV * AV) / 2;
  }
  function rebuild() {
    S = sect(); HD = hand(S); F = fiber(S); run = false; X.act("load", { on: false, n: "Ачаалах" });
    const r = rng(seed);
    const k2 = 2 / (AV / 1000);
    // бодит (дундаж) зүсэлтийн даац: бетон — Зсуттийн эмпирик томьёо v_c = 2.17(f_cm·ρ·d/a)^⅓ (a/d > 2.5), хомут f_ym ≈ 1.1 f_yk
    const rho = S.As / (B * S.d), Vc = 2.17 * Math.cbrt(S.fcm * rho * S.d / AV) * B * S.d / 1000 * (0.93 + 0.14 * r()), Vs = S.stir ? S.Av * FYT * 1.1 * S.d / S.s / 1000 * (S.s > S.d ? 0.5 : 1) : 0;
    Vtest = Vc + Vs; shR = { Vc, Vs }; const Psh = 2 * Vtest;
    const P = [0], D = [0], PH = [0], E = [0], ET = [0], C = [F.R.c[0]];
    let Pm = 0, mode = "", iFail = -1;
    // эцсийн төлөв: дээд ирмэгийн бетон ε_cu-д хүрэх (EN 1992 / ACI-ийн тодорхойлолт) эсвэл арматур тасрах — цаашхи фибер цэгийг ашиглахгүй
    const frac = F.iF > 0 && (F.iU < 0 || F.iF <= F.iU), iEnd = frac ? F.iF - 1 : F.iU >= 0 ? F.iU : F.R.M.length - 1;
    for (let i = 0; i <= iEnd; i++) {
      const Pi = k2 * F.R.M[i]; Pm = Math.max(Pm, Pi); const di = Math.max(deflAt(Pi, Pm, F.R.phi[i]), D[D.length - 1] + 1e-4);
      if (Pi >= Psh && !mode) { const f = (Psh - P[P.length - 1]) / (Pi - P[P.length - 1] || 1); P.push(Psh); D.push(lerp(D[D.length - 1], di, f)); PH.push(lerp(PH[PH.length - 1], F.R.phi[i], f)); E.push(lerp(E[E.length - 1], F.R.es[i], f)); ET.push(lerp(ET[ET.length - 1], F.R.et[i], f)); C.push(F.R.c[i]); mode = "shear"; iFail = P.length - 1; break; }
      P.push(Pi); D.push(di); PH.push(F.R.phi[i]); E.push(F.R.es[i]); ET.push(F.R.et[i]); C.push(F.R.c[i]);
    }
    if (!mode) { mode = frac ? "frac" : (F.iY < 0 || F.iY > iEnd || (F.iU >= 0 && F.iU < F.iY)) ? "over" : "duct"; iFail = P.length - 1; }
    // эвдрэлийн дараах ачааны уналт (шилжилтийн удирдлага)
    const n0 = P.length - 1, Pl = P[n0], Dl = D[n0], Fl = PH[n0], sh = mode === "shear";
    const drop = sh ? [[1.2, 0.42], [3.5, 0.3], [7, 0.22]] : mode === "over" ? [[1.5, 0.55], [4, 0.35]] : [[2.5, 0.6], [6, 0.35]];
    for (const [dd, ff] of drop) { P.push(Pl * ff); D.push(Dl + dd); PH.push(Fl * (1 + dd * (sh ? 0.02 : 0.08))); E.push(E[n0] * (mode === "duct" || mode === "frac" ? 1.05 : 1)); ET.push(sh ? ET[n0] : Math.max(ET[n0], S.ecu) * (1 + dd * 0.1)); C.push(C[n0]); }
    let iPk = 0; for (let i = 0; i < P.length; i++) if (P[i] > P[iPk]) iPk = i;
    path = { P, D, PH, E, ET, C, mode, iFail, iPk, iCr: F.iCr + 1, iY: F.iY >= 0 && F.iY + 1 <= iFail ? F.iY + 1 : -1, iU: F.iU >= 0 && F.iU + 1 <= iFail ? F.iU + 1 : -1, Psh };
    // цууралтын байрлал: s_rm ≈ s_r,max/1.7 (EN 1992-1-1 7.3.4)
    const rpe = S.As / (B * Math.min(2.5 * (H - S.d), H / 2)), srmax = 3.4 * (COV + DS) + 0.425 * 0.8 * 0.5 * S.db / rpe, srm = clamp(srmax / 1.7, 70, 230);
    cracks = []; for (let x = srm * (0.35 + 0.4 * r()); x < LS - 20; x += srm * (0.78 + 0.44 * r())) { const j = new Float32Array(10); for (let q = 0; q < 10; q++) j[q] = gss(r) * 3.2; cracks.push({ x, k: 1 + 0.12 * Math.abs(gss(r)), j, on: false }); }
    const shc = []; for (const side of [0, 1]) for (let q = 0; q < 3; q++) { const j = new Float32Array(10); for (let i = 0; i < 10; i++) j[i] = gss(r) * 3; const f = 0.22 + q * 0.25 + 0.06 * r(); shc.push({ side, f, k: 0.55 + 0.14 * q + 0.05 * r(), j }); }
    state = { srm, shc, crushA: 0, crit: null };
    dNow = 0; kp = 0; Pmax = 0; ev = {}; lastPlot = -1; dirty = false; cvDirty = true;
    paintBase(); chartSetup(); upd(); drawCracks();
  }
  /* ---- канвас: бетоны гадаргуу, 100 мм тор, цууралт ---- */
  const KX = 1536 / LB, KY = 154 / H;
  function paintBase() {
    const r = rng(seed ^ 0x5bd1e995); bc.fillStyle = "#aba69c"; bc.fillRect(0, 0, 1536, 154);
    for (let i = 0; i < 2600; i++) { const v = 150 + Math.floor(r() * 50); bc.fillStyle = `rgba(${v},${v - 4},${v - 12},${0.25 + r() * 0.35})`; bc.fillRect(r() * 1536, r() * 154, 1 + r() * 3, 1 + r() * 2); }
    for (let i = 0; i < 160; i++) { bc.fillStyle = "rgba(80,76,68,.4)"; bc.beginPath(); bc.arc(r() * 1536, r() * 154, 0.6 + r() * 1.3, 0, TAU); bc.fill(); }
    bc.strokeStyle = "rgba(37,45,61,.42)"; bc.lineWidth = 1; for (let x = 0; x <= LB; x += 100) { bc.beginPath(); bc.moveTo(x * KX, 0); bc.lineTo(x * KX, 154); bc.stroke(); }
    for (let y = 0; y <= H; y += 100) { bc.beginPath(); bc.moveTo(0, y * KY); bc.lineTo(1536, y * KY); bc.stroke(); }
    bc.fillStyle = "#b91c1c"; for (const x of [OV, OV + AV, OV + LS - AV, OV + LS]) bc.fillRect(x * KX - 1, x === OV || x === OV + LS ? 146 : 0, 2, 8);
    bc.font = "700 11px " + FN; bc.fillStyle = "rgba(30,41,59,.75)"; bc.textBaseline = "top"; bc.fillText(`${CLS[p.fc] || "C?"} · ${S.nb}Ø${S.db} ${STL[S.fy].n} · хомут Ø6/${S.stir ? S.s : "—"}`, 10, 4);
  }
  function crackPath(c, x0, y0, len, dir, slope) { // доороос дээш: эхний 35 % босоо, дараа нь ташуу (зүсэлт-гулзайлт)
    cc.beginPath(); cc.moveTo(x0 * KX, y0 * KY);
    for (let q = 1; q <= 9; q++) { const f = q / 9, yy = y0 - len * f, xx = x0 + (f > 0.35 ? (f - 0.35) * len * slope * dir : 0) + c.j[q]; cc.lineTo(xx * KX, yy * KY); }
    cc.stroke();
  }
  function drawCracks() {
    cvDirty = false; cc.drawImage(base, 0, 0);
    if (!state || !path) { ctexB.needsUpdate = true; return; }
    const P = curP(), Pm = Pmax, k2 = AV / 1000 / 2, broken = kp >= path.iFail && path.iFail > 0;
    cc.strokeStyle = "#1f2937"; cc.lineCap = "round"; cc.lineJoin = "round";
    for (const c of cracks) {
      const ma = Math.min(c.x, LS - c.x, AV), Mm = Pm / 2 * ma / 1000, Mn = P / 2 * ma / 1000;
      if (Mm < F.Mcr * c.k) continue;
      const cN = envAt(F.eC, Mm), len = clamp((H - cN) * 0.96, 25, H - 22);
      const inConst = ma >= AV - 1, es = inConst && kp > path.iPk ? path.E[kp] : envAt(F.eS, Math.max(Mn, Mm * 0.25));
      const w = clamp(state.srm * Math.max(0, es) * 0.6, 0, 3), lw = clamp(0.6 + w * 7, 0.6, 6.5);
      cc.lineWidth = lw; const dir = c.x < LS / 2 ? 1 : -1, slope = inConst ? 0.04 : clamp(0.7 * (1 - ma / AV) + 0.35, 0.1, 1.0);
      crackPath(c, c.x + OV, H, len, dir, slope);
    }
    // ташуу (зүсэлтийн) цууралт: V > (0.55..0.85)·V_c,бодит
    const V = Pm / 2;
    for (const s of state.shc) { if (V < s.k * shR.Vc) continue; const x0 = s.side ? OV + LS - s.f * AV : OV + s.f * AV, dir = s.side ? -1 : 1;
      cc.lineWidth = clamp(0.7 + (V / shR.Vc - s.k) * 3, 0.7, 3.5); cc.beginPath(); cc.moveTo(x0 * KX, (H - 40) * KY);
      for (let q = 1; q <= 9; q++) { const f = q / 9; cc.lineTo((x0 + dir * f * 190 + s.j[q]) * KX, (H - 40 - f * 170) * KY); } cc.stroke(); }
    if (path.mode === "shear" && broken) { // гол ташуу цууралт: тулгуураас ачааны цэг рүү
      cc.lineWidth = 7; cc.strokeStyle = "#111827";
      for (const side of [0]) { const xa = OV + 90, xb = OV + AV - 30; cc.beginPath(); cc.moveTo(xa * KX, (H - 4) * KY); for (let q = 1; q <= 12; q++) { const f = q / 12; cc.lineTo((lerp(xa, xb, f) + Math.sin(q * 2.1) * 9) * KX, (H - 4 - f * (H - 28)) * KY); } cc.stroke();
        cc.lineWidth = 2; cc.strokeStyle = "rgba(17,24,39,.8)"; cc.beginPath(); cc.moveTo(xb * KX, 24 * KY); cc.lineTo((xb + 160) * KX, 12 * KY); cc.stroke(); cc.beginPath(); cc.moveTo(xa * KX, (H - 4) * KY); cc.lineTo((xa - 70) * KX, (H - 18) * KY); cc.stroke(); } }
    const et = path.ET[kp] || 0;
    if (et >= S.ecu * 0.98 && path.mode !== "shear") { // бетоны няцралт: дээд бүсэд хальс цуулрал
      const r = rng(seed + 77), a = clamp((et - S.ecu) / S.ecu, 0, 1) * 0.8 + 0.25, xc = OV + LS / 2, half = AV * 0.32 * a + 60;
      cc.fillStyle = "rgba(110,104,96,.9)"; cc.beginPath(); cc.moveTo((xc - half) * KX, 0);
      for (let q = 0; q <= 16; q++) { const f = q / 16; cc.lineTo((xc - half + 2 * half * f) * KX, (12 + 38 * a * Math.sin(Math.PI * f) * (0.7 + 0.5 * r())) * KY); }
      cc.lineTo((xc + half) * KX, 0); cc.closePath(); cc.fill();
      cc.fillStyle = "rgba(70,66,60,.85)"; for (let q = 0; q < 14; q++) { cc.beginPath(); cc.arc((xc - half + r() * 2 * half) * KX, (4 + r() * 30 * a) * KY, 1 + r() * 3, 0, TAU); cc.fill(); }
      if (a > 0.6) { cc.strokeStyle = "#7f1d1d"; cc.lineWidth = 2.5; cc.beginPath(); cc.moveTo((xc - half * 0.6) * KX, S.d2 * KY); cc.lineTo((xc + half * 0.6) * KX, S.d2 * KY); cc.stroke(); } // ил гарсан дээд арматур
    }
    ctexB.needsUpdate = true;
  }
  /* ---- одоогийн төлөв, график ---- */
  const curP = () => { if (!path) return 0; const { P, D } = path, k = kp; if (k >= P.length - 1) return P[P.length - 1]; const f = clamp((dNow - D[k]) / (D[k + 1] - D[k] || 1), 0, 1); return lerp(P[k], P[k + 1], f); };
  const curF = (arr) => { const { D } = path, k = kp; if (k >= arr.length - 1) return arr[arr.length - 1]; const f = clamp((dNow - D[k]) / (D[k + 1] - D[k] || 1), 0, 1); return lerp(arr[k], arr[k + 1], f); };
  const wst = new Float64Array(61), phs = new Float64Array(61);
  function shape(P, phic, dmid) { // хотойлтын хэлбэр (61 цэг, 50 мм алхам) — дунд цэгийн утгыг dmid болгож масштаблана
    const Pm = Math.max(Pmax, P);
    for (let j = 3; j <= 57; j++) { const x = (j - 3) * 50, ma = Math.min(x, LS - x); phs[j] = ma >= AV ? phic : phiAt(P / 2 * ma / 1000, Pm / 2 * ma / 1000); }
    let th = 0, w = 0; wst[3] = 0; for (let j = 4; j <= 57; j++) { th += (phs[j - 1] + phs[j]) / 2 * 50; w += th * 50; wst[j] = w; }
    const w57 = wst[57]; for (let j = 3; j <= 57; j++) wst[j] = -(wst[j] - w57 * (j - 3) / 54);
    const mid = wst[30] || 1e-12, s = Math.abs(mid) > 1e-12 ? dmid / mid : 0; for (let j = 3; j <= 57; j++) wst[j] *= s;
    const sl = wst[4] - wst[3], sr = wst[57] - wst[56]; for (let j = 0; j < 3; j++) wst[j] = wst[3] - sl * (3 - j); for (let j = 58; j <= 60; j++) wst[j] = wst[57] + sr * (j - 57);
  }
  let ampE = AMP;
  function place(P, phic, d) {
    shape(P, phic, d); ampE = AMP / (1 + AMP * Math.abs(d) / VCAP); const ks = SC * ampE;
    const a = bpos.array; for (let i = 0; i < bpos.count; i++) a[i * 3 + 1] = by0[i * 3 + 1] - wst[bst[i]] * ks;
    bpos.needsUpdate = true; bgeo.computeVertexNormals();
    const wl = wst[21] * ks, ym = wst[30] * ks, top = YB + bh;
    spr.position.set(0, top + 0.18 - wl, 0); cell.position.set(0, top + 0.68 - wl, 0);
    seg(rod, 0, top + 1.04 - wl, 0, 0, 5.45, 0);
    probe.position.set(0, 1.32, 0); probe.scale.y = Math.max(0.02, YB - ym - 1.32 - 0.002);
    lbA.pos[1] = lbB.pos[1] = top + 0.95 - wl;
  }
  function chartSetup() {
    const k2 = 2 / (AV / 1000), md = p.ch === "mphi", pmx = Math.max(...path.P), u = md ? 1 / k2 : 1;
    // онолын шугам ачааны мужаас хэт хол (жишээ нь хэт арматурласан үеийн P_y) бол графикийг шахахгүйн тулд харуулахгүй
    const ln = [[HD.Pcr, md ? "M_cr" : "P_cr", "#16a34a"], [HD.Py, md ? "M_y" : "P_y", "#f59e0b"], [Math.min(HD.Pn, HD.Pv), (md ? "M" : "P") + (HD.Pn <= HD.Pv ? "_n (Уитни)" : "_v (зүсэлт, ACI)"), "#e11d48"]].filter((q) => q[0] <= 1.25 * pmx).map(([v, n, c]) => ({ y: v * u, n, c }));
    if (md) X.chartCfg({ x: "Муруйлт φ, рад/км", y: "M, кН·м", type: "line", series: [{ n: "Онол (фибер шинжилгээ)", c: "#94a3b8" }, { n: "Туршилт", c: "#2563eb" }], lines: ln, xr: undefined, yr: undefined });
    else X.chartCfg({ x: "Дунд цэгийн хотойлт δ, мм", y: "P, кН", type: "line", series: [{ n: "Онол (фибер шинжилгээ)", c: "#94a3b8" }, { n: "Туршилт (LVDT)", c: "#2563eb" }], lines: ln });
    const th = [], ms = [];
    for (let i = 0; i < path.P.length; i++) th.push(md ? [+(path.PH[i] * 1e6).toFixed(3), +(path.P[i] / k2).toFixed(3)] : [+path.D[i].toFixed(3), +path.P[i].toFixed(2)]);
    X.plotSet(0, th.length > 590 ? th.filter((_, i) => i % 2 === 0) : th);
    for (const q of meas) ms.push(md ? [q[2], q[3]] : [q[0], q[1]]); X.plotSet(1, ms);
  }
  const meas = []; // [δ, P, φ (рад/км), M] — хэмжилт
  function stage() {
    if (!path) return "—"; const k = kp;
    if (path.iFail > 0 && k >= path.iFail) return failTxt();
    if (path.iY > 0 && k >= path.iY) return "арматур урссан";
    if (k >= path.iCr && Pmax > HD.Pcr * 0.6) return "цуурсан (уян харимхай)";
    return "цуураагүй";
  }
  const failTxt = () => ({ shear: "ЗҮСЭЛТЭЭР ЭВДЭРСЭН", over: "БЕТОН НЯЦАРСАН (хэврэг)", frac: "АРМАТУР ТАСАРСАН", duct: "БЕТОН НЯЦАРСАН (уян налархай)" })[path.mode];
  function addRow(name) { const P = curP(), M = P * AV / 2000, es = curF(path.E), w = maxW(); X.row([name, +P.toFixed(1), +dNow.toFixed(2), +M.toFixed(2), +w.toFixed(2), +(es * 1000).toFixed(2), stage()]); }
  // addRowAt — үе шатын мөрийг тухайн онцлох цэгийн (цууралт, урсалт, P_max, эвдрэл) яг утгаар бичнэ (хэмжилтийн шуугиантай)
  function addRowAt(name, i, st) { const P = path.P[i] + X.noise(0.08), es = path.E[i], w = P >= k2c() * F.Mcr * 0.999 ? clamp(state.srm * Math.max(0, es) * 0.6, 0, 5) : 0;
    X.row([name, +P.toFixed(1), +(path.D[i] + X.noise(0.005)).toFixed(2), +(P * AV / 2000).toFixed(2), +w.toFixed(2), +(es * 1000).toFixed(2), st]); }
  const k2c = () => 2 / (AV / 1000);
  function maxW() { if (!path || Pmax < F.Mcr * k2c()) return 0;
    if (path.mode === "shear" && kp >= path.iFail) return clamp(0.8 + (dNow - path.D[path.iFail]) * 0.9, 0.8, 6); // гол ташуу цууралтын нээгдэлт
    const es = kp > path.iPk ? path.E[kp] : envAt(F.eS, curP() * AV / 2000); return clamp(state.srm * Math.max(0, es) * 0.6, 0, 5); }
  function upd() {
    if (!path) return;
    const { D } = path; while (kp < D.length - 2 && dNow >= D[kp + 1]) kp++; while (kp > 0 && dNow < D[kp]) kp--;
    const P = curP(), phic = curF(path.PH); Pmax = Math.max(Pmax, P);
    place(P, phic, dNow);
    const M = P * AV / 2000, es = curF(path.E);
    if (!ev.cr && kp >= path.iCr && Pmax > 0.3) { ev.cr = 1; addRowAt("1-р цууралт", Math.max(1, path.iCr - 1), "цуурч эхэлсэн (M ≈ M_cr)"); X.step(1); X.note("Анхны гулзайлтын цууралт гарлаа (M ≈ M_cr)"); }
    if (!ev.y && path.iY > 0 && kp >= path.iY) { ev.y = 1; addRowAt("Арматур урсав", path.iY, "арматур урсав (ε_s = ε_y)"); X.step(2); X.note("Суналтын арматур урсаж эхэллээ (ε_s ≥ ε_y)"); }
    if (!ev.pk && kp >= path.iPk && path.iPk !== path.iFail) { ev.pk = 1; addRowAt("P_max", path.iPk, "хамгийн их ачаа"); }
    if (!ev.f && path.iFail > 0 && kp >= path.iFail) { ev.f = 1; ev.pk = 1; addRowAt(path.iPk === path.iFail ? "P_max = эвдрэл" : "Эвдрэл", path.iFail, failTxt()); X.step(3); modes.add(path.mode); if (modes.size >= 2) X.step(5); tested++; finish(); }
    if (dNow - lastPlot >= Math.max(0.04, D[D.length - 1] / 260) || (run && dNow >= D[D.length - 1] - 1e-9 && lastPlot < dNow)) {
      lastPlot = dNow; const Pm = +(P + X.noise(0.12) + P * X.noise(0.003)).toFixed(2), dm = +(dNow + X.noise(0.008)).toFixed(3);
      const q = [dm, Pm, +(phic * 1e6 * (1 + X.noise(0.01))).toFixed(3), +(Pm * AV / 2000).toFixed(3)]; meas.push(q); if (meas.length > 590) meas.splice(0, meas.length - 590);
      X.plot(1, p.ch === "mphi" ? q[2] : q[0], p.ch === "mphi" ? q[3] : q[1]);
    }
    setL(lbP, `P = ${nf(P, 1)} кН · δ = ${dNow.toFixed(2)} мм · M = ${nf(M, 1)} кН·м`);
    setL(lbS, `${stage()} · хотойлт ×${ampE.toFixed(1)}`);
    if (log.scr && (upd.t = (upd.t || 0) + 1) % 4 === 0) log.scr.set([`P   ${nf(P + X.noise(0.05), 2)} кН`, `δ   ${(dNow + X.noise(0.004)).toFixed(3)} мм`, `εs  ${(es * 1000).toFixed(3)} ‰`]);
    cvDirty = true;
  }
  function finish() {
    const Pm = path.P[path.iPk], Mt = Pm * AV / 2000, dy = path.iY > 0 ? path.D[path.iY] : NaN, du = path.D[path.iFail], mu = du / dy;
    const rhoTxt = `ρ = ${nf(HD.rho * 100, 2)} % (ρ<sub>min</sub> = ${nf(HD.rmin * 100, 2)} %, ρ<sub>max</sub> = ${nf(HD.rmax * 100, 2)} %, ρ<sub>b</sub> = ${nf(HD.rb * 100, 2)} %)`;
    const head = { duct: "<b>Уян налархай (суналтын) эвдрэл.</b> Арматур урсаж, их хотойлтын дараа дээд бүсийн бетон ε<sub>c</sub> = 3.5 ‰-д хүрч няцарлаа.",
      frac: "<b>Арматур тасарсан эвдрэл.</b> Арматур хэт бага тул урсаад бэхжилтийн шатанд тасарлаа — ρ < ρ<sub>min</sub> үед гарах аюултай эвдрэл.",
      over: "<b>Хэт арматурласан (хэврэг) эвдрэл.</b> Бетон ε<sub>cu</sub>-д хүрч няцрах үед суналтын арматур урсаагүй — анхааруулгагүй гэнэтийн эвдрэл.",
      shear: "<b>Зүсэлтийн (ташуу суналтын) эвдрэл.</b> Тулгуур–ачааны цэгийн хооронд ташуу цууралт огцом нээгдэж, гулзайлтын даацад хүрэхээс өмнө эвдэрлээ." }[path.mode];
    const cmp = path.mode === "shear" ? `Хэмжсэн V<sub>max</sub> = P/2 = ${nf(Pm / 2, 1)} кН; ACI: V<sub>c</sub> = 0.17√f′<sub>c</sub>·b·d = ${nf(HD.Vc, 1)} кН, V<sub>s</sub> = A<sub>v</sub>f<sub>yt</sub>d/s = ${nf(HD.Vs, 1)} кН, φV<sub>n</sub> = ${nf(0.75 * HD.Vn, 1)} кН. Гулзайлтын даацад шаардагдах V = M<sub>n</sub>/a = ${nf(HD.Mn / (AV / 1000), 1)} кН &gt; V<sub>n</sub> — <b>хомутын алхмыг багасга</b> (s ≤ d/2 = ${nf(S.d / 2, 0)} мм).`
      : `P<sub>max</sub> = ${nf(Pm, 1)} кН → M<sub>max</sub> = P·a/2 = ${nf(Mt, 1)} кН·м; Уитнигийн блокоор M<sub>n</sub> = A<sub>s</sub>f<sub>s</sub>(d − a/2) = ${nf(HD.Mn, 1)} кН·м (туршилт/онол = ${nf(Mt / HD.Mn, 2)} — ${path.mode === "over" ? "бодит f<sub>cm</sub> = f<sub>ck</sub> + 8 МПа, Уитнигийн тооцоонд ороогүй дээд арматур 2Ø10, ε<sub>cu</sub> = 3.5 ‰ &gt; 3 ‰" : "бодит f<sub>cm</sub> &gt; f<sub>ck</sub>, арматурын бэхжилт"}), φM<sub>n</sub> = ${nf(HD.phi * HD.Mn, 1)} кН·м (φ = ${nf(HD.phi, 2)}, ε<sub>t</sub> = ${nf(HD.et * 1000, 1)} ‰).`;
    X.result(`${head} ${cmp} ${rhoTxt}. M<sub>cr</sub>: онол ${nf(HD.Mcr, 1)} кН·м, фибер ${nf(F.Mcr, 1)} кН·м.${isFinite(mu) && path.mode !== "shear" ? ` Уян налархай чанар μ = δ<sub>u</sub>/δ<sub>y</sub> = ${nf(du, 1)}/${nf(dy, 1)} = <b>${nf(mu, 1)}</b>.` : ""}${S.two ? " (Арматур нэг эгнээнд багтахгүй тул 2 эгнээгээр — d багассан.)" : ""}`);
    X.note(path.mode === "shear" ? "Ташуу цууралтаар гэнэт эвдэрлээ!" : "Дам нуруу эвдэрлээ", path.mode !== "duct");
  }
  const I = {
    title: "Төмөр бетон дам нурууны гулзайлтын туршилт (4 цэгийн ачаалал)",
    goal: "150×300×3000 мм төмөр бетон дам нурууг гуравны нэг цэгт ачаалж (тархаагч дам нуруу) <b>цууралт → арматурын урсалт → бетоны няцралт</b> гэсэн үе шатыг ажиглах; хэмжсэн P–δ, M–φ муруйг огтлолын шинжилгээ (M<sub>cr</sub>, I<sub>cr</sub>, M<sub>y</sub>, Уитнигийн M<sub>n</sub>) болон ACI 318-ийн шалгалттай (φM<sub>n</sub>, ρ<sub>min</sub>/ρ<sub>max</sub>, V<sub>n</sub>) харьцуулах; эвдрэлийн хэлбэр (уян налархай / хэт арматурласан / зүсэлт) арматурлалтаас хэрхэн хамаарахыг тогтоох.",
    kit: ["Төмөр бетон дам нуруу 150×300×3000 мм, тулгуурын зай L = 2700 мм, хамгаалах үе 25 мм", "Ачааллын хүрээ (HEB), гидравлик домкрат 300 кН, насосны станц", "Хүчний мэдрэгч (load cell) 300 кН, 0.1 кН нарийвчлалтай", "Тархаагч дам нуруу — ачааг a = L/3 = 900 мм-т P/2 + P/2 болгоно", "Нугасан ба булт тулгуур (ган булт Ø40)", "LVDT ±50 мм (дунд цэг), арматур/бетоны тензометр", "Өгөгдөл цуглуулагч, цууралтын өргөн хэмжигч микроскоп (0.02 мм)", "Хомут Ø6 A240, дээд конструкцийн арматур 2Ø10"],
    theory: "<p><b>Ачаалал.</b> 4 цэгийн гулзайлтад дундын L/3 хэсэгт момент тогтмол M = P·a/2 (a = 900 мм), зүсэх хүч V = 0; тулгуурын хэсэгт V = P/2.</p>" +
      "<p><b>1. Цуураагүй үе.</b> Хувиргасан огтлол (n = E<sub>s</sub>/E<sub>c</sub>): I<sub>ut</sub>, M<sub>cr</sub> = f<sub>ctm</sub>·I<sub>ut</sub>/y<sub>t</sub>; f<sub>ctm</sub> = 0.30·f<sub>ck</sub><sup>2/3</sup>, E<sub>cm</sub> = 22(f<sub>cm</sub>/10)<sup>0.3</sup> ГПа (EN 1992-1-1, хүснэгт 3.1).</p>" +
      "<p><b>2. Цуурсан уян харимхай үе.</b> Саармаг тэнхлэг: b·x²/2 + (n−1)A′<sub>s</sub>(x − d′) = n·A<sub>s</sub>(d − x); I<sub>cr</sub> = b·x³/3 + (n−1)A′<sub>s</sub>(x−d′)² + n·A<sub>s</sub>(d−x)². Урсалтын момент M<sub>y</sub> = f<sub>y</sub>·I<sub>cr</sub>/[n(d − x)].</p>" +
      "<p><b>3. Эцсийн үе (Уитнигийн блок, ACI 318).</b> a = A<sub>s</sub>f<sub>y</sub>/(0.85f′<sub>c</sub>b), c = a/β<sub>1</sub>, ε<sub>t</sub> = 0.003(d − c)/c; M<sub>n</sub> = A<sub>s</sub>f<sub>y</sub>(d − a/2). φ = 0.90 (ε<sub>t</sub> ≥ 0.005) … 0.65 (ε<sub>t</sub> ≤ ε<sub>y</sub>). ρ<sub>min</sub> = max(0.25√f′<sub>c</sub>/f<sub>y</sub>; 1.4/f<sub>y</sub>), ρ<sub>max</sub> (ε<sub>t</sub> = 0.004) = 0.85β<sub>1</sub>(f′<sub>c</sub>/f<sub>y</sub>)·3/7, ρ<sub>b</sub> = 0.85β<sub>1</sub>(f′<sub>c</sub>/f<sub>y</sub>)·600/(600 + f<sub>y</sub>).</p>" +
      "<p><b>Зүсэлт.</b> V<sub>n</sub> = V<sub>c</sub> + V<sub>s</sub>, V<sub>c</sub> = 0.17√f′<sub>c</sub>·b·d, V<sub>s</sub> = A<sub>v</sub>f<sub>yt</sub>d/s, s ≤ d/2. V<sub>n</sub> &lt; M<sub>n</sub>/a бол дам нуруу <b>зүсэлтээр</b> (хэврэг) эвдэрнэ.</p>" +
      "<p><b>Симуляц.</b> M–φ муруйг <b>фибер шинжилгээгээр</b> (60 давхарга; бетон — EN 1992 Саргины σ–ε, ε<sub>c1</sub>, ε<sub>cu1</sub> = 3.5 ‰; ган — урсалтын талбай + бэхжилт) муруйлт бүрд саармаг тэнхлэгийг ΣN = 0-ээс олж бодно. Хотойлт δ = ∫φ(x)·m̄(x)dx (хийсвэр ажлын зарчим). Цууралтын дундаж зай s<sub>rm</sub> ≈ s<sub>r,max</sub>/1.7 (EN 1992 7.3.4), өргөн w ≈ s<sub>rm</sub>·0.6ε<sub>s</sub>.</p>",
    safety: "Ачаалах үед хүрээнээс 2 м-ээс ойртохгүй; хамгаалалтын малгай, нүдний шил, хамгаалалттай гутал заавал. Бетон няцрах, арматур тасрахад хэлтэрхий үсэрнэ — эвдрэлийн шатанд хамгаалалтын торыг хаана. Гидравлик шланг, холбоосын бүрэн бүтэн байдлыг шалгаж, даралтыг 70 МПа-аас хэтрүүлэхгүй. Эвдэрсэн дээжийг кран, оосроор буулгана.",
    steps: ["Бетоны анги, арматурын ган, тоо/диаметр, хомутын алхмыг сонгож M<sub>cr</sub>, M<sub>y</sub>, M<sub>n</sub>, V<sub>n</sub>-ийг гараар тооцоол (Онол хэсэг).", "«Ачаалах» — шилжилтийн удирдлагаар ачаалж анхны гулзайлтын цууралтыг (M<sub>cr</sub>) ажигла.", "Арматур урсах (P<sub>y</sub>, δ<sub>y</sub>) үеийг тэмдэглэ; цууралтын өргөн w-г «Бүртгэх»-ээр хүснэгтэд ав.", "Хамгийн их ачаа P<sub>max</sub>, эвдрэлийн хэлбэрийг тодорхойлж M<sub>max</sub>-ийг M<sub>n</sub>, φM<sub>n</sub>-тэй харьцуул.", "M–φ графикаар M<sub>cr</sub>, M<sub>y</sub>, M<sub>u</sub>, уян налархай чанар μ = δ<sub>u</sub>/δ<sub>y</sub>-г үнэл.", "Хомутын алхам (хомутгүй) эсвэл арматурыг (4Ø25) өөрчилж зүсэлтийн / хэт арматурласан эвдрэлийг харьцуул."],
    params: [
      { k: "fc", n: "Бетоны анги", opts: Object.entries(CLS).map(([k, v]) => [+k, `${v} (f_ck = ${k} МПа)`]), v: 25 },
      { k: "fy", n: "Арматурын ган", opts: [[300, "A300 (A-II), f_y = 300 МПа"], [400, "A400 (A-III), f_y = 400 МПа"], [500, "B500C, f_y = 500 МПа"]], v: 400 },
      { k: "nb", n: "Суналтын арматурын тоо", opts: [[2, "2 ширхэг"], [3, "3 ширхэг"], [4, "4 ширхэг"]], v: 3 },
      { k: "db", n: "Арматурын диаметр", opts: [10, 12, 14, 16, 20, 25].map((d) => [d, `Ø${d} мм (A = ${nf(Math.PI * d * d / 4, 0)} мм²)`]), v: 14 },
      { k: "s", n: "Хомутын алхам s (Ø6)", u: "", min: 50, max: 400, step: 10, v: 120, fmt: (v) => v >= 400 ? "хомутгүй" : v + " мм" },
      { k: "rate", n: "Шилжилтийн хурд", opts: [["8", "8 мм/с (хурдасгасан)"], ["4", "4 мм/с"], ["2", "2 мм/с"], ["0.5", "0.5 мм/с (удаан)"]], v: "4" },
      { k: "ch", n: "График", opts: [["pd", "Ачаа – хотойлт (P–δ)"], ["mphi", "Момент – муруйлт (M–φ)"]], v: "pd" },
    ],
    actions: [{ k: "new", n: "Шинэ дээж", icon: "reset" }, { k: "load", n: "Ачаалах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Дунд цэгийн хотойлт δ, мм", y: "P, кН", type: "line", series: [{ n: "Онол (фибер шинжилгээ)", c: "#94a3b8" }, { n: "Туршилт (LVDT)", c: "#2563eb" }] },
    cols: ["Үе шат", "P, кН", "δ, мм", "M, кН·м", "w, мм", "ε_s, ‰", "Төлөв"],
    view: { pos: [4.6, 7.0, 18.4], target: [-0.3, 3.5, 0] },
    reset() { X.clearRows(); X.result(null); meas.length = 0; modes.clear(); seed = seed0(); dirty = true; rebuild(); },
    onParam(k) { if (k === "ch") { chartSetup(); if (path && path.iFail > 0 && kp >= path.iFail) X.step(4); return; } if (k === "rate") return; X.step(0); meas.length = 0; dirty = true; X.result(null); },
    onAction(k) {
      if (dirty) rebuild();
      if (k === "load") { if (path && kp >= path.P.length - 1 && dNow >= path.D[path.D.length - 1] - 1e-9) { X.note("Дээж эвдэрсэн — «Шинэ дээж» дарна уу"); return; } run = !run; X.act("load", { on: run, n: run ? "Зогсоох" : "Ачаалах", icon: run ? "stop" : "play" }); }
      else if (k === "rec") { addRow("Хэмжилт"); if (path && path.iFail > 0 && kp >= path.iFail) X.step(4); }
      else if (k === "new") { seed = seed0(); meas.length = 0; X.result(null); rebuild(); X.note("Шинэ дээж суурилууллаа"); }
    },
    tick(dt) {
      if (dirty) rebuild();
      if (run && path) { const end = path.D[path.D.length - 1]; dNow = Math.min(end, dNow + (+p.rate || 4) * dt); upd(); if (dNow >= end - 1e-9) { run = false; X.act("load", { on: false, n: "Ачаалах", icon: "play" }); } }
      tcv += dt; if (cvDirty && tcv > 0.12) { tcv = 0; drawCracks(); }
    },
    read() { if (!path) return []; const P = curP(); return [["Ачаа P", nf(P, 1), "кН"], ["Хотойлт δ", dNow.toFixed(2), "мм"], ["Момент M = Pa/2", nf(P * AV / 2000, 2), "кН·м"], ["ε_s (арматур)", nf(curF(path.E) * 1000, 2), "‰"], ["ε_c (дээд ирмэг)", nf(curF(path.ET) * 1000, 2), "‰"], ["Цууралтын өргөн w", nf(maxW(), 2), "мм"], ["M_n / φM_n", `${nf(HD.Mn, 1)} / ${nf(HD.phi * HD.Mn, 1)}`, "кН·м"], ["ρ (ρ_min…ρ_max)", `${nf(HD.rho * 100, 2)} (${nf(HD.rmin * 100, 2)}…${nf(HD.rmax * 100, 2)})`, "%"], ["Төлөв", stage()]]; },
    busy: () => run,
    snap: () => ({ seed, d: dNow, run }),
    load(s) { if (!s) return; if (s.seed && s.seed !== seed) { seed = s.seed; rebuild(); } else if (dirty) rebuild(); dNow = clamp(+s.d || 0, 0, path.D[path.D.length - 1]); run = !!s.run; X.act("load", { on: run, n: run ? "Зогсоох" : "Ачаалах" }); kp = 0; Pmax = 0; for (let i = 0; i < path.D.length && path.D[i] <= dNow; i++) Pmax = Math.max(Pmax, path.P[i]); upd(); drawCracks(); },
  };
  return I;
};

/* ======================= frame — хүрээ, тасралтгүй дам нуруу, ферм: хатуулгийн арга ======================= */
// E, f_y — кН/м²; A — м²; I — м⁴; W — м³ (EN 10365 сортамент)
const SEC = {
  ipe200: { n: "IPE 200", A: 28.5e-4, I: 1943e-8, W: 194e-6, h: 0.2, E: 210e6, fy: 235e3, st: 1 },
  ipe300: { n: "IPE 300", A: 53.8e-4, I: 8356e-8, W: 557e-6, h: 0.3, E: 210e6, fy: 235e3, st: 1 },
  ipe400: { n: "IPE 400", A: 84.5e-4, I: 23130e-8, W: 1156e-6, h: 0.4, E: 210e6, fy: 235e3, st: 1 },
  hea200: { n: "HEA 200", A: 53.8e-4, I: 3692e-8, W: 389e-6, h: 0.19, E: 210e6, fy: 235e3, st: 1 },
  hea300: { n: "HEA 300", A: 112.5e-4, I: 18260e-8, W: 1260e-6, h: 0.29, E: 210e6, fy: 235e3, st: 1 },
  rc400: { n: "Т/Б 400×400", A: 0.16, I: 0.4 ** 4 / 12, W: 0.4 ** 3 / 6, h: 0.4, E: 31e6, fy: 0, st: 0 },
  rc500: { n: "Т/Б 300×500", A: 0.15, I: 0.3 * 0.5 ** 3 / 12, W: 0.3 * 0.5 ** 2 / 6, h: 0.5, E: 31e6, fy: 0, st: 0 },
};
const FR = (X) => {
  const p = X.p, NS = 12;
  const PRE = { portal: "Нэг алгасалтай хүрээ (6 × 4 м)", two: "2 давхар, 2 алгасалтай хүрээ (2×6 м, 3.6 м)", cont: "3 алгасалтай тасралтгүй дам нуруу (3×6 м)", truss: "Уоррен фермийн гүүр (24 м, H = 3.5 м)" };
  const LOADN = { udl: "жигд тархсан q", point: "цэгэн P", wind: "хажуугийн H", combo: "q + H" };
  function model() {
    const k = p.pre, cs = SEC[p.cs] || SEC.hea300, bs = SEC[p.bs] || SEC.ipe300, bt = p.base === "pin" ? "pin" : "fix";
    const N = [], E = [], sup = [], pt = [], wind = []; let main = [], Lx, Ly, y0;
    const col = (i, j) => E.push({ i, j, t: "f", sec: cs, role: "c" }), bm = (i, j) => E.push({ i, j, t: "f", sec: bs, role: "b", q: true });
    if (k === "two") {
      for (const y of [0, 3.6, 7.2]) for (const x of [0, 6, 12]) N.push([x, y]);
      N.push([3, 3.6], [9, 3.6], [3, 7.2], [9, 7.2]);
      for (let c = 0; c < 3; c++) { col(c, c + 3); col(c + 3, c + 6); }
      bm(3, 9); bm(9, 4); bm(4, 10); bm(10, 5); bm(6, 11); bm(11, 7); bm(7, 12); bm(12, 8);
      sup.push([0, bt], [1, bt], [2, bt]); pt.push(9, 10, 11, 12); wind.push([3, 1], [6, 1]); main = [6, 7, 8, 9]; Lx = 12; Ly = 7.2; y0 = 0.75;
    } else if (k === "cont") {
      for (let i = 0; i <= 6; i++) N.push([i * 3, 0]);
      for (let i = 0; i < 6; i++) bm(i, i + 1);
      sup.push([0, "pin"], [2, "roll"], [4, "roll"], [6, "roll"]); pt.push(1, 3, 5); wind.push([6, 1]); main = [0, 1, 2, 3, 4, 5]; Lx = 18; Ly = 0; y0 = 2.3;
    } else if (k === "truss") {
      for (let i = 0; i <= 6; i++) N.push([i * 4, 0]);
      for (let i = 0; i < 6; i++) N.push([2 + i * 4, 3.5]);
      const tr = (i, j, q) => E.push({ i, j, t: "t", sec: bs, role: q ? "b" : "w", q: !!q });
      for (let i = 0; i < 6; i++) tr(i, i + 1, true);
      for (let i = 0; i < 5; i++) tr(7 + i, 8 + i);
      for (let i = 0; i < 6; i++) { tr(i, 7 + i); tr(7 + i, i + 1); }
      sup.push([0, "pin"], [6, "roll"]); pt.push(3); for (let i = 0; i < 6; i++) wind.push([7 + i, 1 / 6]); main = [0, 1, 2, 3, 4, 5]; Lx = 24; Ly = 3.5; y0 = 2.6;
    } else {
      N.push([0, 0], [0, 4], [3, 4], [6, 4], [6, 0]); col(0, 1); bm(1, 2); bm(2, 3); col(4, 3);
      sup.push([0, bt], [4, bt]); pt.push(2); wind.push([1, 1]); main = [1, 2]; Lx = 6; Ly = 4; y0 = 0.75;
    }
    const S = Math.min((k === "cont" || k === "truss" ? 12.2 : 11.0) / Lx, Ly > 0 ? (k === "truss" ? 7.0 : 6.0) / Ly : 99);
    // M-ийн тэмдэг: дам нуруунд доод тал сунасан +, баганад хүрээний дотор тал сунасан + (элементийн чиглэлээс үл хамаарна)
    for (const e of E) { const [xi, yi] = N[e.i], [xj, yj] = N[e.j], L0 = Math.hypot(xj - xi, yj - yi) || 1, s = (yj - yi) / L0, inw = Lx / 2 - (xi + xj) / 2;
      e.sg = e.t !== "t" && Math.abs(s) > 0.7 && s * inw < -1e-9 ? -1 : 1; }
    return { k, N, E, sup, pt, wind, main, Lx, Ly, y0, S, ox: -Lx * S / 2, cs, bs };
  }
  const lq = () => p.load === "udl" || p.load === "combo", lp = () => p.load === "point", lh = () => p.load === "wind" || p.load === "combo";
  // ---- хатуулгийн арга: K·u = F (3 ЧЗ/зангилаа; ферм — зөвхөн EA/L) ----
  function solve(md) {
    const nn = md.N.length, nd = 3 * nn, K = new Float64Array(nd * nd), F = new Float64Array(nd), q = lq() ? p.q : 0;
    if (lp()) for (const n of md.pt) F[3 * n + 1] -= p.P;
    if (lh()) for (const [n, f] of md.wind) F[3 * n] += p.H * f;
    const els = md.E.map((e) => {
      const [xi, yi] = md.N[e.i], [xj, yj] = md.N[e.j], dx = xj - xi, dy = yj - yi, Le = Math.hypot(dx, dy), c = dx / Le, s = dy / Le;
      const EA = e.sec.E * e.sec.A / Le, EI = e.sec.E * e.sec.I, tr = e.t === "t", kl = new Float64Array(36), set = (r, cc, v) => { kl[r * 6 + cc] = v; };
      set(0, 0, EA); set(0, 3, -EA); set(3, 0, -EA); set(3, 3, EA);
      if (!tr) { const a = 12 * EI / Le ** 3, b = 6 * EI / Le ** 2, c4 = 4 * EI / Le, c2 = 2 * EI / Le;
        set(1, 1, a); set(1, 2, b); set(1, 4, -a); set(1, 5, b); set(2, 1, b); set(2, 2, c4); set(2, 4, -b); set(2, 5, c2);
        set(4, 1, -a); set(4, 2, -b); set(4, 4, a); set(4, 5, -b); set(5, 1, b); set(5, 2, c2); set(5, 4, -b); set(5, 5, c4); }
      const Tm = new Float64Array(36); for (const o of [0, 3]) { Tm[o * 6 + o] = c; Tm[o * 6 + o + 1] = s; Tm[(o + 1) * 6 + o] = -s; Tm[(o + 1) * 6 + o + 1] = c; Tm[(o + 2) * 6 + o + 2] = 1; }
      const dofs = [3 * e.i, 3 * e.i + 1, 3 * e.i + 2, 3 * e.j, 3 * e.j + 1, 3 * e.j + 2];
      // kg = Tᵀ·kl·T
      const kt = new Float64Array(36); for (let r = 0; r < 6; r++) for (let cc = 0; cc < 6; cc++) { let v = 0; for (let m = 0; m < 6; m++) v += kl[r * 6 + m] * Tm[m * 6 + cc]; kt[r * 6 + cc] = v; }
      for (let r = 0; r < 6; r++) for (let cc = 0; cc < 6; cc++) { let v = 0; for (let m = 0; m < 6; m++) v += Tm[m * 6 + r] * kt[m * 6 + cc]; K[dofs[r] * nd + dofs[cc]] += v; }
      const w = e.q ? q : 0, qx = tr ? 0 : -w * s, qy = tr ? 0 : -w * c;
      const fl = new Float64Array([qx * Le / 2, qy * Le / 2, qy * Le * Le / 12, qx * Le / 2, qy * Le / 2, -qy * Le * Le / 12]);
      if (tr && w) { F[dofs[1]] -= w * Le / 2; F[dofs[4]] -= w * Le / 2; } // фермийн хавтангийн ачаа зангилаанд
      for (let r = 0; r < 6; r++) { let v = 0; for (let m = 0; m < 6; m++) v += Tm[m * 6 + r] * fl[m]; F[dofs[r]] += v; }
      return { e, Le, c, s, kl, Tm, dofs, fl, qx, qy, EI, EA, tr, f: new Float64Array(6), ul: new Float64Array(6) };
    });
    const fix = new Uint8Array(nd); for (const [n, kind] of md.sup) { fix[3 * n] = kind !== "roll" ? 1 : 0; fix[3 * n + 1] = 1; fix[3 * n + 2] = kind === "fix" ? 1 : 0; }
    for (let n = 0; n < nn; n++) if (md.E.every((e) => (e.i !== n && e.j !== n) || e.t === "t")) fix[3 * n + 2] = 1;
    for (let d = 0; d < nd; d++) if (Math.abs(K[d * nd + d]) < 1e-9) fix[d] = 1;
    const free = []; for (let d = 0; d < nd; d++) if (!fix[d]) free.push(d);
    const nf2 = free.length, A = new Float64Array(nf2 * nf2), b = new Float64Array(nf2);
    for (let r = 0; r < nf2; r++) { b[r] = F[free[r]]; for (let cc = 0; cc < nf2; cc++) A[r * nf2 + cc] = K[free[r] * nd + free[cc]]; }
    const x = gsolve(A, b, nf2); if (!x) return null;
    const u = new Float64Array(nd); free.forEach((d, i) => (u[d] = x[i]));
    const R = new Float64Array(nd); for (let d = 0; d < nd; d++) if (fix[d]) { let v = -F[d]; for (let m = 0; m < nd; m++) v += K[d * nd + m] * u[m]; R[d] = v; }
    for (const el of els) { const ug = el.dofs.map((d) => u[d]); for (let r = 0; r < 6; r++) { let v = 0; for (let m = 0; m < 6; m++) v += el.Tm[r * 6 + m] * ug[m]; el.ul[r] = v; }
      for (let r = 0; r < 6; r++) { let v = -el.fl[r]; for (let m = 0; m < 6; m++) v += el.kl[r * 6 + m] * el.ul[m]; el.f[r] = v; } }
    return { u, R, F, fix, els, nfree: nf2, nd };
  }
  // огтлолын хүч: N (суналт +), Q, M (доод талын суналт +)
  const Nat = (el, s) => -el.f[0] - el.qx * s, Qat = (el, s) => el.f[1] + el.qy * s, Mat = (el, s) => -el.f[2] + el.f[1] * s + el.qy * s * s / 2;
  function vAt(el, s) { if (el.tr) return lerp(el.ul[1], el.ul[4], s / el.Le); const L = el.Le, t = s / L, t2 = t * t, t3 = t2 * t;
    return (1 - 3 * t2 + 2 * t3) * el.ul[1] + (t - 2 * t2 + t3) * L * el.ul[2] + (3 * t2 - 2 * t3) * el.ul[4] + (-t2 + t3) * L * el.ul[5] + el.qy * s * s * (L - s) ** 2 / (24 * el.EI); }
  /* ---- 3D ---- */
  let camK = "", md = null, res = null, stG = null, rib = null, ribD = null, outl = null, mems = [], dirty = true, lam = 1, anim = null, hc = null, drawn = false, solved = false, recN = 0;
  const lbs = { d1: X.label("", [0, -50, 0], { cls: "hot" }), d2: X.label("", [0, -50, 0]), dm: X.label("", [0, -50, 0], { cls: "big" }), q: X.label("", [0, -50, 0]), P: X.label("", [0, -50, 0]), H: X.label("", [0, -50, 0]), t: X.label("", [0, -50, 0]) };
  const rl = Array.from({ length: 4 }, () => X.label("", [0, -50, 0])); Object.values(lbs).concat(rl).forEach((l) => l.show(false));
  const rArr = Array.from({ length: 8 }, () => arrow(X, "#16a34a", 0.05)), qArr = Array.from({ length: 40 }, () => arrow(X, "#dc2626", 0.035)), pArr = Array.from({ length: 4 }, () => arrow(X, "#b91c1c", 0.06)), hArr = Array.from({ length: 6 }, () => arrow(X, "#7c3aed", 0.05));
  const qBars = []; for (let i = 0; i < 8; i++) { const b = X.add(X.box(1, 0.03, 0.03, "#dc2626")); b.visible = false; qBars.push(b); }
  X.add(X.box(15.6, 0.25, 2.6, X.mat("#9ca3af", { r: 0.9 })), 0, 0, -0.1); hall(X, { cx: 5.5 });
  const DX = (x) => md.ox + x * md.S, DY = (y) => md.y0 + y * md.S;
  function build() {
    kill(stG); stG = new T.Group(); X.g.add(stG); md = model(); mems = []; const S = md.S, zf = md.k === "truss" ? 0.2 : 0.32;
    const stl = X.mat("#64748b", { m: 0.55, r: 0.4 }), conc = X.mat("#a8a29e", { r: 0.85 });
    md.E.forEach((e, k) => { const th = e.t === "t" ? 0.12 : clamp(e.sec.h * S * 1.3, 0.12, 0.34), m = new T.MeshStandardMaterial({ color: X.col(e.sec.st ? "#4a5a6e" : "#d6d1c6"), roughness: e.sec.st ? 0.45 : 0.85, metalness: e.sec.st ? 0.45 : 0 });
      const b = X.box(th, 1, zf, m); const [xi, yi] = md.N[e.i], [xj, yj] = md.N[e.j]; seg(b, DX(xi), DY(yi), 0, DX(xj), DY(yj), 0); stG.add(b);
      X.tag(b, `${e.t === "t" ? "Фермийн элемент" : e.role === "c" ? "Багана" : "Дам нуруу"} ${e.i + 1}–${e.j + 1}: ${e.sec.n}`); mems.push({ b, m }); });
    md.N.forEach(([x, y], i) => { const j = X.box(md.k === "truss" ? 0.3 : 0.2, md.k === "truss" ? 0.3 : 0.2, zf + 0.06, stl); j.position.set(DX(x), DY(y) - (md.k === "truss" ? 0.15 : 0.1), 0); stG.add(j); });
    for (const [n, kind] of md.sup) { const x = DX(md.N[n][0]), y = DY(md.N[n][1]);
      if (kind === "fix") { const f = X.box(0.8, y - 0.25, 1.0, conc); f.position.set(x, 0.25, 0); stG.add(f); }
      else { const ya = y - (md.k === "truss" ? 0.15 : 0.1); let yb = ya - 0.4;
        const tri = X.cyl(0, 0.3, 0.4, X.mat("#334155", { m: 0.4 }), { seg: 4 }); tri.rotation.y = Math.PI / 4; tri.position.set(x, yb, 0); stG.add(tri);
        if (kind === "roll") { for (const dx of [-0.13, 0.13]) { const r = X.cyl(0.06, 0.06, 0.5, "#94a3b8", { m: 0.8 }); r.rotation.x = Math.PI / 2; r.position.set(x + dx, yb - 0.06, -0.25); stG.add(r); } yb -= 0.12; }
        const pl = X.box(0.7, 0.05, 0.6, stl); pl.position.set(x, yb - 0.05, 0); stG.add(pl);
        const ph = yb - 0.05 - 0.25; if (ph > 0.06) { const pier = X.box(md.k === "truss" ? 1.3 : 0.75, ph, 1.0, conc); pier.position.set(x, 0.25, 0); stG.add(pier); } }
      X.tag(stG.children[stG.children.length - 1], kind === "fix" ? "Хатуу бэхэлгээ (u = v = θ = 0)" : kind === "pin" ? "Нугасан тулгуур (u = v = 0)" : "Булт тулгуур (v = 0)"); }
    if (md.k === "truss") { // замын хавтан
      const dk = X.box(md.Lx * S, 0.06, 1.2, X.mat("#374151", { r: 0.9 })); dk.position.set(0, DY(0) + 0.06, 0); stG.add(dk);
      for (const z of [-0.62, 0.62]) { const rail = X.box(md.Lx * S, 0.12, 0.04, stl); rail.position.set(0, DY(0) + 0.12, z); stG.add(rail); } }
    shadow(stG);
    // эпюр, хэв гажилтын туузууд
    const nE = md.E.length, nv = nE * (NS + 1) * 2, idx = [];
    for (let e = 0; e < nE; e++) for (let j = 0; j < NS; j++) { const a = (e * (NS + 1) + j) * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    const mk = (m) => { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(nv * 3), 3)); g.setIndex(idx); const me = new T.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 4; stG.add(me); return me; };
    rib = mk(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.62, side: T.DoubleSide, depthWrite: false, toneMapped: false }));
    ribD = mk(new T.MeshBasicMaterial({ color: X.col("#f59e0b"), side: T.DoubleSide, toneMapped: false })); ribD.renderOrder = 3;
    const og = new T.BufferGeometry(); og.setAttribute("position", new T.BufferAttribute(new Float32Array(nE * NS * 2 * 3), 3)); outl = new T.LineSegments(og, new T.LineBasicMaterial({ color: X.col("#0f172a"), toneMapped: false })); outl.frustumCulled = false; outl.renderOrder = 5; stG.add(outl);
    const big = md.k === "cont" || md.k === "truss";
    if (md.k !== camK) { camK = md.k; X.view(big ? [1.2, 5.8, 16.4] : [1.4, 6.2, 19.6], big ? [0, 2.5, 0] : [0, 4.1, 0]); } // камерыг зөвхөн бүтээц солигдоход
    dirty = true; drawn = false;
  }
  let ext = null;
  function compute() {
    res = solve(md); dirty = false; solved = true;
    if (!res) { X.note("Бүтээц механизм болж байна — тулгуурыг шалга", true); return; }
    let um = 0, uk = 0, Mm = 0, Qm = 0, Nm = 0, Nt = 0, Nc = 0, ut = 0, mloc = null, mneg = null, Mp = -Infinity, Mn = Infinity;
    for (let n = 0; n < md.N.length; n++) { const v = Math.hypot(res.u[3 * n], res.u[3 * n + 1]); if (v > um) { um = v; uk = n; } }
    for (const el of res.els) for (let j = 0; j <= NS; j++) { const s = el.Le * j / NS, M = Mat(el, s), Q = Qat(el, s), N = Nat(el, s);
      if (!el.tr) { if (M > Mp) { Mp = M; mloc = [el, s]; } if (M < Mn) { Mn = M; mneg = [el, s]; } }
      Mm = Math.max(Mm, Math.abs(M)); Qm = Math.max(Qm, Math.abs(Q)); Nm = Math.max(Nm, Math.abs(N)); Nt = Math.max(Nt, N); Nc = Math.min(Nc, N);
      const sec = el.e.sec; if (sec.st) ut = Math.max(ut, (Math.abs(N) / sec.A + Math.abs(M) / sec.W) / sec.fy); }
    // гол дам нурууны хотойлт (хөвчөөс), оройн хэвтээ шилжилт
    let dv = 0; for (const k of md.main) { const el = res.els[k]; for (let j = 0; j <= NS; j++) dv = Math.max(dv, Math.abs(vAt(el, el.Le * j / NS) - lerp(el.ul[1], el.ul[4], j / NS))); }
    if (md.k === "cont" || md.k === "truss") { dv = 0; for (let n = 0; n < md.N.length; n++) dv = Math.max(dv, Math.abs(res.u[3 * n + 1])); for (const k of md.main) { const el = res.els[k]; for (let j = 0; j <= NS; j++) dv = Math.max(dv, Math.abs(vAt(el, el.Le * j / NS))); } }
    let top = 0; for (let n = 0; n < md.N.length; n++) if (md.N[n][1] === md.Ly && md.Ly > 0) top = Math.max(top, Math.abs(res.u[3 * n]));
    let sR = 0, sF = 0; for (let d = 1; d < res.nd; d += 3) { sR += res.R[d]; sF += res.F[d]; }
    ext = { um, uk, Mm, Qm, Nm, Nt, Nc, ut, Mp, Mn, mloc, mneg, dv, top, sR, sF };
    hc = hand(); chart();
  }
  // ---- гар тооцоо: налуу–хотойлтын арга / ойролцоо арга / гурван моментын тэгшитгэл / огтлолын арга ----
  function hand() {
    const q = lq() ? p.q : 0, P = lp() ? p.P : 0, Hh = lh() ? p.H : 0, out = { fem: [], hd: [], keys: [], name: "" };
    const femLine = () => { for (const k of md.main) { const el = res.els[k], x0 = md.N[el.e.i][0]; for (let j = 0; j <= NS; j++) { const s = el.Le * j / NS; out.fem.push([+(x0 + s).toFixed(3), +Mat(el, s).toFixed(2)]); } } };
    if (md.k === "portal") {
      const Lp = 6, hh = 4, kk = (md.bs.E * md.bs.I / Lp) / (md.cs.E * md.cs.I / hh), fx = p.base !== "pin";
      // хажуугийн H: тэгш хэмгүй (антисимметр) хэв гажилт — хатуу суурьтай M_B = (Hh/2)·3k/(6k+1) (налуу–хотойлт, шилжилттэй), нугасан — Hh/2 (статик)
      const MB = -(q * Lp * Lp / 12 + P * Lp / 8) * (fx ? 2 / (kk + 2) : 3 / (2 * kk + 3)), Mh = Hh * hh / 2 * (fx ? 3 * kk / (6 * kk + 1) : 1);
      const f = (x) => q * x * (Lp - x) / 2 + P * Math.min(x, Lp - x) / 2 + MB + Mh * (1 - 2 * x / Lp);
      femLine(); for (let i = 0; i <= 24; i++) { const x = Lp * i / 24; out.hd.push([+x.toFixed(3), +f(x).toFixed(2)]); }
      const eB = res.els[1], eM = res.els[2];
      out.keys.push(["M (зүүн булан)", Mat(eB, 0), f(0)], ["M (алгаслын дунд)", Mat(eM, 0), f(3)], ["M (баруун булан)", Mat(eM, eM.Le), f(6)]);
      out.name = "налуу–хотойлтын арга" + (fx ? "" : ", нугасан суурь") + " (k = " + nf(kk, 2) + ")" + (Hh ? ", хажуугийн шилжилттэй" : "");
      out.exact = true;
    } else if (md.k === "two") {
      // босоо ачаа — дэд хүрээний арга: 1-р давхрын дам нуруу + дээд/доод баганууд (алсын үзүүр хавчигдсан), дунд зангилаа тэгш хэмээр эргэхгүй;
      // хажуугийн H — порталын арга (дотор багана 2 дахин их хөндлөн хүч; тэг момент баганын дунд, нугасан суурьтай бол суурь дээр)
      const Lp = 6, hh = 3.6, fx = p.base !== "pin", Kb = md.bs.E * md.bs.I / Lp, Kc = md.cs.E * md.cs.I / hh, Kr = (fx ? 4 : 3) * Kc + 4 * Kc;
      const FEM = q * Lp * Lp / 12 + P * Lp / 8, Me = -FEM * Kr / (Kr + 4 * Kb), Mi = -FEM * (1 + 2 * Kb / (Kr + 4 * Kb));
      const V1 = 2 * Hh, V2 = Hh, Mb = V1 / 4 * hh * (fx ? 0.5 : 1) + V2 / 4 * hh / 2;
      const f = (x) => { const r = x >= 6, xl = r ? x - 6 : x, t = xl / Lp, ml = r ? Mi : Me, mr = r ? Me : Mi; return q * xl * (Lp - xl) / 2 + P * Math.min(xl, Lp - xl) / 2 + ml * (1 - t) + mr * t + Mb * (1 - 2 * t); };
      femLine(); for (let i = 0; i <= 48; i++) { const x = 12 * i / 48; if (i === 24) { out.hd.push([5.999, +f(5.999).toFixed(2)]); out.hd.push([6.001, +f(6.001).toFixed(2)]); continue; } out.hd.push([+x.toFixed(3), +f(x).toFixed(2)]); }
      const e1 = res.els[6], e2 = res.els[7];
      out.keys.push(["M (1-р давхрын дам нуруу, зүүн)", Mat(e1, 0), f(0)], ["M (алгаслын дунд)", Mat(e2, 0), f(3)], ["M (дунд багана дээр)", Mat(e2, e2.Le), f(5.999)]);
      out.name = (q || P ? "дэд хүрээний арга (босоо ачаа)" : "") + (Hh ? (q || P ? " + " : "") + "порталын арга (H)" : ""); out.exact = false; out.port = !!Hh;
    } else if (md.k === "cont") { // гурван моментын (Клапейроны) тэгшитгэл: M₀ + 4M₁ + M₂ = −(Rₗ + Rᵣ)/L
      const Lp = 6, t = q * Lp * Lp / 4 + 3 * P * Lp / 8, rhs = -2 * t, M1 = rhs / 5, M2 = M1; // тэгш хэмтэй: 4M₁ + M₂ = rhs → M₁ = M₂ = rhs/5
      const Ms = [0, M1, M2, 0], f = (x) => { const sp = Math.min(2, Math.floor(x / Lp)), xl = x - sp * Lp, xi = xl / Lp; return q * xl * (Lp - xl) / 2 + P * Math.min(xl, Lp - xl) / 2 + Ms[sp] * (1 - xi) + Ms[sp + 1] * xi; };
      femLine(); for (let i = 0; i <= 54; i++) { const x = 18 * i / 54; out.hd.push([+x.toFixed(3), +f(Math.min(x, 17.9999)).toFixed(2)]); }
      out.keys.push(["M_B (2-р тулгуур)", Mat(res.els[1], res.els[1].Le), M1], ["M (1-р алгаслын дунд)", Mat(res.els[0], res.els[0].Le), f(3)], ["M (2-р алгаслын дунд)", Mat(res.els[2], res.els[2].Le), f(9)]);
      out.name = "гурван моментын тэгшитгэл (Клапейрон)"; out.exact = true;
    } else { // огтлолын арга: N_доод = −M_ext(дээд зангилаа)/H
      const Hg = 3.5, a = 4, Ld = 24, loads = []; // [x, Fy] доод зангилаанд
      for (let i = 0; i <= 6; i++) { let F = 0; if (q) F -= q * a * (i === 0 || i === 6 ? 0.5 : 1); if (P && i === 3) F -= P; loads.push([i * a, F]); }
      const sumH = Hh, RAx = -sumH, RB = (loads.reduce((s, [x, F]) => s - F * x, 0) + Hg * sumH) / Ld, RAy = -loads.reduce((s, [, F]) => s + F, 0) - RB;
      for (let k = 0; k < 6; k++) { const xt = (k + 0.5) * a; let Me = -xt * RAy + Hg * RAx; for (let i = 0; i <= k; i++) { const [x, F] = loads[i]; Me += (x - xt) * F; }
        const Nh = -Me / Hg, el = res.els[k]; out.fem.push([+(xt).toFixed(2), +Nat(el, el.Le / 2).toFixed(2)]); out.hd.push([+(xt).toFixed(2), +Nh.toFixed(2)]); if (k === 2 || k === 0) out.keys.push([`N (доод хөвч ${k + 1})`, Nat(el, el.Le / 2), Nh]); }
      out.name = "огтлолын арга (Риттер)"; out.exact = true;
    }
    return out;
  }
  function chart() {
    const tr = md.k === "truss";
    X.chartCfg({ x: tr ? "Доод хөвчийн элементийн дунд x, м" : "Гол дам нурууны дагуу x, м", y: tr ? "N (доод хөвч), кН" : "M, кН·м (доод тал сунасан +)", type: tr ? "both" : "line",
      series: [{ n: "FEM (хатуулгийн арга)", c: "#2563eb" }, { n: "Гар тооцоо", c: "#e11d48" }] });
    X.plotSet(0, hc.fem); X.plotSet(1, hc.hd);
  }
  const _c = [0, 0, 0];
  function setCol(arr, i, hex) { const c = X.col(hex); arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  const CP = { M: ["#f97316", "#3b82f6"], Q: ["#10b981", "#a855f7"], N: ["#2563eb", "#dc2626"] };
  const colCache = {}; const cc = (hex) => colCache[hex] || (colCache[hex] = X.col(hex));
  function draw() {
    if (!res || !ext) { rib.visible = ribD.visible = outl.visible = false; return; }
    const S = md.S, zf = md.k === "truss" ? 0.2 : 0.32, typ = p.diag, show = typ === "M" || typ === "Q" || typ === "N";
    const mx = typ === "M" ? ext.Mm : typ === "Q" ? ext.Qm : ext.Nm, ds = mx > 1e-9 ? (typ === "M" ? 1.25 : typ === "Q" ? 0.95 : 0.7) / mx : 0;
    const dsc = ext.um > 1e-12 ? 0.55 / (ext.um * S) : 0, hw = 0.035;
    const pa = rib.geometry.attributes.position.array, ca = rib.geometry.attributes.color.array, pd = ribD.geometry.attributes.position.array, po = outl.geometry.attributes.position.array;
    let d1 = null, d2 = null, vmax = -Infinity, vmin = Infinity;
    res.els.forEach((el, e) => {
      const [xi, yi] = md.N[el.e.i], nx = -el.s, ny = el.c;
      for (let j = 0; j <= NS; j++) {
        const s = el.Le * j / NS, bx = DX(xi + el.c * s), by = DY(yi + el.s * s), raw = typ === "M" ? Mat(el, s) : typ === "Q" ? Qat(el, s) : Nat(el, s);
        const val = typ === "M" ? raw * (el.e.sg || 1) : raw, o = (typ === "M" ? -raw : raw) * ds * lam, k = (e * (NS + 1) + j) * 2; // эпюр — суналттай талд
        pa[k * 3] = bx; pa[k * 3 + 1] = by; pa[k * 3 + 2] = zf / 2 + 0.07; pa[k * 3 + 3] = bx + nx * o; pa[k * 3 + 4] = by + ny * o; pa[k * 3 + 5] = zf / 2 + 0.07;
        const c0 = cc(CP[typ] ? (val >= 0 ? CP[typ][0] : CP[typ][1]) : "#94a3b8"); for (const kk of [k, k + 1]) { ca[kk * 3] = c0.r; ca[kk * 3 + 1] = c0.g; ca[kk * 3 + 2] = c0.b; }
        if (j > 0) { const q0 = ((e * NS) + j - 1) * 6; po[q0] = pa[(k - 2) * 3 + 3]; po[q0 + 1] = pa[(k - 2) * 3 + 4]; po[q0 + 2] = zf / 2 + 0.075; po[q0 + 3] = pa[k * 3 + 3]; po[q0 + 4] = pa[k * 3 + 4]; po[q0 + 5] = zf / 2 + 0.075; }
        if (!el.tr || typ === "N") { if (val > vmax) { vmax = val; d1 = [bx + nx * o, by + ny * o]; } if (val < vmin) { vmin = val; d2 = [bx + nx * o, by + ny * o]; } }
        // хэв гажсан хэлбэр
        const ua = lerp(el.ul[0], el.ul[3], s / el.Le), va = vAt(el, s), gx = el.c * ua - el.s * va, gy = el.s * ua + el.c * va;
        const cx = bx + gx * S * dsc * lam, cy = by + gy * S * dsc * lam;
        pd[k * 3] = cx - nx * hw; pd[k * 3 + 1] = cy - ny * hw; pd[k * 3 + 2] = zf / 2 + 0.035; pd[k * 3 + 3] = cx + nx * hw; pd[k * 3 + 4] = cy + ny * hw; pd[k * 3 + 5] = zf / 2 + 0.035;
      }
    });
    rib.geometry.attributes.position.needsUpdate = rib.geometry.attributes.color.needsUpdate = ribD.geometry.attributes.position.needsUpdate = outl.geometry.attributes.position.needsUpdate = true;
    rib.visible = outl.visible = show && ds > 0; ribD.visible = !!p.def && dsc > 0;
    // гишүүдийн өнгө: N-ийн эпюрийн үед суналт — цэнхэр, шахалт — улаан
    res.els.forEach((el, e) => { const N = Nat(el, el.Le / 2), m = mems[e].m, base = el.e.sec.st ? "#4a5a6e" : "#d6d1c6";
      if (typ === "N" && ext.Nm > 1e-9) { const t = Math.min(1, Math.abs(N) / ext.Nm); m.color.copy(cc(base)).lerp(cc(N >= 0 ? "#2563eb" : "#dc2626"), Math.abs(N) < 1e-6 ? 0 : 0.25 + 0.75 * t); } else m.color.copy(cc(base)); });
    const un = typ === "M" ? "кН·м" : "кН", nm = typ === "M" ? "M" : typ === "Q" ? "Q" : "N";
    if (show && d1 && Math.abs(vmax) > 1e-6) { lbs.d1.show(true); lbs.d1.pos[0] = d1[0]; lbs.d1.pos[1] = d1[1] + 0.12; lbs.d1.pos[2] = zf / 2 + 0.1; setL(lbs.d1, `${nm}max = ${nfs(vmax * lam, 1)} ${un}`); } else lbs.d1.show(false);
    if (show && d2 && Math.abs(vmin) > 1e-6 && vmin < 0) { lbs.d2.show(true); lbs.d2.pos[0] = d2[0]; lbs.d2.pos[1] = d2[1] + 0.12; lbs.d2.pos[2] = zf / 2 + 0.1; setL(lbs.d2, `${nm}min = ${nfs(vmin * lam, 1)} ${un}`); } else lbs.d2.show(false);
    // хамгийн их шилжилт
    const [ux, uy] = md.N[ext.uk]; lbs.dm.show(ext.um > 1e-9); lbs.dm.pos[0] = DX(ux) + res.u[3 * ext.uk] * S * dsc * lam; lbs.dm.pos[1] = DY(uy) + res.u[3 * ext.uk + 1] * S * dsc * lam + (md.k === "truss" ? -0.75 : 0.35); lbs.dm.pos[2] = 0.3;
    setL(lbs.dm, `δmax = ${nf(ext.um * 1000 * lam, 2)} мм (×${nf(dsc, 0)})`);
    // урвал
    let ra = 0; const Rm = Math.max(1e-9, ...md.sup.map(([n]) => Math.max(Math.abs(res.R[3 * n]), Math.abs(res.R[3 * n + 1]))));
    md.sup.forEach(([n, kind], i) => { const x = DX(md.N[n][0]), y = DY(md.N[n][1]) - (kind === "fix" ? 0.05 : 0.62), Rx = res.R[3 * n] * lam, Ry = res.R[3 * n + 1] * lam, Mz = res.R[3 * n + 2] * lam;
      const ly = clamp(Math.abs(Ry) / Rm * 1.1, 0.25, 1.1), lx = clamp(Math.abs(Rx) / Rm * 1.1, 0.25, 1.1);
      const a1 = rArr[ra++]; if (Math.abs(Ry) > 1e-6) a1.set(x + 0.42, Ry > 0 ? y - ly : y, 0.62, 0, Ry > 0 ? 1 : -1, 0, ly, 0.16); else a1.set(0, 0, 0, 0, 0, 0, 0);
      const a2 = rArr[ra++]; if (Math.abs(Rx) > 1e-6 && kind !== "roll") a2.set(Rx > 0 ? x - 0.45 - lx : x + 0.45 + lx, y - 0.25, 0.62, Rx > 0 ? 1 : -1, 0, 0, lx, 0.16); else a2.set(0, 0, 0, 0, 0, 0, 0);
      const l = rl[i]; l.show(true); l.pos[0] = x; l.pos[1] = Math.max(0.35, y - 1.15); l.pos[2] = 0.8;
      setL(l, `R${n + 1}: ${kind !== "roll" ? "Rx " + nfs(Rx, 1) + " · " : ""}Ry ${nfs(Ry, 1)} кН${kind === "fix" ? " · M " + nfs(Mz, 1) + " кН·м" : ""}`); });
    for (; ra < rArr.length; ra++) rArr[ra].set(0, 0, 0, 0, 0, 0, 0); for (let i = md.sup.length; i < rl.length; i++) rl[i].show(false);
    // ачааны сумнууд
    let qi = 0, bi = 0; const ql = 0.3 + 0.7 * p.q / 60;
    if (lq() && p.q > 0) md.E.forEach((e) => { if (!e.q || qi >= qArr.length - 4) return; const [xi, yi] = md.N[e.i], [xj, yj] = md.N[e.j], yoff = md.k === "truss" ? 0.12 : 0.14;
      for (let t = 0; t < 4; t++) { const f = (t + 0.5) / 4, x = DX(lerp(xi, xj, f)), y = DY(lerp(yi, yj, f)) + yoff; qArr[qi++].set(x, y + ql * lam, 0, 0, -1, 0, ql * lam, 0.12); }
      const b = qBars[bi++]; if (b) { b.visible = true; b.scale.x = Math.abs(DX(xj) - DX(xi)); b.position.set((DX(xi) + DX(xj)) / 2, DY(yi) + yoff + ql * lam, 0); } });
    for (; qi < qArr.length; qi++) qArr[qi].set(0, 0, 0, 0, 0, 0, 0); for (; bi < qBars.length; bi++) qBars[bi].visible = false;
    const plen = (0.35 + 1.1 * p.P / 300) * lam; md.pt.forEach((n, i) => { const a = pArr[i]; if (!a) return; if (lp() && p.P > 0) a.set(DX(md.N[n][0]), DY(md.N[n][1]) + 0.12 + plen, 0, 0, -1, 0, plen, 0.2); else a.set(0, 0, 0, 0, 0, 0, 0); });
    for (let i = md.pt.length; i < pArr.length; i++) pArr[i].set(0, 0, 0, 0, 0, 0, 0);
    md.wind.forEach(([n, f], i) => { const a = hArr[i]; if (!a) return; const hl = (0.35 + 1.1 * p.H * f / 150) * lam; if (lh() && p.H > 0) a.set(DX(md.N[n][0]) - 0.12 - hl, DY(md.N[n][1]) + (md.k === "truss" ? 0.25 : 0), 0, 1, 0, 0, hl, 0.18); else a.set(0, 0, 0, 0, 0, 0, 0); });
    for (let i = md.wind.length; i < hArr.length; i++) hArr[i].set(0, 0, 0, 0, 0, 0, 0);
    const lab = (l, on, x, y, s) => { l.show(on); if (on) { l.pos[0] = x; l.pos[1] = y; l.pos[2] = 0; setL(l, s); } };
    const qe = md.E.find((e) => e.q), qn = qe ? md.N[qe.i] : [0, 0];
    lab(lbs.q, lq() && p.q > 0 && !!qe, qe ? DX(qn[0]) + 0.6 : 0, DY(qn[1]) + 0.25 + ql, `q = ${p.q} кН/м`);
    lab(lbs.P, lp() && p.P > 0, DX(md.N[md.pt[0]][0]) + 0.35, DY(md.N[md.pt[0]][1]) + 0.35 + plen, `P = ${p.P} кН`);
    const wn = md.wind[0]; lab(lbs.H, lh() && p.H > 0, DX(md.N[wn[0]][0]) - 0.9, DY(md.N[wn[0]][1]) + 0.35, md.k === "cont" ? `H = ${p.H} кН (тэнхлэгийн)` : `H = ${p.H} кН`);
    lab(lbs.t, true, 0, md.k === "truss" ? DY(md.Ly) + 1.2 : md.k === "cont" ? DY(0) + 1.9 : DY(md.Ly) + 1.75, `${PRE[md.k]} · ${LOADN[p.load]}${p.diag === "def" ? "" : " · " + { M: "M эпюр", Q: "Q эпюр", N: "N эпюр" }[p.diag]}`);
    drawn = true;
  }
  const I = {
    title: "Хавтгай хүрээ ба фермийн хатуулгийн арга (FEM)",
    goal: "Хавтгай хүрээ, тасралтгүй дам нуруу, фермийг <b>шилжилтийн (хатуулгийн) аргаар</b> бодох: элементийн хатуулгийн матрицыг угсарч K·u = F-ийг шийдэж зангилааны шилжилт, тулгуурын урвал, огтлолын хүчийг (M, Q, N) олох; эпюрийг 3D-д байгуулж <b>гар тооцоотой</b> (налуу–хотойлтын арга, гурван моментын тэгшитгэл, огтлолын арга, порталын арга) харьцуулж, огтлолын бат бөх, хотойлтын нөхцлийг шалгах.",
    kit: ["Бүтээцийн тооцооны програм (2D хүрээний FEM, 3 чөлөөний зэрэг/зангилаа)", "Ган профиль: IPE 200/300/400, HEA 200/300 (S235, E = 210 ГПа)", "Төмөр бетон огтлол 400×400, 300×500 (C25/30, E = 31 ГПа)", "Ачаалал: жигд тархсан q, цэгэн P, хажуугийн (салхины) H", "Гар тооцооны хүснэгт (Клейнлогел, Винклерийн коэффициент)"],
    theory: "<p><b>Хавтгай хүрээний элемент</b> (2 зангилаа × 3 ЧЗ: u, v, θ) — орон нутгийн хатуулаг: EA/L (тэнхлэг), 12EI/L³, 6EI/L², 4EI/L, 2EI/L (гулзайлт). <b>Фермийн элемент</b> — зөвхөн EA/L.</p>" +
      "<p>Глобал матриц K = Σ Tᵀ·k·T (T — c = cosα, s = sinα эргэлтийн матриц); жигд ачааг эквивалент зангилааны хүчээр (qL/2, qL²/12) орлуулна. Тулгуурын ЧЗ-ийг хасаад <b>K<sub>ff</sub>·u<sub>f</sub> = F<sub>f</sub></b>-ийг Гауссын аргаар бодно; урвал R = K·u − F. Элементийн төгсгөлийн хүч f = k·T·u − f<sub>экв</sub>; M(x) = −M<sub>1</sub> + Q<sub>1</sub>x + qx²/2.</p>" +
      "<p><b>Гар тооцоо.</b> Нэг алгасалтай хүрээ (налуу–хотойлт): k = (EI<sub>д</sub>/L)/(EI<sub>б</sub>/h); хатуу суурьтай M<sub>B</sub> = −qL²/[6(k+2)], нугасан суурьтай M<sub>B</sub> = −qL²/[4(2k+3)]; хажуугийн H-д (шилжилттэй) хатуу суурьтай M<sub>B</sub> = ±(Hh/2)·3k/(6k+1), нугасан суурьтай ±Hh/2. Тасралтгүй дам нуруу — Клапейроны тэгшитгэл: M<sub>n−1</sub>L + 2M<sub>n</sub>(L+L) + M<sub>n+1</sub>L = −6Aa/L (жигд ачаанд M<sub>B</sub> = −0.100qL²). Ферм — Риттерийн огтлолын арга: N<sub>доод</sub> = M<sub>дээд зангилаа</sub>/H. Олон давхар хүрээ — ойролцоо арга: босоо ачаанд <b>дэд хүрээний арга</b> (дам нуруу + дээд, доод багана, алсын үзүүр хавчигдсан; гадна үзүүрт M = −M<sub>F</sub>·K<sub>б</sub>/(K<sub>б</sub> + 4K<sub>д</sub>), K<sub>б</sub> = Σ4EI<sub>б</sub>/h), хажуугийн ачаанд <b>порталын арга</b> (дотор багана 2 дахин их хөндлөн хүч авна, тэг момент баганын дунд).</p>" +
      "<p><b>Шалгалт.</b> Ган: σ = |N|/A + |M|/W ≤ f<sub>y</sub> = 235 МПа (EN 1993-1-1, γ<sub>M0</sub> = 1.0); хотойлт ≤ L/250 (дам нуруу), хэвтээ шилжилт ≤ H/300. M-ийн эпюрийг суналттай талд нь зурна (тэмдэг: дам нуруунд доод тал, баганад хүрээний дотор тал сунасан бол +).</p>",
    safety: "Тооцооны загвар бодит бүтээцийн ажиллагааг (зангилааны хатуулаг, тулгуурын нөхцөл) зөв тусгаж байгаа эсэхийг үргэлж шалга. Энд ачааг норматив (коэффициентгүй) утгаар авсан — бодит зураг төсөлд EN 1990 / ХБНбД-ийн ачааллын хослол, найдвартайн коэффициентыг (1.35G + 1.5Q г.м) заавал хэрэглэнэ.",
    steps: ["Бүтээцийн загвар (хүрээ, тасралтгүй дам нуруу, ферм) ба суурийн бэхэлгээг сонго.", "Ачааллын төрөл, хэмжээ, огтлолыг тохируул — K-г угсарч K·u = F-ийг бодно.", "Хэв гажилт, M, Q, N эпюрийг харьцуулж тулгуурын урвалыг шалга (ΣR<sub>y</sub> = ΣF<sub>y</sub>).", "«Гар тооцоотой харьцуулах» — FEM-ийн моментыг сонгодог аргатай харьцуулж зөрүүг тайлбарла.", "Огтлолыг өөрчилж хотойлт (L/250) ба бат бөхийн (σ ≤ f<sub>y</sub>) нөхцлийг хангуулж «Бүртгэх»."],
    params: [
      { k: "pre", n: "Бүтээц", opts: Object.entries(PRE).map(([k, v]) => [k, v]), v: "portal" },
      { k: "load", n: "Ачаалал", opts: [["udl", "Жигд тархсан q (дам нуруунд)"], ["point", "Цэгэн P (алгаслын дунд)"], ["wind", "Хажуугийн H (салхи)"], ["combo", "q + H хослол"]], v: "udl" },
      { k: "q", n: "q", u: "кН/м", min: 0, max: 60, step: 1, v: 20 },
      { k: "P", n: "P", u: "кН", min: 0, max: 300, step: 5, v: 80 },
      { k: "H", n: "H", u: "кН", min: 0, max: 150, step: 5, v: 30 },
      { k: "cs", n: "Баганын огтлол", opts: [["hea300", "HEA 300"], ["hea200", "HEA 200"], ["ipe300", "IPE 300"], ["rc400", "Т/Б 400×400"]], v: "hea300" },
      { k: "bs", n: "Дам нуруу / фермийн огтлол", opts: [["ipe300", "IPE 300"], ["ipe200", "IPE 200"], ["ipe400", "IPE 400"], ["hea300", "HEA 300"], ["rc500", "Т/Б 300×500"]], v: "ipe300" },
      { k: "base", n: "Суурийн бэхэлгээ (хүрээ)", opts: [["fix", "Хатуу бэхэлгээ"], ["pin", "Нугас"]], v: "fix" },
      { k: "diag", n: "Эпюр", opts: [["M", "M — гулзайлтын момент"], ["Q", "Q — хөндлөн хүч"], ["N", "N — тэнхлэгийн хүч"], ["def", "Зөвхөн хэв гажилт"]], v: "M" },
      { k: "def", n: "Хэв гажсан хэлбэр (өсгөсөн)", bool: true, v: true },
    ],
    actions: [{ k: "anim", n: "Ачааг алхмаар өгөх", icon: "play", pri: true }, { k: "hand", n: "Гар тооцоотой харьцуулах", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Гол дам нурууны дагуу x, м", y: "M, кН·м", type: "line", series: [{ n: "FEM (хатуулгийн арга)", c: "#2563eb" }, { n: "Гар тооцоо", c: "#e11d48" }] },
    cols: ["Бүтээц", "Ачаа", "δ_max, мм", "|M|max, кН·м", "N +/−, кН", "σ/f_y, %", "Гар/FEM"],
    view: { pos: [1.4, 6.2, 19.6], target: [0, 4.1, 0] },
    reset() { X.clearRows(); X.result(null); anim = null; lam = 1; camK = ""; build(); compute(); draw(); },
    onParam(k) {
      if (k === "pre" || (k === "base" && md.k !== "cont" && md.k !== "truss") || k === "cs" || k === "bs") { if (k === "pre") X.step(0); if (k === "base") X.step(0); build(); }
      else if (k === "diag" || k === "def") { X.step(2); drawn = false; return; }
      dirty = true; X.step(1); X.result(null);
    },
    onAction(k) {
      if (dirty) { compute(); draw(); }
      if (!res) return;
      if (k === "anim") { anim = { t: 0 }; lam = 0; X.step(1); }
      else if (k === "hand") { X.step(3); const ref = Math.max(1e-6, ...hc.keys.map((q) => Math.abs(q[1]))); let emax = 0;
        const rows = hc.keys.map(([n, f, h]) => { const sig = Math.abs(f) > 0.05 * ref, e = sig ? (h - f) / Math.abs(f) * 100 : 0; if (sig) emax = Math.max(emax, Math.abs(e)); return `${n}: FEM <b>${nfs(f, 2)}</b>, гар тооцоо ${nfs(h, 2)}${sig ? ` (${nfs(e, 1)} %)` : ""}`; }).join("; ");
        const msg = hc.exact ? "Зөрүү бага байгаа нь FEM тэнхлэгийн хэв гажилтыг тооцдогоос л үүдэлтэй (сонгодог аргад EA → ∞)."
          : emax <= 12 ? "Ойролцоо арга тул хэдэн хувиар зөрнө — FEM-ийн үр дүн нарийн."
          : hc.port ? `Зөрүү их (${nf(emax, 0)} %): порталын арга баганын тэг моментын цэгийг давхрын дунд (нугасан суурьтай бол суурь дээр) гэж, дам нурууг баганаасаа хатуу гэж таамагладаг — энд дам нуруу харьцангуй уян (EI<sub>д</sub>/L ÷ EI<sub>б</sub>/h = ${nf(md.bs.I / 6 / (md.cs.I / 3.6), 2)}) тул тэг моментын цэг баганын дээд хэсэг рүү шилжинэ. FEM-ийн үр дүн нарийн.`
          : `Зөрүү ${nf(emax, 0)} % — ойролцоо аргын таамаглал энэ тохиолдолд муу биелж байна; FEM-ийн үр дүн нарийн.`;
        X.result(`<b>${PRE[md.k]}</b>, ${LOADN[p.load]} — ${hc.name}. ${rows}. ${msg} ΣR<sub>y</sub> = ${nfs(ext.sR, 1)} кН = −ΣF<sub>y</sub> ✓.`); }
      else if (k === "rec") { recN++; const hk = hc.keys[0]; X.row([PRE[md.k].split(" (")[0], LOADN[p.load], +(ext.um * 1000).toFixed(2), +ext.Mm.toFixed(1), `${nf(ext.Nt, 0)} / ${nf(ext.Nc, 0)}`, md.E.some((e) => e.sec.st) ? +(ext.ut * 100).toFixed(0) : "—", hk && Math.abs(hk[1]) > 1e-6 ? nf(hk[2] / hk[1], 3) : "—"]); if (recN >= 2) X.step(4);
        const Ls = md.k === "truss" ? 24 : 6, lim = md.k === "truss" ? 400 : 250; const okD = ext.dv * 1000 <= Ls * 1000 / lim, okS = ext.ut <= 1;
        X.result(`Хотойлт ${nf(ext.dv * 1000, 1)} мм ${okD ? "≤" : "&gt;"} L/${lim} = ${nf(Ls * 1000 / lim, 1)} мм ${okD ? "✓" : "✗"}${md.Ly > 0 && lh() ? `; хэвтээ шилжилт ${nf(ext.top * 1000, 1)} мм ${ext.top * 1000 <= md.Ly * 1000 / 300 ? "≤" : "&gt;"} H/300 = ${nf(md.Ly * 1000 / 300, 1)} мм` : ""}; ${md.E.some((e) => e.sec.st) ? `σ<sub>max</sub>/f<sub>y</sub> = ${nf(ext.ut * 100, 0)} % ${okS ? "✓" : "✗ — огтлолыг томруул"}` : "Т/Б огтлолыг арматурын тооцоогоор шалгана"}.`); }
    },
    tick(dt) {
      if (dirty) { compute(); drawn = false; }
      if (anim) { anim.t += dt; lam = Math.min(1, anim.t / 2.4); drawn = false; if (lam >= 1) anim = null; }
      if (!drawn) draw();
    },
    read() { if (!res || !ext) return [["Төлөв", "механизм — бодогдохгүй"]]; return [["Чөлөөт ЧЗ / нийт", `${res.nfree} / ${res.nd}`], ["δ_max (зангилаа " + (ext.uk + 1) + ")", nf(ext.um * 1000, 2), "мм"], ["|M|max", nf(ext.Mm, 1), "кН·м"], ["|Q|max", nf(ext.Qm, 1), "кН"], ["N суналт / шахалт", `${nf(ext.Nt, 1)} / ${nf(ext.Nc, 1)}`, "кН"], ["ΣR_y / ΣF_y", `${nf(ext.sR, 1)} / ${nf(ext.sF, 1)}`, "кН"], ["σ_max / f_y", md.E.some((e) => e.sec.st) ? nf(ext.ut * 100, 0) : "—", "%"], ["Дам нурууны хотойлт", nf(ext.dv * 1000, 1), "мм"]]; },
    busy: () => !!anim,
    snap: () => ({ lam }),
    load(s) { if (s && isFinite(s.lam)) { lam = clamp(s.lam, 0, 1); drawn = false; } },
  };
  return I;
};

/* ======================= plate — хавтгай хүчдэлийн FEM (CST / Q4) ======================= */
// Торууд: {x, y, nn, q (4 зангилаа/элемент, цагийн зүүний эсрэг), ne, fx, fy (бэхэлсэн ЧЗ), F (Н), E, nu, t, quarter, ...}
function meshDeep(lv, lam) {
  // тулгуурын хавтан (0.15 м) торын бүх нягтад ижил өргөнтэй байхаар x-ийн хуваалтыг [0, 0.15, L−0.15, L] цэгүүдээр баригдуулна
  const Lb = 3.0, hb = 1.5, bear = 0.15, nx = [8, 12, 16, 24, 30][lv], ny = nx / 2, nb = Math.max(1, Math.round(nx * bear / Lb)), nm = nx - 2 * nb;
  const xs = new Float64Array(nx + 1); for (let i = 0; i <= nx; i++) xs[i] = i <= nb ? bear * i / nb : i >= nx - nb ? Lb - bear * (nx - i) / nb : bear + (Lb - 2 * bear) * (i - nb) / nm;
  const nn = (nx + 1) * (ny + 1), x = new Float64Array(nn), y = new Float64Array(nn), id = (i, j) => j * (nx + 1) + i;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { x[id(i, j)] = xs[i]; y[id(i, j)] = hb * j / ny; }
  const q = new Int32Array(nx * ny * 4); let e = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { q[e++] = id(i, j); q[e++] = id(i + 1, j); q[e++] = id(i + 1, j + 1); q[e++] = id(i, j + 1); }
  const fx = new Uint8Array(nn), fy = new Uint8Array(nn), F = new Float64Array(2 * nn), qd = 300e3 * lam;
  for (let i = 0; i <= nx; i++) { if (i <= nb || i >= nx - nb) fy[id(i, 0)] = 1; const w = ((i < nx ? xs[i + 1] - xs[i] : 0) + (i > 0 ? xs[i] - xs[i - 1] : 0)) / 2; F[2 * id(i, ny) + 1] -= qd * w; }
  fx[id(0, 0)] = 1;
  const e0 = bear / 2, Mmid = qd * Lb / 2 * (Lb / 2 - e0) - qd * (Lb / 2) ** 2 / 2, I = 0.25 * hb ** 3 / 12;
  return { x, y, nn, q, ne: nx * ny, fx, fy, F, E: 30e9, nu: 0.2, t: 0.25, W: Lb, H: hb, kNode: id(nx / 2, 0), prof: Array.from({ length: ny + 1 }, (_, j) => id(nx / 2, j)), Mmid, I, qd };
}
function meshWall(lv, lam) {
  const W = 4.0, H = 3.0, hs = [0.5, 0.36, 0.27, 0.2, 0.16][lv], bx = [0, 1.4, 2.6, 4.0], byy = [0, 1.0, 2.2, 3.0];
  const sub = (b) => { const o = [b[0]]; for (let k = 1; k < b.length; k++) { const n = Math.max(1, Math.round((b[k] - b[k - 1]) / hs)); for (let i = 1; i <= n; i++) o.push(b[k - 1] + (b[k] - b[k - 1]) * i / n); } return o; };
  const xs = sub(bx), ys = sub(byy), NX = xs.length, NY = ys.length, gid = (i, j) => j * NX + i, used = new Int32Array(NX * NY).fill(-1), Q = [];
  for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2; if (cx > 1.4 && cx < 2.6 && cy > 1.0 && cy < 2.2) continue; Q.push(gid(i, j), gid(i + 1, j), gid(i + 1, j + 1), gid(i, j + 1)); }
  let nn = 0; for (const g of Q) if (used[g] < 0) used[g] = nn++;
  const x = new Float64Array(nn), y = new Float64Array(nn); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const u = used[gid(i, j)]; if (u >= 0) { x[u] = xs[i]; y[u] = ys[j]; } }
  const q = Int32Array.from(Q.map((g) => used[g])), fx = new Uint8Array(nn), fy = new Uint8Array(nn), F = new Float64Array(2 * nn), Fh = 400e3 * lam, qv = 150e3 * lam, prof = [];
  // огтлолын график: суурийн бэхэлгээний сингуляр булангаас холдуулж, цонхны доорх бүтэн огтлолд (y ≈ 0.5 м)
  let jp = 0; for (let j = 0; j < NY; j++) if (Math.abs(ys[j] - 0.5) < Math.abs(ys[jp] - 0.5)) jp = j;
  for (let i = 0; i < NX; i++) { const b = used[gid(i, 0)]; fx[b] = fy[b] = 1; prof.push(used[gid(i, jp)]); const tn = used[gid(i, NY - 1)], w = ((i < NX - 1 ? xs[i + 1] - xs[i] : 0) + (i > 0 ? xs[i] - xs[i - 1] : 0)) / 2; F[2 * tn] += Fh / W * w; F[2 * tn + 1] -= qv * w; }
  const corners = []; for (const cx of [1.4, 2.6]) for (const cy of [1.0, 2.2]) { const i = xs.findIndex((v) => Math.abs(v - cx) < 1e-9), j = ys.findIndex((v) => Math.abs(v - cy) < 1e-9); if (i >= 0 && j >= 0 && used[gid(i, j)] >= 0) corners.push(used[gid(i, j)]); }
  return { x, y, nn, q, ne: q.length / 4, fx, fy, F, E: 30e9, nu: 0.2, t: 0.2, W, H, prof, yProf: ys[jp], corners, Fh, qv, opening: [1.4, 1.0, 2.6, 2.2] };
}
function meshHole(lv, lam, dw) {
  const Wd = 0.25, S = Wd / 2, Lh = 0.25, a = dw * Wd / 2, nt = [4, 8, 12, 16, 24][lv], nr = [2, 4, 6, 8, 12][lv], ny2 = [2, 3, 4, 6, 8][lv], half = nt / 2;
  const X0 = [], Y0 = [], pid = (m, k) => m * (nr + 1) + k;
  for (let m = 0; m <= nt; m++) { const th = Math.PI / 2 * m / nt, ax = a * Math.cos(th), ay = a * Math.sin(th); let ex, ey; if (m <= half) { ex = S; ey = S * Math.tan(th); } else { ex = m === nt ? 0 : S / Math.tan(th); ey = S; }
    for (let k = 0; k <= nr; k++) { const g = Math.pow(k / nr, 1.45); X0.push(ax + (ex - ax) * g); Y0.push(ay + (ey - ay) * g); } }
  const Q = []; for (let m = 0; m < nt; m++) for (let k = 0; k < nr; k++) Q.push(pid(m, k), pid(m, k + 1), pid(m + 1, k + 1), pid(m + 1, k));
  const col = []; for (let c = 0; c <= half; c++) col.push(pid(nt - c, nr)); // дээд блокийн доод мөр — хуучин зангилаа
  const rows = [col]; for (let r = 1; r <= ny2; r++) { const row = []; for (let c = 0; c <= half; c++) { row.push(X0.length); X0.push(X0[col[c]]); Y0.push(S + (Lh - S) * r / ny2); } rows.push(row); }
  for (let r = 0; r < ny2; r++) for (let c = 0; c < half; c++) Q.push(rows[r][c], rows[r][c + 1], rows[r + 1][c + 1], rows[r + 1][c]);
  const nn = X0.length, x = Float64Array.from(X0), y = Float64Array.from(Y0), fx = new Uint8Array(nn), fy = new Uint8Array(nn), F = new Float64Array(2 * nn), s0 = 100e6 * lam, t = 0.01;
  for (let i = 0; i < nn; i++) { if (Math.abs(x[i]) < 1e-9) fx[i] = 1; if (Math.abs(y[i]) < 1e-9) fy[i] = 1; }
  const top = rows[ny2]; for (let c = 0; c <= half; c++) { const xl = c > 0 ? x[top[c]] - x[top[c - 1]] : 0, xr = c < half ? x[top[c + 1]] - x[top[c]] : 0; F[2 * top[c] + 1] += s0 * t * (xl + xr) / 2; }
  const prof = []; for (let k = 0; k <= nr; k++) prof.push(pid(0, k));
  const r2 = dw, Ktn = 3 - 3.14 * r2 + 3.667 * r2 * r2 - 1.527 * r2 ** 3, Ktg = Ktn / (1 - r2);
  return { x, y, nn, q: Int32Array.from(Q), ne: Q.length / 4, fx, fy, F, E: 210e9, nu: 0.3, t, W: S, H: Lh, quarter: true, kNode: pid(0, 0), prof, a, s0, Ktn, Ktg };
}
// Элемент: CST — гурвалжин (тогтмол деформац), Q4 — изопараметр 4 зангилаа (2×2 Гаусс). K — CSR, бодогч — Якобийн урьдчилсан нөхцөлтэй CG.
function feSolve(M, typ) {
  const nn = M.nn, nd = 2 * nn, d0 = M.E / (1 - M.nu * M.nu), D = [d0, d0 * M.nu, 0, d0 * M.nu, d0, 0, 0, 0, d0 * (1 - M.nu) / 2], t = M.t;
  const nb = Array.from({ length: nn }, () => []); const qn = M.q;
  for (let e = 0; e < M.ne; e++) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = qn[e * 4 + i], b = qn[e * 4 + j]; if (!nb[a].includes(b)) nb[a].push(b); }
  for (const l of nb) l.sort((a, b) => a - b);
  const rp = new Int32Array(nd + 1); for (let a = 0; a < nn; a++) { rp[2 * a + 1] = rp[2 * a] + 2 * nb[a].length; rp[2 * a + 2] = rp[2 * a + 1] + 2 * nb[a].length; }
  const nnz = rp[nd], ci = new Int32Array(nnz), va = new Float64Array(nnz);
  for (let a = 0; a < nn; a++) for (let r = 0; r < 2; r++) { let k = rp[2 * a + r]; for (const b of nb[a]) { ci[k++] = 2 * b; ci[k++] = 2 * b + 1; } }
  const scat = (nodes, ke, n) => { for (let i = 0; i < n; i++) { const a = nodes[i], la = nb[a]; for (let j = 0; j < n; j++) { const ps = la.indexOf(nodes[j]), b0 = rp[2 * a] + 2 * ps, b1 = rp[2 * a + 1] + 2 * ps, m = 2 * n;
    va[b0] += ke[(2 * i) * m + 2 * j]; va[b0 + 1] += ke[(2 * i) * m + 2 * j + 1]; va[b1] += ke[(2 * i + 1) * m + 2 * j]; va[b1 + 1] += ke[(2 * i + 1) * m + 2 * j + 1]; } } };
  const Bm = new Float64Array(24), DB = new Float64Array(24), ke = new Float64Array(64), G = 1 / Math.sqrt(3), GP = [[-G, -G], [G, -G], [G, G], [-G, G]], XI = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  function cstB(n3) { // B (3×6), талбай
    const [i, j, k] = n3, x = M.x, y = M.y, A2 = (x[j] - x[i]) * (y[k] - y[i]) - (x[k] - x[i]) * (y[j] - y[i]);
    const b = [y[j] - y[k], y[k] - y[i], y[i] - y[j]], c = [x[k] - x[j], x[i] - x[k], x[j] - x[i]];
    Bm.fill(0); for (let q = 0; q < 3; q++) { Bm[0 * 6 + 2 * q] = b[q] / A2; Bm[1 * 6 + 2 * q + 1] = c[q] / A2; Bm[2 * 6 + 2 * q] = c[q] / A2; Bm[2 * 6 + 2 * q + 1] = b[q] / A2; } return A2 / 2; }
  function q4B(nodes, xi, eta) { // B (3×8), det J
    const x = M.x, y = M.y; let j11 = 0, j12 = 0, j21 = 0, j22 = 0; const dNx = [0, 0, 0, 0], dNe = [0, 0, 0, 0];
    for (let q = 0; q < 4; q++) { dNx[q] = 0.25 * XI[q][0] * (1 + eta * XI[q][1]); dNe[q] = 0.25 * XI[q][1] * (1 + xi * XI[q][0]); const n = nodes[q]; j11 += dNx[q] * x[n]; j12 += dNx[q] * y[n]; j21 += dNe[q] * x[n]; j22 += dNe[q] * y[n]; }
    const dj = j11 * j22 - j12 * j21; Bm.fill(0);
    for (let q = 0; q < 4; q++) { const dx = (j22 * dNx[q] - j12 * dNe[q]) / dj, dy = (-j21 * dNx[q] + j11 * dNe[q]) / dj; Bm[2 * q] = dx; Bm[8 + 2 * q + 1] = dy; Bm[16 + 2 * q] = dy; Bm[16 + 2 * q + 1] = dx; }
    return dj; }
  const addBtDB = (n, w) => { const m = 2 * n; for (let r = 0; r < 3; r++) for (let c = 0; c < m; c++) DB[r * m + c] = D[r * 3] * Bm[c] + D[r * 3 + 1] * Bm[m + c] + D[r * 3 + 2] * Bm[2 * m + c];
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) ke[i * m + j] += w * (Bm[i] * DB[j] + Bm[m + i] * DB[m + j] + Bm[2 * m + i] * DB[2 * m + j]); };
  for (let e = 0; e < M.ne; e++) {
    const nd4 = [qn[e * 4], qn[e * 4 + 1], qn[e * 4 + 2], qn[e * 4 + 3]];
    if (typ === "cst") for (const tri of [[nd4[0], nd4[1], nd4[2]], [nd4[0], nd4[2], nd4[3]]]) { ke.fill(0); const A = cstB(tri); addBtDB(3, A * t); scat(tri, ke, 3); }
    else { ke.fill(0); for (const [xi, eta] of GP) { const dj = q4B(nd4, xi, eta); addBtDB(4, dj * t); } scat(nd4, ke, 4); }
  }
  // хилийн нөхцөл: мөр/багана тэглэж, диагональ 1
  const F = Float64Array.from(M.F), fixd = new Uint8Array(nd); for (let a = 0; a < nn; a++) { if (M.fx[a]) fixd[2 * a] = 1; if (M.fy[a]) fixd[2 * a + 1] = 1; }
  for (let r = 0; r < nd; r++) for (let k = rp[r]; k < rp[r + 1]; k++) if (fixd[r] || fixd[ci[k]]) va[k] = ci[k] === r ? 1 : 0;
  for (let r = 0; r < nd; r++) if (fixd[r]) F[r] = 0;
  // PCG
  const u = new Float64Array(nd), rr2 = Float64Array.from(F), Mi = new Float64Array(nd), z = new Float64Array(nd), pp = new Float64Array(nd), Ap = new Float64Array(nd);
  for (let r = 0; r < nd; r++) { for (let k = rp[r]; k < rp[r + 1]; k++) if (ci[k] === r) { Mi[r] = va[k] > 0 ? 1 / va[k] : 1; break; } }
  let rz = 0, fn = 0; for (let i = 0; i < nd; i++) { z[i] = Mi[i] * rr2[i]; pp[i] = z[i]; rz += rr2[i] * z[i]; fn += F[i] * F[i]; } fn = Math.sqrt(fn) || 1;
  let it = 0;
  for (; it < 6 * nd; it++) {
    let pAp = 0; for (let r = 0; r < nd; r++) { let s = 0; for (let k = rp[r]; k < rp[r + 1]; k++) s += va[k] * pp[ci[k]]; Ap[r] = s; pAp += pp[r] * s; }
    if (!(Math.abs(pAp) > 0)) break; const al = rz / pAp; let rn = 0;
    for (let i = 0; i < nd; i++) { u[i] += al * pp[i]; rr2[i] -= al * Ap[i]; rn += rr2[i] * rr2[i]; }
    if (Math.sqrt(rn) < 1e-10 * fn) { it++; break; }
    let rzn = 0; for (let i = 0; i < nd; i++) { z[i] = Mi[i] * rr2[i]; rzn += rr2[i] * z[i]; } const be = rzn / rz; rz = rzn; for (let i = 0; i < nd; i++) pp[i] = z[i] + be * pp[i];
  }
  // хүчдэл — зангилаанд дундажлана (Q4: Гауссын цэгээс экстраполяц)
  const sx = new Float64Array(nn), sy = new Float64Array(nn), sxy = new Float64Array(nn), wt = new Float64Array(nn), sg = [0, 0, 0];
  const strs = (n) => { const m = 2 * n; let e0 = 0, e1 = 0, e2 = 0; for (let c = 0; c < m; c++) { e0 += Bm[c] * ue[c]; e1 += Bm[m + c] * ue[c]; e2 += Bm[2 * m + c] * ue[c]; } sg[0] = D[0] * e0 + D[1] * e1; sg[1] = D[3] * e0 + D[4] * e1; sg[2] = D[8] * e2; };
  const ue = new Float64Array(8), gs = new Float64Array(12), S3 = Math.sqrt(3);
  for (let e = 0; e < M.ne; e++) {
    const nd4 = [qn[e * 4], qn[e * 4 + 1], qn[e * 4 + 2], qn[e * 4 + 3]];
    if (typ === "cst") for (const tri of [[nd4[0], nd4[1], nd4[2]], [nd4[0], nd4[2], nd4[3]]]) { const A = cstB(tri); for (let q = 0; q < 3; q++) { ue[2 * q] = u[2 * tri[q]]; ue[2 * q + 1] = u[2 * tri[q] + 1]; } strs(3); for (const n of tri) { sx[n] += sg[0] * A; sy[n] += sg[1] * A; sxy[n] += sg[2] * A; wt[n] += A; } }
    else { for (let q = 0; q < 4; q++) { ue[2 * q] = u[2 * nd4[q]]; ue[2 * q + 1] = u[2 * nd4[q] + 1]; }
      GP.forEach(([xi, eta], g) => { q4B(nd4, xi, eta); strs(4); gs[g * 3] = sg[0]; gs[g * 3 + 1] = sg[1]; gs[g * 3 + 2] = sg[2]; });
      for (let q = 0; q < 4; q++) { const a = S3 * XI[q][0], b = S3 * XI[q][1]; let v0 = 0, v1 = 0, v2 = 0; for (let g = 0; g < 4; g++) { const N = 0.25 * (1 + a * XI[g][0]) * (1 + b * XI[g][1]); v0 += N * gs[g * 3]; v1 += N * gs[g * 3 + 1]; v2 += N * gs[g * 3 + 2]; }
        const n = nd4[q]; sx[n] += v0; sy[n] += v1; sxy[n] += v2; wt[n] += 1; } }
  }
  const vm = new Float64Array(nn); for (let n = 0; n < nn; n++) { const w = wt[n] || 1; sx[n] /= w; sy[n] /= w; sxy[n] /= w; vm[n] = Math.sqrt(sx[n] * sx[n] - sx[n] * sy[n] + sy[n] * sy[n] + 3 * sxy[n] * sxy[n]); }
  return { u, sx, sy, sxy, vm, it, nd, nfree: nd - fixd.reduce((s, v) => s + v, 0), nel: typ === "cst" ? 2 * M.ne : M.ne };
}
const PLT = (X) => {
  const p = X.p;
  const GEO = { hole: "Нүхтэй хавтан (суналт)", deep: "Өндөр дам нуруу (L/h = 2)", wall: "Цонхтой хана (хажуугийн ачаа)" };
  const FLD = { vm: ["σvM", "фон Мизес"], sx: ["σx", "хэвтээ хүчдэл"], sy: ["σy", "босоо хүчдэл"], sxy: ["τxy", "шүргэх хүчдэл"], u: ["|u|", "шилжилт"] };
  let Mh = null, R = null, gG = null, mesh = null, wire = null, outl = null, dirty = true, drawn = false, conv = { cst: [], q4: [] }, study = null, geoKey = "", lay = null, recN = 0, lastRes = null;
  const leg = cplane(2.3, 6.0, 360); X.add(leg.mesh, 5.45, 4.3, 0.05); X.tag(leg.mesh, "Өнгөний шкал (МПа)"); hall(X, { cx: 4.5 });
  X.add(X.box(0.1, 1.3, 0.1, X.mat("#64748b", { m: 0.5 })), 5.45, 0, 0.0); // шкалын тулгуур
  const lbM = X.label("", [0, -50, 0], { cls: "hot" }), lbL = X.label("", [0, -50, 0]), lbS = X.label("", [0, -50, 0]), lbT = X.label("", [0, -50, 0], { cls: "big" });
  const arrs = Array.from({ length: 14 }, () => arrow(X, "#dc2626", 0.045)), pin = arrow(X, "#111827", 0.022); // pin — хамгийн их утгын цэгийг заана
  function layout(g) { // дэлгэцийн масштаб, байрлал
    if (g === "deep") return { Sd: 3.2, ox: -5.8, oy: 1.25, cam: [[-0.8, 6.0, 15.8], [-0.8, 3.5, 0]] };
    if (g === "wall") return { Sd: 2.0, ox: -5.0, oy: 0.7, cam: [[-0.6, 6.2, 16.4], [-0.6, 3.9, 0]] };
    return { Sd: 12, ox: -0.9, oy: 4.85, cam: [[0.3, 7.0, 17.6], [0.3, 5.5, 0]] };
  }
  function scene() { // загварын орчин: тулгуур, хүрээ, атгуур
    kill(gG); gG = new T.Group(); X.g.add(gG); const g = p.geo, L0 = layout(g); lay = L0;
    const stl = X.mat("#475569", { m: 0.55, r: 0.4 }), dk = X.mat("#1f2937", { m: 0.5, r: 0.45 }), conc = X.mat("#a8a29e", { r: 0.9 });
    const add = (m, x, y, z) => { m.position.set(x, y, z); gG.add(m); return m; };
    if (g === "deep") {
      const w = 3.0 * L0.Sd; for (const [x, nm] of [[L0.ox + 0.24, "Нугасан тулгуур (0.15 м даралтын хавтан)"], [L0.ox + w - 0.24, "Булт тулгуур"]]) { X.tag(add(X.box(0.62, L0.oy - 0.06, 1.1, stl), x, 0, 0), nm); add(X.box(0.5, 0.06, 0.8, dk), x, L0.oy - 0.06, 0); }
      add(X.box(w + 0.2, 0.08, 0.55, dk), L0.ox + w / 2, L0.oy + 1.5 * L0.Sd + 0.02, 0);
    } else if (g === "wall") {
      X.tag(add(X.box(4.0 * L0.Sd + 1.4, L0.oy, 1.8, conc), L0.ox + 2.0 * L0.Sd, 0, 0), "Суурь (хатуу бэхэлгээ)");
      add(X.box(4.0 * L0.Sd + 0.1, 0.12, 0.5, stl), L0.ox + 2.0 * L0.Sd, L0.oy + 3.0 * L0.Sd + 0.01, 0);
    } else {
      const cx = L0.ox, yb = L0.oy - 3.0, yt = L0.oy + 3.0;
      X.tag(add(X.box(5.6, 0.62, 2.2, X.mat("#1e3a8a", { m: 0.4, r: 0.45 })), cx, 0, 0), "Бүх нийтийн туршилтын машин (UTM) 250 кН");
      for (const s of [-1, 1]) add(X.cyl(0.17, 0.17, 9.1, X.mat("#cbd5e1", { m: 0.85, r: 0.25 })), cx + s * 2.3, 0.62, 0);
      X.tag(add(X.box(5.6, 0.62, 1.3, X.mat("#1e3a8a", { m: 0.4, r: 0.45 })), cx, 9.72, 0), "Хөдлөх хөндлөвч");
      X.tag(add(X.box(1.5, 0.95, 0.75, dk), cx, yb - 0.9, 0), "Шаантаган атгуур"); add(X.box(1.5, 0.95, 0.75, dk), cx, yt - 0.05, 0);
      add(X.cyl(0.16, 0.16, yb - 0.9 - 0.62, stl), cx, 0.62, 0); add(X.cyl(0.16, 0.16, 9.72 - yt - 0.9, stl), cx, yt + 0.9, 0);
    }
    shadow(gG); X.view(L0.cam[0], L0.cam[1]);
  }
  function rebuildMesh() { // торыг шинээр үүсгэж дэлгэцийн геометрийг бэлтгэнэ
    const lv = +p.lvl - 1, lam = +p.lam;
    Mh = p.geo === "deep" ? meshDeep(lv, lam) : p.geo === "wall" ? meshWall(lv, lam) : meshHole(lv, lam, +p.dw);
    R = feSolve(Mh, p.el);
    kill(mesh); kill(wire); kill(outl);
    const cp = Mh.quarter ? 4 : 1, nd = Mh.nn * cp, tris = [], edges = new Map();
    for (let c = 0; c < cp; c++) { const o = c * Mh.nn; for (let e = 0; e < Mh.ne; e++) { const a = Mh.q[e * 4] + o, b = Mh.q[e * 4 + 1] + o, cc = Mh.q[e * 4 + 2] + o, d = Mh.q[e * 4 + 3] + o; tris.push(a, b, cc, a, cc, d);
      for (const [u, v] of [[a, b], [b, cc], [cc, d], [d, a]]) { const k = Math.min(u, v) * nd + Math.max(u, v); edges.set(k, (edges.get(k) || 0) + 1); } } }
    if (p.el === "cst") for (let c = 0; c < cp; c++) { const o = c * Mh.nn; for (let e = 0; e < Mh.ne; e++) { const a = Mh.q[e * 4] + o, cc = Mh.q[e * 4 + 2] + o, k = Math.min(a, cc) * nd + Math.max(a, cc); if (!edges.has(k)) edges.set(k, 2); } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(nd * 3), 3)); g.setAttribute("color", new T.BufferAttribute(new Float32Array(nd * 3), 3)); g.setIndex(tris);
    mesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })); mesh.frustumCulled = false; X.g.add(mesh); X.tag(mesh, "FEM тор — өнгө нь сонгосон хүчдэлийн утга");
    const ek = [...edges.keys()], bk = ek.filter((k) => edges.get(k) === 1);
    const lg = (keys) => { const a = new Float32Array(keys.length * 6), idx = new Int32Array(keys.length * 2); keys.forEach((k, i) => { idx[2 * i] = Math.floor(k / nd); idx[2 * i + 1] = k % nd; }); const ge = new T.BufferGeometry(); ge.setAttribute("position", new T.BufferAttribute(a, 3)); ge.userData.idx = idx; return ge; };
    wire = new T.LineSegments(lg(ek), new T.LineBasicMaterial({ color: X.col("#0f172a"), transparent: true, opacity: 0.42, toneMapped: false })); wire.frustumCulled = false; wire.renderOrder = 2; X.g.add(wire);
    outl = new T.LineSegments(lg(bk), new T.LineBasicMaterial({ color: X.col("#475569"), toneMapped: false })); outl.frustumCulled = false; X.g.add(outl);
    post(); dirty = false; drawn = false;
  }
  function measure(M2, R2) { // нийлэлтийн хэмжигдэхүүн (МПа)
    if (p.geo === "hole") return R2.sy[M2.kNode] / 1e6;
    if (p.geo === "deep") return R2.sx[M2.kNode] / 1e6;
    let m = 0; for (const i of M2.corners) m = Math.max(m, R2.vm[i]); return m / 1e6; // цонхны (дотогш орсон) өнцгүүд
  }
  function refVal() { if (p.geo === "hole") return Mh.Ktg * Mh.s0 / 1e6; if (p.geo === "deep") return Mh.Mmid * (Mh.H / 2) / Mh.I / 1e6; return null; }
  function post() {
    const sm = measure(Mh, R), ref = refVal(), nel = R.nel;
    const arr = conv[p.el], ex = arr.findIndex((q) => q[0] === nel); if (ex >= 0) arr[ex] = [nel, sm]; else arr.push([nel, sm]); arr.sort((a, b) => a[0] - b[0]);
    let um = 0; for (let i = 0; i < Mh.nn; i++) um = Math.max(um, Math.hypot(R.u[2 * i], R.u[2 * i + 1]));
    lastRes = { sm, ref, nel, um, it: R.it, dof: R.nd, nfree: R.nfree };
    chart(); X.step(1);
    const er = ref ? (sm - ref) / ref * 100 : null;
    if (p.geo === "hole") { X.result(`Нүхний ирмэг (θ = 90°) дээр σ<sub>y,max</sub> = <b>${nf(sm, 1)} МПа</b> → K<sub>t</sub> = σ<sub>max</sub>/σ<sub>0</sub> = <b>${nf(sm / (Mh.s0 / 1e6), 2)}</b>. Петерсон (d/W = ${p.dw}): K<sub>t,gross</sub> = ${nf(Mh.Ktg, 2)} (K<sub>t,net</sub> = ${nf(Mh.Ktn, 2)}), Кирш (хязгааргүй хавтан): 3.00. Алдаа ${nfs(er, 1)} % · ${p.el === "cst" ? "CST" : "Q4"}, ${nel} элемент, ${R.nd} ЧЗ, CG ${R.it} давталт.`); X.step(2); }
    else if (p.geo === "deep") X.result(`Доод ирмэгийн дунд σ<sub>x</sub> = <b>${nf(sm, 2)} МПа</b>; Навьегийн томьёо (σ = M·y/I, M = ${nf(Mh.Mmid / 1e3, 0)} кН·м) ${nf(ref, 2)} МПа → зөрүү ${nfs(er, 0)} %. L/h = 2 үед хавтгай огтлолын таамаглал биелэхгүй: хүчдэл шугаман бус тархаж, доод бүсэд төвлөрнө (ACI 318 / EN 1992 «гүн дам нуруу» — тулгуур-татуургын загвар шаардана). ${nel} элемент, ${R.nd} ЧЗ.`);
    else { let vb = 0; for (let i = 0; i < Mh.nn; i++) if (Mh.y[i] < 1e-9) vb = Math.max(vb, R.vm[i]);
      X.result(`Цонхны өнцөгт σ<sub>vM</sub> = <b>${nf(sm, 2)} МПа</b> — дотогш орсон өнцөг (re-entrant corner) нь онолын хувьд <b>сингуляр</b> цэг тул тор нарийсах тусам σ<sub>max</sub> нийлэхгүй өснө (суурийн хатуу бэхэлгээний булан ч мөн сингуляр: σ<sub>vM</sub> = ${nf(vb / 1e6, 2)} МПа); зураг төсөлд өнцгийн ташуу арматурыг тавина. Цонхны доорх огтлолд (y ≈ ${nf(Mh.yProf, 2)} м) σ<sub>y</sub> нь Бернулли–Навьегийн −N/A ∓ M·x/I шугаман тархалтаас мэдэгдэхүйц зөрнө (график: огтлол) — нүхтэй хана нь D-муж, тулгуур-татуургын загвараар зохион бүтээнэ. ${nel} элемент, ${R.nd} ЧЗ.`); }
  }
  function chart() {
    const g = p.geo, prof = p.ch === "prof";
    if (!prof) {
      X.chartCfg({ x: "Элементийн тоо", y: (g === "hole" ? "σy (нүхний ирмэг)" : g === "deep" ? "σx (доод ирмэг)" : "σvM (цонхны өнцөг)") + ", МПа", type: "both", series: [{ n: "CST", c: "#e11d48" }, { n: "Q4", c: "#2563eb" }],
        lines: refVal() ? [{ y: refVal(), n: g === "hole" ? "Петерсон K_t·σ₀" : "Навье M·y/I", c: "#16a34a" }] : [], xr: undefined, yr: undefined });
      X.plotSet(0, conv.cst.slice()); X.plotSet(1, conv.q4.slice()); return;
    }
    const fem = [], an = [];
    if (g === "hole") { const s0 = Mh.s0 / 1e6, a = Mh.a; for (const n of Mh.prof) fem.push([+(Mh.x[n] * 1000).toFixed(2), +(R.sy[n] / 1e6).toFixed(2)]);
      for (let i = 0; i <= 30; i++) { const xx = a + (Mh.W - a) * i / 30, rr = a / xx; an.push([+(xx * 1000).toFixed(2), +(s0 * (1 + rr * rr / 2 + 1.5 * rr ** 4)).toFixed(2)]); }
      X.chartCfg({ x: "x (нүхний төвөөс), мм", y: "σy, МПа", type: "line", series: [{ n: "FEM", c: "#2563eb" }, { n: "Кирш (хязгааргүй хавтан)", c: "#e11d48" }], lines: [{ y: s0, n: "σ₀", c: "#64748b" }] });
    } else if (g === "deep") { for (const n of Mh.prof) fem.push([+Mh.y[n].toFixed(3), +(R.sx[n] / 1e6).toFixed(3)]);
      for (let i = 0; i <= 20; i++) { const yy = Mh.H * i / 20; an.push([+yy.toFixed(3), +(-Mh.Mmid * (yy - Mh.H / 2) / Mh.I / 1e6).toFixed(3)]); }
      X.chartCfg({ x: "y (доод ирмэгээс), м", y: "σx (L/2 огтлол), МПа", type: "line", series: [{ n: "FEM", c: "#2563eb" }, { n: "Навье σ = −M·y/I", c: "#e11d48" }], lines: [] });
    } else { const A = Mh.W * Mh.t, Iw = Mh.t * Mh.W ** 3 / 12, N = Mh.qv * Mh.W, Mb = Mh.Fh * (Mh.H - Mh.yProf); for (const n of Mh.prof) fem.push([+Mh.x[n].toFixed(3), +(R.sy[n] / 1e6).toFixed(3)]);
      for (let i = 0; i <= 20; i++) { const xx = Mh.W * i / 20; an.push([+xx.toFixed(3), +((-N / A - Mb * (xx - Mh.W / 2) / Iw) / 1e6).toFixed(3)]); }
      X.chartCfg({ x: `x (y = ${nf(Mh.yProf, 2)} м огтлол), м`, y: "σy, МПа", type: "line", series: [{ n: "FEM", c: "#2563eb" }, { n: "−N/A ∓ M·x/I", c: "#e11d48" }], lines: [] });
    }
    fem.sort((a, b) => a[0] - b[0]); X.plotSet(0, fem); X.plotSet(1, an);
  }
  function fieldVal(n, c) { const f = p.fld; if (f === "u") return Math.hypot(R.u[2 * n], R.u[2 * n + 1]) * 1000; const v = (f === "vm" ? R.vm : f === "sx" ? R.sx : f === "sy" ? R.sy : R.sxy)[n] / 1e6; return f === "sxy" && (c === 1 || c === 3) ? -v : v; }
  function draw() {
    if (!mesh || !R) return;
    const L0 = lay, cp = Mh.quarter ? 4 : 1, nn = Mh.nn, pa = mesh.geometry.attributes.position.array, ca = mesh.geometry.attributes.color.array, sgx = [1, -1, -1, 1], sgy = [1, 1, -1, -1];
    let vmin = Infinity, vmax = -Infinity, um = 0, imx = 0; for (let n = 0; n < nn; n++) { const v = fieldVal(n, 0); if (v < vmin) vmin = v; if (v > vmax) { vmax = v; imx = n; } um = Math.max(um, Math.hypot(R.u[2 * n], R.u[2 * n + 1])); }
    if (p.fld === "sxy") { const m = Math.max(Math.abs(vmin), Math.abs(vmax)); vmin = -m; vmax = m; }
    const span = vmax - vmin > 1e-12 ? vmax - vmin : 1, dsc = p.def && um > 0 ? (Mh.quarter ? 0.22 : 0.32) / (um * L0.Sd) : 0;
    for (let c = 0; c < cp; c++) for (let n = 0; n < nn; n++) { const d = c * nn + n, sx = sgx[c], sy = sgy[c], xm = Mh.x[n] * sx, ym = Mh.y[n] * sy, ux = R.u[2 * n] * sx, uy = R.u[2 * n + 1] * sy;
      pa[d * 3] = L0.ox + (xm + ux * dsc) * L0.Sd; pa[d * 3 + 1] = L0.oy + (ym + uy * dsc) * L0.Sd; pa[d * 3 + 2] = 0.02;
      const col = turbo((fieldVal(n, c) - vmin) / span); ca[d * 3] = lin(col[0]); ca[d * 3 + 1] = lin(col[1]); ca[d * 3 + 2] = lin(col[2]); }
    mesh.geometry.attributes.position.needsUpdate = mesh.geometry.attributes.color.needsUpdate = true;
    const fill = (ln, def) => { const a = ln.geometry.attributes.position.array, idx = ln.geometry.userData.idx; for (let i = 0; i < idx.length; i++) { const d = idx[i], c = Math.floor(d / nn), n = d % nn, sx = sgx[c], sy = sgy[c];
      a[i * 3] = L0.ox + (Mh.x[n] * sx + (def ? R.u[2 * n] * sx * dsc : 0)) * L0.Sd; a[i * 3 + 1] = L0.oy + (Mh.y[n] * sy + (def ? R.u[2 * n + 1] * sy * dsc : 0)) * L0.Sd; a[i * 3 + 2] = def ? 0.03 : 0.0; } ln.geometry.attributes.position.needsUpdate = true; };
    fill(wire, true); fill(outl, false); outl.visible = dsc > 0; wire.visible = !!p.wire;
    // шкал
    const c = leg.ctx, W = leg.W, H = leg.H; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.strokeRect(1, 1, W - 2, H - 2);
    const [nm] = FLD[p.fld]; tx(c, nm + (p.fld === "u" ? ", мм" : ", МПа"), W / 2, 42, { s: 38, w: 800, c: "#0f172a", a: "center" });
    const y0 = 92, y1 = H - 66, bx = 26, bw = 78; for (let y = y0; y <= y1; y++) { c.fillStyle = hexOf(turbo(1 - (y - y0) / (y1 - y0))); c.fillRect(bx, y, bw, 1.5); } c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(bx, y0, bw, y1 - y0);
    for (let k = 0; k <= 6; k++) { const f = k / 6, yy = lerp(y1, y0, f), v = vmin + span * f; c.fillStyle = "#334155"; c.fillRect(bx + bw, yy - 1.5, 14, 3); tx(c, Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2), bx + bw + 22, yy, { s: 36, w: 800, c: "#0f172a" }); }
    tx(c, p.el === "cst" ? "CST" : "Q4", W / 2, H - 28, { s: 32, w: 800, c: "#475569", a: "center" }); leg.refresh();
    // шошго (заагч сумтай), ачааны сумнууд
    const xm = Mh.x[imx], ym = Mh.y[imx], mx0 = L0.ox + (xm + R.u[2 * imx] * dsc) * L0.Sd, my0 = L0.oy + (ym + R.u[2 * imx + 1] * dsc) * L0.Sd;
    pin.set(mx0, my0 + 0.62, 0.12, 0, -1, 0, 0.56, 0.16); lbM.pos[0] = mx0; lbM.pos[1] = my0 + 0.86; lbM.pos[2] = 0.12; setL(lbM, `${FLD[p.fld][0]}max = ${nf(vmax, 1)} ${p.fld === "u" ? "мм" : "МПа"}`);
    let ai = 0; const A = (x, y, dx, dy, len) => { const a = arrs[ai++]; if (a) a.set(x, y, 0.15, dx, dy, 0, len, 0.16); };
    lbS.pos[2] = 0; lbL.pos[2] = 0;
    if (p.geo === "deep") { const w = 3.0 * L0.Sd, yt = L0.oy + 1.5 * L0.Sd + 0.12; for (let i = 0; i < 10; i++) A(L0.ox + w * (i + 0.5) / 10, yt + 0.7, 0, -1, 0.6); lbL.pos[0] = L0.ox + w / 2; lbL.pos[1] = yt + 1.0; setL(lbL, `q = ${nf(300 * p.lam, 0)} кН/м`); lbS.pos[0] = L0.ox + 0.3; lbS.pos[1] = L0.oy - 0.5; setL(lbS, "t = 250 мм, C25/30"); }
    else if (p.geo === "wall") { const w = 4.0 * L0.Sd, yt = L0.oy + 3.0 * L0.Sd + 0.14; A(L0.ox - 1.5, yt - 0.25, 1, 0, 1.4); for (let i = 0; i < 6; i++) A(L0.ox + w * (i + 0.5) / 6, yt + 0.55, 0, -1, 0.5); lbL.pos[0] = L0.ox - 0.6; lbL.pos[1] = yt + 0.15; setL(lbL, `F = ${nf(400 * p.lam, 0)} кН, q = ${nf(150 * p.lam, 0)} кН/м`); lbS.pos[0] = L0.ox + w / 2; lbS.pos[1] = L0.oy - 0.15; setL(lbS, "Хатуу бэхэлсэн суурь · t = 200 мм"); }
    else { const yt = L0.oy + 3.0, yb = L0.oy - 3.0; for (const s of [-1.1, 1.1]) { A(L0.ox + s, yt + 0.1, 0, 1, 0.9); A(L0.ox + s, yb - 0.1, 0, -1, 0.9); } lbL.pos[0] = L0.ox + 1.6; lbL.pos[1] = yt + 1.15; setL(lbL, `σ₀ = ${nf(100 * p.lam, 0)} МПа`); lbS.pos[0] = L0.ox - 4.6; lbS.pos[1] = 2.2; lbS.pos[2] = 0.5; setL(lbS, `W = 250 мм, d = ${nf(+p.dw * 250, 0)} мм, t = 10 мм (S355)`); }
    for (; ai < arrs.length; ai++) arrs[ai].set(0, 0, 0, 0, 0, 0, 0);
    lbT.pos[0] = L0.ox + (p.geo === "hole" ? 0 : Mh.W * L0.Sd / 2); lbT.pos[1] = p.geo === "hole" ? 11.0 : L0.oy + Mh.H * L0.Sd + (p.geo === "deep" ? 1.55 : 1.2); lbT.pos[2] = 0;
    setL(lbT, `${p.el === "cst" ? "CST" : "Q4"} · ${R.nel} элемент · ${R.nd} ЧЗ · хэв гажилт ×${nf(dsc, 0)}`);
    drawn = true;
  }
  const I = {
    title: "Хавтгай хүчдэлийн төгсгөлөг элементийн шинжилгээ (FEM)",
    goal: "Хавтгай хүчдэлийн бодлогыг <b>CST</b> ба <b>Q4</b> элементээр бодож (торын генераци → K-ийн угсралт → PCG бодогч → хүчдэлийг зангилаанд дундажлах) фон Мизесийн ба σ<sub>x</sub>, σ<sub>y</sub>, τ<sub>xy</sub>-ийн өнгөт зургийг байгуулах; нүхтэй хавтангийн <b>хүчдэлийн төвлөрлийн коэффициент K<sub>t</sub> ≈ 3</b>, өндөр дам нурууны шугаман бус хүчдэлийн тархалт, цонхны өнцгийн сингуляр байдлыг судалж, <b>торын нийлэлтийг</b> (σ<sub>max</sub> – элементийн тоо) үнэлэх.",
    kit: ["FEM бодогч: CST (3 зангилаа) ба Q4 (4 зангилаа, 2×2 Гаусс)", "Торын генератор: бүтэцлэгдсэн тор, нүхний эргэн тойронд туйлын тор (ирмэг рүү нягтарсан)", "Шугаман тэгшитгэлийн бодогч: CSR сийрэг матриц + Якобийн урьдчилсан нөхцөлтэй коньюгат градиент", "Бүх нийтийн туршилтын машин (UTM), ган хавтан S355 250×500×10 мм", "Өндөр дам нуруу 3.0×1.5×0.25 м, хана 4.0×3.0×0.2 м (C25/30)"],
    theory: "<p><b>Хавтгай хүчдэл</b> (σ<sub>z</sub> = 0): σ = D·ε, D = E/(1−ν²)·[[1, ν, 0], [ν, 1, 0], [0, 0, (1−ν)/2]]; ε = B·u<sub>e</sub>.</p>" +
      "<p><b>CST</b>: B тогтмол → k<sub>e</sub> = t·A·BᵀDB (элемент дотор хүчдэл тогтмол — нийлэлт удаан). <b>Q4</b>: N<sub>i</sub> = ¼(1+ξξ<sub>i</sub>)(1+ηη<sub>i</sub>), k<sub>e</sub> = Σ t·BᵀDB·det J (2×2 Гаусс); хүчдэлийг Гауссын цэгээс зангилаа руу экстраполяцлана.</p>" +
      "<p><b>Нүхтэй хавтан</b> (Кирш, хязгааргүй хавтан): σ<sub>y</sub>(x, 0) = σ<sub>0</sub>[1 + a²/(2x²) + 3a⁴/(2x⁴)] → нүхний ирмэгт <b>K<sub>t</sub> = 3</b>. Төгсгөлөг өргөнд (Петерсон): K<sub>t,net</sub> = 3 − 3.14(d/W) + 3.667(d/W)² − 1.527(d/W)³, K<sub>t,gross</sub> = K<sub>t,net</sub>/(1 − d/W). Тэгш хэмийг ашиглан ¼ хэсгийг бодно (x = 0: u = 0, y = 0: v = 0).</p>" +
      "<p><b>Өндөр дам нуруу</b> (L/h ≤ 2–3): Бернулли–Навьегийн σ = M·y/I хүчинтэй биш. <b>Фон Мизес</b>: σ<sub>vM</sub> = √(σ<sub>x</sub>² − σ<sub>x</sub>σ<sub>y</sub> + σ<sub>y</sub>² + 3τ<sub>xy</sub>²). Нийлэлт: тор нарийсахад σ<sub>max</sub> тогтвортой утга руу ойртох ёстой; дотогш орсон өнцөгт (цонх) хүчдэл ∞ (сингуляр) тул нийлэхгүй.</p>",
    safety: "UTM дээр дээж суулгахдаа атгуурын шаантгийг тэгш, тэнхлэгт нь чангална — хазгай суулгавал нэмэлт гулзайлт үүснэ. Ган хавтан тасрахад их энерги ялгардаг тул хамгаалалтын хаалгыг хаана. FEM-ийн үр дүнг (ялангуяа сингуляр цэгийн утга) шууд норм болгон ашиглахгүй — торын нийлэлт, гар тооцоогоор заавал баталгаажуулна.",
    steps: ["Загвар (нүхтэй хавтан, өндөр дам нуруу, цонхтой хана) ба элементийн төрлийг (CST / Q4) сонго.", "Торын нягтыг өөрчилж K·u = F-ийг бод; фон Мизесийн / σ-ийн өнгөт зургийг шинжил.", "Хүчдэлийн төвлөрлийн цэгийг олж K<sub>t</sub> = σ<sub>max</sub>/σ<sub>0</sub>-ийг Кирш, Петерсоны утгатай харьцуул.", "«Нийлэлтийн судалгаа» — элементийн тоо нэмэхэд σ<sub>max</sub> хэрхэн нийлэхийг CST ба Q4-өөр харьцуул.", "Огтлолын хүчдэлийн тархалтыг (график: огтлол) аналитик шийдтэй харьцуулж «Бүртгэх»."],
    params: [
      { k: "geo", n: "Загвар", opts: Object.entries(GEO).map(([k, v]) => [k, v]), v: "hole" },
      { k: "el", n: "Элементийн төрөл", opts: [["q4", "Q4 — 4 зангилаат изопараметр"], ["cst", "CST — тогтмол деформацтай гурвалжин"]], v: "q4" },
      { k: "lvl", n: "Торын нягт", opts: [[1, "1 — бүдүүн"], [2, "2"], [3, "3 — дунд"], [4, "4"], [5, "5 — нарийн (≤ 1000 ЧЗ)"]], v: 4 },
      { k: "dw", n: "Нүхний харьцаа d/W (нүхтэй хавтан)", opts: [[0.1, "0.1"], [0.2, "0.2"], [0.3, "0.3"], [0.4, "0.4"]], v: 0.2 },
      { k: "lam", n: "Ачааллын коэффициент λ", u: "", min: 0.2, max: 2, step: 0.1, v: 1 },
      { k: "fld", n: "Өнгөт зураг", opts: Object.entries(FLD).map(([k, v]) => [k, `${v[0]} — ${v[1]}`]), v: "vm" },
      { k: "def", n: "Хэв гажсан тор (өсгөсөн)", bool: true, v: true },
      { k: "wire", n: "Торын шугам", bool: true, v: true },
      { k: "ch", n: "График", opts: [["conv", "Нийлэлт: σ_max – элементийн тоо"], ["prof", "Огтлолын хүчдэл: FEM ба аналитик"]], v: "conv" },
    ],
    actions: [{ k: "solve", n: "Бодох ба дүгнэх", icon: "play", pri: true }, { k: "conv", n: "Нийлэлтийн судалгаа", icon: "plus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Элементийн тоо", y: "σ_max, МПа", type: "both", series: [{ n: "CST", c: "#e11d48" }, { n: "Q4", c: "#2563eb" }] },
    cols: ["Загвар", "Элемент", "N_эл", "ЧЗ", "σ_max, МПа", "Онол, МПа", "Алдаа, %"],
    view: { pos: [0.3, 7.0, 17.6], target: [0.3, 5.5, 0] },
    reset() { X.clearRows(); X.result(null); conv = { cst: [], q4: [] }; study = null; geoKey = p.geo + "|" + p.dw; scene(); rebuildMesh(); draw(); },
    onParam(k) {
      if (k === "fld" || k === "def" || k === "wire") { drawn = false; return; }
      if (k === "ch") { chart(); if (p.ch === "prof") X.step(4); return; }
      if (k === "geo" || k === "dw") { const key = p.geo + "|" + p.dw; if (key !== geoKey) { geoKey = key; conv = { cst: [], q4: [] }; } if (k === "geo") { X.step(0); scene(); } }
      if (k === "el") X.step(0);
      if (k === "lam") { conv = { cst: [], q4: [] }; }
      study = null; dirty = true;
    },
    onAction(k) {
      if (dirty) { rebuildMesh(); drawn = false; }
      if (k === "solve") { rebuildMesh(); draw(); }
      else if (k === "conv") { study = { lv: 1, el: p.el, keep: +p.lvl }; X.step(3); X.note("Нийлэлтийн судалгаа: 1…5 нягтын торыг дараалан бодож байна"); }
      else if (k === "rec" && lastRes) { recN++; const er = lastRes.ref ? (lastRes.sm - lastRes.ref) / lastRes.ref * 100 : null; X.row([GEO[p.geo].split(" (")[0], p.el === "cst" ? "CST" : "Q4", lastRes.nel, lastRes.dof, +lastRes.sm.toFixed(2), lastRes.ref ? +lastRes.ref.toFixed(2) : "—", er != null ? +er.toFixed(1) : "—"]); if (recN >= 2) X.step(4); }
    },
    tick() {
      if (study) { // нэг кадрт нэг тор
        const lv = study.lv; X.setParam("lvl", lv); rebuildMesh(); drawn = false; study.lv++;
        if (study.lv > 5) { const keep = study.keep; study = null; X.setParam("lvl", keep); rebuildMesh(); X.note("Нийлэлтийн судалгаа дууслаа"); }
      } else if (dirty) { rebuildMesh(); drawn = false; }
      if (!drawn) draw();
    },
    read() { if (!lastRes) return []; const er = lastRes.ref ? (lastRes.sm - lastRes.ref) / lastRes.ref * 100 : null; return [["Элемент / ЧЗ", `${lastRes.nel} / ${lastRes.dof}`], ["CG давталт", String(lastRes.it)], [p.geo === "hole" ? "σy (нүхний ирмэг)" : p.geo === "deep" ? "σx (доод, L/2)" : "σvM (цонхны өнцөг)", nf(lastRes.sm, 2), "МПа"], [p.geo === "hole" ? "Петерсон K_t·σ₀" : p.geo === "deep" ? "Навье M·y/I" : "Онолын утга", lastRes.ref ? nf(lastRes.ref, 2) : "сингуляр", lastRes.ref ? "МПа" : ""], ["Алдаа", er != null ? nfs(er, 1) : "—", er != null ? "%" : ""], ...(p.geo === "hole" ? [["K_t (FEM)", nf(lastRes.sm / (100 * p.lam), 3)]] : []), ["|u|max", nf(lastRes.um * 1000, 3), "мм"]]; },
    busy: () => !!study,
    snap: () => ({ conv }),
    load(s) { if (s && s.conv && Array.isArray(s.conv.cst)) { conv = { cst: s.conv.cst.slice(0, 20), q4: (s.conv.q4 || []).slice(0, 20) }; chart(); } },
  };
  return I;
};

/* ======================= dyn — модаль шинжилгээ, Ньюмарк-β, суурийн тусгаарлалт (LRB), TMD ======================= */
// Якобийн эргүүлгийн арга: симметрик A (n×n) → хувийн утга, вектор (V-ийн багана)
function jacobi(A0, n) {
  const A = Float64Array.from(A0), V = new Float64Array(n * n); for (let i = 0; i < n; i++) V[i * n + i] = 1;
  let dn = 0; for (let i = 0; i < n; i++) dn += A[i * n + i] ** 2;
  for (let sw = 0; sw < 100; sw++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i * n + j] ** 2;
    if (off <= 1e-24 * dn) break;
    for (let P = 0; P < n; P++) for (let q = P + 1; q < n; q++) {
      const apq = A[P * n + q]; if (Math.abs(apq) < 1e-300) continue;
      const th = (A[q * n + q] - A[P * n + P]) / (2 * apq), t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const akp = A[k * n + P], akq = A[k * n + q]; A[k * n + P] = c * akp - s * akq; A[k * n + q] = s * akp + c * akq; }
      for (let k = 0; k < n; k++) { const apk = A[P * n + k], aqk = A[q * n + k]; A[P * n + k] = c * apk - s * aqk; A[q * n + k] = s * apk + c * aqk; }
      for (let k = 0; k < n; k++) { const vkp = V[k * n + P], vkq = V[k * n + q]; V[k * n + P] = c * vkp - s * vkq; V[k * n + q] = s * vkp + c * vkq; }
    }
  }
  const val = []; for (let i = 0; i < n; i++) val.push(A[i * n + i]); return { val, V };
}
// жижиг систем: A·x = b (A, b эвдэрнэ, x — бэлэн массив)
function solveIn(A, b, n, x) {
  for (let k = 0; k < n; k++) { let p = k, mx = Math.abs(A[k * n + k]); for (let i = k + 1; i < n; i++) { const v = Math.abs(A[i * n + k]); if (v > mx) { mx = v; p = i; } }
    if (!(mx > 0)) return false; if (p !== k) { for (let j = 0; j < n; j++) { const t = A[k * n + j]; A[k * n + j] = A[p * n + j]; A[p * n + j] = t; } const t = b[k]; b[k] = b[p]; b[p] = t; }
    for (let i = k + 1; i < n; i++) { const f = A[i * n + k] / A[k * n + k]; if (!f) continue; for (let j = k; j < n; j++) A[i * n + j] -= f * A[k * n + j]; b[i] -= f * b[k]; } }
  for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i * n + j] * x[j]; x[i] = s / A[i * n + i]; } return true;
}
const DYN = (X) => {
  const p = X.p, DT = 0.005, DUR = 20, NST = Math.round(DUR / DT), HS = 3.0, MF = 225e3, MR = 180e3, Ec = 31e9, Sm = 0.5, HSD = HS * Sm;
  const SOIL = { A: { n: "A — хад", wg: 25, zg: 0.6, S: 1.0, TB: 0.15, TC: 0.4, TD: 2.0 }, B: { n: "B — нягт элс, хайрга", wg: 15.6, zg: 0.6, S: 1.2, TB: 0.15, TC: 0.5, TD: 2.0 }, C: { n: "C — дунд нягт хөрс", wg: 11, zg: 0.5, S: 1.15, TB: 0.2, TC: 0.6, TD: 2.0 }, D: { n: "D — сул хөрс", wg: 6.5, zg: 0.4, S: 1.35, TB: 0.2, TC: 0.8, TD: 2.0 } };
  const SYS = { fixed: "Суурь бэхэлсэн", lrb: "Суурийн тусгаарлагч (LRB)", tmd: "Тохируулсан масс сааруулагч (TMD)" }, SI = { fixed: 0, lrb: 1, tmd: 2 };
  let gdMax = 0, mdl = null, ag = null, gd = null, sa = null, th = null, play = null, modal = false, seedEq = seed0(), dirty = true, dirtyEq = true, bG = null, vis = null, last = {}, roofH = [[], [], []], tMode = 0;
  const shown = new Float64Array(16);
  /* ---- 3D: сэгсрэх ширээ ---- */
  const dk = X.mat("#334155", { m: 0.5, r: 0.45 }), stl = X.mat("#64748b", { m: 0.6, r: 0.35 });
  X.tag(X.add(X.box(7.6, 0.42, 5.0, dk), 0, 0, 0), "Сэгсрэх ширээний суурь (хүчний шал)"); hall(X, { cx: 5.2 });
  for (const z of [-1.7, 1.7]) X.add(X.box(7.2, 0.06, 0.3, X.mat("#cbd5e1", { m: 0.85, r: 0.25 })), 0, 0.42, z);
  const tab = new T.Group(); X.add(tab, 0, 0.48, 0);
  const plat = X.box(6.4, 0.3, 4.6, X.mat("#8b97a6", { m: 0.6, r: 0.35 })); tab.add(plat); X.tag(plat, "Сэгсрэх ширээ (shake table) — 1 чөлөөний зэрэгтэй, хэвтээ");
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { const b = X.cyl(0.06, 0.06, 0.02, "#334155", { seg: 10 }); b.position.set(i * 1.4, 0.3, j * 1.6); tab.add(b); }
  X.tag(X.add(X.box(0.9, 1.3, 1.8, dk), -7.2, 0, 0), "Урвалын тулгуур");
  const act = X.add(X.cyl(0.3, 0.3, 2.3, X.mat("#b91c1c", { m: 0.4, r: 0.35 })), -6.75, 0.65, 0); act.rotation.z = -Math.PI / 2; X.tag(act, "Сервогидравлик актуатор ±250 мм");
  const arod = X.add(X.cyl(0.11, 0.11, 1, X.mat("#d1d5db", { m: 0.9, r: 0.15 })));
  const lbT = X.label("", [0, 11.6, 0], { cls: "big" }), lbS = X.label("", [3.6, 1.0, 2.6]), lbX = X.label("", [0, -50, 0], { cls: "hot" }), lbA = X.label("", [-5.2, 1.5, 0]);
  setL(lbA, "Актуатор");
  function buildVis() {
    kill(bG); bG = new T.Group(); tab.add(bG); const n = +p.n, iso = p.sys === "lrb", tmd = p.sys === "tmd";
    const conc = X.mat("#b9b3a9", { r: 0.85 }), colM = X.mat("#7f786f", { r: 0.8 }), rub = X.mat("#111827", { r: 0.9 }), shim = X.mat("#9ca3af", { m: 0.7, r: 0.3 });
    const v = { slabs: [], cols: [], discs: [], tops: [], base: null, yb: 0, tmd: null, springs: [], damp: null, sens: [] };
    if (iso) {
      for (const [x, z] of [[-1.7, -1.15], [1.7, -1.15], [-1.7, 1.15], [1.7, 1.15]]) {
        const bp = X.box(0.64, 0.05, 0.64, stl); bp.position.set(x, 0.3, z); bG.add(bp);
        for (let k = 0; k < 6; k++) { const d = X.cyl(0.27, 0.27, 0.07, k % 2 ? shim : rub, { seg: 20 }); d.position.set(x, 0.35 + k * 0.075, z); d.userData.x0 = x; d.userData.f = (k + 0.5) / 6; bG.add(d); v.discs.push(d); }
        const tp = X.box(0.64, 0.05, 0.64, stl); tp.position.set(x, 0.8, z); tp.userData.x0 = x; bG.add(tp); v.tops.push(tp);
      }
      X.tag(v.discs[0], "Хар тугалган цөмтэй резинэн тусгаарлагч (LRB): резин + ган хавтангийн давхарга");
      v.base = X.box(4.9, 0.2, 3.7, conc); v.base.position.set(0, 0.85, 0); bG.add(v.base); X.tag(v.base, "Тусгаарлалтын хавтан (суурийн дээд хавтан)"); v.yb = 1.05;
    } else { const f = X.box(4.9, 0.2, 3.7, conc); f.position.set(0, 0.3, 0); bG.add(f); X.tag(f, "Суурийн хавтан — ширээнд хатуу бэхэлсэн"); v.yb = 0.5; }
    for (let i = 1; i <= n; i++) {
      const s = X.box(4.7, 0.12, 3.5, conc); s.position.set(0, v.yb + i * HSD - 0.12, 0); bG.add(s); v.slabs.push(s); X.tag(s, `${i}-р давхрын хавтан (m = ${i === n ? 180 : 225} т)`);
      const row = []; for (const x of [-2.1, -0.7, 0.7, 2.1]) for (const z of [-1.5, -0.5, 0.5, 1.5]) { const c = X.box(0.15, 1, 0.15, colM); bG.add(c); c.userData.x0 = x; c.userData.z = z; row.push(c); } v.cols.push(row); // 16 багана (4×4)
      const se = X.box(0.12, 0.08, 0.1, "#f59e0b"); se.position.set(0, v.yb + i * HSD, 1.7); bG.add(se); v.sens.push(se);
    }
    X.tag(v.sens[v.sens.length - 1], "Хурдатгал мэдрэгч (акселерометр)");
    if (tmd) { const yr = v.yb + n * HSD; const tg = new T.Group(); tg.position.y = yr; bG.add(tg); v.tg = tg;
      for (const z of [-0.45, 0.45]) { const r = X.box(3.0, 0.04, 0.08, stl); r.position.set(0, 0, z); tg.add(r); }
      for (const x of [-1.75, 1.75]) { const ps = X.box(0.14, 0.62, 0.8, stl); ps.position.set(x, 0, 0); tg.add(ps); }
      const ms = X.box(1.0, 0.42, 0.85, X.mat("#1e3a8a", { m: 0.55, r: 0.35 })); ms.position.set(0, 0.06, 0); tg.add(ms); v.tmd = ms; X.tag(ms, "TMD масс (дээвэр дээр, пүрш + шингэн сааруулагч)");
      for (const z of [-0.25, 0.25]) { const sp = X.cyl(0.05, 0.05, 1, X.mat("#22c55e", { m: 0.5, r: 0.35 }), { seg: 8 }); tg.add(sp); v.springs.push(sp); }
      const dp = X.cyl(0.07, 0.07, 1, X.mat("#f59e0b", { m: 0.4, r: 0.4 }), { seg: 10 }); tg.add(dp); v.damp = dp; }
    shadow(bG); vis = v; place(null);
    const Ht = 0.48 + v.yb + n * HSD + (tmd ? 0.6 : 0) + 1.2; // барилга + шошгоны өндөр — камерыг тааруулна
    if (Math.abs(Ht - camH) > 1e-6) { camH = Ht; X.view([1.2, Ht / 2 + 2.8, 13.6 + Ht * 0.5], [0, Ht / 2, 0]); }
  }
  let camH = 0;
  /* ---- динамик загвар ---- */
  function model() {
    const n = +p.n, b = +p.col / 1000, Ic = b ** 4 / 12, kS = 16 * 12 * Ec * 0.5 * Ic / HS ** 3, zeta = p.zeta / 100, sys = p.sys;
    const ms = []; for (let i = 0; i < n; i++) ms.push(i === n - 1 ? MR : MF);
    // суурь бэхэлсэн загварын модаль хэсэг (Рэлейгийн бус: давхар хоорондын сааруулагч c = a₁k)
    const fx = chainModes(ms, kS);
    const w1 = fx.w[0], a1 = 2 * zeta / w1;
    let nd = n, off = 0, mdiag = [], K, C, iso = null, tmd = null;
    if (sys === "lrb") { nd = n + 1; off = 1; mdiag = [MF, ...ms]; }
    else if (sys === "tmd") { nd = n + 1; mdiag = [...ms, 0]; }
    else mdiag = ms.slice();
    K = new Float64Array(nd * nd); C = new Float64Array(nd * nd);
    const spring = (i, j, k, c) => { if (i >= 0) { K[i * nd + i] += k; C[i * nd + i] += c; } if (j >= 0) { K[j * nd + j] += k; C[j * nd + j] += c; } if (i >= 0 && j >= 0) { K[i * nd + j] -= k; K[j * nd + i] -= k; C[i * nd + j] -= c; C[j * nd + i] -= c; } };
    for (let s = 0; s < n; s++) spring(s === 0 ? (off ? 0 : -1) : off + s - 1, off + s, kS, a1 * kS);
    const Mt = mdiag.reduce((a, v) => a + v, 0);
    if (sys === "lrb") { const Td = p.Td, Kd = (Mt) * (TAU / Td) ** 2, Qd = 0.05 * Mt * G, kel = 9 * Kd, cb = 2 * 0.02 * Mt * (TAU / Td);
      K[0] += Kd; C[0] += cb; iso = { Kd, Qd, kel, Dy: Qd / kel, Td }; }
    if (sys === "tmd") { const mu = p.mu / 100, phi = fx.V1, Ms = ms.reduce((s, m, i) => s + m * phi[i] * phi[i], 0), md = mu * Ms, fo = 1 / (1 + mu), zd = Math.sqrt(3 * mu / (8 * (1 + mu) ** 3)), wd = fo * w1, kd = md * wd * wd, cd = 2 * zd * md * wd;
      mdiag[n] = md; spring(n - 1, n, kd, cd); tmd = { md, kd, cd, fo, zd, wd, Ms }; }
    const Mtot = mdiag.reduce((a, v) => a + v, 0);
    // модаль шинжилгээ (LRB — дараах хатуулаг K_d-ээр)
    const A = new Float64Array(nd * nd); for (let i = 0; i < nd; i++) for (let j = 0; j < nd; j++) A[i * nd + j] = K[i * nd + j] / Math.sqrt(mdiag[i] * mdiag[j]);
    const E = jacobi(A, nd), ord = E.val.map((v, i) => i).sort((a, b) => E.val[a] - E.val[b]), modes = [];
    for (const k of ord) { const w = Math.sqrt(Math.max(E.val[k], 1e-12)), ph = []; for (let i = 0; i < nd; i++) ph.push(E.V[i * nd + k] / Math.sqrt(mdiag[i]));
      let L1 = 0, M1 = 0; for (let i = 0; i < nd; i++) { L1 += mdiag[i] * ph[i]; M1 += mdiag[i] * ph[i] * ph[i]; } const mx = ph.reduce((a, v) => Math.abs(v) > Math.abs(a) ? v : a, 0) || 1;
      modes.push({ w, T: TAU / w, f: w / TAU, ph: ph.map((v) => v / mx), meff: L1 * L1 / M1 / Mtot }); }
    return { n, nd, off, m: mdiag, K, C, iso, tmd, kS, a1, fx, modes, Mtot, Wsup: ms.reduce((a, v) => a + v, 0) * G, sys, b };
  }
  function chainModes(ms, k) { const n = ms.length, A = new Float64Array(n * n); for (let i = 0; i < n; i++) { A[i * n + i] = (i < n - 1 ? 2 : 1) * k / ms[i]; }
    for (let i = 0; i < n; i++) { const kk = i < n - 1 ? 2 * k : k; A[i * n + i] = kk / ms[i]; if (i > 0) A[i * n + i - 1] = A[(i - 1) * n + i] = -k / Math.sqrt(ms[i] * ms[i - 1]); }
    const E = jacobi(A, n); let kmin = 0; for (let i = 1; i < n; i++) if (E.val[i] < E.val[kmin]) kmin = i;
    const V1 = []; for (let i = 0; i < n; i++) V1.push(E.V[i * n + kmin] / Math.sqrt(ms[i])); const top = V1[n - 1] || 1;
    return { w: [Math.sqrt(E.val[kmin])], V1: V1.map((v) => v / top) }; }
  /* ---- хиймэл акселерограмм: Канай–Тажимийн шүүлттэй цагаан шуугиан × Женнингсийн дугтуй ---- */
  function record() {
    const so = SOIL[p.soil], r = rng(seedEq); ag = new Float64Array(NST + 1); let xf = 0, vf = 0; const sub = 5, h = DT / sub;
    for (let i = 0; i <= NST; i++) { const w = gss(r) * 30; for (let s = 0; s < sub; s++) { const af = -w - 2 * so.zg * so.wg * vf - so.wg * so.wg * xf; vf += af * h; xf += vf * h; }
      const t = i * DT, env = t < 2 ? (t / 2) ** 2 : t < 9 ? 1 : Math.exp(-0.32 * (t - 9)); ag[i] = -(2 * so.zg * so.wg * vf + so.wg * so.wg * xf) * env; }
    let mean = 0; for (let i = 0; i <= NST; i++) mean += ag[i]; mean /= NST + 1; let pk = 0; for (let i = 0; i <= NST; i++) { ag[i] -= mean * Math.min(1, i / 200); pk = Math.max(pk, Math.abs(ag[i])); }
    const sc = p.pga * G / (pk || 1); for (let i = 0; i <= NST; i++) ag[i] *= sc;
    // газрын шилжилт (зөвхөн дүрслэлд): трапец интеграл + шугаман хандлагыг хасна
    const vg = new Float64Array(NST + 1); gd = new Float64Array(NST + 1); for (let i = 1; i <= NST; i++) vg[i] = vg[i - 1] + (ag[i] + ag[i - 1]) / 2 * DT;
    const detr = (y) => { let sx = 0, sy = 0, sxx = 0, sxy = 0; const n = y.length; for (let i = 0; i < n; i++) { sx += i; sy += y[i]; sxx += i * i; sxy += i * y[i]; } const a = (n * sxy - sx * sy) / (n * sxx - sx * sx), b = (sy - a * sx) / n; for (let i = 0; i < n; i++) y[i] -= a * i + b; };
    detr(vg); for (let i = 1; i <= NST; i++) gd[i] = gd[i - 1] + (vg[i] + vg[i - 1]) / 2 * DT; detr(gd); gdMax = 0; for (let i = 0; i <= NST; i++) gdMax = Math.max(gdMax, Math.abs(gd[i]));
    // хариу үйлдлийн спектр (ζ = 5 %), Ньюмарк — дундаж хурдатгал
    sa = []; for (let q = 0; q < 46; q++) { const T0 = 0.05 * Math.pow(4 / 0.05, q / 45), w = TAU / T0, c = 2 * 0.05 * w, kh = w * w + 2 * c / DT + 4 / (DT * DT); let u = 0, v = 0, a = -ag[0], um = 0;
      for (let i = 0; i < NST; i++) { const ph = -ag[i + 1] + (4 / (DT * DT)) * u + (4 / DT) * v + a + c * ((2 / DT) * u + v), un = ph / kh, vn = 2 / DT * (un - u) - v, an = 4 / (DT * DT) * (un - u) - 4 / DT * v - a; u = un; v = vn; a = an; if (Math.abs(u) > um) um = Math.abs(u); }
      sa.push([+T0.toFixed(3), +(w * w * um / G).toFixed(4)]); }
    dirtyEq = false; th = null;
  }
  const ens = (T0) => { const so = SOIL[p.soil], a = p.pga; if (T0 <= so.TB) return a * (1 + T0 / so.TB * 1.5); if (T0 <= so.TC) return a * 2.5; if (T0 <= so.TD) return a * 2.5 * so.TC / T0; return a * 2.5 * so.TC * so.TD / (T0 * T0); };
  /* ---- Ньюмарк-β (γ = ½, β = ¼) + Ньютон–Рафсон (LRB-ийн хоёр шугамт гистерезис) ---- */
  function runTH() {
    const M = mdl, nd = M.nd, be = 0.25, ga = 0.5, dt = DT, a1m = 1 / (be * dt * dt), a2m = 1 / (be * dt), a3m = 1 / (2 * be) - 1, a1c = ga / (be * dt), a2c = ga / be - 1, a3c = dt * (ga / (2 * be) - 1);
    const u = new Float64Array(nd), v = new Float64Array(nd), a = new Float64Array(nd), un = new Float64Array(nd), ph = new Float64Array(nd), Rv = new Float64Array(nd), du = new Float64Array(nd), Kt = new Float64Array(nd * nd), Kh = new Float64Array(nd * nd), tmp = new Float64Array(nd);
    for (let i = 0; i < nd * nd; i++) Kh[i] = M.K[i] + a1c * M.C[i]; for (let i = 0; i < nd; i++) Kh[i * nd + i] += a1m * M.m[i];
    for (let i = 0; i < nd; i++) a[i] = -ag[0];
    const U = Array.from({ length: nd }, () => new Float32Array(NST + 1)), Vb = new Float32Array(NST + 1), Fi = new Float32Array(NST + 1), Ar = new Float32Array(NST + 1);
    const iso = M.iso; let z = 0, zt = 0; const n = M.n, off = M.off, top = off + n - 1;
    const drift = new Float64Array(n);
    for (let i = 0; i < NST; i++) {
      const agn = ag[i + 1];
      for (let r = 0; r < nd; r++) { let s = M.m[r] * (-agn + a1m * u[r] + a2m * v[r] + a3m * a[r]); for (let c = 0; c < nd; c++) { const cc = M.C[r * nd + c]; if (cc) s += cc * (a1c * u[c] + a2c * v[c] + a3c * a[c]); } ph[r] = s; }
      un.set(u); let pn = 0; for (let r = 0; r < nd; r++) pn += ph[r] * ph[r]; pn = Math.sqrt(pn) + 1;
      for (let it = 0; it < 12; it++) {
        let kt = 0; zt = 0; if (iso) { zt = z + iso.kel * (un[0] - u[0]); if (zt > iso.Qd) zt = iso.Qd; else if (zt < -iso.Qd) zt = -iso.Qd; else kt = iso.kel; }
        let rn = 0; for (let r = 0; r < nd; r++) { let s = ph[r]; for (let c = 0; c < nd; c++) s -= Kh[r * nd + c] * un[c]; if (iso && r === 0) s -= zt; Rv[r] = s; rn += s * s; }
        if (Math.sqrt(rn) < 1e-9 * pn) break;
        Kt.set(Kh); if (iso) Kt[0] += kt; tmp.set(Rv); if (!solveIn(Kt, tmp, nd, du)) break; for (let r = 0; r < nd; r++) un[r] += du[r];
        if (!iso) break;
      }
      if (iso) { zt = z + iso.kel * (un[0] - u[0]); zt = clamp(zt, -iso.Qd, iso.Qd); z = zt; }
      for (let r = 0; r < nd; r++) { const d = un[r] - u[r], vn = a1c * d - a2c * v[r] - a3c * a[r], an = a1m * d - a2m * v[r] - a3m * a[r]; u[r] = un[r]; v[r] = vn; a[r] = an; U[r][i + 1] = u[r]; }
      const b0 = off ? 0 : -1, rel = off ? u[1] - u[0] : u[0], relv = off ? v[1] - v[0] : v[0]; Vb[i + 1] = M.kS * rel + M.a1 * M.kS * relv;
      if (iso) Fi[i + 1] = iso.Kd * u[0] + z; Ar[i + 1] = a[top] + agn;
      for (let s = 0; s < n; s++) { const lo = s === 0 ? (b0 < 0 ? 0 : u[0]) : u[off + s - 1], d = Math.abs(u[off + s] - lo); if (d > drift[s]) drift[s] = d; }
    }
    let ur = 0, vb = 0, ar = 0, ub = 0, ut = 0; for (let i = 0; i <= NST; i++) { ur = Math.max(ur, Math.abs(U[top][i])); vb = Math.max(vb, Math.abs(Vb[i])); ar = Math.max(ar, Math.abs(Ar[i])); if (iso) ub = Math.max(ub, Math.abs(U[0][i])); if (M.tmd) ut = Math.max(ut, Math.abs(U[nd - 1][i] - U[top][i])); }
    for (let s = 0; s < n; s++) drift[s] = drift[s] / HS * 100;
    th = { U, Vb, Fi, Ar, ur, vb, ar, ub, ut, drift, dmax: Math.max(...drift), sys: M.sys };
  }
  // ширээний (газрын) шилжилт хэдэн арван см хүрдэг тул барилгын хариутай ижил ×N-ээр өсгөвөл ширээ хэт хол явна — ±0.7 нэгжээр хязгаарлана
  const tabK = (A) => Math.min(A, 0.7 / Math.max(1e-6, gdMax));
  /* ---- байрлуулах ---- */
  const cur = new Float64Array(16);
  function place(k, f) {
    const v = vis, M = mdl; if (!v || !M) return; const A = +p.amp * Sm, n = +p.n;
    let ug = 0; cur.fill(0);
    if (k != null && th) { const k2 = Math.min(NST, k + 1); for (let d = 0; d < M.nd; d++) cur[d] = lerp(th.U[d][k], th.U[d][k2], f); ug = lerp(gd[k], gd[k2], f); }
    else if (modal) { const md = M.modes[Math.min(M.modes.length - 1, +p.mode - 1)], amp = 0.62 * Math.sin(TAU * Math.min(md.f, 1.1) * tMode) / (A || 1); for (let d = 0; d < M.nd; d++) cur[d] = md.ph[d] * amp; }
    const Ag = tabK(A); tab.position.x = ug * Ag; seg(arod, -5.6, 0.65, 0, -3.2 + ug * Ag, 0.65, 0);
    const off = M.off, ob = off ? cur[0] * A : 0;
    if (v.base) { v.base.position.x = ob; for (const t of v.tops) t.position.x = t.userData.x0 + ob; for (const d of v.discs) d.position.x = d.userData.x0 + ob * d.userData.f; }
    for (let i = 0; i < n; i++) { const xo = cur[off + i] * A, xl = i === 0 ? ob : cur[off + i - 1] * A, y0 = v.yb + i * HSD, y1 = v.yb + (i + 1) * HSD - 0.12;
      v.slabs[i].position.x = xo; v.sens[i].position.x = xo; for (const c of v.cols[i]) seg(c, c.userData.x0 + xl, i === 0 ? y0 : y0, c.userData.z, c.userData.x0 + xo, y1, c.userData.z); }
    if (v.tmd) { const xr = cur[off + n - 1] * A, xd = M.tmd ? cur[M.nd - 1] * A : xr; v.tg.position.x = xr; const rx = clamp(xd - xr, -1.0, 1.0); v.tmd.position.x = rx;
      v.springs.forEach((s, i) => { const z = i ? 0.25 : -0.25; seg(s, -1.68, 0.3, z, rx - 0.5, 0.3, z); }); seg(v.damp, 1.68, 0.3, 0, rx + 0.5, 0.3, 0); }
  }
  /* ---- график ---- */
  function chartSetup() {
    X.plotClear(); const c = p.ch;
    if (c === "ag") { X.chartCfg({ x: "t, с", y: "a_g, g", type: "line", series: [{ n: `Хиймэл бичлэг (${SOIL[p.soil].n}, PGA ${p.pga} g)`, c: "#475569" }], lines: [], xr: [0, DUR], yr: undefined, logy: false, legend: true });
      if (ag) { const pts = []; for (let i = 0; i <= NST; i += 7) { let k = i; for (let j = i + 1; j < Math.min(NST + 1, i + 7); j++) if (Math.abs(ag[j]) > Math.abs(ag[k])) k = j; pts.push([+(k * DT).toFixed(3), +(ag[k] / G).toFixed(4)]); } X.plotSet(0, pts); } } // 7 цэг тутмын оргилыг хадгална
    else if (c === "sa") { const T1 = mdl.modes[0].T; X.chartCfg({ x: "T, с", y: "S_a, g", type: "line", series: [{ n: "Бичлэгийн спектр (ζ = 5 %)", c: "#2563eb" }, { n: `EN 1998-1 (${p.soil} хөрс)`, c: "#e11d48" }], lines: [{ x: T1, n: `T₁ = ${nf(T1, 2)} с`, c: "#16a34a" }], xr: [0, 4], yr: undefined, legend: false });
      if (sa) { X.plotSet(0, sa); const e = []; for (let q = 0; q <= 60; q++) { const T0 = 4 * q / 60; e.push([+T0.toFixed(3), +ens(T0).toFixed(4)]); } X.plotSet(1, e); } }
    else if (c === "drift") { X.chartCfg({ x: "Давхар", y: "d_r/h, %", type: "line", series: [{ n: "" }], lines: [{ y: 1.0, n: "EN 1998: ν·d_r ≤ 0.005h (ν = 0.5)", c: "#e11d48" }], xr: undefined, yr: [0, undefined] });
      if (th) X.bars(th.drift.map((d, i) => [`${i + 1}`, +d.toFixed(3), d > 1 ? "#dc2626" : th.sys === "lrb" ? "#16a34a" : th.sys === "tmd" ? "#7c3aed" : "#2563eb"])); }
    else if (c === "hyst") { X.chartCfg({ x: "Тусгаарлагчийн шилжилт u_b, мм", y: "F_тусг, кН", type: "line", series: [{ n: "LRB: Q_d = 0.05W, K_u = 10K_d", c: "#16a34a" }], lines: [], xr: undefined, yr: undefined, legend: true });
      if (th && th.sys === "lrb") { const pts = []; for (let i = 0; i <= NST; i += 7) pts.push([+(th.U[0][i] * 1000).toFixed(2), +(th.Fi[i] / 1000).toFixed(1)]); X.plotSet(0, pts); } }
    else { X.chartCfg({ x: "t, с", y: "u_дээвэр, мм", type: "line", series: [{ n: SYS.fixed, c: "#2563eb" }, { n: "LRB", c: "#16a34a" }, { n: "TMD", c: "#7c3aed" }], lines: [], xr: [0, DUR], yr: undefined, legend: false });
      roofH.forEach((h, i) => X.plotSet(i, h)); }
  }
  function rebuild() { mdl = model(); if (dirtyEq || !ag) record(); th = null; play = null; dirty = false; buildVis(); chartSetup(); X.act("run", { on: false, n: "Газар хөдлөлт" }); }
  function finish() {
    const M = mdl, h = th, W = M.Wsup / 1000, s = p.sys, m = { ur: h.ur * 1000, d: h.dmax, vb: h.vb / 1000, ar: h.ar / G, T1: M.modes[0].T, ub: h.ub * 1000, ut: h.ut * 1000 };
    last[s] = m; X.step(3); if (s !== "fixed") X.step(4);
    X.row([SYS[s].split(" (")[0], M.n, +m.T1.toFixed(3), p.pga, +m.ur.toFixed(1), +m.d.toFixed(3), +m.vb.toFixed(0), +(m.vb / W).toFixed(3), s === "lrb" ? +m.ub.toFixed(0) : s === "tmd" ? +m.ut.toFixed(0) : "—"]);
    const f = last.fixed, cmp = f && s !== "fixed" ? ` Суурь бэхэлсэнтэй харьцуулахад: дээврийн шилжилт ${nfs((m.ur / f.ur - 1) * 100, 0)} %, давхрын хазайлт ${nfs((m.d / f.d - 1) * 100, 0)} %, суурийн хөндлөн хүч ${nfs((m.vb / f.vb - 1) * 100, 0)} %.` : "";
    const extra = s === "lrb" ? ` Тусгаарлагчийн хамгийн их шилжилт <b>${nf(m.ub, 0)} мм</b> (дараах үе T<sub>d</sub> = ${p.Td} с, урсалтын шилжилт ${nf(M.iso.Dy * 1000, 1)} мм) — барилгын хэлбэлзлийн үеийг спектрийн буурах муж руу шилжүүлж, хар тугалганы урсалтаар энерги шингээнэ.` : s === "tmd" ? ` TMD: m<sub>d</sub> = ${nf(M.tmd.md / 1000, 1)} т (μ = ${p.mu} %), f<sub>opt</sub> = 1/(1+μ) = ${nf(M.tmd.fo, 3)}, ζ<sub>opt</sub> = ${nf(M.tmd.zd * 100, 1)} % (Ден Гартог); массын харьцангуй шилжилт ${nf(m.ut, 0)} мм. Газар хөдлөлтийн өргөн зурвасын үйлчлэлд TMD-ийн үр нөлөө тусгаарлагчаас бага.` : "";
    X.result(`<b>${SYS[s]}</b>, ${M.n} давхар, T<sub>1</sub> = ${nf(m.T1, 2)} с, PGA = ${p.pga} g (${SOIL[p.soil].n}): дээврийн шилжилт <b>${nf(m.ur, 1)} мм</b>, давхрын хазайлт <b>${nf(m.d, 2)} %</b>${m.d > 1 ? " (&gt; 1.0 % — хязгаараас хэтэрсэн)" : ""}, суурийн хөндлөн хүч V<sub>b</sub> = <b>${nf(m.vb, 0)} кН</b> (V<sub>b</sub>/W = ${nf(m.vb / W, 3)}), дээврийн абсолют хурдатгал ${nf(m.ar, 2)} g.${extra}${cmp}`);
    if (p.ch === "drift" || p.ch === "hyst") chartSetup(); if (p.ch === "hyst" && s === "lrb") X.step(5);
  }
  const I = {
    title: "Олон давхар барилгын сейсмийн хариу: тусгаарлагч ба сааруулагч",
    goal: "Төмөр бетон хүрээт барилгыг (3–6 давхар) <b>шилжилтийн загвараар</b> (shear building) загварчилж модаль шинжилгээгээр хэлбэлзлийн үе, хэлбэр, массын оролцоог олох; 8 баллын (PGA ≈ 0.2–0.3 g) хиймэл газар хөдлөлтийн бичлэгээр <b>Ньюмарк-β</b> аргаар хугацааны хариуг бодож дээврийн шилжилт, давхрын хазайлт, суурийн хөндлөн хүчийг <b>суурь бэхэлсэн / LRB тусгаарлагчтай / TMD-тэй</b> хувилбарт харьцуулах.",
    kit: ["Сэгсрэх ширээ (shake table) 6.4×4.6 м, сервогидравлик актуатор ±250 мм", "Барилгын загвар (1:20 масштабаар дүрсэлсэн): давхар бүр m = 225 т (дээвэр 180 т), h = 3.0 м, 16 багана (C25/30, 0.5·EI — цуурсан)", "Хар тугалган цөмтэй резинэн тусгаарлагч (LRB): Q<sub>d</sub> = 0.05W, K<sub>u</sub> = 10K<sub>d</sub>", "Тохируулсан масс сааруулагч (TMD): пүрш + шингэн сааруулагч", "Акселерометр (давхар бүрд), LVDT, өгөгдөл цуглуулагч 200 Гц"],
    theory: "<p><b>Хөдөлгөөний тэгшитгэл</b>: M·ü + C·u̇ + K·u = −M·r·a<sub>g</sub>(t). Давхрын хатуулаг k = Σ12EI/h³ (хоёр үзүүр хавчигдсан багана), M — диагональ.</p>" +
      "<p><b>Модаль шинжилгээ</b>: (K − ω²M)φ = 0 → M<sup>−½</sup>KM<sup>−½</sup> симметрик матрицыг <b>Якобийн</b> аргаар бодно; T = 2π/ω, оролцооны коэффициент Γ = φᵀMr/φᵀMφ, эффектив масс M<sub>eff</sub> = (φᵀMr)²/φᵀMφ.</p>" +
      "<p><b>Ньюмарк-β</b> (дундаж хурдатгал γ = ½, β = ¼ — нөхцөлгүй тогтвортой), Δt = 0.005 с; LRB-ийн шугаман бус хүчийг (F = K<sub>d</sub>u + z, |z| ≤ Q<sub>d</sub>) алхам бүрд <b>Ньютон–Рафсоны</b> давталтаар тэнцвэржүүлнэ.</p>" +
      "<p><b>Суурийн тусгаарлалт</b>: T<sub>d</sub> = 2π√(W/(gK<sub>d</sub>)) ≈ 2.5–3 с → спектрийн хурдатгал эрс буурч, шилжилт тусгаарлагчид төвлөрнө. <b>TMD</b> (Ден Гартог): f<sub>opt</sub> = 1/(1+μ), ζ<sub>opt</sub> = √(3μ/[8(1+μ)³]).</p>" +
      "<p><b>Бичлэг</b>: Канай–Тажимийн шүүлттэй цагаан шуугиан (ω<sub>g</sub>, ζ<sub>g</sub> — хөрсөөс хамаарна) × Женнингсийн дугтуй, PGA-д масштаблав. EN 1998-1 1-р төрлийн уян харимхай спектр: S<sub>e</sub> = a<sub>g</sub>S·η·2.5 (T<sub>B</sub> ≤ T ≤ T<sub>C</sub>). Улаанбаатар 8 баллын бүсэд (БНбД 22-01) байрладаг.</p>",
    safety: "Сэгсрэх ширээг ажиллуулахдаа хамгаалалтын хашлагаас гадна зогсож, яаралтай зогсоох товчийг бэлэн байлгана. Загварыг ширээнд боолтоор бүрэн бэхэлнэ; эвдрэлийн туршилтад унах хэсгийн доор хүн байлгахгүй. Гидравлик даралтыг сулруулсны дараа л загварт хүрнэ.",
    steps: ["Давхрын тоо, баганын огтлолыг сонгож модаль шинжилгээ хий — T₁, T₂, … ба эффектив массыг тодорхойл.", "«Хэлбэлзлийн хэлбэр» — хэлбэрүүдийг (1…n) хөдөлгөөнөөр харж харьцуул.", "Хөрсний ангилал, PGA-г (8 балл ≈ 0.2–0.3 g) тохируулж бичлэгийн спектрийг EN 1998-1-тэй харьцуул.", "Суурь бэхэлсэн барилгад «Газар хөдлөлт» өгч дээврийн шилжилт, давхрын хазайлт, V<sub>b</sub>-г бүртгэ.", "LRB тусгаарлагч, TMD-тэй хувилбарыг ижил бичлэгээр туршиж үр нөлөөг хувиар харьцуул.", "Тусгаарлагчийн гистерезисийн гогцоо, давхрын хазайлтын графикаар энерги шингээлтийг тайлбарла."],
    params: [
      { k: "sys", n: "Систем", opts: Object.entries(SYS).map(([k, v]) => [k, v]), v: "fixed" },
      { k: "n", n: "Давхрын тоо", opts: [[3, "3 давхар"], [4, "4 давхар"], [5, "5 давхар"], [6, "6 давхар"]], v: 5 },
      { k: "col", n: "Баганын огтлол (16 ш)", opts: [[400, "400×400 мм"], [500, "500×500 мм"], [600, "600×600 мм"]], v: 500 },
      { k: "pga", n: "PGA (a_g·S)", u: "g", min: 0.05, max: 0.4, step: 0.01, v: 0.25 },
      { k: "soil", n: "Хөрсний ангилал (EN 1998-1)", opts: Object.entries(SOIL).map(([k, v]) => [k, v.n]), v: "B" },
      { k: "zeta", n: "Бүтцийн сааруулалт ζ", u: "%", min: 2, max: 10, step: 0.5, v: 5 },
      { k: "Td", n: "LRB-ийн үе T_d", u: "с", min: 1.5, max: 4, step: 0.1, v: 2.5 },
      { k: "mu", n: "TMD-ийн массын харьцаа μ", u: "%", min: 1, max: 10, step: 0.5, v: 5 },
      { k: "mode", n: "Хэлбэлзлийн хэлбэр №", opts: [1, 2, 3, 4, 5, 6, 7].map((i) => [i, `${i}-р хэлбэр`]), v: 1 },
      { k: "amp", n: "Шилжилтийг өсгөх", opts: [[20, "×20"], [10, "×10"], [5, "×5"], [50, "×50"]], v: 20 },
      { k: "ch", n: "График", opts: [["roof", "Дээврийн шилжилт u(t)"], ["ag", "Газрын хурдатгал a_g(t)"], ["sa", "Хариу үйлдлийн спектр S_a(T)"], ["drift", "Давхрын хазайлт"], ["hyst", "LRB гистерезис F–u"]], v: "roof" },
    ],
    actions: [{ k: "run", n: "Газар хөдлөлт", icon: "play", pri: true }, { k: "modal", n: "Хэлбэлзлийн хэлбэр", icon: "eye" }, { k: "seed", n: "Шинэ бичлэг", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "u_дээвэр, мм", type: "line", series: [{ n: SYS.fixed, c: "#2563eb" }, { n: "LRB", c: "#16a34a" }, { n: "TMD", c: "#7c3aed" }] },
    cols: ["Систем", "Давхар", "T₁, с", "PGA, g", "u_дээвэр, мм", "d_r/h max, %", "V_b, кН", "V_b/W", "u_тусг/TMD, мм"],
    view: { pos: [1.2, 7.4, 18.2], target: [0, 4.6, 0] },
    reset() { X.clearRows(); X.result(null); roofH = [[], [], []]; last = {}; modal = false; dirtyEq = true; camH = 0; rebuild(); X.step(0); },
    onParam(k) {
      if (k === "amp") { if (!play) place(null); return; }
      if (k === "ch") { chartSetup(); if (k === "ch" && p.ch === "sa") X.step(2); if (p.ch === "hyst" && th && th.sys === "lrb") X.step(5); return; }
      if (k === "mode") { modal = true; tMode = 0; X.step(1); X.act("modal", { on: true }); return; }
      if (k === "soil" || k === "pga") dirtyEq = true;
      if (k === "n" || k === "col") X.step(0);
      dirty = true;
    },
    onAction(k) {
      if (dirty) rebuild();
      if (k === "run") { if (play) { play = null; X.act("run", { on: false, n: "Газар хөдлөлт", icon: "play" }); place(null); return; }
        if (!th || th.sys !== p.sys) runTH(); modal = false; X.act("modal", { on: false }); play = { t: 0, k: 0 }; roofH[SI[p.sys]] = []; if (p.ch === "roof") X.plotSet(SI[p.sys], []); X.act("run", { on: true, n: "Зогсоох", icon: "stop" }); }
      else if (k === "modal") { modal = !modal; tMode = 0; play = null; X.act("modal", { on: modal }); X.act("run", { on: false, n: "Газар хөдлөлт", icon: "play" }); if (modal) X.step(1); place(null); }
      else if (k === "seed") { seedEq = seed0(); dirtyEq = true; rebuild(); X.note("Шинэ хиймэл бичлэг үүсгэлээ"); }
      else if (k === "rec") { // хугацааны хариуг (20 с) бүтнээр нь бодоод шууд бүртгэнэ
        if (!th || th.sys !== p.sys) { runTH(); const tp = mdl.off + mdl.n - 1, h = []; for (let i = 0; i <= NST; i += 10) h.push([+(i * DT).toFixed(2), +(th.U[tp][i] * 1000).toFixed(2)]); roofH[SI[p.sys]] = h; if (p.ch === "roof") X.plotSet(SI[p.sys], h); }
        finish(); }
    },
    tick(dt) {
      if (dirty) rebuild();
      if (play && th) { play.t += dt; const t = Math.min(DUR, play.t), kf = t / DT, k = Math.min(NST - 1, Math.floor(kf)); place(k, kf - k);
        if (p.ch === "roof" && t - (play.lp ?? -1) >= 0.05) { play.lp = t; const pt = [+t.toFixed(2), +(th.U[mdl.off + mdl.n - 1][k] * 1000).toFixed(2)]; roofH[SI[p.sys]].push(pt); X.plot(SI[p.sys], pt[0], pt[1]); }
        else if (p.ch !== "roof" && t - (play.lp ?? -1) >= 0.05) { play.lp = t; roofH[SI[p.sys]].push([+t.toFixed(2), +(th.U[mdl.off + mdl.n - 1][k] * 1000).toFixed(2)]); }
        play.k = k; if (t >= DUR) { play = null; X.act("run", { on: false, n: "Газар хөдлөлт", icon: "play" }); finish(); place(null); } }
      else if (modal) { tMode += dt; place(null); }
      const M = mdl; if (!M) return;
      const k = play ? play.k : -1, t = play ? play.t : 0;
      setL(lbT, play ? `t = ${t.toFixed(2)} с · a_g = ${nf(ag[k] / G, 3)} g · u_дээвэр = ${nf(th.U[M.off + M.n - 1][k] * 1000, 1)} мм` : modal ? `${p.mode > M.nd ? M.nd : p.mode}-р хэлбэр: T = ${nf(M.modes[Math.min(M.nd, +p.mode) - 1].T, 3)} с, f = ${nf(M.modes[Math.min(M.nd, +p.mode) - 1].f, 2)} Гц, эффектив масс ${nf(M.modes[Math.min(M.nd, +p.mode) - 1].meff * 100, 1)} %` : `${SYS[p.sys]} · T₁ = ${nf(M.modes[0].T, 2)} с`);
      setL(lbS, `Барилгын шилжилт ×${p.amp} · ширээ ×${nf(tabK(+p.amp * Sm) / Sm, 1)}`);
      if (vis) { lbT.pos[1] = vis.yb + M.n * HSD + (vis.tmd ? 1.6 : 1.1) + 0.48; lbX.show(p.sys !== "fixed"); if (p.sys === "lrb") { lbX.pos[0] = 2.5; lbX.pos[1] = 0.48 + 0.6; lbX.pos[2] = 1.5; setL(lbX, "LRB тусгаарлагч"); } else if (p.sys === "tmd") { lbX.pos[0] = 1.2; lbX.pos[1] = 0.48 + vis.yb + M.n * HSD + 0.8; lbX.pos[2] = 0.5; setL(lbX, "TMD"); } }
    },
    read() { const M = mdl; if (!M) return []; const r = [["T₁ / T₂", `${nf(M.modes[0].T, 3)} / ${M.modes[1] ? nf(M.modes[1].T, 3) : "—"}`, "с"], ["M_eff (1-р хэлбэр)", nf(M.modes[0].meff * 100, 1), "%"], ["Давхрын хатуулаг k", nf(M.kS / 1e6, 0), "МН/м"]];
      if (M.iso) r.push(["LRB: K_d / Q_d", `${nf(M.iso.Kd / 1e6, 2)} МН/м / ${nf(M.iso.Qd / 1e3, 0)} кН`]); if (M.tmd) r.push(["TMD: m_d / f_d", `${nf(M.tmd.md / 1000, 1)} т / ${nf(M.tmd.wd / TAU, 2)} Гц`]);
      if (play && th) { const k = play.k; r.push(["t", nf(play.t, 2), "с"], ["a_g(t)", nf(ag[k] / G, 3), "g"], ["u_дээвэр(t)", nf(th.U[M.off + M.n - 1][k] * 1000, 1), "мм"], ["V_b(t)", nf(th.Vb[k] / 1000, 0), "кН"]); }
      else if (th) r.push(["u_дээвэр max", nf(th.ur * 1000, 1), "мм"], ["d_r/h max", nf(th.dmax, 2), "%"], ["V_b max", nf(th.vb / 1000, 0), "кН"]);
      return r; },
    busy: () => !!play || modal,
    snap: () => ({ seedEq, t: play ? play.t : null, modal }),
    load(s) { if (!s) return; if (s.seedEq && s.seedEq !== seedEq) { seedEq = s.seedEq; dirtyEq = true; rebuild(); } else if (dirty) rebuild(); modal = !!s.modal;
      if (s.t != null) { if (!th || th.sys !== p.sys) runTH(); play = { t: clamp(+s.t, 0, DUR), k: 0 }; } else if (play) { play = null; place(null); } },
  };
  return I;
};

/* ======================= elec — орон сууцны цахилгааны ачаалал ба хамгаалалт ======================= */
const EL = (X) => {
  const p = X.p, U = 230, ZE = 0.35, RHO = 0.0225, yF = 0.12;
  // IEC 60364-5-52, B.52.4: PVC, Cu, 2 ачаалалтай судал, 30 °C
  const IZ = { A1: { 1.5: 14.5, 2.5: 19.5, 4: 26, 6: 34, 10: 46 }, B1: { 1.5: 17.5, 2.5: 24, 4: 32, 6: 41, 10: 57 }, C: { 1.5: 19.5, 2.5: 27, 4: 36, 6: 46, 10: 63 } };
  const MTH = { A1: "A1 — дулаан тусгаарлагчтай ханан доторх хоолойд", B1: "B1 — хананы гадуур хоолойд", C: "C — шавар доор / хананд шууд" };
  const STD = [6, 10, 13, 16, 20, 25, 32, 40], SEC2 = [1.5, 2.5, 4, 6, 10];
  const COLC = ["#f59e0b", "#3b82f6", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4"];
  const CIR = [
    { id: "C1", n: "Гэрэлтүүлэг", kc: 1.0, S: 1.5, In: 10, cv: "B", L: 22, rcd: false, min: 1.5 },
    { id: "C2", n: "Өрөөний залгуур", kc: 0.6, S: 2.5, In: 16, cv: "B", L: 26, rcd: true, min: 2.5 },
    { id: "C3", n: "Гал тогооны залгуур", kc: 0.8, S: 2.5, In: 16, cv: "B", L: 14, rcd: true, min: 2.5 },
    { id: "C4", n: "Цахилгаан плитка", kc: 1.0, S: 4, In: 32, cv: "B", L: 12, rcd: false, min: 2.5 },
    { id: "C5", n: "Угаалгын машин", kc: 1.0, S: 2.5, In: 16, cv: "C", L: 10, rcd: true, min: 2.5 },
    { id: "C6", n: "Ус халаагч (бойлер 80 л)", kc: 1.0, S: 2.5, In: 16, cv: "B", L: 9, rcd: true, min: 2.5 },
  ];
  const DEF = CIR.map((c) => ({ S: c.S, In: c.In, cv: c.cv, L: c.L }));
  // хэрэглэгч: [нэр, хэлхээ, P (Вт), cosφ, анх асаалттай, x, y, z]
  const APP = [
    ["Гал тогооны гэрэл", 0, 36, 0.9, 1, -5.5, 1.75, -1.9], ["Зочны өрөөний гэрэл", 0, 60, 0.9, 1, -2.6, 1.75, -1.9], ["Унтлагын өрөөний гэрэл", 0, 40, 0.9, 0, 2.3, 1.75, -1.9], ["Угаалгын өрөөний гэрэл", 0, 24, 0.9, 0, -6.3, 1.18, 0.88], ["Коридорын гэрэл", 0, 20, 0.9, 1, -2.2, 1.18, 0.88],
    ["Телевизор", 1, 150, 0.95, 1, -1.4, 0.95, -1.95], ["Компьютер", 1, 350, 0.95, 1, 0.25, 0.9, -1.65], ["Индүү", 1, 2200, 1.0, 0, 2.3, 1.0, 2.3], ["Тоос сорогч", 1, 1600, 0.9, 0, -0.4, 0.3, 2.6],
    ["Цахилгаан данх", 2, 2000, 1.0, 0, -5.9, 1.1, -1.75], ["Богино долгионы зуух", 2, 1200, 0.9, 0, -4.95, 1.15, -1.75], ["Хөргөгч", 2, 150, 0.75, 1, -4.1, 1.0, -1.65],
    ["Цахилгаан плитка (4 шаталт + шүүгээ)", 3, 5800, 1.0, 0, -7.15, 1.0, -1.7],
    ["Угаалгын машин", 4, 2200, 0.95, 0, -5.6, 0.55, 2.85],
    ["Ус халаагч (бойлер)", 5, 2000, 1.0, 1, -7.42, 0.95, 1.15],
    ["Цахилгаан халаагуур 2 кВт (сунгагчаар)", 1, 2000, 1.0, 0, 3.05, 0.45, 2.75],
  ].map(([n, c, P, pf, on, x, y, z], i) => ({ i, n, c, c0: c, P, pf, on: !!on, on0: !!on, x, y, z, extra: i === 15, glow: [], spin: null }));
  const HEAT = APP[15];
  let lfT = 0, rcdTrip = false, mainOff = false, energy = 0, tsim = 0, sig = "", tScr = 0, tSld = 0, sc = null, lk = null, ovl = null, spark = null, testPt = null, recSet = new Set(), lastRes = "", stepsDone = new Set();
  CIR.forEach((c) => { c.trip = false; c.off = false; c.th = 0; c.k = 1; c.mag = c.cv === "B" ? 4 : 7.5; c.fault = 0; });
  /* ---- тооцоо ---- */
  const cosAvg = (P, Q) => P / (Math.hypot(P, Q) || 1);
  function design(c) { // суурилагдсан ба тооцооны ачаалал (extra — сунгагч, тооцоонд орохгүй)
    let P = 0, Q = 0; for (const a of APP) if (a.c0 === CIR.indexOf(c) && !a.extra) { P += a.P; Q += a.P * Math.tan(Math.acos(a.pf)); }
    const Pr = P * c.kc, Ib = Math.hypot(Pr, Q * c.kc) / U; return { P, Pr, Ib, pf: cosAvg(P, Q) };
  }
  const Iz = (c) => (IZ[p.meth] || IZ.C)[c.S] || 0;
  const dU = (c, I) => 2 * c.L * I * RHO / (c.S * U) * 100;
  const Zs = (c) => ZE + 2 * RHO * c.L / c.S;
  const Ik = (c) => 0.95 * U / Zs(c);
  const Ia = (c) => (c.cv === "B" ? 5 : 10) * c.In;
  const tTh = (c, m) => m <= 1.13 ? Infinity : Math.max(0.012, 52.4 * c.k / Math.pow(m - 1.13, 2.75));
  const tTrip = (c, m) => m >= c.mag ? 0.01 : tTh(c, m);
  function check(c) { const d = design(c), iz = Iz(c), du = dU(c, d.Ib), ik = Ik(c), t = tTrip(c, ik / c.In);
    const ok = { ib: d.Ib <= c.In, iz: c.In <= iz, du: du <= 4, dis: t <= 0.4, smin: c.S >= c.min }; return { d, iz, du, ik, zs: Zs(c), t, ok, all: ok.ib && ok.iz && ok.du && ok.dis && ok.smin }; }
  function demand() { // IET On-Site Guide хүснэгт A2-ийн diversity
    const D = CIR.map(design), light = 0.66 * D[0].Ib, cook = D[3].Ib > 10 ? 10 + 0.3 * (D[3].Ib - 10) : D[3].Ib, wh = D[5].Ib;
    const sock = [D[1].Ib, D[2].Ib, D[4].Ib].sort((a, b) => b - a), soc = sock[0] + 0.4 * (sock[1] + sock[2]), I = light + cook + wh + soc;
    const Pu = D.reduce((s, d) => s + d.P, 0), Pr = I * U * 0.97; let main = 63; for (const s of [25, 32, 40, 50, 63]) if (s >= I) { main = s; break; } return { I, Pu, Pr, Kc: Pr / Pu, main };
  }
  function powered(c) { return !mainOff && !c.trip && !c.off && (!c.rcd || !rcdTrip); }
  function curNow(c) { const ci = CIR.indexOf(c); if (!powered(c)) return 0; let P = 0, Q = 0; for (const a of APP) if (a.c === ci && a.on) { P += a.P; Q += a.P * Math.tan(Math.acos(a.pf)); } let I = Math.hypot(P, Q) / U; if (c.fault) I = Math.max(I, c.fault * c.In); return I; }
  /* ---- 3D: орон сууцны огтлол ---- */
  const wallM = X.mat("#f1f5f9", { r: 0.9 }), wood = X.mat("#b45309", { r: 0.7 }), white = X.mat("#f8fafc", { r: 0.4 }), dark = X.mat("#111827", { r: 0.5 }), glass = X.mat("#93c5fd", { r: 0.1, m: 0.3, op: 0.55 });
  X.tag(X.add(X.box(11.5, 0.12, 5.7, X.mat("#d9c7a7", { r: 0.8 })), -2.1, 0, 0.6), "Орон сууц ≈ 58 м² (2 өрөө), 230 В, TN-C-S");
  X.add(X.box(4.0, 0.006, 2.8, X.mat("#e2e8f0", { r: 0.6 })), -5.65, yF, -0.65); X.add(X.box(2.6, 0.006, 2.4, X.mat("#cbd5e1", { r: 0.5 })), -6.35, yF, 2.05);
  X.add(X.box(2.2, 0.008, 1.5, X.mat("#7c2d12", { r: 0.95 })), -1.4, yF, -0.6);
  const wall = (x1, z1, x2, z2, h, th = 0.12) => X.add(X.box(Math.abs(x2 - x1) || th, h, Math.abs(z2 - z1) || th, wallM), (x1 + x2) / 2, yF, (z1 + z2) / 2);
  wall(-7.82, -2.12, 3.62, -2.12, 2.0, 0.16); wall(-7.82, -2.12, -7.82, 3.4, 1.4, 0.15); wall(3.62, -2.12, 3.62, 3.4, 1.4, 0.15);
  for (const [a, b] of [[-7.75, -4.6], [-3.9, -1.5], [-0.7, 1.0]]) wall(a, 0.8, b, 0.8, 1.2);
  wall(-3.6, -2.05, -3.6, 0.8, 1.2); for (const [a, b] of [[-2.05, 1.6], [2.4, 3.35]]) wall(1.0, a, 1.0, b, 1.2); for (const [a, b] of [[0.8, 1.5], [2.3, 3.35]]) wall(-5.0, a, -5.0, b, 1.2);
  for (const x of [-5.6, -1.3, 2.3]) { X.add(X.box(1.3, 0.9, 0.04, glass), x, 0.85, -2.02); X.add(X.box(1.4, 0.06, 0.2, white), x, 0.8, -2.0); }
  const emis = (hex, e) => new T.MeshStandardMaterial({ color: X.col(hex), emissive: X.col(e), emissiveIntensity: 0, roughness: 0.4 });
  const room = (s, x, z) => X.label(s, [x, 2.15, z]);
  room("Гал тогоо", -5.6, -0.6); room("Зочны өрөө", -1.3, -0.6); room("Унтлагын өрөө", 2.3, 0.4); room("Угаалгын өрөө", -6.4, 1.9); room("Коридор", -2.3, 2.2);
  const G = (x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); X.g.add(g); return g; };
  // гал тогоо
  X.add(X.box(2.4, 0.86, 0.62, X.mat("#e7e5e4", { r: 0.6 })), -5.4, yF, -1.72); X.add(X.box(2.45, 0.04, 0.66, X.mat("#57534e", { r: 0.4 })), -5.4, yF + 0.86, -1.72);
  { const g = G(-7.15, yF, -1.7), b = X.box(0.6, 0.86, 0.62, white); g.add(b); const top = X.box(0.6, 0.02, 0.6, dark); top.position.y = 0.86; g.add(top); const bm = emis("#3f1d1d", "#ff3b1f");
    for (const [dx, dz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) { const bu = X.cyl(0.085, 0.085, 0.012, bm, { seg: 18 }); bu.position.set(dx, 0.88, dz); g.add(bu); }
    const ov = X.box(0.46, 0.3, 0.01, emis("#1f2937", "#f97316")); ov.position.set(0, 0.3, 0.315); g.add(ov); APP[12].glow.push(bm, ov.material); X.tag(b, "Цахилгаан плитка 5.8 кВт (C4)", () => tog(12)); }
  { const g = G(-5.9, yF + 0.9, -1.75), k = X.cyl(0.09, 0.08, 0.22, X.mat("#cbd5e1", { m: 0.8, r: 0.25 })); g.add(k); const led = X.box(0.03, 0.03, 0.01, emis("#1e3a8a", "#38bdf8")); led.position.set(0, 0.05, 0.09); g.add(led); APP[9].glow.push(led.material); X.tag(k, "Цахилгаан данх 2 кВт (C3)", () => tog(9)); }
  { const g = G(-4.95, yF + 0.9, -1.75), b = X.box(0.5, 0.3, 0.38, X.mat("#e5e7eb", { r: 0.4 })); g.add(b); const w = X.box(0.3, 0.2, 0.01, emis("#111827", "#fde68a")); w.position.set(-0.06, 0.05, 0.19); g.add(w); APP[10].glow.push(w.material); X.tag(b, "Богино долгионы зуух 1.2 кВт (C3)", () => tog(10)); }
  { const g = G(-4.1, yF, -1.65), b = X.box(0.62, 1.8, 0.65, white); g.add(b); const h = X.box(0.03, 0.4, 0.04, X.mat("#94a3b8", { m: 0.7 })); h.position.set(0.25, 0.9, 0.34); g.add(h); const led = X.box(0.04, 0.02, 0.01, emis("#14532d", "#22c55e")); led.position.set(-0.15, 1.6, 0.33); g.add(led); APP[11].glow.push(led.material); X.tag(b, "Хөргөгч 150 Вт (C3)", () => tog(11)); }
  X.add(X.box(0.9, 0.75, 0.7, wood), -5.6, yF, -0.2);
  // зочны өрөө
  X.add(X.box(1.4, 0.45, 0.4, X.mat("#44403c", { r: 0.6 })), -1.4, yF, -1.85);
  { const g = G(-1.4, 0.95, -2.0), b = X.box(1.2, 0.7, 0.05, dark); g.add(b); const s = X.box(1.12, 0.62, 0.01, emis("#0b1220", "#60a5fa")); s.position.set(0, 0.04, 0.03); g.add(s); APP[5].glow.push(s.material); X.tag(b, "Телевизор 150 Вт (C2)", () => tog(5)); }
  X.add(X.box(1.9, 0.42, 0.8, X.mat("#475569", { r: 0.9 })), -1.4, yF, 0.15); X.add(X.box(1.9, 0.42, 0.18, X.mat("#475569", { r: 0.9 })), -1.4, yF + 0.42, 0.47);
  X.add(X.box(1.0, 0.75, 0.55, wood), 0.25, yF, -1.65);
  { const g = G(0.25, yF + 0.75, -1.75), b = X.box(0.55, 0.36, 0.04, dark); b.position.y = 0.06; g.add(b); const s = X.box(0.5, 0.3, 0.01, emis("#0b1220", "#a5b4fc")); s.position.set(0, 0.09, 0.025); g.add(s); g.add(X.box(0.06, 0.06, 0.06, dark)); APP[6].glow.push(s.material); X.tag(b, "Компьютер 350 Вт (C2)", () => tog(6)); }
  // унтлагын өрөө
  X.add(X.box(1.6, 0.45, 2.0, X.mat("#a16207", { r: 0.7 })), 2.3, yF, -0.95); X.add(X.box(1.56, 0.08, 1.5, X.mat("#93c5fd", { r: 0.9 })), 2.3, yF + 0.45, -0.7); X.add(X.box(1.2, 0.1, 0.35, white), 2.3, yF + 0.45, -1.7);
  X.add(X.box(1.2, 0.04, 0.35, X.mat("#cbd5e1")), 2.3, yF + 0.82, 2.3); for (const dx of [-0.4, 0.4]) X.add(X.box(0.03, 0.82, 0.03, X.mat("#64748b", { m: 0.6 })), 2.3 + dx, yF, 2.3);
  { const g = G(2.3, yF + 0.86, 2.3), b = X.box(0.24, 0.1, 0.12, X.mat("#7c3aed", { r: 0.4 })); g.add(b); const led = X.box(0.03, 0.02, 0.01, emis("#450a0a", "#ef4444")); led.position.set(0, 0.07, 0.06); g.add(led); APP[7].glow.push(led.material); X.tag(b, "Индүү 2.2 кВт (C2)", () => tog(7)); }
  { const g = G(3.05, yF, 2.75), b = X.box(0.55, 0.6, 0.2, emis("#e5e7eb", "#f97316")); g.add(b); for (let i = 0; i < 6; i++) { const f = X.box(0.04, 0.56, 0.24, X.mat("#d1d5db", { r: 0.4 })); f.position.set(-0.22 + i * 0.088, 0.02, 0); g.add(f); } HEAT.glow.push(b.material); HEAT.g = g; g.visible = false; X.tag(b, "Цахилгаан халаагуур 2 кВт — сунгагчаар залгасан", () => tog(15)); }
  // угаалгын өрөө
  X.add(X.box(0.75, 0.55, 1.6, white), -7.3, yF, 2.2); X.add(X.box(0.6, 0.02, 1.45, X.mat("#7dd3fc", { r: 0.1 })), -7.3, yF + 0.5, 2.2);
  { const g = G(-5.6, yF, 2.85), b = X.box(0.6, 0.85, 0.6, white); g.add(b); const ring = new T.Mesh(new T.TorusGeometry(0.17, 0.03, 8, 24), X.mat("#94a3b8", { m: 0.7, r: 0.3 })); ring.position.set(0, 0.42, 0.31); g.add(ring);
    const dr = X.cyl(0.15, 0.15, 0.01, emis("#1e3a8a", "#38bdf8"), { seg: 6 }); dr.rotation.x = Math.PI / 2; dr.position.set(0, 0.42, 0.3); g.add(dr); APP[13].glow.push(dr.material); APP[13].spin = dr; X.tag(b, "Угаалгын машин 2.2 кВт (C5, RCD)", () => tog(13)); }
  { const g = G(-7.42, 0.55, 1.15), b = X.cyl(0.24, 0.24, 0.8, white, { seg: 22 }); g.add(b); const led = X.box(0.05, 0.03, 0.01, emis("#450a0a", "#ef4444")); led.position.set(0.0, 0.5, 0.24); g.add(led); for (const dx of [-0.08, 0.08]) { const pp = X.cyl(0.02, 0.02, 0.45, X.mat(dx < 0 ? "#2563eb" : "#dc2626", { m: 0.4 })); pp.position.set(dx, -0.43, 0.1); g.add(pp); } APP[14].glow.push(led.material); X.tag(b, "Ус халаагч (бойлер) 2 кВт, 80 л (C6)", () => tog(14)); }
  // коридор: хуваарилах самбар (жижиг), тоос сорогч
  X.tag(X.add(X.box(0.5, 0.6, 0.12, X.mat("#e5e7eb", { r: 0.5 })), -4.2, 0.62, 0.92), "Орон сууцны хуваарилах самбар (ЩК)");
  { const g = G(-0.4, yF, 2.6), b = X.cyl(0.16, 0.18, 0.28, X.mat("#dc2626", { r: 0.4 })); g.add(b); const led = X.box(0.04, 0.02, 0.01, emis("#14532d", "#22c55e")); led.position.set(0, 0.24, 0.16); g.add(led); APP[8].glow.push(led.material); X.tag(b, "Тоос сорогч 1.6 кВт (C2)", () => tog(8)); }
  // гэрлүүд
  APP.slice(0, 5).forEach((a, i) => { const g = G(a.x, a.y, a.z); const m = emis("#fef9c3", "#fde68a"); const s = X.sphere(0.09, m, { seg: 12 }); g.add(s); const br = X.box(0.04, 0.04, 0.12, X.mat("#94a3b8", { m: 0.6 })); br.position.z = a.z < 0 ? -0.06 : -0.06; g.add(br); a.glow.push(m); X.tag(s, a.n + " (C1)", () => tog(i)); });
  // кабелийн замууд (самбараас шалны дагуу)
  const cabM = COLC.map((c) => new T.MeshStandardMaterial({ color: X.col(c), roughness: 0.5, emissive: X.col(c), emissiveIntensity: 0 }));
  APP.forEach((a) => { if (a.extra) return; const pts = [[-4.2, 0.65, 0.99], [-4.2, 0.15, 0.99], [a.x, 0.15, 0.99], [a.x, 0.15, a.z + (a.z < 0.8 ? 0.08 : -0.08)], [a.x, Math.max(0.15, a.y - 0.1), a.z + (a.z < 0.8 ? 0.08 : -0.08)]];
    for (let k = 1; k < pts.length; k++) { const A = pts[k - 1], B = pts[k]; if (Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]) < 0.02) continue; const s = X.box(0.035, 1, 0.035, cabM[a.c]); X.g.add(s); seg(s, ...A, ...B); } });
  /* ---- том хуваарилах самбар (тавцангийн баруун талд) ---- */
  const db = new T.Group(); db.position.set(6.1, 0, -1.6); X.g.add(db);
  { const enc = X.box(4.15, 4.35, 0.8, X.mat("#e5e7eb", { r: 0.5 })); enc.position.z = -0.4; db.add(enc); const pnl = X.box(3.85, 4.05, 0.04, X.mat("#334155", { r: 0.6 })); pnl.position.set(0, 0.15, 0.0); db.add(pnl); X.tag(enc, "Хуваарилах самбар: тоолуур, QF0, ГТТ (RCD), автомат таслуурууд");
    for (const y of [1.3, 2.6]) { const r = X.box(3.7, 0.12, 0.05, X.mat("#cbd5e1", { m: 0.8, r: 0.3 })); r.position.set(0, y - 0.06, 0.04); db.add(r); } }
  const modv = (w, x, y, txt, col) => { const g = new T.Group(); g.position.set(x, y, 0.06); db.add(g); const b = X.box(w, 0.95, 0.5, X.mat(col || "#f8fafc", { r: 0.45 })); b.position.set(0, -0.475, 0.25); g.add(b);
    const sc2 = X.screen(w - 0.06, 0.28, { px: 160, bg: "#f8fafc", fg: "#0f172a" }); sc2.mesh.position.set(0, -0.3, 0.505); g.add(sc2.mesh); sc2.set(txt);
    const hp = new T.Group(); hp.position.set(0, 0.12, 0.5); g.add(hp); const hd = X.box(Math.min(0.14, w * 0.4), 0.2, 0.12, X.mat("#1f2937", { r: 0.5 })); hd.position.y = -0.1; hp.add(hd); hp.rotation.x = -0.45;
    const ind = X.box(0.08, 0.05, 0.01, emis("#14532d", "#22c55e")); ind.position.set(w * 0.3, 0.2, 0.505); g.add(ind); return { g, b, sc: sc2, hp, hd, ind }; };
  const mMain = modv(0.78, -1.25, 2.6, ["QF0", "C50 2P"]), mRcd = modv(0.78, -0.35, 2.6, ["QD1 40А", "30 мА A"], "#f1f5f9");
  const tbtn = X.cyl(0.06, 0.06, 0.06, "#facc15", { seg: 12 }); tbtn.rotation.x = Math.PI / 2; tbtn.position.set(0.22, -0.12, 0.53); mRcd.g.add(tbtn);
  X.tag(tbtn, "RCD-ийн «T» туршилтын товч — дарахад ГТТ таслах ёстой", () => { rcdTrip = true; lastEvt("RCD-ийн туршилтын товч: ГТТ таслав (сар бүр шалгана)"); });
  X.tag(mRcd.hd, "ГТТ (RCD)-ийг сэргээх", () => { rcdTrip = false; lk = null; });
  X.tag(mMain.hd, "Оролтын таслуур QF0 — асаах/унтраах", () => { mainOff = !mainOff; });
  const mcb = CIR.map((c, i) => { const m = modv(0.4, -1.33 + i * 0.47, 1.3, [c.id, c.cv + c.In]); X.tag(m.hd, `${c.id} ${c.n} — таслуурыг сэргээх/салгах`, () => { if (c.trip) { c.trip = false; c.th = 0; c.fault = 0; } else c.off = !c.off; }); X.tag(m.b, `${c.id} ${c.n}`); return m; });
  const meter = (() => { const g = new T.Group(); g.position.set(0.7, 3.75, 0.06); db.add(g); const b = X.box(1.5, 1.0, 0.45, X.mat("#f8fafc", { r: 0.45 })); b.position.set(0, -0.5, 0.225); g.add(b); const s = X.screen(1.2, 0.36, { px: 300, bg: "#cfe8c9", fg: "#0b2a0b" }); s.mesh.position.set(0, -0.32, 0.455); g.add(s.mesh);
    const led = X.box(0.06, 0.06, 0.01, emis("#450a0a", "#ef4444")); led.position.set(-0.55, -0.8, 0.455); g.add(led); X.tag(b, "Цахилгаан тоолуур (1 фаз, A анги)"); return { s, led }; })();
  X.label("Хуваарилах самбар", [6.1, 4.55, -1.4]);
  // хяналтын монитор — нэг шугамын схем
  X.add(X.box(1.6, 1.25, 1.0, X.mat("#475569", { r: 0.6 })), -2.4, 0, -3.0);
  const mon = X.monitor({ w: 7.8, h: 3.75 }); X.add(mon.g, -2.4, 1.25, -3.0); X.tag(mon.mesh, "Нэг шугамын схем (single-line diagram)");
  // оч (богино холболт), алдагдлын тэмдэг
  const spk = new T.Mesh(new T.SphereGeometry(0.16, 14, 10), new T.MeshBasicMaterial({ color: X.col("#fff7ae"), transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); spk.visible = false; X.g.add(spk);
  const cBlue = X.col("#93c5fd"), cYel = X.col("#fff7ae");
  const lbF = X.label("", [0, -50, 0], { cls: "hot" }), lbP = X.label("", [-2.4, 6.4, -3.0], { cls: "big" }); lbF.show(false);
  /* ---- харилцаа ---- */
  function tog(i) { const a = APP[i]; if (a === HEAT && !HEAT.g.visible) return; a.on = !a.on; const c = CIR[a.c]; if (a.on && !powered(c)) X.note(`${c.id} хэлхээнд хүчдэлгүй — ${rcdTrip && c.rcd ? "ГТТ (RCD)" : "автомат таслуур"}-ыг сэргээнэ үү`, true); stepOnce(0); }
  function stepOnce(i) { if (!stepsDone.has(i)) { stepsDone.add(i); X.step(i); } }
  function lastEvt(s) { X.note(s); }
  function trip(c, why, tReal) {
    if (c.trip) return; const I = why === "sc" ? Ik(c) : curNow(c) || c.fault * c.In, m = I / c.In; c.trip = true; c.th = 0;
    testPt = { m, t: tReal, c: c.id }; chart();
    const txt = why === "sc" ? `Богино холболт: I<sub>k</sub> = ${nf(I, 0)} А = ${nf(m, 1)}·I<sub>n</sub> → ${m >= c.mag ? "соронзон (шуурхай) салгагч" : "дулааны салгагч"} <b>${tReal < 0.1 ? nf(tReal * 1000, 0) + " мс" : nf(tReal, 2) + " с"}</b>-д таслав ${tReal <= 0.4 ? "✓ (≤ 0.4 с, IEC 60364-4-41)" : "✗ — 0.4 с-ээс удаан! Z<sub>s</sub> = " + nf(Zs(c), 2) + " Ом &gt; Z<sub>s,max</sub> = 0.95·U₀/I<sub>a</sub> = " + nf(0.95 * U / Ia(c), 2) + " Ом. Огтлолыг томруулах эсвэл B муруй сонгоно уу."}`
      : `Хэт ачаалал: I = ${nf(I, 1)} А = ${nf(m, 2)}·I<sub>n</sub> → ${c.id} (${c.cv}${c.In}) дулааны салгагч <b>${tReal >= 60 ? nf(tReal / 60, 1) + " мин" : nf(tReal, 1) + " с"}</b>-д таслав (IEC 60898-1: 1.13·I<sub>n</sub> — 1 ц-т таслахгүй, 1.45·I<sub>n</sub> — 1 ц дотор, 2.55·I<sub>n</sub> — 1…60 с).${c.In > Iz(c) ? ` <b>Анхаар:</b> I<sub>n</sub> = ${c.In} А &gt; I<sub>z</sub> = ${Iz(c)} А — кабель таслуураас өмнө хэт халж болзошгүй!` : ""}`;
    X.result(txt); X.note(`${c.id} таслуур таслав`, true); stepOnce(why === "sc" ? 3 : 4); addRow(c, why === "sc" ? "Б/х: таслав" : "Х/а: таслав"); sig = "";
  }
  function addRow(c, note) { const k = check(c); X.row([`${c.id} ${c.n}`, +(k.d.P / 1000).toFixed(2), +k.d.Ib.toFixed(1), c.S, k.iz, c.cv + c.In, +k.du.toFixed(2), +k.zs.toFixed(2), +k.ik.toFixed(0), note || (k.all ? "✓ шаардлага хангана" : "✗ " + [!k.ok.ib && "I_b>I_n", !k.ok.iz && "I_n>I_z", !k.ok.du && "ΔU>4%", !k.ok.dis && "t>0.4с", !k.ok.smin && "S бага"].filter(Boolean).join(", "))]); recSet.add(c.id); if (recSet.size >= 6) stepOnce(6); }
  const sel = () => CIR[Math.max(0, CIR.findIndex((c) => c.id === p.circ))];
  function syncSel() { const c = sel(); X.setParam("S", c.S); X.setParam("In", c.In); X.setParam("cv", c.cv); X.setParam("len", c.L); }
  /* ---- хугацаа–гүйдлийн муруй ---- */
  function chart() {
    const c = sel(), xm = c.cv === "B" ? 8 : 14, up = [], lo = [], mlo = c.cv === "B" ? 3 : 5, mup = c.cv === "B" ? 5 : 10;
    for (let m = 1.14; m < mup; m *= 1.06) { const t = Math.min(1e4, 157 / Math.pow(m - 1.13, 2.75)); up.push([+m.toFixed(3), +t.toPrecision(4)]); } up.push([mup, 0.1], [mup, 0.01], [xm, 0.01]);
    for (let m = 1.14; m < mlo; m *= 1.06) { const t = Math.min(1e4, 2.62 / Math.pow(m - 1.13, 2.75)); lo.push([+m.toFixed(3), +Math.max(0.1, t).toPrecision(4)]); } lo.push([mlo, Math.max(0.1, 2.62 / Math.pow(mlo - 1.13, 2.75))], [mlo, 0.005], [xm, 0.005]);
    const k = check(c), lines = [{ x: k.d.Ib / c.In, n: "I_b", c: "#16a34a" }, { x: k.iz / c.In, n: "I_z", c: "#f59e0b" }];
    if (k.ik / c.In <= xm) lines.push({ x: k.ik / c.In, n: "I_k", c: "#dc2626" });
    X.chartCfg({ x: `I / I_n  (${c.id}: ${c.cv}${c.In}, I_n = ${c.In} А)`, y: "t, с", type: "line", logy: true, xr: [0, xm], yr: [0.005, 10000], series: [{ n: "IEC 60898 дээд хязгаар", c: "#1d4ed8" }, { n: "доод хязгаар", c: "#93c5fd" }, { n: "Туршилт", c: "#dc2626" }], lines });
    X.plotSet(0, up); X.plotSet(1, lo);
    if (testPt && testPt.c === c.id) { const m = Math.min(xm, testPt.m), t = clamp(testPt.t, 0.005, 9999); X.plotSet(2, [[m, 0.005], [m, t], [Math.min(xm, m + 0.15), t]]); }
  }
  /* ---- нэг шугамын схем ---- */
  function sld() {
    const c = mon.ctx, W = mon.W, H = mon.H, S2 = sel(); c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    tx(c, "НЭГ ШУГАМЫН СХЕМ · 230 В, 50 Гц, TN-C-S", 18, 26, { s: 24, w: 800, c: "#93c5fd" }); const D = demand();
    let It = 0, Pt = 0; CIR.forEach((cc) => { const I = curNow(cc); It += I; }); for (const a of APP) if (a.on && powered(CIR[a.c])) Pt += a.P;
    tx(c, `P = ${nf(Pt / 1000, 2)} кВт · I = ${nf(It, 1)} А`, W - 18, 26, { s: 24, w: 800, c: "#fde68a", a: "right" });
    c.strokeStyle = mainOff ? "#64748b" : "#e2e8f0"; c.lineWidth = 4;
    const box = (x, y, w, h, t1, t2, col) => { rr(c, x, y, w, h, 8); c.fillStyle = "#111c33"; c.fill(); c.strokeStyle = col; c.lineWidth = 3; c.stroke(); txf(c, t1, x + w / 2, y + h * 0.36, w - 12, { s: 21, w: 800, c: "#f8fafc", a: "center" }); if (t2) txf(c, t2, x + w / 2, y + h * 0.74, w - 12, { s: 18, w: 700, c: "#cbd5e1", a: "center" }); };
    const ln = (x1, y1, x2, y2, col) => { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
    ln(40, 54, 40, 96, "#e2e8f0"); box(60, 58, 130, 60, "kWh", "тоолуур", "#22c55e"); ln(190, 88, 222, 88, "#e2e8f0"); box(222, 58, 150, 60, "QF0 C50", "2P · оролт", mainOff ? "#64748b" : "#22c55e");
    ln(40, 96, 60, 96, "#e2e8f0"); const busY = 150, onCol = mainOff ? "#64748b" : "#e2e8f0"; ln(372, 88, 404, 88, onCol); ln(404, 88, 404, busY, onCol); ln(60, busY, W - 40, busY, onCol);
    txf(c, `Тооцооны P_р = ${nf(D.Pr / 1000, 1)} кВт (K_c = ${nf(D.Kc, 2)}) · I_р = ${nf(D.I, 1)} А → QF0 ${D.main} А`, 430, 104, W - 450, { s: 19, w: 700, c: "#a5b4fc" });
    const rcdX = 400, subY = 252; ln(rcdX, busY, rcdX, 175, onCol); box(rcdX - 80, 175, 160, 56, "QD1 ГТТ", `40 А · ${p.rcd} мА`, rcdTrip ? "#ef4444" : "#22c55e"); const subCol = rcdTrip || mainOff ? "#64748b" : "#e2e8f0"; ln(rcdX, 231, rcdX, subY, subCol); ln(rcdX, subY, W - 40, subY, subCol);
    const xs = [110, 472, 612, 252, 752, 892], ys = [busY, subY, subY, busY, subY, subY];
    CIR.forEach((cc, i) => { const x = xs[i], y0 = ys[i], k = check(cc), on = powered(cc), I = curNow(cc), col = cc.trip ? "#ef4444" : !on ? "#64748b" : I > cc.In ? "#f97316" : "#22c55e";
      ln(x, y0, x, 268, y0 === busY ? onCol : subCol);
      box(x - 62, 268, 124, 58, `QF${i + 1} ${cc.cv}${cc.In}`, cc.trip ? "ТАСАРСАН" : cc.off ? "салгасан" : on ? `${nf(I, 1)} А` : "хүчдэлгүй", col);
      ln(x, 326, x, 350, on ? COLC[i] : "#475569");
      rr(c, x - 66, 350, 132, H - 362, 8); c.fillStyle = cc === S2 ? "#1e293b" : "#0f172a"; c.fill(); c.strokeStyle = cc === S2 ? "#fde68a" : COLC[i]; c.lineWidth = cc === S2 ? 4 : 2; c.stroke();
      txf(c, cc.id + " " + cc.n.split(" ")[0], x, 370, 122, { s: 19, w: 800, c: COLC[i], a: "center" }); txf(c, `${cc.S} мм² · ${cc.L} м`, x, 395, 122, { s: 18, w: 700, c: "#e2e8f0", a: "center" });
      txf(c, `I_b ${nf(k.d.Ib, 1)} А`, x, 419, 122, { s: 18, w: 700, c: k.ok.ib ? "#cbd5e1" : "#fca5a5", a: "center" }); txf(c, `ΔU ${nf(k.du, 2)} %`, x, 442, 122, { s: 18, w: 700, c: k.ok.du ? "#cbd5e1" : "#fca5a5", a: "center" });
      tx(c, k.all ? "✓" : "✗", x, 468, { s: 24, w: 800, c: k.all ? "#4ade80" : "#f87171", a: "center" }); });
    tx(c, "ГТТ-ээр хамгаалсан: C2, C3, C5, C6", 560, 222, { s: 17, w: 700, c: "#94a3b8" });
    mon.refresh();
  }
  /* ---- дүрслэлийн шинэчлэл ---- */
  function visual(dt) {
    const s = APP.map((a) => (a.on && powered(CIR[a.c]) ? 1 : 0)).join("") + CIR.map((c) => (c.trip ? "t" : c.off ? "o" : "n") + (curNow(c) > c.In ? "!" : "")).join("") + (rcdTrip ? "R" : "") + (mainOff ? "M" : "") + (HEAT.g.visible ? "H" : "");
    if (s !== sig) { sig = s;
      APP.forEach((a) => { const on = a.on && powered(CIR[a.c]); for (const m of a.glow) m.emissiveIntensity = on ? (a.i < 5 ? 1.6 : 1.0) : 0; });
      CIR.forEach((c, i) => { const m = mcb[i]; m.hp.rotation.x = c.trip || c.off ? 0.45 : -0.45; m.ind.material.emissiveIntensity = !c.trip && !c.off ? 1.2 : 0; m.ind.material.emissive.copy(X.col(c.trip ? "#ef4444" : "#22c55e")); m.ind.material.color.copy(X.col(c.trip ? "#450a0a" : "#14532d")); m.sc.set([c.id, c.cv + c.In]);
        cabM[i].emissiveIntensity = powered(c) ? (curNow(c) > c.In ? 0.9 : 0.25) : 0; cabM[i].color.copy(X.col(powered(c) ? COLC[i] : "#475569")); });
      mRcd.hp.rotation.x = rcdTrip ? 0.45 : -0.45; mRcd.ind.material.emissiveIntensity = rcdTrip ? 0 : 1.2; mRcd.sc.set(["QD1 40А", `${p.rcd} мА A`]); mMain.hp.rotation.x = mainOff ? 0.45 : -0.45; mMain.ind.material.emissiveIntensity = mainOff ? 0 : 1.2;
      tSld = 99; }
    if (APP[13].spin && APP[13].on && powered(CIR[4])) APP[13].spin.rotation.y += dt * 9;
    CIR.forEach((c, i) => { if (powered(c) && curNow(c) > c.In) cabM[i].emissiveIntensity = 0.5 + 0.5 * Math.sin(tsim * 2 + performance.now() / 120); });
    if (spark) { spark.t -= dt; spk.visible = spark.t > 0; const f = 0.6 + Math.random() * 0.9; spk.scale.set(f, f, f); spk.material.color.copy(spark.blue ? cBlue : cYel); if (spark.t <= 0) { spark = null; spk.visible = false; } }
  }
  const I = {
    title: "Орон сууцны цахилгааны ачаалал, кабель ба хамгаалалтын сонголт",
    goal: "2 өрөө орон сууцны хэрэглэгч бүрийн чадлаар хэлхээний тооцооны гүйдэл <b>I<sub>b</sub> = P/(U·cosφ)</b>-г олж, хэрэгцээний (diversity) коэффициентоор оролтын ачааллыг тооцоолох; кабелийн огтлолыг <b>I<sub>b</sub> ≤ I<sub>n</sub> ≤ I<sub>z</sub></b>, <b>ΔU ≤ 4 %</b> нөхцлөөр, автомат таслуурын гүйдэл, B/C муруйг <b>Z<sub>s</sub></b> ба 0.4 с-ийн таслалтаар сонгох; хэт ачаалал, богино холболт, газардлагын алдагдлын үед MCB ба 30 мА ГТТ (RCD) хэрхэн ажиллахыг загварчлах.",
    kit: ["Орон сууцны хуваарилах самбар: тоолуур, оролтын таслуур QF0, ГТТ (RCD) 40 А/30 мА A төрөл", "Автомат таслуур (MCB) IEC 60898-1: B, C муруй, 6…40 А", "Зэс кабель ВВГнг 3×1.5 / 3×2.5 / 3×4 / 3×6 мм²", "Хэрэглэгчид: плитка 5.8 кВт, данх 2 кВт, бойлер 2 кВт, угаалгын машин 2.2 кВт, гэрэлтүүлэг", "Фаз-тэгийн гогцооны эсэргүүцэл хэмжигч (Z<sub>s</sub>), ГТТ шалгагч, клещ-амперметр"],
    theory: "<p><b>Тооцооны гүйдэл</b>: I<sub>b</sub> = P<sub>р</sub>/(U·cosφ), P<sub>р</sub> = K<sub>c</sub>·ΣP (K<sub>c</sub> — хэрэгцээний коэффициент). Оролтын ачааллыг IET On-Site Guide-ийн diversity-ээр: гэрэлтүүлэг 66 %, плитка 10 А + үлдэгдлийн 30 %, бойлер 100 %, залгуурын хамгийн том хэлхээ 100 % + бусдын 40 % (СП 31-110: цахилгаан плиткатай нэг айлд ≈ 10 кВт).</p>" +
      "<p><b>Кабель</b> (IEC 60364-4-43, 5-52): I<sub>b</sub> ≤ I<sub>n</sub> ≤ I<sub>z</sub>; I<sub>z</sub> — суурилуулах аргаас хамаарна (C арга: 1.5 мм² → 19.5 А, 2.5 → 27, 4 → 36, 6 → 46 А). <b>Хүчдэлийн уналт</b>: ΔU% = 2·L·I·ρ/(S·U)·100 ≤ 4 % (ρ<sub>Cu,70°C</sub> = 0.0225 Ом·мм²/м).</p>" +
      "<p><b>MCB</b> (IEC 60898-1): 1.13I<sub>n</sub> — 1 ц-т таслахгүй, 1.45I<sub>n</sub> — 1 ц дотор таслана, 2.55I<sub>n</sub> — 1…60 с; соронзон салгагч B: 3–5I<sub>n</sub>, C: 5–10I<sub>n</sub>-д &lt; 0.1 с. <b>Гэмтлийн хамгаалалт</b> (IEC 60364-4-41, TN): Z<sub>s</sub> = Z<sub>e</sub> + R<sub>1</sub> + R<sub>2</sub>, I<sub>k</sub> = 0.95·U₀/Z<sub>s</sub> ≥ I<sub>a</sub> (B: 5I<sub>n</sub>, C: 10I<sub>n</sub>) → 0.4 с-ээс бага хугацаанд таслана.</p>" +
      "<p><b>ГТТ (RCD)</b> (IEC 61008): 0.5…1·I<sub>Δn</sub>-д таслана; I<sub>Δn</sub>-д ≤ 300 мс, 5I<sub>Δn</sub>-д ≤ 40 мс. 30 мА — хүнийг шууд хүрэлтээс хамгаалах нэмэлт хамгаалалт (IEC 60479-1: ≈ 40–50 мА·1 с-ээс дээш зүрхний фибрилляцын эрсдэл).</p>",
    safety: "Самбарт ажиллахаас өмнө оролтын таслуурыг салгаж, хүчдэлгүйг заагчаар шалгаж, «Бүү асаа — хүн ажиллаж байна» пайз өлгөнө. Угаалгын өрөө, гал тогооны залгуурыг заавал 30 мА ГТТ-ээр хамгаална; ГТТ-г сар бүр «T» товчоор шалгана. Кабелийн огтлолыг таслуураас бага сонгож болохгүй — гал түймрийн гол шалтгаан. Цахилгааны угсралтыг зөвхөн эрх бүхий цахилгаанчин гүйцэтгэнэ.",
    steps: ["Өрөө бүрийн хэрэглэгчийг (3D-д дарж асаах/унтраах) ба хэлхээг судлаад тооцооны чадал, K<sub>c</sub>-г ол.", "Хэлхээ бүрийн I<sub>b</sub>-г тооцоолж, кабелийн огтлолыг I<sub>b</sub> ≤ I<sub>n</sub> ≤ I<sub>z</sub> нөхцлөөр сонго.", "Хүчдэлийн уналтыг ΔU ≤ 4 % шалга — урт хэлхээнд огтлолыг томруул.", "MCB-ийн муруйг сонгож «Богино холболт» — Z<sub>s</sub>, I<sub>k</sub>-аар 0.4 с-ийн таслалтыг шалга.", "«Хэт ачаалал» — MCB хугацаа–гүйдлийн муруйгаар хэдэн секундэд таслахыг ажигла.", "«Газардлагын алдагдал» — 30 мА ГТТ-ийг 100/300 мА-тай харьцуулж хүнд үзүүлэх нөлөөг үнэл.", "Бүх хэлхээг «Бүртгэх» (эсвэл «Автомат сонголт») — шийдлийн хүснэгтийг гарга."],
    params: [
      { k: "circ", n: "Хэлхээ", opts: CIR.map((c) => [c.id, `${c.id} — ${c.n}`]), v: "C4" },
      { k: "S", n: "Кабелийн огтлол (Cu)", opts: SEC2.map((s) => [s, `${s} мм²`]), v: 4 },
      { k: "In", n: "Автомат таслуурын гүйдэл I_n", opts: STD.map((s) => [s, `${s} А`]), v: 32 },
      { k: "cv", n: "Таслуурын муруй", opts: [["B", "B (3–5·I_n)"], ["C", "C (5–10·I_n)"]], v: "B" },
      { k: "len", n: "Кабелийн урт L", u: "м", min: 3, max: 60, step: 1, v: 12 },
      { k: "meth", n: "Суурилуулах арга", opts: Object.entries(MTH).map(([k, v]) => [k, v]), v: "C" },
      { k: "rcd", n: "ГТТ-ийн мэдрэмж I_Δn", opts: [[30, "30 мА"], [10, "10 мА"], [100, "100 мА"], [300, "300 мА"]], v: 30 },
      { k: "leak", n: "Алдагдлын гүйдэл (хүнээр)", u: "мА", min: 5, max: 300, step: 5, v: 60 },
      { k: "speed", n: "Хугацааг хурдасгах", opts: [[60, "×60"], [10, "×10"], [1, "×1 (бодит)"]], v: 60 },
    ],
    actions: [{ k: "over", n: "Хэт ачаалал", icon: "fire", pri: true }, { k: "sc", n: "Богино холболт", icon: "zap" }, { k: "leak", n: "Газардлагын алдагдал", icon: "bolt" }, { k: "auto", n: "Автомат сонголт", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "fix", n: "Сэргээх", icon: "reset" }],
    chart: { x: "I / I_n", y: "t, с", type: "line", logy: true, series: [{ n: "IEC 60898 дээд хязгаар", c: "#1d4ed8" }, { n: "доод хязгаар", c: "#93c5fd" }, { n: "Туршилт", c: "#dc2626" }] },
    cols: ["Хэлхээ", "P_уст, кВт", "I_b, А", "S, мм²", "I_z, А", "MCB", "ΔU, %", "Z_s, Ом", "I_k, А", "Дүгнэлт"],
    view: { pos: [-0.4, 9.4, 14.6], target: [-0.6, 2.2, -0.2] },
    reset() { X.clearRows(); X.result(null); CIR.forEach((c, i) => { Object.assign(c, DEF[i], { trip: false, off: false, th: 0, fault: 0, k: 0.85 + Math.random() * 0.3 }); c.mag = (c.cv === "B" ? 4 : 7.5) * (0.92 + Math.random() * 0.16); });
      APP.forEach((a) => { a.on = a.on0; a.c = a.c0; }); HEAT.g.visible = false; rcdTrip = false; mainOff = false; sc = lk = ovl = spark = null; testPt = null; recSet.clear(); stepsDone.clear(); energy = 0; tsim = 0; sig = ""; tScr = 99; syncSel(); chart(); sld(); },
    onParam(k, v) {
      const c = sel();
      if (k === "circ") { syncSel(); chart(); sig = ""; stepOnce(0); return; }
      if (k === "S") c.S = +v; else if (k === "In") c.In = +v; else if (k === "cv") { c.cv = v; c.mag = (v === "B" ? 4 : 7.5) * (0.92 + Math.random() * 0.16); } else if (k === "len") c.L = +v;
      if (k === "speed" || k === "leak") { sig = ""; return; }
      const ch = check(c); if ((k === "S" || k === "In") && ch.ok.ib && ch.ok.iz) stepOnce(1); if ((k === "len" || k === "S") && ch.ok.du) stepOnce(2); if (k === "cv") stepOnce(3);
      testPt = null; chart(); sig = "";
    },
    onAction(k) {
      const c = sel(), ci = CIR.indexOf(c);
      if (k === "fix") { CIR.forEach((q) => { q.trip = false; q.off = false; q.th = 0; q.fault = 0; }); rcdTrip = false; mainOff = false; sc = lk = ovl = spark = null; HEAT.on = false; HEAT.g.visible = false; HEAT.c = 1; lbF.show(false); APP.forEach((a) => { a.on = a.on0; }); sig = ""; X.note("Бүх таслуурыг сэргээж, ачааллыг анхны төлөвт оруулав"); return; }
      if (k === "auto") { CIR.forEach((q) => { const d = design(q); let In = STD.find((s) => s >= d.Ib * 1.0001 && s >= (q.min > 1.5 ? 16 : 6)) || 40; if (q.id === "C1") In = Math.max(10, In); q.In = In; q.cv = q.id === "C5" ? "C" : "B"; q.mag = (q.cv === "B" ? 4 : 7.5);
          q.S = SEC2.find((s) => { q.S = s; const ch = check(q); return ch.ok.iz && ch.ok.du && ch.ok.dis && ch.ok.smin; }) || 10; });
        X.clearRows(); CIR.forEach((q) => addRow(q, "автомат сонголт ✓")); syncSel(); chart(); sig = ""; stepOnce(1); stepOnce(2); const D = demand();
        X.result(`<b>Автомат сонголт</b> (${MTH[p.meth].split(" — ")[0]} арга): хэлхээ бүрийн хамгийн бага огтлол, таслуурыг I<sub>b</sub> ≤ I<sub>n</sub> ≤ I<sub>z</sub>, ΔU ≤ 4 %, I<sub>k</sub> ≥ I<sub>a</sub> нөхцлөөр сонгов. Нийт суурилагдсан чадал ${nf(D.Pu / 1000, 1)} кВт, тооцооны ${nf(D.Pr / 1000, 1)} кВт (K<sub>c</sub> = ${nf(D.Kc, 2)}), I<sub>р</sub> = ${nf(D.I, 1)} А → оролтын таслуур ${D.main} А, оролтын кабель ≥ ${D.main <= 40 ? 10 : 16} мм².`); return; }
      if (k === "rec") { addRow(c); const ch = check(c); X.result(`${c.id} ${c.n}: P<sub>уст</sub> = ${nf(ch.d.P / 1000, 2)} кВт × K<sub>c</sub> ${c.kc} → I<sub>b</sub> = ${nf(ch.d.Ib, 1)} А (cosφ = ${nf(ch.d.pf, 2)}); ${c.S} мм² — I<sub>z</sub> = ${ch.iz} А (${p.meth} арга); ${c.cv}${c.In}: ${ch.ok.ib && ch.ok.iz ? "I<sub>b</sub> ≤ I<sub>n</sub> ≤ I<sub>z</sub> ✓" : "<b>I<sub>b</sub> ≤ I<sub>n</sub> ≤ I<sub>z</sub> биелэхгүй ✗</b>"}; ΔU = 2·${c.L}·${nf(ch.d.Ib, 1)}·0.0225/(${c.S}·230) = ${nf(ch.du, 2)} % ${ch.ok.du ? "≤ 4 % ✓" : "&gt; 4 % ✗"}; Z<sub>s</sub> = ${nf(ch.zs, 2)} Ом, I<sub>k</sub> = ${nf(ch.ik, 0)} А ${ch.ok.dis ? "≥" : "&lt;"} I<sub>a</sub> = ${Ia(c)} А ${ch.ok.dis ? "✓" : "✗"}.`); return; }
      if (k === "over") {
        if (!powered(c)) { X.note(`${c.id} хэлхээ тасарсан — эхлээд «Сэргээх»`, true); return; }
        for (const a of APP) if (a.c === ci && !a.extra) a.on = true;
        if (ci === 1 || ci === 2) { HEAT.c = ci; HEAT.g.visible = true; HEAT.on = true; if (ci === 2) HEAT.g.position.set(-6.6, yF, -0.5); else HEAT.g.position.set(3.05, yF, 2.75); } else c.fault = 1.5;
        const I0 = curNow(c), m = I0 / c.In, t = tTrip(c, m); ovl = { c, t0: tsim, tExp: t }; testPt = { m, t: isFinite(t) ? t : 9999, c: c.id }; chart(); sig = "";
        X.result(`Хэт ачаалал: ${c.id} хэлхээнд I = ${nf(I0, 1)} А = ${nf(m, 2)}·I<sub>n</sub>${ci === 1 || ci === 2 ? " (бүх хэрэглэгч + сунгагчаар 2 кВт халаагуур)" : " (хэрэглэгчийн гэмтэл — 1.5·I<sub>n</sub>)"}. ${isFinite(t) ? `Хугацаа–гүйдлийн муруйгаар ≈ ${t >= 60 ? nf(t / 60, 1) + " мин" : nf(t, 1) + " с"}-д дулааны салгагч таслах ёстой — хугацааг ×${p.speed} хурдасгав.` : "I ≤ 1.13·I<sub>n</sub> — таслуур таслахгүй (кабель I<sub>z</sub> ≥ I<sub>n</sub> бол аюулгүй)."}`);
        stepOnce(4); return; }
      if (k === "sc") {
        if (!powered(c)) { X.note(`${c.id} хэлхээ тасарсан — эхлээд «Сэргээх»`, true); return; }
        const ik = Ik(c), m = ik / c.In, t = tTrip(c, m); sc = { c, left: t, t }; const a = APP.find((q) => q.c === ci && !q.extra) || APP[0]; spark = { t: Math.max(0.5, t / +p.speed + 0.2) }; spk.position.set(a.x, Math.max(0.3, a.y), a.z + 0.25);
        lbF.show(true); lbF.pos[0] = a.x; lbF.pos[1] = Math.max(0.3, a.y) + 0.45; lbF.pos[2] = a.z; setL(lbF, `⚡ Богино холболт: I_k = ${nf(ik, 0)} А`); stepOnce(3); return; }
      if (k === "leak") {
        if (!powered(c)) { X.note(`${c.id} хэлхээ тасарсан — эхлээд «Сэргээх»`, true); return; }
        const a = APP.find((q) => q.c === ci && !q.extra) || APP[0], I = +p.leak, idn = +p.rcd, thr = idn * (0.62 + Math.random() * 0.3);
        spark = { t: 0.8, blue: true }; spk.position.set(a.x, Math.max(0.3, a.y), a.z + 0.25); lbF.show(true); lbF.pos[0] = a.x; lbF.pos[1] = Math.max(0.3, a.y) + 0.45; lbF.pos[2] = a.z; setL(lbF, `⚡ Хүнээр алдагдал I_Δ = ${I} мА`);
        const b = (t) => Math.max(10, 10 * Math.pow(t, -0.65)), c1 = (t) => Math.max(40, 50 * Math.pow(t, -0.5));
        const zone = (Im, t) => Im < 0.5 ? "AC-1 (мэдрэгдэхгүй)" : Im < b(t) ? "AC-2 (мэдрэгдэнэ, хор хөнөөлгүй)" : Im < c1(t) ? "AC-3 (булчин агшина, амьсгал давчдана — сэргэх боломжтой)" : "<b>AC-4 — зүрхний фибрилляцын аюул!</b>";
        if (c.rcd && I >= thr) { const t = clamp(0.02 + 0.12 * (idn / I) ** 2, 0.015, 0.3); lk = { left: t }; X.result(`Газардлагын алдагдал (${c.id}, хүний биеэр ${I} мА): ГТТ ${idn} мА (бодит таслах босго ≈ ${nf(thr, 0)} мА) <b>${nf(t * 1000, 0)} мс</b>-д таслав → IEC 60479-1: ${zone(I, t)}. ${idn <= 30 ? "30 мА ГТТ хүнийг шууд хүрэлтээс хамгаална ✓" : "Таслав ч мэдрэмж бага ГТТ (" + idn + " мА) нь зөвхөн гал түймрээс хамгаалах зориулалттай."}`); }
        else X.result(`Газардлагын алдагдал (${c.id}, хүний биеэр ${I} мА): ${c.rcd ? `ГТТ ${idn} мА (босго ≈ ${nf(thr, 0)} мА) <b>ТАСЛАХГҮЙ</b>` : "энэ хэлхээ ГТТ-гүй — MCB алдагдлын гүйдлийг мэдэрдэггүй"} → хүн 1 с орчим гүйдэлд байвал IEC 60479-1: ${zone(I, 1)}. ${I >= 30 ? "<b>30 мА ГТТ зайлшгүй шаардлагатай!</b>" : ""}`);
        stepOnce(5); return; }
    },
    tick(dt) {
      const sp = +p.speed || 1, dts = dt * sp; tsim += dts;
      let Pt = 0; for (const a of APP) if (a.on && powered(CIR[a.c])) Pt += a.P; energy += Pt * dts / 3.6e6;
      CIR.forEach((c) => { const I = curNow(c), m = I / c.In; if (m > 1.13) { c.th += dts / tTh(c, m); if (m >= c.mag) c.th = 1; } else c.th = Math.max(0, c.th - dts / 600); if (c.th >= 1 && !c.trip) trip(c, "ov", ovl && ovl.c === c ? tsim - ovl.t0 : tTrip(c, m)); });
      if (sc) { sc.left -= dts; if (sc.left <= 0) { const c = sc.c, t = sc.t; sc = null; trip(c, "sc", t); } }
      if (lk) { lk.left -= dts; if (lk.left <= 0) { lk = null; rcdTrip = true; X.note("ГТТ (RCD) таслав"); } }
      if (!spark && !sc && !lk && !lbF.hidden) { lfT += dt; if (lfT > 3) { lbF.show(false); lfT = 0; } } else lfT = 0;
      visual(dt);
      tScr += dt; if (tScr > 0.5) { tScr = 0; meter.s.set([`${energy.toFixed(3).padStart(9, "0")} кВт·ц`, `P = ${nf(Pt / 1000, 2)} кВт`]); meter.led.material.emissiveIntensity = Pt > 0 ? 1.5 : 0; }
      tSld += dt; if (tSld > 0.6) { tSld = 0; sld(); }
      let It = 0; CIR.forEach((c) => (It += curNow(c))); setL(lbP, `Σ P = ${nf(Pt / 1000, 2)} кВт · I = ${nf(It, 1)} А${rcdTrip ? " · ГТТ ТАСАРСАН" : ""}`);
    },
    read() { const c = sel(), k = check(c), D = demand(), I0 = curNow(c); return [["Сонгосон хэлхээ", `${c.id} ${c.n}`], ["I_b (тооцооны) / одоо", `${nf(k.d.Ib, 1)} / ${nf(I0, 1)}`, "А"], ["I_n ≤ I_z", `${c.cv}${c.In} ≤ ${k.iz} А ${k.ok.iz ? "✓" : "✗"}`], ["ΔU", `${nf(k.du, 2)} % ${k.ok.du ? "✓" : "✗"}`], ["Z_s / I_k", `${nf(k.zs, 2)} Ом / ${nf(k.ik, 0)} А`], ["Таслах хугацаа (I_k)", `${k.t < 0.1 ? nf(k.t * 1000, 0) + " мс" : nf(k.t, 2) + " с"} ${k.ok.dis ? "✓" : "✗"}`], ["Дулааны төлөв", nf(c.th * 100, 0), "%"], ["P_уст / P_р (K_c)", `${nf(D.Pu / 1000, 1)} / ${nf(D.Pr / 1000, 1)} кВт (${nf(D.Kc, 2)})`], ["Тоолуур", energy.toFixed(3), "кВт·ц"]]; },
    busy: () => !!(sc || lk || (ovl && !ovl.c.trip)),
    snap: () => ({ cir: CIR.map((c) => [c.S, c.In, c.cv, c.L, c.trip ? 1 : 0, c.off ? 1 : 0]), app: APP.map((a) => (a.on ? 1 : 0)), rcdTrip, mainOff, heat: HEAT.g.visible ? HEAT.c : -1 }),
    load(s) { if (!s || !Array.isArray(s.cir)) return; s.cir.forEach((q, i) => { const c = CIR[i]; if (!c || !q) return; [c.S, c.In, c.cv, c.L] = q; c.trip = !!q[4]; c.off = !!q[5]; });
      (s.app || []).forEach((v, i) => { if (APP[i]) APP[i].on = !!v; }); rcdTrip = !!s.rcdTrip; mainOff = !!s.mainOff; HEAT.g.visible = s.heat >= 0; if (s.heat >= 0) HEAT.c = s.heat; sig = ""; syncSel(); chart(); },
  };
  return I;
};

/* ======================= бүртгэл ======================= */
const MODES = { rc: RC, frame: FR, plate: PLT, dyn: DYN, elec: EL };
L.sim("struct", (X, mode) => (MODES[mode] || RC)(X));
})();
