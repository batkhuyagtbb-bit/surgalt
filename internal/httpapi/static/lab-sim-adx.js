/* surgalt.mn — сансар судлалын хөдөлгүүр «adx»: «Одон орны тооцоолол ба өгөгдөл» салбарын 2-р хэсэг (astrodata-9 … astrodata-15). Kit: lab-sim-spk.js (SGSpace).
   ӨГӨГДӨЛ ӨӨРӨӨ 3D ОРЧИН: сурагч каталог, кадр, шинжийн огторгуй дотуур нисэж, жинхэнэ алгоритмыг хөтөч дээрээ ажиллуулна (гадны ML сан байхгүй).
     m01 — оддын хөдөлгөөн (Hipparcos-ийн 8870 од, ±100 мянган жил, хувийн хөдөлгөөн + цацраг хурд → огторгуйн хурд, Нарны апекс)
     m02 — спектрийн боловсруулалт (түүхий 2D кадр → bias/dark/flat → тэнгэр → ялгалт → долгионы урт → нормчлол; шугамын λ, W)
     m03 — зургийн боловсруулалт (NASA-гийн зураг → шуугиантай кадрууд → давхарлалт, шалгалт тохируулга, задлалт; SNR ∝ √N)
     m04 — галактикийн өгөгдөл (SDSS-ийн 3.2°-ийн зүсэлт: өнгө–гэрэлтэлт, хоёр цэгийн корреляц ξ(r), бөөгнөрлийн σᵥ ба масс)
     m05 — AI-аар од ангилах (kNN / мэдрэлийн сүлжээг шууд сургана; шинжийн огторгуй, шийдвэрийн гадаргуу, андуурлын матриц)
     m06 — ML-ээр экзопланет илрүүлэх (Kepler-ийн KOI хүснэгт: BLS үе хайлт, ангилагч, босго → нарийвчлал/бүрэн илрүүлэлт)
     m07 — Big Data (LOD хавтан, октамодын индекс ба конусан хайлтын хугацаа, DBSCAN-аар бөөгнөрөл, MapReduce HR нягтын зураг)
   Бодит өгөгдөл: space/adx_hip.bin (Hipparcos + Pulkovo v_r), adx_sdss.bin (SDSS DR10, Tempel+ 2014), adx_koi.bin (NASA Exoplanet Archive) — эх сурвалж CREDITS.md-д.
   Файл ачаалагдахгүй бол ALG.mock…() ЗАГВАР өгөгдөл рүү шилжиж, картад «ЗАГВАР өгөгдөл» гэж бичнэ. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
/*ALGO-BEGIN — цэвэр тооцооллын хэсэг (DOM/3D-гүй): өгөгдөл задлах, машин сургалт, BLS, октамод, DBSCAN, хос тоолол, спектр/зургийн боловсруулалт */
const ALG = (() => {
  const TAU = 6.283185307179586, D2R = Math.PI / 180, CKM = 299792.458, K474 = 4.74047;
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gss(r) { let u = 0; while (u < 1e-12) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }
  const clampN = (v, a, b) => (v < a ? a : v > b ? b : v);
  function median(arr, n = arr.length) { const a = Float64Array.from(arr.subarray ? arr.subarray(0, n) : arr.slice(0, n)).sort(); return n ? (n & 1 ? a[n >> 1] : 0.5 * (a[n / 2 - 1] + a[n / 2])) : 0; }
  // хамгийн бага квадратын олон гишүүнт: ys ≈ Σ c[k]·xs^k
  function polyfit(xs, ys, deg, n = xs.length) {
    const m = deg + 1, A = new Float64Array(m * (m + 1)), pw = new Float64Array(2 * m);
    for (let i = 0; i < n; i++) { let p = 1; for (let k = 0; k < 2 * m - 1; k++) { pw[k] += p; p *= xs[i]; } p = 1; for (let k = 0; k < m; k++) { A[k * (m + 1) + m] += p * ys[i]; p *= xs[i]; } }
    for (let r = 0; r < m; r++) for (let c = 0; c < m; c++) A[r * (m + 1) + c] = pw[r + c];
    for (let c = 0; c < m; c++) { let pv = c; for (let r = c + 1; r < m; r++) if (Math.abs(A[r * (m + 1) + c]) > Math.abs(A[pv * (m + 1) + c])) pv = r;
      if (Math.abs(A[pv * (m + 1) + c]) < 1e-300) return null;
      if (pv !== c) for (let k = 0; k <= m; k++) { const t = A[c * (m + 1) + k]; A[c * (m + 1) + k] = A[pv * (m + 1) + k]; A[pv * (m + 1) + k] = t; }
      for (let r = 0; r < m; r++) if (r !== c) { const f = A[r * (m + 1) + c] / A[c * (m + 1) + c]; if (f) for (let k = c; k <= m; k++) A[r * (m + 1) + k] -= f * A[c * (m + 1) + k]; } }
    const co = new Float64Array(m); for (let r = 0; r < m; r++) co[r] = A[r * (m + 1) + m] / A[r * (m + 1) + r]; return co;
  }
  const polyval = (c, x) => { let s = 0; for (let k = c.length - 1; k >= 0; k--) s = s * x + c[k]; return s; };

  /* ---------- Hipparcos-ийн тод одод (space/adx_hip.bin): 4 байт N · N×9 float32 [RA°, Dec°, π mas, σπ, μα* mas/жил, μδ, v_r км/с (NaN = байхгүй), V, B−V] · N×u32 HIP · N×2 u8 [спектр анги·10+дэд анги, гэрэлтэлтийн анги 1…5] */
  function hipDerive(H) {
    const n = H.n; H.d = new Float32Array(n); H.good = new Uint8Array(n); H.X = new Float32Array(n * 3); H.Vel = new Float32Array(n * 3); H.Mv = new Float32Array(n); H.mu = new Float32Array(n);
    for (let i = 0; i < n; i++) { const plx = H.plx[i], ok = plx > 1, d = ok ? 1000 / plx : 1000, ra = H.ra[i], de = H.de[i], ca = Math.cos(ra), sa = Math.sin(ra), cd = Math.cos(de), sd = Math.sin(de);
      H.d[i] = d; H.good[i] = ok && plx / H.epl[i] > 5 ? 1 : 0; H.X[i * 3] = d * cd * ca; H.X[i * 3 + 1] = d * cd * sa; H.X[i * 3 + 2] = d * sd;
      const pa = H.pmra[i] / 1000, pd = H.pmde[i] / 1000, va = K474 * pa * d, vd = K474 * pd * d, rv = Number.isFinite(H.rv[i]) ? H.rv[i] : 0; H.mu[i] = Math.hypot(pa, pd);
      H.Vel[i * 3] = rv * cd * ca - va * sa - vd * sd * ca; H.Vel[i * 3 + 1] = rv * cd * sa + va * ca - vd * sd * sa; H.Vel[i * 3 + 2] = rv * sd + vd * cd;
      H.Mv[i] = plx > 0 ? H.V[i] + 5 * Math.log10(plx / 100) : NaN; }
    return H;
  }
  function parseHip(buf) {
    const n = new Uint32Array(buf, 0, 1)[0]; if (!(n > 100) || buf.byteLength < 4 + n * 42) throw new Error("adx_hip");
    const f = new Float32Array(buf, 4, n * 9), by = new Uint8Array(buf, 4 + n * 40, n * 2);
    const H = { n, mock: false, ra: new Float64Array(n), de: new Float64Array(n), plx: new Float32Array(n), epl: new Float32Array(n), pmra: new Float32Array(n), pmde: new Float32Array(n), rv: new Float32Array(n), V: new Float32Array(n), bv: new Float32Array(n), hip: new Uint32Array(buf.slice(4 + n * 36, 4 + n * 40)), cls: new Uint8Array(n), lum: new Uint8Array(n) };
    for (let i = 0; i < n; i++) { const o = i * 9; H.ra[i] = f[o] * D2R; H.de[i] = f[o + 1] * D2R; H.plx[i] = f[o + 2]; H.epl[i] = f[o + 3] || 1; H.pmra[i] = f[o + 4]; H.pmde[i] = f[o + 5]; H.rv[i] = f[o + 6]; H.V[i] = f[o + 7]; H.bv[i] = Number.isFinite(f[o + 8]) ? f[o + 8] : 0.6; H.cls[i] = by[i * 2]; H.lum[i] = by[i * 2 + 1]; }
    return hipDerive(H);
  }
  // Файл ачаалагдаагүй үеийн ЗАГВАР каталог (санамсаргүй одод; лабын бичвэрт «загвар өгөгдөл» гэж тэмдэглэнэ)
  function mockHip(n = 3000, seed = 5) {
    const r = rng(seed), H = { n, mock: true, ra: new Float64Array(n), de: new Float64Array(n), plx: new Float32Array(n), epl: new Float32Array(n), pmra: new Float32Array(n), pmde: new Float32Array(n), rv: new Float32Array(n), V: new Float32Array(n), bv: new Float32Array(n), hip: new Uint32Array(n), cls: new Uint8Array(n), lum: new Uint8Array(n) };
    for (let i = 0; i < n; i++) { const d = 8 + 400 * Math.cbrt(r()), ra = TAU * r(), de = Math.asin(2 * r() - 1), giant = r() < 0.4, sg = r() < 0.03, bv = giant ? 0.85 + 0.35 * r() + 0.1 * gss(r) : -0.1 + 1.2 * r() * r() + 0.5 * r();
      const Mv = sg ? -5 + gss(r) : giant ? 0.8 + 0.7 * gss(r) : 1.0 + 5.6 * bv + 0.5 * gss(r), cl = clampN(Math.round(13 + bv * 32), 2, 68);
      H.ra[i] = ra; H.de[i] = de; H.plx[i] = 1000 / d; H.epl[i] = 0.8; H.V[i] = Mv + 5 * Math.log10(d / 10); H.bv[i] = bv; H.cls[i] = cl; H.lum[i] = sg ? 1 : giant ? 3 : r() < 0.2 ? 4 : 5; H.hip[i] = 900000 + i;
      H.pmra[i] = 25 * gss(r) / (K474 * d) * 1000; H.pmde[i] = 20 * gss(r) / (K474 * d) * 1000; H.rv[i] = 22 * gss(r); }
    return hipDerive(H);
  }
  // экваторын → галактикийн (U: төв рүү, V: эргэлтийн дагуу, W: хойд туйл руу) эргүүлэх матриц (ESA 1997, The Hipparcos Catalogue, Vol. 1, eq. 1.5.11)
  const GAL = [-0.0548755604, -0.8734370902, -0.4838350155, 0.4941094279, -0.44482963, 0.7469822445, -0.867666149, -0.1980763734, 0.4559837762];
  const eq2gal = (x, y, z) => [GAL[0] * x + GAL[1] * y + GAL[2] * z, GAL[3] * x + GAL[4] * y + GAL[5] * z, GAL[6] * x + GAL[7] * y + GAL[8] * z];
  const gal2eq = (x, y, z) => [GAL[0] * x + GAL[3] * y + GAL[6] * z, GAL[1] * x + GAL[4] * y + GAL[7] * z, GAL[2] * x + GAL[5] * y + GAL[8] * z];
  // Нарны апекс: dmax пк доторх, v_r хэмжигдсэн оддын дундаж хурдыг эсрэгээр авна (|v| > vcut-ийг хасна)
  function apex(H, dmax = 100, vcut = 80) {
    let sx = 0, sy = 0, sz = 0, m = 0; for (let i = 0; i < H.n; i++) { if (!H.good[i] || H.d[i] > dmax || !Number.isFinite(H.rv[i])) continue; const x = H.Vel[i * 3], y = H.Vel[i * 3 + 1], z = H.Vel[i * 3 + 2]; if (Math.hypot(x, y, z) > vcut) continue; sx += x; sy += y; sz += z; m++; }
    if (!m) return null; const vx = -sx / m, vy = -sy / m, vz = -sz / m, v = Math.hypot(vx, vy, vz); return { n: m, v, vx, vy, vz, ra: (Math.atan2(vy, vx) + TAU) % TAU, de: Math.asin(vz / v), uvw: eq2gal(vx, vy, vz) };
  }

  /* ---------- SDSS-ийн галактикууд (space/adx_sdss.bin): 16 байт толгой [N u32, RA0 f32, Dec0 f32, Dec1 f32] · N×11 байт [RA u16, Dec u16, z u16 (·3e5), r u8, (g−r) u8, M_r u8, бүлгийн гишүүний тоо u8, морфологи u8] */
  function comoving(z, om = 0.3, h0 = 70) { const N = 24; let s = 0; for (let i = 0; i <= N; i++) { const zz = (z * i) / N, w = i === 0 || i === N ? 1 : i & 1 ? 4 : 2; s += w / Math.sqrt(om * (1 + zz) ** 3 + 1 - om); } return (CKM / h0) * (s * z) / (3 * N); }
  function galDerive(G) {
    const n = G.n, ra0 = 185 * D2R, de0 = 0.5 * (G.d0 + G.d1) * D2R, f = [Math.cos(de0) * Math.cos(ra0), Math.cos(de0) * Math.sin(ra0), Math.sin(de0)], e = [-Math.sin(ra0), Math.cos(ra0), 0], u = [f[1] * e[2] - f[2] * e[1], f[2] * e[0] - f[0] * e[2], f[0] * e[1] - f[1] * e[0]];
    G.dc = new Float32Array(n); G.P = new Float32Array(n * 3); G.frame = { f, e, u };
    for (let i = 0; i < n; i++) { const d = comoving(G.z[i]), ra = G.ra[i] * D2R, de = G.de[i] * D2R, x = Math.cos(de) * Math.cos(ra), y = Math.cos(de) * Math.sin(ra), z = Math.sin(de); G.dc[i] = d;
      G.P[i * 3] = -d * (x * e[0] + y * e[1] + z * e[2]); G.P[i * 3 + 1] = d * (x * u[0] + y * u[1] + z * u[2]); G.P[i * 3 + 2] = -d * (x * f[0] + y * f[1] + z * f[2]); }
    return G;
  }
  const galXYZ = (G, raDeg, deDeg, d) => { const ra = raDeg * D2R, de = deDeg * D2R, x = Math.cos(de) * Math.cos(ra), y = Math.cos(de) * Math.sin(ra), z = Math.sin(de), { f, e, u } = G.frame; return [-d * (x * e[0] + y * e[1] + z * e[2]), d * (x * u[0] + y * u[1] + z * u[2]), -d * (x * f[0] + y * f[1] + z * f[2])]; };
  function parseGal(buf) {
    const dv = new DataView(buf), n = dv.getUint32(0, true); if (!(n > 100) || buf.byteLength < 16 + n * 11) throw new Error("adx_sdss");
    const G = { n, mock: false, r0: dv.getFloat32(4, true), d0: dv.getFloat32(8, true), d1: dv.getFloat32(12, true), ra: new Float32Array(n), de: new Float32Array(n), z: new Float32Array(n), r: new Float32Array(n), col: new Float32Array(n), Mr: new Float32Array(n), ng: new Uint8Array(n), mo: new Uint8Array(n) };
    for (let i = 0; i < n; i++) { const o = 16 + i * 11; G.ra[i] = G.r0 + dv.getUint16(o, true) / 65535 * 140; G.de[i] = G.d0 + dv.getUint16(o + 2, true) / 65535 * (G.d1 - G.d0); G.z[i] = dv.getUint16(o + 4, true) / 3e5; G.r[i] = dv.getUint8(o + 6) / 30 + 10; G.col[i] = dv.getUint8(o + 7) / 150 - 0.2; G.Mr[i] = -(dv.getUint8(o + 8) / 20 + 12); G.ng[i] = dv.getUint8(o + 9); G.mo[i] = dv.getUint8(o + 10); }
    return galDerive(G);
  }
  // ЗАГВАР тойм: утаслаг (санамсаргүй зангилаануудын хооронд) + бөөгнөрөл + хээрийн галактик, r < 17.77 хязгаартай
  function mockGal(n = 9000, seed = 9) {
    const r = rng(seed), G = { n, mock: true, r0: 115, d0: 26.2, d1: 29.4, ra: new Float32Array(n), de: new Float32Array(n), z: new Float32Array(n), r: new Float32Array(n), col: new Float32Array(n), Mr: new Float32Array(n), ng: new Uint8Array(n), mo: new Uint8Array(n) };
    const nodes = []; for (let k = 0; k < 70; k++) nodes.push([115 + 140 * r(), 0.01 + 0.13 * Math.sqrt(r())]);
    let i = 0, guard = 0; while (i < n && guard++ < n * 400) { const t = r(); let ra, z, ng = 1; if (t < 0.55) { const a = nodes[(r() * 70) | 0], b = nodes[(r() * 70) | 0], s = r(); if (Math.abs(a[0] - b[0]) > 30 || Math.abs(a[1] - b[1]) > 0.03) continue; ra = a[0] + (b[0] - a[0]) * s + 0.8 * gss(r); z = a[1] + (b[1] - a[1]) * s + 0.0012 * gss(r); ng = 2 + ((r() * 6) | 0); }
      else if (t < 0.75) { const a = nodes[(r() * 22) | 0]; ra = a[0] + 0.5 * gss(r); z = a[1] + 0.0028 * gss(r); ng = 12 + ((r() * 60) | 0); } else { ra = 115 + 140 * r(); z = 0.005 + 0.14 * Math.sqrt(r()); }
      if (ra < 115 || ra > 255 || z < 0.004 || z > 0.2) continue; const red = r() < (ng > 10 ? 0.75 : ng > 1 ? 0.5 : 0.32), Mr = -17 - 5.5 * r() * r() - (red ? 0.6 : 0), mag = Mr + 5 * Math.log10(comoving(z) * (1 + z) * 1e5); if (mag > 17.77) continue;
      G.ra[i] = ra; G.de[i] = 26.2 + 3.2 * r(); G.z[i] = z; G.r[i] = mag; G.Mr[i] = Mr; G.col[i] = red ? 0.78 - 0.02 * (Mr + 21) + 0.035 * gss(r) : 0.45 - 0.05 * (Mr + 20) + 0.09 * gss(r); G.ng[i] = ng; G.mo[i] = red ? 2 : 1; i++; }
    G.n = i; return galDerive(G);
  }
  // хос тоолол: A (na цэг)–B (nb цэг), r0…r1 хооронд логарифм nbins завсар; auto = A-г өөртэй нь (i<j)
  function pairHist(A, na, Bp, nb, auto, r0, r1, nbins) {
    const lo = [1e30, 1e30, 1e30], hi = [-1e30, -1e30, -1e30];
    for (const [P, n] of [[A, na], [Bp, nb]]) for (let i = 0; i < n * 3; i++) { const k = i % 3, v = P[i]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
    const cs = r1, nx = Math.max(1, Math.ceil((hi[0] - lo[0]) / cs + 1e-6)), ny = Math.max(1, Math.ceil((hi[1] - lo[1]) / cs + 1e-6)), nz = Math.max(1, Math.ceil((hi[2] - lo[2]) / cs + 1e-6)), nc = nx * ny * nz;
    const cellOf = (P, i) => Math.min(nx - 1, ((P[i * 3] - lo[0]) / cs) | 0) + nx * (Math.min(ny - 1, ((P[i * 3 + 1] - lo[1]) / cs) | 0) + ny * Math.min(nz - 1, ((P[i * 3 + 2] - lo[2]) / cs) | 0));
    const start = new Uint32Array(nc + 1), cb = new Uint32Array(nb); for (let i = 0; i < nb; i++) { cb[i] = cellOf(Bp, i); start[cb[i] + 1]++; } for (let c = 0; c < nc; c++) start[c + 1] += start[c];
    const fill = start.slice(0, nc), list = new Uint32Array(nb); for (let i = 0; i < nb; i++) list[fill[cb[i]]++] = i;
    const H = new Float64Array(nbins), r02 = r0 * r0, r12 = r1 * r1, inv = nbins / (2 * Math.log(r1 / r0)), off = Math.log(r02);
    for (let i = 0; i < na; i++) { const x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2], cx = Math.min(nx - 1, ((x - lo[0]) / cs) | 0), cy = Math.min(ny - 1, ((y - lo[1]) / cs) | 0), cz = Math.min(nz - 1, ((z - lo[2]) / cs) | 0);
      for (let dz = -1; dz <= 1; dz++) { const zz = cz + dz; if (zz < 0 || zz >= nz) continue; for (let dy = -1; dy <= 1; dy++) { const yy = cy + dy; if (yy < 0 || yy >= ny) continue; for (let dx = -1; dx <= 1; dx++) { const xx = cx + dx; if (xx < 0 || xx >= nx) continue; const c = xx + nx * (yy + ny * zz);
        for (let q = start[c]; q < start[c + 1]; q++) { const j = list[q]; if (auto && j <= i) continue; const ex = Bp[j * 3] - x, ey = Bp[j * 3 + 1] - y, ez = Bp[j * 3 + 2] - z, d2 = ex * ex + ey * ey + ez * ez; if (d2 >= r12 || d2 < r02) continue; H[Math.min(nbins - 1, ((Math.log(d2) - off) * inv) | 0)]++; } } } } }
    return H;
  }
  // Лэнди–Салайн үнэлгээ ξ = (DD − 2DR + RR)/RR (Landy & Szalay 1993, ApJ 412, 64); санамсаргүй каталог R нь ижил талбай, ижил N(z)-тэй
  function xiLS(D, nd, R, nr, r0, r1, nbins) {
    const DD = pairHist(D, nd, D, nd, true, r0, r1, nbins), DR = pairHist(D, nd, R, nr, false, r0, r1, nbins), RR = pairHist(R, nr, R, nr, true, r0, r1, nbins), out = [];
    for (let b = 0; b < nbins; b++) { const rc = r0 * Math.pow(r1 / r0, (b + 0.5) / nbins), dd = DD[b] / (nd * (nd - 1) / 2), dr = DR[b] / (nd * nr), rr = RR[b] / (nr * (nr - 1) / 2); out.push({ r: rc, xi: rr > 0 ? (dd - 2 * dr + rr) / rr : NaN, dd: DD[b], rr: RR[b] }); }
    return out;
  }
  function powerFit(pts) { const xs = [], ys = []; for (const p of pts) if (p.xi > 0 && Number.isFinite(p.xi)) { xs.push(Math.log10(p.r)); ys.push(Math.log10(p.xi)); } if (xs.length < 3) return null; const c = polyfit(xs, ys, 1); if (!c || c[1] >= 0) return null; return { gamma: -c[1], r0: Math.pow(10, c[0] / -c[1]), c }; }

  /* ---------- Kepler-ийн KOI хүснэгт (space/adx_koi.bin): 4 байт N · N×30 байт [KOI·100 u32, lg P, lg T, lg δ (i16·1000), b u16·1000, lg(Rp/R*), lg SNR, lg Rp (i16), T_eff u16, центроидын зөрүү i16·100 ″, сондгой–тэгш p u16, ангилал u8 (0 хуурамч, 1 батлагдсан, 2 нэр дэвшигч), шалтгааны туг u8, Kepler дугаар u16, үсэг u8] */
  function koiDerive(K) { const n = K.n; K.F = new Float32Array(n * 8);   // шинжүүд: lgP, lgδ, lgT, b, lg(Rp/R*), lgSNR, центроид, сондгой–тэгш
    for (let i = 0; i < n; i++) { const o = i * 8; K.F[o] = K.lp[i]; K.F[o + 1] = K.ld[i]; K.F[o + 2] = K.lt[i]; K.F[o + 3] = Math.min(K.b[i], 2); K.F[o + 4] = K.lr[i]; K.F[o + 5] = K.ls[i]; K.F[o + 6] = Number.isFinite(K.dic[i]) ? Math.log10(0.05 + Math.abs(K.dic[i])) : Math.log10(0.35); K.F[o + 7] = Number.isFinite(K.oe[i]) ? K.oe[i] : 0.5; }
    return K; }
  function parseKoi(buf) {
    const dv = new DataView(buf), n = dv.getUint32(0, true); if (!(n > 100) || buf.byteLength < 4 + n * 30) throw new Error("adx_koi");
    const K = { n, mock: false, id: new Uint32Array(n), lp: new Float32Array(n), lt: new Float32Array(n), ld: new Float32Array(n), b: new Float32Array(n), lr: new Float32Array(n), ls: new Float32Array(n), lrp: new Float32Array(n), teff: new Uint16Array(n), dic: new Float32Array(n), oe: new Float32Array(n), lab: new Uint8Array(n), fl: new Uint8Array(n), kn: new Uint16Array(n), kl: new Uint8Array(n) };
    for (let i = 0; i < n; i++) { const p = 4 + i * 30; K.id[i] = dv.getUint32(p, true); K.lp[i] = dv.getInt16(p + 4, true) / 1000; K.lt[i] = dv.getInt16(p + 6, true) / 1000; K.ld[i] = dv.getInt16(p + 8, true) / 1000; K.b[i] = dv.getUint16(p + 10, true) / 1000; K.lr[i] = dv.getInt16(p + 12, true) / 1000; K.ls[i] = dv.getInt16(p + 14, true) / 1000;
      const rp = dv.getInt16(p + 16, true), dc = dv.getInt16(p + 20, true), oe = dv.getUint16(p + 22, true); K.lrp[i] = rp === -32768 ? NaN : rp / 1000; K.teff[i] = dv.getUint16(p + 18, true); K.dic[i] = dc === -32768 ? NaN : dc / 100; K.oe[i] = oe === 65535 ? NaN : oe / 65534; K.lab[i] = dv.getUint8(p + 24); K.fl[i] = dv.getUint8(p + 25); K.kn[i] = dv.getUint16(p + 26, true); K.kl[i] = dv.getUint8(p + 28); }
    return koiDerive(K);
  }
  function mockKoi(n = 3000, seed = 4) {   // ЗАГВАР: гариг (жижиг, U хэлбэр) ба хиртэлтэт хос (гүн, V хэлбэр, центроид шилжинэ)
    const r = rng(seed), K = { n, mock: true, id: new Uint32Array(n), lp: new Float32Array(n), lt: new Float32Array(n), ld: new Float32Array(n), b: new Float32Array(n), lr: new Float32Array(n), ls: new Float32Array(n), lrp: new Float32Array(n), teff: new Uint16Array(n), dic: new Float32Array(n), oe: new Float32Array(n), lab: new Uint8Array(n), fl: new Uint8Array(n), kn: new Uint16Array(n), kl: new Uint8Array(n) };
    for (let i = 0; i < n; i++) { const t = r(), pl = t < 0.36, cand = t > 0.82, P = Math.pow(10, -0.2 + 2.6 * r()), ror = pl || (cand && r() < 0.6) ? Math.pow(10, -2.1 + 0.9 * r()) : Math.pow(10, -1.3 + 1.2 * r()), b = pl ? 0.9 * r() : 1.3 * r(), aR = 4.2 * Math.pow(P, 2 / 3), dur = (P / Math.PI / aR) * Math.sqrt(Math.max(0.02, (1 + ror) ** 2 - b * b)) * 24 * (0.8 + 0.4 * r());
      K.id[i] = 900001 + i * 100; K.lp[i] = Math.log10(P); K.lt[i] = Math.log10(dur); K.ld[i] = Math.log10(ror * ror * 1e6 * (b > 1 ? 0.4 : 1)); K.b[i] = b; K.lr[i] = Math.log10(ror); K.ls[i] = 0.9 + 2.2 * r() + (pl ? 0 : 0.5); K.lrp[i] = Math.log10(ror * 109); K.teff[i] = 4500 + 2000 * r(); const ss = !pl && !cand && r() < 0.5, co = !pl && !cand && !ss;
      K.dic[i] = co ? 1.5 + 4 * r() : 0.4 * r(); K.oe[i] = ss ? 0.05 * r() : r(); K.lab[i] = cand ? 2 : pl ? 1 : 0; K.fl[i] = ss ? 2 : co ? 4 : 0; }
    return koiDerive(K);
  }
  const koiName = (K, i) => (K.kn[i] ? "Kepler-" + K.kn[i] + " " + String.fromCharCode(96 + K.kl[i]) : "KOI-" + (K.id[i] / 100).toFixed(2));

  /* ---------- машин сургалт */
  function splitIdx(n, fracTest, seed) { const r = rng(seed), a = new Uint32Array(n); for (let i = 0; i < n; i++) a[i] = i; for (let i = n - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } const nt = Math.round(n * fracTest); return { te: a.slice(0, nt), tr: a.slice(nt) }; }
  // F (мөр бүр dAll шинж)-ээс cols багана, idx мөрүүдийг сонгож стандартчилсан матриц гаргана (sc = сургалтын дундаж/хазайлт)
  function design(F, dAll, cols, idx, n, sc) {
    const d = cols.length, X = new Float32Array(n * d); if (!sc) { sc = { mu: new Float64Array(d), sd: new Float64Array(d) }; for (let j = 0; j < d; j++) { let s = 0, q = 0; for (let i = 0; i < n; i++) { const v = F[idx[i] * dAll + cols[j]]; s += v; q += v * v; } sc.mu[j] = s / n; sc.sd[j] = Math.sqrt(Math.max(1e-12, q / n - (s / n) ** 2)); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < d; j++) X[i * d + j] = (F[idx[i] * dAll + cols[j]] - sc.mu[j]) / sc.sd[j]; return { X, sc, d };
  }
  function knnMake(X, y, n, d, k, nc) {
    k = Math.max(1, Math.min(k, n)); const bd = new Float64Array(k), bl = new Int32Array(k), votes = new Float64Array(nc);
    return (q, o = 0) => { let m = 0;
      for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < d; j++) { const e = X[i * d + j] - q[o + j]; s += e * e; }
        if (m < k) { let p = m++; while (p > 0 && bd[p - 1] > s) { bd[p] = bd[p - 1]; bl[p] = bl[p - 1]; p--; } bd[p] = s; bl[p] = y[i]; }
        else if (s < bd[k - 1]) { let p = k - 1; while (p > 0 && bd[p - 1] > s) { bd[p] = bd[p - 1]; bl[p] = bl[p - 1]; p--; } bd[p] = s; bl[p] = y[i]; } }
      votes.fill(0); for (let p = 0; p < m; p++) votes[bl[p]] += 1 + 1e-6 / (1 + p); let b = 0; for (let c = 1; c < nc; c++) if (votes[c] > votes[b]) b = c; return b; };
  }
  // жижиг мэдрэлийн сүлжээ: d → h (tanh) → nc (softmax), Adam; epoch() нэг бүтэн тойрог сургаж дундаж алдагдлыг буцаана
  function mlpMake(d, h, nc, seed) {
    const r = rng(seed), P = [new Float32Array(h * d), new Float32Array(h), new Float32Array(nc * h), new Float32Array(nc)], M = P.map((p) => new Float32Array(p.length)), Vv = P.map((p) => new Float32Array(p.length)), G = P.map((p) => new Float32Array(p.length));
    for (let i = 0; i < h * d; i++) P[0][i] = gss(r) / Math.sqrt(d); for (let i = 0; i < nc * h; i++) P[2][i] = gss(r) / Math.sqrt(h);
    const hb = new Float32Array(h), ob = new Float32Array(nc), dh = new Float32Array(h); let step = 0, ord = null;
    function fwd(q, o) { const W1 = P[0], b1 = P[1], W2 = P[2], b2 = P[3]; for (let j = 0; j < h; j++) { let s = b1[j]; for (let i = 0; i < d; i++) s += W1[j * d + i] * q[o + i]; hb[j] = Math.tanh(s); }
      let mx = -1e30; for (let c = 0; c < nc; c++) { let s = b2[c]; for (let j = 0; j < h; j++) s += W2[c * h + j] * hb[j]; ob[c] = s; if (s > mx) mx = s; } let z = 0; for (let c = 0; c < nc; c++) { ob[c] = Math.exp(ob[c] - mx); z += ob[c]; } for (let c = 0; c < nc; c++) ob[c] /= z; }
    function epoch(X, y, n, bs = 32, lr = 0.02) {
      if (!ord || ord.length !== n) { ord = new Uint32Array(n); for (let i = 0; i < n; i++) ord[i] = i; } for (let i = n - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0, t = ord[i]; ord[i] = ord[j]; ord[j] = t; }
      let loss = 0; for (let s0 = 0; s0 < n; s0 += bs) { const m = Math.min(bs, n - s0); for (const g of G) g.fill(0);
        for (let q = 0; q < m; q++) { const i = ord[s0 + q], o = i * d; fwd(X, o); loss -= Math.log(Math.max(1e-12, ob[y[i]])); dh.fill(0);
          for (let c = 0; c < nc; c++) { const e = ob[c] - (c === y[i] ? 1 : 0); G[3][c] += e; for (let j = 0; j < h; j++) { G[2][c * h + j] += e * hb[j]; dh[j] += e * P[2][c * h + j]; } }
          for (let j = 0; j < h; j++) { const e = dh[j] * (1 - hb[j] * hb[j]); G[1][j] += e; for (let k = 0; k < d; k++) G[0][j * d + k] += e * X[o + k]; } }
        step++; const c1 = 1 - Math.pow(0.9, step), c2 = 1 - Math.pow(0.999, step);
        for (let a = 0; a < 4; a++) { const p = P[a], g = G[a], mm = M[a], vv = Vv[a]; for (let k = 0; k < p.length; k++) { const gk = g[k] / m; mm[k] = 0.9 * mm[k] + 0.1 * gk; vv[k] = 0.999 * vv[k] + 0.001 * gk * gk; p[k] -= lr * (mm[k] / c1) / (Math.sqrt(vv[k] / c2) + 1e-8); } } }
      return loss / n;
    }
    return { epoch, proba: (q, o = 0, c = 1) => { fwd(q, o); return ob[c]; }, predict: (q, o = 0) => { fwd(q, o); let b = 0; for (let c = 1; c < nc; c++) if (ob[c] > ob[b]) b = c; return b; }, nPar: h * d + h + nc * h + nc };
  }
  // логистик регресс (градиент бууралт, L2); y ∈ {0, 1}
  function lrTrain(X, y, n, d, o = {}) {
    const w = new Float64Array(d), g = new Float64Array(d), it = o.iters || 400, lr = o.lr || 0.6, l2 = o.l2 ?? 1e-3; let b = 0;
    for (let e = 0; e < it; e++) { g.fill(0); let gb = 0; for (let i = 0; i < n; i++) { let s = b; for (let j = 0; j < d; j++) s += w[j] * X[i * d + j]; const er = 1 / (1 + Math.exp(-s)) - y[i]; gb += er; for (let j = 0; j < d; j++) g[j] += er * X[i * d + j]; } for (let j = 0; j < d; j++) w[j] -= lr * (g[j] / n + l2 * w[j]); b -= lr * gb / n; }
    return { w, b, p: (q, o2 = 0) => { let s = b; for (let j = 0; j < d; j++) s += w[j] * q[o2 + j]; return 1 / (1 + Math.exp(-s)); } };
  }
  function confusion(pred, truth, n, nc) { const Cm = new Uint32Array(nc * nc); let ok = 0; for (let i = 0; i < n; i++) { Cm[truth[i] * nc + pred[i]]++; if (pred[i] === truth[i]) ok++; } return { M: Cm, acc: n ? ok / n : 0 }; }
  function prAt(p, y, n, thr) { let tp = 0, fp = 0, fn = 0, tn = 0; for (let i = 0; i < n; i++) { const pos = p[i] >= thr; if (pos) { if (y[i]) tp++; else fp++; } else if (y[i]) fn++; else tn++; } const prec = tp + fp ? tp / (tp + fp) : 1, rec = tp + fn ? tp / (tp + fn) : 0; return { tp, fp, fn, tn, prec, rec, f1: prec + rec ? 2 * prec * rec / (prec + rec) : 0 }; }

  /* ---------- дамжин өнгөрөлтийн гэрлийн муруй (ЗАГВАР: KOI-ийн параметрээр) ба BLS үе хайлт (Kovács, Zucker & Mazeh 2002, A&A 391, 369) */
  function transitLC(o, seed) {
    const r = rng(seed), span = Math.max(o.per * 4.3, 8), cad = Math.max(0.0204343, span / 2400), n = Math.floor(span / cad), t = new Float32Array(n), f = new Float32Array(n), T = o.durH / 24, dep = o.depth * 1e-6;
    const nin = Math.max(3, n * T / o.per), sig = clampN(dep * Math.sqrt(nin) / Math.max(o.snr, 3), 2e-5, 0.02), b = Math.min(o.imp, 1.2), tau = clampN(T * o.ror / Math.max(0.08, 1 - b * b), 0.04 * T, 0.5 * T), t0 = o.per * (0.15 + 0.7 * r());
    const a1 = 3e-4 * (0.5 + r()), p1 = 14 + 16 * r(), a2 = 0.5e-4 * (0.5 + r()), p2 = 6 + 6 * r(), ph1 = TAU * r(), ph2 = TAU * r();
    const dip = (dt, d, TT, tt) => { const x = Math.abs(dt); return x >= TT / 2 ? 0 : x <= TT / 2 - tt ? d : d * (TT / 2 - x) / tt; };
    for (let i = 0; i < n; i++) { const tt = i * cad; let ph = ((tt - t0) / o.per) % 1; if (ph < 0) ph += 1; if (ph > 0.5) ph -= 1; let v = 1 - dip(ph * o.per, dep, T, tau);
      if (o.sec) { let p2h = ph + 0.5; if (p2h > 0.5) p2h -= 1; v -= dip(p2h * o.per, o.sec * 1e-6, T, tau); }
      t[i] = tt; f[i] = v * (1 + a1 * Math.sin(TAU * tt / p1 + ph1) + a2 * Math.sin(TAU * tt / p2 + ph2)) + sig * gss(r); }
    return { t, f, n, t0, sig, span, cad };
  }
  // тренд арилгах: win хоногийн цонхны гүйдэг медианд хуваана (цэг бүрд биш, 6 цэг тутамд бодож шугаман интерполяц хийнэ)
  function detrend(t, f, n, win) {
    const hw = Math.max(4, Math.round(win / (t[1] - t[0]) / 2)), st = 6, m = Math.ceil(n / st) + 1, md = new Float32Array(m), buf = new Float32Array(2 * hw + 1), out = new Float32Array(n);
    for (let k = 0; k < m; k++) { const c = Math.min(n - 1, k * st), a = Math.max(0, c - hw), b = Math.min(n - 1, c + hw), len = b - a + 1; for (let i = 0; i < len; i++) buf[i] = f[a + i]; const s = buf.subarray(0, len).slice().sort(); md[k] = s[len >> 1]; }
    for (let i = 0; i < n; i++) { const x = i / st, k = Math.min(m - 2, x | 0), w = x - k; out[i] = f[i] / (md[k] * (1 - w) + md[k + 1] * w); } return out;
  }
  // BLS: давтамжийн алхам δf = 3·Δt·f/T (фазын гулсалт ≤ 3 цэг), фазын нүд ≈ нэг хэмжилтийн алхам; SR = s²/(c(n−c)) хамгийн их байх (үе, фаз, өргөн)-ийг олно
  function bls(t, f, n, pmin, pmax) {
    let mean = 0; for (let i = 0; i < n; i++) mean += f[i]; mean /= n; const cad = t[1] - t[0], span = t[n - 1] - t[0], NB = 1200, s = new Float64Array(NB), c = new Float64Array(NB), spec = [], pers = []; let best = { sr: -1 }, np = 0;
    for (let fr = 1 / pmax; fr <= 1 / pmin; fr += 3 * cad * fr / span) { const P = 1 / fr, nb = Math.max(50, Math.min(NB, Math.round(P / cad))); np++; for (let k = 0; k < nb; k++) { s[k] = 0; c[k] = 0; }
      for (let i = 0; i < n; i++) { const ph = t[i] * fr, b = ((ph - Math.floor(ph)) * nb) | 0; s[b] += f[i] - mean; c[b]++; }
      let top = 0; for (let w = 1; w <= nb * 0.08; w = Math.max(w + 1, Math.round(w * 1.3))) { let ss = 0, cc = 0; for (let k = 0; k < w; k++) { ss += s[k]; cc += c[k]; }
        for (let k0 = 0; k0 < nb; k0++) { if (ss < 0 && cc > 2 && cc < n - 2) { const sr = ss * ss / (cc * (n - cc)); if (sr > top) top = sr; if (sr > best.sr) best = { sr, per: P, k0, w, ss, cc, nb }; } const kn = (k0 + w) % nb; ss += s[kn] - s[k0]; cc += c[kn] - c[k0]; } }
      if (np % 4 === 0 || top * n > (spec.length ? spec[spec.length - 1] ** 2 : 0)) { if (np % 4 === 0) { spec.push(Math.sqrt(top * n)); pers.push(P); } else spec[spec.length - 1] = Math.sqrt(top * n); } }
    if (best.sr < 0) return null; const depth = -best.ss / best.cc - best.ss / (n - best.cc);
    return { per: best.per, depth, dur: best.w / best.nb * best.per, phase: ((best.k0 + best.w / 2) / best.nb) % 1, spec, pers, np };
  }
  // сондгой ба тэгш дугаартай дамжилтын гүнийг тус тусад нь хэмжинэ (хиртэлтэт хос од бол ялгаатай)
  function oddEven(t, f, n, per, phase, dur) { const s = [0, 0], c = [0, 0], q = [0, 0]; let so = 0, co = 0;
    for (let i = 0; i < n; i++) { const x = t[i] / per - phase, k = Math.round(x), dt = (x - k) * per; if (Math.abs(dt) < dur * 0.4) { const j = ((k % 2) + 2) % 2; s[j] += f[i]; q[j] += f[i] * f[i]; c[j]++; } else if (Math.abs(dt) > dur) { so += f[i]; co++; } }
    if (c[0] < 2 || c[1] < 2 || !co) return null; const base = so / co, d0 = base - s[0] / c[0], d1 = base - s[1] / c[1], v0 = Math.max(1e-12, q[0] / c[0] - (s[0] / c[0]) ** 2) / c[0], v1 = Math.max(1e-12, q[1] / c[1] - (s[1] / c[1]) ** 2) / c[1];
    return { even: d0, odd: d1, sig: Math.abs(d0 - d1) / Math.sqrt(v0 + v1), n0: c[0], n1: c[1] }; }

  /* ---------- орон зайн индекс (октамод) ба конусан хайлт */
  function octBuild(P, n, cap = 40) {
    const lo = [1e30, 1e30, 1e30], hi = [-1e30, -1e30, -1e30]; for (let i = 0; i < n * 3; i++) { const k = i % 3, v = P[i]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
    const half0 = 0.5 * Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) * 1.0001 + 1e-9, idx = new Uint32Array(n), tmp = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i;
    const cx = [], cy = [], cz = [], hh = [], st = [], cn = [], ch = [], dp = []; const add = (x, y, z, h, s, c, d) => { cx.push(x); cy.push(y); cz.push(z); hh.push(h); st.push(s); cn.push(c); ch.push(-1); dp.push(d); return cx.length - 1; };
    add(0.5 * (lo[0] + hi[0]), 0.5 * (lo[1] + hi[1]), 0.5 * (lo[2] + hi[2]), half0, 0, n, 0); const cnt = new Uint32Array(8), offs = new Uint32Array(8); let maxD = 0;
    for (let k = 0; k < cx.length; k++) { const c = cn[k], d = dp[k]; if (d > maxD) maxD = d; if (c <= cap || d >= 14) continue; const s = st[k], x0 = cx[k], y0 = cy[k], z0 = cz[k]; cnt.fill(0);
      for (let i = s; i < s + c; i++) { const p = idx[i] * 3; cnt[(P[p] > x0 ? 1 : 0) | (P[p + 1] > y0 ? 2 : 0) | (P[p + 2] > z0 ? 4 : 0)]++; }
      let a = s; for (let o = 0; o < 8; o++) { offs[o] = a; a += cnt[o]; } const base = offs.slice();
      for (let i = s; i < s + c; i++) { const p = idx[i] * 3; tmp[offs[(P[p] > x0 ? 1 : 0) | (P[p + 1] > y0 ? 2 : 0) | (P[p + 2] > z0 ? 4 : 0)]++] = idx[i]; } idx.set(tmp.subarray(s, s + c), s);
      const h = hh[k] / 2; ch[k] = cx.length; for (let o = 0; o < 8; o++) add(x0 + (o & 1 ? h : -h), y0 + (o & 2 ? h : -h), z0 + (o & 4 ? h : -h), h, base[o], cnt[o], d + 1); }
    const Q = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const p = idx[i] * 3; Q[i * 3] = P[p]; Q[i * 3 + 1] = P[p + 1]; Q[i * 3 + 2] = P[p + 2]; }
    return { Q, idx, n, cx: Float32Array.from(cx), cy: Float32Array.from(cy), cz: Float32Array.from(cz), hh: Float32Array.from(hh), st: Uint32Array.from(st), cn: Uint32Array.from(cn), ch: Int32Array.from(ch), dp: Uint8Array.from(dp), nn: cx.length, depth: maxD, stack: new Int32Array(1024) };
  }
  // конус: орой a, тэнхлэг d (нэгж), хагас өнцөг (cosT, sinT), хамгийн их зай rmax → олдсон цэгийн тоо; out-д индексүүд (октамодын эрэмбээр), leaves-д зочилсон навчнууд
  function octCone(T, ax, ay, az, dx, dy, dz, cosT, sinT, rmax, out, leaves) {
    const S = T.stack, Q = T.Q, r2m = rmax * rmax, c2 = cosT * cosT; let sp = 0, found = 0, tested = 0, visited = 0, nl = 0; S[sp++] = 0;
    while (sp > 0) { const k = S[--sp], c = T.cn[k]; if (!c) continue; visited++; const R = T.hh[k] * 1.7320508, vx = T.cx[k] - ax, vy = T.cy[k] - ay, vz = T.cz[k] - az, dist = Math.sqrt(vx * vx + vy * vy + vz * vz);
      if (dist - R > rmax) continue; if (dist > R) { const sp2 = R / dist, cp = Math.sqrt(1 - sp2 * sp2); if ((vx * dx + vy * dy + vz * dz) / dist < cosT * cp - sinT * sp2) continue; }
      const c0 = T.ch[k]; if (c0 >= 0) { for (let o = 0; o < 8; o++) S[sp++] = c0 + o; continue; }
      if (leaves && nl < leaves.length) leaves[nl++] = k; const s = T.st[k]; tested += c;
      for (let i = s; i < s + c; i++) { const wx = Q[i * 3] - ax, wy = Q[i * 3 + 1] - ay, wz = Q[i * 3 + 2] - az, r2 = wx * wx + wy * wy + wz * wz; if (r2 > r2m) continue; const a = wx * dx + wy * dy + wz * dz; if (a > 0 && a * a >= c2 * r2) { if (out && found < out.length) out[found] = i; found++; } } }
    return { found, tested, visited, nl };
  }
  function bruteCone(Q, n, ax, ay, az, dx, dy, dz, cosT, rmax) { const r2m = rmax * rmax, c2 = cosT * cosT; let found = 0; for (let i = 0; i < n; i++) { const wx = Q[i * 3] - ax, wy = Q[i * 3 + 1] - ay, wz = Q[i * 3 + 2] - az, r2 = wx * wx + wy * wy + wz * wz; if (r2 > r2m) continue; const a = wx * dx + wy * dy + wz * dz; if (a > 0 && a * a >= c2 * r2) found++; } return found; }
  // ЗАГВАР «тэрбум одны каталог»-ийн жижигрүүлсэн хувилбар: Сүүн замын диск + товгор + мушгиа салаа (пк; галактикийн төв эхлэл дээр, диск xy хавтгайд)
  function mockGalaxy(n, seed = 77) {
    const r = rng(seed), P = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const t = r(); let x, y, z; if (t < 0.14) { const R = 900 * Math.pow(r(), 0.6), th = TAU * r(), ct = 2 * r() - 1, st = Math.sqrt(1 - ct * ct); x = R * st * Math.cos(th) * 1.5; y = R * st * Math.sin(th); z = R * ct * 0.6; }
      else { const R = Math.min(-3200 * Math.log(1 - r() * 0.993), 17000); let th = TAU * r(); if (t < 0.6) { const arm = (r() * 4) | 0; th = arm * TAU / 4 + Math.log(Math.max(R, 800) / 3000) / Math.tan(13.5 * D2R) + 0.22 * gss(r); } x = R * Math.cos(th); y = R * Math.sin(th); const hz = t < 0.6 ? 110 : 330; z = hz * gss(r) * (0.6 + 0.4 * r()); }
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; }
    return P;
  }

  /* ---------- DBSCAN (Ester et al. 1996). F: n×d, аль хэдийн масштаблагдсан; eps = хөршийн радиус; эхний 3 хэмжээсээр тор */
  function dbscan(F, n, d, eps, minPts) {
    const key = (i) => Math.floor(F[i * d] / eps) + "," + Math.floor(F[i * d + 1] / eps) + "," + Math.floor(F[i * d + 2] / eps), grid = new Map();
    for (let i = 0; i < n; i++) { const k = key(i); let a = grid.get(k); if (!a) grid.set(k, (a = [])); a.push(i); }
    const e2 = eps * eps, nb = (i, out) => { out.length = 0; const gx = Math.floor(F[i * d] / eps), gy = Math.floor(F[i * d + 1] / eps), gz = Math.floor(F[i * d + 2] / eps);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const cell = grid.get((gx + a) + "," + (gy + b) + "," + (gz + c)); if (!cell) continue; for (const j of cell) { let s = 0; for (let k = 0; k < d; k++) { const e = F[i * d + k] - F[j * d + k]; s += e * e; } if (s <= e2) out.push(j); } } return out; };
    const lab = new Int32Array(n).fill(-2), q = [], tmp = [], tmp2 = []; let nc = 0;
    for (let i = 0; i < n; i++) { if (lab[i] !== -2) continue; nb(i, tmp); if (tmp.length < minPts) { lab[i] = -1; continue; } const c = nc++; lab[i] = c; q.length = 0; for (const j of tmp) q.push(j);
      for (let h = 0; h < q.length; h++) { const j = q[h]; if (lab[j] === -1) lab[j] = c; if (lab[j] !== -2) continue; lab[j] = c; nb(j, tmp2); if (tmp2.length >= minPts) for (const m of tmp2) if (lab[m] < 0) q.push(m); } }
    return { lab, nc };
  }

  /* ---------- урт ангархайт спектрографын ЗАГВАР кадр ба боловсруулалтын шугам
     Долгионы урт (агаарт, Å): чийдэнгийн Ne I, Hg I шугам — NIST Atomic Spectra Database; тэнгэрийн [O I] 5577.34, 6300.30, 6363.78, Na I D — Osterbrock et al. (1996, PASP 108, 277);
     OH-ийн 3 шугам — ойролцоо. Одны шугамын эквивалент өргөн — Нарны спектрийн (Moore et al. 1966) утгатай ойролцоо загвар. */
  const LAMP = [[5188.61, 90], [5330.78, 150], [5400.56, 300], [5460.75, 800], [5769.61, 220], [5790.67, 200], [5852.49, 600], [5881.9, 250], [5944.83, 400], [5975.53, 150], [6029.99, 120], [6074.34, 350], [6096.16, 450], [6143.06, 800], [6163.59, 300], [6217.28, 300], [6266.5, 400], [6304.79, 200], [6334.43, 500], [6382.99, 600], [6402.25, 1500], [6506.53, 700], [6532.88, 350], [6598.95, 400], [6678.28, 800], [6717.04, 500]];
  const SKYL = [[5577.34, 5.5], [5889.95, 1.3], [5895.92, 0.9], [6300.3, 2.2], [6363.78, 0.75], [6498.7, 0.35], [6533.0, 0.5], [6553.6, 0.45]];
  const STARL = [[5167.32, 0.9, 2.6], [5172.68, 1.26, 2.6], [5183.6, 1.58, 2.6], [5269.54, 0.48, 2.6], [5328.04, 0.38, 2.6], [5889.95, 0.75, 2.6], [5895.92, 0.56, 2.6], [6162.17, 0.22, 2.6], [6562.8, 4.0, 3.6]];
  const SLINES = { ha: { n: "Hα", lab: 6562.8, ew: 4.0, hw: 17 }, na: { n: "Na D (хос)", lab: (5889.95 * 0.75 + 5895.92 * 0.56) / 1.31, ew: 1.31, hw: 13 }, fe: { n: "Fe I 5270", lab: 5269.54, ew: 0.48, hw: 6.5 } };
  function specLab(o) {
    const NX = 640, NY = 64, t = o.exp, vr = o.vr ?? 124, r = rng(o.seed || 7), g = () => gss(r), rf = rng(4242), gf = () => gss(rf), RN = 4.2, SY = 2.1;
    const U = (x) => (x - 320) / 320, lamT = (x) => { const u = U(x); return 5950 + 800 * u + 3 * u * u - 1.5 * u * u * u + 0.12 * Math.sin(3.1 * u + 1); }, lamN = (x) => 5946 + 798.5 * U(x), ycT = (x) => { const u = U(x); return 31.5 + 2.6 * u + 1.1 * u * u; };
    const P = new Float32Array(NX * NY), hot = new Float32Array(NX * NY), bias = (x, y) => 300 + 3 * (x & 1) + 1.5 * Math.sin(y / 9);
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const dd = Math.hypot(x - 410, y - 22); P[y * NX + x] = (1 + 0.025 * gf()) * (1 - 0.22 * ((y - 31.5) / 32) ** 2) * (1 + 0.05 * Math.sin(x / 7 + y / 5)) * (dd < 9 ? 0.86 + 0.014 * dd : 1); }
    for (let k = 0; k < 46; k++) hot[((rf() * NY) | 0) * NX + ((rf() * NX) | 0)] = 1.5 + 30 * rf() * rf();
    const G1 = (l, c, s) => Math.exp(-0.5 * ((l - c) / s) ** 2);
    const star = (l) => { let a = 1; for (const [c, ew, s] of STARL) a *= 1 - (ew / (s * 2.5066)) * G1(l, c * (1 + vr / CKM), s); return 46 * (0.42 + 0.58 * Math.exp(-(((l - 5900) / 620) ** 2))) * Math.pow(l / 5900, -1.2) * a; };
    const sky = (l) => { let s = 0.11; for (const [c, k] of SKYL) s += k * G1(l, c, 2.55); return s; };
    const lam = new Float32Array(NX), stx = new Float32Array(NX), skx = new Float32Array(NX), arx = new Float32Array(NX);
    for (let x = 0; x < NX; x++) { const l = lamT(x); lam[x] = l; stx[x] = star(l); skx[x] = sky(l); let a = 0; for (const [c, k] of LAMP) a += k * 22 * G1(l, c, 2.55); arx[x] = a; }
    const pois = (m, gg) => m + Math.sqrt(Math.max(m, 0)) * gg();
    const obj = []; for (let e = 0; e < 3; e++) { const F = new Float32Array(NX * NY);
      for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const dy = y - ycT(x), m = P[y * NX + x] * t * (skx[x] * (1 + 0.03 * (y - 32) / 32) + stx[x] * Math.exp(-0.5 * dy * dy / (SY * SY)) / (SY * 2.5066)) + (hot[y * NX + x] + 0.02) * t; F[y * NX + x] = bias(x, y) + pois(m, g) + RN * g(); }
      const nh = Math.round(4 + t / 22); for (let k = 0; k < nh; k++) { let x = (r() * NX) | 0, y = (r() * NY) | 0; const en = 250 + 4500 * r() * r(), len = 1 + ((r() * 3) | 0), ax = r() < 0.5 ? 1 : 0; for (let q = 0; q < len; q++) { if (x < NX && y < NY) F[y * NX + x] += en * (q ? 0.5 : 1); x += ax; y += 1 - ax; } } obj.push(F); }
    const mbias = new Float32Array(NX * NY), mdark = new Float32Array(NX * NY), nflat = new Float32Array(NX * NY), arc = new Float32Array(NX * NY), rawBias = new Float32Array(NX * NY), rawFlat = new Float32Array(NX * NY), rawArc = new Float32Array(NX * NY);
    const lampC = (x) => 52000 * (0.5 + 0.5 * Math.exp(-(((x - 380) / 420) ** 2)));
    for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const i = y * NX + x, b = bias(x, y); rawBias[i] = b + RN * gf(); mbias[i] = b + (RN / Math.sqrt(5)) * gf(); mdark[i] = (hot[i] + 0.02) * t + Math.sqrt(((hot[i] + 0.02) * t + RN * RN) / 3) * gf();
      rawFlat[i] = b + pois(lampC(x) * P[i], gf) + RN * gf(); rawArc[i] = b + pois(arx[x] * P[i] * (1 + 0.02 * (y - 32) / 32), gf) + RN * gf(); }
    { const col = new Float32Array(NX), sm = new Float32Array(NX); for (let x = 0; x < NX; x++) { let s = 0; for (let y = 0; y < NY; y++) s += rawFlat[y * NX + x] - mbias[y * NX + x]; col[x] = s / NY; }
      for (let x = 0; x < NX; x++) { let s = 0, c = 0; for (let k = Math.max(0, x - 22); k <= Math.min(NX - 1, x + 22); k++) { s += col[k]; c++; } sm[x] = s / c; }
      for (let i = 0; i < NX * NY; i++) { nflat[i] = (rawFlat[i] - mbias[i]) / sm[i % NX]; arc[i] = (rawArc[i] - mbias[i]) / nflat[i]; } }
    const med3 = (a, b, c) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), c)), colBuf = new Float32Array(NY);
    // stage: 0 түүхий · 1 bias · 2 dark · 3 flat · 4 сансрын цацраг (3 кадрын медиан) · 5 тэнгэрийн фон · 6 ялгалт · 7 долгионы урт · 8 нормчлол
    function run(stage, ap) {
      const cal = (F) => { const O = new Float32Array(NX * NY); for (let i = 0; i < NX * NY; i++) { let v = F[i]; if (stage >= 1) v -= mbias[i]; if (stage >= 2) v -= mdark[i]; if (stage >= 3) v /= nflat[i]; O[i] = v; } return O; };
      const F = cal(obj[0]); if (stage >= 4) { const B = cal(obj[1]), Cc = cal(obj[2]); for (let i = 0; i < NX * NY; i++) F[i] = med3(F[i], B[i], Cc[i]); }
      let skyv = null; if (stage >= 5) { skyv = new Float32Array(NX); for (let x = 0; x < NX; x++) { let m = 0; const yc = ycT(x); for (let y = 0; y < NY; y++) if (Math.abs(y - yc) > 9) colBuf[m++] = F[y * NX + x]; skyv[x] = median(colBuf, m); for (let y = 0; y < NY; y++) F[y * NX + x] -= skyv[x]; } }
      // мөр (trace): 20 блокийн төвийг олж 2-р эрэмбийн муруйгаар дөхнө
      const bx = [], by = []; for (let b = 0; b < 20; b++) { const prof = new Float64Array(NY); for (let y = 0; y < NY; y++) for (let x = b * 32; x < b * 32 + 32; x++) prof[y] += F[y * NX + x]; let ym = 3; for (let y = 3; y < NY - 3; y++) if (prof[y - 1] + prof[y] + prof[y + 1] > prof[ym - 1] + prof[ym] + prof[ym + 1]) ym = y; let base = 1e30; for (let y = Math.max(0, ym - 9); y <= Math.min(NY - 1, ym + 9); y++) base = Math.min(base, prof[y]); let s = 0, w = 0; for (let y = Math.max(0, ym - 6); y <= Math.min(NY - 1, ym + 6); y++) { s += y * (prof[y] - base); w += prof[y] - base; } if (w > 0) { bx.push(U(b * 32 + 15.5)); by.push(s / w); } }
      const tc = (bx.length >= 5 && polyfit(bx, by, 2)) || [31.5, 0, 0], tr = (x) => polyval(tc, U(x)), y0 = clampN(Math.round(tr(320)), 2, NY - 3);
      const ext = (Fr, a) => { const s = new Float32Array(NX); for (let x = 0; x < NX; x++) { const yc = tr(x); let v = 0; for (let y = Math.max(0, Math.ceil(yc - a)); y <= Math.min(NY - 1, Math.floor(yc + a)); y++) v += Fr[y * NX + x]; s[x] = v; } return s; };
      const s = stage >= 6 ? ext(F, ap) : Float32Array.from({ length: NX }, (_, x) => F[y0 * NX + x]);
      const wl = new Float32Array(NX); let rms = NaN, nArc = 0, wc = null, arc1 = null;
      if (stage >= 7) { arc1 = ext(arc, Math.max(ap, 3)); const md = median(arc1), thr = 22 * 60 * (2 * Math.max(ap, 3) + 1), pk = [];
        for (let x = 3; x < NX - 3; x++) if (arc1[x] > arc1[x - 1] && arc1[x] >= arc1[x + 1] && arc1[x] - md > thr) { let sw = 0, sx = 0; for (let k = -3; k <= 3; k++) { const v = Math.max(0, arc1[x + k] - md); sw += v; sx += v * (x + k); } pk.push(sx / sw); }
        const ident = (f, tol) => { const xs = [], ys = []; for (const p of pk) { const l = f(p); let bl = -1, bd = tol; for (const [c] of LAMP) if (Math.abs(c - l) < bd) { bd = Math.abs(c - l); bl = c; } if (bl > 0) { xs.push(U(p)); ys.push(bl); } } return [xs, ys]; };
        let [xs, ys] = ident(lamN, 9.2); const c1 = xs.length >= 4 ? polyfit(xs, ys, 1) : null; if (c1) { [xs, ys] = ident((p) => polyval(c1, U(p)), 5); const dg = Math.min(o.deg || 3, xs.length - 2); wc = dg >= 1 ? polyfit(xs, ys, dg) : null; }
        if (wc) { let q = 0; for (let i = 0; i < xs.length; i++) q += (polyval(wc, xs[i]) - ys[i]) ** 2; rms = Math.sqrt(q / xs.length); nArc = xs.length; for (let x = 0; x < NX; x++) wl[x] = polyval(wc, U(x)); } }
      if (!wc) for (let x = 0; x < NX; x++) wl[x] = lamN(x);
      let cont = null, norm = null; if (stage >= 8) { const ux = Float64Array.from({ length: NX }, (_, x) => U(x)), keep = new Uint8Array(NX).fill(1); let cc = null;
        for (let it = 0; it < 9; it++) { const xs = [], ys = []; for (let x = 4; x < NX - 4; x++) if (keep[x]) { xs.push(ux[x]); ys.push(s[x]); } cc = (xs.length > 12 && polyfit(xs, ys, 5)) || cc; if (!cc) break; let q = 0, m = 0; for (let x = 4; x < NX - 4; x++) if (keep[x]) { q += (s[x] - polyval(cc, ux[x])) ** 2; m++; } const sg = Math.sqrt(q / Math.max(1, m)); for (let x = 0; x < NX; x++) { const e = s[x] - polyval(cc, ux[x]); keep[x] = e > -0.6 * sg && e < 3 * sg ? 1 : 0; } }
        if (cc) { cont = new Float32Array(NX); norm = new Float32Array(NX); for (let x = 0; x < NX; x++) { cont[x] = polyval(cc, ux[x]); norm[x] = s[x] / cont[x]; } } }
      return { F, s, wl, cont, norm, rms, nArc, tc, y0, skyv, arc1, stage, ap };
    }
    // шугам хэмжих: lab ± 22 Å цонхонд хамгийн гүн цэгийг олж, хажуугийн зурвасын шулуун тасралтгүй спектртэй харьцуулан төв (хүндийн төв), эквивалент өргөн, SNR
    function measure(R, key) {
      const L = SLINES[key], y = R.norm || R.s, wl = R.wl, inb = [], side = []; let xm = -1;
      for (let x = 2; x < NX - 2; x++) { const dl = wl[x] - L.lab; if (Math.abs(dl) <= 22 && (xm < 0 || y[x] + y[x - 1] + y[x + 1] < y[xm] + y[xm - 1] + y[xm + 1])) xm = x; } if (xm < 0) return null; const lc0 = wl[xm];
      for (let x = 1; x < NX - 1; x++) { const dl = Math.abs(wl[x] - lc0); if (dl <= L.hw) inb.push(x); else if (dl > L.hw + 3 && dl <= L.hw + 42) side.push(x); } if (side.length < 8 || inb.length < 3) return null;
      const sv = side.map((x) => y[x]), smd = median(Float64Array.from(sv)), sok = side.filter((x) => Math.abs(y[x] - smd) < 0.25 * Math.abs(smd) + 1e-9), use = sok.length >= 8 ? sok : side;
      const cf = polyfit(use.map((x) => wl[x] - lc0), use.map((x) => y[x]), 1); if (!cf) return null; let q = 0; for (const x of use) q += (y[x] - polyval(cf, wl[x] - lc0)) ** 2; const sg = Math.sqrt(q / use.length), c0 = cf[0];
      let ew = 0, sw = 0, sl = 0; for (const x of inb) { const c = polyval(cf, wl[x] - lc0), dw = Math.abs(wl[x + 1] - wl[x - 1]) / 2, a = 1 - y[x] / c; ew += a * dw; const w = a > 0 ? a * a : 0; sw += w; sl += w * wl[x]; }
      const lc = sw > 0 ? sl / sw : lc0; return { n: L.n, lab: L.lab, ewT: L.ew, lc, ew, snr: c0 / Math.max(sg, 1e-9), v: CKM * (lc - L.lab) / L.lab, cont: cf, lc0, hw: L.hw };
    }
    return { NX, NY, run, measure, obj, rawBias, rawFlat, rawArc, lamT, lamN, ycT, vr, exp: t };
  }

  /* ---------- зургийн боловсруулалт: лавлах зураг (NASA/STScI-ийн бодит зураг) → шуугиантай «түүхий» кадрууд → давхарлалт */
  function gaussBlur(src, w, h, ch, sig, dst) {
    const R = Math.max(1, Math.ceil(sig * 3)), ker = new Float32Array(2 * R + 1); let ks = 0; for (let k = -R; k <= R; k++) { ker[k + R] = Math.exp(-0.5 * k * k / (sig * sig)); ks += ker[k + R]; } for (let k = 0; k <= 2 * R; k++) ker[k] /= ks;
    const tmp = new Float32Array(w * h * ch); dst = dst || new Float32Array(w * h * ch);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < ch; c++) { let s = 0; for (let k = -R; k <= R; k++) { const xx = x + k < 0 ? 0 : x + k >= w ? w - 1 : x + k; s += ker[k + R] * src[(y * w + xx) * ch + c]; } tmp[(y * w + x) * ch + c] = s; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < ch; c++) { let s = 0; for (let k = -R; k <= R; k++) { const yy = y + k < 0 ? 0 : y + k >= h ? h - 1 : y + k; s += ker[k + R] * tmp[(yy * w + x) * ch + c]; } dst[(y * w + x) * ch + c] = s; }
    return dst;
  }
  function imgLab(truth, w, h, o = {}) {
    const n3 = w * h * 3, S = o.S || 60, SKY = 20, DARK = 3, RN = 5, sig = o.psf || 1.3, rf = rng(909), gf = () => gss(rf), B = gaussBlur(truth, w, h, 3, sig), flat = new Float32Array(w * h), hot = new Float32Array(w * h), frames = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const rx = (x - w / 2) / (w / 2), ry = (y - h / 2) / (h / 2); let f = (1 - 0.2 * (rx * rx + ry * ry)) * (1 + 0.015 * gf()); for (const [dx, dy, dr] of [[0.3, -0.4, 0.09], [-0.5, 0.25, 0.07], [0.1, 0.55, 0.05]]) { const q = Math.hypot(rx - dx, ry - dy) / dr; if (q < 1) f *= 0.8 + 0.2 * q * q; } flat[y * w + x] = f; }
    for (let k = 0; k < w * h * 0.004; k++) hot[(rf() * w * h) | 0] = 40 + 260 * rf();
    const lumA = new Float32Array(w * h), mask = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) lumA[i] = (B[i * 3] + B[i * 3 + 1] + B[i * 3 + 2]) / 3; const thr = Math.max(0.015, lumA.slice().sort()[Math.floor(w * h * 0.75)]); for (let i = 0; i < w * h; i++) mask[i] = lumA[i] >= thr ? 1 : 0;
    const mdark = new Float32Array(w * h), mflat = new Float32Array(w * h); for (let i = 0; i < w * h; i++) { mdark[i] = DARK + hot[i] + Math.sqrt(DARK + hot[i] + RN * RN) / 8 * gf(); mflat[i] = flat[i] * (1 + 0.001 * gf()); }
    function frame(k) { if (frames[k]) return frames[k]; const r = rng((o.seed || 1) * 7919 + k * 104729), F = new Float32Array(n3);
      for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) { const m = flat[i] * (B[i * 3 + c] * S + SKY) + DARK + hot[i]; F[i * 3 + c] = m + Math.sqrt(m + RN * RN) * gss(r); }
      const nh = Math.round(w * h / 2100); for (let q = 0; q < nh; q++) { let x = (r() * w) | 0, y = (r() * h) | 0; const en = 150 + 1500 * r() * r(), len = 1 + ((r() * 4) | 0), dx = r() < 0.5 ? 1 : 0, c = (r() * 3) | 0; for (let s = 0; s < len; s++) { if (x < w && y < h) F[(y * w + x) * 3 + c] += en; x += dx; y += 1 - dx; } }
      frames[k] = F; return F; }
    const buf = new Float32Array(64);
    // method: "mean" | "median" | "clip" (медианаас 3σ-аас хол утгыг хаяж дундажлана); calib: dark хасаж flat-д хуваана
    function stack(N, method, calib) {
      const out = new Float32Array(n3), Fs = []; for (let k = 0; k < N; k++) Fs.push(frame(k));
      for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) { const j = i * 3 + c; let v;
        if (method === "mean" || N < 3) { let s = 0; for (let k = 0; k < N; k++) s += Fs[k][j]; v = s / N; }
        else { for (let k = 0; k < N; k++) buf[k] = Fs[k][j]; const a = buf.subarray(0, N).sort(), md = N & 1 ? a[N >> 1] : 0.5 * (a[N / 2 - 1] + a[N / 2]); if (method === "median") v = md; else { const sg = Math.sqrt(Math.max(md, 1) + RN * RN); let s = 0, m = 0; for (let k = 0; k < N; k++) if (Math.abs(a[k] - md) < 3 * sg) { s += a[k]; m++; } v = m ? s / m : md; } }
        out[j] = calib ? (v - mdark[i]) / mflat[i] - SKY : v; }
      return out;
    }
    // хэмжилт: объект хэсгийн (лавлах зургийн хамгийн тод 25 % пиксел) дундаж дохио ба лавлахаас зөрөх үлдэгдлийн RMS → SNR; cr = хүлээгдэх шуугианаас 6σ давсан цэг
    function stats(St, N, calib) {
      let m = 0, ss = 0, sr = 0, sr2 = 0; for (let i = 0; i < w * h; i++) { if (!mask[i]) continue; for (let c = 0; c < 3; c++) { const e = St[i * 3 + c] - B[i * 3 + c] * S; ss += B[i * 3 + c] * S; sr += e; sr2 += e * e; m++; } }
      if (!m) return { snr: 0, cr: 0, sig: 0, n: 0, rms: 0, off: 0 }; const mean = sr / m, rms = Math.sqrt(Math.max(1e-12, sr2 / m - mean * mean)); let cr = 0; const sgx = Math.sqrt((S * 0.5 + SKY + DARK + RN * RN) / N);
      for (let i = 0; i < n3; i++) { const px = (i / 3) | 0; if (St[i] - (calib ? 0 : SKY * flat[px] + DARK + hot[px]) - B[i] * S * (calib ? 1 : flat[px]) > 6 * sgx + 25 / N) cr++; }
      return { snr: ss / m / rms, sig: ss / m, rms, cr, n: m / 3, off: mean };
    }
    // Ричардсон–Люсийн задлалт (Richardson 1972; Lucy 1974), PSF = sig-тэй Гаусс, суваг бүрд
    function rl(img, iters) { const est = Float32Array.from(img, (v) => Math.max(v, 1e-4)), t1 = new Float32Array(n3), ratio = new Float32Array(n3), t2 = new Float32Array(n3);
      for (let it = 0; it < iters; it++) { gaussBlur(est, w, h, 3, sig, t1); for (let i = 0; i < n3; i++) ratio[i] = Math.max(img[i], 0) / Math.max(t1[i], 1e-4); gaussBlur(ratio, w, h, 3, sig, t2); for (let i = 0; i < n3; i++) est[i] *= t2[i]; } return est; }
    const sharp = (img) => { let q = 0; for (let i = 0; i < n3; i++) q += (img[i] - truth[i]) ** 2; return Math.sqrt(q / n3); };
    return { w, h, S, SKY, DARK, B, flat, hot, mask, frame, stack, stats, rl, sharp, reseed(s) { o.seed = s; frames.length = 0; } };
  }
  // ЗАГВАР лавлах зураг (жинхэнэ зураг ачаалагдаагүй үед): мушгиа галактик + одод
  function mockImage(w, h, seed = 3) { const r = rng(seed), T = new Float32Array(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (x - w / 2) / (w / 2), dy = (y - h / 2) / (h / 2) * 1.4, R = Math.hypot(dx, dy), th = Math.atan2(dy, dx), arm = 0.5 + 0.5 * Math.cos(2 * (th - 3.2 * Math.log(R + 0.08))), v = Math.exp(-R * 3.2) * (0.35 + 0.65 * arm) + 0.9 * Math.exp(-R * R * 60); T[(y * w + x) * 3] = Math.min(1, v); T[(y * w + x) * 3 + 1] = Math.min(1, v * 0.85); T[(y * w + x) * 3 + 2] = Math.min(1, v * (0.6 + 0.6 * arm)); }
    for (let k = 0; k < 40; k++) { const i = ((r() * h) | 0) * w + ((r() * w) | 0), a = 0.4 + 0.6 * r(); for (let c = 0; c < 3; c++) T[i * 3 + c] = Math.min(1, T[i * 3 + c] + a); } return T; }

  return { TAU, D2R, CKM, K474, rng, gss, median, polyfit, polyval, parseHip, mockHip, eq2gal, gal2eq, apex, comoving, parseGal, mockGal, galXYZ, pairHist, xiLS, powerFit, parseKoi, mockKoi, koiName, splitIdx, design, knnMake, mlpMake, lrTrain, confusion, prAt,
    transitLC, detrend, bls, oddEven, octBuild, octCone, bruteCone, mockGalaxy, dbscan, specLab, SLINES, LAMP, SKYL, gaussBlur, imgLab, mockImage };
})();
/*ALGO-END*/
const A = ALG, MODES = {};
const CE = Math.cos(C.OBL), SE = Math.sin(C.OBL);
// экваторын вектор → three (kit-ийн eq2three-тэй ижил эргүүлэлт; хурдны векторт ч хэрэглэнэ)
const e2t = (x, y, z, out, o = 0) => { out[o] = x; out[o + 1] = -y * SE + z * CE; out[o + 2] = -(y * CE + z * SE); return out; };
const BIN = {};
// space/<нэр>.bin → parse; алдаа гарвал mock() (ЗАГВАР өгөгдөл)
function loadBin(name, parse, mock) {
  if (!BIN[name]) BIN[name] = fetch(window.SGPro.asset("space/" + name + ".bin")).then((r) => { if (!r.ok) throw new Error(name); return r.arrayBuffer(); }).then(parse).catch(() => mock());
  return BIN[name];
}
const sgn = (v, d = 1) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(d);
const pct = (v, d = 1) => (100 * v).toFixed(d);
const MOCKNOTE = "<br><small style=\"color:#fca5a5\">Каталогийн файл ачаалагдсангүй — ЗАГВАР өгөгдөл.</small>";
// шинэчлэгддэг цэгэн үүл: байрлал/өнгө/хэмжээ. o.pow — зайнаас хамаарах зэрэг (1 = хэтийн төлөв, 0 = тогтмол пиксел), o.ref — жишиг зай, o.fade — жижиг цэгийг бүдгэрүүлэх
function dots(S, n, o = {}) {
  const T = S.T, g = new T.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n), v2 = new T.Vector2();
  g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(col, 3)); g.setAttribute("aS", new T.BufferAttribute(sz, 1));
  const u = { uPx: { value: 900 }, uGain: { value: o.gain ?? 1.7 }, uMin: { value: o.min ?? 3 }, uMax: { value: o.max ?? 40 }, uPow: { value: o.pow ?? 1 }, uRef: { value: o.ref ?? 1 }, uFade: { value: o.fade ? 1 : 0 }, uFl: { value: o.floor ?? 0.1 }, uDpr: { value: 1 } };
  const m = new T.Points(g, new T.ShaderMaterial({ uniforms: u, vertexColors: true, transparent: true, blending: o.normal ? T.NormalBlending : T.AdditiveBlending, depthWrite: false, depthTest: o.depthTest !== false,
    vertexShader: "attribute float aS; uniform float uPx, uMin, uMax, uPow, uRef, uFade, uFl, uDpr; varying vec3 vC; varying float vF; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = max(-mv.z, 1e-9); float px = uPow > 0.0 ? aS * pow(uRef / d, uPow) * (uPow == 1.0 ? uPx : uPx / 900.0) : aS * uDpr; float k = clamp(px / uMin, 0.0, 1.0); vF = mix(1.0, max(uFl, k * sqrt(k)), uFade); gl_PointSize = aS <= 0.0 ? 0.0 : clamp(px, uMin, uMax); gl_Position = projectionMatrix * mv; }",
    fragmentShader: "uniform float uGain; varying vec3 vC; varying float vF; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard; float a = exp(-r2 * 3.2) - 0.04; gl_FragColor = vec4(vC * uGain * a * vF, " + (o.normal ? "clamp(a * 1.6, 0.0, 1.0)" : "1.0") + ");" + SP.GLSL.END + "}" }));
  m.frustumCulled = false; m.renderOrder = o.order ?? 6; (o.parent || S.root).add(m);
  m.onBeforeRender = (r, sc, c) => { const dpr = r.getPixelRatio(); u.uPx.value = r.getDrawingBufferSize(v2).y / (2 * Math.tan((c.fov * D2R) / 2)); u.uMin.value = (o.min ?? 3) * dpr; u.uMax.value = (o.max ?? 40) * dpr; u.uDpr.value = dpr; };
  const set = (i, x, y, z, r, gg, b, s) => { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b; sz[i] = s; };
  return { m, g, pos, col, sz, u, set, up(p = true, c = true, s = true) { if (p) g.attributes.position.needsUpdate = true; if (c) g.attributes.color.needsUpdate = true; if (s) g.attributes.aS.needsUpdate = true; S.V.wake(); } };
}
// жижиг «зангуу» бие: жагсаалт, дарж очих, нислэгийн хурдны жишиг (rExt = «хүрээ»)
const anchor = (S, k, n, pos, rExt, color = "#e5e7eb", prio = 5, data) => { const b = S.body({ k, n, r: rExt * 0.004, pos, proc: "flat", colors: [color], flat: true, prio, data }); b.rExt = rExt; return b; };
// шинэчлэгддэг шугам (хэсгүүд): n оройтой LineSegments / Line
function segs(S, n, o = {}) {
  const T = S.T, g = new T.BufferGeometry(), pos = new Float32Array(n * 3); g.setAttribute("position", new T.BufferAttribute(pos, 3)); let col = null;
  if (o.vc) { col = new Float32Array(n * 3); g.setAttribute("color", new T.BufferAttribute(col, 3)); }
  const mt = new T.LineBasicMaterial({ color: o.vc ? 0xffffff : S.col(o.color || "#7f9cc4"), vertexColors: !!o.vc, transparent: true, opacity: o.opacity ?? 0.7, depthWrite: false, depthTest: o.depthTest !== false, blending: o.add ? T.AdditiveBlending : T.NormalBlending });
  const l = o.strip ? new T.Line(g, mt) : new T.LineSegments(g, mt); l.frustumCulled = false; l.renderOrder = o.order ?? 5; (o.parent || S.root).add(l);
  return { l, pos, col, g, set(i, x, y, z) { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; }, up(cnt) { g.attributes.position.needsUpdate = true; if (col) g.attributes.color.needsUpdate = true; if (cnt != null) g.setDrawRange(0, cnt); S.V.wake(); } };
}
// карт + өөрийн canvas (S.card innerHTML-ийг дахин тавих бүрд canvas-ыг буцааж залгана)
function cardPlus(S, w, h, cardW) {
  const cv = document.createElement("canvas"); cv.width = w * 2; cv.height = h * 2; cv.style.cssText = "width:100%;max-width:" + w + "px;display:block;margin-top:6px;border-radius:6px;background:#060b16";
  const c = cv.getContext("2d"); c.scale(2, 2); let last = null;
  return { c, cv, w, h, set(html) { if (html === last && cv.isConnected) return; last = html; const el = S.card(html); if (html) { if (cardW) el.style.width = "min(" + cardW + "px,48%)"; el.append(cv); } }, hide() { last = null; const el = S.card(null); if (el) el.style.width = ""; } };
}
const linfit = (pts) => { const n = pts.length; let sx = 0, sy = 0, sxx = 0, sxy = 0; for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; } const d = n * sxx - sx * sx; if (n < 2 || Math.abs(d) < 1e-30) return null; const k = (n * sxy - sx * sy) / d; return { k, b: (sy - k * sx) / n }; };
// өнгөний зураглал (тоолол → өнгө): хар → хөх → ягаан → улбар → цагаан
function heat(t, out, o = 0) { t = t < 0 ? 0 : t > 1 ? 1 : t; out[o] = Math.min(1, Math.max(0, 1.7 * t - 0.25) + 0.25 * Math.max(0, t - 0.85) * 4); out[o + 1] = Math.min(1, Math.max(0, 2.2 * t - 1.0)); out[o + 2] = Math.min(1, Math.max(0, 0.9 * Math.sin(Math.min(t, 0.62) * 5.07)) + Math.max(0, 3.2 * t - 2.3)) + 0.03; return out; }
const hmsStr = (ra) => { const h = ((ra * R2D) / 15 + 24) % 24, hh = Math.floor(h), mm = Math.floor((h - hh) * 60); return hh + "ц " + (mm < 10 ? "0" : "") + mm + "м"; };

/* ======================= m01 — Оддын хөдөлгөөний тооцоолол =======================
   Өгөгдөл: Hipparcos (ESA 1997, I/239) V ≤ 6.5 одод — байрлал, параллакс, хувийн хөдөлгөөн, B−V; цацраг хурд — Pulkovo эмхэтгэл (Gontcharov 2006, III/252).
   Хөдөлгөөн: шулуун шугаман (r(t) = r₀ + v·t) — ±100 мянган жилд Галактикийн таталцлын муруйлт үл мэдэгдэх тул зөв ойролцоолол.
   Лавлах: Нарны хөдөлгөөн (U, V, W)☉ = (11.1, 12.2, 7.3) км/с (Schönrich, Binney & Dehnen 2010, MNRAS 403, 1829); сонгодог апекс α ≈ 18ц, δ ≈ +30°.
   Их баавгайн хөдөлгөөнт бүлэг: (U, V, W) ≈ (+14, +3, −8) км/с орчим — ойролцоо (King et al. 2003, AJ 125, 1980). */
const NAMED = [[65378, "Мицар (ζ UMa)", "d"], [54061, "Дубхе (α UMa)", "d"], [53910, "Мерак (β UMa)", "d"], [58001, "Фекда (γ UMa)", "d"], [59774, "Мегрец (δ UMa)", "d"], [62956, "Алиот (ε UMa)", "d"], [67301, "Алькаид (η UMa)", "d"],
  [32349, "Сириус"], [69673, "Арктур"], [91262, "Вега"], [97649, "Альтаир"], [37279, "Процион"], [71683, "Кентаврын α"], [24608, "Капелла"], [21421, "Альдебаран"], [11767, "Алтан гадас"], [104214, "Хунгийн 61"], [57939, "Грумбриж 1830"], [37826, "Поллукс"], [113368, "Фомальгаут"], [49669, "Регул"],
  [27989, "Бетельгейзе", "o"], [24436, "Ригель", "o"], [25336, "Беллатрикс", "o"], [27366, "Саиф", "o"], [26727, "Альнитак", "o"], [26311, "Альнилам", "o"], [25930, "Минтака", "o"],
  [746, "Каф (β Cas)", "c"], [3179, "Шедар (α Cas)", "c"], [4427, "Нави (γ Cas)", "c"], [6686, "Рукбах (δ Cas)", "c"], [8886, "Сегин (ε Cas)", "c"]];
const CLINES = [[67301, 65378], [65378, 62956], [62956, 59774], [59774, 58001], [58001, 53910], [53910, 54061], [54061, 59774],
  [27989, 25336], [25336, 25930], [25930, 26311], [26311, 26727], [26727, 27366], [27366, 24436], [24436, 25930], [27989, 26727],
  [746, 3179], [3179, 4427], [4427, 6686], [6686, 8886]];
MODES.m01 = { title: "Оддын хөдөлгөөний тооцоолол", scene: { unit: C.PC, sky: { stars: false, mw: 0.5 }, clock: { rate: 0, show: true }, fly: { k: 0.8 }, far: 3200, seed: 31 }, make(S, X) {
  const T = S.T, KPC = 1.0227e-3;   // 1 км/с = 1.0227 пк/сая жил
  let H = null, st = null, P0 = null, V3 = null, named = [], sel = null, tk = 0, play = 0, sunView = true, apx = null, slideT = 0;
  const meas = new Map(), v1 = new T.Vector3(), v2 = new T.Vector3(), tmp = [0, 0, 0];
  const sun = anchor(S, "sun", "Нар", [0, 0, 0], 0.6, "#ffe9a8", 9);
  const cl = segs(S, CLINES.length * 2, { color: "#8fb7ff", opacity: 0.75 }), NSTR = S.lo ? 700 : 1500, strk = segs(S, NSTR * 2, { color: "#38bdf8", opacity: 0.38, add: true }), strIdx = [];
  const vec = segs(S, 6, { vc: true, opacity: 0.95, depthTest: false, order: 8 }); for (const [i, c] of [[0, [1, 0.82, 0.25]], [1, [1, 0.82, 0.25]], [2, [1, 0.3, 0.3]], [3, [1, 0.3, 0.3]], [4, [0.3, 0.9, 1]], [5, [0.3, 0.9, 1]]]) { vec.col[i * 3] = c[0]; vec.col[i * 3 + 1] = c[1]; vec.col[i * 3 + 2] = c[2]; }
  const selMark = S.mark(() => (sel ? sel.b.pos : sun.pos), "", { color: "#ffd166" }), apexArrow = S.arrow([0, 0, 0], [0, 1, 0], { color: "#f472b6", width: 0.05, head: 4 }), apexPos = new T.Vector3(0, 6, 0), apexMark = S.mark(apexPos, "Нарны апекс", { color: "#f9a8d4" });
  apexArrow.obj.visible = false; apexMark.show(false); selMark.show(false); vec.l.visible = false;
  const posAt = (i, t, out) => { out.set(P0[i * 3] + V3[i * 3] * t, P0[i * 3 + 1] + V3[i * 3 + 1] * t, P0[i * 3 + 2] + V3[i * 3 + 2] * t); return out; };
  const dipDir = new T.Vector3(0, 0.5, -0.8);
  function setEpoch(t) {
    tk = t; if (!H) return; const n = H.n, p = st.pos;
    for (let i = 0; i < n * 3; i++) p[i] = P0[i] + V3[i] * t; st.up(true, false, false);
    for (const s of named) posAt(s.i, t, s.b.pos);
    CLINES.forEach(([a, b], k) => { const ia = H.hip.indexOf(a), ib = H.hip.indexOf(b); if (ia < 0 || ib < 0) return; cl.set(k * 2, p[ia * 3], p[ia * 3 + 1], p[ia * 3 + 2]); cl.set(k * 2 + 1, p[ib * 3], p[ib * 3 + 1], p[ib * 3 + 2]); }); cl.up();
    const dt = 12; strIdx.forEach((i, k) => { strk.set(k * 2, P0[i * 3] + V3[i * 3] * (t - dt), P0[i * 3 + 1] + V3[i * 3 + 1] * (t - dt), P0[i * 3 + 2] + V3[i * 3 + 2] * (t - dt)); strk.set(k * 2 + 1, P0[i * 3] + V3[i * 3] * (t + dt), P0[i * 3 + 1] + V3[i * 3 + 1] * (t + dt), P0[i * 3 + 2] + V3[i * 3 + 2] * (t + dt)); }); strk.up(strIdx.length * 2);
    drawSel();
  }
  function drawSel() {
    if (!H || !sel) { vec.l.visible = false; return; } const i = sel.i, p = sel.b.pos, d = p.length() || 1, k = 0.0045 * d;   // зураасны урт: 1 км/с ↔ 0.0045·d пк
    const vx = V3[i * 3] / KPC, vy = V3[i * 3 + 1] / KPC, vz = V3[i * 3 + 2] / KPC, vr = (vx * p.x + vy * p.y + vz * p.z) / d, rx = p.x / d, ry = p.y / d, rz = p.z / d;
    vec.set(0, p.x, p.y, p.z); vec.set(1, p.x + vx * k, p.y + vy * k, p.z + vz * k); vec.set(2, p.x, p.y, p.z); vec.set(3, p.x + rx * vr * k, p.y + ry * vr * k, p.z + rz * vr * k);
    vec.set(4, p.x + rx * vr * k, p.y + ry * vr * k, p.z + rz * vr * k); vec.set(5, p.x + vx * k, p.y + vy * k, p.z + vz * k); vec.up(); vec.l.visible = !!X.p.vec;
  }
  function lookFromSun(dir, sec = 0) { const d = v2.copy(dir).normalize(); return S.view({ pos: [-d.x * 0.03, -d.y * 0.03, -d.z * 0.03], target: [0, 0, 0] }, sec, sec > 0); }
  function select(k, turn) {
    sel = named.find((s) => s.k === k) || named[0] || null; if (!sel) return; drawSel();
    if (turn && sunView) lookFromSun(sel.b.pos, 0.8); card();
  }
  function card() {
    if (!H) { S.card("<h5>Каталог ачаалж байна…</h5>"); return; } if (!sel) return; const i = sel.i, m = meas.get(sel.k);
    S.card("<h5>" + esc(sel.n) + "</h5><table><tr><td>HIP</td><td>" + H.hip[i] + "</td></tr><tr><td>Параллакс π</td><td>" + H.plx[i].toFixed(2) + " ± " + H.epl[i].toFixed(2) + " mas</td></tr><tr><td>μ<sub>α</sub>cos δ</td><td>" + sgn(H.pmra[i], 1) + " mas/жил</td></tr><tr><td>μ<sub>δ</sub></td><td>" + sgn(H.pmde[i], 1) + " mas/жил</td></tr><tr><td>v<sub>r</sub> (каталог)</td><td>" + (Number.isFinite(H.rv[i]) ? sgn(H.rv[i], 1) + " км/с" : "байхгүй") + "</td></tr><tr><td>V; B−V</td><td>" + H.V[i].toFixed(2) + "; " + H.bv[i].toFixed(2) + "</td></tr>" +
      (m ? "<tr><td><b>Хэмжсэн v</b></td><td><b>" + m.v.toFixed(1) + " км/с</b></td></tr>" : "") + "</table><small><span style=\"color:#ffd166\">━</span> огторгуйн хурд · <span style=\"color:#f87171\">━</span> цацраг · <span style=\"color:#67e8f9\">━</span> хөндлөн</small>" + (H.mock ? MOCKNOTE : ""));
  }
  function build(Hd) {
    H = Hd; const n = H.n; P0 = new Float32Array(n * 3); V3 = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { e2t(H.X[i * 3], H.X[i * 3 + 1], H.X[i * 3 + 2], P0, i * 3); e2t(H.Vel[i * 3] * KPC, H.Vel[i * 3 + 1] * KPC, H.Vel[i * 3 + 2] * KPC, V3, i * 3); }
    st = dots(S, n, { pow: 0.6, ref: 10, gain: S.lo ? 1.9 : 1.3, min: 1.8, max: 16, fade: true });
    for (let i = 0; i < n; i++) { const c = SP.tempRGB(SP.bv2T(H.bv[i])), Mv = H.V[i] - 5 * Math.log10(H.d[i] / 10); st.set(i, P0[i * 3], P0[i * 3 + 1], P0[i * 3 + 2], c[0], c[1], c[2], 6.2 * Math.pow(10, -0.115 * Mv)); if (H.good[i] && H.d[i] < 75 && strIdx.length < NSTR) strIdx.push(i); }
    st.up();
    let list = NAMED.map(([hip, nm, grp]) => ({ i: H.hip.indexOf(hip), k: "h" + hip, n: nm, grp })).filter((s) => s.i >= 0);
    if (!list.length) list = Array.from({ length: 12 }, (_, q) => ({ i: q, k: "h" + H.hip[q], n: "Од " + (q + 1), grp: "" }));
    named = list.map((s) => { const c = SP.tempRGB(SP.bv2T(H.bv[s.i])); s.b = anchor(S, s.k, s.n, [P0[s.i * 3], P0[s.i * 3 + 1], P0[s.i * 3 + 2]], Math.max(0.5, H.d[s.i] * 0.03), "#" + new T.Color(c[0], c[1], c[2]).getHexString(), s.grp === "d" ? 7 : 4); return s; });
    const dip = named.filter((s) => s.grp === "d"); if (dip.length) { dipDir.set(0, 0, 0); for (const s of dip) dipDir.add(v1.set(P0[s.i * 3], P0[s.i * 3 + 1], P0[s.i * 3 + 2]).normalize()); dipDir.normalize(); }
    setEpoch(+X.p.t || 0); strk.l.visible = !!X.p.streak; select(X.p.star, false); if (sunView) lookFromSun(dipDir, 0); if (apx) showApex();
  }
  function measure(s) {
    const i = s.i, Bs = +X.p.base, r = A.rng(H.hip[i] * 7 + Bs), g = () => A.gss(r), sig = 0.02 * Math.SQRT2 / Bs;   // 20 mas-ын байрлалын алдаатай 2 эпох
    const pa = H.pmra[i] / 1000 + sig * g(), pd = H.pmde[i] / 1000 + sig * g(), plx = Math.max(0.5, H.plx[i] + H.epl[i] * g()), d = 1000 / plx, hasRv = Number.isFinite(H.rv[i]), rv = hasRv ? H.rv[i] + 0.8 * g() : 0;
    const mu = Math.hypot(pa, pd), vt = A.K474 * mu * d, ra = H.ra[i], de = H.de[i], ca = Math.cos(ra), sa = Math.sin(ra), cd = Math.cos(de), sd = Math.sin(de), va = A.K474 * pa * d, vd = A.K474 * pd * d;
    const uvw = A.eq2gal(rv * cd * ca - va * sa - vd * sd * ca, rv * cd * sa + va * ca - vd * sd * sa, rv * sd + vd * cd);
    return { mu, d, vt, rv, hasRv, v: Math.hypot(vt, rv), uvw };
  }
  function showApex() { const d = e2t(apx.vx / apx.v, apx.vy / apx.v, apx.vz / apx.v, tmp); apexArrow.set([0, 0, 0], [d[0] * 5, d[1] * 5, d[2] * 5]); apexArrow.obj.visible = true; apexPos.set(d[0] * 5.6, d[1] * 5.6, d[2] * 5.6); apexMark.show(true); }
  function conclude() {
    const dip = named.filter((s) => s.grp === "d" && meas.has(s.k)); if (dip.length < 5) return;
    const med = (k) => { const a = dip.map((s) => meas.get(s.k).uvw[k]).sort((p, q) => p - q); return a[a.length >> 1]; }, m = [med(0), med(1), med(2)], inG = [], out = [];
    for (const s of dip) { const u = meas.get(s.k).uvw; (Math.hypot(u[0] - m[0], u[1] - m[1], u[2] - m[2]) < 7 ? inG : out).push(s.n.replace(/ \(.*/, "")); }
    X.step(3); X.result("<b>Долоон бурхны " + dip.length + " одыг хэмжлээ.</b> " + inG.join(", ") + " — огторгуйн хурд нь бараг ижил: (U, V, W) ≈ (" + m.map((v) => sgn(v, 0)).join(", ") + ") км/с. Эдгээр нь нэг үүлнээс төрсөн <b>Их баавгайн хөдөлгөөнт бүлэг</b>-ийн гишүүд." +
      (out.length ? " Харин " + out.join(", ") + " өөр чиглэлд хөдөлж байгаа тул бүлгийн гишүүн биш — тиймээс ±100 мянган жилд шанаганы хэлбэр эвдэрнэ." : "") + " Хурдыг v<sub>t</sub> = 4.74·μ·d ба v = √(v<sub>t</sub>² + v<sub>r</sub>²)-ээр тооцов.");
  }
  loadBin("adx_hip", A.parseHip, () => A.mockHip()).then((Hd) => { if (!S.dead) build(Hd); });
  S.nav.onSelect = (b) => { if (b && named.some((s) => s.k === b.k)) { X.setParam("star", b.k); select(b.k, false); X.step(0); } };
  S.clock.text = () => (tk === 0 ? "Одоо үе (J1991.25)" : (tk > 0 ? "+" : "−") + fmt.num(Math.abs(Math.round(tk * 1000)), 6) + " жил");
  S.anim(() => { sun.show(S.V.camera.position.distanceTo(S.root.position) > 0.3); });
  return {
    goal: "Одод «хөдөлгөөнгүй» биш. <b>Hipparcos</b> дагуулын бодит каталогийн 8870 одыг жинхэнэ 3D байрлалд нь байрлуулж, цагийг ±100 000 жилээр гүйлгэн <b>Долоон бурхан</b> хэрхэн эвдрэхийг харна. Оддын хувийн хөдөлгөөн μ, зай d, цацраг хурд v<sub>r</sub>-ийг хэмжиж <b>огторгуйн хурд</b>, хамт хөдөлдөг бүлэг, <b>Нарны апекс</b>-ийг олно.",
    kit: ["Hipparcos каталог (V ≤ 6.5, 8870 од): байрлал, параллакс, хувийн хөдөлгөөн", "Pulkovo-гийн цацраг хурдны эмхэтгэл", "Астрометрийн 2 эпохын хэмжилт (20 mas алдаатай)", "Цагийн гүйлгүүр ±100 мянган жил", "Хурдны вектор задлагч (U, V, W)"],
    theory: "<b>Хувийн хөдөлгөөн</b> μ (″/жил) — од тэнгэрт шилжих өнцөг хурд. Зай d (пк) = 1000/π (mas)-тэй хамт <b>хөндлөн хурд</b>-ыг өгнө: v<sub>t</sub> = 4.74·μ·d (км/с).<br><b>Цацраг хурд</b> v<sub>r</sub>-ийг спектрийн шугамын Доплерийн шилжилтээс олно (+ бол холдож байна). <b>Огторгуйн хурд</b>: v = √(v<sub>t</sub>² + v<sub>r</sub>²).<br>Галактикийн бүрэлдэхүүн: U (төв рүү), V (эргэлтийн дагуу), W (хойд туйл руу). Нэг үүлнээс төрсөн одод ижил (U, V, W)-тэй — <b>хөдөлгөөнт бүлэг</b>.<br><b>Нарны апекс</b>: ойрын оддын дундаж хурдыг эсрэгээр авбал Нар тэдгээрийн дунд ≈ 18–20 км/с хурдтайгаар Геркулес–Лирийн зүг хөдөлж буй нь гарна.",
    safety: "Оддыг шулуун замаар, тогтмол хурдтай хөдөлгөв — ±100 мянган жилд зөв ойролцоолол (Галактикийг тойрох үе ≈ 230 сая жил). Цацраг хурд нь каталогт байхгүй одод (≈ 13%) зөвхөн хөндлөн хурдаараа шилжинэ. Параллакс нь 1 mas-аас бага оддыг 1000 пк-т байрлуулсан. Хурдны зураасны урт үзүүлэнгийн масштабтай.",
    steps: ["Нарнаас Долоон бурхныг харж байна. «Хугацаа» гүйлгүүрийг ±100 мянган жил рүү хөдөлгөж шанаганы хэлбэр хэрхэн өөрчлөгдөхийг ажигла.", "«Од» жагсаалтаас Мицарыг сонгож «Хэмжих» дар: μ, d, v_t, v_r, v бүртгэгдэнэ.", "Долоон бурхны бусад 6 одыг хэмжиж, U–V график дээр аль нь бөөгнөрч, аль нь тусдаа байгааг ол.", "5-аас дээш одыг хэмжсэний дараа гарах дүгнэлтийг унш: бүлгийн гишүүд аль вэ?", "«Нарны апекс» товчоор ойрын оддын дундаж хөдөлгөөнөөс Нарны хурд, чиглэлийг тооцоол.", "«Гаднаас харах» дарж W A S D-ээр оддын дундуур нис; Сириус, Арктур, Хунгийн 61-ийг хэмжиж харьцуул."],
    params: [
      { k: "star", n: "Од", opts: NAMED.map(([h, n]) => ["h" + h, n]), v: "h65378" },
      { k: "t", n: "Хугацаа", u: "мянган жил", min: -100, max: 100, step: 1, v: 0 },
      { k: "base", n: "Хоёр эпохын зай", opts: [[25, "25 жил"], [3, "3 жил"], [100, "100 жил"]], v: 25 },
      { k: "vec", n: "Хурдны вектор", bool: true, v: true },
      { k: "streak", n: "Ойрын оддын хөдөлгөөний зураас", bool: true, v: true },
    ],
    actions: [{ k: "meas", n: "Хэмжих", pri: true, icon: "plus" }, { k: "play", n: "Цагийг гүйлгэх", icon: "play" }, { k: "apex", n: "Нарны апекс", icon: "arrow" }, { k: "view", n: "Гаднаас харах", icon: "eye" }],
    chart: { x: "U, км/с (төв рүү)", y: "V, км/с (эргэлтийн дагуу)", type: "scatter", series: [{ n: "Долоон бурхан", c: "#f59e0b" }, { n: "Бусад од", c: "#2563eb" }, { n: "Ойрын оддын дундаж", c: "#e11d48" }] },
    cols: ["Од", "μ, ″/жил", "d, пк", "v_t, км/с", "v_r, км/с", "v, км/с", "U; V; W, км/с"],
    reset() { meas.clear(); play = 0; apx = null; sunView = true; apexArrow.obj.visible = false; apexMark.show(false); X.act("play", { n: "Цагийг гүйлгэх" }); X.act("view", { n: "Гаднаас харах" }); if (H) { setEpoch(+X.p.t || 0); select(X.p.star, false); lookFromSun(dipDir, 0); } else { lookFromSun(dipDir, 0); card(); } },
    onParam(k, v) {
      if (k === "t") { setEpoch(+v); if (Math.abs(+v) >= 50) X.step(0); } else if (k === "star") { select(v, true); X.step(1); } else if (k === "vec") drawSel(); else if (k === "streak") strk.l.visible = !!v;
    },
    onAction(k) {
      if (!H) { X.note("Каталог ачаалж байна — түр хүлээнэ үү."); return; }
      if (k === "play") { play = play ? 0 : 1; X.act("play", { n: play ? "Зогсоох" : "Цагийг гүйлгэх" }); return; }
      if (k === "view") { sunView = !sunView; X.act("view", { n: sunView ? "Гаднаас харах" : "Нарнаас харах" }); if (sunView) lookFromSun(sel ? sel.b.pos : dipDir, 1.2); else S.view({ pos: [38, 30, 62], target: [0, 4, -6] }, 1.2, true); X.step(5); return; }
      if (k === "apex") { apx = A.apex(H, 100, 80); if (!apx) return; showApex(); const u = apx.uvw;
        X.row(["Ойрын " + apx.n + " од (дундаж, эсрэг тэмдгээр)", "—", "≤ 100", "—", "—", +apx.v.toFixed(1), u.map((q) => sgn(q, 1)).join("; ")]); X.plot(2, +(-u[0]).toFixed(1), +(-u[1]).toFixed(1)); X.step(4);
        X.note("Нарны апекс: α = " + hmsStr(apx.ra) + ", δ = " + sgn(apx.de * R2D, 1) + "°, v☉ = " + apx.v.toFixed(1) + " км/с (" + apx.n + " одоор)"); return; }
      if (!sel) return; if (meas.has(sel.k + "/" + X.p.base)) { X.note(sel.n + " энэ суурьтай аль хэдийн хэмжигдсэн."); return; }
      const m = measure(sel); meas.set(sel.k, m); meas.set(sel.k + "/" + X.p.base, m);
      X.row([sel.n, +m.mu.toFixed(4), +m.d.toFixed(1), +m.vt.toFixed(1), m.hasRv ? +m.rv.toFixed(1) : "байхгүй", +m.v.toFixed(1), m.uvw.map((q) => sgn(q, 1)).join("; ")]); X.plot(sel.grp === "d" ? 0 : 1, +m.uvw[0].toFixed(1), +m.uvw[1].toFixed(1)); X.step(1); if ([...meas.keys()].filter((q) => !q.includes("/")).length >= 3) X.step(2); card(); conclude();
    },
    tick(dt) {
      if (play && H) { let t = tk + play * dt * 14; if (t > 100) { t = 100; play = -1; } else if (t < -100) { t = -100; play = 1; } setEpoch(t); slideT += dt; if (slideT > 0.2) { slideT = 0; X.setParam("t", Math.round(t)); } X.step(0); }
    },
    read() {
      if (!H || !sel) return [["Каталог", "ачаалж байна…"]]; const i = sel.i, p = sel.b.pos, d = p.length(), x = P0, v = V3, vv = v[i * 3] ** 2 + v[i * 3 + 1] ** 2 + v[i * 3 + 2] ** 2, tm = vv > 0 ? -(x[i * 3] * v[i * 3] + x[i * 3 + 1] * v[i * 3 + 1] + x[i * 3 + 2] * v[i * 3 + 2]) / vv : 0, dm = posAt(i, tm, v1).length();
      const a = named.find((s) => s.k === "h54061"), b = named.find((s) => s.k === "h67301"), ang = a && b ? Math.acos(clamp(v1.copy(a.b.pos).normalize().dot(v2.copy(b.b.pos).normalize()), -1, 1)) * R2D : NaN;
      return [["Эпох", (tk >= 0 ? "+" : "−") + fmt.num(Math.abs(tk), 3), "мянган жил"], ["Сонгосон", sel.n], ["Зай (энэ эпохт)", fmt.num(d, 4), "пк"], ["Харагдах хэмжээ V", (H.V[i] + 5 * Math.log10(d / H.d[i])).toFixed(2)], ["Хамгийн ойртох", fmt.num(dm, 3) + " пк, " + (tm >= 0 ? "+" : "−") + fmt.num(Math.abs(tm), 3) + " мян. жил"], ["Дубхе–Алькаид өнцөг", Number.isFinite(ang) ? ang.toFixed(1) : "—", "°"]];
    },
    snap: () => ({ t: tk, sel: sel ? sel.k : "", sv: sunView ? 1 : 0 }),
    load(s) { if (Number.isFinite(s.t)) { tk = clamp(s.t, -100, 100); if (H) setEpoch(tk); } if (typeof s.sel === "string" && NAMED.some(([h]) => "h" + h === s.sel) && H) select(s.sel, false); },
  };
} };

/* ======================= m02 — Спектрийн өгөгдөл боловсруулах =======================
   Урт ангархайт спектрографын 640×64 пикселийн ЗАГВАР кадрыг (ALG.specLab) 8 шатаар боловсруулна. Кадр = тооллын 3D рельеф.
   Загварын од: G2 V маягийн шингээлтийн шугамтай, v_r = +124 км/с (сурагчид нууц; дүгнэлтэд ил болно). */
function relief(S, nx, ny, dx, dz, parent) {
  const T = S.T, g = new T.BufferGeometry(), pos = new Float32Array(nx * ny * 3), col = new Float32Array(nx * ny * 3), idx = new Uint32Array((nx - 1) * (ny - 1) * 6);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 3; pos[k] = (i - (nx - 1) / 2) * dx; pos[k + 2] = (j - (ny - 1) / 2) * dz; }
  let q = 0; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx[q++] = a; idx[q++] = c; idx[q++] = b; idx[q++] = b; idx[q++] = c; idx[q++] = d; }
  g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("color", new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(idx, 1));
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); m.frustumCulled = false; (parent || S.root).add(m);
  return { m, g, pos, col, nx, ny, dx, dz, up() { g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; S.V.wake(); } };
}
function wlRGB(w, out, o = 0) {   // долгионы урт (Å) → ойролцоо өнгө (Bruton-ы алгоритм)
  const l = w / 10; let r = 0, g = 0, b = 0;
  if (l < 440) { r = (440 - l) / 60; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = (510 - l) / 20; } else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = (645 - l) / 65; } else r = 1;
  out[o] = 0.15 + 0.85 * r; out[o + 1] = 0.15 + 0.85 * g; out[o + 2] = 0.15 + 0.85 * b; return out;
}
const STG = ["Түүхий кадр", "Bias хассан", "Dark хассан", "Flat-д хуваасан", "Сансрын цацраг цэвэрлэсэн", "Тэнгэрийн фон хассан", "Спектр ялгасан", "Долгионы уртаар шаталсан", "Тасралтгүй спектрээр нормчилсон"];
const STGNOTE = ["Детектороос уншсан тоолол: суурь түвшин (bias ≈ 300), халуун пиксел, сансрын цацрагийн оргил, тэнгэрийн шугамын «нуруу» бүгд холилдсон.", "Тэг секундийн 5 кадрын дундаж (мастер bias)-ийг хасав: суурь түвшин 0 болов.", "Ижил хугацааны харанхуй кадрыг хасав: халуун пикселүүд арилав.", "Жигд гэрэлтүүлсэн кадрт хуваав: пикселийн мэдрэмжийн ялгаа, захын бүдгэрэлт, тоосны сүүдэр засагдав.", "3 экспозицийн медиан: нэг кадрт л туссан сансрын цацрагийн оргилууд алга болов.", "Одны мөрөөс хол мөрүүдийн медианыг багана бүрээс хасав: тэнгэрийн [O I], Na шугамын нуруу арилав.", "Одны мөрийг дагасан цонхон доторх тооллыг нэмж 1D спектр гаргав.", "He–Ne–Hg чийдэнгийн шугамуудын пикселийг олж λ(x) олон гишүүнтийг тааруулав.", "Тасралтгүй спектрийг 5-р эрэмбийн муруйгаар дөхөж хуваав: шугамын гүн, W-г шууд уншина."];
MODES.m02 = { title: "Спектрийн өгөгдөл боловсруулах", scene: { unit: 0, sky: false, sun: false, clock: { rate: 0, show: false }, fly: { k: 0.6, base: 20 }, nearMax: 0.2, extent: 500, seed: 5 }, make(S, X) {
  const T = S.T, NX = 640, NY = 64, DX = 0.25, DZ = 0.7, HMAX = 15, ZB = -(NY / 2) * DZ - 7;
  S.V.scene.background = new T.Color(0x02040a);
  const rl = relief(S, NX, NY, DX, DZ), sp1 = segs(S, NX, { strip: true, vc: true, opacity: 1, order: 7 }), base = segs(S, 2, { color: "#475569", opacity: 0.8 }), apl = [segs(S, NX / 4, { strip: true, color: "#22d3ee", opacity: 0.9, depthTest: false, order: 8 }), segs(S, NX / 4, { strip: true, color: "#22d3ee", opacity: 0.9, depthTest: false, order: 8 })], win = segs(S, 4, { color: "#ffd166", opacity: 0.9 });
  const border = S.line([[-80.5, 0, -22.8], [80.5, 0, -22.8], [80.5, 0, 22.8], [-80.5, 0, 22.8]], { closed: true, color: "#334155", opacity: 0.9 });
  const aFrame = anchor(S, "frame", "Детекторын кадр", [0, 3, 0], 30, "#94a3b8", 9), aSpec = anchor(S, "spec", "1D спектр", [0, 8, ZB], 26, "#e2e8f0", 6), aLine = anchor(S, "line", "Сонгосон шугам", [0, 6, ZB + 3], 7, "#ffd166", 5);
  const mk = { ha: S.mark(new T.Vector3(), "Hα", { color: "#fca5a5" }), na: S.mark(new T.Vector3(), "Na D", { color: "#fde68a" }), fe: S.mark(new T.Vector3(), "Fe I", { color: "#bbf7d0" }), s1: S.mark(new T.Vector3(), "тэнгэрийн [O I] 5577", { color: "#7dd3fc" }), s2: S.mark(new T.Vector3(), "[O I] 6300", { color: "#7dd3fc" }) };
  const eL = S.mark(new T.Vector3(-62, 0, 25), "5150 Å  ← долгионы урт →", { color: "#94a3b8" }), eR = S.mark(new T.Vector3(76, 0, 25), "6750 Å", { color: "#94a3b8" }), eS = S.mark(new T.Vector3(-70, 0, -25), "↕ ангархайн дагуу", { color: "#94a3b8" });
  let Lb = null, R = null, lastExp = -1, last = null, dirty = 0;
  const xOf = (px) => (px - (NX - 1) / 2) * DX, pxOf = (wl) => { if (!R) return 0; let b = 0; for (let x = 1; x < NX; x++) if (Math.abs(R.wl[x] - wl) < Math.abs(R.wl[b] - wl)) b = x; return b; };
  function compute() {
    const exp = +X.p.exp; if (!Lb || exp !== lastExp) { Lb = A.specLab({ exp, seed: 7 }); lastExp = exp; }
    R = Lb.run(+X.p.stage, +X.p.ap); draw();
  }
  function draw() {
    const view = X.p.view, F = view === "bias" ? Lb.rawBias : view === "flat" ? Lb.rawFlat : view === "arc" ? Lb.rawArc : R.F, smp = new Float32Array(Math.ceil(NX * NY / 7)); let m = 0; for (let i = 0; i < NX * NY; i += 7) smp[m++] = F[i]; smp.sort();
    const lo = smp[Math.floor(m * 0.02)], hi = Math.max(lo + 1e-6, smp[Math.floor(m * 0.9985)]), pos = rl.pos, col = rl.col;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, t = (F[k] - lo) / (hi - lo), tc = Math.max(0, Math.min(1.5, t)), g = i > 0 ? clamp(1 + 3 * (tc - Math.max(0, Math.min(1.5, (F[k - 1] - lo) / (hi - lo)))), 0.55, 1.35) : 1;
      pos[k * 3 + 1] = HMAX * tc; heat(Math.pow(Math.min(1, tc), 0.6), col, k * 3); col[k * 3] *= g; col[k * 3 + 1] *= g; col[k * 3 + 2] *= g; if (t > 1.5) { col[k * 3] = 1; col[k * 3 + 1] = 1; col[k * 3 + 2] = 1; } }
    rl.up();
    const obj = view === "obj", st = R.stage; sp1.l.visible = base.l.visible = obj; win.l.visible = obj; for (const a of apl) a.l.visible = obj && st >= 6;
    const y = R.norm || R.s; let s0 = 1e30, s1 = -1e30; for (let x = 4; x < NX - 4; x++) { if (y[x] < s0) s0 = y[x]; if (y[x] > s1) s1 = y[x]; } if (R.norm) { s0 = 0; s1 = 1.25; } else { s0 = Math.min(s0, 0); } const ky = 16 / Math.max(1e-9, s1 - s0);
    for (let x = 0; x < NX; x++) { sp1.set(x, xOf(x), 1 + ky * (clamp(y[x], s0, s1) - s0), ZB); if (st >= 7) wlRGB(R.wl[x], sp1.col, x * 3); else { sp1.col[x * 3] = 0.85; sp1.col[x * 3 + 1] = 0.9; sp1.col[x * 3 + 2] = 1; } } sp1.up();
    base.set(0, xOf(0), 1, ZB); base.set(1, xOf(NX - 1), 1, ZB); base.up();
    for (let q = 0; q < NX / 4; q++) { const x = q * 4, yc = A.polyval(R.tc, (x - 320) / 320); for (const [a, sg] of [[apl[0], -1], [apl[1], 1]]) a.set(q, xOf(x), 0.4, (yc + sg * (+X.p.ap + 0.5) - (NY - 1) / 2) * DZ); } apl[0].up(); apl[1].up();
    const Ls = A.SLINES[X.p.line], px = pxOf(Ls.lab * (st >= 7 ? 1 + Lb.vr / A.CKM : 1)), x0 = xOf(pxOf(Ls.lab - Ls.hw - 4)), x1 = xOf(pxOf(Ls.lab + Ls.hw + 8));
    win.set(0, x0, 0, ZB); win.set(1, x0, 18, ZB); win.set(2, x1, 0, ZB); win.set(3, x1, 18, ZB); win.up(); aLine.pos.set(xOf(px), 7, ZB + 2);
    for (const [k, wl] of [["ha", 6562.8], ["na", 5892.5], ["fe", 5269.5]]) { mk[k].pos.set(xOf(pxOf(wl)), 19.5, ZB); mk[k].show(obj); }
    for (const [k, wl] of [["s1", 5577.34], ["s2", 6300.3]]) { mk[k].pos.set(xOf(pxOf(wl)), obj && st < 5 ? HMAX * 0.5 + 3 : 3, 26); mk[k].show(obj && st < 5); }
    plot(); card();
  }
  function plot() {
    const Ls = A.SLINES[X.p.line], y = R.norm || R.s, pts = [], q = Lb.measure(R, X.p.line); last = q; const c0 = q ? q.lc0 : Ls.lab;
    for (let x = 0; x < NX; x++) if (Math.abs(R.wl[x] - c0) < 75) pts.push([+R.wl[x].toFixed(2), +y[x].toFixed(R.norm ? 4 : 1)]);
    X.chartCfg({ x: (R.stage >= 7 ? "Долгионы урт λ, Å" : "λ (тойм шатлал), Å"), y: R.norm ? "Харьцангуй урсгал" : R.stage >= 6 ? "Тоолол (цонхны нийлбэр), e⁻" : "Тоолол (нэг мөр), e⁻" });
    X.plotSet(0, pts); X.plotSet(1, q ? [[+(c0 - 70).toFixed(1), +A.polyval(q.cont, -70).toFixed(R.norm ? 4 : 1)], [+(c0 + 70).toFixed(1), +A.polyval(q.cont, 70).toFixed(R.norm ? 4 : 1)]] : []);
  }
  function card() {
    const st = R.stage, v = X.p.view;
    S.card("<h5>" + (v === "obj" ? st + ". " + STG[st] : v === "bias" ? "Bias кадр (0 с)" : v === "flat" ? "Flat кадр (жигд чийдэн)" : "Нуман чийдэн (Ne + Hg)") + "</h5><small>" + (v === "obj" ? STGNOTE[st] : v === "bias" ? "Гэрэлгүй, 0 секундийн уншилт: электроникийн суурь түвшин ба уншилтын шуугиан (≈ 4 e⁻)." : v === "flat" ? "Жигд цагаан гэрэл: пикселийн мэдрэмж, ангархайн дагуух бүдгэрэлт, интерференцийн зураас, тоосны сүүдэр харагдана." : "Лабораторийн мэдэгдэж буй долгионы урттай 26 шугам — пикселийг ангстрем рүү хөрвүүлэх «шугам».") + "</small>" +
      (v === "obj" && st >= 7 ? "<table><tr><td>Таньсан шугам</td><td>" + R.nArc + "</td></tr><tr><td>Тааруулгын RMS</td><td>" + (Number.isFinite(R.rms) ? R.rms.toFixed(3) + " Å" : "—") + "</td></tr></table>" : "") + "<small style=\"color:#fca5a5\">ЗАГВАР өгөгдөл: кадрыг физик загвараар үүсгэсэн.</small>");
  }
  return {
    goal: "Дуранд холбосон спектрографын <b>түүхий 2D кадр</b>-ыг шинжлэх ухааны <b>шаталсан 1D спектр</b> болгох бүх шатыг өөрөө гүйцэтгэнэ: bias, dark, flat, сансрын цацраг, тэнгэрийн фон, ялгалт, долгионы уртын шаталбар, нормчлол. Шат бүрийн дараа шугамын долгионы урт, цацраг хурд, эквивалент өргөнийг хэмжиж <b>алдаа хэрхэн багасахыг</b> тоогоор харна.",
    kit: ["Урт ангархайт спектрограф, 640×64 пикселийн CCD (2.5 Å/пиксел)", "Bias, dark, flat шалгалт тохируулгын кадрууд", "Ne + Hg нуман чийдэн (NIST-ийн 26 шугам)", "3 удаагийн экспозиц", "Шугам хэмжигч: төв, эквивалент өргөн, SNR"],
    theory: "CCD-ийн пиксел бүрийн тоолол: <b>N = bias + dark·t + flat·(од + тэнгэр)·t + шуугиан</b>. Боловсруулалт энэ тэгшитгэлийг «буцааж» бодно: (N − bias − dark)/flat − тэнгэр.<br><b>Ялгалт</b>: одны мөрийг дагасан ±a пикселийн цонхны нийлбэр. Цонх нарийн бол гэрэл алдана, өргөн бол тэнгэр, уншилтын шуугиан нэмэгдэнэ — SNR хамгийн их байх a бий.<br><b>Долгионы урт</b>: чийдэнгийн шугамуудын пиксел x<sub>i</sub> ба лабораторийн λ<sub>i</sub>-аар λ(x) = c₀ + c₁x + c₂x² + c₃x³-ийг хамгийн бага квадратаар тааруулна.<br><b>Цацраг хурд</b>: v<sub>r</sub> = c·(λ − λ₀)/λ₀. <b>Эквивалент өргөн</b>: W = ∫(1 − F/F<sub>c</sub>)dλ — шугам «идсэн» гэрлийн хэмжээ (Å).",
    safety: "Кадр нь бодит ажиглалт биш, физик загвараар үүсгэсэн ЗАГВАР өгөгдөл (Пуассоны шуугиан, уншилтын шуугиан 4.2 e⁻, 46 халуун пиксел, сансрын цацраг). Чийдэн, тэнгэрийн шугамын долгионы урт бодит (NIST; Osterbrock 1996), одны шугамын өргөн Нарныхтай ойролцоо загвар. Рельефийн өндөр тооллын 2–99.85 хувийн хооронд шугаман, үүнээс өндөр оргилыг тайрсан.",
    steps: ["Түүхий кадрын рельеф дээгүүр нис: одны мөр (урт нуруу), тэнгэрийн шугам (хөндлөн нуруу), сансрын цацраг (цагаан оргил)-ийг ол.", "«Шугам хэмжих» дарж түүхий кадраас Hα-г хэмж — эхний (буруу) утгыг бүртгэ.", "«Дараагийн шат» товчоор нэг нэг шат ахиж, рельеф хэрхэн цэвэрших, график хэрхэн өөрчлөгдөхийг ажигла.", "«Харах кадр»-аас bias, flat, нуман чийдэнгийн кадрыг үзэж тус бүр юуг засдагийг тайлбарла.", "7, 8-р шатанд дахин хэмжиж цацраг хурд зөв гарч буйг шалга; Na D, Fe I шугамд давт.", "Ялгах цонхны хагас өргөн, экспозицийн хугацааг өөрчилж SNR хамгийн их байх нөхцөлийг ол."],
    params: [
      { k: "stage", n: "Боловсруулалтын шат", u: "", min: 0, max: 8, step: 1, v: 0 },
      { k: "line", n: "Шугам", opts: [["ha", "Hα 6562.80 Å"], ["na", "Na D 5892.50 Å (хос)"], ["fe", "Fe I 5269.54 Å"]], v: "ha" },
      { k: "view", n: "Харах кадр", opts: [["obj", "Одны кадр"], ["bias", "Bias"], ["flat", "Flat"], ["arc", "Нуман чийдэн"]], v: "obj" },
      { k: "ap", n: "Ялгах цонхны хагас өргөн", u: "пиксел", min: 1, max: 14, step: 1, v: 5 },
      { k: "exp", n: "Экспозиц", u: "с", min: 30, max: 900, step: 30, v: 300 },
    ],
    actions: [{ k: "meas", n: "Шугам хэмжих", pri: true, icon: "plus" }, { k: "next", n: "Дараагийн шат", icon: "play" }, { k: "top", n: "Дээрээс харах", icon: "eye" }],
    chart: { x: "λ, Å", y: "Тоолол", type: "line", series: [{ n: "Спектр", c: "#2563eb" }, { n: "Тасралтгүй спектр", c: "#f59e0b" }] },
    cols: ["Шат", "Шугам", "λ хэмжсэн, Å", "v_r, км/с", "W, Å (загварт)", "SNR"],
    reset() { dirty = 0; compute(); S.frame({ center: [0, 6, -6], w: 176, h: 62, dir: [0.05, 0.62, 1] }); },
    onParam(k) { if (k === "exp") dirty = 0.12; else { dirty = 0; compute(); } if (k === "view") X.step(3); if (k === "ap" || k === "exp") X.step(5); },
    tick(dt) { if (dirty > 0) { dirty -= dt; if (dirty <= 0) compute(); } },
    onAction(k) {
      if (dirty > 0) { dirty = 0; compute(); }
      if (k === "top") { S.view({ pos: [0, 150, 0.5], target: [0, 0, 0] }, 1); return; }
      if (k === "next") { const s = +X.p.stage; if (s >= 8) { X.note("Бүх шат дууссан — одоо шугамуудаа хэмж."); return; } if (X.p.view !== "obj") X.setParam("view", "obj"); X.setParam("stage", s + 1); compute(); X.step(2); X.note((s + 1) + ". " + STG[s + 1]); return; }
      if (X.p.view !== "obj") { X.setParam("view", "obj"); compute(); }
      const q = last; if (!q) { X.note("Энэ шатанд шугам олдсонгүй."); return; }
      X.row([R.stage + ". " + STG[R.stage], q.n, +q.lc.toFixed(2), +q.v.toFixed(0), q.ew.toFixed(2) + " (" + q.ewT.toFixed(2) + ")", +q.snr.toFixed(0)]); X.step(1); if (R.stage >= 7) X.step(4);
      const rows = X.rows || []; if (R.stage >= 7 && rows.length >= 2) { const f = rows[0];
        X.result("<b>" + esc(q.n) + "</b>: бүрэн боловсруулсан спектрээс v<sub>r</sub> = <b>" + sgn(q.v, 0) + " км/с</b>, W = " + q.ew.toFixed(2) + " Å (загварын жинхэнэ утга: +" + Lb.vr + " км/с, " + q.ewT.toFixed(2) + " Å). Эхний мөрд («" + esc(String(f[0])) + "») " + esc(String(f[1])) + "-ийн хурд " + esc(String(f[3])) + " км/с гэж гарч байв — долгионы уртын шаталбаргүй (тойм шатлал 4–7 Å зөрдөг) бол хурд хэдэн зуун км/с-ээр буруу гарна. Тэнгэрийн фоныг хасаагүй үед Na D шугамыг хотын гэрлийн Na ялгарал «дүүргэж» W-г багасгадаг. Шаталбарын RMS " + (Number.isFinite(R.rms) ? R.rms.toFixed(3) : "—") + " Å нь ≈ " + (Number.isFinite(R.rms) ? (R.rms / 6563 * A.CKM).toFixed(1) : "—") + " км/с-ийн системтэй алдаатай тэнцэнэ."); }
    },
    read() { if (!R) return []; const q = last; let pk = 0; for (let i = 0; i < NX * NY; i += 3) if (R.F[i] > pk) pk = R.F[i];
      return [["Шат", R.stage + " / 8"], ["Экспозиц", X.p.exp + " с × " + (R.stage >= 4 ? 3 : 1)], ["Кадрын оргил", fmt.num(pk, 4), "e⁻"], ["Шугамын төв", q ? q.lc.toFixed(2) : "—", "Å"], ["v_r", q ? sgn(q.v, 0) : "—", "км/с"], ["W", q ? q.ew.toFixed(2) : "—", "Å"], ["SNR (пиксел тутам)", q ? q.snr.toFixed(0) : "—"]]; },
    snap: () => ({}), load() {},
  };
} };

/* ======================= m03 — Сансрын зураг боловсруулах =======================
   Лавлах («жинхэнэ тэнгэр») зураг: static/space/img_*.webp — NASA/ESA/STScI-ийн нийтийн өмчийн зураг (CREDITS.md). Түүнээс ALG.imgLab «түүхий» кадрууд үүсгэнэ:
   Пуассоны шуугиан, уншилтын шуугиан 5 e⁻, тэнгэрийн фон 20 e⁻, халуун пиксел, сансрын цацраг, захын бүдгэрэлт + тоосны сүүдэр (flat), PSF σ = 1.3 пиксел. Кадрын шуугиан — ЗАГВАР. */
const IMGS = [["img_m51", "Эргүүлэг галактик M51 (Хаббл)"], ["img_orion", "Орионы мананцар M42 (Spitzer + Хаббл)"], ["img_crab", "Хавчны мананцар M1 (Хаббл)"], ["img_pillars", "«Бүтээлийн багана» M16 (Хаббл)"], ["img_carina", "Карина мананцар (JWST)"], ["img_m31", "Андромеда M31 (GALEX)"]];
MODES.m03 = { title: "Сансрын зураг боловсруулах", scene: { unit: 0, sky: false, sun: false, clock: { rate: 0, show: false }, fly: { k: 0.6, base: 25 }, nearMax: 0.2, extent: 600, seed: 8 }, make(S, X) {
  const T = S.T, W = S.lo ? 128 : 160, HK = 8, NL = 8, SE = 110;
  S.V.scene.background = new T.Color(0x02040a);
  const rl = relief(S, W, W, 1, 1), layers = [], truths = {}, labs = {}; let Lb = null, cur = null, St = null, disp = null, stat = null, stat1 = null, key1 = "", seed = 1, yT = [], errNow = 0, mock = false, dirty = 0;
  const TINT = [[1, 0.25, 0.2], [0.3, 1, 0.35], [0.3, 0.5, 1]], FN = ["R шүүлтүүр", "G шүүлтүүр", "B шүүлтүүр"];
  for (let k = 0; k < NL; k++) { const g = new T.BufferGeometry(), h = W / 2; g.setAttribute("position", new T.BufferAttribute(new Float32Array([-h, 0, -h, h, 0, -h, -h, 0, h, h, 0, h]), 3)); g.setAttribute("uv", new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2)); g.setIndex([0, 2, 1, 1, 2, 3]);
    const data = new Uint8Array(W * W * 4), tx = new T.DataTexture(data, W, W, T.RGBAFormat); tx.colorSpace = T.SRGBColorSpace; tx.magFilter = T.NearestFilter; tx.minFilter = T.LinearFilter; tx.needsUpdate = true; S.onDispose(() => { tx.dispose(); g.dispose(); });
    const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0.9, side: T.DoubleSide, depthWrite: false })); m.renderOrder = 4 + k; m.frustumCulled = false; S.root.add(m); const frame = S.line([[-h, 0, -h], [h, 0, -h], [h, 0, h], [-h, 0, h]], { closed: true, color: ["#f87171", "#4ade80", "#60a5fa"][k % 3], opacity: 0.8, parent: m });
    layers.push({ m, tx, data, y: 0, mark: S.mark(new T.Vector3(), "", { color: ["#fca5a5", "#86efac", "#93c5fd"][k % 3] }) }); }
  const aImg = anchor(S, "img", "Боловсруулсан зураг (фотоны рельеф)", [0, 4, 0], 42, "#e2e8f0", 9), aStk = anchor(S, "stk", "Түүхий кадрын давхарга", [0, 60, 0], 40, "#93c5fd", 6);
  const mRes = S.mark(new T.Vector3(W / 2 + 12, 3, W / 2), "", { color: "#ffd166" });
  const stretch = (v, mode) => (mode === "lin" ? v : mode === "asinh" ? Math.asinh(v * 4) / Math.asinh(4) : Math.log10(1 + 99 * v) / 2);
  function setTruth(name, Tm, isMock) { truths[name] = Tm; labs[name] = A.imgLab(Tm, W, W, { seed, S: SE }); labs[name].mock = isMock; }
  function ensure(name) {
    if (labs[name]) return; setTruth(name, A.mockImage(W, W, 3 + IMGS.findIndex((q) => q[0] === name)), true);
    SP.loadImg(name).then((im) => { if (S.dead) return; const cv = document.createElement("canvas"); cv.width = cv.height = W; const c = cv.getContext("2d", { willReadFrequently: true }), s = Math.min(im.width, im.height); c.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, W, W);
      const d = c.getImageData(0, 0, W, W).data, Tm = new Float32Array(W * W * 3); for (let i = 0; i < W * W; i++) for (let q = 0; q < 3; q++) Tm[i * 3 + q] = Math.pow(d[i * 4 + q] / 255, 2.2); setTruth(name, Tm, false); if (cur === name) { cur = null; recompute(); } }).catch(() => {});
  }
  function recompute() {
    const name = X.p.img; ensure(name); Lb = labs[name]; cur = name; mock = !!Lb.mock; const N = +X.p.n, me = X.p.method, ca = !!X.p.calib;
    St = Lb.stack(N, me, ca); stat = Lb.stats(St, N, ca); const k1 = name + "/" + ca + "/" + seed + "/" + mock; if (k1 !== key1) { key1 = k1; stat1 = Lb.stats(Lb.stack(1, "mean", ca), 1, ca); }
    let img = Float32Array.from(St, (v) => v / SE); const it = +X.p.rl; if (it > 0) img = Lb.rl(img, it); errNow = Lb.sharp(img); disp = img; draw();
  }
  function draw() {
    if (!disp) return; const mode = X.p.stretch, ch = X.p.chan, pos = rl.pos, col = rl.col, ci = ch === "r" ? 0 : ch === "g" ? 1 : ch === "b" ? 2 : -1;
    for (let i = 0; i < W * W; i++) { let r = Math.max(0, disp[i * 3]), g = Math.max(0, disp[i * 3 + 1]), b = Math.max(0, disp[i * 3 + 2]); if (ci >= 0) { const v = disp[i * 3 + ci] > 0 ? disp[i * 3 + ci] : 0; r = v * TINT[ci][0]; g = v * TINT[ci][1]; b = v * TINT[ci][2]; }
      const lum = ci >= 0 ? Math.max(0, disp[i * 3 + ci]) : (r + g + b) / 3, sl = stretch(Math.min(lum, 4), mode), k = lum > 1e-6 ? sl / lum : 0; pos[i * 3 + 1] = HK * Math.min(sl, 1.6);
      col[i * 3] = Math.pow(Math.min(1, r * k), 2.2); col[i * 3 + 1] = Math.pow(Math.min(1, g * k), 2.2); col[i * 3 + 2] = Math.pow(Math.min(1, b * k), 2.2); }
    rl.up();
    const N = +X.p.n, nl = Math.min(N, NL), ped = Lb.SKY + Lb.DARK;
    layers.forEach((Ly, k) => { const on = k < nl && !!X.p.layers; Ly.m.visible = on; Ly.mark.show(on); if (!on) return; const F = Lb.frame(k), c = k % 3, d = Ly.data;
      for (let i = 0; i < W * W; i++) { const v = Math.max(0, (F[i * 3 + c] - ped) / SE), s = Math.min(1, stretch(Math.min(v, 4), mode)) * 255; d[i * 4] = s * TINT[c][0]; d[i * 4 + 1] = s * TINT[c][1]; d[i * 4 + 2] = s * TINT[c][2]; d[i * 4 + 3] = 255; }
      Ly.tx.needsUpdate = true; Ly.mark.set("Кадр " + (k + 1) + " · " + FN[c]); yT[k] = 54 + k * 7; });
    aStk.pos.set(0, 54 + nl * 3.5, 0); mRes.set((N > 1 ? N + " кадрын нийлбэр" : "Ганц кадр") + " · SNR " + stat.snr.toFixed(1)); card(); S.V.wake();
  }
  function card() {
    const nm = IMGS.find((q) => q[0] === X.p.img) || IMGS[0], N = +X.p.n;
    S.card("<h5>" + esc(nm[1]) + "</h5><table><tr><td>Кадрын тоо N</td><td>" + N + (N > NL ? " (дээд " + NL + "-г үзүүлэв)" : "") + "</td></tr><tr><td>Дохио (объект)</td><td>" + stat.sig.toFixed(1) + " e⁻/пиксел</td></tr><tr><td>Үлдэгдэл шуугиан</td><td>" + stat.rms.toFixed(2) + " e⁻</td></tr><tr><td><b>SNR</b></td><td><b>" + stat.snr.toFixed(2) + "</b></td></tr><tr><td>Ганц кадрын SNR</td><td>" + stat1.snr.toFixed(2) + "</td></tr><tr><td>Өсөлт / √N</td><td>" + (stat.snr / stat1.snr).toFixed(2) + " / " + Math.sqrt(N).toFixed(2) + "</td></tr><tr><td>Сансрын цацрагийн ул мөр</td><td>" + stat.cr + " пиксел</td></tr><tr><td>Лавлахаас зөрөх RMS</td><td>" + errNow.toFixed(4) + "</td></tr></table>" +
      (mock ? "<small style=\"color:#fca5a5\">Зураг ачаалж байна / ачаалагдсангүй — ЗАГВАР галактик.</small>" : "<small>Лавлах зураг: NASA/ESA/STScI. Кадрын шуугиан — загвар.</small>"));
  }
  const rowOf = () => [+X.p.n, X.p.method === "mean" ? "дундаж" : X.p.method === "median" ? "медиан" : "σ-таслалт", X.p.calib ? "тийм" : "үгүй", +stat.snr.toFixed(2), stat.cr, +X.p.rl, +errNow.toFixed(4)];
  function record() { X.row(rowOf()); X.plot(!X.p.calib ? 2 : X.p.method === "mean" ? 1 : 0, +Math.sqrt(+X.p.n).toFixed(3), +stat.snr.toFixed(2)); X.step(1); conclude(); }
  function conclude() {
    const rows = (X.rows || []).filter((r) => r[2] === "тийм" && r[1] !== "дундаж" && +r[5] === 0); if (rows.length < 4) return; const f = linfit(rows.map((r) => [Math.log10(+r[0]), Math.log10(Math.max(1e-6, +r[3]))])); if (!f) return;
    X.step(3); X.result("<b>SNR ∝ N<sup>" + f.k.toFixed(2) + "</sup></b> (" + rows.length + " хэмжилтээр; онол: N<sup>0.50</sup>). Кадр бүрийн санамсаргүй шуугиан бие биеэ хааж, N кадрын дундаж шуугиан √N дахин буурдаг. Харин <b>тогтмол хэв</b> (халуун пиксел, захын бүдгэрэлт, тоос) дундажлахад арилдаггүй тул dark/flat тохируулгагүй бол SNR өсөхөө больдог. Энгийн дундаж сансрын цацрагийн ул мөрийг үлдээдэг, медиан/σ-таслалт арилгадаг. Задлалт (Ричардсон–Люси) нарийн хэсгийг сэргээх боловч шуугианыг ч өсгөнө — тиймээс эхлээд олон кадр хэрэгтэй.");
  }
  return {
    goal: "Дурангийн камер нэг кадрт цөөн фотон бүртгэдэг тул түүхий зураг шуугиантай, сансрын цацрагийн ул мөр, халуун пикселтэй байдаг. NASA-гийн бодит зургийг «жинхэнэ тэнгэр» болгон авч, түүнээс үүсгэсэн <b>түүхий кадруудыг давхарлах</b>, dark/flat-аар тохируулах, RGB нэгтгэх, сунгах, задлах шатуудыг гүйцэтгэж <b>SNR ∝ √N</b> хуулийг өөрийн хэмжилтээр гаргана.",
    kit: ["NASA/ESA/STScI-ийн 6 зураг (лавлах тэнгэр)", "CCD камерын загвар: 110 e⁻/кадр, уншилтын шуугиан 5 e⁻, тэнгэрийн фон 20 e⁻", "R, G, B шүүлтүүрийн кадрууд (N ≤ 32)", "Мастер dark ба flat", "Давхарлагч: дундаж / медиан / σ-таслалт", "Ричардсон–Люсийн задлалт (PSF σ = 1.3 пиксел)"],
    theory: "Фотон тоолох нь <b>Пуассоны</b> процесс: N фотоны шуугиан √N. Нэг пикселийн SNR = S / √(S + тэнгэр + dark + R²), R — уншилтын шуугиан.<br>N кадрыг дундажлахад дохио хэвээр, санамсаргүй шуугиан √N дахин буурна: <b>SNR<sub>N</sub> = √N · SNR₁</b>.<br><b>Тохируулга</b>: (түүхий − dark) / flat. Dark — халуун пиксел, flat — мэдрэмжийн жигд бус байдлыг арилгана.<br><b>Медиан / σ-таслалт</b> нь нэг кадрт л тохиолдсон гажиг (сансрын цацраг, дагуул)-ийг хаядаг.<br><b>Сунгалт</b> (asinh, log) нь тод цөм, бүдэг захыг зэрэг харуулна; <b>задлалт</b> нь агаар мандал, оптикийн бүдгэрүүлэлтийг (PSF) буцаана.",
    safety: "Кадрууд жинхэнэ түүхий өгөгдөл биш: бодит зургаас шуугианы физик загвараар үүсгэсэн ЗАГВАР. SNR-ийг объектын хамгийн тод 25% пиксел дээр, лавлах (шуугиангүй) зурагтай харьцуулж тооцов — жинхэнэ ажиглалтад лавлах байхгүй тул хоёр хагас давхарлалтын зөрүүг ашигладаг. Рельефийн өндөр = сунгасан гэрэлтэлт.",
    steps: ["Дээр хөвж буй улаан, ногоон, цэнхэр хүрээтэй давхарга бүр нэг шүүлтүүрийн түүхий кадр. Дундуур нь нисэж цагаан зураас (сансрын цацраг), цэг (халуун пиксел)-ийг ол.", "N = 1 болгож «Хэмжих» дар, дараа нь N-ийг 2, 4, 8, 16, 32 болгож тус бүрд хэмж (эсвэл «Цувралаар хэмжих»).", "Аргыг «энгийн дундаж» болгож сансрын цацрагийн ул мөрийн тоо, SNR хэрхэн муудахыг харьцуул.", "Dark/flat тохируулгыг унтрааж давт: SNR яагаад өсөхөө болив?", "Сунгалтыг шугаман ↔ asinh ↔ log болгож бүдэг хэсэг хэрхэн ил гарахыг ажигла; сувгийг R, G, B-ээр тусад нь үз.", "Задлалтын давталтыг нэмж «лавлахаас зөрөх RMS» хамгийн бага байх утгыг ол."],
    params: [
      { k: "img", n: "Объект", opts: IMGS, v: "img_m51" },
      { k: "n", n: "Кадрын тоо N", u: "", min: 1, max: 32, step: 1, v: 8 },
      { k: "method", n: "Давхарлах арга", opts: [["clip", "σ-таслалттай дундаж"], ["median", "Медиан"], ["mean", "Энгийн дундаж"]], v: "clip" },
      { k: "calib", n: "Dark / flat тохируулга", bool: true, v: true },
      { k: "stretch", n: "Сунгалт", opts: [["asinh", "asinh"], ["lin", "Шугаман"], ["log", "Логарифм"]], v: "asinh" },
      { k: "chan", n: "Суваг", opts: [["rgb", "RGB нэгтгэсэн"], ["r", "R"], ["g", "G"], ["b", "B"]], v: "rgb" },
      { k: "rl", n: "Задлалтын давталт", u: "", min: 0, max: 12, step: 1, v: 0 },
      { k: "layers", n: "Түүхий кадрын давхарга", bool: true, v: true },
    ],
    actions: [{ k: "meas", n: "Хэмжих", pri: true, icon: "plus" }, { k: "sweep", n: "Цувралаар хэмжих (N = 1…32)", icon: "play" }, { k: "new", n: "Шинэ кадрууд авах", icon: "shuffle" }],
    chart: { x: "√N", y: "SNR", type: "scatter", fit: true, series: [{ n: "Тохируулсан, медиан/σ-таслалт", c: "#16a34a" }, { n: "Тохируулсан, энгийн дундаж", c: "#f59e0b" }, { n: "Тохируулгагүй", c: "#e11d48" }] },
    cols: ["N", "Арга", "Dark/flat", "SNR", "Цацрагийн ул мөр, пиксел", "Задлалт", "RMS зөрүү"],
    reset() { dirty = 0; seed = 1; for (const k of Object.keys(labs)) labs[k].reseed(seed); key1 = ""; recompute(); layers.forEach((Ly, k) => { Ly.y = yT[k] || 54; Ly.m.position.y = Ly.y; }); S.frame({ center: [8, 44, 0], w: 280, h: 190, dir: [0.4, 0.36, 1] }); },
    onParam(k) { if (k === "stretch" || k === "chan" || k === "layers") { draw(); X.step(k === "layers" ? 0 : 4); } else { if (k === "n" || k === "rl") dirty = 0.12; else { dirty = 0; recompute(); } if (k === "method") X.step(2); if (k === "calib") X.step(3); if (k === "rl") X.step(5); } },
    onAction(k) {
      if (dirty > 0) { dirty = 0; recompute(); }
      if (k === "new") { seed++; for (const q of Object.keys(labs)) labs[q].reseed(seed); key1 = ""; recompute(); X.note("Шинэ шуугиантай кадрууд (" + seed + "-р цуврал)"); return; }
      if (k === "sweep") { const n0 = +X.p.n; for (const n of [1, 2, 4, 8, 16, 32]) { X.setParam("n", n); recompute(); record(); } X.setParam("n", n0); recompute(); return; }
      record();
    },
    tick(dt) { if (dirty > 0) { dirty -= dt; if (dirty <= 0) recompute(); } let mv = false; layers.forEach((Ly, k) => { if (!Ly.m.visible) return; const ty = yT[k] || 54; if (Math.abs(Ly.y - ty) > 0.01) { Ly.y += (ty - Ly.y) * Math.min(1, dt * 5); mv = true; } Ly.m.position.y = Ly.y; Ly.mark.pos.set(W / 2 + 10, Ly.y, W / 2); }); if (mv) S.V.wake(); },
    read() { if (!stat) return []; const N = +X.p.n; return [["Кадр N", N], ["Нийт экспозиц", fmt.num(N * 120, 4), "с"], ["SNR", stat.snr.toFixed(2)], ["SNR / SNR₁", (stat.snr / stat1.snr).toFixed(2), "(√N = " + Math.sqrt(N).toFixed(2) + ")"], ["Цацрагийн ул мөр", stat.cr, "пиксел"], ["RMS зөрүү", errNow.toFixed(4)]]; },
    snap: () => ({ seed }), load(s) { if (Number.isInteger(s.seed) && s.seed > 0 && s.seed < 1e6 && s.seed !== seed) { seed = s.seed; for (const q of Object.keys(labs)) labs[q].reseed(seed); key1 = ""; recompute(); } },
  };
} };

/* ======================= m04 — Галактикийн өгөгдлийн шинжилгээ =======================
   Өгөгдөл: SDSS DR10-ийн спектрийн галактикууд, δ = 26.2°…29.4°, α = 115°…255° зүсэлт (35 913 галактик) — Tempel et al. 2014, A&A 566, A1 (VizieR J/A+A/566/A1):
   α, δ, z, r, k+e засвартай M_g − M_r, M_r, бүлгийн гишүүний тоо. Зай: хамт хөдлөх зай, хавтгай ΛCDM (H₀ = 70 км/с/Мпк, Ω_m = 0.3).
   Бөөгнөрлийн төв ба z: Struble & Rood 1999 (ApJS 125, 35) — Coma A1656 (194.95°, +27.98°, 0.0231), A1795 (207.22°, +26.59°, 0.0625), A2065 (230.62°, +27.71°, 0.0726), A2142 (239.58°, +27.23°, 0.0909). */
const GCL = [["coma", "Вероникийн үсний бөөгнөрөл (Coma)", 194.95, 27.98, 0.0231], ["a1795", "Абелл 1795", 207.22, 26.59, 0.0625], ["a2065", "Умард титмийн бөөгнөрөл (A2065)", 230.62, 27.71, 0.0726], ["a2142", "Абелл 2142", 239.58, 27.23, 0.0909]];
const GSMP = { all: "Бүх галактик", red: "Улаан дараалал", blue: "Цэнхэр үүл", dense: "Бүлэг, бөөгнөрлийн гишүүд (N ≥ 10)", iso: "Ганц галактик" };
MODES.m04 = { title: "Галактикийн өгөгдлийн шинжилгээ", scene: { unit: 3.0857e22, sky: false, sun: false, clock: { rate: 0, show: false }, fly: { k: 0.8, base: 60 }, extent: 2500, seed: 12 }, make(S, X) {
  const T = S.T, ZLO = 0.01, ZHI = 0.12; S.V.scene.background = new T.Color(0x000004);
  let G = null, pts = null, step = 1, pend = null, selCl = GCL[0][0], r0ring = null; const xiRes = {}, cls = {}, cp = cardPlus(S, 226, 150), tv = new T.Vector3(), tv0 = new T.Vector3();
  const mw = anchor(S, "mw", "Сүүн зам (бид)", [0, 0, 0], 14, "#fde68a", 9);
  const isRed = (i) => G.col[i] > +X.p.cut - 0.03 * (G.Mr[i] + 20);
  const inS = (i, s) => (s === "all" ? true : s === "red" ? isRed(i) : s === "blue" ? !isRed(i) : s === "dense" ? G.ng[i] >= 10 : G.ng[i] <= 1);
  function recolor() {
    if (!G) return; const s = X.p.sample, env = X.p.color === "env"; let k = 0;
    for (let i = 0; i < G.n; i += step, k++) { const on = inS(i, s), L = Math.pow(10, -0.4 * (G.Mr[i] + 20.5)), sz = on ? clamp(1.5 + 1.4 * Math.sqrt(L), 1.2, 5.5) : 1.1; let r, g, b;
      if (env) { const t = clamp(Math.log10(Math.max(1, G.ng[i])) / 2, 0, 1); r = 0.25 + 0.75 * t; g = 0.45 + 0.4 * t - 0.3 * t * t; b = 1 - 0.85 * t; } else if (isRed(i)) { r = 1; g = 0.42; b = 0.3; } else { r = 0.35; g = 0.62; b = 1; }
      const f = on ? 1 : 0.13; pts.col[k * 3] = r * f; pts.col[k * 3 + 1] = g * f; pts.col[k * 3 + 2] = b * f; pts.sz[k] = sz; }
    pts.up(false, true, true); cmd();
  }
  function cmd() {
    if (!G) return; const c = cp.c, w = cp.w, h = cp.h, s = X.p.sample; let nR = 0, nA = 0, dR = 0, dA = 0, iR = 0, iA = 0;
    c.fillStyle = "#060b16"; c.fillRect(0, 0, w, h); const xo = (M) => 24 + (w - 30) * (-17 - M) / 6, yo = (cl) => h - 16 - (h - 24) * (cl - 0.1) / 1.0;
    for (let i = 0; i < G.n; i++) { if (G.z[i] < ZLO || G.z[i] > ZHI) continue; const rd = isRed(i); nA++; if (rd) nR++; if (G.ng[i] >= 10) { dA++; if (rd) dR++; } else if (G.ng[i] <= 1) { iA++; if (rd) iR++; }
      if (i % 4 === 0) { c.fillStyle = inS(i, s) ? (rd ? "rgba(255,120,90,.75)" : "rgba(110,170,255,.75)") : "rgba(120,130,150,.25)"; c.fillRect(xo(G.Mr[i]), yo(G.col[i]), 1, 1); } }
    c.strokeStyle = "#ffd166"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(xo(-17), yo(+X.p.cut - 0.03 * 3)); c.lineTo(xo(-23), yo(+X.p.cut + 0.03 * 3)); c.stroke();
    c.fillStyle = "#94a3b8"; c.font = "9px Manrope,system-ui,sans-serif"; c.fillText("M_r", w - 22, h - 3); c.fillText("−17", 20, h - 3); c.fillText("−20", xo(-20) - 8, h - 3); c.fillText("−23", w - 46, h - 3); c.fillText("g−r", 2, 9); c.fillText("1.0", 2, yo(1.0) + 3); c.fillText("0.5", 2, yo(0.5) + 3);
    cls.red = nA ? nR / nA : 0; cls.dense = dA ? dR / dA : 0; cls.iso = iA ? iR / iA : 0; cls.n = nA;
    cp.set("<h5>Өнгө–гэрэлтэлтийн диаграмм</h5><small>" + fmt.num(nA, 6) + " галактик (z = " + ZLO + "…" + ZHI + "). Улаан хувь: бүгд <b>" + pct(cls.red, 0) + "%</b> · бөөгнөрөлд <b>" + pct(cls.dense, 0) + "%</b> · ганцаараа <b>" + pct(cls.iso, 0) + "%</b></small>" + (G.mock ? MOCKNOTE : ""));
  }
  function build(Gd) {
    G = Gd; step = S.lo && G.n > 22000 ? 2 : 1; const n = Math.ceil(G.n / step); pts = dots(S, n, { pow: 1, ref: 1, gain: S.lo ? 1.0 : 0.9, min: 1.8, max: 9 }); let k = 0;
    for (let i = 0; i < G.n; i += step, k++) pts.set(k, G.P[i * 3], G.P[i * 3 + 1], G.P[i * 3 + 2], 1, 1, 1, 2);
    pts.up(); for (const [key, nm, ra, de, z] of GCL) { const p = A.galXYZ(G, ra, de, A.comoving(z)); anchor(S, key, nm, p, 9, "#ffd166", 6, { ra, de, z }); }
    for (const z of [0.02, 0.05, 0.1, 0.15]) { const d = A.comoving(z), arc = []; for (let q = 0; q <= 56; q++) { const p = A.galXYZ(G, 115 + 2.5 * q, 27.8, d); arc.push([p[0], -3, p[2]]); } S.line(arc, { color: "#334155", opacity: 0.8 }); const e = arc[arc.length - 1]; S.mark(new T.Vector3(e[0] * 1.03, 0, e[2] * 1.03), "z = " + z + " · " + Math.round(d) + " Мпк", { color: "#64748b" }); }
    for (let hh = 8; hh <= 17; hh += 3) { const p = A.galXYZ(G, hh * 15, 27.8, A.comoving(0.165)); S.line([[0, -3, 0], [p[0], -3, p[2]]], { color: "#1e293b", opacity: 0.9 }); S.mark(new T.Vector3(p[0] * 1.04, 0, p[2] * 1.04), "α = " + hh + "ц", { color: "#64748b" }); }
    recolor();
  }
  function sampleXYZ(s) { const idx = []; for (let i = 0; i < G.n; i++) if (G.z[i] >= ZLO && G.z[i] <= ZHI && inS(i, s)) idx.push(i); const D = new Float32Array(idx.length * 3); idx.forEach((i, k) => { D[k * 3] = G.P[i * 3]; D[k * 3 + 1] = G.P[i * 3 + 1]; D[k * 3 + 2] = G.P[i * 3 + 2]; }); return { idx, D }; }
  function runXi(s) {
    const { idx, D } = sampleXYZ(s), nd = idx.length; if (nd < 300) { X.note("Түүвэр хэт жижиг (" + nd + ")."); return; }
    const r = A.rng(77 + nd), nr = Math.min(nd, 26000), Rn = new Float32Array(nr * 3), s0 = Math.sin(G.d0 * D2R), s1 = Math.sin(G.d1 * D2R), dlo = A.comoving(ZLO) * 0.9;
    for (let k = 0; k < nr; k++) { const d = Math.max(dlo, G.dc[idx[(r() * nd) | 0]] + 35 * A.gss(r)), p = A.galXYZ(G, G.r0 + 140 * r(), Math.asin(s0 + (s1 - s0) * r()) * R2D, d); Rn[k * 3] = p[0]; Rn[k * 3 + 1] = p[1]; Rn[k * 3 + 2] = p[2]; }
    const t0 = performance.now(), xi = A.xiLS(D, nd, Rn, nr, 1, +X.p.rmax, 8), ms = performance.now() - t0, pf = A.powerFit(xi.filter((p) => p.r < 16)); let red = 0; for (const i of idx) if (isRed(i)) red++;
    const pairs = xi.reduce((a, p) => a + p.dd, 0), x5 = pf ? Math.pow(5 / pf.r0, -pf.gamma) : NaN; xiRes[s] = { pf, nd };
    X.plotSet({ all: 0, red: 1, blue: 2, dense: 3, iso: 4 }[s], xi.filter((p) => p.xi > 0).map((p) => [+Math.log10(p.r).toFixed(3), +Math.log10(p.xi).toFixed(3)]));
    X.row([GSMP[s], nd, +pct(red / nd, 1), pf ? +pf.r0.toFixed(1) : "—", pf ? +pf.gamma.toFixed(2) : "—", "ξ(5 Мпк) = " + (Number.isFinite(x5) ? x5.toFixed(1) : "—") + "; " + fmt.num(pairs, 4) + " хос, " + ms.toFixed(0) + " мс"]); X.step(2);
    if (pf) { if (!r0ring) { r0ring = S.circle(1, { color: "#ffd166", opacity: 0.9, n: 64 }); r0ring.frustumCulled = false; r0ring.mark = S.mark(tv, "", { color: "#ffd166" }); } const cb = S.bodies.find((b) => b.k === "coma"); if (cb) { r0ring.position.copy(cb.pos); r0ring.scale.setScalar(pf.r0); tv.copy(cb.pos); tv.x += pf.r0; r0ring.mark.set("r₀ = " + pf.r0.toFixed(1) + " Мпк"); } }
    const a = xiRes.red, b = xiRes.blue; if (a && b && a.pf && b.pf) { X.step(3); X.result("<b>Улаан галактикууд илүү бөөгнөрдөг:</b> r₀(улаан) = " + a.pf.r0.toFixed(1) + " Мпк, r₀(цэнхэр) = " + b.pf.r0.toFixed(1) + " Мпк (γ = " + a.pf.gamma.toFixed(2) + " ба " + b.pf.gamma.toFixed(2) + "). ξ(r) = (r/r₀)<sup>−γ</sup>: r₀ зайд галактик олдох магадлал санамсаргүй тархалтаас 2 дахин их. Улаан (хөгшин, од төрөхөө больсон) галактикийн хувь бөөгнөрөлд " + pct(cls.dense, 0) + "%, ганц галактикуудад " + pct(cls.iso, 0) + "% — <b>морфологи–нягтын хамаарал</b>. Тайлбар: зайг улаан шилжилтээс авсан тул бөөгнөрлийн доторх хурд «Бурхны хуруу» мэт сунаж, жижиг масштабт ξ-г хавтгайруулдаг.") ; }
  }
  function weigh() {
    const q = GCL.find((c) => c[0] === selCl) || GCL[0], [, nm, ra, de, z] = q, dA = A.comoving(z) / (1 + z), vs = [], Rm = 1.5;
    for (let i = 0; i < G.n; i++) { const dra = (G.ra[i] - ra) * Math.cos(de * D2R), dde = G.de[i] - de, R = Math.hypot(dra, dde) * D2R * dA; if (R < Rm && Math.abs(G.z[i] - z) * A.CKM < 3500) vs.push((G.z[i] - z) * A.CKM / (1 + z)); }
    if (vs.length < 8) { X.note("Гишүүн цөөн байна (" + vs.length + ")."); return; } const mean = vs.reduce((a, b) => a + b, 0) / vs.length, sd = Math.sqrt(vs.reduce((a, b) => a + (b - mean) ** 2, 0) / (vs.length - 1)), M = 3 * (sd * 1e3) ** 2 * (Rm * 3.0857e22) / C.G / C.Msun;
    X.row([nm, vs.length, "—", "—", "—", "σᵥ = " + sd.toFixed(0) + " км/с; M ≈ " + fmt.sci(M, 2) + " M☉ (R < " + Rm + " Мпк)"]); X.step(4);
    X.note(nm + ": σᵥ = " + sd.toFixed(0) + " км/с → урт «хуруу» ≈ ±" + (2 * sd / 70).toFixed(0) + " Мпк");
  }
  loadBin("adx_sdss", A.parseGal, () => A.mockGal(S.lo ? 6000 : 9000)).then((Gd) => { if (!S.dead) build(Gd); });
  S.nav.onSelect = (b) => { if (b && GCL.some((c) => c[0] === b.k)) { selCl = b.k; X.step(1); } };
  return {
    goal: "Слоаны тэнгэрийн тоймын (SDSS) <b>бодит 35 913 галактик</b>-ийг улаан шилжилтээр нь 3D огторгуйд байрлуулсан «зүсэлт» дотуур нисэж, орчлонгийн <b>том масштабын бүтэц</b> — утаслаг, хана, хоосон зай, бөөгнөрлийг харна. Өгөгдлөөс өнгө–гэрэлтэлтийн диаграмм, <b>хоёр цэгийн корреляцийн функц ξ(r)</b>, бөөгнөрлийн хурдны тархалт ба массыг өөрөө тооцно.",
    kit: ["SDSS DR10: α, δ, z, r, g−r, M_r (Tempel нар 2014-ийн каталог)", "3.2° зузаантай, 140° өргөн зүсэлт, z < 0.2", "Санамсаргүй харьцуулах каталог (ижил талбай, ижил N(z))", "Хос тоологч (торон индекстэй), Лэнди–Салайн үнэлгээ", "Өнгө–гэрэлтэлтийн диаграмм"],
    theory: "<b>Зай</b>: улаан шилжилт z → хамт хөдлөх зай D = (c/H₀)∫dz/E(z), E = √(Ω<sub>m</sub>(1+z)³ + Ω<sub>Λ</sub>). z = 0.1 ↔ ≈ 418 Мпк.<br><b>Өнгө</b>: g−r их бол улаан — хөгшин одтой, хий багатай (эллипс, линз хэлбэрт); бага бол цэнхэр — од төрсөөр буй мушгиа галактик. Диаграммд «улаан дараалал», «цэнхэр үүл» хоёр бүлэг үүснэ.<br><b>Корреляцийн функц</b>: r зайд хос галактик олдох магадлал санамсаргүйгээс хэд дахин их вэ: ξ(r) = (DD − 2DR + RR)/RR. Ойролцоогоор ξ = (r/r₀)<sup>−γ</sup>; бодит огторгуйд r₀ ≈ 7–8 Мпк, γ ≈ 1.8 орчим (ойролцоо), харин энд хэмжих улаан шилжилтийн огторгуйд налуу нь хавтгайрч (γ ≈ 1–1.3), r₀ томорно.<br><b>Бөөгнөрлийн масс</b>: гишүүдийн цацраг хурдны тархалт σ<sub>v</sub>-ээс вириалын теоремоор M ≈ 3σ<sub>v</sub>²R/G — гэрэлтэх бодисоос хэд дахин их гардаг нь харанхуй бодисын баримт.",
    safety: "Зайг зөвхөн улаан шилжилтээс бодсон тул бөөгнөрлүүд ажиглагч руу чиглэсэн «хуруу» болж сунасан харагдана (улаан шилжилтийн огторгуйн гажилт). Тойм r < 17.77 хязгаартай тул хол зайд зөвхөн тод галактик үлдэнэ — нягт буурч байгаа нь бодит биш, сонголтын нөлөө. Зүсэлтийн зузааныг өргөтгөөгүй, бодит харьцаатай. ξ-г z = 0.01–0.12 мужид бодов; массын үнэлгээ ойролцоо.",
    steps: ["Дээрээс харсан сэнсэн зүсэлтэд утаслаг, хоосон зайг ажигла; W A S D-ээр дотуур нь нис.", "«Очих газар»-аас Coma бөөгнөрлийг сонгож очоод ажиглагч руу сунасан «Бурхны хуруу»-г ол.", "«ξ(r) хэмжих» дарж бүх галактикийн r₀, γ-г бүртгэ.", "Түүврийг «Улаан дараалал», дараа нь «Цэнхэр үүл» болгож тус бүрд хэмжээд харьцуул.", "«Бөөгнөрлийг жинлэх» дарж σᵥ ба массыг ол; өөр бөөгнөрөл сонгож давт.", "«g−r зааг»-ийг өөрчилж улаан хувь, диаграмм хэрхэн өөрчлөгдөхийг ажигла."],
    params: [
      { k: "sample", n: "Түүвэр", opts: Object.entries(GSMP), v: "all" },
      { k: "cut", n: "g−r зааг (M_r = −20 дээр)", u: "", min: 0.5, max: 0.9, step: 0.01, v: 0.7 },
      { k: "rmax", n: "Хамгийн их зай r", u: "Мпк", min: 10, max: 30, step: 5, v: 20 },
      { k: "color", n: "Өнгөлөх", opts: [["gr", "g−r өнгөөр (улаан / цэнхэр)"], ["env", "Орчны нягтаар (бүлгийн хэмжээ)"]], v: "gr" },
    ],
    actions: [{ k: "xi", n: "ξ(r) хэмжих", pri: true, icon: "plus" }, { k: "weigh", n: "Бөөгнөрлийг жинлэх", icon: "timer" }, { k: "home", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "lg r (Мпк)", y: "lg ξ(r)", type: "both", series: [{ n: "Бүгд", c: "#94a3b8" }, { n: "Улаан", c: "#ef4444" }, { n: "Цэнхэр", c: "#3b82f6" }, { n: "Бөөгнөрөлд", c: "#f59e0b" }, { n: "Ганцаараа", c: "#16a34a" }] },
    cols: ["Түүвэр", "N", "Улаан хувь, %", "r₀, Мпк", "γ", "Тэмдэглэл"],
    reset() { pend = null; for (const k of Object.keys(xiRes)) delete xiRes[k]; selCl = GCL[0][0]; if (r0ring) { r0ring.scale.setScalar(1e-6); r0ring.mark.set(""); } S.frame({ center: [0, 0, -300], w: 1150, h: 640, dir: [0, 0.85, 0.52] }); if (G) recolor(); else cp.set("<h5>SDSS каталог ачаалж байна…</h5>"); },
    onParam(k) { if (k !== "rmax") recolor(); if (k === "cut") X.step(5); if (k === "sample") X.step(3); },
    onAction(k) {
      if (k === "home") { S.goHome(); return; } if (!G) { X.note("Каталог ачаалж байна — түр хүлээнэ үү."); return; }
      if (k === "weigh") { weigh(); return; }
      pend = { s: X.p.sample, t: 0 }; X.note("Хос тоолж байна…");
    },
    tick(dt) { if (G && tv0.copy(S.V.camera.position).sub(S.root.position).length() < 420) X.step(0); if (pend && G) { pend.t += dt; if (pend.t > 0.05) { const s = pend.s; pend = null; runXi(s); } } },
    busy: () => !!pend,
    read() { if (!G) return [["Каталог", "ачаалж байна…"]]; const q = GCL.find((c) => c[0] === selCl), r = xiRes[X.p.sample];
      return [["Галактик", fmt.num(G.n, 6)], ["Түүвэр", GSMP[X.p.sample]], ["Улаан хувь (бүгд)", pct(cls.red || 0, 1), "%"], ["Бөөгнөрөлд / ганцаараа", pct(cls.dense || 0, 0) + " / " + pct(cls.iso || 0, 0), "%"], ["r₀", r && r.pf ? r.pf.r0.toFixed(1) : "—", "Мпк"], ["Сонгосон бөөгнөрөл", q[1].replace(/ \(.*/, "")]]; },
    snap: () => ({ cl: selCl }), load(s) { if (GCL.some((c) => c[0] === s.cl)) selCl = s.cl; },
  };
} };

/* ======================= m05 — AI ашиглан од ангилах =======================
   Өгөгдөл: Hipparcos-ийн V ≤ 6.5 одод (параллаксын харьцангуй алдаа < 20 %), ангиллын «үнэн» хариу = каталогийн MK спектрийн төрөл (I/239, H76 талбар).
   Шинжүүд: B−V, харагдах хэмжээ V, хувийн хөдөлгөөний «бууруулсан хэмжээ» H = V + 5 lg μ + 5, үнэмлэхүй хэмжээ M_V = V + 5 lg(π/100).
   Загварууд (ALG): k хамгийн ойрын хөрш (kNN), жижиг мэдрэлийн сүлжээ (d → 12 tanh → softmax, Adam). Шалгалтын 25 % түүвэр сургалтад огт орохгүй. */
const M5T = {
  lum3: { n: "Гэрэлтэлтийн анги: V / III / I–II", cls: [["Гол дараалал (V)", "#60a5fa", "V"], ["Аварга (III)", "#fbbf24", "III"], ["Хэт аварга (I–II)", "#f87171", "I–II"]], y: (lum) => (lum === 5 ? 0 : lum === 3 ? 1 : lum === 1 || lum === 2 ? 2 : -1) },
  lum4: { n: "Гэрэлтэлтийн анги: V / IV / III / I–II", cls: [["Гол дараалал (V)", "#60a5fa", "V"], ["Дэд аварга (IV)", "#34d399", "IV"], ["Аварга (III)", "#fbbf24", "III"], ["Хэт аварга (I–II)", "#f87171", "I–II"]], y: (lum) => (lum === 5 ? 0 : lum === 4 ? 1 : lum === 3 ? 2 : lum === 1 || lum === 2 ? 3 : -1) },
  spec: { n: "Спектрийн анги: O–B / A / F / G / K / M", cls: [["O–B", "#7aa2ff", "OB"], ["A", "#dbe7ff", "A"], ["F", "#fff1b8", "F"], ["G", "#ffd166", "G"], ["K", "#ff9d4d", "K"], ["M", "#ff5a3c", "M"]], y: (lum, cls) => (cls === 255 ? -1 : Math.max(0, Math.floor(cls / 10) - 1)) } };
const M5F = { bv: { n: "B−V", cols: [0] }, v: { n: "B−V + V (харагдах хэмжээ)", cols: [0, 2] }, h: { n: "B−V + H (хувийн хөдөлгөөн)", cols: [0, 3] }, mv: { n: "B−V + M_V (параллакс)", cols: [0, 1] } };
const M5Y = { 1: { c: 1, a: 5.5, n: "M_V (дээшээ тод)" }, 2: { c: 4, a: 11, n: "V (дээшээ тод)" }, 3: { c: 2, a: 4.5, n: "H = V + 5 lg μ + 5" } };
MODES.m05 = { title: "AI ашиглан од ангилах", scene: { unit: 0, sky: false, sun: false, clock: { rate: 0, show: false }, fly: { k: 0.6, base: 20 }, nearMax: 0.2, extent: 600, seed: 3 }, make(S, X) {
  const T = S.T, GN = 72, X0 = -56, X1 = 82, Y0 = -50, Y1 = 64, Z0 = -72, Z1 = 54, KX = 55, KZ = 62; S.V.scene.background = new T.Color(0x02040a);
  let H = null, F = null, hid = null, sub = null, M = null, train = null, errs = [], errI = 0, pts = null, named = [], selN = null, lastMap = 0; const rowsLog = [], cc = [0, 0, 0];
  // тэнхлэг, хана, хөшиг
  S.line([[X0, Y0, Z0], [X1, Y0, Z0]], { color: "#64748b", opacity: 0.9 }); S.line([[X0, Y0, Z0], [X0, Y1, Z0]], { color: "#64748b", opacity: 0.9 }); S.line([[X0, Y0, Z0], [X0, Y0, Z1]], { color: "#64748b", opacity: 0.9 });
  S.mark(new T.Vector3(X1 + 3, Y0, Z0), "B−V → (улаан)", { color: "#94a3b8" }); const yMark = S.mark(new T.Vector3(X0, Y1 + 3, Z0), "M_V", { color: "#94a3b8" }); S.mark(new T.Vector3(X0, Y0, Z1 + 3), "lg d → (хол)", { color: "#94a3b8" });
  const wd = new Uint8Array(GN * GN * 4), wtx = new T.DataTexture(wd, GN, GN, T.RGBAFormat); wtx.colorSpace = T.SRGBColorSpace; wtx.magFilter = T.NearestFilter; wtx.minFilter = T.NearestFilter; wtx.needsUpdate = true;
  const wg = new T.BufferGeometry(); wg.setAttribute("position", new T.BufferAttribute(new Float32Array([X0, Y0, Z0 - 0.5, X1, Y0, Z0 - 0.5, X0, Y1, Z0 - 0.5, X1, Y1, Z0 - 0.5]), 3)); wg.setAttribute("uv", new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2)); wg.setIndex([0, 1, 2, 2, 1, 3]);
  const wall = new T.Mesh(wg, new T.MeshBasicMaterial({ map: wtx, transparent: true, opacity: 0.62, side: T.DoubleSide, depthWrite: false })); wall.renderOrder = 2; wall.frustumCulled = false; wall.visible = false; S.root.add(wall);
  const QMAX = 1500, cgp = new Float32Array(QMAX * 18), cg = new T.BufferGeometry(); cg.setAttribute("position", new T.BufferAttribute(cgp, 3)); cg.setDrawRange(0, 0);
  const curt = new T.Mesh(cg, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.022, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); curt.renderOrder = 3; curt.frustumCulled = false; S.root.add(curt);
  S.onDispose(() => { wtx.dispose(); wg.dispose(); cg.dispose(); });
  const aCloud = anchor(S, "cloud", "Шинжийн огторгуй (одод)", [10, 5, -8], 40, "#e2e8f0", 9), aErr = anchor(S, "err", "Алдаатай ангилсан од", [0, 0, 0], 3, "#f0abfc", 5); aErr.show(false);
  const errMark = S.mark(() => aErr.pos, "", { color: "#f0abfc" }); errMark.show(false);
  const tg = () => M5T[X.p.target] || M5T.lum3, fs = () => M5F[X.p.feat] || M5F.mv, yf = () => (fs().cols[1] || 1);
  const dispXYZ = (r, out) => { const q = yf(), m = M5Y[q]; out[0] = clamp((F[r * 5] - 0.6) * KX, X0, X1); out[1] = clamp(-(F[r * 5 + q] - m.c) * m.a, Y0, Y1); out[2] = clamp((F[r * 5 + 4] - 1.9) * KZ, Z0, Z1); return out; };
  function prep() {   // зорилтот ангиллаар дэд олонлог, сургалт/шалгалтын хуваалт
    const t = tg(), rows = []; for (let r = 0; r < hid.length; r++) { const i = hid[r]; if (t.y(H.lum[i], H.cls[i]) >= 0) rows.push(r); }
    const sp = A.splitIdx(rows.length, 0.25, 11), y = new Int32Array(hid.length).fill(-1); for (const r of rows) y[r] = t.y(H.lum[hid[r]], H.cls[hid[r]]);
    sub = { rows, y, tr: Uint32Array.from(sp.tr, (k) => rows[k]), te: Uint32Array.from(sp.te, (k) => rows[k]), nc: t.cls.length, col: t.cls.map((c) => { const q = new T.Color(c[1]); return [q.r, q.g, q.b]; }) }; M = null; errs = []; layout();
  }
  function layout() {   // цэгүүдийн байрлал ба өнгө
    if (!sub) return; const role = new Uint8Array(hid.length), ntr = train ? train.n : 0; for (let k = 0; k < sub.tr.length; k++) role[sub.tr[k]] = k < ntr ? 2 : 1; for (const r of sub.te) role[r] = 3; const bad = new Set(errs.map((e) => e.r)), only = !!X.p.only;
    for (let r = 0; r < hid.length; r++) { if (sub.y[r] < 0) { pts.sz[r] = 0; continue; } dispXYZ(r, cc); pts.pos[r * 3] = cc[0]; pts.pos[r * 3 + 1] = cc[1]; pts.pos[r * 3 + 2] = cc[2]; const c = sub.col[sub.y[r]], ro = role[r], isBad = bad.has(r);
      let f = !M ? 0.8 : ro === 2 ? 1 : ro === 3 ? 0.85 : 0.22, s = !M ? 1.0 : ro === 2 ? 1.3 : ro === 3 ? 1.2 : 0.8; if (only && M) { f = isBad ? 1 : 0.1; }
      if (isBad) { pts.col[r * 3] = 1; pts.col[r * 3 + 1] = 0.35; pts.col[r * 3 + 2] = 1; pts.sz[r] = 2.4; } else { pts.col[r * 3] = c[0] * f; pts.col[r * 3 + 1] = c[1] * f; pts.col[r * 3 + 2] = c[2] * f; pts.sz[r] = s; } }
    pts.up(); for (const s of named) { dispXYZ(s.r, cc); s.b.pos.set(cc[0], cc[1], cc[2]); s.b.show(sub.y[s.r] >= 0); } yMark.set(M5Y[yf()].n + " ↑");
  }
  function fit(nWant, sync) {   // сургалт: nWant од (хуваалтын эхний хэсэг), шинжийг сургалтын дундаж/хазайлтаар стандартчилна
    const cols = fs().cols, n = Math.min(nWant, sub.tr.length), tr = sub.tr.subarray(0, n), D = A.design(F, 5, cols, tr, n), y = Int32Array.from(tr, (r) => sub.y[r]), kind = X.p.model;
    train = { n, D, y, cols, kind, ep: 0, E: kind === "mlp" ? clamp(Math.round(36000 / n) + 24, 30, 260) : 0, loss: NaN, done: kind !== "mlp", net: kind === "mlp" ? A.mlpMake(cols.length, 12, sub.nc, 5) : null, feat: X.p.feat, target: X.p.target, k: +X.p.k };
    train.pred = kind === "mlp" ? train.net.predict : A.knnMake(D.X, y, n, cols.length, +X.p.k, sub.nc);
    if (kind === "mlp" && sync) { while (train.ep < train.E) { train.loss = train.net.epoch(D.X, y, n); train.ep++; } train.done = true; }
    if (train.done) evaluate(); else { M = null; errs = []; layout(); }
  }
  const qv = new Float32Array(2);
  function predRow(r) { const D = train.D; for (let j = 0; j < D.d; j++) qv[j] = (F[r * 5 + train.cols[j]] - D.sc.mu[j]) / D.sc.sd[j]; return train.pred(qv, 0); }
  function evaluate() {
    const nt = sub.te.length, pr = new Int32Array(nt), yt = new Int32Array(nt); errs = []; for (let k = 0; k < nt; k++) { const r = sub.te[k]; pr[k] = predRow(r); yt[k] = sub.y[r]; if (pr[k] !== yt[k]) errs.push({ r, p: pr[k], t: yt[k] }); }
    const cm = A.confusion(pr, yt, nt, sub.nc), ptr = new Int32Array(train.n); for (let k = 0; k < train.n; k++) ptr[k] = predRow(sub.tr[k]); const ctr = A.confusion(ptr, train.y, train.n, sub.nc);
    let worst = null; for (let a = 0; a < sub.nc; a++) { let tot = 0; for (let b = 0; b < sub.nc; b++) tot += cm.M[a * sub.nc + b]; for (let b = 0; b < sub.nc; b++) if (a !== b && tot > 0) { const fr = cm.M[a * sub.nc + b] / tot; if (!worst || fr > worst.fr) worst = { a, b, fr, n: cm.M[a * sub.nc + b] }; } }
    const rec = []; for (let a = 0; a < sub.nc; a++) { let tot = 0; for (let b = 0; b < sub.nc; b++) tot += cm.M[a * sub.nc + b]; rec.push(tot ? cm.M[a * sub.nc + a] / tot : NaN); }
    M = { cm, acc: cm.acc, accTr: ctr.acc, worst, rec, nt }; errI = 0; decision(); layout(); card();
  }
  function decision() {   // шийдвэрийн муж: (B−V, 2-р шинж) торны нүд бүрийг загвараар ангилна → арын хана + ангийн зааг дээрх «хөшиг»
    if (!train) return; const D = train.D, q = train.cols[1] || 0, m = q ? M5Y[q] : null, G2 = new Uint8Array(GN * GN), dx = (X1 - X0) / GN, dy = (Y1 - Y0) / GN;
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { qv[0] = ((X0 + (i + 0.5) * dx) / KX + 0.6 - D.sc.mu[0]) / D.sc.sd[0]; if (m) qv[1] = (m.c - (Y0 + (j + 0.5) * dy) / m.a - D.sc.mu[1]) / D.sc.sd[1]; G2[j * GN + i] = train.pred(qv, 0); }
    let nq = 0; const quad = (ax, ay, bx, by) => { if (nq >= QMAX) return; const o = nq * 18; cgp.set([ax, ay, Z0, bx, by, Z0, bx, by, Z1, ax, ay, Z0, bx, by, Z1, ax, ay, Z1], o); nq++; };
    for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) { const c = G2[j * GN + i], col = sub.col[c], o = (j * GN + i) * 4; let edge = false;
      if (i < GN - 1 && G2[j * GN + i + 1] !== c) { edge = true; quad(X0 + (i + 1) * dx, Y0 + j * dy, X0 + (i + 1) * dx, Y0 + (j + 1) * dy); } if (j < GN - 1 && G2[(j + 1) * GN + i] !== c) { edge = true; quad(X0 + i * dx, Y0 + (j + 1) * dy, X0 + (i + 1) * dx, Y0 + (j + 1) * dy); }
      const f = edge ? 1 : 0.5; wd[o] = 255 * Math.sqrt(col[0]) * f; wd[o + 1] = 255 * Math.sqrt(col[1]) * f; wd[o + 2] = 255 * Math.sqrt(col[2]) * f; wd[o + 3] = 255; }
    wtx.needsUpdate = true; wall.visible = !!X.p.surf; cg.attributes.position.needsUpdate = true; cg.setDrawRange(0, nq * 6); curt.visible = !!X.p.surf; S.V.wake();
  }
  function card() {
    if (!H) { S.card("<h5>Каталог ачаалж байна…</h5>"); return; } const t = tg(), leg = t.cls.map((c) => "<span style=\"color:" + c[1] + "\">●</span> " + c[0]).join(" · ");
    if (selN && !M) { S.card("<h5>" + esc(selN.n) + "</h5><small>" + leg + "</small>"); return; }
    if (!M) { S.card("<h5>" + (train && !train.done ? "Сүлжээ сурч байна… " + train.ep + " / " + train.E : "Загвар сураагүй") + "</h5><small>" + (train && !train.done ? "Алдагдал (cross-entropy): " + (Number.isFinite(train.loss) ? train.loss.toFixed(3) : "—") + "<br>" : "«Сургаж, шалгах» дар.<br>") + leg + "<br>Нийт " + fmt.num(sub.rows.length, 5) + " од: сургалтад " + fmt.num(sub.tr.length, 5) + ", шалгалтад " + fmt.num(sub.te.length, 5) + ".</small>" + (H.mock ? MOCKNOTE : "")); return; }
    const nc = sub.nc; let h = "<h5>Шалгалтын нарийвчлал " + pct(M.acc, 1) + "%</h5><table style=\"text-align:right;font-variant-numeric:tabular-nums\"><tr><td style=\"text-align:left\"><small>үнэн ↓ / загвар →</small></td>" + t.cls.map((c) => "<td style=\"color:" + c[1] + "\">" + c[2] + "</td>").join("") + "</tr>";
    for (let a = 0; a < nc; a++) { h += "<tr><td style=\"text-align:left;color:" + t.cls[a][1] + "\">" + t.cls[a][2] + "</td>"; for (let b = 0; b < nc; b++) { const v = M.cm.M[a * nc + b]; h += "<td" + (a === b ? " style=\"font-weight:800\"" : v ? " style=\"color:#f0abfc\"" : " style=\"opacity:.4\"") + ">" + v + "</td>"; } h += "</tr>"; }
    h += "</table><small>Сургалтын " + train.n + " од дээр: " + pct(M.accTr, 1) + "% · шалгалтын " + M.nt + " од дээр: <b>" + pct(M.acc, 1) + "%</b>" + (M.worst ? "<br>Хамгийн их андуурал: " + t.cls[M.worst.a][2] + " → " + t.cls[M.worst.b][2] + " (" + pct(M.worst.fr, 0) + "%)" : "") + (selN ? "<br><b>" + esc(selN.n) + "</b>: үнэн " + (sub.y[selN.r] >= 0 ? t.cls[sub.y[selN.r]][2] : "—") + ", загвар " + t.cls[predRow(selN.r)][2] : "") + "</small>" + (H.mock ? MOCKNOTE : "");
    S.card(h);
  }
  const MN = () => (X.p.model === "mlp" ? "Мэдрэлийн сүлжээ (" + train.E + " тойрог)" : "kNN, k = " + train.k);
  function record() {
    if (!M) return; const t = tg(), w = M.worst; rowsLog.push({ feat: train.feat, target: train.target, acc: M.acc, rec: M.rec.slice(), n: train.n, m: MN() });
    X.row([fs().n, MN(), train.n, +pct(M.accTr, 1), +pct(M.acc, 1), w ? t.cls[w.a][2] + " → " + t.cls[w.b][2] + " (" + pct(w.fr, 0) + "%)" : "—"]); { const tgt = train.target, mn = MN(); Object.keys(M5F).forEach((f, i) => { const m = new Map(); for (const r of rowsLog) if (r.feat === f && r.target === tgt && r.m === mn) m.set(+Math.log10(r.n).toFixed(3), +pct(r.acc, 1)); X.plotSet(i, [...m].sort((a, b) => a[0] - b[0])); }); }   // одоогийн зорилт+загварын хэмжилт N-ээр эрэмбэлсэн (зигзаггүй)
      X.step(1);
    const same = rowsLog.filter((q) => q.target === train.target), a = same.filter((q) => q.feat === "bv").sort((p, q) => q.acc - p.acc)[0], b = same.filter((q) => q.feat === "mv").sort((p, q) => q.acc - p.acc)[0];
    if (a && b) { const last = t.cls.length - 1; X.step(3); X.result("<b>Шинж сонголт шийднэ.</b> Зөвхөн B−V өнгөөр: " + pct(a.acc, 1) + "%; үнэмлэхүй хэмжээ M_V нэмэхэд: <b>" + pct(b.acc, 1) + "%</b> (шалгалтын түүвэр дээр). «" + t.cls[last][0] + "» ангийг зөв таних хувь " + (Number.isFinite(a.rec[last]) ? pct(a.rec[last], 0) : "—") + "% → " + (Number.isFinite(b.rec[last]) ? pct(b.rec[last], 0) : "—") + "% болов. Тод оддын түүвэрт цэнхэр од ихэвчлэн гол дарааллынх, улаан нь аварга байдаг тул B−V ганцаараа ч олон одыг «таадаг» — гэхдээ ижил өнгөтэй одой ба аваргыг ялгахын тулд гэрэлтэлт (параллакс) хэрэгтэй. Загвар хамгийн их андуурдаг нь хил залгаа ангиуд: тэдгээр HR диаграммд давхцдаг."); }
  }
  function build(Hd) {
    H = Hd; const ids = []; for (let i = 0; i < H.n; i++) if (H.good[i] && H.cls[i] !== 255 && H.lum[i] >= 1 && H.lum[i] <= 5 && H.mu[i] > 0) ids.push(i); hid = Uint32Array.from(ids); F = new Float32Array(hid.length * 5);
    hid.forEach((i, r) => { F[r * 5] = H.bv[i]; F[r * 5 + 1] = H.Mv[i]; F[r * 5 + 2] = H.V[i]; F[r * 5 + 3] = H.V[i] + 5 * Math.log10(H.mu[i]) + 5; F[r * 5 + 4] = Math.log10(H.d[i]); });
    pts = dots(S, hid.length, { pow: 1, ref: 1, gain: S.lo ? 0.8 : 0.7, min: 2, max: 22 });
    named = NAMED.filter(([h]) => [32349, 69673, 91262, 27989, 24436, 21421, 37279, 71683, 11767, 104214, 37826, 65378].includes(h)).map(([h, nm]) => ({ r: ids.indexOf(H.hip.indexOf(h)), n: nm, k: "s" + h })).filter((s) => s.r >= 0);
    for (const s of named) s.b = anchor(S, s.k, s.n, [0, 0, 0], 2.5, "#f8fafc", 3);
    prep(); card();
  }
  loadBin("adx_hip", A.parseHip, () => A.mockHip()).then((Hd) => { if (!S.dead) build(Hd); });
  S.nav.onSelect = (b) => { selN = b ? named.find((s) => s.k === b.k) || null : null; if (H) card(); };
  const NTR = [[3000, "3000"], [1000, "1000"], [300, "300"], [100, "100"], [30, "30"], [99999, "Бүгд (≈ 4300–5500)"]];
  return {
    goal: "Одыг спектрээр нь гараар ангилах нь удаан. <b>Hipparcos-ийн бодит одод</b>-ын цөөн хэмжигдэхүүнээр (өнгө B−V, хэмжээ, хувийн хөдөлгөөн, параллакс) <b>машин сургалтын загвар</b>-ыг шууд сургаж, сургалтад ороогүй шалгалтын одод дээр нарийвчлалыг хэмжинэ. Аль шинж чухал, хэдэн жишээ хэрэгтэй, загвар юуг андуурдгийг шинжийн 3D огторгуйд нисэж олно.",
    kit: ["Hipparcos каталог: ≈ 6500 од, MK спектрийн төрөлтэй («үнэн» хариу)", "Шинжүүд: B−V, V, H (хувийн хөдөлгөөн), M_V (параллаксаар)", "kNN ангилагч, жижиг мэдрэлийн сүлжээ (2 → 12 → C)", "Сургалт 75% / шалгалт 25% хуваалт", "Андуурлын матриц, шийдвэрийн гадаргуу"],
    theory: "<b>Хяналттай сургалт</b>: хариу нь мэдэгдэж буй жишээнээс дүрэм сурна. Нарийвчлалыг заавал сургалтад <b>ороогүй</b> шалгалтын түүвэр дээр хэмжинэ — эс бөгөөс «цээжилсэн» загвар (k = 1 үед сургалтын нарийвчлал 100%) сайн мэт харагдана.<br><b>kNN</b>: шинэ одыг шинжийн огторгуйд хамгийн ойрхон k хөршийн олонхын ангид оруулна. <b>Мэдрэлийн сүлжээ</b>: y = softmax(W₂·tanh(W₁x + b₁) + b₂); жинг алдагдлыг багасгах чиглэлд алхам алхмаар засна.<br><b>Шинж</b>: M_V = V + 5 lg(π/100), π — параллакс (mas) — одны жинхэнэ гэрэлтэлт; параллаксгүй үед H = V + 5 lg μ + 5 орлуулна (ойр од хурдан шилждэг).<br><b>Андуурлын матриц</b>: мөр — үнэн анги, багана — загварын хариу; диагональ — зөв.",
    safety: "Тод оддын каталог нь <b>түүврийн хазайлттай</b>: хол зайд зөвхөн аварга, хэт аварга үлддэг (lg d тэнхлэгээр харагдана), улаан одой бараг байхгүй. Тиймээс энд сурсан загвар бүдэг оддын тоймд шууд тохирохгүй. Каталогийн спектрийн төрөл өөрөө алдаатай байж болно. Шийдвэрийн хөшгийг зөвхөн сургасан 1–2 шинжийн хавтгайд бодож, lg d тэнхлэгийн дагуу сунгаж зурсан.",
    steps: ["Шинжийн огторгуйд нис: өнгө бүр нэг анги. Аль ангиуд давхцаж байгааг ол.", "«Сургаж, шалгах» дар: андуурлын матриц, шалгалтын нарийвчлал гарна; ягаан цэгүүд — буруу ангилсан одод.", "«Шинж»-ийг B−V → +V → +H → +M_V болгон сольж тус бүрд сурга: нарийвчлал, хэт аваргыг таних хувь хэрхэн өөрчлөгдөж байна?", "«Сургалтын одны тоо»-г 30-аас бүгд хүртэл өөрчилж (эсвэл «Цуврал») суралцах муруйг гарга.", "kNN-ийн k = 1 ба k = 15-ыг харьцуул: сургалтын ба шалгалтын нарийвчлалын зөрүү юу хэлж байна?", "«Дараагийн алдаа» товчоор буруу ангилсан од руу очиж яагаад андуурсныг тайлбарла; зорилтыг 4 анги, спектрийн анги болгож давт."],
    params: [
      { k: "feat", n: "Шинж", opts: [["mv", M5F.mv.n], ["bv", M5F.bv.n], ["v", M5F.v.n], ["h", M5F.h.n]], v: "mv" },
      { k: "target", n: "Зорилтот ангилал", opts: Object.keys(M5T).map((k) => [k, M5T[k].n]), v: "lum3" },
      { k: "model", n: "Загвар", opts: [["knn", "k хамгийн ойрын хөрш (kNN)"], ["mlp", "Мэдрэлийн сүлжээ"]], v: "knn" },
      { k: "ntr", n: "Сургалтын одны тоо", opts: NTR, v: 3000 },
      { k: "k", n: "kNN-ийн k", u: "", min: 1, max: 25, step: 2, v: 7 },
      { k: "surf", n: "Шийдвэрийн гадаргуу", bool: true, v: true },
      { k: "only", n: "Зөвхөн алдааг тодруулах", bool: true, v: false },
    ],
    actions: [{ k: "train", n: "Сургаж, шалгах", pri: true, icon: "plus" }, { k: "sweep", n: "Цуврал: N = 30…бүгд", icon: "play" }, { k: "err", n: "Дараагийн алдаа", icon: "arrow" }, { k: "home", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "lg N (сургалтын од)", y: "Шалгалтын нарийвчлал, %", type: "both", series: [{ n: "B−V", c: "#e11d48" }, { n: "B−V + V", c: "#f59e0b" }, { n: "B−V + H", c: "#2563eb" }, { n: "B−V + M_V", c: "#16a34a" }] },
    cols: ["Шинж", "Загвар", "N сургалт", "Сургалтын нарийвчлал, %", "Шалгалтын нарийвчлал, %", "Хамгийн их андуурал"],
    reset() { rowsLog.length = 0; train = null; M = null; errs = []; selN = null; wall.visible = false; cg.setDrawRange(0, 0); aErr.show(false); errMark.show(false); if (H) { prep(); card(); } else card(); S.frame({ center: [12, 6, -9], w: 215, h: 150, dir: [0.42, 0.28, 1] }); },
    onParam(k) {
      if (!H) return; if (k === "surf") { wall.visible = curt.visible = !!X.p.surf && !!train; S.V.wake(); return; } if (k === "only") { layout(); return; }
      if (k === "target") { train = null; wall.visible = false; cg.setDrawRange(0, 0); prep(); card(); return; }
      if (k === "feat") { train = null; M = null; errs = []; wall.visible = false; cg.setDrawRange(0, 0); layout(); card(); X.step(2); return; }
      if (k === "k") X.step(4); if (k === "ntr") X.step(3);
    },
    onAction(k) {
      if (k === "home") { S.goHome(); return; } if (!H) { X.note("Каталог ачаалж байна — түр хүлээнэ үү."); return; }
      if (k === "train") { fit(+X.p.ntr, false); if (train.done) record(); else X.note("Сүлжээ сурч байна: " + train.E + " тойрог…"); return; }
      if (k === "sweep") { for (const n of [30, 100, 300, 1000, 99999]) { fit(n, true); record(); } X.step(3); return; }
      if (k === "err") { if (!M) { fit(+X.p.ntr, true); record(); } if (!errs.length) { X.note("Шалгалтын түүвэрт алдаа алга."); return; } const e = errs[errI % errs.length]; errI++; dispXYZ(e.r, cc); aErr.pos.set(cc[0], cc[1], cc[2]); aErr.show(true); const t = tg(), i = hid[e.r];
        errMark.set("HIP " + H.hip[i] + ": үнэн " + t.cls[e.t][2] + ", загвар " + t.cls[e.p][2]); S.view({ pos: [cc[0] + 9, cc[1] + 5, cc[2] + 17], target: [cc[0], cc[1], cc[2]] }, 1, true); X.step(5);
        X.note("HIP " + H.hip[i] + " · B−V = " + H.bv[i].toFixed(2) + ", M_V = " + H.Mv[i].toFixed(2) + ", d = " + H.d[i].toFixed(0) + " пк — үнэн: " + t.cls[e.t][0] + ", загвар: " + t.cls[e.p][0]); }
    },
    tick() {
      if (train && !train.done) { const t0 = performance.now(); while (train.ep < train.E && performance.now() - t0 < 9) { train.loss = train.net.epoch(train.D.X, train.y, train.n); train.ep++; }
        if (train.ep >= train.E) { train.done = true; evaluate(); record(); } else { if (performance.now() - lastMap > 450) { lastMap = performance.now(); decision(); } card(); } }
    },
    busy: () => !!(train && !train.done),
    read() { if (!H || !sub) return [["Каталог", "ачаалж байна…"]]; return [["Од (ангилалтай)", fmt.num(sub.rows.length, 5)], ["Сургалт / шалгалт", (train ? train.n : 0) + " / " + sub.te.length], ["Шалгалтын нарийвчлал", M ? pct(M.acc, 1) : "—", "%"], ["Сургалтын нарийвчлал", M ? pct(M.accTr, 1) : "—", "%"], ["Буруу ангилсан", M ? errs.length : "—", "од"], ["Сургалтын явц", train ? (train.kind === "mlp" ? train.ep + " / " + train.E + " тойрог" : "kNN (сургалтгүй, жишээгээ хадгална)") : "—"]]; },
    snap: () => ({}), load() {},
  };
} };

/* ======================= m06 — Машин сургалтаар экзопланет илрүүлэх =======================
   Өгөгдөл: NASA Exoplanet Archive, Kepler Objects of Interest (KOI) «cumulative» хүснэгт — 9199 дохио: үе, үргэлжлэх хугацаа, гүн, цохилтын параметр b, Rp/R*, загварын SNR,
   центроидын зөрүү (koi_dicco_msky), сондгой–тэгш гүний магадлал (koi_bin_oedp_sig), ангилал (CONFIRMED / FALSE POSITIVE / CANDIDATE), хуурамчийн шалтгааны тугууд.
   Тугуудыг (koi_fpflag_*) загварт ӨГӨХГҮЙ — зөвхөн хуурамч эерэгийн шалтгааныг тайлбарлахад ашиглана.
   Гэрлийн муруй: бодит Kepler-ийн хэмжилт биш — KOI-ийн бодит параметрээр сэргээсэн ЗАГВАР (трапец хэлбэр + одны хэлбэлзэл + SNR-д тохирсон шуугиан);
   «хоёрдогч хиртэлттэй» тугтай хуурамч дохионд үндсэн гүний 35 %-тай хоёрдогч хиртэлт нэмсэн (загварын таамаглал). */
const KSEL = [[75201, "Kepler-227 b (KOI-752.01)"], [7201, "Kepler-10 b (KOI-72.01) — чулуун"], [8701, "Kepler-22 b (KOI-87.01) — 290 хоног"], [57105, "Kepler-186 f (KOI-571.05) — сул дохио"], [9701, "Kepler-7 b (KOI-97.01) — халуун аварга"], [101, "Kepler-1 b / TrES-2 (KOI-1.01)"], [74401, "KOI-744.01 — хуурамч: хиртэлтэт хос"], [75401, "KOI-754.01 — хуурамч: шүргэсэн хос"], [77001, "KOI-770.01 — хуурамч: арын од"]];
const KFEAT = { f8: { n: "8 шинж: + центроид, сондгой–тэгш", cols: [0, 1, 2, 3, 4, 5, 6, 7] }, f3: { n: "3 шинж: P, гүн, хугацаа", cols: [0, 1, 2] }, f5: { n: "5 шинж: + b, Rp/R*", cols: [0, 1, 2, 3, 4] }, f6: { n: "6 шинж: + SNR", cols: [0, 1, 2, 3, 4, 5] } };
MODES.m06 = { title: "Машин сургалтаар экзопланет илрүүлэх", scene: { unit: 0, sky: false, clock: { rate: 0, show: false }, fly: { k: 0.6, base: 20 }, nearMax: 0.2, extent: 700, ambient: 0.02, seed: 6 }, make(S, X) {
  const T = S.T, RS = 13, SYS = new T.Vector3(128, 4, 0), GS = 24; S.V.scene.background = new T.Color(0x02040a);
  let K = null, pts = null, lab = null, sp = null, sel = -1, LC = null, bl = null, mdl = null, pAll = null, met = null, ph = 0, geo = null, lastSurf = 0, randN = 0; const cp = cardPlus(S, 226, 118), cc = [0, 0, 0], qv = new Float32Array(8);
  const host = S.star({ k: "host", n: "Эх од", r: RS, pos: [SYS.x, SYS.y, SYS.z], temp: 5600, corona: false, gain: S.lo ? 1.7 : 1.1, spots: 0.12 });
  const plR = S.body({ k: "plr", n: "Гариг", r: 0.3, pos: [SYS.x, SYS.y, SYS.z + 40], proc: "rocky", color: "#9a8f84", seed: 4 }), plG = S.body({ k: "plg", n: "Гариг", r: 1, pos: [SYS.x, SYS.y, SYS.z + 40], proc: "gas", colors: ["#c9a36b", "#e6cfa3", "#a8774a", "#f3e3c2"], seed: 9 });
  const comp = S.star({ k: "comp", n: "Дагуул од", r: 5, pos: [SYS.x, SYS.y, SYS.z + 40], temp: 4300, corona: false, gain: 0.8, light: false });
  const bgA = S.star({ k: "bga", n: "Арын хиртэлтэт хос", r: 2.6, pos: [SYS.x + 26, SYS.y + 17, SYS.z - 60], temp: 5200, corona: false, gain: 0.8, light: false }), bgB = S.star({ k: "bgb", n: "", r: 1.7, pos: [SYS.x + 30, SYS.y + 17, SYS.z - 60], temp: 4200, corona: false, gain: 0.8, light: false, label: false, nav: false });
  const orb = S.circle(1, { color: "#64748b", opacity: 0.6, n: 96 }); orb.frustumCulled = false;
  const aCloud = anchor(S, "cloud", "KOI-ийн шинжийн огторгуй", [0, 5, 0], 42, "#e2e8f0", 9), aSel = anchor(S, "selk", "Сонгосон KOI", [0, 0, 0], 3, "#ffd166", 6), selMark = S.mark(() => aSel.pos, "", { color: "#ffd166" }); selMark.show(false);
  S.line([[-70, -58, -52], [76, -58, -52]], { color: "#64748b", opacity: 0.9 }); S.line([[-70, -58, -52], [-70, 68, -52]], { color: "#64748b", opacity: 0.9 }); S.line([[-70, -58, -52], [-70, -58, 48]], { color: "#64748b", opacity: 0.9 });
  S.mark(new T.Vector3(80, -58, -52), "lg P → (урт үе)", { color: "#94a3b8" }); S.mark(new T.Vector3(-70, 71, -52), "lg гүн ↑", { color: "#94a3b8" }); S.mark(new T.Vector3(-70, -58, 52), "lg хугацаа →", { color: "#94a3b8" });
  const sg = new T.BufferGeometry(), sgp = new Float32Array(GS * GS * 3), sgi = new Uint32Array((GS - 1) * (GS - 1) * 6); sg.setAttribute("position", new T.BufferAttribute(sgp, 3)); sg.setIndex(new T.BufferAttribute(sgi, 1)); sg.setDrawRange(0, 0);
  const surf = new T.Mesh(sg, new T.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false })); surf.frustumCulled = false; surf.renderOrder = 3; S.root.add(surf); S.onDispose(() => sg.dispose());
  const dX = (lp) => (lp - 1.1) * 40, dY = (ld) => (ld - 3) * 22, dZ = (lt) => (lt - 0.6) * 45;
  const dxyz = (i, out) => { out[0] = clamp(dX(K.lp[i]), -70, 76); out[1] = clamp(dY(K.ld[i]), -58, 68); out[2] = clamp(dZ(K.lt[i]), -52, 48); return out; };
  function recolor() {
    if (!K) return; const thr = +X.p.thr, role = new Uint8Array(K.n); if (mdl) { for (let k = 0; k < mdl.n; k++) role[lab[sp.tr[k]]] = 1; for (const k of sp.te) role[lab[k]] = 2; }
    for (let i = 0; i < K.n; i++) { const L = K.lab[i]; let r, g, b, s = 1.0;
      if (!mdl || !mdl.done) { if (L === 1) { r = 0.3; g = 0.95; b = 0.45; } else if (L === 0) { r = 1; g = 0.38; b = 0.36; } else { r = 0.38; g = 0.45; b = 0.6; s = 0.8; } }
      else { const pos = pAll[i] >= thr; if (L === 2) { if (pos) { r = 0.25; g = 0.75; b = 0.9; } else { r = 0.22; g = 0.25; b = 0.33; } s = 0.8; }
        else if (role[i] === 2) { if (pos && L) { r = 0.3; g = 1; b = 0.45; s = 1.3; } else if (pos) { r = 1; g = 0.62; b = 0.1; s = 2.4; } else if (L) { r = 1; g = 0.3; b = 1; s = 2.4; } else { r = 0.5; g = 0.2; b = 0.2; s = 1.0; } }
        else { const f = role[i] === 1 ? 0.5 : 0.2; if (L) { r = 0.3 * f; g = 0.95 * f; b = 0.45 * f; } else { r = f; g = 0.38 * f; b = 0.36 * f; } s = 0.8; } }
      pts.col[i * 3] = r; pts.col[i * 3 + 1] = g; pts.col[i * 3 + 2] = b; pts.sz[i] = s; }
    pts.up(false, true, true);
  }
  const prob = (i) => { const D = mdl.D; for (let j = 0; j < D.d; j++) qv[j] = (K.F[i * 8 + mdl.cols[j]] - D.sc.mu[j]) / D.sc.sd[j]; return mdl.p(qv, 0); };
  function fit(sync) {
    const cols = KFEAT[X.p.feat].cols, n = Math.min(+X.p.ntr, sp.tr.length), tr = Uint32Array.from(sp.tr.subarray(0, n), (k) => lab[k]), D = A.design(K.F, 8, cols, tr, n), kind = X.p.model;
    mdl = { n, D, cols, kind, feat: X.p.feat, ep: 0, E: kind === "mlp" ? clamp(Math.round(60000 / n) + 22, 28, 220) : 0, done: false, loss: NaN, y: kind === "mlp" ? Int32Array.from(tr, (i) => K.lab[i]) : Float32Array.from(tr, (i) => K.lab[i]) };
    if (kind === "mlp") { mdl.net = A.mlpMake(cols.length, 12, 2, 5); mdl.p = (q, o) => mdl.net.proba(q, o, 1); if (sync) { while (mdl.ep < mdl.E) { mdl.loss = mdl.net.epoch(D.X, mdl.y, n, 32, 0.01); mdl.ep++; } finish(); } }
    else { const m = A.lrTrain(D.X, mdl.y, n, cols.length); mdl.p = m.p; mdl.w = m.w; finish(); }
    if (!mdl.done) { met = null; recolor(); card(); }
  }
  function finish() { mdl.done = true; pAll = new Float32Array(K.n); for (let i = 0; i < K.n; i++) pAll[i] = prob(i); const nt = sp.te.length; mdl.pt = new Float32Array(nt); mdl.yt = new Uint8Array(nt); for (let k = 0; k < nt; k++) { const i = lab[sp.te[k]]; mdl.pt[k] = pAll[i]; mdl.yt[k] = K.lab[i]; }
    const pr = []; for (let t = 0.05; t < 0.96; t += 0.05) { const q = A.prAt(mdl.pt, mdl.yt, nt, t); if (q.tp + q.fp > 0) pr.push([+pct(q.rec, 1), +pct(q.prec, 1)]); } X.plotSet(0, pr); metrics(); }
  function metrics() {
    if (!mdl || !mdl.done) return; const thr = +X.p.thr, nt = sp.te.length; met = A.prAt(mdl.pt, mdl.yt, nt, thr); let ss = 0, co = 0, nt2 = 0, cand = 0, candP = 0;
    for (let k = 0; k < nt; k++) if (mdl.pt[k] >= thr && !mdl.yt[k]) { const f = K.fl[lab[sp.te[k]]]; if (f & 2) ss++; else if (f & 4) co++; else nt2++; }
    for (let i = 0; i < K.n; i++) if (K.lab[i] === 2) { cand++; if (pAll[i] >= thr) candP++; } Object.assign(met, { ss, co, other: nt2, cand, candP });
    X.plotSet(1, [[+pct(met.rec, 1), +pct(met.prec, 1)]]); recolor(); surface(); card();
  }
  function surface() {   // p(lg P, lg гүн, lg хугацаа; бусад шинж = сургалтын дундаж) = босго гадаргуу: (x, y) торны цэг бүрд z-ийн дагуу анхны огтлолцлыг хайна
    if (!mdl || !mdl.done || !X.p.surf) { sg.setDrawRange(0, 0); return; } const D = mdl.D, thr = +X.p.thr, ok = new Uint8Array(GS * GS), NZ = 26; qv.fill(0);
    for (let j = 0; j < GS; j++) for (let i = 0; i < GS; i++) { const x = -70 + 146 * i / (GS - 1), y = -58 + 126 * j / (GS - 1), k = j * GS + i; qv[0] = (x / 40 + 1.1 - D.sc.mu[0]) / D.sc.sd[0]; qv[1] = (y / 22 + 3 - D.sc.mu[1]) / D.sc.sd[1]; let pz = 0, zz = 0, hit = false;
      for (let s = 0; s <= NZ; s++) { const z = -52 + 100 * s / NZ; qv[2] = (z / 45 + 0.6 - D.sc.mu[2]) / D.sc.sd[2]; const p = mdl.p(qv, 0); if (s > 0 && (p - thr) * (pz - thr) < 0) { zz = z - (100 / NZ) * (p - thr) / (p - pz); hit = true; break; } pz = p; }
      ok[k] = hit ? 1 : 0; sgp[k * 3] = x; sgp[k * 3 + 1] = y; sgp[k * 3 + 2] = zz; }
    let q = 0; for (let j = 0; j < GS - 1; j++) for (let i = 0; i < GS - 1; i++) { const a = j * GS + i, b = a + 1, c = a + GS, d = c + 1; if (ok[a] && ok[b] && ok[c]) { sgi[q++] = a; sgi[q++] = c; sgi[q++] = b; } if (ok[b] && ok[c] && ok[d]) { sgi[q++] = b; sgi[q++] = c; sgi[q++] = d; } }
    sg.attributes.position.needsUpdate = true; sg.index.needsUpdate = true; sg.setDrawRange(0, q); S.V.wake();
  }
  function pick(i) {
    sel = i; bl = null; const o = { per: Math.pow(10, K.lp[i]), durH: Math.pow(10, K.lt[i]), depth: Math.pow(10, K.ld[i]), imp: K.b[i], ror: Math.pow(10, K.lr[i]), snr: Math.pow(10, K.ls[i]) }; o.sec = K.lab[i] === 0 && (K.fl[i] & 2) ? 0.35 * o.depth : 0;
    LC = A.transitLC(o, 5 + K.id[i]); LC.o = o; dxyz(i, cc); aSel.pos.set(cc[0], cc[1], cc[2]);
    const bgd = K.lab[i] === 0 && (K.fl[i] & 4) && !(K.fl[i] & 2), eb = K.lab[i] === 0 && !bgd && (o.ror > 0.2 || (K.fl[i] & 2)), k = Math.min(o.ror, 1), aR = clamp(o.per / (Math.PI * o.durH / 24) * Math.sqrt(Math.max(0.05, (1 + k) ** 2 - Math.min(o.imp, 1 + k) ** 2)), 2.2, 400);
    geo = { k, b: Math.min(o.imp, 1 + k), aD: RS * clamp(aR, 2.2, 7), aR, eb, bgd, gas: Math.pow(10, K.lrp[i] || 0.3) > 4, o };
    host.setTemp(K.teff[i] > 2500 ? K.teff[i] : 5600); const pr = Math.max(k * RS, 0.12); plR.setR(pr); plG.setR(pr); comp.setR(clamp(k * RS, 0.8, RS * 0.95)); plR.show(!eb && !bgd && !geo.gas); plG.show(!eb && !bgd && geo.gas); comp.show(eb); bgA.show(bgd); bgB.show(bgd);
    orb.visible = !bgd; orb.position.copy(SYS); orb.scale.setScalar(geo.aD); orb.rotation.set(0, 0, 0); orb.rotateX(-Math.atan2(geo.b * RS, geo.aD)); card(); S.V.wake();
  }
  function secDepth(t, f, n, per, phase, dur) { let s = 0, c = 0, q = 0, so = 0, co = 0; for (let i = 0; i < n; i++) { const x = t[i] / per - phase, d1 = Math.abs(x - Math.round(x)) * per, y = x - 0.5, d2 = Math.abs(y - Math.round(y)) * per; if (d2 < dur * 0.4) { s += f[i]; q += f[i] * f[i]; c++; } else if (d1 > dur && d2 > dur) { so += f[i]; co++; } }
    if (c < 3 || !co) return null; const d = so / co - s / c, sd = Math.sqrt(Math.max(1e-14, q / c - (s / c) ** 2) / c); return { d, sig: d / sd }; }
  function runBLS() {
    if (!LC) return; const o = LC.o, t0 = performance.now(), f2 = A.detrend(LC.t, LC.f, LC.n, Math.max(1.5, 3 * o.durH / 24)), R = A.bls(LC.t, f2, LC.n, Math.min(0.4, LC.span / 12), LC.span / 2.05); if (!R) { X.note("Дохио олдсонгүй."); return; }
    const oe = A.oddEven(LC.t, f2, LC.n, R.per, R.phase, R.dur), se = secDepth(LC.t, f2, LC.n, R.per, R.phase, R.dur); bl = { R, f2, oe, se, ms: performance.now() - t0, ok: Math.abs(R.per / o.per - 1) < 0.02 }; card();
    X.row([A.koiName(K, sel), "BLS (" + R.np + " үе)", "—", "—", "—", "—", "P " + R.per.toFixed(4) + " х (кат. " + o.per.toFixed(4) + "); " + (R.depth * 1e6).toFixed(0) + " ppm (" + o.depth.toFixed(0) + "); с/т " + (oe ? oe.sig.toFixed(1) + "σ" : "—") + "; 2-р " + (se ? sgn(se.sig, 1) + "σ" : "—") + (bl.ok ? "" : "; ҮЕ БУРУУ") ]);   // богино тэмдэглэл — хүснэгт хэт өргөсөхгүй
    X.step(1);
  }
  function card() {
    if (!K) { cp.set("<h5>KOI хүснэгт ачаалж байна…</h5>"); return; } if (sel < 0 || !LC) return; const i = sel, o = LC.o, c = cp.c, w = cp.w, h = cp.h, L = K.lab[i], f = K.fl[i];
    c.fillStyle = "#060b16"; c.fillRect(0, 0, w, h); c.font = "9px Manrope,system-ui,sans-serif";
    if (!bl) { let lo = 1e9, hi = -1e9; for (let q = 0; q < LC.n; q++) { if (LC.f[q] < lo) lo = LC.f[q]; if (LC.f[q] > hi) hi = LC.f[q]; } c.fillStyle = "rgba(125,211,252,.8)"; for (let q = 0; q < LC.n; q++) c.fillRect(4 + (w - 8) * LC.t[q] / LC.span, 10 + (h - 24) * (hi - LC.f[q]) / (hi - lo), 1, 1); c.fillStyle = "#94a3b8"; c.fillText("түүхий муруй: " + LC.span.toFixed(0) + " хоног, " + LC.n + " цэг", 4, h - 3); }
    else { const R = bl.R, hw = Math.max(2.2 * R.dur, 2.5 * o.durH / 24), xs = [], ys = []; for (let q = 0; q < LC.n; q++) { const x = LC.t[q] / R.per - R.phase, dt = (x - Math.round(x)) * R.per; if (Math.abs(dt) < hw) { xs.push(dt); ys.push(bl.f2[q]); } }
      const lo = 1 - Math.max(1.6 * R.depth, 4 * LC.sig), hi = 1 + Math.max(0.5 * R.depth, 3 * LC.sig), px = (dt) => 4 + (w - 8) * (dt + hw) / (2 * hw), py = (v) => 8 + (h - 22) * (hi - v) / (hi - lo); c.fillStyle = "rgba(125,211,252,.7)"; for (let q = 0; q < xs.length; q++) c.fillRect(px(xs[q]), py(clamp(ys[q], lo, hi)), 1.3, 1.3);
      c.strokeStyle = "#ffd166"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(px(-hw), py(1)); c.lineTo(px(-R.dur / 2), py(1)); c.lineTo(px(-R.dur / 2), py(1 - R.depth)); c.lineTo(px(R.dur / 2), py(1 - R.depth)); c.lineTo(px(R.dur / 2), py(1)); c.lineTo(px(hw), py(1)); c.stroke(); c.fillStyle = "#94a3b8"; c.fillText("P = " + R.per.toFixed(4) + " хоногоор нугалсан · ±" + (hw * 24).toFixed(1) + " ц", 4, h - 3); }
    const why = []; if (f & 2) why.push("хоёрдогч хиртэлт (хос од)"); if (f & 4) why.push("центроид шилжсэн (арын од)"); if (f & 1) why.push("дамжилт биш хэлбэр"); if (f & 8) why.push("өөр одны эфемеридтэй давхцсан");
    cp.set("<h5>" + esc(A.koiName(K, i)) + "</h5><table><tr><td>Үе P</td><td>" + o.per.toFixed(4) + " хоног</td></tr><tr><td>Гүн · хугацаа</td><td>" + fmt.num(o.depth, 4) + " ppm · " + o.durH.toFixed(2) + " ц</td></tr><tr><td>Rp/R* · b · SNR</td><td>" + o.ror.toFixed(3) + " · " + o.imp.toFixed(2) + " · " + o.snr.toFixed(0) + "</td></tr><tr><td>Каталогийн ангилал</td><td><b style=\"color:" + (L === 1 ? "#4ade80\">батлагдсан гариг" : L === 0 ? "#f87171\">хуурамч эерэг" : "#93c5fd\">нэр дэвшигч") + "</b></td></tr>" +
      (why.length && L === 0 ? "<tr><td colspan=\"2\"><small>Шалтгаан: " + why.join(", ") + "</small></td></tr>" : "") + (mdl && mdl.done ? "<tr><td>Загварын магадлал</td><td><b>p = " + pAll[i].toFixed(2) + "</b> → " + (pAll[i] >= +X.p.thr ? "гариг" : "гариг биш") + "</td></tr>" : mdl ? "<tr><td>Сүлжээ сурч байна</td><td>" + mdl.ep + " / " + mdl.E + "</td></tr>" : "") + "</table>" + (K.mock ? MOCKNOTE : ""));
  }
  const MN = () => (mdl.kind === "mlp" ? "Мэдрэлийн сүлжээ (" + mdl.cols.length + " → 12 → 2)" : "Логистик регресс");
  function record() {
    if (!met) return; X.row([MN(), KFEAT[mdl.feat].n.replace(/:.*/, ""), mdl.n, (+X.p.thr).toFixed(2), +pct(met.prec, 1), +pct(met.rec, 1), "F1 " + met.f1.toFixed(2) + "; FP " + met.fp + " (хос " + met.ss + ", арын од " + met.co + ")"]); X.step(2);
    const rows = (X.rows || []).filter((r) => typeof r[4] === "number"); if (rows.length >= 3) { const hiT = rows.reduce((a, r) => (+r[3] > +a[3] ? r : a)), loT = rows.reduce((a, r) => (+r[3] < +a[3] ? r : a)); X.step(4);
      X.result("<b>Нарийвчлал ба бүрэн илрүүлэлтийн солилцоо.</b> Босго " + loT[3] + " үед: нарийвчлал " + loT[4] + "%, бүрэн илрүүлэлт " + loT[5] + "%; босго " + hiT[3] + " үед: " + hiT[4] + "% ба " + hiT[5] + "%. Босгыг өндөрлөх тусам «гариг» гэсэн хариу найдвартай болох ч жинхэнэ гаригийн зарим нь алдагдана. Хуурамч эерэгийн дийлэнх нь <b>хиртэлтэт хос од</b> ба <b>арын одны хиртэлт</b> — тиймээс центроидын зөрүү, сондгой–тэгш гүний шинжийг нэмэхэд чанар огцом сайжирдаг. Сурсан загвар шалгалтын түүвэрт л ингэж ажиллана: өөр дурангийн өгөгдөлд дахин шалгах ёстой."); }
  }
  function build(Kd) {
    K = Kd; const l = []; for (let i = 0; i < K.n; i++) if (K.lab[i] < 2) l.push(i); lab = Uint32Array.from(l); sp = A.splitIdx(lab.length, 0.3, 21);
    pts = dots(S, K.n, { pow: 1, ref: 1, gain: S.lo ? 0.8 : 0.7, min: 2, max: 22 }); for (let i = 0; i < K.n; i++) { dxyz(i, cc); pts.set(i, cc[0], cc[1], cc[2], 1, 1, 1, 1); } pts.up(); recolor(); choose(X.p.koi);
  }
  function choose(v) { if (!K) return; let i = K.id.indexOf(+v); if (i < 0) i = K.lab.indexOf(1); if (i < 0) i = 0; pick(i); }
  loadBin("adx_koi", A.parseKoi, () => A.mockKoi()).then((Kd) => { if (!S.dead) build(Kd); });
  return {
    goal: "«Кеплер» дуран 150 000 одны гэрлийг 4 жил хэмжиж 9000 гаруй <b>дамжин өнгөрөлт маягийн дохио (KOI)</b> илрүүлсэн ч талаас илүү нь гариг биш — хиртэлтэт хос од юм. NASA-гийн <b>бодит KOI хүснэгт</b> дээр ангилагч загварыг өөрөө сургаж, <b>шалгалтын түүвэр</b> дээр нарийвчлал (precision), бүрэн илрүүлэлт (recall)-ийг хэмжин, босгыг өөрчлөхөд юу болохыг судална. Гэрлийн муруйд <b>BLS</b> алгоритмаар үе хайж шинжүүд хаанаас гардгийг харна.",
    kit: ["NASA Exoplanet Archive: KOI хүснэгт (2746 батлагдсан, 4581 хуурамч, 1872 нэр дэвшигч)", "8 шинж: P, гүн, хугацаа, b, Rp/R*, SNR, центроидын зөрүү, сондгой–тэгш", "Гэрлийн муруйн загвар + тренд арилгагч + BLS үе хайгч", "Логистик регресс ба мэдрэлийн сүлжээ", "Сургалт 70% / шалгалт 30%; босго тохируулагч", "Од–гаригийн 3D загвар"],
    theory: "<b>Дохио</b>: гариг одны урдуур өнгөрөхөд гэрэл δ ≈ (R<sub>p</sub>/R<sub>*</sub>)² хэмжээгээр буурна (Дэлхий–Нар: 84 ppm). <b>BLS</b>: муруйг туршилтын үе бүрээр нугалж хайрцаг хэлбэрийн хонхрыг хайна.<br><b>Хуурамч дохио</b>: хиртэлтэт хос од — гүн, V хэлбэртэй, сондгой ба тэгш дугаартай хонхор өөр гүнтэй, эсвэл хагас үед хоёрдогч хиртэлттэй; арын од — хонхрын үеэр гэрлийн төв (центроид) шилжинэ.<br><b>Ангилагч</b>: p = σ(w·x + b) (логистик регресс) эсвэл жижиг мэдрэлийн сүлжээ. p ≥ босго бол «гариг».<br><b>Нарийвчлал</b> = TP/(TP+FP) — «гариг» гэсний хэд нь үнэн; <b>бүрэн илрүүлэлт</b> = TP/(TP+FN) — жинхэнэ гаригийн хэдийг олсон. Хоёулаа зэрэг 100% байж чаддаггүй.",
    safety: "KOI хүснэгтийн бүх тоо бодит. Харин гэрлийн муруй нь бодит параметрээр сэргээсэн ЗАГВАР (жинхэнэ Kepler-ийн цуваа биш); урт үетэй дохиог 2400 цэгт нягтруулсан; BLS ажиглалтын уртын 1/12…1/2 мужид л хайна, хайрцаг хэлбэрээр дөхдөг тул V хэлбэрийн хонхрын гүнийг дутуу үнэлнэ. «Батлагдсан» гэсэн шошго өөрөө төгс биш. Одны систем: гаригийн хэмжээ ба b бодит харьцаатай, тойрог замын радиусыг 2.2–7 R<sub>*</sub> болгож шахсан. Шийдвэрийн гадаргууг бусад шинжийг дундаж утгад нь барьж зурсан.",
    steps: ["Шинжийн огторгуйд нис: ногоон — батлагдсан гариг, улаан — хуурамч, саарал — нэр дэвшигч. Гүн, удаан дохионууд аль өнгө вэ?", "«Үе хайх (BLS)» дарж сонгосон KOI-ийн үеийг ол; «Эх од» руу очиж дамжилтыг ажигла. Хуурамч KOI-744.01-д давтаж сондгой–тэгш, хоёрдогч хиртэлтийн σ-г харьцуул.", "«Сургаж, бүртгэх» дар: шалгалтын түүврийн нарийвчлал, бүрэн илрүүлэлт бүртгэгдэнэ. Улбар шар — хуурамч эерэг, ягаан — алдсан гариг.", "«Босго»-г 0.2, 0.5, 0.8 болгож тус бүрд бүртгэ; PR муруй дээрх цэг хэрхэн шилжиж байна?", "Шинжийг 3 → 5 → 6 → 8 болгож дахин сурга: аль шинж хамгийн их тус болов?", "Сургалтын түүврийг 30, 100 болгож багасга; загварыг логистик регресс болгож харьцуул (шугаман зааг яагаад хүрэлцэхгүй вэ?)."],
    params: [
      { k: "koi", n: "KOI", opts: KSEL, v: 75201 },
      { k: "feat", n: "Шинж", opts: Object.keys(KFEAT).map((k) => [k, KFEAT[k].n]), v: "f8" },
      { k: "model", n: "Загвар", opts: [["mlp", "Мэдрэлийн сүлжээ"], ["lr", "Логистик регресс"]], v: "mlp" },
      { k: "ntr", n: "Сургалтын дохионы тоо", opts: [[99999, "Бүгд (≈ 5100)"], [1000, "1000"], [300, "300"], [100, "100"], [30, "30"]], v: 99999 },
      { k: "thr", n: "Босго p", u: "", min: 0.05, max: 0.95, step: 0.05, v: 0.5 },
      { k: "surf", n: "Шийдвэрийн гадаргуу", bool: true, v: true },
    ],
    actions: [{ k: "train", n: "Сургаж, бүртгэх", pri: true, icon: "plus" }, { k: "bls", n: "Үе хайх (BLS)", icon: "timer" }, { k: "rand", n: "Санамсаргүй нэр дэвшигч", icon: "shuffle" }, { k: "home", n: "Бүхэлд нь харах", icon: "eye" }],
    chart: { x: "Бүрэн илрүүлэлт (recall), %", y: "Нарийвчлал (precision), %", type: "both", series: [{ n: "Босгыг 0.05…0.95 гүйлгэхэд", c: "#2563eb" }, { n: "Одоогийн босго", c: "#e11d48" }] },
    cols: ["Объект / загвар", "Шинж", "N сургалт", "Босго", "Нарийвчлал, %", "Бүрэн илрүүлэлт, %", "Тэмдэглэл"],
    reset() { mdl = null; met = null; pAll = null; bl = null; sg.setDrawRange(0, 0); if (K) { recolor(); choose(X.p.koi); } else card(); S.frame({ center: [34, 4, 0], w: 250, h: 150, dir: [0.3, 0.22, 1] }); },
    onParam(k, v) {
      if (!K) return; if (k === "koi") { choose(v); X.step(0); } else if (k === "thr") { metrics(); if (!mdl) card(); X.step(3); } else if (k === "surf") surface(); else if (k === "feat") X.step(4); else if (k === "ntr" || k === "model") X.step(5);
    },
    onAction(k) {
      if (k === "home") { S.goHome(); return; } if (!K) { X.note("Хүснэгт ачаалж байна — түр хүлээнэ үү."); return; }
      if (k === "bls") { runBLS(); return; }
      if (k === "rand") { const c = []; for (let i = 0; i < K.n; i++) if (K.lab[i] === 2) c.push(i); if (!c.length) return; const r = A.rng(991 + 7 * randN++); pick(c[(r() * c.length) | 0]); X.note(A.koiName(K, sel) + " — нэр дэвшигч" + (mdl && mdl.done ? ": загвар p = " + pAll[sel].toFixed(2) : "")); return; }
      const same = mdl && mdl.done && mdl.feat === X.p.feat && mdl.kind === X.p.model && mdl.n === Math.min(+X.p.ntr, sp.tr.length); if (same) { record(); return; }
      fit(false); if (mdl.done) record(); else X.note("Сүлжээ сурч байна: " + mdl.E + " тойрог…");
    },
    tick(dt) {
      if (mdl && !mdl.done && mdl.kind === "mlp") { const t0 = performance.now(); while (mdl.ep < mdl.E && performance.now() - t0 < 9) { mdl.loss = mdl.net.epoch(mdl.D.X, mdl.y, mdl.n, 32, 0.01); mdl.ep++; } if (mdl.ep >= mdl.E) { finish(); record(); } else if (performance.now() - lastSurf > 500) { lastSurf = performance.now(); card(); } }
      if (geo) { ph = (ph + dt * TAU / 9) % TAU; const s = Math.sin(ph), c = Math.cos(ph), x = SYS.x + geo.aD * s, y = SYS.y + geo.b * RS * c, z = SYS.z + geo.aD * c; plR.pos.set(x, y, z); plG.pos.set(x, y, z); comp.pos.set(x, y, z); bgB.pos.set(bgA.pos.x + 5.2 * s, bgA.pos.y + 0.6 * c, bgA.pos.z + 5.2 * c); S.V.wake(); }
    },
    busy: () => !!(mdl && !mdl.done),
    read() {
      if (!K) return [["Хүснэгт", "ачаалж байна…"]]; let flux = 1; if (geo && !geo.bgd && Math.cos(ph) > 0) { const d = Math.hypot(geo.aD * Math.sin(ph), geo.b * RS * Math.cos(ph)) / RS, k = geo.k; let ov = 0; if (d < 1 - k) ov = k * k; else if (d < 1 + k) { const a = Math.acos(clamp((d * d + k * k - 1) / (2 * d * k), -1, 1)), b = Math.acos(clamp((d * d + 1 - k * k) / (2 * d), -1, 1)); ov = (k * k * a + b - 0.5 * Math.sqrt(Math.max(0, (-d + k + 1) * (d + k - 1) * (d - k + 1) * (d + k + 1)))) / Math.PI; } flux = 1 - ov * (geo.eb ? 0.5 : 1); }
      return [["Сонгосон", sel >= 0 ? A.koiName(K, sel) : "—"], ["Гэрэлтэлт (геометр загвар)", flux.toFixed(5)], ["Нарийвчлал", met ? pct(met.prec, 1) : "—", "%"], ["Бүрэн илрүүлэлт", met ? pct(met.rec, 1) : "—", "%"], ["Хуурамч эерэг / алдсан", met ? met.fp + " / " + met.fn : "—"], ["Нэр дэвшигчээс «гариг»", met ? met.candP + " / " + met.cand : "—"], ["Сургалт", mdl ? (mdl.done ? mdl.n + " дохио, дууссан" : mdl.ep + " / " + mdl.E + " тойрог") : "—"]];
    },
    snap: () => ({}), load() {},
  };
} };

/* ======================= m07 — Сансрын өгөгдөлд Big Data шинжилгээ хийх =======================
   Том каталог: Gaia DR3 ≈ 1.8 тэрбум эх үүсвэр (Gaia Collaboration, Vallenari et al. 2023, A&A 674, A1) — хөтөч дээр багтахгүй тул Сүүн замын хэлбэртэй ЗАГВАР каталог (ALG.mockGalaxy, 10⁴…10⁶ цэг).
   Бодит өгөгдөл: Hipparcos-ийн 8870 од (adx_hip.bin) — конусан хайлт, DBSCAN (байрлал + хурдны 6 хэмжээст огторгуйд), MapReduce маягийн HR нягтын зураг.
   Мэдэгдэж буй бөөгнөрлийн төв (α°, δ°, зай пк) — ойролцоо: Гиад (66.7, +15.9, 47), Плеяд (56.8, +24.1, 120–136), Их баавгайн бүлгийн цөм (184, +56.5, 25),
   Вероникийн үс / Melotte 111 (186, +26, 86), α Персей / Melotte 20 (51, +49, 175), IC 2602 (160.7, −64.4, 150), IC 2391 (130, −53, 150), Хилэнц–Кентавр (240, −30, 130). */
const OCL = [["Гиад", 66.7, 15.9, 47], ["Мичид (Плеяд)", 56.8, 24.1, 125], ["Их баавгайн бүлэг", 184, 56.5, 25], ["Вероникийн үс (Mel 111)", 186, 26, 86], ["α Персей (Mel 20)", 51, 49, 175], ["IC 2602", 160.7, -64.4, 150], ["IC 2391", 130, -53, 150], ["Хилэнц–Кентавр", 240, -30, 130]];
const M7D = { m5: { n: "Загвар каталог, 10⁵ од", N: 1e5 }, hip: { n: "Hipparcos, 8870 од (бодит)", N: 0 }, m4: { n: "Загвар каталог, 10⁴ од", N: 1e4 }, m6: { n: "Загвар каталог, 10⁶ од", N: 1e6 } };
const M7DIR = { gc: ["Галактикийн төв рүү (l = 0°)", [1, 0, 0]], l90: ["Эргэлтийн дагуу (l = 90°)", [0, 1, 0]], anti: ["Төвийн эсрэг (l = 180°)", [-1, 0, 0]], ngp: ["Галактикийн хойд туйл руу", [0, 0, 1]] };
MODES.m07 = { title: "Сансрын өгөгдөлд Big Data шинжилгээ хийх", scene: { unit: C.PC, sky: false, sun: false, clock: { rate: 0, show: false }, fly: { k: 0.8, base: 4000 }, extent: 90000, seed: 17 }, make(S, X) {
  const T = S.T, NR = S.lo ? 120000 : 300000, TG = 8, HALF = 17500, SUN = [-8200, 0, 20]; S.V.scene.background = new T.Color(0x000003);
  const g2t = (x, y, z, out, o = 0) => { out[o] = x; out[o + 1] = z; out[o + 2] = -y; return out; }, cc = [0, 0, 0], camU = new T.Vector3();
  let H = null, hip = null, hipG = null, hipTree = null, drawn = 0, lastLod = 0, clusters = [], hr = null; const TM = [new Map(), new Map()], trees = {}, cp = cardPlus(S, 200, 200), sets = {};
  // ---- LOD хавтангууд (8×8 багана): хавтан бүр өөрийн цэгэн үүл; ойртох тусам илүү олон цэг зурна
  const P = A.mockGalaxy(NR), tl = Array.from({ length: TG * TG }, () => []), tiles = [];
  for (let i = 0; i < NR; i++) { const tx = clamp(Math.floor((P[i * 3] + HALF) / (2 * HALF) * TG), 0, TG - 1), ty = clamp(Math.floor((P[i * 3 + 1] + HALF) / (2 * HALF) * TG), 0, TG - 1); tl[ty * TG + tx].push(i); }
  const rn = A.rng(5), boxes = segs(S, TG * TG * 24, { vc: true, opacity: 0.55, add: true });
  let nb = 0; tl.forEach((ids, k) => { if (ids.length < 8) return; const d = dots(S, ids.length, { pow: 1, ref: 1, gain: 0.6, min: 1.6, max: 7 }), tx = k % TG, ty = (k / TG) | 0, w = 2 * HALF / TG, x0 = -HALF + tx * w, y0 = -HALF + ty * w;
    ids.forEach((i, q) => { const R = Math.hypot(P[i * 3], P[i * 3 + 1]), u = rn(), warm = R < 1800 ? 1 : u < 0.55 ? 0.7 : 0; g2t(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], cc); d.set(q, cc[0], cc[1], cc[2], 0.75 + 0.25 * warm, 0.72 + 0.1 * warm, 1 - 0.45 * warm, 34 + 30 * u * u); }); d.up();
    const zb = 600, cs = [[x0, y0], [x0 + w, y0], [x0 + w, y0 + w], [x0, y0 + w]], e = []; for (let q = 0; q < 4; q++) { const a = cs[q], b = cs[(q + 1) % 4]; e.push([a[0], a[1], -zb], [b[0], b[1], -zb], [a[0], a[1], zb], [b[0], b[1], zb], [a[0], a[1], -zb], [a[0], a[1], zb]); }
    const t = { d, n: ids.length, c: new T.Vector3(x0 + w / 2, 0, -(y0 + w / 2)), b0: nb, frac: 1 }; for (const p of e) { g2t(p[0], p[1], p[2], cc); boxes.set(nb, cc[0], cc[1], cc[2]); nb++; } tiles.push(t); });
  boxes.up(nb);
  const sunB = anchor(S, "sun", "Нар ба Hipparcos-ийн одод", g2t(SUN[0], SUN[1], SUN[2], [0, 0, 0]), 220, "#ffe9a8", 9), gcB = anchor(S, "gc", "Галактикийн төв", [0, 0, 0], 1500, "#fde68a", 7);
  const cone = segs(S, 2 * 24 + 2 * 48, { color: "#ffd166", opacity: 0.9, depthTest: false, order: 8 }), leafBox = segs(S, 500 * 24, { color: "#22d3ee", opacity: 0.55, add: true, depthTest: false, order: 7 }), hits = dots(S, 6000, { pow: 1, ref: 1, gain: 2.2, min: 3.2, max: 14, depthTest: false, order: 9 });
  cone.l.visible = leafBox.l.visible = hits.m.visible = false; const clMarks = [];
  function lod(force) {
    camU.copy(S.V.camera.position).sub(S.root.position); let tot = 0, k = 0;
    for (const t of tiles) { const dist = Math.max(1, camU.distanceTo(t.c)), fr = clamp((20000 / dist) ** 2, 0.18, 1); if (force || Math.abs(fr - t.frac) > 0.02 * t.frac) { t.frac = fr; t.d.g.setDrawRange(0, Math.max(8, Math.round(t.n * fr))); t.d.u.uGain.value = (S.lo ? 0.62 : 0.5) * Math.pow(fr, -0.3); t.d.u.uRef.value = Math.pow(fr, -0.25);
        const c = fr > 0.7 ? [0.2, 0.9, 0.4] : fr > 0.2 ? [0.95, 0.8, 0.2] : [0.9, 0.3, 0.3]; for (let q = 0; q < 24; q++) { boxes.col[(t.b0 + q) * 3] = c[0] * 0.28; boxes.col[(t.b0 + q) * 3 + 1] = c[1] * 0.28; boxes.col[(t.b0 + q) * 3 + 2] = c[2] * 0.28; } k++; }
      tot += Math.max(8, Math.round(t.n * t.frac)); }
    drawn = tot; if (k) { boxes.g.attributes.color.needsUpdate = true; S.V.wake(); }
  }
  function hipColors() {
    if (!hip) return; const memb = new Int32Array(H.n).fill(-1); clusters.forEach((c, q) => { for (const i of c.mem) memb[i] = q; });
    for (let i = 0; i < H.n; i++) { const q = memb[i]; if (q >= 0) { const col = new T.Color().setHSL((q * 0.618) % 1, 0.9, 0.6); hip.col[i * 3] = col.r; hip.col[i * 3 + 1] = col.g; hip.col[i * 3 + 2] = col.b; hip.sz[i] = 3.6; } else { const c = SP.tempRGB(SP.bv2T(H.bv[i])), f = clusters.length ? 0.3 : 0.9; hip.col[i * 3] = c[0] * f; hip.col[i * 3 + 1] = c[1] * f; hip.col[i * 3 + 2] = c[2] * f; hip.sz[i] = 1.5; } }
    hip.up(false, true, true);
  }
  function build(Hd) {
    H = Hd; if (H.mock) M7D.hip = { n: "ЗАГВАР одод (каталог ачаалагдсангүй)", N: 0 }; hipG = new Float32Array(H.n * 3); hip = dots(S, H.n, { pow: 1, ref: 1, gain: S.lo ? 1.9 : 1.6, min: 1.6, max: 12, fade: true, floor: 0.004 });
    for (let i = 0; i < H.n; i++) { const g = A.eq2gal(H.X[i * 3], H.X[i * 3 + 1], H.X[i * 3 + 2]); hipG[i * 3] = SUN[0] + g[0]; hipG[i * 3 + 1] = SUN[1] + g[1]; hipG[i * 3 + 2] = SUN[2] + g[2]; g2t(hipG[i * 3], hipG[i * 3 + 1], hipG[i * 3 + 2], cc); hip.set(i, cc[0], cc[1], cc[2], 1, 1, 1, 1.5); }
    hip.up(); hipColors(); card();
  }
  function getSet(key) {   // өгөгдлийн олонлог + октамод (нэг удаа байгуулж хадгална; байгуулах хугацааг хэмжинэ)
    if (sets[key]) return sets[key]; let Q, n; if (key === "hip") { if (!H) return null; Q = hipG; n = H.n; } else { n = M7D[key].N; Q = n <= NR ? P.subarray(0, n * 3) : A.mockGalaxy(n); }
    const t0 = performance.now(), tree = A.octBuild(Q, n, 40); sets[key] = { tree, n, build: performance.now() - t0, rmax: key === "hip" ? 200 : 3000 }; return sets[key];
  }
  const timeIt = (fn, minMs, minReps) => { fn(); let reps = 0, t = 0; const t0 = performance.now(); do { fn(); reps++; t = performance.now() - t0; } while ((t < minMs || reps < minReps) && reps < 4000); return t / reps; };
  function query() {
    const key = X.p.data, st = getSet(key); if (!st) { X.note("Каталог ачаалж байна — түр хүлээнэ үү."); return; } const th = +X.p.theta * D2R, ct = Math.cos(th), sn = Math.sin(th), d = M7DIR[X.p.dir][1], Tr = st.tree, out = new Uint32Array(6000), leaves = new Int32Array(500);
    const run = () => A.octCone(Tr, SUN[0], SUN[1], SUN[2], d[0], d[1], d[2], ct, sn, st.rmax, out, leaves), res = run(), tI = timeIt(run, 25, 8), nB = A.bruteCone(Tr.Q, st.n, SUN[0], SUN[1], SUN[2], d[0], d[1], d[2], ct, st.rmax), tB = timeIt(() => A.bruteCone(Tr.Q, st.n, SUN[0], SUN[1], SUN[2], d[0], d[1], d[2], ct, st.rmax), 25, 3);
    // 3D: конус, зочилсон навчнууд, олдсон цэгүүд
    const ax = new T.Vector3(...g2t(d[0], d[1], d[2], cc)), u = new T.Vector3(0, 1, 0).cross(ax); if (u.lengthSq() < 1e-6) u.set(1, 0, 0); u.normalize(); const v = new T.Vector3().crossVectors(ax, u), a0 = new T.Vector3(...g2t(SUN[0], SUN[1], SUN[2], cc)), R = st.rmax; let q = 0; const rim = [];
    for (let k = 0; k < 48; k++) { const a = k / 48 * TAU; rim.push(new T.Vector3().copy(a0).addScaledVector(ax, R * ct).addScaledVector(u, R * sn * Math.cos(a)).addScaledVector(v, R * sn * Math.sin(a))); }
    for (let k = 0; k < 48; k++) { const p1 = rim[k], p2 = rim[(k + 1) % 48]; cone.set(q++, p1.x, p1.y, p1.z); cone.set(q++, p2.x, p2.y, p2.z); if (k % 2 === 0) { cone.set(q++, a0.x, a0.y, a0.z); cone.set(q++, p1.x, p1.y, p1.z); } } cone.up(q); cone.l.visible = true;
    let b = 0; const E = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]]; for (let k = 0; k < res.nl; k++) { const nd = leaves[k], h = Tr.hh[nd]; for (const [e0, e1] of E) for (const e of [e0, e1]) { g2t(Tr.cx[nd] + (e & 1 ? h : -h), Tr.cy[nd] + (e & 2 ? h : -h), Tr.cz[nd] + (e & 4 ? h : -h), cc); leafBox.set(b++, cc[0], cc[1], cc[2]); } } leafBox.up(b); leafBox.l.visible = true;
    const nh = Math.min(res.found, 6000), hs = key === "hip" ? 4 : 30; for (let k = 0; k < 6000; k++) { if (k < nh) { const i = out[k]; g2t(Tr.Q[i * 3], Tr.Q[i * 3 + 1], Tr.Q[i * 3 + 2], cc); hits.set(k, cc[0], cc[1], cc[2], 1, 0.85, 0.3, hs); } else hits.sz[k] = 0; } hits.up(); hits.m.visible = true;
    const sp = tB / tI; X.row(["Конусан хайлт", M7D[key].n, st.n, "θ = " + X.p.theta + "°, R ≤ " + st.rmax + " пк, " + M7DIR[X.p.dir][0], res.found + (res.found === nB ? " од (хоёр арга тохирсон)" : " ≠ " + nB + " (!)") + "; шалгасан " + res.tested + " цэг, " + res.visited + " зангилаа; индекс байгуулах " + st.build.toFixed(0) + " мс", +tB.toFixed(3), +tI.toFixed(4), +sp.toFixed(0)]);
    { const x = +Math.log10(st.n).toFixed(2); TM[0].set(x, +Math.log10(Math.max(tB, 1e-4)).toFixed(3)); TM[1].set(x, +Math.log10(Math.max(tI, 1e-4)).toFixed(3)); for (const s of [0, 1]) X.plotSet(s, [...TM[s]].sort((a, b) => a[0] - b[0])); }   // өгөгдлийн багц бүрийн сүүлийн хэмжилт, N-ээр эрэмбэлсэн (зигзаггүй)
    X.step(1);
    const done = new Set((X.rows || []).filter((r) => r[0] === "Конусан хайлт").map((r) => r[2])); if (done.size >= 3) { X.step(2); X.result("<b>Индекс хэмжээ өсөх тусам үнэ цэнтэй.</b> Шууд хайлт каталогийн мөр бүрийг шалгадаг тул хугацаа нь N-тэй шууд пропорциональ (графикт налуу ≈ 1). Октамод конустай огтлолцохгүй бүх «хайрцгийг» нэг шалгалтаар хаядаг тул зөвхөн хариуны ойролцоох цэгүүдийг л шалгана — сүүлийн хэмжилтэд " + sp.toFixed(0) + " дахин хурдан. 1.8 тэрбум мөртэй Gaia каталогт шууд хайлт энэ хөтөч дээр ≈ " + fmt.num(tB / st.n * 1.8e9 / 1000, 2) + " с, индекстэй бол миллисекундийн дотор. Төлбөр нь: индексийг нэг удаа байгуулах хугацаа (" + st.build.toFixed(0) + " мс) ба санах ой."); }
    if (key === "hip") S.view({ pos: [a0.x - ax.x * 420 + 150, a0.y + 260, a0.z - ax.z * 420 + 380], target: [a0.x + ax.x * 60, a0.y + ax.y * 60, a0.z + ax.z * 60] }, 1.2, true);
  }
  function runDB() {
    if (!H) { X.note("Каталог ачаалж байна — түр хүлээнэ үү."); return; } const er = +X.p.eps, ev = 5, mp = +X.p.minpts, sel = []; for (let i = 0; i < H.n; i++) if (H.good[i] && H.d[i] < 250 && Number.isFinite(H.rv[i])) sel.push(i);
    const n = sel.length, F = new Float32Array(n * 6); sel.forEach((i, k) => { for (let c = 0; c < 3; c++) { F[k * 6 + c] = H.X[i * 3 + c] / er; F[k * 6 + 3 + c] = H.Vel[i * 3 + c] / ev; } }); const t0 = performance.now(), R = A.dbscan(F, n, 6, 1, mp), ms = performance.now() - t0;
    for (const m of clMarks) m.remove(); clMarks.length = 0; clusters = [];
    for (let c = 0; c < R.nc; c++) { const mem = []; let x = 0, y = 0, z = 0, vx = 0, vy = 0, vz = 0; for (let k = 0; k < n; k++) if (R.lab[k] === c) { const i = sel[k]; mem.push(i); x += H.X[i * 3]; y += H.X[i * 3 + 1]; z += H.X[i * 3 + 2]; vx += H.Vel[i * 3]; vy += H.Vel[i * 3 + 1]; vz += H.Vel[i * 3 + 2]; }
      const m = mem.length; x /= m; y /= m; z /= m; const d = Math.hypot(x, y, z), ra = (Math.atan2(y, x) * R2D + 360) % 360, de = Math.asin(z / d) * R2D; let name = "Нэргүй бүлэг";
      for (const [nm, cra, cde, cd] of OCL) { const cs = Math.sin(de * D2R) * Math.sin(cde * D2R) + Math.cos(de * D2R) * Math.cos(cde * D2R) * Math.cos((ra - cra) * D2R); if (Math.acos(clamp(cs, -1, 1)) * R2D < 12 && Math.abs(d - cd) / cd < 0.35) { name = nm; break; } }
      const g = A.eq2gal(x, y, z), p3 = new T.Vector3(...g2t(SUN[0] + g[0], SUN[1] + g[1], SUN[2] + g[2], cc)); clusters.push({ mem, d, name, v: Math.hypot(vx, vy, vz) / m, p3 }); clMarks.push(S.mark(p3, name + " · " + m + " од · " + d.toFixed(0) + " пк", { color: "#" + new T.Color().setHSL((c * 0.618) % 1, 0.9, 0.72).getHexString() })); }
    hipColors(); const noise = R.lab.reduce((a, v) => a + (v < 0 ? 1 : 0), 0);
    X.row(["DBSCAN бөөгнөрөл хайлт", M7D.hip.n, n, "ε = " + er + " пк ба " + ev + " км/с; minPts = " + mp, clusters.length ? clusters.length + " бүлэг: " + clusters.map((c) => c.name + " " + c.mem.length).join(", ") + "; шуугиан " + noise : "бүлэг олдсонгүй (шуугиан " + noise + ")", +ms.toFixed(1), "—", "—"]); X.step(3);
    cone.l.visible = leafBox.l.visible = hits.m.visible = false; const a0 = sunB.pos; S.view({ pos: [a0.x + 90, a0.y + 190, a0.z + 330], target: [a0.x, a0.y, a0.z] }, 1.2, true);
  }
  function runMR() {
    if (!H) { X.note("Каталог ачаалж байна — түр хүлээнэ үү."); return; } const NBIN = 40, parts = 4, t0 = performance.now(), partial = [], info = [];
    for (let p = 0; p < parts; p++) { const m = new Map(); let rows = 0; for (let i = p; i < H.n; i += parts) { if (!H.good[i]) continue; rows++; const bx = Math.floor((H.bv[i] + 0.3) / 2.2 * NBIN), by = Math.floor((H.Mv[i] + 7) / 16 * NBIN); if (bx < 0 || bx >= NBIN || by < 0 || by >= NBIN) continue; const key = by * NBIN + bx; m.set(key, (m.get(key) || 0) + 1); } partial.push(m); info.push([rows, m.size]); }   // map + combine
    const grid = new Uint32Array(NBIN * NBIN); for (const m of partial) for (const [k, v] of m) grid[k] += v; const ms = performance.now() - t0; let mx = 0, mk = 0, ne = 0, tot = 0; for (let k = 0; k < grid.length; k++) { if (grid[k]) ne++; tot += grid[k]; if (grid[k] > mx) { mx = grid[k]; mk = k; } }   // reduce
    hr = { grid, NBIN, info, mx, ms, tot }; card();
    X.row(["MapReduce: HR нягтын зураг", M7D.hip.n, tot, parts + " хэсэг → түлхүүр (B−V, M_V) → " + NBIN + "×" + NBIN + " нүд", ne + " хоосон биш нүд; хамгийн нягт: B−V ≈ " + ((mk % NBIN + 0.5) / NBIN * 2.2 - 0.3).toFixed(2) + ", M_V ≈ " + ((Math.floor(mk / NBIN) + 0.5) / NBIN * 16 - 7).toFixed(1) + " (" + mx + " од)", +ms.toFixed(2), "—", "—"]); X.step(4);
  }
  function card() {
    if (!hr) { cp.hide(); S.card("<h5>Каталогийн масштаб</h5><table><tr><td>Hipparcos (1997)</td><td>118 218 од</td></tr><tr><td>Энд: V ≤ 6.5</td><td>" + (H ? fmt.num(H.n, 5) : "…") + " од</td></tr><tr><td>Gaia DR3 (2022)</td><td>≈ 1.8 тэрбум</td></tr><tr><td>Энэ загвар</td><td>" + fmt.num(NR, 6) + " цэг, " + tiles.length + " хавтан</td></tr></table><small>Хавтангийн хүрээ: <span style=\"color:#4ade80\">ногоон</span> — бүх цэг, <span style=\"color:#facc15\">шар</span> — хэсэгчлэн, <span style=\"color:#f87171\">улаан</span> — бүдүүн түвшин. Галактикийн цэгүүд — ЗАГВАР өгөгдөл.</small>" + (H && H.mock ? MOCKNOTE : "")); return; }
    const c = cp.c, w = cp.w, h = cp.h, n = hr.NBIN, cw = (w - 26) / n, chh = (h - 18) / n, col = [0, 0, 0]; c.fillStyle = "#060b16"; c.fillRect(0, 0, w, h);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = hr.grid[j * n + i]; if (!v) continue; heat(0.25 + 0.75 * Math.log(1 + v) / Math.log(1 + hr.mx), col); c.fillStyle = "rgb(" + ((col[0] * 255) | 0) + "," + ((col[1] * 255) | 0) + "," + ((col[2] * 255) | 0) + ")"; c.fillRect(22 + i * cw, 2 + j * chh, cw + 0.4, chh + 0.4); }
    c.fillStyle = "#94a3b8"; c.font = "9px Manrope,system-ui,sans-serif"; c.fillText("B−V →", w - 40, h - 3); c.fillText("−0.3", 20, h - 3); c.fillText("0.8", 22 + cw * n / 2 - 6, h - 3); c.fillText("−7", 4, 10); c.fillText("M_V", 2, h / 2); c.fillText("+9", 4, h - 20);
    cp.set("<h5>HR диаграммын нягтын зураг</h5><small>" + hr.info.map((q, k) => "Ажилчин " + (k + 1) + ": " + q[0] + " мөр → " + q[1] + " түлхүүр").join("<br>") + "<br>Нэгтгэл (reduce): " + fmt.num(hr.tot, 5) + " од, " + hr.ms.toFixed(1) + " мс</small>");
  }
  loadBin("adx_hip", A.parseHip, () => A.mockHip()).then((Hd) => { if (!S.dead) build(Hd); });
  S.anim(() => { const now = performance.now(); if (now - lastLod > 120) { lastLod = now; lod(false); } });
  return {
    goal: "Орчин үеийн тоймууд тэрбум тэрбум мөр өгөгдөл үйлдвэрлэдэг: Gaia — 1.8 тэрбум од. Ийм каталогийг <b>яаж зурах, яаж хайх, яаж нэгтгэх вэ?</b> Нарийвчлалын түвшинтэй (LOD) хавтангуудаар зурсан галактик дотуур нисэж, <b>орон зайн индекс (октамод)</b> конусан хайлтыг хэд дахин хурдасгадгийг өөрийн хөтөч дээр секунд хэмжигчээр хэмжинэ. Бодит Hipparcos өгөгдлөөс <b>DBSCAN</b>-аар оддын бөөгнөрөл олж, <b>MapReduce</b> маягаар HR диаграммын нягтын зураг гаргана.",
    kit: ["Сүүн замын загвар каталог: 10⁴ / 10⁵ / 10⁶ цэг", "Hipparcos-ийн бодит 8870 од (байрлал, зай, хурд)", "8×8 LOD хавтан, октамодын индекс (навчид ≤ 40 цэг)", "Конусан хайлт: шууд ба индекстэй; хугацаа хэмжигч (performance.now)", "DBSCAN (6 хэмжээст: байрлал + хурд)", "MapReduce: 4 «ажилчин» → 40×40 нүд"],
    theory: "<b>LOD</b>: алсын хавтангаас цөөн төлөөлөх цэг, ойрын хавтангаас бүх цэгийг зурна — дэлгэцийн пикселээс олон цэг зурах утгагүй.<br><b>Конусан хайлт</b>: «энэ чиглэлээс θ өнцгийн дотор, R зайн доторх бүх од». Шууд арга N мөр бүрийг шалгана: O(N). <b>Октамод</b> огторгуйг 8, 8, 8… хэсэгт хувааж, конустай огтлолцохгүй салбарыг бүхэлд нь алгасна: O(log N + k). Gaia, SDSS-ийн архивууд HEALPix, HTM, Q3C зэрэг ижил зарчмын индекс ашигладаг.<br><b>DBSCAN</b>: ε радиуст minPts-ээс олон хөрштэй цэгүүдийг «цөм» гэж үзэж, холбогдсон цөмүүдийг нэг бүлэг болгоно; бүлгийн тоог урьдчилан өгөх шаардлагагүй, ганц оддыг «шуугиан» гэж үлдээнэ. Нэг үүлнээс төрсөн одод байрлал, хурдаараа хоёулаа ойр.<br><b>MapReduce</b>: мөр бүрийг түлхүүр (нүдний дугаар) болгож (map), түлхүүр бүрийн тоог нэмнэ (reduce) — хэсэг бүрийг өөр компьютер зэрэг боловсруулж болно.",
    safety: "Галактикийн цэгүүд бодит од биш — ЗАГВАР (экспоненциал диск, товгор, 4 мушгиа салаа). Hipparcos-ийн одод бодит бөгөөд Нарны орчмын ≈ 1 кпк-ийн дотор оршино (галактикийн масштабт жижиг цэг). Хугацааны хэмжилт таны төхөөрөмж, хөтчөөс хамаарна; маш богино хугацааг олон давталтын дунджаар авсан. DBSCAN-д цацраг хурд нь мэдэгдэж буй, 250 пк-ээс ойр оддыг л оруулсан. Hipparcos Мичидийн зайг ≈ 120 пк гэж дутуу хэмжсэн нь алдартай (орчин үеийн утга ≈ 136 пк).",
    steps: ["Галактик руу ойртон нис: хавтангийн хүрээ улаанаас ногоон болж, зурагдах цэгийн тоо (үзүүлэлтээс) өсөхийг ажигла.", "«Хайж, хугацааг хэмжих» дар: конус, зочилсон хайрцаг, олдсон одод гарч, хоёр аргын хугацаа бүртгэгдэнэ.", "Өгөгдлийг 10⁴, 10⁵, 10⁶, Hipparcos болгож давт — графикаас хугацаа N-ээс хэрхэн хамаарахыг ол.", "«DBSCAN» дарж Hipparcos-ийн одод дотроос бөөгнөрөл ол; ε, minPts-ийг өөрчилж үр дүн хэрхэн өөрчлөгдөхийг туршаарай.", "«MapReduce: HR зураг» дарж 4 ажилчны хэсэгчилсэн дүнг нэгтгэсэн нягтын зургийг гарга — гол дараалал, аваргын салаа харагдаж байна уу?", "Конусын өнцөг θ, чиглэлийг өөрчилж хурдсалт хэрхэн өөрчлөгдөхийг (их өнцөг → бага хожоо) тайлбарла."],
    params: [
      { k: "data", n: "Өгөгдөл", opts: Object.keys(M7D).map((k) => [k, M7D[k].n]), v: "m5" },
      { k: "theta", n: "Конусын хагас өнцөг θ", u: "°", min: 1, max: 30, step: 1, v: 5 },
      { k: "dir", n: "Чиглэл", opts: Object.keys(M7DIR).map((k) => [k, M7DIR[k][0]]), v: "gc" },
      { k: "eps", n: "DBSCAN ε (байрлал)", u: "пк", min: 5, max: 25, step: 1, v: 15 },
      { k: "minpts", n: "DBSCAN minPts", u: "", min: 4, max: 12, step: 1, v: 6 },
      { k: "tiles", n: "LOD хавтангийн хүрээ", bool: true, v: true },
    ],
    actions: [{ k: "query", n: "Хайж, хугацааг хэмжих", pri: true, icon: "timer" }, { k: "db", n: "DBSCAN", icon: "zap" }, { k: "mr", n: "MapReduce: HR зураг", icon: "flask" }, { k: "home", n: "Галактикийг бүхэлд нь харах", icon: "eye" }],
    chart: { x: "lg N (каталогийн мөр)", y: "lg t (мс)", type: "both", series: [{ n: "Шууд хайлт", c: "#e11d48" }, { n: "Октамодын индекстэй", c: "#16a34a" }] },
    cols: ["Даалгавар", "Өгөгдөл", "N", "Параметр", "Үр дүн", "Шууд / нийт, мс", "Индекстэй, мс", "Хурдсалт, ×"],
    reset() { clusters = []; hr = null; TM[0].clear(); TM[1].clear(); for (const m of clMarks) m.remove(); clMarks.length = 0; cone.l.visible = leafBox.l.visible = hits.m.visible = false; boxes.l.visible = !!X.p.tiles; hipColors(); card(); S.frame({ center: [0, 0, 0], w: 40000, h: 25000, dir: [0.15, 0.62, 1] }); lod(true); },
    onParam(k, v) { if (k === "tiles") { boxes.l.visible = !!v; S.V.wake(); } else if (k === "theta" || k === "dir") X.step(5); },
    onAction(k) { if (k === "home") { S.goHome(); return; } if (k === "query") query(); else if (k === "db") runDB(); else if (k === "mr") runMR(); },
    tick() { camU.copy(S.V.camera.position).sub(S.root.position); if (camU.length() < 9000) X.step(0); },
    read() { const st = sets[X.p.data]; return [["Зурагдаж буй цэг", fmt.num(drawn, 6) + " / " + fmt.num(NR, 6)], ["LOD хавтан", tiles.length + " (бүрэн: " + tiles.filter((t) => t.frac > 0.7).length + ")"], ["Өгөгдөл", M7D[X.p.data].n], ["Октамод", st ? fmt.num(st.tree.nn, 6) + " зангилаа, гүн " + st.tree.depth : "байгуулаагүй"], ["Индекс байгуулсан", st ? st.build.toFixed(0) : "—", "мс"], ["Олдсон бөөгнөрөл", clusters.length || "—"]]; },
    snap: () => ({}), load() {},
  };
} };

L.sim("adx", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
