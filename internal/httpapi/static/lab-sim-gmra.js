/* surgalt.mn — лабораторийн хөдөлгүүр «gmra»: геоморфологи — салхи, мөс, карст, таталцлын процесс (SGGeoKit дээр).
   aeolian — салхины хонгил: лог профиль (u*), Багнольд/Шао–Лүгийн босго хурд, чийгийн нөлөө, хавхаар элсний урсгал q (Багнольд, Уайт), дефляц,
             чулуун байн корраз (мөөг хад, ярданг) ба үл мэдэгдэх дээжийн ширхэгийг босгоор тодорхойлох.
   glacial — мөсөн голын элэгдэл: Гленийн хууль (деформац) + суурийн гулсалт, үрэлт/зулгаралт (Халлет), V → U хөндий (хэлбэрийн илтгэгч b), цирк, дүүжин хөндий.
   dune    — Вернерийн (1995) эсийн автомат: салхины горим, элсний нөөцөөр бархан, хөндлөн, урт, од манхан; манханы хурд c ∝ 1/H (Багнольд).
   karst   — terrain("karst") + полье, увал, понор, агуй, булаг: Уайтын тэгшитгэлээр уусалтын хурд, доолины хувьсал, хэлбэрийг морфометрээр таних.
   glform  — мөстлөгийн дараах гадарга: тэвш хөндий, цирк, хажуу/төгсгөлийн/ёроолын морен, друмлин, эскер, кам, урсгал тал — таних, A–B профиль, урсгалын чиглэл.
   mass    — массын шилжилт: тайван налуугийн өнцөг (элс асгах), налуу сувгаар нуралтын H/L (Хайм, Шейдеггер), хөрсний мөлхөлт (гадас, Юнгийн нүх). */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE; if (!KIT || !BIZ || !T) return;
const { clamp, lerp, nf, pack, seed0, esc, tx, mixc } = KIT, kplot = KIT.plot, { rx, hash } = BIZ;
const { terrain, grid, gstats, gclone, fill, d8, acc, profile, hillshade, lut, noise, diffuse, textFit } = GK;

/* ---------- нийтлэг ---------- */
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI, G0 = 9.81;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const r3 = (v) => Math.round(v * 1000) / 1000;
const rows = (v, n, len) => (Array.isArray(v) ? v.slice(-n) : []).filter((r) => Array.isArray(r) && r.length >= len);
// lsq — шулуун y = a + b·x → {a, b, r2, n} (n < 2 → null)
function lsq(P) {
  const n = P.length; if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (const [x, y] of P) { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
  const dx = n * sxx - sx * sx; if (Math.abs(dx) < 1e-12) return null; const b = (n * sxy - sx * sy) / dx, a = (sy - b * sx) / n, dy = n * syy - sy * sy;
  return { a, b, n, r2: dy > 1e-12 ? clamp((n * sxy - sx * sy) ** 2 / (dx * dy), 0, 1) : 1 };
}
// Uint8Array ↔ base64 (snap-д том массивыг багтаах)
const b64e = (u) => { let s = ""; for (let i = 0; i < u.length; i += 4096) s += String.fromCharCode.apply(null, u.subarray(i, i + 4096)); return btoa(s); };
function b64d(s, n) { if (typeof s !== "string" || s.length > n * 2 + 8) return null; try { const b = atob(s); if (b.length !== n) return null; const u = new Uint8Array(n);
  for (let i = 0; i < n; i++) u[i] = b.charCodeAt(i); return u; } catch { return null; } }
// самбарын жижиг тэмдэглэл (канвас)
const txt = (c, s, x, y, o = {}) => tx(c, s, x, y, Object.assign({ s: 22, c: "#0f172a" }, o));
const box = (c, x, y, w, h, bg = "#ffffff", ln = "#cbd5e1") => { c.fillStyle = bg; c.fillRect(x, y, w, h); c.strokeStyle = ln; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, w - 2, h - 2); };

const M = {};

/* ======================= aeolian — салхины хонгил ======================= */
M.aeolian = (X, K, B, G) => {
  const RA = 1.225, RS = 2650, SIG = (RS - RA) / RA, KAP = 0.4, ZR = 0.2, AN = 0.0123, GAM = 3e-4, NU = 1.5e-5, RHOB = 1600, LBED = 3, TF = 0.25;
  const DOPT = [["0.063", "0.063 мм — маш нарийн элс"], ["0.125", "0.125 мм — нарийн элс"], ["0.25", "0.25 мм — дунд элс"], ["0.5", "0.5 мм — бүдүүн элс"],
    ["1", "1 мм — маш бүдүүн элс"], ["2", "2 мм — жижиг хайрга"], ["x", "Үл мэдэгдэх дээж (X)"]], DK = DOPT.map((o) => o[0]);
  const ROCK = { sand: [1, "Элсэн чулуу (сул цементтэй)", "#b5713f", "#9c5f33"], lime: [0.4, "Шохойн чулуу", "#ddd5c1", "#c7bda5"], bas: [0.12, "Базальт", "#55606e", "#454f5c"] };
  const STN = ["Тайван", "Ширхэг доргино", "Сальтаци — үсэрч зөөгдөнө", "Сальтаци + суспенз (тоос хөөрнө)"];
  const NS = 14, SL = 0.02, RL = 0.40, RW = 0.16; // чулуун бай: 14 зүсмэл × 2 см, 40 × 16 см
  const SC = 2.5, EXV = 5, SLOW = 0.12, Y0 = 0.35, BH = 0.12, YB = Y0 + BH, TH = 1.45, ZC = 0.5, ZW = 1.5, X0 = -6.4, X1 = 5.4, BX0 = -4.6, BX1 = 2.7, RXc = -0.6, TXc = 3.3, PXc = 1.6;
  const st = { seed: seed0(), dx: 0.3, on: false, hrs: 0, ab: new Array(NS).fill(0), log: [], prof: null, pHrs: 0, nrec: 0 };
  const P = X.p; let ph = null, bedT = 0, ripT = 0, rockT = 0, defl = 0, trapM = 0, scrS = "";
  const dOf = () => (P.d === "x" ? st.dx : +P.d);
  function unk() { const R = rx(hash(st.seed, 7)); st.dx = r3(10 ** (Math.log10(0.15) + R() * (Math.log10(0.8) - Math.log10(0.15)))); }
  const ustT0 = (dm) => { const d = dm / 1000; return Math.sqrt(AN * (SIG * G0 * d + GAM / (RA * d))); };
  const bagT = (dm) => 0.1 * Math.sqrt(SIG * G0 * dm / 1000);
  function phys() {
    const dm = dOf(), d = dm / 1000, W = +P.w, U = st.on ? +P.u : 0, fw = W > 0.05 ? Math.max(1, 1.8 + 0.6 * Math.log10(W)) : 1, ustT = ustT0(dm) * fw;
    const z0 = d / 30, ust = U > 0 ? KAP * U / Math.log(ZR / z0) : 0, r = ust > 0 ? ustT / ust : 9;
    const qW = ust > ustT ? 2.61 * RA / G0 * ust ** 3 * (1 - r) * (1 + r) ** 2 : 0, qB = ust > ustT ? 1.8 * Math.sqrt(dm / 0.25) * RA / G0 * ust ** 3 : 0;
    const ws = SIG * G0 * d * d / (18 * NU + Math.sqrt(0.75 * SIG * G0 * d ** 3)), susp = ust > ustT && ust > ws;
    const nz = 1 + 0.06 * (2 * rx(hash(st.seed, Math.round(U * 100), Math.round(dm * 1000), Math.round(W * 10)))() - 1), qT = qW * nz * (susp ? 0.35 : 1);
    const state = ust > ustT ? (susp ? 3 : 2) : ust > 0.9 * ustT ? 1 : 0, zA = +P.za / 100, uz = ust > 0 ? ust / KAP * Math.log(zA / z0) : 0;
    return { dm, d, W, U, ust, ustT, z0, qW, qB, qT, ws, susp, state, uz, hs: 0.04 + 0.25 * ust, defl: qT / (RHOB * LBED) * 6e4 };
  }
  const eAt = (z) => { if (!ph || ph.state < 2) return 0; const h = ph.hs, f = (z / h) * Math.exp(1 - z / h); return ROCK[P.rock][0] * ph.qT * f * 60; }; // мм/цаг

  /* ---- 3D: хонгил, сэнс, элсний давхарга, чулуун бай, Пито хоолой, хавх ---- */
  const XM = (X0 + X1) / 2, LT = X1 - X0;
  X.add(K.sculpt("gmra-tun", (s) => {
    s.box(LT + 2.6, 0.06, ZW + 0.6, XM - 0.5, 0, ZC, "#475569");
    for (const x of [X0 - 1.2, X0 + 2.5, X1 - 2.5, X1 + 0.6]) for (const z of [-1, 1]) s.box(0.12, Y0 - 0.06, 0.12, x, 0.06, ZC + z * (ZW / 2 + 0.15), "#64748b");
    s.box(LT, 0.06, ZW + 0.3, XM, Y0 - 0.06, ZC, "#94a3b8"); s.box(LT, TH, 0.05, XM, Y0, ZC - ZW / 2 - 0.025, "#1e293b");
    for (const x of [X0, X0 + LT / 3, X0 + 2 * LT / 3, X1]) { s.box(0.07, TH, 0.07, x, Y0, ZC + ZW / 2 + 0.03, "#cbd5e1", { m: 1 }); s.box(0.07, 0.07, ZW + 0.1, x, Y0 + TH, ZC, "#cbd5e1", { m: 1 }); }
    s.box(LT, 0.05, 0.06, XM, Y0 + TH, ZC + ZW / 2 + 0.03, "#cbd5e1", { m: 1 });
    s.cyl(1.05, 1.05, 0.9, X0 - 0.05, Y0 + TH / 2, ZC, "#334155", { rz: Math.PI / 2, seg: 32 }); s.cyl(0.35, 0.45, 0.5, X0 - 0.95, Y0 + TH / 2, ZC, "#1f2937", { rz: Math.PI / 2 });
    for (let k = 0; k <= 8; k++) { s.box(0.18, TH, 0.012, X0 + 0.15, Y0, ZC - ZW / 2 + ZW * k / 8, "#64748b"); s.box(0.18, 0.012, ZW, X0 + 0.15, Y0 + TH * k / 8, ZC, "#64748b"); }
    s.box(BX1 - BX0, BH, ZW - 0.02, (BX0 + BX1) / 2, Y0, ZC, "#c9a96f"); s.box(X1 - BX1, BH - 0.01, ZW - 0.02, (BX1 + X1) / 2, Y0, ZC, "#9ca3af");
    s.box(0.42, Y0 - 0.06, ZW * 0.7, TXc, 0.06, ZC, "#1e293b"); s.box(0.5, 0.02, ZW * 0.75, TXc, YB - 0.01, ZC, "#0f172a");
  }));
  const glF = X.box(LT, TH, 0.03, X.glass()); X.add(glF, XM, Y0, ZC + ZW / 2 + 0.03); const glT = X.box(LT, 0.03, ZW, X.glass()); X.add(glT, XM, Y0 + TH, ZC);
  const fan = new T.Group(); fan.add(K.sculpt("gmra-fan", (s) => { s.sph(0.16, 0, 0, 0, "#475569"); for (let k = 0; k < 6; k++) s.box(0.04, 0.84, 0.22, 0, 0, 0, "#cbd5e1", { rx: k * TAU / 6, m: 1 }); }));
  X.add(fan, X0 - 0.3, Y0 + TH / 2, ZC); X.tag(fan, "Сэнс — салхины хурдыг тохируулна");
  const trapF = X.box(0.34, 1, ZW * 0.6, "#d6b47c"); X.add(trapF, TXc, 0.07, ZC); trapF.scale.y = 0.001;
  const bed = K.field(74, 12, BX1 - BX0, ZW - 0.04); X.add(bed.mesh, (BX0 + BX1) / 2, 0, ZC); X.tag(bed.mesh, "Элсний давхарга — ширхэгийн хэмжээ, чийгийг сонгоно");
  const rock = K.inst(K.geo("gmra-cyl", () => new T.CylinderGeometry(1, 1, 1, 28).translate(0, 0.5, 0)), NS, { r: 0.92 });
  X.tag(rock.mesh, "Чулуун бай (ярданг загвар) — корраз хэмжинэ");
  const probe = new T.Group(); probe.add(K.sculpt("gmra-pito", (s) => { s.cyl(0.02, 0.02, 1.5, 0, 0, 0, "#e2e8f0", { m: 1 }); s.cyl(0.024, 0.024, 0.3, 0, 0, 0, "#f8fafc", { rz: Math.PI / 2, m: 1 });
    s.sph(0.03, -0.3, 0, 0, "#f59e0b"); }));
  X.add(probe, PXc, YB, ZC); X.tag(probe, "Пито хоолой — салхины хурдыг z өндөрт хэмжинэ");
  const dev = X.device({ w: 2.3, h: 1.5, d: 0.6, color: "#e2e8f0", screen: { w: 2.0, h: 0.95, y: 0.92, px: 400, bg: "#0b1220", fg: "#7dffb2" }, label: "Анемометр" });
  X.add(dev.g, -6.4, 0, 2.3); dev.g.rotation.y = 0.3;
  const bd = G.board(1024, 640, { w: 7.4, at: [0.2, 1.75, -1.9], tilt: -0.22, title: "Босго хурд ба корразын профиль" });
  for (const x of [-3.1, 3.5]) { const r = K.rod(0.06, "#57534e"); K.root.add(r); K.seg(r, [x, 0, -2.0], [x, 1.85, -2.0]); }
  const lb = [K.label("Сэнс", [X0 - 0.5, Y0 + TH + 0.35, ZC]), K.label("Чулуун бай", [RXc, YB + 1.05, ZC], { wide: true }), K.label("Хавх", [TXc, Y0 + TH + 0.3, ZC]),
    K.label("Пито хоолой", [PXc, Y0 + TH + 0.65, ZC], { wide: true })];
  const NP = G.low ? 260 : 640, PS = G.parts(NP, { size: G.low ? 0.12 : 0.09, color: "#f6dca6" }), VR = KIT.rng(4242);
  const px = new Float32Array(NP), py = new Float32Array(NP), pz = new Float32Array(NP), vx = new Float32Array(NP), vy = new Float32Array(NP), pm = new Int8Array(NP);
  let spAcc = 0, nAct = 0;
  const half = (i) => { const e = st.ab[i]; return [Math.max(0.05, RL - 1.1 * e / 1000) / 2, Math.max(0.02, RW - 0.9 * e / 1000) / 2, 0.45 * e / 1000]; };
  function rockSet() {
    const R = ROCK[P.rock]; for (let i = 0; i < NS; i++) { const [a, b, sh] = half(i); rock.set(i, RXc + sh * SC, YB + i * SL * SC, ZC, a * SC, SL * SC * 0.98, b * SC); rock.color(i, i % 2 ? R[2] : R[3]); }
  }
  function bedSet() {
    const amp = ph && ph.state >= 2 ? 0.011 : 0.006, lam = 0.32, dv = 0.05 * (1 - Math.exp(-defl / 30));
    bed.set((i, j) => { const x = BX0 + (BX1 - BX0) * i / 73, u = i / 73, r = Math.sin(TAU * (x - ripT) / lam + 0.6 * Math.sin(j * 0.9)), dz = dv * (1 - sstep(0, 0.4, u));
      return [YB + amp * r - dz, r > 0.55 ? "#efd8a6" : r > -0.2 ? "#e0c288" : "#cfae74"]; });
  }
  const uS = (y) => { const z = Math.max(ph.z0 * 3, (y - YB) / (SC * EXV)); return Math.max(0, ph.ust / KAP * Math.log(z / ph.z0)) * SC * SLOW; };
  function parts(dt) {
    if (!ph || !st.on || ph.state < 1) { if (nAct) { for (let i = 0; i < NP; i++) { pm[i] = 0; PS.hide(i); } nAct = 0; PS.flush(); } return; }
    const gS = G0 * SC * EXV * SLOW * SLOW, v0 = ph.ust * 2.2 * SC * EXV * SLOW, rate = ph.state === 1 ? 4 : NP * 0.9 * clamp(ph.qT / 0.025, 0.12, 1.3);
    spAcc += rate * dt;
    for (let i = 0; i < NP && spAcc >= 1; i++) { if (pm[i]) continue; spAcc -= 1; px[i] = BX0 + 0.1 + VR() * (BX1 - BX0 - 0.5); pz[i] = ZC + (VR() - 0.5) * (ZW - 0.2); py[i] = YB + 0.004;
      const r = VR(); pm[i] = ph.state === 1 ? 3 : ph.susp && r < 0.45 ? 2 : r < 0.25 ? 3 : 1; vx[i] = uS(YB + 0.03) * 0.3; vy[i] = pm[i] === 1 ? (0.5 + 0.7 * VR()) * v0 : pm[i] === 2 ? 0.4 * v0 : 0; }
    spAcc = Math.min(spAcc, 4); nAct = 0;
    for (let i = 0; i < NP; i++) {
      const m = pm[i]; if (!m) continue;
      if (m === 1) { vy[i] -= gS * dt; vx[i] += (uS(py[i]) - vx[i]) * 2.5 * dt; }
      else if (m === 2) { vy[i] += (VR() - 0.5) * 6 * dt * v0; vy[i] *= 0.98; vx[i] = uS(py[i]); }
      else { vx[i] = (ph.state === 1 ? 0.15 : 1) * uS(YB + 0.03) * 0.12 * (0.5 + VR()); vy[i] = 0; if (VR() < 0.6 * dt) { pm[i] = 0; PS.hide(i); continue; } }
      px[i] += vx[i] * dt; py[i] += vy[i] * dt;
      if (m === 3) py[i] = YB + 0.012;
      if (m === 2) py[i] = clamp(py[i], YB + 0.02, Y0 + TH - 0.06);
      if (m === 1 && py[i] <= YB && vy[i] < 0) { if (px[i] < BX1 && VR() > 0.62) { pm[i] = 0; PS.hide(i); continue; } py[i] = YB; vy[i] = (0.35 + 0.5 * VR()) * v0; vx[i] *= 0.65; }
      const k = Math.floor((py[i] - YB) / (SL * SC));
      if (k >= 0 && k < NS) { const [a, b, sh] = half(k), fx = RXc + (sh - a) * SC; if (Math.abs(pz[i] - ZC) < b * SC && px[i] > fx - 0.03 && px[i] < fx + 0.12) { px[i] = fx - 0.035; vx[i] = -0.35 * Math.abs(vx[i]); } }
      if (px[i] > TXc - 0.2 && py[i] < YB + 0.12 && m !== 2) { pm[i] = 0; PS.hide(i); continue; }
      if (px[i] > X1 - 0.1) { pm[i] = 0; PS.hide(i); continue; }
      PS.set(i, px[i], py[i], pz[i]); nAct++;
    }
    PS.flush();
  }
  function screen() {
    const s = st.on ? `U = ${nf(ph.U, 2)} м/с|u(${nf(+P.za, 0)} см) = ${nf(ph.uz, 2)} м/с|u* = ${nf(ph.ust, 3)} м/с` : "ХОНГИЛ УНТАРСАН|—|—";
    if (s !== scrS) { scrS = s; dev.scr.set(s.split("|")); }
  }
  function update() { ph = phys(); probe.position.y = YB + 0.02 + (+P.za - 1) / 39 * 1.15; screen(); bedSet(); }
  /* ---- шинжилгээ: бүртгэлээс босго олох ---- */
  function brackets() {
    const g = {}; for (const r of st.log) (g[r[0] + "|" + r[1]] ||= []).push(r); const out = [];
    for (const [k, L0] of Object.entries(g)) { const s = L0.slice().sort((a, b) => a[2] - b[2]);
      for (let i = 1; i < s.length; i++) if (s[i - 1][4] < 2 && s[i][4] >= 2 && s[i][2] - s[i - 1][2] <= 0.5 + 1e-9) { const [dk, w] = k.split("|"); out.push({ dk, w: +w, ut: (s[i - 1][3] + s[i][3]) / 2 }); break; } }
    return out;
  }
  function board() {
    const c = bd.ctx, W = bd.cw, H = bd.ch; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    box(c, 8, 8, 600, H - 16); box(c, 616, 8, W - 624, H - 16);
    txt(c, "Босго хурд u*t — ширхэг d", 24, 36, { s: 30, w: 800, c: "#1e3a8a", max: 570 });
    const dd = []; for (let q = 0; q <= 40; q++) dd.push(0.05 * (60 ** (q / 40)));
    const BR = brackets().filter((b) => b.w === 0), pts = BR.map((b) => [b.dk === "x" ? st.dx : +b.dk, b.ut]);
    kplot(c, 12, 56, 590, H - 70, [{ pts: dd.map((d) => [d, bagT(d)]), c: "#64748b", w: 3, dash: [10, 8], n: "Багнольд, A = 0.1" }, { pts: dd.map((d) => [d, ustT0(d)]), c: "#2563eb", w: 3.5, n: "Шао–Лү (2000)" },
      { pts, c: "#dc2626", line: false, dots: 11, n: "Таны хэмжсэн босго" }], { logx: true, xr: [0.05, 3], yr: [0, 0.9], xl: "d, мм (лог)", yl: "u*t, м/с", s: 25 });
    txt(c, "Корразын профиль", 632, 36, { s: 30, w: 800, c: "#1e3a8a", max: W - 650 });
    const pr = st.prof;
    if (!pr) { txt(c, "«Профиль хэмжих»", 632 + (W - 640) / 2, H / 2, { s: 26, c: "#64748b", a: "center", max: W - 660 }); }
    else { const mx = Math.max(...pr, 0.01), k = pr.indexOf(mx);
      kplot(c, 620, 56, W - 632, H - 120, [{ pts: pr.map((e, i) => [e, (i + 0.5) * SL * 100]), c: "#b45309", w: 4, dots: 6 }], { xr: [0, mx * 1.15], yr: [0, NS * SL * 100], xl: "элэгдэл, мм", yl: "өндөр, см", s: 22,
        legend: false });
      txt(c, `max ${nf((k + 0.5) * SL * 100, 0)} см · ${nf(st.pHrs, 1)} цаг`, 632, H - 36, { s: 24, w: 800, c: "#7c2d12", max: W - 650 }); }
    bd.dirty();
  }
  function chart() {
    const dk = P.d, w = +P.w, me = st.log.filter((r) => r[0] === dk && r[1] === w && r[4] >= 2).map((r) => [r[3], r[5]]).sort((a, b) => a[0] - b[0]);
    X.plotSet(0, me); const c1 = [], c2 = [];
    if (dk !== "x") { const t = ustT0(+dk) * (w > 0.05 ? Math.max(1, 1.8 + 0.6 * Math.log10(w)) : 1);
      for (let q = 0; q <= 14; q++) { const u = t * (1 + q * 0.08), r = t / u; c1.push([u, 1000 * 2.61 * RA / G0 * u ** 3 * (1 - r) * (1 + r) ** 2]);
        c2.push([u, 1000 * 1.8 * Math.sqrt(+dk / 0.25) * RA / G0 * u ** 3]); } }
    X.plotSet(1, c1); X.plotSet(2, c2);
  }
  function score() {
    const BR = brackets(), dry = new Set(BR.filter((b) => b.w === 0 && b.dk !== "x").map((b) => b.dk)), c1 = dry.size >= 3;
    const As = BR.filter((b) => b.w === 0 && b.dk !== "x").map((b) => b.ut / Math.sqrt(SIG * G0 * (+b.dk) / 1000)), Am = As.length ? As.reduce((a, b) => a + b, 0) / As.length : NaN;
    const by = {}; for (const r of st.log) if (r[4] >= 2 && r[5] > 0 && r[0] !== "x") (by[r[0] + "|" + r[1]] ||= new Map()).set(r[2], [Math.log(r[3]), Math.log(r[5])]);
    let best = null; for (const m of Object.values(by)) if (m.size >= 4) { const f = lsq([...m.values()]); if (f && (!best || m.size > best.n)) best = f; }
    const c2 = !!best, wet = BR.filter((b) => b.w >= 1), c3 = wet.some((b) => BR.some((q) => q.dk === b.dk && q.w === 0 && b.ut > q.ut));
    const pr = st.prof, c4 = !!pr && st.pHrs >= 10, kx = pr ? pr.indexOf(Math.max(...pr)) : -1;
    const ux = BR.find((b) => b.dk === "x" && b.w === 0), dEst = ux ? (ux.ut / 0.1) ** 2 / (SIG * G0) * 1000 : NaN, c5 = !!ux && Math.abs(dEst / st.dx - 1) <= 0.35;
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Хуурай элсний босгыг ${dry.size} ширхэгт тогтоосон (≥ 3, 25)` + (As.length ? ` — дундаж A = ${nf(Am, 3)} (Багнольд: ≈ 0.1; нарийн ширхэгт A өснө)` : "") +
      `<br>${ok(c2)} Босгоос дээш ≥ 4 хурдаар q хэмжсэн (20)` + (best ? ` — q ∝ u*<sup>${nf(best.b, 2)}</sup>, R² = ${nf(best.r2, 3)} (онол: u*³, босгын ойролцоо илүү эгц)` : "") +
      `<br>${ok(c3)} Чийгийн нөлөөг (W ≥ 1 %) ижил элсэнд харьцуулсан (15)<br>${ok(c4)} Корразын профилийг ≥ 10 цаг үлээсний дараа хэмжсэн (20)` +
      (pr ? ` — хамгийн их элэгдэл ${nf((kx + 0.5) * SL * 100, 0)} см өндөрт (загвар: ≈ ${nf((ph?.hs ?? 0.1) * 100, 0)} см; байгальд 10–30 см — мөөг хад, ярданг)` : "") +
      `<br>${ok(c5)} Үл мэдэгдэх дээж: ` + (ux ? `u*t ≈ ${nf(ux.ut, 3)} м/с → d ≈ ${nf(dEst, 2)} мм (бодит ${nf(st.dx, 2)} мм, ±35 %) (20)` : "босгыг тогтоогоогүй (20)"));
    X.step(5);
  }
  const ready = () => { update(); rockSet(); board(); chart(); };
  return {
    title: "Салхины хонгил: босго хурд, элсний урсгал, дефляц ба корраз",
    goal: "Салхины хонгилд <b>логарифм профилоор</b> үрэлтийн хурд u*-г тодорхойлж, ширхэг хөдөлж эхлэх <b>босго хурд</b>-ыг (Багнольд) ширхэгийн хэмжээ, чийгээс хамааруулан хэмжих; " +
      "хавхаар <b>элсний урсгал q</b>-г u*-тай харьцуулах; дефляцын хурд, чулуун байн <b>корразын профиль</b>-ыг (мөөг хад, ярданг) хэмжих; үл мэдэгдэх дээжийн ширхэгийг босгоор олох.",
    kit: ["Хаалттай урсгалын салхины хонгил (сэнс, урсгал шулуутгагч)", "Элсний давхарга (0.063–2 мм, чийг 0–5 %)", "Пито хоолой ба анемометр (z = 1–40 см)", "Багнольдын элсний хавх (10 см)",
      "Чулуун бай — элсэн чулуу, шохойн чулуу, базальт", "Самбар: босгын график, корразын профиль"],
    theory: "<b>Лог профиль:</b> u(z) = (u*/κ)·ln(z/z<sub>0</sub>), κ = 0.4, z<sub>0</sub> ≈ d/30 (Никурадзе). Хоёр өндрөөс u* = κ(u<sub>2</sub> − u<sub>1</sub>)/ln(z<sub>2</sub>/z<sub>1</sub>).<br>" +
      "<b>Багнольдын босго (1941):</b> u*<sub>t</sub> = A·√(σ·g·d), σ = (ρ<sub>s</sub> − ρ<sub>a</sub>)/ρ<sub>a</sub>, A ≈ 0.1 (d > 0.1 мм). Нарийн ширхэгт наалдалт нөлөөлж босго дахин өснө — Шао–Лү (2000): " +
      "u*<sub>t</sub> = √(0.0123·(σ g d + γ/(ρ<sub>a</sub> d))), γ = 3·10<sup>−4</sup> кг/с². <b>Чийг</b> (Белли, 1964): u*<sub>tW</sub> = u*<sub>t</sub>·(1.8 + 0.6·lg W).<br>" +
      "<b>Элсний урсгал:</b> Багнольд q = C·√(d/D)·(ρ<sub>a</sub>/g)·u*³ (C = 1.8, D = 0.25 мм); Уайт (1979) q = 2.61·(ρ<sub>a</sub>/g)·u*³(1 − u*<sub>t</sub>/u*)(1 + u*<sub>t</sub>/u*)². Хавхаар q = m/(b·t).<br>" +
      "<b>Шилжих хэлбэр:</b> мөлхөлт (~25 %), сальтаци (үсрэлт), суспенз (u* > унах хурд w<sub>s</sub>). <b>Дефляц</b> — сул ширхэг хийсч гадарга намдана (хотгор, хайргат хучлага). " +
      "<b>Корраз</b> — хийссэн элс чулууг зүлгэнэ; элэгдэл сальтацын давхаргын доод хэсэгт хамгийн их тул мөөг хад, салхины дагуу сунасан <b>ярданг</b> үүснэ. " +
      "Чулууны элэгдэх коэффициент, корразын өндрийн загвар, хавхын шуугиан (±6 %) — сургалтын утга.",
    safety: "Сэнс ажиллаж байхад хонгилын тор, шилийг бүү нээ; нарийн элс, тоосноос хамгаалах шил, амны хаалт (FFP2) зүү; хөдөлгүүрийг газардуулж, элсийг хуурай орчинд хадгал. " +
      "Хээрт: шороон шуурганд жолоодохгүй, ярданг, хадан ирмэгийн дор бүү хоргодо; ус, малгай, нарны шил авч яв.",
    steps: ["Ширхэгийг сонгож хонгилыг асаагаад U-г аажмаар нэмж, хөдлөхийн өмнөх ба дараах хурдыг «Хэмжилт бүртгэх» (≤ 0.5 м/с алхмаар).",
      "3 ба түүнээс олон ширхэгт босгыг давтан, самбарын графикт Багнольдын муруйтай харьцуулна.",
      "Босгоос дээш ≥ 4 хурдад хавхаар q-г хэмжиж, графикт Уайт, Багнольдын томьёотой харьцуулна.", "Ижил элсэнд чийгийг 1–3 % болгож босгыг дахин хэмжинэ.",
      "Чулуун байг ≥ 10 цаг үлээж «Профиль хэмжих» — хамгийн их элэгдлийн өндрийг олно.", "Үл мэдэгдэх дээжийн босгоор ширхэгийг тооцоод «Дүгнэлт»."],
    params: [
      { k: "d", n: "Элсний ширхэг", opts: DOPT, v: "0.25" },
      { k: "u", n: "Салхины хурд U (20 см өндөрт)", u: "м/с", min: 0, max: 18, step: 0.25, v: 5 },
      { k: "w", n: "Элсний чийг W", u: "%", min: 0, max: 5, step: 0.5, v: 0 },
      { k: "za", n: "Пито хоолойн өндөр z", u: "см", min: 1, max: 40, step: 1, v: 10 },
      { k: "rock", n: "Чулуун бай", opts: Object.entries(ROCK).map(([k, v]) => [k, v[1]]), v: "sand" },
    ],
    actions: [{ k: "run", n: "Хонгил асаах", icon: "play", pri: true }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "prof", n: "Профиль хэмжих", icon: "search" },
      { k: "new", n: "Шинэ дээж", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "u*, м/с", y: "q, г/(м·с)", type: "both", series: [{ n: "Хэмжсэн q", c: "#dc2626" }, { n: "Уайт (1979)", c: "#2563eb" }, { n: "Багнольд (1941)", c: "#64748b" }] },
    cols: ["Ширхэг", "W, %", "U, м/с", "u(z), м/с", "u*, м/с", "Төлөв", "q, г/(м·с)", "Дефляц, мм/мин"],
    view: K.view({ w: 15.2, h: 7.4, target: [-0.6, 2.3, 0], dir: [0, 0.55, 1] }),
    reset() { st.seed = seed0(); unk(); st.on = false; st.hrs = 0; st.ab.fill(0); st.log = []; st.prof = null; st.pHrs = 0; st.nrec = 0; defl = 0; trapM = 0; trapF.scale.y = 0.001;
      X.act("run", { n: "Хонгил асаах", icon: "play", on: false }); X.clearRows(); X.result(null); ready(); },
    onParam(k) {
      update(); if (k === "rock") rockSet(); if (k === "d" || k === "w") chart();
      if (k === "u") X.step(0); else if (k === "w") X.step(3); else if (k === "d" && P.d !== "x") X.step(1);
    },
    onAction(k) {
      if (k === "run") { st.on = !st.on; X.act("run", { n: st.on ? "Хонгил унтраах" : "Хонгил асаах", icon: st.on ? "pause" : "play", on: st.on }); update(); X.step(0); }
      else if (k === "rec") {
        if (!st.on) { X.note("Эхлээд хонгилыг асаана уу", true); return; }
        const p = ph, q = p.qT * 1000; trapM = p.qT * 0.1 * 60; trapF.scale.y = Math.max(0.001, Math.min(0.26, trapM * 0.9));
        X.row([P.d === "x" ? "X" : nf(p.dm, 3) + " мм", nf(p.W, 1), nf(p.U, 2), nf(p.uz, 2), nf(p.ust, 3), STN[p.state], nf(q, 2), nf(p.defl, 3)]);
        st.log.push([P.d, p.W, p.U, r3(p.ust), p.state, Math.round(q * 100) / 100]); if (st.log.length > 80) st.log.shift(); st.nrec++;
        X.note(`Бүртгэв: U = ${nf(p.U, 2)} м/с — ${STN[p.state]}, хавх 60 с: ${nf(trapM * 1000, 0)} г`); chart(); board();
        if (p.state >= 2 && st.log.filter((r) => r[4] >= 2 && r[0] === P.d).length >= 4) X.step(2); if (P.d === "x") X.step(5);
      }
      else if (k === "prof") { if (st.hrs < 0.5) { X.note("Чулуун байг эхлээд үлээнэ үү (хонгил асаах, босгоос дээш хурд)", true); return; }
        st.prof = st.ab.map((e) => Math.round(e * 100) / 100); st.pHrs = Math.round(st.hrs * 100) / 100; board(); X.step(4); X.note(`Корразын профиль: ${nf(st.hrs, 1)} цаг үлээсний дараа`); }
      else if (k === "new") { st.seed = seed0(); unk(); st.ab.fill(0); st.hrs = 0; defl = 0; st.prof = null; ready(); X.note("Шинэ үл мэдэгдэх дээж ба чулуун бай бэлтгэв"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!ph) return; fan.rotation.x -= dt * (st.on ? +P.u * 1.4 : 0);
      if (st.on) { st.hrs += dt * TF; if (ph.state >= 2) { for (let i = 0; i < NS; i++) st.ab[i] = Math.min(150, st.ab[i] + eAt((i + 0.5) * SL) * dt * TF); defl += ph.defl * 60 * dt * TF;
        ripT += dt * 0.04 * clamp(ph.qT / 0.02, 0.1, 2); }
        if ((rockT += dt) > 0.12) { rockT = 0; rockSet(); } if (ph.state >= 2 && (bedT += dt) > 0.12) { bedT = 0; bedSet(); } }
      parts(dt);
    },
    read: () => [["Салхи U (20 см)", nf(ph?.U, 2), "м/с"], [`u(z = ${nf(+P.za, 0)} см)`, nf(ph?.uz, 2), "м/с"], ["Үрэлтийн хурд u*", nf(ph?.ust, 3), "м/с"], ["Ширхэгийн хөдөлгөөн", STN[ph?.state ?? 0]],
      ["Элсний урсгал q (хавх)", nf((ph?.qT ?? 0) * 1000, 2), "г/(м·с)"], ["Дефляц", nf(ph?.defl, 3), "мм/мин"], ["Үлээсэн хугацаа", nf(st.hrs, 1), "цаг"],
      ["Корраз (хамгийн их)", nf(Math.max(...st.ab), 1), "мм"]],
    busy: () => st.on,
    snap: () => pack({ seed: st.seed, on: st.on ? 1 : 0, hrs: st.hrs, ab: st.ab.map((e) => Math.round(e * 100) / 100), log: st.log, prof: st.prof, pHrs: st.pHrs, nrec: st.nrec, defl }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) { st.seed = s.seed; unk(); }
      st.on = !!s.on; st.hrs = num(s.hrs, 0, 1e6, 0); st.ab = Array.from({ length: NS }, (_, i) => num(Array.isArray(s.ab) ? s.ab[i] : 0, 0, 150, 0));
      st.log = rows(s.log, 80, 6).map((r) => [oneOf(r[0], DK, "0.25"), num(r[1], 0, 5, 0), num(r[2], 0, 18, 0), num(r[3], 0, 5, 0), Math.round(num(r[4], 0, 3, 0)), num(r[5], 0, 1e5, 0)]);
      st.prof = Array.isArray(s.prof) ? Array.from({ length: NS }, (_, i) => num(s.prof[i], 0, 150, 0)) : null; st.pHrs = num(s.pHrs, 0, 1e6, 0); st.nrec = Math.round(num(s.nrec, 0, 1e6, 0));
      defl = num(s.defl, 0, 1e7, 0); X.act("run", { n: st.on ? "Хонгил унтраах" : "Хонгил асаах", icon: st.on ? "pause" : "play", on: st.on }); ready();
    },
    dispose() { lb.forEach((l) => l.show(false)); },
  };
};

/* ======================= dune — элсэн манханы хувьсал, шилжилт ======================= */
// Вернерийн (1995) автомат: элсний «хавтан» (slab) салхины дагуу L нүд үсэрнэ; сүүдрийн бүс (15°)-д заавал тунана; тайван налуу (33°)-гаас эгц бол нурна.
// S — сүүдрийн гадарга: S = max(h, S(салхины эсрэг хөрш) − tan15°·Δ) — өөрчлөгдсөн нүднээс салхины дагуу л шинэчилнэ. 16 чиглэл (22.5°).
M.dune = (X, K, B, G) => {
  const NW = G.low ? 72 : 96, NH = G.low ? 48 : 64, N = NW * NH, CELL = 288 / NW, HS = 0.65 * CELL, LH = 5, PS = 0.6, PB = 0.4, TS0 = 0.41, MD = 1, H0 = 1.5, RHO = 1650;
  const ST16 = [[1, 0], [2, 1], [1, 1], [1, 2], [0, 1], [-1, 2], [-1, 1], [-2, 1], [-1, 0], [-2, -1], [-1, -1], [-1, -2], [0, -1], [1, -2], [1, -1], [2, -1]];
  const D16 = ST16.map(([a, b], q) => [a, b, Math.hypot(a, b), Math.round(LH * Math.cos(q * Math.PI / 8)), Math.round(LH * Math.sin(q * Math.PI / 8))]);
  const RG = { uni: [[0, 1]], bi: [[-3, 1], [3, 1]], multi: [[0, 1], [4, 0.8], [9, 0.7], [13, 0.6]] }, RGN = { uni: "Нэг чиглэлтэй", bi: "Хоёр чиглэлтэй (135°)", multi: "Олон чиглэлтэй (4)" };
  const SUP = { low: [0.35, "Бага (≈ 0.7 м)"], mid: [1.0, "Дунд (≈ 2 м)"], high: [2.0, "Их (≈ 4 м)"] }, TYP = { barchan: "Бархан", trans: "Хөндлөн манхан", linear: "Урт (сеиф) манхан",
    star: "Од хэлбэрийн манхан", sheet: "Элсэн бүрхүүл (манхангүй)" }, TK = Object.keys(TYP);
  const DIRS = [[270, "Баруунаас"], [315, "Баруун хойноос"], [0, "Хойноос"], [45, "Зүүн хойноос"], [90, "Зүүнээс"], [135, "Зүүн өмнөөс"], [180, "Өмнөөс"], [225, "Баруун өмнөөс"]];
  const P = X.p, h = new Uint8Array(N), S = new Float32Array(N), sub = new Float32Array(N), B0 = new Float32Array(N), zg = grid(NW, NH, 0, CELL), AT = [0.6, 0, 0.1];
  const st = { seed: seed0(), run: false, mode: "ca", sw: 0, yr: 0, seg: 0, segE: 0, bar: [], m0: null, sp: [], ids: [], nid: 0 };
  let R = rx(st.seed), wd = 0, ts = TS0, T3 = null, dirty = true, drT = 1, lastQ = 0, nd = 0, sv = { mx: 0, mean: 0, cov: 0 };
  const wrap = (i, j) => ((j % NH + NH) % NH) * NW + ((i % NW + NW) % NW);
  const qOf = (az) => (Math.round((az + 90) / 22.5) % 16 + 16) % 16, baseQ = () => qOf(+P.dir);
  const Qm = () => 0.4 * +P.dp, DT = () => 0.34 * 400 / +P.dp; // Q м²/жил, нэг «эргэлт» (sweep) = DT жил (сургалтын масштаб)
  const exp = () => (P.reg === "uni" ? (P.sup === "low" ? "barchan" : "trans") : P.sup === "low" ? "sheet" : P.reg === "bi" ? "linear" : "star");
  function rdp() { let x = 0, y = 0, s = 0; for (const [o, w] of RG[P.reg]) { const a = (o * 22.5) * D2R; x += w * Math.cos(a); y += w * Math.sin(a); s += w; } return Math.hypot(x, y) / s; }
  /* ---- Вернерийн автомат ---- */
  const up = (k) => wrap(k % NW - D16[wd][0], ((k / NW) | 0) - D16[wd][1]), dn = (k) => wrap(k % NW + D16[wd][0], ((k / NW) | 0) + D16[wd][1]);
  function setWind(q) { wd = q; ts = TS0 * D16[q][2]; for (let k = 0; k < N; k++) S[k] = h[k];
    for (let p = 0; p < 48; p++) { let ch = 0; for (let k = 0; k < N; k++) { const v = Math.fround(Math.max(h[k], S[up(k)] - ts)); if (v !== S[k]) { S[k] = v; ch++; } } if (!ch) break; } }
  function prop(k) { for (let g = 0; g < 300; g++) { const v = Math.fround(Math.max(h[k], S[up(k)] - ts)); if (g && v === S[k]) return; S[k] = v; k = dn(k); } }
  const shad = (k) => S[up(k)] - ts > h[k] + 1e-6;
  const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  function aval(k, dir) { // dir = 1: нүднээс доош нурна (тунасны дараа), −1: хөршөөс нүд рүү (элэгдсэний дараа)
    for (let g = 0; g < 60; g++) { const i = k % NW, j = (k / NW) | 0; let b = -1, bd = MD;
      for (let n = 0; n < 8; n++) { const d = dir * (h[k] - h[wrap(i + NB[n][0], j + NB[n][1])]); if (d > bd) { bd = d; b = n; } } if (b < 0) return;
      const m = wrap(i + NB[b][0], j + NB[b][1]); if (dir > 0) { h[k]--; h[m]++; } else { h[m]--; h[k]++; } prop(k); prop(m); k = m; }
  }
  function event() {
    const k = (R() * N) | 0; if (!h[k] || shad(k)) return; h[k]--; prop(k); aval(k, -1); let i = k % NW, j = (k / NW) | 0; const hx = D16[wd][3], hy = D16[wd][4];
    for (let hop = 0; hop < 60; hop++) { i += hx; j += hy; const q = wrap(i, j); if (shad(q) || R() < (h[q] ? PS : PB)) { h[q] = Math.min(250, h[q] + 1); prop(q); aval(q, 1); return; } }
    const q = wrap(i, j); h[q] = Math.min(250, h[q] + 1); prop(q);
  }
  function segWind() { const r = RG[P.reg], s = r[st.seg % r.length], tot = r.reduce((a, b) => a + b[1], 0); const q = (baseQ() + s[0] + 16) % 16; if (q !== wd) setWind(q);
    return Math.round(N / 4 * s[1] * r.length / tot); }
  function caRun(nE) { let need = segWind(); for (let e = 0; e < nE; e++) { event(); if (++st.segE >= need) { st.segE = 0; st.seg++; need = segWind(); } } st.sw += nE / N; st.yr += nE / N * DT(); }
  /* ---- барханы талбай (бага нөөц, нэг чиглэл): c = Q/(H + H0), гүйцэж нийлнэ ---- */
  function cres(u, v, H) { const Wh = 5 * H + 6, a = Math.abs(v) / Wh; if (a >= 1) return 0; const zc = H * (1 - a * a) ** 0.8, uu = u - (4 * H + 4) * a * a; // эвэр салхины дагуу
    if (uu <= 0) { const t = 1 + uu / ((6 * H + 8) * (1 - 0.4 * a * a)); return t > 0 ? zc * t * (2 - t) : 0; }
    const ut = 1.55 * zc + 0.5; return uu < ut ? zc * (1 - uu / ut) : 0; } // нурах налуу ≈ 33°
  function barInit() { const RR = rx(hash(st.seed, 3)), n = G.low ? 6 : 8; st.bar = [];
    for (let q = 0; q < n; q++) st.bar.push([RR() * NW * CELL, RR() * NH * CELL, r3(2 + 8 * RR() ** 1.6), 0]); }
  function barMove(dyr) { const a = baseQ() * Math.PI / 8, ux = Math.cos(a), uy = Math.sin(a), Lx = NW * CELL, Ly = NH * CELL, Q = Qm();
    for (const b of st.bar) { const c = Q / (b[2] + H0); b[0] = ((b[0] + ux * c * dyr) % Lx + Lx) % Lx; b[1] = ((b[1] + uy * c * dyr) % Ly + Ly) % Ly; b[3] += c * dyr; }
    for (let i = 0; i < st.bar.length; i++) for (let j = i + 1; j < st.bar.length; j++) { const A = st.bar[i], Bq = st.bar[j]; let dx = Bq[0] - A[0], dy = Bq[1] - A[1];
      dx -= Lx * Math.round(dx / Lx); dy -= Ly * Math.round(dy / Ly); const along = dx * ux + dy * uy, cross = Math.abs(-dx * uy + dy * ux);
      if (Math.abs(along) < (A[2] + Bq[2]) * 1.2 && cross < (A[2] + Bq[2]) * 1.6) { const big = A[2] >= Bq[2] ? A : Bq; big[2] = r3(Math.cbrt(A[2] ** 3 + Bq[2] ** 3)); st.bar.splice(big === A ? j : i, 1); return; } }
    st.yr += dyr; }
  function barGrid(out) { out.fill(0); const a = baseQ() * Math.PI / 8, ux = Math.cos(a), uy = Math.sin(a), Lx = NW * CELL, Ly = NH * CELL;
    for (const [bx, by, H] of st.bar) { const r = Math.ceil((7 * H + 12) / CELL), ci = Math.round(bx / CELL), cj = Math.round(by / CELL);
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const x = di * CELL + ci * CELL - bx, y = dj * CELL + cj * CELL - by, u = x * ux + y * uy, v = -x * uy + y * ux, z = cres(u, v, H);
        if (z > 0) { const k = wrap(ci + di, cj + dj); if (z > out[k]) out[k] = z; } } } }
  /* ---- гадарга, 3D ---- */
  function surf() {
    const a = zg.a;
    if (st.mode === "bar") barGrid(B0); else for (let k = 0; k < N; k++) B0[k] = h[k] * HS;
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) { let s = 0; for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) s += B0[wrap(i + c, j + b)] * (b || c ? (b && c ? 1 : 2) : 4);
      a[j * NW + i] = sub[j * NW + i] + s / 16; }
    if (!T3) { T3 = G.terrain(zg, { size: 10, hx: 2, at: AT, color: colorFn, lift: 0.25, tag: "Элсэн манхантай талбай (288 × 192 м)" }); } else T3.set(zg);
    sv = stats(); nd = dunes().length;
  }
  const colorFn = (z, i, j) => { const k = j * NW + i, d = z - sub[k], n = sub[k] * 2.2 % 1, t = sstep(0.08, 0.7, d), e = clamp(d / 14, 0, 1);
    return [lerp(124 + 18 * n, 226 - 16 * e, t), lerp(110 + 14 * n, 186 - 30 * e, t), lerp(92 + 10 * n, 124 - 44 * e, t)]; };
  function base() { const NZ = noise(hash(st.seed, 11)); for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) sub[j * NW + i] = 0.6 * (0.5 + 0.5 * NZ.fbm(i / NW * 3, j / NH * 2, { oct: 3 })); }
  function initField() {
    st.sw = 0; st.yr = 0; st.seg = 0; st.segE = 0; st.m0 = null; R = rx(hash(st.seed, 5)); base(); h.fill(0);
    st.mode = P.reg === "uni" && P.sup === "low" ? "bar" : "ca";
    if (st.mode === "bar") { barInit(); st.yr = 0; }
    else { const RR = rx(hash(st.seed, 9)); let tot = Math.round(SUP[P.sup][0] * N); while (tot-- > 0) h[(RR() * N) | 0]++; wd = -1; segWind(); }
    surf(); vane(); chart();
  }
  // салхины сарнай (3D) ба салхин сэнс
  const rose = new T.Group(); X.add(rose, -6.6, 0.02, 2.2); rose.add(K.sculpt("gmra-rose", (s) => { s.cyl(1.25, 1.3, 0.08, 0, 0, 0, "#e2e8f0", { seg: 40 }); s.cyl(0.08, 0.08, 0.1, 0, 0.08, 0, "#334155"); }));
  X.tag(rose, "Салхины сарнай — сум: салхи хаанаас үлээж буй, урт: хүч"); const RA = [0, 1, 2, 3].map(() => G.arrow([0, -9, 0], [0, -9, 0.1], "#2563eb", 0.05));
  const NL = K.label("Х", [-6.6, 0.3, 0.75]), mast = K.sculpt("gmra-mast", (s) => { s.cyl(0.04, 0.05, 2.4, 0, 0, 0, "#94a3b8", { m: 1 }); s.box(0.5, 0.06, 0.5, 0, 0, 0, "#475569"); });
  X.add(mast, -6.6, 0, -1.6); const vn = new T.Group(); vn.add(K.sculpt("gmra-vane", (s) => { s.box(0.9, 0.05, 0.03, 0.15, 0, 0, "#f59e0b"); s.box(0.03, 0.3, 0.3, 0.55, -0.12, 0, "#f59e0b");
    s.cone(0.07, 0.2, -0.3, 0, 0, "#ef4444", { rz: Math.PI / 2 }); }));
  X.add(vn, -6.6, 2.45, -1.6); X.tag(vn, "Салхины чиглэл заагч ба анемометр");
  function vane() { const r = RG[P.reg], mx = Math.max(...r.map((q) => q[1]));
    RA.forEach((A, n) => { const s = r[n]; if (!s) { A.g.visible = false; return; } const a = ((baseQ() + s[0]) % 16) * Math.PI / 8, L0 = 0.35 + 0.8 * s[1] / mx, x = Math.cos(a), z = Math.sin(a);
      A.set([-6.6 - x * (0.25 + L0), 0.16, 2.2 - z * (0.25 + L0)], [-6.6 - x * 0.22, 0.16, 2.2 - z * 0.22]); A.g.visible = true; });
    const a = baseQ() * Math.PI / 8; vn.rotation.y = -a; }
  const NPt = G.low ? 160 : 360, PT = G.parts(NPt, { size: 0.05, color: "#fff1c9" }), pu = new Float32Array(NPt), pv = new Float32Array(NPt), pl = new Float32Array(NPt), VR = KIT.rng(77);
  function parts(dt) {
    if (!T3 || !st.run) { PT.g.visible = false; return; } PT.g.visible = true; const q = st.mode === "bar" ? baseQ() : wd < 0 ? baseQ() : wd, a = q * Math.PI / 8, ux = Math.cos(a), uy = Math.sin(a), sp = 14 * dt;
    for (let n = 0; n < NPt; n++) { if (pl[n] <= 0) { pu[n] = VR() * (NW - 1); pv[n] = VR() * (NH - 1); pl[n] = 0.4 + VR() * 1.2; }
      pl[n] -= dt; pu[n] = (pu[n] + ux * sp + NW) % NW; pv[n] = (pv[n] + uy * sp + NH) % NH; const i = Math.min(NW - 1, Math.round(pu[n])), j = Math.min(NH - 1, Math.round(pv[n]));
      if (zg.a[j * NW + i] - sub[j * NW + i] < 0.3) { pl[n] = 0; PT.hide(n); continue; }
      PT.set(n, AT[0] - T3.W / 2 + T3.W * pu[n] / (NW - 1), T3.yOf(GK.bil(zg, pu[n], pv[n])) + 0.03 + 0.05 * VR(), AT[2] - T3.D / 2 + T3.D * pv[n] / (NH - 1)); }
    PT.flush(); }
  /* ---- хэмжилт ---- */
  function dunes() { // [cx, cy (м), H (м), id/зам]
    if (st.mode === "bar") return st.bar.map((b, n) => [b[0], b[1], b[2], b[3], n]);
    const lab = new Int32Array(N).fill(-1), out = []; let nl = 0;
    for (let k0 = 0; k0 < N; k0++) { if (h[k0] < 2 || lab[k0] >= 0) continue; const stk = [k0]; lab[k0] = nl; let n = 0, mx = 0, sx = 0, cx = 0, sy = 0, cy = 0;
      while (stk.length) { const k = stk.pop(), i = k % NW, j = (k / NW) | 0; n++; mx = Math.max(mx, h[k]); sx += Math.sin(TAU * i / NW); cx += Math.cos(TAU * i / NW); sy += Math.sin(TAU * j / NH);
        cy += Math.cos(TAU * j / NH);
        for (const [a, b] of NB) { const m = wrap(i + a, j + b); if (h[m] >= 2 && lab[m] < 0) { lab[m] = nl; stk.push(m); } } }
      nl++; if (n >= 12) out.push([((Math.atan2(sx, cx) / TAU * NW + NW) % NW) * CELL, ((Math.atan2(sy, cy) / TAU * NH + NH) % NH) * CELL, mx * HS, 0, out.length]); }
    return out.slice(0, 24);
  }
  function stats() { let mx = 0, sm = 0, cv = 0; for (let k = 0; k < N; k++) { const d = zg.a[k] - sub[k]; if (d > 0.3) { cv++; sm += d; } mx = Math.max(mx, d);
    } return { mx, mean: cv ? sm / cv : 0, cov: cv / N * 100 }; }
  function chart() { const pts = st.sp.map((r) => [r[1], r[4]]); X.plotSet(0, pts); const Q = lastQ || Qm(), c = []; for (let H = 1; H <= 22; H += 1) c.push([H, Q / (H + H0)]); X.plotSet(1, c); }
  function measure() {
    const D = dunes(); if (!D.length) { X.note("Хэмжих манхан алга (элс хуримтлагдаагүй)", true); return; }
    if (!st.m0) { st.m0 = { t: st.yr, mode: st.mode, d: D.map((q) => q.map((v) => Math.round(v * 100) / 100)) }; X.note(`${D.length} манханы байрлалыг тэмдэглэв — хэдэн жил явуулаад дахин «Хурд хэмжих»`); return; }
    const dt = st.yr - st.m0.t; if (dt < 2 || st.m0.mode !== st.mode) { X.note(dt < 2 ? "Хоёр хэмжилтийн хооронд ≥ 2 жил байх ёстой" : "Талбай солигдсон — эхнээс нь тэмдэглэнэ", true);
      if (st.m0.mode !== st.mode) st.m0 = null; return; }
    const a = baseQ() * Math.PI / 8, ux = Math.cos(a), uy = Math.sin(a), Lx = NW * CELL, Ly = NH * CELL; let n = 0;
    for (const q of D) { let best = null, bd = 1e9;
      if (st.mode === "bar") best = st.m0.d.find((p) => p[4] === q[4] && Math.abs(p[2] - q[2]) < 0.05) || null;
      else for (const p of st.m0.d) { let dx = q[0] - p[0], dy = q[1] - p[1]; dx -= Lx * Math.round(dx / Lx); dy -= Ly * Math.round(dy / Ly); const d = Math.hypot(dx, dy); if (d < bd && d < 60) { bd = d; best = p; } }
      if (!best) continue; let dx = q[0] - best[0], dy = q[1] - best[1]; dx -= Lx * Math.round(dx / Lx); dy -= Ly * Math.round(dy / Ly);
      const dist = st.mode === "bar" ? q[3] - best[3] : dx * ux + dy * uy, H = (q[2] + best[2]) / 2, c = dist / dt; if (!(H > 0.5) || !Number.isFinite(c)) continue;
      n++; st.sp.push([st.sp.length + 1, r3(H), r3(dist), r3(dt), r3(c), st.mode === "bar" ? 1 : 0]); X.row([`№${st.sp.length}`, RGN[P.reg], SUP[P.sup][1].split(" (")[0], nf(H, 1), nf(dist, 1), nf(dt, 1), nf(c, 1),
        "—"]); }
    if (st.sp.length > 40) st.sp.splice(0, st.sp.length - 40); st.m0 = null; lastQ = Qm(); chart(); X.note(`${n} манханы хурдыг бүртгэв`); if (n) X.step(1);
  }
  function ident() {
    const e = exp(), my = P.id, okk = my === e, ready = st.mode === "bar" ? st.yr >= 1 : st.sw >= 120;
    if (my === "none") { X.note("«Таны тодорхойлолт»-оос манханы хэлбэрийг сонгоно уу", true); return; }
    if (!ready) { X.note("Манхан хараахан бүрэлдээгүй — дор хаяж 120 эргэлт (≈ " + nf(120 * DT(), 0) + " жил) явуулна уу", true); return; }
    st.ids.push([P.reg, P.sup, my, okk ? 1 : 0, r3(rdp())]); if (st.ids.length > 30) st.ids.shift(); st.nid++;
    const s = sv; X.row([`Хэлбэр`, RGN[P.reg], SUP[P.sup][1].split(" (")[0], nf(s.mx, 1), "—", nf(st.yr, 0), "—", `${TYP[my]} ${okk ? "✓" : "✗"}`]);
    X.note(okk ? `Зөв: ${TYP[e]} (RDP/DP = ${nf(rdp(), 2)})` : `Буруу — дахин ажиглаарай (RDP/DP = ${nf(rdp(), 2)})`, !okk); X.step(4);
  }
  function score() {
    const good = st.ids.filter((r) => r[3]), kinds = new Set(good.map((r) => r[2])), regs = new Set(st.ids.map((r) => r[0])), c1 = kinds.size >= 3, c3 = regs.size >= 3;
    const unis = new Set(st.ids.filter((r) => r[0] === "uni").map((r) => r[1])), c4 = unis.has("low") && (unis.has("mid") || unis.has("high"));
    const pts = st.sp.filter((r) => r[5]).map((r) => [1 / (r[1] + H0), r[4]]), f = pts.length >= 4 ? lsq(pts) : null, Qf = f ? f.b : NaN, Q = lastQ || Qm(), c2 = !!f && f.r2 >= 0.6 && Math.abs(Qf / Q - 1) <= 0.4;
    const sc = (c1 ? 30 : 0) + (c2 ? 30 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${kinds.size} төрлийн манханыг зөв тодорхойлсон (≥ 3, 30)` + (good.length ? ` — ${[...kinds].map((k) => TYP[k]).join(", ")}` : "") +
      `<br>${ok(c2)} Манханы хурд c ∝ 1/(H + H<sub>0</sub>) (≥ 4 бархан, R² ≥ 0.6, 30)` + (f ? ` — c = ${nf(f.b, 0)}/(H + 1.5) ${f.a >= 0 ? "+" : "−"} ${nf(Math.abs(f.a), 1)}, R² = ${nf(f.r2, 2)}; ` +
      `Q<sub>хэмжсэн</sub> = ${nf(Qf, 0)} м²/жил (загвар ${nf(Q, 0)}; ±40 %)` : "") + `<br>${ok(c3)} 3 салхины горимыг (нэг, хоёр, олон чиглэл) харьцуулсан (20)` +
      `<br>${ok(c4)} Нэг чиглэлтэй салхинд элсний нөөцийн нөлөөг (бархан ↔ хөндлөн) харьцуулсан (20)` +
      `<br>Лавлах: Багнольд c = q/(ρ<sub>b</sub>·H); бархан 5 м өндөр ≈ 20–40 м/жил, RDP/DP > 0.8 — бархан/хөндлөн, 0.3–0.8 — урт, < 0.3 — од (Фрайбергер).`);
    X.step(5);
  }
  const btn = () => X.act("run", { n: st.run ? "Зогсоох" : "Эхлүүлэх", icon: st.run ? "pause" : "play", on: st.run });
  return {
    title: "Элсэн манхан: салхины горим, элсний нөөц, манханы хурд",
    goal: "Салхины <b>горим</b> (нэг, хоёр, олон чиглэл) ба <b>элсний нөөцөөс</b> хамааран бархан, хөндлөн, урт (сеиф), од хэлбэрийн манхан үүсэхийг эсийн автоматаар загварчилж " +
      "<b>тодорхойлох</b>; барханы шилжих хурдыг хэмжиж <b>c ∝ 1/H</b> (Багнольд) хамаарлыг шалгаж, элсний урсгалыг тооцох.",
    kit: ["Манхантай талбай 288 × 192 м (16 чиглэлийн салхи)", "Вернерийн эсийн автомат (сүүдрийн бүс 15°, тайван налуу 33°)", "Барханы талбайн загвар (c = Q/(H + H₀))",
      "Салхины сарнай, чиглэл заагч", "Манханы хурд хэмжих (2 цаг үеийн байрлал)"],
    theory: "<b>Вернерийн загвар (1995):</b> элсийг «хавтан» болгож, санамсаргүй нүднээс салхины дагуу L = 5 нүд үсэргэнэ; элстэй нүдэнд p<sub>s</sub> = 0.6, хайргатад p<sub>b</sub> = 0.4 магадлалаар тунана; " +
      "салхины сүүдрийн бүсэд (15°) заавал тунаж, элэгдэхгүй; налуу тайван налуугаас (≈ 33°) эгц бол нурна. Энэ энгийн дүрмээс манханы хэлбэр өөрөө үүснэ.<br>" +
      "<b>Хэлбэр:</b> нэг чиглэл + бага элс → бархан (эвэр нь салхины дагуу); нэг чиглэл + их элс → хөндлөн манхан; ≥ 90° өнцөгтэй хоёр чиглэл → урт (сеиф) манхан (үр дүнгийн чиглэлийн дагуу); " +
      "олон чиглэл → од манхан. <b>Фрайбергер:</b> RDP/DP — үр дүнгийн ба нийт зөөх чадлын харьцаа.<br><b>Барханы хурд:</b> c = Q/(H + H<sub>0</sub>), Q — орой дээрх эзлэхүүн урсгал (м²/жил), " +
      "H<sub>0</sub> ≈ 1.5 м; жижиг бархан хурдан явж том руу гүйцэж нийлнэ. Нэг эргэлтийн хугацаа, Q = 0.4·DP — сургалтын масштаб.",
    safety: "Компьютерийн загвар. Хээрт: манхан дээр халуун, шороон шуурга, чиг баримжаа алдахаас сэргийлж GPS, ус, малгай авч яв; хөдөлгөөнт манханы тайван налуу (slip face)-гаар бүү гулс — элс нурж дарна; " +
      "машин манханы оройгоор хурдтай бүү гар.",
    steps: ["Нэг чиглэлтэй салхи, бага элсийг сонгож «Эхлүүлэх» — бархан хөдлөхийг ажиглана.", "«Хурд хэмжих»-ийг 2 удаа (≥ 2 жилийн зайтай) дарж, барханы өндөр H ба хурд c-г бүртгэнэ.",
      "Элсний нөөцийг дунд/их болгож хөндлөн манхан үүсэхийг ажиглана.", "Салхины горимыг хоёр, олон чиглэлтэй болгож урт ба од манханыг гаргана (RDP/DP).",
      "Хэлбэр бүрийг «Таны тодорхойлолт»-оор сонгоод «Хэлбэр бүртгэх».", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "reg", n: "Салхины горим", opts: Object.entries(RGN), v: "uni" },
      { k: "sup", n: "Элсний нөөц (дундаж зузаан)", opts: Object.entries(SUP).map(([k, v]) => [k, v[1]]), v: "low" },
      { k: "dir", n: "Гол салхи", opts: DIRS, v: 315 },
      { k: "dp", n: "Салхины зөөх чадал DP", u: "ВЕ", min: 100, max: 600, step: 50, v: 400 },
      { k: "spd", n: "Загварын хурд", opts: [[1, "1×"], [2, "2×"], [3, "3×"]], v: 2 },
      { k: "id", n: "Таны тодорхойлолт", opts: [["none", "— сонгоогүй —"], ...TK.map((k) => [k, TYP[k]])], v: "none" },
    ],
    actions: [{ k: "run", n: "Эхлүүлэх", icon: "play", pri: true }, { k: "meas", n: "Хурд хэмжих", icon: "timer" }, { k: "idf", n: "Хэлбэр бүртгэх", icon: "tag" },
      { k: "new", n: "Шинэ талбай", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Манханы өндөр H, м", y: "Хурд c, м/жил", type: "both", series: [{ n: "Хэмжсэн", c: "#dc2626" }, { n: "c = Q/(H + H₀)", c: "#2563eb" }] },
    cols: ["№", "Салхи", "Элс", "H, м", "Шилжилт, м", "Δt, жил", "c, м/жил", "Хэлбэр"],
    view: K.view({ w: 15, h: 7.6, target: [-0.2, 0.6, 0.3], dir: [0, 1.05, 1] }),
    reset() { st.seed = seed0(); st.run = false; st.sp = []; st.ids = []; st.nid = 0; lastQ = 0; X.clearRows(); X.result(null); btn(); initField(); },
    onParam(k) {
      if (k === "reg" || k === "sup") { const was = st.mode; if (k === "sup" || (P.reg === "uni" && P.sup === "low") !== (was === "bar")) initField(); else { surf(); vane(); } X.step(k === "sup" ? 2 : 3); }
      else if (k === "dir") { vane(); if (st.mode === "bar") surf(); else setWind((baseQ() + RG[P.reg][st.seg % RG[P.reg].length][0] + 16) % 16); }
      else if (k === "dp") chart();
    },
    onAction(k) {
      if (k === "run") { st.run = !st.run; btn(); X.step(0); }
      else if (k === "meas") measure();
      else if (k === "idf") ident();
      else if (k === "new") { st.seed = seed0(); initField(); X.note("Шинэ анхны элсний тархалт"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!T3) return;
      if (st.run) { const sp = +P.spd || 1; if (st.mode === "bar") barMove(dt * sp * 0.6); else caRun(Math.round((G.low ? 1000 : 2000) * sp)); dirty = true; }
      if (dirty && (drT += dt) > (st.mode === "bar" ? 0.1 : 0.18)) { drT = 0; dirty = false; surf(); }
      vn.rotation.y = -(st.mode === "ca" && wd >= 0 ? wd : baseQ()) * Math.PI / 8; parts(dt);
    },
    read: () => [["Загвар", st.mode === "bar" ? "Барханы талбай" : "Вернерийн автомат"], ["Хугацаа", nf(st.yr, 1), "жил"], ["Эргэлт (sweep)", nf(st.sw, 0)],
      ["Хамгийн өндөр манхан", nf(sv.mx, 1), "м"], ["Элсэн бүрхэвч", nf(sv.cov, 1), "%"], ["Манханы тоо", String(nd)], ["RDP/DP", nf(rdp(), 2)], ["Элсний урсгал Q", nf(Qm(), 0), "м²/жил"]],
    busy: () => st.run,
    snap: () => pack({ seed: st.seed, run: st.run ? 1 : 0, mode: st.mode, sw: st.sw, yr: st.yr, seg: st.seg, segE: st.segE, h: st.mode === "ca" ? b64e(h) : "", nw: NW,
      bar: st.bar.map((b) => b.map((v) => Math.round(v * 1000) / 1000)), m0: st.m0, sp: st.sp, ids: st.ids, nid: st.nid, lastQ }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.run = !!s.run; btn();
      st.sp = rows(s.sp, 40, 6).map((r) => r.slice(0, 6).map((v, i) => num(v, i === 4 ? -1e4 : 0, 1e5, 0)));
      st.ids = rows(s.ids, 30, 5).map((r) => [oneOf(r[0], Object.keys(RG), "uni"), oneOf(r[1], Object.keys(SUP), "low"), oneOf(r[2], TK, "barchan"), r[3] ? 1 : 0, num(r[4], 0, 1, 0)]);
      st.nid = Math.round(num(s.nid, 0, 1e6, 0)); lastQ = num(s.lastQ, 0, 1e4, 0); base(); st.mode = s.mode === "bar" ? "bar" : "ca";
      st.sw = num(s.sw, 0, 1e7, 0); st.yr = num(s.yr, 0, 1e7, 0); st.seg = Math.round(num(s.seg, 0, 1e9, 0)); st.segE = Math.round(num(s.segE, 0, N, 0)); R = rx(hash(st.seed, 5, Math.round(st.sw)));
      if (st.mode === "bar") st.bar = rows(s.bar, 12, 4).map((b) => [num(b[0], 0, NW * CELL, 0), num(b[1], 0, NH * CELL, 0), num(b[2], 0.5, 40, 3), num(b[3], 0, 1e7, 0)]);
      else { const u = s.nw === NW ? b64d(s.h, N) : null; if (u) h.set(u); else { const RR = rx(hash(st.seed, 9)); h.fill(0); let tot = Math.round(SUP[P.sup][0] * N); while (tot-- > 0) h[(RR() * N) | 0]++; } wd = -1;
        segWind(); }
      const m = s.m0; st.m0 = m && typeof m === "object" && Array.isArray(m.d) ? { t: num(m.t, 0, 1e7, 0), mode: m.mode === "bar" ? "bar" : "ca",
        d: rows(m.d, 24, 5).map((q) => q.slice(0, 5).map((v) => num(v, 0, 1e7, 0))) } : null;
      surf(); vane(); chart();
    },
    dispose() { NL.show(false); },
  };
};

/* ======================= glacial — мөсөн голын элэгдэл ======================= */
// Хөндлөн огтлол (121 цэг × 25 м): ∂z/∂t = −E·√(1 + z_x²) — хэвийн чиглэлийн элэгдэл (Годуновын схем); V ёроол Гюйгенсийн зарчмаар бөөрөнхийлөгдөж U болно.
// Мөсний урсгал Q = Σ(u_b + 0.8·u_d)·h·Δx тогтмол (H₀ — анхны V хөндий дэх зузаан); E = K·u_b (Халлет: үрэлт + зулгаралт), u_b ∝ τ_b², u_d = 2A/(n+1)·τ_b^n·H (Глен).
M.glacial = (X, K, B, G) => {
  const RI = 917, NG = 3, SY = 3.156e7, FS = 0.65, CS = 3e-9, UBM = 400, KA = 1e-4, NP = 121, DXc = 25, HW = 1500, TMAX = 300e3, DMAX = 700;
  const NX = G.low ? 73 : 97, NZ = G.low ? 97 : 129, N = NX * NZ, CX = 4800 / (NX - 1), CZ = 6400 / (NZ - 1), XM = 2000, SJ = 3000, SSN = 4900, AT = [1.5, 0, -0.3], ZREF = 1150;
  const ROCK = { gran: [0.7, 0.35, "Гранит (цул, ан цав цөөн)"], gnei: [0.9, 0.6, "Гнейс"], schi: [1.3, 1.0, "Занар (давхарлаг, ан цавтай)"], lime: [1.5, 0.7, "Шохойн чулуу"] };
  const BASE = { warm: ["Дулаан ёроол (0 °C, ус бий)", 2.4e-24], poly: ["Холимог (захаараа хөлдүү)", 1.2e-24], cold: ["Хүйтэн ёроол (−10 °C, хөлдүү)", 3.5e-25] }, BK = Object.keys(BASE), RK = Object.keys(ROCK);
  const IC = ["#e0f2fe", "#bae6fd", "#7dd3fc", "#38bdf8"], r2 = (v) => Math.round(v * 100) / 100, r1 = (v) => Math.round(v * 10) / 10;
  const P = X.p, P0 = new Float64Array(NP), PM = new Float64Array(NP), PT = new Float64Array(NP), Em = new Float64Array(NP), Wk = new Float64Array(NP);
  const zg = grid(NX, NZ, 0, CX), Z0 = new Float32Array(N), RN = new Float32Array(N), RM = new Float32Array(N);
  const st = { seed: seed0(), run: false, t: 0, acc: 0, hist: [], stk: [], cs: [], sk: null, ice: true, n: 0 };
  let T3 = null, cm = null, ct = null, Qm = 1, Qt = 1, upT = 1, chT = 1, dirty = true, ani = 1;
  const xc = (i) => (i - (NP - 1) / 2) * DXc, SA = () => Math.sin(+P.a * D2R), AGb = () => BASE[P.base][1];
  const slide = (tau) => (P.base === "cold" ? 0 : Math.min(UBM, CS * tau * tau)), plug = (hr) => (hr > 0 ? (1 - (1 - hr) ** 4) * (P.base === "poly" ? sstep(0.35, 0.6, hr) : 1) : 0);
  const udef = (h) => 2 * AGb() / (NG + 1) * (FS * RI * G0 * h * SA()) ** NG * h * SY;
  /* ---- урсгал, зузаан ---- */
  function flux(Z, S, zmin) { const Hc = S - zmin, ub0 = slide(FS * RI * G0 * Hc * SA()); let q = 0;
    for (let i = 0; i < NP; i++) { const h = S - Z[i]; if (h > 0) q += (ub0 * plug(Math.min(1, h / Hc)) + 0.8 * udef(h)) * h * DXc; } return q; }
  function solve(Z, Q) { let zmin = 1e9, im = 0; for (let i = 0; i < NP; i++) if (Z[i] < zmin) { zmin = Z[i]; im = i; }
    let lo = zmin + 1, hi = zmin + 1600; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (flux(Z, m, zmin) < Q) lo = m; else hi = m; }
    const S = (lo + hi) / 2, Hc = S - zmin, tau = FS * RI * G0 * Hc * SA(); let w = 0, x0 = 1e9, x1 = -1e9; for (let i = 0; i < NP; i++) if (Z[i] < S) { w += DXc; x0 = Math.min(x0, xc(i)); x1 = Math.max(x1, xc(i)); }
    return { S, zmin, im, Hc, tau, ub: slide(tau), ud: udef(Hc), w, x0, x1 }; }
  function reQ() { Qm = flux(P0, +P.h, 0); Qt = flux(P0, +P.h * +P.tr, 0); cm = solve(PM, Qm); ct = solve(PT, Qt); }
  const kE = () => KA * (ROCK[P.rock][0] + 0.6 * ROCK[P.rock][1]);
  function erode(Z, c, dt) { const k = kE();
    for (let i = 0; i < NP; i++) Em[i] = k * c.ub * plug(clamp((c.S - Z[i]) / c.Hc, 0, 1));
    for (let i = 0; i < NP; i++) { const dm = i > 0 ? (Z[i] - Z[i - 1]) / DXc : 0, dp = i < NP - 1 ? (Z[i + 1] - Z[i]) / DXc : 0, g = Math.max(Math.max(dm, 0), -Math.min(dp, 0));
      Wk[i] = Z[i] - dt * Em[i] * Math.sqrt(1 + g * g); }
    for (let i = 0; i < NP; i++) Z[i] = r2(Wk[i]); }
  function adv(yrs) {
    let left = yrs;
    while (left >= 1 && st.t < TMAX) { const em = Math.max(cm.ub, ct.ub) * kE(), dt = Math.max(1, Math.floor(Math.min(250, left, em > 0 ? 0.4 * DXc / em : 250)));
      erode(PM, cm, dt); erode(PT, ct, dt); st.t += dt; left -= dt; cm = solve(PM, Qm); ct = solve(PT, Qt);
      if (st.t >= (st.hist.length ? st.hist[st.hist.length - 1][0] * 1000 + 2000 : 2000)) { st.hist.push([r1(st.t / 1000), r1(-cm.zmin), r1(-ct.zmin)]); if (st.hist.length > 160) st.hist.shift(); }
      if (-cm.zmin >= DMAX) { st.run = false; btn(); X.note(`Гол хөндий ${DMAX} м гүнзгийрлээ — загварын хязгаар. «Шинэ хөндий»-өөр дахин эхлүүлнэ үү`); break; } }
    if (st.t >= TMAX && st.run) { st.run = false; btn(); X.note("Мөстлөгийн 300 мянган жил дууслаа"); }
    dirty = true;
  }
  // хэлбэрийн илтгэгч b (z − z₀ = a·|x − x₀|^b, мөсөн доорх хэсэг) ба хэлбэрийн харьцаа FR = H/W
  function shape(Z, c) { const pts = []; for (let i = 0; i < NP; i++) { const d = Math.abs(i - c.im) * DXc, h = Z[i] - c.zmin; if (d >= 2 * DXc && h > 1 && Z[i] < c.S) pts.push([Math.log(d), Math.log(h)]); }
    const f = pts.length >= 4 ? lsq(pts) : null; return { b: f ? f.b : NaN, fr: c.w > 0 ? c.Hc / c.w : NaN }; }
  /* ---- 3D хөндий ---- */
  const Lm = (s) => 2150 - 0.06 * s + 1100 * Math.max(0, 1 - s / 1300) ** 2, Rg = (s) => 3150 - 0.05 * s;
  const gw = (s) => sstep(150, 650, s) * (1 + 0.3 * Math.exp(-(((s - 1000) / 380) ** 2)) - 0.12 * Math.exp(-(((s - 1850) / 260) ** 2))) * (1 - sstep(SSN - 700, SSN + 250, s));
  const rI = (s) => sstep(100, 550, s) * (1 - sstep(SSN - 900, SSN, s)), Lt = (y) => Lm(SJ) + 0.17 * y + 500 * sstep(2100, 2800, y), gt = (y) => 1 - sstep(2100, 2700, y), rIt = (y) => 1 - sstep(2000, 2650, y);
  const pv = (Z, d) => { const u = clamp(d / DXc + (NP - 1) / 2, 0, NP - 1), i = Math.min(NP - 2, Math.floor(u)), t = u - i; return Z[i] + (Z[i + 1] - Z[i]) * t; };
  function compose(out, ZM, ZT, zm) {
    for (let j = 0; j < NZ; j++) { const s = j * CZ, L = Lm(s), g = gw(s), R0 = Rg(s), fl = L + g * zm;
      for (let i = 0; i < NX; i++) { const k = j * NX + i, dx = i * CX - XM; let z = L + pv(P0, dx) + g * (pv(ZM, dx) - pv(P0, dx));
        if (dx > 0) { const zt = Lt(dx) + pv(P0, s - SJ) + gt(dx) * (pv(ZT, s - SJ) - pv(P0, s - SJ)); if (zt < z) z = zt; }
        z = Math.min(z, R0 + 300 * (RN[k] - 0.5)); out[k] = z + 50 * (RM[k] - 0.5) * sstep(40, 260, z - fl); } } }
  const colorFn = (z, i, j) => { const k = j * NX + i, ed = Z0[k] - z, sn = sstep(3080, 3320, z + 200 * (RN[k] - 0.5)), gr = 1 - sstep(2150, 2400, z + 140 * RM[k]);
    let r = lerp(116, 92, gr), g = lerp(106, 126, gr), b = lerp(96, 74, gr); if (ed > 3) { const t = sstep(3, 40, ed); r = lerp(r, 170, t); g = lerp(g, 164, t); b = lerp(b, 154, t); }
    return [lerp(r, 244, sn), lerp(g, 246, sn), lerp(b, 250, sn)]; };
  const ice = K.field(NX, NZ, 7.2, 7.2 * (NZ - 1) / (NX - 1), { op: 0.9 }); X.add(ice.mesh, AT[0], AT[1], AT[2]); X.tag(ice.mesh, "Мөсөн гол (өнгө: зузаан — цэнхэр нь зузаан)");
  const iceS = (dx, s) => { let S = -1e9; if (Math.abs(dx) < HW && s < SSN) S = Lm(s) + gw(s) * cm.zmin + cm.Hc * rI(s);
    if (dx > 0 && Math.abs(s - SJ) < HW) S = Math.max(S, Lt(dx) + gt(dx) * ct.zmin + ct.Hc * rIt(dx)); return S; };
  const wx = (x) => AT[0] - T3.W / 2 + T3.W * x / 4800, wz = (s) => AT[2] - T3.D / 2 + T3.D * s / 6400;
  function build() {
    compose(zg.a, PM, PT, cm.zmin);
    if (!T3) T3 = G.terrain(zg, { size: 7.2, hx: 1, at: AT, color: colorFn, lift: 0.05, zref: ZREF, tag: "Уулын хөндий 4.8 × 6.4 км (цирк, гол хөндий, цутгал)" }); else T3.set(zg);
    const a = zg.a; ice.set((i, j) => { const k = j * NX + i, S = iceS(i * CX - XM, j * CZ), th = S - a[k]; return th > 2 ? [T3.yOf(S), IC[th < 40 ? 0 : th < 120 ? 1 : th < 250 ? 2 : 3]] : [T3.yOf(a[k]) - 0.04,
      IC[0]]; });
    ice.mesh.visible = st.ice; stakes(); dirty = false;
  }
  function seedTerrain() {
    const NZf = noise(hash(st.seed, 23)), RR = rx(hash(st.seed, 21)); let q = 0;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; RN[k] = 0.5 + 0.5 * NZf.fbm(i / NX * 4, j / NZ * 5, { oct: 4 });
      RM[k] = 0.5 + 0.5 * NZf.fbm(i / NX * 14 + 7, j / NZ * 18, { oct: 2 }); }
    for (let i = 0; i < NP; i++) { q = 0.75 * q + 0.25 * (RR() - 0.5); P0[i] = r2(0.7 * Math.abs(xc(i)) + 40 * q * sstep(0, 250, Math.abs(xc(i)))); }
    PM.set(P0); PT.set(P0); reQ(); compose(Z0, P0, P0, cm.zmin);
  }
  /* ---- гадас (хурд хэмжих), хог чулуу ---- */
  const SN = 9, SKI = K.inst(K.rodGeo(), SN, { r: 0.5 }), SKL = K.trace(SN, "#f97316", 0.014); for (let n = 0; n < SN; n++) SKI.color(n, "#dc2626");
  const SS = 2400, usAt = (dx) => { const h = cm.S - pv(PM, dx); return h > 0 ? cm.ub * plug(Math.min(1, h / cm.Hc)) + udef(h) : 0; };
  function stakes() {
    if (!st.sk || !T3) { SKI.clear(); SKL.set([]); return; } const [x0, x1, us] = st.sk, pts = [];
    for (let n = 0; n < SN; n++) { const dx = lerp(x0, x1, n / (SN - 1)), s = SS + us[n] * 3 * ani, S0 = iceS(dx, s), y = AT[1] + T3.yOf(S0 > -1e8 ? S0 : GK.bil(zg, (XM + dx) / CX, s / CZ)),
      p = [wx(XM + dx), y + 0.005, wz(s)];
      SKI.seg(n, p, [p[0], y + 0.2, p[2]], 0.018); pts.push(p); }
    SKL.set(pts);
  }
  const NPt = G.low ? 110 : 220, PT3 = G.parts(NPt, { size: G.low ? 0.07 : 0.05, color: "#57534e" }), pa = new Float32Array(NPt), ps = new Float32Array(NPt), VR = KIT.rng(91);
  function debris(dt) {
    if (!T3 || !st.ice || !cm) { PT3.g.visible = false; return; } PT3.g.visible = true; const hw = Math.max(50, (cm.x1 - cm.x0) / 2), u0 = Math.max(1, usAt(0));
    for (let n = 0; n < NPt; n++) { if (ps[n] <= 0 || ps[n] > SSN - 250) { const m = n % 5; ps[n] = (m === 4 ? SJ + 80 : 250) + VR() * 900;
      pa[n] = m === 4 ? 0.45 + 0.08 * VR() : (n % 2 ? 1 : -1) * (0.78 + 0.16 * VR()); }
      const dx = pa[n] * hw; ps[n] += 260 * dt * usAt(dx) / u0; const S = iceS(dx, ps[n]); if (S < -1e8) { ps[n] = 0; PT3.hide(n); continue; }
      PT3.set(n, wx(XM + dx), AT[1] + T3.yOf(S) + 0.012, wz(ps[n])); }
    PT3.flush();
  }
  const LB = [["Цирк", XM, 900, 0.75], ["U хэлбэрийн тэвш хөндий", XM, 2300, 0.7], ["Дүүжин хөндий (цутгал)", XM + 1150, SJ, 0.55], ["Мөсөн голын хэл", XM, SSN - 150, 0.5], ["V хөндий (мөсгүй, голын)", XM, 6000, 0.45]]
    .map(([t, x, s, l]) => [K.label(t, [0, 0, 0], { wide: true }), x, s, l]);
  const placeL = () => { if (T3) for (const [L0, x, s, l] of LB) L0.at([wx(x), AT[1] + T3.yOf(GK.bil(zg, x / CX, s / CZ)) + l, wz(s)]); };
  /* ---- самбар: хурд — өндөр, элэгдлийн гүн — хугацаа ---- */
  const bd = G.board(1024, 760, { w: 4.3, at: [-4.3, 0, -0.4], tilt: -0.12, title: "Мөсний хурдны профиль ба элэгдлийн түүх" }); bd.g.rotation.y = 0.32;
  function board() {
    const c = bd.ctx, W = bd.cw, H = bd.ch; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); box(c, 8, 8, W - 16, 360); box(c, 8, 376, W - 16, H - 384);
    txt(c, "Хурд — ёроолоос дээш өндөр (Глен)", 24, 40, { s: 30, w: 800, c: "#1e3a8a", max: W - 48 }); const Hc = cm.Hc, ub = cm.ub, ud = cm.ud, pr = [];
    for (let q = 0; q <= 24; q++) { const z = Hc * q / 24; pr.push([ub + ud * (1 - (1 - z / Hc) ** (NG + 1)), z]); }
    kplot(c, 14, 56, W - 300, 300, [{ pts: pr, c: "#2563eb", w: 4, n: "u(z)" }, { pts: [[ub, 0], [ub, Hc]], c: "#dc2626", w: 3, dash: [10, 8], n: "гулсалт u_b" }],
      { xr: [0, Math.max(5, (ub + ud) * 1.15)], yr: [0, Math.max(50, Hc * 1.05)], xl: "u, м/жил", yl: "z, м", s: 22, legend: false });
    const tl = [`τ_b = ${nf(cm.tau / 1000, 0)} кПа`, `u_s = ${nf(ub + ud, 1)} м/жил`, `u_b = ${nf(ub, 1)}`, `u_d = ${nf(ud, 1)}`, `H = ${nf(Hc, 0)} м`];
    tl.forEach((s, q) => txt(c, s, W - 272, 96 + q * 50, { s: 26, w: 700, c: q ? "#334155" : "#7c2d12", max: 256 }));
    txt(c, "Гүнзгийрэлт D — хугацаа", 24, 410, { s: 30, w: 800, c: "#1e3a8a", max: W - 48 }); const hs = st.hist, tm = Math.max(20, ...hs.map((r) => r[0]));
    kplot(c, 14, 424, W - 28, H - 440, [{ pts: [[0, 0], ...hs.map((r) => [r[0], r[1]])], c: "#2563eb", w: 4, n: "Гол хөндий" }, { pts: [[0, 0], ...hs.map((r) => [r[0], r[2]])], c: "#ea580c", w: 4, n: "Цутгал" }],
      { xr: [0, tm], yr: [0, Math.max(50, ...hs.map((r) => r[1])) * 1.1], xl: "t, мянган жил", yl: "D, м", s: 22 });
    bd.dirty();
  }
  function chart() {
    const sec = (Z) => Array.from(Z, (z, i) => [xc(i), r1(z)]); X.plotSet(0, sec(P0)); X.plotSet(1, sec(PM)); X.plotSet(2, sec(PT));
    X.plotSet(3, [[cm.x0, r1(cm.S)], [cm.x1, r1(cm.S)]]); X.plotSet(4, [[ct.x0, r1(ct.S)], [ct.x1, r1(ct.S)]]);
  }
  const hang = () => ct.zmin - cm.zmin;
  function cirq() { let lo = 1e9, hi = -1e9; for (let s = 500; s <= 1500; s += 50) lo = Math.min(lo, Lm(s) + gw(s) * cm.zmin); for (let s = 1500; s <= 2600; s += 50) hi = Math.max(hi, Lm(s) + gw(s) * cm.zmin);
    return hi - lo; }
  /* ---- хэмжилт ---- */
  function measure() {
    if (!st.ice) { X.note("Мөсийг харуулж байж гадас суулгана", true); return; }
    const hw = (cm.x1 - cm.x0) / 2, x0 = -0.9 * hw, x1 = 0.9 * hw, us = []; for (let n = 0; n < SN; n++) us.push(r1(usAt(lerp(x0, x1, n / (SN - 1)))));
    st.sk = [r1(x0), r1(x1), us]; ani = 0; st.n++;
    const ub = cm.ub, u = ub + cm.ud, E = kE() * ub * 1000;
    st.stk.push([st.n, r1(st.t / 1000), r1(cm.Hc), +P.a, r1(cm.tau / 1000), r1(u), r1(ub), r2(E), BK.indexOf(P.base), RK.indexOf(P.rock)]); if (st.stk.length > 30) st.stk.shift();
    X.row([`Гадас ${st.n}`, nf(st.t / 1000, 0), nf(cm.Hc, 0), nf(+P.a, 1), nf(cm.tau / 1000, 0), nf(u, 1), nf(ub, 1), nf(E, 2), "—", "—"]);
    X.note(`Гадсууд 3 жилд ${nf(u * 3, 0)} м (төвд) шилжив — захад удаан (ханын үрэлт)`); X.step(1);
  }
  function section() {
    const s = shape(PM, cm), d = hang(); st.n++;
    st.cs.push([st.n, r1(st.t / 1000), r1(cm.Hc), r1(-cm.zmin), r1(-ct.zmin), r1(d), Number.isFinite(s.b) ? r2(s.b) : 0, Number.isFinite(s.fr) ? r2(s.fr) : 0]); if (st.cs.length > 30) st.cs.shift();
    X.row([`Огтлол ${st.n}`, nf(st.t / 1000, 0), nf(cm.Hc, 0), nf(+P.a, 1), "—", "—", "—", nf(kE() * cm.ub * 1000, 2), Number.isFinite(s.b) ? nf(s.b, 2) : "—", nf(d, 0)]);
    X.note(`b = ${Number.isFinite(s.b) ? nf(s.b, 2) : "—"} (${s.b >= 1.6 ? "U хэлбэр" : s.b < 1.3 ? "V хэлбэр" : "шилжилтийн"}), дүүжин хөндийн өндөр Δ = ${nf(d, 0)} м`); X.step(s.b >= 1.6 ? 3 : 2);
  }
  function score() {
    const sk = st.stk, byB = BK.map((b, q) => sk.filter((r) => r[8] === q && r[5] - r[6] > 0.01)), grp = byB.reduce((a, b) => (b.length > a.length ? b : a), []);
    const taus = new Set(grp.map((r) => Math.round(Math.log(r[4]) * 10))), f = grp.length >= 3 && taus.size >= 3 ? lsq(grp.map((r) => [Math.log(r[4]), Math.log((r[5] - r[6]) / r[2])])) : null;
    const c1 = !!f && Math.abs(f.b - 3) <= 0.5, bs = new Set(sk.map((r) => r[8])), c2 = bs.size >= 2 && bs.has(2), rk = new Set(sk.filter((r) => r[8] === 0 && r[6] > 0).map((r) => r[9])), c5 = rk.size >= 2;
    const bmin = Math.min(9, ...st.cs.map((r) => r[6] || 9)), bmax = Math.max(0, ...st.cs.map((r) => r[6])), c3 = bmin <= 1.3 && bmax >= 1.6, dmx = Math.max(0, ...st.cs.map((r) => r[5])), c4 = dmx >= 100;
    const sc = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 25 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Гленийн хууль: ≥ 3 өөр τ_b-д деформацын хурд u_d = u_s − u_b хэмжсэн, log(u_d/H) — log τ налуу n ≈ 3 (20)` +
      (f ? ` — n = ${nf(f.b, 2)}, R² = ${nf(f.r2, 2)}` : "") + `<br>${ok(c2)} Дулаан ба хүйтэн ёроолтой мөсийг харьцуулсан (хүйтэнд u_b = 0, элэгдэл ≈ 0) (15)` +
      `<br>${ok(c3)} V → U: огтлолын илтгэгч b ≤ 1.3 ба ≥ 1.6 хоёуланг нь бүртгэсэн (25)` + (st.cs.length ? ` — b ${nf(bmin === 9 ? NaN : bmin, 2)} → ${nf(bmax, 2)}` : "") +
      `<br>${ok(c4)} Дүүжин хөндий Δ ≥ 100 м үүссэн (20)` + (st.cs.length ? ` — Δ<sub>max</sub> = ${nf(dmx, 0)} м` : "") + `<br>${ok(c5)} Дулаан ёроолд ≥ 2 чулуулгийн элэгдлийг харьцуулсан (20)` +
      `<br>Лавлах: τ_b ≈ 50–150 кПа; хөндийн мөсөн гол 10–200 м/жил; элэгдэл 0.1–10 мм/жил (Халлет, 1996), Аляскийн хурдан мөсөн голд 10–100; ` +
      `голын хөндий b ≈ 1, мөсөн голын тэвш b ≈ 1.5–2.5 (Граф, 1970); Йосемитын Брайдалвейл дүүжин хөндий ≈ 190 м.`);
    X.step(5);
  }
  const btn = () => X.act("run", { n: st.run ? "Зогсоох" : "Мөстлөг эхлүүлэх", icon: st.run ? "pause" : "play", on: st.run });
  const iceBtn = () => X.act("ice", { n: st.ice ? "Мөс нуух" : "Мөс харуулах", icon: "eye", on: !st.ice });
  return {
    title: "Мөсөн голын элэгдэл: урсгал, үрэлт, U хөндий, дүүжин хөндий",
    goal: "Мөсний <b>зузаан</b>, <b>налуу</b>, ёроолын дулааны горим ба чулуулгаас мөсний хурд (Гленийн хууль + гулсалт), <b>үрэлт ба зулгаралтын</b> хурдыг тооцож, " +
      "V хөндий <b>U хэлбэрийн тэвш</b> болох, <b>цирк</b> гүнзгийрэх, нимгэн цутгалаас <b>дүүжин хөндий</b> үүсэхийг загварчлах.",
    kit: ["Уулын хөндийн 3D загвар 4.8 × 6.4 км (цирк, гол хөндий, цутгал)", "Мөсөн гол (зузаанаар өнгөлсөн)", "Хурд хэмжих 9 гадас (3 жилийн шилжилт)",
      "Хөндлөн огтлолын график (V ↔ U)", "Хурдны профиль ба элэгдлийн түүхийн самбар"],
    theory: "<b>Ёроолын шүргэх хүчдэл:</b> τ_b = f·ρ·g·H·sin α (f ≈ 0.65 — хөндийн хэлбэрийн илтгэгч). <b>Гленийн хууль:</b> деформацын хурд u_d = 2A/(n+1)·τ_b<sup>n</sup>·H, n = 3, " +
      "A = 2.4·10⁻²⁴ Па⁻³с⁻¹ (0 °C), −10 °C-д 7 дахин бага. <b>Гулсалт</b> u_b ∝ τ_b² зөвхөн ёроол хайлж ус байхад (дулаан ёроол); хөлдүү ёроол хөдөлгөөнгүй — элэгдэхгүй.<br>" +
      "<b>Элэгдэл (Халлет):</b> E = K·u_b, K ≈ 10⁻⁴: <b>үрэлт</b> (abrasion) — мөсөнд шигдсэн чулуу ёроолыг зүлгэнэ; <b>зулгаралт</b> (plucking) — ан цавтай чулуулгийг мөс хөлдөөж " +
      "сугална. Мөсний урсгал тогтмол үед ёроол гүнзгийрч хана тэлж <b>U тэвш</b> (z ∝ |x|<sup>b</sup>, b ≈ 2) болно; ёроолын хонхор нь Гюйгенсийн зарчмаар бөөрөнхийлөгдөнө.<br>" +
      "<b>Цирк:</b> хөндийн оройд мөс эргэлдэж (эргэх гулсалт) хотгор ухаж, доор нь босго (ригель) үлдэнэ. <b>Дүүжин хөндий:</b> нимгэн цутгал гол мөснөөс удаан элэгдэж, ёроол нь Δ өндөрт " +
      "«дүүжлэгдэнэ». Хугацаа — мөсөн гол байсан нийт хугацаа; K, f, гулсалтын коэффициент — сургалтын утга.",
    safety: "Компьютерийн загвар. Мөсөн гол дээр: ан цав (crevasse) — олсоор холбогдож, муур хадаас, дуулга, мөсний сүх хэрэглэ; цасан гүүрээр бүү яв; мөсөн голын хэлний ойролцоо мөс нурж, " +
      "мөсөн доорх ус гэнэт гарна — хэлний хана руу бүү ойрт; хадан цохионоос чулуу унана.",
    steps: ["«Мөстлөг эхлүүлэх» — хөндий хэрхэн гүнзгийрч, тэлэхийг ажиглана.", "«Гадас суулгах» — 3 жилийн шилжилтээр мөсний гадаргын хурдыг хэмжинэ; H, α-г өөрчилж давтана.",
      "Эхэнд нь ба хэдэн арван мянган жилийн дараа «Огтлол хэмжих» — b илтгэгчийг харьцуулна.", "U тэвш (b ≥ 1.6) ба дүүжин хөндийг (Δ) «Мөс нуух»-аар харна.",
      "Ёроолын горим (хүйтэн) ба чулуулгийг сольж элэгдлийг харьцуулна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "h", n: "Мөсний зузаан H₀ (анхны V хөндийд)", u: "м", min: 100, max: 500, step: 25, v: 300 },
      { k: "a", n: "Мөсний гадаргын налуу α", u: "°", min: 1, max: 8, step: 0.5, v: 4 },
      { k: "tr", n: "Цутгалын зузаан / гол мөсний", min: 0.3, max: 0.9, step: 0.05, v: 0.5 },
      { k: "base", n: "Ёроолын дулааны горим", opts: BK.map((k) => [k, BASE[k][0]]), v: "warm" },
      { k: "rock", n: "Ёроолын чулуулаг", opts: RK.map((k) => [k, ROCK[k][2]]), v: "gnei" },
      { k: "spd", n: "Загварын хурд", u: "мян. жил/с", opts: [[2, "2 мянган жил/с"], [5, "5 мянган жил/с"], [10, "10 мянган жил/с"]], v: 5 },
    ],
    actions: [{ k: "run", n: "Мөстлөг эхлүүлэх", icon: "play", pri: true }, { k: "stk", n: "Гадас суулгах", icon: "timer" }, { k: "sec", n: "Огтлол хэмжих", icon: "search" },
      { k: "ice", n: "Мөс нуух", icon: "eye" }, { k: "new", n: "Шинэ хөндий", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хөндлөн зай, м", y: "Өндөр (анхны ёроолоос), м", type: "line", series: [{ n: "Анхны V (голын)", c: "#94a3b8" }, { n: "Гол хөндий", c: "#2563eb" },
      { n: "Цутгал", c: "#ea580c" }, { n: "Мөс (гол)", c: "#38bdf8" }, { n: "Мөс (цутгал)", c: "#fdba74" }] },
    cols: ["Хэмжилт", "t, мян. жил", "H, м", "α, °", "τ_b, кПа", "u_s, м/жил", "u_b, м/жил", "E, мм/жил", "b", "Δ, м"],
    view: K.view({ w: 13.4, h: 8.4, target: [-0.7, 1.3, 0], dir: [0, 0.82, 1] }),
    reset() { st.seed = seed0(); st.run = false; st.t = 0; st.acc = 0; st.hist = []; st.stk = []; st.cs = []; st.sk = null; st.ice = true; st.n = 0; ani = 1; X.clearRows(); X.result(null); btn(); iceBtn();
      seedTerrain(); build(); placeL(); chart(); board(); },
    onParam(k) {
      if (k === "spd") return; reQ(); dirty = true; chart(); board();
      if (k === "h" || k === "a") X.step(1); else if (k === "base" || k === "rock") X.step(4);
    },
    onAction(k) {
      if (k === "run") { if (st.t >= TMAX || -cm.zmin >= DMAX) { X.note("Хязгаарт хүрсэн — «Шинэ хөндий»", true); return; } st.run = !st.run; btn(); X.step(0); }
      else if (k === "stk") measure();
      else if (k === "sec") section();
      else if (k === "ice") { st.ice = !st.ice; ice.mesh.visible = st.ice; iceBtn(); if (!st.ice) X.step(3); }
      else if (k === "new") { st.seed = seed0(); st.run = false; st.t = 0; st.acc = 0; st.hist = []; st.sk = null; ani = 1; btn(); seedTerrain(); build(); placeL(); chart(); board();
        X.note("Шинэ (мөсгүй, голын) V хөндий"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!T3) return;
      if (st.run) { st.acc += dt * (+P.spd || 5) * 1000; const y = Math.floor(st.acc); st.acc -= y; if (y > 0) adv(y); }
      if (ani < 1) { ani = Math.min(1, ani + dt / 2.5); stakes(); }
      if (dirty && (upT += dt) > 0.4) { upT = 0; build(); }
      if ((chT += dt) > 0.5 && st.run) { chT = 0; chart(); board(); }
      debris(dt);
    },
    read: () => { const s = shape(PM, cm), E = kE() * cm.ub * 1000, rk = ROCK[P.rock], ea = KA * rk[0] * cm.ub * 1000, cq = cirq();
      return [["Мөстэй байсан хугацаа", nf(st.t / 1000, 1), "мян. жил"], ["Мөсний зузаан H (гол)", nf(cm.Hc, 0), "м"], ["Ёроолын хүчдэл τ_b", nf(cm.tau / 1000, 0), "кПа"],
        ["Гадаргын хурд u_s", nf(cm.ub + cm.ud, 1), "м/жил"], ["Гулсалт u_b", nf(cm.ub, 1), "м/жил"], ["Элэгдэл E", nf(E, 2), "мм/жил"],
        ["Үрэлт / зулгаралт", `${nf(ea, 2)} / ${nf(E - ea, 2)}`, "мм/жил"], ["Гүнзгийрэлт D", nf(-cm.zmin, 0), "м"], ["Хэлбэрийн илтгэгч b", Number.isFinite(s.b) ? nf(s.b, 2) : "—"],
        ["Дүүжин хөндий Δ", nf(hang(), 0), "м"], ["Циркийн хотгор", cq > 1 ? nf(cq, 0) : "—", cq > 1 ? "м" : ""]]; },
    busy: () => st.run,
    snap: () => pack({ seed: st.seed, run: st.run ? 1 : 0, t: st.t, pm: Array.from(PM), pt: Array.from(PT), hist: st.hist, stk: st.stk, cs: st.cs, sk: st.sk, ice: st.ice ? 1 : 0, n: st.n }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; seedTerrain();
      const ar = (v, Z) => { if (Array.isArray(v) && v.length === NP) for (let i = 0; i < NP; i++) Z[i] = r2(num(v[i], -DMAX - 400, P0[i], P0[i])); };
      ar(s.pm, PM); ar(s.pt, PT); st.t = Math.round(num(s.t, 0, TMAX, 0)); st.run = !!s.run && st.t < TMAX; st.ice = s.ice !== 0; st.n = Math.round(num(s.n, 0, 1e6, 0)); st.acc = 0;
      st.hist = rows(s.hist, 160, 3).map((r) => r.slice(0, 3).map((v) => num(v, 0, 1e4, 0)));
      st.stk = rows(s.stk, 30, 10).map((r) => r.slice(0, 10).map((v, i) => (i === 8 ? oneOf(v, [0, 1, 2], 0) : i === 9 ? oneOf(v, [0, 1, 2, 3], 1) : num(v, 0, 1e5, 0))));
      st.cs = rows(s.cs, 30, 8).map((r) => r.slice(0, 8).map((v) => num(v, -1e4, 1e5, 0)));
      const k = s.sk; st.sk = Array.isArray(k) && k.length === 3 && Array.isArray(k[2]) && k[2].length === SN ? [num(k[0], -HW, 0, -100), num(k[1], 0, HW, 100), k[2].map((v) => num(v, 0, 5000, 0))] : null;
      ani = 1; reQ(); btn(); iceBtn(); build(); placeL(); chart(); board();
    },
    dispose() { for (const [L0] of LB) L0.show(false); },
  };
};

/* ======================= karst — карстын гадарга ба уусалт ======================= */
// Уайт (1984): D (мм/мян.жил) = R·C_eq/ρ — R урсац (Тюрк), C_eq — CaCO₃-ийн тэнцвэрийн уусалт (CO₂, T); хотгорт ус төвлөрч уусалт 2–6 дахин хурдан.
M.karst = (X, K, B, G) => {
  const NG = G.low ? 73 : 97, CL = 4800 / (NG - 1), AT = [1.1, 0, 0.2], TMX = 2e6, SZ = 8.6, HXk = 3.2;
  const TYP = { dol: "Доолин (карстын хотгор)", uva: "Увал (нийлсэн доолин)", pol: "Полье (хавтгай ёроолт том хотгор)", pon: "Понор (гол живэх нүх)", spr: "Карстын булаг",
    cav: "Агуйн ам", hum: "Үлдэц толгод (хум)" }, TK = Object.keys(TYP), ROCK = { lime: [1, "Цэвэр шохойн чулуу"], dolo: [0.45, "Доломит"], marl: [0.25, "Мергель (шаварлаг)"] };
  const CO2 = [[0.0004, "Агаарын (0.04 %)"], [0.003, "Нимгэн хөрс (0.3 %)"], [0.01, "Ойн хөрс (1 %)"], [0.03, "Халуун чийглэг хөрс (3 %)"]];
  const P = X.p, zg = grid(NG, NG, 0, CL), Z0 = new Float32Array(NG * NG), FO = new Float32Array(NG * NG);
  const st = { seed: seed0(), run: false, t: 0, dc: 0, sites: [], ans: [], ms: [], mo: [], ug: false, n: 0 };
  let T3 = null, upT = 1, dirty = true, mk = null, stream = null;
  const turc = () => { const T0 = +P.T, Pm = +P.p, L = 300 + 25 * T0 + 0.05 * T0 ** 3; return Math.min(Pm, Pm / Math.sqrt(0.9 + (Pm / Math.max(50, L)) ** 2)); };
  const ceq = () => 50 * Math.cbrt(+P.co2 / 3.16e-4) * (1 + 0.017 * (25 - +P.T)) * ROCK[P.rock][0]; // мг/л ≈ г/м³ (сургалтын ойролцоо томьёо)
  const runoff = () => Math.max(0, +P.p - turc()), den = () => runoff() / 1000 * ceq() / 2.7; // мм/мян.жил
  /* ---- газрын гадарга: суурь карст + полье, увал, доолин, хум, хөндий ---- */
  function features() {
    const R = rx(hash(st.seed, 31)), u = (a, b) => a + (b - a) * R(), S = [];
    const pi = u(0.38, 0.55) * NG, pj = u(0.3, 0.42) * NG; S.push({ t: "pol", i: pi, j: pj, a: 1100 / CL, b: 600 / CL, d: 35 });
    S.push({ t: "hum", i: pi + 0.25 * 1100 / CL, j: pj - 0.1 * 600 / CL, r: 90 / CL, d: -22 });
    S.push({ t: "pon", i: pi + 0.92 * 1100 / CL, j: pj + 0.25 * 600 / CL, r: 70 / CL, d: 18 });
    const ui = u(0.12, 0.25) * NG, uj = u(0.6, 0.75) * NG; S.push({ t: "uva", i: ui, j: uj, r: 200 / CL, d: 22, lobes: [[-1.1, 0.2], [0.2, -0.6], [1.0, 0.5]].map(([a, b]) => [ui + a * 200 / CL, uj + b * 200 / CL]) });
    S.push({ t: "dol", i: u(0.72, 0.88) * NG, j: u(0.12, 0.3) * NG, r: 170 / CL, d: 20 }); S.push({ t: "dol", i: u(0.15, 0.3) * NG, j: u(0.12, 0.3) * NG, r: 110 / CL, d: 12 });
    const si = u(0.7, 0.85) * NG; S.push({ t: "spr", i: si, j: NG - 8, r: 50 / CL, d: 4 }); S.push({ t: "cav", i: si - u(9, 14), j: NG - 10.5, r: 40 / CL, d: 5 });
    const ord = S.map((_, q) => q); for (let q = ord.length - 1; q > 0; q--) { const r = Math.floor(R() * (q + 1)); [ord[q], ord[r]] = [ord[r], ord[q]]; }
    ord.forEach((q, n) => { S[q].no = n + 1; }); return S;
  }
  function seedTerrain() {
    const b = terrain(st.seed, { n: NG, kind: "karst", cell: CL }), gs = gstats(b); st.sites = features();
    for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) { const k = j * NG + i; let z = 1100 + (b.a[k] - gs.min) / ((gs.max - gs.min) || 1) * 110, f = 0.15;
      z -= 70 * sstep(NG - 16, NG - 4, j) + 8 * Math.sin(i / NG * 9); // өмнөд захын голын хөндий
      for (const s of st.sites) { const dx = i - s.i, dy = j - s.j;
        if (s.t === "pol") { const r = Math.hypot(dx / s.a, dy / s.b); if (r < 1.25) { const w = 1 - sstep(0.85, 1.25, r); z = lerp(z, 1100 + 8 + 3 * Math.sin(i * 0.7), w); f = Math.max(f, 0.6 * w); } }
        else if (s.t === "uva") for (const [a, c] of s.lobes) { const g = Math.exp(-(((i - a) ** 2 + (j - c) ** 2) / (s.r * s.r))); z -= s.d * g; f = Math.max(f, g); }
        else { const g = Math.exp(-((dx * dx + dy * dy) / (s.r * s.r))); z -= s.d * g; if (s.t !== "hum") f = Math.max(f, s.t === "dol" ? g : 0.4 * g); } }
      Z0[k] = z; FO[k] = f; }
  }
  // уусалт: хотгорын төвд FO = 1 → 5 дахин хурдан (ус төвлөрнө), налууд 1×
  function build() {
    const a = zg.a, dc = st.dc / 1000; for (let k = 0; k < a.length; k++) a[k] = Z0[k] - dc * (1 + 4 * FO[k] * FO[k]);
    if (!T3) T3 = G.terrain(zg, { size: SZ, hx: HXk, at: AT, color: colorFn, lift: 0.12, zref: 880, tag: "Карстын өндөрлөг 4.8 × 4.8 км" }); else T3.set(zg);
    dirty = false;
  }
  const colorFn = (z, i, j) => { const k = j * NG + i, f = FO[k], s = 1 - sstep(1090, 1130, z); let c = [126 + 20 * sstep(1180, 1230, z), 150 - 10 * sstep(1180, 1230, z), 92];
    c = [lerp(c[0], 202, 0.35 * sstep(1140, 1200, z)), lerp(c[1], 198, 0.35 * sstep(1140, 1200, z)), lerp(c[2], 184, 0.35 * sstep(1140, 1200, z))]; // шохойн чулуун ил хад
    if (f > 0.35) { const t = sstep(0.35, 0.8, f); c = [lerp(c[0], 160, t), lerp(c[1], 84, t), lerp(c[2], 52, t)]; } // терра росса
    return s > 0.5 && f < 0.3 ? [lerp(c[0], 104, s), lerp(c[1], 140, s), lerp(c[2], 80, s)] : c; };
  const wx = (i) => AT[0] - SZ / 2 + SZ * i / (NG - 1), wz = (j) => AT[2] - SZ / 2 + SZ * j / (NG - 1), wy = (z) => AT[1] + T3.yOf(z);
  /* ---- 3D: тэмдэг, гол, агуй, усны урсгал ---- */
  let LB = [];
  function marks() {
    if (!LB.length) LB = st.sites.map(() => K.label("0", [0, 0, 0])); st.sites.forEach((s, q) => LB[q].set(String(s.no)).at([wx(s.i), wy(GK.bil(zg, s.i, s.j)) + 0.45, wz(s.j)]));
    const pol = st.sites.find((s) => s.t === "pol"), pon = st.sites.find((s) => s.t === "pon"), spr = st.sites.find((s) => s.t === "spr");
    const sp = [[pol.i - 0.3 * pol.a, 0], [pol.i - 0.35 * pol.a, pol.j - 1.6 * pol.b], [pol.i - 0.2 * pol.a, pol.j - 0.9 * pol.b], [pol.i + 0.3 * pol.a, pol.j - 0.1 * pol.b], [pon.i, pon.j]];
    if (!stream) stream = T3.line(sp, "#2563eb", { r: 0.03 }); else stream.set(sp); st.path = { sp, cave: [[pon.i, pon.j], [(pon.i + spr.i) / 2 + 3, (pon.j + spr.j) / 2], [spr.i, spr.j]],
      out: [[spr.i, spr.j], [spr.i + 2, NG - 1]] };
    const zp = GK.bil(zg, pon.i, pon.j) - 25, zs = GK.bil(zg, spr.i, spr.j) - 1, cv = []; for (let q = 0; q <= 16; q++) { const t = q / 16, i = lerp(pon.i, spr.i, t) + 4 * Math.sin(t * Math.PI * 2),
      j = lerp(pon.j, spr.j, t);
      cv.push([wx(i), wy(lerp(zp, zs, t) - 12 * Math.sin(t * Math.PI)), wz(j)]); } st.cv = cv; CAVE.set(cv); CAVE.mesh.visible = st.ug;
  }
  const CAVE = K.trace(16, "#f59e0b", 0.06, { glow: false }), NW_ = G.low ? 60 : 120, WP = G.parts(NW_, { size: 0.07, color: "#38bdf8" }), wt = new Float32Array(NW_), VR = KIT.rng(17);
  for (let n = 0; n < NW_; n++) wt[n] = VR();
  function water(dt) {
    if (!T3 || !st.path) return; const sp = st.path.sp, cv = st.cv, sl = sp.length - 1;
    for (let n = 0; n < NW_; n++) { wt[n] = (wt[n] + dt * 0.08) % 1; const t = wt[n]; let x, y, z;
      if (t < 0.55) { const u = t / 0.55 * sl, q = Math.min(sl - 1, Math.floor(u)), f = u - q, i = lerp(sp[q][0], sp[q + 1][0], f), j = lerp(sp[q][1], sp[q + 1][1], f); x = wx(i); z = wz(j);
        y = wy(GK.bil(zg, i, j)) + 0.04; }
      else if (t < 0.9) { if (!st.ug) { WP.hide(n); continue; } const u = (t - 0.55) / 0.35 * (cv.length - 1), q = Math.min(cv.length - 2, Math.floor(u)), f = u - q; x = lerp(cv[q][0], cv[q + 1][0], f);
        y = lerp(cv[q][1], cv[q + 1][1], f); z = lerp(cv[q][2], cv[q + 1][2], f); }
      else { const o = st.path.out, f = (t - 0.9) / 0.1, i = lerp(o[0][0], o[1][0], f), j = lerp(o[0][1], o[1][1], f); x = wx(i); z = wz(j); y = wy(GK.bil(zg, i, j)) + 0.04; }
      WP.set(n, x, y, z); }
    WP.flush();
  }
  function under(b) { st.ug = b; const m = T3.mesh.material; m.transparent = b; m.opacity = b ? 0.35 : 1; m.depthWrite = !b; m.needsUpdate = true; CAVE.mesh.visible = b;
    X.act("ug", { n: b ? "Газрын гадарга" : "Газар доор харах", icon: "eye", on: b }); }
  function pick() { const s = st.sites.find((q) => q.no === +P.site); if (!s || !T3) return; if (mk) mk.parent?.remove(mk); mk = T3.mark(s.i, s.j, "#f97316", 1.4); return s; }
  /* ---- хэмжилт ---- */
  function chart() { const pts = st.ms.map((r) => [r[3], r[5]]); X.plotSet(0, pts); const c = ceq(), ln = []; for (let R0 = 0; R0 <= 2000; R0 += 100) ln.push([R0, R0 / 1000 * c / 2.7]); X.plotSet(1, ln); }
  function measD() {
    const R0 = runoff(), D = den(); st.n++; st.ms.push([st.n, +P.p, +P.T, r1k(R0), +P.co2, r1k(D), Object.keys(ROCK).indexOf(P.rock)]); if (st.ms.length > 30) st.ms.shift();
    X.row([`Уусалт ${st.n}`, nf(+P.p, 0), nf(+P.T, 0), nf(R0, 0), CO2.find((q) => q[0] === +P.co2)?.[1].split(" (")[0] || "—", nf(ceq(), 0), nf(D, 1), "—"]); chart(); X.step(1);
  }
  const r1k = (v) => Math.round(v * 10) / 10;
  function morph() {
    const s = pick(); if (!s) return; if (!["dol", "uva", "pol"].includes(s.t) && s.t !== "pon") { X.note(`№${s.no} — хаалттай хотгор биш (хэмжих зүйлгүй)`, true); return; }
    const F = fill(zg), i0 = Math.round(s.i), j0 = Math.round(s.j), seen = new Uint8Array(NG * NG), stk = [j0 * NG + i0]; let n = 0, dmax = 0, sinks = 0;
    while (stk.length) { const k = stk.pop(); if (seen[k]) continue; const d = F.a[k] - zg.a[k]; if (d < 0.5) continue; seen[k] = 1; n++; dmax = Math.max(dmax, d); const i = k % NG, j = (k / NG) | 0;
      let lo = true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= NG || jj >= NG) continue; const m = jj * NG + ii;
        if (zg.a[m] < zg.a[k]) lo = false; if (!seen[m]) stk.push(m); }
      if (lo) sinks++; }
    if (!n) { X.note("Энд хаалттай хотгор олдсонгүй", true); return; }
    const A = n * CL * CL, Dm = 2 * Math.sqrt(A / Math.PI), cls = Dm > 1400 ? "pol" : Dm > 550 || sinks > 1 ? "uva" : "dol"; st.n++;
    st.mo.push([st.n, s.no, Math.round(Dm), r1k(dmax), sinks, TK.indexOf(cls)]); if (st.mo.length > 30) st.mo.shift();
    X.row([`Хотгор №${s.no}`, "—", "—", "—", "—", `Ø ${nf(Dm, 0)} м`, `гүн ${nf(dmax, 0)} м`, TYP[cls].split(" (")[0]]);
    X.note(`№${s.no}: голч ≈ ${nf(Dm, 0)} м, гүн ${nf(dmax, 1)} м, ёроолын нүх ${sinks} → ${TYP[cls]}`); X.step(3);
  }
  function ident() {
    const s = pick(); if (!s) return; if (P.ans === "none") { X.note("«Таны хариулт»-аас хэлбэрийг сонгоно уу", true); return; }
    const okk = P.ans === s.t; st.ans = st.ans.filter((r) => r[0] !== s.no); st.ans.push([s.no, TK.indexOf(P.ans), okk ? 1 : 0]);
    X.row([`Тэмдэг №${s.no}`, "—", "—", "—", "—", "—", "—", `${TYP[P.ans].split(" (")[0]} ${ok(okk)}`]); X.note(okk ? "Зөв" : "Буруу — 3D дээр хэлбэр, байрлалыг нь дахин ажиглаарай", !okk); X.step(2);
  }
  function score() {
    const ps = new Set(st.ms.map((r) => r[1])), cs = new Set(st.ms.map((r) => r[4])), ts = new Set(st.ms.map((r) => r[2])), c1 = ps.size >= 3 && cs.size >= 2, c2 = ts.size >= 2;
    const nOk = st.ans.filter((r) => r[2]).length, c3 = nOk >= 6, cl = new Set(st.mo.map((r) => r[5])), c4 = st.mo.length >= 3 && cl.size >= 2, c5 = st.t >= 5e5;
    const sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + Math.round(30 * Math.min(nOk, 8) / 8) + (c4 ? 20 : 0) + (c5 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Уусалтын хурдыг ≥ 3 хур тунадас, ≥ 2 CO₂ түвшинд хэмжсэн (25)<br>${ok(c2)} Температурын нөлөөг (хүйтэнд CO₂ илүү уусна) харьцуулсан (15)` +
      `<br>${ok(c3)} Карстын хэлбэр ${nOk}/8 зөв тодорхойлсон (≥ 6; ${Math.round(30 * Math.min(nOk, 8) / 8)}/30)<br>${ok(c4)} ≥ 3 хотгорын голч, гүнийг хэмжиж ≥ 2 ангилалд хуваасан (20)` +
      `<br>${ok(c5)} Гадаргын хувьслыг ≥ 500 мянган жил загварчилсан (10)<br>Лавлах: карстын денудаци 10–100 мм/мян.жил (Уайт, 1984; Форд ба Уильямс, 2007); доолин 10–1000 м, ` +
      `увал — нийлсэн доолин, полье — км хэмжээний хавтгай ёроолтой хотгор (Динарын карст); C_eq ≈ 50–300 мг/л CaCO₃.`); X.step(5);
  }
  const btn = () => X.act("run", { n: st.run ? "Зогсоох" : "Уусалт эхлүүлэх", icon: st.run ? "pause" : "play", on: st.run });
  const init = () => { seedTerrain(); build(); marks(); pick(); chart(); };
  return {
    title: "Карст: доолин, увал, полье, агуй, живэх гол — уусалтын хурд",
    goal: "Карстын өндөрлөгийн 3D гадарга дээр <b>доолин, увал, полье, понор, агуй, булаг</b>-ийг тодорхойлж, хотгорыг голч, гүнээр нь ангилах; хур тунадас, температур, хөрсний CO₂-оос " +
      "<b>уусалтын хурд</b> (Уайтын тэгшитгэл) хэрхэн хамаарахыг тооцож, гадаргын хувьслыг загварчлах.",
    kit: ["Карстын өндөрлөг 4.8 × 4.8 км (8 дугаартай цэг)", "Живэх гол, газар доорх агуй, карстын булаг", "Уусалтын тооцоо (Тюрк, Уайт)", "Хотгорын морфометр (дүүргэх аргаар)"],
    theory: "<b>Уусалт:</b> CaCO₃ + H₂O + CO₂ ⇄ Ca²⁺ + 2HCO₃⁻ — хөрсний CO₂ их, ус хүйтэн байх тусам уусах чадвар C_eq өсдөг. <b>Уайт (1984):</b> D = R·C_eq/ρ (R — урсац = P − ET, " +
      "ET-г Тюркийн томьёогоор: ET = P/√(0.9 + P²/L²), L = 300 + 25T + 0.05T³). Хотгорын төвд ус цугларч уусалт хэд дахин хурдан тул <b>доолин</b> гүнзгийрч, нийлээд <b>увал</b>, " +
      "тектоник хотгортой хослон <b>полье</b> болно. Гол <b>понороор</b> живж, <b>агуйгаар</b> урсаад <b>булгаар</b> гарна. C_eq-ийн томьёо, хотгорын төвлөрлийн илтгэгч — сургалтын ойролцоо утга.",
    safety: "Компьютерийн загвар. Агуйд: дуулга, 3 гэрлийн эх үүсвэр, олс, хамтрагчтай; бороо орох үед агуй, понор гэнэт усанд автана; доолины ирмэг нурж болно; " +
      "карстын ус бохирдолд маш эмзэг — хог, бохир усыг хотгорт бүү хая.",
    steps: ["Уур амьсгалыг (P, T, CO₂) өөрчилж «Уусалт хэмжих» — D-г графикт харьцуулна.", "Тэмдэг сонгож, «Таны хариулт»-аар хэлбэрийг нь «Тодорхойлох» (8 цэг).",
      "«Газар доор харах» — живэх гол, агуй, булгийн холбоог ажиглана.", "Хотгорт «Хотгор хэмжих» — голч, гүнээр доолин/увал/польег ангилна.", "«Уусалт эхлүүлэх» — ≥ 500 мянган жил загварчилна.", "«Дүгнэлт»."],
    params: [
      { k: "p", n: "Жилийн хур тунадас P", u: "мм", min: 200, max: 2500, step: 50, v: 1200 }, { k: "T", n: "Жилийн дундаж температур", u: "°C", min: -2, max: 28, step: 1, v: 10 },
      { k: "co2", n: "Хөрсний CO₂", opts: CO2, v: 0.01 }, { k: "rock", n: "Чулуулаг", opts: Object.entries(ROCK).map(([k, v]) => [k, v[1]]), v: "lime" },
      { k: "site", n: "Тэмдэг №", opts: [1, 2, 3, 4, 5, 6, 7, 8].map((q) => [q, `№${q}`]), v: 1 }, { k: "ans", n: "Таны хариулт", opts: [["none", "— сонгоогүй —"], ...TK.map((k) => [k, TYP[k]])], v: "none" },
      { k: "spd", n: "Загварын хурд", opts: [[20, "20 мян. жил/с"], [50, "50 мян. жил/с"], [100, "100 мян. жил/с"]], v: 50 },
    ],
    actions: [{ k: "ms", n: "Уусалт хэмжих", icon: "drop", pri: true }, { k: "idf", n: "Тодорхойлох", icon: "tag" }, { k: "mo", n: "Хотгор хэмжих", icon: "search" },
      { k: "ug", n: "Газар доор харах", icon: "eye" }, { k: "run", n: "Уусалт эхлүүлэх", icon: "play" }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Урсац R, мм/жил", y: "Денудаци D, мм/мян.жил", type: "both", series: [{ n: "Хэмжсэн", c: "#dc2626" }, { n: "Уайт (одоогийн CO₂, T)", c: "#2563eb" }] },
    cols: ["Хэмжилт", "P, мм", "T, °C", "R, мм", "CO₂", "C_eq, мг/л", "D, мм/мян.жил", "Хэлбэр"],
    view: K.view({ w: 10.4, h: 7.6, target: [0.9, 0.7, 0.2], dir: [0, 1.0, 1] }),
    reset() { st.seed = seed0(); st.run = false; st.t = 0; st.dc = 0; st.ans = []; st.ms = []; st.mo = []; st.n = 0; X.clearRows(); X.result(null); btn(); init(); under(false); },
    onParam(k) { if (k === "site") pick(); else if (k === "p" || k === "T" || k === "co2" || k === "rock") chart(); },
    onAction(k) {
      if (k === "ms") measD(); else if (k === "idf") ident(); else if (k === "mo") morph(); else if (k === "ug") { under(!st.ug); X.step(2); }
      else if (k === "run") { if (st.t >= TMX || st.dc >= 4e4) { X.note("Хязгаарт хүрсэн — «Шинэ газар»", true); return; } st.run = !st.run; btn(); X.step(4); }
      else if (k === "new") { st.seed = seed0(); st.run = false; st.t = 0; st.dc = 0; st.ans = []; btn(); init(); under(st.ug); X.note("Шинэ карстын өндөрлөг — тэмдгийн дугаар солигдсон"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05); if (!T3) return;
      if (st.run) { const y = dt * (+P.spd || 50) * 1000; st.t = Math.min(TMX, Math.round(st.t + y)); st.dc = Math.min(4e4, r1k(st.dc + den() * y / 1000)); dirty = true;
        if (st.t >= TMX || st.dc >= 4e4) { st.run = false; btn(); X.note("Загварын хязгаар (2 сая жил эсвэл 40 м уусалт) — «Шинэ газар»"); } }
      if (dirty && (upT += dt) > 0.3) { upT = 0; build(); for (let q = 0; q < LB.length; q++) { const s = st.sites[q]; LB[q].at([wx(s.i), wy(GK.bil(zg, s.i, s.j)) + 0.45, wz(s.j)]); } }
      water(dt);
    },
    read: () => [["Хугацаа", nf(st.t / 1000, 0), "мян. жил"], ["Ууршилт ET (Тюрк)", nf(turc(), 0), "мм/жил"], ["Урсац R", nf(runoff(), 0), "мм/жил"], ["C_eq (CaCO₃)", nf(ceq(), 0), "мг/л"],
      ["Денудаци D", nf(den(), 1), "мм/мян.жил"], ["Нийт уусалт (налуу)", nf(st.dc / 1000, 1), "м"], ["Доолины төв (×5)", nf(st.dc / 200, 1), "м"], ["Зөв тодорхойлсон", `${st.ans.filter((r) => r[2]).length}/8`]],
    busy: () => st.run,
    snap: () => pack({ seed: st.seed, run: st.run ? 1 : 0, t: st.t, dc: st.dc, ans: st.ans, ms: st.ms, mo: st.mo, ug: st.ug ? 1 : 0, n: st.n }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.t = Math.round(num(s.t, 0, TMX, 0)); st.dc = num(s.dc, 0, 4e4, 0); st.run = !!s.run && st.t < TMX;
        st.n = Math.round(num(s.n, 0, 1e6, 0));
      st.ans = rows(s.ans, 8, 3).map((r) => [Math.round(num(r[0], 1, 8, 1)), Math.round(num(r[1], 0, TK.length - 1, 0)), r[2] ? 1 : 0]);
      st.ms = rows(s.ms, 30, 7).map((r) => r.slice(0, 7).map((v) => num(v, -50, 1e5, 0))); st.mo = rows(s.mo, 30, 6).map((r) => r.slice(0, 6).map((v) => num(v, 0, 1e5, 0)));
      btn(); init(); under(s.ug === 1);
    },
    dispose() { for (const L0 of LB) L0.show(false); },
  };
};

/* ======================= glform — мөсөн гол ухарсны дараах гадарга ======================= */
// Орон нутгийн координат: u — мөсний урсгалын дагуу (0 — цирк, 0.7 — төгсгөлийн морен), v — хөндлөн; газрыг санамсаргүй 8 чиглэлийн аль нэгээр эргүүлнэ.
M.glform = (X, K, B, G) => {
  const NG = G.low ? 73 : 97, CL = 6000 / (NG - 1), AT = [1.2, 0, 0.1], SZ = 8.4, HXg = 1.2;
  const TYP = { trough: "Тэвш (U) хөндий", cirque: "Цирк", lat: "Хажуугийн морен", term: "Төгсгөлийн морен", ground: "Ёроолын морен", drum: "Друмлин", esker: "Эскер", kame: "Кам",
    outw: "Урсгал тал (зандр)", kettle: "Тогоо нуур (кеттл)" }, TK = Object.keys(TYP);
  const AZ = [[0, "Хойд зүг рүү"], [45, "Зүүн хойд зүг рүү"], [90, "Зүүн зүг рүү"], [135, "Зүүн өмнөд зүг рүү"], [180, "Өмнөд зүг рүү"], [225, "Баруун өмнөд зүг рүү"], [270, "Баруун зүг рүү"],
    [315, "Баруун хойд зүг рүү"]];
  const LNS = { along: "A–B: урсгалын дагуу (друмлин)", across: "C–D: тэвш хөндийг хөндлөн", arc: "E–F: төгсгөлийн моренийг хөндлөн" };
  const P = X.p, zg = grid(NG, NG, 0, CL), KT = new Uint8Array(NG * NG), st = { seed: seed0(), az: 180, ans: [], fl: [], pr: [], rev: false, rmax: 0 };
  let T3 = null, DR = [], SITES = [], mk = null, ln = null, LB = [];
  const gau = (x, s) => Math.exp(-(x * x) / (s * s));
  const toUV = (i, j) => { const x = i / (NG - 1) - 0.5, y = j / (NG - 1) - 0.5, a = st.az * D2R, dx = Math.sin(a), dy = -Math.cos(a); return [0.5 + x * dx + y * dy - 0.12, -x * dy + y * dx]; };
  const toIJ = (u, v) => { const a = st.az * D2R, dx = Math.sin(a), dy = -Math.cos(a), w = u + 0.12 - 0.5, x = w * dx - v * dy, y = w * dy + v * dx; return [(x + 0.5) * (NG - 1), (y + 0.5) * (NG - 1)]; };
  function elev(u, v, NZ) { const n = NZ.fbm(u * 6, v * 6, { oct: 4 }), r = Math.hypot((u - 0.5) * 1.15, v);
    let z = 1150 - 260 * u + 25 * n, kt = 0; const mtn = 1 - sstep(0.3, 0.5, u); z += mtn * (650 + 120 * n);
    const tw = sstep(0.0, 0.08, u) * (1 - sstep(0.42, 0.56, u)); z -= tw * 520 * Math.max(0, 1 - (Math.abs(v) / 0.13) ** 2.3) * mtn ** 0.3;
    z -= 170 * gau(Math.hypot(u - 0.06, v), 0.07) * (1 - sstep(0.0, 0.02, -u + 0.0)); // цирк
    z += 34 * gau(Math.abs(v) - 0.135, 0.014) * sstep(0.18, 0.3, u) * (1 - sstep(0.5, 0.56, u)); // хажуу морен
    if (u > 0.45) { z += 38 * gau(r - 0.21, 0.016) * sstep(0.45, 0.52, u); if (r < 0.2) z += 5 * NZ.n2(u * 70, v * 70); } // төгсгөлийн, ёроолын морен
    for (const d of DR) { const du = u - d[0], dv = v - d[1]; z += 17 * gau(du, du < 0 ? 0.022 : 0.05) * gau(dv, 0.014); }
    z += 13 * gau(v - (0.05 + 0.025 * Math.sin(u * 55)), 0.006) * sstep(0.5, 0.53, u) * (1 - sstep(0.66, 0.69, u)); // эскер
    z += 26 * gau(Math.hypot(u - 0.47, v + 0.17), 0.022); // кам
    if (r > 0.23 && u > 0.5) { z = lerp(z, 1150 - 260 * u + 4 * n, sstep(0.23, 0.27, r)); } // урсгал тал
    for (const [ku, kv] of [[0.8, -0.05], [0.84, 0.12], [0.62, 0.15]]) { const g = gau(Math.hypot(u - ku, v - kv), 0.014); if (g > 0.35) kt = 1; z -= 11 * g; }
    return [z, kt]; }
  function seedLand() {
    const R = rx(hash(st.seed, 41)); st.az = AZ[Math.floor(R() * 8)][0]; DR = []; for (let q = 0; q < 8; q++) DR.push([0.56 + 0.1 * R(), -0.13 + 0.1 * R()]);
    const NZ = noise(hash(st.seed, 43)); for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++) { const [u, v] = toUV(i, j), [z, k] = elev(u, v, NZ); zg.a[j * NG + i] = z; KT[j * NG + i] = k; }
    SITES = [["trough", 0.28, 0], ["cirque", 0.06, 0], ["lat", 0.4, -0.135], ["term", 0.5 + 0.21 / 1.15, 0], ["ground", 0.58, 0.1], ["drum", DR[0][0], DR[0][1]], ["esker", 0.6, 0.05 + 0.025 * Math.sin(0.6 * 55)],
      ["kame", 0.47, -0.17], ["outw", 0.82, 0.2], ["kettle", 0.8, -0.05]].map(([t, u, v]) => ({ t, u, v }));
    const ord = SITES.map((_, q) => q); for (let q = ord.length - 1; q > 0; q--) { const r = Math.floor(R() * (q + 1)); [ord[q], ord[r]] = [ord[r], ord[q]]; } ord.forEach((q, n) => { SITES[q].no = n + 1; });
    if (!T3) T3 = G.terrain(zg, { size: SZ, hx: HXg, at: AT, color: colorFn, lift: 0.1, tag: "Мөсөн гол ухарсан гадарга 6 × 6 км" }); else T3.set(zg, { rebase: true });
    if (!LB.length) LB = SITES.map(() => K.label("0", [0, 0, 0])); labels(); pick(); line(); iceSet();
  }
  const colorFn = (z, i, j) => { const k = j * NG + i, [u, v] = toUV(i, j); if (KT[k]) return [70, 130, 190]; const r = Math.hypot((u - 0.5) * 1.15, v);
    if (u > 0.5 && r > 0.24) return [176 - 20 * Math.abs(Math.sin(v * 90 + u * 20)), 168, 128]; // зандр: хайрга, салаа гол
    const hi = sstep(1350, 1650, z); return [lerp(108, 132, hi), lerp(138, 126, hi), lerp(80, 116, hi)].map((c, q) => (z > 1850 ? lerp(c, 240, sstep(1850, 1950, z)) : c)); };
  const wx = (i) => AT[0] - SZ / 2 + SZ * i / (NG - 1), wz = (j) => AT[2] - SZ / 2 + SZ * j / (NG - 1), wy = (i, j) => AT[1] + T3.yOf(GK.bil(zg, i, j));
  function labels() { SITES.forEach((s, q) => { const [i, j] = toIJ(s.u, s.v); s.i = clamp(i, 0, NG - 1); s.j = clamp(j, 0, NG - 1);
    LB[q].set(st.rev ? `${s.no}. ${TYP[s.t]}` : String(s.no)).at([wx(s.i), wy(s.i, s.j) + 0.42, wz(s.j)]); }); }
  function pick() { const s = SITES.find((q) => q.no === +P.site); if (!s || !T3) return null; if (mk) mk.parent?.remove(mk); mk = T3.mark(s.i, s.j, "#f97316", 1.3); return s; }
  const ends = () => { const L0 = P.line === "across" ? [[0.3, -0.32], [0.3, 0.32]] : P.line === "arc" ? [[0.6, 0.0], [0.8, 0.0]] : [[DR[0][0] - 0.08, DR[0][1]], [DR[0][0] + 0.1, DR[0][1]]];
    return L0.map(([u, v]) => toIJ(u, v).map((c) => clamp(c, 0, NG - 1))); };
  function line() { const e = ends(); if (!ln) ln = T3.line(e, "#7c3aed", { r: 0.03 }); else ln.set(e); }
  // мөс: ухралт 0 % — төгсгөлийн морен хүртэл, 100 % — мөсгүй
  const ICE = K.field(NG, NG, SZ, SZ, { op: 0.88 }); X.add(ICE.mesh, AT[0], AT[1], AT[2]); X.tag(ICE.mesh, "Мөсөн гол (ухралтын гулсуураар)");
  function iceSet() { const ue = lerp(0.7, -0.05, +P.ret / 100);
    ICE.set((i, j) => { const [u, v] = toUV(i, j), z = zg.a[j * NG + i], r = Math.hypot((u - 0.5) * 1.15, v), inside = u < ue && (Math.abs(v) < 0.15 || r < 0.21) && u > -0.05;
      const th = inside ? 160 * Math.sqrt(Math.max(0, 1 - Math.max(0, u) / Math.max(0.05, ue))) + 10 : 0; return th > 12 ? [T3.yOf(z + th), th > 90 ? "#bae6fd" : "#e0f2fe"] : [T3.yOf(z) - 0.05, "#e0f2fe"]; });
    ICE.mesh.visible = +P.ret < 100; st.rmax = Math.max(st.rmax, +P.ret); }
  function profile_() { const [a, b] = ends(), pr = profile(zg, a, b, 120), pts = pr.map((q) => [Math.round(q.d), Math.round(q.z * 10) / 10]); X.plotSet(0, pts);
    if (!st.pr.includes(P.line)) st.pr.push(P.line); const zs = pts.map((p) => p[1]), rl = Math.max(...zs) - Math.min(...zs);
    X.row([`Профиль ${P.line === "along" ? "A–B" : P.line === "across" ? "C–D" : "E–F"}`, nf(pts[pts.length - 1][0], 0) + " м", nf(rl, 0) + " м", "—"]); X.note(`${LNS[P.line]}: өндрийн зөрүү ${nf(rl, 0)} м`);
      X.step(2); }
  function ident() { const s = pick(); if (!s) return; if (P.ans === "none") { X.note("«Таны хариулт»-аас хэлбэрийг сонгоно уу", true); return; } const okk = P.ans === s.t;
    st.ans = st.ans.filter((r) => r[0] !== s.no); st.ans.push([s.no, TK.indexOf(P.ans), okk ? 1 : 0]); X.row([`Тэмдэг №${s.no}`, "—", "—", `${TYP[P.ans]} ${ok(okk)}`]);
    X.note(okk ? "Зөв" : "Буруу — хэлбэр, байрлал, мөсний хилтэй харьцуулж дахин ажигла", !okk); X.step(1); }
  function flow() { const okk = +P.flow === st.az; st.fl.push(okk ? 1 : 0); if (st.fl.length > 10) st.fl.shift(); X.row(["Урсгалын чиглэл", "—", "—", `${AZ.find((a) => a[0] === +P.flow)[1]} ${ok(okk)}`]);
    X.note(okk ? "Зөв — друмлины мохоо (эгц) үзүүр мөс ирсэн тал руу, шовх сүүл нь урсгалын дагуу" : "Буруу — друмлины эгц ба зөөлөн налууг A–B профилаар харьцуул", !okk); X.step(3); }
  function score() { const nOk = st.ans.filter((r) => r[2]).length, c1 = nOk >= 7, c2 = st.fl.includes(1), c3 = st.pr.length >= 2, c4 = st.rmax >= 80;
    const sc = Math.round(50 * nOk / 10) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0); st.rev = true; labels();
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Мөстлөгийн хэлбэр ${nOk}/10 зөв (≥ 7; ${Math.round(50 * nOk / 10)}/50)<br>${ok(c2)} Мөсний урсгалын чиглэлийг друмлинаар зөв тогтоосон (20)` +
      `<br>${ok(c3)} ≥ 2 профиль зурсан (U хөндий, друмлин/морен) (15)<br>${ok(c4)} Мөсийг ≥ 80 % ухрааж гадаргыг илрүүлсэн (15)<br>Тэмдгүүдийн нэрийг 3D дээр харууллаа. ` +
      `Лавлах: друмлин 250–1000 м урт, 5–50 м өндөр, урт/өргөн 2–7; төгсгөлийн морен — мөсний хамгийн их тархалтын хил; эскер — мөсөн доорх голын хайрган далан; кам — мөсний захын нуурын хурдас.`); X.step(5); }
  return {
    title: "Мөстлөгийн хэлбэрүүд: морен, друмлин, эскер, кам, урсгал тал",
    goal: "Мөсөн гол ухарсны дараах 3D гадарга дээр <b>тэвш хөндий, цирк, хажуу/төгсгөлийн/ёроолын морен, друмлин, эскер, кам, урсгал тал, тогоо нуурыг</b> таньж, " +
      "друмлины хэлбэрээр <b>мөсний урсгалын чиглэлийг</b> тогтоох; профилаар хэлбэрийг хэмжих.",
    kit: ["Мөстлөгийн гадарга 6 × 6 км (10 дугаартай цэг)", "Мөсний ухралтын гулсуур", "A–B, C–D, E–F профиль", "Тэмдэглэгээ (сонгосон цэг)"],
    theory: "<b>Элэгдлийн хэлбэр:</b> цирк — хөндийн оройн аяга хотгор; тэвш (U) хөндий. <b>Хуримтлалын хэлбэр:</b> морен — мөсний ангилагдаагүй хурдас (тилл): <b>хажуугийн</b> — хөндийн дагуу далан, " +
      "<b>төгсгөлийн</b> — мөсний хэлний нум хэлбэрийн далан (хамгийн их тархалт), <b>ёроолын</b> — долгионт тэгш тал. <b>Друмлин</b> — мөсөн доор урсгалын дагуу сунасан зууван толгод: " +
      "мөс ирсэн тал нь эгц, мохоо; сүүл нь зөөлөн. <b>Эскер</b> — мөсөн доорх голын хайрга элсний могой мэт далан. <b>Кам</b> — мөсний захад хуримтлагдсан овоо. <b>Урсгал тал (зандр)</b> — " +
      "морены цаадах хайлсан усны салаа голын хайрган тал. <b>Тогоо нуур</b> — хурдсанд булагдсан мөс хайлж үүссэн хонхор. Хэмжээ — сургалтын ойролцоо утга.",
    safety: "Компьютерийн загвар. Хээрт: морены далан, тогоо нуурын эрэг нурамтгай; мөсөн голын нуур гэнэт хальж үер болно; уулын цаг агаар хурдан муудна — дулаан хувцас, газрын зураг авч яв.",
    steps: ["«Мөсний ухралт»-ыг нэмж мөсийг ухрааж, нээгдэх гадаргыг ажиглана.", "Тэмдэг бүрийг сонгож «Таны хариулт»-аар «Тодорхойлох» (10 цэг).",
      "A–B (друмлин), C–D (хөндий) профилийг «Профиль зурах»-аар харьцуулна.", "Друмлины эгц/зөөлөн налуугаар урсгалын чиглэлийг сонгож «Урсгал шалгах».", "Мөсөн гол хаана хүртэл тархаж байсныг дүгнэнэ.",
        "«Дүгнэлт» — хариу 3D дээр гарна."],
    params: [
      { k: "ret", n: "Мөсний ухралт", u: "%", min: 0, max: 100, step: 5, v: 30 }, { k: "site", n: "Тэмдэг №", opts: Array.from({ length: 10 }, (_, q) => [q + 1, `№${q + 1}`]), v: 1 },
      { k: "ans", n: "Таны хариулт", opts: [["none", "— сонгоогүй —"], ...TK.map((k) => [k, TYP[k]])], v: "none" }, { k: "line", n: "Профилийн шугам", opts: Object.entries(LNS), v: "along" },
      { k: "flow", n: "Мөс аль зүг рүү урссан бэ", opts: AZ, v: 180 },
    ],
    actions: [{ k: "idf", n: "Тодорхойлох", icon: "tag", pri: true }, { k: "pro", n: "Профиль зурах", icon: "search" }, { k: "flw", n: "Урсгал шалгах", icon: "arrow" },
      { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай, м", y: "Өндөр, м", type: "line", series: [{ n: "Профиль", c: "#7c3aed" }] },
    cols: ["Хэмжилт", "Урт", "Өндрийн зөрүү", "Хариулт"],
    view: K.view({ w: 10.6, h: 8.2, target: [1.2, 0.6, 0.1], dir: [0, 1.1, 1] }),
    reset() { st.seed = seed0(); st.ans = []; st.fl = []; st.pr = []; st.rev = false; st.rmax = +P.ret; X.clearRows(); X.result(null); seedLand(); X.plotClear?.(); },
    onParam(k) { if (k === "site") pick(); else if (k === "line") line(); else if (k === "ret") { iceSet(); if (+P.ret >= 80) X.step(0); } },
    onAction(k) { if (k === "idf") ident(); else if (k === "pro") profile_(); else if (k === "flw") flow(); else if (k === "chk") score();
      else if (k === "new") { st.seed = seed0(); st.ans = []; st.fl = []; st.rev = false; seedLand(); X.note("Шинэ газар — дугаар, урсгалын чиглэл солигдсон"); } },
    tick() {},
    read: () => [["Мөсний ухралт", nf(+P.ret, 0), "%"], ["Зөв тодорхойлсон", `${st.ans.filter((r) => r[2]).length}/10`], ["Урсгалын чиглэл", st.fl.includes(1) ? "тогтоосон ✓" : "—"],
      ["Зурсан профиль", String(st.pr.length)], ["Сонгосон тэмдэг", `№${+P.site}`]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, ans: st.ans, fl: st.fl, pr: st.pr, rev: st.rev ? 1 : 0, rmax: st.rmax }),
    load(s) { if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.ans = rows(s.ans, 10, 3).map((r) => [Math.round(num(r[0], 1, 10, 1)), Math.round(num(r[1], 0, TK.length - 1, 0)), r[2] ? 1 : 0]);
      st.fl = (Array.isArray(s.fl) ? s.fl.slice(-10) : []).map((v) => (v ? 1 : 0)); st.pr = (Array.isArray(s.pr) ? s.pr : []).filter((v) => v in LNS).slice(0, 3); st.rev = s.rev === 1;
        st.rmax = num(s.rmax, 0, 100, 0); seedLand(); },
    dispose() { for (const L0 of LB) L0.show(false); },
  };
};

/* ======================= mass — массын шилжилт (туршилтын суурь) ======================= */
// repose — юүлүүрээр асгасан конусын h/r → тайван налуугийн өнцөг φ; runout — налуу сувгаар нурсан массын H/L (Хайм; Шейдеггер: log(H/L) = −0.15666·log V + 0.62419);
// creep — хөлдөх-гэсэх мөлхөлт v = 0.6·N·ζ·tanθ (гадасны хазайлт). Налуугийн тогтворшлыг (Феллениус, Бишоп) geot.slope-д үзнэ — энд процессын хэмжилт.
M.mass = (X, K, B, G) => {
  const MAT = { dry: [31, 35, "Хуурай элс"], wet: [38, 44, "Чийгтэй элс (наалдамхай)"], grav: [35, 40, "Өнцөгт хайрга"], bead: [22, 26, "Бөөрөнхий шилэн бөмбөлөг"] }, MK = Object.keys(MAT);
  const TST = { repose: "Тайван налуугийн өнцөг (асгах)", runout: "Нурангийн тархах зай H/L", creep: "Хөрсний мөлхөлт (гадас)" };
  const VOL = [[1e3, "10³ м³ (чулуу нуралт)"], [1e5, "10⁵ м³"], [1e7, "10⁷ м³"], [1e9, "10⁹ м³ (аварга нуранги)"]], SCL = 500, LS = 1.6, XT = -1.0, YT0 = 0.35, XF = 5.6;
  const P = X.p, st = { seed: seed0(), phi: {}, rp: [], ro: [], cr: [], n: 0, cyr: 0, cd: 0 }, R0 = { V: 0, t: 0, on: false };
  let VR = KIT.rng(5), sim = null, coneV = 0, pour = false;
  const truePhi = (m) => st.phi[m] ?? 30, hl = (V) => 10 ** (-0.15666 * Math.log10(V) + 0.62419), muOf = (V) => Math.min(0.7, hl(V));
  function seedPhi() { const R = rx(hash(st.seed, 51)); for (const m of MK) st.phi[m] = r1(MAT[m][0] + (MAT[m][1] - MAT[m][0]) * R()); VR = KIT.rng(hash(st.seed, 52)); }
  const r1 = (v) => Math.round(v * 10) / 10;
  /* ---- 3D ---- */
  const rig = new T.Group(); X.add(rig, -4.4, 0, 0.6);
  rig.add(K.sculpt("gmra-rep", (s) => { s.cyl(1.0, 1.0, 0.06, 0, 0, 0, "#cbd5e1", { seg: 40 }); s.cyl(0.06, 0.06, 0.06, 0, 0.06, 0, "#64748b");
    s.cyl(0.03, 0.03, 3.0, 1.15, 0, 0, "#94a3b8", { m: 1 }); s.box(1.2, 0.05, 0.05, 0.6, 2.9, 0, "#94a3b8"); s.cone(0.28, 0.4, 0, 2.66, 0, "#e2e8f0", { rx: Math.PI }); }));
  const cone = new T.Mesh(K.geo("gmra-cone", () => new T.ConeGeometry(1, 1, 40, 1, true).translate(0, 0.5, 0)), X.mat("#d6b77a")); rig.add(cone); cone.position.y = 0.06; X.tag(cone, "Элсний конус (тайван налуу)");
  const ruler = K.sculpt("gmra-ruler", (s) => { s.box(0.04, 1.6, 0.02, 0, 0.8, 0, "#fef3c7"); for (let q = 0; q <= 16; q++) s.box(q % 5 ? 0.05 : 0.09, 0.008, 0.025, 0.03, q * 0.1, 0, "#334155"); }); rig.add(ruler);
    ruler.position.set(-1.12, 0.06, 0);
  const flume = new T.Group(); X.add(flume, 0, 0, -0.4); const ramp = new T.Group(); flume.add(ramp); const pole = K.rod(0.04, "#57534e"); flume.add(pole);
  ramp.add(K.sculpt("gmra-ramp", (s) => { s.box(LS, 0.05, 0.7, LS / 2, -0.025, 0, "#a8a29e"); s.box(LS, 0.12, 0.04, LS / 2, 0.06, 0.37, "#78716c"); s.box(LS, 0.12, 0.04, LS / 2, 0.06, -0.37, "#78716c"); }));
  flume.add(K.sculpt("gmra-flat", (s) => { s.box(XF - XT + 0.4, YT0, 1.4, (XF + XT) / 2 + 1.3, YT0 / 2, 0, "#e7e5e4");
    for (let q = 0; q <= 10; q++) s.box(0.02, 0.005, 1.3, XT + 1.4 + q * 0.5, YT0 + 0.003, 0, "#57534e"); }));
  const NPm = G.low ? 60 : 120, PS = G.parts(NPm, { size: G.low ? 0.09 : 0.07, color: "#78350f" }), ps = new Float32Array(NPm), pv = new Float32Array(NPm), pm = new Float32Array(NPm), pz = new Float32Array(NPm);
  const creep = new T.Group(); X.add(creep, 3.4, 0, 2.6); const slab = new T.Group(); creep.add(slab);
  slab.add(K.sculpt("gmra-slab", (s) => { s.box(2.6, 0.5, 1.2, 0, 0.25, 0, "#92400e"); s.box(2.6, 0.06, 1.2, 0, 0.53, 0, "#4d7c0f"); }));
  const posts = [0, 1, 2, 3, 4].map((q) => { const g = new T.Group(); g.add(K.sculpt("gmra-post", (s) => s.box(0.06, 0.7, 0.06, 0, 0.35, 0, "#f8fafc"))); slab.add(g); g.position.set(-1 + q * 0.5, 0.5, 0); return g; });
  X.tag(slab, "Налуу хөрс: гадас мөлхөлтөөр хазайна"); const LBm = [K.label("Асгах туршилт", [-4.4, 3.3, 0.6]), K.label("Нурангийн суваг", [0.6, 2.4, -0.4]), K.label("Мөлхөлтийн налуу", [3.4, 1.6, 2.6])];
  const RP = { r: 0, h: 0 };
  function setRamp() { const th = +P.th * D2R, H = LS * Math.sin(th); ramp.position.set(XT + 1.3 - LS * Math.cos(th), YT0 + H, 0); ramp.rotation.z = -th;
    K.seg(pole, [XT + 1.3 - LS * Math.cos(th), 0, 0], [XT + 1.3 - LS * Math.cos(th), YT0 + H, 0]); slab.rotation.z = -Math.min(+P.th, 40) * D2R * 0.6; }
  function coneSet() { const tp = Math.tan(truePhi(P.mat) * D2R), r = Math.min(0.98, Math.cbrt(3 * coneV / (Math.PI * tp))), h = r * tp; RP.r = r; RP.h = h; cone.visible = coneV > 1e-5;
    cone.scale.set(Math.max(r, 1e-3), Math.max(h, 1e-3), Math.max(r, 1e-3)); }
  function postSet() { posts.forEach((g, q) => { g.rotation.z = -clamp(st.cd / 1000 * (0.8 + 0.1 * q) * 2.2, 0, 0.6); }); }
  /* ---- туршилтууд ---- */
  function startRun() { const mu = muOf(+P.vol), th = +P.th * D2R; if (Math.tan(th) <= mu * 0.95) { X.note(`Налуу (${P.th}°) хэт тайван — масс хөдлөхгүй (μ ≈ ${nf(mu, 2)})`, true); return; }
    sim = { t: 0, mu, th, done: false }; for (let n = 0; n < NPm; n++) { ps[n] = -0.25 * VR(); pv[n] = 0; pm[n] = mu * (1 + 0.12 * (VR() - 0.5)); pz[n] = (VR() - 0.5) * 0.5; } X.step(2); }
  function runTick(dt) { if (!sim) { PS.g.visible = false; return; } PS.g.visible = true; const th = sim.th, ct = Math.cos(th), sn = Math.sin(th), g = 9.81 * 0.35; let mov = 0;
    for (let n = 0; n < NPm; n++) { const onR = ps[n] < LS; let a = onR ? g * (sn - pm[n] * ct) : -g * pm[n]; if (pv[n] <= 0 && !onR) { pv[n] = 0; } else { pv[n] = Math.max(0, pv[n] + a * dt); ps[n] += pv[n] * dt;
      mov++; }
      if (ps[n] < 0) { ps[n] += pv[n] * dt + 0.6 * dt; mov++; }
      const x = onR ? XT + 1.3 - LS * ct + Math.max(0, ps[n]) * ct : XT + 1.3 + (ps[n] - LS), y = onR ? YT0 + (LS - Math.max(0, ps[n])) * sn + 0.04 : YT0 + 0.04; PS.set(n, Math.min(XF + 1.2, x), y, -0.4 + pz[n]); }
    PS.flush(); sim.t += dt; if (!mov && sim.t > 0.5 && !sim.done) { sim.done = true; X.note("Масс зогслоо — «Хэмжих»"); } }
  function measure() {
    const tst = P.test; st.n++;
    if (tst === "repose") { if (coneV < 0.02) { X.note("Эхлээд элс асгаж конус үүсгэ", true); return; } const h = RP.h + (VR() - 0.5) * 0.02, r = RP.r + (VR() - 0.5) * 0.02, ph = Math.atan2(h, r) * R2D;
      st.rp.push([st.n, MK.indexOf(P.mat), r1(h * 100), r1(r * 100), r1(ph)]); if (st.rp.length > 40) st.rp.shift(); X.row([`№${st.n}`, MAT[P.mat][2], `h ${nf(h * 100, 1)} см`, `r ${nf(r * 100, 1)} см`,
        `φ = ${nf(ph, 1)}°`]); X.step(1); }
    else if (tst === "runout") { if (!sim || !sim.done) { X.note("«Нураах» — масс бүрэн зогсохыг хүлээ", true); return; } let tip = 0; for (let n = 0; n < NPm; n++) tip = Math.max(tip, ps[n]);
      const H = LS * Math.sin(sim.th), L = LS * Math.cos(sim.th) + Math.max(0, tip - LS), q = H / L; st.ro.push([st.n, +P.vol, +P.th, r1(H * SCL), r1(L * SCL), Math.round(q * 1000) / 1000]);
        if (st.ro.length > 40) st.ro.shift();
      X.row([`№${st.n}`, VOL.find((v) => v[0] === +P.vol)[1].split(" (")[0], `θ ${P.th}°, H ${nf(H * SCL, 0)} м`, `L ${nf(L * SCL, 0)} м`, `H/L = ${nf(q, 3)}`]); X.step(3); }
    else { if (st.cyr < 1) { X.note("«Жил гүйлгэх» — дор хаяж 1 жил", true); return; } const v = st.cd / st.cyr; st.cr.push([st.n, +P.th, +P.cyc, r1(st.cyr), r1(st.cd), r1(v)]); if (st.cr.length > 40) st.cr.shift();
      X.row([`№${st.n}`, `θ ${P.th}°, N ${P.cyc}`, `${nf(st.cyr, 0)} жил`, `шилжилт ${nf(st.cd, 0)} мм`, `v = ${nf(v, 1)} мм/жил`]); X.step(4); }
    chart();
  }
  function chart() { const t = P.test;
    if (t === "repose") { X.chartCfg({ x: "Туршилт №", y: "φ, °", type: "scatter", series: MK.map((m, q) => ({ n: MAT[m][2], c: ["#d97706", "#2563eb", "#16a34a", "#9333ea"][q] })) });
      MK.forEach((m, q) => X.plotSet(q, st.rp.filter((r) => r[1] === q).map((r) => [r[0], r[4]]))); }
    else if (t === "runout") { X.chartCfg({ x: "log₁₀ V, м³", y: "log₁₀ (H/L)", type: "both", series: [{ n: "Хэмжсэн", c: "#dc2626" }, { n: "Шейдеггер (1973)", c: "#2563eb" }] });
      X.plotSet(0, st.ro.map((r) => [Math.log10(r[1]), Math.log10(r[5])])); X.plotSet(1, [[3, Math.log10(hl(1e3))], [9, Math.log10(hl(1e9))]]); }
    else { X.chartCfg({ x: "tan θ", y: "v, мм/жил", type: "both", series: [{ n: "Хэмжсэн", c: "#dc2626" }, { n: "v = 0.6·N·ζ·tanθ", c: "#2563eb" }] });
      X.plotSet(0, st.cr.map((r) => [Math.tan(r[1] * D2R), r[5]])); X.plotSet(1, [[0, 0], [1.2, 0.6 * +P.cyc * 10 * 1.2]]); }
  }
  function score() {
    const pm = MK.filter((m, q) => st.rp.filter((r) => r[1] === q).length >= 3), c1 = pm.length >= 2, err = pm.map((m) => { const q = MK.indexOf(m), a = st.rp.filter((r) => r[1] === q).map((r) => r[4]);
      return Math.abs(a.reduce((x, y) => x + y, 0) / a.length - truePhi(m)); });
    const c2 = c1 && err.every((e) => e <= 2), vs = new Set(st.ro.map((r) => r[1])), f = vs.size >= 3 ? lsq(st.ro.map((r) => [Math.log10(r[1]), Math.log10(r[5])])) : null, c3 = !!f && Math.abs(f.b + 0.157) <= 0.08;
    const c4 = [...vs].some((V) => { const a = st.ro.filter((r) => r[1] === V); const ths = new Set(a.map((r) => r[2])); if (ths.size < 2) return false; const q = a.map((r) => r[5]);
      return Math.max(...q) / Math.min(...q) < 1.15; });
    const ts = new Set(st.cr.map((r) => r[1])), c5 = ts.size >= 2; const sc = (c1 ? 15 : 0) + (c2 ? 10 : 0) + (c3 ? 25 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0) + (c1 && c3 && c5 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ≥ 2 материалын тайван налууг 3-аас доошгүй удаа хэмжсэн (15)` +
      `<br>${ok(c2)} Дундаж φ жинхэнэ утгаас ≤ 2° (10)` + (pm.length ? ` — ${pm.map((m) => `${MAT[m][2]} ${nf(truePhi(m), 1)}°`).join(", ")}` : "") +
      `<br>${ok(c3)} ≥ 3 эзлэхүүнд H/L хэмжиж Шейдеггерийн налуу (−0.157) гаргасан (25)` + (f ? ` — налуу ${nf(f.b, 3)}, R² = ${nf(f.r2, 2)}` : "") +
      `<br>${ok(c4)} Ижил эзлэхүүнд налуугийн өнцгийг өөрчлөхөд H/L бараг өөрчлөгдөхгүйг (Хаймын энергийн шугам) харуулсан (20)<br>${ok(c5)} Мөлхөлтийг ≥ 2 налууд хэмжсэн (v ∝ tanθ) (20)` +
      `<br>${ok(c1 && c3 && c5)} Гурван туршилтыг бүгдийг хийсэн (10)<br>Лавлах: хуурай элс φ ≈ 30–35°, хайрга 35–40°; чулуу нуралт H/L ≈ 0.6–0.8, Шейдеггер: 10⁹ м³ → ≈ 0.16 (Элм, Фрэнк нуранги); ` +
      `мөлхөлт 1–10 мм/жил, солифлюкц 10–100 мм/жил.`); X.step(5);
  }
  const btn = () => X.act("go", { n: P.test === "repose" ? (pour ? "Асгалт зогсоох" : "Элс асгах") : P.test === "runout" ? "Нураах" : R0.on ? "Зогсоох" : "Жил гүйлгэх",
    icon: P.test === "runout" ? "play" : (pour || R0.on) ? "pause" : "play", on: pour || R0.on });
  const NPf = 40, PF = G.parts(NPf, { size: 0.05, color: "#d6b77a" }), pf = new Float32Array(NPf); for (let n = 0; n < NPf; n++) pf[n] = n / NPf;
  function pourTick(dt) { if (!pour) { PF.g.visible = false; return; } PF.g.visible = true; coneV = Math.round(Math.min(1.1, coneV + dt * 0.05) * 1e4) / 1e4; coneSet();
    for (let n = 0; n < NPf; n++) { pf[n] = (pf[n] + dt * 1.6) % 1; PF.set(n, -4.4 + (n % 3 - 1) * 0.01, 0.06 + RP.h + (2.45 - RP.h) * (1 - pf[n]), 0.6 + (n % 2 - 0.5) * 0.02); } PF.flush();
      if (coneV >= 1.1) { pour = false; btn(); } }
  return {
    title: "Массын шилжилт: тайван налуу, нурангийн H/L, мөлхөлт",
    goal: "Элс асгаж <b>тайван налуугийн өнцгийг</b> хэмжих, налуу сувгаар массыг нурааж <b>тархах зай H/L</b>-г эзлэхүүнээс хамааруулан (Шейдеггер) тодорхойлох, " +
      "хөлдөх-гэсэх <b>мөлхөлтийн</b> хурдыг налуутай холбох.",
    kit: ["Юүлүүр, тавиур, шугам (конусын h, r)", "Налуу суваг + тэгш тавцан (1 : 500)", "Мөлхөлтийн налуу хөрс, 5 гадас", "4 материал, 4 эзлэхүүн"],
    theory: "<b>Тайван налуу:</b> сул материал асгахад tan φ = h/r — дотоод үрэлтийн өнцөгтэй ойролцоо; чийг наалдамхай болгож өнцгийг ихэсгэнэ, бөөрөнхий ширхэг багасгана. " +
      "<b>Нуранги (Хайм, 1932):</b> гулсах блокийн энерги — H/L = μ (fahrböschung), налуугийн өнцгөөс хамаарахгүй. Том нуранги илүү хол тархана: <b>Шейдеггер (1973)</b> log(H/L) = −0.15666·log V + 0.62419. " +
      "<b>Мөлхөлт:</b> хөлдөхөд хөрс налууд перпендикуляр ζ-ээр өргөгдөж, гэсэхэд босоо доош сууна — нэг мөчлөгт ζ·tanθ шилжинэ; буцах (retrograde) хөдөлгөөнөөр ≈ 0.6. " +
      "Налуугийн тогтворшлын тооцоог (Феллениус, Бишоп) «налуугийн тогтворшил» лабд үзнэ. φ-ийн утга, загварын масштаб — сургалтын утга.",
    safety: "Туршилтад: элс асгахад тоос — нүдний шил; сувгийн доод талд гараа бүү тавь. Хээрт: нурамтгай налуу, хадны доор бүү зогс; аадар борооны дараа шавар-чулуун урсгал гэнэт гарна — гуу жалгаар бүү яв.",
    steps: ["«Туршилт» = тайван налуу: материал сонгож «Элс асгах», конус үүссэний дараа «Хэмжих» (3 удаа).", "Өөр материалаар давтана.", "Нурангийн суваг: эзлэхүүн сонгож «Нураах», зогссоны дараа «Хэмжих».",
      "Ижил эзлэхүүнд налуугийн өнцгийг өөрчилж H/L-г харьцуулна.", "Мөлхөлт: «Жил гүйлгэх», 2 өөр налууд v хэмжинэ.", "«Дүгнэлт»."],
    params: [
      { k: "test", n: "Туршилт", opts: Object.entries(TST), v: "repose" }, { k: "mat", n: "Материал", opts: MK.map((m) => [m, MAT[m][2]]), v: "dry" },
      { k: "vol", n: "Нурангийн эзлэхүүн", opts: VOL, v: 1e5 }, { k: "th", n: "Налуугийн өнцөг θ", u: "°", min: 15, max: 60, step: 1, v: 40 },
      { k: "cyc", n: "Хөлдөх-гэсэх мөчлөг N", u: "/жил", min: 1, max: 40, step: 1, v: 8 },
    ],
    actions: [{ k: "go", n: "Элс асгах", icon: "play", pri: true }, { k: "ms", n: "Хэмжих", icon: "search" }, { k: "clr", n: "Цэвэрлэх", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Туршилт №", y: "φ, °", type: "scatter", series: MK.map((m) => ({ n: MAT[m][2] })) },
    cols: ["№", "Материал / эзлэхүүн", "Хэмжилт 1", "Хэмжилт 2", "Үр дүн"],
    view: K.view({ w: 13.2, h: 6.6, target: [0.3, 1.2, 0.6], dir: [0, 0.5, 1] }),
    reset() { st.seed = seed0(); seedPhi(); st.rp = []; st.ro = []; st.cr = []; st.n = 0; st.cyr = 0; st.cd = 0; coneV = 0; pour = false; R0.on = false; sim = null; X.clearRows(); X.result(null); setRamp(); coneSet();
      postSet(); chart(); btn(); },
    onParam(k) { if (k === "test") { pour = false; R0.on = false; chart(); btn(); } else if (k === "th") { setRamp(); sim = null; } else if (k === "mat") { coneV = 0; coneSet(); } else if (k === "vol") sim = null;
      else if (k === "cyc" && st.cyr > 0) { st.cyr = 0; st.cd = 0; postSet(); } },
    onAction(k) {
      if (k === "go") { if (P.test === "repose") { pour = !pour; if (pour && coneV >= 1.1) { coneV = 0; } X.step(0); } else if (P.test === "runout") startRun(); else { R0.on = !R0.on; } btn(); }
      else if (k === "ms") measure(); else if (k === "clr") { coneV = 0; coneSet(); sim = null; st.cyr = 0; st.cd = 0; postSet(); pour = false; R0.on = false; btn(); }
      else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); pourTick(dt); runTick(dt);
      if (R0.on) { const y = dt * 4; st.cyr = r1(st.cyr + y); st.cd = r1(st.cd + 0.6 * +P.cyc * 10 * Math.tan(+P.th * D2R) * y); postSet(); if (st.cyr >= 200) { R0.on = false; btn(); } } },
    read: () => [["Туршилт", TST[P.test].split(" (")[0]], ["Конус h / r", coneV > 1e-5 ? `${nf(RP.h * 100, 1)} / ${nf(RP.r * 100, 1)}` : "—", "см"],
      ["Шейдеггерийн H/L", nf(hl(+P.vol), 3)], ["Налуу θ / tanθ", `${P.th}° / ${nf(Math.tan(+P.th * D2R), 2)}`], ["Мөлхөлт: хугацаа", nf(st.cyr, 0), "жил"], ["Гадаргын шилжилт", nf(st.cd, 0), "мм"]],
    busy: () => pour || R0.on || (!!sim && !sim.done),
    snap: () => pack({ seed: st.seed, rp: st.rp, ro: st.ro, cr: st.cr, n: st.n, cyr: st.cyr, cd: st.cd, cv: Math.round(coneV * 1e4) / 1e4 }),
    load(s) { if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; seedPhi(); st.n = Math.round(num(s.n, 0, 1e6, 0));
      st.rp = rows(s.rp, 40, 5).map((r) => [num(r[0], 0, 1e6, 0), Math.round(num(r[1], 0, 3, 0)), num(r[2], 0, 500, 0), num(r[3], 0, 500, 0), num(r[4], 0, 90, 0)]);
      st.ro = rows(s.ro, 40, 6).map((r) => [num(r[0], 0, 1e6, 0), oneOf(r[1], VOL.map((v) => v[0]), 1e5), num(r[2], 15, 60, 40), num(r[3], 0, 1e5, 0), num(r[4], 0, 1e6, 1), num(r[5], 0.01, 5, 0.5)]);
      st.cr = rows(s.cr, 40, 6).map((r) => r.slice(0, 6).map((v) => num(v, 0, 1e6, 0))); st.cyr = num(s.cyr, 0, 200, 0); st.cd = num(s.cd, 0, 1e6, 0); coneV = num(s.cv, 0, 1.1, 0);
      pour = false; R0.on = false; sim = null; setRamp(); coneSet(); postSet(); chart(); btn(); },
    dispose() { for (const L0 of LBm) L0.show(false); },
  };
};

GK.engine("gmra", M);
})();
