/* surgalt.mn — лабораторийн хөдөлгүүр «rdes»: замын хөдөлгөөн, геодези, ус зайлуулалт (их сургуулийн авто замын инженерийн хөтөлбөр).
   signal — Гэрлэн дохиотой 4 салаа уулзвар: IDM дагах загвартай микросимуляц (эгнээ, зүүн/шулуун/баруун эргэлт, Пуассоны ирэлт),
            2/3/4 фазын төлөвлөгөө, цикл, ногооны хуваарилалт (Вебстер), зам тавьж өгөх зүүн эргэлт (зайн хүлээн зөвшөөрөлт),
            Вебстерийн C₀ = (1.5L + 5)/(1 − Y), HCM 2010-ын хяналтын саатал d = d₁ + d₂, дараалал, LOS; саатал–циклийн муруй
   ring   — Сугиямагийн цагираг зам (2008): N машин, IDM + стохастик хурдатгал → «хий үзэгдэл» түгжрэл, урсгал–нягтын
            үндсэн диаграмм (Эдигийн тодорхойлолт), Гриншилдсийн тохируулга, дэлгэц дээр хугацаа–зайн диаграмм
   survey — Трасс тавих: тахеометр ба призм (хэвтээ тойрог муруйг хазайлтын өнцгийн аргаар), нивелир ба рейк (нивелирийн
            явц, BS/IS/FS, тэмдэгт, үл хаагдал), босоо муруй (K, харагдах зай SSD), газар шорооны ажил (дундаж талбайн арга),
            масс-тээврийн диаграмм, гүдгэр гадаргуутай 3D газрын загвар ба трасс
   drain  — Замын ус зайлуулалт: хөндлөн налуу, хашлага ба шугам, хажуугийн шуудуу, УБ-ын борооны эрчим (IDF), рационал арга,
            шугам дахь урсгалын өргөн (Иззард/Маннинг), ус хүлээн авагчийн үр ашиг ба алхам (HEC-22), хоолойн (кульверт)
            оролт/гаралтын удирдлагын толгой (HDS-5), усны тархалтыг эгнээн дээр 3D-ээр
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна; кадр бүрд геометр/материал үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, GRV = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const nf = (v, d = 1) => (Number.isFinite(v) ? (+v).toFixed(d).replace("-", "−") : "—");
const sp = (v, d = 0) => { if (!Number.isFinite(v)) return "—"; const s = Math.abs(v).toFixed(d), [i, f] = s.split("."); return (v < 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+$)/g, " ") + (f ? "." + f : ""); };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat, vertexColors: !!o.vc });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; return new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false }); };
const mesh = (geo, m) => new T.Mesh(geo, m);
const bgeo = (w, h, d, x = 0, y = 0, z = 0) => { const g = new T.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }; // төвтэй хайрцаг
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(13); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#e2e8f0"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, w, col, dash) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineWidth = w; c.strokeStyle = col; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const gauss = (R) => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
const expo = (R, perH) => -Math.log(1 - R() * 0.999999) * 3600 / perH; // Пуассоны ирэлтийн завсар, с
// Текстурын бүртгэл: үүсгэсэн текстураа dispose()-д өөрөө чөлөөлнө
function texReg() {
  const list = [];
  return { list, make(cv, np) { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; if (np) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; } else t.anisotropy = 4; list.push(t); return t; },
    free() { list.forEach((t) => t.dispose()); list.length = 0; } };
}
// Индексгүй геометрүүдийг нэгтгэнэ (position + normal)
function mergeGeo(parts) {
  const P = [], N = []; let n = 0;
  for (const g0 of parts) { const g = g0.index ? g0.toNonIndexed() : g0; P.push(g.attributes.position.array); N.push(g.attributes.normal.array); n += g.attributes.position.count; if (g !== g0) g.dispose(); g0.dispose(); }
  const pa = new Float32Array(n * 3), na = new Float32Array(n * 3); let o = 0;
  P.forEach((a, i) => { pa.set(a, o); na.set(N[i], o); o += a.length; });
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pa, 3)); g.setAttribute("normal", new T.BufferAttribute(na, 3)); return g;
}
// Суудлын машины геометр (метрээр: урт x тэнхлэгийн дагуу 4.4 м, өргөн 1.8 м, суурь y = 0)
const carGeo = () => mergeGeo([bgeo(4.4, 0.72, 1.8, 0, 0.5, 0), bgeo(2.2, 0.6, 1.6, -0.25, 1.15, 0), bgeo(0.5, 0.5, 1.84, 1.3, 0.3, 0), bgeo(0.5, 0.5, 1.84, -1.3, 0.3, 0)]);
// Түр объектууд (кадр бүрд шинээр үүсгэхгүй)
const _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _p = T ? new T.Vector3() : null, _s = T ? new T.Vector3() : null, _c = T ? new T.Color() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function instPut(im, i, x, y, z, ang, sx, sy, sz) { _q.setFromAxisAngle(UPV, ang); _p.set(x, y, z); _s.set(sx, sy, sz); _m4.compose(_p, _q, _s); im.setMatrixAt(i, _m4); }
function instHide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
// Хурдны өнгө: 0 (улаан) → 1 (ногоон)
function speedCol(X, f, out) { f = clamp(f, 0, 1); const h = f * 0.33; out.setHSL(h, 0.85, 0.5).convertSRGBToLinear(); return out; }
const speedCss = (f) => `hsl(${Math.round(clamp(f, 0, 1) * 120)},85%,${50}%)`;
// Модны энгийн загвар (метрээр, s — масштаб)
function tree(X, s, h = 8) { const g = new T.Group(); const tr = X.cyl(0.25 * h / 8 * s, 0.32 * h / 8 * s, 0.45 * h * s, X.mat("#6b4a2b", { r: 0.9 })); g.add(tr); const cr = mesh(new T.ConeGeometry(0.28 * h * s, 0.7 * h * s, 8), X.mat("#2f6f3a", { r: 0.9, flat: true })); cr.position.y = 0.72 * h * s; g.add(cr); return g; }

const MODES = {};

/* =====================================================================================================
   signal — гэрлэн дохиотой уулзварын микросимуляц
   Координат (м): x — зүүн зүг (+), z — өмнөд зүг (+), уулзварын төв = (0, 0). Баруун гар талын хөдөлгөөн.
   ===================================================================================================== */
const LW = 3.5, HB = 12, LIN = 240, LOUT = 150, V0 = 50 / 3.6, VT = [7.5, V0, 6.0];
const APP = [{ k: "N", n: "Хойд", s: "Х", dx: 0, dz: 1 }, { k: "E", n: "Зүүн зүг", s: "З", dx: -1, dz: 0 }, { k: "S", n: "Өмнөд", s: "Ө", dx: 0, dz: -1 }, { k: "W", n: "Баруун зүг", s: "Б", dx: 1, dz: 0 }];
const SG = (() => { const S1 = LIN - HB, RR = HB - 1.5 * LW, RL = HB + 0.5 * LW, S2 = [Math.PI / 2 * RL, 2 * HB, Math.PI / 2 * RR], S3 = LOUT - HB;
  return { S1, RR, RL, S2, S3, tot: S2.map((v) => S1 + v + S3), meas: S2.map((v) => S1 + v + 20) }; })();
// Замын цэг: a — чиглэл, m — 0 зүүн, 1 шулуун, 2 баруун; s — замын дагуух зай (оролтоос)
function pathPos(a, m, s, o) {
  const A = APP[a], dx = A.dx, dz = A.dz, rx = -dz, rz = dx, off = m === 0 ? 0.5 * LW : 1.5 * LW;
  if (s <= SG.S1) { const t = LIN - s; o.x = -dx * t + rx * off; o.z = -dz * t + rz * off; o.hx = dx; o.hz = dz; return o; }
  let u = s - SG.S1;
  if (u <= SG.S2[m]) {
    if (m === 1) { const t = HB - u; o.x = -dx * t + rx * off; o.z = -dz * t + rz * off; o.hx = dx; o.hz = dz; return o; }
    if (m === 2) { const th = u / SG.RR, c = Math.cos(th), sn = Math.sin(th), cx = -dx * HB + rx * HB, cz = -dz * HB + rz * HB;
      o.x = cx - rx * SG.RR * c + dx * SG.RR * sn; o.z = cz - rz * SG.RR * c + dz * SG.RR * sn; o.hx = rx * sn + dx * c; o.hz = rz * sn + dz * c; return o; }
    const th = u / SG.RL, c = Math.cos(th), sn = Math.sin(th), cx = -dx * HB - rx * HB, cz = -dz * HB - rz * HB;
    o.x = cx + rx * SG.RL * c + dx * SG.RL * sn; o.z = cz + rz * SG.RL * c + dz * SG.RL * sn; o.hx = -rx * sn + dx * c; o.hz = -rz * sn + dz * c; return o;
  }
  u -= SG.S2[m];
  const ex = m === 1 ? dx : m === 2 ? rx : -rx, ez = m === 1 ? dz : m === 2 ? rz : -rz, t = HB + u;
  o.x = ex * t - ez * off; o.z = ez * t + ex * off; o.hx = ex; o.hz = ez; return o;
}
// Фазын төлөвлөгөө: v[a*3+m] — 0 улаан, 1 зам тавьж өгөх (зүүн эргэлт), 2 хамгаалагдсан ногоон
const PLANS = (() => {
  const ph = (n, set) => { const v = new Uint8Array(12); for (const [a, m, k] of set) v[a * 3 + m] = k; return { n, v }; };
  const all = (as) => as.flatMap((a) => [[a, 0, 1], [a, 1, 2], [a, 2, 2]]), tr = (as) => as.flatMap((a) => [[a, 1, 2], [a, 2, 2]]), lt = (as) => as.map((a) => [a, 0, 2]);
  const EW = [1, 3], NS = [0, 2];
  return {
    "2": [ph("З–Б: бүх урсгал (зүүн эргэлт зам тавьж)", all(EW)), ph("Х–Ө: бүх урсгал (зүүн эргэлт зам тавьж)", all(NS))],
    "3": [ph("З–Б: шулуун + баруун (зүүн — зам тавьж)", all(EW)), ph("З–Б: хамгаалагдсан зүүн эргэлт", lt(EW)), ph("Х–Ө: бүх урсгал (зүүн — зам тавьж)", all(NS))],
    "4": [ph("З–Б: шулуун + баруун", tr(EW)), ph("З–Б: хамгаалагдсан зүүн эргэлт", lt(EW)), ph("Х–Ө: шулуун + баруун", tr(NS)), ph("Х–Ө: хамгаалагдсан зүүн эргэлт", lt(NS))],
  };
})();
const PR = 0.15, PHV = 0.05, FHV = 1 / (1 + PHV * (2 - 1)), S_BASE = 1800, TC_L = 4.5, TF_L = 2.5;
// Эгнээний бүлгийн урсгал ба ханалтын урсгал: g 0 — зүүн эргэлтийн эгнээ, 1 — шулуун+баруун эгнээ
function laneFlows(cfg) {
  return [0, 1, 2, 3].map((a) => {
    const q = cfg.q[a], qL = q * cfg.pL, qR = q * PR, qT = Math.max(0, q - qL - qR), o = (a + 2) % 4, qo = cfg.q[o] * Math.max(0, 1 - cfg.pL - PR);
    const sTR = S_BASE * FHV * (1 - 0.15 * (qT + qR > 0 ? qR / (qT + qR) : 0)), sLp = S_BASE * 0.95 * FHV;
    // Дрюгийн томьёо: зам тавьж өгөх зүүн эргэлтийн ханалтын урсгал (эсрэг урсгалын завсар хүлээн авах, t_c = 4.5 с, t_f = 2.5 с)
    const sPm = qo > 1 ? Math.min(3600 / TF_L, qo * Math.exp(-qo * TC_L / 3600) / (1 - Math.exp(-qo * TF_L / 3600))) : 3600 / TF_L;
    return { q, qL, qTR: qT + qR, qo, sTR, sLp, sPm };
  });
}
function timing(cfg, Cset) {
  const ph = PLANS[cfg.plan] || PLANS["2"], n = ph.length, Lost = 4 * n, C = Cset ?? cfg.C, fl = laneFlows(cfg);
  const prot = (a) => ph.some((p) => p.v[a * 3] === 2);
  const y = ph.map((p) => { let m = 0;
    for (let a = 0; a < 4; a++) { if (p.v[a * 3 + 1] === 2) m = Math.max(m, fl[a].qTR / fl[a].sTR);
      if (p.v[a * 3] === 2) m = Math.max(m, fl[a].qL / fl[a].sLp); else if (p.v[a * 3] === 1 && !prot(a)) m = Math.max(m, fl[a].qL / fl[a].sPm); }
    return m; });
  const Y = y.reduce((s, v) => s + v, 0), C0 = Y < 0.97 ? (1.5 * Lost + 5) / (1 - Y) : Infinity;
  const f = cfg.split === "eq" || Y <= 1e-6 ? ph.map(() => 1 / n) : y.map((v) => v / Y);
  const G = f.map((fi) => Math.max(5, (C - Lost) * fi - 1)), st = []; let acc = 0;
  G.forEach((g) => { st.push(acc); acc += g + 5; });
  return { ph, n, Lost, C: acc, Cset: C, G, g: G.map((v) => v + 1), y, Y, C0, st, fl };
}
// Дохионы заалт: 0 улаан, 1 зам тавьж өгөх ногоон, 2 ногоон, 3 шар
function indAt(tm, tc, idx) {
  for (let i = tm.n - 1; i >= 0; i--) if (tc >= tm.st[i]) {
    const tau = tc - tm.st[i], cur = tm.ph[i].v[idx];
    if (tau < tm.G[i]) return cur;
    const nx = tm.ph[(i + 1) % tm.n].v[idx];
    if (cur > 0 && nx > 0) return cur;
    if (cur > 0) return tau < tm.G[i] + 3 ? 3 : 0;
    return 0;
  }
  return 0;
}
// HCM 2010 маягийн шинжилгээ: эгнээний бүлэг бүрийн багтаамж, ханалтын зэрэг, саатал d = d₁ + d₂ (T = 0.25 ц, k = 0.5, I = 1)
function analyze(cfg, Cset) {
  const tm = timing(cfg, Cset), C = tm.C, fl = tm.fl; let sq = 0, sqd = 0, Xmax = 0;
  const dApp = [0, 0, 0, 0], grp = [];
  const del = (q, c, lam) => { if (q <= 0) return 0; c = Math.max(c, 1); const X = q / c, d1 = 0.5 * C * (1 - lam) ** 2 / Math.max(1e-3, 1 - Math.min(1, X) * lam);
    const d2 = 900 * 0.25 * ((X - 1) + Math.sqrt((X - 1) ** 2 + 8 * 0.5 * X / (c * 0.25))); return { X, d: d1 + d2 }; };
  for (let a = 0; a < 4; a++) {
    const F0 = fl[a]; let gT = 0, cL = 0, hasP = false, hasProt = false;
    tm.ph.forEach((p, i) => { if (p.v[a * 3 + 1] === 2) gT += tm.g[i]; if (p.v[a * 3] === 2) { cL += F0.sLp * tm.g[i] / C; hasProt = true; } else if (p.v[a * 3] === 1) { cL += F0.sPm * tm.g[i] / C; hasP = true; } });
    if (hasP && !hasProt) cL += 2 * 3600 / C; // «шургагч»: шар дохиогоор 2 машин гарна
    const lamT = gT / C, cT = F0.sTR * lamT, lamL = clamp(cL / F0.sLp, 0.02, 0.95);
    const r1 = del(F0.qTR, cT, lamT), r2 = del(F0.qL, cL, lamL); let qa = 0, qd = 0;
    if (F0.qTR > 0) { qa += F0.qTR; qd += F0.qTR * r1.d; Xmax = Math.max(Xmax, r1.X); grp.push({ a, g: 1, X: r1.X, d: r1.d, c: cT }); }
    if (F0.qL > 0) { qa += F0.qL; qd += F0.qL * r2.d; Xmax = Math.max(Xmax, r2.X); grp.push({ a, g: 0, X: r2.X, d: r2.d, c: cL }); }
    dApp[a] = qa > 0 ? qd / qa : 0; sq += qa; sqd += qd;
  }
  return { tm, d: sq > 0 ? sqd / sq : 0, dApp, Xmax, grp };
}
const LOS = (d) => (d <= 10 ? "A" : d <= 20 ? "B" : d <= 35 ? "C" : d <= 55 ? "D" : d <= 80 ? "E" : "F");
// Ганц машин ногоон дохиогоор чөлөөтэй явах хугацаа (саатлыг тооцох суурь)
const v0At = (m, s) => { if (m === 1) return V0; const vt = VT[m], a = SG.S1, b = SG.S1 + SG.S2[m]; if (s >= a && s < b) return vt; if (s < a) return Math.min(V0, Math.sqrt(vt * vt + 2 * 1.2 * (a - s))); return V0; };
const TFREE = [0, 1, 2].map((m) => { let s = 0, v = V0, t = 0; const dt = 0.25;
  while (s < SG.meas[m] && t < 400) { const v0 = v0At(m, s), acc = 2.0 * (1 - (v / v0) ** 4); const nv = Math.max(0, v + acc * dt); s += (v + nv) / 2 * dt; v = nv; t += dt; }
  return t; });

// Микросимуляц: cfg {plan, C, split, q:[Х,З,Ө,Б], pL}, seed — давтагдах үр дүнд
const SIGPAL = ["#d97706", "#e5e7eb", "#1f2937", "#b91c1c", "#1d4ed8", "#f8fafc", "#6b7280", "#0f766e", "#a16207", "#475569", "#7c2d12"];
function SigSim(cfg0, seed, warm = 0) {
  const R = rng(seed); let cfg = cfg0, tm = timing(cfg), t = 0;
  const lanes = Array.from({ length: 8 }, () => []), pend = Array.from({ length: 8 }, () => []), sig = new Uint8Array(12);
  const nextA = [0, 1, 2, 3].map((a) => (cfg.q[a] > 0 ? expo(R, cfg.q[a]) : Infinity));
  const S = { dS: new Float64Array(4), dN: new Float64Array(4), qMax: new Float64Array(8), qCyc: Array.from({ length: 8 }, () => []), qNow: new Float64Array(8), recent: [], cyc: -1, n: 0, served: 0 };
  let nid = 0;
  const idm = (u, gap, dv) => { const ss = 2 + Math.max(0, u.v * u.T + u.v * dv / (2 * Math.sqrt(u.am * 2))); return -u.am * (ss / Math.max(gap, 0.1)) ** 2; };
  function gapOK(a) {
    const o = (a + 2) % 4, Lo = lanes[o * 2 + 1], so = sig[o * 3 + 1];
    for (const u of Lo) { if (u.m !== 1) continue;
      if (u.s < SG.S1) { if (so === 2 || so === 3) { const du = SG.S1 - u.s; if (du / Math.max(u.v, 4) < TC_L) return false; } }
      else if (u.s < SG.S1 + 2 * HB) return false; }
    return true;
  }
  function step(dt) {
    t += dt; const tc = t % tm.C, cyc = Math.floor(t / tm.C);
    for (let i = 0; i < 12; i++) sig[i] = indAt(tm, tc, i);
    // ирэлт
    for (let a = 0; a < 4; a++) while (nextA[a] <= t) {
      const u = R(), m = u < cfg.pL ? 0 : u < cfg.pL + PR ? 2 : 1, hv = R() < PHV;
      pend[a * 2 + (m === 0 ? 0 : 1)].push({ id: nid++, a, m, s: 0, v: V0, len: hv ? 10 : 4.5, T: hv ? 1.4 : 1.0, am: hv ? 1.0 : 2.0, hv, tA: nextA[a], ci: hv ? 0 : 1 + Math.floor(R() * (SIGPAL.length - 1)), go: 0, rec: false });
      nextA[a] += cfg.q[a] > 0 ? expo(R, cfg.q[a]) : Infinity;
    }
    for (let li = 0; li < 8; li++) { const P = pend[li]; if (!P.length) continue; const Lq = lanes[li], last = Lq[Lq.length - 1], space = last ? last.s - last.len : 1e9;
      if (space > 9) { const u = P.shift(); u.v = last ? Math.min(V0, Math.max(0, last.v + (space - 9) * 0.2)) : V0; Lq.push(u); } }
    // хөдөлгөөн
    let anyOut = false;
    for (let li = 0; li < 8; li++) {
      const Lq = lanes[li], a = li >> 1;
      for (let k = 0; k < Lq.length; k++) {
        const u = Lq[k], v0 = v0At(u.m, u.s); let acc = u.am * (1 - (u.v / v0) ** 4), lead = null;
        for (let j = k - 1; j >= Math.max(0, k - 4); j--) { const w = Lq[j]; if (w.m === u.m || w.s < SG.S1 + SG.S2[w.m]) { lead = w; break; } }
        if (lead) { const gap = lead.s - u.s - lead.len; acc += idm(u, gap, u.v - lead.v); }
        if (u.s < SG.S1) {
          const sg = sig[a * 3 + u.m], dist = SG.S1 - u.s; let stop = false;
          if (sg !== 3) u.go = 0;
          if (sg === 0) stop = true;
          else if (sg === 3) { if (!u.go) u.go = (u.v * u.v / (2 * Math.max(dist - 0.5, 0.1)) > 3.5 || (u.m === 0 && dist < 3 && u.v < 3)) ? 1 : -1; stop = u.go < 0; }
          else if (sg === 1 && u.m === 0 && dist < 40) stop = !(dist < 30 ? gapOK(a) : true) ;
          if (stop) acc = Math.min(acc, u.am * (1 - (u.v / v0) ** 4) + idm(u, dist - 0.5, u.v));
        }
        acc = Math.max(acc, -9);
        const nv = Math.max(0, u.v + acc * dt); let ns = u.s + Math.max(0, (u.v + nv) / 2 * dt);
        if (lead && ns > lead.s - lead.len - 0.3) ns = Math.max(u.s, lead.s - lead.len - 0.3);
        if (u.s < SG.S1 && ns >= SG.S1) S.served++;
        u.s = ns; u.v = nv;
        if (!u.rec && u.s >= SG.meas[u.m]) { u.rec = true; const d = Math.max(0, t - u.tA - TFREE[u.m]);
          if (t >= warm) { S.dS[a] += d; S.dN[a]++; S.n++; } S.recent.push(d); if (S.recent.length > 200) S.recent.shift(); }
        if (u.s >= SG.tot[u.m]) anyOut = true;
      }
      // дараалал: зогсолтын шугамаас хойш тасралтгүй зогссон машинууд + оролтын хүлээлт
      let back = 0, prevS = SG.S1;
      for (const u of Lq) { if (u.s >= SG.S1) continue; if (u.v < 1.5 && prevS - u.s < 12) { back = SG.S1 - u.s + u.len; prevS = u.s - u.len; } else if (back > 0) break; else if (u.v >= 1.5) break; }
      if (back > 0) back += pend[li].length * 7; S.qNow[li] = back;
    }
    if (anyOut) for (let li = 0; li < 8; li++) { const Lq = lanes[li]; let w = 0; for (let k = 0; k < Lq.length; k++) if (Lq[k].s < SG.tot[Lq[k].m]) Lq[w++] = Lq[k]; Lq.length = w; }
    if (cyc !== S.cyc) { if (S.cyc >= 0 && t >= warm + tm.C) for (let li = 0; li < 8; li++) S.qCyc[li].push(S.qMax[li]); S.qMax.fill(0); S.cyc = cyc; }
    for (let li = 0; li < 8; li++) S.qMax[li] = Math.max(S.qMax[li], S.qNow[li]);
  }
  return {
    lanes, pend, sig, S, get t() { return t; }, get tm() { return tm; }, step,
    setCfg(c) { const old = cfg; cfg = c; tm = timing(cfg); for (let a = 0; a < 4; a++) if (c.q[a] !== old.q[a]) nextA[a] = t + (c.q[a] > 0 ? expo(R, c.q[a]) : Infinity); },
    count() { let n = 0; for (const Lq of lanes) n += Lq.length; return n; },
    stats() {
      let ds = 0, dn = 0; const dA = [0, 1, 2, 3].map((a) => { ds += S.dS[a]; dn += S.dN[a]; return S.dN[a] ? S.dS[a] / S.dN[a] : 0; });
      const qAvg = S.qCyc.map((l) => (l.length ? l.reduce((s, v) => s + v, 0) / l.length : 0)), qMx = S.qCyc.map((l) => (l.length ? Math.max(...l) : 0));
      const q95 = S.qCyc.map((l) => { if (!l.length) return 0; const s = l.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(0.95 * s.length))]; });
      return { d: dn ? ds / dn : 0, dA, n: dn, qAvg, qMx, q95 };
    },
  };
}
// Хэмжилтийн ажил (5 мин бэлтгэл + 15 мин, Δt = 0.25 с): кадр бүрд ~12 мс-ээс ихгүй тооцоолж UI-г царцаахгүй
const SIG_DT = 0.25, SIG_N = (300 + 900) / SIG_DT, SIG_SEED = 20240611;
const jobBudget = (j, stepFn, N, chunk) => { const t0 = performance.now(); do { for (let k = 0; k < chunk && j.i < N; k++, j.i++) stepFn(j); } while (j.i < N && performance.now() - t0 < 12); return j.i >= N; };

MODES.signal = (X) => {
  const SC = 0.05, CZ = -4.0, BY = 0.12, HALF = 7.6; // загварын масштаб 1:200 (1 дм = 20 м)
  const wx = (x) => x * SC, wz = (z) => CZ + z * SC;
  const TX = texReg(), st = { run: true, spd: 3, jobs: [], meas: [], sig: "", gOv: gate(6), gLb: gate(3), last: null, rec: 0 };
  // --- 3D: загварын ширээ, замын гадаргуу ---
  X.tag(X.add(X.box(HALF * 2 + 0.2, BY, HALF * 2 + 0.2, X.mat("#5b4636", { r: 0.85 })), 0, 0, CZ), "Уулзварын загварын ширээ (1:200, 304 × 304 м)");
  for (const [lx, lz] of [[-7.4, -11.4], [7.4, -11.4], [-7.4, -7.4], [7.4, -7.4]]) X.add(X.cyl(0.16, 0.16, 9, X.mat("#3f3f46", { m: 0.5, r: 0.4 })), lx, -9, lz);
  const [rcv, rc] = canvas(2048, 2048), K = 2048 / (HALF * 2 / SC);
  (function drawRoad() {
    const c = rc; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#7da35a"; c.fillRect(0, 0, 2048, 2048);
    c.setTransform(K, 0, 0, K, 1024, 1024);
    const E = HALF / SC + 2, RW = 2 * LW;
    c.fillStyle = "#c9c5bc"; c.fillRect(-E, -RW - 5, 2 * E, 2 * RW + 10); c.fillRect(-RW - 5, -E, 2 * RW + 10, 2 * E);
    c.fillStyle = "#3d434c"; c.fillRect(-E, -RW, 2 * E, 2 * RW); c.fillRect(-RW, -E, 2 * RW, 2 * E);
    for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const r = 6; c.fillStyle = "#3d434c"; c.fillRect(sx > 0 ? RW : -RW - r, sz > 0 ? RW : -RW - r, r, r);
      c.fillStyle = "#c9c5bc"; c.beginPath(); c.arc(sx * (RW + r), sz * (RW + r), r, 0, TAU); c.fill(); }
    for (let i = 0; i < 70; i++) { const a = i * 2.39996, r = 16 + (i * 37 % 130); c.fillStyle = i % 2 ? "rgba(40,80,30,.18)" : "rgba(170,200,120,.16)"; c.beginPath(); c.arc(Math.cos(a) * r * 1.1, Math.sin(a) * r, 3 + i % 6, 0, TAU); c.fill(); }
    c.strokeStyle = "#f8fafc"; c.fillStyle = "#f8fafc";
    for (let a = 0; a < 4; a++) {
      const A = APP[a], dx = A.dx, dz = A.dz, rx = -dz, rz = dx;
      const P = (along, off) => [-dx * along + rx * off, -dz * along + rz * off]; // along — төвөөс урсгалын эсрэг зай
      const seg = (a1, o1, a2, o2, w, dash) => { const [x1, z1] = P(a1, o1), [x2, z2] = P(a2, o2); c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(x1, z1); c.lineTo(x2, z2); c.stroke(); c.setLineDash([]); };
      seg(HB, -0.12, E, -0.12, 0.15); seg(HB, 0.12, E, 0.12, 0.15);           // давхар тэнхлэгийн шугам
      seg(HB, LW, HB + 45, LW, 0.15); seg(HB + 45, LW, E, LW, 0.15, [3, 6]);    // эгнээний шугам (зогсолтын өмнө тасралтгүй)
      seg(HB, -LW, E, -LW, 0.15, [3, 6]);                                       // гарах эгнээний шугам
      seg(HB, 0, HB, RW, 0.5);                                                  // зогсолтын шугам
      for (let k = -6; k <= 6; k++) { const o = k * 1.05; seg(RW + 0.8, o, HB - 1.2, o, 0.5); } // явган хүний гарц (зебра)
      // эгнээний сум
      for (const [off, kind] of [[0.5 * LW, "L"], [1.5 * LW, "TR"]]) {
        const [x, z] = P(HB + 22, off); c.save(); c.translate(x, z); c.rotate(Math.atan2(dz, dx)); c.lineWidth = 0.32; c.lineCap = "round"; c.lineJoin = "round";
        c.beginPath(); c.moveTo(-3, 0); c.lineTo(0.6, 0); if (kind === "L") { c.lineTo(1.6, -1.3); c.stroke(); c.beginPath(); c.moveTo(1.0, -1.7); c.lineTo(1.9, -1.6); c.lineTo(1.9, -0.6); c.stroke(); }
        else { c.lineTo(2.4, 0); c.stroke(); c.beginPath(); c.moveTo(1.6, -0.7); c.lineTo(2.5, 0); c.lineTo(1.6, 0.7); c.stroke(); c.beginPath(); c.moveTo(0, 0); c.lineTo(1.2, 1.3); c.stroke(); c.beginPath(); c.moveTo(0.6, 1.5); c.lineTo(1.4, 1.5); c.lineTo(1.4, 0.7); c.stroke(); }
        c.restore(); }
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
  })();
  const roadM = new T.MeshStandardMaterial({ map: TX.make(rcv), roughness: 0.9 });
  const road = X.add(mesh(new T.PlaneGeometry(HALF * 2, HALF * 2), roadM), 0, BY + 0.002, CZ); road.rotation.x = -Math.PI / 2; X.tag(road, "Уулзвар: 2 + 2 эгнээ (3.5 м), зогсолтын шугам, явган гарц");
  // барилга, мод (буланд; урд талд намхан)
  const bld = [[-80, -70, 46, 34, 24, "#cbd5e1"], [-120, -120, 40, 40, 36, "#94a3b8"], [-45, -120, 30, 40, 15, "#e2e8f0"], [75, -60, 40, 36, 30, "#a8b3c4"], [125, -115, 34, 50, 45, "#cbd5e1"], [55, -125, 34, 30, 18, "#e7e5e4"]];
  for (const [x, z, w, d, h, cl] of bld) { const b = X.add(X.box(w * SC, h * SC, d * SC, X.mat(cl, { r: 0.8 })), wx(x), BY, wz(z)); X.tag(b, "Барилга");
    for (let f = 1; f < h / 3.2; f++) X.add(X.box(w * SC * 0.86, 0.02, 0.004, X.mat("#1e3a5f", { r: 0.3, m: 0.3 })), wx(x), BY + f * 3.2 * SC, wz(z) + d * SC / 2 + 0.003); }
  for (const [x, z] of [[-30, 30], [-60, 32], [-95, 30], [-130, 33], [30, 32], [62, 30], [96, 34], [132, 30], [30, 60], [32, 100], [-32, 70], [-30, 115], [-30, -30], [32, -32]]) X.add(tree(X, SC, 8 + (Math.abs(x * 7 + z) % 4)), wx(x), BY, wz(z));
  // дохионы гэрэл (дэнлүүнүүд — тус бүрдээ материалтай)
  const heads = APP.map((A, a) => {
    const dx = A.dx, dz = A.dz, rx = -dz, rz = dx, px = dx * (HB + 1.5) + rx * (2 * LW + 2.5), pz = dz * (HB + 1.5) + rz * (2 * LW + 2.5);
    const g = new T.Group(), sc = 1.6;
    g.add(X.cyl(0.012 * sc, 0.016 * sc, 0.26 * sc, X.mat("#52525b", { m: 0.6, r: 0.4 })));
    const box = X.box(0.05 * sc, 0.15 * sc, 0.04 * sc, X.mat("#1f2937", { r: 0.5 })); box.position.y = 0.2 * sc; g.add(box);
    const lamp = (hex, y, xo = 0) => { const m = basic(X, { c: "#1a1a1a" }); const s = mesh(new T.SphereGeometry(0.014 * sc, 12, 8), m); s.position.set(xo, y, 0.021 * sc); g.add(s); return { m, on: X.col(hex), off: X.col("#2a2a2a").clone(), st: -1 }; };
    const Ls = [lamp("#ff3b30", 0.32 * sc), lamp("#ffb020", 0.275 * sc), lamp("#22e06a", 0.23 * sc)];
    const am = basic(X, { c: "#1a1a1a", side: true }); const shp = new T.Shape(); shp.moveTo(0.022, 0.006); shp.lineTo(-0.004, 0.006); shp.lineTo(-0.004, 0.016); shp.lineTo(-0.024, 0); shp.lineTo(-0.004, -0.016); shp.lineTo(-0.004, -0.006); shp.lineTo(0.022, -0.006); shp.closePath();
    const arrow = mesh(new T.ShapeGeometry(shp), am); arrow.position.set(-0.045 * sc, 0.23 * sc, 0.006 * sc); arrow.scale.setScalar(sc * 0.9); g.add(arrow);
    const ab = X.box(0.05 * sc, 0.05 * sc, 0.03 * sc, X.mat("#1f2937", { r: 0.5 })); ab.position.set(-0.045 * sc, 0.205 * sc, -0.012 * sc); g.add(ab);
    X.add(g, wx(px), BY, wz(pz), Math.atan2(-dx, -dz)); X.tag(g, `Гэрлэн дохио — ${A.n} чиглэлийн урсгалд (улаан/шар/ногоон + зүүн эргэлтийн сум)`);
    return { L: Ls, A: { m: am, on: X.col("#22e06a"), off: X.col("#2a2a2a").clone(), st: -1 } };
  });
  const cab = X.add(X.box(0.22, 0.3, 0.14, X.mat("#9ca3af", { m: 0.4, r: 0.5 })), wx(24), BY, wz(24)); X.tag(cab, "Дохионы хянагч (контроллер): фазын дараалал, цикл, ногооны хугацаа");
  const lblA = APP.map((A) => X.label("", [wx(-A.dx * 100 + -A.dz * 9), BY + 0.35, wz(-A.dz * 100 + A.dx * 9)]));
  // машинууд (InstancedMesh)
  const PALC = SIGPAL.map((h) => X.col(h)), NI = 420, cg = carGeo(), im = new T.InstancedMesh(cg, new T.MeshStandardMaterial({ roughness: 0.45, metalness: 0.2 }), NI);
  im.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < NI; i++) { instHide(im, i); im.setColorAt(i, _c.set(0xffffff)); } X.g.add(im); X.tag(im, "Тээврийн хэрэгсэл (IDM дагах загвар; шар — ачааны машин)");
  im.castShadow = true;
  // --- 2D цонх: фазын диаграмм ---
  const ov = X.overlay({ title: "Дохионы хуваарь ба дараалал", w: 300, h: 150 });
  const P = () => X.p, cfgOf = () => ({ plan: String(P().plan), C: +P().C, split: P().split, q: [+P().qN, +P().qE, +P().qS, +P().qW], pL: +P().pL / 100 });
  let sim = null, an = null;
  const sigKey = () => { const c = cfgOf(); return [c.plan, c.split, c.q.join(","), c.pL].join("|"); };
  function rebuildCurve() {
    const c = cfgOf(), pts = [];
    for (let C = 30; C <= 180; C += 5) { const r = analyze(c, C); pts.push([r.tm.C, Math.min(250, r.d)]); }
    X.plotSet(0, pts);
    const k = sigKey(); if (k !== st.sig) { if (st.sig && st.jobs.length) { st.jobs.length = 0; X.note("Тохиргоо өөрчлөгдсөн тул хэмжилтийг цуцаллаа"); } st.sig = k; st.meas = []; X.plotSet(1, []); }
    an = analyze(c); const lines = [{ y: 35, n: "LOS C/D", c: "#ca8a04" }, { y: 55, n: "D/E", c: "#ea580c" }, { y: 80, n: "E/F", c: "#dc2626" }];
    if (Number.isFinite(an.tm.C0) && an.tm.C0 < 180) lines.push({ x: an.tm.C0, n: "C₀", c: "#16a34a" });
    X.chartCfg({ lines });
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, tm = sim.tm, tc = sim.t % tm.C; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const rows = [["З–Б шулуун", 1 * 3 + 1], ["З–Б зүүн эрг.", 1 * 3], ["Х–Ө шулуун", 0 * 3 + 1], ["Х–Ө зүүн эрг.", 0]], x0 = 78, x1 = W - 8, ky = (x1 - x0) / tm.C;
    rows.forEach(([n, idx], r) => { const y = 8 + r * 15; txt(c, n, 6, y + 5, { f: F(10, 600), c: "#cbd5e1" });
      for (let s = 0; s < tm.C; s += 0.5) { const v = indAt(tm, s, idx); c.fillStyle = v === 2 ? "#22c55e" : v === 1 ? "#86efac" : v === 3 ? "#f59e0b" : "#7f1d1d"; c.fillRect(x0 + s * ky, y, Math.ceil(0.5 * ky) + 0.5, 10);
        if (v === 1 && Math.floor(s) % 3 === 0) { c.fillStyle = "#166534"; c.fillRect(x0 + s * ky, y + 4, 1, 2); } } });
    line(c, x0 + tc * ky, 4, x0 + tc * ky, 70, 2, "#f8fafc");
    txt(c, `C = ${nf(tm.C, 0)} с · t = ${nf(tc, 0)} с · ${tm.n} фаз · Y = ${nf(tm.Y, 2)}`, 6, 76, { f: F(10, 700), c: "#fde68a" });
    const S = sim.S; APP.forEach((A, a) => { const y = 92 + a * 14, q = Math.max(S.qNow[a * 2], S.qNow[a * 2 + 1]); txt(c, `${A.s}`, 8, y, { f: F(10.5, 800), c: "#e2e8f0" });
      c.fillStyle = "#1e293b"; c.fillRect(22, y - 4, 200, 8); c.fillStyle = q > 120 ? "#ef4444" : q > 60 ? "#f59e0b" : "#38bdf8"; c.fillRect(22, y - 4, Math.min(200, q / 240 * 200), 8);
      txt(c, `${nf(q, 0)} м`, 228, y, { f: F(10, 700), c: "#cbd5e1" }); });
    txt(c, "дараалал", 262, 92, { f: F(9, 600), c: "#64748b" });
  }
  function paintHeads() {
    heads.forEach((h, a) => { const t = sim.sig[a * 3 + 1], l = sim.sig[a * 3];
      const sel = t === 0 ? 0 : t === 3 ? 1 : 2; h.L.forEach((Lp, i) => { const on = i === sel ? 1 : 0; if (Lp.st !== on) { Lp.st = on; Lp.m.color.copy(on ? Lp.on : Lp.off); } });
      const ao = l === 2 ? 1 : 0; if (h.A.st !== ao) { h.A.st = ao; h.A.m.color.copy(ao ? h.A.on : h.A.off); } });
  }
  const po = { x: 0, z: 0, hx: 1, hz: 0 };
  function paintCars() {
    let i = 0; const lim = HALF / SC - 2;
    for (const Lq of sim.lanes) for (const u of Lq) { if (i >= NI) break; pathPos(u.a, u.m, u.s, po);
      if (Math.abs(po.x) > lim || Math.abs(po.z) > lim) continue;
      const ang = Math.atan2(-po.hz, po.hx), lx = u.hv ? 2.2 : 1, ly = u.hv ? 1.35 : 1;
      instPut(im, i, wx(po.x - po.hx * u.len / 2), BY + 0.004, wz(po.z - po.hz * u.len / 2), ang, SC * lx, SC * ly, SC);
      im.setColorAt(i, PALC[u.ci]); i++; }
    for (let k = i; k < st.nPrev; k++) instHide(im, k); st.nPrev = i;
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
  function labels() { const c = cfgOf(), S = sim.S; APP.forEach((A, a) => setL(lblA[a], `${A.n}: ${sp(c.q[a])} авт/ц · дараалал ${nf(Math.max(S.qNow[a * 2], S.qNow[a * 2 + 1]), 0)} м`)); }
  function newSim() { sim = SigSim(cfgOf(), 7, 0); for (let i = 0; i < 480; i++) sim.step(0.25); st.nPrev = NI; } // 2 мин урьдчилан ажиллуулна
  function record(r, c) {
    const A = analyze(c, c.C), qm = Math.max(...r.q95); if (A.Xmax > 1) X.step(5);
    X.row([`${c.plan} фаз`, nf(r.tm.C, 0), nf(r.tm.Y, 3), Number.isFinite(r.tm.C0) ? nf(r.tm.C0, 0) : "∞", nf(A.Xmax, 2), nf(r.d, 1), nf(A.d, 1), LOS(r.d), nf(qm, 0)]);
    st.meas = st.meas.filter((p) => Math.abs(p[0] - r.tm.C) > 0.5); st.meas.push([r.tm.C, Math.min(250, r.d)]); st.meas.sort((p, q) => p[0] - q[0]); X.plotSet(1, st.meas);
    return A;
  }
  function measure() {
    if (st.jobs.length) { X.note("Өмнөх хэмжилт үргэлжилж байна — дуусахыг хүлээнэ үү"); return; }
    st.jobs.push({ c: cfgOf(), i: 0, sim: null, kind: "meas" }); X.note("15 минутын хэмжилтийг симуляцаар хийж байна…");
  }
  function sweepDone() {
    X.step(4); const best = st.meas.reduce((b, p) => (p[1] < b[1] ? p : b), [0, 1e9]), tm = timing(cfgOf());
    X.result(`Симуляцын хамгийн бага саатал <b>${nf(best[1], 1)} с/машин</b> нь C ≈ <b>${nf(best[0], 0)} с</b>-д; Вебстерийн C₀ = ${Number.isFinite(tm.C0) ? nf(tm.C0, 0) + " с" : "∞"}. Богино циклд алдагдсан хугацааны хувь их тул X → 1 болж саатал огцом өснө; урт циклд улааны хүлээлт (d₁) шугаман өснө — муруйн хотгор нь 0.75·C₀…1.5·C₀ мужид хавтгай байдаг (Вебстер).`);
  }
  function runJobs() {
    const t0 = performance.now();
    while (st.jobs.length && performance.now() - t0 < 12) {
      const j = st.jobs[0]; if (!j.sim) j.sim = SigSim(j.c, SIG_SEED, 300);
      if (!jobBudget(j, (q) => q.sim.step(SIG_DT), SIG_N, 40)) break;
      st.jobs.shift(); const r = { ...j.sim.stats(), tm: j.sim.tm };
      if (j.kind === "meas") measDone(j.c, r); else { record(r, j.c); if (j.last) sweepDone(); }
    }
  }
  function measDone(c, r) {
    const A = record(r, c); st.rec++; X.step(3);
    const dA = r.dA.map((v, a) => `${APP[a].s} ${nf(v, 0)}`).join(", ");
    X.result(`${c.plan} фазтай, C = <b>${nf(r.tm.C, 0)} с</b>: 15 минутын симуляцаар (${r.n} машин) хяналтын дундаж саатал <b>${nf(r.d, 1)} с/машин → LOS ${LOS(r.d)}</b> (HCM томьёогоор ${nf(A.d, 1)} с, ${LOS(A.d)}). Чиглэлээр: ${dA} с. Y = ${nf(r.tm.Y, 3)}, Вебстерийн C₀ = ${Number.isFinite(r.tm.C0) ? nf(r.tm.C0, 0) + " с" : "∞ (уулзвар хэт ачаалалтай — фазын схем эсвэл эгнээг өөрчлөх)"}; X<sub>max</sub> = ${nf(A.Xmax, 2)}${A.Xmax > 1 ? " — <b>хэт ханалт</b>: дараалал өсөн нэмэгдэнэ" : ""}.`);
  }
  const self = {
    title: "Гэрлэн дохиотой уулзвар — IDM микросимуляц, Вебстерийн оновчтой цикл, HCM саатал ба үйлчилгээний түвшин",
    goal: "Дөрвөн салаа гэрлэн дохиотой уулзварт чиглэл бүрийн ирэлтийн эрчим, зүүн эргэлтийн хувь, <b>фазын схем (2/3/4 фаз)</b>, <b>циклийн урт</b> ба <b>ногооны хуваарилалт</b>-аас хяналтын дундаж саатал, дарааллын урт, үйлчилгээний түвшин (LOS) хэрхэн хамаарахыг микросимуляцаар хэмжиж, <b>Вебстерийн оновчтой цикл C₀</b> ба HCM 2010-ын аналитик сааталтай харьцуулах.",
    kit: ["Уулзварын загвар 1:200 (2 + 2 эгнээ, 3.5 м; зүүн эргэлтийн тусгай эгнээ)", "Гэрлэн дохио 4 ш (улаан/шар/ногоон + зүүн эргэлтийн сум), хянагч", "Микросимуляц: IDM дагах загвар (v₀ = 50 км/ц, T = 1.0 с, a = 2.0 м/с², b = 2 м/с², s₀ = 2 м; ачааны машин 5 %: 10 м, T = 1.4 с, a = 1.0 м/с²)", "Зам тавьж өгөх зүүн эргэлт — эсрэг урсгалын завсар t_c = 4.5 с", "Хэмжилт: 5 мин бэлтгэл + 15 мин (HCM-ийн шинжилгээний үе), ижил санамсаргүй тоон дараалал"],
    theory: `<p><b>Урсгалын харьцаа</b> y = q/s (q — эрчим, s — ханалтын урсгал: шулуун эгнээ ≈ 1800·f<sub>HV</sub>·f<sub>RT</sub> авт/ц, f<sub>RT</sub> = 1 − 0.15·P<sub>RT</sub>). Фаз бүрийн шийдвэрлэх y<sub>i</sub>, Y = Σy<sub>i</sub>.</p>
<p><b>Вебстерийн оновчтой цикл:</b> C₀ = (1.5L + 5)/(1 − Y), L = n·l — алдагдсан хугацаа (фаз бүрд l = 4 с: эхлэлийн 2 с + төгсгөлийн 2 с). Үр дүнтэй ногоон g<sub>i</sub> = (C − L)·y<sub>i</sub>/Y, харагдах ногоон G = g − 1 с, шар 3 с, бүгд улаан 2 с.</p>
<p><b>HCM 2010 хяналтын саатал:</b> d = d₁ + d₂, d₁ = 0.5C(1 − g/C)² / [1 − min(1, X)·g/C], d₂ = 900T[(X − 1) + √((X − 1)² + 8kIX/(cT))], X = v/c, c = s·g/C, T = 0.25 ц, k = 0.5, I = 1. LOS: A ≤ 10, B ≤ 20, C ≤ 35, D ≤ 55, E ≤ 80, F &gt; 80 с/машин.</p>
<p><b>Зам тавьж өгөх зүүн эргэлт (Дрю):</b> s<sub>p</sub> = q<sub>o</sub>e<sup>−q<sub>o</sub>t<sub>c</sub>/3600</sup> / (1 − e<sup>−q<sub>o</sub>t<sub>f</sub>/3600</sup>) + «шургагч» 2 машин/цикл.</p>
<p><b>IDM:</b> dv/dt = a[1 − (v/v₀)⁴ − (s*/s)²], s* = s₀ + vT + vΔv/(2√(ab)). Симуляцын саатал = бодит явсан хугацаа − чөлөөт хугацаа (зогсолтын шугамаас 20 м хүртэл, оролтын хүлээлтийг оруулна).</p>`,
    safety: "Шар дохионы хугацааг Y = t<sub>r</sub> + v/(2a + 2Gg) (≈ 3–4 с), бүгд улааныг (w + l)/v-ээр тооцно. Циклийг хэт урт (&gt; 120–150 с) болгох нь явган зорчигчийн хүлээлтийг нэмж, улаан гэрлийг зөрчих эрсдэлийг өсгөнө; хамгаалагдсан зүүн эргэлт нь мөргөлдөөний цэгийг багасгана.",
    steps: ["Чиглэл бүрийн эрчим, зүүн эргэлтийн хувийг оруулж Y ба C₀-г унших", "Фазын схемийг (2/3/4) сонгож симуляцад дараалал, дохиог ажиглах", "«C₀ тохируулах» — оновчтой циклийг хэрэглэх", "«Хэмжих (15 мин)» — дундаж саатал, LOS, дарааллыг бүртгэх", "«Саатал–циклийн муруй» — C = 40…160 с-ийн симуляцыг онолын муруйтай харьцуулах", "Хэт ачаалал (X &gt; 1) үүсгэж Вебстерийн томьёо хүчингүй болохыг шалгах"],
    params: [
      { k: "plan", n: "Фазын схем", opts: [["2", "2 фаз (зүүн эргэлт — зам тавьж)"], ["3", "3 фаз (З–Б хамгаалагдсан зүүн)"], ["4", "4 фаз (бүх зүүн хамгаалагдсан)"]], v: "2" },
      { k: "C", n: "Циклийн урт C", u: "с", min: 30, max: 180, step: 5, v: 70 },
      { k: "split", n: "Ногооны хуваарилалт", opts: [["web", "Вебстер (y-тэй пропорционал)"], ["eq", "Тэнцүү"]], v: "web" },
      { k: "qE", n: "Зүүн зүгээс ирэх эрчим", u: "авт/ц", min: 0, max: 1200, step: 50, v: 650 },
      { k: "qW", n: "Баруун зүгээс ирэх эрчим", u: "авт/ц", min: 0, max: 1200, step: 50, v: 600 },
      { k: "qN", n: "Хойдоос ирэх эрчим", u: "авт/ц", min: 0, max: 900, step: 50, v: 300 },
      { k: "qS", n: "Өмнөдөөс ирэх эрчим", u: "авт/ц", min: 0, max: 900, step: 50, v: 350 },
      { k: "pL", n: "Зүүн эргэлтийн хувь (баруун — 15 %)", u: "%", min: 0, max: 35, step: 1, v: 15 },
      { k: "spd", n: "Симуляцын хурд", opts: [["1", "×1 (бодит хугацаа)"], ["3", "×3"], ["8", "×8"]], v: "3" },
    ],
    actions: [{ k: "run", n: "Түр зогсоох", icon: "pause", pri: true }, { k: "meas", n: "Хэмжих (15 мин)", icon: "rec" }, { k: "c0", n: "C₀ тохируулах", icon: "timer" }, { k: "sweep", n: "Саатал–циклийн муруй", icon: "zap" }, { k: "re", n: "Дахин эхлүүлэх", icon: "reset" }],
    chart: { x: "Циклийн урт C, с", y: "Дундаж саатал d, с/машин", type: "both", xr: [30, 180], series: [{ n: "HCM онол", c: "#2563eb" }, { n: "Симуляц", c: "#e11d48" }] },
    cols: ["Схем", "C, с", "Y", "C₀, с", "X_max", "d симул., с", "d HCM, с", "LOS", "Дараалал 95%, м"],
    view: { pos: [0, 11.2, 6.4], target: [0, -0.4, -4.1] },
    reset() { st.jobs.length = 0; newSim(); rebuildCurve(); X.result(""); },
    onParam(k) {
      if (k === "spd") return;
      sim.setCfg(cfgOf()); rebuildCurve();
      X.step(k === "plan" ? 1 : 0);
    },
    onAction(k) {
      if (k === "run") { st.run = !st.run; X.act("run", { n: st.run ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: st.run ? "pause" : "play", on: !st.run }); }
      else if (k === "re") { newSim(); }
      else if (k === "c0") { const tm = timing(cfgOf()); if (!Number.isFinite(tm.C0) || tm.C0 > 180) { X.setParam("C", 180); X.note(`Y = ${nf(tm.Y, 2)} — уулзвар хэт ачаалалтай, C₀ хязгааргүй. Хамгийн их цикл 180 с-ийг тавилаа.`, true); }
        else X.setParam("C", clamp(Math.round(tm.C0 / 5) * 5, 30, 180)); sim.setCfg(cfgOf()); rebuildCurve(); X.step(2); }
      else if (k === "meas") measure();
      else if (k === "sweep") { if (st.jobs.length) { X.note("Өмнөх хэмжилт үргэлжилж байна — дуусахыг хүлээнэ үү"); return; }
        const L0 = [40, 50, 60, 70, 80, 90, 100, 120, 140, 160]; L0.forEach((C, i) => st.jobs.push({ c: { ...cfgOf(), C }, i: 0, sim: null, kind: "sweep", last: i === L0.length - 1 }));
        X.note("Саатал–циклийн муруй: 10 симуляц (тус бүр 20 мин) — явцыг заалтаас харна уу"); }
    },
    tick(dt) {
      if (st.jobs.length) runJobs();
      if (st.run && sim) { const h = dt * (+X.p.spd || 3); let n = Math.max(1, Math.ceil(h / 0.25)); const d = h / n; while (n--) sim.step(d); }
      paintCars(); paintHeads();
      if (st.gOv(dt)) drawOv();
      if (st.gLb(dt)) { labels(); if (sim.t > 60) X.step(1); }
    },
    read() {
      const tm = sim.tm, tc = sim.t % tm.C; let ph = 0; for (let i = 0; i < tm.n; i++) if (tc >= tm.st[i]) ph = i;
      const rec = sim.S.recent, dl = rec.length ? rec.reduce((s, v) => s + v, 0) / rec.length : 0, A = an || analyze(cfgOf());
      return [["Цикл (бодит) / алдагдсан L", `${nf(tm.C, 0)} / ${nf(tm.Lost, 0)}`, "с"], ["Идэвхтэй фаз", `${ph + 1}: ${tm.ph[ph].n.split(" (")[0]}`], ["Ногоон G (фазаар)", tm.G.map((g) => nf(g, 0)).join(" / "), "с"],
        ["Y = Σy / Вебстер C₀", `${nf(tm.Y, 3)} / ${Number.isFinite(tm.C0) ? nf(tm.C0, 0) + " с" : "∞"}`], ["X_max (HCM) / d HCM", `${nf(A.Xmax, 2)} / ${nf(A.d, 1)} с (${LOS(A.d)})`],
        ["Саатал (сүүлийн " + rec.length + " машин)", nf(dl, 1), "с/машин"], ["Дараалал Х / З / Ө / Б", [0, 1, 2, 3].map((a) => nf(Math.max(sim.S.qNow[a * 2], sim.S.qNow[a * 2 + 1]), 0)).join(" / "), "м"],
        ["Уулзварт байгаа машин", String(sim.count())], ["Симуляцын хугацаа", nf(sim.t / 60, 1), "мин"]].concat(st.jobs.length ? [["Хэмжилтийн явц", `${st.jobs[0].kind === "sweep" ? "C = " + st.jobs[0].c.C + " с, " : ""}${nf(st.jobs[0].i / SIG_N * 100, 0)} % (үлдсэн ${st.jobs.length})`]] : []);
    },
    busy: () => st.jobs.length > 0,
    snap: () => ({ run: st.run, meas: st.meas }),
    load(s) { if (!s) return; st.run = s.run !== false; X.act("run", { n: st.run ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: st.run ? "pause" : "play", on: !st.run });
      if (Array.isArray(s.meas)) { st.meas = s.meas.filter((p) => Array.isArray(p) && p.length === 2).map((p) => [+p[0], +p[1]]); X.plotSet(1, st.meas); } },
    dispose() { TX.free(); cg.dispose(); },
  };
  return self;
};

/* =====================================================================================================
   ring — Сугиямагийн цагираг зам: IDM + стохастик хурдатгал, урсгал–нягтын үндсэн диаграмм
   ===================================================================================================== */
const RLEN = 4.2, RS0 = 1.5, RA = 1.0, RB = 1.5, RTAU = 2.0;
// IDM-ийн тэнцвэрийн хурд (завсар s-д): s = (s₀ + vT)/√(1 − (v/v₀)⁴) → хоёртын хайлт
function idmEq(s, v0, Tg) { if (s <= RS0) return 0; let a = 0, b = v0; for (let i = 0; i < 50; i++) { const v = (a + b) / 2, se = (RS0 + v * Tg) / Math.sqrt(Math.max(1e-9, 1 - (v / v0) ** 4)); if (se < s) a = v; else b = v; } return (a + b) / 2; }
function RingSim(c0, seed) {
  const R = rng(seed), N = c0.N, Lr = c0.Lr, x = new Float64Array(N), v = new Float64Array(N), xi = new Float64Array(N), ac = new Float64Array(N);
  let c = c0, t = 0, brk = 0, D = 0, Tw = 0, det = 0, detV = 0, vS = 0, vS2 = 0, vN = 0, vMin = 1e9, stopT = 0;
  const sp0 = Lr / N, ve = idmEq(sp0 - RLEN, c.v0, c.T);
  for (let i = 0; i < N; i++) { x[i] = (i * sp0 + (R() - 0.5) * 0.4 + Lr) % Lr; v[i] = ve; }
  function step(dt, meas) {
    t += dt; const sq = Math.sqrt(2 * dt / RTAU);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N; let gap = N === 1 ? Lr : x[j] - x[i]; if (gap <= 0) gap += Lr; gap -= RLEN;
      const dv = v[i] - v[j], ss = RS0 + Math.max(0, v[i] * c.T + v[i] * dv / (2 * Math.sqrt(RA * RB)));
      xi[i] += -xi[i] * dt / RTAU + sq * gauss(R);
      ac[i] = RA * (1 - (v[i] / c.v0) ** 4 - (ss / Math.max(gap, 0.05)) ** 2) + c.sig * xi[i];
      if (i === 0 && brk > 0) ac[i] = Math.min(ac[i], -5);
    }
    if (brk > 0) brk -= dt;
    for (let i = 0; i < N; i++) {
      const nv = Math.max(0, v[i] + Math.max(-9, ac[i]) * dt), dx = Math.max(0, (v[i] + nv) / 2 * dt), ox = x[i];
      x[i] += dx; if (x[i] >= Lr) x[i] -= Lr; v[i] = nv;
      if (meas) { D += dx; if (x[i] < ox) { det++; detV += nv; } vS += nv; vS2 += nv * nv; vN++; if (nv < vMin) vMin = nv; if (nv < 1) stopT += dt; }
    }
    // мөргөлдөөнөөс хамгаалах (дараалал хадгална)
    for (let i = 0; i < N && N > 1; i++) { const j = (i + 1) % N; let gap = x[j] - x[i]; if (gap <= 0) gap += Lr; if (gap - RLEN < 0.2) { x[i] = (x[j] - RLEN - 0.2 + Lr) % Lr; v[i] = Math.min(v[i], v[j]); } }
    if (meas) Tw += dt;
  }
  return { N, Lr, x, v, step, get t() { return t; }, set c(n) { c = n; }, brake() { brk = 2.0; },
    stats() { const vm = vN ? vS / vN : 0, sd = vN ? Math.sqrt(Math.max(0, vS2 / vN - vm * vm)) : 0, k = N / Lr * 1000, q = Tw > 0 ? D / (Lr * Tw) * 3600 : 0;
      return { k, q, v: k > 0 ? q / k : 0, sd: sd * 3.6, vmin: vMin < 1e8 ? vMin * 3.6 : 0, stop: Tw > 0 ? stopT / (N * Tw) : 0, qDet: Tw > 0 ? det / Tw * 3600 : 0, vDet: det ? detV / det * 3.6 : 0 }; },
    reset() { D = 0; Tw = 0; det = 0; detV = 0; vS = 0; vS2 = 0; vN = 0; vMin = 1e9; stopT = 0; } };
}
const RING_DT = 0.1, RING_N = 600 / RING_DT, RING_SEED = 4242; // 5 мин бэлтгэл + 5 мин хэмжилт (кадр бүрд хэсэгчлэн тооцно)
const ringState = (r) => (r.vmin < 3 && r.sd > 3 ? "зогсолт-хөдөлгөөн" : r.sd > 2.5 ? "тогтворгүй (долгион)" : "жигд урсгал");

MODES.ring = (X) => {
  const CX = -3.4, CZ = 0.15, RV = 2.85, BY = 0.1;
  const TX = texReg(), st = { run: true, gMon: gate(3), gLb: gate(4), jobs: [], pts: [], live: [], sampT: 0, buf: null, bi: 0, bn: 0, rec: 0, Nused: 0, liveW: [] };
  const P = () => X.p, Lr = () => +P().Lr, Nmax = () => Math.floor(Lr() / (RLEN + RS0 + 0.6)), cfg = (N) => ({ N: N ?? clamp(+P().N, 1, Nmax()), Lr: Lr(), v0: +P().v0 / 3.6, T: +P().T, sig: +P().sig });
  // --- 3D: цагираг зам ---
  X.tag(X.add(X.cyl(RV + 0.6, RV + 0.62, BY, X.mat("#6b7d4a", { r: 0.95 }), { seg: 72 }), CX, 0, CZ), "Туршилтын талбай (Сугиямагийн туршилт, 2008: 230 м тойрог, 22 машин)");
  const [acv, acx] = canvas(1024, 64); acx.fillStyle = "#3d434c"; acx.fillRect(0, 0, 1024, 64); for (let i = 0; i < 900; i++) { acx.fillStyle = i % 2 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.08)"; acx.fillRect((i * 97) % 1024, (i * 31) % 64, 2, 2); }
  acx.fillStyle = "#f8fafc"; acx.fillRect(0, 2, 1024, 3); acx.fillRect(0, 59, 1024, 3);
  const atex = TX.make(acv); atex.wrapS = T.RepeatWrapping; atex.repeat.set(6, 1);
  const ringGeo = new T.RingGeometry(RV - 0.27, RV + 0.27, 120, 1); // UV-г цагиргийн дагуу (u — өнцөг, v — радиус)
  { const pa = ringGeo.attributes.position, uv = ringGeo.attributes.uv; for (let i = 0; i < pa.count; i++) { const px = pa.getX(i), py = pa.getY(i), r = Math.hypot(px, py); let a = Math.atan2(py, px) / TAU; if (a < 0) a += 1; uv.setXY(i, a, (r - (RV - 0.27)) / 0.54); } }
  // оёдлын (0/1) засвар: сүүлийн хэсэгт u=0 → 1
  { const uv = ringGeo.attributes.uv, idx = ringGeo.index; for (let f = 0; f < idx.count; f += 3) { const a = idx.getX(f), b = idx.getX(f + 1), c = idx.getX(f + 2), us = [uv.getX(a), uv.getX(b), uv.getX(c)]; if (Math.max(...us) - Math.min(...us) > 0.5) for (const k of [a, b, c]) if (uv.getX(k) < 0.5) uv.setX(k, 1); } }
  const track = X.add(mesh(ringGeo, new T.MeshStandardMaterial({ map: atex, roughness: 0.9 })), CX, BY + 0.003, CZ); track.rotation.x = -Math.PI / 2; X.tag(track, "Цагираг зам (нэг эгнээ, гүйцэж түрүүлэхгүй)");
  const loop = X.add(X.box(0.04, 0.006, 0.5, basic(X, { c: "#facc15" })), CX + RV, BY + 0.004, CZ); X.tag(loop, "Индукцийн гогцоо (детектор): q ба цэгийн хурд");
  const pole = X.add(X.cyl(0.035, 0.05, 2.4, X.mat("#9ca3af", { m: 0.6, r: 0.35 })), CX, BY, CZ); X.tag(pole, "Төвийн шон — 360° камер (машин бүрийн траекторыг бичнэ)");
  const camB = X.add(X.sphere(0.13, X.mat("#111827", { r: 0.3, m: 0.4 })), CX, BY + 2.5, CZ); X.tag(camB, "360° камер");
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.3; X.add(mesh(new T.ConeGeometry(0.06, 0.18, 12), X.mat("#f97316")), CX + (RV + 0.4) * Math.cos(a), BY + 0.09, CZ - (RV + 0.4) * Math.sin(a)); }
  const lbRing = X.label("", [CX, BY + 0.05, CZ + RV + 1.15]), lbDet = X.label("Детектор", [CX + RV + 0.35, BY + 0.25, CZ + 0.4]), lbCam = X.label("360° камер", [CX, BY + 2.85, CZ]);
  // машинууд
  const NI = 64, cg = carGeo(), im = new T.InstancedMesh(cg, new T.MeshStandardMaterial({ roughness: 0.45, metalness: 0.15 }), NI);
  im.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < NI; i++) { instHide(im, i); im.setColorAt(i, _c.set(0xffffff)); } X.g.add(im); X.tag(im, "Машин (өнгө — хурд: улаан зогссон → ногоон чөлөөт)");
  // монитор: хугацаа–зайн диаграмм
  const mon = X.monitor({ w: 4.8, h: 2.95 }); X.add(mon.g, 4.75, 0, -1.3, -0.3); X.tag(mon.g, "Дэлгэц: хугацаа–зайн (траекторын) диаграмм");
  const NSAMP = 480, DTS = 0.5; // 240 с цонх
  let sim = null;
  function newSim() { const c = cfg(); sim = RingSim(c, 11); st.Nused = c.N; st.buf = new Float32Array(NSAMP * c.N * 2); st.bi = 0; st.bn = 0; st.sampT = 0; st.liveW = []; for (let i = 0; i < 2400; i++) { sim.step(0.1, false); if (i % 5 === 4) sample(); } } // 4 мин урьдчилан (диаграммын цонх дүүрнэ)
  function sample() { const N = sim.N, o = st.bi * N * 2; for (let i = 0; i < N; i++) { st.buf[o + i * 2] = sim.x[i]; st.buf[o + i * 2 + 1] = sim.v[i]; } st.bi = (st.bi + 1) % NSAMP; st.bn = Math.min(NSAMP, st.bn + 1); }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, N = sim.N, L0 = sim.Lr, v0 = +P().v0 / 3.6;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const x0 = 78, x1 = W - 20, y0 = 64, y1 = H - 58;
    txt(c, "Хугацаа–зайн диаграмм", 20, 30, { f: F(30, 800), c: "#e2e8f0" });
    txt(c, `N = ${N} · L = ${L0} м · k = ${nf(N / L0 * 1000, 0)} авт/км`, W - 20, 30, { f: F(26, 700), c: "#fde68a", a: "right" });
    c.strokeStyle = "#334155"; c.lineWidth = 1; for (let k = 0; k <= 4; k++) { const y = y1 - (y1 - y0) * k / 4; line(c, x0, y, x1, y, 1, "#1e293b"); txt(c, nf(L0 * k / 4, 0), x0 - 8, y, { f: F(18, 600), c: "#94a3b8", a: "right" }); }
    for (let k = 0; k <= 8; k++) { const x = x0 + (x1 - x0) * k / 8; line(c, x, y0, x, y1, 1, "#1e293b"); txt(c, nf(-240 + k * 30, 0), x, y1 + 18, { f: F(18, 600), c: "#94a3b8", a: "center" }); }
    txt(c, "t, с (одоо = 0)", (x0 + x1) / 2, y1 + 42, { f: F(19, 700), c: "#cbd5e1", a: "center" });
    c.save(); c.translate(24, (y0 + y1) / 2); c.rotate(-Math.PI / 2); txt(c, "x, м", 0, 0, { f: F(19, 700), c: "#cbd5e1", a: "center" }); c.restore();
    const nb = 8, bins = Array.from({ length: nb }, () => []), sx = (x1 - x0) / NSAMP, sy = (y1 - y0) / L0;
    for (let s = 0; s < st.bn; s++) { const idx = (st.bi - 1 - s + NSAMP * 2) % NSAMP, o = idx * N * 2, px = x1 - s * sx;
      for (let i = 0; i < N; i++) { const b = Math.min(nb - 1, Math.floor(st.buf[o + i * 2 + 1] / (v0 * 0.5) * nb)); bins[b].push(px, y1 - st.buf[o + i * 2] * sy); } }
    bins.forEach((arr, b) => { c.fillStyle = speedCss(b / (nb - 1)); c.beginPath(); for (let k = 0; k < arr.length; k += 2) c.rect(arr[k] - 1.5, arr[k + 1] - 1.5, 3, 3); c.fill(); });
    for (let b = 0; b < nb; b++) { c.fillStyle = speedCss(b / (nb - 1)); c.fillRect(x0 + b * 34, H - 16, 30, 8); }
    txt(c, `хурд 0 → ${nf(v0 * 0.5 * 3.6, 0)}+ км/ц`, x0 + nb * 34 + 8, H - 12, { f: F(17, 600), c: "#94a3b8" });
    mon.refresh();
  }
  function paintCars() {
    const N = sim.N, s = RV / (sim.Lr / TAU), v0 = +P().v0 / 3.6;
    for (let i = 0; i < NI; i++) {
      if (i >= N) { instHide(im, i); continue; }
      const th = sim.x[i] / sim.Lr * TAU, cx = CX + RV * Math.cos(th), cz = CZ - RV * Math.sin(th), ang = Math.atan2(Math.cos(th), -Math.sin(th));
      instPut(im, i, cx + Math.sin(th) * RLEN / 2 * s, BY + 0.005, cz + Math.cos(th) * RLEN / 2 * s, ang, s, s, s * 1.0);
      im.setColorAt(i, speedCol(X, sim.v[i] / (v0 * 0.5), _c));
    }
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }
  function fitPlot() {
    const pts = st.pts.slice().sort((a, b) => a[0] - b[0]); X.plotSet(0, pts.map((p) => [p[0], p[1]]));
    const fp = pts.filter((p) => p[2] > 0.5); let fit = null;
    if (fp.length >= 3) { const f = X.linfit(fp.map((p) => [p[0], p[2]])); if (f && f.a < 0 && f.b > 0) fit = { vf: f.b, kj: -f.b / f.a, r2: f.r2 }; }
    st.fit = fit;
    if (fit) { const c = []; for (let k = 0; k <= fit.kj + 0.01; k += fit.kj / 30) c.push([k, fit.vf * k * (1 - k / fit.kj)]); X.plotSet(1, c); } else X.plotSet(1, []);
    const crit = pts.find((p) => p[3] > 2.5), lines = []; if (crit) lines.push({ x: crit[0], n: "долгион эхлэх", c: "#dc2626" }); if (fit) lines.push({ x: fit.kj / 2, n: "k_c (Г.)", c: "#16a34a" });
    X.chartCfg({ lines }); return { fit, crit };
  }
  function addPoint(r, N) {
    st.pts = st.pts.filter((p) => Math.abs(p[0] - r.k) > 0.3); st.pts.push([r.k, r.q, r.v, r.sd, r.vmin]);
    X.row([String(N), String(Lr()), nf(r.k, 1), nf(r.v, 1), sp(r.q), nf(r.sd, 1), nf(r.vmin, 1), ringState(r)]);
  }
  const sigK = () => [P().Lr, P().v0, P().T, P().sig].join("|");
  function runJobs() {
    const t0 = performance.now();
    while (st.jobs.length && performance.now() - t0 < 12) {
      const j = st.jobs[0]; if (!j.sim) j.sim = RingSim(j.c, RING_SEED);
      if (!jobBudget(j, (q) => q.sim.step(RING_DT, q.i >= RING_N / 2), RING_N, 50)) break;
      st.jobs.shift(); const r = j.sim.stats();
      if (j.kind === "meas") self._measDone(j.c, r); else { addPoint(r, j.c.N); if (j.last) st.sweepEnd = true; }
    }
  }
  const self = {
    title: "Урсгал–нягтын диаграмм — Сугиямагийн цагираг зам, IDM, «хий үзэгдэл» түгжрэл, Гриншилдсийн загвар",
    goal: "Нэг эгнээтэй цагираг замд N машин гүйлгэж (Сугияма нар, 2008: 230 м, 22 машин), гадны саадгүй байхад нягт тодорхой хэмжээнээс давахад <b>зогсолт-хөдөлгөөний долгион</b> (phantom jam) өөрөө үүсч, урсгалын эсрэг чиглэлд ≈ 15–20 км/ц хурдтай тархахыг хугацаа–зайн диаграммаар ажиглах; нягтын мужаар <b>урсгал–нягтын үндсэн диаграмм</b> хэмжиж, <b>Гриншилдсийн</b> загвараар тохируулан чөлөөт хурд v<sub>f</sub>, түгжрэлийн нягт k<sub>j</sub>, багтаамж q<sub>max</sub>-ыг тодорхойлох.",
    kit: ["Цагираг туршилтын зам (230 / 314 / 500 м), загвар масштабтай", "N машин — IDM жолоочийн загвар + Орнштейн–Уленбекийн стохастик хурдатгал", "Индукцийн гогцоо (детектор)", "Төвийн 360° камер → траекторын бичлэг", "Дэлгэц: хугацаа–зайн диаграмм (240 с)", "Хэмжилт: 5 мин бэлтгэл + 5 мин, Эдигийн ерөнхий тодорхойлолт"],
    theory: `<p><b>Үндсэн хамаарал:</b> q = k·v (q — урсгал, авт/ц; k — нягт, авт/км; v — орон зайн дундаж хурд). <b>Эдигийн</b> тодорхойлолтоор хугацаа–зайн муж A-д: q = Σd<sub>i</sub>/|A|, k = Σt<sub>i</sub>/|A| (цагираг дээр k = N/L).</p>
<p><b>Гриншилдс (1935):</b> v = v<sub>f</sub>(1 − k/k<sub>j</sub>) → q = v<sub>f</sub>k − (v<sub>f</sub>/k<sub>j</sub>)k², багтаамж q<sub>max</sub> = v<sub>f</sub>k<sub>j</sub>/4 нь k<sub>c</sub> = k<sub>j</sub>/2 үед. Шугаман регрессээр v(k)-аас v<sub>f</sub>, k<sub>j</sub>-г олно.</p>
<p><b>IDM:</b> dv/dt = a[1 − (v/v₀)⁴ − (s*/s)²] + σξ(t), s* = s₀ + vT + vΔv/(2√(ab)); a = 1.0, b = 1.5 м/с², s₀ = 1.5 м, урт 4.2 м; ξ — τ = 2 с хамааралтай шуугиан (жолоочийн тогтворгүй байдал).</p>
<p><b>Тогтворгүй байдал:</b> жигд урсгал нь нягтын дунд мужид «мөр»-ийн (string) тогтворгүй болж, жижиг хэлбэлзэл ургаж түгжрэлийн долгион үүсгэнэ — ямар нэг саадгүйгээр (Сугиямагийн туршилт). Долгион арын чиглэлд c ≈ −15…−20 км/ц хурдтай тархдаг.</p>`,
    safety: "Бодит туршилтыг хаалттай талбайд, бага хурдтай, жолооч нарт урьдчилан заавар өгч явуулдаг. Зогсолт-хөдөлгөөний долгион нь арын мөргөлдөөн, түлшний зарцуулалт, утааг нэмэгдүүлдэг — дасан зохицох аялалын хяналт (ACC) ба хурдыг жигдлэх нь долгионыг бууруулна.",
    steps: ["N = 22, L = 230 м-ээр эхлүүлж 2–3 минут ажиглах", "Хугацаа–зайн диаграммд долгион үүсч ухрахыг тэмдэглэх", "«Нэг машин тоормослох» — цочролын тархалтыг сул ба их нягтад харьцуулах", "«Хэмжих (5 мин)» — одоогийн N-д k, q, v-г бүртгэх", "«Үндсэн диаграмм» — k-ийн мужаар автомат хэмжилт хийх", "Гриншилдсийн тохируулгаар v_f, k_j, q_max-ыг тодорхойлох"],
    params: [
      { k: "N", n: "Машины тоо N", u: "ш", min: 4, max: 60, step: 1, v: 22 },
      { k: "Lr", n: "Цагиргийн урт L", opts: [["230", "230 м (Сугияма, 2008)"], ["314", "314 м (Ø 100 м)"], ["500", "500 м"]], v: "230" },
      { k: "v0", n: "Хүссэн хурд v₀", u: "км/ц", min: 30, max: 90, step: 5, v: 50 },
      { k: "T", n: "Аюулгүй цагийн завсар T", u: "с", min: 0.6, max: 2.0, step: 0.1, v: 0.9 },
      { k: "sig", n: "Жолоочийн шуугиан σ", u: "м/с²", min: 0, max: 1, step: 0.05, v: 0.3 },
      { k: "spd", n: "Симуляцын хурд", opts: [["1", "×1"], ["4", "×4"], ["10", "×10"]], v: "4" },
    ],
    actions: [{ k: "run", n: "Түр зогсоох", icon: "pause", pri: true }, { k: "brk", n: "Нэг машин тоормослох", icon: "stop" }, { k: "meas", n: "Хэмжих (5 мин)", icon: "rec" }, { k: "sweep", n: "Үндсэн диаграмм", icon: "zap" }, { k: "re", n: "Дахин эхлүүлэх", icon: "reset" }],
    chart: { x: "Нягт k, авт/км", y: "Урсгал q, авт/ц", type: "both", xr: [0, 180], series: [{ n: "Хэмжсэн (Эди)", c: "#2563eb" }, { n: "Гриншилдс", c: "#16a34a" }, { n: "Одоо (60 с)", c: "#e11d48" }] },
    cols: ["N", "L, м", "k, авт/км", "v̄, км/ц", "q, авт/ц", "σv, км/ц", "v_min, км/ц", "Төлөв"],
    view: { pos: [0.6, 10.2, 13.6], target: [0.6, 1.0, -0.1] },
    reset() { newSim(); st.jobs.length = 0; st.pts = []; st.sk = sigK(); X.plotClear(); X.result(""); },
    onParam(k) {
      if (k === "spd") return;
      if (k === "N" || k === "Lr") { if (+P().N > Nmax()) { X.setParam("N", Nmax()); X.note(`L = ${Lr()} м цагирагт ${Nmax()}-аас олон машин багтахгүй (түгжрэлийн нягт ≈ ${nf(1000 / (RLEN + RS0), 0)} авт/км)`); } newSim(); X.step(0); }
      else { sim.c = cfg(sim.N); }
      if (sigK() !== st.sk) { if (st.jobs.length) { st.jobs.length = 0; X.note("Тохиргоо өөрчлөгдсөн тул хэмжилтийг цуцаллаа"); } st.sk = sigK(); st.pts = []; X.plotSet(0, []); X.plotSet(1, []); X.chartCfg({ lines: [] }); }
    },
    onAction(k) {
      if (k === "run") { st.run = !st.run; X.act("run", { n: st.run ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: st.run ? "pause" : "play", on: !st.run }); }
      else if (k === "re") newSim();
      else if (k === "brk") { sim.brake(); X.note("1-р машин 2 с турш −5 м/с²-ээр тоормослоо — цочролын долгионыг диаграммаас ажигла"); X.step(2); }
      else if (k === "meas") { if (st.jobs.length) { X.note("Өмнөх хэмжилт үргэлжилж байна — дуусахыг хүлээнэ үү"); return; }
        st.jobs.push({ c: cfg(), i: 0, sim: null, kind: "meas" }); X.note("10 минутын (5 + 5) хэмжилтийг симуляцаар хийж байна…"); }
      else if (k === "sweep") { if (st.jobs.length) { X.note("Өмнөх хэмжилт үргэлжилж байна — дуусахыг хүлээнэ үү"); return; }
        const nm = Nmax(), list = []; for (let kk = 10; kk <= 1000 / (RLEN + RS0) - 8; kk += 10) { const N = Math.max(2, Math.round(kk * Lr() / 1000)); if (N <= nm && !list.includes(N)) list.push(N); }
        list.forEach((N, i) => st.jobs.push({ c: cfg(N), i: 0, sim: null, kind: "sweep", last: i === list.length - 1 }));
        X.note(`Үндсэн диаграмм: ${list.length} нягтад симуляц (тус бүр 10 мин) — явцыг заалтаас харна уу`); }
    },
    _measDone(c, r) { addPoint(r, c.N); const { fit } = fitPlot(); st.rec++; X.step(3);
        X.result(`N = ${c.N} (k = <b>${nf(r.k, 1)} авт/км</b>): q = <b>${sp(r.q)} авт/ц</b>, v̄ = ${nf(r.v, 1)} км/ц, σ<sub>v</sub> = ${nf(r.sd, 1)} км/ц, v<sub>min</sub> = ${nf(r.vmin, 1)} км/ц → <b>${ringState(r)}</b>. Детектор: ${sp(r.qDet)} авт/ц, цэгийн (хугацааны) дундаж хурд ${nf(r.vDet, 1)} км/ц.${fit ? ` Гриншилдс: v<sub>f</sub> = ${nf(fit.vf, 1)} км/ц, k<sub>j</sub> = ${nf(fit.kj, 0)} авт/км.` : ""}`); },
    tick(dt) {
      if (st.jobs.length) runJobs();
      if (st.sweepEnd) { st.sweepEnd = false; { const { fit, crit } = fitPlot(); X.step(4); if (fit) X.step(5);
          const mx = st.pts.reduce((b, p) => (p[1] > b[1] ? p : b), [0, 0]);
          X.result(`Хэмжсэн хамгийн их урсгал <b>${sp(mx[1])} авт/ц</b> нь k ≈ ${nf(mx[0], 0)} авт/км-д. ${fit ? `Гриншилдсийн тохируулга: v<sub>f</sub> = <b>${nf(fit.vf, 1)} км/ц</b>, k<sub>j</sub> = <b>${nf(fit.kj, 0)} авт/км</b>, q<sub>max</sub> = v<sub>f</sub>k<sub>j</sub>/4 = <b>${sp(fit.vf * fit.kj / 4)} авт/ц</b> (k<sub>c</sub> = ${nf(fit.kj / 2, 0)}), R² = ${nf(fit.r2, 3)}.` : ""} ${crit ? `Зогсолт-хөдөлгөөний долгион k ≈ <b>${nf(crit[0], 0)} авт/км</b>-ээс эхэлж, урсгал онолын муруйгаас доош «тараагдсан» болно (метатогтвортой муж).` : "Энэ тохиргоонд жигд урсгал тогтвортой байлаа."} Гриншилдсийн шугаман загвар нь IDM-ийн гурвалжин маягийн диаграммыг ойролцоолдог тул чөлөөт урсгалын салаанд урсгалыг бага, түгжрэлийн салаанд их үнэлнэ.`); } }
      if (st.run) { const h = dt * (+P().spd || 4); let n = Math.max(1, Math.ceil(h / 0.1)); const d = h / n;
        while (n--) { sim.step(d, false); st.sampT += d; if (st.sampT >= DTS) { st.sampT -= DTS; sample(); st.liveW.push(sim.v.reduce((s, v) => s + v, 0) / sim.N); if (st.liveW.length > 120) st.liveW.shift(); } } }
      paintCars();
      if (st.gMon(dt)) { drawMon(); const vm = st.liveW.length ? st.liveW.reduce((s, v) => s + v, 0) / st.liveW.length : 0, k = sim.N / sim.Lr * 1000; X.plotSet(2, [[k, k * vm * 3.6]]); }
      if (st.gLb(dt)) { setL(lbRing, `L = ${sim.Lr} м, N = ${sim.N}, масштаб 1:${Math.round(sim.Lr / TAU / RV * 10)}`); if (sim.t > 90) X.step(1); }
    },
    read() {
      const N = sim.N; let vm = 0, mn = 1e9, mx = 0, ns = 0; for (let i = 0; i < N; i++) { vm += sim.v[i]; mn = Math.min(mn, sim.v[i]); mx = Math.max(mx, sim.v[i]); if (sim.v[i] < 1) ns++; } vm /= N;
      let sd = 0; for (let i = 0; i < N; i++) sd += (sim.v[i] - vm) ** 2; sd = Math.sqrt(sd / N);
      const k = N / sim.Lr * 1000, ve = idmEq(sim.Lr / N - RLEN, +P().v0 / 3.6, +P().T);
      return [["Нягт k = N/L", nf(k, 1), "авт/км"], ["Дундаж хурд v̄", nf(vm * 3.6, 1), "км/ц"], ["Урсгал q = k·v̄", sp(k * vm * 3.6), "авт/ц"], ["Хурдны хэлбэлзэл σv", nf(sd * 3.6, 1), "км/ц"],
        ["Хамгийн бага / их хурд", `${nf(mn * 3.6, 1)} / ${nf(mx * 3.6, 1)}`, "км/ц"], ["Зогссон машин (v < 1 м/с)", String(ns)], ["IDM тэнцвэрийн хурд (жигд)", nf(ve * 3.6, 1), "км/ц"], ["Симуляцын хугацаа", nf(sim.t, 0), "с"]].concat(st.jobs.length ? [["Хэмжилтийн явц", `N = ${st.jobs[0].c.N}: ${nf(st.jobs[0].i / RING_N * 100, 0)} % (үлдсэн ${st.jobs.length})`]] : []);
    },
    busy: () => st.jobs.length > 0,
    snap: () => ({ run: st.run, pts: st.pts }),
    load(s) { if (!s) return; st.run = s.run !== false; X.act("run", { n: st.run ? "Түр зогсоох" : "Үргэлжлүүлэх", icon: st.run ? "pause" : "play", on: !st.run });
      if (Array.isArray(s.pts)) { st.pts = s.pts.filter((p) => Array.isArray(p) && p.length >= 5).map((p) => p.map(Number)); fitPlot(); } },
    dispose() { TX.free(); cg.dispose(); },
  };
  return self;
};

/* =====================================================================================================
   survey — трасс тавих: хэвтээ муруй, нивелирийн явц, босоо муруй, газар шорооны ажил (масс-тээвэр)
   Бодит координат (м): E — зүүн, N — хойд; загвар: x = E/30, z = −N/30 (1:300), өндөр ×2 (1 дм = 15 м).
   ===================================================================================================== */
const fmtCh = (ch) => { const k = Math.floor(ch / 1000 + 1e-9), m = ch - k * 1000; return `${k}+${m.toFixed(2).padStart(6, "0")}`; };
const dms = (deg) => { const s = Math.round(Math.abs(deg) * 3600), d = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return `${deg < 0 ? "−" : ""}${d}°${String(m).padStart(2, "0")}′${String(x).padStart(2, "0")}″`; };
const _sd = T ? new T.Vector3() : null;
// segP(mesh, a, b) — суурь y=0, өндөр 1 цилиндрийг a → b хооронд байрлуулна
function segP(m, ax, ay, az, bx, by, bz) { _sd.set(bx - ax, by - ay, bz - az); const len = _sd.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UPV, _sd.divideScalar(len)); }
// Хөндлөн огтлолын ухалт/далангийн талбай (тоон интеграл): d — тэнхлэг дээрх ухалтын гүн (+) / далангийн өндөр (−), s — газрын хөндлөн налуу
function xsArea(d, s, b = 5, nc = 1.5, nfl = 2) {
  let cut = 0, fill = 0, wl = b, wr = b; const dx = 0.05;
  for (const sg of [1, -1]) {
    for (let x = dx / 2; x < 60; x += dx) {
      const g = d + s * sg * x; let c = 0, f = 0;
      if (x <= b) { c = Math.max(0, g); f = Math.max(0, -g); }
      else { const yc = (x - b) / nc, yf = -(x - b) / nfl; c = Math.max(0, g - yc); f = Math.max(0, yf - g); if (c <= 0 && f <= 0) { if (sg > 0) wr = x; else wl = x; break; } }
      cut += c * dx; fill += f * dx;
    }
  }
  return { cut, fill, wl, wr };
}
// Хэвтээ муруйн бүх хэмжээ: R, Δ → T, Lc, E, M, хөвч, пикетүүд, тэнхлэгийн цэг at(ch)
function hzGeom(R, Ddeg) {
  const Dl = Ddeg * D2R, h = Dl / 2, c = Math.cos(h), s = Math.sin(h), zPI = -(7.4 * Math.tan(h)) / 2 - 0.2, Npi = -zPI * 30, Lt = 222 / c;
  const u1 = [c, s], u2 = [c, -s], PI = [0, Npi], S0 = [-u1[0] * Lt, Npi - u1[1] * Lt];
  const Tn = R * Math.tan(h), Lc = R * Dl, ch0 = 1000, chPI = ch0 + Lt, chPC = chPI - Tn, chPT = chPC + Lc, chE = chPT + (Lt - Tn);
  const PC = [-u1[0] * Tn, Npi - u1[1] * Tn], PT = [u2[0] * Tn, Npi + u2[1] * Tn], rn = [u1[1], -u1[0]], O = [PC[0] + rn[0] * R, PC[1] + rn[1] * R];
  function at(ch, o) {
    if (ch <= chPC) { const d = ch - ch0; o.E = S0[0] + u1[0] * d; o.N = S0[1] + u1[1] * d; o.hE = u1[0]; o.hN = u1[1]; }
    else if (ch >= chPT) { const d = ch - chPT; o.E = PT[0] + u2[0] * d; o.N = PT[1] + u2[1] * d; o.hE = u2[0]; o.hN = u2[1]; }
    else { const th = (ch - chPC) / R, ct = Math.cos(th), sn = Math.sin(th), vx = -rn[0] * R, vy = -rn[1] * R;
      o.E = O[0] + vx * ct + vy * sn; o.N = O[1] - vx * sn + vy * ct; o.hE = u1[0] * ct + u1[1] * sn; o.hN = -u1[0] * sn + u1[1] * ct; }
    return o;
  }
  return { R, Dl, Ddeg, Tn, Lc, Ex: R * (1 / c - 1), M: R * (1 - c), LC: 2 * R * s, ch0, chPI, chPC, chPT, chE, PI, PC, PT, S0, O, at, Lt, E1: u2[0] * Lt, N1: Npi + u2[1] * Lt };
}
// AASHTO 2018: SSD = 0.278Vt + 0.039V²/a (t = 2.5 с, a = 3.4 м/с²); K_min: гүдгэр S²/658, хотгор S²/(120 + 3.5S)
const SSD = (V) => 0.278 * V * 2.5 + 0.039 * V * V / 3.4;
function vcSight(crest, A, Lv) { // босоо муруйн боломжит харагдах зай (м)
  if (A < 0.05) return Infinity;
  if (crest) { const s1 = Math.sqrt(658 * Lv / A); return s1 <= Lv ? s1 : (Lv + 658 / A) / 2; }
  const s1 = (3.5 * Lv + Math.sqrt(12.25 * Lv * Lv + 480 * A * Lv)) / (2 * A); if (s1 <= Lv) return s1;
  const den = 2 - 3.5 / A; return den > 0 ? (Lv + 120 / A) / den : Infinity;
}

MODES.survey = (X) => {
  const HS = 1 / 30, VS = 1 / 15, H0 = 1336, YB = 0.25, TWD = 15.0, TDP = 6.6, NX = 210, NZ = 92;
  const Hf = (E, N) => 1350 + 5.0 * Math.sin(E / 95 + 0.6) + 3.2 * Math.sin(N / 55 - 0.4) * Math.cos(E / 140) + 1.4 * Math.sin(E / 38 + N / 47 + 1.1) + 0.012 * E;
  const my = (H) => YB + (H - H0) * VS, mx = (E) => E * HS, mz = (N) => -N * HS;
  const TX = texReg(), P = () => X.p, INS = 1.7; // багажийг загварт томруулах коэффициент
  const st = { task: "curve", pegs: [], pegsSet: 0, lv: null, li: 0, anim: null, gOv: gate(4), earth: null, xsI: 0 };
  let G = null, self = null;
  const po = { E: 0, N: 0, hE: 1, hN: 0 };
  // --- газрын гадаргуу (өндрийн талбар + изогипсийн бэхжүүлэлт) ---
  const [tcv, tcx] = canvas(1024, 452);
  (function paintTopo() {
    const W = tcv.width, Hh = tcv.height, img = tcx.createImageData(W, Hh), Hg = new Float32Array(W * Hh);
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const x = -TWD / 2 + (i + 0.5) / W * TWD, z = -TDP / 2 + (j + 0.5) / Hh * TDP; Hg[j * W + i] = Hf(x / HS, -z / HS); }
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i, h = Hg[k], hr = Hg[j * W + Math.min(W - 1, i + 1)], hd = Hg[Math.min(Hh - 1, j + 1) * W + i], hx = hr - Hg[j * W + Math.max(0, i - 1)], hz = hd - Hg[Math.max(0, j - 1) * W + i];
      const shade = clamp(0.84 + (-hx * 0.9 - hz * 0.9) * 2.2, 0.6, 1.12), t = clamp((h - 1338) / 24, 0, 1);
      let r = lerp(122, 178, t) * shade, g = lerp(162, 152, t) * shade, b = lerp(88, 98, t) * shade;
      const f1 = Math.floor(h);
      if (Math.floor(hr) !== f1 || Math.floor(hd) !== f1) { const major = Math.floor(Math.max(h, hr, hd)) % 5 === 0, a = major ? 0.55 : 0.26; r = lerp(r, 92, a); g = lerp(g, 64, a); b = lerp(b, 38, a); }
      img.data[k * 4] = clamp(r, 0, 255); img.data[k * 4 + 1] = clamp(g, 0, 255); img.data[k * 4 + 2] = clamp(b, 0, 255); img.data[k * 4 + 3] = 255;
    }
    tcx.putImageData(img, 0, 0);
  })();
  const tgeo = new T.PlaneGeometry(TWD, TDP, NX, NZ); tgeo.rotateX(-Math.PI / 2);
  const tpos = tgeo.attributes.position, NV = tpos.count, tE = new Float32Array(NV), tN = new Float32Array(NV), tH = new Float32Array(NV);
  const tcol = new T.BufferAttribute(new Float32Array(NV * 3).fill(1), 3); tgeo.setAttribute("color", tcol);
  for (let i = 0; i < NV; i++) { tE[i] = tpos.getX(i) / HS; tN[i] = -tpos.getZ(i) / HS; tH[i] = Hf(tE[i], tN[i]); tpos.setY(i, my(tH[i])); }
  const terr = X.add(mesh(tgeo, own(X, "#ffffff", { r: 0.95, map: TX.make(tcv), vc: true })), 0, 0, 0); terr.receiveShadow = true;
  X.tag(terr, "Газрын гадаргуу (изогипс 1 м, тод — 5 м; өндрийг ×2 томруулсан)");
  const skirtM = X.mat("#7a5a3c", { r: 0.95, side: 2 }), skirts = [];
  for (const side of ["n", "s", "w", "e"]) { const n = side === "n" || side === "s" ? NX + 1 : NZ + 1, g = new T.BufferGeometry(), Pa = new Float32Array(n * 6), I = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute("position", new T.BufferAttribute(Pa, 3)); g.setIndex(I); const m = X.add(mesh(g, skirtM), 0, 0, 0); m.userData.side = side; m.userData.n = n; skirts.push(m); }
  function updSkirts() {
    for (const m of skirts) { const s = m.userData.side, n = m.userData.n, Pa = m.geometry.attributes.position.array;
      for (let i = 0; i < n; i++) { const vi = s === "n" ? i : s === "s" ? NZ * (NX + 1) + i : s === "w" ? i * (NX + 1) : i * (NX + 1) + NX;
        const x = tpos.getX(vi), z = tpos.getZ(vi), k = i * 6; Pa[k] = x; Pa[k + 1] = 0; Pa[k + 2] = z; Pa[k + 3] = x; Pa[k + 4] = tpos.getY(vi); Pa[k + 5] = z; }
      m.geometry.attributes.position.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); }
  }
  // --- трассын тэнхлэг, шулуун хэсгүүд, замын хучилт (тууз) ---
  const NA = 220;
  function ribbon(hex, op, ro) { const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(NA * 2 * 3), 3)); const I = []; for (let i = 0; i < NA - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I);
    const m = X.add(mesh(g, op != null ? basic(X, { c: hex, op, side: true }) : own(X, hex, { r: 0.8, side: true })), 0, 0, 0); m.renderOrder = ro || 0; m.frustumCulled = false; return m; }
  const cl = ribbon("#dc2626", 0.95, 3), tang = ribbon("#facc15", 0.85, 3), roadR = ribbon("#4b5563"), roadC = ribbon("#f8fafc", 0.9, 3);
  X.tag(cl, "Трассын тэнхлэг"); X.tag(tang, "Шулуун хэсгүүдийн үргэлжлэл ба эргэлтийн өнцгийн орой (PI)"); X.tag(roadR, "Төслийн замын хучилт (10 м: 2 × 3.5 м эгнээ + 2 × 1.5 м зах)");
  const rr = { E: 0, N: 0, nE: 0, nN: 0, y: 0 };
  function setRibbon(m, fn, w, n0, n1, onTerr) { const Pa = m.geometry.attributes.position.array;
    for (let i = 0; i < NA; i++) { const r = fn(lerp(n0, n1, i / (NA - 1))); for (let s = 0; s < 2; s++) { const sg = s ? 1 : -1, k = (i * 2 + s) * 3, E = r.E + r.nE * w / 2 * sg, N = r.N + r.nN * w / 2 * sg;
      Pa[k] = mx(E); Pa[k + 1] = onTerr ? my(Hf(E, N)) + 0.006 : r.y; Pa[k + 2] = mz(N); } }
    m.geometry.attributes.position.needsUpdate = true; m.geometry.computeBoundingSphere(); if (!m.material.isMeshBasicMaterial) m.geometry.computeVertexNormals(); }
  // --- шон, багаж (загварт томруулсан) ---
  const PEGN = 40, pegIM = new T.InstancedMesh(new T.CylinderGeometry(0.02, 0.015, 0.24, 8).translate(0, 0.12, 0), own(X, "#f8fafc", { r: 0.6 }), PEGN), flagIM = new T.InstancedMesh(new T.BoxGeometry(0.005, 0.05, 0.075).translate(0, 0.21, 0.037), own(X, "#ef4444", { r: 0.6 }), PEGN);
  for (let i = 0; i < PEGN; i++) { instHide(pegIM, i); instHide(flagIM, i); } X.g.add(pegIM, flagIM); X.tag(pegIM, "Муруйн шон (20 м тутам)"); X.tag(flagIM, "Муруйн шон (20 м тутам)");
  const metal = X.mat("#9ca3af", { m: 0.7, r: 0.35 }), dark = X.mat("#1f2937", { r: 0.5 });
  function tripod(h) { const g = new T.Group(); for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.4, l = X.cyl(0.011, 0.011, 1, X.mat("#b45309", { r: 0.6 })); segP(l, Math.cos(a) * 0.24, 0, Math.sin(a) * 0.24, 0, h, 0); g.add(l); }
    const hd = X.cyl(0.05, 0.05, 0.02, metal); hd.position.y = h; g.add(hd); return g; }
  // тахеометр
  const tsG = new T.Group(); tsG.add(tripod(0.62)); const tsBase = X.box(0.1, 0.035, 0.1, dark); tsBase.position.y = 0.64; tsG.add(tsBase);
  const alid = new T.Group(); alid.position.y = 0.675; tsG.add(alid);
  alid.add(X.cyl(0.055, 0.06, 0.03, X.mat("#e5e7eb", { r: 0.5 }))); for (const zz of [-0.045, 0.045]) { const s = X.box(0.06, 0.13, 0.018, X.mat("#facc15", { r: 0.45 })); s.position.set(0, 0.03, zz); alid.add(s); }
  const tele = X.cyl(0.03, 0.034, 0.17, X.mat("#374151", { r: 0.4, m: 0.3 })); tele.rotation.z = -Math.PI / 2; tele.position.set(-0.07, 0.12, 0); alid.add(tele);
  const tsScr = X.box(0.01, 0.045, 0.06, X.mat("#0f172a", { r: 0.3 })); tsScr.position.set(-0.04, 0.04, 0); alid.add(tsScr);
  tsG.scale.setScalar(INS); X.add(tsG, 0, 0, 0); X.tag(tsG, "Тахеометр (электрон тахеометр, ±2″, ±(2 мм + 2 ppm))");
  // призмтэй шон
  const prG = new T.Group(); prG.add(X.cyl(0.008, 0.008, 0.85, X.mat("#fbbf24", { r: 0.5 })));
  for (let k = 0; k < 4; k++) { const b = X.cyl(0.0085, 0.0085, 0.08, X.mat("#dc2626", { r: 0.5 })); b.position.y = 0.1 + k * 0.18; prG.add(b); }
  const prism = X.cyl(0.035, 0.035, 0.03, X.mat("#f97316", { r: 0.4 })); prism.rotation.x = Math.PI / 2; prism.position.y = 0.87; prG.add(prism); const pgl = X.sphere(0.022, X.mat("#93c5fd", { r: 0.05, m: 0.6 })); pgl.position.set(0, 0.87, 0.012); prG.add(pgl);
  prG.scale.setScalar(INS); X.add(prG, 0, 0, 0); X.tag(prG, "Призм (тусгагч) шонтой");
  const sightG = new T.BufferGeometry(); sightG.setAttribute("position", new T.BufferAttribute(new Float32Array(6), 3)); const sight = new T.Line(sightG, new T.LineBasicMaterial({ color: X.col("#ef4444"), transparent: true, opacity: 0.8 })); sight.frustumCulled = false; X.g.add(sight);
  // нивелир ба рейк
  const lvG = new T.Group(); lvG.add(tripod(0.56)); const lvRot = new T.Group(); lvRot.position.y = 0.58; lvG.add(lvRot);
  lvRot.add(X.box(0.15, 0.05, 0.07, X.mat("#e5e7eb", { r: 0.45 }))); const ltl = X.cyl(0.026, 0.03, 0.2, X.mat("#1f2937", { r: 0.4 })); ltl.rotation.z = -Math.PI / 2; ltl.position.set(-0.1, 0.07, 0); lvRot.add(ltl);
  lvG.scale.setScalar(INS); X.add(lvG, 0, 0, 0); X.tag(lvG, "Автомат нивелир (±1.5 мм/км)");
  const [scv, scx] = canvas(64, 1024); scx.fillStyle = "#fffbeb"; scx.fillRect(0, 0, 64, 1024);
  for (let cm = 0; cm < 400; cm += 2) { scx.fillStyle = Math.floor(cm / 100) % 2 ? "#b91c1c" : "#111827"; scx.fillRect(cm % 10 < 5 ? 4 : 30, 1024 - (cm + 1) * 2.56, 30, 2.56); }
  const staffM = new T.MeshStandardMaterial({ map: TX.make(scv), roughness: 0.6 }), staff = X.box(0.07, 1.5, 0.02, staffM); X.add(staff, 0, 0, 0); X.tag(staff, "Нивелирийн рейк (4 м, см-ийн хуваарьтай)");
  const bmM = X.mat("#a8a29e", { r: 0.85 }), bm1 = X.add(X.box(0.09, 0.09, 0.09, bmM), 0, 0, 0), bm2 = X.add(X.box(0.09, 0.09, 0.09, bmM), 0, 0, 0); X.tag(bm1, "Репер Rp1 (өндөр нь мэдэгдэх)"); X.tag(bm2, "Репер Rp2 (өндөр нь мэдэгдэх)");
  const xsPl = X.add(mesh(new T.PlaneGeometry(1, 1), basic(X, { c: "#fde047", op: 0.32, side: true })), 0, 0, 0); xsPl.renderOrder = 4; X.tag(xsPl, "Сонгосон хөндлөн огтлол");
  const lb_ = {
    ts: X.label("Тахеометр", [0, 0, 0]), pr: X.label("Призм", [0, 0, 0]), pi: X.label("Орой PI", [0, 0, 0]), pc: X.label("МЭ (PC)", [0, 0, 0]), pt: X.label("МТ (PT)", [0, 0, 0]),
    lv: X.label("Нивелир", [0, 0, 0]), sf: X.label("Рейк", [0, 0, 0]), b1: X.label("Rp1", [0, 0, 0]), b2: X.label("Rp2", [0, 0, 0]), bvc: X.label("ББМ (BVC)", [0, 0, 0]), evc: X.label("БТМ (EVC)", [0, 0, 0]), xs: X.label("", [0, 0, 0]) };
  const putL = (l, E, N, dy) => { l.pos = [mx(E), my(Hf(E, N)) + dy, mz(N)]; };
  const ov = X.overlay({ title: "", w: 300, h: 170 });
  // --- босоо шугам ---
  function vprof(dzO) {
    const g1 = +P().g1 / 100, g2 = +P().g2 / 100, Lv = +P().Lv, ch = G.chPI; G.at(ch, po); const Hc = Hf(po.E, po.N), yP = Hc + (dzO ?? +P().dz), bvc = ch - Lv / 2, evc = ch + Lv / 2, A = Math.abs(g2 - g1) * 100, crest = g1 > g2;
    const z = (c) => (c <= bvc ? yP - g1 * (ch - c) : c >= evc ? yP + g2 * (c - ch) : yP - g1 * Lv / 2 + g1 * (c - bvc) + (g2 - g1) / (2 * Lv) * (c - bvc) ** 2);
    const V = +P().V, S = SSD(V), Kmin = crest ? S * S / 658 : S * S / (120 + 3.5 * S), K = A > 0.01 ? Lv / A : Infinity, Sav = vcSight(crest, A, Lv);
    const xt = Math.abs(g2 - g1) > 1e-6 ? -g1 * Lv / (g2 - g1) : -1, top = xt > 0 && xt < Lv ? bvc + xt : null;
    return { g1, g2, Lv, yP, bvc, evc, A, crest, z, V, S, Kmin, K, Sav, top, ok: K >= Kmin - 1e-6 };
  }
  // --- газрын гадаргууг газар шорооны ажлаар хэлбэржүүлэх (ухалт 1:1.5, далан 1:2, хучилт 10 м) ---
  const bestD = new Float32Array(NV), bestO = new Float32Array(NV), bestC = new Float32Array(NV);
  const cWh = X.col("#ffffff"), cCut = X.col("#e8b57a"), cFill = X.col("#a87b55");
  function shapeTerrain(on) {
    if (!on) { for (let i = 0; i < NV; i++) { tpos.setY(i, my(tH[i])); tcol.setXYZ(i, 1, 1, 1); } }
    else {
      const vp = vprof(); bestD.fill(1e9);
      const step = 2, n = Math.ceil((G.chE - G.ch0) / step);
      for (let k = 0; k <= n; k++) { const ch = Math.min(G.chE, G.ch0 + k * step); G.at(ch, po); const ix = Math.round((po.E * HS + TWD / 2) / TWD * NX), iz = Math.round((-po.N * HS + TDP / 2) / TDP * NZ);
        for (let j = Math.max(0, iz - 18); j <= Math.min(NZ, iz + 18); j++) for (let i = Math.max(0, ix - 18); i <= Math.min(NX, ix + 18); i++) { const vi = j * (NX + 1) + i, dE = tE[vi] - po.E, dN = tN[vi] - po.N, d2 = dE * dE + dN * dN;
          if (d2 < bestD[vi]) { bestD[vi] = d2; bestO[vi] = dE * po.hN - dN * po.hE; bestC[vi] = clamp(ch + dE * po.hE + dN * po.hN, G.ch0, G.chE); } } }
      for (let i = 0; i < NV; i++) {
        // өнгийг ухалт/далангийн гүнээр зөөлөн холино — тэг ажлын шугам (налуугийн хил) шатлаагүй, гөлгөр харагдана
        let h = tH[i], c = cWh, w = 0;
        if (bestD[i] < 1600) { const o = Math.abs(bestO[i]), zd = vp.z(bestC[i]), up = zd + Math.max(0, o - 5) / 1.5, lo = zd - Math.max(0, o - 5) / 2;
          if (h > up) { w = clamp((h - up) / 0.9, 0, 1); h = up; c = cCut; } else if (h < lo) { w = clamp((lo - h) / 0.9, 0, 1); h = lo; c = cFill; } else if (o <= 5.5) { c = h > zd ? cCut : cFill; w = 1; } }
        tpos.setY(i, my(h)); tcol.setXYZ(i, lerp(1, c.r, w), lerp(1, c.g, w), lerp(1, c.b, w)); }
    }
    tpos.needsUpdate = true; tcol.needsUpdate = true; tgeo.computeVertexNormals(); tgeo.computeBoundingSphere(); updSkirts();
  }
  // --- геометр шинэчлэх ---
  function rebuildAlign() {
    G = hzGeom(+P().R, +P().D);
    setRibbon(cl, (ch) => { G.at(ch, po); rr.E = po.E; rr.N = po.N; rr.nE = po.hN; rr.nN = -po.hE; return rr; }, 1.2, G.ch0, G.chE, true);
    setRibbon(tang, (t) => { const a = t < 0.5, f = a ? t * 2 : (t - 0.5) * 2, E0 = a ? G.S0[0] : G.PI[0], N0 = a ? G.S0[1] : G.PI[1], E1 = a ? G.PI[0] : G.E1, N1 = a ? G.PI[1] : G.N1;
      rr.E = lerp(E0, E1, f); rr.N = lerp(N0, N1, f); const dE = E1 - E0, dN = N1 - N0, l = Math.hypot(dE, dN) || 1; rr.nE = dN / l; rr.nN = -dE / l; return rr; }, 0.5, 0, 1, true);
    putL(lb_.pi, G.PI[0], G.PI[1], 0.3); putL(lb_.pc, G.PC[0], G.PC[1], 0.18); putL(lb_.pt, G.PT[0], G.PT[1], 0.18);
    tsG.position.set(mx(G.PC[0]), my(Hf(G.PC[0], G.PC[1])), mz(G.PC[1])); putL(lb_.ts, G.PC[0], G.PC[1], 1.65);
    st.pegs = []; let prev = G.chPC; const add = (n, ch) => { const a = ch - G.chPC, d = a / (2 * G.R), sub = 2 * G.R * Math.sin((ch - prev) / (2 * G.R)); st.pegs.push({ n, ch, arc: a, dl: d / D2R, C: 2 * G.R * Math.sin(d), sub }); prev = ch; };
    add("МЭ (PC)", G.chPC); for (let c = Math.ceil(G.chPC / 20 + 1e-9) * 20; c < G.chPT - 0.5; c += 20) add(fmtCh(c), c); add("МТ (PT)", G.chPT);
    st.pegsSet = 0; for (let i = 0; i < PEGN; i++) { instHide(pegIM, i); instHide(flagIM, i); } pegIM.instanceMatrix.needsUpdate = flagIM.instanceMatrix.needsUpdate = true;
    aimTS(G.PI[0], G.PI[1], true); placeProbe(G.PI[0], G.PI[1]);
    buildLevel(); rebuildDesign();
  }
  function rebuildDesign() {
    const design = st.task === "vert" || st.task === "earth", vp = vprof();
    roadR.visible = roadC.visible = design; cl.visible = !design;
    shapeTerrain(design);
    if (design) {
      setRibbon(roadR, (ch) => { G.at(ch, po); rr.E = po.E; rr.N = po.N; rr.nE = po.hN; rr.nN = -po.hE; rr.y = my(vp.z(ch)) + 0.012; return rr; }, 10, G.ch0, G.chE);
      setRibbon(roadC, (ch) => { G.at(ch, po); rr.E = po.E; rr.N = po.N; rr.nE = po.hN; rr.nN = -po.hE; rr.y = my(vp.z(ch)) + 0.016; return rr; }, 0.5, G.ch0, G.chE);
      G.at(vp.bvc, po); lb_.bvc.pos = [mx(po.E), my(vp.z(vp.bvc)) + 0.3, mz(po.N)]; G.at(vp.evc, po); lb_.evc.pos = [mx(po.E), my(vp.z(vp.evc)) + 0.3, mz(po.N)];
    }
    computeEarth(); placeXS();
  }
  // --- газар шорооны ажил: 20 м тутмын огтлол, дундаж талбайн арга, масс ординат ---
  function computeEarth(dzO) {
    const vp = vprof(dzO), sf = +P().sf, rows = []; let M = 0, Vc = 0, Vf = 0, prev = null;
    for (let ch = G.ch0; ch <= G.chE + 1e-6; ch += 20) {
      G.at(ch, po); const H = Hf(po.E, po.N), nE = po.hN, nN = -po.hE, s = (Hf(po.E + nE, po.N + nN) - Hf(po.E - nE, po.N - nN)) / 2, zd = vp.z(ch), a = xsArea(H - zd, s);
      let vc = 0, vf = 0; if (prev) { const Ls = ch - prev.ch; vc = (a.cut + prev.a.cut) / 2 * Ls; vf = (a.fill + prev.a.fill) / 2 * Ls; }
      M += vc * sf - vf; Vc += vc; Vf += vf; rows.push({ ch, H, zd, s, a, vc, vf, M }); prev = { ch, a };
    }
    if (dzO != null) return M;
    st.earth = { rows, Vc, Vf, M, sf };
    if (st.task === "earth") X.plotSet(0, rows.map((r) => [r.ch, Math.round(r.M)]));
    return M;
  }
  function placeXS() {
    const show = st.task === "earth" && !!st.earth; xsPl.visible = show; lb_.xs.show(show); if (!show) return;
    const rows = st.earth.rows, i = clamp(Math.round(+P().xs / 100 * (rows.length - 1)), 0, rows.length - 1), r = rows[i]; st.xsI = i;
    G.at(r.ch, po); const w = 60 * HS, y0 = my(Math.min(r.H, r.zd)) - 0.25, y1 = my(Math.max(r.H, r.zd)) + 0.35;
    xsPl.position.set(mx(po.E), (y0 + y1) / 2, mz(po.N)); xsPl.scale.set(w, y1 - y0, 1); xsPl.rotation.set(0, Math.atan2(po.hE, -po.hN), 0);
    lb_.xs.pos = [mx(po.E), y1 + 0.05, mz(po.N)]; setL(lb_.xs, `Огтлол ${fmtCh(r.ch)}`);
  }
  // --- нивелирийн явц: Rp1 → (ПК 50 м тутам: завсрын/холбох цэг) → Rp2 ---
  function buildLevel() {
    const R = rng(1234 + Math.round(+P().R * 7 + +P().D * 13)), pts = [];
    G.at(G.ch0 + 6, po); const b1 = { n: "Rp1", ch: G.ch0 + 6, E: po.E + po.hN * 9, N: po.N - po.hE * 9, bm: true };
    G.at(G.chE - 6, po); const b2 = { n: "Rp2", ch: G.chE - 6, E: po.E - po.hN * 9, N: po.N + po.hE * 9, bm: true };
    for (const b of [b1, b2]) b.H = Math.round((Hf(b.E, b.N) + 0.15) * 1000) / 1000;
    pts.push(b1); for (let c = Math.ceil(G.ch0 / 50) * 50; c <= G.chE - 10; c += 50) { G.at(c, po); pts.push({ n: fmtCh(c), ch: c, E: po.E, N: po.N, H: Hf(po.E, po.N), tp: c % 100 === 0 && c > G.ch0 }); } pts.push(b2);
    const tpIdx = () => pts.map((p, j) => (p.bm || p.tp ? j : -1)).filter((j) => j >= 0);
    let tps = tpIdx(), guard = 0, ok = false;
    while (!ok && guard++ < 60) { ok = true;
      for (let k = 0; k < tps.length - 1 && ok; k++) { const a = pts[tps[k]], b = pts[tps[k + 1]], HI = (a.H + b.H) / 2 + 1.55;
        for (let i = tps[k]; i <= tps[k + 1]; i++) { const r = HI - pts[i].H; if (r < 0.3 || r > 3.85) { ok = false;
          if (tps[k + 1] - tps[k] > 1) pts[(tps[k] + tps[k + 1]) >> 1].tp = true;
          else { const ch = (a.ch + b.ch) / 2; G.at(ch, po); const E = po.E + po.hN * 2, N = po.N - po.hE * 2; pts.splice(tps[k + 1], 0, { n: "", ch, E, N, H: Hf(E, N), tp: true, syn: true }); }
          tps = tpIdx(); break; } } } }
    let ntp = 0; pts.forEach((p) => { if (p.tp) { ntp++; p.n = p.syn ? `ХЦ${ntp}` : `${p.n} (ХЦ${ntp})`; } });
    const reads = []; let len = 0;
    for (let k = 0; k < tps.length - 1; k++) { const a = pts[tps[k]], b = pts[tps[k + 1]], HI = (a.H + b.H) / 2 + 1.55; G.at((a.ch + b.ch) / 2, po);
      const lv = { E: po.E - po.hN * 7, N: po.N + po.hE * 7 }; len += Math.hypot(a.E - lv.E, a.N - lv.N) + Math.hypot(b.E - lv.E, b.N - lv.N);
      const rd = (p) => Math.round((HI - p.H + gauss(R) * 0.0008) * 1000) / 1000;
      reads.push({ k: "BS", p: a, v: rd(a), lv, s: k }); for (let i = tps[k] + 1; i < tps[k + 1]; i++) reads.push({ k: "IS", p: pts[i], v: rd(pts[i]), lv, s: k }); reads.push({ k: "FS", p: b, v: rd(b), lv, s: k }); }
    st.lv = { pts, reads, len, b1, b2, HI: 0, sBS: 0, sFS: 0, res: [] }; st.li = 0;
    bm1.position.set(mx(b1.E), my(Hf(b1.E, b1.N)), mz(b1.N)); bm2.position.set(mx(b2.E), my(Hf(b2.E, b2.N)), mz(b2.N));
    putL(lb_.b1, b1.E, b1.N, 0.3); putL(lb_.b2, b2.E, b2.N, 0.3); setL(lb_.b1, `Rp1  H = ${nf(b1.H, 3)}`); setL(lb_.b2, `Rp2  H = ${nf(b2.H, 3)}`);
    const r0 = reads[0]; placeLevel(r0.lv.E, r0.lv.N, r0.p.E, r0.p.N); placeStaff(r0.p.E, r0.p.N);
  }
  function placeLevel(E, N, E2, N2) { lvG.position.set(mx(E), my(Hf(E, N)), mz(N)); lvRot.rotation.y = Math.atan2(mz(N2) - mz(N), -(mx(E2) - mx(E))); putL(lb_.lv, E, N, 0.75); }
  function placeStaff(E, N) { staff.position.set(mx(E), my(Hf(E, N)), mz(N)); staff.rotation.y = Math.atan2(lvG.position.x - staff.position.x, lvG.position.z - staff.position.z); putL(lb_.sf, E, N, 1.95); }
  function aimTS(E, N, inst) { const dx = mx(E) - tsG.position.x, dz = mz(N) - tsG.position.z, a = Math.atan2(dz, -dx); if (inst) alid.rotation.y = a; return a; }
  function placeProbe(E, N) { prG.position.set(mx(E), my(Hf(E, N)), mz(N)); putL(lb_.pr, E, N, 1.75); }
  function updSight() { const a = sightG.attributes.position.array; tele.getWorldPosition(_p); X.g.worldToLocal(_p); a[0] = _p.x; a[1] = _p.y; a[2] = _p.z; a[3] = prG.position.x; a[4] = prG.position.y + 0.87 * INS; a[5] = prG.position.z; sightG.attributes.position.needsUpdate = true; }
  // --- ажлын тохиргоо ---
  const TASKS = {
    curve: { cols: ["Цэг", "Пикет", "Нум, м", "δ (хазайлт)", "Хөвч МЭ-ээс, м", "Дэд хөвч, м", "Алдаа, мм"], next: "Дараагийн цэг тавих", all: "Бүх цэгийг тавих",
      chart: { x: "E, м (зүүн)", y: "N, м (хойд)", type: "both", series: [{ n: "Төслийн тэнхлэг", c: "#94a3b8" }, { n: "Тавьсан шон", c: "#dc2626" }], lines: [] } },
    level: { cols: ["Цэг", "Пикет", "АУ (BS), м", "ЗУ (IS), м", "УУ (FS), м", "ХГ, м", "Тэмдэгт H, м"], next: "Дараагийн уншилт", all: "Явцыг дуусгах",
      chart: { x: "Пикет, м", y: "Өндөр H, м", type: "both", series: [{ n: "Газрын бодит профиль", c: "#94a3b8" }, { n: "Нивелирээр", c: "#2563eb" }], lines: [] } },
    vert: { cols: ["V, км/ц", "g₁, %", "g₂, %", "A, %", "Төрөл", "L, м", "K = L/A", "K_min", "SSD, м", "Харагдах зай, м", "Дүгнэлт"], next: "Шалгалтыг бүртгэх", all: "Шаардлагатай L сонгох",
      chart: { x: "Пикет, м", y: "Өндөр, м", type: "line", series: [{ n: "Газрын гадаргуу", c: "#a16207" }, { n: "Төслийн шугам", c: "#2563eb" }], lines: [] } },
    earth: { cols: ["Пикет", "Газар, м", "Төсөл, м", "Ажлын тэмд., м", "A ухалт, м²", "A далан, м²", "V ухалт, м³", "V далан, м³", "Масс, м³"], next: "Огтлол, эзэлхүүн тооцоолох", all: "Ухалт ба даланг тэнцүүлэх",
      chart: { x: "Пикет, м", y: "Масс ординат ΣV, м³", type: "line", series: [{ n: "Масс-тээврийн муруй", c: "#7c3aed" }], lines: [{ y: 0, n: "тэнцвэр", c: "#64748b" }] } },
  };
  function setTask(t) {
    st.task = TASKS[t] ? t : "curve"; t = st.task; const D = TASKS[t]; self.cols = D.cols; X.clearRows(); X.chartCfg({ ...D.chart, xr: undefined, yr: undefined }); X.act("next", { n: D.next }); X.act("all", { n: D.all }); X.result("");
    tsG.visible = prG.visible = sight.visible = t === "curve"; lvG.visible = staff.visible = bm1.visible = bm2.visible = t === "level"; tang.visible = t === "curve";
    for (const k of ["ts", "pr", "pi", "pc", "pt"]) lb_[k].show(t === "curve"); for (const k of ["lv", "sf", "b1", "b2"]) lb_[k].show(t === "level"); for (const k of ["bvc", "evc"]) lb_[k].show(t === "vert" || t === "earth");
    rebuildAlign(); chartBase(); drawOv();
  }
  function chartBase() {
    const t = st.task;
    if (t === "curve") { const pts = []; for (let ch = G.ch0; ch <= G.chE; ch += 6) { G.at(ch, po); pts.push([+po.E.toFixed(1), +po.N.toFixed(1)]); } X.plotSet(0, pts); X.plotSet(1, []); }
    else if (t === "level") { const pts = []; for (let ch = G.ch0; ch <= G.chE; ch += 10) { G.at(ch, po); pts.push([+ch.toFixed(1), +Hf(po.E, po.N).toFixed(2)]); } X.plotSet(0, pts); X.plotSet(1, []); }
    else if (t === "vert") { const vp = vprof(), g = [], d = []; for (let ch = G.ch0; ch <= G.chE; ch += 5) { G.at(ch, po); g.push([+ch.toFixed(1), +Hf(po.E, po.N).toFixed(2)]); d.push([+ch.toFixed(1), +vp.z(ch).toFixed(2)]); } X.plotSet(0, g); X.plotSet(1, d);
      X.chartCfg({ lines: [{ x: vp.bvc, n: "ББМ", c: "#16a34a" }, { x: vp.evc, n: "БТМ", c: "#16a34a" }] }); }
    else if (t === "earth") X.plotSet(0, st.earth.rows.map((r) => [r.ch, Math.round(r.M)]));
  }
  // --- 2D цонх ---
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, t = st.task; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    if (t === "curve") { ov.title("Тахеометрийн дэлгэц — хазайлтын өнцгийн арга");
      const dn = st.pegsSet >= st.pegs.length, p = st.pegs[Math.min(st.pegsSet, st.pegs.length - 1)];
      txt(c, dn ? "Бүх шон тавигдсан" : `Цэг: ${p.n}  (${fmtCh(p.ch)})`, 10, 14, { f: F(12, 800), c: "#fde68a" });
      txt(c, `Hz (PI-ээс баруун тийш) = ${dn ? "—" : dms(p.dl)}`, 10, 34, { f: F(12, 700), c: "#7dffb2" }); txt(c, `Хэвтээ зай (хөвч) = ${dn ? "—" : nf(p.C, 3) + " м"}`, 10, 52, { f: F(12, 700), c: "#7dffb2" });
      const x0 = 10, y0 = 64, w = W - 20, h = H - 70; c.strokeStyle = "#1e293b"; c.strokeRect(x0, y0, w, h);
      const E0 = G.PC[0] - 20, E1 = G.PT[0] + 20, N0 = Math.min(G.PC[1], G.PT[1]) - 15, N1 = G.PI[1] + 15, k = Math.min(w / (E1 - E0), h / (N1 - N0)), cx = x0 + w / 2 - (E0 + E1) / 2 * k, cy = y0 + h / 2 + (N0 + N1) / 2 * k;
      const PX = (E) => cx + E * k, PY = (N) => cy - N * k;
      line(c, PX(G.PC[0]), PY(G.PC[1]), PX(G.PI[0]), PY(G.PI[1]), 1, "#a16207", [4, 3]); line(c, PX(G.PI[0]), PY(G.PI[1]), PX(G.PT[0]), PY(G.PT[1]), 1, "#a16207", [4, 3]);
      c.strokeStyle = "#94a3b8"; c.lineWidth = 1.5; c.beginPath(); for (let ch = G.chPC; ch <= G.chPT + 1e-6; ch += 2) { G.at(ch, po); ch === G.chPC ? c.moveTo(PX(po.E), PY(po.N)) : c.lineTo(PX(po.E), PY(po.N)); } c.stroke();
      for (let i = 0; i < st.pegsSet; i++) { G.at(st.pegs[i].ch, po); line(c, PX(G.PC[0]), PY(G.PC[1]), PX(po.E), PY(po.N), 0.7, "rgba(239,68,68,.35)"); c.fillStyle = "#ef4444"; c.fillRect(PX(po.E) - 2, PY(po.N) - 2, 4, 4); }
      txt(c, "PI", PX(G.PI[0]) + 5, PY(G.PI[1]) + 2, { f: F(10, 800), c: "#facc15" }); txt(c, "МЭ", PX(G.PC[0]) - 4, PY(G.PC[1]) + 9, { f: F(10, 800), c: "#cbd5e1", a: "right" }); txt(c, "МТ", PX(G.PT[0]) + 4, PY(G.PT[1]) + 9, { f: F(10, 800), c: "#cbd5e1" }); }
    else if (t === "level") { ov.title("Нивелирийн дуран — рейкний дүрс");
      const L0 = st.lv, done = st.li >= L0.reads.length, r = L0.reads[Math.min(st.li, L0.reads.length - 1)], rv = st.li > 0 ? L0.reads[st.li - 1] : r, val = st.li ? rv.v : 1.5, ccx = 84, ccy = H / 2;
      c.save(); c.beginPath(); c.arc(ccx, ccy, 70, 0, TAU); c.clip(); c.fillStyle = "#cbd5e1"; c.fillRect(0, 0, W, H);
      const pxm = 360, sx = ccx - 22; c.fillStyle = "#fffbeb"; c.fillRect(sx, 0, 44, H);
      for (let cm = Math.floor((val - 0.3) * 100); cm <= (val + 0.3) * 100; cm++) { const y = ccy - (cm / 100 - val) * pxm;
        if (cm % 2 === 0 && cm >= 0) { c.fillStyle = Math.floor(cm / 100) % 2 ? "#b91c1c" : "#111827"; c.fillRect(cm % 10 < 5 ? sx + 2 : sx + 22, y - pxm / 100, 20, pxm / 100); }
        if (cm % 10 === 0 && cm >= 0) txt(c, String(Math.floor(cm / 10)).padStart(2, "0"), sx + 48, y - 14, { f: F(14, 800), c: Math.floor(cm / 100) % 2 ? "#b91c1c" : "#111827" }); }
      line(c, ccx - 70, ccy, ccx + 70, ccy, 1, "#0f172a"); line(c, ccx, ccy - 70, ccx, ccy + 70, 1, "#0f172a"); line(c, ccx - 30, ccy - 24, ccx + 30, ccy - 24, 0.8, "#0f172a"); line(c, ccx - 30, ccy + 24, ccx + 30, ccy + 24, 0.8, "#0f172a"); c.restore();
      c.strokeStyle = "#475569"; c.lineWidth = 3; c.beginPath(); c.arc(ccx, ccy, 70, 0, TAU); c.stroke();
      const tx0 = 168; const KN = { BS: "АУ", IS: "ЗУ", FS: "УУ" }; txt(c, st.li ? `${KN[rv.k]}: ${rv.p.n}` : "Rp1 дээр эхлэх", tx0, 24, { f: F(11, 800), c: "#fde68a" });
      txt(c, st.li ? `${nf(val, 3)} м` : "—", tx0, 50, { f: F(20, 800), c: "#7dffb2" }); txt(c, done ? "Явц дууссан" : `Дараагийнх: ${KN[r.k]} (${r.k})`, tx0, 78, { f: F(10.5, 600), c: "#94a3b8" });
      if (!done) txt(c, r.p.n, tx0, 94, { f: F(10.5, 700), c: "#cbd5e1" });
      txt(c, `Тавилт ${(st.li ? rv.s : 0) + 1} / ${L0.reads[L0.reads.length - 1].s + 1}`, tx0, 116, { f: F(10.5, 600), c: "#94a3b8" }); txt(c, `ΣАУ ${nf(L0.sBS, 3)}`, tx0, 136, { f: F(10.5, 600), c: "#cbd5e1" }); txt(c, `ΣУУ ${nf(L0.sFS, 3)}`, tx0, 152, { f: F(10.5, 600), c: "#cbd5e1" }); }
    else if (t === "vert") { const vp = vprof(); ov.title(`Босоо ${vp.crest ? "гүдгэр" : "хотгор"} муруй — харагдах зайн шалгалт`);
      const span = Math.max(vp.Lv, vp.S) * 1.3, mid = vp.top ?? G.chPI, c0 = mid - span / 2, c1 = c0 + span; let zmin = 1e9, zmax = -1e9;
      for (let ch = c0; ch <= c1; ch += span / 60) { const z = vp.z(ch); zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); } zmax += 2.2; zmin -= 1;
      const x0 = 10, x1 = W - 10, y0 = 24, y1 = H - 30, PX = (ch) => x0 + (ch - c0) / span * (x1 - x0), PY = (z) => y1 - (z - zmin) / (zmax - zmin) * (y1 - y0);
      c.strokeStyle = "#a16207"; c.lineWidth = 1; c.beginPath(); for (let ch = c0; ch <= c1; ch += span / 80) { G.at(ch, po); const z = clamp(Hf(po.E, po.N), zmin, zmax); ch === c0 ? c.moveTo(PX(ch), PY(z)) : c.lineTo(PX(ch), PY(z)); } c.stroke();
      c.strokeStyle = "#93c5fd"; c.lineWidth = 2.5; c.beginPath(); for (let ch = c0; ch <= c1; ch += span / 120) { ch === c0 ? c.moveTo(PX(ch), PY(vp.z(ch))) : c.lineTo(PX(ch), PY(vp.z(ch))); } c.stroke();
      line(c, PX(vp.bvc), y0, PX(vp.bvc), y1, 1, "#16a34a", [3, 3]); line(c, PX(vp.evc), y0, PX(vp.evc), y1, 1, "#16a34a", [3, 3]);
      let ok = true;
      if (vp.crest) { const ce = mid - vp.S / 2, co = ce + vp.S, ze = vp.z(ce) + 1.08, zo = vp.z(co) + 0.6;
        for (let k = 1; k < 40; k++) { const f = k / 40, ch = lerp(ce, co, f); if (lerp(ze, zo, f) < vp.z(ch) - 1e-3) ok = false; }
        line(c, PX(ce), PY(ze), PX(co), PY(zo), 1.8, ok ? "#22c55e" : "#ef4444"); c.fillStyle = "#fde68a"; c.fillRect(PX(ce) - 3, PY(ze) - 3, 6, 6); c.fillStyle = "#f87171"; c.fillRect(PX(co) - 3, PY(zo) - 3, 6, 6);
        txt(c, `нүд 1.08 м → саад 0.60 м, S = ${nf(vp.S, 0)} м: ${ok ? "харагдана" : "халхлагдана"}`, 10, H - 14, { f: F(10.5, 700), c: ok ? "#86efac" : "#fca5a5" }); }
      else { const ce = mid - vp.S * 0.55, zh = vp.z(ce) + 0.6, sl = vp.z(ce + 1) - vp.z(ce) + Math.tan(D2R); let hit = null;
        for (let d = 2; d <= vp.S * 1.3; d += 1) { if (zh + sl * d <= vp.z(ce + d)) { hit = d; break; } } ok = !hit || hit >= vp.S;
        const de = hit || vp.S * 1.3; line(c, PX(ce), PY(zh), PX(ce + de), PY(zh + sl * de), 1.8, ok ? "#22c55e" : "#ef4444"); c.fillStyle = "#fde68a"; c.fillRect(PX(ce) - 3, PY(zh) - 3, 6, 6);
        txt(c, `гэрлийн туяа 0.60 м, +1°: ${hit ? nf(hit, 0) + " м" : "> " + nf(vp.S * 1.3, 0) + " м"} (S = ${nf(vp.S, 0)} м)`, 10, H - 14, { f: F(10.5, 700), c: ok ? "#86efac" : "#fca5a5" }); }
      txt(c, `K = ${nf(vp.K, 1)}   K_min = ${nf(vp.Kmin, 1)}`, W - 10, 11, { f: F(11, 800), c: vp.ok ? "#86efac" : "#fca5a5", a: "right" }); }
    else if (t === "earth" && st.earth) { const r = st.earth.rows[st.xsI]; ov.title(`Хөндлөн огтлол ${fmtCh(r.ch)} (×1)`);
      const d = r.H - r.zd, s = r.s, a = r.a, half = Math.max(a.wl, a.wr, 12) + 3, ext = Math.max(Math.abs(d) + Math.abs(s) * half + 2, 4);
      const x0 = 10, x1 = W - 10, y0 = 8, y1 = H - 26, k = Math.min((x1 - x0) / (2 * half), (y1 - y0) / (2 * ext)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, PX = (x) => cx + x * k, PY = (y) => cy - y * k;
      const tpl = (x) => { const o = Math.abs(x); if (o <= 5) return 0; const g = d + s * x; return g > 0 ? (o - 5) / 1.5 : -(o - 5) / 2; };
      for (let x = -half; x < half; x += 0.25) { const g = d + s * x, tp = tpl(x); let lo = 0, hi = 0, col = null;
        if (Math.abs(x) <= 5) { if (g > 0) { hi = g; col = "rgba(239,68,68,.6)"; } else { lo = g; col = "rgba(59,130,246,.6)"; } }
        else if (g > tp && tp >= 0) { lo = tp; hi = g; col = "rgba(239,68,68,.6)"; } else if (g < tp && tp <= 0) { lo = g; hi = tp; col = "rgba(59,130,246,.6)"; }
        if (col && hi > lo) { c.fillStyle = col; c.fillRect(PX(x), PY(hi), k * 0.25 + 0.5, (hi - lo) * k); } }
      line(c, PX(-half), PY(d - s * half), PX(half), PY(d + s * half), 1.5, "#d97706");
      c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(PX(-a.wl), PY(tpl(-a.wl))); c.lineTo(PX(-5), PY(0)); c.lineTo(PX(5), PY(0)); c.lineTo(PX(a.wr), PY(tpl(a.wr))); c.stroke();
      txt(c, `ухалт ${nf(a.cut, 1)} м² · далан ${nf(a.fill, 1)} м² · i = ${nf(s * 100, 1)} %`, 10, H - 11, { f: F(10.5, 700), c: "#cbd5e1" }); }
  }
  function finishAnim() { if (st.anim) { st.anim.k = 1; stepAnim(0); } }
  function stepAnim(dt) {
    const a = st.anim; if (!a) return; a.k = Math.min(1, a.k + dt / a.dur); const f = a.k * a.k * (3 - 2 * a.k);
    if (a.kind === "peg") { alid.rotation.y = lerp(a.r0, a.r1, f); placeProbe(lerp(a.E0, a.E1, f), lerp(a.N0, a.N1, f)); }
    else { if (a.lv) placeLevel(lerp(a.lv0.E, a.lv.E, f), lerp(a.lv0.N, a.lv.N, f), a.E1, a.N1); placeStaff(lerp(a.E0, a.E1, f), lerp(a.N0, a.N1, f)); }
    if (a.k >= 1) { st.anim = null; a.done(); drawOv(); }
  }
  // --- үйлдлүүд ---
  function nextPeg() {
    if (st.pegsSet >= st.pegs.length) { X.note("Бүх шон тавигдсан — «Шинээр эхлэх» эсвэл R, Δ-г өөрчил"); return; }
    finishAnim(); const i = st.pegsSet, p = st.pegs[i]; G.at(p.ch, po); const E1 = po.E, N1 = po.N, r1 = aimTS(E1, N1, false);
    let r0 = alid.rotation.y; while (r1 - r0 > Math.PI) r0 += TAU; while (r0 - r1 > Math.PI) r0 -= TAU;
    st.anim = { kind: "peg", k: 0, dur: 0.9, r0, r1, E0: prG.position.x / HS, N0: -prG.position.z / HS, E1, N1, done: () => {
      const Rr = rng(555 + i * 31 + Math.round(+P().R + +P().D * 3)), ea = gauss(Rr) * 2 / 206265 * p.C, ed = gauss(Rr) * (0.002 + 2e-6 * p.C), err = Math.hypot(ea, ed) * 1000;
      instPut(pegIM, i, mx(E1), my(Hf(E1, N1)), mz(N1), 0, 1, 1, 1); instPut(flagIM, i, mx(E1), my(Hf(E1, N1)), mz(N1), -r1, 1, 1, 1); pegIM.instanceMatrix.needsUpdate = flagIM.instanceMatrix.needsUpdate = true;
      X.row([p.n, fmtCh(p.ch), nf(p.arc, 2), dms(p.dl), nf(p.C, 3), i ? nf(p.sub, 3) : "—", nf(err, 1)]);
      X.plotSet(1, st.pegs.slice(0, i + 1).map((q) => { G.at(q.ch, po); return [+po.E.toFixed(2), +po.N.toFixed(2)]; }));
      st.pegsSet = i + 1; X.step(0); X.step(1);
      if (st.pegsSet >= st.pegs.length) { X.step(2); X.result(`R = ${G.R} м, Δ = ${G.Ddeg}°: T = <b>${nf(G.Tn, 2)} м</b>, муруйн урт K = <b>${nf(G.Lc, 2)} м</b>, биссектрис E = ${nf(G.Ex, 2)} м, M = ${nf(G.M, 2)} м, урт хөвч ${nf(G.LC, 2)} м. Пикет: МЭ ${fmtCh(G.chPC)}, PI ${fmtCh(G.chPI)}, МТ ${fmtCh(G.chPT)}. ${st.pegs.length} шонг МЭ дээрх тахеометрээр δ = l/(2R) хазайлтын өнцөг ба хөвчөөр тавилаа; МТ-д δ = Δ/2 = ${dms(G.Ddeg / 2)} болсон нь шалгалт.`); }
    } };
  }
  function nextRead() {
    const L0 = st.lv; if (st.li >= L0.reads.length) { X.note("Нивелирийн явц дууссан — «Шинээр эхлэх»"); return; }
    finishAnim(); const r = L0.reads[st.li], prevS = st.li ? L0.reads[st.li - 1].s : 0;
    st.anim = { kind: "lv", k: 0, dur: 0.8, E0: staff.position.x / HS, N0: -staff.position.z / HS, E1: r.p.E, N1: r.p.N, lv0: { E: lvG.position.x / HS, N: -lvG.position.z / HS }, lv: r.s !== prevS ? r.lv : null, done: () => {
      st.li++; const ch = r.p.bm ? "—" : fmtCh(r.p.ch);
      if (r.k === "BS") { const H = r.p.bm ? r.p.H : r.p.Hc; L0.HI = H + r.v; L0.sBS += r.v; X.row([r.p.n, ch, nf(r.v, 3), "", "", nf(L0.HI, 3), r.p.bm ? nf(H, 3) : ""]); }
      else { const H = L0.HI - r.v; if (r.k === "FS") { L0.sFS += r.v; r.p.Hc = H; } if (!r.p.bm) L0.res.push([r.p.ch, H]); X.row([r.p.n, ch, "", r.k === "IS" ? nf(r.v, 3) : "", r.k === "FS" ? nf(r.v, 3) : "", "", nf(H, 3)]); }
      X.plotSet(1, L0.res.map((q) => [+q[0].toFixed(1), +q[1].toFixed(3)]).sort((a, b) => a[0] - b[0])); X.step(3);
      if (st.li >= L0.reads.length) { const Hc = L0.HI - r.v, fh = (Hc - L0.b2.H) * 1000, lim = 20 * Math.sqrt(L0.len / 1000), chk = L0.sBS - L0.sFS, ns = r.s + 1;
        X.result(`Нивелирийн явц: ${ns} тавилт, ${L0.reads.length} уншилт, урт ${nf(L0.len, 0)} м. Тооцооны шалгалт ΣАУ − ΣУУ = ${nf(chk, 3)} м = H<sub>Rp2</sub>(тооц) − H<sub>Rp1</sub> = ${nf(Hc - L0.b1.H, 3)} м. Үл хаагдал f<sub>h</sub> = H<sub>тооц</sub> − H<sub>мэдэгдэх</sub> = <b>${nf(fh, 1)} мм</b>, IV ангиллын зөвшөөрөгдөх ±20√L = <b>±${nf(lim, 1)} мм</b> → ${Math.abs(fh) <= lim ? "<b>хангана</b>; засварыг тавилт бүрд −f<sub>h</sub>/n-ээр тэнцүү хуваарилна" : "<b>хангахгүй</b> — явцыг дахин хэмжинэ"}.`); }
    } };
  }
  function vertRecord() {
    const vp = vprof(); X.row([String(vp.V), nf(vp.g1 * 100, 1), nf(vp.g2 * 100, 1), nf(vp.A, 1), vp.crest ? "гүдгэр" : "хотгор", nf(vp.Lv, 0), nf(vp.K, 1), nf(vp.Kmin, 1), nf(vp.S, 0), Number.isFinite(vp.Sav) ? nf(vp.Sav, 0) : "∞", vp.ok ? "хангана" : "хангахгүй"]); X.step(4);
    X.result(`${vp.crest ? "Гүдгэр" : "Хотгор"} босоо муруй: A = |g₂ − g₁| = ${nf(vp.A, 1)} %, L = ${nf(vp.Lv, 0)} м → K = L/A = <b>${nf(vp.K, 1)}</b>. V = ${vp.V} км/ц-д зогсох харагдах зай SSD = 0.278Vt + 0.039V²/a = <b>${nf(vp.S, 0)} м</b>, K<sub>min</sub> = ${vp.crest ? "S²/658" : "S²/(120 + 3.5S)"} = <b>${nf(vp.Kmin, 1)}</b>; боломжит харагдах зай ${Number.isFinite(vp.Sav) ? nf(vp.Sav, 0) + " м" : "хязгааргүй"} → ${vp.ok ? "<b>хангана</b>" : `<b>хангахгүй</b>: L ≥ K<sub>min</sub>·A = ${nf(vp.Kmin * vp.A, 0)} м шаардлагатай`}.${vp.top ? ` ${vp.crest ? "Оргил" : "Ёроол"} цэг ${fmtCh(vp.top)}, H = ${nf(vp.z(vp.top), 2)} м.` : ""}`);
  }
  function earthTable() {
    computeEarth(); X.clearRows(); const E0 = st.earth;
    for (const r of E0.rows) X.row([fmtCh(r.ch), nf(r.H, 2), nf(r.zd, 2), nf(r.zd - r.H, 2), nf(r.a.cut, 1), nf(r.a.fill, 1), sp(r.vc), sp(r.vf), sp(r.M)]);
    const zc = []; for (let i = 1; i < E0.rows.length; i++) if ((E0.rows[i - 1].M > 0) !== (E0.rows[i].M > 0)) zc.push(fmtCh(E0.rows[i].ch));
    const tol = Math.max(50, 0.02 * (E0.Vc + E0.Vf)), mx2 = E0.rows.reduce((b, r) => (Math.abs(r.M) > Math.abs(b.M) ? r : b), E0.rows[0]); X.step(5);
    X.result(`Нийт ухалт <b>${sp(E0.Vc)} м³</b>, далан <b>${sp(E0.Vf)} м³</b> (дундаж талбайн арга, 20 м). Шахагдалтын коэф. ${nf(E0.sf, 2)}-оор эцсийн масс ординат ΣV = ${sp(E0.M)} м³ → ${E0.M > tol ? "<b>илүүдэл шороо</b> (овоолгод хаях)" : E0.M < -tol ? "<b>дутагдал</b> (карьераас зөөх)" : "<b>бараг тэнцвэртэй</b>"}. Масс муруйн хамгийн их ординат ${sp(mx2.M)} м³ (${fmtCh(mx2.ch)}) — нэг огтлолоор дамжин зөөх хамгийн их эзэлхүүн;${zc.length ? ` тэнцвэрийн цэгүүд: ${zc.join(", ")}.` : " тэнцвэрийн цэггүй."} Муруй өсөх хэсэгт ухалт, буурах хэсэгт далан давамгайлна.`);
  }
  function balance() {
    let a = -8, b = 8, fa = computeEarth(a); const fb = computeEarth(b);
    if (fa * fb > 0) { X.setParam("dz", Math.abs(fa) < Math.abs(fb) ? a : b); X.note("±8 м мужид бүрэн тэнцвэржихгүй байна — хамгийн ойрыг сонголоо", true); }
    else { for (let i = 0; i < 40; i++) { const m = (a + b) / 2, fm = computeEarth(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } } X.setParam("dz", Math.round((a + b) / 2 * 10) / 10); }
    rebuildDesign(); chartBase(); earthTable(); X.step(6);
  }
  self = {
    title: "Трасс тавих — тахеометрээр хэвтээ муруй, нивелирийн явц, босоо муруй (K, SSD), газар шорооны ажил ба масс-тээврийн диаграмм",
    goal: "Гүдгэр-хотгор газрын загвар дээр замын трассыг <b>хэвтээ тойрог муруйгаар</b> (R, Δ) төлөвлөж, муруйн элементүүдийг тооцон <b>тахеометрээр хазайлтын өнцгийн аргаар</b> 20 м тутам шон тавих; <b>нивелирийн явц</b>аар (АУ/ЗУ/УУ, багажийн горизонт) пикетүүдийн өндрийг тодорхойлж үл хаагдлыг шалгах; <b>босоо муруйн</b> уртыг K-утга ба зогсох харагдах зайгаар (AASHTO) шалгах; хөндлөн огтлолоор <b>ухалт/далангийн эзэлхүүн</b>, <b>масс-тээврийн диаграмм</b> гаргаж ухалт-даланг тэнцүүлэх.",
    kit: ["Газрын загвар 1:300 (450 × 198 м), өндрийг ×2 томруулсан, изогипс 1 м", "Электрон тахеометр (±2″, ±(2 мм + 2 ppm)), гурван хөлт, призмтэй шон", "Автомат нивелир, 4 м рейк, холбох цэг, репер Rp1/Rp2", "Шон (20 м тутам), трассын тэнхлэг", "Замын хучилт 10 м, ухалтын налуу 1:1.5, далангийн налуу 1:2", "Багаж, шонг загварт томруулж үзүүлэв"],
    theory: `<p><b>Тойрог муруй:</b> T = R·tg(Δ/2), K = πRΔ/180, E = R(sec(Δ/2) − 1), M = R(1 − cos(Δ/2)), урт хөвч C = 2R·sin(Δ/2). Пикет: МЭ = PI − T, МТ = МЭ + K.</p>
<p><b>Хазайлтын өнцгийн арга:</b> МЭ дээрх тахеометрийг PI руу тэглээд цэг бүрд δ<sub>i</sub> = l<sub>i</sub>/(2R) рад (= 1718.87′·l/R) эргүүлж, хөвч C<sub>i</sub> = 2R·sin δ<sub>i</sub>-ийг хэмжинэ; МТ дээр δ = Δ/2 болно (шалгалт).</p>
<p><b>Нивелирлэлт:</b> ХГ = H<sub>арын</sub> + АУ, H = ХГ − ЗУ (УУ). Шалгалт: ΣАУ − ΣУУ = H<sub>эцэс</sub> − H<sub>эх</sub>; IV ангиллын зөвшөөрөгдөх үл хаагдал ±20√L мм (L, км).</p>
<p><b>Босоо муруй (парабол):</b> y = y<sub>ББМ</sub> + g₁x + (g₂ − g₁)x²/(2L), K = L/A. SSD = 0.278Vt + 0.039V²/a (t = 2.5 с, a = 3.4 м/с²). Гүдгэр: L = AS²/658 (S &lt; L), L = 2S − 658/A (S &gt; L) (h₁ = 1.08 м, h₂ = 0.60 м); хотгор (гэрлийн туяа 0.60 м, 1°): L = AS²/(120 + 3.5S).</p>
<p><b>Газар шорооны ажил:</b> V = (A₁ + A₂)/2 · l (дундаж талбайн арга; призмоидын засвар −l(c₁ − c₂)(d₁ − d₂)/12). Масс ординат M<sub>i</sub> = Σ(V<sub>ухалт</sub>·k<sub>ш</sub> − V<sub>далан</sub>); муруй өсөх — ухалт, буурах — далан, хэвтээ шугамтай огтлолцох цэг — тэнцвэрийн цэг.</p>`,
    safety: "Талбайн хэмжилтэд замын хөдөлгөөнөөс хамгаалах тэмдэг, тусгалтай хантааз заавал хэрэглэнэ. Тахеометрийн лазерыг хүний нүд рүү бүү чиглүүл. Аянга цахилгаантай үед урт металл рейк, призмтэй шон барьж задгай талбайд бүү зогс. Ухалтын налууг геотехникийн шалгалтгүйгээр 1:1-ээс эгц бүү хий.",
    steps: ["R, Δ-г сонгож муруйн элементүүд (T, K, E, пикет)-ийг тооцоолох", "Тахеометрээр МЭ-ээс хазайлтын өнцгөөр шон тавих", "МТ-д δ = Δ/2 болсныг шалгаж, шонг план графиктай харьцуулах", "Нивелирийн явцыг Rp1-ээс Rp2 хүртэл гүйцээж үл хаагдлыг шалгах", "Босоо муруйн g₁, g₂, L-ийг сонгож K ≥ K_min, харагдах зайг шалгах", "Огтлол бүрийн ухалт/далан, масс-тээврийн диаграмм гаргах", "Ухалт ба даланг тэнцүүлж дүгнэх"],
    params: [
      { k: "task", n: "Ажил", opts: [["curve", "1. Хэвтээ муруй тавих (тахеометр)"], ["level", "2. Нивелирийн явц (рейк)"], ["vert", "3. Босоо муруй ба харагдах зай"], ["earth", "4. Газар шороо, масс-тээвэр"]], v: "curve" },
      { k: "R", n: "Муруйн радиус R", u: "м", min: 100, max: 350, step: 10, v: 200 },
      { k: "D", n: "Эргэлтийн өнцөг Δ", u: "°", min: 10, max: 60, step: 1, v: 36 },
      { k: "V", n: "Тооцооны хурд V", opts: [["40", "40 км/ц"], ["60", "60 км/ц"], ["80", "80 км/ц"], ["100", "100 км/ц"]], v: "60" },
      { k: "g1", n: "Налуу g₁ (өгсүүр +)", u: "%", min: -6, max: 6, step: 0.5, v: 3 },
      { k: "g2", n: "Налуу g₂ (өгсүүр +)", u: "%", min: -6, max: 6, step: 0.5, v: -2.5 },
      { k: "Lv", n: "Босоо муруйн урт L", u: "м", min: 20, max: 300, step: 10, v: 80 },
      { k: "dz", n: "PVI-ийн газраас дээших өндөр", u: "м", min: -8, max: 8, step: 0.1, v: 0 },
      { k: "sf", n: "Шахагдалтын коэф. (ухалт → далан)", opts: [["0.85", "0.85"], ["0.9", "0.90"], ["0.95", "0.95"], ["1", "1.00"]], v: "0.9" },
      { k: "xs", n: "Хөндлөн огтлолын байрлал (трассын %)", u: "%", min: 0, max: 100, step: 1, v: 50 },
    ],
    actions: [{ k: "next", n: "Дараагийн цэг тавих", icon: "play", pri: true }, { k: "all", n: "Бүх цэгийг тавих", icon: "zap" }, { k: "re", n: "Шинээр эхлэх", icon: "reset" }],
    chart: TASKS.curve.chart, cols: TASKS.curve.cols,
    view: { pos: [0.3, 15.8, 8.4], target: [0.3, 0.3, -0.8] },
    reset() { st.anim = null; setTask(String(X.p.task || "curve")); },
    onParam(k) {
      if (k === "task") { st.anim = null; setTask(String(X.p.task)); return; }
      if (k === "R" || k === "D") { st.anim = null; rebuildAlign(); chartBase(); if (st.task === "curve" || st.task === "level") { X.clearRows(); X.result(""); } X.step(0); drawOv(); return; }
      if (k === "xs") { placeXS(); drawOv(); return; }
      if (k === "sf") { computeEarth(); return; }
      if (st.task === "vert" || st.task === "earth") { rebuildDesign(); chartBase(); drawOv(); }
    },
    onAction(k) {
      const t = st.task;
      if (k === "re") { st.anim = null; setTask(t); return; }
      if (t === "curve") { if (k === "next") nextPeg(); else { let g = 0; while (st.pegsSet < st.pegs.length && g++ < 80) { nextPeg(); finishAnim(); } } }
      else if (t === "level") { if (k === "next") nextRead(); else { let g = 0; while (st.li < st.lv.reads.length && g++ < 400) { nextRead(); finishAnim(); } } }
      else if (t === "vert") { if (k === "next") vertRecord(); else { const vp = vprof(), need = Math.min(300, Math.max(20, Math.ceil(vp.Kmin * vp.A / 10) * 10)); X.setParam("Lv", need); rebuildDesign(); chartBase(); vertRecord(); drawOv(); } }
      else if (t === "earth") { if (k === "next") earthTable(); else balance(); drawOv(); }
    },
    tick(dt) { stepAnim(dt); if (st.task === "curve") updSight(); if (st.anim && st.gOv(dt)) drawOv(); },
    read() {
      const t = st.task;
      if (t === "curve") { const p = st.pegs[Math.min(st.pegsSet, st.pegs.length - 1)];
        return [["R / Δ", `${G.R} м / ${G.Ddeg}°`], ["Тангенс T", nf(G.Tn, 2), "м"], ["Муруйн урт K", nf(G.Lc, 2), "м"], ["Биссектрис E / M", `${nf(G.Ex, 2)} / ${nf(G.M, 2)}`, "м"], ["PI / МЭ / МТ", `${fmtCh(G.chPI)} / ${fmtCh(G.chPC)} / ${fmtCh(G.chPT)}`],
          ["Тавьсан шон", `${st.pegsSet} / ${st.pegs.length}`], ["Дараагийн δ / хөвч", st.pegsSet < st.pegs.length ? `${dms(p.dl)} / ${nf(p.C, 3)} м` : "—"]]; }
      if (t === "level") { const L0 = st.lv; return [["Уншилт", `${st.li} / ${L0.reads.length}`], ["Тавилтын тоо", String(L0.reads[L0.reads.length - 1].s + 1)], ["Багажийн горизонт ХГ", st.li ? nf(L0.HI, 3) : "—", "м"], ["ΣАУ / ΣУУ", `${nf(L0.sBS, 3)} / ${nf(L0.sFS, 3)}`, "м"], ["Явцын урт", nf(L0.len, 0), "м"], ["H Rp1 / Rp2 (мэдэгдэх)", `${nf(L0.b1.H, 3)} / ${nf(L0.b2.H, 3)}`, "м"]]; }
      if (t === "vert") { const vp = vprof(); return [["A = |g₂ − g₁|", nf(vp.A, 1), "%"], ["Муруйн төрөл", vp.crest ? "гүдгэр" : "хотгор"], ["K = L/A / K_min", `${nf(vp.K, 1)} / ${nf(vp.Kmin, 1)}`], [`SSD (V = ${vp.V} км/ц)`, nf(vp.S, 0), "м"], ["Боломжит харагдах зай", Number.isFinite(vp.Sav) ? nf(vp.Sav, 0) : "∞", "м"], ["ББМ / БТМ", `${fmtCh(vp.bvc)} / ${fmtCh(vp.evc)}`], ["PVI өндөр", nf(vp.yP, 2), "м"]]; }
      const E0 = st.earth, r = E0.rows[st.xsI]; return [["Нийт ухалт", sp(E0.Vc), "м³"], ["Нийт далан", sp(E0.Vf), "м³"], [`Масс ΣV (k = ${nf(E0.sf, 2)})`, sp(E0.M), "м³"], ["Огтлол", fmtCh(r.ch)], ["Ажлын тэмдэгт (+ далан)", nf(r.zd - r.H, 2), "м"], ["Ухалт / далангийн талбай", `${nf(r.a.cut, 1)} / ${nf(r.a.fill, 1)}`, "м²"], ["Газрын хөндлөн налуу", nf(r.s * 100, 1), "%"]];
    },
    busy: () => !!st.anim,
    snap: () => ({ task: st.task, pegs: st.pegsSet, li: st.li }),
    load(s) { if (!s) return; if (s.task && s.task !== st.task) setTask(s.task);
      if (st.task === "curve") { const n = clamp(+s.pegs || 0, 0, st.pegs.length); while (st.pegsSet < n) { nextPeg(); finishAnim(); } }
      if (st.task === "level") { const n = clamp(+s.li || 0, 0, st.lv.reads.length); while (st.li < n) { nextRead(); finishAnim(); } } },
    dispose() { TX.free(); },
  };
  return self;
};

/* =====================================================================================================
   drain — замын ус зайлуулалт: IDF, рационал арга, шугамын урсгал (Иззард), ус хүлээн авагч (HEC-22), хоолой (HDS-5)
   Хөндлөн огтлол (м): z — тэнхлэгээс урагш (+, хашлагатай тал), y — хоолойн оролтын ул (0)-ээс дээш.
   ===================================================================================================== */
// СНиП 2.04.03-85 маягийн IDF: q = q₂₀·20ⁿ·(1 + lgP/lg m_r)^γ / tⁿ, л/(с·га); i [мм/ц] = 0.36·q. УБ-д сургалтын параметр.
const IDF = { q20: 60, n: 0.67, mr: 60, g: 1.54 };
const idfI = (tmin, P) => { const t = Math.max(5, tmin), A = IDF.q20 * 20 ** IDF.n * (1 + Math.log10(P) / Math.log10(IDF.mr)) ** IDF.g; return 0.36 * A / t ** IDF.n; };
const KU_IZ = 0.376, N_GUT = 0.016, T_ALLOW = 1.75, W_DR = 5.15, C_DR = (0.9 * 3.5 + 0.8 * 1.65) / 5.15;
const izQ = (T, Sx, SL) => KU_IZ / N_GUT * Sx ** 1.67 * Math.sqrt(SL) * T ** 2.67;          // м³/с
const izT = (Q, Sx, SL) => (Math.max(0, Q) * N_GUT / (KU_IZ * Sx ** 1.67 * Math.sqrt(SL))) ** 0.375; // м
// Ус хүлээн авагчийн үр ашиг (HEC-22, SI): сараалж P-50×100 (0.6 × 0.6 м), хашлагын нүх 1.5 м, хосолмол
function inletE(kind, Q, Sx, SL) {
  if (Q <= 1e-7) return 1;
  const grate = (q) => { if (q <= 1e-7) return 1; const Tq = izT(q, Sx, SL), Vq = q / (0.5 * Tq * Tq * Sx), W = 0.6, Lg = 0.6, Vo = 2.0;
    const Eo = Tq > W ? 1 - (1 - W / Tq) ** 2.67 : 1, Rf = clamp(1 - 0.295 * (Vq - Vo), 0, 1), Rs = 1 / (1 + 0.0828 * Vq ** 1.8 / (Sx * Lg ** 2.3)); return clamp(Rf * Eo + Rs * (1 - Eo), 0, 1); };
  const curb = (q, Lc) => { if (q <= 1e-7) return 1; const LT = 0.817 * q ** 0.42 * SL ** 0.3 * (1 / (N_GUT * Sx)) ** 0.6; return Lc >= LT ? 1 : 1 - (1 - Lc / LT) ** 1.8; };
  if (kind === "curb") return curb(Q, 1.5);
  if (kind === "combo") { const e1 = curb(Q, 0.9); return clamp(e1 + (1 - e1) * grate(Q * (1 - e1)), 0, 1); }
  return grate(Q);
}
// Дугуй хоолойн эгзэгт гүн (Q²/g = A³/B)
function pipeDc(Q, D) { if (Q <= 1e-6) return 0; let a = 1e-4 * D, b = 0.999 * D; const f = (y) => { const th = 2 * Math.acos(1 - 2 * y / D), A = D * D / 8 * (th - Math.sin(th)), B = D * Math.sin(th / 2); return A * A * A / Math.max(B, 1e-6) - Q * Q / GRV; };
  if (f(b) < 0) return D; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (f(m) < 0) a = m; else b = m; } return (a + b) / 2; }
// HDS-5: бетон дугуй хоолой, дөрвөлжин ирмэгтэй толгой хана (K = 0.0098, M = 2.0, c = 0.0398, Y = 0.67, Ks = −0.5)
function culvertHW(Q, D, Lc, So, TW) {
  const A = Math.PI * D * D / 4, Qn = 1.811 * Q / (A * Math.sqrt(D)), dc = pipeDc(Q, D);
  let Hc = dc; if (dc > 0 && dc < D) { const th = 2 * Math.acos(1 - 2 * dc / D), Ac = D * D / 8 * (th - Math.sin(th)); Hc = dc + (Q / Ac) ** 2 / (2 * GRV); } else if (dc >= D) Hc = D + (Q / A) ** 2 / (2 * GRV);
  const un = (Hc / D + 0.0098 * Qn ** 2 - 0.5 * So) * D, sub = (0.0398 * Qn ** 2 + 0.67 - 0.5 * So) * D;
  const HWi = Qn <= 3.5 ? un : Qn >= 4 ? sub : lerp((Hc / D + 0.0098 * 12.25 - 0.5 * So) * D, (0.0398 * 16 + 0.67 - 0.5 * So) * D, (Qn - 3.5) / 0.5);
  const V = Q / A, R = D / 4, ke = 0.5, n = 0.013, H = (1 + ke + 2 * GRV * n * n * Lc / R ** (4 / 3)) * V * V / (2 * GRV), ho = Math.max(TW, (Math.min(dc, D) + D) / 2), HWo = H + ho - Lc * So;
  return { HWi: Math.max(0, HWi), HWo: Math.max(0, HWo), HW: Math.max(HWi, HWo, 0), ctl: HWi >= HWo ? "оролт" : "гаралт", dc, Qn, V, H, ho };
}
// Трапец шуудууны хэвийн гүн (Маннинг): b = 0.5 м, m = 1.5, n = 0.030
function ditchY(Q, S) { if (Q <= 1e-7) return 0; let a = 0, b = 3; for (let i = 0; i < 50; i++) { const y = (a + b) / 2, A = (0.5 + 1.5 * y) * y, P = 0.5 + 2 * y * Math.sqrt(1 + 2.25), q = A * (A / P) ** (2 / 3) * Math.sqrt(S) / 0.03; if (q < Q) a = y; else b = y; } return (a + b) / 2; }

MODES.drain = (X) => {
  const SC = 0.3436, VXG = 4, Ym = (y) => (y + 0.7) * SC, Zm = (z) => (z + 0.45) * SC, HE = 2.3, X0 = -7.5, X1 = 7.5, XG0 = -7.3, XG1 = 3.9, XC = 5.7;
  const TX = texReg(), P = () => X.p, st = { res: null, gR: gate(8), t: 0, rainOn: true, nR: 0 };
  const ext = [];
  // --- хөндлөн огтлолын геометр (налууг ×4 томруулж харуулна) ---
  function prof() {
    const Sx = +P().Sx / 100, yLe = HE - 3.5 * Sx * VXG, ySh = yLe - 1.5 * 0.04 * VXG, ySw0 = yLe + 0.15, ySw1 = ySw0 + 1.5 * 0.02 * VXG;
    const zTb = -5.0 - 1.5 * (ySh - 0.6), zBi = zTb - 0.9, zBo = zBi - 0.5, zDo = zBo - 0.9, zTf = 5.15 + 1.5 * (ySw1 + 0.25);
    const D = +P().D, hI = D + 0.35, hO = -0.16 + D + 0.35; // толгой ханыг налуу хоолойн оройгоос 0.35 м дээш байх цэгт
    const zIn = zBi + 0.05, zOut = zTf + 0.1, zInE = hI >= 0.6 ? Math.min(-5.3, zTb + 1.5 * (hI - 0.6)) : zBi + hI / 0.6 * 0.9, zOutE = Math.max(5.3, 5.15 + 1.5 * (ySw1 - hO)); // толгой хана налуугийн ёроолд, далавч хана налуу руу
    return { Sx, yLe, ySh, ySw0, ySw1, zTb, zBi, zBo, zDo, zTf, zIn, zOut, zInE, zOutE, hI, hO, HWal: HE - 3.5 * Sx - 1.5 * 0.04 - 0.5, yRoad: (z) => HE - Math.abs(z) * Sx * VXG };
  }
  function extrude(pts, matl, tag) { const s = new T.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(-Zm(z), Ym(y)) : s.moveTo(-Zm(z), Ym(y)))); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: X1 - X0, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(X0, 0, 0); const m = X.add(mesh(g, matl), 0, 0, 0); if (tag) X.tag(m, tag); ext.push(m); return m; }
  const mEarth = X.mat("#8a6a48", { r: 0.95 }), mGrass = X.mat("#6f8f45", { r: 0.95 }), mAsph = X.mat("#3d434c", { r: 0.85 }), mConc = X.mat("#c9c6bf", { r: 0.7 }), mPave = X.mat("#b8a99a", { r: 0.8 }), mGrav = X.mat("#9c8f7d", { r: 0.95 }), mSlope = X.mat("#8f9a5c", { r: 0.95 });
  function buildSection() {
    for (const m of ext) { X.g.remove(m); m.geometry.dispose(); } ext.length = 0;
    const p = prof(), bot = -0.7;
    extrude([[-10.2, bot], [-10.2, 0.6], [p.zDo, 0.6], [p.zBo, 0], [p.zBi, 0], [p.zTb, 0.6], [-5.0, p.ySh - 0.1], [-3.5, p.yLe - 0.1], [0, HE - 0.1], [3.5, p.yLe - 0.1], [3.65, p.ySw0 - 0.1], [5.15, p.ySw1 - 0.1], [p.zTf, -0.25], [9.3, -0.25], [9.3, bot]], [mEarth, mSlope], "Далан (шороон бүтэц, налууг зүлэгжүүлсэн), хажуугийн шуудуу");
    extrude([[-10.2, 0.6], [-10.2, 0.62], [p.zDo - 0.05, 0.62], [p.zDo, 0.6]], mGrass); extrude([[p.zTf + 0.05, -0.25], [p.zTf + 0.05, -0.23], [9.3, -0.23], [9.3, -0.25]], mGrass);
    extrude([[-3.5, p.yLe - 0.1], [-3.5, p.yLe], [0, HE], [3.5, p.yLe], [3.5, p.yLe - 0.1], [0, HE - 0.1]], mAsph, "Асфальтбетон хучилт (2 × 3.5 м эгнээ), хөндлөн налуу Sx");
    extrude([[-5.0, p.ySh - 0.1], [-5.0, p.ySh], [-3.5, p.yLe], [-3.5, p.yLe - 0.1]], mGrav, "Замын зах (хайрга, 1.5 м, 4 %)");
    extrude([[3.5, p.yLe - 0.12], [3.5, p.ySw0], [3.65, p.ySw0], [3.65, p.yLe - 0.12]], mConc, "Хашлага (бордюр, 15 см) ба шугам");
    extrude([[3.65, p.ySw0 - 0.1], [3.65, p.ySw0], [5.15, p.ySw1], [5.15, p.ySw1 - 0.1]], mPave, "Явган хүний зам (1.5 м)");
    for (const m of ext) { m.castShadow = true; m.receiveShadow = true; }
    // замын тэмдэглэгээ
    edgeL.position.set(0, Ym(p.yLe) + 0.003, Zm(-3.35)); edgeL.rotation.x = -Math.atan(p.Sx * VXG);
    st.prof = p;
  }
  const edgeL = X.add(X.box(X1 - X0, 0.004, 0.04, basic(X, { c: "#f1f5f9" })), 0, 0, 0);
  const dashes = []; for (let i = 0; i < 12; i++) { dashes.push(X.add(X.box(0.45, 0.004, 0.035, basic(X, { c: "#f1f5f9" })), X0 + 0.6 + i * 1.25, Ym(HE) + 0.002, Zm(0))); }
  // --- ус хүлээн авагч (сараалж ба хашлагын нүх), хоолой, толгой хана ---
  const [gcv, gcx] = canvas(128, 128); gcx.fillStyle = "#1f2937"; gcx.fillRect(0, 0, 128, 128); gcx.fillStyle = "#6b7280"; for (let i = 0; i < 9; i++) gcx.fillRect(6 + i * 13.5, 6, 7, 116); gcx.fillRect(4, 4, 120, 6); gcx.fillRect(4, 118, 120, 6);
  const gMat = new T.MeshStandardMaterial({ map: TX.make(gcv), roughness: 0.5, metalness: 0.5 });
  const inlets = [0, 1].map((k) => { const g = new T.Group(); const gr = X.box(0.6 * SC, 0.01, 0.6 * SC, gMat); g.add(gr); const co = X.box(1.5 * SC, 0.1 * SC, 0.03, X.mat("#0b0f14", { r: 0.9 })); co.position.set(-0.75 * SC, 0, 0.3 * SC + 0.012); g.add(co);
    X.add(g, 0, 0, 0); X.tag(g, `Ус хүлээн авагч №${k + 1}`); return { g, gr, co }; });
  const pipeO = X.add(X.cyl(1, 1, 1, own(X, "#b8b5ad", { r: 0.75, side: true }), { seg: 32, open: true }), 0, 0, 0); X.tag(pipeO, "Төмөр бетон хоолой (кульверт)");
  const holes = [0, 1].map(() => X.add(mesh(new T.CircleGeometry(1, 32), basic(X, { c: "#0b0f14", side: true })), 0, 0, 0));
  const wings = [0, 1].map((k) => { const w = X.add(X.box(1, 1, 1, X.mat("#b9b6ae", { r: 0.85 })), 0, 0, 0); X.tag(w, k ? "Гаралтын далавч хана ба хоолойн дээрх шороо" : "Оролтын далавч хана ба хоолойн дээрх шороо"); return w; });
  const walls = [0, 1].map((k) => { const w = X.add(X.box(1, 1, 1, X.mat("#a8a59e", { r: 0.8 })), 0, 0, 0); X.tag(w, k ? "Гаралтын толгой хана" : "Оролтын толгой хана (дөрвөлжин ирмэг)"); return w; });
  const apron = X.add(X.box(1, 0.012, 1, X.mat("#9d9a93", { r: 0.85 })), 0, 0, 0); X.tag(apron, "Гаралтын бэхэлгээ (бетон хавтан)");
  // --- ус: шугамын урсгал, шуудуу, хоолойн өмнөх цөөрөм, гаралт ---
  const [wcv, wcx] = canvas(256, 64); wcx.fillStyle = "#3b82c4"; wcx.fillRect(0, 0, 256, 64); for (let i = 0; i < 60; i++) { wcx.strokeStyle = i % 2 ? "rgba(255,255,255,.35)" : "rgba(15,50,90,.3)"; wcx.lineWidth = 1.5; const y = (i * 23) % 64, x = (i * 41) % 256; wcx.beginPath(); wcx.moveTo(x, y); wcx.quadraticCurveTo(x + 10, y - 3, x + 22, y); wcx.stroke(); }
  const wtex = TX.make(wcv); wtex.wrapS = wtex.wrapT = T.RepeatWrapping; wtex.repeat.set(14, 1);
  const wMat = new T.MeshStandardMaterial({ color: X.col("#7fb6e6"), map: wtex, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide });
  const NG = 160, gutG = new T.BufferGeometry(); gutG.setAttribute("position", new T.BufferAttribute(new Float32Array(NG * 2 * 3), 3)); gutG.setAttribute("uv", new T.BufferAttribute(new Float32Array(NG * 2 * 2), 2));
  { const I = []; for (let i = 0; i < NG - 1; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } gutG.setIndex(I); const uv = gutG.attributes.uv.array; for (let i = 0; i < NG; i++) { uv[i * 4] = i / (NG - 1); uv[i * 4 + 1] = 0; uv[i * 4 + 2] = i / (NG - 1); uv[i * 4 + 3] = 1; } }
  const gut = X.add(mesh(gutG, wMat), 0, 0, 0); gut.renderOrder = 2; gut.frustumCulled = false; X.tag(gut, "Шугам дахь урсгал (усны тархалтын өргөн T)");
  const ditG = new T.BufferGeometry(); ditG.setAttribute("position", new T.BufferAttribute(new Float32Array(NG * 2 * 3), 3)); ditG.setIndex(gutG.index.clone()); ditG.setAttribute("uv", gutG.attributes.uv.clone());
  const dit = X.add(mesh(ditG, wMat), 0, 0, 0); dit.renderOrder = 2; dit.frustumCulled = false; X.tag(dit, "Шуудуун дахь урсгал");
  const pond = X.add(mesh(new T.PlaneGeometry(1, 1), new T.MeshStandardMaterial({ color: X.col("#5b9bd5"), roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.72, depthWrite: false })), 0, 0, 0); pond.rotation.x = -Math.PI / 2; pond.renderOrder = 2; X.tag(pond, "Хоолойн өмнөх усны түвшин (HW)");
  const outW = X.add(mesh(new T.PlaneGeometry(1, 1), wMat), 0, 0, 0); outW.rotation.x = -Math.PI / 2; outW.renderOrder = 2; X.tag(outW, "Гаралтын урсгал (TW)");
  // бороо
  const NR = 420, rainIM = new T.InstancedMesh(new T.BoxGeometry(0.008, 0.26, 0.008), basic(X, { c: "#cfe6ff", op: 0.55 }), NR), RR = rng(77), rp = new Float32Array(NR * 4);
  for (let i = 0; i < NR; i++) { rp[i * 4] = X0 + RR() * (X1 - X0); rp[i * 4 + 1] = RR() * 5.5; rp[i * 4 + 2] = -3.3 + RR() * 6.6; rp[i * 4 + 3] = 8 + RR() * 3; instHide(rainIM, i); } rainIM.renderOrder = 5; X.g.add(rainIM);
  const lb = { g1: X.label("", [0, 0, 0]), g2: X.label("", [0, 0, 0]), T: X.label("", [0, 0, 0]), c: X.label("", [0, 0, 0]), d: X.label("Хажуугийн шуудуу", [0, 0, 0]), k: X.label("Хашлага ба шугам", [0, 0, 0]), sc: X.label("", [0, 0, 0]) };
  const ov = X.overlay({ title: "Хоолойн уртын огтлол", w: 300, h: 164 });
  // --- тооцоо ---
  function compute() {
    const Sx = +P().Sx / 100, SL = +P().SL / 100, Pg = +P().P, kind = P().inl, Lsp = +P().L;
    const Qal = izQ(T_ALLOW, Sx, SL);
    // хуримтлагдах хугацаа: хавтгай урсгал (кинематик долгион) + шугамын урсгал
    const Sr = Math.hypot(Sx, SL), Lp = W_DR * Sr / Sx, tsheet = (I) => 6.943 * (0.013 * Lp) ** 0.6 / (I ** 0.4 * Sr ** 0.3);
    const tcFor = (Ld) => { let I = idfI(5, Pg); for (let k = 0; k < 6; k++) { const Tg = izT(C_DR * I * W_DR * Ld / 3.6e6, Sx, SL), Vg = Ld > 0 ? (C_DR * I * W_DR * Ld / 3.6e6) / Math.max(1e-6, 0.5 * Tg * Tg * Sx) : 0.5; const tc = Math.max(5, tsheet(I) + Ld / Math.max(0.3, Vg * 0.75) / 60); I = idfI(tc, Pg); } return I; };
    // зохиох алхам
    let L1 = 0, Ls = 0, I1 = 0; { let Ld = 80; for (let k = 0; k < 6; k++) { I1 = tcFor(Ld); L1 = Qal / (C_DR * I1 * W_DR / 3.6e6); Ld = L1; } const Is = tcFor(Ld); Ls = inletE(kind, Qal, Sx, SL) * Qal / (C_DR * Is * W_DR / 3.6e6); }
    // сонгосон алхмаар шугамын профиль
    const I = tcFor(Lsp), qp = C_DR * I * W_DR / 3.6e6, dmax = Math.max(4 * Lsp, 160), prof2 = [], inl = []; let Q = 0;
    for (let d = 0; d <= dmax + 1e-6; d += 1) { Q += qp; if (d > 0 && Math.abs(d / Lsp - Math.round(d / Lsp)) < 1e-6) { const T0 = izT(Q, Sx, SL), E = inletE(kind, Q, Sx, SL); inl.push({ d, Q, T: T0, E, Qc: Q * E, Qb: Q * (1 - E) }); prof2.push([d, +T0.toFixed(3)]); Q *= 1 - E; } prof2.push([d, +izT(Q, Sx, SL).toFixed(3)]); }
    // хоолой
    const A = +P().A, Pc = +P().Pc, Lch = 1270 * A ** 0.6, tcC = 0.0195 * Lch ** 0.77 * 0.02 ** -0.385, Ic = idfI(tcC, Pc), Qc = 0.278 * 0.30 * Ic * A, D = +P().D, TW = +P().TW, p = st.prof || prof();
    const p2 = prof(), Lc = p2.zOut - p2.zIn, cv = culvertHW(Qc, D, Lc, 0.01, TW); st.prof = Object.assign(st.prof || {}, { zIn: p2.zIn, zOut: p2.zOut, zInE: p2.zInE, zOutE: p2.zOutE, hI: p2.hI, hO: p2.hO });
    const qBack = C_DR * I * 7.5 / 3.6e6;
    st.res = { Sx, SL, Pg, kind, Lsp, Qal, L1, Ls, I1, I, qp, prof: prof2, inl, dmax, A, Pc, Lch, tcC, Ic, Qc, D, TW, Lc, cv, HWal: p.HWal, HWd: 1.2 * D, qBack };
  }
  const dOfX = (x) => { const r = st.res, kx = (XG1 - XG0) / (2.4 * r.Lsp); return x <= XG1 ? (x - XG0) / kx : 2.4 * r.Lsp + (x - XG1) / kx; };
  const xOfD = (d) => { const r = st.res, kx = (XG1 - XG0) / (2.4 * r.Lsp); return XG0 + d * kx; };
  function TatD(d) { const pr = st.res.prof; if (d <= 0) return 0; let k = Math.min(pr.length - 1, Math.floor(d)); while (k > 0 && pr[k][0] >= d) k--; while (k < pr.length - 1 && pr[k][0] < d) k++; return pr[k][1]; } // профиль [d, T] (ус хүлээн авагч дээр 2 цэг)
  function place() {
    const r = st.res, p = st.prof, Sx = p.Sx, kx = (XG1 - XG0) / (2.4 * r.Lsp);
    // шугамын ус
    const ga = gutG.attributes.position.array;
    for (let i = 0; i < NG; i++) { const x = lerp(XG0, X1 - 0.05, i / (NG - 1)), d = dOfX(x), T0 = x < XG0 + 0.01 ? 0 : Math.min(3.4, TatD(d)), zi = 3.5 - T0, y = Ym(p.yRoad(zi)) + 0.004 + (T0 > 0.02 ? 0.002 : -0.01);
      ga[i * 6] = x; ga[i * 6 + 1] = y; ga[i * 6 + 2] = Zm(zi); ga[i * 6 + 3] = x; ga[i * 6 + 4] = y; ga[i * 6 + 5] = Zm(3.5) - 0.004; }
    gutG.attributes.position.needsUpdate = true; gutG.computeVertexNormals(); gutG.computeBoundingSphere();
    // шуудуу
    const da = ditG.attributes.position.array;
    for (let i = 0; i < NG; i++) { const x = lerp(X0 + 0.02, XC - 0.6, i / (NG - 1)), dd = Math.max(1, (x - X0) / kx), y0 = Math.max(0.03, ditchY(r.qBack * dd, Math.max(0.003, r.SL))), w = 0.25 + 1.5 * y0, zc = (p.zBi + p.zBo) / 2;
      da[i * 6] = x; da[i * 6 + 1] = Ym(y0); da[i * 6 + 2] = Zm(zc - w); da[i * 6 + 3] = x; da[i * 6 + 4] = Ym(y0); da[i * 6 + 5] = Zm(zc + w); }
    ditG.attributes.position.needsUpdate = true; ditG.computeVertexNormals(); ditG.computeBoundingSphere();
    // ус хүлээн авагч
    inlets.forEach((o, k) => { const d = (k + 1) * r.Lsp, x = xOfD(d), vis = x < XG1 + 0.01; o.g.visible = vis; if (!vis) return;
      o.g.position.set(x, Ym(p.yRoad(3.2)) + 0.006, Zm(3.2)); o.gr.rotation.x = Math.atan(Sx * VXG); o.gr.visible = r.kind !== "curb"; o.co.visible = r.kind !== "grate"; o.co.position.set(r.kind === "combo" ? -0.45 * SC : 0, 0.0, 0.3 * SC + 0.012);
      const ii = r.inl[k]; setL(k ? lb.g2 : lb.g1, `Ус хүлээн авагч №${k + 1}: E = ${nf(ii.E * 100, 0)} %`); (k ? lb.g2 : lb.g1).pos = [x, Ym(p.ySw1) + 0.45 + k * 0.0, Zm(4.4)]; (k ? lb.g2 : lb.g1).show(true); });
    if (xOfD(2 * r.Lsp) > XG1 + 0.01) lb.g2.show(false);
    const i1 = r.inl[0]; lb.T.pos = [xOfD(r.Lsp) - 0.9, Ym(p.yRoad(2.4)) + 0.3, Zm(2.0)]; setL(lb.T, `T = ${nf(i1.T, 2)} м ${i1.T > T_ALLOW ? "> " : "≤ "}${nf(T_ALLOW, 2)} м`);
    // хоолой
    const D = r.D, zIn = p.zIn, zOut = p.zOut, Lc = zOut - zIn, yIn = 0, yOut = -0.01 * Lc, ro = 0.58 * D;
    segP(pipeO, XC, Ym(yIn + D / 2), Zm(zIn), XC, Ym(yOut + D / 2), Zm(zOut)); pipeO.scale.x = pipeO.scale.z = ro * SC;
    holes[0].position.set(XC, Ym(yIn + D / 2), Zm(zIn) - 0.004); holes[0].scale.setScalar(D / 2 * SC); holes[1].position.set(XC, Ym(yOut + D / 2), Zm(zOut) + 0.004); holes[1].scale.setScalar(D / 2 * SC);
    walls[0].scale.set((D + 1.4) * SC, (D + 0.7) * SC, 0.3 * SC); walls[0].position.set(XC, Ym(yIn - 0.15), Zm(zIn + 0.17));
    walls[1].scale.set((D + 1.4) * SC, (D + 0.7) * SC, 0.3 * SC); walls[1].position.set(XC, Ym(yOut - 0.15), Zm(zOut - 0.17));
    { const a = zIn + 0.3, b = Math.max(a + 0.05, p.zInE); wings[0].scale.set((D + 1.2) * SC, (p.hI + 0.15) * SC, (b - a) * SC); wings[0].position.set(XC, Ym(-0.15), Zm((a + b) / 2));
      const c = Math.min(zOut - 0.3, p.zOutE), d = zOut - 0.3; wings[1].scale.set((D + 1.2) * SC, (p.hO + 0.4) * SC, Math.max(0.05, d - c) * SC); wings[1].position.set(XC, Ym(-0.4), Zm((c + d) / 2)); }
    apron.scale.set((D + 1.0) * SC, 1, (9.3 - zOut) * SC); apron.position.set(XC, Ym(-0.25), Zm((zOut + 9.3) / 2));
    // усны түвшин: оролт (HW), гаралт (TW)
    const HW = r.cv.HW, over = HW > r.HWal + 0.5, yW = Math.min(yIn + HW, p.ySh - 0.02); // замын захаас дээш бол ус далан дээгүүр халина (түвшинг зах хүртэл харуулна)
    let zA, zB; if (yW <= 0.6) { zA = p.zBo - 1.5 * yW; zB = p.zBi + 1.5 * yW; } else { zA = -10.15; zB = Math.min(p.zTb + 1.5 * (yW - 0.6), -5.05); }
    // хоолойн өмнөх усан сан шуудууны дагуу ухарна: L ≈ HW / S (хэвтээ усны гадаргуу налуу ёроолтой огтлолцоно)
    const Lb = yW / Math.max(r.SL, 0.003), xa = Math.max(X0 + 0.02, XC - Math.max(0.8, Lb * kx)), xb = Math.min(X1 - 0.02, XC + (D + 1.4) * SC / 2);
    pond.visible = HW > 0.01; pond.scale.set(xb - xa, (zB - zA) * SC, 1); pond.position.set((xa + xb) / 2, Ym(yW) + 0.003, Zm((zA + zB) / 2));
    const yT = Math.max(-0.2, yOut + Math.max(r.TW, 0.06)); outW.scale.set((D + 0.9) * SC, (9.3 - zOut) * SC, 1); outW.position.set(XC, Ym(yT) + 0.004, Zm((zOut + 9.3) / 2));
    lb.c.pos = [XC - 1.6, Ym(Math.max(yW, 0.6)) + 0.55, Zm(-8.6)]; setL(lb.c, `HW = ${nf(HW, 2)} м (${r.cv.ctl}ын удирдлага), D = ${nf(D, 2)} м${over ? " — далан дээгүүр халина!" : ""}`);
    lb.d.pos = [-0.8, Ym(0.6) + 0.25, Zm((p.zBi + p.zBo) / 2)]; lb.k.pos = [-5.4, Ym(p.ySw1) + 0.25, Zm(3.6)];
    lb.sc.pos = [-1.6, Ym(HE) + 0.75, Zm(0)]; setL(lb.sc, `Уртын дагуу 1:${Math.round(1 / kx * 10)}, хөндлөн 1:${Math.round(10 / SC)} (налуу ×${VXG})`);
  }
  function setChart() {
    const r = st.res, v = P().view;
    if (v === "spread") { X.chartCfg({ x: "Шугамын дагуух зай d, м", y: "Усны тархалтын өргөн T, м", type: "line", xr: [0, r.dmax], yr: [0, Math.max(2.5, Math.min(4, Math.max(...r.prof.map((q) => q[1])) * 1.1))], series: [{ n: "T(d)", c: "#2563eb" }],
      lines: [{ y: T_ALLOW, n: "T зөвшөөр. " + nf(T_ALLOW, 2) + " м", c: "#dc2626" }, ...r.inl.slice(0, 4).map((q, k) => ({ x: q.d, n: "№" + (k + 1), c: "#64748b" }))] }); X.plotSet(0, r.prof); }
    else if (v === "idf") { const Ps = [2, 5, 10, 25, 50, 100], cols = ["#93c5fd", "#60a5fa", "#2563eb", "#7c3aed", "#db2777", "#dc2626"];
      X.chartCfg({ x: "Борооны үргэлжлэх хугацаа t, мин (УБ — сургалтын IDF)", y: "Эрчим i, мм/ц", type: "line", xr: [5, 120], yr: [0, Math.ceil(idfI(5, 100) / 20) * 20], series: Ps.map((p, k) => ({ n: `P=${p}`, c: cols[k] })), lines: [{ x: Math.max(5, r.tcC), n: "t_c хоолой", c: "#16a34a" }] });
      Ps.forEach((p, k) => { const pts = []; for (let t = 5; t <= 120; t += 2.5) pts.push([t, +idfI(t, p).toFixed(1)]); X.plotSet(k, pts); }); }
    else { const pts1 = [], pts2 = [], qm = Math.max(r.Qc * 1.8, 0.5); for (let k = 1; k <= 40; k++) { const q = qm * k / 40, c = culvertHW(q, r.D, r.Lc, 0.01, r.TW); pts1.push([+q.toFixed(3), +c.HWi.toFixed(3)]); pts2.push([+q.toFixed(3), +c.HWo.toFixed(3)]); }
      X.chartCfg({ x: "Урсац Q, м³/с", y: "Толгой HW, м", type: "line", xr: [0, qm], yr: [0, Math.max(3, r.HWal * 1.4)], series: [{ n: "Оролтын удирдлага", c: "#2563eb" }, { n: "Гаралтын удирдлага", c: "#e11d48" }], lines: [{ y: r.HWal, n: "HW зөвшөөр.", c: "#dc2626" }, { x: r.Qc, n: "Q тооц.", c: "#16a34a" }] });
      X.plotSet(0, pts1); X.plotSet(1, pts2); }
  }
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, r = st.res, p = st.prof, cv = r.cv; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const z0 = -10.2, z1 = 9.3, yl = -0.8, yh = 3.2, x0 = 8, x1 = W - 8, y0 = 8, y1 = H - 36, PX = (z) => x0 + (z - z0) / (z1 - z0) * (x1 - x0), PY = (y) => y1 - (y - yl) / (yh - yl) * (y1 - y0);
    const D = r.D, zIn = p.zIn, zOut = p.zOut, yOut = -0.01 * (zOut - zIn), sx = (p.Sx * VXG);
    // далан
    c.fillStyle = "#5b4636"; c.beginPath(); c.moveTo(PX(z0), PY(yl)); [[z0, 0.6], [p.zDo, 0.6], [p.zBo, 0], [p.zBi, 0], [p.zTb, 0.6], [-5, p.ySh], [0, HE], [3.5, p.yLe], [3.5, p.ySw0], [5.15, p.ySw1], [p.zTf, -0.25], [z1, -0.25], [z1, yl]].forEach(([z, y]) => c.lineTo(PX(z), PY(y))); c.closePath(); c.fill();
    void sx;
    // хоолой
    c.fillStyle = "#0b1020"; c.beginPath(); c.moveTo(PX(zIn), PY(0)); c.lineTo(PX(zOut), PY(yOut)); c.lineTo(PX(zOut), PY(yOut + D)); c.lineTo(PX(zIn), PY(D)); c.closePath(); c.fill();
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 2; c.beginPath(); c.moveTo(PX(zIn), PY(0)); c.lineTo(PX(zOut), PY(yOut)); c.moveTo(PX(zIn), PY(D)); c.lineTo(PX(zOut), PY(yOut + D)); c.stroke();
    // ус
    const HW = cv.HW; c.fillStyle = "rgba(59,130,246,.75)"; c.fillRect(PX(z0), PY(HW), PX(zIn) - PX(z0), PY(0) - PY(HW));
    c.beginPath(); if (cv.ctl === "оролт") { const yd = Math.min(D, cv.dc * 0.75); c.moveTo(PX(zIn), PY(Math.min(HW, D))); c.lineTo(PX(zIn + 2), PY(yd)); c.lineTo(PX(zOut), PY(yOut + yd * 0.9)); }
    else { c.moveTo(PX(zIn), PY(Math.min(HW, D))); c.lineTo(PX(zOut), PY(yOut + Math.min(D, Math.max(cv.ho, cv.dc)))); }
    c.lineTo(PX(zOut), PY(yOut)); c.lineTo(PX(zIn), PY(0)); c.closePath(); c.fill();
    c.fillRect(PX(zOut), PY(yOut + r.TW), PX(z1) - PX(zOut), Math.max(1, PY(yOut) - PY(yOut + r.TW)));
    line(c, PX(z0), PY(r.HWal), PX(zIn), PY(r.HWal), 1.2, "#f87171", [4, 3]); txt(c, `HW зөвш. ${nf(r.HWal, 2)} м`, PX(zIn) + 4, PY(r.HWal) + (HW >= r.HWal ? 8 : -7), { f: F(9.5, 700), c: "#fca5a5", halo: "#0b1020", hw: 3 });
    line(c, PX(z0), PY(HW), PX(zIn), PY(HW), 1.2, "#93c5fd"); txt(c, `HW ${nf(HW, 2)} м`, PX(z0) + 2, clamp(PY(HW) + (HW >= r.HWal ? -7 : 8), 6, y1 - 6), { f: F(9.5, 700), c: "#eff6ff", halo: "#1e3a8a", hw: 3 });
    txt(c, `Q = ${nf(r.Qc, 2)} м³/с · HWоролт ${nf(cv.HWi, 2)} · HWгаралт ${nf(cv.HWo, 2)} м`, 8, H - 22, { f: F(10.5, 700), c: "#fde68a" });
    txt(c, `${cv.ctl === "оролт" ? "Оролтын" : "Гаралтын"} удирдлага · V = ${nf(cv.V, 2)} м/с · d_c = ${nf(cv.dc, 2)} м`, 8, H - 8, { f: F(10, 600), c: "#94a3b8" });
  }
  function refresh(all) { if (all) buildSection(); compute(); place(); setChart(); drawOv(); }
  function verdict() {
    const r = st.res, i1 = r.inl[0], ok1 = i1.T <= T_ALLOW, okC = r.cv.HW <= r.HWal;
    return `P = ${r.Pg} жил, Sx = ${nf(r.Sx * 100, 1)} %, S<sub>L</sub> = ${nf(r.SL * 100, 1)} %: i = <b>${nf(r.I, 0)} мм/ц</b>, нэгж уртын урсац q′ = CiW = ${nf(r.qp * 1000, 3)} л/с·м. №1 ус хүлээн авагчид (L = ${r.Lsp} м) Q = <b>${nf(i1.Q * 1000, 1)} л/с</b>, тархалт T = <b>${nf(i1.T, 2)} м</b> ${ok1 ? "≤" : "&gt;"} ${nf(T_ALLOW, 2)} м, үр ашиг E = <b>${nf(i1.E * 100, 0)} %</b> (дамжин гарах ${nf(i1.Qb * 1000, 1)} л/с). Зохиох алхам: эхний L₁ = Q<sub>зөвш</sub>/q′ = <b>${nf(r.L1, 0)} м</b>, дараагийн L = E·Q<sub>зөвш</sub>/q′ = <b>${nf(r.Ls, 0)} м</b>. ` +
      `Хоолой: F = ${nf(r.A, 2)} км², t<sub>c</sub> (Кирпич) = ${nf(r.tcC, 0)} мин, i = ${nf(r.Ic, 0)} мм/ц → Q = 0.278CiA = <b>${nf(r.Qc, 2)} м³/с</b> (P = ${r.Pc} жил). D = ${nf(r.D, 2)} м: HW<sub>оролт</sub> = ${nf(r.cv.HWi, 2)} м, HW<sub>гаралт</sub> = ${nf(r.cv.HWo, 2)} м → <b>${r.cv.ctl}ын удирдлага, HW = ${nf(r.cv.HW, 2)} м</b> ${okC ? "≤" : "&gt;"} зөвшөөрөгдөх ${nf(r.HWal, 2)} м${okC ? "" : " — <b>хоолойг томруулах</b>"}${r.cv.HW / r.D > 1.2 ? ` (HW/D = ${nf(r.cv.HW / r.D, 2)} &gt; 1.2)` : ""}.`;
  }
  const self = {
    title: "Замын ус зайлуулалт — УБ-ын борооны эрчим, рационал арга, шугамын урсгал (Иззард), ус хүлээн авагчийн алхам, хоолойн толгой (HDS-5)",
    goal: "Хашлагатай замын хөндлөн налуу Sx ба уртын налуу S<sub>L</sub>-ээс <b>шугам дахь усны тархалт T</b> (Иззардын томьёо) хэрхэн хамаарахыг тооцож, <b>ус хүлээн авагчийн үр ашиг E</b> ба <b>алхам L</b>-ийг (HEC-22) T ≤ T<sub>зөвш</sub> нөхцлөөр сонгох; ус цуглуулах талбайн урсацыг <b>рационал аргаар</b> (Q = CiA, УБ-ын IDF муруй) тодорхойлж, далангийн доорх <b>хоолойн (кульверт) диаметр</b>-ийг оролт ба гаралтын удирдлагын толгой HW-ээр (FHWA HDS-5) шалгах.",
    kit: ["Замын хэсгийн загвар: 2 × 3.5 м эгнээ, хашлага 15 см, явган зам 1.5 м, зах 1.5 м, далан 1:1.5", "Хажуугийн трапец шуудуу (b = 0.5 м, 1:1.5, n = 0.030)", "Ус хүлээн авагч: P-50×100 сараалж 0.6 × 0.6 м / хашлагын нүх 1.5 м / хосолмол", "Төмөр бетон хоолой D = 0.5–1.5 м, урт ≈ 17 м, налуу 1 %, толгой хана", "УБ-ын IDF (СНиП 2.04.03 хэлбэр: q₂₀ = 60 л/с·га, n = 0.67, m_r = 60, γ = 1.54 — сургалтын параметр)", "Борооны симуляц"],
    theory: `<p><b>Борооны эрчим:</b> q = q₂₀·20ⁿ·(1 + lgP/lg m<sub>r</sub>)<sup>γ</sup>/tⁿ [л/(с·га)], i [мм/ц] = 0.36q; t ≥ 5 мин. <i>Энд УБ-ын нөхцөлд ойролцоо <b>сургалтын</b> параметр (q₂₀ = 60, n = 0.67, m<sub>r</sub> = 60, γ = 1.54) хэрэглэв: 2 жилд 1 удаагийн 1 цагийн бороо ≈ 13 мм, 100 жилд ≈ 33 мм. Бодит төсөлд Монгол Улсын норм ба цаг уурын албаны (ЦУОШГ) хэмжилтээр тогтоосон IDF-ийг ашиглана.</i> <b>Рационал арга:</b> Q = 0.278·C·i·A (м³/с; i — мм/ц, A — км²), замын хучилтад C ≈ 0.9, хээрийн ус хураах талбайд C ≈ 0.3. Хуримтлагдах хугацаа: хавтгай урсгал t = 6.943(nL)<sup>0.6</sup>/(i<sup>0.4</sup>S<sup>0.3</sup>) + шугамын урсгалын хугацаа; голын сав: Кирпич t<sub>c</sub> = 0.0195L<sup>0.77</sup>S<sup>−0.385</sup>.</p>
<p><b>Шугамын урсгал (Иззард, HEC-22):</b> Q = (0.376/n)·S<sub>x</sub><sup>5/3</sup>·S<sub>L</sub><sup>1/2</sup>·T<sup>8/3</sup>, хашлагын дэргэдэх гүн d = T·S<sub>x</sub>, n = 0.016.</p>
<p><b>Сараалжны үр ашиг:</b> E = R<sub>f</sub>E<sub>o</sub> + R<sub>s</sub>(1 − E<sub>o</sub>), E<sub>o</sub> = 1 − (1 − W/T)<sup>2.67</sup>, R<sub>f</sub> = 1 − 0.295(V − V<sub>o</sub>), R<sub>s</sub> = 1/[1 + 0.0828V<sup>1.8</sup>/(S<sub>x</sub>L<sup>2.3</sup>)]. <b>Хашлагын нүх:</b> L<sub>T</sub> = 0.817Q<sup>0.42</sup>S<sub>L</sub><sup>0.3</sup>(1/(nS<sub>x</sub>))<sup>0.6</sup>, E = 1 − (1 − L/L<sub>T</sub>)<sup>1.8</sup>. Алхам: L₁ = Q<sub>зөвш</sub>/q′, L = E·Q<sub>зөвш</sub>/q′.</p>
<p><b>Хоолой (HDS-5):</b> оролтын удирдлага — живээгүй HW/D = H<sub>c</sub>/D + K(K<sub>u</sub>Q/AD<sup>0.5</sup>)<sup>M</sup> − 0.5S, живсэн HW/D = c(K<sub>u</sub>Q/AD<sup>0.5</sup>)² + Y − 0.5S (K = 0.0098, M = 2, c = 0.0398, Y = 0.67, K<sub>u</sub> = 1.811); гаралтын удирдлага — HW = H + h<sub>o</sub> − LS, H = [1 + k<sub>e</sub> + 2gn²L/R<sup>4/3</sup>]V²/2g, h<sub>o</sub> = max(TW, (d<sub>c</sub> + D)/2). Шийдвэрлэх нь их утга.</p>`,
    safety: "Шугамын усны тархалт эгнээний хагасаас (T &gt; 1.75 м) хэтэрвэл тээврийн хэрэгсэл усан дээр гулсах (аквапланинг), явган хүн рүү ус цацах эрсдэл үүснэ. Хоолойн өмнөх ус далангийн дээд хэсэг хүрвэл даланг угаах, нурах аюултай — HW-ийг замын захаас 0.5 м-ээс доош байлгана. Хоолой, шуудууг хаврын цас хайлалтаас өмнө мөс, хогноос цэвэрлэнэ (УБ-д хөлдөлт 2.8–3.2 м).",
    steps: ["Борооны давтагдал P, хөндлөн/уртын налууг сонгож i, q′-ийг унших", "Сонгосон алхмаар шугамын тархалт T(d)-г графикаас шалгах", "«Алхмыг тооцоолох» — T ≤ 1.75 м байх зохиох алхмыг тавих", "Ус хүлээн авагчийн төрлүүдийн үр ашгийг харьцуулах", "Ус хураах талбай ба давтагдлаас хоолойн тооцооны урсац Q-г тодорхойлох", "«Хоолойг сонгох» — HW ≤ зөвшөөрөгдөх байх хамгийн бага D, удирдлагын төрөл", "Үр дүнг бүртгэж дүгнэх"],
    params: [
      { k: "P", n: "Борооны давтагдал (шугам)", opts: [["2", "2 жил"], ["5", "5 жил"], ["10", "10 жил"], ["25", "25 жил"]], v: "5" },
      { k: "Sx", n: "Хөндлөн налуу Sx", u: "%", min: 1.5, max: 4, step: 0.5, v: 2.5 },
      { k: "SL", n: "Уртын налуу S_L", u: "%", min: 0.3, max: 6, step: 0.1, v: 1.5 },
      { k: "inl", n: "Ус хүлээн авагч", opts: [["grate", "Сараалж P-50×100, 0.6 × 0.6 м"], ["curb", "Хашлагын нүх 1.5 м"], ["combo", "Хосолмол (нүх + сараалж)"]], v: "grate" },
      { k: "L", n: "Ус хүлээн авагчийн алхам L", u: "м", min: 20, max: 300, step: 5, v: 70 },
      { k: "A", n: "Хоолойд ус хураах талбай F", u: "км²", min: 0.1, max: 2, step: 0.05, v: 0.4 },
      { k: "Pc", n: "Хоолойн тооцооны давтагдал", opts: [["25", "25 жил (4 %)"], ["50", "50 жил (2 %)"], ["100", "100 жил (1 %)"]], v: "50" },
      { k: "D", n: "Хоолойн диаметр D", opts: [["0.5", "0.50 м"], ["0.75", "0.75 м"], ["1", "1.00 м"], ["1.25", "1.25 м"], ["1.5", "1.50 м"]], v: "1" },
      { k: "TW", n: "Гаралтын усны гүн TW", u: "м", min: 0, max: 1.5, step: 0.1, v: 0.3 },
      { k: "view", n: "График", opts: [["spread", "Шугамын тархалт T(d)"], ["idf", "IDF муруй (УБ, сургалтын)"], ["culvert", "Хоолойн HW–Q муруй"]], v: "spread" },
      { k: "rain", n: "Бороо (хөдөлгөөнт)", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "spc", n: "Алхмыг тооцоолох", icon: "zap" }, { k: "pipe", n: "Хоолойг сонгох", icon: "check" }],
    chart: { x: "Шугамын дагуух зай d, м", y: "Усны тархалтын өргөн T, м", type: "line", series: [{ n: "T(d)", c: "#2563eb" }] },
    cols: ["P, жил", "Sx / S_L, %", "Төрөл", "L, м", "i, мм/ц", "Q₁, л/с", "T₁, м", "E₁, %", "L₁ / L тооц., м", "Q хоолой, м³/с", "D, м", "HW, м", "Удирдлага"],
    view: { pos: [2.6, 11.2, 14.0], target: [0.5, 0.15, 0.1] },
    reset() { refresh(true); X.result(""); },
    onParam(k) {
      if (k === "rain") return;
      if (k === "view") { setChart(); X.step(k === "view" && P().view === "idf" ? 4 : 1); return; }
      refresh(k === "Sx"); if (k === "P" || k === "Sx" || k === "SL") X.step(0); if (k === "L") X.step(1); if (k === "inl") X.step(3); if (k === "A" || k === "Pc") X.step(4); if (k === "D" || k === "TW") X.step(5);
    },
    onAction(k) {
      const r = st.res;
      if (k === "spc") { const v = clamp(Math.floor(r.Ls / 5) * 5, 20, 300); X.setParam("L", v); refresh(false); X.step(2);
        X.note(r.Ls < 20 ? `Тооцооны алхам ${nf(r.Ls, 0)} м < 20 м — уртын налуу эсвэл хөндлөн налууг нэмэх, илүү үр ашигтай ус хүлээн авагч сонгох шаардлагатай` : `Зохиох алхам L = ${v} м (эхний ус хүлээн авагч оройгоос ${nf(Math.min(r.L1, 999), 0)} м-т)`, r.Ls < 20); }
      else if (k === "pipe") { const Ds = [0.5, 0.75, 1, 1.25, 1.5]; let pick = null; for (const D of Ds) { const c = culvertHW(r.Qc, D, r.Lc, 0.01, r.TW); if (c.HW <= r.HWal) { pick = D; break; } }
        X.setParam("D", String(pick ?? 1.5)); refresh(false); X.step(5); if (!pick) X.note(`D = 1.5 м-т ч HW = ${nf(st.res.cv.HW, 2)} м > ${nf(r.HWal, 2)} м — хоёр хоолой эсвэл хайрцаг хоолой шаардлагатай`, true); else X.note(`Сонгосон D = ${pick} м: HW = ${nf(st.res.cv.HW, 2)} м (${st.res.cv.ctl}ын удирдлага)`); }
      else if (k === "rec") { const q = st.res, i1 = q.inl[0], names = { grate: "сараалж", curb: "хашл. нүх", combo: "хосолмол" };
        X.row([String(q.Pg), `${nf(q.Sx * 100, 1)} / ${nf(q.SL * 100, 1)}`, names[q.kind], String(q.Lsp), nf(q.I, 0), nf(i1.Q * 1000, 1), nf(i1.T, 2), nf(i1.E * 100, 0), `${nf(q.L1, 0)} / ${nf(q.Ls, 0)}`, nf(q.Qc, 2), nf(q.D, 2), nf(q.cv.HW, 2), q.cv.ctl]);
        X.result(verdict()); X.step(6); }
    },
    tick(dt) {
      st.t += dt; wtex.offset.x -= dt * 0.35 * Math.min(2.5, Math.max(0.3, Math.sqrt(st.res.SL * 100)));
      const on = !!P().rain, n = on ? Math.round(NR * clamp(st.res.I / 110, 0.15, 1)) : 0;
      if (n || st.nR) { for (let i = 0; i < NR; i++) { if (i >= n) { if (i < st.nR) instHide(rainIM, i); continue; } const k = i * 4; rp[k + 1] -= rp[k + 3] * dt; if (rp[k + 1] < 0.05) rp[k + 1] += 5.5; instPut(rainIM, i, rp[k], rp[k + 1], rp[k + 2], 0, 1, 1, 1); }
        rainIM.instanceMatrix.needsUpdate = true; st.nR = n; }
    },
    read() {
      const r = st.res, i1 = r.inl[0];
      return [["Борооны эрчим i (шугам)", nf(r.I, 0), "мм/ц"], ["q′ = C·i·W", nf(r.qp * 1000, 3), "л/с·м"], ["Q зөвшөөр. (T = 1.75 м)", nf(r.Qal * 1000, 1), "л/с"], ["№1-д Q / T / d", `${nf(i1.Q * 1000, 1)} / ${nf(i1.T, 2)} / ${nf(i1.T * r.Sx * 100, 1)}`, "л/с / м / см"],
        ["Үр ашиг E₁ / дамжих", `${nf(i1.E * 100, 0)} % / ${nf(i1.Qb * 1000, 1)} л/с`], ["Зохиох алхам L₁ / L", `${nf(r.L1, 0)} / ${nf(r.Ls, 0)}`, "м"], ["Хоолой: t_c / i / Q", `${nf(r.tcC, 0)} мин / ${nf(r.Ic, 0)} мм/ц / ${nf(r.Qc, 2)} м³/с`],
        ["HW оролт / гаралт", `${nf(r.cv.HWi, 2)} / ${nf(r.cv.HWo, 2)}`, "м"], ["HW / зөвшөөрөгдөх", `${nf(r.cv.HW, 2)} / ${nf(r.HWal, 2)} (${r.cv.ctl})`, "м"]];
    },
    snap: () => ({}),
    load() {},
    dispose() { TX.free(); for (const m of ext) m.geometry.dispose(); },
  };
  return self;
};

L.sim("rdes", (X, mode, sub) => (MODES[mode] || MODES.signal)(X, sub));
})();
