/* surgalt.mn — лабораторийн хөдөлгүүр «hist»-ийн нэмэлт үзэгдлүүд: эдийн түвшний мэргэжлийн 3D загвар (анагаахын анги).
   lab-sim-hist.js-ийн SGLab.histKit (world, util, scenes) дээр барина — ижил шэйдер, зүсэлт, карт, шалгалт, утасны байрлал.
   muscle — «Араг ясны булчин»: нэг загварт 5 томруулгын шат (булчингийн гэдэс → багц → ширхэг → миофибрил → саркомер), шат бүр
            өөрийн бодит масштабтай (масштабын шугам дагана); саркомерын урт / агшилт: утаслаг гулсаж A зурвас тогтмол, I зурвас ба
            H бүс богиносно; урт–хүчдэлийн муруй (график); хөндлөн зүсэлтээр I, A (давхцал), H бүсийн утаслагийн тор;
            харьцуулалт: зүрхний (салаалсан, төв цөм, интеркаляр диск, диад) ба гөлгөр (ээрүүл эс, нягт бие) булчин.
   bone   — «Яс, мөгөөрс, үе»: «Ясны эд» загвар (урт яс → диафизийн шаантаг → телескоп остеон → ремоделингийн BMU 0–180 хоног)
            ба «Үе» загвар (синовын үе → синовын бүрхүүл A/B → үений мөгөөрсний бүсүүд, tidemark → өсөлтийн ялтас).
   Бүртгэл: SGLab.histKit.scenes[mode] = factory (lab-sim-hist.js-ийн дараа ачаалагдана: hist → hist2 → hist2b).
            Суурь туслахууд SGLab.histKit.x2-оор hist2b-д дамжина (XEXT — нэмэлт GLSL хээ залгах цэг).
   Шэйдерийн нэмэлт хээ (hPat ≥ 20) — материалын onBeforeCompile-д залгана (хит-ийн шэйдерийг өөрчлөхгүй):
     20 — хөндлөн судалт: саркомерын зурвас (I, A, H, Z, M) бүх миофибрилд нэг шугамд, урт нь uniform-оор (агшилт); огтлолд
          миофибрилийн хөндлөн огтлол (Конгеймын талбай).
     21 — ялтаст яс: остеоны төвлөрсөн / хавтгай / завсрын (Вороной нум) ялтас, ээлжилсэн ширхгийн мушгиа, лакун, каналикул,
          цементийн шугам. Нэгж: шат бүрт W.zones[].um (1 нэгж = хэдэн мкм). Санамсаргүй тоо — seed-тэй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;

/* ======================= ерөнхий туслах ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const fin = (v, d = 0) => { v = +v; return Number.isFinite(v) ? v : d; };
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return String(+v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2))); };
const fmtLen = (um) => (um >= 1000 ? nf(um / 1000) + " мм" : um >= 1 ? nf(um) + " мкм" : nf(um * 1000) + " нм");
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const RM = (() => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } })();

/* ======================= геометр (md: {p, i} — давхардсан оройгүй, огтлолд тохирох) ======================= */
const md = () => ({ p: [], i: [] });
function mdAdd(dst, src, m4) {
  const base = dst.p.length / 3, p = src.p;
  if (m4) { const e = m4.elements; for (let k = 0; k < p.length; k += 3) { const x = p[k], y = p[k + 1], z = p[k + 2]; dst.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); } }
  else for (let k = 0; k < p.length; k++) dst.p.push(p[k]);
  const f = m4 && m4.determinant() < 0;
  for (let k = 0; k < src.i.length; k += 3) { if (f) dst.i.push(src.i[k] + base, src.i[k + 2] + base, src.i[k + 1] + base); else dst.i.push(src.i[k] + base, src.i[k + 1] + base, src.i[k + 2] + base); }
  return dst;
}
const volMD = (d) => { let v = 0; const p = d.p, I = d.i; for (let k = 0; k < I.length; k += 3) { const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3; v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); } return v / 6; };
const flipMD = (d) => { for (let k = 0; k < d.i.length; k += 3) { const t = d.i[k + 1]; d.i[k + 1] = d.i[k + 2]; d.i[k + 2] = t; } return d; };
// хаалттай профилийн эргэлтийн бие (цагираг): prof [[r, y], …] — тэнхлэг y
function ringMD(prof, rad) {
  const d = md(), n = prof.length;
  for (const [r, y] of prof) for (let j = 0; j < rad; j++) { const a = (j / rad) * TAU; d.p.push(Math.cos(a) * r, y, Math.sin(a) * r); }
  for (let k = 0; k < n; k++) { const k1 = (k + 1) % n; for (let j = 0; j < rad; j++) { const j1 = (j + 1) % rad, a0 = k * rad + j, a1 = k * rad + j1, b0 = k1 * rad + j, b1 = k1 * rad + j1; d.i.push(a0, b0, a1, a1, b0, b1); } }
  if (volMD(d) < 0) flipMD(d);
  return d;
}
// Цагирагуудын дагуух хаалттай бие: R[k] = [[x,y,z], …] (n цэг, бүгд ижил дараалалтай); inner — хөндий бие (ижил тоо);
// split — үзүүрийн таг тусдаа оройтой (хавтгай гэрэлтүүлэг — харуулах геометрт), үгүй бол хаалттай (огтлолын геометрт)
function loftMD(R, o = {}) {
  const d = md(), n = R[0].length, m = R.length, P = d.p, I = d.i;
  const put = (ring) => { const b = P.length / 3; for (const q of ring) P.push(q[0], q[1], q[2]); return b; };
  const wall = (rs, inv) => { const B = rs.map(put); for (let k = 0; k < m - 1; k++) for (let j = 0; j < n; j++) { const j1 = (j + 1) % n, a = B[k] + j, b = B[k] + j1, c = B[k + 1] + j, e = B[k + 1] + j1; if (inv) I.push(a, e, b, a, c, e); else I.push(a, b, e, a, e, c); } return B; };
  const Bo = wall(R, false);
  if (o.inner) {
    const Bi = wall(o.inner, true);
    for (const [k, last] of [[0, false], [m - 1, true]]) {
      const bo = o.split ? put(R[k]) : Bo[k], bi = o.split ? put(o.inner[k]) : Bi[k];
      for (let j = 0; j < n; j++) { const j1 = (j + 1) % n; if (last) I.push(bo + j, bo + j1, bi + j1, bo + j, bi + j1, bi + j); else I.push(bo + j, bi + j1, bo + j1, bo + j, bi + j, bi + j1); }
    }
  } else if (!o.open) {
    for (const [k, last] of [[0, false], [m - 1, true]]) {
      const ring = R[k], b = o.split ? put(ring) : Bo[k]; let cx = 0, cy = 0, cz = 0; for (const q of ring) { cx += q[0]; cy += q[1]; cz += q[2]; }
      const c = P.length / 3; P.push(cx / n, cy / n, cz / n);
      for (let j = 0; j < n; j++) { const j1 = (j + 1) % n; if (last) I.push(c, b + j, b + j1); else I.push(c, b + j1, b + j); }
    }
  }
  if (volMD(d) < 0) flipMD(d);
  return d;
}
// харуулах (хавтгай таг) ба огтлолын (хаалттай) хувилбар хамт
// эргэлтийн бие (kit latheMD) — эзэлхүүн эерэг (нормаль гадагш)
const lathe = (U, prof, n) => { const d = U.latheMD(prof, n); if (volMD(d) < 0) flipMD(d); return d; };
const loft2 = (R, o = {}) => ({ ren: loftMD(R, Object.assign({}, o, { split: true })), sec: loftMD(R, o) });

/* ---- 2D: Вороной нүд, олон өнцөгт ---- */
function clipHalf(poly, nx, ny, c) { // nx·x + ny·y ≤ c тал үлдэнэ
  const out = [], n = poly.length;
  for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n], da = nx * a[0] + ny * a[1] - c, db = nx * b[0] + ny * b[1] - c;
    if (da <= 0) out.push(a); if ((da <= 0) !== (db <= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
  return out;
}
// seeds — [[u,v]], bound — хүрээ (CCW), gap — нүд хоорондын зай, near — зөвхөн ойрын цэгүүд
function voronoi(seeds, bound, gap, near = Infinity) {
  return seeds.map((s, i) => { let Pp = bound.slice();
    for (let j = 0; j < seeds.length && Pp.length >= 3; j++) { if (j === i) continue; const t = seeds[j], dx = t[0] - s[0], dy = t[1] - s[1], dd = Math.hypot(dx, dy); if (dd > near || dd < 1e-9) continue;
      const nx = dx / dd, ny = dy / dd; Pp = clipHalf(Pp, nx, ny, nx * (s[0] + t[0]) / 2 + ny * (s[1] + t[1]) / 2 - gap / 2); }
    return dedupe(Pp); });
}
function dedupe(P, e = 1e-5) { const o = []; for (const p of P) { const q = o[o.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > e) o.push(p); } if (o.length > 1 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) <= e) o.pop(); return o; }
const area2 = (P) => { let a = 0; for (let i = 0, j = P.length - 1; i < P.length; j = i++) a += P[j][0] * P[i][1] - P[i][0] * P[j][1]; return a / 2; };
const cent2 = (P) => { let x = 0, y = 0; for (const p of P) { x += p[0]; y += p[1]; } return [x / P.length, y / P.length]; };
const circ = (r, n, cx = 0, cy = 0, ry = r) => Array.from({ length: n }, (_, k) => [cx + r * Math.cos((k / n) * TAU), cy + ry * Math.sin((k / n) * TAU)]);
// гүдгэр олон өнцөгтийн буланг дугуйлна (m — булан бүрийн нэмэлт цэг)
function roundPoly(P, r, m) {
  const n = P.length, out = [];
  for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]); if (la < 1e-6 || lc < 1e-6) continue;
    const rr = Math.min(r, la * 0.45, lc * 0.45), p0 = [b[0] + ((a[0] - b[0]) * rr) / la, b[1] + ((a[1] - b[1]) * rr) / la], p1 = [b[0] + ((c[0] - b[0]) * rr) / lc, b[1] + ((c[1] - b[1]) * rr) / lc];
    for (let k = 0; k <= m; k++) { const t = k / m, u = 1 - t; out.push([u * u * p0[0] + 2 * u * t * b[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * b[1] + t * t * p1[1]]); } }
  return dedupe(out);
}
// тэгш зургаан өнцөгт торон дээрх (жигд бус) цэгүүд — радиус rad доторх
function hexSeeds(R, s, rad, jit, ex = 1, ey = 1) {
  const o = [], n = Math.ceil(rad / s) + 2;
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const u = (i + (j & 1) * 0.5) * s + (R() - 0.5) * s * jit, v = j * s * 0.866 + (R() - 0.5) * s * jit; if (Math.hypot(u / ex, v / ey) < rad) o.push([u, v]); }
  return o;
}
// олон өнцөгтийн хүрээн дээрх цэг (t ∈ [0,1) — периметрийн хувь) ба гадагш нормаль
function perimAt(P, t) {
  const n = P.length, len = []; let tot = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); len.push(l); tot += l; }
  let s = (((t % 1) + 1) % 1) * tot; for (let i = 0; i < n; i++) { if (s <= len[i] || i === n - 1) { const a = P[i], b = P[(i + 1) % n], f = len[i] ? s / len[i] : 0, tx = (b[0] - a[0]) / (len[i] || 1), ty = (b[1] - a[1]) / (len[i] || 1), sg = area2(P) > 0 ? 1 : -1; return { p: [lerp(a[0], b[0], f), lerp(a[1], b[1], f)], n: [ty * sg, -tx * sg] }; } s -= len[i]; }
  return { p: P[0], n: [1, 0] };
}

/* ======================= шэйдерийн нэмэлт хээ (hPat ≥ 20) ======================= */
const XLIB = `
// hist2 · 20 — хөндлөн судалт: hK2 = (саркомерын урт, A зурвас (зузаан утаслаг), нимгэн утаслаг (Z-ээс үзүүр хүртэл), Z зураас);
// hK = (миофибрил хоорондын саркоплазмын өргөн, M зураасны хагас өргөн, —, Z зураасны фаз); hS — миофибрилийн хэмжээ
vec3 hX(vec3 pw, vec3 pl, out float h) {
  h = 0.0;
  vec3 up = normalize(hDir); float a = dot(pl, up); vec3 tr = pl - up * a;
  float SL = max(hK2.x, 1e-6); float s = mod(a - hK.w, SL); float dz = min(s, SL - s); float dm = abs(s - 0.5 * SL); float fw = fwidth(a) + 1e-7;
  float A = 1.0 - smoothstep(0.5 * hK2.y - fw, 0.5 * hK2.y + fw, dm);
  float th = 1.0 - smoothstep(hK2.z - fw, hK2.z + fw, dz);
  float Z = 1.0 - smoothstep(0.5 * hK2.w, 0.5 * hK2.w + 1.5 * fw, dz);
  float M = (1.0 - smoothstep(hK.y, hK.y + 1.5 * fw, dm)) * A;
  vec3 col = mix(hC1, hC2, A); col = mix(col, mix(hC2, hC1, 0.45), A * (1.0 - th)); col = mix(col, hC3, max(Z, M * 0.8));
  float fb = smoothstep(0.08, 0.3, fw / SL);
  col = mix(col, mix(hC1, hC2, clamp(hK2.y / SL, 0.0, 1.0) * 0.85), fb); h = A * 0.25 * (1.0 - fb);
  if (hK.x > 0.0) {
    float fv = smoothstep(0.25, 0.7, length(fwidth(pl)) / hS);
    if (fv < 0.99) { vec3 c; vec3 q = (tr + up * a * 0.015) / hS; vec3 v = hV(q, c); float e = v.y - v.x; float b = 1.0 - smoothstep(hK.x * 0.35, hK.x, e);
      col = mix(col, mix(hC1, vec3(1.0), 0.3), b * 0.8 * (1.0 - fv)); h += (1.0 - b) * 0.25 * (1.0 - fv); }
  }
  return col;
}
// hist2 · 21 — ялтаст яс. hK = (суваг/суурийн радиус, цементийн шугамын радиус (0 — үгүй), ээлжилсэн ялтасны тодрол, лакунын нягт),
// hK2 = (коллагены налуу, завсрын нүдний хэмжээ, горим: 0 остеон (hDir тэнхлэгийг тойрсон) · 1 хавтгай (hDir — нормаль) · 2 завсрын, каналикул), hS — ялтасны зузаан
vec3 hBo(vec3 pw, vec3 pl, out float h) {
  h = 0.0;
  vec3 up = normalize(hDir);
  vec3 e1 = normalize(cross(up, abs(up.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 e2 = cross(up, e1);
  float a = dot(pl, up);
  vec2 q = vec2(dot(pl, e1), dot(pl, e2));
  float r = 0.0;
  float t = 0.0;
  float cem = 0.0;
  float rc = hK.x;
  if (hK2.z < 0.5) { r = length(q); t = atan(q.y, q.x) * max(r, hS); }
  else if (hK2.z < 1.5) { r = a; a = q.x; t = q.y; }
  else {
    vec2 g = q / hK2.y; vec2 gi = floor(g); vec2 gf = g - gi; float d1 = 9.0; float d2 = 9.0; vec2 cd = vec2(0.0); float id = 0.0;
    for (int y = -1; y <= 1; y++) { for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)); vec2 dd = o + hH3(vec3(gi + o, 5.1)).xy * 0.8 + 0.1 - gf; float d = dot(dd, dd); if (d < d1) { d2 = d1; d1 = d; cd = dd; id = hH(vec3(gi + o, 2.7)); } else if (d < d2) { d2 = d; } } }
    vec2 dv = -cd * hK2.y; r = length(dv) + (0.15 + 0.5 * id) * hK2.y; t = atan(dv.y, dv.x) * max(r, hS); rc = 0.0;
    cem = (1.0 - smoothstep(0.0, 0.035 + fwidth(g.x) * 1.5, sqrt(d2) - sqrt(d1)));
  }
  float L = (r - rc) / hS; float fL = fwidth(L) + 1e-5; float vis = 1.0 - smoothstep(0.3, 0.75, fL);
  float li = floor(L); float lf = L - li; float par = mod(li, 2.0);
  vec3 col = mix(hC1, hC3, hK.z * mix(0.5, par, vis));
  col *= 0.95 + 0.1 * hN(pl / hS * 0.6);
  float bl = (1.0 - smoothstep(0.0, 0.07 + fL, min(lf, 1.0 - lf))) * vis;
  col = mix(col, col * 0.84, bl * 0.55);
  if (hCap < 0.5 && hK2.z < 0.5 && hK2.x > 0.0) {
    float fr = fwidth(r); float ft = fwidth(t) + fwidth(a) + 1e-6; float cyl = 1.0 - smoothstep(0.08, 0.35, fr / ft);
    float k = floor(L - 0.5); float al = hK2.x * (mod(k, 2.0) * 2.0 - 1.0);
    float s = (t * cos(al) + a * sin(al)) / (hS * 0.3);
    float fs = 1.0 - smoothstep(0.25, 0.6, fwidth(s));
    float st = smoothstep(0.15, 0.85, 0.5 + 0.5 * sin(s * 6.2831853 + 2.5 * hN(vec3(s * 0.02, k * 3.1, (t * sin(al) - a * cos(al)) / hS * 0.08))));
    col = mix(col, mix(hC1, hC3, mod(k, 2.0) * 0.7) * (0.74 + 0.4 * st), cyl * fs * 0.9); h += st * 0.25 * cyl * fs;
  }
  float kb = floor(L + 0.5); float dr = (L - kb) * hS;
  vec2 cs = vec2(2.8, 4.6) * hS; vec2 gq = vec2(t, a) / cs + vec2(kb * 0.37, kb * 0.61); vec2 g2 = floor(gq); vec2 f2 = gq - g2;
  vec3 hh = hH3(vec3(g2, kb + 7.0));
  float has = step(hh.z, hK.w) * step(0.5, kb);
  if (hK2.z < 0.5 && hK.y > 0.0) has *= step(r, hK.y - 0.5 * hS);
  vec2 dd2 = (f2 - 0.3 - hh.xy * 0.4) * cs;
  float e = length(vec3(dr / (0.34 * hS), dd2.x / (0.8 * hS), dd2.y / (1.5 * hS)));
  float lac = (1.0 - smoothstep(0.72, 1.0, e)) * has;
  float sel = smoothstep(0.5, 2.0, fwidth(a) / (fwidth(t) + 1e-6));
  float u = dd2.x / (0.3 * hS) + 0.35 * (hN(vec3(dr / hS * 2.0, g2 * 1.7)) - 0.5); float w = dd2.y / (0.5 * hS) + 0.35 * (hN(vec3(dr / hS * 2.0, g2.yx * 1.3)) - 0.5);
  float lu = abs(u - floor(u + 0.5)); float lw = abs(w - floor(w + 0.5));
  float hu = (1.0 - smoothstep(0.05, 0.11 + fwidth(u), lu)) * step(abs(u), 2.6) * step(abs(dd2.y), 1.3 * hS);
  float hw = (1.0 - smoothstep(0.05, 0.11 + fwidth(w), lw)) * step(abs(w), 2.6) * step(abs(dd2.x), 0.7 * hS);
  float can = mix(hu, hw, sel) * (1.0 - smoothstep(0.45 * hS, 1.9 * hS, abs(dr))) * has * hK2.w * vis * (1.0 - lac);
  col = mix(col, hC2 * (0.8 + 0.3 * hN(pl / hS * 3.0)), lac * vis); col = mix(col, hC2 * 1.15, can * 0.7);
  col = mix(col, col * (1.0 - 0.12 * hK.w), 1.0 - vis);
  h -= lac * 0.45 * vis;
  if (hK2.z < 0.5 && hK.y > 0.0) cem = max(cem, 1.0 - smoothstep(0.12 * hS, 0.3 * hS + fwidth(r), abs(r - hK.y + 0.2 * hS)));
  col = mix(col, hC2 * 0.9, cem * 0.7);
  return col;
}
`;
const PH = "vec3 hPatt(vec3 pw, vec3 pl, out float h) {\n  h = 0.0;";
// нэмэлт файлын (hist2b) хээ: lib — GLSL функцууд, disp — «if (hPat == N) return …;» мөрүүд, key — програмын кэшийн түлхүүр
const XEXT = { lib: "", disp: "", key: "" };
function patchMat(m) {
  if (!m || m.__hx) return m; m.__hx = true;
  const ob = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { ob.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace("vec3 hPatt(vec3 pw", XLIB + XEXT.lib + "\nvec3 hPatt(vec3 pw").replace(PH, PH + XEXT.disp + "\n  if (hPat == 21) return hBo(pw, pl, h);\n  if (hPat >= 20) return hX(pw, pl, h);"); };
  m.customProgramCacheKey = () => "hst-1x" + XEXT.key;
  return m;
}
// материалын багц (W.mats) — бүх хувилбар (урд, таг, тунгалаг) нэмэлт хээтэй нэг програм
function patchSet(set) { patchMat(set.f); const c = set.cap, g = set.ghost; set.cap = () => patchMat(c()); set.ghost = () => patchMat(g()); return set; }

/* ======================= үзэгдлийн суурь: бүтэц нэмэх, төлөв, шалгалт, сонголт ======================= */
function takeFocus(W, scene) {
  const F = L.histFocus; if (!F || F.scene !== scene) return; L.histFocus = null;
  if (F.back && (!L.current || F.back.id !== L.current.id || F.back.e !== L.current.e)) W.backTo(F.back);
  if (F.key && W.S.get(F.key)) setTimeout(() => { if (W.dead) return; W.expose && W.expose(F.key); W.focus(F.key); W.select(F.key, W.S.get(F.key).at || W.anchorOf(F.key)); }, 350);
}
function base(X, o) {
  const K = L.histKit, U = K.util, W = K.world(X, o), V = W.V, T = W.T, hi = W.hi;
  const v3 = (x, y, z) => new T.Vector3(x, y, z), M4 = () => new T.Matrix4();
  const C = { K, U, W, V, T, hi, v3, M4, ovr: {}, xr: false, qOn: false, picked: new Set() };
  C.q = (ax, a) => new T.Quaternion().setFromAxisAngle(ax === "x" ? v3(1, 0, 0) : ax === "y" ? v3(0, 1, 0) : v3(0, 0, 1), a);
  C.qv = (from, to) => new T.Quaternion().setFromUnitVectors(v3(...from).normalize(), v3(...to).normalize());
  C.mat = (p, q, s) => M4().compose(Array.isArray(p) ? v3(...p) : p, q || new T.Quaternion(), typeof s === "number" ? v3(s, s, s) : Array.isArray(s) ? v3(...s) : s || v3(1, 1, 1));
  C.geo = (d) => (d.isBufferGeometry ? d : U.toGeo(T, d));
  C.tube = (pts, ro, ri, seg, rad, o2) => U.tubeMD(T, pts, typeof ro === "number" ? () => ro : ro, ri == null ? null : typeof ri === "number" ? () => ri : ri, seg, rad, o2);
  C.blob = (r, det, seed, amp, sc, fq) => U.blobMD(T, W.BGU, r, det, seed, amp, sc, fq);
  // key, геометр (md | BufferGeometry | {ren, sec}), материал, {ms, cap (багтаамж), dyn, level, grp, noCap, noClip, parent, S}
  C.add = (key, d, p, op = {}) => {
    const two = d && d.ren && d.sec, geo = C.geo(two ? d.ren : d);
    const set = patchSet(W.mats(Object.assign({ level: op.level || 0 }, p, op.noClip ? { noClip: true } : null)));
    let mesh;
    if (op.ms) { mesh = new T.InstancedMesh(geo, set.f, Math.max(1, op.cap || op.ms.length)); mesh.count = op.ms.length; op.ms.forEach((m, i) => mesh.setMatrixAt(i, m)); mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.computeBoundingBox();
      if (op.dyn) { mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); if (op.fix) { const [c, r] = op.fix; mesh.boundingSphere = new T.Sphere(v3(...c), r); mesh.boundingBox = new T.Box3(v3(c[0] - r, c[1] - r, c[2] - r), v3(c[0] + r, c[1] + r, c[2] + r)); } else mesh.frustumCulled = false; } }
    else mesh = new T.Mesh(geo, set.f);
    if (op.noClip) mesh.userData.noClip = true;
    const S = W.add(key, mesh, { set, level: op.level || 0, grp: op.grp || "", noCap: op.noCap, sec: two ? C.geo(d.sec) : null, parent: op.parent });
    if (op.S) Object.assign(S, op.S);
    if (op.fix) S.fix = true;
    return S;
  };
  // k2-ийн mesh дээр дарахад k сонгогдоно (нэг бүтэц — хэд хэдэн mesh); тодруулга хамт
  C.alias = (k2, k) => { const S2 = W.S.get(k2), S = W.S.get(k); if (!S2 || !S) return; S2.mesh.userData.pick = k; if (S2.cap) S2.cap.userData.pick = k; S2.alias = k; S.link = (S.link || []).concat(k2); for (const f of ["def", "xr", "qv", "lv"]) if (S2[f] === undefined && S[f] !== undefined) S2[f] = S[f]; };
  // төлөв: ovr (жагсаалтаас) → x-ray (S.xr) → S.def (0 харагдана, 1 тунгалаг, 2 нуусан)
  C.applyVis = () => { for (const S of W.list) { if (S.fading) continue; const k = S.alias || S.key; const st = C.ovr[k] ?? (C.xr && S.xr ? 1 : S.def || 0); if (S.state !== st) W.state(S.key, st); } W.syncLegend(); C.onVis && C.onVis(); };
  W.onLayer = (keys, st) => { for (const k of keys) { const S = W.S.get(k); C.ovr[(S && S.alias) || k] = st; } C.onVis && C.onVis(); };
  W.expose = (key) => { const S = W.S.get(key); if (!S) return; C.ovr[key] = 0; for (const k of S.qx || []) if (W.S.get(k) && C.ovr[k] !== 2) C.ovr[k] = 1; C.applyVis(); };
  W.prepQuiz = (k, type) => {
    const S = W.S.get(k); if (!S) return;
    const keep = new Set([k].concat(S.link || [])), gh = new Set(S.qx || []);
    for (const S2 of W.list) {
      if (S2.fading) continue; const kk = S2.alias || S2.key; let st = S2.def || 0;
      if (gh.has(kk) && st !== 2) st = 1;
      if (type === "name" && !keep.has(S2.key) && st !== 2 && (!S.lv || S2.lv === S.lv)) st = 1;
      if (S2.state !== st) W.state(S2.key, st);
    }
    W.syncLegend(); C.onPrep && C.onPrep(S, type);
    if (type === "find") W.fly(S.qv || "all", 0.9);
  };
  W.onQuiz = (on) => { C.qOn = on; if (!on) C.applyVis(); };
  C.pool = (INFO) => Object.keys(INFO).filter((k) => W.S.get(k) && !W.S.get(k).noQuiz);
  C.part = (v) => {
    if (!v) return;
    if (W.quiz.on) W.quiz.answer(v);
    else if (W.S.get(v)) { W.expose(v); W.select(v, W.S.get(v).at || W.anchorOf(v)); W.focus(v); W.step("pick", v); }
    else X.note("Энэ бүтэц одоогийн загварт байхгүй (" + (W.info[v] ? W.info[v][0] : v) + ")", true);
    setTimeout(() => X.setParam("part", ""), 0);
  };
  // хөдөлсөн instancing-ийн матрицыг огтлолын эх (S.src) рүү хуулна
  // instancing-ийн хүрээг дахин бодуулна (сонголтын туяа, ойртох)
  C.bounds = (S) => { if (S.fix) return; S.mesh.boundingSphere = null; S.mesh.boundingBox = null; };
  C.syncSrc = (S) => { if (!S || !S.src.length) return; const m = S.mesh, ms = S.src[0].ms, a = M4(); m.updateMatrixWorld(true); while (ms.length < m.count) ms.push(M4()); ms.length = m.count; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, a); ms[i].multiplyMatrices(m.matrixWorld, a); } };
  // зөвхөн хөдөлсөн бүтцийн огтлолыг дахин бодно (бусдынх хэвээр)
  C.recutSome = (list) => { if (W.dirty.size || !W.planes.some((P) => P && P.on)) return; const keep = W.list; W.list = list.filter(Boolean); try { W.recut(true); } finally { W.list = keep; } };
  C.snap = (extra) => Object.assign({ s: W.sel || null, q: W.quiz.snap(), o: C.ovr }, extra || {});
  C.load = (s, pool) => {
    if (!s || typeof s !== "object") return;
    if (s.o && typeof s.o === "object") { C.ovr = {}; for (const [k, v] of Object.entries(s.o)) if (W.S.get(k) && (v === 0 || v === 1 || v === 2)) C.ovr[k] = v; C.applyVis(); }
    if (typeof s.s === "string" && W.S.get(s.s)) W.select(s.s, W.S.get(s.s).at || W.anchorOf(s.s)); else if (s.s === null) W.select(null);
    W.quiz.load(s.q && typeof s.q === "object" ? s.q : null, pool);
  };
  return C;
}

/* ======================= 1. АРАГ ЯСНЫ БУЛЧИН (hist.muscle) ======================= */
// [монгол нэр, латин нэр, тайлбар, хэмжээ]
const MINFO = {
  epi: ["Эпимизи", "epimysium", "Булчинг бүхэлд нь бүрхсэн нягт жигд бус холбогч эдийн бүрээс (I хэвийн коллаген). Гүнээсээ перимизийн таславч болж булчингийн дотор орж, шөрмөсний холбогч эд ба фасцитай үргэлжилнэ; том судас, мэдрэл үүгээр орно.", ["Зузаан ≈ 0.3–1 мм"]],
  peri: ["Перимизи", "perimysium", "Эпимизиээс дотогш орж булчингийн ширхгүүдийг багц болгон хуваах холбогч эдийн таславч ба бүрээс. Артери, вен, мэдрэлийн салаа перимизиээр явж багц руу орно; булчингийн ээрүүл (рецептор) энд байрлана.", ["Багцын бүрээс ≈ 10–50 мкм"]],
  fas: ["Булчингийн багц", "fasciculus muscularis", "Перимизиээр хүрээлэгдсэн олон арав – хэдэн зуун булчингийн ширхгийн бүлэг. Багцын хэмжээ булчингийн үүргээс хамаарна: нарийн хөдөлгөөний (нүдний) булчинд жижиг, хүч шаарддаг (өгзөгний) булчинд том.", ["Диаметр ≈ 0.5–5 мм"]],
  ten: ["Шөрмөс", "tendo", "Булчинг ясанд бэхлэх нягт жигд холбогч эд: зэрэгцээ I хэвийн коллагены багцуудын хооронд эгнэсэн теноцит (фибробласт). Булчин–шөрмөсний холбоост булчингийн ширхгийн үзүүр гүнзгий нугалаастай болж коллагенд бэхлэгдэнэ.", ["Сунах бат бөх ≈ 50–100 МПа"]],
  art: ["Булчингийн артери ба салаа", "arteria muscularis, arteriolae", "Эпимизиээр «хаалгаар» орж перимизийн таславчаар салаалан артериол болж, эндомизид ширхэг бүрийг хялгасан судасны сүлжээгээр хангана. Ачаалалд булчингийн цусан хангамж 20 дахин өснө.", ["Артериол ≈ 10–100 мкм"]],
  vn: ["Булчингийн вен ба венул", "venae musculares, venulae", "Хялгасан судаснаас цусыг цуглуулж артерийн дагуу гарна. Хавхлагтай вен булчин агших бүрт цусыг зүрх рүү шахна («булчингийн насос»).", ["Венул ≈ 15–100 мкм"]],
  nv: ["Булчингийн мэдрэл", "nervus muscularis", "Хөдөлгөөний (α ба γ мотонейрон) ба мэдрэхүйн (ээрүүл, Гольджийн шөрмөсний эрхтнээс) ширхэгтэй холимог мэдрэл. α-мотонейроны аксон салаалж олон ширхэгийг мэдрүүлнэ — хөдөлгөөний нэгж.", ["Хөдөлгөөний нэгж: 10 – 2000 ширхэг"]],
  fib: ["Булчингийн ширхэг (эс)", "myocytus skeletalis (myofibra)", "Миобластууд нийлж үүссэн урт, цилиндр хэлбэрийн олон цөмт синцити. Саркоплазм нь зэрэгцээ миофибрилээр дүүрч, хөндлөн судалтай харагдана; цөмүүд нь сарколеммын дор захад байрлана.", ["Диаметр ≈ 10–100 мкм", "Урт — хэдэн см хүртэл"]],
  endo: ["Эндомизи", "endomysium", "Булчингийн ширхэг бүрийг хүрээлсэн нарийн торлог (III хэвийн коллаген) холбогч эд ба суурь ялтас: хялгасан судас, мэдрэлийн нарийн салаа энд байрлана.", ["Зузаан ≈ 1–5 мкм"]],
  sl: ["Сарколемм (ба суурь ялтас)", "sarcolemma, lamina basalis", "Булчингийн ширхгийн плазмын мембран ба гаднах суурь ялтас (ламинин, IV хэвийн коллаген). Дистрофин–гликопротеины цогцолбор миофибрилийг сарколеммоор дамжуулан суурь ялтаст бэхэлнэ (Дюшенны дистрофид алдагдана). T гуурс болж ширхгийн гүн рүү ордог.", ["Мембран ≈ 9 нм", "Суурь ялтас ≈ 50 нм"]],
  nu: ["Захын цөм", "nucleus myocyti", "Араг ясны булчингийн ширхэг олон зуун цөмтэй; бүгд сарколеммын дор, ширхгийн уртын дагуу зууван — гэрлийн микроскопт хөндлөн огтлолд захдаа харагдана (зүрхний ба гөлгөр булчингаас ялгах гол шинж).", ["≈ 10 × 3–5 мкм"]],
  sat: ["Сателлит (дагуул) эс", "myosatellitocytus", "Сарколемм ба суурь ялтасны хооронд байрлах жижиг, хавтгай үүдэл эс (Pax7+). Гэмтэл, ачааллын үед идэвхжиж хуваагдан, ширхэгт нийлж сэргээнэ, өсгөнө.", ["Цөмийн 2–7 %", "≈ 10–15 мкм"]],
  cap: ["Хялгасан судас", "vas capillare", "Эндомизид ширхэг бүрийн хажуугаар 3–5 хялгасан судас уртааш, хөндлөн холбоосоор сүлжилдэнэ (тасралтгүй хэв). Эритроцит нэг эгнээгээр явна; хэвтэй үед олон нь хаалттай, ачаалалд нээгдэнэ.", ["Диаметр ≈ 5–8 мкм", "Эритроцит ≈ 7.5 мкм"]],
  ax: ["Хөдөлгөөний аксон", "axon motorium (α-motoneuron)", "Нугасны урд эврийн α-мотонейроны миелинтэй аксоны төгсгөлийн салаа. Холбоос руу ойртохдоо миелинээ алдаж, төгсгөлийн салаагаараа ширхгийн гадаргуугийн ховилд хэвтэнэ.", ["Диаметр ≈ 10–20 мкм (миелинтэй)"]],
  my: ["Миелин бүрээс", "stratum myelini (lemmocytus)", "Шванны эсийн мембран аксоныг олон давхар ороож үүсгэсэн тусгаарлагч бүрээс; Ранвьегийн зангилаанаас зангилаа руу үсрэх дамжуулалтыг хангана. Төгсгөлийн ялтсын өмнө тасарна.", ["Зузаан ≈ 1–3 мкм"]],
  nmj: ["Булчин-мэдрэлийн холбоос", "synapsis neuromuscularis (lamina motoria terminalis)", "Аксоны төгсгөлийн бөмбөлгүүд (ацетилхолины цэврүүтэй) саркоплазмын «улны ялтас»-ын ховилд хэвтэнэ; доор нь сарколемм нугалаас үүсгэж никотины ацетилхолины рецептор хуримтлуулна. Нэг импульс — ширхгийн нэг агшилт. Миастени гравис — рецепторын эсрэгбие.", ["≈ 30–60 мкм", "Синапсын завсар ≈ 50 нм"]],
  mf: ["Миофибрил", "myofibrilla", "Булчингийн ширхгийн дотор уртааш эгнэсэн, саркомерын гинжээс тогтох агшилтын нэгжийн «утас». Хөрш миофибрилүүдийн зурвас нэг шугамд (регистр) байх тул ширхэг бүхэлдээ хөндлөн судалтай харагдана.", ["Диаметр ≈ 1–2 мкм"]],
  tt: ["T гуурс (хөндлөн гуурс)", "tubulus transversus", "Сарколеммын гүн рүү орсон гуурс: A ба I зурвасын хил бүрт (хөхтөнд саркомерт 2) миофибрилийг тойрно. Үйлдлийн потенциалыг ширхгийн гүн рүү дамжуулж, дигидропиридины (Caᵥ1.1) рецептороор саркоплазмын торын RyR1 сувгийг нээнэ. Хоёр төгсгөлийн цистернтэй нийлж триад үүсгэнэ.", ["Диаметр ≈ 20–40 нм (зурагт томруулсан)"]],
  tc: ["Төгсгөлийн цистерн", "cisterna terminalis", "Саркоплазмын торын T гуурсны хоёр талд өргөссөн хэсэг — T гуурстай хамт триад. Ca²⁺-ийг кальсеквестринтэй холбон хадгалж, RyR1 сувгаар саркоплазм руу гаргана (агшилт эхэлнэ).", ["Триад: 2 цистерн + 1 T гуурс"]],
  sr: ["Саркоплазмын тор", "reticulum sarcoplasmaticum", "Миофибрил бүрийг тор мэт бүрхсэн гөлгөр эндоплазмын тор: A ба I зурвасын дээгүүр уртааш гуурс, H бүсийн дээгүүр нүхтэй «хүзүүвч». SERCA насос Ca²⁺-ийг буцааж шахаж булчин сулрана (АТФ зарцуулна).", ["Ca²⁺: тайван ≈ 0.1 мкМ → агшилт ≈ 10 мкМ"]],
  mi: ["Митохондри (миофибрил хооронд)", "mitochondria intermyofibrillaria", "Хөхтөний араг ясны булчинд I зурвас дээр Z зураасны хоёр талд хос хосоороо миофибрилийг тойрно; мөн сарколеммын дор бөөгнөрнө. I хэв (удаан, исэлдэлтийн) ширхэгт олон.", ["≈ 0.3–0.5 × 1–2 мкм"]],
  thk: ["Зузаан утаслаг (миозин II)", "myofilamentum crassum (myosinum)", "≈ 300 миозин молекулын сүүл нийлсэн хоёр туйлт утаслаг: төвд толгойгүй «нүцгэн бүс», хоёр тал руу толгойнууд эсрэг чиглэлтэй. Зургаан өнцөгт торонд зузаан утаслаг бүрийг 6 нимгэн утаслаг тойрно. A зурвасын урт нь зузаан утаслагийн урт.", ["Урт ≈ 1.6 мкм", "Диаметр ≈ 15 нм"]],
  hd: ["Миозины толгой (хөндлөн гүүр)", "caput myosini (S1)", "АТФ-аза идэвхтэй, актинтай холбогддог толгой: АТФ-ийн гидролизын энергиээр хөшүүрэг эргэж (≈ 10 нм «цохилт») нимгэн утаслагийг M зураас руу түлхэнэ. 14.3 нм тутамд 3-аар, 40°-аар эргэлдэн байрлана. АТФ дуусахад холбоо салахгүй — үхлийн хөшилт (rigor mortis).", ["≈ 19 × 5 нм", "Хагас утаслагт ≈ 49 титэм"]],
  thn: ["Нимгэн утаслаг (F-актин)", "myofilamentum tenue (actinum)", "G-актины хоёр гинж ороосон утаслаг: «өргөст» үзүүр нь Z дискэнд (CapZ), «шовх» үзүүр нь A зурвас руу (тропомодулин). Миозины толгой холбогдох газартай; тропомиозин, тропонин, небулинтай.", ["Урт ≈ 1.0 мкм", "Диаметр ≈ 7 нм", "Мушгиа ≈ 36 нм"]],
  tm: ["Тропомиозин", "tropomyosinum", "Актины мушгиан ховилоор явах урт ороомог уураг (≈ 7 актинд нэг). Тайван үед миозин холбогдох газрыг хаана; Ca²⁺ тропонинд холбогдоход ховилын гүн рүү шилжиж газрыг нээнэ.", ["Урт ≈ 40 нм"]],
  tn: ["Тропонины цогцолбор", "troponinum (TnC, TnI, TnT)", "38.5 нм тутам тропомиозинд суусан гурван дэд нэгж: TnC — Ca²⁺ холбоно, TnI — актин–миозины холбоосыг саатуулна, TnT — тропомиозинд бэхлэнэ. Зүрхний TnI, TnT — миокардийн шигдээсийн маркер.", ["38.5 нм тутам"]],
  tit: ["Титин", "titinum (connectin)", "Хамгийн том уураг (≈ 3–4 МДа): Z дискээс M зураас хүртэл үргэлжилнэ. I зурвас дахь уян хэсэг (Ig, PEVK) пүрш шиг сунаж, сунгасан булчингийн идэвхгүй хүчдэлийг өгч зузаан утаслагийг төвд нь байлгана.", ["Урт > 1 мкм", "Хагас саркомерт ≈ 6 молекул"]],
  neb: ["Небулин", "nebulinum", "Нимгэн утаслагийн дагуу Z дискээс шовх үзүүр хүртэл явах аварга уураг — актины уртыг тогтоох «шугам» мэт.", ["≈ 0.8 МДа"]],
  z: ["Z диск (Z зураас)", "linea Z (discus Z)", "Хөрш хоёр саркомерын нимгэн утаслагийг α-актинины хөндлөн гүүрээр бэхлэх хавтан — саркомерын хил. Десмин утаслаг Z дискүүдийг хөршийн ба сарколеммын (костамер) Z-тэй холбоно.", ["Өргөн ≈ 50–100 нм"]],
  m: ["M зураас", "linea M", "H бүсийн төвд зузаан утаслагуудыг миомезин, М-уургаар хөндлөн холбох бүтэц; креатинкиназа агуулна. Зузаан утаслагийн торыг тогтвортой байлгана.", ["Өргөн ≈ 50–80 нм"]],
  ib: ["I зурвас (изотроп)", "stria I (isotropica)", "Зөвхөн нимгэн утаслагтай хэсэг: туйлширсан гэрэлд изотроп, ЭМ-д цайвар; дундуур нь Z зураас. Агшихад богиносно (сунгахад уртасна).", ["Тайван ≈ 0.8–1 мкм", "Агшилтад → 0"]],
  ab: ["A зурвас (анизотроп)", "stria A (anisotropica)", "Зузаан утаслагийн бүх уртыг эзлэх бараан зурвас (хоёр талаараа нимгэн утаслагтай давхцана). Агшилтын үед урт нь өөрчлөгдөхгүй — утаслаг богиносдоггүй, гулсдаг.", ["≈ 1.6 мкм (тогтмол)"]],
  hz: ["H бүс (Хензений бүс)", "zona H", "A зурвасын төвийн зөвхөн зузаан утаслагтай цайвар хэсэг; дундаа M зураастай. Агшихад нимгэн утаслаг гулсаж ороход нарийсаж, саркомер ≈ 2.05 мкм-д алга болно.", ["Тайван ≈ 0.3–0.5 мкм"]],
  // харьцуулалт: зүрхний ба гөлгөр булчин
  cm: ["Кардиомиоцит (зүрхний булчингийн эс)", "myocytus cardiacus", "Салаалсан, нэг (заримдаа хоёр) төв цөмтэй, хөндлөн судалтай эс; хөрш эсүүдтэйгээ үзүүрээрээ интеркаляр дискээр холбогдож функциональ синцити үүсгэнэ. Нөхөн төлжилт маш бага — үхсэн эс холбогч эдийн сорвиор солигдоно.", ["≈ 10–20 × 80–100 мкм", "Митохондри ≈ эзэлхүүний 35 %"]],
  cnu: ["Төв цөм (кардиомиоцит)", "nucleus centralis", "Эсийн голд байрлах 1–2 зууван цөм; эргэн тойронд миофибрилгүй цайвар саркоплазм (гликоген, липофусцин) — гэрлийн микроскопт тод харагдана.", ["≈ 10–12 × 4–5 мкм"]],
  id: ["Интеркаляр диск", "discus intercalatus", "Кардиомиоцитуудын үзүүрийн шаталсан холбоос: хөндлөн хэсэгт (Z зураасны түвшинд) fascia adherens ба десмосом — механик холбоо; уртааш хэсэгт завсрын холбоос — цахилгаан холбоо. Гэрлийн микроскопт бараан хөндлөн зураас.", ["Завсар ≈ 15–20 нм (хөндлөн хэсэг)"]],
  fa: ["Fascia adherens", "fascia adherens", "Интеркаляр дискийн хөндлөн хэсгийн өргөн наалдлага: N-кадгерин, катенин, винкулин; сүүлчийн саркомерын нимгэн утаслаг энд бэхлэгдэнэ (хагас Z зураас мэт).", ["Завсар ≈ 20 нм"]],
  ds: ["Десмосом (macula adherens)", "desmosoma", "Товчлуур хэлбэрийн цэгэн бэхлэлт: десмоглеин, десмоколлин; дотор талын нягт товруу (десмоплакин) десмины завсрын утаслагтай холбогдож агшилтын суналтыг тэсвэрлэнэ. Мутаци — аритмоген кардиомиопати.", ["≈ 0.2–0.5 мкм", "Завсар ≈ 25–35 нм"]],
  gj: ["Завсрын холбоос (нексус)", "junctio communicans (nexus)", "Уртааш хэсэгт хоёр мембраныг коннексон (6 × коннексин-43) сувгууд холбож ион шууд дамжина — үйлдлийн потенциал эсээс эсэд түгж зүрх синцити мэт нэгэн зэрэг агшина.", ["Завсар ≈ 2–4 нм", "Коннексон ⌀ ≈ 7–8 нм"]],
  dyt: ["T гуурс (зүрх)", "tubulus transversus cardiacus", "Араг ясныхаас хамаагүй өргөн (≈ 5 дахин, эзэлхүүнээр ≈ 25 дахин) T гуурс Z зураасны түвшинд (саркомерт 1) байрлана; дотор нь суурь ялтастай.", ["Диаметр ≈ 0.1–0.3 мкм"]],
  jsr: ["Холбоос саркоплазмын тор (диад)", "reticulum sarcoplasmaticum juncturale", "T гуурсны нэг талд байрлах жижиг цистерн: T гуурс + 1 цистерн = диад. Кальциас хамааралт кальцийн ялгаралт: L хэвийн сувгаар орсон Ca²⁺ RyR2-ыг нээнэ (араг ясных шиг механик холбоо биш).", ["Цистерн ≈ 30 нм өргөн"]],
  smc: ["Гөлгөр булчингийн эс", "myocytus nonstriatus (leiomyocytus)", "Ээрүүл хэлбэрийн нэг цөмт эс; хөндлөн судалгүй — актин ба миозин ташуу торлог байрлалтай, нягт биед бэхлэгдэнэ. Нэг эсийн зузаан хэсэг хөршийн нарийн үзүүртэй зэрэгцэх тул хөндлөн огтлолд янз бүрийн хэмжээтэй, зөвхөн заримд нь цөм харагдана. Удаан, тасралтгүй, бага эрчим хүчтэй агшилт.", ["≈ 3–8 × 20–200 мкм (жирэмсэн умайд 500 мкм)"]],
  snu: ["Гөлгөр булчингийн цөм", "nucleus leiomyocyti", "Эсийн хамгийн зузаан хэсгийн голд байрлах ганц урт, тамхин хэлбэрийн цөм; агшихад «штопор» мэт мушгирна.", ["≈ 2–3 × 10–20 мкм"]],
  db: ["Нягт бие", "corpus densum", "Цитоплазм дахь α-актинин агуулсан бараан бие — Z зураасны адил актин ба десмин/виментин утаслагийг бэхэлнэ. Агшилт кальмодулин → миозины хөнгөн гинжийн киназа (MLCK) замаар зохицуулагдана.", ["≈ 0.1–0.3 мкм"]],
  dp: ["Нягт товруу (мембраны)", "placa densa (lamina densa membranae)", "Сарколеммын дотор талын бэхлэх товруу: актин утаслагийг мембран ба эсийн гаднах матрикст холбож хүчийг хөрш эс рүү дамжуулна.", ["≈ 0.2–0.5 мкм"]],
};
const LEN = { LM: 1.6, LT: 1.025, ZW: 0.07, BZ: 0.2, CR: 0.0143 }; // мкм: зузаан, нимгэн (Z-ийн төвөөс), Z, нүцгэн бүс, титмийн алхам
// Урт–хүчдэлийн муруй (Гордон, Хаксли, Жулиан, 1966 — мэлхийн булчин): идэвхтэй хүчдэл, хамгийн их = 1
function ltF(s) { if (s >= 3.65) return 0; if (s >= 2.25) return (3.65 - s) / 1.4; if (s >= 2.05) return 1; if (s >= 1.67) return 1 - (0.2 * (2.05 - s)) / 0.38; if (s >= 1.27) return (0.8 * (s - 1.27)) / 0.4; return 0; }
const LV = { belly: { y: 0, um: 25000, n: "1 · Булчин (гэдэс)" }, fasc: { y: -2.45, um: 500, n: "2 · Булчингийн багц" }, fib: { y: -5.6, um: 60, n: "3 · Булчингийн ширхэг" }, mf: { y: -8.65, um: 2.5, n: "4 · Миофибрил, T гуурс, тор" }, sar: { y: -10.8, um: 1, n: "5 · Саркомер (хөндлөн × 8)" } };
const LVK = Object.keys(LV);
const XE = 2.05, EX = 8; // үзүүрийн огтлол (x = ±XE), саркомерын хөндлөн чиглэлийн томруулга
// материал: s ба k2 (зурвас) — мкм-ээр; шат бүрт нэгж рүү хөрвүүлнэ
const MMAT = {
  epi: { pat: 2, c1: "#ece0e4", c2: "#5a3a7a", c3: "#ffffff", s: 160, k: [0.55, 0.6, 0.04, 2.0], dir: [0, 0, 0], rough: 0.32, rim: "#ffffff", rimK: 0.45 },
  peri: { pat: 2, c1: "#efd3da", c2: "#4a2a78", c3: "#fcf0f3", s: 40, k: [0.5, 0.8, 0.1, 2.2], dir: [0, 0, 0], rim: "#fff4f6" },
  fas: { pat: 6, c1: "#bd4252", c2: "#3c1840", c3: "#f0c4cb", s: 80, k: [0.1, 2.5, 0.25, 0], k2: [1, 0.14, 1, 0], rough: 0.42, rim: "#ff9aa6", rimK: 0.22 },
  ten: { pat: 2, c1: "#f2ece2", c2: "#4a2a78", c3: "#ffffff", s: 60, k: [0.55, 0.15, 0.12, 2.4], dir: [1, 0, 0], rough: 0.28, rim: "#ffffff", rimK: 0.55 },
  art: { pat: 4, c1: "#c9384d", c2: "#5a1a3a", c3: "#ef8d9c", s: 6, k: [1.01, 0, 0.35, 0], rim: "#ff9fac", rimK: 0.35 },
  vn: { pat: 4, c1: "#4561b0", c2: "#2b2a6e", c3: "#8da2dc", s: 8, k: [1.01, 0, 0.25, 0], rim: "#a9bcff", rimK: 0.35 },
  nv: { pat: 8, c1: "#f0d48a", c2: "#8a5d1c", c3: "#fff6d8", s: 7, k: [0.25, 0.25, 0, 0], k2: [1, 0.1, 1, 0], rim: "#fff0b0", rimK: 0.35, dir: [1, 0, 0] },
  fib: { pat: 20, c1: "#f2b4c2", c2: "#b13a5a", c3: "#5a1f3c", s: 1.1, k: [0.12, 0.025, 0, 0], dir: [1, 0, 0], rough: 0.45, rim: "#ffd0da", rimK: 0.25, b: 0.12 },
  endo: { pat: 2, c1: "#f5e4e9", c2: "#4a2a78", c3: "#ffffff", s: 2.2, k: [0.55, 0.9, 0.1, 2.4], dir: [1, 0, 0], rim: "#ffffff", rimK: 0.35 },
  sl: { pat: 0, c1: "#d8b6ea", c2: "#b28ccf", s: 3, k: [0.35, 0, 0, 0], rough: 0.3, rim: "#f6ecff", rimK: 0.5 },
  nu: { pat: 0, c1: "#5d3a94", c2: "#2a1450", s: 0.9, k: [0.9, 0, 0, 0], rim: "#c9a8ff", rimK: 0.3 },
  sat: { pat: 0, c1: "#9a8fdc", c2: "#5d4fb0", s: 1.2, k: [0.7, 0, 0, 0], rim: "#e6e0ff", rimK: 0.4 },
  cap: { pat: 0, c1: "#e07f98", c2: "#b45474", s: 1.5, k: [0.45, 0, 0, 0], rim: "#ffc4d4", rimK: 0.4 },
  rbc: { pat: 0, c1: "#d42a44", c2: "#a81a33", s: 1.2, k: [0.35, 0, 0, 0], rough: 0.32, rim: "#ff8c9c", rimK: 0.35 },
  ax: { pat: 0, c1: "#ffd75e", c2: "#e0b23a", s: 2, k: [0.35, 0, 0, 0], rim: "#fff3b8", rimK: 0.45 },
  my: { pat: 4, c1: "#fff3d2", c2: "#c9a24a", c3: "#f2dca0", s: 0.6, k: [1.01, 0, 0.5, 0], rough: 0.25, rim: "#ffffff", rimK: 0.5 },
  nmj: { pat: 0, c1: "#f39a52", c2: "#c96a2a", s: 1.2, k: [0.45, 0, 0, 0], rim: "#ffe0bc", rimK: 0.45 },
  tt: { pat: 0, c1: "#f6c246", c2: "#d6922a", s: 0.1, k: [0.3, 0, 0, 0], rim: "#fff4cc", rimK: 0.45 },
  tc: { pat: 0, c1: "#2c63d2", c2: "#1c3f96", s: 0.12, k: [0.35, 0, 0, 0], rim: "#9cc0ff", rimK: 0.4 },
  sr: { pat: 0, c1: "#9ad8f0", c2: "#6ab8dc", s: 0.1, k: [0.3, 0, 0, 0], rim: "#eaf6ff", rimK: 0.4 },
  mi: { pat: 13, c1: "#f6bca0", c2: "#8b3a22", c3: "#cf4b31", s: 0.4, k: [0.45, 0.2, 0.15, 0.6], dir: [0, 1, 0], rim: "#ffd6c4", rimK: 0.3 },
  thk: { pat: 0, c1: "#4f6fd0", c2: "#3a55aa", s: 0.02, k: [0.3, 0, 0, 0], rough: 0.4, rim: "#c8d6ff", rimK: 0.35 },
  hd: { pat: 0, c1: "#8aa3f4", c2: "#6a84dc", s: 0.01, k: [0.25, 0, 0, 0], rough: 0.4, rim: "#e4ecff", rimK: 0.35 },
  thn: { pat: 0, c1: "#f2a63e", c2: "#d6862a", s: 0.01, k: [0.3, 0, 0, 0], rough: 0.4, rim: "#ffe2b8", rimK: 0.35 },
  tm: { pat: 0, c1: "#b2333f", c2: "#8a2230", s: 0.01, k: [0.2, 0, 0, 0], rim: "#ff9aa6", rimK: 0.3 },
  tn: { pat: 0, c1: "#2fb39a", c2: "#1f8a74", s: 0.01, k: [0.2, 0, 0, 0], rim: "#c4fff2", rimK: 0.4 },
  tit: { pat: 0, c1: "#e46cba", c2: "#b84a92", s: 0.01, k: [0.2, 0, 0, 0], rim: "#ffd6f0", rimK: 0.4 },
  neb: { pat: 0, c1: "#9b68d9", c2: "#7348b0", s: 0.01, k: [0.2, 0, 0, 0], rim: "#e8d8ff", rimK: 0.4 },
  z: { pat: 2, c1: "#5b4d70", c2: "#2e2440", c3: "#7d6e94", s: 0.02, k: [0.6, 0.4, 0, 2.0], dir: [0, 1, 1], rim: "#c8b8e8", rimK: 0.3 },
  m: { pat: 0, c1: "#8a68bd", c2: "#634494", s: 0.02, k: [0.3, 0, 0, 0], rim: "#e4d4ff", rimK: 0.35 },
  ib: { pat: 0, c1: "#eceaf0", c2: "#d6d2de", s: 0.02, k: [0.5, 0, 0, 0], rough: 0.6, rim: "#ffffff", rimK: 0.2 },
  ab: { pat: 0, c1: "#5d586a", c2: "#48445a", s: 0.015, k: [0.6, 0, 0, 0], rough: 0.6, rim: "#a8a2bc", rimK: 0.2 },
  hz: { pat: 0, c1: "#a49fb2", c2: "#8c879c", s: 0.015, k: [0.6, 0, 0, 0], rough: 0.6, rim: "#d8d4e4", rimK: 0.2 },
  zs: { pat: 0, c1: "#2a2532", c2: "#1a1620", s: 0.01, k: [0.3, 0, 0, 0], rough: 0.6 },
};
// материалыг шатны нэгжид (1 нэгж = um мкм)
const mm = (p, um) => Object.assign({}, p, { s: p.s / um }, p.pat === 6 ? { k: [p.k[0], p.k[1] / um, p.k[2], p.k[3]] } : null);

function muscleLab(X) {
  const P = X.p;
  let animOn = false, built = false, kind = "";
  const C = base(X, { title: "Араг ясны булчин: бүтцийн шатлал", um: LV.belly.um, eps: 2e-4, minD: 0.03, maxD: 60, info: MINFO, onPlay: (on) => setAnim(on),
    zones: LVK.map((k) => ({ k, c: [0, LV[k].y, 0], r: 2.25, um: LV[k].um, n: LV[k].n })) });
  const { W, V, T, U, hi, v3, M4 } = C;
  W.focusDir = [0.45, 0.32, 1];
  W.clipBox = new T.Box3(v3(-XE, -40, -40), v3(XE, 40, 40));
  W.jumps = { mi: ["cell", "Митохондрийг эсийн түвшинд", "mito"], sl: ["cell", "Плазмын мембраныг молекулын түвшинд", "pm"], gj: ["cell", "Завсрын холбоосыг эсийн түвшинд", "gj"], ds: ["cell", "Десмосомыг эсийн түвшинд", "des"], cap: ["vessel", "Хялгасан судсыг дэлгэрэнгүй", "cap"], ax: ["nerve", "Мэдрэлийн эсийг дэлгэрэнгүй", "ax"], my: ["nerve", "Миелин бүрээсийг дэлгэрэнгүй", "my"], nmj: ["nerve", "Химийн синапсыг дэлгэрэнгүй", "syn"], art: ["vessel", "Артерийн ханыг дэлгэрэнгүй", "art"] };
  const qYX = C.qv([0, 1, 0], [1, 0, 0]), qYmX = C.qv([0, 1, 0], [-1, 0, 0]);
  let SL = clamp(fin(P.sl, 2.5), 1.8, 3.8), xc = 2.2, cut = false, half = false, curLv = null;
  const fixL = (lv) => [[0, LV[lv].y, 0], 2.9]; // хөдөлгөөнт instancing-ийн тогтмол хүрээ (шатаар) — frustum culling, туяа
  const BANDS = []; // хөндлөн судалтай материал (саркомерын урт солигдоход uniform шинэчилнэ)
  const band = (key, d, um, op = {}) => { const p = Object.assign({}, MMAT.fib, { s: 1.0 / um, k: [MMAT.fib.k[0], 0.025 / um, 0, 0] }, op.p || null); const S = C.add(key, d, p, op); BANDS.push({ u: S.set.u, um }); return S; };
  function syncBands() { for (const b of BANDS) { b.u.hK2.value.set(SL / b.um, LEN.LM / b.um, LEN.LT / b.um, LEN.ZW / b.um); b.u.hK.value.w = SL / 2 / b.um; } }
  const seen = { sl: new Set(), cut: new Set(), sheath: new Set() };

  /* ---- 1. булчингийн гэдэс: шөрмөс → эпимизигээр бүрхэгдсэн гэдэс → баруун үзүүрт хөндлөн огтлол (багц, перимизийн таславч) ---- */
  const EY = 0.86, rb = (x) => { const t = clamp((x + 1.62) / 5.0, 0, 1); return 0.1 + 0.52 * Math.pow(Math.sin(Math.PI * t), 0.75); };
  const xs = (x0, x1, n, pw = 1) => Array.from({ length: n + 1 }, (_, k) => lerp(x0, x1, Math.pow(k / n, pw)));
  const wavy = (j, n, ph, a1 = 0.07, a2 = 0.03) => a1 * Math.sin((j / n) * TAU * 3 + ph) + a2 * Math.sin((j / n) * TAU * 7 + ph * 2);
  let SEPT = null; const BL = {};
  function buildBelly() {
    const Y = LV.belly.y, um = LV.belly.um, R = rng(1101), nr = hi ? 22 : 14, N = hi ? 44 : 30, sp = Math.sqrt(3.627 / N), ns = hi ? 56 : 36;
    const seeds = hexSeeds(R, sp, 0.93, 0.35), raw = voronoi(seeds, circ(0.975, 56), 0.05, sp * 3.2);
    const cells = raw.filter((c) => c.length >= 3 && Math.abs(area2(c)) > sp * sp * 0.08).map((c) => roundPoly(c, sp * 0.2, hi ? 3 : 2));
    BL.raw = raw; BL.cells = cells;
    const ell = (x, k, n) => Array.from({ length: n }, (_, j) => { const a = (j / n) * TAU; return [x, Y + Math.sin(a) * rb(x) * EY * k, Math.cos(a) * rb(x) * k]; });
    // багцууд: шөрмөсний холбооноос баруун үзүүр хүртэл (x = XE-д огтлогдож хөндлөн огтлол харагдана)
    const X0 = xs(-1.62, 2.15, nr, 1.35), fas = md(), fasS = md();
    for (const c of cells) { const L2 = loft2(X0.map((x) => c.map(([u, v]) => [x, Y + v * rb(x) * EY * 0.975, u * rb(x) * 0.975]))); mdAdd(fas, L2.ren); mdAdd(fasS, L2.sec); }
    C.add("fas", { ren: fas, sec: fasS }, mm(MMAT.fas, um), { level: 2, grp: "bel", S: { lv: "belly", qv: "belly" } });
    // перимизи: багцуудын хоорондох таславч (багцын гадна хүрээнээс бага зэрэг дотор — гадаргуу дээр багцын товгор харагдана)
    C.add("peri", loft2(X0.map((x) => ell(x, 0.935, ns))), mm(MMAT.peri, um), { level: 1, grp: "bel", S: { lv: "belly", qv: "belly", xr: true } });
    // эпимизи: хөндий бүрээс, баруун ирмэг нь долгионтой (хуулж авсан мэт)
    const eX = xs(-1.66, 0.62, nr, 1.35), sc = (x, d) => (rb(x) * 0.95 + d) / rb(x);
    const eO = eX.map((x) => ell(x, sc(x, 0.026), ns)), eI = eX.map((x) => ell(x, 0.95, ns));
    const edge = (kf) => Array.from({ length: ns }, (_, j) => { const x = 0.78 + wavy(j, ns, 0.6, 0.12, 0.04), a = (j / ns) * TAU, k = kf(x); return [x, Y + Math.sin(a) * rb(x) * EY * k, Math.cos(a) * rb(x) * k]; });
    eO[eO.length - 1] = edge((x) => sc(x, 0.026)); eI[eI.length - 1] = edge(() => 0.95);
    C.add("epi", loft2(eO, { inner: eI }), mm(MMAT.epi, um), { level: 3, grp: "bel", S: { lv: "belly", qv: "belly", xr: true } });
    // шөрмөс (хавтгай зууван огтлол) — гэдэс рүү шигдэнэ
    const tX = xs(-2.15, -1.36, 10), tR = tX.map((x) => { const t = (x + 2.15) / 0.79, rz = lerp(0.15, 0.11, t), ry = lerp(0.05, 0.085, t * t); return Array.from({ length: ns }, (_, j) => { const a = (j / ns) * TAU; return [x, Y + Math.sin(a) * ry, Math.cos(a) * rz]; }); });
    C.add("ten", loft2(tR), mm(MMAT.ten, um), { level: 2, grp: "bel", S: { lv: "belly", qv: "belly" } });
    // судас-мэдрэлийн багц: доод-урд талаас «хаалга»-аар орж перимизийн таславчаар хоёр тийш салаална
    let best = null, bd = Infinity; for (const c of raw) for (const p of c) { if (Math.hypot(p[0], p[1]) > 0.85) continue; const d = Math.hypot(p[0] - 0.42, p[1] + 0.52); if (d < bd) { bd = d; best = p; } }
    SEPT = best || [0.4, -0.45];
    const inside = (u, v, x) => [x, Y + v * rb(x) * EY * 0.975, u * rb(x) * 0.975];
    const nvb = [["art", [0.03, 0.0], 0.028, 0.014, MMAT.art], ["vn", [-0.035, 0.018], 0.036, 0.017, MMAT.vn], ["nv", [0.0, -0.04], 0.022, 0.011, MMAT.nv]];
    nvb.forEach(([k, o, r0, r1, mt], i) => {
      const u = SEPT[0] + o[0], v = SEPT[1] + o[1], x0 = 0.2 + i * 0.05, d = md(), sg = hi ? 40 : 22, rd = hi ? 12 : 8;
      const ent = [[x0 - 0.45, Y - 1.0, 0.92 + i * 0.05], [x0 - 0.2, Y - 0.8, 0.7 + i * 0.03], [x0, Y + v * rb(x0) * EY * 1.06, u * rb(x0) * 1.06], inside(u, v, x0)];
      mdAdd(d, C.tube(ent, r0, null, sg, rd));
      for (const [x1, n] of [[-1.25, 9], [2.15, 9]]) { const pts = []; for (let s = 0; s <= n; s++) pts.push(inside(u, v, lerp(x0, x1, s / n))); mdAdd(d, C.tube(pts, (t) => lerp(r1 * 1.4, r1 * 0.75, t), null, sg, rd)); }
      C.add(k, d, mm(mt, um), { level: 4, grp: "nvb", S: { lv: "belly", qv: "belly" } });
    });
  }

  /* ---- 2. багц: баруун талд перимизийн бүрээстэй блок (хөндлөн огтлол), зүүн тийш задалсан ширхгүүд; перимизид артериол, венул, мэдрэл ---- */
  let FO = null; const FA = {};
  function buildFasc() {
    const Y = LV.fasc.y, um = LV.fasc.um, R = rng(2203), ns = 64;
    const wr = (th) => 1 + 0.045 * Math.sin(3 * th + 0.7) + 0.03 * Math.sin(5 * th + 1.9);
    FO = Array.from({ length: ns }, (_, k) => { const th = (k / ns) * TAU, r = wr(th); return [0.95 * r * Math.cos(th), 0.8 * r * Math.sin(th)]; });
    const sc = (Pp, s) => Pp.map(([u, v]) => [u * s, v * s]), sp = hi ? 0.104 : 0.13;
    const seeds = hexSeeds(R, sp, 1.0, 0.4, 0.95, 0.8).filter(([u, v]) => Math.hypot(u / 0.95, v / 0.8) < 0.99);
    const cells = voronoi(seeds, sc(FO, 0.975), 0.012, sp * 3).filter((c) => c.length >= 3 && Math.abs(area2(c)) > sp * sp * 0.12).map((c) => roundPoly(c, sp * 0.22, hi ? 2 : 1));
    FA.cells = cells; FA.wr = wr;
    const fr = md(), fs = md(), ring = (c, x) => c.map(([u, v]) => [x, Y + v, u]);
    for (const c of cells) { const xl = -2.0 + R() * 0.7, L2 = loft2([ring(c, xl), ring(c, 2.15)]); mdAdd(fr, L2.ren); mdAdd(fs, L2.sec); }
    band("fib2", { ren: fr, sec: fs }, um, { level: 2, grp: "fas" });
    // эндомизи: ширхгүүдийн хоорондох зай (блокт)
    C.add("endo2", loft2([0.2, 2.15].map((x) => ring(sc(FO, 0.955), x))), mm(MMAT.endo, um), { level: 1, grp: "fas" });
    // перимизийн бүрээс: хөндий, зүүн ирмэг долгионтой
    const off = (c, d) => c.map(([u, v]) => { const r = Math.hypot(u, v) || 1; return [u * (1 + d / r), v * (1 + d / r)]; });
    const pX = [-0.45, 0.8, 2.15], pO = pX.map((x) => ring(off(FO, 0.05), x)), pI = pX.map((x) => ring(sc(FO, 0.975), x));
    for (const rr of [pO[0], pI[0]]) rr.forEach((q, j) => { q[0] = -0.45 + wavy(j, ns, 1.1, 0.1, 0.04); });
    C.add("peri2", loft2(pO, { inner: pI }), mm(MMAT.peri, um), { level: 3, grp: "fas" });
    // перимизид (багцын дээд-ар тал): артериол, венул, мэдрэлийн салаа — бүх уртаар (огтлолд хөндлөн харагдана)
    const at = (th, d) => { const r = wr(th); return [0.95 * r * Math.cos(th) * (1 + d), 0.8 * r * Math.sin(th) * (1 + d)]; };
    [["art2", 1.72, 0.05, MMAT.art], ["vn2", 2.02, 0.065, MMAT.vn], ["nv2", 2.32, 0.042, MMAT.nv]].forEach(([k, th, r, mt], i) => {
      const [u, v] = at(th, 0.065 + r * 1.1), pts = []; for (let s = 0; s <= 8; s++) { const x = lerp(-2.15, 2.15, s / 8); pts.push([x, Y + v + 0.015 * Math.sin(x * 2.3 + i), u + 0.02 * Math.sin(x * 1.7 + i * 2)]); }
      C.add(k, C.tube(pts, r, null, hi ? 48 : 24, hi ? 16 : 10), mm(mt, um), { level: 4, grp: "fas" });
    });
  }

  /* ---- 3. ширхэг: баруун талд эндомизийн блок (хөндлөн огтлол: олон өнцөгт ширхэг, захын цөм, хялгас), 7 ширхэг зүүн тийш
          (сарколемм хэсэгчлэн хуулсан), сателлит эс, мэдрэл-булчингийн холбоос ---- */
  let FB = null;
  const XB = 0.85; // блокийн эхлэл
  function buildFib() {
    const Y = LV.fib.y, um = LV.fib.um, R = rng(3307), rnd = hi ? 4 : 3;
    const seeds = [[0, 0]]; for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + Math.PI / 6 + (R() - 0.5) * 0.15, r = 0.9 + (R() - 0.5) * 0.08; seeds.push([Math.cos(a) * r, Math.sin(a) * r]); }
    for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + (R() - 0.5) * 0.1, r = 1.74 + (R() - 0.5) * 0.12; seeds.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const rawAll = voronoi(seeds, circ(1.5, 72), 0.07), raw = rawAll.slice(0, 7), cells = raw.map((c) => roundPoly(c, 0.24, rnd));
    const outer = rawAll.slice(7).filter((c) => c.length >= 3 && Math.abs(area2(c)) > 0.05).map((c) => roundPoly(c, 0.2, rnd));
    FB = { cells, raw, Y };
    const fr = md(), fs = md(), ring = (c, x) => c.map(([u, v]) => [x, Y + v, u]);
    cells.forEach((c) => { const L2 = loft2([ring(c, -2.15), ring(c, 2.15)]); mdAdd(fr, L2.ren); mdAdd(fs, L2.sec); });
    outer.forEach((c) => { const L2 = loft2([ring(c, XB + R() * 0.12), ring(c, 2.15)]); mdAdd(fr, L2.ren); mdAdd(fs, L2.sec); });
    band("fib", { ren: fr, sec: fs }, um, { level: 2, grp: "fib", S: { lv: "fib", qv: "fib" } });
    // сарколемм + суурь ялтас: дотоод 7 ширхгийг бүрхсэн нимгэн хөндий бүрээс; зүүн ирмэг долгионтой (хуулсан) — зүүн тийш нүцгэн ширхэг
    const sl = md(), sls = md(), off = (c, d) => { const [cx, cy] = cent2(c); return c.map(([u, v]) => { const dx = u - cx, dy = v - cy, r = Math.hypot(dx, dy) || 1; return [u + (dx / r) * d, v + (dy / r) * d]; }); };
    cells.forEach((c, i) => {
      const O = off(c, 0.016), I = off(c, 0.003), xx = [-0.55, 0.8, 2.15], n = c.length;
      const rO = xx.map((x) => ring(O, x)), rI = xx.map((x) => ring(I, x));
      for (const rr of [rO[0], rI[0]]) rr.forEach((q, j) => { q[0] = -0.55 + 0.14 * Math.sin((j / n) * TAU * 2 + i * 1.7) + 0.05 * Math.sin((j / n) * TAU * 5 + i); });
      const L2 = loft2(rO, { inner: rI }); mdAdd(sl, L2.ren); mdAdd(sls, L2.sec);
    });
    C.add("sl", { ren: sl, sec: sls }, mm(MMAT.sl, um), { level: 3, grp: "fib", S: { lv: "fib", qv: "fib", xr: true } });
    // эндомизи: блок дахь ширхгүүдийн хоорондох торлог холбогч эд (гадна хүрээ ширхгээс бага зэрэг дотор)
    C.add("endo", loft2([XB, 2.15].map((x) => ring(circ(1.488, 96), x))), mm(MMAT.endo, um), { level: 1, grp: "fib", S: { lv: "fib", qv: "fib", xr: true } });
    const top = cells.reduce((b, c, i) => (cent2(c)[1] > cent2(cells[b])[1] ? i : b), 0), ft = cells.reduce((b, c) => (cent2(c)[0] > cent2(b)[0] ? c : b), cells[0]);
    let ps = null, pt = 0; for (let t = 0; t < 1; t += 0.02) { const q = perimAt(ft, t); if (!ps || q.n[0] + 0.5 * q.n[1] > ps.n[0] + 0.5 * ps.n[1]) { ps = q; pt = t; } }
    // захын цөм: сарколеммын дор, ширхгийн дагуу зууван; огтлолын нүүрэнд (x ≈ XE) ширхэг бүрт нэг нь заавал
    const nms = [], nunit = C.blob(1, 1, 21, 0.06, [1, 1, 1], 2.4), qq = new T.Quaternion(), mb = M4();
    const nuc = (c, x, t, s = 1) => { const pa = perimAt(c, t), nx = pa.n[0], ny = pa.n[1]; mb.makeBasis(v3(1, 0, 0), v3(0, ny, nx), v3(0, -nx, ny)); qq.setFromRotationMatrix(mb); nms.push(C.mat([x, Y + pa.p[1] - ny * 0.014, pa.p[0] - nx * 0.014], qq.clone(), [0.1 * s, 0.028, 0.045])); };
    const nK = hi ? 16 : 10;
    cells.forEach((c) => { for (let k = 0; k < nK; k++) nuc(c, lerp(-2.0, 1.8, (k + R() * 0.8) / nK), R()); nuc(c, 2.0 + R() * 0.05, c === ft ? pt + 0.03 : R()); });
    { const pa = perimAt(ft, pt + 0.03); FB.nu0 = [XE, Y + pa.p[1] - pa.n[1] * 0.014, pa.p[0] - pa.n[0] * 0.014]; }
    outer.forEach((c) => nuc(c, 2.0 + R() * 0.05, R(), 0.9));
    C.add("nu", nunit, mm(MMAT.nu, um), { ms: nms, level: 4, grp: "fib", S: { lv: "fib", qv: "fib" } });
    // сателлит эс: урд ширхгийн гадаргуу дээр (нүцгэн хэсэгт — сарколемм ба суурь ялтасны хооронд байдаг)
    { const nx = ps.n[0], ny = ps.n[1]; mb.makeBasis(v3(1, 0, 0), v3(0, ny, nx), v3(0, -nx, ny)); qq.setFromRotationMatrix(mb);
      const sd = md(); mdAdd(sd, C.blob(1, hi ? 2 : 1, 5, 0.08, [0.2, 0.03, 0.075])); mdAdd(sd, C.blob(1, 1, 7, 0.05, [0.12, 0.034, 0.05]), M4().makeTranslation(0.01, 0.01, 0));
      FB.sat = [-1.15, Y + ps.p[1] + ny * 0.014, ps.p[0] + nx * 0.014]; FB.ps = ps; FB.ft = ft;
      C.add("sat", sd, mm(MMAT.sat, um), { ms: [C.mat(FB.sat, qq, 1)], level: 4, grp: "fib", S: { lv: "fib", qv: "fib" } }); }
    // хялгасан судас: ширхгийн уулзварт (Вороной орой) — дотоод нь бүх уртаар, гадна нь зөвхөн блокт
    const vx = []; for (const c of rawAll) for (const p of c) { const r = Math.hypot(p[0], p[1]); if (r > 1.4) continue; if (!vx.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.14)) vx.push(p); }
    const cap = md(), rbc = [], rbcG = lathe(U, [[0, -0.008], [0.015, -0.009], [0.03, -0.014], [0.042, -0.019], [0.05, -0.012], [0.053, 0], [0.05, 0.012], [0.042, 0.019], [0.03, 0.014], [0.015, 0.009], [0, 0.008]], hi ? 12 : 8);
    const inner = vx.filter((p) => Math.hypot(...p) < 1.0).slice(0, hi ? 12 : 8), outerV = vx.filter((p) => Math.hypot(...p) >= 1.0).slice(0, hi ? 8 : 5);
    const capAt = ([u, v], i, x0) => { const pts = [], n = x0 < 0 ? 10 : 4; for (let s = 0; s <= n; s++) { const x = lerp(x0, 2.15, s / n); pts.push([x, Y + v + 0.012 * Math.sin(x * 3 + i), u + 0.012 * Math.cos(x * 2.4 + i * 1.3)]); }
      mdAdd(cap, C.tube(pts, 0.066, 0.052, x0 < 0 ? (hi ? 40 : 24) : (hi ? 12 : 8), hi ? 12 : 9));
      const xs2 = []; for (let x = x0 + 0.1 + R() * 0.2; x < 1.95; x += 0.2 + R() * 0.35) xs2.push(x); if (i % 3 !== 2) xs2.push(XE - 0.004 + (R() - 0.5) * 0.01);
      for (const x of xs2) rbc.push(C.mat([x, Y + v + 0.012 * Math.sin(x * 3 + i), u + 0.012 * Math.cos(x * 2.4 + i * 1.3)], C.q("z", Math.PI / 2 + (R() - 0.5) * 0.5).multiply(C.q("x", (R() - 0.5) * 0.4)), 1)); };
    FB.cap0 = inner.reduce((b, p) => (p[0] + 0.3 * p[1] > b[0] + 0.3 * b[1] ? p : b), inner[0]);
    inner.forEach((p, i) => capAt(p, i, -2.15)); outerV.forEach((p, i) => capAt(p, i + 20, XB + 0.02));
    C.add("cap", cap, mm(MMAT.cap, um), { level: 3, grp: "fib", S: { lv: "fib", qv: "fib" } });
    C.add("rbc", U.toGeo(T, rbcG), mm(MMAT.rbc, um), { ms: rbc, level: 4, grp: "fib" }); C.alias("rbc", "cap");
    // мэдрэл-булчингийн холбоос: дээд ширхгийн сарколемм дээр (x ≈ 0.15)
    const tc = cells[top], tv = Math.max(...tc.filter((p) => Math.abs(p[0] - cent2(tc)[0]) < 0.15).map((p) => p[1]).concat([cent2(tc)[1] + 0.3])), tu = cent2(tc)[0], yS = Y + tv + 0.012, xN = 0.12;
    FB.nmj = [xN, yS, tu];
    const path = [[1.25, yS + 0.75, tu + 0.95], [0.85, yS + 0.62, tu + 0.6], [0.48, yS + 0.36, tu + 0.25], [0.24, yS + 0.13, tu + 0.05], [xN + 0.04, yS + 0.05, tu]];
    const curve = new T.CatmullRomCurve3(path.map((p) => v3(...p)), false, "centripetal", 0.5);
    const myel = md(), sg = hi ? 60 : 32;
    for (const [a, b] of [[0, 0.44], [0.47, 0.72]]) { const pts = []; for (let s = 0; s <= 12; s++) pts.push(curve.getPointAt(lerp(a, b, s / 12)).toArray()); mdAdd(myel, C.tube(pts, (t) => (t < 0.06 ? lerp(0.05, 0.095, t / 0.06) : t > 0.94 ? lerp(0.095, 0.05, (t - 0.94) / 0.06) : 0.095), 0.043, sg >> 1, hi ? 18 : 10)); }
    C.add("my", myel, mm(MMAT.my, um), { level: 4, grp: "fib", S: { lv: "fib", qv: "nmj" } });
    const ax = md(); mdAdd(ax, C.tube(curve, (t) => (t > 0.9 ? lerp(0.04, 0.028, (t - 0.9) / 0.1) : 0.04), null, sg, hi ? 12 : 8));
    // төгсгөлийн салаа: гадаргуугийн дагуу 5 салаа, бөмбөлөгтэй (ацетилхолины цэврүүтэй төгсгөл)
    const plate = md(), bo = [];
    for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + 0.3, L2 = 0.16 + R() * 0.08, pts = []; for (let s = 0; s <= 5; s++) { const t = s / 5, x = xN + Math.cos(a) * L2 * t + 0.02 * Math.sin(t * 5 + k), z = tu + Math.sin(a) * L2 * t * 0.85; pts.push([x, yS + 0.03 + 0.01 * Math.sin(t * Math.PI), z]); if (s > 1) bo.push([x, yS + 0.035, z]); } mdAdd(ax, C.tube(pts, 0.016, null, hi ? 14 : 8, hi ? 8 : 6)); }
    C.add("ax", ax, mm(MMAT.ax, um), { level: 5, grp: "fib", S: { lv: "fib", qv: "nmj" } });
    for (const b of bo) mdAdd(plate, C.blob(0.028 + R() * 0.01, 1, Math.floor(R() * 99), 0.12), M4().makeTranslation(...b));
    mdAdd(plate, C.blob(1, hi ? 3 : 2, 41, 0.06, [0.3, 0.035, 0.24]), M4().makeTranslation(xN, yS, tu)); // улны ялтас (саркоплазмын товгор)
    C.add("nmj", plate, mm(MMAT.nmj, um), { level: 5, grp: "fib", S: { lv: "fib", qv: "nmj", focus: { c: [xN, yS + 0.05, tu], h: [0.32, 0.18, 0.28] }, dir: [0.35, 0.85, 0.9] } });
  }

  /* ---- 4. миофибрил: 3 × 4 миофибрил, сарколемм, T гуурс (A–I хил), төгсгөлийн цистерн, саркоплазмын тор, митохондри ---- */
  const MF = { rows: [0.48, -0.07, -0.62], cols: [-0.825, -0.275, 0.275, 0.825], r: 0.2, XS: 0.45 };
  const mfS = {};
  function buildMf() {
    const Y = LV.mf.y, um = LV.mf.um, R = rng(4409), n = hi ? 20 : 12;
    const fr = md(), fs = md();
    for (const y of MF.rows) for (const z of MF.cols) { const c = circ(MF.r, n, z, y), ring = (x) => c.map(([u, v]) => [x, Y + v, u]), L2 = loft2([ring(-2.15), ring(1.62 + R() * 0.36)]); mdAdd(fr, L2.ren); mdAdd(fs, L2.sec); }
    band("mf", { ren: fr, sec: fs }, um, { level: 2, grp: "mf", p: { k: [0, 0.025 / um, 0, 0] }, S: { lv: "mf", qv: "mf" } });
    // сарколемм: дээд талын бага зэрэг муруй хавтгай
    const sl = U.slabMD(-2.15, -0.5, -1.3, 1.3, hi ? 24 : 12, hi ? 20 : 10, (x, z) => Y + 0.905 - 0.05 * (z / 1.3) ** 2, (x, z) => Y + 0.87 - 0.05 * (z / 1.3) ** 2, true);
    C.add("sl2", { p: Array.from(sl.p), i: sl.it.concat(sl.ib, sl.iw) }, mm(MMAT.sl, um), { level: 3, grp: "mf" }); C.alias("sl2", "sl");
    // T гуурсны тор (нэг хөндлөн хавтгай): миофибрил бүрийг тойрсон тор + сарколемм рүү холбогч
    const rt = hi ? 8 : 6, tr = 0.022, tt = md(), ys = [0.755, 0.205, -0.345, -0.895], zs = [-1.1, -0.55, 0, 0.55, 1.1];
    for (const y of ys) mdAdd(tt, C.tube([[0, y, -1.12], [0, y, 1.12]], tr, null, 2, rt));
    for (const z of zs) mdAdd(tt, C.tube([[0, -0.895, z], [0, 0.755, z]], tr, null, 2, rt));
    for (const z of [-0.55, 0.55]) mdAdd(tt, C.tube([[0, 0.755, z], [0, 0.88, z]], tr * 1.2, null, 2, rt));
    mfS.tt = C.add("tt", tt, mm(MMAT.tt, um), { ms: [M4()], cap: 16, dyn: true, fix: fixL("mf"), level: 4, grp: "mf", S: { lv: "mf", qv: "triad" } });
    // төгсгөлийн цистерн: T гуурсны хоёр талд миофибрил бүрийг тойрсон өргөн цагираг
    const tc = md(), ring = ringMD([[0.21, -0.032], [0.258, -0.028], [0.274, 0], [0.258, 0.028], [0.21, 0.032]], hi ? 16 : 10);
    for (const y of MF.rows) for (const z of MF.cols) for (const s of [-1, 1]) mdAdd(tc, ring, M4().makeRotationZ(-Math.PI / 2).premultiply(M4().makeTranslation(s * 0.056, y, z)));
    mfS.tc = C.add("tc", tc, mm(MMAT.tc, um), { ms: [M4()], cap: 16, dyn: true, fix: fixL("mf"), level: 4, grp: "mf", S: { lv: "mf", qv: "triad" } });
    // саркоплазмын тор: A зурвасын (M ± 0.28) уртааш гуурс + H бүсийн «хүзүүвч»; I зурвасын хэсэг тусдаа (сунана)
    const srA = md(), srI = md(), ang = [0, 1, 2, 3, 4, 5].map((k) => (k / 6) * TAU + 0.26), rs = 0.232;
    for (const y of MF.rows) for (const z of MF.cols) {
      for (const a of ang) { const cy = y + Math.sin(a) * rs, cz = z + Math.cos(a) * rs; mdAdd(srA, C.tube([[-0.27, cy, cz], [-0.14, cy + 0.008, cz], [0, cy, cz - 0.006], [0.14, cy - 0.008, cz], [0.27, cy, cz]], 0.014, null, hi ? 8 : 4, hi ? 6 : 4));
        mdAdd(srI, C.tube([[-0.5, cy, cz], [-0.2, cy - 0.006, cz + 0.006], [0.2, cy + 0.006, cz], [0.5, cy, cz]], 0.013, null, hi ? 6 : 3, hi ? 6 : 4)); }
      mdAdd(srA, ringMD([[0.218, -0.025], [0.248, -0.02], [0.252, 0], [0.248, 0.02], [0.218, 0.025]], hi ? 18 : 10), M4().makeRotationZ(-Math.PI / 2).premultiply(M4().makeTranslation(0, y, z)));
      mdAdd(srI, ringMD([[0.222, -0.04], [0.245, -0.035], [0.248, 0], [0.245, 0.035], [0.222, 0.04]], hi ? 14 : 8), M4().makeRotationZ(-Math.PI / 2).premultiply(M4().makeTranslation(0, y, z)));
    }
    mfS.sr = C.add("sr", srA, mm(MMAT.sr, um), { ms: [M4()], cap: 8, dyn: true, fix: fixL("mf"), level: 3, grp: "mf", S: { lv: "mf", qv: "mf", xr: true } });
    mfS.sri = C.add("sri", srI, mm(MMAT.sr, um), { ms: [M4()], cap: 8, dyn: true, fix: fixL("mf"), level: 3, grp: "mf" }); C.alias("sri", "sr");
    // митохондри: Z зураасны хоёр талд (I зурвас), миофибрил хоорондын диагональ завсарт
    const mito = lathe(U, [[0, -1], [0.22, -0.975], [0.4, -0.88], [0.49, -0.65], [0.5, -0.3], [0.5, 0.3], [0.49, 0.65], [0.4, 0.88], [0.22, 0.975], [0, 1]], hi ? 14 : 9);
    U.wob(mito, 0.05, 13, 3);
    mfS.mi = C.add("mi", mito, Object.assign({}, MMAT.mi), { ms: [M4()], cap: 160, dyn: true, fix: fixL("mf"), level: 3, grp: "mf", S: { lv: "mf", qv: "mf" } });
    mfS.Y = Y; mfS.mR = []; for (const y of [0.205, -0.345]) for (const z of [-0.55, 0, 0.55]) mfS.mR.push([y + (R() - 0.5) * 0.03, z + (R() - 0.5) * 0.04, (R() - 0.5) * 0.6]);
  }
  // саркомерын урт солигдоход миофибрилийн түвшний T гуурс, тор, митохондрийн байрлал
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _p = new T.Vector3(), _s = new T.Vector3();
  function layoutMf() {
    if (!mfS.tt) return;
    const um = LV.mf.um, s = SL / um, a = LEN.LM / 2 / um, Y = mfS.Y, k0 = Math.floor(-XE / s) - 1, k1 = Math.ceil(XE / s) + 1;
    let nt = 0, na = 0, ni = 0, nm = 0;
    const put = (S, i, x, sx) => { _p.set(x, Y, 0); _s.set(sx || 1, 1, 1); _q.identity(); _m.compose(_p, _q, _s); S.mesh.setMatrixAt(i, _m); };
    for (let k = k0; k <= k1; k++) {
      const M = k * s;
      for (const sg of [-1, 1]) { const x = M + sg * a; if (x > -XE - 0.1 && x < MF.XS + 0.05 && nt < 16) { put(mfS.tt, nt, x); put(mfS.tc, nt, x); nt++; } }
      if (M + a < MF.XS + 0.1 && M - a > -XE - 0.4 && na < 8) put(mfS.sr, na++, M);
      const Z = M + s / 2, li = s - 2 * a - 0.15;
      if (Z < MF.XS && Z > -XE - 0.3 && ni < 8 && li > 0.005) put(mfS.sri, ni++, Z, li);
      if (Z > -XE - 0.2 && Z < XE + 0.2) for (const sg of [-1, 1]) for (const [y, z, r] of mfS.mR) { if (nm >= 160) break; _p.set(Z + sg * 0.075, Y + y, z); _q.setFromAxisAngle(_ax, Math.PI / 2).multiply(_q2.setFromAxisAngle(_ay, r)); _s.set(0.12, 0.17, 0.12); _m.compose(_p, _q, _s); mfS.mi.mesh.setMatrixAt(nm++, _m); }
    }
    for (const [S, n] of [[mfS.tt, nt], [mfS.tc, nt], [mfS.sr, na], [mfS.sri, ni], [mfS.mi, nm]]) { S.mesh.count = n; S.mesh.instanceMatrix.needsUpdate = true; C.bounds(S); C.syncSrc(S); }
  }
  const _ax = new T.Vector3(1, 0, 0), _ay = new T.Vector3(0, 1, 0), _q2 = new T.Quaternion();

  /* ---- 5. саркомер: зургаан өнцөгт тор (7 зузаан, 24 нимгэн), миозины толгой, тропомиозин, тропонин, небулин, титин, Z, M; ЭМ зурвас ---- */
  const SR = { d: 0.042 * EX, thk: [], thn: [], heads: null, nH: 0 };
  const sS = {};
  function buildSar() {
    const Y = LV.sar.y, R = rng(5503), d = SR.d, rt = d / Math.sqrt(3);
    SR.thk = [[0, 0]]; for (let k = 0; k < 6; k++) SR.thk.push([Math.cos((k / 6) * TAU) * d, Math.sin((k / 6) * TAU) * d]);
    SR.thn = []; for (const [u, v] of SR.thk) for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k / 6) * TAU, p = [u + Math.cos(a) * rt, v + Math.sin(a) * rt]; if (!SR.thn.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-3)) SR.thn.push(p); }
    SR.thn.sort((a, b) => Math.hypot(...a) - Math.hypot(...b)); // эхний 12 — дотор (тропомиозин г.м. эдгээрт)
    SR.ph = SR.thn.map(() => R() * TAU);
    // зузаан утаслаг: шовх үзүүртэй хоёр туйлт утас (локал y), 21 инстанс (7 + хөрш 2 × 7)
    const thkG = lathe(U, [[0, -0.82], [0.03, -0.8], [0.05, -0.74], [0.058, -0.6], [0.06, -0.12], [0.052, -0.09], [0.052, 0.09], [0.06, 0.12], [0.058, 0.6], [0.05, 0.74], [0.03, 0.8], [0, 0.82]], hi ? 14 : 8);
    sS.thk = C.add("thk", thkG, MMAT.thk, { ms: [M4()], cap: 21, dyn: true, fix: fixL("sar"), level: 3, grp: "sar", S: { lv: "sar", qv: "sar" } });
    // миозины толгой (S1): хавтгай лийр хэлбэр, локал y — толгойн чиглэл
    const hdG = lathe(U, [[0, 0], [0.013, 0.012], [0.019, 0.05], [0.022, 0.085], [0.013, 0.114], [0, 0.122]], hi ? 5 : 4), hp = hdG.p; for (let k = 0; k < hp.length; k += 3) hp[k] *= 0.42;
    const step = hi ? 1 : 3, stN = hi ? 2 : 4, H = []; // [утаслаг, тал, x, ψ, фаз]
    for (let t = 0; t < 7; t++) for (const s of [-1, 1]) for (let c = 0; c < 49; c += step) for (let j = 0; j < 3; j++) H.push([t, s, s * (LEN.BZ / 2 + c * LEN.CR), ((c * 40 + j * 120 + (s > 0 ? 20 : 0)) * Math.PI) / 180, R()]);
    SR.heads = H; SR.nH = H.length; SR.nb = []; // хөршийн толгой (динамик)
    for (const s of [-1, 1]) for (let t = 0; t < 7; t++) for (let c = 0; c < 49; c += stN) for (let j = 0; j < 3; j++) SR.nb.push([t, s, LEN.BZ / 2 + c * LEN.CR, ((c * 40 + j * 120 + 20) * Math.PI) / 180, R()]);
    sS.hd = C.add("hd", U.toGeo(T, hdG), MMAT.hd, { ms: [M4()], cap: H.length + SR.nb.length, dyn: true, fix: fixL("sar"), level: 4, grp: "sar", noCap: true, S: { lv: "sar", qv: "heads" } });
    // нимгэн утаслаг: хоёр гинжит мушгиа (36 нм тутам хагас эргэлт), локал y: 0 (Z) → LT (шовх үзүүр)
    const sg = hi ? 64 : 48, rv = hi ? 6 : 4, tw = (y) => (Math.PI * y) / 0.036;
    const thnG = md(); { const rings = []; for (let i = 0; i <= sg; i++) { const y = (LEN.LT * i) / sg, th = tw(y), r = []; for (let j = 0; j < rv; j++) { const a = (j / rv) * TAU, rr = 0.026 + 0.011 * Math.cos(2 * (a - th)); r.push([Math.cos(a) * rr, y, Math.sin(a) * rr]); } rings.push(r); } mdAdd(thnG, loftMD(rings)); }
    sS.thn = C.add("thn", thnG, MMAT.thn, { ms: [M4()], cap: 96, dyn: true, fix: fixL("sar"), level: 3, grp: "sar", S: { lv: "sar", qv: "sar" } });
    // тропомиозин (2 ховилд), тропонин (38.5 нм), небулин — дотоод 12 байрлалын үндсэн утаслагт
    const tmG = md(), tnG = md(), nbG = md(), hs = hi ? 50 : 24;
    for (const g of [Math.PI / 2, -Math.PI / 2]) { const pts = []; for (let i = 0; i <= hs; i++) { const y = 0.03 + ((LEN.LT - 0.05) * i) / hs, a = tw(y) + g; pts.push([Math.cos(a) * 0.028, y, Math.sin(a) * 0.028]); } mdAdd(tmG, C.tube(pts, 0.0075, null, hs, hi ? 4 : 3)); }
    const tnU = C.blob(1, 0, 3, 0.12, [0.019, 0.016, 0.019]);
    for (const [g, o] of [[Math.PI / 2, 0], [-Math.PI / 2, 0.019]]) for (let y = 0.04 + o; y < LEN.LT - 0.03; y += 0.0385) { const a = tw(y) + g; mdAdd(tnG, tnU, M4().makeTranslation(Math.cos(a) * 0.036, y, Math.sin(a) * 0.036)); }
    { const pts = []; for (let i = 0; i <= hs; i++) { const y = 0.01 + ((LEN.LT - 0.03) * i) / hs, a = tw(y) + Math.PI / 4; pts.push([Math.cos(a) * 0.037, y, Math.sin(a) * 0.037]); } mdAdd(nbG, C.tube(pts, 0.006, null, hs, 3)); }
    const nT = hi ? 24 : 12;
    sS.tm = C.add("tm", tmG, MMAT.tm, { ms: [M4()], cap: nT, dyn: true, fix: fixL("sar"), level: 4, grp: "sar", noCap: true, S: { lv: "sar", qv: "thin" } });
    sS.tn = C.add("tn", tnG, MMAT.tn, { ms: [M4()], cap: nT, dyn: true, fix: fixL("sar"), level: 4, grp: "sar", noCap: true, S: { lv: "sar", qv: "thin" } });
    sS.neb = C.add("neb", nbG, MMAT.neb, { ms: [M4()], cap: nT, dyn: true, fix: fixL("sar"), level: 4, grp: "sar", noCap: true, S: { lv: "sar", qv: "thin" } });
    // титин: A зурвас дахь хэсэг (зузаан утаслагийн дагуу) + I зурвасын пүрш (сунана; локал y 0 → 1)
    const tiA = md(), tiS = md();
    for (const [u, v] of SR.thk) for (const a of [Math.PI / 2, -Math.PI / 2]) for (const s of [-1, 1]) { const cy = v + Math.sin(a) * 0.072, cz = u + Math.cos(a) * 0.072; mdAdd(tiA, C.tube([[s * 0.04, cy, cz], [s * 0.4, cy, cz], [s * 0.79, cy, cz]], 0.007, null, 6, 3)); }
    { const pts = [], nz = 9; for (let i = 0; i <= nz * 4; i++) { const t = i / (nz * 4), z = 0.024 * Math.sin(t * nz * TAU); pts.push([z * 0.4, t, z]); } mdAdd(tiS, C.tube(pts, 0.008, null, hi ? 72 : 40, hi ? 4 : 3)); }
    C.add("tit2", tiA, MMAT.tit, { level: 4, grp: "sar", noCap: true, S: { lv: "sar", qv: "sar" } });
    sS.tit = C.add("tit", U.toGeo(T, tiS), MMAT.tit, { ms: [M4()], cap: 28, dyn: true, fix: fixL("sar"), level: 4, grp: "sar", noCap: true, S: { lv: "sar", qv: "sar" } }); C.alias("tit2", "tit");
    // Z диск (α-актинин) ба M зураас (миомезин гүүр)
    const zG = lathe(U, [[0, -0.035], [0.6, -0.035], [0.62, 0], [0.6, 0.035], [0, 0.035]], 6);
    sS.z = C.add("z", zG, MMAT.z, { ms: [M4(), M4()], dyn: true, fix: fixL("sar"), level: 2, grp: "sar", S: { lv: "sar", qv: "sar" } });
    const mG = md(), mp = (a, r) => [Math.sin(a) * r, 0, Math.cos(a) * r]; // M гүүр (миомезин): төв ба хөрш зузаан утаслагийн хооронд
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU, b = ((k + 1) / 6) * TAU; mdAdd(mG, C.tube([mp(a, 0.05), mp(a, d - 0.05)], 0.013, null, 2, 5)); mdAdd(mG, C.tube([mp(a, d), mp(b, d)].map((p, i, A) => p.map((v, j) => v + (A[1 - i][j] - v) * 0.15)), 0.011, null, 2, 5)); mdAdd(mG, C.tube([mp(a, d + 0.05), mp(a, d + 0.2)], 0.011, null, 2, 5)); }
    for (const [u, v] of SR.thk) mdAdd(mG, ringMD([[0.064, -0.016], [0.078, -0.012], [0.078, 0.012], [0.064, 0.016]], 10), M4().makeTranslation(-v, 0, u));
    C.add("m", mdAdd(md(), mG, M4().makeRotationZ(-Math.PI / 2).premultiply(M4().makeTranslation(0, Y, 0))), MMAT.m, { level: 2, grp: "sar", S: { lv: "sar", qv: "sar" } });
    // ЭМ зураг: торын доорх уртааш «зүсмэл» зурвас — I, A, H, Z, M (саркомерын урттай хамт өөрчлөгдөнө)
    const bx = (h, dz) => U.fromThree(T, new T.BoxGeometry(1, h, dz), W.BGU);
    sS.ab = C.add("ab", bx(0.1, 1.0), MMAT.ab, { ms: [M4(), M4(), M4()], dyn: true, fix: fixL("sar"), level: 1, grp: "em", S: { lv: "sar", qv: "sar" } });
    sS.ib = C.add("ib", bx(0.1, 1.0), MMAT.ib, { ms: [M4(), M4()], dyn: true, fix: fixL("sar"), level: 1, grp: "em", S: { lv: "sar", qv: "sar" } });
    sS.hz = C.add("hz", bx(0.104, 1.01), MMAT.hz, { ms: [M4(), M4(), M4()], dyn: true, fix: fixL("sar"), level: 2, grp: "em", S: { lv: "sar", qv: "sar" } });
    sS.zs = C.add("zs", bx(0.112, 1.03), MMAT.zs, { ms: [M4(), M4()], dyn: true, fix: fixL("sar"), level: 3, grp: "em" }); C.alias("zs", "z");
    sS.ms = C.add("ms", bx(0.108, 1.02), MMAT.zs, { ms: [M4(), M4(), M4()], dyn: true, fix: fixL("sar"), level: 3, grp: "em" }); C.alias("ms", "m");
    SR.Y = Y; SR.ys = Y - 0.82;
  }
  // саркомерын урт солигдоход: Z, нимгэн утаслаг, хөршийн зузаан утаслаг ба толгой, титины пүрш, ЭМ зурвас
  const _d = new T.Vector3(), _t = new T.Vector3(), _x = new T.Vector3(1, 0, 0), _y = new T.Vector3(0, 1, 0), _qr = new T.Quaternion();
  let tA = 0;
  function layoutSar(anim) {
    if (!sS.z) return;
    const Y = SR.Y, h = SL / 2, d = SR.d;
    const set = (S, i, x, y, z, q, sx, sy, sz) => { _p.set(x, y, z); _s.set(sx, sy, sz); _m.compose(_p, q, _s); S.mesh.setMatrixAt(i, _m); };
    _q.identity();
    set(sS.z, 0, -h, Y, 0, qYX, 1, 1, 1); set(sS.z, 1, h, Y, 0, qYX, 1, 1, 1);
    // нимгэн утаслаг: [зүүн үндсэн, баруун үндсэн, зүүн хөрш, баруун хөрш] × 24
    const ov = Math.max(0, LEN.LT * 2 - SL), dy = Math.min(0.045, ov * 0.25), n = SR.thn.length; let k = 0, kt = 0;
    const nT = sS.tm.mesh.instanceMatrix.count;
    for (const [side, dir, x0] of [[0, 1, -h], [1, -1, h], [2, -1, -h], [3, 1, h]]) for (let j = 0; j < n; j++) {
      const [u, v] = SR.thn[j]; _qr.setFromAxisAngle(_y, SR.ph[j] + side * 1.3); _q.copy(dir > 0 ? qYX : qYmX).multiply(_qr);
      set(sS.thn, k++, x0, Y + v + (side === 1 ? dy : 0), u, _q, 1, 1, 1);
      if (side < 2 && j < 12 && kt < nT) { for (const S of [sS.tm, sS.tn, sS.neb]) S.mesh.setMatrixAt(kt, _m); kt++; }
    }
    sS.thn.mesh.count = k; for (const S of [sS.tm, sS.tn, sS.neb]) S.mesh.count = kt;
    // зузаан утаслаг: 7 үндсэн + хөрш (±SL)
    let kk = 0; for (const xc0 of [0, -SL, SL]) for (const [u, v] of SR.thk) set(sS.thk, kk++, xc0, Y + v, u, qYX, 1, 1, 1);
    sS.thk.mesh.count = kk;
    // толгой: үндсэн (тогтмол байрлал, налуу — анимацид) + хөршийн дотогш харсан хагас (зөвхөн |x| < XE)
    heads(anim);
    // титины пүрш: зузаан утаслагийн үзүүрээс Z хүртэл
    let ti = 0; const lz = Math.max(0.012, h - LEN.ZW / 2 - 0.79);
    for (const [u, v] of SR.thk) for (const a of [Math.PI / 2, -Math.PI / 2]) for (const s of [-1, 1]) { const cy = v + Math.sin(a) * 0.072, cz = u + Math.cos(a) * 0.072; set(sS.tit, ti++, s * 0.79, Y + cy, cz, s > 0 ? qYX : qYmX, 1, lz, 1); }
    sS.tit.mesh.count = ti;
    // ЭМ зурвас
    const ys = SR.ys, Ib = Math.max(0.004, SL - LEN.LM), Hz = Math.max(0.0005, Math.min(LEN.LM, SL - 2 * LEN.LT)); _q.identity();
    [0, -SL, SL].forEach((c, i) => { set(sS.ab, i, c, ys, 0, _q, LEN.LM, 1, 1); set(sS.hz, i, c, ys, 0, _q, Hz, 1, 1); set(sS.ms, i, c, ys, 0, _q, 0.045, 1, 1); });
    [-h, h].forEach((c, i) => { set(sS.ib, i, c, ys, 0, _q, Ib, 1, 1); set(sS.zs, i, c, ys, 0, _q, LEN.ZW, 1, 1); });
    for (const S of [sS.z, sS.thn, sS.tm, sS.tn, sS.neb, sS.thk, sS.tit, sS.ab, sS.ib, sS.hz, sS.zs, sS.ms]) { S.mesh.instanceMatrix.needsUpdate = true; C.bounds(S); if (S.src.length) C.syncSrc(S); }
    void d;
  }
  // миозины толгой: налуу τ — тайван ≈ перпендикуляр; анимацид давхцалд буй толгой M руу «цохилт» хийнэ
  function heads(anim) {
    const S = sS.hd; if (!S) return;
    const Y = SR.Y, H = SR.heads, h = SL / 2, tip = h - LEN.LT; let k = 0;
    const one = (cx, u, v, x, s, psi, ph, inOv) => {
      let tau = 0.12 + 0.12 * Math.sin(ph * 37.0);
      if (anim && inOv) { const c = (tA * 1.4 + ph) % 1; tau = c < 0.25 ? lerp(-0.15, 0.75, sstep(c / 0.25)) : c < 0.5 ? 0.75 : lerp(0.75, -0.15, sstep((c - 0.5) / 0.5)); }
      const cy = Math.sin(psi), cz = Math.cos(psi);
      _d.set(-s * Math.sin(tau), cy * Math.cos(tau), cz * Math.cos(tau)).normalize(); _q.setFromUnitVectors(_y, _d);
      _p.set(cx + x, Y + v + cy * 0.052, u + cz * 0.052); _s.set(1, 1, 1); _m.compose(_p, _q, _s); S.mesh.setMatrixAt(k++, _m);
    };
    for (const [t, s, x, psi, ph] of H) { const [u, v] = SR.thk[t]; one(0, u, v, x, s, psi, ph, Math.abs(x) > tip); }
    // хөрш: баруун хөршийн зүүн хагас (x = SL − …), зүүн хөршийн баруун хагас
    for (const [t, s, x, psi, ph] of SR.nb) { const cx = s > 0 ? SL : -SL, xx = cx - s * x; if (Math.abs(xx) > XE + 0.02) continue; const [u, v] = SR.thk[t]; one(cx, u, v, -s * x, -s, psi, ph, false); }
    S.mesh.count = k; S.mesh.instanceMatrix.needsUpdate = true; C.bounds(S);
  }

  /* ---- харьцуулалт: араг ясны, зүрхний, гөлгөр булчин (мөр бүр өөр масштабтай) + интеркаляр диск, диадын ЭМ оруулга ---- */
  const CP = { sk: { y: 0, um: 80, n: "Араг ясны булчин" }, ca: { y: -2.75, um: 25, n: "Зүрхний булчин" }, sm: { y: -5.5, um: 10, n: "Гөлгөр булчин" },
    idz: { x: -3.5, y: -1.45, um: 0.25, n: "Интеркаляр диск (ЭМ)" }, dyz: { x: -3.5, y: -4.15, um: 1, n: "Диад (ЭМ)" } };
  const ZH = LVK.map((k) => ({ k, c: [0, LV[k].y, 0], r: 2.25, um: LV[k].um, n: LV[k].n }));
  const ZC = ["sk", "ca", "sm"].map((k) => ({ k, c: [0, CP[k].y, 0], r: 2.3, um: CP[k].um, n: CP[k].n })).concat(["idz", "dyz"].map((k) => ({ k, c: [CP[k].x, CP[k].y, 0], r: 0.72, um: CP[k].um, n: CP[k].n })));
  const XBk = 1.15, CM = {};
  const ellP = (rz, ry, n, cz = 0, cy = 0) => Array.from({ length: n }, (_, k) => [cz + rz * Math.cos((k / n) * TAU), cy + ry * Math.sin((k / n) * TAU)]);
  // олон өнцөгтийн хүрээ u = 0 хавтгайг огтлох цэгүүд (уртааш зүсэлтэд цөм харагдуулахын тулд)
  const cross0 = (P) => { const o = []; for (let i = 0; i < 200; i++) { const a = perimAt(P, i / 200), b = perimAt(P, (i + 1) / 200); if ((a.p[0] < 0) !== (b.p[0] < 0)) o.push(i / 200 + 0.0025); } return o; };
  function buildCmp() {
    const R = rng(7707), rnd = hi ? 3 : 2, ring = (c, x, Y) => c.map(([u, v]) => [x, Y + v, u]), qq = new T.Quaternion(), mb = M4();
    const along = (pa, x, Y, d, sc) => { const nx = pa.n[0], ny = pa.n[1]; mb.makeBasis(v3(1, 0, 0), v3(0, ny, nx), v3(0, -nx, ny)); qq.setFromRotationMatrix(mb); return C.mat([x, Y + pa.p[1] - ny * d, pa.p[0] - nx * d], qq.clone(), sc); };
    // --- 1. араг ясны: урт цилиндр ширхэг, олон захын цөм, хөндлөн судал
    { const Y = CP.sk.y, um = CP.sk.um;
      const seeds = [[0, 0]]; for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.3 + (R() - 0.5) * 0.15; seeds.push([Math.cos(a) * 0.62, Math.sin(a) * 0.52]); }
      for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU + (R() - 0.5) * 0.1; seeds.push([Math.cos(a) * 1.22, Math.sin(a) * 1.0]); }
      const all = voronoi(seeds, ellP(1.0, 0.82, 64), 0.035), inner = all.slice(0, 7).map((c) => roundPoly(c, 0.13, rnd)), outer = all.slice(7).filter((c) => c.length >= 3 && Math.abs(area2(c)) > 0.02).map((c) => roundPoly(c, 0.09, rnd));
      const fr = md(), fs = md();
      inner.forEach((c) => { const L2 = loft2([ring(c, -2.15, Y), ring(c, 2.15, Y)]); mdAdd(fr, L2.ren); mdAdd(fs, L2.sec); });
      outer.forEach((c) => { const L2 = loft2([ring(c, XBk + R() * 0.1, Y), ring(c, 2.15, Y)]); mdAdd(fr, L2.ren); mdAdd(fs, L2.sec); });
      band("fib", { ren: fr, sec: fs }, um, { level: 2, grp: "sk", p: { k: [0.07, 0.025 / um, 0, 0] }, S: { lv: "sk", qv: "sk" } });
      C.add("endo", loft2([XBk, 2.15].map((x) => ring(ellP(0.99, 0.81, 72), x, Y))), mm(MMAT.endo, um), { level: 1, grp: "sk", S: { lv: "sk", qv: "sk", xr: true } });
      const nms = [], nK = hi ? 11 : 7;
      inner.forEach((c) => { for (let k = 0; k < nK; k++) nms.push(along(perimAt(c, R()), lerp(-2.05, 2.05, (k + R()) / nK), Y, 0.012, [0.13, 0.022, 0.05]));
        for (const t of cross0(c)) for (let k = 0; k < 3; k++) nms.push(along(perimAt(c, t), lerp(-1.9, 1.9, (k + 0.2 + R() * 0.6) / 3), Y, 0.014, [0.13, 0.024, 0.05])); });
      outer.forEach((c) => nms.push(along(perimAt(c, R()), 2.0 + R() * 0.05, Y, 0.012, [0.12, 0.022, 0.05])));
      C.add("nu", C.blob(1, 1, 21, 0.06), mm(MMAT.nu, um), { ms: nms, level: 4, grp: "sk", S: { lv: "sk", qv: "sk" } });
      CM.sk = { c: cent2(inner[0]) }; }
    // --- 2. зүрхний: салаалсан эсүүд (интеркаляр диск), төв цөм ба цайвар хүрээ
    { const Y = CP.ca.y, um = CP.ca.um, rr = 0.27, rad = hi ? 16 : 10;
      const P3 = (x, y, z) => [x, Y + y, z];
      // эгнээ: урд (z = 0) A y = 0.6, B y = 0, C y = −0.6; ар (z = −0.62) D y = 0.31, E y = −0.31
      const seg = [[-2.3, -1.3, 0.6, 0], [-1.25, 1.0, 0.6, 0], [1.05, 2.3, 0.6, 0], [-2.3, -0.6, 0, 0], [-0.55, 2.3, 0, 0], [-2.3, 0.3, -0.6, 0], [0.35, 2.3, -0.6, 0],
        [-2.3, 0.0, 0.31, -0.62], [0.05, 0.6, 0.31, -0.62], [1.66, 2.3, 0.31, -0.62], [-2.3, -1.0, -0.31, -0.62], [-0.95, 2.3, -0.31, -0.62]];
      const cm = md(), ids = [], nus = [], hal = [];
      const nuAt = (x, y, z, dir) => { qq.setFromUnitVectors(v3(1, 0, 0), v3(...dir).normalize()); nus.push(C.mat([x, Y + y, z], qq.clone(), [0.2, 0.075, 0.08])); hal.push(C.mat([x, Y + y, z], qq.clone(), [0.33, 0.13, 0.13])); };
      seg.forEach(([x0, x1, y, z], i) => { const r = rr * (0.92 + R() * 0.16); mdAdd(cm, C.tube([P3(x0, y, z), P3(x1, y, z)], r, null, 2, rad));
        const a = Math.max(x0, -2.05), b = Math.min(x1, 2.05); if (b - a > 0.5) { nuAt((a + b) / 2 + (R() - 0.5) * 0.2, y, z, [1, 0, 0]); if (b - a > 2.6 && i % 2) nuAt(a + (b - a) * 0.22, y, z, [1, 0, 0]); }
        if (x1 > 2.2 && x0 < 1.4 && i % 2 === 0) nuAt(2.02, y, z, [1, 0, 0]); }); // хөндлөн огтлолд төв цөм харагдана
      // салаа: B эгнээний эсээс ар эгнээ (D) руу — Y хэлбэрийн эс
      const br = [P3(0.3, 0, 0), P3(0.85, 0.08, -0.22), P3(1.3, 0.26, -0.55), P3(1.62, 0.31, -0.62)];
      const cmB = C.tube(br, rr * 0.95, null, hi ? 20 : 12, rad);
      const cP = { c1: "#ecaab6", c2: "#a3364f", c3: "#4a1730", k: [0.05, 0.025 / um, 0, 0] };
      band("cm", cm, um, { level: 2, grp: "ca", p: cP, S: { lv: "ca", qv: "ca" } });
      band("cm2", cmB, um, { level: 2, grp: "ca", p: cP }); C.alias("cm2", "cm");
      // интеркаляр диск: эсийн үзүүрүүдийн уулзвар (бараан нимгэн диск)
      const idg = md(), disc = (x, y, z, r) => mdAdd(idg, C.tube([P3(x - 0.02, y, z), P3(x + 0.02, y, z)], r, null, 1, rad));
      for (let i = 0; i < seg.length - 1; i++) { const A = seg[i], B = seg[i + 1]; if (A[2] === B[2] && A[3] === B[3] && B[0] - A[1] < 0.1) disc((A[1] + B[0]) / 2, A[2], A[3], rr * 1.12); }
      disc(1.64, 0.31, -0.62, rr * 1.08);
      C.add("id", idg, { pat: 0, c1: "#3b2850", c2: "#251733", s: 0.02, k: [0.3, 0, 0, 0], rim: "#c9b0f0", rimK: 0.3 }, { level: 4, grp: "ca", S: { lv: "ca", qv: "ca" } });
      C.add("cnu2", C.blob(1, 1, 13, 0.05), { pat: 0, c1: "#f6e3d2", c2: "#e8c9b4", s: 0.4, k: [0.4, 0, 0, 0], rim: "#fff4ea", rimK: 0.2 }, { ms: hal, level: 3, grp: "ca" });
      C.add("cnu", C.blob(1, 1, 31, 0.06), mm(MMAT.nu, um), { ms: nus, level: 4, grp: "ca", S: { lv: "ca", qv: "ca" } }); C.alias("cnu2", "cnu");
      C.add("endo3", loft2([XBk, 2.15].map((x) => ring(ellP(0.6, 0.9, 64, -0.31, 0), x, Y))), mm(MMAT.endo, um), { level: 1, grp: "ca" }); C.alias("endo3", "endo"); }
    // --- 3. гөлгөр: ээрүүл эсүүд (Вороной торын нүдийг үзүүр рүү жижигрүүлнэ — давхцахгүй), төв цөм, нягт бие, нягт товруу
    { const Y = CP.sm.y, um = CP.sm.um, sp = 0.34, NR = hi ? 14 : 9;
      const seeds = hexSeeds(R, sp, 1.0, 0.35, 1.0, 0.72);
      const cells = voronoi(seeds, ellP(1.0, 0.72, 64), 0.02, sp * 3).filter((c) => c.length >= 3 && Math.abs(area2(c)) > sp * sp * 0.25).map((c) => roundPoly(c, 0.05, 1));
      const sr = md(), ss = md(), nus = [], dbs = [], dps = []; let n = 0;
      cells.forEach((P) => {
        const c0 = cent2(P), rad = Math.max(...P.map((p) => Math.hypot(p[0] - c0[0], p[1] - c0[1]))), a0 = R() * TAU, dir = [Math.cos(a0), Math.sin(a0)];
        let x0 = -2.15 - R() * 3.2, sg = 1;
        while (x0 < 2.15) {
          const L = 3.6 + R() * 1.4, at = (t) => { const s = Math.max(0.07, Math.pow(Math.sin(Math.PI * t), 0.75)), o = sg * 0.32 * (1 - s) * rad; return { s, T: [c0[0] + dir[0] * o, c0[1] + dir[1] * o] }; };
          if (x0 + L > -2.15) {
            const rings = []; for (let k = 0; k <= NR; k++) { const t = k / NR, { s, T: Tt } = at(t); rings.push(P.map(([u, v]) => [x0 + L * t, Y + Tt[1] + (v - c0[1]) * s, Tt[0] + (u - c0[0]) * s])); }
            const L2 = loft2(rings); mdAdd(sr, L2.ren); mdAdd(ss, L2.sec); n++;
            const xm = x0 + L / 2; if (xm > -2.1 && xm < 2.1) { const { T: Tt } = at(0.5); nus.push(C.mat([xm, Y + Tt[1], Tt[0]], null, [0.62, 0.085, 0.085])); }
            for (let k = 0; k < (hi ? 22 : 12); k++) { const t = 0.12 + R() * 0.76, x = x0 + L * t; if (x < -2.1 || x > 2.1) continue; const { s, T: Tt } = at(t), j = Math.floor(R() * P.length), w1 = R(), w2 = R() * (1 - w1), p1 = P[j], p2 = P[(j + 1) % P.length];
              const u = c0[0] + ((p1[0] - c0[0]) * w1 + (p2[0] - c0[0]) * w2) * 0.8, v = c0[1] + ((p1[1] - c0[1]) * w1 + (p2[1] - c0[1]) * w2) * 0.8; dbs.push(C.mat([x, Y + Tt[1] + (v - c0[1]) * s, Tt[0] + (u - c0[0]) * s], null, [0.03, 0.02, 0.02])); }
            for (let k = 0; k < (hi ? 12 : 6); k++) { const t = 0.15 + R() * 0.7, x = x0 + L * t; if (x < -2.1 || x > 2.1) continue; const { s, T: Tt } = at(t), pa = perimAt(P, R()), q = { p: [Tt[0] + (pa.p[0] - c0[0]) * s, Tt[1] + (pa.p[1] - c0[1]) * s], n: pa.n }; dps.push(along(q, x, Y, 0.006, [0.045, 0.01, 0.03])); }
          }
          x0 += L - 0.5 - R() * 0.4; sg = -sg;
        }
      });
      C.add("smc", { ren: sr, sec: ss }, mm({ pat: 0, c1: "#e9a9b6", c2: "#c98495", s: 1.5, k: [0.35, 0, 0, 0], rim: "#ffd6de", rimK: 0.28 }, um), { level: 2, grp: "sm", S: { lv: "sm", qv: "sm" } });
      C.add("snu", C.blob(1, 1, 17, 0.04), mm(MMAT.nu, um), { ms: nus, level: 4, grp: "sm", S: { lv: "sm", qv: "sm" } });
      C.add("db", C.blob(1, 0, 5, 0.1), { pat: 0, c1: "#4a2236", c2: "#2e1222", s: 0.05, k: [0.2, 0, 0, 0], rim: "#c48aa6", rimK: 0.3 }, { ms: dbs, level: 4, grp: "sm", S: { lv: "sm", qv: "sm" } });
      C.add("dp", C.blob(1, 0, 9, 0.1), { pat: 0, c1: "#5a2a44", c2: "#3a1a2c", s: 0.05, k: [0.2, 0, 0, 0], rim: "#d8a0bc", rimK: 0.3 }, { ms: dps, level: 4, grp: "sm", S: { lv: "sm", qv: "sm" } });
      C.add("endo4", loft2([1.92, 2.15].map((x) => ring(ellP(0.985, 0.705, 64), x, Y))), mm(MMAT.endo, um), { level: 1, grp: "sm" }); C.alias("endo4", "endo");
      CM.sm = { n }; }
    // --- 4. ЭМ оруулга: интеркаляр диск (1 нэгж = 0.25 мкм) — шаталсан зам: хөндлөн (FA, десмосом) — уртааш (завсрын холбоос) — хөндлөн
    { const O = [CP.idz.x, CP.idz.y, 0], o3 = (x, y, z) => [O[0] + x, O[1] + y, O[2] + z], Z0 = 0.3, nc = { noClip: true, noCap: true };
      const box = (d, x0, x1, y0, y1, z0 = -Z0, z1 = Z0) => mdAdd(d, U.fromThree(T, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), W.BGU), M4().makeTranslation(O[0] + (x0 + x1) / 2, O[1] + (y0 + y1) / 2, (z0 + z1) / 2));
      const g = 0.08, gj = 0.02, tm = 0.035, X1 = -0.3, X2 = 0.3, YL = 0.1, H = 0.62;
      // мембран: зүүн эс (L) ба баруун эс (R)
      const mL = md(), mR = md();
      box(mL, X1 - g / 2 - tm, X1 - g / 2, YL - gj / 2, H); box(mL, X1 - g / 2 - tm, X2 - gj / 2, YL - gj / 2 - tm, YL - gj / 2); box(mL, X2 - g / 2 - tm, X2 - g / 2, -H, YL - gj / 2);
      box(mR, X1 + g / 2, X1 + g / 2 + tm, YL + gj / 2, H); box(mR, X1 + gj / 2, X2 + g / 2 + tm, YL + gj / 2, YL + gj / 2 + tm); box(mR, X2 + g / 2, X2 + g / 2 + tm, -H, YL - gj / 2 + 0.002);
      const memM = { pat: 0, c1: "#c6a8e8", c2: "#9a7cc8", s: 0.05, k: [0.3, 0, 0, 0], rim: "#efe4ff", rimK: 0.4 };
      C.add("id2", mL, memM, Object.assign({ level: 2, grp: "idz" }, nc)); C.add("id3", mR, memM, Object.assign({ level: 2, grp: "idz" }, nc)); C.alias("id2", "id"); C.alias("id3", "id");
      // fascia adherens: хөндлөн хэсгийн дотор талын нягт товруу (хоёр эсэд)
      const fa = md(), fy = [[YL + 0.33, H - 0.03], [-H + 0.03, YL - 0.33]];
      box(fa, X1 - g / 2 - tm - 0.05, X1 - g / 2 - tm, fy[0][0], fy[0][1]); box(fa, X1 + g / 2 + tm, X1 + g / 2 + tm + 0.05, fy[0][0], fy[0][1]);
      box(fa, X2 - g / 2 - tm - 0.05, X2 - g / 2 - tm, fy[1][0], fy[1][1]); box(fa, X2 + g / 2 + tm, X2 + g / 2 + tm + 0.05, fy[1][0], fy[1][1]);
      C.add("fa", fa, { pat: 0, c1: "#8a3f6a", c2: "#5e2448", s: 0.05, k: [0.35, 0, 0, 0], rim: "#f0b4d8", rimK: 0.35 }, Object.assign({ level: 3, grp: "idz", S: { lv: "idz", qv: "idv", focus: { c: o3(-0.3, 0.45, 0), h: [0.35, 0.3, 0.3] } } }, nc));
      // десмосом: хоёр талд нягт товруу, завсарт десмоглеин «гүүр», цитоплазм руу десмины гогцоо
      const ds = md(), dsy = [[YL + 0.08, YL + 0.26, X1], [YL - 0.26, YL - 0.08, X2]];
      for (const [y0, y1, xx] of dsy) { box(ds, xx - g / 2 - tm - 0.07, xx - g / 2 - tm, y0, y1, -0.12, 0.12); box(ds, xx + g / 2 + tm, xx + g / 2 + tm + 0.07, y0, y1, -0.12, 0.12);
        for (let k = 0; k < 5; k++) { const yy = lerp(y0 + 0.02, y1 - 0.02, k / 4); mdAdd(ds, C.tube([o3(xx - g / 2, yy, -0.06 + 0.03 * (k % 3)), o3(xx + g / 2, yy, -0.06 + 0.03 * (k % 3))], 0.007, null, 1, 4)); }
        for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const yy = lerp(y0, y1, (k + 0.5) / 3), x0 = xx + s * (g / 2 + tm + 0.07); mdAdd(ds, C.tube([o3(x0, yy, -0.05), o3(x0 + s * 0.22, yy + 0.06, -0.1), o3(x0 + s * 0.3, yy, 0.0), o3(x0 + s * 0.22, yy - 0.06, 0.1), o3(x0, yy, 0.05)], 0.009, null, 14, 4)); } }
      C.add("ds", ds, { pat: 0, c1: "#2f8f7a", c2: "#1c6656", s: 0.05, k: [0.3, 0, 0, 0], rim: "#bff2e4", rimK: 0.35 }, Object.assign({ level: 4, grp: "idz", S: { lv: "idz", qv: "idv", focus: { c: o3(-0.3, 0.27, 0), h: [0.3, 0.25, 0.25] } } }, nc));
      // завсрын холбоос: уртааш хэсэгт коннексон сувгууд (хоёр мембраныг нэвтэлнэ)
      const gjg = md(); for (let i = 0; i < (hi ? 11 : 7); i++) for (let j = 0; j < 4; j++) { const x = lerp(X1 + 0.04, X2 - 0.04, (i + 0.5) / (hi ? 11 : 7)), z = lerp(-0.22, 0.22, (j + 0.5) / 4); mdAdd(gjg, C.tube([o3(x, YL - gj / 2 - tm - 0.008, z), o3(x, YL + gj / 2 + tm + 0.008, z)], 0.016, null, 1, 6)); }
      C.add("gj", gjg, { pat: 0, c1: "#f0b43c", c2: "#c88a1e", s: 0.05, k: [0.3, 0, 0, 0], rim: "#fff0c4", rimK: 0.4 }, Object.assign({ level: 4, grp: "idz", S: { lv: "idz", qv: "idv", focus: { c: o3(0, YL, 0), h: [0.32, 0.12, 0.25] } } }, nc));
      // нимгэн (актин) утаслаг: сүүлчийн саркомерын нимгэн утаслаг fascia adherens-д шигдэнэ
      const af = md(), lineX = (x0, x1, y, z) => mdAdd(af, C.tube([o3(x0, y, z), o3(x1, y, z)], 0.008, null, 1, 4));
      for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const z = lerp(-0.22, 0.22, (j + 0.5) / 3) + (i % 2) * 0.03;
        const yu = lerp(fy[0][0] + 0.02, fy[0][1] - 0.02, i / 5), yd = lerp(fy[1][0] + 0.02, fy[1][1] - 0.02, i / 5);
        lineX(-0.85, X1 - g / 2 - tm - 0.05, yu, z); lineX(X1 + g / 2 + tm + 0.05, 0.85, yu, z); lineX(-0.85, X2 - g / 2 - tm - 0.05, yd, z); lineX(X2 + g / 2 + tm + 0.05, 0.85, yd, z); }
      C.add("thn", af, MMAT.thn, Object.assign({ level: 1, grp: "idz", S: { lv: "idz", qv: "idv" } }, nc)); }
    // --- 5. ЭМ оруулга: диад (1 нэгж = 1 мкм) — миофибрилийн Z түвшинд T гуурс + нэг талд холбоос SR
    { const O = [CP.dyz.x, CP.dyz.y, 0], nc = { noClip: true, noCap: true }, xZ = O[0] + 0.15, r0 = 0.42;
      const myo = md(); for (const z of [-0.47, 0.47]) mdAdd(myo, C.tube([[O[0] - 0.8, O[1], z], [O[0] + 0.8, O[1], z]], r0, null, 2, hi ? 24 : 14));
      const S0 = C.add("mf", myo, Object.assign({}, MMAT.fib, { s: 1, k: [0, 0.025, 0, xZ], k2: [2.2, 1.6, 1.025, 0.08], c1: "#ecaab6", c2: "#a3364f", c3: "#4a1730" }), Object.assign({ level: 2, grp: "dyz", S: { lv: "dyz", qv: "dyv" } }, nc)); void S0;
      const tt = md(); for (const z of [-0.47, 0.47]) mdAdd(tt, ringMD([[r0 + 0.03, -0.1], [r0 + 0.13, -0.08], [r0 + 0.16, 0], [r0 + 0.13, 0.08], [r0 + 0.03, 0.1]], hi ? 28 : 16), M4().makeRotationZ(-Math.PI / 2).premultiply(M4().makeTranslation(xZ, O[1], z)));
      mdAdd(tt, C.tube([[xZ, O[1] + r0 + 0.1, -0.47], [xZ, O[1] + r0 + 0.12, 0], [xZ, O[1] + r0 + 0.1, 0.47]], 0.1, null, 8, 10));
      C.add("dyt", tt, MMAT.tt, Object.assign({ level: 3, grp: "dyz", S: { lv: "dyz", qv: "dyv", focus: { c: [xZ, O[1], 0], h: [0.4, 0.6, 0.8] } } }, nc));
      const js = md(); for (const z of [-0.47, 0.47]) { const pts = []; for (let k = 0; k <= 10; k++) { const a = lerp(0.35, 1.55, k / 10); pts.push([xZ + 0.2, O[1] + Math.sin(a) * (r0 + 0.1), z + Math.cos(a) * (r0 + 0.1)]); } mdAdd(js, C.tube(pts, 0.035, null, 14, 8, { sx: 1.8, sy: 0.6 })); }
      C.add("jsr", js, MMAT.tc, Object.assign({ level: 4, grp: "dyz", S: { lv: "dyz", qv: "dyv", focus: { c: [xZ + 0.2, O[1] + 0.3, 0], h: [0.3, 0.3, 0.6] } } }, nc));
      const mi = lathe(U, [[0, -1], [0.22, -0.975], [0.4, -0.88], [0.49, -0.65], [0.5, -0.3], [0.5, 0.3], [0.49, 0.65], [0.4, 0.88], [0.22, 0.975], [0, 1]], hi ? 16 : 10);
      C.add("mi", mi, Object.assign({}, MMAT.mi), Object.assign({ ms: [C.mat([O[0] - 0.35, O[1] - 0.12, 1.03], C.q("z", Math.PI / 2), [0.3, 0.5, 0.3])], level: 3, grp: "dyz", S: { lv: "dyz", qv: "dyv", focus: { c: [O[0] - 0.35, O[1] - 0.12, 1.03], h: [0.5, 0.2, 0.2] } } }, nc)); }
  }
  function labelsCmp() {
    const lv = (k) => k, mk = (txt, pos, k, z, q = {}) => { const l = W.lab(txt, pos, Object.assign({ k, px: 12, prio: 4, off: [0, 0, 0] }, q)); l.vf = q.ov ? () => curLv === null || curLv === z : () => curLv === z; return l; };
    const ttl = { px: 13, prio: 9, near: 0, far: 400, bg: "#0b2340", ov: true }, q1 = { far: 30 }, SIDE = [0, 0.3, 1], F = XE - 0.004;
    mk("Араг ясны булчин", [-1.9, CP.sk.y + 0.88, 0], null, "sk", Object.assign({ off: [0, 0.18, 0] }, ttl));
    mk("Зүрхний булчин", [-1.9, CP.ca.y + 0.92, 0], null, "ca", Object.assign({ off: [0, 0.18, 0] }, ttl));
    mk("Гөлгөр булчин", [-1.9, CP.sm.y + 0.8, 0], null, "sm", Object.assign({ off: [0, 0.18, 0] }, ttl));
    mk("Интеркаляр диск (ЭМ)", [CP.idz.x, CP.idz.y + 0.66, 0], null, "idz", Object.assign({ off: [0, 0.16, 0], noClip: true }, ttl));
    mk("Диад (ЭМ)", [CP.dyz.x, CP.dyz.y + 0.62, 0], null, "dyz", Object.assign({ off: [0, 0.2, 0], noClip: true }, ttl));
    const Ys = CP.sk.y; mk("Захын цөм", [-1.0, Ys + 0.3, 0], "nu", lv("sk"), Object.assign({ off: [0.1, 0.45, 0.3] }, q1));
    mk("Хөндлөн судалтай ширхэг", [-1.6, Ys - 0.2, 0.0], "fib", "sk", Object.assign({ off: [-0.1, -0.55, 0.3] }, q1));
    mk("Эндомизи", [F, Ys + 0.5, 0.5], "endo", "sk", Object.assign({ off: [0.35, 0.35, 0.1] }, q1));
    const Yc = CP.ca.y;
    mk("Интеркаляр диск", [-1.275, Yc + 0.6, 0.0], "id", "ca", Object.assign({ off: [-0.1, 0.42, 0.2] }, q1));
    mk("Салаалсан эс", [0.9, Yc + 0.1, -0.25], "cm", "ca", Object.assign({ off: [0.15, 0.55, 0.4] }, q1));
    mk("Төв цөм (цайвар хүрээтэй)", [-1.0, Yc, 0.0], "cnu", "ca", Object.assign({ off: [-0.15, -0.6, 0.3] }, q1));
    const Ym = CP.sm.y;
    mk("Ээрүүл эс", [-1.2, Ym + 0.4, 0.0], "smc", "sm", Object.assign({ off: [-0.1, 0.45, 0.3] }, q1));
    mk("Төв цөм", [0.3, Ym, 0.0], "snu", "sm", Object.assign({ off: [0.1, -0.55, 0.3] }, q1));
    mk("Огтлолд: янз бүрийн хэмжээтэй профиль", [F, Ym + 0.1, 0.3], "smc", "sm", Object.assign({ off: [0.35, -0.5, 0.1], px: 11 }, q1));
    const O = [CP.idz.x, CP.idz.y], nc = { noClip: true };
    mk("Fascia adherens", [O[0] - 0.36, O[1] + 0.5, 0.3], "fa", "idz", Object.assign({ off: [-0.3, 0.18, 0.1] }, q1, nc));
    mk("Десмосом", [O[0] - 0.42, O[1] + 0.27, 0.12], "ds", "idz", Object.assign({ off: [-0.35, -0.05, 0.1] }, q1, nc));
    mk("Завсрын холбоос", [O[0] + 0.05, O[1] + 0.1, 0.3], "gj", "idz", Object.assign({ off: [0.25, 0.3, 0.1] }, q1, nc));
    mk("Эсийн мембран", [O[0] + 0.3, O[1] - 0.4, 0.3], "id", "idz", Object.assign({ off: [0.3, -0.15, 0.1] }, q1, nc));
    mk("Актин утаслаг", [O[0] + 0.65, O[1] + 0.45, 0.2], "thn", "idz", Object.assign({ off: [0.15, 0.2, 0.1] }, q1, nc));
    const D = [CP.dyz.x, CP.dyz.y];
    mk("T гуурс (Z түвшинд)", [D[0] + 0.15, D[1] + 0.54, 0.3], "dyt", "dyz", Object.assign({ off: [-0.35, 0.25, 0.2] }, q1, nc));
    mk("Холбоос SR (нэг цистерн)", [D[0] + 0.35, D[1] + 0.45, 0.25], "jsr", "dyz", Object.assign({ off: [0.35, 0.2, 0.2] }, q1, nc));
    mk("Митохондри", [D[0] - 0.55, D[1] - 0.2, 1.1], "mi", "dyz", Object.assign({ off: [-0.2, -0.3, 0.2] }, q1, nc));
    mk("Миофибрил", [D[0] - 0.6, D[1] + 0.2, 0.85], "mf", "dyz", Object.assign({ off: [-0.2, 0.3, 0.2] }, q1, nc));
    void SIDE;
  }
  function viewsCmp() {
    W.views([
      { k: "cmp", n: "Харьцуулалт (3 төрөл)", dir: [0.4, 0.28, 1], c: [-0.75, -2.75, 0], h: [3.0, 3.45, 1.0], m: 0.95 },
      { k: "sk", n: "Араг ясны", dir: [0.5, 0.32, 1], c: [0, CP.sk.y, 0], h: [2.15, 0.9, 1.0] },
      { k: "ca", n: "Зүрхний", dir: [0.5, 0.32, 1], c: [0, CP.ca.y, -0.2], h: [2.15, 0.95, 1.0] },
      { k: "sm", n: "Гөлгөр", dir: [0.5, 0.32, 1], c: [0, CP.sm.y, 0], h: [2.15, 0.8, 1.0] },
      { k: "xsc", n: "Хөндлөн огтлолууд", dir: [1, 0.03, 0.3], c: [cut ? xc : XE, -2.75, -0.2], h: [0.05, 3.35, 1.1] },
      { k: "idv", n: "Интеркаляр диск (ЭМ)", dir: [0.35, 0.28, 1], c: [CP.idz.x, CP.idz.y, 0], h: [0.9, 0.7, 0.35] },
      { k: "dyv", n: "Диад (ЭМ)", dir: [0.45, 0.35, 1], c: [CP.dyz.x, CP.dyz.y, 0.1], h: [0.85, 0.65, 1.15] },
    ]);
  }
  function legendCmp() {
    W.legend([{ k: "g.sk", n: "Араг ясны ширхэг, цөм", c: MMAT.fib.c2, ks: ["fib", "nu"] }, { k: "g.ca", n: "Кардиомиоцит, төв цөм", c: "#a3364f", ks: ["cm", "cm2", "cnu", "cnu2"] },
      { k: "g.id", n: "Интеркаляр диск", c: "#3b2850", ks: ["id", "id2", "id3"] }, { k: "g.idd", n: "FA, десмосом, завсрын холбоос", c: "#2f8f7a", ks: ["fa", "ds", "gj"] }, { k: "g.dy", n: "Диад (T гуурс + SR)", c: MMAT.tt.c1, ks: ["dyt", "jsr"] },
      { k: "g.sm", n: "Гөлгөр булчингийн эс, цөм", c: "#e9a9b6", ks: ["smc", "snu"] }, { k: "g.db", n: "Нягт бие, товруу", c: "#4a2236", ks: ["db", "dp"] }, { k: "g.en", n: "Эндомизи (завсрын эд)", c: MMAT.endo.c1, ks: ["endo", "endo3", "endo4"] },
      { k: "g.mf", n: "Миофибрил, актин, митохондри", c: MMAT.thn.c1, ks: ["mf", "thn", "mi"] }], "Бүтэц");
  }

  /* ---- шошго ---- */
  function addLabels() {
    const lvOf = {};
    const mk = (txt, pos, k, lv, q = {}) => { const l = W.lab(txt, pos, Object.assign({ k, px: 12, prio: 4, off: [0, 0, 0] }, q)); l.vf = q.ov ? () => curLv === null || curLv === lv : k && k in LOD ? () => curLv === lv && lodOn[k] !== false : () => curLv === lv; lvOf[txt] = lv; return l; };
    const ttl = { px: 13, prio: 9, near: 0, far: 400, bg: "#0b2340", ov: true };
    for (const [k, top] of [["belly", 0.62], ["fasc", 0.98], ["fib", 1.58], ["mf", 0.98], ["sar", 0.66]]) mk(LV[k].n, [-1.9, LV[k].y + top, 0], null, k, Object.assign({ off: [0, 0.18, 0] }, ttl));
    const q1 = { far: 30 }, F = XE - 0.004, SIDE = [0, 0.3, 1], FACE = [1, 0, 0.6];
    // 1 · булчин
    const Yb = LV.belly.y, ep = (x, a, k) => [x, Yb + Math.sin(a) * rb(x) * EY * k, Math.cos(a) * rb(x) * k], bm = (u, v) => [F, Yb + v * rb(XE) * EY * 0.975, u * rb(XE) * 0.975];
    const near = (P, t) => P.reduce((b, p) => (Math.hypot(p[0] - t[0], p[1] - t[1]) < Math.hypot(b[0] - t[0], b[1] - t[1]) ? p : b), P[0]);
    const cb = BL.cells.map(cent2), c0 = near(cb, [-0.15, 0.1]), rc = BL.raw.find((c) => c.length && Math.hypot(...cent2(c)) < 0.5) || BL.raw[0], sm = [(rc[0][0] + rc[1][0]) / 2, (rc[0][1] + rc[1][1]) / 2];
    mk("Эпимизи", ep(-0.45, 1.0, 0.976), "epi", "belly", Object.assign({ off: [-0.1, 0.42, 0.2], nrm: SIDE }, q1));
    mk("Перимизи (таславч)", bm(...sm), "peri", "belly", Object.assign({ off: [-0.05, 0.62, 0.35], nrm: FACE }, q1));
    mk("Булчингийн багц", bm(...c0), "fas", "belly", Object.assign({ off: [0.0, -0.62, 0.35], nrm: FACE }, q1));
    mk("Шөрмөс", [-1.95, Yb + 0.03, 0.1], "ten", "belly", Object.assign({ off: [-0.05, -0.4, 0.2], nrm: SIDE }, q1));
    mk("Артери, вен, мэдрэл", [0.0, Yb - 0.8, 0.72], "art", "belly", Object.assign({ off: [-0.55, -0.1, 0.1], nrm: SIDE }, q1));
    // 2 · багц
    const Yf = LV.fasc.y, fc = FA.cells.map(cent2), f0 = near(fc, [0.2, 0.12]), fcell = FA.cells[fc.indexOf(f0)], fe = [(fcell[0][0] + fcell[1][0]) / 2, (fcell[0][1] + fcell[1][1]) / 2];
    const sh = (x, th, d) => { const r = FA.wr(th) * (1 + d); return [x, Yf + 0.8 * r * Math.sin(th), 0.95 * r * Math.cos(th)]; };
    mk("Перимизи (багцын бүрээс)", sh(1.25, 0.95, 0.05), "peri2", "fasc", Object.assign({ off: [-0.2, 0.45, 0.2], nrm: SIDE }, q1));
    mk("Эндомизи", [F, Yf + fe[1], fe[0]], "endo2", "fasc", Object.assign({ off: [0.4, 0.42, 0.1], nrm: FACE }, q1));
    mk("Булчингийн ширхэгүүд", [-1.05, Yf - 0.05, 0.9], "fib2", "fasc", Object.assign({ off: [-0.1, -0.6, 0.2], nrm: SIDE }, q1));
    mk("Артериол, венул, мэдрэл", sh(-0.9, 1.9, 0.2), "art2", "fasc", Object.assign({ off: [-0.2, 0.4, 0], nrm: [0, 1, 0.5] }, q1));
    // 3 · ширхэг
    const Yi = LV.fib.y;
    if (FB) {
      const ps = FB.ps, sp = (x, d) => [x, Yi + ps.p[1] + ps.n[1] * d, ps.p[0] + ps.n[0] * d], cr = FB.raw[0], em = [(cr[0][0] + cr[1][0]) / 2, (cr[0][1] + cr[1][1]) / 2], cc = cent2(FB.cells[0]);
      mk("Эндомизи", [F, Yi + em[1], em[0]], "endo", "fib", Object.assign({ off: [0.4, 0.75, 0.1], nrm: FACE }, q1));
      mk("Сарколемм, суурь ялтас", sp(0.35, 0.016), "sl", "fib", Object.assign({ off: [0.05, -0.55, 0.3], nrm: SIDE }, q1));
      mk("Булчингийн ширхэг (хөндлөн судал)", sp(-1.55, 0.002), "fib", "fib", Object.assign({ off: [-0.1, -0.6, 0.3], nrm: SIDE }, q1));
      mk("Миофибрилүүд (огтлолд)", [F, Yi + cc[1], cc[0]], "fib", "fib", Object.assign({ off: [0.45, -0.3, 0.2], far: 10, nrm: FACE }, q1));
      mk("Захын цөм", FB.nu0, "nu", "fib", Object.assign({ off: [0.4, -0.45, 0.15], far: 10, nrm: FACE }, q1));
      if (FB.cap0) mk("Хялгасан судас", [F, Yi + FB.cap0[1], FB.cap0[0]], "cap", "fib", Object.assign({ off: [0.45, 0.25, 0.1], far: 10, nrm: FACE }, q1));
      const [xn, yn, zn] = FB.nmj;
      mk("Булчин-мэдрэлийн холбоос", [xn, yn + 0.04, zn], "nmj", "fib", Object.assign({ off: [-0.5, 0.45, 0.2] }, q1));
      mk("Миелинтэй аксон", [0.85, yn + 0.62, zn + 0.6], "my", "fib", Object.assign({ off: [0.35, 0.3, 0] }, q1));
      mk("Сателлит эс", FB.sat, "sat", "fib", Object.assign({ off: [0.15, 0.35, 0.25], far: 9, nrm: SIDE }, q1));
    }
    const Ym = LV.mf.y;
    mk("Миофибрил", [1.7, Ym - 0.62, 0.825], "mf", "mf", Object.assign({ off: [0.3, -0.45, 0.2] }, q1));
    mk("Сарколемм", [-1.4, Ym + 0.9, 1.0], "sl", "mf", Object.assign({ off: [-0.2, 0.42, 0.2] }, q1));
    mk("T гуурс", [-0.68, Ym + 0.755, 1.12], "tt", "mf", Object.assign({ off: [0.25, 0.5, 0.3] }, q1));
    mk("Триад", [-0.68, Ym + 0.205, 1.06], "tc", "mf", Object.assign({ off: [0.45, 0.25, 0.3] }, q1));
    mk("Саркоплазмын тор", [-1.1, Ym - 0.345, 1.0], "sr", "mf", Object.assign({ off: [-0.35, -0.55, 0.3] }, q1));
    mk("Митохондри", [0.1, Ym - 0.345, 0.55], "mi", "mf", Object.assign({ off: [0.3, -0.75, 0.6] }, q1));
    mk("A зурвас", [0.9, Ym + 0.68, 0.825], "mf", "mf", Object.assign({ off: [0.05, 0.35, 0.1], far: 7 }, q1));
    const Ys = LV.sar.y; SR.lab = {};
    SR.lab.z = mk("Z диск", [1.25, Ys + 0.6, 0], "z", "sar", Object.assign({ off: [0.2, 0.3, 0] }, q1));
    mk("M зураас", [0, Ys + 0.55, 0], "m", "sar", Object.assign({ off: [0.1, 0.42, 0] }, q1));
    mk("Зузаан утаслаг (миозин)", [0.45, Ys + SR.d * 0.87, SR.d * 0.5], "thk", "sar", Object.assign({ off: [0.35, 0.55, 0.3] }, q1));
    SR.lab.thn = mk("Нимгэн утаслаг (актин)", [-0.95, Ys - 0.39, 0.0], "thn", "sar", Object.assign({ off: [-0.25, -0.15, 0.4] }, q1));
    mk("Миозины толгой", [0.5, Ys + 0.38, 0.1], "hd", "sar", Object.assign({ off: [0.2, 0.35, 0.3] }, q1));
    SR.lab.tit = mk("Титин", [-1.0, Ys + 0.41, 0.0], "tit", "sar", Object.assign({ off: [0.05, 0.42, 0.2] }, q1));
    SR.lab.ib = mk("I зурвас", [-1.25, SR.ys - 0.05, 0.5], "ib", "sar", Object.assign({ off: [0, -0.28, 0.1] }, q1));
    mk("A зурвас", [-0.55, SR.ys - 0.05, 0.5], "ab", "sar", Object.assign({ off: [0, -0.28, 0.1] }, q1));
    SR.lab.hz = mk("H бүс", [0.1, SR.ys - 0.05, 0.5], "hz", "sar", Object.assign({ off: [0.15, -0.28, 0.1] }, q1));
    mk("ЭМ зураг (уртааш огтлол)", [1.6, SR.ys, 0.5], null, "sar", Object.assign({ off: [0.25, -0.3, 0.1], far: 9, px: 11, prio: 2 }, q1));
    const tl = { near: 0, far: 2.2, px: 11, prio: 3 };
    mk("Тропомиозин", [-0.6, Ys + SR.thn[0][1] + 0.03, SR.thn[0][0]], "tm", "sar", Object.assign({ off: [0.0, 0.2, 0.25] }, tl));
    mk("Тропонин", [-0.45, Ys + SR.thn[1][1] + 0.03, SR.thn[1][0]], "tn", "sar", Object.assign({ off: [0.08, -0.22, 0.25] }, tl));
    mk("Небулин", [-0.8, Ys + SR.thn[2][1], SR.thn[2][0]], "neb", "sar", Object.assign({ off: [-0.1, 0.22, 0.25] }, tl));
    SR.lvOf = lvOf;
  }
  function moveLabels() {
    if (!SR.lab) return; const h = SL / 2;
    SR.lab.z.a.position.x = h; SR.lab.ib.a.position.x = -h; SR.lab.tit.a.position.x = -(h + 0.79) / 2;
    SR.lab.hz.a.position.x = 0; SR.lab.hz.on = SL > LEN.LT * 2 + 0.06; SR.lab.thn.a.position.x = -h + 0.35;
  }

  /* ---- харагдац, жагсаалт ---- */
  function setViews() {
    const xv = cut ? xc : 0;
    const list = [
      { k: "all", n: "Ерөнхий (5 шат)", dir: [0.62, 0.18, 1], c: [0, -5.3, 0], h: [2.3, 6.25, 1.4], m: 0.96 },
      { k: "belly", n: "1 · Булчин", dir: [0.5, 0.3, 1], c: [0.05, LV.belly.y - 0.2, 0], h: [2.25, 0.95, 0.85] },
      { k: "bx", n: "Булчингийн хөндлөн огтлол", dir: [1, 0.22, 0.42], c: [XE, LV.belly.y, 0], h: [0.05, 0.48, 0.55] },
      { k: "fasc", n: "2 · Багц", dir: [0.55, 0.32, 1], c: [0, LV.fasc.y, 0], h: [2.2, 1.0, 1.0] },
      { k: "fib", n: "3 · Ширхэг", dir: [0.55, 0.3, 1], c: [0.05, LV.fib.y + 0.1, 0], h: [2.2, 1.6, 1.55] },
      { k: "ix", n: "Ширхгийн хөндлөн огтлол (гистологи)", dir: [1, 0.18, 0.3], c: [XE, LV.fib.y, 0], h: [0.05, 1.5, 1.5] },
      { k: "nmj", n: "Булчин-мэдрэлийн холбоос", dir: [0.45, 0.85, 1], c: FB ? [FB.nmj[0] + 0.1, FB.nmj[1] + 0.1, FB.nmj[2]] : [1, LV.fib.y + 1.3, 0], h: [0.45, 0.25, 0.4] },
      { k: "mf", n: "4 · Миофибрил", dir: [0.55, 0.35, 1], c: [0, LV.mf.y, 0], h: [2.2, 1.0, 1.3] },
      { k: "triad", n: "Триад (ойроос)", dir: [0.55, 0.3, 1], c: [-0.75, LV.mf.y + 0.2, 0.75], h: [0.55, 0.45, 0.4] },
      { k: "sar", n: "5 · Саркомер", dir: [0.3, 0.28, 1], c: [0, LV.sar.y - 0.2, 0], h: [2.1, 0.85, 0.6] },
      { k: "heads", n: "Миозины толгой (ойроос)", dir: [0.35, 0.3, 1], c: [-0.55, LV.sar.y, 0.15], h: [0.35, 0.3, 0.3] },
      { k: "thin", n: "Нимгэн утаслаг (ойроос)", dir: [0.3, 0.5, 1], c: [-0.8, LV.sar.y + 0.05, 0.1], h: [0.28, 0.25, 0.25] },
      { k: "xs", n: "Хөндлөн огтлол (саркомер)", dir: [1, 0.1, 0.06], c: [xv, LV.sar.y, 0], h: [0.01, 0.62, 0.62] },
    ];
    W.views(list);
  }
  const GRP = { sh: ["epi", "peri", "peri2", "endo", "endo2"], fb: ["fas", "fib", "fib2"], ves: ["art", "vn", "nv", "art2", "vn2", "nv2", "cap", "rbc"], nm: ["ax", "my", "nmj"], tsr: ["tt", "tc", "sr", "sri"], thk: ["thk", "hd"], thn: ["thn", "tm", "tn", "neb"], zm: ["z", "zs", "m", "ms"], em: ["ib", "ab", "hz"] };
  function setLegend() {
    W.legend([{ k: "g.sh", n: "Бүрээс (эпи-, пери-, эндомизи)", c: MMAT.peri.c1, ks: GRP.sh }, { k: "g.fb", n: "Багц, ширхэг", c: MMAT.fas.c1, ks: GRP.fb }, { k: "ten", n: "Шөрмөс", c: MMAT.ten.c1 },
      { k: "g.ves", n: "Судас, мэдрэл", c: MMAT.art.c1, ks: GRP.ves }, { k: "g.sl", n: "Сарколемм", c: MMAT.sl.c1, ks: ["sl", "sl2"] }, { k: "g.nu", n: "Цөм, сателлит эс", c: MMAT.nu.c1, ks: ["nu", "sat"] },
      { k: "g.nm", n: "Мэдрэл-булчингийн холбоос", c: MMAT.nmj.c1, ks: GRP.nm }, { k: "mf", n: "Миофибрил", c: MMAT.fib.c2 }, { k: "g.tsr", n: "T гуурс, саркоплазмын тор", c: MMAT.tc.c1, ks: GRP.tsr },
      { k: "mi", n: "Митохондри", c: MMAT.mi.c3 }, { k: "g.thk", n: "Зузаан утаслаг, толгой", c: MMAT.thk.c1, ks: GRP.thk }, { k: "g.thn", n: "Нимгэн утаслаг (+ уураг)", c: MMAT.thn.c1, ks: GRP.thn },
      { k: "g.tit", n: "Титин", c: MMAT.tit.c1, ks: ["tit", "tit2"] }, { k: "g.zm", n: "Z диск, M зураас", c: MMAT.z.c1, ks: GRP.zm }, { k: "g.em", n: "ЭМ зураг (I, A, H)", c: MMAT.ab.c1, ks: GRP.em }], "Бүтэц");
  }

  /* ---- зүсэлт, саркомерын урт, анимаци ---- */
  const MOV = () => [sS.z, sS.thn, sS.thk, sS.ab, sS.ib, sS.hz, sS.zs, sS.ms, mfS.tt, mfS.tc, mfS.sr, mfS.sri, mfS.mi];
  let lastCut = 0, pendCut = false;
  function setSL(v, fromUser) {
    SL = clamp(fin(v, 2.5), 1.8, 3.8); syncBands(); layoutSar(animOn); layoutMf(); moveLabels(); setChart();
    pendCut = true;
    if (fromUser) { seen.sl.add(Math.round(SL * 10)); const a = [...seen.sl]; if (a.length >= 3 && Math.max(...a) - Math.min(...a) >= 6) X.step(2); }
  }
  function where(x) { // саркомерын хөндлөн зүсэлт аль бүсэд (M-ээс x мкм)
    const h = SL / 2, ax = Math.abs(x), tip = h - LEN.LT;
    if (Math.abs(ax - h) < LEN.ZW / 2) return ["z", "Z диск: α-актинины тор"];
    if (ax > h) return ["nb", "хөрш саркомер"];
    if (ax > LEN.LM / 2) return ["i", "I зурвас: зөвхөн нимгэн утаслаг"];
    if (ax < 0.03) return ["m", "M зураас: зузаан утаслаг + миомезин"];
    if (ax < tip) return ["h", "H бүс: зөвхөн зузаан утаслаг"];
    return ["a", "A зурвас (давхцал): зузаан бүрийг 6 нимгэн тойрно"];
  }
  function setCut() {
    cut = !!P.cut; xc = clamp(fin(P.xc, 0.5), -2, 2); half = !!P.half;
    const slab = cut && !!P.slab; // ЭМ-ийн нимгэн зүсмэл: хоёр дахь хавтгай xc − 80 нм-т
    W.plane(0, [-1, 0, 0], xc, cut); W.plane(1, [0, 0, -1], 0, half); W.plane(4, [1, 0, 0], -(xc - 0.08), slab);
    W.clipBox.max.x = cut ? xc : XE; W.clipBox.min.x = slab ? xc - 0.08 : -XE; W.clipBox.max.z = half ? 0 : 40;
    if (cut) { seen.cut.add(where(xc)[0]); if (["i", "a", "h"].every((k) => seen.cut.has(k))) X.step(3); }
  }
  function setChart() {
    const f = Math.round(ltF(SL) * 100);
    X.plotSet(1, [[+SL.toFixed(2), f]]); X.chartCfg({ lines: [{ x: +SL.toFixed(2), n: nf(SL, 2) + " мкм", c: "#e11d48" }] });
  }
  function setAnim(on) {
    animOn = !!on; if (V.playing !== animOn) V.playing = animOn;
    if (animOn) { X.step(4); if (!RM) tA = 0; }
    else { setSL(SL); X.setParam("sl", +SL.toFixed(2)); }
    X.act("anim", { n: animOn ? "Агшилтыг зогсоох" : "Агшилт (анимаци)", on: animOn });
  }

  /* ---- барих ---- */
  function build(v) {
    const t0 = performance.now(), cmp = v === "cmp";
    W.clear(); BANDS.length = 0; for (const k of Object.keys(sS)) delete sS[k]; for (const k of Object.keys(mfS)) delete mfS[k]; SR.lab = null; FB = null; C.ovr = {};
    W.zones = cmp ? ZC : ZH; curLv = null;
    if (cmp) { buildCmp(); W.plane(2, [1, 0, 0], XE); W.plane(3, [-1, 0, 0], XE); if (!P.half) { P.half = true; X.setParam("half", true); } setCut(); syncBands(); W.recut(true); labelsCmp(); viewsCmp(); legendCmp(); C.applyVis(); W.buildMs = performance.now() - t0; built = true; kind = "cmp"; W.reveal(); return; }
    buildBelly(); buildFasc(); buildFib(); buildMf(); buildSar();
    C.alias("peri2", "peri"); C.alias("endo2", "endo"); C.alias("fib2", "fib"); C.alias("art2", "art"); C.alias("vn2", "vn"); C.alias("nv2", "nv");
    for (const S of W.list) { const k = S.alias || S.key; if (S.grp === "fas" && !S.lv) { S.lv = "fasc"; S.qv = "fasc"; } if (!S.lv) S.lv = (W.S.get(k) || S).lv; if (!S.qv) S.qv = (W.S.get(k) || S).qv; }
    // дотоод бүтэц (шалгалт, сонголтод): дээрх бүрхүүлийг тунгалаг
    const qx = { fas: ["epi", "peri"], art: ["peri", "epi"], vn: ["peri", "epi"], nv: ["peri", "epi"], cap: ["endo"], tc: [], sr: [], tt: ["sl"] };
    for (const [k, v] of Object.entries(qx)) { const S = W.S.get(k); if (S) S.qx = v; }
    W.plane(2, [1, 0, 0], XE); W.plane(3, [-1, 0, 0], XE);
    setCut(); syncBands(); layoutSar(false); layoutMf(); W.recut(true);
    addLabels(); moveLabels(); setViews(); setLegend(); C.applyVis();
    W.buildMs = performance.now() - t0; built = true; kind = "hier";
    W.reveal();
  }
  const POOL = () => C.pool(MINFO);
  W.step = (what, v) => {
    if (what === "pick") { X.step(0); if (kind === "cmp") X.step(6); C.picked.add(v); if (["epi", "peri", "endo"].includes(v)) { seen.sheath.add(v); if (seen.sheath.size >= 3) X.step(1); } if (C.picked.has("nmj") && (C.picked.has("tt") || C.picked.has("tc"))) X.step(5); }
    else if (what === "quiz" && v >= 70) X.step(7);
  };
  C.onPrep = (S) => { if (S.lv) curLv = S.lv; };
  function startQuiz() { if (animOn) setAnim(false); C.ovr = {}; C.xr = false; if (P.xray) X.setParam("xray", false); C.applyVis(); W.quiz.start(POOL()); }

  /* ---- кадр ---- */
  // нарийн бүтцийн LOD: тухайн шатны хайрцгаас камер хүртэлх зайд 1 px хэдэн нэгж вэ — босгоос том бол нууна (ерөнхий харагдацад гурвалжин хэмнэнэ)
  const LOD = { hd: 0.016, tit: 0.016, tit2: 0.016, tm: 0.0042, tn: 0.0042, neb: 0.0042, mi: 0.03, rbc: 0.04 }, lodOn = {}, _c = new T.Vector3(), _b = new T.Vector3();
  function lod() {
    const cv = V.renderer && V.renderer.domElement, H = (cv && cv.clientHeight) || 600, tf = (2 * Math.tan(((V.camera.fov || 35) * Math.PI) / 360)) / H; V.camera.getWorldPosition(_c);
    for (const k in LOD) { const S = W.S.get(k); if (!S || !LV[S.lv]) continue; const Yl = LV[S.lv].y; _b.set(clamp(_c.x, -XE, XE), clamp(_c.y, Yl - 1, Yl + 1), clamp(_c.z, -1, 1));
      const on = Math.max(0.2, _c.distanceTo(_b)) * tf < LOD[k]; lodOn[k] = on; const v = on && S.state !== 2; if (S.mesh.visible !== v) S.mesh.visible = v; if (S.cap) { const cv2 = v && !!S.hasCap && S.state === 0 && !S.fading; if (S.cap.visible !== cv2) S.cap.visible = cv2; } }
  }
  let acc = 0, tSet = 0, scaleOn = true;
  function tick(dt) {
    dt = Math.min(fin(dt, 0), 0.1); W.tick(dt); lod();
    const z = W.zoneAt(), dd = V.cc ? V.cc.distance : 10, nk = W.nearK(); // шатны босго — kit-ийн нэг дүрэм (утсанд × 2)
    curLv = C.qOn && W.sel ? (W.S.get(W.sel) || {}).lv || null : z && dd < 11 * nk ? z.k : null;
    const sc = !!z && dd < 12 * nk; if (sc !== scaleOn && W.UI.scale) { scaleOn = sc; W.UI.scale.style.visibility = sc ? "" : "hidden"; }
    if (animOn) {
      tA += RM ? 0 : dt; const v = 2.45 + 0.42 * Math.cos((tA * TAU) / 5);
      SL = v; syncBands(); layoutSar(true); layoutMf(); moveLabels(); pendCut = true;
      acc += dt; if (acc > 0.12) { acc = 0; setChart(); }
      tSet += dt; if (tSet > 0.3) { tSet = 0; X.setParam("sl", +SL.toFixed(2)); }
    }
    if (pendCut && W.t - lastCut > 0.12) { pendCut = false; lastCut = W.t; C.recutSome(MOV()); }
  }

  const PART_OPTS = [["", "— бүтэц сонгох —"]].concat(Object.keys(MINFO).map((k) => [k, MINFO[k][0]]));
  const CMPK = new Set(["cm", "cnu", "id", "fa", "ds", "gj", "dyt", "jsr", "smc", "snu", "db", "dp"]);
  return {
    title: "Араг ясны булчин: булчингаас саркомер хүртэл, утаслагийн гулсалт (3D)",
    goal: "Араг ясны булчингийн бүтцийн <b>5 шатыг</b> (булчин → багц → ширхэг → миофибрил → саркомер) бодит масштабаар нэг загварт судалж, <b>эпи-, пери-, эндомизи</b>, <b>триад</b>, <b>булчин-мэдрэлийн холбоос</b>-ыг олох; саркомерын уртыг өөрчилж <b>утаслаг гулсах онолыг</b> (A зурвас тогтмол, I ба H богиносно) ба <b>урт–хүчдэлийн хамаарлыг</b> тайлбарлах; хөндлөн огтлолын утаслагийн торыг танин, «Шалгах» горимоор бататгах.",
    kit: ["5 томруулгын шат: булчин (см) → багц (мм) → ширхэг (10–100 мкм) → миофибрил (мкм) → саркомер (нм)", "Шат бүрийн бодит масштабын шугам", "Саркомерын урт 1.8–3.8 мкм, агшилтын анимаци (миозины толгойн цохилт)", "Урт–хүчдэлийн муруй (Гордон, Хаксли, Жулиан, 1966)", "Хөндлөн ба уртааш зүсэлт, рентген горим", "«Шалгах» горим: 10 асуулт"],
    theory: "<p><b>Шатлал.</b> Булчин (эпимизи) → багц (перимизи) → булчингийн ширхэг = олон цөмт эс (эндомизи, суурь ялтас) → миофибрил → саркомер (Z-ээс Z хүртэл, тайван үед ≈ 2.2–2.5 мкм). Холбогч эдийн бүрээсүүд шөрмөстэй үргэлжилж агшилтын хүчийг ясанд дамжуулна.</p>" +
      "<p><b>Загварын масштаб.</b> Шат бүр өөрийн бодит масштабтай (масштабын шугам шатаа дагана). Саркомерын шатанд утаслаг хоорондын зайг хөндлөн чиглэлд 8 дахин томруулсан, уртааш чиглэл бодит; T гуурс, тор зэрэг нарийн бүтцийг харагдахуйц зузаан зурсан.</p>" +
      "<p><b>Саркомерын зурвас.</b> A зурвас = зузаан утаслагийн урт (1.6 мкм, тогтмол); I зурвас — зөвхөн нимгэн; H бүс — зөвхөн зузаан; M зураас — H-ийн төв; Z диск — саркомерын хил. Хөндлөн огтлолд: I-д нимгэн утаслаг л, A-ийн давхцалд зузаан бүрийг 6 нимгэн (зургаан өнцөгт тор), H-д зузаан л.</p>" +
      "<p><b>Утаслаг гулсах онол</b> (Х. Хаксли ба Хансон; А. Хаксли ба Нидергерке, 1954): агшихад утаслаг богиносохгүй — нимгэн утаслаг M руу гулсаж <b>I ба H богиносно, A тогтмол</b>, Z дискүүд ойртоно.</p>" +
      "<p><b>Хөндлөн гүүрийн мөчлөг:</b> АТФ холбогдоход толгой актинаас салж → АТФ-ийн гидролиз, толгой «бэлтгэлийн» байрлал → Ca²⁺-ээр нээгдсэн актинд холбогдоно → Pᵢ ялгарч хөшүүрэг эргэнэ («цохилт», ≈ 10 нм) → АДФ ялгарна (холбоотой — «rigor» төлөв).</p>" +
      "<p><b>Цахилгаан–механик холбоо:</b> мэдрэл-булчингийн холбоос (ацетилхолин, никотины рецептор) → сарколеммын үйлдлийн потенциал → T гуурс (DHPR) → төгсгөлийн цистерний RyR1 → Ca²⁺ → тропонин C → тропомиозин шилжинэ → хөндлөн гүүр. Сулрал: SERCA Ca²⁺-ийг буцаан шахна. <b>Триад</b> = T гуурс + 2 төгсгөлийн цистерн (A–I хил дээр).</p>" +
      "<p><b>Урт–хүчдэлийн муруй</b> (идэвхтэй хүчдэл ~ толгой–актины давхцал): 2.05–2.25 мкм-д оргил; 3.65 мкм-ээс урт бол давхцалгүй (0); 2.05-аас богинод нимгэн утаслагууд хоорондоо давхцаж, 1.67-оос доош зузаан утаслаг Z-д тулна. Утга нь мэлхийн булчингийнх; хүний нимгэн утаслаг урт тул оргил ≈ 2.6–2.8 мкм.</p>" +
      "<p><b>Харьцуулалт:</b> зүрхний булчин — салаалсан, 1–2 төв цөмтэй эс, интеркаляр диск (fascia adherens, десмосом, завсрын холбоос), Z дээр <b>диад</b>; гөлгөр булчин — ээрүүл хэлбэрийн нэг төв цөмт эс, судалгүй, нягт бие (α-актинин) ба кальмодулин–MLCK зохицуулалт.</p>",
    steps: ["Бүтэц дээр дарж (товшиж) монгол ба латин нэр, үүрэг, бодит хэмжээг унших",
      "Гурван холбогч эдийн бүрээсийг (эпимизи, перимизи, эндомизи) олж сонгох",
      "«Саркомерын урт»-ыг дор хаяж 3 утгад (≥ 0.6 мкм зөрүүтэй) тавьж A зурвас тогтмол, I ба H богиносохыг ажиглах",
      "«Хөндлөн зүсэлт»-ийг I зурвас, A зурвас (давхцал), H бүсэд байрлуулж утаслагийн торыг харьцуулах",
      "Агшилтын анимацийг ажиглаж, урт–хүчдэлийн муруйн оргил мужийг тайлбарлах",
      "Триадын (T гуурс эсвэл төгсгөлийн цистерн) ба булчин-мэдрэлийн холбоосыг олох",
      "«Загвар» → харьцуулалтаар зүрхний ба гөлгөр булчинтай харьцуулах",
      "«Шалгах» горимд 70 %-иас дээш оноо авах"],
    params: [
      { k: "v", n: "Загвар", opts: [["hier", "Араг ясны булчин: 5 шат"], ["cmp", "Харьцуулалт: араг ясны, зүрхний, гөлгөр"]], v: "hier" },
      { k: "lv", n: "Шат руу очих", opts: [["all", "Ерөнхий (5 шат)"], ["belly", "1 · Булчин"], ["fasc", "2 · Багц"], ["fib", "3 · Ширхэг"], ["mf", "4 · Миофибрил"], ["sar", "5 · Саркомер"]], v: "all" },
      { k: "sl", n: "Саркомерын урт", u: "мкм", min: 1.8, max: 3.8, step: 0.01, v: 2.5 },
      { k: "cut", n: "Хөндлөн зүсэлт", bool: true, v: false },
      { k: "xc", n: "Хөндлөн зүсэлтийн байрлал (саркомерт: M-ээс)", u: "мкм", min: -2, max: 2, step: 0.01, v: 0.5 },
      { k: "slab", n: "Нимгэн зүсмэл (≈ 80 нм — ЭМ-ийн хөндлөн огтлол шиг)", bool: true, v: false },
      { k: "half", n: "Уртааш зүсэлт (урд хагасыг авах)", bool: true, v: false },
      { k: "xray", n: "Рентген: бүрээсийг тунгалаг болгох", bool: true, v: false },
      { k: "part", n: "Бүтэц сонгох (жагсаалтаас)", opts: PART_OPTS, v: "" },
      { k: "lbl", n: "Шошго", bool: true, v: true },
    ],
    actions: [{ k: "anim", n: "Агшилт (анимаци)", icon: "play", pri: true }, { k: "xs", n: "Хөндлөн огтлол харах", icon: "arrow" }, { k: "quiz", n: "Шалгах", icon: "check" }],
    chart: { x: "Саркомерын урт, мкм", y: "Идэвхтэй хүчдэл, %", type: "line", xr: [1.2, 3.8], yr: [0, 105], series: [{ n: "Урт–хүчдэл (Гордон ба бусад, 1966)", c: "#2563eb" }, { n: "Одоогийн урт", c: "#e11d48" }], lines: [] },
    view: { pos: [6, -3, 14], target: [0, -5, 0] },
    reset() {
      const F = L.histFocus; if (F && F.scene === "muscle" && CMPK.has(F.key) && P.v !== "cmp") { P.v = "cmp"; X.setParam("v", "cmp"); }
      const want = P.v === "cmp" ? "cmp" : "hier"; if (!built || kind !== want) build(want);
      const pts = []; for (let s = 1.2; s <= 3.801; s += 0.01) pts.push([+s.toFixed(2), Math.round(ltF(s) * 1000) / 10]); X.plotSet(0, pts);
      setSL(P.sl); V.labels && V.labels(P.lbl !== false); W.fly(kind === "cmp" ? "cmp" : P.lv && P.lv !== "all" ? P.lv : "all", 0); takeFocus(W, "muscle");
    },
    onParam(k, v) {
      if (k === "sl") setSL(v, true);
      else if (k === "lv") { W.fly(kind === "cmp" ? (v === "fib" || v === "belly" || v === "fasc" ? "sk" : v === "mf" || v === "sar" ? "dyv" : "cmp") : v || "all", 1.4); }
      else if (k === "cut" || k === "xc" || k === "half" || k === "slab") { setCut(); if (k === "xc" && !P.cut) { X.setParam("cut", true); P.cut = true; setCut(); } }
      else if (k === "xray") { C.xr = !!v; for (const k2 of GRP.sh.concat(["sl", "sl2", "sr", "sri"])) delete C.ovr[k2]; C.applyVis(); }
      else if (k === "lbl") V.labels && V.labels(!!v);
      else if (k === "part") C.part(v);
      else if (k === "v") { if (animOn) setAnim(false); if (W.quiz.on) W.quiz.stop(); build(v === "cmp" ? "cmp" : "hier"); W.fly(kind === "cmp" ? "cmp" : "all", 0.9); if (kind === "cmp") X.step(6); }
    },
    onAction(k) {
      if (k === "anim") { setAnim(!animOn); if (animOn && kind === "hier") W.fly("sar", 1.2); }
      else if (k === "xs") { if (!P.cut) { X.setParam("cut", true); P.cut = true; } if (kind === "cmp") { setCut(); viewsCmp(); W.fly("xsc", 1.4); return; } if (!P.slab) { X.setParam("slab", true); P.slab = true; } setCut(); setViews(); W.fly("xs", 1.4); }
      else if (k === "quiz") { if (W.quiz.on) W.quiz.stop(); else startQuiz(); }
    },
    tick,
    read() {
      const d = V.cc ? V.cc.distance : 10, cam = V.camera, z0 = W.zoneAt(), z = z0 && d < 12 * W.nearK() ? z0 : null, fw = 2 * d * Math.tan(((cam.fov || 35) * Math.PI) / 360) * (cam.aspect || 1) * (z ? z.um : LV.belly.um);
      const Ib = Math.max(0, SL - LEN.LM), Hz = clamp(SL - 2 * LEN.LT, 0, LEN.LM), ovl = Math.max(0, Math.min(LEN.LM / 2, SL / 2) - Math.max(LEN.BZ / 2, SL / 2 - LEN.LT));
      return [["Саркомерын урт", nf(SL, 2), "мкм"], ["A зурвас (тогтмол)", nf(LEN.LM, 2), "мкм"], ["I зурвас", nf(Ib, 2), "мкм"], ["H бүс", nf(Hz, 2), "мкм"],
        ["Толгой–актины давхцал (хагаст)", nf(ovl, 2), "мкм"], ["Идэвхтэй хүчдэл", Math.round(ltF(SL) * 100) + " %"], ["Хөндлөн зүсэлт", P.cut ? where(xc)[1] : "унтраалттай"],
        ["Сонгосон бүтэц", W.sel && MINFO[W.sel] ? MINFO[W.sel][0] : "—"], ["Харах талбайн өргөн", z ? fmtLen(fw) : "—"]];
    },
    busy: () => animOn,
    snap: () => C.snap({ a: animOn ? 1 : 0 }),
    load(s) { C.load(s, POOL()); },
    dispose() { animOn = false; W.dispose(); },
  };
  function smallStage() { const c = V.renderer && V.renderer.domElement; return !!c && c.clientWidth > 0 && (c.clientWidth < 560 || c.clientHeight < 420); }
}

/* ======================= 2. ЯС, МӨГӨӨРС, ҮЕ (hist.bone) ======================= */
const BINFO = {
  // ясны эд — 1 · урт яс
  cb: ["Нягт (кортикал) яс", "substantia compacta", "Диафизийн зузаан хана ба эпифизийн нимгэн бүрхүүл: остеонуудаас тогтсон, сүвшил ≈ 5–10 %. Араг ясны жингийн ≈ 80 %-ийг эзэлж нугалах, мушгих ачааллыг даана.", ["Диафизид 2–5 мм", "Нягт ≈ 1.9 г/см³"]],
  sp: ["Хөвсгөр (сүвэрхэг) яс", "substantia spongiosa", "Эпифиз, метафизийн доторх трабекулын гурван хэмжээст тор: трабекулууд ачааллын чигийн дагуу байрлана (Вольфын хууль); завсарт нь улаан чөмөг. Гадаргуу их тул ремоделинг, кальцийн солилцоо идэвхтэй.", ["Сүвшил 50–90 %", "Трабекул ≈ 0.1–0.3 мм"]],
  gp: ["Өсөлтийн (эпифизийн) ялтас", "lamina epiphysialis", "Эпифиз ба метафизийн хоорондох гиалин мөгөөрсний ялтас: хондроцит үржиж, томорч, шохойжоод ясаар солигдон (мөгөөрсөн доторх ясжилт) ясыг уртасгана. Өсөлт дуусахад ясжиж эпифизийн шугам үлдэнэ.", ["Зузаан ≈ 1–2 мм", "Хаагдах нас ≈ 14–21"]],
  mc: ["Чөмөгний хөндий ба чөмөг", "cavitas medullaris, medulla ossium", "Диафизийн төвийн хөндий: хүүхдэд цус төлжүүлэх улаан чөмөг, насанд хүрэхэд ихэнхдээ өөхлөг шар чөмөг (medulla ossium flava). Тэжээлийн артерийн салаа энд тархана.", ["Диаметр ≈ диафизийн ½"]],
  ac: ["Үений мөгөөрс", "cartilago articularis", "Үений гадаргууг бүрхсэн гиалин мөгөөрс: перихондригүй, судасгүй, мэдрэлгүй — шим тэжээлээ синовын шингэнээс шингэлтээр авна. Үрэлтийг маш бага (μ ≈ 0.001–0.01) болгож, ачааллыг тараана.", ["Зузаан 1–4 мм (хурууны үенд ≈ 0.5–1 мм)"]],
  po: ["Ясны хальс", "periosteum", "Үений гадаргуугаас бусад ясны гадна бүрхүүл: гадна фиброз давхарга (нягт холбогч эд, судас, мэдрэл) ба дотор остеоген давхарга (остеопрогенитор эс, остеобласт). Ясыг гаднаас нь зузаатгаж, хугарлыг эдгээнэ; мэдрэл ихтэй тул өвдөлтөд мэдрэг.", ["Зузаан ≈ 0.05–0.2 мм"]],
  en: ["Эндост", "endosteum", "Чөмөгний хөндий, трабекул, Хаверсын ба Фолькманы сувгийн гадаргууг бүрхсэн 1–2 эсийн давхарга: остеопрогенитор эс, хучаас эс, остеобласт, остеокласт. Ремоделинг энэ гадаргуу дээр эхэлнэ.", ["1–2 эсийн зузаан"]],
  na: ["Тэжээлийн артери", "arteria nutricia", "Диафизийн тэжээлийн нүхээр (foramen nutricium) ташуу орж чөмөгт хоёр тийш салаалан, нягт ясны дотор ⅔-ыг Хаверсын сувгаар хангана; гадна ⅓-ыг ясны хальсны судас хангана.", ["⌀ ≈ 1 мм"]],
  // 2 · нягт ба хөвсгөр яс
  pf: ["Ясны хальсны фиброз давхарга", "stratum fibrosum periostei", "Гадна нягт холбогч эд: I хэвийн коллаген, фибробласт, ясны хальсны судас, мэдрэлийн төгсгөл. Булчин, шөрмөс энд бэхлэгдэнэ.", ["≈ 50–100 мкм"]],
  pc: ["Остеоген (камбиаль) давхарга", "stratum osteogenicum (cambium)", "Ясанд наалдсан дотор эсийн давхарга: остеопрогенитор (үүдэл) эс ба остеобласт. Хүүхдэд зузаан, идэвхтэй — ясыг гаднаас давхарлан зузаатгана (аппозицын өсөлт).", ["≈ 10–50 мкм"]],
  shf: ["Шарпейн ширхэг", "fibrae perforantes (Sharpey)", "Ясны хальсны коллагены багцууд гадна тойргийн ялтас руу шигдэн орж ясны хальс, шөрмөсийг ясанд бэхэлнэ (шөрмөсний бэхэлгээнд ялангуяа олон).", ["⌀ ≈ 5–30 мкм"]],
  lce: ["Гадна тойргийн ялтас", "lamellae circumferentiales externae", "Ясны хальсны дор диафизийг бүхэлд нь тойрсон зэрэгцээ ялтаснууд — ясны хальсны остеобласт давхарлан үүсгэнэ. Фолькманы суваг, Шарпейн ширхэг нэвтэрнэ.", ["≈ 5–20 ялтас"]],
  ost: ["Остеон (Хаверсын систем)", "osteonum (systema Haversianum)", "Нягт ясны бүтэц-үйл ажиллагааны нэгж: Хаверсын сувгийг тойрсон 4–20 төвлөрсөн ялтас, лакун дахь остеоцитууд, тэдгээрийг холбосон каналикул. Ясны урт тэнхлэгийн дагуу явна; гадна хил нь цементийн шугам.", ["⌀ ≈ 150–350 мкм", "Урт — хэдэн мм"]],
  hv: ["Хаверсын сувгийн судас", "vasa canalis centralis", "Хаверсын сувагт 1–2 хялгасан судас эсвэл постхялгасан венул, сул холбогч эд, мэдрэлийн ширхэг байна; Фолькманы сувгаар ясны хальс, чөмөгний судастай холбогдоно.", ["Суваг ⌀ ≈ 20–100 мкм"]],
  vk: ["Фолькманы (нэвт) суваг", "canalis perforans (Volkmann)", "Хаверсын сувгуудыг хооронд нь, мөн ясны хальс, чөмөгний хөндийтэй хөндлөн буюу ташуу холбосон суваг. Хаверсын сувгаас ялгаатай нь эргэн тойрондоо төвлөрсөн ялтасгүй.", ["⌀ ≈ 20–100 мкм"]],
  il: ["Завсрын ялтас", "lamellae interstitiales", "Остеонуудын хоорондох ялтасны хэсгүүд — ремоделингоор хэсэгчлэн шимэгдсэн хуучин остеоны үлдэгдэл. Цементийн шугамаар зааглагдана.", []],
  lci: ["Дотор тойргийн ялтас", "lamellae circumferentiales internae", "Чөмөгний хөндийн талаар диафизийг тойрсон ялтас — эндостын остеобласт үүсгэнэ; гадна тойргийнхоос нимгэн, тасархай.", []],
  tb: ["Трабекул", "trabecula ossea", "Хөвсгөр ясны нимгэн хавтан, саваа: остеонгүй (зузаан нь < 200 мкм тул чөмөгнөөс шингэлтээр тэжээгдэнэ), ялтаснууд гадаргуутай зэрэгцээ «багц» хэлбэртэй; гадаргуу нь эндостоор бүрхэгдэнэ.", ["Зузаан ≈ 50–200 мкм"]],
  rm: ["Улаан (цус төлжүүлэх) чөмөг", "medulla ossium rubra", "Трабекулын завсар дахь торлог эдийн тулгуур, синусоид хялгасан судас, цус төлжүүлэх эсүүд (эритро-, миело-, мегакариоцит) ба өөх эс. Насанд хүрэгчдэд хавтгай яс, нугалам, урт ясны эпифизэд үлдэнэ.", ["Өдөрт ≈ 2 × 10¹¹ эритроцит"]],
  pa: ["Ясны хальсны судас", "vasa periostea", "Ясны хальсны фиброз давхаргаар явж Фолькманы сувгаар нягт ясны гадна ⅓-ыг хангана; булчингийн судастай анастомоз үүсгэнэ.", []],
  // 3 · остеон
  lam: ["Остеоны ялтас", "lamellae osteoni", "Нэг ялтсанд коллагены ширхэг зэрэгцээ, хөрш ялтсанд мушгианы чиглэл нь ээлжлэн өөрчлөгдөнө («фанер» бүтэц) — бүх чиглэлд бат бөх. Огтлолд: лакун (остеоцит) ялтас хооронд, каналикулууд цацраг маягаар ялтсыг нэвтэлнэ.", ["Ялтас ≈ 3–7 мкм", "Лакун ≈ 5 × 10 × 20 мкм"]],
  cem: ["Цементийн (эргэлтийн) шугам", "linea cementalis", "Остеоны гадна хил: шимэгдэл зогсож яс үүсэлт эхэлсэн гадаргуу — коллаген бага, эрдэс ихтэй нимгэн давхарга. Каналикулууд ихэвчлэн нэвтрэхгүй; ан цав тархахыг саатуулна.", ["Зузаан ≈ 1–2 мкм"]],
  hcl: ["Хаверсын суваг", "canalis centralis (Havers)", "Остеоны төв суваг: ханыг нь эндостын хучаас эс, остеопрогенитор эс бүрхэнэ; дотор нь судас, мэдрэл, сул холбогч эд. Насанд хүрэхэд шинэ остеон «зүсэгч конус»-оор үүснэ.", ["⌀ ≈ 20–100 мкм"]],
  hct: ["Сул холбогч эд (сувгийн)", "textus connectivus laxus canalis", "Хаверсын сувгийн судас, мэдрэлийн завсрыг дүүргэсэн сул холбогч эд — остеопрогенитор эс, макрофаг агуулна.", []],
  hca: ["Хялгасан судас", "vas capillare canalis centralis", "Хаверсын сувгийн нимгэн хананы судас: остеоцитуудыг каналикулын шингэнээр дамжин тэжээнэ — судаснаас ≈ 100–200 мкм-ээс хол эс амьдрахгүй (остеоны хэмжээг хязгаарлана).", ["⌀ ≈ 5–15 мкм"]],
  hve: ["Венул", "venula canalis centralis", "Хаверсын сувгийн цусыг Фолькманы сувгаар чөмөг, ясны хальсны вен рүү гаргана.", ["⌀ ≈ 10–30 мкм"]],
  hnv: ["Мэдрэлийн ширхэг", "neurofibrae canalis centralis", "Ихэвчлэн миелингүй автономит (судас агшаах) ба мэдрэхүйн ширхэг: ясны өвдөлт, цусны урсгалын зохицуулга.", []],
  // 4 · эсүүд, ремоделинг
  bm: ["Эрдэсжсэн ясны матрикс", "matrix ossea mineralisata", "Органик хэсэг (≈ 30 %): I хэвийн коллаген (90 %), остеокальцин, остеопонтин, протеогликан; эрдэс (≈ 60 %): гидроксиапатит Ca₁₀(PO₄)₆(OH)₂-ийн ялтас коллагены ширхэг дотор, дагуу. Коллаген — уян, эрдэс — хатуу.", ["Ус ≈ 10 % (нойтон жингээр)"]],
  od: ["Остеоид", "osteoidum", "Остеобластын ялгаруулсан эрдэсжээгүй матрикс (I коллаген, остеокальцин): ≈ 10–15 хоногийн дараа эрдэсжилтийн шугамаар гидроксиапатитаар эрдэсжинэ. D аминдэм дутагдвал зузаарна (рахит, остеомаляци).", ["Зузаан ≈ 5–15 мкм"]],
  ob: ["Остеобласт", "osteoblastus", "Остеопрогенитор (Runx2, Osterix) эсээс үүссэн шоо-баганан, базофил эс: RER, Голжи их, шүлтлэг фосфатаза — остеоид ялгаруулж эрдэсжилтийг удирдана. RANKL / OPG-оор остеокластыг зохицуулна. Төгсгөлд нь остеоцит, хучаас эс болох эсвэл апоптоз.", ["≈ 15–30 мкм"]],
  lc: ["Хучаас (lining) эс", "cellula limitans ossis", "Тайван ясны гадаргууг бүрхсэн хавтгай эс (идэвхгүй остеобласт): ясыг чөмөгнөөс тусгаарлаж, ремоделингийг эхлүүлэх дохиог дамжуулна. Эргэлтийн үеийн эсүүд ч ийм хэлбэртэй.", ["Зузаан ≈ 1–2 мкм"]],
  oc: ["Остеокласт", "osteoclastus", "Моноцит–макрофагийн удмын олон цөмт (5–50) аварга эс (M-CSF, RANKL): шимэгдэлтийн гадаргуу дээр Хаушипийн лакун ухна. Тартрат-тэсвэртэй хүчиллэг фосфатаза; кальцитонин саатуулна, ПТГ остеобластаар дамжуулан идэвхжүүлнэ.", ["≈ 40–100 мкм", "Цөм 5–50"]],
  rb: ["Атираат хүрээ", "limbus plicatus (ruffled border)", "Ясанд харсан мембраны гүн атираа: протоны насос (V-ATPase) H⁺ шахаж шимэгдэлтийн хөндийг pH ≈ 4.5 болгоход гидроксиапатит уусна, катепсин K коллагеныг задална. Задралын бүтээгдэхүүн эсээр нэвт (трансцитоз) гарна.", []],
  sz: ["Битүүмжлэх (тунгалаг) бүс", "zona pellucida (zona obturans)", "Атираат хүрээг тойрсон актины цагираг (подосом): αvβ3 интегринээр ясанд наалдаж шимэгдэлтийн хөндийг тусгаарлана. ЭМ-д органеллгүй «тунгалаг бүс».", []],
  hl: ["Хаушипийн лакун ба цементийн шугам", "lacuna resorptionis (Howship), linea cementalis", "Остеокластын ухсан шимэгдэлтийн хонхор (≈ 30–50 мкм гүн). Эргэлтийн үеэр ёроол нь цементийн шугамаар бүрхэгдэж, дээр нь шинэ яс давхарлагдана — ремоделингийн «ул мөр».", ["Гүн ≈ 30–50 мкм"]],
  ocy: ["Остеоцит", "osteocytus", "Матрикс дотор «баригдсан» остеобласт: ясны эсийн ≈ 90–95 %. Сэжүүрүүд нь каналикулаар хөршүүдтэйгээ завсрын холбоосоор (коннексин-43) холбогдож механик ачааллыг мэдэрнэ; склеростин, RANKL, FGF23 ялгаруулж ремоделинг, фосфатын солилцоог зохицуулна.", ["Бие ≈ 5 × 10 × 20 мкм", "Наслалт — хэдэн арван жил"]],
  lac: ["Лакун", "lacuna ossea", "Остеоцитын эзэлсэн нимгэн зууван хөндий: эсийн бие ба ханын хооронд нарийн завсар (перицеллюляр орон зай) — шингэн урсаж механик дохио дамжина.", ["≈ 5 × 10 × 20 мкм"]],
  can: ["Каналикул ба остеоцитын сэжүүр", "canaliculi ossei, processus osteocyti", "Лакунаас цацраг маягаар гарсан ≈ 0.2–0.5 мкм-ийн сувгууд; доторх сэжүүрүүд хөрш остеоцит, хучаас эс, остеобласттай холбогдоно. Нэг остеоцит ≈ 50 сэжүүртэй — бүх эс сүлжээгээр холбогдсон «мэдрэхүйн тор».", ["⌀ ≈ 0.2–0.5 мкм"]],
  // үе — 1 · синовын үе
  jc: ["Үений хөндий ба синовын шингэн", "cavitas articularis, synovia", "Үений гадаргуу хоорондох нарийн зай: синовын шингэн (≈ 0.5–4 мл том үенд) — плазмын шүүдэс + B синовиоцитын гиалуроны хүчил, лубрицин. Тосолгоо, мөгөөрсийг тэжээх, амортизатор.", ["Зузаан ≈ 0.05–0.5 мм"]],
  sm: ["Синовын бүрхүүл", "membrana synovialis", "Капсулын дотор талыг ба мөгөөрсгүй ясны гадаргууг бүрхэнэ (мөгөөрсийг бүрхэхгүй): интим (1–4 давхар A ба B синовиоцит, суурь мембрангүй) ба интимийн доорх сул холбогч эд (судас, өөх). Атираа, сормос үүсгэнэ.", ["Интим ≈ 20–40 мкм"]],
  fc: ["Фиброз капсул", "membrana fibrosa (capsula articularis)", "Үеийг бүрхсэн нягт жигд бус холбогч эд: ясны хальстай үргэлжилж, холбоосоор зузаарна; механикийн тогтворжилт, проприоцептор (Руффини, Пачини) агуулна.", []],
  // 2 · синовын бүрхүүл
  sya: ["A синовиоцит (макрофаг төст)", "synoviocytus A (macrophagocytoides)", "Цусны моноцитоос гаралтай, CD68+: фагоцитоз хийж үений хөндийн хог, эсийн үлдэгдлийг цэвэрлэнэ; лизосом, вакуоль ихтэй, Голжи томтой. Хэвийн интимд ≈ 10–20 %.", ["≈ 10–20 мкм"]],
  syb: ["B синовиоцит (фибробласт төст)", "synoviocytus B (fibroblastoides)", "Орон нутгийн мезенхимийн гаралтай: RER ихтэй, гиалуроны хүчил, лубрицин (PRG4), коллаген ялгаруулна. Ревматоид артритад хэт үржиж мөгөөрсийг сүйтгэдэг «паннус» үүсгэнэ.", ["≈ 15–25 мкм"]],
  int: ["Синовын интим", "intima synovialis", "1–4 эсийн давхарга, суурь мембрангүй: эсүүдийн хооронд зай байх тул шингэн, уураг судаснаас хөндий рүү чөлөөтэй шүүрнэ.", ["≈ 20–40 мкм (загварт нимгэрүүлсэн)"]],
  sub: ["Интимийн доорх давхарга", "subintima (stratum subsynoviale)", "Сул (ареоляр), өөхлөг эсвэл фиброз холбогч эд: цонхорхой хялгасан судас (шүүдэс), лимфийн судас, мэдрэл, шигүү мөхлөгт эс.", ["≈ 0.1–5 мм (загварт нимгэрүүлсэн)"]],
  fcap: ["Цонхорхой хялгасан судас", "vas capillare fenestratum", "Интимийн яг доор: эндотелийн цонхоор плазм шүүрч синовын шингэн үүснэ.", ["⌀ ≈ 5–10 мкм"]],
  ven: ["Венул", "venula", "Интимийн доорх давхаргын венул: цус, шингэний гарц; үрэвслийн үед лейкоцит эндүүгээр гарна.", ["⌀ ≈ 20–50 мкм (загварт жижигрүүлсэн)"]],
  adi: ["Өөх эс", "adipocytus", "Интимийн доорх өөхлөг эдийн нэг өөхт дусалтай эс: үений хөндийн хэлбэрт зохицон зөөлөвч болно.", ["⌀ ≈ 50–150 мкм (загварт жижигрүүлсэн)"]],
  // 3 · үений мөгөөрс
  lsp: ["Гадаргуугийн гялгар ялтас", "lamina splendens", "Мөгөөрсний гадаргуугийн эсгүй нимгэн давхарга: нягт хэвтээ коллаген, лубрицин — гөлгөр, үрэлт багатай гадаргуу.", ["≈ 4–8 мкм"]],
  sz1: ["Гадаргуугийн (тангенциал) бүс", "zona superficialis", "Мөгөөрсний ≈ 10–20 %: хавтгай хондроцитууд ба коллагены ширхэг гадаргуутай зэрэгцээ — суналт, шүргэх хүчийг даана; лубрицин ялгаруулна.", ["Зузааны 10–20 %"]],
  sz2: ["Завсрын (дунд) бүс", "zona media (transitionalis)", "≈ 40–60 %: бөөрөнхий хондроцит дангаар эсвэл изоген бүлгээр, коллаген ташуу («Бенингхофын нуман хаалга»); протеогликан (аггрекан) хамгийн их — даралтыг шингэнээр тэсвэрлэнэ.", ["Зузааны 40–60 %"]],
  sz3: ["Гүн (цацраг) бүс", "zona profunda (radiata)", "≈ 30 %: хондроцитууд гадаргууд перпендикуляр баганалан эгнэж, коллагены зузаан ширхэг босоо — шохойжсон мөгөөрс рүү бэхлэгдэнэ.", ["Зузааны ≈ 30 %"]],
  tdm: ["Шохойжилтын хил (tidemark)", "linea limitans (tidemark)", "Шохойжоогүй ба шохойжсон мөгөөрсний хоорондох долгионт базофил шугам (≈ 5–10 мкм). Насжилт, остеоартритад давхарлан хоёрдно.", ["≈ 5–10 мкм"]],
  ccz: ["Шохойжсон мөгөөрс", "cartilago calcificata", "Tidemark ба субхондрал ясны хоорондох шохойжсон бүс: цөөн томорсон хондроцит; зөөлөн мөгөөрсийг хатуу ясанд шилжүүлэн бэхэлнэ.", ["≈ 5–10 % (20–250 мкм)"]],
  cml: ["Цементийн шугам", "linea cementalis", "Шохойжсон мөгөөрс ба субхондрал ясны хоорондох нарийн, долгионт хил — хоёр эдийг «шүдлэн» холбоно.", []],
  scb: ["Субхондрал ясны ялтас", "lamina ossea subchondralis", "Шохойжсон мөгөөрсний доорх нягт ясны нимгэн ялтас: мөгөөрсөөс ирэх ачааллыг трабекул руу тараана; остеоартритад зузаарна (склероз).", ["≈ 0.2–3 мм"]],
  tbb: ["Субхондрал трабекул ба чөмөг", "trabeculae subchondrales, medulla", "Эпифизийн хөвсгөр яс: трабекулын завсарт улаан чөмөг; судаснаас шингэлтээр мөгөөрсний гүн давхаргыг хэсэгчлэн тэжээнэ.", []],
  chs: ["Хавтгай хондроцит (гадаргуугийн)", "chondrocytus superficialis", "Жижиг, гадаргуутай зэрэгцээ хавтгай эс; лубрицин ялгаруулна, ачаалалд хамгийн түрүүнд гэмтэнэ.", ["≈ 10 × 3 мкм"]],
  chm: ["Изоген бүлэг", "aggregatio isogenica (chondron)", "Нэг хондроцитын хуваагдлаар үүссэн 2–8 эсийн бүлэг: нэг территориал матриксаар хүрээлэгдэнэ. Эс бүр лакундаа, эргэн тойрон перицеллюляр матрикс (VI хэвийн коллаген).", ["Эс ≈ 10–20 мкм"]],
  chd: ["Баганан хондроцит (гүн бүс)", "chondrocyti columnares", "Гадаргууд перпендикуляр 2–6 эсийн багана — коллагены босоо ширхгийн дагуу эгнэнэ.", ["≈ 15–25 мкм"]],
  chh: ["Томорсон хондроцит", "chondrocytus hypertrophicus", "Шохойжсон бүсийн цөөн томорсон эс: X хэвийн коллаген, шүлтлэг фосфатаза ялгаруулж матриксыг шохойжуулна.", ["≈ 20–30 мкм"]],
  terr: ["Территориал матрикс", "matrix territorialis", "Изоген бүлгийг тойрсон протеогликан (хондроитин сульфат) ихтэй, базофил матрикс — H&E-д эсийн эргэн тойронд илүү бараан «хүрээ». Бүлэг хоорондох матрикс — интертерриториал, цайвар.", []],
  // 4 · өсөлтийн ялтас
  eb: ["Эпифизийн яс (хоёрдогч ясжилтын төв)", "centrum ossificationis secundarium", "Ялтасны дээрх эпифизийн трабекул: ялтсанд нөөц бүсийн эсийг судсаар хангана.", []],
  rz: ["Нөөц (тайван) бүс", "zona reservata", "Ялтасны эпифизийн тал: жижиг, сарнисан хондроцитууд — үүдэл эсийн нөөц; багана үүсгэх чиглэлийг тогтооно.", ["≈ 100–500 мкм"]],
  pz: ["Үржлийн бүс", "zona proliferativa", "Хавтгай хондроцитууд хуваагдаж уртааш багана («зоосны овоо») үүсгэнэ — ясны уртын өсөлтийн гол хөдөлгүүр (өсөлтийн гормон → IGF-1).", ["≈ 100–300 мкм"]],
  hz: ["Томролтын бүс", "zona hypertrophica", "Хондроцитууд 5–10 дахин томорч (X хэвийн коллаген, VEGF), ойролцоогоор хэмжээгээрээ ясыг уртасгана; уртааш таславч хоорондоо нимгэрнэ.", ["≈ 150–300 мкм"]],
  cz: ["Шохойжилтын бүс", "zona calcificationis", "Уртааш таславч шохойжиж, хондроцитууд апоптозоор үхэн лакунууд хоосорно — судас нэвтрэх зам бэлтгэгдэнэ.", ["≈ 50–100 мкм"]],
  gpr: ["Нөөц бүсийн хондроцит", "chondrocytus quiescens", "Жижиг, дангаараа эсвэл хосоороо сарнисан эс.", ["≈ 10 мкм"]],
  gpp: ["Үржлийн хондроцит", "chondrocytus proliferans", "Хавтгай, уртааш баганад «зоос» шиг давхарлан хуваагдах эс.", ["≈ 20 × 6 мкм"]],
  gph: ["Томорсон хондроцит", "chondrocytus hypertrophicus", "Том, цайвар (гликоген), вакуольтой эс; доод хэсэгт нь үхэж лакун хоосорно.", ["≈ 30 × 40 мкм"]],
  spc: ["Шохойжсон мөгөөрсний цөм", "spiculum cartilagineum calcificatum", "Уртааш таславчийн шохойжсон үлдэгдэл: H&E-д цэнхэр-ягаан цөм, гадуураа ягаан ясаар бүрхэгдэнэ (холимог спикул).", []],
  wb: ["Анхдагч хөвсгөр яс (ширхэгт яс)", "spongiosa primaria (os non lamellare)", "Остеобласт шохойжсон мөгөөрсний цөм дээр давхарласан ширхэгт (woven) яс — хожим ремоделингоор ялтаст ясаар солигдоно.", []],
  vcap: ["Хялгасан судасны гогцоо", "ansae capillares metaphysis", "Метафизээс ялтас руу нэвтэрсэн судасны гогцоо: хоосорсон лакун руу орж остеопрогенитор эс, остеокласт авчирна (VEGF).", ["⌀ ≈ 10 мкм"]],
};
const BZ = { lb: { y: 0, um: 30000, n: "1 · Урт яс (өсөж буй)" }, wd: { y: -2.75, um: 500, n: "2 · Нягт ба хөвсгөр яс" }, ost: { y: -5.75, um: 80, n: "3 · Остеон (Хаверсын систем)" }, rem: { y: -8.75, um: 25, n: "4 · Ясны эсүүд, ремоделинг" },
  jt: { y: 0, um: 5000, n: "1 · Синовын үе" }, sy: { y: -3.0, um: 20, n: "2 · Синовын бүрхүүл" }, cart: { y: -6.1, um: 400, n: "3 · Үений мөгөөрсний бүсүүд" }, gpl: { y: -9.6, um: 400, n: "4 · Өсөлтийн ялтас" } };
const BZA = ["lb", "wd", "ost", "rem"], BZB = ["jt", "sy", "cart", "gpl"];
// ялтаст ясны материал (hPat 21): o = {c1, c2, c3, s, rc, R, con, lac, fib, cell, mode, can, dir}
const b21 = (o) => ({ pat: 21, c1: o.c1 || "#f4dccd", c2: o.c2 || "#62395e", c3: o.c3 || "#e5c1b1", s: o.s, k: [o.rc || 0, o.R || 0, o.con ?? 0.45, o.lac ?? 0.5], k2: [o.fib || 0, o.cell || 0, o.mode || 0, o.can ?? 0.8], dir: o.dir || [0, 1, 0], rough: o.rough ?? 0.42, rim: o.rim || "#fff6ee", rimK: o.rimK ?? 0.28, b: 0.1 });
const flat = (c1, c2, s, o = {}) => Object.assign({ pat: 0, c1, c2: c2 || c1, s: s || 0.02, k: [o.kx ?? 0.35, 0, 0, 0], rim: o.rim || "#ffffff", rimK: o.rimK ?? 0.3, rough: o.rough ?? 0.45 }, o.x || null);
const BM = {
  cb: flat("#efe4d0", "#d6c19e", 0.05, { kx: 0.5, rim: "#fff8ea" }),
  sp: { pat: 3, c1: "#a8303f", c2: "#6e1a2a", c3: "#f0dcc4", s: 0.028, k: [0, 0.34, 0, 0], rough: 0.5, rim: "#f6c9b8", rimK: 0.2 },
  gp: { pat: 9, c1: "#c6d3ee", c2: "#5a4f9a", c3: "#8f86c8", s: 0.012, k: [0.22, 0.3, 0, 0], rough: 0.3, rim: "#eef3ff", rimK: 0.4 },
  mc: { pat: 10, c1: "#b8424a", c2: "#7a2030", c3: "#f2d48a", s: 0.007, k: [0.3, 0, 0, 0], rough: 0.5, rim: "#ffc2b8", rimK: 0.2 },
  ac: { pat: 9, c1: "#dbe6f4", c2: "#6c6aa8", c3: "#a8a6d6", s: 0.01, k: [0.2, 0.35, 0, 0], rough: 0.18, rim: "#ffffff", rimK: 0.5 },
  po: { pat: 2, c1: "#f4dcd8", c2: "#7a4a6a", c3: "#ffffff", s: 0.02, k: [0.5, 0.4, 0.05, 2.0], dir: [1, 0, 0], rough: 0.35, rim: "#fff4f2", rimK: 0.4 },
  en: flat("#e6a9ae", "#c47d88", 0.01, { kx: 0.4, rim: "#ffd8dc" }),
  art: flat("#d23a4c", "#a12235", 0.02, { rim: "#ff9aa8", rimK: 0.4 }),
  vein: flat("#4f63b8", "#33448a", 0.02, { rim: "#b4c2ff", rimK: 0.4 }),
  nrv: flat("#f3d572", "#d4ad3a", 0.02, { rim: "#fff2b8", rimK: 0.45 }),
  pf: { pat: 2, c1: "#f2d5d8", c2: "#6a3d66", c3: "#ffffff", s: 0.03, k: [0.55, 0.35, 0.06, 2.2], dir: [1, 0, 0], rim: "#fff2f4", rimK: 0.35 },
  pc: { pat: 2, c1: "#e8b6c4", c2: "#5a2f6e", c3: "#f8e4ea", s: 0.02, k: [0.35, 0.6, 0.35, 2.0], dir: [1, 0, 0], rim: "#ffe4ec", rimK: 0.3 },
  shf: { pat: 2, c1: "#f7e7e2", c2: "#6a3d66", c3: "#ffffff", s: 0.008, k: [0.6, 0.2, 0, 2.0], dir: [0, 1, 0], rim: "#ffffff", rimK: 0.45 },
  vk: flat("#c87885", "#a65a6a", 0.01, { rim: "#ffc8d0", rimK: 0.4 }),
  rm: { pat: 10, c1: "#cf5866", c2: "#5d2a6a", c3: "#fbeedd", s: 0.03, k: [0.3, 0, 0, 0], rough: 0.5, rim: "#ffc8cc", rimK: 0.2 },
};

function boneLab(X) {
  const P = X.p;
  let built = false, kind = "", animOn = false, curLv = null, day = clamp(fin(P.ph, 18), 0, 180), tA = 0;
  const ZA = BZA.map((k) => ({ k, c: [0, BZ[k].y, -0.4], r: 2.3, um: BZ[k].um, n: BZ[k].n })), ZB = BZB.map((k) => ({ k, c: [0, BZ[k].y, -0.4], r: 2.3, um: BZ[k].um, n: BZ[k].n }));
  const C = base(X, { title: "Яс, мөгөөрс, үе: бүтцийн шатлал", um: BZ.lb.um, eps: 2e-4, minD: 0.02, maxD: 60, info: BINFO, onPlay: (on) => setAnim(on), zones: ZA });
  const { W, V, T, U, hi, v3, M4 } = C;
  W.focusDir = [0.45, 0.32, 1];
  W.clipBox = new T.Box3(v3(-XE, -40, -40), v3(XE, 40, 0));
  W.jumps = { hca: ["vessel", "Хялгасан судсыг дэлгэрэнгүй", "cap"], fcap: ["vessel", "Цонхорхой хялгасан судсыг дэлгэрэнгүй", "cap"], na: ["vessel", "Артерийн ханыг дэлгэрэнгүй", "art"], hnv: ["nerve", "Мэдрэлийн ширхгийг дэлгэрэнгүй", "ax"], ocy: ["cell", "Эсийн бүтцийг дэлгэрэнгүй", "nuc"] };
  const qYX = C.qv([0, 1, 0], [1, 0, 0]);
  const seen = { ph: new Set(), wd: new Set() };
  /* ---- ерөнхий туслах ---- */
  const slabC = (x0, x1, z0, z1, nx, nz, top, bot) => { const s = U.slabMD(x0, x1, z0, z1, nx, nz, top, bot, true); return { p: Array.from(s.p), i: s.it.concat(s.ib, s.iw) }; };
  // y↔z солисон давхарга (урд нүүр нь z = top(x, y))
  const slabZ = (x0, x1, y0, y1, nx, ny, front, back) => { const s = U.slabMD(x0, x1, y0, y1, nx, ny, front, back, true), d = md(); mdAdd(d, { p: Array.from(s.p), i: s.it.concat(s.ib, s.iw) }, M4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1)); return d; };
  // туйлын торон давхарга (дугуй эсвэл цагираг): top(x, z), bot(x, z)
  function pslab(cx, cz, r0, r1, nr, na, top, bot) {
    const d = md(), Pp = d.p, I = d.i, ring0 = r0 > 1e-9;
    const put = (f) => { const idx = []; if (!ring0) { idx.push([Pp.length / 3]); Pp.push(cx, f(cx, cz), cz); } for (let i = ring0 ? 0 : 1; i <= nr; i++) { const r = r0 + ((r1 - r0) * i) / nr, row = []; for (let j = 0; j < na; j++) { const a = (j / na) * TAU, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; row.push(Pp.length / 3); Pp.push(x, f(x, z), z); } idx.push(row); } return idx; };
    const Tp = put(top), Bt = put(bot);
    const band = (A, B, up) => { for (let j = 0; j < na; j++) { const j1 = (j + 1) % na; if (A.length === 1) { const c = A[0]; if (up) I.push(c, B[j1], B[j]); else I.push(c, B[j], B[j1]); } else { const a0 = A[j], a1 = A[j1], b0 = B[j], b1 = B[j1]; if (up) I.push(a0, b1, b0, a0, a1, b1); else I.push(a0, b0, b1, a0, b1, a1); } } };
    for (let k = 0; k < Tp.length - 1; k++) { band(Tp[k], Tp[k + 1], true); band(Bt[k], Bt[k + 1], false); }
    const wall = (A, B, out) => { for (let j = 0; j < na; j++) { const j1 = (j + 1) % na; if (out) I.push(A[j], A[j1], B[j1], A[j], B[j1], B[j]); else I.push(A[j], B[j1], A[j1], A[j], B[j], B[j1]); } };
    wall(Tp[Tp.length - 1], Bt[Bt.length - 1], true); if (ring0) wall(Tp[0], Bt[0], false);
    if (volMD(d) < 0) flipMD(d);
    return d;
  }
  // хурц өнцөгтэй профиль: цэг бүрийг давхарлана (гэрэлтүүлэг тусдаа)
  const crisp = (pr) => { const o = []; for (const p of pr) o.push(p, p.slice()); return o; };
  const unitCyl = (rc, L, n) => ringMD(crisp([[rc, -L], [1, -L], [1, L], [rc, L]]), n);
  const capsule = (L, n, m) => { const pr = []; for (let k = 0; k <= m; k++) { const a = (k / m) * (Math.PI / 2); pr.push([Math.sin(a), -L - Math.cos(a)]); } for (let k = m; k >= 0; k--) { const a = (k / m) * (Math.PI / 2); pr.push([Math.sin(a), L + Math.cos(a)]); } return lathe(U, pr, n); };
  const seg = (a, b, r, out, hl = 1) => { const d = v3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(); out.push(C.mat([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], C.qv([0, 1, 0], [d.x, d.y, d.z]), [r, len / (2 * hl), r])); };
  const offset2 = (pts, dd) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [p[0] + (ty / l) * dd, p[1] - (tx / l) * dd]; });
  const R0 = (n) => C.q("y", Math.PI / n); // эргэлтийн биеийн оройг z = 0 хавтгайгаас зайлуулна

  /* ======== A1 · урт яс (x — тэнхлэг; z = 0 хавтгайгаар уртааш зүсэгдэнэ) ======== */
  const LB = { a: 0.45, x0: 1.5 }, flr = (t) => 0.27 + 0.145 * sstep((t - 0.82) / 0.72), bE = flr(1.5);
  const cth = (ph) => 0.035 * (1 - sstep((ph - 1.0) / 0.25)), thS = (t) => 0.022 + 0.083 * (1 - sstep((t - 0.62) / 0.55));
  const dIn = (ph) => cth(ph) + 0.022;
  // профиль [[r, x]]: зүүн оройгоос баруун орой хүртэл; dE(φ) — бөмбөрцөгт, dS(t) — их биед дотогш шилжилт
  function lbProf(dE, dS, nE, nS, ph0 = 0, ph1 = Math.PI / 2, xs = 1.5) {
    const o = [], E = (ph, sg) => { const d = dE(ph); return [Math.max(0, (bE - d) * Math.sin(ph)), sg * (LB.x0 + (LB.a - d) * Math.cos(ph))]; };
    for (let k = 0; k <= nE; k++) o.push(E(lerp(ph0, ph1, k / nE), -1));
    for (let k = 1; k < nS; k++) { const x = -xs + (2 * xs * k) / nS, t = Math.abs(x); o.push([flr(t) - dS(t), x]); }
    for (let k = nE; k >= 0; k--) o.push(E(lerp(ph0, ph1, k / nE), 1));
    return o;
  }
  const rIn = (x) => { const t = Math.abs(x); return flr(t) - thS(t); };
  const LBc = { cut: [-1.62, -1.36, -0.74, 0.74, 1.36, 1.62] };
  function buildLB() {
    const Y = BZ.lb.y, n = hi ? 56 : 36, nE = hi ? 14 : 9, nS = hi ? 60 : 40, M = C.mat([0, Y, 0], qYX.clone().multiply(R0(n)), 1), S0 = { lv: "lb", qv: "lb" };
    const L = (pr) => { const d = md(); mdAdd(d, lathe(U, pr, n), M); return d; };
    const R = (pr) => { const d = md(); mdAdd(d, ringMD(pr, n), M); return d; };
    // нягт яс: гадна (мөгөөрсний доор) − дотор
    const cort = L(lbProf(cth, () => 0, nE, nS)); mdAdd(cort, flipMD(lathe(U, lbProf(dIn, thS, nE, nS), n)), M);
    C.add("cb", cort, BM.cb, { level: 1, grp: "lb", S: S0 });
    // үений мөгөөрс (хоёр үзүүрт)
    const acd = md();
    for (const sg of [-1, 1]) { const pr = [], m = nE + 4; for (let k = 0; k <= m; k++) { const ph = (k / m) * 1.3; pr.push([Math.max(0.002, bE * Math.sin(ph)), sg * (LB.x0 + LB.a * Math.cos(ph))]); } for (let k = m; k >= 0; k--) { const ph = (k / m) * 1.3, d = cth(ph); pr.push([Math.max(0.002, (bE - d) * Math.sin(ph)), sg * (LB.x0 + (LB.a - d) * Math.cos(ph))]); } pr[0][0] = 0; pr[pr.length - 1][0] = 0; mdAdd(acd, L(pr)); }
    C.add("ac", acd, BM.ac, { level: 2, grp: "lb", S: S0 });
    // хөвсгөр яс: эпифиз (ялтасны гадна) ба метафиз
    const spd = md(), inner = (x0, x1, k) => { const o = []; for (let i = 0; i <= k; i++) { const x = lerp(x0, x1, i / k); o.push([rIn(x) - 0.002, x]); } return o; };
    // чөмөгний хөндийн бөөрөнхий үзүүр (тэнхлэгээс хана хүртэл): x0 — ханатай нийлэх цэг, h — гүн
    const dome = (x0, h, m, sg) => { const o = [], r0 = rIn(x0) - 0.002; for (let k = 0; k < m; k++) { const ph = (k / m) * (Math.PI / 2); o.push([r0 * Math.sin(ph), sg * (x0 + h * Math.pow(Math.cos(ph), 0.8))]); } return o; };
    for (const sg of [-1, 1]) {
      const ep = [[0, 1.385]].concat(inner(1.385, 1.5, 3)); for (let k = nE; k >= 0; k--) { const ph = (k / nE) * (Math.PI / 2), d = dIn(ph) + 0.002; ep.push([(bE - d) * Math.sin(ph), LB.x0 + (LB.a - d) * Math.cos(ph)]); }
      const mt = dome(0.74, 0.2, 9, 1).concat(inner(0.74, 1.36, 12)).concat([[0, 1.36]]);
      for (const pr of [ep, mt]) mdAdd(spd, L(pr.map(([r, x]) => [r, sg * x])));
    }
    C.add("sp", spd, BM.sp, { level: 2, grp: "lb", S: S0 });
    // өсөлтийн ялтас
    const gpd = md(); for (const sg of [-1, 1]) mdAdd(gpd, L([[0, 1.36], [rIn(1.36) - 0.002, 1.36], [rIn(1.385) - 0.002, 1.385], [0, 1.385]].map(([r, x]) => [r, sg * x])));
    C.add("gp", gpd, BM.gp, { level: 3, grp: "lb", S: S0 });
    // чөмөгний хөндий
    C.add("mc", L(dome(0.74, 0.2, 9, -1).concat(inner(-0.74, 0.74, 24)).concat(dome(0.74, 0.2, 9, 1).reverse())), BM.mc, { level: 2, grp: "lb", S: S0 });
    // ясны хальс (мөгөөрсний захаас их биеэр), эндост
    const out = (dd) => lbProf(() => dd, () => dd, nE, nS, 1.25, Math.PI / 2);
    const po = out(-0.009).concat(out(-0.0015).reverse()); C.add("po", R(po), BM.po, { level: 3, grp: "lb", S: S0 });
    const en = inner(-0.74, 0.74, 24).map(([r, x]) => [r + 0.001, x]).concat(inner(-0.74, 0.74, 24).reverse().map(([r, x]) => [r - 0.006, x]));
    C.add("en1", R(en), BM.en, { level: 4, grp: "lb", S: S0 }); C.alias("en1", "en");
    // тэжээлийн артери: тэжээлийн нүхээр ташуу орж хоёр салаална
    const na = md(), z = -0.004; mdAdd(na, C.tube([[-0.56, Y + 0.355, -0.05], [-0.42, Y + 0.3, -0.02], [-0.27, Y + 0.19, z], [-0.12, Y + 0.08, z], [0.25, Y + 0.02, z], [0.85, Y + 0.0, z]], 0.014, null, 40, 8));
    mdAdd(na, C.tube([[-0.12, Y + 0.075, z], [-0.45, Y + 0.02, z], [-0.95, Y + 0.0, z]], 0.011, null, 20, 8));
    C.add("na", na, BM.art, { level: 5, grp: "lb", S: S0 });
  }

  /* ======== A2 · диафизийн хананы шаантаг (y — гадагш, z ≤ 0) ======== */
  const WD = { z0: -1.5, z1: 0.3, yPo: 0.87, yPc: 0.745, yB: 0.70, yO: 0.56, yI: -0.52, yE: -0.62, yT: -1.25 };
  const cvz = (z) => -0.06 * ((z + 0.72) / 0.78) ** 2, lift = (x) => 0.3 * Math.pow(sstep((x - 1.0) / 0.55), 1.6);
  const OST = []; let WDv = null;
  function buildWD() {
    const Y = BZ.wd.y, R = rng(2201), nx = hi ? 40 : 24, nz = hi ? 18 : 10, xa = -2.15, xb = 2.15, S0 = { lv: "wd", qv: "wd" }, yy = (v, z) => Y + v + cvz(z);
    // остеонууд: (z, y) огтлолд давхцахгүй тойрог
    OST.length = 0;
    const tryAdd = (z, y, r) => { for (const o of OST) if (Math.hypot(o.z - z, o.y - y) < o.r + r + 0.035) return false; if (y + r > WD.yO - 0.02 || y - r < WD.yI + 0.02 || z - r < WD.z0 + 0.02) return false; OST.push({ z, y, r }); return true; };
    tryAdd(-0.02, 0.22, 0.2); tryAdd(-0.04, -0.2, 0.18);
    for (let k = 0; k < 900 && OST.length < (hi ? 15 : 12); k++) { const r = 0.15 + R() * 0.07; tryAdd(lerp(WD.z0 + 0.1, 0.1, R()), lerp(WD.yI + 0.1, WD.yO - 0.1, R()), r); }
    const L0 = 17, oms = [];
    for (const o of OST) { const ty = (R() - 0.5) * 0.06, tz = (R() - 0.5) * 0.05, q = C.qv([0, 1, 0], [1, tz, ty]).multiply(C.q("y", R() * TAU)), c = [0, Y + o.y + cvz(o.z), o.z]; o.c = c; o.q = q; oms.push(C.mat(c, q, o.r)); }
    C.add("ost", unitCyl(0.22, L0, hi ? 30 : 18), b21({ s: 0.078, rc: 0.22, R: 1.0, con: 0.5, lac: 0.55, fib: 0.785, can: 0.9, c1: "#f6e2d4", c3: "#e9c9b8" }), { ms: oms, level: 3, grp: "wd", S: S0 });
    const vesU = (r, ox, oz) => { const d = md(); mdAdd(d, lathe(U, [[0, -L0], [r, -L0], [r, L0], [0, L0]], 10), M4().makeTranslation(ox, 0, oz)); return d; };
    C.add("hv", vesU(0.07, 0.06, 0.03), BM.art, { ms: oms, level: 5, grp: "wd", S: S0 });
    C.add("hv2", vesU(0.09, -0.07, -0.04), BM.vein, { ms: oms, level: 5, grp: "wd" }); C.alias("hv2", "hv");
    // завсрын ялтас (остеон хоорондох матрикс), тойргийн ялтас
    C.add("il", slabC(xa, xb, WD.z0, WD.z1, nx, nz, (x, z) => yy(WD.yO, z), (x, z) => yy(WD.yI, z)), b21({ s: 0.014, con: 0.45, lac: 0.5, cell: 0.45, mode: 2, can: 0.8, dir: [1, 0, 0], c1: "#efd3c3", c3: "#e0bcaa" }), { level: 1, grp: "wd", S: S0 });
    C.add("lce", slabC(xa, xb, WD.z0, WD.z1, nx, nz, (x, z) => yy(WD.yB, z), (x, z) => yy(WD.yO, z)), b21({ s: 0.014, con: 0.5, lac: 0.45, mode: 1, can: 0.8, dir: [0, 1, 0], c1: "#f3dccd", c3: "#e4c2b0" }), { level: 1, grp: "wd", S: S0 });
    C.add("lci", slabC(xa, xb, WD.z0, WD.z1, nx, nz, (x, z) => yy(WD.yI, z), (x, z) => yy(WD.yE, z)), b21({ s: 0.014, con: 0.5, lac: 0.45, mode: 1, can: 0.8, dir: [0, 1, 0], c1: "#f3dccd", c3: "#e4c2b0" }), { level: 1, grp: "wd", S: S0 });
    C.add("en", slabC(xa, xb, WD.z0, WD.z1, nx, nz, (x, z) => yy(WD.yE, z), (x, z) => yy(WD.yE - 0.022, z)), BM.en, { level: 2, grp: "wd", S: S0 });
    // ясны хальс: баруун үзүүр нь хуулагдан дээш эргэсэн (Шарпейн ширхэг ил)
    const px = 1.55;
    C.add("pc", slabC(xa, px, WD.z0, WD.z1, nx, nz, (x, z) => yy(WD.yPc + lift(x), z), (x, z) => yy(WD.yB + lift(x), z)), BM.pc, { level: 2, grp: "wd", S: S0 });
    C.add("pf", slabC(xa, px, WD.z0, WD.z1, nx, nz, (x, z) => yy(WD.yPo + lift(x), z), (x, z) => yy(WD.yPc + lift(x), z)), BM.pf, { level: 1, grp: "wd", S: S0 });
    // Шарпейн ширхэг: хуулагдсан хэсгийн доор ба урд нүүрэнд
    const sh = [];
    for (let i = 0; i < (hi ? 26 : 16); i++) { const x = lerp(1.08, 1.5, R()), z = lerp(-1.4, -0.08, R()), a = [x - 0.06, yy(WD.yO + 0.05, z), z], b = [x + 0.05, yy(WD.yPc + 0.04 + lift(x + 0.05), z), z + (R() - 0.5) * 0.06]; seg(a, b, 0.011 + R() * 0.006, sh, 10); }
    for (let i = 0; i < (hi ? 14 : 8); i++) { const x = lerp(-2.0, 0.95, R()), z = -0.004, a = [x - 0.07, yy(WD.yO + 0.04, z), z], b = [x + 0.06, yy(WD.yPc + 0.03 + lift(x), z), z]; seg(a, b, 0.012, sh, 10); }
    C.add("shf", capsule(9, 8, 2), BM.shf, { ms: sh, level: 4, grp: "wd", S: S0 });
    // Фолькманы суваг: гадаргуугаас остеоны суваг руу, остеон хооронд, чөмөг рүү
    const vk = md(), oA = OST[0], oB = OST[1], o3 = OST.filter((o) => o.z > -0.45 && o !== oA && o !== oB).reduce((b, o) => (o.y < b.y ? o : b), oB);
    const vkt = (pts, r) => mdAdd(vk, C.tube(pts, r, null, 18, 8));
    vkt([[-0.72, yy(WD.yB + 0.02, -0.01), -0.01], [-0.66, yy(0.45, -0.01), -0.01], [-0.6, oA.c[1] + 0.02, oA.z + 0.01]], 0.034);
    vkt([[0.55, oA.c[1], oA.z], [0.75, (oA.c[1] + oB.c[1]) / 2, (oA.z + oB.z) / 2 - 0.02], [0.95, oB.c[1], oB.z]], 0.03);
    vkt([[1.45, o3.c[1], o3.z], [1.55, yy((o3.y + WD.yE) / 2, o3.z), o3.z], [1.62, yy(WD.yE - 0.03, o3.z), o3.z]], 0.03);
    C.add("vk", vk, BM.vk, { level: 4, grp: "wd", S: S0 });
    // ясны хальсны судас (дээр) ба Фолькманы суваг руу орох салаа
    const pa = md(), zA = -0.35; mdAdd(pa, C.tube([[-2.2, yy(WD.yPo + 0.035, zA), zA], [-0.9, yy(WD.yPo + 0.04, zA), zA], [0.3, yy(WD.yPo + 0.035, zA), zA - 0.05], [1.2, yy(WD.yPo + 0.035 + lift(1.2), zA), zA - 0.05]], 0.038, null, 40, 10));
    mdAdd(pa, C.tube([[-0.95, yy(WD.yPo + 0.035, zA), zA], [-0.82, yy(WD.yPo + 0.02, -0.18), -0.15], [-0.74, yy(WD.yPc, -0.05), -0.02], [-0.72, yy(WD.yB + 0.01, -0.01), -0.01]], 0.022, null, 20, 8));
    C.add("pa", pa, BM.art, { level: 3, grp: "wd", S: S0 });
    C.add("pv", C.tube([[-2.2, yy(WD.yPo + 0.045, -0.62), -0.62], [-0.4, yy(WD.yPo + 0.05, -0.66), -0.66], [1.1, yy(WD.yPo + 0.045 + lift(1.1), -0.6), -0.6]], 0.05, null, 30, 10), BM.vein, { level: 3, grp: "wd" }); C.alias("pv", "pa");
    // трабекул (саваа + зангилаа) ба улаан чөмөг (ар талд)
    const nodes = [], rods = [], jn = [];
    const NX = hi ? 8 : 6, NZ = 4;
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const x = lerp(-1.95, 1.95, i / (NX - 1)) + (R() - 0.5) * 0.25, z = lerp(-1.35, -0.02, j / (NZ - 1)) + (R() - 0.5) * 0.15, y = yy(-0.96 + (R() - 0.5) * 0.12, z); nodes.push({ i, j, p: [x, y, z], r: 0.07 + R() * 0.03 }); }
    const nd = (i, j) => nodes[i * NZ + j];
    for (const a of nodes) {
      if (a.i < NX - 1 && R() < 0.75) rods.push([a, nd(a.i + 1, a.j)]);
      if (a.j < NZ - 1 && R() < 0.7) rods.push([a, nd(a.i, a.j + 1)]);
      if (R() < 0.85) rods.push([a, { p: [a.p[0] + (R() - 0.5) * 0.3, yy(WD.yE - 0.01, a.p[2]), a.p[2] + (R() - 0.5) * 0.2], r: a.r * 0.9 }]);
      if (R() < 0.6) rods.push([a, { p: [a.p[0] + (R() - 0.5) * 0.35, Y + WD.yT - 0.08, a.p[2] + (R() - 0.5) * 0.25], r: a.r * 0.7 }]);
    }
    const rms = []; for (const [a, b] of rods) { const r = Math.min(a.r, b.r) * 0.72; seg(a.p, b.p, r, rms, 5); }
    for (const a of nodes) jn.push(C.mat(a.p, C.q("y", R() * TAU), a.r));
    C.add("tb", capsule(4, hi ? 10 : 7, 3), b21({ s: 0.22, con: 0.4, lac: 0.35, fib: 0.6, can: 0.7, c1: "#f2dccd", c3: "#e3bfad" }), { ms: rms, level: 3, grp: "wd", S: S0 });
    C.add("tb2", C.blob(1, hi ? 2 : 1, 37, 0.1), b21({ s: 0.25, con: 0.4, lac: 0.3, mode: 1, can: 0.6, c1: "#f2dccd", c3: "#e3bfad" }), { ms: jn, level: 3, grp: "wd" }); C.alias("tb2", "tb");
    C.add("rm", slabZ(xa, xb, Y + WD.yT - 0.15, Y + WD.yE - 0.02, nx, hi ? 14 : 8, (x, y) => -0.5 + 0.07 * Math.sin(x * 3.1 + y * 5.0) + 0.05 * Math.sin(x * 7.3 - y * 3.1), () => WD.z0), BM.rm, { level: 1, grp: "wd", S: S0 });
    WDv = { oA, oB };
  }

  /* ======== A3 · остеон (телескоп маягаар задалсан) ======== */
  const OS = { zc: -1.42, rc: 0.35, R: 1.35, N: 12, xr: 2.25 };
  function buildOS() {
    const Y = BZ.ost.y, n = hi ? 72 : 44, hS = (OS.R - OS.rc) / OS.N, S0 = { lv: "ost", qv: "ost" }, M = C.mat([0, Y, OS.zc], qYX.clone().multiply(R0(n)), 1);
    const steps = [0.75, 0.45, 0.15, -0.15, -0.45], xcore = -0.85;
    const pr = [[OS.rc, OS.xr], [OS.R, OS.xr]]; let r = OS.R;
    for (const xs of steps) { pr.push([r, xs]); r -= hS; pr.push([r, xs]); }
    pr.push([r, xcore], [OS.rc, xcore]);
    C.add("lam", ringMD(crisp(pr), n), b21({ s: hS, rc: OS.rc, R: OS.R, con: 0.5, lac: 0.6, fib: 0.785, can: 1.0, c1: "#f6e2d4", c3: "#e5bfae" }), { ms: [M], level: 3, grp: "ost", S: S0 });
    C.add("cem", ringMD(crisp([[OS.R, 1.45], [OS.R + 0.022, 1.45], [OS.R + 0.022, OS.xr], [OS.R, OS.xr]]), n), flat("#9a7393", "#7d5a78", 0.05, { rim: "#e6cce0" }), { ms: [M], level: 4, grp: "ost", S: S0 });
    C.add("hcl", ringMD(crisp([[OS.rc - 0.03, xcore], [OS.rc - 0.002, xcore], [OS.rc - 0.002, OS.xr], [OS.rc - 0.03, OS.xr]]), hi ? 40 : 28), flat("#d9a8c6", "#b883a8", 0.08, { rim: "#ffe0f2" }), { ms: [M], level: 4, grp: "ost", S: S0 });
    C.add("hct", lathe(U, [[0, xcore - 0.02], [OS.rc - 0.032, xcore - 0.02], [OS.rc - 0.032, OS.xr], [0, OS.xr]], hi ? 32 : 22), { pat: 2, c1: "#f6e6ee", c2: "#7a4a70", c3: "#ffffff", s: 0.06, k: [0.45, 0.8, 0.12, 2.0], dir: [0, 0, 0], rim: "#ffffff", rimK: 0.3 }, { ms: [M], level: 4, grp: "ost", S: S0 });
    const w = (ox, oy, ph, a, x0) => { const o = []; for (let k = 0; k <= 14; k++) { const x = lerp(x0, OS.xr, k / 14); o.push([x, Y + oy + a * Math.sin(x * 2.1 + ph), OS.zc + ox + a * Math.cos(x * 1.7 + ph)]); } return o; };
    C.add("hca", C.tube(w(0.1, 0.08, 0.5, 0.02, -1.95), 0.062, null, 48, 10), BM.art, { level: 6, grp: "ost", S: S0 });
    C.add("hve", C.tube(w(-0.11, -0.05, 2.0, 0.018, -1.75), 0.1, null, 48, 12), BM.vein, { level: 6, grp: "ost", S: S0 });
    C.add("hnv", C.tube(w(0.06, -0.19, 4.0, 0.015, -1.6), 0.042, null, 48, 8), BM.nrv, { level: 6, grp: "ost", S: S0 });
  }

  /* ======== A4 · ремоделинг: остеобласт, остеокласт, остеоцит ======== */
  const RMv = { xp: 1.0, zp: -0.22, core: 0.5, wall: 0.7, D: 1.2, lag: 18 };
  const pitP = (x, z) => 1 - sstep((Math.hypot(x - RMv.xp, z - RMv.zp) - RMv.core) / RMv.wall);
  const gF = (t) => sstep((t - 40) / 115);
  const dRes = (d) => RMv.D * sstep(d / 30);
  const dMin = (d) => (d < 40 ? dRes(d) : RMv.D * (1 - gF(d - RMv.lag))); // эрдэсжсэн гадаргуугийн гүн
  const dOst = (d) => (d < 40 ? dRes(d) : RMv.D * (1 - gF(d))); // остеоидын гадаргуу
  const dEro = (d) => (d < 30 ? dRes(d) : RMv.D);
  const phaseOf = (d) => (d < 2 ? ["act", "Идэвхжилт"] : d < 30 ? ["res", "Шимэгдэлт (остеокласт)"] : d < 40 ? ["rev", "Эргэлт (цементийн шугам)"] : d < 160 ? ["form", "Яс үүсэлт (остеобласт, остеоид → эрдэсжилт)"] : ["q", "Тайван (хучаас эс)"]);
  const RS = {}; // ремоделингийн хөдөлгөөнт бүтэц
  const OCY = [[-1.55, -0.8, -0.04], [-0.5, -1.45, 0.0], [1.0, -1.68, -0.03], [-1.05, -1.72, -0.6], [1.95, -0.85, -0.42]];
  function buildRM() {
    const Y = BZ.rem.y, S0 = { lv: "rem", qv: "rem" }, R = rng(4401), nx = hi ? 60 : 38, nz = hi ? 20 : 12;
    // эрдэсжсэн матрикс (хонхор нь ремоделингийн хугацаанаас хамаарна)
    RS.bm = C.add("bm", rmMatrix(day), b21({ s: 0.22, con: 0.35, lac: 0, mode: 1, can: 0, c1: "#f1bfcc", c2: "#5e3266", c3: "#e4a6b8" }), { level: 1, grp: "rem", S: S0 });
    // зүүн талын (байнгын) яс үүсэлт: остеоид + остеобласт
    const odT = (x) => Y + 0.001 + 0.28 * sstep((-0.78 - x) / 0.3);
    C.add("od", slabC(-2.15, -0.7, -1.2, 0.06, 24, nz, (x) => odT(x), () => Y - 0.001), flat("#f8dbe5", "#eec4d4", 0.3, { kx: 0.3, rim: "#fff0f6" }), { level: 2, grp: "rem", S: S0 });
    RS.od2 = C.add("od2", rmOsteoid(day), flat("#f8dbe5", "#eec4d4", 0.3, { kx: 0.3, rim: "#fff0f6" }), { level: 2, grp: "rem" }); C.alias("od2", "od");
    RS.hl = C.add("hl", rmEroded(day), flat("#7c4a7a", "#5e3460", 0.2, { rim: "#e6c2e6", rimK: 0.4 }), { level: 3, grp: "rem", S: S0 });
    const obU = C.blob(1, hi ? 2 : 1, 7, 0.07), nuU = C.blob(1, 1, 13, 0.06);
    RS.obStatic = []; for (const x of [-1.95, -1.5, -1.05]) for (const z of [-0.03, -0.52, -1.0]) RS.obStatic.push([x + (R() - 0.5) * 0.06, odT(x) - Y, z + (R() - 0.5) * 0.06, 0.95 + R() * 0.15]);
    RS.ob = C.add("ob", obU, flat("#8f70c8", "#6f52aa", 0.15, { kx: 0.4, rim: "#e2d4ff", rimK: 0.35 }), { ms: [M4()], cap: 20, dyn: true, fix: [[0, Y, -0.5], 2.9], level: 3, grp: "rem", S: S0 });
    RS.obn = C.add("obn", nuU, flat("#4a2c86", "#2e1a5a", 0.1, { rim: "#b9a2ff" }), { ms: [M4()], cap: 20, dyn: true, fix: [[0, Y, -0.5], 2.9], level: 4, grp: "rem" }); C.alias("obn", "ob");
    RS.lcStatic = [[-0.55, -0.02], [-0.5, -0.55], [-0.45, -1.02]];
    RS.lc = C.add("lc", C.blob(1, 1, 23, 0.05), flat("#cdb6dc", "#b49ac8", 0.15, { rim: "#f4eaff" }), { ms: [M4()], cap: 16, dyn: true, fix: [[0, Y, -0.5], 2.9], level: 3, grp: "rem", S: S0 });
    // остеокласт (геометр нь хонхорын гүнээс хамаарна)
    RS.oc = C.add("oc", C.blob(1, hi ? 3 : 2, 3, 0.05), flat("#ee98ae", "#d27390", 0.12, { kx: 0.55, rim: "#ffd4e0", rimK: 0.35 }), { level: 3, grp: "rem", S: S0 });
    RS.rb = C.add("rb", C.blob(1, 0, 1, 0), flat("#f7c3d3", "#e49ab4", 0.05, { kx: 0.5, rim: "#fff0f6", rimK: 0.4 }), { level: 4, grp: "rem", S: S0 });
    RS.sz = C.add("sz", C.blob(1, 0, 1, 0), flat("#c2385a", "#9a2242", 0.05, { rim: "#ffb0c4", rimK: 0.4 }), { level: 4, grp: "rem", S: S0 });
    RS.ocn = C.add("ocn", C.blob(1, 1, 31, 0.05), flat("#5a3796", "#3a2068", 0.1, { rim: "#c8b0ff" }), { ms: [M4()], cap: 8, dyn: true, fix: [[RMv.xp, Y, RMv.zp], 1.6], level: 5, grp: "rem" }); C.alias("ocn", "oc");
    // остеоцит, лакун, каналикул
    RS.ocy = C.add("ocy", C.blob(1, hi ? 2 : 1, 19, 0.08), flat("#9b7ad0", "#7a5ab4", 0.1, { kx: 0.4, rim: "#e8dcff", rimK: 0.4 }), { ms: [M4()], cap: 8, dyn: true, fix: [[0, Y - 1, -0.4], 2.6], level: 4, grp: "rem", S: Object.assign({ xr: false }, S0) });
    RS.ocyn = C.add("ocyn", C.blob(1, 1, 29, 0.05), flat("#4d2f8a", "#33206a", 0.1, { rim: "#c0a8ff" }), { ms: [M4()], cap: 8, dyn: true, fix: [[0, Y - 1, -0.4], 2.6], level: 5, grp: "rem" }); C.alias("ocyn", "ocy");
    RS.lac = C.add("lac", C.blob(1, 1, 19, 0.06), flat("#3d2747", "#2a1832", 0.1, { rim: "#a98cc0", rimK: 0.3 }), { ms: [M4()], cap: 8, dyn: true, fix: [[0, Y - 1, -0.4], 2.6], level: 3, grp: "rem", S: Object.assign({ xr: true }, S0) });
    const can = md(), cp = OCY.map(([x, y, z]) => [x, Y + y, z]), link = (a, b, k) => { const A = cp[a], B = cp[b], m = [(A[0] + B[0]) / 2 + (R() - 0.5) * 0.2, (A[1] + B[1]) / 2 + (R() - 0.5) * 0.15, (A[2] + B[2]) / 2 + (R() - 0.5) * 0.15], dA = v3(m[0] - A[0], m[1] - A[1], m[2] - A[2]).normalize(), dB = v3(m[0] - B[0], m[1] - B[1], m[2] - B[2]).normalize(); mdAdd(can, C.tube([[A[0] + dA.x * 0.3, A[1] + dA.y * 0.12, A[2] + dA.z * 0.2], m, [B[0] + dB.x * 0.3, B[1] + dB.y * 0.12, B[2] + dB.z * 0.2]], 0.024, null, k, 5)); };
    link(0, 1, 14); link(0, 3, 12); link(1, 3, 12); link(1, 2, 16); link(2, 4, 12);
    for (let i = 0; i < cp.length; i++) { const A = cp[i]; for (let k = 0; k < 7; k++) { const a = R() * TAU, el = (R() - 0.35) * 1.2, len = 0.35 + R() * 0.35, dx = Math.cos(a) * Math.cos(el), dy = Math.sin(el), dz = Math.sin(a) * Math.cos(el); const s = [A[0] + dx * 0.32, A[1] + dy * 0.13, A[2] + dz * 0.2]; mdAdd(can, C.tube([s, [s[0] + dx * len * 0.5 + (R() - 0.5) * 0.08, s[1] + dy * len * 0.5, s[2] + dz * len * 0.5], [s[0] + dx * len, s[1] + dy * len, s[2] + dz * len]], 0.018, null, 6, 5)); } }
    // гадаргуу руу (остеобласт, хучаас эс рүү)
    for (const [i, tx, tz] of [[0, -1.5, -0.04], [0, -1.05, -0.1], [4, 2.05, -0.5]]) { const A = cp[i]; mdAdd(can, C.tube([[A[0], A[1] + 0.12, A[2]], [(A[0] + tx) / 2, (A[1] + Y) / 2 + 0.05, (A[2] + tz) / 2], [tx, Y + 0.05, tz]], 0.02, null, 12, 5)); }
    C.add("can", can, flat("#8a6cc0", "#6c50a4", 0.1, { rim: "#e0d0ff", rimK: 0.4 }), { level: 2, grp: "rem", S: Object.assign({ xr: false }, S0) });
    RS.bm.xr = true;
    layoutRM(true);
  }
  function rmMatrix(d) { const Y = BZ.rem.y, dm = dMin(d); return slabC(-2.15, 2.15, -1.2, 0.06, hi ? 60 : 38, hi ? 20 : 12, (x, z) => Y - dm * pitP(x, z), () => Y - 2.1); }
  function rmOsteoid(d) { const Y = BZ.rem.y, dm = dMin(d), dO = dOst(d); return pslab(RMv.xp, RMv.zp, 0, RMv.core + RMv.wall, hi ? 12 : 8, hi ? 40 : 28, (x, z) => Y - dO * pitP(x, z) + 0.002, (x, z) => Y - dm * pitP(x, z) - 0.002); }
  function rmEroded(d) { const Y = BZ.rem.y, de = dEro(d), w = (x, z) => 1 - sstep((Math.hypot(x - RMv.xp, z - RMv.zp) - 1.0) / 0.22); return pslab(RMv.xp, RMv.zp, 0, 1.22, hi ? 12 : 8, hi ? 40 : 28, (x, z) => Y - de * pitP(x, z) + 0.014 * w(x, z) + 0.0005, (x, z) => Y - de * pitP(x, z) - 0.028 * w(x, z)); }
  // остеокласт: бөмбөгөр бие, ёроол нь хонхорыг дагана; атираат хүрээ, битүүмжлэх бүс
  function rmOc(d) {
    const Y = BZ.rem.y, dm = dMin(d), surf = (x, z) => Y - dm * pitP(x, z), cx = RMv.xp, cz = RMv.zp, RX = 0.95, RZ = 0.95, eB = surf(cx + RX, cz) + 0.012;
    const gap = (x, z) => { const rn = Math.hypot((x - cx) / RX, (z - cz) / RZ); return 0.13 * (1 - sstep((rn - 0.5) / 0.22)) + 0.012; };
    const b = C.blob(1, hi ? 3 : 2, 3, 0.05), p = b.p;
    for (let k = 0; k < p.length; k += 3) { const ux = p[k], uy = p[k + 1], uz = p[k + 2], x = cx + ux * RX, z = cz + uz * RZ; p[k] = x; p[k + 2] = z; p[k + 1] = uy >= 0 ? Math.max(eB + 0.5 * uy, surf(x, z) + gap(x, z) + 0.02) : surf(x, z) + gap(x, z) + 0.02 * uy; }
    const rb = pslab(cx, cz, 0, 0.6, hi ? 8 : 5, hi ? 40 : 28, (x, z) => surf(x, z) + gap(x, z) + 0.004, (x, z) => { const rr = Math.hypot(x - cx, z - cz), th = Math.atan2(z - cz, x - cx); return surf(x, z) + 0.028 + 0.03 * (0.5 + 0.5 * Math.sin(rr * 46) * Math.cos(th * 9)); });
    const sz = pslab(cx, cz, 0.6, 0.86, 3, hi ? 40 : 28, (x, z) => surf(x, z) + gap(x, z) + 0.003, (x, z) => surf(x, z) + 0.002);
    return { b, rb, sz, surf, gap, eB };
  }
  function regeo(S, d) { const g = U.toGeo(T, d); S.mesh.geometry.dispose(); S.mesh.geometry = g; if (S.src[0]) S.src[0].g = g; }
  let rmLast = -1;
  function layoutRM(force) {
    if (!RS.bm) return; const d = day, Y = BZ.rem.y, ph = phaseOf(d)[0];
    if (force || Math.abs(d - rmLast) > 0.01) {
      rmLast = d; regeo(RS.bm, rmMatrix(d)); regeo(RS.od2, rmOsteoid(d)); regeo(RS.hl, rmEroded(d));
      const O = rmOc(d); regeo(RS.oc, O.b); regeo(RS.rb, O.rb); regeo(RS.sz, O.sz);
      const ocOn = d < 33, a = ocOn ? 1 - sstep((d - 29) / 4) : 0;
      for (const S of [RS.oc, RS.rb, RS.sz, RS.ocn]) S.def = a > 0.05 ? 0 : 2;
      // остеокластын цөмүүд
      const nm = RS.ocn.mesh; nm.count = 6; for (let i = 0; i < 6; i++) { const an = (i / 6) * TAU + 0.4, rr = i === 5 ? 0.0 : 0.42, x = RMv.xp + Math.cos(an) * rr, z = RMv.zp + Math.sin(an) * rr * 0.85; nm.setMatrixAt(i, C.mat([x, O.eB + 0.14, z], C.q("y", an), [0.17, 0.12, 0.15])); } nm.instanceMatrix.needsUpdate = true;
      // остеобласт: байнгын + хонхор дахь (яс үүсэлтийн үе)
      const obs = RS.obStatic.map(([x, y, z, s]) => [x, Y + y, z, s, 1]);
      const fP = d >= 40 && d < 160 ? 1 - sstep((d - 140) / 20) : 0;
      if (fP > 0.02) for (let i = 0; i < 9; i++) { const an = (i / 8) * TAU, rr = i === 8 ? 0 : 0.6, x = RMv.xp + Math.cos(an) * rr, z = RMv.zp + Math.sin(an) * rr; obs.push([x, Y - dOst(d) * pitP(x, z), z, 0.9, 0.35 + 0.65 * fP]); }
      const om = RS.ob.mesh, onm = RS.obn.mesh; om.count = onm.count = obs.length;
      obs.forEach(([x, y, z, s, h], i) => { om.setMatrixAt(i, C.mat([x, y + 0.34 * h * s, z], C.q("y", i * 1.7), [0.22 * s, 0.34 * h * s, 0.2 * s])); onm.setMatrixAt(i, C.mat([x, y + (0.34 + 0.12) * h * s, z], C.q("y", i * 1.7), [0.11 * s, 0.13 * h * s, 0.1 * s])); });
      om.instanceMatrix.needsUpdate = onm.instanceMatrix.needsUpdate = true;
      // хучаас эс: байнгын + эргэлт (30–42) ба тайван (> 158) үеийн хонхор дахь
      const lcs = RS.lcStatic.map(([x, z]) => [x, Y, z]);
      if ((d >= 30 && d < 42) || d >= 158) for (let i = 0; i < 7; i++) { const an = (i / 6) * TAU, rr = i === 6 ? 0 : 0.62, x = RMv.xp + Math.cos(an) * rr, z = RMv.zp + Math.sin(an) * rr; lcs.push([x, Y - (d < 42 ? dEro(d) : dOst(d)) * pitP(x, z), z]); }
      const lm = RS.lc.mesh; lm.count = lcs.length; lcs.forEach(([x, y, z], i) => lm.setMatrixAt(i, C.mat([x, y + 0.05, z], C.q("y", i * 2.3), [0.24, 0.05, 0.22]))); lm.instanceMatrix.needsUpdate = true;
      // остеоцит (+ шинэ остеоцит — эрдэсжилтийн шугам өнгөрсний дараа)
      const cs = OCY.map(([x, y, z]) => [x, Y + y, z]); if (d > 40 && dMin(d) * 1 < 0.62) cs.push([RMv.xp + 0.05, Y - 0.72, RMv.zp + 0.18]);
      for (const [S, sc] of [[RS.ocy, [0.38, 0.15, 0.24]], [RS.lac, [0.45, 0.2, 0.3]], [RS.ocyn, [0.16, 0.09, 0.12]]]) { const m = S.mesh; m.count = cs.length; cs.forEach((c, i) => m.setMatrixAt(i, C.mat(c, C.q("y", i * 0.9 + 0.3), sc))); m.instanceMatrix.needsUpdate = true; }
      for (const S of [RS.ob, RS.obn, RS.lc, RS.ocn, RS.ocy, RS.lac, RS.ocyn]) C.syncSrc(S);
      C.applyVis(); pendCut = true;
      if (!force) { seen.ph.add(ph); if (["res", "rev", "form"].every((k) => seen.ph.has(k))) X.step(3); }
    }
  }

  /* ======== B1 · синовын үе (y — тэнхлэг; z = 0 хавтгайгаар фронтал зүсэгдэнэ) ======== */
  const JT = { HC: 0.66, rh: 0.58, rs: 0.64, ths: 0.82, top: 1.42, bot: -1.42 };
  const chH = (th) => 0.11 * (1 - sstep((th - 0.95) / 0.3)), chS = (th) => 0.1 * (1 - sstep((th - 0.6) / 0.22));
  const rU = (y) => 0.36 + 0.22 * (1 - sstep((y - JT.HC) / 0.5)), rL = (y) => 0.35 + 0.22 * sstep((y + 0.62) / 0.6);
  const tcU = (y) => 0.05 + 0.045 * sstep((y - 0.75) / 0.4), tcL = (y) => 0.05 + 0.045 * sstep((-y - 0.35) / 0.4);
  const sph = (rho, th) => [Math.max(0.002, rho * Math.sin(th)), JT.HC - rho * Math.cos(th)];
  const RIM = [[0.52, 0.205], [0.555, 0.16], [0.572, 0.09], [0.57, 0.02]];
  const MEM = [[0.575, -0.03], [0.63, 0.0], [0.69, 0.1], [0.72, 0.25], [0.71, 0.4], [0.67, 0.53], [0.615, 0.6], [0.579, 0.62]];
  function buildJT() {
    const Y = BZ.jt.y, n = hi ? 64 : 40, m = hi ? 18 : 11, M = C.mat([0, Y, 0], R0(n), 1), S0 = { lv: "jt", qv: "jt" };
    const L = (pr) => { const d = md(); mdAdd(d, lathe(U, pr, n), M); return d; }, Rg = (pr) => { const d = md(); mdAdd(d, ringMD(pr, n), M); return d; };
    const ys = (a, b, k) => Array.from({ length: k + 1 }, (_, i) => lerp(a, b, i / k));
    const P0 = (pr) => { pr[0] = [0, pr[0][1]]; pr[pr.length - 1] = [0, pr[pr.length - 1][1]]; return L(pr); }; // тэнхлэгээр хаагдсан профиль
    // проксимал яс (толгой доошоо)
    const uOut = [], uIn = [];
    for (let k = 0; k <= m; k++) { const th = (k / m) * (Math.PI / 2); uOut.push(sph(JT.rh - chH(th), th)); uIn.push(sph(JT.rh - chH(th) - 0.05, th)); }
    for (const y of ys(JT.HC + 0.04, JT.top, 14)) { uOut.push([rU(y), y]); uIn.push([rU(y) - tcU(y), y]); }
    const cb = md(); mdAdd(cb, P0(uOut.concat(uIn.slice().reverse())));
    const sp = md(); mdAdd(sp, L([[0, uIn[0][1] + 0.002]].concat(uIn.slice(1).map(([r, y]) => [r - 0.002, y])).concat([[0, JT.top]])));
    // дистал яс (аяга дээшээ)
    const lOut = [], lIn = [], mS = hi ? 12 : 8;
    for (let k = 0; k <= mS; k++) { const th = (k / mS) * JT.ths; lOut.push(sph(JT.rs + chS(th), th)); lIn.push(sph(JT.rs + chS(th) + 0.05, th)); }
    for (const [r, y] of RIM) { lOut.push([r, y]); lIn.push([r - 0.05, y - 0.04]); }
    for (const y of ys(-0.06, JT.bot, 14)) { lOut.push([rL(y), y]); lIn.push([rL(y) - tcL(y), y]); }
    mdAdd(cb, P0(lOut.concat(lIn.slice().reverse())));
    mdAdd(sp, L([[0, JT.bot]].concat(lIn.slice().reverse().map(([r, y]) => [Math.max(0, r - 0.002), y]))));
    C.add("cb", cb, BM.cb, { level: 1, grp: "jt", S: S0 });
    C.add("sp", sp, Object.assign({}, BM.sp, { s: 0.05 }), { level: 2, grp: "jt", S: S0 });
    // үений мөгөөрс (толгой ба аяга)
    const ac = md(), aO = [], aI = [], bO = [], bI = [];
    for (let k = 0; k <= m; k++) { const th = (k / m) * 1.3; aO.push(sph(JT.rh, th)); aI.push(sph(JT.rh - chH(th), th)); }
    for (let k = 0; k <= mS; k++) { const th = (k / mS) * JT.ths; bO.push(sph(JT.rs, th)); bI.push(sph(JT.rs + chS(th), th)); }
    mdAdd(ac, P0(aO.concat(aI.slice().reverse()))); mdAdd(ac, P0(bO.concat(bI.slice().reverse())));
    C.add("ac", ac, Object.assign({}, BM.ac, { s: 0.02 }), { level: 3, grp: "jt", S: S0 });
    // үений хөндий (шингэн): аяганы гадаргуу → хүрээ → синовын бүрхүүл → толгойн гадаргуу
    const jc = [[0, JT.HC - JT.rs]].concat(bO.slice(1)).concat(RIM).concat(MEM);
    const thU = Math.acos((JT.HC - 0.62) / JT.rh); for (let k = m; k >= 0; k--) { const th = (k / m) * thU; jc.push([JT.rh * Math.sin(th), JT.HC - JT.rh * Math.cos(th)]); }
    jc[jc.length - 1] = [0, JT.HC - JT.rh];
    C.add("jc", L(jc), { pat: 0, c1: "#f2e2a2", c2: "#e4cf86", s: 0.08, k: [0.25, 0, 0, 0], rough: 0.12, rim: "#fffbea", rimK: 0.5 }, { level: 2, grp: "jt", S: S0 });
    // синовын бүрхүүл, фиброз капсул, ясны хальс
    C.add("sm", Rg(MEM.concat(offset2(MEM, 0.045).reverse())), { pat: 0, c1: "#ef9fb2", c2: "#d77894", s: 0.04, k: [0.45, 0, 0, 0], rim: "#ffd6e0", rimK: 0.35 }, { level: 4, grp: "jt", S: S0 });
    const ci = [[0.556, -0.12]].concat(offset2(MEM, 0.047)).concat([[0.55, 0.78]]);
    C.add("fc", Rg(ci.concat(offset2(ci, 0.13).reverse())), { pat: 2, c1: "#f3e3dc", c2: "#7a4a6a", c3: "#ffffff", s: 0.03, k: [0.55, 0.35, 0.05, 2.0], dir: [0, 1, 0], rough: 0.35, rim: "#ffffff", rimK: 0.4 }, { level: 3, grp: "jt", S: S0 });
    const po = md(), pu = ys(0.8, JT.top, 10), pl = ys(JT.bot, -0.13, 12);
    mdAdd(po, Rg(pu.map((y) => [rU(y) + 0.004, y]).concat(pu.slice().reverse().map((y) => [rU(y) + 0.02, y]))));
    mdAdd(po, Rg(pl.map((y) => [rL(y) + 0.004, y]).concat(pl.slice().reverse().map((y) => [rL(y) + 0.02, y]))));
    C.add("po", po, BM.po, { level: 3, grp: "jt", S: S0 });
    // синовын атираа (хөндий рүү)
    const vms = []; for (const [a, r, y, s] of [[-0.5, 0.685, 0.1, 1], [-1.4, 0.7, 0.44, 0.8], [-2.3, 0.69, 0.16, 0.9], [-0.95, 0.7, 0.3, 0.7]]) vms.push(C.mat([Math.cos(a) * r, Y + y, Math.sin(a) * r], C.q("y", -a), [0.035 * s, 0.075 * s, 0.05 * s]));
    C.add("smv", C.blob(1, 1, 61, 0.15), { pat: 0, c1: "#ef9fb2", c2: "#d77894", s: 0.04, k: [0.45, 0, 0, 0], rim: "#ffd6e0", rimK: 0.35 }, { ms: vms, level: 4, grp: "jt" }); C.alias("smv", "sm");
  }

  /* ======== B2 · синовын бүрхүүл (эсийн түвшин) ======== */
  function buildSY() {
    const Y = BZ.sy.y, R = rng(5301), S0 = { lv: "sy", qv: "sy" }, nx = hi ? 40 : 24, nz = hi ? 14 : 8, xa = -2.15, xb = 2.15, z0 = -1.2, z1 = 0.3;
    const ys = (x, z) => Y + 0.85 + 0.06 * Math.sin(1.7 * x + 0.5) + 0.04 * Math.sin(2.3 * z);
    C.add("int", slabC(xa, xb, z0, z1, nx, nz, ys, () => Y + 0.22), flat("#f6e3ec", "#ecd0dc", 0.2, { kx: 0.4, rim: "#fff6fa" }), { level: 1, grp: "sy", S: S0 });
    C.add("sub", slabC(xa, xb, z0, z1, nx, nz, () => Y + 0.22, () => Y - 0.85), { pat: 2, c1: "#f3d6df", c2: "#7a4a70", c3: "#ffffff", s: 0.12, k: [0.45, 0.8, 0.12, 2.0], dir: [0, 0, 0], rim: "#fff2f6", rimK: 0.3 }, { level: 1, grp: "sy", S: S0 });
    C.add("fc2", slabC(xa, xb, z0, z1, nx, nz, () => Y - 0.85, () => Y - 1.3), { pat: 2, c1: "#f1dcd4", c2: "#6a3d66", c3: "#ffffff", s: 0.1, k: [0.6, 0.3, 0.06, 2.2], dir: [1, 0, 0], rim: "#ffffff", rimK: 0.35 }, { level: 1, grp: "sy", S: S0 }); C.alias("fc2", "fc");
    // A ба B синовиоцит (1–2 давхар, суурь мембрангүй)
    const A = [], B = [], An = [], Bn = [], Bp = [];
    const put = (x, y, z, isA, fr) => { const a = fr ? (R() - 0.5) * 0.4 : R() * TAU; if (isA) { A.push(C.mat([x, y, z], C.q("y", a), [0.3, 0.27, 0.28])); An.push(C.mat([x + 0.05, y + 0.02, z], C.q("y", a), [0.12, 0.1, 0.11])); } else { const q = C.q("z", (R() - 0.5) * 0.4).multiply(C.q("y", a)); B.push(C.mat([x, y, z], q, [0.5, 0.2, 0.3])); Bn.push(C.mat([x, y, z], q, [0.2, 0.08, 0.11])); const ax = [Math.cos(a), 0, -Math.sin(a)], dp = [ax[0] * 0.9, 0.43, ax[2] * 0.9]; Bp.push(C.mat([x + ax[0] * 0.32 + dp[0] * 0.2, y + 0.02 + dp[1] * 0.2, z + ax[2] * 0.32 + dp[2] * 0.2], C.qv([0, 1, 0], dp), [0.03, 0.11, 0.03])); } };
    for (const [yy, zs, dx] of [[0.6, [-0.02, -0.62, -1.1], 0.72], [0.4, [-0.32, -0.9], 0.85]]) for (const z of zs) { let fi = 0; for (let x = -1.95 + (zs.length === 2 ? 0.3 : 0); x < 2.05; x += dx) { const fr = z === -0.02, xx = x + (R() - 0.5) * 0.12, y = yy === 0.6 ? ys(xx, z) - 0.27 : Y + yy; put(xx, y, fr ? 0 : z + (R() - 0.5) * 0.06, fr ? fi++ % 3 === 1 : R() < 0.3, fr); } } // урд (зүсэлтийн) эгнээнд B, A, B ээлжилнэ
    const aM = flat("#f2a184", "#c9705a", 0.06, { kx: 0.8, rim: "#ffe2d6", rimK: 0.35 }), bM = flat("#b7a0e4", "#9a82d2", 0.08, { kx: 0.3, rim: "#f0e8ff", rimK: 0.35 }), nM = flat("#4a2c86", "#2e1a5a", 0.06, { rim: "#b9a2ff" }), bnM = flat("#6a54b4", "#54409a", 0.06, { rim: "#d4c6ff" });
    C.add("sya", C.blob(1, hi ? 2 : 1, 41, 0.12), aM, { ms: A, level: 3, grp: "sy", S: S0 });
    C.add("syan", C.blob(1, 1, 43, 0.06), nM, { ms: An, level: 4, grp: "sy" }); C.alias("syan", "sya");
    C.add("syb", C.blob(1, hi ? 2 : 1, 47, 0.08), bM, { ms: B, level: 3, grp: "sy", S: S0 });
    C.add("sybn", C.blob(1, 1, 53, 0.05), bnM, { ms: Bn, level: 4, grp: "sy" }); C.alias("sybn", "syb");
    C.add("sybp", capsule(1, 6, 2), bM, { ms: Bp, level: 3, grp: "sy" }); C.alias("sybp", "syb");
    // интимийн доорх: цонхорхой хялгасан судас, венул, өөх эс
    const fc = md(); for (const [z, y] of [[-0.01, 0.04], [-0.75, 0.0]]) mdAdd(fc, C.tube([[-2.2, Y + y, z], [-0.8, Y + y + 0.06, z + 0.04], [0.6, Y + y - 0.03, z - 0.03], [2.2, Y + y + 0.02, z]], 0.19, null, 30, 12));
    C.add("fcap", fc, BM.art, { level: 3, grp: "sy", S: S0 });
    C.add("ven", C.tube([[-2.2, Y - 0.42, -0.05], [0, Y - 0.4, -0.5], [2.2, Y - 0.45, -0.95]], 0.32, null, 24, 16), BM.vein, { level: 3, grp: "sy", S: S0 });
    const ad = []; for (const [x, y, z, s] of [[1.3, -0.42, -0.1, 1], [0.45, -0.6, 0.02, 0.8], [-1.4, -0.58, -1.0, 1]]) ad.push(C.mat([x, Y + y, z], C.q("y", R() * 0.5), [0.72 * s, 0.34 * s, 0.55 * s]));
    C.add("adi", C.blob(1, hi ? 2 : 1, 67, 0.05), { pat: 3, c1: "#fbf1dc", c2: "#6a4a7a", c3: "#e2c6a8", s: 2.0, k: [0, 0.06, 0, 0], rough: 0.3, rim: "#ffffff", rimK: 0.4 }, { ms: ad, level: 2, grp: "sy", S: S0 });
  }

  /* ======== B3 · үений мөгөөрсний бүсүүд ======== */
  function buildCA() {
    const Y = BZ.cart.y, R = rng(6101), S0 = { lv: "cart", qv: "cart" }, nx = hi ? 64 : 36, nz = 6, xa = -2.15, xb = 2.15, z0 = -1.0, z1 = 0.1, ss = hi ? 1 : 1.4;
    const ysf = (x) => Y + 1.0 + 0.006 * Math.sin(x * 4), w = (x) => 0.018 * Math.sin(x * 9 + 0.5) + 0.01 * Math.sin(x * 23), w2 = (x) => 0.03 * Math.sin(x * 13) + 0.015 * Math.sin(x * 31 + 1);
    const sl = (k, top, bot, p, lv) => C.add(k, slabC(xa, xb, z0, z1, nx, nz, top, bot), p, { level: lv || 1, grp: "cart", S: S0 });
    const col = (c1, dir) => ({ pat: 2, c1, c2: "#5a3f8a", c3: "#ffffff", s: 0.02, k: [0.45, 0.35, 0, 2.2], dir, rough: 0.3, rim: "#ffffff", rimK: 0.35 });
    sl("lsp", (x) => ysf(x), (x) => ysf(x) - 0.014, flat("#f6f2ff", "#e6e0f6", 0.02, { rim: "#ffffff", rimK: 0.6, rough: 0.15 }), 2);
    sl("sz1", (x) => ysf(x) - 0.014, () => Y + 0.7, col("#ece6f5", [1, 0, 0]));
    sl("sz2", () => Y + 0.7, () => Y - 0.2, col("#e2d9f0", [0, 0, 0]));
    sl("sz3", () => Y - 0.2, (x) => Y - 0.75 + w(x), col("#d6cbeb", [0, 1, 0]));
    sl("tdm", (x) => Y - 0.75 + w(x), (x) => Y - 0.782 + w(x), flat("#5b3f8a", "#46306e", 0.02, { rim: "#c8b4ff" }), 2);
    sl("ccz", (x) => Y - 0.782 + w(x), (x) => Y - 0.95 + w2(x), flat("#a48ccd", "#8a70bb", 0.03, { kx: 0.5, rim: "#e4d8ff" }));
    sl("cml", (x) => Y - 0.95 + w2(x), (x) => Y - 0.968 + w2(x), flat("#7a5a8a", "#5e4270", 0.02, { rim: "#e0c8f0" }), 2);
    sl("scb", (x) => Y - 0.968 + w2(x), () => Y - 1.22, b21({ s: 0.02, con: 0.45, lac: 0.45, mode: 1, can: 0.6, c1: "#f2c8d2", c2: "#5e3266", c3: "#e6b2c2" }));
    sl("tbb", () => Y - 1.22, () => Y - 1.48, { pat: 3, c1: "#c24a5a", c2: "#6e1a2a", c3: "#f2d2d0", s: 0.1, k: [0, 0.32, 0, 0], rough: 0.5, rim: "#ffd0d0", rimK: 0.2 });
    // хондроцитууд: зөвхөн зүсэлтийн хоёр нүүрэнд (урд z = 0, баруун x = XE) — тагт харагдана
    const cs = { chs: [], chm: [], chd: [], chh: [], terr: [] };
    const face = (u, y, dz, sc, rot, key) => { cs[key].push({ f: 0, u, y, dz, sc, rot }); };
    const run = (u0, u1) => {
      for (let u = u0; u < u1; u += 0.085 * ss) for (const y of [0.96, 0.92, 0.875, 0.825, 0.77, 0.72]) if (R() < 0.8) face(u + (R() - 0.5) * 0.05, y + (R() - 0.5) * 0.015, (R() - 0.5) * 0.02, [0.034, 0.009 + R() * 0.003, 0.028], (R() - 0.5) * 0.15, "chs");
      for (let u = u0; u < u1; u += 0.15 * ss) for (let y = 0.62; y > -0.14; y -= 0.14) { const cu = u + (R() - 0.5) * 0.06, cy = y + (R() - 0.5) * 0.05, nn = 1 + Math.floor(R() * 3.3), sp = 0.026; const off = nn === 1 ? [[0, 0]] : nn === 2 ? [[-sp, 0], [sp, 0]] : nn === 3 ? [[-sp, -sp * 0.6], [sp, -sp * 0.6], [0, sp * 0.8]] : [[-sp, -sp], [sp, -sp], [-sp, sp], [sp, sp]]; const rot = R() * 0.8; for (const [a, b] of off) { const r = 0.02 + R() * 0.005; face(cu + a * Math.cos(rot) - b * Math.sin(rot), cy + a * Math.sin(rot) + b * Math.cos(rot), (R() - 0.5) * 0.012, [r, r * 0.92, r], R(), "chm"); } const e = nn === 1 ? 0.034 : 0.06; cs.terr.push({ f: 0, u: cu, y: cy, dz: 0, sc: [e, nn > 2 ? e : e * 0.75, Math.min(e, 0.04)], rot }); }
      for (let u = u0; u < u1; u += 0.11 * ss) { const nn = 3 + Math.floor(R() * 3), cu = u + (R() - 0.5) * 0.03, y0 = -0.26 - R() * 0.06; for (let k = 0; k < nn; k++) face(cu + (R() - 0.5) * 0.008, y0 - k * 0.07, (R() - 0.5) * 0.012, [0.024, 0.028, 0.024], 0, "chd"); cs.terr.push({ f: 0, u: cu, y: y0 - ((nn - 1) * 0.07) / 2, dz: 0, sc: [0.04, 0.035 * nn + 0.02, 0.035], rot: 0 }); }
      for (let u = u0; u < u1; u += 0.3 * ss) face(u + R() * 0.15, -0.865 + (R() - 0.5) * 0.04, 0, [0.03, 0.03, 0.028], 0, "chh");
    };
    run(-2.1, 2.05);
    const front = {}; for (const k in cs) front[k] = cs[k].length;
    run(-0.98, 0.08); // баруун нүүр (u → z)
    const mk = (key) => cs[key].map((c, i) => i < front[key] ? C.mat([c.u, Y + c.y, c.dz], C.q("z", c.rot), c.sc) : C.mat([XE + c.dz, Y + c.y, c.u], C.q("y", Math.PI / 2).multiply(C.q("z", c.rot)), c.sc));
    const cU = C.blob(1, hi ? 1 : 0, 71, 0.06), cM = flat("#7d5fb5", "#5e4296", 0.02, { kx: 0.4, rim: "#e4d8ff", rimK: 0.35 }), Sc = { lv: "cart", qv: "cartz" }; // эсийг «олох» асуултад ойрын огтлолын харагдац
    C.add("terr", C.blob(1, hi ? 2 : 1, 73, 0.05), flat("#bba8de", "#a893d4", 0.04, { rim: "#f0e8ff", rimK: 0.25 }), { ms: mk("terr"), level: 2, grp: "cart", S: Sc });
    for (const k of ["chs", "chm", "chd", "chh"]) C.add(k, cU, cM, { ms: mk(k), level: 4, grp: "cart", S: Sc });
  }

  /* ======== B4 · өсөлтийн ялтас ======== */
  const GP = { cols: [] };
  function buildGP() {
    const Y = BZ.gpl.y, R = rng(7103), S0 = { lv: "gpl", qv: "gpl" }, nx = hi ? 48 : 28, nz = 6, xa = -2.15, xb = 2.15, z0 = -0.8, z1 = 0.1, st = hi ? 0.1 : 0.13;
    const sl = (k, top, bot, p, lv) => C.add(k, slabC(xa, xb, z0, z1, nx, nz, top, bot), p, { level: lv || 1, grp: "gpl", S: S0 });
    sl("eb", () => Y + 1.3, () => Y + 0.95, { pat: 3, c1: "#c24a5a", c2: "#6e1a2a", c3: "#f2d2d0", s: 0.1, k: [0, 0.32, 0, 0], rough: 0.5, rim: "#ffd0d0", rimK: 0.2 });
    sl("rz", () => Y + 0.95, () => Y + 0.55, flat("#ddd3ef", "#cfc3e8", 0.05, { kx: 0.3, rim: "#f6f0ff" }));
    sl("pz", () => Y + 0.55, () => Y - 0.15, flat("#d6cbea", "#c9bce4", 0.05, { kx: 0.3, rim: "#f6f0ff" }));
    sl("hz", () => Y - 0.15, () => Y - 0.7, flat("#cbbde6", "#bcaddc", 0.05, { kx: 0.3, rim: "#f6f0ff" }));
    sl("cz", () => Y - 0.7, () => Y - 0.86, flat("#9a7fc2", "#8064ae", 0.04, { kx: 0.45, rim: "#e0d2ff" }));
    // баганууд: урд нүүр (u = x) ба баруун нүүр (u = z)
    const cR = [], cP = [], cH = [], spc = [], wb = [], ob = [], ocl = [], cap = md();
    const put = (arr, f, u, y, dz, sc, rot) => arr.push(f ? C.mat([XE + dz, Y + y, u], C.q("y", Math.PI / 2).multiply(C.q("z", rot)), sc) : C.mat([u, Y + y, dz], C.q("z", rot), sc));
    GP.cols.length = 0;
    for (const [f, u0, u1] of [[0, -2.08, 2.02], [1, -0.75, 0.06]]) for (let u = u0; u < u1; u += st) {
      const cu = u + (R() - 0.5) * 0.012; GP.cols.push({ f, u: cu });
      for (let k = 0; k < 2; k++) if (R() < 0.75) put(cR, f, cu + (R() - 0.5) * 0.06, 0.6 + R() * 0.32, (R() - 0.5) * 0.01, [0.016, 0.014, 0.015], R(), 0);
      for (let y = 0.52; y > -0.13; y -= 0.036) put(cP, f, cu + (R() - 0.5) * 0.006, y, (R() - 0.5) * 0.006, [0.036, 0.011, 0.03], (R() - 0.5) * 0.12);
      let k = 0; for (let y = -0.2; y > -0.68; y -= 0.098, k++) { const t = k / 4; put(cH, f, cu, y, 0, [0.036 + 0.008 * t, 0.03 + 0.02 * t, 0.032 + 0.006 * t], 0); }
    }
    // ясжилтын бүс: шохойжсон мөгөөрсний цөм + ширхэгт яс, остеобласт, хялгасан судасны гогцоо, остеокласт
    let i = 0;
    for (const c of GP.cols) { if (c.f || i++ % 2) continue; for (const dz of [-0.004, -0.17]) { const x = c.u + st / 2, len = 0.62 - R() * 0.1; seg([x, Y - 0.71, dz], [x, Y - 0.71 - len, dz], 0.011, spc, 5); seg([x, Y - 0.8, dz], [x, Y - 0.71 - len, dz], 0.024, wb, 5); for (let y = -0.85; y > -0.71 - len + 0.04; y -= 0.085) for (const s of [-1, 1]) if (R() < 0.7) ob.push(C.mat([x + s * 0.034, Y + y, dz + (R() - 0.5) * 0.01], C.q("y", R()), [0.012, 0.022, 0.016])); } }
    for (const c of GP.cols) { if (c.f || R() < 0.6) continue; const x = c.u, dz = R() < 0.5 ? -0.02 : -0.12; mdAdd(cap, C.tube([[x - 0.022, Y - 1.4, dz], [x - 0.02, Y - 1.0, dz], [x - 0.012, Y - 0.8, dz], [x, Y - 0.765, dz], [x + 0.012, Y - 0.8, dz], [x + 0.02, Y - 1.0, dz], [x + 0.022, Y - 1.4, dz]], 0.011, null, 28, 6)); }
    for (const x of [-1.15, 0.6, 1.55]) ocl.push(C.mat([x, Y - 1.2, -0.05], C.q("z", 0.3), [0.06, 0.035, 0.05]));
    const cM = flat("#7d5fb5", "#5e4296", 0.02, { kx: 0.4, rim: "#e4d8ff", rimK: 0.35 }), cU = C.blob(1, hi ? 1 : 0, 71, 0.06);
    const Sc = { lv: "gpl", qv: "gplc" }, So = { lv: "gpl", qv: "gplo" }; // LOD-той эсийг «олох» асуултад ойрын харагдац
    C.add("gpr", cU, cM, { ms: cR, level: 4, grp: "gpl", S: Sc });
    C.add("gpp", cU, cM, { ms: cP, level: 4, grp: "gpl", S: Sc });
    C.add("gph", cU, flat("#ece4f8", "#d8cdee", 0.02, { kx: 0.3, rim: "#ffffff", rimK: 0.3 }), { ms: cH, level: 4, grp: "gpl", S: Sc });
    C.add("spc", capsule(4, 6, 2), flat("#8a78c4", "#6e5cae", 0.02, { rim: "#dcd2ff" }), { ms: spc, level: 4, grp: "gpl", S: So });
    C.add("wb", capsule(4, 8, 2), flat("#ee9fb4", "#d6849c", 0.02, { kx: 0.4, rim: "#ffd8e2" }), { ms: wb, level: 3, grp: "gpl", S: So });
    C.add("ob", C.blob(1, 1, 7, 0.07), flat("#8f70c8", "#6f52aa", 0.02, { rim: "#e2d4ff" }), { ms: ob, level: 5, grp: "gpl", S: S0 });
    C.add("vcap", cap, BM.art, { level: 5, grp: "gpl", S: S0 });
    C.add("oc", C.blob(1, 1, 3, 0.08), flat("#ee98ae", "#d27390", 0.02, { kx: 0.5, rim: "#ffd4e0" }), { ms: ocl, level: 5, grp: "gpl", S: S0 });
    C.add("rm", slabZ(xa, xb, Y - 1.42, Y - 0.86, nx, 8, (x, y) => -0.3 + 0.04 * Math.sin(x * 9 + y * 7), () => z0), Object.assign({}, BM.rm, { s: 0.025 }), { level: 1, grp: "gpl", S: S0 });
  }

  /* ---- шошго ---- */
  const DL = {}; // хөдөлгөөнт шошго (ремоделинг)
  const _m4 = new T.Matrix4(), _p = new T.Vector3();
  // instancing-ийн (урд нүүрэнд ойр) хамгийн ойр хуулбарын байрлал
  function instNear(key, t, zMax = 0.06) { const S = W.S.get(key); if (!S) return t; const m = S.mesh; let best = null, bd = Infinity; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, _m4); _p.setFromMatrixPosition(_m4); if (Math.abs(_p.z) > zMax || Math.abs(_p.x) > XE - 0.05) continue; const d = Math.hypot(_p.x - t[0], _p.y - t[1]); if (d < bd) { bd = d; best = [_p.x, _p.y, Math.min(_p.z, 0)]; } } return best || [t[0], t[1], 0]; }
  function addLabels(A) {
    for (const k in DL) delete DL[k];
    const mk = (txt, pos, k, lv, q = {}) => { const l = W.lab(txt, pos, Object.assign({ k, px: 12, prio: 4, off: [0, 0, 0], far: 30 }, q)); l.vf = q.ov ? () => curLv === null || curLv === lv : k && k in LODB ? () => curLv === lv && lodOn[k] !== false : () => curLv === lv; return l; };
    const ttl = { px: 13, prio: 9, near: 0, far: 400, bg: "#0b2340", ov: true }, FR = [0, 0.15, 1], EN = [1, 0, 0.3], reg = { px: 11, prio: 2, bg: "#3a4a5c" };
    const zs = A ? BZA : BZB, top = A ? { lb: 0.62, wd: 1.25, ost: 1.62, rem: 1.25 } : { jt: 1.6, sy: 1.25, cart: 1.25, gpl: 1.45 };
    for (const k of zs) mk(BZ[k].n, [-1.9, BZ[k].y + top[k], -0.4], null, k, Object.assign({ off: [0, 0.15, 0] }, ttl));
    if (A) {
      // 1 · урт яс (уртааш огтлолын нүүр z = 0)
      mk("Эпифиз", [1.72, 0.47, 0], null, "lb", reg); mk("Метафиз", [1.08, 0.43, 0], null, "lb", reg); mk("Диафиз", [0, 0.36, 0], null, "lb", reg);
      mk("Үений мөгөөрс", [1.935, 0.05, 0], "ac", "lb", { off: [0.06, 0.42, 0.1], nrm: FR });
      mk("Хөвсгөр яс, улаан чөмөг", [1.72, -0.12, 0], "sp", "lb", { off: [0.05, -0.42, 0.1], nrm: FR });
      mk("Өсөлтийн ялтас", [1.372, 0.24, 0], "gp", "lb", { off: [-0.1, 0.5, 0.1], nrm: FR });
      mk("Нягт яс", [0.35, 0.22, 0], "cb", "lb", { off: [0.15, 0.45, 0.1], nrm: FR });
      mk("Чөмөгний хөндий", [-0.45, -0.05, 0], "mc", "lb", { off: [0.05, -0.45, 0.1], nrm: FR });
      mk("Эндост", [0.62, -0.161, 0], "en", "lb", { off: [0.25, -0.38, 0.1], nrm: FR });
      mk("Ясны хальс", [-1.0, 0.296, -0.01], "po", "lb", { off: [-0.25, 0.32, 0.1] });
      mk("Тэжээлийн артери", [-0.5, 0.33, -0.04], "na", "lb", { off: [-0.35, 0.28, 0.1] });
      // 2 · шаантаг
      const Y = BZ.wd.y, yy = (v, z) => Y + v + cvz(z), oA = WDv.oA;
      mk("Ясны хальс: фиброз давхарга", [-1.35, yy(WD.yPo, 0), 0], "pf", "wd", { off: [-0.25, 0.4, 0.1] });
      mk("Остеоген давхарга", [-1.75, yy((WD.yPc + WD.yB) / 2, 0), 0], "pc", "wd", { off: [-0.45, 0.05, 0.1], nrm: FR });
      mk("Шарпейн ширхэг", [1.3, Y + 0.76 + lift(1.3) * 0.5 + cvz(-0.7), -0.7], "shf", "wd", { off: [0.35, 0.35, 0.1] });
      mk("Гадна тойргийн ялтас", [-0.15, yy(0.63, 0), 0], "lce", "wd", { off: [0.25, 0.45, 0.1], nrm: FR });
      mk("Хаверсын суваг (судас)", [-1.1, oA.c[1], 0], "hv", "wd", { off: [-0.45, 0.25, 0.1], nrm: FR });
      mk("Фолькманы суваг", [-0.66, yy(0.43, 0), 0], "vk", "wd", { off: [0.1, 0.42, 0.1], nrm: FR });
      const oe = OST.filter((o) => o.z < -0.3 && o.z > -1.1).sort((a, b) => b.y - a.y)[0] || OST[0];
      mk("Остеон (хөндлөн огтлол)", [XE, oe.c[1] + oe.r * 0.5, oe.z], "ost", "wd", { off: [0.4, 0.3, 0.1], nrm: EN });
      let ib = null, bd = 0; for (let z = -1.3; z < -0.2; z += 0.05) for (let y = WD.yI + 0.08; y < WD.yO - 0.08; y += 0.04) { let d = 9; for (const o of OST) d = Math.min(d, Math.hypot(o.z - z, o.y - y) - o.r); if (d > bd) { bd = d; ib = [z, y]; } }
      if (ib) mk("Завсрын ялтас", [XE, yy(ib[1], ib[0]), ib[0]], "il", "wd", { off: [0.4, -0.2, 0.1], nrm: EN });
      mk("Дотор тойргийн ялтас", [0.55, yy(-0.57, 0), 0], "lci", "wd", { off: [0.3, -0.3, 0.1], nrm: FR });
      mk("Эндост", [-0.6, yy(WD.yE - 0.011, 0), 0], "en", "wd", { off: [-0.3, -0.32, 0.1], nrm: FR });
      mk("Трабекул", instNear("tb2", [0.4, Y - 0.95]), "tb", "wd", { off: [0.3, -0.3, 0.15] });
      mk("Улаан чөмөг", [-1.55, Y - 1.0, -0.47], "rm", "wd", { off: [-0.35, -0.25, 0.15] });
      mk("Ясны хальсны судас", [-1.7, yy(WD.yPo + 0.035, -0.35), -0.35], "pa", "wd", { off: [-0.25, 0.32, 0.1] });
      // 3 · остеон
      const Yo = BZ.ost.y, zc = OS.zc, hS = (OS.R - OS.rc) / OS.N;
      mk("Ялтас (ширхэг ээлжилнэ)", [0.3, Yo + OS.R - 1.0 * hS, zc + 0.25], "lam", "ost", { off: [-0.1, 0.5, 0.25] });
      mk("Цементийн шугам", [1.85, Yo + OS.R + 0.02, zc + 0.3], "cem", "ost", { off: [0.15, 0.42, 0.2] });
      mk("Лакун, каналикул", [XE, Yo + 0.78, zc + 0.42], "lam", "ost", { off: [0.45, 0.3, 0.1], nrm: EN });
      mk("Хаверсын суваг", [XE, Yo + 0.2, zc + 0.26], "hcl", "ost", { off: [0.5, 0.0, 0.15], nrm: EN });
      mk("Сул холбогч эд", [-0.88, Yo + 0.2, zc + 0.12], "hct", "ost", { off: [-0.25, 0.4, 0.15] });
      mk("Хялгасан судас", [-1.55, Yo + 0.1, zc + 0.1], "hca", "ost", { off: [-0.25, 0.35, 0.2] });
      mk("Венул", [-1.35, Yo - 0.06, zc - 0.1], "hve", "ost", { off: [-0.3, -0.3, 0.2] });
      mk("Мэдрэлийн ширхэг", [-1.2, Yo - 0.19, zc + 0.06], "hnv", "ost", { off: [0.1, -0.42, 0.2] });
      // 4 · ремоделинг
      const Yr = BZ.rem.y;
      mk("Остеобласт", [-1.5, Yr + 0.62, -0.03], "ob", "rem", { off: [-0.2, 0.45, 0.1] });
      mk("Остеоид", [-1.8, Yr + 0.14, 0], "od", "rem", { off: [-0.3, -0.3, 0.1], nrm: FR });
      mk("Хучаас эс", [-0.5, Yr + 0.07, -0.02], "lc", "rem", { off: [0.0, 0.42, 0.1] });
      DL.oc = mk("Остеокласт", [RMv.xp, Yr, 0], "oc", "rem", { off: [0.1, 0.45, 0.1] });
      DL.rb = mk("Атираат хүрээ", [RMv.xp, Yr, 0], "rb", "rem", { off: [-0.55, -0.15, 0.1] });
      DL.sz = mk("Битүүмжлэх бүс", [RMv.xp, Yr, 0], "sz", "rem", { off: [0.45, -0.1, 0.1] });
      DL.hl = mk("Хаушипийн лакун", [RMv.xp, Yr, 0], "hl", "rem", { off: [0.35, -0.35, 0.1] });
      DL.cl = mk("Цементийн (эргэлтийн) шугам", [RMv.xp, Yr, 0], "hl", "rem", { off: [0.35, -0.35, 0.1] });
      { const f0 = DL.hl.vf, f1 = DL.cl.vf; DL.hl.vf = () => f0() && day < 36; DL.cl.vf = () => f1() && day >= 36; }
      mk("Эрдэсжсэн матрикс", [0.1, Yr - 1.9, 0], "bm", "rem", { off: [0.2, -0.3, 0.1], nrm: FR });
      mk("Остеоцит", [OCY[0][0], Yr + OCY[0][1], 0], "ocy", "rem", { off: [-0.35, -0.3, 0.1] });
      mk("Лакун", [OCY[1][0] + 0.38, Yr + OCY[1][1], 0], "lac", "rem", { off: [0.35, -0.3, 0.1] });
      mk("Каналикул (сэжүүр)", [-1.0, Yr - 1.08, -0.02], "can", "rem", { off: [0.15, 0.35, 0.1] });
      moveDL();
    } else {
      // 1 · үе
      mk("Үений мөгөөрс", [0.252, 0.2, 0], "ac", "jt", { off: [0.6, 0.18, 0.1], nrm: FR });
      mk("Үений мөгөөрс", [0.27, 0.024, 0], "ac", "jt", { off: [0.6, -0.22, 0.1], nrm: FR });
      mk("Үений хөндий (шингэн)", [0.655, 0.22, 0], "jc", "jt", { off: [0.42, 0.12, 0.1], nrm: FR });
      mk("Синовын бүрхүүл", [-0.715, 0.36, 0], "sm", "jt", { off: [-0.35, 0.22, 0.1], nrm: FR });
      mk("Фиброз капсул", [-0.8, 0.12, 0], "fc", "jt", { off: [-0.35, -0.2, 0.1], nrm: FR });
      mk("Нягт яс", [0.355, 1.1, 0], "cb", "jt", { off: [0.35, 0.15, 0.1], nrm: FR });
      mk("Хөвсгөр яс", [-0.15, 0.75, 0], "sp", "jt", { off: [-0.5, 0.25, 0.1], nrm: FR });
      mk("Ясны хальс", [-0.395, -0.9, 0], "po", "jt", { off: [-0.35, -0.1, 0.1], nrm: FR });
      // 2 · синовын бүрхүүл
      const Ys = BZ.sy.y;
      mk("Интим (суурь мембрангүй)", [1.8, Ys + 0.75, 0], "int", "sy", { off: [0.3, 0.32, 0.1], nrm: FR });
      mk("A синовиоцит", instNear("sya", [-0.6, Ys + 0.6]), "sya", "sy", { off: [-0.2, 0.42, 0.15] });
      mk("B синовиоцит", instNear("syb", [0.7, Ys + 0.6]), "syb", "sy", { off: [0.2, 0.45, 0.15] });
      mk("Интимийн доорх сул эд", [0.9, Ys - 0.65, 0], "sub", "sy", { off: [0.3, -0.15, 0.1], nrm: FR });
      mk("Цонхорхой хялгасан судас", [-1.6, Ys + 0.08, 0], "fcap", "sy", { off: [-0.3, 0.3, 0.1], nrm: FR });
      mk("Венул", [-1.45, Ys - 0.42, 0], "ven", "sy", { off: [0.1, -0.5, 0.1], nrm: FR });
      mk("Өөх эс", [1.3, Ys - 0.42, 0], "adi", "sy", { off: [0.3, -0.4, 0.1], nrm: FR });
      mk("Фиброз капсул", [-0.3, Ys - 1.08, 0], "fc", "sy", { off: [0.1, -0.35, 0.1], nrm: FR });
      // 3 · мөгөөрс
      const Yc = BZ.cart.y, L3 = { off: [-0.5, 0, 0.1], nrm: FR }, R3 = { off: [0.5, 0, 0.1], nrm: FR };
      mk("Гялгар ялтас", [-1.9, Yc + 0.995, 0], "lsp", "cart", Object.assign({}, L3, { off: [-0.3, 0.3, 0.1] }));
      mk("Гадаргуугийн бүс", [-1.95, Yc + 0.85, 0], "sz1", "cart", L3);
      mk("Завсрын бүс", [-1.95, Yc + 0.25, 0], "sz2", "cart", L3);
      mk("Гүн (цацраг) бүс", [-1.95, Yc - 0.48, 0], "sz3", "cart", L3);
      mk("Tidemark", [-1.95, Yc - 0.766, 0], "tdm", "cart", L3);
      mk("Шохойжсон мөгөөрс", [-1.95, Yc - 0.87, 0], "ccz", "cart", Object.assign({}, L3, { off: [-0.5, -0.12, 0.1] }));
      mk("Субхондрал яс", [-1.95, Yc - 1.1, 0], "scb", "cart", Object.assign({}, L3, { off: [-0.5, -0.2, 0.1] }));
      mk("Хавтгай хондроцит", instNear("chs", [1.2, Yc + 0.9]), "chs", "cart", R3);
      mk("Изоген бүлэг", instNear("chm", [1.25, Yc + 0.3]), "chm", "cart", R3);
      mk("Территориал матрикс", instNear("terr", [1.2, Yc + 0.05]), "terr", "cart", R3);
      mk("Баганан хондроцит", instNear("chd", [1.25, Yc - 0.45]), "chd", "cart", R3);
      mk("Цементийн шугам", [1.6, Yc - 0.959, 0], "cml", "cart", Object.assign({}, R3, { off: [0.45, -0.15, 0.1] }));
      mk("Трабекул, чөмөг", [1.4, Yc - 1.35, 0], "tbb", "cart", Object.assign({}, R3, { off: [0.4, -0.2, 0.1] }));
      // 4 · өсөлтийн ялтас
      const Yg = BZ.gpl.y;
      mk("Эпифизийн яс", [-1.95, Yg + 1.12, 0], "eb", "gpl", L3);
      mk("Нөөц бүс", [-1.95, Yg + 0.75, 0], "rz", "gpl", L3);
      mk("Үржлийн бүс", [-1.95, Yg + 0.2, 0], "pz", "gpl", L3);
      mk("Томролтын бүс", [-1.95, Yg - 0.42, 0], "hz", "gpl", L3);
      mk("Шохойжилтын бүс", [-1.95, Yg - 0.78, 0], "cz", "gpl", L3);
      mk("Үржлийн хондроцит (багана)", instNear("gpp", [1.3, Yg + 0.2]), "gpp", "gpl", R3);
      mk("Томорсон хондроцит", instNear("gph", [1.3, Yg - 0.45]), "gph", "gpl", R3);
      mk("Холимог спикул (мөгөөрс + яс)", instNear("wb", [0.6, Yg - 1.1]), "wb", "gpl", Object.assign({}, R3, { off: [0.45, -0.2, 0.15] }));
      mk("Хялгасан судасны гогцоо", [-0.4, Yg - 0.95, -0.02], "vcap", "gpl", { off: [-0.4, -0.4, 0.15] });
      mk("Остеобласт", instNear("ob", [-1.0, Yg - 1.0], 0.1), "ob", "gpl", { off: [-0.35, -0.35, 0.15] });
      mk("Улаан чөмөг", [1.5, Yg - 1.3, -0.32], "rm", "gpl", { off: [0.35, -0.25, 0.15] });
    }
  }
  // ремоделингийн шошгыг хонхор, остеокласттай хамт хөдөлгөнө
  function moveDL() {
    if (!DL.oc) return; const d = day, Y = BZ.rem.y, sf = (x, z) => Y - dMin(d) * pitP(x, z), cx = RMv.xp;
    DL.oc.a.position.set(cx - 0.3, sf(cx - 0.3, 0) + 0.45, 0); DL.rb.a.position.set(cx - 0.25, sf(cx - 0.25, 0) + 0.07, 0);
    DL.sz.a.position.set(cx + 0.73, sf(cx + 0.73, 0) + 0.02, 0); const xh = cx - 0.75; DL.hl.a.position.set(xh, Y - dEro(d) * pitP(xh, 0) + 0.005, 0); DL.cl.a.position.copy(DL.hl.a.position);
  }

  /* ---- харагдац, жагсаалт ---- */
  function setViews() {
    const xv = cut ? xc : 0.2;
    const A = [
      { k: "all", n: "Ерөнхий (4 шат)", dir: [0.55, 0.2, 1], c: [0, -4.45, -0.45], h: [2.3, 5.7, 1.0], m: 0.96 },
      { k: "lb", n: "1 · Урт яс", dir: [0.22, 0.2, 1], c: [0, 0, 0], h: [2.1, 0.5, 0.35] },
      { k: "lbe", n: "Эпифиз, өсөлтийн ялтас", dir: [0.3, 0.25, 1], c: [1.55, 0, 0], h: [0.5, 0.5, 0.3] },
      { k: "lbx", n: "Диафизийн хөндлөн огтлол", dir: [1, 0.22, 0.3], c: [xv, 0, -0.1], h: [0.05, 0.35, 0.3] },
      { k: "wd", n: "2 · Нягт ба хөвсгөр яс", dir: [0.55, 0.38, 1], c: [0, BZ.wd.y - 0.15, -0.5], h: [2.2, 1.15, 0.9] },
      { k: "wdx", n: "Остеонуудын хөндлөн огтлол", dir: [1, 0.25, 0.3], c: [XE, BZ.wd.y - 0.1, -0.6], h: [0.05, 1.05, 0.9] },
      { k: "wdp", n: "Ясны хальс, Шарпейн ширхэг", dir: [0.55, 0.6, 1], c: [1.25, BZ.wd.y + 0.8, -0.6], h: [0.5, 0.3, 0.75] },
      { k: "ost", n: "3 · Остеон", dir: [0.35, 0.35, 1], c: [0, BZ.ost.y, OS.zc], h: [2.1, 1.4, 1.4] },
      { k: "ostx", n: "Остеоны хөндлөн огтлол", dir: [1, 0.12, 0.18], c: [XE, BZ.ost.y, OS.zc], h: [0.05, 1.38, 1.38] },
      { k: "ostt", n: "Телескоп ялтас, сувгийн агуулга", dir: [-0.55, 0.35, 1], c: [-0.7, BZ.ost.y, OS.zc], h: [1.2, 1.4, 1.4] },
      { k: "rem", n: "4 · Ремоделинг", dir: [0.42, 0.38, 1], c: [0, BZ.rem.y - 0.45, -0.45], h: [2.2, 1.3, 0.8] },
      { k: "remoc", n: "Остеокласт, Хаушипийн лакун", dir: [0.25, 0.25, 1], c: [RMv.xp, BZ.rem.y - 0.5, -0.1], h: [1.15, 0.8, 0.4] },
      { k: "remob", n: "Остеобласт, остеоид", dir: [0.4, 0.42, 1], c: [-1.5, BZ.rem.y + 0.35, -0.4], h: [0.7, 0.6, 0.65] },
      { k: "remocy", n: "Остеоцитын тор", dir: [0.3, 0.22, 1], c: [-0.3, BZ.rem.y - 1.3, -0.25], h: [1.75, 0.7, 0.45] },
    ];
    const B = [
      { k: "all", n: "Ерөнхий (4 шат)", dir: [0.5, 0.2, 1], c: [0, -4.8, -0.4], h: [2.3, 6.4, 1.0], m: 0.96 },
      { k: "jt", n: "1 · Синовын үе", dir: [0.3, 0.18, 1], c: [0, 0.05, 0], h: [1.0, 1.45, 0.8] },
      { k: "jtc", n: "Үений хөндий, бүрхүүл", dir: [0.3, 0.2, 1], c: [0.5, 0.25, 0], h: [0.38, 0.42, 0.25] },
      { k: "sy", n: "2 · Синовын бүрхүүл", dir: [0.45, 0.35, 1], c: [0, BZ.sy.y - 0.2, -0.4], h: [2.2, 1.15, 0.8] },
      { k: "syc", n: "Интим: A ба B синовиоцит", dir: [0.3, 0.45, 1], c: [-0.5, BZ.sy.y + 0.55, -0.25], h: [0.95, 0.45, 0.45] },
      { k: "cart", n: "3 · Үений мөгөөрс", dir: [0.35, 0.2, 1], c: [0, BZ.cart.y - 0.2, -0.3], h: [2.2, 1.35, 0.6] },
      { k: "cartz", n: "Мөгөөрсний бүсүүд (огтлол)", dir: [0.12, 0.08, 1], c: [-0.6, BZ.cart.y - 0.05, 0], h: [0.75, 1.25, 0.05] },
      { k: "cartd", n: "Tidemark, шохойжсон мөгөөрс", dir: [0.1, 0.08, 1], c: [0.4, BZ.cart.y - 0.82, 0], h: [0.4, 0.25, 0.03] },
      { k: "gpl", n: "4 · Өсөлтийн ялтас", dir: [0.3, 0.2, 1], c: [0, BZ.gpl.y - 0.05, -0.3], h: [2.2, 1.45, 0.6] },
      { k: "gplc", n: "Хондроцитын баганууд", dir: [0.1, 0.08, 1], c: [-0.7, BZ.gpl.y + 0.15, 0], h: [0.42, 0.95, 0.04] },
      { k: "gplo", n: "Ясжилтын бүс", dir: [0.35, 0.25, 1], c: [-0.3, BZ.gpl.y - 1.05, -0.1], h: [0.65, 0.45, 0.25] },
    ];
    W.views(kind === "joint" ? B : A);
  }
  function setLegend() {
    if (kind === "joint") W.legend([{ k: "g.bn", n: "Яс (нягт, хөвсгөр, субхондрал)", c: BM.cb.c1, ks: ["cb", "sp", "scb", "tbb", "eb"] }, { k: "g.ac", n: "Үений мөгөөрс, бүсүүд", c: "#c9d6ee", ks: ["ac", "lsp", "sz1", "sz2", "sz3"] },
      { k: "g.cal", n: "Tidemark, шохойжсон мөгөөрс", c: "#7a5aa8", ks: ["tdm", "ccz", "cml"] }, { k: "g.ch", n: "Хондроцит, территориал матрикс", c: "#7d5fb5", ks: ["chs", "chm", "chd", "chh", "terr"] },
      { k: "g.syn", n: "Синовын бүрхүүл, синовиоцит", c: "#ef9fb2", ks: ["sm", "smv", "int", "sya", "syan", "syb", "sybn", "sybp"] }, { k: "jc", n: "Үений хөндий (шингэн)", c: "#cfe3f2" },
      { k: "g.fc", n: "Капсул, ясны хальс", c: "#f3e3dc", ks: ["fc", "fc2", "po"] }, { k: "g.sub", n: "Интимийн доорх эд, судас, өөх", c: "#f3d6df", ks: ["sub", "fcap", "ven", "adi"] },
      { k: "g.gp", n: "Өсөлтийн ялтасны бүсүүд", c: "#d6cbea", ks: ["rz", "pz", "hz", "cz"] }, { k: "g.gpc", n: "Ялтасны хондроцитууд", c: "#7d5fb5", ks: ["gpr", "gpp", "gph"] },
      { k: "g.os", n: "Ясжилт: спикул, остеобласт, судас", c: "#ee9fb4", ks: ["spc", "wb", "ob", "vcap", "oc", "rm"] }], "Бүтэц");
    else W.legend([{ k: "g.lb", n: "Урт яс (нягт, хөвсгөр, чөмөг)", c: BM.cb.c1, ks: ["cb", "sp", "mc", "gp", "ac"] }, { k: "g.po", n: "Ясны хальс, эндост, Шарпей", c: BM.pf.c1, ks: ["po", "pf", "pc", "en", "en1", "shf"] },
      { k: "g.ost", n: "Остеон, ялтас", c: "#e9c9b8", ks: ["ost", "lam", "cem", "il", "lce", "lci"] }, { k: "g.ves", n: "Суваг, судас, мэдрэл", c: BM.art.c1, ks: ["na", "hv", "hv2", "vk", "pa", "pv", "hca", "hve", "hnv", "hcl", "hct"] },
      { k: "g.tb", n: "Трабекул, улаан чөмөг", c: BM.rm.c1, ks: ["tb", "tb2", "rm"] }, { k: "g.bm", n: "Матрикс, остеоид, цементийн шугам", c: "#f1bfcc", ks: ["bm", "od", "od2", "hl"] },
      { k: "g.ob", n: "Остеобласт, хучаас эс", c: "#8f70c8", ks: ["ob", "obn", "lc"] }, { k: "g.oc", n: "Остеокласт", c: "#ee98ae", ks: ["oc", "ocn", "rb", "sz"] }, { k: "g.ocy", n: "Остеоцит, лакун, каналикул", c: "#9b7ad0", ks: ["ocy", "ocyn", "lac", "can"] }], "Бүтэц");
  }

  /* ---- зүсэлт, ремоделинг, график ---- */
  let cut = false, xc = 0.2, half = true, pendCut = false, lastCut = 0;
  function setCut() {
    cut = !!P.cut; xc = clamp(fin(P.xc, 0.2), -2, 2); half = P.half !== false;
    W.plane(0, [-1, 0, 0], xc, cut); W.plane(1, [0, 0, -1], 0, half);
    W.clipBox.max.x = cut ? xc : XE; W.clipBox.max.z = half ? 0 : 40;
  }
  function whereX(x) { const t = Math.abs(x); return t > 1.62 ? "эпифиз (үений мөгөөрс, хөвсгөр яс)" : t > 1.36 ? "эпифиз / өсөлтийн ялтас" : t > 0.74 ? "метафиз (хөвсгөр яс)" : "диафиз (нягт яс + чөмөгний хөндий)"; }
  const um4 = BZ.rem.um;
  function setChart() {
    if (kind === "joint") { X.chartCfg({ x: "Ялтасны гүн (нөөц бүсээс), мкм", y: "Хондроцитын өндөр (уртааш), мкм", xr: [0, 900], yr: [0, 45], series: [{ n: "Эсийн өндөр (загварын)", c: "#7c3aed" }], lines: [{ x: 160, n: "үржил", c: "#64748b" }, { x: 440, n: "томрол", c: "#64748b" }, { x: 660, n: "шохойжилт", c: "#64748b" }] });
      const pts = []; for (let d = 0; d <= 900; d += 5) { const h = d < 160 ? 11 : d < 440 ? 9 : d < 660 ? 24 + 16 * sstep((d - 440) / 220) : d < 700 ? 40 * (1 - sstep((d - 660) / 40)) : 0; pts.push([d, Math.round(h * 10) / 10]); } X.plotSet(0, pts); return; }
    X.chartCfg({ x: "Ремоделингийн хугацаа, хоног", y: "Гүн (анхны гадаргуугаас), мкм", xr: [0, 180], yr: [0, 35], series: [{ n: "Хонхор / остеоид", c: "#c026d3" }, { n: "Эрдэсжилтийн шугам", c: "#2563eb" }, { n: "Одоо", c: "#e11d48" }], lines: [{ x: Math.round(day), n: Math.round(day) + " хоног", c: "#e11d48" }] });
    const a = [], b = []; for (let d = 0; d <= 180; d += 2) { a.push([d, +(dOst(d) * um4).toFixed(1)]); b.push([d, +(dMin(d) * um4).toFixed(1)]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[Math.round(day), +(dOst(day) * um4).toFixed(1)]]);
  }
  function setDay(v, fromUser) {
    day = clamp(fin(v, 18), 0, 180); layoutRM(false); moveDL();
    if (kind !== "joint") { X.plotSet(2, [[Math.round(day), +(dOst(day) * um4).toFixed(1)]]); X.chartCfg({ lines: [{ x: Math.round(day), n: Math.round(day) + " хоног", c: "#e11d48" }] }); }
    void fromUser;
  }
  function setAnim(on) {
    animOn = !!on && kind !== "joint"; if (V.playing !== animOn) V.playing = animOn;
    if (!animOn) X.setParam("ph", Math.round(day));
    X.act("anim", { n: animOn ? "Ремоделингийг зогсоох" : "Ремоделинг (анимаци)", on: animOn });
  }
  // самбар: «Үе» загварт ремоделингийн гулсуурыг нууж, «Шат» жагсаалтад зөвхөн тухайн загварын шатыг үлдээнэ.
  // X.paramVis самбар дахин зурагдахад ч хадгалагдана; гэхдээ сонголтыг зөвхөн option[hidden]-ээр шүүдэг бөгөөд iOS Safari
  // үүнийг үл тоодог тул нөгөө загварын шатыг disabled ч болгоно (paramVis байхгүй хуучин хөдөлгүүрт — шууд DOM-оор)
  function panel() {
    const off = (val) => !!val && val !== "all" && modelOf(val) !== kind;
    try {
      if (X.paramVis) { X.paramVis("ph", kind !== "joint"); X.paramVis("lv", true, ["all"].concat(kind === "joint" ? BZB : BZA)); }
      else for (const el of document.querySelectorAll('.lab-side [data-p="ph"]')) { const row = el.closest(".lab-pr"); if (row) row.style.display = kind === "joint" ? "none" : ""; }
      for (const el of document.querySelectorAll('.lab-side select[data-p="lv"]')) for (const o of el.options) { o.hidden = off(o.value); o.disabled = off(o.value); }
    } catch { /* самбаргүй */ }
  }
  function setXr() {
    const xr = ["il", "lce", "lci", "pf", "pc", "en", "cem", "bm", "lac", "od", "od2", "fc", "int", "sub", "fc2", "lsp", "sz1", "sz2", "sz3", "ccz", "rz", "pz", "hz", "cz", "terr", "jc"];
    for (const k of xr) { const S = W.S.get(k); if (S) S.xr = true; }
    const qx = { ost: ["il", "lce", "lci", "pf", "pc"], hv: ["il", "lce", "pf", "pc"], vk: ["il", "lce", "pf", "pc"], shf: ["pf", "pc"], ocy: ["bm", "lac", "od"], can: ["bm", "lac", "od"], lac: ["bm"], na: ["cb", "mc"], hca: ["hct"], hve: ["hct"], hnv: ["hct"], sya: ["int"], syb: ["int"], chs: ["sz1", "terr"], chm: ["sz2", "terr"], chd: ["sz3", "terr"], chh: ["ccz"], terr: ["sz2", "sz3"], gpr: ["rz"], gpp: ["pz"], gph: ["hz"] };
    for (const [k, v] of Object.entries(qx)) { const S = W.S.get(k); if (S) S.qx = v; }
  }

  /* ---- барих ---- */
  const JK = new Set(["jc", "sm", "fc", "sya", "syb", "int", "sub", "fcap", "ven", "adi", "lsp", "sz1", "sz2", "sz3", "tdm", "ccz", "cml", "scb", "tbb", "chs", "chm", "chd", "chh", "terr", "eb", "rz", "pz", "hz", "cz", "gpr", "gpp", "gph", "spc", "wb", "vcap"]);
  const modelOf = (k) => (JK.has(k) || BZB.includes(k) ? "joint" : "bone");
  function build(v) {
    const t0 = performance.now(), A = v !== "joint";
    if (animOn) setAnim(false);
    W.clear(); culled.clear(); C.ovr = {}; for (const k in RS) delete RS[k]; rmLast = -1; kind = A ? "bone" : "joint";
    W.zones = A ? ZA : ZB; curLv = null;
    // «Шат» нөгөө загварынх хэвээр үлдвэл төлөв сэргээхэд (← Буцах, хамтрагч) загвар хооронд дахин дахин шилжинэ
    if (P.lv && P.lv !== "all" && modelOf(P.lv) !== kind) { P.lv = "all"; X.setParam("lv", "all"); }
    if (A) { buildLB(); buildWD(); buildOS(); buildRM(); } else { buildJT(); buildSY(); buildCA(); buildGP(); }
    for (const S of W.list) { const S1 = W.S.get(S.alias || S.key) || S; if (!S.lv) S.lv = S1.lv; if (!S.qv) S.qv = S1.qv; }
    setXr();
    W.plane(2, [1, 0, 0], XE); W.plane(3, [-1, 0, 0], XE);
    setCut(); W.recut(true);
    addLabels(A); setViews(); setLegend(); setChart(); C.applyVis();
    X.act("anim", { n: A ? "Ремоделинг (анимаци)" : "Ремоделинг («Ясны эд» загварт)", on: false });
    W.buildMs = performance.now() - t0; built = true;
    panel(); setTimeout(panel, 0);
    W.reveal();
  }
  function ensure(v) { if (kind !== v) { if (W.quiz.on) W.quiz.stop(); P.v = v; X.setParam("v", v); build(v); } }
  // асуултын сан зөвхөн загвараас хамаарна (ремоделингийн хугацаанаас биш) — хамтрагч, «← Буцах» нэг seed-ээс ижил жагсаалт бүтээнэ;
  // ≥ 33 хоногт нуугдсан остеокластын бүлгийн асуултыг C.onPrep шимэгдэлтийн үе (18 хоног) руу буцааж харуулна
  const POOL = () => C.pool(BINFO);
  const pk = new Set();
  W.step = (what, v) => {
    if (what === "pick") {
      X.step(0); pk.add(v);
      if (["pf", "pc", "ost", "vk", "shf"].filter((k) => pk.has(k)).length >= 3) X.step(1);
      if (pk.has("lam") && pk.has("cem") && (pk.has("hca") || pk.has("hve"))) X.step(2);
      if ((v === "ocy" || v === "can") && C.xr) X.step(4);
      if (pk.has("sya") && pk.has("syb")) X.step(5);
      if (pk.has("tdm") && pk.has("sz3") && pk.has("hz")) X.step(6);
    } else if (what === "quiz" && v >= 70) X.step(7);
  };
  // асуулт остеокластын бүлгийнх боловч шалгалтын явцад хугацааг ≥ 33 хоног болгосноор нуугдсан бол шимэгдэлтийн үе (18 хоног) руу буцаана
  const OCQ = new Set(["oc", "rb", "sz"]);
  C.onPrep = (S, type) => {
    if (S.lv) curLv = S.lv;
    if (kind === "bone" && RS.oc && OCQ.has(S.key) && RS.oc.def === 2) {
      if (animOn) setAnim(false);
      day = 18; layoutRM(true); setDay(18); X.setParam("ph", 18);
      W.prepQuiz(S.key, type); // layoutRM → applyVis асуултын тодруулгыг арилгасан тул дахин бэлтгэнэ (def = 0 тул давтагдахгүй)
    }
  };
  function startQuiz() { if (animOn) setAnim(false); C.ovr = {}; C.xr = false; if (P.xray) X.setParam("xray", false); C.applyVis(); W.quiz.start(POOL()); }

  /* ---- кадр ---- */
  const LODB = { chs: 0.006, chm: 0.008, chd: 0.008, chh: 0.01, terr: 0.01, gpr: 0.01, gpp: 0.01, gph: 0.01, spc: 0.008, wb: 0.01 }, lodOn = {}, _c = new T.Vector3(), _b = new T.Vector3();
  function lod() {
    if (kind !== "joint") return;
    const cv = V.renderer && V.renderer.domElement, H = (cv && cv.clientHeight) || 600, tf = (2 * Math.tan(((V.camera.fov || 35) * Math.PI) / 360)) / H; V.camera.getWorldPosition(_c);
    // сонгосон бүтэц ба шалгалтын идэвхтэй асуултын шатны бүх эс LOD-оор нуугдахгүй (зөвхөн хариултынх биш — тэгвэл хариулт тодорно)
    const qq = W.quiz.on ? W.quiz.list[W.quiz.i] : null, qS = qq ? W.S.get(qq.k) : null, qLv = qS ? qS.lv : null;
    for (const k in LODB) { const S = W.S.get(k); if (!S || !BZ[S.lv] || culled.has(S)) continue; const Yl = BZ[S.lv].y; _b.set(clamp(_c.x, -XE, XE), clamp(_c.y, Yl - 1.3, Yl + 1.3), clamp(_c.z, -0.8, 0.1));
      const on = k === W.sel || (!!qLv && S.lv === qLv) || Math.max(0.2, _c.distanceTo(_b)) * tf < LODB[k]; lodOn[k] = on; const v = on && S.state !== 2; if (S.mesh.visible !== v) S.mesh.visible = v; if (S.cap) { const cv2 = v && !!S.hasCap && S.state === 0 && !S.fading; if (S.cap.visible !== cv2) S.cap.visible = cv2; } }
  }
  // шатны хайрцаг камерын харагдах талбайгаас гарвал түүний бүх бүтцийг (таг нь frustumCulled = false) зурахгүй — draw call хэмнэнэ
  const _fr = new T.Frustum(), _pm = new T.Matrix4(), _bx = new T.Box3(), culled = new Set();
  // шат бүрийн геометрийн хүрээ: [y доод, y дээд, z ар, z урд] (шатны төвөөс)
  const ZBX = { lb: [-0.55, 0.55, -0.5, 0.5], wd: [-1.45, 1.3, -1.6, 0.4], ost: [-1.5, 1.5, -2.9, 0.15], rem: [-2.15, 1.15, -1.5, 0.4], jt: [-1.5, 1.5, -0.95, 0.15], sy: [-1.4, 1.05, -1.8, 0.6], cart: [-1.55, 1.1, -1.1, 0.2], gpl: [-1.5, 1.4, -0.9, 0.2] };
  function cull() {
    const cam = V.camera; cam.updateMatrixWorld(); _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm);
    const out = new Set(); for (const k of kind === "joint" ? BZB : BZA) { const y = BZ[k].y, b = ZBX[k]; _bx.min.set(-2.3, y + b[0], b[2]); _bx.max.set(2.3, y + b[1], b[3]); if (!_fr.intersectsBox(_bx) || (!hi && curLv && BZ[curLv] && k !== curLv)) out.add(k); } // lo: шат дотор бол хөрш шатыг зурахгүй
    for (const S of W.list) {
      const off = !!S.lv && out.has(S.lv) && !S.fading && W.sel !== (S.alias || S.key);
      if (off) { if (S.mesh.visible) S.mesh.visible = false; if (S.cap && S.cap.visible) S.cap.visible = false; culled.add(S); }
      else if (culled.has(S)) { culled.delete(S); S.mesh.visible = S.state !== 2 && !(S.key in LODB && lodOn[S.key] === false); if (S.cap) S.cap.visible = S.mesh.visible && !!S.hasCap && S.state === 0 && !S.fading; }
    }
  }
  const MOVB = () => ["bm", "od2", "hl", "oc", "rb", "sz", "ocn", "ob", "obn", "lc", "ocy", "lac", "ocyn"].map((k) => W.S.get(k));
  let acc = 0, scaleOn = true;
  function tick(dt) {
    dt = Math.min(fin(dt, 0), 0.1); W.tick(dt); lod(); cull();
    const z = W.zoneAt(), dd = V.cc ? V.cc.distance : 10, nk = W.nearK(); // шатны босго — kit-ийн нэг дүрэм (утсанд × 2)
    curLv = C.qOn && W.sel ? (W.S.get(W.sel) || {}).lv || null : z && dd < 11 * nk ? z.k : null;
    const sc = !!z && dd < 12 * nk; if (sc !== scaleOn && W.UI.scale) { scaleOn = sc; W.UI.scale.style.visibility = sc ? "" : "hidden"; }
    if (animOn) { tA += RM ? 0 : dt; acc += dt; if (acc > 0.1) { acc = 0; const d = day + tA * 10; tA = 0; setDay(d >= 180 ? 0 : d); if (Math.round(day) % 3 === 0) X.setParam("ph", Math.round(day)); } }
    if (pendCut && W.t - lastCut > 0.1) { pendCut = false; lastCut = W.t; C.recutSome(MOVB()); }
  }

  const PART_OPTS = [["", "— бүтэц сонгох —"]].concat(Object.keys(BINFO).map((k) => [k, BINFO[k][0] + (JK.has(k) ? " (үе)" : "")]));
  return {
    title: "Яс, мөгөөрс, үе: урт яснаас остеон, ремоделинг, өсөлтийн ялтас хүртэл (3D)",
    goal: "Ясны эдийн бүтцийг <b>4 шатаар</b> (урт яс → нягт ба хөвсгөр яс → остеон → ясны эсүүд) бодит масштабаар судалж, <b>ясны хальс, остеон, Хаверсын ба Фолькманы суваг, Шарпейн ширхэг</b>-ийг олох; остеоны <b>ээлжилсэн ялтас</b>, <b>цементийн шугам</b>-ыг таних; <b>ремоделингийн мөчлөгийг</b> (шимэгдэлт → эргэлт → яс үүсэлт) хугацаагаар гүйлгэж тайлбарлах; «Үе» загварт <b>синовын бүрхүүл (A, B синовиоцит)</b>, <b>үений мөгөөрсний бүсүүд</b>, <b>өсөлтийн ялтасны бүсүүдийг</b> харьцуулах.",
    kit: ["Ясны эд: урт яс (см) → шаантаг (мм) → остеон (100 мкм) → эсүүд (10 мкм)", "Үе: синовын үе → синовын бүрхүүл → үений мөгөөрс → өсөлтийн ялтас", "Шат бүрийн бодит масштабын шугам", "Ремоделингийн мөчлөг 0–180 хоног, гүний график", "Уртааш ба хөндлөн зүсэлт, рентген (матриксыг тунгалаг)", "«Шалгах» горим: 10 асуулт"],
    theory: "<p><b>Урт яс:</b> эпифиз (хөвсгөр яс, улаан чөмөг, үений мөгөөрс), метафиз, өсөлтийн ялтас (хүүхдэд), диафиз (нягт ясны хоолой + чөмөгний хөндий). Гадна талаас ясны хальс, дотор талаас эндост бүрхэнэ. Цусан хангамж: тэжээлийн артери (дотор ⅔), ясны хальсны судас (гадна ⅓).</p>" +
      "<p><b>Нягт ясны бүтэц</b> (гаднаас): ясны хальс (фиброз + остеоген давхарга, Шарпейн ширхэг) → гадна тойргийн ялтас → остеонууд ба завсрын ялтас → дотор тойргийн ялтас → эндост → трабекул, чөмөг. <b>Остеон</b> = Хаверсын суваг + 4–20 төвлөрсөн ялтас (коллагены мушгиа ялтас бүрт ээлжилнэ) + лакун дахь остеоцит + каналикул; хил нь цементийн шугам. <b>Фолькманы суваг</b> Хаверсын сувгуудыг хөндлөн холбоно (өөрийн ялтасгүй).</p>" +
      "<p><b>Загварын масштаб.</b> Шат бүр өөрийн бодит масштабтай (масштабын шугам шатаа дагана); 1-р шатанд ясны хальс, эндостыг харагдахуйц зузаан зурсан; «Үе» загварын 2-р шатанд (синовын бүрхүүл) интим, интимийн доорх эд, венул, өөх эсийг жижигрүүлж багтаасан. Ясны эдийн өнгө H&E будгийн өнгөнд ойролцоо.</p>" +
      "<p><b>Ясны эсүүд:</b> остеопрогенитор (Runx2) → <b>остеобласт</b> (остеоид, шүлтлэг фосфатаза) → <b>остеоцит</b> (каналикулын тор, механик мэдрэгч: склеростин, RANKL) эсвэл хучаас эс. <b>Остеокласт</b> — моноцит/макрофагийн гаралтай олон цөмт эс (M-CSF + RANKL; OPG саатуулна): битүүмжлэх бүс + атираат хүрээ → H⁺ (pH ≈ 4.5), катепсин K → Хаушипийн лакун.</p>" +
      "<p><b>Ремоделинг (BMU):</b> идэвхжилт → шимэгдэлт (≈ 2–4 долоо хоног, гүн ≈ 30–50 мкм) → эргэлт (цементийн шугам) → яс үүсэлт (≈ 3–4 сар: остеоид → ≈ 10–20 хоногийн дараа эрдэсжинэ) → тайван үе. Насанд хүрэгчдэд жилд нягт ясны ≈ 2–5 %, хөвсгөр ясны ≈ 25 % шинэчлэгдэнэ. Загварын хугацаа нь хөвсгөр ясны BMU-ийн дундаж.</p>" +
      "<p><b>Синовын үе:</b> үений мөгөөрс (гиалин, перихондригүй), үений хөндий ба синовын шингэн, синовын бүрхүүл (интим: A — макрофаг төст, B — фибробласт төст синовиоцит, суурь мембрангүй; интимийн доорх сул эд, цонхорхой хялгасан судас), фиброз капсул.</p>" +
      "<p><b>Үений мөгөөрсний бүсүүд:</b> гадаргуугийн (хавтгай эс, хэвтээ коллаген) → завсрын (бөөрөнхий эс, изоген бүлэг, ташуу коллаген) → гүн (баганан эс, босоо коллаген) → <b>tidemark</b> → шохойжсон мөгөөрс → цементийн шугам → субхондрал яс. Эсийн эргэн тойронд территориал (базофил), бүлэг хооронд интертерриториал матрикс.</p>" +
      "<p><b>Өсөлтийн ялтас</b> (мөгөөрсөн доторх ясжилт): нөөц → үржлийн (баганан, хавтгай эс) → томролтын (X коллаген, VEGF) → шохойжилтын (эс апоптоз) → ясжилтын бүс (судасны гогцоо, остеобласт шохойжсон мөгөөрсний цөм дээр ширхэгт яс → холимог спикул). Ахондроплази (FGFR3), рахит (томролтын бүс шохойжихгүй) — эмнэлзүйн жишээ.</p>",
    steps: ["Бүтэц дээр дарж (товшиж) монгол ба латин нэр, үүрэг, бодит хэмжээг унших",
      "Шаантагаас ясны хальс, остеон, Фолькманы суваг, Шарпейн ширхгийн 3-ыг олж сонгох",
      "Остеоны ялтас, цементийн шугам, Хаверсын сувгийн судсыг олох",
      "Ремоделингийн хугацааг шимэгдэлт → эргэлт → яс үүсэлт хүртэл гүйлгэж графикийг тайлбарлах",
      "Рентген горимд остеоцит эсвэл каналикулыг сонгож остеоцитын торыг харах",
      "«Үе» загварт A ба B синовиоцитыг хоёуланг нь олох",
      "Мөгөөрсний гүн бүс, tidemark ба өсөлтийн ялтасны томролтын бүсийг олох",
      "«Шалгах» горимд 70 %-иас дээш оноо авах"],
    params: [
      { k: "v", n: "Загвар", opts: [["bone", "Ясны эд: урт яснаас эс хүртэл"], ["joint", "Үе: бүрхүүл, мөгөөрс, өсөлтийн ялтас"]], v: "bone" },
      { k: "lv", n: "Шат руу очих", opts: [["all", "Ерөнхий"], ["lb", "Яс · 1 Урт яс"], ["wd", "Яс · 2 Нягт, хөвсгөр яс"], ["ost", "Яс · 3 Остеон"], ["rem", "Яс · 4 Эс, ремоделинг"], ["jt", "Үе · 1 Синовын үе"], ["sy", "Үе · 2 Синовын бүрхүүл"], ["cart", "Үе · 3 Үений мөгөөрс"], ["gpl", "Үе · 4 Өсөлтийн ялтас"]], v: "all" },
      { k: "ph", n: "Ремоделингийн хугацаа", u: "хоног", min: 0, max: 180, step: 1, v: 18 },
      { k: "cut", n: "Хөндлөн зүсэлт", bool: true, v: false },
      { k: "xc", n: "Хөндлөн зүсэлтийн байрлал (тэнхлэгийн дагуу)", min: -2, max: 2, step: 0.01, v: 0.2 },
      { k: "half", n: "Уртааш зүсэлт (урд хагасыг авах)", bool: true, v: true },
      { k: "xray", n: "Рентген: матрикс, бүрээсийг тунгалаг болгох", bool: true, v: false },
      { k: "part", n: "Бүтэц сонгох (жагсаалтаас)", opts: PART_OPTS, v: "" },
      { k: "lbl", n: "Шошго", bool: true, v: true },
    ],
    actions: [{ k: "anim", n: "Ремоделинг (анимаци)", icon: "play", pri: true }, { k: "xs", n: "Хөндлөн огтлол харах", icon: "arrow" }, { k: "quiz", n: "Шалгах", icon: "check" }],
    chart: { x: "Ремоделингийн хугацаа, хоног", y: "Гүн (анхны гадаргуугаас), мкм", type: "line", xr: [0, 180], yr: [0, 35], series: [{ n: "Хонхор / остеоид", c: "#c026d3" }, { n: "Эрдэсжилтийн шугам", c: "#2563eb" }, { n: "Одоо", c: "#e11d48" }], lines: [] },
    view: { pos: [6, -3, 14], target: [0, -4.4, 0] },
    reset() {
      // гаднаас ирсэн «ac» (үений мөгөөрс) — «Үе» загварт мөгөөрсөн дээр нээнэ (урт ясны үзүүрийнх биш)
      const F = L.histFocus, fm = F && F.key === "ac" ? "joint" : F && F.key ? modelOf(F.key) : "";
      if (F && F.scene === "bone" && F.key && W.info[F.key] && fm !== (P.v === "joint" ? "joint" : "bone")) { P.v = fm; X.setParam("v", P.v); }
      const want = P.v === "joint" ? "joint" : "bone"; if (!built || kind !== want) build(want);
      day = clamp(fin(P.ph, 18), 0, 180); layoutRM(true); moveDL(); setChart();
      V.labels && V.labels(P.lbl !== false);
      const lv = P.lv && P.lv !== "all" && modelOf(P.lv) === kind ? P.lv : "all"; W.fly(lv, 0); takeFocus(W, "bone");
    },
    onParam(k, v) {
      if (k === "ph") setDay(v, true); // «Үе» загварт мөр нуугдсан — утгыг л хадгална (төлөв сэргээхэд «Ясны эд» рүү шилжихгүй)
      else if (k === "lv") { if (v && v !== "all") ensure(modelOf(v)); W.fly(v || "all", 1.4); }
      else if (k === "cut" || k === "xc" || k === "half") { if (k === "xc" && !P.cut) { X.setParam("cut", true); P.cut = true; } setCut(); setViews(); }
      else if (k === "xray") { C.xr = !!v; C.applyVis(); }
      else if (k === "lbl") V.labels && V.labels(!!v);
      else if (k === "part") { if (!W.quiz.on && v && W.info[v] && !W.S.get(v) && modelOf(v) !== kind) ensure(modelOf(v)); C.part(v); } // шалгалтын үед нөгөө загварын бүтэц — буруу хариулт
      else if (k === "v") { if (W.quiz.on) W.quiz.stop(); build(v === "joint" ? "joint" : "bone"); layoutRM(true); moveDL(); W.fly("all", 0.9); }
    },
    onAction(k) {
      if (k === "anim") { if (kind === "joint") { ensure("bone"); layoutRM(true); } setAnim(!animOn); if (animOn) W.fly("remoc", 1.2); }
      else if (k === "xs") {
        const z = curLv || (kind === "joint" ? "cart" : "lb");
        const to = { lb: "lbx", wd: "wdx", ost: "ostx", rem: "remoc", jt: "jtc", sy: "syc", cart: "cartz", gpl: "gplc" }[z] || "all";
        if (to === "lbx") { if (!P.cut) { X.setParam("cut", true); P.cut = true; } if (Math.abs(xc) > 0.7) { X.setParam("xc", 0.2); P.xc = 0.2; } setCut(); setViews(); }
        W.fly(to, 1.3);
      }
      else if (k === "quiz") { if (W.quiz.on) W.quiz.stop(); else startQuiz(); }
    },
    tick,
    read() {
      const d = V.cc ? V.cc.distance : 10, cam = V.camera, z0 = W.zoneAt(), z = z0 && d < 12 * W.nearK() ? z0 : null, fw = 2 * d * Math.tan(((cam.fov || 35) * Math.PI) / 360) * (cam.aspect || 1) * (z ? z.um : BZ.lb.um);
      const sel = ["Сонгосон бүтэц", W.sel && BINFO[W.sel] ? BINFO[W.sel][0] : "—"], fld = ["Харах талбайн өргөн", z ? fmtLen(fw) : "—"];
      if (kind === "joint") {
        if (curLv === "gpl") return [["Нөөц бүс", "160", "мкм"], ["Үржлийн бүс", "280", "мкм"], ["Томролтын бүс", "220", "мкм"], ["Шохойжилтын бүс", "64", "мкм"], ["Эсийн өндөр өсөлт", "≈ 4", "×"], sel, fld];
        if (curLv === "cart") return [["Мөгөөрсний зузаан", "0.8", "мм"], ["Гадаргуугийн бүс", "15", "%"], ["Завсрын бүс", "45", "%"], ["Гүн бүс", "28", "%"], ["Tidemark + шохойжсон", "≈ 80", "мкм"], sel, fld];
        if (curLv === "sy") return [["Интимийн зузаан", "1–3", "эс"], ["Суурь мембран", "байхгүй"], ["Хялгасан судас", "цонхорхой"], sel, fld];
        return [["Үений мөгөөрс (загварт)", "≈ 0.5", "мм"], ["Толгойн голч (загварт)", "≈ 6", "мм"], ["Үений хөндий", "шингэнтэй"], sel, fld];
      }
      const sm = dOst(day) * um4, mm2 = dMin(day) * um4;
      return [["Ремоделингийн хугацаа", Math.round(day), "хоног"], ["Үе шат", phaseOf(day)[1]], ["Шимэгдлийн хамгийн их гүн", nf(dEro(day) * um4, 0), "мкм"], ["Остеоидын гадаргуу (гүн)", nf(sm, 1), "мкм"], ["Остеоидын давхарга (зузаан)", nf(mm2 - sm > 0.3 ? mm2 - sm : 0, 1), "мкм"],
        ["Эрдэсжилтийн хоцрогдол", RMv.lag, "хоног"], ["Хөндлөн зүсэлт (урт яс)", P.cut ? whereX(xc) : "унтраалттай"], sel, fld];
    },
    busy: () => animOn,
    snap: () => C.snap({ v: kind, d: Math.round(day) }),
    load(s) {
      if (s && typeof s === "object") {
        // загвар энд солигдвол өмнөх загварын шат руу эхэлсэн нисэлтийг зогсооно (хуучин төлөвт «Шат» нөгөө загварынх байж болно)
        if (s.v === "joint" || s.v === "bone") { const k0 = kind; ensure(s.v); if (kind !== k0) W.fly(P.lv && P.lv !== "all" && modelOf(P.lv) === kind ? P.lv : "all", 0); }
        if (Number.isFinite(+s.d)) { setDay(+s.d); X.setParam("ph", Math.round(day)); }
      }
      C.load(s, POOL());
    },
    dispose() { animOn = false; W.dispose(); },
  };
}

/* ======================= бүртгэл ======================= */
const SCN = { muscle: muscleLab, bone: boneLab };
// hist2b (судас, мэдрэл) энэ суурийг дахин ашиглана
const X2 = { TAU, clamp, lerp, sstep, fin, nf, fmtLen, rng, RM, md, mdAdd, volMD, flipMD, ringMD, loftMD, lathe, loft2, clipHalf, voronoi, dedupe, area2, cent2, circ, roundPoly, hexSeeds, perimAt, XEXT, patchMat, patchSet, takeFocus, base, flat, b21, XE };
function reg() { const K = L.histKit; if (!K || !K.scenes || !K.world) return false; Object.assign(K.scenes, SCN); K.x2 = X2; return true; }
if (!reg()) { let n = 0; const t = setInterval(() => { if (reg() || ++n > 600) clearInterval(t); }, 50); }
})();
