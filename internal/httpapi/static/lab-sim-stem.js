/* surgalt.mn — лабораторийн хөдөлгүүрүүд «mechx», «print», «ai» (инженерчлэл, 3D загварчлал, хиймэл оюун — 6–12-р анги).
   mechx: lever — хөшүүргийн тэнцвэр, pulley — дамар (блок), gears — арааны дамжуулга, truss — фермийн гүүр, draw — гурван проекц.
   print: model — 3D загварчлал (биетүүдийг нэгтгэх/хасах), fdm — FDM 3D хэвлэл.
   ai:    img — зураг ангилагч (k-NN / MLP), text — текст ангилагч (Наив Байес), tree — шийдвэрийн мод (CART).
   Бүх тооцоо (момент, фермийн шугаман систем, эвольвент, зүсэгчийн тооцоо, сургалт) JS дээр бодитоор хийгдэнэ.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, DEG = Math.PI / 180, G = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gaussOf = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const seed0 = () => 1 + Math.floor(Math.random() * 2147483000);
const shuffle = (a, r = Math.random) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
const nf = (v, d) => { if (v == null || !isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mixc = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
// seg(mesh, a, b) — суурь нь y=0, өндөр нь 1 цилиндр/хайрцгийг a → b хооронд байрлуулна (кадр бүрд геометр үүсгэхгүй)
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.y = len; m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const rod = (X, r, c, o) => X.cyl(r, r, 1, c, Object.assign({ seg: 10 }, o || {}));
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// kill(obj) — объектыг үзэгдлээс авч геометр/материалыг нь чөлөөлнө (параметр өөрчлөгдөхөд дахин барихын өмнө)
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
function ctex(cv, o = {}) { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; if (o.nearest) { t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false; } if (o.repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; } return t; }
// cplane(w, h, pxW, {alpha, side2, lit}) → {mesh, cv, ctx, W, H, tex, refresh()} — канвас бүхий хавтгай (+z тийш харна)
function cplane(w, h, W, o = {}) {
  const H = Math.round(W * h / w), cv = canvas(W, H), ctx = cv.getContext("2d"), tex = ctex(cv, o);
  const mat = new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.alpha, depthWrite: !o.alpha, side: o.side2 ? T.DoubleSide : T.FrontSide });
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat); if (o.alpha) mesh.renderOrder = 3;
  return { mesh, cv, ctx, W, H, tex, refresh() { tex.needsUpdate = true; } };
}
/* ---------- 2D канвас (дэлгэцийн програм) ---------- */
const FN = "Manrope, system-ui, sans-serif", MONO = "ui-monospace, Menlo, Consolas, monospace";
function tx(c, s, x, y, o = {}) { c.font = `${o.w || 600} ${o.s || 15}px ${o.m ? MONO : FN}`; c.fillStyle = o.c || "#e2e8f0"; c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillText(String(s), x, y); }
// fitTx — tx шиг, гэхдээ maxW өргөнд багтахгүй бол үсгийн хэмжээг багасгана
function fitTx(c, s, x, y, maxW, o = {}) { const sz = o.s || 15; c.font = `${o.w || 600} ${sz}px ${o.m ? MONO : FN}`; const w = c.measureText(String(s)).width; tx(c, s, x, y, w > maxW ? Object.assign({}, o, { s: Math.max(6, sz * maxW / w) }) : o); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function pnl(c, x, y, w, h, t, sub) { rr(c, x, y, w, h, 10); c.fillStyle = "#0f172a"; c.fill(); c.strokeStyle = "#24324f"; c.lineWidth = 1.5; c.stroke(); if (t) tx(c, t, x + 12, y + 16, { s: 15, w: 700, c: "#93c5fd" }); if (sub) tx(c, sub, x + w - 12, y + 16, { s: 13, c: "#94a3b8", a: "right" }); }
function chrome(c, W, H, title, right) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0c1324"); g.addColorStop(1, "#080d18"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = "#141d33"; c.fillRect(0, 0, W, 34);
  ["#ef4444", "#f59e0b", "#22c55e"].forEach((cc, i) => { c.fillStyle = cc; c.beginPath(); c.arc(18 + i * 18, 17, 5.5, 0, TAU); c.fill(); });
  tx(c, title, 78, 17, { s: 15, w: 700 }); if (right) tx(c, right, W - 14, 17, { s: 14, c: "#93c5fd", a: "right", m: true });
}
function hbar(c, x, y, w, h, f, col, bg = "#1e293b") { rr(c, x, y, w, h, h / 2); c.fillStyle = bg; c.fill(); if (f > 0.001) { rr(c, x, y, Math.max(h, w * clamp(f, 0, 1)), h, h / 2); c.fillStyle = col; c.fill(); } }
function wrap(c, s, x, y, maxW, lh, o) { c.font = `${o?.w || 600} ${o?.s || 15}px ${FN}`; const words = String(s).split(" "); let line = ""; for (const w of words) { const t = line ? line + " " + w : w; if (c.measureText(t).width > maxW && line) { tx(c, line, x, y, o); y += lh; line = w; } else line = t; } if (line) { tx(c, line, x, y, o); y += lh; } return y; }
// Шугаман тэгшитгэлийн систем A·x = b (Гауссын арга, гол элемент сонголттой). A — мөрүүдийн массив. Бодогдохгүй бол null.
function solve(A, b) {
  const n = b.length, M = A.map((r, i) => r.concat(b[i]));
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-10) return null;
    if (p !== c) { const t = M[p]; M[p] = M[c]; M[c] = t; }
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r]; }
  return x;
}
// Жинтүүрийн ачаа: өлгүүр + 50 г ба 10 г-ын ховилтой жин (дээд үзүүр нь эх цэг)
function hanger(X, col) {
  const g = new T.Group(), LEN = 1.45;
  const hook = new T.Mesh(new T.TorusGeometry(0.07, 0.018, 6, 16, Math.PI * 1.5), X.mat("#9ca3af", { m: 0.85, r: 0.3 })); hook.position.y = -0.07; g.add(hook);
  const st = rod(X, 0.022, "#9ca3af", { m: 0.85, r: 0.3 }); st.scale.y = LEN - 0.14; st.position.y = -LEN; g.add(st);
  const pan = X.cyl(0.27, 0.27, 0.045, "#6b7280", { m: 0.7, r: 0.35 }); pan.position.y = -LEN; g.add(pan);
  const d50 = [], d10 = [];
  for (let i = 0; i < 10; i++) { const d = X.cyl(0.3, 0.3, 0.1, col, { m: 0.75, r: 0.3 }); g.add(d); d50.push(d); }
  for (let i = 0; i < 4; i++) { const d = X.cyl(0.21, 0.21, 0.05, "#d4a84b", { m: 0.8, r: 0.3 }); g.add(d); d10.push(d); }
  const unk = new T.Group(); const blk = X.rbox(0.62, 0.62, 0.62, 0.06, "#b08d3c", { m: 0.75, r: 0.32 }); unk.add(blk);
  const q = X.text("?", { w: 0.3, size: 72, color: "#1f2937" }); q.position.set(0, 0.31, 0.32); unk.add(q); unk.position.y = -LEN + 0.045; g.add(unk);
  return { g, LEN, set(m, hidden) {
    unk.visible = !!hidden; const n50 = hidden ? 0 : Math.floor(m / 50 + 1e-6), n10 = hidden ? 0 : Math.round((m - n50 * 50) / 10); let y = -LEN + 0.045;
    d50.forEach((d, i) => { d.visible = i < n50; if (i < n50) { d.position.y = y; y += 0.105; } });
    d10.forEach((d, i) => { d.visible = i < n10; if (i < n10) { d.position.y = y; y += 0.053; } });
  } };
}
// Пүршин динамометр: эх цэг — дээд цагираг, их бие доош 1.5 дм; set(F/Fmax) — заагч
function dynamo(X, maxN) {
  const g = new T.Group();
  const ring = new T.Mesh(new T.TorusGeometry(0.09, 0.022, 6, 16), X.mat("#9ca3af", { m: 0.85, r: 0.3 })); ring.position.y = -0.09; g.add(ring);
  const body = X.cyl(0.16, 0.16, 1.3, "#f1f5f9", { r: 0.35 }); body.position.y = -1.5; g.add(body);
  const capT = X.cyl(0.17, 0.17, 0.08, "#2563eb", { r: 0.4 }); capT.position.y = -0.24; g.add(capT);
  const capB = X.cyl(0.17, 0.17, 0.08, "#2563eb", { r: 0.4 }); capB.position.y = -1.56; g.add(capB);
  const sc = cplane(0.2, 1.1, 64, {}); const c = sc.ctx; c.fillStyle = "#fffdf5"; c.fillRect(0, 0, sc.W, sc.H); c.strokeStyle = "#111827"; c.fillStyle = "#111827"; c.font = "700 15px " + FN; c.textAlign = "right"; c.textBaseline = "middle";
  for (let i = 0; i <= 10; i++) { const y = 14 + (sc.H - 28) * i / 10; c.lineWidth = i % 5 ? 1.5 : 3; c.beginPath(); c.moveTo(4, y); c.lineTo(i % 5 ? 20 : 30, y); c.stroke(); if (i % 5 === 0) c.fillText(String(maxN * i / 10), 62, y); }
  sc.refresh(); sc.mesh.position.set(0, -0.9, 0.165); g.add(sc.mesh);
  const ptr = X.box(0.26, 0.035, 0.03, "#dc2626", { r: 0.4 }); g.add(ptr);
  const stem = rod(X, 0.022, "#9ca3af", { m: 0.85, r: 0.3 }); stem.position.y = -1.9; stem.scale.y = 0.5; g.add(stem);
  const hk = new T.Mesh(new T.TorusGeometry(0.07, 0.02, 6, 16, Math.PI * 1.5), X.mat("#9ca3af", { m: 0.85, r: 0.3 })); hk.position.y = -1.96; hk.rotation.z = Math.PI; g.add(hk);
  const D = { g, len: 2.03, set(f) { ptr.position.set(0, -0.355 - 1.09 * clamp(f, 0, 1.03), 0.175); } }; D.set(0); return D;
}

/* =====================================================================================================
   mechx — инженерийн дадлагын өрөө
   ===================================================================================================== */
const MX = {};

/* ======================= lever — хөшүүргийн тэнцвэр ======================= */
MX.lever = (X) => {
  const PH = 5.2, MB = 0.12, HS = 0.025, TMAX = 0.21;
  let th = 0, om = 0, mx = 250, bc = 0, pvX = 0, Fd = 0, Fsh = 0, nRec = 0, lblKey = "", balT = 0;
  const p = X.p;
  /* ---- тулгуур ---- */
  const stG = new T.Group(); X.add(stG);
  const sb = X.rbox(2.8, 0.22, 2.1, 0.08, "#2b3340", { r: 0.4 }); sb.position.z = -0.5; stG.add(sb);
  const post = X.cyl(0.09, 0.09, PH + 0.45, "#c7ccd4", { m: 0.85, r: 0.25 }); post.position.set(0, 0.2, -0.8); stG.add(post);
  const boss = X.rbox(0.36, 0.4, 0.36, 0.05, "#374151", { m: 0.5, r: 0.4 }); boss.position.set(0, PH - 0.2, -0.8); stG.add(boss);
  const axle = X.cyl(0.05, 0.05, 1.05, "#9ca3af", { m: 0.9, r: 0.2 }); axle.rotation.x = Math.PI / 2; axle.position.set(0, PH, -0.8); stG.add(axle);
  const nut = X.sphere(0.085, "#e11d48", { seg: 14 }); nut.position.set(0, PH, 0.27); stG.add(nut);
  X.tag(stG, "Тулгуур (эргэх тэнхлэг O)");
  /* ---- хөшүүрэг (метрийн шугам) ---- */
  const beamG = new T.Group(); X.add(beamG, 0, PH, 0);
  const beam = X.box(10, 0.3, 0.1, "#e8c98a", { r: 0.6 }); beamG.add(beam);
  const rl = cplane(10, 0.3, 2048, {}); { const c = rl.ctx, W = rl.W, H = rl.H; c.fillStyle = "#f3dba6"; c.fillRect(0, 0, W, H); c.strokeStyle = "#3f2d12"; c.fillStyle = "#3f2d12"; c.font = "700 22px " + FN; c.textAlign = "center"; c.textBaseline = "bottom";
    for (let i = 0; i <= 100; i++) { const x = 4 + (W - 8) * i / 100; c.lineWidth = i % 10 ? 1.5 : 3; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, i % 10 === 0 ? 24 : i % 5 === 0 ? 17 : 10); c.stroke(); if (i % 10 === 0) c.fillText(String(i), clamp(x, 18, W - 26), H - 3); } rl.refresh(); }
  beamG.add(rl.mesh);
  const hole = X.cyl(0.07, 0.07, 0.12, "#1f2937"); hole.rotation.x = Math.PI / 2; beamG.add(hole);
  const rider = (c) => { const r = X.rbox(0.14, 0.42, 0.2, 0.03, c, { r: 0.4 }); r.position.y = -0.21; beamG.add(r); return r; };
  const rd1 = rider("#2563eb"), rd2 = rider("#dc2626");
  X.tag(beamG, "Хөшүүрэг — 100 см шугам (120 г)");
  /* ---- ачаа ---- */
  const h1 = hanger(X, "#94a3b8"), h2 = hanger(X, "#94a3b8"); X.add(h1.g); X.add(h2.g);
  X.tag(h1.g, "Зүүн ачаа m₁ — товшиж +50 г", () => { if (p.unk) { X.note("Үл мэдэгдэх ачааг солихгүй"); return; } const v = p.m1 >= 500 ? 50 : Math.min(500, p.m1 + 50); X.setParam("m1", v); I.onParam("m1", v); });
  X.tag(h2.g, "Баруун ачаа m₂ — товшиж +50 г", () => { const v = p.m2 >= 500 ? 50 : Math.min(500, p.m2 + 50); X.setParam("m2", v); I.onParam("m2", v); });
  /* ---- 2, 3-р төрөл: динамометр бүхий рам ---- */
  const gant = new T.Group(); X.add(gant);
  // тулгуурын суурь (2, 3-р төрөлд x ∈ [−6.2, −3.4]) рамын хөлтэй давхцахгүйн тулд хөлийг ±6.95-д тавина
  [-6.95, 6.95].forEach((x) => { const b = X.rbox(1.1, 0.2, 1.5, 0.06, "#2b3340", { r: 0.4 }); b.position.x = x; gant.add(b); const c = X.cyl(0.08, 0.08, 8.5, "#c7ccd4", { m: 0.85, r: 0.25 }); c.position.set(x, 0.18, 0); gant.add(c); });
  const rail = X.box(14.1, 0.16, 0.16, "#64748b", { m: 0.6, r: 0.35 }); rail.position.y = 8.55; gant.add(rail);
  const dyn = dynamo(X, 10); dyn.g.position.y = 8.55; gant.add(dyn.g);
  const dstem = rod(X, 0.02, "#9ca3af", { m: 0.85, r: 0.3 }); gant.add(dstem);
  X.tag(dyn.g, "Динамометр (0–10 Н)");
  const lb1 = X.label("m₁", h1.g), lb2 = X.label("m₂", h2.g), lbF = X.label("F", [0, 7.3, 0.3], { cls: "big" }), lbO = X.label("O", [0, PH + 0.75, 0.2]);

  const cls = () => +p.cls || 1;
  const m1 = () => (p.unk ? mx : p.m1) / 1000;
  function layout() {
    const c = cls();
    if (c === 1) { bc = -p.pv / 10; pvX = 0; } else { bc = 4.8; pvX = -4.8; }
    const lim1 = c === 1 ? Math.floor((5 + bc) * 10 - 2) : 94, lim2 = c === 1 ? Math.floor((5 - bc) * 10 - 2) : 94;
    if (p.d1 > lim1) X.setParam("d1", lim1); if (p.d2 > lim2) X.setParam("d2", lim2);
    stG.position.x = pvX; beamG.position.x = pvX; beam.position.set(bc, -0.15, 0); rl.mesh.position.set(bc, 0, 0.052);
    rd1.position.x = c === 1 ? -p.d1 / 10 : p.d1 / 10; rd2.position.x = p.d2 / 10;
    gant.visible = c !== 1; h2.g.visible = c === 1; lb2.show(c === 1); lbF.show(c !== 1);
    h1.set(p.unk ? mx : p.m1, p.unk); h2.set(p.m2);
    lbO.pos[0] = pvX;
    const key = [c, p.unk, p.m1, p.m2, p.d1, p.d2].join();
    if (key !== lblKey) { lblKey = key; lb1.set(p.unk ? `m₁ = ? · d₁ = ${p.d1} см` : `m₁ = ${p.m1} г · d₁ = ${p.d1} см`); lb2.set(`m₂ = ${p.m2} г · d₂ = ${p.d2} см`); }
    if (c !== 1) { th = 0; om = 0; }
  }
  // моментууд (Н·см): зүүн (цагийн зүүний эсрэг эргүүлэх) ба баруун
  function moments() {
    const c = cls(), wb = MB * G * bc * 10; // хөшүүргийн жингийн момент (Н·см, + бол баруун тийш)
    if (c === 1) return { L: m1() * G * p.d1 + Math.max(0, -wb), R: p.m2 / 1000 * G * p.d2 + Math.max(0, wb) };
    return { L: Fd * p.d2, R: m1() * G * p.d1 + wb };
  }
  const I = {
    title: "Хөшүүргийн тэнцвэр — моментын дүрэм",
    goal: "Хөшүүргийн хоёр талын <b>хүчний моментыг</b> (M = F·d) хэмжиж, тэнцвэрийн нөхцөл ΣM<sub>зүүн</sub> = ΣM<sub>баруун</sub>-ыг шалгах; үл мэдэгдэх массыг олох; 1, 2, 3-р төрлийн хөшүүргийн хүчний хожоог харьцуулах.",
    kit: ["Метрийн шугам-хөшүүрэг (100 см, 120 г)", "Тулгуур штатив, тэнхлэг", "Өлгүүртэй ховилт жин: 50 г × 10, 10 г × 4 (хоёр иж)", "Үл мэдэгдэх масстай гуулин биет", "Динамометр 0–10 Н, рам", "Гулсдаг өлгүүр (хөх, улаан)"],
    theory: "<b>Хүчний момент</b>: M = F·d, энд d — тэнхлэгээс хүчний үйлчлэх шугам хүртэлх зай (мөр). Нэгж: Н·м (энд Н·см).<br><b>Тэнцвэрийн нөхцөл</b>: m₁g·d₁ = m₂g·d₂ → <b>d₂ = m₁d₁ / m₂</b> (d ∝ 1/m). Тулгуурыг төвөөс x зайд шилжүүлбэл хөшүүргийн өөрийн жин m<sub>х</sub>g нь төвдөө үйлчилж, m<sub>х</sub>g·x момент нэмэгдэнэ.<br><b>Хөдөлгөөний тэгшитгэл</b>: I·θ″ = ΣM − m<sub>нийт</sub>g·h·sin θ − c·θ′ (хүндийн төв тэнхлэгээс h доор байгаа тул жин тогтвортой тэнцэнэ).<br><b>Хүчний хожоо</b>: k = P/F = d<sub>F</sub>/d<sub>P</sub>. 1-р төрөл — тулгуур дунд (хайч, дөнгүүр); 2-р төрөл — ачаа дунд (түрдэг тэрэг, k &gt; 1); 3-р төрөл — хүч дунд (хямсаа, шуу; k &lt; 1 боловч замд хожно).<br><b>Механикийн алтан дүрэм</b>: хүчинд хэд дахин хожвол замд төдий дахин алдана: F·s<sub>F</sub> = P·s<sub>P</sub>.",
    safety: "Жинг өлгүүрт зөөлөн тавина — унагавал хөл гэмтээнэ. Хөшүүрэг хазайх үед хуруугаа доор нь бүү байлга. Динамометрийг хязгаараас (10 Н) хэтрүүлж бүү ач.",
    steps: ["1-р төрөл: m₁, d₁-ийг тогтмол үлдээж, m₂-ыг сонгоод d₂-ыг өөрчилж хөшүүргийг тэнцвэржүүл.", "«Бүртгэх» — тэнцсэн үеийн m₂, d₂-ыг хүснэгтэд ав (4–5 өөр m₂).", "График d₂ ↔ 1/m₂ шулуун гарахыг ажигла — налалт нь m₁·d₁.", "«Үл мэдэгдэх ачаа»-г идэвхжүүлж тэнцвэржүүлээд «Масс тодорхойлох» дар.", "Тулгуурыг шилжүүлж, хөшүүргийн өөрийн жингийн нөлөөг ажигла.", "2, 3-р төрөл: динамометрийн заалтыг ачааны жинтэй харьцуулж хүчний хожоог ол."],
    params: [
      { k: "cls", n: "Хөшүүргийн төрөл", opts: [[1, "1-р төрөл — тулгуур дунд"], [2, "2-р төрөл — ачаа дунд"], [3, "3-р төрөл — хүч дунд"]], v: 1 },
      { k: "m1", n: "Зүүн ачаа m₁", u: "г", min: 10, max: 500, step: 10, v: 200 },
      { k: "d1", n: "Ачааны мөр d₁", u: "см", min: 5, max: 94, step: 1, v: 30 },
      { k: "m2", n: "Баруун ачаа m₂ (1-р төрөл)", u: "г", min: 10, max: 500, step: 10, v: 150 },
      { k: "d2", n: "Мөр d₂ (ачаа m₂ / динамометр)", u: "см", min: 5, max: 94, step: 1, v: 30 },
      { k: "pv", n: "Тулгуурын шилжилт (1-р төрөл)", u: "см", min: -20, max: 20, step: 1, v: 0 },
      { k: "unk", n: "Үл мэдэгдэх ачаа (m₁-ийн оронд)", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "chk", n: "Масс тодорхойлох", icon: "check" }],
    chart: { x: "1/m₂, 1/кг", y: "d₂, см", type: "scatter", fit: true },
    cols: ["Төрөл", "m₁, г", "d₁, см", "m₂, г | F, Н", "d₂, см", "M₁, Н·см", "M₂, Н·см", "Төлөв"],
    view: { pos: [0, 6.6, 15.5], target: [0, 4.3, 0] },
    reset() { th = 0.02; om = 0; mx = 130 + 10 * Math.floor(Math.random() * 26); nRec = 0; lblKey = ""; X.plotClear(); X.clearRows(); X.result(null); layout(); },
    onParam(k, v) {
      // төрөл бүрийн анхны тохиргоо: 2-р төрөлд ачааг 500 г болгож хөшүүргийн өөрийн жингийн нөлөөг багасгана (3-р төрөлд 10 Н-оос хэтрэхгүй байхаар 200 г)
      if (k === "cls") { const c = +v; if (c === 2) { X.setParam("m1", 500); X.setParam("d1", 25); X.setParam("d2", 80); } else if (c === 3) { X.setParam("m1", 200); X.setParam("d1", 80); X.setParam("d2", 30); } else { X.setParam("m1", 200); X.setParam("d1", 30); X.setParam("d2", 30); } if (c !== 1) X.step(5); }
      if (k === "unk" && v) { mx = 130 + 10 * Math.floor(Math.random() * 26); X.result(null); }
      if (k === "pv" && +v !== 0) X.step(4);
      layout();
    },
    onAction(k) {
      const c = cls(), M = moments(), bal = c !== 1 || (Math.abs(M.L - M.R) / Math.max(M.L, M.R, 1e-6) < 0.012 && Math.abs(om) < 0.02);
      if (k === "clr") { X.plotClear(); X.clearRows(); X.result(null); nRec = 0; return; }
      if (k === "rec") {
        if (c === 1) {
          X.row([1, p.unk ? "?" : p.m1, p.d1, p.m2, p.d2, +M.L.toFixed(2), +M.R.toFixed(2), bal ? "тэнцсэн" : M.L > M.R ? "зүүн тийш" : "баруун тийш"]);
          if (bal) { X.plot(0, +(1000 / p.m2).toFixed(3), p.d2 + X.noise(0.15)); nRec++; X.step(1); if (nRec >= 3) X.step(2); }
          else X.note("Тэнцээгүй байна — d₂ эсвэл m₂-ыг тохируулна уу", true);
          if (nRec >= 4) X.result(`Тэнцвэрийн үед <b>d₂ ∝ 1/m₂</b>: графикийн налалт ≈ m₁·d₁ = ${nf(m1() * p.d1, 2)} кг·см. Момент тэнцэх нөхцөл m₁d₁ = m₂d₂ батлагдлаа.`);
        } else {
          const P = m1() * G, k = P / Fd, ki = p.d2 / p.d1, Mb = MB * G * bc * 10;
          X.row([p.d1 < p.d2 ? 2 : 3, p.unk ? "?" : p.m1, p.d1, +Fsh.toFixed(2), p.d2, +M.R.toFixed(2), +(Fsh * p.d2).toFixed(2), `хожоо ${nf(k, 2)} (идеал ${nf(ki, 2)})`]); X.step(5);
          X.result(`${p.d1 < p.d2 ? "2-р төрөл" : "3-р төрөл"}: ачааны жин P = ${nf(P, 2)} Н, динамометр F = ${nf(Fsh, 2)} Н → бодит хүчний хожоо k = P/F = <b>${nf(k, 2)}</b>; идеал (жингүй хөшүүрэгт) k = d₂/d₁ = <b>${nf(ki, 2)}</b> ${ki > 1 ? "(хүчинд хожиж, замд алдана)" : "(хүчинд алдаж, замд хожно)"}. Зөрүү нь хөшүүргийн өөрийн жингээс: 1.18 Н жин тулгуураас ${nf(bc * 10, 0)} см-т үйлчилж ${nf(Mb, 1)} Н·см нэмэлт момент үүсгэдэг тул F·d₂ = P·d₁ + m<sub>х</sub>g·x болж, бодит хожоо идеалаас бага гарна. Ачаа их байх тусам бодит хожоо идеалд ойртоно.`);
        }
      }
      if (k === "chk") {
        if (!p.unk) { X.note("Эхлээд «Үл мэдэгдэх ачаа»-г идэвхжүүлнэ үү", true); return; }
        if (c === 1 && !bal) { X.note("Хөшүүрэг тэнцээгүй байна", true); return; }
        const d1 = p.d1 + X.noise(0.2), d2 = p.d2 + X.noise(0.2);
        const est = c === 1 ? (p.m2 * d2 + MB * 1000 * bc * 10) / d1 : (Fsh * d2 / G * 1000 - MB * 1000 * bc * 10) / d1;
        X.step(3); X.result(`Үл мэдэгдэх масс: m₁ = ${c === 1 ? "m₂·d₂/d₁" : "(F·d₂/g − m<sub>х</sub>·x)/d₁"} = <b>${nf(est, 0)} г</b>. Жинхэнэ утга ${mx} г — алдаа ${nf(Math.abs(est - mx) / mx * 100, 1)} %.`);
      }
    },
    tick(dt) {
      const c = cls();
      if (c === 1) {
        const a1 = m1(), a2 = p.m2 / 1000, d1 = p.d1 / 100, d2 = p.d2 / 100, xb = bc / 10, Mt = a1 + a2 + MB;
        const Iz = a1 * d1 * d1 + a2 * d2 * d2 + MB * (1 / 12 + xb * xb) + 1e-4, ks = G * Mt * HS, cd = 2 * 0.3 * Math.sqrt(Iz * ks);
        const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
        for (let i = 0; i < n; i++) {
          const tq = G * (a1 * d1 - a2 * d2 - MB * xb) * Math.cos(th) - ks * Math.sin(th) - cd * om;
          om += tq / Iz * h; th += om * h;
          if (th > TMAX) { th = TMAX; if (om > 0) om = -om * 0.15; } else if (th < -TMAX) { th = -TMAX; if (om < 0) om = -om * 0.15; }
        }
        const M = moments(); if (Math.abs(M.L - M.R) / Math.max(M.L, M.R) < 0.012 && Math.abs(th) < 0.02) { balT += dt; if (balT > 0.6) X.step(0); } else balT = 0;
      } else {
        Fd = G * (m1() * p.d1 + MB * bc * 10) / p.d2; Fsh = lerp(Fsh, Math.min(Fd, 10.3) * (1 + 0.004 * Math.sin(performance.now() / 300)), Math.min(1, dt * 6));
        dyn.g.position.x = pvX + p.d2 / 10; dyn.set(Fsh / 10);
        const top = 8.55 - dyn.len; seg(dstem, dyn.g.position.x, PH + 0.15, 0, dyn.g.position.x, top + 0.02, 0); dstem.scale.x = dstem.scale.z = 1;
        lbF.pos[0] = dyn.g.position.x + 0.5; setL(lbF, Fd > 10 ? "F > 10 Н — хэтэрлээ!" : `F = ${nf(Fsh, 2)} Н`);
      }
      beamG.rotation.z = th;
      const cs = Math.cos(th), sn = Math.sin(th), x1 = c === 1 ? -p.d1 / 10 : p.d1 / 10, x2 = p.d2 / 10, yh = -0.21;
      h1.g.position.set(pvX + x1 * cs - yh * sn, PH + x1 * sn + yh * cs, 0);
      h2.g.position.set(pvX + x2 * cs - yh * sn, PH + x2 * sn + yh * cs, 0);
    },
    read() {
      const c = cls(), M = moments();
      if (c === 1) return [["ΣM зүүн", nf(M.L, 2), "Н·см"], ["ΣM баруун", nf(M.R, 2), "Н·см"], ["Хазайлт θ", nf(th / DEG, 1), "°"], ["Төлөв", Math.abs(M.L - M.R) / Math.max(M.L, M.R) < 0.012 ? "тэнцвэртэй" : M.L > M.R ? "зүүн тал хүнд" : "баруун тал хүнд"], ["d₂/d₁ (хожоо)", nf(p.d2 / p.d1, 2)]];
      const P = m1() * G;
      return [["Ачааны жин P", p.unk ? "?" : nf(P, 2), "Н"], ["Динамометр F", nf(Fsh, 2), "Н"], ["Момент F·d₂", nf(Fsh * p.d2, 1), "Н·см"], ["Төрөл", p.d1 < p.d2 ? "2-р (ачаа дунд)" : "3-р (хүч дунд)"], ["Бодит хожоо P/F", p.unk ? "?" : nf(P / Fd, 2)], ["Идеал хожоо d₂/d₁", nf(p.d2 / p.d1, 2)]];
    },
    busy: () => Math.abs(om) > 0.02,
    snap: () => ({ th, om, mx }),
    load(s) { if (!s) return; th = s.th ?? th; om = s.om ?? om; mx = s.mx ?? mx; layout(); },
  };
  return I;
};

/* ======================= pulley — дамар (блок), полиспаст ======================= */
MX.pulley = (X) => {
  const R = 0.45, YT = 7.9, BY = 0.25, WX = 3.4, WY = 0.81, TOPY = 9.15;
  const SYS = { fix: { n: 1, nm: "Тогтмол дамар" }, mov: { n: 2, nm: "Хөдөлгөөнт дамар", up: true }, t2: { n: 2, nm: "Полиспаст 2" }, t3: { n: 3, nm: "Полиспаст 3" }, t4: { n: 4, nm: "Полиспаст 4" } };
  const p = X.p; let h = 0, dir = 0, S = SYS.t2, sysG = null, lowG = null, strands = [], wheels = [], hmax = 2, Fsh = 0, yL0 = 2.5, hL = 0.7, eA = [0, 0, 0], eB = [0, 0, 0], recd = {}, topNote = false, crankA = 0;
  const steel = { m: 0.85, r: 0.28 }, ropeC = "#d6c7a1";
  /* ---- рам ---- */
  const fr = new T.Group(); X.add(fr);
  fr.add(X.rbox(8.6, BY, 2.8, 0.08, "#2b3340", { r: 0.45 }));
  [-2.5, 2.5].forEach((x) => { const c = X.box(0.22, TOPY - BY + 0.2, 0.22, "#94a3b8", { m: 0.6, r: 0.35 }); c.position.set(x, BY, -1.0); fr.add(c); });
  const topB = X.box(5.4, 0.24, 0.24, "#64748b", { m: 0.6, r: 0.35 }); topB.position.set(0, TOPY + 0.05, -1.0); fr.add(topB);
  const arm = X.box(0.2, 0.2, 1.5, "#64748b", { m: 0.6, r: 0.35 }); arm.position.set(0, TOPY + 0.05, -0.35); fr.add(arm);
  const cross = X.box(2.4, 0.18, 0.2, "#64748b", { m: 0.6, r: 0.35 }); cross.position.set(0, TOPY, 0.3); fr.add(cross);
  X.tag(fr, "Штатив-рам");
  // босоо шугам (см)
  const rul = cplane(0.42, 6.0, 72, {}); { const c = rul.ctx, W = rul.W, H = rul.H; c.fillStyle = "#fef3c7"; c.fillRect(0, 0, W, H); c.strokeStyle = "#3f2d12"; c.fillStyle = "#3f2d12"; c.font = "700 17px " + FN; c.textBaseline = "middle"; c.textAlign = "right";
    for (let i = 0; i <= 60; i++) { const y = H - 4 - (H - 8) * i / 60; c.lineWidth = i % 10 ? 1.3 : 2.6; c.beginPath(); c.moveTo(0, y); c.lineTo(i % 10 === 0 ? 26 : i % 5 === 0 ? 18 : 11, y); c.stroke(); if (i % 10 === 0 && i) c.fillText(String(i), W - 3, y); } rul.refresh(); }
  const rb = X.box(0.46, 6.0, 0.06, "#b58a3c", { r: 0.6 }); rb.position.set(-1.75, BY, -0.45); fr.add(rb); rul.mesh.position.set(-1.75, BY + 3.0, -0.415); fr.add(rul.mesh);
  X.tag(rb, "Босоо шугам (см) — ачааны өргөлт h");
  const ptr = X.box(0.9, 0.03, 0.03, "#dc2626"); X.add(ptr);
  /* ---- лебёдка (доод ба дээд) ---- */
  function winch() { const g = new T.Group(); const s1 = X.box(0.08, 0.75, 0.5, "#475569", { m: 0.5, r: 0.4 }); s1.position.z = -0.38; g.add(s1); const s2 = s1.clone(); s2.position.z = 0.38; g.add(s2);
    const dr = X.cyl(0.26, 0.26, 0.7, "#b45309", { r: 0.6 }); dr.rotation.x = Math.PI / 2; dr.position.set(0, 0.55, -0.35); g.add(dr);
    const cr = new T.Group(); cr.position.set(0, 0.55, 0.46); const a = X.box(0.08, 0.5, 0.06, "#9ca3af", steel); cr.add(a); const kn = X.cyl(0.06, 0.06, 0.3, "#111827"); kn.rotation.x = Math.PI / 2; kn.position.set(0, 0.46, 0); cr.add(kn); g.add(cr); return { g, cr }; }
  const wB = winch(); X.add(wB.g, WX, BY, 0); X.tag(wB.g, "Лебёдка — олсыг татна");
  const wT = winch(); wT.g.scale.setScalar(0.8); wT.g.rotation.z = Math.PI; X.add(wT.g, R + 0.21, TOPY - 0.02, 0.3);
  /* ---- ачаа ---- */
  const loadG = new T.Group(); X.add(loadG);
  const wgt = X.cyl(0.55, 0.55, 1, "#475569", { m: 0.7, r: 0.4 }); loadG.add(wgt);
  const eye = new T.Mesh(new T.TorusGeometry(0.1, 0.03, 6, 16), X.mat("#9ca3af", steel)); loadG.add(eye);
  const lstem = rod(X, 0.03, "#9ca3af", steel); loadG.add(lstem);
  X.tag(loadG, "Ачаа");
  const dyn = dynamo(X, 60); X.add(dyn.g); X.tag(dyn.g, "Динамометр (0–60 Н) — татах хүч F");
  const mark = X.sphere(0.075, "#ef4444", { seg: 12 }); X.add(mark); X.tag(mark, "Олсны тэмдэг — татсан урт s");
  const lbF = X.label("F", dyn.g, { cls: "big" }), lbP = X.label("P", loadG), lbS = X.label("", [0, TOPY + 0.6, -1]);

  function sheave(z) { const g = new T.Group(); g.rotation.x = Math.PI / 2; g.position.z = z;
    const w = X.lathe([[0.001, -0.06], [R + 0.07, -0.06], [R + 0.07, -0.035], [R - 0.03, 0], [R + 0.07, 0.035], [R + 0.07, 0.06], [0.001, 0.06]], "#e2e8f0", { m: 0.6, r: 0.3, seg: 32 }); g.add(w);
    for (let i = 0; i < 3; i++) { const d = X.cyl(0.075, 0.075, 0.13, "#334155"); d.position.set(Math.cos(i * TAU / 3) * 0.24, -0.065, Math.sin(i * TAU / 3) * 0.24); w.add(d); }
    const hub = X.cyl(0.07, 0.07, 0.16, "#dc2626"); hub.position.y = -0.08; w.add(hub); return { g, w }; }
  const arc = (z, a0, len) => { const m = new T.Mesh(new T.TorusGeometry(R, 0.027, 6, 22, len), X.mat(ropeC, { r: 0.8 })); m.rotation.z = a0; m.position.z = z; return m; };
  function block(zs, hookUp) { // дамруудын блок: хацар хавтан + тэнхлэг + дэгээ
    const g = new T.Group(), z0 = Math.min(...zs) - 0.13, z1 = Math.max(...zs) + 0.13;
    [z0, z1].forEach((z) => { const c = X.rbox(0.34, 1.45, 0.045, 0.02, "#1d4ed8", { m: 0.4, r: 0.4 }); c.position.set(0, -0.725, z); g.add(c); });
    const ax = X.cyl(0.045, 0.045, z1 - z0 + 0.1, "#9ca3af", steel); ax.rotation.x = Math.PI / 2; ax.position.z = z0 - 0.05; g.add(ax);
    [0.66, -0.66].forEach((y) => { const b = X.cyl(0.04, 0.04, z1 - z0, "#9ca3af", steel); b.rotation.x = Math.PI / 2; b.position.set(0, y, z0); g.add(b); });
    // дээд блокийн дэгээ мөр (тэнхлэг) хүртэл хүрнэ: YT + 0.66 + 0.66 = 9.22 > мөрийн доод тал TOPY + 0.05 = 9.20
    const hk = rod(X, 0.035, "#9ca3af", steel); hk.scale.y = hookUp ? TOPY + 0.07 - YT - 0.66 : 0.5; hk.position.set(0, hookUp ? 0.66 : -1.16, (z0 + z1) / 2); g.add(hk); return g;
  }
  function build() {
    kill(sysG); sysG = new T.Group(); X.g.add(sysG); lowG = new T.Group(); sysG.add(lowG); strands = []; wheels = [];
    S = SYS[p.sys] || SYS.t2; const n = S.n;
    const st = (a, b) => { const m = rod(X, 0.027, ropeC, { r: 0.8 }); sysG.add(m); strands.push({ m, a, b }); };
    hL = 0.4 + 0.16 * p.m; const hasLow = p.sys !== "fix";
    yL0 = BY + hL + 1.55; hmax = p.sys === "fix" ? 3.4 : S.up ? 1.3 : Math.min(2.6, 5.0 / n);
    wB.g.visible = !S.up; wT.g.visible = !!S.up;
    if (p.sys === "fix") {
      const u = sheave(0); u.g.position.y = YT; sysG.add(u.g); wheels.push({ w: u.w, f: -1 }); const bk = block([0], true); bk.position.y = YT; sysG.add(bk);
      st([-R, YT, 0, 0], [-R, BY + hL + 0.25, 0, 1]);
    } else if (S.up) {
      const l = sheave(0); lowG.add(l.g); wheels.push({ w: l.w, f: 0.5 }); lowG.add(block([0], false)); lowG.add(arc(0, Math.PI, Math.PI));
      st([-R, TOPY - 0.09, 0, 0], [-R, yL0, 0, 1]); st([R, yL0, 0, 1], [R, TOPY - 0.5, 0, 0]);
      // олсны үзүүрийн бэхэлгээ: хөндлөвчний доод талд (z 0.2–0.4) наалдсан хаалт, урагш олсны шугам (z = 0) хүртэл
      const an = X.box(0.14, 0.14, 0.46, "#111827", { m: 0.4, r: 0.5 }); an.position.set(-R, TOPY - 0.14, 0.14); sysG.add(an);
      const eyeA = new T.Mesh(new T.TorusGeometry(0.05, 0.016, 6, 14), X.mat("#9ca3af", steel)); eyeA.position.set(-R, TOPY - 0.17, 0); sysG.add(eyeA);
    } else {
      const zs = [0.24, 0.08, -0.08, -0.24], uz = [], lz = [];
      for (let k = 0; k < n; k++) (k % 2 ? lz : uz).push(zs[k]);
      for (let k = 0; k < n; k++) { const s = sheave(zs[k]); if (k % 2) lowG.add(s.g); else { s.g.position.y = YT; sysG.add(s.g); } wheels.push({ w: s.w, f: -(n - k) / n });
        if (k % 2) lowG.add(arc(zs[k], Math.PI, Math.PI)); else if (k) { const a = arc(zs[k], 0, Math.PI); a.position.y = YT; sysG.add(a); } }
      const ub = block(uz, true); ub.position.y = YT; sysG.add(ub); lowG.add(block(lz, false));
      for (let k = 1; k <= n; k++) { const x = k % 2 ? -R : R, last = k === n, zk = last ? zs[k - 1] : zs[k], zp = zs[k - 1];
        const up = [last && n % 2 === 0 ? 0 : x, last && n % 2 === 0 ? YT - 0.68 : YT, k % 2 ? zp : zk, 0], lo = [last && n % 2 ? 0 : x, last && n % 2 ? yL0 + 0.68 : yL0, k % 2 ? zk : zp, 1];
        st(up, lo); }
    }
    if (!S.up) { // U1-ээс лебёдка хүртэлх татах мөчир (шүргэгчээр)
      const z = p.sys === "fix" ? 0 : 0.24, dx = WX, dy = BY + WY - YT, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + Math.acos(R / d);
      eA = [R * Math.cos(a), YT + R * Math.sin(a), z]; eB = [WX, BY + WY, z * 0.3];
      const ar = arc(z, a, Math.PI - a); ar.position.y = YT; sysG.add(ar);
      const m = rod(X, 0.027, ropeC, { r: 0.8 }); sysG.add(m); seg(m, ...eA, ...eB);
      // динамометрийг шугам дагуу, лебёдкийн ойролцоо
      const ux = (eB[0] - eA[0]), uy = (eB[1] - eA[1]), ul = Math.hypot(ux, uy), t = (ul - 0.25 - dyn.len) / ul;
      dyn.g.quaternion.setFromUnitVectors(UP, _d.set(-ux / ul, -uy / ul, 0)); dyn.g.position.set(eA[0] + ux * t, eA[1] + uy * t, z);
    } else { eA = [R, yL0 + R + 0.35, 0]; eB = [R, TOPY - 0.5, 0]; dyn.g.quaternion.identity(); dyn.g.position.set(R, TOPY - 0.78, 0); }
    wgt.scale.y = hL; eye.position.y = hL + 0.08; lstem.position.y = hL + 0.16; lstem.scale.y = hasLow ? 0.38 : 0.1;
    shadow(sysG); upd(0);
  }
  function upd(ds) {
    const n = S.n, y = BY + h; loadG.position.set(p.sys === "fix" ? -R : 0, y, 0); lowG.position.y = yL0 + h;
    for (const s of strands) seg(s.m, s.a[0], s.a[1] + (s.a[3] ? h : 0), s.a[2], s.b[0], s.b[1] + (s.b[3] ? h : 0), s.b[2]);
    for (const w of wheels) w.w.rotation.y += w.f * ds / R;
    ptr.position.set(-1.3, y + hL, -0.4);
    const s = n * h;
    if (S.up) mark.position.set(R, eA[1] + s, 0.03); else { const ul = Math.hypot(eB[0] - eA[0], eB[1] - eA[1]), t = clamp((0.35 + s) / ul, 0, 1); mark.position.set(lerp(eA[0], eB[0], t), lerp(eA[1], eB[1], t), eA[2] + 0.04); }
    crankA += ds / 0.26; (S.up ? wT : wB).cr.rotation.z = -crankA;
  }
  // татах хүч: k — нэг дамрын дамжуулалтын коэффициент; чиглэл +1 өргөх, −1 буулгах, 0 барих
  function effort(d) {
    const n = S.n, k0 = 1 - p.fr / 100, k = d > 0 ? k0 : d < 0 ? 1 / k0 : 1, W = (p.m + (p.sys === "fix" ? 0 : p.mb)) * G; let sum = 0;
    for (let i = 0; i < n; i++) sum += Math.pow(k, S.up ? i : i + 1);
    return W / sum;
  }
  function ideal() { const P = p.m * G; X.plotSet(1, [1, 2, 3, 4].map((n) => [n, +(P / n).toFixed(3)])); lbP.set(`P = ${nf(p.m * G, 1)} Н (${nf(p.m, 1)} кг)`); }
  const I = {
    title: "Дамар (блок) ба полиспаст",
    goal: "Тогтмол, хөдөлгөөнт дамар болон полиспастаар ачаа өргөхөд шаардагдах <b>хүч F</b>, олсны <b>татсан урт s</b>-ийг хэмжиж, хүчний хожоо, ашигт үйлийн коэффициент (АҮК) ба «механикийн алтан дүрэм»-ийг шалгах.",
    kit: ["Штатив-рам, хөндлөвч", "Дамар (ховилтой дугуй) — 1–4 ш, хацар хавтантай блок", "Олс, лебёдка", "Пүршин динамометр 0–60 Н", "Ачаа 0.5–5 кг", "Босоо шугам, олсны улаан тэмдэг"],
    theory: "<b>Тогтмол дамар</b> хүчний чиглэлийг л өөрчилнө: F = P, s = h.<br><b>Хөдөлгөөнт дамар</b> ачааг хоёр мөчрөөр тулна: F = P/2, s = 2h.<br><b>Полиспаст</b>: ачааг тулах мөчрийн тоо n бол идеал нөхцөлд <b>F = P/n</b>, <b>s = n·h</b>.<br><b>Ажил</b>: A<sub>ашигтай</sub> = P·h, A<sub>зарцуулсан</sub> = F·s. Идеал машинд A<sub>аш</sub> = A<sub>зарц</sub> — хүчинд хожсон хэмжээгээр замд алдана.<br><b>Бодит дамар</b>: тэнхлэгийн үрэлтээс болж дамар бүрийг тойрох олсны таталт k = 1 − μ дахин буурна. Мөчрүүдийн таталт F·k, F·k², … тул P + P<sub>блок</sub> = F·Σkⁱ.<br><b>АҮК</b>: η = P·h / (F·s) = P / (n·F) &lt; 1. Хөдөлгөөнт блокийн өөрийн жин ба үрэлт АҮК-ийг бууруулна.",
    safety: "Өргөсөн ачааны доор гар, хөлөө бүү байлга. Олсыг гараа ороож бүү тат. Динамометрийн хязгаар (60 Н)-ыг бүү хэтрүүл. Ачааг огцом буулгахгүй.",
    steps: ["Системээ сонго (тогтмол дамраас эхэл), ачааны массыг тохируул.", "«Татах» товчийг дарж ачааг өргө — динамометрийн заалт F-ийг ажигла.", "Ачааны өргөлт h ба олсны татсан урт s-ийг харьцуул (s = n·h).", "«Бүртгэх» — систем бүрээр хэмжилт хийж хүснэгт, графикт ав.", "Үрэлт болон блокийн массыг өөрчилж АҮК хэрхэн өөрчлөгдөхийг судал.", "A = P·h ба A = F·s-ийг харьцуулж алтан дүрмийг тайлбарла."],
    params: [
      { k: "sys", n: "Систем", opts: [["fix", "Тогтмол дамар (n = 1)"], ["mov", "Хөдөлгөөнт дамар (n = 2)"], ["t2", "Полиспаст — 2 мөчир"], ["t3", "Полиспаст — 3 мөчир"], ["t4", "Полиспаст — 4 мөчир"]], v: "t2" },
      { k: "m", n: "Ачааны масс", u: "кг", min: 0.5, max: 5, step: 0.1, v: 2 },
      { k: "mb", n: "Хөдөлгөөнт блокийн масс", u: "кг", min: 0, max: 1, step: 0.05, v: 0.2 },
      { k: "fr", n: "Дамрын үрэлт (нэг дамарт)", u: "%", min: 0, max: 15, step: 1, v: 4 },
    ],
    actions: [{ k: "pull", n: "Татах (өргөх)", hold: true, icon: "plus", pri: true }, { k: "down", n: "Буулгах", hold: true, icon: "minus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Тулах мөчрийн тоо n", y: "Татах хүч F, Н", type: "both", series: [{ n: "Хэмжсэн F", c: "#e11d48" }, { n: "Идеал P/n", c: "#2563eb" }], xr: [0.5, 4.5] },
    cols: ["Систем", "n", "P, Н", "F, Н", "h, см", "s, см", "АҮК, %"],
    view: { pos: [1.2, 6.6, 18], target: [0.5, 4.9, 0] },
    reset() { h = 0; dir = 0; recd = {}; topNote = false; X.plotClear(); X.clearRows(); X.result(null); build(); ideal(); Fsh = 0; },
    onParam(k) { if (k === "sys" || k === "m") { h = 0; build(); X.step(0); } if (k === "m") ideal(); if (k === "fr" || k === "mb") X.step(4); },
    onAction(k, down) {
      if (k === "pull") { dir = down ? 1 : 0; return; }
      if (k === "down") { dir = down ? -1 : 0; return; }
      if (k === "clr") { recd = {}; X.plotClear(); X.clearRows(); X.result(null); ideal(); return; }
      if (k === "rec") {
        if (h < 0.05) { X.note("Эхлээд «Татах» товчоор ачааг өргөнө үү", true); return; }
        const n = S.n, P = p.m * G, F = effort(1) * (1 + X.noise(0.006)), hc = h * 10 + X.noise(0.1), sc = n * h * 10 + X.noise(0.15), eta = P / (n * F) * 100;
        X.row([S.nm, n, +P.toFixed(2), +F.toFixed(2), +hc.toFixed(1), +sc.toFixed(1), +eta.toFixed(1)]); X.step(3);
        recd[p.sys] = [n, +F.toFixed(2)]; X.plotSet(0, Object.values(recd).sort((a, b) => a[0] - b[0]));
        const Au = P * h / 10, As = F * n * h / 10;
        X.result(`<b>${S.nm}</b>: F = ${nf(F, 2)} Н (идеал P/n = ${nf(P / n, 2)} Н), хүчний хожоо ${nf(P / F, 2)} (идеал ${n}). Ашигтай ажил P·h = ${nf(Au, 2)} Ж, зарцуулсан F·s = ${nf(As, 2)} Ж → АҮК ${nf(eta, 1)} %. ${Object.keys(recd).length >= 3 ? "Мөчрийн тоо n өсөхөд F ≈ P/n буурч, s = n·h уртасна — хүчинд хожиж, замд алдана." : "Бусад системээр давтан хэмжээрэй."}`);
        if (Object.keys(recd).length >= 3) X.step(5);
      }
    },
    tick(dt) {
      if (dir) {
        const v = 1.3 / S.n * dir, h1 = clamp(h + v * dt, 0, hmax), dh = h1 - h; h = h1;
        if (dh) { upd(dh * S.n); X.step(1); if (h > 0.5) X.step(2); }
        else if (dir > 0 && !topNote) { topNote = true; X.note("Ачаа дээд хязгаартаа хүрлээ"); }
      }
      const moving = dir && h > 0 && h < hmax, F = h <= 0 && dir <= 0 ? 0 : effort(moving ? dir : 0);
      Fsh = lerp(Fsh, F, Math.min(1, dt * 7)); dyn.set(Fsh / 60);
    },
    read() { const n = S.n, P = p.m * G; return [["Татах хүч F", nf(Fsh, 2), "Н"], ["Ачааны жин P", nf(P, 2), "Н"], ["Өргөлт h", nf(h * 10, 1), "см"], ["Татсан олс s", nf(n * h * 10, 1), "см"], ["Хүчний хожоо P/F", Fsh < 0.3 ? "—" : nf(P / Fsh, 2)], ["АҮК η", nf(P / (n * effort(1)) * 100, 1), "%"]]; },
    busy: () => dir !== 0,
    snap: () => ({ h }),
    load(s) { if (!s) return; h = clamp(+s.h || 0, 0, hmax); upd(0); },
  };
  X.anim(() => { setL(lbF, `F = ${nf(Fsh, 1)} Н`); setL(lbS, `${S.nm} · n = ${S.n} · h = ${nf(h * 10, 1)} см · s = ${nf(S.n * h * 10, 1)} см`); });
  return I;
};

/* ======================= gears — арааны дамжуулга ======================= */
// Эвольвент шүдтэй арааны хөндлөн огтлол (шүдний тоо z, модуль m, хамжилтын өнцөг 20°) — T.Shape
function gearShape(z, m, bore) {
  const r = m * z / 2, a0 = 20 * DEG, rb = r * Math.cos(a0), ra = r + m, rf = Math.max(r - 1.25 * m, bore + m * 0.6), r0 = Math.max(rb, rf);
  const inv = (a) => Math.tan(a) - a, half = (q) => Math.PI / (2 * z) + inv(a0) - inv(Math.acos(Math.min(1, rb / q)));
  const pts = [], N = 5, P = (q, a) => pts.push(new T.Vector2(q * Math.cos(a), q * Math.sin(a)));
  for (let i = 0; i < z; i++) {
    const th = i * TAU / z, h0 = half(r0);
    if (rf < r0 - 1e-6) P(rf, th - h0);
    for (let j = 0; j <= N; j++) { const q = lerp(r0, ra, j / N); P(q, th - half(q)); }
    for (let j = N; j >= 0; j--) { const q = lerp(r0, ra, j / N); P(q, th + half(q)); }
    if (rf < r0 - 1e-6) P(rf, th + h0);
    P(rf, th + Math.PI / z);
  }
  const s = new T.Shape(pts);
  const hole = (x, y, q) => { const h = new T.Path(); h.absarc(x, y, q, 0, TAU, true); s.holes.push(h); };
  hole(0, 0, bore);
  if (z >= 26) { const k = z >= 44 ? 6 : 5; for (let i = 0; i < k; i++) hole(Math.cos((i + 0.5) * TAU / k) * r * 0.58, Math.sin((i + 0.5) * TAU / k) * r * 0.58, r * 0.19); }
  return s;
}
function gearGeo(z, m, w, bore = 0.07) { const g = new T.ExtrudeGeometry(gearShape(z, m, bore), { depth: w, bevelEnabled: false, curveSegments: 14 }); g.translate(0, 0, -w / 2); return g; }
MX.gears = (X) => {
  const p = X.p, Y0 = 3.75, W = 0.26, ETA = 0.97, GC = ["#f59e0b", "#3b82f6", "#22c55e", "#a855f7"];
  let ang = 0, trG = null, G4 = [], mod = 0.08, info = { i: 1, dir: 1, eta: 1, n2: 0, M2: 0 }, target = null, recs = [], dirty = true, scrT = 0, belt2 = 0, scrKey = "";
  /* ---- самбар, мотор, хэмжигч ---- */
  const bd = new T.Group(); X.add(bd);
  const plate = X.rbox(11.6, 6.9, 0.22, 0.08, "#b8c2d0", { r: 0.8 }); plate.position.set(0, 0.3, -0.5); bd.add(plate);
  [-4.6, 4.6].forEach((x) => { const f = X.rbox(0.5, 0.3, 2.2, 0.06, "#334155", { r: 0.5 }); f.position.set(x, 0, -0.5); bd.add(f); const b = X.box(0.14, 5, 0.14, "#64748b", { m: 0.5, r: 0.4 }); b.position.set(x, 0.2, -1.1); b.rotation.x = 0.12; bd.add(b); });
  X.tag(plate, "Угсралтын самбар");
  const motor = new T.Group(); X.add(motor);
  { const b = X.cyl(0.62, 0.62, 1.5, "#475569", { m: 0.6, r: 0.4 }); b.rotation.x = -Math.PI / 2; b.position.z = -0.62; motor.add(b); const c = X.cyl(0.66, 0.66, 0.12, "#1f2937"); c.rotation.x = -Math.PI / 2; c.position.z = -2.1; motor.add(c);
    for (let i = 0; i < 8; i++) { const f = X.box(0.04, 1.2, 0.1, "#334155"); f.rotation.x = -Math.PI / 2; f.position.set(Math.cos(i * TAU / 8) * 0.65, Math.sin(i * TAU / 8) * 0.65, -0.78); motor.add(f); }
    const j = X.rbox(0.5, 0.3, 0.6, 0.04, "#111827"); j.position.set(0, 0.6, -1.5); motor.add(j); }
  X.tag(motor, "Цахилгаан мотор (хөтлөгч гол)");
  const dev = X.device({ w: 2.7, h: 1.7, d: 1.3, color: "#1f2937", screen: { w: 2.3, h: 1.15, y: 1.0, px: 360, bg: "#04130c" }, label: "ТАХОМЕТР", labelColor: "#94a3b8", labelY: 0.2 });
  X.add(dev.g, 5.55, 0, 2.0, -0.5); X.tag(dev.g, "Тахометр ба моментын хэмжигч");
  const lbs = [0, 1, 2, 3].map(() => X.label("", [0, 0, 0])), lbT = X.label("", [0, 7.6, 0], { cls: "hot" });

  function plan() { // төвүүд, модуль, эргэлтийн харьцаа
    const tr = p.tr, z1 = p.z1, z2 = p.z2, z3 = p.z3, z4 = p.z4;
    let list;
    if (tr === "belt") { const gap = 1.3; list = [{ z: z1, x: 0, l: 0, nm: "d₁" }, { z: z2, x: (z1 + z2) / 2, l: 0, nm: "d₂", gap }]; }
    else if (tr === "idler") list = [{ z: z1, x: 0, l: 0, nm: "z₁" }, { z: z3, x: (z1 + z3) / 2, l: 0, nm: "z₃" }, { z: z2, x: (z1 + z3) / 2 + (z3 + z2) / 2, l: 0, nm: "z₂" }];
    else if (tr === "comp") list = [{ z: z1, x: 0, l: 0, nm: "z₁" }, { z: z2, x: (z1 + z2) / 2, l: 0, nm: "z₂" }, { z: z3, x: (z1 + z2) / 2, l: 1, nm: "z₃" }, { z: z4, x: (z1 + z2) / 2 + (z3 + z4) / 2, l: 1, nm: "z₄" }];
    else list = [{ z: z1, x: 0, l: 0, nm: "z₁" }, { z: z2, x: (z1 + z2) / 2, l: 0, nm: "z₂" }];
    const lo = Math.min(...list.map((g) => g.x - g.z / 2 - 1)), hi = Math.max(...list.map((g) => g.x + g.z / 2 + 1)), zm = Math.max(...list.map((g) => g.z));
    const gapU = tr === "belt" ? 1.3 : 0;
    mod = Math.min(0.085, (10.4 - gapU) / (hi - lo), 2.95 / (zm / 2 + 1));
    list.forEach((g) => { g.cx = (g.x - (lo + hi) / 2) * mod; g.r = g.z * mod / 2; });
    if (tr === "belt") { const a = list[0].r + list[1].r + gapU, c = (a + list[1].r - list[0].r) / 2; list[0].cx = -c; list[1].cx = a - c; }
    let i, dir, eta;
    if (tr === "belt") { i = z2 / z1 / 0.98; dir = 1; eta = 0.95; }
    else if (tr === "idler") { i = z2 / z1; dir = 1; eta = ETA * ETA; }
    else if (tr === "comp") { i = (z2 / z1) * (z4 / z3); dir = 1; eta = ETA * ETA; }
    else { i = z2 / z1; dir = -1; eta = ETA; }
    info = { i, dir, eta, n2: p.n1 / i, M2: p.M1 * i * eta, list };
  }
  function build() {
    kill(trG); trG = new T.Group(); X.g.add(trG); G4 = []; plan(); const tr = p.tr, list = info.list;
    list.forEach((d, k) => {
      const g = new T.Group(); g.position.set(d.cx, Y0, d.l ? W + 0.04 : 0); trG.add(g);
      const c = GC[k], spin = new T.Group(); g.add(spin);
      if (tr === "belt") {
        const pl = X.cyl(d.r, d.r, W, c, { m: 0.5, r: 0.4, seg: 48 }); pl.rotation.x = Math.PI / 2; pl.position.z = -W / 2; spin.add(pl);
        [-1, 1].forEach((s) => { const f = X.cyl(d.r + 0.05, d.r + 0.05, 0.03, c, { m: 0.5, r: 0.4, seg: 48 }); f.rotation.x = Math.PI / 2; f.position.z = s * (W / 2 + 0.015) - 0.015; spin.add(f); });
        for (let i = 0; i < 3; i++) { const h = X.cyl(d.r * 0.2, d.r * 0.2, 0.02, "#1f2937"); h.rotation.x = Math.PI / 2; h.position.set(Math.cos(i * TAU / 3) * d.r * 0.55, Math.sin(i * TAU / 3) * d.r * 0.55, W / 2 + 0.03); spin.add(h); }
      } else { const m = new T.Mesh(gearGeo(d.z, mod, W), X.mat(c, { m: 0.55, r: 0.38 })); spin.add(m); }
      const dot = X.cyl(0.05, 0.05, 0.02, "#ffffff", { e: "#ffffff", ei: 0.4 }); dot.rotation.x = Math.PI / 2; dot.position.set(Math.max(0.16, d.r - mod * 2.2), 0, W / 2 + (tr === "belt" ? 0.035 : 0.001)); spin.add(dot);
      // Хос шатлалтад z₄-ийн тэнхлэг z₂-ийн дугуйн дотор (a₃₄ < r₂ + m) орвол гол нь самбар руу z₂-ыг нэвтэлж чадахгүй —
      // ийм үед z₄-ийг урд талын «банжо» хавтан дээрх богино голд (z ≥ 0.15) суулгана
      const front = tr === "comp" && k === 3 && list[3].cx - list[1].cx < list[1].r + mod + 0.15;
      const hub = X.cyl(0.13, 0.13, front ? W + 0.04 : W + 0.12, "#334155", { m: 0.7, r: 0.3 }); hub.rotation.x = Math.PI / 2; hub.position.z = front ? -W / 2 - 0.02 : -W / 2 - 0.06; spin.add(hub);
      const sh = X.cyl(0.065, 0.065, front ? 0.45 : 0.75 + (d.l ? W : 0), "#9ca3af", { m: 0.9, r: 0.2 }); sh.rotation.x = Math.PI / 2; sh.position.z = front ? -0.15 : -0.5 - (d.l ? W + 0.04 : 0); g.add(sh);
      X.tag(g, `${d.nm} — ${tr === "belt" ? "шкив Ø" + nf(d.z * 5, 0) + " мм" : d.z + " шүдтэй араа"}`);
      G4.push({ g, spin, d, front });
    });
    if (G4[3] && G4[3].front) { // банжо: z₂/z₃-ийн голын урд үзүүрээс (z = 0.51) z₄-ийн богино гол хүртэлх тунгалаг хавтан
      const a = list[1].cx, b = list[3].cx, pm = X.mat("#bae6fd", { op: 0.5, r: 0.15 }), nm = X.mat("#475569", { m: 0.7, r: 0.3 });
      const bj = X.rbox(b - a + 0.34, 0.26, 0.04, 0.02, pm); bj.position.set((a + b) / 2, Y0 - 0.13, 0.53); bj.renderOrder = 2; trG.add(bj);
      [a, b].forEach((x) => { const n = X.cyl(0.09, 0.09, 0.05, nm, { seg: 6 }); n.rotation.x = Math.PI / 2; n.position.set(x, Y0, 0.55); trG.add(n); });
      X.tag(bj, "Банжо хавтан — z₄-ийн голыг урдаас барина (z₄ нь z₂-ын дугуйн дотор тул гол нь самбар хүрч чадахгүй)");
    }
    if (tr === "belt") { // ил туузан дамжуулга: шүргэгч шулуун + нум
      const A = list[0], B = list[1], a = B.cx - A.cx, gm = Math.asin((B.r - A.r) / a), t = 0.035, bm = X.mat("#1f2937", { r: 0.9, side: 2 });
      const arcM = (d, st, len) => { const m = new T.Mesh(new T.CylinderGeometry(d.r + t / 2, d.r + t / 2, W * 0.8, 40, 1, true, st, len), bm); m.rotation.x = Math.PI / 2; m.position.set(d.cx, Y0, 0); trG.add(m); };
      arcM(A, Math.PI + gm, Math.PI - 2 * gm); arcM(B, -gm, Math.PI + 2 * gm);
      [1, -1].forEach((s) => { const an = s * (Math.PI / 2 + gm), m = X.box(t, 1, W * 0.8, bm); trG.add(m);
        seg(m, A.cx + (A.r + t / 2) * Math.cos(an), Y0 + (A.r + t / 2) * Math.sin(an), 0, B.cx + (B.r + t / 2) * Math.cos(an), Y0 + (B.r + t / 2) * Math.sin(an), 0); });
    }
    motor.position.set(list[0].cx, Y0, 0); shadow(trG);
    lbs.forEach((l, k) => { const g = G4[k]; l.show(!!g); if (g) { l.pos[0] = g.d.cx; l.pos[1] = Y0 + g.d.r + mod + 0.42; l.pos[2] = g.d.l ? 0.5 : 0.2; } });
    pose(); curve(); dirty = false; scrT = 9;
  }
  function pose() { // шүд шүдэндээ яг таарах фаз
    const tr = p.tr, a1 = ang; if (!G4.length) return;
    const mesh = (aPrev, zp, zn) => Math.PI + Math.PI / zn - aPrev * zp / zn;
    G4[0].spin.rotation.z = a1;
    if (tr === "belt") { G4[1].spin.rotation.z = belt2; return; }
    if (tr === "idler") { const a3 = mesh(a1, p.z1, p.z3); G4[1].spin.rotation.z = a3; G4[2].spin.rotation.z = mesh(a3, p.z3, p.z2); return; }
    const a2 = mesh(a1, p.z1, p.z2); G4[1].spin.rotation.z = a2;
    if (tr === "comp") { G4[2].spin.rotation.z = a2; G4[3].spin.rotation.z = mesh(a2, p.z3, p.z4); }
  }
  function curve() { const pts = []; for (let k = 0; k <= 16; k++) { const i = 0.2 * Math.pow(60, k / 16); pts.push([+i.toFixed(3), +(p.n1 / i).toFixed(2)]); } X.plotSet(1, pts); }
  function names() {
    const L = info.list, n = [p.n1, 0, 0, 0], tr = p.tr;
    if (tr === "belt") n[1] = info.n2; else if (tr === "idler") { n[1] = -p.n1 * p.z1 / p.z3; n[2] = info.n2; } else if (tr === "comp") { n[1] = -p.n1 * p.z1 / p.z2; n[2] = n[1]; n[3] = info.n2; } else n[1] = -info.n2;
    L.forEach((d, k) => setL(lbs[k], `${d.nm} = ${tr === "belt" ? nf(d.z * 5, 0) + " мм" : d.z} · ${nf(Math.abs(n[k]), 0)} эрг/мин ${n[k] >= 0 ? "↻" : "↺"}`));
    setL(lbT, target ? `Даалгавар: i = ${nf(target, 2)} (n₂ = ${nf(p.n1 / target, 1)} эрг/мин)` : `i = ${nf(info.i, 3)} · η = ${nf(info.eta * 100, 0)} %`);
  }
  const I = {
    title: "Арааны дамжуулга — дамжуулгын харьцаа",
    goal: "Арааны шүдний тооноос <b>дамжуулгын харьцаа i</b>, гаралтын эргэлтийн хурд ба момент хэрхэн хамаарахыг судлах; завсрын араа, хос шатлалт болон туузан дамжуулгыг харьцуулж, өгөгдсөн харьцаанд тохирох дамжуулга зохион бүтээх.",
    kit: ["Угсралтын самбар, голууд", "Эвольвент шүдтэй шулуун араа (z = 8…60, хамжилтын өнцөг 20°)", "Шкив, хавтгай тууз", "Тогтмол гүйдлийн мотор (10–300 эрг/мин)", "Тахометр, моментын хэмжигч"],
    theory: "<b>Арааны хэмжээ</b>: хуваарийн диаметр d = m·z (m — модуль). Хамжих хоёр арааны модуль ижил байх ёстой; тэнхлэг хоорондын зай a = m(z₁ + z₂)/2.<br><b>Дамжуулгын харьцаа</b>: i = z₂/z₁ = n₁/n₂ = ω₁/ω₂. i &gt; 1 — бууруулах (хурд буурч, момент өснө), i &lt; 1 — өсгөх.<br><b>Момент</b>: M₂ = M₁·i·η, чадал P = M·ω = M·2πn/60 (алдагдлыг эс тооцвол хадгалагдана).<br><b>Чиглэл</b>: гадна хамжилтын хос араа эсрэг чиглэлд эргэнэ. <b>Завсрын араа</b> (z₃) харьцааг өөрчлөхгүй, зөвхөн чиглэлийг эргүүлнэ.<br><b>Хос шатлалт дамжуулга</b>: i = (z₂/z₁)·(z₄/z₃) — жижиг араагаар их харьцаа гаргана.<br><b>Туузан дамжуулга</b>: i = d₂/d₁, чиглэл ижил; гулсалт ≈ 2 %.<br>Нэг хамжилтын АҮК η ≈ 0.97, туузных ≈ 0.95. Шүдний хажуу нь <b>эвольвент</b> муруй тул харьцаа эргэлтийн турш тогтмол байна.",
    safety: "Эргэж буй арааны хамжилтад хуруу, ханцуй, үсээ бүү ойртуул. Араа солихдоо моторыг зогсооно. Хамгаалалтын хаалттай үед л ажиллуулна.",
    steps: ["Энгийн дамжуулга: z₁, z₂-ыг сонгож «Ажиллуулах» — араанууд эсрэг чиглэлд эргэхийг ажигла.", "Тахометрээс n₂-ыг уншиж i = n₁/n₂ = z₂/z₁ болохыг шалга; «Бүртгэх».", "z₂-ыг өөрчилж 4–5 хэмжилт хий — график n₂ ↔ i гипербол (n₂ = n₁/i).", "Завсрын араа нэм: харьцаа өөрчлөгдөхгүй, чиглэл эргэхийг ажигла.", "Хос шатлалт дамжуулгаар i &gt; 10 гарга; моментын өсөлтийг тэмдэглэ.", "«Даалгавар» авч, өгөгдсөн i-д тохирох шүдний тоог сонгоод «Шалгах»."],
    params: [
      { k: "tr", n: "Дамжуулгын схем", opts: [["simple", "Энгийн хос араа (z₁ → z₂)"], ["idler", "Завсрын араатай (z₁ → z₃ → z₂)"], ["comp", "Хос шатлалт (z₁→z₂ = z₃→z₄)"], ["belt", "Туузан дамжуулга (d₁ → d₂)"]], v: "simple" },
      { k: "z1", n: "Хөтлөгч z₁", u: "шүд", min: 8, max: 40, step: 1, v: 16 },
      { k: "z2", n: "Хөтлөгдөгч z₂", u: "шүд", min: 8, max: 60, step: 1, v: 32 },
      { k: "z3", n: "z₃ (завсрын / 2-р шатны хөтлөгч)", u: "шүд", min: 8, max: 40, step: 1, v: 12 },
      { k: "z4", n: "z₄ (2-р шатны хөтлөгдөгч)", u: "шүд", min: 8, max: 60, step: 1, v: 36 },
      { k: "n1", n: "Оролтын хурд n₁", u: "эрг/мин", min: 10, max: 300, step: 10, v: 120 },
      { k: "M1", n: "Оролтын момент M₁", u: "Н·м", min: 0.5, max: 10, step: 0.5, v: 2 },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "task", n: "Даалгавар", icon: "shuffle" }, { k: "chk", n: "Шалгах", icon: "check" }],
    chart: { x: "Дамжуулгын харьцаа i", y: "Гаралтын хурд n₂, эрг/мин", type: "both", series: [{ n: "Хэмжсэн", c: "#e11d48" }, { n: "n₁ / i", c: "#93c5fd" }] },
    cols: ["Схем", "Шүдний тоо", "i", "n₁", "n₂, эрг/мин", "M₂, Н·м", "P₂, Вт"],
    view: { pos: [0.6, 5.6, 15.2], target: [0.6, 3.6, 0] },
    running: false,
    reset() { ang = 0; belt2 = 0; target = null; recs = []; I.running = false; X.act("run", { n: "Ажиллуулах", icon: "play", on: false }); X.plotClear(); X.clearRows(); X.result(null); build(); },
    onParam(k) { if (k === "n1" || k === "M1") { plan(); curve(); scrT = 9; } else dirty = true; },
    onAction(k) {
      if (dirty) build();
      if (k === "run") { I.running = !I.running; X.act("run", { n: I.running ? "Зогсоох" : "Ажиллуулах", icon: I.running ? "stop" : "play", on: I.running }); X.step(0); return; }
      const tr = p.tr, zs = tr === "comp" ? `${p.z1}/${p.z2} · ${p.z3}/${p.z4}` : tr === "idler" ? `${p.z1}/${p.z3}/${p.z2}` : `${p.z1}/${p.z2}`;
      if (k === "rec") {
        if (!I.running) { X.note("Эхлээд дамжуулгыг ажиллуулна уу", true); return; }
        const n2 = info.n2 * (1 + X.noise(0.004)), M2 = info.M2 * (1 + X.noise(0.01)), nm = { simple: "Энгийн", idler: "Завсрын", comp: "Хос шатлалт", belt: "Туузан" }[tr];
        X.row([nm, zs, +info.i.toFixed(3), p.n1, +n2.toFixed(1), +M2.toFixed(2), +(M2 * n2 * TAU / 60).toFixed(1)]);
        recs.push([+info.i.toFixed(3), +n2.toFixed(1)]); X.plotSet(0, recs.slice().sort((a, b) => a[0] - b[0])); X.step(1); if (recs.length >= 4) X.step(2); if (tr === "idler") X.step(3); if (tr === "comp") X.step(4);
        X.result(`<b>${nm}</b> дамжуулга: i = ${nf(info.i, 3)} → n₂ = n₁/i = ${nf(info.n2, 1)} эрг/мин (${info.dir > 0 ? "ижил" : "эсрэг"} чиглэл), M₂ = M₁·i·η = ${nf(info.M2, 2)} Н·м. Чадал: P₁ = ${nf(p.M1 * p.n1 * TAU / 60, 1)} Вт → P₂ = ${nf(info.M2 * info.n2 * TAU / 60, 1)} Вт (η = ${nf(info.eta * 100, 0)} %). Хурдад алдсан хэмжээгээр моментод хожно.`);
      }
      if (k === "task") { const opts = [0.4, 0.5, 0.75, 1.5, 2, 2.5, 3, 4, 5, 6, 9, 12, 15, 20]; target = opts[Math.floor(Math.random() * opts.length)]; X.result(`<b>Даалгавар.</b> Дамжуулгын харьцаа <b>i = ${nf(target, 2)}</b> (±3 %) байх дамжуулга зохион бүтээ: n₁ = ${p.n1} эрг/мин үед n₂ ≈ ${nf(p.n1 / target, 1)} эрг/мин. ${target > 7.5 ? "Зөвлөмж: нэг хос араагаар i ≤ 7.5 тул хос шатлалт схем хэрэгтэй." : ""} Бэлэн болмогц «Шалгах» дар.`); scrT = 9; }
      if (k === "chk") {
        if (!target) { X.note("Эхлээд «Даалгавар» авна уу", true); return; }
        const err = Math.abs(info.i - target) / target * 100, ok = err <= 3; X.step(5);
        X.result(ok ? `✓ <b>Зөв!</b> Таны дамжуулга (${zs}) i = ${nf(info.i, 3)} — зорилтот ${nf(target, 2)}-оос ${nf(err, 1)} % зөрүүтэй. Гаралтын момент ${nf(info.M2, 2)} Н·м.` : `✗ Одоогийн харьцаа i = ${nf(info.i, 3)}, зорилт ${nf(target, 2)} — зөрүү ${nf(err, 1)} %. Шүдний тоогоо өөрчилж дахин оролдоорой (i = z₂/z₁${tr === "comp" ? "·z₄/z₃" : ""}).`);
        if (ok) target = null; scrT = 9;
      }
    },
    tick(dt) {
      if (dirty) build();
      if (I.running) { const w = p.n1 * TAU / 60 * 0.14, da = -w * dt; ang += da; belt2 += da / info.i; pose(); }
      scrT += dt; if (scrT > 0.25) { scrT = 0; const j = I.running ? 1 + X.noise(0.002) : 0;
        // дэлгэцийг зөвхөн заалт өөрчлөгдөхөд дахин зурна (зогсож байхад текстур дахин ачаалагдахгүй)
        const L4 = [`n1 ${nf(p.n1 * (I.running ? 1 : 0), 0).padStart(6)} rpm`, `n2 ${nf(info.n2 * j, 1).padStart(6)} rpm`, `M2 ${nf(info.M2 * (I.running ? 1 : 0), 2).padStart(6)} N·m`, `i = ${nf(info.i, 3)}`], key = L4.join("|");
        if (key !== scrKey) { scrKey = key; dev.scr.set(L4); } names(); }
    },
    read() { return [["Дамжуулгын харьцаа i", nf(info.i, 3)], ["Гаралтын хурд n₂", nf(I.running ? info.n2 : 0, 1), "эрг/мин"], ["Гаралтын момент M₂", nf(info.M2, 2), "Н·м"], ["Чиглэл", info.dir > 0 ? "ижил" : "эсрэг"], ["Модуль m", nf(mod * 100, 1), "мм"], ["АҮК η", nf(info.eta * 100, 0), "%"]]; },
    busy: () => I.running,
    snap: () => ({ ang, run: I.running, target }),
    load(s) { if (!s) return; ang = +s.ang || 0; target = s.target ?? null; if (!!s.run !== I.running) { I.running = !!s.run; X.act("run", { n: I.running ? "Зогсоох" : "Ажиллуулах", icon: I.running ? "stop" : "play", on: I.running }); } },
  };
  return I;
};

/* ======================= truss — фермийн гүүр ======================= */
MX.truss = (X) => {
  const p = X.p, SC = 0.4, YB = 2.5, ZP = 0.58, E = 200e9, FY = 235e6, RHO = 7850;
  const SEC = { s1: { n: "□100×5", A: 18.4e-4, I: 271e-8, t: 0.075 }, s2: { n: "□150×6.3", A: 35.0e-4, I: 1220e-8, t: 0.1 }, s3: { n: "□200×8", A: 59.8e-4, I: 3620e-8, t: 0.13 } };
  const NAME = { warren: "Уоррен", pratt: "Пратт", howe: "Хау" };
  let J = [], Mb = [], nb = 0, sol = null, brG = null, mm = [], jm = [], zb = [], deck = [], col = null, drive = null, lblT = 0, dirty = true, pfail = 0, mass = 0, exag = 1, pos = [];
  const cT = X.col("#2563eb"), cC = X.col("#dc2626"), c0 = X.col("#9aa5b4"), cBrk = X.col("#111827");
  const lbs = Array.from({ length: 36 }, () => { const l = X.label("", [0, -50, 0]); l.show(false); return l; });
  const lbP = X.label("P", [0, 0, 0], { cls: "hot" }), lbX = X.label("", [0, 0.6, 2.6]);
  /* ---- эрэг, гол, машин ---- */
  const env = new T.Group(); X.add(env);
  const water = X.box(1, 0.06, 3.2, "#0ea5e9", { r: 0.15, op: 0.85 }); env.add(water); // гол — эргийн тулгууртай ижил гүнтэй
  const abut = [-1, 1].map((s) => { const g = new T.Group(); const b = X.rbox(2.4, YB - 0.14, 3.2, 0.1, "#a8a29e", { r: 0.85 }); g.add(b); const rd = X.box(2.4, 0.07, 1.25, "#374151", { r: 0.9 }); rd.position.y = YB - 0.01; g.add(rd);
    const seat = X.box(0.45, 0.14, 1.7, "#57534e", { r: 0.8 }); seat.position.set(-s * 0.97, YB - 0.14, 0); g.add(seat); env.add(g); return g; });
  X.tag(env, "Эргийн тулгуур ба гол");
  const truck = new T.Group(); X.add(truck);
  { const ch = X.rbox(1.5, 0.12, 0.6, 0.03, "#1f2937"); ch.position.y = 0.16; truck.add(ch); const cab = X.rbox(0.42, 0.5, 0.62, 0.06, "#dc2626", { r: 0.4 }); cab.position.set(0.52, 0.26, 0); truck.add(cab);
    const box = X.rbox(0.98, 0.62, 0.64, 0.03, "#f8fafc", { r: 0.5 }); box.position.set(-0.24, 0.28, 0); truck.add(box); const win = X.box(0.02, 0.2, 0.5, "#93c5fd", { r: 0.1 }); win.position.set(0.735, 0.48, 0); truck.add(win);
    [-0.5, -0.18, 0.5].forEach((x) => [-0.3, 0.3].forEach((z) => { const w = X.cyl(0.15, 0.15, 0.1, "#111827", { r: 0.9, seg: 16 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.15, z - 0.05); truck.add(w); })); }
  X.tag(truck, "Ачааны машин — хөдөлгөөнт ачаа P");

  function gen() { // зангилаа (м), элемент [i, j, төрөл], доод хөвчийн зангилааны тоо
    const n = +p.np, Lm = p.L, H = p.H, a = Lm / n, type = p.type; J = []; Mb = [];
    for (let i = 0; i <= n; i++) J.push([i * a, 0]); nb = n + 1;
    for (let i = 0; i < n; i++) Mb.push([i, i + 1, "b"]);
    if (type === "warren") {
      for (let j = 0; j < n; j++) J.push([(j + 0.5) * a, H]);
      for (let j = 0; j < n - 1; j++) Mb.push([nb + j, nb + j + 1, "t"]);
      for (let j = 0; j < n; j++) { Mb.push([j, nb + j, "d"]); Mb.push([nb + j, j + 1, "d"]); }
    } else {
      for (let k = 1; k < n; k++) J.push([k * a, H]); const tp = (k) => nb + k - 1;
      for (let k = 1; k < n - 1; k++) Mb.push([tp(k), tp(k + 1), "t"]);
      for (let k = 1; k < n; k++) Mb.push([k, tp(k), "v"]);
      Mb.push([0, tp(1), "d"]); Mb.push([n, tp(n - 1), "d"]);
      for (let k = 1; k < n - 1; k++) { const left = k + 1 <= n / 2, inward = type === "pratt"; // Пратт: ташуу нь дээрээс доош төв рүү (суналт)
        if (left === inward) Mb.push([tp(k), k + 1, "d"]); else Mb.push([k, tp(k + 1), "d"]); }
    }
  }
  // Зангилааны арга: 2J тэгшитгэл, үл мэдэгдэгч нь M элементийн хүч + 3 тулгуурын урвал. Суналт (+), шахалт (−). xP — ачааны байрлал (м), P — кН
  function solveAt(xP, P) {
    const nJ = J.length, nM = Mb.length, N = 2 * nJ, A = Array.from({ length: N }, () => new Array(N).fill(0)), b = new Array(N).fill(0), n = nb - 1, a = p.L / n;
    Mb.forEach(([i, j], m) => { const dx = J[j][0] - J[i][0], dy = J[j][1] - J[i][1], l = Math.hypot(dx, dy); A[2 * i][m] += dx / l; A[2 * i + 1][m] += dy / l; A[2 * j][m] -= dx / l; A[2 * j + 1][m] -= dy / l; });
    A[0][nM] = 1; A[1][nM + 1] = 1; A[2 * n + 1][nM + 2] = 1;
    const k = clamp(Math.floor(xP / a), 0, n - 1), f = clamp(xP / a - k, 0, 1), F = new Array(N).fill(0);
    F[2 * k + 1] -= P * (1 - f); F[2 * (k + 1) + 1] -= P * f;
    for (let q = 0; q < N; q++) b[q] = -F[q];
    const x = solve(A, b); if (!x) return null;
    // шилжилт (хөшүүний арга): K·u = F, EA/L пүрш; тулгуурын эрх чөлөөг хасна
    const sec = SEC[p.sec], free = []; for (let q = 0; q < N; q++) if (q !== 0 && q !== 1 && q !== 2 * n + 1) free.push(q);
    const K = Array.from({ length: N }, () => new Array(N).fill(0));
    Mb.forEach(([i, j]) => { const dx = J[j][0] - J[i][0], dy = J[j][1] - J[i][1], l = Math.hypot(dx, dy), c = dx / l, s = dy / l, ke = E * sec.A / l, d = [2 * i, 2 * i + 1, 2 * j, 2 * j + 1], v = [-c, -s, c, s];
      for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) K[d[r]][d[q]] += ke * v[r] * v[q]; });
    const uf = solve(free.map((r) => free.map((c) => K[r][c])), free.map((r) => F[r] * 1000)) || free.map(() => 0), u = new Array(N).fill(0); free.forEach((q, i) => (u[q] = uf[i]));
    // шахалтын даац = min(f_y·A, π²EI/L²); buck — Эйлерийн нугаралт урсалтаас түрүүлж эхлэх эсэх
    const Nf = x.slice(0, nM), cap = Mb.map(([i, j]) => { const l = Math.hypot(J[j][0] - J[i][0], J[j][1] - J[i][1]), ne = Math.PI ** 2 * E * sec.I / (l * l), ny = FY * sec.A; return { t: ny / 1000, c: Math.min(ny, ne) / 1000, ne: ne / 1000, l, buck: ne < ny }; });
    let maxT = 0, maxC = 0, uMax = 0, kMax = 0, dmax = 0;
    Nf.forEach((v, m) => { if (v > maxT) maxT = v; if (-v > maxC) maxC = -v; const ut = v >= 0 ? v / cap[m].t : -v / cap[m].c; if (ut > uMax) { uMax = ut; kMax = m; } });
    for (let i = 0; i < nJ; i++) dmax = Math.max(dmax, -u[2 * i + 1]);
    return { N: Nf, RA: x[nM + 1], RB: x[nM + 2], u, cap, maxT, maxC, uMax, kMax, dmax };
  }
  function rate() { // эвдрэх ачаа: нэгж ачааг бүх байрлалд тавьж хамгийн их ашиглалтыг олно
    let w = 0; const n = nb - 1; for (let i = 1; i < 2 * n; i++) { const s = solveAt(p.L * i / (2 * n), 1); if (s && s.uMax > w) w = s.uMax; }
    pfail = w ? 1 / w : 0; const sec = SEC[p.sec]; mass = 2 * Mb.reduce((s, [i, j]) => s + Math.hypot(J[j][0] - J[i][0], J[j][1] - J[i][1]), 0) * sec.A * RHO / 1000;
  }
  function build() {
    kill(brG); brG = new T.Group(); X.g.add(brG); gen(); mm = []; jm = []; zb = []; deck = []; col = null; dirty = false;
    const sec = SEC[p.sec], t = sec.t, x0 = -p.L * SC / 2, steel = X.mat("#64748b", { m: 0.6, r: 0.4 });
    Mb.forEach(([i, j, ty]) => { const mat = new T.MeshStandardMaterial({ color: c0.clone(), roughness: 0.5, metalness: 0.35 });
      const a = X.box(1, 1, 1, mat), b = X.box(1, 1, 1, mat); a.scale.set(t, 1, t); b.scale.set(t, 1, t); brG.add(a, b); const h1 = X.box(1, 1, 1, mat), h2 = X.box(1, 1, 1, mat); h1.scale.set(t, 1, t); h2.scale.set(t, 1, t); h1.visible = h2.visible = false; brG.add(h1, h2);
      X.tag(a, "Фермийн элемент"); mm.push({ a, b, h1, h2, mat, i, j, ty }); });
    J.forEach((q, i) => { const gs = [1, -1].map((s) => { const c = X.cyl(t * 1.25, t * 1.25, t * 1.5, "#334155", { m: 0.6, r: 0.35, seg: 14 }); c.rotation.x = Math.PI / 2; brG.add(c); return c; });
      const zr = X.cyl(t * 0.42, t * 0.42, 2 * ZP, steel, { seg: 8 }); zr.rotation.x = Math.PI / 2; brG.add(zr); jm.push({ gs, zr }); });
    for (let i = 0; i < nb - 1; i++) { const d = X.box(0.07, 1, 2 * ZP - 0.14, "#4b5563", { r: 0.9 }); brG.add(d); deck.push(d); }
    // тулгуурын холхивч: зүүн — нугасан, баруун — гулсдаг (булт)
    const pin = X.cyl(0.02, 0.16, 0.2, "#111827", { seg: 4 }); pin.position.set(x0, YB - 0.24, ZP); brG.add(pin); const pin2 = pin.clone(); pin2.position.z = -ZP; brG.add(pin2);
    [ZP, -ZP].forEach((z) => { const r = X.cyl(0.08, 0.08, 0.2, "#111827", { seg: 12 }); r.rotation.x = Math.PI / 2; r.position.set(-x0, YB - 0.14, z - 0.1); brG.add(r); });
    abut[0].position.x = x0 - 1.15; abut[1].position.x = -x0 + 1.15; water.scale.x = p.L * SC + 0.2; lbX.pos[0] = 0;
    shadow(brG); rate(); apply();
  }
  const sx = (m) => -p.L * SC / 2 + m * SC;
  function apply() { // одоогийн ачааны байрлалд бодож, өнгө/хэв гажилт/шошгыг шинэчилнэ
    const xP = p.x / 100 * p.L; sol = solveAt(xP, p.P); if (!sol) return;
    const amax = Math.max(sol.maxT, sol.maxC, 1e-6);
    exag = sol.dmax > 1e-7 ? Math.min(400, 0.28 / (sol.dmax * SC)) : 1;
    if (!col) mm.forEach((M, m) => { const v = sol.N[m], k = Math.abs(v) / amax; M.mat.color.copy(c0).lerp(v >= 0 ? cT : cC, k < 0.02 ? 0 : 0.3 + 0.7 * k); M.a.visible = M.b.visible = true; M.h1.visible = M.h2.visible = false; });
    place(0);
    if (!col && sol.uMax > 1) { const M = mm[sol.kMax], cp = sol.cap[sol.kMax]; col = { t: 0, k: sol.kMax, comp: sol.N[sol.kMax] < 0, xm: (J[M.i][0] + J[M.j][0]) / 2 }; col.buck = col.comp && cp.buck; M.mat.color.copy(cBrk); if (drive) drive = null;
      const why = !col.comp ? "суналтын урсалтын хязгаар f<sub>y</sub>·A-д хүрч тасарлаа" : col.buck ? `Эйлерийн тогтворын алдагдал: π²EI/L² = ${nf(cp.c, 0)} кН < f<sub>y</sub>·A = ${nf(cp.t, 0)} кН — урт (${nf(cp.l, 1)} м), нарийн шахагдсан элемент хажуу тийш нугарна` : `шахалтын урсалтын хязгаар f<sub>y</sub>·A = ${nf(cp.t, 0)} кН-д хүрч няцарлаа (Эйлерийн критик хүч π²EI/L² = ${nf(cp.ne, 0)} кН илүү тул нугаралтаас өмнө ган урсана)`;
      X.note(`Элемент ${!col.comp ? "тасарлаа (суналт)" : col.buck ? "тогтворгүй болж нугарлаа (шахалт)" : "шахалтаар няцарлаа (урсалт)"} — гүүр нурж байна!`, true); X.step(4);
      X.result(`<b>Эвдрэл.</b> ${NAME[p.type]} ферм, P = ${p.P} кН, байрлал x = ${nf(xP, 1)} м: хамгийн их ачаалагдсан элементийн хүч N = ${nf(sol.N[col.k], 0)} кН нь даах чадвар ${nf(col.comp ? cp.c : cp.t, 0)} кН-оос хэтэрлээ — ${why}. Огтлолыг томруулах, фермийн өндрийг нэмэх эсвэл самбарын тоог өсгөж элементийг богиносгоно уу.`); }
  }
  function place(c) { // c — нуралтын явц (м-ээр унжилт)
    const L = p.L, ys = []; pos = [];
    for (let i = 0; i < J.length; i++) { const q = J[i]; let dy = sol.u[2 * i + 1] * exag, dx = sol.u[2 * i] * exag;
      if (c > 0) { const xm = col.xm, tent = q[0] <= xm ? q[0] / Math.max(xm, 1e-6) : (L - q[0]) / Math.max(L - xm, 1e-6); dy -= c * tent * (q[1] > 0 ? 0.92 : 1); dx += (xm - q[0]) / L * c * 0.25 * tent; }
      const x = sx(q[0] + dx), y = YB + (q[1] + dy) * SC; pos.push([x, y]); const m = jm[i]; m.gs[0].position.set(x, y, ZP - SEC[p.sec].t * 0.75); m.gs[1].position.set(x, y, -ZP - SEC[p.sec].t * 0.75); m.zr.position.set(x, y, -ZP); }
    mm.forEach((M, m) => { const A = pos[M.i], B = pos[M.j]; seg(M.a, A[0], A[1], ZP, B[0], B[1], ZP); seg(M.b, A[0], A[1], -ZP, B[0], B[1], -ZP);
      if (col && m === col.k) { const f = Math.min(1, col.t * 2.5), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; M.a.visible = false; M.b.visible = true; M.h1.visible = M.h2.visible = true;
        if (col.comp) { const am = col.buck ? 0.3 : 0.12, kx = mx - dy / l * am * f * l, ky = my + dx / l * am * f * l - 0.1 * f; /* нугаралт — их муруйлт, урсалт — бага няцралт */ seg(M.h1, A[0], A[1], ZP, kx, ky, ZP + 0.1 * f); seg(M.h2, kx, ky, ZP + 0.1 * f, B[0], B[1], ZP); seg(M.b, A[0], A[1], -ZP, B[0], B[1], -ZP); }
        else { const g = 0.42 - 0.1 * f; seg(M.h1, A[0], A[1], ZP, A[0] + dx * g, A[1] + dy * g - 0.15 * f, ZP); seg(M.h2, B[0], B[1], ZP, B[0] - dx * g, B[1] - dy * g - 0.15 * f, ZP); M.b.visible = false; } } });
    for (let i = 0; i < nb - 1; i++) { const A = pos[i], B = pos[i + 1]; seg(deck[i], A[0], A[1] + 0.02, 0, B[0], B[1] + 0.02, 0); }
    // машин: доод хөвчийн дагуу
    const xP = p.x / 100 * L, a = L / (nb - 1), k = clamp(Math.floor(xP / a), 0, nb - 2), f = xP / a - k, A = pos[k], B = pos[k + 1];
    truck.position.set(lerp(A[0], B[0], f), lerp(A[1], B[1], f) + 0.055, 0); truck.rotation.z = Math.atan2(B[1] - A[1], B[0] - A[0]);
    lbP.pos[0] = truck.position.x; lbP.pos[1] = truck.position.y + 1.25; lbP.pos[2] = 0;
  }
  function labels() {
    const on = !!p.lbl && !!sol; mm.forEach((M, m) => { const l = lbs[m]; if (!l) return; l.show(on); if (!on) return; const A = pos[M.i], B = pos[M.j]; l.pos[0] = (A[0] + B[0]) / 2; l.pos[1] = (A[1] + B[1]) / 2 + 0.12; l.pos[2] = ZP + 0.1; const v = sol.N[m]; setL(l, Math.abs(v) < 0.5 ? "0" : (v > 0 ? "+" : "−") + nf(Math.abs(v), 0)); l.el.style.background = Math.abs(v) < 0.5 ? "rgba(71,85,105,.85)" : v > 0 ? "rgba(29,78,216,.9)" : "rgba(185,28,28,.9)"; });
    for (let m = mm.length; m < lbs.length; m++) lbs[m].show(false);
    setL(lbP, `P = ${p.P} кН`); setL(lbX, `Хэв гажилтыг ×${nf(exag, 0)} өсгөж үзүүлэв · цэнхэр — суналт (+), улаан — шахалт (−), кН`);
  }
  const I = {
    title: "Фермийн гүүр — элементийн хүчлэл",
    goal: "Уоррен, Пратт, Хау фермийн гүүрийг хөдөлгөөнт ачаагаар ачаалж, <b>зангилааны аргаар</b> элемент бүрийн тэнхлэгийн хүчийг (суналт/шахалт) тодорхойлох; ачааны байрлал, фермийн өндөр, огтлол нь бат бөх, материалын зарцуулалтад хэрхэн нөлөөлөхийг судлах.",
    kit: ["Ган ферм (S235, дөрвөлжин хоолой □100…200 мм), нугасан зангилаа", "Нугасан ба гулсдаг тулгуурын холхивч", "Замын хавтан, эргийн тулгуур", "Ачааны машин (50–1000 кН)", "Хүчдэлийн мэдрэгч (тензометр) — элемент бүрд"],
    theory: "<b>Ферм</b> — үзүүрээрээ нугасаар холбогдсон шулуун элементүүд; ачаа зангилаанд үйлчилбэл элемент зөвхөн <b>суналт</b> эсвэл <b>шахалт</b> авна.<br><b>Статик тодорхой нөхцөл</b>: m + 3 = 2j (m — элемент, j — зангилаа).<br><b>Зангилааны арга</b>: зангилаа бүрд ΣF<sub>x</sub> = 0, ΣF<sub>y</sub> = 0 → 2j шугаман тэгшитгэлийг (Гауссын аргаар) бодож бүх N<sub>i</sub> ба тулгуурын урвал R<sub>A</sub>, R<sub>B</sub>-г олно. Хөдөлгөөнт ачааг хоёр хөрш зангилаанд хөшүүргийн дүрмээр хуваана.<br><b>Бат бөх</b>: суналтад N ≤ f<sub>y</sub>·A (f<sub>y</sub> = 235 МПа).<br><b>Тогтворжилт</b> (шахалт): Эйлерийн критик хүч N<sub>кр</sub> = π²EI/L² — урт элемент хурдан нугарна. Шахагдсан элементийн даац N<sub>c</sub> = min(f<sub>y</sub>·A, π²EI/L²): богино, бүдүүн элемент нугарахаас өмнө урсаж <b>няцарна</b>, урт нарийн элемент <b>нугарна</b>.<br><b>Хотойлт</b>: хөшүүний аргаар K·u = F (элемент бүр EA/L хөшүүнтэй пүрш).<br>Дээд хөвч шахагдаж, доод хөвч сунана; фермийн өндөр H их байх тусам хөвчийн хүч M/H багасна. Пратт фермийн ташуу элементүүд сунаж, Хау фермийнх шахагдана.",
    safety: "Загварыг ачаалахдаа хамгаалалтын нүдний шил зүүнэ — элемент тасрахад хэлтэрхий үсэрч болно. Нурах гүүрийн доор гараа бүү байлга. Бодит гүүрэнд нөөцийн коэффициент ≥ 1.5 авдаг.",
    steps: ["Фермийн төрөл, алгасал L, өндөр H-ийг сонго.", "Ачааны байрлалыг өөрчилж, аль элемент сунаж (цэнхэр), аль нь шахагдаж (улаан) байгааг ажигла.", "«Машин явуулах» — хамгийн их хүч ачааны байрлалаас хамаарах графикийг ав.", "«Бүртгэх» — төрөл бүрийн фермийг ижил ачаагаар харьцуул.", "Ачааг нэмж эсвэл огтлолыг багасгаж эвдрэлийг (нугаралт, няцралт, тасралт) ажигла.", "Жин ба эвдрэх ачааны харьцаагаар хамгийн хэмнэлттэй шийдлийг ол."],
    params: [
      { k: "type", n: "Фермийн төрөл", opts: [["warren", "Уоррен (гурвалжин тор)"], ["pratt", "Пратт (ташуу нь сунана)"], ["howe", "Хау (ташуу нь шахагдана)"]], v: "pratt" },
      { k: "np", n: "Самбарын тоо", opts: [[4, "4"], [6, "6"], [8, "8"]], v: 6 },
      { k: "L", n: "Алгасал L", u: "м", min: 12, max: 28, step: 2, v: 24 },
      { k: "H", n: "Фермийн өндөр H", u: "м", min: 2, max: 6, step: 0.5, v: 4 },
      { k: "sec", n: "Элементийн огтлол", opts: [["s1", "□100×5 (A = 18.4 см²)"], ["s2", "□150×6.3 (A = 35 см²)"], ["s3", "□200×8 (A = 59.8 см²)"]], v: "s2" },
      { k: "P", n: "Ачаа P", u: "кН", min: 50, max: 1000, step: 10, v: 300 },
      { k: "x", n: "Ачааны байрлал", u: "% L", min: 0, max: 100, step: 1, v: 50 },
      { k: "lbl", n: "Элементийн хүчийг шошголох (кН)", bool: true, v: true },
    ],
    actions: [{ k: "drive", n: "Машин явуулах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "fix", n: "Гүүрийг сэргээх", icon: "reset" }],
    chart: { x: "Ачааны байрлал x, м", y: "Хамгийн их хүч, кН", type: "line", series: [{ n: "Суналт +N", c: "#2563eb" }, { n: "Шахалт −N", c: "#dc2626" }] },
    cols: ["Ферм", "L×H, м", "P, кН", "+N max", "−N max", "Ашигл., %", "Жин, т", "P эвдрэх, кН"],
    view: { pos: [0, 6.9, 15.8], target: [0, 2.7, 0] },
    reset() { drive = null; X.plotClear(); X.clearRows(); X.result(null); build(); labels(); },
    onParam(k) { if (k === "x" || k === "lbl") { if (!col && !dirty) { apply(); X.step(1); } lblT = 9; } else if (k === "P") { if (col) dirty = true; else if (!dirty) apply(); lblT = 9; } else { dirty = true; drive = null; if (k !== "sec") X.step(0); } },
    onAction(k) {
      if (dirty) build();
      if (k === "fix") { drive = null; build(); labels(); X.result(null); return; }
      if (k === "drive") { if (col) build(); drive = { x: 0 }; X.plotSet(0, []); X.plotSet(1, []); return; }
      if (k === "rec") { if (!sol) return;
        X.row([NAME[p.type] + " " + p.np, `${p.L}×${p.H}`, p.P, +sol.maxT.toFixed(0), +sol.maxC.toFixed(0), +(sol.uMax * 100).toFixed(0), +mass.toFixed(2), +pfail.toFixed(0)]); X.step(3);
        const sc = pfail / (mass * G); if (X.rows.length >= 2) X.step(5);
        X.result(`<b>${NAME[p.type]}</b> ферм ${p.L}×${p.H} м, ${SEC[p.sec].n}: тулгуурын урвал R<sub>A</sub> = ${nf(sol.RA, 0)} кН, R<sub>B</sub> = ${nf(sol.RB, 0)} кН (нийлбэр = P). Хамгийн их суналт +${nf(sol.maxT, 0)} кН, шахалт −${nf(sol.maxC, 0)} кН; хотойлт ${nf(sol.dmax * 1000, 1)} мм. Ган ${nf(mass, 2)} т, эвдрэх ачаа ≈ ${nf(pfail, 0)} кН → <b>бат бөх/жингийн оноо ${nf(sc, 1)}</b> (өөрийн жингээсээ хэд дахин их ачаа даах).`);
      }
    },
    tick(dt) {
      if (dirty) { build(); lblT = 9; }
      if (drive && !col) { drive.x = Math.min(100, drive.x + dt * 14); const dx = drive.x; X.setParam("x", Math.round(dx)); apply();
        if (sol) { const xm = +(dx / 100 * p.L).toFixed(2); X.plot(0, xm, +sol.maxT.toFixed(1)); X.plot(1, xm, +sol.maxC.toFixed(1)); }
        if (drive && drive.x >= 100) { drive = null; X.step(2); if (!col) X.result(`Машин гүүрийг гатлав: хөвчийн хүч ачаа <b>алгаслын дунд</b> байхад хамгийн их (гулзайлтын момент M = P·L/4 хамгийн их), ташуу элементийн хүч ачаа тулгуурт ойр байхад их (хөндлөн хүч). Одоогийн огтлолоор эвдрэх ачаа ≈ ${nf(pfail, 0)} кН.`); } lblT += 1; }
      if (col) { col.t += dt; const c = Math.min((YB - 0.5) / SC, 0.5 * 9 * col.t * col.t); place(c); lblT = 9; }
      lblT += dt; if (lblT > 0.2) { lblT = 0; labels(); }
    },
    read() { if (!sol) return []; return [["Урвал R_A / R_B", `${nf(sol.RA, 0)} / ${nf(sol.RB, 0)}`, "кН"], ["Их суналт +N", nf(sol.maxT, 0), "кН"], ["Их шахалт −N", nf(sol.maxC, 0), "кН"], ["Ашиглалт", nf(sol.uMax * 100, 0), "%"], ["Хотойлт δ", nf(sol.dmax * 1000, 1), "мм"], ["Гангийн жин", nf(mass, 2), "т"], ["Эвдрэх ачаа", nf(pfail, 0), "кН"], ["Төлөв", col ? "НУРСАН" : sol.uMax > 0.8 ? "аюултай" : "хэвийн"]]; },
    busy: () => !!drive || (!!col && col.t < 3),
    snap: () => ({ broken: !!col, drive: drive ? drive.x : null }),
    load(s) { if (!s) return; if (dirty) build(); if (s.drive != null && !col) drive = { x: clamp(+s.drive || 0, 0, 100) }; else if (s.drive == null) drive = null; if (!s.broken && col) { build(); labels(); } },
  };
  return I;
};

/* ======================= draw — гурван проекц (техникийн зураг) ======================= */
// Эд анги = профиль (олон өнцөгт, мм) × шахалтын урт. ax: "z" — профиль урд хавтгайд (x,y); "y" — профиль дээд хавтгайд (x,z).
const DPARTS = (() => {
  // Ø50 цилиндр, z = 40-д хавтгай зүсэлт: нум 36.87° → −216.87°; 7.5°-ийн алхам 0°, −90°, −180°-ийг яг дайрч хэмжээ бүхэл гарна
  const d = [[45, 40]]; for (let a = 30; a >= -210; a -= 7.5) d.push([25 + 25 * Math.cos(a * DEG), 25 + 25 * Math.sin(a * DEG)]); d.push([5, 40]);
  return {
    L: { n: "Г хэлбэрийн тулгуур", ax: "z", len: 40, prof: [[0, 0], [60, 0], [60, 15], [15, 15], [15, 50], [0, 50]], ex: [["f", "h", 0, 15, 57], ["f", "v", 0, 15, 67]] },
    step: { n: "Шаталсан блок", ax: "z", len: 40, prof: [[0, 0], [60, 0], [60, 15], [40, 15], [40, 30], [20, 30], [20, 45], [0, 45]], ex: [["f", "h", 0, 20, 52], ["f", "v", 0, 15, 67]] },
    hole: { n: "Нүхтэй блок", ax: "z", len: 30, prof: [[0, 0], [60, 0], [60, 40], [0, 40]], hole: { c: [30, 20], r: 10 }, ex: [] },
    wedge: { n: "Шаантаг (налуу блок)", ax: "z", len: 40, prof: [[0, 0], [60, 0], [60, 12], [20, 45], [0, 45]], ex: [["f", "h", 0, 20, 52], ["f", "v", 0, 12, 67]] },
    tslot: { n: "T ховилтой блок", ax: "z", len: 40, prof: [[0, 0], [60, 0], [60, 45], [38, 45], [38, 30], [46, 30], [46, 18], [14, 18], [14, 30], [22, 30], [22, 45], [0, 45]], ex: [["f", "h", 22, 38, 52]] },
    dcyl: { n: "Хавтгай зүсэлттэй цилиндр", sn: "Зүсэлттэй цилиндр", ax: "y", len: 50, prof: d, smooth: true, axis: [25, 25], ex: [] },
  };
})();
function dBox(P) { const R2 = (v) => Math.round(v * 100) / 100, xs = P.prof.map((q) => q[0]), bs = P.prof.map((q) => q[1]), a0 = R2(Math.min(...xs)), a1 = R2(Math.max(...xs)), b0 = R2(Math.min(...bs)), b1 = R2(Math.max(...bs)); return P.ax === "z" ? { W: a1 - a0, H: b1 - b0, D: P.len, a0, a1, b0, b1 } : { W: a1 - a0, H: P.len, D: b1 - b0, a0, a1, b0, b1 }; }
function dVolume(P) { let A = 0; const q = P.prof; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; A += a[0] * b[1] - b[0] * a[1]; } A = Math.abs(A) / 2; if (P.hole) A -= Math.PI * P.hole.r ** 2; return A * P.len; }
// Харагдацын шугамууд: v ∈ f (урдаас), t (дээрээс), s (зүүнээс), r (баруунаас). Буцаах: {segs:[[u1,v1,u2,v2,төрөл]], circ, bb} төрөл: 0 ил, 1 далд, 2 тэнхлэг
function dView(P, v) {
  const V = { f: ["x", "y", "z", 1], t: ["x", "z", "y", 1], s: ["z", "y", "x", -1], r: ["z", "y", "x", 1] }[v], ua = V[0], va = V[1], w = V[2], sg = V[3];
  const pa = "x", pb = P.ax === "z" ? "y" : "z", e = P.ax, q = P.prof, n = q.length, B = dBox(P), segs = [], circ = [];
  if (w === e) { // тэнхлэг дагуу харахад профиль өөрөө
    for (let i = 0; i < n; i++) { const a = q[i], b = q[(i + 1) % n]; segs.push([a[0], a[1], b[0], b[1], 0]); }
    if (P.hole) { const h = P.hole; circ.push([h.c[0], h.c[1], h.r, 0]); segs.push([h.c[0] - h.r - 4, h.c[1], h.c[0] + h.r + 4, h.c[1], 2], [h.c[0], h.c[1] - h.r - 4, h.c[0], h.c[1] + h.r + 4, 2]); }
    if (P.axis) { const [ca, cb] = P.axis; segs.push([B.a0 - 4, cb, B.a1 + 4, cb, 2], [ca, B.b0 - 4, ca, B.b1 + 4, 2]); } // цилиндрийн төвийн тэмдэг
    return { segs, circ, bb: [B.a0, B.b0, B.a1, B.b1] };
  }
  const wi = w === pa ? 0 : 1, qi = 1 - wi, EPS = 1e-4; // wi — харах чиглэлийн профилийн координат, qi — зурагт үлдэх координат
  const inside = (x, y) => { let c = false; for (let i = 0, j = n - 1; i < n; j = i++) { const a = q[i], b = q[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const lines = new Map(), put = (qq, ty) => { const k = Math.round(qq * 100); if (!lines.has(k) || lines.get(k)[1] > ty) lines.set(k, [qq, ty]); };
  for (let i = 0; i < n; i++) {
    if (P.smooth && i > 0 && i < n - 1) continue;
    const p0 = q[i], nb = [q[(i + 1) % n], q[(i + n - 1) % n]];
    if (nb.some((m) => Math.abs(m[qi] - p0[qi]) < EPS && (m[wi] - p0[wi]) * sg > EPS)) continue; // урд талын хөрш орой энэ шугамыг төлөөлнө
    const t = [p0[0], p0[1]]; t[wi] += sg * 0.02; let hid = inside(t[0], t[1]);
    if (!hid) for (let k = 0; k < n; k++) { const a = q[k], b = q[(k + 1) % n]; if (a === p0 || b === p0) continue; const lo = Math.min(a[qi], b[qi]), hi = Math.max(a[qi], b[qi]); if (p0[qi] < lo - EPS || p0[qi] > hi + EPS) continue;
      const ww = Math.abs(b[qi] - a[qi]) < EPS ? Math.max(a[wi] * sg, b[wi] * sg) * sg : a[wi] + (b[wi] - a[wi]) * (p0[qi] - a[qi]) / (b[qi] - a[qi]); if ((ww - p0[wi]) * sg > 0.05) { hid = true; break; } }
    put(p0[qi], hid ? 1 : 0);
  }
  const q0 = qi === 0 ? B.a0 : B.b0, q1 = qi === 0 ? B.a1 : B.b1; put(q0, 0); put(q1, 0);
  const qU = (qi === 0 ? pa : pb) === ua, L = P.len, S = (a, b, c, d2, ty) => segs.push(qU ? [a, b, c, d2, ty] : [b, a, d2, c, ty]);
  for (const [qq, ty] of lines.values()) S(qq, 0, qq, L, ty);
  S(q0, 0, q1, 0, 0); S(q0, L, q1, L, 0);
  if (P.hole) { const c = P.hole.c[qi], r = P.hole.r; S(c - r, 0, c - r, L, 1); S(c + r, 0, c + r, L, 1); S(c, -4, c, L + 4, 2); }
  if (P.axis) { const c = P.axis[qi]; S(c, -4, c, L + 4, 2); } // цилиндрийн тэнхлэг (цэгтэй зураас)
  return { segs, circ, bb: qU ? [q0, 0, q1, L] : [0, q0, L, q1] };
}
// dDraw(ctx, P, view, map(u,v)→[px,py], {hid, dims, lw, k (px/мм), ink})
function dDraw(c, P, v, map, o) {
  const pr = dView(P, v), lw = o.lw || 2, ink = o.ink || "#0f172a";
  const line = (s) => { const a = map(s[0], s[1]), b = map(s[2], s[3]); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
  c.lineCap = "round"; c.lineJoin = "round";
  c.strokeStyle = "#b91c1c"; c.lineWidth = lw * 0.45; c.setLineDash([lw * 5, lw * 1.6, lw * 0.8, lw * 1.6]); pr.segs.forEach((s) => s[4] === 2 && line(s));
  if (o.hid !== false) { c.strokeStyle = ink; c.lineWidth = lw * 0.6; c.setLineDash([lw * 2.6, lw * 2]); pr.segs.forEach((s) => s[4] === 1 && line(s)); }
  c.setLineDash([]); c.strokeStyle = ink; c.lineWidth = lw; pr.segs.forEach((s) => s[4] === 0 && line(s));
  pr.circ.forEach((s) => { const a = map(s[0], s[1]), b = map(s[0] + s[2], s[1]); c.beginPath(); c.arc(a[0], a[1], Math.hypot(b[0] - a[0], b[1] - a[1]), 0, TAU); c.stroke(); });
  if (!o.dims) return pr;
  // off — хэмжээсийн шугамын харагдацаас холдох зай (мм); o.off өгвөл (зургийн хуудас) түүнийг хэрэглэнэ
  const B = pr.bb, k = Math.abs(map(1, 0)[0] - map(0, 0)[0]) || 1, off = o.off || 9 / Math.max(k / 3, 0.25) * 0.5 + 5, fs = o.fs || 13, list = [];
  if (v === "f") list.push(["h", B[0], B[2], B[1] - off], ["v", B[1], B[3], B[0] - off]);
  if (v === "t") list.push(["v", B[1], B[3], B[0] - off]);
  // нэмэлт хэмжээс: x[4] нь аль талд (дээр/баруун) байрлахыг заана — үндсэн хэмжээстэй ижил off зайд тавина
  (P.ex || []).forEach((x) => { if (x[0] !== v) return; const at = x[1] === "h" ? (x[4] > B[3] ? B[3] + off : x[4] < B[1] ? B[1] - off : x[4]) : (x[4] > B[2] ? B[2] + off : x[4] < B[0] ? B[0] - off : x[4]); list.push([x[1], x[2], x[3], at]); });
  if (P.ax === "y" && v === "t" && !o.noDup) list.push(["h", B[0], B[2], B[1] - off]); // хуудсан дээр өргөнийг урд харагдацад нэг л удаа
  c.strokeStyle = "#1d4ed8"; c.fillStyle = "#1d4ed8"; c.lineWidth = Math.max(1, lw * 0.4); c.font = `700 ${fs}px ${FN}`; c.textAlign = "center"; c.textBaseline = "middle";
  const arrow = (p0, p1) => { const a = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]), s = fs * 0.55; c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p0[0] + s * Math.cos(a + 0.3), p0[1] + s * Math.sin(a + 0.3)); c.lineTo(p0[0] + s * Math.cos(a - 0.3), p0[1] + s * Math.sin(a - 0.3)); c.closePath(); c.fill(); };
  for (const [dr, a, b, at] of list) {
    const h = dr === "h", p0 = h ? map(a, at) : map(at, a), p1 = h ? map(b, at) : map(at, b), near = h ? (at < B[1] ? B[1] : at > B[3] ? B[3] : at) : (at < B[0] ? B[0] : at > B[2] ? B[2] : at);
    const e0 = h ? map(a, near) : map(near, a), e1 = h ? map(b, near) : map(near, b);
    c.beginPath(); c.moveTo(e0[0], e0[1]); c.lineTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.lineTo(e1[0], e1[1]); c.stroke(); arrow(p0, p1); arrow(p1, p0);
    const mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2, t = String(Math.round(Math.abs(b - a)));
    c.save(); c.translate(mx, my); if (!h) c.rotate(-Math.PI / 2); c.fillStyle = o.paper || "#ffffff"; c.fillRect(-fs * 0.3 * t.length - 2, -fs * 0.6, fs * 0.6 * t.length + 4, fs * 1.2); c.fillStyle = "#1d4ed8"; c.fillText(t, 0, 1); c.restore();
  }
  if (P.hole && pr.circ.length) { const h = P.hole, a = map(h.c[0] + h.r * 0.7, h.c[1] + h.r * 0.7), b = map(h.c[0] + h.r + 7, h.c[1] + h.r + 7); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.textAlign = "left"; c.fillText("Ø" + h.r * 2, b[0] + 2, b[1] - 2); }
  return pr;
}
MX.draw = (X) => {
  const p = X.p, S = 3.3, K = 0.03, N = 512, CX = 0.4, CZ = -0.2, Y0 = 0.075, OFF = [0.8, 0.6, 0.75];
  const KEYS = Object.keys(DPARTS);
  let part = DPARTS.L, partG = null, rayL = null, unf = 0, unfT = 0, quiz = null, okN = 0, badN = 0, qn = 0, dirty = true;
  /* ---- проекцын хавтгайнууд: 1-р өнцөг (V ард, H доор, W баруун) ба 3-р өнцөг (V урд, H дээр, W баруун) ---- */
  const mk = () => cplane(S, S, N, { alpha: true, side2: true });
  const r1 = new T.Group(), r3 = new T.Group(); X.add(r1); X.add(r3);
  const P1 = { f: mk(), t: mk(), s: mk() }, P3 = { f: mk(), t: mk(), r: mk() };
  const gV = new T.Group(); gV.position.set(CX - S, Y0, CZ); r1.add(gV); P1.f.mesh.position.set(S / 2, S / 2, 0); gV.add(P1.f.mesh);
  const gW = new T.Group(); gW.position.set(S, 0, 0); gV.add(gW); P1.s.mesh.rotation.y = -Math.PI / 2; P1.s.mesh.position.set(0, S / 2, S / 2); gW.add(P1.s.mesh);
  P1.t.mesh.rotation.x = -Math.PI / 2; P1.t.mesh.position.set(CX - S / 2, Y0, CZ + S / 2); r1.add(P1.t.mesh);
  P3.f.mesh.position.set(CX - S / 2, Y0 + S / 2, CZ + S); r3.add(P3.f.mesh);
  const gH3 = new T.Group(); gH3.position.set(CX - S, Y0 + S, CZ + S); r3.add(gH3); P3.t.mesh.rotation.x = -Math.PI / 2; P3.t.mesh.position.set(S / 2, 0, -S / 2); gH3.add(P3.t.mesh);
  const gW3 = new T.Group(); gW3.position.set(CX, Y0, CZ + S); r3.add(gW3); P3.r.mesh.rotation.y = Math.PI / 2; P3.r.mesh.position.set(0, S / 2, -S / 2); gW3.add(P3.r.mesh);
  X.tag(P1.f.mesh, "Фронталь хавтгай V — урдаас харах"); X.tag(P1.t.mesh, "Хэвтээ хавтгай H — дээрээс харах"); X.tag(P1.s.mesh, "Профиль хавтгай W — зүүнээс харах");
  X.tag(P3.f.mesh, "Урд шилэн хавтгай — урдаас харах"); X.tag(P3.t.mesh, "Дээд шилэн хавтгай — дээрээс харах"); X.tag(P3.r.mesh, "Баруун шилэн хавтгай — баруунаас харах");
  const ped = X.cyl(0.22, 0.3, OFF[1], X.glass(), { seg: 24 }); ped.renderOrder = 2; X.add(ped);
  const board = X.rbox(7.6, 0.03, 6.9, 0.01, "#1e3a5f", { r: 0.9 }); X.add(board, CX, 0, CZ - 0.02 + 0.1); X.tag(board, "Зургийн дэвсгэр");
  const an = (par, x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); par.add(o); return o; };
  const lV = X.label("V — урдаас", an(P1.f.mesh, -S / 2 + 0.5, S / 2 - 0.12, 0)), lH = X.label("H — дээрээс", an(P1.t.mesh, -S / 2 + 0.5, -S / 2 + 0.15, 0)), lW = X.label("W — зүүнээс", an(P1.s.mesh, S / 2 - 0.55, S / 2 - 0.12, 0));
  const l3 = [X.label("Урдаас", an(P3.f.mesh, -S / 2 + 0.4, S / 2 - 0.12, 0)), X.label("Дээрээс", an(P3.t.mesh, -S / 2 + 0.4, S / 2 - 0.15, 0)), X.label("Баруунаас", an(P3.r.mesh, S / 2 - 0.5, S / 2 - 0.12, 0))];
  const sheet = X.overlay({ title: "Зургийн хуудас", w: 330, h: 236 });

  function paint(pl, v, third) {
    const c = pl.ctx; c.clearRect(0, 0, N, N); c.fillStyle = third ? "rgba(224,242,254,0.42)" : "rgba(255,255,255,0.86)"; c.fillRect(0, 0, N, N);
    c.strokeStyle = third ? "#0369a1" : "#64748b"; c.lineWidth = 5; c.strokeRect(2.5, 2.5, N - 5, N - 5);
    c.strokeStyle = "rgba(100,116,139,.18)"; c.lineWidth = 1; const st = N / S * K * 10; for (let x = 0; x < N; x += st) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, N); c.moveTo(0, x); c.lineTo(N, x); c.stroke(); }
    const s = N / S, map = v === "f" ? (u, w) => [(OFF[0] + u * K) * s, N - (OFF[1] + w * K) * s] : v === "t" ? (u, w) => [(OFF[0] + u * K) * s, (OFF[2] + w * K) * s] : v === "s" ? (u, w) => [(OFF[2] + u * K) * s, N - (OFF[1] + w * K) * s] : (u, w) => [N - (OFF[2] + u * K) * s, N - (OFF[1] + w * K) * s];
    dDraw(c, part, v, map, { hid: p.hid, dims: p.dims, lw: 3.4, fs: 20, paper: third ? "rgba(224,242,254,0.9)" : "#ffffff" }); pl.refresh();
  }
  function rebuild() {
    dirty = false; part = DPARTS[p.part] || DPARTS.L; kill(partG); kill(rayL); rayL = null; const third = +p.ang === 3;
    partG = new T.Group(); X.g.add(partG); partG.position.set(CX - S + OFF[0], Y0 + OFF[1], CZ + OFF[2]); partG.scale.setScalar(K);
    const sh = new T.Shape(part.prof.map((q) => new T.Vector2(q[0], part.ax === "z" ? q[1] : -q[1])));
    if (part.hole) { const h = new T.Path(); h.absarc(part.hole.c[0], part.hole.c[1], part.hole.r, 0, TAU, true); sh.holes.push(h); }
    const geo = new T.ExtrudeGeometry(sh, { depth: part.len, bevelEnabled: false, curveSegments: 28 }); if (part.ax === "y") geo.rotateX(-Math.PI / 2);
    const m = new T.Mesh(geo, X.mat("#f59e0b", { r: 0.55, m: 0.1 })); partG.add(m);
    const ed = new T.LineSegments(new T.EdgesGeometry(geo, 30), new T.LineBasicMaterial({ color: X.col("#431407") })); partG.add(ed);
    X.tag(partG, part.n); shadow(partG);
    const B = dBox(part); ped.position.set(CX - S + OFF[0] + B.W * K / 2, Y0, CZ + OFF[2] + B.D * K / 2);
    r1.visible = !third; r3.visible = third; [lV, lH, lW].forEach((l) => l.show(!third)); l3.forEach((l) => l.show(third));
    if (third) { paint(P3.f, "f", true); paint(P3.t, "t", true); paint(P3.r, "r", true); } else { paint(P1.f, "f"); paint(P1.t, "t"); paint(P1.s, "s"); }
    if (p.rays) { // булангийн цэгүүдээс хавтгай хүртэлх проекцлогч цацраг
      const pts = [], x0 = partG.position.x, y0 = partG.position.y, z0 = partG.position.z;
      for (const dx of [0, B.W * K]) for (const dy of [0, B.H * K]) for (const dz of [0, B.D * K]) { const x = x0 + dx, y = y0 + dy, z = z0 + dz;
        pts.push(x, y, z, x, y, third ? CZ + S : CZ, x, y, z, x, third ? Y0 + S : Y0, z, x, y, z, CX, y, z); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
      rayL = new T.LineSegments(g, new T.LineBasicMaterial({ color: X.col("#0ea5e9"), transparent: true, opacity: 0.55 })); X.g.add(rayL);
    }
    fold(); drawSheet();
  }
  function fold() {
    const third = +p.ang === 3, u = unf;
    if (third) { const e = ease(u); gH3.rotation.x = e * Math.PI / 2; gW3.rotation.y = -e * Math.PI / 2; }
    else { gW.rotation.y = ease(clamp(u * 2, 0, 1)) * Math.PI / 2; gV.rotation.x = -ease(clamp(u * 2 - 1, 0, 1)) * Math.PI / 2; }
    if (rayL) rayL.visible = u < 0.02;
    const solid = u < 0.3; if (partG) partG.visible = solid; ped.visible = solid; // дэлгэсэн зургийг эд анги халхлахгүй
  }
  // Зургийн хуудасны байрлал (мм): харагдацууд + хэмжээсийн зурвас (хэмжээс нь харагдацын хооронд, давхцахгүй).
  // SW — хуудасны өргөн (A4 297, A3 420); fits — хүрээ ба гарчгийн хүснэгтэд (баруун доод) багтсан эсэх
  const TBW = 128, TBH = 44, OFFPX = 11, SFS = 10;
  function sheetLayout(P, sc, third, dims, SW) {
    const k = sheet.W / SW, SH = sheet.H / k, B = dBox(P), band = (OFFPX + SFS * 0.6 + 4) / k, ex = (d) => dims && (P.ex || []).some((x) => x[0] === "f" && x[1] === d);
    const wB = dims ? band : 0, hB = ex("h") ? band : 0, lB = dims ? band : 0, gy = Math.max(14, third ? hB : wB), gx = Math.max(14, ex("v") ? band : 0);
    const fw = B.W * sc, fh = B.H * sc, dd = B.D * sc, th = (third ? 0 : hB) + fh + gy + dd + (third ? wB : 0), tw = lB + fw + gx + dd, mx = 8, my = 6;
    const x0 = Math.max(mx + lB, (SW - tw) / 2 + lB), tbx = SW - (TBW + 4) / k, tby = SH - (TBH + 4) / k;
    let R = null;
    for (const yT of [my + Math.max(0, (SH - 2 * my - th) * 0.45), my]) { // эхлээд голлуулж, гарчгийн хүснэгттэй давхцвал дээш шахна
      // 1-р өнцөг: [дээд нэмэлт хэмжээс][урд][өргөний хэмжээс][дээд харагдац]; 3-р өнцөг: [дээд харагдац][нэмэлт хэмжээс][урд][өргөний хэмжээс]
      const fTop = third ? yT + dd + gy : yT + hB, fy = fTop + fh, ty = third ? yT : fy + gy, sx0 = x0 + fw + gx;
      const rects = [[x0 - lB, fTop - (third ? 0 : hB), x0 + fw, fy + (third ? wB : 0)], [x0 - lB, ty, x0 + fw, ty + dd], [sx0, fTop, sx0 + dd, fy]];
      const fits = th <= SH - 2 * my && sx0 + dd <= SW - mx && rects.every((r) => r[2] <= tbx || r[3] <= tby);
      R = { k, SW, SH, B, x0, fy, ty, sx0, fits, off: OFFPX / (k * sc) }; if (fits) break;
    }
    return R;
  }
  function drawSheet() {
    const c = sheet.ctx, W = sheet.W, H = sheet.H, Q = quiz, P = Q ? DPARTS[Q.part] : part, sc = Q ? Q.sc : +p.sc, third = Q ? Q.third : +p.ang === 3, dims = Q ? false : !!p.dims;
    let Lg = sheetLayout(P, sc, third, dims, 297), fmt = "A4"; if (!Lg.fits) { Lg = sheetLayout(P, sc, third, dims, 420); fmt = "A3"; } // М 2:1 том эд анги A4-т багтахгүй
    const { k, SW, SH, B, x0, fy, ty, sx0 } = Lg;
    c.fillStyle = "#fffef8"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(14,116,144,.16)"; c.lineWidth = 1;
    for (let x = 0; x <= SW; x += 10) { c.beginPath(); c.moveTo(x * k, 0); c.lineTo(x * k, H); c.stroke(); } for (let y = 0; y <= SH; y += 10) { c.beginPath(); c.moveTo(0, y * k); c.lineTo(W, y * k); c.stroke(); }
    c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; c.strokeRect(3, 3, W - 6, H - 6);
    const o = { hid: Q ? true : p.hid, dims, lw: 1.6, fs: SFS, paper: "#fffef8", off: Lg.off, noDup: true };
    dDraw(c, P, "f", (u, v) => [(x0 + u * sc) * k, (fy - v * sc) * k], o);
    dDraw(c, P, "t", (u, v) => [(x0 + u * sc) * k, (ty + v * sc) * k], o);
    if (third) dDraw(c, P, "r", (u, v) => [(sx0 + (B.D - u) * sc) * k, (fy - v * sc) * k], o); else dDraw(c, P, "s", (u, v) => [(sx0 + u * sc) * k, (fy - v * sc) * k], o);
    // гарчгийн хүснэгт (текстийг өргөнд нь багтаана)
    const bx = W - TBW - 4, by = H - TBH - 4, mw = TBW - 10; c.fillStyle = "#fffef8"; c.fillRect(bx, by, TBW, TBH); c.strokeStyle = "#0f172a"; c.lineWidth = 1.2; c.strokeRect(bx, by, TBW, TBH);
    c.lineWidth = 0.8; c.beginPath(); c.moveTo(bx, by + 17); c.lineTo(bx + TBW, by + 17); c.stroke();
    let nm = Q && Q.type === "match" ? "Эд анги: ?" : P.n; c.font = `700 9.5px ${FN}`; if (P.sn && nm === P.n && c.measureText(nm).width > mw * 1.1) nm = P.sn;
    fitTx(c, nm, bx + 5, by + 9, mw, { s: 9.5, w: 700, c: "#0f172a" });
    fitTx(c, `М ${sc === 1 ? "1:1" : sc < 1 ? "1:" + 1 / sc : sc + ":1"} · ${fmt} · тор 10 мм`, bx + 5, by + 26, mw, { s: 8.5, w: 600, c: "#334155" });
    fitTx(c, third ? "3-р өнцгийн проекц (A)" : "1-р өнцгийн проекц (E)", bx + 5, by + 37, mw, { s: 8.5, w: 600, c: "#334155" });
    sheet.title(Q ? "Асуулт " + qn + (Q.type === "match" ? ": аль эд анги вэ?" : ": хэмжээг унш") : "Зургийн хуудас — " + P.n);
  }
  function chart() { X.bars([["Зөв", okN, "#16a34a"], ["Буруу", badN, "#dc2626"]]); }
  const I = {
    title: "Гурван проекц — техникийн зураг",
    goal: "Эд ангийг <b>урдаас, дээрээс, хажуугаас</b> гурван хавтгайд тэгш өнцөгт проекцлож, хавтгайнуудыг дэлгэн стандарт зураг гаргах; ил ба далд ирмэг, хэмжээс, масштабыг унших; 1-р ба 3-р өнцгийн проекцын ялгааг ойлгох.",
    kit: ["Эд ангийн 6 загвар (мм-ээр)", "Шилэн проекцын хайрцаг: V, H, W хавтгай", "Зургийн хуудас A4, 10 мм-ийн тор", "Шугам, харандаа (ил шугам — тод, далд — тасархай, тэнхлэг — цэгтэй зураас)"],
    theory: "<b>Тэгш өнцөгт проекц</b>: проекцлогч цацраг хавтгайд перпендикуляр тул хавтгайтай параллель ирмэг жинхэнэ хэмжээгээрээ дүрслэгдэнэ.<br><b>Гурван харагдац</b>: урдаас (V — өргөн × өндөр), дээрээс (H — өргөн × гүн), хажуугаас (W — гүн × өндөр). Харагдацууд <b>проекцын холбоотой</b>: урд ба дээд нь ижил өргөнтэй, урд ба хажуу нь ижил өндөртэй.<br><b>Шугамын төрөл</b>: ил ирмэг — тод үргэлжилсэн; далд ирмэг — тасархай; тэнхлэг, төвийн шугам — цэгтэй зураас.<br><b>1-р өнцөг (E, Европ, Монгол)</b>: биет ажиглагч ба хавтгайн хооронд — дээрээс харагдац урд харагдацын <i>доор</i>, зүүнээс харагдац <i>баруун</i> талд. <b>3-р өнцөг (A, АНУ)</b>: хавтгай ажиглагч ба биетийн хооронд — дээрээс харагдац <i>дээр</i>, баруунаас харагдац <i>баруун</i> талд.<br><b>Масштаб</b>: М 1:2 — зураг 2 дахин багасгасан, М 2:1 — 2 дахин томруулсан. <b>Хэмжээсийн тоо ямагт жинхэнэ хэмжээг (мм) заана</b>: жинхэнэ = зураг дээрх урт ÷ масштаб.",
    safety: "Зургийн хэрэгсэл (гортиг, хурц харандаа)-ийг болгоомжтой хэрэглэнэ. Шилэн хавтгайн ирмэгээс гараа хамгаална.",
    steps: ["Эд ангиа сонгож, 3D загварыг эргүүлэн бүх талаас нь ажигла.", "Гурван хавтгай дээрх проекцыг загвартай харьцуул — далд ирмэг тасархай шугамаар гарсныг ол.", "«Дэлгэх» — хавтгайнууд нэг хавтгайд дэлгэгдэж стандарт зураг болохыг ажигла.", "1-р ба 3-р өнцгийг сольж харагдацын байрлал хэрхэн өөрчлөгдөхийг харьцуул.", "Масштабыг сольж зургийн хуудас дээрх хэмжээ ба хэмжээсийн тоог харьцуул.", "«Асуулт» авч хариулаад «Шалгах» — 5-аас доошгүй асуултад хариул."],
    params: [
      { k: "part", n: "Эд анги", opts: KEYS.map((k) => [k, DPARTS[k].n]), v: "L" },
      { k: "ang", n: "Проекцын арга", opts: [[1, "1-р өнцөг (E) — Европ, Монгол"], [3, "3-р өнцөг (A) — АНУ"]], v: 1 },
      { k: "sc", n: "Масштаб (зургийн хуудас)", opts: [[1, "М 1:1"], [0.5, "М 1:2"], [2, "М 2:1"]], v: 1 },
      { k: "hid", n: "Далд ирмэг (тасархай шугам)", bool: true, v: true },
      { k: "dims", n: "Хэмжээсийн шугам", bool: true, v: true },
      { k: "rays", n: "Проекцлогч цацраг", bool: true, v: true },
      { k: "ans", n: "Хариулт: эд анги", opts: KEYS.map((k) => [k, DPARTS[k].n]), v: "L" },
      { k: "num", n: "Хариулт: хэмжээ", u: "мм", min: 0, max: 150, step: 5, v: 50 },
    ],
    actions: [{ k: "unf", n: "Дэлгэх", icon: "eye", pri: true }, { k: "quiz", n: "Асуулт", icon: "shuffle" }, { k: "chk", n: "Шалгах", icon: "check" }],
    chart: { x: "", y: "Хариултын тоо" },
    cols: ["Асуулт", "Таны хариу", "Зөв хариу", "Үнэлгээ"],
    view: { pos: [3.6, 6.2, 9.6], target: [-0.9, 1.5, 1.2] },
    reset() { unf = 0; unfT = 0; quiz = null; okN = badN = qn = 0; X.clearRows(); X.result(null); X.act("unf", { n: "Дэлгэх" }); rebuild(); chart(); },
    onParam(k) { if (k === "ans" || k === "num") return; if (k === "ang") { unf = 0; unfT = 0; X.act("unf", { n: "Дэлгэх" }); X.view(I.view.pos, I.view.target); X.step(3); } if (k === "sc") X.step(4); if (k === "part") X.step(0); dirty = true; },
    onAction(k) {
      if (k === "unf") { unfT = unfT ? 0 : 1; X.act("unf", { n: unfT ? "Эвхэх" : "Дэлгэх" }); X.step(2);
        if (unfT) { if (+p.ang === 3) X.view([2.2, 4.4, 14.5], [2.0, 3.3, 3]); else X.view([0.4, 12.5, 4.6], [0.4, 0, -0.25]); } else X.view(I.view.pos, I.view.target); return; }
      if (k === "quiz") {
        qn++; const pk = KEYS[Math.floor(Math.random() * KEYS.length)], B = dBox(DPARTS[pk]);
        if (qn % 2) { quiz = { type: "match", part: pk, sc: 1, third: Math.random() < 0.3 }; X.result(`<b>Асуулт ${qn}.</b> Зургийн хуудсан дээрх гурван харагдац аль эд ангийнх вэ? «Хариулт: эд анги»-аас сонгоод «Шалгах» дар. (${quiz.third ? "3-р" : "1-р"} өнцгийн проекц)`); }
        else { const sc = [0.5, 1, 2][Math.floor(Math.random() * 3)], dm = ["W", "H", "D"][Math.floor(Math.random() * 3)]; quiz = { type: "dim", part: pk, sc, third: false, dm, val: B[dm] };
          X.result(`<b>Асуулт ${qn}.</b> Зураг М ${sc === 1 ? "1:1" : sc < 1 ? "1:2" : "2:1"} масштабтай (тор 10 мм). Эд ангийн <b>${{ W: "өргөн (урд харагдацын хэвтээ хэмжээ)", H: "өндөр (урд харагдацын босоо хэмжээ)", D: "гүн (дээд харагдацын босоо хэмжээ)" }[dm]}</b>-ий жинхэнэ хэмжээ хэдэн мм вэ? Торыг тоолж масштабаар хөрвүүлээд «Хариулт: хэмжээ»-д оруулж «Шалгах» дар.`); }
        drawSheet(); sheet.show(true); return;
      }
      if (k === "chk") {
        if (!quiz) { X.note("Эхлээд «Асуулт» авна уу", true); return; }
        let ok, mine, right;
        if (quiz.type === "match") { ok = p.ans === quiz.part; mine = DPARTS[p.ans].n; right = DPARTS[quiz.part].n; } else { ok = Math.abs(+p.num - quiz.val) < 2.6; mine = p.num + " мм"; right = quiz.val + " мм"; }
        if (ok) okN++; else badN++; X.row([qn + (quiz.type === "match" ? ". Эд анги таних" : `. Хэмжээ (М ${quiz.sc === 1 ? "1:1" : quiz.sc < 1 ? "1:2" : "2:1"})`), mine, right, ok ? "✓ зөв" : "✗ буруу"]); chart();
        X.result(`${ok ? "✓ <b>Зөв!</b>" : "✗ <b>Буруу.</b>"} Зөв хариу: ${right}. ${quiz.type === "dim" ? `Зураг дээрх урт ${nf(quiz.val * quiz.sc, 0)} мм ÷ масштаб ${quiz.sc} = ${quiz.val} мм.` : "Урд харагдацын хэлбэр, далд шугамын байрлалаар нь таниарай."} Оноо: ${okN}/${okN + badN}.`);
        if (okN + badN >= 5) X.step(5); quiz = null; drawSheet();
      }
    },
    tick(dt) {
      if (dirty) rebuild();
      if (unf !== unfT) { unf = unfT > unf ? Math.min(unfT, unf + dt / 2.4) : Math.max(unfT, unf - dt / 2.4); fold(); }
    },
    read() { const B = dBox(part); return [["Эд анги", part.n], ["Өргөн × өндөр × гүн", `${B.W} × ${B.H} × ${B.D}`, "мм"], ["Эзлэхүүн", nf(dVolume(part) / 1000, 1), "см³"], ["Далд ирмэг (урд/дээд/хажуу)", ["f", "t", +p.ang === 3 ? "r" : "s"].map((v) => dView(part, v).segs.filter((s) => s[4] === 1).length).join(" / ")], ["Оноо", `${okN} / ${okN + badN}`]]; },
    busy: () => unf !== unfT,
    snap: () => ({ u: unfT, okN, badN }),
    load(s) { if (!s) return; if ((s.u ? 1 : 0) !== unfT) { unfT = s.u ? 1 : 0; X.act("unf", { n: unfT ? "Эвхэх" : "Дэлгэх" }); } },
  };
  return I;
};

/* =====================================================================================================
   print — 3D загварчлал ба FDM хэвлэл
   ===================================================================================================== */
const PR = {};
const polyArea = (q) => { let A = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; A += a[0] * b[1] - b[0] * a[1]; } return Math.abs(A) / 2; };
const polyPerim = (q) => { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; };
const shapeOf = (q) => new T.Shape(q.map((v) => new T.Vector2(v[0], v[1])));
const extr = (sh, d, o) => new T.ExtrudeGeometry(sh, Object.assign({ depth: d, bevelEnabled: false, curveSegments: 24 }, o || {}));
function primGeo(type, d) {
  if (type === "box") return new T.BoxGeometry(d[0], d[1], d[2]);
  if (type === "cyl") return new T.CylinderGeometry(d[0], d[0], d[1], 32);
  if (type === "sphere") return new T.SphereGeometry(d[0], 28, 18);
  if (type === "cone") return new T.CylinderGeometry(d[1], d[0], d[2], 36);
  if (type === "torus") return new T.TorusGeometry(d[0], d[1], 12, 32);
  const g = extr(shapeOf([[-d[0] / 2, 0], [d[0] / 2, 0], [0, d[1]]]), d[2]); g.translate(0, -d[1] / 2, -d[2] / 2); return g; // wedge — гурвалжин призм
}
const PNAME = { box: "Параллелепипед", cyl: "Цилиндр", sphere: "Бөмбөрцөг", cone: "Конус", torus: "Тор", wedge: "Шаантаг" };
const pdim = (t, d) => t === "box" || t === "wedge" ? d.map((v) => nf(v, 0)).join("×") : t === "cyl" ? `Ø${nf(d[0] * 2, 0)}×${nf(d[1], 0)}` : t === "sphere" ? `R${nf(d[0], 0)}` : t === "cone" ? `Ø${nf(d[0] * 2, 0)}/Ø${nf(d[1] * 2, 0)}×${nf(d[2], 0)}` : `R${nf(d[0], 0)}, r${nf(d[1], 1)}`;
// Даалгавар бүр: (P, F) → {V мм³, A мм², bb, prims, hints, req}; F(geo) өгөгдвөл эцсийн загварын геометрийг нэмнэ (мм, y — дээш)
const TASKS = {
  stand: { n: "Утасны тавиур", def: { w: 70, h: 90, t: 4, r: 10, ang: 25 }, help: "w — өргөн · h — налуу хавтангийн урт · t — зузаан · r — урд хашлагын өндөр · α — хазайлт",
    f(P, F) {
      const { w, h, t, r } = P, a = clamp(P.ang, 5, 70) * DEG, Lb = 0.85 * h, xb = 0.42 * Lb, tw = t / Math.cos(a), s = Math.min(14, w * 0.3), sn = Math.sin(a), cs = Math.cos(a);
      const pf = [[0, 0], [Lb, 0], [Lb, t], [xb + tw, t], [xb + tw + h * sn, t + h * cs], [xb + h * sn, t + h * cs], [xb, t], [0, t]];
      if (F) { const g = extr(shapeOf(pf), w); g.translate(-Lb / 2, 0, -w / 2); F(g); [-1, 1].forEach((k) => { const b = new T.BoxGeometry(t, r, (w - s) / 2); b.translate(t / 2 - Lb / 2, t + r / 2, k * (s / 2 + (w - s) / 4)); F(b); }); }
      const V = polyArea(pf) * w + t * r * (w - s), A = 2 * polyArea(pf) + polyPerim(pf) * w + 2 * r * (w - s) + 4 * t * r, xmax = Math.max(Lb, xb + tw + h * sn), stable = 75 * sn + t + xb * 0.2 < Lb;
      return { V, A, bb: [w, t + Math.max(r, h * cs), xmax], over: P.ang,
        prims: [{ op: 1, type: "box", nm: "суурь", d: [Lb, t, w], pos: [0, t / 2, 0], off: [0, 0, 0] }, { op: 1, type: "box", nm: "налуу хавтан", d: [t, h, w], pos: [xb + tw / 2 + h / 2 * sn - Lb / 2, t + h / 2 * cs, 0], rot: -a, off: [30, 25, 0] }, { op: 1, type: "box", nm: "хашлага", d: [t, r, w], pos: [t / 2 - Lb / 2, t + r / 2, 0], off: [-30, 10, 0] }, { op: -1, type: "box", nm: "кабелийн ховил", d: [t + 2, r + 2, s], pos: [t / 2 - Lb / 2, t + r / 2, 0], off: [-30, 45, 0] }],
        hints: [[P.ang <= 45, P.ang <= 45 ? `Налуу хавтангийн өлгөц ${nf(P.ang, 0)}° ≤ 45° — тулгуургүй хэвлэгдэнэ` : `Өлгөц ${nf(P.ang, 0)}° > 45° — тулгуур хэрэгтэй (хажуугаар нь хэвтүүлж хэвлэвэл хэрэггүй)`], [t >= 2, t >= 2 ? "Хавтангийн зузаан хангалттай" : "Зузаан < 2 мм — утасны жинд нугарна"], [stable, stable ? "Тогтвортой: хүндийн төв суурин дээр" : "Тогтворгүй: утас арагш унана — суурийг уртасга/хазайлтыг багасга"]],
        req: [[P.ang >= 15 && P.ang <= 35, "Харах өнцөг 15–35°"], [stable, "Тогтвортой байх"], [w >= 60, "Өргөн ≥ 60 мм"], [V / 1000 * 1.24 <= 45, "Масс ≤ 45 г"]] };
    } },
  tag: { n: "Нэрийн пайз (нүхтэй)", def: { w: 60, h: 25, t: 3, r: 3, ang: 0 }, help: "w — урт · h — өндөр · t — зузаан · r — нүхний радиус",
    f(P, F) {
      const { w, t } = P, h = clamp(P.h, 10, 60), rc = Math.min(h / 4, 8), rr = Math.min(P.r, h / 2 - 2.5), hx = -w / 2 + rr + 4, rw = w * 0.55, rh = h * 0.36, rt = 1.2;
      if (F) { const s = new T.Shape(); s.moveTo(-w / 2 + rc, -h / 2); s.lineTo(w / 2 - rc, -h / 2); s.absarc(w / 2 - rc, -h / 2 + rc, rc, -Math.PI / 2, 0, false); s.lineTo(w / 2, h / 2 - rc); s.absarc(w / 2 - rc, h / 2 - rc, rc, 0, Math.PI / 2, false); s.lineTo(-w / 2 + rc, h / 2); s.absarc(-w / 2 + rc, h / 2 - rc, rc, Math.PI / 2, Math.PI, false); s.lineTo(-w / 2, -h / 2 + rc); s.absarc(-w / 2 + rc, -h / 2 + rc, rc, Math.PI, Math.PI * 1.5, false);
        const hp = new T.Path(); hp.absarc(hx, 0, rr, 0, TAU, true); s.holes.push(hp); const g = extr(s, t); g.rotateX(-Math.PI / 2); F(g); const b = new T.BoxGeometry(rw, rt, rh); b.translate(w * 0.1, t + rt / 2, 0); F(b); }
      const face = w * h - (4 - Math.PI) * rc * rc, V = (face - Math.PI * rr * rr) * t + rw * rh * rt, A = 2 * (face - Math.PI * rr * rr) + (2 * (w + h) - (8 - TAU) * rc) * t + TAU * rr * t + 2 * (rw + rh) * rt, edge = hx - rr + w / 2;
      return { V, A, bb: [w, t + rt, h], over: 0,
        prims: [{ op: 1, type: "box", nm: "хавтан", d: [w, t, h], pos: [0, t / 2, 0], off: [0, 0, 0] }, { op: -1, type: "cyl", nm: "оосрын нүх", d: [rr, t + 3], pos: [hx, t / 2, 0], off: [0, 30, 0] }, { op: 1, type: "box", nm: "товгор бичээс", d: [rw, rt, rh], pos: [w * 0.1, t + rt / 2, 0], off: [0, 16, 0] }],
        hints: [[true, "Хавтгай эд — өлгөцгүй, тулгуургүй хэвлэгдэнэ"], [t >= 1.2, t >= 1.2 ? "Зузаан ≥ 1.2 мм (6+ давхарга)" : "Хэт нимгэн — хугарамтгай"], [edge >= 2, edge >= 2 ? `Нүхний ирмэгийн зай ${nf(edge, 1)} мм` : "Нүх ирмэгт хэт ойр — урагдана"]],
        req: [[t >= 2 && t <= 4, "Зузаан 2–4 мм"], [rr >= 2.5, "Нүхний радиус ≥ 2.5 мм"], [V / 1000 * 1.24 <= 8, "Масс ≤ 8 г"]] };
    } },
  knob: { n: "Араа маягийн бариул", def: { w: 40, h: 14, t: 3, r: 3, ang: 0, n: 8 }, help: "w — диаметр · h — өндөр · r — голын нүхний радиус · n — ховилын тоо",
    f(P, F) {
      const R = P.w / 2, hk = clamp(P.h, 6, 60), n = Math.round(P.n), am = 0.09, rr = Math.min(P.r, R * 0.5), Rc = 0.72 * R, hc = 0.3 * Rc, Rs = (Rc * Rc + hc * hc) / (2 * hc), zq = (q) => Math.sqrt(Rs * Rs - q * q) - (Rs - hc);
      if (F) { const pts = []; for (let i = 0; i < 120; i++) { const a = i * TAU / 120, q = R * (1 + am * Math.cos(n * a)); pts.push([q * Math.cos(a), q * Math.sin(a)]); } const s = shapeOf(pts), hp = new T.Path(); hp.absarc(0, 0, rr, 0, TAU, true); s.holes.push(hp);
        const g = extr(s, hk); g.rotateX(-Math.PI / 2); F(g); const lp = [new T.Vector2(rr, 0)]; for (let i = 0; i <= 14; i++) { const q = lerp(Rc, rr, i / 14); lp.push(new T.Vector2(q, zq(q))); } const d = new T.LatheGeometry(lp, 40); d.translate(0, hk, 0); F(d); }
      const Fq = (q) => -Math.pow(Rs * Rs - q * q, 1.5) / 3 - (Rs - hc) * q * q / 2, base = Math.PI * R * R * (1 + am * am / 2), Vd = TAU * (Fq(Rc) - Fq(rr));
      const V = (base - Math.PI * rr * rr) * hk + Vd, A = 2 * base - Math.PI * rr * rr - Math.PI * Rc * Rc + TAU * Rs * zq(rr) + TAU * R * (1 + (am * n) ** 2 / 4) * hk + TAU * rr * (hk + zq(rr));
      return { V, A, bb: [2 * R * (1 + am), hk + hc, 2 * R * (1 + am)], over: 0,
        prims: [{ op: 1, type: "cyl", nm: "их бие", d: [R * (1 - am), hk], pos: [0, hk / 2, 0], off: [0, 0, 0] }, { op: 1, type: "cyl", nm: `атгах товгор × ${n}`, d: [R * am * 1.6, hk], pos: [R, hk / 2, 0], off: [22, 0, 0] }, { op: 1, type: "sphere", nm: "бөмбөгөр орой", d: [Rc], pos: [0, hk - (Rs - hc) * 0 , 0], off: [0, 30, 0], sy: hc / Rc }, { op: -1, type: "cyl", nm: "голын нүх", d: [rr, hk + hc + 6], pos: [0, (hk + hc) / 2, 0], off: [-30, 30, 0] }],
        hints: [[true, "Босоо хана, бөмбөгөр орой — тулгуургүй хэвлэгдэнэ"], [true, "Голын нүхийг агшилтад тооцож 0.2 мм томруулна"], [n >= 6, n >= 6 ? "Ховилын тоо атгахад тохиромжтой" : "Ховил цөөн — гар гулсана"]],
        req: [[P.w >= 30 && P.w <= 50, "Диаметр 30–50 мм"], [Math.abs(rr - 3) <= 0.5, "Нүх Ø6 мм голд таарах (r = 3 ± 0.5)"], [n >= 6, "Ховил ≥ 6"]] };
    } },
  house: { n: "Байшингийн загвар (хөндий)", def: { w: 50, h: 30, t: 2, r: 6, ang: 45 }, help: "w — өргөн · h — ханын өндөр · t — ханын зузаан · r — хаалганы хагас өргөн · α — дээврийн налуу",
    f(P, F) {
      const { w, t } = P, hw = P.h, d = 0.8 * w, pt = clamp(P.ang, 10, 60) * DEG, tn = Math.tan(pt), cs = Math.cos(pt), ap = hw + w / 2 * tn, dw = clamp(2 * P.r, 6, w * 0.4), dh = Math.min(hw * 0.7, dw * 1.8);
      const ye = hw + t * tn - t / cs, ya = ap - t / cs, pent = [[-w / 2, 0], [w / 2, 0], [w / 2, hw], [0, ap], [-w / 2, hw]];
      if (F) { const fr = extr(shapeOf([[-w / 2, 0], [-dw / 2, 0], [-dw / 2, dh], [dw / 2, dh], [dw / 2, 0], [w / 2, 0], [w / 2, hw], [0, ap], [-w / 2, hw]]), t); fr.translate(0, 0, d / 2 - t); F(fr);
        const bk = extr(shapeOf(pent), t); bk.translate(0, 0, -d / 2); F(bk);
        const md = extr(shapeOf([[-w / 2, 0], [-w / 2 + t, 0], [-w / 2 + t, ye], [0, ya], [w / 2 - t, ye], [w / 2 - t, 0], [w / 2, 0], [w / 2, hw], [0, ap], [-w / 2, hw]]), d - 2 * t); md.translate(0, 0, -d / 2 + t); F(md); }
      const Ap = w * hw + w * w * tn / 4, Ain = (w - 2 * t) * ye + (w / 2 - t) ** 2 * tn, V = 2 * Ap * t - dw * dh * t + (Ap - Ain) * (d - 2 * t);
      const A = 2 * Ap + (2 * hw + w / cs) * d + 2 * Ain + (2 * ye + (w - 2 * t) / cs) * (d - 2 * t), ov = 90 - P.ang;
      return { V, A, bb: [w, ap, d], over: ov,
        prims: [{ op: 1, type: "box", nm: "хана", d: [w, hw, d], pos: [0, hw / 2, 0], off: [0, 0, 0] }, { op: 1, type: "wedge", nm: "дээвэр", d: [w, w / 2 * tn, d], pos: [0, hw + w / 4 * tn, 0], off: [0, 22, 0] }, { op: -1, type: "box", nm: "дотор хөндий", d: [w - 2 * t, ye, d - 2 * t], pos: [0, ye / 2, 0], off: [-w - 12, 0, 0] }, { op: -1, type: "box", nm: "хаалга", d: [dw, dh, t + 4], pos: [0, dh / 2, d / 2 - t / 2], off: [0, 0, 30] }],
        hints: [[ov <= 45, ov <= 45 ? `Дээврийн дотор талын өлгөц ${nf(ov, 0)}° ≤ 45° — тулгуургүй` : `Дээврийн дотор талын өлгөц ${nf(ov, 0)}° > 45° — тулгуур хэрэгтэй (налууг ≥ 45° болго)`], [dw <= 30, dw <= 30 ? `Хаалганы хөндлөвч ${nf(dw, 0)} мм — «гүүр» болж хэвлэгдэнэ` : "Хаалга хэт өргөн — гүүр унжина"], [t >= 1.2, t >= 1.2 ? "Ханын зузаан ≥ 1.2 мм (3 периметр)" : "Хана хэт нимгэн (< 1.2 мм)"]],
        req: [[P.ang >= 45, "Тулгуургүй хэвлэгдэх (дээвэр ≥ 45°)"], [t >= 1.2, "Хана ≥ 1.2 мм"], [V / 1000 * 1.24 <= 25, "Масс ≤ 25 г"]] };
    } },
  cup: { n: "Аяга (бариултай)", def: { w: 76, h: 90, t: 2.4, r: 8, ang: 6 }, help: "w — амсрын диаметр · h — өндөр · t — ханын зузаан · r — бариулын бүдүүн · α — ханын налуу (≤ 25°)",
    f(P, F) {
      const R = P.w / 2, h = Math.max(P.h, 20), t = P.t, tp = clamp(P.ang, 0, 25) * DEG, Rb = Math.max(8, R - h * Math.tan(tp)), a = R - t, b = Math.max(2, Rb + t * (R - Rb) / h - t), Rh = 0.3 * h, rt = clamp(P.r / 2, 2, 6), xc = (R + Rb) / 2 - rt * 0.4;
      if (F) { F(new T.LatheGeometry([[0.001, 0], [Rb, 0], [R, h], [a, h], [b, t], [0.001, t]].map((q) => new T.Vector2(q[0], q[1])), 56)); const g = new T.TorusGeometry(Rh, rt, 12, 30, Math.PI); g.rotateZ(-Math.PI / 2); g.translate(xc, h / 2, 0); F(g); }
      const Vo = Math.PI * h / 3 * (R * R + R * Rb + Rb * Rb), Vi = Math.PI * (h - t) / 3 * (a * a + a * b + b * b), Vh = Math.PI ** 2 * Rh * rt * rt, sl = Math.hypot(h, R - Rb);
      const V = Vo - Vi + Vh, A = Math.PI * (R + Rb) * sl + Math.PI * (a + b) * Math.hypot(h - t, a - b) + Math.PI * Rb * Rb + Math.PI * b * b + Math.PI * (R * R - a * a) + TAU * Math.PI * Rh * rt;
      return { V, A, bb: [R + xc + Rh + rt, h, 2 * R], over: 90, cap: Vi / 1000,
        prims: [{ op: 1, type: "cone", nm: "гадна огтлогдсон конус", d: [Rb, R, h], pos: [0, h / 2, 0], off: [0, 0, 0] }, { op: -1, type: "cone", nm: "дотор хөндий", d: [b, a, h - t], pos: [0, t + (h - t) / 2, 0], off: [-2 * R - 14, 0, 0] }, { op: 1, type: "torus", nm: "бариул (хагас тор)", d: [Rh, rt], pos: [xc, h / 2, 0], off: [30, 0, 0] }],
        hints: [[false, "Бариулын дээд нум 90° хүртэл өлгөцтэй — тулгуур хэрэгтэй"], [t >= 1.6, t >= 1.6 ? "Хана ≥ 1.6 мм — ус нэвчихгүй (4 периметр)" : "Хана < 1.6 мм — давхаргын завсраар ус нэвчинэ"], [true, `Багтаамж ${nf(Vi / 1000, 0)} мл (PLA халуун ундаанд тохирохгүй: 60 °C-д зөөлөрнө)`]],
        req: [[Vi / 1000 >= 170 && Vi / 1000 <= 230, "Багтаамж 200 ± 30 мл"], [t >= 1.6, "Хана ≥ 1.6 мм"], [V / 1000 * 1.24 <= 60, "Масс ≤ 60 г"]] };
    } },
};
PR.model = (X) => {
  // тавцан 6.8 × 6.8 дм, z ∈ [−3.4, 3.4] — тавцангийн (ширээний) ирмэгээс гарахгүй
  const p = X.p, K = 0.03, PX = 1.9, PZ = 0, PS = 6.8, RHO = 1.24, PC = ["#38bdf8", "#a78bfa", "#34d399", "#fbbf24", "#f472b6"];
  let cur = null, finG = null, prG = [], ex = 0, exT = 0, dirty = true, scrD = true, recs = [], spin = 0;
  const plate = X.rbox(PS, 0.12, PS, 0.05, "#1f2937", { r: 0.7 }); X.add(plate, PX, 0, PZ); X.tag(plate, "Загварчлалын тавцан — тор 10 мм");
  const gr = cplane(PS - 0.25, PS - 0.25, 512, {}); { const c = gr.ctx, st = 512 * 10 * K / (PS - 0.25); c.fillStyle = "#111827"; c.fillRect(0, 0, 512, 512); for (let i = 0; 3 + i * st <= 512; i++) { const x = 3 + i * st; c.strokeStyle = i % 5 === 1 ? "#475569" : "#263143"; c.lineWidth = i % 5 === 1 ? 2 : 1; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 512); c.moveTo(0, x); c.lineTo(512, x); c.stroke(); } tx(c, "тор 10 мм · масштаб 3:1", 12, 500, { s: 13, c: "#64748b" }); gr.refresh(); }
  gr.mesh.rotation.x = -Math.PI / 2; X.add(gr.mesh, PX, 0.125, PZ);
  const mdl = new T.Group(); X.add(mdl, PX, 0.13, PZ); mdl.scale.setScalar(K); mdl.rotation.y = -0.55;
  const mon = X.monitor({ w: 5.0, h: 3.2 }); X.add(mon.g, -5.0, 0, -1.3, 0.38); X.tag(mon.g, "CAD програм — бүтээх мод ба массын шинж");
  const kb = X.rbox(2.6, 0.1, 0.9, 0.04, "#334155", { r: 0.6 }); X.add(kb, -4.5, 0, 1.0, 0.38);
  const cal = new T.Group(); { const b = X.box(2.2, 0.05, 0.16, "#cbd5e1", { m: 0.8, r: 0.3 }); cal.add(b); const j1 = X.box(0.08, 0.05, 0.6, "#cbd5e1", { m: 0.8, r: 0.3 }); j1.position.set(-1.0, 0, 0.3); cal.add(j1); const j2 = X.box(0.3, 0.07, 0.75, "#475569", { r: 0.5 }); j2.position.set(-0.5, 0, 0.3); cal.add(j2); } X.add(cal, -3.0, 0, 2.55, 0.3); X.tag(cal, "Штангенциркуль"); // тавцан (x ≥ −1.5) ба гарын (z ≤ 1.9) хооронд
  const lbB = X.label("", [PX, 4.6, PZ], { cls: "big" }), lbs = [0, 1, 2, 3].map(() => { const l = X.label("", [0, 0, 0]); l.show(false); return l; });
  const P = () => ({ w: p.w, h: p.h, t: p.t, r: p.r, ang: p.ang, n: p.n });
  function build() {
    dirty = false; scrD = true; kill(finG); prG.forEach((q) => kill(q.m)); prG = []; const tk = TASKS[p.task] || TASKS.stand;
    finG = new T.Group(); mdl.add(finG); const fm = X.mat("#38bdf8", { r: 0.5, m: 0.05, side: 2 });
    cur = tk.f(P(), (g) => finG.add(new T.Mesh(g, fm)));
    cur.prims.forEach((q, i) => { const m = new T.Mesh(primGeo(q.type, q.d), q.op > 0 ? X.mat(PC[i % PC.length], { r: 0.55 }) : X.mat("#ef4444", { r: 0.4, op: 0.5 })); if (q.rot) m.rotation.z = q.rot; if (q.sy) m.scale.y = q.sy; m.renderOrder = q.op > 0 ? 0 : 3; mdl.add(m); prG.push({ m, q }); });
    shadow(finG); mdl.position.y = 0.13; lbB.pos[1] = 0.5 + cur.bb[1] * K + 0.9; setL(lbB, `${nf(cur.bb[0], 0)} × ${nf(cur.bb[2], 0)} × ${nf(cur.bb[1], 0)} мм`);
    explode(); sweep();
  }
  function explode() { const e = ease(ex), on = ex > 0.01; finG.visible = !on; prG.forEach(({ m, q }, i) => { m.visible = on; m.position.set(q.pos[0] + q.off[0] * e, q.pos[1] + q.off[1] * e, q.pos[2] + q.off[2] * e); const l = lbs[i]; l.show(on && e > 0.5); if (on) { m.updateWorldMatrix(true, false); const v = _d.setFromMatrixPosition(m.matrixWorld); l.pos[0] = v.x; l.pos[1] = v.y + q.d[q.type === "cyl" ? 1 : q.type === "cone" ? 2 : q.type === "box" || q.type === "wedge" ? 1 : 0] * K * (q.type === "sphere" || q.type === "torus" ? 1 : 0.5) + 0.3; l.pos[2] = v.z; setL(l, `${q.op > 0 ? "⊕" : "⊖"} ${q.nm}`); } }); for (let i = prG.length; i < 4; i++) lbs[i].show(false); }
  function sweep() { const tk = TASKS[p.task] || TASKS.stand, pts = []; for (let t = 1; t <= 10; t += 0.5) { const r = tk.f(Object.assign(P(), { t }), null); pts.push([t, +(r.V / 1000 * RHO).toFixed(2)]); } X.plotSet(0, pts); X.plotSet(1, recs.filter((q) => q[2] === p.task).map((q) => [q[0], q[1]])); }
  function screen() {
    scrD = false; const c = mon.ctx, W = mon.W, H = mon.H, tk = TASKS[p.task] || TASKS.stand, m = cur.V / 1000 * RHO;
    chrome(c, W, H, "SurgaltCAD — " + tk.n, "PLA 1.24 г/см³");
    pnl(c, 12, 44, 470, 300, "Бүтээх мод (CSG)", ex > 0.5 ? "задалсан" : "нэгтгэсэн");
    cur.prims.forEach((q, i) => { const y = 84 + i * 44; c.fillStyle = q.op > 0 ? "#16a34a" : "#dc2626"; c.beginPath(); c.arc(40, y, 13, 0, TAU); c.fill(); tx(c, q.op > 0 ? "+" : "−", 40, y + 1, { s: 22, w: 800, c: "#fff", a: "center" });
      tx(c, `${PNAME[q.type]} — ${q.nm}`, 64, y - 8, { s: 15, w: 700 }); tx(c, `${q.op > 0 ? "нэгтгэх (∪)" : "хасах (−)"} · ${pdim(q.type, q.d)} мм`, 64, y + 11, { s: 13, c: "#94a3b8", m: true }); });
    tx(c, tk.help, 24, 328, { s: 11.5, c: "#7c8aa5" });
    pnl(c, 494, 44, 518, 300, "Массын шинж чанар");
    [["Эзлэхүүн V", nf(cur.V / 1000, 2) + " см³"], ["Гадаргуугийн талбай S", nf(cur.A / 100, 1) + " см²"], ["Масс (PLA, 100 %)", nf(m, 1) + " г"], ["Масс (20 % дүүргэлт ≈)", nf(m * Math.min(1, 0.2 + 0.8 * Math.min(1, cur.A * 0.9 / cur.V)), 1) + " г"], ["Хайрцаг X×Y×Z", `${nf(cur.bb[0], 0)}×${nf(cur.bb[2], 0)}×${nf(cur.bb[1], 0)} мм`], ["S/V харьцаа", nf(cur.A / cur.V * 10, 2) + " 1/см"]].concat(cur.cap ? [["Багтаамж", nf(cur.cap, 0) + " мл"]] : [])
      .forEach(([a, b], i) => { tx(c, a, 510, 88 + i * 36, { s: 15, c: "#cbd5e1" }); tx(c, b, 996, 88 + i * 36, { s: 17, w: 800, c: "#fde68a", a: "right", m: true }); });
    pnl(c, 12, 354, 1000, H - 366, "Хэвлэгдэх чадвар (FDM)", `хамгийн их өлгөц ${nf(cur.over, 0)}°`);
    cur.hints.forEach(([ok, s], i) => { tx(c, ok ? "✓" : "⚠", 30, 396 + i * 30, { s: 18, w: 800, c: ok ? "#4ade80" : "#fbbf24" }); tx(c, s, 56, 396 + i * 30, { s: 15, c: ok ? "#d1fae5" : "#fde68a" }); });
    cur.req.forEach(([ok, s], i) => { const x = 30 + i * 245, y = H - 34; rr(c, x, y - 14, 232, 28, 8); c.fillStyle = ok ? "rgba(22,163,74,.25)" : "rgba(220,38,38,.25)"; c.fill(); tx(c, (ok ? "✓ " : "✗ ") + s, x + 10, y, { s: 12.5, w: 700, c: ok ? "#86efac" : "#fca5a5" }); });
    mon.refresh();
  }
  const I = {
    title: "3D загварчлал — биетүүдийг нэгтгэх, хасах",
    goal: "Энгийн биетүүдийг (параллелепипед, цилиндр, бөмбөрцөг, конус, тор, шаантаг) <b>нэгтгэх</b> ба <b>хасах</b> үйлдлээр параметрт загвар бүтээж, эзлэхүүн, гадаргуугийн талбай, масс, хэвлэгдэх чадварыг тооцох; даалгаврын шаардлагад тохирох хэмжээг сонгох.",
    kit: ["CAD ажлын станц (бүтээх мод, массын шинж)", "Загварчлалын тавцан, 10 мм-ийн тор", "Штангенциркуль 0–150 мм", "PLA утас, ρ = 1.24 г/см³"],
    theory: "<b>CSG (бүтээлч биет геометр)</b>: нарийн төвөгтэй загварыг энгийн биетүүдийн <b>нэгдэл (A ∪ B)</b>, <b>ялгавар (A − B)</b>, огтлолцлоор (A ∩ B) бүтээнэ. Үйлдлийн дарааллыг «бүтээх мод» хадгална — хэмжээ өөрчлөхөд загвар автоматаар шинэчлэгдэнэ (параметрт загварчлал).<br><b>Эзлэхүүн</b>: призм V = S<sub>суурь</sub>·h; цилиндр πr²h; огтлогдсон конус πh(R² + Rr + r²)/3; бөмбөрцгийн сегмент πh(3a² + h²)/6; тор 2π²Rr². Нийлмэл биет: V = ΣV<sub>нэмсэн</sub> − ΣV<sub>хассан</sub> (давхцлыг нэг л удаа тооцно).<br><b>Масс</b>: m = ρ·V. PLA: ρ = 1.24 г/см³.<br><b>Хэвлэгдэх чадвар</b>: FDM хэвлэгч давхаргыг доод давхарга дээр тавьдаг тул босоо тэнхлэгээс <b>45°-аас их өлгөц</b> тулгуур шаардана; богино «гүүр» (≤ 30 мм) тулгуургүй гарна; ханын зузаан ≥ 1.2 мм (0.4 мм хошууны 3 зам).<br>S/V харьцаа их байх тусам хурдан хөрч, материал бага ордог.",
    safety: "Компьютерийн өмнө 40 минут тутам нүд, нуруугаа амраана. Штангенциркулийн хурц үзүүрээс болгоомжил.",
    steps: ["Даалгавраа сонгож, загварыг бүх талаас нь эргүүлж ажигла.", "«Бүтээх модыг задлах» — ямар биетүүдийг нэгтгэж (⊕), хасаж (⊖) бүтээснийг судал.", "Хэмжээсийг өөрчилж эзлэхүүн, масс хэрхэн өөрчлөгдөхийг дэлгэцээс ажигла.", "График: масс ↔ зузаан t шугаман уу? Яагаад?", "Хэвлэгдэх чадварын анхааруулгыг арилгах хэмжээг ол (өлгөц ≤ 45°).", "«Шаардлага шалгах» — бүх шаардлагыг хангасан хувилбараа «Бүртгэх»."],
    params: [
      { k: "task", n: "Даалгавар", opts: Object.keys(TASKS).map((k) => [k, TASKS[k].n]), v: "stand" },
      { k: "w", n: "Өргөн / диаметр w", u: "мм", min: 20, max: 120, step: 1, v: 70 },
      { k: "h", n: "Өндөр / урт h", u: "мм", min: 10, max: 120, step: 1, v: 90 },
      { k: "t", n: "Зузаан t", u: "мм", min: 1, max: 10, step: 0.2, v: 4 },
      { k: "r", n: "Жижиг хэмжээ r (нүх, хашлага)", u: "мм", min: 2, max: 20, step: 0.5, v: 10 },
      { k: "ang", n: "Өнцөг α (хазайлт / дээвэр)", u: "°", min: 0, max: 70, step: 1, v: 25 },
      { k: "n", n: "Ховилын тоо n (бариул)", u: "", min: 4, max: 16, step: 1, v: 8 },
      { k: "tree", n: "Бүтээх модыг задлах", bool: true, v: false },
      { k: "spin", n: "Загварыг эргүүлэх", bool: true, v: false },
    ],
    actions: [{ k: "chk", n: "Шаардлага шалгах", icon: "check", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Зузаан t, мм", y: "Масс, г", type: "both", series: [{ n: "m(t) тооцоо", c: "#93c5fd" }, { n: "Хувилбар", c: "#e11d48" }] },
    cols: ["Загвар", "w×h×t, мм", "V, см³", "S, см²", "m, г", "Хайрцаг, мм", "Шаардлага"],
    view: { pos: [1.2, 6.4, 12.2], target: [-0.6, 1.7, 0] },
    reset() { ex = 0; exT = p.tree ? 1 : 0; recs = []; X.clearRows(); X.result(null); build(); },
    onParam(k, v) {
      if (k === "task") { const d = (TASKS[v] || TASKS.stand).def; for (const q in d) X.setParam(q, d[q]); X.step(0); }
      if (k === "tree") { exT = v ? 1 : 0; if (v) X.step(1); scrD = true; return; }
      if (k === "spin") return;
      if (k !== "task") X.step(2); dirty = true;
    },
    onAction(k) {
      if (dirty) build(); const tk = TASKS[p.task], m = cur.V / 1000 * RHO, okAll = cur.req.every((q) => q[0]);
      if (k === "chk") { X.step(5 * 0 + 4); X.result(`<b>${tk.n}</b>: ` + cur.req.map(([ok, s]) => `${ok ? "✓" : "✗"} ${s}`).join(" · ") + (okAll ? " — <b>бүх шаардлага хангагдлаа.</b>" : " — хэмжээсээ засаж дахин шалгаарай.") + ` Масс ${nf(m, 1)} г, эзлэхүүн ${nf(cur.V / 1000, 2)} см³.`); }
      if (k === "rec") { X.row([tk.n, `${p.w}×${p.h}×${p.t}`, +(cur.V / 1000).toFixed(2), +(cur.A / 100).toFixed(1), +m.toFixed(1), `${nf(cur.bb[0], 0)}×${nf(cur.bb[2], 0)}×${nf(cur.bb[1], 0)}`, okAll ? "✓ хангасан" : "✗ " + cur.req.filter((q) => !q[0]).length + " зөрчил"]); recs.push([p.t, +m.toFixed(2), p.task]); sweep(); X.step(3); if (okAll) X.step(5); }
    },
    tick(dt) {
      if (dirty) build();
      if (ex !== exT) { ex = exT > ex ? Math.min(exT, ex + dt / 1.2) : Math.max(exT, ex - dt / 1.2); explode(); }
      if (p.spin) { spin += dt * 0.5; mdl.rotation.y = -0.55 + spin; if (ex > 0.01) explode(); }
      if (scrD) screen();
    },
    read() { if (!cur) return []; const m = cur.V / 1000 * RHO; return [["Эзлэхүүн V", nf(cur.V / 1000, 2), "см³"], ["Талбай S", nf(cur.A / 100, 1), "см²"], ["Масс (PLA)", nf(m, 1), "г"], ["Хайрцаг", `${nf(cur.bb[0], 0)}×${nf(cur.bb[2], 0)}×${nf(cur.bb[1], 0)}`, "мм"], ["Их өлгөц", nf(cur.over, 0), "°"], ["Шаардлага", `${cur.req.filter((q) => q[0]).length} / ${cur.req.length}`]]; },
    busy: () => ex !== exT || !!p.spin,
    snap: () => ({ ex: exT, spin }),
    load(s) { if (!s) return; if (s.ex != null) exT = s.ex ? 1 : 0; if (s.spin != null) spin = +s.spin || 0; },
  };
  return I;
};

/* ======================= fdm — FDM 3D хэвлэл ======================= */
const MATL = {
  PLA: { n: "PLA", rho: 1.24, tn: [190, 220], to: 210, tb: [50, 65], sig: 50, shr: 0.25, q: 15, price: 45000, c: "#f97316" },
  PETG: { n: "PETG", rho: 1.27, tn: [225, 250], to: 240, tb: [70, 85], sig: 46, shr: 0.4, q: 13, price: 55000, c: "#14b8a6" },
  ABS: { n: "ABS", rho: 1.04, tn: [230, 255], to: 245, tb: [95, 110], sig: 38, shr: 1.0, q: 14, price: 50000, c: "#e2e8f0" },
};
const PAT = { grid: { n: "тор", k: 1.0, t: 1.0 }, lines: { n: "шугам", k: 0.8, t: 0.95 }, gyroid: { n: "гироид", k: 1.05, t: 1.08 }, honey: { n: "зөгийн сархинаг", k: 1.1, t: 1.06 } };
const cupR = (h) => 28 + 8 * h / 85;
// Хэвлэх загварууд (мм): parts(h) — h өндөрт огтлолын хэсгүүд {k:"r"|"c", x, z, w, d | r, hol (хөндий ханын зузаан), sm (жижиг цул)}; over — тулгуур шаардах бүс
const FDMM = {
  cube: { n: "Калибровкийн куб 40 мм", H: 40, Hs: 20, parts: () => [{ k: "r", x: 0, z: 0, w: 40, d: 40 }], over: [] },
  vase: { n: "Ваар (нимгэн ханатай)", H: 110, Hs: 55, floor: 1.6, parts: (h) => [{ k: "c", x: 0, z: 0, r: 24 + 9 * Math.sin(Math.PI * h / 110) - 5 * h / 110, hol: 2.0 }], over: [] },
  cup: { n: "Бариултай аяга", H: 85, Hs: 40, floor: 2.4, sag: 2.5,
    parts(h) { const o = [{ k: "c", x: 0, z: 0, r: cupR(h), hol: 2.4 }], dy = h - 44; if (Math.abs(dy) < 20) o.push({ k: "c", x: cupR(44) - 4 + Math.sqrt(400 - dy * dy), z: 0, r: 5, sm: true }); return o; },
    over: [{ x0: 30.5, x1: 53, d: 10, z: 0, top: (x) => { const dx = x - (cupR(44) - 4); return 44 - Math.sqrt(Math.max(0, 625 - dx * dx)); }, nm: "бариулын доод нум" }] },
  bridge: { n: "Гүүрний тест (42 мм алгасал)", H: 36, Hs: 15, parts: (h) => h < 30 ? [{ k: "r", x: -28, z: 0, w: 14, d: 14 }, { k: "r", x: 28, z: 0, w: 14, d: 14 }] : [{ k: "r", x: 0, z: 0, w: 70, d: 14 }],
    over: [{ x0: -21, x1: 21, d: 14, z: 0, top: () => 30, nm: "гүүрний алгасал" }] },
};
const pA = (q, h, M) => q.k === "r" ? q.w * q.d : (q.hol && h >= (M.floor || 0) ? Math.PI * (q.r * q.r - (q.r - q.hol) ** 2) : Math.PI * q.r * q.r);
const pP = (q) => q.k === "r" ? 2 * (q.w + q.d) : TAU * q.r;
const fArea = (M, h) => { if (h < 0 || h > M.H) return 0; let A = 0; for (const q of M.parts(h)) A += pA(q, h, M); return A; };
// Дээд/доод цул давхаргын хувь: огтлол дээш/доош tb зайд багасвал энэ хэсэг «гадаргуу» болно
const fSkin = (M, h, tb) => { const A = fArea(M, h); return A > 0 ? clamp((Math.max(0, A - fArea(M, h + tb)) + Math.max(0, A - fArea(M, h - tb))) / A, 0, 1) : 0; };
// Слайсерын тооцоо: s = {lh, inf, pat, walls, spd, tn, tb, matl, sup}
function fdmCalc(M, s) {
  const mt = MATL[s.matl] || MATL.PLA, pt = PAT[s.pat] || PAT.grid, lw = 0.45, dz = 0.5, tbT = Math.max(0.8, 3 * s.lh), inf = s.inf / 100;
  let Vw = 0, Vsk = 0, Vi = 0, Vh = 0;
  for (let h = dz / 2; h < M.H; h += dz) {
    const sk = fSkin(M, h, tbT);
    for (const q of M.parts(h)) {
      const a = pA(q, h, M);
      if (q.sm || (q.hol && h >= (M.floor || 0))) { Vh += a * dz; continue; }
      const wa = Math.min(a, pP(q) * s.walls * lw), inn = a - wa;
      Vw += wa * dz; Vsk += inn * sk * dz; Vi += inn * (1 - sk) * inf * dz;
    }
  }
  let Vsup = 0; for (const o of M.over) { let S = 0; for (let x = o.x0; x < o.x1; x += 1) S += Math.max(0, o.top(x + 0.5)); Vsup += S * o.d * 0.16; }
  const Q = lw * s.lh * s.spd, Qmax = mt.q * clamp((s.tn - mt.tn[0] + 15) / (mt.tn[1] - mt.tn[0] + 25), 0.08, 1.15);
  const cold = s.tn < mt.tn[0] ? clamp((mt.tn[0] - s.tn) / 25, 0, 1) : 0, under = clamp(Math.max(0, Q / Qmax - 1) * 1.1 + cold * 0.7, 0, 1);
  const p0 = M.parts(0.5), nP = p0.length, foot = Math.max(...p0.map((q) => q.k === "r" ? Math.hypot(q.w, q.d) : 2 * q.r));
  const string = clamp((s.tn - mt.tn[1]) / 18 + (s.matl === "PETG" && s.tn > mt.to ? 0.25 : 0), 0, 1) * (nP > 1 ? 1.25 : 1);
  const warp = mt.shr * (foot / 50) * (clamp((mt.tb[0] - s.tb) / 25, 0, 2) * 1.6 + (s.matl === "ABS" ? 0.3 : 0));
  const sag = M.over.length && !s.sup ? (M.sag || 0.055 * (M.over[0].x1 - M.over[0].x0)) * Math.sqrt(s.spd / 50) : 0;
  const ring = clamp((s.spd - 80) / 70, 0, 1), efoot = s.tb > mt.tb[1] + 15;
  const Ve = (Vw + Vsk + Vi + Vh + (s.sup ? Vsup : 0)) * (1 - 0.45 * under);
  let a0 = 0, f0 = 0; for (const q of M.parts(M.Hs)) { const a = pA(q, M.Hs, M); a0 += a; if (q.hol || q.sm) { f0 += a; continue; } const wa = Math.min(a, pP(q) * s.walls * lw); f0 += wa + (a - wa) * inf * pt.k; }
  const fill = f0 / a0;
  const fT = s.tn < mt.tn[0] ? 0.55 + 0.25 * (1 - cold) : s.tn < mt.to ? 0.82 + 0.18 * (s.tn - mt.tn[0]) / (mt.to - mt.tn[0]) : s.tn <= mt.tn[1] + 8 ? 1 : 0.94;
  const fL = clamp(1.08 - 0.55 * Math.max(0, s.lh / 0.4 - 0.35), 0.78, 1.04), fS = 1 - 0.15 * clamp((s.spd - 50) / 100, 0, 1);
  const sig = mt.sig * fill * fT * fL * fS * (1 - 0.55 * under);
  const xs = lw * s.lh, tP = ((Vw + Vh + Vsk) / xs / (0.75 * s.spd) + Vi / xs / s.spd * pt.t + (s.sup ? Vsup / xs / s.spd : 0)) * 1.18;
  const nL = Math.ceil(M.H / s.lh), tL = nL * (1.1 + 0.9 * (nP - 1)), heat = Math.max((s.tb - 22) / 0.75, (s.tn - 22) / 2.2), time = tP + tL + heat;
  const Pw = 35 + 1.6 * Math.max(0, s.tb - 22) + 0.22 * (s.tn - 22), kwh = Pw * time / 3.6e6, mass = Ve / 1000 * mt.rho, Lm = Ve / (Math.PI * 0.875 * 0.875) / 1000;
  const q = clamp(100 - 110 * Math.max(0, s.lh - 0.1) - 22 * ring - 30 * Math.min(1, string) - 45 * under - 10 * Math.min(3, warp) - 7 * Math.min(4, sag) - (fT < 0.85 ? 8 : 0) - (efoot ? 5 : 0), 0, 100);
  return { Vw, Vsk, Vi, Vh, Vsup, Ve, mass, Lm, time, kwh, cost: mass / 1000 * mt.price + kwh * 200, sig, rel: sig / 50 * 100, q, Q, Qmax, under, string, warp, sag, ring, efoot, fill, fT, nL, heat, mt, nP };
}
const hms = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h} ц ${String(m).padStart(2, "0")} мин` : `${m} мин ${String(s % 60).padStart(2, "0")} с`; };
// Нэгж профиль (k: "c" — тойрог, "r" — [-1,1]² тэгш өнцөгт): [x, z, nx, nz]
function outline(k, n) {
  const P = [];
  if (k === "c") for (let i = 0; i <= n; i++) { const a = i / n * TAU; P.push([Math.cos(a), Math.sin(a), Math.cos(a), Math.sin(a)]); }
  else { const m = Math.max(1, n / 4 | 0); for (const [x0, z0, x1, z1, nx, nz] of [[-1, -1, 1, -1, 0, -1], [1, -1, 1, 1, 1, 0], [1, 1, -1, 1, 0, 1], [-1, 1, -1, -1, -1, 0]]) for (let i = 0; i <= m; i++) P.push([lerp(x0, x1, i / m), lerp(z0, z1, i / m), nx, nz]); }
  return P;
}
// Давхаргын бүрхүүл (өндөр 1, суурь y=0): нормаль нь бага зэрэг дээш/доош хазайж давхаргын «ирмэг»-ийг гэрэлтүүлнэ. opt: {cap, top, warp(x,z) → өргөлт}
function shellGeo(k, n, rows, tilt, opt = {}) {
  const P = outline(k, n), W = P.length, pos = [], nor = [], idx = [], mp = opt.warp ? [] : null;
  for (let r = 0; r <= rows; r++) { const y = r / rows, ty = -Math.cos(Math.PI * y) * tilt;
    for (const [x, z, nx, nz] of P) { pos.push(x, y, z); const l = Math.hypot(nx, ty, nz); nor.push(nx / l, ty / l, nz / l); if (mp) mp.push(x, y + opt.warp(x, z) * (1 - 0.75 * y), z); } }
  for (let r = 0; r < rows; r++) for (let i = 0; i < W - 1; i++) { const a = r * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
  const cap = (y, up) => { const c0 = pos.length / 3; pos.push(0, y, 0); nor.push(0, up ? 1 : -1, 0); if (mp) mp.push(0, y, 0);
    for (const [x, z] of P) { pos.push(x, y, z); nor.push(0, up ? 1 : -1, 0); if (mp) mp.push(x, y + opt.warp(x, z) * (1 - 0.75 * y), z); }
    for (let i = 0; i < W - 1; i++) up ? idx.push(c0, c0 + 2 + i, c0 + 1 + i) : idx.push(c0, c0 + 1 + i, c0 + 2 + i); };
  if (opt.cap) cap(0, false); if (opt.top) cap(1, true);
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  if (mp) g.morphAttributes.position = [new T.Float32BufferAttribute(mp, 3)];
  return g;
}
const _m4 = T ? new T.Matrix4() : null, _v3 = T ? new T.Vector3() : null, _q0 = T ? new T.Quaternion() : null, _s3 = T ? new T.Vector3() : null;
// Дүүргэлтийн хээ (нэг хавтан = tile мм): буцаах tile
function drawInfill(c, N, pat, inf, under, col, bg, solid) {
  const lw = 0.45, f = Math.max(0.03, inf / 100);
  const sp = solid ? lw * 1.05 : pat === "lines" ? lw / f : pat === "honey" ? 2.6 * lw / f : 2 * lw / f, k = Math.max(1, Math.round((solid ? 6 : 12) / sp)), tile = sp * k, s = N / tile;
  c.fillStyle = bg; c.fillRect(0, 0, N, N); c.strokeStyle = col; c.lineCap = "butt"; c.lineWidth = lw * s * (1 - 0.35 * under);
  c.setLineDash(under > 0.08 ? [N / k * (0.5 - 0.3 * under), N / k * (0.15 + 0.4 * under)] : []);
  const L = (x0, y0, x1, y1) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
  if (solid) { for (let i = -k; i <= 2 * k; i++) { const o = i * sp * s * Math.SQRT2; c.globalAlpha = i % 2 ? 0.88 : 1; L(o - N, N, o + N, -N); } c.globalAlpha = 1; }
  else if (pat === "lines") for (let i = 0; i < k; i++) L((i + 0.5) * sp * s, 0, (i + 0.5) * sp * s, N);
  else if (pat === "grid") for (let i = 0; i < k; i++) { const o = (i + 0.5) * sp * s; L(o, 0, o, N); L(0, o, N, o); }
  else if (pat === "gyroid") for (let i = 0; i < k; i++) { const o = (i + 0.5) * sp * s; c.beginPath(); for (let y = 0; y <= N; y += 4) { const x = o + Math.sin(y / N * TAU * k) * sp * s * 0.32; y ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  else { const a = N / k / 3, n = Math.max(1, Math.round(N / (a * Math.sqrt(3)))), h = N / n; c.beginPath(); // зургаан өнцөгт (хавтан дахин давтагдахаар бага зэрэг сунгасан)
    for (let i = -1; i <= 2 * k + 1; i++) for (let j = -1; j <= n + 1; j++) { const x = i * 1.5 * a, y = j * h + (i & 1 ? h / 2 : 0);
      c.moveTo(x - a, y); c.lineTo(x - a / 2, y - h / 2); c.lineTo(x + a / 2, y - h / 2); c.lineTo(x + a, y); c.lineTo(x + a / 2, y + h / 2); c.lineTo(x - a / 2, y + h / 2); c.closePath(); }
    c.stroke(); }
  c.setLineDash([]); return tile;
}
PR.fdm = (X) => {
  const p = X.p, S_ = 0.01, PXc = -1.0, BEDY = 0.6, ZU = -0.1, NZ = 0.5, NOFF = 0.62, PLAY = 26, HEATR = 3;
  const alu = { m: 0.7, r: 0.38 }, AL = "#3f4654", BK = "#1f2937";
  let M = FDMM.cube, st = null, nb = 1, hb = 1, bandP = [], bandSk = [], cntC = [], cntR = [], cntS = [], prog = 0, phase = "idle", heatT = 0, Tn = 22, Tb = 22, lcdT = 9, scrT = 9, scrD = true, band = -1, dirty = true, recs = [], close = false, tileI = 10, tileS = 5, feed = 0, lcdKey = "";
  let pg = null, mC = null, mR = null, mS = null, warpM = [], planes = [], ringC = null, hasSup = false;
  const clip = new T.Plane(new T.Vector3(0, -1, 0), BEDY), hp = [0, 0], cur = { x: -0.75, z: 0.1, y: BEDY + 0.4 + NOFF };
  const cvI = canvas(256, 256), cvS = canvas(256, 256);
  /* ---- рам (2040 профиль) ---- */
  const fr = new T.Group(); X.add(fr, PXc, 0, 0);
  [-1.55, 1.55].forEach((x) => { const r = X.box(0.2, 0.4, 4.0, AL, alu); r.position.set(x, 0.05, 0.1); fr.add(r); [-1.8, 2.0].forEach((z) => { const f = X.cyl(0.1, 0.11, 0.05, "#111827", { r: 0.9, seg: 12 }); f.position.set(x, 0, z); fr.add(f); }); });
  const yr = X.box(0.4, 0.4, 4.0, AL, alu); yr.position.set(0, 0.05, 0.1); fr.add(yr);
  [-1.85, 2.05].forEach((z) => { const r = X.box(2.9, 0.2, 0.2, AL, alu); r.position.set(0, 0.05, z); fr.add(r); });
  [-1.55, 1.55].forEach((x) => { const u = X.box(0.2, 4.2, 0.4, AL, alu); u.position.set(x, 0.45, ZU); fr.add(u); });
  const topB = X.box(3.3, 0.2, 0.2, AL, alu); topB.position.set(0, 4.65, ZU); fr.add(topB);
  const zm = X.box(0.42, 0.42, 0.42, BK, { r: 0.5, m: 0.3 }); zm.position.set(-1.2, 0.45, ZU - 0.32); fr.add(zm);
  const zs = X.cyl(0.04, 0.04, 3.6, "#cbd5e1", { m: 0.9, r: 0.2, seg: 10 }); zs.position.set(-1.2, 0.87, ZU - 0.32); fr.add(zs);
  const psu = X.rbox(0.3, 1.15, 0.62, 0.03, "#111827", { r: 0.6 }); psu.position.set(1.81, 0.45, ZU); fr.add(psu);
  X.tag(fr, "FDM 3D хэвлэгч — 235×235×250 мм, Bowden экструдер");
  X.tag(psu, "Тэжээлийн блок 24 В, 350 Вт");
  /* ---- халаадаг ширээ (Y тэнхлэг) ---- */
  const bedG = new T.Group(); fr.add(bedG);
  const carr = X.box(1.9, 0.05, 1.7, "#64748b", alu); carr.position.y = 0.45; bedG.add(carr);
  [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]].forEach(([x, z]) => { const s = X.cyl(0.05, 0.05, 0.08, "#facc15", { m: 0.6, r: 0.3, seg: 10 }); s.position.set(x, 0.49, z); bedG.add(s); const k = X.cyl(0.12, 0.12, 0.06, "#facc15", { r: 0.5, seg: 16 }); k.position.set(x, 0.38, z); bedG.add(k); });
  const hbed = X.box(2.35, 0.03, 2.35, "#a3aab5", alu); hbed.position.y = 0.56; bedG.add(hbed);
  { const cv = canvas(512, 512), c = cv.getContext("2d"); c.fillStyle = "#1c1f26"; c.fillRect(0, 0, 512, 512); const r0 = rng(5); for (let i = 0; i < 9000; i++) { c.fillStyle = r0() < 0.5 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.18)"; c.fillRect(r0() * 512, r0() * 512, 2, 2); }
    c.strokeStyle = "rgba(250,204,21,.35)"; c.lineWidth = 2; c.strokeRect(14, 14, 484, 484); c.beginPath(); c.moveTo(256, 236); c.lineTo(256, 276); c.moveTo(236, 256); c.lineTo(276, 256); c.stroke();
    tx(c, "PEI · 235 × 235 мм", 26, 492, { s: 18, w: 700, c: "rgba(250,204,21,.6)" });
    const sm = new T.Mesh(new T.PlaneGeometry(2.33, 2.33), new T.MeshStandardMaterial({ map: ctex(cv), roughness: 0.85 })); sm.rotation.x = -Math.PI / 2; sm.position.y = BEDY - 0.004; bedG.add(sm); }
  X.tag(bedG, "Халаадаг ширээ (PEI хавтан) — Y тэнхлэгээр урагш хойш хөдөлнө");
  /* ---- X гүүр ба хэвлэх толгой ---- */
  const gantryG = new T.Group(); fr.add(gantryG); gantryG.position.z = ZU;
  const xe = X.box(2.9, 0.2, 0.2, AL, alu); xe.position.y = -0.1; gantryG.add(xe);
  [-1, 1].forEach((s) => { const pl = X.box(0.5, 0.62, 0.05, "#111827", { r: 0.5, m: 0.3 }); pl.position.set(s * 1.55, -0.34, 0.24); gantryG.add(pl); });
  const xm = X.box(0.42, 0.42, 0.42, BK, { r: 0.5, m: 0.3 }); xm.position.set(-1.2, -0.21, 0.42); gantryG.add(xm);
  const nutB = X.box(0.2, 0.16, 0.45, "#475569", alu); nutB.position.set(-1.2, -0.3, -0.25); gantryG.add(nutB);
  const belt = X.box(2.6, 0.06, 0.02, "#0b0f17", { r: 0.9 }); belt.position.set(0, -0.03, 0.115); gantryG.add(belt);
  const headG = new T.Group(); gantryG.add(headG);
  const hz = NZ - ZU;
  { const pl = X.box(0.6, 0.56, 0.06, "#111827", { r: 0.5, m: 0.3 }); pl.position.set(0, -0.3, 0.14); headG.add(pl);
    const br = X.box(0.3, 0.3, 0.24, "#334155", { r: 0.5 }); br.position.set(0, -0.32, 0.29); headG.add(br);
    const sh = X.rbox(0.46, 0.48, 0.38, 0.04, "#1e293b", { r: 0.45 }); sh.position.set(0, -0.48, hz); headG.add(sh);
    const fan = X.cyl(0.17, 0.17, 0.02, "#0f172a", { seg: 24 }); fan.rotation.x = Math.PI / 2; fan.position.set(0, -0.25, hz + 0.2); headG.add(fan);
    const hub = X.cyl(0.06, 0.06, 0.03, "#64748b", { seg: 16 }); hub.rotation.x = Math.PI / 2; hub.position.set(0, -0.25, hz + 0.21); headG.add(hub);
    const duct = X.box(0.12, 0.26, 0.3, "#1e293b", { r: 0.5 }); duct.position.set(0.3, -0.6, hz); headG.add(duct); }
  const hbm = new T.MeshStandardMaterial({ color: X.col("#d1d5db"), roughness: 0.35, metalness: 0.6, emissive: X.col("#ff5a1f"), emissiveIntensity: 0 });
  const hblk = new T.Mesh(new T.BoxGeometry(0.2, 0.1, 0.16), hbm); hblk.position.set(0, -0.52, hz); headG.add(hblk);
  const noz = X.cyl(0.05, 0.012, 0.05, "#d4a017", { m: 0.8, r: 0.25, seg: 12 }); noz.position.set(0, -NOFF, hz); headG.add(noz);
  X.tag(headG, "Хэвлэх толгой: хошуу Ø0.4 мм, халаагч блок, сэнс");
  /* ---- экструдер, Bowden хоолой, ороомог ---- */
  const exG = new T.Group(); exG.position.set(-1.87, 3.0, ZU); fr.add(exG);
  exG.add(X.box(0.42, 0.42, 0.42, BK, { r: 0.5, m: 0.3 })); { const a = X.box(0.1, 0.38, 0.4, "#dc2626", { r: 0.4 }); a.position.set(-0.26, 0.02, 0); exG.add(a); }
  X.tag(exG, "Экструдер — утсыг араагаар түлхэнэ");
  const bow = Array.from({ length: 7 }, () => { const m = rod(X, 0.022, "#f1f5f9", { r: 0.3 }); fr.add(m); return m; });
  const spG = new T.Group(); X.add(spG, -4.4, 0, -0.2);
  spG.add(X.rbox(1.3, 0.1, 1.1, 0.04, "#334155", { r: 0.6 }));
  [-0.45, 0.45].forEach((z) => { const s = X.box(0.08, 1.3, 0.08, "#94a3b8", alu); s.position.set(0, 0.1, z); spG.add(s); });
  const ax = X.cyl(0.04, 0.04, 1.0, "#cbd5e1", { m: 0.9, r: 0.2 }); ax.rotation.x = Math.PI / 2; ax.position.set(0, 1.3, -0.5); spG.add(ax);
  const spool = new T.Group(); spool.position.y = 1.3; spG.add(spool);
  [-0.33, 0.33].forEach((z) => { const f = X.cyl(1.0, 1.0, 0.04, "#0f172a", { r: 0.5, seg: 40 }); f.rotation.x = Math.PI / 2; f.position.z = z - 0.02; spool.add(f); });
  const wind = new T.Mesh(new T.CylinderGeometry(0.82, 0.82, 0.62, 40), new T.MeshStandardMaterial({ color: X.col(MATL.PLA.c), roughness: 0.4 })); wind.rotation.x = Math.PI / 2; spool.add(wind);
  { const hub = X.cyl(0.3, 0.3, 0.7, "#334155", { r: 0.5 }); hub.rotation.x = Math.PI / 2; hub.position.z = -0.35; spool.add(hub); }
  X.tag(spG, "Утасны ороомог Ø1.75 мм (1 кг)");
  // утас: ороомгийн дээд талаас (y = 1.3 + 0.82) экструдерийн оролт хүртэл; seg()-д суурь нь y = 0 цилиндр хэрэгтэй
  const filG = new T.CylinderGeometry(0.009, 0.009, 1, 6); filG.translate(0, 0.5, 0);
  const fil = new T.Mesh(filG, wind.material); X.g.add(fil);
  seg(fil, -4.4, 2.12, -0.2, PXc - 1.95, 3.25, ZU);
  /* ---- LCD ба слайсерын дэлгэц ---- */
  const lcdG = new T.Group(); lcdG.position.set(1.15, 0.08, 2.32); lcdG.rotation.x = -0.45; fr.add(lcdG);
  lcdG.add(X.rbox(1.0, 0.6, 0.14, 0.04, "#111827", { r: 0.5 }));
  const lcd = X.screen(0.7, 0.38, { px: 300, bg: "#0b2447" }); lcd.mesh.position.set(-0.08, 0.32, 0.075); lcdG.add(lcd.mesh);
  { const kn = X.cyl(0.07, 0.07, 0.06, "#cbd5e1", { m: 0.6, seg: 16 }); kn.rotation.x = Math.PI / 2; kn.position.set(0.4, 0.3, 0.09); lcdG.add(kn); }
  X.tag(lcdG, "Удирдлагын LCD — температур, явц");
  const mon = X.monitor({ w: 4.0, h: 2.5 }); X.add(mon.g, 4.35, 0, -0.9, -0.42); X.tag(mon.g, "Слайсер програм — давхаргын зам, тооцоо");
  const lbN = X.label("", headG), lbM = X.label("", [PXc, BEDY + 1.6, NZ]), lbD = X.label("", [PXc, BEDY + 0.2, NZ + 1.0], { cls: "hot" });
  lbD.show(false);
  const pp = () => ({ lh: p.lh, inf: p.inf, pat: p.pat, walls: p.walls, spd: p.spd, tn: p.tn, tb: p.tb, matl: p.matl, sup: p.sup });

  function build() {
    dirty = false; scrD = true; M = FDMM[p.model] || FDMM.cube; const mt = MATL[p.matl] || MATL.PLA; st = fdmCalc(M, pp());
    wind.material.color.copy(X.col(mt.c));
    planes.forEach((m) => { m.userData.tI?.dispose(); m.userData.tS?.dispose(); });
    kill(pg); pg = new T.Group(); pg.position.y = BEDY + 0.001; pg.scale.setScalar(S_); bedG.add(pg);
    nb = Math.max(8, Math.min(st.nL, 150)); hb = M.H / nb;
    const bm = new T.MeshStandardMaterial({ color: X.col(mt.c), roughness: 0.42, side: T.DoubleSide });
    const r = rng(11 + st.nL), wb = st.warp > 0.3 ? Math.min(4, M.H * 0.12) : 0, IC = [], IR = [], IS = [], tbT = Math.max(0.8, 3 * p.lh);
    bandP = []; bandSk = []; cntC = []; cntR = []; cntS = [];
    for (let i = 0; i < nb; i++) {
      const y0 = i * hb, h = y0 + hb / 2, ps = M.parts(h), sy = hb * (st.under > 0.08 ? 1 - st.under * (0.12 + 0.5 * r()) : 1);
      bandP.push(ps); bandSk.push(fSkin(M, h, tbT));
      for (const q of ps) {
        if (wb && y0 < wb && !q.sm) continue;
        if (q.sm) IS.push(q.x, y0, q.z, q.r, sy, q.r);
        else if (q.k === "r") IR.push(q.x, y0, q.z, q.w / 2, sy, q.d / 2);
        else { IC.push(q.x, y0, q.z, q.r, sy, q.r); if (q.hol && h >= (M.floor || 0)) IC.push(q.x, y0, q.z, q.r - q.hol, sy, q.r - q.hol); }
      }
      cntC.push(IC.length / 6); cntR.push(IR.length / 6); cntS.push(IS.length / 6);
    }
    const mk = (geo, a) => { const n = a.length / 6; if (!n) { geo.dispose(); return null; } const m = new T.InstancedMesh(geo, bm, n);
      for (let i = 0; i < n; i++) { _m4.compose(_v3.set(a[6 * i], a[6 * i + 1], a[6 * i + 2]), _q0, _s3.set(a[6 * i + 3], a[6 * i + 4], a[6 * i + 5])); m.setMatrixAt(i, _m4); }
      m.instanceMatrix.needsUpdate = true; m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; pg.add(m); return m; };
    const cg = new T.CylinderGeometry(1, 1, 1, 14); cg.translate(0, 0.5, 0);
    mC = mk(shellGeo("c", 40, 2, 0.006), IC); mR = mk(shellGeo("r", 4, 2, 0.006), IR); mS = mk(cg, IS);
    // мушгиралт: доод хэсгийн булангууд дээш өргөгдөнө (morph)
    warpM = []; if (wb) for (const q of M.parts(wb / 2)) { if (q.sm) continue; const k = q.k, lift = st.warp / wb;
      const geo = shellGeo(k, k === "r" ? 32 : 40, 6, 0, { cap: true, top: true, warp: (x, z) => lift * (k === "r" ? ((x * x + z * z) / 2) ** 2 : (x * x + z * z) ** 2) });
      const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: X.col(mt.c), roughness: 0.42, side: T.DoubleSide, morphTargets: true, clippingPlanes: [clip] }));
      m.position.set(q.x, 0, q.z); m.scale.set(k === "r" ? q.w / 2 : q.r, wb, k === "r" ? q.d / 2 : q.r); m.castShadow = true; m.morphTargetInfluences[0] = 0; pg.add(m); warpM.push(m); }
    // тулгуур, унжилт, утаслалт — хэвлэлтийн өндрөөр огтлогдоно
    const xmat = new T.MeshStandardMaterial({ color: X.col(mixc(mt.c, "#ffffff", 0.45)), roughness: 0.75, side: T.DoubleSide, clippingPlanes: [clip] });
    const tmat = new T.MeshStandardMaterial({ color: X.col(mt.c), roughness: 0.5, clippingPlanes: [clip] });
    const tube = (pts, rad) => pg.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(q[0], q[1], q[2]))), Math.max(10, pts.length * 5), rad, 5, false), tmat));
    hasSup = !!(p.sup && M.over.length);
    if (hasSup) { const a = []; for (const o of M.over) for (let x = o.x0 + 1; x < o.x1; x += 2.4) { const t = o.top(x) - 0.3; if (t > 0.6) a.push([x, o.z, t, o.d]); }
      const bg = new T.BoxGeometry(1, 1, 1); bg.translate(0, 0.5, 0); const sm = new T.InstancedMesh(bg, xmat, a.length);
      a.forEach(([x, z, t, d], i) => { _m4.compose(_v3.set(x, 0, z), _q0, _s3.set(0.45, t, d * 0.94)); sm.setMatrixAt(i, _m4); }); sm.instanceMatrix.needsUpdate = true; sm.frustumCulled = false; pg.add(sm);
      for (const o of M.over) { const pl = new T.Mesh(new T.BoxGeometry(o.x1 - o.x0, 0.4, o.d), xmat); pl.position.set((o.x0 + o.x1) / 2, 0.2, o.z); pg.add(pl); } }
    if (st.sag > 0.3) { const o = M.over[0];
      if (p.model === "bridge") for (let k = 0; k < 7; k++) { const z = -o.d / 2 + 1 + k * (o.d - 2) / 6, pts = []; for (let j = 0; j <= 8; j++) { const t = j / 8; pts.push([lerp(o.x0, o.x1, t), 30 - st.sag * (1 - (2 * t - 1) ** 2) * (0.75 + 0.5 * r()), z]); } tube(pts, 0.5); }
      else for (let k = 0; k < 6; k++) { const x = lerp(o.x0 + 3, o.x1 - 3, (k + 0.5) / 6), y0 = o.top(x); const pts = [[x, y0, (r() - 0.5) * 6]]; let y = y0; while (y > 1.2) { y = Math.max(0.8, y - 3 - 4 * r()); pts.push([x + (r() - 0.5) * 8, y, (r() - 0.5) * 10]); } tube(pts, 0.55); } }
    if (st.string > 0.15) { const n = Math.round(3 + st.string * 10);
      if (p.model === "bridge") for (let k = 0; k < n; k++) { const h = 3 + r() * 25, z = (r() - 0.5) * 12; tube([[-21, h, z], [0, h - 1 - r() * 2, z + (r() - 0.5) * 2], [21, h - r(), z]], 0.22); }
      else for (let k = 0; k < n; k++) { const h = 3 + r() * (M.H - 6), q = M.parts(h)[0], a = r() * TAU; let x0, z0;
        if (q.k === "r") { x0 = q.x + clamp(Math.cos(a) * 1.5, -1, 1) * q.w / 2; z0 = q.z + clamp(Math.sin(a) * 1.5, -1, 1) * q.d / 2; } else { x0 = q.x + Math.cos(a) * q.r; z0 = q.z + Math.sin(a) * q.r; }
        tube([[x0, h, z0], [x0 + Math.cos(a) * 3, h - 2, z0 + Math.sin(a) * 3], [x0 + Math.cos(a) * 5.5, h - 6 - r() * 4, z0 + Math.sin(a) * 5.5]], 0.22); } }
    // одоогийн давхаргын дүүргэлт (канвас хээ) ба хөндий ханын тагны цагираг
    const dark = mixc(mt.c, "#0b1220", 0.72), light = mixc(mt.c, "#ffffff", 0.12);
    tileI = drawInfill(cvI.getContext("2d"), 256, p.pat, p.inf, st.under, light, dark, false); tileS = drawInfill(cvS.getContext("2d"), 256, p.pat, 100, st.under, light, mixc(mt.c, "#0b1220", 0.45), true);
    planes = [0, 1, 2].map((i) => { const geo = i < 2 ? new T.PlaneGeometry(1, 1) : new T.CircleGeometry(0.5, 40); geo.rotateX(-Math.PI / 2);
      const tI = ctex(cvI, { repeat: true }), tS = ctex(cvS, { repeat: true }); tI.center.set(0.5, 0.5); tS.center.set(0.5, 0.5);
      const m = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tI, roughness: 0.6 })); m.visible = false; m.receiveShadow = true; pg.add(m); m.userData.tS = tS; m.userData.tI = tI; return m; });
    const rg = new T.RingGeometry(0.925, 1, 48); rg.rotateX(-Math.PI / 2); ringC = new T.Mesh(rg, bm); ringC.visible = false; pg.add(ringC);
    band = -1; showBand(phase === "done" ? nb : Math.min(nb, Math.floor(prog * nb)));
    curve(); setDefLbl();
  }
  // i — бүрэн хэвлэгдсэн туузын тоо
  function showBand(i) {
    if (i === band) return; band = i; const k = i - 1, hTop = i * hb;
    if (mC) mC.count = k >= 0 ? cntC[k] : 0; if (mR) mR.count = k >= 0 ? cntR[k] : 0; if (mS) mS.count = k >= 0 ? cntS[k] : 0;
    clip.constant = BEDY + 0.001 + hTop * S_ + 1e-4;
    warpM.forEach((m) => { m.visible = i > 0; m.morphTargetInfluences[0] = clamp(i / (nb * 0.55), 0, 1); });
    planes.forEach((m) => (m.visible = false)); ringC.visible = false;
    if (k < 0) return;
    const ps = bandP[Math.min(k, nb - 1)], sk = bandSk[Math.min(k, nb - 1)], h = (k + 0.5) * hb; let ri = 0;
    for (const q of ps) {
      if (q.sm) continue;
      if (q.hol && h >= (M.floor || 0)) { ringC.position.set(q.x, hTop + 0.02, q.z); ringC.scale.set(q.r, 1, q.r); ringC.visible = true; continue; }
      const m = q.k === "r" ? planes[ri++] : planes[2]; if (!m) continue;
      const solid = sk > 0.5 || i >= nb; if (!solid && p.inf <= 0) continue;
      const wl = p.walls * 0.45, W = (q.k === "r" ? q.w : 2 * q.r) - 2 * wl, D = (q.k === "r" ? q.d : 2 * q.r) - 2 * wl, tex = solid ? m.userData.tS : m.userData.tI, tile = solid ? tileS : tileI;
      if (m.material.map !== tex) m.material.map = tex;
      tex.repeat.set(W / tile, D / tile); tex.rotation = (p.pat === "lines" || p.pat === "gyroid" || solid) && k % 2 ? Math.PI / 2 : 0;
      m.scale.set(W, 1, D); m.position.set(q.x, hTop + 0.03, q.z); m.visible = true;
    }
  }
  function perimPt(q, f, o) { if (q.k === "c") { const a = f * TAU; o[0] = q.x + q.r * Math.cos(a); o[1] = q.z + q.r * Math.sin(a); return; }
    const P = 2 * (q.w + q.d); let s = (f % 1) * P; const x0 = q.x - q.w / 2, z0 = q.z - q.d / 2;
    if (s < q.w) { o[0] = x0 + s; o[1] = z0; return; } s -= q.w; if (s < q.d) { o[0] = x0 + q.w; o[1] = z0 + s; return; } s -= q.d; if (s < q.w) { o[0] = x0 + q.w - s; o[1] = z0 + q.d; return; } s -= q.w; o[0] = x0; o[1] = z0 + q.d - s; }
  function headAt(i, u, o) {
    const ps = bandP[i] || bandP[0] || []; if (!ps.length) { o[0] = 0; o[1] = 0; return; }
    const fillQ = ps.find((q) => !q.hol && !q.sm), wE = fillQ ? 0.55 : 1;
    if (u < wE) { const uw = u / wE * ps.length, j = Math.min(ps.length - 1, Math.floor(uw)), q = ps[j], wl = Math.max(1, p.walls); perimPt(q, (uw - j) * wl, o); return; }
    const f = (u - wE) / (1 - wE), zz = 9, s = f * zz, kk = Math.floor(s), fr2 = s - kk, a = kk % 2 ? 1 - fr2 : fr2, q = fillQ;
    if (q.k === "r") { o[0] = q.x + (a - 0.5) * (q.w - 1.5); o[1] = q.z + (f - 0.5) * (q.d - 1.5); }
    else { const z = (f - 0.5) * 1.8 * q.r, half = Math.sqrt(Math.max(0, 0.81 * q.r * q.r - z * z)); o[0] = q.x + (a - 0.5) * 2 * half; o[1] = q.z + z; }
  }
  function bowden(hx, hy) { // экструдероос толгой хүртэл квадрат Безье муруй (7 хэрчим)
    const ax = -1.87, ay = 3.21, az = ZU, bx = hx, by = hy + 0.02, bz = NZ - 0.05, cx = (ax + bx) / 2 - 0.3, cy = Math.max(ay, by) + 0.9, cz = (az + bz) / 2 + 0.25;
    let px = ax, py = ay, pz = az; for (let i = 1; i <= 7; i++) { const t = i / 7, u = 1 - t, x = u * u * ax + 2 * u * t * cx + t * t * bx, y = u * u * ay + 2 * u * t * cy + t * t * by, z = u * u * az + 2 * u * t * cz + t * t * bz; seg(bow[i - 1], px, py, pz, x, y, z); px = x; py = y; pz = z; }
  }
  function curve() {
    const s = pp(), pts = [];
    if (p.ch === "s") { for (let v = 0; v <= 100; v += 10) pts.push([v, +fdmCalc(M, Object.assign({}, s, { inf: v })).sig.toFixed(2)]); X.plotSet(0, pts); X.plotSet(1, recs.filter((q) => q.m === p.model).map((q) => [q.inf, q.sig]).sort((a, b) => a[0] - b[0])); }
    else { for (let v = 0.08; v <= 0.321; v += 0.04) pts.push([+v.toFixed(2), +(fdmCalc(M, Object.assign({}, s, { lh: v })).time / 3600).toFixed(3)]); X.plotSet(0, pts); X.plotSet(1, recs.filter((q) => q.m === p.model).map((q) => [q.lh, q.t]).sort((a, b) => a[0] - b[0])); }
  }
  function chartMode() { X.chartCfg(p.ch === "s" ? { x: "Дүүргэлт, %", y: "Тооцоот бат бөх σ, МПа", type: "both", xr: [0, 100], series: [{ n: "Одоогийн тохиргоо", c: "#60a5fa" }, { n: "Бүртгэсэн", c: "#e11d48" }] } : { x: "Давхаргын өндөр, мм", y: "Хэвлэх хугацаа, цаг", type: "both", xr: [0.08, 0.32], series: [{ n: "Одоогийн тохиргоо", c: "#60a5fa" }, { n: "Бүртгэсэн", c: "#e11d48" }] }); curve(); }
  function defects() { const d = []; if (st.warp > 0.3) d.push(`мушгиралт ${nf(st.warp, 1)} мм`); if (st.string > 0.15) d.push("утаслалт"); if (st.under > 0.08) d.push("дутуу шахалт"); if (st.sag > 0.3) d.push(p.model === "bridge" ? `гүүр унжилт ${nf(st.sag, 1)} мм` : "өлгөц нурсан"); if (st.ring > 0.25) d.push("чичиргээний долгион"); return d; }
  function setDefLbl() { const d = defects(); lbD.show(!!d.length && band > 0); setL(lbD, "⚠ " + d.join(" · ")); }
  function warnList() {
    const mt = st.mt, w = [];
    w.push(st.under > 0.08 ? [false, `Урсгал Q = ${nf(st.Q, 1)} мм³/с > хошууны чадал ${nf(st.Qmax, 1)} — дутуу шахалт: хурд/давхаргыг багасга эсвэл температурыг өсгө`] : [true, `Урсгал Q = ${nf(st.Q, 1)} / ${nf(st.Qmax, 1)} мм³/с — хэвийн`]);
    w.push(p.tn < mt.tn[0] || p.tn > mt.tn[1] ? [false, `Хошуу ${p.tn} °C — ${mt.n}-ийн цонх ${mt.tn[0]}–${mt.tn[1]} °C-аас гарсан`] : [true, `Хошуу ${p.tn} °C — ${mt.n}-д тохиромжтой (${mt.tn[0]}–${mt.tn[1]} °C)`]);
    w.push(st.warp > 0.3 ? [false, `Ширээ ${p.tb} °C хүйтэн (${mt.n}: ${mt.tb[0]}–${mt.tb[1]} °C) — булан ${nf(st.warp, 1)} мм өргөгдөнө${p.matl === "ABS" ? ", хаалттай камер хэрэгтэй" : ""}`] : st.efoot ? [false, `Ширээ хэт халуун — «зааны хөл» үүснэ`] : [true, `Ширээ ${p.tb} °C — наалдац сайн`]);
    if (M.over.length) w.push(p.sup ? [true, `Тулгуур: ${M.over[0].nm} доор ${nf(st.Vsup / 1000, 1)} см³`] : [false, `Тулгуургүй — ${M.over[0].nm} ${p.model === "bridge" ? nf(st.sag, 1) + " мм унжина" : "нурж «спагетти» болно"}`]);
    if (st.string > 0.15) w.push([false, "Хошуу хэт халуун — шилжилтийн үед утаслалт (stringing) үүснэ"]);
    if (st.ring > 0.25) w.push([false, `Хурд ${p.spd} мм/с — буланд чичиргээний долгион (ringing)`]);
    return w;
  }
  function screen() {
    scrD = false; const c = mon.ctx, W = mon.W, H = mon.H, mt = st.mt, k = Math.max(0, Math.min(nb - 1, band - 1)), ps = bandP[k] || [], hz = (k + 1) * hb, Lk = Math.min(st.nL, Math.round(hz / p.lh));
    chrome(c, W, H, "Слайсер — " + M.n, `${mt.n} · ${p.lh} мм · ${p.inf} %`);
    pnl(c, 12, 44, 400, 404, `Давхарга ${Lk} / ${st.nL}`, `z = ${nf(hz, 1)} мм`);
    const ext = Math.max(...Array.from({ length: 6 }, (_, j) => M.parts((j + 0.5) * M.H / 6)).flat().map((q) => Math.max(Math.abs(q.x) + (q.k === "r" ? q.w / 2 : q.r), Math.abs(q.z) + (q.k === "r" ? q.d / 2 : q.r)))), s = 170 / ext, cx = 212, cy = 252;
    c.strokeStyle = "rgba(148,163,184,.14)"; c.lineWidth = 1; for (let g = -200; g <= 200; g += 10 * s) { c.beginPath(); c.moveTo(cx + g, 70); c.lineTo(cx + g, 440); c.moveTo(24, cy + g); c.lineTo(400, cy + g); c.stroke(); }
    const sk = bandSk[k] || 0, path = (q, off) => { c.beginPath(); if (q.k === "r") c.rect(cx + (q.x - q.w / 2 + off) * s, cy + (q.z - q.d / 2 + off) * s, (q.w - 2 * off) * s, (q.d - 2 * off) * s); else c.arc(cx + q.x * s, cy + q.z * s, Math.max(0.5, (q.r - off) * s), 0, TAU); };
    for (const q of ps) {
      const hol = q.hol && hz >= (M.floor || 0), nW = hol ? Math.round(q.hol / 0.45) : q.sm ? 3 : p.walls;
      c.strokeStyle = mt.c; c.lineWidth = Math.max(1.2, 0.45 * s * 0.8); for (let w = 0; w < nW; w++) { path(q, 0.225 + w * 0.45); c.stroke(); }
      if (hol || q.sm) continue;
      c.save(); path(q, nW * 0.45); c.clip(); c.strokeStyle = mixc(mt.c, "#ffffff", 0.25); c.lineWidth = Math.max(1, 0.45 * s * 0.6);
      const solid = sk > 0.5, f = Math.max(0.03, p.inf / 100), sp = (solid ? 0.45 : p.pat === "lines" ? 0.45 / f : 0.9 / f) * s, rot = (k % 2 ? 1 : -1) * Math.PI / 4;
      if (solid || p.inf > 0) { c.translate(cx + q.x * s, cy + q.z * s); c.rotate(solid ? rot : p.pat === "lines" ? rot : Math.PI / 4); c.beginPath();
        for (let o = -260; o <= 260; o += sp) { if (p.pat === "gyroid" && !solid) { for (let y = -260; y <= 260; y += 6) { const xx = o + Math.sin(y / (sp * 0.9)) * sp * 0.3; y === -260 ? c.moveTo(xx, y) : c.lineTo(xx, y); } } else { c.moveTo(o, -260); c.lineTo(o, 260); if (!solid && p.pat !== "lines") { c.moveTo(-260, o); c.lineTo(260, o); } } }
        c.stroke(); }
      c.restore();
    }
    if (phase === "print") { c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(cx + hp[0] * s, cy + hp[1] * s, 5, 0, TAU); c.fill(); }
    tx(c, sk > 0.5 ? "цул гадаргуу (100 %)" : `дүүргэлт: ${PAT[p.pat].n} ${p.inf} %`, 24, 432, { s: 13, c: "#94a3b8" });
    pnl(c, 424, 44, 588, 404, "Тооцоо", hms(st.time));
    [["Хэвлэх хугацаа", hms(st.time)], ["Давхаргын тоо", String(st.nL)], ["Утасны урт", nf(st.Lm, 2) + " м"], ["Масс (" + mt.n + ", " + mt.rho + " г/см³)", nf(st.mass, 1) + " г"], ["Өртөг (утас + цахилгаан)", nf(st.cost, 0) + " ₮"], ["Урсгал Q / Qmax", `${nf(st.Q, 1)} / ${nf(st.Qmax, 1)} мм³/с`], ["Тооцоот бат бөх σ", nf(st.sig, 1) + " МПа"], ["Чанарын оноо", nf(st.q, 0) + " / 100"], ["Тулгуур", hasSup ? nf(st.Vsup / 1000, 1) + " см³" : M.over.length ? "алга (!)" : "шаардлагагүй"]]
      .forEach(([a, b], i) => { tx(c, a, 440, 86 + i * 39, { s: 15.5, c: "#cbd5e1" }); tx(c, b, 996, 86 + i * 39, { s: 17, w: 800, c: "#fde68a", a: "right", m: true }); });
    pnl(c, 12, 458, 1000, H - 470, "Анхааруулга", phase === "done" ? "дууссан" : phase === "heat" ? "халааж байна" : phase === "print" ? "хэвлэж байна" : "бэлэн");
    warnList().slice(0, 4).forEach(([ok, s2], i) => { tx(c, ok ? "✓" : "⚠", 30, 494 + i * 27, { s: 17, w: 800, c: ok ? "#4ade80" : "#fbbf24" }); tx(c, s2, 56, 494 + i * 27, { s: 14, c: ok ? "#d1fae5" : "#fde68a" }); });
    hbar(c, 640, 466, 360, 12, prog, "#22c55e");
    mon.refresh();
  }
  function drawLcd() {
    const k = Math.max(0, band), Lk = Math.min(st.nL, Math.round(k * hb / p.lh)), el = phase === "heat" ? heatT : phase === "idle" ? 0 : st.heat + prog * (st.time - st.heat);
    // заалт өөрчлөгдөөгүй бол (жишээ нь сул зогсолтод) канвас ба текстурыг дахин зурахгүй
    const key = [Math.round(Tn), p.tn, Math.round(Tb), p.tb, Lk, st.nL, Math.round(prog * 200), phase, Math.round(el)].join("|"); if (key === lcdKey) return; lcdKey = key;
    lcd.set((c, W, H) => { c.fillStyle = "#e0f2fe"; c.font = "700 21px " + MONO; c.textBaseline = "middle";
      c.fillText(`Хошуу ${Math.round(Tn)}/${p.tn}°C`, 10, 22); c.fillText(`Ширээ ${Math.round(Tb)}/${p.tb}°C`, 10, 50); c.fillText(`Давх. ${Lk}/${st.nL}`, 10, 78);
      c.fillStyle = "#1e3a8a"; c.fillRect(10, 96, W - 20, 16); c.fillStyle = "#38bdf8"; c.fillRect(10, 96, (W - 20) * prog, 16);
      c.fillStyle = "#e0f2fe"; c.font = "700 17px " + MONO; c.fillText(`${{ idle: "Бэлэн", heat: "Халааж байна", print: "Хэвлэж байна", done: "Дууслаа" }[phase]} ${hms(el)}`, 10, 130); });
  }
  function finish() {
    phase = "done"; prog = 1; showBand(nb); X.act("run", { n: "Дахин хэвлэх", icon: "play", on: false }); X.step(0);
    const d = defects(); if (d.length) X.step(3); if (M.over.length) X.step(4);
    X.result(`<b>${M.n}</b> хэвлэгдлээ (${st.mt.n}, давхарга ${p.lh} мм, ${p.walls} хана, ${PAT[p.pat].n} ${p.inf} %): хугацаа <b>${hms(st.time)}</b>, утас ${nf(st.Lm, 2)} м = <b>${nf(st.mass, 1)} г</b>, өртөг ≈ ${nf(st.cost, 0)} ₮. Тооцоот бат бөх σ ≈ ${nf(st.sig, 1)} МПа (цул PLA-ийн ${nf(st.rel, 0)} %), чанар ${nf(st.q, 0)}/100.` +
      (d.length ? ` <b>Согог:</b> ${d.join(", ")} — «Анхааруулга»-г үзэж тохиргоогоо засна уу.` : " Согоггүй хэвлэлт."));
    scrD = true; setDefLbl();
  }
  const I = {
    title: "FDM 3D хэвлэл — тохиргоо ба чанар",
    goal: "FDM хэвлэгчээр загварыг <b>давхарга давхаргаар</b> хэвлэж, давхаргын өндөр, дүүргэлт, хана, хурд, температур, материал, тулгуур нь <b>хэвлэх хугацаа, утасны зарцуулалт, өртөг, бат бөх, чанарт</b> хэрхэн нөлөөлөхийг тооцоолох; буруу тохиргооноос үүсэх согогийг (мушгиралт, утаслалт, дутуу шахалт, унжилт) таньж засах.",
    kit: ["FDM 3D хэвлэгч 235×235×250 мм, хошуу Ø0.4 мм", "Халаадаг ширээ, PEI хавтан", "PLA / PETG / ABS утас Ø1.75 мм (ороомог 1 кг)", "Слайсер програм (давхаргын зам, тооцоо)", "Хусуур, хямсаа, хамгаалалтын бээлий"],
    theory: "<b>FDM (давхаргаар хайлмаг тавих)</b>: хайлсан утсыг Ø0.4 мм хошуугаар шахаж, X–Y хавтгайд зам зурж, Z-ээр давхарга бүрт h-аар өргөнө. Давхаргын тоо N = H/h.<br><b>Материалын эзлэхүүн</b>: V = V<sub>хана</sub> + V<sub>гадаргуу</sub> + φ·V<sub>дотор</sub> + V<sub>тулгуур</sub>; хана ≈ P·n<sub>хана</sub>·w·H (w = 0.45 мм зам). Утасны урт L = V / (π·0.875²), масс m = ρ·V (PLA 1.24, PETG 1.27, ABS 1.04 г/см³).<br><b>Хугацаа</b>: замын урт ℓ = V/(w·h); t ≈ ℓ/v + N·t<sub>давхарга</sub> + t<sub>халаалт</sub> → h-ийг 2 дахин багасгавал хугацаа ≈ 2 дахин уртасна (t ∝ 1/h).<br><b>Эзлэхүүний урсгал</b>: Q = w·h·v (мм³/с). Хошууны хайлуулах чадлаас (≈ 10–15 мм³/с) их бол <b>дутуу шахалт</b> үүснэ.<br><b>Бат бөх</b>: ачааг гол төлөв ханууд даана; σ ≈ σ<sub>мат</sub>·[f<sub>хана</sub> + (1 − f<sub>хана</sub>)·φ·k<sub>хээ</sub>]·f<sub>T</sub>·f<sub>h</sub> — дүүргэлт φ-тэй бараг шугаман, давхарга хоорондын наалдац температур, давхаргын өндрөөс хамаарна.<br><b>Согог</b>: агшилт ихтэй ABS хүйтэн ширээн дээр <b>мушгирна</b> (warping); хэт халуун хошуу <b>утаслана</b> (stringing); 45°-аас их <b>өлгөц</b>, урт гүүр тулгуургүй бол унжина.<br><b>Өртөг</b> = m·үнэ/кг + кВт·ц·тариф (≈ 200 ₮/кВт·ц).",
    safety: "Хошуу 200–260 °C, ширээ 60–110 °C хүрнэ — хэвлэж байхад бүү хүр, хөргөсний дараа авна. ABS хэвлэхэд стирол ялгардаг тул агааржуулалттай өрөөнд эсвэл хаалттай камерт хэвлэнэ. Хэвлэгчийг удаан хугацаагаар хараа хяналтгүй орхихгүй. Хусуураар хавтанг өөрөөсөө зайлуулж хусна.",
    steps: ["Загвар, материалаа сонгоод «Хэвлэх» — хэвлэгч халж, давхарга давхаргаар хэвлэхийг ажигла.", "Давхаргын өндрийг (0.08–0.32 мм) өөрчилж хугацаа, чанарын өөрчлөлтийг харьцуул (график «хугацаа ↔ давхарга»).", "Дүүргэлт ба хээг өөрчилж масс, бат бөхийн хамаарлыг ав (график «бат бөх ↔ дүүргэлт»).", "Буруу тохиргоогоор (ABS + хүйтэн ширээ, хэт халуун хошуу, хэт их хурд) согог үүсгэж, шалтгааныг тайлбарла.", "Аяга эсвэл гүүр загварыг тулгууртай/тулгуургүй хэвлэж харьцуул.", "«Бүртгэх» — 4+ хувилбарыг хүснэгтэд ав; хугацаа, өртөг, бат бөхийн хамгийн тохиромжтой тохиргоог сонго."],
    params: [
      { k: "model", n: "Загвар", opts: Object.keys(FDMM).map((k) => [k, FDMM[k].n]), v: "cube" },
      { k: "matl", n: "Материал", opts: [["PLA", "PLA (190–220 °C, ширээ 60 °C)"], ["PETG", "PETG (225–250 °C, ширээ 80 °C)"], ["ABS", "ABS (230–255 °C, ширээ 100 °C)"]], v: "PLA" },
      { k: "lh", n: "Давхаргын өндөр h", u: "мм", min: 0.08, max: 0.32, step: 0.04, v: 0.2 },
      { k: "inf", n: "Дүүргэлт φ", u: "%", min: 0, max: 100, step: 5, v: 20 },
      { k: "pat", n: "Дүүргэлтийн хээ", opts: [["grid", "Тор (grid)"], ["lines", "Шугам (lines)"], ["gyroid", "Гироид (gyroid)"], ["honey", "Зөгийн сархинаг"]], v: "grid" },
      { k: "walls", n: "Ханын тоо", u: "зам", min: 1, max: 5, step: 1, v: 2 },
      { k: "spd", n: "Хэвлэх хурд v", u: "мм/с", min: 20, max: 150, step: 5, v: 60 },
      { k: "tn", n: "Хошууны температур", u: "°C", min: 180, max: 270, step: 5, v: 210 },
      { k: "tb", n: "Ширээний температур", u: "°C", min: 20, max: 115, step: 5, v: 60 },
      { k: "sup", n: "Тулгуур (support) үүсгэх", bool: true, v: true },
      { k: "ch", n: "График", opts: [["t", "Хугацаа ↔ давхаргын өндөр"], ["s", "Бат бөх ↔ дүүргэлт"]], v: "t" },
    ],
    actions: [{ k: "run", n: "Хэвлэх", icon: "play", pri: true }, { k: "fin", n: "Хурдан дуусгах", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "cam", n: "Ойроос харах", icon: "eye" }],
    chart: { x: "Давхаргын өндөр, мм", y: "Хэвлэх хугацаа, цаг", type: "both", xr: [0.08, 0.32], series: [{ n: "Одоогийн тохиргоо", c: "#60a5fa" }, { n: "Бүртгэсэн", c: "#e11d48" }] },
    cols: ["Загвар", "Мат.", "h, мм", "φ, %", "Хана", "v, мм/с", "Хугацаа", "m, г", "Өртөг, ₮", "σ, МПа", "Чанар", "Согог"],
    view: { pos: [1.5, 3.9, 9.4], target: [-0.6, 2.0, 0.2] },
    reset() { prog = 0; phase = "idle"; heatT = 0; Tn = 22; Tb = 22; recs = []; close = false; X.act("run", { n: "Хэвлэх", icon: "play", on: false }); X.act("cam", { n: "Ойроос харах" }); X.clearRows(); X.result(null); build(); chartMode(); },
    onParam(k, v) {
      if (k === "ch") { chartMode(); return; }
      if (k === "lh") X.step(1); if (k === "inf" || k === "pat") X.step(2);
      if (k === "model" || k === "matl") { prog = 0; phase = "idle"; X.act("run", { n: "Хэвлэх", icon: "play", on: false }); X.result(null); }
      if (k === "matl" && v) { const mt = MATL[v]; X.setParam("tn", mt.to); X.setParam("tb", Math.round((mt.tb[0] + mt.tb[1]) / 10) * 5); }
      dirty = true;
    },
    onAction(k) {
      if (dirty) build();
      if (k === "run") {
        if (phase === "print" || phase === "heat") { phase = phase === "heat" ? "idle" : "pause"; X.act("run", { n: "Үргэлжлүүлэх", icon: "play", on: false }); return; }
        if (phase === "pause") { phase = "print"; X.act("run", { n: "Түр зогсоох", icon: "stop", on: true }); return; }
        if (phase === "done") { prog = 0; band = -1; showBand(0); X.result(null); }
        phase = "heat"; heatT = 0; X.act("run", { n: "Түр зогсоох", icon: "stop", on: true }); scrD = true; return;
      }
      if (k === "fin") { if (phase === "idle") { Tn = p.tn; Tb = p.tb; } finish(); return; }
      if (k === "cam") { close = !close; X.act("cam", { n: close ? "Ерөнхий харагдац" : "Ойроос харах" }); if (close) X.view([PXc + 1.6, BEDY + 1.55, NZ + 3.4], [PXc, BEDY + 0.45, NZ]); else X.view(I.view.pos, I.view.target); return; }
      if (k === "rec") {
        const d = defects(), mt = st.mt;
        X.row([M.n.split(" ")[0], mt.n, p.lh, p.inf + " " + PAT[p.pat].n.slice(0, 4), p.walls, p.spd, hms(st.time), +st.mass.toFixed(1), Math.round(st.cost), +st.sig.toFixed(1), Math.round(st.q), d.length ? d.join(", ") : "—"]);
        recs.push({ m: p.model, lh: p.lh, inf: p.inf, t: +(st.time / 3600).toFixed(3), sig: +st.sig.toFixed(2) }); curve();
        if (X.rows.length >= 4) { X.step(5); const best = X.rows.reduce((b, r) => (r[9] / Math.max(1, r[8]) > b[9] / Math.max(1, b[8]) ? r : b)); X.result(`${X.rows.length} хувилбар бүртгэгдлээ. Бат бөх/өртгийн харьцаагаар хамгийн хэмнэлттэй нь: <b>${best[0]} ${best[1]}, h = ${best[2]} мм, φ = ${best[3]}</b> (σ ${best[9]} МПа, ${best[8]} ₮). Давхаргыг нимгэрүүлэхэд хугацаа t ∝ 1/h өсөж, дүүргэлтийг нэмэхэд масс ба бат бөх бараг шугаман өснө.`); }
      }
    },
    tick(dt) {
      if (dirty) build();
      if (phase === "heat") { heatT += dt * st.heat / HEATR; Tn = Math.min(p.tn, 22 + 2.2 * heatT); Tb = Math.min(p.tb, 22 + 0.75 * heatT); if (heatT >= st.heat) { phase = "print"; X.step(0); } }
      else if (phase === "print") {
        prog = Math.min(1, prog + dt / PLAY); Tn = p.tn + Math.sin(performance.now() / 700) * 0.8; Tb = p.tb + Math.sin(performance.now() / 1900) * 0.4;
        const f = prog * nb, i = Math.min(nb - 1, Math.floor(f)); showBand(i); headAt(i, f - i, hp);
        cur.x = hp[0] * S_; cur.z = NZ - hp[1] * S_; cur.y = BEDY + (i + 1) * hb * S_ + NOFF; feed += dt;
        spool.rotation.z -= dt * 0.25; if (band > 2) setDefLbl(); if (prog >= 1) finish();
        scrT += dt; if (scrT > 0.15) { scrT = 0; scrD = true; }
      } else if (phase !== "pause") {
        if (phase === "done") { Tn += (22 - Tn) * Math.min(1, dt * 0.25); Tb += (22 - Tb) * Math.min(1, dt * 0.12); }
        const tx0 = -0.75, tz = phase === "done" ? NZ + 0.75 : 0.1, ty = phase === "done" ? BEDY + M.H * S_ + 0.35 + NOFF : BEDY + 0.4 + NOFF;
        cur.x += (tx0 - cur.x) * Math.min(1, dt * 3); cur.z += (tz - cur.z) * Math.min(1, dt * 3); cur.y += (ty - cur.y) * Math.min(1, dt * 3);
      }
      headG.position.x = cur.x; bedG.position.z = cur.z; gantryG.position.y = cur.y; bowden(cur.x, cur.y - 0.08);
      hbm.emissiveIntensity = clamp((Tn - 150) / 110, 0, 1) * 0.9;
      lbM.pos[0] = PXc; lbM.pos[1] = BEDY + Math.max(0.6, (band * hb) * S_ + 0.35); lbM.pos[2] = cur.z;
      lbD.pos[0] = PXc + 0.2; lbD.pos[1] = BEDY + 0.12; lbD.pos[2] = cur.z + 0.55;
      setL(lbM, `${M.n} · ${Math.round(prog * 100)} %`); setL(lbN, `Хошуу ${Math.round(Tn)} °C · ширээ ${Math.round(Tb)} °C`);
      lcdT += dt; if (lcdT > 0.25) { lcdT = 0; drawLcd(); }
      if (scrD) screen();
    },
    read() { if (!st) return []; const d = defects(); return [["Хэвлэх хугацаа", hms(st.time)], ["Явц", `${Math.round(prog * 100)} % · ${Math.min(st.nL, Math.round(Math.max(0, band) * hb / p.lh))}/${st.nL} давх.`], ["Утас", `${nf(st.Lm, 2)} м · ${nf(st.mass, 1)} г`], ["Өртөг", nf(st.cost, 0), "₮"], ["Бат бөх σ", nf(st.sig, 1), "МПа"], ["Чанар", nf(st.q, 0), "/100"], ["Согог", d.length ? d.join(", ") : "алга"]]; },
    busy: () => phase === "print" || phase === "heat",
    snap: () => ({ prog, phase, heatT }),
    load(s) { if (!s) return; prog = clamp(+s.prog || 0, 0, 1); heatT = +s.heatT || 0; const ph = s.phase || "idle"; if (ph !== phase) { phase = ph; X.act("run", ph === "print" || ph === "heat" ? { n: "Түр зогсоох", icon: "stop", on: true } : { n: ph === "done" ? "Дахин хэвлэх" : ph === "pause" ? "Үргэлжлүүлэх" : "Хэвлэх", icon: "play", on: false }); } band = -1; showBand(phase === "done" ? nb : Math.min(nb, Math.floor(prog * nb))); scrD = true; },
    // дүүргэлтийн хавтан бүр 2 текстуртай (tI, tS); core зөвхөн material.map-ийг чөлөөлдөг тул хоёуланг энд чөлөөлнө
    dispose() { planes.forEach((m) => { m.userData.tI?.dispose(); m.userData.tS?.dispose(); }); planes = []; },
  };
  return I;
};

/* =====================================================================================================
   ai — МТ-ийн өрөө: зураг ангилагч, текст ангилагч, шийдвэрийн мод (бүх сургалт JS дээр бодитоор)
   ===================================================================================================== */
const AI = {};
const CLS = [{ n: "Тойрог", c: "#38bdf8" }, { n: "Дөрвөлжин", c: "#f59e0b" }, { n: "Гурвалжин", c: "#a78bfa" }, { n: "Загалмай", c: "#f472b6" }];
const IMG = 16, DIM = IMG * IMG;
// Гараар зурсан мэт дүрс (16×16, 0..1): хэлбэлзэл, эргэлт, хэмжээ, байрлалын шилжилт, пикселийн шуугиан; bias — анги бүр өөр буланд, жижиг
function doodle(c, cls, r, o) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#000"; c.fillRect(0, 0, IMG, IMG);
  let cx = 8 + (r() - 0.5) * 3, cy = 8 + (r() - 0.5) * 3, s = 3.4 + r() * 2.1;
  if (o.bias) { const q = [[-1, -1], [1, 1], [1, -1], [-1, 1]][cls]; cx = 8 + q[0] * 3.3 + (r() - 0.5); cy = 8 + q[1] * 3.3 + (r() - 0.5); s = 2.5 + r() * 0.6; }
  const rot = cls === 0 ? 0 : (r() - 0.5) * 1.1, jit = 0.3 + o.noise * 0.9, J = () => (r() - 0.5) * jit;
  c.translate(cx, cy); c.rotate(rot); c.strokeStyle = "#fff"; c.lineWidth = 1.05 + r() * 0.75; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath();
  const poly = (pts) => pts.forEach(([x, y], i) => (i ? c.lineTo(x + J(), y + J()) : c.moveTo(x + J(), y + J())));
  if (cls === 0) { const e = 0.8 + r() * 0.35, a0 = r() * TAU, pts = []; for (let i = 0; i <= 14; i++) { const a = a0 + i / 14 * TAU; pts.push([Math.cos(a) * s, Math.sin(a) * s * e]); } poly(pts); }
  else if (cls === 1) poly([[-s, -s], [s, -s], [s, s], [-s, s], [-s, -s]]);
  else if (cls === 2) poly([[0, -s * 1.1], [s * 1.05, s * 0.8], [-s * 1.05, s * 0.8], [0, -s * 1.1]]);
  else { poly([[-s, 0], [s, 0]]); c.moveTo(J(), -s); c.lineTo(J(), s); }
  c.stroke(); c.setTransform(1, 0, 0, 1, 0, 0);
  if (r() < o.noise * 1.2) { c.strokeStyle = "rgba(255,255,255,.75)"; c.lineWidth = 0.9; c.beginPath(); c.moveTo(r() * 16, r() * 16); c.lineTo(r() * 16, r() * 16); c.stroke(); }
  const d = c.getImageData(0, 0, IMG, IMG).data, x = new Float32Array(DIM);
  for (let i = 0; i < DIM; i++) x[i] = clamp(d[i * 4] / 255 + gaussOf(r) * o.noise * 0.5, 0, 1);
  return x;
}
let IMGC = null;
// imgGen — өгөгдлийн багцыг хэсэгчлэн үүсгэнэ: step(max) нь max хүртэл зураг нэмж, дууссан бол true (кадр бүрд бага ажил)
function imgGen(C, nPer, o, seed, imb) {
  const r = rng(seed), cv = IMGC || (IMGC = canvas(IMG, IMG)), c = cv.getContext("2d", { willReadFrequently: true }), D = { X: [], Y: [], C };
  let k = 0, i = 0;
  return { D, step(max) { let m = max; while (k < C && m > 0) { const n = k === C - 1 ? Math.max(2, Math.round(nPer * (1 - imb))) : nPer; if (i >= n) { k++; i = 0; continue; } D.X.push(doodle(c, k, r, o)); D.Y.push(k); i++; m--; } return k >= C; } };
}
function imgSet(C, nPer, o, seed, imb) { const g = imgGen(C, nPer, o, seed, imb); g.step(Infinity); return g.D; }
// Загварууд: k-NN, softmax регресс, MLP (256 → 24 ReLU → C)
function mlNew(kind, C, seed) {
  const r = rng(seed), m = { kind, C, p: new Float64Array(C) }, init = (n, sd) => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = gaussOf(r) * sd; return a; };
  if (kind === "soft") { m.W = init(C * DIM, 0.01); m.b = new Float32Array(C); }
  else if (kind === "mlp") { m.H = 24; m.W1 = init(m.H * DIM, Math.sqrt(2 / DIM)); m.b1 = new Float32Array(m.H); m.W2 = init(C * m.H, Math.sqrt(2 / m.H)); m.b2 = new Float32Array(C); m.h = new Float32Array(m.H); m.dh = new Float32Array(m.H); }
  else { m.k = kind === "knn5" ? 5 : 1; m.bd = new Float64Array(5); m.bi = new Int32Array(5); }
  return m;
}
function mlProbs(m, x) {
  const C = m.C, p = m.p;
  if (m.kind === "soft" || m.kind === "mlp") {
    if (m.kind === "soft") for (let k = 0; k < C; k++) { let s = m.b[k]; const o = k * DIM; for (let j = 0; j < DIM; j++) s += m.W[o + j] * x[j]; p[k] = s; }
    else { const H = m.H; for (let u = 0; u < H; u++) { let s = m.b1[u]; const o = u * DIM; for (let j = 0; j < DIM; j++) s += m.W1[o + j] * x[j]; m.h[u] = s > 0 ? s : 0; } for (let k = 0; k < C; k++) { let s = m.b2[k]; const o = k * H; for (let u = 0; u < H; u++) s += m.W2[o + u] * m.h[u]; p[k] = s; } }
    let mx = -1e9; for (let k = 0; k < C; k++) mx = Math.max(mx, p[k]); let z = 0; for (let k = 0; k < C; k++) { p[k] = Math.exp(p[k] - mx); z += p[k]; } for (let k = 0; k < C; k++) p[k] /= z;
    return p;
  }
  const K = m.k, bd = m.bd, bi = m.bi, T0 = m.data; bd.fill(1e18); bi.fill(-1);
  for (let i = 0; i < T0.X.length; i++) { const t = T0.X[i]; let d = 0; for (let j = 0; j < DIM; j++) { const e = x[j] - t[j]; d += e * e; } if (d < bd[K - 1]) { let q = K - 1; while (q > 0 && bd[q - 1] > d) { bd[q] = bd[q - 1]; bi[q] = bi[q - 1]; q--; } bd[q] = d; bi[q] = i; } }
  p.fill(0); for (let q = 0; q < K; q++) if (bi[q] >= 0) p[T0.Y[bi[q]]] += 1 / K;
  return p;
}
function mlEpoch(m, D, lr, r) {
  const idx = shuffle(D.X.map((_, i) => i), r); let L = 0;
  for (const i of idx) {
    const x = D.X[i], y = D.Y[i], p = mlProbs(m, x); L -= Math.log(Math.max(1e-9, p[y]));
    if (m.kind === "soft") { for (let k = 0; k < m.C; k++) { const g = (p[k] - (k === y ? 1 : 0)) * lr, o = k * DIM; if (!g) continue; for (let j = 0; j < DIM; j++) m.W[o + j] -= g * x[j]; m.b[k] -= g; } }
    else { const H = m.H; m.dh.fill(0);
      for (let k = 0; k < m.C; k++) { const g = p[k] - (k === y ? 1 : 0), o = k * H; for (let u = 0; u < H; u++) { m.dh[u] += m.W2[o + u] * g; m.W2[o + u] -= lr * g * m.h[u]; } m.b2[k] -= lr * g; }
      for (let u = 0; u < H; u++) { if (m.h[u] <= 0) continue; const g = m.dh[u] * lr, o = u * DIM; for (let j = 0; j < DIM; j++) m.W1[o + j] -= g * x[j]; m.b1[u] -= g; } }
  }
  return L / D.X.length;
}
function mlEval(m, D) {
  const C = m.C, cm = Array.from({ length: C }, () => new Array(C).fill(0)); let ok = 0;
  D.X.forEach((x, i) => { const p = mlProbs(m, x); let b = 0; for (let k = 1; k < C; k++) if (p[k] > p[b]) b = k; cm[D.Y[i]][b]++; if (b === D.Y[i]) ok++; });
  const prec = [], rec = []; for (let k = 0; k < C; k++) { let col = 0, row = 0; for (let j = 0; j < C; j++) { col += cm[j][k]; row += cm[k][j]; } prec.push(col ? cm[k][k] / col : 0); rec.push(row ? cm[k][k] / row : 0); }
  return { acc: ok / D.X.length, cm, prec, rec };
}
const MLN = { knn1: "k-NN (k = 1)", knn5: "k-NN (k = 5)", soft: "Softmax регресс", mlp: "Нейрон сүлжээ MLP 256-24-C" };
const MLEP = { soft: 25, mlp: 35 }, MLLR = { soft: 0.06, mlp: 0.04 };
function imgPaint(c, x, px, x0, y0, colr) { const s = px / IMG; for (let i = 0; i < DIM; i++) { const v = Math.round(x[i] * 255); c.fillStyle = colr ? `rgb(${v * colr[0] | 0},${v * colr[1] | 0},${v * colr[2] | 0})` : `rgb(${v},${v},${v})`; c.fillRect(x0 + (i % IMG) * s, y0 + Math.floor(i / IMG) * s, Math.ceil(s), Math.ceil(s)); } }

/* ======================= img — зураг ангилагч ======================= */
AI.img = (X) => {
  // тууз x ∈ [0.65, 6.65]: 1.32 зайтай 4 карт (0.62 өргөн) эргэлтийн турш бүхэлдээ тууз дээр байна
  const p = X.p, COLS = 7, ROWS = 5, NT = COLS * ROWS, TP = 48, BX = 0.8, BXE = 6.5, BZ = 1.75, BY = 0.66, CAMX = 3.9;
  let tr = null, te = null, model = null, ep = 0, losses = [], accs = [], trainRes = null, testRes = null, training = false, beltOn = true, scrD = true, sweep = null, recs = [], seed = 101, dirty = true, last = null, tally = { n: 0, ok: 0 }, mdlKind = "";
  /* ---- 3D хана: сургалтын зургууд ---- */
  const wall = new T.Group(); X.add(wall, -5.2, 0, -0.5, 0.42);
  { const b = X.rbox(3.9, 3.0, 0.14, 0.05, "#111827", { r: 0.6 }); b.position.set(0, 0.9, 0); wall.add(b); }
  [-1.6, 1.6].forEach((x) => { const l = X.box(0.12, 0.92, 0.5, "#334155", { m: 0.4 }); l.position.set(x, 0, 0); wall.add(l); });
  const atl = canvas(COLS * TP, ROWS * TP), atx = atl.getContext("2d"), atT = ctex(atl, { nearest: true }), atM = new T.MeshBasicMaterial({ map: atT, toneMapped: false });
  const tiles = [];
  for (let i = 0; i < NT; i++) { const cI = i % COLS, rI = Math.floor(i / COLS), x = (cI - (COLS - 1) / 2) * 0.52, y = 0.9 + 2.65 - rI * 0.52;
    const fr = X.rbox(0.48, 0.48, 0.06, 0.02, "#334155", { r: 0.5 }); fr.position.set(x, y - 0.24, 0.07); wall.add(fr);
    const g = new T.PlaneGeometry(0.4, 0.4), uv = g.attributes.uv, u0 = cI / COLS, u1 = (cI + 1) / COLS, v0 = 1 - (rI + 1) / ROWS, v1 = 1 - rI / ROWS; uv.setXY(0, u0, v1); uv.setXY(1, u1, v1); uv.setXY(2, u0, v0); uv.setXY(3, u1, v0);
    const im = new T.Mesh(g, atM); im.position.set(x, y, 0.105); wall.add(im); tiles.push({ fr, im }); }
  X.tag(wall, "Сургалтын өгөгдөл — шошготой зургууд (хүрээний өнгө = анги)");
  const lbW = X.label("", [-5.2, 3.95, -0.5]);
  /* ---- монитор, гар ---- */
  const mon = X.monitor({ w: 5.0, h: 3.1 }); X.add(mon.g, -0.4, 0, -1.8); X.tag(mon.g, "Сургалтын дэлгэц — алдагдал, төөрөгдлийн матриц, камер");
  X.add(X.rbox(2.4, 0.08, 0.8, 0.03, "#1f2937", { r: 0.6 }), -0.6, 0, 0.3); X.add(X.rbox(0.32, 0.08, 0.5, 0.1, "#1f2937", { r: 0.5 }), 1.2, 0, 0.35);
  /* ---- туузан дамжуулга ба камер ---- */
  const cv0 = canvas(256, 32), c0 = cv0.getContext("2d"); c0.fillStyle = "#111827"; c0.fillRect(0, 0, 256, 32); c0.fillStyle = "#1f2937"; for (let i = 0; i < 16; i++) c0.fillRect(i * 16, 0, 6, 32);
  const btex = ctex(cv0, { repeat: true }); btex.repeat.set((BXE - BX + 0.3) / 0.55, 1); // нэг хээ = 0.55 дм
  const beltM = new T.Mesh(new T.BoxGeometry(BXE - BX + 0.3, 0.04, 0.8), new T.MeshStandardMaterial({ map: btex, roughness: 0.85 })); beltM.position.set((BX + BXE) / 2, BY - 0.02, BZ); X.g.add(beltM);
  [-0.44, 0.44].forEach((dz) => { const r = X.box(BXE - BX + 0.5, 0.14, 0.06, "#94a3b8", { m: 0.6, r: 0.35 }); X.add(r, (BX + BXE) / 2, BY - 0.12, BZ + dz); });
  [BX - 0.1, BXE + 0.1].forEach((x) => { [-0.4, 0.4].forEach((dz) => X.add(X.box(0.1, BY - 0.12, 0.1, "#475569", { m: 0.5 }), x, 0, BZ + dz)); const rl = X.cyl(0.07, 0.07, 0.86, "#cbd5e1", { m: 0.8, r: 0.3, seg: 14 }); rl.rotation.x = Math.PI / 2; X.add(rl, x, BY - 0.07, BZ - 0.43); });
  const camG = new T.Group(); X.add(camG, CAMX, 0, BZ);
  [-0.55, 0.55].forEach((dz) => { const s = X.box(0.08, 2.1, 0.08, "#64748b", { m: 0.6 }); s.position.z = dz; camG.add(s); });
  { const cb = X.box(0.08, 0.1, 1.2, "#64748b", { m: 0.6 }); cb.position.y = 2.1; camG.add(cb); const body = X.rbox(0.36, 0.3, 0.44, 0.04, "#0f172a", { r: 0.4 }); body.position.y = 1.78; camG.add(body);
    const lens = X.cyl(0.11, 0.11, 0.14, "#1e293b", { m: 0.5, seg: 18 }); lens.position.y = 1.66; camG.add(lens); const gl = X.cyl(0.08, 0.08, 0.01, "#60a5fa", { e: "#3b82f6", ei: 0.8 }); gl.position.y = 1.655; camG.add(gl);
    const cone = new T.Mesh(new T.ConeGeometry(0.42, 0.95, 24, 1, true), new T.MeshBasicMaterial({ color: X.col("#60a5fa"), transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide })); cone.position.y = 1.18; camG.add(cone); }
  X.tag(camG, "Камер — дамжуулга дээрх эд зүйлийг ангилна");
  const lbC = X.label("", [CAMX, 2.55, BZ], { cls: "big" });
  const mOk = X.mat("#22c55e", { r: 0.4, e: "#16a34a", ei: 0.35 }), mBad = X.mat("#ef4444", { r: 0.4, e: "#b91c1c", ei: 0.35 }), mIdle = X.mat("#e2e8f0", { r: 0.5 });
  const items = [0, 1, 2, 3].map((i) => { const g = new T.Group(); const b = X.rbox(0.62, 0.1, 0.36, 0.03, "#334155", { r: 0.5 }); g.add(b);
    const card = X.box(0.6, 0.6, 0.05, mIdle); card.position.set(0, 0.1, 0); g.add(card); const cv = canvas(TP, TP), t = ctex(cv, { nearest: true });
    const im = new T.Mesh(new T.PlaneGeometry(0.5, 0.5), new T.MeshBasicMaterial({ map: t, toneMapped: false })); im.position.set(0, 0.4, 0.03); g.add(im); X.add(g, BX + 0.2 + i * 1.32, BY, BZ);
    X.tag(g, "Шалгах эд зүйл (тестийн зураг)"); return { g, card, cv, t, x: BX + 0.2 + i * 1.32, y: 0, img: null, done: false }; });
  const opts = () => ({ noise: p.noise, bias: false });
  function newItem(it) { const r = rng(seed * 7 + (tally.n + 1) * 131 + Math.floor(Math.random() * 1e6)), C = +p.cls, k = Math.floor(r() * C); it.y = k; it.img = doodle(IMGC.getContext("2d"), k, r, opts()); const c = it.cv.getContext("2d"); imgPaint(c, it.img, TP, 0, 0); it.t.needsUpdate = true; it.card.material = mIdle; it.done = false; }
  function regen() {
    dirty = false; const C = +p.cls; tr = imgSet(C, p.n, { noise: p.noise, bias: !!p.bias }, seed, p.imb / 100); te = imgSet(C, 25, { noise: p.noise, bias: false }, seed + 999, 0);
    model = null; training = false; losses = []; accs = []; trainRes = null; testRes = null; ep = 0;
    // хана: анги бүрээс тэнцүү
    const byC = Array.from({ length: C }, () => []); tr.Y.forEach((y, i) => byC[y].push(i)); const pick = []; for (let j = 0; pick.length < NT && j < 200; j++) for (let k = 0; k < C && pick.length < NT; k++) if (byC[k][j] != null) pick.push(byC[k][j]);
    atx.fillStyle = "#0b1020"; atx.fillRect(0, 0, atl.width, atl.height);
    tiles.forEach((t, i) => { const q = pick[i]; t.im.visible = q != null; t.fr.material = q != null ? X.mat(CLS[tr.Y[q]].c, { r: 0.5 }) : X.mat("#334155", { r: 0.5 }); if (q != null) imgPaint(atx, tr.X[q], TP, (i % COLS) * TP, Math.floor(i / COLS) * TP); });
    atT.needsUpdate = true; items.forEach(newItem); setL(lbW, `Сургалтын өгөгдөл: ${tr.X.length} зураг · ${C} анги${p.bias ? " · хэвийсэн!" : ""}`); scrD = true;
  }
  function startTrain() { if (dirty) regen(); model = mlNew(p.model, tr.C, seed + 5); mdlKind = p.model; losses = []; accs = []; ep = 0; testRes = null;
    if (p.model.startsWith("knn")) { model.data = tr; training = false; trainRes = mlEval(model, tr); } else { training = true; trainRes = null; } scrD = true; }
  const mr = rng(77);
  function stepTrain() { const L0 = mlEpoch(model, tr, MLLR[mdlKind], mr); ep++; losses.push(L0); if (ep % 3 === 0 || ep >= MLEP[mdlKind]) accs.push([ep, mlEval(model, tr).acc]); if (ep >= MLEP[mdlKind]) { training = false; trainRes = mlEval(model, tr); X.step(1); } scrD = true; }
  function finishTrain() { while (training) stepTrain(); }
  function classify(it) { if (!model || training) { setL(lbC, "Загвар сургаагүй байна"); return; } const pr = Array.from(mlProbs(model, it.img)); let b = 0; pr.forEach((v, k) => { if (v > pr[b]) b = k; }); const ok = b === it.y; it.card.material = ok ? mOk : mBad; it.done = true; tally.n++; if (ok) tally.ok++; last = { img: it.img, pr, b, y: it.y };
    setL(lbC, `${CLS[b].n} · ${nf(pr[b] * 100, 0)} % ${ok ? "✓" : "✗ (" + CLS[it.y].n + ")"}`); if (tally.n >= 4) X.step(3); scrD = true; }
  // «Хэмжээний туршилт»: хэмжээ бүрт өгөгдөл үүсгэх → сургах → тест/сургалтын багцаар үнэлэхийг олон кадрт хувааж хийнэ
  // (кадр бүрд ≈ 300 зургийн тооцоо — MLP-ийн 25 эпохыг нэг кадрт бодож дэлгэц гацаахгүй)
  function sweepStep() {
    const S = sweep, kind = S.kind, knn = kind.startsWith("knn");
    if (!S.gen) { S.n = S.ns[S.i]; S.gen = imgGen(+p.cls, S.n, { noise: p.noise, bias: !!p.bias }, seed + S.n, p.imb / 100); S.m = null; S.ev = null; }
    if (!S.m) { if (!S.gen.step(90)) return; S.m = mlNew(kind, S.gen.D.C, seed + 5); S.r = rng(seed + 8); S.e = 0; S.E = knn ? 0 : Math.round(MLEP[kind] * 0.7); if (knn) S.m.data = S.gen.D; return; }
    const D = S.gen.D;
    if (S.e < S.E) { let bud = 320; do { mlEpoch(S.m, D, MLLR[kind], S.r); S.e++; bud -= D.X.length; } while (S.e < S.E && bud >= D.X.length); return; }
    if (!S.ev) S.ev = { set: te, j: 0, ok: 0, acc: [] };
    const E = S.ev, per = knn ? Math.max(4, Math.floor(9000 / D.X.length)) : 160; // kNN: нэг зураг = бүх жишээтэй зай
    for (let q = 0; q < per && E.j < E.set.X.length; q++, E.j++) { const pr = mlProbs(S.m, E.set.X[E.j]); let b = 0; for (let c = 1; c < pr.length; c++) if (pr[c] > pr[b]) b = c; if (b === E.set.Y[E.j]) E.ok++; }
    if (E.j < E.set.X.length) return;
    E.acc.push(E.ok / E.set.X.length); if (E.set === te) { E.set = D; E.j = 0; E.ok = 0; return; }
    X.plot(0, S.n, +(E.acc[0] * 100).toFixed(1)); X.plot(1, S.n, +(E.acc[1] * 100).toFixed(1)); S.i++; S.gen = null;
    if (S.i >= S.ns.length) { sweep = null; X.step(4); X.result(`Хэмжээний туршилт (${MLN[kind]}): жишээ нэмэх тусам <b>тестийн нарийвчлал</b> өсөж, сургалтынхтай ойртоно — цөөн жишээгээр сурсан загвар шинэ зургийг ерөнхийлж чаддаггүй (хэт тохируулга).`); }
  }
  function screen() {
    scrD = false; const c = mon.ctx, W = mon.W, H = mon.H, C = +p.cls;
    chrome(c, W, H, "Зураг ангилагч — " + MLN[p.model], training ? `эпох ${ep}/${MLEP[mdlKind]}` : model ? "сургагдсан" : "сургаагүй");
    pnl(c, 12, 44, 322, 300, "Өгөгдөл", `сургалт ${tr ? tr.X.length : 0} · тест ${te ? te.X.length : 0}`);
    if (tr) for (let k = 0; k < C; k++) { const y = 84 + k * 62, n = tr.Y.filter((v) => v === k).length, i0 = tr.Y.indexOf(k); if (i0 >= 0) imgPaint(c, tr.X[i0], 44, 24, y - 6);
      tx(c, CLS[k].n, 78, y + 2, { s: 15, w: 700, c: CLS[k].c }); hbar(c, 78, y + 16, 200, 10, n / Math.max(1, p.n), CLS[k].c); tx(c, String(n), 318, y + 4, { s: 14, a: "right", m: true }); }
    tx(c, `шуугиан ${p.noise} · тэнцвэргүй ${p.imb} %${p.bias ? " · хэвийсэн" : ""}`, 24, 330, { s: 12.5, c: "#94a3b8" });
    pnl(c, 344, 44, 336, 300, "Сургалт: алдагдал (loss)", trainRes ? `сургалт ${nf(trainRes.acc * 100, 1)} %` : "");
    if (p.model.startsWith("knn")) wrap(c, "k-NN сургалт шаардахгүй: бүх жишээг санах ойд хадгалж, шинэ зургийг хамгийн ойр k жишээний олонхын саналаар ангилна. Таамаглах үед бүх зай d = √Σ(x−t)²-г боддог тул удаан.", 360, 96, 304, 22, { s: 14, c: "#cbd5e1" });
    else { const gx = 384, gy = 74, gw = 280, gh = 232, mx = Math.max(1.4, ...losses); c.strokeStyle = "#334155"; c.lineWidth = 1; c.strokeRect(gx, gy, gw, gh);
      for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(gx, gy + gh * i / 4); c.lineTo(gx + gw, gy + gh * i / 4); c.stroke(); }
      tx(c, nf(mx, 1), gx - 4, gy + 6, { s: 11, a: "right", c: "#94a3b8" }); tx(c, "0", gx - 4, gy + gh, { s: 11, a: "right", c: "#94a3b8" }); tx(c, "эпох", gx + gw, gy + gh + 14, { s: 11, a: "right", c: "#94a3b8" });
      const E = MLEP[p.model] || 30;
      if (losses.length) { c.strokeStyle = "#f87171"; c.lineWidth = 2.5; c.beginPath(); losses.forEach((L0, i) => { const x = gx + gw * (i + 1) / E, y = gy + gh * (1 - L0 / mx); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); }
      if (accs.length) { c.strokeStyle = "#4ade80"; c.setLineDash([5, 4]); c.lineWidth = 2; c.beginPath(); accs.forEach(([e, a], i) => { const x = gx + gw * e / E, y = gy + gh * (1 - a); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); c.setLineDash([]); }
      tx(c, "— алдагдал L", gx + 6, gy + 14, { s: 12, c: "#f87171" }); tx(c, "- - нарийвчлал", gx + 6, gy + 30, { s: 12, c: "#4ade80" });
      if (!losses.length) tx(c, "«Сургах» товчийг дарна уу", gx + gw / 2, gy + gh / 2, { s: 14, a: "center", c: "#64748b" }); }
    pnl(c, 690, 44, 322, 300, "Төөрөгдлийн матриц (тест)", testRes ? `нарийвчлал ${nf(testRes.acc * 100, 1)} %` : "");
    if (testRes) { const n = C, cs = Math.min(56, 230 / n), x0 = 690 + 322 - 20 - cs * n, y0 = 96; let mxv = 1; testRes.cm.forEach((r) => r.forEach((v) => (mxv = Math.max(mxv, v))));
      for (let i = 0; i < n; i++) { tx(c, CLS[i].n.slice(0, 5), x0 - 6, y0 + cs * (i + 0.5), { s: 12, a: "right", c: CLS[i].c }); for (let j = 0; j < n; j++) { const v = testRes.cm[i][j]; c.fillStyle = i === j ? `rgba(34,197,94,${0.15 + 0.85 * v / mxv})` : `rgba(239,68,68,${v ? 0.2 + 0.8 * v / mxv : 0.06})`; c.fillRect(x0 + j * cs + 1, y0 + i * cs + 1, cs - 2, cs - 2); tx(c, String(v), x0 + (j + 0.5) * cs, y0 + (i + 0.5) * cs, { s: 15, w: 800, a: "center", c: "#fff" }); } }
      tx(c, "мөр — жинхэнэ, багана — таамаг", 706, y0 + cs * n + 22, { s: 12, c: "#94a3b8" }); }
    else tx(c, "«Шалгах» — тестийн 25×анги зураг", 851, 190, { s: 14, a: "center", c: "#64748b" });
    pnl(c, 12, 354, 1000, H - 366, "Камер — тууз дээрх эд зүйл", `зөв ${tally.ok}/${tally.n}`);
    if (last) { imgPaint(c, last.img, 160, 28, 392); c.strokeStyle = last.b === last.y ? "#22c55e" : "#ef4444"; c.lineWidth = 4; c.strokeRect(26, 390, 164, 164);
      last.pr.forEach((v, k) => { const y = 404 + k * 38; tx(c, CLS[k].n, 212, y, { s: 15, w: 700, c: CLS[k].c }); hbar(c, 330, y - 7, 300, 14, v, k === last.b ? "#22c55e" : "#475569"); tx(c, nf(v * 100, 1) + " %", 700, y, { s: 15, a: "right", m: true }); });
      tx(c, `Таамаг: ${CLS[last.b].n} (жинхэнэ: ${CLS[last.y].n})`, 212, 404 + C * 38 + 8, { s: 15, w: 800, c: last.b === last.y ? "#86efac" : "#fca5a5" }); }
    else tx(c, "Тууз ажиллаж, загвар сургагдсан үед камер ангилна", 512, 470, { s: 15, a: "center", c: "#64748b" });
    if (testRes) { tx(c, "Анги", 760, 392, { s: 13, c: "#94a3b8" }); tx(c, "Precision", 900, 392, { s: 13, a: "right", c: "#94a3b8" }); tx(c, "Recall", 995, 392, { s: 13, a: "right", c: "#94a3b8" });
      for (let k = 0; k < C; k++) { const y = 418 + k * 28; tx(c, CLS[k].n, 760, y, { s: 14, w: 700, c: CLS[k].c }); tx(c, nf(testRes.prec[k] * 100, 0) + " %", 900, y, { s: 14, a: "right", m: true }); tx(c, nf(testRes.rec[k] * 100, 0) + " %", 995, y, { s: 14, a: "right", m: true }); } }
    mon.refresh();
  }
  const I = {
    title: "Зураг ангилагч — машин сургалт",
    goal: "Гараар зурсан мэт жижиг зургуудыг (тойрог, дөрвөлжин, гурвалжин, загалмай) <b>шошготой жишээгээр сургаж</b>, шинэ зургаар шалгах; k-NN, softmax регресс, нейрон сүлжээг харьцуулж, <b>сургалтын өгөгдлийн хэмжээ, шуугиан, тэнцвэргүй ба хэвийсэн</b> өгөгдөл нарийвчлалд хэрхэн нөлөөлөхийг судлах.",
    kit: ["Компьютер, монитор (JS дээр ажиллах ангилагч)", "16×16 пикселийн зургийн багц (санамсаргүй хэлбэлзэл, эргэлт, шуугиантай)", "Туузан дамжуулга, ангилах камер", "k-NN, Softmax регресс, MLP (256–24–C) загвар"],
    theory: "<b>Хяналттай сургалт</b>: шошготой жишээнүүдээс (x, y) функц f(x) ≈ y-г сурна. Зураг нь 16×16 = 256 пикселийн тоон вектор x ∈ [0, 1]<sup>256</sup>.<br><b>k хамгийн ойр хөрш (k-NN)</b>: шинэ зургаас бүх сургалтын жишээ хүртэлх Евклидийн зай d = √Σ(xᵢ − tᵢ)²-ыг бодож, хамгийн ойр k жишээний олонхын саналаар ангилна.<br><b>Softmax регресс</b>: z<sub>k</sub> = w<sub>k</sub>·x + b<sub>k</sub>, P(k|x) = e<sup>z<sub>k</sub></sup> / Σe<sup>z<sub>j</sub></sup>. <b>Алдагдал</b> (cross-entropy) L = −ln P(y|x); градиент буулт: w<sub>k</sub> ← w<sub>k</sub> − η·(P<sub>k</sub> − [k = y])·x.<br><b>Нейрон сүлжээ (MLP)</b>: 256 → 24 далд нейрон (ReLU) → C анги; алдааг буцаан тархаах (backpropagation) аргаар жинг шинэчилнэ. Нэг <b>эпох</b> = бүх жишээг нэг удаа үзэх.<br><b>Үнэлгээ</b> сургалтад ороогүй <b>тестийн</b> зургаар: нарийвчлал = зөв/нийт; төөрөгдлийн матриц (мөр — жинхэнэ, багана — таамаг); precision = TP/(TP+FP), recall = TP/(TP+FN).<br><b>Өгөгдлийн нөлөө</b>: жишээ цөөн бол загвар ерөнхийлж чадахгүй (хэт тохируулга); <b>тэнцвэргүй</b> өгөгдөл цөөн ангийг «мартуулна»; <b>хэвийсэн</b> өгөгдөл (бүх тойрог зүүн дээд буланд) загварт хэлбэр биш байрлалыг сургаж, бодит нөхцөлд уначихна.",
    safety: "Хиймэл оюуны шийдвэрийг хүний хяналтгүйгээр чухал асуудалд (эрүүл мэнд, шүүх, ажилд авах) ашиглахгүй. Хүний зураг ашиглахдаа заавал зөвшөөрөл авч, нэргүйжүүлнэ. Дэлгэцийн өмнө 40 минут тутам нүдээ амраана.",
    steps: ["Өгөгдөл үүсгэж, 3D хананаас анги бүрийн зургийн хэлбэлзлийг ажигла.", "«Сургах» — алдагдлын муруй буурч, сургалтын нарийвчлал өсөхийг монитороос ажигла.", "«Шалгах» — шинэ (тестийн) зургууд дээрх нарийвчлал, төөрөгдлийн матрицыг унш.", "Туузыг ажиллуулж, камер эд зүйлсийг итгэлийн хувьтай ангилахыг ажигла.", "«Хэмжээний туршилт» — нарийвчлал анги тутмын жишээний тооноос хэрхэн хамаарахыг графикаар ав.", "Тэнцвэргүй эсвэл хэвийсэн өгөгдлөөр сургаж тест яагаад муудахыг тайлбарла; «Бүртгэх»."],
    params: [
      { k: "model", n: "Загвар", opts: Object.keys(MLN).map((k) => [k, MLN[k]]), v: "mlp" },
      { k: "cls", n: "Ангийн тоо", opts: [[2, "2 — тойрог, дөрвөлжин"], [3, "3 — + гурвалжин"], [4, "4 — + загалмай"]], v: 3 },
      { k: "n", n: "Жишээ / анги", u: "ш", min: 5, max: 100, step: 5, v: 30 },
      { k: "noise", n: "Шуугиан σ", u: "", min: 0, max: 0.6, step: 0.05, v: 0.15 },
      { k: "imb", n: "Сүүлийн ангийн дутагдал", u: "%", min: 0, max: 90, step: 10, v: 0 },
      { k: "bias", n: "Хэвийсэн сургалтын өгөгдөл (анги бүр өөр буланд)", bool: true, v: false },
    ],
    actions: [{ k: "train", n: "Сургах", icon: "play", pri: true }, { k: "test", n: "Шалгах", icon: "check" }, { k: "gen", n: "Шинэ өгөгдөл", icon: "shuffle" }, { k: "belt", n: "Тууз зогсоох", icon: "stop" }, { k: "sweep", n: "Хэмжээний туршилт", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Сургалтын жишээ / анги", y: "Нарийвчлал, %", type: "both", yr: [0, 100], xr: [0, 100], series: [{ n: "Тест", c: "#e11d48" }, { n: "Сургалт", c: "#2563eb" }, { n: "Бүртгэсэн", c: "#16a34a" }] },
    cols: ["Загвар", "Анги", "Жишээ/анги", "Шуугиан", "Дутагдал, %", "Хэвийсэн", "Сургалт, %", "Тест, %"],
    view: { pos: [-0.6, 5.8, 14.8], target: [-0.4, 2.0, 0] },
    reset() { seed = 101; recs = []; tally = { n: 0, ok: 0 }; last = null; sweep = null; beltOn = true; X.act("belt", { n: "Тууз зогсоох", icon: "stop" }); X.plotClear(); X.clearRows(); X.result(null); regen(); setL(lbC, "Загвар сургаагүй байна"); },
    onParam(k) { if (k === "model") { model = null; training = false; losses = []; accs = []; trainRes = null; testRes = null; scrD = true; return; } dirty = true; sweep = null; },
    onAction(k) {
      if (k === "gen") { seed = 100 + Math.floor(Math.random() * 1e5); regen(); X.step(0); return; }
      if (k === "belt") { beltOn = !beltOn; X.act("belt", beltOn ? { n: "Тууз зогсоох", icon: "stop" } : { n: "Тууз ажиллуулах", icon: "play" }); return; }
      if (k === "train") { startTrain(); X.step(0); return; }
      if (k === "test") { if (dirty) regen(); if (!model) startTrain(); finishTrain(); testRes = mlEval(model, te); X.step(2); scrD = true;
        const worst = testRes.rec.indexOf(Math.min(...testRes.rec));
        X.result(`<b>${MLN[p.model]}</b>: сургалтын нарийвчлал ${nf(trainRes.acc * 100, 1)} %, <b>тестийн ${nf(testRes.acc * 100, 1)} %</b> (${te.X.length} шинэ зураг). Хамгийн их андуурсан анги — ${CLS[worst].n} (recall ${nf(testRes.rec[worst] * 100, 0)} %). ${p.bias ? "Хэвийсэн өгөгдлөөр сургасан тул загвар хэлбэр биш <b>байрлалыг</b> сурч, төвд зурсан тестийн зургийг танихгүй байна." : p.imb >= 50 ? `${CLS[+p.cls - 1].n} анги цөөн тул загвар түүнийг бусдаар андуурна.` : trainRes.acc - testRes.acc > 0.15 ? "Сургалт ба тестийн зөрүү их — хэт тохируулга: жишээгээ нэмнэ үү." : "Загвар шинэ зургийг сайн ерөнхийлж байна."}`); return; }
      if (k === "sweep") { if (dirty) regen(); sweep = { i: 0, ns: [5, 10, 20, 40, 70, 100], kind: p.model, gen: null }; X.plotSet(0, []); X.plotSet(1, []); return; }
      if (k === "rec") { if (!testRes) { X.note("Эхлээд «Шалгах» товчоор тестлэнэ үү", true); return; }
        X.row([MLN[p.model].split(" (")[0].slice(0, 16), +p.cls, p.n, p.noise, p.imb, p.bias ? "тийм" : "үгүй", +(trainRes.acc * 100).toFixed(1), +(testRes.acc * 100).toFixed(1)]); recs.push([p.n, +(testRes.acc * 100).toFixed(1)]); X.plotSet(2, recs.slice().sort((a, b) => a[0] - b[0])); if (p.bias || p.imb >= 50) X.step(5); }
    },
    tick(dt) {
      if (dirty) regen();
      if (training) stepTrain();
      if (sweep) sweepStep();
      if (beltOn) { btex.offset.x -= dt * 0.6 / 0.55; for (const it of items) { const x0 = it.x; it.x += dt * 0.6; if (x0 < CAMX && it.x >= CAMX) classify(it); if (it.x > BXE - 0.2) { it.x -= 4 * 1.32; newItem(it); } it.g.position.x = it.x; } }
      if (scrD) screen();
    },
    read() { return [["Загвар", MLN[p.model]], ["Сургалтын зураг", tr ? String(tr.X.length) : "—"], ["Эпох", training ? `${ep}/${MLEP[mdlKind]}` : model && !p.model.startsWith("knn") ? String(ep) : "—"], ["Алдагдал L", losses.length ? nf(losses[losses.length - 1], 3) : "—"], ["Сургалтын нарийвчлал", trainRes ? nf(trainRes.acc * 100, 1) : "—", "%"], ["Тестийн нарийвчлал", testRes ? nf(testRes.acc * 100, 1) : "—", "%"], ["Камер: зөв", `${tally.ok} / ${tally.n}`]]; },
    busy: () => training || !!sweep,
    snap: () => ({ seed, belt: beltOn }),
    load(s) { if (!s) return; if (s.seed && s.seed !== seed) { seed = s.seed; regen(); } if (s.belt != null && !!s.belt !== beltOn) { beltOn = !!s.belt; X.act("belt", beltOn ? { n: "Тууз зогсоох", icon: "stop" } : { n: "Тууз ажиллуулах", icon: "play" }); } },
  };
  return I;
};

/* ======================= text — текст ангилагч (Наив Байес) ======================= */
const TX_POS = ["Хоол нь маш амттай, үйлчилгээ сайхан байлаа", "Утасны батарей удаан барьдаг, их сэтгэл хангалуун байна", "Кино үнэхээр гоё, жүжигчид гайхалтай тоглосон", "Хүргэлт хурдан ирсэн, баярлалаа", "Зочид буудлын өрөө цэвэрхэн, тухтай байсан",
  "Ном маш сонирхолтой, нэг амьсгаагаар уншлаа", "Аппликейшн хэрэглэхэд хялбар, хурдан ажилладаг", "Үнэ хямд атлаа чанар сайтай бүтээгдэхүүн", "Ажилтнууд эелдэг, найрсаг хандсан", "Дахин ирнэ, бүх зүйл таалагдлаа",
  "Камер нь тод зураг авдаг, гоё утас", "Багш маш сайн тайлбарладаг, хичээл ойлгомжтой", "Захиалга яг цагтаа ирсэн, савлагаа бүрэн бүтэн", "Амттай кофе, тухтай орчин", "Энэ дэлгүүрийг найзууддаа санал болгоно",
  "Чанартай материал, удаан эдэлгээтэй", "Тоглолт гайхалтай байсан, сэтгэл хөдөлсөн", "Үйлчилгээ шуурхай, асуудлыг хурдан шийдсэн", "Өнгө загвар нь их гоё, таалагдсан", "Хүүхдүүд маш их баярласан, сайхан амралт боллоо",
  "Дэлгэц тод, дуу чимээ цэвэр", "Хямдралтай үнээр сайн бараа авлаа", "Тогооч мундаг, хоол бүр амттай", "Сайн чанартай, үнэдээ тохирсон", "Маш ая тухтай гутал, өдөржин өмсөөд ч өвдөхгүй",
  "Програм шинэчлэгдсэний дараа илүү хурдан болсон", "Ресторан цэвэрхэн, үйлчлэгч нар инээмсэглэлтэй", "Сургалт их үр дүнтэй, олон зүйл сурлаа", "Хүргэгч эелдэг, бараа бүрэн бүтэн ирлээ", "Гоё дизайнтай, хөнгөн, авч явахад амар",
  "Үнэхээр сэтгэл хангалуун байна, баярлалаа", "Шинэхэн жимс, амт нь гайхалтай", "Зураг авалт, хөгжим нь гоё кино", "Байршил тохиромжтой, өрөөнөөс харагдах байдал сайхан", "Хэрэглэгчийн үйлчилгээ маш сайн ажилладаг",
  "Хурдан цэнэглэгддэг, батарей сайн", "Найрсаг уур амьсгалтай, дахин ирэх болно", "Энэ номыг уншаад их зүйл ойлголоо", "Чанар нь хүлээж байснаас ч илүү сайн", "Хоолны порц том, үнэ боломжийн",
  "Тоглоом их сонирхолтой, хүүхэд маань дуртай", "Цаг баримталдаг, найдвартай компани", "Үнэ нь муу биш, чанар сайн", "Хүлээлгэсэн нь удаан биш, шуурхай үйлчиллээ", "Гайхалтай сайхан үдэш боллоо, баярлалаа"];
const TX_NEG = ["Хоол нь хүйтэн, амтгүй байсан", "Утас хоёр долоо хоногийн дараа эвдэрсэн", "Кино уйтгартай, цаг дэмий үрлээ", "Хүргэлт маш удаан, гурван өдөр хоцорсон", "Өрөө бохир, ор дэр нь муухай үнэртэй",
  "Ном сонирхолгүй, дуусгаж чадсангүй", "Апп байнга гацдаг, ашиглахад төвөгтэй", "Үнэтэй атлаа чанар муутай", "Ажилтнууд бүдүүлэг, огт тоосонгүй", "Дахиж хэзээ ч ирэхгүй, их сэтгэл дундуур байна",
  "Камер нь бүдэг зураг авдаг, муу утас", "Багш тайлбарлахдаа муу, юу ч ойлгосонгүй", "Захиалга буруу ирсэн, савлагаа нь урагдсан", "Кофе гашуун, үйлчилгээ удаан", "Энэ дэлгүүрээс худалдан авахыг зөвлөхгүй",
  "Материал нимгэн, хурдан урагдсан", "Тоглолт хоцорч эхэлсэн, дуу чимээ муу байсан", "Үйлчилгээ удаан, асуудлыг огт шийдээгүй", "Өнгө нь зурагтайгаа огт адилгүй, хуурамч", "Хүүхдүүд уйдсан, муу амралт боллоо",
  "Дэлгэц хурдан гэмтсэн, дуу нь шажигнадаг", "Хямдралтай гэсэн ч чанар нь аймшигтай", "Хоол давстай, тогооч муу", "Үнэдээ тохирохгүй, мөнгө дэмий", "Гутал хатуу, хөл өвдөөд байна",
  "Шинэчлэлтийн дараа програм удаан болсон", "Ресторан бохир, үйлчлэгч нар ааш муутай", "Сургалт үр дүнгүй, мөнгө, цаг үрсэн", "Хүргэгч бүдүүлэг, бараа эвдэрсэн ирсэн", "Хүнд, эвгүй, авч явахад төвөгтэй",
  "Маш их сэтгэл дундуур байна, буцаамаар байна", "Жимс ялзарсан, амт нь муу", "Үйл явдал нь утгагүй, муу кино", "Байршил муу, өрөөнөөс хогийн цэг харагдана", "Хэрэглэгчийн үйлчилгээ утсаа авдаггүй",
  "Удаан цэнэглэгддэг, батарей муу", "Чимээ шуугиантай, тайван амарч чадсангүй", "Номын орчуулга маш муу, ойлгомжгүй", "Чанар нь хүлээж байснаас хамаагүй муу", "Порц жижиг, үнэ хэт өндөр",
  "Тоглоом хурдан эвдэрсэн, хүүхэд маань уйлсан", "Цаг баримтлахгүй, найдваргүй компани", "Хоол нь тийм ч амттай биш байсан", "Үйлчилгээ сайн биш, удаан", "Кино гоё биш, уйтгартай", "Чанар нь сайн биш, хурдан эвдэрсэн", "Ажилтнууд эелдэг биш, хүлээлгэсэн"];
const TX_TEST = [["Хоол нь амттай, үйлчилгээ хурдан байлаа", 1, "энгийн"], ["Батарей удаан цэнэглэгддэг, дэлгэц бүдэг", 0, "энгийн"], ["Кино тийм ч гоё биш байсан", 0, "үгүйсгэл"], ["Ямар гоё юм бэ, хоёр цаг хүлээлгэсэн", 0, "ёжлол"],
  ["Үнэ хямд биш ч чанар нь гайхалтай", 1, "холимог"], ["Сайхан амралт боллоо, дахин ирнэ", 1, "энгийн"], ["Бараа эвдэрсэн ирсэн, мөнгөө буцааж авлаа", 0, "энгийн"], ["Энэ бол хамгийн шилдэг ресторан", 1, "шинэ үг"], ["Зургийн чанар сайн биш", 0, "үгүйсгэл"], ["Багш эелдэг, тайлбар нь ойлгомжтой", 1, "энгийн"]];
const STOPW = new Set(["ба", "болон", "нь", "энэ", "тэр", "бол", "юм", "байна", "байсан", "байлаа", "би", "бид", "маань", "ч", "л", "гэж", "гэсэн", "дээр", "бас", "тэгээд", "вэ", "бэ", "уу", "үү", "юу", "тул", "шиг", "мөн", "их", "маш", "тийм", "боллоо", "зүйл", "нэг", "дараа", "атлаа", "ямар", "хамгийн", "яг"]);
const NEGW = new Set(["биш", "үгүй"]);
function txTok(s, o) {
  let t = s.toLowerCase().replace(/[.,!?;:«»"()–—-]/g, " ").split(/\s+/).filter(Boolean);
  if (o.neg) { const out = []; for (let i = 0; i < t.length; i++) { if (NEGW.has(t[i + 1]) && !NEGW.has(t[i])) { out.push(t[i] + "_биш"); i++; } else out.push(t[i]); } t = out; }
  if (o.stop) t = t.filter((w) => !STOPW.has(w));
  return t;
}
function nbTrain(docs, a) { const cnt = [new Map(), new Map()], tot = [0, 0], nd = [0, 0], V = new Set(); for (const [t, y] of docs) { nd[y]++; for (const w of t) { cnt[y].set(w, (cnt[y].get(w) || 0) + 1); tot[y]++; V.add(w); } } return { cnt, tot, nd, V, a, N: docs.length }; }
const nbLp = (m, w, y) => Math.log(((m.cnt[y].get(w) || 0) + m.a) / (m.tot[y] + m.a * m.V.size));
function nbScore(m, t) { const prior = Math.log(m.nd[1] / m.nd[0]); let lo = prior; const ev = []; for (const w of t) { if (!m.V.has(w)) { ev.push([w, null]); continue; } const d = nbLp(m, w, 1) - nbLp(m, w, 0); lo += d; ev.push([w, d]); } return { P: 1 / (1 + Math.exp(-lo)), lo, prior, ev }; }
AI.text = (X) => {
  const p = X.p, BXc = -1.8, BWd = 8.4, Y0 = 2.6, SC = 0.42, ZB = -2.2, NB = 13;
  const TEST = [], POOL = []; TX_POS.forEach((s, i) => (i % 5 === 2 ? TEST : POOL).push([s, 1])); TX_NEG.forEach((s, i) => (i % 5 === 2 ? TEST : POOL).push([s, 0]));
  let seed = 7, model = null, train = [], res = null, ev = null, recs = [], scrD = true, tgt = new Float64Array(NB), curH = new Float64Array(NB), lOff = new Float64Array(NB), gP = 0.5, gCur = 0.5, swept = false, sweepA = null;
  /* ---- нотолгооны самбар ---- */
  const bd = new T.Group(); X.add(bd, BXc, 0, ZB);
  { const b = X.rbox(BWd, 3.7, 0.14, 0.06, "#0b1222", { r: 0.6 }); b.position.y = 0.75; bd.add(b); }
  [-BWd / 2 + 0.6, BWd / 2 - 0.6].forEach((x) => { const l = X.box(0.14, 0.77, 0.6, "#334155", { m: 0.4 }); l.position.set(x, 0, 0); bd.add(l); });
  const grid = cplane(BWd - 0.2, 3.5, 1024, {}); { const c = grid.ctx, W = grid.W, H = grid.H, k = H / 3.5, y0 = H - (Y0 - 0.85) * k;
    c.fillStyle = "#0b1222"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(148,163,184,.18)"; c.lineWidth = 1.5;
    for (let v = -3; v <= 3; v++) { const y = y0 - v * SC * k; c.beginPath(); c.moveTo(70, y); c.lineTo(W - 10, y); c.stroke(); if (v) tx(c, (v > 0 ? "+" : "−") + Math.abs(v), 58, y, { s: 20, a: "right", c: "#94a3b8", m: true }); }
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 3; c.beginPath(); c.moveTo(70, y0); c.lineTo(W - 10, y0); c.stroke(); tx(c, "0", 58, y0, { s: 20, a: "right", c: "#e2e8f0", m: true });
    tx(c, "▲ эерэг нотолгоо   ln P(w|+)/P(w|−)", 84, 26, { s: 22, w: 800, c: "#4ade80" }); tx(c, "▼ сөрөг нотолгоо", 84, H - 22, { s: 22, w: 800, c: "#f87171" }); grid.refresh(); }
  grid.mesh.position.set(0, 0.85 + 1.75, 0.075); bd.add(grid.mesh);
  X.tag(bd, "Үгийн нотолгооны самбар — багана бүр нэг үгийн лог-харьцаа");
  const mG = X.mat("#22c55e", { r: 0.4, e: "#15803d", ei: 0.3 }), mR = X.mat("#ef4444", { r: 0.4, e: "#b91c1c", ei: 0.3 }), mN = X.mat("#64748b", { r: 0.5 }), mP = X.mat("#60a5fa", { r: 0.4, e: "#1d4ed8", ei: 0.3 });
  const bars = [], blb = [];
  for (let i = 0; i < NB; i++) { const b = X.box(1, 1, 1, mN); b.scale.set(0.36, 0.001, 0.3); b.visible = false; bd.add(b); bars.push(b); const l = X.label("", [0, 0, 0]); l.show(false); blb.push(l); }
  const lbS = X.label("", [BXc, 4.85, ZB], { cls: "big" });
  /* ---- магадлалын хэмжүүр ---- */
  const gG = new T.Group(); X.add(gG, 3.35, 0, -1.7);
  gG.add(X.rbox(1.0, 0.16, 1.0, 0.05, "#1f2937", { r: 0.5 }));
  const tube = X.cyl(0.34, 0.34, 3.0, X.glass(), { seg: 32, open: true }); tube.position.y = 0.16; tube.renderOrder = 2; gG.add(tube);
  const cap = X.cyl(0.38, 0.38, 0.08, "#334155", { seg: 28 }); cap.position.y = 3.16; gG.add(cap);
  const fill = X.cyl(0.29, 0.29, 1, mG, { seg: 28 }); fill.position.y = 0.17; gG.add(fill);
  const mid = X.box(0.82, 0.02, 0.02, "#fbbf24"); mid.position.set(0, 0.17 + 1.45, 0.34); gG.add(mid);
  X.tag(gG, "P(эерэг) хэмжүүр — 0.5 дээрх шар зураас нь шийдвэрийн хил");
  const lbG = X.label("", [3.35, 3.65, -1.7], { cls: "big" });
  /* ---- монитор ---- */
  const mon = X.monitor({ w: 3.9, h: 2.45 }); X.add(mon.g, 4.8, 0, 0.1, -0.55); X.tag(mon.g, "Ангилагчийн дэлгэц — токен, хамгийн хүчтэй үгс, үнэлгээ");
  { const st = new T.Group(); X.add(st, -5.6, 0, 1.6, 0.3); for (let i = 0; i < 6; i++) { const s = X.box(0.9, 0.012, 0.6, i % 2 ? "#f8fafc" : "#e2e8f0", { r: 0.8 }); s.position.set((Math.random() - 0.5) * 0.06, i * 0.014, 0); s.rotation.y = (Math.random() - 0.5) * 0.15; st.add(s); } X.tag(st, `Сэтгэгдлийн карт — ${TX_POS.length + TX_NEG.length} шошготой өгүүлбэр`); }
  const o = () => ({ stop: !!p.stop, neg: !!p.neg });
  function pickTrain(frac, sd) { const r = rng(sd), P = shuffle(POOL.filter((d) => d[1] === 1).slice(), r), N = shuffle(POOL.filter((d) => d[1] === 0).slice(), r); return P.slice(0, Math.max(1, Math.round(P.length * frac))).concat(N.slice(0, Math.max(1, Math.round(N.length * frac)))); }
  function fit() { train = pickTrain(p.tr / 100, seed); const op = o(); model = nbTrain(train.map(([s, y]) => [txTok(s, op), y]), p.a); evalTest(); classify(); curve(); }
  function evalTest(mdl = model) { const op = o(); const cm = [[0, 0], [0, 0]]; for (const [s, y] of TEST) { const r = nbScore(mdl, txTok(s, op)); cm[y][r.P > 0.5 ? 1 : 0]++; } const tp = cm[1][1], fp = cm[0][1], fn = cm[1][0], acc = (cm[0][0] + tp) / TEST.length, pr = tp + fp ? tp / (tp + fp) : 0, rc = tp + fn ? tp / (tp + fn) : 0;
    const e = { cm, acc, pr, rc, f1: pr + rc ? 2 * pr * rc / (pr + rc) : 0 }; if (mdl === model) ev = e; return e; }
  function classify() { const ts = TX_TEST[+p.ts] || TX_TEST[0], t = txTok(ts[0], o()); res = nbScore(model, t); res.y = ts[1]; res.kind = ts[2]; res.s = ts[0];
    const list = [["P(+)/P(−)", res.prior, "prior"]].concat(res.ev.slice(0, NB - 1).map(([w, d]) => [w, d, d == null ? "oov" : ""])), n = list.length, sp = Math.min(0.62, (BWd - 1.4) / n), x0 = -((n - 1) * sp) / 2 + 0.35;
    bars.forEach((b, i) => { const L = list[i]; b.visible = !!L; blb[i].show(!!L); if (!L) { tgt[i] = 0; return; } const v = L[1] == null ? 0 : L[1];
      tgt[i] = clamp(v * SC, -1.6, 1.6); b.material = L[2] === "prior" ? mP : L[2] === "oov" ? mN : v >= 0 ? mG : mR; b.position.x = x0 + i * sp; b.userData.v = v; b.userData.w = L[0]; b.userData.k = L[2];
      setL(blb[i], L[2] === "oov" ? `${L[0]} (?)` : `${L[0]} ${v >= 0 ? "+" : "−"}${nf(Math.abs(v), 2)}`); });
    // шошгыг давхцуулахгүй байрлуулах (шунахай): ижил тэмдэгтэй өмнөх шошготой x-ээр давхцвал тэнхлэгээс 0.36-аар холдуулна
    const placed = []; lOff.fill(0);
    list.forEach((L, i) => { const s = blb[i].el.textContent, w = 0.096 * s.length + 0.17, x = x0 + i * sp, up = tgt[i] >= 0, base = Math.abs(tgt[i]) + (up ? 0.22 : 0.06); let off = 0;
      for (let k = 0; k < 6 && placed.some((q) => q.up === up && Math.abs(q.x - x) < (q.w + w) / 2 && Math.abs(q.y - base - off) < 0.35); k++) off += 0.36;
      lOff[i] = off; placed.push({ x, w, y: base + off, up }); });
    curH.fill(0); gP = res.P; scrD = true;
    setL(lbS, `«${res.s}» → P(эерэг) = ${nf(res.P, 2)}`);
  }
  // сургалтын хэмжээ f %-д 8 санамсаргүй хуваалтын дундаж тестийн нарийвчлал
  function accAt(f) { const op = o(); let a = 0; for (let k = 0; k < 8; k++) { const tr = pickTrain(f / 100, 1000 + k * 17 + f); const m = nbTrain(tr.map(([s, y]) => [txTok(s, op), y]), p.a); a += evalTest(m).acc; } return +(a / 8 * 100).toFixed(1); }
  // «Хэмжээний туршилт» хийгээгүй бол муруй хоосон; хийсний дараа параметр өөрчлөгдөхөд шууд дахин бодно
  function curve() { if (sweepA) { sweepA.f = 10; sweepA.pts = []; X.plotSet(0, []); return; } if (!swept) { X.plotSet(0, []); return; } const pts = []; for (let f = 10; f <= 100; f += 10) pts.push([f, accAt(f)]); X.plotSet(0, pts); }
  function screen() {
    scrD = false; const c = mon.ctx, W = mon.W, H = mon.H;
    chrome(c, W, H, "Наив Байесын текст ангилагч", `α = ${p.a} · |V| = ${model ? model.V.size : 0}`);
    pnl(c, 12, 44, 1000, 168, "Оролт → токен → нотолгоо", res ? `${res.kind} · жинхэнэ: ${res.y ? "эерэг" : "сөрөг"}` : "");
    if (res) { wrap(c, "«" + res.s + "»", 26, 82, 970, 24, { s: 19, w: 700, c: "#f8fafc" }); let x = 26, y = 128;
      for (const [w, d] of res.ev) { const s = d == null ? `${w} ?` : `${w} ${d >= 0 ? "+" : "−"}${nf(Math.abs(d), 2)}`; c.font = `700 15px ${MONO}`; const tw = c.measureText(s).width + 18; if (x + tw > 1000) { x = 26; y += 34; } rr(c, x, y - 13, tw, 26, 7); c.fillStyle = d == null ? "#334155" : d >= 0 ? "rgba(34,197,94,.35)" : "rgba(239,68,68,.35)"; c.fill(); tx(c, s, x + 9, y, { s: 15, w: 700, m: true, c: d == null ? "#94a3b8" : d >= 0 ? "#bbf7d0" : "#fecaca" }); x += tw + 8; }
      tx(c, `Σ = ${res.lo >= 0 ? "+" : "−"}${nf(Math.abs(res.lo), 2)} → P(эерэг) = ${nf(res.P, 3)} → ${res.P > 0.5 ? "ЭЕРЭГ" : "СӨРӨГ"} ${(res.P > 0.5) === !!res.y ? "✓" : "✗"}`, 996, 196, { s: 16, w: 800, a: "right", c: (res.P > 0.5) === !!res.y ? "#86efac" : "#fca5a5" }); }
    pnl(c, 12, 222, 494, H - 234, "Хамгийн хүчтэй үгс (лог-харьцаа)");
    if (model) { const ws = [...model.V].map((w) => [w, nbLp(model, w, 1) - nbLp(model, w, 0)]).sort((a, b) => b[1] - a[1]), top = ws.slice(0, 7), bot = ws.slice(-7).reverse();
      top.forEach(([w, d], i) => { tx(c, w, 28, 262 + i * 30, { s: 15, c: "#bbf7d0" }); hbar(c, 150, 255 + i * 30, 80, 12, d / 3, "#22c55e"); tx(c, "+" + nf(d, 2), 240, 262 + i * 30, { s: 13, m: true, c: "#94a3b8" }); });
      bot.forEach(([w, d], i) => { tx(c, w, 268, 262 + i * 30, { s: 15, c: "#fecaca" }); hbar(c, 390, 255 + i * 30, 80, 12, -d / 3, "#ef4444"); tx(c, "−" + nf(-d, 2), 480, 262 + i * 30, { s: 13, m: true, c: "#94a3b8", a: "right" }); }); }
    pnl(c, 516, 222, 496, H - 234, `Тест (${TEST.length} нуусан өгүүлбэр)`, ev ? `нарийвчлал ${nf(ev.acc * 100, 1)} %` : "");
    if (ev) { const x0 = 650, y0 = 290, cs = 90; tx(c, "таамаг →", x0 + cs, y0 - 22, { s: 13, a: "center", c: "#94a3b8" }); ["сөрөг", "эерэг"].forEach((s, j) => tx(c, s, x0 + (j + 0.5) * cs, y0 - 6, { s: 13, a: "center", c: "#cbd5e1" }));
      for (let i = 0; i < 2; i++) { tx(c, i ? "эерэг" : "сөрөг", x0 - 10, y0 + (i + 0.5) * cs, { s: 13, a: "right", c: "#cbd5e1" }); for (let j = 0; j < 2; j++) { const v = ev.cm[i][j]; rr(c, x0 + j * cs + 3, y0 + i * cs + 3, cs - 6, cs - 6, 8); c.fillStyle = i === j ? `rgba(34,197,94,${0.2 + 0.08 * v})` : `rgba(239,68,68,${0.15 + 0.15 * v})`; c.fill(); tx(c, String(v), x0 + (j + 0.5) * cs, y0 + (i + 0.5) * cs, { s: 26, w: 800, a: "center", c: "#fff" }); } }
      [["Accuracy", ev.acc], ["Precision", ev.pr], ["Recall", ev.rc], ["F1", ev.f1]].forEach(([n, v], i) => { tx(c, n, 858, 300 + i * 34, { s: 15, c: "#cbd5e1" }); tx(c, nf(v * 100, 1) + " %", 1000, 300 + i * 34, { s: 16, w: 800, a: "right", m: true, c: "#fde68a" }); });
      tx(c, `сургалт: ${train.length} өгүүлбэр (${train.filter((d) => d[1]).length}+ / ${train.filter((d) => !d[1]).length}−)`, 532, H - 26, { s: 13, c: "#94a3b8" }); }
    mon.refresh();
  }
  const I = {
    title: "Текст ангилагч — Наив Байес",
    goal: "Монгол хэл дээрх сэтгэгдлийг <b>эерэг / сөрөг</b> гэж ангилах Наив Байесын загварыг сургах: токенжуулалт, үгийн уут, Лапласын жигдрүүлэлт (α), зогсолтын үгийн нөлөөг судалж, үг бүрийн <b>нотолгоо (лог-харьцаа)</b>-г 3D баганаар харах; нуусан өгүүлбэрүүд дээр нарийвчлал, precision, recall-ыг үнэлж, үгүйсгэл, ёжлолын үед загвар яагаад алддагийг тайлбарлах.",
    kit: ["Компьютер, JS дээрх Наив Байесын ангилагч", `${TX_POS.length + TX_NEG.length} монгол сэтгэгдэл (эерэг ${TX_POS.length}, сөрөг ${TX_NEG.length})`, "Зогсолтын үгийн жагсаалт (нь, бол, энэ, маш …)", "3D нотолгооны самбар, P(эерэг) хэмжүүр"],
    theory: "<b>Токенжуулалт</b>: өгүүлбэрийг жижиг үсэгт шилжүүлж, цэг таслалыг хасаад үг (токен) болгон хуваана; <b>зогсолтын үг</b> (нь, бол, энэ, маш …) хасаж болно. <b>Үгийн уут (bag of words)</b>: үгийн дараалал алга болж, зөвхөн давтамж үлдэнэ.<br><b>Байесын теорем</b>: P(c|d) ∝ P(c)·∏ P(wᵢ|c) — үгс хоорондоо хамааралгүй гэж «наив»-аар үзнэ.<br><b>Лапласын жигдрүүлэлт</b>: P(w|c) = (n<sub>w,c</sub> + α) / (N<sub>c</sub> + α·|V|) — нэг ангид гараагүй үгэнд 0 магадлал өгч бүх үржвэрийг тэглэхээс сэргийлнэ.<br><b>Лог-харьцаа</b>: ln[P(+|d)/P(−|d)] = ln[P(+)/P(−)] + Σ ln[P(wᵢ|+)/P(wᵢ|−)] — 3D багана бүр нэг үгийн нотолгоо; эцэст нь P(+) = 1/(1 + e<sup>−Σ</sup>).<br><b>Үнэлгээ</b> (сургалтад ороогүй өгүүлбэр дээр): accuracy, precision = TP/(TP+FP), recall = TP/(TP+FN), F1 = 2PR/(P+R).<br><b>Хязгаар</b>: «гоё <i>биш</i>» гэх үгүйсгэл, ёжлол, контекстыг үгийн уут ойлгохгүй — «үг_биш» хослол (биграм) тусална; сургалтад байгаагүй шинэ үг нөлөөгүй.<br><b>Ёс зүй</b>: загвар сургалтын өгөгдлийн <b>өрөөсгөл, хэвшмэл ойлголтыг</b> өвлөнө. Хүний сэтгэгдлийг зөвшөөрөлгүй цуглуулах, хувь хүнийг ангилж ялгаварлах, шүүмжлэлийг автоматаар дарахад ашиглах нь буруу; эцсийн шийдвэрийн хариуцлага хүнд үлдэнэ.",
    safety: "Хүмүүсийн сэтгэгдэл, хувийн мэдээллийг зөвхөн зөвшөөрөлтэйгөөр, нэргүйжүүлж ашиглана. Ангилагчийн дүгнэлтийг хүн заавал хянана — алдаатай ангилал хүний нэр хүндэд хохирол учруулж болно.",
    steps: ["Сургалтын хэмжээ, α-г сонгоод тест өгүүлбэрийг «Ангилах» — үг бүрийн нотолгооны баганыг ажигла.", "Нийлбэр лог-харьцаанаас эцсийн магадлал P(эерэг) хэрхэн гарч байгааг хэмжүүрээс тайлбарла.", "«Үнэлэх» — нуусан өгүүлбэрүүд дээрх accuracy, precision, recall, төөрөгдлийн матрицыг унш.", "«Хэмжээний туршилт» — нарийвчлал сургалтын өгөгдлийн хэмжээнээс хэрхэн хамаарахыг графикаар ав.", "Үгүйсгэл, ёжтой өгүүлбэрийг ангилж алдааг ол; «Үгүйсгэлийг тооцох»-ыг асаагаад дахин шалга.", "Зогсолтын үг ба α-ийн нөлөөг харьцуулж «Бүртгэх»; ёс зүйн асуудлыг хэлэлц."],
    params: [
      { k: "ts", n: "Тест өгүүлбэр", opts: TX_TEST.map((t, i) => [i, `${t[0].length > 24 ? t[0].slice(0, 23).trimEnd() + "…" : t[0]} (${t[2]})`]), v: 2 }, // богино нэр — хажуугийн самбарыг өргөсгөхгүй
      { k: "tr", n: "Сургалтын өгөгдөл", u: "%", min: 10, max: 100, step: 10, v: 100 },
      { k: "a", n: "Лапласын жигдрүүлэлт α", u: "", min: 0.1, max: 3, step: 0.1, v: 1 },
      { k: "stop", n: "Зогсолтын үгийг хасах", bool: true, v: false },
      { k: "neg", n: "Үгүйсгэлийг тооцох («гоё биш» → гоё_биш)", bool: true, v: false },
    ],
    actions: [{ k: "cls", n: "Ангилах", icon: "play", pri: true }, { k: "eval", n: "Үнэлэх", icon: "check" }, { k: "sweep", n: "Хэмжээний туршилт", icon: "zap" }, { k: "split", n: "Шинэ хуваалт", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Сургалтын өгөгдөл, %", y: "Тестийн нарийвчлал, %", type: "both", xr: [0, 100], yr: [30, 100], series: [{ n: "Дундаж (8 санамсаргүй хуваалт)", c: "#60a5fa" }, { n: "Бүртгэсэн", c: "#e11d48" }] },
    cols: ["Өгүүлбэр", "Сургалт, %", "α", "Зогс. үг", "Үгүйсг.", "P(эерэг)", "Ангилал", "Тест, %"],
    view: { pos: [0.7, 4.7, 13.0], target: [0.1, 2.5, 0] },
    reset() { seed = 7; recs = []; swept = false; sweepA = null; X.clearRows(); X.result(null); X.plotClear(); fit(); },
    onParam(k) { if (k === "ts") { classify(); X.step(0); const t = TX_TEST[+p.ts]; if (t && (t[2] === "үгүйсгэл" || t[2] === "ёжлол")) X.step(4); return; } if (k === "neg" && p.neg) X.step(4); fit(); },
    onAction(k) {
      if (k === "cls") { classify(); X.step(0); X.step(1); X.result(`«${res.s}»: prior ${res.prior >= 0 ? "+" : "−"}${nf(Math.abs(res.prior), 2)}, үгсийн нотолгооны нийлбэр Σ = ${nf(res.lo, 2)} → <b>P(эерэг) = ${nf(res.P, 2)}</b> → ${res.P > 0.5 ? "эерэг" : "сөрөг"} (жинхэнэ: ${res.y ? "эерэг" : "сөрөг"}) ${(res.P > 0.5) === !!res.y ? "✓" : "✗"}. ${res.kind === "үгүйсгэл" && !p.neg ? "«биш» үгийг тусад нь авсан тул «гоё/сайн» эерэг нотолгоо давамгайлж болно — «Үгүйсгэлийг тооцох»-ыг асаагаарай." : res.kind === "ёжлол" ? "Ёжлолыг үгийн уут загвар ойлгохгүй — «гоё» гэдэг үг эерэг нотолгоо өгнө." : res.kind === "шинэ үг" ? "Сургалтад байгаагүй үгс (?) нөлөөгүй тул шийдвэр бараг prior-оос хамаарна." : ""}`); return; }
      if (k === "eval") { evalTest(); scrD = true; X.step(2); X.result(`Нуусан ${TEST.length} өгүүлбэр дээр: accuracy <b>${nf(ev.acc * 100, 1)} %</b>, precision ${nf(ev.pr * 100, 1)} %, recall ${nf(ev.rc * 100, 1)} %, F1 ${nf(ev.f1 * 100, 1)} %. Төөрөгдлийн матриц: ${ev.cm[0][0]} зөв сөрөг, ${ev.cm[1][1]} зөв эерэг, ${ev.cm[0][1]} хуурамч эерэг, ${ev.cm[1][0]} хуурамч сөрөг.`); return; }
      if (k === "sweep") { sweepA = { f: 10, t: 9, pts: [] }; X.plotSet(0, []); X.result("Хэмжээний туршилт: сургалтын өгөгдлийг 10 %-аас 100 % хүртэл нэмж, хэмжээ бүрт 8 санамсаргүй хуваалтаар сургаад нуусан өгүүлбэрүүд дээр шалгаж байна…"); return; }
      if (k === "split") { seed = 7 + Math.floor(Math.random() * 1e5); fit(); X.note("Сургалтын өгүүлбэрүүдийг шинээр сонголоо"); return; }
      if (k === "rec") { const t = TX_TEST[+p.ts]; X.row([t[0].slice(0, 22) + "…", p.tr, p.a, p.stop ? "хассан" : "үлдээсэн", p.neg ? "тийм" : "үгүй", +res.P.toFixed(3), (res.P > 0.5 ? "эерэг" : "сөрөг") + ((res.P > 0.5) === !!res.y ? " ✓" : " ✗"), +(ev.acc * 100).toFixed(1)]); recs.push([p.tr, +(ev.acc * 100).toFixed(1)]); X.plotSet(1, recs.slice().sort((a, b) => a[0] - b[0])); if (X.rows.length >= 3) X.step(5); }
    },
    tick(dt) {
      const kk = Math.min(1, dt * 4);
      for (let i = 0; i < NB; i++) { const b = bars[i]; if (!b.visible) continue; curH[i] += (tgt[i] - curH[i]) * kk; const h = Math.abs(curH[i]); b.scale.y = Math.max(0.001, h); b.position.y = 0.85 + (Y0 - 0.85) + (curH[i] < 0 ? -h : 0); b.position.z = 0.24;
        const l = blb[i]; l.pos[0] = BXc + b.position.x; l.pos[1] = tgt[i] >= 0 ? Y0 + h + 0.22 + lOff[i] : Y0 - h - 0.06 - lOff[i]; l.pos[2] = ZB + 0.3; } // lOff — давхцлаас зайлсхийх шилжилт
      gCur += (gP - gCur) * kk; fill.scale.y = Math.max(0.001, gCur * 2.9); const m = gCur >= 0.5 ? mG : mR; if (fill.material !== m) fill.material = m;
      setL(lbG, `P(эерэг) = ${nf(gCur, 2)}`);
      if (sweepA) { sweepA.t += dt; if (sweepA.t >= 0.15) { // графикийн цэгийг нэг нэгээр нэмнэ
        const A = sweepA; A.t = 0; A.pts.push([A.f, accAt(A.f)]); X.plotSet(0, A.pts.slice()); A.f += 10;
        if (A.f > 100) { sweepA = null; swept = true; X.step(3); const a0 = A.pts[0][1], a1 = A.pts[A.pts.length - 1][1];
          X.result(`Хэмжээний туршилт: сургалтын өгөгдөл 10 % үед тестийн нарийвчлал ≈ <b>${nf(a0, 0)} %</b>, 100 % үед ≈ <b>${nf(a1, 0)} %</b>. Өгөгдөл нэмэгдэх тусам үгсийн сан баяжиж нарийвчлал өснө; цөөн өгөгдөлтэй үед олон үг «шинэ» (?) болж загвар бараг таамаглаж чадахгүй.`); } } }
      if (scrD) screen();
    },
    read() { if (!res) return []; return [["P(эерэг)", nf(res.P, 3)], ["Ангилал", res.P > 0.5 ? "эерэг" : "сөрөг"], ["Лог-харьцаа Σ", nf(res.lo, 2)], ["Үгсийн сан |V|", String(model.V.size)], ["Сургалтын өгүүлбэр", String(train.length)], ["Тестийн нарийвчлал", ev ? nf(ev.acc * 100, 1) : "—", "%"], ["Precision / Recall", ev ? `${nf(ev.pr * 100, 0)} / ${nf(ev.rc * 100, 0)}` : "—", "%"]]; },
    busy: () => !!sweepA || Math.abs(gP - gCur) > 0.01,
    snap: () => ({ seed }),
    load(s) { if (s && s.seed && s.seed !== seed) { seed = s.seed; fit(); } },
  };
  return I;
};

/* ======================= tree — шийдвэрийн мод (CART / ID3) ======================= */
const TREE_DS = (() => {
  const W = { n: "Цаг агаар — гадаа тоглох уу? (14)", f: [{ n: "Тэнгэр", cat: ["Нартай", "Үүлтэй", "Бороотой"] }, { n: "Температур", cat: ["Халуун", "Дулаан", "Сэрүүн"] }, { n: "Чийгшил", cat: ["Өндөр", "Хэвийн"] }, { n: "Салхи", cat: ["Сул", "Хүчтэй"] }], cls: ["Үгүй", "Тийм"], loo: true,
    rows: [[0, 0, 0, 0, 0], [0, 0, 0, 1, 0], [1, 0, 0, 0, 1], [2, 1, 0, 0, 1], [2, 2, 1, 0, 1], [2, 2, 1, 1, 0], [1, 2, 1, 1, 1], [0, 1, 0, 0, 0], [0, 2, 1, 0, 1], [2, 1, 1, 0, 1], [0, 1, 1, 1, 1], [1, 1, 0, 1, 1], [1, 0, 1, 0, 1], [2, 1, 0, 1, 0]] };
  const r = rng(42), E = { n: "Шалгалт — тэнцэх үү? (60)", f: [{ n: "Бие даалт", u: "ц/7хон" }, { n: "Ирц", u: "%" }, { n: "Гэрийн даалгавар", cat: ["Хийгээгүй", "Хийсэн"] }], cls: ["Унасан", "Тэнцсэн"], rows: [] };
  for (let i = 0; i < 60; i++) { const h = +(r() * 12).toFixed(1), a = Math.round(40 + r() * 60), hw = r() < 0.6 ? 1 : 0, sc = 3.2 * h + 0.55 * a + 9 * hw + gaussOf(r) * 6; E.rows.push([h, a, hw, sc > 60 ? 1 : 0]); }
  const r2 = rng(7), Cr = { n: "Ургац — шуугиантай том өгөгдөл (240)", f: [{ n: "Хур тунадас", u: "мм" }, { n: "Температур", u: "°C" }, { n: "Талбайн дугаар", u: "" }, { n: "Тариалсан өдөр", u: "" }], cls: ["Муу", "Сайн"], rows: [] };
  for (let i = 0; i < 240; i++) { const rain = Math.round(100 + r2() * 450), t = +(8 + r2() * 20).toFixed(1), fld = 1 + Math.floor(r2() * 40), day = 1 + Math.floor(r2() * 60); let y = ((rain - 320) / 130) ** 2 + ((t - 18) / 5.5) ** 2 < 1 ? 1 : 0; if (r2() < 0.15) y = 1 - y; Cr.rows.push([rain, t, fld, day, y]); }
  return { weather: W, exam: E, crop: Cr };
})();
const impur = (cnt, n, crit) => { if (!n) return 0; let s = crit === "gini" ? 1 : 0; for (const c of cnt) { if (!c) continue; const q = c / n; s += crit === "gini" ? -q * q : -q * Math.log2(q); } return s; };
function grow(D, idx, depth, o) {
  const C = D.cls.length, cnt = new Array(C).fill(0); for (const i of idx) cnt[D.y[i]]++;
  const n = idx.length, imp = impur(cnt, n, o.crit), node = { n, cnt, imp, pred: cnt.indexOf(Math.max(...cnt)), depth };
  if (depth >= o.maxD || imp < 1e-9 || n < 2 * o.minL) return node;
  let best = null; const cl = new Array(C), cr = new Array(C);
  const gain = (nl) => imp - (nl * impur(cl, nl, o.crit) + (n - nl) * impur(cr, n - nl, o.crit)) / n;
  D.f.forEach((F, fi) => {
    if (F.cat) for (let v = 0; v < F.cat.length; v++) { // «= утга» ба бусад (хоёртын хуваалт)
      if (F.cat.length === 2 && v === 1) continue; cl.fill(0); cr.fill(0); let nl = 0; for (const i of idx) { if (D.x[i][fi] === v) { cl[D.y[i]]++; nl++; } else cr[D.y[i]]++; }
      if (nl < o.minL || n - nl < o.minL) continue; const g = gain(nl); if (!best || g > best.g + 1e-12) best = { g, fi, v };
    } else { // эрэмбэлээд босго бүрийг тоолуураар нэмэгдүүлэн шалгана
      const s = idx.slice().sort((a, b) => D.x[a][fi] - D.x[b][fi]); cl.fill(0); for (let j = 0; j < C; j++) cr[j] = cnt[j];
      for (let k = 1; k < n; k++) { const y = D.y[s[k - 1]]; cl[y]++; cr[y]--; if (k < o.minL || n - k < o.minL) continue; const a = D.x[s[k - 1]][fi], b = D.x[s[k]][fi]; if (a === b) continue;
        const g = gain(k); if (!best || g > best.g + 1e-12) best = { g, fi, t: (a + b) / 2 }; }
    }
  });
  if (!best || best.g <= 1e-9) return node;
  const goL = (i) => best.t != null ? D.x[i][best.fi] <= best.t : D.x[i][best.fi] === best.v;
  node.sp = { fi: best.fi, v: best.v, t: best.t, g: best.g }; node.L = grow(D, idx.filter(goL), depth + 1, o); node.R = grow(D, idx.filter((i) => !goL(i)), depth + 1, o);
  return node;
}
const tPred = (nd, x) => { while (nd.sp) nd = (nd.sp.t != null ? x[nd.sp.fi] <= nd.sp.t : x[nd.sp.fi] === nd.sp.v) ? nd.L : nd.R; return nd; };
const tStats = (nd) => nd.sp ? (() => { const a = tStats(nd.L), b = tStats(nd.R); return { nodes: 1 + a.nodes + b.nodes, leaves: a.leaves + b.leaves, depth: 1 + Math.max(a.depth, b.depth) }; })() : { nodes: 1, leaves: 1, depth: 0 };
function tImp(nd, N, out) { if (!nd.sp) return out; out[nd.sp.fi] += nd.n / N * nd.sp.g; tImp(nd.L, N, out); tImp(nd.R, N, out); return out; }
const tRule = (D, sp) => { const F = D.f[sp.fi]; return sp.t != null ? `${F.n} ≤ ${nf(sp.t, sp.t >= 100 ? 0 : 1)}${F.u ? " " + F.u : ""}` : `${F.n} = ${F.cat[sp.v]}`; };
AI.tree = (X) => {
  const p = X.p, BC = -1.6, BW = 9.6, BY0 = 0.55, BH = 4.75, BZ = -2.4, TC = ["#ef4444", "#22c55e"];
  let D = null, tr = [], te = [], root = null, acc = { tr: 0, te: 0 }, imp = [], st = null, splitSeed = 3, treeG = null, nodeV = [], tok = null, recs = [], scrD = true, impH = [0, 0, 0, 0], impT = [0, 0, 0, 0], dirty = true;
  const brd = new T.Group(); X.add(brd, BC, 0, BZ);
  { const b = X.rbox(BW, BH, 0.14, 0.06, "#0b1426", { r: 0.6 }); b.position.y = BY0; brd.add(b); }
  [-BW / 2 + 0.8, BW / 2 - 0.8].forEach((x) => { const l = X.box(0.14, BY0, 0.7, "#334155", { m: 0.4 }); l.position.set(x, 0, 0); brd.add(l); });
  const bpl = cplane(BW - 0.2, BH - 0.2, 1024, {}); { const c = bpl.ctx, W = bpl.W, H = bpl.H; c.fillStyle = "#0b1426"; c.fillRect(0, 0, W, H); c.strokeStyle = "rgba(148,163,184,.08)"; c.lineWidth = 1; for (let x = 0; x < W; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); } for (let y = 0; y < H; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    tx(c, "ШИЙДВЭРИЙН МОД", 18, 22, { s: 20, w: 800, c: "#93c5fd" }); tx(c, "◀ нөхцөл ҮНЭН (тийм)", W - 18, 18, { s: 16, w: 700, a: "right", c: "#4ade80" }); tx(c, "нөхцөл ХУДАЛ (үгүй) ▶", W - 18, 40, { s: 16, w: 700, a: "right", c: "#f87171" }); bpl.refresh(); }
  bpl.mesh.position.set(0, BY0 + BH / 2, 0.075); brd.add(bpl.mesh);
  X.tag(brd, "Шийдвэрийн модны самбар — зангилаа: дүрэм, жишээний тоо, бохирдол");
  const tokM = X.mat("#fde047", { e: "#facc15", ei: 0.9, r: 0.3 }), tokS = X.sphere(0.15, tokM, { seg: 18 }); tokS.visible = false; X.g.add(tokS);
  const lbT = X.label("", tokS, { cls: "hot" }); lbT.show(false);
  /* ---- шинжийн ач холбогдлын багана ---- */
  const ig = new T.Group(); X.add(ig, 4.45, 0, 2.3, -0.35); // шошгууд хажуугийн самбарын ирмэгт тасрахгүй
  ig.add(X.rbox(2.9, 0.14, 0.9, 0.04, "#1f2937", { r: 0.5 }));
  const ibar = [0, 1, 2, 3].map((i) => { const b = X.box(1, 1, 1, ["#38bdf8", "#f59e0b", "#a78bfa", "#f472b6"][i], { r: 0.4 }); b.scale.set(0.42, 0.001, 0.42); b.position.set(-1.05 + i * 0.7, 0.14, 0); ig.add(b); return b; });
  const ilb = ibar.map(() => X.label("", [0, 0, 0])), ilP = ibar.map(() => ({ x: 0, y: 0, w: 0 })); let nIl = 0; // шошгын байрлалын (давхцал шалгах) нөөц
  X.tag(ig, "Шинжийн ач холбогдол = Σ (n/N)·мэдээллийн өсөлт");
  const mon = X.monitor({ w: 3.7, h: 2.35 }); X.add(mon.g, 5.0, 0, -1.0, -0.5); X.tag(mon.g, "Өгөгдөл ба хуваалтын бүс");
  const opt = () => ({ crit: p.crit, maxD: p.d, minL: p.m });
  function load() {
    dirty = false; const S = TREE_DS[p.ds] || TREE_DS.weather, nf0 = S.f.length; D = { f: S.f, cls: S.cls, x: S.rows.map((r) => r.slice(0, nf0)), y: S.rows.map((r) => r[nf0]), loo: !!S.loo, n: S.n };
    const idx = D.x.map((_, i) => i); if (D.loo) { tr = idx; te = []; } else { const r = rng(splitSeed + D.x.length), s = shuffle(idx.slice(), r), k = Math.round(s.length * 0.7); tr = s.slice(0, k); te = s.slice(k); }
    rebuild(); curve();
  }
  const accOf = (nd, ids) => ids.length ? ids.filter((i) => tPred(nd, D.x[i]).pred === D.y[i]).length / ids.length : 0;
  const looAcc = (o) => D.x.filter((_, i) => { const t = grow(D, tr.filter((j) => j !== i), 0, o); return tPred(t, D.x[i]).pred === D.y[i]; }).length / D.x.length;
  function rebuild() {
    const o = opt(); root = grow(D, tr, 0, o); st = tStats(root); acc = { tr: accOf(root, tr), te: D.loo ? looAcc(o) : accOf(root, te) };
    imp = tImp(root, tr.length, new Array(D.f.length).fill(0)); const si = imp.reduce((a, b) => a + b, 0) || 1; imp = imp.map((v) => v / si);
    for (let i = 0; i < 4; i++) { impT[i] = i < imp.length ? imp[i] : 0; ibar[i].visible = i < imp.length; ilb[i].show(i < imp.length); }
    draw3D(); tok = null; tokS.visible = false; lbT.show(false); scrD = true;
    X.chartCfg({ lines: [{ x: p.d, n: "одоогийн гүн", c: "#0f172a" }] });
  }
  function draw3D() {
    kill(treeG); treeG = new T.Group(); brd.add(treeG); nodeV = [];
    const SHOW = 4, lv = Math.min(SHOW, st.depth), leaves = []; let nl = 0;
    const walk = (nd, d) => { const v = { nd, d, cut: d >= SHOW && !!nd.sp, kids: [] }; if (nd.sp && d < SHOW) { v.kids = [walk(nd.L, d + 1), walk(nd.R, d + 1)]; v.x = (v.kids[0].x + v.kids[1].x) / 2; } else { v.x = nl++; leaves.push(v); } nodeV.push(v); return v; };
    // эхлээд зангилааны өргөнийг (навчны тоогоор), дараа нь төвүүдийн зайг — хайрцаг самбараас (±BW/2, BY0) гарахгүй
    walk(root, 0); const pitch = (BW - 0.4) / Math.max(1, nl), nw = Math.min(1.75, Math.max(0.5, pitch * 0.92)), nh = lv >= 4 ? 0.56 : 0.66, span = BW - 0.4 - nw, sx = nl > 1 ? span / (nl - 1) : 0, x0 = -span / 2 * (nl > 1 ? 1 : 0), dy = lv ? (BH - 0.72 - nh - 0.25) / lv : 0;
    for (const v of nodeV) { v.px = x0 + v.x * sx; if (nl === 1) v.px = 0; v.py = BY0 + BH - 0.72 - v.d * dy; }
    for (const v of nodeV) {
      const nd = v.nd, leaf = !nd.sp || v.cut, col = leaf && !v.cut ? TC[nd.pred] : "#1e293b", g = new T.Group(); g.position.set(v.px, v.py, 0.12); treeG.add(g);
      const box = X.rbox(nw, nh, 0.16, 0.05, col, { r: 0.5 }); box.position.y = -nh; g.add(box); v.box = box; v.col = col;
      const halo = X.rbox(nw + 0.1, nh + 0.1, 0.1, 0.06, tokM); halo.position.set(0, -nh - 0.05, -0.02); halo.visible = false; g.add(halo); v.halo = halo; // токены замын шар хүрээ
      const cw = 256, chh = Math.round(256 * nh / nw), cp = cplane(nw * 0.94, nh * 0.86, cw, { alpha: true }), c = cp.ctx, fs = Math.min(30, chh / 3.6);
      c.clearRect(0, 0, cp.W, cp.H); const tc = leaf && !v.cut ? "#0b1220" : "#f8fafc";
      const l1 = v.cut ? `… +${tStats(nd).nodes - 1} зангилаа` : nd.sp ? tRule(D, nd.sp) : `→ ${D.cls[nd.pred]}`;
      tx(c, l1, cp.W / 2, cp.H * 0.22, { s: fs * (l1.length > 16 ? 16 / l1.length : 1), w: 800, a: "center", c: tc });
      tx(c, `n=${nd.n} [${nd.cnt.join("|")}]`, cp.W / 2, cp.H * 0.53, { s: fs * 0.82, w: 700, a: "center", c: tc, m: true });
      tx(c, `${p.crit === "gini" ? "Gini" : "H"} ${nf(nd.imp, 2)}`, cp.W / 2, cp.H * 0.82, { s: fs * 0.78, w: 600, a: "center", c: tc, m: true }); cp.refresh();
      cp.mesh.position.set(0, -nh / 2, 0.085); g.add(cp.mesh);
      const bw0 = nw * 0.9; nd.cnt.forEach((k, j) => { if (!k) return; const s = X.box(bw0 * k / nd.n, 0.05, 0.04, TC[j], { r: 0.4 }); s.position.set(-bw0 / 2 + bw0 * nd.cnt.slice(0, j).reduce((a, b) => a + b, 0) / nd.n + bw0 * k / nd.n / 2, -nh - 0.05, 0.06); g.add(s); });
      X.tag(g, nd.sp && !v.cut ? `Дотоод зангилаа: ${tRule(D, nd.sp)} (өсөлт ${nf(nd.sp.g, 3)})` : `Навч: ${D.cls[nd.pred]} (${nd.n} жишээ)`);
      v.kids.forEach((k, j) => { const m = rod(X, 0.022, j ? "#f87171" : "#4ade80", { r: 0.5 }); treeG.add(m); seg(m, v.px, v.py - nh - 0.08, 0.1, k.px, k.py + 0.02, 0.1); });
    }
    shadow(treeG);
  }
  function curve() { const o = opt(), a = [], b = []; for (let d = 1; d <= 8; d++) { const oo = Object.assign({}, o, { maxD: d }), t = grow(D, tr, 0, oo); a.push([d, +(accOf(t, tr) * 100).toFixed(1)]); b.push([d, +((D.loo ? looAcc(oo) : accOf(t, te)) * 100).toFixed(1)]); } X.plotSet(0, a); X.plotSet(1, b); }
  function send() {
    const ids = D.loo ? D.x.map((_, i) => i) : te, i = ids[Math.floor(Math.random() * ids.length)], x = D.x[i], path = []; let nd = root;
    while (true) { const v = nodeV.find((q) => q.nd === nd); if (v) path.push(v); if (!nd.sp || (v && v.cut)) break; nd = (nd.sp.t != null ? x[nd.sp.fi] <= nd.sp.t : x[nd.sp.fi] === nd.sp.v) ? nd.L : nd.R; }
    const leaf = tPred(root, x), desc = D.f.map((F, j) => F.cat ? F.cat[x[j]] : `${nf(x[j], x[j] >= 100 ? 0 : 1)}${F.u ? " " + F.u : ""}`).join(", ");
    for (const v of nodeV) v.halo.visible = false;
    tok = { path, s: 0, k: -1, x, y: D.y[i], pred: leaf.pred, desc }; tokS.visible = true; lbT.show(true); setL(lbT, `${desc} → ?`); X.step(2);
  }
  function screen() {
    scrD = false; const c = mon.ctx, W = mon.W, H = mon.H;
    chrome(c, W, H, D.n, `${p.crit === "gini" ? "Gini" : "энтропи"} · гүн ≤ ${p.d} · навч ≥ ${p.m}`);
    const L = 64, Tp = 56, PW = 600, PH = H - 120;
    if (D.loo) { pnl(c, 12, 44, 650, H - 56, "Өгөгдөл (14 өдөр)", "LOO таамаг");
      const hd = D.f.map((F) => F.n).concat(["Тоглох", "LOO"]), cw = [118, 112, 100, 88, 88, 88];
      let x = 26; hd.forEach((h, j) => { tx(c, h, x, 84, { s: 13.5, w: 800, c: "#93c5fd" }); x += cw[j]; });
      D.x.forEach((r, i) => { const y = 110 + i * 34.5, pr = tPred(grow(D, tr.filter((j) => j !== i), 0, opt()), r).pred, ok = pr === D.y[i]; if (!ok) { c.fillStyle = "rgba(239,68,68,.18)"; c.fillRect(20, y - 15, 636, 30); } x = 26;
        r.forEach((v, j) => { tx(c, D.f[j].cat[v], x, y, { s: 14, c: "#e2e8f0" }); x += cw[j]; }); tx(c, D.cls[D.y[i]], x, y, { s: 14, w: 700, c: TC[D.y[i]] }); x += cw[4]; tx(c, D.cls[pr] + (ok ? " ✓" : " ✗"), x, y, { s: 14, w: 700, c: ok ? "#86efac" : "#fca5a5" }); }); }
    else { pnl(c, 12, 44, 650, H - 56, "Хуваалтын бүс", "● сургалт  ○ тест");
      const fx = 0, fy = 1, xs = D.x.map((r) => r[fx]), ys = D.x.map((r) => r[fy]), xa = Math.min(...xs), xb = Math.max(...xs), ya = Math.min(...ys), yb = Math.max(...ys), med = D.f.map((F, j) => { const v = D.x.map((r) => r[j]).sort((a, b) => a - b); return v[v.length >> 1]; });
      const MX0 = (v) => L + (v - xa) / (xb - xa) * (PW - L), MY0 = (v) => Tp + PH - (v - ya) / (yb - ya) * PH, q = med.slice();
      for (let gx = 0; gx < 60; gx++) for (let gy = 0; gy < 44; gy++) { q[fx] = xa + (gx + 0.5) / 60 * (xb - xa); q[fy] = ya + (gy + 0.5) / 44 * (yb - ya); const pr = tPred(root, q).pred; c.fillStyle = pr ? "rgba(34,197,94,.16)" : "rgba(239,68,68,.16)"; c.fillRect(L + gx * (PW - L) / 60, Tp + PH - (gy + 1) * PH / 44, (PW - L) / 60 + 0.5, PH / 44 + 0.5); }
      c.strokeStyle = "#475569"; c.lineWidth = 1; c.strokeRect(L, Tp, PW - L, PH);
      tr.forEach((i) => { c.fillStyle = TC[D.y[i]]; c.beginPath(); c.arc(MX0(D.x[i][fx]), MY0(D.x[i][fy]), 4.2, 0, TAU); c.fill(); });
      te.forEach((i) => { const ok = tPred(root, D.x[i]).pred === D.y[i]; c.strokeStyle = TC[D.y[i]]; c.lineWidth = 2; c.beginPath(); c.arc(MX0(D.x[i][fx]), MY0(D.x[i][fy]), 5.5, 0, TAU); c.stroke(); if (!ok) { c.strokeStyle = "#fde047"; c.beginPath(); c.moveTo(MX0(D.x[i][fx]) - 6, MY0(D.x[i][fy]) - 6); c.lineTo(MX0(D.x[i][fx]) + 6, MY0(D.x[i][fy]) + 6); c.stroke(); } });
      tx(c, `${D.f[fx].n}, ${D.f[fx].u}`, (L + PW) / 2, H - 26, { s: 14, a: "center", c: "#cbd5e1" }); tx(c, nf(xa, 0), L, Tp + PH + 14, { s: 12, c: "#94a3b8" }); tx(c, nf(xb, 0), PW, Tp + PH + 14, { s: 12, a: "right", c: "#94a3b8" });
      c.save(); c.translate(30, Tp + PH / 2); c.rotate(-Math.PI / 2); tx(c, `${D.f[fy].n}, ${D.f[fy].u}`, 0, 0, { s: 14, a: "center", c: "#cbd5e1" }); c.restore(); tx(c, nf(yb, 0), L - 6, Tp + 6, { s: 12, a: "right", c: "#94a3b8" }); tx(c, nf(ya, 0), L - 6, Tp + PH, { s: 12, a: "right", c: "#94a3b8" }); }
    pnl(c, 672, 44, 340, H - 56, "Загвар");
    [["Сургалт", nf(acc.tr * 100, 1) + " %"], [D.loo ? "LOO (хөндлөн)" : "Тест", nf(acc.te * 100, 1) + " %"], ["Зангилаа", String(st.nodes)], ["Навч", String(st.leaves)], ["Бодит гүн", String(st.depth)], ["Сургалтын мөр", String(tr.length)]].forEach(([a, b], i) => { tx(c, a, 688, 84 + i * 34, { s: 15, c: "#cbd5e1" }); tx(c, b, 996, 84 + i * 34, { s: 17, w: 800, a: "right", m: true, c: "#fde68a" }); });
    tx(c, "Шинжийн ач холбогдол", 688, 300, { s: 15, w: 800, c: "#93c5fd" });
    imp.forEach((v, i) => { const y = 334 + i * 44; tx(c, D.f[i].n, 688, y, { s: 14, c: "#e2e8f0" }); hbar(c, 688, y + 12, 250, 11, v, ["#38bdf8", "#f59e0b", "#a78bfa", "#f472b6"][i]); tx(c, nf(v * 100, 0) + " %", 996, y + 17, { s: 13, a: "right", m: true }); });
    if (acc.tr - acc.te > 0.12) wrap(c, "⚠ Сургалт ≫ тест: хэт тохируулга — гүнийг багасга эсвэл навчны доод хэмжээг өсгө.", 688, H - 64, 312, 20, { s: 13, w: 700, c: "#fbbf24" });
    mon.refresh();
  }
  const I = {
    title: "Шийдвэрийн мод — CART / ID3",
    goal: "Хүснэгтэн өгөгдлөөс <b>шийдвэрийн мод</b> ургуулж (Gini эсвэл мэдээллийн өсөлтөөр), «хэрэв … бол» дүрэм гаргах; шинэ жишээг модоор дамжуулан ангилах; модны гүн, навчны хэмжээ нь сургалт/тестийн нарийвчлалд хэрхэн нөлөөлж <b>хэт тохируулга</b> үүсгэдгийг ажиглах; шинжийн ач холбогдлыг тайлбарлах.",
    kit: ["Компьютер, JS дээрх CART/ID3 алгоритм", "Өгөгдлийн 3 багц: цаг агаар (14), шалгалт (60), ургац (240, 15 % шуугиантай)", "3D модны самбар, шинжийн ач холбогдлын багана", "Монитор: өгөгдлийн хүснэгт / хуваалтын бүс"],
    theory: "<b>Шийдвэрийн мод</b> — «хэрэв … бол» дүрмүүдийн шатлал: дотоод зангилаа нэг шинжийг шалгаж (жишээ нь Ирц ≤ 72.5 %), навч нь ангийг таамаглана.<br><b>Бохирдол</b>: Gini G = 1 − Σp<sub>k</sub>²; энтропи H = −Σp<sub>k</sub>·log₂p<sub>k</sub> (цэвэр зангилаанд 0, 50/50 үед G = 0.5, H = 1).<br><b>Мэдээллийн өсөлт</b>: IG = I(эцэг) − Σ (n<sub>i</sub>/n)·I(хүүхэд). Алгоритм зангилаа бүрт хамгийн их өсөлт өгөх хуваалтыг <b>шунахай</b> (greedy) байдлаар сонгож, модыг рекурсив ургуулна (ID3 — энтропи, CART — Gini, хоёртын хуваалт).<br><b>Тоон шинж</b>: эрэмбэлсэн утгуудын дундаж цэгүүдийг босго болгон туршина; <b>ангиллын шинж</b>: «= утга» эсэхээр хуваана.<br><b>Хэт тохируулга</b>: гүн их, навч жижиг бол мод сургалтын шуугианыг хүртэл цээжилж сургалтын нарийвчлал 100 % хүрэх боловч тестийнх буурна. Дээд гүн, навчны доод хэмжээ — урьдчилсан «тайралт».<br><b>Шинжийн ач холбогдол</b> = Σ (n<sub>зангилаа</sub>/N)·IG — аль шинж ангилалд хамгийн их нөлөөлснийг харуулна (шуугиантай шинж бага байх ёстой).<br>Жижиг өгөгдөлд (14 мөр) <b>нэгийг үлдээх хөндлөн шалгалт</b> (LOO): мөр бүрийг нэг удаа тест болгож, бусдаар нь сургана.",
    safety: "Хувь хүний өгөгдлийг (сурагчийн дүн, ирц) нэргүйжүүлж ашиглана. Модны дүрэм нь <b>хамаарлыг</b> харуулдаг, шалтгааныг биш — чухал шийдвэрийг зөвхөн загварт даатгахгүй.",
    steps: ["Өгөгдлөө сонгоод модыг ажигла — үндэс зангилаа хамгийн их мэдээлэл өгөх шинжийг шалгана.", "Зангилаа бүрийн дүрэм, жишээний тоо [анги|анги], бохирдлыг (Gini/энтропи) унш.", "«Шинэ жишээ» — шар токен модоор доош явж навчинд ангилагдахыг ажигла.", "Дээд гүнийг 1-ээс 8 хүртэл өөрчилж сургалт/тестийн нарийвчлалыг харьцуул (график).", "Навчны доод хэмжээг өсгөж модыг «тайрах» нөлөөг судал; шуугиантай өгөгдөл дээр хэт тохируулгыг ажигла.", "Шинжийн ач холбогдлыг тайлбарлаж, 3+ тохиргоог «Бүртгэх»."],
    params: [
      { k: "ds", n: "Өгөгдөл", opts: Object.keys(TREE_DS).map((k) => [k, TREE_DS[k].n]), v: "exam" },
      { k: "crit", n: "Хуваах шалгуур", opts: [["gini", "Gini бохирдол (CART)"], ["ent", "Энтропи / мэдээллийн өсөлт (ID3)"]], v: "gini" },
      { k: "d", n: "Модны дээд гүн", u: "", min: 1, max: 8, step: 1, v: 3 },
      { k: "m", n: "Навчны доод хэмжээ", u: "жишээ", min: 1, max: 20, step: 1, v: 2 },
    ],
    actions: [{ k: "ex", n: "Шинэ жишээ", icon: "play", pri: true }, { k: "split", n: "Шинэ хуваалт", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Модны дээд гүн", y: "Нарийвчлал, %", type: "both", xr: [1, 8], yr: [40, 100], series: [{ n: "Сургалт", c: "#2563eb" }, { n: "Тест / LOO", c: "#e11d48" }], lines: [{ x: 3, n: "одоогийн гүн", c: "#0f172a" }] },
    cols: ["Өгөгдөл", "Шалгуур", "Гүн", "Мин. навч", "Зангилаа", "Навч", "Сургалт, %", "Тест, %"],
    view: { pos: [0.4, 4.9, 14.2], target: [0.2, 2.8, 0] },
    reset() { splitSeed = 3; recs = []; X.clearRows(); X.result(null); load(); },
    onParam(k) { if (k === "d") X.step(3); if (k === "m") X.step(4); if (k === "ds") X.step(0); dirty = true; },
    onAction(k) {
      if (dirty) load();
      if (k === "ex") { send(); return; }
      if (k === "split") { if (D.loo) { X.note("14 мөрт өгөгдөлд LOO хөндлөн шалгалт ашигладаг"); return; } splitSeed = 3 + Math.floor(Math.random() * 1e4); load(); X.note("Сургалт/тестийн хуваалтыг шинэчиллээ"); return; }
      if (k === "rec") { X.row([p.ds === "weather" ? "Цаг агаар" : p.ds === "exam" ? "Шалгалт" : "Ургац", p.crit === "gini" ? "Gini" : "Энтропи", p.d, p.m, st.nodes, st.leaves, +(acc.tr * 100).toFixed(1), +(acc.te * 100).toFixed(1)]); X.step(1); if (X.rows.length >= 3) X.step(5);
        const top = imp.indexOf(Math.max(...imp));
        X.result(`<b>${D.n}</b>: ${st.nodes} зангилаа, ${st.leaves} навч, гүн ${st.depth}. Сургалт ${nf(acc.tr * 100, 1)} %, ${D.loo ? "LOO" : "тест"} ${nf(acc.te * 100, 1)} %. Хамгийн чухал шинж — <b>${D.f[top].n}</b> (${nf(imp[top] * 100, 0)} %). ${acc.tr - acc.te > 0.12 ? "Сургалт ба тестийн зөрүү их — <b>хэт тохируулга</b>." : acc.tr < 0.75 ? "Мод хэт энгийн — дутуу тохируулга (гүнийг нэм)." : "Тэнцвэртэй мод."}`); }
    },
    tick(dt) {
      if (dirty) load();
      nIl = 0; for (let i = 0; i < 4; i++) { impH[i] += (impT[i] - impH[i]) * Math.min(1, dt * 4); const b = ibar[i]; if (!b.visible) continue; const h = Math.max(0.001, impH[i] * 1.6); b.scale.y = h;
        const l = ilb[i], txt = `${D.f[i].n} ${nf(impT[i] * 100, 0)} %`, w = 0.09 * txt.length + 0.15; b.updateWorldMatrix(true, false); _v3.setFromMatrixPosition(b.matrixWorld);
        // шошго давхцахгүй: өмнөх шошготой x-ээр давхцвал түүний дээр шат маягаар тавина
        let y = _v3.y + h + 0.2; for (let k = 0; k < 4; k++) { let hit = null; for (let j = 0; j < nIl; j++) { const q = ilP[j]; if (Math.abs(q.x - _v3.x) < (q.w + w) / 2 && Math.abs(q.y - y) < 0.33) { hit = q; break; } } if (!hit) break; y = hit.y + 0.34; } // 0.33 < 0.34: нэг шошгыг дахин мөргөхгүй (бутархайн алдаа)
        const q = ilP[nIl++]; q.x = _v3.x; q.y = y; q.w = w; l.pos[0] = _v3.x; l.pos[1] = y; l.pos[2] = _v3.z; setL(l, txt); }
      if (tok) { const P = tok.path, n = P.length; tok.s = Math.min(n - 0.999, tok.s + dt * 1.4); const k = Math.floor(tok.s), f = ease(tok.s - k), A = P[k], B = P[Math.min(n - 1, k + 1)];
        tokS.position.set(BC + lerp(A.px, B.px, f), lerp(A.py, B.py, f) + 0.14, BZ + 0.45);
        if (k !== tok.k) { tok.k = k; for (let j = 0; j < n; j++) P[j].halo.visible = j <= k; } // хайрцгийн өнгийг өөрчлөхгүй — текст тод хэвээр
        if (tok.s >= n - 1 && !tok.done) { tok.done = true; const ok = tok.pred === tok.y; setL(lbT, `${tok.desc} → ${D.cls[tok.pred]} ${ok ? "✓" : "✗ (жинхэнэ: " + D.cls[tok.y] + ")"}`); X.result(`Шинэ жишээ <b>${tok.desc}</b> модоор ${n - 1} алхам доош явж «<b>${D.cls[tok.pred]}</b>» навчинд ирлээ ${ok ? "— зөв ✓" : `— буруу ✗ (жинхэнэ: ${D.cls[tok.y]})`}.`); } }
      if (scrD) screen();
    },
    read() { if (!st) return []; return [["Сургалтын нарийвчлал", nf(acc.tr * 100, 1), "%"], [D.loo ? "LOO нарийвчлал" : "Тестийн нарийвчлал", nf(acc.te * 100, 1), "%"], ["Зангилаа / навч", `${st.nodes} / ${st.leaves}`], ["Бодит гүн", String(st.depth)], ["Үндсэн хуваалт", root.sp ? tRule(D, root.sp) : "—"], ["Хамгийн чухал шинж", D.f[imp.indexOf(Math.max(...imp))].n]]; },
    busy: () => !!tok && !tok.done,
    snap: () => ({ splitSeed }),
    load(s) { if (s && s.splitSeed && s.splitSeed !== splitSeed) { splitSeed = s.splitSeed; load(); } },
  };
  return I;
};

L.sim("print", (X, mode) => (PR[mode] || PR.model)(X));
L.sim("ai", (X, mode) => (AI[mode] || AI.img)(X));

L.sim("mechx", (X, mode) => (MX[mode] || MX.lever)(X));
})();
