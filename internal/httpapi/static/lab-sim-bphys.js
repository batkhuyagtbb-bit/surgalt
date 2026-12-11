/* surgalt.mn — лабораторийн хөдөлгүүр «bphys»: барилгын физик (их сургуулийн архитектур, барилгын инженерийн хөтөлбөр).
   day    — байгалийн гэрлийн коэффициент: CIE бүрхэг тэнгэр, SC+ERC тоон интеграл, IRC (BRE split-flux), Littlefair;
   lamp   — хиймэл гэрэлтүүлэг: люмений арга (K, UF, MF) + цэгээр тооцох (I(γ)·cos³γ/h²) + ойсон гэрэл, изолюкс;
   reverb — цуурайн хугацаа: октавын α, Сабин/Эйринг, агаарын шингээлт, DIN 18041, туяаны загвар, T30 (Шрёдер);
   insul  — агаарын дуу тусгаарлалт: Sharp-ын загвар (массын хууль, fc, f0), ISO 10140 хэмжилт, ISO 717-1 Rw(C;Ctr);
   wall   — олон давхар хана: U (EN ISO 6946), температурын тархалт, Глазерын арга (EN ISO 13788), халуун хайрцаг;
   ir     — дулааны камер: ε ба ойсон температурын нөлөө, дулааны гүүр (ψ), H = ΣUA + Σψl + 0.34nV, шинэчлэл;
   shade  — нарны зам (47.9° хө), халхавчийн сүүдэр, ASHRAE цэлмэг тэнгэрийн загвараар сар бүрийн нарны орлого.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; макетуудын масштабыг туршилт бүрт заасан. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const nf = (v, d) => { if (v == null || !isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const grp = (v) => (isFinite(v) ? Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ") : "—");
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgbHex = (r, g, b) => "#" + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
const mixc = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return rgbHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); };
// ойлтын коэффициентоос (шугаман) sRGB саарал өнгө
const greyRho = (rho, tint = "#ffffff") => { const v = Math.pow(clamp(rho, 0.02, 0.98), 1 / 2.2), t = hex2rgb(tint); return rgbHex(v * t[0], v * t[1], v * t[2]); };
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
function ctex(cv) { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
// cplane(w, h, pxW, {H, alpha, lit, side2}) → {mesh, cv, ctx, W, H, refresh()} — канвас бүхий хавтгай (+z тийш харна)
function cplane(w, h, W, o = {}) {
  const H = o.H || Math.round(W * h / w), cv = canvas(W, H), ctx = cv.getContext("2d"), tex = ctex(cv);
  const mat = o.lit ? new T.MeshStandardMaterial({ map: tex, roughness: 0.85, transparent: !!o.alpha, depthWrite: !o.alpha })
    : new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.alpha, depthWrite: !o.alpha, side: o.side2 ? T.DoubleSide : T.FrontSide });
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat); if (o.alpha) mesh.renderOrder = 3;
  return { mesh, cv, ctx, W, H, tex, mat, refresh() { tex.needsUpdate = true; } };
}
// kill(obj) — үзэгдлээс авч геометр/материалыг чөлөөлнө (параметр өөрчлөгдөхөд дахин барихад)
function kill(g) { if (!g) return; g.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// Нэгж хайрцаг (суурь y=0) ба span — AABB-д сунгаж байрлуулна (кадр бүрд геометр үүсгэхгүй)
const ubox = (X, c, o) => X.box(1, 1, 1, c, o);
function span(m, x0, x1, y0, y1, z0, z1) { m.scale.set(Math.max(1e-4, x1 - x0), Math.max(1e-4, y1 - y0), Math.max(1e-4, z1 - z0)); m.position.set((x0 + x1) / 2, y0, (z0 + z1) / 2); return m; }
// put(X, obj) — X.g-д байрлалыг нь хэвээр нэмнэ (X.add(o) байрлалыг (0,0,0) болгодог тул span-ийн дараа үүнийг хэрэглэнэ)
const put = (X, o) => { X.g.add(o); return o; };
// Өөрийн (өнгө нь өөрчлөгддөг) материал
function omat(X, hex, o = {}) {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.75, metalness: o.m ?? 0 });
  if (o.op != null && o.op < 1) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side2) m.side = T.DoubleSide;
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  m.userData.hex = hex; return m;
}
function scol(X, m, hex) { if (m.userData.hex !== hex) { m.userData.hex = hex; m.color.copy(X.col(hex)); } }
/* ---------- өнгөний шкал (LUT) ---------- */
function mkRamp(stops) {
  const lut = new Uint8Array(768), S = stops.map(([t, h]) => [t, hex2rgb(h)]);
  for (let i = 0; i < 256; i++) { const t = i / 255; let k = 1; while (k < S.length - 1 && S[k][0] < t) k++; const [t0, a] = S[k - 1], [t1, b] = S[k], f = clamp((t - t0) / ((t1 - t0) || 1), 0, 1); for (let c = 0; c < 3; c++) lut[i * 3 + c] = Math.round(a[c] + (b[c] - a[c]) * f); }
  return lut;
}
const RAMP = mkRamp([[0, "#22307a"], [0.2, "#1f6fd1"], [0.4, "#1fb3a8"], [0.6, "#7ccf3c"], [0.8, "#f6d31f"], [1, "#e4412b"]]);
const IRON = mkRamp([[0, "#05031a"], [0.16, "#2c0b6b"], [0.36, "#8a1c87"], [0.56, "#d8365e"], [0.74, "#f6802a"], [0.9, "#fbd23c"], [1, "#fffbe2"]]);
const lutHex = (lut, t) => { const i = clamp(Math.round(t * 255), 0, 255) * 3; return rgbHex(lut[i], lut[i + 1], lut[i + 2]); };
// field(nx, ny) — жижиг канвас (тор = пиксел); paint(F, lo, hi, lut, w, h) → draw(c, x, y, w, h) томруулж (гөлгөр) зурна
function field(nx, ny) {
  const cv = canvas(nx, ny), ctx = cv.getContext("2d"), img = ctx.createImageData(nx, ny);
  let uw = nx, uh = ny;
  return { cv, nx, ny,
    paint(F, lo, hi, lut, w = nx, h = ny) { const d = img.data, k = 255 / ((hi - lo) || 1); uw = Math.min(w, nx); uh = Math.min(h, ny);
      for (let j = 0; j < uh; j++) for (let i = 0; i < uw; i++) { const v = F[j * w + i], t = clamp(Math.round(((Number.isFinite(v) ? v : lo) - lo) * k), 0, 255) * 3, o = (j * nx + i) * 4; d[o] = lut[t]; d[o + 1] = lut[t + 1]; d[o + 2] = lut[t + 2]; d[o + 3] = 255; }
      ctx.putImageData(img, 0, 0); },
    draw(c, x, y, w, h) { c.imageSmoothingEnabled = true; c.drawImage(cv, 0, 0, uw, uh, x, y, w, h); } };
}
// iso(c, F, nx, ny, lev, X(i), Y(j)) — изолини (marching squares); торын цэгүүд нүдний төвд. Буцаах: шугамын дунд цэгүүд [x,y,…]
function iso(c, F, nx, ny, lev, Xf, Yf) {
  const mids = [], q = [0, 0, 0, 0, 0, 0, 0, 0];
  c.beginPath();
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = F[j * nx + i], b = F[j * nx + i + 1], d = F[(j + 1) * nx + i], e = F[(j + 1) * nx + i + 1];
    let n = 0;
    if ((a < lev) !== (b < lev)) { const t = (lev - a) / (b - a); q[n++] = i + t; q[n++] = j; }
    if ((b < lev) !== (e < lev)) { const t = (lev - b) / (e - b); q[n++] = i + 1; q[n++] = j + t; }
    if ((d < lev) !== (e < lev)) { const t = (lev - d) / (e - d); q[n++] = i + t; q[n++] = j + 1; }
    if ((a < lev) !== (d < lev)) { const t = (lev - a) / (d - a); q[n++] = i; q[n++] = j + t; }
    const seg = (k0, k1) => { const x0 = Xf(q[k0]), y0 = Yf(q[k0 + 1]), x1 = Xf(q[k1]), y1 = Yf(q[k1 + 1]); c.moveTo(x0, y0); c.lineTo(x1, y1); if (mids.length < 400) mids.push((x0 + x1) / 2, (y0 + y1) / 2); };
    if (n === 4) seg(0, 2);
    else if (n === 8) { const cen = (a + b + d + e) / 4; if ((cen < lev) === (a < lev)) { seg(0, 2); seg(4, 6); } else { seg(0, 6); seg(2, 4); } }
  }
  c.stroke(); return mids;
}
/* ---------- 2D канвас ---------- */
const FN = "Manrope, system-ui, sans-serif";
function tx(c, s, x, y, o = {}) { // o.mw — хамгийн их өргөн (px): урт мөрийг багасгаж багтаана
  let fz = o.s || 15; c.font = `${o.w || 600} ${fz}px ${FN}`; if (o.mw) { const m = c.measureText(String(s)).width; if (m > o.mw) { fz *= o.mw / m; c.font = `${o.w || 600} ${fz}px ${FN}`; } }
  c.fillStyle = o.c || "#0f172a"; c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillText(String(s), x, y); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// Дэлгэц / график зурах жижиг хүрээ: pane(c, x, y, w, h, xr, yr) → {X(v), Y(v)} ба тэнхлэг
function axes(c, x, y, w, h, xr, yr, o = {}) {
  const Xf = (v) => x + (v - xr[0]) / (xr[1] - xr[0]) * w, Yf = (v) => y + h - (v - yr[0]) / (yr[1] - yr[0]) * h;
  c.strokeStyle = o.grid || "rgba(148,163,184,.25)"; c.lineWidth = 1;
  const fs = o.fs || 12, col = o.tc || "#94a3b8";
  for (const v of o.xt || []) { c.beginPath(); c.moveTo(Xf(v), y); c.lineTo(Xf(v), y + h); c.stroke(); tx(c, o.xf ? o.xf(v) : v, Xf(v), y + h + fs * 0.95, { s: fs, c: col, a: "center" }); }
  for (const v of o.yt || []) { c.beginPath(); c.moveTo(x, Yf(v)); c.lineTo(x + w, Yf(v)); c.stroke(); tx(c, o.yf ? o.yf(v) : v, x - 5, Yf(v), { s: fs, c: col, a: "right" }); }
  c.strokeStyle = o.ax || "#64748b"; c.lineWidth = 1.5; c.strokeRect(x, y, w, h);
  return { X: Xf, Y: Yf };
}
const OCT = [125, 250, 500, 1000, 2000, 4000], OCTN = ["125", "250", "500", "1к", "2к", "4к"];
// ISO 717-1 (октав): лавлах муруй 125…2000 Гц, спектр №1 (C) ба №2 (Ctr)
const REF717 = [36, 45, 52, 55, 56], SP1 = [-21, -14, -8, -5, -4], SP2 = [-14, -10, -7, -4, -6];
function rw717(R) { // R — 125…2000 Гц-ийн 5 утга → {Rw, C, Ctr, sh}
  let sh = -40; for (let s = 40; s >= -40; s--) { let u = 0; for (let i = 0; i < 5; i++) u += Math.max(0, REF717[i] + s - R[i]); if (u <= 10.0) { sh = s; break; } }
  const Rw = 52 + sh; let a = 0, b = 0; for (let i = 0; i < 5; i++) { a += 10 ** ((SP1[i] - R[i]) / 10); b += 10 ** ((SP2[i] - R[i]) / 10); }
  return { Rw, C: Math.round(-10 * Math.log10(a) - Rw), Ctr: Math.round(-10 * Math.log10(b) - Rw), sh };
}
const BP = {};

/* ======================= day — байгалийн гэрлийн коэффициент ======================= */
BP.day = (X) => {
  const p = X.p, S = 0.5, TW = 0.3, DOBS = 10, HR = 3.0, WP = 0.85, FF = 0.8, MD = 0.9, NX = 26, NZ = 16, YB = 0.1, YF = 0.2, XC = 1.5, DFMAX = 8;
  const USE = { cls: ["Анги танхим", 1.5, 2.0], off: ["Оффис, ажлын өрөө", 1.0, 2.0], res: ["Орон сууцны зочны өрөө", 0.5, 1.5] };
  const ORI = { S: ["Өмнө", 0], SE: ["Зүүн өмнө", -45], E: ["Зүүн", -90], N: ["Хойд", 180], W: ["Баруун", 90], SW: ["Баруун өмнө", 45] };
  const CT = [[0, 39], [10, 35], [20, 31], [30, 25], [40, 20], [50, 14], [60, 10], [70, 7], [80, 5]];
  const Cof = (a) => { for (let i = 1; i < CT.length; i++) if (a <= CT[i][0]) return lerp(CT[i - 1][1], CT[i][1], (a - CT[i - 1][0]) / 10); return 5; };
  const tmp = [0, 0], F = new Float32Array(NX * NZ), FLD = field(NX, NZ);
  let G = null, dirty = true, sweep = null, probeX = 3, nRec = 0, swept = false;

  /* ---- 3D: огтлолтой макет М 1:20 ---- */
  const base = X.add(ubox(X, "#ece6da", { r: 0.9 })); X.tag(base, "Макетын суурь (М 1:20)");
  const wallM = omat(X, "#d8d3c9", { r: 0.85 }), floorM = omat(X, "#a39276", { r: 0.8 }), ceilM = omat(X, "#f5f3ee", { op: 0.16, r: 0.9 });
  const floor = X.add(ubox(X, floorM)), backW = X.add(ubox(X, wallM)), endW = X.add(ubox(X, wallM)), ceil = X.add(ubox(X, ceilM));
  const wS = X.add(ubox(X, wallM)), wH = X.add(ubox(X, wallM)), wJ1 = X.add(ubox(X, wallM)), wJ2 = X.add(ubox(X, wallM));
  [backW, endW, wS, wH, wJ1, wJ2].forEach((m) => X.tag(m, "Хана — ойлтын коэффициент ρ_хана"));
  X.tag(floor, "Шал — ойлтын коэффициент ρ_шал"); X.tag(ceil, "Тааз (ил тод харуулсан) — ρ_тааз");
  const glass = X.add(ubox(X, X.glass())); glass.renderOrder = 2; X.tag(glass, "Цонхны шил — гэрэл нэвтрүүлэлт τ");
  const frames = Array.from({ length: 8 }, () => X.add(ubox(X, "#475569", { r: 0.4, m: 0.3 })));
  const obs = X.add(ubox(X, "#c4bdb0", { r: 0.9 })); X.tag(obs, "Эсрэг талын барилга (10 м зайд) — саадын өнцөг");
  const obsF = cplane(1, 1, 256, { H: 512, lit: true }); obsF.mesh.rotation.y = Math.PI / 2; X.add(obsF.mesh);
  const map = cplane(1, 1, 512, { H: 320 }); map.mesh.rotation.x = -Math.PI / 2; X.add(map.mesh); X.tag(map.mesh, "Ажлын гадаргуу (0.85 м) — БГК-ийн өнгөт зураг");
  const lux = new T.Group(); X.add(lux);
  lux.add(X.cyl(0.018, 0.018, WP * S - 0.04, "#475569", { m: 0.6 }));
  const lh = X.cyl(0.07, 0.08, 0.04, "#1f2937"); lh.position.y = WP * S - 0.04; lux.add(lh);
  const cell = X.sphere(0.05, "#f8fafc", { seg: 14 }); cell.scale.y = 0.45; cell.position.y = WP * S; lux.add(cell);
  const lbx = X.rbox(0.24, 0.07, 0.15, 0.02, "#f59e0b"); lbx.position.set(0.2, 0, 0.16); lux.add(lbx);
  X.tag(lux, "Люксметр (косинус засвартай фотоэлемент) — байрлалыг гулсуураар");
  const pole = X.add(X.cyl(0.02, 0.02, 1, "#64748b", { m: 0.6 })), oCell = X.add(X.sphere(0.06, "#f8fafc", { seg: 14 })); oCell.scale.y = 0.5;
  X.tag(pole, "Гадна люксметр — саадгүй хэвтээ гэрэлтүүлэг E_гадна");
  const comp = new T.Group(); X.add(comp); comp.add(X.cyl(0.42, 0.42, 0.03, "#f8fafc"));
  const arrG = new T.Group(); comp.add(arrG);
  const arr = new T.Mesh(new T.ConeGeometry(0.08, 0.5, 12), X.mat("#dc2626")); arr.rotation.z = -Math.PI / 2; arr.position.set(0.17, 0.07, 0); arrG.add(arr);
  const nT = X.text("Х", { w: 0.2, size: 64, color: "#dc2626" }); nT.rotation.x = -Math.PI / 2; nT.position.set(0.56, 0.05, 0); arrG.add(nT);
  X.tag(comp, "Луужин — цонхны чиглэл (CIE бүрхэг тэнгэрт DF чиглэлээс хамаарахгүй)");
  const leg = cplane(6.6, 1.55, 1024); leg.mesh.rotation.x = -Math.PI / 2; X.add(leg.mesh, 0.2, YB + 0.004, 2.55);
  const lbWin = X.label("", [0, 0, 0]), lbObs = X.label("", [0, 0, 0]), lbLux = X.label("", [0, 0, 0], { cls: "big" }), lbOut = X.label("", [0, 0, 0]);

  /* ---- геометр, тооцоо (метрээр; өрөөний дотор: x — цонхноос гүн рүү, y — шалнаас, z — өргөн) ---- */
  function geom() {
    const D = p.D, W = p.W, ww = clamp(p.ww, 0.4, W - 0.3), sill = clamp(p.sill, 0, HR - 0.75), head = Math.min(HR - 0.15, sill + p.wh), wh = head - sill;
    const thO = p.obs, ywm = (sill + head) / 2, Htop = thO > 0.5 ? ywm + DOBS * Math.tan(thO * DEG) : -1;
    G = { D, W, ww, sill, head, wh, thO, Htop, ywm };
  }
  // Цэг (px, py, pz)-ийн SC ба ERC (харьцаа): цонхны нүхийг 14×10 талбайд хувааж CIE тэнгэрийн гэрэлтэлтийг интегралчилна
  function skyAt(px, py, pz, out) {
    const { ww, sill, head, Htop } = G, z1 = -ww / 2, z2 = ww / 2, NA = 14, NB = 10, dz = ww / NA, dy = (head - sill) / NB, dA = dz * dy;
    let sc = 0, erc = 0; px = Math.max(0.03, px);
    const lam = (px + TW) / px, lo = (px + TW + DOBS) / px;
    for (let a = 0; a < NA; a++) { const qz = z1 + (a + 0.5) * dz, vz = qz - pz;
      for (let b = 0; b < NB; b++) { const qy = sill + (b + 0.5) * dy, vy = qy - py; if (vy <= 0) continue;
        const r2 = px * px + vy * vy + vz * vz, r = Math.sqrt(r2), sg = vy / r, cb = px / r;
        const oz = pz + vz * lam, oy = py + vy * lam; if (oz < z1 || oz > z2 || oy < sill || oy > head) continue; // хананы зузаан (reveal)
        const dE = (1 + 2 * sg) / 3 * sg * cb * dA / r2;
        if (Htop > 0 && py + vy * lo < Htop) erc += 0.2 * dE; else sc += dE; } }
    const Eh = 7 * Math.PI / 9; out[0] = sc / Eh; out[1] = erc / Eh; return out;
  }
  function irc() {
    const { D, W, ww, wh, sill, head, thO } = G, Aw = ww * wh * FF, Af = D * W, Awall = 2 * HR * (D + W), A = 2 * Af + Awall;
    const Rav = (Af * p.rf + Af * p.rc + (Awall - ww * wh) * p.rw + ww * wh * 0.1) / A, hm = (sill + head) / 2, per = 2 * D + W;
    const Rfw = (Af * p.rf + per * hm * p.rw) / (Af + per * hm), Rcw = (Af * p.rc + per * (HR - hm) * p.rw) / (Af + per * (HR - hm));
    return { irc: Aw * p.tau * MD / (A * (1 - Rav)) * (Cof(thO) * Rfw + 5 * Rcw), Rav, A, Aw, Rfw, Rcw };
  }
  const dfAt = (x, z) => { skyAt(x, WP, z, tmp); return (tmp[0] + tmp[1]) * p.tau * FF * MD * 100 + G.I.irc; };
  function compute() {
    geom(); const { D, W } = G, k = p.tau * FF * MD * 100; G.I = irc();
    let sum = 0, mn = 1e9, mx = 0, n2 = 0, nNo = 0;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      skyAt((i + 0.5) * D / NX, WP, -W / 2 + (j + 0.5) * W / NZ, tmp);
      const df = (tmp[0] + tmp[1]) * k + G.I.irc; F[j * NX + i] = df; sum += df; mn = Math.min(mn, df); mx = Math.max(mx, df); if (df >= 2) n2++; if (tmp[0] <= 1e-7) nNo++;
    }
    const n = NX * NZ; G.avg = sum / n; G.min = mn; G.max = mx; G.u0 = mn / Math.max(1e-6, G.avg); G.f2 = n2 / n; G.noSky = nNo / n;
    G.lit = p.tau * G.I.Aw * (90 - G.thO) * MD / (G.I.A * (1 - G.I.Rav * G.I.Rav));
    G.far = dfAt(D - 1, 0); // СНиП: арын хананаас 1 м
    const pts = []; for (let x = 0.25; x <= D - 0.249; x += 0.25) pts.push([+x.toFixed(2), +dfAt(x, 0).toFixed(3)]);
    X.plotSet(0, pts); X.chartCfg({ xr: [0, D], lines: [{ y: 2, n: "DF̄ ≥ 2 % (BRE/EN 17037)", c: "#16a34a" }, { y: USE[p.use][1], n: "КЕО_min " + USE[p.use][1] + " %", c: "#f59e0b" }] });
    layout(); drawMap(); drawLegend();
  }

  /* ---- 3D байрлуулалт ---- */
  let xw = 0, xe = 0;
  function layout() {
    const { D, W, ww, sill, head, Htop, ywm } = G, s = S, t = TW * s, hz = W * s / 2, top = YF + HR * s;
    xw = XC - D * s / 2; xe = XC + D * s / 2;
    scol(X, wallM, greyRho(p.rw, "#f6efe3")); scol(X, floorM, greyRho(p.rf, "#e2c9a3")); scol(X, ceilM, greyRho(p.rc, "#fbf8f2"));
    span(floor, xw - t, xe + t, YB, YF, -hz - t, hz);
    span(backW, xw - t, xe + t, YF, top, -hz - t, -hz); span(endW, xe, xe + t, YF, top, -hz, hz);
    span(wS, xw - t, xw, YF, YF + sill * s, -hz, hz); span(wH, xw - t, xw, YF + head * s, top, -hz, hz);
    span(wJ1, xw - t, xw, YF + sill * s, YF + head * s, -hz, -ww * s / 2); span(wJ2, xw - t, xw, YF + sill * s, YF + head * s, ww * s / 2, hz);
    span(ceil, xw - t, xe + t, top, top + 0.05, -hz - t, hz);
    const g0 = xw - t / 2 - 0.006, g1 = xw - t / 2 + 0.006, y0 = YF + sill * s, y1 = YF + head * s, z0 = -ww * s / 2, z1 = ww * s / 2, fw = 0.035;
    span(glass, g0, g1, y0, y1, z0, z1);
    const f0 = xw - t / 2 - 0.022, f1 = xw - t / 2 + 0.022;
    span(frames[0], f0, f1, y0, y0 + fw, z0, z1); span(frames[1], f0, f1, y1 - fw, y1, z0, z1); span(frames[2], f0, f1, y0, y1, z0, z0 + fw); span(frames[3], f0, f1, y0, y1, z1 - fw, z1);
    const nm = clamp(Math.round(ww / 0.9) - 1, 0, 3);
    for (let i = 0; i < 3; i++) { const f = frames[4 + i]; f.visible = i < nm; if (i < nm) { const zc = lerp(z0, z1, (i + 1) / (nm + 1)); span(f, f0, f1, y0, y1, zc - fw / 2, zc + fw / 2); } }
    const yt = lerp(y0, y1, 0.74); span(frames[7], f0, f1, yt - fw / 2, yt + fw / 2, z0, z1);
    map.mesh.position.set(XC, YF + WP * s + 0.004, 0); map.mesh.scale.set(D * s, W * s, 1);
    const xo = xw - t - DOBS * s; obs.visible = obsF.mesh.visible = Htop > 0;
    if (Htop > 0) { const hT = YF + Htop * s; span(obs, xo - 3 * s, xo, YB, hT, -3.2, 3.2); obsF.mesh.position.set(xo + 0.006, (YB + hT) / 2, 0); obsF.mesh.scale.set(6.4, hT - YB, 1); drawObs(Htop + YF / s); lbObs.pos[0] = xo - 0.05; lbObs.pos[1] = hT + 0.2; lbObs.pos[2] = 2.9; }
    lbObs.show(Htop > 0);
    span(base, Math.min(xo - 3 * s, xw - t) - 0.35, Math.max(xe + t + 1.3, 3.8), 0, YB, -3.3, 3.3);
    span(pole, xe + t + 0.55, xe + t + 0.59, YB, top + 0.5, -2.4, -2.36); oCell.position.set(xe + t + 0.57, top + 0.52, -2.38);
    lbOut.pos[0] = xe + t + 0.57; lbOut.pos[1] = top + 0.78; lbOut.pos[2] = -2.38;
    comp.position.set(xe + t + 0.85, YB, 1.75);
    const ga = ORI[p.ori][1] * DEG, ang = -(Math.PI - ga), nx = -Math.cos(ang), nz = Math.sin(ang); // хойд зүгийн чиглэл (цонхны гадна нормаль −x)
    arrG.rotation.y = Math.atan2(-nz, nx);
    lbWin.pos[0] = xw - t - 0.2; lbWin.pos[1] = YF + head * s + 0.32; lbWin.pos[2] = -ww * s / 4;
    void ywm;
  }
  function drawObs(hTot) {
    const c = obsF.ctx, W = obsF.W, H = obsF.H, n = clamp(Math.round(hTot / 3), 1, 12), cols = 8;
    c.fillStyle = "#d3ccbf"; c.fillRect(0, 0, W, H);
    for (let r = 0; r < n; r++) for (let k = 0; k < cols; k++) { const cw = W / cols, rh = H / n; c.fillStyle = "#56677c"; c.fillRect(k * cw + cw * 0.24, r * rh + rh * 0.28, cw * 0.52, rh * 0.42); c.fillStyle = "#e8e3d8"; c.fillRect(k * cw + cw * 0.2, r * rh + rh * 0.7, cw * 0.6, rh * 0.05); }
    obsF.refresh();
  }
  function drawMap() {
    const c = map.ctx, Wc = map.W, Hc = map.H; FLD.paint(F, 0, DFMAX, RAMP); FLD.draw(c, 0, 0, Wc, Hc);
    const Xf = (i) => (i + 0.5) * Wc / NX, Yf = (j) => (j + 0.5) * Hc / NZ;
    c.lineCap = "round";
    c.setLineDash([12, 9]); c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,.9)"; iso(c, F, NX, NZ, 1, Xf, Yf);
    c.setLineDash([]); c.lineWidth = 5; c.strokeStyle = "#ffffff"; iso(c, F, NX, NZ, 2, Xf, Yf);
    c.lineWidth = 4; c.strokeStyle = "#111827"; iso(c, F, NX, NZ, 5, Xf, Yf);
    c.strokeStyle = "rgba(15,23,42,.35)"; c.lineWidth = 1.5; for (let m = 1; m < G.D; m++) { const x = m / G.D * Wc; c.beginPath(); c.moveTo(x, Hc - 16); c.lineTo(x, Hc); c.stroke(); }
    map.refresh();
  }
  function drawLegend() {
    const c = leg.ctx, W = leg.W, H = leg.H; c.clearRect(0, 0, W, H); c.fillStyle = "#fbfaf7"; rr(c, 4, 4, W - 8, H - 8, 18); c.fill(); c.strokeStyle = "#cbd5e1"; c.lineWidth = 3; c.stroke();
    tx(c, "Байгалийн гэрлийн коэффициент DF, %  (CIE бүрхэг тэнгэр)", 28, 34, { s: 27, w: 800 });
    const x0 = 28, x1 = 640, y0 = 62, bh = 40;
    for (let i = 0; i < 256; i++) { c.fillStyle = lutHex(RAMP, i / 255); c.fillRect(x0 + (x1 - x0) * i / 256, y0, (x1 - x0) / 256 + 1, bh); }
    c.strokeStyle = "#475569"; c.lineWidth = 2; c.strokeRect(x0, y0, x1 - x0, bh);
    for (let v = 0; v <= DFMAX; v++) { const x = x0 + (x1 - x0) * v / DFMAX; c.fillStyle = "#0f172a"; c.fillRect(x - 1, y0 + bh, 2, 9); tx(c, v + (v === DFMAX ? "+" : ""), x, y0 + bh + 26, { s: 24, w: 700, a: "center" }); }
    const lx = 680; c.lineCap = "round";
    const ln = (y, col, w, dash, t) => { c.setLineDash(dash); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(lx, y); c.lineTo(lx + 60, y); c.stroke(); c.setLineDash([]); tx(c, t, lx + 74, y, { s: 23, w: 700 }); };
    c.fillStyle = "#8391a7"; c.fillRect(lx - 8, 54, 80, 112);
    ln(72, "#ffffff", 6, [], "DF = 2 %"); ln(108, "#ffffff", 4, [12, 9], "DF = 1 %"); ln(144, "#111827", 5, [], "DF = 5 %");
    if (G) tx(c, `DF̄ = ${nf(G.avg, 2)} %   DFmin = ${nf(G.min, 2)} %   U₀ = ${nf(G.u0, 2)}   ≥2 %: ${nf(G.f2 * 100, 0)} % талбай   М 1:20`, 28, 206, { s: 25, w: 700, c: "#1e293b" });
    leg.refresh();
  }

  /* ---- люксметр ---- */
  const probeTarget = () => clamp(sweep ? sweep.xs[Math.min(sweep.i, sweep.xs.length - 1)] : p.xp, 0.3, G.D - 0.2);
  const luxAt = (x) => dfAt(x, 0) / 100 * p.eout;
  function record(x, auto) {
    const dfc = dfAt(x, 0), Ein = Math.max(0, dfc / 100 * p.eout * (1 + X.noise(0.015))), Eo = p.eout * (1 + X.noise(0.008)), dfm = Ein / Eo * 100;
    X.row([+x.toFixed(2), Math.round(Ein), Math.round(Eo), +dfm.toFixed(2), +dfc.toFixed(2)]); X.plot(1, +x.toFixed(2), +dfm.toFixed(3));
    nRec++; if (nRec >= 3) X.step(3); if (!auto) X.note(`x = ${nf(x, 2)} м: E = ${grp(Ein)} лк → DF = ${nf(dfm, 2)} %`);
  }
  function evaluate() {
    const u = USE[p.use], okA = G.avg >= u[2], okM = G.far >= u[1];
    const dev = Math.abs(G.avg - G.lit) / Math.max(0.01, G.lit) * 100;
    X.result(`<b>${u[0]}</b>: тооцооны торын дундаж <b>DF̄ = ${nf(G.avg, 2)} %</b> (Littlefair: ${nf(G.lit, 2)} %, зөрүү ${nf(dev, 0)} %), DF<sub>min</sub> = ${nf(G.min, 2)} %, U₀ = ${nf(G.u0, 2)}; ${nf(G.f2 * 100, 0)} % талбайд DF ≥ 2 %. ` +
      `Арын хананаас 1 м-т КЕО = ${nf(G.far, 2)} % ${okM ? "≥" : "<"} ${u[1]} % (СНиП 23-05-95) — ${okM ? "<b>хангана</b>" : "<b>хангахгүй</b>"}; дундаж ${okA ? "≥" : "<"} ${u[2]} % зорилт. ` +
      (okA && okM ? "Цонхны хэмжээ хангалттай." : G.thO > 25 ? "Саадын өнцөг их — цонхыг өндөрсгөх (толгойн өндөр), ойлтыг нэмэгдүүлэх, эсвэл τ өндөр шил сонгоно." : "Цонхыг өргөсгөх/өндөрсгөх, гадаргууг цайвар болгох (ρ↑) эсвэл өрөөний гүнийг багасгана."));
    X.step(5);
  }

  const I = {
    title: "Байгалийн гэрлийн коэффициент (DF/КЕО) — огтлолтой макет, CIE бүрхэг тэнгэр",
    goal: "Хажуугийн цонхтой өрөөний ажлын гадаргуу дээрх БГК-ийн тархалтыг CIE бүрхэг тэнгэрийн загвараар (SC + ERC + IRC) тооцож, люксметрээр шалгаж, цонхны хэмжээ, ойлт, саадын нөлөөг үнэлэн нормтой харьцуулах.",
    kit: ["Өрөөний огтлолтой макет М 1:20 (солигддог цонхны хавтан, хананы хавтан)", "Хиймэл тэнгэр (толин хайрцаг) — CIE бүрхэг тэнгэрийн гэрэлтэлт", "Люксметр 2 ш (дотор ба гадна, 0.1–200 000 лк, косинус засвартай)", "Ойлтын коэффициентын жишиг хавтангууд (ρ 0.1–0.9)", "Эсрэг барилгын блок (саадын өнцөг 0–60°)", "Тооцооны тор 26 × 16 цэг, ажлын гадаргуу 0.85 м"],
    theory: "<p><b>Байгалийн гэрлийн коэффициент</b> (БГК, DF; ОХУ-ын нормд КЕО) — бүрхэг тэнгэрийн үед өрөөний цэг дээрх гэрэлтүүлгийг саадгүй гадна хэвтээ гэрэлтүүлэгт харьцуулсан харьцаа: <b>DF = E<sub>дотор</sub>/E<sub>гадна</sub>·100 %</b>. Нар, цаг, улирлаас хамаардаггүй тул цонхны хэмжээг үнэлэх үндсэн үзүүлэлт.</p>" +
      "<p>CIE стандарт бүрхэг тэнгэр: <b>L(γ) = L<sub>z</sub>(1 + 2 sin γ)/3</b> (γ — тэнгэрийн цэгийн өндрийн өнцөг), саадгүй хэвтээ гэрэлтүүлэг <b>E<sub>h</sub> = 7πL<sub>z</sub>/9</b>. Тэнгэр тэгш хэмтэй тул DF цонхны чиглэлээс хамаарахгүй (чиглэл нь нарны шууд гэрэл, инсоляцад нөлөөлнө).</p>" +
      "<p><b>DF = (SC + ERC)·τ·k<sub>хүрээ</sub>·M + IRC</b>. Тэнгэрийн бүрэлдэхүүн SC-г цонхны нүхийг 14×10 талбайд хувааж тоон интегралаар бодно: <b>SC = Σ L(γ)·sin γ·cos β·ΔA / (r²·E<sub>h</sub>)</b>; хананы зузаан (0.3 м) туяаг хаавал тооцохгүй. Эсрэг барилгад тусах туяа: ERC ≈ 0.2·(тухайн хэсэг тэнгэр байсан бол өгөх SC). k<sub>хүрээ</sub> = 0.8, бохирдлын коэффициент M = 0.9.</p>" +
      "<p>Дотоод ойлтын бүрэлдэхүүн (BRE split-flux): <b>IRC = τ·W·M / [A(1 − R)] · (C·R<sub>fw</sub> + 5·R<sub>cw</sub>)</b> % (эх томьёоны 0.85 нь тунгалаг шилний τ — өөр шилэнд τ-оор орлуулна), W — шилний цэвэр талбай, A — өрөөний бүх гадаргуу, R — талбайгаар жигнэсэн дундаж ойлт, R<sub>fw</sub>/R<sub>cw</sub> — цонхны дунд өндрөөс доош/дээшх гадаргуугийн дундаж ойлт, C — саадын өнцгөөс хамаарах коэффициент (0° → 39, 20° → 31, 40° → 20).</p>" +
      "<p>Дундаж БГК-ийн шалгах томьёо (Littlefair, BRE): <b>DF̄ = τ·A<sub>w</sub>·θ·M / [A(1 − R²)]</b>, θ — цонхны төвөөс харагдах тэнгэрийн босоо өнцөг (90° − саадын өнцөг), A<sub>w</sub> — шилний цэвэр талбай.</p>" +
      "<p><b>Шалгуур.</b> BRE / EN 17037: DF̄ ≥ 2 % — хангалттай, ≥ 5 % — маш сайн гэрэлтэй (харин дулааны алдагдал, хэт халалтыг шалгана). СНиП 23-05-95 (хажуугийн гэрэлтүүлэг) КЕО<sub>min</sub> — цонхноос хамгийн хол хананаас 1 м-т: анги 1.5 %, оффис 1.0 %, орон сууц 0.5 %. Жигд байдал U₀ = DF<sub>min</sub>/DF̄. Цонх/шалны харьцаа ойролцоогоор 1:5–1:8.</p>",
    safety: "Хиймэл тэнгэрийн толин хайрцагт орохын өмнө гэрэлтүүлэгчийг унтраана; толин гадаргууд хүрэхгүй. Макет зүсэх хутга, цавууг болгоомжтой хэрэглэнэ. Люксметрийн фотоэлементийг шууд нарны гэрэлд удаан байлгахгүй.",
    steps: ["Өрөөний гүн, өргөн, цонхны өргөн / өндөр / тавцангийн өндрийг тохируулна", "Хана, тааз, шалны ойлтын коэффициент, шилний τ, эсрэг барилгын саадын өнцгийг оруулна", "Ажлын гадаргуу дээрх БГК-ийн өнгөт зураг, 1–2–5 %-ийн изолинийг судална", "Люксметрийг цонхноос өөр зайд байрлуулж ≥ 3 цэгт хэмжиж бүртгэнэ", "«Профиль хэмжих» — төв тэнхлэгийн дагуух хэмжилтийг тооцооны муруйтай харьцуулна", "«Дүгнэх» — DF̄-ийг Littlefair-ийн томьёотой харьцуулж, нормоор үнэлнэ"],
    params: [
      { k: "D", n: "Өрөөний гүн", u: "м", min: 3, max: 9, step: 0.5, v: 6 },
      { k: "W", n: "Өрөөний өргөн", u: "м", min: 3, max: 7, step: 0.5, v: 5 },
      { k: "ww", n: "Цонхны өргөн", u: "м", min: 0.6, max: 6.6, step: 0.1, v: 2.4 },
      { k: "wh", n: "Цонхны өндөр", u: "м", min: 0.6, max: 2.4, step: 0.1, v: 1.8 },
      { k: "sill", n: "Цонхны тавцангийн өндөр", u: "м", min: 0, max: 1.5, step: 0.05, v: 0.9 },
      { k: "ori", n: "Цонхны чиглэл", opts: Object.entries(ORI).map(([k, v]) => [k, v[0]]), v: "S" },
      { k: "rw", n: "Хананы ойлт ρ", min: 0.2, max: 0.85, step: 0.05, v: 0.6 },
      { k: "rc", n: "Таазны ойлт ρ", min: 0.5, max: 0.9, step: 0.05, v: 0.8 },
      { k: "rf", n: "Шалны ойлт ρ", min: 0.1, max: 0.5, step: 0.05, v: 0.3 },
      { k: "tau", n: "Шилний гэрэл нэвтрүүлэлт τ", min: 0.4, max: 0.9, step: 0.01, v: 0.7 },
      { k: "obs", n: "Эсрэг барилгын саадын өнцөг", u: "°", min: 0, max: 60, step: 1, v: 20 },
      { k: "eout", n: "Гадна хэвтээ гэрэлтүүлэг", u: "лк", min: 5000, max: 25000, step: 500, v: 10000 },
      { k: "xp", n: "Люксметр — цонхноос зай", u: "м", min: 0.3, max: 8.8, step: 0.1, v: 3 },
      { k: "use", n: "Өрөөний зориулалт", opts: Object.entries(USE).map(([k, v]) => [k, `${v[0]} (КЕО ${v[1]} %)`]), v: "cls" },
    ],
    actions: [{ k: "rec", n: "Хэмжих (бүртгэх)", icon: "rec", pri: true }, { k: "sweep", n: "Профиль хэмжих", icon: "play" }, { k: "eval", n: "Дүгнэх", icon: "check" }],
    chart: { x: "Цонхноос зай, м", y: "БГК (DF), %", type: "both", series: [{ n: "Тооцоо (төв тэнхлэг)", c: "#2563eb" }, { n: "Люксметр", c: "#e11d48" }] },
    cols: ["x, м", "E дотор, лк", "E гадна, лк", "DF хэмж., %", "DF тооц., %"],
    view: { pos: [1.0, 6.9, 9.0], target: [0.1, 1.0, 0.5] },
    reset() { sweep = null; nRec = 0; swept = false; X.plotClear(); X.clearRows(); X.result(null); dirty = true; compute(); dirty = false; probeX = probeTarget(); X.step(2); },
    onParam(k) {
      if (["D", "W", "ww", "wh", "sill"].includes(k)) X.step(0);
      if (["rw", "rc", "rf", "tau", "obs"].includes(k)) X.step(1);
      if (k !== "xp" && k !== "eout") dirty = true;
      if (k === "eout" || k === "use") drawLegend();
    },
    onAction(k) {
      if (dirty) { compute(); dirty = false; }
      if (k === "rec") record(probeTarget());
      else if (k === "sweep") { const xs = []; for (let x = 0.5; x <= G.D - 0.3; x += 0.5) xs.push(x); sweep = { xs, i: 0, t: 0 }; X.plotSet(1, []); X.act("sweep", { on: true }); }
      else if (k === "eval") evaluate();
    },
    tick(dt) {
      if (dirty) { compute(); dirty = false; }
      if (sweep) { sweep.t += dt; if (Math.abs(probeX - probeTarget()) < 0.02 && sweep.t > 0.3) { record(sweep.xs[sweep.i], true); sweep.i++; sweep.t = 0; if (sweep.i >= sweep.xs.length) { sweep = null; swept = true; X.step(4); X.act("sweep", { on: false }); X.note("Профиль бүртгэгдлээ — графикт тооцоотой харьцуулна уу"); } } }
      probeX += (probeTarget() - probeX) * Math.min(1, dt * 6);
      lux.position.set(xw + probeX * S, YF, 0);
      setL(lbLux, `Люксметр: ${grp(luxAt(probeX))} лк`); lbLux.pos[0] = xw + probeX * S; lbLux.pos[1] = YF + WP * S + 0.28; lbLux.pos[2] = 0;
      setL(lbWin, `Цонх ${nf(G.ww, 1)}×${nf(G.wh, 1)} м, τ = ${nf(p.tau, 2)}`); setL(lbObs, `Саад ${p.obs}°`); setL(lbOut, `Гадна: ${grp(p.eout)} лк`);
    },
    read: () => G ? [["DF̄ (тооцооны тор)", nf(G.avg, 2), "%"], ["DF̄ (Littlefair)", nf(G.lit, 2), "%"], ["DF min / max", `${nf(G.min, 2)} / ${nf(G.max, 1)}`, "%"], ["Жигд байдал U₀", nf(G.u0, 2)], ["DF ≥ 2 % талбай", nf(G.f2 * 100, 0), "%"], ["Тэнгэр харагдахгүй", nf(G.noSky * 100, 0), "%"], ["IRC (дотоод ойлт)", nf(G.I.irc, 2), "%"], ["Люксметр", grp(luxAt(probeX)), "лк"], ["Цонх / шал", "1 : " + nf(G.D * G.W / Math.max(0.01, G.I.Aw), 1)], ["Чиглэл", ORI[p.ori][0] + " — DF-д нөлөөгүй"]] : [],
    busy: () => !!sweep,
    snap: () => ({ sw: sweep ? sweep.i : -1, swept }),
    load(s) { if (!s) return; swept = !!s.swept; if (s.sw >= 0 && G) { const xs = []; for (let x = 0.5; x <= G.D - 0.3; x += 0.5) xs.push(x); sweep = { xs, i: Math.min(s.sw, xs.length - 1), t: 0 }; } else sweep = null; },
  };
  return I;
};

/* ======================= lamp — хиймэл гэрэлтүүлэг (люмений арга + цэгээр) ======================= */
BP.lamp = (X) => {
  const p = X.p, S = 0.55, YB = 0.1, YF = 0.18, WPH = 0.8, MAXL = 240, NG = 36;
  const LUM = {
    panel: { n: "LED хавтан 600×600 — 36 Вт, 3600 лм", s: "LED хавтан", P: 36, F: 3600, ne: 1.0, up: 0, shr: 1.5 },
    down: { n: "LED даун-лайт Ø200 — 20 Вт, 2000 лм", s: "Даун-лайт", P: 20, F: 2000, ne: 2.6, up: 0, shr: 1.0 },
    lin: { n: "LED шугаман 1.5 м — 40 Вт, 4400 лм (10 % дээш)", s: "Шугаман", P: 40, F: 4400, ne: 1.3, up: 0.1, shr: 1.6 } };
  // UF хүснэгт (CIE 52 маягийн, үйлдвэрлэгчийн каталогийн ердийн утга): K = 0.6 0.8 1 1.25 1.5 2 2.5 3 4 5
  const KS = [0.6, 0.8, 1, 1.25, 1.5, 2, 2.5, 3, 4, 5];
  const UFT = {
    panel: { hi: [.52, .61, .67, .73, .77, .83, .86, .89, .92, .94], std: [.45, .54, .60, .66, .70, .76, .80, .83, .87, .89], low: [.37, .45, .51, .57, .62, .68, .72, .76, .80, .83] },
    down: { hi: [.60, .68, .73, .78, .81, .86, .89, .91, .93, .95], std: [.55, .63, .68, .73, .77, .82, .85, .87, .90, .92], low: [.49, .57, .62, .67, .71, .77, .80, .83, .86, .88] },
    lin: { hi: [.44, .53, .59, .65, .70, .76, .80, .83, .87, .90], std: [.37, .45, .51, .57, .62, .68, .72, .76, .81, .84], low: [.30, .37, .43, .49, .53, .60, .64, .68, .73, .77] } };
  const REF = { hi: ["Цайвар (0.8 / 0.7 / 0.3)", 0.8, 0.7, 0.3], std: ["Стандарт (0.7 / 0.5 / 0.2)", 0.7, 0.5, 0.2], low: ["Бараан (0.5 / 0.3 / 0.1)", 0.5, 0.3, 0.1] };
  const USE = { cls: ["Анги", 300, 0.6, 2000], lec: ["Лекцийн танхим", 500, 0.6, 2000], off: ["Оффис: бичих, компьютер", 500, 0.6, 2500], drw: ["Зураг төслийн өрөө", 750, 0.7, 2500], cor: ["Коридор", 100, 0.4, 4000] };
  const Ed = new Float32Array(NG * NG), E = new Float32Array(NG * NG), Ed2 = new Float32Array(NG * NG), E2 = new Float32Array(NG * NG), FLD = field(NG, NG);
  let R = null, dirty = true;
  const m4 = new T.Matrix4(), q0 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3();

  /* ---- 3D: огтлолтой өрөөний макет М 1:18 ---- */
  const base = X.add(ubox(X, "#e5e2dc", { r: 0.9 })); X.tag(base, "Макетын суурь");
  const wallM = omat(X, "#cfcac0"), floorM = omat(X, "#7d7468"), ceilM = omat(X, "#f8f8f6", { op: 0.13 });
  const floor = X.add(ubox(X, floorM)), backW = X.add(ubox(X, wallM)), leftW = X.add(ubox(X, wallM)), ceil = X.add(ubox(X, ceilM));
  X.tag(backW, "Хана — ойлт ρ_хана"); X.tag(leftW, "Хана — ойлт ρ_хана"); X.tag(floor, "Шал — ойлт ρ_шал"); X.tag(ceil, "Тааз (ил тод) — ойлт ρ_тааз");
  const lumM = new T.MeshStandardMaterial({ color: X.col("#ffffff"), emissive: X.col("#fff3d6"), emissiveIntensity: 1.25, roughness: 0.4 });
  const imBox = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), lumM, MAXL), imCyl = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.5, 1, 20), lumM, MAXL);
  const imWire = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.5, 1, 5), X.mat("#475569", { m: 0.6 }), MAXL * 2);
  [imBox, imCyl, imWire].forEach((m) => { m.count = 0; m.frustumCulled = false; X.add(m); X.tag(m, "Гэрэлтүүлэгч — гэрлийн хүчний тархалт I(γ) = I₀·cosⁿγ"); });
  const map = cplane(1, 1, 512, { H: 512 }); map.mesh.rotation.x = -Math.PI / 2; X.add(map.mesh); X.tag(map.mesh, "Ажлын гадаргуу 0.8 м — изолюкс (цэгээр тооцсон E)");
  const lights = [0, 1, 2, 3].map(() => X.add(new T.PointLight(X.col("#fff1d6"), 0.4, 6, 2)));
  const lbMin = X.label("", [0, 0, 0], { cls: "hot" }), lbMax = X.label("", [0, 0, 0]), lbH = X.label("", [0, 0, 0]);
  const ov = X.overlay({ title: "Изолюкс — шкал ба гол үзүүлэлт", w: 300, h: 104 });

  function ufOf(lk, rk, K) { const t = UFT[lk][rk]; if (K <= KS[0]) return Math.max(0.15, t[0] - (KS[0] - K) * (t[1] - t[0]) / (KS[1] - KS[0])); for (let i = 1; i < KS.length; i++) if (K <= KS[i]) return lerp(t[i - 1], t[i], (K - KS[i - 1]) / (KS[i] - KS[i - 1])); return t[t.length - 1]; }
  function grid(N, Lr, Wr) { let best = [Math.min(20, N), Math.ceil(N / 20)], bc = 1e9; for (let a = 1; a <= 20; a++) { const b = Math.ceil(N / a); if (b > 12) continue; const c = (a * b - N) + Math.abs(Math.log((Lr / a) / (Wr / b))) * 6 + (Math.max(Lr / a, Wr / b) / Math.max(0.4, p.H - p.susp - WPH) > LUM[p.lum].shr ? 8 : 0); if (c < bc) { bc = c; best = [a, b]; } } return best; }
  // solve — нэг хувилбарын бүрэн тооцоо (люмен арга + цэгээр + ойсон гэрлийн split-flux)
  function solve(lk, manual, Ed, E) {
    const lu = LUM[lk], rf = REF[p.refl], us = USE[p.use], Lr = p.L, Wr = p.W, H = p.H;
    const hm = Math.max(0.4, H - p.susp - WPH), A = Lr * Wr, K = A / (hm * (Lr + Wr)), UF = ufOf(lk, p.refl, K), MF = p.mf;
    const Nreq = us[1] * A / (lu.F * UF * MF);
    const [nx, ny] = manual ? [p.nx, p.ny] : grid(clamp(Math.ceil(Nreq - 1e-6), 1, MAXL), Lr, Wr);
    const N = nx * ny, Sx = Lr / nx, Sy = Wr / ny, gx = NG, gy = clamp(Math.round(NG * Wr / Lr), 10, NG), cx = Lr / gx, cy = Wr / gy;
    const nsub = lk === "lin" ? 3 : 1, n1 = lu.ne + 1, Is = n1 * lu.F * (1 - lu.up) / TAU / nsub, h2 = hm * hm;
    let Fwp = 0;
    for (let j = 0; j < gy; j++) { const py = (j + 0.5) * cy;
      for (let i = 0; i < gx; i++) { const px = (i + 0.5) * cx; let e = 0;
        for (let b = 0; b < ny; b++) { const dy = py - (b + 0.5) * Sy, dy2 = dy * dy + h2;
          for (let a = 0; a < nx; a++) { const lx = (a + 0.5) * Sx; for (let s = 0; s < nsub; s++) { const dx = px - lx - (s - (nsub - 1) / 2) * 0.5, d2 = dx * dx + dy2; e += Is * Math.pow(hm / Math.sqrt(d2), n1) / d2; } } }
        e *= MF; Ed[j * gx + i] = e; Fwp += e * cx * cy; } }
    const Aw = 2 * H * (Lr + Wr), Atot = 2 * A + Aw, rav = (A * rf[1] + A * rf[3] + Aw * rf[2]) / Atot;
    const Fdown = N * lu.F * (1 - lu.up) * MF, Fup = N * lu.F * lu.up * MF, F1 = rf[2] * Math.max(0, Fdown - Fwp) + rf[1] * Fup + rf[3] * Fwp, Eind = F1 / (Atot * (1 - rav));
    let sum = 0, cnt = 0, mn = 1e9, mx = 0, imn = 0, imx = 0;
    for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) { const k = j * gx + i, e = Ed[k] + Eind; E[k] = e; const px = (i + 0.5) * cx, py = (j + 0.5) * cy;
      if (px >= 0.5 && px <= Lr - 0.5 && py >= 0.5 && py <= Wr - 0.5) { sum += e; cnt++; if (e < mn) { mn = e; imn = k; } if (e > mx) { mx = e; imx = k; } } }
    const Eavg = sum / Math.max(1, cnt);
    return { lk, hm, A, K, UF, MF, Nreq, nx, ny, N, Sx, Sy, shr: Math.max(Sx, Sy) / hm, gx, gy, cx, cy, Eind, Eavg, Emin: mn, Emax: mx, imn, imx, U0: mn / Math.max(1e-6, Eavg),
      Elum: N * lu.F * UF * MF / A, LPD: N * lu.P / A, P: N * lu.P, rav, ufc: (Fwp + Eind * A) / Math.max(1, N * lu.F * MF), kwh: N * lu.P * us[3] / 1000 / A };
  }
  function compute() {
    R = solve(p.lum, p.lay === "man", Ed, E);
    const us = USE[p.use], r = R, j0 = Math.floor(r.gy / 2), d = [], t = [];
    for (let i = 0; i < r.gx; i++) { const x = +((i + 0.5) * r.cx).toFixed(2); d.push([x, Math.round(Ed[j0 * r.gx + i])]); t.push([x, Math.round(E[j0 * r.gx + i])]); }
    X.plotSet(0, d); X.plotSet(1, t); X.chartCfg({ xr: [0, p.L], lines: [{ y: us[1], n: `Ē_m = ${us[1]} лк`, c: "#16a34a" }, { y: us[1] * us[2], n: `U₀·Ē_m = ${Math.round(us[1] * us[2])} лк`, c: "#f59e0b" }] });
    layout3d(); drawMap(); drawOv();
  }

  function layout3d() {
    const Lr = p.L, Wr = p.W, H = p.H, s = S, hx = Lr * s / 2, hz = Wr * s / 2, t = 0.1, top = YF + H * s, r = R, lk = p.lum;
    span(base, -hx - 0.6, hx + 0.6, 0, YB, -hz - 0.5, Math.min(3.45, hz + 0.4));
    span(floor, -hx - t, hx, YB, YF, -hz - t, hz); span(backW, -hx - t, hx, YF, top, -hz - t, -hz); span(leftW, -hx - t, -hx, YF, top, -hz, hz); span(ceil, -hx - t, hx, top, top + 0.04, -hz - t, hz);
    map.mesh.position.set(0, YF + WPH * s + 0.004, 0); map.mesh.scale.set(Lr * s, Wr * s, 1);
    const ym = YF + (H - p.susp) * s; let nb = 0, nc = 0, nw = 0;
    for (let b = 0; b < r.ny; b++) for (let a = 0; a < r.nx; a++) { const x = -hx + (a + 0.5) * r.Sx * s, z = -hz + (b + 0.5) * r.Sy * s;
      if (lk === "down") { v3.set(x, ym - 0.05 * s, z); s3.set(0.2 * s, 0.1 * s, 0.2 * s); m4.compose(v3, q0, s3); imCyl.setMatrixAt(nc++, m4); }
      else { const w = lk === "lin" ? 1.5 : 0.6, dd = lk === "lin" ? 0.12 : 0.6, hh = lk === "lin" ? 0.08 : 0.05; v3.set(x, ym - hh * s / 2, z); s3.set(w * s, hh * s, dd * s); m4.compose(v3, q0, s3); imBox.setMatrixAt(nb++, m4); }
      if (p.susp > 0.02) for (const dx of lk === "down" ? [0] : lk === "lin" ? [-0.6, 0.6] : [-0.22, 0.22]) { const len = p.susp * s; v3.set(x + dx * s, ym + len / 2, z); s3.set(0.022, len, 0.022); m4.compose(v3, q0, s3); imWire.setMatrixAt(nw++, m4); }
    }
    imBox.count = nb; imCyl.count = nc; imWire.count = nw; imBox.instanceMatrix.needsUpdate = imCyl.instanceMatrix.needsUpdate = imWire.instanceMatrix.needsUpdate = true;
    const pick = [[0, 0], [r.nx - 1, r.ny - 1], [r.nx - 1, 0], [0, r.ny - 1]], k = clamp(r.Eavg / USE[p.use][1], 0, 2);
    lights.forEach((l, i) => { const [a, b] = pick[i]; l.position.set(-hx + (a + 0.5) * r.Sx * s, ym - 0.25, -hz + (b + 0.5) * r.Sy * s); l.intensity = 0.18 + 0.22 * k; l.distance = 2.6 * H * s + 1; });
    const at = (kk, y) => [-hx + ((kk % r.gx) + 0.5) * r.cx * s, y, -hz + (Math.floor(kk / r.gx) + 0.5) * r.cy * s];
    const pm = at(r.imn, YF + WPH * s + 0.03), px = at(r.imx, YF + WPH * s + 0.03);
    lbMin.pos.splice(0, 3, ...pm); lbMax.pos.splice(0, 3, ...px); lbH.pos.splice(0, 3, -hx + 0.5 * r.Sx * s, ym + 0.32, -hz + 0.2);
    setL(lbMin, `E_min = ${Math.round(r.Emin)} лк`); setL(lbMax, `E_max = ${Math.round(r.Emax)} лк`); setL(lbH, `h_m = ${nf(r.hm, 2)} м`);
  }
  function drawMap() {
    const c = map.ctx, Wc = map.W, Hc = map.H, r = R, us = USE[p.use], Em = us[1];
    FLD.paint(E, 0, 1.5 * Em, RAMP, r.gx, r.gy); FLD.draw(c, 0, 0, Wc, Hc);
    const Xf = (i) => (i + 0.5) * Wc / r.gx, Yf = (j) => (j + 0.5) * Hc / r.gy, ws = E.subarray(0, r.gx * r.gy);
    c.lineCap = "round"; c.setLineDash([12, 9]); c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,.9)"; iso(c, ws, r.gx, r.gy, Em * us[2], Xf, Yf);
    c.setLineDash([]); c.lineWidth = 5; c.strokeStyle = "#ffffff"; iso(c, ws, r.gx, r.gy, Em, Xf, Yf);
    c.lineWidth = 4; c.strokeStyle = "#111827"; iso(c, ws, r.gx, r.gy, Em * 1.25, Xf, Yf);
    const bx = 0.5 / p.L * Wc, by = 0.5 / p.W * Hc; c.setLineDash([14, 10]); c.strokeStyle = "rgba(15,23,42,.55)"; c.lineWidth = 3; c.strokeRect(bx, by, Wc - 2 * bx, Hc - 2 * by); c.setLineDash([]);
    const lk = p.lum, fw = (lk === "lin" ? 1.5 : lk === "down" ? 0.2 : 0.6) / p.L * Wc, fh = (lk === "lin" ? 0.12 : lk === "down" ? 0.2 : 0.6) / p.W * Hc;
    c.fillStyle = "rgba(255,255,255,.75)"; c.strokeStyle = "#0f172a"; c.lineWidth = 2;
    for (let b = 0; b < r.ny; b++) for (let a = 0; a < r.nx; a++) { const x = (a + 0.5) * r.Sx / p.L * Wc, y = (b + 0.5) * r.Sy / p.W * Hc; c.fillRect(x - fw / 2, y - fh / 2, fw, fh); c.strokeRect(x - fw / 2, y - fh / 2, fw, fh); }
    map.refresh();
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, r = R, us = USE[p.use], Em = us[1];
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 128; i++) { c.fillStyle = lutHex(RAMP, i / 127); c.fillRect(12 + (W - 24) * i / 128, 8, (W - 24) / 128 + 1, 16); }
    for (let k = 0; k <= 6; k++) { const x = 12 + (W - 24) * k / 6; tx(c, Math.round(1.5 * Em * k / 6), x, 34, { s: 11, c: "#cbd5e1", a: "center", w: 700 }); }
    const ln = (x, col, dash, t) => { c.setLineDash(dash); c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(x, 54); c.lineTo(x + 22, 54); c.stroke(); c.setLineDash([]); tx(c, t, x + 27, 54, { s: 11, c: "#e2e8f0", w: 700 }); };
    ln(12, "#ffffff", [], `Ē_m ${Em}`); ln(98, "#ffffff", [5, 4], `${Math.round(Em * us[2])} лк`); ln(190, "#111827", [], `${Math.round(Em * 1.25)} лк`);
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(190, 49, 22, 10);
    const ok = r.Eavg >= Em && r.U0 >= us[2];
    tx(c, `N = ${r.N} (${r.nx}×${r.ny})  Ē = ${Math.round(r.Eavg)} лк  U₀ = ${nf(r.U0, 2)}`, 12, 76, { s: 12.5, c: "#f8fafc", w: 800 });
    tx(c, `LPD = ${nf(r.LPD, 1)} Вт/м²  ·  ${ok ? "норм хангана ✓" : "норм хангахгүй ✗"}`, 12, 94, { s: 12.5, c: ok ? "#86efac" : "#fca5a5", w: 800 });
  }
  function row(r) { X.row([LUM[r.lk].s, +r.K.toFixed(2), +r.UF.toFixed(2), `${r.N} (${r.nx}×${r.ny})`, Math.round(r.Elum), Math.round(r.Eavg), +r.U0.toFixed(2), +r.LPD.toFixed(1)]); }

  return {
    title: "Хиймэл гэрэлтүүлэг — люмений арга ба цэгээр тооцох (изолюкс)",
    goal: "Өрөөний зориулалтын шаардлагатай дундаж гэрэлтүүлгийг (EN 12464-1) люмений аргаар гэрэлтүүлэгчийн тоо, байршлыг тодорхойлж, цэгээр тооцсон изолюкс зургаар E<sub>min</sub>, жигд байдал U₀, хүчин чадлын нягт (LPD)-ыг шалгах.",
    kit: ["Өрөөний огтлолтой макет (М 1:18), солигддог өнгөлгөө", "LED гэрэлтүүлэгч: хавтан 600×600, даун-лайт, шугаман (фотометрийн өгөгдөл I(γ))", "Люксметр (EN 13032-1, B ангилал), хэмжилтийн тор", "UF-ийн хүснэгт (үйлдвэрлэгчийн каталог)", "Тооцооны тор 36 × (10…36) цэг, ажлын гадаргуу 0.8 м"],
    theory: "<p><b>Өрөөний индекс</b> <b>K = L·W / [h<sub>m</sub>(L + W)]</b>, h<sub>m</sub> — гэрэлтүүлэгчээс ажлын гадаргуу (0.8 м) хүртэлх өндөр. K ба гадаргуугийн ойлтоор (тааз/хана/шал) <b>ашиглалтын коэффициент UF</b>-ийг хүснэгтээс олно.</p>" +
      "<p><b>Люмений арга:</b> <b>N = E<sub>m</sub>·A / (Φ·UF·MF)</b>; MF — засвар үйлчилгээний коэффициент (LED, цэвэр орчин 0.8–0.9). Байршуулалт: алхам S ≤ SHR<sub>max</sub>·h<sub>m</sub>, хананаас S/2.</p>" +
      "<p><b>Цэгээр тооцох:</b> гэрлийн хүчний тархалт I(γ) = I₀·cosⁿγ, I₀ = (n + 1)Φ/(2π). Хэвтээ гадаргуу дээрх шууд гэрэлтүүлэг <b>E = Σ I(γ)·cos³γ / h<sub>m</sub>²</b> (зай-косинусын хууль). Шугаман гэрэлтүүлэгчийг 3 цэгэн эх үүсвэрээр орлуулна.</p>" +
      "<p><b>Ойсон гэрэл</b> (хялбаршуулсан split-flux): эхний ойлтын урсгал F₁ = ρ<sub>хана</sub>(Φ<sub>доош</sub> − F<sub>шууд</sub>) + ρ<sub>тааз</sub>Φ<sub>дээш</sub> + ρ<sub>шал</sub>F<sub>шууд</sub>; олон дахин ойлтын дараах жигд нэмэгдэл <b>E<sub>ойс</sub> = F₁ / [A<sub>нийт</sub>(1 − ρ̄)]</b>.</p>" +
      "<p><b>Шаардлага (EN 12464-1:2021):</b> анги 300 лк (U₀ ≥ 0.6), лекцийн танхим 500 лк, оффис 500 лк, зураг төслийн өрөө 750 лк (U₀ ≥ 0.7), коридор 100 лк (U₀ ≥ 0.4). U₀ = E<sub>min</sub>/Ē ажлын талбайд (хананаас 0.5 м зурвасыг хасна). <b>LPD = N·P/A</b> — орчин үеийн LED шийдэлд ≈ 1.5–2.5 Вт/м² 100 лк тутамд.</p>",
    safety: "Гэрэлтүүлэгч солих, суурилуулахын өмнө тэжээлийг салгана; өндөрт ажиллахдаа тогтвортой шат, хамгаалах хэрэгсэл хэрэглэнэ. LED модулийн гэрэл рүү шууд удаан харахгүй (цэнхэр гэрлийн аюул).",
    steps: ["Өрөөний хэмжээ, зориулалтыг (шаардлагатай Ē_m, U₀) сонгоно", "Гэрэлтүүлэгчийн төрөл, өлгөх зай, ойлт, MF-ийг тохируулна", "K = L·W/[h_m(L+W)]-ийг тооцож UF-ийг хүснэгтээс олно", "Люмений арга: N = E·A/(Φ·UF·MF); байршуулалт, S/h_m-ийг шалгана", "Цэгээр тооцсон изолюкс зургаар E_min, U₀-ийг шалгана (бүртгэх)", "LPD-ийг харьцуулж, гурван төрлийн гэрэлтүүлэгчийг харьцуулна"],
    params: [
      { k: "L", n: "Өрөөний урт L", u: "м", min: 4, max: 18, step: 0.5, v: 10 },
      { k: "W", n: "Өрөөний өргөн W", u: "м", min: 3, max: 12, step: 0.5, v: 7 },
      { k: "H", n: "Таазны өндөр H", u: "м", min: 2.6, max: 4.5, step: 0.1, v: 3.2 },
      { k: "use", n: "Зориулалт (EN 12464-1)", opts: Object.entries(USE).map(([k, v]) => [k, `${v[0]} — ${v[1]} лк, U₀ ≥ ${v[2]}`]), v: "cls" },
      { k: "lum", n: "Гэрэлтүүлэгч", opts: Object.entries(LUM).map(([k, v]) => [k, v.n]), v: "panel" },
      { k: "susp", n: "Таазнаас унжуулах зай", u: "м", min: 0, max: 1.2, step: 0.05, v: 0 },
      { k: "refl", n: "Ойлт тааз / хана / шал", opts: Object.entries(REF).map(([k, v]) => [k, v[0]]), v: "std" },
      { k: "mf", n: "Засвар үйлчилгээний коэф. MF", min: 0.6, max: 0.95, step: 0.01, v: 0.8 },
      { k: "lay", n: "Байршуулалт", opts: [["auto", "Люмений аргаар (автомат)"], ["man", "Гараар (nx × ny)"]], v: "auto" },
      { k: "nx", n: "Гараар: урт дагуу nx", min: 1, max: 20, step: 1, v: 4 },
      { k: "ny", n: "Гараар: өргөн дагуу ny", min: 1, max: 12, step: 1, v: 3 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "cmp", n: "3 төрлийг харьцуулах", icon: "shuffle" }, { k: "auto", n: "Люмений аргаар байршуулах", icon: "check" }],
    chart: { x: "Өрөөний урт дагуу (төв шугам), м", y: "E, лк", type: "line", series: [{ n: "Шууд", c: "#94a3b8" }, { n: "Шууд + ойсон", c: "#2563eb" }] },
    cols: ["Гэрэлтүүлэгч", "K", "UF", "N (nx×ny)", "Ē люмен, лк", "Ē цэгээр, лк", "U₀", "LPD, Вт/м²"],
    view: { pos: [0.4, 9.4, 10.6], target: [0.2, 0.9, 0.2] },
    reset() { X.plotClear(); X.clearRows(); X.result(null); compute(); dirty = false; X.step(2); },
    onParam(k) {
      if (["L", "W", "H", "use"].includes(k)) X.step(0);
      if (["lum", "susp", "refl", "mf"].includes(k)) X.step(1);
      if (k === "lay" || k === "nx" || k === "ny") X.step(3);
      dirty = true;
    },
    onAction(k) {
      if (dirty) { compute(); dirty = false; }
      if (k === "rec") { row(R); X.step(3); X.step(4); const us = USE[p.use], ok = R.Eavg >= us[1] && R.U0 >= us[2];
        X.result(`${LUM[R.lk].s}: K = ${nf(R.K, 2)}, UF = ${nf(R.UF, 2)} → N<sub>шаард</sub> = ${nf(R.Nreq, 1)}, суурилуулсан <b>${R.N}</b> (${R.nx}×${R.ny}, S/h<sub>m</sub> = ${nf(R.shr, 2)}${R.shr > LUM[R.lk].shr ? " — хэт сийрэг!" : ""}). Ē: люмен ${Math.round(R.Elum)} лк, цэгээр ${Math.round(R.Eavg)} лк (зөрүү ${nf((R.Eavg / R.Elum - 1) * 100, 0)} %), U₀ = ${nf(R.U0, 2)} → ${ok ? "<b>шаардлага хангана</b>" : "<b>хангахгүй</b>"}; LPD = ${nf(R.LPD, 1)} Вт/м² (${nf(R.LPD / Math.max(1, R.Eavg) * 100, 2)} Вт/м²·100 лк).`); }
      else if (k === "cmp") {
        const us = USE[p.use], res = Object.keys(LUM).map((lk) => solve(lk, false, Ed2, E2)); res.forEach(row);
        const okR = res.filter((r) => r.Eavg >= us[1] * 0.98 && r.U0 >= us[2]), best = (okR.length ? okR : res).reduce((a, b) => (a.LPD <= b.LPD ? a : b));
        X.result(`Гурван төрлийг люмений аргаар харьцуулав (${us[0]}, ${us[1]} лк): ${res.map((r) => `${LUM[r.lk].s} — ${r.N} ш, ${nf(r.LPD, 1)} Вт/м², U₀ ${nf(r.U0, 2)}`).join("; ")}. ${okR.length ? `Шаардлага хангасан, хамгийн хэмнэлттэй нь <b>${LUM[best.lk].s}</b>.` : "Аль нь ч U₀/Ē шаардлагыг бүрэн хангасангүй — h_m, байршуулалтыг өөрчилнө үү."}`);
        X.step(5); }
      else if (k === "auto") { X.setParam("lay", "auto"); dirty = true; compute(); dirty = false; X.note(`Люмений арга: N = ${R.N} (${R.nx}×${R.ny})`); X.step(3); }
    },
    tick() { if (dirty) { compute(); dirty = false; } },
    read: () => { if (!R) return []; const us = USE[p.use]; return [["Ē (цэгээр, ажлын талбай)", Math.round(R.Eavg), "лк"], ["Ē (люмений арга)", Math.round(R.Elum), "лк"], ["E_min / E_max", `${Math.round(R.Emin)} / ${Math.round(R.Emax)}`, "лк"], ["Жигд байдал U₀", `${nf(R.U0, 2)} (≥ ${us[2]})`], ["Өрөөний индекс K", nf(R.K, 2)], ["UF хүснэгт / тооцоо", `${nf(R.UF, 2)} / ${nf(R.ufc, 2)}`], ["N шаард. → суурилуулсан", `${nf(R.Nreq, 1)} → ${R.N} (${R.nx}×${R.ny})`], ["S / h_m", `${nf(R.shr, 2)} (≤ ${LUM[R.lk].shr})`], ["LPD", nf(R.LPD, 1), "Вт/м²"], ["Жилийн хэрэглээ", nf(R.kwh, 1), "кВт·ц/м²"]]; },
    snap: () => ({}),
    load() { dirty = true; },
  };
};

/* ======================= reverb — танхимын цуурайн хугацаа ======================= */
BP.reverb = (X) => {
  const p = X.p, NB = 6, YB = 0.1, YF = 0.18, X0 = -6.7, LM = 9.0, NP = 320, MAXS = 600, MAXP = 160;
  const AIR4M = [0.0004, 0.0009, 0.0018, 0.0034, 0.0089, 0.0302]; // 4m, 1/м — 20 °C, 50 % (ISO 9613-1)
  const MAT = {
    conc: ["Бетон, будсан", [0.01, 0.01, 0.02, 0.02, 0.02, 0.02], "#b9bdc3"],
    plas: ["Шавардлага, будаг (тоосго дээр)", [0.013, 0.015, 0.02, 0.03, 0.04, 0.05], "#eee7da"],
    brick: ["Тоосго, шавардаагүй", [0.03, 0.03, 0.03, 0.04, 0.05, 0.07], "#b5643f"],
    gyp: ["Гипсэн хавтан каркас дээр (хөндийтэй)", [0.29, 0.10, 0.05, 0.04, 0.07, 0.09], "#f2f1ed"],
    lino: ["Линолеум бетон дээр", [0.02, 0.03, 0.03, 0.03, 0.03, 0.02], "#8e9a7a"],
    wood: ["Модон паркет", [0.15, 0.11, 0.10, 0.07, 0.06, 0.07], "#b98a55"],
    carpet: ["Хивс (зузаан, бетон дээр)", [0.02, 0.06, 0.14, 0.37, 0.60, 0.65], "#7a3b45"],
    tile: ["Акустик хавтан (эрдэс ширхэг, түдгэлзүүлсэн)", [0.51, 0.62, 0.72, 0.83, 0.86, 0.83], "#f4f4f0"],
    panel: ["Акустик самбар 50 мм", [0.25, 0.75, 1.00, 1.00, 0.98, 0.95], "#3f6e8c"],
    curt: ["Зузаан велюр хөшиг (нугалаастай)", [0.14, 0.35, 0.55, 0.72, 0.70, 0.65], "#7f1d1d"],
    glass: ["Цонхны шил", [0.35, 0.25, 0.18, 0.12, 0.07, 0.04], "#a5c8e4"],
    door: ["Модон хаалга", [0.14, 0.10, 0.06, 0.08, 0.10, 0.10], "#8a5a32"] };
  // суудал: [нэр, хоосон (м²/суудал), хүнтэй (м²/суудал), өнгө]
  const SEAT = { wood: ["Модон сандал (хатуу)", [0.02, 0.03, 0.03, 0.04, 0.04, 0.04], [0.25, 0.35, 0.42, 0.46, 0.50, 0.50], "#a0703f"], soft: ["Зөөлөн суудал", [0.30, 0.40, 0.45, 0.48, 0.48, 0.45], [0.40, 0.50, 0.55, 0.58, 0.58, 0.55], "#8b1e3f"] };
  const ROOM = {
    cls: { n: "Анги 10 × 7.2 × 3.3 м", L: 10, W: 7.2, H: 3.3, rows: 4, cols: 8, win: 10.8, door: 2.0, stage: 0, use: "a3" },
    lec: { n: "Лекцийн танхим 18 × 12 × 5 м", L: 18, W: 12, H: 5, rows: 12, cols: 15, win: 21.6, door: 4.0, stage: 2.5, use: "a2" },
    mus: { n: "Хөгжмийн танхим 30 × 20 × 11 м", L: 30, W: 20, H: 11, rows: 20, cols: 30, win: 0, door: 8.0, stage: 7, use: "a1" } };
  const USE = { a3: ["Хичээл, харилцаа (DIN 18041 A3)", 0.32, -0.17], a2: ["Илтгэл, яриа (A2)", 0.37, -0.14], a1: ["Хөгжим (A1)", 0.45, 0.07] };
  let A = null, dirty = true, built = "", meas = null, nMeas = 0;
  const Pp = new Float32Array(NP * 3), Vd = new Float32Array(NP * 3), En = new Float32Array(NP), dec = new Float32Array(400 * 2);
  let pt = -1, pv = 30, nDec = 0, decAcc = 0, Tray = NaN, scrT = 0, scrDirty = true;
  const m4 = new T.Matrix4(), q0 = new T.Quaternion(), qr = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), cTmp = new T.Color(), cHi = X.col("#ffd166"), cLo = X.col("#3b82f6"), YAX = new T.Vector3(0, 1, 0);
  let sd = 12345; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  const order = Array.from({ length: MAXS }, (_, i) => i); for (let i = MAXS - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = order[i]; order[i] = order[j]; order[j] = t; }

  /* ---- 3D ---- */
  const base = X.add(ubox(X, "#e5e2dc", { r: 0.9 }));
  const floorM = omat(X, "#8e9a7a"), wallM = omat(X, "#eee7da"), ceilM = omat(X, "#f4f4f0", { op: 0.16 }), seatM = omat(X, "#a0703f", { r: 0.6 });
  const floor = X.add(ubox(X, floorM)), backW = X.add(ubox(X, wallM)), endL = X.add(ubox(X, wallM)), endR = X.add(ubox(X, wallM)), front = X.add(ubox(X, wallM)), ceil = X.add(ubox(X, ceilM));
  [backW, endL, endR].forEach((m) => X.tag(m, "Хана — материал «Хана»")); X.tag(floor, "Шал — материал «Шал»"); X.tag(ceil, "Тааз (ил тод харуулсан)"); X.tag(front, "Цонхтой хана (огтлолоор авсан)");
  const stage = X.add(ubox(X, "#a87a4a", { r: 0.6 })), board = X.add(ubox(X, "#f8fafc", { r: 0.3 })), boardF = X.add(ubox(X, "#475569"));
  X.tag(stage, "Тайз (модон)"); X.tag(board, "Самбар");
  const box1 = new T.BoxGeometry(1, 1, 1);
  const imPan = new T.InstancedMesh(box1, X.mat(MAT.panel[2], { r: 0.95 }), MAXP), imSeat = new T.InstancedMesh(box1, seatM, MAXS), imBack = new T.InstancedMesh(box1, seatM, MAXS), imDesk = new T.InstancedMesh(box1, X.mat("#d6c3a5", { r: 0.6 }), MAXS);
  const imBody = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.5, 1, 10), X.mat("#334155", { r: 0.8 }), MAXS), imHead = new T.InstancedMesh(new T.SphereGeometry(0.5, 10, 8), X.mat("#e0b892", { r: 0.7 }), MAXS);
  [imPan, imSeat, imBack, imDesk, imBody, imHead].forEach((m) => { m.count = 0; m.frustumCulled = false; X.add(m); });
  X.tag(imPan, "Акустик самбар 50 мм (α₅₀₀ ≈ 1.0)"); X.tag(imSeat, "Суудал"); X.tag(imBody, "Үзэгч (дуу шингээгч)");
  const curtGeo = new T.PlaneGeometry(1, 1, 48, 1); { const pa = curtGeo.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, 0.5 + 0.5 * Math.sin(pa.getX(i) * Math.PI * 24)); curtGeo.computeVertexNormals(); }
  const curts = [0, 1].map(() => { const m = X.add(new T.Mesh(curtGeo, X.mat(MAT.curt[2], { r: 0.95, side: 2 }))); m.rotation.y = Math.PI / 2; X.tag(m, "Зузаан велюр хөшиг"); return m; });
  const spk = new T.Group(); X.add(spk);
  const dod = new T.Mesh(new T.DodecahedronGeometry(0.2, 0), X.mat("#1f2937", { r: 0.4, m: 0.3, flat: true })); dod.position.y = 1.0; spk.add(dod);
  for (let i = 0; i < 3; i++) { const lg = X.cyl(0.015, 0.015, 1.05, "#94a3b8", { m: 0.7 }); lg.rotation.set(0, i * TAU / 3, 0.28); lg.position.set(Math.cos(i * TAU / 3) * 0.14, 0, -Math.sin(i * TAU / 3) * 0.14); spk.add(lg); }
  X.tag(spk, "Додекаэдр дуу үүсгэгч (бараг бөмбөрцөг цацраг)");
  const mic = new T.Group(); X.add(mic); mic.add(X.cyl(0.012, 0.012, 0.75, "#64748b", { m: 0.7 })); const mh = X.cyl(0.025, 0.018, 0.16, "#cbd5e1", { m: 0.7 }); mh.position.y = 0.75; mic.add(mh);
  for (let i = 0; i < 3; i++) { const lg = X.cyl(0.01, 0.01, 0.4, "#64748b"); lg.rotation.set(0, i * TAU / 3, 0.5); lg.position.set(Math.cos(i * TAU / 3) * 0.1, 0, -Math.sin(i * TAU / 3) * 0.1); mic.add(lg); }
  X.tag(mic, "Хэмжих микрофон (ISO 3382-2)");
  const pm = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  const imPar = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), pm, NP); imPar.frustumCulled = false; imPar.renderOrder = 4; X.add(imPar);
  for (let i = 0; i < NP; i++) { imPar.setColorAt(i, cHi); m4.makeScale(0, 0, 0); imPar.setMatrixAt(i, m4); }
  const mon = X.monitor({ w: 4.0, h: 2.5 }); X.add(mon.g, 5.45, 0, 0.9, -0.42); X.tag(mon.g, "Акустик анализатор — энергийн уналт, Шрёдерийн муруй");
  const lbSpk = X.label("Дуу үүсгэгч", [0, 0, 0]), lbMic = X.label("Микрофон", [0, 0, 0]), lbT = X.label("", [0, 0, 0], { cls: "big" });

  let s = 1, R = ROOM.cls, slots = [], ph = 2.4, panA = 2.88;
  const LIM = new Float32Array(3), stH = () => (R.stage > 0 ? (R === ROOM.mus ? 1.0 : 0.8) : 0);
  const spkPos = () => [R.stage > 0 ? R.stage * 0.55 : 1.4, stH() + 1.5, R.W / 2];
  const curtW = () => (R === ROOM.cls ? [1.5, 1.5] : [0.82 * R.W, 0]), curtH = () => (R.H - (R.stage > 0 ? stH() + 0.2 : 0.3)) * 0.92;
  const micPos = () => [R.L * 0.68, 1.2, R.W * 0.33];
  const toS = (x, y, z) => [X0 + x * s, YF + y * s, -R.W * s / 2 + z * s];
  function build() {
    R = ROOM[p.room]; s = LM / R.L; built = p.room; LIM[0] = R.L; LIM[1] = R.H; LIM[2] = R.W;
    const { L, W, H } = R, hx0 = X0, hx1 = X0 + L * s, hz = W * s / 2, t = 0.12, top = YF + H * s;
    span(base, hx0 - 0.5, hx1 + 0.5, 0, YB, -hz - 0.4, Math.min(3.45, hz + 0.3));
    span(floor, hx0 - t, hx1 + t, YB, YF, -hz - t, hz); span(backW, hx0 - t, hx1 + t, YF, top, -hz - t, -hz);
    span(endL, hx0 - t, hx0, YF, top, -hz, hz); span(endR, hx1, hx1 + t, YF, top, -hz, hz); span(front, hx0, hx1, YF, YF + Math.min(0.9, H * 0.3) * s, hz - 0.06, hz); span(ceil, hx0 - t, hx1 + t, top, top + 0.04, -hz - t, hz);
    stage.visible = R.stage > 0; if (stage.visible) span(stage, hx0, hx0 + R.stage * s, YF, YF + (p.room === "mus" ? 1.0 : 0.8) * s, -hz, hz);
    board.visible = boardF.visible = p.room === "cls"; if (board.visible) { span(boardF, hx0, hx0 + 0.03, YF + 0.85 * s, YF + 2.15 * s, -2.1 * s, 2.1 * s); span(board, hx0 + 0.02, hx0 + 0.05, YF + 0.9 * s, YF + 2.1 * s, -2 * s, 2 * s); }
    const cw = curtW(), ch = curtH() * s, cy0 = YF + (R.stage > 0 ? stH() + 0.2 : 0.3) * s;
    curts.forEach((m, i) => { m.scale.set(Math.max(0.01, cw[i] * s), ch, 0.05); m.position.set(hx0 + 0.04, cy0 + ch / 2, cw[1] > 0 ? (i ? 1 : -1) * (W / 2 - 0.85) * s : 0); });
    // суудал, ширээ, үзэгч
    const xa0 = R.stage > 0 ? R.stage + 1.2 : 2.6, xa1 = L - 1.0, za0 = 1.0, za1 = W - 1.0, dxr = (xa1 - xa0) / R.rows, dzc = (za1 - za0) / R.cols; let n = 0;
    for (let r = 0; r < R.rows; r++) for (let c = 0; c < R.cols; c++) { const xm = xa0 + (r + 0.5) * dxr, zm = za0 + (c + 0.5) * dzc, [x, , z] = toS(xm, 0, zm);
      v3.set(x, YF + 0.45 * s, z); s3.set(0.48 * s, 0.07 * s, 0.48 * s); m4.compose(v3, q0, s3); imSeat.setMatrixAt(n, m4);
      v3.set(x + 0.24 * s, YF + 0.72 * s, z); s3.set(0.06 * s, 0.5 * s, 0.48 * s); m4.compose(v3, q0, s3); imBack.setMatrixAt(n, m4);
      v3.set(x - 0.42 * s, YF + 0.74 * s, z); s3.set(0.42 * s, 0.04 * s, 0.56 * s); m4.compose(v3, q0, s3); imDesk.setMatrixAt(n, m4); n++; }
    imSeat.count = imBack.count = n; imDesk.count = p.room === "cls" ? n : 0; [imSeat, imBack, imDesk].forEach((m) => (m.instanceMatrix.needsUpdate = true));
    // акустик самбарын байрлал (үзэгчдийн хэсгийн урт хана, дараа нь арын төгсгөлийн хана); нам таазтай ангид самбарын өндрийг багасгана
    slots = []; ph = clamp(H - 1.2, 1.2, 2.4); panA = 1.2 * ph;
    for (let y = 0.9; y + ph <= H - 0.1 + 1e-9; y += ph + 0.3) { for (let x = xa0; x <= L - 1.0 + 1e-9; x += 1.3) slots.push([x, y, 0.03, 0]); }
    for (let y = 0.9; y + ph <= H - 0.1 + 1e-9; y += ph + 0.3) { for (let z = 1.0; z <= W - 1.0 + 1e-9; z += 1.3) slots.push([L - 0.03, y, z, 1]); }
    const [ax, ay, az] = toS(...spkPos()); spk.scale.setScalar(1.5 * s); spk.position.set(ax, YF + stH() * s, az);
    const [bx, , bz] = toS(...micPos()); mic.scale.setScalar(1.2 * s / 0.8); mic.position.set(bx, YF, bz);
    lbSpk.pos.splice(0, 3, ax, ay + 0.35, az); lbMic.pos.splice(0, 3, bx, YF + 1.0, bz); lbT.pos.splice(0, 3, X0 + L * s * 0.55, top + 0.55, -hz + 0.4);
    pt = -1; for (let i = 0; i < NP; i++) { m4.makeScale(0, 0, 0); imPar.setMatrixAt(i, m4); } imPar.instanceMatrix.needsUpdate = true;
  }
  function acoustics() {
    const { L, W, H } = R, V = L * W * H, Sf = L * W, Sc = L * W, Sw = 2 * H * (L + W), N = R.rows * R.cols, occ = p.occ / 100;
    const maxPan = Math.min(slots.length * panA, Math.max(0, Sw - R.win - R.door) * 0.6), Span = Math.min(p.pan, maxPan);
    const Scur = p.curt ? (curtW()[0] + curtW()[1]) * curtH() : 0;
    const Splain = Math.max(0, Sw - R.win - R.door - Span - Scur), S = Sf + Sc + Sw;
    const mf = MAT[p.floor][1], mw = MAT[p.wall][1], mc = MAT[p.ceil][1], se = SEAT[p.seat];
    const o = { V, S, Sf, Sw, N, Span, maxPan, Scur, Splain, As: [], At: [], Ts: [], Te: [], ab: [], af: [], aw: [], ac: [] };
    for (let b = 0; b < NB; b++) {
      const seats = N * ((1 - occ) * se[1][b] + occ * se[2][b]);
      const As = Sf * mf[b] + Sc * mc[b] + Splain * mw[b] + R.win * MAT.glass[1][b] + R.door * MAT.door[1][b] + Span * MAT.panel[1][b] + Scur * MAT.curt[1][b] + seats;
      const air = AIR4M[b] * V, ab = clamp(As / S, 0.001, 0.95);
      o.As.push(As); o.At.push(As + air); o.ab.push(ab); o.Ts.push(0.161 * V / (As + air)); o.Te.push(0.161 * V / (-S * Math.log(1 - ab) + air));
      o.af.push(clamp((Sf * mf[b] + seats) / Sf, 0, 0.95)); o.ac.push(mc[b]); o.aw.push(clamp((Splain * mw[b] + R.win * MAT.glass[1][b] + R.door * MAT.door[1][b] + Span * MAT.panel[1][b] + Scur * MAT.curt[1][b]) / Sw, 0, 0.95));
    }
    const u = USE[p.use]; o.Tsoll = u[1] * Math.log10(V) + u[2]; o.Tmid = (o.Te[2] + o.Te[3]) / 2; o.TmidS = (o.Ts[2] + o.Ts[3]) / 2; o.rc = 0.057 * Math.sqrt(V / Math.max(0.05, o.Tmid));
    return o;
  }
  function compute() {
    if (built !== p.room) build();
    A = acoustics();
    scol(X, floorM, MAT[p.floor][2]); scol(X, wallM, MAT[p.wall][2]); scol(X, ceilM, MAT[p.ceil][2]); scol(X, seatM, SEAT[p.seat][3]);
    curts[0].visible = !!p.curt; curts[1].visible = !!p.curt && curtW()[1] > 0;
    const np = Math.min(slots.length, Math.round(A.Span / panA));
    for (let i = 0; i < np; i++) { const [x, y, z, w] = slots[i], [px, py, pz] = toS(x, y + ph / 2, z); v3.set(px, py, pz); if (w) s3.set(0.05 * s, ph * s, 1.2 * s); else s3.set(1.2 * s, ph * s, 0.05 * s); m4.compose(v3, q0, s3); imPan.setMatrixAt(i, m4); }
    imPan.count = np; imPan.instanceMatrix.needsUpdate = true;
    const nOcc = Math.round(p.occ / 100 * imSeat.count); let k = 0;
    for (let i = 0; i < MAXS && k < nOcc; i++) { const id = order[i]; if (id >= imSeat.count) continue; imSeat.getMatrixAt(id, m4); v3.setFromMatrixPosition(m4);
      const bx = v3.x + 0.05 * s, bz = v3.z; v3.set(bx, YF + 0.75 * s, bz); s3.set(0.4 * s, 0.6 * s, 0.4 * s); m4.compose(v3, q0, s3); imBody.setMatrixAt(k, m4);
      v3.set(bx, YF + 1.18 * s, bz); s3.set(0.22 * s, 0.25 * s, 0.22 * s); m4.compose(v3, q0, s3); imHead.setMatrixAt(k, m4); k++; }
    imBody.count = imHead.count = k; imBody.instanceMatrix.needsUpdate = imHead.instanceMatrix.needsUpdate = true;
    X.plotSet(0, A.Ts.map((t, i) => [i + 1, +t.toFixed(3)])); X.plotSet(1, A.Te.map((t, i) => [i + 1, +t.toFixed(3)]));
    if (meas) X.plotSet(2, meas.map((m, i) => [i + 1, +m.T30.toFixed(3)]));
    X.chartCfg({ lines: [{ y: A.Tsoll, n: `T_soll = ${nf(A.Tsoll, 2)} с`, c: "#16a34a" }, { y: A.Tsoll * 1.2, n: "+20 %", c: "#86efac" }, { y: A.Tsoll * 0.8, n: "−20 %", c: "#86efac" }] });
    setL(lbT, `T₅₀₀–₁₀₀₀ = ${nf(A.Tmid, 2)} с  (зорилт ${nf(A.Tsoll, 2)} с)`);
    scrDirty = true;
  }
  const bIdx = () => Math.max(0, OCT.indexOf(+p.band));
  /* ---- дууны бөөмс (туяаны энергийн загвар; толин + 30 % сарнисан ойлт) ---- */
  function impulse() {
    const b = bIdx(); pv = clamp(343 * A.Te[b] / 5, 6, 400); pt = 0; nDec = 0; decAcc = 0; Tray = NaN;
    const [a0, a1, a2] = spkPos();
    for (let i = 0; i < NP; i++) { let x, y, z, r2; do { x = rnd() * 2 - 1; y = rnd() * 2 - 1; z = rnd() * 2 - 1; r2 = x * x + y * y + z * z; } while (r2 > 1 || r2 < 0.01); const r = Math.sqrt(r2);
      Pp[i * 3] = a0; Pp[i * 3 + 1] = a1; Pp[i * 3 + 2] = a2; Vd[i * 3] = x / r; Vd[i * 3 + 1] = y / r; Vd[i * 3 + 2] = z / r; En[i] = 1; }
    X.step(2); scrDirty = true;
  }
  function stepPar(dt) {
    const b = bIdx(), d = pv * dt, lim = LIM, aF = A.af[b], aC = A.ac[b], aW = A.aw[b], air = Math.exp(-AIR4M[b] / 4 * d);
    let sum = 0;
    for (let i = 0; i < NP; i++) { if (En[i] < 1e-7) continue; const o = i * 3;
      for (let c = 0; c < 3; c++) Pp[o + c] += Vd[o + c] * d;
      for (let it = 0; it < 3; it++) { let hit = -1;
        for (let c = 0; c < 3; c++) { if (Pp[o + c] < 0) { Pp[o + c] = -Pp[o + c]; hit = c * 2; } else if (Pp[o + c] > lim[c]) { Pp[o + c] = 2 * lim[c] - Pp[o + c]; hit = c * 2 + 1; } }
        if (hit < 0) break; const c = hit >> 1, al = c === 1 ? (hit & 1 ? aC : aF) : aW; En[i] *= 1 - al;
        if (rnd() < 0.5) { let x, y, z, r2; do { x = rnd() * 2 - 1; y = rnd() * 2 - 1; z = rnd() * 2 - 1; r2 = x * x + y * y + z * z; } while (r2 > 1 || r2 < 0.01); const r = Math.sqrt(r2), sg = hit & 1 ? -1 : 1; Vd[o] = x / r; Vd[o + 1] = y / r; Vd[o + 2] = z / r; Vd[o + c] = Math.abs(Vd[o + c]) * sg; }
        else Vd[o + c] = -Vd[o + c];
        for (let k = 0; k < 3; k++) Pp[o + k] = clamp(Pp[o + k], 0, lim[k]); }
      En[i] *= air; sum += En[i]; }
    return sum / NP;
  }
  function drawPar() {
    for (let i = 0; i < NP; i++) { const e = En[i], o = i * 3;
      if (pt < 0 || e < 1e-4) { m4.makeScale(0, 0, 0); imPar.setMatrixAt(i, m4); continue; }
      const db = 10 * Math.log10(e), f = clamp(1 + db / 40, 0, 1), r = (0.035 + 0.05 * f) * Math.max(0.6, s);
      const [x, y, z] = toS(Pp[o], Pp[o + 1], Pp[o + 2]); v3.set(x, y, z); s3.set(r, r, r); m4.compose(v3, q0, s3); imPar.setMatrixAt(i, m4);
      cTmp.copy(cLo).lerp(cHi, f); imPar.setColorAt(i, cTmp); }
    imPar.instanceMatrix.needsUpdate = true; if (imPar.instanceColor) imPar.instanceColor.needsUpdate = true;
  }
  function fitDecay(lo, hi) { let sx = 0, sy = 0, sxx = 0, sxy = 0, m = 0; for (let i = 0; i < nDec; i++) { const t = dec[i * 2], y = dec[i * 2 + 1]; if (y <= lo && y >= hi) { sx += t; sy += y; sxx += t * t; sxy += t * y; m++; } } if (m < 4) return NaN; const sl = (m * sxy - sx * sy) / (m * sxx - sx * sx); return sl < 0 ? -60 / sl : NaN; }
  /* ---- T30 хэмжилт: синтетик импульсийн хариу → Шрёдерийн интеграл → −5…−35 дБ регресс (ISO 3382-2) ---- */
  function measT30(b) {
    const Tt = A.Te[b] * (1 + X.noise(0.03)), n = 1500, dt = Tt * 1.3 / n, k = 13.8155 / Tt, nfl = 10 ** -6.5, h = new Float64Array(n);
    for (let i = 0; i < n; i++) h[i] = Math.exp(-k * i * dt) * -Math.log(Math.random() || 1e-9) + nfl * -Math.log(Math.random() || 1e-9);
    const ic = Math.min(n, Math.round(Tt * 1.02 / dt)), Ls = new Float32Array(ic); let acc = 0; const Sd = new Float64Array(ic);
    for (let i = ic - 1; i >= 0; i--) { acc += h[i]; Sd[i] = acc; }
    for (let i = 0; i < ic; i++) Ls[i] = 10 * Math.log10(Sd[i] / Sd[0]);
    let sx = 0, sy = 0, sxx = 0, sxy = 0, m = 0; for (let i = 0; i < ic; i++) if (Ls[i] <= -5 && Ls[i] >= -35) { const t = i * dt; sx += t; sy += Ls[i]; sxx += t * t; sxy += t * Ls[i]; m++; }
    const sl = m > 2 ? (m * sxy - sx * sy) / (m * sxx - sx * sx) : -60 / Tt;
    return { T30: -60 / sl, Ls, dt, sl, b0: (sy - sl * sx) / Math.max(1, m) };
  }
  function screen() {
    const c = mon.ctx, W = mon.W, H = mon.H, b = bIdx(); scrDirty = false;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    tx(c, `Энергийн уналт — ${OCT[b]} Гц октав`, 30, 36, { s: 30, w: 800, c: "#e2e8f0" });
    tx(c, ROOM[p.room].n + `, V = ${grp(A.V)} м³`, W - 30, 36, { s: 22, c: "#94a3b8", a: "right" });
    const tmax = Math.max(0.3, A.Ts[b] * 1.15, A.Te[b] * 1.15) * 1000, st = tmax > 2500 ? 500 : tmax > 1200 ? 250 : 100, xt = []; for (let v = 0; v <= tmax; v += st) xt.push(v);
    const ax = axes(c, 96, 70, W - 130, H - 170, [0, tmax], [-60, 0], { xt, yt: [0, -10, -20, -30, -40, -50, -60], fs: 20, tc: "#94a3b8", grid: "rgba(148,163,184,.18)" });
    tx(c, "t, мс", W - 34, H - 62, { s: 20, c: "#94a3b8", a: "right" }); tx(c, "L, дБ", 30, 82, { s: 20, c: "#94a3b8" });
    c.save(); c.beginPath(); c.rect(96, 70, W - 130, H - 170); c.clip();
    const line = (T, col, dash) => { c.setLineDash(dash); c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(ax.X(0), ax.Y(0)); c.lineTo(ax.X(T * 1000), ax.Y(-60)); c.stroke(); c.setLineDash([]); };
    line(A.Ts[b], "#60a5fa", [14, 10]); line(A.Te[b], "#4ade80", []);
    const mm = meas && meas[b];
    if (mm) { c.strokeStyle = "#f8fafc"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < mm.Ls.length; i += 4) { const x = ax.X(i * mm.dt * 1000), y = ax.Y(Math.max(-60, mm.Ls[i])); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
      c.strokeStyle = "#f43f5e"; c.lineWidth = 2.5; c.setLineDash([8, 6]); c.beginPath(); const t5 = (-5 - mm.b0) / mm.sl, t35 = (-35 - mm.b0) / mm.sl; c.moveTo(ax.X(t5 * 1000), ax.Y(-5)); c.lineTo(ax.X(t35 * 1000), ax.Y(-35)); c.stroke(); c.setLineDash([]); }
    c.fillStyle = "#fb923c"; for (let i = 0; i < nDec; i++) { c.beginPath(); c.arc(ax.X(dec[i * 2] * 1000), ax.Y(Math.max(-60, dec[i * 2 + 1])), 4.5, 0, TAU); c.fill(); }
    c.restore();
    const yL = H - 46; tx(c, `Сабин ${nf(A.Ts[b], 2)} с`, 40, yL, { s: 22, w: 800, c: "#60a5fa" }); tx(c, `Эйринг ${nf(A.Te[b], 2)} с`, 270, yL, { s: 22, w: 800, c: "#4ade80" });
    tx(c, `Бөөмс ${isFinite(Tray) ? nf(Tray, 2) + " с" : pt >= 0 ? "…" : "—"}`, 520, yL, { s: 22, w: 800, c: "#fb923c" }); tx(c, `T30 ${mm ? nf(mm.T30, 2) + " с" : "—"}`, 760, yL, { s: 22, w: 800, c: "#f8fafc" });
    mon.refresh();
  }

  return {
    title: "Танхимын цуурайн хугацаа — Сабин, Эйринг, T30 хэмжилт",
    goal: "Танхимын эзлэхүүн, гадаргуугийн материалын октавын дуу шингээлтийн коэффициентоор цуурайн хугацааг (Сабин, Эйринг) тооцож, импульсийн хэмжилтээр (T30) шалгаж, зориулалтын зорилтот утгад (DIN 18041) акустик самбараар тааруулах.",
    kit: ["Танхимын макет (огтлолтой), материалын сонголт", "Додекаэдр дуу үүсгэгч + өсгөгч (ISO 3382)", "Хэмжих микрофон (1-р анги), октавын шүүлтүүртэй анализатор", "Акустик самбар 1.2 м өргөн, 2.1–2.4 м өндөр (50 мм эрдэс хөвөн, даавуун бүрээс)", "Материалын α-ийн хүснэгт (ISO 354-ийн ердийн утга)"],
    theory: "<p><b>Цуурайн хугацаа T (RT60)</b> — дуу үүсгэгчийг унтраасны дараа дууны түвшин 60 дБ буурах хугацаа. <b>Сабин:</b> <b>T = 0.161·V / A</b>, A = Σα<sub>i</sub>S<sub>i</sub> + ΣA<sub>объект</sub> + 4mV (м²), V — эзлэхүүн (м³), 4m — агаарын шингээлт (2 кГц-д 0.009, 4 кГц-д 0.030 м⁻¹).</p>" +
      "<p><b>Эйринг:</b> <b>T = 0.161·V / [−S·ln(1 − ᾱ) + 4mV]</b>, ᾱ = A/S. Шингээлт их (ᾱ &gt; 0.2) үед Сабин T-г хэтрүүлдэг тул Эйринг илүү зөв.</p>" +
      "<p><b>Хэмжилт (ISO 3382-2):</b> импульсийн хариу h(t)-ээс Шрёдерийн урвуу интеграл E(t) = ∫<sub>t</sub><sup>∞</sup>h²dτ; −5…−35 дБ хэсгийн шугаман регрессийн налуугаар <b>T30 = −60/налуу</b>.</p>" +
      "<p><b>Зорилтот утга (DIN 18041:2016)</b>, 500–1000 Гц, ±20 %: хичээл, харилцаа (A3) <b>T = 0.32·lg V − 0.17</b>; илтгэл (A2) <b>0.37·lg V − 0.14</b>; хөгжим (A1) <b>0.45·lg V + 0.07</b>. Ердийн муж: яриа 0.6–0.8 с, хөгжим 1.4–2.0 с. Критик зай r<sub>c</sub> = 0.057·√(V/T) — шууд ба цуурайт дууны түвшин тэнцэх зай.</p>" +
      "<p>Туяаны загвар: 320 энергийн бөөмс 50 % сарнисан ойлттой хайрцагт хөдөлж, ойлт бүрт E·(1 − α) болно — энергийн уналтын налуу нь T-г өгнө. Шингээлт жигд бус (жишээ нь хатуу шал, тааз ба шингээгч хана) үед дууны талбай сарнисан биш болж, бөөмсийн T Сабин/Эйрингээс урт гардаг (Фитцройн нөлөө) — энэ нь бодит танхимд ч ажиглагддаг.</p>",
    safety: "Додекаэдр дуу үүсгэгч 100–110 дБ хүртэл дуу гаргадаг — хэмжилтийн үед чихэвч (чих хамгаалагч) зүүнэ. Тэжээлийн утсыг гарцаар бүү тат. Өндөрт самбар суурилуулахад шат, бэхэлгээг шалгана.",
    steps: ["Танхимын төрөл (V, S)-ийг сонгож, шал, хана, тааз, суудлын материалыг оноож өгнө", "Октав бүрийн A = Σα·S + суудал/хүн + 4mV, Сабин ба Эйрингийн T-г харьцуулна", "«Импульс» — дууны бөөмсийн загвараар энерги унах явцыг ажиглана", "«T30 хэмжих» — Шрёдерийн муруйгаар хэмжсэн T30-ыг тооцоотой харьцуулна", "Зорилтот T_soll-той (DIN 18041) харьцуулж, акустик самбар нэмж T-г тааруулна", "Үзэгчдийн дүүргэлтийн нөлөөг (0 ↔ 100 %) шалгаж дүгнэнэ"],
    params: [
      { k: "room", n: "Танхим", opts: Object.entries(ROOM).map(([k, v]) => [k, v.n]), v: "cls" },
      { k: "floor", n: "Шал", opts: ["conc", "lino", "wood", "carpet"].map((k) => [k, MAT[k][0]]), v: "lino" },
      { k: "wall", n: "Хана", opts: ["plas", "brick", "gyp", "conc"].map((k) => [k, MAT[k][0]]), v: "plas" },
      { k: "ceil", n: "Тааз", opts: ["conc", "plas", "gyp", "tile"].map((k) => [k, MAT[k][0]]), v: "plas" },
      { k: "seat", n: "Суудал", opts: Object.entries(SEAT).map(([k, v]) => [k, v[0]]), v: "wood" },
      { k: "occ", n: "Үзэгчдийн дүүргэлт", u: "%", min: 0, max: 100, step: 5, v: 0 },
      { k: "pan", n: "Акустик самбар (хананд)", u: "м²", min: 0, max: 300, step: 2, v: 0 },
      { k: "curt", n: "Зузаан хөшиг (тайзны / самбарын хана)", bool: true, v: false },
      { k: "use", n: "Зориулалт (зорилт)", opts: Object.entries(USE).map(([k, v]) => [k, v[0]]), v: "a3" },
      { k: "band", n: "Октав (бөөмс, анализатор)", opts: OCT.map((f) => [String(f), f + " Гц"]), v: "1000" },
    ],
    actions: [{ k: "imp", n: "Импульс (бөөмс)", icon: "zap", pri: true }, { k: "meas", n: "T30 хэмжих (6 октав)", icon: "rec" }, { k: "add", n: "+10 м² самбар", icon: "plus" }],
    chart: { x: "Октав (1 = 125 … 6 = 4000 Гц)", y: "T, с", type: "both", xr: [1, 6], series: [{ n: "Сабин", c: "#2563eb" }, { n: "Эйринг", c: "#16a34a" }, { n: "T30 хэмж.", c: "#e11d48" }] },
    cols: ["f, Гц", "ᾱ", "A, м²", "T Сабин, с", "T Эйринг, с", "T30, с"],
    view: { pos: [0.6, 9.8, 15.6], target: [0.5, 1.2, 0] },
    reset() { meas = null; nMeas = 0; Tray = NaN; X.plotClear(); X.clearRows(); X.result(null); built = ""; compute(); dirty = false; X.step(0); X.step(1); },
    onParam(k) {
      if (k === "room") { X.setParam("use", ROOM[p.room].use); meas = null; X.plotSet(2, []); }
      if (["floor", "wall", "ceil", "seat"].includes(k)) X.step(0);
      if (k === "pan") X.step(4);
      if (k === "occ") X.step(5);
      if (k !== "band") { if (meas) { meas = null; X.plotSet(2, []); } }
      dirty = true; scrDirty = true;
    },
    onAction(k) {
      if (dirty) { compute(); dirty = false; }
      if (k === "imp") impulse();
      else if (k === "meas") {
        meas = OCT.map((_, b) => measT30(b));
        meas.forEach((m, b) => X.row([OCT[b], +A.ab[b].toFixed(3), +A.At[b].toFixed(1), +A.Ts[b].toFixed(2), +A.Te[b].toFixed(2), +m.T30.toFixed(2)]));
        X.plotSet(2, meas.map((m, i) => [i + 1, +m.T30.toFixed(3)])); nMeas++; X.step(3);
        const Tm = (meas[2].T30 + meas[3].T30) / 2, dv = (Tm / A.Tsoll - 1) * 100, ok = Math.abs(dv) <= 20;
        X.result(`${ROOM[p.room].n}: хэмжсэн T30<sub>500–1000</sub> = <b>${nf(Tm, 2)} с</b> (Эйринг ${nf(A.Tmid, 2)} с, Сабин ${nf(A.TmidS, 2)} с). Зорилт ${USE[p.use][0]}: T<sub>soll</sub> = ${nf(A.Tsoll, 2)} с → зөрүү ${dv >= 0 ? "+" : ""}${nf(dv, 0)} % — ${ok ? "<b>шаардлага хангана</b>" : dv > 0 ? "<b>хэт цуурайтай</b> — шингээлт нэмнэ (≈ " + nf(0.161 * A.V * (1 / A.Tsoll - 1 / Math.max(0.05, A.Tmid)), 0) + " м² нэмэлт A)" : "<b>хэт «дүлий»</b> — шингээлтийг багасгана"}. Акустик самбар ${nf(A.Span, 0)} м², үзэгч ${p.occ} %.`);
        scrDirty = true; if (ok) X.step(4);
      }
      else if (k === "add") { if (p.pan >= A.maxPan - 0.01) { X.note(`Самбар байрлуулах хананы талбай дууслаа (${nf(A.maxPan, 0)} м²) — цаашид таазыг акустик хавтангаар солих, хөшиг эсвэл хивс нэмэх хэрэгтэй`, true); return; } X.setParam("pan", Math.min(300, p.pan + 10)); dirty = true; compute(); dirty = false; X.step(4); X.note(`Акустик самбар: ${nf(A.Span, 0)} м² → T₅₀₀–₁₀₀₀ = ${nf(A.Tmid, 2)} с`); }
    },
    tick(dt) {
      if (dirty) { compute(); dirty = false; }
      if (pt >= 0) { pt += dt; const steps = 2, h = dt / steps; let e = 1; for (let i = 0; i < steps; i++) e = stepPar(h);
        decAcc += dt; if (decAcc >= 0.04 && nDec < 400) { decAcc = 0; dec[nDec * 2] = pt * pv / 343; dec[nDec * 2 + 1] = 10 * Math.log10(Math.max(1e-9, e)); nDec++; }
        if ((10 * Math.log10(Math.max(1e-9, e)) < -42 || pt > 10) && pt > 0.5) { Tray = fitDecay(-5, -25); pt = -1; scrDirty = true; X.note(`Бөөмсийн загвар: T ≈ ${nf(Tray, 2)} с (Эйринг ${nf(A.Te[bIdx()], 2)} с)`); }
        drawPar(); scrT += dt; if (scrT > 0.25) { scrT = 0; scrDirty = true; } }
      dod.rotation.y += dt * 0.3;
      if (scrDirty) screen();
    },
    read: () => A ? [["V / S", `${grp(A.V)} м³ / ${grp(A.S)} м²`], ["ᾱ (1 кГц)", nf(A.ab[3], 3)], ["A (500 Гц)", nf(A.At[2], 1), "м²"], ["T₅₀₀–₁₀₀₀ Эйринг", nf(A.Tmid, 2), "с"], ["T₅₀₀–₁₀₀₀ Сабин", nf(A.TmidS, 2), "с"], ["T_soll (±20 %)", `${nf(A.Tsoll, 2)} (${nf(A.Tsoll * 0.8, 2)}–${nf(A.Tsoll * 1.2, 2)})`, "с"], ["Бөөмсийн загвар T", isFinite(Tray) ? nf(Tray, 2) : "—", isFinite(Tray) ? "с" : ""], ["Критик зай r_c", nf(A.rc, 2), "м"], ["Акустик самбар", `${nf(A.Span, 0)} / ${nf(A.maxPan, 0)}`, "м²"]] : [],
    busy: () => pt >= 0,
    snap: () => ({ meas: nMeas }),
    load() { dirty = true; },
  };
};

/* ======================= insul — агаарын дуу тусгаарлалт (ISO 10140 лабораторийн өрөөнүүд) ======================= */
BP.insul = (X) => {
  const p = X.p, YB = 0.1, YF = 0.35, RH = 3.0, RHO_C2 = 1.21 * 343 * 343, C0 = 343, V2 = 6.25 * 5.2 * 3.0;
  const TY = {
    brick: { n: "Тоосгон хана (2 талдаа 15 мм шавардлага)", kind: "mass", rho: 1800, E: 8e9, nu: 0.2, eta: 0.015, pl: 51 },
    conc: { n: "Цутгамал төмөр бетон хана", kind: "mass", rho: 2400, E: 30e9, nu: 0.2, eta: 0.005, pl: 0 },
    gyp: { n: "Нэг давхар гипсэн хавтан 12.5 мм (каркас дээр)", kind: "leaf" },
    stud: { n: "Давхар каркас хана: 12.5 гипс + хөндий + 12.5 гипс", kind: "dbl" },
    glaz: { n: "Давхар шилтэй цонх 4 – хөндий – 4 мм", kind: "glaz" } };
  const FL = { lab: ["Лаборатори (хажуугийн дамжуулалтгүй)", null], heavy: ["Барилга: хүнд хажуу бүтэц", [55, 5]], light: ["Барилга: хөнгөн хажуу бүтэц", [44, 3]] };
  const L1B = [-2, 0, 1, 0, -1, -3], T2B = [1.8, 1.6, 1.45, 1.35, 1.2, 1.0], BGB = [30, 25, 19, 15, 13, 12];
  const GYP = { m: 10, E: 2.5e9, h: 0.0125, nu: 0.3, eta: 0.03 }, GLS = { m: 10, E: 70e9, h: 0.004, nu: 0.22, eta: 0.015 };
  const fcOf = (m, E, h, nu) => C0 * C0 / TAU * Math.sqrt(m / (E * h ** 3 / (12 * (1 - nu * nu))));
  // Sharp-ын нэг хавтгай: массын хууль → давхцлын тэгш хэсэг → fc-ээс дээш
  function Rleaf(f, m, fc, etaF) {
    const Rm = (ff) => 20 * Math.log10(m * ff) - 47, Ra = (ff) => 20 * Math.log10(m * ff) + 10 * Math.log10(2 * etaF(ff) * ff / (Math.PI * fc)) - 47;
    if (f < fc / 2) return Rm(f);
    if (f < fc) { const RA = Rm(fc / 2), RB = Ra(fc); return RA + (RB - RA) * Math.log2(f / (fc / 2)); }
    return Ra(f);
  }
  let M = null, dirty = true, meas = null, mi = -1, mt = 0, bt = 0, srcOn = false, built = "", RwM = null;

  function model() {
    const t = TY[p.type], o = { t, R: [], Rp: [], m: 0, fc: 0, f0: 0, S: 10.08, d: 0 };
    if (t.kind === "mass") { const d = p.thick / 1000, m = t.rho * d + t.pl, fc = fcOf(m, t.E, d, t.nu), etaF = (f) => t.eta + m / (485 * Math.sqrt(f));
      o.m = m; o.fc = fc; o.d = d + (t.pl ? 0.03 : 0); OCT.forEach((f) => o.R.push(Rleaf(f, m, fc, etaF))); o.emp = 37.5 * Math.log10(m) - 42; }
    else if (t.kind === "leaf") { const fc = fcOf(GYP.m, GYP.E, GYP.h, GYP.nu); o.m = GYP.m; o.fc = fc; o.d = 0.0125; OCT.forEach((f) => o.R.push(Rleaf(f, GYP.m, fc, () => GYP.eta))); }
    else if (t.kind === "dbl") { const d = clamp(p.cav, 40, 150) / 1000, m1 = GYP.m, m2 = GYP.m, fc = fcOf(GYP.m, GYP.E, GYP.h, GYP.nu), f0 = Math.sqrt(RHO_C2 * (m1 + m2) / (d * m1 * m2)) / TAU, fl = C0 / (TAU * d);
      o.m = m1 + m2; o.fc = fc; o.f0 = f0; o.d = d + 0.025;
      OCT.forEach((f) => { const R1 = Rleaf(f, m1, fc, () => GYP.eta), Rmt = 20 * Math.log10((m1 + m2) * f) - 47;
        let Rc = f < f0 ? Rmt : f < fl ? R1 + R1 + 20 * Math.log10(f * d) - 29 : R1 + R1 - 6;
        if (f >= f0) { if (!p.wool) Rc -= 8; Rc = Math.max(Rc, Rmt); }
        Rc -= (p.wool ? 4 : 10) * Math.exp(-(Math.log2(f / f0) ** 2) / 0.35);
        const Rb = Rmt + 16; // ган C-профилийн шугаман гүүр (Sharp, уян профилийн засвар)
        o.R.push(-10 * Math.log10(10 ** (-Rc / 10) + 10 ** (-Rb / 10))); }); }
    else { const d = clamp(p.gap, 6, 24) / 1000, fc = fcOf(GLS.m, GLS.E, GLS.h, GLS.nu), f0 = Math.sqrt(RHO_C2 * 2 * GLS.m / (d * GLS.m * GLS.m)) / TAU;
      o.m = 2 * GLS.m; o.fc = fc; o.f0 = f0; o.S = 1.875; o.d = d + 0.008;
      OCT.forEach((f) => o.R.push(Rleaf(f, 2 * GLS.m, fc, () => GLS.eta) - 9 * Math.exp(-(Math.log2(f / f0) ** 2) / 0.45))); }
    const fl = FL[p.flank][1];
    o.Rp = o.R.map((R, i) => fl ? -10 * Math.log10(10 ** (-R / 10) + 10 ** (-(fl[0] + fl[1] * Math.log2(OCT[i] / 500)) / 10)) : R);
    o.rw = rw717(o.R.slice(0, 5)); o.rwp = rw717(o.Rp.slice(0, 5));
    return o;
  }

  /* ---- 3D: хоёр өрөөтэй дуу тусгаарлалтын лаборатори (М 1:10) ---- */
  const cM = X.mat("#c9cbce", { r: 0.85 }), cut = X.mat("#8f949b", { r: 0.9 });
  put(X, span(ubox(X, "#e5e2dc", { r: 0.9 }), -7.4, 7.4, 0, YB, -3.3, 3.3));
  const srcSlab = put(X, span(ubox(X, cM), -6.85, -0.05, YB, YF, -2.85, 2.6)), recSlab = put(X, span(ubox(X, cM), 0.05, 6.85, YB + 0.06, YF, -2.85, 2.6));
  for (const [x, z] of [[0.4, -2.5], [6.5, -2.5], [0.4, 2.3], [6.5, 2.3], [3.4, -2.5], [3.4, 2.3]]) put(X, span(ubox(X, "#1f2937"), x - 0.25, x + 0.25, YB, YB + 0.06, z - 0.18, z + 0.18));
  const top = YF + RH;
  put(X, span(ubox(X, cM), -6.85, -0.05, YF, top, -2.85, -2.6)); put(X, span(ubox(X, cM), -6.85, -6.6, YF, top, -2.6, 2.6));
  put(X, span(ubox(X, cM), 0.05, 6.85, YF, top, -2.85, -2.6)); put(X, span(ubox(X, cM), 6.6, 6.85, YF, top, -2.6, 2.6));
  for (const [a, b] of [[-0.35, -0.05], [0.05, 0.35]]) { put(X, span(ubox(X, cM), a, b, YF, YF + 0.1, -2.6, 2.6)); put(X, span(ubox(X, cM), a, b, top - 0.1, top, -2.6, 2.6)); put(X, span(ubox(X, cM), a, b, YF + 0.1, top - 0.1, -2.6, -1.8)); put(X, span(ubox(X, cM), a, b, YF + 0.1, top - 0.1, 1.8, 2.6)); }
  put(X, span(ubox(X, "#1f2937"), -0.05, 0.05, YF, top, 1.8, 2.6));
  X.tag(srcSlab, "Дуу үүсгэгч өрөө (V₁ ≈ 98 м³, бетон)"); X.tag(recSlab, "Хүлээн авах өрөө — резин дэвсгэр дээр («хайрцаг дотор хайрцаг»)");
  let elem = null;
  function buildElem() {
    kill(elem); elem = new T.Group(); X.add(elem); built = p.type + "|" + p.thick + "|" + p.cav + "|" + p.gap + "|" + p.wool;
    const y0 = YF + 0.1, y1 = top - 0.1, z0 = -1.8, z1 = 1.8, add = (m) => { elem.add(m); return m; }, t = TY[p.type];
    if (t.kind === "mass") { const d = p.thick / 1000;
      if (p.type === "brick") { const bcv = canvas(256, 128), c = bcv.getContext("2d"), btex = ctex(bcv); c.fillStyle = "#d8d2c6"; c.fillRect(0, 0, 256, 128); for (let r = 0; r < 4; r++) for (let k = -1; k < 5; k++) { c.fillStyle = (r + k) % 3 ? "#b4583c" : "#a24e35"; c.fillRect(k * 64 + (r % 2) * 32 + 3, r * 32 + 3, 58, 26); }
        const mat = new T.MeshStandardMaterial({ map: btex, roughness: 0.9 }); btex.wrapS = btex.wrapT = T.RepeatWrapping; btex.repeat.set(3.6 / 0.5, 2.8 / 0.26);
        add(span(ubox(X, mat), -d / 2, d / 2, y0, y1, z0, z1)); add(span(ubox(X, "#ece6da"), -d / 2 - 0.015, -d / 2, y0, y1, z0, z1 - 1.1)); add(span(ubox(X, "#ece6da"), d / 2, d / 2 + 0.015, y0, y1, z0, z1)); }
      else add(span(ubox(X, "#a3a6ab", { r: 0.8 }), -d / 2, d / 2, y0, y1, z0, z1));
    } else if (t.kind === "leaf") { add(span(ubox(X, "#f3f2ee"), -0.02, 0.0, y0, y1, z0, z1)); for (let z = z0 + 0.05; z <= z1; z += 0.6) add(span(ubox(X, "#9ca3af", { m: 0.6 }), 0, 0.05, y0, y1, z - 0.025, z + 0.025)); }
    else if (t.kind === "dbl") { const d = clamp(p.cav, 40, 150) / 1000; add(span(ubox(X, "#f3f2ee"), -d / 2 - 0.0125, -d / 2, y0, y1, z0, z1)); add(span(ubox(X, "#f3f2ee"), d / 2, d / 2 + 0.0125, y0, y1, z0, z1));
      for (let z = z0 + 0.03; z <= z1; z += 0.6) add(span(ubox(X, "#9ca3af", { m: 0.6 }), -d / 2, d / 2, y0, y1, z - 0.025, z + 0.025));
      if (p.wool) add(span(ubox(X, "#e3bf55", { r: 0.95 }), -d / 2 + 0.003, d / 2 - 0.003, y0 + 0.01, y1 - 0.01, z0 + 0.06, z1 - 0.01)); }
    else { const d = clamp(p.gap, 6, 24) / 1000, wy0 = (y0 + y1) / 2 - 0.625, wy1 = wy0 + 1.25, wz = 0.75;
      add(span(ubox(X, cM), -0.15, 0.15, y0, wy0 - 0.06, z0, z1)); add(span(ubox(X, cM), -0.15, 0.15, wy1 + 0.06, y1, z0, z1)); add(span(ubox(X, cM), -0.15, 0.15, wy0 - 0.06, wy1 + 0.06, z0, -wz - 0.06)); add(span(ubox(X, cM), -0.15, 0.15, wy0 - 0.06, wy1 + 0.06, wz + 0.06, z1));
      const fr = "#8a5a32"; add(span(ubox(X, fr), -0.05, 0.05, wy0 - 0.06, wy0, -wz - 0.06, wz + 0.06)); add(span(ubox(X, fr), -0.05, 0.05, wy1, wy1 + 0.06, -wz - 0.06, wz + 0.06)); add(span(ubox(X, fr), -0.05, 0.05, wy0, wy1, -wz - 0.06, -wz)); add(span(ubox(X, fr), -0.05, 0.05, wy0, wy1, wz, wz + 0.06));
      for (const x of [-d / 2 - 0.002, d / 2 - 0.002]) { const g = add(span(ubox(X, X.glass()), x, x + 0.004, wy0, wy1, -wz, wz)); g.renderOrder = 2; }
      add(span(ubox(X, "#9ca3af", { m: 0.7 }), -d / 2, d / 2, wy0, wy0 + 0.012, -wz, wz)); add(span(ubox(X, "#9ca3af", { m: 0.7 }), -d / 2, d / 2, wy1 - 0.012, wy1, -wz, wz)); }
    shadow(elem); elem.traverse((m) => { if (m.isMesh) X.tag(m, "Шалгах хана: " + TY[p.type].n); });
  }
  // дуу үүсгэгч, микрофон, долгион
  const spk = new T.Group(); X.add(spk, -4.4, YF, 0.7);
  const dod = new T.Mesh(new T.DodecahedronGeometry(0.24, 0), X.mat("#1f2937", { r: 0.4, m: 0.3, flat: true })); dod.position.y = 1.5; spk.add(dod);
  for (let i = 0; i < 3; i++) { const lg = X.cyl(0.02, 0.02, 1.4, "#94a3b8", { m: 0.7 }); lg.rotation.set(0, i * TAU / 3, 0.3); lg.position.set(Math.cos(i * TAU / 3) * 0.2, 0, -Math.sin(i * TAU / 3) * 0.2); spk.add(lg); }
  X.tag(spk, "Додекаэдр дуу үүсгэгч — ягаан шуугиан");
  const booms = [[-2.5, -0.7], [3.3, -0.5]].map(([x, z]) => { const g = new T.Group(); X.add(g, x, YF, z); g.add(X.cyl(0.03, 0.03, 1.35, "#64748b", { m: 0.6 })); const arm = new T.Group(); arm.position.y = 1.35; g.add(arm);
    const a = X.cyl(0.015, 0.015, 1.0, "#94a3b8", { m: 0.7 }); a.rotation.z = -Math.PI / 2; arm.add(a); const mic = X.cyl(0.03, 0.02, 0.14, "#e5e7eb", { m: 0.6 }); mic.rotation.z = -Math.PI / 2; mic.position.x = 1.0; arm.add(mic); X.tag(g, "Эргэдэг микрофоны тулгуур (орон зайн дундаж түвшин)"); return arm; });
  const planes = (x0, x1) => [new T.Plane(new T.Vector3(1, 0, 0), -x0), new T.Plane(new T.Vector3(-1, 0, 0), x1), new T.Plane(new T.Vector3(0, 1, 0), -YF), new T.Plane(new T.Vector3(0, -1, 0), top), new T.Plane(new T.Vector3(0, 0, 1), 2.6), new T.Plane(new T.Vector3(0, 0, -1), 2.6)];
  const sg = new T.SphereGeometry(1, 28, 18), pS = planes(-6.6, -0.35), pR = planes(0.35, 6.6);
  const waves = [0, 1, 2, 3, 4, 5].map((i) => { const m = new T.Mesh(sg, new T.MeshBasicMaterial({ color: X.col(i < 3 ? "#60a5fa" : "#f87171"), transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, clippingPlanes: i < 3 ? pS : pR, toneMapped: false })); m.renderOrder = 5; m.visible = false; X.add(m); return m; });
  const brd = cplane(9.2, 2.3, 1024); X.add(brd.mesh, 0, 4.9, -6.78); put(X, span(ubox(X, "#334155"), -4.72, 4.72, 3.63, 6.17, -6.9, -6.8));
  X.tag(brd.mesh, "Анализаторын дэлгэц — L₁, L₂ октавын түвшин");
  X.label("Дуу үүсгэгч өрөө", [-3.6, top + 0.35, -2.4]); X.label("Хүлээн авах өрөө", [3.6, top + 0.35, -2.4]); const lbW = X.label("", [0, top + 0.5, 1.2], { cls: "big" });
  X.label("Резин дэвсгэр", [6.5, YB + 0.3, 2.9]);

  function compute() {
    const key = p.type + "|" + p.thick + "|" + p.cav + "|" + p.gap + "|" + p.wool; if (key !== built) buildElem();
    M = model(); X.plotSet(0, M.R.map((r, i) => [i + 1, +r.toFixed(1)]));
    setL(lbW, `S = ${nf(M.S, M.S < 5 ? 2 : 1)} м² · m′ = ${nf(M.m, 0)} кг/м²`); drawBoard();
  }
  function drawBoard() {
    const c = brd.ctx, W = brd.W, H = brd.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    tx(c, "Октавын түвшин, дБ", 24, 24, { s: 22, w: 800, c: "#e2e8f0" });
    const x0 = 70, x1 = 640, y0 = 46, y1 = H - 34, Y = (v) => y1 - clamp(v, 0, 110) / 110 * (y1 - y0);
    c.strokeStyle = "rgba(148,163,184,.25)"; c.lineWidth = 1; for (let v = 0; v <= 100; v += 20) { c.beginPath(); c.moveTo(x0, Y(v)); c.lineTo(x1, Y(v)); c.stroke(); tx(c, v, x0 - 8, Y(v), { s: 16, c: "#94a3b8", a: "right" }); }
    const gw = (x1 - x0) / 6;
    for (let b = 0; b < 6; b++) { const gx = x0 + b * gw, m = meas && meas[b];
      tx(c, OCTN[b], gx + gw / 2, y1 + 16, { s: 17, c: "#cbd5e1", a: "center", w: 700 });
      if (m) { c.fillStyle = "#3b82f6"; c.fillRect(gx + gw * 0.12, Y(m.L1), gw * 0.24, y1 - Y(m.L1)); c.fillStyle = "#ef4444"; c.fillRect(gx + gw * 0.4, Y(m.L2), gw * 0.24, y1 - Y(m.L2)); c.fillStyle = "#64748b"; c.fillRect(gx + gw * 0.68, Y(m.B), gw * 0.18, y1 - Y(m.B)); }
      else if (b === mi) { c.fillStyle = "rgba(59,130,246,.5)"; const L1n = 99 + L1B[b], hh = Math.min(1, mt / 0.6); c.fillRect(gx + gw * 0.12, Y(L1n * hh), gw * 0.24, y1 - Y(L1n * hh)); } }
    const lg = (x, col, t) => { c.fillStyle = col; c.fillRect(x, 16, 16, 14); tx(c, t, x + 22, 23, { s: 17, c: "#cbd5e1" }); };
    lg(300, "#3b82f6", "L₁"); lg(370, "#ef4444", "L₂"); lg(440, "#64748b", "Суурь B₂");
    const rx = 680, mw = W - rx - 14; tx(c, TY[p.type].n, rx, 30, { s: 19, w: 800, c: "#f8fafc", mw });
    if (M) { tx(c, `Тооцоо: Rw = ${M.rw.Rw} дБ (C = ${M.rw.C}; Ctr = ${M.rw.Ctr})`, rx, 68, { s: 21, w: 700, c: "#93c5fd", mw });
      tx(c, `fc = ${grp(M.fc)} Гц${M.f0 ? ` · f₀ = ${grp(M.f0)} Гц` : ""}`, rx, 102, { s: 20, c: "#cbd5e1", mw });
      if (FL[p.flank][1]) tx(c, `Хажуугийн замтай R′w = ${M.rwp.Rw} дБ`, rx, 136, { s: 20, c: "#fcd34d", mw }); }
    if (RwM) tx(c, `Хэмжсэн: ${FL[p.flank][1] ? "R′w" : "Rw"} = ${RwM.Rw} дБ (${RwM.C}; ${RwM.Ctr})`, rx, 176, { s: 24, w: 800, c: "#86efac", mw });
    else if (mi >= 0) tx(c, `Хэмжиж байна… ${OCT[mi]} Гц`, rx, 176, { s: 22, w: 700, c: "#fcd34d", mw });
    else tx(c, "«Хэмжилт эхлүүлэх» товчийг дарна уу", rx, 176, { s: 19, c: "#94a3b8", mw });
    brd.refresh();
  }
  function measBand(b) {
    const f = OCT[b], L1 = 99 + L1B[b] + X.noise(0.4), T2 = T2B[b] * (1 + X.noise(0.03)), A2 = 0.16 * V2 / T2, Rt = M.Rp[b] + X.noise(0.6);
    const L2 = L1 - Rt + 10 * Math.log10(M.S / A2), B = BGB[b] + X.noise(0.5), L2m = 10 * Math.log10(10 ** (L2 / 10) + 10 ** (B / 10));
    const lim = L2m - B <= 6, L2c = lim ? L2m - 1.3 : 10 * Math.log10(10 ** (L2m / 10) - 10 ** (B / 10)), D = L1 - L2c, R = D + 10 * Math.log10(M.S / A2);
    return { f, L1, L2: L2m, B, T2, A2, D, R, lim };
  }
  function finish() {
    const R5 = meas.slice(0, 5).map((m) => m.R); RwM = rw717(R5);
    X.plotSet(2, REF717.map((v, i) => [i + 1, v + RwM.sh])); X.step(4); if (FL[p.flank][1]) X.step(5);
    const t = TY[p.type], req = RwM.Rw >= 52 ? "орон сууц хоорондын хананы шаардлагыг (Rw ≥ 52 дБ, СНиП 23-03-2003) <b>хангана</b>" : RwM.Rw >= 43 ? "орон сууцны доторх хаалтын шаардлагыг (≥ 43 дБ) хангана, айл хоорондын (≥ 52 дБ) шаардлагыг <b>хангахгүй</b>" : "орон сууцны хаалтын шаардлагыг <b>хангахгүй</b>";
    X.result(`${t.n}: хэмжсэн <b>${FL[p.flank][1] ? "R′" : "R"}<sub>w</sub>(C; C<sub>tr</sub>) = ${RwM.Rw} (${RwM.C}; ${RwM.Ctr}) дБ</b> — тооцоо (Sharp) R<sub>w</sub> = ${M.rw.Rw} дБ${M.emp ? `, EN 12354-1-ийн эмпирик томьёо 37.5·lg m′ − 42 = ${nf(M.emp, 1)} дБ` : ""}. ${FL[p.flank][1] ? `Барилга дээр хажуугийн замаар дамжих тул хэмжилт нь R′w (тооцоогоор ≈ ${M.rwp.Rw} дБ) — хаалтын өөрийн Rw-ээс бага. ` : ""}${M.f0 ? `Масс–агаар–масс резонанс f₀ ≈ ${grp(M.f0)} Гц-д R унана. ` : ""}Давхцлын давтамж fc ≈ ${grp(M.fc)} Гц. Үр дүн ${req}.${meas.some((m) => m.lim) ? " (Зарим октавт L₂ суурь шуугианаас ≤ 6 дБ их — R-ийг «≥» хязгаар утгаар өгөв.)" : ""}`);
  }

  return {
    title: "Агаарын дуу тусгаарлалт — массын хууль, давхцал, Rw (ISO 10140 / 717-1)",
    goal: "Хоёр өрөөтэй лабораторид шалгах ханын түвшний зөрүү D = L₁ − L₂, хүлээн авах өрөөний шингээлт A₂-оор дуу тусгаарлах чадвар R-ийг октав бүрт хэмжиж, тооцооны (массын хууль, давхцал, масс–агаар–масс резонанс) муруйтай харьцуулан, жинлэсэн индекс Rw (C; Ctr)-ийг тодорхойлох.",
    kit: ["Дуу тусгаарлалтын лаборатори: дуу үүсгэгч ба хүлээн авах өрөө (V ≈ 98 м³, «хайрцаг дотор хайрцаг»)", "Шалгах нүх S = 10 м² (цонхонд 1.25 × 1.5 м)", "Додекаэдр дуу үүсгэгч, ягаан шуугианы генератор, өсгөгч", "2 эргэдэг микрофоны тулгуур, 1-р ангийн 2 сувагт анализатор", "Шалгах хана: тоосго, бетон, гипсэн хавтан, давхар каркас, давхар шил"],
    theory: "<p><b>Дуу тусгаарлах чадвар</b> R = 10·lg(1/τ), τ — дамжуулсан ба тусах дууны энергийн харьцаа. Лабораторийн хэмжилт (ISO 10140-2): <b>R = L₁ − L₂ + 10·lg(S/A₂)</b>, A₂ = 0.16·V₂/T₂. Суурь шуугианы засвар: L₂ − B ≤ 6 дБ бол 1.3 дБ хасаж «хязгаар» гэж тэмдэглэнэ.</p>" +
      "<p><b>Массын хууль</b> (талбайн тусгал): <b>R = 20·lg(m′f) − 47</b> дБ — масс эсвэл давтамж 2 дахин өсөхөд +6 дБ. <b>Давхцлын давтамж</b> <b>f<sub>c</sub> = c²/(2π)·√(m′/B)</b>, B = Eh³/[12(1 − ν²)]: хавтангийн гулзайлтын долгион агаарын долгионтой давхцаж R огцом буурна; f &gt; f<sub>c</sub> үед R = 20·lg(m′f) + 10·lg(2ηf/(πf<sub>c</sub>)) − 47 (Sharp), η = η<sub>0</sub> + m′/(485√f).</p>" +
      "<p><b>Давхар хана:</b> масс–агаар–масс резонанс <b>f₀ = (1/2π)·√[ρc²(m₁ + m₂)/(d·m₁m₂)]</b>; f₀-оос дээш R = R₁ + R₂ + 20·lg(fd) − 29, f &gt; c/(2πd) үед R₁ + R₂ − 6. Хөндийн эрдэс хөвөн резонансыг сааруулна; каркасын профиль «дууны гүүр» болж R-ийг хязгаарлана.</p>" +
      "<p><b>Rw (ISO 717-1):</b> лавлах муруйг (октав: 36, 45, 52, 55, 56 дБ) 1 дБ-ээр шилжүүлж, таагүй хазайлтын нийлбэр ≤ 10 дБ байх хамгийн өндөр байрлалын 500 Гц дахь утга. Спектрийн засвар C (ягаан шуугиан), C<sub>tr</sub> (замын хөдөлгөөн). Барилга дээр хажуугийн замаар дамжих тул R′w &lt; Rw. Шаардлага: орон сууц хоорондын хана Rw ≥ 52 дБ, айлын доторх хаалт ≥ 43 дБ (СНиП 23-03-2003).</p>",
    safety: "Хэмжилтийн үед дуу үүсгэгч өрөөнд 100 дБ-ээс их түвшин үүсдэг — хаалгыг хааж, өрөөнд хүн байлгахгүй, чих хамгаалагч хэрэглэнэ. Хүнд хана суурилуулахад өргөх механизм, хамгаалалтын гутал, малгай хэрэглэнэ.",
    steps: ["Шалгах ханын төрөл, зузаан / хөндийг сонгож m′, fc, f₀-ийг тодорхойлно", "Дуу үүсгэгчийг асааж хоёр өрөөнд L₁, L₂-ийг октав бүрт хэмжинэ (эргэдэг микрофон)", "Хүлээн авах өрөөний T₂ → A₂ = 0.16·V/T₂; суурь шуугианы засвар хийнэ", "R = D + 10·lg(S/A₂)-г тооцож, тооцооны (Sharp) муруйтай харьцуулна", "Лавлах муруйг шилжүүлж Rw (C; Ctr)-ийг ISO 717-1-ээр олно", "Хажуугийн дамжуулалтын нөлөөг (R′w) шалгаж, нормтой харьцуулна"],
    params: [
      { k: "type", n: "Шалгах хана", opts: Object.entries(TY).map(([k, v]) => [k, v.n]), v: "brick" },
      { k: "thick", n: "Массив хананы зузаан (тоосго, бетон)", u: "мм", min: 100, max: 510, step: 10, v: 250 },
      { k: "cav", n: "Каркас ханын хөндий", u: "мм", min: 40, max: 150, step: 5, v: 75 },
      { k: "wool", n: "Хөндийд эрдэс хөвөн (каркас хана)", bool: true, v: true },
      { k: "gap", n: "Шил хоорондын зай (цонх)", u: "мм", min: 6, max: 24, step: 1, v: 16 },
      { k: "flank", n: "Хажуугийн дамжуулалт", opts: Object.entries(FL).map(([k, v]) => [k, v[0]]), v: "lab" },
    ],
    actions: [{ k: "meas", n: "Хэмжилт эхлүүлэх (6 октав)", icon: "play", pri: true }, { k: "src", n: "Дуу үүсгэгч асаах / унтраах", icon: "zap" }, { k: "rw", n: "Rw үнэлэх (тооцоогоор)", icon: "check" }],
    chart: { x: "Октав (1 = 125 … 6 = 4000 Гц)", y: "R, дБ", type: "both", xr: [1, 6], series: [{ n: "Тооцоо (Sharp)", c: "#2563eb" }, { n: "Хэмжсэн R", c: "#e11d48" }, { n: "Лавлах муруй (шилж.)", c: "#16a34a" }] },
    cols: ["f, Гц", "L₁, дБ", "L₂, дБ", "B₂, дБ", "T₂, с", "D, дБ", "R, дБ"],
    view: { pos: [-7.0, 10.0, 13.0], target: [-0.3, 1.4, -0.8] },
    reset() { meas = null; mi = -1; RwM = null; srcOn = false; X.plotClear(); X.clearRows(); X.result(null); compute(); dirty = false; X.step(0); },
    onParam() { dirty = true; X.step(0); if (mi < 0 && meas) { meas = null; RwM = null; X.plotSet(1, []); X.plotSet(2, []); } },
    onAction(k) {
      if (dirty) { compute(); dirty = false; }
      if (k === "meas") { meas = []; mi = 0; mt = 0; RwM = null; srcOn = true; X.plotSet(1, []); X.plotSet(2, []); X.act("meas", { on: true }); X.step(1); drawBoard(); }
      else if (k === "src") { srcOn = !srcOn; X.act("src", { on: srcOn }); }
      else if (k === "rw") { X.plotSet(2, REF717.map((v, i) => [i + 1, v + M.rw.sh])); X.step(4);
        X.result(`Тооцооны муруйгаар (Sharp): <b>Rw(C; Ctr) = ${M.rw.Rw} (${M.rw.C}; ${M.rw.Ctr}) дБ</b>, лавлах муруйг ${M.rw.sh >= 0 ? "+" : ""}${M.rw.sh} дБ шилжүүлэв. m′ = ${nf(M.m, 0)} кг/м², fc ≈ ${grp(M.fc)} Гц${M.f0 ? `, f₀ ≈ ${grp(M.f0)} Гц` : ""}${M.emp ? `; эмпирик 37.5·lg m′ − 42 = ${nf(M.emp, 1)} дБ` : ""}.${FL[p.flank][1] ? ` Хажуугийн замтай R′w = ${M.rwp.Rw} дБ.` : ""}`); }
    },
    tick(dt, t) {
      if (dirty) { compute(); dirty = false; }
      if (mi >= 0) { mt += dt; if (mt >= 1.1) { const m = measBand(mi); meas.push(m); X.row([m.f, +m.L1.toFixed(1), +m.L2.toFixed(1), +m.B.toFixed(1), +m.T2.toFixed(2), +m.D.toFixed(1), m.lim ? "≥" + m.R.toFixed(1) : +m.R.toFixed(1)]); X.plot(1, mi + 1, +m.R.toFixed(1)); if (mi === 0) X.step(2); mt = 0; mi++; X.step(3);
          if (mi >= 6) { mi = -1; srcOn = false; X.act("meas", { on: false }); finish(); } }
        bt += dt; if (bt >= 0.1 || mt === 0 || mi < 0) { bt = 0; drawBoard(); } }
      booms.forEach((a, i) => { a.rotation.y += dt * (srcOn ? 0.7 : 0.15) * (i ? -1 : 1); });
      const on = srcOn || mi >= 0, Ravg = M ? M.Rp.reduce((a, b) => a + b, 0) / 6 : 40, tr = clamp((75 - Ravg) / 55, 0.04, 1);
      waves.forEach((w, i) => { w.visible = on; if (!on) return; const ph = (t * 0.55 + (i % 3) / 3) % 1;
        if (i < 3) { w.position.set(-4.4, YF + 1.5, 0.7); w.scale.setScalar(0.3 + ph * 6.5); w.material.opacity = 0.32 * (1 - ph); }
        else { w.position.set(0.3, YF + 1.5, 0); w.scale.setScalar(0.2 + ph * 6.0); w.material.opacity = 0.32 * (1 - ph) * tr; } });
      dod.rotation.y += dt * 0.25;
    },
    read: () => M ? [["Гадаргуугийн масс m′", nf(M.m, 0), "кг/м²"], ["Давхцлын давтамж fc", grp(M.fc), "Гц"], ["Резонанс f₀", M.f0 ? grp(M.f0) : "—", M.f0 ? "Гц" : ""], ["Rw (C; Ctr) тооцоо", `${M.rw.Rw} (${M.rw.C}; ${M.rw.Ctr})`, "дБ"], ["Rw хэмжсэн", RwM ? `${RwM.Rw} (${RwM.C}; ${RwM.Ctr})` : mi >= 0 ? "хэмжиж байна…" : "—", RwM ? "дБ" : ""], ["R′w (хажуугийн зам)", FL[p.flank][1] ? String(M.rwp.Rw) : "= Rw", FL[p.flank][1] ? "дБ" : ""], ["EN 12354 эмпирик", M.emp ? nf(M.emp, 1) : "—", M.emp ? "дБ" : ""], ["Шалгах талбай S", nf(M.S, 2), "м²"]] : [],
    busy: () => mi >= 0,
    snap: () => ({ mi, src: srcOn }),
    load(s) { if (!s) return; srcOn = !!s.src; dirty = true; },
  };
};

/* ======================= wall — олон давхар хананы U, температур, Глазерын арга ======================= */
BP.wall = (X) => {
  const p = X.p, RSI = 0.13, RSE = 0.04, D0 = 2.0e-10, PHE = 0.85, RREQ = 3.0, Y0 = 0.25, Y1 = 3.75, ZF = 1.5;
  const MT = {
    pl: { n: "Цемент-шохойн шавардлага", s: "Шавардлага", lam: 0.87, mu: 12, c: "#e9e4d8" },
    gb: { n: "Гипсэн хавтан 12.5 мм", s: "Гипс", lam: 0.25, mu: 8, c: "#f4f4f2" },
    brick: { n: "Керамик тоосгон өрлөг", s: "Тоосго", lam: 0.76, mu: 10, c: "#b4583c" },
    aac: { n: "Газобетон D500", s: "Газобетон", lam: 0.16, mu: 8, c: "#dedbd2" },
    rc: { n: "Төмөр бетон", s: "Бетон", lam: 2.04, mu: 100, c: "#9ca3af" },
    eps: { n: "EPS хөөсөнцөр", s: "EPS", lam: 0.038, mu: 60, c: "#f8fafc" },
    mw: { n: "Эрдэс хөвөн", s: "Эрдэс хөвөн", lam: 0.040, mu: 1.2, c: "#e3bf55" },
    xps: { n: "XPS хөөсөнцөр", s: "XPS", lam: 0.034, mu: 150, c: "#8fc1ea" },
    air: { n: "Агаарын үе 40 мм (агааржуулалтгүй)", s: "Агаар", R: 0.18, mu: 1, c: "#dbeafe" },
    vb: { n: "Уур тусгаарлагч хальс (sd ≈ 50 м)", s: "Хальс", lam: 0.4, mu: 250000, c: "#1e3a8a" },
    rnd: { n: "Гадна эрдэс шавардлага", s: "Гадна шав.", lam: 0.87, mu: 20, c: "#cfc9bd" } };
  const psat = (t) => (t >= 0 ? 610.5 * Math.exp(17.269 * t / (237.3 + t)) : 610.5 * Math.exp(21.875 * t / (265.5 + t)));
  const dew = (pv) => { const a = Math.log(Math.max(1, pv) / 610.5); return pv >= 610.5 ? 237.3 * a / (17.269 - a) : 265.5 * a / (21.875 - a); };
  const lay = (k, d) => { const m = MT[k]; return { k, d, R: m.R != null ? m.R : d / m.lam, sd: m.mu * d, m }; };
  let C = null, dirty = true, hb = null, built = "";

  function layers() {
    const Ls = [], ins = p.ins !== "none", di = p.di / 1000;
    if (ins && p.pos === "in" && di > 0) { Ls.push(lay("gb", 0.0125)); if (p.vb) Ls.push(lay("vb", 0.0002)); Ls.push(lay(p.ins, di)); Ls.push(lay(p.main, p.dm / 1000)); Ls.push(lay("rnd", 0.015)); }
    else { if (p.dp > 0) Ls.push(lay("pl", p.dp / 1000)); if (p.vb) Ls.push(lay("vb", 0.0002)); Ls.push(lay(p.main, p.dm / 1000));
      if (ins && di > 0) { if (p.air) Ls.push(lay("air", 0.04)); Ls.push(lay(p.ins, di)); Ls.push(lay("rnd", 0.008)); } else Ls.push(lay("rnd", 0.015)); }
    return Ls;
  }
  function calc() {
    const Ls = layers(), RT = RSI + Ls.reduce((a, l) => a + l.R, 0) + RSE, U = 1 / RT, ti = p.ti, te = p.te, dT = ti - te;
    const pts = [], ifc = [0]; let Rc = RSI, x = 0, sc = 0;
    pts.push({ x: 0, s: 0, t: ti - dT * RSI / RT });
    for (const l of Ls) { const n = l.k === "vb" ? 1 : clamp(Math.ceil(l.d / 0.005), 2, 24);
      for (let k = 1; k <= n; k++) { const f = k / n; pts.push({ x: (x + l.d * f) * 1000, s: sc + l.sd * f, t: ti - dT * (Rc + l.R * f) / RT }); }
      x += l.d; sc += l.sd; Rc += l.R; ifc.push(pts.length - 1); }
    for (const q of pts) q.ps = psat(q.t);
    const sdT = sc, pi = p.phi / 100 * psat(ti), pe = PHE * psat(te), tsi = pts[0].t, tse = pts[pts.length - 1].t;
    // Глазер: (0, p_i) → (sd_T, p_e) хүртэлх «чангалсан утас» = p_sat-ийн доод гүдгэр бүрхүүл
    const arr = [{ s: 0, p: pi, k: -1 }]; for (let i = 1; i < pts.length - 1; i++) arr.push({ s: pts[i].s, p: pts[i].ps, k: i }); arr.push({ s: sdT, p: pe, k: -1 });
    const hull = []; const cr = (o, a, b) => (a.s - o.s) * (b.p - o.p) - (a.p - o.p) * (b.s - o.s);
    for (const q of arr) { while (hull.length >= 2 && cr(hull[hull.length - 2], hull[hull.length - 1], q) <= 0) hull.pop(); hull.push(q); }
    const cond = hull.slice(1, -1).filter((q) => q.k > 0);
    const pAt = (s) => { for (let i = 1; i < hull.length; i++) if (s <= hull[i].s + 1e-12) { const a = hull[i - 1], b = hull[i]; return b.s > a.s ? a.p + (b.p - a.p) * (s - a.s) / (b.s - a.s) : b.p; } return pe; };
    for (const q of pts) { q.pg = Math.min(pAt(q.s), q === pts[0] ? pi : q.ps); q.pl = sdT > 0 ? pi - (pi - pe) * q.s / sdT : pi; }
    pts[0].pg = pi;
    let gc = 0; if (cond.length) { const a = cond[0], b = cond[cond.length - 1]; gc = D0 * ((pi - a.p) / Math.max(1e-9, a.s) - (b.p - pe) / Math.max(1e-9, sdT - b.s)); gc = Math.max(0, gc); }
    let zx0 = null, zx1 = null; for (const q of pts) if (q.pl > q.ps) { if (zx0 == null) zx0 = q.x; zx1 = q.x; }
    const tdp = dew(pi), fR = (tsi - te) / Math.max(0.1, dT);
    return { Ls, RT, U, R0: RT, pts, ifc, sdT, pi, pe, tsi, tse, cond, gc, gday: gc * 86400 * 1000, zx0, zx1, tdp, fR, dt: ti - tsi, surf: pi > psat(tsi), T: x * 1000 };
  }

  /* ---- 3D: халуун хайрцаг (ISO 8990) — сорьцын бодит масштаб 1 : 1 (1 нэгж = 100 мм) ---- */
  put(X, span(ubox(X, "#e5e2dc", { r: 0.9 }), -7.8, 7.8, 0, 0.08, -2.2, 2.4));
  const pan = (c) => ubox(X, c, { r: 0.7 });
  const cold = { g: new T.Group() }, hot = { g: new T.Group() }; X.add(cold.g); X.add(hot.g);
  for (const [o, inC, sgn] of [[cold, "#d6e6fb", -1], [hot, "#fbe5d4", 1]]) {
    o.back = pan(inC); o.top = pan("#eef2f7"); o.bot = pan("#eef2f7"); o.end = pan("#eef2f7"); o.edgeT = pan("#cbd5e1"); [o.back, o.top, o.bot, o.end, o.edgeT].forEach((m) => o.g.add(m));
    o.fan = new T.Group(); o.g.add(o.fan); const hub = X.cyl(0.12, 0.12, 0.12, "#334155"); hub.rotation.z = Math.PI / 2; o.fan.add(hub);
    o.blades = new T.Group(); o.fan.add(o.blades); for (let i = 0; i < 4; i++) { const b = X.box(0.04, 0.5, 0.16, "#64748b", { m: 0.4 }); b.rotation.x = i * Math.PI / 2; o.blades.add(b); }
    const ring = new T.Mesh(new T.TorusGeometry(0.58, 0.04, 8, 28), X.mat("#94a3b8", { m: 0.5 })); ring.rotation.y = Math.PI / 2; o.fan.add(ring);
    if (sgn < 0) { o.coil = new T.Group(); o.g.add(o.coil); for (let i = 0; i < 9; i++) o.coil.add(X.box(0.03, 1.6, 0.9, "#cbd5e1", { m: 0.6 })); o.coil.children.forEach((m, i) => (m.position.x = i * 0.07)); }
    else { o.coil = new T.Group(); o.g.add(o.coil); for (let i = 0; i < 3; i++) { const h = X.cyl(0.035, 0.035, 2.2, "#7f1d1d", { e: "#ff4d1f", ei: 1.1 }); h.rotation.x = Math.PI / 2; h.position.y = i * 0.32; o.coil.add(h); } }
  }
  X.tag(cold.g, "Хүйтэн камер — гадна агаарын нөхцөл (хөргөгч, сэнс)"); X.tag(hot.g, "Халуун камер — дотор агаарын нөхцөл (халаагуур, сэнс)");
  let spec = null;
  const tcs = Array.from({ length: 10 }, () => { const m = X.add(X.sphere(0.06, "#dc2626", { seg: 10 })); X.tag(m, "Термопар (T төрлийн)"); return m; });
  const hfm = X.add(X.cyl(0.26, 0.26, 0.03, "#111827", { m: 0.3 })); hfm.rotation.z = Math.PI / 2; X.tag(hfm, "Дулааны урсгал хэмжигч (ISO 9869)");
  const prof = cplane(1, 1, 1024, { H: 512, alpha: true }); X.add(prof.mesh); X.tag(prof.mesh, "Температурын тархалт (сорьцын огтлол дээр)");
  const drops = Array.from({ length: 14 }, () => { const m = X.add(X.sphere(0.05, "#7dd3fc", { seg: 8 })); m.visible = false; return m; });
  const lbE = X.label("", [0, 0, 0]), lbI = X.label("", [0, 0, 0]), lbSi = X.label("", [0, 0, 0], { cls: "hot" }), lbSe = X.label("", [0, 0, 0]), lbC = X.label("", [0, 0, 0], { cls: "big" });
  const ov = X.overlay({ title: "Температурын тархалт хананы зузаанаар", w: 320, h: 214 });
  const yT = (t) => 0.45 + (clamp(t, -48, 28) + 45) / 70 * 3.1;

  function build3d() {
    const key = C.Ls.map((l) => l.k + l.d).join("|"); if (key === built) return; built = key;
    kill(spec); spec = new T.Group(); X.add(spec);
    const T10 = C.T / 100, xo = -T10 / 2, xi = T10 / 2; let xr = xi;
    for (const l of C.Ls) { const w = Math.max(l.d * 10, l.k === "vb" ? 0.02 : 0.01); const m = span(ubox(X, l.k === "air" ? X.mat(l.m.c, { op: 0.35 }) : l.m.c, { r: l.k === "eps" ? 0.95 : 0.8 }), xr - w, xr, Y0, Y1, -ZF, ZF); spec.add(m); X.tag(m, `${l.m.n}: d = ${nf(l.d * 1000, 0)} мм, λ = ${l.m.lam ?? "—"}, R = ${nf(l.R, 3)} м²К/Вт, μ = ${l.m.mu}`); xr -= w; }
    shadow(spec);
    const W = 2.6;
    for (const [o, sgn] of [[cold, -1], [hot, 1]]) { const a = sgn < 0 ? xo - W : xi, b = sgn < 0 ? xo : xi + W, out = sgn < 0 ? a : b - 0.2;
      span(o.back, a, b, 0.08, Y1 + 0.2, -ZF - 0.2, -ZF); span(o.top, a, b, Y1, Y1 + 0.2, -ZF, ZF); span(o.bot, a, b, 0.08, Y0, -ZF, ZF); span(o.end, out, out + 0.2, 0.08, Y1 + 0.2, -ZF, ZF);
      span(o.edgeT, a, b, Y1 + 0.2, Y1 + 0.26, -ZF - 0.2, ZF);
      o.fan.position.set(sgn < 0 ? a + 0.55 : b - 0.55, 2.6, 0); o.coil.position.set(sgn < 0 ? a + 0.35 : b - 0.45, sgn < 0 ? 0.6 : 0.9, sgn < 0 ? -0.2 : 0); if (sgn < 0) o.coil.position.y = 0.6;
      if (sgn < 0) o.coil.children.forEach((m) => (m.position.y = 0)); }
    cold.coil.position.y = 0.55;
    hfm.position.set(xi + 0.016, 1.6, -0.6);
    prof.mesh.position.set(0, (Y0 + Y1) / 2, ZF + 0.012); prof.mesh.scale.set(T10 + 2.0, Y1 - Y0, 1);
  }
  function update3d() {
    build3d();
    const T10 = C.T / 100, xo = -T10 / 2, xi = T10 / 2, X2 = (xmm) => xi - xmm / 100;
    tcs.forEach((m, i) => { const k = C.ifc[i]; m.visible = k != null; if (k == null) return; const q = C.pts[k]; m.position.set(X2(q.x), yT(q.t), ZF + 0.03); });
    lbE.pos.splice(0, 3, xo - 1.3, 1.25, ZF + 0.3); lbI.pos.splice(0, 3, xi + 1.3, 1.25, ZF + 0.3);
    lbSi.pos.splice(0, 3, xi + 0.15, yT(C.tsi) + 0.3, ZF + 0.05); lbSe.pos.splice(0, 3, xo - 0.15, yT(C.tse) - 0.25, ZF + 0.05);
    setL(lbE, `Хүйтэн камер: θe = ${p.te} °C, φ 85 %`); setL(lbI, `Халуун камер: θi = +${p.ti} °C, φ ${p.phi} %`); setL(lbSi, `θsi = ${nf(C.tsi, 1)} °C`); setL(lbSe, `θse = ${nf(C.tse, 1)} °C`);
    let nd = 0; for (const q of C.cond) { const xx = X2(C.pts[q.k].x); for (let j = 0; j < 7 && nd < drops.length; j++, nd++) { const d = drops[nd]; d.visible = true; d.position.set(xx, Y0 + 0.4 + j * 0.42, ZF + 0.04); d.material = X.mat(C.pts[q.k].t < 0 ? "#e0f2fe" : "#38bdf8", { r: 0.15 }); } }
    for (let j = nd; j < drops.length; j++) drops[j].visible = false;
    lbC.show(C.cond.length > 0 || C.surf); if (C.cond.length || C.surf) { const q = C.cond[0]; lbC.pos.splice(0, 3, Math.max(0.3, xo + 1.2), Y1 + 0.45, ZF); setL(lbC, C.surf ? "Дотор гадаргуу дээр конденсац!" : `Конденсац ${nf(C.gday, 1)} г/м²·хоног (${C.pts[q.k].t < 0 ? "мөс" : "ус"})`); }
    drawProf(); drawOv();
  }
  function drawProf() {
    const c = prof.ctx, W = prof.W, H = prof.H, T10 = C.T / 100, span2 = T10 + 2.0, Xc = (xmm) => (1.0 + T10 - xmm / 100) / span2 * W, Yc = (t) => H - (yT(t) - Y0) / (Y1 - Y0) * H;
    c.clearRect(0, 0, W, H);
    if (C.zx0 != null) { c.fillStyle = "rgba(239,68,68,.28)"; const a = Xc(C.zx1), b = Xc(C.zx0); c.fillRect(Math.min(a, b) - 2, 0, Math.abs(b - a) + 4, H); }
    c.setLineDash([16, 10]); c.strokeStyle = "rgba(37,99,235,.95)"; c.lineWidth = 5; c.beginPath(); c.moveTo(0, Yc(C.tdp)); c.lineTo(W, Yc(C.tdp)); c.stroke();
    c.setLineDash([4, 8]); c.strokeStyle = "rgba(15,23,42,.6)"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, Yc(0)); c.lineTo(W, Yc(0)); c.stroke(); c.setLineDash([]);
    c.strokeStyle = "#dc2626"; c.lineWidth = 9; c.lineJoin = "round"; c.beginPath(); c.moveTo(0, Yc(p.te)); c.lineTo(Xc(C.T) - 30, Yc(p.te)); c.lineTo(Xc(C.T), Yc(C.tse));
    for (let i = C.pts.length - 1; i >= 0; i--) c.lineTo(Xc(C.pts[i].x), Yc(C.pts[i].t));
    c.lineTo(Xc(0) + 30, Yc(p.ti)); c.lineTo(W, Yc(p.ti)); c.stroke();
    prof.refresh();
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const x0 = 44, x1 = W - 12, y0 = 10, y1 = H - 44, ax = 26, Tt = C.T, Xm = (xmm) => x0 + ax + (Tt - xmm) / Tt * (x1 - x0 - 2 * ax), tmin = Math.min(-45, p.te - 3), tmax = Math.max(25, p.ti + 3), Yt = (t) => y1 - (t - tmin) / (tmax - tmin) * (y1 - y0);
    let xr = Tt; for (const l of C.Ls) { const a = Xm(xr), b = Xm(xr - l.d * 1000); c.fillStyle = l.k === "air" ? "rgba(219,234,254,.25)" : l.m.c; c.globalAlpha = 0.55; c.fillRect(a, y0, Math.max(1, b - a), y1 - y0); c.globalAlpha = 1; xr -= l.d * 1000; }
    c.strokeStyle = "rgba(148,163,184,.3)"; c.lineWidth = 1; for (let t = Math.ceil(tmin / 10) * 10; t <= tmax; t += 10) { c.beginPath(); c.moveTo(x0, Yt(t)); c.lineTo(x1, Yt(t)); c.stroke(); tx(c, t, x0 - 5, Yt(t), { s: 10, c: "#94a3b8", a: "right" }); }
    c.strokeStyle = "#64748b"; c.strokeRect(x0, y0, x1 - x0, y1 - y0);
    if (C.zx0 != null) { c.fillStyle = "rgba(239,68,68,.35)"; const a = Xm(C.zx1), b = Xm(C.zx0); c.fillRect(Math.min(a, b) - 1, y0, Math.abs(b - a) + 2, y1 - y0); }
    c.setLineDash([5, 4]); c.strokeStyle = "#60a5fa"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0, Yt(C.tdp)); c.lineTo(x1, Yt(C.tdp)); c.stroke(); c.setLineDash([]);
    tx(c, `θ шүүдэр ${nf(C.tdp, 1)} °C`, x0 + ax + 2, Yt(C.tdp) + 9, { s: 10, c: "#93c5fd", w: 700 });
    c.strokeStyle = "#f87171"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x0, Yt(p.te)); c.lineTo(x0 + ax - 6, Yt(p.te)); c.lineTo(Xm(Tt), Yt(C.tse));
    for (let i = C.pts.length - 1; i >= 0; i--) c.lineTo(Xm(C.pts[i].x), Yt(C.pts[i].t));
    c.lineTo(x1 - ax + 6, Yt(p.ti)); c.lineTo(x1, Yt(p.ti)); c.stroke();
    tx(c, "гадна", x0 + 3, y0 + 9, { s: 10, c: "#93c5fd", w: 700 }); tx(c, "дотор", x1 - 3, y0 + 9, { s: 10, c: "#fca5a5", w: 700, a: "right" });
    tx(c, `${nf(C.tse, 1)}°`, Xm(Tt) + 2, Yt(C.tse) - 9, { s: 10, c: "#fecaca", w: 700 }); tx(c, `${nf(C.tsi, 1)}°`, Xm(0) - 2, Yt(C.tsi) + 10, { s: 10, c: "#fecaca", w: 700, a: "right" });
    const ok = C.R0 >= RREQ;
    tx(c, `U = ${nf(C.U, 3)} Вт/м²К · R₀ = ${nf(C.R0, 2)} м²К/Вт ${ok ? "≥" : "<"} ${RREQ} ${ok ? "✓" : "✗"}`, 10, H - 28, { s: 12, w: 800, c: ok ? "#86efac" : "#fca5a5" });
    tx(c, C.surf ? "Дотор гадаргуу дээр конденсац!" : C.cond.length ? `Глазер: конденсац ${nf(C.gday, 1)} г/м²·хоног` : "Глазер: конденсацгүй ✓", 10, H - 11, { s: 12, w: 800, c: C.cond.length || C.surf ? "#fcd34d" : "#86efac" });
  }
  function charts() {
    const sdx = p.gax === "sd", X2 = (q) => (sdx ? +q.s.toFixed(3) : +q.x.toFixed(1));
    X.plotSet(0, C.pts.map((q) => [X2(q), Math.round(q.ps)])); X.plotSet(1, C.pts.map((q) => [X2(q), Math.round(q.pg)])); X.plotSet(2, C.pts.map((q) => [X2(q), Math.round(q.pl)]));
    const lines = C.ifc.slice(1, -1).map((k) => ({ x: X2(C.pts[k]), c: "#cbd5e1" })); for (const q of C.cond) lines.push({ x: X2(C.pts[q.k]), n: "конденсац", c: "#e11d48" });
    X.chartCfg({ x: sdx ? "Уурын эквивалент зузаан sd, м (дотроос)" : "Зузаан x, мм (дотор гадаргуугаас)", xr: [0, sdx ? Math.max(0.01, C.sdT) : C.T], lines });
  }
  function compute() { C = calc(); update3d(); charts(); }
  const desc = () => C.Ls.map((l) => (l.k === "vb" ? "хальс" : `${l.m.s} ${nf(l.d * 1000, 0)}`)).join(" + ");
  function row(Um) { X.row([desc(), +C.R0.toFixed(2), +C.U.toFixed(3), Um != null ? +Um.toFixed(3) : "—", +C.tsi.toFixed(1), +C.fR.toFixed(2), C.cond.length ? +C.gday.toFixed(1) : 0]); }
  function verdict() {
    const ok = C.R0 >= RREQ, okT = C.dt <= 4, okC = !C.cond.length && !C.surf;
    X.result(`${desc()} мм: <b>U = ${nf(C.U, 3)} Вт/(м²·К)</b>, R₀ = ${nf(C.R0, 2)} м²·К/Вт — ${ok ? "нормыг (≥ 3.0) <b>хангана</b>" : "нормоос <b>бага</b>"}. θ<sub>si</sub> = ${nf(C.tsi, 1)} °C, Δt = ${nf(C.dt, 1)} K ${okT ? "≤" : ">"} 4 K, f<sub>Rsi</sub> = ${nf(C.fR, 2)} ${C.fR >= 0.75 ? "(хөгц үүсэх эрсдэлгүй)" : "(эрсдэлтэй)"}. ` +
      (C.surf ? "Дотор гадаргуу шүүдэр цэгээс хүйтэн — гадаргуун конденсац, хөгц!" : C.cond.length ? `Глазерын аргаар ${C.cond.length > 1 ? "конденсацын бүс" : "конденсацын хавтгай"} ${C.pts[C.cond[0].k].t < 0 ? "(мөс)" : "(ус)"}: g<sub>c</sub> = ${nf(C.gday, 1)} г/(м²·хоног) ≈ ${nf(C.gday * 60 / 1000, 2)} кг/м² 60 хоногт. ${p.ins !== "none" && p.pos === "in" ? "Дулаалгыг дотор талд хийсэн нь шалтгаан — гадна талд шилжүүлэх эсвэл дулаан талд уур тусгаарлагч хийнэ." : "Дотор талд уурын эсэргүүцэл ихтэй, гадна тал руу багасах дараалал (sd буурах) хэрэгтэй."}` : "Глазерын аргаар конденсац үүсэхгүй."));
  }

  return {
    title: "Хананы дулаан дамжуулалт U, температурын тархалт, конденсац (Глазерын арга)",
    goal: "Олон давхар хананы дулаан дамжуулалтын коэффициент U, дулаан эсэргүүцэл R₀-ийг тооцож Монгол нормтой (≥ 3.0 м²·К/Вт) харьцуулах; Улаанбаатарын тооцооны нөхцөлд (−39 °C / +20 °C) температурын тархалт, дотор гадаргуугийн температур, Глазерын аргаар уурын конденсацын бүсийг тодорхойлж, дулаалгын байрлалын нөлөөг үнэлэх.",
    kit: ["Халуун хайрцаг (ISO 8990): хүйтэн камер −45…0 °C, халуун камер +18…+24 °C", "Хананы сорьц 1 × 1 м (тоосго, газобетон, төмөр бетон + дулаалга)", "Термопар (T төрөл) давхаргын зааг бүрт, дулааны урсгал хэмжигч (ISO 9869)", "Чийгшил, температур хэмжигч (дотор φ)", "Материалын λ, μ-ийн хүснэгт (EN ISO 10456)"],
    theory: "<p><b>Дулаан дамжуулалтын коэффициент</b> (EN ISO 6946): <b>U = 1 / (R<sub>si</sub> + Σd<sub>i</sub>/λ<sub>i</sub> + R<sub>se</sub>)</b>, R<sub>si</sub> = 0.13, R<sub>se</sub> = 0.04 м²·К/Вт; агааржуулалтгүй 40 мм агаарын үе R = 0.18. Нормын шаардлага: Улаанбаатарт орон сууцны гадна хана <b>R₀ ≥ ≈3.0 м²·К/Вт</b> (БНбД 23-02-09; халаалтын улирал ≈ 8 сар, ГСОП ≈ 7 100 °C·хоног).</p>" +
      "<p><b>Температурын тархалт:</b> θ(x) = θ<sub>i</sub> − (θ<sub>i</sub> − θ<sub>e</sub>)·R(x)/R<sub>T</sub>. Дотор гадаргуу θ<sub>si</sub>; Δt = θ<sub>i</sub> − θ<sub>si</sub> ≤ 4 K (орон сууц, СНиП 23-02); температурын хүчин зүйл f<sub>Rsi</sub> = (θ<sub>si</sub> − θ<sub>e</sub>)/(θ<sub>i</sub> − θ<sub>e</sub>) ≥ 0.75 үед хөгцний эрсдэл бага.</p>" +
      "<p><b>Уурын тархалт</b> (EN ISO 13788, Глазер): ханасан даралт p<sub>sat</sub>(θ) = 610.5·exp(17.269θ/(237.3 + θ)) (мөсөн дээр 21.875θ/(265.5 + θ)); уурын эквивалент зузаан <b>s<sub>d</sub> = μ·d</b>. s<sub>d</sub> координатад p<sub>i</sub> = φ<sub>i</sub>·p<sub>sat</sub>(θ<sub>i</sub>)-ээс p<sub>e</sub> хүртэл шулуун; хэрэв p<sub>sat</sub>-аас давбал шугамыг p<sub>sat</sub>-ын муруйд шүргэгч болгож «чангалах» — шүргэлтийн цэг нь конденсацын хавтгай. Конденсацын хурд <b>g<sub>c</sub> = δ<sub>0</sub>·[(p<sub>i</sub> − p<sub>c</sub>)/s<sub>d,i</sub> − (p<sub>c</sub> − p<sub>e</sub>)/s<sub>d,e</sub>]</b>, δ<sub>0</sub> = 2·10⁻¹⁰ кг/(м·с·Па).</p>" +
      "<p>Дүрэм: дулаан талд уурын эсэргүүцэл их, хүйтэн тал руу sd буурах ёстой. Дотор талын дулаалга массив хэсгийг хөлдөөж, конденсацыг дулаалга–ханын зааг руу шилжүүлнэ — уур тусгаарлагч заавал хэрэгтэй. Энэ туршилт тогтмол (хамгийн хүйтэн) нөхцлийн шалгалт; EN ISO 13788 нь сар бүрийн дунджаар жилийн тэнцвэрийг шалгадаг.</p>",
    safety: "Хүйтэн камерын −40 °C гадаргууд нүцгэн гараар удаан хүрэхгүй (хөлдөлт) — дулаан бээлий хэрэглэнэ. Хөргөгчийн хладагент, халаагуурын цахилгааны хамгаалалтыг шалгана. Эрдэс хөвөнтэй ажиллахдаа амны хаалт, бээлий зүүнэ.",
    steps: ["Хананы үндсэн материал, зузааныг сонгоно (тоосго / газобетон / төмөр бетон)", "Дулаалгын төрөл, зузаан, байрлалыг (гадна / дотор) тохируулна", "U ба R₀-ийг нормтой (≥ 3.0 м²·К/Вт) харьцуулна — «Бүртгэх»", "−39 / +20 °C үеийн температурын тархалт, θsi, Δt, fRsi-ийг шалгана", "Глазерын диаграммаар конденсацын бүсийг олно; дулаалгыг дотор ↔ гадна шилжүүлж харьцуулна", "Уур тусгаарлагч нэмж конденсацыг арилгана", "Халуун хайрцгийн хэмжилтээр U-г баталгаажуулна"],
    params: [
      { k: "main", n: "Үндсэн давхарга", opts: [["brick", "Керамик тоосго (λ 0.76)"], ["aac", "Газобетон D500 (λ 0.16)"], ["rc", "Төмөр бетон (λ 2.04)"]], v: "brick" },
      { k: "dm", n: "Үндсэн давхаргын зузаан", u: "мм", min: 100, max: 640, step: 10, v: 380 },
      { k: "ins", n: "Дулаалга", opts: [["none", "Дулаалгагүй"], ["eps", "EPS (λ 0.038, μ 60)"], ["mw", "Эрдэс хөвөн (λ 0.040, μ 1.2)"], ["xps", "XPS (λ 0.034, μ 150)"]], v: "eps" },
      { k: "di", n: "Дулаалгын зузаан", u: "мм", min: 0, max: 250, step: 10, v: 100 },
      { k: "pos", n: "Дулаалгын байрлал", opts: [["out", "Гадна талд (ETICS)"], ["in", "Дотор талд (гипсэн хавтан)"]], v: "out" },
      { k: "air", n: "Агаарын үе 40 мм (гадна дулаалгатай үед)", bool: true, v: false },
      { k: "vb", n: "Уур тусгаарлагч хальс (дулаан тал)", bool: true, v: false },
      { k: "dp", n: "Дотор шавардлага", u: "мм", min: 0, max: 30, step: 5, v: 20 },
      { k: "te", n: "Гадна агаар θe", u: "°C", min: -45, max: 0, step: 1, v: -39 },
      { k: "ti", n: "Дотор агаар θi", u: "°C", min: 18, max: 24, step: 0.5, v: 20 },
      { k: "phi", n: "Дотор агаарын харьцангуй чийгшил φi", u: "%", min: 30, max: 70, step: 1, v: 55 },
      { k: "gax", n: "Глазерын графикийн тэнхлэг", opts: [["x", "Зузаан x (мм)"], ["sd", "Уурын эквивалент зузаан sd (м)"]], v: "x" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "swap", n: "Дулаалга дотор ↔ гадна", icon: "shuffle" }, { k: "hb", n: "Халуун хайрцгаар хэмжих", icon: "timer" }],
    chart: { x: "Зузаан x, мм (дотор гадаргуугаас)", y: "Уурын даралт, Па", type: "line", series: [{ n: "p_sat", c: "#e11d48" }, { n: "p (Глазер)", c: "#2563eb" }, { n: "p шулуун", c: "#94a3b8" }] },
    cols: ["Бүтэц (дотроос), мм", "R₀, м²К/Вт", "U, Вт/м²К", "U хэмж.", "θsi, °C", "fRsi", "g_c, г/м²·хоног"],
    view: { pos: [-1.0, 6.6, 15.6], target: [-0.9, 1.9, 0] },
    reset() { hb = null; built = ""; X.plotClear(); X.clearRows(); X.result(null); compute(); dirty = false; X.step(3); },
    onParam(k) {
      if (k === "main" || k === "dm") X.step(0);
      if (["ins", "di", "pos", "air"].includes(k)) X.step(1);
      if (k === "pos") X.step(4);
      dirty = true;
      if (k === "vb" && p.vb) setTimeout(() => { if (C && !C.cond.length && !C.surf) X.step(5); }, 0);
    },
    onAction(k) {
      if (dirty) { compute(); dirty = false; }
      if (k === "rec") { row(null); X.step(2); verdict(); if (C.cond.length) X.step(4); }
      else if (k === "swap") { X.setParam("pos", p.pos === "out" ? "in" : "out"); if (p.ins === "none") X.setParam("ins", "eps"); if (p.di <= 0) X.setParam("di", 100); compute(); dirty = false; X.step(4); X.note(p.pos === "in" ? "Дулаалга дотор талд — Глазерын диаграммыг харна уу" : "Дулаалга гадна талд"); }
      else if (k === "hb") { hb = { t: 0, q: 0 }; X.act("hb", { on: true }); }
    },
    tick(dt, t) {
      if (dirty) { compute(); dirty = false; }
      cold.blades.rotation.x += dt * 9; hot.blades.rotation.x -= dt * 9;
      if (hb) { hb.t += dt; const h = hb.t / 6 * 48, qss = C.U * (p.ti - p.te); hb.q = qss * (1 - Math.exp(-h / 9)) + X.noise(0.02) * qss;
        setL(lbC, `Халуун хайрцаг: ${nf(h, 0)} ц, q = ${nf(hb.q, 2)} Вт/м²`); lbC.show(true); lbC.pos.splice(0, 3, C.T / 200 + 0.3, Y1 + 0.45, ZF);
        if (hb.t >= 6) { const Um = C.U * (1 + X.noise(0.025)); row(Um); X.step(6); X.note(`Халуун хайрцаг: U_хэмж = ${nf(Um, 3)} Вт/м²К (тооцоо ${nf(C.U, 3)})`); hb = null; X.act("hb", { on: false }); update3d(); } }
      void t;
    },
    read: () => C ? [["R₀ (≥ 3.0)", nf(C.R0, 2), "м²·К/Вт"], ["U", nf(C.U, 3), "Вт/(м²·К)"], ["Дулааны урсгал q", nf(C.U * (p.ti - p.te), 1), "Вт/м²"], ["θsi / θse", `${nf(C.tsi, 1)} / ${nf(C.tse, 1)}`, "°C"], ["Δt = θi − θsi (≤ 4)", nf(C.dt, 2), "K"], ["fRsi", nf(C.fR, 3)], ["Шүүдэр цэг (дотор)", nf(C.tdp, 1), "°C"], ["Нийт sd", nf(C.sdT, 2), "м"], ["Конденсац", C.surf ? "гадаргуу дээр!" : C.cond.length ? nf(C.gday, 1) : "байхгүй", C.cond.length && !C.surf ? "г/м²·хоног" : ""]] : [],
    busy: () => !!hb,
    snap: () => ({ hb: hb ? hb.t : -1 }),
    load(s) { if (s && s.hb >= 0) hb = { t: s.hb, q: 0 }; else hb = null; },
  };
};

/* ======================= ir — дулааны камер: орон сууцны фасад, дулааны гүүр ======================= */
BP.ir = (X) => {
  const p = X.p, FW = 24, FH = 16, GX = 192, GY = 128, SC = 0.5, YB = 0.08, ZF = -0.2, PL = 1.0, FLH = 3, BW = 4, WW = 1.5, WH = 1.5, SILL = 0.85, BAL = [1, 4];
  const Z = { wall: 0, glass: 1, frame: 2, lintel: 3, slab: 4, joint: 5, balc: 6, plinth: 7, corner: 8, parapet: 9, door: 10 };
  const ZN = ["Хананы хавтан", "Цонхны шил", "Цонхны хүрээ", "Тагны дээрх (перемычка)", "Хучилтын ирмэг", "Хавтангийн босоо заадас", "Балконы хавтангийн үндэс", "Подвалын хана (цоколь)", "Гадна булан", "Парапет", "Орцны хаалга"];
  const EPSZ = [0.93, 0.84, 0.9, 0.93, 0.93, 0.93, 0.93, 0.93, 0.93, 0.93, 0.9];
  const SPOT = { balc: ["Балконы үндэс", 6.0, 10.0], lintel: ["Тагны дээрх", 14.0, 12.47], slab: ["Хучилтын ирмэг", 11.0, 10.0], joint: ["Босоо заадас", 12.0, 5.5], glass: ["Цонхны шил", 14.0, 11.6], frame: ["Цонхны хүрээ", 14.71, 11.6], wall: ["Хананы хавтан", 7.4, 8.6], corner: ["Гадна булан", 0.25, 8.6], plinth: ["Цоколь", 12.0, 0.5] };
  const zone = new Uint8Array(GX * GY), Ts = new Float32Array(GX * GY), Tb = new Float32Array(GX * GY), Td = new Float32Array(GX * GY), NZ = new Float32Array(GX * GY), FLD = field(GX, GY);
  let sd = 777; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  for (let i = 0; i < NZ.length; i++) NZ[i] = (rnd() - 0.5) * 0.12;
  for (let j = 0; j < GY; j++) { const v = FH - (j + 0.5) * FH / GY;
    for (let i = 0; i < GX; i++) { const u = (i + 0.5) * FW / GX; let z = Z.wall;
      if (v < PL) z = Z.plinth; else if (v > FH - 0.4) z = Z.parapet; else {
        const k = Math.min(4, Math.floor((v - PL) / FLH)), vk = PL + k * FLH, b = Math.min(5, Math.floor(u / BW)), uc = b * BW + 2;
        if (u < 0.5 || u > FW - 0.5) z = Z.corner;
        if (Math.abs(u - Math.round(u / BW) * BW) < 0.06 && u > 1 && u < FW - 1) z = Z.joint;
        const fl = PL + Math.round((v - PL) / FLH) * FLH, fi = Math.round((v - PL) / FLH);
        if (Math.abs(v - fl) < 0.13 && fi >= 0 && fi <= 4) z = Z.slab;
        if (BAL.includes(b) && fi >= 1 && fi <= 4 && Math.abs(v - fl) < 0.19 && u > b * BW + 0.4 && u < b * BW + 3.6) z = Z.balc;
        const door = k === 0 && b === 2, wx0 = uc - (door ? 0.7 : WW / 2), wx1 = uc + (door ? 0.7 : WW / 2), wy0 = vk + (door ? 0.05 : SILL), wy1 = vk + (door ? 2.3 : SILL + WH);
        if (u >= wx0 && u <= wx1 && v >= wy0 && v <= wy1) z = door ? Z.door : (u - wx0 < 0.09 || wx1 - u < 0.09 || v - wy0 < 0.09 || wy1 - v < 0.09) ? Z.frame : Z.glass;
        else if (!door && v > wy1 && v < wy1 + 0.25 && u > uc - 0.95 && u < uc + 0.95) z = Z.lintel; }
      zone[j * GX + i] = z; } }
  const st = () => (p.state === "before" ? { ins: false, tb: false, win: false } : { ins: !!p.ins, tb: !!p.tb, win: !!p.win });
  function Uz(s) { const Uw = s.ins ? 0.25 : 1.15; return [Uw, s.win ? 0.7 : 2.9, s.win ? 1.3 : 2.2, Uw + (s.ins ? 0.1 : 1.1), Uw + (s.ins ? 0.12 : 1.3), Uw + (s.ins ? 0.04 : 1.6), Uw + (s.tb ? (s.ins ? 0.5 : 1.2) : (s.ins ? 2.0 : 3.0)), s.ins ? 0.45 : 1.6, Uw, s.ins ? 0.4 : 1.2, s.win ? 1.4 : 2.6]; }
  // Дулаан алдагдал (энэ фасадад хамаарах хэсэг): H = ΣU·A + Σψ·l + 0.34·n·V
  function Hcalc(s) {
    const Awin = 29 * WW * WH, Adoor = 1.4 * 2.3, Aw = FW * (FH - PL) - Awin - Adoor, Uw = s.ins ? 0.25 : 1.15, Uwin = s.win ? 1.1 : 2.7, Ud = s.win ? 1.4 : 2.6;
    const psi = { lin: s.ins ? 0.03 : 0.28, slab: s.ins ? 0.04 : 0.30, joint: s.ins ? 0.01 : 0.16, balc: s.tb ? (s.ins ? 0.15 : 0.30) : (s.ins ? 0.55 : 0.75), inst: s.win ? (s.ins ? 0.04 : 0.06) : 0.10, cor: s.ins ? 0.02 : 0.08 };
    const l = { lin: 29 * 1.9, slab: 4 * FW - 8 * 3.2, joint: 5 * (FH - PL), balc: 8 * 3.2, inst: 29 * 2 * (WW + WH) + 2 * (1.4 + 2.3), cor: 2 * (FH - PL) };
    const HA = Uw * Aw + Uwin * Awin + Ud * Adoor, Hpsi = Object.keys(l).reduce((a, k) => a + psi[k] * l[k], 0), n = s.win ? 0.5 : 0.8, HV = 0.34 * n * FW * (FH - PL) * 6;
    return { HA, Hw: Uw * Aw, Hwin: Uwin * Awin + Ud * Adoor, Hpsi, HV, n, H: HA + Hpsi + HV };
  }
  let F = null, dirty = true, lo = -30, hi = -10;
  function thermo() {
    const s = st(), U = Uz(s), te = p.te, ti = 20, hc = 4 + 4 * p.wind, hr = 3.3, trad = p.sky === "clear" ? te - 10 : te - 1.5;
    for (let k = 0; k < zone.length; k++) { const z = zone[k], tin = z === Z.plinth ? 8 : z === Z.parapet ? te + 0.35 * (ti - te) : ti, q = U[z] * (tin - te);
      Ts[k] = (q + hc * te + hr * trad) / (hc + hr) - (z === Z.corner ? 0.8 * (s.ins ? 0.4 : 1) : 0); }
    for (let pass = 0; pass < 3; pass++) { // хажуугийн дулаан дамжуулалт + камерын оптик — 1-2-1 шүүлтүүр
      for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const k = j * GX + i, a = Ts[k - (i > 0 ? 1 : 0)], b = Ts[k + (i < GX - 1 ? 1 : 0)]; Tb[k] = (a + 2 * Ts[k] + b) / 4; }
      for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const k = j * GX + i, a = Tb[k - (j > 0 ? GX : 0)], b = Tb[k + (j < GY - 1 ? GX : 0)]; Ts[k] = (a + 2 * Tb[k] + b) / 4; } }
    const Trt4 = (trad + 273.15) ** 4, es = p.eps, Trs4 = (p.trefl + 273.15) ** 4; let mn = 1e9, mx = -1e9;
    for (let k = 0; k < zone.length; k++) { const e = EPSZ[zone[k]], W = e * (Ts[k] + 273.15) ** 4 + (1 - e) * Trt4, d = (W - (1 - es) * Trs4) / es;
      const t = clamp(Math.pow(Math.max(1e3, d), 0.25) - 273.15, -60, 60) + NZ[k]; Td[k] = t; if (t < mn) mn = t; if (t > mx) mx = t; }
    lo = Math.floor(mn); hi = Math.max(lo + 4, Math.ceil(mx));
    const at = (u, v) => clamp(Math.floor((FH - v) / FH * GY), 0, GY - 1) * GX + clamp(Math.floor(u / FW * GX), 0, GX - 1);
    const sp = SPOT[p.spot], ks = at(sp[1], sp[2]), zs = zone[ks], tin = zs === Z.plinth ? 8 : zs === Z.parapet ? te + 0.35 * (ti - te) : ti, rsi = zs === Z.glass || zs === Z.frame ? 0.13 : 0.25;
    const tsi = tin - rsi * (tin - te) / (1 / U[zs] + rsi - 0.13), fR = (tsi - te) / (ti - te);
    return { s, U, ks, zs, td: Td[ks], tt: Ts[ks], eps: EPSZ[zs], tsi, fR, trad, H0: Hcalc({ ins: false, tb: false, win: false }), H1: Hcalc({ ins: !!p.ins, tb: !!p.tb, win: !!p.win }), Hs: Hcalc(s), balT: Ts[at(6, 10)], te };
  }

  /* ---- 3D: өвлийн шөнийн фасад (загвар 1:20), дулааны камер ---- */
  const bg = cplane(36, 26, 512, { H: 370 }); X.add(bg.mesh, 0, 4, -5.5);
  { const c = bg.ctx, g = c.createLinearGradient(0, 0, 0, 370); g.addColorStop(0, "#050b1e"); g.addColorStop(0.65, "#13224a"); g.addColorStop(1, "#24365f"); c.fillStyle = g; c.fillRect(0, 0, 512, 370);
    for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.7})`; c.fillRect(rnd() * 512, rnd() * 230, rnd() < 0.15 ? 2 : 1, rnd() < 0.15 ? 2 : 1); }
    c.fillStyle = "#0b132b"; for (let i = 0; i < 14; i++) { const w = 20 + rnd() * 40, h = 30 + rnd() * 70, x = i * 38 + rnd() * 10; c.fillRect(x, 300 - h, w, h + 70); c.fillStyle = "rgba(255,210,120,.55)"; for (let q = 0; q < 6; q++) c.fillRect(x + 4 + rnd() * (w - 8), 300 - h + 6 + rnd() * (h - 10), 2, 2); c.fillStyle = "#0b132b"; } bg.refresh(); }
  put(X, span(ubox(X, "#eef3f8", { r: 0.95 }), -7.8, 7.8, 0, YB, -3.45, 3.45)); X.tag(bg.mesh, "Өвлийн шөнө — цэлмэг тэнгэр");
  [[-5, 2.2, 1.2], [-2.5, 2.8, 0.8], [5.6, 2.6, 1.0], [1.5, 3.0, 0.7]].forEach(([x, z, r]) => { const m = X.add(X.sphere(r, "#f8fafc", { seg: 14 }), x, YB - r * 0.7, z); m.scale.y = 0.35; });
  put(X, span(ubox(X, "#262c38", { r: 0.8 }), -6, 6, YB, YB + FH * SC + 0.05, -3.2, ZF - 0.03));
  put(X, span(ubox(X, "#1f2530", { r: 0.8 }), -6.05, 6.05, YB + FH * SC, YB + FH * SC + 0.12, -3.25, ZF + 0.05));
  const fac = cplane(FW * SC, FH * SC, 1024, { H: 683 }); X.add(fac.mesh, 0, YB + FH * SC / 2, ZF); X.tag(fac.mesh, "Фасад — 5 давхар хавтан байшин (1970-аад он), загвар 1:20");
  const irC = canvas(512, 341), irT = ctex(irC);
  { const c = fac.ctx, W = 1024, H = 683, U = (u) => u / FW * W, V = (v) => H - v / FH * H; c.fillStyle = "#3a4252"; c.fillRect(0, 0, W, H);
    c.fillStyle = "#2a303b"; c.fillRect(0, V(PL), W, H - V(PL)); c.fillRect(0, 0, W, V(FH - 0.4));
    c.strokeStyle = "#2a303b"; c.lineWidth = 3; for (let b = 1; b < 6; b++) { c.beginPath(); c.moveTo(U(b * BW), V(FH - 0.4)); c.lineTo(U(b * BW), V(PL)); c.stroke(); } for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(0, V(PL + k * FLH)); c.lineTo(W, V(PL + k * FLH)); c.stroke(); }
    for (let k = 0; k < 5; k++) for (let b = 0; b < 6; b++) { const uc = b * BW + 2, vk = PL + k * FLH;
      if (k === 0 && b === 2) { c.fillStyle = "#5a3b22"; c.fillRect(U(uc - 0.7), V(vk + 2.3), U(1.4), V(0) - V(2.25)); c.fillStyle = "#fde68a"; c.fillRect(U(uc - 0.15), V(vk + 2.75), U(0.3), 6); continue; }
      const lit = rnd() < 0.55, x0 = U(uc - WW / 2), y0 = V(vk + SILL + WH), w = U(WW), h = V(0) - V(WH);
      c.fillStyle = "#5b6577"; c.fillRect(x0 - 3, y0 - 3, w + 6, h + 6);
      if (lit) { const g = c.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, "#ffe2a3"); g.addColorStop(1, "#e9a94f"); c.fillStyle = g; } else c.fillStyle = "#1b2740";
      c.fillRect(x0, y0, w, h); c.fillStyle = "#5b6577"; c.fillRect(x0 + w / 2 - 2, y0, 4, h); c.fillRect(x0, y0 + h * 0.3, w, 3);
      if (lit && rnd() < 0.5) { c.fillStyle = "rgba(160,60,40,.45)"; c.fillRect(x0, y0, w * 0.22, h); c.fillRect(x0 + w * 0.78, y0, w * 0.22, h); }
      c.fillStyle = "#4a5366"; c.fillRect(U(uc - 0.95), V(vk + SILL + WH + 0.25), U(1.9), V(0) - V(0.25)); }
    fac.refresh(); }
  const nightTex = fac.mat.map;
  const balM = omat(X, "#3b4250", { r: 0.8 }), railM = omat(X, "#2c3340", { r: 0.8 });
  for (const b of BAL) for (let fi = 1; fi <= 4; fi++) { const x0 = -6 + (b * BW + 0.4) * SC, x1 = -6 + (b * BW + 3.6) * SC, y = YB + (PL + fi * FLH) * SC;
    const sl = put(X, span(ubox(X, balM), x0, x1, y - 0.045, y + 0.045, ZF, ZF + 0.6)); X.tag(sl, "Балконы консол хавтан — хучилтын хавтан ханыг нэвтэлдэг (ψ ≈ 0.75 Вт/мК)");
    put(X, span(ubox(X, railM), x0, x1, y + 0.045, y + 0.5, ZF + 0.58, ZF + 0.6)); put(X, span(ubox(X, railM), x0, x0 + 0.02, y + 0.045, y + 0.5, ZF, ZF + 0.6)); put(X, span(ubox(X, railM), x1 - 0.02, x1, y + 0.045, y + 0.5, ZF, ZF + 0.6)); }
  put(X, span(ubox(X, "#4b5563"), -6 + 9.2 * SC, -6 + 10.8 * SC, YB + 3.42 * SC, YB + 3.55 * SC, ZF, ZF + 0.5));
  const lamp = new T.Group(); X.add(lamp, 6.9, YB, 2.2); lamp.add(X.cyl(0.04, 0.05, 3.2, "#374151", { m: 0.6 })); const lh = X.box(0.5, 0.12, 0.22, "#111827"); lh.position.set(-0.2, 3.2, 0); lamp.add(lh); const lb = X.box(0.4, 0.04, 0.16, "#fff3c4", { e: "#ffd27a", ei: 1.8 }); lb.position.set(-0.2, 3.17, 0); lamp.add(lb);
  const cam = new T.Group(); X.add(cam, 3.3, YB, 2.5, 0.22);
  for (let i = 0; i < 3; i++) { const lg = X.cyl(0.02, 0.02, 1.5, "#1f2937", { m: 0.5 }); lg.rotation.set(0, i * TAU / 3, 0.32); lg.position.set(Math.cos(i * TAU / 3) * 0.24, 0, -Math.sin(i * TAU / 3) * 0.24); cam.add(lg); }
  const body = X.rbox(0.62, 0.46, 0.5, 0.06, "#f59e0b", { r: 0.5 }); body.position.y = 1.45; cam.add(body);
  const grip = X.rbox(0.18, 0.4, 0.2, 0.05, "#1f2937"); grip.position.set(0.24, 1.08, 0.08); cam.add(grip);
  const lens = X.cyl(0.13, 0.15, 0.22, "#111827", { m: 0.4 }); lens.rotation.x = Math.PI / 2; lens.position.set(-0.08, 1.68, -0.32); cam.add(lens);
  const scr = cplane(0.5, 0.34, 256); scr.mesh.position.set(0, 1.68, 0.255); cam.add(scr.mesh);
  X.tag(cam, "Дулааны камер (8–14 мкм, NETD 0.05 K) — ε ба T_refl тохиргоотой");
  const marker = X.add(new T.Mesh(new T.TorusGeometry(0.16, 0.025, 6, 20), new T.MeshBasicMaterial({ color: X.col("#22d3ee"), toneMapped: false })));
  const lbSp = X.label("", [0, 0, 0], { cls: "big" }), lbFac = X.label("", [0, YB + FH * SC + 0.55, 0]);
  const ov = X.overlay({ title: "Дулааны камерын дүрс (термограмм)", w: 320, h: 238 });

  function draw() {
    FLD.paint(Td, lo, hi, IRON);
    const c = ov.ctx, W = ov.W, H = ov.H, iw = 282, ih = 188; c.fillStyle = "#05070d"; c.fillRect(0, 0, W, H); FLD.draw(c, 4, 4, iw, ih);
    const sp = SPOT[p.spot], sx = 4 + sp[1] / FW * iw, sy = 4 + (1 - sp[2] / FH) * ih;
    c.strokeStyle = "#ffffff"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(sx - 9, sy); c.lineTo(sx - 3, sy); c.moveTo(sx + 3, sy); c.lineTo(sx + 9, sy); c.moveTo(sx, sy - 9); c.lineTo(sx, sy - 3); c.moveTo(sx, sy + 3); c.lineTo(sx, sy + 9); c.stroke();
    tx(c, `Sp1 ${nf(F.td, 1)}°`, Math.min(sx + 10, iw - 50), sy - 10, { s: 11, w: 800, c: "#ffffff" });
    for (let i = 0; i < 128; i++) { c.fillStyle = lutHex(IRON, 1 - i / 127); c.fillRect(294, 4 + i * ih / 128, 12, ih / 128 + 1); }
    tx(c, nf(hi, 0) + "°", 316, 10, { s: 10, w: 700, c: "#e2e8f0", a: "right" }); tx(c, nf(lo, 0) + "°", 316, ih, { s: 10, w: 700, c: "#e2e8f0", a: "right" });
    tx(c, `ε = ${nf(p.eps, 2)} · T_refl = ${p.trefl} °C · θe = ${p.te} °C · ${p.state === "before" ? "ӨМНӨ" : "ДАРАА"}`, 6, ih + 18, { s: 11, w: 700, c: "#cbd5e1" });
    tx(c, `Sp1 ${SPOT[p.spot][0]}: ${nf(F.td, 1)} °C (жинхэнэ ${nf(F.tt, 1)} °C, ε ${nf(F.eps, 2)})`, 6, ih + 36, { s: 11, w: 800, c: "#fde68a" });
    const sc = scr.ctx; sc.fillStyle = "#000"; sc.fillRect(0, 0, scr.W, scr.H); sc.imageSmoothingEnabled = true; sc.drawImage(ov.cv, 4 * (ov.cv.width / W), 4 * (ov.cv.height / H), iw * (ov.cv.width / W), ih * (ov.cv.height / H), 4, 4, scr.W - 8, scr.H - 8); scr.refresh();
    if (p.proj) { const ic = irC.getContext("2d"); FLD.draw(ic, 0, 0, 512, 341); irT.needsUpdate = true; }
    const mp = p.proj ? irT : nightTex; if (fac.mat.map !== mp) { fac.mat.map = mp; fac.mat.needsUpdate = true; }
    scol(X, balM, p.proj ? lutHex(IRON, (F.te + 0.5 * (F.balT - F.te) - lo) / (hi - lo)) : "#3b4250"); scol(X, railM, p.proj ? lutHex(IRON, (F.te + 0.4 - lo) / (hi - lo)) : "#2c3340");
    marker.position.set(-6 + sp[1] * SC, YB + sp[2] * SC, ZF + 0.03 + (F.zs === Z.balc ? 0.62 : 0));
    lbSp.pos.splice(0, 3, marker.position.x, marker.position.y + 0.3, marker.position.z); setL(lbSp, `Sp1 ${nf(F.td, 1)} °C`);
    setL(lbFac, `θe = ${p.te} °C, θi = +20 °C, салхи ${p.wind} м/с — ${p.state === "before" ? "анхны байдал" : "шинэчилсний дараа"}`);
    const H0 = F.H0, H1 = F.H1;
    X.bars([["Хана", +H0.Hw.toFixed(0), "#94a3b8"], ["", +H1.Hw.toFixed(0), "#2563eb"], ["Цонх", +H0.Hwin.toFixed(0), "#94a3b8"], ["", +H1.Hwin.toFixed(0), "#2563eb"], ["ψ·l", +H0.Hpsi.toFixed(0), "#94a3b8"], ["", +H1.Hpsi.toFixed(0), "#e11d48"], ["Агаар", +H0.HV.toFixed(0), "#94a3b8"], ["", +H1.HV.toFixed(0), "#16a34a"]]);
  }
  function compute() { F = thermo(); draw(); }
  function rec(key) { const old = p.spot; if (key) X.p.spot = key; const f = key ? thermo() : F; X.row([p.state === "before" ? "Өмнө" : "Дараа", SPOT[p.spot][0], +f.td.toFixed(1), +f.tt.toFixed(1), +f.eps.toFixed(2), +f.tsi.toFixed(1), +f.fR.toFixed(2)]); if (key) X.p.spot = old; }

  return {
    title: "Дулааны камер — фасадын дулааны гүүр, ε ба ойсон температур, дулаан алдагдал",
    goal: "Өвлийн шөнө орон сууцны хавтан байшингийн фасадыг дулааны камераар (EN 13187) судалж, цацаргалтын коэффициент ε ба ойсон температурын тохиргооны нөлөөг ойлгох; дулааны гүүрийг илрүүлж, дотор гадаргуугийн температурын хүчин зүйлээр хөгцний эрсдэлийг үнэлэх; дулаан алдагдал H-г тооцож, шинэчлэлийн хувилбаруудыг өмнө/дараах термограммаар харьцуулах.",
    kit: ["Дулааны камер (8–14 мкм, 320×240, NETD ≤ 0.05 K)", "Гурвалсан тулгуур, хар туузан ε-ийн жишиг (ε = 0.95)", "Ойсон температур тодорхойлох хавтас (хөнгөн цагаан тугалган цаас)", "Гадна/дотор термометр, салхи хэмжигч", "Фасадын зураг (давхрын план, хучилт, балкон)"],
    theory: "<p>Камер нь объектын цацаргалтыг хэмждэг: <b>W = ε·σT<sub>s</sub>⁴ + (1 − ε)·σT<sub>refl</sub>⁴</b> (агаарын шингээлтийг үл тооцвол). Тохируулсан ε<sub>к</sub>, T<sub>refl,к</sub>-ээр харуулах температур <b>T = [(W/σ − (1 − ε<sub>к</sub>)T<sub>refl,к</sub>⁴)/ε<sub>к</sub>]<sup>1/4</sup></b>. Шил (ε ≈ 0.84) цэлмэг тэнгэрийн хүйтнийг ойлгодог тул бодитоос хүйтэн харагдана.</p>" +
      "<p>Гадна гадаргуугийн температур: q = U·(θ<sub>i</sub> − θ<sub>e</sub>) = h<sub>c</sub>(θ<sub>se</sub> − θ<sub>e</sub>) + h<sub>r</sub>(θ<sub>se</sub> − θ<sub>рад</sub>), h<sub>c</sub> ≈ 4 + 4v; цэлмэг шөнө гадаргуу тэнгэр рүү цацаргаж агаараас хүйтэн болно. Иймд EN 13187: ΔT ≥ 15 K, салхи бага, нар жаргаснаас хойш хэдэн цаг өнгөрсөн, бороо цасгүй үед хэмжинэ.</p>" +
      "<p><b>Дулаан алдагдлын коэффициент</b> (EN ISO 13789): <b>H = ΣU<sub>i</sub>A<sub>i</sub> + Σψ<sub>k</sub>l<sub>k</sub> + 0.34·n·V</b> Вт/К; ψ — шугаман дулааны гүүр (балконы консол 0.6–0.9, тагны дээрх 0.2–0.3, хучилтын ирмэг 0.3 Вт/(м·К)), n — агаар солилцоо. Тооцооны хүчин чадал Φ = H·(20 − (−39)); жилийн хэрэгцээ Q ≈ 0.024·H·ГСОП кВт·ц (Улаанбаатар ГСОП ≈ 7 100 °C·хоног).</p>" +
      "<p>Хөгцний эрсдэл: дотор гадаргуу θ<sub>si</sub> = θ<sub>i</sub> − R<sub>si</sub>·Δθ / R<sub>T</sub>, R<sub>T</sub> = 1/U + (R<sub>si</sub> − 0.13) — U-г стандарт R<sub>si</sub> = 0.13-аар тодорхойлсон тул хөгцний шалгалтын R<sub>si</sub> = 0.25 (шилэнд 0.13)-аар нийт эсэргүүцлийг дахин бодно; <b>f<sub>Rsi</sub> = (θ<sub>si</sub> − θ<sub>e</sub>)/(θ<sub>i</sub> − θ<sub>e</sub>) ≥ 0.70</b> (DIN 4108-2).</p>",
    safety: "Шөнийн гадна хэмжилтэд тусгал хувцас, гар чийдэн хэрэглэж, замын хөдөлгөөнөөс хол байрлана. −25 °C-д батарей хурдан суудаг — нөөц батарей дулаан халаасанд хадгална; хөлдөлтөөс сэргийлж дулаан хувцаслана. Камерын линзийг нар руу бүү чиглүүл.",
    steps: ["Нөхцлийг шалгана: ΔT ≥ 15 K, салхи < 5 м/с, шөнө (EN 13187)", "Камерын ε ба ойсон температурыг тохируулна — шилэн дээрх алдааг ажиглана", "Термограммаас дулааны гүүрийг (балкон, тагны дээр, заадас, хучилт) илрүүлнэ", "Цэгүүдийг хэмжиж, θsi, fRsi-ээр хөгцний эрсдэлийг үнэлнэ", "Дулаан алдагдал H = ΣU·A + Σψ·l + 0.34·n·V-г тооцно", "Шинэчлэлийн хувилбарыг сонгож өмнө / дараах термограмм ба H-г харьцуулна"],
    params: [
      { k: "state", n: "Фасадын байдал", opts: [["before", "Өмнө — анхны (1970-аад оны хавтан байшин)"], ["after", "Дараа — сонгосон шинэчлэлтэй"]], v: "before" },
      { k: "ins", n: "Гадна дулаалга EPS 120 мм (U 1.15 → 0.25)", bool: true, v: true },
      { k: "tb", n: "Балконы дулаан тасалгаа (Isokorb)", bool: true, v: true },
      { k: "win", n: "Шинэ цонх (U_w 2.7 → 1.1, n 0.8 → 0.5)", bool: true, v: true },
      { k: "te", n: "Гадна агаар θe", u: "°C", min: -35, max: -5, step: 1, v: -25 },
      { k: "wind", n: "Салхины хурд", u: "м/с", min: 0, max: 8, step: 0.5, v: 1 },
      { k: "sky", n: "Тэнгэр", opts: [["clear", "Цэлмэг (T_рад ≈ θe − 10 K)"], ["cloud", "Үүлтэй (T_рад ≈ θe − 1.5 K)"]], v: "clear" },
      { k: "eps", n: "Камерын ε тохиргоо", min: 0.5, max: 1, step: 0.01, v: 0.93 },
      { k: "trefl", n: "Камерын ойсон температур T_refl", u: "°C", min: -60, max: 20, step: 1, v: -35 },
      { k: "spot", n: "Хэмжих цэг (Sp1)", opts: Object.entries(SPOT).map(([k, v]) => [k, v[0]]), v: "balc" },
      { k: "proj", n: "Термограммыг фасад дээр харуулах", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Цэгийг бүртгэх", icon: "rec", pri: true }, { k: "all", n: "Бүх цэгийг хэмжих", icon: "eye" }, { k: "ba", n: "Өмнө ↔ Дараа", icon: "shuffle" }],
    chart: { x: "Бүрэлдэхүүн (саарал — өмнө, өнгөт — дараа)", y: "H, Вт/К", type: "line", series: [{ n: "" }] },
    cols: ["Төлөв", "Цэг", "T камер, °C", "T жинхэнэ, °C", "ε", "θsi, °C", "fRsi"],
    view: { pos: [-1.2, 5.4, 15.4], target: [-1.6, 4.0, 0] },
    reset() { X.plotClear(); X.clearRows(); X.result(null); compute(); dirty = false; X.step(0); },
    onParam(k) { if (k === "eps" || k === "trefl") X.step(1); if (k === "spot") X.step(2); if (["ins", "tb", "win", "state"].includes(k)) X.step(5); if (k === "te" || k === "wind" || k === "sky") X.step(0); dirty = true; },
    onAction(k) {
      if (dirty) { compute(); dirty = false; }
      if (k === "rec") { rec(); X.step(3); }
      else if (k === "all") { const old = p.spot; for (const key of Object.keys(SPOT)) rec(key); X.step(2); X.step(3); X.step(4);
        const h0 = F.H0, h1 = F.H1, sv = (1 - h1.H / h0.H) * 100, bad = Object.keys(SPOT).filter((key) => { X.p.spot = key; return thermo().fR < 0.7; }); X.p.spot = old;
        X.result(`Дулаан алдагдал: анхны <b>H = ${grp(h0.H)} Вт/К</b> (ΣUA ${grp(h0.HA)}, Σψl ${grp(h0.Hpsi)}, агаар ${grp(h0.HV)}) → шинэчилсний дараа <b>${grp(h1.H)} Вт/К</b> (−${nf(sv, 0)} %). Тооцооны хүчин чадал ${nf(h0.H * 59 / 1000, 1)} → ${nf(h1.H * 59 / 1000, 1)} кВт; жилийн хэрэгцээ ≈ ${nf(0.024 * h0.H * 7100 / 1000, 0)} → ${nf(0.024 * h1.H * 7100 / 1000, 0)} МВт·ц. ${bad.length ? `f<sub>Rsi</sub> &lt; 0.70 (хөгцний эрсдэл): ${bad.map((b) => SPOT[b][0]).join(", ")} (${p.state === "before" ? "анхны" : "одоогийн"} байдал).` : "Бүх цэгт f<sub>Rsi</sub> ≥ 0.70."}`);
        compute(); }
      else if (k === "ba") { X.setParam("state", p.state === "before" ? "after" : "before"); compute(); dirty = false; X.step(5); }
    },
    tick() { if (dirty) { compute(); dirty = false; } },
    read: () => F ? [["Sp1 камер", nf(F.td, 1), "°C"], ["Sp1 жинхэнэ θse", nf(F.tt, 1), "°C"], ["ΔT дотор − гадна", nf(20 - p.te, 0), "K"], ["θsi (Sp1)", nf(F.tsi, 1), "°C"], ["fRsi (≥ 0.70)", nf(F.fR, 2)], ["H_T = ΣUA + Σψl", grp(F.Hs.HA + F.Hs.Hpsi), "Вт/К"], ["H_V = 0.34nV", grp(F.Hs.HV), "Вт/К"], ["H нийт", grp(F.Hs.H), "Вт/К"], ["Φ (−39 °C)", nf(F.Hs.H * 59 / 1000, 1), "кВт"], ["Хэмнэлт (дараа)", nf((1 - F.H1.H / F.H0.H) * 100, 0), "%"]] : [],
    snap: () => ({}),
    load() { dirty = true; },
    dispose() { irT.dispose(); nightTex.dispose(); },
  };
};

/* ======================= shade — нарны зам, цонхны халхавч, сар бүрийн нарны орлого ======================= */
BP.shade = (X) => {
  const p = X.p, LAT = 47.92, LON = 106.92, LSTD = 120, CN = 1.03;
  // фасадын хэсэг (м): давхрын өндөр, дээд хавтангийн ирмэг, макетын өргөн, хананы зузаан, цонхны хажуу ирмэг, хүрээ, хавтасны зай/зузаан, халхавчийн зузаан
  const HS = 3.0, VT = 3.35, WM = 4.0, TW = 0.4, DR = 0.15, FR = 0.07, FO = 0.1, FT = 0.08, OT = 0.1;
  const K = 0.8, HX = 2.0, ZW = 0.16, YB = 0.12, RD = 3.3, RS = 3.0, CY = YB + 1.65 * K; // макет М 1:12.5, гелиодоны төв, нарны бөмбөрцгийн радиус
  const sphi = Math.sin(LAT * DEG), cphi = Math.cos(LAT * DEG), tphi = Math.tan(LAT * DEG);
  const ORI = { S: ["Өмнө", 0], SE: ["Зүүн өмнө", -45], E: ["Зүүн", -90], NE: ["Зүүн хойд", -135], N: ["Хойд", 180], NW: ["Баруун хойд", 135], W: ["Баруун", 90], SW: ["Баруун өмнө", 45] };
  const GL = { dbl: ["2 давхар энгийн шил", 0.75], tri: ["3 давхар энгийн шил", 0.62], lowe: ["2 давхар low-e шил", 0.42], sol: ["Нарнаас хамгаалах шил", 0.28] };
  // ASHRAE цэлмэг тэнгэрийн загвар (сар бүрийн 21): A, Вт/м²; B; C
  const ASH = [[1230, 0.142, 0.058], [1215, 0.144, 0.060], [1186, 0.156, 0.071], [1136, 0.180, 0.097], [1104, 0.196, 0.121], [1088, 0.205, 0.134], [1085, 0.207, 0.136], [1107, 0.201, 0.122], [1151, 0.177, 0.092], [1192, 0.160, 0.073], [1221, 0.149, 0.063], [1233, 0.142, 0.057]];
  const ND = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], N21 = [21, 52, 80, 111, 141, 172, 202, 233, 264, 294, 325, 355], CUM = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const md = (n) => { n = clamp(Math.round(n), 1, 365); let m = 11; while (m > 0 && CUM[m] >= n) m--; return [m + 1, n - CUM[m]]; };
  const dstr = (n) => { const [m, d] = md(n); return `${m}-р сарын ${d}`; };
  const hstr = (h) => { h = ((h % 24) + 24) % 24; let a = Math.floor(h), b = Math.round((h - a) * 60); if (b >= 60) { a++; b -= 60; } return `${String(a % 24).padStart(2, "0")}:${String(b).padStart(2, "0")}`; };
  // Спенсерийн (1971) томьёо: нарны хазайлт δ (рад), цагийн тэгшитгэл EoT (мин)
  const decl = (n) => { const g = TAU * (n - 1) / 365; return 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g); };
  const eot = (n) => { const g = TAU * (n - 1) / 365; return 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)); };
  // нарны нэгж вектор [зүүн, хойд, дээш]; h — нарны жинхэнэ цаг
  function sunv(dl, h, o) { const w = (h - 12) * 15 * DEG, cd = Math.cos(dl), sd = Math.sin(dl), cw = Math.cos(w); o[0] = -cd * Math.sin(w); o[1] = sd * cphi - cd * cw * sphi; o[2] = cd * cw * cphi + sd * sphi; return o; }
  let psi = 0, cps = 1, sps = 0;
  // фасадын координат: [u — гаднаас харахад баруун тийш, v — дээш, w — гадагш нормаль]; 3D-д фасад +z тийш харна
  const toF = (s, o) => { o[0] = s[0] * cps - s[1] * sps; o[1] = s[2]; o[2] = -s[0] * sps - s[1] * cps; return o; };
  const G = {}, S = { e: [0, 0, 0], f: [0, 0, 0], ir: {}, fs: 0, beta: 0, az: 0, on: false, hd: 6, lst: 12 }, tE = [0, 0, 0], tF = [0, 0, 0], tO = {};
  const m4 = new T.Matrix4(), qT = new T.Quaternion(), vA = new T.Vector3(), vB = new T.Vector3(), vC = new T.Vector3(), YAX = new T.Vector3(0, 1, 0);

  function geom() {
    const ww = p.ww, hw = ww / 2, sill = p.sill, head = Math.min(sill + p.wh, HS - 0.25), wh = head - sill, vh = Math.min(head + p.gap, VT - OT);
    Object.assign(G, { ww, hw, sill, head, wh, vh, P: p.P, oe: hw + p.ext, F: p.F, uf: hw + FO, fh: vh + OT, Ag: Math.max(0.05, (ww - 2 * FR) * (wh - 2 * FR)) });
  }
  // (qu, qv, qw) цэгээс нар руу чиглэсэн туяа хаагдах эсэх: цонхны хажуу ирмэг (шилний цэгт), халхавч, хавтас (dev)
  function blk(qu, qv, qw, su, sv, sw, dev) {
    if (qw < -1e-6) { const t0 = -qw / sw, eu = qu + su * t0, ev = qv + sv * t0; if (eu < -G.hw || eu > G.hw || ev < G.sill || ev > G.head) return true; }
    if (!dev) return false;
    if (G.P > 0.004 && sv > 1e-9 && qv < G.vh) { const t = (G.vh - qv) / sv, w = qw + sw * t; if (w >= 0 && w <= G.P) { const u = qu + su * t; if (u >= -G.oe && u <= G.oe) return true; } }
    if (G.F > 0.004 && (su > 1e-9 || su < -1e-9)) for (let k = -1; k <= 1; k += 2) { const uf = k * G.uf; if ((uf - qu) * su <= 0) continue; const t = (uf - qu) / su, w = qw + sw * t; if (w >= 0 && w <= G.F) { const v = qv + sv * t; if (v >= 0 && v <= G.fh) return true; } }
    return false;
  }
  // шилний нарлаг хэсгийн хувь (nu × nv цэгийн тор)
  function frac(su, sv, sw, dev, nu, nv) {
    if (sw <= 1e-6 || sv <= 0) return 0;
    const u0 = -G.hw + FR, du = (G.ww - 2 * FR) / nu, v0 = G.sill + FR, dv = (G.wh - 2 * FR) / nv; let n = 0;
    for (let j = 0; j < nv; j++) { const qv = v0 + (j + 0.5) * dv; for (let i = 0; i < nu; i++) if (!blk(u0 + (i + 0.5) * du, qv, -DR, su, sv, sw, dev)) n++; }
    return n / (nu * nv);
  }
  // тэнгэр ба газрын харагдах коэффициент (косинусаар жигнэсэн, саадгүй босоо гадаргууд харьцуулсан)
  const VP = [-0.33, 0, 0.33];
  function views() {
    let ws = 0, wg = 0, s1 = 0, s0 = 0, g1 = 0, g0 = 0; const cu = G.hw - FR, cv = (G.wh - 2 * FR) / 2, vm = (G.sill + G.head) / 2;
    for (let a = 0; a < 12; a++) { const th = (a + 0.5) / 12 * Math.PI / 2, st = Math.sin(th), dw = Math.cos(th), wgt = dw * st;
      for (let b = 0; b < 24; b++) { const ph = (b + 0.5) / 24 * TAU, du = st * Math.cos(ph), dv = st * Math.sin(ph); let n1 = 0, n0 = 0;
        for (const fu of VP) for (const fv of VP) { const qu = fu * 2 * cu, qv = vm + fv * 2 * cv; if (!blk(qu, qv, -DR, du, dv, dw, true)) n1++; if (!blk(qu, qv, -DR, du, dv, dw, false)) n0++; }
        if (dv >= 0) { ws += wgt; s1 += wgt * n1 / 9; s0 += wgt * n0 / 9; } else { wg += wgt; g1 += wgt * n1 / 9; g0 += wgt * n0 / 9; } } }
    G.rs = s1 / ws; G.rs0 = s0 / ws; G.rg = g1 / wg; G.rg0 = g0 / wg;
  }
  // ASHRAE цэлмэг тэнгэр: шууд, сарнисан (Y — босоо гадаргуу), газрын ойлт → шилэнд тусах I ба дамжих нарны дулааны урсгал q
  function irr(m, f, fs, rs, rg, o) {
    const sb = f[1], ct = f[2];
    if (sb <= 0.0087) { o.idn = o.ib = o.id = o.ir = o.it = o.q = 0; return o; }
    const a = ASH[m], Idn = a[0] * CN * Math.exp(-a[1] / sb), Y = ct > -0.2 ? Math.max(0.45, 0.55 + 0.437 * ct + 0.313 * ct * ct) : 0.45;
    const rho = p.snow && (m <= 2 || m >= 10) ? 0.6 : 0.2, g = GL[p.gl][1], iam = ct > 0.02 ? Math.max(0, 1 - 0.1 * (1 / ct - 1)) : 0;
    o.idn = Idn; o.ib = ct > 0 ? Idn * ct : 0; o.id = a[2] * Idn * Y; o.ir = rho * Idn * (a[2] + sb) * 0.5;
    o.it = o.ib * fs + o.id * rs + o.ir * rg; o.q = g * (o.ib * fs * iam + 0.9 * (o.id * rs + o.ir * rg)); return o;
  }
  // сар бүрийн 21-ний цэлмэг өдрөөр 15 мин алхмаар интегралчилж хоногийн тоогоор үржүүлнэ (кВт·ц/сар)
  function monthly() {
    const M0 = [], M1 = [], devs = G.P > 0.004 || G.F > 0.004;
    for (let m = 0; m < 12; m++) { const dl = decl(N21[m]); let q0 = 0, q1 = 0;
      for (let h = 3.125; h < 21; h += 0.25) { sunv(dl, h, tE); if (tE[2] <= 0.0087) continue; toF(tE, tF);
        const f0 = frac(tF[0], tF[1], tF[2], false, 10, 8), f1 = devs ? frac(tF[0], tF[1], tF[2], true, 10, 8) : f0;
        q0 += irr(m, tF, f0, G.rs0, G.rg0, tO).q; q1 += irr(m, tF, f1, G.rs, G.rg, tO).q; }
      M0.push(q0 * 0.25 * G.Ag * ND[m] / 1000); M1.push(q1 * 0.25 * G.Ag * ND[m] / 1000); }
    const sum = (a, ms) => ms.reduce((t, k) => t + a[k], 0), SU = [5, 6, 7], WI = [9, 10, 11, 0, 1, 2, 3];
    Object.assign(G, { M0, M1, y0: sum(M0, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), y1: sum(M1, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]), su0: sum(M0, SU), su1: sum(M1, SU), wi0: sum(M0, WI), wi1: sum(M1, WI) });
    G.red = G.su0 > 0.01 ? (1 - G.su1 / G.su0) * 100 : 0; G.ret = G.wi0 > 0.01 ? G.wi1 / G.wi0 * 100 : 100;
  }
  function sunNow() {
    const n = clamp(Math.round(p.day), 1, 365), dl = decl(n); sunv(dl, p.time, S.e); toF(S.e, S.f);
    S.n = n; S.m = md(n)[0] - 1; S.beta = Math.asin(clamp(S.e[2], -1, 1)) / DEG; S.az = (Math.atan2(S.e[0], S.e[1]) / DEG + 360) % 360;
    S.on = S.e[2] > 0 && S.f[2] > 1e-4; S.th = Math.acos(clamp(S.f[2], -1, 1)) / DEG;
    S.om = S.on ? Math.atan2(S.f[1], S.f[2]) / DEG : NaN; S.ga = S.on ? Math.atan2(S.f[0], S.f[2]) / DEG : NaN;
    S.fs = S.on ? frac(S.f[0], S.f[1], S.f[2], true, 20, 16) : 0;
    irr(S.m, S.f, S.fs, G.rs, G.rg, S.ir); S.Q = S.ir.q * G.Ag;
    S.hd = Math.acos(clamp(-tphi * Math.tan(dl), -1, 1)) / DEG / 15; S.lst = p.time - eot(n) / 60 + 4 * (LSTD - LON) / 60;
  }

  /* ---- 3D: гелиодон (эргэх тавцан + нарны замын загвар), фасадын хэсгийн макет М 1:12.5 ---- */
  const disc = X.add(X.cyl(RD, RD + 0.06, YB, "#d6d1c7", { r: 0.6, seg: 72 }), HX, 0, ZW); X.tag(disc, "Гелиодоны эргэх тавцан — макетыг фасадын чиглэлд эргүүлнэ");
  const roseG = X.add(new T.Group(), HX, YB + 0.004, ZW);
  const rose = cplane(2 * RD - 0.12, 2 * RD - 0.12, 512, { alpha: true }); rose.mesh.rotation.x = -Math.PI / 2; roseG.add(rose.mesh);
  { const c = rose.ctx, W = rose.W, R0 = W / 2 - 6, cx = W / 2; c.clearRect(0, 0, W, W);
    c.fillStyle = "rgba(250,248,243,.94)"; c.beginPath(); c.arc(cx, cx, R0, 0, TAU); c.fill(); c.strokeStyle = "#57534e"; c.lineWidth = 3; c.stroke();
    for (let a = 0; a < 360; a += 5) { const Lt = a % 30 === 0 ? 24 : a % 15 === 0 ? 15 : 8, s = Math.sin(a * DEG), co = Math.cos(a * DEG); c.strokeStyle = "#57534e"; c.lineWidth = a % 30 ? 1.5 : 2.5;
      c.beginPath(); c.moveTo(cx + s * R0, cx - co * R0); c.lineTo(cx + s * (R0 - Lt), cx - co * (R0 - Lt)); c.stroke();
      if (a % 30 === 0 && a % 90) tx(c, a + "°", cx + s * (R0 - 40), cx - co * (R0 - 40), { s: 18, w: 700, c: "#57534e", a: "center" }); }
    [["Х", 0, "#dc2626"], ["З", 90, "#1e293b"], ["Ө", 180, "#1e293b"], ["Б", 270, "#1e293b"]].forEach(([t, a, cc]) => tx(c, t, cx + Math.sin(a * DEG) * (R0 - 44), cx - Math.cos(a * DEG) * (R0 - 44), { s: 38, w: 800, c: cc, a: "center" }));
    rose.refresh(); }
  X.tag(rose.mesh, "Луужингийн хүрд — фасадын чиглэл (Х — хойд)");
  const skyG = X.add(new T.Group(), HX, CY, ZW), wireM = X.mat("#9aa5b4", { m: 0.6, r: 0.3 });
  const ring = new T.Mesh(new T.TorusGeometry(RS, 0.022, 6, 120), wireM); ring.rotation.x = Math.PI / 2; skyG.add(ring);
  const mer = new T.Mesh(new T.TorusGeometry(RS, 0.014, 5, 64, Math.PI), wireM); mer.rotation.y = Math.PI / 2; skyG.add(mer);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, post = X.cyl(0.026, 0.034, CY - YB, wireM); post.position.set(Math.cos(a) * RS, YB - CY, Math.sin(a) * RS); skyG.add(post); }
  X.tag(ring, "Нарны замын загвар: тэнгэрийн хаяа (тойрог), меридиан (Х–оргил–Ө)");
  const aMat = (hex, op) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: op < 1, opacity: op, depthWrite: op >= 1, toneMapped: false });
  function arcPts(n) { const dl = decl(n), e = [0, 0, 0], pts = []; let prev = null;
    const push = (q) => { if (!pts.length || pts[pts.length - 1].distanceTo(q) > 0.02) pts.push(q); };
    for (let h = 0; h <= 24.0001; h += 0.1) { sunv(dl, h, e); const v = new T.Vector3(e[0], e[2], -e[1]);
      if (prev && (prev.y < 0) !== (v.y < 0)) { const t = prev.y / (prev.y - v.y); push(prev.clone().lerp(v, t).setY(0).normalize().multiplyScalar(RS)); }
      if (v.y >= 0) push(v.clone().multiplyScalar(RS)); prev = v; }
    return pts; }
  const tubeOf = (pts, r) => new T.TubeGeometry(new T.CatmullRomCurve3(pts), Math.min(180, pts.length * 2), r, 6, false);
  [[172, "#ef4444", "6-р сарын 21 (зуны туйл) — нарны зам, үдийн β = 65.5°"], [80, "#16a34a", "3-р ба 9-р сарын 21 (тэгшитгэл) — нарны зам, β = 42.1°"], [355, "#2563eb", "12-р сарын 21 (өвлийн туйл) — нарны зам, β = 18.7°"]].forEach(([n, c, t]) => { const m = new T.Mesh(tubeOf(arcPts(n), 0.016), aMat(c, 0.75)); skyG.add(m); X.tag(m, t); });
  const arcCur = new T.Mesh(tubeOf(arcPts(172), 0.03), aMat("#f97316", 1)); skyG.add(arcCur); X.tag(arcCur, "Сонгосон өдрийн нарны зам (бөмбөлөг — бүтэн цаг)");
  const hrM = new T.InstancedMesh(new T.SphereGeometry(0.06, 10, 8), aMat("#fed7aa", 1), 25); hrM.count = 0; hrM.frustumCulled = false; skyG.add(hrM);
  // фасадын макет
  const wallM = X.mat("#d9cdb8", { r: 0.85 }), wLo = X.add(ubox(X, wallM)), wHi = X.add(ubox(X, wallM)), wJ1 = X.add(ubox(X, wallM)), wJ2 = X.add(ubox(X, wallM));
  [wLo, wHi, wJ1, wJ2].forEach((m) => X.tag(m, "Гадна хана 400 мм, цонхны хажуу ирмэг (откос) 150 мм"));
  X.tag(put(X, span(ubox(X, "#b8ab96", { r: 0.8 }), HX - WM / 2 * K, HX + WM / 2 * K, YB, YB + 0.04, ZW - TW * K - 1.5, ZW - TW * K)), "Өрөөний шал (огтлол)");
  const ohM = X.mat("#8b95a3", { r: 0.5, m: 0.3 }), oh = X.add(ubox(X, ohM)), fins = [X.add(ubox(X, ohM)), X.add(ubox(X, ohM))];
  X.tag(oh, "Хэвтээ халхавч (козырёк) — гүн P, профилийн өнцгөөр сүүдэрлэнэ"); fins.forEach((m) => X.tag(m, "Босоо хавтас (ребро) — гүн F, хэвтээ сүүдрийн өнцгөөр сүүдэрлэнэ"));
  const FWP = 256, FHP = Math.round(256 * VT / WM), fcv = canvas(FWP, FHP), fctx = fcv.getContext("2d"), fimg = fctx.createImageData(FWP, FHP), ftex = ctex(fcv);
  const facM = new T.Mesh(new T.PlaneGeometry(WM * K, VT * K), new T.MeshBasicMaterial({ map: ftex, alphaTest: 0.5, toneMapped: false })); X.add(facM, HX, YB + VT * K / 2, ZW + 0.003);
  X.tag(facM, "Фасадын гадаргуу — гэрэл, сүүдрийг нарны геометрээр тооцсон");
  const BASE = new Float32Array(FWP * FHP * 3);
  { let s = 4242; const rn = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let j = 0; j < FHP; j++) { const v = VT * (1 - (j + 0.5) / FHP); for (let i = 0; i < FWP; i++) { const k = (j * FWP + i) * 3, nz = 1 + (rn() - 0.5) * 0.05;
      const c = Math.abs(v - HS) < 0.02 ? [150, 144, 136] : v > HS ? [204, 198, 188] : v < 0.1 ? [170, 162, 154] : [216, 204, 184]; BASE[k] = c[0] * nz; BASE[k + 1] = c[1] * nz; BASE[k + 2] = c[2] * nz; } } }
  const GPX = 128, gcv = canvas(GPX, GPX), gctx = gcv.getContext("2d"), gimg = gctx.createImageData(GPX, GPX), gtex = ctex(gcv);
  const glassM = X.add(new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: gtex, toneMapped: false }))); X.tag(glassM, "Цонх (хүрээ 70 мм) — шилний нарлаг ба сүүдэртэй хэсэг");
  // нар, туяа, гэрэл
  const sunM = X.add(new T.Mesh(new T.SphereGeometry(0.17, 20, 14), new T.MeshBasicMaterial({ color: X.col("#ffe066"), toneMapped: false })));
  const halo = X.add(new T.Mesh(new T.SphereGeometry(0.34, 20, 14), new T.MeshBasicMaterial({ color: X.col("#ffb020"), transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false })));
  const rg = new T.CylinderGeometry(0.014, 0.014, 1, 8, 1, true); rg.translate(0, 0.5, 0);
  const rayM = X.add(new T.Mesh(rg, new T.MeshBasicMaterial({ color: X.col("#fde047"), transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false })));
  const sunT = X.add(new T.Object3D(), HX, YB + 1.2, ZW), sunL = new T.DirectionalLight(X.col("#fff0d0"), 0); sunL.target = sunT; X.add(sunL);
  // гелиодоны удирдлага
  const dev = X.device({ w: 2.5, h: 1.25, d: 1.5, color: "#e7e2d8", screen: { w: 2.1, h: 0.78, px: 380, y: 0.74, bg: "#0b1a14" }, knobs: [[-0.75, 0.2], [0, 0.2], [0.75, 0.2]] });
  X.add(dev.g, -3.3, 0, 2.0, 0.32); X.tag(dev.g, "Гелиодоны удирдлага — өргөрөг 47.9°, огноо, нарны цаг");
  const lbSun = X.label("", [0, 0, 0], { cls: "hot" }), lbOh = X.label("", [0, 0, 0]), lbFin = X.label("", [0, 0, 0]), lbFac = X.label("", [0, 0, 0]);
  let anim = false, dG = true, dO = true, dM = true, dD = true, dS = true, slowT = 1, devCh = false, secC = null, lastSnap = -1;
  const toggleDay = () => { anim = !anim; if (anim) { const sr = 12 - S.hd, ss = 12 + S.hd; if (p.time >= ss - 0.05 || p.time < sr - 0.3) X.setParam("time", clamp(Math.floor(sr * 4) / 4, 4, 20)); dS = true; } X.act("day", { on: anim }); };
  X.tag(sunM, "Нар (гелиодоны гэрэл) — товшвол өдрийн явц эхэлнэ / зогсоно", () => { toggleDay(); });

  function layout3d() {
    const x0 = HX - WM / 2 * K, x1 = HX + WM / 2 * K, z0 = ZW - TW * K, yS = YB + G.sill * K, yH = YB + G.head * K, xa = HX - G.hw * K, xb = HX + G.hw * K;
    span(wLo, x0, x1, YB, yS, z0, ZW); span(wHi, x0, x1, yH, YB + VT * K, z0, ZW); span(wJ1, x0, xa, yS, yH, z0, ZW); span(wJ2, xb, x1, yS, yH, z0, ZW);
    glassM.position.set(HX, (yS + yH) / 2, ZW - DR * K); glassM.scale.set(G.ww * K, G.wh * K, 1);
    oh.visible = G.P > 0.004; if (oh.visible) span(oh, HX - G.oe * K, HX + G.oe * K, YB + G.vh * K, YB + (G.vh + OT) * K, ZW, ZW + G.P * K);
    const fv = G.F > 0.004; fins.forEach((m, i) => { m.visible = fv; if (fv) { const s = i ? 1 : -1, a = HX + s * G.uf * K, b = HX + s * (G.uf + FT) * K; span(m, Math.min(a, b), Math.max(a, b), YB, YB + G.fh * K, ZW, ZW + G.F * K); } });
    lbOh.show(oh.visible); lbOh.pos.splice(0, 3, HX - G.oe * K + 0.25, YB + (G.vh + OT) * K + 0.1, ZW + G.P * K); setL(lbOh, `Халхавч P = ${nf(G.P, 2)} м`);
    lbFin.show(fv); lbFin.pos.splice(0, 3, HX + (G.uf + FT) * K + 0.05, YB + 0.55, ZW + G.F * K); setL(lbFin, `Хавтас F = ${nf(G.F, 2)} м`);
  }
  function drawFacade() {
    const d = fimg.data, f = S.f, on = S.on, kI = on ? clamp(S.ir.idn / 900, 0.15, 1.05) : 0, amb = 0.42 + 0.22 * clamp(S.e[2] * 3, 0, 1);
    for (let j = 0; j < FHP; j++) { const v = VT * (1 - (j + 0.5) / FHP);
      for (let i = 0; i < FWP; i++) { const u = WM * ((i + 0.5) / FWP - 0.5), k = j * FWP + i, o = k * 4;
        if (u > -G.hw && u < G.hw && v > G.sill && v < G.head) { d[o + 3] = 0; continue; }
        const a = on && !blk(u, v, 0, f[0], f[1], f[2], true) ? 0.48 * f[2] * kI : 0;
        d[o] = BASE[k * 3] * (amb + a * 1.06); d[o + 1] = BASE[k * 3 + 1] * (amb + a); d[o + 2] = BASE[k * 3 + 2] * (amb + a * 0.86); d[o + 3] = 255; } }
    fctx.putImageData(fimg, 0, 0); ftex.needsUpdate = true;
  }
  function drawGlass() {
    const d = gimg.data, f = S.f, on = S.on, kI = on ? clamp(S.ir.idn / 900, 0.15, 1.05) : 0, amb = 0.42 + 0.22 * clamp(S.e[2] * 3, 0, 1), mul = G.ww >= 1.2, trn = G.wh >= 1.3, vt = G.sill + 0.72 * G.wh;
    for (let j = 0; j < GPX; j++) { const gy = (j + 0.5) / GPX, v = G.head - gy * G.wh;
      for (let i = 0; i < GPX; i++) { const u = -G.hw + (i + 0.5) / GPX * G.ww, o = (j * GPX + i) * 4;
        const fr = u < -G.hw + FR || u > G.hw - FR || v < G.sill + FR || v > G.head - FR || (mul && Math.abs(u) < FR / 2) || (trn && Math.abs(v - vt) < FR / 2);
        const lit = on && !blk(u, v, -DR, f[0], f[1], f[2], true);
        if (fr) { const L = amb + (lit ? 0.46 * f[2] * kI : 0); d[o] = 238 * L; d[o + 1] = 240 * L; d[o + 2] = 243 * L; }
        else { let r = 112 - 58 * gy, g = 146 - 66 * gy, b = 172 - 64 * gy; const L = 0.55 + amb * 0.7;
          if (lit) { const t = clamp(0.62 * f[2] * kI + 0.12, 0, 0.75); r = lerp(r, 255, t); g = lerp(g, 226, t); b = lerp(b, 158, t); } else { r *= 0.86; g *= 0.86; b *= 0.9; }
          d[o] = r * L; d[o + 1] = g * L; d[o + 2] = b * L; }
        d[o + 3] = 255; } }
    gctx.putImageData(gimg, 0, 0); gtex.needsUpdate = true;
  }
  function place() {
    const f = S.f, up = S.e[2] > 0;
    vA.set(HX + f[0] * RS, CY + f[1] * RS, ZW + f[2] * RS); sunM.position.copy(vA); halo.position.copy(vA); sunM.visible = halo.visible = up;
    vB.set(HX, YB + (G.sill + G.wh / 2) * K, ZW - DR * K); rayM.visible = S.on;
    if (S.on) { vC.subVectors(vA, vB); const len = Math.max(0.01, vC.length()); vC.multiplyScalar(1 / len); qT.setFromUnitVectors(YAX, vC); rayM.position.copy(vB); rayM.quaternion.copy(qT); rayM.scale.set(1, len, 1); }
    sunL.intensity = up ? 0.55 * clamp(S.e[2] * 3, 0, 1) : 0; sunL.position.set(HX + f[0] * 12, YB + 1.2 + f[1] * 12, ZW + f[2] * 12);
    lbSun.show(up); lbSun.pos.splice(0, 3, vA.x, vA.y + 0.4, vA.z); setL(lbSun, `Нар: β ${nf(S.beta, 1)}° · A ${nf(S.az, 0)}°`);
    lbFac.pos.splice(0, 3, HX - 0.9, YB + VT * K + 0.32, ZW); setL(lbFac, `${ORI[p.ori][0]} фасад · шил ${nf(S.fs * 100, 0)} % нарлаг`);
  }
  function buildArc() {
    const n = clamp(Math.round(p.day), 1, 365), dl = decl(n); arcCur.geometry.dispose(); arcCur.geometry = tubeOf(arcPts(n), 0.03);
    let c = 0; for (let h = 1; h <= 23; h++) { sunv(dl, h, tE); if (tE[2] <= 0.005) continue; m4.makeTranslation(tE[0] * RS, tE[2] * RS, -tE[1] * RS); hrM.setMatrixAt(c++, m4); }
    hrM.count = c; hrM.instanceMatrix.needsUpdate = true;
    ARC2.length = 0; for (let h = 0; h <= 24.001; h += 0.1) { sunv(dl, h, tE); if (tE[2] >= 0) ARC2.push(stp(...bAz(tE))); }
  }

  /* ---- стереографик нарны замын диаграмм + сүүдрийн маск (2D цонх) ---- */
  const OW = 300, OH = 332, OCX = 150, OCY = 150, ORR = 126, ARC2 = [], LBL = [];
  const ov = X.overlay({ title: "Нарны замын диаграмм, сүүдрийн маск — 47.9° хө", w: OW, h: OH });
  const odpr = ov.cv.width / OW, spb = canvas(ov.cv.width, ov.cv.height);
  const stp = (b, A) => { const r = ORR * Math.tan((90 - b) * DEG / 2); return [OCX + r * Math.sin(A * DEG), OCY - r * Math.cos(A * DEG)]; };
  const bAz = (e) => [Math.asin(clamp(e[2], -1, 1)) / DEG, (Math.atan2(e[0], e[1]) / DEG + 360) % 360];
  { const c = spb.getContext("2d"), e = [0, 0, 0]; c.setTransform(odpr, 0, 0, odpr, 0, 0);
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, OW, OH); c.fillStyle = "#14213f"; c.beginPath(); c.arc(OCX, OCY, ORR, 0, TAU); c.fill(); c.lineWidth = 1;
    for (let a = 10; a < 90; a += 10) { const r = ORR * Math.tan((90 - a) * DEG / 2); c.strokeStyle = a % 30 ? "rgba(148,163,184,.2)" : "rgba(148,163,184,.42)"; c.beginPath(); c.arc(OCX, OCY, r, 0, TAU); c.stroke(); if (a % 20 === 0 || a === 10) LBL.push([OCX + 3, OCY - r - 5, a + "°", "left", "#94a3b8", 8]); }
    for (let A = 0; A < 360; A += 15) { const [x, y] = stp(0, A); c.strokeStyle = A % 90 ? "rgba(148,163,184,.14)" : "rgba(148,163,184,.4)"; c.beginPath(); c.moveTo(OCX, OCY); c.lineTo(x, y); c.stroke(); }
    c.strokeStyle = "#64748b"; c.lineWidth = 1.5; c.beginPath(); c.arc(OCX, OCY, ORR, 0, TAU); c.stroke();
    for (let A = 0; A < 360; A += 30) { const r = ORR + 9, L0 = { 0: "Х", 90: "З", 180: "Ө", 270: "Б" }[A]; LBL.push([OCX + r * Math.sin(A * DEG), OCY - r * Math.cos(A * DEG), L0 || String(A), "center", L0 ? (A ? "#e2e8f0" : "#f87171") : "#94a3b8", L0 ? 12 : 8]); }
    for (let h = 5; h <= 19; h++) { c.strokeStyle = h === 12 ? "rgba(253,230,138,.5)" : "rgba(253,230,138,.26)"; c.beginPath(); let first = true, last = null, lastS = null;
      for (let n = 172; n <= 355.01; n += 6.1) { sunv(decl(n), h, e); if (e[2] < 0) continue; const q = stp(...bAz(e)); first ? c.moveTo(q[0], q[1]) : c.lineTo(q[0], q[1]); first = false; last = q; if (n < 175) lastS = q; }
      c.stroke(); const q = h >= 8 && h <= 16 ? last : lastS; if (q) { const dx = q[0] - OCX, dy = q[1] - OCY, dd = Math.hypot(dx, dy) || 1; LBL.push([q[0] + dx / dd * 8, q[1] + dy / dd * 8, String(h), "center", "#fde68a", 8]); } }
    [[172, "6"], [141, "5·7"], [111, "4·8"], [80, "3·9"], [52, "2·10"], [21, "1·11"], [355, "12"]].forEach(([n, t], i) => { const dl = decl(n); c.strokeStyle = "rgba(251,191,36,.55)"; c.lineWidth = 1.1; c.beginPath(); let first = true;
      for (let h = 0; h <= 24.001; h += 0.1) { sunv(dl, h, e); if (e[2] < 0) continue; const [x, y] = stp(...bAz(e)); first ? c.moveTo(x, y) : c.lineTo(x, y); first = false; } c.stroke();
      sunv(dl, 12, e); const [x, y] = stp(...bAz(e)); LBL.push([x + (i % 2 ? 4 : -4), y, t, i % 2 ? "left" : "right", "#fcd34d", 8.5]); }); }
  const MG = 96, MF = new Float32Array(MG * MG), mcv = canvas(MG, MG), mctx = mcv.getContext("2d"), mimg = mctx.createImageData(MG, MG);
  // маск: тэнгэрийн чиглэл бүрээс шилний 8×6 цэгт туяа мөрдөж сүүдэрлэгдсэн хувийг олно
  function mask() {
    const d = mimg.data;
    for (let j = 0; j < MG; j++) for (let i = 0; i < MG; i++) {
      const k = j * MG + i, o = k * 4, x = (i + 0.5) / MG * 2 - 1, y = (j + 0.5) / MG * 2 - 1, r = Math.hypot(x, y), z = 2 * Math.atan(Math.min(r, 0.995)), A = Math.atan2(x, -y), sz = Math.sin(z);
      tE[0] = sz * Math.sin(A); tE[1] = sz * Math.cos(A); tE[2] = Math.cos(z); toF(tE, tF);
      let v, cr = 56, cg = 189, cb = 248, al;
      if (tF[2] <= 1e-4) { v = 1; cr = 100; cg = 116; cb = 139; al = 125; } else { v = 1 - frac(tF[0], tF[1], tF[2], true, 8, 6); al = v > 0.004 ? 30 + 150 * v : 0; }
      MF[k] = v; d[o] = cr; d[o + 1] = cg; d[o + 2] = cb; d[o + 3] = r <= 1 ? al : 0; }
    mctx.putImageData(mimg, 0, 0);
  }
  const Xm = (i) => OCX - ORR + (i + 0.5) / MG * 2 * ORR, Ym = (j) => OCY - ORR + (j + 0.5) / MG * 2 * ORR;
  function drawOv() {
    const c = ov.ctx; c.drawImage(spb, 0, 0, OW, OH);
    c.save(); c.beginPath(); c.arc(OCX, OCY, ORR, 0, TAU); c.clip(); c.imageSmoothingEnabled = true; c.drawImage(mcv, OCX - ORR, OCY - ORR, 2 * ORR, 2 * ORR);
    c.lineCap = "round"; c.strokeStyle = "rgba(186,230,253,.95)"; c.lineWidth = 1.3; c.setLineDash([4, 3]); iso(c, MF, MG, MG, 0.5, Xm, Ym); c.setLineDash([]); c.lineWidth = 1.8; iso(c, MF, MG, MG, 0.985, Xm, Ym);
    c.restore();
    const An = 180 + ORI[p.ori][1], [ax, ay] = stp(0, An - 90), [bx, by] = stp(0, An + 90), nx = Math.sin(An * DEG), ny = -Math.cos(An * DEG);
    c.strokeStyle = "#f8fafc"; c.lineWidth = 2; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.moveTo(OCX, OCY); c.lineTo(OCX + nx * 32, OCY + ny * 32); c.stroke();
    c.fillStyle = "#f8fafc"; c.beginPath(); c.moveTo(OCX + nx * 40, OCY + ny * 40); c.lineTo(OCX + nx * 30 - ny * 5, OCY + ny * 30 + nx * 5); c.lineTo(OCX + nx * 30 + ny * 5, OCY + ny * 30 - nx * 5); c.closePath(); c.fill();
    c.strokeStyle = "#fb923c"; c.lineWidth = 2.6; c.beginPath(); ARC2.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    for (const L0 of LBL) tx(c, L0[2], L0[0], L0[1], { s: L0[5], c: L0[4], a: L0[3], w: 700 });
    if (S.beta > 0) { const [x, y] = stp(S.beta, S.az); c.fillStyle = S.on ? (S.fs > 0.02 ? "#fde047" : "#38bdf8") : "#94a3b8"; c.beginPath(); c.arc(x, y, 6.5, 0, TAU); c.fill(); c.strokeStyle = "#0b1020"; c.lineWidth = 2; c.stroke(); c.strokeStyle = "#ffffff"; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, 9.5, 0, TAU); c.stroke(); }
    tx(c, `${dstr(p.day)}, ${hstr(p.time)} · β ${nf(S.beta, 1)}° · A ${nf(S.az, 0)}°`, 8, OH - 34, { s: 10.5, c: "#fde68a", w: 700 });
    tx(c, "Цэнхэр — шилний сүүдэр (тасархай 50 %, бүтэн 100 %);", 8, OH - 20, { s: 9, c: "#cbd5e1", w: 600 });
    tx(c, "саарал — нар фасадын ард; цагаан — фасадын хавтгай, нормаль", 8, OH - 8, { s: 9, c: "#cbd5e1", w: 600 });
  }

  /* ---- босоо огтлол (Ω) ба план (γ) — хажуугийн самбарын зураг ---- */
  function hatch(c, x0, y0, x1, y1) { const x = Math.min(x0, x1), y = Math.min(y0, y1), w = Math.abs(x1 - x0), h = Math.abs(y1 - y0); if (w < 0.5 || h < 0.5) return;
    c.save(); c.fillStyle = "#e9e4da"; c.fillRect(x, y, w, h); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.strokeStyle = "rgba(87,83,78,.42)"; c.lineWidth = 1; c.beginPath(); for (let k = -h; k < w; k += 7) { c.moveTo(x + k, y + h); c.lineTo(x + k + h, y); } c.stroke(); c.restore();
    c.strokeStyle = "#57534e"; c.lineWidth = 1.4; c.strokeRect(x, y, w, h); }
  function drawSec() {
    if (!secC) return; const c = secC.getContext("2d"), W = 640, H = 270, f = S.f, on = S.on && f[1] > 0;
    c.fillStyle = "#fbfaf7"; c.fillRect(0, 0, W, H); c.strokeStyle = "#e2e8f0"; c.lineWidth = 2; c.beginPath(); c.moveTo(322, 8); c.lineTo(322, H - 26); c.stroke();
    tx(c, "Босоо огтлол — профилийн өнцөг Ω", 12, 15, { s: 14, w: 800 }); tx(c, "План — хэвтээ сүүдрийн өнцөг γ", 334, 15, { s: 14, w: 800 });
    // огтлол
    const sc = 54, ox = 140, oy = 236, Xs = (w) => ox + w * sc, Ys = (v) => oy - v * sc;
    c.save(); c.beginPath(); c.rect(0, 26, 320, H - 52); c.clip();
    tx(c, "дотор", 12, 40, { s: 11, c: "#64748b" }); tx(c, "гадна", 308, 40, { s: 11, c: "#64748b", a: "right" });
    hatch(c, Xs(-0.8), Ys(0), Xs(0), Ys(-0.22)); hatch(c, Xs(-TW), Ys(0), Xs(0), Ys(G.sill)); hatch(c, Xs(-TW), Ys(G.head), Xs(0), Ys(HS)); hatch(c, Xs(-0.8), Ys(HS), Xs(0), Ys(VT));
    const tO = on ? f[1] / f[2] : 0; let vSh = G.head, ex = 0, ey = G.head;
    if (on) { vSh = G.head - DR * tO; if (G.P > 0.004) { const vo = G.vh - (G.P + DR) * tO; if (vo < vSh) { vSh = vo; ex = G.P; ey = G.vh; } } }
    const vS = on ? clamp(vSh, G.sill, G.head) : G.sill;
    c.lineCap = "butt"; c.lineWidth = 6; c.strokeStyle = "#475569"; c.beginPath(); c.moveTo(Xs(-DR), Ys(G.head)); c.lineTo(Xs(-DR), Ys(vS)); c.stroke();
    if (on && vS > G.sill + 1e-3) { c.strokeStyle = "#eab308"; c.beginPath(); c.moveTo(Xs(-DR), Ys(vS)); c.lineTo(Xs(-DR), Ys(G.sill)); c.stroke(); }
    if (G.P > 0.004) { c.fillStyle = "#64748b"; c.fillRect(Xs(0), Ys(G.vh + OT), G.P * sc, OT * sc); tx(c, `P = ${nf(G.P, 2)} м`, Xs(G.P / 2), Ys(G.vh + OT) - 9, { s: 11.5, w: 700, c: "#334155", a: "center" }); }
    if (on) { const hy = Math.hypot(f[1], f[2]), cs = f[2] / hy, sn = f[1] / hy, L0 = 2.4, sx = ex + cs * L0, sy = ey + sn * L0;
      const endW = vSh >= G.sill ? -DR : ex - (ey - G.sill) / Math.max(1e-6, tO), endV = Math.max(vSh, G.sill);
      c.strokeStyle = "rgba(234,179,8,.45)"; c.lineWidth = 1.2; for (let k = 1; k <= 3; k++) { const v = vS - (vS - G.sill) * k / 4; if (v <= G.sill + 0.02) break; c.beginPath(); c.moveTo(Xs(-DR), Ys(v)); c.lineTo(Xs(-DR + cs * L0 * 1.3), Ys(v + sn * L0 * 1.3)); c.stroke(); }
      c.strokeStyle = "#f59e0b"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(Xs(sx), Ys(sy)); c.lineTo(Xs(endW), Ys(endV)); c.stroke();
      c.fillStyle = "#fde047"; c.beginPath(); c.arc(Xs(sx), Ys(sy), 8, 0, TAU); c.fill(); c.strokeStyle = "#ca8a04"; c.lineWidth = 1.5; c.stroke();
      const an = Math.atan2(sn, cs); c.strokeStyle = "#0f172a"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(Xs(ex), Ys(ey)); c.lineTo(Xs(ex) + 40, Ys(ey)); c.stroke(); c.beginPath(); c.arc(Xs(ex), Ys(ey), 28, -an, 0); c.stroke();
      tx(c, `Ω = ${nf(S.om, 1)}°`, Xs(ex) + 44, Ys(ey) - 8, { s: 12, w: 800, c: "#b45309" });
      tx(c, `сүүдэр ${nf(G.head - vS, 2)} м`, Xs(-DR) - 8, Ys((G.head + vS) / 2), { s: 11, w: 700, c: "#475569", a: "right" }); }
    c.restore();
    // план (цонхны дунд өндөрт): босоо хавтас ба хажуу ирмэг
    const s2 = 60, px0 = 482, pw0 = 92, Xp = (u) => px0 + u * s2, Yp = (w) => pw0 + w * s2;
    c.save(); c.beginPath(); c.rect(324, 26, 316, H - 52); c.clip();
    tx(c, "дотор ↑", 338, 40, { s: 11, c: "#64748b" }); tx(c, "гадна ↓", 338, 236, { s: 11, c: "#64748b" });
    hatch(c, Xp(-WM / 2), Yp(-TW), Xp(-G.hw), Yp(0)); hatch(c, Xp(G.hw), Yp(-TW), Xp(WM / 2), Yp(0));
    if (G.F > 0.004) { c.fillStyle = "#64748b"; for (const s of [-1, 1]) { const a = Xp(s * G.uf), b = Xp(s * (G.uf + FT)); c.fillRect(Math.min(a, b), Yp(0), Math.abs(b - a), G.F * s2); } tx(c, `F = ${nf(G.F, 2)} м`, Xp(G.uf + FT) + 6, Yp(G.F) - 4, { s: 11.5, w: 700, c: "#334155" }); }
    let uA = -G.hw, uB = G.hw, eu = 0, ew = 0;
    if (on) { const tg = f[0] / f[2];
      if (tg > 1e-6) { let ul = G.hw - DR * tg; eu = G.hw; ew = 0; if (G.F > 0.004) { const u2 = G.uf - (G.F + DR) * tg; if (u2 < ul) { ul = u2; eu = G.uf; ew = G.F; } } uB = clamp(ul, -G.hw, G.hw); }
      else if (tg < -1e-6) { let ul = -G.hw - DR * tg; eu = -G.hw; ew = 0; if (G.F > 0.004) { const u2 = -G.uf - (G.F + DR) * tg; if (u2 > ul) { ul = u2; eu = -G.uf; ew = G.F; } } uA = clamp(ul, -G.hw, G.hw); }
      else { eu = 0; ew = 0; } }
    c.lineWidth = 6; c.strokeStyle = "#475569"; c.beginPath(); c.moveTo(Xp(-G.hw), Yp(-DR)); c.lineTo(Xp(G.hw), Yp(-DR)); c.stroke();
    if (on && uB > uA + 1e-3) { c.strokeStyle = "#eab308"; c.beginPath(); c.moveTo(Xp(uA), Yp(-DR)); c.lineTo(Xp(uB), Yp(-DR)); c.stroke(); }
    if (on) { const hz = Math.hypot(f[0], f[2]), cx = f[0] / hz, cz = f[2] / hz, L0 = 2.3, sx = eu + cx * L0, sz = ew + cz * L0, tg = f[0] / f[2];
      const hitU = tg > 1e-6 ? uB : tg < -1e-6 ? uA : eu, hitW = Math.abs(tg) > 1e-6 && (hitU <= -G.hw + 1e-6 || hitU >= G.hw - 1e-6) && Math.abs(eu - hitU) > 1e-6 ? ew - (eu - hitU) / tg : -DR;
      c.strokeStyle = "#f59e0b"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(Xp(sx), Yp(sz)); c.lineTo(Xp(hitU), Yp(Math.max(-DR, Math.min(ew, hitW)))); c.stroke();
      c.fillStyle = "#fde047"; c.beginPath(); c.arc(Xp(sx), Yp(sz), 8, 0, TAU); c.fill(); c.strokeStyle = "#ca8a04"; c.lineWidth = 1.5; c.stroke();
      const a1 = Math.atan2(cz, cx); c.strokeStyle = "#0f172a"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(Xp(eu), Yp(ew)); c.lineTo(Xp(eu), Yp(ew) + 40); c.stroke(); c.beginPath(); c.arc(Xp(eu), Yp(ew), 28, Math.min(a1, Math.PI / 2), Math.max(a1, Math.PI / 2)); c.stroke();
      tx(c, `γ = ${nf(S.ga, 1)}°`, Xp(eu) + (tg >= 0 ? 10 : -10), Yp(ew) + 50, { s: 12, w: 800, c: "#b45309", a: tg >= 0 ? "left" : "right" }); }
    c.restore();
    tx(c, on ? `Шил: ${nf(S.fs * 100, 0)} % нарлаг (3D бүрэн тооцоо) · θ = ${nf(S.th, 1)}° · I = ${grp(S.ir.it)} Вт/м² · Q̇ = ${grp(S.Q)} Вт` : `Нар ${S.e[2] <= 0 ? "тэнгэрийн хаяанаас доош" : "фасадын ард (θ ≥ 90°)"} — шилэнд зөвхөн сарнисан цацраг: I = ${grp(S.ir.it)} Вт/м²`, 12, H - 11, { s: 12, w: 700, c: "#1e293b" });
  }
  function drawDev() { dev.scr.set([`φ 47.9° хө · ${dstr(p.day)}`, `нар ${hstr(p.time)} · UTC+8 ${hstr(S.lst)}`, `β ${nf(S.beta, 1)}°  A ${nf(S.az, 0)}°`, S.on ? `θ ${nf(S.th, 0)}° · нарлаг ${nf(S.fs * 100, 0)} %` : "нар фасадад тусахгүй"]); }
  function plotM() { X.plotSet(0, G.M0.map((q, i) => [i + 1, +q.toFixed(1)])); X.plotSet(1, G.M1.map((q, i) => [i + 1, +q.toFixed(1)])); }
  function update(full) {
    if (dG) { geom(); layout3d(); views(); }
    if (dO) { psi = ORI[p.ori][1] * DEG; cps = Math.cos(psi); sps = Math.sin(psi); skyG.rotation.y = roseG.rotation.y = psi; }
    if (dG || dO) mask();
    if (dG || dO || dM) { monthly(); plotM(); }
    if (dD) { buildArc(); X.chartCfg({ lines: [{ x: md(p.day)[0], n: "сонгосон сар", c: "#94a3b8" }] }); }
    sunNow(); place(); drawFacade(); drawGlass(); drawOv();
    if (full || slowT >= 0.15) { slowT = 0; drawSec(); drawDev(); }
    dG = dO = dM = dD = dS = false;
  }
  function rec() {
    X.row([dstr(p.day), hstr(p.time), +S.beta.toFixed(1), +S.az.toFixed(1), S.on ? +S.th.toFixed(1) : "—", S.on ? +S.om.toFixed(1) : "—", Math.round(S.fs * 100), Math.round(S.ir.it), Math.round(S.Q)]);
    if (devCh) X.step(3);
    X.note(`${dstr(p.day)} ${hstr(p.time)}: β = ${nf(S.beta, 1)}°, ${S.on ? `Ω = ${nf(S.om, 1)}°, шил ${nf(S.fs * 100, 0)} % нарлаг, Q̇ = ${grp(S.Q)} Вт` : "нар фасадад тусахгүй"}`);
  }
  function opt() {
    const a = Math.abs(ORI[p.ori][1]); sunv(decl(172), 12, tE); toF(tE, tF);
    if (tF[2] <= 0.05 || a > 100) { X.note("Хойд талын фасадад зуны үдийн шууд нар бараг тусахгүй — хэвтээ халхавч шаардлагагүй", true); return; }
    if (a >= 67.5) { X.note("Зүүн/баруун фасадад нар намхан, бараг перпендикуляр тусдаг тул хэвтээ халхавч үр ашиг багатай", true);
      X.result(`${ORI[p.ori][0]} фасад: өглөө/оройн нар намхан (профилийн өнцөг бага) тусдаг тул хэвтээ халхавч, босоо хавтас зуны орлогыг төдийлөн бууруулахгүй — <b>гадна хөдөлгөөнт жалюзи, ламель</b> эсвэл <b>нарнаас хамгаалах шил (g ≤ 0.3)</b> хэрэглэнэ. Одоогийн байдал: зуны (6–8 сар) бууралт ${nf(G.red, 0)} %.`); X.step(4); return; }
    const tO = tF[1] / tF[2], need = G.vh - (G.sill + FR), P = clamp(Math.ceil((need / tO - DR) * 20 - 1e-9) / 20, 0, 1.5), om = Math.atan(tO) / DEG;
    X.setParam("P", P); dG = true; devCh = true; update(true); X.step(4);
    sunv(decl(172), 12, tE); toF(tE, tF); const fsS = frac(tF[0], tF[1], tF[2], true, 20, 16);
    sunv(decl(355), 12, tE); toF(tE, tF); const fw = frac(tF[0], tF[1], tF[2], true, 20, 16), fw0 = frac(tF[0], tF[1], tF[2], false, 20, 16), omW = Math.atan2(tF[1], tF[2]) / DEG;
    X.result(`6-р сарын 21-ний үд: профилийн өнцөг <b>Ω = ${nf(om, 1)}°</b>; халхавчаас шилний доод ирмэг хүртэл H = ${nf(need, 2)} м → <b>P = H/tan Ω − d<sub>ирмэг</sub> ≈ ${nf(P, 2)} м</b>${P >= 1.5 ? " (хязгаар 1.5 м — цонхны толгойн өндрийг багасгах эсвэл ламель хэрэглэнэ)" : ""}; шил ${nf((1 - fsS) * 100, 0)} % сүүдэрт. ` +
      `12-р сарын 21-ний үд: Ω = ${nf(omW, 1)}°, шил <b>${nf(fw * 100, 0)} %</b> нарлаг (халхавчгүй ${nf(fw0 * 100, 0)} %) — ${fw >= 0.85 * fw0 ? "өвлийн нар бараг саадгүй нэвтэрнэ ✓" : "өвлийн нарыг их хааж байна: халхавчийг цонхны толгойгоос дээш өргөх (gap↑) эсвэл хэвтээ ламель хэрэглэнэ"}. Зуны орлогын бууралт ${nf(G.red, 0)} %, халаалтын улиралд ${nf(G.ret, 0)} % хадгалагдана.`);
  }
  function year() {
    for (let m = 0; m < 12; m++) { sunv(decl(N21[m]), 12, tE); toF(tE, tF); const on = tE[2] > 0 && tF[2] > 1e-4, fs = on ? frac(tF[0], tF[1], tF[2], true, 20, 16) : 0; irr(m, tF, fs, G.rs, G.rg, tO);
      X.row([`${m + 1}-р сарын 21`, "12:00", +(Math.asin(clamp(tE[2], -1, 1)) / DEG).toFixed(1), +((Math.atan2(tE[0], tE[1]) / DEG + 360) % 360).toFixed(1), on ? +(Math.acos(clamp(tF[2], -1, 1)) / DEG).toFixed(1) : "—", on ? +(Math.atan2(tF[1], tF[2]) / DEG).toFixed(1) : "—", Math.round(fs * 100), Math.round(tO.it), Math.round(tO.q * G.Ag)]); }
    X.step(5);
    const ok = G.red >= 50 && G.ret >= 75;
    X.result(`Жилийн нарны дулааны орлого (цэлмэг тэнгэр, ${GL[p.gl][0]} g = ${GL[p.gl][1]}, A<sub>шил</sub> = ${nf(G.Ag, 2)} м², ${ORI[p.ori][0]} фасад): халхавчгүй <b>${grp(G.y0)}</b> → халхавчтай <b>${grp(G.y1)} кВт·ц/жил</b>. ` +
      `Зун (6–8 сар): ${grp(G.su0)} → ${grp(G.su1)} кВт·ц (<b>−${nf(G.red, 0)} %</b>); халаалтын улирал (10–4 сар): ${grp(G.wi0)} → ${grp(G.wi1)} кВт·ц (<b>${nf(G.ret, 0)} %</b> хадгалагдана). ` +
      (ok ? "<b>Зорилт хангагдав</b>: зуны үдийн нарыг хааж, өвлийн нарыг нэвтрүүлж байна." : G.ret < 75 ? "Өвлийн нарыг хэт их хааж байна — халхавчийг богиносгох эсвэл цонхны толгойгоос дээш (gap↑) байрлуулна." : "Зуны сүүдэрлэлт хангалтгүй — халхавчийг гүнзгийрүүлэх (P↑), хажуу тийш сунгах, хавтас нэмэх эсвэл g бага шил сонгоно.") +
      " Бодит (үүлшилттэй) орлого Улаанбаатарт цэлмэг тэнгэрийн утгын ≈ 60–75 %.");
  }

  return {
    title: "Нарны зам, цонхны сүүдрэвч — профилийн өнцөг, сүүдрийн маск, нарны дулааны орлого",
    goal: "Улаанбаатарын өргөрөгт (47.9° хө) нарны замыг гелиодон ба стереографик диаграммаар судалж, цонхны хэвтээ халхавч, босоо хавтасны сүүдрийг нарны геометрээр (профилийн ба хэвтээ сүүдрийн өнцөг) тооцох; ASHRAE цэлмэг тэнгэрийн загвараар сар бүрийн нарны дулааны орлогыг халхавчтай/гүй харьцуулж, <b>зуны үдийн нарыг хааж, өвлийн нарыг нэвтрүүлэх</b> халхавчийн хэмжээг сонгох.",
    kit: ["Гелиодон: эргэх тавцан + нарны замын загвар (47.9° хө), гэрлийн эх үүсвэр", "Фасадын хэсгийн макет М 1:12.5 (цонх, солигддог хэвтээ халхавч, босоо хавтас)", "Нарны замын стереографик диаграмм, сүүдрийн маскийн протрактор", "Луужин, өнцөг хэмжигч, масштабын шугам", "ASHRAE цэлмэг тэнгэрийн хүснэгт (A, B, C), шилний g-утга (EN 410)"],
    theory: "<p><b>Нарны байрлал.</b> Хазайлт δ ба цагийн тэгшитгэл EoT — Спенсерийн томьёо; цагийн өнцөг ω = 15°(t<sub>нар</sub> − 12); <b>sin β = cos φ·cos δ·cos ω + sin φ·sin δ</b>; азимут A = atan2(−cos δ·sin ω, sin δ·cos φ − cos δ·cos ω·sin φ) (хойдоос цагийн зүүний дагуу). Улаанбаатар φ = 47.9° хө, λ = 106.9° зү, UTC+8: <b>t<sub>орон</sub> = t<sub>нар</sub> − EoT + 4(120° − λ)</b> мин → нарны үд ≈ 12:52 (± 16 мин). Зуны туйлд үдийн β = 90° − φ + 23.44° = 65.5°, өдөр 15.8 ц; өвлийн туйлд β = 18.7°, өдөр 8.2 ц.</p>" +
      "<p><b>Стереографик проекц:</b> r = R·tan[(90° − β)/2]; сар бүрийн 21-ний өдрийн муруй, нарны цагийн шугам. <b>Сүүдрийн маск</b> — тэнгэрийн чиглэл бүрээс шилний 8×6 цэгт туяа мөрдөж халхавч, хавтас, цонхны хажуу ирмэгт (150 мм) хаагдсан хувийг тооцно; нарны зам маскаар дайрвал тэр үед цонх сүүдэрт байна.</p>" +
      "<p><b>Фасадтай харьцангуй өнцөг:</b> тусгалын өнцөг cos θ = cos β·cos(A − A<sub>ф</sub>); <b>профилийн өнцөг tan Ω = tan β / cos(A − A<sub>ф</sub>)</b>; хэвтээ сүүдрийн өнцөг γ = A − A<sub>ф</sub>. Хэвтээ халхавчийн сүүдрийн гүн y = P·tan Ω, босоо хавтасны сүүдрийн өргөн x = F·|tan γ|. Шилийг бүрэн сүүдэрлэх гүн <b>P = H / tan Ω</b> (H — халхавчаас шилний доод ирмэг хүртэл).</p>" +
      "<p><b>ASHRAE цэлмэг тэнгэр:</b> шууд цацраг <b>I<sub>DN</sub> = A·exp(−B/sin β)</b> (тунгалагийн тоо CN = 1.03 — өндөрлөг, хуурай уур амьсгал); сарнисан I<sub>d</sub> = C·I<sub>DN</sub>·Y, Y = max(0.45; 0.55 + 0.437 cos θ + 0.313 cos²θ) — босоо гадаргуу; газрын ойлт I<sub>r</sub> = ρ<sub>g</sub>·I<sub>DN</sub>(C + sin β)/2, ρ<sub>g</sub> = 0.2 (цастай үед 0.6). Шууд цацрагийг шилний нарлаг хэсгийн хувиар f<sub>s</sub>, сарнисныг тэнгэр/газрын харагдах коэффициентоор бууруулна.</p>" +
      "<p><b>Нарны дулааны орлого:</b> <b>Q̇ = g·A<sub>шил</sub>·[I<sub>b</sub>·f<sub>s</sub>·K(θ) + 0.9(I<sub>d</sub>F<sub>т</sub> + I<sub>r</sub>F<sub>г</sub>)]</b>, тусгалын өнцгийн засвар K(θ) = 1 − 0.1(1/cos θ − 1). Сар бүрийн 21-ний цэлмэг өдрөөр 15 мин алхмаар интегралчилж хоногийн тоогоор үржүүлнэ. Дизайны зорилт: зуны (6–8 сар) хэт халалтаас сэргийлж үдийн нарыг хаах, ≈ 8 сар үргэлжлэх халаалтын улиралд (9/15–5/15) нарны орлогыг аль болох хадгалах. Өмнө фасадад хэвтээ халхавч, зүүн/баруун фасадад хөдөлгөөнт ламель үр ашигтай.</p>",
    safety: "Гелиодоны гэрлийн эх үүсвэр (≈ 500 Вт) халдаг — хүрэхгүй, шууд харахгүй. Эргэх тавцан эргэж байхад гараа хавчуулахгүй. Бодит нарны ажиглалтад тусгай шүүлтүүргүйгээр нар руу хэзээ ч бүү хар.",
    steps: ["Огноо, нарны цагийг сонгож нарны өндөр β, азимут A-г стереографик диаграммаас тодорхойлно", "Фасадын чиглэл, цонхны хэмжээг тохируулна", "«Өдрийн явц» — нар хөдлөхөд цонхны сүүдэр өөрчлөгдөхийг ажиглана", "Халхавчийн гүн P, хавтас F-ийг өөрчилж Ω, γ-аар шилний сүүдрийг шалгаж бүртгэнэ", "«Халхавч тооцох» — 6-р сарын 21-ний үдэд шилийг бүрэн сүүдэрлэх P-г олж, 12-р сарын 21-тэй харьцуулна", "«Жилийн тооцоо» — сар бүрийн нарны дулааны орлогыг халхавчтай/гүй харьцуулж дүгнэнэ"],
    params: [
      { k: "day", n: "Огноо", min: 1, max: 365, step: 1, v: 172, fmt: (v) => dstr(v) },
      { k: "time", n: "Нарны жинхэнэ цаг", min: 4, max: 20, step: 0.25, v: 10, fmt: (v) => hstr(v) },
      { k: "ori", n: "Фасадын чиглэл", opts: Object.entries(ORI).map(([k, v]) => [k, `${v[0]} (A = ${(180 + v[1] + 360) % 360}°)`]), v: "S" },
      { k: "ww", n: "Цонхны өргөн", u: "м", min: 0.6, max: 3.0, step: 0.1, v: 1.8 },
      { k: "wh", n: "Цонхны өндөр", u: "м", min: 0.6, max: 2.2, step: 0.1, v: 1.5 },
      { k: "sill", n: "Цонхны тавцангийн өндөр", u: "м", min: 0.2, max: 1.2, step: 0.05, v: 0.9 },
      { k: "P", n: "Хэвтээ халхавчийн гүн P", u: "м", min: 0, max: 1.5, step: 0.05, v: 0.6 },
      { k: "gap", n: "Халхавч цонхны толгойгоос дээш", u: "м", min: 0, max: 0.5, step: 0.05, v: 0.2 },
      { k: "ext", n: "Халхавчийн хажуу тийш сунгалт", u: "м", min: 0, max: 0.5, step: 0.05, v: 0.3 },
      { k: "F", n: "Босоо хавтасны гүн F", u: "м", min: 0, max: 1.0, step: 0.05, v: 0 },
      { k: "gl", n: "Шил (g-утга, EN 410)", opts: Object.entries(GL).map(([k, v]) => [k, `${v[0]} (g = ${v[1]})`]), v: "tri" },
      { k: "snow", n: "Өвөл цастай (11–3 сар ρ_газар = 0.6)", bool: true, v: true },
    ],
    actions: [{ k: "day", n: "Өдрийн явц (нар хөдлөх)", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "opt", n: "Халхавч тооцох (6/21 үд)", icon: "check" }, { k: "year", n: "Жилийн тооцоо", icon: "timer" }],
    chart: { x: "Сар (21-ний цэлмэг өдрөөр)", y: "Q, кВт·ц/сар", type: "both", xr: [1, 12], series: [{ n: "Халхавчгүй", c: "#f59e0b" }, { n: "Халхавчтай", c: "#2563eb" }] },
    cols: ["Огноо", "Нарны цаг", "β, °", "A, °", "θ, °", "Ω, °", "Нарлаг, %", "I, Вт/м²", "Q̇, Вт"],
    view: { pos: [-0.2, 6.9, 12.6], target: [0.1, 1.7, 0.4] },
    reset() {
      anim = false; devCh = false; X.act("day", { on: false }); X.plotClear(); X.clearRows(); X.result(null);
      const box = X.ui(`<div style="margin:6px 0 2px"><div style="font:700 12.5px Manrope,system-ui,sans-serif;color:#334155;margin:0 0 6px">Огтлол ба план — халхавчийн сүүдэр (одоогийн нарны байрлал)</div><canvas width="640" height="270" style="display:block;width:100%;height:auto;border-radius:12px;border:1px solid #e2e8f0;background:#fbfaf7"></canvas></div>`);
      secC = box.querySelector("canvas"); dG = dO = dM = dD = dS = true; update(true);
    },
    onParam(k) {
      if (k === "day") { dD = true; X.step(0); }
      else if (k === "time") X.step(0);
      else if (k === "ori") { dO = true; X.step(1); }
      else if (k === "ww" || k === "wh" || k === "sill") { dG = true; X.step(1); }
      else if (k === "P" || k === "gap" || k === "ext" || k === "F") { dG = true; devCh = true; }
      else if (k === "gl" || k === "snow") dM = true;
      dS = true;
    },
    onAction(k) {
      if (dG || dO || dM || dD || dS) update(true);
      if (k === "day") toggleDay();
      else if (k === "rec") rec();
      else if (k === "opt") opt();
      else if (k === "year") year();
    },
    tick(dt, t) {
      slowT += dt;
      if (anim) { const ss = Math.min(20, 12 + S.hd + 0.1), tn = Math.min(ss, p.time + dt * 1.2), sn = Math.round(tn * 4) / 4;
        if (sn !== lastSnap) { lastSnap = sn; X.setParam("time", tn); } else X.p.time = tn;
        dS = true; if (tn >= ss - 1e-6) { anim = false; X.act("day", { on: false }); X.step(2); X.note(`Өдөр дууслаа: нар ${hstr(12 - S.hd)}–${hstr(12 + S.hd)} (нарны цаг), өдрийн урт ${nf(2 * S.hd, 1)} ц`); } }
      if (dG || dO || dM || dD || dS) update(!anim);
      halo.scale.setScalar(1 + 0.07 * Math.sin(t * 3));
    },
    read: () => [["Огноо, нарны цаг", `${dstr(p.day)}, ${hstr(p.time)}`], ["Орон нутгийн цаг (UTC+8)", hstr(S.lst)], ["Нарны өндөр β", nf(S.beta, 1), "°"], ["Азимут A (хойдоос)", nf(S.az, 1), "°"],
      ["Тусгалын өнцөг θ", S.on ? nf(S.th, 1) : "≥ 90", "°"], ["Профилийн Ω / хэвтээ γ", S.on ? `${nf(S.om, 1)} / ${nf(S.ga, 1)}` : "—", S.on ? "°" : ""], ["Шилний нарлаг хэсэг", nf(S.fs * 100, 0), "%"],
      ["Цонхонд тусах I", grp(S.ir.it), "Вт/м²"], ["Нарны дулааны орлого Q̇", grp(S.Q), "Вт"], ["Өдрийн урт", nf(2 * S.hd, 1), "ц"],
      ["Жилд: халхавчгүй / халхавчтай", G.M0 ? `${grp(G.y0)} / ${grp(G.y1)}` : "—", "кВт·ц"], ["Зун −% / халаалтын улиралд хадгалах %", G.M0 ? `${nf(G.red, 0)} / ${nf(G.ret, 0)}` : "—", "%"]],
    busy: () => anim,
    snap: () => ({ an: anim ? 1 : 0 }),
    load(s) { anim = !!(s && s.an); X.act("day", { on: anim }); dG = dO = dM = dD = dS = true; },
  };
};


L.sim("bphys", (X, mode) => (BP[mode] || BP.day)(X));
})();
