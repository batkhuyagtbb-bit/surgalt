/* surgalt.mn — сансар судлалын хөдөлгүүр «gax»: «Галактикийн судалгаа» салбарын сүүлийн 9 лаборатори (galaxies-10 … galaxies-18).
   Сансрын kit (lab-sim-spk.js → window.SGSpace) дээр: дотуур нь нисэж болох цэгэн загвар, бодит каталогийн өгөгдөл, одон орон судлаачийн хэмжих аргууд.
     m01 — мөргөлдөөн: Тоомрегийн хязгаарлагдмал N-биеийн загвар, түрлэгийн сүүл       m06 — галактик хоорондын орон зай: квазарын Лайман-α «ой»
     m02 — нэгдэл: Сүүн зам + Андромедагийн ирээдүй (динамик үрэлт)                    m07 — Андромеда: улаан аварга мөчрийн үзүүрээр (TRGB) зай
     m03 — оддын бөөгнөрөл: өнгө–гэрэлтэлтийн диаграмм, эргэлтийн цэгээр нас           m08 — орон нутгийн бүлэг: тэг хурдны гадаргаар бүлгийн масс
     m04 — бөмбөрцөг бөөгнөрөл: хурдны дисперсээр вириал масс                          m09 — харанхуй матери: таталцлын линз, Эйнштейний цагираг
     m05 — нээлттэй бөөгнөрөл (Гиад): нийлэх цэгийн аргаар зай
   Тоон өгөгдлийн эх сурвалж: Toomre & Toomre (1972); van der Marel нар (2012, 2019) M31-ийн хөдөлгөөн; Perryman нар (1998) Гиад; Baumgardt & Hilker (2018) бөмбөрцөг
   бөөгнөрөл; McConnachie нар (2005) M31-ийн TRGB зай; Karachentsev & Makarov (1996), Karachentsev нар (2009) орон нутгийн бүлэг; Broadhurst нар (2005) Abell 1689. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const KPC = C.PC * 1e3, MPC = C.PC * 1e6;
const KMS = 1.0227e-3;      // 1 км/с = 1.0227×10⁻³ кпк/сая жил (= 1.0227 пк/сая жил)
const GK = 4.30091e-6;      // G, кпк·(км/с)²/M☉
const GM = GK * KMS * KMS;  // G, кпк³/(M☉·сая жил²)
const CKM = 299792.458;     // гэрлийн хурд, км/с
const nz = (a, b = 0) => { const s = Math.sin(a * 12.9898 + b * 78.233 + 0.37) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };   // тодорхой «багажийн шуугиан» −1…1
const SPD = (list, unit) => list.map((v) => [v, v === 0 ? "Зогсоох" : v + " " + unit]);
const rdir = (rnd, o) => { const a = rnd() * TAU, c = rnd() * 2 - 1, s = Math.sqrt(1 - c * c); o[0] = s * Math.cos(a); o[1] = c; o[2] = s * Math.sin(a); return o; };
const lin = (pts) => { const n = pts.length; if (n < 2) return null; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; } const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-12) return null; const a = (n * sxy - sx * sy) / d; return { a, b: (sy - a * sx) / n }; };
const free = (o) => { if (!o) return; o.removeFromParent?.(); o.traverse?.((m) => { if (m.isPoints || m.isLine) m.geometry?.dispose?.(); m.material?.dispose?.(); }); };
const eqv = (ra, dec, d = 1) => { const p = SP.eq2three(ra * D2R, dec * D2R); return [p[0] * d, p[1] * d, p[2] * d]; };   // RA°, Dec°, зай → үзэгдлийн координат
const three2eq = (x, y, z) => { const ce = Math.cos(C.OBL), se = Math.sin(C.OBL), ye = -z, ze = y, yq = ye * ce - ze * se, zq = ye * se + ze * ce, r = Math.hypot(x, yq, zq) || 1; return [((Math.atan2(yq, x) * R2D) + 360) % 360, Math.asin(clamp(zq / r, -1, 1)) * R2D]; };
// cloud(S, n, seed, f(o, rnd, i) → o = [x, y, z, r, g, b, хэмжээ], opts) — өөрийн тархалттай гэрэлт цэгүүд (S.points)
function cloud(S, n, seed, f, po) {
  const rnd = SP.rng(seed), pos = new Float32Array(n * 3), pc = new Float32Array(n * 3), sz = new Float32Array(n), o = [0, 0, 0, 1, 1, 1, 1];
  for (let i = 0; i < n; i++) { f(o, rnd, i); pos[i * 3] = o[0]; pos[i * 3 + 1] = o[1]; pos[i * 3 + 2] = o[2]; pc[i * 3] = o[3]; pc[i * 3 + 1] = o[4]; pc[i * 3 + 2] = o[5]; sz[i] = o[6]; }
  return S.points(pos, pc, sz, po || {});
}
// хөдөлдөг цэгүүд: kit-ийн S.points нь (r, θ, y) туйлын координатаар хадгалдаг тул кадр бүр aPol-ийг шинэчилнэ
function dyn(S, n, po) {
  const P = S.points(new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n), po || {}), g = P.points.geometry, aP = g.attributes.aPol, aC = g.attributes.color, aS = g.attributes.aSize, a = aP.array;
  return { P, n, col: aC.array, sz: aS.array, set(i, x, y, z) { a[i * 3] = Math.hypot(x, z); a[i * 3 + 1] = Math.atan2(-z, x); a[i * 3 + 2] = y; }, commit(all) { aP.needsUpdate = true; if (all) aC.needsUpdate = aS.needsUpdate = true; S.V.wake(); } };
}
// алсын галактикуудын дэвсгэр (галактик хоорондын орон зайд одот тэнгэр байхгүй)
function deepSky(S, R, n, seed) {
  const d = [0, 0, 0]; S.V.scene.background = new S.T.Color(0x000000);   // sky: false үед канвас тунгалаг үлддэг (kit) → хар дэвсгэр
  return cloud(S, S.lo ? Math.round(n / 3) : n, seed, (o, rnd) => { rdir(rnd, d); const k = 0.12 + Math.pow(rnd(), 5) * 1.1, w = rnd() < 0.6; o[0] = d[0] * R; o[1] = d[1] * R; o[2] = d[2] * R; o[3] = k; o[4] = k * (w ? 0.82 : 0.9); o[5] = k * (w ? 0.6 : 1.15); o[6] = R * (0.0016 + Math.pow(rnd(), 6) * 0.005); }, { gain: 0.7, clamp: [1, 4.5], floor: 0.5 });
}
// жижиг, бодит хэмжээтэй «зангуу» биет: шошго, дарж сонгох, нислэгийн хурдны тулгуур (ойртоход гялбаа цэг хэвээр)
function anchor(S, k, n, pos, ext, color, prio) { const b = S.body({ k, n, r: ext * 2e-5, pos, proc: "flat", flat: true, color: color || "#ffe6b8", prio: prio || 0 }); b.rExt = ext; return b; }
const dim = (b, s, k, ext) => { const u = b.glint?.material?.uniforms; if (u) { u.uS.value *= s; u.uK.value = k; } if (ext) b.rExt = ext; return b; };   // одны гялбааг жижигрүүлэх (галактикийн масштабт хэт том)
const camPos = (S, out) => out.copy(S.V.camera.position).sub(S.root.position);   // камерын орчлонгийн координат
const setLine = (ln, i, x, y, z) => { ln.geometry.attributes.position.setXYZ(i, x, y, z); ln.geometry.attributes.position.needsUpdate = true; };

const MODES = {};

/* ======================= Хоёр галактикийн учрал: хязгаарлагдмал N-биеийн загвар (m01, m02) =======================
   Toomre & Toomre (1972)-ийн арга: галактик бүр — зөөлрүүлсэн таталцлын төв (Хернквистийн хүрээ + Пламмерын цөм), дискний одод — массгүй сорил бөөмс.
   Одод хоёр төвийн таталцлыг мэдэрнэ, харин өөр хоорондоо үйлчлэхгүй. Leapfrog (KDK) интеграл. Нэгж: кпк, сая жил, M☉. */
function Enc(S, n, po) {
  const N = 2 * n, px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), vz = new Float32Array(N), ax = new Float32Array(N), ay = new Float32Array(N), az = new Float32Array(N);
  const mk = () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ax: 0, ay: 0, az: 0, M: 1, Mh: 1, Mb: 0, ah: 1, ab: 1, R: 1 });
  const H = [mk(), mk()], D = dyn(S, N, po), hist = new Uint16Array(200);
  const E = { H, n, N, D, a01: 20, fr: null, t: 0, px, py, pz };
  const fH = (h, r) => GM * (h.Mh / ((r + h.ah) * (r + h.ah) * r) + h.Mb / Math.pow(r * r + h.ab * h.ab, 1.5));   // хурдатгал = −f·d
  E.vc = (h, r) => Math.sqrt(r * r * fH(h, r));   // тойрог хурд, кпк/сая жил
  function accel() {
    const A = H[0], B = H[1], dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, r = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-6, f = GM / ((r + E.a01) * (r + E.a01) * r), Mt = A.M + B.M;
    A.ax = f * B.M * dx; A.ay = f * B.M * dy; A.az = f * B.M * dz; B.ax = -f * A.M * dx; B.ay = -f * A.M * dy; B.az = -f * A.M * dz;
    if (E.fr) {   // динамик үрэлт (Чандрасекар): хүрээнүүд давхцах үед тойрог замын энерги оддын замбараагүй хөдөлгөөнд шилжинэ
      const q = r / E.fr.r0, k = E.fr.eta / Math.pow(1 + q * q, E.fr.p), ux = B.vx - A.vx, uy = B.vy - A.vy, uz = B.vz - A.vz, ka = k * B.M / Mt, kb = k * A.M / Mt;
      A.ax += ka * ux; A.ay += ka * uy; A.az += ka * uz; B.ax -= kb * ux; B.ay -= kb * uy; B.az -= kb * uz;
    }
    for (let i = 0; i < N; i++) {
      const x = px[i], y = py[i], z = pz[i], ax1 = x - A.x, ay1 = y - A.y, az1 = z - A.z, bx1 = x - B.x, by1 = y - B.y, bz1 = z - B.z;
      const f1 = fH(A, Math.sqrt(ax1 * ax1 + ay1 * ay1 + az1 * az1) + 0.05), f2 = fH(B, Math.sqrt(bx1 * bx1 + by1 * by1 + bz1 * bz1) + 0.05);
      ax[i] = -(f1 * ax1 + f2 * bx1); ay[i] = -(f1 * ay1 + f2 * by1); az[i] = -(f1 * az1 + f2 * bz1);
    }
  }
  E.step = (dt) => {
    const h = dt / 2;
    for (const o of H) { o.vx += o.ax * h; o.vy += o.ay * h; o.vz += o.az * h; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; }
    for (let i = 0; i < N; i++) { vx[i] += ax[i] * h; vy[i] += ay[i] * h; vz[i] += az[i] * h; px[i] += vx[i] * dt; py[i] += vy[i] * dt; pz[i] += vz[i] * dt; }
    accel();
    for (const o of H) { o.vx += o.ax * h; o.vy += o.ay * h; o.vz += o.az * h; }
    for (let i = 0; i < N; i++) { vx[i] += ax[i] * h; vy[i] += ay[i] * h; vz[i] += az[i] * h; }
    E.t += dt;
  };
  // c: {hosts: [{M, Mb, ah, ab, R, spin: [x,y,z], pos, vel, c0, c1}], a01, fr: {eta, r0, p} | null, seed}
  E.init = (c) => {
    const rnd = SP.rng(c.seed || 5); E.a01 = c.a01; E.fr = c.fr || null; E.t = 0;
    for (let h = 0; h < 2; h++) {
      const q = c.hosts[h], o = H[h]; o.M = q.M; o.Mb = q.Mb; o.Mh = q.M - q.Mb; o.ah = q.ah; o.ab = q.ab; o.R = q.R; o.x = q.pos[0]; o.y = q.pos[1]; o.z = q.pos[2]; o.vx = q.vel[0]; o.vy = q.vel[1]; o.vz = q.vel[2];
      const sl = Math.hypot(q.spin[0], q.spin[1], q.spin[2]) || 1, nx = q.spin[0] / sl, ny = q.spin[1] / sl, nzz = q.spin[2] / sl;
      let e1x = -nzz, e1y = 0, e1z = nx;   // e1 = n × Y (доор хэвийн болгоно)
      if (Math.hypot(e1x, e1y, e1z) < 1e-3) { e1x = 1; e1y = 0; e1z = 0; }
      const el = Math.hypot(e1x, e1y, e1z); e1x /= el; e1y /= el; e1z /= el;
      const e2x = ny * e1z - nzz * e1y, e2y = nzz * e1x - nx * e1z, e2z = nx * e1y - ny * e1x;   // e2 = n × e1 → (e1, e2, n) баруун гарын систем
      for (let j = 0; j < n; j++) {
        const i = h * n + j, r = clamp(-Math.log(1 - rnd() * 0.97) * q.R / 2.6, q.R * 0.1, q.R), arm = rnd() < 0.6;
        const th = arm ? Math.floor(rnd() * 2) * Math.PI + 2.6 * Math.log(1 + r / (0.15 * q.R)) + SP.gauss(rnd) * 0.3 : rnd() * TAU, zz = SP.gauss(rnd) * 0.02 * q.R, c1 = Math.cos(th), s1 = Math.sin(th), v = E.vc(o, r);
        px[i] = o.x + r * (c1 * e1x + s1 * e2x) + zz * nx; py[i] = o.y + r * (c1 * e1y + s1 * e2y) + zz * ny; pz[i] = o.z + r * (c1 * e1z + s1 * e2z) + zz * nzz;
        vx[i] = o.vx + v * (-s1 * e1x + c1 * e2x); vy[i] = o.vy + v * (-s1 * e1y + c1 * e2y); vz[i] = o.vz + v * (-s1 * e1z + c1 * e2z);
        const f = r / q.R, k = (arm ? 1 : 0.6) * (0.6 + 0.6 * rnd()); D.col[i * 3] = lerp(q.c0[0], q.c1[0], f) * k; D.col[i * 3 + 1] = lerp(q.c0[1], q.c1[1], f) * k; D.col[i * 3 + 2] = lerp(q.c0[2], q.c1[2], f) * k;
        D.sz[i] = q.R * 0.02 * (0.6 + Math.pow(rnd(), 3) * 2.2);
      }
    }
    accel(); E.draw(true);
  };
  E.draw = (all) => { for (let i = 0; i < N; i++) D.set(i, px[i], py[i], pz[i]); D.commit(all); };
  E.sep = () => Math.hypot(H[1].x - H[0].x, H[1].y - H[0].y, H[1].z - H[0].z);
  E.vrad = () => { const A = H[0], B = H[1], dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z; return (dx * (B.vx - A.vx) + dy * (B.vy - A.vy) + dz * (B.vz - A.vz)) / (Math.hypot(dx, dy, dz) + 1e-9) / KMS; };   // км/с
  E.vrel = () => Math.hypot(H[1].vx - H[0].vx, H[1].vy - H[0].vy, H[1].vz - H[0].vz) / KMS;
  // h галактикийн оддын төлөв: tail — өөрийн төвөөс хамгийн хол 1%-ийн зай, strip — 1.6R-ээс цааш гарсан хувь, capt — нөгөө галактикт ойр болсон хувь
  E.stats = (h, out) => {
    const o = H[h], q = H[1 - h]; hist.fill(0); let strip = 0, capt = 0;
    for (let j = 0; j < n; j++) { const i = h * n + j, d1 = Math.hypot(px[i] - o.x, py[i] - o.y, pz[i] - o.z), d2 = Math.hypot(px[i] - q.x, py[i] - q.y, pz[i] - q.z); if (d1 > 1.6 * o.R) strip++; if (d2 < d1) capt++; hist[Math.min(199, (d1 / 2.5) | 0)]++; }
    let c = 0, k = 199; const lim = Math.max(1, Math.round(n * 0.01)); for (; k > 0; k--) { c += hist[k]; if (c >= lim) break; }
    out.tail = hist[k] && c >= lim ? ((k + 1) - (lim - (c - hist[k])) / hist[k]) * 2.5 : (k + 0.5) * 2.5; out.strip = strip / n; out.capt = capt / n; return out;
  };
  return E;
}
const WARM = [1, 0.8, 0.55], BLUE = [0.62, 0.76, 1], GOLD = [1, 0.7, 0.36], ROSE = [1, 0.5, 0.52];

/* ======================= m01 — Галактикийн мөргөлдөөн: түрлэгийн сүүл ба гүүр ======================= */
MODES.m01 = { title: "Галактикийн мөргөлдөөн", scene: { unit: KPC, sky: false, sun: false, nearMax: 0.05, far: 30000, clock: { show: true, rate: 0 }, bloom: 0.9 }, make(S, X) {
  const n = S.lo ? 2600 : 7000, E = Enc(S, n, { gain: S.lo ? 1.1 : 0.8, clamp: [1.3, 7], floor: 0.8 });
  deepSky(S, 6000, 1600, 61);
  const bA = anchor(S, "ga", "Галактик A", [0, 0, 0], 15, "#bcd0ff", 5), bB = anchor(S, "gb", "Галактик B", [0, 0, 0], 15, "#ffd9a0", 4);
  const gA = S.glow([0, 0, 0], { size: 9, color: "#ffe2b0", k: 0.7, fall: 4 }), gB = S.glow([0, 0, 0], { size: 9, color: "#ffc890", k: 0.7, fall: 4 });
  const trA = S.line(new Array(400).fill([0, 0, 0]), { color: "#7dd3fc", opacity: 0.45 }), trB = S.line(new Array(400).fill([0, 0, 0]), { color: "#fbbf24", opacity: 0.45 }); trA.frustumCulled = trB.frustumCulled = false;
  const sA = { tail: 0, strip: 0, capt: 0 }, sB = { tail: 0, strip: 0, capt: 0 }, TEND = 1800;
  let done = false, minSep = 1e9, tPeri = 0, lastPlot = -1e9, wLast = 0, nTr = 0, runs = [];
  const SPIN = { pro: [0, 1, 0], retro: [0, -1, 0], perp: [1, 0, 0.05] }, SPN = { pro: "шууд", retro: "эсрэг", perp: "перпендикуляр" };
  function start() {
    const q = +X.p.q || 1, M0 = 4e11, M1 = M0 * q, Mt = M0 + M1, a01 = 18 * (1 + Math.sqrt(q)) / 2, r0 = 110, rp = +X.p.peri || 20;
    // зөөлрүүлсэн потенциал дахь параболлог (тэг энергитэй) тойрог зам: v² = 2GM/(r + a); өнцгийн момент h = rp·v(rp)
    const v = Math.sqrt(2 * GM * Mt / (r0 + a01)), vp = Math.sqrt(2 * GM * Mt / (rp + a01)), vt = Math.min(v * 0.98, rp * vp / r0), vr = -Math.sqrt(v * v - vt * vt), fa = M1 / Mt, fb = M0 / Mt;
    E.init({ seed: 7, a01, fr: null, hosts: [
      { M: M0, Mb: 5e10, ah: 18, ab: 1.5, R: 15, spin: SPIN[X.p.spin] || SPIN.pro, pos: [-fa * r0, 0, 0], vel: [-fa * vr, 0, fa * vt], c0: WARM, c1: BLUE },
      { M: M1, Mb: 5e10 * q, ah: 18 * Math.sqrt(q), ab: 1.5 * Math.cbrt(q), R: 15 * Math.pow(q, 0.4), spin: [0.5, 0.866, 0], pos: [fb * r0, 0, 0], vel: [fb * vr, 0, -fb * vt], c0: GOLD, c1: ROSE }] });
    done = false; minSep = 1e9; tPeri = 0; lastPlot = -1e9; nTr = 0; bB.rExt = E.H[1].R; gB.scale.setScalar(Math.pow(q, 0.4)); X.plotClear(); E.stats(0, sA); E.stats(1, sB); sync(true);
  }
  function sync(force) {
    const A = E.H[0], B = E.H[1]; bA.pos.set(A.x, A.y, A.z); bB.pos.set(B.x, B.y, B.z); gA.position.copy(bA.pos); gB.position.copy(bB.pos);
    trA.geometry.setDrawRange(0, nTr); trB.geometry.setDrawRange(0, nTr); trA.visible = trB.visible = !!X.p.trail;
    if (!X.p.follow || S.nav.mode === "fly" || S.nav.go || (S.nav.moved && !force)) return;
    const w = clamp(E.sep() * 1.15 + 70, 120, 600); if (force || Math.abs(w - wLast) > wLast * 0.04) { wLast = w; S.frame({ center: [(A.x + B.x) / 2, 0, (A.z + B.z) / 2], w, h: w * 0.5, dir: [0.15, 0.8, 0.62] }, 0); }
  }
  function track() {
    const d = E.sep(); if (d < minSep) { minSep = d; tPeri = E.t; }
    if (E.t - lastPlot >= 20) { lastPlot = E.t; E.stats(0, sA); E.stats(1, sB); X.plot(0, Math.round(E.t), sA.tail); X.plot(1, Math.round(E.t), sB.tail);
      if (nTr < 400) { const A = E.H[0], B = E.H[1]; setLine(trA, nTr, A.x, A.y, A.z); setLine(trB, nTr, B.x, B.y, B.z); nTr++; }
      if (E.t > tPeri + 150 && minSep < 200) X.step(1); }
    if (E.t >= TEND && !done) { done = true; X.note("Загварчлал дууслаа (1.8 тэрбум жил). «Дахин эхлүүлэх» дарж өөр нөхцөлөөр туршаарай."); }
  }
  S.clock.text = () => fmt.num(Math.round(E.t), 4) + " сая жил";
  return {
    goal: "Хоёр спираль галактик ойрхон өнгөрөхөд <b>түрлэгийн хүч</b> дискнээс нь оддыг сугалж урт <b>сүүл</b>, хоорондын <b>гүүр</b> үүсгэдэг («Антенн», «Хулгана» галактикууд). Тоомре ах дүүсийн 1972 оны загварыг давтаж, сүүлний урт нь <b>дискний эргэлтийн чиглэл</b>, хамтрагчийн масс, хамгийн ойртох зайнаас хэрхэн хамаарахыг хэмжинэ.",
    kit: ["Хоёр дискэн галактик (галактик бүрт " + fmt.num(n) + " сорил од)", "Харанхуй материйн хүрээтэй таталцлын загвар (4×10¹¹ M☉)", "Leapfrog интегратор (алхам ≤ 2.5 сая жил)", "Сүүлний уртын хэмжигч, тасарсан оддын тоологч", "Төвүүдийн замын мөр"],
    theory: "<b>Түрлэгийн хүч</b> — таталцлын зөрүү: хамтрагчид ойр талын одод хол талынхаас хүчтэй татагдана, F<sub>түрлэг</sub> ≈ 2GMm·r / d³.<br><b>Резонанс:</b> диск тойрог замын чиглэлд эргэж байвал (шууд учрал) од хамтрагчтай хамт «дагаж» эргэн удаан хугацаанд нэг чиглэлд татагдана → урт сүүл. Эсрэг эргэлттэй бол таталт хурдан чиглэлээ сольж дундажлагдана → диск бараг хэвээр.<br>Параболлог тойрог зам: v² = 2G(M₁ + M₂) / r. Галактикийн хэмжээ (30 кпк) нь хоорондын зайтай ойролцоо тул галактикууд оддоос ялгаатай нь <b>байнга мөргөлддөг</b>; харин одод хоорондоо мөргөлдөхгүй (од хоорондын зай диаметрээсээ 10⁷ дахин их).<br>Сүүл дэх оддын хурд ≈ 200–300 км/с тул 100 кпк урт сүүл ≈ 0.5 тэрбум жилд үүснэ.",
    safety: "Хязгаарлагдмал N-биеийн загвар: одод хоёр галактикийн төвийн таталцлыг мэдрэх боловч бие биенээ татахгүй, динамик үрэлтгүй тул галактикууд нэгдэхгүй, өнгөрөөд холдоно (нэгдлийг дараагийн лабораторид үзнэ). Хий, од үүсэлт загварт ороогүй. Хүрээг Хернквистийн, цөмийг Пламмерын потенциалаар авсан.",
    steps: ["Анхны нөхцөлөөр (шууд эргэлт, 1 : 1) учралыг ажиглаж, хамгийн ойртсоны дараа сүүл хэрхэн сунахыг хар.", "Хамгийн ойртсоноос ≈ 500 сая жилийн дараа «Хэмжилт бүртгэх» дар.", "Дискний эргэлтийг «Эсрэг» болгож давтан, ижил хугацаанд хэмж: сүүл үүсэв үү?", "Хамтрагчийн массыг 1 : 3, 1 : 10 болгож сүүлний урт хэрхэн өөрчлөгдөхийг хэмж.", "Хамгийн ойртох зайг 10 ба 60 кпк болгож харьцуул.", "«Нисэх» горимоор сүүлний дагуу нисэж, гүүрээр нөгөө галактикт шилжсэн оддыг ол."],
    params: [
      { k: "spin", n: "A галактикийн дискний эргэлт", opts: [["pro", "Шууд (тойрог замын чиглэлд)"], ["retro", "Эсрэг чиглэлд"], ["perp", "Перпендикуляр (90°)"]], v: "pro" },
      { k: "q", n: "Хамтрагчийн масс (B : A)", opts: [[1, "1 : 1"], [0.3, "1 : 3"], [0.1, "1 : 10"]], v: 1 },
      { k: "peri", n: "Хамгийн ойртох зай", u: "кпк", min: 10, max: 60, step: 5, v: 20 },
      { k: "speed", n: "Цагийн хурд", opts: SPD([100, 30, 300, 0], "сая жил/с"), v: 100 },
      { k: "follow", n: "Камер галактикуудыг дагах", bool: true, v: true }, { k: "trail", n: "Төвүүдийн замын мөр", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", pri: true, icon: "plus" }, { k: "start", n: "Дахин эхлүүлэх", icon: "play" }, { k: "go", n: "A галактик руу очих", icon: "eye" }],
    chart: { x: "Хугацаа, сая жил", y: "Сүүлний урт, кпк", type: "line", series: [{ n: "A галактик", c: "#2563eb" }, { n: "B галактик", c: "#f59e0b" }] },
    cols: ["t, сая жил", "A-ийн эргэлт", "B : A", "Ойртсон зай, кпк", "Сүүл A, кпк", "Сүүл B, кпк", "A-аас тасарсан, %"],
    reset() { runs = []; start(); S.card(null); },
    onParam(k) { if (k === "spin" || k === "q" || k === "peri") start(); else if (k === "follow" || k === "trail") sync(true); },
    onAction(k) {
      if (k === "start") { start(); return; } if (k === "go") { X.setParam("follow", false); S.goto(bA, { sec: 2 }); return; }
      E.stats(0, sA); E.stats(1, sB); const q = +X.p.q;
      X.row([Math.round(E.t), SPN[X.p.spin] || "шууд", q === 1 ? "1 : 1" : q === 0.3 ? "1 : 3" : "1 : 10", +minSep.toFixed(1), +sA.tail.toFixed(0), +sB.tail.toFixed(0), +(sA.strip * 100).toFixed(1)]);
      runs.push({ spin: X.p.spin, tail: sA.tail, strip: sA.strip, t: E.t }); X.step(1);
      const pro = runs.filter((r) => r.spin === "pro").reduce((a, r) => Math.max(a, r.tail), 0), ret = runs.filter((r) => r.spin === "retro").reduce((a, r) => Math.max(a, r.tail), 0);
      if (ret) X.step(2); if (q !== 1) X.step(3);
      const rat = pro / Math.max(ret, 1);
      if (pro && ret && rat < 1.15) X.result(rat > 0.87 ? "Шууд (" + fmt.num(pro, 3) + " кпк) ба эсрэг (" + fmt.num(ret, 3) + " кпк) эргэлттэй дискний сүүл одоогоор <b>бараг ижил</b> — хэмжилт хамгийн ойртолтоос өмнө эсвэл дөнгөж дараа хийгдсэн байж магадгүй (сүүл хараахан сунаагүй). Хоёр туршилтыг хамгийн ойртсоноос ≈ 500 сая жилийн дараа, ижил хугацаанд хэмжиж дахин харьцуулаарай."
        : "Эсрэг эргэлттэй дискний сүүл (" + fmt.num(ret, 3) + " кпк) шууд эргэлттэйнхээс (" + fmt.num(pro, 3) + " кпк) урт гарлаа — хоёр хэмжилт өөр хугацаа эсвэл өөр масс, зайтай хийгдсэн байх. Масс, ойртох зайг ижил байлгаж, хамгийн ойртсоноос ≈ 500 сая жилийн дараа хоёуланг нь хэмжээрэй.");
      else if (pro && ret) X.result("<b>Эргэлтийн чиглэл шийднэ:</b> шууд эргэлттэй дискний сүүл " + fmt.num(pro, 3) + " кпк хүрсэн бол эсрэг эргэлттэйд ердөө " + fmt.num(ret, 3) + " кпк (" + fmt.num(rat, 2) + " дахин богино). Шууд учралд од хамтрагчтай резонанст орж нэг чиглэлд удаан татагддаг тул диск задарч сүүл, гүүр үүснэ. Тэнгэрт харагдах «Антенн» (NGC 4038/39), «Хулгана» (NGC 4676) галактикуудын урт сүүл нь тэдгээр шууд эргэлттэй учирсныг гэрчилнэ.");
      else if (runs.length >= 1) X.result("<b>t = " + fmt.num(Math.round(E.t), 4) + " сая жил:</b> A галактикийн сүүл " + fmt.num(sA.tail, 3) + " кпк, оддын " + fmt.num(sA.strip * 100, 2) + "% нь дискнээс тасарч, " + fmt.num(sA.capt * 100, 2) + "% нь B галактикт ойртсон. Одоо дискний эргэлтийг «Эсрэг» болгож ижил хугацаанд хэмжээд харьцуулаарай.");
    },
    tick(dt) { const r = +X.p.speed; if (!r || done) return; let rem = Math.min(dt, 0.1) * r, k = 0; while (rem > 1e-6 && k++ < 48) { const h = Math.min(rem, 2.5); E.step(h); rem -= h; track(); } E.draw(); sync(); },
    read() { return [["Хугацаа", fmt.num(Math.round(E.t), 4), "сая жил"], ["Төвүүдийн зай", fmt.num(E.sep(), 3), "кпк"], ["Харьцангуй хурд", fmt.num(E.vrel(), 3), "км/с"], ["Хамгийн ойртсон", minSep < 1e8 ? fmt.num(minSep, 3) + " кпк (t = " + Math.round(tPeri) + ")" : "—"], ["Сүүлний урт A / B", fmt.num(sA.tail, 3) + " / " + fmt.num(sB.tail, 3), "кпк"], ["A-аас тасарсан", fmt.num(sA.strip * 100, 2), "%"]]; },
    busy: () => false,
    snap: () => ({ t: Math.round(E.t) }), load(s) { if (Number.isFinite(s.t) && s.t > E.t + 30 && s.t <= TEND) { let k = 0; while (E.t < s.t && k++ < 800) { E.step(2.5); track(); } E.draw(); sync(); } },
  };
} };

/* ======================= m02 — Галактикийн нэгдэл: Сүүн зам + Андромеда ======================= */
// van der Marel нар (2012): d = 770 кпк, v_рад = −109 км/с, v_танг = 17 км/с → анхны перицентр ≈ 3.9 тэрбум жил, нэгдэл ≈ 5.9 тэрбум жил;
// van der Marel нар (2019, Gaia DR2): v_танг = 57 км/с → анхны перицентр ≈ 4.5 тэрбум жил, хажуугаар (≈ 130 кпк) өнгөрнө. Үрэлтийн коэффициентийг эдгээрт тааруулсан.
const FR2 = { eta: 0.0015, r0: 120, p: 2 };
MODES.m02 = { title: "Галактикийн нэгдэл", scene: { unit: KPC, sky: false, sun: false, nearMax: 0.05, far: 60000, clock: { show: true, rate: 0 }, bloom: 0.9 }, make(S, X) {
  const T = S.T, n = S.lo ? 2600 : 7000, E = Enc(S, n, { gain: S.lo ? 1.1 : 0.8, clamp: [1.3, 7], floor: 0.8 });
  deepSky(S, 12000, 1600, 62);
  const bM = anchor(S, "mw", "Сүүн зам", [0, 0, 0], 16, "#bcd0ff", 5), bA = anchor(S, "m31", "Андромеда (M31)", [0, 0, 0], 22, "#ffd9a0", 6);
  const gM = S.glow([0, 0, 0], { size: 10, color: "#ffe2b0", k: 0.7, fall: 4 }), gA = S.glow([0, 0, 0], { size: 14, color: "#ffc890", k: 0.7, fall: 4 });
  const sun = dim(S.star({ k: "sun", n: "Нар", r: 2.3e-11, pos: [0, 0, 0], temp: 5772, light: false, corona: false, prio: 3 }), 0.4, 1.6, 0.5);
  const TEND = 10000, peri = [];
  let iSun = 0, done = false, tMerge = 0, tClose = -1, lastPlot = -1e9, wLast = 0, dPrev = 0, dPrev2 = 0, minSep = 1e9;
  function start() {
    const Mt = clamp(+X.p.mass || 3.2, 1, 8) * 1e12, M0 = Mt * 0.47, M1 = Mt * 0.53, r0 = 770, vr = -110 * KMS, vt = (+X.p.vt || 0) * KMS, sc = Math.sqrt(Mt / 3.2e12);
    E.init({ seed: 9, a01: 35 * sc, fr: FR2, hosts: [
      { M: M0, Mb: 6e10, ah: 35 * sc, ab: 2.5, R: 16, spin: [0.35, 0.87, 0.35], pos: [-0.53 * r0, 0, 0], vel: [-0.53 * vr, 0, 0.53 * vt], c0: WARM, c1: BLUE },
      { M: M1, Mb: 9e10, ah: 35 * sc, ab: 3, R: 22, spin: [0.6, 0.22, -0.77], pos: [0.47 * r0, 0, 0], vel: [0.47 * vr, 0, -0.47 * vt], c0: GOLD, c1: ROSE }] });
    // Нар: төвөөс 8.2 кпк-т орших дискний од
    iSun = 0; let best = 1e9; for (let i = 0; i < n; i++) { const d = Math.abs(Math.hypot(E.px[i] - E.H[0].x, E.py[i] - E.H[0].y, E.pz[i] - E.H[0].z) - 8.2); if (d < best) { best = d; iSun = i; } }
    done = false; tMerge = 0; tClose = -1; lastPlot = -1e9; peri.length = 0; minSep = 1e9; dPrev = dPrev2 = E.sep(); X.plotClear(); sync(true);
  }
  const v1 = new T.Vector3();
  function sync(force) {
    const A = E.H[0], B = E.H[1]; bM.pos.set(A.x, A.y, A.z); bA.pos.set(B.x, B.y, B.z); gM.position.copy(bM.pos); gA.position.copy(bA.pos); sun.pos.set(E.px[iSun], E.py[iSun], E.pz[iSun]);
    if (S.nav.mode === "fly" || S.nav.go) return;
    if (X.p.view === "sun") {   // Нарнаас Андромеда руу харах: галактикийн хавтгайгаас ялимгүй дээш, ард нь
      v1.copy(bA.pos).sub(sun.pos); const d = v1.length() || 1; v1.multiplyScalar(1 / d);
      S.view({ pos: [sun.pos.x - v1.x * 0.6, sun.pos.y - v1.y * 0.6 + 0.12, sun.pos.z - v1.z * 0.6], target: [sun.pos.x + v1.x * 50, sun.pos.y + v1.y * 50, sun.pos.z + v1.z * 50] }, 0, true); wLast = 0; return;
    }
    if ((S.nav.moved || !X.p.follow) && !force) return;
    const w = clamp(E.sep() * 1.2 + 110, 170, 1100); if (force || Math.abs(w - wLast) > wLast * 0.04) { wLast = w; S.frame({ center: [(A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2], w, h: w * 0.5, dir: [0.1, 0.75, 0.66] }, 0); }
  }
  const phase = () => (tMerge ? "нэгдсэн (эллипс галактик)" : peri.length ? peri.length + "-р ойртолтын дараа" : "ойртож буй");
  function track() {
    const d = E.sep(); if (d < minSep) minSep = d;
    if (dPrev < dPrev2 && d > dPrev && dPrev < 400 && !tMerge && (!peri.length || E.t - peri[peri.length - 1].t > 120)) { peri.push({ t: E.t, d: dPrev }); X.step(1); X.note(peri.length + "-р ойртолт: t = " + fmt.num(E.t / 1e3, 3) + " тэрбум жил, зай " + fmt.num(dPrev, 3) + " кпк"); }
    dPrev2 = dPrev; dPrev = d;
    if (!tMerge) { if (d < 12) { if (tClose < 0) tClose = E.t; else if (E.t - tClose > 250) { tMerge = tClose; X.step(3); finish(); } } else tClose = -1; }
    if (E.t - lastPlot >= (E.t > 3000 ? 20 : 50)) { lastPlot = E.t; X.plot(0, +(E.t / 1e3).toFixed(3), +d.toFixed(1)); }
    if (!done && (E.t >= TEND || (tMerge && E.t > tMerge + 1200))) { done = true; if (!tMerge) finish(); }
  }
  const sunR = () => { const A = E.H[0], B = E.H[1], cx = (A.x * A.M + B.x * B.M) / (A.M + B.M), cy = (A.y * A.M + B.y * B.M) / (A.M + B.M), cz = (A.z * A.M + B.z * B.M) / (A.M + B.M); return tMerge ? Math.hypot(sun.pos.x - cx, sun.pos.y - cy, sun.pos.z - cz) : Math.hypot(sun.pos.x - A.x, sun.pos.y - A.y, sun.pos.z - A.z); };
  const angM31 = () => 2 * Math.atan(22 / Math.max(sun.pos.distanceTo(bA.pos), 1)) * R2D;
  function finish() {
    const p1 = peri[0];
    if (tMerge) X.result("<b>Сүүн зам ба Андромеда нэгдлээ:</b> анхны ойртолт " + (p1 ? "t ≈ " + fmt.num(p1.t / 1e3, 3) + " тэрбум жилд (зай " + fmt.num(p1.d, 3) + " кпк)" : "—") + ", нийт " + peri.length + " ойртолтын дараа цөмүүд <b>t ≈ " + fmt.num(tMerge / 1e3, 3) + " тэрбум жилд</b> нэгдэв. Дискнүүд задарч оддын замбараагүй хөдөлгөөнтэй <b>аварга эллипс галактик</b> («Милкомеда») үүснэ. Нар одоо шинэ төвөөс " + fmt.num(sunR(), 3) + " кпк зайд байна — одод хоорондоо мөргөлдөөгүй, зөвхөн тойрог зам нь өөрчлөгдсөн. Хөндлөн хурд бага байх тусам нэгдэл хурдан болно.");
    else X.result("<b>10 тэрбум жилд нэгдсэнгүй:</b> хөндлөн хурд " + X.p.vt + " км/с үед анхны ойртолт " + (p1 ? fmt.num(p1.d, 3) + " кпк зайд (t ≈ " + fmt.num(p1.t / 1e3, 3) + " тэрбум жил)" : "болоогүй") + ". Хүрээнүүд бага давхцсан тул динамик үрэлт сул, тойрог замын энерги удаан алдагдана. M31-ийн хөндлөн хурдыг нарийн хэмжих нь (HST, Gaia) бидний галактикийн хувь заяаг тодорхойлно.");
  }
  S.clock.text = () => "+" + fmt.num(E.t / 1e3, 3) + " тэрбум жил";
  return {
    goal: "Андромеда галактик (M31) бидэн рүү <b>110 км/с</b> хурдтай ойртож байна. Түүний хөндлөн хурд ба орон нутгийн бүлгийн массаас хамаарч Сүүн зам хэзээ, хэрхэн <b>мөргөлдөж нэгдэхийг</b> загварчилж, анхны ойртолт ба нэгдлийн хугацаа, тэр үед Нарны байрлал, шөнийн тэнгэрт Андромеда хэрхэн томрохыг хэмжинэ.",
    kit: ["Сүүн зам ба M31 (бодит зай 770 кпк, масс ≈ 1.5×10¹² M☉ тус бүр)", "Хязгаарлагдмал N-биеийн загвар + динамик үрэлт", "Нар — Сүүн замын төвөөс 8.2 кпк-т орших сорил од", "Зай–хугацааны график", "Нарнаас харах шөнийн тэнгэрийн камер"],
    theory: "M31-ийн спектрийн шугамууд цэнхэр тийш шилжсэн: гелиоцентр хурд −300 км/с; Нарны галактик доторх хөдөлгөөнийг хасвал Сүүн замын төв рүү <b>v<sub>рад</sub> ≈ −110 км/с</b>.<br>Зөвхөн энэ хурдаар бол t ≈ d / v = 770 кпк / 110 км/с ≈ 6.8 тэрбум жил; таталцал хурдасгах тул бодит хугацаа <b>≈ 4–4.5 тэрбум жил</b>.<br><b>Динамик үрэлт</b> (Чандрасекар, 1943): хүрээ дундуур өнгөрөх масс ардаа нягтрал үүсгэж өөрийгөө тоормослоно, a ∝ −G²Mρ·v / v³. Иймээс галактикууд анхны ойртолтын дараа буцаж ирээд хэд дахин мөргөлдөж <b>нэгдэнэ</b>.<br>Хөндлөн хурд: HST (2012) 17 км/с → бараг нүүр тулсан мөргөлдөөн; Gaia DR2 (2019) 57 км/с → эхлээд хажуугаар өнгөрнө.",
    safety: "Одод бие биенээ татахгүй (хязгаарлагдмал N-бие), үрэлтийн коэффициентийг van der Marel нарын (2012, 2019) бүрэн N-биеийн тооцоонд ойролцоогоор тааруулсан тул хугацаа ±0.5 тэрбум жилийн нарийвчлалтай. M33, Магелланы үүлийн нөлөө, хийн шинэ од үүсэлт ороогүй. Тэр үед Нар улаан аварга болох шатандаа орсон байна.",
    steps: ["Цагийг явуулж зай–хугацааны графикийг ажигла: ойртох хурд яагаад өсөж байна вэ?", "Анхны ойртолтын хугацаа, зайг тэмдэглэж «Хэмжилт бүртгэх» дар.", "Харах байрлалыг «Нарнаас» болгож Андромеда тэнгэрт хэрхэн томрохыг хар.", "Цөмүүд нэгдтэл үргэлжлүүлж нэгдлийн хугацааг бүртгэ.", "Хөндлөн хурдыг 57 ба 120 км/с болгож давтан: нэгдэл хэрхэн хойшлох вэ?", "Бүлгийн массыг өөрчилж анхны ойртолтын хугацаанд нөлөөлөхийг шалга."],
    params: [
      { k: "view", n: "Харах байрлал", opts: [["out", "Гаднаас (хоёр галактик)"], ["sun", "Нарнаас (шөнийн тэнгэр)"]], v: "out" },
      { k: "vt", n: "M31-ийн хөндлөн хурд", opts: [[17, "17 км/с (HST, 2012)"], [57, "57 км/с (Gaia DR2, 2019)"], [0, "0 — яг бидэн рүү"], [120, "120 км/с"]], v: 17 },
      { k: "mass", n: "Хоёр галактикийн нийт масс", u: "×10¹² M☉", min: 2, max: 5, step: 0.2, v: 3.2 },
      { k: "speed", n: "Цагийн хурд", opts: SPD([500, 100, 1500, 0], "сая жил/с"), v: 500 },
      { k: "follow", n: "Камер галактикуудыг дагах", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", pri: true, icon: "plus" }, { k: "start", n: "Дахин эхлүүлэх", icon: "play" }, { k: "go", n: "Нар руу очих", icon: "eye" }],
    chart: { x: "Хугацаа, тэрбум жил", y: "Төвүүдийн зай, кпк", type: "line", series: [{ n: "Сүүн зам – M31", c: "#e11d48" }] },
    cols: ["t, тэрбум жил", "v хөндлөн, км/с", "Үе шат", "Зай, кпк", "Ойртох хурд, км/с", "M31 тэнгэрт, °", "Нар–төв, кпк"],
    reset() { start(); S.card(null); },
    onParam(k, v) { if (k === "vt" || k === "mass") start(); else if (k === "view" || k === "follow") { if (v === "sun") X.step(2); sync(true); } },
    onAction(k) {
      if (k === "start") { start(); return; } if (k === "go") { X.setParam("follow", false); if (X.p.view === "sun") X.setParam("view", "out"); S.goto(sun, { sec: 2.5, dist: 4e10 }); return; }
      X.row([+(E.t / 1e3).toFixed(2), +X.p.vt, phase(), +E.sep().toFixed(1), +(-E.vrad()).toFixed(0), +Math.min(angM31(), 180).toFixed(1), +sunR().toFixed(1)]); if (peri.length) X.step(1); if (tMerge) X.step(3);
    },
    tick(dt) { const r = +X.p.speed; if (!r || done) return; let rem = Math.min(dt, 0.1) * r, k = 0; const hm = r > 800 ? 4 : 3; while (rem > 1e-6 && k++ < 60) { const h = Math.min(rem, hm); E.step(h); rem -= h; track(); } E.draw(); sync(); if (E.t > 600) X.step(0); },
    read() { const p1 = peri[0]; return [["Хугацаа", "+" + fmt.num(E.t / 1e3, 3), "тэрбум жил"], ["Төвүүдийн зай", fmt.num(E.sep(), 3), "кпк"], ["Ойртох хурд", fmt.num(-E.vrad(), 3), "км/с"], ["Анхны ойртолт", p1 ? fmt.num(p1.t / 1e3, 3) + " тэрбум жил, " + fmt.num(p1.d, 3) + " кпк" : "—"], ["Нэгдэл", tMerge ? fmt.num(tMerge / 1e3, 3) + " тэрбум жил" : "—"], ["M31 тэнгэрт", fmt.num(Math.min(angM31(), 180), 3), "°"]]; },
    busy: () => false,
    snap: () => ({ t: Math.round(E.t) }), load(s) { if (Number.isFinite(s.t) && s.t > E.t + 60 && s.t <= TEND) { let k = 0; while (E.t < s.t && k++ < 1500) { E.step(4); track(); } E.draw(); sync(); } },
  };
} };

/* ======================= m03 — Оддын бөөгнөрөл: өнгө–гэрэлтэлтийн диаграмм ба нас ======================= */
const RSUN_PC = 2.2546e-8;   // Нарны радиус, пк
// түлхүүр, нэр, төрөл, зай (пк; M13 — Baumgardt & Vasiliev 2021-ийн 7420 пк, m04-тэй ижил), нас (сая жил; WEBDA, Harris-ийн ойролцоо утга), хагас массын радиус (пк), одны тооны үржүүлэгч
const CLU = [["m45", "Мичид (M45, Плеяд)", "open", 136, 125, 4, 0.8], ["aper", "α Персейн бөөгнөрөл (Mel 20)", "open", 175, 60, 5, 0.8], ["hya", "Гиад (Hyades)", "open", 47, 650, 4.1, 0.6],
  ["m67", "M67", "open", 850, 4000, 3.5, 1], ["n188", "NGC 188", "open", 1900, 6500, 4.5, 1], ["m13", "M13 (бөмбөрцөг бөөгнөрөл)", "glob", 7420, 12000, 3.3, 2.4]];
// гол дарааллын хялбар хамаарал: L(M), T(M) (R ∝ M^0.8 | M^0.57), t = 10 тэрбум жил · M^−2.5
const msL = (m) => (m < 0.43 ? 0.23 * Math.pow(m, 2.3) : m < 2 ? Math.pow(m, 4) : 1.4 * Math.pow(m, 3.5));
const msT = (m) => 5772 * Math.pow(msL(m), 0.25) / Math.sqrt(m < 1 ? Math.pow(m, 0.8) : Math.pow(m, 0.57));
const bvOfT = (T) => { let a = -0.55, b = 2.2; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (SP.bv2T(m) > T) a = m; else b = m; } return (a + b) / 2; };   // Ballesteros (2012)-ийн урвуу
const mOfT = (T) => { let a = 0.2, b = 60; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (msT(m) < T) a = m; else b = m; } return (a + b) / 2; };
const fmtAge = (my) => (my < 1000 ? fmt.num(my, 3) + " сая жил" : fmt.num(my / 1e3, 3) + " тэрбум жил");
MODES.m03 = { title: "Оддын бөөгнөрөл", scene: { unit: C.PC, sun: false, sky: { mw: 0.22, gain: 0.55 }, nearMax: 1e-4, clock: { show: false, rate: 0 }, bloom: 1 }, make(S, X) {
  const cen = anchor(S, "cen", "Бөөгнөрлийн төв", [0, 0, 0], 5, "#ffe6b8", 9);
  let cl = CLU[0], stars = [], pts = [], P = null, bodies = [], queue = 0, acc = 0, meas = 0, order = [], done = new Map();
  const ZAMS = []; for (let i = 0; i <= 36; i++) { const m = 0.3 * Math.pow(100, i / 36); ZAMS.push([+bvOfT(msT(m)).toFixed(3), +Math.log10(msL(m)).toFixed(3)]); }
  function build() {
    cl = CLU.find((c) => c[0] === X.p.cl) || CLU[0]; if (P) free(P.points); for (const b of bodies) b.remove(); bodies = [];
    const rnd = SP.rng(100 + CLU.indexOf(cl) * 7), N = Math.round((S.lo ? 900 : 2600) * cl[6]), age = cl[4], mTO = Math.pow(age / 1e4, -0.4), LTO = msL(mTO), TTO = msT(mTO), a = cl[5] / 1.305, d = [0, 0, 0];
    // гол дарааллаас гарсан оддын хувь: массын функцийн [M_эрг, 1.05·M_эрг] завсар (хувьслын хожуу үе шат богино), фотометрийн түүвэрт тод одод давамгайлдгийг тооцож ×4
    const fEv = Math.min(0.07, 4 * (Math.pow(mTO, -1.35) - Math.pow(1.05 * mTO, -1.35)) / (Math.pow(0.3, -1.35) - Math.pow(mTO, -1.35)));
    const pos = new Float32Array(N * 3), pc = new Float32Array(N * 3), sz = new Float32Array(N); stars = [];
    for (let i = 0; i < N; i++) {
      let Lm, Tk;
      if (rnd() >= fEv) {   // гол дараалал (Салпетерийн массын функц, 0.3 M☉ … эргэлтийн цэг)
        const e = -1.35, m = Math.pow(Math.pow(0.3, e) + rnd() * (Math.pow(mTO, e) - Math.pow(0.3, e)), 1 / e), x = clamp((m / mTO - 0.85) / 0.15, 0, 1);
        Lm = msL(m) * (1 + 0.9 * x * x); Tk = msT(m) * (1 - 0.045 * x * x);   // эргэлтийн цэгийн ойролцоо од тодорч, хөрч эхэлнэ
      } else {   // гол дарааллаас гарсан одод
        const f = rnd();
        if (age < 300) { Tk = lerp(TTO * 0.8, 3800, f); Lm = LTO * (1.5 + 1.5 * f); }                           // улаан/цэнхэр хэт аварга
        else if (LTO > 30) { Tk = 4900 + 300 * (rnd() - 0.5); Lm = LTO * (1.2 + 0.6 * f); }                     // улаан бөөгнөрлийн аварга
        else if (f < 0.3) { Tk = lerp(TTO * 0.96, 5000, f / 0.3); Lm = LTO * (1.9 + 0.7 * f / 0.3); }           // дэд аварга
        else if (f < 0.8) { const g = (f - 0.3) / 0.5; Tk = lerp(5000, 3900, g); Lm = Math.exp(lerp(Math.log(2.6 * LTO), Math.log(1500), g * g)); }   // улаан аварга мөчир
        else if (age > 9000) { Tk = 7200 + 2600 * rnd(); Lm = 45; }                                             // хэвтээ мөчир (цэнхэр)
        else { Tk = 4750 + 150 * rnd(); Lm = 50; }                                                              // улаан бөөгнөрөл
      }
      let rr = 1e9; while (rr > 7 * a) rr = a / Math.sqrt(Math.pow(Math.max(rnd(), 1e-4), -2 / 3) - 1); rdir(rnd, d);
      const lg = Math.log10(Lm), c = SP.tempRGB(Tk), k = clamp(1 + 0.35 * lg, 0.6, 3); pos[i * 3] = d[0] * rr; pos[i * 3 + 1] = d[1] * rr; pos[i * 3 + 2] = d[2] * rr;
      pc[i * 3] = c[0] * k; pc[i * 3 + 1] = c[1] * k; pc[i * 3 + 2] = c[2] * k; sz[i] = a * 0.034 * clamp(0.75 + 0.33 * (lg + 1), 0.55, 2.6);
      stars.push({ bv: bvOfT(Tk), lg, T: Tk, L: Lm, i });
    }
    P = S.points(pos, pc, sz, { gain: 1.2, clamp: [1.5, 10], floor: 0.75 });
    [...stars].sort((p, q) => q.L - p.L).slice(0, 4).forEach((s, j) => {
      const b = dim(S.star({ k: "s" + j, n: (s.T < 4600 ? "Улаан аварга" : s.T > 9000 ? "Цэнхэр од" : "Тод од") + " №" + (j + 1), r: RSUN_PC * Math.sqrt(s.L) / Math.pow(s.T / 5772, 2), pos: [pos[s.i * 3], pos[s.i * 3 + 1], pos[s.i * 3 + 2]], temp: s.T, spots: 0.12, gain: 1.7, light: false, corona: false, prio: 5 - j }), 0.35, 1.4);
      b.sd = s; bodies.push(b); });
    cen.rExt = cl[5] * 2.5; order = stars.map((s, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    meas = 0; pts = []; queue = 60; acc = 0; X.plotSet(0, []); X.plotSet(1, X.p.zams ? ZAMS : []);
    S.frame({ center: [0, 0, 0], w: cl[5] * 9, h: cl[5] * 6, dir: [0.3, 0.25, 1] }, 0); card();
  }
  const est = () => { const bv = +X.p.to, T = SP.bv2T(bv), m = mOfT(T); return { bv, T, m, age: 1e4 * Math.pow(m, -2.5) }; };
  const cursor = () => X.chartCfg({ lines: [{ x: +X.p.to, n: "Эргэлтийн цэг", c: "#e11d48" }] });
  function card() { const q = done.get(cl[0]); S.card("<h5>" + esc(cl[1]) + "</h5><table><tr><td>Төрөл</td><td>" + (cl[2] === "glob" ? "бөмбөрцөг" : "нээлттэй") + "</td></tr><tr><td>Зай</td><td>" + fmt.num(cl[3], 3) + " пк</td></tr><tr><td>Зайн модуль m − M</td><td>" + (5 * Math.log10(cl[3] / 10)).toFixed(2) + "</td></tr><tr><td>Загварын од</td><td>" + fmt.num(stars.length) + "</td></tr><tr><td>Хэмжсэн нас</td><td>" + (q ? fmtAge(q.age) : "—") + "</td></tr></table><small>Бүх од нэг үүлнээс нэгэн зэрэг төрсөн: ижил нас, ижил зай</small>"); }
  S.nav.onSelect = (b) => { const s = b && b.sd; if (s) S.card("<h5>" + esc(b.n) + "</h5><table><tr><td>Температур</td><td>" + fmt.num(s.T, 3) + " K</td></tr><tr><td>Гэрэлтэлт</td><td>" + fmt.num(s.L, 3) + " L☉</td></tr><tr><td>Радиус</td><td>" + fmt.num(Math.sqrt(s.L) / Math.pow(s.T / 5772, 2), 3) + " R☉</td></tr><tr><td>B − V</td><td>" + s.bv.toFixed(2) + "</td></tr></table>"); };
  return {
    goal: "Бөөгнөрлийн одод <b>нэгэн зэрэг</b> төрсөн тул массаараа л ялгаатай. Их масстай од түлшээ түрүүлж дуусган гол дарааллаас гардаг. Оддын өнгө (B − V), гэрэлтэлтийг хэмжиж <b>өнгө–гэрэлтэлтийн диаграмм</b> байгуулан, гол дараалал тасрах <b>эргэлтийн цэгээс</b> бөөгнөрлийн насыг тодорхойлно.",
    kit: ["6 бөөгнөрөл: залуу нээлттэйгээс 12 тэрбум жилийн бөмбөрцөг хүртэл", "CCD фотометр (B, V шүүлтүүр) — нэг удаад 60 од", "Өнгө–гэрэлтэлтийн диаграмм (Герцшпрунг–Расселын)", "Тэг насны гол дарааллын (ZAMS) загвар шугам", "Эргэлтийн цэгийн заагч"],
    theory: "<b>Гол дараалал:</b> од цөмдөө устөрөгч шатааж байх үе. Гэрэлтэлт L ∝ M<sup>3.5…4</sup>, түлшний нөөц ∝ M тул гол дараалал дээрх хугацаа <b>t ≈ 10 тэрбум жил · (M/M☉)<sup>−2.5</sup></b>.<br>t настай бөөгнөрөлд M<sub>эрг</sub> = (t / 10 тэрбум жил)<sup>−0.4</sup>-ээс хүнд одод аль хэдийн аварга болсон. Диаграмм дээр гол дараалал тэр цэгт баруун тийш «эргэнэ».<br>Өнгөнөөс температур (Ballesteros): T = 4600·[1/(0.92(B−V) + 1.7) + 1/(0.92(B−V) + 0.62)] K. T → M (гол дарааллын хамаарал) → t.<br>Залуу бөөгнөрөл: цэнхэр, халуун одод хэвээр (Мичид). Хөгшин: эргэлтийн цэг шар-улбар, олон улаан аварга, хэвтээ мөчир (M13).",
    safety: "Оддын хувьслыг хялбар масштабын хуулиар авсан тул нас ±30% нарийвчлалтай; бодит судалгаанд металлын агууламжийг тооцсон изохрон тааруулдаг (M13 шиг металл багатай бөөгнөрлийн эргэлтийн цэг бодитоор илүү цэнхэр). Тоосны улайлтыг зассан гэж үзсэн. Гэрэлтэлтийг мэдэгдэж буй зайгаар тооцсон. Цагаан одойг үзүүлээгүй.",
    steps: ["Бөөгнөрөл сонгож дотуур нь нисэн оддын өнгийг ажигла.", "«Фотометр: 60 од хэмжих» товчийг хэд дарж диаграммыг дүүргэ.", "Одод ZAMS шугамаас хаана салж байгааг олж «Эргэлтийн цэгийн B − V» гулсуурыг тэнд тавь.", "«Насыг бүртгэх» дарж T, M, насыг хүснэгтэд оруул.", "Дор хаяж 3 бөөгнөрлийг (залуу, дунд, хөгшин) хэмжиж харьцуул.", "M13-ын улаан аварга мөчир, хэвтээ мөчрийг диаграммаас ол."],
    params: [
      { k: "cl", n: "Бөөгнөрөл", opts: CLU.map((c) => [c[0], c[1]]), v: "m45" },
      { k: "to", n: "Эргэлтийн цэгийн B − V", min: -0.45, max: 1.2, step: 0.01, v: 0.3 },
      { k: "zams", n: "ZAMS загвар шугам", bool: true, v: true },
    ],
    actions: [{ k: "phot", n: "Фотометр: 60 од хэмжих", icon: "eye" }, { k: "rec", n: "Насыг бүртгэх", pri: true, icon: "plus" }, { k: "go", n: "Хамгийн тод од руу очих", icon: "arrow" }],
    chart: { x: "Өнгө B − V (зүүн тийш халуун)", y: "lg (L / L☉)", type: "scatter", xr: [-0.5, 1.9], yr: [-2.2, 4.5], series: [{ n: "Хэмжсэн одод", c: "#2563eb" }, { n: "ZAMS", c: "#94a3b8" }], lines: [{ x: 0.3, n: "Эргэлтийн цэг", c: "#e11d48" }] },
    cols: ["Бөөгнөрөл", "Зай, пк", "Хэмжсэн од", "(B − V) эрг.", "T эрг., K", "M эрг., M☉", "Нас"],
    reset() { done = new Map(); build(); cursor(); },
    onParam(k, v) { if (k === "cl") build(); else if (k === "to") cursor(); else if (k === "zams") X.plotSet(1, v ? ZAMS : []); },
    onAction(k) {
      if (k === "go") { if (bodies[0]) S.goto(bodies[0], { sec: 2.5 }); return; }
      if (k === "phot") { if (meas + queue >= Math.min(stars.length, 600)) { X.note("Энэ бөөгнөрлийн хэмжих боломжтой оддыг хэмжиж дууслаа."); return; } queue += 60; X.step(1); return; }
      if (meas < 60) { X.note("Эхлээд дор хаяж 60 одны фотометр хийнэ үү."); return; }
      const q = est(); done.set(cl[0], { n: cl[1], age: q.age, lit: cl[4], bv: q.bv }); X.row([cl[1], cl[3], meas, q.bv.toFixed(2), Math.round(q.T), +q.m.toFixed(2), fmtAge(q.age)]); X.step(2); X.step(3); card();
      if (done.size >= 3) X.step(4);
      const a = [...done.values()].sort((p, r) => p.age - r.age);
      X.result("<b>Бөөгнөрлийн нас (эргэлтийн цэгээр):</b> " + a.map((r) => esc(r.n) + " — " + fmtAge(r.age) + " (лавлах утга ≈ " + fmtAge(r.lit) + ")").join("; ") + ". " + (a.length >= 2 ? "Эргэлтийн цэг улайх тусам бөөгнөрөл хөгшин: залууд нь цэнхэр халуун одод гол дараалал дээрээ байхад хөгшинд нь зөвхөн Нарнаас хөнгөн одод үлдэж, бусад нь улаан аварга болжээ. Бөмбөрцөг бөөгнөрлүүд ≈ 12 тэрбум жил — галактикийн хамгийн эртний оршин суугчид." : "Өөр насны бөөгнөрлийг хэмжиж харьцуулаарай."));
    },
    tick(dt) {
      if (queue <= 0) return; acc += Math.min(dt, 0.1) * 45; let ch = false;
      while (acc >= 1 && queue > 0 && meas < stars.length) { const s = stars[order[meas]]; pts.push([+(s.bv + 0.02 * nz(meas, 3)).toFixed(3), +(s.lg + 0.03 * nz(meas, 5)).toFixed(3)]); meas++; queue--; acc--; ch = true; }
      if (meas >= stars.length) queue = 0; if (ch) { X.plotSet(0, pts.slice(-600)); X.step(0); }
    },
    read() { const q = est(); return [["Бөөгнөрөл", cl[1]], ["Зай", fmt.num(cl[3], 3), "пк"], ["Хэмжсэн од", meas + " / " + stars.length], ["Эргэлтийн цэг B − V", q.bv.toFixed(2)], ["T / M эрг.", fmt.num(q.T, 3) + " K / " + fmt.num(q.m, 3) + " M☉"], ["Нас (тооцоо)", fmtAge(q.age)]]; },
    busy: () => queue > 0,
    snap: () => ({ meas }), load(s) { if (Number.isFinite(s.meas) && s.meas > meas + queue) queue = Math.min(600, s.meas) - meas; },
  };
} };

/* ======================= m04 — Бөмбөрцөг бөөгнөрөл: хурдны дисперсээр «жинлэх» ======================= */
const GPC = 4.30091e-3;   // G, пк·(км/с)²/M☉
// түлхүүр, нэр, масс (M☉), проекцийн хагас гэрлийн радиус (пк), системийн хурд (км/с), зай (пк), гэрэлтэлт L_V (L☉)
// эх сурвалж: Baumgardt нарын бөмбөрцөг бөөгнөрлийн онлайн каталог (Baumgardt & Hilker 2018-ын шинэчилсэн хүснэгт, 2026-12-д авсан): M, r_h,l, зай; L_V = M / (M/L_V); системийн хурд — Baumgardt & Hilker (2018)
const GC4 = [["m13", "M13 (Геркулесийн бөөгнөрөл)", 4.84e5, 3.47, -244.5, 7420, 2.36e5], ["wcen", "ω Центавр", 3.94e6, 7.56, 232.7, 5430, 1.41e6], ["t47", "47 Тукан", 8.53e5, 4.03, -17.2, 4520, 4.56e5], ["m4", "M4", 9.04e4, 2.50, 71.0, 1850, 5.48e4]];
MODES.m04 = { title: "Бөмбөрцөг бөөгнөрөл", scene: { unit: C.PC, sun: false, sky: { mw: 0.22, gain: 0.55 }, nearMax: 1e-3, clock: { show: true, rate: 0 }, bloom: 1 }, make(S, X) {
  const N = S.lo ? 2500 : 7000, x = new Float32Array(N), y = new Float32Array(N), z = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), vz = new Float32Array(N), c0 = new Float32Array(N * 3), tag = new Uint8Array(N);
  const D = dyn(S, N, { gain: 1.1, clamp: [1.4, 8], floor: 0.7 }), cen = S.body({ k: "cen", n: "Бөөгнөрлийн төв", r: 2e-4, pos: [0, 0, 0], proc: "flat", flat: true, color: "#ffe6b8", prio: 9, label: false });
  const ring = S.circle(1, { normal: [0, 0, 1], color: "#7dd3fc", opacity: 0.85, n: 160 }), los = S.line([[0, 0, -1], [0, 0, 1]], { color: "#fbbf24", opacity: 0.45 }), tip = new S.T.Vector3();
  let cl = GC4[0], gm = 1, a = 1, t = 0, smp = [], Rh = 0, fr = 0, fAcc = 9, mean = 0, sig = 0;
  S.mark(() => (X.p.los ? tip : null), "Дэлхий рүү →", { color: "#fbbf24" });
  function build() {
    cl = GC4.find((c) => c[0] === X.p.cl) || GC4[0]; a = cl[3]; gm = GM * 1e9 * cl[2]; t = 0; smp = []; Rh = 0; mean = sig = 0; tag.fill(0);
    const rnd = SP.rng(40 + GC4.indexOf(cl) * 3), d = [0, 0, 0];
    for (let i = 0; i < N; i++) {   // Пламмерын загвар (Aarseth, Hénon & Wielen 1974-ийн түүвэрлэлт)
      let r = 1e9; while (r > 9 * a) r = a / Math.sqrt(Math.pow(Math.max(rnd(), 1e-5), -2 / 3) - 1); rdir(rnd, d); x[i] = d[0] * r; y[i] = d[1] * r; z[i] = d[2] * r;
      let q = 0, g = 1; while (g > q * q * Math.pow(1 - q * q, 3.5)) { q = rnd(); g = rnd() * 0.1; }
      const v = q * Math.sqrt(2 * gm) * Math.pow(r * r + a * a, -0.25); rdir(rnd, d); vx[i] = d[0] * v; vy[i] = d[1] * v; vz[i] = d[2] * v;
      const u = rnd(), Tk = u < 0.05 ? 4100 + 400 * rnd() : u < 0.065 ? 8500 + 1500 * rnd() : 5000 + 1300 * rnd(), k = u < 0.05 ? 2.4 : u < 0.065 ? 1.7 : 0.6 + 0.6 * rnd(), c = SP.tempRGB(Tk);
      c0[i * 3] = c[0] * k; c0[i * 3 + 1] = c[1] * k; c0[i * 3 + 2] = c[2] * k; D.sz[i] = a * 0.03 * (u < 0.065 ? 1.8 : 0.7 + rnd() * 0.6);
    }
    D.col.set(c0); draw(true); cen.rExt = a * 3; los.scale.setScalar(a * 9); tip.set(0, 0, a * 9); fAcc = 9; setAp();
    X.plotSet(0, []); X.chartCfg({ lines: [] }); S.frame({ center: [0, 0, 0], w: a * 9.5, h: a * 6.6, dir: [0, 0, 1] }, 0); card();
  }
  function draw(all) { for (let i = 0; i < N; i++) D.set(i, x[i], y[i], z[i]); D.commit(all); }
  function setAp() { ring.scale.setScalar(+X.p.ap); los.visible = !!X.p.los; frac(); S.V.wake(); }
  function frac() { const R2 = X.p.ap * X.p.ap; let c = 0; for (let i = 0; i < N; i++) if (x[i] * x[i] + y[i] * y[i] <= R2) c++; fr = c / N; }
  function step(h) {   // DKD leapfrog, a = −GM·r / (r² + a²)^1.5
    const hh = h / 2, a2 = a * a;
    for (let i = 0; i < N; i++) { const X1 = x[i] + vx[i] * hh, Y1 = y[i] + vy[i] * hh, Z1 = z[i] + vz[i] * hh, f = -gm * h / Math.pow(X1 * X1 + Y1 * Y1 + Z1 * Z1 + a2, 1.5);
      vx[i] += f * X1; vy[i] += f * Y1; vz[i] += f * Z1; x[i] = X1 + vx[i] * hh; y[i] = Y1 + vy[i] * hh; z[i] = Z1 + vz[i] * hh; }
    t += h;
  }
  const mass = () => (Rh && sig ? (32 / Math.PI) * sig * sig * Rh / GPC : 0);
  function card() { S.card("<h5>" + esc(cl[1]) + "</h5><table><tr><td>Зай</td><td>" + fmt.num(cl[5] / 1e3, 3) + " кпк</td></tr><tr><td>Системийн хурд</td><td>" + cl[4] + " км/с</td></tr><tr><td>Гэрэлтэлт L<sub>V</sub></td><td>" + fmt.sci(cl[6], 3) + " L☉</td></tr><tr><td>Хэмжсэн σ</td><td>" + (sig ? fmt.num(sig, 3) + " км/с" : "—") + "</td></tr><tr><td>Хэмжсэн R½</td><td>" + (Rh ? fmt.num(Rh, 3) + " пк" : "—") + "</td></tr><tr><td>Масс</td><td>" + (mass() ? fmt.sci(mass(), 3) + " M☉" : "—") + "</td></tr></table><small>Цэнхэр ногоон — спектрийг нь хэмжсэн одод</small>"); }
  S.clock.text = () => "+" + fmt.num(t, 3) + " сая жил";
  return {
    goal: "Бөмбөрцөг бөөгнөрөл — таталцлаараа барилдсан хэдэн зуун мянган хөгшин од. Одод төвийг тойрон замбараагүй чиглэлд эргэлдэнэ. Оддын <b>харах шугамын хурдыг</b> Доплерийн шилжилтээр хэмжиж, хурдны тархалтын өргөн <b>σ</b> ба <b>хагас гэрлийн радиус R½</b>-ээс вириалын теоремоор бөөгнөрлийн <b>массыг</b> олно.",
    kit: ["4 бөмбөрцөг бөөгнөрөл (M13, ω Центавр, 47 Тукан, M4)", fmt.num(N) + " од — Пламмерын загварын тойрог замаар хөдөлнө", "Олон объектын спектрограф (нэг удаад 40 од, ±0.5 км/с)", "Тойрог нүх (апертур) — гэрлийн хувийг тоолно", "v – R диаграмм"],
    theory: "<b>Вириалын теорем</b> (тэнцвэрт систем): 2K + U = 0 → M ≈ ⟨v²⟩·r / G. Бөөгнөрөл хурдан хөдөлгөөнтэй одод тархаж задрахгүй байхын тулд хангалттай масстай байх ёстой.<br>Бид хурдны зөвхөн нэг бүрэлдэхүүнийг (харах шугамын) хэмжинэ: ⟨v²⟩ = 3σ². Пламмерын загварт: <b>M = (32/π)·σ²·R½ / G ≈ 10·σ²·R½ / G</b>, G = 4.30×10⁻³ пк·(км/с)²/M☉.<br>σ — бүх бөөгнөрлийн оддын хурдны стандарт хазайлт; R½ — гэрлийн тал хувийг агуулах проекцийн радиус.<br>Төвд одод хурдан: σ(R) = σ₀·(1 + R²/a²)<sup>−1/4</sup>. Зөвхөн төвийн оддыг хэмжвэл масс хэтэрч гарна.<br>M/L ≈ 1.5–3 M☉/L☉ — бөмбөрцөг бөөгнөрөлд харанхуй матери бараг үгүй.",
    safety: "Бүх одыг ижил масстай, бөөгнөрлийг эргэлтгүй, бөмбөрцөг тэгш хэмтэй Пламмерын загвар гэж авсан (бодит бөөгнөрөлд массын ялгарал, Кингийн профиль, галактикийн түрлэг бий). Од бүр дундаж потенциалд хөдөлнө — хос оддын ойр учрал ороогүй. Масс, радиусын лавлах утга ойролцоо.",
    steps: ["Цагийг явуулж одод төвийг тойрон хэрхэн хөдөлж буйг ажигла (дотуур нь нисэж үз).", "Нүхний радиусыг өөрчилж «гэрлийн хувь» 50% болох радиусыг олоод «R½-г бүртгэх» дар.", "Нүхийг бөөгнөрлийг бүхэлд нь хамруулж томруулаад «Спектр авах» товчийг 3–4 удаа дар.", "v – R диаграммд хурдны тархалт гадагшаа нарийсахыг ажигла.", "Нүхийг 1–2 пк болгож зөвхөн төвийн оддыг хэмжвэл σ хэрхэн өөрчлөгдөхийг шалга.", "Өөр бөөгнөрөл сонгож масс, M/L харьцааг харьцуул."],
    params: [
      { k: "cl", n: "Бөөгнөрөл", opts: GC4.map((c) => [c[0], c[1]]), v: "m13" },
      { k: "ap", n: "Нүхний радиус R", u: "пк", min: 0.5, max: 30, step: 0.1, v: 9 },
      { k: "speed", n: "Цагийн хурд", opts: SPD([0.1, 0.02, 0.5, 0], "сая жил/с"), v: 0.1 },
      { k: "los", n: "Харах шугам (Дэлхийн чиглэл)", bool: true, v: true },
    ],
    actions: [{ k: "spec", n: "Спектр авах (40 од)", pri: true, icon: "plus" }, { k: "half", n: "R½-г бүртгэх", icon: "check" }, { k: "view", n: "Дэлхийгээс харах", icon: "eye" }],
    chart: { x: "Төвөөс проекцийн зай R, пк", y: "Харах шугамын хурд, км/с", type: "scatter", series: [{ n: "Хэмжсэн одод", c: "#0ea5e9" }] },
    cols: ["Бөөгнөрөл", "R нүх, пк", "N од", "⟨v⟩, км/с", "σ, км/с", "R½, пк", "M, 10⁵ M☉"],
    reset() { build(); },
    onParam(k) { if (k === "cl") build(); else if (k === "ap" || k === "los") setAp(); },
    onAction(k) {
      if (k === "view") { S.frame({ center: [0, 0, 0], w: a * 9.5, h: a * 6.6, dir: [0, 0, 1] }, 1.2); return; }
      if (k === "half") { frac(); if (Math.abs(fr - 0.5) > 0.04) { X.note("Нүхэн дотор гэрлийн " + Math.round(fr * 100) + "% байна — 50% болтол радиусыг " + (fr > 0.5 ? "багасга." : "ихэсгэ.")); return; } Rh = +X.p.ap; X.step(1); X.note("R½ = " + fmt.num(Rh, 3) + " пк бүртгэгдлээ."); card(); return; }
      const R2 = X.p.ap * X.p.ap, el = []; for (let i = 0; i < N; i++) if (!tag[i] && x[i] * x[i] + y[i] * y[i] <= R2) el.push(i);
      if (el.length < 5) { X.note("Нүхэн дотор хэмжээгүй од бараг алга — радиусыг ихэсгэнэ үү."); return; }
      for (let j = 0; j < 40 && el.length; j++) { const q = Math.floor(S.rnd() * el.length), i = el[q]; el[q] = el[el.length - 1]; el.pop(); tag[i] = 1;
        smp.push([+Math.hypot(x[i], y[i]).toFixed(2), +(vz[i] / 1.0227 + cl[4] + 0.5 * nz(i, smp.length)).toFixed(1)]); D.col[i * 3] = 0.3; D.col[i * 3 + 1] = 2.4; D.col[i * 3 + 2] = 2.1; D.sz[i] = a * 0.05; }
      D.commit(true); mean = smp.reduce((s, p) => s + p[1], 0) / smp.length; sig = Math.sqrt(smp.reduce((s, p) => s + (p[1] - mean) * (p[1] - mean), 0) / Math.max(1, smp.length - 1));
      X.plotSet(0, smp.slice(-600)); X.chartCfg({ lines: [{ y: +(mean + sig).toFixed(1), n: "⟨v⟩ + σ", c: "#e11d48" }, { y: +(mean - sig).toFixed(1), n: "⟨v⟩ − σ", c: "#e11d48" }] });
      const M = mass(); X.row([cl[1], +X.p.ap, smp.length, +mean.toFixed(1), +sig.toFixed(2), Rh ? +Rh.toFixed(1) : "—", M ? +(M / 1e5).toFixed(2) : "—"]); X.step(2); if (smp.length >= 80) X.step(3); if (+X.p.ap <= 2.5) X.step(4); card();
      if (M && smp.length >= 80) X.result("<b>" + esc(cl[1]) + ":</b> " + smp.length + " одны хурдны дисперс σ = " + fmt.num(sig, 3) + " км/с, R½ = " + fmt.num(Rh, 3) + " пк → <b>M ≈ " + fmt.sci(M, 3) + " M☉</b> (лавлах утга ≈ " + fmt.sci(cl[2], 3) + " M☉). Масс–гэрэлтэлтийн харьцаа M/L = " + fmt.num(M / cl[6], 2) + " M☉/L☉ — хөгшин оддын хувьд хэвийн утга: бөмбөрцөг бөөгнөрлийг барьж буй таталцлыг үзэгдэх одод л бүрдүүлнэ. Харин одой галактикуудад ижил хэмжилт M/L > 100 гаргадаг нь харанхуй материйн шинж.");
      else if (!Rh) X.note("Массыг тооцохын тулд R½-г бүртгэнэ үү (гэрлийн 50%-ийн радиус).");
    },
    tick(dt) { const r = +X.p.speed; if (!r) return; let rem = Math.min(dt, 0.1) * r, k = 0; while (rem > 1e-9 && k++ < 12) { const h = Math.min(rem, 0.012); step(h); rem -= h; } draw(); fAcc += dt; if (fAcc > 0.3) { fAcc = 0; frac(); } if (t > 0.3) X.step(0); },
    read() { return [["Бөөгнөрөл", cl[1]], ["Нүхэн дэх гэрлийн хувь", fmt.num(fr * 100, 3), "%"], ["Хэмжсэн од", smp.length], ["Хурдны дисперс σ", sig ? fmt.num(sig, 3) : "—", "км/с"], ["R½", Rh ? fmt.num(Rh, 3) : "—", "пк"], ["Масс", mass() ? fmt.sci(mass(), 3) : "—", "M☉"]]; },
    busy: () => false,
    snap: () => ({ t: +t.toFixed(2) }), load(s) { if (Number.isFinite(s.t) && s.t > t + 0.05 && s.t < 1e4) { let k = 0; while (t < s.t && k++ < 400) step(0.012); draw(); } },
  };
} };

/* ======================= m05 — Нээлттэй бөөгнөрөл: Гиадын зайг нийлэх цэгийн аргаар ======================= */
// Perryman нар (1998, Hipparcos): төвийн зай 46.34 пк, орон зайн хурд 45.9 км/с, нийлэх цэг α = 97.29°, δ = +6.86°. Одод: нэр, α°, δ°, зай (пк) — эх сурвалж: Hipparcos-ийн шинэ боловсруулалт (van Leeuwen 2007, VizieR I/311); T (K), R/R☉ — ойролцоо
const HY = [["γ Tau", 64.948, 15.628, 49.5, 4950, 13], ["δ¹ Tau", 65.734, 17.543, 47.7, 4960, 12], ["ε Tau (Айн)", 67.154, 19.180, 44.9, 4900, 12], ["θ¹ Tau", 67.144, 15.962, 47.3, 4980, 11], ["θ² Tau", 67.166, 15.871, 46.1, 7880, 4],
  ["κ¹ Tau", 66.342, 22.294, 47.2, 8200, 2.8], ["71 Tau", 66.586, 15.618, 49.1, 7300, 3], ["υ Tau", 66.577, 22.813, 47.1, 7400, 2.7], ["90 Tau", 69.539, 12.511, 47.1, 8300, 2], ["δ³ Tau", 66.372, 17.928, 45.5, 8500, 2.1], ["ρ Tau", 68.462, 14.844, 48.5, 7700, 1.8]];
const HY_V = 46.0, PCY = 1.0227e-6, K474 = 4.74047;   // км/с; 1 км/с = 1.0227×10⁻⁶ пк/жил; v_t (км/с) = 4.74·μ(″/жил)·d(пк)
MODES.m05 = { title: "Нээлттэй бөөгнөрөл", scene: { unit: C.PC, sun: false, sky: { mw: 0.5 }, nearMax: 1e-4, clock: { show: true, rate: 0 }, bloom: 1 }, make(S, X) {
  const T = S.T, V3 = (a) => new T.Vector3(a[0], a[1], a[2]), cdir = V3(eqv(97.29, 6.86)).normalize(), cen0 = V3(eqv(66.75, 15.87, 46.75));
  dim(S.star({ k: "sun", n: "Нар", r: RSUN_PC, pos: [0, 0, 0], temp: 5772, light: false, corona: false, prio: 9 }), 0.5, 1.6);
  S.sky.constellations(true);
  const rndS = SP.rng(17), stars = HY.map((h, i) => { const o = { i, n: h[0], p0: V3(eqv(h[1], h[2], h[3])), v: cdir.clone().multiplyScalar(HY_V).add(new T.Vector3(SP.gauss(rndS), SP.gauss(rndS), SP.gauss(rndS)).multiplyScalar(0.3)), mem: true };
    o.body = dim(S.star({ k: "h" + i, n: h[0], r: RSUN_PC * h[5], pos: [o.p0.x, o.p0.y, o.p0.z], temp: h[4], light: false, corona: false, prio: 6 - i * 0.3 }), 0.45, 1.5); o.body.hi = i; return o; });
  { // Альдебаран — Гиадын урд (20 пк) орших, бөөгнөрлийн гишүүн биш од: v_r = +54.3 км/с, μ = (+63, −189) мас/жил
    const r = V3(eqv(68.98, 16.51)), e = V3(eqv(68.99, 16.51)).sub(r).normalize(), nn = V3(eqv(68.98, 16.52)).sub(r).normalize(), i = stars.length;
    const o = { i, n: "Альдебаран (α Tau)", p0: r.clone().multiplyScalar(20.4), v: r.clone().multiplyScalar(54.3).addScaledVector(e, K474 * 20.4 * 0.063).addScaledVector(nn, -K474 * 20.4 * 0.189), mem: false };
    o.body = dim(S.star({ k: "ald", n: o.n, r: RSUN_PC * 45, pos: [o.p0.x, o.p0.y, o.p0.z], temp: 3900, light: false, corona: false, prio: 7 }), 0.6, 1.6); o.body.hi = i; stars.push(o); }
  // бусад гишүүд (Пламмер, a = 2.7 пк) ба хөдөлгөөний чиглэлийн шугамууд — бүгд нэг бүлэгт, бөөгнөрлийн дундаж хурдаар зөөгдөнө
  const grp = new T.Group(); S.root.add(grp); const NS = S.lo ? 110 : 190, sp = [], d3 = [0, 0, 0];
  cloud(S, NS, 31, (o, rnd, i) => { let rr = 1e9; while (rr > 11) rr = 2.7 / Math.sqrt(Math.pow(Math.max(rnd(), 1e-4), -2 / 3) - 1); rdir(rnd, d3); const Tk = 3300 + Math.pow(rnd(), 2) * 3800, c = SP.tempRGB(Tk), k = 0.5 + rnd() * 0.7;
    o[0] = cen0.x + d3[0] * rr; o[1] = cen0.y + d3[1] * rr; o[2] = cen0.z + d3[2] * rr; o[3] = c[0] * k; o[4] = c[1] * k; o[5] = c[2] * k; o[6] = 0.1 + rnd() * 0.1; if (i < 46) sp.push([o[0], o[1], o[2]]); }, { parent: grp, gain: 1, clamp: [1.5, 5], floor: 0.6 });
  const lp = []; for (const p of sp.concat(stars.filter((o) => o.mem).map((o) => [o.p0.x, o.p0.y, o.p0.z]))) lp.push(p, [p[0] + cdir.x * 140, p[1] + cdir.y * 140, p[2] + cdir.z * 140]);
  const lines = S.line(lp, { color: "#7dd3fc", opacity: 0.22, segments: true, parent: grp }); lines.frustumCulled = false;
  const ald = stars[stars.length - 1], aLine = S.line([[0, 0, 0], [1, 0, 0]], { color: "#fb7185", opacity: 0.4 }); aLine.frustumCulled = false;
  let t = 0, sel = stars[0], done = new Map(), cp = null, flagged = new Set();
  const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), cNow = new T.Vector3(), cpPos = new T.Vector3();
  S.mark(() => sel.body.pos, "▼", { color: "#7dd3fc" }); S.mark(() => (cp ? cpPos : null), "✕ Нийлэх цэг", { color: "#f472b6" });
  function place() {
    for (const o of stars) o.body.pos.copy(o.p0).addScaledVector(o.v, PCY * t);
    grp.position.copy(cdir).multiplyScalar(HY_V * PCY * t); cNow.copy(cen0).add(grp.position);
    v1.copy(ald.v).normalize(); setLine(aLine, 0, ald.body.pos.x, ald.body.pos.y, ald.body.pos.z); setLine(aLine, 1, ald.body.pos.x + v1.x * 140, ald.body.pos.y + v1.y * 140, ald.body.pos.z + v1.z * 140);
    lines.visible = aLine.visible = !!X.p.lines; S.V.wake();
  }
  // одны «ажиглалт»: байрлал r̂, хувийн хөдөлгөөн μ (″/жил) ба чиглэл m̂ (тэнгэрийн хавтгайд), харах шугамын хурд v_r
  function observe(o) {
    const p = o.body.pos, d = p.length(), r = p.clone().multiplyScalar(1 / d), vr = o.v.dot(r), vt = o.v.clone().addScaledVector(r, -vr), vtl = vt.length(), m = vt.multiplyScalar(1 / vtl), e = 0.12 * D2R * nz(o.i, 21);
    v1.crossVectors(r, m); m.multiplyScalar(Math.cos(e)).addScaledVector(v1, Math.sin(e)).normalize();
    return { o, r, m, mu: vtl / (K474 * d) * (1 + 0.008 * nz(o.i, 22)), vr: vr + 0.2 * nz(o.i, 23), d };
  }
  const pole = (a, out) => out.crossVectors(a.r, a.m).normalize();
  // нийлэх цэг: од бүрийн хувийн хөдөлгөөний их тойргийн туйл n = r̂ × m̂; бүх их тойргийн огтлолцол c ⟂ n_i (хос бүрийн n_i × n_j-ийн нийлбэр); хамгийн их гажсан одыг хасаж давтана
  function solveCP() {
    let use = [...done.values()]; cp = null; flagged = new Set();
    for (let pass = 0; pass < 3; pass++) {
      if (use.length < 3) return false; const c = new T.Vector3(), mm = new T.Vector3();
      for (const a of use) mm.add(a.m);
      for (let i = 0; i < use.length; i++) for (let j = i + 1; j < use.length; j++) { pole(use[i], v2); pole(use[j], v3); v1.crossVectors(v2, v3); if (v1.dot(mm) < 0) v1.negate(); c.add(v1); }
      if (c.lengthSq() < 1e-14) return false; c.normalize();
      let w = null, wv = Math.sin(2.5 * D2R); for (const a of use) { const q = Math.abs(pole(a, v2).dot(c)); if (q > wv) { wv = q; w = a; } }
      if (!w || pass === 2 || use.length <= 3) { cp = c; cpPos.copy(c).multiplyScalar(600); return true; }
      flagged.add(w.o.i); use = use.filter((a) => a !== w);
    }
    return !!cp;
  }
  const dist = (a) => { if (!cp) return null; const th = Math.acos(clamp(a.r.dot(cp), -1, 1)); return { th, vt: a.vr * Math.tan(th), d: a.vr * Math.tan(th) / (K474 * a.mu) }; };
  function table() {
    X.clearRows(); const pl = []; let tru = 0;
    for (const a of done.values()) { const q = dist(a), fl = flagged.has(a.o.i); if (q && !fl) tru += a.d; X.row([a.o.n + (fl ? " — гишүүн биш?" : ""), +(a.mu * 1e3).toFixed(1), +a.vr.toFixed(1), q ? +(q.th * R2D).toFixed(1) : "—", q ? +q.vt.toFixed(1) : "—", q ? +q.d.toFixed(1) : "—"]); if (q && !fl) pl.push([a.o.i + 1, +q.d.toFixed(1)]); }
    X.plotSet(0, pl); const ds = pl.map((p) => p[1]), mean = ds.length ? ds.reduce((s, q) => s + q, 0) / ds.length : 0; X.chartCfg({ lines: mean ? [{ y: +mean.toFixed(1), n: "Дундаж " + mean.toFixed(1) + " пк", c: "#e11d48" }] : [] });
    return { mean, n: ds.length, tru: ds.length ? tru / ds.length : 0, sd: ds.length > 1 ? Math.sqrt(ds.reduce((s, q) => s + (q - mean) * (q - mean), 0) / (ds.length - 1)) : 0 };
  }
  function card() { const a = done.get(sel.i), q = a && dist(a); S.card("<h5>" + esc(sel.n) + "</h5><table><tr><td>Хувийн хөдөлгөөн μ</td><td>" + (a ? fmt.num(a.mu * 1e3, 4) + " мас/жил" : "хэмжээгүй") + "</td></tr><tr><td>Харах шугамын хурд</td><td>" + (a ? a.vr.toFixed(1) + " км/с" : "—") + "</td></tr><tr><td>Нийлэх цэг хүртэл θ</td><td>" + (q ? (q.th * R2D).toFixed(1) + "°" : "—") + "</td></tr><tr><td>Зай d</td><td>" + (q ? fmt.num(q.d, 3) + " пк" : "—") + "</td></tr></table><small>" + (sel.mem ? "Гиадын гишүүн од" : "Улаан аварга — Гиадын чиглэлд харагдана") + "</small>"); }
  function pick(b) { if (!b || b.hi == null) return false; sel = stars[b.hi]; X.setParam("st", sel.i); card(); return true; }
  function setView(sec) {
    if (X.p.view === "side") { v1.crossVectors(cNow, cdir).normalize(); S.frame({ center: [cNow.x * 0.5 + cdir.x * 25, cNow.y * 0.5 + cdir.y * 25, cNow.z * 0.5 + cdir.z * 25], w: 120, h: 70, dir: [v1.x, v1.y + 0.35, v1.z] }, sec || 0); }
    else { v1.copy(cNow).normalize().add(cdir).normalize(); S.view({ pos: [v1.x * 0.02, v1.y * 0.02, v1.z * 0.02], target: [v1.x * 30, v1.y * 30, v1.z * 30] }, sec || 0); }
  }
  S.nav.onPick = (b) => { if (pick(b) && X.p.view === "sun") return false; }; S.nav.onSelect = (b) => { pick(b); };
  S.clock.text = () => (t < 1 ? "Одоо (2000 он)" : "+" + fmt.num(Math.round(t), 4) + " жил");
  return {
    goal: "Үхрийн ордын «V» хэлбэрийг үүсгэдэг <b>Гиад</b> бол хамгийн ойрын нээлттэй бөөгнөрөл. Одод нь сансарт <b>зэрэгцээ</b> хөдөлдөг ч хэтийн төлөвийн улмаас тэнгэрт нэг <b>нийлэх цэг</b> рүү чиглэж харагдана. Оддын хувийн хөдөлгөөн, харах шугамын хурдыг хэмжиж, нийлэх цэгийг олоод бөөгнөрлийн <b>зайг</b> тодорхойлно — сансрын зайн шатны анхны гишгүүр.",
    kit: ["Гиадын 11 тод од (бодит координат, зай) ба " + NS + " бүдэг гишүүн", "Альдебаран — урд талын гишүүн биш од", "Астрометр: хувийн хөдөлгөөн μ (±1%), чиглэл (±0.1°)", "Спектрограф: харах шугамын хурд (±0.2 км/с)", "Бодит одот тэнгэр, одны ордын шугамууд"],
    theory: "Бөөгнөрлийн бүх од ижил хурдтай <b>v ≈ 46 км/с</b> зэрэгцээ хөдөлнө. Төмөр замын зэрэгцээ төмрүүд алсад нийлж харагддаг шиг оддын хувийн хөдөлгөөний шугамууд тэнгэрт нэг цэгт огтлолцоно.<br>Од ба нийлэх цэгийн хоорондох өнцөг θ бол: харах шугамын хурд <b>v<sub>r</sub> = v·cos θ</b>, хөндлөн хурд <b>v<sub>t</sub> = v·sin θ = v<sub>r</sub>·tan θ</b>.<br>Хөндлөн хурд ба хувийн хөдөлгөөн: v<sub>t</sub> = 4.74·μ·d (км/с; μ — ″/жил, d — пк). Иймээс <b>d = v<sub>r</sub>·tan θ / (4.74·μ)</b>.<br>Гиад: v<sub>r</sub> ≈ 39 км/с, θ ≈ 31°, μ ≈ 0.108 ″/жил → d ≈ 46 пк. Hipparcos хиймэл дагуулын параллакс: 46.3 пк.",
    safety: "Тод 11 одны координат, зай Hipparcos каталогийн утга (van Leeuwen 2007); бөөгнөрлийн доторх хурдны тархалтыг 0.3 км/с гэж авсан. Бүдэг гишүүдийг Пламмерын тархалтаар үүсгэсэн. Одод шулуун замаар жигд хөдөлнө гэж үзсэн (хэдэн сая жилд галактикийн таталцал замыг муруйлгана). Хөдөлгөөний шугамыг 140 пк урттай зурсан.",
    steps: ["Нарнаас харж хөдөлгөөний шугамууд Орионы зүүн талд нэг цэг рүү нийлж буйг ажигла.", "Од сонгож «Одыг хэмжих» дар; «Дараагийн од» товчоор дор хаяж 5 од хэмж.", "«Нийлэх цэгийг олох» дарж θ өнцөг, зайг тооцоол.", "Альдебараныг хэмжиж яагаад «гишүүн биш» гэж гарсныг тайлбарла.", "Харах байрлалыг «Хажуугаас» болгож шугамууд үнэндээ зэрэгцээ болохыг шалга.", "Цагийг хурдасгаж бөөгнөрөл холдон нийлэх цэг рүү агшихыг ажигла."],
    params: [
      { k: "view", n: "Харах байрлал", opts: [["sun", "Нарнаас (тэнгэрт)"], ["side", "Хажуугаас (3D)"]], v: "sun" },
      { k: "st", n: "Од", opts: stars.map((o) => [o.i, o.n]), v: 0 },
      { k: "speed", n: "Цагийн хурд", opts: SPD([5000, 0, 20000, 100000], "жил/с"), v: 5000 },
      { k: "lines", n: "Хөдөлгөөний чиглэлийн шугам", bool: true, v: true },
    ],
    actions: [{ k: "meas", n: "Одыг хэмжих", pri: true, icon: "plus" }, { k: "next", n: "Дараагийн од", icon: "arrow" }, { k: "cp", n: "Нийлэх цэгийг олох", icon: "check" }],
    chart: { x: "Одны дугаар", y: "Зай d, пк", type: "scatter", series: [{ n: "Гиадын од", c: "#2563eb" }] },
    cols: ["Од", "μ, мас/жил", "v_r, км/с", "θ, °", "v_t, км/с", "d, пк"],
    reset() { t = 0; done = new Map(); cp = null; flagged = new Set(); sel = stars[+X.p.st] || stars[0]; place(); setView(0); X.plotSet(0, []); X.chartCfg({ lines: [] }); S.card(null); },
    onParam(k, v) { if (k === "view") { setView(0); if (v === "side") X.step(4); } else if (k === "st") { sel = stars[+v] || stars[0]; card(); } else if (k === "lines") place(); else if (k === "speed" && +v >= 20000) X.step(5); },
    onAction(k) {
      if (k === "next") { let i = sel.i; for (let j = 1; j <= stars.length; j++) { const q = (sel.i + j) % stars.length; if (!done.has(q)) { i = q; break; } } sel = stars[i]; X.setParam("st", i); card(); return; }
      if (k === "meas") { done.set(sel.i, observe(sel)); if (cp) solveCP(); table(); card(); X.step(0); if (done.size >= 5) X.step(1); if (!sel.mem && cp) X.step(3); return; }
      if (!solveCP()) { table(); X.note("Нийлэх цэгийг олохын тулд дор хаяж 3 од хэмжинэ үү."); return; }
      const st = table(), eq = three2eq(cp.x, cp.y, cp.z); X.step(2); card(); if (flagged.size) X.step(3);
      X.result("<b>Нийлэх цэг:</b> α ≈ " + fmt.num(eq[0], 4) + "°, δ ≈ " + (eq[1] >= 0 ? "+" : "−") + fmt.num(Math.abs(eq[1]), 2) + "° (Hipparcos: 97.3°, +6.9°). " + st.n + " гишүүн одны дундаж зай <b>d = " + fmt.num(st.mean, 3) + " ± " + fmt.num(st.sd, 2) + " пк</b> (" + fmt.num(st.mean * 3.2616, 3) + " гэрлийн жил). Загварын жинхэнэ дундаж зай хэмжсэн агшинд " + fmt.num(st.tru, 3) + " пк" + (t > 3000 ? " — цаг +" + fmt.num(Math.round(t), 3) + " жил урагшилсан тул бөөгнөрөл өнөөдрийн 46.3 пк-ээс холдсон" : " (Hipparcos-ийн параллаксаар 46.3 пк)") + "." + (flagged.size ? " Альдебараны хөдөлгөөний чиглэл нийлэх цэгийг заахгүй — тэр Гиадын гишүүн биш, 20 пк зайд урд нь оршдог." : "") + " Гиадын зайгаар гол дарааллын гэрэлтэлтийг тохируулж, бусад бөөгнөрөл, цаашлаад галактикийн зайг хэмждэг.");
    },
    tick(dt) { const r = +X.p.speed; if (!r || t >= 2.5e6) return; t = Math.min(t + Math.min(dt, 0.1) * r, 2.5e6); place(); },
    read() { const a = done.get(sel.i), q = a && dist(a); return [["Сонгосон од", sel.n], ["Хувийн хөдөлгөөн μ", a ? fmt.num(a.mu * 1e3, 4) : "—", "мас/жил"], ["Харах шугамын хурд", a ? a.vr.toFixed(1) : "—", "км/с"], ["θ (нийлэх цэг хүртэл)", q ? (q.th * R2D).toFixed(1) : "—", "°"], ["Зай d", q ? fmt.num(q.d, 3) : "—", "пк"], ["Хэмжсэн од", done.size + " / " + stars.length]]; },
    busy: () => false,
    snap: () => ({ t: Math.round(t), sel: sel.i }), load(s) { if (Number.isFinite(s.t)) { t = clamp(s.t, 0, 2.5e6); place(); } if (stars[s.sel]) sel = stars[s.sel]; },
  };
} };

/* ======================= m06 — Галактик хоорондын орон зай: Лайман-α «ой» ======================= */
const H0 = 70, LYA = 1215.67;   // Хабблын тогтмол (км/с/Мпк); устөрөгчийн Лайман-α шугам (Å)
const NBAR = 0.25;              // орчлонгийн барионы дундаж нягт ≈ 0.25 атом/м³ (Planck 2018: Ω_b·h² = 0.0224)
MODES.m06 = { title: "Галактик хоорондын орон зай", scene: { unit: MPC, sky: false, sun: false, nearMax: 0.01, far: 30000, clock: { show: false, rate: 0 }, bloom: 1 }, make(S, X) {
  const T = S.T, lo = S.lo; deepSky(S, 5000, 1500, 71);
  // сансрын тор. Эхлээд гурван квазарын харах шугамыг сонгож, шугам бүрийг 5–7 утаслаг огтлохоор байрлуулна; дараа нь зангилаануудыг ойрын хөршүүдтэй нь холбож торыг гүйцээнэ.
  const rnd = SP.rng(23), nodes = [], segs = [], walls = [], seen = new Set(), qs = [], dst = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  [[0.82, 0.2, -0.54, 262, 6], [-0.47, 0.3, -0.83, 240, 5], [-0.6, -0.27, 0.75, 251, 7]].forEach((c, i) => {
    const l = Math.hypot(c[0], c[1], c[2]), u = [c[0] / l, c[1] / l, c[2] / l], D = c[3], f = [0, 0, 0]; qs.push({ i, u, D, z: H0 * D / CKM, n: "Квазар " + "ABC"[i], pos: [u[0] * D, u[1] * D, u[2] * D] });
    for (let j = 0; j < c[4]; j++) { const s = 16 + (D - 44) * (j + 0.25 + 0.5 * rnd()) / c[4]; rdir(rnd, f); const pr = 0.7 * (f[0] * u[0] + f[1] * u[1] + f[2] * u[2]); f[0] -= pr * u[0]; f[1] = (f[1] - pr * u[1]) * 0.6; f[2] -= pr * u[2]; const fl = Math.hypot(f[0], f[1], f[2]), l1 = 28 + 34 * rnd(), l2 = 28 + 34 * rnd();
      const a = [u[0] * s - f[0] / fl * l1, u[1] * s - f[1] / fl * l1, u[2] * s - f[2] / fl * l1], b = [u[0] * s + f[0] / fl * l2, u[1] * s + f[1] / fl * l2, u[2] * s + f[2] / fl * l2]; nodes.push(a, b); seen.add((nodes.length - 2) + "-" + (nodes.length - 1)); segs.push([a, b, l1 + l2, 4 + 44 * Math.pow(rnd(), 1.6)]); } });
  { let tries = 0; while (nodes.length < 50 && tries++ < 4000) { const p = [(rnd() * 2 - 1) * 170, (rnd() * 2 - 1) * 105, (rnd() * 2 - 1) * 170]; if (Math.hypot(p[0], p[1], p[2]) > 30 && nodes.every((q) => dst(p, q) > 42)) nodes.push(p); } }
  nodes.forEach((p, i) => { const nb = nodes.map((q, j) => [j, dst(p, q)]).filter((e) => e[0] !== i && e[1] > 8).sort((a, b) => a[1] - b[1]).slice(0, 3);
    nb.slice(0, 2).forEach((e) => { const id = Math.min(i, e[0]) + "-" + Math.max(i, e[0]); if (!seen.has(id) && e[1] < 120) { seen.add(id); segs.push([p, nodes[e[0]], e[1], 8 + 22 * rnd()]); } });
    if (i % 2 === 0) { const b = nodes[nb[0][0]], c = nodes[nb[2][0]], e1 = [b[0] - p[0], b[1] - p[1], b[2] - p[2]], e2 = [c[0] - p[0], c[1] - p[1], c[2] - p[2]], n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], nl = Math.hypot(n[0], n[1], n[2]);
      const d00 = e1[0] * e1[0] + e1[1] * e1[1] + e1[2] * e1[2], d01 = e1[0] * e2[0] + e1[1] * e2[1] + e1[2] * e2[2], d11 = e2[0] * e2[0] + e2[1] * e2[1] + e2[2] * e2[2], den = d00 * d11 - d01 * d01;
      if (nl > 300 && den > 1) walls.push({ a: p, e1, e2, n: [n[0] / nl, n[1] / nl, n[2] / nl], d00, d01, d11, inv: 1 / den }); } });
  const cum = []; let tot = 0; for (const s of segs) { tot += s[2]; cum.push(tot); }
  // хэт нягтрал δ = ρ/ρ̄ − 1 (утаслаг: σ = 2 Мпк, оргил δ = 4…48; зангилаа: σ = 5.5 Мпк; хана: σ = 2 Мпк)
  function delta(x, y, z) {
    let d = 0;
    for (const s of segs) { const a = s[0], b = s[1], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], u = clamp((px * bx + py * by + pz * bz) / (s[2] * s[2]), 0, 1), ex = px - bx * u, ey = py - by * u, ez = pz - bz * u, r2 = ex * ex + ey * ey + ez * ez; if (r2 < 70) d += s[3] * Math.exp(-r2 / 8); }
    for (const q of nodes) { const r2 = (x - q[0]) * (x - q[0]) + (y - q[1]) * (y - q[1]) + (z - q[2]) * (z - q[2]); if (r2 < 500) d += 120 * Math.exp(-r2 / 60.5); }
    for (const w of walls) { const px = x - w.a[0], py = y - w.a[1], pz = z - w.a[2], h = px * w.n[0] + py * w.n[1] + pz * w.n[2]; if (h > 7 || h < -7) continue; const p1 = px * w.e1[0] + py * w.e1[1] + pz * w.e1[2], p2 = px * w.e2[0] + py * w.e2[1] + pz * w.e2[2], u = (w.d11 * p1 - w.d01 * p2) * w.inv, v = (w.d00 * p2 - w.d01 * p1) * w.inv; if (u >= 0 && v >= 0 && u + v <= 1) d += 2.5 * Math.exp(-h * h / 8); }
    return d - 0.85;
  }
  { const d = [0, 0, 0];   // галактикууд (цэг бүр нэг галактик)
    cloud(S, lo ? 12000 : 40000, 29, (o, r) => { const u = r(); let x, y, z, red = 0.25;
      if (u < 0.55) { const w = r() * tot; let k = 0; while (cum[k] < w) k++; const s = segs[k], t = r(), sg = 1.3 + 2 * Math.abs(Math.sin(6.3 * t + k)); x = lerp(s[0][0], s[1][0], t) + SP.gauss(r) * sg; y = lerp(s[0][1], s[1][1], t) + SP.gauss(r) * sg; z = lerp(s[0][2], s[1][2], t) + SP.gauss(r) * sg; }
      else if (u < 0.8) { const q = nodes[Math.floor(r() * nodes.length)], sg = 2 + 4.5 * r(); x = q[0] + SP.gauss(r) * sg; y = q[1] + SP.gauss(r) * sg; z = q[2] + SP.gauss(r) * sg; red = 0.7; }
      else if (u < 0.93 && walls.length) { const w = walls[Math.floor(r() * walls.length)]; let a = r(), b = r(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const h = SP.gauss(r) * 2; x = w.a[0] + w.e1[0] * a + w.e2[0] * b + w.n[0] * h; y = w.a[1] + w.e1[1] * a + w.e2[1] * b + w.n[1] * h; z = w.a[2] + w.e1[2] * a + w.e2[2] * b + w.n[2] * h; red = 0.15; }
      else { x = (r() * 2 - 1) * 190; y = (r() * 2 - 1) * 130; z = (r() * 2 - 1) * 190; }
      const k = 0.5 + Math.pow(r(), 3) * 1.6, w = r() < red; o[0] = x; o[1] = y; o[2] = z; o[3] = k; o[4] = k * (w ? 0.8 : 0.88); o[5] = k * (w ? 0.55 : 1.1); o[6] = 0.35 + Math.pow(r(), 4) * 1.1; rdir(r, d); }, { gain: lo ? 0.9 : 0.7, clamp: [1.1, 5], floor: 0.6 }); }
  const gas = S.puffs({ n: lo ? 110 : 300, seed: 37, gain: 0.55, fade: [0.2, 1.2], at: (i, r) => { if (r() < 0.25) { const q = nodes[Math.floor(r() * nodes.length)]; return { p: [q[0] + SP.gauss(r) * 2, q[1] + SP.gauss(r) * 2, q[2] + SP.gauss(r) * 2], s: 13 + r() * 9, c: "#ff5c7a", a: 0.07 + r() * 0.05 }; }
    const w = r() * tot; let k = 0; while (cum[k] < w) k++; const s = segs[k], t = r(); return { p: [lerp(s[0][0], s[1][0], t) + SP.gauss(r) * 1.5, lerp(s[0][1], s[1][1], t) + SP.gauss(r) * 1.5, lerp(s[0][2], s[1][2], t) + SP.gauss(r) * 1.5], s: 9 + r() * 8, c: "#5b6cf0", a: 0.05 + r() * 0.05 }; } });
  anchor(S, "mw", "Сүүн зам (ажиглагч)", [0, 0, 0], 0.6, "#bcd0ff", 9);
  for (const q of qs) { q.body = dim(S.star({ k: "q" + q.i, n: q.n + " (z = " + q.z.toFixed(3) + ")", r: 1e-9, pos: q.pos, temp: 15000, light: false, corona: false, prio: 8 - q.i }), 0.6, 1.8, 3); q.beam = S.line([[0, 0, 0], q.pos], { color: "#fbbf24", opacity: 0.65 }); q.beam.frustumCulled = false; }
  nodes.map((p, i) => [i, Math.hypot(p[0], p[1], p[2])]).sort((a, b) => a[1] - b[1]).slice(1, 6).forEach((e, j) => anchor(S, "n" + j, "Галактикийн бөөгнөрөл " + (j + 1), nodes[e[0]], 6, "#ffd9a0", 3));
  { let best = null, bv = 1e9; for (let i = 0; i < 300; i++) { const p = [(rnd() * 2 - 1) * 110, (rnd() * 2 - 1) * 70, (rnd() * 2 - 1) * 110]; let m = 1e9; for (const q of nodes) m = Math.min(m, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); const v = delta(p[0], p[1], p[2]) - m * 0.01; if (v < bv) { bv = v; best = p; } } S.target({ k: "void", n: "Хоосон орон зай (войд)", pos: best, r: 12 }); }
  const cloudT = S.target({ k: "abs", n: "Сонгосон шингээгч үүл", pos: [0, 0, 0], r: 5 });
  let q = qs[0], spec = null, recs = [], marks = [], lastCam = "";
  const v1 = new T.Vector3();
  // спектр: харах шугамын дагуух саармаг устөрөгчийн оптик зузаан τ(v), v = H₀·s; n_HI ∝ (1+δ)^1.5 (фотоионжилтын тэнцвэр), Доплерийн өргөн b = 35 км/с
  function spectrum(q) {
    const ds = 0.25, nS = Math.ceil(q.D / ds), w = new Float32Array(nS); for (let j = 0; j < nS; j++) { const s = (j + 0.5) * ds; w[j] = s < 6 ? 0 : Math.pow(Math.max(0.02, 1 + delta(q.u[0] * s, q.u[1] * s, q.u[2] * s)), 1.5); }
    const NV = 540, vmax = H0 * q.D * 1.1, lam = [], F = [], Tr = [], lq = LYA * (1 + q.z);
    for (let k = 0; k < NV; k++) { const v = (k * vmax) / (NV - 1), jc = Math.round(v / H0 / ds); let tau = 0; for (let j = Math.max(0, jc - 9); j <= Math.min(nS - 1, jc + 9); j++) { const dv = v - H0 * (j + 0.5) * ds; tau += w[j] * Math.exp(-dv * dv / 1225); }
      tau *= 0.0042; const l = LYA * (1 + v / CKM), c = 1 + 1.6 * Math.exp(-Math.pow((l - lq) / 4.5, 2)); lam.push(l); Tr.push(Math.exp(-tau)); F.push(c * Math.exp(-tau) * (1 + 0.012 * nz(k, q.i + 3))); }
    return { lam, F, Tr, dl: lam[1] - lam[0] };
  }
  function findLine(l0) {
    const { lam, Tr, dl } = spec; let i0 = -1, m = 1; for (let i = 1; i < lam.length - 1; i++) if (Math.abs(lam[i] - l0) <= 0.85 && Tr[i] < m) { m = Tr[i]; i0 = i; }
    if (i0 < 0 || m > 0.88 || Tr[i0 - 1] < m || Tr[i0 + 1] < m) return null;
    let a = i0, b = i0; while (a > 0 && Tr[a] < 0.97 && Tr[a - 1] >= Tr[a] - 1e-4) a--; while (b < lam.length - 1 && Tr[b] < 0.97 && Tr[b + 1] >= Tr[b] - 1e-4) b++;
    let W = 0; for (let i = a; i <= b; i++) W += (1 - Tr[i]) * dl; const z = lam[i0] / LYA - 1; return { lam: lam[i0], z, cz: CKM * z, d: CKM * z / H0, W, sat: m < 0.12 };
  }
  function strongest() { const { lam, Tr } = spec; let bi = 10; for (let i = 5; i < lam.length - 5; i++) { if (Tr[i] < Tr[bi]) bi = i; if (Tr[i] < Tr[i - 1] && Tr[i] <= Tr[i + 1] && Tr[i] < 0.7) return lam[i]; } return lam[bi]; }   // хамгийн ойрын гүн шугам
  const cursor = () => X.chartCfg({ lines: [{ x: +X.p.lam, n: "Заагч", c: "#e11d48" }].concat(recs.map((r) => ({ x: r.lam, n: "№" + r.k, c: "#16a34a" }))) });
  function setQ(first) {
    q = qs.find((e) => e.i === +X.p.qso) || qs[0]; for (const e of qs) e.beam.visible = e === q; spec = spectrum(q); for (const m of marks) m.remove(); marks = []; recs = []; X.clearRows();
    X.plotSet(0, spec.lam.map((l, i) => [+l.toFixed(2), +spec.F[i].toFixed(3)])); X.setParam("lam", +strongest().toFixed(1)); cursor();
    if (first !== false) S.frame({ center: [q.pos[0] / 2, q.pos[1] / 2, q.pos[2] / 2], w: 430, h: 290, dir: [0.25, 0.55, 1] }, 0); card(null);
  }
  function card(r) { S.card("<h5>" + esc(q.n) + "</h5><table><tr><td>Улаан шилжилт z</td><td>" + q.z.toFixed(4) + "</td></tr><tr><td>Зай (Хабблын хуулиар)</td><td>" + fmt.num(q.D, 3) + " Мпк</td></tr><tr><td>Лайман-α цацрал</td><td>" + (LYA * (1 + q.z)).toFixed(1) + " Å</td></tr><tr><td>Бүртгэсэн шингээлт</td><td>" + recs.length + "</td></tr>" + (r ? "<tr><td>Сүүлийн үүл</td><td>" + fmt.num(r.d, 3) + " Мпк, lg N = " + r.lgN.toFixed(1) + "</td></tr>" : "") + "</table><small>Шар шугам — квазарын гэрлийн зам; ногоон тэмдэг — шингээгч хийн үүл</small>"); }
  function env() { camPos(S, v1); const d = delta(v1.x, v1.y, v1.z), n = NBAR * Math.max(0.05, 1 + d), Tk = d < 3 ? 1e4 * Math.pow(Math.max(0.1, 1 + d), 0.6) : Math.min(5e7, 1e5 * Math.pow(d / 3, 1.5)); return { d, n, Tk, s: d < 0.5 ? "хоосон орон зай (войд)" : d < 8 ? "утаслагийн зах" : d < 70 ? "утаслаг (дулаан-халуун хий)" : "галактикийн бөөгнөрөл" }; }
  return {
    goal: "Галактикуудын хоорондох орон зай хоосон биш: орчлонгийн энгийн материйн <b>талаас илүү нь</b> тэнд — маш сийрэг устөрөгчийн «сансрын тор» хэлбэрээр оршдог. Алсын <b>квазарын</b> гэрэл энэ хийг нэвтлэхдээ Лайман-α шугамд шингэж, спектрт нь «ой» мэт олон шингээлтийн шугам үлдээнэ. Шугам бүрийн улаан шилжилтээс хийн үүлийн <b>зайг</b>, гүнээс <b>баганын нягтыг</b> хэмжиж, утаслаг бүтэцтэй тулгана.",
    kit: ["Сансрын торны 3D загвар (380 × 260 × 380 Мпк): 50 зангилаа, утаслаг, хана, войд", "3 квазар (z ≈ 0.05–0.06) ба тэдгээрийн харах шугам", "Хэт ягаан туяаны спектрограф (1216–1300 Å)", "Долгионы уртын заагч, шугамын эквивалент өргөн хэмжигч", "Камерын байрлал дахь хийн нягт, температурын зонд"],
    theory: "Саармаг устөрөгч <b>λ₀ = 1215.67 Å</b> (Лайман-α) фотоныг шингээнэ. z улаан шилжилттэй үүл квазарын спектрт <b>λ = λ₀·(1 + z)</b> дээр шингээлт үүсгэнэ → z = λ/λ₀ − 1.<br>Хабблын хууль: <b>d = c·z / H₀</b> (H₀ = 70 км/с/Мпк; z ≪ 1 үед).<br>Шугамын эквивалент өргөн W (Å)-ээс баганын нягт (шугаман муж): <b>N<sub>HI</sub> = 1.84×10¹⁴·W см⁻²</b>. Ханасан (ёроол нь тэг хүрсэн) шугамд энэ нь доод хязгаар.<br>Галактик хоорондын хий бараг бүрэн ионжсон (саармаг хэсэг ≈ 10⁻⁵), дундаж нягт <b>≈ 0.25 атом/м³</b>; утаслагт 10–100 дахин нягт, 10⁵–10⁷ K («дулаан-халуун» орчин); войдод дунджаас 5–10 дахин сийрэг.",
    safety: "Сансрын тор санамсаргүй үүсгэсэн загвар (бодит галактикийн байрлал биш), квазарууд загварынх. Үүлийн өөрийн хөдөлгөөнийг (±300 км/с) тооцоогүй, шингээлтийг n<sub>HI</sub> ∝ (1 + δ)<sup>1.5</sup> хамаарлаар тооцсон. Хийн үүлийг (нил ягаан, улаан) нүдэнд харагдахаар тодруулсан — бодитоор тэр харагдахгүй. Одоогийн орчлонд (z ≈ 0) Лайман-α шугам хэт ягаанд байдаг тул сансрын дурангаар (HST/COS) ажиглана.",
    steps: ["Спектрийн график дээр шингээлтийн гүн шугамыг олж «Долгионы уртын заагч»-ийг ёроолд нь тавь.", "«Шугамыг бүртгэх» дар: z, зай, баганын нягт хүснэгтэд орж, 3D-д ногоон тэмдэг гарна.", "Дор хаяж 4 шугам бүртгэ. Тэмдэг бүр утаслаг дээр таарч байна уу?", "«Үүл рүү нисэх» товчоор очиж зондын нягт, температурыг унш.", "«Хоосон орон зай (войд)» руу нисэж нягтыг харьцуул; спектрт войд ямар харагдах вэ?", "Өөр квазар сонгож шингээлтийн шугамын тоог харьцуул."],
    params: [
      { k: "qso", n: "Квазар", opts: qs.map((e) => [e.i, e.n + " (z = " + e.z.toFixed(3) + ")"]), v: 0 },
      { k: "lam", n: "Долгионы уртын заагч", u: "Å", min: 1216, max: 1300, step: 0.1, v: 1230 },
      { k: "gas", n: "Галактик хоорондын хий (дүрслэл)", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Шугамыг бүртгэх", pri: true, icon: "plus" }, { k: "go", n: "Үүл рүү нисэх", icon: "eye" }, { k: "home", n: "Ерөнхий харагдац", icon: "reset" }],
    chart: { x: "Долгионы урт, Å", y: "Урсгал (харьцангуй)", type: "line", series: [{ n: "Квазарын спектр", c: "#2563eb" }] },
    cols: ["№", "λ, Å", "z", "c·z, км/с", "d, Мпк", "W, Å", "lg N(HI), см⁻²"],
    reset() { setQ(); gas.mesh.visible = !!X.p.gas; },
    onParam(k, v) { if (k === "qso") setQ(); else if (k === "lam") cursor(); else if (k === "gas") { gas.mesh.visible = !!v; S.V.wake(); } },
    onAction(k) {
      if (k === "home") { S.goHome(); return; }
      if (k === "go") { if (!recs.length) { X.note("Эхлээд шингээлтийн шугам бүртгэнэ үү."); return; } S.goto(cloudT, { sec: 3, dist: 5 }); X.step(3); return; }
      const r = findLine(+X.p.lam); if (!r) { X.note("Заагчийн дор шингээлтийн шугам алга (эсвэл ёроолд нь биш) — гүн шугамын ёроолд тавина уу."); return; }
      if (recs.some((e) => Math.abs(e.lam - r.lam) < 0.3)) { X.note("Энэ шугамыг аль хэдийн бүртгэсэн."); return; }
      r.k = recs.length + 1; r.lgN = Math.log10(1.84e14 * r.W); r.pos = new T.Vector3(q.u[0] * r.d, q.u[1] * r.d, q.u[2] * r.d); recs.push(r); cloudT.pos.copy(r.pos);
      marks.push(S.mark(r.pos, "◆ №" + r.k + " · " + fmt.num(r.d, 3) + " Мпк", { color: "#4ade80" }));
      X.row([r.k, +r.lam.toFixed(2), +r.z.toFixed(5), Math.round(r.cz), +r.d.toFixed(1), +r.W.toFixed(2), (r.sat ? "≥ " : "") + r.lgN.toFixed(2)]); cursor(); card(r); X.step(0); X.step(1); if (recs.length >= 4) { X.step(2);
        const dz = q.z, big = recs.filter((e) => e.W > 0.3).length;
        X.result("<b>" + esc(q.n) + "-ын харах шугам:</b> " + fmt.num(q.D, 3) + " Мпк замд " + recs.length + " шингээгч үүл бүртгэв (dN/dz ≈ " + fmt.num(recs.length / dz, 2) + "), үүнээс " + big + " нь W > 0.3 Å хүчтэй шугам. Үүл бүр 3D загварт <b>утаслаг эсвэл зангилааг</b> харах шугам огтолсон цэгт таарч байна; тэдгээрийн хооронд (войд) спектр бараг шингээлтгүй. Ингэж квазарын нэг спектрээс гэрэлтдэггүй хийн тархалтыг зураглана — орчлонгийн барионы ≈ 30% нь Лайман-α «ойд», ≈ 30–40% нь утаслагийн дулаан-халуун хийд оршдог гэж үздэг."); }
    },
    tick() {},
    read() { const l = +X.p.lam, z = l / LYA - 1, e = env(), i = clamp(Math.round((l - spec.lam[0]) / spec.dl), 0, spec.lam.length - 1); return [["Заагч λ", l.toFixed(1), "Å"], ["z / зай", z.toFixed(4) + " / " + fmt.num(CKM * z / H0, 3) + " Мпк"], ["Нэвтрүүлэлт", fmt.num(spec.Tr[i] * 100, 3), "%"], ["Камерын орчин", e.s], ["Хийн нягт", fmt.num(e.n, 3), "атом/м³"], ["Хийн температур", fmt.sci(e.Tk, 2), "K"]]; },
    busy: () => false,
    snap: () => ({ n: recs.length }), load() {},
  };
} };

/* ======================= m07 — Андромеда галактик: улаан аварга мөчрийн үзүүрээр (TRGB) зай ======================= */
// McConnachie нар (2005): TRGB-ээр M31 = 785 ± 25 кпк; энд 765 кпк (μ = 24.42). M_I(TRGB) = −4.05 (Rizzi нар 2007). Урд талын шингээлт A_I = 0.12 (Schlegel нар 1998, E(B−V) = 0.062).
const M31D = 765, MU31 = 5 * Math.log10(M31D * 100), MTRGB = -4.05, AI_FG = 0.12, R31 = 22, I31 = 77 * D2R;
// түлхүүр, нэр, дотоод тоосны шингээлт A_I, давхцлын коэфф., залуу/AGB оддын хольц
const F31 = [["halo", "Одон хүрээ: бага тэнхлэгийн дагуу 20 кпк", 0, 1, 0], ["disc", "Гадна диск: их тэнхлэгийн дагуу 14 кпк", 0.22, 1.6, 0.12], ["core", "Төвийн орчим: товгор, 3 кпк", 0.42, 3.2, 0.2]];
MODES.m07 = { title: "Андромеда галактик", scene: { unit: KPC, sky: false, sun: false, nearMax: 0.02, far: 30000, clock: { show: false, rate: 0 }, bloom: 0.9 }, make(S, X) {
  const T = S.T, lo = S.lo; deepSky(S, 6000, 1700, 81);
  const U = [0, Math.cos(I31), Math.sin(I31)], E2 = [0, Math.sin(I31), -Math.cos(I31)], mwP = [U[0] * M31D, U[1] * M31D, U[2] * M31D];   // U — Дэлхий рүү чиглэл; E2 — тэнгэрийн хавтгай дахь бага тэнхлэг
  const g31 = S.galaxy({ type: "spiral", r: R31, n: lo ? 16000 : 70000, arms: 2, wind: 3.8, bulge: 0.1, thick: 0.03, seed: 31, gain: lo ? 0.42 : 0.4 }); { const cu = g31.core && g31.core.material && g31.core.material.uniforms; if (cu && cu.uK) cu.uK.value *= 0.45; }   // kit-ийн цөмийн гэрэл lo горимд хэт цайрдаг
  { const d = [0, 0, 0]; cloud(S, lo ? 2500 : 8000, 33, (o, r) => { rdir(r, d); const rr = 4 + 70 * Math.pow(r(), 2.6), k = 0.25 + r() * 0.35; o[0] = d[0] * rr; o[1] = d[1] * rr * 0.6; o[2] = d[2] * rr; o[3] = k; o[4] = k * 0.55; o[5] = k * 0.32; o[6] = 0.1 + r() * 0.1; }, { gain: 0.8, clamp: [1, 4], floor: 0.5 }); }
  const m31 = S.blackHole({ k: "m31", n: "Андромеда (M31)", rs: 4e-10, disk: false, prio: 9 }); m31.rExt = R31;
  S.galaxy({ type: "elliptical", r: 1.3, n: lo ? 900 : 3000, pos: [4.6, -1.6, 2.6], seed: 34 }); anchor(S, "m32", "M32", [4.6, -1.6, 2.6], 1.3, "#ffe0b0", 4);
  S.galaxy({ type: "elliptical", r: 2.8, n: lo ? 1200 : 4000, pos: [-6.5, 5.5, -4], seed: 35 }); anchor(S, "m110", "M110 (NGC 205)", [-6.5, 5.5, -4], 2.8, "#ffe0b0", 3);
  S.galaxy({ type: "barred", r: 16, n: lo ? 5000 : 16000, arms: 4, wind: 4.4, seed: 11, pos: mwP, tilt: [50, 20] }); const mw = anchor(S, "mw", "Сүүн зам (Дэлхий)", mwP, 16, "#bcd0ff", 8);
  const fp = { halo: [E2[0] * 20, E2[1] * 20, E2[2] * 20], disc: [14, 0, 0], core: [3, 0.3, 0.6] }, box = S.line([[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], { color: "#4ade80", opacity: 0.95, closed: true }), ray = S.line([[0, 0, 0], mwP], { color: "#4ade80", opacity: 0.3 }); box.frustumCulled = ray.frustumCulled = false;
  const fT = S.target({ k: "fld", n: "Зураг авах талбай", pos: [0, 0, 0], r: 3 }), fm = S.mark(() => fT.pos, "Дурангийн талбай", { color: "#4ade80" });
  const NB = 56, hist = new Float32Array(NB);   // I = 19.0 … 24.6, алхам 0.1
  let fld = F31[0], nExp = 0, nSt = 0, edge = 0, recs = [], ang = null;
  const tipTrue = () => MU31 + MTRGB + AI_FG + fld[2];
  function setField() {
    fld = F31.find((f) => f[0] === X.p.fld) || F31[0]; const p = fp[fld[0]], h = 2; fT.pos.set(p[0], p[1], p[2]);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach((c, i) => setLine(box, i, p[0] + c[0] * h, p[1] + c[1] * h * E2[1], p[2] + c[1] * h * E2[2])); setLine(ray, 0, p[0], p[1], p[2]);
    hist.fill(0); nExp = 0; nSt = 0; edge = 0; plot(); S.V.wake();
  }
  function expose() {   // нэг экспоз: I зурвасын фотометр. Улаан аварга мөчир: N(I) ∝ 10^(0.3·(I − I_үзүүр)), үзүүрээс тод талд цөөн AGB од; хэмжилтийн алдаа, бүрэн бус байдал
    const rnd = SP.rng(900 + nExp * 13 + F31.indexOf(fld) * 101), It = tipTrue(), cr = fld[3], agb = 0.03 + fld[4] * 0.5; nExp++;
    for (let i = 0; i < 1200; i++) { const u = rnd(); let I;
      if (u < 0.03) I = 19 + rnd() * 5.6; else if (u < 0.03 + agb) I = It - 0.04 - 1.3 * rnd(); else I = It + Math.log10(1 + rnd() * (Math.pow(10, 0.3 * 3.0) - 1)) / 0.3;
      if (rnd() > 1 / (1 + Math.exp((I - (24.3 - 0.45 * (cr - 1))) / 0.25))) continue;
      I += SP.gauss(rnd) * (0.03 + 0.1 * Math.pow(10, 0.4 * (I - 24))) * cr - 0.07 * (cr - 1) * rnd();
      const b = Math.floor((I - 19) / 0.1); if (b >= 0 && b < NB) { hist[b]++; nSt++; } }
    plot();
  }
  function plot() { const p = []; for (let b = 0; b < NB; b++) p.push([+(19.05 + b * 0.1).toFixed(2), hist[b]]); X.plotSet(0, nSt ? p : []); cursor(); }
  const cursor = () => X.chartCfg({ lines: [{ x: +X.p.tip, n: "Үзүүр (таны сонголт)", c: "#e11d48" }].concat(edge ? [{ x: edge, n: "Ирмэг илрүүлэгч", c: "#16a34a" }] : []) });
  function detect() {   // Собелийн ирмэг илрүүлэгч [−1, −2, 0, +2, +1] — тооллын огцом өсөлтийг (TRGB) хайна
    let bv = -1, bi = 0; for (let b = 8; b < 30; b++) { const g = (-hist[b - 2] - 2 * hist[b - 1] + 2 * hist[b + 1] + hist[b + 2]) / Math.sqrt(hist[b - 2] + hist[b - 1] + hist[b + 1] + hist[b + 2] + 4); if (g > bv) { bv = g; bi = b; } } edge = +(19.05 + bi * 0.1).toFixed(2); cursor(); }
  const dOf = (It) => { const mu = It - AI_FG - MTRGB; return { mu, d: Math.pow(10, mu / 5 + 1) / 1e3 }; };
  function setView(sec) { if (X.p.view === "earth") S.view({ pos: [mwP[0] + U[0] * 2, mwP[1] + U[1] * 2 + 0.3, mwP[2] + U[2] * 2], target: [0, 0, 0] }, sec || 0); else S.frame({ center: [0, 2, 0], w: 78, h: 50, dir: [0.2, 0.32, 1] }, sec || 0); }
  function card() { const r = recs[recs.length - 1]; S.card("<h5>Андромеда (M31)</h5><table><tr><td>Талбай</td><td>" + esc(fld[1].split(":")[0]) + "</td></tr><tr><td>Экспоз / од</td><td>" + nExp + " / " + fmt.num(nSt) + "</td></tr><tr><td>Хэмжсэн зай</td><td>" + (r ? fmt.num(r.d, 3) + " кпк" : "—") + "</td></tr><tr><td>Өнцгийн хэмжээ</td><td>" + (ang ? fmt.num(ang.a, 3) + "′ × " + fmt.num(ang.b, 3) + "′" : "—") + "</td></tr><tr><td>Диаметр / хазайлт</td><td>" + (ang && ang.D ? fmt.num(ang.D, 3) + " кпк / " + fmt.num(ang.i, 3) + "°" : "—") + "</td></tr></table><small>Ногоон хүрээ — дурангийн талбай (4 × 4 кпк)</small>"); }
  return {
    goal: "Андромеда (M31) — бидэнд хамгийн ойр том спираль галактик. Түүний зайг <b>улаан аварга мөчрийн үзүүрийн</b> (TRGB) аргаар хэмжинэ: гелий асах агшинд бүх улаан аварга бараг ижил гэрэлтэлттэй (M<sub>I</sub> = −4.05) байдаг тул оддын тооллын <b>огцом тасралт</b> нь «стандарт лаа» болно. Дараа нь өнцгийн хэмжээнээс галактикийн жинхэнэ диаметр, хазайлтыг олно.",
    kit: ["M31-ийн 3D загвар (диск 44 кпк, одон хүрээ), M32, M110 дагуулууд", "Сансрын дуран: I зурвасын камер, талбай 4 × 4 кпк", "Гэрэлтэлтийн функц N(I) — оддын тоолол", "Собелийн ирмэг илрүүлэгч", "Өнцөг хэмжигч (их, бага тэнхлэг)"],
    theory: "Бага масстай од улаан аварга мөчрөөр өгсөж, цөмийн гелий <b>гялбаагаар асах</b> агшинд хамгийн тод болно. Тэр үеийн гэрэлтэлт масс, наснаас бараг хамаарахгүй: <b>M<sub>I</sub> ≈ −4.05</b>.<br>Гэрэлтэлтийн функцэд I<sub>үзүүр</sub>-ээс тод талд од огцом цөөрнө. Зайн модуль: <b>m − M = I<sub>үзүүр</sub> − A<sub>I</sub> − M<sub>I</sub></b>, зай <b>d = 10<sup>(m − M + 5)/5</sup> пк</b>.<br>Сүүн замын тоосны шингээлт M31-ийн чиглэлд A<sub>I</sub> = 0.12. Хүрээний талбайд M31-ийн өөрийн тоос бараг үгүй; дискэнд нэмэлт шингээлт, оддын давхцал, залуу тод одод үзүүрийг бүдгэрүүлнэ.<br>Жинхэнэ диаметр: D = d·θ (θ — радиан). Дугуй дискний хазайлт: cos²i = (q² − q₀²)/(1 − q₀²), q = b/a, q₀ ≈ 0.15 (дискний зузаан).",
    safety: "Оддын тоолол статистик загвар (налуу 0.3 dex/маг, AGB оддын хольц, хэмжилтийн алдаа, бүрэн бус байдал). Жинхэнэ зайг 765 кпк гэж авсан (судалгаануудад 750–790 кпк). Экспоз бүр ≈ 1000 од нэмнэ — бодит HST-ийн зураг хэдэн арван мянган одтой. Галактикийн спираль хэв маяг ерөнхий загвар.",
    steps: ["«Одон хүрээ» талбайг сонгож «Зураг авах» товчийг 3–4 удаа дар — тоолол хуримтлагдана.", "Графикт тоолол огцом өсөж эхлэх хэмжээг олж «Үзүүрийн I хэмжээ» гулсуурыг тэнд тавь («Ирмэг илрүүлэх» туслана).", "«Зайг бүртгэх» дарж зайн модуль, зайг тооцоол.", "«Гадна диск», «Төвийн орчим» талбайд давтаж зай яагаад зөрж буйг тайлбарла.", "«Өнцгийн хэмжээг хэмжих» дарж диаметр, хазайлтыг ол.", "Харах байрлалыг «Дэлхийгээс» болгож M31 тэнгэрт ямар жижиг харагдахыг үз."],
    params: [
      { k: "view", n: "Харах байрлал", opts: [["near", "M31-ийн ойроос"], ["earth", "Дэлхийгээс (765 кпк)"]], v: "near" },
      { k: "fld", n: "Дурангийн талбай", opts: F31.map((f) => [f[0], f[1]]), v: "halo" },
      { k: "tip", n: "Үзүүрийн I хэмжээ", u: "маг", min: 19.5, max: 22.5, step: 0.01, v: 21.3 },
    ],
    actions: [{ k: "exp", n: "Зураг авах (экспоз)", icon: "eye" }, { k: "edge", n: "Ирмэг илрүүлэх", icon: "zap" }, { k: "rec", n: "Зайг бүртгэх", pri: true, icon: "plus" }, { k: "ang", n: "Өнцгийн хэмжээг хэмжих", icon: "check" }],
    chart: { x: "Харагдах хэмжээ I (баруун тийш бүдэг)", y: "Оддын тоо (0.1 маг тутам)", type: "line", series: [{ n: "Гэрэлтэлтийн функц N(I)", c: "#e11d48" }] },
    cols: ["Талбай", "Од", "I үзүүр", "A_I", "m − M", "d, кпк", "d, сая г.ж."],
    reset() { recs = []; ang = null; setField(); setView(0); expose(); card(); },
    onParam(k, v) { if (k === "fld") { setField(); expose(); card(); } else if (k === "tip") cursor(); else if (k === "view") { setView(0); if (v === "earth") X.step(5); } },
    onAction(k) {
      if (k === "exp") { if (nExp >= 12) { X.note("Энэ талбайд хангалттай экспоз авлаа."); return; } expose(); card(); if (nExp >= 3) X.step(0); return; }
      if (k === "edge") { detect(); X.step(1); X.note("Ирмэг илрүүлэгч: I ≈ " + edge.toFixed(2) + " (ногоон шугам). Гулсуураа тулгаж шалгаарай."); return; }
      if (k === "ang") { const a = 2 * Math.atan(R31 / M31D) * R2D * 60, q0 = 0.15, qq = Math.sqrt(Math.cos(I31) * Math.cos(I31) * (1 - q0 * q0) + q0 * q0), r = recs[recs.length - 1];
        ang = { a: a * (1 + 0.01 * nz(3, 1)), b: a * qq * (1 + 0.015 * nz(3, 2)) }; const q = ang.b / ang.a; ang.i = Math.acos(Math.sqrt(clamp((q * q - q0 * q0) / (1 - q0 * q0), 0, 1))) * R2D; ang.D = r ? r.d * ang.a / 60 * D2R : 0; X.step(4); card();
        X.note("Их тэнхлэг " + fmt.num(ang.a, 3) + "′ (≈ " + fmt.num(ang.a / 60, 2) + "° — бүтэн сарнаас 6 дахин том), бага тэнхлэг " + fmt.num(ang.b, 3) + "′." + (r ? "" : " Диаметрийг тооцохын тулд эхлээд зайг бүртгэнэ үү.")); return; }
      if (nSt < 800) { X.note("Эхлээд зураг авч оддын тоолол хуримтлуулна уу."); return; }
      const It = +X.p.tip, q = dOf(It); recs.push({ f: fld[0], n: fld[1].split(":")[0], It, d: q.d }); X.row([fld[1].split(":")[0], nSt, It.toFixed(2), AI_FG, q.mu.toFixed(2), Math.round(q.d), +(q.d * 3.2616e-3).toFixed(2)]); X.step(2); if (fld[0] !== "halo") X.step(3); card();
      const h = recs.filter((r) => r.f === "halo").pop(), o = recs.filter((r) => r.f !== "halo").pop();
      X.result("<b>M31 хүртэлх зай (TRGB):</b> " + (h ? "хүрээний талбайгаар I<sub>үзүүр</sub> = " + h.It.toFixed(2) + " → <b>d ≈ " + fmt.num(h.d, 3) + " кпк</b> (" + fmt.num(h.d * 3.2616e-3, 3) + " сая гэрлийн жил; McConnachie нар 2005: 785 ± 25 кпк)" : "хүрээний талбайг хэмжээгүй байна") + (o ? ". " + esc(o.n) + ": d ≈ " + fmt.num(o.d, 3) + " кпк — M31-ийн өөрийн тоосны шингээлт, оддын давхцал, тод AGB одод үзүүрийг шилжүүлж, бүдгэрүүлдэг тул TRGB-г <b>тоосгүй хүрээний талбайд</b> хэмждэг" : "") + "." + (ang && ang.D ? " Өнцгийн хэмжээ " + fmt.num(ang.a, 3) + "′ → диаметр ≈ " + fmt.num(ang.D, 3) + " кпк (Сүүн замаас том), хазайлт i ≈ " + fmt.num(ang.i, 3) + "°." : "") + " Бидний нүдэнд тусаж буй гэрэл M31-ээс 2.5 сая жилийн өмнө гарсан.");
    },
    tick() {},
    read() { const q = dOf(+X.p.tip); return [["Талбай", fld[1].split(":")[0]], ["Экспоз / од", nExp + " / " + fmt.num(nSt)], ["Үзүүр I (сонголт)", (+X.p.tip).toFixed(2), "маг"], ["Зайн модуль m − M", q.mu.toFixed(2)], ["Зай d", fmt.num(q.d, 3), "кпк"], ["Гэрлийн аялсан хугацаа", fmt.num(q.d * 3.2616e-3, 3), "сая жил"]]; },
    busy: () => false,
    snap: () => ({ n: nExp }), load(s) { if (Number.isFinite(s.n)) { let k = 0; while (nExp < Math.min(12, s.n) && k++ < 12) expose(); } },
  };
} };

/* ======================= m08 — Орон нутгийн галактикийн бүлэг: тэг хурдны гадарга ======================= */
// нэр, α°, δ°, зай (Мпк, TRGB), гелиоцентр хурд (км/с), төрөл, радиус (кпк) — NED / Karachentsev нар (2009, 2013)-ийн ойролцоо утга
const LGX = [["M31 Андромеда", 10.685, 41.269, 0.765, -300, "spiral", 22], ["M33 Гурвалжин", 23.462, 30.660, 0.86, -179, "spiral", 9], ["IC 10", 5.07, 59.30, 0.79, -348, "irregular", 1.5], ["LGS 3", 15.98, 21.88, 0.65, -287, "irregular", 0.4],
  ["IC 1613", 16.20, 2.12, 0.75, -234, "irregular", 2], ["Phoenix", 27.78, -44.44, 0.42, -21, "irregular", 0.4], ["NGC 6822", 296.24, -14.80, 0.50, -57, "irregular", 1.5], ["WLM", 0.49, -15.46, 0.93, -122, "irregular", 1.5],
  ["Cetus dSph", 6.55, -11.04, 0.78, -87, "elliptical", 0.8], ["Leo A", 149.86, 30.75, 0.80, 24, "irregular", 0.7], ["Pegasus DIG", 352.15, 14.74, 0.92, -183, "irregular", 0.8], ["Tucana dSph", 340.46, -64.42, 0.88, 194, "elliptical", 0.5],
  ["Aquarius (DDO 210)", 311.72, -12.85, 0.98, -141, "irregular", 0.5], ["Sagittarius DIG", 292.50, -17.68, 1.07, -79, "irregular", 0.6], ["UGC 4879", 139.01, 52.84, 1.36, -29, "irregular", 0.6], ["NGC 3109", 150.78, -26.16, 1.33, 403, "irregular", 3],
  ["Sextans A", 152.75, -4.69, 1.43, 324, "irregular", 1.2], ["Sextans B", 150.00, 5.33, 1.43, 301, "irregular", 1.1], ["Antlia", 151.02, -27.33, 1.35, 362, "irregular", 0.5], ["Leo P", 155.44, 18.09, 1.62, 264, "irregular", 0.3],
  ["KKR 25", 243.45, 54.37, 1.9, -65, "elliptical", 0.3], ["IC 5152", 330.67, -51.30, 1.97, 122, "irregular", 1.2], ["NGC 300", 13.72, -37.68, 2.0, 144, "spiral", 7], ["NGC 55", 3.72, -39.20, 2.1, 129, "irregular", 8],
  ["GR 8", 194.67, 14.22, 2.2, 214, "irregular", 0.4], ["UGCA 438", 351.61, -32.39, 2.2, 62, "irregular", 0.5], ["IC 4662", 266.79, -64.64, 2.44, 302, "irregular", 1.2], ["NGC 4214", 183.91, 36.33, 2.9, 291, "irregular", 3.5],
  ["NGC 2403", 114.21, 65.60, 3.2, 133, "spiral", 9], ["IC 342", 56.70, 68.10, 3.3, 31, "spiral", 12]];
// Нарны хөдөлгөөн бүлгийн төвтэй харьцуулахад: 316 км/с, l = 93°, b = −4° (Karachentsev & Makarov 1996) → экваторын чиглэл
const APEX = (() => { const l = 93 * D2R, b = -4 * D2R, g = [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)], R = [[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]];
  const e = [0, 1, 2].map((i) => R[0][i] * g[0] + R[1][i] * g[1] + R[2][i] * g[2]); return eqv(Math.atan2(e[1], e[0]) * R2D, Math.asin(e[2]) * R2D); })();
const T0 = 13800, GMPC = GM * 1e-9;   // орчлонгийн нас (сая жил); G, Мпк³/(M☉·сая жил²)
MODES.m08 = { title: "Орон нутгийн галактикийн бүлэг", scene: { unit: MPC, sky: false, sun: false, nearMax: 2e-5, far: 3000, clock: { show: false, rate: 0 }, bloom: 1 }, make(S, X) {
  const T = S.T, lo = S.lo; deepSky(S, 900, 2200, 83);
  S.galaxy({ type: "barred", r: 0.016, n: lo ? 2200 : 9000, arms: 4, wind: 4.4, seed: 11, tilt: [20, 10] });
  const mw = S.blackHole({ k: "mw", n: "Сүүн зам (Дэлхий)", rs: 4e-13, disk: false, prio: 9 }); mw.rExt = 0.016;
  const m31p = eqv(LGX[0][1], LGX[0][2], LGX[0][3]), cen = new T.Vector3(m31p[0], m31p[1], m31p[2]).multiplyScalar(0.55);   // бүлгийн массын төв: M31 рүү 0.55·d (M_MW : M_M31 ≈ 0.8)
  const gs = LGX.map((g, i) => {
    const u = new T.Vector3(...eqv(g[1], g[2])).normalize(), pos = u.clone().multiplyScalar(g[3]), R = g[6] / 1e3, o = { i, n: g[0], u, pos, D: g[3], vh: g[4] };
    o.dv = 316 * (u.x * APEX[0] + u.y * APEX[1] + u.z * APEX[2]); o.vlg = g[4] + o.dv; o.rc = pos.clone().sub(cen); o.dlg = o.rc.length(); o.rc.normalize();
    S.galaxy({ type: g[5], r: R, n: Math.round((lo ? 500 : 1800) * (i < 2 ? 4 : 1)), arms: 2, pos: [pos.x, pos.y, pos.z], seed: 400 + i * 7, dust: false, tilt: [(i * 37) % 90, (i * 53) % 70] });
    o.body = anchor(S, "g" + i, g[0], [pos.x, pos.y, pos.z], R, g[5] === "elliptical" ? "#ffe0b0" : "#bcd0ff", i < 2 ? 8 : 5 - i * 0.1); o.body.gi = i; return o; });
  S.target({ k: "cen", n: "Бүлгийн массын төв", pos: cen, r: 0.05 }); S.mark(cen, "✕", { color: "#f472b6" });
  const NG = gs.length, seg = (c) => { const l = S.line(new Array(NG * 2).fill([0, 0, 0]), { color: c, opacity: 0.9, segments: true }); l.frustumCulled = false; return l; }, red = seg("#fb7185"), blue = seg("#60a5fa");
  const rings = [[0, 1, 0], [1, 0, 0], [0, 0, 1]].map((n) => S.circle(1, { normal: n, center: [cen.x, cen.y, cen.z], color: "#f472b6", opacity: 0.55, n: 200 })); rings.forEach((r) => { r.visible = false; });
  const beam = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7dd3fc", opacity: 0.35 }); beam.frustumCulled = false;
  let sel = gs[0], done = new Map(), R0 = 0, fitR = null;
  const meas = (o) => ({ o, D: o.D * (1 + 0.03 * nz(o.i, 31)), vh: o.vh + 3 * nz(o.i, 32) });
  function derive(m) { const o = m.o, p = o.u.clone().multiplyScalar(m.D).sub(cen); m.vlg = m.vh + o.dv; m.dlg = p.length(); return m; }
  function arrows() {
    for (let i = 0; i < NG; i++) { const m = done.get(i), o = gs[i], sun = X.p.frame === "sun", v = m ? (sun ? m.vh : m.vlg) : 0, dir = sun ? o.u : o.rc, L2 = X.p.arr ? v * 0.0028 : 0, ln = v >= 0 ? red : blue, ot = v >= 0 ? blue : red;
      setLine(ln, i * 2, o.pos.x, o.pos.y, o.pos.z); setLine(ln, i * 2 + 1, o.pos.x + dir.x * L2, o.pos.y + dir.y * L2, o.pos.z + dir.z * L2); setLine(ot, i * 2, 0, 0, 0); setLine(ot, i * 2 + 1, 0, 0, 0); }
    S.V.wake();
  }
  function replot() {
    const sun = X.p.frame === "sun", a = [], b = []; for (const m of done.values()) { const p = [+(sun ? m.D : m.dlg).toFixed(2), Math.round(sun ? m.vh : m.vlg)]; (m.dlg >= 0.75 ? a : b).push(p); }
    X.chartCfg({ x: sun ? "Нарнаас зай D, Мпк" : "Бүлгийн төвөөс зай D, Мпк", y: sun ? "Гелиоцентр хурд, км/с" : "Бүлгийн төвтэй харьцуулсан хурд, км/с", lines: [{ y: 0, n: "v = 0", c: "#64748b" }].concat(R0 && !sun ? [{ x: +R0.toFixed(2), n: "R₀", c: "#e11d48" }] : []) }); X.plotSet(0, a); X.plotSet(1, b);
  }
  function selLine() { setLine(beam, 1, sel.pos.x, sel.pos.y, sel.pos.z); beam.visible = true; S.V.wake(); }
  function card() { const m = done.get(sel.i); S.card("<h5>" + esc(sel.n) + "</h5><table><tr><td>Зай (TRGB)</td><td>" + (m ? fmt.num(m.D, 3) + " Мпк" : "хэмжээгүй") + "</td></tr><tr><td>Гелиоцентр хурд</td><td>" + (m ? Math.round(m.vh) + " км/с" : "—") + "</td></tr><tr><td>Нарны хөдөлгөөний засвар</td><td>" + (sel.dv >= 0 ? "+" : "−") + Math.abs(Math.round(sel.dv)) + " км/с</td></tr><tr><td>Бүлгийн төвтэй харьцуулсан</td><td>" + (m ? Math.round(m.vlg) + " км/с" : "—") + "</td></tr><tr><td>Төвөөс зай</td><td>" + (m ? fmt.num(m.dlg, 3) + " Мпк" : "—") + "</td></tr></table><small>" + (sel.dlg < 0.75 ? "Бүлгийн гишүүн — таталцлаар барилдсан" : "Бүлгийн захын галактик") + "</small>"); }
  function pick(b) { if (!b || b.gi == null) return; sel = gs[b.gi]; X.setParam("gal", sel.i); selLine(); card(); }
  S.nav.onPick = (b) => { pick(b); }; S.nav.onSelect = (b) => { pick(b); };
  function table() { X.clearRows(); for (const m of [...done.values()].sort((p, q) => p.dlg - q.dlg)) X.row([m.o.n, +m.D.toFixed(2), Math.round(m.vh), Math.round(m.o.dv), Math.round(m.vlg), +m.dlg.toFixed(2)]); }
  function record(o) { done.set(o.i, derive(meas(o))); }
  function fit() {
    const pts = [...done.values()].filter((m) => m.dlg >= 0.75).map((m) => [m.dlg, m.vlg]); if (pts.length < 5) return null; const f = lin(pts); if (!f || f.a <= 0) return null;
    R0 = clamp(-f.b / f.a, 0.2, 3); const M = Math.PI * Math.PI * R0 * R0 * R0 / (8 * GMPC * T0 * T0); rings.forEach((r) => { r.scale.setScalar(R0); r.visible = true; }); fitR = { R0, H: f.a, M, n: pts.length }; return fitR;
  }
  return {
    goal: "Сүүн зам, Андромеда ба 80 гаруй одой галактик <b>Орон нутгийн бүлгийг</b> бүрдүүлнэ. Бүлгийн таталцал орчлонгийн тэлэлтийг хаана хүртэл «дийлж» байна вэ? Ойрын галактикуудын зай, хурдыг хэмжиж, ойртохоос холдох руу шилжих <b>тэг хурдны гадаргын радиус R₀</b>-ийг олж, түүгээр бүлгийн <b>нийт массыг</b> тодорхойлно.",
    kit: ["3.3 Мпк доторх 30 галактик бодит чиглэл, зайгаар", "Спектрограф: гелиоцентр хурд (±3 км/с)", "TRGB зай хэмжигч (±3%)", "Нарны хөдөлгөөний засвар (316 км/с, l = 93°, b = −4°)", "Хурд–зайн диаграмм, шугаман тааруулалт"],
    theory: "Бидний хэмждэг хурд Нартай харьцуулсан (гелиоцентр). Нар галактикаа тойрон эргэж, галактик маань M31 рүү унаж байгаа тул бүлгийн массын төвтэй харьцуулахад <b>316 км/с</b> хурдтай хөдөлнө. Засвар: <b>V<sub>LG</sub> = V<sub>☉</sub> + 316·cos θ</b> (θ — галактик ба апексийн хоорондох өнцөг).<br>Бүлгийн дотор (D &lt; 1 Мпк) галактикууд таталцлаар барилдаж, эмх замбараагүй хөдөлнө. Гадна талд тэлэлт давамгайлж <b>v ≈ H·(D − R₀)</b>.<br><b>Тэг хурдны радиус R₀</b>-д бүлгийн таталцал тэлэлтийг яг зогсооно. Бөмбөрцөг уналтын загвар (Lynden-Bell 1981): <b>M = π²·R₀³ / (8·G·T₀²)</b>, T₀ = 13.8 тэрбум жил.<br>Karachentsev нар (2009): R₀ = 0.96 ± 0.03 Мпк → M ≈ 1.3×10¹² M☉ (харанхуй энергийг тооцвол ≈ 1.9×10¹² M☉).",
    safety: "Зай, хурд каталогийн ойролцоо утга. Хурдны зөвхөн харах шугамын бүрэлдэхүүн хэмжигдэх ба түүнийг бүлгийн төвөөс радиал гэж үзсэн. R₀-ийг шулуунаар тааруулсан (бодит судалгаанд Леметр–Толманы муруй). Массын томьёо харанхуй энергигүй орчлонд; Λ-тэй бол масс ≈ 1.5 дахин их. Галактикууд бодит хэмжээтэй тул алсаас цэг мэт — шошгон дээр дарж очно.",
    steps: ["Галактик сонгож (шошго эсвэл жагсаалт) «Зай, хурдыг хэмжих» дар.", "«Дараагийн галактик» товчоор дор хаяж 12 галактик хэмж (ойр, хол аль алиныг).", "Тооллын системийг «Гелиоцентр» болгож диаграмм хэрхэн тарахыг хар — Нарны хөдөлгөөний засвар яагаад хэрэгтэй вэ?", "«R₀-ийг тооцоолох» дарж тэг хурдны радиус, бүлгийн массыг ол.", "Ягаан бөмбөрцгийн (R₀) дотор, гадна талын хурдны сумнуудыг харьцуул.", "Массын төв рүү нисэж Сүүн зам, M31-ийг хоёр талаас нь хар."],
    params: [
      { k: "gal", n: "Галактик", opts: gs.map((o) => [o.i, o.n]), v: 0 },
      { k: "frame", n: "Тооллын систем", opts: [["lg", "Бүлгийн массын төв (засвартай)"], ["sun", "Гелиоцентр (засваргүй)"]], v: "lg" },
      { k: "arr", n: "Хурдны сум (улаан — холдож, цэнхэр — ойртож буй)", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Зай, хурдыг хэмжих", pri: true, icon: "plus" }, { k: "next", n: "Дараагийн галактик", icon: "arrow" }, { k: "all", n: "Үлдсэнийг бүгдийг хэмжих", icon: "zap" }, { k: "fit", n: "R₀-ийг тооцоолох", icon: "check" }],
    chart: { x: "Бүлгийн төвөөс зай D, Мпк", y: "Бүлгийн төвтэй харьцуулсан хурд, км/с", type: "scatter", fit: true, series: [{ n: "Гадна галактик (D ≥ 0.75 Мпк)", c: "#e11d48" }, { n: "Бүлгийн гишүүн", c: "#2563eb" }], lines: [{ y: 0, n: "v = 0", c: "#64748b" }] },
    cols: ["Галактик", "D☉, Мпк", "V☉, км/с", "Засвар, км/с", "V_LG, км/с", "D_LG, Мпк"],
    reset() { done = new Map(); R0 = 0; fitR = null; rings.forEach((r) => { r.visible = false; }); sel = gs[+X.p.gal] || gs[0]; selLine(); arrows(); replot(); S.frame({ center: [cen.x, cen.y, cen.z], w: 6.4, h: 4.4, dir: [0.25, 0.55, 1] }, 0); S.card(null); },
    onParam(k, v) { if (k === "gal") { const o = gs[+v]; if (o) { sel = o; selLine(); card(); } } else if (k === "frame") { arrows(); replot(); if (v === "sun") X.step(2); } else if (k === "arr") arrows(); },
    onAction(k) {
      if (k === "next") { let i = sel.i; for (let j = 1; j <= NG; j++) { const q = (sel.i + j * 7) % NG; if (!done.has(q)) { i = q; break; } } sel = gs[i]; X.setParam("gal", i); selLine(); card(); return; }
      if (k === "fit") { const f = fit(); replot(); if (!f) { X.note("D ≥ 0.75 Мпк зайтай дор хаяж 5 галактик хэмжинэ үү."); return; } X.step(3); X.step(4);
        X.result("<b>Тэг хурдны радиус R₀ ≈ " + fmt.num(f.R0, 3) + " Мпк</b> (" + f.n + " гадна галактикийн шулуунаар; орон нутгийн тэлэлтийн налуу H ≈ " + fmt.num(f.H, 3) + " км/с/Мпк). Бүлгийн масс M = π²R₀³/(8GT₀²) ≈ <b>" + fmt.sci(f.M, 3) + " M☉</b>; харанхуй энергийг тооцвол ≈ " + fmt.sci(f.M * 1.5, 2) + " M☉ (Karachentsev нар 2009: R₀ = 0.96 Мпк, 1.9×10¹² M☉). Сүүн зам, M31-ийн оддын нийт масс ≈ 1.5×10¹¹ M☉ тул бүлгийн массын <b>≈ 90% нь харанхуй матери</b>. R₀-ийн дотор галактикууд бүлэгт барилдсан, гадна талд орчлонгийн тэлэлттэй хамт холдоно."); return; }
      if (k === "all") { for (const o of gs) if (!done.has(o.i)) record(o); } else record(sel);
      table(); arrows(); if (R0) fit(); replot(); card(); X.step(0); if (done.size >= 12) X.step(1);
    },
    tick() {},
    read() { const m = done.get(sel.i); return [["Сонгосон", sel.n], ["Нарнаас зай", m ? fmt.num(m.D, 3) : "—", "Мпк"], ["Гелиоцентр хурд", m ? Math.round(m.vh) : "—", "км/с"], ["V бүлгийн төвд", m ? Math.round(m.vlg) : "—", "км/с"], ["Хэмжсэн", done.size + " / " + NG], ["R₀ / масс", fitR ? fmt.num(fitR.R0, 3) + " Мпк / " + fmt.sci(fitR.M, 2) + " M☉" : "—"]]; },
    busy: () => false,
    snap: () => ({ sel: sel.i }), load(s) { if (gs[s.sel] && gs[s.sel] !== sel) { sel = gs[s.sel]; selLine(); } },
  };
} };

/* ======================= m09 — Харанхуй материйн нөлөө: таталцлын линз ======================= */
// хавтгай ΛCDM (H₀ = 70, Ω_m = 0.3): өнцгийн диаметрийн зай (Мпк)
const DCOM = (z) => { let s = 0; const n = 64; for (let i = 0; i <= n; i++) { const x = (z * i) / n, e = 1 / Math.sqrt(0.3 * Math.pow(1 + x, 3) + 0.7); s += e * (i === 0 || i === n ? 1 : i % 2 ? 4 : 2); } return (CKM / H0) * s * z / (3 * n); };
// түлхүүр, нэр, z линз, z эх үүсвэр, хурдны дисперс σ (км/с), Эйнштейний радиус доторх гэрэлтэх материйн (од + халуун хий) хувь — Broadhurst нар (2005), Richard нар (2010)-ийн ойролцоо утга
const LNS = [["a1689", "Abell 1689", 0.183, 3.0, 1400, 0.12], ["a370", "Abell 370", 0.375, 2.0, 1350, 0.13], ["a2218", "Abell 2218", 0.176, 1.03, 1070, 0.14]];
const ASEC = D2R / 3600, FOV9 = 0.09;
MODES.m09 = { title: "Харанхуй материйн нөлөө", scene: { unit: MPC, sky: false, sun: false, fov: FOV9, nearMax: 1, far: 40000, clock: { show: false, rate: 0 }, bloom: 0.6, fly: { k: 0.5 } }, make(S, X) {
  const T = S.T, lo = S.lo; S.V.scene.background = new T.Color(0x000000);
  anchor(S, "mw", "Сүүн зам (дуран)", [0.3, -0.3, 2], 0.02, "#bcd0ff", 2);
  const lensB = anchor(S, "lens", "Галактикийн бөөгнөрөл", [0, 0, -600], 0.6, "#ffd9a0", 9);
  const tex = S.tex("img_deepfield");
  const u = { uCam: { value: new T.Vector3() }, uZl: { value: 1000 }, uLev: { value: 1000 }, uA0: { value: 0 }, uCore: { value: 0.02 }, uTex: { value: tex }, uTile: { value: 2 }, uSrc: { value: new T.Vector3(0, 0, 0.02) }, uGain: { value: 1.15 } };
  const plane = new T.Mesh(new T.PlaneGeometry(900, 900), new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 vL; void main(){ vL = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform vec3 uCam; uniform float uZl; uniform float uLev; uniform float uA0; uniform float uCore; uniform sampler2D uTex; uniform float uTile; uniform vec3 uSrc; uniform float uGain; varying vec2 vL;
void main(){
  vec3 d = vec3(vL, 0.0) - uCam; vec2 src = vL; float tl = (uZl - uCam.z) / d.z;
  if (tl > 0.0 && tl < 1.0) { vec2 xi = uCam.xy + d.xy * tl; float x = length(xi); float al = uA0 * x / sqrt(x * x + uCore * uCore); src = vL - (xi / max(x, 1e-9)) * al * uLev; }   // линзийн хавтгайд α өнцгөөр хазайсан туяа эх үүсвэрийн хавтгайд α·D_ls-ээр шилжинэ
  vec2 uv = src / uTile + vec2(0.37, 0.23); vec2 m = abs(fract(uv * 0.5) * 2.0 - 1.0); vec3 col = texture2D(uTex, m).rgb * uGain;
  vec2 q = (src - uSrc.xy) / uSrc.z; float r2 = dot(q, q); col += vec3(0.5, 0.74, 1.0) * (1.35 * exp(-r2 * 1.6) + 0.5 * exp(-r2 * 0.4) * (0.5 + 0.5 * cos(2.0 * atan(q.y, q.x) + 4.0 * sqrt(r2))));
  gl_FragColor = vec4(col, 1.0);` + SP.GLSL.END + "}" }));
  plane.frustumCulled = false; plane.renderOrder = -5; S.root.add(plane);
  S.onRender((cam) => { u.uCam.value.copy(cam.position).sub(S.root.position).sub(plane.position); });
  const ring = S.circle(1, { normal: [0, 0, 1], color: "#4ade80", opacity: 0.95, n: 220 }), dmG = S.glow([0, 0, 0], { size: 1.7, color: "#7b5cff", k: 0.28, fall: 2.2 });
  let ln = LNS[0], Dl = 600, Ds = 1700, Dls = 1100, a0 = 0, mem = null, recs = [];
  const thE = (lum) => a0 * (lum ? ln[5] : 1) * Dls / Ds;   // SIS линзийн Эйнштейний радиус (рад)
  function build() {
    ln = LNS.find((l) => l[0] === X.p.lens) || LNS[0]; const c1 = DCOM(ln[2]), c2 = DCOM(ln[3]); Dl = c1 / (1 + ln[2]); Ds = c2 / (1 + ln[3]); Dls = (c2 - c1) / (1 + ln[3]); a0 = 4 * Math.PI * Math.pow(ln[4] / CKM, 2);
    plane.position.set(0, 0, -Ds); u.uZl.value = Ds - Dl; u.uLev.value = Dls; u.uTile.value = 420 * ASEC * Ds; u.uCore.value = 0.03; lensB.pos.set(0, 0, -Dl); ring.position.set(0, 0, -Dl); dmG.position.set(0, 0, -Dl); S.rename(lensB, ln[1]);
    if (mem) free(mem.points); mem = cloud(S, lo ? 60 : 110, 50 + LNS.indexOf(ln), (o, r, i) => { const rr = i === 0 ? 0 : 0.03 + 0.42 * Math.pow(r(), 1.7), a = r() * TAU, k = i === 0 ? 1.6 : 0.5 + r() * 0.8; o[0] = Math.cos(a) * rr; o[1] = Math.sin(a) * rr * 0.8; o[2] = -Dl + SP.gauss(r) * 0.3; o[3] = k; o[4] = k * 0.76; o[5] = k * 0.48; o[6] = i === 0 ? 0.11 : 0.016 + Math.pow(r(), 2) * 0.03; }, { gain: 1, clamp: [2, 70], floor: 0.6 });
    apply(); S.view({ pos: [0, 0, 0], target: [0, 0, -Dl] }, 0); card();
  }
  function apply() {
    const lum = X.p.mass === "lum"; u.uA0.value = a0 * (lum ? ln[5] : 1); const b = +X.p.beta * ASEC * Ds; u.uSrc.value.set(b * 0.8, b * 0.6, 2.2 * ASEC * Ds);
    ring.scale.setScalar(+X.p.th * ASEC * Dl); ring.visible = true; dmG.visible = !!X.p.dm && !lum; S.V.wake();
  }
  const mLens = (th) => (CKM * CKM / (4 * GK)) * th * th * (Dl * Ds / Dls) * 1e3;                // M(<θ) = c²θ²·D_l·D_s / (4G·D_ls), M☉ (зай кпк-ээр)
  const mLum = (th) => ln[5] * Math.PI * ln[4] * ln[4] * (th * Dl * 1e3) / GK;                   // гэрэлтэх масс: SIS-ийн M(<ξ) = πσ²ξ/G-ийн f хувь
  function card() { S.card("<h5>" + esc(ln[1]) + "</h5><table><tr><td>Линзийн z / D<sub>l</sub></td><td>" + ln[2] + " / " + fmt.num(Dl, 3) + " Мпк</td></tr><tr><td>Эх галактикийн z / D<sub>s</sub></td><td>" + ln[3] + " / " + fmt.num(Ds, 4) + " Мпк</td></tr><tr><td>D<sub>ls</sub></td><td>" + fmt.num(Dls, 4) + " Мпк</td></tr><tr><td>Хэмжих цагираг θ</td><td>" + (+X.p.th).toFixed(1) + "″ = " + fmt.num(+X.p.th * ASEC * Dl * 1e3, 3) + " кпк</td></tr><tr><td>Дурангийн талбай</td><td>" + fmt.num(FOV9 * 3600, 3) + "″</td></tr></table><small>Ногоон цагираг — хэмжих тойрог; цэнхэр нумууд — ард орших галактикийн гажсан дүрс</small>"); }
  return {
    goal: "Масс орон зайг муруйлгаж гэрлийн замыг нугалдаг. Галактикийн бөөгнөрөл ард орших алсын галактикийн гэрлийг <b>линз</b> мэт хугалж нум, <b>Эйнштейний цагираг</b> үүсгэнэ. Цагирагийн өнцгийн радиусыг хэмжиж линзийн <b>нийт массыг</b> олоод, од ба халуун хийн гэрэлтэх масстай харьцуулан <b>харанхуй материйн</b> хувийг тодорхойлно.",
    kit: ["Сансрын дуран (харах өнцөг 324″), 3 бөөгнөрөл: Abell 1689, Abell 370, Abell 2218", "Дэвсгэр: Хабблын хэт гүн талбайн бодит зураг (NASA/ESA) — линзээр гажна", "Тохируулж болох эх галактик (цэнхэр спираль)", "Өнцөг хэмжих цагираг (″)", "ΛCDM орчлонгийн зайн тооцоолуур"],
    theory: "Ерөнхий харьцангуйн онол: M массын хажуугаар b зайд өнгөрөх гэрэл <b>α = 4GM / (c²b)</b> өнцгөөр хазайна (Ньютоны утгаас 2 дахин их; 1919 оны нар хиртэлтээр батлагдсан).<br>Эх үүсвэр, линз, ажиглагч нэг шулуунд байвал дүрс цагираг болно. <b>Эйнштейний радиус</b>: θ<sub>E</sub>² = (4GM/c²)·D<sub>ls</sub> / (D<sub>l</sub>·D<sub>s</sub>).<br>Эндээс цагираг доторх масс: <b>M(&lt;θ<sub>E</sub>) = c²·θ<sub>E</sub>²·D<sub>l</sub>·D<sub>s</sub> / (4G·D<sub>ls</sub>)</b> — гэрэлтдэг эсэхээс үл хамааран бүх массыг «жинлэнэ».<br>Бөөгнөрлийн од (≈ 2%) ба рентген туяанд гэрэлтэх халуун хий (≈ 10–12%) нийлээд линзийн массын ердөө ≈ 1/8-ийг тайлбарлана. Үлдсэн нь — <b>харанхуй матери</b>.",
    safety: "Линзийг изотерм бөмбөрцөг (SIS, жижиг цөмтэй) гэж загварчилсан: хазайх өнцөг α = 4π(σ/c)² тогтмол. Бодит бөөгнөрөл зууван, дэд бүтэцтэй тул нумууд бүтэн цагираг үүсгэх нь ховор. Дэвсгэр зургийг давтаж, ≈ 3 дахин томруулсан; бүх дэвсгэр галактикийг нэг зайд (z эх үүсвэр) гэж үзсэн. σ, гэрэлтэх массын хувь ойролцоо утга.",
    steps: ["Дурангаар бөөгнөрлийг ажигла: шар — бөөгнөрлийн галактикууд, цэнхэр — ард орших галактикийн гажсан дүрс.", "«Эх галактикийн хазайлт»-ыг 0 болгож бүтэн Эйнштейний цагираг үүсгэ; хазайлгахад хоёр нум болж задрахыг хар.", "«Хэмжих цагираг»-ийг цэнхэр цагирагтай давхцуулж «Массыг бүртгэх» дар.", "Линзийн массыг «Зөвхөн гэрэлтэх матери» болго: цагираг хэд дахин жижгэрэв? Дахин хэмж.", "Өөр бөөгнөрөл сонгож харанхуй материйн хувийг харьцуул.", "Хулганаар эргүүлж дуранг хажуу тийш шилжүүлэхэд нумууд хэрхэн өөрчлөгдөхийг ажигла."],
    params: [
      { k: "lens", n: "Линз (бөөгнөрөл)", opts: LNS.map((l) => [l[0], l[1] + " (z = " + l[2] + ")"]), v: "a1689" },
      { k: "mass", n: "Линзийн масс", opts: [["real", "Бодит (харанхуй материтай)"], ["lum", "Зөвхөн гэрэлтэх матери"]], v: "real" },
      { k: "th", n: "Хэмжих цагирагийн радиус θ", u: "″", min: 2, max: 80, step: 0.5, v: 30 },
      { k: "beta", n: "Эх галактикийн хазайлт", u: "″", min: 0, max: 30, step: 0.5, v: 0 },
      { k: "dm", n: "Харанхуй материйн хүрээ (дүрслэл)", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Массыг бүртгэх", pri: true, icon: "plus" }, { k: "home", n: "Дуранг голлуулах", icon: "reset" }],
    chart: { x: "Цагирагийн радиус θ, ″", y: "M(<θ), ×10¹³ M☉", type: "scatter", series: [{ n: "Линзээр хэмжсэн масс", c: "#e11d48" }, { n: "Гэрэлтэх масс (од + хий)", c: "#f59e0b" }] },
    cols: ["Линз", "Загвар", "θ, ″", "Радиус, кпк", "M линз, 10¹³ M☉", "M гэрэлтэх, 10¹³ M☉", "Харанхуй, %"],
    reset() { recs = []; build(); },
    onParam(k, v) { if (k === "lens") build(); else { apply(); card(); if (k === "beta") X.step(1); if (k === "mass" && v === "lum") X.step(3); } },
    onAction(k) {
      if (k === "home") { S.view({ pos: [0, 0, 0], target: [0, 0, -Dl] }, 1); return; }
      const th = +X.p.th * ASEC, lum = X.p.mass === "lum", M = mLens(th), Ml = mLum(th), te = thE(lum) / ASEC, off = Math.abs(+X.p.th - te) / te;
      recs.push({ k: ln[0], lum, th: +X.p.th, M, Ml, off }); X.row([ln[1], lum ? "гэрэлтэх" : "бодит", +X.p.th, Math.round(th * Dl * 1e3), +(M / 1e13).toFixed(2), +(Ml / 1e13).toFixed(2), Math.round(clamp(1 - Ml / M, 0, 1) * 100)]);
      X.plot(0, +X.p.th, +(M / 1e13).toFixed(2)); X.plot(1, +X.p.th, +(Ml / 1e13).toFixed(2)); X.step(2); if (recs.some((r) => r.k !== recs[0].k)) X.step(4);
      if (off > 0.12) { X.note("Хэмжих цагираг цэнхэр цагирагтай давхцаагүй байна (" + (+X.p.th > te ? "том" : "жижиг") + ") — тохируулаад дахин бүртгээрэй."); return; }
      const real = recs.filter((r) => r.k === ln[0] && !r.lum && r.off <= 0.12).pop(), lu = recs.filter((r) => r.k === ln[0] && r.lum && r.off <= 0.12).pop();
      if (real) X.result("<b>" + esc(ln[1]) + ":</b> Эйнштейний радиус θ<sub>E</sub> ≈ " + real.th.toFixed(1) + "″ (" + fmt.num(real.th * ASEC * Dl * 1e3, 3) + " кпк) → линзийн масс <b>M ≈ " + fmt.sci(real.M, 3) + " M☉</b>. Тэр радиус доторх од, халуун хийн масс ≈ " + fmt.sci(real.Ml, 2) + " M☉ — ердөө " + Math.round(real.Ml / real.M * 100) + "%. <b>≈ " + Math.round((1 - real.Ml / real.M) * 100) + "% нь харанхуй матери.</b>" + (lu ? " Зөвхөн гэрэлтэх материар бол цагираг " + lu.th.toFixed(1) + "″ л байх байсан (" + fmt.num(real.th / lu.th, 2) + " дахин жижиг) — тэнгэрт ажиглагддаг том нумууд харанхуй материйн шууд баталгаа." : " Одоо линзийн массыг «Зөвхөн гэрэлтэх матери» болгож цагираг хэрхэн жижгэрэхийг хэмжээрэй."));
    },
    tick() {},
    read() { const th = +X.p.th * ASEC; return [["Линз", ln[1]], ["Цагираг θ", (+X.p.th).toFixed(1), "″"], ["Цагирагийн радиус", fmt.num(th * Dl * 1e3, 3), "кпк"], ["M(<θ) линзээр", fmt.sci(mLens(th), 3), "M☉"], ["Гэрэлтэх масс (<θ)", fmt.sci(mLum(th), 3), "M☉"], ["Хазайх өнцөг α", fmt.num(u.uA0.value / ASEC, 3), "″"]]; },
    busy: () => false,
    snap: () => ({ n: recs.length }), load() {},
  };
} };

L.sim("gax", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
