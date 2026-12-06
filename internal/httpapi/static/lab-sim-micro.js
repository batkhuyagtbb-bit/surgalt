/* surgalt.mn — лабораторийн хөдөлгүүр: микроскопи (micro) — 26 горим.
   Гэрлийн, флуоресцент, поляризацын, металлографийн, стерео микроскоп; ТЭМ, РЭМ (SEM), атомын хүчний микроскоп (AFM).
   Окулярын харагдац (X.overlay) дээрх дээжийг процедурын аргаар, тогтвортой seed-ээр зурна: объектив (томруулалт, талбайн голч,
   масштабын зураас), фокус (бүдгэрэл), гэрэл/диафрагм, талбай солих, тоолох/хэмжих → хүснэгт, график, X.result.
   Нийтлэг цөм: core() — рендер (давтагдах хавтан + кэш), 3D багаж (bench), параметр/товч; горим бүр MODES[mode](K, X, sub) → тохиргоо.
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const hash = (s) => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const rng = (seed) => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const U = (r, a, b) => a + r() * (b - a);
const G = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const pois = (r, m) => { if (m > 40) return Math.max(0, Math.round(m + Math.sqrt(m) * G(r))); const e = Math.exp(-m); let k = 0, p = r(); while (p > e) { k++; p *= r(); } return k; };
const pickW = (r, w) => { let s = 0; for (const x of w) s += x; let v = r() * s; for (let i = 0; i < w.length; i++) { v -= w[i]; if (v <= 0) return i; } return w.length - 1; };
const h2r = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = h2r(a), B = h2r(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const rgba = (h, a) => { const [r, g, b] = h2r(h); return `rgba(${r},${g},${b},${a})`; };
const HASF = (() => { try { return "filter" in CanvasRenderingContext2D.prototype; } catch { return false; } })();
const FONT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;

// утгын шуугиан (тогтвортой) ба fBm — гадаргуу, бүтэц
const vnoise = (seed) => {
  const h = (x, y) => { let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + seed) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  return (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
};
const fbm = (n, x, y, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * n(x * f, y * f); a *= 0.5; f *= 2; } return s; };

// Вороной (үечилсэн W×H хавтан): эсийн хана, мөхлөг, эрдсийн ширхэг
function clipHalf(poly, dx, dy) {
  const c = (dx * dx + dy * dy) / 2, out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = a[0] * dx + a[1] * dy - c, fb = b[0] * dx + b[1] * dy - c;
    if (fa <= 0) out.push(a);
    if ((fa < 0) !== (fb < 0) && fa !== fb) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}
function voronoi(pts, W, H, nn = 16) {
  const n = pts.length, cells = [];
  for (let i = 0; i < n; i++) {
    const [px, py] = pts[i], nb = [];
    for (let j = 0; j < n; j++) { if (j === i) continue; let dx = pts[j][0] - px, dy = pts[j][1] - py; dx -= W * Math.round(dx / W); dy -= H * Math.round(dy / H); nb.push([dx * dx + dy * dy, dx, dy]); }
    nb.sort((a, b) => a[0] - b[0]);
    const R0 = 2.2 * Math.sqrt(nb[Math.min(nb.length - 1, nn - 1)]?.[0] || W * W);
    let poly = [[-R0, -R0], [R0, -R0], [R0, R0], [-R0, R0]];
    for (let m = 0; m < Math.min(nn, nb.length) && poly.length > 2; m++) poly = clipHalf(poly, nb[m][1], nb[m][2]);
    let r = 0; for (const [x, y] of poly) r = Math.max(r, Math.hypot(x, y));
    cells.push({ x: px, y: py, r, i, poly: poly.map(([x, y]) => [x + px, y + py]) });
  }
  return cells;
}
const polyArea = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
const shrink = (P, cx, cy, f) => P.map(([x, y]) => [cx + (x - cx) * f, cy + (y - cy) * f]);
function polyPath(c, P, round) {
  c.beginPath(); const n = P.length; if (n < 3) return;
  if (!round) { c.moveTo(P[0][0], P[0][1]); for (let i = 1; i < n; i++) c.lineTo(P[i][0], P[i][1]); c.closePath(); return; }
  c.moveTo((P[n - 1][0] + P[0][0]) / 2, (P[n - 1][1] + P[0][1]) / 2);
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  c.closePath();
}
// Давхцахгүй тойргууд (үечилсэн, торон хэш) — эритроцит, бөөм, эс
function scatter(r, n, W, H, rad, gap = 0, maxR = 10, tries = 24) {
  const cs = 2 * maxR + gap, nx = Math.max(1, Math.floor(W / cs)), ny = Math.max(1, Math.floor(H / cs)), grid = Array.from({ length: nx * ny }, () => []), out = [];
  for (let k = 0; k < n; k++) for (let t = 0; t < tries; t++) {
    const x = r() * W, y = r() * H, rr = rad(r), gx = Math.min(nx - 1, Math.floor(x / W * nx)), gy = Math.min(ny - 1, Math.floor(y / H * ny)); let ok = true;
    for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1 && ok; dx++) for (const o of grid[((gy + dy + ny) % ny) * nx + (gx + dx + nx) % nx]) {
      let ex = o.x - x, ey = o.y - y; ex -= W * Math.round(ex / W); ey -= H * Math.round(ey / H);
      if (ex * ex + ey * ey < (o.r + rr + gap) ** 2) { ok = false; break; } }
    if (ok) { const o = { x, y, r: rr }; out.push(o); grid[gy * nx + gx].push(o); break; }
  }
  return out;
}
// Мишель-Леви: хөндлөн поляризаторын хоорондох интерференцийн өнгө (CIE 1931, Wyman 2013 ойролцоолол)
let ML = null;
function mlLUT() {
  if (ML) return ML;
  const g = (x, m, a, b) => { const t = (x - m) / (x < m ? a : b); return Math.exp(-0.5 * t * t); };
  const cmf = []; for (let l = 400; l <= 700; l += 10) cmf.push([l, 1.056 * g(l, 599.8, 37.9, 31) + 0.362 * g(l, 442, 16, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2), 0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1), 1.217 * g(l, 437, 11.8, 36) + 0.681 * g(l, 459, 26, 13.8)]);
  const toRGB = (X0, Y0, Z0) => [3.2406 * X0 - 1.5372 * Y0 - 0.4986 * Z0, -0.9689 * X0 + 1.8758 * Y0 + 0.0415 * Z0, 0.0557 * X0 - 0.204 * Y0 + 1.057 * Z0];
  let W = [0, 0, 0]; for (const [, x, y, z] of cmf) { W[0] += x; W[1] += y; W[2] += z; } const Wr = toRGB(...W);
  ML = [];
  for (let G0 = 0; G0 <= 3000; G0 += 10) { let s = [0, 0, 0]; for (const [l, x, y, z] of cmf) { const I = Math.sin(Math.PI * G0 / l) ** 2; s[0] += I * x; s[1] += I * y; s[2] += I * z; }
    ML.push(toRGB(...s).map((v, i) => Math.max(0, v / Wr[i]))); }
  return ML;
}
const gam = (v) => Math.round(255 * clamp(v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055, 0, 1));
// Γ (нм) ба далайц (0..1, sin²2θ) → css өнгө; base — PPL өнгө (шингээлт) үржвэр
function mlColor(G0, amp, base) {
  const T = mlLUT(), i = clamp(G0 / 10, 0, 300), a = Math.floor(i), f = i - a, A = T[a], B = T[Math.min(300, a + 1)], b = base ? h2r(base).map((v) => (v / 255) ** 2.2) : [1, 1, 1];
  return `rgb(${[0, 1, 2].map((k) => gam((A[k] + (B[k] - A[k]) * f) * amp * b[k] * 1.25)).join(",")})`;
}
const mlName = (G0) => G0 < 60 ? "хар" : G0 < 200 ? "1-р эрэмбийн саарал" : G0 < 300 ? "1-р эрэмбийн цагаан" : G0 < 450 ? "1-р эрэмбийн шар" : G0 < 560 ? "1-р эрэмбийн улаан" : G0 < 650 ? "2-р эрэмбийн ягаан-хөх" : G0 < 800 ? "2-р эрэмбийн цэнхэр-ногоон" : G0 < 1100 ? "2-р эрэмбийн шар-улаан" : G0 < 1650 ? "3-р эрэмбийн" : "өндөр эрэмбийн цагаан";
const niceLen = (t) => { const m = 10 ** Math.floor(Math.log10(t)), r = t / m; return (r >= 5 ? 5 : r >= 2 ? 2 : 1) * m; };

const OBJ_LIGHT = [["4×", 40, 4500, 40], ["10×", 100, 1800, 9], ["40×", 400, 450, 1.6], ["100× тос", 1000, 180, 0.7]];
const OBJ_STEREO = [["×10", 10, 20000, 400], ["×20", 20, 10000, 160], ["×30", 30, 6700, 90], ["×50", 50, 4000, 45]];
const MODES = {};

L.sim("micro", (X, mode, sub) => {
  const K = core(X, mode, sub || "");
  return K.build((MODES[mode] || MODES.onion)(K, X, sub || ""));
});

/* ======================= нийтлэг цөм ======================= */
function core(X, mode, sub) {
  const K = { X, mode, sub, rng, U, G, pois, pickW, mix, rgba, voronoi, polyPath, polyArea, shrink, scatter, vnoise, fbm, clamp, lerp, TAU, hash, mlColor, mlName, FONT,
    field: 0, zoom: 1, ver: 0, seed: hash(mode + ":" + sub), counted: new Set(), dirty: true, data: null, B: {} };
  let C = null, ov = null, off = null, oc = null, dpr = 1, OW = 300, OH = 300, cache = null, cacheKey = "", patt = null, acc = 1, monT = 0, af = null, scr = null, sc = null, noiseCv = null, tmp = null;
  K.o = () => K.objs[X.p.obj ?? C.obj0 ?? 0] || K.objs[0];
  K.sseed = () => (K.seed ^ hash(C.skey ? C.skey() : "")) >>> 0;
  K.regen = () => { const r = rng(K.sseed()); K.data = C.world ? C.world.gen(r) : C.gen ? C.gen(r) : null; K.inval(); };
  K.inval = () => { K.ver++; K.dirty = true; };
  K.center = (f = K.field) => { if (C.center) return C.center(f); const w = C.world || { tw: 1000, th: 1000 }; if (!f) return [w.tw * 0.5, w.th * 0.5]; const r = rng(K.seed * 7 + f * 7919); return [U(r, 0, w.tw), U(r, 0, w.th)]; };
  K.zf = (f = K.field) => { const r0 = rng(K.seed + 101), r1 = rng(K.seed + f * 31 + 7); return Math.round((U(r0, -9, 9) + (f ? U(r1, -0.8, 0.8) : 0)) * 2) / 2; };
  K.blur = () => { if (C.noFocus) return 0; const d = Math.abs((X.p.focus ?? 0) - K.zf()), dof = K.o()[3]; return clamp((d - dof * 0.5) / dof, 0, 5) * 1.5 + (C.extraBlur ? C.extraBlur() : 0); };
  K.sharp = () => Math.round(100 * Math.exp(-K.blur() / 1.6));
  K.geom = () => { const o = K.o(), fov = o[2] / K.zoom, k = Math.min(OW, OH) / fov, [cx, cy] = K.center(); return { fov, k, cx, cy, hw: OW / 2 / k, hh: OH / 2 / k, area: C.round === false ? (OW / k) * (OH / k) : Math.PI * (fov / 2) ** 2 }; };
  // жагсаалтын объектуудаас харагдаж буй талбайд (тойрог/тэгш өнцөгт) төв нь орсныг давтах (үечилсэн дүрсийг тооцно)
  K.each = (list, fn, shrinkR = 1) => {
    const g = K.geom(), tw = C.world?.tw || 1e12, th = C.world?.th || 1e12, rr = (C.round === false ? Math.max(g.hw, g.hh) : g.fov / 2) * shrinkR, rr2 = rr * rr;
    for (const o of list) for (let ix = Math.ceil((g.cx - rr - o.x) / tw); o.x + ix * tw <= g.cx + rr; ix++) for (let iy = Math.ceil((g.cy - rr - o.y) / th); o.y + iy * th <= g.cy + rr; iy++) {
      const x = o.x + ix * tw, y = o.y + iy * th, dx = x - g.cx, dy = y - g.cy;
      if (C.round === false ? (Math.abs(dx) <= g.hw * shrinkR && Math.abs(dy) <= g.hh * shrinkR) : dx * dx + dy * dy <= rr2) fn(o, x, y);
    }
  };
  K.vgrid = (r, nc, nr, W, H, jx = 0.3, jy = 0.3, stag = 0) => {
    const dx = W / nc, dy = H / nr, P = [];
    for (let j = 0; j < nr; j++) for (let i = 0; i < nc; i++) P.push([((i + 0.5 + (j % 2) * stag + U(r, -jx, jx)) * dx + W) % W, ((j + 0.5 + U(r, -jy, jy)) * dy + H) % H]);
    return P.map(([px, py], idx) => { const i0 = idx % nc, j0 = (idx / nc) | 0, nb = [];
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { if (!di && !dj) continue; const q = P[((j0 + dj + nr) % nr) * nc + (i0 + di + nc) % nc];
        let ex = q[0] - px, ey = q[1] - py; ex -= W * Math.round(ex / W); ey -= H * Math.round(ey / H); nb.push([ex, ey]); }
      const R0 = 3 * Math.max(dx, dy); let poly = [[-R0, -R0], [R0, -R0], [R0, R0], [-R0, R0]];
      for (const [ex, ey] of nb) poly = clipHalf(poly, ex, ey);
      let rr = 0; for (const [x, y] of poly) rr = Math.max(rr, Math.hypot(x, y));
      return { x: px, y: py, r: rr, i: idx, poly: poly.map(([x, y]) => [x + px, y + py]) }; });
  };
  K.drip = (c) => { const x = C.scopeX ?? 0.4; X.drop([x, 3.6, 0.57], 2.5, c); };
  K.mis = (n) => Math.max(0, n + Math.round(X.noise(0.015 * n + 0.35)));
  K.vis = (V, x, y, r) => x + r >= V.bx0 && x - r <= V.bx1 && y + r >= V.by0 && y - r <= V.by1;
  // хавтангийн ирмэгийг давсан объектыг эсрэг талд нь давтаж зурна (үечилсэн хэв)
  K.wrap = (c, V, list, fn) => {
    const tw = C.world.tw, th = C.world.th;
    for (const o of list) { const r = o.r || 0, xs = [0], ys = [0];
      if (o.x - r < 0) xs.push(tw); if (o.x + r > tw) xs.push(-tw); if (o.y - r < 0) ys.push(th); if (o.y + r > th) ys.push(-th);
      for (const ox of xs) for (const oy of ys) { if (!K.vis(V, o.x + ox, o.y + oy, r)) continue;
        if (ox || oy) { c.save(); c.translate(ox, oy); fn(o); c.restore(); } else fn(o); } }
  };
  K.markField = () => { if (K.counted.has(K.field)) { X.note("Энэ талбайг тоолсон — «Талбай солих» дарж шинэ талбай сонгоно уу", true); return false; } K.counted.add(K.field); return true; };
  K.len = (v, d) => { const u = K.unit; if (u === "нм") return v >= 1000 ? `${+(v / 1000).toFixed(d ?? 2)} мкм` : `${+v.toFixed(d ?? (v < 10 ? 1 : 0))} нм`;
    return v >= 1000 ? `${+(v / 1000).toFixed(d ?? 2)} мм` : v < 1 ? `${Math.round(v * 1000)} нм` : `${+v.toFixed(d ?? (v < 10 ? 1 : 0))} мкм`; };
  K.cnt = (v) => K.B.cnt?.scr.set(["ТООЛУУР", String(v).padStart(4, "0")]);

  function paintTiles(c, V) {
    const w = C.world, tw = w.tw, th = w.th, k = V.k, R = Math.hypot(V.W, V.H) / 2 / k;
    const x0 = V.cx - R, x1 = V.cx + R, y0 = V.cy - R, y1 = V.cy + R, cw = Math.ceil(tw * k * dpr), ch = Math.ceil(th * k * dpr);
    if (cw < 4 || ch < 4) return; // хэт жижиг — зөвхөн дэвсгэр өнгө
    if (cw <= 1024 && ch <= 1024 && cw >= 4 && ch >= 4 && typeof DOMMatrix !== "undefined") {
      const key = cw + "x" + ch + "|" + K.ver;
      if (key !== cacheKey) {
        cache ||= document.createElement("canvas"); cache.width = cw; cache.height = ch; const cc = cache.getContext("2d");
        cc.setTransform(1, 0, 0, 1, 0, 0); cc.clearRect(0, 0, cw, ch); cc.setTransform(cw / tw, 0, 0, ch / th, 0, 0);
        w.draw(cc, Object.assign({}, V, { bx0: -1e9, by0: -1e9, bx1: 1e9, by1: 1e9, tile: true }), K.data); cacheKey = key; patt = null;
      }
      if (!patt) { patt = c.createPattern(cache, "repeat"); patt.setTransform?.(new DOMMatrix([tw / cw, 0, 0, th / ch, 0, 0])); }
      c.fillStyle = patt; c.fillRect(x0, y0, x1 - x0, y1 - y0);
    } else {
      for (let ty = Math.floor(y0 / th); ty * th < y1; ty++) for (let tx = Math.floor(x0 / tw); tx * tw < x1; tx++) {
        c.save(); c.translate(tx * tw, ty * th); c.beginPath(); c.rect(0, 0, tw, th); c.clip();
        w.draw(c, Object.assign({}, V, { bx0: x0 - tx * tw, by0: y0 - ty * th, bx1: x1 - tx * tw, by1: y1 - ty * th }), K.data); c.restore();
      }
    }
  }
  function drawBlur(c, src, b) {
    if (b < 0.35) { c.drawImage(src, 0, 0); return; }
    if (HASF) { c.filter = `blur(${b.toFixed(2)}px)`; c.drawImage(src, 0, 0); c.filter = "none"; return; }
    const f = 1 / (1 + b * 0.55), w = Math.max(8, Math.round(src.width * f)), h = Math.max(8, Math.round(src.height * f));
    tmp ||= document.createElement("canvas"); tmp.width = w; tmp.height = h; const t = tmp.getContext("2d"); t.imageSmoothingQuality = "high"; t.drawImage(src, 0, 0, w, h);
    c.imageSmoothingQuality = "high"; c.drawImage(tmp, 0, 0, src.width, src.height);
  }
  function makeNoise() { noiseCv = document.createElement("canvas"); noiseCv.width = noiseCv.height = 256; const nc = noiseCv.getContext("2d"), im = nc.createImageData(256, 256), r = rng(77);
    for (let i = 0; i < im.data.length; i += 4) { const v = r() < 0.5 ? 0 : 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = Math.round(r() * 255); } nc.putImageData(im, 0, 0); }
  function render(t) {
    const g = K.geom(), V = { k: g.k, fov: g.fov, cx: g.cx, cy: g.cy, W: OW, H: OH, t, P: X.p, px: 1 / g.k, rot: C.rot ? C.rot() : 0, o: K.o(), zoom: K.zoom, dpr };
    K.V = V;
    oc.setTransform(1, 0, 0, 1, 0, 0); oc.globalCompositeOperation = "source-over"; oc.globalAlpha = 1;
    oc.fillStyle = C.bg ? C.bg(V) : "#f3efe6"; oc.fillRect(0, 0, off.width, off.height);
    const s = dpr * g.k; oc.setTransform(s, 0, 0, s, dpr * OW / 2, dpr * OH / 2); if (V.rot) oc.rotate(V.rot); oc.translate(-g.cx, -g.cy);
    if (C.paint) C.paint(oc, V); else if (C.world) paintTiles(oc, V);
    C.live?.(oc, V);
    oc.setTransform(1, 0, 0, 1, 0, 0); oc.globalAlpha = 1;
    // гэрэлтүүлэг: бүдэг → харанхуй, хэт их → цайрч контраст алдагдана; флуоресценц — экспозицийн өсгөлт
    if (C.gain) { const gn = C.gain(V); if (gn < 1) { oc.fillStyle = `rgba(0,0,0,${(1 - gn).toFixed(3)})`; oc.fillRect(0, 0, off.width, off.height); }
      else if (gn > 1.02) { oc.globalCompositeOperation = "lighter"; let gg = gn - 1; while (gg > 0.02) { oc.globalAlpha = Math.min(1, gg); oc.drawImage(off, 0, 0); gg -= 1; } oc.globalAlpha = 1; oc.globalCompositeOperation = "source-over"; } }
    else if (!C.noLight) { const e = (X.p.light ?? 65) / (C.lightOpt || 65);
      if (e < 1) { oc.fillStyle = `rgba(0,0,0,${(0.92 * (1 - e) ** 0.9).toFixed(3)})`; oc.fillRect(0, 0, off.width, off.height); }
      else if (e > 1.12) { oc.fillStyle = `rgba(255,255,255,${Math.min(0.72, (e - 1.12) * 0.95).toFixed(3)})`; oc.fillRect(0, 0, off.width, off.height); } }
    const c = ov.ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    if (C.scan) { // растр скан: шинэ дүрс мөр мөрөөр буух
      if (!scr) { scr = document.createElement("canvas"); scr.width = off.width; scr.height = off.height; sc = scr.getContext("2d"); sc.fillStyle = "#000"; sc.fillRect(0, 0, scr.width, scr.height); K.scanY0 = K.scanY || 0; }
      const y0 = Math.floor(K.scanY0 * scr.height), y1 = Math.floor(K.scanY * scr.height);
      const blit = (a, b) => { if (b <= a) return; sc.save(); sc.beginPath(); sc.rect(0, a, scr.width, b - a); sc.clip(); sc.fillStyle = "#000"; sc.fillRect(0, a, scr.width, b - a); drawBlur(sc, off, K.blur() * dpr); sc.restore(); };
      if (y1 >= y0) blit(y0, y1); else { blit(y0, scr.height); blit(0, y1); }
      K.scanY0 = K.scanY; c.drawImage(scr, 0, 0);
    } else { c.fillStyle = C.dark ? "#000" : "#ddd"; c.fillRect(0, 0, ov.cv.width, ov.cv.height); drawBlur(c, off, K.blur() * dpr); }
    if (C.grain) { const n = C.grain(V); if (n > 0.01) { noiseCv || makeNoise(); c.globalAlpha = Math.min(1, n); const ox = Math.random() * 256, oy = Math.random() * 256;
      for (let x = -ox; x < ov.cv.width; x += 256) for (let y = -oy; y < ov.cv.height; y += 256) c.drawImage(noiseCv, x, y); c.globalAlpha = 1; } }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); hud(c, V); C.hud?.(c, V);
    if (C.scan) { c.fillStyle = "rgba(120,255,160,.55)"; c.fillRect(0, K.scanY * OH, OW, 1.2); }
    if (K.B.mon && t - monT > 0.24) { monT = t; toMonitor(V); }
  }
  function hud(c, V) {
    const round = C.round !== false, light = !C.dark;
    if (round) { const gr = c.createRadialGradient(OW / 2, OH / 2, OW * 0.34, OW / 2, OH / 2, OW * 0.5); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,.62)"); c.fillStyle = gr; c.fillRect(0, 0, OW, OH); }
    if (C.noHud) return;
    const L0 = niceLen(V.fov * 0.24), px = L0 * V.k, x = OW / 2 - px / 2, y = OH * (round ? 0.85 : 0.93), lab = K.len(L0);
    c.fillStyle = light ? "rgba(255,255,255,.8)" : "rgba(0,0,0,.55)"; c.fillRect(x - 3, y - 3, px + 6, 9);
    c.fillStyle = light ? "#111827" : "#f8fafc"; c.fillRect(x, y, px, 3); c.fillRect(x, y - 3, 1.5, 9); c.fillRect(x + px - 1.5, y - 3, 1.5, 9);
    c.font = FONT(11, 800); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
    const txt = (s, tx, ty) => { c.lineWidth = 3; c.strokeStyle = light ? "rgba(255,255,255,.85)" : "rgba(0,0,0,.7)"; c.strokeText(s, tx, ty); c.fillStyle = light ? "#111827" : "#f8fafc"; c.fillText(s, tx, ty); };
    txt(lab, OW / 2, y - 6);
    txt(C.magText ? C.magText(V) : `×${V.o[1]}${K.zoom > 1 ? " · камер ×" + K.zoom : ""}`, OW / 2, round ? OH * 0.12 : 16);
  }
  function toMonitor(V) {
    const m = K.B.mon, c = m.ctx, W = m.W, H = m.H; c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    const s = H - 48, ar = OW / OH, iw = ar >= 1 ? s : s * ar, ih = ar >= 1 ? s / ar : s, ix = 24, iy = (H - ih) / 2;
    c.save(); if (C.round !== false) { c.beginPath(); c.arc(ix + iw / 2, iy + ih / 2, iw / 2, 0, TAU); c.clip(); } c.drawImage(ov.cv, ix, iy, iw, ih); c.restore();
    const tx = ix + iw + 28; c.fillStyle = "#93c5fd"; c.font = FONT(30, 800); c.textAlign = "left"; c.textBaseline = "top";
    c.fillText((C.monTitle || C.title || "").slice(0, 26), tx, 30);
    c.fillStyle = "#e2e8f0"; c.font = FONT(27, 700);
    const lines = C.monLines ? C.monLines() : [`Томруулалт ×${V.o[1]}${K.zoom > 1 ? " (камер ×" + K.zoom + ")" : ""}`, `Талбай ⌀ ${K.len(V.fov)}`, `Талбай № ${K.field + 1}`].concat(C.monInfo ? C.monInfo() : []);
    lines.slice(0, 8).forEach((l, i) => c.fillText(String(l).slice(0, 30), tx, 84 + i * 40));
    m.refresh();
  }
  K.render = () => { K.dirty = true; acc = 1; };
  K.ovEl = () => ov;

  K.build = (cfg) => {
    C = cfg; K.C = C; const inst0 = C.inst || "light";
    K.unit = C.unit || "мкм";
    K.objs = C.objs || (inst0 === "stereo" ? OBJ_STEREO : OBJ_LIGHT);
    OW = C.ow || 300; OH = C.oh || 300;
    ov = X.overlay({ title: C.ovTitle || (inst0 === "stereo" ? "Стерео микроскопын окуляр" : "Окулярын харагдац"), round: C.round !== false, w: OW, h: OH });
    dpr = ov.cv.width / OW; off = document.createElement("canvas"); off.width = ov.cv.width; off.height = ov.cv.height; oc = off.getContext("2d");
    bench(K, C);
    const cp = [];
    if (!C.noObj) cp.push({ k: "obj", n: C.objName || "Объектив", opts: K.objs.map((o, i) => [i, C.objLabel ? C.objLabel(o) : `${o[0]} (×${o[1]})`]), v: C.obj0 ?? 1 });
    if (!C.noFocus) cp.push({ k: "focus", n: C.focusName || "Нарийн шураг (фокус)", u: C.focusU || "мкм", min: -20, max: 20, step: 0.5, v: 0 });
    if (!C.noLight) cp.push({ k: "light", n: C.lightName || "Гэрэл / диафрагм", u: C.lightU || "%", min: C.lightMin ?? 5, max: C.lightMax ?? 100, step: C.lightStep || 5, v: C.light0 ?? 65 });
    const acts = (C.actions || []).slice();
    if (C.fields !== false) acts.push({ k: "field", n: "Талбай солих", icon: "shuffle" });
    if (!C.noFocus) acts.push({ k: "af", n: "Фокус олох", icon: "eye" });
    if (C.zoom) acts.push({ k: "zoom", n: "Камер ×1", icon: "search" });
    acts.push({ k: "rec", n: "Бүртгэх", icon: "rec" });
    const B = K.B;
    const inst = {
      title: C.title, goal: C.goal, kit: C.kit, theory: C.theory, safety: C.safety, steps: C.steps,
      params: (C.params || []).concat(cp), actions: acts, chart: C.chart ?? null, cols: C.cols,
      view: C.view || { pos: [3.4, 7.6, 14.2], target: [1.1, 2.4, 0] },
      reset() {
        K.field = 0; K.zoom = 1; K.counted.clear(); af = null; scr = null; X.act("zoom", { n: "Камер ×1" });
        X.plotClear(); X.result(null); K.regen(); C.reset?.(); K.dirty = true; acc = 1; X.step(0);
      },
      onParam(k, v) {
        if (k === "obj") { K.dirty = true; if (C.objStep !== false) X.step(C.objStep ?? 1); }
        if (k === "focus" && K.sharp() > 80 && C.focusStep !== false) X.step(C.focusStep ?? 1);
        if (k === "light" || k === "focus") K.dirty = true;
        if ((C.regenOn || []).includes(k)) K.regen();
        C.onParam?.(k, v); K.dirty = true;
      },
      onAction(k, down) {
        if (k === "field") { K.field++; K.dirty = true; scr && (K.scanY0 = K.scanY); C.onField?.(); if (C.fieldStep !== false) X.step(C.fieldStep ?? 2); }
        else if (k === "af") af = { a: X.p.focus ?? 0, b: K.zf(), t: 0 };
        else if (k === "zoom") { K.zoom = K.zoom >= 4 ? 1 : K.zoom * 2; X.act("zoom", { n: `Камер ×${K.zoom}` }); K.dirty = true; }
        else if (k === "rec") C.rec?.();
        else C.onAction?.(k, down);
        K.dirty = true;
      },
      tick(dt, t) {
        if (af) { af.t = Math.min(1, af.t + dt / 0.7); const v = Math.round(lerp(af.a, af.b, 1 - (1 - af.t) ** 3) * 2) / 2; if (v !== X.p.focus) { X.setParam("focus", v); K.dirty = true; } if (af.t >= 1) { af = null; if (C.focusStep !== false) X.step(C.focusStep ?? 1); } }
        if (C.scan) { const T = C.scanTime ? C.scanTime() : 2; K.scanY = ((K.scanY ?? 0) + dt / T) % 1; }
        C.tick?.(dt, t);
        B.anim?.(dt, t);
        acc += dt;
        if (acc >= 0.1 && (K.dirty || C.animated || C.scan)) { acc = 0; K.dirty = false; try { render(t); } catch (e) { console.error(e); } }
      },
      read() { const o = K.o(), g = K.geom(); return (C.noObj ? [] : [["Томруулалт", `×${o[1]}${K.zoom > 1 ? "·" + K.zoom : ""}`, "⌀ " + K.len(g.fov)]]).concat(C.read ? C.read() : []); },
      busy: () => !!af || !!(C.busy && C.busy()),
      snap: () => ({ f: K.field, z: K.zoom, c: [...K.counted], m: C.snap ? C.snap() : null }),
      load(s) { if (!s) return; K.field = s.f || 0; K.zoom = s.z || 1; K.counted = new Set(s.c || []); C.load?.(s.m); K.dirty = true; },
      dispose() { C.dispose?.(); },
    };
    K.inst = inst; return inst;
  };
  return K;
}

/* ======================= 3D: тавцан, багаж ======================= */
function bench(K, C) {
  const X = K.X, T = X.T, inst = C.inst || "light", B = K.B, sx = C.scopeX ?? 0.4;
  const addM = (o, parent, x, y, z) => { o.position.set(x, y, z); parent.add(o); return o; };
  const glowMat = (c, op) => new T.MeshBasicMaterial({ color: X.col(c), transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const cycleObj = () => { const n = ((X.p.obj ?? 0) + 1) % K.objs.length; X.setParam("obj", n); K.inst.onParam("obj", n); };
  const anims = [];
  B.anim = (dt, t) => { for (const f of anims) f(dt, t); };
  if (["light", "fluo", "pol", "metal"].includes(inst)) {
    const m = X.microscope(); m.g.scale.setScalar(1.45); X.add(m.g, sx, 0, 0.2); B.m = m;
    X.tag(m.g, { fluo: "Флуоресцент микроскоп (эпи-гэрэлтүүлэг)", pol: "Поляризацын микроскоп", metal: "Металлографийн микроскоп (тусгах гэрэл)" }[inst] || "Гэрлийн микроскоп (окуляр ×10)");
    X.tag(m.turret, "Объективын револьвер — дарж солих", cycleObj);
    const gm = glowMat(inst === "fluo" ? "#3b5bff" : "#fff1c2", 0.3), cone = new T.Mesh(new T.CylinderGeometry(0.07, 0.2, 1.15, 20, 1, true), gm);
    addM(cone, m.g, 0, 0.97, 0.25); B.glow = gm;
    m.slide.mesh.userData.tag = "Шилэн бэлдмэл (бүрхүүл шилтэй)";
    const sl = m.slide.mesh, sl0 = sl.position.x; let tur = 0, slx = sl0, rot = 0;
    if (inst === "fluo") {
      const hs = X.rbox(0.8, 0.75, 1.1, 0.1, "#334155", { r: 0.4 }); addM(hs, m.g, 0, 2.95, -1.75); X.tag(hs, "Гэрлийн эх үүсвэр (LED / мөнгөн усны чийдэн)");
      for (let i = 0; i < 4; i++) addM(X.box(0.82, 0.04, 0.9, "#1f2937"), m.g, 0, 3.12 + i * 0.13, -1.75);
      const cube = X.rbox(0.62, 0.32, 0.5, 0.05, "#111827"); addM(cube, m.g, 0, 3.55, 0.05); X.tag(cube, "Шүүлтүүрийн куб (өдөөх / ялгаруулах)");
      const ex = glowMat("#4f7cff", 0.5), ec = new T.Mesh(new T.CylinderGeometry(0.1, 0.03, 0.8, 16, 1, true), ex); addM(ec, m.g, 0, 2.15, 0.25); B.exc = ex;
    }
    if (inst === "pol") {
      const disc = X.cyl(0.78, 0.78, 0.05, "#111827", { r: 0.4 }); addM(disc, m.g, 0, 1.66, 0.25); B.disc = disc;
      const tick = X.box(0.05, 0.02, 0.22, "#f8fafc"); addM(tick, disc, 0, 0.05, 0.62);
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12, tk = X.box(0.03, 0.015, 0.1, "#cbd5e1"); tk.rotation.y = a; addM(tk, disc, Math.sin(a) * 0.72, 0.05, Math.cos(a) * 0.72); }
      sl.position.y = 1.73; X.tag(disc, "Эргэдэг ширээ (360°) — «Ширээ эргүүлэх» товч");
      const pz = new T.Mesh(new T.TorusGeometry(0.26, 0.05, 8, 28), X.mat("#0f172a")); pz.rotation.x = Math.PI / 2; addM(pz, m.g, 0, 1.25, 0.25); X.tag(pz, "Поляризатор (доод николь)");
      const an = X.rbox(0.36, 0.12, 0.5, 0.03, "#b45309"); addM(an, m.g, 0.28, 3.62, 0.02); B.an = an; X.tag(an, "Анализатор (дээд николь) — дарж оруулах/гаргах", () => K.inst.onAction("xpl"));
    }
    if (inst === "metal") {
      sl.visible = false;
      const puck = X.cyl(0.36, 0.36, 0.32, "#c7cdd6", { m: 0.85, r: 0.22 }); addM(puck, m.g, 0, 1.67, 0.25); X.tag(puck, "Өнгөлж, сийлсэн металл дээж (бакелит хэвэнд)");
      addM(X.cyl(0.42, 0.42, 0.26, "#1f2937", { r: 0.6 }), m.g, 0, 1.66, 0.25);
      const il = X.rbox(0.55, 0.45, 0.85, 0.06, "#e2e8f0"); addM(il, m.g, 0, 3.5, -0.15); X.tag(il, "Тусгах гэрлийн гэрэлтүүлэгч");
      const lh = X.rbox(0.5, 0.5, 0.7, 0.08, "#334155"); addM(lh, m.g, 0, 3.55, -0.85);
    }
    anims.push((dt) => {
      const k = 1 - Math.exp(-dt * 7);
      tur = lerp(tur, -(X.p.obj ?? 0) * Math.PI / 2, k); m.turret.rotation.y = tur;
      slx = lerp(slx, sl0 + (((K.field * 0.37) % 0.56) - 0.28) * 0.6, k); sl.position.x = slx;
      if (B.glow) B.glow.opacity = C.gain ? 0.06 : 0.05 + (X.p.light ?? 65) / 100 * 0.45;
      if (B.disc) { rot = C.rot ? C.rot() : 0; B.disc.rotation.y = -rot; sl.rotation.y = -rot; }
      if (B.an) B.an.position.x = lerp(B.an.position.x, K.xpl ? 0.12 : 0.42, k);
    });
    paintSlide(K, C.slide || {});
    X.label(C.scopeLabel || "Микроскоп", [sx, 7.3, 0.2]);
  } else if (inst === "stereo") {
    const sg = new T.Group(); X.add(sg, sx, 0, 0.2); B.sg = sg;
    sg.add(X.rbox(2.6, 0.32, 2.9, 0.1, "#f1f5f9", { r: 0.45 }));
    const plate = X.cyl(0.9, 0.9, 0.04, C.plate || "#f8fafc", { r: 0.3 }); addM(plate, sg, 0, 0.32, 0.25); X.tag(plate, "Ширээний хавтан (доороос гэрэлтэнэ)");
    const pg = glowMat("#fff7dd", 0.35), pgl = new T.Mesh(new T.CircleGeometry(0.85, 32), pg); pgl.rotation.x = -Math.PI / 2; addM(pgl, sg, 0, 0.365, 0.25); B.glow = pg;
    addM(X.cyl(0.13, 0.13, 4.6, "#cbd5e1", { m: 0.8, r: 0.3 }), sg, 0, 0.3, -1.1);
    addM(X.rbox(0.55, 0.6, 1.4, 0.08, "#e2e8f0", { r: 0.4 }), sg, 0, 2.75, -0.62);
    const head = X.rbox(1.3, 0.95, 1.15, 0.16, "#f8fafc", { r: 0.4 }); addM(head, sg, 0, 2.7, 0.25); X.tag(head, "Стерео микроскоп (томруулалт ×10–×50)");
    addM(X.cyl(0.36, 0.42, 0.45, "#1f2937", { m: 0.4 }), sg, 0, 2.27, 0.25);
    const ring = new T.Mesh(new T.TorusGeometry(0.46, 0.06, 8, 32), X.mat("#e5e7eb", { e: "#fffbe6", ei: 1.4 })); ring.rotation.x = Math.PI / 2; addM(ring, sg, 0, 2.22, 0.25); X.tag(ring, "Цагираг LED гэрэл");
    [-0.22, 0.22].forEach((x) => { const ep = X.cyl(0.13, 0.13, 0.95, "#1f2937", { r: 0.4 }); ep.rotation.x = 0.62; addM(ep, sg, x, 3.5, 0.62); });
    const zk = X.cyl(0.27, 0.27, 0.2, "#334155"); zk.rotation.z = Math.PI / 2; addM(zk, sg, 0.74, 2.95, 0.25); X.tag(zk, "Томруулгын бариул — дарж солих", cycleObj); B.zk = zk;
    [-1, 1].forEach((s) => { const fk = X.cyl(0.3, 0.3, 0.16, "#475569"); fk.rotation.z = Math.PI / 2; addM(fk, sg, s * 0.38, 2.85, -0.62); });
    B.stageY = 0.36; B.stage = plate;
    anims.push((dt) => { B.glow.opacity = 0.05 + (X.p.light ?? 65) / 100 * 0.4; zk.rotation.x = lerp(zk.rotation.x, (X.p.obj ?? 0) * 0.9, 1 - Math.exp(-dt * 6)); });
    X.label(C.scopeLabel || "Стерео микроскоп", [sx, 4.9, 0.2]);
  } else if (inst === "tem") {
    const tg = new T.Group(); X.add(tg, -1.6, 0, -0.8); B.tg = tg;
    tg.add(X.rbox(3.0, 2.2, 2.6, 0.15, "#dfe5ec", { r: 0.5 }));
    const desk = X.rbox(3.4, 0.16, 1.6, 0.05, "#cbd5e1"); addM(desk, tg, 0, 2.2, 1.0);
    let y = 2.2; const seg = (r, h, c, name) => { const s = X.cyl(r, r, h, c, { m: 0.35, r: 0.35 }); addM(s, tg, 0, y, -0.2); if (name) X.tag(s, name); y += h; return s; };
    const ch = seg(0.95, 1.1, "#cbd5e1", "Харах камер — фосфорт дэлгэц, CCD камер");
    const win = new T.Mesh(new T.CircleGeometry(0.32, 28), glowMat("#44ff88", 0.5)); win.position.set(0, 2.75, 0.76); tg.add(win); B.phos = win.material;
    const wr = new T.Mesh(new T.TorusGeometry(0.34, 0.05, 8, 28), X.mat("#475569", { m: 0.5 })); wr.position.set(0, 2.75, 0.75); tg.add(wr);
    seg(0.62, 0.8, "#e2e8f0", "Проекцын линз");
    seg(0.72, 0.95, "#cbd5e1", "Объектив линз ба дээжийн хэсэг");
    const rod = X.cyl(0.06, 0.06, 1.3, "#94a3b8", { m: 0.85, r: 0.2 }); rod.rotation.z = Math.PI / 2; addM(rod, tg, 0.95, 4.45, -0.2); X.tag(rod, "Дээжийн баригч (торон дээж)");
    addM(X.cyl(0.12, 0.12, 0.2, "#1f2937"), tg, 1.6, 4.35, -0.2).rotation.z = Math.PI / 2;
    seg(0.55, 1.0, "#e2e8f0", "Конденсор линз");
    seg(0.48, 0.9, "#cbd5e1", "Электрон буу (LaB₆ катод), 200 кВ");
    const dome = X.lathe([[0.48, 0], [0.4, 0.25], [0.18, 0.42], [0.001, 0.46]], "#cbd5e1", { m: 0.35, r: 0.35 }); addM(dome, tg, 0, y, -0.2);
    tg.add(X.tube([[0, y + 0.4, -0.2], [0.4, y + 0.9, -0.6], [1.6, y - 0.5, -1.0], [2.0, 0.6, -1.1]], 0.07, "#1f2937"));
    const bin = X.cyl(0.1, 0.1, 0.7, "#1f2937"); bin.rotation.x = 1.0; addM(bin, tg, 0, 3.0, 1.05);
    B.stageY = 4.4;
    X.label("Нэвтрэх электрон микроскоп (ТЭМ)", [-1.6, y + 0.9, -0.8]);
    anims.push((dt, t) => { B.phos.opacity = 0.15 + (X.p.light ?? 60) / 100 * 0.6 + 0.04 * Math.sin(t * 7); });
  } else if (inst === "sem") {
    const sg = new T.Group(); X.add(sg, -1.4, 0, -0.5); B.sg = sg;
    sg.add(X.rbox(2.4, 1.9, 2.2, 0.12, "#e2e8f0", { r: 0.45 }));
    const door = X.rbox(1.6, 1.3, 0.1, 0.05, "#cbd5e1"); addM(door, sg, 0, 0.3, 1.12); X.tag(door, "Вакуум камерын хаалга");
    const wnd = new T.Mesh(new T.CircleGeometry(0.24, 24), glowMat("#9ec5ff", 0.25)); wnd.position.set(0, 1.05, 1.18); sg.add(wnd);
    const hd = X.cyl(0.05, 0.05, 0.8, "#94a3b8", { m: 0.8 }); hd.rotation.z = Math.PI / 2; addM(hd, sg, 0, 0.6, 1.24);
    const col = X.cyl(0.42, 0.55, 2.4, "#cbd5e1", { m: 0.4, r: 0.3 }); addM(col, sg, 0, 1.9, -0.1); X.tag(col, "Электрон багана (буу, конденсор, скан ороомог)");
    addM(X.lathe([[0.42, 0], [0.3, 0.3], [0.001, 0.38]], "#cbd5e1", { m: 0.4 }), sg, 0, 4.3, -0.1);
    const det = X.cyl(0.11, 0.11, 0.9, "#475569"); det.rotation.z = 0.9; addM(det, sg, 1.25, 1.7, 0.2); X.tag(det, "Эверхарт-Торнли (SE) детектор");
    const pump = X.cyl(0.38, 0.38, 1.0, "#64748b", { m: 0.5 }); addM(pump, sg, 1.9, 0, -0.6); X.tag(pump, "Турбомолекул вакуум насос");
    sg.add(X.tube([[1.9, 1.0, -0.6], [1.6, 1.4, -0.6], [1.2, 1.2, -0.6]], 0.08, "#94a3b8"));
    B.stageY = 1.0; X.label("Растр электрон микроскоп (РЭМ)", [-1.4, 5.2, -0.5]);
    anims.push((dt, t) => { wnd.material.opacity = 0.18 + 0.06 * Math.sin(t * 3); });
  } else if (inst === "afm") {
    const ag = new T.Group(); X.add(ag, -1.6, 0, -0.3); B.ag = ag;
    [[-1.3, -0.9], [1.3, -0.9], [-1.3, 0.9], [1.3, 0.9]].forEach(([x, z]) => addM(X.cyl(0.18, 0.2, 0.35, "#111827", { r: 0.8 }), ag, x, 0, z));
    const slab = X.rbox(3.2, 0.45, 2.4, 0.06, "#4b5563", { r: 0.7 }); addM(slab, ag, 0, 0.35, 0); X.tag(slab, "Чичиргээ тусгаарлах ширээ (боржин хавтан)");
    const base = X.rbox(1.4, 0.3, 1.4, 0.08, "#e5e7eb"); addM(base, ag, 0, 0.8, 0);
    const puck = X.cyl(0.3, 0.3, 0.08, "#9ca3af", { m: 0.8, r: 0.25 }); addM(puck, ag, 0, 1.1, 0.1); X.tag(puck, "Дээж (соронзон суурь дээр)");
    const head = X.rbox(1.1, 0.9, 1.0, 0.1, "#f1f5f9", { r: 0.4 }); addM(head, ag, 0, 1.55, -0.05); X.tag(head, "АХМ толгой: лазер, кантилевер, 4 хэсэгтэй фотодиод");
    [[-0.55, -0.45], [0.55, -0.45], [0, 0.5]].forEach(([x, z]) => addM(X.cyl(0.06, 0.06, 0.55, "#94a3b8", { m: 0.8 }), ag, x, 1.05, z));
    const laser = X.box(0.3, 0.3, 0.4, "#1f2937"); addM(laser, ag, 0.2, 2.45, -0.1);
    const dot = new T.Mesh(new T.SphereGeometry(0.035, 10, 8), glowMat("#ff2a2a", 0.95)); addM(dot, ag, 0, 1.24, 0.12); B.tip = dot;
    const beam = new T.Mesh(new T.CylinderGeometry(0.01, 0.01, 1.3, 6), glowMat("#ff3030", 0.5)); beam.rotation.z = 0.15; addM(beam, ag, 0.1, 1.85, 0.0);
    B.stageY = 1.2; X.label("Атомын хүчний микроскоп (АХМ)", [-1.6, 3.2, -0.3]);
  }
  // компьютерын дэлгэц — камерын шууд дүрс
  if (C.monitor !== false) {
    const mon = X.monitor({ w: C.monW || 3.6, h: C.monH || 2.25 }); X.add(mon.g, C.monX ?? 4.7, 0, C.monZ ?? -1.5, C.monRy ?? -0.45); B.mon = mon;
    X.tag(mon.g, C.monTag || "Компьютер — микроскопын камерын дүрс"); X.label(C.monLabel || "Камерын дүрс", [C.monX ?? 4.7, 1.3 + (C.monH || 2.25) + 0.3, (C.monZ ?? -1.5)]);
  }
  // ширээний чийдэн
  if (C.lamp !== false) {
    const lg = new T.Group(); X.add(lg, -6.3, 0, 1.2, 0.5);
    lg.add(X.cyl(0.55, 0.6, 0.14, "#1f2937", { m: 0.4, r: 0.4 }));
    lg.add(X.tube([[0, 0.12, 0], [0, 1.9, -0.25], [0.15, 3.2, 0.1], [0.9, 3.5, 0.75]], 0.06, "#334155", { m: 0.5 }));
    const shade = X.lathe([[0.1, 0.32], [0.17, 0.2], [0.48, -0.18], [0.5, -0.24]], X.mat("#0f766e", { r: 0.4, side: 2 })); addM(shade, lg, 0.95, 3.45, 0.8); shade.rotation.x = 0.45;
    const bulbOn = X.mat("#fffbe8", { e: "#fff3c4", ei: 1.6 }), bulbOff = X.mat("#e5e7eb"), bulb = X.sphere(0.14, bulbOn); addM(bulb, lg, 0.95, 3.32, 0.86);
    const halo = new T.Mesh(new T.ConeGeometry(1.1, 3.0, 24, 1, true), glowMat("#fff4cf", 0.07)); addM(halo, lg, 1.15, 1.8, 1.25); halo.rotation.x = -0.32;
    let on = true; const tg = () => { on = !on; bulb.material = on ? bulbOn : bulbOff; halo.visible = on; };
    X.tag(lg, "Ширээний чийдэн — дарж асаах/унтраах", tg);
  }
  // будаг, урвалжийн лонх
  (C.stains || []).forEach(([lb, c], i) => { const b = X.bottle({ label: lb, color: c, h: 0.85, r: 0.27 }); X.add(b, -4.7 + i * 0.78, 0, -2.25 + (i % 2) * 0.4); X.tag(b, "Урвалж: " + lb); });
  // бэлдмэлийн хайрцаг, нөөц шил
  if (C.slides !== false) {
    const bx = X.rbox(1.7, 0.24, 1.0, 0.04, "#1e3a8a", { r: 0.5 }); X.add(bx, 3.3, 0, 1.75, -0.2); X.tag(bx, "Бэлдмэлийн хайрцаг");
    for (let i = 0; i < 3; i++) { const s = X.box(1.25, 0.03, 0.42, X.glass()); X.add(s, 3.35 + i * 0.05, 0.25 + i * 0.035, 1.75 - 0.18 + i * 0.16, -0.2);
      const p = X.box(0.32, 0.012, 0.3, C.slide?.color || "#f1d1dc", { op: 0.75 }); X.add(p, 3.35 + i * 0.05 + 0.1, 0.27 + i * 0.035, 1.75 - 0.18 + i * 0.16, -0.2); }
  }
  // гар тоолуур
  if (C.counter) {
    const d = X.device({ w: 1.0, h: 0.62, d: 0.7, color: "#e5e7eb", screen: { w: 0.72, h: 0.3, y: 0.4, px: 200 }, label: "" }); X.add(d.g, 2.0, 0, 2.45, -0.25); B.cnt = d;
    const btn = X.cyl(0.12, 0.12, 0.12, "#dc2626"); btn.position.set(0.3, 0.62, 0); d.g.add(btn); X.tag(d.g, "Гар тоолуур");
    d.scr.set(["ТООЛУУР", "0000"]);
  }
  if (C.bench3d) C.bench3d(B);
}
// шилэн бэлдмэлийн дээд тал (256×256 канвас): дээжийн толбо, шошго
function paintSlide(K, o) {
  const m = K.B.m; if (!m) return; const c = m.slide.ctx;
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#e8eef5"; c.fillRect(0, 0, 256, 256);
  c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 60, 256); c.fillStyle = "#64748b"; for (let i = 0; i < 4; i++) c.fillRect(10, 60 + i * 40, 40, 10);
  c.fillStyle = rgba(o.color || "#e9c9d3", o.op ?? 0.85); c.beginPath(); c.ellipse(150, 128, o.w || 55, o.h || 80, 0, 0, TAU); c.fill();
  c.strokeStyle = "rgba(255,255,255,.9)"; c.lineWidth = 3; c.strokeRect(95, 30, 115, 196);
  m.slide.refresh();
}

/* ======================= горимуудын нийтлэг жижиг туслах ======================= */
const stat = (a) => { const n = a.length; if (!n) return { n: 0, m: 0, sd: 0 }; const m = a.reduce((s, v) => s + v, 0) / n; return { n, m, sd: n > 1 ? Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (n - 1)) : 0 }; };
const pct = (a, b) => b ? a / b * 100 : 0;
const f1 = (v) => (+v).toFixed(1), f0 = (v) => String(Math.round(v));
// сонгино, хусуур, дусаагуур г.м жижиг 3D хэрэгсэл
function props(X, list) {
  for (const [kind, x, z, o = {}] of list) {
    if (kind === "onion") { const g = X.lathe([[0.001, 0], [0.35, 0.08], [0.48, 0.35], [0.38, 0.62], [0.12, 0.82], [0.03, 0.98]], o.c || "#c9893b", { r: 0.5 }); X.add(g, x, 0, z); X.tag(g, "Сонгино"); }
    else if (kind === "dropper") { const g = X.cyl(0.05, 0.05, 0.9, X.glass()); X.add(g, x, 0.06, z).rotation.z = 1.4; const b = X.sphere(0.1, "#111827"); X.add(b, x + 0.5, 0.15, z); X.tag(g, "Дусаагуур пипетк"); }
    else if (kind === "petri") { const p = X.petri({ r: o.r || 0.7, agar: o.agar || "#f1e2b0" }); X.add(p.g, x, 0, z); X.tag(p.g, o.name || "Петрийн аяга"); if (o.paint) { o.paint(p.ctx); p.refresh(); } }
    else if (kind === "beaker") { const v = X.vessel("beaker", { r: o.r || 0.42, h: o.h || 0.9, color: o.c || "#cfe8ff", op: 0.5, level: o.l ?? 0.55 }); X.add(v.g, x, 0, z); X.tag(v.g, o.name || "Химийн аяга"); }
    else if (kind === "tube") { const v = X.vessel("tube", { r: 0.13, h: 1.2, color: o.c || "#fecaca", op: 0.7, level: 0.6 }); X.add(v.g, x, 0, z); X.tag(v.g, o.name || "Сорьц"); }
    else if (kind === "scalpel") { const h = X.box(0.9, 0.05, 0.1, "#94a3b8", { m: 0.8, r: 0.25 }); X.add(h, x, 0, z, 0.4); const bl = X.box(0.35, 0.02, 0.12, "#e5e7eb", { m: 0.9, r: 0.15 }); X.add(bl, x + 0.55, 0, z - 0.25, 0.4); X.tag(h, o.name || "Хусуур, хямсаа"); }
    else if (kind === "box") { const b = X.rbox(o.w || 0.9, o.h || 0.5, o.d || 0.7, 0.05, o.c || "#e2e8f0"); X.add(b, x, 0, z, o.ry || 0); X.tag(b, o.name || "Хайрцаг"); }
  }
}

/* ======================= onion — сонгины хальсны эс ======================= */
MODES.onion = (K, X) => {
  const ST = { none: ["Будаггүй (ус)", "#94a3b8"], iod: ["Иод (Люголийн уусмал)", "#a16207"], mb: ["Метилен цэнхэр", "#1d4ed8"] };
  const meas = [];
  const world = { tw: 1600, th: 1100,
    gen(r) {
      const sxF = 4.2, cells = K.vgrid(r, 7, 21, 1600 / sxF, 1100, 0.18, 0.22, 0.5).map((c) => {
        const poly = c.poly.map(([x, y]) => [x * sxF, y]); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
        const cx = c.x * sxF, cy = c.y; return { x: cx, y: cy, r: c.r * sxF, poly, L: x1 - x0, W: y1 - y0, nx: cx + U(r, -0.28, 0.28) * (x1 - x0), ny: cy + U(r, -0.18, 0.18) * (y1 - y0), na: U(r, 8.5, 11), nb: U(r, 6, 7.8), rot: U(r, -0.4, 0.4), g: Array.from({ length: 6 }, () => [U(r, -0.4, 0.4), U(r, -0.35, 0.35)]) };
      });
      const bub = r() < 0.7 ? [{ x: U(r, 0, 1600), y: U(r, 0, 1100), r: U(r, 70, 150) }] : [];
      return { cells, bub };
    },
    draw(c, V, D) {
      const s = X.p.stain, wall = s === "iod" ? "#8a5a17" : s === "mb" ? "#3b6db8" : "#b8b09c", cyto = s === "iod" ? "rgba(214,160,40,.16)" : s === "mb" ? "rgba(90,140,220,.12)" : "rgba(200,195,180,.06)";
      const nuc = s === "iod" ? "rgba(120,72,10,.72)" : s === "mb" ? "rgba(25,50,140,.8)" : "rgba(150,145,130,.22)";
      K.wrap(c, V, D.cells, (o) => {
        polyPath(c, o.poly, false); c.fillStyle = cyto; c.fill(); c.lineWidth = Math.max(2.6, V.px * 0.9); c.strokeStyle = wall; c.stroke();
        c.lineWidth = Math.max(1.2, V.px * 0.6); c.strokeStyle = s === "none" ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.28)"; polyPath(c, shrink(o.poly, o.x, o.y, 0.96), false); c.stroke();
        c.fillStyle = s === "none" ? "rgba(140,130,110,.18)" : wall; for (const [gx, gy] of o.g) { c.beginPath(); c.arc(o.x + gx * o.L, o.y + gy * o.W, 1.3, 0, TAU); c.fill(); }
        c.beginPath(); c.ellipse(o.nx, o.ny, o.na, o.nb, o.rot, 0, TAU); c.fillStyle = nuc; c.fill(); c.lineWidth = Math.max(0.8, V.px * 0.5); c.strokeStyle = s === "none" ? "rgba(120,115,100,.35)" : nuc; c.stroke();
        c.fillStyle = s === "iod" ? "#4a2a05" : s === "mb" ? "#0b1d5c" : "rgba(120,110,95,.35)"; c.beginPath(); c.arc(o.nx + o.na * 0.25, o.ny - o.nb * 0.15, 2.2, 0, TAU); c.fill();
      });
      for (const b of D.bub) K.wrap(c, V, [b], (o) => { c.beginPath(); c.arc(o.x, o.y, o.r, 0, TAU); c.lineWidth = o.r * 0.12; c.strokeStyle = "rgba(40,40,40,.75)"; c.stroke(); c.lineWidth = o.r * 0.05; c.strokeStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.arc(o.x, o.y, o.r * 0.84, 0, TAU); c.stroke(); });
    } };
  const res = () => { const Ls = stat(meas.map((m) => m[0])), Ws = stat(meas.map((m) => m[1])), Ns = stat(meas.map((m) => m[2]));
    if (Ls.n >= 10) { X.result(`n = ${Ls.n} эс: дундаж урт <b>${f0(Ls.m)} ± ${f0(Ls.sd)} мкм</b>, өргөн <b>${f0(Ws.m)} ± ${f0(Ws.sd)} мкм</b> (урт/өргөн ≈ ${f1(Ls.m / Ws.m)}), цөмийн голч ≈ ${f1(Ns.m)} мкм. Сонгины хальсны эс урт тэгш өнцөгт, том төв вакуольтай; цөм нь эсийн эзэлхүүний ~${f1(100 * (Math.PI / 6 * Ns.m ** 3) / (Ls.m * Ws.m * Ws.m * 0.6))}%.`); X.step(5); } };
  return {
    title: "Сонгины хальсны эсийг ажиглах, хэмжих", inst: "light", obj0: 0, world, regenOn: [],
    goal: "Ургамлын эсийн бүтэц (эсийн хана, цитоплазм, цөм)-ийг будаж ажиглаж, эсийн хэмжээг масштабын зураасаар хэмжих.",
    kit: ["Гэрлийн микроскоп (4×, 10×, 40×)", "Шилэн бэлдмэл, бүрхүүл шил", "Сонгино, хусуур, хямсаа", "Люголийн уусмал (иод)", "Метилен цэнхэр 0.1%", "Нэрмэл ус, дусаагуур, шүүлтүүр цаас"],
    theory: "<p>Сонгины хальсны эпидермис нь нэг давхар, хлоропластгүй эсүүдээс тогтоно. <b>Иод</b> цөм ба цардуулыг шар хүрэн, <b>метилен цэнхэр</b> (суурилаг будаг) нуклейн хүчилтэй цөмийг хөх өнгөөр будна.</p><p>Нийт томруулалт = окуляр × объектив (10 × 40 = ×400). Талбайн голч = FN / M<sub>объ</sub> (FN = 18 мм: 40× → 0.45 мм). Хэмжээ = зураас дээрх урт × (масштаб / зураасын урт).</p><p>Хэвийн хэмжээ: урт 150–400 мкм, өргөн 40–80 мкм, цөм 15–25 мкм.</p>",
    safety: "Хусуурыг болгоомжтой барина. Иод хувцас, арьсыг будна — бээлий өмсөнө. 40×-ийн объективыг бэлдмэлд тулгахгүй (зөвхөн нарийн шургаар).",
    steps: ["Сонгины махлаг хальснаас нимгэн тунгалаг давхаргыг хуулж, шилэн дээр дусал усанд дэлгэнэ (бэлэн)", "Будаг (иод эсвэл метилен цэнхэр) 1 дусал дусааж, бүрхүүл шилээр хучна", "4×-ээс эхэлж 10×, 40× руу шилжүүлэн нарийн шургаар фокуслана", "Эсийн хана, цитоплазм, цөм, цөмхөнийг ялгаж ажиглана", "«Хэмжих» товчоор эсийн урт, өргөнийг 3-аас доошгүй талбайд хэмжинэ", "Дундаж хэмжээг тооцож дүгнэнэ"],
    objStep: 2, focusStep: 2, fieldStep: false,
    params: [{ k: "stain", n: "Будаг", opts: Object.entries(ST).map(([k, v]) => [k, v[0]]), v: "iod" }],
    actions: [{ k: "meas", n: "Хэмжих", icon: "plus", pri: true }],
    chart: { x: "Эсийн урт, мкм", y: "Эсийн өргөн, мкм", type: "scatter" }, cols: ["Талбай", "Урт, мкм", "Өргөн, мкм", "Цөм ⌀, мкм"],
    stains: [["Люголь", "#7c4a12"], ["Метилен цэнхэр", "#1e40af"], ["Нэрмэл ус", "#64748b"]], slide: { color: "#f3e6c8" },
    bench3d() { props(X, [["onion", -3.2, 1.3], ["scalpel", -2.2, 2.2], ["dropper", -4.4, 0.4]]); },
    bg: () => X.p.stain === "iod" ? "#f4ecd6" : X.p.stain === "mb" ? "#eef3fa" : "#f1efe8",
    reset() { meas.length = 0; if (X.p.stain !== "none") X.step(1); },
    onParam(k, v) { if (k === "stain") { K.inval(); if (v !== "none") { X.step(1); K.drip(ST[v][1]); } paintSlide(K, { color: v === "iod" ? "#e8c97a" : v === "mb" ? "#9db8e8" : "#f3e6c8" }); } if ((X.p.obj ?? 0) >= 2 && X.p.stain !== "none" && K.sharp() > 70) X.step(3); },
    onAction(k) {
      if (k !== "meas") return;
      if ((X.p.obj ?? 0) < 1) { X.note("4×-ээр эс жижиг харагдана — 10× эсвэл 40× объектив сонгоно уу", true); return; }
      if (K.sharp() < 55) { X.note("Дүрс бүдэг байна — эхлээд фокуслана уу", true); return; }
      const g = K.geom(), list = []; K.each(K.data.cells, (o, x, y) => list.push([Math.hypot(x - g.cx, y - g.cy), o]), 0.8);
      list.sort((a, b) => a[0] - b[0]);
      const pick = list.slice(0, 4); if (!pick.length) return;
      for (const [, o] of pick) { const Lm = o.L * (1 + X.noise(0.03)), Wm = o.W * (1 + X.noise(0.04)), Nm = (o.na + o.nb) * (1 + X.noise(0.05)); meas.push([Lm, Wm, Nm]); X.row([K.field + 1, +Lm.toFixed(0), +Wm.toFixed(0), +Nm.toFixed(1)]); X.plot(0, +Lm.toFixed(1), +Wm.toFixed(1)); }
      X.step(4); if ((X.p.obj ?? 0) >= 2) X.step(3); res();
    },
    rec() { const Ls = stat(meas.map((m) => m[0])), Ws = stat(meas.map((m) => m[1])), Ns = stat(meas.map((m) => m[2])); if (!Ls.n) { X.note("Эхлээд «Хэмжих» товчоор эс хэмжинэ үү", true); return; } X.row([`Дундаж (n=${Ls.n})`, +Ls.m.toFixed(0), +Ws.m.toFixed(0), +Ns.m.toFixed(1)]); res(); },
    read: () => { const Ls = stat(meas.map((m) => m[0])); return [["Будаг", ST[X.p.stain][0].split(" (")[0]], ["Хурц байдал", K.sharp(), "%"], ["Хэмжсэн эс", Ls.n], ["Дундаж урт", Ls.n ? f0(Ls.m) : "—", Ls.n ? "мкм" : ""]]; },
    monInfo: () => [`Будаг: ${ST[X.p.stain][0]}`, `Хэмжсэн: ${meas.length} эс`],
    snap: () => ({ m: meas.slice(-60) }), load(s) { if (s?.m) { meas.length = 0; meas.push(...s.m); } },
  };
};

/* ======================= mitosis — сонгины үндэсний үзүүр, митозын индекс ======================= */
MODES.mitosis = (K, X) => {
  const PH = ["Интерфаз", "Профаз", "Метафаз", "Анафаз", "Телофаз"], PC = ["#64748b", "#7c3aed", "#e11d48", "#f59e0b", "#16a34a"];
  const FR = { mer: [0.8, 0.1, 0.04, 0.02, 0.04], elo: [0.986, 0.006, 0.003, 0.002, 0.003], col: [0.7, 0.085, 0.2, 0.004, 0.011] };
  const tot = [0, 0, 0, 0, 0], TC = 17.5;
  const frac = () => X.p.treat === "col" && X.p.zone === "mer" ? FR.col : X.p.zone === "elo" ? FR.elo : FR.mer;
  const world = { tw: 520, th: 520,
    gen(r) { const elo = X.p.zone === "elo", nr = elo ? 9 : 22, cells = K.vgrid(r, 20, nr, 520, 520, 0.12, 0.1, 0.5), f = frac();
      for (const c of cells) { c.ph = pickW(r, f); c.a = U(r, -0.12, 0.12); c.s = Math.min(26, 520 / nr) / 2; c.seed = (r() * 1e9) | 0; c.nr = U(r, 6.4, 8); }
      return { cells }; },
    draw(c, V, D) {
      const chrom = "#6b1650", lw = Math.max(1.1, V.px * 0.8);
      K.wrap(c, V, D.cells, (o) => {
        polyPath(c, shrink(o.poly, o.x, o.y, 0.97), false); c.fillStyle = "rgba(236,190,210,.35)"; c.fill(); c.lineWidth = Math.max(0.9, V.px * 0.7); c.strokeStyle = "rgba(150,70,110,.55)"; c.stroke();
        if (V.k < 0.22) { c.fillStyle = o.ph ? "rgba(107,22,80,.9)" : "rgba(107,22,80,.5)"; c.beginPath(); c.arc(o.x, o.y, o.nr, 0, TAU); c.fill(); return; }
        const rr = rng(o.seed); c.save(); c.translate(o.x, o.y); c.rotate(o.a); c.lineCap = "round"; if (o.ph) c.scale(1.35, 1.35);
        if (o.ph === 0) { c.beginPath(); c.arc(0, 0, o.nr, 0, TAU); c.fillStyle = "rgba(120,30,90,.72)"; c.fill(); c.fillStyle = "rgba(80,10,60,.6)"; for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(U(rr, -0.6, 0.6) * o.nr, U(rr, -0.6, 0.6) * o.nr, 0.6, 0, TAU); c.fill(); } c.fillStyle = "#4a0d38"; c.beginPath(); c.arc(o.nr * 0.2, -o.nr * 0.15, 1.3, 0, TAU); c.fill(); }
        else if (o.ph === 1) { c.beginPath(); c.arc(0, 0, o.nr * 1.05, 0, TAU); c.fillStyle = "rgba(140,50,100,.22)"; c.fill(); c.strokeStyle = chrom; c.lineWidth = lw * 1.1; for (let i = 0; i < 9; i++) { let x = U(rr, -0.7, 0.7) * o.nr, y = U(rr, -0.7, 0.7) * o.nr; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 3; j++) { x = clamp(x + U(rr, -2.2, 2.2), -o.nr, o.nr); y = clamp(y + U(rr, -2.2, 2.2), -o.nr, o.nr); c.lineTo(x, y); } c.stroke(); } }
        else if (o.ph === 2) { c.strokeStyle = chrom; c.lineWidth = lw * 1.6; const col = X.p.treat === "col"; for (let i = 0; i < 8; i++) { const x = col ? U(rr, -5, 5) : -5.5 + i * 1.55, y = col ? U(rr, -4, 4) : U(rr, -0.5, 0.5), a = col ? U(rr, 0, 3) : Math.PI / 2 + U(rr, -0.3, 0.3), l = U(rr, 1.6, 2.6); c.beginPath(); c.moveTo(x - Math.cos(a) * l, y - Math.sin(a) * l); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } }
        else if (o.ph === 3) { c.strokeStyle = chrom; c.lineWidth = lw * 1.3; for (const sgn of [-1, 1]) for (let i = 0; i < 8; i++) { const x = -4.8 + i * 1.35, y = sgn * U(rr, 3.2, 4.4); c.beginPath(); c.moveTo(x - 0.8, y + sgn * 1.6); c.lineTo(x, y); c.lineTo(x + 0.8, y + sgn * 1.6); c.stroke(); } }
        else { for (const sgn of [-1, 1]) { c.beginPath(); c.ellipse(0, sgn * o.s * 0.42, o.nr * 0.62, o.nr * 0.4, 0, 0, TAU); c.fillStyle = "rgba(100,20,75,.75)"; c.fill(); } c.strokeStyle = "rgba(120,50,90,.6)"; c.lineWidth = lw; c.beginPath(); c.moveTo(-o.s * 0.6, 0); c.lineTo(o.s * 0.6, 0); c.stroke(); }
        c.restore();
      });
    } };
  const sum = () => tot.reduce((a, b) => a + b, 0);
  const show = () => { const n = sum(); X.bars(PH.map((p, i) => [p.slice(0, 5), +pct(tot[i], n).toFixed(1), PC[i]]));
    if (n >= 250) { const mi = pct(n - tot[0], n), d = tot.map((v) => v / n * TC * 60); X.result(`Нийт ${n} эс: митозын индекс <b>MI = ${f1(mi)}%</b>. Эсийн мөчлөг ≈ ${TC} ц гэвэл үе шатын үргэлжлэх хугацаа: профаз ${f0(d[1])} мин, метафаз ${f0(d[2])} мин, анафаз ${f0(d[3])} мин, телофаз ${f0(d[4])} мин.${X.p.treat === "col" ? " Колхицин хуваагдлын ээрүүлийг эвдэж, эсүүд метафазад зогссон (c-метафаз)." : X.p.zone === "elo" ? " Сунах бүсэд эсүүд бараг хуваагдахгүй — өсөлт нь эсийн сунилтаар явагдана." : ""}`); X.step(5); } };
  return {
    title: "Митозын үе шатууд, митозын индекс", inst: "light", obj0: 1, zoom: true, world, regenOn: ["zone", "treat"], counter: true,
    goal: "Сонгины үндэсний үзүүрийн нухсан бэлдмэлээс митозын үе шатуудыг таньж тоолон, митозын индекс ба үе шат тус бүрийн үргэлжлэх хугацааг тооцох.",
    kit: ["Гэрлийн микроскоп (10×, 40×)", "Сонгины үндэс (2–3 өдөр ургуулсан)", "1 М HCl (гидролиз, 60 °C)", "Ацетокармин (эсвэл ацето-орсейн) будаг", "Шилэн бэлдмэл, бүрхүүл шил", "Гар тоолуур"],
    theory: "<p><b>Митозын индекс</b> MI = (P + M + A + T) / N × 100%. Меристемд 15–25%, сунах бүсэд ~1%.</p><p>Үе шатын эзлэх хувь нь түүний үргэлжлэх хугацаатай пропорциональ: t<sub>үе</sub> = (n<sub>үе</sub> / N) × T<sub>мөчлөг</sub> (сонгинод T ≈ 17.5 ц, 23 °C).</p><p>Профаз — хроматин нягтарч хромосом харагдана; метафаз — хромосомууд экваторын хавтгайд; анафаз — эгч хроматидууд туйл руу; телофаз — хоёр цөм, эсийн хавтан. Сонгинод 2n = 16.</p><p><b>Колхицин</b> микротүүдгийг задалж ээрүүл үүсэхийг саатуулна → метафазын эс хуримтлагдана.</p>",
    safety: "HCl-д бээлий, нүдний шил хэрэглэнэ. Колхицин хортой — зөвхөн багшийн бэлтгэсэн бэлдмэл ашиглана.",
    steps: ["Үндэсний 2–3 мм үзүүрийг HCl-д гидролизлож, ацетокарминаар будаж, шилэн дээр нухна (бэлэн)", "10×-ээр меристемийн бүсийг (жижиг, нягт эсүүд) олно", "40× дээр шилжүүлж фокуслан үе шатуудыг таньна", "«Тоолох» товчоор талбайн эсүүдийг үе шатаар нь тоолно", "Хэд хэдэн талбай солиж, нийт 250-аас дээш эс тоолно", "Митозын индекс, үе шатын хугацааг тооцож дүгнэнэ"],
    objStep: 1, focusStep: 2, fieldStep: false,
    params: [{ k: "zone", n: "Үндэсний бүс", opts: [["mer", "Меристем (үзүүрээс 1–2 мм)"], ["elo", "Сунах бүс (4–6 мм)"]], v: "mer" }, { k: "treat", n: "Боловсруулалт", opts: [["ctrl", "Хяналт (ус)"], ["col", "Колхицин 0.05%, 4 ц"]], v: "ctrl" }],
    actions: [{ k: "count", n: "Тоолох", icon: "plus", pri: true }],
    chart: { x: "Үе шат", y: "Эзлэх хувь, %" }, cols: ["Талбай", "Интерфаз", "Профаз", "Метафаз", "Анафаз", "Телофаз", "MI, %"],
    stains: [["Ацетокармин", "#9d174d"], ["1 М HCl", "#a16207"]], slide: { color: "#e8b4c8", w: 30, h: 40 },
    bench3d() { props(X, [["onion", -3.2, 1.2, { c: "#b9783a" }], ["beaker", -2.1, 1.9, { c: "#dbeafe", name: "Усанд ургуулсан сонгины үндэс" }], ["scalpel", -3.6, 2.4]]); },
    bg: () => "#f6eef1",
    reset() { tot.fill(0); X.bars([]); K.cnt(0); },
    onParam(k) { if (k === "zone" || k === "treat") { tot.fill(0); X.bars([]); X.result(null); K.cnt(0); } },
    onAction(k) {
      if (k !== "count") return;
      if ((X.p.obj ?? 0) < 2) { X.note("Үе шатыг ялгахын тулд 40× объектив хэрэгтэй", true); return; }
      if (K.sharp() < 60) { X.note("Дүрс бүдэг — фокуслана уу", true); return; }
      if (!K.markField()) return;
      const n = [0, 0, 0, 0, 0]; K.each(K.data.cells, (o) => n[o.ph]++, 0.92);
      const m = n.map((v, i) => i ? Math.max(0, v + Math.round(X.noise(0.25))) : K.mis(v));
      m.forEach((v, i) => (tot[i] += v)); const s = m.reduce((a, b) => a + b, 0);
      X.row([K.field + 1, ...m, +pct(s - m[0], s).toFixed(1)]); K.cnt(sum()); X.step(3); if (K.counted.size >= 2) X.step(4); show();
    },
    rec() { const n = sum(); if (!n) { X.note("Эхлээд «Тоолох»", true); return; } X.row(["Нийт", ...tot, +pct(n - tot[0], n).toFixed(1)]); show(); },
    read: () => { const n = sum(); return [["Тоолсон эс", n], ["Хуваагдаж буй", n - tot[0]], ["MI", n ? f1(pct(n - tot[0], n)) : "—", "%"]]; },
    monInfo: () => [`Тоолсон: ${sum()} эс`, `Бүс: ${X.p.zone === "elo" ? "сунах" : "меристем"}`],
    snap: () => ({ t: tot.slice() }), load(s) { if (s?.t) s.t.forEach((v, i) => (tot[i] = v)); },
  };
};

/* ======================= cheek — хацрын эпители ======================= */
MODES.cheek = (K, X) => {
  const meas = [];
  const world = { tw: 760, th: 760,
    gen(r) { const pts = []; for (let i = 0; i < 150; i++) pts.push([U(r, 0, 760), U(r, 0, 760)]);
      const cells = voronoi(pts, 760, 760).filter(() => r() < 0.5).map((c) => { const P = c.poly.map(([x, y]) => [x + U(r, -4, 4), y + U(r, -4, 4)]), sp = shrink(P, c.x, c.y, U(r, 0.82, 0.95)), A = polyArea(sp);
        return { x: c.x, y: c.y, r: c.r, poly: sp, A, d: Math.sqrt(4 * A / Math.PI), nx: c.x + U(r, -4, 4), ny: c.y + U(r, -4, 4), na: U(r, 4.2, 5.4), nb: U(r, 3.4, 4.4), rot: U(r, 0, 3), fold: r() < 0.5 ? [U(r, -1, 1), U(r, -1, 1), U(r, 0, 3)] : null, bac: r() < 0.55 ? Array.from({ length: 14 }, () => [U(r, -0.35, 0.35), U(r, -0.35, 0.35)]) : [] }; });
      return { cells }; },
    draw(c, V, D) {
      const mb = X.p.stain === "mb";
      K.wrap(c, V, D.cells, (o) => {
        polyPath(c, o.poly, true); c.fillStyle = mb ? "rgba(120,160,225,.32)" : "rgba(190,190,180,.12)"; c.fill(); c.lineWidth = Math.max(0.9, V.px * 0.7); c.strokeStyle = mb ? "rgba(50,90,170,.65)" : "rgba(150,150,140,.35)"; c.stroke();
        if (o.fold) { c.beginPath(); c.moveTo(o.x + o.fold[0] * o.d * 0.35, o.y + o.fold[1] * o.d * 0.35); c.quadraticCurveTo(o.x, o.y, o.x + Math.cos(o.fold[2]) * o.d * 0.4, o.y + Math.sin(o.fold[2]) * o.d * 0.4); c.strokeStyle = mb ? "rgba(60,100,180,.45)" : "rgba(150,150,140,.25)"; c.lineWidth = Math.max(1, V.px * 0.6); c.stroke(); }
        c.beginPath(); c.ellipse(o.nx, o.ny, o.na, o.nb, o.rot, 0, TAU); c.fillStyle = mb ? "rgba(20,45,140,.85)" : "rgba(130,130,120,.3)"; c.fill();
        c.fillStyle = mb ? "rgba(15,30,110,.85)" : "rgba(120,120,110,.3)"; for (const [bx, by] of o.bac) { c.beginPath(); c.arc(o.x + bx * o.d, o.y + by * o.d, 0.7, 0, TAU); c.fill(); }
      });
    } };
  const res = () => { const Cs = stat(meas.map((m) => m[0])), Ns = stat(meas.map((m) => m[1])); if (Cs.n >= 8) { X.result(`n = ${Cs.n}: эсийн голч <b>${f0(Cs.m)} ± ${f0(Cs.sd)} мкм</b>, цөм <b>${f1(Ns.m)} мкм</b>, цөм/цитоплазмын талбайн харьцаа ≈ <b>${(Ns.m ** 2 / (Cs.m ** 2 - Ns.m ** 2)).toFixed(3)}</b> (хэвийн хавтгай эпителид ~1:30–1:50). Эсийн хана байхгүй, хэлбэр жигд бус — амьтны эс.`); X.step(5); } };
  return {
    title: "Хацрын салстын эпители эс", inst: "light", obj0: 1, world,
    goal: "Хүний хацрын хавтгай эпителийн эсийг метилен цэнхрээр будаж, эсийн ба цөмийн хэмжээ, цөм/цитоплазмын харьцааг тодорхойлох; ургамлын эстэй харьцуулах.",
    kit: ["Гэрлийн микроскоп", "Ариутгасан модон шпатель (нэг удаагийн)", "Метилен цэнхэр 0.5%", "Шилэн бэлдмэл, бүрхүүл шил", "Шүүлтүүр цаас"],
    theory: "<p>Хацрын салст — олон давхар хавтгай эпители; гадна давхаргын эсүүд хавтгай, олон өнцөгт, 50–70 мкм, төвдөө 8–10 мкм зууван цөмтэй. Эсийн хана, хлоропласт, том вакуоль байхгүй.</p><p>Эквивалент голч d = √(4A/π). Цөм/цитоплазмын харьцаа N/C = A<sub>цөм</sub> / (A<sub>эс</sub> − A<sub>цөм</sub>); хавдрын эсэд N/C огцом ихэсдэг.</p>",
    safety: "Шпательийг зөвхөн нэг удаа хэрэглэж, биологийн хог хаягдлын саванд хаяна. Бусдын дээжид хүрэхгүй.",
    steps: ["Шпателиар хацрын дотор талыг зөөлөн хусаж, шилэн дээр түрхэнэ (бэлэн)", "Метилен цэнхэр дусааж 1 мин хүлээгээд бүрхүүл шилээр хучна", "10×-ээр эс олоод 40× дээр фокуслана", "Эсийн мембран, цитоплазм, цөм, бактерийг ажиглана", "«Хэмжих» товчоор эс ба цөмийн хэмжээг хэмжинэ", "N/C харьцааг тооцож, сонгины эстэй харьцуулна"],
    objStep: 2, focusStep: 3, fieldStep: false,
    params: [{ k: "stain", n: "Будаг", opts: [["none", "Будаггүй"], ["mb", "Метилен цэнхэр"]], v: "mb" }],
    actions: [{ k: "meas", n: "Хэмжих", icon: "plus", pri: true }],
    chart: { x: "Эсийн голч, мкм", y: "Цөмийн голч, мкм", type: "scatter" }, cols: ["Талбай", "Эс ⌀, мкм", "Цөм ⌀, мкм", "N/C"],
    stains: [["Метилен цэнхэр", "#1e40af"], ["NaCl 0.9%", "#64748b"]], slide: { color: "#bcd0f0" },
    bench3d() { props(X, [["box", -3.0, 1.6, { name: "Нэг удаагийн шпатель", c: "#fde68a", w: 0.9, h: 0.25, d: 0.5 }], ["dropper", -4.2, 0.6]]); },
    bg: () => "#f2f3f2",
    reset() { meas.length = 0; X.step(1); },
    onParam(k, v) { if (k === "stain") { K.inval(); if (v === "mb") { X.step(1); K.drip("#1e40af"); } } if ((X.p.obj ?? 0) >= 2 && K.sharp() > 70) X.step(3); },
    onAction(k) {
      if (k !== "meas") return; if ((X.p.obj ?? 0) < 1 || K.sharp() < 55) { X.note("10×/40× объектив сонгож, фокуслана уу", true); return; }
      const g = K.geom(), list = []; K.each(K.data.cells, (o, x, y) => list.push([Math.hypot(x - g.cx, y - g.cy), o]), 0.85); list.sort((a, b) => a[0] - b[0]);
      if (!list.length) { X.note("Талбайд эс алга — «Талбай солих»", true); return; }
      for (const [, o] of list.slice(0, 3)) { const d = o.d * (1 + X.noise(0.03)), n = (o.na + o.nb) * (1 + X.noise(0.05)); meas.push([d, n]); X.row([K.field + 1, +d.toFixed(0), +n.toFixed(1), +(n * n / (d * d - n * n)).toFixed(3)]); X.plot(0, +d.toFixed(1), +n.toFixed(2)); }
      X.step(4); res();
    },
    rec() { const Cs = stat(meas.map((m) => m[0])), Ns = stat(meas.map((m) => m[1])); if (!Cs.n) { X.note("Эхлээд «Хэмжих»", true); return; } X.row([`Дундаж (n=${Cs.n})`, +Cs.m.toFixed(0), +Ns.m.toFixed(1), +(Ns.m ** 2 / (Cs.m ** 2 - Ns.m ** 2)).toFixed(3)]); res(); },
    read: () => { const Cs = stat(meas.map((m) => m[0])); return [["Хурц байдал", K.sharp(), "%"], ["Хэмжсэн эс", Cs.n], ["Эсийн голч", Cs.n ? f0(Cs.m) : "—", Cs.n ? "мкм" : ""]]; },
    snap: () => ({ m: meas.slice(-60) }), load(s) { if (s?.m) { meas.length = 0; meas.push(...s.m); } },
  };
};

/* ======================= count — гемоцитометр (Нойбауэр), трипан цэнхэр ======================= */
MODES.count = (K, X) => {
  const SM = { a: ["Өсгөвөр A — шинэ (2 хоног)", 1.25e6, 0.94], b: ["Өсгөвөр B — нягт (4 хоног)", 2.6e6, 0.81], c: ["Өсгөвөр C — хүчиллэг стресс", 0.85e6, 0.46] };
  const SQ = [[500, 500, "Зүүн дээд"], [2500, 500, "Баруун дээд"], [500, 2500, "Зүүн доод"], [2500, 2500, "Баруун доод"], [1500, 1500, "Төв"]], done = [];
  const gen = (r) => { const s = SM[X.p.sample], lam = s[1] / 1e4 / (+X.p.dil), n = pois(r, lam * 11.6), cells = [];
    for (let i = 0; i < n; i++) { const live = r() < s[2]; cells.push({ x: U(r, -200, 3200), y: U(r, -200, 3200), r: live ? U(r, 5.5, 7.5) : U(r, 5, 7), live, a: U(r, 0, 3) }); }
    for (let i = 0; i < n * 0.08; i++) cells.push({ x: U(r, -200, 3200), y: U(r, -200, 3200), r: U(r, 1, 2.5), deb: true });
    return { cells }; };
  const paint = (c, V) => {
    const R = Math.hypot(V.W, V.H) / 2 / V.k, lw = Math.max(1.1, V.px * 0.9), x0 = V.cx - R, x1 = V.cx + R, y0 = V.cy - R, y1 = V.cy + R;
    for (const o of K.data.cells) { if (o.x < x0 - 10 || o.x > x1 + 10 || o.y < y0 - 10 || o.y > y1 + 10) continue;
      if (o.deb) { c.fillStyle = "rgba(90,90,90,.45)"; c.beginPath(); c.arc(o.x, o.y, o.r, 0, TAU); c.fill(); continue; }
      if (o.live) { c.beginPath(); c.arc(o.x, o.y, o.r, 0, TAU); c.fillStyle = "rgba(255,255,250,.85)"; c.fill(); c.lineWidth = Math.max(1.4, o.r * 0.28); c.strokeStyle = "rgba(70,70,60,.8)"; c.stroke(); c.fillStyle = "rgba(255,255,255,1)"; c.beginPath(); c.arc(o.x - o.r * 0.25, o.y - o.r * 0.25, o.r * 0.35, 0, TAU); c.fill(); }
      else { c.beginPath(); c.ellipse(o.x, o.y, o.r, o.r * 0.88, o.a, 0, TAU); c.fillStyle = "rgba(35,60,150,.82)"; c.fill(); c.lineWidth = Math.max(1, o.r * 0.18); c.strokeStyle = "rgba(20,30,90,.9)"; c.stroke(); } }
    c.strokeStyle = "rgba(60,60,70,.85)"; c.lineWidth = lw; c.beginPath();
    const ln = (ax, ay, bx, by) => { c.moveTo(ax, ay); c.lineTo(bx, by); };
    for (let i = 0; i <= 3; i++) for (const d of [-6, 0, 6]) { const p = i * 1000 + d; ln(p, -100, p, 3100); ln(-100, p, 3100, p); }
    for (const [cx, cy] of [[0, 0], [2000, 0], [0, 2000], [2000, 2000]]) for (let i = 1; i < 4; i++) { ln(cx + i * 250, cy, cx + i * 250, cy + 1000); ln(cx, cy + i * 250, cx + 1000, cy + i * 250); }
    for (let i = 1; i < 5; i++) for (const d of [-3, 3]) { ln(1000 + i * 200 + d, 1000, 1000 + i * 200 + d, 2000); ln(1000, 1000 + i * 200 + d, 2000, 1000 + i * 200 + d); }
    for (let i = 1; i < 20; i++) if (i % 4) { ln(1000 + i * 50, 1000, 1000 + i * 50, 2000); ln(1000, 1000 + i * 50, 2000, 1000 + i * 50); }
    c.stroke();
  };
  const show = () => { if (done.length >= 4) { const L0 = stat(done.map((d) => d[0])), D0 = stat(done.map((d) => d[1])), tot = L0.m + D0.m, dil = +X.p.dil;
    X.result(`${done.length} том нүдний дундаж: амьд ${f1(L0.m)}, үхсэн ${f1(D0.m)}. Нийт эс = ${f1(tot)} × 10⁴ × ${dil} = <b>${(tot * 1e4 * dil).toExponential(2).replace("e+", "·10^")} эс/мл</b>, амьд эс <b>${(L0.m * 1e4 * dil).toExponential(2).replace("e+", "·10^")} эс/мл</b>, амьдрах чадвар <b>${f1(pct(L0.m, tot))}%</b>${pct(L0.m, tot) < 80 ? " — өсгөвөр муудсан (хэвийн нь ≥ 90%)" : ""}.`); X.step(5); } };
  return {
    title: "Эс тоолох: гемоцитометр, трипан цэнхэр", inst: "light", obj0: 1, gen: gen, regenOn: ["sample", "dil"], counter: true,
    center: (f) => SQ[f % 5].slice(0, 2),
    goal: "Нойбауэрийн тасалгаагаар эсийн суспензийн концентрацыг (эс/мл) тоолж, трипан цэнхрээр амьд/үхсэн эсийг ялган амьдрах чадварыг тодорхойлох.",
    kit: ["Гемоцитометр (Нойбауэр improved, гүн 0.1 мм)", "Бүрхүүл шил", "Трипан цэнхэр 0.4%", "Микропипетк 10–20 мкл", "Эсийн суспенз", "Гэрлийн микроскоп 10×", "Гар тоолуур"],
    theory: "<p>Том нүд (1 мм × 1 мм × 0.1 мм) = 0.1 мкл = 10⁻⁴ мл. Иймд <b>эс/мл = дундаж (нэг том нүдэнд) × 10⁴ × шингэрүүлэлт</b>.</p><p>Трипан цэнхэр бүтэн мембрантай амьд эсэд нэвтэрдэггүй — амьд эс тунгалаг, гэрэл хугалсан; үхсэн эс хөх. <b>Амьдрах чадвар = амьд / нийт × 100%</b>.</p><p>Хил дээрх эсийг дээд ба зүүн шугамд хүрсэн бол тоолж, доод ба баруун шугамд хүрсэн бол тоолохгүй. Нэг нүдэнд 30–300 эс байвал үнэн зөв.</p>",
    safety: "Эсийн өсгөвөр биологийн материал — бээлий өмсөнө. Трипан цэнхэр хорт бодис (канцероген байж болзошгүй) — арьсанд хүргэхгүй.",
    steps: ["Эсийн суспензийг трипан цэнхэртэй 1:1 холино (бэлэн)", "Бүрхүүл шилтэй гемоцитометрийн ховилд 10 мкл дусаана", "10× объективоор торыг олж, фокуслана", "«Тоолох» товчоор том нүдний амьд ба үхсэн эсийг тоолно", "«Талбай солих»-оор 4 өнцгийн (ба төвийн) том нүдийг тоолно", "Концентрац ба амьдрах чадварыг тооцоолно"],
    objStep: 2, focusStep: 2, fieldStep: false,
    params: [{ k: "sample", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "a" }, { k: "dil", n: "Нийт шингэрүүлэлт", opts: [[2, "×2 (1:1 трипан)"], [5, "×5"], [10, "×10"]], v: 2 }],
    actions: [{ k: "count", n: "Тоолох", icon: "plus", pri: true }],
    chart: { x: "Тоолсон нүд №", y: "Эсийн тоо", type: "both", series: [{ n: "Амьд", c: "#16a34a" }, { n: "Үхсэн", c: "#1d4ed8" }] },
    cols: ["Нүд", "Амьд", "Үхсэн", "Нийт", "Амьд %"],
    stains: [["Трипан цэнхэр", "#1e3a8a"], ["PBS", "#64748b"]], slide: { color: "#c7d2fe", w: 40, h: 60 },
    bench3d() { props(X, [["tube", -3.0, 1.4, { c: "#fecdd3", name: "Эсийн суспенз (эппендорф)" }], ["tube", -2.6, 1.6, { c: "#93c5fd", name: "Трипан цэнхэртэй холимог" }], ["box", -3.6, 2.3, { name: "Микропипетк", c: "#f8fafc", w: 0.25, h: 1.1, d: 0.25 }]]); },
    bg: () => "#eef0ec",
    reset() { done.length = 0; K.cnt(0); },
    onParam(k) { if (k === "sample" || k === "dil") { done.length = 0; K.counted.clear(); X.plotClear(); X.result(null); K.cnt(0); } },
    onAction(k) {
      if (k !== "count") return;
      if ((X.p.obj ?? 0) > 1) { X.note("40×-ээр том нүд бүтэн харагдахгүй — 10× объектив сонгоно уу", true); return; }
      if (K.sharp() < 55) { X.note("Тор бүдэг — фокуслана уу", true); return; }
      if (!K.markField()) return;
      const [cx, cy] = SQ[K.field % 5]; let l = 0, d = 0;
      for (const o of K.data.cells) if (!o.deb && o.x >= cx - 500 && o.x < cx + 500 && o.y >= cy - 500 && o.y < cy + 500) o.live ? l++ : d++;
      l = K.mis(l); d = K.mis(d); done.push([l, d]); const n = done.length;
      X.row([SQ[K.field % 5][2], l, d, l + d, +pct(l, l + d).toFixed(1)]); X.plot(0, n, l); X.plot(1, n, d); K.cnt(done.reduce((s, v) => s + v[0] + v[1], 0));
      X.step(3); if (n >= 2) X.step(4); show();
    },
    rec() { if (!done.length) { X.note("Эхлээд «Тоолох»", true); return; } const L0 = stat(done.map((v) => v[0])), D0 = stat(done.map((v) => v[1])); X.row([`Дундаж (${done.length} нүд)`, +L0.m.toFixed(1), +D0.m.toFixed(1), +(L0.m + D0.m).toFixed(1), +pct(L0.m, L0.m + D0.m).toFixed(1)]); show(); },
    read: () => { const L0 = stat(done.map((v) => v[0])), D0 = stat(done.map((v) => v[1])), t = L0.m + D0.m; return [["Нүд", `${SQ[K.field % 5][2]} (${done.length}/4+)`], ["Эс/мл", done.length ? (t * 1e4 * +X.p.dil).toExponential(2) : "—"], ["Амьдрах чадвар", done.length ? f1(pct(L0.m, t)) : "—", "%"]]; },
    monInfo: () => [`Нүд: ${SQ[K.field % 5][2]}`, `Тоолсон: ${done.length}`],
    snap: () => ({ d: done.slice() }), load(s) { if (s?.d) { done.length = 0; done.push(...s.d); } },
  };
};

/* ======================= fluo — флуоресцент микроскоп (DAPI / GFP / RFP) ======================= */
MODES.fluo = (K, X) => {
  const SM = { lipo: ["GFP плазмид — липофекц", 0.55], elec: ["GFP плазмид — электропорац", 0.78], ctrl: ["Хяналт (плазмидгүй)", 0] };
  const CH = { dapi: ["DAPI (цөм, 461 нм)", "#4f7cff"], gfp: ["GFP (509 нм)", "#2bff6a"], rfp: ["MitoTracker Red (599 нм)", "#ff3b3b"], merge: ["Нийлүүлсэн (merge)", "#ffffff"] };
  const bl = { dapi: 1, gfp: 1, rfp: 1 }, TAUB = { dapi: 260, gfp: 110, rfp: 170 }; let tot = [0, 0], lastB = 1, fieldN = [];
  const world = { tw: 440, th: 440,
    gen(r) { const eff = SM[X.p.sample][1];
      const cells = scatter(r, 34, 440, 440, (q) => U(q, 17, 26), -6, 26).map((o) => { const n = 13, rad = Array.from({ length: n }, () => U(r, 0.7, 1.25)), na = U(r, 6.5, 8.5);
        return { ...o, rad, a: U(r, 0, TAU), na, nb: na * U(r, 0.7, 0.9), nx: o.x + U(r, -4, 4), ny: o.y + U(r, -4, 4), gfp: r() < eff ? U(r, 0.35, 1) : 0, mito: Array.from({ length: 16 }, () => [U(r, 0, TAU), U(r, 0.35, 0.95), U(r, 0, TAU), U(r, 3, 7)]), sp: Array.from({ length: 7 }, () => [U(r, -0.6, 0.6), U(r, -0.6, 0.6)]) }; });
      return { cells }; },
    draw(c, V, D) {
      const ch = X.p.ch, show = (k) => ch === k || ch === "merge"; c.globalCompositeOperation = "lighter";
      const shape = (o, s = 1) => { c.beginPath(); o.rad.forEach((q, i) => { const a = o.a + i / o.rad.length * TAU, rr = o.r * q * s; i ? c.lineTo(o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr) : c.moveTo(o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr); }); c.closePath(); };
      K.wrap(c, V, D.cells, (o) => {
        if (show("gfp") && o.gfp) { const g = c.createRadialGradient(o.nx, o.ny, 2, o.x, o.y, o.r * 1.2); g.addColorStop(0, `rgba(60,255,110,${0.85 * o.gfp * bl.gfp})`); g.addColorStop(1, `rgba(30,200,80,${0.25 * o.gfp * bl.gfp})`); shape(o); c.fillStyle = g; c.fill(); }
        if (show("rfp")) { c.strokeStyle = `rgba(255,60,50,${0.8 * bl.rfp})`; c.lineWidth = Math.max(0.9, V.px * 0.8); c.lineCap = "round";
          for (const [a, d, b, l] of o.mito) { const x = o.x + Math.cos(a) * o.r * d * 0.85, y = o.y + Math.sin(a) * o.r * d * 0.85; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(b) * l, y + Math.sin(b) * l, x + Math.cos(b + 0.8) * l * 1.3, y + Math.sin(b + 0.8) * l * 1.3); c.stroke(); } }
        if (show("dapi")) { const g = c.createRadialGradient(o.nx, o.ny, 1, o.nx, o.ny, o.na); g.addColorStop(0, `rgba(110,150,255,${0.95 * bl.dapi})`); g.addColorStop(1, `rgba(40,70,230,${0.55 * bl.dapi})`);
          c.beginPath(); c.ellipse(o.nx, o.ny, o.na, o.nb, o.a, 0, TAU); c.fillStyle = g; c.fill(); c.fillStyle = `rgba(170,200,255,${0.5 * bl.dapi})`; for (const [sx, sy] of o.sp) { c.beginPath(); c.arc(o.nx + sx * o.na, o.ny + sy * o.nb, 0.9, 0, TAU); c.fill(); } }
      });
      c.globalCompositeOperation = "source-over";
    } };
  const show = () => { if (K.counted.size >= 3) { const e = pct(tot[1], tot[0]); X.result(`${K.counted.size} талбай, ${tot[0]} цөм (DAPI): GFP⁺ ${tot[1]} эс → трансфекцийн үр ашиг <b>${f1(e)}%</b>. ${e > 60 ? "Өндөр үр ашиг" : e > 20 ? "Дунд зэргийн үр ашиг" : e > 1 ? "Бага үр ашиг" : "GFP илрээгүй — хяналтын дээж (автофлуоресценц л харагдана)"}; MitoTracker нь бүх амьд эсийн митохондрийг будсан.`); X.step(5); } };
  return {
    title: "Флуоресцент микроскоп: DAPI, GFP, RFP суваг", inst: "fluo", obj0: 2, world, regenOn: ["sample"], dark: true,
    objs: [["10×", 100, 1800, 9], ["20×", 200, 900, 3.5], ["40×", 400, 450, 1.6], ["63× тос", 630, 285, 0.9]],
    goal: "Флуоресцент суваг бүрээр эсийн цөм (DAPI), GFP уураг, митохондри (RFP)-г ялган харж, трансфекцийн үр ашгийг (GFP⁺ / нийт цөм) тодорхойлох.",
    kit: ["Флуоресцент микроскоп (LED, DAPI/FITC/TRITC шүүлтүүрийн куб)", "Бэхэлсэн HeLa эс (шилэн дээр)", "DAPI 1 мкг/мл", "MitoTracker Red", "Бүрхэх орчин (antifade)", "Камер (CCD)"],
    theory: "<p>Флуорофор богино долгионы гэрлийг шингээж, урт долгионоор ялгаруулна (Стоксын шилжилт). DAPI: 358 → 461 нм (ДНХ-ийн A-T), GFP: 488 → 509 нм, MitoTracker Red: 579 → 599 нм.</p><p>Шүүлтүүрийн куб: өдөөх шүүлтүүр, дихройк толь, ялгаруулах шүүлтүүр. Экспозиц ихсэхэд дүрс тодрох ч <b>фото-цайралт</b> (bleaching) хурдасна: I(t) = I₀·e<sup>−t/τ</sup>.</p><p>Трансфекцийн үр ашиг = GFP⁺ эс / DAPI⁺ цөм × 100%.</p>",
    safety: "Мөнгөн усны чийдэнгийн гэрлийг окуляр/камергүйгээр шууд бүү хар (UV). DAPI мутаген — бээлий өмсөнө.",
    steps: ["Эсийг бэхэлж, DAPI ба MitoTracker-ээр будна (бэлэн)", "Шүүлтүүрийн куб (суваг)-ыг сонгоно", "Экспозицийг тохируулж, фокуслана (цайралтаас сэргийлж богино байлга)", "Суваг бүрийг харьцуулж, merge дүрс гаргана", "«Тоолох» товчоор DAPI цөм ба GFP⁺ эсийг тоолно (≥3 талбай)", "Трансфекцийн үр ашгийг тооцоолно"],
    objStep: false, focusStep: 2, fieldStep: false,
    params: [{ k: "sample", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "lipo" }, { k: "ch", n: "Суваг (шүүлтүүрийн куб)", opts: Object.entries(CH).map(([k, v]) => [k, v[0]]), v: "merge" }],
    lightName: "Экспозиц", lightU: "мс", lightMin: 20, lightMax: 800, lightStep: 10, light0: 200,
    gain: () => (X.p.light ?? 200) / 200,
    actions: [{ k: "count", n: "Тоолох", icon: "plus", pri: true }],
    chart: { x: "Талбай №", y: "GFP⁺, %", type: "both", yr: [0, 100] }, cols: ["Талбай", "Цөм (DAPI)", "GFP⁺", "GFP⁺, %"],
    stains: [["DAPI", "#1e3a8a"], ["MitoTracker", "#991b1b"], ["Antifade", "#64748b"]], slide: { color: "#c7f9d4" },
    bg: () => "#000000", monTitle: "Флуоресцент дүрс",
    reset() { tot = [0, 0]; fieldN = []; bl.dapi = bl.gfp = bl.rfp = 1; lastB = 1; X.step(1); },
    onParam(k, v) { if (k === "ch") { K.inval(); X.step(1); if (v === "merge") X.step(3); } if (k === "light") X.step(2); if (k === "sample") { tot = [0, 0]; fieldN = []; X.plotClear(); X.result(null); } },
    onAction(k) {
      if (k !== "count") return;
      if (X.p.ch !== "merge") { X.note("DAPI ба GFP-г зэрэг харахын тулд «Нийлүүлсэн (merge)» суваг сонгоно уу", true); return; }
      if (K.sharp() < 55) { X.note("Дүрс бүдэг — фокуслана уу", true); return; }
      if (!K.markField()) return;
      let n = 0, g = 0; K.each(K.data.cells, (o) => { n++; if (o.gfp * bl.gfp > 0.12) g++; });
      n = K.mis(n); g = Math.min(n, K.mis(g)); tot[0] += n; tot[1] += g; fieldN.push(pct(g, n));
      X.row([K.field + 1, n, g, +pct(g, n).toFixed(1)]); X.plot(0, fieldN.length, +pct(g, n).toFixed(1)); X.step(4); show();
    },
    rec() { if (!tot[0]) { X.note("Эхлээд «Тоолох»", true); return; } X.row(["Нийт", tot[0], tot[1], +pct(tot[1], tot[0]).toFixed(1)]); show(); },
    tick(dt) { const e = (X.p.light ?? 200) / 200, ch = X.p.ch; for (const k of ["dapi", "gfp", "rfp"]) if (ch === k || ch === "merge") bl[k] *= Math.exp(-dt * e / TAUB[k]);
      const m = (bl.dapi + bl.gfp + bl.rfp) / 3; if (Math.abs(m - lastB) > 0.015) { lastB = m; K.inval(); } },
    read: () => [["Суваг", CH[X.p.ch][0].split(" (")[0]], ["Цайралтгүй үлдсэн", f0(100 * (X.p.ch === "merge" ? (bl.dapi + bl.gfp + bl.rfp) / 3 : bl[X.p.ch])), "%"], ["GFP⁺", tot[0] ? f1(pct(tot[1], tot[0])) : "—", "%"]],
    monInfo: () => [`Суваг: ${CH[X.p.ch][0]}`, `Экспозиц ${X.p.light} мс`],
    snap: () => ({ t: tot, b: bl, fn: fieldN }), load(s) { if (!s) return; tot = s.t || [0, 0]; Object.assign(bl, s.b || {}); fieldN = s.fn || []; K.inval(); },
  };
};

/* ======================= gram — Грамын будалт ======================= */
MODES.gram = (K, X) => {
  const SM = { sa: ["Staphylococcus aureus", 1, 0], ec: ["Escherichia coli", 0, 1], mix: ["Холимог: S. aureus + E. coli", 0.5, 0.5], bs: ["Bacillus subtilis", 2, 0] };
  const SN0 = ["1. Кристал виолет (1 мин)", "2. Люголийн иод (1 мин)", "3. Спирт-ацетоноор угаах", "4. Сафранин (1 мин)", "Будалт дууссан"], SC = ["#5b21b6", "#3f1d78", "#e5e7eb", "#db2777"];
  let st = 0, tot = [0, 0], cocci = 0, rods = 0;
  const world = { tw: 70, th: 70,
    gen(r) { const s = SM[X.p.sample], B = [];
      const nCl = s[0] === 2 ? 0 : Math.round(16 * (s[1] || 0)), nRod = Math.round(70 * s[2]), nBac = s[0] === 2 ? 18 : 0;
      for (let i = 0; i < nCl; i++) { const cx = U(r, 0, 70), cy = U(r, 0, 70), m = 3 + (r() * 9 | 0); for (let j = 0; j < m; j++) { const a = U(r, 0, TAU), d = j ? U(r, 0.8, 1.9) : 0; B.push({ t: "c", g: 1, x: cx + Math.cos(a) * d, y: cy + Math.sin(a) * d, r: 0.5, a: 0 }); } }
      for (let i = 0; i < nRod; i++) B.push({ t: "r", g: 0, x: U(r, 0, 70), y: U(r, 0, 70), r: 1.1, a: U(r, 0, TAU), l: U(r, 1.7, 2.6), w: 0.6 });
      for (let i = 0; i < nBac; i++) { let x = U(r, 0, 70), y = U(r, 0, 70); const a = U(r, 0, TAU), n = 2 + (r() * 3 | 0); for (let j = 0; j < n; j++) { B.push({ t: "r", g: 1, x, y, r: 2, a: a + U(r, -0.15, 0.15), l: U(r, 3.2, 4.2), w: 0.9 }); x += Math.cos(a) * 4; y += Math.sin(a) * 4; } }
      return { B }; },
    draw(c, V, D) {
      const tm = X.p.dec;
      K.wrap(c, V, D.B, (o) => { c.fillStyle = colOf(o.g, tm); c.strokeStyle = "rgba(0,0,0,.18)"; c.lineWidth = 0.08;
        if (o.t === "c") { c.beginPath(); c.arc(o.x, o.y, o.r, 0, TAU); c.fill(); c.stroke(); }
        else { c.save(); c.translate(o.x, o.y); c.rotate(o.a); c.beginPath(); c.moveTo(-o.l / 2 + o.w / 2, -o.w / 2); c.lineTo(o.l / 2 - o.w / 2, -o.w / 2); c.arc(o.l / 2 - o.w / 2, 0, o.w / 2, -Math.PI / 2, Math.PI / 2); c.lineTo(-o.l / 2 + o.w / 2, o.w / 2); c.arc(-o.l / 2 + o.w / 2, 0, o.w / 2, Math.PI / 2, Math.PI * 1.5); c.fill(); c.stroke(); c.restore(); }
      });
    } };
  // будалтын шат, угаах хугацаанаас хамаарах өнгө (Грам+ зузаан пептидогликан CV-I нэгдлийг барина)
  const ret = (g, tm) => st < 3 ? 1 : g ? Math.exp(-Math.max(0, tm - 20) / 22) : Math.exp(-tm / 2.5);
  const colOf = (g, tm) => { const r = ret(g, tm); if (st === 0) return "rgba(160,160,160,.25)"; if (st < 3) return st === 1 ? "#5b21b6" : "#3f1d78"; return st === 3 ? (r > 0.08 ? rgba("#4c1d95", 0.15 + 0.85 * r) : "rgba(200,200,200,.15)") : mix("#e0457b", "#3f1d78", r); };
  const show = () => { const n = tot[0] + tot[1]; if (n >= 150 && st >= 4) { const pp = pct(tot[0], n), s = SM[X.p.sample], tm = X.p.dec;
    X.result(`Тоолсон ${n} нян: нил ягаан (Грам⁺) <b>${f1(pp)}%</b>, ягаан (Грам⁻) <b>${f1(100 - pp)}%</b>; хэлбэр — ${cocci > rods ? "кокк (усан үзэм шиг бөөгнөрөл)" : "саваа"}${cocci && rods ? " ба саваа" : ""}. ${tm > 30 ? "⚠ Хэт удаан угаасан — Грам⁺ нян өнгөө алдаж ягаан харагдана (хуурамч Грам⁻)." : tm < 4 ? "⚠ Хангалтгүй угаасан — Грам⁻ нян нил ягаан хэвээр (хуурамч Грам⁺)." : "Будалт зөв."} Дүгнэлт: ${s[0]}.`); X.step(6); } };
  return {
    title: "Грамын будалт: Грам⁺ ба Грам⁻ нян", inst: "light", obj0: 3, world, regenOn: ["sample"], zoom: true, counter: true,
    goal: "Нянгийн түрхэцийг Грамын аргаар дараалан будаж, 100× иммерсийн объективоор Грам⁺ (нил ягаан) ба Грам⁻ (ягаан) нян, тэдгээрийн хэлбэрийг ялгах.",
    kit: ["Гэрлийн микроскоп, 100× иммерсийн объектив, кедрийн тос", "Нянгийн өсгөвөр", "Кристал виолет", "Люголийн иод", "95% спирт эсвэл спирт-ацетон", "Сафранин", "Спиртийн шатаагч, бактериологийн гогцоо"],
    theory: "<p><b>Грам⁺</b> нян зузаан (20–80 нм) пептидогликан ханатай — кристал виолет-иодын нэгдэл спиртээр угаагдахгүй, <b>нил ягаан</b>. <b>Грам⁻</b> нимгэн пептидогликан, гадна мембрантай — спирт нэгдлийг угааж, сафранинаар <b>ягаан</b> будагдана.</p><p>Шат: КВ → иод (мордант) → спирт (өнгө арилгах, 5–15 с) → сафранин (эсрэг будаг). Угаалтын хугацаа хамгийн чухал алхам.</p><p>S. aureus — Грам⁺ кокк (бөөгнөрөл), E. coli — Грам⁻ саваа, B. subtilis — Грам⁺ том саваа (гинж).</p>",
    safety: "Нянгийн өсгөвөр (BSL-1/2) — бээлий, халад. Шатаагч ба спиртийг хол байлгана. Будаг хувцас будна.",
    steps: ["Түрхэц хийж, агаарт хатааж, дөлөөр бэхжүүлнэ (бэлэн)", "Кристал виолетээр 1 мин будаж, усаар зайлна", "Люголийн иодоор 1 мин", "Спирт-ацетоноор 5–15 с угааж, усаар зайлна", "Сафранинаар 1 мин будаж, хатаана", "Тос дусааж 100× объективоор фокуслана", "«Тоолох» товчоор Грам⁺/Грам⁻ нянг тоолж дүгнэнэ"],
    objStep: 5, focusStep: 5, fieldStep: false,
    params: [{ k: "sample", n: "Өсгөвөр", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "mix" }, { k: "dec", n: "Спиртээр угаах хугацаа", u: "с", min: 2, max: 60, step: 1, v: 10 }],
    actions: [{ k: "stain", n: SN0[0], icon: "drop", pri: true }, { k: "count", n: "Тоолох", icon: "plus" }],
    chart: { x: "Ангилал", y: "Эзлэх хувь, %" }, cols: ["Талбай", "Грам⁺ (нил ягаан)", "Грам⁻ (ягаан)", "Кокк", "Саваа"],
    stains: [["Кристал виолет", "#5b21b6"], ["Люголь", "#7c4a12"], ["Спирт-ацетон", "#94a3b8"], ["Сафранин", "#be185d"]], slide: { color: "#e9d5ff", w: 45, h: 70 },
    bench3d() { props(X, [["petri", -2.6, 1.5, { name: "Нянгийн өсгөвөр (агар)", paint: (c) => { c.fillStyle = "#f5deb3"; c.beginPath(); c.arc(256, 256, 250, 0, TAU); c.fill(); for (let i = 0; i < 60; i++) { c.fillStyle = "#fffbeb"; c.beginPath(); c.arc(80 + Math.random() * 350, 80 + Math.random() * 350, 6 + Math.random() * 10, 0, TAU); c.fill(); } } }]]);
      const b = X.burner(); b.set(0.7); X.add(b.g, -4.6, 0, 1.4); X.tag(b.g, "Спиртийн шатаагч (түрхэц бэхжүүлэх)"); },
    bg: () => st >= 4 ? "#f6e8ee" : st >= 1 && st < 3 ? "#efe9f4" : "#f2f2f0",
    reset() { st = 0; tot = [0, 0]; cocci = rods = 0; X.act("stain", { n: SN0[0], disabled: false }); X.bars([]); K.cnt(0); },
    onParam(k) { if (k === "dec") { K.inval(); if (st >= 3) X.step(3); } if (k === "sample") { tot = [0, 0]; cocci = rods = 0; X.bars([]); X.result(null); K.cnt(0); } },
    onAction(k) {
      if (k === "stain") { if (st >= 4) return; K.drip(SC[st]); st++; X.step(st); X.act("stain", { n: SN0[st], disabled: st >= 4 }); K.inval();
        if (st === 3) X.note(`Спиртээр ${X.p.dec} с угаалаа`); return; }
      if (k !== "count") return;
      if (st < 4) { X.note("Будалтын 4 шатыг дуусгасны дараа тоолно", true); return; }
      if ((X.p.obj ?? 0) < 3) { X.note("Нянг 100× иммерсийн объективоор харна", true); return; }
      if (K.sharp() < 55) { X.note("Дүрс бүдэг — фокуслана уу", true); return; }
      if (!K.markField()) return;
      let p = 0, m = 0, cc = 0, rr = 0; K.each(K.data.B, (o) => { ret(o.g, X.p.dec) > 0.5 ? p++ : m++; o.t === "c" ? cc++ : rr++; });
      p = K.mis(p); m = K.mis(m); tot[0] += p; tot[1] += m; cocci += cc; rods += rr; X.row([K.field + 1, p, m, cc, rr]);
      const n = tot[0] + tot[1]; X.bars([["Грам⁺", +pct(tot[0], n).toFixed(1), "#6d28d9"], ["Грам⁻", +pct(tot[1], n).toFixed(1), "#db2777"]]); K.cnt(n); show();
    },
    rec() { const n = tot[0] + tot[1]; if (!n) { X.note("Эхлээд будаж, «Тоолох»", true); return; } X.row(["Нийт", tot[0], tot[1], cocci, rods]); show(); },
    read: () => [["Будалт", st >= 4 ? "дууссан" : `${st}/4 шат`], ["Угаалт", X.p.dec, "с"], ["Грам⁺", tot[0] + tot[1] ? f1(pct(tot[0], tot[0] + tot[1])) : "—", "%"]],
    monInfo: () => [`Шат: ${SN0[Math.min(st, 4)]}`, `Тоолсон: ${tot[0] + tot[1]}`],
    snap: () => ({ st, t: tot, c: cocci, r: rods }), load(s) { if (!s) return; st = s.st || 0; tot = s.t || [0, 0]; cocci = s.c || 0; rods = s.r || 0; X.act("stain", { n: SN0[Math.min(st, 4)], disabled: st >= 4 }); K.inval(); },
  };
};

/* ======================= yeast — нахиалах мөөгөнцөр, метилен цэнхэрээр амьдрах чадвар ======================= */
MODES.yeast = (K, X) => {
  const SM = { fresh: ["Идэвхжүүлсэн хуурай мөөгөнцөр", 0.95, 0.28], ferm: ["Исгэлтийн 6 дахь цаг", 0.9, 0.45], old: ["Хугацаа хэтэрсэн (2 жил)", 0.55, 0.07], eth: ["Этанол 15%-д 1 ц", 0.38, 0.04], heat: ["60 °C-д 10 мин халаасан", 0.03, 0] };
  let mb = false, tot = [0, 0, 0];
  const world = { tw: 170, th: 170,
    gen(r) { const s = SM[X.p.sample];
      const cells = scatter(r, 150, 170, 170, (q) => U(q, 2.4, 3.4), 0.3, 6).map((o) => ({ ...o, a: U(r, 0, TAU), e: U(r, 0.75, 0.92), live: r() < s[1], bud: r() < s[2] ? U(r, 0.35, 0.65) : 0, vac: U(r, 0.3, 0.5) }));
      for (const o of cells) if (!o.live) o.bud *= 0.3;
      return { cells }; },
    draw(c, V, D) {
      K.wrap(c, V, D.cells, (o) => { const blue = mb && !o.live, lw = Math.max(0.25, V.px * 0.8);
        const body = (x, y, rx, ry, a) => { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fillStyle = blue ? "rgba(37,70,168,.82)" : "rgba(250,248,235,.75)"; c.fill(); c.lineWidth = lw; c.strokeStyle = blue ? "rgba(20,40,120,.95)" : "rgba(95,90,70,.75)"; c.stroke(); };
        body(o.x, o.y, o.r, o.r * o.e, o.a);
        if (o.bud) { const bx = o.x + Math.cos(o.a) * o.r * (1 + o.bud * 0.75), by = o.y + Math.sin(o.a) * o.r * (1 + o.bud * 0.75); body(bx, by, o.r * o.bud, o.r * o.bud * 0.9, o.a); }
        if (!blue) { c.beginPath(); c.arc(o.x - o.r * 0.15, o.y + o.r * 0.1, o.r * o.vac, 0, TAU); c.fillStyle = "rgba(255,255,255,.75)"; c.fill(); c.lineWidth = lw * 0.6; c.strokeStyle = "rgba(120,115,95,.4)"; c.stroke(); }
      });
    } };
  const show = () => { const n = tot[0] + tot[1]; if (n >= 200 && mb) { const v = pct(tot[0], n), b = pct(tot[2], n);
    X.result(`${n} эс: амьд <b>${f1(v)}%</b>, нахиалж буй (нахиалалтын индекс) <b>${f1(b)}%</b>. ${v >= 90 ? "Идэвхтэй, эрүүл өсгөвөр — исгэлтэд тохиромжтой." : v >= 50 ? "Амьдрах чадвар буурсан." : "Ихэнх эс үхсэн — исгэлтэд ашиглах боломжгүй."}`); X.step(5); } };
  return {
    title: "Мөөгөнцөр: нахиалалт, амьдрах чадвар", inst: "light", obj0: 2, world, regenOn: ["sample"], zoom: true, counter: true,
    goal: "Saccharomyces cerevisiae-ийн нахиалах үржлийг ажиглаж, метилен цэнхэрээр амьд/үхсэн эсийг ялгаж амьдрах чадвар ба нахиалалтын индексийг тодорхойлох.",
    kit: ["Гэрлийн микроскоп (40×, 100×)", "Мөөгөнцрийн суспенз (5% сахартай)", "Метилен цэнхэр 0.01%", "Шилэн бэлдмэл, бүрхүүл шил", "Гар тоолуур"],
    theory: "<p>Мөөгөнцөр (4–8 мкм, зууван) <b>нахиалж</b> үрждэг: эх эсээс жижиг нахиа тасарна. Нахиалалтын индекс = нахиатай эс / нийт × 100% — өсөлтийн идэвхийг илтгэнэ.</p><p>Амьд эсийн фермент (дегидрогеназа) метилен цэнхрийг өнгөгүй лейко хэлбэрт ангижруулдаг тул <b>амьд эс өнгөгүй</b>, <b>үхсэн эс хөх</b> харагдана. Амьдрах чадвар = өнгөгүй / нийт × 100%.</p>",
    safety: "Аюулгүй организм. Метилен цэнхэр арьс, хувцас будна.",
    steps: ["Мөөгөнцрийг бүлээн сахартай усанд идэвхжүүлнэ (бэлэн)", "Суспензид метилен цэнхэр (1:1) нэмж 5 мин хүлээнэ", "40× объективоор фокуслан эс, нахиаг ажиглана", "«Тоолох» товчоор амьд, үхсэн, нахиалж буй эсийг тоолно", "Хэд хэдэн талбайд нийт 200-аас дээш эс тоолно", "Амьдрах чадвар, нахиалалтын индексийг тооцож дүгнэнэ"],
    objStep: 2, focusStep: 2, fieldStep: 4,
    params: [{ k: "sample", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "fresh" }],
    actions: [{ k: "mb", n: "Метилен цэнхэр нэмэх", icon: "drop" }, { k: "count", n: "Тоолох", icon: "plus", pri: true }],
    chart: { x: "Ангилал", y: "Эзлэх хувь, %" }, cols: ["Талбай", "Амьд", "Үхсэн", "Нахиатай", "Амьд %"],
    stains: [["Метилен цэнхэр", "#1e40af"], ["Сахар 5%", "#a16207"]], slide: { color: "#f1e9d0" },
    bench3d() { props(X, [["beaker", -2.7, 1.5, { c: "#efd9a8", name: "Мөөгөнцрийн суспенз (исгэлт)", l: 0.6 }], ["dropper", -4.2, 0.5]]); },
    bg: () => mb ? "#eef2f8" : "#f2f1ea",
    reset() { mb = false; tot = [0, 0, 0]; X.act("mb", { disabled: false }); X.bars([]); K.cnt(0); },
    onParam(k) { if (k === "sample") { tot = [0, 0, 0]; X.bars([]); X.result(null); K.cnt(0); } },
    onAction(k) {
      if (k === "mb") { if (mb) return; mb = true; K.drip("#1e40af"); X.step(1); X.act("mb", { disabled: true }); K.inval(); return; }
      if (k !== "count") return;
      if (!mb) { X.note("Эхлээд метилен цэнхэр нэмнэ үү — тэгэхгүй бол амьд/үхсэн ялгагдахгүй", true); return; }
      if ((X.p.obj ?? 0) < 2 || K.sharp() < 55) { X.note("40× объектив сонгож, фокуслана уу", true); return; }
      if (!K.markField()) return;
      let l = 0, d = 0, b = 0; K.each(K.data.cells, (o) => { o.live ? l++ : d++; if (o.bud > 0.1) b++; });
      l = K.mis(l); d = K.mis(d); b = K.mis(b); tot[0] += l; tot[1] += d; tot[2] += b; X.row([K.field + 1, l, d, b, +pct(l, l + d).toFixed(1)]);
      const n = tot[0] + tot[1]; X.bars([["Амьд", +pct(tot[0], n).toFixed(1), "#16a34a"], ["Үхсэн", +pct(tot[1], n).toFixed(1), "#1d4ed8"], ["Нахиатай", +pct(tot[2], n).toFixed(1), "#f59e0b"]]);
      K.cnt(n); X.step(3); show();
    },
    rec() { const n = tot[0] + tot[1]; if (!n) { X.note("Эхлээд «Тоолох»", true); return; } X.row(["Нийт", ...tot, +pct(tot[0], n).toFixed(1)]); show(); },
    read: () => { const n = tot[0] + tot[1]; return [["Тоолсон эс", n], ["Амьд", n ? f1(pct(tot[0], n)) : "—", "%"], ["Нахиалалт", n ? f1(pct(tot[2], n)) : "—", "%"]]; },
    snap: () => ({ mb, t: tot }), load(s) { if (!s) return; mb = !!s.mb; tot = s.t || [0, 0, 0]; X.act("mb", { disabled: mb }); K.inval(); },
  };
};

/* ======================= mold — хөгц мөөг (Rhizopus / Penicillium / Aspergillus) ======================= */
MODES.mold = (K, X) => {
  const SP = { rh: ["Rhizopus stolonifer (талхны хөгц)", 11, 7, 0, 125], pe: ["Penicillium (ногоон хөгц)", 3.5, 3, 1, 70], as: ["Aspergillus niger (хар хөгц)", 6, 4, 1, 120] };
  const meas = [];
  const walk = (r, x, y, a, n, step, w, bend = 0.25) => { const P = [[x, y]]; for (let i = 0; i < n; i++) { a += U(r, -bend, bend); x += Math.cos(a) * step; y += Math.sin(a) * step; P.push([x, y]); } return { P, w }; };
  const world = { tw: 1600, th: 1600,
    gen(r) { const s = SP[X.p.sp], H = [], heads = [], spores = [];
      for (let i = 0; i < 28; i++) { const h = walk(r, U(r, 0, 1600), U(r, 0, 1600), U(r, 0, TAU), 14, U(r, 35, 60), s[1] * U(r, 0.8, 1.2)); H.push(h);
        if (r() < 0.6) { const b = h.P[4 + (r() * 6 | 0)]; H.push(walk(r, b[0], b[1], U(r, 0, TAU), 7, 40, h.w * 0.85)); } }
      for (let i = 0; i < 9; i++) { const x = U(r, 150, 1450), y = U(r, 150, 1450), a = -Math.PI / 2 + U(r, -0.5, 0.5), L = U(r, 260, 520);
        heads.push({ x: x + Math.cos(a) * L, y: y + Math.sin(a) * L, bx: x, by: y, a, R: s[4] / 2 * U(r, 0.85, 1.15), br: r() < 0.35, seed: (r() * 1e9) | 0 }); }
      for (let i = 0; i < 160; i++) spores.push({ x: U(r, 0, 1600), y: U(r, 0, 1600), r: s[2] / 2 * U(r, 0.85, 1.15) });
      for (const h of H) { let cx = 0, cy = 0; h.P.forEach(([x, y]) => { cx += x; cy += y; }); h.x = cx / h.P.length; h.y = cy / h.P.length; h.r = Math.max(...h.P.map(([x, y]) => Math.hypot(x - h.x, y - h.y))) + h.w; }
      for (const o of heads) { o.x0 = o.x; o.y0 = o.y; o.x = (o.x + o.bx) / 2; o.y = (o.y + o.by) / 2; o.r = Math.hypot(o.x0 - o.bx, o.y0 - o.by) / 2 + o.R * 1.6; }
      return { H, heads, spores }; },
    draw(c, V, D) {
      const sp = X.p.sp, s = SP[sp], hy = "rgba(110,150,215,.55)", ed = "rgba(40,70,150,.8)", lw0 = Math.max(0.8, V.px * 0.7);
      const tube = (P, w) => { c.lineJoin = c.lineCap = "round"; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = ed; c.lineWidth = w + lw0 * 1.6; c.stroke(); c.strokeStyle = hy; c.lineWidth = w; c.stroke();
        if (s[3] && V.k > 0.25) { c.strokeStyle = ed; c.lineWidth = lw0; for (let i = 1; i < P.length; i++) { const [x0, y0] = P[i - 1], [x1, y1] = P[i], a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, mx = (x0 + x1) / 2, my = (y0 + y1) / 2; c.beginPath(); c.moveTo(mx - Math.cos(a) * w / 2, my - Math.sin(a) * w / 2); c.lineTo(mx + Math.cos(a) * w / 2, my + Math.sin(a) * w / 2); c.stroke(); } } };
      K.wrap(c, V, D.H, (h) => tube(h.P, h.w));
      K.wrap(c, V, D.spores, (o) => { c.beginPath(); c.arc(o.x, o.y, o.r, 0, TAU); c.fillStyle = sp === "as" ? "rgba(40,30,50,.85)" : sp === "pe" ? "rgba(60,110,190,.8)" : "rgba(60,70,110,.8)"; c.fill(); });
      K.wrap(c, V, D.heads, (o) => { const rr = rng(o.seed);
        tube([[o.bx, o.by], [o.x0, o.y0]], sp === "rh" ? s[1] * 1.2 : sp === "as" ? 9 : 3.5);
        if (sp === "rh") { for (let i = 0; i < 6; i++) { const a = Math.PI / 2 + U(rr, -1, 1); tube([[o.bx, o.by], [o.bx + Math.cos(a) * 40, o.by + Math.sin(a) * 40], [o.bx + Math.cos(a + 0.4) * 70, o.by + Math.sin(a + 0.4) * 70]], 4); }
          if (o.br) { c.beginPath(); c.arc(o.x0, o.y0, o.R * 0.55, Math.PI, 0); c.fillStyle = "rgba(120,160,220,.7)"; c.fill(); c.strokeStyle = ed; c.lineWidth = lw0 * 1.5; c.stroke(); for (let i = 0; i < 40; i++) { const a = U(rr, 0, TAU), d = U(rr, o.R * 0.7, o.R * 1.6); c.beginPath(); c.arc(o.x0 + Math.cos(a) * d, o.y0 + Math.sin(a) * d, 3.5, 0, TAU); c.fillStyle = "rgba(40,50,90,.85)"; c.fill(); } }
          else { const g = c.createRadialGradient(o.x0 - o.R * 0.3, o.y0 - o.R * 0.3, o.R * 0.1, o.x0, o.y0, o.R); g.addColorStop(0, "#3b4a6b"); g.addColorStop(1, "#0f1424"); c.beginPath(); c.arc(o.x0, o.y0, o.R, 0, TAU); c.fillStyle = g; c.fill(); c.fillStyle = "rgba(160,180,220,.35)"; for (let i = 0; i < 50; i++) { const a = U(rr, 0, TAU), d = Math.sqrt(rr()) * o.R * 0.95; c.beginPath(); c.arc(o.x0 + Math.cos(a) * d, o.y0 + Math.sin(a) * d, 3, 0, TAU); c.fill(); } } }
        else if (sp === "pe") { for (let b = -1; b <= 1; b++) { const a0 = o.a + b * 0.45, mx = o.x0 + Math.cos(a0) * 14, my = o.y0 + Math.sin(a0) * 14; tube([[o.x0, o.y0], [mx, my]], 3);
            for (let p = -1; p <= 1; p++) { const a1 = a0 + p * 0.28, px = mx + Math.cos(a1) * 10, py = my + Math.sin(a1) * 10; tube([[mx, my], [px, py]], 2.2);
              for (let k = 1; k <= 8; k++) { c.beginPath(); c.arc(px + Math.cos(a1) * k * 3.1, py + Math.sin(a1) * k * 3.1, 1.5, 0, TAU); c.fillStyle = "rgba(50,100,180,.85)"; c.fill(); } } } }
        else { c.beginPath(); c.arc(o.x0, o.y0, 20, 0, TAU); c.fillStyle = "rgba(120,160,220,.75)"; c.fill(); c.strokeStyle = ed; c.lineWidth = lw0; c.stroke();
          for (let i = 0; i < 46; i++) { const a = o.a + U(rr, -2.2, 2.2); for (let k = 0; k < 9; k++) { const d = 22 + k * 4.2; c.beginPath(); c.arc(o.x0 + Math.cos(a) * d, o.y0 + Math.sin(a) * d, 2, 0, TAU); c.fillStyle = k < 1 ? "rgba(90,120,190,.8)" : "rgba(25,20,35,.85)"; c.fill(); } } }
      });
    } };
  const res = () => { if (meas.length >= 3) { const W = stat(meas.map((m) => m[0])), S = stat(meas.map((m) => m[1])), Hd = stat(meas.map((m) => m[2]).filter((v) => v > 0)), s = SP[X.p.sp];
    X.result(`Гифийн өргөн ${f1(W.m)} мкм, ${s[3] ? "<b>хуваалттай (септтэй)</b>" : "<b>хуваалтгүй (ценоцит)</b>"}; спорын голч ${f1(S.m)} мкм${Hd.n ? `; ${X.p.sp === "rh" ? "спорангийн" : X.p.sp === "pe" ? "сойз (пеницилл)-ийн" : "конидийн толгойн"} голч ${f0(Hd.m)} мкм` : ""}. Тодорхойлолт: <b>${s[0]}</b> — ${X.p.sp === "rh" ? "Mucoromycota: спорангиофорын үзүүрт хар спорангий, ризоид" : X.p.sp === "pe" ? "Ascomycota: салаалсан конидиофор, сойз хэлбэрийн фиалид, конидийн гинж" : "Ascomycota: бөмбөрцөг везикул, түүнийг тойрсон фиалид, хар конидийн гинж"}.`); X.step(5); } };
  return {
    title: "Хөгц мөөгний мицели ба спор", inst: "light", obj0: 1, world, regenOn: ["sp"],
    center: (f) => { const h = K.data?.heads[f % (K.data?.heads.length || 1)]; return h ? [h.x0 + 10, h.y0 + 30] : [800, 800]; },
    goal: "Лактофенол-хөвөн цэнхрээр будсан хөгц мөөгний гиф, спор үүсгэх эрхтнийг ажиглаж хэмжин, удмыг (Rhizopus, Penicillium, Aspergillus) тодорхойлох.",
    kit: ["Гэрлийн микроскоп (10×, 40×)", "Хөгцөрсөн талх / жимс, Сабуро агар дээрх өсгөвөр", "Лактофенол-хөвөн цэнхэр (LPCB)", "Тунгалаг наалдамхай тууз, хямсаа", "Шилэн бэлдмэл"],
    theory: "<p><b>Гиф</b> — мөөгний утаслаг эс, нийлээд <b>мицели</b> үүсгэнэ. Mucoromycota (Rhizopus)-д гиф хуваалтгүй (ценоцит), өргөн (6–15 мкм); Ascomycota (Penicillium, Aspergillus)-д хуваалттай (септтэй), нарийн (2–6 мкм).</p><p>Rhizopus: спорангиофорын үзүүрт спорангий (100–150 мкм) дотор спорангиоспор, ризоид. Penicillium: конидиофор → метул → фиалид → конидийн гинж (сойз). Aspergillus: везикул (20–50 мкм) + фиалид → радиаль конидийн гинж.</p><p>LPCB: фенол — мөөгийг үхүүлнэ, сүүн хүчил — бүтцийг хадгална, хөвөн цэнхэр — хитиныг будна.</p>",
    safety: "Мөөгний спор харшил, амьсгалын замын өвчин үүсгэж болно — аягыг битүү байлгаж, маск зүүнэ. Фенолтой будаг арьс түлнэ.",
    steps: ["Туузаар хөгцнөөс дээж авч, LPCB дусалтай шилэн дээр наана (бэлэн)", "10× объективоор мицели, спор үүсгэгч эрхтнийг олно", "40× дээр гифийн хуваалт (септ), спорын хэлбэрийг ажиглана", "«Хэмжих» товчоор гифийн өргөн, спор, толгойн голчийг хэмжинэ", "«Талбай солих»-оор өөр спор үүсгэгч эрхтэнд шилжиж давтана", "Шинж тэмдгээр удмыг тодорхойлно"],
    objStep: 2, focusStep: 2, fieldStep: 4,
    params: [{ k: "sp", n: "Дээж", opts: Object.entries(SP).map(([k, v]) => [k, v[0]]), v: "rh" }],
    actions: [{ k: "meas", n: "Хэмжих", icon: "plus", pri: true }],
    chart: { x: "Гифийн өргөн, мкм", y: "Спорын голч, мкм", type: "scatter", xr: [0, 16], yr: [0, 10] }, cols: ["Талбай", "Гиф, мкм", "Септ", "Спор ⌀, мкм", "Толгой ⌀, мкм"],
    stains: [["LPCB", "#1d4ed8"], ["Спирт 70%", "#94a3b8"]], slide: { color: "#bfdbfe" },
    bench3d() { props(X, [["petri", -2.6, 1.6, { name: "Сабуро агар дээрх хөгц", agar: "#efe4c4", paint: (c) => { c.fillStyle = "#efe4c4"; c.beginPath(); c.arc(256, 256, 250, 0, TAU); c.fill(); const g = c.createRadialGradient(256, 256, 20, 256, 256, 200); g.addColorStop(0, X.p.sp === "pe" ? "#4d7c4a" : "#2b2b2b"); g.addColorStop(0.7, "#d9d6cc"); g.addColorStop(1, "rgba(239,228,196,0)"); c.fillStyle = g; c.beginPath(); c.arc(256, 256, 210, 0, TAU); c.fill(); } }], ["box", -3.9, 1.9, { name: "Хөгцөрсөн талх", c: "#c8a165", w: 0.8, h: 0.45, d: 0.6 }]]); },
    bg: () => "#eef2f7",
    reset() { meas.length = 0; X.step(0); },
    onParam(k) { if (k === "sp") { meas.length = 0; X.plotClear(); X.result(null); } if ((X.p.obj ?? 0) >= 2 && K.sharp() > 70) X.step(2); },
    onAction(k) {
      if (k !== "meas") return; if ((X.p.obj ?? 0) < 1 || K.sharp() < 55) { X.note("10×/40× объектив сонгож фокуслана уу", true); return; }
      const s = SP[X.p.sp]; let hw = [], hd = 0; K.each(K.data.H, (h) => hw.push(h.w), 1.3); K.each(K.data.heads, (o) => (hd = o.R * 2 * (X.p.sp === "rh" ? 1 : X.p.sp === "pe" ? 0.55 : 1)), 1.6);
      const w = (hw.length ? stat(hw).m : s[1]) * (1 + X.noise(0.05)), sd = s[2] * (1 + X.noise(0.06)), hdm = hd ? hd * (1 + X.noise(0.04)) : 0;
      meas.push([w, sd, hdm]); X.row([K.field + 1, +w.toFixed(1), s[3] ? "тийм" : "үгүй", +sd.toFixed(1), hdm ? +hdm.toFixed(0) : "—"]); X.plot(0, +w.toFixed(2), +sd.toFixed(2)); X.step(3); res();
    },
    rec() { if (!meas.length) { X.note("Эхлээд «Хэмжих»", true); return; } const W = stat(meas.map((m) => m[0])), S = stat(meas.map((m) => m[1])); X.row([`Дундаж (n=${meas.length})`, +W.m.toFixed(1), SP[X.p.sp][3] ? "тийм" : "үгүй", +S.m.toFixed(1), "—"]); res(); },
    read: () => [["Хурц байдал", K.sharp(), "%"], ["Хэмжилт", meas.length], ["Гифийн өргөн", meas.length ? f1(stat(meas.map((m) => m[0])).m) : "—", meas.length ? "мкм" : ""]],
    snap: () => ({ m: meas }), load(s) { if (s?.m) { meas.length = 0; meas.push(...s.m); } },
  };
};

/* ======================= leaf — навчны эпидерми, амьсгалын нүх ======================= */
MODES.leaf = (K, X) => {
  const SM = { bl: ["Шош — навчны доод тал", 0, 280, 0.22], bu: ["Шош — навчны дээд тал", 0, 70, 0.1], cl: ["Эрдэнэ шиш — доод тал", 1, 110, 0.2], cu: ["Эрдэнэ шиш — дээд тал", 1, 85, 0.17] };
  const tot = [0, 0], dens = [];
  const T0 = 600;
  const world = { tw: T0, th: T0,
    gen(r) { const s = SM[X.p.sample], A = T0 * T0 / 1e6, nS = Math.round(s[2] * A), nE = Math.round(nS * (1 - s[3]) / s[3]), D = { mono: s[1] };
      if (!s[1]) { const pts = []; for (let i = 0; i < nE; i++) pts.push([U(r, 0, T0), U(r, 0, T0)]); D.cells = voronoi(pts, T0, T0, 14); D.st = scatter(r, nS, T0, T0, () => 13, 6, 13).map((o) => ({ ...o, a: U(r, 0, Math.PI) })); }
      else { const fw = 22, nf = Math.round(T0 / fw), cells = [], st = [], perF = Math.max(1, Math.round(nS / Math.round(nf / 5)));
        for (let f = 0; f < nf; f++) { const y = (f + 0.5) * T0 / nf, stom = f % 5 === 2; let x = U(r, 0, 40);
          if (stom) { const sp = T0 / perF; for (let k = 0; k < perF; k++) { const sx = (k + U(r, 0.35, 0.65)) * sp; st.push({ x: sx, y, r: 16, a: 0 }); } }
          while (x < T0) { const l = stom ? U(r, 25, 40) : U(r, 70, 140); cells.push({ x: x + l / 2, y, r: l / 2 + 12, l, w: T0 / nf, seed: (r() * 1e9) | 0 }); x += l; } }
        D.cells = cells; D.st = st; D.nE = cells.filter((c0) => c0.l > 50).length; }
      return D; },
    draw(c, V, D) {
      const open = X.p.cond === "light" ? 1 : 0.12, wall = "rgba(70,110,60,.75)", lw = Math.max(1.1, V.px * 0.8);
      if (!D.mono) {
        const wav = (a, b) => { let p = a, q = b, flip = 1; if (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])) { p = b; q = a; flip = -1; } const dx = q[0] - p[0], dy = q[1] - p[1], L0 = Math.hypot(dx, dy), n = Math.max(1, Math.round(L0 / 14)), amp = Math.min(4.5, L0 * 0.18) * ((hash(p[0].toFixed(1) + "," + p[1].toFixed(1)) & 1) ? 1 : -1), pts = [];
          for (let i = 1; i <= 8; i++) { const t = i / 8, o = Math.sin(t * n * Math.PI) * amp; pts.push([p[0] + dx * t - dy / L0 * o, p[1] + dy * t + dx / L0 * o]); } return flip > 0 ? pts : pts.reverse().slice(1).concat([b]); };
        K.wrap(c, V, D.cells, (o) => { const P = o.poly; c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if (V.k > 0.3) for (const q of wav(a, b)) c.lineTo(q[0], q[1]); else c.lineTo(b[0], b[1]); } c.closePath(); c.fillStyle = "rgba(205,235,190,.35)"; c.fill(); c.strokeStyle = wall; c.lineWidth = lw; c.stroke(); });
      } else {
        K.wrap(c, V, D.cells, (o) => { const x0 = o.x - o.l / 2, y0 = o.y - o.w / 2, rr = rng(o.seed); c.beginPath(); c.moveTo(x0, y0); const n = Math.round(o.l / 8);
          for (let i = 1; i <= n; i++) c.lineTo(x0 + o.l * i / n, y0 + (i % 2 ? 1.6 : -1.6)); c.lineTo(x0 + o.l, y0 + o.w); for (let i = n - 1; i >= 0; i--) c.lineTo(x0 + o.l * i / n, y0 + o.w + (i % 2 ? 1.6 : -1.6)); c.closePath();
          c.fillStyle = `rgba(205,235,190,${0.3 + rr() * 0.1})`; c.fill(); c.strokeStyle = wall; c.lineWidth = lw; c.stroke(); });
      }
      K.wrap(c, V, D.st, (o) => { c.save(); c.translate(o.x, o.y); c.rotate(o.a);
        if (!D.mono) { c.beginPath(); c.ellipse(0, 0, 15, 12, 0, 0, TAU); c.fillStyle = "rgba(225,242,215,.95)"; c.fill(); c.strokeStyle = wall; c.lineWidth = lw; c.stroke();
          for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(0, sg * 4.2, 11, 4.6, 0, 0, TAU); c.fillStyle = "rgba(120,175,95,.85)"; c.fill(); c.strokeStyle = "rgba(50,90,40,.9)"; c.stroke(); c.fillStyle = "rgba(40,120,40,.9)"; for (let i = -2; i <= 2; i++) { c.beginPath(); c.arc(i * 3.2, sg * 4.5, 0.9, 0, TAU); c.fill(); } }
          c.beginPath(); c.ellipse(0, 0, 6.5, 0.4 + 2.2 * open, 0, 0, TAU); c.fillStyle = "rgba(40,50,35,.9)"; c.fill(); }
        else { c.fillStyle = "rgba(190,225,175,.9)"; c.strokeStyle = wall; c.lineWidth = lw; for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(0, sg * 9.5, 13, 5.5, 0, 0, TAU); c.fill(); c.stroke(); }
          for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(-12, sg * 1.2); c.quadraticCurveTo(-14, sg * 4.5, -9, sg * 4); c.lineTo(9, sg * 4); c.quadraticCurveTo(14, sg * 4.5, 12, sg * 1.2); c.lineTo(-12, sg * 1.2); c.fillStyle = "rgba(110,165,90,.9)"; c.fill(); c.stroke(); }
          c.beginPath(); c.ellipse(0, 0, 7, 0.3 + 1.1 * open, 0, 0, TAU); c.fillStyle = "rgba(40,50,35,.9)"; c.fill(); }
        c.restore(); });
    } };
  const show = () => { if (dens.length >= 3) { const d = stat(dens), si = pct(tot[0], tot[0] + tot[1]), s = SM[X.p.sample];
    X.result(`${dens.length} талбайн дундаж нягт <b>${f0(d.m)} ± ${f0(d.sd)} нүх/мм²</b>, амьсгалын нүхний индекс SI = ${f1(si)}%. ${s[1] ? "Нэг үрийн хуваалттай: нүхнүүд эгнээгээр, гантель хэлбэрийн хамгаалах эстэй." : "Хоёр үрийн хуваалттай: эпидермийн эс эрээн хээтэй, нүх жигд бус тархсан, бөөр хэлбэрийн хамгаалах эстэй."} ${X.p.sample.endsWith("l") ? "Доод тал нь" : "Дээд тал нь"} ${X.p.sample.endsWith("l") ? "илүү олон нүхтэй — ууршилтыг багасгах дасан зохицол." : "цөөн нүхтэй."} ${X.p.cond === "light" ? "Гэрэлд нүх нээлттэй." : "Харанхуйд хамгаалах эсүүд тургорын даралтаа алдаж нүх хаагдсан."}`); X.step(5); } };
  return {
    title: "Навчны амьсгалын нүхний нягт", inst: "light", obj0: 2, world, regenOn: ["sample"], counter: true,
    goal: "Навчны эпидермийн хальснаас амьсгалын нүхийг тоолж нягт (нүх/мм²), амьсгалын нүхний индексийг тооцож, навчны хоёр тал ба ургамлын бүлгийг харьцуулах.",
    kit: ["Гэрлийн микроскоп (10×, 40×)", "Шош, эрдэнэ шишийн навч", "Тунгалаг хумсны будаг, наалдамхай тууз", "Шилэн бэлдмэл", "Гар тоолуур"],
    theory: "<p>Амьсгалын нүх (stoma) — хос <b>хамгаалах эс</b>ийн хоорондох нүх; CO₂ шингээх, ус ууршуулах. Гэрэлд K⁺ ион хамгаалах эсэд орж осмосоор ус татан нүх нээгдэнэ; харанхуй, ган, абсцизийн хүчил хаана.</p><p><b>Нягт</b> = тоо / талбайн талбай; 40× талбайн голч 0.45 мм → S = π·0.225² = 0.159 мм². <b>Индекс</b> SI = S / (S + E) × 100%, E — эпидермийн эс.</p><p>Хоёр үрийн хуваалттай (шош) навчны доод талд 200–300 нүх/мм², дээд талд цөөн; эрдэнэ шиш (нэг үрийн хуваалттай)-д хоёр талд ойролцоо.</p>",
    steps: ["Навчны гадаргууд хумсны будаг түрхэж хатаагаад туузаар хуулж шилэн дээр наана (бэлэн)", "10× объективоор эпидермийн хэвийг олно", "40× объективоор фокуслан хамгаалах эс, нүхийг ажиглана", "«Тоолох» товчоор талбайн нүх ба эпидермийн эсийг тоолно", "3-аас доошгүй талбай тоолж, дээд/доод талыг харьцуулна", "Нягт ба индексийг тооцоолж дүгнэнэ"],
    objStep: 1, focusStep: 2, fieldStep: 4,
    params: [{ k: "sample", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "bl" }, { k: "cond", n: "Нөхцөл", opts: [["light", "Гэрэлд (нүх нээлттэй)"], ["dark", "Харанхуйд 2 ц (хаалттай)"]], v: "light" }],
    actions: [{ k: "count", n: "Тоолох", icon: "plus", pri: true }],
    chart: { x: "Талбай №", y: "Нягт, нүх/мм²", type: "both" }, cols: ["Талбай", "Нүх (S)", "Эпидерм (E)", "Нягт, /мм²", "SI, %"],
    stains: [["Хумсны будаг", "#e11d48"], ["Нэрмэл ус", "#64748b"]], slide: { color: "#d9f99d" },
    bench3d() { const lf = X.lathe([[0.001, 0], [0.5, 0.1], [0.62, 0.6], [0.35, 1.2], [0.001, 1.5]], X.mat("#4d9a3a", { side: 2, r: 0.6 }), { seg: 12 }); lf.scale.set(1, 1, 0.08); lf.rotation.x = -Math.PI / 2 + 0.05; X.add(lf, -3.1, 0.08, 2.2); X.tag(lf, "Шошны навч"); props(X, [["box", -4.3, 1.4, { name: "Тунгалаг хумсны будаг", c: "#fda4af", w: 0.35, h: 0.6, d: 0.35 }]]); },
    bg: () => "#eef5e8",
    reset() { tot[0] = tot[1] = 0; dens.length = 0; K.cnt(0); },
    onParam(k) { if (k === "sample" || k === "cond") { tot[0] = tot[1] = 0; dens.length = 0; X.plotClear(); X.result(null); K.cnt(0); K.inval(); } },
    onAction(k) {
      if (k !== "count") return; if ((X.p.obj ?? 0) < 2 || K.sharp() < 55) { X.note("40× объектив сонгож, фокуслана уу", true); return; }
      if (!K.markField()) return;
      let s = 0, e = 0; K.each(K.data.st, () => s++); K.each(K.data.cells, (o) => { if (!K.data.mono || o.l > 50) e++; });
      s = K.mis(s); e = K.mis(e); tot[0] += s; tot[1] += e; const A = K.geom().area / 1e6, d = s / A; dens.push(d);
      X.row([K.field + 1, s, e, +d.toFixed(0), +pct(s, s + e).toFixed(1)]); X.plot(0, dens.length, +d.toFixed(0)); K.cnt(tot[0]); X.step(3); show();
    },
    rec() { if (!dens.length) { X.note("Эхлээд «Тоолох»", true); return; } X.row(["Дундаж", +(tot[0] / dens.length).toFixed(1), +(tot[1] / dens.length).toFixed(1), +stat(dens).m.toFixed(0), +pct(tot[0], tot[0] + tot[1]).toFixed(1)]); show(); },
    read: () => [["Талбайн талбай", (K.geom().area / 1e6).toFixed(3), "мм²"], ["Тоолсон нүх", tot[0]], ["Дундаж нягт", dens.length ? f0(stat(dens).m) : "—", dens.length ? "/мм²" : ""]],
    snap: () => ({ t: tot, d: dens }), load(s) { if (!s) return; tot[0] = s.t?.[0] || 0; tot[1] = s.t?.[1] || 0; dens.length = 0; dens.push(...(s.d || [])); },
  };
};

/* ======================= tissue — эдийн зүсэлт (H&E), хавдар, иммуногистохими ======================= */
MODES.tissue = (K, X, sub) => {
  const tumor = sub === "tumor", ihc = sub === "ihc", HEM = "#46308a", EOS = "rgba(232,150,188,.6)";
  const TIS = { liver: ["Элэг (гепатоцит, төв вен)", "гепатоцитын голч"], thy: ["Бамбай булчирхай (фолликул)", "фолликулын голч"], mus: ["Араг ясны булчин (уртааш)", "булчингийн ширхэгийн өргөн"] };
  const GR = { ben: ["Хоргүй (фиброаденома)", 3.3, 0.3, 0, 1], low: ["Карцинома — бага зэрэглэл", 4.1, 0.75, 1, 2], high: ["Карцинома — өндөр зэрэглэл", 5.3, 1.5, 6, 3] };
  const KI = { low: ["Дээж A", 0.07], mid: ["Дээж B", 0.24], high: ["Дээж C", 0.58] };
  let tot = [0, 0], hpf = [], meas = [], dens = [];
  const kind = () => tumor ? "tumor" : ihc ? "ihc" : X.p.tis;
  const world = { tw: 640, th: 640,
    gen(r) { const kd = kind(), D = { kind: kd, cells: [], nuc: [], st: [], holes: [] }; world.tw = world.th = (kd === "tumor" || kd === "ihc") ? 640 : 900; const S = world.tw;
      if (kd === "tumor" || kd === "ihc") { const g = GR[X.p.grade] || GR.low, nH = tumor ? (X.p.grade === "ben" ? 9 : X.p.grade === "low" ? 5 : 0) : 0;
        for (let i = 0; i < nH; i++) D.holes.push({ x: U(r, 0, S), y: U(r, 0, S), r: U(r, 22, 38) });
        const inHole = (x, y) => D.holes.some((h) => { let dx = x - h.x, dy = y - h.y; dx -= S * Math.round(dx / S); dy -= S * Math.round(dy / S); return dx * dx + dy * dy < h.r * h.r; });
        D.cells = K.vgrid(r, 36, 36, S, S, 0.32, 0.32, 0.5).filter((c) => !inHole(c.x, c.y));
        for (const c of D.cells) { const nr = ihc ? U(r, 3.6, 5) : Math.max(2.4, g[1] + G(r) * g[2]); c.na = nr; c.nb = nr * U(r, 0.72, 0.95); c.rot = U(r, 0, 3); c.dark = U(r, 0.55, 1); c.pos = ihc && r() < KI[X.p.ki][1] ? U(r, 0.4, 1) : 0; c.nx = c.x + U(r, -1.5, 1.5); c.ny = c.y + U(r, -1.5, 1.5); D.nuc.push(c); }
        if (tumor) { const ids = new Set(); while (ids.size < g[3]) ids.add((r() * D.cells.length) | 0); for (const i of ids) D.cells[i].mit = 1 + (r() * 2 | 0); }
      } else if (kd === "liver") {
        const far = (x, y, px, py, rr) => { let dx = x - px, dy = y - py; dx -= S * Math.round(dx / S); dy -= S * Math.round(dy / S); return dx * dx + dy * dy > rr * rr; };
        D.cells = K.vgrid(r, 36, 36, S, S, 0.3, 0.3, 0.5).filter((c) => far(c.x, c.y, 450, 450, 48) && far(c.x, c.y, 0, 0, 62));
        for (const c of D.cells) { c.d = Math.sqrt(4 * polyArea(c.poly) * 0.81 / Math.PI); c.size = c.d; c.na = c.nb = U(r, 3.3, 4); c.nx = c.x; c.ny = c.y; c.dark = 0.8; D.nuc.push(c); if (r() < 0.12) D.nuc.push({ x: c.x + 6, y: c.y + 2, nx: c.x + 6, ny: c.y + 2, na: 3.3, nb: 3.3, dark: 0.8, r: 5 }); }
        D.st = D.cells;
      } else if (kd === "thy") { const pts = []; for (let i = 0; i < 46; i++) pts.push([U(r, 0, S), U(r, 0, S)]);
        D.cells = voronoi(pts, S, S).map((c) => { const P = shrink(c.poly, c.x, c.y, 0.9), A = polyArea(P); c.poly = P; c.size = Math.sqrt(4 * A / Math.PI);
          for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L0 = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L0 / 9)); for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; D.nuc.push({ x: (x % S + S) % S, y: (y % S + S) % S, nx: (x % S + S) % S, ny: (y % S + S) % S, na: 3, nb: 2.6, dark: 0.85, r: 4 }); } }
          return c; }); D.st = D.cells;
      } else { let y = 0; while (y < S - 30) { const h = Math.min(U(r, 45, 80), S - y); const f = { x: S / 2, y: y + h / 2, r: S, h, size: h, tone: U(r, 0, 1) }; D.cells.push(f); D.st.push({ x: U(r, 0, S), y: f.y, size: h, r: 1 }, { x: U(r, 0, S), y: f.y, size: h, r: 1 }, { x: U(r, 0, S), y: f.y, size: h, r: 1 });
          for (let i = 0; i < 9; i++) { const nx = U(r, 0, S), ny = r() < 0.5 ? y + 2.5 : y + h - 2.5; D.nuc.push({ x: nx, y: ny, nx, ny, na: 7, nb: 2, rot: 0, dark: 0.9, r: 8 }); } y += h; } }
      return D; },
    draw(c, V, D) {
      const kd = D.kind, lw = Math.max(0.5, V.px * 0.6), S = world.tw;
      const nucleus = (o) => { c.beginPath(); c.ellipse(o.nx, o.ny, o.na, o.nb, o.rot || 0, 0, TAU);
        if (ihc) c.fillStyle = o.pos ? rgba("#6b3d14", 0.55 + 0.45 * o.pos) : "rgba(95,120,190,.7)"; else c.fillStyle = rgba(HEM, 0.5 + 0.45 * (o.dark || 0.8));
        c.fill(); if (tumor && o.na > 4.6 && V.k > 0.5) { c.fillStyle = "#2a1560"; c.beginPath(); c.arc(o.nx + 1, o.ny - 0.5, 1.1, 0, TAU); c.fill(); } };
      if (kd === "tumor" || kd === "ihc") {
        K.wrap(c, V, D.holes, (h) => { c.beginPath(); c.arc(h.x, h.y, h.r * 0.72, 0, TAU); c.fillStyle = "rgba(255,255,255,.95)"; c.fill(); c.lineWidth = 2; c.strokeStyle = "rgba(225,150,185,.8)"; c.stroke(); });
        K.wrap(c, V, D.cells, (o) => { polyPath(c, shrink(o.poly, o.x, o.y, 0.95), true); c.fillStyle = ihc ? "rgba(210,215,232,.55)" : EOS; c.fill();
          if (o.mit) { c.strokeStyle = "#241050"; c.lineCap = "round"; c.lineWidth = 1.5; c.save(); c.translate(o.x, o.y); c.rotate(o.rot);
            if (o.mit === 1) { c.lineWidth = 2.6; c.beginPath(); c.moveTo(-5, 0); c.lineTo(5, 0); c.stroke(); c.lineWidth = 1; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 2, -2.2); c.lineTo(i * 2, 2.2); c.stroke(); } }
            else for (const sg of [-1, 1]) { c.lineWidth = 2.3; c.beginPath(); c.moveTo(-4, sg * 4); c.quadraticCurveTo(0, sg * 2.6, 4, sg * 4); c.stroke(); }
            c.restore(); } else nucleus(o); });
      } else if (kd === "liver") {
        K.wrap(c, V, D.cells, (o) => { polyPath(c, shrink(o.poly, o.x, o.y, 0.9), true); c.fillStyle = "rgba(228,140,180,.72)"; c.fill(); });
        K.wrap(c, V, D.nuc, nucleus);
        K.wrap(c, V, [{ x: 450, y: 450, r: 60 }], (o) => { c.beginPath(); c.arc(o.x, o.y, 42, 0, TAU); c.fillStyle = "#fffafa"; c.fill(); c.lineWidth = 1.6; c.strokeStyle = rgba(HEM, 0.6); c.stroke(); c.fillStyle = "rgba(226,72,60,.85)"; for (let i = 0; i < 14; i++) { c.beginPath(); c.arc(o.x + Math.cos(i * 2.4) * (8 + i * 2), o.y + Math.sin(i * 2.4) * (8 + i * 2), 3.4, 0, TAU); c.fill(); } });
        K.wrap(c, V, [{ x: 0, y: 0, r: 70 }], (o) => { c.beginPath(); c.arc(o.x, o.y, 58, 0, TAU); c.fillStyle = "rgba(244,196,214,.95)"; c.fill();
          c.beginPath(); c.ellipse(o.x - 14, o.y - 8, 26, 18, 0.3, 0, TAU); c.fillStyle = "#fffafa"; c.fill(); c.lineWidth = 1.5; c.strokeStyle = rgba(HEM, 0.55); c.stroke();
          c.beginPath(); c.arc(o.x + 28, o.y + 14, 8, 0, TAU); c.fillStyle = "#fffafa"; c.fill(); c.lineWidth = 5; c.strokeStyle = "rgba(215,110,160,.9)"; c.stroke();
          for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(o.x + 14 + Math.cos(i * 0.7) * 9, o.y - 30 + Math.sin(i * 0.7) * 9, 2.4, 0, TAU); c.fillStyle = HEM; c.fill(); } });
      } else if (kd === "thy") {
        K.wrap(c, V, D.cells, (o) => { polyPath(c, o.poly, true); c.fillStyle = "rgba(234,160,196,.9)"; c.fill(); c.lineWidth = 6.5; c.strokeStyle = "rgba(206,150,196,.95)"; c.stroke(); });
        K.wrap(c, V, D.nuc, nucleus);
      } else {
        K.wrap(c, V, D.cells, (f) => { c.fillStyle = mix("#e995b8", "#dd7ba6", f.tone); c.fillRect(0, f.y - f.h / 2 + 0.8, S, f.h - 1.6);
          if (V.k > 0.55) { const st = V.k > 1.2 ? 2.4 : 4.8, a = Math.max(0, Math.floor(V.bx0 / st) * st), b = Math.min(S, V.bx1); c.strokeStyle = "rgba(150,50,105,.38)"; c.lineWidth = st * 0.38; c.beginPath(); for (let x = a; x < b; x += st) { c.moveTo(x, f.y - f.h / 2 + 1.5); c.lineTo(x, f.y + f.h / 2 - 1.5); } c.stroke(); } });
        K.wrap(c, V, D.nuc, nucleus);
      }
    } };
  const show = () => {
    if (tumor && hpf.length >= 10) { const m = hpf.slice(0, 10).reduce((a, b) => a + b, 0), g = GR[X.p.grade], ms = m <= 7 ? 1 : m <= 14 ? 2 : 3, cv = stat(K.data.nuc.map((n) => n.na)), ps = cv.sd / cv.m < 0.12 ? 1 : cv.sd / cv.m < 0.22 ? 2 : 3, sc = g[4] + ps + ms;
      X.result(X.p.grade === "ben" ? `10 талбайд ${m} митоз, цөм жигд (CV ${f0(100 * cv.sd / cv.m)}%), булчирхайн бүтэц хадгалагдсан → <b>хоргүй өөрчлөлт</b> (атипигүй).` : `10 HPF-д <b>${m} митоз</b> (оноо ${ms}); цөмийн полиморфизм CV ${f0(100 * cv.sd / cv.m)}% (оноо ${ps}); гуурсан бүтэц (оноо ${g[4]}). Ноттингемийн нийлбэр ${sc} → <b>${sc <= 5 ? "I зэрэг (сайн ялгаралтай)" : sc <= 7 ? "II зэрэг (дунд)" : "III зэрэг (муу ялгаралтай)"}</b>.`); X.step(5); }
    if (ihc && tot[0] + tot[1] >= 500) { const ki = pct(tot[0], tot[0] + tot[1]); X.result(`${tot[0] + tot[1]} цөмөөс DAB-эерэг (бор) ${tot[0]} → <b>Ki-67 индекс = ${f1(ki)}%</b> — ${ki < 14 ? "бага үржлийн идэвх" : ki < 30 ? "дунд үржлийн идэвх" : "өндөр үржлийн идэвх"}. Сөрөг цөмүүд гематоксилинээр цэнхэр.`); X.step(5); }
    if (!tumor && !ihc && meas.length >= 6 && dens.length >= 2) { const m = stat(meas), d = stat(dens); X.result(`${TIS[X.p.tis][0].split(" (")[0]}: ${TIS[X.p.tis][1]} <b>${f0(m.m)} ± ${f0(m.sd)} мкм</b> (n = ${m.n}); цөмийн нягт <b>${f0(d.m)} /мм²</b>. Гематоксилин цөмийг хөх ягаан, эозин цитоплазм ба эс хоорондын бодисыг ягаанаар будсан.`); X.step(5); }
  };
  const base = {
    inst: "light", obj0: 1, world, counter: true, objStep: 1, focusStep: 2, fieldStep: 4,
    kit: ["Гэрлийн микроскоп (4×–40×)", "Парафинд цутгасан эдийн 4–5 мкм зүсэлт", ihc ? "Анхдагч эсрэгбие (Ki-67), HRP-полимер, DAB хромоген" : "Гематоксилин, эозин (H&E)", "Ксилол, спиртийн цуваа", "Бүрхэх орчин, бүрхүүл шил"],
    safety: "Ксилол, формалин хортой — татах шүүгээнд ажиллана. DAB канцероген байж болзошгүй — бээлий заавал.",
    stains: ihc ? [["DAB", "#6b3d14"], ["Гематоксилин", "#3730a3"], ["Ki-67 эсрэгбие", "#64748b"]] : [["Гематоксилин", "#3730a3"], ["Эозин", "#db2777"], ["Ксилол", "#94a3b8"]],
    slide: { color: ihc ? "#c9b29a" : "#f0a8c8", w: 40, h: 55 }, bg: () => ihc ? "#f3f1ee" : "#fdf3f6",
    bench3d() { props(X, [["box", -2.9, 1.6, { name: "Парафин блок (кассет)", c: "#fef3c7", w: 0.6, h: 0.22, d: 0.45 }], ["box", -3.9, 2.2, { name: "Микротом зүсэлтийн туузууд", c: "#e2e8f0", w: 0.9, h: 0.08, d: 0.5 }]]); },
    reset() { tot = [0, 0]; hpf = []; meas = []; dens = []; K.cnt(0); if (!tumor) X.bars([]); },
    snap: () => ({ t: tot, h: hpf, m: meas, d: dens }), load(s) { if (!s) return; tot = s.t || [0, 0]; hpf = s.h || []; meas = s.m || []; dens = s.d || []; },
  };
  const ready = (o = 2) => { if ((X.p.obj ?? 0) < o) { X.note(`${["4×", "10×", "40×"][o]} ба түүнээс дээш объектив сонгоно уу`, true); return false; } if (K.sharp() < 55) { X.note("Дүрс бүдэг — фокуслана уу", true); return false; } return true; };
  if (tumor) return Object.assign(base, {
    title: "Хавдрын эд: цөмийн атипи, митоз, зэрэглэл", regenOn: ["grade"],
    goal: "H&E зүсэлтэд хавдрын эсийн цөмийн полиморфизм, митозын тоо (10 HPF), гуурсан бүтцийг үнэлж Ноттингемийн системээр ялгаралтын зэргийг тогтоох.",
    theory: "<p>Хорт хавдрын шинж: цөм томорч, хэлбэр хэмжээ жигд бус (<b>полиморфизм</b>), хроматин бүдүүн, цөмхөн том, N/C харьцаа их, <b>митоз</b> олон (хэвийн бус хэлбэр ч тааралдана).</p><p><b>Ноттингемийн зэрэглэл</b> = гуурсан бүтэц (1–3) + цөмийн полиморфизм (1–3) + митозын тоо (1–3; 0.45 мм голчтой 10 талбайд ≤7 → 1, 8–14 → 2, ≥15 → 3). Нийлбэр 3–5 → I, 6–7 → II, 8–9 → III зэрэг.</p>",
    steps: ["Биопсийн зүсэлтийг H&E-ээр будсан (бэлэн)", "10× объективоор эдийн бүтцийг тоймлон харна", "40× (HPF) дээр фокуслан цөмийн хэмжээ, хэлбэрийг үнэлнэ", "«Митоз тоолох» товчоор талбайн митозыг тоолно", "«Талбай солих» — нийт 10 талбай (HPF) тоолно", "Оноог нэгтгэж зэрэглэлийг тогтооно"],
    params: [{ k: "grade", n: "Биопсийн дээж", opts: [["ben", "Дээж №1"], ["low", "Дээж №2"], ["high", "Дээж №3"]], v: "high" }],
    actions: [{ k: "count", n: "Митоз тоолох", icon: "plus", pri: true }],
    chart: { x: "Талбай (HPF) №", y: "Нийт митоз (хуримтлагдсан)", type: "both", lines: [{ y: 7.5, n: "оноо 1|2", c: "#f59e0b" }, { y: 14.5, n: "оноо 2|3", c: "#e11d48" }] }, cols: ["HPF", "Митоз", "Нийт", "Цөмийн ⌀, мкм"],
    onParam(k) { if (k === "grade") { hpf = []; X.plotClear(); X.result(null); K.cnt(0); } },
    onAction(k) { if (k !== "count" || !ready() || !K.markField()) return; let m = 0, ns = []; K.each(K.data.cells, (o) => { if (o.mit) m++; else ns.push(o.na * 2); });
      hpf.push(m); const s = hpf.reduce((a, b) => a + b, 0); X.row([hpf.length, m, s, +stat(ns).m.toFixed(1)]); X.plot(0, hpf.length, s); K.cnt(s); X.step(3); show(); },
    rec() { if (!hpf.length) { X.note("Эхлээд «Митоз тоолох»", true); return; } X.row([`Нийт (${hpf.length} HPF)`, "", hpf.reduce((a, b) => a + b, 0), +(stat(K.data.nuc.map((n) => n.na)).m * 2).toFixed(1)]); show(); },
    read: () => [["Тоолсон HPF", `${hpf.length}/10`], ["Митоз", hpf.reduce((a, b) => a + b, 0)], ["Хурц байдал", K.sharp(), "%"]],
  });
  if (ihc) return Object.assign(base, {
    title: "Иммуногистохими: Ki-67 индекс (DAB)", regenOn: ["ki"],
    goal: "DAB-ээр будагдсан (бор) эерэг цөм ба гематоксилинээр будагдсан (цэнхэр) сөрөг цөмийг тоолж Ki-67 үржлийн индексийг тооцох.",
    theory: "<p>Иммуногистохими: анхдагч эсрэгбие эсрэгтөрөгчтэй (Ki-67 — үржиж буй эсийн цөмийн уураг) холбогдоно → HRP-тэй хоёрдогч эсрэгбие → DAB + H₂O₂ → <b>бор тунадас</b>. Эсрэг будаг — гематоксилин (цэнхэр).</p><p><b>Ki-67 индекс</b> = эерэг цөм / нийт цөм × 100% (≥500 эс тоолно). &lt;14% — бага, 14–30% — дунд, &gt;30% — өндөр үржлийн идэвх.</p>",
    steps: ["Зүсэлтийг эсрэгтөрөгч сэргээж, эсрэгбие, DAB-ээр боловсруулсан (бэлэн)", "10×-ээр хамгийн их будагдсан хэсгийг (hot spot) олно", "40× дээр фокуслана", "«Тоолох» товчоор бор ба цэнхэр цөмийг тоолно", "Талбай солиж нийт 500-аас дээш цөм тоолно", "Ki-67 индексийг тооцоолж үнэлнэ"],
    params: [{ k: "ki", n: "Дээж", opts: Object.entries(KI).map(([k, v]) => [k, v[0]]), v: "mid" }],
    actions: [{ k: "count", n: "Тоолох", icon: "plus", pri: true }],
    chart: { x: "Ангилал", y: "Эзлэх хувь, %" }, cols: ["Талбай", "Эерэг (бор)", "Сөрөг (цэнхэр)", "Ki-67, %"],
    onParam(k) { if (k === "ki") { tot = [0, 0]; X.bars([]); X.result(null); K.cnt(0); } },
    onAction(k) { if (k !== "count" || !ready() || !K.markField()) return; let p = 0, n = 0; K.each(K.data.cells, (o) => (o.pos ? p++ : n++)); p = K.mis(p); n = K.mis(n); tot[0] += p; tot[1] += n;
      X.row([K.field + 1, p, n, +pct(p, p + n).toFixed(1)]); const s = tot[0] + tot[1]; X.bars([["Ki-67⁺", +pct(tot[0], s).toFixed(1), "#7b4a1e"], ["Ki-67⁻", +pct(tot[1], s).toFixed(1), "#5b7bc0"]]); K.cnt(s); X.step(3); show(); },
    rec() { const s = tot[0] + tot[1]; if (!s) { X.note("Эхлээд «Тоолох»", true); return; } X.row(["Нийт", tot[0], tot[1], +pct(tot[0], s).toFixed(1)]); show(); },
    read: () => [["Тоолсон цөм", tot[0] + tot[1]], ["Ki-67", tot[0] + tot[1] ? f1(pct(tot[0], tot[0] + tot[1])) : "—", "%"], ["Хурц байдал", K.sharp(), "%"]],
  });
  return Object.assign(base, {
    title: "Эдийн зүсэлт: гематоксилин-эозин (H&E)", regenOn: ["tis"],
    goal: "H&E-ээр будсан хэвийн эдийн бүтцийг (элэг, бамбай булчирхай, булчин) ажиглаж, бүтцийн нэгжийн хэмжээ ба цөмийн нягтыг тодорхойлох.",
    theory: "<p><b>Гематоксилин</b> (суурилаг) хүчиллэг бүтэц — цөмийн ДНХ-г хөх ягаан; <b>эозин</b> (хүчиллэг) цитоплазм, коллаген, булчинг ягаан будна.</p><p>Бэлтгэл: фиксаци (10% формалин) → усгүйжүүлэлт → парафинд цутгах → 4–5 мкм зүсэлт → будалт.</p><p>Элэг: гепатоцитын хавтангууд төв венээс цацраг хэлбэртэй; бамбай: нэг давхар шоо эпителиэр хүрээлэгдсэн коллоидтой фолликул; араг ясны булчин: хөндлөн судалтай, захын олон цөмтэй ширхэг.</p>",
    steps: ["Эдийг фиксацлаж, парафинд цутган зүсэж, H&E-ээр будсан (бэлэн)", "4×/10× объективоор эдийн ерөнхий бүтцийг харна", "40× дээр фокуслан эс, цөмийг ажиглана", "«Хэмжих» товчоор бүтцийн нэгжийг хэмжинэ", "«Тоолох» товчоор цөмийн нягтыг тодорхойлно (≥2 талбай)", "Эдийг тодорхойлж дүгнэнэ"],
    params: [{ k: "tis", n: "Эд", opts: Object.entries(TIS).map(([k, v]) => [k, v[0]]), v: "liver" }],
    actions: [{ k: "meas", n: "Хэмжих", icon: "plus", pri: true }, { k: "count", n: "Тоолох" , icon: "plus" }],
    chart: { x: "Хэмжилт №", y: "Хэмжээ, мкм", type: "scatter" }, cols: ["Талбай", "Хэмжигдэхүүн", "Утга", "Нэгж"],
    onParam(k) { if (k === "tis") { meas = []; dens = []; X.plotClear(); X.result(null); } },
    onAction(k) { if (!ready(1)) return;
      if (k === "meas") { const g = K.geom(), L0 = []; K.each(K.data.st, (o, x, y) => L0.push([Math.hypot(x - g.cx, y - g.cy), o]), 0.85); L0.sort((a, b) => a[0] - b[0]); if (!L0.length) { X.note("Талбайд хэмжих бүтэц алга", true); return; }
        for (const [, o] of L0.slice(0, 3)) { const v = o.size * (1 + X.noise(0.04)); meas.push(v); X.row([K.field + 1, TIS[X.p.tis][1], +v.toFixed(1), "мкм"]); X.plot(0, meas.length, +v.toFixed(1)); } X.step(3); }
      else if (k === "count") { if (!K.markField()) return; let n = 0; K.each(K.data.nuc, () => n++); n = K.mis(n); const d = n / (K.geom().area / 1e6); dens.push(d); X.row([K.field + 1, `цөм (${n})`, +d.toFixed(0), "/мм²"]); K.cnt(n); X.step(4); }
      show(); },
    rec() { if (!meas.length) { X.note("Эхлээд «Хэмжих»", true); return; } X.row(["Дундаж", TIS[X.p.tis][1], +stat(meas).m.toFixed(1), "мкм"]); show(); },
    read: () => [["Хэмжилт", meas.length], ["Дундаж хэмжээ", meas.length ? f0(stat(meas).m) : "—", meas.length ? "мкм" : ""], ["Хурц байдал", K.sharp(), "%"]],
  });
};

/* ======================= blood — цусны түрхэц, лейкоформул ======================= */
MODES.blood = (K, X) => {
  const WT = ["Нейтрофил", "Лимфоцит", "Моноцит", "Эозинофил", "Базофил"], WC = ["#a78bfa", "#3b82f6", "#64748b", "#f97316", "#4c1d95"], REF = [[47, 72], [19, 37], [3, 11], [0.5, 5], [0, 1]];
  const SM = { norm: ["Өвчтөн A", [60, 30, 6, 3, 1], 0], bact: ["Өвчтөн B", [83, 10, 5.5, 1, 0.5], 0], alg: ["Өвчтөн C", [54, 25, 6, 14, 1], 0], vir: ["Өвчтөн D", [29, 61, 8, 1.5, 0.5], 0], ida: ["Өвчтөн E", [60, 30, 6, 3, 1], 1] };
  const tot = [0, 0, 0, 0, 0];
  const world = { tw: 450, th: 450,
    gen(r) { const s = SM[X.p.sample], mic = s[2];
      const w = scatter(r, 30, 450, 450, () => 9, 12, 10).map((o) => { const t = pickW(r, s[1]); return { ...o, t, r: [6.5, 4.4, 8.5, 6.8, 6][t] * U(r, 0.92, 1.08), a: U(r, 0, TAU), seed: (r() * 1e9) | 0 }; });
      const rb = scatter(r, mic ? 1500 : 1900, 450, 450, (q) => mic ? U(q, 2.7, 3.5) : U(q, 3.55, 3.95), 0.25, 4).filter((o) => !w.some((c) => Math.hypot(c.x - o.x, c.y - o.y) < c.r + o.r * 0.6)).map((o) => ({ ...o, e: mic ? U(r, 0.6, 1) : U(r, 0.9, 1), a: U(r, 0, 3) }));
      const pl = []; for (let i = 0; i < 110; i++) pl.push({ x: U(r, 0, 450), y: U(r, 0, 450), r: U(r, 0.9, 1.6) });
      return { w, rb, pl, mic, rbd: stat(rb.map((o) => o.r * 2)).m }; },
    draw(c, V, D) {
      K.wrap(c, V, D.rb, (o) => { if (V.k < 0.3) { c.fillStyle = "rgba(226,120,125,.8)"; c.fillRect(o.x - o.r, o.y - o.r, o.r * 2, o.r * 2); return; }
        const g = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r); g.addColorStop(0, D.mic ? "rgba(252,236,234,.95)" : "rgba(244,196,192,.95)"); g.addColorStop(D.mic ? 0.62 : 0.38, D.mic ? "rgba(240,180,178,.95)" : "rgba(228,128,130,.95)"); g.addColorStop(1, "rgba(214,100,108,.95)");
        c.beginPath(); c.ellipse(o.x, o.y, o.r, o.r * o.e, o.a, 0, TAU); c.fillStyle = g; c.fill(); });
      K.wrap(c, V, D.pl, (o) => { c.beginPath(); c.arc(o.x, o.y, o.r, 0, TAU); c.fillStyle = "rgba(120,70,160,.8)"; c.fill(); });
      K.wrap(c, V, D.w, (o) => { const rr = rng(o.seed), N = "#4a2a8a", lobe = (x, y, r0) => { c.beginPath(); c.arc(o.x + x, o.y + y, r0, 0, TAU); c.fill(); };
        const cyt = ["rgba(236,214,228,.96)", "rgba(168,198,236,.96)", "rgba(196,202,224,.96)", "rgba(246,206,186,.96)", "rgba(206,190,226,.96)"][o.t];
        c.beginPath(); c.arc(o.x, o.y, o.r, 0, TAU); c.fillStyle = cyt; c.fill(); c.lineWidth = 0.3; c.strokeStyle = "rgba(90,70,120,.5)"; c.stroke();
        if (o.t === 0) { c.fillStyle = "rgba(200,140,180,.5)"; for (let i = 0; i < 26; i++) { const a = U(rr, 0, TAU), d = Math.sqrt(rr()) * o.r * 0.9; lobe(Math.cos(a) * d, Math.sin(a) * d, 0.3); }
          const n = 3 + (rr() * 3 | 0); c.fillStyle = N; c.strokeStyle = N; c.lineWidth = 0.7; let px = 0, py = 0; for (let i = 0; i < n; i++) { const a = o.a + i * (TAU / (n + 1.2)), x = Math.cos(a) * o.r * 0.42, y = Math.sin(a) * o.r * 0.42; if (i) { c.beginPath(); c.moveTo(o.x + px, o.y + py); c.lineTo(o.x + x, o.y + y); c.stroke(); } lobe(x, y, o.r * 0.3); px = x; py = y; } }
        else if (o.t === 1) { c.fillStyle = "#3a2077"; lobe(Math.cos(o.a) * o.r * 0.1, Math.sin(o.a) * o.r * 0.1, o.r * 0.82); }
        else if (o.t === 2) { c.fillStyle = "rgba(96,70,160,.9)"; c.beginPath(); c.arc(o.x, o.y, o.r * 0.62, o.a, o.a + Math.PI * 1.25); c.arc(o.x + Math.cos(o.a + 0.6) * o.r * 0.1, o.y + Math.sin(o.a + 0.6) * o.r * 0.1, o.r * 0.25, o.a + Math.PI * 1.25, o.a, true); c.fill(); c.fillStyle = "rgba(255,255,255,.6)"; for (let i = 0; i < 3; i++) lobe(U(rr, -0.6, 0.6) * o.r, U(rr, -0.6, 0.6) * o.r, 0.7); }
        else if (o.t === 3) { c.fillStyle = "rgba(236,96,40,.9)"; for (let i = 0; i < 60; i++) { const a = U(rr, 0, TAU), d = Math.sqrt(rr()) * o.r * 0.92; lobe(Math.cos(a) * d, Math.sin(a) * d, 0.48); } c.fillStyle = N; lobe(Math.cos(o.a) * o.r * 0.36, Math.sin(o.a) * o.r * 0.36, o.r * 0.34); lobe(-Math.cos(o.a) * o.r * 0.36, -Math.sin(o.a) * o.r * 0.36, o.r * 0.34); }
        else { c.fillStyle = "rgba(90,60,150,.8)"; lobe(0, 0, o.r * 0.55); c.fillStyle = "#2c1160"; for (let i = 0; i < 45; i++) { const a = U(rr, 0, TAU), d = Math.sqrt(rr()) * o.r * 0.9; lobe(Math.cos(a) * d, Math.sin(a) * d, 0.6); } }
      });
    } };
  const sum = () => tot.reduce((a, b) => a + b, 0);
  const show = () => { const n = sum(); X.bars(WT.map((w, i) => [w.slice(0, 6), +pct(tot[i], n).toFixed(1), WC[i]]));
    if (n >= 100) { const p = tot.map((v) => pct(v, n)), fl = []; if (p[0] > 72) fl.push("нейтрофилёз — бактерийн халдвар, үрэвсэл"); if (p[1] > 40) fl.push("лимфоцитоз — вирусын халдвар"); if (p[3] > 6) fl.push("эозинофили — харшил, шимэгчийн халдвар"); if (K.data.mic) fl.push(`эритроцит жижиг (⌀ ${f1(K.data.rbd)} мкм), төвийн цайвар хэсэг том — микроцит гипохром цус багадалт (төмөр дутал)`);
      X.result(`${n} лейкоцит: ${WT.map((w, i) => `${w.toLowerCase()} <b>${f0(p[i])}%</b>`).join(", ")}. Дүгнэлт: ${fl.length ? fl.join("; ") : "лейкоформул хэвийн хязгаарт"}.`); X.step(5); } };
  return {
    title: "Цусны түрхэц: лейкоцитын томьёо", inst: "light", obj0: 2, world, regenOn: ["sample"], zoom: true, counter: true,
    goal: "Романовский-Гимзагаар будсан цусны түрхэцээс эритроцит, тромбоцит, лейкоцитын 5 төрлийг таньж, 100 лейкоцит тоолон лейкоформул гаргаж үнэлэх.",
    kit: ["Гэрлийн микроскоп, 100× иммерсийн объектив", "Цусны түрхэц (EDTA-тай венийн цус)", "Романовский-Гимзагийн будаг, метанол", "Иммерсийн тос", "Лейкоцит тоологч (5 товчтой)"],
    theory: "<p>Эритроцит: 7–8 мкм, цөмгүй, хоёр талдаа хонхор (төв нь цайвар). Тромбоцит: 2–3 мкм ягаан ширхэг.</p><p>Лейкоцит: <b>нейтрофил</b> (47–72%) — 3–5 сегменттэй цөм; <b>лимфоцит</b> (19–37%) — том бөөрөнхий цөм, нимгэн цэнхэр цитоплазм; <b>моноцит</b> (3–11%) — хамгийн том, бөөр хэлбэрийн цөм; <b>эозинофил</b> (0.5–5%) — улбар шар мөхлөг, хоёр сегмент; <b>базофил</b> (0–1%) — бараан нил мөхлөг.</p><p>Лейкоформул — 100 (200) лейкоцит тоолж төрөл бүрийн эзлэх хувийг гаргана.</p>",
    safety: "Цус — халдвартай байж болзошгүй биологийн материал: бээлий, халад; хэрэглэсэн шил, зүүг тусгай саванд хаяна. Метанол хортой.",
    steps: ["Түрхэц хийж, метанолоор бэхжүүлэн Гимзагаар будсан (бэлэн)", "10×/40×-ээр эсүүд нэг давхар жигд тархсан хэсгийг олно", "Тос дусааж 100× объективоор фокуслана", "«Тоолох» товчоор талбайн лейкоцитыг төрлөөр нь ангилна", "Талбай солиж нийт 100 лейкоцит тоолно", "Лейкоформулыг хэвийн хэмжээтэй харьцуулж дүгнэнэ"],
    objStep: 1, focusStep: 2, fieldStep: 4,
    params: [{ k: "sample", n: "Цусны дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "norm" }],
    actions: [{ k: "count", n: "Тоолох", icon: "plus", pri: true }],
    chart: { x: "Лейкоцитын төрөл", y: "Эзлэх хувь, %" }, cols: ["Талбай", "Нейтр.", "Лимф.", "Моноц.", "Эозин.", "Базоф."],
    stains: [["Гимза", "#6d28d9"], ["Метанол", "#94a3b8"], ["Иммерсийн тос", "#ca8a04"]], slide: { color: "#f0a0a8", w: 60, h: 85 },
    bench3d() { props(X, [["tube", -2.9, 1.5, { c: "#b91c1c", name: "EDTA-тай цусны сорьц" }], ["tube", -2.5, 1.5, { c: "#b91c1c", name: "Цусны сорьц" }], ["box", -3.9, 2.2, { name: "Ланцет, спирттэй хөвөн", c: "#f1f5f9", w: 0.8, h: 0.2, d: 0.5 }]]); },
    bg: () => "#f6efec",
    reset() { tot.fill(0); X.bars([]); K.cnt(0); },
    onParam(k) { if (k === "sample") { tot.fill(0); X.bars([]); X.result(null); K.cnt(0); } },
    onAction(k) {
      if (k !== "count") return; if ((X.p.obj ?? 0) < 2 || K.sharp() < 55) { X.note("40× эсвэл 100× объектив сонгож, фокуслана уу", true); return; }
      if (!K.markField()) return;
      const n = [0, 0, 0, 0, 0]; K.each(K.data.w, (o) => n[Math.random() < 0.03 ? (Math.random() * 3 | 0) : o.t]++); n.forEach((v, i) => (tot[i] += v));
      X.row([K.field + 1, ...n]); K.cnt(sum()); X.step(3); show();
    },
    rec() { const n = sum(); if (!n) { X.note("Эхлээд «Тоолох»", true); return; } X.row([`Нийт ${n} (%)`, ...tot.map((v) => +pct(v, n).toFixed(1))]); show(); },
    read: () => [["Тоолсон лейкоцит", `${sum()}/100`], ["Эритроцит ⌀", K.data ? f1(K.data.rbd) : "—", "мкм"], ["Хурц байдал", K.sharp(), "%"]],
    monInfo: () => [`Лейкоцит: ${sum()}/100`, `Хэвийн: Н ${REF[0].join("–")}%`, `Л ${REF[1].join("–")}%`],
    snap: () => ({ t: tot.slice() }), load(s) { if (s?.t) s.t.forEach((v, i) => (tot[i] = v)); },
  };
};

/* ======================= pap — Папаниколаугийн түрхэц, Бетесда ангилал ======================= */
MODES.pap = (K, X) => {
  // төрөл: 0 гадаргын, 1 завсрын, 2 парабазаль, 3 койлоцит (LSIL), 4 HSIL, 5 нейтрофил, 6 томорсон цөмтэй (ASC-US)
  const CS = { a: ["Өвчтөн 1", [46, 44, 4, 0, 0, 6, 0]], b: ["Өвчтөн 2", [42, 42, 4, 0, 0, 8, 4]], c: ["Өвчтөн 3", [36, 36, 4, 14, 0, 8, 2]], d: ["Өвчтөн 4", [28, 30, 8, 5, 17, 12, 0]] };
  const TN = ["Гадаргын", "Завсрын", "Парабазаль", "Койлоцит", "HSIL эс", "Нейтрофил", "Атипи (ASC)"];
  const tot = [0, 0, 0, 0, 0, 0, 0]; let ncMax = 0;
  const world = { tw: 720, th: 720,
    gen(r) { const w = CS[X.p.cs][1];
      const cells = scatter(r, 95, 720, 720, () => 20, -6, 30).map((o) => { const t = pickW(r, w), R0 = [27, 23, 11, 23, 8.5, 5, 23][t] * U(r, 0.88, 1.12), nr = [2.4, 3.9, 4.4, 7.6, 6.2, 0, 6.2][t] * U(r, 0.9, 1.12);
        return { ...o, t, r: R0, nr, a: U(r, 0, TAU), rad: Array.from({ length: 8 }, () => U(r, 0.78, 1.12)), nx: U(r, -0.12, 0.12) * R0, ny: U(r, -0.12, 0.12) * R0, ne: U(r, 0.7, 1) }; });
      return { cells }; },
    draw(c, V, D) {
      const CY = ["rgba(240,150,150,.6)", "rgba(110,190,180,.55)", "rgba(60,150,150,.75)", "rgba(120,185,185,.55)", "rgba(70,140,150,.8)", "rgba(215,205,225,.8)", "rgba(110,190,180,.55)"];
      K.wrap(c, V, D.cells.slice().sort((a, b) => b.r - a.r), (o) => {
        c.beginPath(); o.rad.forEach((q, i) => { const a = o.a + i / 8 * TAU, x = o.x + Math.cos(a) * o.r * q, y = o.y + Math.sin(a) * o.r * q; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fillStyle = CY[o.t]; c.fill(); c.lineWidth = Math.max(0.5, V.px * 0.5); c.strokeStyle = "rgba(60,100,110,.35)"; c.stroke();
        if (o.t === 5) { c.fillStyle = "#3b2a7a"; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(o.x + Math.cos(o.a + i * 2.1) * 1.8, o.y + Math.sin(o.a + i * 2.1) * 1.8, 1.5, 0, TAU); c.fill(); } return; }
        if (o.t === 3) { c.beginPath(); c.ellipse(o.x + o.nx, o.y + o.ny, o.nr * 1.9, o.nr * 1.6, o.a, 0, TAU); c.fillStyle = "rgba(250,252,250,.9)"; c.fill(); }
        c.beginPath(); c.ellipse(o.x + o.nx, o.y + o.ny, o.nr, o.nr * o.ne, o.a, 0, TAU); c.fillStyle = o.t >= 3 && o.t !== 5 ? (o.t === 6 ? "rgba(50,40,110,.78)" : "rgba(30,20,80,.95)") : o.t === 0 ? "rgba(25,20,60,.95)" : "rgba(60,50,130,.8)"; c.fill();
        if (o.t === 3 && V.k > 0.5) { c.beginPath(); c.ellipse(o.x + o.nx + o.nr * 1.3, o.y + o.ny, o.nr * 0.6, o.nr * 0.5, 0, 0, TAU); c.fill(); }
      });
    } };
  const sum = () => tot.reduce((a, b) => a + b, 0) - tot[5];
  const show = () => { const n = sum(); X.bars([["Хэвийн", +pct(tot[0] + tot[1] + tot[2], n).toFixed(1), "#0d9488"], ["ASC", +pct(tot[6], n).toFixed(1), "#f59e0b"], ["Койлоц.", +pct(tot[3], n).toFixed(1), "#f97316"], ["HSIL", +pct(tot[4], n).toFixed(1), "#e11d48"]]);
    if (n >= 150) { const h = pct(tot[4], n), l = pct(tot[3], n), a = pct(tot[6], n);
      const cls = h > 2 ? ["HSIL — өндөр зэргийн хавтгай эсийн эпителийн гэмтэл", "кольпоскопи, биопси шаардлагатай"] : l > 3 ? ["LSIL — бага зэргийн гэмтэл (койлоцитоз — ХПВ-ийн шинж)", "ХПВ шинжилгээ, 12 сарын дараа давтан"] : a > 1 ? ["ASC-US — тодорхойгүй ач холбогдолтой атипи", "ХПВ шинжилгээ"] : ["NILM — эпителийн гэмтэл, хорт хавдаргүй", "ээлжит үзлэг 3 жилд"];
      X.result(`${n} хавтгай эс: хэвийн ${f0(pct(tot[0] + tot[1] + tot[2], n))}%, койлоцит ${f1(l)}%, HSIL хэлбэрийн ${f1(h)}%; хамгийн их N/C ≈ ${ncMax.toFixed(2)}. Бетесда ангилал: <b>${cls[0]}</b> → ${cls[1]}.`); X.step(5); } };
  return {
    title: "Пап түрхэц: умайн хүзүүний цитологи", inst: "light", obj0: 1, world, regenOn: ["cs"], counter: true,
    goal: "Папаниколаугаар будсан умайн хүзүүний түрхэцэд хэвийн ба өөрчлөлттэй хавтгай эсийг ялгаж, Бетесда системээр ангилах.",
    kit: ["Гэрлийн микроскоп (10×, 40×)", "Умайн хүзүүний түрхэц (шингэн суурьт цитологи)", "Папаниколаугийн будаг: гематоксилин, OG-6, EA-50", "95% этанол (бэхжүүлэгч)", "Гар тоолуур"],
    theory: "<p>Хэвийн эс: <b>гадаргын</b> (том, ягаан/улбар цитоплазм, жижиг нягт цөм), <b>завсрын</b> (хөх ногоон цитоплазм, 8 мкм цөм), <b>парабазаль</b> (жижиг, бөөрөнхий).</p><p>Өөрчлөлт: <b>койлоцит</b> — цөм томорч бараантсан, цөмийг тойрсон тод хоосон зай (ХПВ) → LSIL; <b>HSIL</b> — жижиг эс, маш том бараан цөм, N/C &gt; 0.5.</p><p><b>Бетесда</b>: NILM → ASC-US → LSIL → HSIL → хавтгай эсийн хавдар. N/C = цөмийн талбай / эсийн талбай.</p>",
    safety: "Эмнэлзүйн дээж — бээлийтэй ажиллана. Бэхжүүлэгч спирт шатамхай.",
    steps: ["Түрхэцийг спиртээр бэхжүүлж Папаниколаугаар будсан (бэлэн)", "10× объективоор түрхэцийг тоймлон харж сэжигтэй эс хайна", "40× дээр фокуслан цөмийн хэмжээ, хроматин, N/C харьцааг үнэлнэ", "«Тоолох» товчоор эсүүдийг ангилж тоолно", "Талбай солиж 150-аас дээш эс үнэлнэ", "Бетесда ангиллаар дүгнэнэ"],
    objStep: 1, focusStep: 2, fieldStep: 4,
    params: [{ k: "cs", n: "Түрхэц", opts: Object.entries(CS).map(([k, v]) => [k, v[0]]), v: "c" }],
    actions: [{ k: "count", n: "Тоолох", icon: "plus", pri: true }],
    chart: { x: "Эсийн ангилал", y: "Эзлэх хувь, %" }, cols: ["Талбай", "Хэвийн", "ASC", "Койлоцит", "HSIL", "N/C их"],
    stains: [["Гематоксилин", "#3730a3"], ["OG-6", "#ea580c"], ["EA-50", "#0d9488"]], slide: { color: "#a7e3dc", w: 50, h: 50 },
    bench3d() { props(X, [["tube", -2.9, 1.5, { c: "#bae6fd", name: "Шингэн суурьт цитологийн дээж" }], ["box", -3.9, 2.1, { name: "Цитологийн сойз", c: "#f1f5f9", w: 0.9, h: 0.15, d: 0.3 }]]); },
    bg: () => "#f4f6f3",
    reset() { tot.fill(0); ncMax = 0; X.bars([]); K.cnt(0); },
    onParam(k) { if (k === "cs") { tot.fill(0); ncMax = 0; X.bars([]); X.result(null); K.cnt(0); } },
    onAction(k) {
      if (k !== "count") return; if ((X.p.obj ?? 0) < 1 || K.sharp() < 55) { X.note("10×/40× объектив сонгож, фокуслана уу", true); return; } if (!K.markField()) return;
      const n = [0, 0, 0, 0, 0, 0, 0]; let nc = 0; K.each(K.data.cells, (o) => { n[o.t]++; if (o.t !== 5) nc = Math.max(nc, (o.nr * o.nr * o.ne) / (o.r * o.r * 0.85)); }); n.forEach((v, i) => (tot[i] += v)); ncMax = Math.max(ncMax, nc * (1 + X.noise(0.04)));
      X.row([K.field + 1, n[0] + n[1] + n[2], n[6], n[3], n[4], +nc.toFixed(2)]); K.cnt(sum()); X.step(3); show();
    },
    rec() { const n = sum(); if (!n) { X.note("Эхлээд «Тоолох»", true); return; } X.row(["Нийт", tot[0] + tot[1] + tot[2], tot[6], tot[3], tot[4], +ncMax.toFixed(2)]); show(); },
    read: () => [["Үнэлсэн эс", sum()], ["Өөрчлөлттэй", tot[3] + tot[4] + tot[6]], ["Хамгийн их N/C", ncMax ? ncMax.toFixed(2) : "—"]],
    monInfo: () => TN.slice(0, 5).map((t, i) => `${t}: ${tot[i]}`),
    snap: () => ({ t: tot.slice(), nc: ncMax }), load(s) { if (s?.t) { s.t.forEach((v, i) => (tot[i] = v)); ncMax = s.nc || 0; } },
  };
};

/* ======================= egg — паразитын өндөг (өтгөний түрхэц) ======================= */
MODES.egg = (K, X) => {
  const EG = [["Аскарид (Ascaris lumbricoides)", 62, 46], ["Острица (Enterobius vermicularis)", 55, 26], ["Цагаан хорхой (Taenia spp.)", 36, 36], ["Ташуур хорхой (Trichuris trichiura)", 52, 24]];
  const CS = { a: ["Өвчтөн А", [10, 0, 0, 0]], b: ["Өвчтөн Б (наалттай туузны сорил)", [0, 9, 0, 0]], c: ["Өвчтөн В", [0, 0, 8, 0]], d: ["Өвчтөн Г", [6, 0, 0, 7]], n: ["Өвчтөн Д", [0, 0, 0, 0]] };
  const tot = [0, 0, 0, 0]; let area = 0;
  const world = { tw: 3000, th: 3000,
    gen(r) { const w = CS[X.p.cs][1], eggs = [], deb = [];
      w.forEach((n, t) => { for (let i = 0; i < n; i++) eggs.push({ t, x: U(r, 0, 3000), y: U(r, 0, 3000), r: 40, a: U(r, 0, TAU), L: EG[t][1] * U(r, 0.92, 1.08), W: EG[t][2] * U(r, 0.92, 1.08) }); });
      for (let i = 0; i < 150; i++) deb.push({ x: U(r, 0, 3000), y: U(r, 0, 3000), r: U(r, 12, 70), k: (r() * 4) | 0, a: U(r, 0, TAU), rad: Array.from({ length: 7 }, () => U(r, 0.5, 1.2)) });
      return { eggs, deb }; },
    draw(c, V, D) {
      const io = X.p.iod, lw = Math.max(0.8, V.px * 0.6);
      K.wrap(c, V, D.deb, (o) => { c.save(); c.translate(o.x, o.y); c.rotate(o.a);
        if (o.k === 0) { c.beginPath(); c.arc(0, 0, o.r * 0.5, 0, TAU); c.lineWidth = o.r * 0.1; c.strokeStyle = "rgba(30,30,30,.75)"; c.stroke(); }
        else if (o.k === 1) { c.strokeStyle = "rgba(150,120,60,.5)"; c.lineWidth = o.r * 0.12; c.beginPath(); c.moveTo(-o.r, 0); c.quadraticCurveTo(0, o.r * 0.5, o.r, -o.r * 0.2); c.stroke(); }
        else { c.beginPath(); o.rad.forEach((q, i) => { const a = i / 7 * TAU; i ? c.lineTo(Math.cos(a) * o.r * q, Math.sin(a) * o.r * q) : c.moveTo(Math.cos(a) * o.r * q, Math.sin(a) * o.r * q); }); c.closePath(); c.fillStyle = o.k === 2 ? (io ? "rgba(60,50,120,.4)" : "rgba(200,190,150,.35)") : "rgba(170,140,80,.3)"; c.fill(); }
        c.restore(); });
      K.wrap(c, V, D.eggs, (o) => { c.save(); c.translate(o.x, o.y); c.rotate(o.a); const a = o.L / 2, b = o.W / 2;
        if (o.t === 0) { c.beginPath(); for (let i = 0; i <= 28; i++) { const t = i / 28 * TAU, q = 1 + 0.07 * Math.sin(t * 14); i ? c.lineTo(Math.cos(t) * a * q, Math.sin(t) * b * q) : c.moveTo(a * q, 0); } c.closePath(); c.fillStyle = "#8a5a22"; c.fill(); c.beginPath(); c.ellipse(0, 0, a * 0.8, b * 0.78, 0, 0, TAU); c.fillStyle = "#d9b676"; c.fill(); c.lineWidth = lw; c.strokeStyle = "#5c3a12"; c.stroke(); c.beginPath(); c.arc(0, 0, b * 0.52, 0, TAU); c.fillStyle = "rgba(120,85,40,.75)"; c.fill(); }
        else if (o.t === 1) { c.beginPath(); c.moveTo(-a, 0); c.bezierCurveTo(-a, -b * 1.5, a, -b * 1.5, a, 0); c.bezierCurveTo(a * 0.9, b * 0.55, -a * 0.9, b * 0.55, -a, 0); c.fillStyle = io ? "rgba(240,225,170,.75)" : "rgba(245,245,238,.8)"; c.fill(); c.lineWidth = Math.max(1.6, lw); c.strokeStyle = "rgba(70,70,60,.85)"; c.stroke(); c.beginPath(); c.moveTo(-a * 0.6, -b * 0.2); c.bezierCurveTo(-a * 0.2, -b * 0.9, a * 0.3, b * 0.2, a * 0.6, -b * 0.5); c.lineWidth = b * 0.35; c.strokeStyle = "rgba(150,150,130,.6)"; c.stroke(); }
        else if (o.t === 2) { c.beginPath(); c.arc(0, 0, a, 0, TAU); c.fillStyle = "#7a4a1c"; c.fill(); c.strokeStyle = "rgba(40,20,5,.6)"; c.lineWidth = Math.max(0.5, lw * 0.6); for (let i = 0; i < 28; i++) { const t = i / 28 * TAU; c.beginPath(); c.moveTo(Math.cos(t) * a * 0.72, Math.sin(t) * a * 0.72); c.lineTo(Math.cos(t) * a, Math.sin(t) * a); c.stroke(); } c.beginPath(); c.arc(0, 0, a * 0.7, 0, TAU); c.fillStyle = "#e0c088"; c.fill(); c.strokeStyle = "#4a2a0c"; c.lineWidth = 1; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-5 + i * 4, -3); c.lineTo(-3 + i * 4, 5); c.stroke(); } }
        else { c.beginPath(); c.ellipse(0, 0, a * 0.86, b, 0, 0, TAU); c.fillStyle = "#b07a2e"; c.fill(); c.lineWidth = Math.max(2.2, lw); c.strokeStyle = "#6b4212"; c.stroke(); c.fillStyle = "rgba(235,235,220,.95)"; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * a * 0.9, 0, a * 0.12, b * 0.4, 0, 0, TAU); c.fill(); } c.beginPath(); c.ellipse(0, 0, a * 0.6, b * 0.62, 0, 0, TAU); c.fillStyle = "rgba(110,75,25,.7)"; c.fill(); }
        c.restore(); });
    } };
  const show = () => { if (K.counted.size >= 4) { const n = tot.reduce((a, b) => a + b, 0), found = tot.map((v, i) => v ? `${EG[i][0]} — ${v} өндөг (${EG[i][1]}×${EG[i][2]} мкм)` : "").filter(Boolean);
    const epg = tot.map((v) => v / area * 400 * 24);
    X.result(n ? `${K.counted.size} талбай (${area.toFixed(1)} мм²): ${found.join("; ")}. ${X.p.cs === "b" ? "Острицын өндөг хошногоны орчмын наалтаас илэрдэг (ЭПГ тооцохгүй)." : `Като-Кац: <b>${tot.map((v, i) => v ? `${EG[i][0].split(" (")[0]} ≈ ${f0(epg[i] / 100) * 100} ӨНГ` : "").filter(Boolean).join(", ")}</b> (өндөг/г өтгөн).`} Онош: <b>${tot.map((v, i) => v ? ["аскаридоз", "энтеробиоз", "тениоз", "трихоцефалёз"][i] : "").filter(Boolean).join(" + ")}</b>.` : `${K.counted.size} талбайд (${area.toFixed(1)} мм²) паразитын өндөг <b>илрээгүй</b> — сөрөг (3 удаагийн шинжилгээгээр баталгаажуулна).`); X.step(5); } };
  return {
    title: "Паразитын өндөг илрүүлэх (копроскопи)", inst: "light", obj0: 1, world, regenOn: ["cs"], counter: true,
    goal: "Өтгөний зузаан түрхэц (Като-Кац)-ээс гельминтийн өндгийг хэлбэр, хэмжээ, бүрхүүлээр нь таньж, 1 г өтгөн дэх өндөгний тоог (ӨНГ) тооцох.",
    kit: ["Гэрлийн микроскоп (10×, 40×)", "Като-Кацын иж бүрдэл (41.7 мг-ийн хэв, целлофан)", "Физиологийн уусмал, Люголийн иод", "Наалттай тууз (острицын сорил)", "Нэг удаагийн шпатель, шилэн бэлдмэл"],
    theory: "<p><b>Аскарид</b>: 45–75 × 35–50 мкм, зузаан, гадуураа товгор (уураглаг) бүрхүүлтэй, хүрэн. <b>Острица</b>: 50–60 × 20–30 мкм, өнгөгүй, нэг тал нь хавтгай, дотроо авгалдайтай. <b>Цагаан хорхой (Taenia)</b>: 31–43 мкм бөөрөнхий, зузаан цацраг судалтай бүрхүүл, 6 дэгээтэй онкосфер. <b>Ташуур хорхой</b>: 50–55 × 22–24 мкм, нимбэг хэлбэртэй, хоёр туйлдаа бөглөөтэй.</p><p>Като-Кац: 41.7 мг өтгөн → <b>ӨНГ = нийт өндөг × 24</b>. Аскаридын халдвар: &lt;5000 хөнгөн, 5000–50000 дунд, &gt;50000 хүнд.</p>",
    safety: "Өтгөний дээж халдвартай — бээлий, халад, амны хаалт; ажлын дараа гараа угааж, гадаргууг ариутгана.",
    steps: ["Като-Кацын хэвээр 41.7 мг дээж авч, глицерин-целлофанаар дарж бэлтгэнэ (бэлэн)", "10× объективоор түрхэцийг системтэй гүйлгэн харна", "Сэжигтэй биетийг 40× дээр томруулж хэлбэр, бүрхүүл, хэмжээг үнэлнэ", "«Тоолох» товчоор талбайн өндгийг төрлөөр нь тоолно", "«Талбай солих» — 4-өөс доошгүй талбай шалгана", "Төрлийг тодорхойлж ӨНГ-г тооцоолно"],
    objStep: 1, focusStep: 2, fieldStep: 4,
    params: [{ k: "cs", n: "Дээж", opts: Object.entries(CS).map(([k, v]) => [k, v[0]]), v: "a" }, { k: "iod", n: "Люголийн иодоор будах", bool: true, v: false }],
    actions: [{ k: "count", n: "Тоолох", icon: "plus", pri: true }],
    chart: { x: "Өндөгний төрөл", y: "Тоо" }, cols: ["Талбай", "Аскарид", "Острица", "Taenia", "Ташуур х.", "Талбай, мм²"],
    stains: [["Люголь", "#7c4a12"], ["Глицерин", "#94a3b8"], ["NaCl 0.9%", "#64748b"]], slide: { color: "#c9a56a", w: 45, h: 60 },
    bench3d() { props(X, [["box", -2.9, 1.6, { name: "Дээжийн сав (тагтай)", c: "#fde68a", w: 0.6, h: 0.55, d: 0.6 }], ["box", -3.9, 2.2, { name: "Като-Кацын хэв", c: "#bfdbfe", w: 0.8, h: 0.06, d: 0.4 }]]); },
    bg: () => X.p.iod ? "#efe2bb" : "#ece6d4",
    reset() { tot.fill(0); area = 0; X.bars([]); K.cnt(0); },
    onParam(k) { if (k === "cs") { tot.fill(0); area = 0; X.bars([]); X.result(null); K.cnt(0); } if (k === "iod") { K.inval(); if (X.p.iod) K.drip("#7c4a12"); } },
    onAction(k) {
      if (k !== "count") return; if (K.sharp() < 55) { X.note("Дүрс бүдэг — фокуслана уу", true); return; } if ((X.p.obj ?? 0) > 2) { X.note("Өндөг хайхад 10× эсвэл 40× объектив тохиромжтой", true); return; } if (!K.markField()) return;
      const n = [0, 0, 0, 0]; K.each(K.data.eggs, (o) => n[o.t]++); n.forEach((v, i) => (tot[i] += v)); const A = K.geom().area / 1e6; area += A;
      X.row([K.field + 1, ...n, +A.toFixed(2)]); X.bars(EG.map((e, i) => [e[0].split(" (")[0].slice(0, 8), tot[i], ["#92400e", "#64748b", "#b45309", "#a16207"][i]])); K.cnt(tot.reduce((a, b) => a + b, 0)); X.step(3); show();
    },
    rec() { if (!area) { X.note("Эхлээд «Тоолох»", true); return; } X.row(["Нийт", ...tot, +area.toFixed(2)]); show(); },
    read: () => [["Шалгасан талбай", K.counted.size], ["Олдсон өндөг", tot.reduce((a, b) => a + b, 0)], ["Хурц байдал", K.sharp(), "%"]],
    snap: () => ({ t: tot.slice(), a: area }), load(s) { if (s?.t) { s.t.forEach((v, i) => (tot[i] = v)); area = s.a || 0; } },
  };
};

/* ======================= malaria — хумхаагийн паразит, паразитеми ======================= */
MODES.malaria = (K, X) => {
  const SM = { pfl: ["Дээж 1", "pf", 0.012], pfh: ["Дээж 2", "pf", 0.085], pv: ["Дээж 3", "pv", 0.022], neg: ["Дээж 4", "", 0] };
  let tot = [0, 0];
  const world = { tw: 300, th: 300,
    gen(r) { const s = SM[X.p.sample];
      const rb = scatter(r, 900, 300, 300, (q) => U(q, 3.55, 3.95), 0.3, 5).map((o) => { const inf = r() < s[2]; return { ...o, inf, sp: s[1], r: o.r * (inf && s[1] === "pv" ? 1.28 : 1), n: inf ? (s[1] === "pf" && r() < 0.3 ? 2 : 1) : 0, a: U(r, 0, TAU), gam: inf && s[1] === "pf" && r() < 0.06, seed: (r() * 1e9) | 0 }; });
      return { rb }; },
    draw(c, V, D) {
      K.wrap(c, V, D.rb, (o) => { const g = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r); g.addColorStop(0, "rgba(246,214,214,.95)"); g.addColorStop(0.42, "rgba(232,160,168,.95)"); g.addColorStop(1, "rgba(218,130,146,.95)");
        c.beginPath(); c.arc(o.x, o.y, o.r, 0, TAU); c.fillStyle = g; c.fill();
        if (!o.inf || V.k < 0.6) { if (o.inf) { c.fillStyle = "rgba(80,40,140,.8)"; c.beginPath(); c.arc(o.x, o.y, 1.2, 0, TAU); c.fill(); } return; }
        const rr = rng(o.seed);
        if (o.gam) { c.save(); c.translate(o.x, o.y); c.rotate(o.a); c.beginPath(); c.moveTo(-o.r * 1.2, 0); c.quadraticCurveTo(0, -o.r * 1.1, o.r * 1.2, 0); c.quadraticCurveTo(0, -o.r * 0.25, -o.r * 1.2, 0); c.fillStyle = "rgba(90,110,200,.9)"; c.fill(); c.fillStyle = "#b0123c"; c.beginPath(); c.arc(0, -o.r * 0.42, 0.8, 0, TAU); c.fill(); c.restore(); return; }
        if (o.sp === "pv") { c.fillStyle = "rgba(200,60,110,.75)"; for (let i = 0; i < 26; i++) { const a = U(rr, 0, TAU), d = Math.sqrt(rr()) * o.r * 0.9; c.beginPath(); c.arc(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, 0.22, 0, TAU); c.fill(); }
          c.beginPath(); for (let i = 0; i < 7; i++) { const a = o.a + i / 7 * TAU, d = o.r * U(rr, 0.25, 0.62); i ? c.lineTo(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d) : c.moveTo(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d); } c.closePath(); c.fillStyle = "rgba(80,110,205,.75)"; c.fill(); c.fillStyle = "#b0123c"; c.beginPath(); c.arc(o.x + Math.cos(o.a) * o.r * 0.3, o.y + Math.sin(o.a) * o.r * 0.3, 0.75, 0, TAU); c.fill(); return; }
        for (let i = 0; i < o.n; i++) { const a = o.a + i * 2.4, d = o.r * U(rr, 0.3, 0.62), x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d; c.beginPath(); c.arc(x, y, 1.05, 0, TAU); c.lineWidth = 0.38; c.strokeStyle = "rgba(60,90,200,.95)"; c.stroke(); c.fillStyle = "#b0123c"; c.beginPath(); c.arc(x + Math.cos(a) * 1.05, y + Math.sin(a) * 1.05, 0.45, 0, TAU); c.fill(); }
      });
    } };
  const show = () => { if (tot[0] >= 1000) { const p = pct(tot[1], tot[0]), s = SM[X.p.sample];
    X.result(p > 0 ? `${tot[0]} эритроцитоос халдварласан ${tot[1]} → паразитеми <b>${p.toFixed(2)}%</b> ≈ <b>${f0(p / 100 * 4.5e6 / 1000) * 1000} паразит/мкл</b> (эритроцит 4.5·10⁶/мкл гэвэл). Зүйл: <b>${s[1] === "pv" ? "Plasmodium vivax — эритроцит томорсон, Шюффнерийн мөхлөг, амёб хэлбэрийн трофозоит" : "Plasmodium falciparum — нарийн цагираг (заримдаа нэг эсэд 2), гадил хэлбэрийн гаметоцит"}</b>. ${p > 4 ? "⚠ Гиперпаразитеми — хүнд хэлбэрийн эрсдэлтэй." : p > 1 ? "Дунд зэргийн паразитеми." : "Бага паразитеми."}` : `${tot[0]} эритроцитод паразит <b>илрээгүй</b> — сөрөг (зузаан дуслаар баталгаажуулна).`); X.step(5); } };
  return {
    title: "Хумхаагийн паразит: паразитемийн хувь", inst: "light", obj0: 3, world, regenOn: ["sample"], zoom: true, counter: true,
    goal: "Гимзагаар будсан цусны нимгэн түрхэцээс Plasmodium-ийн цагираг үеийг илрүүлж, зүйлийг ялган, паразитемийн хувийг тооцох.",
    kit: ["Гэрлийн микроскоп, 100× иммерсийн объектив", "Цусны нимгэн түрхэц (метанолоор бэхжүүлсэн)", "Гимзагийн будаг 3% (pH 7.2)", "Иммерсийн тос", "Хоёр товчтой гар тоолуур"],
    theory: "<p>Plasmodium эритроцитод үржинэ: <b>цагираг (залуу трофозоит)</b> — цэнхэр цитоплазмын цагираг, улаан хроматины цэг; → трофозоит → шизонт → мерозоит.</p><p><i>P. falciparum</i>: жижиг нарийн цагираг, нэг эсэд олон, гадил хэлбэрийн гаметоцит, эритроцит томрохгүй. <i>P. vivax</i>: эритроцит 1.3 дахин томорсон, Шюффнерийн ягаан мөхлөг, амёб хэлбэрийн трофозоит.</p><p><b>Паразитеми (%) = халдварласан эритроцит / нийт эритроцит × 100</b> (≥1000 эритроцит). Паразит/мкл = % × эритроцит/мкл / 100.</p>",
    safety: "Цусны дээж халдвартай байж болзошгүй — бээлий, халад. Метанол хортой, шатамхай.",
    steps: ["Нимгэн түрхэц хийж метанолоор бэхжүүлэн Гимзагаар будсан (бэлэн)", "Тос дусааж 100× объективоор эритроцит нэг давхар байгаа хэсгийг олно", "Фокуслаж («Камер ×2» тусална) цагираг үеийг хайна", "«Тоолох» товчоор талбайн нийт ба халдварласан эритроцитыг тоолно", "Талбай солиж нийт 1000-аас дээш эритроцит тоолно", "Паразитемийг тооцож, зүйлийг тодорхойлно"],
    objStep: 1, focusStep: 2, fieldStep: 4,
    params: [{ k: "sample", n: "Цусны дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "pfh" }],
    actions: [{ k: "count", n: "Тоолох", icon: "plus", pri: true }],
    chart: { x: "Тоолсон эритроцит", y: "Паразитеми, %", type: "both" }, cols: ["Талбай", "Эритроцит", "Халдварласан", "Паразитеми, %"],
    stains: [["Гимза", "#6d28d9"], ["Метанол", "#94a3b8"], ["Иммерсийн тос", "#ca8a04"]], slide: { color: "#eaa0b0", w: 60, h: 85 },
    bench3d() { props(X, [["tube", -2.9, 1.5, { c: "#b91c1c", name: "Цусны дээж" }], ["box", -3.9, 2.1, { name: "Хурдавчилсан оношлуур (RDT)", c: "#f8fafc", w: 0.9, h: 0.08, d: 0.3 }]]); },
    bg: () => "#f5eeee",
    reset() { tot = [0, 0]; K.cnt(0); },
    onParam(k) { if (k === "sample") { tot = [0, 0]; X.plotClear(); X.result(null); K.cnt(0); } },
    onAction(k) {
      if (k !== "count") return; if ((X.p.obj ?? 0) < 3) { X.note("Паразитыг 100× иммерсийн объективоор харна", true); return; } if (K.sharp() < 55) { X.note("Дүрс бүдэг — фокуслана уу", true); return; } if (!K.markField()) return;
      let n = 0, i = 0; K.each(K.data.rb, (o) => { n++; if (o.inf) i++; }); n = K.mis(n); tot[0] += n; tot[1] += i;
      X.row([K.field + 1, n, i, +pct(i, n).toFixed(2)]); X.plot(0, tot[0], +pct(tot[1], tot[0]).toFixed(2)); K.cnt(tot[0]); X.step(3); show();
    },
    rec() { if (!tot[0]) { X.note("Эхлээд «Тоолох»", true); return; } X.row(["Нийт", tot[0], tot[1], +pct(tot[1], tot[0]).toFixed(2)]); show(); },
    read: () => [["Эритроцит", `${tot[0]}/1000`], ["Халдварласан", tot[1]], ["Паразитеми", tot[0] ? pct(tot[1], tot[0]).toFixed(2) : "—", "%"]],
    snap: () => ({ t: tot }), load(s) { if (s?.t) tot = s.t; },
  };
};

/* ======================= plankton — планктон (Седжвик-Рафтерийн тасалгаа) ======================= */
MODES.plankton = (K, X) => {
  const GP = ["Диатом", "Ногоон замаг", "Цианобактер", "Динофлагеллят", "Зоопланктон"], GC = ["#b45309", "#16a34a", "#0e7490", "#be123c", "#6d28d9"], T2G = [0, 0, 0, 1, 2, 3, 4, 4];
  const SM = { oli: ["Уулын нуур (олиготроф)", [1500, 900, 300, 200, 100, 150, 100, 60]], eut: ["Цөөрөм (эвтроф, цэцэглэлттэй)", [600, 400, 300, 2500, 4000, 100, 400, 120]], sea: ["Далайн эрэг", [1200, 1500, 2500, 0, 200, 900, 50, 300]] };
  const CF = 100, tot = [0, 0, 0, 0, 0]; let vol = 0;
  const world = { tw: 4000, th: 4000,
    gen(r) { const w = SM[X.p.sample][1], org = [];
      w.forEach((d, t) => { const n = pois(r, d * 0.016); for (let i = 0; i < n; i++) org.push({ t, x: U(r, 0, 4000), y: U(r, 0, 4000), a: U(r, 0, TAU), s: U(r, 0.8, 1.25), r: [50, 45, 90, 70, 110, 110, 100, 520][t], ph: U(r, 0, 9), seed: (r() * 1e9) | 0 }); });
      return { org, st: org.filter((o) => o.t < 7), cop: org.filter((o) => o.t === 7) }; },
    draw(c, V, D) {
      const lw = Math.max(1.2, V.px * 0.7);
      K.wrap(c, V, D.st, (o) => { c.save(); c.translate(o.x, o.y); c.rotate(o.a); c.scale(o.s, o.s); c.lineWidth = lw;
        if (o.t === 0) { c.beginPath(); c.moveTo(-45, 0); c.quadraticCurveTo(0, -11, 45, 0); c.quadraticCurveTo(0, 11, -45, 0); c.fillStyle = "rgba(200,150,50,.6)"; c.fill(); c.strokeStyle = "rgba(110,75,20,.85)"; c.stroke(); c.beginPath(); c.moveTo(-40, 0); c.lineTo(40, 0); c.stroke(); }
        else if (o.t === 1) { c.beginPath(); c.arc(0, 0, 36, 0, TAU); c.fillStyle = "rgba(205,160,60,.5)"; c.fill(); c.strokeStyle = "rgba(110,75,20,.85)"; c.stroke(); for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i / 12 * TAU) * 36, Math.sin(i / 12 * TAU) * 36); c.stroke(); } c.beginPath(); c.arc(0, 0, 20, 0, TAU); c.stroke(); }
        else if (o.t === 2) { c.fillStyle = "rgba(195,150,55,.55)"; c.strokeStyle = "rgba(110,75,20,.85)"; for (let i = -4; i < 4; i++) { c.fillRect(i * 20, -26, 17, 52); c.strokeRect(i * 20, -26, 17, 52); } }
        else if (o.t === 3) { c.fillStyle = "rgba(70,170,70,.7)"; c.strokeStyle = "rgba(30,100,35,.9)"; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.beginPath(); c.moveTo(Math.cos(a - 0.3) * 22, Math.sin(a - 0.3) * 22); c.lineTo(Math.cos(a) * 62, Math.sin(a) * 62); c.lineTo(Math.cos(a + 0.3) * 22, Math.sin(a + 0.3) * 22); c.closePath(); c.fill(); c.stroke(); } c.beginPath(); c.arc(0, 0, 26, 0, TAU); c.fill(); c.stroke(); }
        else if (o.t === 4) { const rr = rng(o.seed); let x = -90, y = 0, a = 0; c.fillStyle = "rgba(30,140,150,.8)"; for (let i = 0; i < 24; i++) { a += U(rr, -0.5, 0.5); x += Math.cos(a) * 8.5; y += Math.sin(a) * 8.5; c.beginPath(); c.arc(x, y, i % 9 === 4 ? 6.5 : 4.4, 0, TAU); c.fill(); } }
        else if (o.t === 5) { c.fillStyle = "rgba(190,120,60,.65)"; c.strokeStyle = "rgba(120,60,25,.9)"; c.beginPath(); c.moveTo(0, -105); c.lineTo(12, -25); c.lineTo(30, -5); c.quadraticCurveTo(75, 25, 62, 80); c.quadraticCurveTo(48, 35, 14, 28); c.lineTo(0, 30); c.lineTo(-14, 28); c.quadraticCurveTo(-48, 35, -55, 75); c.quadraticCurveTo(-70, 20, -30, -5); c.lineTo(-12, -25); c.closePath(); c.fill(); c.stroke(); }
        else { c.fillStyle = "rgba(215,205,190,.6)"; c.strokeStyle = "rgba(100,90,80,.85)"; c.beginPath(); c.moveTo(-28, -70); c.quadraticCurveTo(-48, 0, -14, 55); c.lineTo(-5, 100); c.lineTo(5, 100); c.lineTo(14, 55); c.quadraticCurveTo(48, 0, 28, -70); c.closePath(); c.fill(); c.stroke(); c.fillStyle = "rgba(120,150,60,.6)"; c.beginPath(); c.ellipse(0, 5, 14, 26, 0, 0, TAU); c.fill(); c.fillStyle = "#c2261c"; c.beginPath(); c.arc(0, -45, 4, 0, TAU); c.fill(); }
        c.restore(); });
      // тасалгааны тор (1 мм)
      c.strokeStyle = "rgba(90,100,115,.5)"; c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= 4; i++) { c.moveTo(i * 1000, 0); c.lineTo(i * 1000, 4000); c.moveTo(0, i * 1000); c.lineTo(4000, i * 1000); } c.stroke();
    } };
  const live = (c, V) => { const D = K.data, R = V.fov * 0.75;
    for (const o of D.cop) { let dx = o.x - V.cx, dy = o.y - V.cy; dx -= 4000 * Math.round(dx / 4000); dy -= 4000 * Math.round(dy / 4000); const jx = Math.sin(V.t * 0.7 + o.ph) * 120 + (Math.floor(V.t * 1.3 + o.ph) % 3) * 40, jy = Math.cos(V.t * 0.5 + o.ph * 2) * 90; if (Math.abs(dx + jx) > R + 700 || Math.abs(dy + jy) > R + 700) continue;
      c.save(); c.translate(V.cx + dx + jx, V.cy + dy + jy); c.rotate(o.a + Math.sin(V.t * 0.6 + o.ph) * 0.5); c.scale(o.s, o.s); const fl = Math.sin(V.t * 9 + o.ph) * 0.25;
      c.strokeStyle = "rgba(120,90,70,.85)"; c.lineWidth = Math.max(6, V.px); c.lineCap = "round";
      for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(0, -230); c.quadraticCurveTo(sg * 220, -260 + fl * 200, sg * 400, -90 + fl * 300); c.stroke(); }
      c.beginPath(); c.ellipse(0, -60, 125, 240, 0, 0, TAU); c.fillStyle = "rgba(230,205,175,.6)"; c.fill(); c.stroke(); c.beginPath(); c.moveTo(0, 180); c.lineTo(0, 400); c.stroke(); for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(0, 400); c.lineTo(sg * 60, 520); c.stroke(); }
      c.fillStyle = "rgba(140,160,70,.6)"; c.beginPath(); c.ellipse(0, -30, 40, 150, 0, 0, TAU); c.fill(); c.fillStyle = "#c2261c"; c.beginPath(); c.arc(0, -255, 16, 0, TAU); c.fill(); c.restore(); } };
  const show = () => { const perMl = tot.map((v) => vol ? v / vol * 1000 / CF : 0); X.bars(GP.map((g, i) => [g.slice(0, 7), +perMl[i].toFixed(1), GC[i]]));
    if (K.counted.size >= 4) { const s = perMl.reduce((a, b) => a + b, 0), mx = perMl.indexOf(Math.max(...perMl));
      X.result(`${K.counted.size} талбай (${vol.toFixed(1)} мкл өтгөрүүлсэн дээж): нийт <b>${f1(s)} бодгаль/мл</b> (анхны усанд), давамгайлагч — <b>${GP[mx].toLowerCase()}</b> (${f0(pct(perMl[mx], s))}%). ${mx === 2 || (mx === 1 && s > 40) ? "Цианобактер/ногоон замаг давамгайлсан өндөр нягт — эвтрофжилт, «усны цэцэглэлт»-ийн шинж." : mx === 0 && s < 40 ? "Диатом давамгайлсан бага нягт — цэвэр, шим тэжээл багатай (олиготроф) ус." : "Диатом, динофлагеллят, копепод бүхий далайн планктоны бүлгэмдэл."}`); X.step(5); } };
  return {
    title: "Планктоны тоо, бүлгэмдэл", inst: "light", obj0: 1, world, regenOn: ["sample"], animated: true, counter: true,
    goal: "Планктоны тороор өтгөрүүлсэн усны дээжийг Седжвик-Рафтерийн тасалгаанд тоолж, 1 мл дэх бодгалийн тоо ба бүлгэмдлийн бүтцээр усны төлөвийг үнэлэх.",
    kit: ["Гэрлийн микроскоп (4×, 10×)", "Планктоны тор (20 мкм нүхтэй)", "Седжвик-Рафтерийн тасалгаа (1 мл, 50×20×1 мм)", "Люголийн уусмал (бэхжүүлэгч)", "Пипетк, гар тоолуур"],
    theory: "<p>Тасалгааны гүн 1 мм тул 1 мм² талбай = 1 мкл. <b>N (бодгаль/мл) = тоолсон тоо / тоолсон эзэлхүүн (мкл) × 1000 / K</b>, K — өтгөрүүлэлтийн коэффициент (энд 100: 10 л усыг 100 мл болгосон).</p><p><b>Диатом</b> — цахиурлаг хальстай (пеннат, центрик, гинж); <b>цианобактер</b> — хөх ногоон утас (Anabaena); <b>ногоон замаг</b> — Pediastrum; <b>динофлагеллят</b> — Ceratium; <b>зоопланктон</b> — копепод, эргэлдэгч.</p><p>Цианобактер давамгайлж, нийт тоо огцом өсөх нь эвтрофжилтийг илтгэнэ.</p>",
    steps: ["10 л усыг планктоны тороор шүүж 100 мл болгон өтгөрүүлнэ (бэлэн)", "Дээжээс 1 мл-ийг тасалгаанд хийж 10 мин тунгаана", "4×/10× объективоор фокуслан организмуудыг таньна", "«Тоолох» товчоор талбайн организмыг бүлгээр нь тоолно", "«Талбай солих» — 4-өөс доошгүй талбай тоолно", "1 мл дэх тоо, давамгайлагч бүлгийг тодорхойлж усны төлөвийг үнэлнэ"],
    objStep: 2, focusStep: 2, fieldStep: 4,
    params: [{ k: "sample", n: "Усны дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "oli" }],
    actions: [{ k: "count", n: "Тоолох", icon: "plus", pri: true }],
    chart: { x: "Бүлэг", y: "Бодгаль/мл (анхны усанд)" }, cols: ["Талбай", "Диатом", "Ногоон", "Циано", "Динофл.", "Зоо", "мкл"],
    stains: [["Люголь", "#7c4a12"], ["Формалин 4%", "#94a3b8"]], slide: { color: "#cfe8d8", w: 60, h: 90 }, live,
    bench3d() { props(X, [["beaker", -2.7, 1.5, { c: "#9fd9b8", name: "Өтгөрүүлсэн планктоны дээж", l: 0.6 }], ["dropper", -4.2, 0.6]]); const net = X.lathe([[0.45, 0.9], [0.3, 0.5], [0.08, 0.05], [0.06, 0]], X.mat("#f8fafc", { op: 0.6, side: 2 })); X.add(net, -3.9, 0, 2.1); X.tag(net, "Планктоны тор"); },
    bg: () => "#eef4f1",
    reset() { tot.fill(0); vol = 0; X.bars([]); K.cnt(0); },
    onParam(k) { if (k === "sample") { tot.fill(0); vol = 0; K.counted.clear(); X.bars([]); X.result(null); K.cnt(0); } },
    onAction(k) {
      if (k !== "count") return; if ((X.p.obj ?? 0) > 1) { X.note("Планктон тоолоход 4× эсвэл 10× объектив тохиромжтой", true); return; } if (K.sharp() < 55) { X.note("Дүрс бүдэг — фокуслана уу", true); return; } if (!K.markField()) return;
      const n = [0, 0, 0, 0, 0]; K.each(K.data.org, (o) => n[T2G[o.t]]++); n.forEach((v, i) => (tot[i] += (n[i] = K.mis(v)))); const A = K.geom().area / 1e6; vol += A;
      X.row([K.field + 1, ...n, +A.toFixed(2)]); K.cnt(tot.reduce((a, b) => a + b, 0)); X.step(3); show();
    },
    rec() { if (!vol) { X.note("Эхлээд «Тоолох»", true); return; } X.row(["Нийт/мл", ...tot.map((v) => +(v / vol * 1000 / CF).toFixed(1)), +vol.toFixed(2)]); show(); },
    read: () => [["Тоолсон эзэлхүүн", vol.toFixed(1), "мкл"], ["Тоолсон организм", tot.reduce((a, b) => a + b, 0)], ["Нягт", vol ? f1(tot.reduce((a, b) => a + b, 0) / vol * 1000 / CF) : "—", "/мл"]],
    snap: () => ({ t: tot.slice(), v: vol }), load(s) { if (s?.t) { s.t.forEach((v, i) => (tot[i] = v)); vol = s.v || 0; } },
  };
};

/* ======================= embryo — загасны (zebrafish) үр хөврөлийн хөгжил ======================= */
MODES.embryo = (K, X) => {
  let h = 0.2, tReal = 0, lapse = false, pts = [];
  const ST = [[0, "Зигот (1 эс)"], [0.75, "2 эс"], [1, "4 эс"], [1.25, "8 эс"], [1.5, "16 эс"], [1.75, "32 эс"], [2, "64 эс"], [2.25, "128 эс"], [2.5, "256 эс"], [2.75, "512 эс"], [3, "1000 эс (бластула)"], [3.33, "Бластула: өндөр үе"], [4, "Бластула: бөмбөлөг үе"], [4.33, "Бластула: бөмбөгөр үе"], [4.67, "Гаструла: 30% эпиболи"], [5.25, "Гаструла: 50% эпиболи"], [6, "Гаструла: бамбайн үе"], [8, "Гаструла: 75% эпиболи"], [10, "Сүүлний нахиа"], [10.33, "Сомитийн үе"], [24, "Фарингула (зүрх цохилно)"], [48, "Гарах үе (урт сүүл, пигмент)"], [72, "Авгалдай (чөлөөт)"]];
  const rate = () => Math.max(0.05, 0.055 * X.p.temp - 0.57);
  const stage = () => { let s = ST[0]; for (const q of ST) if (h >= q[0]) s = q; return s[1]; };
  const cells = () => h < 0.75 ? 1 : h <= 3 ? 2 ** (1 + Math.floor((h - 0.75) / 0.25 + 1e-6)) : Math.round(1024 * 2 ** ((h - 3) * 1.1));
  const paint = (c, V) => {
    const rr = rng(K.seed + 5), YR = 330, lw = Math.max(3, V.px);
    const one = (ox, oy, me) => { c.save(); c.translate(ox, oy);
      if (h < 60) { c.beginPath(); c.arc(0, 0, 610, 0, TAU); c.fillStyle = "rgba(250,252,255,.35)"; c.fill(); c.lineWidth = lw * 1.6; c.strokeStyle = "rgba(120,140,160,.75)"; c.stroke(); }
      const yk = h < 24 ? YR : Math.max(170, YR - (h - 24) * 4), yy = h < 10 ? 70 : 20;
      const g = c.createRadialGradient(-80, yy - 80, 30, 0, yy, yk); g.addColorStop(0, "#f3e3a0"); g.addColorStop(1, "#cfae55"); c.beginPath(); c.arc(0, yy, yk, 0, TAU); c.fillStyle = g; c.fill(); c.lineWidth = lw * 0.6; c.strokeStyle = "rgba(140,110,40,.6)"; c.stroke();
      const cellC = "rgba(226,222,205,.92)", ed = "rgba(110,105,90,.8)";
      if (h < 2.25) { const n = cells(), k = Math.log2(n), cols = Math.min(8, 2 ** Math.ceil(k / 2)), lay = Math.min(4, Math.max(1, n / cols)), r0 = 250 / cols * (n === 1 ? 0.8 : 1);
        for (let l = 0; l < lay; l++) for (let i = 0; i < cols; i++) { const x = (i - (cols - 1) / 2) * r0 * 1.9 + (l % 2) * r0 * 0.5, y = yy - yk + 30 - l * r0 * 1.55 - r0 * 0.3 - Math.abs(i - (cols - 1) / 2) * r0 * 0.25 * -1; c.beginPath(); c.ellipse(x, y - r0 * 0.4, r0, r0 * 0.92, 0, 0, TAU); c.fillStyle = cellC; c.fill(); c.lineWidth = lw * 0.6; c.strokeStyle = ed; c.stroke(); } }
      else if (h < 4.67) { const t = (h - 2.25) / 2.42, hh = lerp(250, 150, t), w = lerp(250, 300, t); c.beginPath(); c.ellipse(0, yy - yk + 60, w, hh, 0, Math.PI, 0); c.quadraticCurveTo(0, yy - yk + 120 - t * 60, -w, yy - yk + 60); c.fillStyle = cellC; c.fill(); c.strokeStyle = ed; c.lineWidth = lw * 0.6; c.stroke();
        c.fillStyle = "rgba(120,115,100,.45)"; const n = Math.round(lerp(60, 260, t)), cr = lerp(14, 5, t); for (let i = 0; i < n; i++) { const a = Math.PI + rr() * Math.PI, d = Math.sqrt(rr()); c.beginPath(); c.arc(Math.cos(a) * w * d * 0.95, yy - yk + 60 + Math.sin(a) * hh * d * 0.95, cr * 0.5, 0, TAU); c.fill(); } }
      else if (h < 10.33) { const e = clamp(lerp(0.3, 1, (h - 4.67) / 5.33), 0.3, 1), th = e * Math.PI; c.beginPath(); c.arc(0, yy, yk + 14, -Math.PI / 2 - th, -Math.PI / 2 + th); c.lineWidth = lerp(60, 30, e); c.strokeStyle = "rgba(205,200,180,.92)"; c.stroke();
        if (h >= 6) { c.beginPath(); c.arc(0, yy, yk + 22, -Math.PI / 2 + th * 0.25, -Math.PI / 2 + th * 0.95); c.lineWidth = 62; c.strokeStyle = "rgba(190,184,160,.95)"; c.stroke(); } }
      else { const som = clamp(Math.round((h - 10.33) * 2.2), 0, 30), tl = clamp((h - 16) / 20, 0, 1), a0 = -Math.PI * 0.95, a1 = lerp(Math.PI * 0.35, Math.PI * 0.1, tl), R1 = yk + 28, bw = lerp(50, 64, clamp((h - 10) / 14, 0, 1));
        c.lineCap = "round"; c.beginPath(); c.arc(0, yy, R1, a0, a1); c.lineWidth = bw; c.strokeStyle = "rgba(214,208,190,.96)"; c.stroke();
        const tx = Math.cos(a1) * R1, ty = yy + Math.sin(a1) * R1, tlen = tl * (h > 48 ? 900 : 520);
        if (tl > 0) { c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + 80, ty + 200, tx - tlen * (h > 48 ? 0 : 0.75), ty + (h > 48 ? tlen : 190)); c.lineWidth = bw * 0.6; c.stroke(); }
        c.strokeStyle = "rgba(130,120,100,.7)"; c.lineWidth = lw * 0.6; for (let i = 0; i < som; i++) { const a = lerp(a0 + 0.9, a1, i / 30), x0 = Math.cos(a), y0 = Math.sin(a); c.beginPath(); c.moveTo(x0 * (R1 - bw * 0.4), yy + y0 * (R1 - bw * 0.4)); c.lineTo(x0 * (R1 + bw * 0.4), yy + y0 * (R1 + bw * 0.4)); c.stroke(); }
        const hx = Math.cos(a0) * R1, hy = yy + Math.sin(a0) * R1; c.beginPath(); c.arc(hx, hy, bw * 0.78, 0, TAU); c.fillStyle = "rgba(214,208,190,.98)"; c.fill();
        c.beginPath(); c.arc(hx - 8, hy - 14, bw * 0.34, 0, TAU); c.fillStyle = h > 28 ? "#1c1917" : h > 18 ? "rgba(90,85,75,.8)" : "rgba(160,155,140,.8)"; c.fill();
        if (h >= 24 && me) { const b = 1 + 0.3 * Math.max(0, Math.sin(V.t * 14)); c.beginPath(); c.arc(hx + 95, hy + 105, 20 * b, 0, TAU); c.fillStyle = "rgba(200,50,50,.8)"; c.fill(); }
        if (h > 30) { c.fillStyle = "rgba(30,25,20,.8)"; for (let i = 0; i < Math.min(40, (h - 30) * 2); i++) { const a = lerp(a0 + 0.3, a1, rr()); c.beginPath(); c.arc(Math.cos(a) * (R1 + bw * 0.3), yy + Math.sin(a) * (R1 + bw * 0.3), 7, 0, TAU); c.fill(); } } }
      c.restore(); };
    one(0, 0, true); if (V.fov > 3000) { one(1500, 500, false); one(-1350, -900, false); one(-900, 1500, false); }
  };
  const show = () => { const fit = pts.length >= 4 ? X.linfit(pts) : null; if (fit && fit.a > 0) { const cyc = 1 / fit.a, std = 15 / rate();
    X.result(`Бутралтын үед эсийн тоо 2ⁿ хуулиар өсөв: log₂N–t шулууны налалт ${fit.a.toFixed(4)} мин⁻¹ → хуваагдлын мөчлөг <b>${f1(cyc)} мин</b> (${X.p.temp} °C-д онолоор ≈ ${f1(std)} мин; 28.5 °C-д 15 мин). Хөгжлийн хурд температураас шугаман хамаарна: h<sub>T</sub> = h / (0.055·T − 0.57).`); X.step(5); } };
  return {
    title: "Загасны үр хөврөлийн хөгжил (zebrafish)", inst: "stereo", paint, animated: true, fields: false, noFocus: false,
    objs: [["×20", 20, 9000, 320], ["×40", 40, 4500, 130], ["×80", 80, 2250, 55], ["×120", 120, 1500, 30]], obj0: 2, center: () => [0, 30],
    goal: "Zebrafish-ийн үр хөврөлийн бутрал (2-4-8-16…), бластула, гаструла, сомитийн үеийг цаг хугацаагаар ажиглаж, эсийн хуваагдлын мөчлөг ба температурын нөлөөг тодорхойлох.",
    kit: ["Стерео микроскоп (×20–×120)", "Петрийн аяга, E3 орчин", "Шинэ үр тогтсон түрс (Danio rerio)", "Термостат (28.5 °C)", "Пастерийн пипетк", "Камер (time-lapse)"],
    theory: "<p>Zebrafish-ийн түрс тунгалаг, хөгжил хурдан: үр тогтсоноос 0.75 ц-т анхны хуваагдал, дараа нь <b>15 мин тутам</b> синхрон бутрал (меробластик — зөвхөн шар дээрх бластодиск хуваагдана): N = 2ⁿ.</p><p>3 ц — бластула (1000+ эс), 4.7–10 ц — гаструляци (эпиболи: эсүүд шарыг бүрхэнэ), 10–24 ц — сомит үүсэх (30 мин тутам нэг хос), 24 ц — зүрх цохилж эхэлнэ, 48–72 ц — түрснээс гарна.</p><p>Киммелийн томьёо: h<sub>T</sub> = h / (0.055·T − 0.57) — стандарт 28.5 °C-ийн h цагийн үе шатанд T температурт хүрэх хугацаа.</p>",
    safety: "Амьд амьтантай зөөлөн харьцана; 5 хоногоос дээш настай авгалдайн туршилт ёс зүйн зөвшөөрөл шаардана.",
    steps: ["Үр тогтсон түрсийг E3 орчинтой аяганд хийж микроскопт байрлуулна (бэлэн)", "Томруулалт, фокусыг тааруулж зиготыг ажиглана", "«Цаг гүйлгэх» товчийг дарж бутралын үеийг ажиглана", "Үе бүрт «Тоолох» дарж эсийн тоог бүртгэнэ (2, 4, 8, 16…)", "Бластула, гаструла, сомит, зүрхний цохилтыг ажиглана", "log₂N–t графикаас хуваагдлын мөчлөгийг тооцоолно"],
    objStep: 1, focusStep: 1, fieldStep: false,
    params: [{ k: "temp", n: "Термостатын температур", u: "°C", min: 22, max: 33, step: 0.5, v: 28.5 }, { k: "spd", n: "Time-lapse хурд", opts: [[5, "5 мин/с"], [30, "30 мин/с"], [180, "3 ц/с"]], v: 5 }],
    actions: [{ k: "lapse", n: "Цаг гүйлгэх", hold: true, pri: true, icon: "timer" }, { k: "step", n: "+15 мин", icon: "plus" }, { k: "count", n: "Тоолох", icon: "plus" }],
    chart: { x: "Үр тогтсоноос хойш, мин", y: "log₂(эсийн тоо)", type: "scatter", fit: true }, cols: ["Хугацаа, ц:мин", "Үе шат", "Эсийн тоо", "T, °C"],
    stains: [["E3 орчин", "#64748b"], ["Метилен цэнхэр 0.0001%", "#1e40af"]], slides: false, plate: "#111827",
    bench3d(B) { const p = X.petri({ r: 0.75, agar: "#dbeafe", lid: false }); p.ctx.fillStyle = "#dceeff"; p.ctx.beginPath(); p.ctx.arc(256, 256, 250, 0, TAU); p.ctx.fill(); for (let i = 0; i < 14; i++) { p.ctx.fillStyle = "#f3e3a0"; p.ctx.beginPath(); p.ctx.arc(256 + Math.cos(i * 2.4) * (30 + i * 12), 256 + Math.sin(i * 2.4) * (30 + i * 12), 13, 0, TAU); p.ctx.fill(); } p.refresh(); B.sg.add(p.g); p.g.position.set(0, 0.36, 0.25); X.tag(p.g, "Петрийн аяга — түрс (E3 орчинд)");
      const inc = X.device({ w: 2.2, h: 1.5, d: 1.6, color: "#e2e8f0", label: "Термостат", screen: { w: 1.2, h: 0.4, y: 1.15 } }); X.add(inc.g, -3.6, 0, -1.6, 0.3); X.tag(inc.g, "Термостат (инкубатор)"); B.inc = inc; },
    bg: () => "#1a2433", dark: true,
    reset() { h = 0.2; tReal = 0.2 / rate(); pts = []; lapse = false; },
    onAction(k, down) {
      if (k === "lapse") { lapse = !!down; if (down) X.step(2); return; }
      if (k === "step") { tReal += 0.25; h += 0.25 * rate(); X.step(2); return; }
      if (k !== "count") return; if (K.sharp() < 50) { X.note("Дүрс бүдэг — фокуслана уу", true); return; }
      const n = cells(), hh = Math.floor(tReal), mm = Math.round((tReal - hh) * 60), shown = h <= 2.01 ? n : Math.round(n * (1 + X.noise(0.08)) / 10) * 10;
      X.row([`${hh}:${String(mm).padStart(2, "0")}`, stage(), h <= 2.01 ? shown : "≈" + shown, X.p.temp]);
      if (h >= 0.75 && h <= 3.01 && !pts.some((p) => p[1] === Math.log2(n))) { pts.push([+(tReal * 60).toFixed(1), Math.log2(n)]); X.plot(0, +(tReal * 60).toFixed(1), Math.log2(n)); }
      X.step(3); if (h > 3) X.step(4); show();
    },
    rec() { K.inst.onAction("count"); },
    tick(dt) { if (lapse) { const dh = dt * X.p.spd / 60; tReal += dh; h += dh * rate(); } if (h > 96) h = 96; if (K.B.inc && K.B.incT !== X.p.temp) { K.B.incT = X.p.temp; K.B.inc.scr.set([`${(+X.p.temp).toFixed(1)} °C`]); } },
    read: () => [["Хугацаа", `${Math.floor(tReal)} ц ${String(Math.round((tReal % 1) * 60) % 60).padStart(2, "0")} мин`], ["Үе шат", stage()], ["Эсийн тоо", h <= 3 ? cells() : "≈" + cells().toExponential(1)], ["Хөгжлийн хурд", rate().toFixed(2), "×"]],
    monInfo: () => [stage(), `T = ${X.p.temp} °C`],
    busy: () => lapse, snap: () => ({ h, t: tReal, p: pts }), load(s) { if (!s) return; h = s.h ?? h; tReal = s.t ?? tReal; pts = s.p || []; },
  };
};

/* ======================= daphnia — дафнийн зүрхний цохилт ======================= */
MODES.daphnia = (K, X) => {
  const MD = { ctrl: ["Цөөрмийн ус (хяналт)", 1], caf1: ["Кофеин 50 мг/л", 1.12], caf2: ["Кофеин 200 мг/л", 1.26], eth1: ["Этанол 1%", 0.84], eth2: ["Этанол 3%", 0.56], eth3: ["Этанол 5%", 0.27], cu: ["CuSO₄ 0.05 мг/л", 0.62] };
  let hr = 250, ph = 0, cnt = null, last = null, ctrlPts = [], trtPts = [];
  const target = () => 250 * 1.9 ** ((X.p.temp - 20) / 10) * MD[X.p.med][1] * (X.p.temp > 31 ? Math.max(0.2, 1 - (X.p.temp - 31) * 0.25) : 1);
  const paint = (c, V) => {
    const t = V.t, beat = Math.max(0, Math.sin(ph)), lw = Math.max(8, V.px * 0.8), ant = Math.sin(t * 5) * 0.35;
    c.save(); c.translate(0, 0); c.rotate(-0.25); c.lineJoin = c.lineCap = "round";
    c.strokeStyle = "rgba(120,110,90,.8)"; c.lineWidth = lw * 1.6;
    for (const sg of [-1, 1]) { c.beginPath(); c.moveTo(-700, -250); c.quadraticCurveTo(-1000, -600 + sg * 200 + ant * 300, -1300 + sg * 150, -1100 + sg * 300 + ant * 500); c.stroke(); for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-1150 + sg * 100, -850 + sg * 250 + ant * 400); c.lineTo(-1350 + i * 120, -1350 + sg * 300 + ant * 500); c.lineWidth = lw * 0.6; c.stroke(); } c.lineWidth = lw * 1.6; }
    c.beginPath(); c.moveTo(-650, -350); c.bezierCurveTo(-200, -900, 900, -800, 1150, -100); c.lineTo(1500, 60); c.lineTo(1120, 120); c.bezierCurveTo(800, 800, -300, 850, -700, 300); c.closePath(); c.fillStyle = "rgba(240,236,220,.55)"; c.fill(); c.lineWidth = lw; c.strokeStyle = "rgba(120,110,85,.85)"; c.stroke();
    c.beginPath(); c.moveTo(-650, -350); c.bezierCurveTo(-1050, -500, -1200, -50, -950, 250); c.quadraticCurveTo(-800, 330, -700, 300); c.fillStyle = "rgba(236,230,212,.7)"; c.fill(); c.stroke();
    c.beginPath(); c.arc(-930 + Math.sin(t * 3) * 6, -90, 95, 0, TAU); c.fillStyle = "#111"; c.fill();
    c.beginPath(); c.moveTo(-800, 60); c.bezierCurveTo(-300, -350, 500, -300, 700, 100); c.bezierCurveTo(780, 320, 500, 480, 300, 380); c.lineWidth = 120; c.strokeStyle = "rgba(95,140,60,.8)"; c.stroke();
    for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(250 + i * 190 - (i % 2) * 40, -430 + (i % 2) * 110, 100, 0, TAU); c.fillStyle = "rgba(200,170,110,.8)"; c.fill(); c.lineWidth = lw * 0.6; c.strokeStyle = "rgba(120,95,50,.8)"; c.stroke(); }
    c.strokeStyle = "rgba(140,130,105,.7)"; c.lineWidth = lw * 0.7; for (let i = 0; i < 5; i++) { const a = Math.sin(t * 16 + i) * 0.3; c.beginPath(); c.moveTo(-350 + i * 170, 330); c.quadraticCurveTo(-420 + i * 170 + a * 200, 520, -520 + i * 170 + a * 300, 640); c.stroke(); }
    const hs = 1 - 0.3 * beat; c.beginPath(); c.ellipse(-330, -520, 105 * hs, 80 * hs, 0.3, 0, TAU); c.fillStyle = `rgba(215,90,90,${0.55 + 0.35 * beat})`; c.fill(); c.lineWidth = lw * 0.8; c.strokeStyle = "rgba(150,40,40,.9)"; c.stroke();
    c.restore();
  };
  const show = () => { const out = []; if (ctrlPts.length >= 3 && new Set(ctrlPts.map((p) => p[0])).size >= 3) { const f = X.linfit(ctrlPts.map(([T0, v]) => [T0, Math.log(v)])); if (f) out.push(`Хяналтын усанд температур өсөхөд зүрхний цохилт хурдсав: <b>Q₁₀ = ${Math.exp(10 * f.a).toFixed(2)}</b> (ln f–T налалт ${f.a.toFixed(3)} °C⁻¹).`); }
    if (trtPts.length && ctrlPts.length) { const tp = trtPts[trtPts.length - 1], near = ctrlPts.filter((p) => Math.abs(p[0] - tp[0]) <= 1); if (near.length) { const c0 = stat(near.map((p) => p[1])).m, ch = (tp[1] - c0) / c0 * 100; out.push(`${tp[2]}: ${f0(tp[1])} цохилт/мин — хяналтаас <b>${ch >= 0 ? "+" : ""}${f0(ch)}%</b> (${ch > 5 ? "өдөөгч нөлөө" : ch < -5 ? "дарангуйлах / хорт нөлөө" : "нөлөөгүй"}).`); } }
    if (out.length) { X.result(out.join(" ")); X.step(5); } };
  return {
    title: "Дафнийн зүрхний цохилт: температур ба бодисын нөлөө", inst: "stereo", paint, animated: true, fields: false, obj0: 3, center: () => [0, 0], plate: "#f8fafc",
    goal: "Daphnia magna-гийн тунгалаг биеэр зүрхний цохилтыг 10 секунд тоолж, температур (Q₁₀) болон кофеин, этанол, зэсийн ионы нөлөөг тодорхойлох.",
    kit: ["Стерео микроскоп", "Daphnia magna өсгөвөр", "Хонхортой шилэн бэлдмэл, хөвөнгийн утас", "Секунд хэмжигч, гар тоолуур", "Усан банн (10–30 °C), термометр", "Кофеин, этанол, CuSO₄-ийн уусмал"],
    theory: "<p>Дафни — хүйтэн цуст (эктотерм) тул бодисын солилцоо, зүрхний цохилт температураас хамаарна: <b>Q₁₀ = (f₂/f₁)<sup>10/(T₂−T₁)</sup></b>, ихэвчлэн 1.5–2.5. 20 °C-д ≈ 200–300 цохилт/мин.</p><p>10 с-д тоолсон цохилт × 6 = цохилт/мин. Кофеин — өдөөгч (цохилт нэмэгдэнэ), этанол — төв мэдрэлийн дарангуйлагч (буурна), Cu²⁺ — хорт (экотоксикологийн биоиндикатор).</p>",
    safety: "Амьтанд ээлтэй харьцана: халаалт 30 °C-аас хэтрүүлэхгүй, туршилтын дараа цэвэр усанд буцаана. CuSO₄ усны организмд хортой — хаягдлыг тусад нь цуглуулна.",
    steps: ["Дафнийг хонхортой шилэн дээр дусал усанд хийж, хөвөнгийн утсаар хөдөлгөөнийг хязгаарлана (бэлэн)", "Томруулалт, фокусыг тааруулж нурууны талын зүрхийг олно", "«10 с тоолох» товчоор хяналтын усанд цохилтыг тоолно", "Температурыг өөрчилж (3-аас доошгүй утга) давтана", "Орчинд бодис нэмж, ижил температурт дахин тоолно", "Q₁₀ ба бодисын нөлөөг (%) тооцоолно"],
    objStep: 1, focusStep: 1, fieldStep: false,
    params: [{ k: "med", n: "Орчин", opts: Object.entries(MD).map(([k, v]) => [k, v[0]]), v: "ctrl" }, { k: "temp", n: "Усны температур", u: "°C", min: 8, max: 32, step: 1, v: 20 }],
    actions: [{ k: "c10", n: "10 с тоолох", icon: "timer", pri: true }],
    chart: { x: "Температур, °C", y: "Зүрхний цохилт, 1/мин", type: "scatter", series: [{ n: "Хяналт", c: "#2563eb" }, { n: "Бодистой", c: "#e11d48" }] }, cols: ["Орчин", "T, °C", "10 с-д", "Цохилт/мин"],
    stains: [["Кофеин", "#92400e"], ["Этанол", "#94a3b8"], ["CuSO₄", "#0284c7"]], slides: false, counter: true,
    bench3d(B) { const s = X.box(1.25, 0.03, 0.42, X.glass()); B.sg.add(s); s.position.set(0, 0.36, 0.25); X.tag(s, "Хонхортой шил — дафни");
      props(X, [["beaker", -3.2, 1.5, { c: "#bfe3c8", name: "Дафнийн өсгөвөр", r: 0.55, h: 1.0, l: 0.7 }]]); const d = X.device({ w: 1.6, h: 0.9, d: 1.2, color: "#e2e8f0", label: "Усан банн", screen: { w: 0.9, h: 0.3, y: 0.68 } }); X.add(d.g, -3.8, 0, -1.4, 0.3); B.bath = d; X.tag(d.g, "Усан банн (температур барих)"); },
    bg: () => "#eef1ec",
    hud(c) { if (cnt) { c.fillStyle = "rgba(15,23,42,.8)"; c.fillRect(90, 248, 120, 22); c.fillStyle = "#7dffb2"; c.font = K.FONT(12, 800); c.textAlign = "center"; c.fillText(`⏱ ${(10 - cnt.t).toFixed(1)} с · ${Math.floor(cnt.b)}`, 150, 263); } },
    reset() { hr = target(); ph = 0; cnt = null; last = null; ctrlPts = []; trtPts = []; K.cnt(0); X.act("c10", { disabled: false }); },
    onParam(k) { if (k === "temp") X.step(3); if (k === "med" && X.p.med !== "ctrl") { X.step(4); K.drip?.("#92400e"); } },
    onAction(k) { if (k !== "c10" || cnt) return; if (K.sharp() < 50) { X.note("Дүрс бүдэг — фокуслана уу", true); return; } cnt = { t: 0, b: 0 }; X.act("c10", { disabled: true }); },
    rec() { if (!last) { X.note("Эхлээд «10 с тоолох»", true); return; } X.row(last); },
    tick(dt) { hr += (target() - hr) * (1 - Math.exp(-dt / 6)); const d = dt * hr / 60 * (1 + (MD[X.p.med][1] < 0.4 ? 0.3 * Math.sin(ph * 0.21) : 0)); ph += d * TAU; if (K.B.bath && K.B.bathT !== X.p.temp) { K.B.bathT = X.p.temp; K.B.bath.scr.set([`${X.p.temp} °C`]); }
      if (cnt) { cnt.t += dt; cnt.b += d; K.cnt(Math.floor(cnt.b)); if (cnt.t >= 10) { const n = Math.max(0, Math.round(cnt.b * (1 + X.noise(0.02)))), bpm = n * 6, m = MD[X.p.med][0]; last = [m, X.p.temp, n, bpm]; X.row(last);
        if (X.p.med === "ctrl") { ctrlPts.push([X.p.temp, bpm]); X.plot(0, X.p.temp, bpm); } else { trtPts.push([X.p.temp, bpm, m]); X.plot(1, X.p.temp, bpm); } cnt = null; X.act("c10", { disabled: false }); X.step(2); show(); X.sync(); } } },
    read: () => [["Орчин", MD[X.p.med][0]], ["Температур", X.p.temp, "°C"], ["Сүүлийн хэмжилт", last ? last[3] : "—", last ? "1/мин" : ""], ["Тоолол", cnt ? `${(10 - cnt.t).toFixed(1)} с` : "бэлэн"]],
    monInfo: () => [`T = ${X.p.temp} °C`, MD[X.p.med][0], last ? `${last[3]} цохилт/мин` : ""],
    busy: () => !!cnt, snap: () => ({ c: ctrlPts, r: trtPts, l: last }), load(s) { if (!s) return; ctrlPts = s.c || []; trtPts = s.r || []; last = s.l || null; },
  };
};

/* ======================= sperm — эр бэлгийн эсийн шинжилгээ ======================= */
MODES.sperm = (K, X) => {
  const SM = { n: ["Дээж 1", 62, 0.56, 0.1], o: ["Дээж 2", 9, 0.46, 0.12], a: ["Дээж 3", 48, 0.13, 0.17], t: ["Дээж 4", 24, 0.33, 0.12] };
  const S = 1000; let sp = [], runs = [];
  const gen = (r) => { const s = SM[X.p.sample]; sp = []; const n = Math.round(s[1] * 10);
    for (let i = 0; i < n; i++) { const u = r(), cls = u < s[2] ? 0 : u < s[2] + s[3] ? 1 : 2; sp.push({ x: U(r, 0, S), y: U(r, 0, S), a: U(r, 0, TAU), cls, v: cls === 0 ? U(r, 28, 60) : cls === 1 ? U(r, 2, 5) : 0, ph: U(r, 0, 9), w: U(r, 14, 22) }); } return { sp }; };
  const paint = (c, V) => {
    const lw = Math.max(1, V.px * 0.8), R = V.fov * 0.72;
    c.strokeStyle = "rgba(70,80,95,.55)"; c.lineWidth = lw; c.beginPath(); for (let i = 0; i <= 10; i++) { c.moveTo(i * 100, 0); c.lineTo(i * 100, S); c.moveTo(0, i * 100); c.lineTo(S, i * 100); } c.stroke();
    c.fillStyle = "rgba(37,99,235,.07)"; c.fillRect(0, 400, S, 100); c.strokeStyle = "rgba(37,99,235,.6)"; c.strokeRect(0, 400, S, 100);
    for (const o of sp) { if (Math.abs(o.x - V.cx) > R + 60 || Math.abs(o.y - V.cy) > R + 60) continue; const ca = Math.cos(o.a), sa = Math.sin(o.a);
      c.beginPath(); c.ellipse(o.x, o.y, 2.6, 1.6, o.a, 0, TAU); c.fillStyle = "rgba(60,60,70,.9)"; c.fill();
      if (V.k < 0.25) continue; c.beginPath(); c.moveTo(o.x - ca * 2.5, o.y - sa * 2.5); const amp = o.cls === 2 ? 0.6 : 3.2;
      for (let i = 1; i <= 8; i++) { const d = 2.5 + i * 5.6, w = Math.sin(o.ph - i * 0.9) * amp * (i / 8 + 0.3); c.lineTo(o.x - ca * d - sa * w, o.y - sa * d + ca * w); } c.lineWidth = Math.max(0.5, V.px * 0.6); c.strokeStyle = "rgba(70,70,85,.8)"; c.stroke(); }
  };
  const show = () => { if (runs.length >= 3) { const cM = stat(runs.map((r) => r[0])).m, pr = stat(runs.map((r) => r[1])).m, np = stat(runs.map((r) => r[2])).m, tm = pr + np, fl = [];
    if (cM < 16) fl.push("олигозоосперми (концентрац < 16 сая/мл)"); if (tm < 42 || pr < 30) fl.push("астенозоосперми (хөдөлгөөн буурсан)");
    X.result(`${runs.length} тоолол: концентрац <b>${f1(cM)} сая/мл</b>, урагшлах хөдөлгөөнт (PR) <b>${f0(pr)}%</b>, нийт хөдөлгөөнт (PR+NP) <b>${f0(tm)}%</b>. ДЭМБ-ын (2021) доод жишиг: ≥16 сая/мл, PR ≥30%, нийт ≥42%. Дүгнэлт: <b>${fl.length ? fl.join(" + ") : "нормозоосперми"}</b>.`); X.step(5); } };
  return {
    title: "Эр бэлгийн эсийн шинжилгээ: концентрац, хөдөлгөөн", inst: "light", paint, gen, regenOn: ["sample"], animated: true, fields: false, counter: true,
    objs: [["10×", 100, 1800, 9], ["20×", 200, 900, 4], ["40×", 400, 450, 1.6]], obj0: 1, center: () => [500, 450],
    goal: "Маклерийн тасалгаанд эр бэлгийн эсийн концентрац ба хөдөлгөөний ангилал (PR, NP, IM)-ыг тодорхойлж, ДЭМБ-ын жишигтэй харьцуулах.",
    kit: ["Фазын контраст микроскоп (20×)", "Маклерийн тоолох тасалгаа (гүн 10 мкм)", "37 °C халаадаг тавцан", "Микропипетк 10 мкл", "Гар тоолуур", "Шингэрсэн (30 мин) дээж"],
    theory: "<p>Маклерийн тасалгаа: гүн 10 мкм, тор 1 мм² = 100 нүд (0.1 × 0.1 мм). <b>10 нүдний эгнээн дэх эсийн тоо = концентрац (сая/мл)</b> (эзэлхүүн 10⁻⁶ мл).</p><p>Хөдөлгөөн: <b>PR</b> — урагшлах (≥5 мкм/с), <b>NP</b> — байрандаа, <b>IM</b> — хөдөлгөөнгүй. ДЭМБ 2021 доод жишиг: концентрац 16 сая/мл, нийт хөдөлгөөн 42%, PR 30%.</p><p>Температур буурахад хурд буурдаг тул 37 °C-д үнэлнэ.</p>",
    safety: "Биологийн дээж — бээлий, халад; тасалгааг ариутгагч уусмалаар цэвэрлэнэ.",
    steps: ["Дээжийг 37 °C-д 30 мин шингэрүүлж, 10 мкл-ийг тасалгаанд дусаана (бэлэн)", "20× объективоор тор ба эсүүдийг фокуслана", "Хөдөлгөөний хэв шинжийг (PR, NP, IM) ажиглана", "«Тоолох» товчоор цэнхэр эгнээ (10 нүд)-ний эсийг тоолж ангилна", "Тооллогыг 3-аас доошгүй удаа давтана", "Дундаж концентрац, хөдөлгөөнийг жишигтэй харьцуулна"],
    objStep: 1, focusStep: 1, fieldStep: false,
    params: [{ k: "sample", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "n" }, { k: "temp", n: "Тавцангийн температур", u: "°C", min: 20, max: 37, step: 1, v: 37 }],
    actions: [{ k: "count", n: "Тоолох", icon: "plus", pri: true }],
    chart: { x: "Ангилал", y: "Эзлэх хувь, %" }, cols: ["№", "Сая/мл", "PR, %", "NP, %", "IM, %"],
    stains: [["Эозин-нигрозин", "#be185d"], ["Угаагч буфер", "#64748b"]], slide: { color: "#e2e8f0", w: 35, h: 35 },
    bench3d() { props(X, [["tube", -2.9, 1.5, { c: "#f1f5f9", name: "Дээжийн сав" }], ["box", -3.9, 2.1, { name: "37 °C халаагч тавцан", c: "#334155", w: 1.2, h: 0.18, d: 0.9 }]]); },
    bg: () => "#c9ced6",
    reset() { runs = []; X.bars([]); K.cnt(0); },
    onParam(k) { if (k === "sample") { runs = []; X.bars([]); X.result(null); } },
    onAction(k) {
      if (k !== "count") return; if (K.sharp() < 55) { X.note("Дүрс бүдэг — фокуслана уу", true); return; }
      const n = [0, 0, 0]; for (const o of sp) if (o.y >= 400 && o.y < 500) n[o.cls]++; const m = n.map((v) => K.mis(v)), t = m[0] + m[1] + m[2] || 1, row = [t, pct(m[0], t), pct(m[1], t), pct(m[2], t)]; runs.push(row);
      X.row([runs.length, row[0], +row[1].toFixed(0), +row[2].toFixed(0), +row[3].toFixed(0)]); X.bars([["PR", +stat(runs.map((r) => r[1])).m.toFixed(1), "#16a34a"], ["NP", +stat(runs.map((r) => r[2])).m.toFixed(1), "#f59e0b"], ["IM", +stat(runs.map((r) => r[3])).m.toFixed(1), "#64748b"]]); K.cnt(t); X.step(3); if (runs.length >= 2) X.step(4); show();
    },
    rec() { if (!runs.length) { X.note("Эхлээд «Тоолох»", true); return; } X.row(["Дундаж", +stat(runs.map((r) => r[0])).m.toFixed(1), +stat(runs.map((r) => r[1])).m.toFixed(0), +stat(runs.map((r) => r[2])).m.toFixed(0), +stat(runs.map((r) => r[3])).m.toFixed(0)]); show(); },
    tick(dt) { const f = 1.6 ** ((X.p.temp - 37) / 10); for (const o of sp) { if (o.cls === 2) continue; o.ph += dt * o.w * f; o.a += (Math.random() - 0.5) * dt * (o.cls ? 4 : 1.1); o.x = (o.x + Math.cos(o.a) * o.v * f * dt + S) % S; o.y = (o.y + Math.sin(o.a) * o.v * f * dt + S) % S; } },
    read: () => [["Тоолол", runs.length], ["Концентрац", runs.length ? f1(stat(runs.map((r) => r[0])).m) : "—", "сая/мл"], ["PR", runs.length ? f0(stat(runs.map((r) => r[1])).m) : "—", "%"]],
    snap: () => ({ r: runs }), load(s) { if (s?.r) runs = s.r; },
  };
};

/* ======================= karyo — кариотип ======================= */
MODES.karyo = (K, X) => {
  // харьцангуй урт (%), центромерийн индекс
  const CH = { 1: [8.4, 0.48], 2: [8, 0.39], 3: [6.8, 0.47], 4: [6.3, 0.29], 5: [6.1, 0.29], 6: [5.9, 0.39], 7: [5.4, 0.39], 8: [4.9, 0.34], 9: [4.8, 0.35], 10: [4.6, 0.34], 11: [4.6, 0.4], 12: [4.5, 0.3], 13: [3.7, 0.17], 14: [3.6, 0.17], 15: [3.5, 0.17], 16: [3.4, 0.41], 17: [3.3, 0.34], 18: [2.9, 0.31], 19: [2.7, 0.47], 20: [2.6, 0.45], 21: [1.9, 0.3], 22: [2, 0.3], X: [5.1, 0.4], Y: [2.2, 0.27] };
  const PT = { p1: ["Өвчтөн 1", "XX", 0, "46,XX", "хэвийн эмэгтэй кариотип"], p2: ["Өвчтөн 2", "XY", 21, "47,XY,+21", "21-р хромосомын трисоми — Дауны хам шинж"], p3: ["Өвчтөн 3", "XXY", 0, "47,XXY", "Клайнфельтерийн хам шинж"], p4: ["Өвчтөн 4", "X", 0, "45,X", "Тернерийн хам шинж (моносоми X)"], p5: ["Өвчтөн 5", "XY", 0, "46,XY", "хэвийн эрэгтэй кариотип"] };
  let counted = 0, kg = false, ov2 = null;
  const gen = (r) => { const p = PT[X.p.pt], list = []; for (let i = 1; i <= 22; i++) { list.push(i, i); if (p[2] === i) list.push(i); } for (const s of p[1]) list.push(s);
    const pos = scatter(r, list.length, 86, 86, () => 4.2, 0.3, 5, 200);
    const chr = list.map((id, i) => ({ id, L: CH[id][0] * 1.15, ci: CH[id][1], x: (pos[i]?.x ?? U(r, 0, 86)) - 43, y: (pos[i]?.y ?? U(r, 0, 86)) - 43, a: U(r, 0, TAU), bend: U(r, -0.25, 0.25) }));
    const nuc = Array.from({ length: 5 }, (_, i) => ({ x: Math.cos(i * 1.3 + 0.4) * U(r, 75, 110), y: Math.sin(i * 1.3 + 0.4) * U(r, 75, 110), r: U(r, 7, 10) }));
    return { chr, nuc }; };
  const drawChr = (c, o, x, y, a, s) => { const rr = rng(hash("b" + o.id)), w = 0.62 * s, L0 = o.L * s, p = L0 * o.ci; c.save(); c.translate(x, y); c.rotate(a);
    for (const sg of [-1, 1]) { const ox = sg * w * 0.56; c.fillStyle = "#7a7088"; c.beginPath(); c.moveTo(ox - w / 2, -p); c.quadraticCurveTo(ox, -p - w * 0.7, ox + w / 2, -p); c.lineTo(ox + w * 0.28 - sg * w * 0.2, 0); c.lineTo(ox + w / 2, L0 - p); c.quadraticCurveTo(ox, L0 - p + w * 0.7, ox - w / 2, L0 - p); c.lineTo(ox - w * 0.28 - sg * w * 0.2, 0); c.closePath(); c.fill(); }
    c.fillStyle = "rgba(30,20,50,.82)"; let yb = -p + w * 0.2; while (yb < L0 - p - w * 0.3) { const bh = (0.25 + rr() * 0.6) * s, gap = (0.2 + rr() * 0.55) * s; if (Math.abs(yb + bh / 2) > w * 0.4) c.fillRect(-w * 1.06, yb, w * 2.12, Math.min(bh, L0 - p - yb - w * 0.2)); yb += bh + gap; }
    c.restore(); };
  const paint = (c) => { const D = K.data; for (const n of D.nuc) { const g = c.createRadialGradient(n.x, n.y, 1, n.x, n.y, n.r); g.addColorStop(0, "rgba(110,90,150,.9)"); g.addColorStop(1, "rgba(150,130,180,.75)"); c.beginPath(); c.arc(n.x, n.y, n.r, 0, TAU); c.fillStyle = g; c.fill(); }
    for (const o of D.chr) drawChr(c, o, o.x, o.y, o.a, 1); };
  const order = () => { const ids = []; for (let i = 1; i <= 22; i++) ids.push(i); ids.push("X", "Y"); return ids.map((id) => [id, K.data.chr.filter((o) => o.id === id)]); };
  const drawKG = () => { if (!ov2) return; const c = ov2.ctx; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 320, 250); const rows = [[1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11, 12], [13, 14, 15, 16, 17, 18], [19, 20, 21, 22, "X", "Y"]], ord = new Map(order());
    rows.forEach((row, ri) => { const y0 = 18 + ri * 59, cw = 320 / row.length; row.forEach((id, ci) => { const L0 = ord.get(id) || [], x0 = cw * (ci + 0.5); L0.forEach((o, j) => drawChr(c, o, x0 + (j - (L0.length - 1) / 2) * 9, y0 + o.L * o.ci * 3.6, 0, 3.6));
      c.fillStyle = L0.length !== 2 && !(id === "X" || id === "Y") || (id === "X" && PT[X.p.pt][1].split("X").length - 1 !== (PT[X.p.pt][1].includes("Y") ? 1 : 2)) ? "#dc2626" : "#334155"; c.font = K.FONT(10, 800); c.textAlign = "center"; c.fillText(String(id), x0, y0 + 46); }); }); };
  return {
    title: "Кариотип: хромосомын шинжилгээ", inst: "light", paint, gen, regenOn: ["pt"], zoom: true, fields: false, obj0: 3, center: () => [0, 0], counter: true,
    goal: "Метафазын хромосомын тархалтаас хромосомыг тоолж, хэмжээ ба центромерийн байрлалаар хос болгон кариограмм зохиож, тооны гажгийг илрүүлэх.",
    kit: ["Гэрлийн микроскоп, 100× иммерсийн объектив", "Захын цусны лимфоцитын өсгөвөр (72 ц, ФГА)", "Колцемид (метафазад зогсоох)", "KCl 0.075 М (гипотони), метанол:цууны хүчил 3:1", "Трипсин, Гимза (G-будалт)", "Кариотипын программ"],
    theory: "<p>Хүний соматик эс 2n = 46: 22 хос аутосом + бэлгийн хромосом (XX эсвэл XY). Колцемид ээрүүлийг эвдэж эсийг <b>метафазад</b> зогсооно; гипотони уусмал эсийг хөөлгөж хромосомыг тараана; трипсин-Гимза <b>G-судал</b> үүсгэнэ.</p><p>Бүлэг: A (1–3), B (4–5), C (6–12, X), D (13–15, акроцентрик), E (16–18), F (19–20), G (21–22, Y). Бичлэг: тоо, бэлгийн хромосом, гажиг — жишээ нь <b>47,XY,+21</b>.</p><p>Анеуплоиди: +21 — Даун, XXY — Клайнфельтер, 45,X — Тернер.</p>",
    safety: "Колцемид, метанол-цууны хүчил хортой — татах шүүгээнд. Цусны дээжид бээлийтэй ажиллана.",
    steps: ["Лимфоцитыг өсгөвөрлөж, метафазад зогсоон, G-будалт хийсэн (бэлэн)", "100× объективоор сайн тархсан метафазыг олж фокуслана", "«Камер ×2/×4»-өөр томруулж хромосомуудыг ялгана", "«Тоолох» товчоор хромосомын тоог тогтооно", "«Кариограмм» товчоор хосуудыг эрэмбэлнэ", "Кариотипын томьёог бичиж, гажгийг тодорхойлно"],
    objStep: 1, focusStep: 1, fieldStep: false,
    params: [{ k: "pt", n: "Дээж", opts: Object.entries(PT).map(([k, v]) => [k, v[0]]), v: "p2" }],
    actions: [{ k: "count", n: "Тоолох", icon: "plus", pri: true }, { k: "kg", n: "Кариограмм", icon: "shuffle" }],
    chart: { x: "Хромосомын дугаар", y: "Тоо", yr: [0, 3] }, cols: ["Үйлдэл", "Хромосомын тоо", "Бэлгийн хромосом", "Кариотип"],
    stains: [["Гимза", "#6d28d9"], ["Трипсин", "#94a3b8"], ["Колцемид", "#b45309"]], slide: { color: "#d8c8ee", w: 40, h: 60 },
    bench3d() { props(X, [["tube", -2.9, 1.5, { c: "#fca5a5", name: "Лимфоцитын өсгөвөр" }], ["tube", -2.5, 1.7, { c: "#e9d5ff", name: "Бэхжүүлэгч (3:1)" }]]); },
    bg: () => "#f4f1f7",
    reset() { counted = 0; kg = false; if (!ov2) ov2 = X.overlay({ title: "Кариограмм", w: 320, h: 250, hidden: true }); ov2.show(false); X.bars([]); K.cnt(0); },
    onParam(k) { if (k === "pt") { counted = 0; kg = false; ov2?.show(false); X.bars([]); X.result(null); K.cnt(0); } },
    onAction(k) {
      if ((X.p.obj ?? 0) < 3 || K.sharp() < 55) { X.note("100× объектив сонгож, фокуслана уу", true); return; }
      const p = PT[X.p.pt], n = K.data.chr.length;
      if (k === "count") { counted = n; K.cnt(n); X.row(["Тоолсон", n, "—", "—"]); X.step(3); if (n !== 46) X.note(`Хромосомын тоо ${n} — хэвийн 46-аас зөрүүтэй`, true); }
      else if (k === "kg") { if (!counted) { X.note("Эхлээд хромосомоо тоолно уу", true); return; } kg = true; ov2.show(true); drawKG(); X.step(4);
        X.bars(order().map(([id, L0]) => [String(id), L0.length, L0.length === 2 || ((id === "X" || id === "Y") && p[3].startsWith("46")) ? "#64748b" : "#dc2626"]));
        X.row(["Кариограмм", n, p[1], p[3]]); X.result(`Хромосомын тоо <b>${n}</b>, бэлгийн хромосом ${p[1]}. Кариотип: <b>${p[3]}</b> — ${p[4]}.${p[2] ? " 21-р хромосом 3 ширхэг (G бүлгийн жижиг акроцентрик)." : ""}`); X.step(5); }
    },
    rec() { if (!counted) { X.note("Эхлээд «Тоолох»", true); return; } X.row(["Бүртгэл", counted, kg ? PT[X.p.pt][1] : "—", kg ? PT[X.p.pt][3] : "—"]); },
    read: () => [["Хромосомын тоо", counted || "—"], ["Кариотип", kg ? PT[X.p.pt][3] : "—"], ["Хурц байдал", K.sharp(), "%"]],
    monInfo: () => [`Тоо: ${counted || "—"}`, kg ? PT[X.p.pt][3] : "кариограмм хийгээгүй"],
    snap: () => ({ c: counted, kg }), load(s) { if (!s) return; counted = s.c || 0; kg = !!s.kg; if (ov2) { ov2.show(kg); if (kg) drawKG(); } },
  };
};

/* ======================= tem — нэвтрэх электрон микроскоп: нано бөөмс ======================= */
MODES.tem = (K, X) => {
  const SM = { au: ["Au нано бөөмс (цитратын арга)", 15, 1.6, 900, 0.235], ag: ["Ag нано бөөмс (NaBH₄)", 38, 7, 230, 0.236], qd: ["CdSe квант цэг", 5.2, 0.55, 1500, 0.35] };
  let sizes = [];
  const world = { tw: 1500, th: 1500,
    gen(r) { const s = SM[X.p.sample]; return { p: scatter(r, s[3], 1500, 1500, (q) => Math.max(s[1] * 0.4, s[1] + G(q) * s[2]) / 2, s[1] * 0.12, s[1] * 1.3).map((o) => ({ ...o, a: U(r, 0, Math.PI), tri: X.p.sample === "ag" && r() < 0.12 })) }; },
    draw(c, V, D) { const s = SM[X.p.sample], qd = X.p.sample === "qd", bl = K.blur();
      K.wrap(c, V, D.p, (o) => { const g = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r); g.addColorStop(0, qd ? "#4a4a4e" : "#141416"); g.addColorStop(0.8, qd ? "#5a5a5e" : "#26262a"); g.addColorStop(1, qd ? "#6c6c70" : "#3c3c40");
        c.beginPath(); if (o.tri) { for (let i = 0; i < 3; i++) { const a = o.a + i * TAU / 3; i ? c.lineTo(o.x + Math.cos(a) * o.r * 1.25, o.y + Math.sin(a) * o.r * 1.25) : c.moveTo(o.x + Math.cos(a) * o.r * 1.25, o.y + Math.sin(a) * o.r * 1.25); } c.closePath(); } else c.arc(o.x, o.y, o.r, 0, TAU);
        c.fillStyle = g; c.fill(); if (bl > 0.5) { c.lineWidth = Math.max(V.px, o.r * 0.12); c.strokeStyle = "rgba(235,235,235,.5)"; c.stroke(); }
        if (V.k > 4) { c.save(); c.clip(); c.translate(o.x, o.y); c.rotate(o.a); c.strokeStyle = "rgba(210,210,215,.38)"; c.lineWidth = s[4] * 0.42; c.beginPath(); for (let y = -o.r * 1.3; y < o.r * 1.3; y += s[4]) { c.moveTo(-o.r * 1.3, y); c.lineTo(o.r * 1.3, y); } c.stroke(); c.restore(); } });
    } };
  const show = () => { const st = stat(sizes), s = SM[X.p.sample]; if (!st.n) return; const lo = s[1] - 3.2 * s[2], bw = 6.4 * s[2] / 8, bins = new Array(8).fill(0); for (const d of sizes) bins[clamp(Math.floor((d - lo) / bw), 0, 7)]++;
    X.bars(bins.map((v, i) => [(lo + bw * (i + 0.5)).toFixed(s[1] < 10 ? 1 : 0), v, "#475569"]));
    if (st.n >= 100) { const cv = st.sd / st.m * 100; X.result(`n = ${st.n} бөөмс: дундаж голч <b>d = ${f1(st.m)} ± ${f1(st.sd)} нм</b>, вариацийн коэффициент ${f1(cv)}% — ${cv < 12 ? "нэг жигд (монодисперс)" : "олон янз (полидисперс)"}. ${X.p.sample === "au" ? "15 нм орчмын Au бөөмсийн плазмоны шингээлт ≈ 520 нм (улаан уусмал)." : X.p.sample === "qd" ? "CdSe-ийн Борын экситоны радиус (5.6 нм)-аас жижиг — квант хязгаарлалтын эффект, ялгарал хэмжээнээс хамаарна." : "Ag бөөмсийн плазмон ≈ 400–420 нм (шар уусмал); гурвалжин хавтан ч тааралдана."} Торны завсар d = ${s[4]} нм.`); X.step(5); } };
  return {
    title: "ТЭМ: нано бөөмсийн хэмжээний тархалт", inst: "tem", world, regenOn: ["sample"], round: false, dark: true, unit: "нм",
    objs: [["×20 000", 20000, 3000, 400], ["×80 000", 80000, 750, 110], ["×300 000", 300000, 200, 30], ["×1 500 000", 1500000, 40, 9]], obj0: 1, objName: "Томруулалт", objLabel: (o) => o[0],
    focusName: "Объектив линзийн фокус (дефокус)", focusU: "нм", lightName: "Цацрагийн эрчим", light0: 65, ovTitle: "ТЭМ — CCD камерын дүрс", monLabel: "CCD дүрс", monTitle: "ТЭМ 200 кВ",
    goal: "Нэвтрэх электрон микроскопын дүрсээс нано бөөмсийн голчийг хэмжиж, хэмжээний тархалтын гистограмм, дундаж ба полидисперс чанарыг тодорхойлох.",
    kit: ["Нэвтрэх электрон микроскоп (200 кВ, LaB₆)", "Нүүрстөрөгчөөр бүрсэн зэс тор (300 mesh)", "Нано бөөмсийн коллоид уусмал", "Микропипетк, шүүлтүүр цаас", "Дээжийн баригч, вакуум систем", "Дүрс боловсруулах программ"],
    theory: "<p>Электроны долгионы урт λ = h / √(2m₀eU(1 + eU/2m₀c²)); 200 кВ-д <b>λ = 2.51 пм</b> — гэрлийнхээс 10⁵ дахин богино тул ялгах чадвар ~0.2 нм.</p><p>Тод талбайн дүрсэд хүнд атомтай (Au, Z = 79), зузаан хэсэг электроныг илүү сарниулж <b>бараан</b> харагдана (масс-зузааны контраст). Өндөр томруулалтад талстын хавтгайн <b>торны зураас</b> (Au(111): 0.235 нм) харагдана.</p><p>Тархалт: d̄ ± σ, CV = σ/d̄ × 100% (&lt;10–12% — монодисперс).</p>",
    safety: "Өндөр хүчдэл (200 кВ), рентген цацраг — хамгаалалтын бүрхүүлийг нээхгүй. Нано бөөмсийн уусмалтай бээлийтэй ажиллана. Шингэн азоттой болгоомжтой.",
    steps: ["Коллоидоос 5 мкл-ийг торон дээр дусааж хатаана, баригчид суулгаж вакуумжуулна (бэлэн)", "Бага томруулалтаар (×20 000) бөөмс жигд тархсан хэсгийг олно", "×80 000–×300 000 болгож, фокусыг тааруулна", "«Хэмжих» товчоор талбайн бөөмсийн голчийг хэмжинэ", "Талбай солиж нийт 100-аас дээш бөөмс хэмжинэ", "Гистограмм, дундаж, CV-г үнэлнэ; ×1 500 000-д торны зураасыг ажиглана"],
    objStep: 2, focusStep: 2, fieldStep: 4,
    params: [{ k: "sample", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "au" }],
    actions: [{ k: "meas", n: "Хэмжих", icon: "plus", pri: true }],
    chart: { x: "Голч, нм", y: "Бөөмсийн тоо" }, cols: ["Талбай", "n", "Дундаж, нм", "σ, нм"],
    stains: [["Au коллоид", "#b91c1c"], ["Ag коллоид", "#ca8a04"]], slides: false, lamp: false,
    bench3d() { props(X, [["box", 2.4, 2.0, { name: "Зэс торны хайрцаг (grid box)", c: "#e2e8f0", w: 0.7, h: 0.15, d: 0.7 }]]); const dw = X.cyl(0.5, 0.45, 1.3, "#cbd5e1", { m: 0.7, r: 0.3 }); X.add(dw, 2.2, 0, -1.9); X.tag(dw, "Шингэн азотын сав (хүйтэн занга)"); },
    bg: () => "#a3a7ad", grain: () => 0.07 + (100 - (X.p.light ?? 65)) / 100 * 0.22,
    reset() { sizes = []; X.bars([]); },
    onParam(k) { if (k === "sample") { sizes = []; X.bars([]); X.result(null); } if (k === "obj" && X.p.obj === 3) X.step(5); },
    onAction(k) {
      if (k !== "meas") return; if ((X.p.obj ?? 0) < 1) { X.note("Бөөмс хэт жижиг харагдана — томруулалтыг ×80 000-аас дээш болгоно уу", true); return; } if (K.sharp() < 55) { X.note("Дүрс бүдэг — фокусыг тааруулна уу", true); return; } if (!K.markField()) return;
      const d = []; K.each(K.data.p, (o) => d.push(o.r * 2 + X.noise(0.3)), 0.93); if (!d.length) { X.note("Талбайд бөөмс алга", true); return; } const got = d.slice(0, 60); sizes.push(...got); const st = stat(got);
      X.row([K.field + 1, st.n, +st.m.toFixed(2), +st.sd.toFixed(2)]); X.step(3); show();
    },
    rec() { const st = stat(sizes); if (!st.n) { X.note("Эхлээд «Хэмжих»", true); return; } X.row(["Нийт", st.n, +st.m.toFixed(2), +st.sd.toFixed(2)]); show(); },
    read: () => { const st = stat(sizes); return [["Хурдасгах хүчдэл", 200, "кВ"], ["Хэмжсэн бөөмс", st.n], ["Дундаж голч", st.n ? f1(st.m) : "—", st.n ? "нм" : ""], ["σ", st.n > 1 ? f1(st.sd) : "—", st.n > 1 ? "нм" : ""]]; },
    snap: () => ({ s: sizes.slice(-300) }), load(s) { if (s?.s) sizes = s.s; },
  };
};

/* ======================= sem — растр электрон микроскоп ======================= */
MODES.sem = (K, X) => {
  const SM = { pol: ["Наранцэцгийн цэцгийн тоос", 400, "тоосны ширхэгийн голч", "мкм"], zno: ["ZnO нано саваа (Si суурь дээр)", 8, "саваагийн голч", "нм"], frac: ["Гангийн уян хугарлын гадаргуу", 60, "хонхрын (dimple) хэмжээ", "мкм"] };
  let meas = [];
  const world = { tw: 400, th: 400,
    gen(r) { const k = X.p.sample, S = SM[k][1]; world.tw = world.th = S;
      if (k === "pol") return { o: scatter(r, 85, S, S, (q) => U(q, 13.5, 17), 1.5, 18).map((o) => ({ ...o, size: o.r * 2, seed: (r() * 1e9) | 0 })) };
      if (k === "zno") return { o: Array.from({ length: 150 }, () => { const d = U(r, 0.07, 0.15); return { x: U(r, 0, S), y: U(r, 0, S), r: 1.3, d, size: d * 1000, L: U(r, 0.6, 2.1), a: U(r, 0, TAU), up: r() < 0.3 }; }) };
      const pts = []; for (let i = 0; i < 330; i++) pts.push([U(r, 0, S), U(r, 0, S)]); return { o: voronoi(pts, S, S).map((c) => ({ ...c, size: Math.sqrt(4 * polyArea(c.poly) / Math.PI), inc: r() < 0.35 })) }; },
    draw(c, V, D) { const k = X.p.sample;
      if (k === "pol") K.wrap(c, V, D.o, (o) => { const rr = rng(o.seed), g = c.createRadialGradient(o.x - o.r * 0.25, o.y - o.r * 0.25, o.r * 0.1, o.x, o.y, o.r); g.addColorStop(0, "#8a8a8a"); g.addColorStop(0.75, "#6a6a6a"); g.addColorStop(1, "#e8e8e8");
        c.beginPath(); c.arc(o.x, o.y, o.r, 0, TAU); c.fillStyle = g; c.fill();
        if (V.k > 0.5) for (let i = 0; i < 70; i++) { const a = U(rr, 0, TAU), d = Math.sqrt(rr()) * 1.08, sx = o.x + Math.cos(a) * o.r * d, sy = o.y + Math.sin(a) * o.r * d, L0 = 1.6 * (0.5 + d * 0.9); c.beginPath(); c.moveTo(sx - Math.sin(a) * 0.55, sy + Math.cos(a) * 0.55); c.lineTo(sx + Math.cos(a) * L0 * d, sy + Math.sin(a) * L0 * d - (1 - d) * 1.2); c.lineTo(sx + Math.sin(a) * 0.55, sy - Math.cos(a) * 0.55); c.closePath(); c.fillStyle = d > 0.85 ? "#f4f4f4" : "#b9b9b9"; c.fill(); if (V.k > 6) { c.beginPath(); c.arc(sx + 0.9, sy + 0.6, 0.16, 0, TAU); c.fillStyle = "#333"; c.fill(); } } });
      else if (k === "zno") K.wrap(c, V, D.o, (o) => { c.save(); c.translate(o.x, o.y); c.rotate(o.a);
        if (o.up) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; i ? c.lineTo(Math.cos(a) * o.d * 0.6, Math.sin(a) * o.d * 0.6) : c.moveTo(o.d * 0.6, 0); } c.closePath(); c.fillStyle = "#d6d6d6"; c.fill(); c.lineWidth = o.d * 0.12; c.strokeStyle = "#fafafa"; c.stroke(); }
        else { const g = c.createLinearGradient(0, -o.d / 2, 0, o.d / 2); g.addColorStop(0, "#f2f2f2"); g.addColorStop(0.35, "#8f8f8f"); g.addColorStop(0.7, "#6f6f6f"); g.addColorStop(1, "#c8c8c8"); c.fillStyle = g; c.fillRect(-o.L / 2, -o.d / 2, o.L, o.d); c.fillStyle = "#e9e9e9"; c.beginPath(); c.ellipse(o.L / 2, 0, o.d * 0.2, o.d / 2, 0, 0, TAU); c.fill(); }
        c.restore(); });
      else K.wrap(c, V, D.o, (o) => { const g = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r); g.addColorStop(0, "#1c1c1c"); g.addColorStop(0.6, "#555"); g.addColorStop(1, "#a8a8a8"); polyPath(c, o.poly, true); c.fillStyle = g; c.fill(); c.lineWidth = Math.max(0.18, V.px * 0.9); c.strokeStyle = "#f1f1f1"; c.stroke(); if (o.inc && V.k > 3) { c.beginPath(); c.arc(o.x, o.y, o.size * 0.1, 0, TAU); c.fillStyle = "#bdbdbd"; c.fill(); } });
    } };
  const show = () => { const st = stat(meas), s = SM[X.p.sample]; if (st.n >= 10) { X.result(`n = ${st.n}: ${s[2]} <b>${st.m >= 10 ? f0(st.m) : f1(st.m)} ± ${st.sd >= 10 ? f0(st.sd) : f1(st.sd)} ${s[3]}</b>. ${X.p.sample === "pol" ? "Өргөст (echinate) экзинтэй бөмбөрцөг тоос — Asteraceae-ийн онцлог; өргөсний урт ~1.5–3 мкм." : X.p.sample === "zno" ? "Зургаан талт призм хэлбэрийн вюрцит ZnO саваа — c тэнхлэгийн дагуу ургасан; ирмэг тод харагдах нь хоёрдогч электроны «ирмэгийн эффект»." : "Бөөрөнхий хонхрууд — бичил хоосон зай үүсэж нийлэх замаар явагдсан уян (хэврэг биш) хугарал; хонхрын ёроолд нэгдэл (включение) харагдана."}`); X.step(5); } };
  return {
    title: "РЭМ: гадаргуугийн бичил бүтэц", inst: "sem", world, regenOn: ["sample"], round: false, dark: true, scan: true, noLight: true,
    objs: [["×100", 100, 1200, 60], ["×500", 500, 240, 20], ["×2 000", 2000, 60, 8], ["×10 000", 10000, 12, 2.5], ["×50 000", 50000, 2.4, 1.2]], obj0: 2, objName: "Томруулалт", objLabel: (o) => o[0],
    center: (f) => { const L0 = K.data?.o; if (!L0?.length) return [world.tw / 2, world.th / 2]; const o = L0[(f * 7) % L0.length]; return [o.x + world.tw * 0.012, o.y + world.tw * 0.008]; }, focusName: "Фокус (ажлын зай WD)", ovTitle: "РЭМ — хоёрдогч электроны (SE) дүрс", monLabel: "SE дүрс", monTitle: "РЭМ 15 кВ · SE",
    scanTime: () => +X.p.spd, grain: () => (+X.p.spd < 1 ? 0.3 : +X.p.spd < 3 ? 0.14 : 0.05),
    goal: "Растр электрон микроскопоор ×100–×50 000 томруулалтад гадаргуугийн бичил бүтцийг ажиглаж, онцлог хэмжээг хэмжих; скан хурд ба дүрсний чанарын хамаарлыг судлах.",
    kit: ["Растр электрон микроскоп (W катод, 15 кВ, SE детектор)", "Хөнгөн цагаан суурь (stub), нүүрстөрөгчийн тууз", "Алтаар бүрэх төхөөрөмж (sputter coater)", "Турбомолекул вакуум насос", "Дээж: цэцгийн тоос, ZnO нано саваа, гангийн хугарал"],
    theory: "<p>Нарийн фокуслагдсан электрон цацраг гадаргууг мөр мөрөөр скан хийж, цэг бүрээс гарах <b>хоёрдогч электрон (SE)</b>-ыг Эверхарт-Торнли детектор бүртгэнэ. Ирмэг, налуу гадаргуугаас SE их гардаг тул тод (<b>ирмэгийн эффект</b>) — гурван хэмжээст мэт дүрс.</p><p><b>M = дэлгэцийн өргөн / скан хийсэн өргөн</b> (120 мм дэлгэц, ×10 000 → 12 мкм). Ялгах чадвар 3–5 нм, фокусын гүн оптик микроскопоос ~300 дахин их.</p><p>Удаан скан → дохио/шуугианы харьцаа өндөр; дамжуулдаггүй дээжийг Au/C-ээр бүрнэ (цэнэг хуримтлалаас сэргийлнэ).</p>",
    safety: "Өндөр хүчдэл, вакуум — камерыг зөвхөн агааржуулсны дараа нээнэ. Нано нунтагтай маск, бээлийтэй ажиллана.",
    steps: ["Дээжийг сууринд нааж 10 нм алтаар бүрээд камерт хийж вакуумжуулна (бэлэн)", "×100–×500-д сонирхсон хэсгийг олно", "Томруулалтыг нэмж, фокусыг тааруулна", "Скан хурдыг удаашруулж шуугианыг бууруулна", "«Хэмжих» товчоор онцлог хэмжээг хэмжинэ (≥10)", "Бүтцийн онцлогийг тайлбарлаж дүгнэнэ"],
    objStep: 2, focusStep: 2, fieldStep: false,
    params: [{ k: "sample", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "pol" }, { k: "spd", n: "Скан хурд", opts: [[0.6, "Хурдан (TV, 0.6 с/кадр)"], [2, "Дунд (2 с/кадр)"], [5, "Удаан (5 с/кадр)"]], v: 2 }],
    actions: [{ k: "meas", n: "Хэмжих", icon: "plus", pri: true }],
    chart: { x: "Хэмжилт №", y: "Хэмжээ", type: "scatter" }, cols: ["Талбай", "Хэмжигдэхүүн", "Утга", "Нэгж"],
    stains: [], slides: false, lamp: false,
    bench3d() { const sp = X.device({ w: 1.5, h: 1.2, d: 1.3, color: "#e2e8f0", label: "Sputter", screen: { w: 0.8, h: 0.28, y: 0.95, init: "Au 10 нм" } }); X.add(sp.g, 2.3, 0, 1.6, -0.3); X.tag(sp.g, "Алтаар бүрэх төхөөрөмж (sputter coater)"); for (let i = 0; i < 3; i++) { const st = X.cyl(0.13, 0.13, 0.1, "#d4af37", { m: 0.9, r: 0.3 }); X.add(st, 0.9 + i * 0.4, 0, 2.2); X.tag(st, "Дээжийн суурь (stub)"); } },
    bg: () => X.p.sample === "frac" ? "#444" : "#262626", magText: (V) => `15 кВ · WD 10 мм · ${V.o[0]}`,
    reset() { meas = []; },
    onParam(k) { if (k === "sample") { meas = []; X.plotClear(); X.result(null); } if (k === "spd") X.step(3); },
    onAction(k) {
      if (k !== "meas") return; if (K.sharp() < 55) { X.note("Дүрс бүдэг — фокусыг тааруулна уу", true); return; } const s = SM[X.p.sample], g = K.geom(), L0 = [];
      K.each(K.data.o, (o, x, y) => L0.push([Math.hypot(x - g.cx, y - g.cy), o]), 1.1); L0.sort((a, b) => a[0] - b[0]);
      const szPx = L0.length ? (X.p.sample === "zno" ? L0[0][1].d : L0[0][1].size) * g.k : 0;
      if (!L0.length || szPx < 5) { X.note("Хэмжих биет хэт жижиг эсвэл талбайд алга — томруулалтаа тохируулна уу", true); return; }
      for (const [, o] of L0.slice(0, 4)) { const v = o.size * (1 + X.noise(0.03)); meas.push(v); X.row([K.field + 1, s[2], +v.toFixed(v < 10 ? 2 : 1), s[3]]); X.plot(0, meas.length, +v.toFixed(2)); } X.step(4); show();
    },
    rec() { const st = stat(meas); if (!st.n) { X.note("Эхлээд «Хэмжих»", true); return; } X.row(["Дундаж", SM[X.p.sample][2], +st.m.toFixed(2), SM[X.p.sample][3]]); show(); },
    read: () => { const st = stat(meas); return [["Хүчдэл / детектор", "15 кВ · SE"], ["Хурц байдал", K.sharp(), "%"], ["Хэмжилт", st.n], ["Дундаж", st.n ? (st.m < 10 ? f1(st.m) : f0(st.m)) : "—", st.n ? SM[X.p.sample][3] : ""]]; },
    snap: () => ({ m: meas }), load(s) { if (s?.m) meas = s.m; },
  };
};

/* ======================= afm — атомын хүчний микроскоп ======================= */
MODES.afm = (K, X) => {
  const T = X.T, N = 96, SM = { si: ["Өнгөлсөн Si хавтан"], film: ["Au нимгэн хальс (ууршуулж суулгасан)"], grat: ["Калибрын тор (алхам 3 мкм, 100 нм)"] };
  let Z = new Float32Array(N * N), li = 0, scanning = false, done = false, res = null, mesh = null, geo = null, img = null, ictx = null, zmin = 0, zmax = 1, last = null;
  const height = (x, y) => { const n1 = vnoise(K.seed + 11), k = X.p.sample;
    if (k === "si") return 0.9 * (fbm(n1, x * 14, y * 14, 4) - 0.47);
    if (k === "film") return 26 * fbm(n1, x * 4, y * 4, 3) + 4 * fbm(n1, x * 15 + 9, y * 15, 2);
    const u = ((x % 3) + 3) % 3, e = 0.08; return 100 * clamp(Math.min(u, 1.5 - u) / e + 0.5, 0, 1) * (u < 1.5 ? 1 : 0) + 100 * clamp((u - 3 + e / 2) / e, 0, 1) + 2.5 * (fbm(n1, x * 30, y * 30, 3) - 0.47); };
  const hot = (t) => [clamp(t * 2.6, 0, 1), clamp(t * 2.6 - 0.85, 0, 1), clamp(t * 3.2 - 2.2, 0, 1)];
  function start() { const sz = +X.p.size, r = rng(K.seed + K.field * 13 + 3), ox = U(r, 0, 50), oy = U(r, 0, 50), ns = (+X.p.rate / 4) * 0.012; zmin = 1e9; zmax = -1e9;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const z = height(ox + i / (N - 1) * sz, oy + j / (N - 1) * sz); Z[j * N + i] = z; zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
    const rg = zmax - zmin || 1; for (let i = 0; i < N * N; i++) Z[i] += X.noise(ns * rg);
    li = 0; scanning = true; done = false; res = null; ictx.fillStyle = "#000"; ictx.fillRect(0, 0, N, N); const p = geo.attributes.position; for (let i = 0; i < N * N; i++) p.setZ(i, 0); p.needsUpdate = true; X.act("scan", { n: "Зогсоох", icon: "stop", on: true }); X.step(2); }
  function paintRows(a, b) { const rg = zmax - zmin || 1, id = ictx.createImageData(N, b - a), p = geo.attributes.position, col = geo.attributes.color, cc = new T.Color();
    for (let j = a; j < b; j++) for (let i = 0; i < N; i++) { const t = clamp((Z[j * N + i] - zmin) / rg, 0, 1), [r0, g0, b0] = hot(0.08 + 0.92 * t), q = ((j - a) * N + i) * 4; id.data[q] = r0 * 255; id.data[q + 1] = g0 * 255; id.data[q + 2] = b0 * 255; id.data[q + 3] = 255;
      const vi = j * N + i; p.setZ(vi, t * 0.32); cc.setRGB(r0, g0, b0).convertSRGBToLinear(); col.setXYZ(vi, cc.r, cc.g, cc.b); }
    ictx.putImageData(id, 0, a); p.needsUpdate = true; col.needsUpdate = true; }
  function finish() { scanning = false; done = true; let m = 0; for (let i = 0; i < N * N; i++) m += Z[i]; m /= N * N; let ra = 0, rq = 0, lo = 1e9, hi = -1e9; for (let i = 0; i < N * N; i++) { const d = Z[i] - m; ra += Math.abs(d); rq += d * d; lo = Math.min(lo, d); hi = Math.max(hi, d); }
    res = { ra: ra / (N * N), rq: Math.sqrt(rq / (N * N)), pv: hi - lo }; geo.computeVertexNormals(); X.act("scan", { n: "Скан эхлүүлэх", icon: "play", on: false }); X.step(3);
    const k = X.p.sample; X.result(`${SM[k][0]}, ${X.p.size} × ${X.p.size} мкм: <b>R<sub>a</sub> = ${res.ra.toFixed(res.ra < 1 ? 3 : 2)} нм</b>, <b>R<sub>q</sub> (RMS) = ${res.rq.toFixed(res.rq < 1 ? 3 : 2)} нм</b>, оргил–хонхор ${res.pv.toFixed(1)} нм. ${k === "si" ? "Атомын түвшинд гөлгөр гадаргуу (R_q < 0.5 нм) — хагас дамжуулагчийн хавтангийн шаардлага." : k === "film" ? "Мөхлөгт бүтэцтэй поликристалл хальс; мөхлөгийн хэмжээ ~200–300 нм." : "Тэгш өнцөгт шат: өндөр ≈ 100 нм, алхам 3 мкм — сканерын X, Y, Z тэнхлэгийн калибровкод ашиглана."}`); X.step(5); profile(); }
  function profile() { const j = clamp(Math.ceil(li) - 1, 0, N - 1), sz = +X.p.size, pts = []; for (let i = 0; i < N; i++) pts.push([+(i / (N - 1) * sz).toFixed(3), +Z[j * N + i].toFixed(3)]); X.plotSet(0, pts); }
  return {
    title: "АХМ: гадаргуугийн 3D зураглал, барзгар", inst: "afm", round: false, dark: true, noObj: true, noFocus: true, noLight: true, noHud: true, objs: [["скан", 1, 1, 1]], center: () => [0.5, 0.5],
    ovTitle: "АХМ — өндрийн зураглал", monLabel: "Өндрийн зураглал", monTitle: "АХМ · tapping горим", lamp: false, slides: false,
    paint(c) { c.imageSmoothingEnabled = false; if (img) c.drawImage(img, 0, 0, 1, 1); },
    hud(c) { const sz = +X.p.size, L0 = niceLen(sz * 0.3); c.fillStyle = "rgba(0,0,0,.55)"; c.fillRect(8, 276, L0 / sz * 300 + 60, 18); c.fillStyle = "#fff"; c.fillRect(12, 286, L0 / sz * 300, 3); c.font = K.FONT(11, 800); c.textAlign = "left"; c.fillText(`${L0} мкм`, L0 / sz * 300 + 18, 290);
      for (let i = 0; i < 60; i++) { const [r0, g0, b0] = hot(0.08 + 0.92 * (1 - i / 60)); c.fillStyle = `rgb(${r0 * 255 | 0},${g0 * 255 | 0},${b0 * 255 | 0})`; c.fillRect(284, 20 + i * 2, 9, 2); }
      c.fillStyle = "#fff"; c.textAlign = "right"; c.fillText(`${(zmax - zmin).toFixed(zmax - zmin < 5 ? 2 : 0)} нм`, 280, 28); c.fillText("0", 280, 140);
      if (scanning) { c.fillStyle = "rgba(125,255,178,.8)"; c.fillRect(0, li / N * 300, 300, 1.5); } },
    goal: "Атомын хүчний микроскопоор гадаргууг скан хийж 3D өндрийн зураглал гаргаж, барзгарын үзүүлэлт R<sub>a</sub>, R<sub>q</sub>-г тодорхойлох; скан хэмжээ ба хурдны нөлөөг судлах.",
    kit: ["Атомын хүчний микроскоп (tapping горим)", "Si кантилевер (k ≈ 40 Н/м, f₀ ≈ 300 кГц, үзүүрийн радиус < 10 нм)", "Чичиргээ тусгаарлах ширээ", "Лазер, 4 хэсэгтэй фотодиод, пьезо сканер", "Дээж: Si хавтан, Au хальс, калибрын тор"],
    theory: "<p>Хурц үзүүртэй кантилевер гадаргуутай харилцан үйлчилж (Ван-дер-Ваальсын хүч, F = −k·Δz) хазайна; лазерын ойлт фотодиодоор хазайлтыг бүртгэж, эргэх холбоо пьезо сканерын өндрийг тохируулна → z(x, y).</p><p><b>R<sub>a</sub> = (1/N)·Σ|z<sub>i</sub> − z̄|</b>, <b>R<sub>q</sub> = √((1/N)·Σ(z<sub>i</sub> − z̄)²)</b>. Гауссын тархалттай гадаргууд R<sub>q</sub> ≈ 1.25·R<sub>a</sub>.</p><p>Босоо ялгах чадвар ~0.1 нм, хэвтээ нь үзүүрийн радиусаар хязгаарлагдана. Хурдан скан — эргэх холбоо гүйцэхгүй, шуугиан ихэснэ.</p>",
    safety: "Кантилевер маш эмзэг — хямсаагаар ирмэгээс нь барина. Лазерын (II анги) цацрагийг нүд рүү ойлгохгүй.",
    steps: ["Дээжийг суурь дээр байрлуулж, кантилеверийг ойртуулна (бэлэн)", "Дээж, скан хэмжээ, хурдыг сонгоно", "«Скан эхлүүлэх» дарж зураглал мөр мөрөөр үүсэхийг ажиглана", "Скан дуусахад R<sub>a</sub>, R<sub>q</sub> тооцогдоно", "«Бүртгэх» дарж, өөр дээж/хэмжээгээр давтана", "Гадаргуунуудын барзгарыг харьцуулж дүгнэнэ"],
    params: [{ k: "sample", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "film" }, { k: "size", n: "Скан хэмжээ", opts: [[1, "1 × 1 мкм"], [5, "5 × 5 мкм"], [20, "20 × 20 мкм"]], v: 5 }, { k: "rate", n: "Скан хурд", opts: [[4, "4 мөр/с (нарийн)"], [16, "16 мөр/с"], [48, "48 мөр/с (хурдан)"]], v: 16 }],
    actions: [{ k: "scan", n: "Скан эхлүүлэх", icon: "play", pri: true }],
    chart: { x: "x, мкм", y: "Өндөр z, нм", type: "line" }, cols: ["Дээж", "Скан, мкм", "Rₐ, нм", "R_q, нм", "Оргил–хонхор, нм"],
    view: { pos: [2.6, 6.2, 12.5], target: [0.9, 1.6, 0] },
    bench3d(B) { geo = new T.PlaneGeometry(3, 3, N - 1, N - 1); geo.setAttribute("color", new T.BufferAttribute(new Float32Array(N * N * 3).fill(0.02), 3));
      mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.1, side: T.DoubleSide })); mesh.rotation.x = -Math.PI / 2; X.add(mesh, 2.6, 0.62, 1.1); X.tag(mesh, "3D өндрийн зураглал (босоо тэнхлэг томруулсан)");
      X.add(X.rbox(3.3, 0.6, 3.3, 0.08, "#1f2937", { r: 0.5 }), 2.6, 0, 1.1); X.label("3D гадаргуу", [2.6, 1.6, 1.1]);
      const ct = X.device({ w: 2.0, h: 1.3, d: 1.5, color: "#e2e8f0", label: "Контроллер", screen: { w: 1.3, h: 0.4, y: 0.98 }, knobs: [[-0.6, 0.35], [0.6, 0.35]] }); X.add(ct.g, -4.6, 0, -1.2, 0.35); X.tag(ct.g, "АХМ контроллер (эргэх холбоо, пьезо хөтлөгч)"); B.ct = ct;
      img = document.createElement("canvas"); img.width = img.height = N; ictx = img.getContext("2d"); ictx.fillStyle = "#000"; ictx.fillRect(0, 0, N, N); },
    bg: () => "#000",
    reset() { scanning = false; done = false; res = null; li = 0; zmin = 0; zmax = 1; last = null; if (ictx) { ictx.fillStyle = "#000"; ictx.fillRect(0, 0, N, N); } X.act("scan", { n: "Скан эхлүүлэх", icon: "play", on: false }); X.step(1); },
    onParam() { if (scanning) { scanning = false; X.act("scan", { n: "Скан эхлүүлэх", icon: "play", on: false }); } },
    onField() { if (!scanning) start(); },
    onAction(k) { if (k !== "scan") return; if (scanning) { scanning = false; X.act("scan", { n: "Скан эхлүүлэх", icon: "play", on: false }); } else start(); },
    rec() { if (!res) { X.note("Эхлээд сканыг дуусгана уу", true); return; } X.row([SM[X.p.sample][0].split(" (")[0], +X.p.size, +res.ra.toFixed(3), +res.rq.toFixed(3), +res.pv.toFixed(2)]); X.step(4); },
    tick(dt, t) { if (scanning) { const a = Math.floor(li); li = Math.min(N, li + dt * +X.p.rate); const b = Math.floor(li); if (b > a) { paintRows(a, b); if (t - (last || 0) > 0.3) { last = t; profile(); } K.dirty = true; } if (li >= N) finish(); }
      const B = K.B; if (B.tip) B.tip.position.x = scanning ? Math.sin(t * 9) * 0.12 : 0; if (B.ct && (B.ctS !== (scanning ? Math.floor(li) : -1))) { B.ctS = scanning ? Math.floor(li) : -1; B.ct.scr.set(scanning ? [`мөр ${Math.floor(li)}/${N}`] : [done ? "Дууссан" : "Бэлэн"]); } },
    read: () => [["Скан", scanning ? `${Math.floor(li / N * 100)}%` : done ? "дууссан" : "бэлэн"], ["Rₐ", res ? res.ra.toFixed(res.ra < 1 ? 3 : 2) : "—", res ? "нм" : ""], ["R_q", res ? res.rq.toFixed(res.rq < 1 ? 3 : 2) : "—", res ? "нм" : ""], ["Оргил–хонхор", res ? res.pv.toFixed(1) : "—", res ? "нм" : ""]],
    monLines: () => [SM[X.p.sample][0].slice(0, 22), `${X.p.size} × ${X.p.size} мкм`, res ? `Ra ${res.ra.toFixed(2)} нм` : "скан хийгдээгүй"],
    busy: () => scanning, snap: () => ({ r: res, d: done }), load(s) { if (s?.r) res = s.r; },
  };
};

/* ======================= metal — металлын бичил бүтэц, мөхлөгийн хэмжээ ======================= */
MODES.metal = (K, X) => {
  const SM = { c10: ["Ган 10 (0.10% C)", 0.13], c45: ["Ган 45 (0.45% C)", 0.58], c80: ["Ган У8 (0.80% C)", 1] }, HT = { norm: ["Нормалчилсан (агаарт хөргөсөн)", 250], ann: ["Зөөллөсөн (зууханд удаан хөргөсөн)", 75] };
  let etched = false, Gs = [], Ps = [], lines = null;
  const S = 400;
  const world = { tw: S, th: S,
    gen(r) { const n = HT[X.p.ht][1], pts = []; for (let i = 0; i < n; i++) pts.push([U(r, 0, S), U(r, 0, S)]); const fp = SM[X.p.steel][1];
      const cells = voronoi(pts, S, S).map((c) => ({ ...c, pe: r() < fp, a: U(r, 0, Math.PI), tone: U(r, 0, 1), sp: U(r, 0.9, 1.6) })); return { cells, pts, inc: Array.from({ length: 14 }, () => ({ x: U(r, 0, S), y: U(r, 0, S), r: U(r, 0.8, 2.4) })) }; },
    draw(c, V, D) {
      if (etched) K.wrap(c, V, D.cells, (o) => { polyPath(c, o.poly, false); c.fillStyle = o.pe ? mix("#5b4a3a", "#7a6650", o.tone) : mix("#efe9da", "#d9d2c0", o.tone); c.fill();
        if (o.pe && V.k > 1.4) { c.save(); c.clip(); c.translate(o.x, o.y); c.rotate(o.a); c.strokeStyle = "rgba(235,225,205,.6)"; c.lineWidth = o.sp * 0.4; c.beginPath(); for (let y = -o.r; y < o.r; y += o.sp) { c.moveTo(-o.r, y); c.lineTo(o.r, y); } c.stroke(); c.restore(); polyPath(c, o.poly, false); }
        c.lineWidth = Math.max(0.7, V.px * 0.8); c.strokeStyle = "rgba(40,32,24,.85)"; c.stroke(); });
      K.wrap(c, V, D.inc, (o) => { c.beginPath(); c.ellipse(o.x, o.y, o.r * 1.8, o.r * 0.7, 0.3, 0, TAU); c.fillStyle = "rgba(60,60,65,.85)"; c.fill(); });
    } };
  const grainAt = (x, y) => { x = ((x % S) + S) % S; y = ((y % S) + S) % S; let b = 0, bd = 1e9; const P = K.data.pts; for (let i = 0; i < P.length; i++) { let dx = P[i][0] - x, dy = P[i][1] - y; dx -= S * Math.round(dx / S); dy -= S * Math.round(dy / S); const d = dx * dx + dy * dy; if (d < bd) { bd = d; b = i; } } return b; };
  const show = () => { if (Gs.length >= 3) { const g = stat(Gs), p = stat(Ps), l = 10 ** ((g.m + 3.298) / -6.6457) * 1000, fp = p.m / 100;
    X.result(`${Gs.length} талбай: ASTM мөхлөгийн дугаар <b>G = ${f1(g.m)} ± ${f1(g.sd)}</b> (дундаж огтлолын урт ℓ ≈ ${f1(l)} мкм). Перлитийн эзлэх хувь ${f0(p.m)}% → нүүрстөрөгч ≈ <b>${(fp * 0.77).toFixed(2)}% C</b> (${fp > 0.95 ? "эвтектоид ган — бүхэлдээ перлит" : fp > 0.4 ? "дунд нүүрстөрөгчит ган — феррит + перлит" : "бага нүүрстөрөгчит ган — голчлон феррит"}). ${X.p.ht === "norm" ? "Нормалчлалаар мөхлөг жижгэрч, бат бөх (Холл–Петч: σ = σ₀ + k/√d) нэмэгдсэн." : "Удаан хөргөлтөөр мөхлөг томорч, ган зөөлөн, уян болсон."}`); X.step(5); } };
  return {
    title: "Гангийн бичил бүтэц: феррит, перлит, мөхлөгийн хэмжээ", inst: "metal", world, regenOn: ["steel", "ht"], obj0: 2, zoom: true, lightOpt: 70, light0: 70,
    goal: "Өнгөлж, ниталаар сийлсэн гангийн бичил бүтцээс феррит ба перлитийг ялгаж, огтлолын аргаар ASTM мөхлөгийн дугаар, перлитийн хувиар нүүрстөрөгчийн агууламжийг тодорхойлох.",
    kit: ["Металлографийн (тусгах гэрлийн) микроскоп", "Гангийн дээж (бакелит хэвэнд)", "Зүлгүүрийн цаас P240–P2000, алмазан зуурмаг 1 мкм", "Нитал 2% (HNO₃ + этанол)", "Спирт, хатаагч", "Шугаман сүлжээтэй окуляр"],
    theory: "<p><b>Феррит</b> (α-Fe, ≤0.02% C) — цайвар, зөөлөн; <b>перлит</b> — феррит ба цементит (Fe₃C)-ийн ээлжилсэн хавтан, 0.77% C, сийлсний дараа бараан судалтай. Хөшүүргийн дүрэм: перлитийн хувь ≈ C / 0.77.</p><p><b>Огтлолын арга (ASTM E112)</b>: ℓ = L / N (L — шугамын нийт бодит урт, N — мөхлөгийн хилтэй огтлолцсон тоо); <b>G = −6.6457·lg ℓ(мм) − 3.298</b>. G их байх тусам мөхлөг жижиг.</p><p>Холл–Петч: σ<sub>у</sub> = σ₀ + k·d<sup>−1/2</sup>.</p>",
    safety: "Нитал (азотын хүчил + спирт) идэмхий, шатамхай — татах шүүгээнд, бээлий, нүдний шилтэй. 5%-аас их HNO₃-тай хольцыг хадгалахгүй.",
    steps: ["Дээжийг зүлгэж, алмазан зуурмагаар толь шиг өнгөлнө (бэлэн)", "Сийлээгүй гадаргууг харна (зөвхөн металл биш нэгдлүүд харагдана)", "«Нитал сийлэх» дарж 5–10 с сийлээд угааж хатаана", "40× объективоор феррит (цайвар), перлит (бараан)-ыг ялгана", "«Огтлолцол тоолох» товчоор 3-аас доошгүй талбайд тоолно", "G дугаар, нүүрстөрөгчийн агууламжийг тооцоолно"],
    objStep: 3, focusStep: 3, fieldStep: false,
    params: [{ k: "steel", n: "Ган", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "c45" }, { k: "ht", n: "Дулааны боловсруулалт", opts: Object.entries(HT).map(([k, v]) => [k, v[0]]), v: "norm" }],
    actions: [{ k: "etch", n: "Нитал сийлэх", icon: "drop" }, { k: "count", n: "Огтлолцол тоолох", icon: "plus", pri: true }],
    chart: { x: "Талбай №", y: "ASTM G", type: "both" }, cols: ["Талбай", "Огтлолцол N", "ℓ, мкм", "G", "Перлит, %"],
    stains: [["Нитал 2%", "#a16207"], ["Этанол", "#94a3b8"]], slides: false, scopeLabel: "Металлографийн микроскоп",
    bench3d() { const pol = X.cyl(0.9, 0.95, 0.5, "#cbd5e1", { m: 0.5, r: 0.35 }); X.add(pol, -3.0, 0, 1.4); const dk = X.cyl(0.75, 0.75, 0.06, "#1f2937"); X.add(dk, -3.0, 0.5, 1.4); X.anim((dt) => (dk.rotation.y += dt * 6)); X.tag(pol, "Өнгөлгөөний машин (эргэдэг диск)");
      for (let i = 0; i < 3; i++) { const p = X.cyl(0.22, 0.22, 0.25, "#111827", { r: 0.5 }); X.add(p, 2.6 + i * 0.55, 0, 2.1); X.add(X.cyl(0.14, 0.14, 0.02, "#d1d5db", { m: 0.95, r: 0.12 }), 2.6 + i * 0.55, 0.25, 2.1); X.tag(p, "Өнгөлсөн дээж"); } },
    bg: () => etched ? "#e6e0d0" : "#f4f2ec",
    hud(c, V) { if (!lines) return; c.strokeStyle = "rgba(220,38,38,.85)"; c.lineWidth = 1; for (const y of [0.3, 0.5, 0.7]) { c.beginPath(); c.moveTo(30, y * 300); c.lineTo(270, y * 300); c.stroke(); } },
    reset() { etched = false; Gs = []; Ps = []; lines = null; X.act("etch", { disabled: false }); X.step(1); },
    onParam(k) { if (k === "steel" || k === "ht") { Gs = []; Ps = []; lines = null; K.counted.clear(); X.plotClear(); X.result(null); } },
    onField() { lines = null; },
    onAction(k) {
      if (k === "etch") { if (etched) return; etched = true; K.drip("#a16207"); X.act("etch", { disabled: true }); X.step(2); K.inval(); return; }
      if (k !== "count") return; if (!etched) { X.note("Сийлээгүй гадаргууд мөхлөгийн хил харагдахгүй — эхлээд ниталаар сийлнэ", true); return; }
      if ((X.p.obj ?? 0) < 1 || K.sharp() < 55) { X.note("10×-аас дээш объектив сонгож, фокуслана уу", true); return; } if (!K.markField()) return;
      const g = K.geom(), Ln = 0.8 * g.fov; let n = 0, pe = 0, tot = 0; for (const fy of [-0.2, 0, 0.2]) { let prev = -1; for (let i = 0; i <= 260; i++) { const id = grainAt(g.cx - Ln / 2 + Ln * i / 260, g.cy + fy * g.fov); if (prev >= 0 && id !== prev) n++; prev = id; tot++; if (K.data.cells[id].pe) pe++; } }
      n = K.mis(n); const l = 3 * Ln / Math.max(1, n), G0 = -6.6457 * Math.log10(l / 1000) - 3.298, pp = pct(pe, tot) + X.noise(1.5); Gs.push(G0); Ps.push(clamp(pp, 0, 100)); lines = true;
      X.row([K.field + 1, n, +l.toFixed(1), +G0.toFixed(1), +clamp(pp, 0, 100).toFixed(0)]); X.plot(0, Gs.length, +G0.toFixed(2)); X.step(3); X.step(4); show();
    },
    rec() { if (!Gs.length) { X.note("Эхлээд «Огтлолцол тоолох»", true); return; } const g = stat(Gs); X.row(["Дундаж", "—", +(10 ** ((g.m + 3.298) / -6.6457) * 1000).toFixed(1), +g.m.toFixed(1), +stat(Ps).m.toFixed(0)]); show(); },
    read: () => [["Гадаргуу", etched ? "сийлсэн (нитал)" : "өнгөлсөн"], ["ASTM G", Gs.length ? f1(stat(Gs).m) : "—"], ["Перлит", Ps.length ? f0(stat(Ps).m) : "—", "%"]],
    snap: () => ({ e: etched, g: Gs, p: Ps }), load(s) { if (!s) return; etched = !!s.e; Gs = s.g || []; Ps = s.p || []; X.act("etch", { disabled: etched }); K.inval(); },
  };
};

/* ======================= поляризацын микроскопын нийтлэг хэсэг (crystal, rock) ======================= */
function polCore(K, X) {
  const P = { ang: 0, rot: false };
  K.xpl = true;
  P.th = () => P.ang * Math.PI / 180;
  P.amp = (phi) => Math.sin(2 * (phi + P.th())) ** 2;
  P.actions = [{ k: "xpl", n: "Анализатор: XPL", icon: "eye" }, { k: "rot", n: "Ширээ эргүүлэх", hold: true, icon: "reset" }];
  P.onAction = (k, down) => { if (k === "xpl") { K.xpl = !K.xpl; X.act("xpl", { n: K.xpl ? "Анализатор: XPL" : "Анализатор: PPL", on: K.xpl }); K.inval(); return true; } if (k === "rot") { P.rot = !!down; return true; } return false; };
  P.tick = (dt) => { if (P.rot) { P.ang = (P.ang + dt * 30) % 360; K.inval(); } };
  P.reset = () => { P.ang = 0; P.rot = false; K.xpl = true; X.act("xpl", { n: "Анализатор: XPL", on: true }); };
  P.site = (pts, S, x, y) => { x = ((x % S) + S) % S; y = ((y % S) + S) % S; let b = 0, bd = 1e18; for (let i = 0; i < pts.length; i++) { let dx = pts[i].x - x, dy = pts[i].y - y; dx -= S * Math.round(dx / S); dy -= S * Math.round(dy / S); const d = dx * dx + dy * dy; if (d < bd) { bd = d; b = i; } } return pts[b]; };
  return P;
}

/* ======================= crystal — талст, хоёрдмол хугарал ======================= */
MODES.crystal = (K, X) => {
  const P = polCore(K, X), S = 800;
  const SM = { asc: ["Аскорбины хүчил (витамин C)", 0.09, 1], urea: ["Мочевин (карбамид)", 0.12, 5], nacl: ["Хоолны давс NaCl (куб)", 0, 1] };
  let pts = [];
  const world = { tw: S, th: S,
    gen(r) { const s = SM[X.p.sample], q = []; for (let i = 0; i < (s[2] > 1 ? 130 : 150); i++) q.push([U(r, 0, S / s[2]), U(r, 0, S)]);
      const cells = voronoi(q, S / s[2], S).map((c) => ({ x: c.x * s[2], y: c.y, r: c.r * s[2], poly: c.poly.map(([x, y]) => [x * s[2], y]), phi: s[2] > 1 ? U(r, -0.12, 0.12) : U(r, 0, Math.PI), d: U(r, 2, 11), tone: U(r, 0, 1) }));
      for (const c of cells) c.G = c.d * 1000 * s[1]; return { cells }; },
    draw(c, V, D) { K.wrap(c, V, D.cells, (o) => { polyPath(c, shrink(o.poly, o.x, o.y, 0.985), false);
      c.fillStyle = K.xpl ? mlColor(o.G, P.amp(o.phi)) : mix("#f3f1ea", "#e3dfd2", o.tone); c.fill(); c.lineWidth = Math.max(0.8, V.px * 0.7); c.strokeStyle = K.xpl ? "rgba(0,0,0,.9)" : "rgba(110,105,90,.7)"; c.stroke(); }); } };
  const center = () => { const g = K.geom(); return P.site(K.data.cells, S, g.cx, g.cy); };
  const show = () => { const s = SM[X.p.sample], o = center(); if (pts.length >= 8) { const lo = pts.reduce((a, b) => (b[1] < a[1] ? b : a)), hi = pts.reduce((a, b) => (b[1] > a[1] ? b : a));
    X.result(s[1] ? `Төвийн талст: унтрах байрлал ≈ <b>${f0(lo[0] % 90)}°</b> (90° тутам давтагдана), хамгийн тод ≈ ${f0(hi[0] % 90)}° (унтралаас 45°). Интерференцийн өнгө — ${mlName(o.G)} → Γ ≈ <b>${f0(o.G / 10) * 10} нм</b>; зузаан d = ${f1(o.d)} мкм → хоёрдмол хугарал <b>Δn = Γ/d ≈ ${(o.G / o.d / 1000).toFixed(3)}</b>. Анизотроп талст.` : `Ширээг бүтэн эргүүлэхэд талст байнга <b>бараан</b> (I ≈ 0) — NaCl куб сингонитой, <b>оптик изотроп</b> (Δn = 0); зөвхөн PPL-д хил, рельефээр харагдана.`); X.step(5); } };
  return {
    title: "Талстын хоёрдмол хугарал (поляризацын микроскоп)", inst: "pol", world, regenOn: ["sample"], obj0: 1, rot: () => P.th(), dark: true,
    goal: "Хөндлөн поляризаторын хооронд талстын интерференцийн өнгө, унтрах байрлалыг ажиглаж, эрчим–өнцгийн хамаарал ба хоёрдмол хугарлыг (Δn = Γ/d) тодорхойлох.",
    kit: ["Поляризацын микроскоп (поляризатор, анализатор, эргэдэг ширээ)", "Шилэн дээр талсжуулсан дээж", "Аскорбины хүчил, мочевин, NaCl-ийн ханасан уусмал", "Халаагч хавтан (ууршуулах)", "Мишель-Левийн өнгөний хүснэгт"],
    theory: "<p>Анизотроп талстад гэрэл хоёр перпендикуляр туйлшралтай, өөр хурдтай (n₁ ≠ n₂) долгионд хуваагдана. Явсан замын зөрүү <b>Γ = d·(n₁ − n₂) = d·Δn</b>.</p><p>Хөндлөн николийн хооронд нэвтрэх эрчим: <b>I = I₀·sin²(2θ)·sin²(πΓ/λ)</b>. θ = 0°, 90°… үед <b>унтарна</b> (4 удаа/эргэлт); 45°-д хамгийн тод. Γ-аас хамаарч долгионы урт бүр өөрөөр нэвтэрдэг тул <b>интерференцийн өнгө</b> (Мишель-Левийн хүснэгт) үүснэ.</p><p>Куб сингонийн талст (NaCl) ба шил изотроп — ямар ч байрлалд бараан.</p>",
    safety: "Халаагч хавтантай болгоомжтой ажиллана. Шилэн бэлдмэлийн ирмэг хурц.",
    steps: ["Ханасан уусмалын дуслыг шилэн дээр ууршуулж талсжуулна (бэлэн)", "PPL (анализаторгүй)-д талстын хэлбэр, хилийг харна", "Анализаторыг оруулж (XPL) интерференцийн өнгийг ажиглана", "«Ширээ эргүүлэх» товчийг дарж унтрах байрлалыг олно", "Өнцөг бүрт «Хэмжих» дарж төвийн талстын эрчмийг бүртгэнэ (≥8 цэг)", "Унтрах өнцөг, Γ, Δn-ийг тодорхойлно"],
    objStep: false, focusStep: 1, fieldStep: false,
    params: [{ k: "sample", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "asc" }],
    actions: P.actions.concat([{ k: "meas", n: "Хэмжих", icon: "plus", pri: true }]),
    chart: { x: "Ширээний өнцөг, °", y: "Харьцангуй эрчим, %", type: "scatter", xr: [0, 360], yr: [0, 100] }, cols: ["Өнцөг, °", "Горим", "Эрчим, %", "Өнгө"],
    stains: [["Витамин C", "#ca8a04"], ["Мочевин", "#64748b"], ["NaCl", "#94a3b8"]], slide: { color: "#e9e4f5" },
    bench3d() { const hp = X.hotplate(); hp.set(0.35); X.add(hp.g, -2.9, 0, 1.5); X.tag(hp.g, "Халаагч хавтан — уусмал ууршуулж талсжуулах"); },
    bg: () => K.xpl ? "#000000" : "#f4f2ec",
    hud(c) { c.strokeStyle = "rgba(255,255,255,.7)"; c.lineWidth = 1; c.beginPath(); c.moveTo(150, 138); c.lineTo(150, 162); c.moveTo(138, 150); c.lineTo(162, 150); c.stroke(); },
    reset() { P.reset(); pts = []; },
    onParam(k) { if (k === "sample") { pts = []; X.plotClear(); X.result(null); } },
    onAction(k, down) { if (P.onAction(k, down)) { X.step(k === "xpl" ? 2 : 3); return; } if (k !== "meas") return; if (K.sharp() < 55) { X.note("Дүрс бүдэг — фокуслана уу", true); return; }
      const o = center(), I = K.xpl ? clamp(100 * P.amp(o.phi) * (o.G ? 1 : 0) + X.noise(1.5), 0, 100) : 100; pts.push([+P.ang.toFixed(0), I, K.xpl]);
      X.row([+P.ang.toFixed(0), K.xpl ? "XPL" : "PPL", +I.toFixed(1), K.xpl ? (I < 4 ? "унтарсан" : mlName(o.G)) : "өнгөгүй"]); if (K.xpl) X.plot(0, +P.ang.toFixed(0), +I.toFixed(1)); X.step(4); show(); },
    rec() { K.inst.onAction("meas"); },
    tick: P.tick, busy: () => P.rot,
    read: () => { const o = K.data ? center() : null; return [["Горим", K.xpl ? "XPL (хөндлөн)" : "PPL"], ["Ширээний өнцөг", f0(P.ang), "°"], ["Төвийн талстын эрчим", o && K.xpl ? f0(100 * P.amp(o.phi) * (o.G ? 1 : 0)) : "—", "%"]]; },
    monInfo: () => [K.xpl ? "XPL" : "PPL", `Ширээ ${f0(P.ang)}°`],
    snap: () => ({ a: P.ang, x: K.xpl, p: pts }), load(s) { if (!s) return; P.ang = s.a || 0; K.xpl = s.x !== false; pts = s.p || []; K.inval(); },
  };
};

/* ======================= rock — чулуулгийн нимгэн зүсэлт (PPL / XPL) ======================= */
MODES.rock = (K, X) => {
  const P = polCore(K, X);
  // нэр, PPL өнгө 1/2 (плеохроизм), Δn, ихэрлэл (1 — судалт, 2 — торлог), график өнгө
  const MN = { qz: ["Кварц", "#f6f4ee", "#f6f4ee", 0.009, 0, "#94a3b8"], kfs: ["Калийн хээрийн жонш", "#ebe4d6", "#ebe4d6", 0.007, 2, "#f59e0b"], pl: ["Плагиоклаз", "#f1efe9", "#f1efe9", 0.009, 1, "#38bdf8"], bt: ["Биотит", "#d2ad70", "#5c3b1c", 0.045, 0, "#92400e"],
    px: ["Пироксен (авгит)", "#e2e8d0", "#d3ddbe", 0.026, 0, "#16a34a"], ol: ["Оливин", "#f3f3e6", "#f3f3e6", 0.038, 0, "#84cc16"], op: ["Шил / рудын эрдэс", "#2e2924", "#2e2924", 0, 0, "#1f2937"], cc: ["Кальцит (цемент)", "#efe8dc", "#e6dccb", 0.172, 0, "#db2777"] };
  const RK = { gran: ["Дээж №1 (гүний чулуулаг)", 6000, 120, { qz: 0.3, kfs: 0.3, pl: 0.28, bt: 0.12 }], bas: ["Дээж №2 (галт уулын)", 2400, 190, { pl: 0.5, px: 0.28, ol: 0.12, op: 0.1 }], sst: ["Дээж №3 (тунамал)", 3000, 170, { qz: 0.72, kfs: 0.1, cc: 0.18 }] };
  let cnt = {}, S = 6000;
  const world = { tw: 6000, th: 6000,
    gen(r) { const k = RK[X.p.rock], ks = Object.keys(k[3]), ws = ks.map((m) => k[3][m]); S = world.tw = world.th = k[1]; const q = []; for (let i = 0; i < k[2]; i++) q.push([U(r, 0, S), U(r, 0, S)]);
      return { cells: voronoi(q, S, S).map((c) => { const m = ks[pickW(r, ws)]; return { ...c, m, phi: U(r, 0, Math.PI), tone: U(r, 0, 1), tw: U(r, 0, Math.PI), sp: S / 300 * U(r, 0.7, 1.5), twn: r() < 0.6, poly: m === "qz" && X.p.rock === "sst" ? shrink(c.poly, c.x, c.y, 0.9) : c.poly }; }) }; },
    draw(c, V, D) { const sst = X.p.rock === "sst";
      if (sst) { c.fillStyle = K.xpl ? mlColor(3000, 0.8) : "#e9e0d0"; c.fillRect(0, 0, S, S); }
      K.wrap(c, V, D.cells, (o) => { const m = MN[o.m], G0 = Math.min(3000, 30000 * m[3]), ppl = mix(m[1], m[2], Math.cos(o.phi + P.th()) ** 2), col = (phi) => K.xpl ? (m[3] ? mlColor(G0, 0.06 + 0.94 * P.amp(phi), o.m === "bt" ? ppl : null) : "#050505") : ppl;
        polyPath(c, o.poly, sst && o.m === "qz"); c.fillStyle = col(o.phi); c.fill();
        if (m[4] && o.twn && V.k > 0.03) { c.save(); c.clip(); c.translate(o.x, o.y); c.rotate(o.tw); c.fillStyle = col(o.phi + 0.3); for (let y = -o.r; y < o.r; y += o.sp * 2) c.fillRect(-o.r, y, o.r * 2, o.sp * (m[4] === 2 ? 0.7 : 1)); if (m[4] === 2) { c.fillStyle = col(o.phi + 0.5); c.globalAlpha = 0.5; for (let x = -o.r; x < o.r; x += o.sp * 2) c.fillRect(x, -o.r, o.sp * 0.7, o.r * 2); c.globalAlpha = 1; } c.restore(); polyPath(c, o.poly, false); }
        if (o.m === "ol" || o.m === "px") { c.save(); c.clip(); c.strokeStyle = K.xpl ? "rgba(0,0,0,.7)" : "rgba(90,90,70,.6)"; c.lineWidth = Math.max(S / 900, V.px * 0.6); c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(o.x - o.r, o.y + i * o.r * 0.3 + Math.sin(o.tw) * o.r * 0.3); c.quadraticCurveTo(o.x, o.y + i * o.r * 0.3 - Math.cos(o.tw + i) * o.r * 0.25, o.x + o.r, o.y + i * o.r * 0.35); } c.stroke(); c.restore(); polyPath(c, o.poly, false); }
        c.lineWidth = Math.max(S / 700, V.px * 0.7) * (["ol", "px", "bt"].includes(o.m) ? 1.8 : 1); c.strokeStyle = K.xpl ? "rgba(0,0,0,.95)" : "rgba(90,85,70,.75)"; c.stroke(); }); } };
  const total = () => Object.values(cnt).reduce((a, b) => a + b, 0);
  const show = () => { const n = total(), ks = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]); X.bars(ks.map((m) => [MN[m][0].slice(0, 7), +pct(cnt[m], n).toFixed(1), MN[m][5]]));
    if (n >= 100) { const p = (m) => pct(cnt[m] || 0, n), Q = p("qz"), A = p("kfs"), Pl = p("pl"); let name;
      if (p("ol") + p("px") > 15) name = "Базальт — плагиоклаз, пироксен, оливин бүхий суурилаг галт уулын чулуулаг"; else if (p("cc") > 5 || Q > 60) name = "Кварцын элсэн чулуу — мөлгөр кварцын ширхэг, кальцит цементтэй"; else { const q = Q / (Q + A + Pl) * 100, ap = A / (A + Pl) * 100; name = q >= 20 ? (ap > 65 ? "Сиеногранит" : ap > 35 ? "Монцогранит (гранит)" : "Гранодиорит") + ` — QAP: Q ${f0(q)}%, A/(A+P) ${f0(ap)}%` : "Кварцын монцонит"; }
      X.result(`${n} цэгийн модаль найрлага: ${ks.map((m) => `${MN[m][0].toLowerCase()} <b>${f0(p(m))}%</b>`).join(", ")}. Тодорхойлолт: <b>${name}</b>. Кварц — 1-р эрэмбийн саарал/цагаан, ихэрлэлгүй; плагиоклаз — судалт ихэрлэл; биотит — PPL-д хүрэн, плеохройк; оливин/пироксен — тод 2-р эрэмбийн өнгө.`); X.step(5); } };
  return {
    title: "Чулуулгийн нимгэн зүсэлт: PPL ба XPL", inst: "pol", world, regenOn: ["rock"], obj0: 0, rot: () => P.th(), dark: true, counter: true,
    goal: "30 мкм зузаан нимгэн зүсэлтэд эрдсүүдийг PPL (өнгө, плеохроизм) ба XPL (интерференцийн өнгө, ихэрлэл, унтралт)-ээр таньж, цэг тоолох аргаар модаль найрлага, чулуулгийн нэрийг тогтоох.",
    kit: ["Поляризацын (петрографийн) микроскоп", "Чулуулгийн нимгэн зүсэлт (30 мкм)", "Цэг тоологч (point counter)", "Мишель-Левийн хүснэгт", "QAP гурвалжин диаграмм"],
    theory: "<p>Стандарт зузаан d = 30 мкм-т Γ = d·Δn: <b>кварц</b> (Δn 0.009) — 1-р эрэмбийн саарал–цагаан; <b>хээрийн жонш</b> — саарал, плагиоклазад <b>полисинтетик (судалт) ихэрлэл</b>, микроклинд торлог; <b>биотит</b> (0.045) — PPL-д хүрэн, эргүүлэхэд өнгө өөрчлөгдөнө (<b>плеохроизм</b>); <b>оливин, пироксен</b> — өндөр рельеф, тод 2-р эрэмбийн өнгө; шил, рудын эрдэс — XPL-д хар.</p><p><b>Цэг тоолох</b>: тэгш торын цэг бүрт таарсан эрдсийг бүртгэнэ; эзлэхүүний хувь ≈ цэгийн хувь (Делессийн зарчим). Гранитоидыг Q–A–P харьцаагаар ангилна.</p>",
    safety: "Нимгэн зүсэлт хэврэг — ирмэгээс нь барина.",
    steps: ["Нимгэн зүсэлтийг эргэдэг ширээнд байрлуулна (бэлэн)", "PPL-д эрдсийн өнгө, рельеф, хагарлыг ажиглана", "Анализатор оруулж (XPL) интерференцийн өнгө, ихэрлэлийг харна", "Ширээг эргүүлж унтралт, плеохроизмыг ажиглана", "«Цэг тоолох» товчоор талбай бүрт 25 цэг тоолно (нийт ≥100)", "Модаль найрлагаар чулуулгийг нэрлэнэ"],
    objStep: false, focusStep: 1, fieldStep: false,
    params: [{ k: "rock", n: "Нимгэн зүсэлт", opts: Object.entries(RK).map(([k, v]) => [k, v[0]]), v: "gran" }],
    actions: P.actions.concat([{ k: "count", n: "Цэг тоолох", icon: "plus", pri: true }]),
    chart: { x: "Эрдэс", y: "Эзлэх хувь, %" }, cols: ["Талбай", "Цэг", "Давамгай эрдэс", "Горим"],
    stains: [], slide: { color: "#d8cfc0", w: 50, h: 75 },
    bench3d() { [["#9a8f86", -3.2, 1.5], ["#4b4a4f", -2.3, 2.1], ["#c9b28a", -4.0, 2.2]].forEach(([c0, x, z], i) => { const rk = X.sphere(0.42, c0, { seg: 7, flat: true, r: 0.9 }); rk.scale.set(1.2, 0.7, 0.9); X.add(rk, x, 0.28, z, i); X.tag(rk, ["Гранитын гар дээж", "Базальтын гар дээж", "Элсэн чулууны гар дээж"][i]); }); },
    bg: () => K.xpl ? "#000000" : "#f1eee6",
    reset() { P.reset(); cnt = {}; X.bars([]); K.cnt(0); },
    onParam(k) { if (k === "rock") { cnt = {}; X.bars([]); X.result(null); K.cnt(0); } },
    onAction(k, down) { if (P.onAction(k, down)) { X.step(k === "xpl" ? 2 : 3); return; } if (k !== "count") return; if (K.sharp() < 55) { X.note("Дүрс бүдэг — фокуслана уу", true); return; } if (!K.markField()) return;
      const g = K.geom(), loc = {}, ks = Object.keys(RK[X.p.rock][3]); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { let m = P.site(K.data.cells, S, g.cx + i * g.fov * 0.16, g.cy + j * g.fov * 0.16).m; if (Math.random() < 0.03) m = ks[(Math.random() * ks.length) | 0]; loc[m] = (loc[m] || 0) + 1; cnt[m] = (cnt[m] || 0) + 1; }
      const top = Object.keys(loc).sort((a, b) => loc[b] - loc[a])[0]; X.row([K.field + 1, 25, `${MN[top][0]} (${loc[top]})`, K.xpl ? "XPL" : "PPL"]); K.cnt(total()); X.step(4); show(); },
    rec() { const n = total(); if (!n) { X.note("Эхлээд «Цэг тоолох»", true); return; } const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0]; X.row(["Нийт", n, `${MN[top][0]} ${f0(pct(cnt[top], n))}%`, "—"]); show(); },
    hud(c) { c.fillStyle = "rgba(255,60,60,.9)"; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { c.beginPath(); c.arc(150 + i * 48, 150 + j * 48, 1.6, 0, TAU); c.fill(); } },
    tick: P.tick, busy: () => P.rot,
    read: () => [["Горим", K.xpl ? "XPL (хөндлөн)" : "PPL"], ["Ширээний өнцөг", f0(P.ang), "°"], ["Тоолсон цэг", `${total()}/100`]],
    monInfo: () => [K.xpl ? "XPL" : "PPL", `Ширээ ${f0(P.ang)}°`, `Цэг: ${total()}`],
    snap: () => ({ a: P.ang, x: K.xpl, c: cnt }), load(s) { if (!s) return; P.ang = s.a || 0; K.xpl = s.x !== false; cnt = s.c || {}; K.inval(); },
  };
};

/* ======================= fossil — бичил олдвор (фораминифер, радиоляри, остракод) ======================= */
MODES.fossil = (K, X) => {
  const TN = ["Globigerina (планктон)", "Orbulina (планктон)", "Ammonia (ёроолын)", "Quinqueloculina (ёроолын)", "Радиоляри", "Остракод"];
  const SM = { a: ["Давхарга A (дээд)", 0.85], b: ["Давхарга B (дунд)", 0.5], c: ["Давхарга C (доод)", 0.15] };
  const tot = [0, 0, 0, 0, 0, 0];
  const world = { tw: 8000, th: 8000,
    gen(r) { const fp = SM[X.p.sample][1], o = scatter(r, 150, 8000, 8000, (q) => U(q, 130, 280), 40, 300).map((s, i) => { let t; if (i < 76) t = r() < fp ? (r() < 0.8 ? 0 : 1) : (r() < 0.6 ? 2 : 3); else if (i < 84) t = 4; else if (i < 90) t = 5; else t = 6;
      return { ...s, t, a: U(r, 0, TAU), seed: (r() * 1e9) | 0, r: s.r * (t === 4 ? 0.55 : t === 6 ? 0.7 : 1) }; }); return { o, f: o.filter((q) => q.t < 6) }; },
    draw(c, V, D) { K.wrap(c, V, D.o, (o) => { const rr = rng(o.seed), R = o.r; c.save(); c.translate(o.x, o.y); c.rotate(o.a);
      const ball = (x, y, r0, c0 = "#f4ecd8", c1 = "#9a8c6c") => { const g = c.createRadialGradient(x - r0 * 0.35, y - r0 * 0.35, r0 * 0.1, x, y, r0); g.addColorStop(0, c0); g.addColorStop(1, c1); c.beginPath(); c.arc(x, y, r0, 0, TAU); c.fillStyle = g; c.fill(); };
      if (o.t === 0) { ball(-R * 0.3, R * 0.3, R * 0.36); ball(R * 0.25, R * 0.4, R * 0.44); ball(R * 0.42, -R * 0.2, R * 0.55); ball(-R * 0.22, -R * 0.3, R * 0.62); c.fillStyle = "rgba(60,50,30,.5)"; for (let i = 0; i < 30; i++) { c.beginPath(); c.arc(U(rr, -0.7, 0.7) * R, U(rr, -0.7, 0.7) * R, R * 0.02, 0, TAU); c.fill(); } c.beginPath(); c.ellipse(R * 0.05, R * 0.05, R * 0.16, R * 0.1, 0.5, 0, TAU); c.fillStyle = "#1a1510"; c.fill(); }
      else if (o.t === 1) { ball(0, 0, R * 0.85); c.fillStyle = "rgba(60,50,30,.45)"; for (let i = 0; i < 46; i++) { const a = U(rr, 0, TAU), d = Math.sqrt(rr()) * R * 0.8; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, R * 0.022, 0, TAU); c.fill(); } }
      else if (o.t === 2) { ball(0, 0, R * 0.8, "#efe2c4", "#8f7b55"); c.strokeStyle = "rgba(80,60,30,.7)"; c.lineWidth = R * 0.035; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * R * 0.12, Math.sin(a) * R * 0.12); c.quadraticCurveTo(Math.cos(a + 0.5) * R * 0.5, Math.sin(a + 0.5) * R * 0.5, Math.cos(a + 0.75) * R * 0.8, Math.sin(a + 0.75) * R * 0.8); c.stroke(); } }
      else if (o.t === 3) { const g = c.createLinearGradient(-R * 0.5, 0, R * 0.5, 0); g.addColorStop(0, "#fbf7ee"); g.addColorStop(1, "#b7ab92"); c.beginPath(); c.ellipse(0, 0, R * 0.5, R * 0.9, 0, 0, TAU); c.fillStyle = g; c.fill(); c.strokeStyle = "rgba(90,80,60,.7)"; c.lineWidth = R * 0.035; for (const s of [-0.22, 0.05, 0.28]) { c.beginPath(); c.moveTo(R * s, -R * 0.8); c.quadraticCurveTo(R * (s + 0.15), 0, R * s, R * 0.8); c.stroke(); } }
      else if (o.t === 4) { c.strokeStyle = "rgba(220,235,245,.85)"; c.lineWidth = R * 0.06; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i * TAU / 6) * R * 1.5, Math.sin(i * TAU / 6) * R * 1.5); c.stroke(); } ball(0, 0, R * 0.8, "#eaf3f8", "#7d97a6"); c.fillStyle = "rgba(20,30,40,.75)"; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = (i + (j % 2) * 0.5) * R * 0.2, y = j * R * 0.18; if (x * x + y * y < R * R * 0.5) { c.beginPath(); c.arc(x, y, R * 0.06, 0, TAU); c.fill(); } } }
      else if (o.t === 5) { const g = c.createRadialGradient(-R * 0.2, -R * 0.2, R * 0.05, 0, 0, R); g.addColorStop(0, "#f6e6c4"); g.addColorStop(1, "#a07c45"); c.beginPath(); c.moveTo(-R * 0.9, 0); c.bezierCurveTo(-R * 0.8, -R * 0.7, R * 0.8, -R * 0.6, R * 0.9, 0); c.bezierCurveTo(R * 0.7, R * 0.45, -R * 0.6, R * 0.5, -R * 0.9, 0); c.fillStyle = g; c.fill(); }
      else { c.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, d = R * U(rr, 0.6, 1); i ? c.lineTo(Math.cos(a) * d, Math.sin(a) * d) : c.moveTo(Math.cos(a) * d, Math.sin(a) * d); } c.closePath(); c.fillStyle = "rgba(200,205,200,.5)"; c.fill(); c.strokeStyle = "rgba(240,240,240,.5)"; c.lineWidth = R * 0.04; c.stroke(); }
      c.restore(); });
      c.strokeStyle = "rgba(255,255,255,.22)"; c.lineWidth = Math.max(14, V.px); c.beginPath(); for (let i = 0; i <= 4; i++) { c.moveTo(i * 2000, 0); c.lineTo(i * 2000, 8000); c.moveTo(0, i * 2000); c.lineTo(8000, i * 2000); } c.stroke(); } };
  const show = () => { const pl = tot[0] + tot[1], be = tot[2] + tot[3], n = pl + be; X.bars(TN.map((t, i) => [t.split(" ")[0].slice(0, 7), tot[i], ["#0ea5e9", "#38bdf8", "#b45309", "#d97706", "#64748b", "#a16207"][i]]));
    if (n >= 60) { const pp = pct(pl, n), D0 = Math.exp(3.58718 + 0.03534 * pp); X.result(`${n} фораминифер: планктон ${pl}, ёроолын ${be} → <b>%P = ${f0(pp)}%</b>. Ван дер Цвааны томьёо D = e<sup>3.587 + 0.0353·%P</sup> → эртний далайн гүн ≈ <b>${D0 < 100 ? f0(D0) : f0(D0 / 10) * 10} м</b> (${D0 < 100 ? "дотоод шельф — гүехэн" : D0 < 250 ? "гадаад шельф" : "эх газрын хажуу — гүн"}). Радиоляри ${tot[4]}, остракод ${tot[5]}.`); X.step(5); } };
  return {
    title: "Бичил олдвор: фораминиферийн бүлгэмдэл", inst: "stereo", world, regenOn: ["sample"], obj0: 1, dark: true, counter: true, plate: "#0f172a", lightOpt: 60,
    goal: "Угааж шигшсэн тунадасны үлдэгдлээс фораминифер, радиоляри, остракодыг таньж тоолон, планктон/ёроолын харьцаагаар эртний далайн гүнийг сэргээх.",
    kit: ["Стерео микроскоп (×10–×50), тусгах гэрэл", "Хар дэвсгэртэй ялгах тавиур (торлосон)", "Угааж хатаасан тунадас (63–500 мкм фракц)", "Нойтон нарийн бийр (000)", "Микро-слайд (ялгасан олдвор хадгалах)", "Шигшүүр 63 мкм"],
    theory: "<p><b>Фораминифер</b> — CaCO₃ хясаатай нэг эст; <b>планктон</b> (Globigerina — бөмбөлөг камерууд, Orbulina — бөмбөрцөг) усны давхаргад, <b>ёроолын</b> (Ammonia — мушгиа, Quinqueloculina — зууван, шаазан мэт) ёроолд амьдарна. <b>Радиоляри</b> — цахиурлаг торон араг яс; <b>остракод</b> — хоёр хавтаст бичил хавч.</p><p>Гүн нэмэгдэхэд планктоны эзлэх хувь өснө: <b>%P = P / (P + B) × 100</b>; van der Zwaan (1990): <b>D (м) = e<sup>3.58718 + 0.03534·%P</sup></b>.</p>",
    safety: "Нарийн тоосноос сэргийлж маск зүүнэ. Олдворыг бийрээр л хөдөлгөнө — хэврэг.",
    steps: ["Тунадсыг 63 мкм шигшүүрээр угааж хатаагаад тавиурт тараана (бэлэн)", "×10–×20-оор олдворуудыг тоймлон харна", "×30–×50 дээр хэлбэр, камерын байрлалаар төрлийг тодорхойлно", "«Тоолох» товчоор талбайн олдворыг ангилж тоолно", "Талбай солиж 60-аас дээш фораминифер тоолно", "%P, эртний далайн гүнийг тооцоолно"],
    objStep: 1, focusStep: 1, fieldStep: 4,
    params: [{ k: "sample", n: "Өрөмдлөгийн дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: "b" }],
    actions: [{ k: "count", n: "Тоолох", icon: "plus", pri: true }],
    chart: { x: "Ангилал", y: "Тоо" }, cols: ["Талбай", "Планктон", "Ёроолын", "Радиоляри", "Остракод", "%P"],
    stains: [], slides: false,
    bench3d(B) { const tr = X.rbox(1.5, 0.06, 1.1, 0.03, "#0b0f19"); B.sg.add(tr); tr.position.set(0, 0.36, 0.25); X.tag(tr, "Ялгах тавиур (хар, торлосон)"); props(X, [["box", -3.0, 1.6, { name: "Шигшүүр 63 мкм", c: "#b8c0cc", w: 0.9, h: 0.35, d: 0.9 }], ["tube", -4.0, 2.0, { c: "#d6c7a1", name: "Угаасан тунадас" }]]); },
    bg: () => "#0a0d14",
    reset() { tot.fill(0); X.bars([]); K.cnt(0); },
    onParam(k) { if (k === "sample") { tot.fill(0); X.bars([]); X.result(null); K.cnt(0); } },
    onAction(k) { if (k !== "count") return; if (K.sharp() < 55) { X.note("Дүрс бүдэг — фокуслана уу", true); return; } if (!K.markField()) return;
      const n = [0, 0, 0, 0, 0, 0]; K.each(K.data.f, (o) => n[o.t]++); n.forEach((v, i) => (tot[i] += v)); const pl = n[0] + n[1], be = n[2] + n[3];
      X.row([K.field + 1, pl, be, n[4], n[5], pl + be ? +pct(pl, pl + be).toFixed(0) : "—"]); K.cnt(tot[0] + tot[1] + tot[2] + tot[3]); X.step(3); show(); },
    rec() { const pl = tot[0] + tot[1], be = tot[2] + tot[3]; if (!pl && !be) { X.note("Эхлээд «Тоолох»", true); return; } X.row(["Нийт", pl, be, tot[4], tot[5], +pct(pl, pl + be).toFixed(0)]); show(); },
    read: () => { const pl = tot[0] + tot[1], be = tot[2] + tot[3]; return [["Фораминифер", `${pl + be}/60`], ["%P", pl + be ? f0(pct(pl, pl + be)) : "—", "%"], ["Хурц байдал", K.sharp(), "%"]]; },
    snap: () => ({ t: tot.slice() }), load(s) { if (s?.t) s.t.forEach((v, i) => (tot[i] = v)); },
  };
};
})();
