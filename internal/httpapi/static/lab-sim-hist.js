/* surgalt.mn — лабораторийн хөдөлгүүр «hist»: хүний биеийн эд, эсийн бичил бүтэц (гистологи) — мэргэжлийн 3D үзүүлэгч (SGPro, three r187).
   Анагаахын ангид: эд бүрийн томруулсан, задалж харах 3D загвар — бүтэц бүр дээр дарахад монгол + латин нэр, үүрэг, бодит хэмжээ;
   давхаргыг хуулах / тунгалаг болгох, зүсэлт, бодит масштабын шугам, «Шалгах» горим (олох ба нэрлэх асуулт, оноо, цуврал, алдаа).
   skin — «Арьс»: нимгэн (үстэй) ба зузаан (алга, ул) арьсны блок — эпидермисийн давхаргууд, хөхлөг, дерма, арьсан доорх эд, үсний
          уутанцар, өөхний ба хөлсний булчирхай, судасны сүлжээ, мэдрэлийн төгсгөл, Мейсснер ба Пачинийн биецэг.
   Зүсэлт: эдийн бүх материал нэг шэйдертэй — хавтгайгаар (≤ 5) тайрч (discard), тайрсан нүүрийг JS-ээр бодсон огтлолын олон өнцөгтөөр
   (нүхтэй, earcut) бүрхэнэ («таг»); нүүрэн дээрх гистологийн хээг (эс ба цөм, коллаген, өөх, ялтас, булчин, мэдрэл, мөгөөрс, цус)
   шэйдер процедурын аргаар зурна — алсаас дундаж өнгө рүү уусна (aliasing-гүй).
   Нэгж: үзэгдэл бүрт W.um (1 нэгж = хэдэн мкм); масштабын шугам камерын зайгаар шинэчлэгдэнэ. Санамсаргүй тоо — зөвхөн seed-тэй.
   SGLab.histKit — бусад файлд (lab-sim-anat.js г.м.): world, util, scenes, open(scene, key, {snap}), find(scene), takeFocus(W, scene, onKey),
   active. Бусад үзэгдлийн файл (lab-sim-hist2, 2b, 3, 3b …) lab.js-ийн SM хүснэгтээр тухайн туршилт нээгдэхэд л ачаалагдана. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;

/* ======================= ерөнхий туслах ======================= */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
const RM = (() => { try { return matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; } })();
const fin = (v, d = 0) => { v = +v; return Number.isFinite(v) ? v : d; };
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return String(+v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2))); };
const fmtLen = (um) => (um >= 1000 ? nf(um / 1000) + " мм" : um >= 1 ? nf(um) + " мкм" : nf(um * 1000) + " нм");
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hsh = (x, y, z, s) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 1274126177) + Math.imul(s | 0, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
// утгын шуугиан (0…1) ба fBm — геометрийн жигд бус байдалд
function vn3(x, y, z, s = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z); let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const a = lerp(hsh(ix, iy, iz, s), hsh(ix + 1, iy, iz, s), fx), b = lerp(hsh(ix, iy + 1, iz, s), hsh(ix + 1, iy + 1, iz, s), fx);
  const c = lerp(hsh(ix, iy, iz + 1, s), hsh(ix + 1, iy, iz + 1, s), fx), d = lerp(hsh(ix, iy + 1, iz + 1, s), hsh(ix + 1, iy + 1, iz + 1, s), fx);
  return lerp(lerp(a, b, fy), lerp(c, d, fy), fz);
}
const fbm3 = (x, y, z, s = 0, o = 3) => { let a = 0, w = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { a += w * vn3(x * f, y * f, z * f, s + i * 31); n += w; f *= 2.03; w *= 0.5; } return a / n; };
const shuffle = (a, R) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ======================= эдийн шэйдер: тайралт, процедур хээ, зөөлөн ирмэг, сонголтын туяа ======================= */
// hPat: 0 энгийн (толбо) · 1 эс (эпители) · 2 коллаген ширхэг · 3 өөх · 4 ялтас (локал y тэнхлэгийн цагираг) · 5 эвэрлэг · 6 хөндлөн судалт булчин
//       7 гөлгөр булчин · 8 мэдрэлийн ширхэг (хөндлөн) · 9 мөгөөрс · 10 чөмөг · 11 цус · 12 булчирхайн (хөөсөрхөг) эс
const FS_LIB = `
uniform vec4 hPl[5];
uniform int hNP;
uniform float hEps;
uniform int hPat;
uniform vec3 hC1;
uniform vec3 hC2;
uniform vec3 hC3;
uniform vec4 hK;
uniform vec4 hK2;
uniform float hS;
uniform vec3 hDir;
uniform vec4 hRim;
uniform float hB;
uniform float hCap;
uniform float hSel;
uniform float hFade;
uniform int hL;
uniform sampler3D hNz;
varying vec3 vHW;
varying vec3 vHL;
float hH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 hH3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
// утгын шуугиан: 32³ санамсаргүй 3D бүтэц (шугаман шүүлтүүр) — 8 хэшийн оронд нэг дуудлага (шэйдер хурдан хөрвөнө)
float hN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return textureLod(hNz, (i + f + 0.5) * 0.03125, 0.0).r; }
float hF(vec3 p) { return 0.5 * hN(p) + 0.25 * hN(p * 2.03 + 1.7) + 0.125 * hN(p * 4.07 + 3.1) + 0.0625 * hN(p * 8.13 + 5.3); }
vec3 hV(vec3 q, out vec3 c) {
  vec3 i = floor(q), f = fract(q); float f1 = 9.0, f2 = 9.0, id = 0.0; c = vec3(0.0);
  for (int z = -hL; z <= hL; z++) for (int y = -hL; y <= hL; y++) for (int x = -hL; x <= hL; x++) {
    vec3 g = vec3(float(x), float(y), float(z)), o = hH3(i + g) * 0.8 + 0.1, r = g + o - f; float d = dot(r, r);
    if (d < f1) { f2 = f1; f1 = d; id = hH(i + g + 17.0); c = i + g + o; } else if (d < f2) { f2 = d; }
  }
  return vec3(sqrt(f1), sqrt(f2), id);
}
vec3 hBump(vec3 N, vec3 sp, float h, float fd) {
  vec3 sx = dFdx(sp), sy = dFdy(sp), r1 = cross(sy, N), r2 = cross(N, sx);
  float det = dot(sx, r1) * fd; vec2 dh = vec2(dFdx(h), dFdy(h));
  return normalize(abs(det) * N - sign(det) * (dh.x * r1 + dh.y * r2));
}
vec3 hPatt(vec3 pw, vec3 pl, out float h) {
  h = 0.0;
  vec3 up = normalize(hDir);
  float fd = smoothstep(0.2, 0.6, length(fwidth(pw)) / hS), fwA = fwidth(dot(pl, up));
  vec3 avg;
  if (hPat == 2) avg = mix(hC1, hC3, 0.12 * hK.x);
  else if (hPat == 4) avg = mix(hC1, hC3, 0.5 * hK.z);
  else if (hPat == 8) avg = mix(hC1, hC3, 0.3);
  else if (hPat == 10) avg = mix(hC1, hC2, 0.3);
  else if (hPat == 11) avg = mix(hC1, hC3, 0.35);
  else if (hPat == 3 || hPat == 9) avg = mix(hC1, hC3, 0.1);
  else if (hPat == 0) avg = mix(hC1, hC2, 0.3 * hK.x);
  else avg = mix(mix(hC1, hC3, 0.15), hC2, hK.y > 0.0 ? 0.12 : 0.0);
  vec3 col = avg;
  if (fd < 0.995) {
    col = hC1;
    if (hPat == 0) { float n = hF(pw / hS); col = mix(hC1, hC2, smoothstep(0.3, 0.78, n) * hK.x); h = n; }
    else {
      // 1) хээ бүрийн Вороной оролт — Вороной нэг л удаа (шэйдер хурдан хөрвөнө)
      vec3 q, w3 = vec3(0.0), dF = up, pp = pw; float a = 0.0, r = 0.0;
      if (hPat == 1 || hPat == 5 || hPat == 12) q = (pw + up * (hK2.x - 1.0) * dot(pw, up)) / hS;
      else if (hPat == 2) {
        vec3 p = pw / hS; w3 = vec3(hN(p * 0.3), hN(p * 0.3 + 5.2), hN(p * 0.3 + 9.7)) - 0.5;
        dF = length(hDir) > 0.1 ? normalize(hDir + w3 * hK.y * 0.6) : normalize(w3 + vec3(0.25, 0.04, 0.18));
        pp = p + w3 * hK.y * 3.0; q = p * 0.45;
      }
      else if (hPat == 4) { r = hK2.w > 0.0 ? length(pl * vec3(1.0, hK2.w, 1.0)) : length(pl.xz); float th = atan(pl.z, pl.x); q = vec3(r / hS, th * max(r, hS) / (hS * 2.4), pl.y / (hS * 3.5)); }
      else if (hPat == 6 || hPat == 7 || hPat == 8) { a = dot(pl, up); vec3 tr = pl - up * a; q = (tr + up * a * (hPat == 7 ? 0.12 : 0.02)) / hS; }
      else q = pw / hS;
      vec3 c; vec3 v = hV(q, c);
      vec3 c2; vec3 v2 = vec3(9.0, 9.0, 0.0);
      if (hPat == 10 || (hPat == 3 && hK.x > 0.0)) v2 = hV(hPat == 10 ? q * 0.22 + 3.7 : pw / (hS * hK.x) + 7.3, c2);
      // 2) хээ
      if (hPat == 1 || hPat == 5 || hPat == 12) {
        float e = v.y - v.x, b = 1.0 - smoothstep(hK.x * 0.4, hK.x, e);
        col = hC1 * (1.0 + (v.z - 0.5) * hK2.y);
        if (hPat == 12) col *= 0.84 + 0.3 * smoothstep(0.35, 0.65, hN(q * 6.0 + v.z * 13.0));
        if (hPat == 5) col *= 0.9 + 0.2 * hN(vec3(q.x * 0.6, v.z * 23.0, q.z * 0.6));
        if (hK.z > 0.0) { float g = hN(pw / hS * 8.0 + v.z * 9.0); col = mix(col, hC2 * 0.8, smoothstep(1.0 - hK.z * 0.34, 1.0 - hK.z * 0.27, g)); }
        if (hK.y > 0.0 && v.z >= hK2.w) {
          vec3 dn = q - c; float dd = dot(dn, up); dn += up * dd * (hK2.z - 1.0); float rr = length(dn);
          float nm = 1.0 - smoothstep(hK.y * 0.8, hK.y, rr);
          vec3 nc = hC2 * (0.68 + 0.6 * hN(q * 15.0));
          nc = mix(nc, hC2 * 0.4, 1.0 - smoothstep(hK.y * 0.14, hK.y * 0.24, length(dn - vec3(0.12, 0.08, 0.05) * hK.y)));
          col = mix(col, nc, nm); h += nm * 0.35;
        }
        col = mix(col, hC3, b); h += (1.0 - b) * 0.6;
        if (hK.w > 0.0) col = mix(col, hC2 * 1.1, b * step(0.6, hN(pw / hS * 18.0)) * hK.w);
      } else if (hPat == 2) {
        float al = dot(pp, dF); vec3 tr = pp - dF * al;
        float n = hN(tr * hK.w + dF * al * 0.06);
        float cl = 1.0 - smoothstep(0.025, 0.08, abs(n - 0.5));
        col = hC1 * (0.86 + 0.26 * hN(pp * 2.5)); col = mix(col, hC3, cl * hK.x);
        vec3 dn = q - c; dn -= dF * dot(dn, dF) * 0.82;
        float nm = (1.0 - smoothstep(0.055, 0.08, length(dn))) * step(1.0 - hK.z, v.z);
        col = mix(col, hC2, nm); h = (1.0 - cl) * 0.5 + nm * 0.3;
        if (hK2.w > 0.0) { float ef = abs(hN(pp * vec3(0.8, 2.6, 0.8) + w3 * 3.0) - 0.5); col = mix(col, vec3(0.33, 0.2, 0.42), (1.0 - smoothstep(0.006, 0.022, ef)) * hK2.w); }
      } else if (hPat == 3) {
        float e = v.y - v.x, rim = 1.0 - smoothstep(hK.y * 0.5, hK.y, e);
        col = hC1 * (0.93 + 0.12 * hN(q * 2.0 + v.z * 5.0));
        vec3 dn = q - c; vec3 nd = normalize(hH3(c * 3.1) - 0.5);
        float nm = (1.0 - smoothstep(0.05, 0.085, length(dn - nd * 0.4))) * step(1.0 - hK.z, v.z);
        col = mix(col, hC3, rim); col = mix(col, hC2, nm); h = (1.0 - rim) * 0.8;
        if (hK.x > 0.0) { float sp = 1.0 - smoothstep(hK.w * 0.72, hK.w, v2.y - v2.x); col = mix(col, hC3 * vec3(0.96, 0.84, 0.88), sp); h *= 1.0 - sp; }
      } else if (hPat == 4) {
        float ring = 0.5 + 0.5 * cos(6.2831853 * r / hS);
        col = mix(hC1, hC3, ring * hK.z) * (0.95 + 0.1 * hN(pl / hS));
        vec3 dn = q - c;
        float lac = (1.0 - smoothstep(0.13, 0.17, length(dn * vec3(2.6, 0.9, 1.0)))) * step(hK.x, v.z);
        float can = (1.0 - smoothstep(0.015, 0.04, abs(dn.y))) * (1.0 - smoothstep(0.1, 0.5, abs(dn.x))) * step(hK.x, v.z) * hK.y;
        col = mix(col, hC2, max(lac, can * 0.7)); h = ring * 0.3 - lac * 0.5;
        if (hK.w > 0.0) col = mix(col, hC2 * 0.75, 1.0 - smoothstep(hS * 0.12, hS * 0.3, abs(r - hK.w)));
        if (hK2.w > 0.0) col = mix(col, hC2 * 1.08, 1.0 - smoothstep(hK.w * 0.8, hK.w * 0.97, r));
      } else if (hPat == 6 || hPat == 7 || hPat == 8) {
        float e = v.y - v.x, b = 1.0 - smoothstep(hK.x * 0.35, hK.x, e);
        if (hPat == 8) {
          float rr = 0.2 + 0.22 * v.z;
          float axn = 1.0 - smoothstep(rr * 0.42, rr * 0.55, v.x);
          float my = (1.0 - smoothstep(rr * 0.92, rr * 1.06, v.x)) * (1.0 - axn);
          if (v.z < hK.y) { my = 0.0; axn = 1.0 - smoothstep(rr * 0.5, rr * 0.62, v.x); }
          col = hC1 * (0.92 + 0.16 * hN(q * 3.0)); col = mix(col, hC3, my); col = mix(col, hC2, axn); h = my * 0.5 + axn * 0.2;
        } else {
          col = hC1 * (1.0 + (v.z - 0.5) * hK2.y);
          if (hPat == 6) { float st = 0.5 + 0.5 * cos(6.2831853 * a / hK.y + v.z * 6.2831853); float fs = 1.0 - smoothstep(0.3, 0.8, fwA / hK.y); col *= 1.0 - hK.z * smoothstep(0.25, 0.75, st) * fs; }
          float nm;
          if (hPat == 6) { float per = 1.0 - smoothstep(0.035, 0.07, abs(e - 0.11)); nm = per * step(0.7, hN(vec3(v.z * 61.0, a / (hS * 2.2), 0.5))); }
          else { vec3 dn = q - c; dn -= up * dot(dn, up) * 0.55; nm = 1.0 - smoothstep(0.1, 0.15, length(dn)); }
          col = mix(col, hC2 * (0.78 + 0.4 * hN(q * 9.0)), nm); h = (1.0 - b) * 0.4 + nm * 0.25; col = mix(col, hC3, b);
        }
      } else if (hPat == 9) {
        float lac = 1.0 - smoothstep(hK.x * 0.9, hK.x, v.x);
        float ter = (1.0 - smoothstep(hK.x * 1.3, hK.x * 2.1, v.x)) * (1.0 - lac);
        col = hC1 * (0.94 + 0.12 * hN(q * 3.0)); col = mix(col, hC1 * vec3(0.82, 0.78, 0.92), ter * 0.7);
        float nm = 1.0 - smoothstep(hK.x * 0.42, hK.x * 0.55, length(q - c));
        if (v.z > hK.y) { col = mix(col, hC3, lac); col = mix(col, hC2, nm * lac); }
        h = -lac * 0.5;
      } else if (hPat == 10) {
        float nm = 1.0 - smoothstep(0.2, 0.3, v.x);
        col = mix(hC1 * (0.9 + 0.2 * v.z), hC2 * (0.8 + 0.4 * v.z), nm * step(0.22, v.z));
        float fat = step(0.6, v2.z) * (1.0 - smoothstep(0.3, 0.36, v2.x));
        col = mix(col, hC3, fat); h = nm * 0.3 - fat * 0.3;
      } else if (hPat == 11) {
        float disc = 1.0 - smoothstep(0.3, 0.38, v.x), conc = smoothstep(0.0, 0.24, v.x);
        col = mix(hC3, hC1 * (0.72 + 0.38 * conc), disc); h = disc * (0.3 + 0.4 * conc);
      } else if (hPat == 13) {
        // митохондри (нэгж капсул, тэнхлэг — hDir): гадна тал — мембран; огтлолд матрикс, хоёр мембраны хүрээ, хэсэгчилсэн крист
        float a = dot(pl, up); vec3 tr = pl - up * a; float rr = length(tr);
        if (hCap < 0.5) { col = hC3 * (0.9 + 0.2 * hN(pl / hS * 2.0)); h = hN(pl / hS * 4.0) * 0.4; }
        else {
          vec3 e1 = normalize(cross(up, abs(up.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), e2 = cross(up, e1);
          float kk = floor(a / hK.y), fa = fract(a / hK.y), th = hH(vec3(kk, 3.1, 7.7)) * 6.2831853, ck = (hH(vec3(kk, 9.3, 1.1)) - 0.3) * hK.w;
          float band = 1.0 - smoothstep(hK.z * 0.55, hK.z, abs(fa - 0.5));
          float cr = band * (1.0 - smoothstep(ck - 0.03, ck + 0.03, dot(tr, cos(th) * e1 + sin(th) * e2)));
          col = hC1 * (0.9 + 0.2 * hN(pl / hS * 3.0)); col = mix(col, hC2, step(0.8, hN(pl / hS * 16.0)) * 0.55);
          col = mix(col, hC3, cr); float rim = smoothstep(hK.x - 0.05, hK.x, rr); col = mix(col, hC3 * 0.82, rim); h = cr * 0.5 + rim * 0.3;
        }
      }
    }
  }
  h *= 1.0 - fd;
  return mix(col, avg, fd);
}
`;
const FS_CLIP = "\n{ for (int i = 0; i < 5; i++) { if (i >= hNP) break; vec4 hp = hPl[i]; if (dot(hp.xyz, vHW) + hp.w < -hEps) discard; }\n  if (hFade < 0.999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= hFade) discard; }\n";
const FS_COL = "\nfloat hHt = 0.0; vec3 hCol = hPatt(vHW, vHL, hHt); diffuseColor.rgb *= hCol;\n";
const FS_NRM = "\nif (hCap < 0.5 && hB > 0.0) normal = hBump(normal, -vViewPosition, hHt * hS * hB, faceDirection);\n";
const FS_OUT = `
{ vec3 hvd = normalize(vViewPosition); float hfr = pow(1.0 - abs(dot(normal, hvd)), 2.2);
  if (hCap < 0.5) outgoingLight += hRim.rgb * hfr * hRim.a;
  if (hSel > 0.0) outgoingLight = mix(outgoingLight, vec3(1.0, 0.62, 0.16), hSel * (hCap > 0.5 ? 0.5 : 0.3 + 0.5 * hfr)); }
`;
const VS_DECL = "\nuniform float hCap;\nattribute vec3 aL;\nvarying vec3 vHW;\nvarying vec3 vHL;\n";
const VS_MAIN = "\n{ vec4 hw4 = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n hw4 = instanceMatrix * hw4;\n#endif\n vHW = (modelMatrix * hw4).xyz; vHL = hCap > 0.5 ? aL : position; }\n";
const HU = new WeakMap(); // материал → uniform-ууд (userData-д биш: материалыг хуулахад JSON-оор хуулагддаг)
function inject(m, u) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>" + VS_DECL).replace("#include <project_vertex>", "#include <project_vertex>" + VS_MAIN);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + FS_LIB)
      .replace("#include <clipping_planes_fragment>", FS_CLIP + "#include <clipping_planes_fragment>")
      .replace("#include <color_fragment>", "#include <color_fragment>" + FS_COL)
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>" + FS_NRM)
      .replace("#include <opaque_fragment>", FS_OUT + "#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "hst-1";
  HU.set(m, u);
  return m;
}

/* ======================= геометр: хаалттай (огтлолд тохирох) торон загвар ======================= */
// md — {p: [x,y,z,…], i: [a,b,c,…]} — давхардсан оройгүй (огтлолын гинж оройн дугаараар холбогдоно)
const md = () => ({ p: [], i: [] });
function mdAdd(dst, src, m4) {
  const base = dst.p.length / 3, p = src.p;
  if (m4) { const e = m4.elements; for (let k = 0; k < p.length; k += 3) { const x = p[k], y = p[k + 1], z = p[k + 2]; dst.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]); } }
  else for (let k = 0; k < p.length; k++) dst.p.push(p[k]);
  const f = m4 && m4.determinant() < 0;
  for (let k = 0; k < src.i.length; k += 3) { if (f) dst.i.push(src.i[k] + base, src.i[k + 2] + base, src.i[k + 1] + base); else dst.i.push(src.i[k] + base, src.i[k + 1] + base, src.i[k + 2] + base); }
  return dst;
}
function toGeo(T, d) {
  const g = new T.BufferGeometry(), n = d.p.length / 3;
  g.setAttribute("position", new T.BufferAttribute(d.p instanceof Float32Array ? d.p : new Float32Array(d.p), 3));
  g.setIndex(new T.BufferAttribute(n > 65535 ? new Uint32Array(d.i) : new Uint16Array(d.i), 1));
  g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}
// three-ийн геометрийг md болгоно (давхардсан оройг нэгтгэнэ)
function fromThree(T, g, BGU) {
  let h = g.index ? g : g;
  for (const k of Object.keys(h.attributes)) if (k !== "position") h.deleteAttribute(k);
  h = BGU.mergeVertices(h, 1e-6);
  const p = Array.from(h.attributes.position.array), i = h.index ? Array.from(h.index.array) : p.map((_, k) => k).filter((k) => k < p.length / 3);
  g.dispose(); if (h !== g) h.dispose();
  return { p, i };
}
// Өндрийн талбайтай хаалттай давхарга (slab): дээд гадаргуу top(x,z), доод bot(x,z), 4 хана; rg — зурах (дээд [+ доод]), sg — огтлолд
function slabMD(x0, x1, z0, z1, nx, nz, top, bot, withBottom) {
  const W1 = nx + 1, H1 = nz + 1, NT = W1 * H1;
  const p = new Float32Array(NT * 6), it = [], ib = [], iw = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz), k = j * W1 + i; let yt = top(x, z), yb = bot(x, z);
    if (yt < yb + 1e-5) yt = yb + 1e-5;
    p[k * 3] = x; p[k * 3 + 1] = yt; p[k * 3 + 2] = z; p[(NT + k) * 3] = x; p[(NT + k) * 3 + 1] = yb; p[(NT + k) * 3 + 2] = z;
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * W1 + i, b = a + 1, c = a + W1, d = c + 1;
    it.push(a, c, b, b, c, d); ib.push(NT + a, NT + b, NT + c, NT + b, NT + d, NT + c);
  }
  const edge = (ks) => { for (let q = 0; q < ks.length - 1; q++) { const a = ks[q], b = ks[q + 1]; iw.push(a, NT + a, b, b, NT + a, NT + b); } };
  const S = [], E = [], N = [], Wd = [];
  for (let i = 0; i <= nx; i++) { S.push(i); N.push(nz * W1 + (nx - i)); }
  for (let j = 0; j <= nz; j++) { E.push(j * W1 + nx); Wd.push((nz - j) * W1); }
  edge(S); edge(E); edge(N); edge(Wd);
  return { p, NT, it, ib, iw, withBottom };
}
function slabGeos(T, s) {
  const full = new T.BufferGeometry(); full.setAttribute("position", new T.BufferAttribute(s.p, 3));
  full.setIndex(new T.BufferAttribute(new Uint32Array(s.it.concat(s.ib, s.iw)), 1)); full.computeBoundingSphere(); full.computeBoundingBox();
  const vis = new T.BufferGeometry(), n = s.NT;
  // зурах геометр: зөвхөн хэрэгтэй гадаргуу (дээд, хүсвэл доод) — хана бүх талаараа тайрагддаг
  const pv = s.withBottom ? s.p : s.p.subarray(0, n * 3);
  vis.setAttribute("position", new T.BufferAttribute(pv, 3));
  const iv = s.withBottom ? s.it.concat(s.ib) : s.it;
  vis.setIndex(new T.BufferAttribute(n * 2 > 65535 ? new Uint32Array(iv) : new Uint16Array(iv), 1));
  vis.computeVertexNormals(); vis.computeBoundingSphere(); vis.computeBoundingBox();
  return { vis, full };
}
// Муруйн дагуух хаалттай хоолой: ro(t) — гадна радиус, ri(t) — дотор (хөндий; null — бүтэн), sx/sy — хөндлөн огтлолын хавтгайшилт
function tubeMD(T, pts, ro, ri, seg, rad, o = {}) {
  const curve = typeof pts.getPointAt === "function" ? pts : new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])), false, "centripetal", 0.5);
  const fr = curve.computeFrenetFrames(seg, false), d = md(), sx = o.sx || 1, sy = o.sy || 1, C = [];
  for (let i = 0; i <= seg; i++) C.push(curve.getPointAt(i / seg));
  const ring = (rf) => { const base = d.p.length / 3; for (let i = 0; i <= seg; i++) { const t = i / seg, c = C[i], N = fr.normals[i], B = fr.binormals[i], r = Math.max(1e-6, rf(t)); for (let j = 0; j < rad; j++) { const a = (j / rad) * TAU, cx = Math.cos(a) * r * sx, cy = Math.sin(a) * r * sy; d.p.push(c.x + N.x * cx + B.x * cy, c.y + N.y * cx + B.y * cy, c.z + N.z * cx + B.z * cy); } } return base; };
  const wall = (b0, inward) => { for (let i = 0; i < seg; i++) for (let j = 0; j < rad; j++) { const a = b0 + i * rad + j, b = b0 + i * rad + ((j + 1) % rad), c = a + rad, e = b + rad; if (inward) d.i.push(a, e, b, a, c, e); else d.i.push(a, b, e, a, e, c); } };
  const bo = ring(ro); wall(bo, false);
  if (ri) {
    const bi = ring(ri); wall(bi, true);
    for (const [i, s] of [[0, -1], [seg, 1]]) for (let j = 0; j < rad; j++) { const j1 = (j + 1) % rad, o0 = bo + i * rad + j, o1 = bo + i * rad + j1, i0 = bi + i * rad + j, i1 = bi + i * rad + j1; if (s > 0) d.i.push(i0, o0, o1, i0, o1, i1); else d.i.push(i0, o1, o0, i0, i1, o1); }
  } else {
    for (const [i, s] of [[0, -1], [seg, 1]]) { const c = C[i], ci = d.p.length / 3; d.p.push(c.x, c.y, c.z); for (let j = 0; j < rad; j++) { const a = bo + i * rad + j, b = bo + i * rad + ((j + 1) % rad); if (s > 0) d.i.push(ci, a, b); else d.i.push(ci, b, a); } }
  }
  d.curve = curve; d.frames = fr;
  return d;
}
// Эргэлтийн бие (lathe): profile [[r, y], …] — эхний ба сүүлийн цэг тэнхлэг дээр (r = 0) байвал хаалттай
function latheMD(prof, rad) {
  const d = md(), n = prof.length, idx = [];
  for (let k = 0; k < n; k++) { const [r, y] = prof[k]; if (r <= 1e-9) { idx.push([d.p.length / 3]); d.p.push(0, y, 0); } else { const row = []; for (let j = 0; j < rad; j++) { const a = (j / rad) * TAU; row.push(d.p.length / 3); d.p.push(Math.cos(a) * r, y, Math.sin(a) * r); } idx.push(row); } }
  for (let k = 0; k < n - 1; k++) {
    const A = idx[k], B = idx[k + 1];
    for (let j = 0; j < rad; j++) {
      const j1 = (j + 1) % rad, a0 = A.length === 1 ? A[0] : A[j], a1 = A.length === 1 ? A[0] : A[j1], b0 = B.length === 1 ? B[0] : B[j], b1 = B.length === 1 ? B[0] : B[j1];
      if (A.length > 1) d.i.push(a0, b0, a1); if (B.length > 1) d.i.push(a1, b0, b1);
    }
  }
  return d;
}
// Шуугиантай бөөрөнхий бие (эс, эрхтэнцэр): икосаэдр → нэгтгэсэн орой → хэлбэр (sc) → шуугиан (amp)
function blobMD(T, BGU, r, det, seed, amp, sc = [1, 1, 1], fq = 2.2) {
  const d = fromThree(T, new T.IcosahedronGeometry(1, det), BGU), p = d.p;
  for (let k = 0; k < p.length; k += 3) {
    const x = p[k], y = p[k + 1], z = p[k + 2], n = 1 + amp * (fbm3(x * fq + seed, y * fq, z * fq, seed, 2) - 0.5) * 2;
    p[k] = x * r * sc[0] * n; p[k + 1] = y * r * sc[1] * n; p[k + 2] = z * r * sc[2] * n;
  }
  return d;
}

/* ======================= огтлол: хаалттай торыг хавтгайгаар огтолж олон өнцөгт (нүхтэй) болгож гурвалжилна ======================= */
const SEC = { d: new Float32Array(1024) };
// geo (индекстэй, давхардсан оройгүй), A — локал→дэлхий Matrix4 (null — адил), хавтгай n·p + c = 0 (дэлхий). Гогцоонууд out-д
function secLoops(geo, A, nx, ny, nz, c, out) {
  const e = A ? A.elements : null;
  let lx = nx, ly = ny, lz = nz, lc = c;
  if (e) { lx = e[0] * nx + e[1] * ny + e[2] * nz; ly = e[4] * nx + e[5] * ny + e[6] * nz; lz = e[8] * nx + e[9] * ny + e[10] * nz; lc = nx * e[12] + ny * e[13] + nz * e[14] + c; }
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  const bs = geo.boundingSphere, ln = Math.hypot(lx, ly, lz) || 1;
  if (Math.abs(lx * bs.center.x + ly * bs.center.y + lz * bs.center.z + lc) > bs.radius * ln * 1.0001) return 0;
  const P = geo.attributes.position.array, I = geo.index.array, nv = geo.attributes.position.count;
  if (SEC.d.length < nv) SEC.d = new Float32Array(Math.ceil(nv * 1.5));
  const dd = SEC.d;
  for (let i = 0, j = 0; i < nv; i++, j += 3) { const v = lx * P[j] + ly * P[j + 1] + lz * P[j + 2] + lc; dd[i] = v === 0 ? 1e-12 : v; }
  const em = new Map(), px = [], adj = [];
  const pt = (a, b) => {
    const k = a < b ? a * nv + b : b * nv + a; let id = em.get(k); if (id !== undefined) return id;
    const t = dd[a] / (dd[a] - dd[b]); id = px.length / 3;
    px.push(P[a * 3] + (P[b * 3] - P[a * 3]) * t, P[a * 3 + 1] + (P[b * 3 + 1] - P[a * 3 + 1]) * t, P[a * 3 + 2] + (P[b * 3 + 2] - P[a * 3 + 2]) * t);
    adj.push(-1, -1); em.set(k, id); return id;
  };
  const link = (p, q) => { if (adj[p * 2] < 0) adj[p * 2] = q; else adj[p * 2 + 1] = q; if (adj[q * 2] < 0) adj[q * 2] = p; else adj[q * 2 + 1] = p; };
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t], b = I[t + 1], cc = I[t + 2], sa = dd[a] > 0, sb = dd[b] > 0, sc = dd[cc] > 0;
    if (sa === sb && sb === sc) continue;
    let p, q;
    if (sa === sb) { p = pt(a, cc); q = pt(b, cc); } else if (sa === sc) { p = pt(a, b); q = pt(cc, b); } else { p = pt(b, a); q = pt(cc, a); }
    if (p !== q) link(p, q);
  }
  const np = px.length / 3, seen = new Uint8Array(np); let n = 0;
  for (let s = 0; s < np; s++) {
    if (seen[s]) continue;
    const loop = []; let prev = -1, cur = s;
    while (cur >= 0 && !seen[cur]) { seen[cur] = 1; loop.push(cur); const n0 = adj[cur * 2], n1 = adj[cur * 2 + 1], nx2 = n0 !== prev ? n0 : n1; prev = cur; cur = nx2; }
    if (loop.length < 3) continue;
    const k = loop.length, w = new Float64Array(k * 3), l = new Float32Array(k * 3);
    for (let i = 0; i < k; i++) {
      const q = loop[i] * 3, x = px[q], y = px[q + 1], z = px[q + 2]; l[i * 3] = x; l[i * 3 + 1] = y; l[i * 3 + 2] = z;
      if (e) { w[i * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]; w[i * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; w[i * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
      else { w[i * 3] = x; w[i * 3 + 1] = y; w[i * 3 + 2] = z; }
    }
    out.push({ w, l }); n++;
  }
  return n;
}
// Нэг эх (геометр × матриц)-ийн гогцоонуудыг үүрлэлтээр (тэгш гүн — хүрээ, сондгой — нүх) гурвалжилна; таг −n чиглэлд харна
function triLoops(T, loops, n, out) {
  if (!loops.length) return;
  const ax = Math.abs(n.y) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let ux = ax[1] * n.z - ax[2] * n.y, uy = ax[2] * n.x - ax[0] * n.z, uz = ax[0] * n.y - ax[1] * n.x; const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul;
  const vx = -(n.y * uz - n.z * uy), vy = -(n.z * ux - n.x * uz), vz = -(n.x * uy - n.y * ux); // v = (−n) × u → u × v = −n
  const L2 = loops.map((Lp) => { const k = Lp.w.length / 3, a = new Array(k); let mnx = Infinity, mny = Infinity, mxx = -Infinity, mxy = -Infinity, ar = 0;
    for (let i = 0; i < k; i++) { const x = Lp.w[i * 3] * ux + Lp.w[i * 3 + 1] * uy + Lp.w[i * 3 + 2] * uz, y = Lp.w[i * 3] * vx + Lp.w[i * 3 + 1] * vy + Lp.w[i * 3 + 2] * vz; a[i] = new T.Vector2(x, y); if (x < mnx) mnx = x; if (x > mxx) mxx = x; if (y < mny) mny = y; if (y > mxy) mxy = y; }
    for (let i = 0, j = k - 1; i < k; j = i++) ar += a[j].x * a[i].y - a[i].x * a[j].y;
    return { a, L: Lp, area: Math.abs(ar / 2), bb: [mnx, mny, mxx, mxy], par: -1, dep: 0 }; });
  const ord = L2.map((_, i) => i).sort((i, j) => L2[j].area - L2[i].area);
  const inside = (pt, poly) => { let c = false; const a = poly.a; for (let i = 0, j = a.length - 1; i < a.length; j = i++) { if ((a[i].y > pt.y) !== (a[j].y > pt.y) && pt.x < ((a[j].x - a[i].x) * (pt.y - a[i].y)) / (a[j].y - a[i].y) + a[i].x) c = !c; } return c; };
  for (let oi = 0; oi < ord.length; oi++) {
    const Q = L2[ord[oi]], pt = Q.a[0];
    for (let oj = oi - 1; oj >= 0; oj--) { const P = L2[ord[oj]], b = P.bb; if (pt.x < b[0] || pt.x > b[2] || pt.y < b[1] || pt.y > b[3]) continue; if (inside(pt, P)) { Q.par = ord[oj]; Q.dep = P.dep + 1; break; } }
  }
  for (let i = 0; i < L2.length; i++) {
    const O = L2[i]; if (O.dep % 2) continue;
    const holes = L2.filter((H) => H.par === i && H.dep % 2);
    let faces; try { faces = T.ShapeUtils.triangulateShape(O.a.slice(), holes.map((H) => H.a.slice())); } catch { continue; }
    const W3 = [O.L], A2 = [O.a]; for (const H of holes) { W3.push(H.L); A2.push(H.a); }
    const flatW = [], flatL = [], flat2 = [];
    for (let q = 0; q < W3.length; q++) { const Lp = W3[q], k = Lp.w.length / 3; for (let s = 0; s < k; s++) { flatW.push(Lp.w[s * 3], Lp.w[s * 3 + 1], Lp.w[s * 3 + 2]); flatL.push(Lp.l[s * 3], Lp.l[s * 3 + 1], Lp.l[s * 3 + 2]); flat2.push(A2[q][s]); } }
    for (const f of faces) {
      let [a, b, c] = f; const A = flat2[a], B = flat2[b], C = flat2[c];
      if (!A || !B || !C) continue;
      if ((B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) < 0) { const t = b; b = c; c = t; }
      for (const v of [a, b, c]) { out.p.push(flatW[v * 3], flatW[v * 3 + 1], flatW[v * 3 + 2]); out.l.push(flatL[v * 3], flatL[v * 3 + 1], flatL[v * 3 + 2]); }
    }
  }
}

// Өндрийн талбайтай давхаргыг босоо тэнхлэгийн хавтгайгаар (x = const, z = const) шууд огтлох: дээд ба доод муруйн хоорондох тууз
function slabCut(sl, P, out) {
  const n = P.n; if (Math.abs(n.y) > 1e-9) return false;
  const ax = Math.abs(n.z) < 1e-9 ? 0 : Math.abs(n.x) < 1e-9 ? 2 : -1; if (ax < 0) return false;
  const q = -P.c / (ax === 0 ? n.x : n.z);
  if (ax === 0 ? q <= sl.x0 || q >= sl.x1 : q <= sl.z0 || q >= sl.z1) return true;
  const a0 = ax === 0 ? sl.z0 : sl.x0, a1 = ax === 0 ? sl.z1 : sl.x1, N = sl.ns, flip = ax === 0 ? n.x < 0 : n.z > 0;
  let px = 0, pz = 0, pt = 0, pb = 0;
  const v = (x, y, z) => { out.p.push(x, y, z); out.l.push(x, y, z); };
  for (let i = 0; i <= N; i++) {
    const s = lerp(a0, a1, i / N), x = ax === 0 ? q : s, z = ax === 0 ? s : q, yb = sl.bot(x, z); let yt = sl.top(x, z); if (yt < yb + 1e-5) yt = yb + 1e-5;
    if (i) {
      if (flip) { v(px, pt, pz); v(x, yt, z); v(px, pb, pz); v(x, yt, z); v(x, yb, z); v(px, pb, pz); }
      else { v(px, pt, pz); v(px, pb, pz); v(x, yt, z); v(x, yt, z); v(px, pb, pz); v(x, yb, z); }
    }
    px = x; pz = z; pt = yt; pb = yb;
  }
  return true;
}

/* ======================= дэлгэцийн давхарга (DOM): масштаб, мэдээллийн карт, шалгалт, давхаргын жагсаалт ======================= */
const CSS = `
.hst-ov{position:absolute;z-index:5;pointer-events:none;font:600 12.5px/1.4 Manrope,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#eef4fa}
.hst-ov[hidden]{display:none!important}
.hst-ov :is(button,[data-hit]){pointer-events:auto}
.hst-b{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:34px;min-height:34px;padding:4px 10px;border:0;border-radius:9px;background:rgba(255,255,255,.14);color:#fff;font:inherit;font-weight:700;cursor:pointer;touch-action:manipulation}
.hst-b:hover{background:rgba(255,255,255,.26)}
.hst-b.pri{background:#ffd166;color:#1d2a38}.hst-b.pri:hover{background:#ffe08f}
.hst-ov :focus-visible{outline:2px solid #ffd166;outline-offset:2px}
.hst-scale{left:12px;bottom:12px;display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-shadow:0 1px 2px rgba(0,0,0,.75)}
.hst-scale i{display:block;height:7px;border:2px solid #fff;border-top:0;box-shadow:0 1px 2px rgba(0,0,0,.55);transition:width .12s}
.hst-scale small{font-size:11px;opacity:.85;font-weight:600}
.hst-scale.hst-hid{visibility:hidden!important}
.hst-card{right:10px;top:10px;width:min(340px,calc(100% - 20px));max-height:calc(100% - 64px);overflow:auto;padding:10px 12px 11px;border-radius:13px;background:rgba(8,20,36,.9);box-shadow:0 14px 32px -14px rgba(0,0,0,.75);pointer-events:auto;-webkit-user-select:text;user-select:text}
.hst-card h4{margin:0 34px 1px 0;font-size:14.5px;font-weight:800;color:#ffd166;line-height:1.3}
.hst-card .la{margin:0 0 6px;font-style:italic;color:#b9d0e6;font-weight:600}
.hst-card p{margin:0 0 7px;font-weight:500;line-height:1.48;color:#e8eef5}
.hst-card .dim{display:inline-block;margin:0 4px 4px 0;padding:2px 9px;border-radius:999px;background:rgba(255,255,255,.12);font-size:12px;font-weight:700}
.hst-card .x{position:absolute;right:6px;top:6px;min-width:30px;min-height:30px;padding:0}
.hst-card .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.hst-quiz{left:50%;top:10px;transform:translateX(-50%);width:min(540px,calc(100% - 20px));padding:10px 12px 11px;border-radius:14px;background:rgba(9,22,40,.93);box-shadow:0 16px 36px -14px rgba(0,0,0,.8);pointer-events:auto}
.hst-qh{display:flex;align-items:center;gap:8px;font-size:12px;color:#b9d0e6}
.hst-qh b{color:#ffd166;font-size:12.5px}.hst-qh span{flex:1}
.hst-qq{margin:6px 0 8px;font-size:15px;font-weight:800;line-height:1.35;color:#fff}
.hst-qo{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.hst-qo .hst-b{justify-content:flex-start;min-height:40px;text-align:left;white-space:normal;line-height:1.25;font-weight:700}
.hst-qo .hst-b.ok{background:#15803d}.hst-qo .hst-b.bad{background:#b91c1c}
.hst-qf{margin-top:7px;min-height:1.3em;font-weight:700}
.hst-qf.ok{color:#86efac}.hst-qf.bad{color:#fca5a5}
.hst-qhint{font-size:12px;opacity:.75;font-weight:500}
.hst-leg{left:10px;top:10px;display:flex;flex-direction:column;gap:1px;max-height:calc(100% - 64px);overflow:auto;padding:5px;border-radius:12px;background:rgba(8,20,36,.8);pointer-events:auto;max-width:min(250px,calc(100% - 20px))}
.hst-leg .hd{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:2px 4px 3px 6px;font-size:11.5px;color:#b9d0e6;font-weight:800;letter-spacing:.02em}
.hst-leg .it{display:flex;align-items:center;gap:7px;width:100%;min-height:30px;padding:3px 8px;border:0;border-radius:8px;background:transparent;color:#eef4fa;font:inherit;font-size:12px;font-weight:700;text-align:left;cursor:pointer}
.hst-leg .it:hover{background:rgba(255,255,255,.1)}
.hst-leg .it s{flex:none;width:13px;height:13px;border-radius:4px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.35)}
.hst-leg .it em{margin-left:auto;font-style:normal;font-size:10.5px;opacity:.7;font-weight:600}
.hst-leg .it[data-st="1"] s{opacity:.4}.hst-leg .it[data-st="1"]{color:#b9d0e6}
.hst-leg .it[data-st="2"]{color:#7f93a8}.hst-leg .it[data-st="2"] span{text-decoration:line-through}.hst-leg .it[data-st="2"] s{opacity:.15}
.hst-leg.min .it{display:none}
.hst-qon>.hst-leg{display:none!important}
.hst-back{right:10px;bottom:12px}
.hst-cap{left:8px;right:8px;bottom:8px;padding:4px 10px 5px;border-radius:10px;background:#7a3e06;color:#fff;font-size:12px;font-weight:700;line-height:1.3;white-space:pre-line;box-shadow:0 8px 20px -10px rgba(0,0,0,.8)}
.hst-busy{left:50%;top:50%;transform:translate(-50%,-50%);padding:9px 16px;border-radius:12px;background:rgba(8,20,36,.82);font-size:13.5px}
@media (max-width:560px){
  /* утсан дээр карт доод талд (48 % хүртэл); «← Буцах» харагдаж байвал түүний дээр (44 %). Урт текст карт дотроо гүйлгэгдэнэ */
  .hst-card{left:6px;right:6px;top:auto;bottom:6px;width:auto;max-height:48%;padding:8px 10px 9px;font-size:12.5px;overscroll-behavior:contain}
  .sgp-view:has(>.hst-back:not([hidden])) .hst-card{bottom:58px;max-height:44%}
  .hst-card h4{font-size:13.5px}.hst-card p{line-height:1.4;margin-bottom:5px}
  /* намхан карт: «Ойртож харах» ба үсрэх товч картын доод талд үргэлж харагдана (текст нь ард нь гүйлгэгдэнэ), нэг мөрөнд.
     Доор нь үргэлжлэл байвал (.more) товчны мөрийн дээд талд бүдгэрэлт ба «⌄» тэмдэг — гүйлгэж болохыг харуулна; төгсгөлд хүрэхэд арилна */
  .hst-card .row{position:sticky;bottom:-9px;z-index:1;flex-wrap:nowrap;align-items:stretch;margin:4px -10px -9px;padding:5px 10px 7px;background:rgb(10,22,38)}
  .hst-card.more .row::before{content:"⌄";position:absolute;left:0;right:0;top:-20px;height:20px;background:linear-gradient(to top,rgb(10,22,38),rgba(10,22,38,0));color:#ffd166;font-size:15px;line-height:12px;text-align:center;pointer-events:none}
  .hst-card .row .hst-b{flex:none;min-height:31px;padding:3px 9px;font-size:12px;line-height:1.2;white-space:nowrap}
  .hst-card .row .hst-b.pri{flex:1 1 0;min-width:0;white-space:normal;text-align:center}
  .hst-quiz{top:6px;width:calc(100% - 12px);padding:7px 9px 8px;background:rgba(9,22,40,.88)}
  .hst-qh{font-size:11px;gap:6px}.hst-qh>b{display:none}.hst-qh .hst-b{padding:2px 8px;font-size:12px}
  .hst-qq{font-size:13.5px;margin:3px 0 5px}
  .hst-qhint{display:none}
  .hst-qo{gap:5px}
  .hst-qo .hst-b{min-height:34px;padding:3px 8px;font-size:12.5px}
  .hst-qf{margin-top:4px;font-size:12.5px}
  .hst-leg{top:6px;left:6px;max-width:calc(100% - 12px)}
  .hst-scale{left:8px;bottom:8px}
}
@media (prefers-reduced-motion:reduce){.hst-scale i{transition:none}}
/* хэвтээ утас (өндөр ≤ 500): эсийн түвшний үзэгдэлд хажуугийн самбар баруун талд (бүтэн биеийн .anx-tall дүрэмтэй ижил) — доош
   түлхэгдэж, гүйлгэх аргагүй болохгүй; .lab-sb самбар дотроо гүйлгэгдэнэ. Зөвхөн hist үзэгдэлтэй өрөөнд (бусад лабын байрлал өөрчлөгдөхгүй) */
@media (max-width:900px) and (max-height:500px) and (orientation:landscape){
  .lab-room:has(.hst-ov){overflow-y:hidden;grid-template-columns:minmax(0,1fr) min(300px,42vw);grid-template-rows:minmax(0,1fr)}
  .lab-room:has(.hst-ov) .lab-side{border-top:0;border-left:1px solid var(--l-line)}
  /* хэвтээ утсанд карт тайзны баруун хэсгийг (≤ 58 %) эзэлнэ — сонгосон бүтэц зүүн талд харагдана (W.safe → r) */
  .hst-card{width:min(300px,58%)}
  .hst-card .row{position:sticky;bottom:-11px;z-index:1;margin:4px -12px -11px;padding:6px 12px 9px;background:rgb(10,22,38)}
  .hst-card.more .row::before{content:"⌄";position:absolute;left:0;right:0;top:-20px;height:20px;background:linear-gradient(to top,rgb(10,22,38),rgba(10,22,38,0));color:#ffd166;font-size:15px;line-height:12px;text-align:center;pointer-events:none}
}
`;
let cssDone = false;
function addCSS() { if (cssDone) return; cssDone = true; const s = document.createElement("style"); s.id = "hst-css"; s.textContent = CSS; document.head.append(s); }
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const btn = (txt, cls, k) => { const b = el("button", "hst-b" + (cls ? " " + cls : ""), txt); b.type = "button"; if (k) b.dataset.k = k; return b; };

// дэвсгэр: бүдэг эсийн хээ (гистологийн зүсмэл санагдуулам)
function drawBgCells(c, w, h) {
  const R = rng(17), s = Math.max(46, Math.min(w, h) / 9);
  c.save(); c.strokeStyle = "rgba(220,235,255,0.06)"; c.lineWidth = 1.2;
  for (let y = -s; y < h + s; y += s * 0.86) for (let x = ((y / s) % 2) * s * 0.5 - s; x < w + s; x += s) {
    const cx = x + (R() - 0.5) * s * 0.4, cy = y + (R() - 0.5) * s * 0.4, r = s * (0.34 + R() * 0.12);
    c.beginPath(); for (let k = 0; k <= 7; k++) { const a = (k / 7) * TAU + R() * 0.2, rr = r * (0.9 + R() * 0.2); if (k) c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else c.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } c.closePath(); c.stroke();
    if (R() < 0.55) { c.beginPath(); c.arc(cx + (R() - 0.5) * r * 0.3, cy + (R() - 0.5) * r * 0.3, r * 0.26, 0, TAU); c.stroke(); }
  }
  c.restore();
}

// Камерын байрлал: dir чиглэлээс хайрцгийг (төв c, хагас хэмжээ h) дэлгэцэнд багтаах (lab-sim-pro.js-ийн fitView)
// sf — дэлгэцийн дээд/доод (t, b) ба зүүн/баруун (l, r) хэсгийг бүрхсэн самбарын хувь: бүтцийг үлдсэн чөлөөт хэсгийн төвд байрлуулна.
// d — камераас зорилт хүртэлх зай (чөлөөт хэсгийн хувилбаруудыг харьцуулахад: бага нь загвар том харагдана)
function fitView(V, dir, c, h, m = 0.9, sf) {
  const T = V.THREE, cam = V.camera, tv0 = Math.tan((((cam && cam.fov) || 35) * Math.PI) / 360), th0 = tv0 * ((cam && cam.aspect) || 1.6);
  const ft = sf ? clamp(sf.t || 0, 0, 0.6) : 0, fb = sf ? clamp(sf.b || 0, 0, 0.6) : 0, tv = tv0 * Math.max(0.3, 1 - ft - fb);
  const fl = sf ? clamp(sf.l || 0, 0, 0.6) : 0, fr = sf ? clamp(sf.r || 0, 0, 0.6) : 0, th = th0 * Math.max(0.3, 1 - fl - fr);
  const d = new T.Vector3(dir[0], dir[1], dir[2]).normalize(), r = new T.Vector3().crossVectors(d.clone().negate(), new T.Vector3(0, 1, 0)).normalize();
  const u = new T.Vector3().crossVectors(r, d.clone().negate()), o = new T.Vector3();
  let need = 0.01;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    o.set(sx * h[0], sy * h[1], sz * h[2]); const z = o.dot(d);
    need = Math.max(need, z + Math.abs(o.dot(r)) / (th * m), z + Math.abs(o.dot(u)) / (tv * m));
  }
  const sh = -(fb - ft) * need * tv0, sx = -(fl - fr) * need * th0;
  const tg = [c[0] + u.x * sh + r.x * sx, c[1] + u.y * sh + r.y * sx, c[2] + u.z * sh + r.z * sx];
  return { pos: [tg[0] + d.x * need, tg[1] + d.y * need, tg[2] + d.z * need], target: tg, d: need };
}
const smallStage = (V) => { const c = V.renderer && V.renderer.domElement; return !!c && c.clientWidth > 0 && (c.clientWidth < 560 || c.clientHeight < 420); };
// гулсуурын дээд хязгаарыг загварт тааруулна (загвар бүрт өөр): тодорхойлолт (самбар дахин зурагдахад) ба одоо харагдаж буй гулсуур
const paramMax = (def, max) => { if (!def || !(max >= (def.min || 0))) return; def.max = max; for (const el of document.querySelectorAll(`.lab-side input[type=range][data-p="${def.k}"]`)) el.max = String(max); };
const HELP = "<p><b>Бүтэц дээр</b> дарж (товшиж) нэр, үүрэг, бодит хэмжээг уншина. Зүүн дээд жагсаалтаас давхарга бүрийг <b>харагдах → тунгалаг → нуух</b> төлөвт шилжүүлнэ. Зүүн доорх шугам — камерын одоогийн томруулгын бодит масштаб.</p><p><b>Шалгах</b> горим: «…-г ол» асуултад загвар дээрх бүтцийг дарна (эсвэл хажуугийн «Бүтэц сонгох» жагсаалтаас); «Энэ юу вэ?» асуултад нэрийг сонгоно.</p>";

// 32³ утгын шуугианы бүтэц (нэг удаа үүсгэж бүх үзэгдэлд хуваалцана)
let NZ = null;
function noiseTex(T) {
  if (NZ) return NZ;
  const n = 32, d = new Uint8Array(n * n * n), R = rng(12345); for (let i = 0; i < d.length; i++) d[i] = Math.floor(R() * 256);
  const t = new T.Data3DTexture(d, n, n, n); t.format = T.RedFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.generateMipmaps = false; t.needsUpdate = true;
  return (NZ = t);
}

/* ======================= ертөнц: үзүүлэгч, бүтцийн бүртгэл, зүсэлт, давхарга, шошго, шалгалт ======================= */
function world(X, o) {
  const SG = window.SGPro; if (!SG || !SG.view) throw new Error("SGPro үзүүлэгч ачаалагдсангүй");
  const V = SG.view(X, { title: o.title, bg: o.bg || ["#465c70", "#121c27"], pattern: drawBgCells, onPlay: o.onPlay, playing: false, help: o.help || HELP });
  const T = V.THREE, hi = V.quality !== "lo", G3 = window.SG3D || {}, BGU = G3.BufferGeometryUtils;
  const W = { V, T, hi, X, BGU, um: o.um || 1000, eps: o.eps || 2e-5, S: new Map(), list: [], labs: [], planes: [], sel: null, t: 0, root: new T.Group(), info: o.info || {}, zones: o.zones || null, anim: [], dirty: new Set(), lastCut: 0, step: () => {} };
  W.root.name = "hist"; V.root.add(W.root);
  if (V.cc) { V.cc.minDistance = o.minD ?? 0.02; V.cc.maxDistance = o.maxD ?? 40; V.cc.maxPolarAngle = Math.PI * 0.62; }
  if (V.ground) try { V.ground({ opacity: 0.38 }); } catch {}
  // нэмэлт зөөлөн гэрэл (камерын талаас) — эдийн өнгө бараан хэсэгтээ ч уншигдана
  const fill = new T.DirectionalLight(0xfff1e6, 0.35); fill.position.set(-3, 2, 5); V.scene.add(fill);
  // hL = 1: Вороной хөршийн давталтын хязгаар uniform — D3D хөрвүүлэгч давталтыг задлахгүй (хөрвөх хугацаа олон дахин богино)
  const PU = { hPl: { value: [0, 1, 2, 3, 4].map(() => new T.Vector4(0, 1, 0, 1e9)) }, hNP: { value: 0 }, hEps: { value: W.eps }, hL: { value: 1 }, hNz: { value: noiseTex(T) } };

  /* ---- материал: эдийн хээтэй (урд тал, таг, тунгалаг, бүдгэрэх) ---- */
  // o: {pat, c1, c2, c3, s, k:[4], k2:[4], dir:[3], rim: hex, rimK, rough, sheen, clear, b}
  function mats(p) {
    const C = (h) => new T.Color(h), v4 = (a, d) => new T.Vector4(...(a || d));
    const rim = C(p.rim || p.c1 || "#ffffff");
    const u = { hPat: { value: p.pat || 0 }, hC1: { value: C(p.c1 || "#ffffff") }, hC2: { value: C(p.c2 || p.c1 || "#888888") }, hC3: { value: C(p.c3 || p.c1 || "#ffffff") },
      hK: { value: v4(p.k, [0.1, 0, 0, 0]) }, hK2: { value: v4(p.k2, [1, 0.12, 1, 0]) }, hS: { value: p.s || 0.01 }, hDir: { value: new T.Vector3(...(p.dir || [0, 1, 0])) },
      hRim: { value: new T.Vector4(rim.r, rim.g, rim.b, p.rimK ?? 0.28) }, hB: { value: p.b ?? 0.08 }, hCap: { value: 0 }, hSel: { value: 0 }, hFade: { value: 1 }, ...PU };
    if (p.noClip) u.hNP = { value: 0 }; // томруулсан оруулга г.м. зүсэлтэд хамаарахгүй
    const mk = (cap, kind) => {
      const ghost = kind === "g", fade = kind === "t";
      const base = { color: new T.Color().setScalar(p.k0 ?? 0.45), roughness: p.rough ?? 0.52, metalness: 0, transparent: ghost || fade, opacity: ghost ? (p.ghost ?? 0.13) : 1, depthWrite: !ghost, side: ghost ? T.DoubleSide : T.FrontSide };
      // MeshStandardMaterial (хоёр түвшинд): «нэвчсэн гэрэл» (SSS) мэт харагдах ирмэгийн гэрлийг шэйдер өөрөө нэмнэ — хөрвөх хугацаа, GPU хэмнэнэ
      const m = new T.MeshStandardMaterial(base);
      if (cap) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -4 * (p.level || 0) - 2; }
      if (ghost) m.forceSinglePass = true; // нэг дамжлага — урьдчилан хөрвүүлсэн программ ашиглагдана
      return inject(m, cap ? Object.assign({}, u, { hCap: { value: 1 } }) : ghost ? Object.assign({}, u, { hRim: { value: new T.Vector4(rim.r, rim.g, rim.b, 0.9) } }) : u);
    };
    const set = { u, f: mk(false), c: null, g: null, t: null, p };
    set.cap = () => set.c || (set.c = mk(true));
    set.ghost = () => set.g || (set.g = mk(false, "g"));
    return set;
  }
  W.mats = mats;
  // Шэйдерийг урьдчилан (асинхрон) хөрвүүлэх: тунгалаг (x-ray) хувилбар, instancing — анх ашиглахад гацахгүй
  const warm = new T.Group(); warm.name = "hst-warm"; V.scene.add(warm);
  let wg = null;
  W.warm = () => {
    const r = V.renderer; if (!r || !r.compileAsync) return Promise.resolve();
    if (!W.warmed) {
      W.warmed = true; wg = new T.BufferGeometry(); wg.setAttribute("position", new T.BufferAttribute(new Float32Array(9), 3));
      const S0 = W.list.find((S) => !S.mesh.isInstancedMesh), S1 = W.list.find((S) => S.mesh.isInstancedMesh);
      if (S0) warm.add(new T.Mesh(wg, S0.set.ghost())); if (S1) warm.add(new T.InstancedMesh(wg, S1.set.ghost(), 1));
      for (const m of warm.children) m.frustumCulled = false;
    }
    const t0 = performance.now();
    return r.compileAsync(V.scene, V.camera).catch(() => {}).then(() => { warm.clear(); W.compileMs = performance.now() - t0; });
  };
  // барьж дуустал (шэйдер хөрвөх хүртэл) загварыг нууж, «бэлтгэж байна» гэж харуулна
  W.reveal = (p) => {
    W.root.visible = false; if (UI.busy) UI.busy.hidden = false;
    const r = V.renderer, t0 = performance.now(), go = () => r && r.compileAsync ? r.compileAsync(V.scene, V.camera).catch(() => {}) : Promise.resolve();
    return Promise.resolve(p).then(go).then(() => { W.compileMs = performance.now() - t0; if (W.dead) return; W.root.visible = true; if (UI.busy) UI.busy.hidden = true; return W.warm(); });
  };

  /* ---- бүтэц: нэг mesh (эсвэл InstancedMesh) = нэг сонгогдох бүтэц ---- */
  const ray0 = T.Mesh.prototype.raycast, rayI = T.InstancedMesh.prototype.raycast, _hp = new T.Vector3();
  const kept = (p, tol) => { for (const P of W.planes) if (P.on && P.n.dot(p) + P.c < -tol) return false; return true; };
  function clipRay(rc, out) {
    const n0 = out.length, px = this.userData.proxy, g = this.geometry;
    if (px) this.geometry = px;
    try { (this.isInstancedMesh ? rayI : ray0).call(this, rc, out); } finally { this.geometry = g; }
    const lv = this.userData.cap ? this.userData.lv || 0 : 0;
    for (let i = out.length - 1; i >= n0; i--) { if (!this.userData.noClip && !kept(out[i].point, W.eps * 20)) out.splice(i, 1); else if (this.userData.cap) out[i].distance -= (lv + 1) * 1e-5 * (1 + out[i].distance); }
  }
  // key, mesh, {p (материалын тохиргоо), level, sec (огтлолын геометр), proxy, noCap, grp}
  W.add = (key, mesh, op = {}) => {
    const set = op.set || mats(Object.assign({ level: op.level || 0 }, op.p || {}));
    mesh.material = set.f; mesh.userData.pick = key; mesh.userData.noShadow = true; mesh.raycast = clipRay; mesh.name = key;
    if (op.proxy) mesh.userData.proxy = op.proxy;
    const par = op.parent || W.root; par.add(mesh); par.updateWorldMatrix(true, false); mesh.updateMatrixWorld(true); // эцэг саяхан байрлалаа сольсон байж болно
    const S = { key, mesh, set, level: op.level || 0, state: 0, cap: null, pieces: new Map(), src: [], grp: op.grp || "", ghostable: op.ghostable !== false, info: W.info[key] || null, lift: 0, slab: op.slab || null, extra: [] };
    if (op.slab) { const cm = new T.Mesh(new T.BufferGeometry(), set.cap()); cm.userData.pick = key; cm.userData.noShadow = true; cm.userData.cap = true; cm.userData.lv = op.level || 0; cm.raycast = clipRay; cm.name = key + ":cap"; cm.visible = false; cm.frustumCulled = false; W.root.add(cm); S.cap = cm; }
    else if (!op.noCap) {
      const g = op.sec || mesh.geometry;
      if (mesh.isInstancedMesh) { const ms = [], m4 = new T.Matrix4(); for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, m4); ms.push(new T.Matrix4().multiplyMatrices(mesh.matrixWorld, m4)); } S.src.push({ g, ms }); }
      else S.src.push({ g, ms: [mesh.matrixWorld.clone()] });
      const cm = new T.Mesh(new T.BufferGeometry(), set.cap()); cm.userData.pick = key; cm.userData.noShadow = true; cm.userData.cap = true; cm.userData.lv = op.level || 0; cm.raycast = clipRay; cm.name = key + ":cap"; cm.visible = false; cm.frustumCulled = false;
      W.root.add(cm); S.cap = cm;
    }
    W.S.set(key, S); W.list.push(S);
    return S;
  };
  W.get = (k) => W.S.get(k);
  // нэмэлт mesh (жишээ нь давхаргын доод гадаргуу) — бүтцийн төлөв, материалыг дагана
  W.extra = (key, m) => { const S = W.S.get(key); if (!S) return null; m.material = S.mesh.material; m.userData.pick = key; m.userData.noShadow = true; m.raycast = clipRay; m.name = key + ":x"; S.mesh.add(m); S.extra.push(m); return m; };
  // treatAsOpaque: N8AO тунгалаг гадаргууг тусад нь дахин зурахгүй (x-ray-д гурвалжин хоёр дахин өсөхөөс сэргийлнэ)
  const syncX = (S) => { S.mesh.userData.treatAsOpaque = S.state === 1; for (const e of S.extra) { e.material = S.mesh.material; e.userData.noPick = S.mesh.userData.noPick; e.renderOrder = S.mesh.renderOrder; e.userData.treatAsOpaque = S.state === 1; } };

  /* ---- зүсэлтийн хавтгай: n·p + c ≥ 0 тал үлдэнэ ---- */
  W.plane = (i, n, c, on = true) => {
    let P = W.planes[i]; if (!P) P = W.planes[i] = { n: new T.Vector3(0, 1, 0), c: 0, on: false };
    const nn = new T.Vector3(n[0], n[1], n[2]).normalize();
    if (P.on === on && P.n.equals(nn) && Math.abs(P.c - c) < 1e-9) return;
    P.n.copy(nn); P.c = c; P.on = on; W.dirty.add(i); syncPU();
  };
  function syncPU() { let k = 0; for (const P of W.planes) if (P && P.on && k < 5) { PU.hPl.value[k].set(P.n.x, P.n.y, P.n.z, P.c); k++; } PU.hNP.value = k; }
  function rebuildCap(S) {
    const parts = [...S.pieces.values()].filter((q) => q.p.length);
    let n = 0; for (const q of parts) n += q.p.length;
    const pos = new Float32Array(n), loc = new Float32Array(n), nrm = new Float32Array(n); let o2 = 0;
    for (const q of parts) { pos.set(q.p, o2); loc.set(q.l, o2); for (let i = 0; i < q.p.length; i += 3) { nrm[o2 + i] = q.n[0]; nrm[o2 + i + 1] = q.n[1]; nrm[o2 + i + 2] = q.n[2]; } o2 += q.p.length; }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nrm, 3)); g.setAttribute("aL", new T.BufferAttribute(loc, 3));
    S.cap.geometry.dispose(); S.cap.geometry = g; S.hasCap = n > 0; syncCapVis(S);
  }
  const syncCapVis = (S) => { if (S.cap) S.cap.visible = !!S.hasCap && S.state === 0 && !S.fading; };
  W.recut = (force) => {
    if (!W.dirty.size && !force) return;
    const idx = force ? W.planes.map((_, i) => i) : [...W.dirty]; W.dirty.clear();
    const t0 = performance.now();
    for (const S of W.list) {
      if (!S.cap) continue;
      for (const i of idx) {
        const P = W.planes[i]; if (!P || !P.on) { S.pieces.delete(i); continue; }
        const out = { p: [], l: [] };
        if (!(S.slab && slabCut(S.slab, P, out))) {
          if (S.slab && !S.src.length) S.src.push({ g: S.slab.full(), ms: [null] });
          for (const src of S.src) for (const A of src.ms) { const loops = []; if (secLoops(src.g, A, P.n.x, P.n.y, P.n.z, P.c, loops)) triLoops(T, loops, P.n, out); }
        }
        S.pieces.set(i, { p: out.p, l: out.l, n: [-P.n.x, -P.n.y, -P.n.z] });
      }
      rebuildCap(S);
    }
    W.cutMs = performance.now() - t0;
  };

  /* ---- бүтцийн төлөв: 0 харагдана, 1 тунгалаг (x-ray), 2 нуугдсан ---- */
  W.state = (key, st) => {
    const S = W.S.get(key); if (!S) return;
    st = S.ghostable || st !== 1 ? st : 0;
    S.state = st; S.mesh.visible = st !== 2; S.mesh.material = st === 1 ? S.set.ghost() : S.set.f; S.mesh.userData.noPick = st === 1;
    S.mesh.renderOrder = st === 1 ? 2 : 0; syncCapVis(S); syncX(S);
    W.onState && W.onState(S);
  };
  // хуулах/буцаах хөдөлгөөн: тунгалагшиж дээш хөөрнө
  W.fadeTo = (key, show, lift = 0.4) => {
    const S = W.S.get(key); if (!S) return;
    W.anim = W.anim.filter((a) => a.S !== S);
    const want = show ? 0 : 2;
    if (S.state === want && !S.fading) return;
    if (show) { S.state = 0; S.mesh.visible = true; }
    S.fading = true; S.fadeOut = !show; syncCapVis(S); S.mesh.material = S.set.f; S.mesh.userData.noPick = true; syncX(S); W.onState && W.onState(S);
    W.anim.push({ S, show, t: 0, dur: 0.75, lift, y0: S.mesh.position.y });
  };
  function stepAnim(dt) {
    for (let i = W.anim.length - 1; i >= 0; i--) {
      const a = W.anim[i]; a.t += dt / a.dur; const u = sstep(a.t), S = a.S, k = a.show ? 1 - u : u;
      S.set.u.hFade.value = 1 - k; S.mesh.position.y = (S.base ?? (S.base = S.mesh.position.y)) + a.lift * k;
      if (a.t >= 1) {
        W.anim.splice(i, 1); S.fading = false; S.mesh.position.y = S.base; S.set.u.hFade.value = 1;
        S.state = a.show ? 0 : 2; S.mesh.visible = a.show; S.mesh.material = S.set.f; S.mesh.userData.noPick = false; syncCapVis(S); syncX(S);
        W.state(S.key, a.show && W.xray && W.x0 && W.x0.includes(S.key) ? 1 : S.state);
      }
    }
  }

  /* ---- шошго (LOD: камерын зай, бүлэг, тайрагдсан хэсэг) ---- */
  // pos [x,y,z], {k (бүтэц — нуугдвал шошго нуугдана), near, far (камераас зангуу хүртэлх зай), prio, off, px, grp}
  // nrm — шошго зөвхөн тэр нүүрийг харж байхад (жишээ нь урд зүсэлтийн нүүр [0,0,1])
  // Жижиг тайзан дээр (утас, smallStage) автоматаар:
  //  · шатны гарчиг — q.ov-той, «N · …» бичвэртэй шошго (эсвэл q.stage: "N"): хэд хэдэн шатны гарчиг зэрэг харагдах үед (ерөнхий
  //    харагдац) жижиг загваруудыг бүрхэхгүйн тулд зөвхөн дугаартай тэмдэг («1», «2» …) болно; бүтэн гарчиг нь «Шат руу очих» жагсаалтад
  //    ба тухайн шатанд ойртоход харагдана.
  //  · хөдөлгөөний тайлбар — q.prio ≥ 10 ба q.noClip (эсвэл q.cap: true): 3D шошгоны оронд тайзны доод мөрөнд HTML тайлбар болно
  //    (дээд ирмэг, жагсаалтын доор орж тайрагдахгүй; масштабын шугамын байрыг эзэлнэ — загварыг бүрхэхгүй).
  W.lab = (text, pos, q = {}) => {
    const a = new T.Object3D(); a.position.set(pos[0], pos[1], pos[2]); W.root.add(a);
    const h = V.label(text, a, { px: q.px || 12, prio: q.prio || 0, off: q.off || [0, 0, 0], group: q.grp || "", bg: q.bg, color: q.color, line: q.line, bgOpacity: q.bgOpacity });
    const l = { h, a, k: q.k || null, near: q.near ?? 0, far: q.far ?? 1e9, on: true, grp: q.grp || "", pos: a.position, nrm: q.nrm ? new T.Vector3(...q.nrm).normalize() : null, noClip: !!q.noClip,
      txt: String(text ?? ""), shTxt: String(text ?? ""), chip: false, st: null, cap: q.cap ?? ((q.prio || 0) >= 10 && !!q.noClip), prio: q.prio || 0, bg: q.bg || "", off: q.off || [0, 0, 0], px: q.px || 12 };
    const sm = q.stage != null ? [0, String(q.stage)] : q.ov ? /^\s*(\d+)\s*·/.exec(l.txt) : null; if (sm) l.st = sm[1];
    const set0 = h.set; l.set0 = set0;
    h.set = (s) => { l.txt = String(s ?? ""); const w = l.chip ? l.st : l.txt; if (w !== l.shTxt) { l.shTxt = w; set0(w); } };
    W.labs.push(l); return l;
  };
  const _cp = new T.Vector3(), _cd = new T.Vector3();
  let capShown = "", capBg = "", capR = "";
  function updLabs() {
    V.camera.getWorldPosition(_cp);
    const sm = smallStage(V); let nSt = 0, capL = null;
    // сонгосон бүтцийн тэмдэг (W.selTag) харагдаж байхад тэр бүтцийн (эсвэл alias-ийн) өөрийн шошго нуугдана — нэг бүтцэд нэг нэр
    const sk = W.selTag && W.sel ? W.sel : null, sa = sk ? (W.S.get(sk) || {}).alias || sk : null;
    for (const l of W.labs) {
      const S = l.k ? W.S.get(l.k) : null, d = _cp.distanceTo(l.pos);
      l.v0 = l.on && d >= l.near && d <= l.far && (!l.nrm || _cd.subVectors(_cp, l.pos).dot(l.nrm) > d * 0.22) && (!S || (S.state !== 2 && !S.fading)) && (l.noClip || kept(l.pos, W.eps * 50)) && !(W.quiz && W.quiz.on) && (!l.vf || l.vf()) && !(sa && l.k && (S ? S.alias || l.k : l.k) === sa);
      if (l.v0 && l.st) nSt++;
    }
    const chip = sm && nSt > 1;
    for (const l of W.labs) {
      let vis = l.v0;
      if (l.st && l.chip !== chip) { l.chip = chip; const w = chip ? l.st : l.txt; if (w !== l.shTxt) { l.shTxt = w; l.set0(w); } }
      if (l.cap && sm) { if (vis && l.txt.trim() && (!capL || l.prio > capL.prio)) capL = l; vis = false; }
      if (vis !== l.vis) { l.vis = vis; l.h.show(vis); }
    }
    if (!UI.cap) return;
    // хэрэглэгч шошгыг нуусан (toolbar «шошго», L) бол тайлбар ч нуугдана — том дэлгэц дээрх 3D тайлбартай адил
    const lb = capL && host && host.parentElement ? host.parentElement.querySelector('.sgp-bar [data-k="lbl"]') : null;
    const want = capL && !(lb && lb.getAttribute("aria-pressed") === "false") ? capL.txt.trim() : "";
    // тайлбарын үед масштабыг ангиар (hst-hid) нууна — үзэгдлийн өөрийн шийдвэр (style.visibility) хэвээр үлдэж, тайлбар дуусахад сэргэнэ
    if (want !== capShown) { capShown = want; UI.cap.textContent = want; UI.cap.hidden = !want; if (UI.scale) UI.scale.classList.toggle("hst-hid", !!want); }
    if (want) {
      const bg = capL.bg || "#7a3e06"; if (bg !== capBg) { capBg = bg; UI.cap.style.background = bg; }
      const r = UI.back && !UI.back.hidden ? UI.back.offsetWidth + 16 + "px" : ""; if (r !== capR) { capR = r; UI.cap.style.right = r; }
    }
  }

  /* ---- харагдац ---- */
  let VL = [], a0 = 0, f0 = 0;
  W.views = (list) => { VL = list; reg(); };
  // v.tp — жаазны дээд ирмэгээс дээш нөөцлөх зай, px (тоо эсвэл функц): ирмэг дээрх шатны гарчиг тайзаас гарч, домогт дарагдахгүй
  const topRes = (v, sf) => {
    const cv = V.renderer && V.renderer.domElement, H = cv && cv.clientHeight, px = typeof v.tp === "function" ? +v.tp() || 0 : +v.tp || 0;
    return px > 0 && H ? { t: Math.max(sf ? sf.t || 0 : 0, px / H), b: sf ? sf.b || 0 : 0 } : sf;
  };
  // HTML самбарын тэгш өнцөгт (тайзны CSS px) — харагдахгүй бол null; жагсаалт — нээлттэй байсан ч хураасан (толгойн) өндрөөр
  const boxOf = (e) => (e && !e.hidden && e.offsetParent !== null && e.style.visibility !== "hidden" ? [e.offsetLeft, e.offsetTop, e.offsetLeft + e.offsetWidth, e.offsetTop + e.offsetHeight] : null);
  const boxL = (e) => (e && !e.hidden && e.offsetParent !== null ? [e.offsetLeft, e.offsetTop, e.offsetLeft + e.offsetWidth, e.offsetTop + e.offsetHeight] : null); // нуусан (visibility) ч байрлалаар
  // Масштабыг үзэгдэл камерын зайнаас хамааруулж нуудаг (dd < 12 г.м.): ойртоход гарч, нөөцөлж холдоход алга болдог тул нөөцлөл зайнаас
  // хамаарвал камер «савлана». scRes — нэг тааруулалтын цувралд масштаб нэг удаа харагдсан бол цаашид нуугдсан ч байрлалаар нь нөөцөлнө.
  let scRes = false;
  const botB = () => [(scRes ? boxL : boxOf)(UI.scale), boxOf(UI.back), boxOf(UI.cap)];
  const legBox = () => {
    const r = boxOf(UI.leg); if (!r) return null;
    const hd = UI.leg.firstElementChild; if (hd && !UI.leg.classList.contains("min")) r[3] = r[1] + hd.offsetTop + hd.offsetHeight + 5;
    return r;
  };
  // Шошгоны дэлгэцийн хэмжээ (px) — lab-pro.js-ийн troika шошготой ойролцоо: мөр бүр ≤ 18 em, дэвсгэрийн зай 0.42 em
  const labSize = (txt, px) => { let w = 0, n = 0; for (const s of String(txt).split("\n")) { const cw = s.length * px * 0.6; n += Math.max(1, Math.ceil(cw / (px * 18))); w = Math.max(w, Math.min(cw, px * 18)); } return [w + px * 0.84, n * px * 1.2 + px * 0.5]; };
  // Тухайн харагдацын хайрцагт (c ± h) зангуутай, одоо харагдах ёстой шошгууд (шатны гарчиг — хайрцагт 2+ байвал дугаартай тэмдгээр)
  function labsIn(v) {
    const out = [], c = v.c, h = v.h, inB = (p) => Math.abs(p.x - c[0]) <= h[0] * 1.2 + 0.05 && Math.abs(p.y - c[1]) <= h[1] * 1.2 + 0.05 && Math.abs(p.z - c[2]) <= h[2] * 1.2 + 0.05;
    let nSt = 0; const cand = [];
    for (const l of W.labs) {
      if (!l.on || (l.cap) || (W.quiz && W.quiz.on)) continue;
      const S = l.k ? W.S.get(l.k) : null; if (S && (S.state === 2 || S.fading)) continue;
      const p = l.a.getWorldPosition(new T.Vector3()); if (!inB(p) || !(l.noClip || kept(p, W.eps * 50))) continue;
      if (l.st) nSt++; else if (l.vf && !l.vf()) continue;
      cand.push([l, p.add(new T.Vector3(l.off[0], l.off[1], l.off[2]))]);
    }
    for (const [l, p] of cand) { if (l.st && nSt < 2 && l.vf && !l.vf()) continue; const s = labSize(l.st && nSt > 1 ? l.st : l.txt, l.px); out.push({ l, p, w: s[0], h: s[1] }); }
    return out;
  }
  // fv байрлалтай камер (одоогийн камерын хуулбар: fov, aspect ижил)
  const camAt = (fv) => { const cam = V.camera.clone(); cam.position.fromArray(fv.pos); cam.up.set(0, 1, 0); cam.lookAt(new T.Vector3().fromArray(fv.target)); cam.updateMatrixWorld(true); return cam; };
  const hits = (x0, y0, x1, y1, obs) => obs.some((r) => r && x0 < r[2] - 2 && x1 > r[0] + 2 && y0 < r[3] - 2 && y1 > r[1] + 2);
  // харагдацын хайрцгийн (c ± h) дэлгэц дээрх тэгш өнцөгт самбартай давхцах эсэх
  function boxHits(cam, v, Wd, H, obs) {
    const q = new T.Vector3(); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      q.set(v.c[0] + sx * v.h[0], v.c[1] + sy * v.h[1], v.c[2] + sz * v.h[2]).project(cam);
      const x = ((q.x + 1) / 2) * Wd, y = ((1 - q.y) / 2) * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return hits(x0, y0, x1, y1, obs);
  }
  // камер cam-аас тайзнаас гарах / самбарт давхцах шошгын тоо (нэрээ хадгалах ёстой шошго олон байх тусам загвар жижгэрнэ)
  function lostLabs(cam, LS, Wd, H, obs) {
    if (!LS.length) return 0;
    const q = new T.Vector3(), cp = cam.position, fw = cam.getWorldDirection(new T.Vector3());
    let lost = 0;
    for (const L of LS) {
      const d = q.copy(L.p).sub(cp).length();
      if (d < L.l.near || d > L.l.far || (L.l.nrm && q.dot(L.l.nrm) > -d * 0.22) || q.dot(fw) <= 0) continue; // тэр байрлалаас харагдахгүй шошго — тооцохгүй
      q.copy(L.p).project(cam);
      const x = ((q.x + 1) / 2) * Wd, y = ((1 - q.y) / 2) * H, x0 = x - L.w / 2, x1 = x + L.w / 2, y0 = y - L.h / 2, y1 = y + L.h / 2;
      if (x0 < 2 || y0 < 2 || x1 > Wd - 2 || y1 > H - 2 || hits(x0, y0, x1, y1, obs)) lost += L.l.prio >= 8 ? 2 : 1; // гарчиг (prio ≥ 8) — давхар жинтэй
    }
    return lost;
  }
  // Жижиг тайзан дээр (утас) чөлөөт хэсэг: зүүн дээд жагсаалт (хураасан өндрөөр), доод мөр (масштаб, «← Буцах», хөдөлгөөний тайлбар),
  // шалгалтын самбар, мэдээллийн картыг бодитоор хэмжинэ. Хувилбарууд: жагсаалтын дээд зурвас / зүүн багана / нөөцгүй × доод мөр нөөцлөх
  // эсэх × загварыг бага зэрэг жижигрүүлэх. Харагдацын хайрцаг аль нэг самбартай давхцах хувилбарыг хасаад, загвар том, шошго нь тайзнаас
  // гарахгүй, самбарт дарагдахгүй хувилбарыг сонгоно. Том дэлгэцэд өмнөх шигээ (topRes).
  function fitFree(v, sf) {
    const cv = V.renderer && V.renderer.domElement, Wd = cv && cv.clientWidth, H = cv && cv.clientHeight, m = v.m || 0.9;
    if (!Wd || !H || !UI.scale || !smallStage(V)) return fitView(V, v.dir, v.c, v.h, m, topRes(v, sf));
    const tp = (typeof v.tp === "function" ? +v.tp() || 0 : +v.tp || 0) / H, t0 = Math.max(sf ? sf.t || 0 : 0, tp), b0 = sf ? sf.b || 0 : 0;
    let bt = H; const bot = botB(); for (const r of bot) if (r) bt = Math.min(bt, r[1]);
    if (bot[0]) bot[0][2] = Math.max(bot[0][2], bot[0][0] + 150); // масштабын шугамын урт томруулгаас хамаарч өөрчлөгдөнө
    const bb = Math.max(b0, (H - bt + 6) / H), lg = legBox();
    const r0 = sf ? sf.r || 0 : 0, obs = [lg, ...bot, sf && sf.t > 0 ? [0, 0, Wd, sf.t * H] : null, b0 > 0 ? [0, H * (1 - b0), Wd, H] : null, r0 > 0 ? [Wd * (1 - r0), 0, Wd, H] : null], LS = labsIn(v);
    const opts = [];
    for (const b of bb > b0 ? [bb, b0] : [b0]) { opts.push({ t: Math.max(t0, lg ? (lg[3] + 6) / H : 0), b, r: r0 }); if (lg) opts.push({ t: t0, b, l: (lg[2] + 6) / Wd, r: r0 }, { t: t0, b, r: r0 }); }
    let best = null, bs = Infinity;
    // зүүн багана (o.l) — загварыг баруун тийш шилжүүлдэг тул зөвхөн илт том болгох үед (≥ 10 %) сонгоно
    // + дээр/доор нэмэлт зай (хайрцгаас гадуур, дээд/доод ирмэгт байрлах шошгонд)
    const ext = []; for (const o of opts) ext.push(o, Object.assign({}, o, { t: o.t + 0.07 }), Object.assign({}, o, { b: o.b + 0.07 }));
    for (const o of ext) for (const k of [1, 0.9, 0.8]) {
      const fv = fitView(V, v.dir, v.c, v.h, m * k, o), cam = camAt(fv);
      if (boxHits(cam, v, Wd, H, obs)) continue;
      const s = fv.d * (1 + 0.2 * lostLabs(cam, LS, Wd, H, obs)) * (o.l ? 1.1 : 1);
      if (s < bs - 1e-9) { bs = s; best = fv; }
    }
    return best || fitView(V, v.dir, v.c, v.h, m, opts[0]);
  }
  W.fitFree = fitFree;
  const viewOf = (k, sf) => { const v = VL.find((x) => x.k === k) || VL[0]; return fitFree(v, sf); };
  function reg() { a0 = V.camera.aspect; f0 = V.camera.fov; try { V.views(VL.map((v) => ({ k: v.k, n: v.n, ...viewOf(v.k) }))); } catch {} }
  // самбарууд (шалгалт — дээр, утсан дээрх мэдээллийн карт — доор) бүрхсэн хэсгийн хувь
  W.safe = () => {
    const cv = V.renderer && V.renderer.domElement, H = cv && cv.clientHeight; if (!H || !UI) return null;
    let t = 0, b = 0, r = 0;
    if (UI.quiz && !UI.quiz.hidden) t = (UI.quiz.offsetTop + UI.quiz.offsetHeight + 6) / H;
    // карт: утасны босоо дэлгэцэд доод талд (b); хэвтээ утсанд баруун дээд буланд (r — тайзны баруун хэсэг)
    if (UI.card && !UI.card.hidden && smallStage(V)) { if (UI.card.offsetTop > H * 0.3) b = (H - UI.card.offsetTop + 6) / H; else r = Math.min(0.6, (cv.clientWidth - UI.card.offsetLeft + 6) / (cv.clientWidth || 1)); }
    return t > 0.02 || b > 0.02 || r > 0.02 ? { t, b, r } : null;
  };
  // lastF — сүүлд тааруулсан харагдац (k эсвэл хайрцаг v, самбар sf, байрлал fv, самбаруудын хэмжээний гарын үсэг sig). Жижиг тайзан
  // дээр тайзны хэмжээ (эргүүлэх, самбар нээгдэж байрлал тогтох), жагсаалт, доод мөр (Буцах, тайлбар) өөрчлөгдөхөд камер тэр байрлалаасаа
  // хөдлөөгүй (хэрэглэгч эргүүлээгүй) бол дахин тааруулна (refit) — загвар самбарын доор орж, тайзнаас гарахгүй
  // st — камераас үл хамаарах хэсэг (тайзны хэмжээ, жагсаалт, «Буцах», хайрцагт харагдацад карт/шалгалт); sig = st + доод мөрийн дээд
  // ирмэг (масштаб, тайлбар — камерын зайнаас хамаарч гарч/алга болно)
  let lastF = null, fitT = 0, nkFit = 2;
  // Шатны босгын коэффициент (W.nearK): үзэгдлийн тогтмол зайн босгыг том дэлгэцэд (1280 × 720, тайз ≈ 1.44) тааруулсан. Жижиг тайзанд
  // сүүлд тааруулсан харагдац (шат, тойм, «Ойртож харах») том дэлгэцийнхээс хэд дахин холоос харагдсанаар (fv.d / том дэлгэцийн d)
  // босгыг томсгоно — тааруулсан байрлалд горим (шат ↔ тойм, масштаб) том дэлгэцийнхтэй яг ижил: самбар, масштаб нөөцөлж холдсон ч
  // босго хамт томордог тул босгыг давж «савлахгүй». Хэрэглэгч гараар ойртуулах/холдуулахад сүүлийн харагдацын коэффициент хэвээр.
  const refD = (v) => fitView({ THREE: T, camera: { fov: (V.camera && V.camera.fov) || 35, aspect: 1.44 } }, v.dir, v.c, v.h, v.m || 0.9, null).d;
  const stSig = (v) => { const cv = V.renderer && V.renderer.domElement; if (!cv) return ""; const lg = legBox(), bk = boxOf(UI.back); return cv.clientWidth + "x" + cv.clientHeight + "|" + (lg ? lg.join(",") : "") + "|" + (bk ? bk[1] : "-") + (v ? "|" + W.cardSig() : ""); };
  const fitSig = (v) => { const cv = V.renderer && V.renderer.domElement; if (!cv) return ""; let bt = cv.clientHeight; for (const r of botB()) if (r) bt = Math.min(bt, r[1]); return stSig(v) + "|" + bt; };
  W.cardSig = () => (UI.card && !UI.card.hidden ? UI.card.offsetTop + ":" + UI.card.offsetHeight : "-") + (UI.quiz && !UI.quiz.hidden ? "q" + UI.quiz.offsetHeight : "");
  const flyTo = (fv, sec, re) => {
    lastF = re && fv ? Object.assign(re, { fv, sig: fitSig(re.v), st: stSig(re.v), c: re.v ? re.v.c : (VL.find((x) => x.k === re.k) || VL[0] || {}).c || null }) : null;
    if (lastF && smallStage(V)) { const v = re.v || VL.find((x) => x.k === re.k) || VL[0]; try { const r = v ? fv.d / refD(v) : 2; if (r > 0 && isFinite(r)) nkFit = Math.min(4, Math.max(1, r)); } catch {} }
    try { const r = V.fly(fv, sec); if (r && r.catch) r.catch(() => {}); } catch {} };
  // шинэ харагдац — шинэ цуврал: масштабыг одоо харагдаж байвал л нөөцөлнө (scRes = false)
  W.fly = (k, sec = 1.2) => { if (!VL.length) return; scRes = false; if (typeof k === "string") { const sf = W.safe(); flyTo(viewOf(k, sf), sec, { k, sf }); } else flyTo(k, sec, null); };
  W.flyBox = (c, h, dir, sec = 1.2, m = 0.8) => { scRes = false; const v = { dir: dir || [0.5, 0.4, 1], c, h, m }, sf = W.safe(); flyTo(fitFree(v, sf), sec, { v, sf }); };
  const _rp = new T.Vector3(), _rt = new T.Vector3();
  // Нисэлт дууссаны дараа (камер хөдлөөгүй) нэг удаа «тогтворжуулна»: очсон газрын шошго (тухайн шатны шошго нисэлтийн өмнө
  // харагдаагүй байж болно) тайзнаас гарч, самбарт дарагдвал дахин тааруулна. Мөн самбаруудын хэмжээ өөрчлөгдвөл (sig) дахин тааруулна.
  function refit() {
    if (!lastF || !V.cc || !smallStage(V)) return;
    scRes = !!lastF.sc;
    const sig = fitSig(lastF.v), moved = sig !== lastF.sig;
    if (!moved && lastF.settled) return;
    const f = lastF.fv, tol = 2e-3 * (f.d || 1) + 1e-6;
    if (V.cc.getPosition(_rp).distanceTo(_rt.fromArray(f.pos)) > tol || V.cc.getTarget(_rp).distanceTo(_rt.fromArray(f.target)) > tol) { lastF.at = 0; return; } // хэрэглэгч хөдөлгөсөн эсвэл нисэж байна
    const qz = !!(W.quiz && W.quiz.on);
    if (!moved && ((lastF.at = (lastF.at || 0) + 1) < 3 || qz)) { if (qz) lastF.settled = true; return; }
    // Шалгалтын үед камерыг хөдөлгөхгүй. Камераас үл хамаарах хэсэг (st) өөрчлөгдөөгүй бол нэг харагдацад ≤ 2 дахин тааруулна —
    // зайнаас хамаарах самбар (тайлбар г.м.) эргэх холбоо үүсгэсэн ч камер мөнхөд савлахгүй, SGPro амарна
    const st = stSig(lastF.v), n = st === lastF.st ? (lastF.n || 0) + 1 : 1;
    if (qz || n > 2) { lastF.sig = sig; lastF.st = st; lastF.settled = true; return; }
    // энэ байрлалд масштаб харагдаж байвал цаашид (нуугдсан ч) нөөцөлнө — нөөцлөөд холдоход алга болж, буцаж ойртохгүй
    scRes = lastF.sc = scRes || !!boxOf(UI.scale);
    // бүтэц рүү ойртсон (хайрцаг) бол одоогийн карт/шалгалтын самбарыг тооцно — карт ойртсоны дараа нээгдсэн ч бүтэц картын доор орохгүй
    const sf = lastF.v ? W.safe() : lastF.sf, fv = lastF.k != null ? viewOf(lastF.k, sf) : fitFree(lastF.v, sf);
    const re = { k: lastF.k, v: lastF.v, sf, settled: true, n, sc: scRes };
    if (!moved && Math.abs(fv.d / (f.d || 1) - 1) < 0.03 && _rt.fromArray(fv.target).distanceTo(_rp.fromArray(f.target)) < 0.03 * (f.d || 1)) { lastF.settled = true; return; }
    flyTo(fv, 0.4, re);
  }
  W.viewList = () => VL;
  // параметрийн мөрийг харуулах/нуух (нэг туршилтын өөр загварт хамаарахгүй параметр); only — сонголттой параметрт харагдах утгууд
  W.paramVis = (k, on = true, only = null) => { try { if (X && X.paramVis) X.paramVis(k, on, only); } catch {} };

  /* ---- дэлгэцийн давхарга ---- */
  addCSS();
  const host = (V.renderer && V.renderer.domElement && V.renderer.domElement.parentElement) || null;
  const UI = {};
  if (host) {
    UI.scale = el("div", "hst-ov hst-scale"); UI.scale.setAttribute("aria-hidden", "true"); UI.bar = el("i"); UI.sTxt = el("span", "", ""); UI.sSub = el("small", "", ""); UI.scale.append(UI.bar, UI.sTxt, UI.sSub);
    UI.card = el("div", "hst-ov hst-card"); UI.card.hidden = true; UI.card.setAttribute("role", "dialog"); UI.card.setAttribute("aria-label", "Бүтцийн мэдээлэл");
    UI.quiz = el("div", "hst-ov hst-quiz"); UI.quiz.hidden = true; UI.quiz.setAttribute("role", "region"); UI.quiz.setAttribute("aria-label", "Шалгалт");
    UI.leg = el("div", "hst-ov hst-leg"); UI.leg.hidden = true; UI.leg.setAttribute("role", "group"); UI.leg.setAttribute("aria-label", "Давхаргууд");
    UI.back = el("div", "hst-ov hst-back"); UI.back.hidden = true;
    UI.busy = el("div", "hst-ov hst-busy", "Загвар бэлтгэж байна…"); UI.busy.hidden = true; UI.busy.setAttribute("role", "status");
    UI.cap = el("div", "hst-ov hst-cap"); UI.cap.hidden = true; UI.cap.setAttribute("aria-label", "Хөдөлгөөний тайлбар");
    host.append(UI.scale, UI.leg, UI.cap, UI.card, UI.quiz, UI.back, UI.busy);
  }
  W.UI = UI;
  // Жижиг тайзан дээр 3D шошго HTML самбарын (жагсаалт, масштаб, «Буцах», тайлбар, карт, шалгалт) доор орохгүй, тайзны ирмэгээр
  // тайрагдахгүй: давхцсан эсвэл ирмэгээс гарсан шошго нуугдана (lab-pro.js V.labelAvoid). Том дэлгэцэд өөрчлөлтгүй.
  if (V.labelAvoid && host) V.labelAvoid(() => {
    if (!smallStage(V)) return null;
    const cv = V.renderer.domElement, Wd = cv.clientWidth, H = cv.clientHeight, E = 1e5;
    const out = [[-E, -E, E, 0], [-E, H, E, E], [-E, -E, 0, E], [Wd, -E, E, E]];
    for (const e of [UI.scale, UI.back, UI.cap, UI.card, UI.quiz]) { const r = boxOf(e); if (r) out.push(r); }
    const lg = boxOf(UI.leg); if (lg) out.push(lg);
    return out;
  });
  // масштабын шугам: камераас зорилт хүртэлх зайд 1 px = хэдэн мкм
  let sKey = "";
  function updScale() {
    if (!UI.scale) return;
    const H = (V.renderer && V.renderer.domElement.clientHeight) || 600, d = V.cc ? V.cc.distance : 5, tanF = Math.tan((V.camera.fov * Math.PI) / 360);
    const z = zoneAt(), um = z ? z.um : W.um, upx = ((2 * d * tanF) / H) * um;
    const want = upx * 110, p10 = Math.pow(10, Math.floor(Math.log10(want))), m = want / p10, nice = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p10, px = nice / upx;
    const key = nice + "|" + Math.round(px) + "|" + (z ? z.n : "");
    if (key === sKey) return; sKey = key;
    UI.bar.style.width = Math.round(px) + "px"; UI.sTxt.textContent = fmtLen(nice); UI.sSub.textContent = z && z.n ? z.n : "";
  }
  const _tg = new T.Vector3(), _zt = new T.Vector3();
  // кадр бүрт дуудагддаг тул санах ой нөөцлөхгүй. Жижиг тайзанд тааруулсан харагдацын (шат, «Ойртож харах», өөр лабаас шилжих) зорилт
  // (target) самбар (карт, жагсаалт, доод мөр) нөөцлөхөд хайрцгийн төвөөс шилждэг (fitView sf) тул камер тэр зорилтоосоо салаагүй бол
  // (эргүүлсэн ч) бүсийг хайрцгийн төвөөр (lastF.c) олно — том дэлгэцийнхтэй ижил бүс; нөөцлөл солигдоход бүс солигдож савлахгүй.
  function zoneAt() { if (!W.zones) return null; if (V.cc) { V.cc.getTarget(_tg); const F = lastF; if (F && F.c && smallStage(V) && _tg.distanceTo(_zt.fromArray(F.fv.target)) < 2e-3 * (F.fv.d || 1) + 1e-6) _tg.fromArray(F.c); } let best = null, bd = Infinity; for (const z of W.zones) { const dx = _tg.x - z.c[0], dy = _tg.y - z.c[1], dz = _tg.z - z.c[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < z.r && d < bd) { bd = d; best = z; } } return best; }
  W.zoneAt = zoneAt;
  // Үзэгдлийн шатны бүсийн зайн босгын (шатны горим: шошго, масштаб, нарийн бүтэц ↔ тойм: дугаартай тэмдэг) нэг дүрэм — босго × W.nearK().
  // Жижиг тайзанд (утас) fitFree жагсаалт, доод мөр, картыг нөөцөлж загварыг холоос харуулдаг: тогтмол босго шатны харагдац,
  // «Ойртож харах»-ыг тойм болгож, босгыг давах бүрт refit дахин нисдэг байсан. Коэффициентийг (nkFit) flyTo тооцно; том дэлгэцэд 1.
  W.nearK = () => (smallStage(V) ? nkFit : 1);

  /* ---- мэдээллийн карт ---- */
  W.card = (key) => {
    if (!UI.card) return;
    const I = W.info[key]; if (!I) { UI.card.hidden = true; return; }
    const c = UI.card; c.replaceChildren();
    const x = btn("×", "x", "x"); x.setAttribute("aria-label", "Хаах"); x.title = "Хаах";
    const h = el("h4", "", I[0]), la = el("div", "la", I[1]), p = el("p", "", I[2]); c.append(x, h, la, p);
    if (I[3]) { const d = el("div"); for (const s of [].concat(I[3])) d.append(el("span", "dim", s)); c.append(d); }
    const row = el("div", "row"); const f = btn("Ойртож харах", "", "focus"); row.append(f);
    const J = W.jumps && W.jumps[key]; if (J && findEx(J[0])) { const j = btn(J[1] || "Эсийн түвшинд харах", "pri", "jump"); row.append(j); }
    c.append(row); c.hidden = false; c.dataset.key = key; c.scrollTop = 0; cardMore();
  };
  // картын доор гүйлгэх үргэлжлэл байгаа эсэх (утсан дээрх .more тэмдэг)
  const cardMore = () => { const c = UI.card; if (c && !c.hidden) c.classList.toggle("more", c.scrollTop + c.clientHeight < c.scrollHeight - 4); };
  if (UI.card) UI.card.addEventListener("scroll", cardMore, { passive: true });
  if (UI.card) UI.card.addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]"); if (!b) return; const k = UI.card.dataset.key;
    if (b.dataset.k === "x") W.select(null); else if (b.dataset.k === "focus") W.focus(k); else if (b.dataset.k === "jump") { const J = W.jumps[k]; if (J) openScene(J[0], J[2] || null); }
  });

  /* ---- сонголт ---- */
  const infoA = new T.Object3D(); W.root.add(infoA);
  const infoL = V.label(" ", infoA, { px: 13, prio: 9, off: [0, 0, 0], bg: "#7a3e06", bgOpacity: 0.94, line: "#ffd166" }); infoL.show(false);
  // тодруулга: бүтэц ба түүнтэй холбоотой (S.link) хэсгүүд
  W.hl = (key, v) => { const S = key && W.S.get(key); if (!S) return; S.set.u.hSel.value = v; for (const k of S.link || []) { const S2 = W.S.get(k); if (S2) S2.set.u.hSel.value = v; } };
  W.select = (key, at) => {
    if (W.sel) W.hl(W.sel, 0);
    W.sel = key && W.S.get(key) ? key : null;
    if (!W.sel) { infoL.show(false); W.selTag = false; if (UI.card) UI.card.hidden = true; return; }
    W.hl(W.sel, 1);
    const I = W.info[W.sel];
    W.selTag = !!at && !(W.quiz && W.quiz.on);
    if (at) { infoA.position.copy(at); infoL.set(I ? I[0] : W.sel); infoL.show(W.selTag); } else infoL.show(false);
    if (!(W.quiz && W.quiz.on)) W.card(W.sel);
  };
  // бүтцийн харагдах хэсгийн хүрээ (тайралтаар хязгаарлана) → ойртох
  // fresh — геометрийн хүрээг дахин бодох (оройг нь өөрчилсөн бол); S.dyn = true бүтцэд үргэлж. InstancedMesh-ийн хувиуд хөдөлж
  // болох тул хүрээг нь хэзээ ч хадгалахгүй. S.focus — зохиогчийн тогтмол хүрээ {c, h} эсвэл түүнийг буцаах функц.
  W.boxOf = (key, fresh) => {
    const S = W.S.get(key); if (!S) return null;
    if (S.focus) return typeof S.focus === "function" ? S.focus() : S.focus;
    const b = new T.Box3(); S.mesh.updateWorldMatrix(true, false);
    if (S.mesh.isInstancedMesh) { S.mesh.computeBoundingBox(); b.copy(S.mesh.boundingBox).applyMatrix4(S.mesh.matrixWorld); } else { const g = S.mesh.geometry; if (fresh || S.dyn || !g.boundingBox) g.computeBoundingBox(); b.copy(g.boundingBox).applyMatrix4(S.mesh.matrixWorld); }
    if (W.clipBox) { const k = b.clone().intersect(W.clipBox); if (!k.isEmpty()) b.copy(k); } // бүхэлдээ тайрагдсан бол бүтэн хүрээ
    const c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3());
    return { c: [c.x, c.y, c.z], h: [Math.max(s.x / 2, 0.01), Math.max(s.y / 2, 0.01), Math.max(s.z / 2, 0.01)] };
  };
  W.focus = (key) => { const B = W.boxOf(key); if (!B) return; const S = W.S.get(key); W.flyBox(B.c, B.h, S.dir || W.focusDir || [0.45, 0.35, 1], 1.2, 0.75); };
  const rc = new T.Raycaster(), ndc = new T.Vector2();
  function hitPoint(obj, e) {
    if (!e || !V.renderer) return null; const r = V.renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / (r.width || 1)) * 2 - 1, -((e.clientY - r.top) / (r.height || 1)) * 2 + 1); rc.setFromCamera(ndc, V.camera);
    const hs = []; obj.raycast(rc, hs); hs.sort((a, b) => a.distance - b.distance); return hs[0] ? hs[0].point.clone() : null;
  }
  if (V.pick) V.pick((obj, e) => {
    const key = obj ? obj.userData.pick : null;
    if (W.quiz && W.quiz.on) { if (key) W.quiz.answer(key); return; }
    if (!key) { W.select(null); return; }
    W.select(key, hitPoint(obj, e) || W.anchorOf(key)); W.step("pick", key); W.onSelect && W.onSelect(key);
  });
  W.anchorOf = (key) => { const B = W.boxOf(key); return B ? new T.Vector3(...B.c) : new T.Vector3(); };

  /* ---- давхаргын жагсаалт (харагдах → тунгалаг → нуух) ---- */
  W.legend = (items, title = "Давхарга") => {
    if (!UI.leg) return;
    W.legItems = items; UI.leg.replaceChildren();
    const open = !!W.legOpen;
    const hd = el("div", "hd"); const ht = el("span", "", title); const tg = btn(open ? "▴" : "▾", "", "min"); tg.style.minHeight = "26px"; tg.style.minWidth = "28px"; tg.setAttribute("aria-label", "Жагсаалтыг нээх/хаах"); tg.setAttribute("aria-expanded", String(open));
    hd.append(ht, tg); UI.leg.append(hd);
    for (const it of items) {
      const b = el("button", "it"); b.type = "button"; b.dataset.key = it.k; const s = el("s"); s.style.background = it.c; const t = el("span", "", it.n); const em = el("em", "", "");
      b.append(s, t, em); UI.leg.append(b);
    }
    UI.leg.classList.toggle("min", !open); UI.leg.hidden = false; W.syncLegend();
  };
  W.syncLegend = () => {
    if (!UI.leg) return;
    for (const b of UI.leg.querySelectorAll(".it")) { const it = (W.legItems || []).find((q) => q.k === b.dataset.key), S = W.S.get(it && it.ks ? it.ks.find((k) => W.S.get(k)) || "" : b.dataset.key), st = S ? S.state : 2;
      b.hidden = !S; b.dataset.st = String(st); const t = ["харагдана", "тунгалаг", "нуусан"][st]; b.querySelector("em").textContent = t; b.setAttribute("aria-label", b.querySelector("span").textContent + ": " + t); b.title = "Төлөв солих: " + t; }
  };
  if (UI.leg) UI.leg.addEventListener("click", (e) => {
    const m = e.target.closest("[data-k=min]"); if (m) { const on = UI.leg.classList.toggle("min"); W.legOpen = !on; m.textContent = on ? "▾" : "▴"; m.setAttribute("aria-expanded", String(!on)); return; }
    const b = e.target.closest(".it"); if (!b) return; const it = (W.legItems || []).find((q) => q.k === b.dataset.key); if (!it) return;
    const keys = (it.ks || [it.k]).filter((k) => W.S.get(k)); if (!keys.length) return;
    const nx = (W.S.get(keys[0]).state + 1) % 3;
    for (const k of keys) { const S = W.S.get(k); if (S.fading) continue; W.state(k, S.ghostable ? nx : nx === 1 ? 2 : nx); }
    W.syncLegend(); W.onLayer && W.onLayer(keys, nx); X.sync && X.sync();
  });

  /* ---- буцах товч (өөр лабораториос «Эсийн түвшинд» шилжиж ирсэн үед) ---- */
  W.backTo = (back) => {
    if (!UI.back || !back || !back.id) return;
    UI.back.replaceChildren(); const b = btn("← Буцах", "pri", "back"); b.title = "Өмнөх загвар руу буцах"; UI.back.append(b); UI.back.hidden = false;
    b.addEventListener("click", () => { try { goLab(back.id, back.e || 0, back.snap || undefined); } catch {} });
  };

  /* ---- кадр ---- */
  W.tick = (dt) => {
    W.t += dt; stepAnim(dt);
    if (W.dirty.size && W.t - W.lastCut > 0.09) { W.lastCut = W.t; W.recut(); }
    if (W.sel) W.hl(W.sel, RM ? 0.85 : 0.72 + 0.28 * Math.sin(W.t * 4.2));
    if (V.cc) { const d = V.cc.distance, nr = clamp(d * 0.015, 2e-4, 0.05); if (Math.abs(V.camera.near - nr) > nr * 0.15) { V.camera.near = nr; V.camera.far = Math.max(60, d * 40); V.camera.updateProjectionMatrix(); } }
    if (Math.abs(V.camera.aspect - a0) > 0.01 || V.camera.fov !== f0) reg();
    if ((fitT += dt) > 0.25) { fitT = 0; refit(); }
    updLabs(); updScale();
    if (W.quiz) W.quiz.tick(dt);
  };
  // бүх бүтэц, шошгыг устгана (үзэгдлийг шинээр барихад)
  W.clear = () => {
    W.select(null); W.anim.length = 0; if (W.quiz && W.quiz.on) W.quiz.load(null);
    const geos = new Set(), ms = new Set();
    for (const S of W.list) {
      S.mesh.removeFromParent(); geos.add(S.mesh.geometry); if (S.mesh.userData.proxy) geos.add(S.mesh.userData.proxy);
      for (const e of S.extra) geos.add(e.geometry);
      if (S.cap) { S.cap.removeFromParent(); geos.add(S.cap.geometry); }
      for (const s of S.src) geos.add(s.g);
      for (const m of [S.set.f, S.set.c, S.set.g, S.set.t]) if (m) ms.add(m);
    }
    for (const g of geos) if (g && g.dispose) g.dispose();
    for (const m of ms) m.dispose();
    W.S.clear(); W.list.length = 0;
    for (const l of W.labs) { try { l.h.remove(); } catch {} l.a.removeFromParent(); }
    W.labs.length = 0; W.planes.forEach((P, i) => P && W.dirty.add(i));
  };
  W.dispose = () => {
    try { W.clear(); } catch (err) { console.error(err); }
    if (host) host.classList.remove("hst-qon");
    for (const k of Object.keys(UI)) if (UI[k] && UI[k].remove) UI[k].remove();
    W.dead = true; if (wg) wg.dispose();
    if (L.histKit && L.histKit.active === W) L.histKit.active = null;
    try { V.dispose(); } catch {}
  };
  W.quiz = quizEngine(W);
  if (L.histKit) L.histKit.active = W;
  return W;
}

/* ======================= шалгалт: «…-г ол» (загвар дээр дарах) ба «Энэ юу вэ?» (нэр сонгох) ======================= */
function quizEngine(W) {
  const UI = W.UI, X = W.X, N = 10;
  const Q = { on: false, list: [], i: 0, sc: 0, st: 0, best: 0, mk: [], ph: "", wait: 0, seed: 1, pool: [] };
  const name = (k) => (W.info[k] ? W.info[k][0] : k);
  // самбар харагдах үед давхаргын жагсаалтыг нууна (утсан дээр давхцдаг; давхаргыг шалгалт өөрөө удирдана)
  const show = (on) => { if (!UI.quiz) return; UI.quiz.hidden = !on; const h = UI.quiz.parentElement; if (h) h.classList.toggle("hst-qon", !!on); };
  const stat = (i) => `${i}/${Q.list.length} · Зөв ${Q.sc} · Цуврал ${Q.st} · Алдаа ${Q.mk.length}`;
  function build() {
    const R = rng(Q.seed), pool = Q.pool.filter((k) => W.S.get(k) && W.info[k]);
    const keys = shuffle(pool.slice(), R).slice(0, Math.min(N, pool.length));
    Q.list = keys.map((k, i) => {
      const S = W.S.get(k), canFind = !(S.noFind);
      const type = !canFind ? "name" : i % 2 ? "name" : "find";
      let opts = null;
      if (type === "name") {
        const same = pool.filter((x) => x !== k && W.S.get(x).grp === S.grp), other = pool.filter((x) => x !== k && W.S.get(x).grp !== S.grp);
        // нэг бүлгээс 2, үлдсэнийг бусад бүлгээс; бусад бүлэг хоосон бол нэг бүлгийн үлдэгдлээс нөхнө (давхардалгүй, 4 сонголт)
        const s = shuffle(same, R), o = shuffle(other, R), d = s.slice(0, 2); for (const x of o.concat(s.slice(2))) { if (d.length >= 3) break; d.push(x); }
        opts = shuffle([k, ...d.slice(0, 3)], R);
      }
      return { k, type, opts };
    });
  }
  function render() {
    if (!UI.quiz) return;
    const q = Q.list[Q.i], box = UI.quiz; box.replaceChildren();
    const hd = el("div", "hst-qh"); const t = el("b", "", "Шалгах"); const s = el("span", "", stat(Math.min(Q.i + 1, Q.list.length)));
    const x = btn("Дуусгах", "", "stop"), sk = btn("Алгасах", "", "skip"); x.style.minHeight = sk.style.minHeight = "30px";
    hd.append(t, s); if (q) hd.append(sk); hd.append(x); box.append(hd);
    if (!q) return;
    const qq = el("div", "hst-qq"); qq.setAttribute("aria-live", "polite");
    qq.textContent = q.type === "find" ? `«${name(q.k)}»-г загвар дээрээс олж дарна уу` : "Тодруулсан бүтэц юу вэ?";
    box.append(qq);
    if (q.type === "name") { const g = el("div", "hst-qo"); for (const k of q.opts) { const b = btn(name(k), "", "opt"); b.dataset.v = k; g.append(b); } box.append(g); }
    else box.append(el("div", "hst-qhint", "Эсвэл хажуугийн «Бүтэц сонгох» жагсаалтаас сонгож болно."));
    const f = el("div", "hst-qf"); f.setAttribute("role", "status"); box.append(f);
  }
  function stage() {
    const q = Q.list[Q.i]; if (!q) return finish();
    Q.ph = "ask"; W.select(null);
    const hadFocus = !!(UI.quiz && document.activeElement && UI.quiz.contains(document.activeElement));
    render(); // самбарын өндрийг мэдэж байж камерыг чөлөөт хэсэгт тааруулна
    try { W.prepQuiz && W.prepQuiz(q.k, q.type); } catch (err) { console.error(err); }
    if (q.type === "name") { W.hl(q.k, 1); W.sel = q.k; W.focus(q.k); }
    const first = UI.quiz && UI.quiz.querySelector(".hst-qo .hst-b, [data-k=skip]"); if (first && hadFocus) first.focus({ preventScroll: true });
  }
  function feedback(ok, chosen) {
    const q = Q.list[Q.i]; Q.ph = "fb"; Q.wait = ok ? 1.1 : 2.4;
    if (ok) { Q.sc++; Q.st++; Q.best = Math.max(Q.best, Q.st); } else { Q.st = 0; Q.mk.push({ k: q.k, c: chosen || "" }); }
    if (!UI.quiz) return;
    const f = UI.quiz.querySelector(".hst-qf"); if (f) { f.className = "hst-qf " + (ok ? "ok" : "bad"); f.textContent = ok ? "Зөв! " + name(q.k) + " — " + (W.info[q.k] ? W.info[q.k][1] : "") : "Буруу. Зөв хариулт: " + name(q.k) + (chosen && W.info[chosen] ? " (та: " + name(chosen) + ")" : ""); }
    for (const b of UI.quiz.querySelectorAll(".hst-qo .hst-b")) { b.disabled = true; if (b.dataset.v === q.k) b.classList.add("ok"); else if (b.dataset.v === chosen) b.classList.add("bad"); }
    const s = UI.quiz.querySelector(".hst-qh span"); if (s) s.textContent = stat(Q.i + 1);
    if (!ok || q.type === "find") { W.select(null); if (W.S.get(q.k)) { W.hl(q.k, 1); W.sel = q.k; } }
    // «Алгасах»-ын байранд «Дараагийн асуулт» (самбар өндөр болохгүй)
    const sk = UI.quiz.querySelector("[data-k=skip]"), nx = btn(Q.i + 1 < Q.list.length ? "Дараагийн асуулт →" : "Дүн харах", "pri", "next"); nx.style.minHeight = "30px";
    if (sk) sk.replaceWith(nx); else UI.quiz.querySelector(".hst-qh").append(nx);
    nx.focus({ preventScroll: true });
  }
  function finish() {
    const n = Q.list.length, pct = n ? Math.round((Q.sc / n) * 100) : 0; Q.on = false; Q.ph = "";
    show(false); W.select(null);
    const mk = Q.mk.length ? "<br>Алдсан: " + Q.mk.map((m) => "<b>" + esc(name(m.k)) + "</b>").join(", ") : "";
    X.result(`<b>Шалгалт дууслаа:</b> ${Q.sc}/${n} зөв (<b>${pct} %</b>), хамгийн урт цуврал <b>${Q.best}</b>, алдаа <b>${Q.mk.length}</b>.${mk}` + (pct >= 80 ? ` <span class="ok">Маш сайн!</span>` : pct >= 60 ? " Алдсан бүтцээ дахин үзээд давтан шалгаарай." : " Бүтэц бүр дээр дарж тайлбарыг уншаад дахин оролдоорой."));
    if (pct >= 70) { try { X.done && X.done(); } catch {} }
    W.step("quiz", pct); W.onQuiz && W.onQuiz(false); X.act && X.act("quiz", { n: "Шалгах", on: false }); X.sync && X.sync();
  }
  Q.start = (pool, seed) => {
    Q.pool = pool; Q.seed = seed || ((Date.now() % 100000) + 1); Q.i = 0; Q.sc = 0; Q.st = 0; Q.best = 0; Q.mk = []; Q.on = true;
    build(); if (!Q.list.length) { Q.on = false; return; }
    X.result(null); show(true); W.card && UI.card && (UI.card.hidden = true);
    W.onQuiz && W.onQuiz(true); X.act && X.act("quiz", { n: "Шалгалтыг дуусгах", on: true }); stage();
  };
  Q.stop = () => { if (!Q.on) return; finish(); };
  Q.answer = (key) => {
    if (!Q.on || Q.ph !== "ask") return; const q = Q.list[Q.i]; if (!q || q.type !== "find") return;
    feedback(key === q.k || (W.alias && W.alias[q.k] && W.alias[q.k].includes(key)), key);
  };
  Q.next = () => { if (!Q.on) return; Q.i++; stage(); X.sync && X.sync(); };
  Q.tick = (dt) => { if (Q.on && Q.ph === "fb") { Q.wait -= dt; if (Q.wait <= 0 && !(UI.quiz && UI.quiz.contains(document.activeElement) && document.activeElement.dataset.k === "next" && Q.wait > -6)) Q.next(); } };
  Q.snap = () => (Q.on ? { s: Q.seed, i: Q.i, c: Q.sc, t: Q.st, b: Q.best, m: Q.mk.map((m) => m.k) } : null);
  Q.load = (s, pool) => {
    if (!s) { if (Q.on) { Q.on = false; show(false); W.onQuiz && W.onQuiz(false); X.act && X.act("quiz", { n: "Шалгах", on: false }); } return; }
    if (!Q.on || Q.seed !== s.s) { Q.pool = pool; Q.seed = Math.floor(fin(s.s, 1)); build(); Q.on = true; show(true); W.onQuiz && W.onQuiz(true); X.act && X.act("quiz", { n: "Шалгалтыг дуусгах", on: true }); }
    Q.i = clamp(Math.floor(fin(s.i, 0)), 0, Q.list.length); Q.sc = clamp(Math.floor(fin(s.c, 0)), 0, 99); Q.st = clamp(Math.floor(fin(s.t, 0)), 0, 99); Q.best = clamp(Math.floor(fin(s.b, 0)), 0, 99);
    Q.mk = (Array.isArray(s.m) ? s.m : []).filter((k) => typeof k === "string" && W.S.get(k)).slice(0, 20).map((k) => ({ k, c: "" }));
    stage();
  };
  if (UI.quiz) UI.quiz.addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]"); if (!b) return; const k = b.dataset.k;
    if (k === "stop") Q.stop(); else if (k === "skip") { if (Q.ph === "ask") feedback(false, ""); } else if (k === "next") Q.next();
    else if (k === "opt" && Q.ph === "ask") { const q = Q.list[Q.i]; feedback(b.dataset.v === q.k, b.dataset.v); }
  });
  return Q;
}

/* ======================= өөр лаборатори / үзэгдэл рүү шилжих ======================= */
function findEx(scene) {
  // одоогийн лабораторид (жишээ нь «Эсийн түвшин») тэр үзэгдэл байвал түүн дотроо шилжинэ
  const c = L.current, cl = c && (L.labs || []).find((l) => l.id === c.id), ci = cl ? (cl.ex || []).findIndex((e) => e.sim === "hist" && e.mode === scene) : -1;
  if (ci >= 0) return { id: cl.id, e: ci };
  for (const lab of L.labs || []) { const i = (lab.ex || []).findIndex((e) => e.sim === "hist" && e.mode === scene); if (i >= 0) return { id: lab.id, e: i }; }
  return null;
}
// scene — "skin" | "cell" | …, key — нээгдмэгц тодруулах бүтэц (заавал биш). Каталогт байхгүй бол false.
// Үзэгдлийн файл ачаалагдаагүй бол lab.js-ийн ердийн ачаалагч (SF/SD/SM) нээх үед нь ачаална. «← Буцах» нь одоогийн туршилтын
// бүтэн төлөв (SGLab._snap: сонголт, давхарга, камер) руу буцна; o.snap — өөр төлөв өгөх (null — төлөвгүй).
function backPoint(o) {
  const cur = L.current || null; if (!cur) return null;
  let snap = null; try { snap = o && o.snap !== undefined ? o.snap : L._snap ? L._snap() : null; } catch { snap = null; }
  return { id: cur.id, e: cur.e, snap };
}
// L.go — одоогийн горимыг (/lab хуудас, хамтын ажиллагаа) хадгалж шилжинэ; хуучин lab.js-д L.open
const goLab = (id, e, snap) => (L.go ? L.go(id, e, snap) : L.open(snap ? { id, e, snap } : { id, e }));
function openScene(scene, key, o) {
  const f = findEx(scene); if (!f) return false;
  L.histFocus = { scene, key: key || null, back: backPoint(o) };
  // /lab хуудсанд өөр туршилт руу хаягаар (#id/e): хөтчийн түүхэнд шинэ мөр — хөтчийн/Android «буцах» lab.js-ийн nav-аар (histKeep →
  // snapshot) энэ үзэгдлийн төлөв рүү буцна. Ижил туршилт (загвар солих) эсвэл бусад горимд — goLab (туршилтыг шинээр нээнэ)
  const cur = L.current, h = f.id + "/" + f.e;
  if (cur && (cur.id !== f.id || cur.e !== f.e) && document.documentElement.hasAttribute("data-lab-page") && location.hash.slice(1) !== h) { location.hash = h; return true; }
  try { goLab(f.id, f.e); } catch { return false; }
  return true;
}
// factory-д: өөр газраас шилжиж ирсэн бол бүтцийг тодруулж, «Буцах» товч гаргана. onKey(key) — бүтэц биш түлхүүр (загвар, түвшин)-ийг
// үзэгдэл өөрөө боловсруулах бол true буцаана (тэгвэл энд тодруулахгүй). SGLab.histKit.takeFocus-оор бусад файлд.
function takeFocus(W, scene, onKey) {
  const F = L.histFocus; if (!F || F.scene !== scene) return; L.histFocus = null;
  if (F.back && (!L.current || F.back.id !== L.current.id || F.back.e !== L.current.e)) W.backTo(F.back);
  if (!F.key) return;
  try { if (onKey && onKey(F.key)) return; } catch (err) { console.error(err); }
  // эхлээд сонгоно (утсан дээр карт нээгдэнэ), дараа нь ойртоно — камер картын дээрх чөлөөт хэсэгт тааруулагдана
  if (W.S.get(F.key)) setTimeout(() => { if (W.dead) return; W.expose && W.expose(F.key); W.select(F.key, W.S.get(F.key).at || W.anchorOf(F.key)); W.focus(F.key); }, 350);
}

/* ======================= 1. АРЬС (hist.skin) ======================= */
// [монгол нэр, латин нэр, тайлбар, хэмжээ]
const SKIN_INFO = {
  "ep.cor": ["Эвэрлэг давхарга", "stratum corneum", "Цөм, эрхтэнцэргүй, кератинаар дүүрсэн хавтгай корнеоцитууд олон эгнээ давхарлаж, хооронд нь липидийн ялтас байна. Ус алдалт, бичил биетэн, механик гэмтлээс хамгаалж, гадаргаасаа байнга гуужина (десквамаци).", ["Нимгэн арьс: 10–20 мкм", "Зузаан арьс: 0.2–0.4 мм"]],
  "ep.luc": ["Гялгар давхарга", "stratum lucidum", "Зөвхөн зузаан арьсанд (алга, ул) байх нимгэн, тунгалаг, эозинофиль зурвас: цөм, эрхтэнцэр нь задарсан, элейдинээр дүүрсэн хавтгай эсүүд.", ["3–5 эгнээ эс", "≈ 10–20 мкм"]],
  "ep.gra": ["Мөхлөгт давхарга", "stratum granulosum", "1–5 эгнээ хавтгайрсан кератиноцит: базофиль кератогиалин мөхлөг (профилаггрин) ба липидтэй ламелляр биецэгтэй. Эндээс дээш эсүүд цөм, эрхтэнцрээ алдаж, ялгаруулсан липид нь арьсны усны саадыг үүсгэнэ.", ["1–5 эгнээ эс", "≈ 5–20 мкм"]],
  "ep.spi": ["Өргөст давхарга", "stratum spinosum", "Хэд хэдэн эгнээ олон өнцөгт кератиноцит. Эсүүд десмосомоор холбогддог тул бэхжүүлэхэд агшиж «өргөс» мэт харагдана; кератины (K1/K10) тонофибрил нийлэгжинэ. Лангергансын эс голчлон энд байрлана.", ["4–10+ эгнээ эс", "Эс ≈ 10–15 мкм"]],
  "ep.bas": ["Суурь давхарга", "stratum basale (germinativum)", "Суурь мембран дээрх нэг эгнээ шоо–цилиндр хэлбэрийн базофиль кератиноцит: гемидесмосомоор бэхлэгдэж, үүдэл эсийн хуваагдлаар эпидермисийг ≈ 4 долоо хоногт шинэчилнэ. Меланоцит ба Меркелийн эс энд байрлана.", ["1 эгнээ эс", "≈ 10–12 мкм"]],
  "cel.mel": ["Меланоцит", "melanocytus", "Мэдрэлийн сэрвээнээс (crista neuralis) гаралтай салаатай эс — суурь давхаргад 4–10 кератиноцит тутамд нэг. Меланосомд меланин нийлэгжүүлж, салаагаараа ойролцоох кератиноцитуудад шилжүүлнэ: цөмийн дээр хэт ягаан туяанаас хамгаалах «малгай» үүснэ.", ["Бие ≈ 10 мкм", "Салаа 50 мкм хүртэл"]],
  "cel.lan": ["Лангергансын эс", "cellula Langerhans", "Ясны чөмгөөс гаралтай антиген танилцуулагч дендрит эс; голчлон өргөст давхаргад. Цитоплазмд тэнисний цохиур хэлбэрийн Бирбекийн мөхлөгтэй; антиген барьж, бүсийн тунгалгийн зангилаанд Т-лимфоцитод танилцуулна.", ["Эпидермисийн эсийн 2–8 %"]],
  "cel.mrk": ["Меркелийн эс", "cellula Merkel (epithelioidocytus tactus)", "Суурь давхаргын механорецептор эс: доороос нь мэдрэлийн ширхгийн хавтгай төгсгөл (Меркелийн диск) наалдана. Нейросекреторын мөхлөгтэй; удаан дасах хүрэлцэх мэдрэмж (хэлбэр, ирмэг) — хурууны үзүүрт олон.", ["≈ 10 мкм"]],
  "de.pap": ["Хөхлөг давхарга", "stratum papillare dermidis", "Эпидермисийн доорх сул холбогч эд: нарийн коллаген (I, III хэв), уян ширхэг, олон эс, хялгасан судасны гогцоо, Мейсснерийн биецэг. Дермийн хөхлөг эпидермисийн ирмэг (rete ridges)-тэй шүдлэн нийлж, хоёр давхаргын барилдлагыг бэхжүүлнэ.", ["Хөхлөгийн өндөр ≈ 50–200 мкм", "Давхарга ≈ 0.1–0.2 мм"]],
  "de.ret": ["Торлог давхарга", "stratum reticulare dermidis", "Дермийн гол зузаан хэсэг — бүдүүн, олон чиглэлд сүлжилдсэн коллаген I-ийн багц ба уян ширхэгтэй нягт жигд бус холбогч эд. Арьсны бат бөх, уян чанарыг өгнө; Лангерийн шугам нь багцын зонхилох чиглэлийг заана.", ["≈ 1–3 мм (биеийн хэсгээс хамаарна)"]],
  "hy.fat": ["Арьсан доорх эд", "tela subcutanea (hypodermis)", "Холбогч эдийн таславчаар (septa) бөөгнөрөлд хуваагдсан цагаан өөхний эд: эрчим хүч хуримтлуулж, дулаан тусгаарлаж, цохилтыг зөөлрүүлнэ; арьсыг доорх фасцитай хөдөлгөөнтэй холбоно. Том судас, мэдрэл, Пачинийн биецэгтэй.", ["Өөхний эс ≈ 50–150 мкм", "Зузаан: хэдэн мм – хэдэн см"]],
  "hf.ct": ["Уутанцрын холбогч эдийн бүрээс", "vagina textus connectivi folliculi pili", "Үсний уутанцрыг гаднаас нь бүрхэх нягт коллаген, судас, мэдрэлийн сүлжээ; шилэн (суурь) мембранаар гадаад үндэсний бүрээснээс тусгаарлагдана. Доод хэсэгтээ үсний хөхлөгтэй үргэлжилнэ.", ["Зузаан ≈ 10–30 мкм"]],
  "hf.ors": ["Гадаад үндэсний бүрээс", "vagina epithelialis radicularis externa", "Эпидермисийн үргэлжлэл болох олон эгнээ тунгалаг (гликогентэй) эс. Үс босгогч булчин наалдах «товгор» (bulge) хэсэгт уутанцар ба эпидермисийн үүдэл эсүүд байрлана.", ["≈ 20–50 мкм зузаан"]],
  "hf.irs": ["Дотоод үндэсний бүрээс", "vagina epithelialis radicularis interna", "Матриксаас үүсэх гурван давхарга (Хенле, Хаксли, кутикул): эсүүд нь эозинофиль трихогиалин мөхлөгтэй. Ургаж буй үсийг хэлбэржүүлж хөтөлнө; өөхний булчирхайн цорго нээгдэх түвшинд (истмус) задарна.", ["≈ 10–20 мкм"]],
  "hf.sh": ["Үсний иш", "scapus pili", "Бүрэн эвэршсэн эсүүдээс тогтсон үс: гол (medulla), пигменттэй хатуу кератинт холтос (cortex), хайрс маягийн кутикул. Арьснаас дээш гарсан хэсэг нь иш, уутанцар доторх нь үндэс.", ["Диаметр ≈ 20–120 мкм", "Ургалт ≈ 0.35 мм/хоног (толгой)"]],
  "hf.mx": ["Үсний булцуу (матрикс)", "bulbus pili, matrix pili", "Уутанцрын өргөссөн доод хэсэг: хөхлөгийг бүрхсэн хурдан хуваагддаг матриксын эсүүд үсний иш ба дотоод бүрээсийг үүсгэнэ; дундах меланоцитууд пигментийг үсэнд дамжуулна.", ["Булцуу ≈ 0.2–0.4 мм"]],
  "hf.dp": ["Үсний хөхлөг", "papilla pili (papilla dermalis pili)", "Булцуунд доороос шигдсэн сул холбогч эд ба хялгасан судас: матриксын эсийн хуваагдал, үсний мөчлөгийг (анаген – катаген – телоген) дохиогоор удирдана.", ["≈ 0.1 мм"]],
  "hf.seb": ["Өөхний булчирхай", "glandula sebacea", "Үсний уутанцарт нээгдэх цомцог (ацинар) булчирхай: захын суурь эсүүд хуваагдаж, төв рүү өөхөөр дүүрч хөөсөрхөг болоод бүхэлдээ задарч ялгарна (голокрин шүүрэл). Себум нь үс, арьсыг тослоно.", ["Бөөгнөрөл ≈ 0.2–2 мм"]],
  "hf.ap": ["Үс босгогч булчин", "musculus arrector pili", "Уутанцрын товгор хэсгээс хөхлөг давхарга руу ташуу явах гөлгөр булчингийн багц (симпатик мэдрэлжүүлэлт). Агшихад үс босож («галуун арьс»), өөхний булчирхайг шахна.", ["Өргөн ≈ 50–100 мкм"]],
  "sw.sec": ["Хөлсний булчирхайн шүүрлийн хэсэг", "pars secretoria glandulae sudoriferae eccrinae", "Дермийн гүн хэсэг ба арьсан доорх эдийн зааг дахь ороомог гуурс: тунгалаг (ус, электролит) ба бараан (гликопротеин) эс, гадна талдаа миоэпителийн эс. Мерокрин шүүрэл; холинергик симпатик мэдрэлжүүлэлт.", ["Ороомог ≈ 0.3–0.4 мм", "Гуурс ≈ 60–80 мкм"]],
  "sw.duc": ["Хөлсний булчирхайн цорго", "ductus sudoriferus", "Хоёр эгнээ шоо эсээр доторлогдсон бараан (базофиль) нарийн гуурс: Na⁺, Cl⁻-ийг буцаан шимж гипотоник хөлс гаргана. Эпидермисийг мушгиа замаар (акросирингиум) нэвтэрч хөлсний нүхээр (porus sudoriferus) нээгдэнэ.", ["Диаметр ≈ 30–40 мкм"]],
  "va.art": ["Артери (гүн сүлжээ)", "arteria cutanea — rete arteriosum dermidis", "Дерма ба арьсан доорх эдийн зааг дахь артериуд: дотуур давхарга (эндотели, дотоод уян мембран), гөлгөр булчинт дунд давхарга, гадуур давхаргатай. Өгсөх салаагаараа хөхлөг доорх сүлжээг тэжээнэ.", ["Диаметр ≈ 100 мкм"]],
  "va.vn": ["Вен (гүн сүлжээ)", "vena cutanea — rete venosum dermidis profundum", "Артерийн дагуу явах нимгэн ханатай, өргөн хөндийтэй вен: хөхлөг доорх сүлжээнээс цусыг цуглуулна; дулаан солилцоо, цусны нөөцөд оролцоно.", ["Диаметр ≈ 150–200 мкм"]],
  "va.sub": ["Хөхлөг доорх судасны сүлжээ", "plexus vasculosus subpapillaris", "Хөхлөг ба торлог давхаргын зааг дахь артериол, венулын хэвтээ сүлжээ; гүн сүлжээтэй өгсөх судсаар холбогдоно. Артериовенийн холбоосоор (гломус) арьсны цусан хангамжийг дулаан зохицуулалтад олон дахин өөрчилнө.", ["Артериол ≈ 20–30 мкм", "Венул ≈ 30–50 мкм"]],
  "va.cap": ["Хялгасан судасны гогцоо", "ansa capillaris papillae", "Судасны хөхлөг бүрт өгсөж буцах гогцоо: артерийн мөч → оргил → венийн мөч. Судасгүй эпидермисийг шимт бодисоор (диффузиор) хангана.", ["Диаметр ≈ 6–10 мкм"]],
  "va.bld": ["Цусны эсүүд", "sanguis — erythrocyti", "Судасны хөндий дэх цус: хоёр талаараа хотгор эритроцит, лейкоцит, тромбоцит, плазм.", ["Эритроцит ≈ 7.5 × 2 мкм"]],
  "nv.tr": ["Арьсны мэдрэлийн багц", "nervus cutaneus (fasciculus)", "Миелинтэй (Aβ, Aδ) ба миелингүй (C) ширхэгтэй мэдрэлийн багц — эндоневри, периневри, эпиневрийн бүрээстэй. Мэдрэхүйн ширхэг ба судас, булчирхайн автоном ширхгийг агуулна.", ["Ширхэг ≈ 0.2–12 мкм"]],
  "nv.br": ["Мэдрэлийн салаа ба сүлжээ", "rami nervorum dermales, plexus nervosus subpapillaris", "Мэдрэлийн багцаас өгсөж хөхлөг доорх мэдрэлийн сүлжээг үүсгэх салаанууд; рецептор, судас, үсний уутанцар, булчирхай руу очно.", ["≈ 10–20 мкм"]],
  "nv.fne": ["Мэдрэлийн чөлөөт төгсгөл", "terminationes nervorum liberae", "Бүрээсгүй Aδ ба C ширхэгийн төгсгөл: суурь мембраныг нэвтэрч эпидермисийн мөхлөгт давхарга хүртэл орно. Өвдөлт, температур, загатналтыг мэдэрнэ.", ["Ширхэг ≈ 0.2–1.5 мкм"]],
  "rc.mei": ["Мейсснерийн биецэг", "corpusculum tactus (Meissner)", "Хүрэлцэхүйн хөхлөгийн оргилд, хөндлөн давхарласан ламелляр (Шванны) эсүүдийн хооронд мушгирсан аксонтой зууван биецэг. Хурдан дасах механорецептор — хөнгөн хүрэлт, бага давтамжийн чичиргээ; алга, хурууны үзүүрт олон.", ["≈ 80–150 × 30–60 мкм"]],
  "rc.pac": ["Пачинийн биецэг", "corpusculum lamellosum (Vater–Pacini)", "Арьсан доорх эдийн сонгино мэт 20–60 концентрик ялтастай (хавтгай эс ба шингэн) том биецэг; төвд нь дотоод бөөм ба миелингүй аксоны төгсгөл. Хурдан дасах — өндөр давтамжийн чичиргээ (≈ 250 Гц), гүн даралт.", ["≈ 1 × 0.5–0.7 мм"]],
  "cel.fib": ["Фибробласт", "fibroblastus", "Дермийн гол эс: урт салаатай, зууван цөмтэй; коллаген, уян ширхэг, үндсэн бодис (гиалуроны хүчил, протеогликан) нийлэгжүүлж, шарх эдгэрэхэд эдийг сэргээнэ.", ["≈ 20–40 мкм урт"]],
};
// материал: pat, өнгө (c1 үндсэн, c2 цөм/мөхлөг, c3 хил/ширхгийн завсар), s — хээний алхам (мм), k/k2 — хээний тохиргоо (шэйдер)
const SKIN_MAT = {
  cor: { pat: 5, c1: "#efcfbb", c2: "#b88472", c3: "#f9e4d6", s: 0.026, k: [0.12, 0, 0, 0], k2: [7, 0.14, 1, 0], rough: 0.66, rim: "#ffe9dc", rimK: 0.2, b: 0.3, clear: 0.05 },
  luc: { pat: 0, c1: "#f6dcd2", c2: "#eec3bb", s: 0.01, k: [0.4, 0, 0, 0], clear: 0.5, rim: "#fff2ea" },
  gra: { pat: 1, c1: "#dc9db0", c2: "#3a1d55", c3: "#f2c9d4", s: 0.013, k: [0.1, 0.2, 0.9, 0], k2: [2.6, 0.12, 1.8, 0.15] },
  spi: { pat: 1, c1: "#e8aebd", c2: "#4f3080", c3: "#fae3e8", s: 0.012, k: [0.11, 0.27, 0, 0.7], k2: [1.1, 0.12, 1.1, 0.04] },
  bas: { pat: 1, c1: "#c07aa2", c2: "#341a58", c3: "#e7b7c9", s: 0.0085, k: [0.09, 0.32, 0, 0.25], k2: [0.55, 0.16, 0.55, 0] },
  pap: { pat: 2, c1: "#f3bcc6", c2: "#4a2a78", c3: "#fde9ec", s: 0.007, k: [0.75, 1.1, 0.3, 2.6], k2: [1, 0.12, 1, 0.45], dir: [0, 0, 0] },
  ret: { pat: 2, c1: "#e796a8", c2: "#4a2a78", c3: "#f9d5dc", s: 0.022, k: [0.42, 0.55, 0.1, 1.3], k2: [1, 0.12, 1, 0.6], dir: [0, 0, 0] },
  fat: { pat: 3, c1: "#f7df8f", c2: "#5b3a7a", c3: "#e59aaa", s: 0.075, k: [11, 0.09, 0.12, 0.07], rough: 0.4, clear: 0.35, rim: "#fff3c0", rimK: 0.35, sheen: "#fff2c8" },
  ct: { pat: 2, c1: "#eebac6", c2: "#4a2a78", c3: "#f7d3da", s: 0.009, k: [0.35, 0.3, 0.14, 2.2], dir: [0, 1, 0] },
  ors: { pat: 1, c1: "#f7e6ec", c2: "#4e3585", c3: "#fff6f8", s: 0.011, k: [0.1, 0.22, 0, 0.3], k2: [1, 0.1, 1, 0.1], rim: "#fff0f4" },
  irs: { pat: 1, c1: "#e5808f", c2: "#3e2063", c3: "#f5b9c2", s: 0.008, k: [0.09, 0.2, 0.7, 0], k2: [0.6, 0.1, 0.7, 0.3] },
  sh: { pat: 4, c1: "#9a6440", c2: "#d8b48a", c3: "#6e4128", s: 0.006, k: [1.1, 0, 0.3, 0.009], k2: [1, 0.12, 1, 0.0001], rough: 0.4, clear: 0.25, rim: "#c08860", rimK: 0.12, k0: 0.6 },
  mx: { pat: 1, c1: "#a073b8", c2: "#2e1650", c3: "#c9a2d4", s: 0.008, k: [0.08, 0.33, 0, 0], k2: [1, 0.15, 1, 0] },
  dp: { pat: 2, c1: "#f2c4cc", c2: "#4a2a78", c3: "#fde8ec", s: 0.006, k: [0.6, 1.0, 0.35, 2.4], dir: [0, 0, 0] },
  seb: { pat: 12, c1: "#f6e3c4", c2: "#5a3d80", c3: "#d9b7a0", s: 0.02, k: [0.08, 0.2, 0, 0], k2: [1, 0.1, 1, 0], rim: "#fff1d6", clear: 0.3 },
  ap: { pat: 7, c1: "#c4515f", c2: "#40183a", c3: "#e08b96", s: 0.006, k: [0.3, 0, 0, 0], k2: [1, 0.12, 1, 0], rough: 0.45 },
  sws: { pat: 1, c1: "#c29ae0", c2: "#3d2470", c3: "#ecdcf6", s: 0.011, k: [0.1, 0.27, 0, 0], k2: [1, 0.2, 1, 0.1] },
  swd: { pat: 1, c1: "#8c63c0", c2: "#2b1656", c3: "#c7aee6", s: 0.007, k: [0.1, 0.33, 0, 0], k2: [1, 0.12, 1, 0] },
  art: { pat: 4, c1: "#d2566a", c2: "#47205e", c3: "#ec95a2", s: 0.004, k: [0.55, 0, 0.35, 0.033], rim: "#ff8fa0", rimK: 0.3 },
  vn: { pat: 4, c1: "#5d78c2", c2: "#2b2a6e", c3: "#93a8de", s: 0.005, k: [0.72, 0, 0.2, 0], rim: "#a9bcff", rimK: 0.3 },
  bld: { pat: 11, c1: "#cf2340", c3: "#f2b8c2", s: 0.0085, rough: 0.3, clear: 0.5 },
  asub: { pat: 0, c1: "#cf3d52", c2: "#a52a3e", s: 0.02, k: [0.6, 0, 0, 0], rim: "#ff9aa8" },
  vsub: { pat: 0, c1: "#4a67b5", c2: "#344f96", s: 0.02, k: [0.6, 0, 0, 0], rim: "#a9bcff" },
  cap: { pat: 0, c1: "#c4476e", c2: "#9a2f55", s: 0.01, k: [0.5, 0, 0, 0], rim: "#ff9cc0" },
  nv: { pat: 8, c1: "#f0d48a", c2: "#8a5d1c", c3: "#fff6d8", s: 0.0045, k: [0.25, 0.3, 0, 0], k2: [1, 0.1, 1, 0], rim: "#fff0b0", rimK: 0.35 },
  nbr: { pat: 0, c1: "#ecc860", c2: "#caa043", s: 0.01, k: [0.5, 0, 0, 0], rim: "#fff0b0" },
  fne: { pat: 0, c1: "#ffd75e", c2: "#e0b23a", s: 0.004, k: [0.4, 0, 0, 0], rim: "#fff3b8", rimK: 0.5 },
  mei: { pat: 1, c1: "#d99cc4", c2: "#4a2a78", c3: "#f5d6ea", s: 0.006, k: [0.12, 0.3, 0, 0], k2: [3.2, 0.12, 2.5, 0.2], rim: "#fff0f8", rimK: 0.4 },
  pac: { pat: 4, c1: "#f3e2cf", c2: "#c98f3c", c3: "#d9b8a2", s: 0.011, k: [1.1, 0, 0.75, 0.035], k2: [1, 0.12, 1, 0.555], clear: 0.5, rim: "#fff4e3", rimK: 0.4 },
  mel: { pat: 0, c1: "#5b3a24", c2: "#3a2416", s: 0.003, k: [0.7, 0, 0, 0], rough: 0.5, rim: "#b07a50" },
  lan: { pat: 0, c1: "#7cc0cf", c2: "#4c8fa3", s: 0.003, k: [0.6, 0, 0, 0], rim: "#c8f1ff" },
  mrk: { pat: 0, c1: "#f0e1a8", c2: "#d6b964", s: 0.003, k: [0.6, 0, 0, 0], rim: "#fff6c8" },
  fib: { pat: 0, c1: "#a978c0", c2: "#6c4690", s: 0.004, k: [0.6, 0, 0, 0], rim: "#e2c4ff" },
};
// Нимгэн (үстэй) ба зузаан (алга, ул) арьсны хэмжээс (мм): tc эвэрлэг, tl гялгар, tg мөхлөгт, tb суурь, Ep ирмэгийн гүн, hp/rp/sp хөхлөгийн өндөр/радиус/алхам
const SKIN_CFG = {
  thin: { tc: 0.016, tl: 0, tg: 0.007, tb: 0.011, Ep: 0.1, hp: 0.055, rp: 0.042, sp: 0.1, minSp: 0.008, papT: 0.11, rB: -1.5, hB: -2.6, mei: 0.06,
    hair: [[-0.12, 1.0], [0.52, -0.4]], glands: [[0.55, 1.0, 0.62]], pac: [[-0.4, -2.05, 1.0, 0, 0, 1.2], [0.5, -2.2, -0.3, 1.3, 0.4, 0]], cy: -1.38, nMel: 220, nLan: 130, nMrk: 40, nFib: 160, nFne: 70 },
  thick: { tc: 0.25, tl: 0.016, tg: 0.024, tb: 0.012, Ep: 0.56, hp: 0.16, rp: 0.05, sp: 0.1, minSp: 0.03, papT: 0.12, rB: -2.05, hB: -3.0, mei: 0.3, Wr: 0.46, th: 0.35,
    hair: [], glands: [[0.55, 1.0], [-0.5, 0.2], [0.42, -0.62]], pac: [[-0.4, -2.5, 1.0, 0, 0, 1.25], [0.45, -2.62, -0.35, 1.25, 0.5, 0]], cy: -1.92, nMel: 200, nLan: 110, nMrk: 90, nFib: 150, nFne: 90 },
};

// эргэлтийн биеийн радиусыг шуугиангаар жигд бус болгоно (тэнхлэг дээрх цэг хөдлөхгүй)
function wob(d, amp, sd, f = 14) {
  const p = d.p;
  for (let k = 0; k < p.length; k += 3) { const x = p[k], y = p[k + 1], z = p[k + 2]; if (x * x + z * z < 1e-12) continue; const n = 1 + amp * (fbm3(x * f + sd, y * f * 0.5, z * f, sd, 2) - 0.5) * 2; p[k] = x * n; p[k + 2] = z * n; }
  return d;
}
// Хөлсний булчирхайн ороомог: 5×3×5 торон дээрх өөрийгөө огтлолцохгүй санамсаргүй зам (DFS), эхлэл — дээд төв (цорго руу)
function coilCells(R, want) {
  const inside = (i, j, k) => ((i - 2) / 2.45) ** 2 + ((j - 1) / 1.55) ** 2 + ((k - 2) / 2.45) ** 2 <= 1.0001;
  const D = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]];
  const vis = new Set(["2,2,2"]), path = [[2, 2, 2]]; let best = path.slice(), it = 0;
  const dfs = () => {
    if (path.length >= want) return true; if (++it > 40000) return false;
    const [i, j, k] = path[path.length - 1];
    for (const d of shuffle(D.slice(), R)) {
      const n = [i + d[0], j + d[1], k + d[2]], key = n.join(",");
      if (n[0] < 0 || n[0] > 4 || n[1] < 0 || n[1] > 2 || n[2] < 0 || n[2] > 4 || !inside(n[0], n[1], n[2]) || vis.has(key)) continue;
      vis.add(key); path.push(n); if (path.length > best.length) best = path.slice();
      if (dfs()) return true; path.pop(); vis.delete(key);
    }
    return false;
  };
  dfs(); return path.length >= want ? path.slice() : best;
}

function skinLab(X) {
  const P = X.p;
  const W = world(X, { title: "Арьс: эд, эсийн бүтэц", um: 1000, minD: 0.01, maxD: 24, info: SKIN_INFO });
  const V = W.V, T = W.T, hi = W.hi, B = 1.0, BX = 1.1;
  const v3 = (x, y, z) => new T.Vector3(x, y, z), M4 = () => new T.Matrix4();
  const NH = hi ? 170 : 90, NH2 = hi ? 120 : 64, NM = hi ? 96 : 64, NL = hi ? 64 : 40, NS = hi ? 440 : 260, NF = hi ? 130 : 84;
  W.focusDir = [0.25, 0.22, 1];
  W.clipBox = new T.Box3(v3(-B, -20, -B), v3(B, 20, B));
  // эсийн түвшин рүү шилжих (hist.cell): [үзэгдэл, товчны нэр, тодруулах бүтэц]
  W.jumps = { "ep.spi": ["cell", "Десмосомыг эсийн түвшинд харах", "des"], "ep.bas": ["cell", "Хагас десмосомыг эсийн түвшинд", "hd"], "cel.fib": ["cell", "Эсийн түвшинд харах", null], "cel.mel": ["cell", "Эсийн түвшинд харах", null], "cel.lan": ["cell", "Эсийн түвшинд харах", null], "cel.mrk": ["cell", "Эсийн түвшинд харах", null] };
  let C = null, kind = "", peel = 0, zf = B, depth = 0, xray = false, ovr = {}, qOn = false, built = false;
  const picked = new Set(), depthSeen = new Set();

  /* ---- гадаргууд: арьсны гадаргуу, давхаргын хил (мм, y = 0 — арьсны гадаргуу) ---- */
  function surfaces(cfg, thin) {
    const R = rng(thin ? 11 : 23), pits = cfg.hair.map((h) => [h[0], h[1]]);
    const ct = Math.cos(cfg.th || 0), st = Math.sin(cfg.th || 0), Wr = cfg.Wr || 1, warp = (v) => 0.05 * Math.sin((TAU * v) / 1.9);
    let surf, uOf = null;
    if (thin) {
      // арьсны хонхорхой (sulci cutis): гурван чиглэлийн нарийн ховил → ромбо хээ; үсний нүхний орчим бага зэрэг хонхойно
      const CR = [[0.35, 0.45, 0.016], [-0.87, 0.6, 0.012], [1.3, 0.8, 0.008]].map(([a, s, d]) => [Math.cos(a), Math.sin(a), s, d]);
      surf = (x, z) => {
        let y = 0.004 * (fbm3(x * 6, 0.5, z * 6, 3, 2) - 0.5);
        for (const [c, s, sp, d] of CR) { const u = x * c + z * s + 0.06 * (vn3(x * 3, 0.3, z * 3, 7) - 0.5), q = u - sp * Math.round(u / sp); y -= d * Math.exp(-(q * q) / 0.0012); }
        for (const [px, pz] of pits) { const dx = x - px, dz = z - pz; y -= 0.012 * Math.exp(-(dx * dx + dz * dz) / 0.0012); }
        return y;
      };
    } else {
      // хурууны хээний ирмэг (cristae cutis): алхам Wr, бага зэрэг тахирсан
      uOf = (x, z) => x * ct + z * st + warp(-x * st + z * ct);
      surf = (x, z) => 0.022 * Math.cos((TAU * uOf(x, z)) / Wr) + 0.003 * (fbm3(x * 7, 0.5, z * 7, 5, 2) - 0.5);
    }
    // дермийн хөхлөг: нимгэн арьсанд сарнисан, зузаан арьсанд ирмэгийн хоёр эгнээ; M — хүрэлцэхүйн (Мейсснерийн) хөхлөг
    const pap = [];
    if (thin) {
      for (let i = -12; i < 12; i++) for (let j = -12; j < 12; j++) {
        const x = (i + 0.5) * cfg.sp + (R() - 0.5) * cfg.sp * 0.55, z = (j + 0.5) * cfg.sp + (R() - 0.5) * cfg.sp * 0.55;
        if (Math.abs(x) > BX + 0.06 || Math.abs(z) > BX + 0.06) continue;
        const M = R() < cfg.mei, a = R() * Math.PI, e = 1 + R() * 0.3, r = cfg.rp * (M ? 1.22 : 0.85 + R() * 0.3);
        pap.push({ x, z, h: cfg.hp * (M ? 1.35 : 0.8 + R() * 0.35), rx: r * e, rz: r / e, ca: Math.cos(a), sa: Math.sin(a), M });
      }
    } else {
      const a = (cfg.th || 0) + Math.PI / 2;
      for (let m = -6; m <= 6; m++) for (const ph of [0.25, 0.75]) for (let v = -1.8; v <= 1.8; v += 0.095) {
        const vv = v + (R() - 0.5) * 0.025, uu = (m + ph) * Wr + (R() - 0.5) * 0.025, xr = uu - warp(vv), x = xr * ct - vv * st, z = xr * st + vv * ct;
        if (Math.abs(x) > BX + 0.06 || Math.abs(z) > BX + 0.06) continue;
        const M = R() < cfg.mei, r = cfg.rp * (M ? 1.15 : 0.85 + R() * 0.25);
        pap.push({ x, z, h: cfg.hp * (M ? 1.18 : 0.8 + R() * 0.3), rx: r * 1.25, rz: r * 0.8, ca: Math.cos(a), sa: Math.sin(a), M });
      }
    }
    const G = new Map(), cell = 0.1, gk = (i, j) => i * 8192 + j;
    for (const p of pap) { const k = gk(Math.floor(p.x / cell) + 4096, Math.floor(p.z / cell) + 4096); if (!G.has(k)) G.set(k, []); G.get(k).push(p); }
    const papAt = (x, z) => {
      const ci = Math.floor(x / cell) + 4096, cj = Math.floor(z / cell) + 4096; let m = 0;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const Lp = G.get(gk(ci + a, cj + b)); if (!Lp) continue;
        for (const p of Lp) { const dx = x - p.x, dz = z - p.z, u = (dx * p.ca + dz * p.sa) / p.rx, w = (-dx * p.sa + dz * p.ca) / p.rz, d2 = u * u + w * w; if (d2 < 1) { const f = 1 - d2, y = p.h * f * f * (3 - 2 * f); if (y > m) m = y; } }
      }
      return m;
    };
    const dejB = thin ? (x, z) => surf(x, z) - cfg.Ep : (x, z) => { const c = Math.cos((TAU * uOf(x, z)) / Wr); return surf(x, z) * 0.5 - cfg.Ep - 0.045 * Math.max(0, c) ** 2; };
    const cB = (x, z) => surf(x, z) - cfg.tc * (1 + 0.1 * (vn3(x * 9, 1.5, z * 9, 13) - 0.5));
    const lB = cfg.tl ? (x, z) => cB(x, z) - cfg.tl : null;
    const gB = (x, z) => (lB ? lB(x, z) : cB(x, z)) - cfg.tg;
    const dej = (x, z) => Math.min(dejB(x, z) + papAt(x, z), gB(x, z) - cfg.minSp - 0.004);
    const bT = (x, z) => Math.min(dej(x, z) + cfg.tb, gB(x, z) - cfg.minSp);
    const pB = (x, z) => dejB(x, z) - cfg.papT + 0.014 * (vn3(x * 5, 2.5, z * 5, 11) - 0.5);
    const rB = (x, z) => cfg.rB + 0.09 * (fbm3(x * 1.6, 3.5, z * 1.6, 21, 2) - 0.5);
    const hB = () => cfg.hB;
    const lay = thin
      ? [["ep.cor", surf, cB, "cor", NM, 0.05, "epi"], ["ep.gra", cB, gB, "gra", NM, 0.05, "epi"], ["ep.spi", gB, bT, "spi", NM, 0.06, "epi"], ["ep.bas", bT, dej, "bas", NH, 0.07, "epi"],
        ["de.pap", dej, pB, "pap", NH, 0.12, "epi"], ["de.ret", pB, rB, "ret", NL, 0.35, "all"], ["hy.fat", rB, hB, "fat", NL, 0.5, "all"]]
      : [["ep.cor", surf, cB, "cor", NH2, 0.12, "epi"], ["ep.luc", cB, lB, "luc", NH2, 0.1, "epi"], ["ep.gra", lB, gB, "gra", NH2, 0.1, "epi"], ["ep.spi", gB, bT, "spi", NH2, 0.12, "epi"],
        ["ep.bas", bT, dej, "bas", NH, 0.12, "epi"], ["de.pap", dej, pB, "pap", NH, 0.16, "epi"], ["de.ret", pB, rB, "ret", NL, 0.35, "all"], ["hy.fat", rB, hB, "fat", NL, 0.5, "all"]];
    return { cfg, thin, surf, uOf, cB, lB, gB, dej, dejB, bT, pB, rB, hB, pap, papAt, Wr, ct, st, lay: lay.map(([k, top, bot, m, n, lift, qv]) => ({ k, top, bot, m, n, lift, qv })) };
  }

  /* ---- торон загвар ---- */
  function hfGeo(f, n, up) {
    const W1 = n + 1, pos = new Float32Array(W1 * W1 * 3);
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = lerp(-BX, BX, i / n), z = lerp(-BX, BX, j / n), k = (j * W1 + i) * 3; pos[k] = x; pos[k + 1] = f(x, z); pos[k + 2] = z; }
    const idx = new (W1 * W1 > 65535 ? Uint32Array : Uint16Array)(n * n * 6); let o = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = j * W1 + i, b = a + 1, c = a + W1, d = c + 1;
      if (up) { idx[o++] = a; idx[o++] = c; idx[o++] = b; idx[o++] = b; idx[o++] = c; idx[o++] = d; } else { idx[o++] = a; idx[o++] = b; idx[o++] = c; idx[o++] = b; idx[o++] = d; idx[o++] = c; }
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setIndex(new T.BufferAttribute(idx, 1));
    g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
  function fullGeo(top, bot, n) {
    const s = slabMD(-BX, BX, -BX, BX, n, n, top, bot, true), g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(s.p, 3)); g.setIndex(new T.BufferAttribute(new Uint32Array(s.it.concat(s.ib, s.iw)), 1)); g.computeBoundingSphere(); return g;
  }
  function addM(key, geo, p, o = {}) {
    const set = W.mats(Object.assign({ level: o.level || 0 }, p, o.dir ? { dir: o.dir } : null));
    let mesh;
    if (o.ms) { mesh = new T.InstancedMesh(geo, set.f, o.ms.length); o.ms.forEach((m, i) => mesh.setMatrixAt(i, m)); mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.computeBoundingBox(); }
    else mesh = new T.Mesh(geo, set.f);
    const S = W.add(key, mesh, { set, level: o.level || 0, grp: o.grp || "", noCap: o.noCap, proxy: o.proxy, slab: o.slab });
    if (o.S) Object.assign(S, o.S);
    return S;
  }
  const tube = (pts, ro, ri, seg, rad, o) => tubeMD(T, pts, typeof ro === "number" ? () => ro : ro, ri == null ? null : typeof ri === "number" ? () => ri : ri, seg, rad, o);
  const plen = (pts) => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); return s; };
  const segOf = (pts, step) => clamp(Math.round(plen(pts) / (hi ? step : step * 1.8)), 8, hi ? 420 : 220);
  const compose = (p, q, s) => M4().compose(p, q, s);
  const qY = (a) => new T.Quaternion().setFromAxisAngle(v3(0, 1, 0), a);

  /* ---- давхаргууд ---- */
  function addSlabs() {
    for (const Ly of C.lay) {
      const geo = hfGeo(Ly.top, Ly.n, true), prox = Ly.n > 70 ? hfGeo(Ly.top, 48, true) : null;
      addM(Ly.k, geo, SKIN_MAT[Ly.m], { level: 0, grp: Ly.k.startsWith("ep") ? "epi" : "der", proxy: prox,
        slab: { top: Ly.top, bot: Ly.bot, x0: -BX, x1: BX, z0: -BX, z1: BX, ns: NS, full: () => fullGeo(Ly.top, Ly.bot, NF) }, S: { lay: Ly, qv: Ly.qv } });
    }
    // блокийн доод нүүр (арьсан доорх эдийн огтлол) — үргэлж
    const last = C.lay[C.lay.length - 1], bm = new T.Mesh(hfGeo(last.bot, 16, false)); W.extra(last.k, bm); bm.userData.bottom = true;
  }
  // давхаргын доод гадаргуу: доорх давхарга нуугдсан/тунгалаг үед л (хэрэгтэй үед нь барина)
  function updBottoms() {
    if (!C) return;
    for (let i = 0; i < C.lay.length - 1; i++) {
      const S = W.S.get(C.lay[i].k), Sb = W.S.get(C.lay[i + 1].k); if (!S || !Sb) continue;
      // нижний давхарга нуугдсан/хуулагдаж буй, эсвэл тод давхарга тунгалагын дээр бол доод гадаргуу хэрэгтэй
      const need = Sb.state === 2 || !!Sb.fading || (Sb.state === 1 && S.state === 0 && !S.fading);
      let e = S.extra.find((m) => m.userData.bottom);
      if (need && !e) { e = new T.Mesh(hfGeo(C.lay[i].bot, Math.min(C.lay[i].n, hi ? 96 : 56), false)); W.extra(S.key, e); e.userData.bottom = true; }
      if (e) e.visible = need;
    }
  }
  W.onState = () => updBottoms();

  /* ---- үсний уутанцар (нимгэн арьс): давхарга бүр — эргэлтийн бие, хоёр уутанцар (instancing) ---- */
  function addHair() {
    const cfg = C.cfg; if (!cfg.hair.length) return;
    const u = v3(0.42, 1, 0).normalize(), ex = v3(u.y, -u.x, 0), ez = v3(0, 0, 1), Lf = 1.55;
    const ms = cfg.hair.map(([x, z]) => M4().makeBasis(ex, u, ez).setPosition(v3(x, C.surf(x, z), z).addScaledVector(u, -Lf)));
    C.hair = { ms, u, ex, Lf };
    const rad = hi ? 36 : 22, Lw = (prof, amp, sd) => toGeo(T, wob(latheMD(prof, rad), amp, sd));
    const S = (k, geo, m, level, extra) => addM(k, geo, SKIN_MAT[m], Object.assign({ ms, level, grp: "hf", S: { qv: "hair" } }, extra || {}));
    S("hf.ct", Lw([[0, -0.015], [0.07, -0.01], [0.135, 0.03], [0.168, 0.1], [0.172, 0.18], [0.15, 0.28], [0.122, 0.38], [0.108, 0.5], [0.104, 0.8], [0.116, 0.98], [0.11, 1.12], [0.118, 1.3], [0.125, Lf - 0.17], [0, Lf - 0.15]], 0.05, 3), "ct", 1);
    S("hf.ors", Lw([[0, 0.13], [0.12, 0.145], [0.152, 0.2], [0.13, 0.3], [0.1, 0.4], [0.088, 0.52], [0.086, 0.8], [0.1, 0.97], [0.092, 1.12], [0.1, 1.3], [0.108, Lf - 0.08], [0.06, Lf - 0.05], [0, Lf - 0.045]], 0.04, 5), "ors", 2);
    S("hf.mx", Lw([[0, 0.03], [0.085, 0.035], [0.132, 0.09], [0.148, 0.17], [0.128, 0.26], [0.085, 0.34], [0.058, 0.4], [0.04, 0.44], [0, 0.45]], 0.04, 7), "mx", 3, { S: { qv: "bulb" } });
    S("hf.irs", Lw([[0, 0.27], [0.07, 0.285], [0.058, 0.36], [0.05, 0.45], [0.047, 0.7], [0.047, 1.0], [0.044, 1.14], [0.036, 1.2], [0, 1.205]], 0.02, 9), "irs", 4);
    S("hf.sh", Lw([[0, 0.22], [0.045, 0.25], [0.036, 0.33], [0.031, 0.45], [0.03, 1.0], [0.03, Lf], [0.029, Lf + 0.25], [0.024, Lf + 0.4], [0, Lf + 0.41]], 0.015, 11), "sh", 5);
    S("hf.dp", Lw([[0, -0.005], [0.026, 0.0], [0.024, 0.035], [0.048, 0.08], [0.062, 0.13], [0.054, 0.18], [0.03, 0.215], [0, 0.225]], 0.05, 13), "dp", 6, { S: { qv: "bulb" } });
    // өөхний булчирхай: 3 бөөгнөрөл + цорго (уутанцрын +x тал — мохоо өнцгийн тал)
    const sb = md(), det = hi ? 3 : 2;
    for (const [x, y, z, r, sc, sd] of [[0.2, 1.17, 0.0, 0.075, [1.1, 1.35, 1], 2], [0.22, 1.31, 0.05, 0.068, [1.05, 1.2, 1], 4], [0.185, 1.04, -0.04, 0.058, [1.1, 1.2, 1], 6]])
      mdAdd(sb, blobMD(T, W.BGU, r, det, sd, 0.12, sc, 3), M4().makeTranslation(x, y, z));
    mdAdd(sb, tube([[0.17, 1.33, 0], [0.11, 1.36, 0], [0.05, 1.39, 0]], 0.026, null, 10, hi ? 14 : 9));
    S("hf.seb", toGeo(T, sb), "seb", 3);
    // үс босгогч булчин: товгор хэсгээс хөхлөг давхарга руу (instancing-ийн локал координатад)
    const d = v3(0.55, -0.15, 0), tl = [d.dot(ex), Lf + d.dot(u), 0], a0 = [0.1, 0.98, 0];
    const apts = [a0, [0.24, 1.03, 0], [0.35, 1.2, 0], [0.45, 1.42, 0], tl];
    const adir = v3(tl[0] - a0[0], tl[1] - a0[1], 0).normalize();
    S("hf.ap", toGeo(T, tube(apts, (t) => 0.03 * (0.62 + 0.38 * Math.sin(Math.PI * t)), null, 40, hi ? 16 : 10, { sx: 1.5, sy: 0.65 })), "ap", 1, { dir: [adir.x, adir.y, 0] });
  }

  /* ---- хөлсний булчирхай: ороомог шүүрлийн хэсэг + цорго (эпидермист мушгиа) ---- */
  function poreX(x0, z) {
    if (!C.thin) { let x = x0; for (let i = 0; i < 8; i++) { const u = C.uOf(x, z), k = Math.round(u / C.Wr); x -= (u - k * C.Wr) / C.ct; } return x; }
    let best = x0, bv = Infinity; for (let x = x0 - 0.05; x <= x0 + 0.05; x += 0.004) { const v = C.papAt(x, z) + Math.abs(x - x0) * 0.08; if (v < bv) { bv = v; best = x; } } return best;
  }
  function addSweat() {
    const cfg = C.cfg, sec = md(), duc = md(), R = rng(C.thin ? 41 : 43), rad = hi ? 14 : 8;
    C.glands = [];
    for (const g of cfg.glands) {
      const [gx, gz] = g, cs = 0.078, Cc = [gx, cfg.cy, gz];
      const cells = coilCells(R, 24).reverse();
      const rq = new T.Quaternion().setFromEuler(new T.Euler(0.45 + R() * 0.3, R() * TAU, 0.3 + R() * 0.3)), o3 = v3();
      const pts = cells.map(([i, j, k]) => { o3.set((i - 2) * cs, (j - 1) * cs, (k - 2) * cs).applyQuaternion(rq); return [Cc[0] + o3.x + (R() - 0.5) * 0.01, Cc[1] + o3.y + (R() - 0.5) * 0.01, Cc[2] + o3.z + (R() - 0.5) * 0.01]; });
      const ns = pts.length - 5, sp = pts.slice(0, ns + 1), up = pts.slice(ns);
      mdAdd(sec, tube(sp, 0.032, 0.011, segOf(sp, 0.009), rad));
      const xp = poreX(g[2] ?? gx + 0.06, gz), zp = gz, J = up[up.length - 1], yTop = C.dejB(xp, zp) - 0.012;
      for (let y = J[1] + 0.12; y < yTop - 0.06; y += 0.14) { const t = (y - J[1]) / (yTop - J[1]), s = sstep(t); up.push([lerp(J[0], xp, s) + (R() - 0.5) * 0.03, y, lerp(J[2], zp, s) + (R() - 0.5) * 0.02]); }
      const ys = C.surf(xp, zp) + 0.003, turns = C.thin ? 1.5 : 4, rh = C.thin ? 0.011 : 0.02, nh = Math.ceil(turns * 12);
      for (let i = 0; i <= nh; i++) { const t = i / nh, a = t * turns * TAU, rr = rh * Math.min(1, (1 - t) * 4 + 0.15); up.push([xp + Math.cos(a) * rr, lerp(yTop, ys, t), zp + Math.sin(a) * rr]); }
      mdAdd(duc, tube(up, 0.018, 0.0065, segOf(up, 0.008), hi ? 12 : 6));
      C.glands.push({ c: Cc, pore: [xp, ys, zp] });
    }
    addM("sw.sec", toGeo(T, sec), SKIN_MAT.sws, { level: 1, grp: "gl", S: { qv: "gland" } });
    addM("sw.duc", toGeo(T, duc), SKIN_MAT.swd, { level: 1, grp: "gl", S: { qv: "gland" } });
  }

  /* ---- судас: гүн сүлжээ (artery/vein + цус), өгсөх судас, хөхлөг доорх сүлжээ, хялгасан судасны гогцоо ---- */
  function addVessels() {
    const cfg = C.cfg, thin = C.thin, yD = thin ? cfg.rB : cfg.rB - 0.1, R = rng(thin ? 61 : 67);
    const Rz = new T.Quaternion().setFromAxisAngle(v3(0, 0, 1), -Math.PI / 2);
    const along = (y, z, yaw, s) => compose(v3(0, y, z), qY(yaw).multiply(Rz), s || v3(1, 1, 1));
    const A = [[yD + 0.02, 0.6, 0.04], [yD - 0.01, -0.85, -0.03]], Vn = [[yD, 0.4, 0.03], [yD - 0.03, -0.68, -0.04]];
    const L = [[0, -1.18, 0], [0, 1.18, 0]], rr = hi ? 36 : 20;
    addM("va.art", toGeo(T, tube(L, 0.05, 0.03, 4, rr)), SKIN_MAT.art, { ms: A.map(([y, z, w]) => along(y, z, w)), level: 1, grp: "va", S: { qv: "vasc" } });
    addM("va.vn", toGeo(T, tube(L, 0.07, 0.059, 4, rr)), SKIN_MAT.vn, { ms: Vn.map(([y, z, w]) => along(y, z, w)), level: 1, grp: "va", S: { qv: "vasc" } });
    addM("va.bld", toGeo(T, tube(L, 1, null, 4, rr)), SKIN_MAT.bld, { ms: A.map(([y, z, w]) => along(y, z, w, v3(0.0298, 1, 0.0298))).concat(Vn.map(([y, z, w]) => along(y, z, w, v3(0.0588, 1, 0.0588)))), level: 2, grp: "va", S: { qv: "vasc" } });
    // хөхлөг доорх сүлжээ (артериол — улаан, венул — хөх) ба өгсөх судас
    const ysp = (x, z) => C.pB(x, z) + 0.035, as = md(), vs = md(), jit = () => (R() - 0.5) * 0.02;
    const line = (dst, ax, c, dy, r) => { const pts = []; for (let s = -1.16; s <= 1.161; s += 0.145) { const x = ax ? s : c + jit(), z = ax ? c + jit() : s; pts.push([x, ysp(x, z) + dy + jit() * 0.4, z]); } mdAdd(dst, tube(pts, r, null, segOf(pts, 0.012), hi ? 9 : 6)); };
    for (const z of [-0.75, -0.25, 0.25, 0.75]) { line(as, true, z, 0, 0.011); line(vs, true, z + 0.07, -0.012, 0.016); }
    for (const x of [-0.62, 0.02, 0.85]) { line(as, false, x, 0.004, 0.01); line(vs, false, x + 0.07, -0.008, 0.015); }
    const rise = (dst, x, y0, z0, z1, dy, r) => { const y1 = ysp(x, z1) + dy, pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push([x + (i && i < 5 ? jit() * 2 : 0.02 * t), lerp(y0, y1, t), lerp(z0, z1, sstep(t)) + (i && i < 5 ? jit() : 0)]); } mdAdd(dst, tube(pts, r, null, segOf(pts, 0.015), hi ? 9 : 6)); };
    for (const x of [-0.55, 0.2, 0.85]) rise(as, x, A[0][0], A[0][1], 0.75, 0, 0.012);
    for (const x of [-0.3, 0.5]) rise(as, x, A[1][0], A[1][1], -0.75, 0, 0.012);
    for (const x of [-0.2, 0.55]) rise(vs, x, Vn[0][0], Vn[0][1], 0.32, -0.012, 0.017);
    for (const x of [-0.65, 0.15]) rise(vs, x, Vn[1][0], Vn[1][1], -0.68, -0.012, 0.017);
    const sub = md(); mdAdd(sub, as); const nA = sub.i.length; mdAdd(sub, vs);
    // хоёр өнгө нэг бүтэц: артериол ба венулыг тусад нь зурна (нэг түлхүүр — alias)
    addM("va.sub", toGeo(T, as), SKIN_MAT.asub, { level: 1, grp: "va", S: { qv: "vasc" } });
    addM("va.subv", toGeo(T, vs), SKIN_MAT.vsub, { level: 1, grp: "va", S: { qv: "vasc", alias: "va.sub" } });
    void nA;
    // хялгасан судасны гогцоо: судасны хөхлөг бүрт (Мейсснерийн хөхлөгт — үгүй)
    const lp = [[-0.007, -0.012, 0], [-0.0075, 0.02, 0], [-0.007, 0.045, 0], [-0.004, 0.058, 0], [0, 0.0605, 0], [0.004, 0.058, 0], [0.007, 0.045, 0], [0.0075, 0.02, 0], [0.007, -0.012, 0]];
    const lms = [];
    for (const p of C.pap) {
      if (p.M || Math.abs(p.x) > B + 0.03 || Math.abs(p.z) > B + 0.03) continue;
      const base = C.dejB(p.x, p.z), H = Math.max(0.02, p.h - 0.014), s = H / 0.0605;
      lms.push(compose(v3(p.x, base, p.z), qY(R() * Math.PI), v3(s, s, s)));
    }
    if (lms.length) addM("va.cap", toGeo(T, tube(lp, 0.0042, null, hi ? 14 : 7, hi ? 6 : 4)), SKIN_MAT.cap, { ms: lms, level: 2, grp: "va", S: { qv: "dej", host: "de.pap", noFind: true, qx: ["ep.cor", "ep.luc", "ep.gra", "ep.spi", "ep.bas", "de.pap"] } });
    C.ysp = ysp; C.yD = yD;
  }

  /* ---- мэдрэл: багц (хөндлөн огтлолд ширхэг), салаа, чөлөөт төгсгөл; рецептор: Мейсснер, Пачини, Меркель ---- */
  function addNerves() {
    const cfg = C.cfg, thin = C.thin, R = rng(thin ? 71 : 79), yN = thin ? -1.33 : -1.85, yN2 = yN + 0.05;
    const Rz = new T.Quaternion().setFromAxisAngle(v3(0, 0, 1), -Math.PI / 2), Rx = new T.Quaternion().setFromAxisAngle(v3(1, 0, 0), Math.PI / 2);
    const L = [[0, -1.18, 0], [0, 1.18, 0]];
    addM("nv.tr", toGeo(T, tube(L, 0.038, null, 4, hi ? 32 : 18)), SKIN_MAT.nv, { ms: [compose(v3(0, yN, 0.72), Rz, v3(1, 1, 1)), compose(v3(-0.92, yN2, 0), Rx, v3(1, 1, 1))], level: 1, grp: "nv", S: { qv: "vasc" }, dir: [0, 1, 0] });
    // Пачинийн биецэг (instancing): локал y — урт тэнхлэг; шэйдер ялтсыг эллипсоид бүрхүүлээр зурна
    const pa = 0.2, pb = 0.36;
    const pacG = toGeo(T, wob(latheMD([[0, -pb - 0.03], [0.03, -pb], [0.09, -pb * 0.85], [0.15, -pb * 0.55], [pa * 0.98, -pb * 0.2], [pa, 0], [pa * 0.98, pb * 0.2], [0.15, pb * 0.55], [0.09, pb * 0.85], [0.03, pb], [0, pb + 0.01]], hi ? 40 : 24), 0.03, 17, 6));
    const pms = cfg.pac.map(([x, y, z, rx, ry, rz]) => compose(v3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), v3(1, 1, 1)));
    addM("rc.pac", pacG, SKIN_MAT.pac, { ms: pms, level: 1, grp: "rc", S: { qv: "hypo" } });
    // салаа: багцаас хөхлөг доорх сүлжээ рүү, Пачинийн биецэг рүү
    const br = md(), ysp = C.ysp, j = () => (R() - 0.5) * 0.02;
    const run = (pts, r) => mdAdd(br, tube(pts, r, null, segOf(pts, 0.012), hi ? 8 : 6));
    const up = (x0, y0, z0, x1, z1, xs) => { const y1 = ysp(x1, z1) + 0.03, pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push([lerp(x0, x1, t) + (i % 5 ? j() : 0), lerp(y0, y1, t), lerp(z0, z1, sstep(t)) + (i % 5 ? j() : 0)]); } for (let k = 1; k <= 4; k++) { const x = lerp(x1, xs, k / 4); pts.push([x, ysp(x, z1) + 0.03 + j() * 0.3, z1 + j()]); } run(pts, 0.009); };
    up(-0.3, yN, 0.72, -0.28, 0.6, -0.95); up(0.4, yN, 0.72, 0.42, 0.5, 1.05); up(-0.92, yN2, -0.3, -0.86, -0.42, -0.15);
    const pole = v3(0, -pb - 0.02, 0).applyMatrix4(pms[0]);
    run([[0.02, yN, 0.72], [0.04, lerp(yN, pole.y, 0.35), 0.8], [lerp(0.04, pole.x, 0.7), lerp(yN, pole.y, 0.75), 0.93], [pole.x, pole.y, pole.z]], 0.008);
    addM("nv.br", toGeo(T, br), SKIN_MAT.nbr, { level: 1, grp: "nv", S: { qv: "vasc", noFind: true, qx: ["de.ret", "de.pap", "hy.fat"] } });
    // чөлөөт төгсгөл: хөхлөг доорх сүлжээнээс мөхлөгт давхарга хүртэл (ирмэгийн хэсгээр)
    const fp = [[0, 0, 0], [0.004, 0.18, 0.002], [-0.003, 0.42, -0.003], [0.005, 0.66, 0.002], [-0.002, 0.86, 0], [0.001, 1, 0]], fms = [];
    for (let n = 0, tries = 0; n < cfg.nFne && tries < cfg.nFne * 20; tries++) {
      const x = (R() * 2 - 1) * 0.98, z = (R() * 2 - 1) * 0.98; if (C.papAt(x, z) > C.cfg.hp * 0.15) continue;
      const y0 = C.ysp(x, z) + 0.03, y1 = C.gB(x, z) - 0.003; fms.push(compose(v3(x, y0, z), qY(R() * TAU), v3(1, y1 - y0, 1))); n++;
    }
    addM("nv.fne", toGeo(T, tube(fp, 0.0013, null, hi ? 18 : 10, 4)), SKIN_MAT.fne, { ms: fms, level: 2, grp: "nv", noCap: true, S: { qv: "epi", noFind: true, qx: ["ep.cor", "ep.luc", "ep.gra", "ep.spi", "ep.bas", "de.pap"] } });
    // Мейсснерийн биецэг: хүрэлцэхүйн хөхлөгийн дотор
    const mms = [];
    for (const p of C.pap) { if (!p.M || Math.abs(p.x) > B + 0.03 || Math.abs(p.z) > B + 0.03) continue; const r = Math.min(p.rx, p.rz) * 0.45, ry = p.h * 0.35; mms.push(compose(v3(p.x, C.dejB(p.x, p.z) + p.h * 0.5, p.z), qY(R() * TAU), v3(r, ry, r))); }
    if (mms.length) addM("rc.mei", toGeo(T, wob(latheMD([[0, -1], [0.45, -0.9], [0.8, -0.6], [1, -0.15], [0.98, 0.3], [0.8, 0.65], [0.45, 0.92], [0, 1]], hi ? 18 : 8), 0.06, 19, 2)), SKIN_MAT.mei, { ms: mms, level: 2, grp: "rc", S: { qv: "dej", host: "de.pap", noFind: !C.thin ? false : true, qx: ["ep.cor", "ep.luc", "ep.gra", "ep.spi", "ep.bas"] } });
  }

  /* ---- эсүүд: меланоцит, Лангергансын, Меркелийн эс, фибробласт (instancing) ---- */
  function dendritic(body, n, up, len, seed) {
    const d = blobMD(T, W.BGU, body, hi ? 1 : 0, seed, 0.15, [1.15, 0.8, 1.15], 2.5), R = rng(seed);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + R() * 0.5, e = up * (0.6 + R() * 0.4), dx = Math.cos(a), dz = Math.sin(a), L2 = len * (0.7 + R() * 0.5);
      const pts = [[0, 0, 0], [dx * L2 * 0.35, e * L2 * 0.3, dz * L2 * 0.35], [dx * L2 * 0.7 + (R() - 0.5) * 0.004, e * L2 * 0.65, dz * L2 * 0.7], [dx * L2, e * L2, dz * L2]];
      mdAdd(d, tube(pts, (t) => lerp(0.0016, 0.0005, t), null, hi ? 4 : 3, hi ? 4 : 3));
    }
    return d;
  }
  function addCells() {
    const cfg = C.cfg, R = rng(C.thin ? 91 : 97), sc = (s) => v3(s, s, s), rnd = () => (R() * 2 - 1) * 0.985;
    const place = (n, fy, rot) => { const out = []; for (let i = 0; i < n; i++) { const x = rnd(), z = rnd(); out.push(compose(v3(x, fy(x, z), z), rot ? rot() : qY(R() * TAU), sc(0.85 + R() * 0.3))); } return out; };
    const k = hi ? 1 : 0.45, eps = ["ep.cor", "ep.luc", "ep.gra", "ep.spi"];
    addM("cel.mel", toGeo(T, dendritic(0.0045, 4, 0.75, 0.024, 3)), SKIN_MAT.mel, { ms: place(Math.round(cfg.nMel * k), (x, z) => lerp(C.dej(x, z), C.bT(x, z), 0.45)), level: 2, grp: "cel", S: { qv: "epi", host: "ep.bas", noFind: true, qx: eps } });
    addM("cel.lan", toGeo(T, dendritic(0.0045, 6, 0.15, 0.022, 5)), SKIN_MAT.lan, { ms: place(Math.round(cfg.nLan * k), (x, z) => lerp(C.bT(x, z), C.gB(x, z), 0.3 + R() * 0.4)), level: 2, grp: "cel", S: { qv: "epi", host: "ep.spi", noFind: true, qx: ["ep.cor", "ep.luc", "ep.gra", "ep.spi"] } });
    const mk = blobMD(T, W.BGU, 0.005, 1, 7, 0.1, [1.1, 0.8, 1.1]); mdAdd(mk, blobMD(T, W.BGU, 0.0068, 1, 9, 0.05, [1, 0.2, 1]), M4().makeTranslation(0, -0.0052, 0));
    addM("cel.mrk", toGeo(T, mk), SKIN_MAT.mrk, { ms: place(Math.round(cfg.nMrk * k), (x, z) => C.dej(x, z) + 0.0065), level: 2, grp: "cel", S: { qv: "epi", host: "ep.bas", noFind: true, qx: ["ep.cor", "ep.luc", "ep.gra", "ep.spi", "ep.bas"] } });
    const tilt = () => new T.Quaternion().setFromEuler(new T.Euler((R() - 0.5) * 0.5, R() * TAU, (R() - 0.5) * 0.5));
    addM("cel.fib", toGeo(T, blobMD(T, W.BGU, 0.004, 1, 11, 0.12, [3.6, 0.55, 0.9])), SKIN_MAT.fib, { ms: place(Math.round(cfg.nFib * k), (x, z) => (R() < 0.6 ? lerp(C.pB(x, z), C.dejB(x, z), 0.15 + R() * 0.7) : lerp(C.rB(x, z), C.pB(x, z), 0.55 + R() * 0.4)), tilt), level: 2, grp: "cel", S: { qv: "epi", host: "de.pap", noFind: true, qx: ["ep.cor", "ep.luc", "ep.gra", "ep.spi", "ep.bas", "de.pap"] } });
  }

  /* ---- ойртох хүрээ (жижиг / олон хувилбартай бүтцэд төлөөлөх хэсэг) ---- */
  function focusSetup() {
    const th = C.thin, ep = (k, x) => { const S = W.S.get(k); if (!S || !S.lay) return; const Ly = S.lay, t = Math.max(0.004, Ly.top(x, zf) - Ly.bot(x, zf)), y = (Ly.top(x, zf) + Ly.bot(x, zf)) / 2; S.focus = { c: [x, y, zf], h: [Math.max(th ? 0.1 : 0.3, t * 6), Math.max(th ? 0.04 : 0.15, t * 2.2), 0.01] }; };
    for (const Ly of C.lay) ep(Ly.k, Ly.k.startsWith("ep") || Ly.k === "de.pap" ? -0.42 : -0.3);
    // i — эхэлж шалгах хувилбар. Урд зүсэлтийн нүүрээр огтлогдсон (зүсэлтэд харагдах) хувилбарыг илүүд үзнэ; тийм нь байхгүй бол
    // зүсэлтийн ард бүтнээрээ үлдсэн эхний хувилбар. Зүсэлтэд бараг бүрэн тайрагдаж нимгэн хавтгай л үлдсэн хувилбарыг тооцохгүй.
    // Бүгд тайрагдсан бол S.focus = null (W.boxOf бүтэн InstancedMesh-ийн тайралтын хүрээг авна).
    // occ — эргүүлсэн хувилбарт оройгоор нь нарийн хүрээ бодож, зүсэлтийн ард далд үлдсэн үед түүнийг халхлах давхаргууд
    // (S.qx болж, W.expose / шалгалт тэдгээрийг тунгалаг болгоно; S.buried — W.focus мөн ил гаргана).
    const box = (k, i, pad, occ) => {
      const S = W.S.get(k); if (!S) return; const m = S.mesh, g = m.geometry; if (!g.boundingBox) g.computeBoundingBox();
      const n = m.isInstancedMesh ? m.count : 1, a = M4(), pos = g.attributes.position, p = v3(), thr = 0.02; let cut = null, deep = null;
      for (let j = 0; j < n && !cut; j++) {
        let t = g.boundingBox.clone();
        if (m.isInstancedMesh) { m.getMatrixAt((i + j) % n, a); if (occ) { t.makeEmpty(); for (let v = 0; v < pos.count; v++) t.expandByPoint(p.fromBufferAttribute(pos, v).applyMatrix4(a)); } else t.applyMatrix4(a); }
        const z1 = t.max.z; t.intersect(W.clipBox);
        if (t.isEmpty() || t.max.z - t.min.z <= thr) continue;
        if (z1 > zf + thr) cut = t; else if (!deep) deep = t;
      }
      const b = cut || deep; S.dir = [0.08, 0.1, 1]; S.buried = !cut && !!deep && !!occ; if (occ) S.qx = S.buried ? occ.slice() : undefined;
      if (!b) { S.focus = null; S.at = null; return; }
      const c = b.getCenter(v3()), s = b.getSize(v3()); S.focus = { c: [c.x, c.y, c.z], h: [s.x / 2 + pad, s.y / 2 + pad, Math.max(0.01, s.z / 2)] };
    };
    for (const k of ["hf.ct", "hf.ors", "hf.mx", "hf.irs", "hf.sh", "hf.dp", "hf.seb", "hf.ap"]) box(k, 0, 0.02);
    box("rc.pac", 0, 0.05, ["hy.fat"]);
    // үс, хөлсний нүхнээс зайтай хувилбарыг сонгоно (камерын харах шугамд үсний иш саад болохгүй)
    const avoid = C.cfg.hair.map(([x, z]) => [x, z, 0.3]).concat((C.glands || []).map((g) => [g.pore[0], g.pore[2], 0.12]));
    const near = (k, pt, h, dir) => { const S = W.S.get(k); if (!S) return; const m = S.mesh, a = M4(), p = v3(), q = v3(...pt); let best = null, bd = Infinity; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, a); p.setFromMatrixPosition(a); if (p.z > zf - 0.03 || avoid.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r)) continue; const d = p.distanceToSquared(q); if (d < bd) { bd = d; best = p.clone(); } } if (best) { S.focus = { c: [best.x, best.y, best.z], h: [h, h, h] }; S.dir = dir; S.at = best; } else { S.focus = null; S.at = null; } };
    const up = [0.35, 0.8, 1], zq = Math.min(0.85, zf - 0.12);
    near("cel.mel", [-0.55, 0, zq], 0.03, up); near("cel.lan", [-0.62, 0, zq], 0.03, up); near("cel.mrk", [-0.5, 0, zq - 0.05], 0.025, up); near("cel.fib", [-0.6, -0.2, zq], 0.03, up);
    near("va.cap", [-0.55, 0, zq], th ? 0.06 : 0.12, up); near("rc.mei", [-0.5, 0, zq], th ? 0.07 : 0.13, up); near("nv.fne", [-0.6, 0, zq - 0.05], th ? 0.08 : 0.2, up);
    const side = (k, y, z, h) => { const S = W.S.get(k); if (S) { S.focus = { c: [B, y, z], h: [0.01, h, h] }; S.dir = [1, 0.25, 0.3]; } };
    side("va.art", C.yD + 0.02, 0.6, 0.12); side("va.vn", C.yD, 0.4, 0.14); side("va.bld", C.yD + 0.02, 0.6, 0.1); side("nv.tr", th ? -1.33 : -1.85, 0.72, 0.1);
    const ysp = C.ysp(B, 0.25); side("va.sub", ysp, 0.3, 0.1); side("va.subv", ysp, 0.3, 0.1); side("nv.br", ysp + 0.03, 0.5, 0.12);
    const g = C.glands[0]; if (g) { const S1 = W.S.get("sw.sec"), S2 = W.S.get("sw.duc"); S1.focus = { c: [g.c[0], g.c[1], 1.0], h: [0.22, 0.2, 0.01] }; S1.dir = [0.1, 0.1, 1]; const yt = C.dejB(g.pore[0], g.pore[2]); S2.focus = { c: [g.pore[0], (g.c[1] + 0.06 + g.pore[1]) / 2, 1.0], h: [0.12, (g.pore[1] - g.c[1]) / 2, 0.01] }; S2.dir = [0.1, 0.1, 1]; void yt; }
  }

  /* ---- шошго ---- */
  const FZ = [];
  function addLabels() {
    FZ.length = 0;
    const th = C.thin, E = th ? 0.1 : 0.56;
    const ov = { near: th ? 2.4 : 3.2, far: 90, px: 13, prio: 6 }, mid = { near: 0, far: th ? 2.4 : 3.4, px: 12, prio: 4 }, cl = { near: 0, far: th ? 0.95 : 2.6, px: 12, prio: 5 };
    // урд нүүрийг дагах шошго (зүсэлт шилжихэд дагана)
    const fl = (txt, k, x, fy, off, q) => { const l = W.lab(txt, [x, fy(x, zf), zf], Object.assign({ k, off, nrm: [0, 0, 1] }, q)); l.fx = x; l.fy = fy; FZ.push(l); return l; };
    fl("Эпидермис", "ep.spi", -0.82, (x, z) => C.surf(x, z), [-0.1, 0.32, 0], ov);
    fl("Дерма", "de.ret", -0.9, (x, z) => (C.pB(x, z) + C.rB(x, z)) / 2, [-0.4, 0, 0], ov);
    fl("Арьсан доорх эд", "hy.fat", -0.9, (x, z) => (C.rB(x, z) + C.hB()) / 2, [-0.4, 0, 0], ov);
    fl("Хөхлөг давхарга", "de.pap", -0.6, (x, z) => (C.dejB(x, z) + C.pB(x, z)) / 2, [-(th ? 0.12 : 0.3), -(th ? 0.03 : 0.08), 0], mid);
    fl("Торлог давхарга", "de.ret", -0.6, (x, z) => (C.pB(x, z) + C.rB(x, z)) / 2, [-0.25, 0, 0], mid);
    // эпидермисийн давхаргууд: шошгыг босоо жигд эгнүүлж, шугамаар заана
    const epi = C.lay.filter((Ly) => Ly.k.startsWith("ep.")), n = epi.length, xa = -0.42, gap = th ? 0.017 : 0.085, yc = (C.surf(xa, zf) + C.dejB(xa, zf)) / 2;
    epi.forEach((Ly, i) => { const ya = (Ly.top(xa, zf) + Ly.bot(xa, zf)) / 2, yl = yc + ((n - 1) / 2 - i) * gap; fl(SKIN_INFO[Ly.k][0], Ly.k, xa, (x, z) => (Ly.top(x, z) + Ly.bot(x, z)) / 2, [-(th ? 0.07 : 0.3), yl - ya, 0], cl); });
    // үсний уутанцар (урд нүүрэнд хагаслагдсан)
    if (C.hair) {
      const m = C.hair.ms[0], lp = (x, y) => v3(x, y, 0).applyMatrix4(m).toArray();
      W.lab("Үсний уутанцар", lp(-0.1, 0.75), { k: "hf.ors", nrm: [0, 0, 1], off: [-0.42, 0.05, 0], ...ov });
      W.lab("Өөхний булчирхай", lp(0.22, 1.2), { k: "hf.seb", nrm: [0, 0, 1], off: [0.34, 0.22, 0], ...ov });
      W.lab("Үс босгогч булчин", lp(0.36, 1.2), { k: "hf.ap", nrm: [0, 0, 1], off: [0.42, -0.1, 0], ...ov });
      W.lab("Үсний иш", lp(0, C.hair.Lf + 0.3), { k: "hf.sh", nrm: [0, 0, 1], off: [0.25, 0.1, 0], ...ov });
      W.lab("Гадаад үндэсний бүрээс", lp(-0.09, 0.8), { k: "hf.ors", nrm: [0, 0, 1], off: [-0.16, 0.05, 0], ...mid });
      W.lab("Дотоод үндэсний бүрээс", lp(-0.046, 0.62), { k: "hf.irs", nrm: [0, 0, 1], off: [-0.2, -0.02, 0], ...mid });
      W.lab("Холбогч эдийн бүрээс", lp(-0.107, 0.5), { k: "hf.ct", nrm: [0, 0, 1], off: [-0.18, -0.08, 0], ...mid });
      W.lab("Үсний иш (үндэс)", lp(0, 0.95), { k: "hf.sh", nrm: [0, 0, 1], off: [0.14, 0.06, 0], ...mid });
      W.lab("Үсний булцуу (матрикс)", lp(0.12, 0.24), { k: "hf.mx", nrm: [0, 0, 1], off: [0.2, -0.02, 0], ...mid });
      W.lab("Үсний хөхлөг", lp(0, 0.1), { k: "hf.dp", nrm: [0, 0, 1], off: [0.16, -0.14, 0], ...mid });
      W.lab("Товгор (bulge) — үүдэл эс", lp(0.1, 0.97), { k: "hf.ors", nrm: [0, 0, 1], off: [0.2, -0.14, 0], near: 0, far: 1.6, px: 11, prio: 2 });
      W.lab("Өөхний булчирхайн цорго", lp(0.1, 1.37), { k: "hf.seb", nrm: [0, 0, 1], off: [0.12, 0.1, 0], near: 0, far: 1.4, px: 11, prio: 2 });
    }
    const g = C.glands[0];
    if (g) {
      W.lab("Хөлсний булчирхай", [g.c[0], g.c[1], 1.0], { k: "sw.sec", nrm: [0, 0, 1], off: [0.38, -0.2, 0], ...ov });
      W.lab("Шүүрлийн хэсэг (ороомог)", [g.c[0], g.c[1] - 0.04, 1.0], { k: "sw.sec", nrm: [0, 0, 1], off: [0.22, -0.12, 0], ...mid });
      const yd = lerp(g.c[1], g.pore[1], 0.55);
      W.lab("Хөлсний цорго", [g.pore[0] + (th ? 0 : 0), yd, 1.0], { k: "sw.duc", nrm: [0, 0, 1], off: [0.18, 0.05, 0], ...mid });
      W.lab("Хөлсний нүх", g.pore, { k: "sw.duc", nrm: [0, 0, 1], off: [0.05, th ? 0.06 : 0.12, 0], near: 0, far: th ? 1.2 : 2.6, px: 11, prio: 3 });
    }
    const pm = W.S.get("rc.pac"); if (pm) { const a = M4(); pm.mesh.getMatrixAt(0, a); const p = v3().setFromMatrixPosition(a); W.lab("Пачинийн биецэг", p.toArray(), { k: "rc.pac", nrm: [0, 0, 1], off: [0.05, -0.42, 0], ...ov }); W.lab("Пачинийн биецэг (ялтас)", p.toArray(), { k: "rc.pac", nrm: [0, 0, 1], off: [0.1, -0.3, 0], ...mid }); }
    W.lab("Артери", [B, C.yD + 0.02, 0.6], { k: "va.art", nrm: [1, 0, 0], off: [0.3, 0.16, 0], ...ov });
    W.lab("Вен", [B, C.yD, 0.4], { k: "va.vn", nrm: [1, 0, 0], off: [0.3, -0.12, 0], ...ov });
    W.lab("Мэдрэл", [B, th ? -1.33 : -1.85, 0.72], { k: "nv.tr", nrm: [1, 0, 0], off: [0.3, 0.3, 0], ...ov });
    W.lab("Хөхлөг доорх судасны сүлжээ", [B, C.ysp(B, 0.25), 0.25], { k: "va.sub", nrm: [1, 0, 0], off: [0.2, 0.08, 0], ...mid });
    const mp = C.pap.filter((p) => p.M && Math.abs(p.z - zf) < 0.035 && Math.abs(p.x) < 0.8).sort((a, b) => Math.abs(a.x + 0.2) - Math.abs(b.x + 0.2))[0];
    if (mp) W.lab("Мейсснерийн биецэг", [mp.x, C.dejB(mp.x, mp.z) + mp.h * 0.5, mp.z], { k: "rc.mei", nrm: [0, 0, 1], off: [0.03, th ? 0.07 : 0.2, 0], near: 0, far: th ? 0.9 : 2.2, px: 11, prio: 3 });
    if (!th) W.lab("Хурууны хээний ирмэг (crista cutis)", [0.3, C.surf(0.3, 0.2), 0.2], { nrm: [0, 1, 0], off: [0, 0.22, 0], near: 0.6, far: 9, px: 12, prio: 3 });
  }
  function followFront() { for (const l of FZ) l.a.position.set(l.fx, l.fy(l.fx, zf), zf); }

  /* ---- харагдац, жагсаалт ---- */
  function setViews() {
    const th = C.thin, E = th ? 0.1 : 0.56, yb = C.cfg.hB, g = C.glands[0], list = [
      { k: "all", n: "Ерөнхий", dir: [0.62, 0.48, 1], c: [0, yb / 2 + 0.08, 0], h: [1.02, -yb / 2 + 0.12, 1.02], m: 0.92 },
      { k: "epi", n: "Эпидермис (ойроос)", dir: [0.14, 0.1, 1], c: [-0.47, -E * 0.55, zf], h: th ? [0.17, 0.075, 0.01] : [0.5, 0.34, 0.01], m: 0.92 },
      { k: "dej", n: "Дермийн хөхлөг (дээрээс)", dir: [0.3, 1, 0.65], c: [0.25, -E, Math.min(zf, 0.6)], h: [0.32, 0.05, 0.32] },
    ];
    if (C.hair) { const m = C.hair.ms[0], c = v3(0.12, 0.85, 0).applyMatrix4(m), cb = v3(0, 0.2, 0).applyMatrix4(m); list.push({ k: "hair", n: "Үсний уутанцар", dir: [0.06, 0.08, 1], c: [c.x, c.y, 1.0], h: [0.55, 0.82, 0.01] }, { k: "bulb", n: "Үсний булцуу", dir: [0.06, 0.08, 1], c: [cb.x, cb.y, 1.0], h: [0.2, 0.2, 0.01] }); }
    if (g) list.push({ k: "gland", n: "Хөлсний булчирхай", dir: [0.1, 0.08, 1], c: [g.c[0], g.c[1], 1.0], h: [0.22, 0.2, 0.01] });
    list.push({ k: "vasc", n: "Судас, мэдрэл (хажуугаас)", dir: [1, 0.22, 0.3], c: [B, C.yD + (th ? 0.5 : 0.7), 0.1], h: [0.01, th ? 0.75 : 1.0, 0.95] },
      { k: "hypo", n: "Арьсан доорх эд", dir: [0.3, 0.12, 1], c: [0, (C.cfg.rB + yb) / 2, 1.0], h: [1.0, (C.cfg.rB - yb) / 2 + 0.05, 0.01] },
      { k: "top", n: th ? "Арьсны гадаргуу" : "Хээ ба хөлсний нүх", dir: [0.2, 1, 0.6], c: [0.1, 0, 0.35], h: [th ? 0.6 : 0.5, 0.04, th ? 0.6 : 0.5] });
    W.views(list);
  }
  const HF = ["hf.ct", "hf.ors", "hf.mx", "hf.irs", "hf.sh", "hf.dp", "hf.seb", "hf.ap"], VA = ["va.art", "va.vn", "va.bld", "va.sub", "va.subv", "va.cap"], NV = ["nv.tr", "nv.br", "nv.fne", "rc.mei", "rc.pac"], CE = ["cel.mel", "cel.lan", "cel.mrk", "cel.fib"];
  function setLegend() {
    const it = C.lay.map((Ly) => ({ k: Ly.k, n: SKIN_INFO[Ly.k][0], c: SKIN_MAT[Ly.m].c1 }));
    if (C.hair) it.push({ k: "g.hf", n: "Үсний уутанцар", c: SKIN_MAT.ct.c1, ks: HF });
    it.push({ k: "g.sw", n: "Хөлсний булчирхай", c: SKIN_MAT.sws.c1, ks: ["sw.sec", "sw.duc"] }, { k: "g.va", n: "Судас", c: SKIN_MAT.art.c1, ks: VA }, { k: "g.nv", n: "Мэдрэл, рецептор", c: SKIN_MAT.nv.c1, ks: NV }, { k: "g.ce", n: "Тусгай эсүүд", c: SKIN_MAT.fib.c1, ks: CE });
    W.legend(it, "Давхарга, бүтэц");
  }

  /* ---- давхаргын төлөв: хуулалт, рентген, гараар (жагсаалт) ---- */
  const layIdx = (k) => C.lay.findIndex((l) => l.k === k);
  function setL(k, want, lift, anim) {
    const S = W.S.get(k); if (!S) return;
    const hid = S.fading ? !!S.fadeOut : S.state === 2;
    if (anim && want === 2 && !hid) W.fadeTo(k, false, lift);
    else if (anim && want !== 2 && hid) W.fadeTo(k, true, lift);
    else if (!S.fading) W.state(k, want);
  }
  function applyLayers(anim) {
    if (!C) return;
    W.xray = xray; W.x0 = xray ? C.lay.map((l) => l.k) : null;
    C.lay.forEach((Ly, i) => setL(Ly.k, i < peel ? 2 : xray ? 1 : ovr[Ly.k] ?? 0, Ly.lift, anim));
    for (const S of W.list) { if (S.lay) continue; const hi2 = S.host ? layIdx(S.host) : -1; setL(S.key, hi2 >= 0 && hi2 < peel ? 2 : ovr[S.key] ?? 0, 0.02, anim); }
    W.syncLegend(); updBottoms();
  }
  W.onLayer = (keys, st) => { for (const k of keys) ovr[k] = st; };
  // дотор талын бүтцийг жагсаалтаас сонгоход: дээрх давхаргуудыг тунгалаг болгож, хуулсан эзэн давхаргыг буцаана
  W.expose = (key) => {
    const S = W.S.get(key); if (!S || S.lay || !C) return;
    const hi2 = S.host ? layIdx(S.host) : -1; if (hi2 >= 0 && hi2 < peel) setPeel(hi2, false);
    delete ovr[key]; for (const k of (S.qx || []).concat(S.host ? [S.host] : [])) if (ovr[k] !== 2 && W.S.get(k)) ovr[k] = 1;
    applyLayers(true);
  };
  // зүсэлтийн ард далд үлдсэн хувилбар руу ойртоход (картын «Ойртож харах») халхлах давхаргыг тунгалаг болгоно; шалгалтад prepQuiz хариуцна
  const focus0 = W.focus;
  W.focus = (key) => { const S = W.S.get(key); if (S && S.buried && !(W.quiz && W.quiz.on)) W.expose(key); focus0(key); };
  function setPeel(n, anim = true) {
    if (!C) return; n = clamp(Math.round(fin(n, 0)), 0, C.lay.length - 1);
    if (n === peel && !anim) return; peel = n; for (const Ly of C.lay.slice(0, n)) delete ovr[Ly.k];
    applyLayers(anim); if (X.p.peel !== n) X.setParam("peel", n);
    if (n >= C.lay.filter((l) => l.k.startsWith("ep.")).length) X.step(2);
    X.act("unpeel", { disabled: n === 0 }); X.act("peel", { disabled: n >= C.lay.length - 1 });
  }
  function setFront(um) { zf = B - clamp(fin(um, 0), 0, 1800) / 1000; W.plane(2, [0, 0, -1], zf); W.clipBox.max.z = zf; if (C) { followFront(); focusSetup(); setViews(); } }
  function setDepth(um) { depth = clamp(fin(um, 0), 0, 3200); W.plane(4, [0, -1, 0], -depth / 1000, depth > 0); if (depth > 0) { depthSeen.add(Math.round(depth / 150)); if (depthSeen.size >= 3) X.step(4); } }

  /* ---- барих ---- */
  function build(k) {
    const t0 = performance.now();
    W.clear(); kind = k === "thick" ? "thick" : "thin"; C = surfaces(SKIN_CFG[kind], kind === "thin");
    addSlabs(); addHair(); addSweat(); addVessels(); addNerves(); addCells();
    // нэг бүтэц — хоёр өнгө (артериол ба венул): венул дээр дарахад «хөхлөг доорх сүлжээ»
    const sv = W.S.get("va.subv"), sa = W.S.get("va.sub"); if (sv && sa) { sv.mesh.userData.pick = "va.sub"; if (sv.cap) sv.cap.userData.pick = "va.sub"; sa.link = ["va.subv"]; }
    W.plane(0, [-1, 0, 0], B); W.plane(1, [1, 0, 0], B); W.plane(3, [0, 0, 1], B); setFront(fin(P.front, 0)); setDepth(fin(P.depth, 0));
    W.recut(true);
    addLabels(); followFront(); focusSetup(); setViews(); setLegend();
    paramMax(PEEL_P, C.lay.length - 1); peel = clamp(Math.round(fin(P.peel, 0)), 0, C.lay.length - 1); xray = !!P.xray; applyLayers(false); if (fin(P.peel, 0) !== peel) X.setParam("peel", peel);
    X.act("unpeel", { disabled: peel === 0 }); X.act("peel", { disabled: peel >= C.lay.length - 1 });
    W.buildMs = performance.now() - t0; built = true;
    W.reveal();
  }
  const POOL = () => Object.keys(SKIN_INFO).filter((k) => W.S.get(k));
  W.prepQuiz = (k, type) => {
    const S = W.S.get(k); if (!S) return;
    const gh = new Set((S.qx || []).concat(S.host ? [S.host] : []));
    C.lay.forEach((Ly) => { const L2 = W.S.get(Ly.k); if (L2 && !L2.fading) W.state(Ly.k, gh.has(Ly.k) ? 1 : 0); });
    // «Энэ юу вэ?» асуултад зөвхөн асуусан бүтэц тод, бусад дотоод бүтэц тунгалаг; «ол» асуултад бүгд тод
    const keep = new Set([k].concat(S.link || []));
    for (const S2 of W.list) { if (S2.lay || S2.fading) continue; const want = type === "name" && !keep.has(S2.key) ? 1 : 0; if (S2.state !== want) W.state(S2.key, want); }
    W.syncLegend(); updBottoms();
    if (type === "find") W.fly(S.qv || "all", 0.9);
  };
  W.onQuiz = (on) => { qOn = on; if (!on) applyLayers(false); };
  W.step = (what, v) => {
    if (what === "pick") { X.step(0); if (/^ep\./.test(v)) { picked.add(v); if (picked.size >= 4) X.step(1); } }
    else if (what === "quiz" && v >= 70) X.step(6);
  };
  function startQuiz() {
    for (const [k, v] of [["peel", 0], ["front", 0], ["depth", 0], ["xray", false]]) if (X.p[k] !== v) X.setParam(k, v);
    peel = 0; xray = false; ovr = {}; setFront(0); setDepth(0); applyLayers(false);
    W.quiz.start(POOL());
  }

  const PART_OPTS = [["", "— бүтэц сонгох —"]].concat(Object.keys(SKIN_INFO).map((k) => [k, SKIN_INFO[k][0]]));
  const PEEL_P = { k: "peel", n: "Хуулсан давхарга (дээрээс)", min: 0, max: 7, step: 1, v: 0 }; // max — арьсны төрлөөр (build)
  return {
    title: "Арьсны бичил бүтэц: эпидермис, дерма, арьсан доорх эд, дайвар эрхтэн (3D)",
    goal: "Арьсны бодит харьцаатай 3D блок дээр <b>эпидермисийн давхаргууд</b>, <b>дермийн хөхлөг ба торлог давхарга</b>, <b>арьсан доорх эд</b>, үсний уутанцар, өөхний ба хөлсний булчирхай, судасны сүлжээ, мэдрэлийн төгсгөл ба рецепторын байрлал, хэмжээг танин мэдэж; <b>нимгэн ба зузаан арьсыг</b> харьцуулж, бүтцийг «Шалгах» горимоор олж, нэрлэж бататгах.",
    kit: ["Нимгэн (үстэй) ба зузаан (алга, ул) арьсны 2 × 2 мм 3D блок — давхаргын зузаан бодит харьцаагаар", "Давхарга хуулах, тунгалаг болгох, урд ба хэвтээ зүсэлт", "Огтлолын нүүрэнд эс, цөм, ширхэг, өөхний эсийн гистологийн дүрслэл", "Томруулгад дагах масштабын шугам (мм, мкм)", "«Шалгах» горим: 10 асуулт, оноо, цуврал, алдаа"],
    theory: "<p><b>Арьс</b> (cutis) = <b>эпидермис</b> (олон давхар хавтгай эвэршдэг хучуур эд, эктодермээс) + <b>дерма</b> (холбогч эд, мезодермээс); доор нь <b>арьсан доорх эд</b> (hypodermis). Биеийн жингийн ≈ 15 %, талбай ≈ 1.8 м².</p>" +
      "<p><b>Эпидермисийн давхаргууд</b> (доороос дээш): суурь → өргөст → мөхлөгт → гялгар (зөвхөн зузаан арьсанд) → эвэрлэг. Кератиноцит суурь давхаргад хуваагдаж, ≈ 4 долоо хоногт гадаргуу руу шилжин эвэршинэ. Бусад эс: <b>меланоцит</b> (пигмент), <b>Лангергансын эс</b> (антиген танилцуулах), <b>Меркелийн эс</b> (хүрэлцэх мэдрэмж).</p>" +
      "<p><b>Нимгэн ба зузаан арьс.</b> Зузаан (алга, ул): эпидермис 0.4–1.5 мм, эвэрлэг давхарга зузаан, гялгар давхаргатай, үс ба өөхний булчирхайгүй, хөлсний булчирхай олон, хурууны хээний ирмэгтэй. Нимгэн (биеийн бусад хэсэг): эпидермис 75–150 мкм, үс, өөхний булчирхайтай.</p>" +
      "<p><b>Дерма:</b> хөхлөг давхарга (сул холбогч эд, хялгасан судасны гогцоо, Мейсснерийн биецэг) ба торлог давхарга (нягт жигд бус холбогч эд, коллаген I). Дерм–эпидермисийн хил (суурь мембран, гемидесмосом, VII хэвийн коллагены бэхлэгч ширхэг) нь хөхлөг ба эпидермисийн ирмэгийн шүдлэлтээр бэхжинэ.</p>" +
      "<p><b>Судас:</b> гүн (дерм ба арьсан доорх эдийн зааг) ба хөхлөг доорх хоёр хэвтээ сүлжээг өгсөх судас холбоно; хөхлөг бүрт хялгасан судасны гогцоо. Эпидермис судасгүй — диффузиор тэжээгдэнэ.</p>" +
      "<p><b>Мэдрэхүйн төгсгөл:</b> чөлөөт төгсгөл (өвдөлт, дулаан), Меркелийн диск (удаан дасах — хэлбэр, ирмэг), Мейсснерийн биецэг (хурдан дасах — хөнгөн хүрэлт), Пачинийн биецэг (хурдан дасах — чичиргээ, гүн даралт). Руффинийн төгсгөл ба апокрин булчирхай энэ загварт ороогүй.</p>" +
      "<p><b>Дайвар эрхтэн:</b> үсний уутанцар (гадаад ба дотоод үндэсний бүрээс, булцуу, хөхлөг), өөхний булчирхай (голокрин), үс босгогч булчин (гөлгөр булчин), эккрин хөлсний булчирхай (мерокрин; дулаан зохицуулалт).</p>",
    steps: ["Бүтэц дээр дарж (товшиж) монгол ба латин нэр, үүрэг, бодит хэмжээг унших",
      "«Эпидермис (ойроос)» харагдацаар эпидермисийн дор хаяж 4 давхаргыг сонгож, эсийн хэлбэрийн өөрчлөлтийг ажиглах",
      "«Давхарга хуулах» товчоор эпидермисийг давхарга давхаргаар хуулж, дермийн хөхлөгийг дээрээс харах",
      "«Рентген» горимд үсний уутанцар, хөлсний булчирхай, судас, мэдрэлийн 3D байрлалыг ажиглах",
      "«Хэвтээ зүсэлтийн гүн»-ийг доош шилжүүлж (≥ 3 гүнд) гүн бүрт ямар бүтэц огтлогдохыг тогтоох",
      "«Арьсны төрөл»-өөр нимгэн ба зузаан арьсыг харьцуулах (эвэрлэг ба гялгар давхарга, хээ, үс)",
      "«Шалгах» горимд 70 %-иас дээш оноо авах"],
    params: [
      { k: "ty", n: "Арьсны төрөл", opts: [["thin", "Нимгэн арьс (үстэй)"], ["thick", "Зузаан арьс (алга, ул)"]], v: "thin" },
      PEEL_P,
      { k: "front", n: "Урд зүсэлтийн гүн", u: "мкм", min: 0, max: 1800, step: 10, v: 0 },
      { k: "depth", n: "Хэвтээ зүсэлтийн гүн (0 — унтраалттай)", u: "мкм", min: 0, max: 3000, step: 5, v: 0 },
      { k: "xray", n: "Рентген: давхаргуудыг тунгалаг болгох", bool: true, v: false },
      { k: "part", n: "Бүтэц сонгох (гарнаас)", opts: PART_OPTS, v: "" },
      { k: "lbl", n: "Шошго", bool: true, v: true },
    ],
    actions: [{ k: "peel", n: "Давхарга хуулах", icon: "arrow", pri: true }, { k: "unpeel", n: "Буцааж тавих", icon: "reset" }, { k: "quiz", n: "Шалгах", icon: "check" }],
    chart: null,
    view: { pos: [3, 1.6, 4.6], target: [0, -1.2, 0] },
    reset() {
      if (!built || kind !== (P.ty === "thick" ? "thick" : "thin")) build(P.ty);
      V.labels && V.labels(P.lbl !== false); W.fly("all", 0); takeFocus(W, "skin");
    },
    onParam(k, v) {
      if (k === "ty") { const was = kind; build(v); W.fly("all", 0.8); if (was && was !== kind) X.step(5); }
      else if (k === "peel") setPeel(v, true);
      else if (k === "front") setFront(v);
      else if (k === "depth") setDepth(v);
      else if (k === "xray") { xray = !!v; for (const Ly of C.lay) delete ovr[Ly.k]; applyLayers(false); if (xray) X.step(3); }
      else if (k === "lbl") V.labels && V.labels(!!v);
      else if (k === "part" && v) {
        if (W.quiz.on) W.quiz.answer(v);
        else if (W.S.get(v)) { W.expose(v); W.select(v, W.S.get(v).at || W.anchorOf(v)); W.focus(v); W.step("pick", v); }
        else X.note("Энэ бүтэц одоогийн загварт байхгүй (" + (SKIN_INFO[v] ? SKIN_INFO[v][0] : v) + ")", true);
        setTimeout(() => X.setParam("part", ""), 0);
      }
    },
    onAction(k) {
      if (k === "peel") setPeel(peel + 1);
      else if (k === "unpeel") setPeel(peel - 1);
      else if (k === "quiz") { if (W.quiz.on) W.quiz.stop(); else startQuiz(); }
    },
    tick(dt) { W.tick(Math.min(fin(dt, 0), 0.1)); },
    read() {
      if (!C) return [];
      const cfg = C.cfg, d = V.cc ? V.cc.distance : 5, cam = V.camera, fw = 2 * d * Math.tan(((cam.fov || 35) * Math.PI) / 360) * (cam.aspect || 1);
      return [["Арьсны төрөл", C.thin ? "Нимгэн (үстэй)" : "Зузаан (алга, ул)"], ["Эпидермис (ирмэгийн хэсэгт)", "≈ " + nf(cfg.Ep * 1000, 0), "мкм"], ["Эвэрлэг давхарга", "≈ " + nf(cfg.tc * 1000, 0), "мкм"],
        ["Дерма", "≈ " + nf(-cfg.rB - cfg.Ep, 2), "мм"], ["Хуулсан давхарга", peel ? C.lay.slice(0, peel).map((l) => SKIN_INFO[l.k][0]).join(", ") : "—"], ["Сонгосон бүтэц", W.sel && SKIN_INFO[W.sel] ? SKIN_INFO[W.sel][0] : "—"],
        ["Харах талбайн өргөн", fmtLen(fw * 1000)], ["Хэвтээ зүсэлт", depth > 0 ? fmtLen(depth) + " гүнд" : "унтраалттай"]];
    },
    busy: () => false,
    snap: () => ({ s: W.sel || null, q: W.quiz.snap(), o: ovr }),
    load(s) {
      if (!s || typeof s !== "object") return;
      if (s.o && typeof s.o === "object") { ovr = {}; for (const [k, v] of Object.entries(s.o)) if (W.S.get(k) && (v === 0 || v === 1 || v === 2)) ovr[k] = v; applyLayers(false); }
      if (typeof s.s === "string" && W.S.get(s.s)) W.select(s.s, W.S.get(s.s).at || W.anchorOf(s.s)); else if (s.s === null) W.select(null);
      W.quiz.load(s.q && typeof s.q === "object" ? s.q : null, POOL());
    },
    dispose() { W.dispose(); },
  };
}

/* ======================= 9. ЭС (hist.cell): баганан хучуур эс — эрхтэнцэр, эсийн араг, холбоос, мембраны молекул бүтэц ======================= */
const CELL_INFO = {
  pm: ["Плазмын мембран", "plasmalemma (membrana cellularis)", "Эсийг хүрээлсэн фосфолипидийн давхар үе: интеграл ба периферийн уураг, холестерол, гадна талдаа гликокаликс. Бодисыг сонгон нэвтрүүлж, дохио хүлээн авна; электрон микроскопт «бараан–цайвар–бараан» гурван зураас болж харагдана.", ["Зузаан ≈ 7.5–10 нм"]],
  cyt: ["Цитоплазм (цитозол)", "cytoplasma (cytosolum)", "Мембран ба цөмийн хоорондох гель төст орчин: ус, ион, фермент, чөлөөт рибосом, эсийн араг; эрхтэнцрүүд энд байрлана. Гликолиз, эсийн доторх уургийн нийлэгжилт энд явагдана.", ["Эсийн эзлэхүүний ≈ 50 %"]],
  mv: ["Микровилли", "microvilli", "Оройн гадаргуугийн хуруу хэлбэрийн цухуйлт; дотроо 20–30 актины утаслагийн цөмтэй. Шимэх гадаргууг 20–30 дахин нэмэгдүүлнэ (нарийн гэдэсний «сойзон хүрээ»).", ["Урт ≈ 1–2 мкм", "Зузаан ≈ 0.08–0.1 мкм"]],
  ne: ["Цөмийн бүрхүүл", "involucrum nucleare", "Гадна ба дотор хоёр мембран, хооронд нь цөмийн орчмын зай. Гадна мембран нь мөхлөгт эндоплазмын тортой үргэлжилж, рибосом наалддаг; дотор талдаа ламин уургийн торон давхарга (ламина).", ["Цөмийн орчмын зай ≈ 20–40 нм"]],
  npc: ["Цөмийн нүх", "complexus pori nuclearis", "Хоёр мембран нийлсэн нүх: ≈ 30 төрлийн нуклеопорин уургийн 8 тэгш хэмт цогцолбор. мРНХ ба рибосомын дэд нэгж цөмөөс гарч, NLS дохиотой уураг цөм рүү орно.", ["Диаметр ≈ 100–120 нм"]],
  np: ["Хроматин (цөмийн шүүс)", "chromatinum, nucleoplasma", "ДНХ + гистон уураг. Гетерохроматин (нягт, бараан, идэвхгүй) голдуу цөмийн захад, эухроматин (сул, цайвар — транскрипц явагдана) дотор талд.", ["Нуклеосом ≈ 11 нм", "Цөм ≈ 5–10 мкм"]],
  nl: ["Бөөмцөр", "nucleolus", "Мембрангүй нягт бүтэц: рРНХ-ийн генүүд энд транскрипцлэгдэж, рибосомын дэд нэгжүүд угсрагдана. Уураг их нийлэгжүүлдэг эсэд том, тод харагдана.", ["Диаметр ≈ 1–3 мкм"]],
  rer: ["Мөхлөгт эндоплазмын тор", "reticulum endoplasmaticum granulosum", "Гадаргуудаа рибосом наалдсан хавтгай уутнууд (цистерн). Шүүрлийн, мембраны ба лизосомын уураг нийлэгжиж, хөндийд нь нугалагдан гликозилжина. Цөмийн гадна мембрантай үргэлжилнэ.", ["Цистерний хөндий ≈ 40–70 нм"]],
  rib: ["Рибосом", "ribosoma", "рРНХ ба уургаас тогтсон хоёр дэд нэгжтэй (60S + 40S = 80S) уураг нийлэгжүүлэгч бөөм. Мөхлөгт ЭТ-д наалдсан (шүүрлийн, мембраны уураг) ба чөлөөт/полисом (цитозолын уураг) хэлбэртэй.", ["Диаметр ≈ 20–25 нм"]],
  ser: ["Гөлгөр эндоплазмын тор", "reticulum endoplasmaticum nongranulosum", "Рибосомгүй, салаалсан гуурсан сүлжээ: липид ба стероид даавар нийлэгжүүлэх, хорт бодис саармагжуулах (элэг), Ca²⁺ хадгалах (булчингийн саркоплазмын тор).", ["Гуурсны диаметр ≈ 30–60 нм"]],
  go: ["Гольджийн цогцолбор", "apparatus Golgi (complexus golgiensis)", "Муруй хавтгай 4–8 цистерний багц: cis тал ЭТ-ээс ирсэн цэврүүг хүлээн авч, medial → trans тал руу дамжуулна; trans-Гольджийн сүлжээ уургийг ангилж шүүрлийн мөхлөг, лизосом, мембран руу илгээнэ. Гликозилжилт энд гүйцэлдэнэ.", ["Цистерн ≈ 1–3 мкм өргөн"]],
  gv: ["Тээвэрлэх цэврүү", "vesiculae transportantes", "ЭТ → Гольджи (COPII), Гольджи → ЭТ (COPI), trans-сүлжээнээс (клатрин) уураг зөөх жижиг мембрант цэврүү.", ["Диаметр ≈ 50–100 нм"]],
  sg: ["Шүүрлийн мөхлөг", "granula secretoria", "Trans-Гольджийн сүлжээнээс салсан, шүүрлийн уураг (фермент, даавар) агуулсан цэврүү; эсийн оройд хуримтлагдаж, дохиогоор экзоцитоз хийнэ.", ["Диаметр ≈ 0.2–1 мкм"]],
  mito: ["Митохондри", "mitochondrion", "Хоёр мембрантай эрхтэнцэр: дотор мембраны нугалаас — крист, хөндий нь матрикс (Кребсийн цикл, өөрийн ДНХ ба рибосом). Исэлдэлтийн фосфоржилтоор АТФ нийлэгжүүлнэ.", ["Диаметр ≈ 0.5–1 мкм", "Урт ≈ 1–4 мкм"]],
  lys: ["Лизосом", "lysosoma", "Хүчиллэг (pH ≈ 4.5–5) гидролаз ферменттэй мембрант цэврүү: хуучирсан эрхтэнцэр (аутофаги), эндоцитозоор орсон бодисыг задална.", ["Диаметр ≈ 0.1–1 мкм"]],
  per: ["Пероксисом", "peroxisoma", "Каталаз ба оксидаз ферменттэй нэг мембрант цэврүү: H₂O₂ үүсгэж, задална; урт гинжит тосны хүчлийн β-исэлдэлт, хорт бодисын саармагжуулалт. Олон амьтанд кристалл төст цөмтэй.", ["Диаметр ≈ 0.2–1 мкм"]],
  cen: ["Центросом (центриолийн хос)", "centrosoma, centrioli", "Харилцан перпендикуляр хоёр центриоль (тус бүр 9 × 3 бичил гуурс) ба перицентриолын бодис. Бичил гуурсны зохион байгуулах төв; хуваагдлын үед ээрүүлийн туйл болно.", ["Центриоль ≈ 0.2 × 0.5 мкм"]],
  mt: ["Бичил гуурс (микротубул)", "microtubuli", "α/β-тубулины хөндий цилиндр: центросомоос цацарч, кинезин ба динеин моторын «зам» болно (цэврүү, эрхтэнцэр зөөх); эсийн хэлбэрийг тогтоож, хуваагдлын ээрүүл үүсгэнэ.", ["Диаметр ≈ 25 нм"]],
  act: ["Актины утаслаг (микрофиламент)", "microfilamenta (actinum)", "Хамгийн нарийн утаслаг: оройн «төгсгөлийн сүлжээ», наалдах бүсийн актины цагираг, микровиллийн цөм. Эсийн хэлбэр, хөдөлгөөн, бүсийн агшилт.", ["Диаметр ≈ 7 нм"]],
  if: ["Завсрын утаслаг (кератин)", "filamenta intermedia (keratinum)", "Хучуур эсэд кератинаас тогтсон бат бөх олсон утаслаг: десмосом ба хагас десмосомыг холбож, эдийг механик ачаалалд тэсвэртэй болгоно.", ["Диаметр ≈ 10 нм"]],
  tj: ["Битүү холбоос", "zonula occludens", "Хамгийн оройн бүс: хөрш эсийн мембраныг клаудин ба окклюдин уургийн «оёдол» утаслагаар нийлүүлж, эс хоорондын замаар бодис нэвтрэхийг хаана; мембраныг оройн ба хажуу-суурийн хэсэгт хуваана.", ["Бүсийн өндөр ≈ 0.1–0.3 мкм"]],
  za: ["Наалдах бүс", "zonula adherens", "Битүү холбоосын доор эсийг тойрсон бүс: Е-кадгерин хөрш эсийн кадгеринтай Ca²⁺-оор холбогдож, дотор талдаа катенинаар актины цагирагт бэхэлнэ.", ["Эс хоорондын зай ≈ 15–20 нм"]],
  des: ["Десмосом", "macula adherens (desmosoma)", "Товч хэлбэрийн холбоос: хоёр эсийн нягт ялтас (десмоплакин), хооронд нь десмоглеин ба десмоколлин (кадгерин); ялтаст кератин утас гогцоолон бэхэлдэг. Арьс, зүрхний булчинд олон.", ["Диаметр ≈ 0.2–0.5 мкм", "Зай ≈ 30 нм"]],
  gj: ["Завсрын холбоос (нексус)", "nexus (junctio communicans)", "Хөрш эсийн коннексонууд (6 коннексин) нийлж үүссэн суваг: ион, жижиг молекул (< 1 кДа), цахилгаан дохиог эс хооронд шууд дамжуулна (зүрх, гөлгөр булчин).", ["Суваг ≈ 1.5–2 нм", "Зай ≈ 2–4 нм"]],
  hd: ["Хагас десмосом", "hemidesmosoma", "Суурийн гадаргууд эсийг суурь ялтасны ламининд α6β4 интегринээр бэхэлдэг хагас товч; дотор талдаа завсрын утаслагтай.", ["≈ 0.2–0.5 мкм"]],
  bl: ["Суурь ялтас", "lamina basalis", "Хучуур эсийн доорх эсийн гаднах матрицын нимгэн давхарга: IV хэвийн коллаген, ламинин, перлекан. Эсийг бэхэлж, доорх холбогч эдээс тусгаарлан шүүнэ.", ["Зузаан ≈ 50–100 нм"]],
  nb: ["Хөрш хучуур эсүүд", "epitheliocyti vicini", "Нэг давхар баганан хучуур эдэд эсүүд зургаан өнцөгт призм мэт шахцалдан, хажуугийн гадаргуугаараа холбоосоор холбогдоно.", ["Эсийн өндөр ≈ 15–20 мкм"]],
  "li.head": ["Фосфолипидийн толгой (гидрофиль)", "caput phospholipidi", "Фосфат ба холин (эсвэл серин, этаноламин) агуулсан туйлт «толгой» — усны зүг (эсийн гадна орчин ба цитозол руу) харна.", ["≈ 0.8–1 нм"]],
  "li.tail": ["Тосны хүчлийн сүүл (гидрофоб)", "caudae acidorum adiposorum", "Хоёр урт нүүрсустөрөгчийн гинж мембраны голд бие бие рүүгээ харж, ус нэвтрэхгүй давхарга үүсгэнэ. Ханаагүй гинжийн «хугарал» мембраныг шингэн байлгана.", ["Гидрофоб цөм ≈ 3–4 нм"]],
  "li.chol": ["Холестерол", "cholesterolum", "Фосфолипидийн хооронд шигдсэн хатуу цагирагт стероид: мембраны шингэн чанар ба бат бөхийг тохируулна.", ["≈ 2 нм"]],
  "li.ip": ["Интеграл (трансмембран) уураг", "proteinum integrale", "Давхар үеийг нэвт гарсан уураг (α-спираль хэсгүүд): рецептор, тээвэрлэгч, фермент.", ["≈ 5–10 нм"]],
  "li.ch": ["Суваг уураг", "proteinum canaliculare", "Дотроо усан сувагтай интеграл уураг: ион (Na⁺, K⁺, Ca²⁺, Cl⁻) эсвэл усыг (аквапорин) сонгон нэвтрүүлнэ.", ["Сувгийн нарийн хэсэг ≈ 0.3–1 нм"]],
  "li.pp": ["Периферийн уураг", "proteinum periphericum", "Мембраны гадаргууд (ихэвчлэн цитозолын талд) интеграл уураг эсвэл липидийн толгойд сул холбогдсон уураг (спектрин, анкирин г.м.).", ["≈ 3–8 нм"]],
  "li.gc": ["Гликокаликс", "glycocalyx", "Гликопротеин ба гликолипидийн олигосахаридын гинжүүд — эсийн гадна талын «чихэрлэг бүрхүүл»: эс таних, наалдах, хамгаалах.", ["Зузаан ≈ 10–50 нм"]],
};
const CELL_MAT = {
  pm: { pat: 0, c1: "#f2c4d2", c2: "#d79ab0", s: 0.9, k: [0.35, 0, 0, 0], rim: "#fff2f6", rimK: 0.32 },
  cyt: { pat: 0, c1: "#f4e6f0", c2: "#cdb0c8", s: 0.16, k: [0.55, 0, 0, 0] },
  nb: { pat: 0, c1: "#f0cad6", c2: "#d6a9bb", s: 0.25, k: [0.45, 0, 0, 0], ghost: 0.09, rim: "#fff0f6" },
  ne: { pat: 0, c1: "#9d7ccc", c2: "#6b4b9a", s: 0.45, k: [0.4, 0, 0, 0], rim: "#efe4ff", rimK: 0.3 },
  np: { pat: 0, c1: "#c9b0e6", c2: "#4a2a78", s: 0.3, k: [0.95, 0, 0, 0] },
  nl: { pat: 0, c1: "#5e3290", c2: "#2a0e4e", s: 0.1, k: [0.85, 0, 0, 0] },
  npc: { pat: 0, c1: "#f3d36c", c2: "#c9a33a", s: 0.05, k: [0.3, 0, 0, 0] },
  rer: { pat: 0, c1: "#86b8e6", c2: "#4f86c0", s: 0.3, k: [0.4, 0, 0, 0], rim: "#eaf4ff" },
  rib: { pat: 0, c1: "#2d3f7a", c2: "#1a2a55", s: 0.05, k: [0.2, 0, 0, 0], rimK: 0.15 },
  ser: { pat: 0, c1: "#82d0c6", c2: "#4fa79c", s: 0.2, k: [0.35, 0, 0, 0], rim: "#e6fffb" },
  go: { pat: 0, c1: "#f6c552", c2: "#d6922a", s: 0.25, k: [0.4, 0, 0, 0], rim: "#fff4cc" },
  gv: { pat: 0, c1: "#f8d982", c2: "#dca63c", s: 0.1, k: [0.3, 0, 0, 0] },
  sg: { pat: 0, c1: "#f0b65e", c2: "#c47a2a", s: 0.12, k: [0.5, 0, 0, 0], rim: "#fff0d0" },
  mito: { pat: 13, c1: "#f6bca0", c2: "#8b3a22", c3: "#cf4b31", s: 0.5, k: [0.45, 0.2, 0.15, 0.6], dir: [0, 1, 0], rim: "#ffd6c4", rimK: 0.3 },
  lys: { pat: 0, c1: "#b8638f", c2: "#561a40", s: 0.1, k: [0.85, 0, 0, 0], rim: "#ffd6ee" },
  per: { pat: 4, c1: "#c2dc72", c2: "#556f1b", c3: "#c2dc72", s: 0.3, k: [1.01, 0, 0, 0.42], k2: [1, 0.12, 1, 1] },
  cen: { pat: 0, c1: "#7fdccf", c2: "#3f9e91", s: 0.05, k: [0.3, 0, 0, 0], rim: "#e6fffb" },
  mt: { pat: 0, c1: "#7fd78a", c2: "#4ea65b", s: 0.2, k: [0.2, 0, 0, 0], rim: "#eaffea", rimK: 0.4 },
  act: { pat: 0, c1: "#f07070", c2: "#c04848", s: 0.2, k: [0.2, 0, 0, 0], rim: "#ffe0e0", rimK: 0.4 },
  if: { pat: 0, c1: "#86a2f2", c2: "#5873c8", s: 0.2, k: [0.2, 0, 0, 0], rim: "#e6ecff", rimK: 0.4 },
  tj: { pat: 0, c1: "#ffd84d", c2: "#d9a521", s: 0.05, k: [0.2, 0, 0, 0], rim: "#fff6cc", rimK: 0.5 },
  za: { pat: 0, c1: "#f39250", c2: "#c4652a", s: 0.08, k: [0.3, 0, 0, 0] },
  des: { pat: 0, c1: "#a8642f", c2: "#5e3415", s: 0.04, k: [0.5, 0, 0, 0], rim: "#ffd9b8" },
  gj: { pat: 0, c1: "#52cdf2", c2: "#2a8fb8", s: 0.04, k: [0.3, 0, 0, 0], rim: "#e0f8ff", rimK: 0.4 },
  hd: { pat: 0, c1: "#b8703c", c2: "#6e3a18", s: 0.05, k: [0.4, 0, 0, 0] },
  bl: { pat: 2, c1: "#bea4d0", c2: "#7d5a98", c3: "#a888c0", s: 0.35, k: [0.7, 0.45, 0, 2.2], dir: [1, 0, 0.35] },
  head: { pat: 0, c1: "#ec6a82", c2: "#c4425c", s: 0.05, k: [0.25, 0, 0, 0], rim: "#ffe0e8", rimK: 0.3 },
  tail: { pat: 0, c1: "#f6dc86", c2: "#d6b04e", s: 0.05, k: [0.2, 0, 0, 0] },
  chol: { pat: 0, c1: "#ff9f45", c2: "#d4731c", s: 0.05, k: [0.2, 0, 0, 0] },
  ip: { pat: 0, c1: "#6a9be0", c2: "#3f6fb8", s: 0.08, k: [0.5, 0, 0, 0], rim: "#e6f0ff" },
  ch: { pat: 0, c1: "#46bfae", c2: "#24877a", s: 0.08, k: [0.5, 0, 0, 0], rim: "#e0fff9" },
  pp: { pat: 0, c1: "#ab88e6", c2: "#7552b8", s: 0.08, k: [0.5, 0, 0, 0] },
  gc: { pat: 0, c1: "#6cc96f", c2: "#3e9a43", s: 0.05, k: [0.3, 0, 0, 0] },
  vis: { pat: 0, c1: "#b6ff7a", c2: "#7fd94a", s: 0.1, k: [0.2, 0, 0, 0], rim: "#f4ffe0", rimK: 0.9, k0: 0.7 },
};
// хаалттай профилийн эргэлтийн бие (цагираг): prof [[r, y], …] нь (r, y) хавтгайд цагийн зүүний эсрэг — сүүлийн цэг эхнийхтэй холбогдоно
function ringLatheMD(prof, rad) {
  const d = md(), n = prof.length;
  for (const [r, y] of prof) for (let j = 0; j < rad; j++) { const a = (j / rad) * TAU; d.p.push(Math.cos(a) * r, y, Math.sin(a) * r); }
  for (let k = 0; k < n; k++) { const k1 = (k + 1) % n; for (let j = 0; j < rad; j++) { const j1 = (j + 1) % rad, a0 = k * rad + j, a1 = k * rad + j1, b0 = k1 * rad + j, b1 = k1 * rad + j1; d.i.push(a0, b0, a1, a1, b0, b1); } }
  return d;
}
const volMD = (d) => { let v = 0; const p = d.p, I = d.i; for (let k = 0; k < I.length; k += 3) { const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3; v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) - p[a + 1] * (p[b] * p[c + 2] - p[b + 2] * p[c]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); } return v / 6; };
const flipMD = (d) => { for (let k = 0; k < d.i.length; k += 3) { const t = d.i[k + 1]; d.i[k + 1] = d.i[k + 2]; d.i[k + 2] = t; } return d; };
// зургаан өнцөгт призмийн хил (хавтгай тал нь θ = 0, 60°, … чиглэлд), булан бага зэрэг мохоо
const hexK = (th) => { const t = ((((th + Math.PI / 6) % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3)) - Math.PI / 6; return 1 + (1 / Math.cos(t) - 1) * 0.85; };
function prismMD(a, prof, rad) { const d = latheMD(prof, rad), p = d.p; for (let k = 0; k < p.length; k += 3) { const x = p[k], z = p[k + 2]; if (x * x + z * z < 1e-12) continue; const f = a * hexK(Math.atan2(z, x)); p[k] = x * f; p[k + 2] = z * f; } return d; }

function cellLab(X) {
  const P = X.p;
  let animOn = false;
  const W = world(X, { title: "Эс: эрхтэнцэр, холбоос, мембран", um: 1, eps: 1e-4, minD: 0.04, maxD: 140, info: CELL_INFO, onPlay: (on) => setAnim(on), zones: [{ c: [24, 10, 0], r: 5, um: 0.01, n: "× 100 томруулсан" }] });
  const V = W.V, T = W.T, hi = W.hi;
  const v3 = (x, y, z) => new T.Vector3(x, y, z), M4 = () => new T.Matrix4();
  const A = 4.4, H = 14, DM = 0.08, NC = [0, 4.3, -0.2], NR = [2.45, 3.0, 2.45], GC = [-0.3, 8.55, -0.45], CC = [1.45, 7.75, -1.05], IN = [24, 10, 0];
  const ZF = A / Math.cos(Math.PI / 6) * 0.98; // урд талын хамгийн цухуйсан цэг (z)
  W.focusDir = [0.3, 0.25, 1];
  W.clipBox = new T.Box3(v3(-40, -5, -40), v3(40, 40, 40));
  let built = false, zc = 0.4, ovr = {}, qOn = false;
  const picked = new Set(), cutSeen = new Set(), jxSeen = new Set();
  const R = rng(4242), occ = [];
  const addM = (key, d, p, o = {}) => {
    const geo = d.isBufferGeometry ? d : toGeo(T, d), set = W.mats(Object.assign({ level: o.level || 0 }, p, o.noClip ? { noClip: true } : null));
    let mesh;
    if (o.ms) { mesh = new T.InstancedMesh(geo, set.f, o.ms.length); o.ms.forEach((m, i) => mesh.setMatrixAt(i, m)); mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingSphere(); mesh.computeBoundingBox(); }
    else mesh = new T.Mesh(geo, set.f);
    if (o.noClip) mesh.userData.noClip = true;
    const S = W.add(key, mesh, { set, level: o.level || 0, grp: o.grp || "", noCap: o.noCap, parent: o.parent });
    if (o.S) Object.assign(S, o.S);
    return S;
  };
  const tube = (pts, r, seg, rad, closed) => tubeMD(T, closed ? new T.CatmullRomCurve3(pts.map((p) => v3(...p)), true, "centripetal", 0.5) : pts, typeof r === "number" ? () => r : r, null, seg, rad);
  const qUp = (n) => new T.Quaternion().setFromUnitVectors(v3(0, 1, 0), v3(...n).normalize());
  const mat = (p, q, s) => M4().compose(v3(...p), q || new T.Quaternion(), typeof s === "number" ? v3(s, s, s) : v3(...(s || [1, 1, 1])));
  // эсийн дотор эсэх (мембранаас m зайтай)
  const inside = (x, y, z, m) => { const r = Math.hypot(x, z); return y > 0.35 + m && y < H - 0.5 - m && r < (A - DM) * hexK(Math.atan2(z, x)) - m - (y > H - 1.2 ? (y - H + 1.2) * 0.5 : 0); };
  const inNuc = (x, y, z, m) => ((x - NC[0]) / (NR[0] + m)) ** 2 + ((y - NC[1]) / (NR[1] + m)) ** 2 + ((z - NC[2]) / (NR[2] + m)) ** 2 < 1;
  const inRer = (x, y, z, m) => { const r = Math.hypot(x - NC[0], z - NC[2]), f = Math.atan2(z - NC[2], x - NC[0]), fa = f < 0 ? f + TAU : f; return fa > 2.0 - m * 0.3 && fa < 4.5 + m * 0.3 && r > 2.85 - m && r < 4.05 + m && y > 1.7 - m && y < 7.0 + m; };
  const inGo = (x, y, z, m) => Math.hypot((x - GC[0]) / 1.25, z - GC[2]) < 1.75 + m && y > GC[1] - 0.45 - m && y < GC[1] + 1.25 + m;
  const inSer = (x, y, z, m) => x > 1.9 - m && x < 3.75 + m && y > 6.6 - m && y < 9.4 + m && z > -2.4 - m && z < 1.3 + m;
  const free = (c, r, m = 0.12) => !inNuc(c[0], c[1], c[2], r + 0.2) && !inRer(c[0], c[1], c[2], r) && !inGo(c[0], c[1], c[2], r) && !inSer(c[0], c[1], c[2], r) && Math.hypot(c[0] - CC[0], c[1] - CC[1], c[2] - CC[2]) > r + 0.5 && occ.every((o) => Math.hypot(c[0] - o.c[0], c[1] - o.c[1], c[2] - o.c[2]) > r + o.r + m);
  const sample = (r, ylo, yhi, tries = 400) => { for (let t = 0; t < tries; t++) { const x = (R() * 2 - 1) * A, z = (R() * 2 - 1) * A, y = lerp(ylo, yhi, R()); if (inside(x, y, z, r + 0.1) && free([x, y, z], r)) { occ.push({ c: [x, y, z], r }); return [x, y, z]; } } return null; };

  /* ---- мембран, цитоплазм, хөрш эсүүд, суурь ялтас ---- */
  const PROF = [[0, 0], [0.8, 0], [0.93, 0.05], [0.99, 0.25], [1, 0.6], [1, 12.4], [0.995, 13.3], [0.96, 13.78], [0.87, 13.98], [0.5, 14.08], [0, 14.1]];
  const profIn = PROF.map(([s, y]) => [s, DM + (y * (H - 2 * DM)) / H]);
  const NT = hi ? 48 : 30;
  function addShell() {
    const out = prismMD(A, PROF, NT), inn = prismMD(A - DM, profIn, NT), pm = md();
    mdAdd(pm, out); mdAdd(pm, flipMD(inn)); // дотор гадаргуу дотогшоо харна
    addM("pm", pm, CELL_MAT.pm, { level: 1, grp: "pm", S: { qv: "cell" } });
    addM("cyt", prismMD(A - DM * 0.6, profIn, NT), CELL_MAT.cyt, { level: 0, grp: "pm", S: { qv: "cell", noFind: true } });
    const nb = md();
    for (let k = 0; k < 6; k++) { const th = (k * Math.PI) / 3; mdAdd(nb, prismMD(A * 0.992, PROF, hi ? 30 : 18), M4().makeTranslation(2 * A * Math.cos(th), 0, 2 * A * Math.sin(th))); }
    addM("nb", nb, CELL_MAT.nb, { level: 1, grp: "nb", S: { qv: "all", noFind: true } });
    addM("bl", latheMD([[0, -0.14], [11.4, -0.14], [11.5, -0.08], [11.4, -0.02], [0, -0.02]], hi ? 72 : 40), CELL_MAT.bl, { level: 1, grp: "jx", S: { qv: "base", dir: [0.35, -0.22, 1] } });
  }
  /* ---- цөм ---- */
  function addNucleus() {
    const det = hi ? 14 : 9, ell = (sc, rs) => { const d = blobMD(T, W.BGU, 1, det, 7, 0.035, sc.map((v, i) => v * rs[i])); return d; };
    const ne = md(); mdAdd(ne, ell([1, 1, 1], NR), M4().makeTranslation(...NC)); mdAdd(ne, flipMD(ell([1, 1, 1], NR.map((r) => r - 0.05))), M4().makeTranslation(...NC));
    addM("ne", ne, CELL_MAT.ne, { level: 2, grp: "nu", S: { qv: "nuc" } });
    addM("np", mdAdd(md(), ell([1, 1, 1], NR.map((r) => r - 0.06)), M4().makeTranslation(...NC)), CELL_MAT.np, { level: 2, grp: "nu", S: { qv: "nuc" } });
    addM("nl", mdAdd(md(), blobMD(T, W.BGU, 0.78, hi ? 4 : 3, 31, 0.16, [1, 0.9, 1]), M4().makeTranslation(NC[0] + 0.55, NC[1] + 0.6, NC[2] + 0.25)), CELL_MAT.nl, { level: 3, grp: "nu", S: { qv: "nuc" } });
    // цөмийн нүх: фибоначчийн цэгүүд эллипсоид дээр
    const n = hi ? 170 : 90, ms = [], ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * ga, u = [Math.cos(a) * r, y, Math.sin(a) * r];
      const p = [NC[0] + u[0] * (NR[0] - 0.025), NC[1] + u[1] * (NR[1] - 0.025), NC[2] + u[2] * (NR[2] - 0.025)], nn = [u[0] / NR[0], u[1] / NR[1], u[2] / NR[2]];
      ms.push(mat(p, qUp(nn), 1));
    }
    const pore = ringLatheMD([[0.035, -0.035], [0.075, -0.03], [0.08, 0], [0.075, 0.03], [0.035, 0.035], [0.03, 0]], hi ? 10 : 7);
    mdAdd(pore, latheMD([[0, -0.02], [0.02, -0.018], [0.022, 0], [0.02, 0.018], [0, 0.02]], hi ? 8 : 5));
    addM("npc", pore, CELL_MAT.npc, { ms, level: 4, grp: "nu", noCap: true, S: { qv: "pores", noFind: true } });
  }
  /* ---- мөхлөгт ЭТ: цөмийг тойрсон муруй цистернүүд + рибосом ---- */
  function addRer() {
    const rer = md(), rib = [], th = 0.065, f0 = 2.05, f1 = 4.45, y0 = 1.8, y1 = 6.85, nf = hi ? 44 : 26, ny = hi ? 26 : 15;
    const wave = (f, y) => 0.07 * Math.sin(4.2 * f + 1.3 * y) + 0.04 * Math.sin(2.1 * y - 3 * f);
    const rOf = (i) => 3.0 + i * 0.27;
    for (let i = 0; i < 4; i++) {
      const s = slabMD(f0 + i * 0.05, f1 - i * 0.04, y0 + i * 0.12, y1 - i * 0.1, nf, ny, () => th, () => 0, true), p = Array.from(s.p);
      for (let k = 0; k < p.length; k += 3) { const f = p[k], h = p[k + 1], y = p[k + 2], r = rOf(i) + wave(f, y) + h; p[k] = NC[0] + r * Math.cos(f); p[k + 1] = y; p[k + 2] = NC[2] + r * Math.sin(f); }
      const d = { p, i: s.it.concat(s.ib, s.iw) }; if (volMD(d) < 0) flipMD(d); mdAdd(rer, d);
      // рибосом хоёр гадаргуу дээр (цистерний хооронд ч цитозол)
      const step = hi ? 0.2 : 0.32;
      for (let y = y0 + i * 0.12 + 0.1; y < y1 - i * 0.1 - 0.05; y += step) for (let f = f0 + i * 0.05 + 0.02; f < f1 - i * 0.04 - 0.02; f += step / rOf(i)) for (const side of [-1, 1]) {
        if (R() < 0.18) continue;
        const ff = f + (R() - 0.5) * 0.6 * step / rOf(i), yy = y + (R() - 0.5) * 0.6 * step, r = rOf(i) + wave(ff, yy) + (side > 0 ? th + 0.014 : -0.014);
        rib.push([NC[0] + r * Math.cos(ff), yy, NC[2] + r * Math.sin(ff)]);
      }
    }
    addM("rer", rer, CELL_MAT.rer, { level: 3, grp: "er", S: { qv: "rer" } });
    return rib;
  }
  function addRibosomes(bound) {
    const ms = [], q = new T.Quaternion();
    for (const p of bound) ms.push(mat(p, q.set(R() - 0.5, R() - 0.5, R() - 0.5, 1).normalize().clone(), 1));
    // чөлөөт рибосом ба полисом (5-аар эргэлдсэн)
    const np = hi ? 190 : 80;
    for (let i = 0; i < np; i++) { const c = sample(0.06, 0.8, 13.0, 60); if (!c) continue; occ.pop(); const a0 = R() * TAU; for (let j = 0; j < 5; j++) { const a = a0 + j * 1.15; ms.push(mat([c[0] + Math.cos(a) * 0.045, c[1] + j * 0.012, c[2] + Math.sin(a) * 0.045], null, 1)); } }
    const g = fromThree(T, new T.OctahedronGeometry(0.0125, 0), W.BGU);
    addM("rib", g, CELL_MAT.rib, { ms, level: 4, grp: "er", noCap: true, S: { qv: "rer", noFind: true } });
  }
  /* ---- гөлгөр ЭТ: салаалсан гуурсан сүлжээ ---- */
  function addSer() {
    const nodes = [];
    for (let t = 0; t < 600 && nodes.length < (hi ? 30 : 22); t++) { const p = [lerp(2.05, 3.6, R()), lerp(6.75, 9.25, R()), lerp(-2.25, 1.15, R())]; if (inside(p[0], p[1], p[2], 0.15) && nodes.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 0.38)) nodes.push(p); }
    const d = md(), seen = new Set();
    nodes.forEach((p, i) => {
      const nn = nodes.map((q, j) => [Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]), j]).filter(([, j]) => j !== i).sort((a, b) => a[0] - b[0]).slice(0, 3);
      for (const [dist, j] of nn) { const key = Math.min(i, j) + "," + Math.max(i, j); if (seen.has(key) || dist > 1.1) continue; seen.add(key); const q = nodes[j], m = [(p[0] + q[0]) / 2 + (R() - 0.5) * 0.2, (p[1] + q[1]) / 2 + (R() - 0.5) * 0.2, (p[2] + q[2]) / 2 + (R() - 0.5) * 0.2]; mdAdd(d, tube([p, m, q], 0.042, hi ? 8 : 5, hi ? 7 : 5)); }
      mdAdd(d, blobMD(T, W.BGU, 0.07, 1, i, 0.1), M4().makeTranslation(...p));
    });
    addM("ser", d, CELL_MAT.ser, { level: 3, grp: "er", noCap: true, S: { qv: "ser" } });
  }
  /* ---- Гольджийн цогцолбор ба цэврүү ---- */
  function addGolgi() {
    const go = md(), gv = [], Rs = [1.2, 1.42, 1.55, 1.55, 1.42, 1.22], rad = hi ? 44 : 26;
    Rs.forEach((Rr, i) => {
      const t = 0.032, k = 0.17, y0 = GC[1] + i * 0.17;
      const prof = [[0, -t], [0.35 * Rr, -t], [0.7 * Rr, -t * 1.1], [Rr - 0.1, -0.045], [Rr - 0.04, -0.06], [Rr, -0.035], [Rr + 0.012, 0], [Rr, 0.035], [Rr - 0.04, 0.06], [Rr - 0.1, 0.045], [0.7 * Rr, t * 1.1], [0.35 * Rr, t], [0, t]];
      const d = latheMD(prof, rad), p = d.p;
      for (let q = 0; q < p.length; q += 3) { const r2 = p[q] * p[q] + p[q + 2] * p[q + 2]; p[q] = p[q] * 1.25 + GC[0]; p[q + 1] += y0 + k * r2; p[q + 2] += GC[2]; }
      mdAdd(go, d);
      // цистерний захын цэврүү
      for (let j = 0; j < (hi ? 6 : 4); j++) { const a = R() * TAU, rr = Rr + 0.12 + R() * 0.18; gv.push([GC[0] + Math.cos(a) * rr * 1.25, y0 + k * rr * rr + (R() - 0.5) * 0.12, GC[2] + Math.sin(a) * rr, 0.05 + R() * 0.025]); }
    });
    for (let j = 0; j < (hi ? 12 : 7); j++) { const a = R() * TAU, rr = R() * 1.1; gv.push([GC[0] + Math.cos(a) * rr * 1.2, GC[1] - 0.25 - R() * 0.3, GC[2] + Math.sin(a) * rr, 0.045 + R() * 0.02]); } // cis тал (ЭТ-ээс)
    for (let j = 0; j < (hi ? 14 : 8); j++) { const a = R() * TAU, rr = R() * 1.3; gv.push([GC[0] + Math.cos(a) * rr * 1.2, GC[1] + 1.15 + R() * 0.35 + 0.17 * rr * rr * 0.6, GC[2] + Math.sin(a) * rr, 0.06 + R() * 0.035]); } // trans тал
    addM("go", go, CELL_MAT.go, { level: 3, grp: "go", S: { qv: "golgi" } });
    addM("gv", blobMD(T, W.BGU, 1, 1, 5, 0.06), CELL_MAT.gv, { ms: gv.map(([x, y, z, r]) => mat([x, y, z], null, r)), level: 4, grp: "go", S: { qv: "golgi", noFind: true } });
  }
  /* ---- центросом (9 × 3 бичил гуурс) ---- */
  function centriole() {
    const d = md(), seg = hi ? 8 : 6;
    for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const a = (i / 9) * TAU + j * 0.2, r = 0.085 - j * 0.017 + 0.01; const x = Math.cos(a) * r, z = Math.sin(a) * r; mdAdd(d, latheMD([[0, -0.2], [0.012, -0.2], [0.012, 0.2], [0, 0.2]], seg), M4().makeTranslation(x, 0, z)); }
    return d;
  }
  function addCentrosome() {
    const d = md(); mdAdd(d, centriole(), M4().makeTranslation(...CC)); mdAdd(d, centriole(), M4().makeTranslation(CC[0] + 0.32, CC[1] + 0.05, CC[2]).multiply(M4().makeRotationZ(Math.PI / 2)));
    addM("cen", d, CELL_MAT.cen, { level: 4, grp: "sk", noCap: true, S: { qv: "cen", focus: { c: [CC[0] + 0.16, CC[1], CC[2]], h: [0.42, 0.3, 0.3] }, dir: [0.35, 0.3, 1] } });
  }
  /* ---- митохондри, лизосом, пероксисом, шүүрлийн мөхлөг ---- */
  function addOrganelles() {
    // шүүрлийн мөхлөг — оройд
    const sg = []; for (let i = 0; i < (hi ? 18 : 12); i++) { const r = 0.28 + R() * 0.17, c = sample(r, 10.2, 12.55); if (c) sg.push(mat(c, null, r)); }
    addM("sg", blobMD(T, W.BGU, 1, hi ? 4 : 2, 9, 0.04), CELL_MAT.sg, { ms: sg, level: 3, grp: "ve", S: { qv: "apex" } });
    // митохондри — уртааш (баганан эсэд голдуу босоо)
    const mi = [], mito = latheMD([[0, -1], [0.22, -0.975], [0.4, -0.88], [0.49, -0.65], [0.5, -0.3], [0.5, 0.3], [0.49, 0.65], [0.4, 0.88], [0.22, 0.975], [0, 1]], hi ? 16 : 10);
    wob(mito, 0.05, 13, 3);
    let cutM = 0;
    for (let i = 0; i < (hi ? 22 : 16); i++) {
      const rr = 0.36 + R() * 0.1, hl = 0.75 + R() * 0.65, want = cutM < 4 && i % 3 === 0;
      let c = null;
      for (let t = 0; t < 300 && !c; t++) { const x = (R() * 2 - 1) * A, z = want ? 0.15 + R() * 0.5 : (R() * 2 - 1) * A, y = lerp(0.9, 12.8, R()); if (inside(x, y, z, Math.max(rr, hl * 0.6) + 0.1) && free([x, y, z], Math.max(rr, hl * 0.75))) c = [x, y, z]; }
      if (!c) continue; occ.push({ c, r: Math.max(rr, hl * 0.75) }); if (want) cutM++;
      const q = new T.Quaternion().setFromEuler(new T.Euler((R() - 0.5) * 0.9, R() * TAU, (R() - 0.5) * 0.9));
      mi.push(mat(c, q, [rr * 2, hl, rr * 2]));
    }
    addM("mito", mito, CELL_MAT.mito, { ms: mi, level: 3, grp: "mi", S: { qv: "mito" } });
    const ly = []; for (let i = 0; i < (hi ? 8 : 6); i++) { const r = 0.22 + R() * 0.16, c = sample(r, 1, 12.5); if (c) ly.push(mat(c, new T.Quaternion().setFromEuler(new T.Euler(R() * 3, R() * 3, 0)), [r, r * 0.9, r * 1.05])); }
    addM("lys", blobMD(T, W.BGU, 1, hi ? 4 : 2, 17, 0.12), CELL_MAT.lys, { ms: ly, level: 3, grp: "ve", S: { qv: "cell" } });
    const pe = []; for (let i = 0; i < (hi ? 7 : 5); i++) { const r = 0.2 + R() * 0.08, c = sample(r, 1, 12.5); if (c) pe.push(mat(c, null, r)); }
    addM("per", blobMD(T, W.BGU, 1, hi ? 4 : 2, 23, 0.05), CELL_MAT.per, { ms: pe, level: 3, grp: "ve", S: { qv: "cell" } });
  }
  /* ---- холбоосууд: битүү, наалдах бүс, десмосом, завсрын, хагас десмосом ---- */
  const bnd = (th, y, s = 1) => { const r = A * hexK(th) * s; return [r * Math.cos(th), y, r * Math.sin(th)]; };
  const flatPt = (k, t, y, out = 0) => { const th = (k * Math.PI) / 3, n = [Math.cos(th), 0, Math.sin(th)], tg = [-Math.sin(th), 0, Math.cos(th)], ta = Math.atan2(t, A), x = A * (1 - 0.15 * (1 - Math.cos(ta))) + out; return { p: [n[0] * x + tg[0] * t, y, n[2] * x + tg[2] * t], n }; };
  const DES = [], GJ = [];
  function addJunctions() {
    const loop = (y, s) => { const pts = []; for (let i = 0; i < 72; i++) pts.push(bnd((i / 72) * TAU, y, s)); return pts; };
    const tj = md(); for (const y of [13.6, 13.5, 13.4, 13.31]) mdAdd(tj, tube(loop(y + (R() - 0.5) * 0.02, 1.0 + 0.004), 0.022, hi ? 144 : 72, hi ? 6 : 4, true));
    addM("tj", tj, CELL_MAT.tj, { level: 4, grp: "jx", noCap: true, S: { qv: "apex" } });
    const za = ringLatheMD([[0.978, 12.62], [0.997, 12.62], [0.997, 13.1], [0.978, 13.1]], NT * 2), p = za.p;
    for (let k = 0; k < p.length; k += 3) { const x = p[k], z = p[k + 2], f = A * hexK(Math.atan2(z, x)); p[k] = x * f; p[k + 2] = z * f; }
    addM("za", za, CELL_MAT.za, { level: 4, grp: "jx", S: { qv: "apex" } });
    // десмосом: хоёр нягт ялтас + дунд шугам (нэгж геометр: мембраны хэвийн чиглэл = +y)
    const disc = (y0, y1, r) => latheMD([[0, y0], [r * 0.9, y0], [r, (y0 + y1) / 2], [r * 0.9, y1], [0, y1]], hi ? 18 : 10);
    const ds = md(); mdAdd(ds, disc(-0.1, -0.045, 0.22)); mdAdd(ds, disc(0.077, 0.13, 0.22)); mdAdd(ds, disc(0.008, 0.024, 0.18));
    for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) { const y = lerp(2.4, 11.8, (j + R() * 0.8) / 3), t = (R() * 2 - 1) * 1.5; DES.push(flatPt(k, t, y)); }
    DES.push(flatPt(0, -0.3, 9.6), flatPt(0, 0.35, 11.2)); // урд зүсэлтэд тусах
    addM("des", ds, CELL_MAT.des, { ms: DES.map((d) => mat(d.p, qUp(d.n), 1)), level: 4, grp: "jx", noCap: true, S: { qv: "jx" } });
    // завсрын холбоос: коннексоны хос цилиндрүүд
    const gj = md(), cx = latheMD([[0, -0.07], [0.02, -0.07], [0.022, 0], [0.02, 0.1], [0, 0.1]], hi ? 7 : 5);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const x = (i + (j & 1) * 0.5) * 0.058, z = j * 0.05; if (Math.hypot(x, z) < 0.15) mdAdd(gj, cx, M4().makeTranslation(x, 0, z)); }
    GJ.push(flatPt(0, 0.15, 7.2), flatPt(1, -0.8, 5.5), flatPt(3, 0.5, 8.4), flatPt(4, 0.2, 4.0), flatPt(5, -0.6, 10.2));
    addM("gj", gj, CELL_MAT.gj, { ms: GJ.map((d) => mat(d.p, qUp(d.n), 1)), level: 4, grp: "jx", noCap: true, S: { qv: "jx" } });
    // хагас десмосом: суурийн гадаргуу дээрх ялтас + бэхлэх утас
    const hd = md(); mdAdd(hd, disc(0.035, 0.075, 0.17)); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; mdAdd(hd, latheMD([[0, -0.12], [0.008, -0.12], [0.008, 0.04], [0, 0.04]], 4), M4().makeTranslation(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1)); }
    const HD = []; for (let i = 0; i < 16; i++) { const a = R() * TAU, r = Math.sqrt(R()) * A * 0.8; HD.push([Math.cos(a) * r, 0.0, Math.sin(a) * r]); }
    HD.push([1.2, 0, 0.3], [-1.6, 0, 0.28]);
    addM("hd", hd, CELL_MAT.hd, { ms: HD.map((p) => mat(p, null, 1)), level: 4, grp: "jx", noCap: true, S: { qv: "base" } });
    return HD;
  }
  /* ---- эсийн араг: бичил гуурс, актин, завсрын утаслаг ---- */
  function addCytoskeleton(HD) {
    const mt = md(), n = hi ? 40 : 24, sg = hi ? 26 : 14, rd = hi ? 5 : 4;
    const away = (p) => { if (!inNuc(p[0], p[1], p[2], 0.35)) return p; const d = [p[0] - NC[0], p[1] - NC[1], p[2] - NC[2]], L = Math.hypot(...d) || 1, k = (Math.max(...NR) + 0.6) / L; return [NC[0] + d[0] * k, NC[1] + d[1] * k, NC[2] + d[2] * k]; };
    for (let i = 0; i < n; i++) {
      const th = R() * TAU, y = lerp(0.6, 13.2, R()), e = bnd(th, y, 0.93), s = [CC[0] + (R() - 0.5) * 0.3, CC[1] + (R() - 0.5) * 0.3, CC[2] + (R() - 0.5) * 0.3];
      const m1 = away([lerp(s[0], e[0], 0.35) + (R() - 0.5) * 0.8, lerp(s[1], e[1], 0.35) + (R() - 0.5) * 0.8, lerp(s[2], e[2], 0.35) + (R() - 0.5) * 0.8]), m2 = away([lerp(s[0], e[0], 0.7) + (R() - 0.5) * 0.6, lerp(s[1], e[1], 0.7), lerp(s[2], e[2], 0.7) + (R() - 0.5) * 0.6]);
      mdAdd(mt, tube([s, m1, m2, e], 0.02, sg, rd));
    }
    addM("mt", mt, CELL_MAT.mt, { level: 3, grp: "sk", noCap: true, S: { qv: "cell" } });
    const act = md(); mdAdd(act, tube(Array.from({ length: 72 }, (_, i) => bnd((i / 72) * TAU, 12.86, 0.955)), 0.06, hi ? 144 : 72, hi ? 6 : 4, true));
    for (let i = 0; i < (hi ? 70 : 36); i++) { const a = R() * TAU, r = Math.sqrt(R()) * A * 0.85, b = R() * TAU, L2 = 0.6 + R() * 1.1, y = lerp(13.15, 13.55, R()), x = Math.cos(a) * r, z = Math.sin(a) * r; mdAdd(act, tube([[x, y, z], [x + Math.cos(b) * L2 * 0.5, y + (R() - 0.5) * 0.08, z + Math.sin(b) * L2 * 0.5], [x + Math.cos(b) * L2, y, z + Math.sin(b) * L2]], 0.012, 6, 4)); }
    addM("act", act, CELL_MAT.act, { level: 3, grp: "sk", noCap: true, S: { qv: "apex" } });
    // кератин: десмосом ↔ цөмийн орчим, хагас десмосом → дээш
    const fi = md(), ring = (p) => { const d = [p[0] - NC[0], p[1] - NC[1], p[2] - NC[2]], L = Math.hypot(...d) || 1; return [NC[0] + (d[0] / L) * (NR[0] + 0.35), NC[1] + (d[1] / L) * (NR[1] + 0.35), NC[2] + (d[2] / L) * (NR[2] + 0.35)]; };
    for (const d of DES) { const s = [d.p[0] - d.n[0] * 0.12, d.p[1], d.p[2] - d.n[2] * 0.12], t = ring([lerp(s[0], NC[0], 0.6), lerp(s[1], NC[1], 0.5) + (R() - 0.5), lerp(s[2], NC[2], 0.6)]); const m = [lerp(s[0], t[0], 0.5) + (R() - 0.5) * 0.5, lerp(s[1], t[1], 0.5) + (R() - 0.5) * 0.5, lerp(s[2], t[2], 0.5) + (R() - 0.5) * 0.5]; mdAdd(fi, tube([s, m, away(t)], 0.016, hi ? 18 : 10, 4)); }
    for (const p of HD.slice(0, hi ? 12 : 7)) { const s = [p[0], 0.08, p[2]], t = ring([lerp(p[0], NC[0], 0.5), 1.2, lerp(p[2], NC[2], 0.5)]); mdAdd(fi, tube([s, [lerp(s[0], t[0], 0.5) + (R() - 0.5) * 0.4, 0.6, lerp(s[2], t[2], 0.5)], away(t)], 0.016, hi ? 14 : 8, 4)); }
    addM("if", fi, CELL_MAT.if, { level: 3, grp: "sk", noCap: true, S: { qv: "jx" } });
  }
  /* ---- микровилли ---- */
  function addMicrovilli() {
    const ms = [], st = hi ? 0.4 : 0.58;
    for (let j = -14; j <= 14; j++) for (let i = -14; i <= 14; i++) {
      const x = (i + (j & 1) * 0.5) * st + (R() - 0.5) * st * 0.3, z = j * st * 0.866 + (R() - 0.5) * st * 0.3, r = Math.hypot(x, z);
      if (r > A * hexK(Math.atan2(z, x)) * 0.86) continue;
      const y = 13.98 + 0.1 * (1 - (r / A) ** 2), L2 = 0.85 + R() * 0.35;
      ms.push(mat([x, y - 0.05, z], new T.Quaternion().setFromEuler(new T.Euler((R() - 0.5) * 0.15, 0, (R() - 0.5) * 0.15)), [1, L2, 1]));
    }
    addM("mv", latheMD([[0, 0], [0.048, 0], [0.05, 0.5], [0.048, 0.93], [0.03, 0.995], [0, 1.01]], hi ? 9 : 6), CELL_MAT.pm, { ms, level: 2, grp: "pm", noCap: true, S: { qv: "apex" } });
  }
  /* ---- мембраны молекул бүтэц (× 100 томруулсан оруулга; 1 нэгж = 10 нм) ---- */
  const inset = new T.Group(); inset.position.set(...IN); W.root.add(inset);
  let proxy = null;
  function addInset() {
    inset.clear();
    const PX = hi ? 1.25 : 0.95, PZ = hi ? 0.8 : 0.6, sp = 0.086, prot = [[-0.55, 0.1, 0.3, "ip"], [0.72, -0.32, 0.24, "ip"], [0.1, 0.3, 0.27, "ch"]];
    const lip = [], cho = [], heads = [], q = new T.Quaternion(), flip = new T.Quaternion().setFromAxisAngle(v3(1, 0, 0), Math.PI);
    for (const side of [1, -1]) for (let j = 0; ; j++) {
      const z = -PZ + j * sp * 0.866; if (z > PZ) break;
      for (let i = 0; ; i++) {
        const x = -PX + (i + (j & 1) * 0.5) * sp + (R() - 0.5) * 0.012; if (x > PX) break;
        if (prot.some(([px, pz, pr]) => Math.hypot(x - px, z - pz) < pr + 0.05)) continue;
        q.setFromEuler(new T.Euler((R() - 0.5) * 0.18, R() * TAU, (R() - 0.5) * 0.18)); if (side < 0) q.premultiply(flip);
        const m = mat([x, 0, z], q.clone(), 1);
        if (R() < (side > 0 ? 0.16 : 0.1)) cho.push(m); else { lip.push(m); heads.push([x, side * 0.215, z]); }
      }
    }
    // нэгж липид: толгой (0, 0.215) + хоёр сүүл (нэг нь «хугаралтай» — ханаагүй)
    const tl = md(), sg = hi ? 5 : 2, rd = hi ? 4 : 3;
    mdAdd(tl, tube([[-0.018, 0.175, 0], [-0.02, 0.1, 0.004], [-0.018, 0.028, 0]], 0.011, sg, rd)); mdAdd(tl, tube([[0.018, 0.175, 0], [0.02, 0.12, 0], [0.034, 0.085, 0.006], [0.03, 0.03, 0]], 0.011, sg + 1, rd));
    addM("li.head", mdAdd(md(), blobMD(T, W.BGU, 0.043, hi ? 1 : 0, 2, 0.05), M4().makeTranslation(0, 0.215, 0)), CELL_MAT.head, { ms: lip, level: 2, grp: "li", noCap: true, noClip: true, parent: inset, S: { qv: "mem" } });
    addM("li.tail", tl, CELL_MAT.tail, { ms: lip, level: 2, grp: "li", noCap: true, noClip: true, parent: inset, S: { qv: "mem" } });
    const ch = md(); mdAdd(ch, blobMD(T, W.BGU, 0.02, 1, 3, 0.02), M4().makeTranslation(0, 0.19, 0)); mdAdd(ch, blobMD(T, W.BGU, 1, 1, 4, 0.02, [0.024, 0.055, 0.014]), M4().makeTranslation(0, 0.12, 0)); mdAdd(ch, tube([[0, 0.07, 0], [0.008, 0.05, 0], [0, 0.03, 0]], 0.008, 3, 4));
    addM("li.chol", ch, CELL_MAT.chol, { ms: cho, level: 2, grp: "li", noCap: true, noClip: true, parent: inset, S: { qv: "mem" } });
    const ipm = []; for (const [x, z, r, k] of prot) if (k === "ip") ipm.push(mat([x, 0.02, z], new T.Quaternion().setFromEuler(new T.Euler(0, R() * 3, 0)), [r, r * 1.45, r]));
    addM("li.ip", blobMD(T, W.BGU, 1, hi ? 4 : 2, 41, 0.22, [1, 1, 1], 2.6), CELL_MAT.ip, { ms: ipm, level: 2, grp: "li", noCap: true, noClip: true, parent: inset, S: { qv: "mem" } });
    const cp = prot.find((p) => p[3] === "ch"), chn = wob(ringLatheMD([[0.07, -0.36], [0.24, -0.34], [0.28, -0.1], [0.27, 0.15], [0.23, 0.38], [0.09, 0.4], [0.06, 0.1], [0.06, -0.1]], hi ? 22 : 12), 0.08, 9, 6);
    addM("li.ch", chn, CELL_MAT.ch, { ms: [mat([cp[0], 0, cp[1]], null, 1)], level: 2, grp: "li", noCap: true, noClip: true, parent: inset, S: { qv: "mem" } });
    addM("li.pp", blobMD(T, W.BGU, 1, hi ? 3 : 2, 43, 0.2, [0.2, 0.11, 0.16]), CELL_MAT.pp, { ms: [mat([-0.52, -0.39, 0.12], null, 1), mat([0.35, -0.34, -0.45], null, 0.8)], level: 2, grp: "li", noCap: true, noClip: true, parent: inset, S: { qv: "mem" } });
    // гликокаликс: уураг ба зарим липидээс дээш салаалсан сахарын гинж
    const gcm = [], chain = (x, y, z, n) => { let p = [x, y, z]; for (let i = 0; i < n; i++) { p = [p[0] + (R() - 0.5) * 0.06, p[1] + 0.055, p[2] + (R() - 0.5) * 0.06]; gcm.push(mat(p, null, 1)); if (i === 2 && R() < 0.6) { let b = p.slice(); for (let k = 0; k < 3; k++) { b = [b[0] + 0.045, b[1] + 0.03, b[2] + (R() - 0.5) * 0.04]; gcm.push(mat(b, null, 1)); } } } };
    for (const [x, z, r, k] of prot) if (k === "ip") for (let c = 0; c < 3; c++) chain(x + (R() - 0.5) * r, 0.02 + r * 1.4, z + (R() - 0.5) * r, 4 + Math.floor(R() * 4));
    for (let c = 0; c < 7; c++) { const h = heads[Math.floor(R() * heads.length)]; if (h && h[1] > 0) chain(h[0], 0.26, h[2], 3 + Math.floor(R() * 3)); }
    addM("li.gc", blobMD(T, W.BGU, 0.028, hi ? 1 : 0, 6, 0.08), CELL_MAT.gc, { ms: gcm, level: 2, grp: "li", noCap: true, noClip: true, parent: inset, S: { qv: "mem" } });
    // алсын төлөөлөл (LOD): гурван хавтгай давхарга
    const pg = md(), rg = [];
    for (const [y0, y1, c] of [[0.17, 0.26, "#e0607a"], [-0.17, 0.17, "#f0d27a"], [-0.26, -0.17, "#e0607a"]]) { const a0 = pg.p.length / 3; mdAdd(pg, latheMD([[0, y0], [1, y0], [1, y1], [0, y1]], 4), M4().makeScale(PX * 1.41, 1, PZ * 1.41).multiply(M4().makeRotationY(Math.PI / 4))); rg.push([a0, pg.p.length / 3, new T.Color(c).multiplyScalar(0.6)]); }
    const pgeo = toGeo(T, pg), col = new Float32Array(pgeo.attributes.position.count * 3);
    for (const [a0, a1, c] of rg) for (let i = a0; i < a1; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    pgeo.setAttribute("color", new T.BufferAttribute(col, 3));
    proxy = new T.Mesh(pgeo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })); proxy.userData.noPick = true; proxy.raycast = () => {}; proxy.position.copy(inset.position); W.root.add(proxy);
  }
  let near = true; const _ip = new T.Vector3();
  function lodInset() { const d = V.camera.position.distanceTo(_ip.copy(inset.position)), n = d < 11; if (n !== near) { near = n; inset.visible = n; if (proxy) proxy.visible = !n; } }

  /* ---- шүүрлийн зам (анимаци): ЭТ → Гольджи → мөхлөг → экзоцитоз ---- */
  let path = null, ves = null, vesL = null, at = 0;
  const STG = [[0, "1. Мөхлөгт ЭТ: рибосом уураг нийлэгжүүлж, ЭТ-ийн хөндий рүү оруулна"], [0.14, "2. Тээвэрлэх цэврүү (COPII) Гольджийн cis тал руу"], [0.3, "3. Гольджи: cis → medial → trans, гликозилжилт"], [0.58, "4. Trans-сүлжээ: шүүрлийн мөхлөг үүснэ"], [0.84, "5. Экзоцитоз: мөхлөг мембрантай нийлж, агуулгаа гадагшлуулна"]];
  function addPath() {
    const f = 3.6, r0 = 3.0;
    path = new T.CatmullRomCurve3([[NC[0] + r0 * Math.cos(f), 5.4, NC[2] + r0 * Math.sin(f)], [-2.7, 6.9, -1.2], [-1.6, 7.9, -0.9], [-1.15, GC[1] + 0.02, -0.5], [-0.5, GC[1] + 0.35, -0.45], [0.2, GC[1] + 0.6, -0.45], [0.85, GC[1] + 0.86, -0.4], [1.55, GC[1] + 1.45, -0.2], [1.5, 11.4, 0.0], [1.35, 13.1, 0.1], [1.3, 13.95, 0.1]].map((p) => v3(...p)), false, "centripetal", 0.5);
    const set = W.mats(Object.assign({ level: 4 }, CELL_MAT.vis));
    set.f.depthTest = false; // зам эрхтэнцрийн дундуур явахад ч харагдана
    ves = new T.Mesh(new T.IcosahedronGeometry(1, hi ? 3 : 2), set.f); ves.renderOrder = 30; ves.userData.noPick = true; ves.raycast = () => {}; ves.visible = false; W.root.add(ves);
    vesL = V.label(" ", ves, { px: 12, prio: 8, off: [0.9, 0.5, 0], bg: "#1f4d1a", bgOpacity: 0.92, line: "#b6ff7a" }); vesL.show(false);
  }
  let stg = -1;
  function stepAnim(dt) {
    if (!animOn || !ves) return;
    at = (at + dt / 14) % 1; const u = at;
    path.getPointAt(Math.min(u, 0.999), ves.position);
    const r = u < 0.56 ? 0.12 : u < 0.7 ? lerp(0.12, 0.3, (u - 0.56) / 0.14) : u < 0.92 ? 0.3 : lerp(0.3, 0.02, (u - 0.92) / 0.08);
    ves.scale.setScalar(r);
    let s = 0; for (let i = 0; i < STG.length; i++) if (u >= STG[i][0]) s = i;
    if (s !== stg) { stg = s; vesL.set(STG[s][1]); }
  }
  function setAnim(on) {
    animOn = !!on; if (V.playing !== animOn) V.playing = animOn;
    if (!ves) return; ves.visible = animOn; vesL.show(animOn && P.lbl !== false); stg = -1;
    if (animOn) { at = 0; X.step(6); }
    X.act("anim", { n: animOn ? "Замыг зогсоох" : "Шүүрлийн зам", on: animOn });
  }

  /* ---- шошго ---- */
  function addLabels() {
    const ov = { near: 0, far: 400, px: 13, prio: 5 }, md2 = { near: 0, far: 26, px: 12, prio: 4 }, cl = { near: 0, far: 9, px: 12, prio: 3 };
    const fw = (txt, k, p, off, q) => W.lab(txt, p, Object.assign({ k, off }, q));
    fw("Цөм", "np", [NC[0] - 0.4, NC[1] + 0.9, 0], [-3.2, 1.6, 0], ov);
    fw("Бөөмцөр", "nl", [NC[0] + 0.55, NC[1] + 0.6, NC[2] + 0.4], [1.8, 1.4, 0], md2);
    fw("Цөмийн бүрхүүл", "ne", [NC[0] + NR[0] * 0.9, NC[1] - 1.2, 0], [2.6, -0.8, 0], md2);
    fw("Мөхлөгт ЭТ", "rer", [NC[0] - 3.3, 4.2, 0.2], [-2.2, -0.6, 0], ov);
    fw("Гольджийн цогцолбор", "go", [GC[0] - 0.5, GC[1] + 0.5, 0.1], [-3.4, 1.2, 0], ov);
    fw("Гөлгөр ЭТ", "ser", [2.8, 8.2, 0.2], [2.8, 0.8, 0], md2);
    fw("Шүүрлийн мөхлөг", "sg", [0.5, 11.6, 0.3], [3.2, 0.9, 0], ov);
    fw("Микровилли", "mv", [-1.5, 14.6, 0.3], [-2.6, 1.6, 0], ov);
    fw("Битүү холбоос", "tj", bnd(0.0, 13.5).map((v, i) => (i === 2 ? 0.3 : v)), [3.4, 1.4, 0], md2);
    fw("Наалдах бүс", "za", bnd(0.0, 12.86).map((v, i) => (i === 2 ? 0.3 : v)), [3.6, 0.2, 0], md2);
    fw("Десмосом", "des", DES[DES.length - 2].p, [3.4, -0.6, 0], md2);
    fw("Суурь ялтас", "bl", [2.5, -0.08, 0], [3.4, -1.2, 0], ov);
    fw("Центросом", "cen", CC, [0.45, -0.32, 0], cl);
    fw("Плазмын мембран", "pm", bnd(Math.PI, 10.5), [-3.0, 0.8, 0], ov);
    const lm = W.lab("Мембраны молекул бүтэц (× 100)", [IN[0], IN[1] + 0.6, IN[2]], { k: null, off: [0, 1.6, 0], px: 13, prio: 6, near: 9, far: 400, noClip: true });
    void lm;
    const il = { near: 0, far: 9, px: 12, prio: 4, noClip: true }, ip = (x, y, z) => [IN[0] + x, IN[1] + y, IN[2] + z];
    const vf = () => near;
    for (const [t, k, p, off] of [["Гидрофиль толгой", "li.head", ip(-1.0, 0.24, 0.5), [-1.0, 0.5, 0]], ["Гидрофоб сүүл", "li.tail", ip(-1.05, 0.08, 0.5), [-1.2, -0.1, 0]], ["Холестерол", "li.chol", ip(0.9, 0.15, 0.55), [1.0, 0.25, 0]],
      ["Интеграл уураг", "li.ip", ip(-0.55, 0.3, 0.1), [-0.6, 0.9, 0]], ["Суваг уураг", "li.ch", ip(0.1, 0.4, 0.3), [0.5, 1.0, 0]], ["Периферийн уураг", "li.pp", ip(-0.52, -0.42, 0.12), [-0.9, -0.6, 0]], ["Гликокаликс", "li.gc", ip(-0.45, 0.62, 0.15), [-0.7, 0.45, 0]],
      ["Эсийн гаднах орчин", null, ip(1.2, 0.85, 0), [0.4, 0.2, 0]], ["Цитозол", null, ip(1.2, -0.75, 0), [0.4, -0.2, 0]]]) { const l = W.lab(t, p, Object.assign({ k, off }, il)); l.vf = vf; }
  }
  function setViews() {
    const zp = Math.min(zc, ZF);
    W.views([
      { k: "all", n: "Хучуур эд (ерөнхий)", dir: [0.55, 0.42, 1], c: [0, 6.6, -1], h: [10.5, 7.8, 7], m: 0.95 },
      { k: "cell", n: "Эс (зүсэлт)", dir: [0.3, 0.22, 1], c: [0, 7.2, zp - 2], h: [5.2, 7.6, 2.6], m: 0.92 },
      { k: "nuc", n: "Цөм", dir: [0.18, 0.14, 1], c: [NC[0], NC[1], zp], h: [2.7, 3.1, 0.1], m: 0.9 },
      { k: "rer", n: "Мөхлөгт ЭТ", dir: [0.12, 0.12, 1], c: [-3.0, 4.4, zp], h: [1.3, 1.3, 0.1], m: 0.9 },
      { k: "golgi", n: "Гольджи", dir: [0.15, 0.2, 1], c: [GC[0], GC[1] + 0.5, zp], h: [2.1, 1.0, 0.1], m: 0.9 },
      { k: "ser", n: "Гөлгөр ЭТ", dir: [0.25, 0.2, 1], c: [2.8, 8.0, -0.4], h: [1.1, 1.4, 1.6], m: 0.9 },
      { k: "mito", n: "Митохондри", dir: [0.2, 0.2, 1], c: mitoC(), h: [0.9, 1.2, 0.1], m: 0.9 },
      { k: "apex", n: "Орой: микровилли, холбоос", dir: [0.55, 0.22, 1], c: [A * 0.75, 13.3, Math.min(zp, 1.2) - 0.6], h: [1.6, 1.0, 1.0], m: 0.9 },
      { k: "jx", n: "Хажуугийн холбоос", dir: [0.25, 0.12, 1], c: [A, 9.8, Math.min(zp, 1.0) - 0.2], h: [0.8, 2.6, 0.3], m: 0.9 },
      { k: "base", n: "Суурь тал", dir: [0.35, -0.22, 1], c: [0, 0.4, 0], h: [5, 0.8, 4.5], m: 0.92 },
      { k: "cen", n: "Центросом", dir: [0.35, 0.3, 1], c: [CC[0] + 0.16, CC[1], CC[2]], h: [0.45, 0.35, 0.35], m: 0.9 },
      { k: "pores", n: "Цөмийн нүх", dir: [0.25, 1, 0.45], c: [NC[0] + 0.2, NC[1] + NR[1] * 0.92, NC[2] - 0.9], h: [0.9, 0.2, 0.9], m: 0.9 },
      { k: "mem", n: "Мембран (молекул)", dir: [0.5, 0.35, 1], c: [IN[0], IN[1] + 0.12, IN[2]], h: [1.3, 0.75, 0.9], m: 0.95 },
    ]);
  }
  // олон хувилбартай бүтэц: зүсэлтийн хавтгайн ойрын (тайрагдаагүй) нэг хувилбарыг төлөөлөл болгоно
  function focusSetup() {
    const near = (k, h, dir, pt) => { const S = W.S.get(k); if (!S || !S.mesh.isInstancedMesh) return; const m = S.mesh, a = M4(), p = v3(); let best = null, bd = Infinity; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, a); p.setFromMatrixPosition(a); if (p.z > zc - 0.05) continue; const d = Math.abs(p.z - (zc - h)) + (pt ? Math.hypot(p.x - pt[0], p.y - pt[1]) * 0.15 : 0); if (d < bd) { bd = d; best = p.clone(); } } if (best) { S.focus = { c: [best.x, best.y, best.z], h: [h, h, h] }; S.dir = dir; S.at = best; } else { S.focus = null; S.at = null; } };
    const f = [0.25, 0.2, 1];
    near("mito", 1.0, f); near("sg", 0.6, f); near("lys", 0.5, f); near("per", 0.45, f); near("gv", 0.35, f, GC); near("rib", 0.25, f, [-3, 4.4]); near("npc", 0.3, [0.2, 0.5, 1]);
    near("des", 0.4, [0.35, 0.15, 1], [A, 9.6]); near("gj", 0.35, [0.35, 0.15, 1], [A, 7.2]); near("hd", 0.45, [0.3, -0.3, 1]); near("mv", 0.9, [0.4, 0.3, 1], [1, 14]);
  }
  function mitoC() { const S = W.S.get("mito"); if (!S) return [0, 6, 0]; const m = S.mesh, a = M4(), p = v3(); let best = null, bd = Infinity; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, a); p.setFromMatrixPosition(a); const d = Math.abs(p.z - (Math.min(zc, ZF) - 0.25)) + Math.abs(p.x) * 0.1; if (p.z < zc + 0.2 && d < bd) { bd = d; best = [p.x, p.y, Math.min(zc, ZF)]; } } return best || [0, 6, 0]; }
  const GRP = { nu: ["ne", "np", "nl", "npc"], er: ["rer", "rib", "ser"], go: ["go", "gv"], ve: ["sg", "lys", "per"], sk: ["mt", "act", "if", "cen"], jx: ["tj", "za", "des", "gj", "hd", "bl"], li: ["li.head", "li.tail", "li.chol", "li.ip", "li.ch", "li.pp", "li.gc"] };
  function setLegend() {
    W.legend([{ k: "pm", n: "Плазмын мембран", c: CELL_MAT.pm.c1 }, { k: "mv", n: "Микровилли", c: CELL_MAT.pm.c2 }, { k: "cyt", n: "Цитоплазм (зүсэлтийн нүүр)", c: CELL_MAT.cyt.c2 }, { k: "g.nu", n: "Цөм", c: CELL_MAT.ne.c1, ks: GRP.nu },
      { k: "g.er", n: "Эндоплазмын тор, рибосом", c: CELL_MAT.rer.c1, ks: GRP.er }, { k: "g.go", n: "Гольджи, цэврүү", c: CELL_MAT.go.c1, ks: GRP.go }, { k: "mito", n: "Митохондри", c: CELL_MAT.mito.c3 },
      { k: "g.ve", n: "Мөхлөг, лизосом, пероксисом", c: CELL_MAT.lys.c1, ks: GRP.ve }, { k: "g.sk", n: "Эсийн араг", c: CELL_MAT.mt.c1, ks: GRP.sk }, { k: "g.jx", n: "Холбоос, суурь ялтас", c: CELL_MAT.des.c1, ks: GRP.jx },
      { k: "nb", n: "Хөрш эсүүд", c: CELL_MAT.nb.c1 }, { k: "g.li", n: "Мембраны молекул (× 100)", c: CELL_MAT.head.c1, ks: GRP.li }], "Эрхтэнцэр, бүтэц");
  }
  W.onLayer = (keys, st) => { for (const k of keys) ovr[k] = st; };
  const base = (k) => (k === "pm" ? (P.mem ? 1 : 0) : k === "cyt" ? (P.em ? 0 : 2) : k === "nb" ? (P.nb === false ? 2 : 1) : 0);
  function applyVis() { for (const S of W.list) { if (S.fading) continue; const st = ovr[S.key] ?? base(S.key); if (S.state !== st) W.state(S.key, st); } W.syncLegend(); }
  function setCut(v) { const d = clamp(fin(v, 0), 0, 9.5); zc = d > 0.01 ? ZF - d : 40; W.plane(0, [0, 0, -1], zc, d > 0.01); W.clipBox.max.z = zc; cutSeen.add(Math.round(d)); if (cutSeen.size >= 3 && built) X.step(2); if (built) { setViews(); focusSetup(); } }

  /* ---- барих ---- */
  function build() {
    const t0 = performance.now(); W.clear(); occ.length = 0; DES.length = 0; GJ.length = 0;
    addShell(); addNucleus(); const rib = addRer(); addGolgi(); addSer(); addCentrosome(); addOrganelles(); addRibosomes(rib); const HD = addJunctions(); addCytoskeleton(HD); addMicrovilli(); addInset(); addPath();
    setCut(fin(P.cut, 4.6)); W.recut(true);
    addLabels(); setViews(); focusSetup(); setLegend(); applyVis(); lodInset();
    W.buildMs = performance.now() - t0; built = true;
    W.reveal();
  }
  const POOL = () => Object.keys(CELL_INFO).filter((k) => W.S.get(k) && k !== "cyt");
  W.prepQuiz = (k, type) => {
    const S = W.S.get(k); if (!S) return;
    // «Энэ юу вэ?»: асуусан бүтэц тод, бусад нь тунгалаг; «ол»: бүх бүтэц үндсэн төлөвтөө (цитоплазмын нүүргүй)
    for (const S2 of W.list) {
      if (S2.fading) continue;
      let st = S2.key === "cyt" ? 2 : base(S2.key);
      if (type === "name" && S2.key !== k && S2.key !== "cyt" && st !== 2) st = 1;
      if (S2.state !== st) W.state(S2.key, st);
    }
    W.syncLegend();
    if (type === "find") W.fly(S.qv || "cell", 0.9);
  };
  W.onQuiz = (on) => { qOn = on; if (!on) applyVis(); };
  W.step = (what, v) => {
    if (what === "pick") { X.step(0); picked.add(v); if ([...picked].filter((k) => !/^li\.|^(tj|za|des|gj|hd|bl|nb)$/.test(k)).length >= 6) X.step(1); if (/^(tj|za|des|gj|hd)$/.test(v)) { jxSeen.add(v); if (jxSeen.size >= 3) X.step(5); } }
    else if (what === "quiz" && v >= 70) X.step(7);
  };
  W.expose = (key) => { const S = W.S.get(key); if (!S || S.state === 0) return; ovr[key] = 0; W.state(key, 0); W.syncLegend(); };
  function startQuiz() { if (animOn) setAnim(false); ovr = {}; applyVis(); W.quiz.start(POOL()); }
  let inZone = false;

  const PART_OPTS = [["", "— бүтэц сонгох —"]].concat(Object.keys(CELL_INFO).map((k) => [k, CELL_INFO[k][0]]));
  return {
    title: "Эсийн бичил бүтэц: эрхтэнцэр, эсийн араг, холбоос, мембраны молекул бүтэц (3D)",
    goal: "Нэг давхар баганан хучуур эсийн бодит харьцаатай 3D загварыг зүсэж, <b>эсийн бүх эрхтэнцрийг</b> (цөм, ЭТ, Гольджи, митохондри, лизосом, пероксисом, центросом), <b>эсийн араг</b>, <b>эс хоорондын холбоосыг</b> таньж, хэмжээг мэдэх; <b>мембраны давхар үеийн молекул бүтэц</b> (× 100) ба <b>шүүрлийн замыг</b> ажиглаж, «Шалгах» горимоор бататгах.",
    kit: ["Баганан хучуур эс (≈ 10 × 14 мкм) ба 6 хөрш эс, суурь ялтас", "Хөдлөх зүсэлт, «ЭМ зураг» мэт зүсэлтийн нүүр, тунгалаг мембран", Object.keys(CELL_INFO).length + " сонгогдох бүтэц: монгол ба латин нэр, үүрэг, бодит хэмжээ", "Мембраны молекул бүтэц (× 100): фосфолипид, холестерол, уураг, гликокаликс", "Шүүрлийн зам (анимаци): ЭТ → Гольджи → мөхлөг → экзоцитоз", "«Шалгах» горим: 10 асуулт, оноо, цуврал, алдаа"],
    theory: "<p><b>Эс</b> — амьд биеийн бүтэц, үйл ажиллагааны нэгж. Эукариот эс = <b>плазмын мембран</b> + <b>цитоплазм</b> (цитозол, эрхтэнцэр, эсийн араг) + <b>цөм</b>.</p>" +
      "<p><b>Мембрант эрхтэнцэр:</b> мөхлөгт ЭТ (шүүрлийн ба мембраны уураг), гөлгөр ЭТ (липид, стероид, Ca²⁺), Гольджийн цогцолбор (боловсруулах, ангилах), лизосом (задлах), пероксисом (H₂O₂, β-исэлдэлт), митохондри (АТФ). <b>Мембрангүй:</b> рибосом, центросом, бөөмцөр.</p>" +
      "<p><b>Шүүрлийн зам:</b> рибосом (ЭТ дээр) → ЭТ-ийн хөндий → COPII цэврүү → Гольджи (cis → trans) → шүүрлийн мөхлөг → экзоцитоз. Энэ замыг 1960-аад онд Паладе радиоизотопоор тодорхойлсон.</p>" +
      "<p><b>Эсийн араг:</b> бичил гуурс (25 нм, тубулин), завсрын утаслаг (10 нм, хучуур эсэд кератин), актины утаслаг (7 нм). <b>Холбоосын цогцолбор</b> (оройгоос доош): битүү холбоос → наалдах бүс → десмосом; мөн завсрын холбоос (нексус), суурь талд хагас десмосом.</p>" +
      "<p><b>Мембран</b> — «шингэн мозайк» загвар (Сингер, Николсон, 1972): фосфолипидийн давхар үеийн гидрофиль толгой ус руу, гидрофоб сүүл дотогш; дотор нь уураг, холестерол хөвнө. Гаднах талын олигосахаридууд гликокаликс үүсгэнэ.</p>" +
      "<p><b>Хэмжээ:</b> эс ≈ 10–20 мкм, цөм 5–10 мкм, митохондри 0.5–1 × 1–4 мкм, рибосом 25 нм, мембран 7.5–10 нм. Гэрлийн микроскопын ялгах чадвар ≈ 0.2 мкм тул ихэнх эрхтэнцэр зөвхөн электрон микроскопт харагдана.</p>",
    steps: ["Бүтэц дээр дарж (товшиж) монгол ба латин нэр, үүрэг, бодит хэмжээг унших",
      "Дор хаяж 6 өөр эрхтэнцрийг сонгож танилцах",
      "«Зүсэлтийн гүн»-ийг (≥ 3 байрлалд) шилжүүлж, цөм, митохондрийн кристийн огтлолыг ажиглах",
      "«ЭМ зураг мэт» горимыг асааж, зүсэлтийн нүүрийг электрон микроскопын зурагтай харьцуулах",
      "«Мембран (молекул)» харагдацаар давхар үеийн бүтцийг (× 100) судлах",
      "Хучуур эсийн дор хаяж 3 төрлийн холбоосыг олж сонгох (битүү, наалдах, десмосом, завсрын, хагас десмосом)",
      "«Шүүрлийн зам» анимацийг ажиглах (ЭТ → Гольджи → мөхлөг → экзоцитоз)",
      "«Шалгах» горимд 70 %-иас дээш оноо авах"],
    params: [
      { k: "cut", n: "Зүсэлтийн гүн (урдаас)", u: "мкм", min: 0, max: 9.5, step: 0.1, v: 4.6 },
      { k: "em", n: "Зүсэлтийн нүүрийг ЭМ зураг мэт (цитоплазм)", bool: true, v: false },
      { k: "mem", n: "Плазмын мембраныг тунгалаг болгох", bool: true, v: false },
      { k: "nb", n: "Хөрш эсүүд (тунгалаг)", bool: true, v: true },
      { k: "part", n: "Бүтэц сонгох (жагсаалтаас)", opts: PART_OPTS, v: "" },
      { k: "lbl", n: "Шошго", bool: true, v: true },
    ],
    actions: [{ k: "anim", n: "Шүүрлийн зам", icon: "play", pri: true }, { k: "mem", n: "Мембран (молекул)", icon: "arrow" }, { k: "quiz", n: "Шалгах", icon: "check" }],
    chart: null,
    view: { pos: [12, 12, 22], target: [0, 6.5, 0] },
    reset() {
      if (!built) build();
      V.labels && V.labels(P.lbl !== false); W.fly(smallStage(V) ? "cell" : "all", 0);
      // бүтэц биш харагдацын түлхүүр (жишээ нь «nuc» — цөм): тэр харагдац руу ойртоно; бүтцийн түлхүүрийг kit өөрөө тодруулна
      takeFocus(W, "cell", (k) => { if (W.S.get(k) || !W.viewList().some((v) => v.k === k)) return false; setTimeout(() => { if (!W.dead) W.fly(k, 1.2); }, 300); return true; });
    },
    onParam(k, v) {
      if (k === "cut") setCut(v);
      else if (k === "em") { delete ovr.cyt; applyVis(); if (v) X.step(3); }
      else if (k === "mem" || k === "nb") { delete ovr[k === "mem" ? "pm" : "nb"]; applyVis(); }
      else if (k === "lbl") { V.labels && V.labels(!!v); if (vesL) vesL.show(animOn && !!v); }
      else if (k === "part" && v) {
        if (W.quiz.on) W.quiz.answer(v);
        else if (W.S.get(v)) { W.expose(v); W.select(v, W.S.get(v).at || W.anchorOf(v)); W.focus(v); W.step("pick", v); }
        setTimeout(() => X.setParam("part", ""), 0);
      }
    },
    onAction(k) {
      if (k === "anim") { setAnim(!animOn); if (animOn) W.fly("cell", 1.2); }
      else if (k === "mem") W.fly("mem", 1.6);
      else if (k === "quiz") { if (W.quiz.on) W.quiz.stop(); else startQuiz(); }
    },
    tick(dt) {
      dt = Math.min(fin(dt, 0), 0.1); W.tick(dt); stepAnim(dt); lodInset();
      const z = W.zoneAt(); if (!!z !== inZone) { inZone = !!z; if (inZone) X.step(4); }
    },
    read() {
      const d = V.cc ? V.cc.distance : 20, cam = V.camera, z = W.zoneAt(), fw = 2 * d * Math.tan(((cam.fov || 35) * Math.PI) / 360) * (cam.aspect || 1) * (z ? z.um : 1);
      return [["Эсийн хэмжээ", "≈ " + nf(A * 2, 1) + " × " + nf(H, 0), "мкм"], ["Цөм", "≈ " + nf(NR[0] * 2, 1) + " × " + nf(NR[1] * 2, 1), "мкм"], ["Зүсэлтийн гүн", P.cut > 0.01 ? nf(fin(P.cut, 0), 1) : "—", "мкм"],
        ["Сонгосон бүтэц", W.sel && CELL_INFO[W.sel] ? CELL_INFO[W.sel][0] : "—"], ["Харах талбайн өргөн", fmtLen(fw)], ["Томруулга", z ? "× 100 (оруулга)" : "бодит харьцаа"]];
    },
    busy: () => false,
    snap: () => ({ s: W.sel || null, q: W.quiz.snap(), o: ovr }),
    load(s) {
      if (!s || typeof s !== "object") return;
      if (s.o && typeof s.o === "object") { ovr = {}; for (const [k, v] of Object.entries(s.o)) if (W.S.get(k) && (v === 0 || v === 1 || v === 2)) ovr[k] = v; applyVis(); }
      if (typeof s.s === "string" && W.S.get(s.s)) W.select(s.s, W.anchorOf(s.s)); else if (s.s === null) W.select(null);
      W.quiz.load(s.q && typeof s.q === "object" ? s.q : null, POOL());
    },
    dispose() { animOn = false; W.dispose(); },
  };
}

/* ======================= бүртгэл ======================= */
const SCENES = { skin: skinLab, cell: cellLab };
// бусад файлын үзэгдэл (lab-sim-hist2 …) SCENES-д бүртгэгдээгүй бол (файл ачаалагдаагүй/алдаатай) өөр үзэгдэл биш, мэдэгдэл харуулна
L.sim("hist", (X, mode) => {
  const f = SCENES[mode] || (!mode || mode === "skin" ? skinLab : null);
  if (f) return f(X);
  return { title: "Эд, эсийн түвшин", chart: null, goal: "⚠️ Энэ үзэгдлийн файл ачаалагдсангүй. Интернэт холболтоо шалгаад хуудсаа дахин ачаална уу." };
});
L.histKit = { active: null, world, open: openScene, find: findEx, takeFocus, scenes: SCENES, util: { clamp, lerp, sstep, fin, nf, fmtLen, rng, hsh, vn3, fbm3, shuffle, esc, md, mdAdd, toGeo, fromThree, tubeMD, latheMD, blobMD, slabMD, wob, fitView, smallStage, paramMax } };
})();
