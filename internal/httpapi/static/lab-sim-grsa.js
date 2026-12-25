/* surgalt.mn — лабораторийн хөдөлгүүр «grsa»: зайнаас тандан судлалын суурь (rsense салбар; SGGeoKit дээр, SGGeoData ашиглахгүй).
   Бүх горимд 3D тайз: газрын бүрхэвчийн (landcover) загвараас гаргасан гадарга (зураг наасан), мод, барилга; түүн дээгүүр тойрог замаар нисэж
   зурвас (swath) сканнердах хиймэл дагуул (их бие, нарны хавтан, мэдрэгч) ба газрын хүлээн авах станц. Зураг, хистограмм, хүснэгт — G.board самбарт.
   read  — зургийн тайлал: seed-ээр 6 тэмдэг, тайлалын 7 шинжийн хэмжилт (өнгө, бүтэц, хэлбэр, хэмжээ, сүүдэр, хэв маяг, байршил), байгалийн ба
           хуурамч өнгийн нийлмэл, тайлалын түлхүүр, хариуны оноо.
   optic — оптик мэдрэгчийн нягтрал: пиксел 0.5–250 м (тосгоны вектор загварыг пикселээр дундажлана), радиометр (1–12 бит), спектр (пан, RGB,
           хуурамч өнгө), тойргийн өндөр → үе, хурд, зурвасын өргөн, дахин харах хугацаа, дурангийн дифракцын хязгаар; нарны өндөр → сүүдэр.
   multi — мультиспектр: 7 сувгийн спектрийн муруй (курсор), сувгийн хослол (бэлэн ба дурын), сувгийн хистограмм, тодосгол (шугаман, 2 %, ±2σ,
           тэгшитгэл), ангиллын хосын ялгарал M = |μ₁ − μ₂| / (σ₁ + σ₂) суваг бүрээр.
   hyper — гиперспектр: 0.40–2.50 мкм, 10 нм (211 суваг), агаар мандлын усны шингээлтийн муж, континуум арилгасан шингээлтийн гүн (Fe³⁺ 0.9,
           Al–OH 2.2, CO₃ 2.33, хлорофилл 0.68 мкм), улаан ирмэгийн байрлал (REP), шугаман холилтыг хязгаарлалттай бага квадратаар задлах.
   sar   — радар: σ⁰ (дБ) = ангилал + хөрсний чийг + усны барзгар (салхи) + тусгалын өнцөг + долгионы урт (X/C/L) + туйлшрал; спекл, шүүлтүүр
           (дундаж, медиан, Ли), ENL; үүлэн доорх үерийн талбайг босгоор зураглах, Оцугийн босго, F1 ба каппа.
   lst   — гадаргын температур: дулааны ИУ сувгийн гэрэлтэлтийн температур (b8) → ялгаруулах чадварын засвар (тогтмол, NDVI-ийн босго, ангиллын
           хүснэгт), хотын дулааны арал (профиль, эрчим), бүрхэвчээр дундаж LST, хээрийн хэмжилтээр баталгаажуулах (RMSE).
   Бүх зураг — seed-тэй синтетик загвар, тоонууд «сургалтын утга» (бодит хиймэл дагуулын бүтээгдэхүүн биш). */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE; if (!KIT || !BIZ || !T) return;
const { clamp, lerp, nf, pack, seed0, tx } = KIT, { rx, hash } = BIZ;
const { grid, gstats, landcover, scene, refl, SPEC, BANDS, cmap, lut, edt, accuracy, noise, LCK, textFit } = GK;

/* ======================= нийтлэг туслах ======================= */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const TAU = Math.PI * 2, D2R = Math.PI / 180, N0 = 96, CELL = 30;
const cnv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const KINDS = [["mixed", "Холимог (ой, тариалан, хот)"], ["rural", "Хөдөө аж ахуйн бүс"], ["urban", "Хот суурин"], ["forest", "Ойт газар"], ["steppe", "Хээр"],
  ["desert", "Цөл, говь"], ["mountain", "Өндөр уул"], ["lake", "Нуур, намаг"]];
const KN = KINDS.map((k) => k[0]), KS = (k) => (KINDS.find((q) => q[0] === k) || KINDS[0])[1].split(" (")[0];
const CN = (c) => SPEC[c]?.name || c;
const BN = Object.fromEntries(BANDS.map((b) => [b.k, b])), OPTB = BANDS.slice(0, 7);
const BOPT = OPTB.map((b, q) => [b.k, `${q + 1} — ${b.name.split(" (")[0]} (${nf(b.lam, 2)} мкм)`]);
const hexOf = (r, g, b) => "#" + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");
const rgbH = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
// эрэмбэлсэн хуулбараас хувь (p ∈ [0, 1])
const qs = (s, p) => s[clamp(Math.round(p * (s.length - 1)), 0, s.length - 1)];

/* ---------- газрын загвар: бүрхэвч → өндөр (м) ---------- */
const ZM = { snow: 640, ice: 580, rock: 430, shrub: 300, conifer: 190, grass: 70, drygrass: 20, water: -40 };
const ZO = { water: -30, turbid: -28, wetland: -14, rock: 45, conifer: 30, broadleaf: 18, burn: 25, shrub: 10, sand: 8, clay: -6 };
function blur(a, w, h, n) {
  const b = new Float32Array(a.length);
  for (let p = 0; p < n; p++) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, c = 0;
    for (let y = Math.max(0, j - 1); y <= Math.min(h - 1, j + 1); y++) for (let x = Math.max(0, i - 1); x <= Math.min(w - 1, i + 1); x++) { s += a[y * w + x]; c++; } b[j * w + i] = s / c; }
    a.set(b); }
  return a;
}
function elev(seed, lc) {
  const N = noise(hash(seed, 77)), g = grid(lc.w, lc.h, 0, CELL), a = g.a, mt = lc.kind === "mountain", rel = mt ? 240 : lc.kind === "urban" ? 30 : 80, Z = mt ? ZM : ZO;
  for (let j = 0, k = 0; j < lc.h; j++) for (let i = 0; i < lc.w; i++, k++) a[k] = 1150 + rel * (0.5 + 0.5 * N.fbm(i / 30, j / 30, { oct: 4 })) + (Z[lc.cls[lc.cover[k]]] ?? 0);
  blur(a, lc.w, lc.h, mt ? 4 : 3);
  const ui = lc.cls.indexOf("urban"); let s = 0, n = 0; for (let k = 0; k < a.length; k++) if (lc.cover[k] === ui) { s += a[k]; n++; }
  if (n) { const m = s / n; for (let k = 0; k < a.length; k++) if (lc.cover[k] === ui) a[k] = m; }
  return g;
}
// world — seed + бүрхэвчийн төрөл + он (t) + өдөр (doy) → {lc, S (олон сувгийн зураг), z (өндөр)}; кэштэй
const WC = new Map();
function world(seed, kind, o = {}) {
  const t = o.t || 0, doy = o.doy ?? 200, key = [seed, kind, t, doy].join("|"); let W = WC.get(key); if (W) return W;
  const lc = landcover(hash(seed, 11), { w: N0, h: N0, kind, t }), S = scene(hash(seed, 12), { cover: lc, doy, noise: 0.005, lat: 47 });
  W = { lc, S, z: elev(seed, lc), key, kind, seed }; WC.set(key, W); if (WC.size > 5) WC.delete(WC.keys().next().value); return W;
}

/* ---------- тодосгол, нийлмэл ---------- */
function stretcher(a, kind) {
  if (kind === "none") return { f: (v) => v, lo: 0, hi: 1 };
  const s = Float32Array.from(a).sort(), n = s.length;
  if (kind === "eq") { const lo = s[0], hi = s[n - 1], nb = 256, c = new Float32Array(nb), sp = (hi - lo) || 1; for (let k = 0; k < n; k++) c[Math.min(nb - 1, Math.floor((s[k] - lo) / sp * nb))]++;
    let acc = 0; for (let b = 0; b < nb; b++) { acc += c[b]; c[b] = acc / n; } return { f: (v) => c[clamp(Math.floor((v - lo) / sp * nb), 0, nb - 1)], lo, hi }; }
  let lo, hi; if (kind === "mm") { lo = s[0]; hi = s[n - 1]; } else if (kind === "sd") { const st = gstats(a); lo = st.mean - 2 * st.sd; hi = st.mean + 2 * st.sd; } else { lo = qs(s, 0.02); hi = qs(s, 0.98); }
  return { f: (v) => (v - lo) / ((hi - lo) || 1), lo, hi };
}
// compose(S, [R, G, B суваг], тодосгол, mul (сүүдэр), cv) → {cv, D (RGBA)}; mul — пиксел бүрийн үржүүлэгч (Float32Array | null)
function compose(S, bands, kind = "p2", mul = null, cv = null) {
  const w = S.w, h = S.h; cv = cv || cnv(w, h); const x = cv.getContext("2d"), im = x.createImageData(w, h), D = im.data, F = bands.map((b) => stretcher(S.b[b], kind)), A = bands.map((b) => S.b[b]);
  for (let k = 0; k < w * h; k++) { const m = mul ? mul[k] : 1; for (let q = 0; q < 3; q++) D[k * 4 + q] = clamp(Math.round(F[q].f(A[q][k] * m) * 255), 0, 255); D[k * 4 + 3] = 255; }
  x.putImageData(im, 0, 0); return { cv, D, F };
}

/* ---------- 3D: газрын загвар (гадарга + мод + барилга) ---------- */
const TALL = { urban: 1, conifer: 1, broadleaf: 1 };
const ROOF = ["#cbd5e1", "#e2e8f0", "#94a3b8", "#f1d5c4", "#bfdbfe", "#d6d3d1", "#fca5a5"];
function dio(X, K, G, o = {}) {
  const at = o.at || [-3.9, 0, -0.15], size = o.size || 7.2, low = G.low, NC = low ? 240 : 560, NBr = low ? 180 : 420, NB = low ? 200 : 480;
  const ov = cnv(o.ow || 480, o.oh || 480), ox = ov.getContext("2d"); let T0 = null, pickFn = null;
  const tc = G.trees(NC, { kind: "conifer" }), tb = G.trees(NBr, { kind: "broad" }), bl = K.inst(K.boxGeo(), NB, { r: 0.75 });
  const D = { ov, ox, at, size,
    get T() { return T0; },
    onPick(f) { pickFn = f; },
    build(z, lc, seed) {
      if (!T0) T0 = G.terrain(z, { size, hx: o.hx ?? 2.2, at, color: () => [196, 196, 190], pick: (i, j) => pickFn?.(i, j), tag: o.tag || "Газрын гадарга — дарж цэг сонгоно" });
      else T0.set(z, { rebase: true });
      T0.g.updateWorldMatrix(true, false); // c2w нь matrixWorld-оор — эхний кадраас өмнө шинэчлэхгүй бол локал координат буцаана
      if (!lc) { for (let i = 0; i < NC; i++) tc.hide(i); for (let i = 0; i < NBr; i++) tb.hide(i); bl.clear(); return; }
      const R = rx(hash(seed, 31)), cand = { conifer: [], broadleaf: [], urban: [] };
      for (let j = 1; j < lc.h - 1; j += 2) for (let i = 1; i < lc.w - 1; i += 2) { const c = lc.cls[lc.cover[j * lc.w + i]]; if (cand[c]) cand[c].push([i, j]); }
      const place = (arr, n, f) => { R.shuffle(arr); for (let q = 0; q < n; q++) { const p = arr[q]; if (!p) { f(q, null); continue; } f(q, [p[0] + R() - 0.5, p[1] + R() - 0.5, R()]); } };
      place(cand.conifer, NC, (q, p) => { if (!p) return tc.hide(q); const v = T0.c2w(p[0], p[1]); tc.set(q, v.x, v.y - 0.01, v.z, 0.13 + 0.06 * p[2], (p[2] - 0.5) * 0.4); });
      place(cand.broadleaf, NBr, (q, p) => { if (!p) return tb.hide(q); const v = T0.c2w(p[0], p[1]); tb.set(q, v.x, v.y - 0.01, v.z, 0.12 + 0.05 * p[2], (p[2] - 0.5) * 0.5); });
      bl.clear(); const cs = size / (lc.w - 1);
      place(cand.urban, NB, (q, p) => { if (!p) return; const v = T0.c2w(p[0], p[1]), hh = 0.03 + 0.17 * p[2] * p[2]; bl.set(q, v.x, v.y - 0.01, v.z, cs * 1.3, hh, cs * 1.1, (p[2] * 7 | 0) * 0.2);
        bl.color(q, ROOF[(p[2] * 97 | 0) % ROOF.length]); });
    },
    // drape(src, smooth) — зургийг гадаргад наана (src — 96×96 эсвэл өөр канвас)
    drape(src, smooth = false) { ox.imageSmoothingEnabled = !!smooth; ox.clearRect(0, 0, ov.width, ov.height); ox.drawImage(src, 0, 0, ov.width, ov.height); T0.overlay(ov); },
    groundY(i, j) { return T0 ? T0.zAt(i, j) : 0.5; },
    dispose() {},
  };
  return D;
}

/* ---------- 3D: хиймэл дагуул, тойрог зам, зурвас ---------- */
function satModel(K, kind) {
  return K.sculpt("grsa-sat-" + kind, (s) => {
    const gold = "#c9a227", al = "#d1d5db", pv = "#1e3a8a", pl = "#60a5fa";
    s.rbox(0.44, 0.5, 0.44, 0.03, 0, -0.25, 0, gold, { m: 1 }).box(0.47, 0.03, 0.47, 0, 0.24, 0, al, { m: 1 }).box(0.47, 0.03, 0.47, 0, -0.27, 0, al, { m: 1 });
    for (const k of [-1, 1]) {
      s.rod([k * 0.22, 0.02, 0], [k * 0.44, 0.02, 0], 0.014, al, { m: 1 });
      for (let q = 0; q < 3; q++) { const cx = k * (0.62 + q * 0.36); s.box(0.34, 0.014, 0.44, cx, 0.013, 0, pv, { m: 1 }).box(0.006, 0.018, 0.44, cx, 0.012, 0, pl).box(0.34, 0.018, 0.006, cx, 0.012, 0, pl); }
    }
    s.cyl(0.035, 0.035, 0.09, 0.13, 0.27, -0.13, "#334155").cyl(0.045, 0.045, 0.012, 0.13, 0.355, -0.13, "#0f172a").cyl(0.012, 0.012, 0.22, -0.14, 0.27, 0.14, al);
    s.cyl(0.08, 0.025, 0.05, -0.12, -0.34, 0.15, "#f1f5f9").cyl(0.012, 0.012, 0.07, -0.12, -0.32, 0.15, "#64748b");
    if (kind === "sar") {
      s.box(0.04, 0.34, 1.7, 0.27, -0.46, 0, "#e2e8f0", { m: 1, rz: 0.55 });
      for (let q = -3; q <= 3; q++) s.box(0.046, 0.33, 0.012, 0.271, -0.455, q * 0.22, "#94a3b8", { rz: 0.55 });
      s.rod([0.2, -0.27, -0.5], [0.3, -0.42, -0.5], 0.015, al).rod([0.2, -0.27, 0.5], [0.3, -0.42, 0.5], 0.015, al);
    } else {
      s.cyl(0.13, 0.15, 0.3, 0, -0.57, 0.02, "#e5e7eb", { m: 1 }).cyl(0.115, 0.115, 0.012, 0, -0.58, 0.02, "#0b1220").tor(0.14, 0.012, 0, -0.565, 0.02, "#94a3b8", { rx: Math.PI / 2 });
      if (kind === "tir") { s.box(0.02, 0.4, 0.34, -0.25, -0.52, 0, "#f8fafc").box(0.02, 0.4, 0.34, -0.3, -0.52, 0, "#e2e8f0").cyl(0.05, 0.05, 0.12, 0.16, -0.42, -0.14, "#64748b"); }
      if (kind === "hyp") { s.box(0.2, 0.16, 0.26, 0.2, -0.46, 0, "#475569").geo(new T.TetrahedronGeometry(0.07), 0.2, -0.38, 0.14, "#a5f3fc", { e: 1 }); }
    }
  });
}
// orbiter(X, K, G, {kind, x (тойргийн x), fx (ул мөрийн төв x), swath (тайзны нэгж), gy(z) → гадаргын y | null, line(z) — газар дээрх зурвас, speed})
function orbiter(X, K, G, o = {}) {
  const kind = o.kind || "opt", xT = o.x ?? -3.9, R = 34, yTop = 5.3, yc = yTop - R, z0 = -11, z1 = 9, col = o.beam || "#fde68a";
  const g = new T.Group(), body = satModel(K, kind); body.scale.setScalar(o.scale ?? 1); g.add(body); K.root.add(g);
  X.tag(body, o.tag || "Хиймэл дагуул: их бие, нарны хавтан, мэдрэгч — нартай синхрон тойрог замаар хойноос урагш нисэж зурвас сканнердана");
  const arc = K.trace(60, "#a5b4fc", 0.012); arc.set(Array.from({ length: 61 }, (_, q) => { const z = lerp(z0 - 3, z1 + 3, q / 60); return [xT, yc + Math.sqrt(R * R - z * z), z]; }));
  const bm = K.own(col, { op: 0.16, e: col, ei: 0.9, side: true }); bm.blending = T.AdditiveBlending;
  const beam = new T.Mesh(K.geo("grsa-pyr", () => new T.ConeGeometry(1, 1, 4, 1, true).rotateY(Math.PI / 4).translate(0, -0.5, 0)), bm); beam.renderOrder = 4; beam.frustumCulled = false; K.root.add(beam);
  const lb = X.label(o.name || "Хиймэл дагуул", body);
  let dish = null; if (o.dish !== false) { dish = K.dish({ r: 0.4, mast: 0.75 }); K.put(dish, ...(o.dishAt || [6.95, 0, -2.75])); X.tag(dish.g, "Газрын хүлээн авах станц — зургийн өгөгдлийг (downlink) хүлээж авна"); }
  const P = new T.Vector3(), Tn = new T.Vector3(), Up = new T.Vector3(), Xa = new T.Vector3(1, 0, 0), Mx = new T.Matrix4(), Dn = new T.Vector3(0, -1, 0), Ap = new T.Vector3(), F = new T.Vector3(), Dd = new T.Vector3();
  const dp = new T.Vector3(...(o.dishAt || [6.95, 0, -2.75])).add(new T.Vector3(0, 1.0, 0));
  let ph = o.ph ?? 0.36;
  const O = { g, body, beam, label: lb, swath: o.swath ?? 7, fx: o.fx ?? xT, foot: o.foot ?? 0.1, speed: o.speed ?? 0.085,
    tick(dt) {
      ph = (ph + dt * O.speed) % 1; const z = lerp(z0, z1, ph), y = yc + Math.sqrt(R * R - z * z); P.set(xT, y, z); Up.set(0, (y - yc) / R, z / R); Tn.set(0, -z / R, (y - yc) / R);
      Mx.makeBasis(Xa, Up, Tn); g.position.copy(P); g.quaternion.setFromRotationMatrix(Mx);
      const gy = o.gy ? o.gy(z) : null; Ap.copy(P).addScaledVector(Up, -0.6);
      if (gy == null) { beam.visible = false; o.line?.(null); }
      else { F.set(O.fx, gy, z); Dd.subVectors(F, Ap); const h = Dd.length(); Dd.divideScalar(h || 1); beam.visible = true; beam.position.copy(Ap); beam.quaternion.setFromUnitVectors(Dn, Dd);
        beam.scale.set(O.swath / 2 / 0.7071, h, O.foot / 0.7071); o.line?.(z); }
      if (dish) { const dx = P.x - dp.x, dy = P.y - dp.y, dz = P.z - dp.z; dish.aim(Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))); }
    },
  };
  return O;
}
// газрын ул мөрийн шугам (зурвасын урд ирмэг) — тайзны z → нүдний мөр j
function footLine(D, color = "#fef08a") {
  let ln = null, lj = -1;
  return (z) => {
    const T0 = D.T; if (!T0) return; const h = T0.grid().h, w = T0.grid().w, j = ((z - D.at[2]) / T0.D + 0.5) * (h - 1);
    if (z == null || !(j >= 0 && j <= h - 1)) { if (ln) ln.mesh.visible = false; return; }
    if (!ln) ln = T0.line([[0, 0], [1, 0]], color, { max: 24, r: 0.016, glow: true, lift: 0.025 });
    ln.mesh.visible = true; if (Math.abs(j - lj) < 0.35) return; lj = j; const pts = []; for (let q = 0; q <= 24; q++) pts.push([q / 24 * (w - 1), j]); ln.set(pts);
  };
}
const gyOf = (D) => (z) => { const T0 = D.T; if (!T0) return null; const h = T0.grid().h, w = T0.grid().w, j = ((z - D.at[2]) / T0.D + 0.5) * (h - 1); return j >= 0 && j <= h - 1 ? T0.zAt((w - 1) / 2, j) : null; };

/* ---------- самбар (канвас) ---------- */
function bHead(c, W, t, sub) {
  c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 46); tx(c, t, 14, 24, { s: 23, w: 800, c: "#f8fafc", max: sub ? W * 0.6 : W - 28 });
  if (sub) tx(c, sub, W - 14, 24, { s: 17, w: 700, c: "#93c5fd", a: "right", max: W * 0.37 });
}
function bImg(c, src, x, y, w, h, smooth = false) {
  c.save(); c.imageSmoothingEnabled = !!smooth; c.drawImage(src, x, y, w, h); c.restore(); c.strokeStyle = "#334155"; c.lineWidth = 2; c.strokeRect(x - 1, y - 1, w + 2, h + 2);
}
function sBar(c, x, y, pxPerM, m, ink = "#ffffff") {
  const L1 = pxPerM * m; c.fillStyle = "rgba(15,23,42,.55)"; c.fillRect(x - 6, y - 24, L1 + 12, 34);
  for (let k = 0; k < 4; k++) { c.fillStyle = k % 2 ? "#0f172a" : "#ffffff"; c.fillRect(x + L1 * k / 4, y, L1 / 4, 6); }
  c.strokeStyle = "#ffffff"; c.lineWidth = 1; c.strokeRect(x, y, L1, 6); tx(c, m >= 1000 ? nf(m / 1000) + " км" : nf(m) + " м", x + L1 / 2, y - 11, { s: 15, a: "center", c: ink });
}
function nArrow(c, x, y) {
  c.save(); c.translate(x, y); c.beginPath(); c.moveTo(0, -16); c.lineTo(9, 10); c.lineTo(0, 5); c.lineTo(-9, 10); c.closePath(); c.fillStyle = "#ffffff"; c.fill(); c.strokeStyle = "#0f172a";
  c.lineWidth = 1.5; c.stroke(); tx(c, "Х", 0, -26, { s: 15, w: 800, a: "center", c: "#ffffff", halo: "rgba(15,23,42,.7)" }); c.restore();
}
const mkBoard = (G, title) => G.board(1024, 640, { w: 6.9, at: [3.95, 0, 2.55], title });
const VIEW = (K) => K.view({ w: 16.8, h: 8.6, target: [0, K.small ? 1.75 : 1.5, 0.3], dir: [0, 0.86, 1] });
const lines = (c, L0, x, y, lh, o) => { L0.forEach((s, q) => tx(c, s, x, y + q * lh, o)); return y + L0.length * lh; };

const M = {};

/* ======================= read — хиймэл дагуулын зураг унших (тайлал) ======================= */
const COMP = { nat: ["b4", "b3", "b2"], cir: ["b5", "b4", "b3"], swir: ["b6", "b5", "b4"] };
const COMPN = { nat: "Байгалийн өнгө (4-3-2)", cir: "Хуурамч өнгө, ИУ (5-4-3)", swir: "Хуурамч өнгө, SWIR (6-5-4)" };
const CUES = [["tone", "Өнгө, тод байдал"], ["tex", "Бүтэц"], ["shape", "Хэлбэр"], ["size", "Хэмжээ"], ["shadow", "Сүүдэр"], ["pat", "Хэв маяг"], ["loc", "Байршил, холбоо"]];
const CUEK = CUES.map((q) => q[0]);
// тайлалын түлхүүр: [байгалийн өнгө, ИУ хуурамч өнгө, SWIR хуурамч өнгө, бүтэц, хэлбэр, хэмжээ, хэв маяг, байршил]
const IK = {
  water: ["хар хөх, бараан", "хар, хар хөх", "хар, хар хөх", "гөлгөр", "сунасан эсвэл бөөрөнхий", "гол 1–3 пиксел өргөн", "нэгэн төрөл", "хөндийн ёроол, хотгор"],
  turbid: ["цайвар хөх-ногоон", "цэнхэр, хөх", "хар хөх", "гөлгөр", "нуурын хэсэг, бэлчир", "нуурын нэг хэсэг", "нэгэн төрөл", "гол цутгалын орчим"],
  wetland: ["бараан ногоон, толбот", "бор улаан", "бараан ногоон", "толбот", "эргийн зурвас", "гол дагуу нарийн", "жигд бус толбо", "гол, нуурын хөвөө"],
  grass: ["цайвар ногоон", "ягаан-улаан", "ногоон", "гөлгөр, жигд", "жигд бус том талбай", "өргөн уудам", "нэгэн төрөл", "тал, бэл"],
  drygrass: ["шаргал саарал", "ногоовтор саарал", "ягаавтар хүрэн", "гөлгөр", "өргөн толбо", "өргөн уудам", "нэгэн төрөл", "хуурай тал, энгэр"],
  crop: ["тод ногоон", "тод улаан", "тод ногоон", "гөлгөр, жигд", "тэгш өнцөгт", "7–80 га", "мозайк (давтагдсан)", "зам, усны ойр"],
  soil: ["хүрэн, шаргал", "цэнхэр-саарал", "ягаан-хүрэн", "гөлгөр", "тэгш өнцөгт эсвэл толбо", "7–80 га", "талбайн мозайк", "тариалан, суурин орчим"],
  urban: ["саарал, цайвар", "цэнхэр-саарал", "ягаан-нил", "барзгар, цэгэн", "жигд бус бөөгнөрөл", "> 50 га", "гудамжны тор", "зам, голын бэлчир"],
  asphalt: ["хар саарал", "хар хөх", "бараан", "гөлгөр", "нарийн шугам", "1 пиксел өргөн", "сүлжээ", "суурин холбоно"],
  broadleaf: ["ногоон", "тод улаан", "тод ногоон", "бөөн бөөн барзгар", "жигд бус", "дунд", "толбот", "голын хөндий"],
  conifer: ["бараан ногоон", "бараан улаан-хүрэн", "бараан ногоон", "барзгар", "том жигд бус массив", "том", "нэгэн төрөл", "уулын ар энгэр"],
  burn: ["хар, бараан хүрэн", "хар, бараан", "улаан хүрэн", "гөлгөр", "ой доторх толбо", "дунд", "ирмэг нь тод", "ойн дунд"],
  sand: ["цайвар шар, цагаан", "цайвар шар", "цайвар ягаан", "гөлгөр, долгион", "манхан, толбо", "том", "долгион", "цөл, эрэг"],
  rock: ["саарал, цайвар", "саарал-цэнхэр", "ягаавтар саарал", "барзгар", "хяр, цохио", "дунд", "шугаман хяр", "уулын орой, налуу"],
  clay: ["цагаан-шаргал", "цайвар", "цайвар ягаан", "гөлгөр", "хотгорын ёроол", "дунд", "нэгэн төрөл", "хуурай хотгор, тахир"],
  shrub: ["бүдэг ногоон-саарал", "бүдэг улаан-хүрэн", "ногоовтор", "цэгэн", "сайрын дагуу", "нарийн зурвас", "толбот", "сайр, хөндий"],
  snow: ["цагаан", "цагаан", "цэнхэр (SWIR-д бараан)", "гөлгөр", "уулын орой", "том", "нэгэн төрөл", "өндөр уул"],
  ice: ["цайвар цэнхэр", "цэнхэр-цагаан", "хөх", "гөлгөр", "хөндийн хэл", "дунд", "ан цавтай", "уулын хөндий"],
};
// өнгөний нэр (RGB → HSV)
function cname(r, g, b) {
  const mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255, d = mx - mn, s = mx > 0 ? d / mx : 0; if (mx < 0.14) return "хар";
  if (s < 0.16) return mx > 0.82 ? "цагаан" : mx > 0.45 ? "саарал" : "бараан саарал";
  let hh = 0; if (d > 0) { if (mx === r / 255) hh = ((g - b) / 255 / d) % 6; else if (mx === g / 255) hh = (b - r) / 255 / d + 2; else hh = (r - g) / 255 / d + 4; } hh = (hh * 60 + 360) % 360;
  const n = hh < 15 || hh >= 340 ? "улаан" : hh < 42 ? (mx < 0.6 ? "хүрэн" : "улбар шар") : hh < 68 ? "шар" : hh < 160 ? "ногоон" : hh < 200 ? "цэнхэр" : hh < 255 ? "хөх" : hh < 300 ? "нил ягаан" : "ягаан";
  return (mx < 0.42 ? "бараан " : s < 0.35 && mx > 0.7 ? "цайвар " : "") + n;
}
function pickMarks(lc, seed) {
  const R = rx(hash(seed, 5)), w = lc.w, h = lc.h, byC = new Map(), out = [];
  for (let j = 4; j < h - 4; j++) for (let i = 4; i < w - 4; i++) { const k = j * w + i, c = lc.cover[k]; let pure = true;
    for (let b = -1; b <= 1 && pure; b++) for (let a = -1; a <= 1; a++) if (lc.cover[k + b * w + a] !== c) { pure = false; break; }
    if (pure) { if (!byC.has(c)) byC.set(c, []); byC.get(c).push(k); } }
  const cl = R.shuffle([...byC.keys()]), far = (k) => out.every((q) => Math.hypot((q % w) - (k % w), ((q / w) | 0) - ((k / w) | 0)) >= 10);
  for (let it = 0; it < 60 && out.length < 6 && cl.length; it++) { const arr = byC.get(cl[it % cl.length]); for (let t = 0; t < 30; t++) { const k = R.pick(arr); if (far(k)) { out.push(k); break; } } }
  for (let it = 0; out.length < 6 && it < 400; it++) { const k = (R.int(6, h - 7)) * w + R.int(6, w - 7); if (far(k) || it > 300) out.push(k); }
  return out;
}
M.read = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), ans: [], rounds: [] };
  let W = null, marks = [], shadow = null, dW = null, dU = null, disp = null, F = null;
  const D = dio(X, K, G, { tag: "Газрын гадарга (зураг наасан) — дарж хамгийн ойрын тэмдгийг сонгоно" }), bd = mkBoard(G, "Тайлалын самбар");
  const sat = orbiter(X, K, G, { kind: "opt", gy: gyOf(D), line: footLine(D), name: "Оптик хиймэл дагуул" });
  const mk = Array.from({ length: 6 }, (_, q) => ({ m: null, l: X.label(String(q + 1), [0, 0, 0], { cls: "hot" }) })), img = cnv(N0, N0);
  const mi = () => clamp(Math.round(+P.q || 1), 1, 6) - 1;
  function build() {
    W = world(st.seed, P.kind); const { lc } = W, w = lc.w, h = lc.h; D.build(W.z, lc, st.seed); marks = pickMarks(lc, st.seed);
    shadow = new Float32Array(w * h).fill(1); for (let j = 1; j < h; j++) for (let i = 1; i < w; i++) { const k = j * w + i, c = lc.cls[lc.cover[k]], n = (j - 1) * w + i - 1;
      if (TALL[c] && !TALL[lc.cls[lc.cover[n]]]) shadow[n] = 0.55; }
    const wm = new Uint8Array(w * h), um = new Uint8Array(w * h); for (let k = 0; k < w * h; k++) { const c = lc.cls[lc.cover[k]]; wm[k] = c === "water" || c === "turbid" ? 1 : 0; um[k] = c === "urban" ? 1 : 0; }
    dW = edt(wm, w, h, CELL); dU = edt(um, w, h, CELL);
    X.paramVis?.("ans", true, LCK[P.kind]); if (!LCK[P.kind].includes(P.ans)) X.setParam("ans", LCK[P.kind][0]);
    marks.forEach((k, q) => { if (!mk[q].m) mk[q].m = D.T.mark(0, 0, "#f59e0b", 1.25); D.T.place(mk[q].m, k % w, (k / w) | 0); const v = D.T.c2w(k % w, (k / w) | 0, 0.72); mk[q].l.pos = [v.x, v.y, v.z]; });
    paint();
  }
  function paint() {
    const r = compose(W.S, COMP[P.comp], "p2", shadow, img); disp = r.D; D.drape(img, false); F = feats(); hl(); board();
  }
  function hl() { const s = mi(); mk.forEach((o, q) => { if (o.m) o.m.head.material = X.mat(q === s ? "#ef4444" : "#f59e0b", { e: q === s ? "#ef4444" : "#f59e0b", ei: 0.35 });
    o.l.set(String(q + 1) + (answered(q) ? " ✓" : ""));
    o.l.show(!SM || q === s); }); }
  const answered = (q) => st.ans.some((a) => a[0] === q);
  // тэмдгийн тайлалын шинж: өнгө, бүтэц (5×5 σ), сегмент (хэлбэр, хэмжээ), сүүдэр, ирмэгийн нягт (хэв маяг), уснаас/суурингаас зай
  function feats() {
    const { lc } = W, w = lc.w, h = lc.h, k = marks[mi()], i0 = k % w, j0 = (k / w) | 0, br = (q) => (disp[q * 4] + disp[q * 4 + 1] + disp[q * 4 + 2]) / 3;
    let s = 0, ss = 0, n = 0, rr = 0, gg = 0, bb = 0;
    for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const x = clamp(i0 + a, 0, w - 1), y = clamp(j0 + b, 0, h - 1), q = y * w + x, v = br(q); s += v; ss += v * v; n++;
      if (Math.abs(a) <= 1 && Math.abs(b) <= 1) { rr += disp[q * 4]; gg += disp[q * 4 + 1]; bb += disp[q * 4 + 2]; } }
    rr /= 9; gg /= 9; bb /= 9; const sd = Math.sqrt(Math.max(0, ss / n - (s / n) ** 2)), c0 = lc.cover[k];
    const seen = new Uint8Array(w * h), Q = [k]; seen[k] = 1; let m = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0, x0 = w, x1 = 0, y0 = h, y1 = 0;
    while (Q.length) { const q = Q.pop(), x = q % w, y = (q / w) | 0; m++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1,
      y);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue; const p = ny * w + nx;
        if (!seen[p] && lc.cover[p] === c0) { seen[p] = 1; Q.push(p); } } }
    const mx = sx / m, my = sy / m, cxx = sxx / m - mx * mx + 1 / 12, cyy = syy / m - my * my + 1 / 12, cxy = sxy / m - mx * my, tr = cxx + cyy, de = Math.sqrt(Math.max(0, (cxx - cyy) ** 2 / 4 + cxy * cxy));
    const el = Math.sqrt((tr / 2 + de) / Math.max(1e-6, tr / 2 - de)), rect = m / ((x1 - x0 + 1) * (y1 - y0 + 1)), big = m > w * h * 0.22;
    const shape = big ? "өргөн уудам (дэвсгэр)" : el > 5 ? "шугаман, сунасан" : rect > 0.82 && m >= 12 ? "тэгш өнцөгт" : el < 1.8 && rect > 0.55 ? "бөөрөнхий" : "жигд бус";
    let sh = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const x = clamp(i0 + a, 0, w - 1), y = clamp(j0 + b, 0, h - 1); if (shadow[y * w + x] < 1) sh++; }
    let ed = 0, et = 0; for (let b = -5; b <= 5; b++) for (let a = -5; a < 5; a++) { const x = clamp(i0 + a, 0, w - 2), y = clamp(j0 + b, 0, h - 1); et++; if (lc.cover[y * w + x] !== lc.cover[y * w + x + 1]) ed++; }
    return { rgb: [rr, gg, bb], cn: cname(rr, gg, bb), br: (rr + gg + bb) / 3, sd, tex: sd < 7 ? "гөлгөр" : sd < 16 ? "дунд" : "барзгар", m: big ? m : m, ha: m * CELL * CELL / 1e4,
      dims: `${(x1 - x0 + 1) * CELL} × ${(y1 - y0 + 1) * CELL} м`, shape, sh: sh > 0, pat: ed / (et || 1) * 100, dW: dW.a[k] / 1000, dU: dU.a[k] / 1000, cls: lc.cls[c0], big };
  }
  function board() {
    const c = bd.ctx, Wb = bd.cw, Hb = bd.ch, { lc } = W, w = lc.w, s = mi(), k = marks[s], i0 = k % w, j0 = (k / w) | 0, X0 = 12, Y0 = 56, SZ = 520, px = SZ / w;
    c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, Wb, Hb); bHead(c, Wb, `${COMPN[P.comp]} · ${KS(P.kind)}`, `${w} × ${w} пиксел, ${CELL} м`); bImg(c, img, X0, Y0, SZ, SZ);
    marks.forEach((q, n) => { const x = X0 + ((q % w) + 0.5) * px, y = Y0 + (((q / w) | 0) + 0.5) * px; c.beginPath(); c.arc(x, y, 13, 0, TAU); c.lineWidth = 4; c.strokeStyle = n === s ? "#ef4444" : "#f59e0b";
      c.stroke();
      tx(c, String(n + 1), x + 16, y - 14, { s: 19, w: 800, c: "#ffffff", halo: "rgba(15,23,42,.85)", hw: 5 }); });
    sBar(c, X0 + 18, Y0 + SZ - 18, px / CELL, 1000); nArrow(c, X0 + SZ - 26, Y0 + 40);
    const CX = 548, CS = 168, r0 = 7; c.save(); c.imageSmoothingEnabled = false; c.drawImage(img, i0 - r0, j0 - r0, 2 * r0 + 1, 2 * r0 + 1, CX, Y0, CS, CS); c.restore();
    c.strokeStyle = "#ef4444"; c.lineWidth = 2; c.strokeRect(CX + CS / 2 - CS / 30, Y0 + CS / 2 - CS / 30, CS / 15, CS / 15); c.strokeStyle = "#334155"; c.strokeRect(CX, Y0, CS, CS);
    const L0 = [`Тэмдэг ${s + 1} — ойроос (450 м)`, `Өнгө: ${F.cn}`, `Тод байдал: ${nf(F.br, 0)} / 255`, `Бүтэц: σ = ${nf(F.sd, 1)} (${F.tex})`, `Хэлбэр: ${F.shape}`,
      `Хэмжээ: ${F.big ? "> " + nf(F.ha, 0) : nf(F.ha, 1)} га`, `Уснаас: ${nf(F.dW, 2)} км`];
    lines(c, L0, CX + CS + 12, Y0 + 12, 23, { s: 16, w: 700, c: "#0f172a", max: Wb - CX - CS - 22 });
    const a = P.ans, ik = IK[a] || IK.grass, ci = P.comp === "nat" ? 0 : P.comp === "cir" ? 1 : 2;
    const rows = [["Өнгө", ik[ci], F.cn], ["Бүтэц", ik[3], F.tex], ["Хэлбэр", ik[4], F.shape], ["Хэмжээ", ik[5], (F.big ? "> " : "") + nf(F.ha, 1) + " га"],
      ["Сүүдэр", TALL[a] ? "сүүдэртэй (өндөр биет)" : "сүүдэргүй", F.sh ? "сүүдэр бий" : "сүүдэргүй"], ["Хэв маяг", ik[6], `ирмэг ${nf(F.pat, 0)} %`], ["Байршил", ik[7], `уснаас ${nf(F.dW, 1)} км`]];
    KIT.table(c, CX, 236, Wb - CX - 12, 34, ["Шинж", "Түлхүүр: " + CN(a), "Энэ тэмдэг"], rows, { s: 15, cw: [0.8, 1.6, 1.3] });
    const na = st.ans.length, nc = st.ans.filter((q) => q[5]).length;
    tx(c, `Хариулсан ${na}/6 · зөв ${nc} · ${answered(s) ? "энэ тэмдэг тайлагдсан" : "энэ тэмдгийг тайлаагүй"}`, CX, 540, { s: 18, w: 800, c: "#1e3a8a", max: Wb - CX - 14 });
    tx(c, "Түлхүүрийг хариуныхаа ангиар сольж тулгана.", CX, 570, { s: 15, w: 600, c: "#475569", max: Wb - CX - 14 });
    tx(c, "Зураг — сургалтын синтетик загвар", CX, 600, { s: 13, w: 600, c: "#64748b", max: Wb - CX - 14 }); bd.dirty();
  }
  function answer() {
    const s = mi(); if (answered(s)) { X.note(`Тэмдэг ${s + 1}-ийг аль хэдийн тайлсан — дараагийн тэмдгийг сонгоно уу`, true); return; }
    const truth = F.cls, good = P.ans === truth; st.ans.push([s, P.ans, P.comp, P.cue, P.kind, good ? 1 : 0]);
    X.row([s + 1, COMPN[P.comp].split(" (")[0] + " " + P.comp.toUpperCase(), CUES.find((q) => q[0] === P.cue)[1], CN(P.ans), good ? "✓ зөв" : "✗ " + CN(truth), F.cn, nf(F.ha, 1)]);
    X.note(good ? `Зөв: ${CN(truth)}` : `Буруу — энэ нь ${CN(truth)}`, !good); X.step(3);
    if (st.ans.length === 6) { const nc = st.ans.filter((q) => q[5]).length; st.rounds.push([P.kind, nc]); if (st.rounds.length > 12) st.rounds.shift(); X.step(4); X.note(`6 тэмдэг бүгд тайлагдлаа: ${nc}/6 зөв`); }
    hl(); board();
  }
  function score() {
    const A = st.ans, nc = A.filter((q) => q[5]).length, comps = new Set(A.map((q) => q[2])), cues = new Set(A.map((q) => q[3])), kinds = new Set(st.rounds.map((r) => r[0]).concat(A.length >= 3 ? [P.kind] : []));
    const best = Math.max(nc, ...st.rounds.map((r) => r[1]));
    const c1 = best, c2 = comps.size >= 2 && [...comps].some((q) => q !== "nat"), c3 = cues.size >= 4, c4 = A.length === 6 || st.rounds.length > 0, c5 = kinds.size >= 2;
    const sc = Math.round(c1 / 6 * 50) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(best >= 5)} Зөв тайлсан: ${best}/6 (${Math.round(c1 / 6 * 50)}/50; лавлах: туршлагатай тайлагч ≥ 85 %)<br>` +
      `${ok(c2)} Байгалийн ба хуурамч өнгийн нийлмэлийг хоёуланг нь ашигласан (${comps.size} хослол, 15)<br>${ok(c3)} Тайлалын ${cues.size} өөр шинж ашигласан (≥ 4, 15)<br>` +
      `${ok(c4)} 6 тэмдгийг бүгдийг тайлсан (10)<br>${ok(c5)} ${kinds.size} төрлийн газарт тайлал хийсэн (≥ 2, 10)<br>` +
      "Хуурамч өнгийн (5-4-3) нийлмэлд ногоон ургамал ойрын ИУ-д хүчтэй ойдог тул улаан, ус хар, хот цэнхэр-саарал болно.");
    X.step(5);
  }
  return {
    title: "Хиймэл дагуулын зураг унших: тайлалын шинж, байгалийн ба хуурамч өнгийн нийлмэл",
    goal: "Оптик хиймэл дагуулын 30 м-ийн олон сувгийн зураг дээрх 6 тэмдэглэсэн объектыг <b>тайлалын 7 шинж</b> (өнгө, бүтэц, хэлбэр, хэмжээ, сүүдэр, хэв маяг, " +
      "байршил)-ээр хэмжиж, <b>тайлалын түлхүүр</b>-тэй тулган таних; <b>байгалийн</b> (4-3-2) ба <b>хуурамч өнгийн</b> (5-4-3, 6-5-4) нийлмэлд объектын өнгө хэрхэн өөрчлөгдөхийг харьцуулах.",
    kit: ["Олон сувгийн зураг 96 × 96 пиксел (30 м), 2.9 × 2.9 км", "3 нийлмэл (4-3-2, 5-4-3, 6-5-4)", "Тайлалын түлхүүр (18 ангилал)", "Тэмдгийн шинжийн хэмжигч",
      "Газрын 3D загвар (мод, барилга)", "Хиймэл дагуул, газрын станц"],
    theory: "<b>Тайлалын шинж:</b> өнгө (тод байдал), бүтэц — жижиг хэлбэрийн давтамж (σ), хэлбэр (шугаман, тэгш өнцөгт, бөөрөнхий), хэмжээ (пикселийн тоо × 900 м²), " +
      "сүүдэр (өндөр биетийн нарны эсрэг тал), хэв маяг (давтагдсан зохион байгуулалт: талбайн мозайк, гудамжны тор), байршил ба холбоо (ус, зам, хөндийтэй харьцах).<br>" +
      "<b>Нийлмэл:</b> R-G-B-д 3 сувгийг өгнө. Байгалийн өнгө — улаан (0.66), ногоон (0.56), хөх (0.48 мкм). ИУ хуурамч өнгө — ойрын ИУ (0.87) → R: эрүүл ургамал NIR-т 40–50 % ойдог тул " +
      "улаан; ус NIR-ийг шингээж хар. SWIR нийлмэл (1.61-0.87-0.66) — чийг, хөрс, барилгыг ялгана; цас SWIR-т бараан.<br>" +
      "<b>Тодосгол:</b> суваг бүрийг 2–98 %-ийн хооронд шугаман сунгана. 1 пиксел = 30 × 30 м = 0.09 га.",
    safety: "Компьютерийн ажил. Зургийн тайллыг хээрийн шалгалт (ground truth)-аар баталгаажуулна; хээрт гарахдаа газрын эзэн, хамгаалалттай газрын зөвшөөрөл авч, " +
      "GPS, газрын зураг, ус, хувцастай, хоёроос доошгүй хүнтэй явна.",
    steps: ["Байгалийн өнгийн (4-3-2) зургаас 6 тэмдэгтэй объектыг олно.", "Тэмдэг сонгож, ойроос харах цонх ба шинжийн хэмжилтийг (өнгө, бүтэц, хэлбэр, хэмжээ …) уншина.",
      "Хуурамч өнгийн (5-4-3, 6-5-4) нийлмэлд шилжүүлж ургамал, ус, барилгын өнгийг харьцуулна.", "Түлхүүртэй тулгаж хариуг, ашигласан гол шинжийг сонгоод «Хариу бүртгэх».",
      "6 тэмдгийг бүгдийг тайлж, өөр төрлийн газарт давтана.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "kind", n: "Газрын бүрхэвч", opts: KINDS, v: "mixed" },
      { k: "comp", n: "Нийлмэл", opts: Object.entries(COMPN), v: "nat" },
      { k: "q", n: "Тэмдэг №", min: 1, max: 6, step: 1, v: 1 },
      { k: "ans", n: "Хариу: энэ объект бол", opts: Object.keys(IK).map((c) => [c, CN(c)]), v: "conifer" },
      { k: "cue", n: "Гол ашигласан шинж", opts: CUES, v: "tone" },
    ],
    actions: [{ k: "ans", n: "Хариу бүртгэх", icon: "tag", pri: true }, { k: "new", n: "Шинэ зураг", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: null,
    cols: ["Тэмдэг", "Нийлмэл", "Шинж", "Хариу", "Үнэн", "Өнгө", "Талбай, га"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.ans = []; st.rounds = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind") { st.ans = []; build(); X.step(0); }
      else if (k === "comp") { paint(); if (P.comp !== "nat") X.step(2); }
      else if (k === "q") { F = feats(); hl(); board(); X.step(1); }
      else board();
    },
    onAction(k) {
      if (k === "ans") answer();
      else if (k === "new") { st.seed = seed0(); st.ans = []; build(); X.note("Шинэ зураг (seed)"); }
      else if (k === "chk") score();
    },
    tick(dt) { sat.tick(clamp(dt, 0, 0.05)); },
    read: () => [["Тэмдэг", `${mi() + 1} / 6`], ["Өнгө", F?.cn ?? "—"], ["Тод байдал", nf(F?.br, 0), "/255"], ["Бүтэц (σ, 5×5)", nf(F?.sd, 1)], ["Хэлбэр", F?.shape ?? "—"],
      ["Талбай", nf(F?.ha, 1), "га"], ["Уснаас зай", nf(F?.dW, 2), "км"], ["Суурингаас зай", F && F.dU < 1e3 ? nf(F.dU, 2) : "—", "км"], ["Хариулсан", `${st.ans.length} / 6`],
      ["Зөв", String(st.ans.filter((q) => q[5]).length)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, ans: st.ans, rounds: st.rounds }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seed = okS(s.seed) ? s.seed : st.seed;
      st.ans = (Array.isArray(s.ans) ? s.ans.slice(0, 6) : []).filter((a) => Array.isArray(a) && a.length >= 6).map((a) => [Math.round(num(a[0], 0, 5, 0)), oneOf(a[1], Object.keys(IK), "grass"),
        oneOf(a[2], Object.keys(COMP), "nat"), oneOf(a[3], CUEK, "tone"), oneOf(a[4], KN, "mixed"), a[5] ? 1 : 0]).filter((a, q, arr) => arr.findIndex((b) => b[0] === a[0]) === q);
      st.rounds = (Array.isArray(s.rounds) ? s.rounds.slice(-12) : []).filter((r) => Array.isArray(r)).map((r) => [oneOf(r[0], KN, "mixed"), Math.round(num(r[1], 0, 6, 0))]);
      build();
    },
    dispose() { WC.clear(); },
  };
};

/* ======================= optic — оптик мэдрэгчийн нягтрал, тойрог зам ======================= */
// тосгоны 512 × 320 м вектор загвар (0.5 м/px суурь канвас): материал бүрийн ойлт [улаан, ногоон, хөх, ойрын ИУ] — сургалтын утга
const OM = { grass: [0.05, 0.09, 0.04, 0.38], dgrass: [0.13, 0.13, 0.08, 0.3], water: [0.03, 0.05, 0.07, 0.01], tree: [0.03, 0.06, 0.03, 0.33], asph: [0.07, 0.07, 0.07, 0.09],
  paint: [0.62, 0.62, 0.6, 0.58], dirt: [0.22, 0.18, 0.14, 0.26], yard: [0.19, 0.16, 0.12, 0.23], fence: [0.15, 0.11, 0.08, 0.19], ger: [0.66, 0.65, 0.62, 0.62],
  roofR: [0.4, 0.08, 0.06, 0.4], roofG: [0.07, 0.2, 0.09, 0.27], roofB: [0.08, 0.13, 0.33, 0.3], carW: [0.58, 0.58, 0.58, 0.52], carK: [0.04, 0.04, 0.05, 0.05],
  carR: [0.42, 0.06, 0.05, 0.4], crop: [0.04, 0.08, 0.03, 0.5], soil: [0.14, 0.11, 0.08, 0.19], stub: [0.26, 0.22, 0.15, 0.31], sheep: [0.47, 0.45, 0.4, 0.47],
  line: [0.6, 0.62, 0.58, 0.55], pitch: [0.05, 0.11, 0.04, 0.43] };
// бай: [нэр, d (критик хэмжээ, м), талбай м² | 0 (шугаман), объектын материал, дэвсгэр]
const TG = { lane: ["Замын тэмдэглэл (0.15 м)", 0.15, 0.45, "paint", "asph"], sheep: ["Хонь (1.2 × 0.6 м)", 0.6, 0.72, "sheep", "grass"],
  car: ["Суудлын машин (4.5 × 1.8 м)", 1.8, 8.1, "carW", "yard"], ger: ["Гэр (Ø 6 м)", 6, 28.3, "ger", "yard"], house: ["Байшин (10 × 8 м)", 8, 80, "roofR", "yard"],
  road: ["Шороон зам (6 м)", 6, 0, "dirt", "grass"], river: ["Гол (30 м)", 30, 0, "water", "grass"], field: ["Тариан талбай (160 × 45 м)", 45, 7200, "crop", "grass"],
  pond: ["Цөөрөм (110 × 60 м)", 60, 5200, "water", "grass"] };
const TGK = Object.keys(TG), PXS = [0.5, 1, 2.5, 5, 10, 15, 30, 60, 100, 250], BITS = [1, 2, 4, 6, 8, 12];
const STN = ["ялгагдахгүй", "цэг болж илэрнэ", "хэлбэрээр танигдана", "нарийн тодорхойлогдоно"], STC = ["#ef4444", "#f59e0b", "#22c55e", "#0ea5e9"];
const SPN = { pan: "Пан (1 суваг, 0.45–0.90 мкм)", rgb: "Байгалийн өнгө (R, G, B)", cir: "Хуурамч өнгө (NIR, R, G)" };
const MU = 398600.4418, RE = 6371, NDET = 12000, NEP = 0.002, OW = 1024, OH = 640, OPX = 2;
const code = (v) => clamp(Math.round(v / 0.8 * 255), 0, 255);
// бүхэл DN-ийн 2 ба 98 %-ийн хувь (гистограммаар — эрэмбэлэхгүй)
function ipct(a, lv) {
  const c = new Uint32Array(lv + 1); for (let k = 0; k < a.length; k++) c[a[k]]++; let s = 0, lo = 0, hi = lv; const n = a.length;
  for (let v = 0; v <= lv; v++) { s += c[v]; if (s >= n * 0.02) { lo = v; break; } } s = 0; for (let v = lv; v >= 0; v--) { s += c[v]; if (s >= n * 0.02) { hi = v; break; } }
  return hi > lo ? [lo, hi] : [lo, lo + 1];
}
function village(seed, sun) {
  const R = rx(hash(seed, 41)), A = cnv(OW, OH), B = cnv(OW, OH), a = A.getContext("2d"), b = B.getContext("2d"), ph = R() * TAU, S = OPX, lay = { ger: [], house: [], car: [], tree: [] };
  const fill = (m, f, al = 1) => { const q = OM[m]; for (const [c, col] of [[a, `rgb(${code(q[0])},${code(q[1])},${code(q[2])})`], [b, `rgb(${code(q[3])},0,0)`]]) { c.globalAlpha = al;
    c.fillStyle = c.strokeStyle = col; f(c); c.globalAlpha = 1; } };
  const shd = (f) => { for (const c of [a, b]) { c.globalAlpha = 0.62; c.fillStyle = "#000000"; f(c); c.globalAlpha = 1; } };
  const sl = 1 / Math.tan(Math.max(8, sun) * D2R), sx = -Math.sin(150 * D2R) * sl * S, sy = Math.cos(150 * D2R) * sl * S; // сүүдэр нарны эсрэг (баруун хойд) тийш
  const ry = (x) => 62 + 22 * Math.sin(x / 70 + ph) + 10 * Math.sin(x / 23 + ph * 2);
  fill("grass", (c) => c.fillRect(0, 0, OW, OH));
  for (let q = 0; q < 140; q++) { const x = R() * 512, y = R() * 320, r = 3 + 10 * R(); fill(R() < 0.6 ? "dgrass" : "grass", (c) => { c.beginPath(); c.ellipse(x * S, y * S, r * S, r * 0.6 * S, R() * 3, 0, TAU);
    c.fill(); }, 0.45); }
  fill("pitch", (c) => c.fillRect(30 * S, 118 * S, 100 * S, 64 * S));
  fill("line", (c) => { c.lineWidth = 0.12 * S; c.strokeRect(31 * S, 119 * S, 98 * S, 62 * S); c.beginPath(); c.moveTo(80 * S, 119 * S); c.lineTo(80 * S, 181 * S); c.stroke(); c.beginPath();
    c.arc(80 * S, 150 * S, 9 * S, 0, TAU); c.stroke(); });
  fill("water", (c) => { c.lineWidth = 30 * S; c.lineCap = "round"; c.beginPath(); for (let x = -10; x <= 522; x += 4) c.lineTo(x * S, ry(x) * S); c.stroke(); });
  fill("water", (c) => { c.beginPath(); c.ellipse(420 * S, 140 * S, 55 * S, 30 * S, 0.15, 0, TAU); c.fill(); });
  for (let q = 0; q < 46; q++) { const x = R() * 512, side = R() < 0.5 ? -1 : 1, y = ry(x) + side * (19 + 7 * R()), r = 2.4 + 1.8 * R(); lay.tree.push([x, y, r]); }
  for (let q = 0; q < 22; q++) { const t = q / 21, x = 335 + 140 * t + 12 * R(), y = 140 + 30 * Math.sin(t * TAU + ph) * 1.25 + 8 * R(); if (Math.hypot((x - 420) / 55, (y - 140) / 30) > 1.25) lay.tree.push([x, y,
    2.2 + 1.6 * R()]); }
  fill("dirt", (c) => { c.lineWidth = 6 * S; c.beginPath(); for (let y = 92; y <= 330; y += 4) c.lineTo((300 + 6 * Math.sin(y / 40)) * S, y * S); c.stroke(); c.beginPath(); c.moveTo(0, 206 * S); c.lineTo(300 * S,
    206 * S); c.stroke(); });
  fill("asph", (c) => c.fillRect(0, 191.5 * S, OW, 9 * S));
  fill("paint", (c) => { for (let x = 0; x < 512; x += 9) c.fillRect(x * S, 195.9 * S, 3 * S, 0.15 * S); });
  fill("crop", (c) => c.fillRect(340 * S, 218 * S, 160 * S, 45 * S)); fill("stub", (c) => c.fillRect(340 * S, 267 * S, 160 * S, 45 * S)); fill("soil", (c) => c.fillRect(250 * S, 120 * S, 36 * S, 60 * S));
  const roofs = ["roofR", "roofG", "roofB"], cars = ["carW", "carK", "carR"];
  for (let r0 = 0; r0 < 2; r0++) for (let c0 = 0; c0 < 8; c0++) { const x = 18 + c0 * 31, y = 214 + r0 * 50, n = r0 * 8 + c0;
    fill("yard", (c) => c.fillRect(x * S, y * S, 29 * S, 44 * S)); fill("fence", (c) => { c.lineWidth = 0.25 * S; c.strokeRect(x * S, y * S, 29 * S, 44 * S); });
    const gx = x + 8 + 12 * R(), gy = y + 8 + 6 * R(); lay.ger.push([gx, gy]);
    if (n === 2 || R() < 0.45) lay.house.push([x + 6 + 8 * R(), y + 26 + 6 * R(), n === 2 ? "roofR" : R.pick(roofs)]);
    if (n === 0 || R() < 0.4) lay.car.push([x + 3 + 20 * R(), y + 36 + 4 * R(), n === 0 ? "carW" : R.pick(cars), R() * 3]); }
  for (let q = 0; q < 40; q++) { const x = 170 + 50 * R(), y = ry(x) + 24 + 14 * R(); lay.sheep = lay.sheep || []; lay.sheep.push([x, y, R() * 3]); }
  // сүүдэр → биет
  for (const [x, y] of lay.ger) shd((c) => { c.beginPath(); c.arc((x + 0) * S + sx * 2.6, y * S + sy * 2.6, 3 * S, 0, TAU); c.fill(); });
  for (const [x, y] of lay.house) shd((c) => c.fillRect((x - 5) * S + sx * 4, (y - 4) * S + sy * 4, 10 * S, 8 * S));
  for (const [x, y, r] of lay.tree) shd((c) => { c.beginPath(); c.arc(x * S + sx * 6, y * S + sy * 6, r * S, 0, TAU); c.fill(); });
  for (const [x, y, rr] of lay.car) shd((c) => { c.save(); c.translate(x * S + sx * 1.4, y * S + sy * 1.4); c.rotate(rr); c.fillRect(-2.25 * S, -0.9 * S, 4.5 * S, 1.8 * S); c.restore(); });
  for (const [x, y] of lay.ger) fill("ger", (c) => { c.beginPath(); c.arc(x * S, y * S, 3 * S, 0, TAU); c.fill(); });
  for (const [x, y, m] of lay.house) fill(m, (c) => c.fillRect((x - 5) * S, (y - 4) * S, 10 * S, 8 * S));
  for (const [x, y, r] of lay.tree) fill("tree", (c) => { c.beginPath(); c.arc(x * S, y * S, r * S, 0, TAU); c.fill(); });
  for (const [x, y, m, rr] of lay.car) fill(m, (c) => { c.save(); c.translate(x * S, y * S); c.rotate(rr); c.fillRect(-2.25 * S, -0.9 * S, 4.5 * S, 1.8 * S); c.restore(); });
  for (const [x, y, rr] of lay.sheep) fill("sheep", (c) => { c.save(); c.translate(x * S, y * S); c.rotate(rr); c.fillRect(-0.6 * S, -0.3 * S, 1.2 * S, 0.6 * S); c.restore(); });
  const dA = a.getImageData(0, 0, OW, OH).data, dB = b.getImageData(0, 0, OW, OH).data, n = OW * OH, Bd = [0, 1, 2, 3].map(() => new Float32Array(n));
  for (let k = 0; k < n; k++) { Bd[0][k] = dA[k * 4] / 255 * 0.8; Bd[1][k] = dA[k * 4 + 1] / 255 * 0.8; Bd[2][k] = dA[k * 4 + 2] / 255 * 0.8; Bd[3][k] = dB[k * 4] / 255 * 0.8; }
  return { B: Bd, lay, ry };
}
M.optic = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [] };
  let V = null, vKey = "", small = null, sm = cnv(8, 8), real = cnv(OW, OH), ovc = cnv(OW, OH), m = null, objs = null;
  const tz = grid(129, 81, 0, 4), D = dio(X, K, G, { at: [-3.9, 0, 0.35], size: 7.2, ow: OW, oh: OH, hx: 3, tag: "Тосгоны газрын загвар (512 × 320 м) — шар тор: мэдрэгчийн нэг пикселийн хэмжээ" });
  const bd = mkBoard(G, "Мэдрэгчийн зураг"), sunM = new T.Mesh(K.ballGeo(), X.mat("#fde047", { e: "#fde047", ei: 1.2 })), sunA = G.arrow([0, -9, 0], [0, -9, 0.1], "#facc15", 0.03);
  sunM.scale.setScalar(0.17); K.root.add(sunM); X.tag(sunM, "Нар — өндрийн өнцгөөр гэрэлтүүлэг ба сүүдрийн урт өөрчлөгдөнө");
  const sat = orbiter(X, K, G, { kind: "opt", gy: gyOf(D), line: footLine(D), name: "Оптик хиймэл дагуул", foot: 0.05, swath: 0.05 });
  const geo = { body: K.geo("grsa-gerb", () => new T.CylinderGeometry(1, 1, 1, 16).translate(0, 0.5, 0)), roof: K.geo("grsa-gerr", () => new T.ConeGeometry(1, 1, 16).translate(0, 0.5, 0)),
    hip: K.geo("grsa-hip", () => new T.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0)) };
  const iG = K.inst(geo.body, 20, { r: 0.8 }), iR = K.inst(geo.roof, 20, { r: 0.8 }), iH = K.inst(K.boxGeo(), 20, { r: 0.7 }), iHr = K.inst(geo.hip, 20, { r: 0.7 }), iC = K.inst(K.boxGeo(), 20, { r: 0.4, m: 0.3 });
  const trees = G.trees(80, { kind: "broad" }), U = 7.2 / 512;
  const orbit = () => { const H = +P.H, a = RE + H, Tm = TAU * Math.sqrt(a ** 3 / MU) / 60, v = Math.sqrt(MU / a), p = +P.px, sw = Math.min(NDET * p / 1000, 2 * H * Math.tan(50 * D2R)), od = 1440 / Tm;
    return { H, Tm, v, vg: v * RE / a, p, sw, od, rev: Math.max(1, 40075 / (sw * od)), ifov: p / (H * 1000) * 1e6, Dap: 1.22 * 0.55e-6 * H * 1000 / p, lv: 2 ** +P.bits }; };
  function terrain() {
    const N = noise(hash(st.seed, 43)); for (let j = 0, k = 0; j < 81; j++) for (let i = 0; i < 129; i++, k++) { const x = i * 4, y = j * 4, dr = Math.abs(y - V.ry(x));
      tz.a[k] = 1300 + 2.2 * N.fbm(x / 120, y / 120, { oct: 3 }) - 2.4 * (1 - clamp((dr - 13) / 8, 0, 1)) - (Math.hypot((x - 420) / 55, (y - 140) / 30) < 1 ? 1.6 : 0); }
    D.build(tz, null, st.seed); const T0 = D.T, at = D.at, pos = (x, y) => [at[0] - T0.W / 2 + x * U, T0.zAt(x / 4, y / 4) - 0.004, at[2] - T0.D / 2 + y * U];
    V.lay.ger.slice(0, 20).forEach(([x, y], q) => { const [px, py, pz] = pos(x, y); iG.set(q, px, py, pz, 3 * U, 1.7 * U * 1.6, 3 * U); iR.set(q, px, py + 1.7 * U * 1.6, pz, 3.1 * U, 1.1 * U * 1.6, 3.1 * U);
      iG.color(q, "#f8fafc"); iR.color(q, "#e7e5e4"); });
    V.lay.house.slice(0, 20).forEach(([x, y, mm], q) => { const [px, py, pz] = pos(x, y); iH.set(q, px, py, pz, 10 * U, 3 * U * 1.6, 8 * U); iHr.set(q, px, py + 3 * U * 1.6, pz, 5.4 / 0.7071 * U, 2 * U * 1.6,
      4.4 / 0.7071 * U);
      iH.color(q, "#e7e5e4"); iHr.color(q, mm === "roofR" ? "#b91c1c" : mm === "roofG" ? "#15803d" : "#1d4ed8"); });
    V.lay.car.slice(0, 20).forEach(([x, y, mm, rr], q) => { const [px, py, pz] = pos(x, y); iC.set(q, px, py, pz, 4.5 * U, 1.5 * U * 1.6, 1.8 * U, -rr); iC.color(q,
      mm === "carW" ? "#f1f5f9" : mm === "carK" ? "#111827" : "#dc2626"); });
    for (let q = 0; q < 80; q++) { const t = V.lay.tree[q]; if (!t) { trees.hide(q); continue; } const [px, py, pz] = pos(t[0], t[1]); trees.set(q, px, py, pz, t[2] * U * 2.4, 0.1); }
  }
  // ул мөрийн бодит өнгө (харагдах) ба пикселийн тор → гадаргын overlay
  function realView() {
    const x = real.getContext("2d"), im = x.createImageData(OW, OH), d = im.data, [r, g, b] = V.B; for (let k = 0; k < OW * OH; k++) { d[k * 4] = clamp(r[k] / 0.3 * 255, 0, 255);
      d[k * 4 + 1] = clamp(g[k] / 0.3 * 255, 0, 255); d[k * 4 + 2] = clamp(b[k] / 0.3 * 255, 0, 255); d[k * 4 + 3] = 255; } x.putImageData(im, 0, 0);
  }
  function overlay() {
    const c = ovc.getContext("2d"), bs = +P.px * OPX; c.drawImage(real, 0, 0); if (bs >= 8) { c.strokeStyle = "rgba(250,204,21,.8)"; c.lineWidth = Math.max(1.5, Math.min(4, bs / 20)); c.beginPath();
      for (let x = 0; x <= OW; x += bs) { c.moveTo(x, 0); c.lineTo(x, OH); } for (let y = 0; y <= OH; y += bs) { c.moveTo(0, y); c.lineTo(OW, y); } c.stroke(); }
    D.drape(ovc, true);
  }
  // мэдрэгчийн зураг: блок дундаж (пиксел) → нарны гэрэлтүүлэг E = sin h → шуугиан → квантчлал (2^b) → 2–98 % тодосголтой харагдац
  function sense() {
    const bs = Math.round(+P.px * OPX), w = Math.ceil(OW / bs), h = Math.ceil(OH / bs), n = w * h, lv = 2 ** +P.bits - 1, E = Math.sin(+P.sun * D2R), R = KIT.rng(hash(st.seed, bs, +P.bits));
    const bandIx = P.spec === "pan" ? [[0, 1, 2, 3]] : P.spec === "rgb" ? [[0], [1], [2]] : [[3], [0], [1]], out = bandIx.map(() => new Float32Array(n));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x0 = i * bs, y0 = j * bs, x1 = Math.min(OW, x0 + bs), y1 = Math.min(OH, y0 + bs), cnt = (x1 - x0) * (y1 - y0), k = j * w + i;
      bandIx.forEach((ix, q) => { let s = 0; for (let y = y0; y < y1; y++) { const r0 = y * OW; for (const b of ix) { const A = V.B[b]; for (let x = x0; x < x1; x++) s += A[r0 + x]; } }
        const rho = s / (cnt * ix.length), nz = (R() + R() + R() - 1.5) * 2 * NEP; out[q][k] = Math.round(clamp((rho + nz) * E / 0.8, 0, 1) * lv); }); }
    if (sm.width !== w || sm.height !== h) { sm.width = w; sm.height = h; } const x = sm.getContext("2d"), im = x.createImageData(w, h), d = im.data, lohi = out.map((a) => ipct(a, lv)); const used = new Set();
    for (let k = 0; k < n; k++) { for (let q = 0; q < 3; q++) { const qq = Math.min(q, out.length - 1), [lo, hi] = lohi[qq]; d[k * 4 + q] = clamp(Math.round((out[qq][k] - lo) / ((hi - lo) || 1) * 255), 0, 255); }
      d[k * 4 + 3] = 255; if (used.size < 5000) used.add(out[0][k]); }
    x.putImageData(im, 0, 0); small = { w, h, levels: used.size };
  }
  // бай ялгагдах эсэх: f — пиксел дэх объектын хувь, ΔDN = f·|Δρ|·E/0.8·(2^b − 1); илрэх: ΔDN ≥ 3σ; танигдах: d/p ≥ 3; тодорхойлогдох: d/p ≥ 6
  function judge(tg = P.tg, o = null) {
    const [, d, ar, mo, mb] = TG[tg], p = o ? o.p : +P.px, bits = o ? o.bits : +P.bits, spec = o ? o.spec : P.spec, sun = o ? o.sun : +P.sun, lv = 2 ** bits - 1, E = Math.sin(sun * D2R);
    const A = OM[mo], Bk = OM[mb], dr = spec === "pan" ? Math.abs((A[0] + A[1] + A[2] + A[3]) - (Bk[0] + Bk[1] + Bk[2] + Bk[3])) / 4 : Math.max(...(spec === "rgb" ? [0, 1, 2] : [3, 0,
      1]).map((q) => Math.abs(A[q] - Bk[q])));
    const f = ar ? Math.min(1, ar / (p * p)) : Math.min(1, d / p), dn = f * dr * E / 0.8 * lv, sg = Math.sqrt((NEP * E / 0.8 * lv) ** 2 + 1 / 12), det = dn >= 3 * sg, r = d / p;
    return { d, r, f, dn, sg, s: !det ? 0 : r >= 6 ? 3 : r >= 3 ? 2 : 1 };
  }
  function scene3d() {
    const T0 = D.T, c = T0.c2w(64, 40, 0), e = +P.sun * D2R, az = 150 * D2R, dir = new T.Vector3(Math.sin(az) * Math.cos(e), Math.sin(e), -Math.cos(az) * Math.cos(e)), s = c.clone().addScaledVector(dir, 3.3);
    sunM.position.copy(s); sunA.set(s.clone().addScaledVector(dir, -0.3), c.clone().addScaledVector(dir, 0.3)); sat.foot = sat.swath = Math.max(0.05, +P.px * U);
  }
  function build() { const key = st.seed + "|" + P.sun; if (key !== vKey) { vKey = key; V = village(st.seed, +P.sun); realView(); terrain(); } sense(); m = judge(); overlay(); scene3d(); board(); }
  function upd() { sense(); m = judge(); overlay(); scene3d(); board(); }
  function board() {
    const c = bd.ctx, Wb = bd.cw, o = orbit(), X0 = 12, Y0 = 56, IW = 640, IH = 400; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, Wb, bd.ch);
    bHead(c, Wb, `Мэдрэгчийн зураг: пиксел ${nf(o.p)} м · ${P.bits} бит · ${SPN[P.spec].split(" (")[0]}`, `${small.w} × ${small.h} пиксел`); bImg(c, sm, X0, Y0, IW, IH, false);
    sBar(c, X0 + 18, Y0 + IH - 18, IW / 512, 100); nArrow(c, X0 + IW - 24, Y0 + 40);
    const t = TG[P.tg]; c.fillStyle = "#ffffff"; c.fillRect(X0, Y0 + IH + 12, IW, 152); c.strokeStyle = "#cbd5e1"; c.strokeRect(X0, Y0 + IH + 12, IW, 152);
    tx(c, `Бай: ${t[0]}`, X0 + 12, Y0 + IH + 34, { s: 20, w: 800, c: "#0f172a", max: IW - 24 });
    lines(c, [`Объект / пиксел: d/p = ${nf(m.r, 2)}  ·  пиксел дэх объектын хувь f = ${nf(m.f * 100, m.f < 0.1 ? 2 : 0)} %`,
      `Дохио ΔDN = ${nf(m.dn, 2)}  ·  шуугиан σ = ${nf(m.sg, 2)} DN  ·  илрэх босго 3σ = ${nf(3 * m.sg, 2)}`, `Ашигласан түвшин: ${small.levels} / ${o.lv}`], X0 + 12, Y0 + IH + 64, 26, { s: 17, w: 600, c: "#334155",
        max: IW - 24 });
    c.fillStyle = STC[m.s]; c.fillRect(X0 + 12, Y0 + IH + 130, 18, 18); tx(c, `Шалгуураар: ${STN[m.s]}`, X0 + 38, Y0 + IH + 140, { s: 19, w: 800, c: "#0f172a", max: IW - 60 });
    const RX = 666, RW = Wb - RX - 12, rows = [["Тойргийн өндөр", nf(o.H) + " км"], ["Тойргийн үе", nf(o.Tm, 1) + " мин"], ["Газрын хурд", nf(o.vg, 2) + " км/с"], ["IFOV", nf(o.ifov, 2) + " мкрад"],
      ["Зурвасын өргөн", nf(o.sw, o.sw < 10 ? 1 : 0) + " км"], ["Дахин харах", nf(o.rev, 1) + " хоног"], ["Дурангийн Ø ≥", nf(o.Dap, 2) + " м"], ["Радиометр", `${P.bits} бит = ${nf(o.lv)} түвшин`],
      ["100 км зураг", KIT.bytes((1e5 / o.p) ** 2 * (P.spec === "pan" ? 1 : 3) * +P.bits / 8)]];
    KIT.table(c, RX, Y0, RW, 31, ["Мэдрэгч, тойрог", "Утга"], rows, { s: 15, cw: [1.15, 1] });
    const pts = PXS.map((p) => { const sw = Math.min(NDET * p / 1000, 2 * o.H * Math.tan(50 * D2R)); return [p, Math.max(1, 40075 / (sw * o.od))]; });
    KIT.plot(c, RX, Y0 + 324, RW, Wb > 0 ? 250 : 0, [{ pts, c: "#2563eb", w: 3 }, { pts: [[o.p, o.rev]], c: "#ef4444", line: false, dots: 7 }],
      { logx: true, logy: true, s: 13, xl: "Пиксел, м", yl: "Дахин харах, хоног", xf: (v) => nf(v), yf: (v) => nf(v) }); bd.dirty();
  }
  function rec() {
    const o = orbit(); st.log.push([o.p, +P.bits, P.spec, o.H, +P.sun, P.tg, m.s, P.see === "none" ? -1 : +P.see]); if (st.log.length > 60) st.log.shift();
    const see = P.see === "none" ? "—" : STN[+P.see], agree = P.see === "none" ? "—" : +P.see === m.s ? "✓" : "✗";
    X.row([nf(o.p), `${P.bits} бит`, P.spec.toUpperCase(), TG[P.tg][0].split(" (")[0], nf(m.r, 2), STN[m.s], see, agree, nf(o.sw, o.sw < 10 ? 1 : 0), nf(o.rev, 1)]);
    X.plot(P.see === "none" || +P.see === m.s ? 0 : 1, Math.log10(o.p), clamp(m.r, 1e-3, 1e4)); X.note(`Бүртгэв: ${nf(o.p)} м — ${TG[P.tg][0].split(" (")[0]}: ${STN[m.s]}`); X.step(1);
  }
  function score() {
    const L0 = st.log, ps = new Set(L0.map((r) => r[0])), byT = {}; L0.forEach((r) => { (byT[r[5]] ||= new Set()).add(r[6] >= 2 ? "y" : "n"); });
    const thr = Object.values(byT).filter((s) => s.size === 2).length, jd = L0.filter((r) => r[7] >= 0), ag = jd.filter((r) => r[7] === r[6]).length;
    const bitC = Object.values(L0.reduce((o, r) => { (o[r[0] + r[5]] ||= new Set()).add(r[1]); return o; }, {})).some((s) => s.size >= 2 && [...s].some((b) => b <= 2));
    const spC = Object.values(L0.reduce((o, r) => { (o[r[0] + r[5]] ||= new Set()).add(r[2]); return o; }, {})).some((s) => s.size >= 2),
      env = new Set(L0.map((r) => r[3])).size >= 2 || new Set(L0.map((r) => r[4])).size >= 2;
    const c1 = ps.size >= 6, c2 = thr >= 3, c3 = jd.length >= 5 && ag / jd.length >= 0.7, sc = (c1 ? 20 : 0) + (c2 ? 25 : 0) + (c3 ? 20 : 0) + (bitC ? 10 : 0) + (spC ? 15 : 0) + (env ? 10 : 0), o = orbit();
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${ps.size} өөр пикселийн хэмжээгээр бүртгэсэн (≥ 6, 20)<br>${ok(c2)} ${thr} байд ялгагдах/ялгагдахгүй хилийг олсон (≥ 3, 25)<br>` +
      `${ok(c3)} Нүдээр хийсэн дүгнэлт шалгууртай ${jd.length ? Math.round(ag / jd.length * 100) : 0} % таарсан (≥ 5 мөр, ≥ 70 %, 20)<br>${ok(bitC)} Радиометрийн нягтралыг (≤ 2 бит ба өндөр бит) харьцуулсан (10)<br>` +
      `${ok(spC)} Спектрийн нягтралыг (пан / RGB / хуурамч өнгө) харьцуулсан (15)<br>${ok(env)} Тойргийн өндөр эсвэл нарны өндрийн нөлөөг харьцуулсан (10)<br>` +
      `Лавлах: H = ${nf(o.H)} км → үе ${nf(o.Tm, 1)} мин (Кеплерийн 3-р хууль); 185 км зурвас, 14.6 тойрог/хоногт экватор дээр ≈ 15–16 хоногт дахин харна; дифракцын хязгаар p ≈ 1.22·λ·H/D.`);
    X.step(5);
  }
  return {
    title: "Оптик мэдрэгчийн нягтрал: пикселийн хэмжээ, радиометр, спектр, тойрог зам ба зурвас",
    goal: "Оптик хиймэл дагуулын <b>орон зайн</b> (пиксел 0.5–250 м), <b>радиометрийн</b> (1–12 бит), <b>спектрийн</b> (пан, RGB, хуурамч өнгө) нягтралыг өөрчилж тосгоны " +
      "объект (машин, гэр, байшин, зам, гол, талбай) <b>ялгагдах эсэх</b>-ийг хэмжих; тойргийн өндрөөс үе, хурд, зурвасын өргөн, <b>дахин харах хугацаа</b> (цаг хугацааны нягтрал), " +
      "нарны өндрөөс гэрэлтүүлэг ба сүүдэр хэрхэн хамаарахыг тооцох.",
    kit: ["Тосгоны вектор загвар 512 × 320 м (0.5 м суурь)", "Шугаман мэдрэгч (12 000 детектор)", "Пиксел 0.5–250 м, 1–12 бит", "Пан / RGB / хуурамч өнгө", "Тойргийн тооцоолуур",
      "Жонсоны шалгуур (илрэх, таних, тодорхойлох)"],
    theory: "<b>Орон зайн нягтрал:</b> GSD = H·IFOV; дурангийн дифракцын хязгаар p ≈ 1.22·λ·H/D. Пикселийн утга — түүнд багтах бүх объектын ойлтын талбайн жинтэй дундаж: " +
      "жижиг объект пикселийн f = A/p² хувийг эзэлж, дохио ΔDN = f·|Δρ|·E/ρ<sub>max</sub>·(2<sup>b</sup> − 1) болно.<br>" +
      "<b>Шалгуур (Жонсоны хялбаршуулсан, сургалтын):</b> илрэх — ΔDN ≥ 3σ (тод объект пикселээс жижиг ч цэг болж харагдана); таних — d/p ≥ 3; тодорхойлох — d/p ≥ 6.<br>" +
      "<b>Радиометр:</b> 2<sup>b</sup> түвшин; бага бит + нам нар (E = sin h) → бага тодосгол. <b>Спектр:</b> пан нь нэг өргөн суваг — өнгөөр ялгах боломж алга; ойрын ИУ ногоон ургамал ба ногоон дээврийг ялгана.<br>" +
      "<b>Тойрог:</b> T = 2π√(a³/μ), μ = 398 600 км³/с², a = 6 371 + H; зурвас = N<sub>дет</sub>·p (харах өнцөг ≤ 100°); дахин харах ≈ 40 075 / (зурвас × тойрог/хоног) — " +
      "нарийн пиксел ↔ нарийн зурвас ↔ урт давтамж.",
    safety: "Компьютерийн ажил. Өндөр нягтралтай зургаар хувь хүний орон сууц, хашааг харах нь хувийн нууцад хамаарна — зөвхөн зөвшөөрөгдсөн зорилгоор ашиглана; " +
      "цэргийн болон хамгаалалттай объектын зураг тараахыг хуулиар хязгаарлана.",
    steps: ["Пикселийг 0.5 → 250 м болгон өөрчилж, зураг ба гадарга дээрх шар торыг харьцуулна.", "Бай сонгож, нүдээр дүгнэлтээ («Миний дүгнэлт») сонгоод «Хэмжилт бүртгэх».",
      "Бай бүрийн ялгагдах/ялгагдахгүй болох пикселийн хилийг олно.", "Радиометрийг 1–2 бит, спектрийг пан болгож ялгааг бүртгэнэ (талбай, гэр).",
      "Тойргийн өндөр ба нарны өндрийг өөрчилж зурвас, дахин харах, сүүдрийг харьцуулна.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "px", n: "Пикселийн хэмжээ (GSD)", opts: PXS.map((p) => [p, nf(p) + " м"]), v: 10 },
      { k: "bits", n: "Радиометрийн нягтрал", opts: BITS.map((b) => [b, `${b} бит (${nf(2 ** b)} түвшин)`]), v: 8 },
      { k: "spec", n: "Спектрийн горим", opts: Object.entries(SPN), v: "rgb" },
      { k: "tg", n: "Бай (объект)", opts: TGK.map((k) => [k, TG[k][0]]), v: "car" },
      { k: "see", n: "Миний дүгнэлт (нүдээр)", opts: [["none", "— сонгоогүй"]].concat(STN.map((s, q) => [String(q), s])), v: "none" },
      { k: "H", n: "Тойргийн өндөр", u: "км", min: 400, max: 900, step: 50, v: 700 },
      { k: "sun", n: "Нарны өндөр", u: "°", min: 10, max: 70, step: 5, v: 45 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ тосгон", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "log₁₀ (пикселийн хэмжээ, м)", y: "Объект / пиксел (d/p)", type: "scatter", logy: true, series: [{ n: "Дүгнэлт таарсан", c: "#16a34a" }, { n: "Таараагүй", c: "#dc2626" }],
      lines: [{ y: 1, n: "1 пиксел", c: "#f59e0b" }, { y: 3, n: "таних (3)", c: "#22c55e" }, { y: 6, n: "тодорхойлох (6)", c: "#0ea5e9" }] },
    cols: ["Пиксел, м", "Бит", "Спектр", "Бай", "d/p", "Шалгуур", "Миний дүгнэлт", "Таарсан", "Зурвас, км", "Давтамж, хоног"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; vKey = ""; X.clearRows(); X.plotClear(); X.result(null); build(); },
    onParam(k) {
      if (k === "sun") { build(); X.step(4); } else if (k === "H") { board(); X.step(4); } else if (k === "see") board();
      else { upd(); X.step(k === "px" ? 0 : k === "tg" ? 2 : 3); }
    },
    onAction(k) { if (k === "rec") rec(); else if (k === "new") { st.seed = seed0(); vKey = ""; build(); X.note("Шинэ тосгоны загвар (seed)"); } else if (k === "chk") score(); },
    tick(dt) { sat.tick(clamp(dt, 0, 0.05)); },
    read: () => { const o = orbit(); return [["Пиксел (GSD)", nf(o.p), "м"], ["IFOV", nf(o.ifov, 2), "мкрад"], ["Зурвасын өргөн", nf(o.sw, o.sw < 10 ? 1 : 0), "км"], ["Дахин харах", nf(o.rev, 1), "хоног"],
      ["Тойргийн үе", nf(o.Tm, 1), "мин"], ["Дурангийн Ø (дифракц)", nf(o.Dap, 2), "м"], ["Объект / пиксел", nf(m?.r, 2)], ["Дохио ΔDN", nf(m?.dn, 2)], ["Шалгуураар", m ? STN[m.s] : "—"]]; },
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-60) : []).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [oneOf(r[0], PXS, 10), oneOf(r[1], BITS, 8), oneOf(r[2], ["pan", "rgb", "cir"], "rgb"),
        num(r[3], 400, 900, 700), num(r[4], 10, 70, 45), oneOf(r[5], TGK, "car"), Math.round(num(r[6], 0, 3, 0)), Math.round(num(r[7], -1, 3, -1))]);
      if (sd !== st.seed) { st.seed = sd; vKey = ""; } build();
    },
    dispose() {},
  };
};

/* ======================= multi — мультиспектрийн шинжилгээ ======================= */
const MCOMP = { nat: ["Байгалийн өнгө (4-3-2)", ["b4", "b3", "b2"]], cir: ["Хуурамч өнгө, ургамал (5-4-3)", ["b5", "b4", "b3"]], agr: ["Хөдөө аж ахуй (6-5-2)", ["b6", "b5", "b2"]],
  swir: ["Хот, геологи (7-6-4)", ["b7", "b6", "b4"]], lw: ["Хуурай газар / ус (5-6-4)", ["b5", "b6", "b4"]], cust: ["Дурын (R, G, B-г сонгоно)", null] };
const STR = [["none", "Тодосголгүй (ойлт 0–1)"], ["mm", "Мин–макс шугаман"], ["p2", "2–98 % шугаман"], ["sd", "±2σ шугаман"], ["eq", "Хистограммын тэгшитгэл"]];
const SEAS = [[120, "Хавар (4-р сар)"], [200, "Зун (7-р сар)"], [275, "Намар (10-р сар)"]], SEAK = SEAS.map((s) => s[0]);
const PAIRS = [["water", "wetland"], ["water", "turbid"], ["grass", "crop"], ["urban", "soil"], ["conifer", "broadleaf"], ["sand", "soil"], ["drygrass", "soil"], ["snow", "rock"], ["snow", "ice"]];
const PK = PAIRS.map((p) => p.join("-")), CCOL = ["#2563eb", "#16a34a", "#dc2626", "#9333ea", "#ea580c", "#0891b2"], BSH = (k) => String(OPTB.findIndex((b) => b.k === k) + 1);
M.multi = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), curves: [], log: [] };
  let W = null, R0 = null, Fm = null, sep = [], cur = null, mkC = null; const img = cnv(N0, N0);
  const D = dio(X, K, G, { tag: "Газрын гадарга (нийлмэл наасан) — дарж спектр унших курсор тавина" }), bd = mkBoard(G, "Олон сувгийн шинжилгээ");
  const sat = orbiter(X, K, G, { kind: "opt", gy: gyOf(D), line: footLine(D, "#a7f3d0"), beam: "#a7f3d0", name: "Олон сувгийн хиймэл дагуул" }), lbl = X.label("", [0, 0, 0], { cls: "hot" });
  D.onPick((i, j) => { X.setParam("px", Math.round(i / (N0 - 1) * 100)); X.setParam("py", Math.round(j / (N0 - 1) * 100)); probe(); board(); X.step(2); });
  const bands = () => [P.r, P.g, P.b], ij = () => [Math.round(clamp(+P.px, 0, 100) / 100 * (N0 - 1)), Math.round(clamp(+P.py, 0, 100) / 100 * (N0 - 1))];
  const pairs = () => PK.filter((k) => k.split("-").every((c) => W.lc.cls.includes(c)));
  function build() {
    W = world(st.seed, P.kind, { doy: +P.season }); D.build(W.z, W.lc, st.seed); if (!mkC) mkC = D.T.mark(0, 0, "#ef4444", 1.2);
    const pv = pairs(); X.paramVis?.("pair", true, pv); if (!pv.includes(P.pair) && pv.length) X.setParam("pair", pv[0]); stats(); paint();
  }
  // ангиллын хосын ялгарал суваг бүрээр: M = |μ₁ − μ₂| / (σ₁ + σ₂) (M > 1 — сайн ялгарна)
  function stats() {
    const [a, b] = String(P.pair).split("-"), ia = W.lc.cls.indexOf(a), ib = W.lc.cls.indexOf(b), cv = W.lc.cover;
    sep = OPTB.map((Bd) => { const A = W.S.b[Bd.k]; let n1 = 0, s1 = 0, q1 = 0, n2 = 0, s2 = 0, q2 = 0;
      for (let k = 0; k < A.length; k++) { const c = cv[k], v = A[k]; if (c === ia) { n1++; s1 += v; q1 += v * v; } else if (c === ib) { n2++; s2 += v; q2 += v * v; } }
      if (ia < 0 || ib < 0 || n1 < 5 || n2 < 5) return NaN; const m1 = s1 / n1, m2 = s2 / n2, d1 = Math.sqrt(Math.max(0, q1 / n1 - m1 * m1)), d2 = Math.sqrt(Math.max(0, q2 / n2 - m2 * m2));
      return Math.abs(m1 - m2) / Math.max(1e-6, d1 + d2); });
  }
  function paint() { R0 = compose(W.S, bands(), P.str, null, img); D.drape(img, false); Fm = metrics(); probe(); board(); }
  function metrics() {
    const D0 = R0.D, n = N0 * N0, hOut = [0, 1, 2].map(() => new Float32Array(32)); let sd = 0, lv = 0;
    for (let q = 0; q < 3; q++) { let s = 0, ss = 0; const seen = new Uint8Array(256); for (let k = 0; k < n; k++) { const v = D0[k * 4 + q]; s += v; ss += v * v; seen[v] = 1; hOut[q][v >> 3]++; }
      const m = s / n; sd += Math.sqrt(Math.max(0, ss / n - m * m)); for (let v = 0; v < 256; v++) lv += seen[v]; }
    const hIn = bands().map((bk) => { const a = W.S.b[bk], h = new Float32Array(30); for (let k = 0; k < n; k++) h[Math.min(29, Math.floor(a[k] / 0.6 * 30))]++; return h; });
    const ms = bands().map((bk) => sep[OPTB.findIndex((b) => b.k === bk)]).filter(Number.isFinite), fin = sep.map((v, q) => [v, q]).filter((p) => Number.isFinite(p[0]));
    return { sd: sd / 3, lv: lv / 3, hIn, hOut, Mc: ms.length ? Math.max(...ms) : NaN, best: fin.length ? fin.reduce((a, b) => (b[0] > a[0] ? b : a))[1] : -1 };
  }
  function probe() {
    const [i, j] = ij(), k = j * N0 + i; cur = { i, j, k, cls: W.lc.cls[W.lc.cover[k]], r: OPTB.map((b) => W.S.b[b.k][k]) }; cur.ndvi = (cur.r[4] - cur.r[3]) / ((cur.r[4] + cur.r[3]) || 1);
    D.T.place(mkC, i, j); const v = D.T.c2w(i, j, 0.72); lbl.pos = [v.x, v.y, v.z]; lbl.set("Курсор: " + CN(cur.cls));
  }
  const seaN = (d) => (SEAS.find((s) => s[0] === d) || SEAS[1])[1].split(" (")[0];
  const curvePts = (c) => { const W2 = world(st.seed, c[3], { doy: c[2] }), k = c[1] * N0 + c[0]; return OPTB.map((b) => [b.lam, +W2.S.b[b.k][k].toFixed(4)]); };
  const curveCls = (c) => { const W2 = world(st.seed, c[3], { doy: c[2] }); return W2.lc.cls[W2.lc.cover[c[1] * N0 + c[0]]]; };
  function replot() { X.chartCfg({ series: st.curves.map((c, q) => ({ n: `${CN(curveCls(c))} (${seaN(c[2])})`, c: CCOL[q % 6] })) }); st.curves.forEach((c, q) => X.plotSet(q, curvePts(c))); }
  function board() {
    const c = bd.ctx, Wb = bd.cw, [a, b] = String(P.pair).split("-"), sn = STR.find((s) => s[0] === P.str)[1]; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, Wb, bd.ch);
    bHead(c, Wb, `R = ${BSH(P.r)} · G = ${BSH(P.g)} · B = ${BSH(P.b)} — ${MCOMP[P.comp][0].split(" (")[0]}`, sn); bImg(c, img, 12, 56, 512, 512);
    const px = 512 / N0, cx = 12 + (cur.i + 0.5) * px, cy = 56 + (cur.j + 0.5) * px; c.strokeStyle = "#ffffff"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - 16, cy); c.lineTo(cx - 5, cy);
    c.moveTo(cx + 5, cy); c.lineTo(cx + 16, cy); c.moveTo(cx, cy - 16); c.lineTo(cx, cy - 5); c.moveTo(cx, cy + 5); c.lineTo(cx, cy + 16); c.stroke(); c.strokeStyle = "#ef4444"; c.lineWidth = 1.5; c.stroke();
    sBar(c, 30, 548, px / CELL, 1000); nArrow(c, 498, 96);
    tx(c, `Курсор: ${CN(cur.cls)} · NDVI ${nf(cur.ndvi, 2)}`, 12, 600, { s: 18, w: 800, c: "#0f172a", max: 512 });
    tx(c, `Тодосгол σ = ${nf(Fm.sd, 1)} · түвшин ${nf(Fm.lv, 0)} / 256`, 12, 626, { s: 16, w: 600, c: "#334155", max: 512 });
    const RX = 540, RW = Wb - RX - 12, CC = ["#dc2626", "#16a34a", "#2563eb"], nm = ["R", "G", "B"];
    KIT.plot(c, RX, 50, RW, 182, Fm.hIn.map((h, q) => ({ pts: Array.from(h, (v, k) => [(k + 0.5) / 30 * 0.6, v]), c: CC[q], w: 3, n: `${nm[q]}: ${BSH(bands()[q])}` })),
      { s: 13, xl: "Ойлт (оролтын хистограмм)", xr: [0, 0.6], yf: (v) => KIT.si(v), lines: P.str === "none" ? [] : [{ x: clamp(R0.F[0].lo, 0, 0.6), c: "#dc2626" }, { x: clamp(R0.F[0].hi, 0, 0.6), c: "#dc2626" }] });
    KIT.plot(c, RX, 236, RW, 182, Fm.hOut.map((h, q) => ({ pts: Array.from(h, (v, k) => [k * 8 + 4, v]), c: CC[q], w: 3 })), { s: 13, xl: "Гаралт 0–255 (тодосгосны дараа)", xr: [0, 255], yf: (v) => KIT.si(v),
      legend: false });
    tx(c, `Ялгарал M: ${CN(a)} ↔ ${CN(b)}`, RX, 438, { s: 16, w: 800, c: "#0f172a", max: RW });
    const inC = new Set(bands()); KIT.bars(c, RX, 452, RW, 182, sep.map((v, q) => [`${q + 1} ${OPTB[q].name.split(" (")[0]}`, Number.isFinite(v) ? v : 0, inC.has(OPTB[q].k) ? "#2563eb" : "#94a3b8",
      Number.isFinite(v) ? nf(v, 2) : "—"]), { s: 13, max: Math.max(2, ...sep.filter(Number.isFinite)), lw: 0.42 }); bd.dirty();
  }
  function setComp() { const b = MCOMP[P.comp][1]; if (!b) return; X.setParam("r", b[0]); X.setParam("g", b[1]); X.setParam("b", b[2]); }
  function rec() {
    const nm = `${BSH(P.r)}-${BSH(P.g)}-${BSH(P.b)}`; st.log.push([nm, P.comp, P.str, +P.season, P.pair, +Fm.sd.toFixed(2), Number.isFinite(Fm.Mc) ? +Fm.Mc.toFixed(3) : -1, Fm.best]);
    if (st.log.length > 60) st.log.shift(); const [a, b] = String(P.pair).split("-");
    X.row([nm, MCOMP[P.comp][0].split(" (")[0], STR.find((s) => s[0] === P.str)[1].split(" (")[0], seaN(+P.season), nf(Fm.sd, 1), nf(Fm.lv, 0), `${CN(a)}/${CN(b)}`, nf(Fm.Mc, 2),
      Fm.best >= 0 ? String(Fm.best + 1) : "—"]); X.note(`Бүртгэв: ${nm}, тодосгол σ = ${nf(Fm.sd, 1)}`); X.step(3);
  }
  function addCurve() {
    if (st.curves.length >= 6) { X.note("Хамгийн ихдээ 6 спектр — «Спектр арилгах»", true); return; }
    st.curves.push([cur.i, cur.j, +P.season, P.kind]); replot(); X.note(`Спектр нэмэв: ${CN(cur.cls)}`); X.step(2);
  }
  function score() {
    const cls = new Set(st.curves.map(curveCls)), comps = new Set(st.log.map((r) => r[0])), hasN = st.log.some((r) => r[0] === "4-3-2"), hasF = st.log.some((r) => r[0] !== "4-3-2");
    const strs = new Set(st.log.map((r) => r[2])), sdN = st.log.filter((r) => r[2] === "none").map((r) => r[5]), sdS = st.log.filter((r) => r[2] === "p2" || r[2] === "eq").map((r) => r[5]);
    const c3 = strs.size >= 3 && sdN.length > 0 && sdS.length > 0 && Math.max(...sdS) > Math.max(...sdN), seas = new Set(st.curves.map((c) => c[2]).concat(st.log.map((r) => r[3])));
    const c4 = st.log.some((r) => r[6] > 1 && r[7] >= 0 && r[0].split("-").includes(String(r[7] + 1))), c1 = cls.size >= 4, c2 = comps.size >= 3 && hasN && hasF, c5 = seas.size >= 2;
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${cls.size} ангиллын спектрийн муруй бүртгэсэн (≥ 4, 25)<br>${ok(c2)} ${comps.size} хослол, байгалийн ба хуурамч өнгийг хоёуланг (≥ 3, 20)<br>` +
      `${ok(c3)} Тодосголгүй ба тодосгосон зургийн σ-г харьцуулсан (≥ 3 арга, σ өссөн, 20)<br>${ok(c4)} Хосыг M > 1-ээр ялгах хамгийн сайн суваг орсон хослол бүртгэсэн (20)<br>` +
      `${ok(c5)} ${seas.size} улиралд хэмжсэн (≥ 2, 15)<br>Лавлах: ногоон ургамал улаанд (0.66 мкм) 3–5 %, ойрын ИУ-д (0.87) 40–50 % ойно; ус ИУ-д ≈ 0; цас SWIR-т (1.6) огцом буурна.`);
    X.step(5);
  }
  return {
    title: "Мультиспектрийн шинжилгээ: спектрийн муруй, сувгийн хослол, хистограмм, тодосгол",
    goal: "Оптик хиймэл дагуулын 7 сувгийн зургаас газрын бүрхэвч бүрийн <b>спектрийн муруй</b>-г курсороор уншиж харьцуулах; <b>сувгийн хослол</b> (байгалийн, хуурамч өнгө, " +
      "дурын R-G-B)-оор объектыг тодруулах; <b>хистограмм</b> ба <b>тодосгол</b> (шугаман, 2 %, ±2σ, тэгшитгэл)-ын нөлөөг тоогоор хэмжих; ангиллын хосыг аль суваг хамгийн сайн ялгахыг M индексээр олох.",
    kit: ["7 сувагт зураг 96 × 96 (30 м)", "Бэлэн 5 хослол + дурын R-G-B", "5 төрлийн тодосгол", "Сувгийн хистограмм (оролт, гаралт)", "Спектрийн курсор (≤ 6 муруй)", "Ялгарлын индекс M"],
    theory: "<b>Спектрийн муруй</b> — ойлт ρ(λ). Ногоон ургамал: хлорофилл хөх, улааныг шингээж (ρ<sub>0.66</sub> ≈ 0.04), ойрын ИУ-д эсийн бүтцээс хүчтэй ойно (ρ<sub>0.87</sub> ≈ 0.4); " +
      "SWIR-д навчны ус шингээнэ. Ус ИУ-д бараг 0; хөрс λ-тай жигд өснө; цас үзэгдэх мужид ≈ 0.9, SWIR-т огцом буурна.<br>" +
      "<b>Хослол:</b> 4-3-2 байгалийн; 5-4-3 ургамал улаан; 6-5-2 тариалан; 7-6-4 хот, чулуулаг; 5-6-4 эрэг шугам.<br>" +
      "<b>Тодосгол:</b> шугаман DN' = 255·(ρ − a)/(b − a) (мин–макс, 2–98 % эсвэл μ ± 2σ хязгаараар); тэгшитгэл — хуримтлагдсан хистограммаар (CDF) түвшинг жигд тараана.<br>" +
      "<b>Ялгарал:</b> M = |μ₁ − μ₂| / (σ₁ + σ₂) (Кауфман–Ремер): M > 1 — сайн, M < 1 — давхцалтай.",
    safety: "Компьютерийн ажил. Тодосгол нь зөвхөн харагдацыг өөрчилдөг — тоон шинжилгээг (индекс, ангилал) анхны ойлтоор хийнэ. Спектрийн муруйг хээрийн спектрометрээр баталгаажуулахдаа " +
      "нарны өндөр ≥ 30°, цэлмэг тэнгэр, цагаан лавлах хавтанг ашиглана.",
    steps: ["Байгалийн өнгө (4-3-2), тодосголгүй зургийг харж хистограммыг уншина.", "Тодосголыг 2–98 % ба тэгшитгэл болгож σ-г «Хослол бүртгэх»-ээр харьцуулна.",
      "Гадарга дээр дарж 4-өөс доошгүй ангиллын спектрийг «Спектр нэмэх»-ээр бүртгэнэ.", "Хуурамч өнгийн хослол (5-4-3, 6-5-2, 7-6-4) болон дурын R-G-B-г туршиж бүртгэнэ.",
      "Ангиллын хосын M-ийг хамгийн их болгох сувгийг олж, хослолд оруулна; өөр улиралд давтана.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "kind", n: "Газрын бүрхэвч", opts: KINDS, v: "mixed" },
      { k: "season", n: "Улирал (зураг авсан)", opts: SEAS, v: 200 },
      { k: "comp", n: "Сувгийн хослол", opts: Object.entries(MCOMP).map(([k, v]) => [k, v[0]]), v: "nat" },
      { k: "r", n: "R (улаан) суваг", opts: BOPT, v: "b4" }, { k: "g", n: "G (ногоон) суваг", opts: BOPT, v: "b3" }, { k: "b", n: "B (хөх) суваг", opts: BOPT, v: "b2" },
      { k: "str", n: "Тодосгол", opts: STR, v: "p2" },
      { k: "pair", n: "Ялгах хос", opts: PAIRS.map((p) => [p.join("-"), `${CN(p[0])} ↔ ${CN(p[1])}`]), v: "grass-crop" },
      { k: "px", n: "Курсор: баруунаас зүүн", u: "%", min: 0, max: 100, step: 1, v: 40 }, { k: "py", n: "Курсор: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 62 },
    ],
    actions: [{ k: "spec", n: "Спектр нэмэх", icon: "plus", pri: true }, { k: "rec", n: "Хослол бүртгэх", icon: "rec" }, { k: "clr", n: "Спектр арилгах", icon: "x" },
      { k: "new", n: "Шинэ зураг", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Долгионы урт, мкм", y: "Ойлт ρ", type: "both", series: [] },
    cols: ["Хослол", "Нэр", "Тодосгол", "Улирал", "σ", "Түвшин", "Хос", "M (хослол)", "Сайн суваг"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.curves = []; st.log = []; X.clearRows(); X.result(null); build(); replot(); },
    onParam(k) {
      if (k === "kind" || k === "season") { build(); if (k === "season") X.step(4); }
      else if (k === "comp") { setComp(); paint(); if (P.comp !== "nat") X.step(3); }
      else if (k === "r" || k === "g" || k === "b") { const pr = Object.keys(MCOMP).find((q) => MCOMP[q][1] && MCOMP[q][1].join() === bands().join()) || "cust";
        if (P.comp !== pr) X.setParam("comp", pr); paint(); X.step(3); }
      else if (k === "str") { paint(); X.step(1); }
      else if (k === "pair") { stats(); Fm = metrics(); board(); X.step(4); }
      else if (k === "px" || k === "py") { probe(); board(); }
    },
    onAction(k) {
      if (k === "spec") addCurve(); else if (k === "rec") rec(); else if (k === "clr") { st.curves = []; replot(); }
      else if (k === "new") { st.seed = seed0(); st.curves = []; build(); replot(); X.note("Шинэ зураг (seed)"); } else if (k === "chk") score();
    },
    tick(dt) { sat.tick(clamp(dt, 0, 0.05)); },
    read: () => [["Курсор", cur ? CN(cur.cls) : "—"], ["Ойлт: улаан / NIR", cur ? `${nf(cur.r[3], 3)} / ${nf(cur.r[4], 3)}` : "—"], ["NDVI", nf(cur?.ndvi, 2)], ["Тодосгол σ (0–255)", nf(Fm?.sd, 1)],
      ["Ашигласан түвшин", nf(Fm?.lv, 0), "/256"], ["Ялгарал M (хослолд)", nf(Fm?.Mc, 2)], ["Хамгийн сайн суваг", Fm && Fm.best >= 0 ? `${Fm.best + 1} — ${OPTB[Fm.best].name.split(" (")[0]}` : "—"],
      ["Спектр", `${st.curves.length} / 6`]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, curves: st.curves, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seed = okS(s.seed) ? s.seed : st.seed;
      st.curves = (Array.isArray(s.curves) ? s.curves.slice(0, 6) : []).filter((c) => Array.isArray(c) && c.length >= 4).map((c) => [Math.round(num(c[0], 0, N0 - 1, 0)), Math.round(num(c[1], 0, N0 - 1, 0)),
        oneOf(c[2], SEAK, 200), oneOf(c[3], KN, "mixed")]);
      st.log = (Array.isArray(s.log) ? s.log.slice(-60) : []).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [/^[1-7]-[1-7]-[1-7]$/.test(r[0]) ? r[0] : "4-3-2",
        oneOf(r[1], Object.keys(MCOMP), "cust"), oneOf(r[2], STR.map((q) => q[0]), "p2"), oneOf(r[3], SEAK, 200), oneOf(r[4], PK, "grass-crop"), num(r[5], 0, 255, 0), num(r[6], -1, 100, -1),
        Math.round(num(r[7], -1, 6, -1))]);
      build(); replot();
    },
    dispose() { WC.clear(); },
  };
};

/* ======================= hyper — гиперспектрийн шинжилгээ ======================= */
const HL = Array.from({ length: 211 }, (_, q) => +(0.4 + q * 0.01).toFixed(2)), HI = (l) => clamp(Math.round((l - 0.4) / 0.01), 0, 210);
const BADB = (l) => (l >= 1.34 && l <= 1.45) || (l >= 1.8 && l <= 1.96) || l > 2.45, GBI = HL.map((_, q) => q).filter((q) => !BADB(HL[q]));
const HEM = ["clay", "iron", "rock", "grass", "drygrass"], LIBK = ["clay", "iron", "rock", "grass", "drygrass", "sand", "soil"];
const LIB = Object.fromEntries(LIBK.map((c) => [c, Float32Array.from(HL, (l) => refl(c, l))]));
const EMS = { full: ["Бүрэн (5): шавар, төмөр, шохойн, ногоон ба хатсан ургамал", HEM], nodry: ["Хатсан ургамалгүй (4)", ["clay", "iron", "rock", "grass"]],
  noveg: ["Ургамалгүй (3): шавар, төмөр, шохойн", ["clay", "iron", "rock"]], wrong: ["Буруу (5): төмрийн оронд элс", ["clay", "sand", "rock", "grass", "drygrass"]] };
const FEAT = { fe: ["Fe³⁺ (0.90 мкм)", 0.75, 0.9, 1.2], clay: ["Al–OH, шавар (2.20 мкм)", 2.1, 2.2, 2.28], carb: ["CO₃, карбонат (2.33 мкм)", 2.26, 2.33, 2.44],
  chl: ["Хлорофилл (0.68 мкм)", 0.55, 0.675, 0.75] }, FK = Object.keys(FEAT), HSIG = 0.003, HSHOW = [["rgb", "Байгалийн өнгө (0.65-0.55-0.47 мкм)"],
  ["swir", "SWIR хуурамч өнгө (2.20-1.65-0.85)"], ["depth", "Шингээлтийн гүний зураг"], ["abund", "Бүрэлдэхүүний хувийн зураг"], ["resid", "Үлдэгдлийн (RMS) зураг"]];
// континуум арилгасан шингээлтийн гүн BD = 1 − R(λc) / Rc(λc), Rc — мөрний хоёр цэгийг холбосон шулуун
const bdOf = (Rf, f) => { const [, a, c, b] = FEAT[f], ra = Rf(a), rb = Rf(b), rc = ra + (rb - ra) * (c - a) / (b - a); return rc > 1e-4 ? Math.max(0, 1 - Rf(c) / rc) : 0; };
const repOf = (Rf) => { const r67 = Rf(0.67), r70 = Rf(0.7), r74 = Rf(0.74), r78 = Rf(0.78), d = r74 - r70; return d > 0.01 ? 700 + 40 * ((r67 + r78) / 2 - r70) / d : NaN; };
function minerals(seed) {
  const n = N0, z = GK.terrain(hash(seed, 61), { n, kind: "canyon", cell: CELL }), s0 = gstats(z), N = noise(hash(seed, 62)), R = rx(hash(seed, 63)), A = HEM.map(() => new Float32Array(n * n));
  const b1 = [0.25 + 0.5 * R(), 0.25 + 0.5 * R()], b2 = [0.2 + 0.6 * R(), 0.2 + 0.6 * R()], bl = (c, r, u, v) => Math.exp(-((u - c[0]) ** 2 + (v - c[1]) ** 2) / (2 * r * r));
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { const u = i / (n - 1), v = j / (n - 1), e = (z.a[k] - s0.min) / ((s0.max - s0.min) || 1);
    const s = [2.4 * e + 0.7 * N.fbm(u * 3, v * 3), 1.8 * bl(b1, 0.16, u, v) + 0.6 * N.fbm(u * 3 + 7, v * 3), 2.3 * bl(b2, 0.09, u, v) + 0.5 * N.fbm(u * 4 - 3, v * 4 + 5),
      2.6 * (1 - e) ** 2 + 0.6 * N.fbm(u * 5 + 11, v * 5) - 0.5].map((q) => Math.exp(q / 0.32)), t = s[0] + s[1] + s[2] + s[3];
    const sr = clamp(0.2 + 0.6 * (0.5 + 0.5 * N.fbm(u * 2.5 + 20, v * 2.5)) + 0.3 * e, 0, 1);
    A[0][k] = s[1] / t; A[1][k] = s[2] / t; A[2][k] = s[0] / t; A[3][k] = s[3] / t * (1 - sr); A[4][k] = s[3] / t * sr; }
  return { z, A };
}
function inv(M0) {
  const n = M0.length, A = M0.map((r, i) => r.concat(Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))));
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; const d = A[c][c] || 1e-12;
    for (let j = 0; j < 2 * n; j++) A[c][j] /= d; for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c]; for (let j = 0; j < 2 * n; j++) A[r][j] -= f * A[c][j]; } }
  return A.map((r) => r.slice(n));
}
// хязгаарлалттай бага квадрат (Σa = 1, a ≥ 0 — идэвхтэй олонлогоор): g = Eᵀx, xx = xᵀx → {a, r2}
function unmixer(ems) {
  const m = ems.length, E = ems.map((c) => Float32Array.from(GBI, (q) => LIB[c][q])), nb = GBI.length, Gm = E.map((a) => E.map((b) => { let s = 0; for (let q = 0; q < nb; q++) s += a[q] * b[q]; return s; }));
  const sub = new Map(); for (let mk = 1; mk < 1 << m; mk++) { const ix = []; for (let q = 0; q < m; q++) if (mk >> q & 1) ix.push(q); const Z = inv(ix.map((a) => ix.map((b) => Gm[a][b])));
    const z1 = Z.map((r) => r.reduce((s, v) => s + v, 0)); sub.set(mk, { ix, Z, z1, s1: z1.reduce((s, v) => s + v, 0) }); }
  const a = new Float64Array(m);
  return { m, E, nb, ems, a, solve(g, xx) {
    let mk = (1 << m) - 1; a.fill(0);
    for (let it = 0; it < m && mk; it++) { const S = sub.get(mk), gs = S.ix.map((q) => g[q]), au = S.Z.map((r) => r.reduce((s, v, q) => s + v * gs[q], 0)), t = (au.reduce((s, v) => s + v, 0) - 1) / (S.s1 || 1e-9);
      let mn = 0, mi = -1; a.fill(0); S.ix.forEach((q, p) => { a[q] = au[p] - S.z1[p] * t; if (a[q] < mn) { mn = a[q]; mi = q; } }); if (mi < 0) break; mk &= ~(1 << mi); a[mi] = 0; }
    let r2 = xx; for (let p = 0; p < m; p++) { r2 -= 2 * a[p] * g[p]; for (let q = 0; q < m; q++) r2 += a[p] * Gm[p][q] * a[q]; } return Math.max(0, r2);
  } };
}
M.hyper = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), spec: [], unm: [], feats: [] };
  let MN = null, U = null, cur = null, mkP = null; const img = cnv(N0, N0), n = N0 * N0;
  const D = dio(X, K, G, { hx: 0.8, tag: "Хавцалтай уулархаг газар (гиперспектрийн зураг наасан) — дарж пикселийн спектр уншина" }), bd = mkBoard(G, "Гиперспектрийн шинжилгээ");
  const sat = orbiter(X, K, G, { kind: "hyp", gy: gyOf(D), line: footLine(D, "#f0abfc"), beam: "#f0abfc", name: "Гиперспектрийн хиймэл дагуул" }), lbl = X.label("", [0, 0, 0], { cls: "hot" });
  const spm = K.sculpt("grsa-fspec", (s) => { for (let q = 0; q < 3; q++) { const a = q * TAU / 3; s.rod([Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16], [0, 0.5, 0], 0.01, "#475569"); }
    s.rbox(0.14, 0.08, 0.1, 0.015, 0, 0.5, 0, "#f59e0b").rod([0.05, 0.54, 0], [0.16, 0.42, 0], 0.008, "#0f172a").cyl(0.018, 0.012, 0.05, 0.16, 0.37, 0, "#1f2937"); });
  X.tag(spm, "Хээрийн спектрометр (гурван хөлтэй) — хиймэл дагуулын спектрийг газар дээр баталгаажуулна");
  D.onPick((i, j) => { X.setParam("px", Math.round(i / (N0 - 1) * 100)); X.setParam("py", Math.round(j / (N0 - 1) * 100)); probe(); board(); X.step(0); });
  const ij = () => [Math.round(clamp(+P.px, 0, 100) / 100 * (N0 - 1)), Math.round(clamp(+P.py, 0, 100) / 100 * (N0 - 1))];
  const pure = (k, q) => { let s = 0; for (let e = 0; e < 5; e++) s += MN.A[e][k] * LIB[HEM[e]][q]; return s; }; // дуу чимээгүй ойлт (211 сувгийн q)
  const Rf = (k) => (l) => { const x = (l - 0.4) / 0.01, q = clamp(Math.floor(x), 0, 209), f = x - q; return pure(k, q) * (1 - f) + pure(k, q + 1) * f; };
  const msR = (k) => OPTB.map((b) => { let s = 0, c = 0; for (let l = b.lam - b.w / 2; l <= b.lam + b.w / 2 + 1e-9; l += 0.01) { s += Rf(k)(clamp(l, 0.4, 2.5)); c++; } return s / (c || 1); });
  const msF = (r) => (l) => { const L0 = OPTB.map((b) => b.lam); if (l <= L0[0]) return r[0]; if (l >= L0[6]) return r[6]; let q = 0; while (l > L0[q + 1]) q++;
    return r[q] + (r[q + 1] - r[q]) * (l - L0[q]) / (L0[q + 1] - L0[q]); };
  function build() { MN = minerals(st.seed); D.build(MN.z, null, st.seed); if (spm.parent !== D.T.g) D.T.g.add(spm); if (!mkP) mkP = D.T.mark(0, 0, "#ef4444", 1); unmix(); paint(); }
  function unmix() {
    U = unmixer(EMS[P.ems][1]); const R = KIT.rng(hash(st.seed, 71)), nb = U.nb, x = new Float32Array(nb), g = new Float64Array(U.m), est = U.ems.map(() => new Float32Array(n)), res = new Float32Array(n),
      Lg = HEM.map((c) => Float32Array.from(GBI, (q) => LIB[c][q]));
    let se = 0, ne = 0, sr = 0;
    for (let k = 0; k < n; k++) { let xx = 0; for (let q = 0; q < nb; q++) { let v = 0; for (let e = 0; e < 5; e++) v += MN.A[e][k] * Lg[e][q]; v += (R() + R() + R() - 1.5) * 2 * HSIG; x[q] = v; xx += v * v; }
      for (let p = 0; p < U.m; p++) { const E = U.E[p]; let s = 0; for (let q = 0; q < nb; q++) s += E[q] * x[q]; g[p] = s; }
      const r2 = U.solve(g, xx); res[k] = Math.sqrt(r2 / nb); sr += res[k]; for (let p = 0; p < U.m; p++) est[p][k] = U.a[p];
      HEM.forEach((c, e) => { const p = U.ems.indexOf(c), d = (p >= 0 ? U.a[p] : 0) - MN.A[e][k]; se += d * d; ne++; }); }
    U.est = est; U.res = res; U.rmse = Math.sqrt(se / ne); U.mres = sr / n;
  }
  function colorize(vals, lo, hi, name) { const L0 = lut(name), x = img.getContext("2d"), im = x.createImageData(N0, N0), d = im.data;
    for (let k = 0; k < n; k++) { const q = Math.round(clamp((vals[k] - lo) / ((hi - lo) || 1), 0, 1) * 255) * 3; d[k * 4] = L0[q]; d[k * 4 + 1] = L0[q + 1]; d[k * 4 + 2] = L0[q + 2]; d[k * 4 + 3] = 255; }
    x.putImageData(im, 0, 0); }
  let rng = [0, 1], legend = "";
  function paint() {
    const v = P.show;
    if (v === "rgb" || v === "swir") { const L1 = v === "rgb" ? [0.65, 0.55, 0.47] : [2.2, 1.65, 0.85], S = { w: N0, h: N0, b: {} }; L1.forEach((l, q) => { const qq = HI(l);
      S.b["x" + q] = Float32Array.from({ length: n }, (_, k) => pure(k, qq)); });
      const al = Float32Array.from([...S.b.x0, ...S.b.x1, ...S.b.x2]).sort(), hi = Math.max(0.05, qs(al, 0.99));
      compose(S, ["x0", "x1", "x2"], "none", new Float32Array(n).fill(0.92 / hi), img); legend = ""; }
    else if (v === "depth") { const a = Float32Array.from({ length: n }, (_, k) => bdOf(Rf(k), P.feat)); rng = [0, Math.max(0.05, gstats(a).max)]; colorize(a, 0, rng[1], "heat"); legend = "BD " + FEAT[P.feat][0];
      if (!st.feats.includes(P.feat)) { st.feats.push(P.feat); } X.step(1); }
    else if (v === "abund") { const p = U.ems.indexOf(P.emv), a = p >= 0 ? U.est[p] : new Float32Array(n); rng = [0, 1]; colorize(a, 0, 1, "viridis");
      legend = `${CN(P.emv)}: хувь 0–1` + (p < 0 ? " (олонлогт алга)" : ""); }
    else { rng = [0, Math.max(HSIG * 3, gstats(U.res).max)]; colorize(U.res, 0, rng[1], "heat"); legend = "Үлдэгдэл RMS (ойлт)"; }
    D.drape(img, true); probe(); board();
  }
  function probe() {
    const [i, j] = ij(), k = j * N0 + i, ms = P.res === "ms", rf = ms ? msF(msR(k)) : Rf(k), dom = HEM.reduce((b, c, e) => (MN.A[e][k] > MN.A[b][k] ? e : b), 0);
    cur = { i, j, k, dom: HEM[dom], bd: Object.fromEntries(FK.map((f) => [f, ms && (f === "clay" || f === "carb") ? NaN : bdOf(rf, f)])), rep: repOf(rf), est: U.ems.map((c, p) => [c, U.est[p][k]]),
      tru: HEM.map((c, e) => [c, MN.A[e][k]]), res: U.res[k] };
    D.T.place(mkP, i, j); D.T.place(spm, i, j); spm.position.x += 0.22; const v = D.T.c2w(i, j, 0.75); lbl.pos = [v.x, v.y, v.z]; lbl.set(`${nf(cur.tru[dom][1] * 100, 0)} % ${CN(HEM[dom])}`);
    plotSpec();
  }
  function plotSpec() {
    const k = cur.k, R = KIT.rng(hash(st.seed, k, 5)), parts = [[], [], []], fit = [[], [], []];
    if (P.res === "ms") msR(k).forEach((v, q) => parts[0].push([OPTB[q].lam, +(v + (R() - 0.5) * 2 * HSIG).toFixed(4)]));
    else HL.forEach((l, q) => { if (BADB(l)) { R(); return; } const p = l < 1.34 ? 0 : l < 1.8 ? 1 : 2, v = pure(k, q) + (R() + R() + R() - 1.5) * 2 * HSIG; parts[p].push([l, +v.toFixed(4)]);
      let fv = 0; U.ems.forEach((c, e) => (fv += U.est[e][k] * LIB[c][q])); fit[p].push([l, +fv.toFixed(4)]); });
    const [, a, , b] = FEAT[P.feat], rf = P.res === "ms" ? msF(msR(k)) : Rf(k), lib = HL.filter((_, q) => q % 3 === 0).map((l) => [l, +refl(P.guess, l).toFixed(4)]);
    parts.forEach((p, q) => X.plotSet(q, p)); fit.forEach((p, q) => X.plotSet(3 + q, P.res === "ms" ? [] : p)); X.plotSet(6, P.res === "ms" && (P.feat === "clay" || P.feat === "carb") ? [] : [[a, +rf(a).toFixed(4)],
      [b, +rf(b).toFixed(4)]]);
    X.plotSet(7, lib);
  }
  function board() {
    const c = bd.ctx, Wb = bd.cw; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, Wb, bd.ch);
    bHead(c, Wb, HSHOW.find((s) => s[0] === P.show)[1].split(" (")[0] + (legend ? " — " + legend : ""), P.res === "ms" ? "7 суваг (олон сувгийн)" : "211 суваг, 10 нм"); bImg(c, img, 12, 56, 512, 512, true);
    const px = 512 / N0, cx = 12 + (cur.i + 0.5) * px, cy = 56 + (cur.j + 0.5) * px; c.strokeStyle = "#ffffff"; c.lineWidth = 3; c.strokeRect(cx - 8, cy - 8, 16, 16); c.strokeStyle = "#ef4444"; c.lineWidth = 1.5;
    c.strokeRect(cx - 8, cy - 8, 16, 16); sBar(c, 30, 548, px / CELL, 1000);
    if (P.show !== "rgb" && P.show !== "swir") GK.legendBar(c, P.show === "abund" ? "viridis" : "heat", rng[0], rng[1], 12, 590, 512, 14, "", { s: 13 });
    const RX = 540, RW = Wb - RX - 12;
    tx(c, `Пиксел (${cur.i}, ${cur.j}) — бүрэлдэхүүн, үнэн / тооцоолсон`, RX, 68, { s: 16, w: 800, c: "#0f172a", max: RW });
    const rows = HEM.map((cc) => { const t = cur.tru.find((q) => q[0] === cc)[1], e = cur.est.find((q) => q[0] === cc); return [CN(cc), nf(t, 2), e ? nf(e[1], 2) : "—"]; });
    if (U.ems.includes("sand")) rows.push([CN("sand"), "0.00", nf(cur.est.find((q) => q[0] === "sand")[1], 2)]);
    KIT.table(c, RX, 82, RW, 29, ["Бүрэлдэхүүн", "Үнэн", "Тооцоолсон"], rows, { s: 14, cw: [1.6, 0.7, 0.9] });
    const y1 = 82 + 29 * (rows.length + 1) + 18; tx(c, `Олонлог: ${EMS[P.ems][0].split(":")[0]} · үлдэгдэл ${nf(cur.res * 100, 2)} % (дундаж ${nf(U.mres * 100, 2)} %)`, RX, y1, { s: 15, w: 700, c: "#334155", max: RW });
    tx(c, `Бүрэлдэхүүний алдаа RMSE = ${nf(U.rmse, 3)} · шуугиан σ = ${nf(HSIG * 100, 1)} %`, RX, y1 + 24, { s: 15, w: 700, c: "#334155", max: RW });
    tx(c, "Шингээлтийн гүн (континуум арилгасан)", RX, y1 + 58, { s: 16, w: 800, c: "#0f172a", max: RW });
    KIT.bars(c, RX, y1 + 70, RW, 140, FK.map((f) => [FEAT[f][0].split(" (")[0], Number.isFinite(cur.bd[f]) ? cur.bd[f] : 0, f === P.feat ? "#dc2626" : "#64748b",
      Number.isFinite(cur.bd[f]) ? nf(cur.bd[f], 3) : "ялгах боломжгүй"]), { s: 13, max: 0.9, lw: 0.38 });
    tx(c, `Улаан ирмэг (REP): ${Number.isFinite(cur.rep) ? nf(cur.rep, 1) + " нм" : "— (ургамал алга)"}`, RX, y1 + 232, { s: 16, w: 700, c: "#166534", max: RW }); bd.dirty();
  }
  const domName = () => CN(cur.dom);
  function recSpec() {
    const good = P.guess === cur.dom; st.spec.push([cur.i, cur.j, P.res, P.guess, cur.dom, good ? 1 : 0, +(cur.bd.chl || 0).toFixed(3), Number.isFinite(cur.rep) ? +cur.rep.toFixed(1) : 0]);
    if (st.spec.length > 40) st.spec.shift();
    X.row([`(${cur.i}, ${cur.j})`, P.res === "ms" ? "7 суваг" : "211 суваг", nf(cur.bd.fe, 3), nf(cur.bd.clay, 3), nf(cur.bd.carb, 3), nf(cur.bd.chl, 3), Number.isFinite(cur.rep) ? nf(cur.rep, 1) : "—",
      CN(P.guess), good ? "✓" : "✗ " + domName()]);
    X.note(good ? `Зөв: давамгай нь ${domName()}` : `Буруу — давамгай нь ${domName()}`, !good); X.step(2);
  }
  function recUnm() {
    st.unm.push([P.ems, +U.mres.toFixed(5), +U.rmse.toFixed(4)]); if (st.unm.length > 30) st.unm.shift();
    X.row(["Задаргаа", EMS[P.ems][0].split(":")[0], "—", "—", "—", "—", "—", `RMS ${nf(U.mres * 100, 2)} %`, `RMSE ${nf(U.rmse, 3)}`]);
      X.note(`Бүртгэв: ${EMS[P.ems][0].split(":")[0]} — үлдэгдэл ${nf(U.mres * 100, 2)} %`); X.step(3);
  }
  function score() {
    const S = st.spec, good = S.filter((r) => r[5]).length, doms = new Set(S.map((r) => r[4])), full = st.unm.filter((r) => r[0] === "full"), part = st.unm.filter((r) => r[0] !== "full");
    const c1 = good >= 4, c2 = doms.size >= 3, c3 = full.length > 0 && part.length > 0 && Math.min(...full.map((r) => r[1])) <= 1.5 * HSIG && Math.max(...part.map((r) => r[1])) > Math.min(...full.map((r) => r[1]));
    const byPx = {}; S.forEach((r) => { (byPx[r[0] + "," + r[1]] ||= new Set()).add(r[2]); }); const c4 = Object.values(byPx).some((s) => s.size === 2);
    const c5 = S.some((r) => r[4] === "grass") && S.some((r) => r[4] === "drygrass"), c6 = st.feats.length >= 3;
    const sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Спектрээр давамгай бүрэлдэхүүнийг ${good} удаа зөв таньсан (≥ 4, 25)<br>${ok(c2)} ${doms.size} өөр бүрэлдэхүүнтэй пиксел шинжилсэн (≥ 3, 15)<br>` +
      `${ok(c3)} Бүрэн олонлогийн үлдэгдэл шуугианы түвшинд (≤ 1.5σ), дутуу/буруу олонлогийнх их болохыг харьцуулсан (20)<br>${ok(c4)} Нэг пикселийг 211 ба 7 сувгаар харьцуулсан (15)<br>` +
      `${ok(c5)} Ногоон ба хатсан ургамлыг REP, хлорофиллын гүнээр ялгасан (15)<br>${ok(c6)} ${st.feats.length} шингээлтийн гүний зураг үзсэн (≥ 3, 10)<br>` +
      "Лавлах: каолинитын Al–OH 2.165/2.205 мкм, кальцитын CO₃ 2.335 мкм, гематитын Fe³⁺ ≈ 0.86–0.90 мкм; эрүүл ургамлын REP ≈ 715–725 нм, хатахад богино долгион руу шилжинэ.");
    X.step(5);
  }
  return {
    title: "Гиперспектрийн шинжилгээ: тасралтгүй спектр, шингээлтийн оргил, спектрийн холилт задлах",
    goal: "0.40–2.50 мкм-ийн <b>211 сувгийн тасралтгүй спектр</b>-ээс континуум арилгасан <b>шингээлтийн гүн</b>-ээр эрдэс (шавар Al–OH, карбонат CO₃, төмрийн исэл Fe³⁺)-ийг, " +
      "<b>улаан ирмэг</b> ба хлорофиллын шингээлтээр ургамлын төлөвийг таних; пиксел бүрийн <b>шугаман холилт</b>-ыг хязгаарлалттай бага квадратаар задлан, бүрэлдэхүүний сонголтын нөлөөг үлдэгдлээр үнэлэх.",
    kit: ["Гиперспектрийн куб 96 × 96 × 211 (10 нм)", "Спектрийн сан (7 бүрэлдэхүүн)", "Континуум арилгах, шингээлтийн гүн", "REP — улаан ирмэгийн 4 цэгийн арга",
      "Холилт задлагч (Σa = 1, a ≥ 0)", "Хээрийн спектрометр"],
    theory: "<b>Шугаман холилт:</b> x(λ) = Σ a<sub>k</sub>·e<sub>k</sub>(λ) + ε, Σa<sub>k</sub> = 1, a<sub>k</sub> ≥ 0. Бага квадрат: â = (EᵀE)⁻¹Eᵀx, Σ = 1 нөхцөлөөр засна; " +
      "сөрөг гарвал тэр бүрэлдэхүүнийг хасч дахин бодно. Үлдэгдэл RMS = ‖x − Eâ‖/√n — бүрэлдэхүүн дутуу эсвэл буруу бол шуугианаас (σ = 0.3 %) их болно.<br>" +
      "<b>Шингээлтийн гүн:</b> BD = 1 − R(λ<sub>c</sub>)/R<sub>c</sub>(λ<sub>c</sub>), R<sub>c</sub> — мөрний хоёр цэгийг холбосон шулуун (континуум).<br>" +
      "<b>REP</b> = 700 + 40·[(R<sub>670</sub> + R<sub>780</sub>)/2 − R<sub>700</sub>]/(R<sub>740</sub> − R<sub>700</sub>) нм.<br>" +
      "<b>Агаар мандал:</b> 1.34–1.45 ба 1.80–1.96 мкм-т усны уур бараг бүрэн шингээдэг тул эдгээр сувгийг хасна. 7 сувгийн мэдрэгчид 2.2 ба 2.33 мкм нэг сувагт (2.11–2.29) багтаж ялгагдахгүй.",
    safety: "Компьютерийн ажил. Хээрийн спектрометрээр баталгаажуулахдаа уурхайн хуучин ам, хөрсний нуралт, хавцлын эгц хананаас зайтай явж, малгай, гутал өмсөнө; " +
      "лавлах хавтангаар 10–15 минут тутам тохируулна.",
    steps: ["Гадарга дээр дарж пиксел сонгоод спектр ба шингээлтийн гүнийг уншина.", "Шингээлтийн гүний зургийг 4 онцлогоор (Fe, Al–OH, CO₃, хлорофилл) харна.",
      "Давамгай бүрэлдэхүүнийг таамаглаж «Спектр бүртгэх» (≥ 4 пиксел, ногоон ба хатсан ургамал орно).", "Бүрэлдэхүүний олонлогийг сольж үлдэгдэл, алдааг «Задаргаа бүртгэх»-ээр харьцуулна.",
      "Нэг пикселийг 211 ба 7 сувгаар харьцуулна.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "show", n: "Зураг", opts: HSHOW, v: "rgb" },
      { k: "feat", n: "Шингээлтийн онцлог", opts: FK.map((f) => [f, FEAT[f][0]]), v: "clay" },
      { k: "res", n: "Спектрийн нягтрал", opts: [["hyp", "Гиперспектр (211 суваг, 10 нм)"], ["ms", "Олон сувгийн (7 суваг)"]], v: "hyp" },
      { k: "ems", n: "Бүрэлдэхүүний олонлог", opts: Object.entries(EMS).map(([k, v]) => [k, v[0]]), v: "full" },
      { k: "emv", n: "Харах бүрэлдэхүүн", opts: LIBK.slice(0, 6).map((c) => [c, CN(c)]), v: "clay" },
      { k: "guess", n: "Миний таамаг: давамгай нь", opts: HEM.map((c) => [c, CN(c)]), v: "clay" },
      { k: "px", n: "Пиксел: баруунаас зүүн", u: "%", min: 0, max: 100, step: 1, v: 50 }, { k: "py", n: "Пиксел: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 50 },
    ],
    actions: [{ k: "spec", n: "Спектр бүртгэх", icon: "rec", pri: true }, { k: "unm", n: "Задаргаа бүртгэх", icon: "zap" }, { k: "new", n: "Шинэ талбай", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Долгионы урт, мкм", y: "Ойлт ρ", type: "line", xr: [0.4, 2.5], yr: [0, 0.7], series: [{ n: "Пикселийн спектр", c: "#2563eb" }, { n: "", c: "#2563eb" }, { n: "", c: "#2563eb" },
      { n: "Холилтын загвар (Eâ)", c: "#f97316" }, { n: "", c: "#f97316" }, { n: "", c: "#f97316" }, { n: "Континуум", c: "#dc2626" }, { n: "Сангийн спектр (таамаг)", c: "#94a3b8" }],
      lines: [{ x: 1.4, n: "H₂O", c: "#94a3b8" }, { x: 1.88, n: "H₂O", c: "#94a3b8" }] },
    cols: ["Пиксел", "Нягтрал", "BD Fe", "BD Al–OH", "BD CO₃", "BD хлорофилл", "REP, нм", "Таамаг", "Үнэн"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.spec = []; st.unm = []; st.feats = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "ems") { unmix(); paint(); X.step(3); } else if (k === "show" || k === "feat" || k === "emv") paint();
      else if (k === "res") { probe(); board(); X.step(4); } else { probe(); board(); }
    },
    onAction(k) { if (k === "spec") recSpec(); else if (k === "unm") recUnm(); else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ талбай (seed)"); } else if (k === "chk") score(); },
    tick(dt) { sat.tick(clamp(dt, 0, 0.05)); },
    read: () => [["Давамгай (үнэн)", cur ? `${CN(cur.dom)}` : "—"], ["BD Al–OH 2.20", nf(cur?.bd.clay, 3)], ["BD CO₃ 2.33", nf(cur?.bd.carb, 3)], ["BD Fe³⁺ 0.90", nf(cur?.bd.fe, 3)],
      ["BD хлорофилл", nf(cur?.bd.chl, 3)], ["REP", nf(cur?.rep, 1), "нм"], ["Үлдэгдэл (пиксел)", nf(cur ? cur.res * 100 : NaN, 2), "%"], ["Бүрэлдэхүүний RMSE", nf(U?.rmse, 3)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, spec: st.spec, unm: st.unm, feats: st.feats }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.spec = (Array.isArray(s.spec) ? s.spec.slice(-40) : []).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [Math.round(num(r[0], 0, N0 - 1, 0)), Math.round(num(r[1], 0, N0 - 1, 0)),
        oneOf(r[2], ["hyp", "ms"], "hyp"), oneOf(r[3], HEM, "clay"), oneOf(r[4], HEM, "clay"), r[5] ? 1 : 0, num(r[6], 0, 1, 0), num(r[7], 0, 800, 0)]);
      st.unm = (Array.isArray(s.unm) ? s.unm.slice(-30) : []).filter((r) => Array.isArray(r) && r.length >= 3).map((r) => [oneOf(r[0], Object.keys(EMS), "full"), num(r[1], 0, 1, 0), num(r[2], 0, 1, 0)]);
      st.feats = (Array.isArray(s.feats) ? s.feats : []).filter((f) => FK.includes(f)).filter((f, q, a) => a.indexOf(f) === q);
      if (sd !== st.seed || !MN) { st.seed = sd; build(); } else { unmix(); paint(); }
    },
    dispose() {},
  };
};

/* ======================= sar — радарын зураг: спекл, шүүлтүүр, үүлэн доорх үер ======================= */
const SKINDS = KINDS.filter((k) => ["rural", "mixed", "lake", "steppe"].includes(k[0])), SKN = SKINDS.map((k) => k[0]);
const SBAND = { X: ["X (λ = 3.1 см)", 3.1], C: ["C (λ = 5.6 см)", 5.6], L: ["L (λ = 23.5 см)", 23.5] };
// ангиллын бүлэг: w — ус, v — нам ургамал, f — ой, b — нүцгэн, u — барилга, a — асфальт, s — цас/мөс
const SGRP = { water: "w", turbid: "w", grass: "v", drygrass: "v", crop: "v", shrub: "v", wetland: "v", conifer: "f", broadleaf: "f", soil: "b", sand: "b", rock: "b", clay: "b", iron: "b",
  burn: "b", urban: "u", asphalt: "a", snow: "s", ice: "s" };
const BADJ = { X: { w: 1, v: 1.5, f: 0.5, b: 1, u: 0, a: 1.5, s: 0 }, C: {}, L: { w: -2, v: -4, f: 0, b: -3, u: 1.5, a: -3, s: -2 } };
const INCK = { w: -0.3, v: -0.12, f: -0.05, b: -0.14, u: -0.08, a: -0.2, s: -0.1 }, FDB = { X: 1.5, C: 3.5, L: 6 };
const SFILT = [["none", "Шүүлтгүй"], ["mean", "Дундаж (boxcar)"], ["median", "Медиан"], ["lee", "Ли (Lee, дасан зохицох)"]];
const SSHOW = [["sar", "σ⁰ зураг (шүүсэн)"], ["raw", "σ⁰ зураг (шүүлтгүй)"], ["opt", "Оптик зураг (үүлтэй)"], ["map", "Усны зураг ба алдаа"], ["diff", "Өөрчлөлт: үер − хуурай"]];
const DB0 = -28, DB1 = 2, HB0 = -36, HB1 = 6, HBW = 0.5, HNB = (HB1 - HB0) / HBW, HA = CELL * CELL / 1e4;
// үерийн үнэн — ус хүртэлх харьцангуй өндөр (HAND): усны нүднээс BFS-ээр хамгийн ойрын усны өндрийг тарааж, z − z_ус ≤ h_үер бол автна
// fl: 0 — хуурай, 1 — байнгын ус, 2 — задгай үер, 3 — үерт автсан ой, хот, намаг (давхар ойлт)
function floodOf(W, seed) {
  const { lc, z } = W, n = N0 * N0, wi = [lc.cls.indexOf("water"), lc.cls.indexOf("turbid")], src = new Float32Array(n), q = new Int32Array(n), ds = new Int32Array(n).fill(-1), NB4 = [1, -1, N0, -N0];
  let h0 = 0, h1 = 0; for (let k = 0; k < n; k++) if (wi.includes(lc.cover[k])) { src[k] = z.a[k]; ds[k] = 0; q[h1++] = k; }
  while (h0 < h1) { const k = q[h0++], i = k % N0; for (const d of NB4) { const m = k + d; if (m < 0 || m >= n || (d === 1 && i === N0 - 1) || (d === -1 && i === 0) || ds[m] >= 0) continue;
    ds[m] = ds[k] + 1; src[m] = src[k]; q[h1++] = m; } }
  const hand = new Float32Array(n), land = []; for (let k = 0; k < n; k++) { hand[k] = ds[k] < 0 ? 999 : Math.max(0, z.a[k] - src[k]) + ds[k] * 0.05; if (ds[k] > 0 && ds[k] < 40) land.push(hand[k]); }
  land.sort((a, b) => a - b); const hf = land.length ? qs(land, 0.15 + 0.1 * rx(hash(seed, 83))()) : -1, fl = new Uint8Array(n);
  for (let k = 0; k < n; k++) { const c = lc.cls[lc.cover[k]], g = SGRP[c]; fl[k] = ds[k] === 0 ? 1 : ds[k] > 0 && hand[k] <= hf ? (g === "f" || g === "u" || c === "wetland" ? 3 : 2) : 0; }
  return { fl, hf };
}
// σ⁰ (дБ) = кит-ийн ангиллын дундаж + бүтэц + спекл (look) + зурвас + тусгалын өнцөг + хөрсний чийг + салхи (усны барзгар) + давхар ойлт
function sarImg(W, Fd, o, date) {
  const { lc } = W, n = N0 * N0, cls = lc.cls, wI = cls.indexOf("water"), cov = new Uint8Array(lc.cover), fl = date === "flood";
  if (fl) for (let k = 0; k < n; k++) if (Fd.fl[k] === 2) cov[k] = wI;
  const db = GK.sar({ cover: cov, cls, w: N0 }, { seed: hash(o.seed, fl ? 82 : 81), look: o.look, pol: o.pol }), dI = o.inc - 35, vh = o.pol === "VH", Bd = BADJ[o.band];
  const mf = o.band === "L" ? 0.28 : o.band === "X" ? 0.15 : 0.22, wd = o.wind > 3 ? Math.min(12, 1.5 * (o.wind - 3)) * (o.band === "L" ? 0.5 : 1) * (vh ? 0.6 : 1) : 0;
  for (let k = 0; k < n; k++) { const g = SGRP[cls[cov[k]]] || "b"; let d = (Bd[g] || 0) + INCK[g] * dI; if (g === "b" || g === "v") d += mf * (o.moist - 20); if (g === "w") d += wd;
    if (fl && Fd.fl[k] === 3) d += FDB[o.band] * (vh ? 0.4 : 1); db[k] += d; }
  return db;
}
// спекл шүүлтүүр — шугаман чадал I = 10^(σ⁰/10) дээр: дундаж, медиан, Ли (k = var(x)/var(z), var(x) = (var(z) − μ²/L)/(1 + 1/L))
function despeckle(db, kind, win, look) {
  const n = N0 * N0, out = new Float32Array(n); if (kind === "none") { out.set(db); return out; }
  const I = Float32Array.from(db, (v) => 10 ** (v / 10)), r = (win - 1) >> 1, buf = new Float32Array(win * win), cu = 1 / look;
  for (let j = 0; j < N0; j++) for (let i = 0; i < N0; i++) { let s = 0, ss = 0, m = 0;
    for (let y = Math.max(0, j - r); y <= Math.min(N0 - 1, j + r); y++) for (let x = Math.max(0, i - r); x <= Math.min(N0 - 1, i + r); x++) { const v = I[y * N0 + x]; s += v; ss += v * v; buf[m++] = v; }
    const k = j * N0 + i, mu = s / m; let v = mu;
    if (kind === "median") v = buf.subarray(0, m).sort()[m >> 1];
    else if (kind === "lee") { const vz = Math.max(0, ss / m - mu * mu), vx = Math.max(0, (vz - mu * mu * cu) / (1 + cu)); v = mu + (vz > 0 ? vx / vz : 0) * (I[k] - mu); }
    out[k] = 10 * Math.log10(Math.max(1e-6, v)); }
  return out;
}
// ENL-ийн жигд талбай: 9 × 9 цонх, нэг ангилал хамгийн их (хуурай нам ургамал/хөрс)
function homWin(W, Fd) {
  const lc = W.lc, okc = ["grass", "drygrass", "crop", "soil", "sand"].map((c) => lc.cls.indexOf(c)).filter((q) => q >= 0); let best = null;
  for (let cj = 5; cj < N0 - 5; cj += 3) for (let ci = 5; ci < N0 - 5; ci += 3) { const cnt = new Map();
    for (let y = cj - 4; y <= cj + 4; y++) for (let x = ci - 4; x <= ci + 4; x++) { const k = y * N0 + x; if (!Fd.fl[k]) cnt.set(lc.cover[k], (cnt.get(lc.cover[k]) || 0) + 1); }
    for (const [c, v] of cnt) if (okc.includes(c) && (!best || v > best.v)) best = { i: ci, j: cj, c, v }; }
  return best || { i: 48, j: 48, c: lc.cover[48 * N0 + 48], v: 0 };
}
function otsuT(h) {
  let tot = 0, sum = 0; h.forEach((v, q) => { tot += v; sum += q * v; }); let wB = 0, sB = 0, best = -1, bq = 0;
  for (let q = 0; q < h.length; q++) { wB += h[q]; if (!wB) continue; const wF = tot - wB; if (!wF) break; sB += q * h[q]; const v = wB * wF * (sB / wB - (sum - sB) / wF) ** 2; if (v > best) { best = v; bq = q; } }
  return HB0 + (bq + 1) * HBW;
}
const MAPC = [[37, 99, 235], [245, 158, 11], [220, 38, 38]];
M.sar = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [] }, n = N0 * N0, img = cnv(N0, N0);
  let W = null, Fd = null, hw = null, cm = null, cth = {}, pred = null, m = null, hist = null, ot = -18, wkey = "";
  const S0 = {}, Fi = {};
  const D = dio(X, K, G, { tag: "Голын хөндий (радарын зураг наасан) — дарж пикселийн σ⁰ уншина" }), bd = mkBoard(G, "Радарын (SAR) зураг ба үерийн зураглал");
  const sat = orbiter(X, K, G, { kind: "sar", x: -6.9, fx: -3.9, gy: gyOf(D), line: footLine(D, "#93c5fd"), beam: "#93c5fd", foot: 0.16, name: "Радарын хиймэл дагуул (SAR)",
    tag: "Радарын хиймэл дагуул: хажуу тийш хазайсан антенн богино долгионы импульс цацаж буцах ойлтыг хэмжинэ — үүл, шөнө саад болохгүй" });
  const cl = G.cloud(SM || G.low ? 4 : 6, { at: [-3.9, 0, -0.15], spread: 3.2, y: 3.4 }), RC = rx(hash(7, 85)); cl.g.material.opacity = 0.82;
  for (let i = 0; i < cl.count; i++) cl.set(i, -3.9 + (RC() - 0.5) * 6.4, 3.3 + 0.5 * RC(), -1.6 + 2.6 * RC(), 0.42 + 0.28 * RC());
  X.tag(cl.g, "Үүл — оптик мэдрэгчийг халхална, сантиметрийн радарын долгион нэвтэрнэ");
  const lbl = X.label("", [0, 0, 0], { cls: "hot" }); lbl.show(false);
  D.onPick((i, j) => { const k = j * N0 + i, v = D.T.c2w(i, j, 0.6); lbl.pos = [v.x, v.y, v.z]; lbl.set(`${CN(W.lc.cls[W.lc.cover[k]])}: σ⁰ ${nf(Fi[P.date][k], 1)} дБ`); lbl.show(true); X.step(0); });
  const opt = () => ({ seed: st.seed, band: P.band, pol: P.pol, inc: +P.inc, moist: +P.moist, wind: +P.wind, look: +P.look });
  const truthOf = (d) => Uint8Array.from(Fd.fl, (v) => ((d === "flood" ? v >= 1 : v === 1) ? 1 : 0));
  const enlOf = (A) => { let s = 0, ss = 0, c = 0; for (let y = hw.j - 4; y <= hw.j + 4; y++) for (let x = hw.i - 4; x <= hw.i + 4; x++) { const k = y * N0 + x; if (W.lc.cover[k] !== hw.c || Fd.fl[k]) continue;
    const v = 10 ** (A[k] / 10); s += v; ss += v * v; c++; } const mu = s / (c || 1); return c > 4 ? mu * mu / Math.max(1e-12, ss / c - mu * mu) : NaN; };
  function build() {
    const key = st.seed + "|" + P.kind;
    if (key !== wkey) { wkey = key; W = world(st.seed, P.kind); Fd = floodOf(W, st.seed); hw = homWin(W, Fd); D.build(W.z, W.lc, st.seed); const N = noise(hash(st.seed, 85));
      cm = Float32Array.from({ length: n }, (_, k) => N.fbm((k % N0) / 30, ((k / N0) | 0) / 30, { oct: 4 })); const s = Float32Array.from(cm).sort(); cth = { flood: qs(s, 0.35), dry: qs(s, 0.9) }; }
    cl.g.visible = P.date === "flood"; sim();
  }
  function sim() { for (const d of ["dry", "flood"]) S0[d] = sarImg(W, Fd, opt(), d); filt(); }
  function filt() { for (const d of ["dry", "flood"]) Fi[d] = despeckle(S0[d], P.filt, +P.win, +P.look); classify(); }
  function classify() {
    const d = P.date, A = Fi[d], Bq = Fi.dry, thr = +P.thr, chg = P.meth === "chg" && d === "flood", tr = truthOf(d), R = S0[d]; pred = new Uint8Array(n); let tp = 0, fp = 0, fn = 0;
    for (let k = 0; k < n; k++) { const p = A[k] < thr || (chg && A[k] - Bq[k] >= 3) ? 1 : 0; pred[k] = p; if (p && tr[k]) tp++; else if (p) fp++; else if (tr[k]) fn++; }
    const ac = accuracy(tr, pred, 2), h0 = new Float32Array(HNB), h1 = new Float32Array(HNB);
    for (let k = 0; k < n; k++) { h0[clamp(Math.floor((R[k] - HB0) / HBW), 0, HNB - 1)]++; h1[clamp(Math.floor((A[k] - HB0) / HBW), 0, HNB - 1)]++; }
    ot = otsuT(h1); hist = [h0, h1];
    m = { oa: ac.oa, kappa: Number.isFinite(ac.kappa) ? ac.kappa : 0, f1: 2 * tp / Math.max(1, 2 * tp + fp + fn), aMap: (tp + fp) * HA, aTrue: (tp + fn) * HA, enl0: enlOf(R), enl1: enlOf(A), tr };
    replot(); paint();
  }
  function replot() {
    const t0 = n / 100; [0, 1].forEach((s) => X.plotSet(s, Array.from(hist[s], (v, q) => [+(HB0 + (q + 0.5) * HBW).toFixed(2), +(v / t0).toFixed(2)])));
    X.chartCfg({ lines: [{ x: +P.thr, n: "Босго", c: "#dc2626" }, { x: ot, n: "Оцу", c: "#16a34a" }] });
  }
  function paint() {
    const v = P.show, x = img.getContext("2d"), fl = P.date === "flood";
    if (v === "opt") { compose(W.S, ["b4", "b3", "b2"], "p2", null, img); const im = x.getImageData(0, 0, N0, N0), d = im.data, th = cth[P.date];
      for (let k = 0; k < n; k++) { const p = k * 4; if (fl && Fd.fl[k] >= 2) { d[p] = 92; d[p + 1] = 112; d[p + 2] = 108; }
        const s = clamp((cm[k] - th) / 0.08, 0, 1); for (let q = 0; q < 3; q++) d[p + q] = d[p + q] + (246 - d[p + q]) * s; }
      x.putImageData(im, 0, 0); }
    else { const im = x.createImageData(N0, N0), d = im.data, A = v === "raw" ? S0[P.date] : Fi[P.date], L0 = lut("div");
      for (let k = 0; k < n; k++) { const p = k * 4; d[p + 3] = 255;
        if (v === "diff") { const q = Math.round(clamp((Fi.flood[k] - Fi.dry[k] + 10) / 20, 0, 1) * 255) * 3; d[p] = L0[q]; d[p + 1] = L0[q + 1]; d[p + 2] = L0[q + 2]; continue; }
        const gv = clamp((A[k] - DB0) / (DB1 - DB0), 0, 1) * 255; let c = null;
        if (v === "map") { const pr = pred[k], t = m.tr[k]; c = pr && t ? MAPC[0] : pr ? MAPC[1] : t ? MAPC[2] : null; }
        if (c) { d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; } else d[p] = d[p + 1] = d[p + 2] = v === "map" ? gv * 0.8 : gv; }
      x.putImageData(im, 0, 0); }
    D.drape(img, false); board();
  }
  function clsBars() {
    const A = Fi[P.date], fl = P.date === "flood", acc = new Map();
    for (let k = 0; k < n; k++) { const c = W.lc.cls[W.lc.cover[k]], f = Fd.fl[k], key = fl && f === 2 ? "Үерийн ус" : fl && f === 3 ? CN(c) + " (үерт)" : CN(c),
      col = fl && f === 2 ? "#0ea5e9" : SPEC[c]?.col || "#64748b";
      const o = acc.get(key) || [0, 0, col]; o[0]++; o[1] += A[k]; acc.set(key, o); }
    return [...acc.entries()].sort((a, b) => b[1][0] - a[1][0]).slice(0, 8).map(([k, o]) => [k, clamp(o[1] / o[0] + 32, 0, 40), o[2], nf(o[1] / o[0], 1) + " дБ"]);
  }
  function board() {
    const c = bd.ctx, Wb = bd.cw, px = 512 / N0; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, Wb, bd.ch);
    bHead(c, Wb, SSHOW.find((s) => s[0] === P.show)[1], `${P.band}-зурвас · ${P.pol} · θ ${P.inc}° · ${P.date === "flood" ? "үерийн үе" : "хуурай үе"}`); bImg(c, img, 12, 56, 512, 512);
    c.strokeStyle = "#facc15"; c.lineWidth = 2; c.strokeRect(12 + (hw.i - 4) * px, 56 + (hw.j - 4) * px, 9 * px, 9 * px);
    tx(c, "ENL", 12 + (hw.i + 5) * px + 4, 56 + (hw.j - 4) * px + 9, { s: 14, w: 800, c: "#facc15", halo: "rgba(15,23,42,.8)" }); sBar(c, 30, 548, px / CELL, 1000); nArrow(c, 498, 96);
    if (P.show === "map") [["Зөв илрүүлсэн ус", MAPC[0]], ["Илүү (худал ус)", MAPC[1]], ["Дутуу (алдсан ус)", MAPC[2]]].forEach(([s, q], i) => { const x0 = 12 + i * 172;
      c.fillStyle = `rgb(${q.join(",")})`; c.fillRect(x0, 586, 20, 20); tx(c, s, x0 + 26, 596, { s: 14, w: 700, c: "#0f172a", max: 144 }); });
    else if (P.show === "diff") GK.legendBar(c, "div", -10, 10, 12, 590, 512, 14, "дБ", { s: 13 });
    else if (P.show === "opt") tx(c, P.date === "flood" ? "Үерийн үед үүл ≈ 65 % — оптик зургаар үерийг бүрэн зураглах боломжгүй" : "Хуурай үе: үүл ≈ 10 %", 12, 598,
      { s: 16, w: 700, c: "#334155", max: 512 });
    else GK.legendBar(c, "gray", DB0, DB1, 12, 590, 512, 14, "дБ", { s: 13 });
    const RX = 540, RW = Wb - RX - 12, fn = SFILT.find((f) => f[0] === P.filt)[1].split(" (")[0] + (P.filt === "none" ? "" : ` ${P.win} × ${P.win}`), hR = SBAND[P.band][1] * 10 / (8 * Math.cos(P.inc * D2R));
    KIT.table(c, RX, 56, RW, 28, ["Үзүүлэлт", "Утга"], [["Шүүлтүүр", fn], ["ENL: шүүлтгүй → шүүсэн", `${nf(m.enl0, 2)} → ${nf(m.enl1, 2)}`], ["Босго / Оцу", `${nf(+P.thr, 1)} / ${nf(ot, 1)} дБ`],
      ["Арга", P.meth === "chg" ? "Өөрчлөлт (2 огноо)" : "Нэг огнооны босго"], ["Нийт нарийвчлал · κ", `${nf(m.oa * 100, 1)} % · ${nf(m.kappa, 3)}`], ["F1 (ус)", nf(m.f1, 3)],
      ["Усны талбай: зураг / үнэн", `${nf(m.aMap, 0)} / ${nf(m.aTrue, 0)} га`], ["Рэлейн гөлгөр гадарга", `h < ${nf(hR, 1)} мм`]], { s: 14, cw: [1.35, 1] });
    tx(c, `Ангиллын дундаж σ⁰ (${P.date === "flood" ? "үерийн үе" : "хуурай үе"})`, RX, 330, { s: 16, w: 800, c: "#0f172a", max: RW });
    KIT.bars(c, RX, 344, RW, 286, clsBars(), { s: 13, max: 40, lw: 0.44 }); bd.dirty();
  }
  const fName = (e) => SFILT.find((f) => f[0] === e[3])[1].split(" (")[0] + (e[3] === "none" ? "" : ` ${e[4]}`);
  function rec() {
    const e = [P.band, P.pol, +P.inc, P.filt, +P.win, +P.look, +P.thr, P.meth, P.date, Number.isFinite(m.enl1) ? +m.enl1.toFixed(2) : 0, +m.f1.toFixed(3), +m.kappa.toFixed(3), +P.wind, +P.moist];
    st.log.push(e); if (st.log.length > 60) st.log.shift();
    X.row([e[0], e[1], e[2] + "°", fName(e), nf(e[9], 2), nf(e[6], 1), e[7] === "chg" ? "өөрчлөлт" : "босго", e[8] === "flood" ? "үер" : "хуурай", nf(e[10], 3), nf(e[11], 3)]);
    X.note(`Бүртгэв: ${fName(e)}, F1 = ${nf(e[10], 3)}`); X.step(e[7] === "chg" ? 4 : 3);
  }
  function score() {
    const L0 = st.log, fl = L0.filter((r) => r[8] === "flood"), fs = new Set(L0.map((r) => r[3])), e0 = L0.filter((r) => r[3] === "none").map((r) => r[9]), e1 = L0.filter((r) => r[3] !== "none").map((r) => r[9]);
    const c1 = fs.size >= 3 && fs.has("none") && e0.length > 0 && e1.length > 0 && Math.max(...e1) > 2 * Math.max(...e0), bf = fl.length ? Math.max(...fl.map((r) => r[10])) : 0, c2 = bf >= 0.85;
    const c3 = new Set(fl.map((r) => r[1])).size >= 2, c4 = new Set(L0.map((r) => r[0])).size >= 2, fc = fl.filter((r) => r[7] === "chg").map((r) => r[10]), ft = fl.filter((r) => r[7] === "thr").map((r) => r[10]);
    const c5 = fc.length > 0 && ft.length > 0 && Math.max(...fc) > Math.max(...ft), c6 = new Set(L0.map((r) => r[12])).size >= 2 || new Set(L0.map((r) => r[2])).size >= 2;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ≥ 3 шүүлтүүрийг (шүүлтгүйг оруулаад) харьцуулж ENL-ийг 2 дахин өсгөсөн (20)<br>` +
      `${ok(c2)} Үерийн үеийн усны зургийн F1 = ${nf(bf, 3)} (≥ 0.85, 20)<br>${ok(c3)} Туйлшралыг (VV, VH, HH) харьцуулсан (15)<br>${ok(c4)} Долгионы уртыг (X, C, L) харьцуулсан (15)<br>` +
      `${ok(c5)} Хоёр огнооны өөрчлөлтийн арга нэг огнооны босгоос сайн болохыг харуулсан (15)<br>${ok(c6)} Салхи эсвэл тусгалын өнцгийн нөлөөг бүртгэсэн (15)<br>` +
      `Лавлах: энэ зургийн Оцугийн босго ${nf(ot, 1)} дБ; L харцын зургийн ENL ≈ L; задгай ус C-зурвас VV-д ≈ −20…−25 дБ, VH-д ≈ −28 дБ; салхи > 5 м/с үед усны гадарга барзгар болж ` +
      "босгоор ялгахад хэцүү; үерт автсан ой, хот давхар ойлтоор +3…+6 дБ тодорно.");
    X.step(5);
  }
  return {
    title: "Радарын (SAR) зураг: буцах ойлт, туйлшрал, спекл шүүлтүүр, үүлэн доорх үерийн зураглал",
    goal: "Идэвхтэй радарын <b>буцах ойлт σ⁰</b> гадаргын барзгар, чийг, долгионы урт, тусгалын өнцөг, <b>туйлшрал</b>-аас хэрхэн хамаарахыг хэмжих; <b>спекл</b>-ийг дундаж, медиан, " +
      "Ли шүүлтүүрээр бууруулж ENL-ээр үнэлэх; үүлтэй үед оптик зураг ашиглах боломжгүй <b>үерийн талбай</b>-г босго ба хоёр огнооны өөрчлөлтөөр зураглаж F1, каппагаар шалгах.",
    kit: ["Радарын зураг 96 × 96 (30 м), 1 эсвэл 4 харц", "X, C, L зурвас; VV, VH, HH туйлшрал", "Спекл шүүлтүүр: дундаж, медиан, Ли (3–7)", "Гистограмм ба Оцугийн босго",
      "Хуурай ба үерийн үеийн хос зураг", "Оптик зураг (үүлтэй)"],
    theory: "<b>Радарын тэгшитгэл:</b> буцах чадал P<sub>r</sub> ∝ σ⁰·A/R⁴; σ⁰ (дБ) = 10·lg(σ⁰). Гөлгөр гадарга (ус, асфальт) толин ойлтоор долгионыг холдуулж харанхуй; барзгар (ой, хөрс) " +
      "сарнина; барилга, усанд автсан модны их бие <b>давхар ойлт</b>-оор маш тод. <b>Рэлейн шалгуур:</b> h < λ/(8·cos θ) бол гөлгөр — урт долгионд (L) гадарга илүү гөлгөр харагдана.<br>" +
      "<b>Чийг:</b> диэлектрик тогтмол өсөж σ⁰ ≈ 0.2 дБ/% нэмэгдэнэ. <b>Туйлшрал:</b> VV, HH — гадаргын ойлт; VH — эзэлхүүний (ургамлын) сарнилт, усыг илүү сайн ялгана.<br>" +
      "<b>Спекл:</b> L харцын эрчим гамма тархалттай, ENL = μ²/σ² ≈ L. Ли шүүлтүүр: Î = μ + k·(I − μ), k = var(x)/var(I), var(x) = (var(I) − μ²/L)/(1 + 1/L) — жигд талбайг дундажлаж, ирмэгийг хадгална.<br>" +
      "<b>Оцу:</b> гистограммыг хоёр ангид хуваах ангиудын хоорондох дисперсийг хамгийн их болгох босго.",
    safety: "Компьютерийн ажил. Үерийн зургийг аврах ажилд ашиглахдаа хээрийн мэдээ, усны түвшний хэмжилттэй тулгана; үерт автсан замаар явахгүй, урсгалтай ус өвдөгнөөс дээш бол " +
      "дайрч гарахыг хориглоно.",
    steps: ["Хуурай ба үерийн үеийн оптик зургийг харьцуулж үүлний саадыг ажиглана.", "Шүүлтгүй σ⁰ зургийн спекл, гистограммыг харж, гадарга дээр дарж ангиллын σ⁰-г уншина.",
      "Шүүлтүүрийг (дундаж, медиан, Ли) ба цонхыг сольж ENL-ийг харьцуулна.", "Босгыг тохируулж (эсвэл Оцу) үерийн зургийг «Бүртгэх»-ээр F1, каппагаар үнэлнэ.",
      "Туйлшрал, зурвас, салхи, тусгалын өнцөг, өөрчлөлтийн аргыг туршиж бүртгэнэ.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "kind", n: "Газар нутаг", opts: SKINDS, v: "rural" },
      { k: "date", n: "Огноо", opts: [["flood", "Үерийн үе"], ["dry", "Хуурай үе (өмнөх)"]], v: "flood" },
      { k: "band", n: "Долгионы урт (зурвас)", opts: Object.entries(SBAND).map(([k, v]) => [k, v[0]]), v: "C" },
      { k: "pol", n: "Туйлшрал", opts: [["VV", "VV (босоо → босоо)"], ["VH", "VH (босоо → хэвтээ)"], ["HH", "HH (хэвтээ → хэвтээ)"]], v: "VV" },
      { k: "inc", n: "Тусгалын өнцөг θ", u: "°", min: 20, max: 45, step: 5, v: 35 },
      { k: "moist", n: "Хөрсний чийг", u: "%", min: 5, max: 40, step: 5, v: 20 },
      { k: "wind", n: "Салхины хурд", u: "м/с", min: 0, max: 12, step: 2, v: 2 },
      { k: "look", n: "Харцын тоо (look)", opts: [[1, "1 (бүрэн нягтрал)"], [4, "4 (олон харцын дундаж)"]], v: 1 },
      { k: "filt", n: "Спекл шүүлтүүр", opts: SFILT, v: "none" },
      { k: "win", n: "Цонхны хэмжээ", opts: [[3, "3 × 3"], [5, "5 × 5"], [7, "7 × 7"]], v: 5 },
      { k: "thr", n: "Усны босго", u: "дБ", min: -26, max: -8, step: 0.5, v: -16 },
      { k: "meth", n: "Зураглах арга", opts: [["thr", "Нэг огнооны босго"], ["chg", "Хоёр огнооны өөрчлөлт (+ давхар ойлт)"]], v: "thr" },
      { k: "show", n: "Зураг", opts: SSHOW, v: "sar" },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "otsu", n: "Оцугийн босго", icon: "zap" }, { k: "new", n: "Шинэ үер", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "σ⁰, дБ", y: "Пикселийн хувь, %", type: "line", xr: [HB0, HB1], series: [{ n: "Шүүлтгүй", c: "#94a3b8" }, { n: "Шүүсэн", c: "#2563eb" }],
      lines: [{ x: -16, n: "Босго", c: "#dc2626" }] },
    cols: ["Зурвас", "Туйлшрал", "θ", "Шүүлтүүр", "ENL", "Босго, дБ", "Арга", "Огноо", "F1", "κ"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; wkey = ""; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind") { build(); X.step(0); } else if (k === "date") { cl.g.visible = P.date === "flood"; classify(); X.step(0); }
      else if (k === "filt" || k === "win") { filt(); X.step(2); } else if (k === "thr" || k === "meth") { classify(); X.step(3); } else if (k === "show") paint();
      else { sim(); X.step(4); }
    },
    onAction(k) {
      if (k === "rec") rec(); else if (k === "otsu") { X.setParam("thr", clamp(Math.round(ot * 2) / 2, -26, -8)); classify(); X.note(`Оцугийн босго: ${nf(ot, 1)} дБ`); X.step(3); }
      else if (k === "new") { st.seed = seed0(); wkey = ""; build(); X.note("Шинэ үерийн загвар (seed)"); } else if (k === "chk") score();
    },
    tick(dt) { dt = clamp(dt, 0, 0.05); sat.tick(dt); if (cl.g.visible) cl.drift(dt, 0.18); },
    read: () => [["ENL (шүүлтгүй)", nf(m?.enl0, 2)], ["ENL (шүүсэн)", nf(m?.enl1, 2)], ["Оцугийн босго", nf(ot, 1), "дБ"], ["Нийт нарийвчлал", nf(m ? m.oa * 100 : NaN, 1), "%"],
      ["Каппа κ", nf(m?.kappa, 3)], ["F1 (ус)", nf(m?.f1, 3)], ["Усны талбай (зураг)", nf(m?.aMap, 0), "га"], ["Усны талбай (үнэн)", nf(m?.aTrue, 0), "га"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-60) : []).filter((r) => Array.isArray(r) && r.length >= 14).map((r) => [oneOf(r[0], ["X", "C", "L"], "C"), oneOf(r[1], ["VV", "VH", "HH"], "VV"),
        num(r[2], 20, 45, 35), oneOf(r[3], SFILT.map((f) => f[0]), "none"), oneOf(r[4], [3, 5, 7], 5), oneOf(r[5], [1, 4], 1), num(r[6], -26, -8, -16), oneOf(r[7], ["thr", "chg"], "thr"),
        oneOf(r[8], ["flood", "dry"], "flood"), num(r[9], 0, 1000, 0), num(r[10], 0, 1, 0), num(r[11], -1, 1, 0), num(r[12], 0, 12, 2), num(r[13], 5, 40, 20)]);
      if (sd !== st.seed) { st.seed = sd; wkey = ""; } build();
    },
    dispose() {},
  };
};

/* ======================= lst — гадаргын температур (дулааны ИУ) ======================= */
const LKINDS = KINDS.filter((k) => ["urban", "mixed", "rural", "steppe", "desert"].includes(k[0])), LKN = LKINDS.map((k) => k[0]);
const LSEAS = [[20, "Өвөл (1-р сар)"], [110, "Хавар (4-р сар)"], [200, "Зун (7-р сар)"], [290, "Намар (10-р сар)"]], LSK = LSEAS.map((s) => s[0]), LGROW = [0, 10, 20, 30];
const LEPS = [["none", "Засваргүй (ε = 1, LST = BT)"], ["const", "Тогтмол ε = 0.95"], ["ndvi", "NDVI-ийн босгоор (хөрс–ургамал)"], ["class", "Бүрхэвчийн хүснэгтээр"]], LEK = LEPS.map((e) => e[0]);
const LSHOW = [["lst", "Гадаргын температур (LST)"], ["bt", "Гэрэлтэлтийн температур (BT)"], ["eps", "Ялгаруулах чадвар ε"], ["err", "Алдаа: LST − үнэн"], ["ndvi", "NDVI"],
  ["lc", "Газрын бүрхэвч"]];
const HOT = ["urban", "asphalt"], COOL = ["grass", "broadleaf", "conifer", "crop", "wetland", "shrub"], LAM8 = BN.b8.lam, C2 = 14388; // C2 = h·c/k, мкм·K
// NDVI-ийн босгын арга: NDVI < 0.2 хөрс (ε = 0.979 − 0.035·ρ_улаан), > 0.5 ургамал (0.99), завсар Pv = ((NDVI − 0.2)/0.3)², ε = 0.986 + 0.004·Pv; ус 0.991
const epsNdvi = (nd, red) => (nd < 0 ? 0.991 : nd < 0.2 ? 0.979 - 0.035 * red : nd > 0.5 ? 0.99 : 0.986 + 0.004 * ((nd - 0.2) / 0.3) ** 2);
M.lst = (X, K, B, G) => {
  const P = X.p, SM = K.small, st = { seed: seed0(), log: [], fld: [] }, n = N0 * N0, img = cnv(N0, N0);
  let W = null, BT = null, NDVI = null, EPS = null, LST = null, m = null, cur = null, mkC = null, tl = null, rng = [0, 1], cmn = "temp", unit = "°C";
  const D = dio(X, K, G, { tag: "Хот ба орчны газар (температурын зураг наасан) — дарж хээрийн хэмжилтийн цэг сонгоно" }), bd = mkBoard(G, "Гадаргын температур (LST)");
  const sat = orbiter(X, K, G, { kind: "tir", gy: gyOf(D), line: footLine(D, "#fca5a5"), beam: "#fca5a5", name: "Дулааны ИУ мэдрэгчтэй хиймэл дагуул",
    tag: "Хиймэл дагуул: дулааны ИУ (10–12 мкм) мэдрэгч гадаргын цацрагийг хэмжиж гэрэлтэлтийн температур (BT) гаргана" });
  const irt = K.sculpt("grsa-irt", (s) => { for (let q = 0; q < 3; q++) { const a = q * TAU / 3 + 0.3; s.rod([Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15], [0, 0.42, 0], 0.009, "#475569"); }
    s.rbox(0.1, 0.07, 0.16, 0.015, 0, 0.42, 0, "#facc15").cyl(0.022, 0.03, 0.05, 0, 0.455, 0.08, "#1f2937", { rx: Math.PI / 2 }).box(0.05, 0.035, 0.006, 0, 0.44, -0.082, "#38bdf8", { e: 1 }); });
  X.tag(irt, "Хээрийн ИУ термометр (гурван хөлтэй) — гадаргын температурыг газар дээр хэмжиж хиймэл дагуулын LST-г баталгаажуулна");
  const lbl = X.label("", [0, 0, 0], { cls: "hot" });
  D.onPick((i, j) => { X.setParam("px", Math.round(i / (N0 - 1) * 100)); X.setParam("py", Math.round(j / (N0 - 1) * 100)); probe(); board(); X.step(3); });
  const ij = () => [Math.round(clamp(+P.px, 0, 100) / 100 * (N0 - 1)), Math.round(clamp(+P.py, 0, 100) / 100 * (N0 - 1))], rowJ = () => Math.round(clamp(+P.row, 0, 100) / 100 * (N0 - 1));
  const wk = () => [P.kind, +P.season, +P.t], same = (f) => f[3] === P.kind && f[4] === +P.season && f[5] === +P.t, clsAt = (k) => W.lc.cls[W.lc.cover[k]];
  const epsAt = (k) => (P.eps === "none" ? 1 : P.eps === "const" ? 0.95 : P.eps === "class" ? (SPEC[clsAt(k)] || SPEC.soil).em : epsNdvi(NDVI[k], W.S.b.b4[k]));
  const planck = (bt, e) => bt / (1 + (LAM8 * bt / C2) * Math.log(e)) - 273.15;
  const fieldT = (i, j) => W.S.lst[j * N0 + i] + 0.3 * rx(hash(st.seed, 93, i, j, +P.season, +P.t)).g();
  function build() {
    W = world(st.seed, P.kind, { t: +P.t, doy: +P.season }); D.build(W.z, W.lc, st.seed); if (!mkC) mkC = D.T.mark(0, 0, "#ef4444", 1.1);
    if (irt.parent !== D.T.g) D.T.g.add(irt);
    if (!tl) tl = D.T.line([[0, 0], [N0 - 1, 0]], "#f43f5e", { max: 24, r: 0.02, glow: true, lift: 0.03 });
    const R = rx(hash(st.seed, 91, +P.season, +P.t, P.kind)); BT = Float32Array.from(W.S.b.b8, (v) => v + 0.12 * R.g()); NDVI = GK.idx.ndvi(W.S); calc();
  }
  function calc() {
    EPS = Float32Array.from({ length: n }, (_, k) => epsAt(k)); LST = Float32Array.from({ length: n }, (_, k) => BT[k] / Math.pow(EPS[k], 0.25) - 273.15);
    const tru = W.S.lst, cs = {}; let se = 0, sb = 0;
    for (let k = 0; k < n; k++) { const d = LST[k] - tru[k], o = (cs[clsAt(k)] ||= [0, 0, 0]); se += d * d; sb += d; o[0]++; o[1] += LST[k]; o[2] += tru[k]; }
    const grp = (L0, q) => { let s = 0, c = 0; L0.forEach((g) => { if (cs[g]) { s += cs[g][q]; c += cs[g][0]; } }); return c ? s / c : NaN; };
    const fe = st.fld.filter(same).map((f) => LST[f[1] * N0 + f[0]] - f[2]);
    m = { rmse: Math.sqrt(se / n), bias: sb / n, cs, uhi: grp(HOT, 1) - grp(COOL, 1), uhiT: grp(HOT, 2) - grp(COOL, 2), nf: fe.length, frmse: fe.length ? Math.sqrt(fe.reduce((s, v) => s + v * v, 0) / fe.length) : NaN };
    profile(); paint();
  }
  function profile() {
    const j = rowJ(), pts = (A, off) => Array.from({ length: N0 }, (_, i) => [+(i * CELL / 1000).toFixed(3), +(A[j * N0 + i] + off).toFixed(2)]);
    X.plotSet(0, pts(LST, 0)); X.plotSet(1, pts(W.S.lst, 0)); X.plotSet(2, pts(BT, -273.15)); tl.set(Array.from({ length: 25 }, (_, q) => [q / 24 * (N0 - 1), j]));
  }
  function paint() {
    const v = P.show, x = img.getContext("2d"), im = x.createImageData(N0, N0), d = im.data, tru = W.S.lst; let A = null, lo = 0, hi = 1;
    if (v === "lst" || v === "bt") { const s = Float32Array.from(tru).sort(); lo = Math.floor(qs(s, 0.01)) - 3; hi = Math.ceil(qs(s, 0.99)) + 1; cmn = "temp"; unit = "°C";
      A = v === "lst" ? LST : Float32Array.from(BT, (q) => q - 273.15); }
    else if (v === "eps") { A = EPS; lo = 0.9; hi = 1; cmn = "viridis"; unit = ""; }
    else if (v === "err") { A = Float32Array.from(LST, (q, k) => q - tru[k]); const e = Math.max(1, Math.ceil(Math.max(...A.map(Math.abs)))); lo = -e; hi = e; cmn = "div"; unit = "K"; }
    else if (v === "ndvi") { A = NDVI; lo = -1; hi = 1; cmn = "ndvi"; unit = ""; }
    const L0 = lut(A ? cmn : "gray"), CC = W.lc.cls.map((c) => rgbH(SPEC[c]?.col || "#64748b"));
    for (let k = 0; k < n; k++) { const p = k * 4; d[p + 3] = 255; if (!A) { const c = CC[W.lc.cover[k]]; d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; continue; }
      const q = Math.round(clamp((A[k] - lo) / (hi - lo), 0, 1) * 255) * 3; d[p] = L0[q]; d[p + 1] = L0[q + 1]; d[p + 2] = L0[q + 2]; }
    x.putImageData(im, 0, 0); rng = [lo, hi]; D.drape(img, false); probe(); board();
  }
  function probe() {
    const [i, j] = ij(), k = j * N0 + i; cur = { i, j, k, cls: clsAt(k), bt: BT[k], eps: EPS[k], lst: LST[k], lp: planck(BT[k], EPS[k]), tru: W.S.lst[k], nd: NDVI[k] };
    D.T.place(mkC, i, j); D.T.place(irt, i, j); irt.position.x += 0.2; const v = D.T.c2w(i, j, 0.72); lbl.pos = [v.x, v.y, v.z]; lbl.set(`${CN(cur.cls)}: ${nf(cur.lst, 1)} °C`);
  }
  function board() {
    const c = bd.ctx, Wb = bd.cw, px = 512 / N0, sn = (LSEAS.find((s) => s[0] === +P.season) || LSEAS[2])[1].split(" (")[0]; c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, Wb, bd.ch);
    bHead(c, Wb, LSHOW.find((s) => s[0] === P.show)[1], `${sn} · ${KS(P.kind)} · +${P.t} жил`); bImg(c, img, 12, 56, 512, 512);
    const yj = 56 + (rowJ() + 0.5) * px; c.save(); c.setLineDash([10, 6]); c.strokeStyle = "#ffffff"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(12, yj); c.lineTo(524, yj); c.stroke(); c.restore();
    st.fld.filter(same).forEach((f) => { c.beginPath(); c.arc(12 + (f[0] + 0.5) * px, 56 + (f[1] + 0.5) * px, 6, 0, TAU); c.fillStyle = "#facc15"; c.fill(); c.strokeStyle = "#0f172a"; c.lineWidth = 1.5; c.stroke(); });
    const cx = 12 + (cur.i + 0.5) * px, cy = 56 + (cur.j + 0.5) * px; c.strokeStyle = "#ffffff"; c.lineWidth = 3; c.strokeRect(cx - 8, cy - 8, 16, 16); c.strokeStyle = "#ef4444"; c.lineWidth = 1.5;
    c.strokeRect(cx - 8, cy - 8, 16, 16); sBar(c, 30, 548, px / CELL, 1000); nArrow(c, 498, 96);
    if (P.show === "lc") W.lc.cls.slice(0, 8).forEach((cc, q) => { const x0 = 12 + (q % 4) * 128, y0 = 582 + (q >> 2) * 24; c.fillStyle = SPEC[cc]?.col || "#64748b"; c.fillRect(x0, y0, 16, 16);
      tx(c, CN(cc), x0 + 22, y0 + 8, { s: 13, w: 700, c: "#0f172a", max: 102 }); });
    else GK.legendBar(c, cmn, rng[0], rng[1], 12, 590, 512, 14, unit, { s: 13 });
    const RX = 540, RW = Wb - RX - 12, uh = Number.isFinite(m.uhi) ? `${nf(m.uhi, 1)} K (үнэн ${nf(m.uhiT, 1)})` : "— (хот алга)";
    KIT.table(c, RX, 56, RW, 28, ["Үзүүлэлт", "Утга"], [["Засвар", LEPS.find((e) => e[0] === P.eps)[1].split(" (")[0]], ["RMSE / хазайлт (зураг)", `${nf(m.rmse, 2)} / ${nf(m.bias, 2)} K`],
      ["Дулааны арал (хот − ногоон)", uh], ["Хээрийн цэг · RMSE", m.nf ? `${m.nf} · ${nf(m.frmse, 2)} K` : "0 — «Хээрийн хэмжилт»"], [`Курсор: ${CN(cur.cls)}`, `BT ${nf(cur.bt - 273.15, 2)} °C`],
      ["ε · NDVI", `${nf(cur.eps, 3)} · ${nf(cur.nd, 2)}`], ["LST: ε^(−¼) / Планк", `${nf(cur.lst, 2)} / ${nf(cur.lp, 2)} °C`], ["Үнэн (хээрийн)", `${nf(cur.tru, 2)} °C`]], { s: 14, cw: [1.3, 1] });
    tx(c, "Бүрхэвчээр дундаж LST", RX, 330, { s: 16, w: 800, c: "#0f172a", max: RW });
    const L1 = Object.entries(m.cs).map(([cc, o]) => [cc, o[1] / o[0]]).sort((a, b) => b[1] - a[1]).slice(0, 8), mn = Math.min(...L1.map((q) => q[1])) - 2, mx = Math.max(...L1.map((q) => q[1]));
    KIT.bars(c, RX, 344, RW, 286, L1.map(([cc, v]) => [CN(cc), v - mn, SPEC[cc]?.col || "#64748b", nf(v, 1) + " °C"]), { s: 13, max: Math.max(1, mx - mn), lw: 0.44 }); bd.dirty();
  }
  function rec() {
    const e = [P.kind, +P.season, +P.t, P.eps, +m.rmse.toFixed(3), +m.bias.toFixed(3), Number.isFinite(m.uhi) ? +m.uhi.toFixed(2) : -99, Number.isFinite(m.uhiT) ? +m.uhiT.toFixed(2) : -99];
    st.log.push(e); if (st.log.length > 60) st.log.shift(); const sn = (LSEAS.find((s) => s[0] === e[1]) || LSEAS[2])[1].split(" (")[0];
    X.row([KS(e[0]), sn, `+${e[2]}`, LEPS.find((q) => q[0] === e[3])[1].split(" (")[0], nf(e[4], 2), nf(e[5], 2), e[6] > -99 ? nf(e[6], 1) : "—", e[7] > -99 ? nf(e[7], 1) : "—", m.nf ? nf(m.frmse, 2) : "—"]);
    X.note(`Бүртгэв: ${LEPS.find((q) => q[0] === e[3])[1].split(" (")[0]} — RMSE ${nf(e[4], 2)} K`); X.step(e[3] === "none" ? 1 : 2);
  }
  function field() {
    const { i, j } = cur; if (st.fld.some((f) => same(f) && f[0] === i && f[1] === j)) { X.note("Энэ цэгт аль хэдийн хэмжсэн — өөр цэг сонгоно уу", true); return; }
    st.fld.push([i, j, +fieldT(i, j).toFixed(2), ...wk()]); if (st.fld.length > 24) st.fld.shift(); calc(); X.note(`Хээрийн ИУ термометр: ${nf(st.fld[st.fld.length - 1][2], 2)} °C (${CN(cur.cls)})`); X.step(3);
  }
  function score() {
    const L0 = st.log, es = new Set(L0.map((r) => r[3])), gd = L0.filter((r) => r[3] === "class" || r[3] === "ndvi").map((r) => r[4]), c1 = es.size >= 3 && gd.length > 0 && Math.min(...gd) <= 0.5;
    const c2 = L0.some((r) => r[3] === "none" && r[5] < -1 && L0.some((q) => q[3] === "class" && q[0] === r[0] && q[1] === r[1] && q[2] === r[2]));
    const us = L0.filter((r) => r[6] > -99), c3 = new Set(us.map((r) => r[1])).size >= 2 && us.some((r) => r[1] === 200), gr = us.filter((r) => r[0] === "urban" || r[0] === "mixed");
    const c4 = new Set(gr.map((r) => r[2])).size >= 2, c5 = m.nf >= 5 && m.frmse <= 1 && P.eps !== "none", c6 = new Set(L0.map((r) => r[0])).size >= 2;
    const sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 15 : 0) + (c5 ? 15 : 0) + (c6 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ≥ 3 засварын аргыг бүртгэж RMSE ≤ 0.5 K-д хүрсэн (25)<br>${ok(c2)} Засваргүй (ε = 1) LST-г дутуу (хазайлт < −1 K) гарахыг ижил нөхцөлд харьцуулсан (15)<br>` +
      `${ok(c3)} Дулааны арлыг ≥ 2 улиралд (зун орно) хэмжсэн (20)<br>${ok(c4)} Хот тэлэхийн (жил) нөлөөг харьцуулсан (15)<br>${ok(c5)} ≥ 5 хээрийн цэгээр шалгаж RMSE ≤ 1 K (одоогийн засвараар, 15)<br>` +
      `${ok(c6)} ≥ 2 газар нутгийг харьцуулсан (10)<br>Лавлах: ε = 0.95 бол 300 K-ийн гадаргад засваргүй алдаа ≈ −3.8 K; хот ε ≈ 0.92, ус 0.99, ногоон ургамал 0.98; ` +
      "зуны өдрийн гадаргын дулааны арал 5–10 K, өвөл бага; Планкийн нэг сувгийн томьёо T = BT/(1 + (λ·BT/ρ)·ln ε), ρ = 14 388 мкм·K.");
    X.step(5);
  }
  return {
    title: "Гадаргын температур: дулааны ИУ суваг, ялгаруулах чадварын засвар, хотын дулааны арал",
    goal: "Хиймэл дагуулын дулааны ИУ сувгийн <b>гэрэлтэлтийн температур (BT)</b>-аас <b>ялгаруулах чадвар ε</b>-ийн засвараар (тогтмол, NDVI-ийн босго, бүрхэвчийн хүснэгт) " +
      "<b>гадаргын температур (LST)</b> гаргаж хээрийн хэмжилтээр шалгах; газрын бүрхэвч бүрийн температур, <b>хотын дулааны арал</b>-ын эрчмийг улирал ба хот тэлэлтээр харьцуулах.",
    kit: ["Дулааны ИУ суваг (10.9 мкм), 96 × 96 (30 м)", "Улаан ба ойрын ИУ суваг (NDVI)", "Бүрхэвчийн ε хүснэгт", "Профайл шугам", "Хээрийн ИУ термометр (±0.3 K)",
      "4 улирал, хот тэлэлт 0–30 жил"],
    theory: "<b>Гэрэлтэлтийн температур</b> — хар биеийн тэр хэмжээний цацраг өгөх температур. Бодит гадарга ε < 1 тул BT < T. Стефан–Больцман: εσT⁴ = σBT⁴ → " +
      "<b>T = BT·ε<sup>−¼</sup></b> (сургалтын загвар). Нарийн зурвасын (Планк) нэг сувгийн хэлбэр: T = BT/(1 + (λ·BT/ρ)·ln ε), λ = 10.9 мкм, ρ = h·c/k = 14 388 мкм·K.<br>" +
      "<b>NDVI-ийн босго:</b> NDVI < 0.2 хөрс (ε = 0.979 − 0.035·ρ<sub>улаан</sub>), NDVI > 0.5 бүрэн ургамал (ε = 0.99), завсарт P<sub>v</sub> = ((NDVI − 0.2)/0.3)², ε = 0.986 + 0.004·P<sub>v</sub>. " +
      "Барилгын материал (ε ≈ 0.92) хөрсний томьёонд ордоггүй тул хотод алдаа гарна.<br><b>Хотын дулааны арал (SUHI)</b> = LST<sub>хот</sub> − LST<sub>ногоон</sub>: асфальт, бетон нарны " +
      "энергийг шингээж, ууршилт бага. Агаар мандлын засварыг энд тооцоогүй (цэлмэг, хуурай агаар).",
    safety: "Компьютерийн ажил. Зуны халуунд хээрийн хэмжилт хийхдээ малгай, ус авч, асфальтын гадаргыг гараар хүрэхгүй (60 °C хүртэл халдаг); ИУ термометрийн лазер заагчийг хүний нүд рүү бүү чиглүүл.",
    steps: ["LST зургийг засваргүй (ε = 1) харж «Бүртгэх».", "ε-ийн засварыг тогтмол, NDVI, хүснэгтээр сольж RMSE, хазайлтыг бүртгэж харьцуулна.",
      "Профайл шугамыг хотын дундуур тавьж дулааны арлыг уншина; улирал ба хот тэлэлтийг сольж бүртгэнэ.", "Гадарга дээр дарж ≥ 5 цэгт «Хээрийн хэмжилт» хийж RMSE шалгана.",
      "Өөр газар нутагт давтана.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "kind", n: "Газар нутаг", opts: LKINDS, v: "urban" },
      { k: "season", n: "Улирал (зураг авсан)", opts: LSEAS, v: 200 },
      { k: "t", n: "Хот тэлэлт (жил)", opts: LGROW.map((g) => [g, g ? `+${g} жил` : "Одоо"]), v: 0 },
      { k: "eps", n: "Ялгаруулах чадварын засвар", opts: LEPS, v: "none" },
      { k: "show", n: "Зураг", opts: LSHOW, v: "lst" },
      { k: "row", n: "Профайлын мөр (хойноос)", u: "%", min: 0, max: 100, step: 1, v: 50 },
      { k: "px", n: "Цэг: баруунаас зүүн", u: "%", min: 0, max: 100, step: 1, v: 55 }, { k: "py", n: "Цэг: хойноос урагш", u: "%", min: 0, max: 100, step: 1, v: 50 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "fld", n: "Хээрийн хэмжилт", icon: "fire" }, { k: "new", n: "Шинэ газар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Зай (баруун захаас), км", y: "Температур, °C", type: "line", series: [{ n: "LST (засварласан)", c: "#dc2626" }, { n: "Үнэн (хээрийн)", c: "#16a34a" }, { n: "BT (засваргүй)", c: "#94a3b8" }] },
    cols: ["Газар", "Улирал", "Жил", "Засвар", "RMSE, K", "Хазайлт, K", "Арал, K", "Үнэн арал, K", "Хээр RMSE"],
    view: VIEW(K),
    reset() { st.seed = seed0(); st.log = []; st.fld = []; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "kind" || k === "season" || k === "t") { build(); X.step(k === "kind" ? 4 : 2); } else if (k === "eps") { calc(); X.step(1); } else if (k === "show") paint();
      else if (k === "row") { profile(); board(); X.step(2); } else { probe(); board(); }
    },
    onAction(k) { if (k === "rec") rec(); else if (k === "fld") field(); else if (k === "new") { st.seed = seed0(); st.fld = []; build(); X.note("Шинэ газар (seed)"); } else if (k === "chk") score(); },
    tick(dt) { sat.tick(clamp(dt, 0, 0.05)); },
    read: () => [["Курсор", cur ? CN(cur.cls) : "—"], ["BT", nf(cur ? cur.bt - 273.15 : NaN, 2), "°C"], ["ε", nf(cur?.eps, 3)], ["LST (ε^−¼)", nf(cur?.lst, 2), "°C"], ["LST (Планк)", nf(cur?.lp, 2), "°C"],
      ["Үнэн", nf(cur?.tru, 2), "°C"], ["RMSE (зураг)", nf(m?.rmse, 2), "K"], ["Дулааны арал", nf(m?.uhi, 1), "K"], ["Хээрийн цэг", String(m ? m.nf : 0)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, fld: st.fld }),
    load(s) {
      if (!s || typeof s !== "object") return; st.seed = okS(s.seed) ? s.seed : st.seed;
      st.log = (Array.isArray(s.log) ? s.log.slice(-60) : []).filter((r) => Array.isArray(r) && r.length >= 8).map((r) => [oneOf(r[0], LKN, "urban"), oneOf(r[1], LSK, 200), oneOf(r[2], LGROW, 0),
        oneOf(r[3], LEK, "none"), num(r[4], 0, 100, 0), num(r[5], -100, 100, 0), num(r[6], -99, 99, -99), num(r[7], -99, 99, -99)]);
      st.fld = (Array.isArray(s.fld) ? s.fld.slice(-24) : []).filter((f) => Array.isArray(f) && f.length >= 6).map((f) => [Math.round(num(f[0], 0, N0 - 1, 0)), Math.round(num(f[1], 0, N0 - 1, 0)),
        num(f[2], -80, 90, 0), oneOf(f[3], LKN, "urban"), oneOf(f[4], LSK, 200), oneOf(f[5], LGROW, 0)]);
      build();
    },
    dispose() {},
  };
};

GK.engine("grsa", M);
})();
