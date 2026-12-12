/* surgalt.mn — лабораторийн хөдөлгүүр «bridge» (гүүрийн инженерчлэл — их сургуулийн бакалаврын түвшин).
   type  — ижил гол алгалд (20–400 м) энгийн/тасралтгүй дам нуруут, нуман, фермэн, вант, дүүжин гүүрийг голын хөндийн диорама дээр 3D-ээр барьж,
           байнгын + тээврийн (А14 / LM1) ачааллаас дотоод хүч, хотойлт, материалын хэмжээ, өртгийн индекс, ачааллын замыг харьцуулна;
   load  — УХТБ гулдмайт гүүрийн статик туршилт ачаатай машинаар: урвал, M(a), Q(a), хотойлтын нөлөөллийн шугам, Курбоны хөндлөн хуваарилалт,
           хэмжсэн (шуугиантай) ба тооцоот хотойлт/деформаци, конструктив коэффициент K, туршилтын үр ашиг η, үлдэгдэл хотойлт;
   dyn   — хөдөлгөөнт хүч / пүршин масс бүхий машин (замын барзгаржилт ISO 8608) → модаль суперпозиц (5 хэлбэр, RK4), DAF–хурдны муруй;
           явган хүний гүүрийн олны хажуугийн «lock-in» (Arup: N_L = 8πζfM/k), TMD (Ден-Хартог), хурдатгал ба тав тухын хязгаар;
   cable — вант гүүрийн загвар: акселерометр → өөрийн FFT → f_n → T = 4mL²(f_n/n)², унжилт (Ирвайн λ²) ба гулзайлтын хатуулгийн засвар,
           тавцангийн хэвгийг нөлөөллийн матрицаар тэгшлэх (FEM дам нуруу + вантын пүрш), 1860 МПа тросны суналтын сорил (σ–ε).
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; бодит гүүрийг диорама дээр масштабтайгаар харуулна (масштабыг шошгонд заана). */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, GRAV = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smo = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const nf = (v, d) => { if (v == null || !isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const nfs = (v, d) => { const t = nf(Math.abs(v), d); return (v < 0 && +t !== 0 ? "−" : "") + t; };
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const seed0 = () => 1 + Math.floor(Math.random() * 2147483000);
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _m4 = T ? new T.Matrix4() : null;
// seg(mesh, a, b) — суурь нь y=0, өндөр нь 1 цилиндр/хайрцгийг a → b хооронд байрлуулна (кадр бүрд геометр үүсгэхгүй)
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.y = len; m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
function kill(g) { if (!g) return; g.traverse((m) => { if (!m.geometry?.userData?.keep) m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) { if (!mm || mm.userData?.shared || mm.userData?.keep) continue; mm.map?.dispose?.(); mm.dispose?.(); } }); g.parent?.remove(g); }
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
function ctex(cv) { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
function own(X, hex, o = {}) { return new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0, transparent: o.op != null, opacity: o.op ?? 1, depthWrite: o.op == null, side: o.side2 ? T.DoubleSide : T.FrontSide }); }
// нэгж геометр (суурь y=0, өндөр 1) — олон гишүүнд дахин ашиглана
function unitGeo(kind) { const g = kind === "box" ? new T.BoxGeometry(1, 1, 1) : new T.CylinderGeometry(1, 1, 1, kind === "hi" ? 14 : 8, 1); g.translate(0, 0.5, 0); g.userData.keep = true; return g; }
const FN = "Manrope, system-ui, sans-serif", MONO = "ui-monospace, Menlo, Consolas, monospace";
function tx(c, s, x, y, o = {}) { c.font = `${o.w || 600} ${o.s || 15}px ${o.m ? MONO : FN}`; c.fillStyle = o.c || "#e2e8f0"; c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillText(String(s), x, y); }
// Гауссын арилгалт (тэргүүлэх элемент сонгож) — A: n×n Float64Array (эвдэрнэ), b: n → x эсвэл null
function gsolve(A, b, n) {
  let sc = 0; for (let i = 0; i < n * n; i++) sc = Math.max(sc, Math.abs(A[i])); if (!(sc > 0)) return null;
  for (let k = 0; k < n; k++) {
    let p = k, mx = Math.abs(A[k * n + k]); for (let i = k + 1; i < n; i++) { const v = Math.abs(A[i * n + k]); if (v > mx) { mx = v; p = i; } }
    if (!(mx > sc * 1e-14)) return null;
    if (p !== k) { for (let j = 0; j < n; j++) { const t = A[k * n + j]; A[k * n + j] = A[p * n + j]; A[p * n + j] = t; } const t = b[k]; b[k] = b[p]; b[p] = t; }
    const akk = A[k * n + k];
    for (let i = k + 1; i < n; i++) { const f = A[i * n + k] / akk; if (!f) continue; for (let j = k; j < n; j++) A[i * n + j] -= f * A[k * n + j]; b[i] -= f * b[k]; }
  }
  const x = new Float64Array(n); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let j = i + 1; j < n; j++) s -= A[i * n + j] * x[j]; x[i] = s / A[i * n + i]; }
  for (let i = 0; i < n; i++) if (!isFinite(x[i])) return null;
  return x;
}
// Радикс-2 FFT (байран дээр): re, im — Float64Array, урт 2^k
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -TAU / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) { const ur = re[i + k], ui = im[i + k], xr = re[i + k + h] * cr - im[i + k + h] * ci, xi = re[i + k + h] * ci + im[i + k + h] * cr;
        re[i + k] = ur + xr; im[i + k] = ui + xi; re[i + k + h] = ur - xr; im[i + k + h] = ui - xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
}

/* ---- голын хөндийн диорама: суурь хавтан, өндрийн талбар (газар), урд/ард хананы зүсэлт, усны гадаргуу ---- */
const YD = 1.75, YW = 0.5; // тавцангийн дээд гадаргуу, усны түвшин (загварын)
function terrain(X) {
  const W = 15.6, D = 6.6, NX = 130, NZ = 30, Y0 = 0.3;
  X.tag(X.add(X.box(W + 0.24, Y0, D + 0.24, X.mat("#4a3a2a", { r: 0.8 })), 0, 0, 0), "Диорамын суурь хавтан (15.6 × 6.6 дм)");
  const geo = new T.PlaneGeometry(W, D, NX, NZ); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, n = pos.count, cA = new T.BufferAttribute(new Float32Array(n * 3), 3); geo.setAttribute("color", cA);
  const mesh = X.add(new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })), 0, 0, 0); mesh.receiveShadow = true;
  X.tag(mesh, "Голын хөндий (газрын гадаргуу)");
  const sk = [D / 2, -D / 2].map((z) => { const g = new T.BufferGeometry(), P = new Float32Array((NX + 1) * 6), I = [];
    for (let i = 0; i < NX; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    g.setAttribute("position", new T.BufferAttribute(P, 3)); g.setIndex(I);
    const m = X.add(new T.Mesh(g, X.mat("#6b4f35", { r: 0.95, side: 2 })), 0, 0, 0); m.userData.z = z; return m; });
  const water = X.add(new T.Mesh(new T.PlaneGeometry(1, D - 0.03), X.mat("#3a7fb8", { r: 0.12, m: 0.1, op: 0.84 })), 0, YW, 0); water.rotation.x = -Math.PI / 2;
  X.tag(water, "Гол (усны гадаргуу)");
  const cG = X.col("#6f9a4a"), cG2 = X.col("#8aaa5c"), cS = X.col("#8a7356"), cB = X.col("#56656a"), c = new T.Color();
  let hf = () => 1;
  return { mesh, water, h: (x, z) => hf(x, z), W, D,
    set(fn, ww) {
      hf = fn;
      for (let i = 0; i < n; i++) {
        const x = pos.getX(i), z = pos.getZ(i), y = fn(x, z); pos.setY(i, y);
        const sl = Math.abs(fn(x + 0.06, z) - fn(x - 0.06, z)) / 0.12;
        if (y < YW + 0.04) c.copy(cB).lerp(cS, clamp((y - YW + 0.1) / 0.14, 0, 1));
        else { c.copy(cG).lerp(cG2, 0.5 + 0.5 * Math.sin(x * 2.3 + z * 1.7) * Math.sin(z * 3.1 - x)); c.lerp(cS, clamp((sl - 0.35) / 0.8, 0, 1)); }
        cA.setXYZ(i, c.r, c.g, c.b);
      }
      pos.needsUpdate = true; cA.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
      for (const m of sk) { const P = m.geometry.attributes.position.array, z = m.userData.z;
        for (let i = 0; i <= NX; i++) { const x = -W / 2 + W * i / NX, k = i * 6; P[k] = x; P[k + 1] = Y0; P[k + 2] = z; P[k + 3] = x; P[k + 4] = fn(x, z); P[k + 5] = z; }
        m.geometry.attributes.position.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); }
      water.scale.x = Math.max(0.01, ww); water.visible = ww > 0.03;
    } };
}
// valley(A) — хоёр эргийн тулгуурын хоорондох хагас зай A (загварын) → өндрийн функц ба хэмжээс
function valley(A, o = {}) {
  const yb = o.yb ?? YD - 0.08, yf = o.yf ?? 0.64, yr = 0.36, xf = Math.max(0.22, A - Math.max(0.42, 0.28 * A)), xr = 0.66 * xf;
  return { A, yb, yf, xf, xr, ww: 2 * xr + 0.3,
    f(x, z) {
      const ax = Math.abs(x); let y;
      if (ax >= A + 0.04) y = yb + 0.01 * Math.sin(x * 1.9 + z * 1.3);
      else if (ax > xf) y = lerp(yf, yb, smo((ax - xf) / (A + 0.04 - xf)));
      else y = yf + 0.012 * Math.sin(x * 3.1 + z * 1.7);
      const ar = Math.abs(x + 0.1 * Math.sin(z * 0.75 + 0.6) * Math.min(1, xr));
      if (ar < xr) { const t = ar / xr; y = Math.min(y, yr + (yf + 0.02 - yr) * t * t); }
      return y;
    } };
}
// Замын гадаргуугийн канвас бэхжүүлэлт (асфальт, эгнээний зураас, явган зам) — u тэнхлэг дагуу 12 м-ийн давталт
function roadTex(nl, B) {
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 256; const c = cv.getContext("2d"), k = 256 / B;
  c.fillStyle = "#9ca3af"; c.fillRect(0, 0, 256, 256);
  const cw = 3.5 * nl, z0 = (B - cw) / 2;
  c.fillStyle = "#3f4652"; c.fillRect(0, z0 * k - 2, 256, cw * k + 4);
  c.fillStyle = "#f8fafc"; c.fillRect(0, z0 * k + 2, 256, 3); c.fillRect(0, (z0 + cw) * k - 5, 256, 3);
  for (let i = 1; i < nl; i++) { const y = (z0 + 3.5 * i) * k; if (i === nl / 2) { c.fillStyle = "#facc15"; c.fillRect(0, y - 3, 256, 2.5); c.fillRect(0, y + 1, 256, 2.5); c.fillStyle = "#f8fafc"; } else c.fillRect(0, y - 1.5, 128, 3); }
  const t = ctex(cv); t.wrapS = T.RepeatWrapping; return t;
}
// Ачааны машин (бодит хэмжээ, м; урд тэнхлэгийн газрын цэг = эх, +x тийш харсан) — 3 тэнхлэгт самосвал
function truck(X, col = "#f59e0b", load = true) {
  const g = new T.Group(), body = new T.Group(), dk = X.mat("#1f2937", { r: 0.7 }), ch = X.mat("#374151", { m: 0.4, r: 0.5 }), cab = X.mat(col, { m: 0.25, r: 0.45 }), gl = X.mat("#1e3a5f", { m: 0.4, r: 0.15 });
  g.add(body); g.userData.body = body;
  const b = (w, h, d, m, x, y, z) => { const o = X.box(w, h, d, m); o.position.set(x, y, z); body.add(o); return o; };
  b(7.6, 0.35, 1.0, ch, -2.4, 0.75, 0);
  b(2.0, 2.2, 2.45, cab, 0.4, 0.95, 0); b(0.06, 0.9, 2.1, gl, 1.41, 2.05, 0);
  b(5.9, 1.45, 2.45, cab, -4.05, 1.15, 0);
  if (load) { const l = X.cyl(1.1, 1.2, 0.5, X.mat("#8b6b4a", { r: 1 }), { seg: 10 }); l.scale.set(2.3, 1, 1); l.position.set(-4.05, 2.55, 0); body.add(l); }
  for (const x of [0, -3.8, -5.15]) for (const z of [-1.0, 1.0]) { const w = X.cyl(0.5, 0.5, 0.38, dk, { seg: 14 }); w.rotation.x = Math.PI / 2; w.position.set(x, 0.5, z + (z > 0 ? -0.19 : 0.19)); g.add(w); }
  return g;
}

// Нугардаг хайрцаг/хавтгай: геометр нь дэлхийн координатаар (x-ийн дагуу nx хэсэг) — apply(fy, fz) оройнуудыг хотойлтоор шилжүүлнэ (шинэ геометргүй)
function bendSet() {
  const L = [];
  const reg = (geo, parent, m) => { const ms = new T.Mesh(geo, m); ms.frustumCulled = false; parent.add(ms); L.push({ geo, base: Float32Array.from(geo.attributes.position.array) }); return ms; };
  return { L,
    box(parent, w, h, d, m, x, y, z, nx = 48) { const geo = new T.BoxGeometry(w, h, d, nx, 1, 1); geo.translate(x, y + h / 2, z); return reg(geo, parent, m); },
    plane(parent, w, d, m, x, y, z, nx = 48) { const geo = new T.PlaneGeometry(w, d, nx, 1); geo.rotateX(-Math.PI / 2); geo.translate(x, y, z); return reg(geo, parent, m); },
    apply(fy, fz) { for (const b of L) { const P = b.geo.attributes.position.array, B = b.base; for (let i = 0; i < P.length; i += 3) { P[i + 1] = fy ? B[i + 1] - fy(B[i], B[i + 2]) : B[i + 1]; P[i + 2] = fz ? B[i + 2] + fz(B[i], B[i + 1]) : B[i + 2]; } b.geo.attributes.position.needsUpdate = true; } },
    clear() { L.length = 0; } };
}
// Эргийн тулгуур (абатмент): нүүр нь x = sg·A, суудал seatY, өргөн B; далавч хана
function abutment(X, parent, GB, m, sg, A, seatY, B, yf) {
  const bx = (w, h, d, x, y, z) => { const o = new T.Mesh(GB, m); o.scale.set(w, Math.max(1e-3, h), d); o.position.set(x, y, z); parent.add(o); return o; };
  const yb = yf - 0.12, a = bx(0.34, seatY - yb, B + 0.12, sg * (A + 0.07), yb, 0); bx(0.12, YD - 0.02 - seatY, B + 0.12, sg * (A + 0.19), seatY, 0);
  for (const z of [-1, 1]) bx(0.9, YD - 0.05 - yb, 0.08, sg * (A + 0.55), yb, z * (B / 2 + 0.1));
  X.tag(a, "Эргийн тулгуур (абатмент) — тулгуурын урвалыг суурьд дамжуулна"); return a;
}
// Хандах зам (эрэг дээр, тавцангийн түвшинд)
function approach(parent, GB, m, roadM, A, B) {
  for (const sg of [-1, 1]) { const x0 = A + 0.12, x1 = 7.8; if (x1 - x0 < 0.05) continue;
    const o = new T.Mesh(GB, m); o.scale.set(x1 - x0, 0.12, B); o.position.set(sg * (x0 + x1) / 2, YD - 0.12, 0); parent.add(o);
    const pl = new T.Mesh(new T.PlaneGeometry(x1 - x0, B), roadM); pl.rotation.x = -Math.PI / 2; pl.position.set(sg * (x0 + x1) / 2, YD + 0.003, 0); parent.add(pl); }
}

/* ======================= type — гүүрийн төрлүүдийн харьцуулалт ======================= */
const TY = {
  sg: { n: "Энгийн дам нуруут (УХТБ гулдмай)", sh: "Энгийн", c: "#2563eb", f: [10, 60], e: [15, 45] },
  cg: { n: "Тасралтгүй дам нуруут (хайрцаг, 3 алгал)", sh: "Тасрал", c: "#e11d48", f: [40, 330], e: [60, 220] },
  ar: { n: "Нуман (татлагатай ган нум)", sh: "Нуман", c: "#16a34a", f: [50, 550], e: [80, 300] },
  tr: { n: "Фермэн (Пратт, ган)", sh: "Ферм", c: "#f59e0b", f: [40, 550], e: [60, 250] },
  cs: { n: "Вант (2 пилон, 2 хавтгай)", sh: "Вант", c: "#7c3aed", f: [100, 1100], e: [180, 900] },
  su: { n: "Дүүжин (гол кабель, дүүжлүүр)", sh: "Дүүжин", c: "#0891b2", f: [250, 2000], e: [500, 2000] },
};
const TYK = ["sg", "cg", "ar", "tr", "cs", "su"];
// Материалын хэмжээ 1 м² тавцанд: tc — бетон м³/м², r — арматур+хүчитгэх трос кг/м², s — бүтээцийн ган кг/м², k — кабель кг/м², Lt — нийт урт, mob — бэлтгэл ажил ($/м өргөн)
const QTY = {
  sg: (L) => ({ tc: 0.40 + 0.006 * L + 0.00012 * L * L, r: 70 + 1.2 * L + 0.03 * L * L, s: 0, k: 0, Lt: L, mob: 0 }),
  cg: (L) => ({ tc: 0.5 + 0.004 * L + 0.000012 * L * L, r: 100 + 0.7 * L + 0.0012 * L * L, s: 0, k: 0, Lt: 2.3 * L, mob: 30000 }),
  ar: (L) => ({ tc: 0.30, r: 50, s: 150 + 1.5 * L, k: 0, Lt: L, mob: 25000 }),
  tr: (L) => ({ tc: 0.28, r: 50, s: 120 + 2.2 * L, k: 0, Lt: L, mob: 15000 }),
  cs: (L) => ({ tc: 0.30, r: 70, s: 230 + 0.45 * L, k: 6 + 0.06 * L, Lt: 1.84 * L, mob: 60000 }),
  su: (L) => ({ tc: 0.25, r: 45, s: 300 + 0.15 * L, k: 15 + 0.11 * L * (1 + L / 2000), Lt: 1.6 * L, mob: 120000 }),
};
const PRC = { c: 650, r: 2200, s: 5000, k: 12000 }; // $/м³, $/т (бетон, арматур, бүтээцийн ган, кабель)
// Тээврийн ачааллын L/2 момент-эквивалент жигд ачаалал (кН/м), эгнээ бүрээр
function trafficQ(L, nl, lm) {
  let M = 0;
  for (let i = 0; i < nl; i++) {
    if (lm === "A14") { const P = 137.3, v = 13.73, d = 1.5, mu = Math.max(1, 1 + (45 - L) / 135); M += mu * P * Math.max(0, L - d) / 2 + (i ? 0.6 : 1) * v * L * L / 8; }
    else { const P = [300, 200, 100][i] || 0, v = i ? 7.5 : 27, d = 1.2; M += P * Math.max(0, L - d) / 2 + (v + 1.25) * L * L / 8; }
  }
  return 8 * M / (L * L);
}
function calcType(t, L, nl, lm) {
  const B = 3.5 * nl + 4, Q = QTY[t](L), q = trafficQ(L, nl, lm), g = B * (25 * Q.tc + 0.00981 * (Q.r + Q.s + Q.k) + 2.6), w = g + q;
  const s = Math.min(0.17, 13.4 / Q.Lt), Hc = (YD - YW) / s, Es = 2.05e8, Ec = 3.6e7;
  const R = { t, L, B, nl, lm, g, q, w, s, Hc, Lt: Q.Lt, Q, F: [], geo: {}, shape: null };
  let cost = Q.tc * PRC.c + Q.r / 1000 * PRC.r + Q.s / 1000 * PRC.s + Q.k / 1000 * PRC.k + (48000 + Q.mob) / Q.Lt;
  const ss = (u) => (u - 2 * u ** 3 + u ** 4) * 16 / 5; // энгийн дам нурууны хотойлтын хэлбэр (max = 1)
  if (t === "sg") {
    const h = Math.max(0.9, L / 18), I = 0.045 * B * h ** 3, M = w * L * L / 8;
    R.geo = { h, ng: Math.max(3, Math.round(B / 2.5)) };
    R.F = [["M_max (L/2)", M / 1000, "МН·м"], ["Q_max тулгуурт", w * L / 2000, "МН"], ["σ доод ирмэгт", M * 0.6 * h / I / 1000, "МПа"]];
    R.d = 5 * q * L ** 4 / (384 * Ec * I); R.main = `M = ${nf(M / 1000, 1)} МН·м`;
    R.shape = (x) => Math.abs(x) <= L / 2 ? ss(x / L + 0.5) : 0;
  } else if (t === "cg") {
    const a = 0.65 * L, hm = Math.max(1.2, L / 40), hp = Math.max(1.6, L / 17), ha = (2 * hm + hp) / 3, I = 0.1 * B * ha * ha, Ip = 0.2 * B * hp * hp * Math.max(1, L / 70); // тулгуур дээр доод хавтан зузаарна (≈ 0.4·L/70 м)
    const Ms = -w * (a ** 3 + L ** 3) / (4 * (2 * a + 3 * L)), Mm = w * L * L / 8 + Ms, Mq = -q * L ** 3 / (4 * (2 * a + 3 * L));
    R.geo = { a, hm, hp, he: Math.max(1.2, 1.15 * hm) };
    R.F = [["M тулгуурт", Ms / 1000, "МН·м"], ["M гол дунд", Mm / 1000, "МН·м"], ["σ тулгуурт", Math.abs(Ms) * hp / 2 / Ip / 1000, "МПа"]];
    R.d = 5 * q * L ** 4 / (384 * Ec * I) + Mq * L * L / (8 * Ec * I); R.main = `M_тулг = ${nfs(Ms / 1000, 1)} МН·м`;
    cost += 2 * (20000 + 600 * Hc + 80 * L) / Q.Lt + 1.5 * L;
    const EI = Ec * I; R.shape = (x) => { const ax = Math.abs(x);
      if (ax <= L / 2) { const u = x / L + 0.5; return q * L ** 4 / (24 * EI) * (u - 2 * u ** 3 + u ** 4) + Mq * L * L * u * (1 - u) / (2 * EI); }
      const xx = L / 2 + a - ax; if (xx < 0) return 0; return Mq * xx * (a * a - xx * xx) / (6 * EI * a); };
  } else if (t === "ar") {
    const f = L / 6, H = w * L * L / (8 * f), Ns = Math.hypot(H, w * L / 2), dr = Math.max(1.2, L / 70), dt = Math.max(1.0, L / 80);
    const Ar = Ns / 2e5, At = H / 2.2e5, Ir = Ar * dr * dr / 6, It = 3 * At * dt * dt / 6;
    const dA = 5 * q * L ** 4 / (384 * 32 * Es * (Ir + It)), dS = 3 * L * (q * L * L / (8 * f)) * L / (Es * At) / (16 * f);
    R.geo = { f, dr, dt };
    R.F = [["H = wL²/8f", H / 1000, "МН"], ["N нумын өсгий", Ns / 1000, "МН"], ["M = qL²/64", q * L * L / 64 / 1000, "МН·м"]];
    R.d = Math.max(dA, dS); R.main = `H = ${nf(H / 1000, 1)} МН`;
    cost += 0.3 * 48000 / Q.Lt;
    R.shape = (x) => Math.abs(x) <= L / 2 ? (dA >= dS ? Math.sin(TAU * (x / L + 0.5)) : Math.sin(Math.PI * (x / L + 0.5))) : 0;
  } else if (t === "tr") {
    const h = Math.max(5, L / 8), n = L >= 40 ? 10 : Math.max(6, 2 * Math.round(L / 9)), F = w * L * L / (8 * h), A = F / 2.2e5, I = A * h * h / 2, th = Math.atan2(h, L / n);
    R.geo = { h, n };
    R.F = [["F бүс = M/h", F / 1000, "МН"], ["D ташуу", w * L / 2 / Math.sin(th) / 1000, "МН"], ["A бүс (2 ферм)", A * 1e4, "см²"]];
    R.d = 1.2 * 5 * q * L ** 4 / (384 * Es * I); R.main = `F_бүс = ${nf(F / 1000, 1)} МН`;
    R.shape = (x) => Math.abs(x) <= L / 2 ? ss(x / L + 0.5) : 0;
  } else if (t === "cs") {
    const a = 0.42 * L, Hp = L / 4.6, as = 12, xl = L / 2 - 6, yl = 0.95 * Hp, l = Math.hypot(xl, yl), sa = yl / l, Tm = w * as / (2 * sa), sd = 0.45 * 1860;
    R.geo = { a, Hp, hd: Math.max(2.2, L / 180) };
    R.F = [["T_max вант", Tm / 1000, "МН"], ["Тросны тоо", Math.ceil(Tm / 125.6), "ш"], ["N тавцан", w * (L / 2) ** 2 / (2 * 0.8 * Hp) / 1000, "МН"]];
    R.d = 1.6 * (q / w) * (sd / 195000) * l / sa; R.main = `T_max = ${nf(Tm / 1000, 2)} МН`;
    const H2 = Hp + Hc; cost += 2 * (30000 + 1200 * H2) / Q.Lt;
    R.shape = (x) => { const ax = Math.abs(x); if (ax <= L / 2) return Math.cos(Math.PI * x / L); return ax <= L / 2 + a ? -0.22 * Math.sin(Math.PI * (ax - L / 2) / a) : 0; };
  } else {
    const f = L / 10, H = w * L * L / (8 * f), Tm = H * Math.sqrt(1 + 16 * (f / L) ** 2), A = Tm / 8.05e5, Hq = q * L * L / (8 * f), dS = Hq * L * 1.05 / (2.0e8 * A);
    R.geo = { f, a: 0.3 * L, c: Math.max(2, L / 100), hd: Math.max(2.5, L / 300), dc: Math.sqrt(4 * A / 2 / 0.8 / Math.PI) };
    R.F = [["H = wL²/8f", H / 1000, "МН"], ["T_max кабель", Tm / 1000, "МН"], ["Ø кабель", R.geo.dc * 1000, "мм"]];
    R.d = q * f / (8 * (g + q / 2)) + 3 * L * dS / (16 * f); R.main = `H = ${nf(H / 1000, 1)} МН`;
    cost += 2 * (30000 + 1000 * (f + Hc)) / Q.Lt + 120 * H / (B * Q.Lt);
    R.shape = (x) => Math.abs(x) <= L / 2 ? 0.75 * Math.sin(TAU * (x / L + 0.5)) + 0.25 * Math.cos(Math.PI * x / L) : 0;
  }
  R.cost = cost; R.lim = t === "su" ? 250 : 400; // зөвшөөрөх хотойлт L/lim
  const ty = TY[t]; R.st = L < ty.f[0] || L > ty.f[1] ? 0 : L < ty.e[0] || L > ty.e[1] ? 1 : 2;
  return R;
}
const REFC = {};
function refCost(nl, lm) { const k = nl + lm; return REFC[k] ||= calcType("sg", 30, nl, lm).cost; }
const STN = ["хэрэгжих боломжгүй ✗", "техникийн хувьд боломжтой", "эдийн засгийн хүрээнд ✓"], STS = ["боломжгүй ✗", "боломжтой", "хэмнэлттэй ✓"];

const TYPE = (X) => {
  const p = X.p, TR = terrain(X), GC = unitGeo("cyl"), GB = unitGeo("box");
  const M = { conc: X.mat("#c3bcb0", { r: 0.85 }), conc2: X.mat("#a8a29e", { r: 0.9 }), steel: X.mat("#5b7083", { m: 0.5, r: 0.42 }), arch: X.mat("#b4532a", { m: 0.35, r: 0.5 }),
    truss: X.mat("#3f6e57", { m: 0.45, r: 0.45 }), cable: X.mat("#e5e7eb", { m: 0.3, r: 0.35 }), mcab: X.mat("#4b5563", { m: 0.6, r: 0.35 }), tower: X.mat("#a33b2b", { m: 0.25, r: 0.55 }),
    pyl: X.mat("#d6d3cd", { r: 0.75 }), dark: X.mat("#374151", { m: 0.5, r: 0.4 }), road: X.mat("#4b5260", { r: 0.95 }) };
  const roadM = new T.MeshStandardMaterial({ roughness: 0.9 });
  const lbT = X.label("", [0, 5.2, 0], { cls: "big" }), lbF = X.label("", [0, 3.6, 0]), lbD = X.label("", [0, 1, 3.4], { cls: "hot" });
  let bg = null, R = null, dirty = true, traffic = false, PATHS = [], rows = 0, cmpDone = false, tChart = "";
  // ---- ачааллын замын бөөмс (InstancedMesh, өнгө: гулзайлт / суналт / шахалт) ----
  const NP = 170, pm = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshBasicMaterial({ toneMapped: false }), NP); X.g.add(pm); pm.frustumCulled = false;
  const PC = [X.col("#fbbf24"), X.col("#ef4444"), X.col("#3b82f6")]; for (let i = 0; i < NP; i++) { pm.setColorAt(i, PC[0]); _m4.makeScale(0, 0, 0); pm.setMatrixAt(i, _m4); }
  const pD = new Float32Array(NP), pP = new Int16Array(NP), pS = new Int16Array(NP), pT = new Int8Array(NP).fill(-1); let pR = 0.04;
  // ---- хотойлтын тууз (×k томруулсан) ----
  const NR = 121, rPos = new Float32Array(NR * 6), rGeo = new T.BufferGeometry(), rIdx = [];
  for (let i = 0; i < NR - 1; i++) { const a = i * 2; rIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  rGeo.setAttribute("position", new T.BufferAttribute(rPos, 3)); rGeo.setIndex(rIdx);
  const rib = new T.Mesh(rGeo, new T.MeshBasicMaterial({ color: X.col("#e11d48"), side: T.DoubleSide, toneMapped: false, transparent: true, opacity: 0.9, depthWrite: false })); rib.frustumCulled = false; rib.renderOrder = 4; X.g.add(rib);
  // ---- хөдөлгөөн: 8 машин (бодит хэмжээгээр барьж, масштабаар багасгана) ----
  const VEH = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const v = truck(X, ["#f59e0b", "#2563eb", "#dc2626", "#16a34a", "#f8fafc", "#7c3aed", "#0891b2", "#eab308"][i], i % 2 === 0); v.visible = false; X.g.add(v); return { g: v, x: 0, z: 0, dir: 1, sp: 1 }; });

  function road(x0, x1, yTop, B) { const len = x1 - x0; if (len <= 0.01) return; const pl = new T.Mesh(new T.PlaneGeometry(len, B), roadM); pl.rotation.x = -Math.PI / 2; pl.position.set((x0 + x1) / 2, yTop + 0.003, 0); bg.add(pl); return pl; }
  const bx = (w, h, d, m, x, y, z) => { const o = new T.Mesh(GB, m); o.scale.set(Math.max(1e-3, w), Math.max(1e-3, h), Math.max(1e-3, d)); o.position.set(x, y, z); bg.add(o); return o; };
  const mem = (a, b, r, m, box) => { const o = new T.Mesh(box ? GB : GC, m); seg(o, a[0], a[1], a[2], b[0], b[1], b[2]); o.scale.x = o.scale.z = box ? 2 * r : r; bg.add(o); return o; };
  const path = (pts, ty) => { const n = pts.length, P = new Float32Array(n * 3), C = new Float32Array(n); let L = 0; pts.forEach((q, i) => { P[i * 3] = q[0]; P[i * 3 + 1] = q[1]; P[i * 3 + 2] = q[2]; if (i) L += Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1], q[2] - pts[i - 1][2]); C[i] = L; }); PATHS.push({ P, C, ty: Uint8Array.from(ty), n, L }); };
  function abut(sg, A, seatY, B, vf) { // эргийн тулгуур (фронт нь x = sg·A)
    const yb = vf.yf - 0.12, h = seatY - yb; X.tag(bx(0.34, h, B + 0.12, M.conc2, sg * (A + 0.07), yb, 0), "Эргийн тулгуур (абатмент) — урвалыг газарт дамжуулна");
    bx(0.12, YD - 0.02 - seatY, B + 0.12, M.conc2, sg * (A + 0.19), seatY, 0);
    for (const z of [-1, 1]) bx(0.9, YD - 0.05 - yb, 0.08, M.conc2, sg * (A + 0.55), yb, z * (B / 2 + 0.1));
  }
  function pierAt(x, yTop, w, d, vf, cap) { const y0 = TR.h(x, 0) - 0.15; X.tag(bx(w, yTop - y0, d, M.conc, x, y0, 0), "Завсрын тулгуур (тулгуур багана)"); if (cap) bx(w * 2.2, 0.1, d * 1.4, M.conc2, x, Math.max(y0, YW - 0.12), 0); return y0; }

  function build() {
    R = calcType(p.type, +p.L, +p.nl, p.lm);
    kill(bg); bg = new T.Group(); X.g.add(bg); PATHS = [];
    const s = R.s, L = R.L, A = R.Lt * s / 2, B = R.B * s, Ls = L * s, vf = valley(A), t = R.t;
    TR.set(vf.f, vf.ww);
    roadM.map?.dispose?.(); roadM.map = roadTex(R.nl, R.B); roadM.map.repeat.set(Math.max(1, R.Lt / 12), 1); roadM.needsUpdate = true;
    // хандах зам (эрэг дээр)
    for (const sg of [-1, 1]) { const x0 = A + 0.12, x1 = 7.8; if (x1 > x0) { bx(x1 - x0, 0.12, B, M.conc2, sg * (x0 + x1) / 2, YD - 0.12, 0); const r = road(-(x1 - x0) / 2, (x1 - x0) / 2, YD, B); if (r) r.position.x = sg * (x0 + x1) / 2; } }
    const deck = (x0, x1, th) => { bx(x1 - x0, th, B, M.conc, (x0 + x1) / 2, YD - th, 0); road(x0, x1, YD, B); for (const z of [-1, 1]) bx(x1 - x0, Math.max(0.02, 0.9 * s), Math.max(0.012, 0.4 * s), M.conc2, (x0 + x1) / 2, YD, z * (B / 2 - Math.max(0.006, 0.2 * s))); };
    const yTop = YD + 0.05;
    if (t === "sg") {
      const h = R.geo.h * s, ts = Math.max(0.02, 0.22 * s), ng = R.geo.ng, sp = B / ng;
      deck(-A - 0.1, A + 0.1, ts);
      for (let i = 0; i < ng; i++) { const z = (i - (ng - 1) / 2) * sp; bx(2 * A + 0.18, h - ts - 0.25 * s, Math.max(0.012, 0.2 * s), M.conc, 0, YD - h + 0.25 * s, z); const fl = bx(2 * A + 0.18, Math.max(0.01, 0.25 * s), Math.max(0.03, 0.7 * s), M.conc, 0, YD - h, z); if (!i) X.tag(fl, "УХТБ гулдмай (I огтлол) — гулзайлтыг даана"); }
      for (const x of [-A, 0, A]) bx(Math.max(0.015, 0.25 * s), h - ts, (ng - 1) * sp, M.conc2, x, YD - h, 0);
      for (const sg of [-1, 1]) { abut(sg, A, YD - h - 0.02, B, vf); }
      for (let k = 0; k < 10; k++) { const z = ((k % 4) - 1.5) * sp * 0.9, x0 = (k / 9 - 0.5) * 1.9 * A, sg = x0 < 0 ? -1 : 1, yb = YD - h * 0.5;
        path([[x0, YD + 0.02, z], [x0, yb, z], [sg * A, yb, z], [sg * (A + 0.07), vf.yf - 0.1, z]], [0, 0, 2]); }
    } else if (t === "cg") {
      const G = R.geo, a = G.a * s, xp = Ls / 2, N = 120, hAt = (xm) => { const xr = Math.abs(xm) / s; if (xr <= L / 2) { const u = 2 * xr / L; return G.hm + (G.hp - G.hm) * u * u; } const v = clamp((L / 2 + G.a - xr) / G.a, 0, 1); return G.he + (G.hp - G.he) * (1 - v) * (1 - v); };
      const pos = [], idx = [], sec = (xm) => { const h = hAt(xm) * s, b = B / 2; return [[0, -b], [0, b], [-0.3 * s, b], [-0.55 * s, 0.3 * B], [-h, 0.26 * B], [-h, -0.26 * B], [-0.55 * s, -0.3 * B], [-0.3 * s, -b]]; };
      const xs = []; for (let i = 0; i <= N; i++) xs.push(-A - 0.05 + (2 * A + 0.1) * i / N);
      const K = 8; for (let j = 0; j < K; j++) { const base = pos.length / 3; for (let i = 0; i <= N; i++) { const S = sec(xs[i]), p0 = S[j], p1 = S[(j + 1) % K]; pos.push(xs[i], YD + p0[0], p0[1], xs[i], YD + p1[0], p1[1]); } for (let i = 0; i < N; i++) { const q = base + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
      for (const e of [0, N]) { const S = sec(xs[e]), c0 = pos.length / 3; pos.push(xs[e], YD - hAt(xs[e]) * s / 2, 0); S.forEach((q) => pos.push(xs[e], YD + q[0], q[1])); for (let j = 0; j < K; j++) e ? idx.push(c0, c0 + 1 + j, c0 + 1 + (j + 1) % K) : idx.push(c0, c0 + 1 + (j + 1) % K, c0 + 1 + j); }
      const gg = new T.BufferGeometry(); gg.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals();
      const bm = new T.Mesh(gg, M.conc); bg.add(bm); X.tag(bm, "Хувьсах өндөртэй хайрцаг огтлолт тасралтгүй дам нуруу (тулгуур дээр L/17, дунд L/40)");
      road(-A - 0.05, A + 0.05, YD, B);
      for (const z of [-1, 1]) bx(2 * A + 0.1, Math.max(0.02, 0.9 * s), Math.max(0.012, 0.4 * s), M.conc2, 0, YD, z * (B / 2 - 0.2 * s));
      for (const sg of [-1, 1]) { pierAt(sg * xp, YD - G.hp * s, Math.max(0.06, 3.5 * s), 0.5 * B, vf, true); abut(sg, A, YD - G.he * s - 0.02, B, vf); }
      const sup = [-A, -xp, xp, A];
      for (let k = 0; k < 12; k++) { const x0 = (k / 11 - 0.5) * 1.9 * A, z = ((k % 3) - 1) * B * 0.25; let si = 0; sup.forEach((q, i) => { if (Math.abs(q - x0) < Math.abs(sup[si] - x0)) si = i; }); const xs2 = sup[si], yb = YD - hAt(x0) * s * 0.5, ab = si === 0 || si === 3;
        path([[x0, YD + 0.02, z], [x0, yb, z], [xs2, YD - hAt(xs2) * s * 0.5, z], [xs2 + (ab ? Math.sign(xs2) * 0.07 : 0), ab ? vf.yf - 0.1 : TR.h(xs2, 0) - 0.05, z]], [0, 0, 2]); }
    } else if (t === "ar") {
      const G = R.geo, f = G.f * s, zr = B / 2 + Math.max(0.03, 0.6 * s), rr = Math.max(0.022, 0.5 * G.dr * s), dt = Math.max(0.03, G.dt * s), ts = Math.max(0.02, 0.25 * s);
      deck(-A - 0.05, A + 0.05, ts);
      const yr = (x) => YD + 4 * f * (x / Ls + 0.5) * (0.5 - x / Ls);
      for (const z of [-zr, zr]) { X.tag(bx(2 * A + 0.1, dt, Math.max(0.03, 1.2 * s), M.arch, 0, YD - dt * 0.6, z), "Татлага (tie) — нумын түлхэлтийг H хүлээж авна (суналт)");
        const pts = []; for (let i = 0; i <= 40; i++) { const x = -Ls / 2 + Ls * i / 40; pts.push([x, yr(x), z]); } const rib = X.tube(pts, rr, M.arch, { seg: 60 }); bg.add(rib); if (z > 0) X.tag(rib, "Ган нум — шахалт N, өндөр f = L/6"); }
      const nh = 14; for (let k = 1; k < nh; k++) { const x = -Ls / 2 + Ls * k / nh; for (const z of [-zr, zr]) { const hg = mem([x, YD + dt * 0.4, z], [x, yr(x) - rr, z], Math.max(0.006, 0.07 * s), M.cable); if (k === 3 && z > 0) X.tag(hg, "Дүүжлүүр — тавцангийн ачааг нуманд өргөнө (суналт)"); }
        if (k % 2 === 0 && yr(x) - YD > 6.5 * s) mem([x, yr(x), -zr], [x, yr(x), zr], rr * 0.55, M.arch); }
      for (const sg of [-1, 1]) abut(sg, A, YD - dt * 0.6 - 0.02, B + 0.2, vf);
      for (let k = 1; k < nh; k++) { const x = -Ls / 2 + Ls * k / nh, sg = x < 0 ? -1 : 1, z = k % 2 ? zr : -zr, pts = [[x, YD + 0.02, z * 0.4], [x, YD + 0.03, z], [x, yr(x), z]], ty = [0, 1];
        for (let i = 1; i <= 8; i++) { const xx = lerp(x, sg * Ls / 2, i / 8); pts.push([xx, yr(xx), z]); ty.push(2); } pts.push([sg * (A + 0.07), vf.yf - 0.1, z]); ty.push(2); path(pts, ty); }
      for (const z of [-zr, zr]) { path([[-A, YD - dt * 0.2, z], [A, YD - dt * 0.2, z]], [1]); path([[A, YD - dt * 0.2, z], [-A, YD - dt * 0.2, z]], [1]); }
    } else if (t === "tr") {
      const G = R.geo, h = G.h * s, n = G.n, pl = Ls / n, zt = B / 2 + Math.max(0.03, 0.5 * s), rc = Math.max(0.016, 0.42 * s), rd = Math.max(0.011, 0.28 * s), yb = YD - Math.max(0.03, 0.4 * s), yt = yb + h, ts = Math.max(0.02, 0.22 * s);
      deck(-A - 0.05, A + 0.05, ts);
      const xb = (i) => -Ls / 2 + i * pl;
      for (const z of [-zt, zt]) {
        for (let i = 0; i < n; i++) { const m = mem([xb(i), yb, z], [xb(i + 1), yb, z], rc, M.truss, true); if (!i && z > 0) X.tag(m, "Доод бүс — суналт (F = M/h)"); }
        for (let i = 1; i < n - 1; i++) { const m = mem([xb(i), yt, z], [xb(i + 1), yt, z], rc, M.truss, true); if (i === 2 && z > 0) X.tag(m, "Дээд бүс — шахалт (тогтворжилт шалгана)"); }
        mem([xb(0), yb, z], [xb(1), yt, z], rc, M.truss, true); mem([xb(n), yb, z], [xb(n - 1), yt, z], rc, M.truss, true);
        for (let i = 1; i < n; i++) mem([xb(i), yb, z], [xb(i), yt, z], rd, M.truss, true);
        for (let i = 1; i < n - 1; i++) { const m = i < n / 2 ? mem([xb(i), yt, z], [xb(i + 1), yb, z], rd, M.truss, true) : mem([xb(i), yb, z], [xb(i + 1), yt, z], rd, M.truss, true); if (i === 1 && z > 0) X.tag(m, "Ташуу гишүүн (Пратт — суналт), босоо — шахалт"); }
      }
      for (let i = 1; i < n; i++) { mem([xb(i), yt, -zt], [xb(i), yt, zt], rd * 0.8, M.truss, true); if (i < n - 1) { mem([xb(i), yt, -zt], [xb(i + 1), yt, zt], rd * 0.5, M.truss, true); mem([xb(i), yt, zt], [xb(i + 1), yt, -zt], rd * 0.5, M.truss, true); } }
      for (let i = 0; i <= n; i++) mem([xb(i), yb, -zt], [xb(i), yb, zt], rd, M.truss, true);
      for (const sg of [-1, 1]) abut(sg, A, yb - rc - 0.02, B + 0.25, vf);
      for (let k = 1; k < n; k++) { const z = k % 2 ? zt : -zt, pts = [[xb(k), YD + 0.02, 0], [xb(k), yb, z]], ty = [0];
        if (k <= n / 2) { let j = k; while (j > 1) { pts.push([xb(j - 1), yt, z]); ty.push(1); pts.push([xb(j - 1), yb, z]); ty.push(2); j--; } pts.push([xb(1), yt, z]); ty.push(2); pts.push([xb(0), yb, z]); ty.push(2); }
        else { let j = k; while (j < n - 1) { pts.push([xb(j + 1), yt, z]); ty.push(1); pts.push([xb(j + 1), yb, z]); ty.push(2); j++; } pts.push([xb(n - 1), yt, z]); ty.push(2); pts.push([xb(n), yb, z]); ty.push(2); }
        const xe = pts[pts.length - 1][0]; pts.push([xe + Math.sign(xe) * 0.07, vf.yf - 0.1, z]); ty.push(2); path(pts, ty); }
    } else if (t === "cs") {
      const G = R.geo, a = G.a * s, Hp = G.Hp * s, hd = Math.max(0.025, G.hd * s), zp = B / 2 + Math.max(0.03, 1.2 * s), lw = Math.max(0.045, (2.4 + L / 150) * s), ns = 8;
      bx(2 * A + 0.1, hd, B, M.steel, 0, YD - hd, 0); road(-A - 0.05, A + 0.05, YD, B); for (const z of [-1, 1]) bx(2 * A + 0.1, Math.max(0.02, 0.9 * s), Math.max(0.012, 0.4 * s), M.conc2, 0, YD, z * (B / 2 - 0.2 * s));
      for (const sg of [-1, 1]) { const xp = sg * Ls / 2, y0 = TR.h(xp, 0) - 0.15;
        for (const z of [-zp, zp]) { const lg = bx(lw, YD + Hp - y0, lw, M.pyl, xp, y0, z); if (sg > 0 && z > 0) X.tag(lg, "Пилон — вантын хүчийг шахалтаар суурьд дамжуулна"); }
        bx(lw, Math.max(0.04, 2 * s), 2 * zp, M.pyl, xp, YD - hd - Math.max(0.04, 2 * s), 0); bx(lw * 0.9, Math.max(0.03, 1.5 * s), 2 * zp, M.pyl, xp, YD + 0.97 * Hp - Math.max(0.03, 1.5 * s), 0); bx(lw * 3, 0.1, 2 * zp + lw * 2, M.conc2, xp, Math.max(y0, YW - 0.1), 0);
        for (const side of [-1, 1]) { const span = side === sg ? a : Ls / 2; for (let k = 1; k <= ns; k++) { const d = span * (0.1 + 0.86 * k / ns), xa = xp + side * d, ya = YD + (0.6 + 0.36 * k / ns) * Hp;
          for (const z of [-1, 1]) { const st = mem([xa, YD - 0.01, z * B / 2], [xp + side * lw * 0.5, ya, z * zp], Math.max(0.007, 0.05 * s), M.cable); if (k === ns && z > 0 && side !== sg && sg > 0) X.tag(st, "Вант (кабель) — тавцанг пилонд өлгөнө, суналт"); }
          if ((k + (side > 0 ? 0 : 1)) % 2 === 0) { const zz = (k % 4 < 2 ? 1 : -1) * B / 2; path([[xa, YD + 0.02, 0], [xa, YD - 0.01, zz], [xp + side * lw * 0.5, ya, zz * zp / (B / 2)], [xp, y0 + 0.1, zz * zp / (B / 2)]], [0, 1, 2]); } } }
        abut(sg, A, YD - hd - 0.02, B, vf); }
      for (const sg of [-1, 1]) path([[sg * 0.02, YD - hd / 2, 0], [sg * Ls / 2, YD - hd / 2, 0]], [2]);
    } else {
      const G = R.geo, f = G.f * s, c = G.c * s, a = A - Ls / 2, hd = Math.max(0.025, G.hd * s), zp = B / 2 + Math.max(0.12, 0.8 * s), lw = Math.max(0.045, (3 + L / 200) * s), yTp = YD + c + f, rc = Math.max(0.016, Math.max(G.dc * 4, 0.4) * s), yan = YD + 0.05;
      bx(2 * A - 0.3, hd, B, M.steel, 0, YD - hd, 0); road(-A + 0.15, A - 0.15, YD, B); for (const z of [-1, 1]) bx(2 * A - 0.3, Math.max(0.02, 0.9 * s), Math.max(0.012, 0.4 * s), M.conc2, 0, YD, z * (B / 2 - 0.2 * s));
      const yc = (x) => { const ax = Math.abs(x); if (ax <= Ls / 2) return YD + c + f * (2 * x / Ls) ** 2; const u = clamp((ax - Ls / 2) / a, 0, 1); return lerp(yTp, yan + 0.15, u) - 4 * 0.035 * a * u * (1 - u); };
      for (const z of [-zp, zp]) { const pts = []; for (let i = 0; i <= 80; i++) { const x = -A + 0.1 + (2 * A - 0.2) * i / 80; pts.push([x, yc(x), z]); } const cb = X.tube(pts, rc, M.mcab, { seg: 120 }); bg.add(cb); if (z > 0) X.tag(cb, "Гол кабель — парабол, унжилт f = L/10 (суналт)"); }
      const nh = 22; for (let k = 1; k < nh; k++) { const x = -Ls / 2 + Ls * k / nh; for (const z of [-1, 1]) mem([x, YD, z * B / 2], [x, yc(x), z * zp], Math.max(0.005, 0.04 * s), M.cable); }
      for (const sg of [-1, 1]) { for (let k = 1; k < 6; k++) { const x = sg * (Ls / 2 + a * k / 6); if (Math.abs(x) > A - 0.35) continue; for (const z of [-1, 1]) mem([x, YD, z * B / 2], [x, yc(x), z * zp], Math.max(0.005, 0.04 * s), M.cable); }
        const xp = sg * Ls / 2, y0 = TR.h(xp, 0) - 0.15;
        for (const z of [-zp, zp]) { const lg = bx(lw, yTp + 0.04 - y0, lw, M.tower, xp, y0, z); if (sg > 0 && z > 0) X.tag(lg, "Цамхаг — кабелийн босоо хүчийг шахалтаар суурьд"); }
        for (const yy of [YD - hd - 0.08, yTp - 0.02, lerp(YD, yTp, 0.55)]) bx(lw * 0.9, Math.max(0.035, 1.6 * s), 2 * zp, M.tower, xp, yy, 0);
        bx(lw * 3, 0.1, 2 * zp + lw * 2, M.conc2, xp, Math.max(y0, YW - 0.1), 0);
        for (const z of [-zp, zp]) { const ab = bx(0.6, YD + 0.26 - (vf.yb - 0.2), 0.2, M.conc2, sg * (A + 0.1), vf.yb - 0.2, z); if (z > 0) X.tag(ab, "Анкерын блок — кабелийн хүчийг газарт (жингээр/үрэлтээр) барина"); }
        bx(0.3, Math.max(0.02, YD - hd - (vf.yb - 0.1)), B, M.conc2, sg * (A - 0.2), vf.yb - 0.1, 0);
        for (let k = 0; k < 5; k++) { const x0 = sg * (Ls / 2) * (0.1 + 0.18 * k), zz = (k % 2 ? 1 : -1), pts = [[x0, YD + 0.02, 0], [x0, YD, zz * B / 2], [x0, yc(x0), zz * zp]], ty = [0, 1];
          for (let i = 1; i <= 8; i++) { const xx = lerp(x0, xp, i / 8); pts.push([xx, yc(xx), zz * zp]); ty.push(1); }
          if (k % 2) { for (let i = 1; i <= 6; i++) { const xx = lerp(xp, sg * (A - 0.1), i / 6); pts.push([xx, yc(xx), zz * zp]); ty.push(1); } pts.push([sg * (A + 0.2), vf.yb - 0.1, zz * zp]); ty.push(2); }
          else { pts.push([xp, y0 + 0.1, zz * zp]); ty.push(2); }
          path(pts, ty); } }
    }
    shadow(bg);
    pR = clamp(0.6 * s, 0.03, 0.07);
    for (let i = 0; i < NP; i++) { pP[i] = (Math.random() * PATHS.length) | 0; pS[i] = 0; pD[i] = Math.random() * (PATHS[pP[i]]?.L || 1); pT[i] = -1; }
    // хотойлтын тууз
    let mx = 0; for (let i = 0; i < NR; i++) mx = Math.max(mx, Math.abs(R.shape(((i / (NR - 1)) - 0.5) * R.Lt)));
    const amp = mx > 0 ? 0.3 / mx : 0, zr = B / 2 + Math.max(0.05, 1.5 * s) + 0.03;
    for (let i = 0; i < NR; i++) { const xr = ((i / (NR - 1)) - 0.5) * R.Lt, x = xr * s, y = YD + 0.06 - R.shape(xr) * amp; rPos[i * 6] = x; rPos[i * 6 + 1] = y + 0.025; rPos[i * 6 + 2] = zr; rPos[i * 6 + 3] = x; rPos[i * 6 + 4] = y - 0.025; rPos[i * 6 + 5] = zr; }
    rGeo.attributes.position.needsUpdate = true;
    const kx = R.d > 0 ? 0.3 / (R.d * s * (mx || 1)) : 0;
    // машинууд
    const nv = Math.min(8, 2 * R.nl), sc = s;
    VEH.forEach((v, i) => { v.g.visible = false; if (i >= nv) return; const ln = i % R.nl, dir = ln < R.nl / 2 ? 1 : -1; v.z = ((ln - (R.nl - 1) / 2) * 3.5) * s; v.dir = dir; v.x = (Math.floor(i / R.nl) * 0.5 + (ln * 0.37) % 1 - 0.5) * 2 * (A + 0.8); v.sp = clamp(22 * s, 0.6, 2.4) * (0.9 + 0.2 * ((i * 7) % 5) / 5); v.g.scale.setScalar(sc); v.g.rotation.y = dir > 0 ? 0 : Math.PI; });
    // шошго
    const hTop = t === "cs" ? YD + R.geo.Hp * s : t === "su" ? YD + (R.geo.f + R.geo.c) * s : t === "ar" ? YD + R.geo.f * s : t === "tr" ? YD + R.geo.h * s : YD;
    lbT.pos[1] = Math.max(3.4, hTop + 1.1); lbF.pos[1] = Math.max(2.6, hTop + 0.45); lbF.pos[0] = t === "cs" || t === "su" ? Ls / 2 : 0;
    setL(lbT, `${TY[t].sh} · L = ${L} м · 1:${nf(10 / s, 0)}`); setL(lbF, R.main);
    lbD.pos[0] = 0; lbD.pos[1] = YD - 0.25; lbD.pos[2] = zr;
    setL(lbD, `δ_тээвэр = ${nf(R.d * 1000, 0)} мм = L/${nf(L / Math.max(R.d, 1e-6), 0)} · тууз ×${nf(kx, 0)}`);
    lbD.show(traffic); rib.visible = traffic;
    chart(); dirty = false;
  }
  function chart() {
    const key = p.nl + p.lm + "|" + p.L; if (key === tChart) return; tChart = key;
    const ref = refCost(+p.nl, p.lm);
    TYK.forEach((k, i) => { const pts = []; for (let L = 20; L <= 400; L += 10) if (L >= TY[k].f[0] && L <= TY[k].f[1]) pts.push([L, calcType(k, L, +p.nl, p.lm).cost / ref]); X.plotSet(i, pts); });
    X.chartCfg({ lines: [{ x: +p.L, n: "L = " + p.L + " м", c: "#0f172a" }] });
  }
  function rec(Rr, tag) {
    const idx = Rr.cost / refCost(Rr.nl, Rr.lm);
    X.row([TY[Rr.t].sh + (tag || ""), Rr.L, nf(Rr.F[0][1], 2) + " " + Rr.F[0][2], Rr.d * 1000, "L/" + nf(Rr.L / Math.max(Rr.d, 1e-6), 0), Rr.Q.s + Rr.Q.r + Rr.Q.k, Rr.Q.tc, idx, STN[Rr.st].replace(/ [✓✗]/, "")]);
  }
  const I = {
    title: "Гүүрийн төрөл ба гол алгал: хүч, хотойлт, материал, өртөг",
    goal: "Ижил гол алгалд (20–400 м) зургаан үндсэн системийн гүүрийг голын хөндийн диорама дээр барьж, байнгын ба тээврийн ачааллын <b>ачааллын зам</b>, дотоод хүч, хотойлт, материалын хэмжээ, <b>өртгийн индексийг</b> харьцуулж, төрөл бүрийн эдийн засгийн алгалын хүрээг тогтооно.",
    kit: ["Голын хөндийн диорама (масштаб 1:59 … 1:1200 — алгалаас хамаарна)", "Гүүрийн 6 загвар: УХТБ гулдмай, хайрцаг огтлолт тасралтгүй, татлагатай нум, Пратт ферм, вант, дүүжин", "Тээврийн ачаалал: А14 (СП 35.13330 / БНбД) ба LM1 (EN 1991-2)", "Ачааллын замын визуалчлал (шар — гулзайлт, улаан — суналт, цэнхэр — шахалт)", "Тооцооны хүснэгт ба өртөг–алгалын график"],
    theory: `<p><b>Ачаалал.</b> Байнгын: g = B·(25·t<sub>бет</sub> + 9.81·m<sub>ган</sub>/1000 + 2.6) кН/м (асфальт, тусгаарлагч 2.6 кН/м²). Тээврийн А14: эгнээнд тандем 2×137 кН (1.5 м) ба жигд 13.7 кН/м (2-р эгнээнээс 0.6), динамик коэффициент 1+μ = 1 + (45 − λ)/135 ≥ 1; LM1: тандем 2×300/200/100 кН, 9 ба 2.5 кН/м². Харьцуулалтад L/2 моментоор эквивалент q<sub>экв</sub> = 8M/L².</p>
<p><b>Энгийн дам нуруу:</b> M = wL²/8, δ = 5qL⁴/(384EI), h ≈ L/18. <b>Тасралтгүй</b> (a = 0.65L, L, a): гурван моментын тэгшитгэл M<sub>тулг</sub> = −w(a³+L³)/[4(2a+3L)], M<sub>дунд</sub> = wL²/8 + M<sub>тулг</sub>; хайрцгийн өндөр L/17 (тулгуур) → L/40 (дунд).</p>
<p><b>Нум</b> (f = L/6): түлхэлт <b>H = wL²/8f</b>, өсгийд N = √(H² + (wL/2)²); татлага H-ийг хүлээнэ. Хагас алгалын ачаалалд M ≈ qL²/64 — нумын хотойлтыг энэ тохиолдол тодорхойлно. <b>Ферм</b> (h = L/8): бүсний хүч F = M/h, ташуу D = Q/sinθ.</p>
<p><b>Вант:</b> вант бүр тавцангийн a ≈ 12 м хэсгийг даана: T = w·a/(2 sinα) (2 хавтгай), σ ≤ 0.45f<sub>pk</sub> = 837 МПа; тавцан шахалттай. <b>Дүүжин</b> (f = L/10): H = wL²/8f, T<sub>max</sub> = H√(1+16(f/L)²); анкерын блок H-ийг хүлээнэ.</p>
<p>Тээврийн ачааллын хотойлтын хязгаар: дам нуруут, нуман, фермэн системд СНиП 2.05.03-84 (СП 35.13330) [δ] = L/400 (AASHTO LRFD — L/800); вант гүүрт ≈ L/400, дүүжин гүүрт ≈ L/250 (JTG D65-05) — кабельт системд тусгай техникийн нөхцөлөөр тогтооно. Энд дам нуруут, нуман, фермэн, вант системийг L/400-тай, дүүжинг L/250-тай харьцуулна. Өртгийн индекс = (материал + тулгуур/пилон/анкер + бэлтгэл ажил) $/м² ÷ 30 м УХТБ гулдмайт гүүрийн $/м² (ойролцоо загвар). Боломжит алгал: гулдмай 10–60, тасралтгүй хайрцаг 40–330, нум 50–550, ферм 40–550, вант 100–1100, дүүжин 250–2000 м.</p>`,
    safety: "Бодит гүүрийн төсөлд энэ харьцуулалт нь зөвхөн <b>урьдчилсан сонголтын</b> (концепцийн) түвшний ойролцоо тооцоо юм. Эцсийн шийдвэрийг газрын гадарга, гидрологи, геотехник, газар хөдлөлт (УБ — 8 балл), барилгын арга, ашиглалт-засварын зардлыг харгалзсан нарийвчилсан тооцоо, норм (СП 35.13330, БНбД) ба экспертизээр гаргана.",
    steps: ["Гүүрийн төрөл ба гол алгалыг сонгож, 3D загвар, масштабыг ажигла", "«Ачааллын зам»-ыг асааж, ачаа ямар гишүүнээр (суналт/шахалт/гулзайлт) тулгуурт хүрэхийг тайлбарла", "«Хөдөлгөөн» товчоор тээврийг явуулж, хотойлт L/δ-г зөвшөөрөх [L/400] (дүүжин гүүрт [L/250])-тай харьцуул", "«Бүртгэх»-ээр одоогийн хувилбарыг хүснэгтэд нэм", "«Бүх төрлийг харьцуулах» — ижил алгалд 6 төрлийн хүч, материал, өртгийг харьцуул", "Алгалыг 20 → 400 м өөрчилж, графикаас төрөл бүрийн эдийн засгийн хүрээг тодорхойл"],
    params: [
      { k: "type", n: "Гүүрийн төрөл", opts: TYK.map((k) => [k, TY[k].n]), v: "cs" },
      { k: "L", n: "Гол алгал L", u: "м", min: 20, max: 400, step: 5, v: 180 },
      { k: "nl", n: "Эгнээний тоо", opts: [["2", "2 эгнээ (B = 11 м)"], ["4", "4 эгнээ (B = 18 м)"], ["6", "6 эгнээ (B = 25 м)"]], v: "2" },
      { k: "lm", n: "Тээврийн ачаалал", opts: [["A14", "А14 (СП 35.13330 / БНбД)"], ["LM1", "LM1 (EN 1991-2)"]], v: "A14" },
      { k: "path", n: "Ачааллын замыг харуулах", bool: true, v: true },
    ],
    actions: [{ k: "go", n: "Хөдөлгөөн эхлүүлэх", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "plus" }, { k: "cmp", n: "Бүх төрлийг харьцуулах", icon: "check" }],
    chart: { x: "Гол алгал L, м", y: "Өртгийн индекс (30 м гулдмай = 1)", type: "line", series: TYK.map((k) => ({ n: TY[k].sh, c: TY[k].c })), xr: [20, 400] },
    cols: ["Төрөл", "L, м", "Гол хүч", "δ, мм", "L/δ", "Ган, кг/м²", "Бетон, м³/м²", "Өртгийн индекс", "Үнэлгээ"],
    view: { pos: [0, 11.4, 13.4], target: [0, 1.4, 0.3] },
    reset() { traffic = false; X.act("go", { n: "Хөдөлгөөн эхлүүлэх", icon: "play", on: false }); rows = 0; cmpDone = false; X.clearRows(); X.result(null); tChart = ""; dirty = true; build(); },
    onParam(k) { if (k === "path") return; dirty = true; if (k === "type") X.step(0); if (k === "L" && rows) X.step(5); },
    onAction(k) {
      if (dirty) build();
      if (k === "go") { traffic = !traffic; X.act("go", { n: traffic ? "Хөдөлгөөн зогсоох" : "Хөдөлгөөн эхлүүлэх", icon: traffic ? "pause" : "play", on: traffic }); rib.visible = traffic; lbD.show(traffic); if (traffic) X.step(2); return; }
      if (k === "rec") { rec(R); rows++; X.step(3);
        X.result(`<b>${TY[R.t].n}</b>, L = ${R.L} м: ${R.F.map((f) => `${f[0]} = ${nf(f[1], 2)} ${f[2]}`).join("; ")}. Хотойлт ${nf(R.d * 1000, 0)} мм (L/${nf(R.L / R.d, 0)} ${R.L / R.d >= R.lim ? "≥" : "<"} [L/${R.lim}] ${R.L / R.d >= R.lim ? "✓" : "✗"}). Өртгийн индекс ${nf(R.cost / refCost(R.nl, R.lm), 2)} — ${STN[R.st]}.`); return; }
      if (k === "cmp") {
        const all = TYK.map((t) => calcType(t, R.L, R.nl, R.lm)); all.forEach((r) => rec(r)); rows += 6; cmpDone = true; X.step(4);
        const ok = all.filter((r) => r.st > 0).sort((a, b) => a.cost - b.cost), ref = refCost(R.nl, R.lm);
        X.result(ok.length ? `L = ${R.L} м-т техникийн хувьд боломжтой ${ok.length} төрлөөс хамгийн хямд нь <b>${TY[ok[0].t].n}</b> (индекс ${nf(ok[0].cost / ref, 2)})${ok[1] ? `, дараа нь ${TY[ok[1].t].sh.toLowerCase()} (${nf(ok[1].cost / ref, 2)})` : ""}${ok[2] ? `, ${TY[ok[2].t].sh.toLowerCase()} (${nf(ok[2].cost / ref, 2)})` : ""}. ${all.filter((r) => r.st === 0).map((r) => TY[r.t].sh).join(", ") || "Бүх төрөл"}${all.some((r) => r.st === 0) ? " — энэ алгалд хэрэгжих боломжгүй." : " боломжтой."} Алгал ихсэх тусам байнгын ачаалал (өөрийн жин) давамгайлж, кабельт системүүд давуу болдог.` : "Энэ алгалд боломжтой төрөл алга.");
      }
    },
    tick(dt) {
      if (dirty) build();
      if (!R) return;
      // ачааллын зам
      pm.visible = !!p.path;
      if (p.path && PATHS.length) { if (!I._ps) { I._ps = 1; X.step(1); }
        const sp = 1.6;
        for (let i = 0; i < NP; i++) { const P = PATHS[pP[i]]; if (!P) continue; pD[i] += sp * dt; let s2 = pS[i];
          while (s2 < P.n - 2 && pD[i] > P.C[s2 + 1]) s2++;
          if (pD[i] >= P.L) { pP[i] = (Math.random() * PATHS.length) | 0; pD[i] = 0; s2 = 0; }
          pS[i] = s2; const Q = PATHS[pP[i]], a = Q.C[s2], b = Q.C[s2 + 1] ?? a, u = b > a ? clamp((pD[i] - a) / (b - a), 0, 1) : 0, o = s2 * 3;
          const x = lerp(Q.P[o], Q.P[o + 3] ?? Q.P[o], u), y = lerp(Q.P[o + 1], Q.P[o + 4] ?? Q.P[o + 1], u), z = lerp(Q.P[o + 2], Q.P[o + 5] ?? Q.P[o + 2], u);
          _m4.makeScale(pR, pR, pR); _m4.setPosition(x, y, z); pm.setMatrixAt(i, _m4);
          const ty = Q.ty[Math.min(s2, Q.ty.length - 1)]; if (ty !== pT[i]) { pT[i] = ty; pm.setColorAt(i, PC[ty]); pm.instanceColor.needsUpdate = true; } }
        pm.instanceMatrix.needsUpdate = true; }
      // тээвэр
      const A = R.Lt * R.s / 2, lim = Math.min(7.6, A + 2.5);
      const nv = Math.min(8, 2 * R.nl);
      VEH.forEach((v, i) => { v.g.visible = traffic && i < nv; if (!v.g.visible) return;
        v.x += v.dir * v.sp * dt; if (v.x > lim) v.x = -lim; if (v.x < -lim) v.x = lim; v.g.position.set(v.x, YD, v.z); });
    },
    read() {
      if (!R) return [];
      const idx = R.cost / refCost(R.nl, R.lm);
      return [["Төрөл", TY[R.t].sh], ["L / нийт урт", `${R.L} / ${nf(R.Lt, 0)}`, "м"], ["Масштаб", "1:" + nf(10 / R.s, 0)], ["g (байнгын)", nf(R.g, 0), "кН/м"], ["q_экв (тээвэр)", nf(R.q, 1), "кН/м"],
        ...R.F.map((f) => [f[0], Number.isInteger(f[1]) ? String(f[1]) : nf(f[1], Math.abs(f[1]) >= 100 ? 0 : 2), f[2]]), ["δ тээвэр", nf(R.d * 1000, 0), "мм"], ["L/δ", "1/" + nf(R.L / Math.max(R.d, 1e-6), 0) + (R.L / R.d >= R.lim ? " ✓" : " ✗")],
        ["Ган + арматур", nf(R.Q.s + R.Q.r + R.Q.k, 0), "кг/м²"], ["Бетон", nf(R.Q.tc, 2), "м³/м²"], ["Өртгийн индекс", nf(idx, 2)], ["Үнэлгээ", STS[R.st]]];
    },
    snap: () => ({ traffic, rows: X.rows.length }),
    load(s) { if (!s) return; dirty = true; build(); traffic = !!s.traffic; rib.visible = traffic; lbD.show(traffic); X.act("go", { n: traffic ? "Хөдөлгөөн зогсоох" : "Хөдөлгөөн эхлүүлэх", icon: traffic ? "pause" : "play", on: traffic }); },
    dispose() { roadM.map?.dispose?.(); roadM.dispose(); GC.dispose(); GB.dispose(); },
  };
  return I;
};

/* ======================= load — статик туршилт, нөлөөллийн шугам ======================= */
const TRK = { dx: [0, -3.8, -5.15] };
const GIRH = { 18: 1.05, 24: 1.35, 33: 1.75, 42: 2.2 };
const SCH = { "1": "1 машин", "2a": "2 машин хажуу хажуудаа", "2l": "2 машин дараалан", "4": "4 машин (2 × 2)", "6": "6 машин (2 × 3)" };
const LOAD = (X) => {
  const p = X.p, s = 0.3, TR = terrain(X), GB = unitGeo("box"), ZG = [-4.6, -2.3, 0, 2.3, 4.6], SZ2 = 52.9, BW = 11.5, Ec = 3.6e7, KX = 40, NS = 41;
  const M = { conc: X.mat("#c9c2b6", { r: 0.8 }), conc2: X.mat("#a8a29e", { r: 0.9 }), scaf: X.mat("#d97706", { m: 0.4, r: 0.45 }), dark: X.mat("#1f2937", { m: 0.4, r: 0.5 }), sg: X.mat("#f97316", { r: 0.5, e: "#7c2d12", ei: 0.4 }), lvdt: X.mat("#cbd5e1", { m: 0.7, r: 0.3 }), glass: X.mat("#9fb4c8", { r: 0.3 }) };
  const roadM = new T.MeshStandardMaterial({ roughness: 0.9, map: roadTex(2, BW) });
  const R0 = rng(seed0()), KS = 1 / (1.12 + 0.18 * R0()), RHO = 0.025 + 0.04 * R0();
  const TW = []; for (let k = 0; k < 6; k++) TW.push([70, 120, 120].map((P) => P * (1 + 0.025 * gss(R0))));
  const BS = bendSet(), TRUCKS = [0, 1, 2, 3, 4, 5].map((k) => { const g = truck(X, ["#f59e0b", "#2563eb", "#dc2626", "#16a34a", "#7c3aed", "#0891b2"][k]); g.scale.setScalar(s); g.visible = false; X.g.add(g); return g; });
  let L = 33, A = 0, h = 1.75, Ig = 0.48, yb = 1.15, bg = null, vf = null, built = "";
  let xc = -1.6, xt = 20, phase = "off", tHold = 0, tRes = 0, peakT = null, nst = 0, tNz = 9, csig = "", dsig = "", rdPend = false;
  const D = new Float64Array(5 * NS), DP = new Float64Array(5 * NS), shown = { dm: [0, 0, 0, 0, 0], em: [0, 0, 0, 0, 0] };
  const PL = [], GAU = []; let daq = null, platY = 0, gbY = 0;
  const lbT = X.label("", [0, 3.4, 0], { cls: "big" }), lbD = X.label("", [0, 0.9, 2.2], { cls: "hot" });
  const Gf = (x, a) => { const b = L - a; return x <= a ? b * x * (L * L - b * b - x * x) / (6 * L) : a * (L - x) * (L * L - a * a - (L - x) ** 2) / (6 * L); };
  const ilM = (x, a) => x < 0 || x > L ? 0 : x <= a ? x * (L - a) / L : a * (L - x) / L;
  const ilQ = (x, a) => x < 0 || x > L ? 0 : x < a ? -x / L : 1 - x / L;
  const ilR = (x) => x < 0 || x > L ? 0 : 1 - x / L;
  const shC = (z, i) => 0.2 + z * ZG[i] / SZ2, shT = (z, i) => 0.75 * shC(z, i) + 0.05;
  const Mdes = () => { const mu = Math.max(1, 1 + (45 - L) / 135); return 2 * mu * 137.3 * (L - 1.5) / 2 + 13.73 * L * L / 8 * 1.6; };
  function layout() {
    const ecc = p.lat === "ecc", pair = ecc ? [-2.75, 0.05] : [-1.6, 1.6], one = ecc ? -2.75 : 0, o = [];
    if (p.sch === "1") o.push([0, one]); else if (p.sch === "2a") o.push([0, pair[0]], [0, pair[1]]); else if (p.sch === "2l") o.push([0, one], [1, one]);
    else { const nr = p.sch === "4" ? 2 : 3; for (let r = 0; r < nr; r++) o.push([r, pair[0]], [r, pair[1]]); }
    return o.map(([row, z], k) => ({ row, z, k, w: TW[k] }));
  }
  function axles(xf) { const o = []; for (const t of layout()) for (let j = 0; j < 3; j++) o.push([xf - t.row * 10 + TRK.dx[j], t.w[j], t.z]); return o; }
  // Нөлөө: M(L/2), гулдмай бүрийн тооцоот/бодит (ks) хотойлт (м), деформаци (με)
  function eff(xf) {
    const r = { M: 0, dC: [0, 0, 0, 0, 0], dT: [0, 0, 0, 0, 0], eC: [0, 0, 0, 0, 0], eT: [0, 0, 0, 0, 0], ax: axles(xf), P: 0 };
    for (const [x, P, z] of r.ax) { if (x < 0 || x > L) continue; r.P += P; const g = Gf(L / 2, x), m = ilM(x, L / 2); r.M += P * m;
      for (let i = 0; i < 5; i++) { const c = shC(z, i), t = shT(z, i); r.dC[i] += P * c * g / (Ec * Ig); r.dT[i] += KS * P * t * g / (Ec * Ig); r.eC[i] += P * c * m * yb / (Ec * Ig) * 1e6; r.eT[i] += KS * P * t * m * yb / (Ec * Ig) * 1e6; } }
    return r;
  }
  const creep = () => phase === "hold" ? 0.035 * (1 - Math.exp(-tHold / 5)) : 0;
  const resF = () => 0.45 + 0.55 * Math.exp(-tRes / 8);
  const stable = () => phase === "hold" && 0.035 * (Math.E - 1) * Math.exp(-tHold / 5) < 0.02;
  function field() { // гулдмай бүрийн хотойлтын шугам (бодит), D[i*NS+j] — м
    D.fill(0);
    if (phase === "res" && peakT) { const f = RHO * resF(); for (let k = 0; k < D.length; k++) D[k] = DP[k] * f; return; }
    const ax = axles(xc), cf = 1 + creep();
    for (const [x, P, z] of ax) { if (x < 0 || x > L) continue; for (let j = 0; j < NS; j++) { const g = Gf(L * j / (NS - 1), x) * P * KS * cf / (Ec * Ig); for (let i = 0; i < 5; i++) D[i * NS + j] += g * shT(z, i); } }
  }
  const defAt = (xm, zm) => { const xr = xm / s + L / 2; if (xr <= 0 || xr >= L) return 0; const fj = xr / L * (NS - 1), j = Math.min(NS - 2, fj | 0), u = fj - j, ti = clamp((zm / s + 4.6) / 2.3, 0, 4), i = Math.min(3, ti | 0), v = ti - i;
    const a = lerp(D[i * NS + j], D[i * NS + j + 1], u), b = lerp(D[(i + 1) * NS + j], D[(i + 1) * NS + j + 1], u); return lerp(a, b, v) * KX * s; };
  function build() {
    L = +p.L; h = GIRH[L] || 1.75; Ig = 0.09 * h ** 3; yb = 0.66 * h; A = L * s / 2;
    kill(bg); bg = new T.Group(); X.g.add(bg); BS.clear(); PL.length = 0; GAU.length = 0;
    vf = valley(A); TR.set(vf.f, vf.ww);
    const B = BW * s, hs = h * s, ts = 0.2 * s; gbY = YD - hs;
    roadM.map.repeat.set(L / 12, 1);
    approach(bg, GB, M.conc2, roadM, A, B);
    X.tag(BS.box(bg, 2 * A + 0.2, ts, B, M.conc, 0, YD - ts, 0), "Тавцангийн хавтан (монолит, 200 мм)"); BS.plane(bg, 2 * A + 0.2, B - 0.02, roadM, 0, YD + 0.004, 0);
    for (const z of [-1, 1]) { BS.box(bg, 2 * A + 0.2, 0.27, 0.075, M.conc2, 0, YD, z * (B / 2 - 0.04)); BS.box(bg, 2 * A + 0.2, 0.05, 0.42, M.conc2, 0, YD, z * (B / 2 - 0.29)); }
    for (let i = 0; i < 5; i++) { const z = ZG[i] * s; BS.box(bg, 2 * A + 0.16, hs - ts - 0.075, 0.055, M.conc, 0, gbY + 0.075, z); const f = BS.box(bg, 2 * A + 0.16, 0.075, 0.2, M.conc, 0, gbY, z);
      X.tag(f, `G${i + 1} — УХТБ гулдмай (h = ${nf(h * 1000, 0)} мм, I = ${nf(Ig, 3)} м⁴)`);
      for (const sg of [-1, 1]) { const be = new T.Mesh(GB, M.dark); be.scale.set(0.12, 0.03, 0.14); be.position.set(sg * A, gbY - 0.03, z); bg.add(be); } }
    for (const sg of [-1, 1]) { const dg = new T.Mesh(GB, M.conc2); dg.scale.set(0.07, hs - ts - 0.08, ZG[4] * 2 * s); dg.position.set(sg * (A - 0.05), gbY + 0.08, 0); bg.add(dg); abutment(X, bg, GB, M.conc2, sg, A, gbY - 0.03, B, vf.yf); }
    // ширээ хэлбэрийн шат (scaffold) ба LVDT, деформацийн мэдрэгч
    platY = Math.max(gbY - 0.72, YW + 0.06); const zE = ZG[4] * s + 0.15, by = (x, z) => TR.h(x, z) - 0.04;
    for (const x of [-0.22, 0.22]) for (const z of [-zE, zE]) { const y0 = by(x, z), c = new T.Mesh(GB, M.scaf); c.scale.set(0.035, platY - y0, 0.035); c.position.set(x, y0, z); bg.add(c); }
    for (const x of [-0.22, 0.22]) { const c = new T.Mesh(GB, M.scaf); c.scale.set(0.03, 0.03, 2 * zE); c.position.set(x, (platY + YW) / 2, 0); bg.add(c); }
    const pf = new T.Mesh(GB, M.scaf); pf.scale.set(0.52, 0.04, 2 * zE + 0.06); pf.position.set(0, platY - 0.04, 0); bg.add(pf); X.tag(pf, "Хэмжилтийн шат (scaffold) — LVDT-г голын ёроолоос тулгана");
    for (let i = 0; i < 5; i++) { const z = ZG[i] * s, bd = X.cyl(0.035, 0.035, 0.16, M.lvdt, { seg: 12 }); bd.position.set(0, platY, z); bg.add(bd); if (i === 2) X.tag(bd, "LVDT ±50 мм (0.01 мм нарийвчлал) — гулдмайн дундах хотойлт");
      const pl = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1, 8).translate(0, 0.5, 0), M.lvdt); pl.position.set(0, platY + 0.16, z); bg.add(pl); PL.push(pl);
      const gg = new T.Mesh(GB, M.sg); gg.scale.set(0.12, 0.012, 0.05); gg.position.set(0.18, gbY - 0.012, z); bg.add(gg); GAU.push(gg); if (i === 2) X.tag(gg, "Деформацийн мэдрэгч (тензорезистор, 120 Ом, суурь 100 мм) — доод ирмэгийн ε"); }
    // DAQ, кабель, тахеометр
    const dx = -A - 0.95, dz = 2.55, dy = TR.h(dx, dz);
    daq = X.device({ w: 1.5, h: 0.95, d: 0.7, color: "#e2e8f0", screen: { w: 1.32, h: 0.62, y: 0.55, bg: "#06120d", px: 360 }, label: "DAQ" }); daq.g.position.set(dx, dy, dz); daq.g.rotation.y = 0.35; bg.add(daq.g); X.tag(daq.g, "Өгөгдөл цуглуулагч (DAQ) — 5 LVDT + 5 тензо, 10 Гц");
    const cp = [[0, platY + 0.03, zE], [-0.3 * vf.xf, TR.h(-0.3 * vf.xf, zE + 0.2) + 0.03, zE + 0.2], [-vf.xf, TR.h(-vf.xf, 2.4) + 0.03, 2.4], [-A, TR.h(-A - 0.05, 2.5) + 0.03, 2.5], [dx + 0.3, dy + 0.05, dz]];
    bg.add(X.tube(cp, 0.018, "#111827"));
    const tsx = A + 0.9, tsz = 2.5, tsy = TR.h(tsx, tsz); for (let k = 0; k < 3; k++) { const a = k * TAU / 3, lg = new T.Mesh(GB, M.dark); seg(lg, tsx + Math.cos(a) * 0.32, tsy, tsz + Math.sin(a) * 0.32, tsx, tsy + 0.95, tsz); lg.scale.x = lg.scale.z = 0.025; bg.add(lg); }
    const ts2 = X.box(0.2, 0.26, 0.18, "#facc15"); ts2.position.set(tsx, tsy + 0.95, tsz); bg.add(ts2); X.tag(ts2, "Тахеометр — тулгуурын суулт, тавцангийн хэвгийг хянах");
    shadow(bg); built = String(L); dsig = ""; csig = "";
    lbT.pos[1] = YD + 1.5; setL(lbT, `УХТБ гулдмайт гүүр L = ${L} м · 5 гулдмай · 1:${nf(10 / s, 0)} · хотойлт ×${KX}`);
  }
  function chart() {
    const ch = p.ch, a = +p.a * L, sig = [ch, p.il, p.a, nf(xc, 1), phase, X.rows.length, L, p.sch, p.lat, ch === "gd" ? nf(shown.dm[2], 2) : ""].join("|"); if (sig === csig) return; csig = sig;
    if (ch === "il") {
      const f = p.il === "M" ? (x) => ilM(x, a) : p.il === "Q" ? (x) => ilQ(x, a) : p.il === "RA" ? ilR : (x) => x < 0 || x > L ? 0 : Gf(L / 2, x) / (5 * Ec * Ig) * 100 * 1000;
      const pts = []; for (let i = 0; i <= 120; i++) { const x = L * i / 120; if (p.il === "Q" && Math.abs(x - a) < L / 240) { pts.push([a - 1e-6, f(a - 1e-3)], [a, f(a + 1e-3)]); } else pts.push([x, f(x)]); }
      const st = []; if (phase !== "off" && phase !== "res") for (const [x] of axles(xc)) if (x >= 0 && x <= L) st.push([x, 0], [x, f(x)], [x, 0]);
      X.chartCfg({ x: "Ачааны байрлал x, м", y: { M: "η_M(a), м", Q: "η_Q(a)", RA: "η_R(A)", D: "η_δ(L/2), мм/100 кН" }[p.il], type: "line", fit: false, xr: [0, L], yr: p.il === "Q" ? [-1, 1] : undefined, series: [{ n: { M: `M(a = ${nf(a, 1)} м)`, Q: `Q(a = ${nf(a, 1)} м)`, RA: "R_A", D: "δ(L/2)" }[p.il], c: "#2563eb" }, { n: "тэнхлэгүүд", c: "#e11d48" }], lines: p.il === "M" || p.il === "Q" ? [{ x: a, n: "a", c: "#64748b" }] : [] });
      X.plotSet(0, pts); X.plotSet(1, st);
    } else if (ch === "gd") {
      const e = eff(xc), cf = phase === "hold" || phase === "drive" ? 1 : 0;
      X.chartCfg({ x: "Гулдмайн дугаар", y: "Хотойлт δ, мм", type: "both", fit: false, xr: [0.5, 5.5], yr: undefined, lines: [], series: [{ n: "хэмжсэн", c: "#e11d48" }, { n: "тооцоот (Курбон)", c: "#2563eb" }] });
      X.plotSet(0, shown.dm.map((v, i) => [i + 1, v])); X.plotSet(1, e.dC.map((v, i) => [i + 1, v * 1000 * cf]));
    } else {
      const ms = [], cs = []; for (const r of X.rows) if (/^\d/.test(String(r[0]))) { ms.push([r[2], r[4]]); cs.push([r[2], r[5]]); }
      X.chartCfg({ x: "M(L/2) туршилтын, кН·м", y: "Дундаж хотойлт δ̄, мм", type: "both", fit: true, xr: undefined, yr: undefined, lines: [], series: [{ n: "хэмжсэн", c: "#e11d48" }, { n: "тооцоот", c: "#2563eb" }] });
      X.plotSet(0, ms); X.plotSet(1, cs);
    }
  }
  function optX() { let bx = 0, bm = -1; for (let x = -2; x <= L + 30; x += 0.05) { const m = eff(x).M; if (m > bm) { bm = m; bx = x; } } return [bx, bm]; }
  const avg = (a) => a.reduce((q, v) => q + v, 0) / a.length;
  function measure() { // хэмжсэн (шуугиантай) утгууд — DAQ 2 Гц
    if (phase === "res" && peakT) { const f = RHO * resF(); shown.dm = peakT.dT.map((v) => v * 1000 * f + X.noise(0.02)); shown.em = peakT.eT.map((v) => v * f + X.noise(1.2)); return; }
    const e = eff(xc), cf = 1 + creep(); shown.dm = e.dT.map((v) => v * 1000 * cf + X.noise(0.025)); shown.em = e.eT.map((v) => v * cf + X.noise(1.5));
  }
  function screen() { const d = shown.dm, e = shown.em;
    daq.scr.set((c, W, H) => { tx(c, "LVDT δ, мм   │  ε, με", 10, 16, { s: 15, w: 700, c: "#7dffb2", m: 1 });
      for (let i = 0; i < 5; i++) tx(c, `G${i + 1}  ${nf(d[i], 2).padStart(6)} │ ${nf(e[i], 1).padStart(6)}`, 10, 42 + i * 25, { s: 17, w: 700, c: i === 2 ? "#fde68a" : "#a7f3d0", m: 1 });
      tx(c, phase === "hold" ? (stable() ? "ТОГТВОРЖСОН" : "тогтворжиж байна…") : phase === "res" ? "үлдэгдэл" : phase === "drive" ? "хөдөлгөөнд" : "тэг", W - 10, 16, { s: 13, a: "right", c: stable() ? "#7dffb2" : "#fbbf24", m: 1 }); }); }
  function takeReading() {
        measure();
        const dm = avg(shown.dm), em = avg(shown.em);
        if (phase === "res") { const tot = peakT ? avg(peakT.dT) * 1000 * (1.035) : 0, ratio = tot > 0 ? dm / tot : 0; X.row(["Үлдэгдэл", "—", 0, 0, dm, 0, "—", nf(em, 1) + " / 0"]); X.step(4);
          X.result(`Ачааг буулгаснаас ${nf(tRes, 0)} мин: үлдэгдэл хотойлт δ̄<sub>үлд</sub> = ${nf(dm, 3)} мм = <b>${nf(ratio * 100, 1)} %</b> нийтээс ${ratio <= 0.2 ? "≤ 20 % ✓ — гүүр уян харимхай ажиллаж байна" : "> 20 % ✗ — хуванцар деформаци/суулт сэжигтэй, нэмэлт шинжилгээ хийнэ"}.${tRes < 10 ? " (≥ 10 мин хүлээх хэрэгтэй.)" : ""}`); csig = ""; return; }
        if (phase !== "hold") { if (phase === "off") { X.row(["Тэг", 0, 0, 0, dm, 0, "—", nf(em, 1) + " / 0"]); X.note("Тэг (ачаагүй) заалтыг бүртгэв"); } else X.note("Машинууд байрлалдаа хүрээгүй байна", true); return; }
        const e = eff(xc), dc = avg(e.dC) * 1000, K = dm / Math.max(dc, 1e-9), ec = avg(e.eC), eta = e.M / Mdes(); nst++;
        X.row([`${nst}${stable() ? "" : "*"}`, +xc.toFixed(1), Math.round(e.M), +eta.toFixed(3), +dm.toFixed(3), +dc.toFixed(3), +K.toFixed(3), `${nf(em, 1)} / ${nf(ec, 1)}`]); X.step(1); X.step(3);
        const [, mOpt] = optX(); if (e.M >= 0.985 * mOpt) X.step(2); if (eta > 0) X.step(5);
        X.result(`Шат ${nst}: ${SCH[p.sch]}, x = ${nf(xc, 1)} м, M(L/2) = ${nf(e.M, 0)} кН·м (хамгийн их боломжит ${nf(mOpt, 0)}). δ̄<sub>хэмж</sub> = ${nf(dm, 2)} мм, δ̄<sub>тооц</sub> = ${nf(dc, 2)} мм → <b>K = ${nf(K, 2)}</b> ${K <= 1 ? "≤ 1 ✓" : "> 1 ✗"}${K < 0.6 ? " (тооцооны загвар хэт уян — шалгах)" : ""}; ε: ${nf(em, 1)} / ${nf(ec, 1)} με. Туршилтын үр ашиг <b>η = ${nf(eta, 2)}</b> ${eta >= 0.7 && eta <= 1.0 ? "(0.7–1.0 ✓)" : eta < 0.7 ? "(< 0.7 — ачаа хангалтгүй, машин нэм)" : "(> 1.0 — норм ачааллаас их, болгоомжтой!)"}.${stable() ? "" : " * Тогтворжоогүй үед авсан."}`);
        csig = "";
  }
  function tickLoad(dt) {
      if (phase === "drive" || phase === "unload") { const v = 13 * dt, d = xt - xc; if (Math.abs(d) <= v) { xc = xt; if (phase === "drive") { phase = "hold"; tHold = 0; } else { phase = "res"; tRes = 0; } } else xc += Math.sign(d) * v; }
      else if (phase === "hold") tHold += dt; else if (phase === "res") tRes += dt;
      // машинууд
      const lay = layout(), show = true;
      TRUCKS.forEach((g, k) => { const t = lay[k]; if (!t || !show) { g.visible = false; return; } const xf = xc - t.row * 10, x0 = (xf + 1.4 - L / 2) * s, x1 = (xf - 7.1 - L / 2) * s;
        g.visible = x1 >= -7.85 && x0 <= 7.85; if (!g.visible) return; const xm = (xf - L / 2) * s, zm = t.z * s; g.position.set(xm, YD - defAt(xm - 0.8, zm), zm); });
      // хотойлтын талбар ба нугаралт (өөрчлөгдсөн үед л)
      const ds = [phase, nf(xc, 2), nf(creep(), 4), nf(phase === "res" ? resF() : 0, 3), p.sch, p.lat, L].join("|");
      if (ds !== dsig) { dsig = ds; field(); BS.apply((x, z) => defAt(x, z));
        for (let i = 0; i < 5; i++) { const dy = defAt(0, ZG[i] * s); PL[i].scale.y = Math.max(0.02, gbY - dy - platY - 0.16); GAU[i].position.y = gbY - 0.012 - dy; } }
      tNz += dt; if (tNz > 0.5) { tNz = 0; measure(); screen(); const dmid = shown.dm[2];
        lbD.pos[0] = 0.9; lbD.pos[1] = gbY - 0.25; lbD.pos[2] = 2.1; setL(lbD, `δ(G3) = ${nfs(dmid, 2)} мм · ε = ${nfs(shown.em[2], 1)} με`); }
      chart();
  }
  const I = {
    title: "Гүүрийн статик туршилт: нөлөөллийн шугам, хотойлт, деформаци",
    goal: "Ашиглалтад орох гэж буй УХТБ гулдмайт гүүрийг <b>жинлэсэн ачааны машинаар</b> статик туршиж, урвал, M(a), Q(a), хотойлтын <b>нөлөөллийн шугамаар</b> ачааллын байрлалыг сонгож (M(L/2)-ийг хамгийн их болгох), хэмжсэн хотойлт/деформацийг тооцоотой харьцуулан <b>конструктив коэффициент K</b>, туршилтын үр ашиг η, үлдэгдэл хотойлтыг тодорхойлно.",
    kit: ["Туршилтын ачааны машин 6 ш (HOWO 6×4 самосвал, ачаатай ≈ 31.6 т: 70 + 2×120 кН, тэнхлэг хоорондын зай 3.8 + 1.35 м) — жинлүүрээр жинлэсэн", "LVDT шилжилтийн мэдрэгч 5 ш (±50 мм, 0.01 мм), хэмжилтийн шат", "Тензорезистор (120 Ом, суурь 100 мм) 5 ш — гулдмайн доод ирмэгт", "Өгөгдөл цуглуулагч (DAQ, 10 Гц), тахеометр", "Гүүр: 5 УХТБ гулдмай 2.3 м алхамтай, B = 11.5 м, C45 (E = 36 ГПа), алгал 18/24/33/42 м"],
    theory: `<p><b>Нөлөөллийн шугам</b> — нэгж ачаа x цэгт байхад тухайн хэмжигдэхүүний утга. Энгийн дам нуруунд: R<sub>A</sub>(x) = 1 − x/L; огтлол a-ийн момент η<sub>M</sub> = x(L−a)/L (x ≤ a), a(L−x)/L (x ≥ a); хөндлөн хүч η<sub>Q</sub> = −x/L (x &lt; a), 1 − x/L (x &gt; a); L/2 цэгийн хотойлт (Максвелл) η<sub>δ</sub> = x(3L² − 4x²)/(48EI) (x ≤ L/2).</p>
<p>Ачааллын нөлөө <b>S = Σ P<sub>i</sub>·η(x<sub>i</sub>)</b>. Тогтсон огтлолын (L/2) момент хамгийн их байхын тулд хүнд тэнхлэгүүдийн нэг нь («критик тэнхлэг») нөлөөллийн шугамын орой дээр байх ёстой. Харин дам нурууны <i>абсолют</i> хамгийн их момент нь Баррегийн дүрмээр — тэнхлэгүүдийн тэнцүү үйлчлэгч ба түүнд ойр тэнхлэг дунд цэгээс тэгш хэмтэй байрлахад тэр тэнхлэгийн доор үүснэ (L/2-оос бага зэрэг зөрнө).</p>
<p><b>Хөндлөн хуваарилалт</b> (Курбоны арга, хатуу хөндлөвч): гулдмай i-д ногдох хэсэг k<sub>i</sub> = 1/n + e·z<sub>i</sub>/Σz² (e — машины төвийн эксцентриситет). Деформаци ε = M<sub>i</sub>·y<sub>b</sub>/(E·I).</p>
<p><b>Дүгнэлт:</b> K = δ<sub>хэмж</sub>/δ<sub>тооц</sub> ≤ 1 (ихэвчлэн 0.6–1.0 — бодит гүүр хашлага, явган зам зэргээс илүү хатуу); туршилтын үр ашиг η = M<sub>туршилт</sub>/M<sub>норм</sub> ≈ 0.7–1.0 (M<sub>норм</sub> — А14, 2 эгнээ, 1+μ = 1 + (45 − λ)/135); үлдэгдэл хотойлт δ<sub>үлд</sub>/δ<sub>нийт</sub> ≤ 0.2 (СП 79.13330, ГОСТ 33178 — уян харимхай ажиллагааны шалгуур). Шат бүрийг тогтворжтол (5 мин-д өсөлт &lt; 2 %) барина.</p>`,
    safety: "Туршилтын үед гүүрэн дээр хүн, тээврийн хөдөлгөөнийг бүрэн хаана; машинуудыг зохицуулагчийн дохиогоор, 5 км/ц-аас бага хурдтай байрлуулна. Шатан (scaffold) дээр ажиллахад аврах хантааз, бүсэлгээ; голын урсгал, усны түвшинг хянана. Хотойлт тооцооноос огцом их, цууралт нээгдэх, тулгуурын суулт илэрвэл ачааг <b>тэр дор нь</b> буулгана.",
    steps: ["Схем, хөндлөн байрлалыг сонгож, нөлөөллийн шугамыг (M, Q, R, δ) судал", "Машинуудыг x байрлалд ачаалж, тогтворжтол (≈ 6 мин) хүлээгээд «Заалт авах»", "x-ийг өөрчилж M(L/2)-ийг хамгийн их болгох байрлалыг ол (критик тэнхлэг нөлөөллийн шугамын оройд)", "Хэмжсэн ба тооцоот хотойлтыг харьцуулж K = δ_хэмж/δ_тооц-ийг тодорхойл", "Ачааг буулгаж ≥ 10 мин хүлээгээд үлдэгдэл хотойлтыг хэмж", "Туршилтын үр ашиг η = M_туршилт/M_норм-ыг шалгаж дүгнэлт гарга"],
    params: [
      { k: "L", n: "Гүүрийн алгал L", opts: [["18", "18 м (h = 1.05 м)"], ["24", "24 м (h = 1.35 м)"], ["33", "33 м (h = 1.75 м)"], ["42", "42 м (h = 2.20 м)"]], v: "33" },
      { k: "sch", n: "Ачааллын схем", opts: Object.entries(SCH), v: "4" },
      { k: "lat", n: "Хөндлөн байрлал", opts: [["sym", "Тэгш хэмтэй (төвд)"], ["ecc", "Эксцентриктэй (нэг талд)"]], v: "sym" },
      { k: "x", n: "Тэргүүн машины урд тэнхлэг x", u: "м", min: 0, max: 60, step: 0.1, v: 21 },
      { k: "il", n: "Нөлөөллийн шугам", opts: [["M", "M(a) — огтлолын момент"], ["Q", "Q(a) — хөндлөн хүч"], ["RA", "R_A — зүүн тулгуурын урвал"], ["D", "δ(L/2) — дундах хотойлт"]], v: "M" },
      { k: "a", n: "Огтлолын байрлал a/L", min: 0.05, max: 0.95, step: 0.05, v: 0.5 },
      { k: "ch", n: "График", opts: [["il", "Нөлөөллийн шугам + тэнхлэгүүд"], ["gd", "Хотойлт гулдмай бүрээр"], ["md", "M(L/2) – δ̄ (бүртгэсэн шатууд)"]], v: "il" },
    ],
    actions: [{ k: "go", n: "x байрлалд ачаалах", icon: "play", pri: true }, { k: "rd", n: "Заалт авах", icon: "rec" }, { k: "un", n: "Ачааг буулгах", icon: "stop" }, { k: "opt", n: "Онолын хамгийн их M(L/2)", icon: "search" }],
    chart: { x: "Ачааны байрлал x, м", y: "η_M(a), м", type: "line", series: [{ n: "M(a)", c: "#2563eb" }, { n: "тэнхлэгүүд", c: "#e11d48" }] },
    cols: ["Шат", "x, м", "M(L/2), кН·м", "η", "δ̄ хэмж, мм", "δ̄ тооц, мм", "K", "ε̄ хэмж/тооц, με"],
    view: { pos: [0.4, 11.0, 13.0], target: [0, 1.2, 0.3] },
    reset() { phase = "off"; xc = -1.6; tHold = tRes = 0; peakT = null; nst = 0; rdPend = false; X.clearRows(); built = ""; build(); measure(); screen(); csig = ""; chart();
      X.result(`Машинуудыг жинлэв: ${TW.map((w, k) => `№${k + 1} ${nf((w[0] + w[1] + w[2]) / GRAV, 1)} т`).join(", ")}. Тэг заалтыг авч, ачааллын схемээ сонгоно уу.`); },
    onParam(k) {
      if (k === "L") { phase = "off"; xc = -1.6; peakT = null; rdPend = false; build(); }
      if (k === "sch" || k === "lat") { if (phase === "hold") { phase = "drive"; } }
      if (k === "x") { if (phase === "hold" || phase === "drive") { xt = +p.x; phase = "drive"; X.step(2); } }
      if (k === "il" || k === "a") X.step(0);
      csig = ""; dsig = "";
    },
    onAction(k) {
      if (k === "go") { xt = +p.x; if (phase === "off" || phase === "res") { xc = -1.6; peakT = null; } phase = "drive"; return; }
      if (k === "opt") { const [x, m] = optX(); X.setParam("x", +x.toFixed(1)); if (phase === "hold" || phase === "drive") { xt = +x.toFixed(1); phase = "drive"; }
        X.result(`Нөлөөллийн шугамаар (${SCH[p.sch]}) M(L/2) хамгийн их нь x = <b>${nf(x, 1)} м</b> үед: M = ${nf(m, 0)} кН·м — критик (120 кН) тэнхлэг нөлөөллийн шугамын орой буюу гүүрийн дунд цэг дээр байна. Норм ачааллын M<sub>А14</sub> = ${nf(Mdes(), 0)} кН·м → η = ${nf(m / Mdes(), 2)}.`); return; }
      if (k === "un") { rdPend = false; if (phase === "hold" || phase === "drive") { peakT = eff(xc); for (let q = 0; q < D.length; q++) DP[q] = D[q] / (1 + creep()); phase = "unload"; xt = L + 30; } return; }
      if (k === "rd") {
        if (phase === "drive") { rdPend = true; X.note("Машинууд байрлалдаа хүрч, заалт тогтворжмогц автоматаар бүртгэнэ"); return; }
        if (phase === "unload") { X.note("Ачааг буулгаж байна — машинууд гүүрнээс гарсны дараа үлдэгдэл заалтыг авна уу", true); return; }
        takeReading(); }
    },
    tick(dt) {
      if (built !== p.L) build();
      tickLoad(dt);
      if (rdPend && phase === "hold" && stable()) { rdPend = false; takeReading(); }
    },
    read() {
      const e = eff(xc), dm = avg(shown.dm), dc = phase === "hold" || phase === "drive" ? avg(e.dC) * 1000 : 0;
      const PH = { off: "ачаагүй (тэг)", drive: "машин байрлаж байна", hold: stable() ? "тогтворжсон ✓" : "тогтворжиж байна", unload: "буулгаж байна", res: "буулгасан — үлдэгдэл" };
      return [["Схем", SCH[p.sch] + (p.lat === "ecc" ? ", эксц." : "")], ["Урд тэнхлэг x", phase === "off" ? "—" : nf(xc, 1), "м"], ["Төлөв", PH[phase]], ["Хугацаа", nf(phase === "res" ? tRes : phase === "hold" ? tHold : 0, 1), "мин"],
        ["M(L/2) туршилтын", nf(e.M, 0), "кН·м"], ["η = M/M_А14", nf(e.M / Mdes(), 2)], ["δ̄ хэмжсэн", nf(dm, 2), "мм"], ["δ̄ тооцоот", nf(dc, 2), "мм"], ["K = δ̄хэм/δ̄тоо", dc > 0.05 ? nf(dm / dc, 2) : "—"],
        ["δ G1 / G5 хэмж", `${nf(shown.dm[0], 1)} / ${nf(shown.dm[4], 1)}`, "мм"], ["ε G3 хэмжсэн", nf(shown.em[2], 1), "με"], ["ε G3 тооцоот", nf(dc ? e.eC[2] : 0, 1), "με"]];
    },
    busy: () => phase === "drive" || phase === "unload",
    snap: () => ({ phase, xc, xt, tHold, tRes, nst, peak: peakT ? 1 : 0 }),
    load(st) { if (!st) return; build(); phase = st.phase || "off"; xc = +st.xc || -1.6; xt = +st.xt || xc; tHold = +st.tHold || 0; tRes = +st.tRes || 0; nst = st.nst | 0; if (st.peak && !peakT) { peakT = eff(xt < L ? xt : +p.x); } dsig = csig = ""; },
    dispose() { roadM.map?.dispose?.(); roadM.dispose(); GB.dispose(); },
  };
  return I;
};

/* ======================= dyn — хөдөлгөөнт ачаалал, явган гүүрийн lock-in, TMD ======================= */
const GRF = (L, x, a) => { const b = L - a; return x <= a ? b * x * (L * L - b * b - x * x) / (6 * L) : a * (L - x) * (L * L - a * a - (L - x) ** 2) / (6 * L); };
// 2 ЧЗ (бүтээц + TMD) системийн тогтворжилт — Раус–Гурвицын шалгуур (4-р зэргийн олон гишүүнт)
function stable2(Mm, c, K, md, cd, kd) {
  const a2 = Mm, a1 = c + cd, a0 = K + kd, b2 = md, b1 = cd, b0 = kd;
  const p4 = a2 * b2, p3 = a2 * b1 + a1 * b2, p2 = a2 * b0 + a1 * b1 + a0 * b2 - cd * cd, p1 = a1 * b0 + a0 * b1 - 2 * cd * kd, p0 = a0 * b0 - kd * kd;
  if (!(md > 0)) return c > 0;
  return p3 > 0 && p2 > 0 && p1 > 0 && p0 > 0 && p3 * p2 - p4 * p1 > 0 && p3 * p2 * p1 - p4 * p1 * p1 - p3 * p3 * p0 > 0;
}
const DYN = (X) => {
  const p = X.p, TR = terrain(X), GB = unitGeo("box"), BS = bendSet(), KPED = 300;
  const M = { conc: X.mat("#c9c2b6", { r: 0.8 }), conc2: X.mat("#a8a29e", { r: 0.9 }), steel: X.mat("#64748b", { m: 0.55, r: 0.4 }), rail: X.mat("#cbd5e1", { m: 0.7, r: 0.3 }), glass: X.mat("#bfdbfe", { r: 0.1, op: 0.35 }), tmd: X.mat("#1e3a8a", { m: 0.5, r: 0.4 }), deck: X.mat("#b8b3aa", { r: 0.85 }) };
  const roadM = new T.MeshStandardMaterial({ roughness: 0.9, map: roadTex(2, 11.5) });
  const lbT = X.label("", [0, 3.6, 0], { cls: "big" }), lbA = X.label("", [0, 2.6, 2.4], { cls: "hot" });
  const NPED = 300, pedB = new T.InstancedMesh(new T.CylinderGeometry(0.2, 0.24, 1.15, 8).translate(0, 0.575, 0), new T.MeshStandardMaterial({ roughness: 0.7 }), NPED), pedH = new T.InstancedMesh(new T.SphereGeometry(0.13, 8, 6).translate(0, 1.42, 0), X.mat("#e0b48c", { r: 0.6 }), NPED);
  X.g.add(pedB, pedH); pedB.frustumCulled = pedH.frustumCulled = false;
  const PCOL = ["#2563eb", "#dc2626", "#16a34a", "#f59e0b", "#7c3aed", "#0f172a", "#db2777", "#0891b2"].map((c) => X.col(c));
  const pX = new Float32Array(NPED), pZ = new Float32Array(NPED), pV = new Float32Array(NPED), pPh = new Float32Array(NPED);
  for (let i = 0; i < NPED; i++) { pedB.setColorAt(i, PCOL[i % PCOL.length]); pPh[i] = Math.random() * TAU; }
  let sc = null, kind = "", built = "", s = 0.21, A = 0, vf = null, Pq = null, Fq = null, rSeed = seed0(), fSeed = seed0(), RG = null;
  let hist = null, hW = 0, hN = 0, hNM = 5, hL = 30, hDaf = 1, play = -1, pRate = 1, last = null, sweep = null, KXr = 1, truckG = null, tmdG = null, tmdM = null, nPed = 0, aEnv = 0, dynLog = { r: 0, f: 0, sw: 0, mass: 0, ped: 0, tmd: 0 };
  /* ---- авто замын гүүр: УХТБ гулдмай (B = 11.5 м), h = L/18 ---- */
  function roadProps() { const L = +p.L, B = 11.5, h = Math.max(0.9, L / 18), I = 0.045 * B * h ** 3, EI = 3.6e10 * I, m = (25 * (0.40 + 0.006 * L + 0.00012 * L * L) * B + 2.6 * B) * 1000 / GRAV;
    return { L, B, h, I, EI, m, f1: Math.PI / (2 * L * L) * Math.sqrt(EI / m) }; }
  function roughGen(L) { const key = p.rough + "|" + L + "|" + rSeed; if (RG && RG.key === key) return RG;
    const x0 = -25, dx = 0.05, n = Math.ceil((L + 32) / dx) + 2, r = new Float64Array(n);
    // ISO 8608: G_d(n) = G_d(n₀)(n/n₀)⁻² — энэ нь санамсаргүй тэнүүчлэл (Винерийн процесс): алхмын дисперс q·dx, q = 2π²G_d(n₀)n₀²; урт долгионыг 60 м-ээр хязгаарлаж, дугуйн мөрөөр (0.25 м) зөөлрүүлнэ
    if (p.rough !== "0") { const Gd0 = { A: 16e-6, B: 64e-6, C: 256e-6 }[p.rough] || 16e-6, R = rng(rSeed), sd = Math.sqrt(2 * Math.PI ** 2 * Gd0 * 0.01 * dx), lk = dx / 60, raw = new Float64Array(n); let z = 0;
      for (let i = -400; i < n; i++) { z = z * (1 - lk) + sd * gss(R); if (i >= 0) raw[i] = z; }
      for (let i = 0; i < n; i++) { let a = 0, c = 0; for (let j = i - 2; j <= i + 2; j++) if (j >= 0 && j < n) { a += raw[j]; c++; } r[i] = a / c; } }
    return RG = { key, x0, dx, n, r }; }
  // Хөдөлгөөнт хүч / пүршин масс → модаль суперпозиц (энгийн дам нурууны sin хэлбэрүүд), RK4
  function simRoad(P, vk, o = {}) {
    const { L, EI, m } = P, v = Math.max(1, vk / 3.6), NM = o.nm || 5, ze = (+p.zeta) / 100, spr = p.veh === "mass", G = roughGen(L);
    const om = new Float64Array(NM); for (let n = 0; n < NM; n++) om[n] = ((n + 1) * Math.PI / L) ** 2 * Math.sqrt(EI / m);
    const Mv = 30000, mb = 0.88 * Mv, wv = TAU * 2.4, kv = mb * wv * wv, cv = 2 * 0.12 * mb * wv, c2 = 2 / (m * L);
    const x0 = spr ? -(o.app ?? 20) : 0, tOn = (L - x0) / v, tEnd = tOn + (o.free ?? 1.2), dt = Math.min(0.004, 1 / (25 * om[NM - 1] / TAU)), ns = Math.ceil(tEnd / dt), NY = 2 * NM + 2;
    const y = new Float64Array(NY), k1 = new Float64Array(NY), k2 = new Float64Array(NY), k3 = new Float64Array(NY), k4 = new Float64Array(NY), yt = new Float64Array(NY), smid = new Float64Array(NM);
    for (let n = 0; n < NM; n++) smid[n] = Math.sin((n + 1) * Math.PI / 2);
    const rAt = (x) => { const f = (x - G.x0) / G.dx, i = clamp(f | 0, 0, G.n - 2), u = clamp(f - i, 0, 1); return lerp(G.r[i], G.r[i + 1], u); }, rSl = (x) => { const i = clamp(((x - G.x0) / G.dx) | 0, 0, G.n - 2); return (G.r[i + 1] - G.r[i]) / G.dx; };
    if (spr) y[2 * NM] = rAt(x0);
    const f = (t, Y, D) => { const xv = x0 + v * t, on = xv >= 0 && xv <= L; let w = 0, wd = 0, wx = 0;
      if (on) for (let n = 0; n < NM; n++) { const a = (n + 1) * Math.PI / L, sn = Math.sin(a * xv); w += Y[n] * sn; wd += Y[NM + n] * sn; wx += Y[n] * a * Math.cos(a * xv); }
      let Fc = Mv * GRAV, Fs = 0;
      if (spr) { const yc = rAt(xv) - w, ycd = v * rSl(xv) - (wd + v * wx); Fs = kv * (yc - Y[2 * NM]) + cv * (ycd - Y[2 * NM + 1]); Fc = Mv * GRAV + Fs; }
      for (let n = 0; n < NM; n++) { const F = on ? c2 * Fc * Math.sin((n + 1) * Math.PI / L * xv) : 0; D[n] = Y[NM + n]; D[NM + n] = -2 * ze * om[n] * Y[NM + n] - om[n] * om[n] * Y[n] + F; }
      D[2 * NM] = Y[2 * NM + 1]; D[2 * NM + 1] = spr ? Fs / mb : 0; };
    const wSt = Mv * GRAV * L ** 3 / (48 * EI), kst = Math.max(1, Math.round(ns / 500)), NR = 5 + NM, H = o.store ? new Float32Array((Math.floor(ns / kst) + 2) * NR) : null;
    let wMax = 0, aMax = 0, nh = 0;
    for (let i = 0; i <= ns; i++) {
      const t = i * dt; f(t, y, k1);
      let wm = 0, am = 0; for (let n = 0; n < NM; n++) { wm += y[n] * smid[n]; if (n < 3) am += k1[NM + n] * smid[n]; }
      const xv = x0 + v * t; if (xv >= 0) { wMax = Math.max(wMax, wm); aMax = Math.max(aMax, Math.abs(am)); }
      if (H && i % kst === 0) { const q = nh * NR; H[q] = t; H[q + 1] = xv; H[q + 2] = wm; H[q + 3] = xv >= 0 && xv <= L ? Mv * GRAV * GRF(L, L / 2, xv) / EI : 0; H[q + 4] = y[2 * NM]; for (let n = 0; n < NM; n++) H[q + 5 + n] = y[n]; nh++; }
      if (i === ns) break;
      for (let j = 0; j < NY; j++) yt[j] = y[j] + 0.5 * dt * k1[j]; f(t + 0.5 * dt, yt, k2);
      for (let j = 0; j < NY; j++) yt[j] = y[j] + 0.5 * dt * k2[j]; f(t + 0.5 * dt, yt, k3);
      for (let j = 0; j < NY; j++) yt[j] = y[j] + dt * k3[j]; f(t + dt, yt, k4);
      for (let j = 0; j < NY; j++) y[j] += dt / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
      if (!isFinite(y[0])) break;
    }
    return { wMax, wSt, daf: wMax / wSt, aMax, H, nh, NR, NM, x0, tEnd, v, L };
  }
  /* ---- явган хүний гүүр: хажуугийн 1-р хэлбэр, олны «lock-in» (Arup), TMD (Ден-Хартог) ---- */
  function footProps() {
    const L = +p.Lf, m = 2200, Mm = m * L / 2, f = +p.fL, ze = (+p.zeta) / 100, w = TAU * f, K = Mm * w * w, c = 2 * ze * Mm * w, N = Math.round(+p.dens * L * 4), NL = 8 * Math.PI * ze * f * Mm / KPED;
    const mu = (+p.mu) / 100, md = mu * Mm, fd = f / (1 + mu), zd = Math.sqrt(3 * mu / (8 * (1 + mu) ** 3)), kd = md * (TAU * fd) ** 2, cd = 2 * zd * md * TAU * fd;
    const F = { L, m, Mm, f, ze, K, c, N, NL, mu, md, fd, zd, kd, cd };
    let lo = 0, hi = Math.max(10, NL); while (stable2(Mm, c - KPED / 2 * hi, K, md, cd, kd) && hi < 1e6) hi *= 2;
    for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (stable2(Mm, c - KPED / 2 * mid, K, md, cd, kd)) lo = mid; else hi = mid; }
    F.NLt = lo; return F;
  }
  function simFoot(F, N, tmd, o = {}) {
    const Tt = o.T || 60, dt = 0.01, ns = Math.round(Tt / dt), R = rng(o.seed || fSeed), NA = N > 0 ? Math.min(N, o.na || 48) : 0, wg = NA ? N / NA : 0;
    const ax = new Float64Array(NA), ad = new Float64Array(NA), af = new Float64Array(NA), ap = new Float64Array(NA), amp = 25 * Math.sqrt(wg);
    for (let i = 0; i < NA; i++) { ax[i] = R() * F.L; ad[i] = (R() < 0.5 ? -1 : 1) * (1.15 + 0.3 * R()); af[i] = 0.9 + 0.07 * gss(R); ap[i] = R() * TAU; }
    const { Mm, K, c, md, kd, cd } = F; let y = 0, yd = 0, u = 0, ud = 0, env = 0, aMax = 0, a2 = 0, na2 = 0, ra = 0, rb = 0;
    const H = o.store ? new Float32Array(Math.ceil(ns / 10 + 2) * 4) : null; let nh = 0;
    const acc = (Y, Yd, U, Ud, Fr, ce) => { const ft = tmd ? cd * (Yd - Ud) + kd * (Y - U) : 0; ra = (Fr - ce * Yd - K * Y - ft) / Mm; rb = tmd ? ft / md : 0; };
    for (let i = 0; i <= ns; i++) {
      const t = i * dt; let Fr = 0, S = 0;
      for (let k = 0; k < NA; k++) { const xx = ((ax[k] + ad[k] * t) % F.L + F.L) % F.L, ph = Math.sin(Math.PI * xx / F.L); Fr += amp * Math.sin(TAU * af[k] * t + ap[k]) * ph; S += wg * ph * ph; }
      const ce = c - KPED / (1 + (env / 0.6) ** 2) * S;
      // RK4 (хүч алхам дотор тогтмол)
      acc(y, yd, u, ud, Fr, ce); const a1 = ra, b1 = rb; acc(y + 0.5 * dt * yd, yd + 0.5 * dt * a1, u + 0.5 * dt * ud, ud + 0.5 * dt * b1, Fr, ce); const a2_ = ra, b2 = rb;
      acc(y + 0.5 * dt * (yd + 0.5 * dt * a1), yd + 0.5 * dt * a2_, u + 0.5 * dt * (ud + 0.5 * dt * b1), ud + 0.5 * dt * b2, Fr, ce); const a3 = ra, b3 = rb;
      acc(y + dt * (yd + 0.5 * dt * a2_), yd + dt * a3, u + dt * (ud + 0.5 * dt * b2), ud + dt * b3, Fr, ce); const a4 = ra, b4 = rb;
      env = Math.max(Math.abs(a1), env * Math.exp(-dt / 3)); if (t > 5) { aMax = Math.max(aMax, Math.abs(a1)); a2 += a1 * a1; na2++; }
      if (H && i % 10 === 0) { const q = nh * 4; H[q] = t; H[q + 1] = y; H[q + 2] = a1; H[q + 3] = u; nh++; }
      y += dt * (yd + dt / 6 * (a1 + a2_ + a3)); u += dt * (ud + dt / 6 * (b1 + b2 + b3));
      yd += dt / 6 * (a1 + 2 * a2_ + 2 * a3 + a4); ud += dt / 6 * (b1 + 2 * b2 + 2 * b3 + b4);
      if (!isFinite(y) || Math.abs(y) > 5) { y = clamp(isFinite(y) ? y : 0, -5, 5); yd = 0; }
    }
    return { aMax, aRms: na2 ? Math.sqrt(a2 / na2) : 0, H, nh };
  }
  const setraS = (a) => a <= 0.15 ? "CL1 ≤ 0.15" : a <= 0.3 ? "CL2 ≤ 0.3" : a <= 0.8 ? "CL3 ≤ 0.8" : "CL4 > 0.8 ✗";
  const setra = (a) => a <= 0.15 ? "1-р анги (тав тух дээд)" : a <= 0.3 ? "2-р анги (дунд)" : a <= 0.8 ? "3-р анги (доод)" : "хүлээн зөвшөөрөхгүй";
  /* ---- 3D ---- */
  function buildRoad() {
    Pq = roadProps(); const L = Pq.L; s = 0.21; A = L * s / 2; vf = valley(A); TR.set(vf.f, vf.ww);
    const B = 11.5 * s, hs = Pq.h * s, ts = 0.2 * s; roadM.map.repeat.set(L / 12, 1);
    approach(sc, GB, M.conc2, roadM, A, B);
    X.tag(BS.box(sc, 2 * A + 0.2, ts, B, M.conc, 0, YD - ts, 0), `Тавцан — УХТБ гулдмайт энгийн дам нуруу, h = L/18 = ${nf(Pq.h, 2)} м`); BS.plane(sc, 2 * A + 0.2, B - 0.02, roadM, 0, YD + 0.004, 0);
    for (const z of [-1, 1]) BS.box(sc, 2 * A + 0.2, 0.19, 0.06, M.conc2, 0, YD, z * (B / 2 - 0.03));
    for (const z of [-4.35, -1.45, 1.45, 4.35]) { BS.box(sc, 2 * A + 0.16, hs - ts - 0.05, 0.045, M.conc, 0, YD - hs + 0.05, z * s); BS.box(sc, 2 * A + 0.16, 0.05, 0.15, M.conc, 0, YD - hs, z * s); }
    for (const sg of [-1, 1]) abutment(X, sc, GB, M.conc2, sg, A, YD - hs - 0.02, B, vf.yf);
    truckG = truck(X, "#dc2626"); truckG.scale.setScalar(s); sc.add(truckG); X.tag(truckG.userData.body, "Ачааны машин 30 т (пүршин масс: f_v = 2.4 Гц, ζ_v = 12 %)");
    const acc = X.box(0.1, 0.05, 0.1, "#f59e0b"); acc.position.set(0, YD - hs - 0.05, 4.35 * s); sc.add(acc); X.tag(acc, "Акселерометр (гулдмайн доод тал, L/2)");
    lbT.pos[1] = YD + 1.6; setL(lbT, `Авто гүүр L = ${L} м · f₁ = ${nf(Pq.f1, 2)} Гц · 1:${nf(10 / s, 0)}`);
  }
  function buildFoot() {
    Fq = footProps(); const L = Fq.L; s = Math.min(0.25, 13 / L); A = L * s / 2; vf = valley(A); TR.set(vf.f, vf.ww);
    const B = 4 * s, hd = Math.max(0.05, 1.1 * s);
    for (const sg of [-1, 1]) { const x0 = A + 0.12, x1 = 7.8; if (x1 - x0 < 0.05) continue; const o = new T.Mesh(GB, M.deck); o.scale.set(x1 - x0, 0.1, B); o.position.set(sg * (x0 + x1) / 2, YD - 0.1, 0); sc.add(o); }
    X.tag(BS.box(sc, 2 * A + 0.1, hd, B, M.steel, 0, YD - hd, 0), `Ган хайрцаг тавцан, m = ${Fq.m} кг/м, хажуугийн f = ${nf(Fq.f, 2)} Гц`); BS.box(sc, 2 * A + 0.1, 0.012, B * 0.96, M.deck, 0, YD - 0.01, 0);
    for (const z of [-1, 1]) { BS.box(sc, 2 * A + 0.1, Math.max(0.06, 1.05 * s), 0.012, M.glass, 0, YD, z * (B / 2 - 0.01)); BS.box(sc, 2 * A + 0.1, 0.02, 0.03, M.rail, 0, YD + Math.max(0.06, 1.05 * s), z * (B / 2 - 0.01)); }
    for (const sg of [-1, 1]) abutment(X, sc, GB, M.conc2, sg, A, YD - hd - 0.02, B, vf.yf);
    tmdG = new T.Group(); tmdG.position.set(0, YD - hd, 0); sc.add(tmdG);
    for (const z of [-1, 1]) { const r = new T.Mesh(GB, M.rail); r.scale.set(0.04, 0.03, B * 0.9); r.position.set(z * 0.12, -0.04, 0); tmdG.add(r); }
    tmdM = new T.Mesh(GB, M.tmd); const ms = clamp(0.25 * Math.cbrt(Fq.md / 2000), 0.08, 0.3); tmdM.scale.set(ms * 1.6, ms * 0.7, ms); tmdM.position.y = -0.04 - ms * 0.7; tmdG.add(tmdM);
    X.tag(tmdM, `TMD — масс ${nf(Fq.md / 1000, 1)} т (μ = ${p.mu} %), f_d = ${nf(Fq.fd, 3)} Гц, ζ_d = ${nf(Fq.zd * 100, 1)} %`); tmdG.visible = !!p.tmd;
    nPed = Math.min(NPED, Fq.N);
    for (let i = 0; i < NPED; i++) { pX[i] = (Math.random() - 0.5) * 2 * A; pZ[i] = (Math.random() - 0.5) * (B - 0.06); pV[i] = (Math.random() < 0.5 ? -1 : 1) * (1.2 + 0.3 * Math.random()); }
    lbT.pos[1] = YD + 1.3; setL(lbT, `Явган гүүр L = ${L} м · f_хаж = ${nf(Fq.f, 2)} Гц · N = ${Fq.N} хүн · 1:${nf(10 / s, 0)}`);
  }
  function build() {
    kind = p.obj; kill(sc); sc = new T.Group(); X.g.add(sc); BS.clear(); hist = null; play = -1; sweep = null; truckG = tmdG = tmdM = null;
    pedB.visible = pedH.visible = kind === "foot"; if (kind === "foot") buildFoot(); else buildRoad();
    shadow(sc); built = sig0();
    X.act("run", { n: kind === "foot" ? "Олныг гаргах (60 с)" : "Машин гүүрээр гаргах" }); X.act("sweep", { n: kind === "foot" ? "a_max – N шинжилгээ" : "DAF – хурдны шинжилгээ" });
  }
  const sig0 = () => p.obj === "foot" ? ["f", p.Lf, p.fL, p.dens, p.zeta, p.mu, p.tmd ? 1 : 0].join("|") : ["r", p.L].join("|");
  /* ---- ажиллуулах ---- */
  function run() {
    if (kind !== p.obj || built !== sig0()) build();
    sweep = null;
    if (kind === "road") { Pq = roadProps(); last = simRoad(Pq, +p.v, { store: true }); hist = last.H; hN = last.nh; hW = last.NR; hNM = last.NM; hL = Pq.L; hDaf = last.daf; play = 0; pRate = clamp((last.tEnd) / 6, 0.05, 1); KXr = 0.3 / Math.max(1e-6, last.wSt * s);
      const pts = [], qs = []; for (let i = 0; i < hN; i++) { const q = i * hW; pts.push([hist[q], hist[q + 2] * 1000]); qs.push([hist[q], hist[q + 3] * 1000]); }
      let lo = 0, hi = 0; for (const q of pts) { lo = Math.min(lo, q[1]); hi = Math.max(hi, q[1]); }
      X.chartCfg({ x: "Хугацаа t, с", y: "Дундах хотойлт w(L/2), мм", type: "line", fit: false, xr: undefined, yr: [Math.floor(lo), Math.max(1, Math.ceil(hi))], series: [{ n: "динамик", c: "#e11d48" }, { n: "статик (v → 0)", c: "#2563eb" }], lines: [] });
      X.plotSet(0, pts); X.plotSet(1, qs); dynLog.r = 1; if (p.veh === "mass") dynLog.mass = 1;
      const al = 0.5 * Math.sqrt(Pq.f1), alpha = last.v / (2 * Pq.f1 * Pq.L), mu = Math.max(1, 1 + (45 - Pq.L) / 135);
      X.result(`v = ${p.v} км/ц (${nf(last.v, 1)} м/с), ${p.veh === "mass" ? "пүршин масс" : "хөдөлгөөнт хүч"} 30 т, барзгаржилт ${p.rough === "0" ? "үгүй" : p.rough + " анги"}: w<sub>дин</sub> = ${nf(last.wMax * 1000, 2)} мм, w<sub>стат</sub> = PL³/48EI = ${nf(last.wSt * 1000, 2)} мм → <b>DAF = ${nf(last.daf, 3)}</b> (СНиП 1+μ = ${nf(mu, 2)}, AASHTO 1.33). Хурдны параметр α = v/(2f₁L) = ${nf(alpha, 3)}. a<sub>max</sub> = ${nf(last.aMax, 2)} м/с² ${last.aMax <= al ? "≤" : ">"} 0.5√f₁ = ${nf(al, 2)} м/с² (явган зорчигчийн тав тух) ${last.aMax <= al ? "✓" : "✗"}.`);
      X.step(0); if (p.veh === "mass" && p.rough !== "0") X.step(2);
    } else { Fq = footProps(); last = simFoot(Fq, Fq.N, !!p.tmd, { store: true }); hist = last.H; hN = last.nh; hW = 4; play = 0; pRate = 4; aEnv = 0;
      const pts = []; for (let i = 0; i < hN; i++) pts.push([hist[i * 4], Math.abs(hist[i * 4 + 2])]);
      X.chartCfg({ x: "Хугацаа t, с", y: "Хажуугийн хурдатгал |a(L/2)|, м/с²", type: "line", fit: false, xr: [0, 60], yr: undefined, series: [{ n: p.tmd ? "TMD-тэй" : "TMD-гүй", c: p.tmd ? "#16a34a" : "#e11d48" }], lines: [{ y: 0.1, n: "lock-in 0.10", c: "#f59e0b" }, { y: 0.3, n: "Sétra CL2 0.30", c: "#e11d48" }] });
      X.plotSet(0, pts); X.plotSet(1, []);
      const lk = Fq.N > (p.tmd ? Fq.NLt : Fq.NL);
      X.result(`N = ${Fq.N} хүн (${p.dens} хүн/м²), хажуугийн f = ${nf(Fq.f, 2)} Гц, модаль масс M = ${nf(Fq.Mm / 1000, 0)} т, ζ = ${p.zeta} %. Arup: <b>N<sub>L</sub> = 8πζfM/k = ${nf(Fq.NL, 0)}</b> хүн${p.tmd ? `; TMD (μ = ${p.mu} %, f<sub>d</sub> = ${nf(Fq.fd, 3)} Гц, ζ<sub>d</sub> = ${nf(Fq.zd * 100, 1)} %)-тэй N<sub>L</sub> = <b>${nf(Fq.NLt, 0)}</b>` : ""}. ${lk ? "<b>N &gt; N<sub>L</sub> — сөрөг сааруулалт, lock-in!</b>" : "N &lt; N<sub>L</sub> — тогтвортой."} a<sub>max</sub> = ${nf(last.aMax, 3)} м/с² → Sétra: ${setra(last.aMax)}; EN 1990 A2: ${last.aMax <= 0.2 ? "≤ 0.2 ✓" : last.aMax <= 0.4 ? "0.2–0.4 (зөвхөн онцгой олонд)" : "> 0.4 ✗"}.`);
      if (lk) X.step(3); if (p.tmd) X.step(4); dynLog.f = 1;
    }
  }
  function startSweep() {
    if (kind !== p.obj || built !== sig0()) build();
    play = -1;
    if (kind === "road") { Pq = roadProps(); const vs = []; for (let v = 20; v <= 400; v += 20) vs.push(v); sweep = { k: "road", vs, i: 0, pts: [], best: [0, 0] };
      const mu = Math.max(1, 1 + (45 - Pq.L) / 135);
      X.chartCfg({ x: "Хурд v, км/ц", y: "DAF = w_дин / w_стат", type: "both", fit: false, xr: [0, 400], yr: undefined, series: [{ n: (p.veh === "mass" ? "пүршин масс" : "хөдөлгөөнт хүч") + (p.rough !== "0" ? ", " + p.rough : ""), c: "#7c3aed" }], lines: [{ y: mu, n: "СНиП 1+μ", c: "#16a34a" }, { y: 1.33, n: "AASHTO 1.33", c: "#e11d48" }, { x: 2 * Pq.f1 * Pq.L * 3.6 * 0.5, n: "α = 0.5", c: "#64748b" }] });
      X.plotSet(0, []);
    } else { Fq = footProps(); const Nm = Math.max(30, Math.ceil(Math.min(Math.max(1.3 * Fq.N, 2.6 * Fq.NL, 1.12 * Fq.NLt), 6 * Fq.NL) / 10) * 10), Ns = []; for (let i = 0; i <= 16; i++) Ns.push(Math.round(Nm * i / 16)); sweep = { k: "foot", Ns, i: 0, a: [], b: [] };
      X.chartCfg({ x: "Явган хүний тоо N", y: "a_max, м/с²", type: "both", fit: false, xr: [0, Nm], yr: undefined, series: [{ n: "TMD-гүй", c: "#e11d48" }, { n: `TMD μ=${p.mu}%`, c: "#16a34a" }], lines: [{ x: Fq.NL, n: "N_L", c: "#e11d48" }, { x: Fq.NLt, n: "N_L,TMD", c: "#16a34a" }, { y: 0.15, n: "0.15", c: "#f59e0b" }] });
      X.plotSet(0, []); X.plotSet(1, []);
    }
  }
  function sweepStep() {
    if (!sweep) return;
    if (sweep.k === "road") { for (let q = 0; q < (sweep.vs[sweep.i] < 70 ? 1 : 2) && sweep.i < sweep.vs.length; q++, sweep.i++) { const v = sweep.vs[sweep.i], r = simRoad(Pq, v, { nm: 3, app: 15, free: 0.6 }); sweep.pts.push([v, r.daf]); if (r.daf > sweep.best[1]) sweep.best = [v, r.daf]; } X.plotSet(0, sweep.pts);
      if (sweep.i >= sweep.vs.length) { const [vb, db] = sweep.best, al = vb / 3.6 / (2 * Pq.f1 * Pq.L); X.result(`DAF–хурд (${sweep.vs.length} гүйлт, 3 хэлбэр; 130 км/ц-аас дээш — онолын судалгаа): хамгийн их <b>DAF = ${nf(db, 3)}</b> v = ${vb} км/ц үед (α = v/2f₁L = ${nf(al, 3)}). f₁ = ${nf(Pq.f1, 2)} Гц, L = ${Pq.L} м: замын ердийн хурдад (≤ 120 км/ц) α = ${nf(120 / 3.6 / (2 * Pq.f1 * Pq.L), 3)} — резонансаас хол; DAF-ыг голчлон замын барзгаржилт ба машины дүүжлүүр тодорхойлно. Хэвийн хөдөлгөөнт хүчинд DAF-ын оргил α ≈ 0.5–0.6 орчим.`); sweep = null; X.step(1); dynLog.sw = 1; } }
    else { for (let q = 0; q < 2 && sweep.i < sweep.Ns.length; q++, sweep.i++) { const N = sweep.Ns[sweep.i]; sweep.a.push([N, simFoot(Fq, N, false, { T: 60, na: 36, seed: 7 }).aMax]); sweep.b.push([N, simFoot(Fq, N, true, { T: 60, na: 36, seed: 7 }).aMax]); }
      X.plotSet(0, sweep.a); X.plotSet(1, sweep.b);
      if (sweep.i >= sweep.Ns.length) { X.result(`a_max–N: TMD-гүй үед N ≈ N<sub>L</sub> = ${nf(Fq.NL, 0)}-ээс хойш хурдатгал огцом өсдөг (сөрөг сааруулалт, lock-in); TMD (μ = ${p.mu} %) нь эквивалент сааруулалтыг нэмж босгыг N<sub>L,TMD</sub> = ${nf(Fq.NLt, 0)} хүртэл (${nf(Fq.NLt / Math.max(1, Fq.NL), 1)} дахин) өсгөнө. Гүүрийн дизайнд N<sub>загвар</sub> &lt; N<sub>L</sub> байх ёстой.`); sweep = null; X.step(4); } }
  }
  function show(t) { // тоглуулалтын агшин t (с) → 3D
    if (!hist || !hN) return; const Tt = hist[(hN - 1) * hW], i = clamp(Math.floor(t / Math.max(1e-6, Tt) * (hN - 1)), 0, hN - 1), q = i * hW;
    if (kind === "road") { const L = hL, NM = hNM, xv = hist[q + 1];
      BS.apply((x) => { const xr = x / s + L / 2; if (xr <= 0 || xr >= L) return 0; let w = 0; for (let n = 0; n < NM; n++) w += hist[q + 5 + n] * Math.sin((n + 1) * Math.PI * xr / L); return w * KXr * s; });
      if (truckG) { const xm = (xv - L / 2) * s, xr = xv; let w = 0; if (xr > 0 && xr < L) for (let n = 0; n < NM; n++) w += hist[q + 5 + n] * Math.sin((n + 1) * Math.PI * xr / L);
        truckG.position.set(xm, YD - w * KXr * s, -1.75 * s); truckG.visible = xm > -7.7 && xm < 7.75; if (truckG.userData.body) truckG.userData.body.position.y = hist[q + 4] * 25; }
      setL(lbA, `w(L/2) = ${nf(hist[q + 2] * 1000, 2)} мм · DAF = ${nf(hDaf, 3)} · ×${nf(KXr, 0)}`); lbA.pos[0] = 0; lbA.pos[1] = YD - 0.75; lbA.pos[2] = 1.6;
    } else { const L = Fq.L, yv = hist[q + 1], u = hist[q + 3], K = 40 * s; aEnv = Math.max(Math.abs(hist[q + 2]), aEnv * 0.985);
      BS.apply(null, (x) => { const xr = x / s + L / 2; return xr <= 0 || xr >= L ? 0 : yv * K * Math.sin(Math.PI * xr / L); });
      if (tmdM) tmdM.position.z = p.tmd ? (u - yv) * K * 0.5 + yv * K : 0; if (tmdG) tmdG.position.z = 0;
      setL(lbA, `a_хаж = ${nf(hist[q + 2], 3)} м/с² · y = ${nf(yv * 1000, 1)} мм · ×${40}`); lbA.pos[0] = 0; lbA.pos[1] = YD + 0.55; lbA.pos[2] = 1.6; }
  }
  function peds(dt, tt) {
    if (kind !== "foot" || !Fq) return; const L = Fq.L, B = 4 * s, yv = hist && play >= 0 ? hist[clamp(Math.floor(play / 60 * (hN - 1)), 0, hN - 1) * 4 + 1] : 0, K = 40 * s, lock = aEnv > 0.1;
    for (let i = 0; i < NPED; i++) { if (i >= nPed) { _m4.makeScale(0, 0, 0); pedB.setMatrixAt(i, _m4); pedH.setMatrixAt(i, _m4); continue; }
      pX[i] += pV[i] * s * dt; if (pX[i] > A) pX[i] = -A; if (pX[i] < -A) pX[i] = A;
      const xr = pX[i] / s + L / 2, dz = yv * K * Math.sin(Math.PI * clamp(xr / L, 0, 1)), sw = 0.035 * s * (lock ? Math.sin(TAU * Fq.f * tt) : Math.sin(TAU * 0.95 * tt + pPh[i]));
      _m4.makeScale(s, s, s); _m4.setPosition(pX[i], YD, clamp(pZ[i] + dz + sw, -B / 2 + 0.03 + dz, B / 2 - 0.03 + dz)); pedB.setMatrixAt(i, _m4); pedH.setMatrixAt(i, _m4); }
    pedB.instanceMatrix.needsUpdate = pedH.instanceMatrix.needsUpdate = true;
  }
  const I = {
    title: "Гүүрийн хэлбэлзэл: хөдөлгөөнт ачаалал, явган гүүрийн lock-in, TMD",
    goal: "Авто замын гүүрээр машин v хурдтай гарахад үүсэх <b>динамик хариуг модаль суперпозицоор</b> тооцож динамик коэффициент DAF-ыг хурдны хамааралд судална; явган хүний гүүрт олны <b>хажуугийн синхрончлол (lock-in)</b>-ын критик тоо N<sub>L</sub>-ыг тодорхойлж, <b>тохируулсан масс сааруулагчийн (TMD)</b> үр нөлөөг тав тухын хязгаартай харьцуулна.",
    kit: ["Авто гүүр: УХТБ гулдмай, L = 15–60 м, h = L/18, B = 11.5 м, E = 36 ГПа", "Ачааны машин 30 т: хөдөлгөөнт хүч эсвэл пүршин масс (f_v = 2.4 Гц, ζ_v = 12 %)", "Замын барзгаржилт ISO 8608 (A, B, C анги) — санамсаргүй профиль", "Явган гүүр: ган хайрцаг, m = 2200 кг/м, B = 4 м, хажуугийн 1-р хэлбэр", "TMD (Ден-Хартогийн оновчтой тохируулга), акселерометр"],
    theory: `<p><b>Модаль суперпозиц.</b> Энгийн дам нуруу: w(x,t) = Σ q<sub>n</sub>(t)·sin(nπx/L), ω<sub>n</sub> = (nπ/L)²√(EI/m), <b>f₁ = (π/2L²)·√(EI/m)</b>. Хөдөлгөөнт хүч P(t) байрлал x<sub>v</sub> = vt: q̈<sub>n</sub> + 2ζω<sub>n</sub>q̇<sub>n</sub> + ω<sub>n</sub>²q<sub>n</sub> = (2/mL)·P·sin(nπvt/L). Пүршин масс: P = Mg + k<sub>v</sub>(r − w − z) + c<sub>v</sub>(ṙ − ẇ − ż), r(x) — замын барзгаржилт (ISO 8608: G<sub>d</sub>(n) = G<sub>d</sub>(n₀)(n/n₀)⁻², n₀ = 0.1 цикл/м). RK4-өөр интегралчилна.</p>
<p><b>DAF</b> = max w<sub>дин</sub>(L/2) / w<sub>стат</sub>, w<sub>стат</sub> = PL³/48EI. Хурдны параметр α = v/(2f₁L); нэг хүчинд DAF-ын оргил α ≈ 0.5–0.6. Норм: СНиП 2.05.03-84 1+μ = 1 + (45 − λ)/135 ≥ 1; AASHTO LRFD IM = 33 %. Явган зорчигчийн тав тух (BD 37/01): a ≤ 0.5√f₁ м/с².</p>
<p><b>Lock-in</b> (Dallard нар, Arup 2001): алхагч бүр гүүрийн хурдтай пропорциональ хажуугийн хүч k·ẏ үүсгэнэ (k ≈ 300 Н·с/м) — сөрөг сааруулалт. Модаль масс M = mL/2, <b>N<sub>L</sub> = 8πζfM/k</b>-ээс их хүнтэй үед систем тогтворгүй болно. Аюултай давтамж 0.5–1.2 Гц (алхалтын хажуугийн давтамж ≈ 0.9 Гц).</p>
<p><b>TMD</b> (Ден-Хартог): μ = m<sub>d</sub>/M, f<sub>d</sub> = f/(1+μ), ζ<sub>d</sub> = √(3μ/8(1+μ)³). 2 ЧЗ-ийн тогтворжилтыг Раус–Гурвицын шалгуураар шалгаж N<sub>L,TMD</sub>-г олно. Тав тух (Sétra 2006, хажуу): ≤ 0.15 — 1-р анги, 0.15–0.3 — 2-р, 0.3–0.8 — 3-р; lock-in босго 0.10 м/с²; EN 1990 A2: 0.2 (хэвийн), 0.4 м/с² (олон хүн).</p>`,
    safety: "Бодит гүүрийн динамик туршилтыг хөдөлгөөнийг хааж, тусгай машинаар (жинлэсэн, хурдыг радараар хянаж) хийнэ. Явган гүүрийн олны туршилтад хурдатгал 0.3 м/с²-аас давбал туршилтыг зогсооно — хүмүүс тэнцвэрээ алдаж унах аюултай. TMD-г суурилуулсны дараа давтамжийг хэмжиж дахин тохируулна (масс, пүршний хатуулаг өөрчлөгддөг).",
    steps: ["Авто гүүр: машиныг v хурдтай гаргаж, w(t)-г статиктай харьцуулж DAF-ыг ол", "DAF–хурдны муруйг байгуулж, хурдны параметр α = v/(2f₁L)-ын нөлөөг тайлбарла", "Пүршин масс ба замын барзгаржилтын (ISO 8608) нөлөөг харьцуул", "Явган гүүр: олны нягтыг өсгөж, хажуугийн lock-in (N > N_L) үзэгдлийг ажигла", "TMD (μ = 1–3 %) суурилуулж, N_L ба a_max-ын өөрчлөлтийг тав тухын хязгаартай харьцуул", "Үр дүнг бүртгэж дүгнэлт гарга"],
    params: [
      { k: "obj", n: "Гүүр", opts: [["road", "Авто замын гүүр — хөдөлгөөнт ачаалал"], ["foot", "Явган хүний гүүр — олны хажуугийн хэлбэлзэл"]], v: "road" },
      { k: "L", n: "Авто гүүр: алгал L", u: "м", min: 15, max: 60, step: 1, v: 30 },
      { k: "v", n: "Авто гүүр: хурд v", u: "км/ц", min: 10, max: 250, step: 5, v: 80 },
      { k: "veh", n: "Авто гүүр: машины загвар", opts: [["force", "Хөдөлгөөнт хүч P = 294 кН"], ["mass", "Пүршин масс (дүүжлүүртэй машин)"]], v: "mass" },
      { k: "rough", n: "Авто гүүр: замын барзгаржилт", opts: [["0", "Гөлгөр"], ["A", "A анги (маш сайн)"], ["B", "B анги (сайн)"], ["C", "C анги (дунд)"]], v: "A" },
      { k: "zeta", n: "Сааруулалт ζ (логарифм декремент δ = 2πζ)", u: "%", min: 0.3, max: 5, step: 0.1, v: 1.5 },
      { k: "Lf", n: "Явган гүүр: алгал", u: "м", min: 30, max: 140, step: 5, v: 90 },
      { k: "fL", n: "Явган гүүр: хажуугийн давтамж f", u: "Гц", min: 0.5, max: 1.5, step: 0.01, v: 0.95 },
      { k: "dens", n: "Явган гүүр: олны нягт", u: "хүн/м²", min: 0.1, max: 1.5, step: 0.05, v: 0.6 },
      { k: "tmd", n: "TMD суурилуулах", bool: true, v: false },
      { k: "mu", n: "TMD-ийн массын харьцаа μ", u: "%", min: 0.5, max: 5, step: 0.1, v: 2 },
    ],
    actions: [{ k: "run", n: "Машин гүүрээр гаргах", icon: "play", pri: true }, { k: "sweep", n: "DAF – хурдны шинжилгээ", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "plus" }],
    chart: { x: "Хугацаа t, с", y: "Дундах хотойлт w(L/2), мм", type: "line", series: [{ n: "динамик", c: "#e11d48" }, { n: "статик (v → 0)", c: "#2563eb" }] },
    cols: ["Гүүр", "Тохиргоо", "f, Гц", "v, км/ц | N", "DAF", "a_max, м/с²", "Үнэлгээ"],
    view: { pos: [0.4, 11.0, 13.0], target: [0, 1.3, 0.3] },
    reset() { X.clearRows(); X.result(null); built = ""; build(); run(); },
    onParam(k) {
      if (k === "obj") { build(); run(); return; }
      if (k === "tmd" && tmdG) { tmdG.visible = !!p.tmd; }
      if ((kind === "road" && (k === "L")) || (kind === "foot" && ["Lf", "fL", "dens", "zeta", "mu", "tmd"].includes(k))) { built = ""; }
      if (k === "rough" || k === "veh" || k === "zeta" || k === "v") { if (kind === "road") { last = null; } }
    },
    onAction(k) {
      if (k === "run") { run(); return; }
      if (k === "sweep") { startSweep(); return; }
      if (k === "rec") {
        if (!last) run();
        if (kind === "road") { const al = 0.5 * Math.sqrt(Pq.f1); X.row([`Авто L=${Pq.L} м`, `${p.veh === "mass" ? "масс" : "хүч"}, ${p.rough === "0" ? "гөлгөр" : p.rough}, ζ=${p.zeta}%`, +Pq.f1.toFixed(2), +p.v, +last.daf.toFixed(3), +last.aMax.toFixed(3), last.aMax <= al ? "тав тухтай" : "хэтэрсэн"]); }
        else { X.row([`Явган L=${Fq.L} м`, p.tmd ? `TMD μ=${p.mu}%` : "TMD-гүй", +Fq.f.toFixed(2), Fq.N, `N/N_L=${nf(Fq.N / (p.tmd ? Fq.NLt : Fq.NL), 2)}`, +last.aMax.toFixed(3), setra(last.aMax)]); }
        X.step(5);
      }
    },
    tick(dt, t) {
      if (kind !== p.obj) { build(); run(); }
      else if (built !== sig0()) { build(); run(); }
      sweepStep();
      if (play >= 0 && hist) { const Tt = hist[(hN - 1) * hW]; play += dt * (kind === "road" ? pRate : 4); if (play > Tt) play = kind === "road" ? (play > Tt + 1.2 ? 0 : play) : 0; show(Math.min(play, Tt)); }
      peds(dt, t);
    },
    read() {
      if (kind === "road" && Pq) { const al = 0.5 * Math.sqrt(Pq.f1); return [["Гүүр", `авто, L = ${Pq.L} м`], ["f₁ (1-р хэлбэр)", nf(Pq.f1, 2), "Гц"], ["m", nf(Pq.m / 1000, 1), "т/м"], ["EI", nf(Pq.EI / 1e9, 0), "ГН·м²"], ["v", String(p.v), "км/ц"], ["α = v/2f₁L", nf(p.v / 3.6 / (2 * Pq.f1 * Pq.L), 3)],
        ["w_стат (L/2)", last ? nf(last.wSt * 1000, 2) : "—", "мм"], ["w_дин max", last ? nf(last.wMax * 1000, 2) : "—", "мм"], ["DAF", last ? nf(last.daf, 3) : "—"], ["a_max / 0.5√f₁", last ? `${nf(last.aMax, 2)} / ${nf(al, 2)}` : "—"], ["Шинжилгээ", sweep ? `${sweep.i}/${sweep.vs.length} хурд…` : "—"]]; }
      if (kind === "foot" && Fq) return [["Гүүр", `явган, L = ${Fq.L} м`], ["f хажуу / M", `${nf(Fq.f, 2)} Гц · ${nf(Fq.Mm / 1000, 0)} т`], ["N (хүн)", String(Fq.N)], ["N_L = 8πζfM/k", nf(Fq.NL, 0)], ["N_L (TMD)", nf(Fq.NLt, 0)], ["TMD μ / f_d", p.tmd ? `${p.mu} % / ${nf(Fq.fd, 2)}` : "үгүй"],
        ["a_max", last && last.aRms != null ? nf(last.aMax, 3) : "—", "м/с²"], ["Sétra анги", last && last.aRms != null ? setraS(last.aMax) : "—"], ["Шинжилгээ", sweep ? `${sweep.i}/${sweep.Ns.length}…` : "—"]];
      return [];
    },
    busy: () => !!sweep,
    snap: () => ({ obj: p.obj }),
    load() { build(); run(); },
    dispose() { roadM.map?.dispose?.(); roadM.dispose(); GB.dispose(); },
  };
  return I;
};

/* ======================= cable — вантын хүч, тавцанг тэгшлэх, тросны сорил ======================= */
// Ирвайн: хавтгай доторх 1-р тэгш хэмт хэлбэр tan(β/2) = β/2 − (4/λ²)(β/2)³ → β/π (унжилтын нөлөөгөөр давтамж өсөх харьцаа)
function irvine(l2) { if (!(l2 > 1e-7)) return 1; let lo = Math.PI + 1e-9, hi = 3 * Math.PI - 1e-9; const g = (b) => Math.tan(b / 2) - b / 2 + 4 / l2 * (b / 2) ** 3;
  for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (g(m) < 0) lo = m; else hi = m; } return (lo + hi) / 2 / Math.PI; }
// Менегото–Пинто: 7 утаст трос Y1860S7 (σ, МПа; ε — харьцангуй)
const mpS = (e, E, fpy) => E * e * (0.02 + 0.98 / Math.pow(1 + Math.pow(E * e / fpy, 10), 0.1));
const CABLE = (X) => {
  const p = X.p, TR = terrain(X), GB = unitGeo("box"), GC = unitGeo("cyl"), BS = bendSet();
  const KXC = 150, LM = 140, LBK = 84, XC = 28, s = 13.4 / 224, xm = (xr) => (xr - XC) * s, BD = 22, EIdk = 4.0e8, gD = 220, ES = 1.95e8, PEN = 1e12, NN = 57, ND = 2 * NN, NI = (x) => Math.round((x + LBK) / 4), HP = 46;
  const M = { conc: X.mat("#c9c2b6", { r: 0.8 }), conc2: X.mat("#a8a29e", { r: 0.9 }), pyl: X.mat("#d6d3cd", { r: 0.7 }), steel: X.mat("#64748b", { m: 0.5, r: 0.4 }), ok: X.mat("#22c55e", { e: "#16a34a", ei: 0.6 }), acc: X.mat("#f97316", { e: "#9a3412", ei: 0.5 }),
    utm: X.mat("#1e3a5f", { m: 0.35, r: 0.45 }), chrome: X.mat("#d1d5db", { m: 0.9, r: 0.2 }), grip: X.mat("#374151", { m: 0.6, r: 0.35 }), wire: X.mat("#b8bec6", { m: 0.85, r: 0.3 }), shield: X.mat("#bfdbfe", { r: 0.05, op: 0.16 }), dark: X.mat("#1f2937", { r: 0.6 }) };
  const roadM = new T.MeshStandardMaterial({ roughness: 0.9, map: roadTex(4, BD) });
  const R0 = rng(seed0());
  /* ---- вантууд: M1…M6 (гол алгал), B1…B6 (арын алгал) ---- */
  const ST = []; for (let k = 1; k <= 6; k++) { ST.push({ id: "M" + k, xr: 20 * k, hp: 30 + 2.6 * k, sd: 1 }); ST.push({ id: "B" + k, xr: -12 * k, hp: 30 + 2.6 * k, sd: -1 }); }
  for (const st of ST) { const lh = Math.abs(st.xr) - 1.6; st.lh = lh; st.l = Math.hypot(lh, st.hp); st.sa = st.hp / st.l; st.ca = lh / st.l; st.dl = 0; st.err = clamp((0.003 + 0.0003 * st.l) * gss(R0), -0.06, 0.06); }
  function asm(sv, Fext) { // FEM: тавцан — 56 элемент (4 м), 3 тулгуур, вант — пүрш
    const K = new Float64Array(ND * ND), F = new Float64Array(ND), l = 4, c = EIdk / l ** 3, ke = [12, 6 * l, -12, 6 * l, 6 * l, 4 * l * l, -6 * l, 2 * l * l, -12, -6 * l, 12, -6 * l, 6 * l, 2 * l * l, -6 * l, 4 * l * l];
    for (let e = 0; e < NN - 1; e++) { const d0 = 2 * e; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) K[(d0 + i) * ND + d0 + j] += c * ke[i * 4 + j];
      if (!Fext) { F[d0] += gD * l / 2; F[d0 + 1] += gD * l * l / 12; F[d0 + 2] += gD * l / 2; F[d0 + 3] -= gD * l * l / 12; } }
    for (const x of [-LBK, 0, LM]) K[2 * NI(x) * (ND + 1)] += PEN;
    for (const st of ST) { const i = 2 * NI(st.xr); if (sv) { K[i * ND + i] += st.k; if (!Fext) F[i] -= st.k * sv(st); } else K[i * ND + i] += PEN; }
    if (Fext) Fext(F); return gsolve(K, F, ND);
  }
  // Төсөл: тэг шилжилтийн арга — бүх анкер хатуу тулгуур → урвал = вантын босоо хүч; трос, хатуулаг (Эрнстийн модуль)
  { const w = asm(null); for (const st of ST) { const V = PEN * w[2 * NI(st.xr)], Tp = V / st.sa / 2; st.VD = V; st.TD = V / st.sa; st.n = Math.max(12, Math.ceil(1.35 * Tp / (0.45 * 279))); st.A = st.n * 1.5e-4; st.m = 1.32 * st.n + 5;
      const sig = Tp / st.A, gam = st.m * GRAV / 1000 / st.A, Ee = ES / (1 + (gam * st.lh) ** 2 * ES / (12 * sig ** 3)); st.Ee = Ee; st.k = 2 * Ee * st.A / st.l * st.sa * st.sa; st.sD = V / st.k; } }
  let W = new Float64Array(ND), dirty = true, task = "", sel = null, acc = null, meas = null, vibT = 0, ten = null, nTest = 0, logT = 0, calcD = null;
  const sv = (st) => st.sD + (st.err + st.dl) / st.sa;
  function state() { const w = asm(sv); if (w) W = w; for (const st of ST) { const wi = W[2 * NI(st.xr)]; st.V = st.k * (sv(st) + wi); st.T = st.V / st.sa; st.dT = st.T / st.TD - 1; st.dy = -wi * 1000; } dirty = false; }
  const devMax = () => { let m = 0; for (let i = 0; i < NN; i++) m = Math.max(m, Math.abs(W[2 * i])); return m * 1000; };
  const fMax = () => Math.max(...ST.map((st) => Math.abs(st.dT)));
  /* ---- 3D: диорама дээрх нэг пилонтой вант гүүр ---- */
  const vf = valley(6.7); TR.set(vf.f, vf.ww);
  const B = BD * s, hd = 2.4 * s, zA = BD / 2 * s, zP = 12.6 * s, lw = 3.2 * s, xp = xm(0), y0p = TR.h(xp, 0) - 0.15;
  approach(X.g, GB, M.conc2, roadM, 6.7, B); roadM.map.repeat.set(224 / 12, 1);
  X.tag(BS.box(X.g, 13.5, hd, B, M.steel, 0, YD - hd, 0, 112), "Ган-бетон нийлмэл тавцан, EI = 4·10⁸ кН·м², g = 220 кН/м"); BS.plane(X.g, 13.5, B - 0.02, roadM, 0, YD + 0.004, 0, 112);
  for (const z of [-1, 1]) BS.box(X.g, 13.5, 0.06, 0.025, M.conc2, 0, YD, z * (B / 2 - 0.013), 112);
  for (const z of [-zP, zP]) { const lg = X.add(X.box(lw, YD + HP * s - y0p, lw, M.pyl), xp, y0p, z); if (z > 0) X.tag(lg, "H хэлбэрийн пилон (46 м тавцангаас дээш) — вантын хүчийг шахалтаар суурьд"); }
  X.add(X.box(lw, 0.12, 2 * zP, M.pyl), xp, YD - hd - 0.12, 0); X.add(X.box(lw * 0.9, 0.1, 2 * zP, M.pyl), xp, YD + HP * s - 0.1, 0); X.add(X.box(lw * 3.5, 0.1, 2 * zP + lw * 2, M.conc2), xp, Math.max(y0p, YW - 0.1), 0);
  for (const sg of [-1, 1]) abutment(X, X.g, GB, M.conc2, sg, 6.7, YD - hd - 0.02, B, vf.yf);
  const gl = X.add(X.box(13.4, 0.012, 0.012, M.ok), 0, YD + 0.02, B / 2 + 0.03); X.tag(gl, "Төслийн хэвгий (зорилтот түвшин)");
  const SM = []; // вант бүрийн 2 хавтгайн цилиндр + өөрийн материал (хүчний хазайлтаар өнгө)
  for (const st of ST) { st.mat = new T.MeshStandardMaterial({ color: X.col("#f1f5f9"), roughness: 0.35, metalness: 0.2 }); st.mesh = [-1, 1].map((z) => { const m = new T.Mesh(GC, st.mat); X.g.add(m); return m; }); X.tag(st.mesh[1], `Вант ${st.id}`); }
  const VS = []; for (let i = 0; i < 12; i++) { const m = new T.Mesh(GC, M.acc); m.visible = false; X.g.add(m); VS.push(m); }
  const accM = X.add(X.box(0.07, 0.05, 0.07, M.acc)); X.tag(accM, "3 тэнхлэгт акселерометр (MEMS, 50 Гц) — вантад хавчаараар бэхэлсэн");
  const logger = X.device({ w: 1.3, h: 0.9, d: 0.6, color: "#e2e8f0", screen: { w: 1.16, h: 0.6, y: 0.52, bg: "#06120d", px: 360 }, label: "Логгер" }); logger.g.position.set(-6.95, vf.yb, 2.45); logger.g.rotation.y = 0.55; logger.g.scale.setScalar(0.85); X.g.add(logger.g); X.tag(logger.g, "Өгөгдөл цуглуулагч — 50 Гц, 5.5 мин, FFT (Уэлч)");
  let wireM = null;
  const anc = (st, z) => [xm(st.xr), YD - 0.02 - (task === "lvl" ? Math.max(-0.5, Math.min(0.5, W[2 * NI(st.xr)] * KXC * s)) : 0), z * zA];
  const top = (st, z) => [xp + st.sd * lw * 0.5, YD + st.hp * s, z * zP];
  function placeStays() {
    for (const st of ST) st.mesh.forEach((m, j) => { const z = j ? 1 : -1, a = anc(st, z), b = top(st, z); seg(m, a[0], a[1], a[2], b[0], b[1], b[2]); m.scale.x = m.scale.z = clamp(0.006 + st.n * 0.0002, 0.008, 0.02); });
    if (sel) { sel.mesh[1].visible = task !== "vib"; VS.forEach((m) => (m.visible = task === "vib")); const a = anc(sel, 1), b = top(sel, 1), q = lerp(0, 1, 0.12); accM.position.set(lerp(a[0], b[0], q), lerp(a[1], b[1], q) + 0.02, lerp(a[2], b[2], q) + 0.02); accM.visible = task === "vib"; }
    for (const st of ST) if (st !== sel) st.mesh[1].visible = true;
    const ex = task === "lvl" ? KXC * s : 0; BS.apply((x) => { if (!ex) return 0; const xr = x / s + XC, f = (xr + LBK) / 4, i = clamp(f | 0, 0, NN - 2), u = clamp(f - i, 0, 1); return clamp(lerp(W[2 * i], W[2 * i + 2], u) * ex, -0.5, 0.5); });
  }
  function colorStays() { for (const st of ST) { const d = task === "lvl" ? clamp(st.dT / 0.1, -1, 1) : 0, c = st.mat.color; if (d >= 0) c.copy(X.col("#f1f5f9")).lerp(X.col("#dc2626"), d); else c.copy(X.col("#f1f5f9")).lerp(X.col("#2563eb"), -d); if (st === sel) c.lerp(X.col("#f59e0b"), task === "vib" ? 0.6 : 0.35); } }
  function vibStay(t) { if (!sel || task !== "vib") return; const a = anc(sel, 1), b = top(sel, 1), dx = b[0] - a[0], dy = b[1] - a[1], ln = Math.hypot(dx, dy), nx = -dy / ln, ny = dx / ln, amp = vibT > 0 ? 0.045 * Math.min(1, vibT / 2) : 0, inP = p.dir === "in";
    const F = meas ? meas.fv : [1, 2, 3], wv = (u) => { let d = 0; for (let n = 1; n <= 3; n++) d += Math.sin(n * Math.PI * u) * Math.sin(TAU * (F[n - 1] || n) * 0.35 * t + n) / n; return d * amp; };
    let px = a[0], py = a[1], pz = a[2]; for (let i = 0; i < 12; i++) { const u = (i + 1) / 12, d = wv(u), qx = a[0] + dx * u + (inP ? nx * d : 0), qy = a[1] + dy * u + (inP ? ny * d : 0), qz = a[2] + (inP ? 0 : d); seg(VS[i], px, py, pz, qx, qy, qz); VS[i].scale.x = VS[i].scale.z = 0.013; px = qx; py = qy; pz = qz; } }
  function wireTo() { if (wireM) { X.g.remove(wireM); wireM.geometry.dispose(); } if (!sel) return; const q = accM.position; wireM = X.tube([[q.x, q.y, q.z], [q.x, YD + 0.03, zA + 0.05], [lerp(q.x, -6.7, 0.5), YD + 0.03, zA + 0.05], [-6.6, YD + 0.03, zA + 0.05], [-7.0, vf.yb + 0.3, 2.4]], 0.012, "#111827"); X.g.add(wireM); wireM.visible = task === "vib"; }
  /* ---- суналтын туршилтын машин (1000 кН), газар дээр, тавцангийн баруун талд ---- */
  const UX = 13.3, UZ = -0.6, Y0 = 2.1, LF = 5.8;
  X.tag(X.add(X.box(9, 9.6, 7, M.utm), UX, -9.1, UZ), "Гидравлик туршилтын машин 1000 кН (EN ISO 7500-1, 1-р анги)");
  for (const dx of [-3.6, 3.6]) X.add(X.cyl(0.5, 0.5, 12.6, M.chrome), UX + dx, 0.5, UZ);
  X.tag(X.add(X.box(9.2, 1.4, 2.4, M.utm), UX, 13.1, UZ), "Дээд траверс (тогтмол)");
  const xh = X.add(new T.Group(), UX, 0, UZ); xh.add(X.box(8.6, 1.3, 2.1, M.utm)); const ug = X.box(1.5, 1.7, 1.5, M.grip); ug.position.y = -1.7; xh.add(ug); X.tag(ug, "Дээд шаантаг хавчаар (трос гулсахгүй)");
  X.tag(X.add(X.box(1.5, 1.6, 1.5, M.grip), UX, 0.5, UZ), "Доод шаантаг хавчаар");
  const shield = X.add(X.box(8.2, 9, 0.05, M.shield), UX, 0.6, UZ + 1.6); X.tag(shield, "Хамгаалалтын поликарбонат хаалт — трос тасрахад утас үсэрнэ");
  const helix = (len, k0, n = 60) => { const g = new T.Group(), rC = 0.026, R2 = 0.052; g.add(X.cyl(rC, rC, len, M.wire, { seg: 8 }));
    for (let k = 0; k < 6; k++) { const pts = []; for (let i = 0; i <= n; i++) { const y = len * i / n, a = k * TAU / 6 + TAU * (y + k0) / 2.3; pts.push([Math.cos(a) * R2, y, Math.sin(a) * R2]); } g.add(X.tube(pts, 0.025, M.wire, { seg: n })); } return g; };
  const strand = X.add(helix(LF, 0), UX, Y0, UZ); X.tag(strand.children[1], "Дээж: 7 утаст трос Y1860S7, Ø15.7 мм, A_p = 150 мм² (EN 10138-3)");
  const bLo = X.add(new T.Group(), UX, Y0, UZ), bUp = X.add(new T.Group(), UX, 0, UZ); bLo.visible = bUp.visible = false;
  const exA = X.add(X.box(0.5, 0.12, 0.35, M.dark), UX + 0.12, Y0 + 0.4, UZ + 0.1), exB = X.add(X.box(0.5, 0.12, 0.35, M.dark), UX + 0.12, Y0 + 5.4, UZ + 0.1), exR = X.add(X.box(0.06, 1, 0.06, M.chrome), UX + 0.32, Y0 + 0.4, UZ + 0.25);
  X.tag(exA, "Экстенсометр — суурь урт L₀ = 500 мм");
  const flash = X.add(X.sphere(0.6, X.mat("#fde68a", { e: "#f59e0b", ei: 3 })), UX, 5, UZ); flash.visible = false;
  const ped = X.add(X.box(1.6, 10.5, 1.2, M.dark), UX + 6.2, -9, UZ + 3.2), mon = X.device({ w: 3.6, h: 2.4, d: 0.3, color: "#111827", screen: { w: 3.4, h: 2.2, y: 1.2, bg: "#0b1020", px: 480 } }); mon.g.position.set(UX + 6.2, 1.5, UZ + 3.2); mon.g.rotation.y = -0.6; X.g.add(mon.g); X.tag(ped, "Удирдлагын компьютер (σ–ε бичлэг)");
  const lbT = X.label("", [0, 5.2, 0], { cls: "big" }), lbS = X.label("", [0, 3, 0], { cls: "hot" }), lbU = X.label("", [UX, 15.2, UZ + 1.6], { cls: "big" });
  /* ---- 1. чичиргээний арга ---- */
  function measure() {
    const st = sel, T0 = st.T / 2 * 1000, L = st.l, m = st.m, EI = st.n * 582, fs = 50, N = 4096, NT = 16384, R = rng(seed0()), xi = Math.sqrt(EI / (T0 * L * L));
    const lam2 = (m * GRAV * L * st.ca) ** 2 * (ES * 1000 * st.A) / T0 ** 3, bet = irvine(lam2), fv = [];
    for (let n = 1; n <= 12; n++) { const f = n / (2 * L) * Math.sqrt(T0 / m) * (1 + 2 * xi + (4 + n * n * Math.PI ** 2 / 2) * xi * xi) * (n === 1 && p.dir === "in" ? bet : 1); if (f > 22) break; fv.push(f); }
    const sig = new Float64Array(NT), tmp = new Float64Array(NT);
    fv.forEach((f, i) => { const n = i + 1, w = TAU * f / fs, r = Math.exp(-0.003 * TAU * f / fs), a1 = 2 * r * Math.cos(w), a2 = -r * r; let y1 = 0, y2 = 0, ss = 0;
      for (let k = -2000; k < NT; k++) { const y = a1 * y1 + a2 * y2 + gss(R); y2 = y1; y1 = y; if (k >= 0) { tmp[k] = y; ss += y * y; } }
      const g = 0.06 * Math.abs(Math.sin(n * Math.PI * 0.12)) * (1 + 0.15 * n) / Math.sqrt(ss / NT + 1e-12); for (let k = 0; k < NT; k++) sig[k] += tmp[k] * g; });
    for (let k = 0; k < NT; k++) sig[k] += 0.004 * gss(R);
    // Уэлчийн арга: 4096 цэгийн 7 сегмент (50 % давхцал), Ханны цонх, чадлын спектрийг дундажлана
    const re = new Float64Array(N), im = new Float64Array(N), df = fs / N, nb = N / 2, pw = new Float64Array(nb); let sw = 0, nseg = 0; for (let k = 0; k < N; k++) sw += 0.5 - 0.5 * Math.cos(TAU * k / (N - 1));
    for (let o = 0; o + N <= NT; o += N / 2) { for (let k = 0; k < N; k++) { re[k] = sig[o + k] * (0.5 - 0.5 * Math.cos(TAU * k / (N - 1))); im[k] = 0; } fft(re, im); for (let k = 0; k < nb; k++) pw[k] += (re[k] * re[k] + im[k] * im[k]); nseg++; }
    const amp = new Float64Array(nb); for (let k = 0; k < nb; k++) amp[k] = 2 * Math.sqrt(pw[k] / nseg) / sw;
    const la = (f) => { const k = Math.round(f / df); let mx = 1e-12; for (let j = k - 1; j <= k + 1; j++) if (j > 0 && j < nb) mx = Math.max(mx, amp[j]); return Math.log(mx); };
    const fD = 1 / (2 * L) * Math.sqrt(st.TD / 2 * 1000 / m); let f0 = fD, best = -1e9;
    for (let f = 0.75 * fD; f <= 1.3 * fD; f += df / 4) { const nm = Math.min(6, Math.floor(20 / f)); let sc = 0; for (let n = 2; n <= nm; n++) sc += la(n * f); sc /= Math.max(1, nm - 1); if (sc > best) { best = sc; f0 = f; } }
    const pk = [];
    for (let n = 1; n <= Math.min(10, Math.floor(21 / f0)); n++) { const k0 = Math.max(2, Math.floor(n * f0 * 0.97 / df)), k1 = Math.min(nb - 2, Math.ceil(n * f0 * 1.03 / df)); let kb = k0; for (let k = k0; k <= k1; k++) if (amp[k] > amp[kb]) kb = k;
      const al = Math.log(amp[kb - 1] + 1e-12), be = Math.log(amp[kb] + 1e-12), ga = Math.log(amp[kb + 1] + 1e-12), de = (al - 2 * be + ga) !== 0 ? 0.5 * (al - ga) / (al - 2 * be + ga) : 0;
      let fl = 0; for (let k = Math.max(1, kb - 60); k < Math.min(nb, kb + 60); k++) fl += amp[k]; fl /= 120; if (amp[kb] > 6 * fl) pk.push([n, (kb + clamp(de, -0.5, 0.5)) * df, amp[kb]]); }
    const Tn = pk.map(([n, f]) => 4 * m * L * L * (f / n) ** 2 / 1000), n0 = p.dir === "in" ? 2 : 1, reg = pk.filter(([n]) => n >= n0).map(([n, f]) => [n * n, (f / n) ** 2]), lf = reg.length >= 2 ? X.linfit(reg) : null;
    const Treg = lf ? 4 * m * L * L * lf.b / 1000 : (Tn[n0 - 1] ?? NaN), EIr = lf ? lf.a * 4 * m * L ** 4 / Math.PI ** 2 : NaN;
    const spec = []; const kmax = Math.min(nb, Math.round(20 / df)); for (let k = 1; k < kmax; k += 3) { let mx = 0; for (let j = k; j < Math.min(kmax, k + 3); j++) mx = Math.max(mx, amp[j]); spec.push([k * df, mx]); }
    const f1 = (pk.find((q) => q[0] === 1) || [])[1] ?? NaN;
    return { st, L, m, fv, pk, Tn, f1, T1: 4 * m * L * L * f1 * f1 / 1000, Treg, EIr, EI, lam2, bet, xi, Ttrue: st.T / 2, spec, sig };
  }
  function showMeas() { if (!meas) return;
    X.chartCfg({ x: "Давтамж f, Гц", y: "Хурдатгалын спектр |A|, м/с²", type: "line", logy: true, fit: false, xr: [0, 20], yr: undefined, series: [{ n: `${meas.st.id} (${p.dir === "in" ? "хавтгай дотор" : "хавтгайгаас гадуур"})`, c: "#7c3aed" }], lines: meas.pk.map(([n, f]) => ({ x: f, n: String(n), c: "#e11d48" })) });
    X.plotSet(0, meas.spec);
    logger.scr.set((c, Wd, H) => { const g = meas.sig, n0 = g.length - 500; let mx = 1e-9; for (let k = n0; k < g.length; k++) mx = Math.max(mx, Math.abs(g[k])); c.strokeStyle = "#7dffb2"; c.lineWidth = 1.2; c.beginPath();
      for (let k = n0; k < g.length; k++) { const x = (k - n0) / 500 * Wd, y = H * 0.62 - g[k] / mx * H * 0.3; k === n0 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke();
      tx(c, `${meas.st.id}  a(t), 10 с`, 8, 14, { s: 14, c: "#a7f3d0", m: 1 }); tx(c, `f₁=${nf(meas.f1, 3)} Гц  T=${nf(meas.Treg, 0)} кН`, 8, H - 12, { s: 14, c: "#fde68a", m: 1 }); }); }
  /* ---- 3. суналтын сорил ---- */
  function testStart() { const r = rng(seed0()); ten = { t: 0, e: 0, E: 195000 * (1 + 0.015 * gss(r)), fpy: 1760 * (1 + 0.012 * gss(r)), eu: 0.045 + 0.02 * r(), pts: [], br: false, bt: 0, nP: 0, last: -1 }; nTest++;
    X.chartCfg({ x: "Харьцангуй суналт ε, %", y: "Хүчдэл σ = F/A_p, МПа", type: "line", logy: false, fit: false, xr: [0, 7], yr: [0, 2400], series: [{ n: `Сорьц ${nTest}`, c: "#e11d48" }, { n: "0.1 % шулуун", c: "#64748b" }], lines: [{ y: 1860, n: "f_pk = 1860", c: "#16a34a" }] });
    X.plotSet(0, []); X.plotSet(1, []); strand.visible = true; bLo.visible = bUp.visible = false; flash.visible = false; }
  function testTick(dt) {
    if (!ten || ten.br) { if (ten && ten.br) { ten.bt += dt; flash.visible = ten.bt < 0.25; flash.scale.setScalar(1 + ten.bt * 6); } return; }
    const dtt = dt * 5, sg0 = mpS(ten.e, ten.E, ten.fpy); ten.t += dtt; ten.e += dtt * (sg0 < 0.8 * ten.fpy ? (+p.rate) / ten.E : 0.0008);
    const sg = mpS(ten.e, ten.E, ten.fpy), sm = sg * (1 + 0.002 * X.noise(1)), em = ten.e + 2e-6 * X.noise(1);
    if (ten.t - ten.last >= 0.25) { ten.last = ten.t; ten.pts.push([em, sm]); X.plot(0, em * 100, sm); }
    if (ten.e >= ten.eu) { ten.br = true; ten.bt = 0; analyze(); }
    const dL = ten.e * LF; strand.scale.y = 1 + ten.e; xh.position.y = Y0 + LF + dL + 1.7 + 0.65 - 0.65; exB.position.y = Y0 + 5.4 * (1 + ten.e) + 0; exR.scale.y = 5.0 * (1 + ten.e);
    setL(lbU, `F = ${nf(sm * 0.15, 1)} кН · σ = ${nf(sm, 0)} МПа · ε = ${nf(ten.e * 100, 2)} % · t = ${nf(ten.t, 0)} с`);
  }
  function analyze() {
    const P = ten.pts, sm = Math.max(...P.map((q) => q[1])), em = P.find((q) => q[1] === sm)[0], el = P.filter((q) => q[1] >= 0.2 * sm && q[1] <= 0.7 * sm), f = X.linfit(el.map((q) => [q[0], q[1]])), E = f ? f.a : ten.E;
    let fp = NaN; for (let i = 1; i < P.length; i++) { const d0 = P[i - 1][1] - E * (P[i - 1][0] - 0.001), d1 = P[i][1] - E * (P[i][0] - 0.001); if (d0 > 0 && d1 <= 0) { const u = d0 / (d0 - d1); fp = lerp(P[i - 1][1], P[i][1], u); break; } }
    ten.res = { E: E / 1000, Fp: fp * 0.15, Fm: sm * 0.15, Agt: em * 100 };
    X.plotSet(1, [[0.1, 0], [(0.001 + fp / E) * 100 + 0.25, E * ((0.001 + fp / E) + 0.0025 - 0.001)]]);
    const r = ten.res, ok = r.Fm >= 279 && r.Fp >= 246 && r.Agt >= 3.5 && Math.abs(r.E - 195) <= 10;
    while (bLo.children.length) kill(bLo.children[0]); while (bUp.children.length) kill(bUp.children[0]);
    const yb = 0.35 + 0.3 * Math.random(), lo = helix(LF * yb * (1 + ten.e), 0, 30), up = helix(LF * (1 - yb) * (1 + ten.e) * 0.98, LF * yb, 30); bLo.add(lo); up.position.y = Y0 + LF * yb * (1 + ten.e) + 0.25; bUp.add(up);
    for (const [g, y, d] of [[lo, LF * yb * (1 + ten.e), 1], [up, 0, -1]]) for (let k = 0; k < 6; k++) { const a = k * TAU / 6, m = new T.Mesh(GC, M.wire); seg(m, Math.cos(a) * 0.05, y, Math.sin(a) * 0.05, Math.cos(a) * 0.22, y + d * 0.28, Math.sin(a) * 0.22); m.scale.x = m.scale.z = 0.022; g.add(m); }
    strand.visible = false; bLo.visible = bUp.visible = true; flash.position.y = Y0 + LF * yb * (1 + ten.e);
    X.row(["Суналт", `Сорьц ${nTest}`, `E = ${nf(r.E, 1)} ГПа`, `F_p0.1 = ${nf(r.Fp, 1)} кН`, `F_m = ${nf(r.Fm, 1)} кН`, `A_gt = ${nf(r.Agt, 2)} %`, ok ? "✓ EN 10138-3" : "✗ шаардлага хангаагүй"]); X.step(4); X.step(5);
    X.result(`Сорьц ${nTest} тасрав: <b>F<sub>m</sub> = ${nf(r.Fm, 1)} кН</b> (≥ 279 ${r.Fm >= 279 ? "✓" : "✗"}), <b>F<sub>p0.1</sub> = ${nf(r.Fp, 1)} кН</b> (≥ 246 ${r.Fp >= 246 ? "✓" : "✗"}; харьцаа ${nf(r.Fp / r.Fm, 3)}), E = ${nf(r.E, 1)} ГПа (0.2–0.7 F<sub>m</sub> мужийн регресс, 195 ± 10 ${Math.abs(r.E - 195) <= 10 ? "✓" : "✗"}), <b>A<sub>gt</sub> = ${nf(r.Agt, 2)} %</b> (≥ 3.5 ${r.Agt >= 3.5 ? "✓" : "✗"}). ${ok ? "Трос EN 10138-3 (Y1860S7) шаардлагыг хангана." : "Трос шаардлага хангахгүй — багцыг татгалзана."} Хүчдэл σ = F/A<sub>p</sub>, A<sub>p</sub> = 150 мм² (нэрлэсэн).`);
  }
  function screenUTM() { if (!ten) return; mon.scr.set((c, Wd, H) => { const P = ten.pts; c.strokeStyle = "#334155"; c.lineWidth = 1; c.strokeRect(40, 14, Wd - 54, H - 44);
      c.strokeStyle = "#f87171"; c.lineWidth = 2; c.beginPath(); P.forEach((q, i) => { const x = 40 + q[0] * 100 / 7 * (Wd - 54), y = H - 30 - q[1] / 2000 * (H - 44); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke();
      tx(c, "σ, МПа", 6, 12, { s: 12, c: "#94a3b8" }); tx(c, "ε, %", Wd - 8, H - 10, { s: 12, c: "#94a3b8", a: "right" }); tx(c, ten.br ? "ТАСАРСАН" : "СОРИЛ ЯВАГДАЖ БАЙНА", Wd - 10, 26, { s: 14, a: "right", c: ten.br ? "#f87171" : "#7dffb2", w: 800 }); }); }
  /* ---- даалгавар солих ---- */
  const VIEWS = { vib: [[-0.6, 11.9, 14.3], [-0.5, 1.7, 0.3]], lvl: [[-0.6, 11.9, 14.3], [-0.5, 1.7, 0.3]], ten: [[2.6, 10.6, 27.0], [13.7, 7.2, -0.6]] };
  function setTask(force) {
    if (task === p.task && !force) return; task = p.task; const v = VIEWS[task] || VIEWS.vib; X.view(v[0], v[1]);
    gl.visible = task === "lvl"; accM.visible = task === "vib"; if (wireM) wireM.visible = task === "vib"; lbU.show(task === "ten"); lbS.show(task !== "ten");
    placeStays(); colorStays();
    if (task === "vib") { if (meas && meas.st === sel) showMeas(); else { X.chartCfg({ x: "Давтамж f, Гц", y: "Хурдатгалын спектр |A|, м/с²", type: "line", logy: true, fit: false, xr: [0, 20], yr: undefined, series: [{ n: "спектр", c: "#7c3aed" }], lines: [] }); X.plotSet(0, []); } }
    else if (task === "lvl") chartLvl();
    else { if (!ten) { X.chartCfg({ x: "Харьцангуй суналт ε, %", y: "Хүчдэл σ = F/A_p, МПа", type: "line", logy: false, fit: false, xr: [0, 7], yr: [0, 2400], series: [{ n: "σ–ε", c: "#e11d48" }, { n: "0.1 % шулуун", c: "#64748b" }], lines: [{ y: 1860, n: "f_pk = 1860", c: "#16a34a" }] }); X.plotSet(0, []); X.plotSet(1, []); } }
  }
  function chartLvl() {
    const pts = []; for (let i = 0; i < NN; i++) pts.push([-LBK + 4 * i, -W[2 * i] * 1000]);
    X.chartCfg({ x: "Тавцангийн байрлал x, м (пилон x = 0)", y: "Хэвгийн хазайлт Δy, мм", type: "line", logy: false, fit: false, xr: [-LBK, LM], yr: undefined, series: [{ n: "одоогийн", c: "#e11d48" }, { n: "анкерууд", c: "#2563eb" }], lines: [{ y: 20, n: "+20", c: "#16a34a" }, { y: -20, n: "−20", c: "#16a34a" }] });
    X.plotSet(0, pts); X.plotSet(1, ST.map((st) => [st.xr, st.dy]).sort((a, b) => a[0] - b[0]));
  }
  function selStay() { sel = ST.find((q) => q.id === p.stay) || ST[0]; X.setParam("dl", Math.round(sel.dl * 1000)); placeStays(); colorStays(); wireTo(); }
  function influence() { // A_ij = ∂Δy_i/∂ΔL_j (1 мм), шийд: A·ΔL = −Δy
    const n = ST.length, Am = new Float64Array(n * n);
    ST.forEach((sj, j) => { const w = asm(sv, (F) => { F[2 * NI(sj.xr)] -= sj.k * 0.001 / sj.sa; }); ST.forEach((si, i) => { Am[i * n + j] = w ? -w[2 * NI(si.xr)] * 1000 : 0; }); });
    const b = Float64Array.from(ST.map((st) => -st.dy)); return gsolve(Am, b, n);
  }
  const I = {
    title: "Вант гүүрийн кабелийн хүч: чичиргээний арга, тэгшлэлт, тросны сорил",
    goal: "Нэг пилонтой вант гүүрийн (140 + 84 м) вантын хүчийг <b>акселерометрийн спектрээс</b> (өөрийн FFT) хувийн давтамжаар T = 4mL²(f<sub>n</sub>/n)² тодорхойлж, унжилт ба гулзайлтын хатуулгийн засварыг хийнэ; анкерын тохируулгаар <b>тавцангийн хэвгийг тэгшилж</b> (нөлөөллийн матриц), 1860 МПа тросны <b>суналтын сорилоор</b> E, F<sub>p0.1</sub>, F<sub>m</sub>, A<sub>gt</sub>-г тогтооно.",
    kit: ["Вант гүүрийн загвар: гол алгал 140 м, арын 84 м, H пилон (тавцангаас 46 м), 2 хавтгайд 12 × 2 вант", "Вант: 15.7 мм 7 утаст трос (12–60 ш), HDPE бүрхүүл; m = 1.32n + 5 кг/м", "3 тэнхлэгт MEMS акселерометр, логгер (50 Гц, 5.5 мин бичлэг), FFT — Уэлчийн дундаж (7 × 4096 цэг, Ханны цонх)", "Гидравлик домкрат, анкерын самар (ΔL тохируулга), тахеометр — тавцангийн хэвгий", "1000 кН суналтын машин, шаантаг хавчаар, экстенсометр L₀ = 500 мм"],
    theory: `<p><b>Чичиргээний арга.</b> Татсан утас: <b>f<sub>n</sub> = (n/2L)·√(T/m)</b> → <b>T = 4mL²(f<sub>n</sub>/n)²</b>. Гулзайлтын хатуулагтай (бэхэлсэн үзүүр, ξ = √(EI/TL²)): f<sub>n</sub> ≈ f<sub>n</sub><sup>утас</sup>·[1 + 2ξ + (4 + n²π²/2)ξ²]. Нугасан загварт (f<sub>n</sub>/n)² = T/(4mL²) + n²·π²EI/(4mL⁴) — (f<sub>n</sub>/n)²-ыг n²-аар шугаман регрессэлж огтлолоос T, налалтаас EI гарна.</p>
<p><b>Унжилт</b> (Ирвайн): λ² = (mgL cosθ/T)²·(EA·L/(T·L<sub>e</sub>)). Хавтгай доторх 1-р (тэгш хэмт) хэлбэрийн давтамж tan(β/2) = β/2 − (4/λ²)(β/2)³-аар өснө; хавтгайгаас гадуурх хэлбэрт нөлөөгүй → хавтгай дотор хэмжвэл n = 1-ийг регрессээс хасна. Ганц оргилоор тооцох алдаа ≈ (β/π)² − 1.</p>
<p><b>Тэгшлэлт.</b> Тавцан — Эйлер–Бернуллийн дам нуруу (56 элемент), вант — пүрш k = 2E<sub>экв</sub>A sin²α/l, Эрнстийн модуль E<sub>экв</sub> = E/[1 + (γl<sub>h</sub>)²E/(12σ³)]. Анкерын самрыг ΔL татахад анкерт босоо ΔL/sinα хэмжээний «богиносолт» өгнө. Нөлөөллийн матриц A<sub>ij</sub> = ∂Δy<sub>i</sub>/∂ΔL<sub>j</sub>; <b>A·ΔL = −Δy</b>-г шийдэж бүх вантыг нэг дор тохируулна. Зөвшөөрөх хазайлт ±20 мм, хүч ±5 %.</p>
<p><b>Тросны сорил</b> (EN ISO 15630-3, EN 10138-3 Y1860S7 Ø15.7): F<sub>m</sub> ≥ 279 кН, F<sub>p0.1</sub> ≥ 246 кН, A<sub>gt</sub> ≥ 3.5 %, E ≈ 195 ГПа (0.2–0.7F<sub>m</sub> мужид). σ–ε загвар — Менегото–Пинто.</p>`,
    safety: "Вант дээр мэдрэгч бэхлэхэд өндрийн ажлын бүс, автокран/өргөгч ашиглаж, хөдөлгөөнийг хязгаарлана. Домкратаар анкерын хүч тохируулахад домкратын ар талд хүн зогсохыг хориглоно (трос тасрах, шаантаг шидэгдэх аюул); хүчийг аажмаар, манометрээр хянаж өгнө. Суналтын сорилд хамгаалалтын хаалтыг заавал хааж, тасрах үед утас үсэрнэ — машины урд зогсохгүй.",
    steps: ["Вантыг сонгож акселерометрээр хэмжиж, спектрээс f_n-ийг ол", "T = 4mL²(f_n/n)²-ээр хүчийг тооцож, (f_n/n)²–n² регресс, унжилтын засварыг хий", "«Тэгшлэх» даалгаварт нэг вантын анкерыг тохируулж тавцангийн хэвгийн өөрчлөлтийг ажигла", "Нөлөөллийн матрицаар бүх вантын тохируулгыг тооцож хэрэгжүүл (±20 мм)", "Тросны суналтын сорил: E, F_p0.1, F_m, A_gt-г EN 10138-3-тай харьцуул", "Үр дүнг бүртгэж дүгнэлт гарга"],
    params: [
      { k: "task", n: "Даалгавар", opts: [["vib", "1. Вантын хүч — чичиргээний арга"], ["lvl", "2. Тавцанг тэгшлэх — анкерын тохируулга"], ["ten", "3. Тросны суналтын сорил (1860 МПа)"]], v: "vib" },
      { k: "stay", n: "Вант", opts: [...ST.filter((q) => q.sd > 0), ...ST.filter((q) => q.sd < 0)].map((st) => [st.id, `${st.id} — ${st.sd > 0 ? "гол" : "арын"} алгал, x = ${st.xr} м, L = ${nf(st.l, 1)} м`]), v: "M5" },
      { k: "dl", n: "Сонгосон вантын анкерын тохируулга ΔL (+ татах)", u: "мм", min: -120, max: 120, step: 1, v: 0 },
      { k: "dir", n: "Акселерометрийн чиглэл", opts: [["in", "Вантын хавтгай дотор (босоо)"], ["out", "Хавтгайгаас гадуур (хэвтээ)"]], v: "in" },
      { k: "rate", n: "Сорилын ачааллын хурд (уян мужид)", u: "МПа/с", min: 10, max: 60, step: 5, v: 30 },
    ],
    actions: [{ k: "meas", n: "Акселерометрээр хэмжих", icon: "zap", pri: true }, { k: "calc", n: "Нөлөөллийн матрицаар тооцох", icon: "search" }, { k: "apply", n: "Тохируулгыг хэрэгжүүлэх", icon: "check" }, { k: "test", n: "Суналтын сорил эхлүүлэх", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "plus" }],
    chart: { x: "Давтамж f, Гц", y: "Хурдатгалын спектр |A|, м/с²", type: "line", logy: true, series: [{ n: "спектр", c: "#7c3aed" }] },
    cols: ["Даалгавар", "Вант / сорьц", "Хэмжсэн 1", "Хэмжсэн 2", "Хэмжсэн 3", "Лавлах", "Дүгнэлт"],
    view: { pos: VIEWS.vib[0], target: VIEWS.vib[1] },
    reset() { for (const st of ST) st.dl = 0; meas = null; ten = null; calcD = null; vibT = 0; X.clearRows(); X.result(null); state(); task = ""; sel = null; selStay(); setTask(true); strand.visible = true; strand.scale.y = 1; bLo.visible = bUp.visible = flash.visible = false; xh.position.y = Y0 + LF + 1.7; exB.position.y = Y0 + 5.4; exR.scale.y = 5;
      setL(lbT, "Вант гүүр 140 + 84 м · 1:167"); lbT.pos[0] = xp; lbT.pos[1] = YD + HP * s + 0.9; setL(lbU, "Суналтын машин 1000 кН — сорил эхлүүлнэ үү"); logger.scr.set(["ЛОГГЕР 50 Гц", "хэмжихэд бэлэн"]); },
    onParam(k) {
      if (k === "task") { setTask(); if (task === "lvl") X.step(2); return; }
      if (k === "stay") { selStay(); if (task === "vib" && meas) { X.plotSet(0, []); } return; }
      if (k === "dl") { if (!sel) return; sel.dl = (+p.dl) / 1000; state(); placeStays(); colorStays(); if (task !== "lvl") { X.setParam("task", "lvl"); setTask(); } else chartLvl(); X.step(2); return; }
      if (k === "dir") { if (meas) X.note("Чиглэл өөрчлөгдсөн — дахин хэмжинэ үү"); }
    },
    onAction(k) {
      const need = { meas: "vib", calc: "lvl", apply: "lvl", test: "ten" }[k]; if (need && task !== need) { X.setParam("task", need); setTask(); }
      if (k === "meas") { meas = measure(); vibT = 0.01; showMeas(); X.step(0); X.step(1); const r = meas, e1 = (r.T1 / r.Ttrue - 1) * 100, er = (r.Treg / r.Ttrue - 1) * 100;
        X.result(`${r.st.id}: L = ${nf(r.L, 1)} м, m = ${nf(r.m, 1)} кг/м (${r.st.n} трос), олдсон оргил ${r.pk.length}: ${r.pk.map(([n, f]) => `f${n} = ${nf(f, 3)}`).join(", ")} Гц. Нэг оргилоор T(f₁) = ${nf(r.T1, 0)} кН (${nfs(e1, 1)} %), регрессээр (n ≥ ${p.dir === "in" ? 2 : 1}) <b>T = ${nf(r.Treg, 0)} кН</b> (${nfs(er, 1)} %); анкерын динамометрээр T = ${nf(r.Ttrue, 0)} кН. λ² = ${nf(r.lam2, 4)} → 1-р хэлбэрийн давтамжийн өсөлт ${nf((r.bet - 1) * 100, 2)} % (${p.dir === "in" ? "хавтгай дотор нөлөөлнө" : "хавтгайгаас гадуур нөлөөгүй"}); ξ = ${nf(r.xi, 4)}, EI<sub>регр</sub> ≈ ${isFinite(r.EIr) ? nf(r.EIr / 1000, 1) + " кН·м²" : "—"} (бодит ${nf(r.EI / 1000, 1)}${r.xi < 0.003 ? " — ξ ≪ 1 тул урт вантад EI-г давтамжаар найдвартай олох боломжгүй, засвар нь өчүүхэн" : ""}).`); return; }
      if (k === "calc") { const d = influence(); if (!d) { X.note("Матриц сингуляр", true); return; } calcD = d; ST.forEach((st, i) => X.row(["Тэгшлэх", st.id, `ΔL = ${nfs(d[i], 1)} мм`, `Δy = ${nfs(st.dy, 1)} мм`, `ΔT = ${nfs(st.dT * 100, 1)} %`, `T₀ = ${nf(st.TD / 2, 0)} кН`, "тооцоо"])); X.step(3);
        X.result(`Нөлөөллийн матриц (12 × 12, нэгж ΔL = 1 мм тус бүрийн FEM шийд) → A·ΔL = −Δy. Шаардлагатай тохируулга: ${ST.map((st, i) => `${st.id} ${nfs(d[i], 0)}`).join(", ")} мм. «Тохируулгыг хэрэгжүүлэх» дарна уу.`); return; }
      if (k === "apply") { const d = calcD || influence(); if (!d) return; ST.forEach((st, i) => { st.dl += d[i] / 1000; }); calcD = null; state(); placeStays(); colorStays(); chartLvl(); X.setParam("dl", Math.round(sel.dl * 1000)); X.step(3);
        const dm = devMax(), fm = fMax() * 100; X.result(`Тохируулсны дараа: тавцангийн хамгийн их хазайлт <b>${nf(dm, 1)} мм</b> ${dm <= 20 ? "≤ 20 ✓" : "> 20 ✗"}, вантын хүчний хамгийн их хазайлт <b>${nf(fm, 1)} %</b> ${fm <= 5 ? "≤ 5 ✓" : "> 5 ✗"}. Анкеруудад тэг шилжилтийн нөхцөл биелж, хүч төслийн утгадаа очив.`); return; }
      if (k === "test") { testStart(); return; }
      if (k === "rec") {
        if (task === "vib") { if (!meas) { X.note("Эхлээд хэмжилт хийнэ үү", true); return; } const r = meas; X.row(["Чичиргээ", `${r.st.id} (L ${nf(r.L, 0)} м)`, `f₁ = ${nf(r.f1, 3)} Гц`, `T(f₁) = ${nf(r.T1, 0)} кН`, `T_регр = ${nf(r.Treg, 0)} кН`, `T_жинх = ${nf(r.Ttrue, 0)} кН`, `алдаа ${nfs((r.Treg / r.Ttrue - 1) * 100, 1)} %`]); }
        else if (task === "lvl") { const dm = devMax(), fm = fMax() * 100; X.row(["Тэгшлэх", sel.id, `ΔL = ${nfs(sel.dl * 1000, 0)} мм`, `max|Δy| = ${nf(dm, 1)} мм`, `max|ΔT| = ${nf(fm, 1)} %`, "±20 мм / ±5 %", dm <= 20 && fm <= 5 ? "✓" : "✗"]); }
        else if (ten && ten.res) { const r = ten.res; X.row(["Суналт", `Сорьц ${nTest}`, `E = ${nf(r.E, 1)} ГПа`, `F_p0.1 = ${nf(r.Fp, 1)} кН`, `F_m = ${nf(r.Fm, 1)} кН`, `A_gt = ${nf(r.Agt, 2)} %`, "давтан бүртгэл"]); }
        else { X.note("Сорил дуусаагүй байна", true); return; }
        X.step(5); }
    },
    tick(dt, t) {
      if (dirty) { state(); placeStays(); colorStays(); }
      if (vibT > 0) { vibT += dt; if (vibT > 14) vibT = 0; }
      vibStay(t);
      testTick(dt); logT += dt; if (logT > 0.4 && task === "ten" && ten && !ten.drawn) { logT = 0; screenUTM(); if (ten.br) ten.drawn = true; }
      if (sel && task !== "ten") { const a = anc(sel, 1), b = top(sel, 1); lbS.pos[0] = (a[0] + b[0]) / 2; lbS.pos[1] = (a[1] + b[1]) / 2 + 0.15; lbS.pos[2] = a[2];
        setL(lbS, task === "vib" ? `${sel.id}: T = ${nf(sel.T / 2, 0)} кН · L = ${nf(sel.l, 1)} м${meas && meas.st === sel ? ` · f₁ = ${nf(meas.f1, 3)} Гц` : ""}` : `${sel.id}: ΔL = ${nfs(sel.dl * 1000, 0)} мм · ΔT = ${nfs(sel.dT * 100, 1)} % · max|Δy| = ${nf(devMax(), 0)} мм (×${KXC})`); }
    },
    read() {
      if (!sel) return [];
      if (task === "ten") { const r = ten?.res; return [["Дээж", "Y1860S7 Ø15.7"], ["Төлөв", !ten ? "бэлэн" : ten.br ? "тасарсан" : "ачаалж байна"], ["F", ten ? nf(mpS(ten.e, ten.E, ten.fpy) * 0.15, 1) : "—", "кН"], ["σ = F/A_p", ten ? nf(mpS(ten.e, ten.E, ten.fpy), 0) : "—", "МПа"], ["ε", ten ? nf(ten.e * 100, 3) : "—", "%"],
        ["E", r ? nf(r.E, 1) : "—", "ГПа"], ["F_p0.1 (≥ 246)", r ? nf(r.Fp, 1) : "—", "кН"], ["F_m (≥ 279)", r ? nf(r.Fm, 1) : "—", "кН"], ["A_gt (≥ 3.5)", r ? nf(r.Agt, 2) : "—", "%"]]; }
      const base = [["Вант / L", `${sel.id} · ${nf(sel.l, 1)} м`], ["α (хэвтээнээс)", nf(Math.asin(sel.sa) * 180 / Math.PI, 1), "°"], ["Трос / m", `${sel.n} ш · ${nf(sel.m, 1)}`, "кг/м"], ["T төсөл (1 кабель)", nf(sel.TD / 2, 0), "кН"], ["T одоо (1 кабель)", nf(sel.T / 2, 0), "кН"], ["ΔT", nfs(sel.dT * 100, 1), "%"]];
      if (task === "vib") return base.concat([["f₁ онол (√(T/m)/2L)", nf(1 / (2 * sel.l) * Math.sqrt(sel.T / 2 * 1000 / sel.m), 3), "Гц"], ["Хэмжсэн f₁", meas && meas.st === sel ? nf(meas.f1, 3) : "—", "Гц"], ["T регрессээр", meas && meas.st === sel ? nf(meas.Treg, 0) : "—", "кН"], ["λ² (Ирвайн)", meas && meas.st === sel ? nf(meas.lam2, 4) : "—"]]);
      return base.concat([["ΔL (энэ вант)", nfs(sel.dl * 1000, 0), "мм"], ["max |Δy| тавцан", nf(devMax(), 1), "мм"], ["max |ΔT| вант", nf(fMax() * 100, 1), "%"], ["±20 мм / ±5 %", devMax() <= 20 && fMax() <= 0.05 ? "хангасан ✓" : "хангаагүй ✗"]]);
    },
    busy: () => !!(ten && !ten.br) || vibT > 0,
    snap: () => ({ dl: ST.map((st) => Math.round(st.dl * 1e4) / 1e4) }),
    load(sn) { if (!sn || !Array.isArray(sn.dl)) return; sn.dl.forEach((v, i) => { if (ST[i]) ST[i].dl = +v || 0; }); state(); placeStays(); colorStays(); if (task === "lvl") chartLvl(); },
    dispose() { roadM.map?.dispose?.(); roadM.dispose(); GB.dispose(); GC.dispose(); },
  };
  return I;
};

/* ======================= бүртгэл ======================= */
const MODES = { type: TYPE, load: LOAD, dyn: DYN, cable: CABLE };
SG.sim("bridge", (X, mode) => (MODES[mode] || TYPE)(X));
})();
