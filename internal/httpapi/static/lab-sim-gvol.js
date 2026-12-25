/* surgalt.mn — лабораторийн хөдөлгүүр «gvol»: физик газарзүй — галт уул, газар хөдлөлт, уул үүсэх, цунами (SGGeoKit + SGGeoData).
   struct  — галт уулын 3D зүсэлт (270° — нэг дөрөвний нэг нь онгорхой): магмын камер, суваг, тогоо, дотоод давхарга; бамбай, шлакан конус, давхраат,
             лаавын бөмбөгөр, кальдер — SiO₂ → зуурамтгай чанар (lg η) → налуу, H/R, дэлбэрэлтийн төрөл; профайлаар нууц галт уулыг тодорхойлох.
   magma   — хэсэгчилсэн хайлалт (адиабат × солидус: даралт буурах, ус нэмэгдэх, халуун цэг), хөвөх хүч (Δρ) ба саармаг хөвөлтийн түвшин, камерын даралт,
             дайк, силл, лакколит үүсэх нөхцөл (хүчдэлийн орон), хөргөлтийн хугацаа t ≈ L²/κ, мөхлөгийн хэмжээ, контактын хувирал (G.block зүсэлт дээр).
   cause   — газар хөдлөлтийн шалтгаан: блок загварт (G.block) хэвийн, урвуу, шилжилтийн хагарал; уян харимхай буцалт (хашаа нугарч, тасарна), голомт ба
             эпицентр, M₀ = μ·A·D → Mw, энерги lg E = 1.5·M + 4.8, давтагдах хугацаа, Гутенберг–Рихтерийн b утгыг каталогоос тооцох.
   qgeo    — газар хөдлөлтийн газарзүй: бөмбөрцөг дээр D.W.quakes, хавтангийн хил (D.W.bounds), гүнээр өнгөлсөн сейсмик идэвх, Вадати–Бениоффын бүсийн
             налуу (профиль), эпицентрийг гурван станцын их тойргийн зайгаар тогтоох, эрчмийн изосейст, сейсмийн аюулын бүсчлэл.
   orogeny — уул үүсэх: эх газар–эх газар, далай–эх газар мөргөлдөх; царцдас зузаарах, изостаз (уулын үндэс ≈ 4.5–5·h), өргөгдөл ба элэгдлийн тэнцвэр
             h* = U/k — шахалтын хурдаар уулын өндрийг ажиглах, D.W.ranges-тай харьцуулах; атираат ба хагаралт уул.
   tsunami — далайн ёроолын шилжилт (Mw → шилжилт), гүнээс хамаарах хурд c = √(g·h), ирэх хугацааны зураг (Дийкстра, өртөг = 1/c), эрэгт өндөр нэмэгдэх
             (Грийний хууль A ∝ h^(−1/4)), гүний далайн хэмжигч (буй)-ийн байршлаар сэрэмжлүүлгийн хугацааг сонгох.
   Тоон загвар, хэмжээ — СУРГАЛТЫН УТГА (бүдүүвч); дэлхийн өгөгдөл — ОЙРОЛЦОО (D.NOTE). */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, T = window.THREE;
const { clamp, lerp, nf, nfi, pack, seed0, rng } = KIT;
const { costDist, contours, gstats, grid, cmap, lut, legendBar, textFit, map2d, hav, dest, bearing, noise, h2r } = GK;
const D2R = Math.PI / 180, R2D = 180 / Math.PI, TAU = Math.PI * 2, G0 = 9.81;

/* ======================= нийтлэг ======================= */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const FNT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const arrIn = (a, n) => (Array.isArray(a) ? a.slice(-n).filter(Array.isArray) : []);
const ctexOf = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const cnv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
function txt(c, s, x, y, o = {}) {   // канвасын текст (тайрч багтаана)
  c.font = FNT(o.s || 22, o.w || 700); c.fillStyle = o.c || "#e2e8f0"; c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle";
  c.fillText(o.max ? textFit(c, String(s), o.max) : String(s), x, y);
}
const latS = (v) => (Number.isFinite(v) ? `${nf(Math.abs(v), 1)}° ${v >= 0 ? "х.ө." : "ө.ө."}` : "—");
const lonS = (v) => (Number.isFinite(v) ? `${nf(Math.abs(v), 1)}° ${v >= 0 ? "з.у." : "б.у."}` : "—");
function ols(pts) {   // хамгийн бага квадрат: y = a + b·x
  const n = pts.length; if (n < 2) return { a: NaN, b: NaN, r2: NaN };
  let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0; for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
  const d = n * sxx - sx * sx; if (Math.abs(d) < 1e-12) return { a: NaN, b: NaN, r2: NaN };
  const b = (n * sxy - sx * sy) / d, a = (sy - b * sx) / n, ss = syy - sy * sy / n, r2 = ss > 0 ? clamp((b * (sxy - sx * sy / n)) / ss, 0, 1) : NaN; return { a, b, r2 };
}

/* ======================= struct — галт уулын бүтэц ======================= */
const VT = {
  shield: { n: "Бамбай галт уул", e: "Гавайн: шингэн лаавын урсгал, оргилуур", vei: "0–1", col: "#3b3634", ex: "Мауна-Лоа, Килауэа (Хавай)", ch: 3, uc: 0.03, rock: "базальт" },
  cinder: { n: "Шлакан конус", e: "Стромболийн: шлак, галт уулын бөмбөг шидэх", vei: "1–2", col: "#5b2e24", ex: "Парикутин (Мексик); Хорго (Монгол)", ch: 14, uc: 0.38, rock: "базальт" },
  strato: { n: "Давхраат галт уул", e: "Вулканы, Плинийн: лаав ба үнс ээлжилнэ", vei: "2–5", col: "#6b6158", ex: "Фүжи, Сент-Хеленс, Ключевская Сопка", ch: 6, uc: 0.05, rock: "андезит" },
  dome: { n: "Лаавын бөмбөгөр", e: "Пелейн: бөмбөгөр нурж пирокласт урсгал", vei: "2–4", col: "#8f8a84", ex: "Сент-Хеленсийн бөмбөгөр, Мерапи", ch: 5, uc: 0, rock: "дацит, риолит" },
  caldera: { n: "Кальдер", e: "Плинийн, хэт Плинийн: камер хоосорч нурна", vei: "6–8", col: "#6d6459", ex: "Йеллоустоун, Кракатау, Санторини (Тира)", ch: 6, uc: 0.42, rock: "риолит" },
};
const VK = Object.keys(VT);
const VSH = {
  shield: (u) => (u < 0.03 ? 0.955 + 0.03 * (u / 0.03) ** 2 : Math.pow(Math.max(0, 1 - u ** 1.7), 1.15)),
  cinder: (u) => (u < 0.38 ? 0.62 + 0.38 * (u / 0.38) ** 2 : Math.max(0, (1 - u) / 0.62)),
  strato: (u) => (u < 0.05 ? 0.9 + 0.1 * (u / 0.05) ** 2 : Math.pow(Math.max(0, (1 - u) / 0.95), 2.4)),
  dome: (u) => Math.pow(Math.max(0, 1 - u ** 2.4), 0.42),
  caldera: (u) => (u < 0.378 ? 0.28 + 0.04 * (u / 0.42) ** 2 : u < 0.42 ? lerp(0.31, 1, (u - 0.378) / 0.042) : Math.pow(Math.max(0, (1 - u) / 0.58), 1.5)),
};
const VI = {}; for (const k of VK) { let s = 0; for (let q = 0; q < 400; q++) { const u = (q + 0.5) / 400; s += VSH[k](u) * u / 400; } VI[k] = s; }
const lgEtaOf = (si) => clamp(2 + 0.29 * (si - 48), 1, 11);
const magT = (si) => clamp(1200 - 13 * (si - 48), 700, 1250);
function vmodel(si, gas, lv) {
  const le = lgEtaOf(si); let k;
  if (le < 4.2) k = gas >= 3 ? "cinder" : "shield"; else if (le < 7.4) k = "strato"; else k = gas < 2 ? "dome" : lv >= 1.5 ? "caldera" : "strato";
  const a = k === "shield" ? 0.05 + 0.015 * (le - 1) : k === "cinder" ? 0.34 : k === "strato" ? 0.2 + 0.03 * (le - 4.2) : k === "dome" ? 0.45 + 0.05 * (le - 7.4) : 0.13;
  const V = Math.min(10 ** lv, k === "cinder" ? 0.3 : k === "dome" ? 3 : 1e9), R = Math.cbrt(V / (TAU * a * VI[k])), H = a * R, f = VSH[k], uc = VT[k].uc;
  let mx = 0; for (let q = 0; q < 200; q++) { const u0 = Math.max(uc, q / 200), u1 = Math.min(1, u0 + 0.005); if (u1 <= u0) continue; mx = Math.max(mx, Math.atan((f(u0) - f(u1)) * H / ((u1 - u0) * R)) * R2D); }
  const mean = Math.atan(f(Math.min(0.999, uc + 1e-3)) * H / (R * (1 - uc))) * R2D;
  return { k, le, T: magT(si), V, R, H, a, mean, mx, f, uc };
}
const slopeAt = (m, u) => { const d = 0.006, a = clamp(u - d, 0, 1), b = clamp(u + d, 0, 1); return Math.atan(Math.abs(m.f(a) - m.f(b)) * m.H / ((b - a) * m.R)) * R2D; };

const M = {};
M.struct = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, RS = 4.0, RG = 4.6, DG = 1.5, HP = RG, CW = 512, PHL = Math.PI * 1.5, AT = SM ? [0, DG + 0.03, 0] : [-1.9, DG + 0.03, 0];
  const st = { seed: seed0(), hid: null, recs: [], probes: 0, found: 0, tries: 0, styles: [] };
  let m = null, sc = 1, hz = 1, erT = -1, erK = "", hidM = null;
  const grp = new T.Group(); grp.position.set(...AT); grp.rotation.y = Math.PI / 4; K.root.add(grp);
  const vmat = K.own("#ffffff", { r: 0.86, side: true }); vmat.vertexColors = true;
  let vgeo = new T.BufferGeometry(); const vol = new T.Mesh(vgeo, vmat); vol.castShadow = vol.receiveShadow = true; grp.add(vol);
  X.tag(vol, "Галт уулын загвар — 270° зүсэлт: дотоод бүтэц онгорхой талд");
  const scv = cnv(CW, CW), sctx = scv.getContext("2d"), stex = ctexOf(scv), pgeo = new T.PlaneGeometry(RG, HP);
  const smat = K.own("#ffffff", { r: 0.92, side: true }); smat.map = stex; smat.alphaTest = 0.5;
  const pA = new T.Mesh(pgeo, smat), pB = new T.Mesh(pgeo, smat); pA.rotation.y = -Math.PI / 2; pA.position.set(0, -DG + HP / 2, RG / 2); pB.scale.x = -1; pB.position.set(-RG / 2, -DG + HP / 2, 0);
  grp.add(pA, pB); X.tag(pA, "Зүсэлт: магмын камер, суваг, дотоод давхарга"); X.tag(pB, "Зүсэлт: магмын камер, суваг, дотоод давхарга");
  const NPT = G.low ? 260 : 520, pr = G.parts(NPT, { size: 0.09, parent: grp }), PS = Array.from({ length: NPT }, () => [0, 0, 0, 0]);
  const pM = new T.Mesh(K.ballGeo(), X.mat("#facc15", { e: "#facc15", ei: 0.5 })); pM.scale.setScalar(0.07); grp.add(pM); X.tag(pM, "Налуу хэмжих цэг (гулсуураар зөөнө)");
  const pArr = G.arrow([0, 0, 0], [0, 0.1, 0], "#facc15", 0.025); grp.add(pArr.g);
  const lP = K.label("", pM, { cls: "hot" }), lT = K.label("", [0, 0, 0], { cls: "big" }), lC = K.label("Магмын камер", [0, 0, 0], { wide: true });
  const bd = G.board(1024, 640, { w: 5.2, at: SM ? [5.6, 0, 0.4] : [5.3, 0, 0.9], tilt: -1.0, title: "Галт уулын төрлүүдийн хүснэгт" });
  const PH0 = 0.12 * Math.PI, dirOf = (ph) => [Math.sin(ph), Math.cos(ph)];
  const yS = (z) => z * sc * hz, rS = (r) => r * sc;            // км → дм
  const depthS = (d) => -DG * clamp(d / (Math.max(8, VT[m.k].ch * 1.6)), 0, 1);  // гүний бүдүүвч масштаб
  function geom() {
    const k = m.k; sc = Math.min(RS / m.R, 2.9 / Math.max(1e-6, m.H * hz)); const N = 90, pts = [[0, -DG], [RG, -DG], [RG, 0]];
    for (let q = N; q >= 0; q--) { const u = q / N; pts.push([rS(u * m.R), yS(m.f(u) * m.H)]); }
    vgeo.dispose(); vgeo = new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(r, 0.0005), y)), G.low ? 48 : 72, 0, PHL); vol.geometry = vgeo;
    const P3 = vgeo.attributes.position, C = new Float32Array(P3.count * 3), top = yS(m.H), cA = h2r(VT[k].col), cB = h2r("#6e5a46"), cS = [236, 240, 244], cL = [120, 150, 80];
    for (let q = 0; q < P3.count; q++) { const y = P3.getY(q), r = Math.hypot(P3.getX(q), P3.getZ(q)); let c;
      if (y < -1e-3) c = Math.floor(-y / 0.3) % 2 ? cB : cB.map((v) => v * 0.86);
      else if (r > rS(m.R) + 0.02) c = cL;
      else { const t = clamp(y / (top || 1), 0, 1); c = cA.map((v) => v * (0.82 + 0.3 * t)); if (k === "strato" && m.H > 2.4 && t > 0.78) c = cS; if (k === "caldera" && r < rS(m.R * 0.37)) c = [58, 110, 170]; }
      C[q * 3] = G.lin[clamp(c[0] | 0, 0, 255)]; C[q * 3 + 1] = G.lin[clamp(c[1] | 0, 0, 255)]; C[q * 3 + 2] = G.lin[clamp(c[2] | 0, 0, 255)]; }
    vgeo.setAttribute("color", new T.BufferAttribute(C, 3)); vgeo.computeVertexNormals();
    section(); probe();
    const tp = yS(m.H * m.f(0)); lT.at([AT[0], AT[1] + Math.max(tp, yS(m.H)) + 0.55, AT[2]]).set(VT[k].n);
    const cy = depthS(VT[k].ch); lC.at([AT[0] - 0.3, AT[1] + cy, AT[2] + 0.9]).show(k !== "cinder");
  }
  function section() {   // зүсэлтийн канвас: тэнхлэг зүүн талд (r = 0), босоо: −DG … HP − DG
    const c = sctx, k = m.k, px = (r) => r / RG * CW, py = (y) => CW - (y + DG) / HP * CW, ys0 = py(0), Rp = px(rS(m.R)); c.clearRect(0, 0, CW, CW);
    for (let q = 0; q * 0.3 < DG; q++) { c.fillStyle = q % 2 ? "#7a6450" : "#8c735b"; c.fillRect(0, py(-q * 0.3), CW, py(-(q + 1) * 0.3) - py(-q * 0.3) + 1); }
    c.fillStyle = "rgba(0,0,0,.18)"; for (let q = 0; q < 140; q++) { const x = (q * 97) % CW, y = ys0 + ((q * 53) % Math.max(1, CW - ys0)); c.fillRect(x, y, 3, 2); }
    const prof = () => { c.beginPath(); c.moveTo(0, ys0 + 1); for (let q = 0; q <= 120; q++) { const u = q / 120; c.lineTo(px(rS(u * m.R)), py(yS(m.f(u) * m.H))); } c.lineTo(Rp + 1, ys0 + 1); c.closePath(); };
    c.save(); prof(); c.clip(); c.fillStyle = VT[k].col; c.fillRect(0, 0, CW, ys0 + 2);
    const nL = k === "shield" ? 14 : k === "strato" || k === "caldera" ? 10 : k === "cinder" ? 9 : 7;
    for (let L = 1; L <= nL; L++) { const off = L / (nL + 1); c.beginPath();
      for (let q = 0; q <= 120; q++) { const u = q / 120, x = px(rS(u * m.R)); let y;
        if (k === "dome") { const s = 1 - off; y = py(yS(m.f(Math.min(1, u / s)) * m.H * s)); if (u > s) y = ys0; }
        else y = Math.min(ys0, py(yS(m.f(u) * m.H)) + off * (ys0 - py(yS(m.H)))); q ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.lineWidth = k === "shield" ? 2 : 5; c.strokeStyle = k === "strato" || k === "caldera" ? (L % 2 ? "#a99f8f" : "#3e3833") : k === "cinder" ? "#7d3b2b" : k === "dome" ? "#a9a49d" : "#57504c"; c.stroke(); }
    c.restore();
    const ch = VT[k].ch, cy = py(depthS(ch)), cr = k === "caldera" ? Rp * 0.42 : Math.max(18, Rp * 0.16);
    if (k !== "cinder") { const gr = c.createRadialGradient(0, cy, 4, 0, cy, cr); gr.addColorStop(0, "#fde047"); gr.addColorStop(0.45, "#f97316"); gr.addColorStop(1, "#b91c1c");
      c.fillStyle = gr; c.beginPath(); c.ellipse(0, cy, cr, cr * 0.45, 0, 0, TAU); c.fill(); c.strokeStyle = "#7f1d1d"; c.lineWidth = 2; c.stroke(); }
    const topY = py(yS(m.H * m.f(0))), cw = k === "caldera" ? Rp * 0.1 : k === "shield" ? 7 : 6;
    c.fillStyle = "#ea580c"; c.fillRect(0, Math.min(topY, cy), cw, Math.abs(cy - topY) + (k === "cinder" ? CW : 0));
    if (k === "strato" || k === "caldera") { c.fillRect(0, py(depthS(ch * 0.45)), Rp * 0.35, 5); c.save(); c.translate(Rp * 0.2, py(yS(m.H * 0.25))); c.rotate(-0.9); c.fillRect(0, 0, 4, 60); c.restore(); }
    if (k === "caldera") { c.strokeStyle = "#1f1a17"; c.lineWidth = 3; c.setLineDash([10, 6]); c.beginPath(); c.moveTo(Rp * 0.42, py(yS(m.H))); c.lineTo(Rp * 0.42, cy); c.stroke(); c.setLineDash([]);
      c.fillStyle = "#3b6ea8"; c.fillRect(0, py(yS(m.H * 0.32)), Rp * 0.38, 4); }
    c.strokeStyle = "rgba(15,23,42,.9)"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, ys0); c.lineTo(CW, ys0); c.stroke();
    stex.needsUpdate = true;
  }
  function probe() {
    const u = clamp(+P.pu / 100, 0.02, 0.99), [sx, sz] = dirOf(PH0), r = rS(u * m.R), y = yS(m.f(u) * m.H) + 0.06; pM.position.set(sx * r, y, sz * r);
    const s = slopeAt(m, u), d = 0.6, u2 = clamp(u + 0.12, 0, 1), r2 = rS(u2 * m.R), y2 = yS(m.f(u2) * m.H) + 0.06;
    const L0 = Math.hypot(r2 - r, y2 - y) || 1; pArr.set([sx * r, y, sz * r], [sx * (r + (r2 - r) / L0 * d), y + (y2 - y) / L0 * d, sz * (r + (r2 - r) / L0 * d)]);
    lP.set(`налуу ${nf(s, 1)}° · ${nf(u * m.R, u * m.R < 3 ? 2 : 1)} км`); return s;
  }
  function plotProf() {
    const pts = []; for (let q = 0; q <= 60; q++) { const u = q / 60; pts.push([+(u * m.R).toFixed(3), +(m.f(u) * m.H).toFixed(4)]); } X.plotSet(0, pts);
    const h = []; if (hidM) for (let q = 0; q <= 60; q++) { const u = q / 60; h.push([+(u * hidM.R).toFixed(3), +(hidM.f(u) * hidM.H).toFixed(4)]); } X.plotSet(1, h);
  }
  function board() {
    const c = bd.ctx, W = bd.cw, H = bd.ch; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    txt(c, "Галт уулын хэлбэр ба магма (сургалтын утга)", 20, 30, { s: 28, w: 800, max: W - 40 });
    const cols = [[20, "Төрөл"], [300, "SiO₂, %"], [420, "Налуу"], [540, "H / R"], [650, "Дэлбэрэлт, VEI"]], R0 = [["shield", "45–52", "2–8°", "0.05–0.1"], ["cinder", "47–55", "30–33°", "≈ 0.34"],
      ["strato", "53–66", "10–30°", "0.2–0.3"], ["dome", "> 66", "> 30°", "0.45–0.6"], ["caldera", "> 66", "хотгор", "—"]];
    cols.forEach(([x, t]) => txt(c, t, x, 76, { s: 20, c: "#94a3b8" }));
    R0.forEach(([k, s, sl, hr], q) => { const y = 118 + q * 50; if (k === m.k) { c.fillStyle = "rgba(250,204,21,.18)"; c.fillRect(10, y - 23, W - 20, 46); }
      c.fillStyle = VT[k].col; c.fillRect(20, y - 12, 24, 24); txt(c, VT[k].n, 54, y, { s: 21, max: 240 }); txt(c, s, 300, y, { s: 21 }); txt(c, sl, 420, y, { s: 21 }); txt(c, hr, 540, y, { s: 21 });
      txt(c, `${VT[k].e.split(":")[0]}, ${VT[k].vei}`, 650, y, { s: 20, max: W - 670 }); });
    const byT = {}; for (const v of D.W.volc) (byT[v.type] ||= []).push(v);
    let y = 392; txt(c, "Жишиг (D.W.volc, ойролцоо):", 20, y, { s: 21, c: "#fde68a" });
    for (const t of ["бамбай", "давхраат", "кальдер"]) { y += 40; const L0 = (byT[t] || []).slice(0, 5).map((v) => `${v.name} ${nfi(v.h)} м`).join(", "); txt(c, `${t}: ${L0}`, 20, y, { s: 19, max: W - 40 }); }
    y += 52; txt(c, `Одоо: ${VT[m.k].n} · SiO₂ ${nf(+P.si, 0)} % · lg η = ${nf(m.le, 1)} Па·с · H/R = ${nf(m.a, 2)} · дундаж налуу ${nf(m.mean, 1)}°`, 20, y, { s: 21, c: "#a7f3d0", max: W - 40 });
    txt(c, `Монголд: Хорго, Тариат, Дариганга — шлакан конусууд · зүсэлтийн гүн бүдүүвч (${nf(Math.max(8, VT[m.k].ch * 1.6), 0)} км)`, 20, H - 24, { s: 18, c: "#94a3b8", max: W - 40 }); bd.dirty();
  }
  function update() { m = vmodel(+P.si, +P.gas, +P.lv); hz = +P.hx; geom(); plotProf(); board(); }
  function newHidden() {
    const R = rng(st.seed ^ 0x51ed), pick = [[49, 1, 3], [51, 4, -1.5], [60, 3, 2], [71, 1, 0], [72, 4.5, 2.5]][R.int(0, 4)];
    st.hid = [clamp(pick[0] + R.int(-1, 1), 45, 75), clamp(pick[1] + (R() - 0.5), 0.5, 6), clamp(pick[2] + (R() - 0.5) * 0.6, -1.5, 4.5)].map((v) => +v.toFixed(2)); hidM = vmodel(...st.hid);
  }
  function erupt() {
    erT = 0; erK = m.k; const R = rng(st.seed + st.styles.length * 7 + 1), ex = m.k !== "shield" && m.k !== "dome";
    for (let i = 0; i < NPT; i++) { const lava = !ex || i % 3 === 0; PS[i] = [lava ? 0 : 1, PH0 - 0.25 * Math.PI + R() * 1.2 * Math.PI, R(), R()];
      pr.col(i, lava ? (R() < 0.5 ? "#f97316" : "#fde047") : (R() < 0.6 ? "#57534e" : "#a8a29e")); }
    if (!st.styles.includes(m.k)) st.styles.push(m.k); X.step(1); X.note(`${VT[m.k].n}: ${VT[m.k].e}`);
  }
  function tickParts(dt) {
    if (erT < 0) return; erT += dt; const tt = erT, lmax = clamp(1.35 - 0.13 * m.le, 0.15, 1), top = yS(m.f(0) * m.H);
    for (let i = 0; i < NPT; i++) { const [kind, ph, a, b] = PS[i], [sx, sz] = dirOf(ph);
      if (kind === 0) { const s = clamp((tt - a * 3) / (2.5 + 4 * m.le / 10), 0, 1) * lmax, u = Math.max(m.uc * 0.6, s); if (tt < a * 3) { pr.hide(i); continue; }
        const r = rS(u * m.R), y = yS(m.f(u) * m.H) + 0.04; pr.set(i, sx * r, y, sz * r); }
      else { const t0 = tt - a * 4; if (t0 < 0) { pr.hide(i); continue; } const hh = Math.min(5.5, t0 * (1.2 + b * 1.6) * (erK === "caldera" ? 1.6 : 1)), sp = 0.15 + hh * 0.22 * b;
        pr.set(i, sx * sp + hh * 0.18, top + hh, sz * sp); } }
    pr.flush(); if (erT > 9) { erT = -1; for (let i = 0; i < NPT; i++) pr.hide(i); pr.flush(); }
  }
  function score() {
    const R0 = st.recs, ks = new Set(R0.map((r) => r[3])), bySi = R0.slice().sort((a, b) => a[0] - b[0]), lo = bySi[0], hi = bySi[bySi.length - 1];
    const c1 = ks.size >= 3, c2 = !!(lo && hi && hi[0] - lo[0] >= 15 && hi[6] > lo[6]), c3 = st.found > 0, c4 = st.probes >= 3, c5 = st.styles.length >= 2;
    const sc = (c1 ? 25 : 0) + (c2 ? 20 : 0) + (c3 ? 25 : 0) + (c4 ? 10 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${ks.size} төрлийн галт уул бүртгэсэн (≥ 3, 25)<br>` +
      `${ok(c2)} SiO₂ ≥ 15 %-ийн мужид налуу өсөхийг харуулсан (20)${lo && hi ? ` — SiO₂ ${nf(lo[0], 0)} %: ${nf(lo[6], 1)}° → ${nf(hi[0], 0)} %: ${nf(hi[6], 1)}°` : ""}<br>` +
      `${ok(c3)} Нууц галт уулыг профилаар тодорхойлсон (25)${st.hid ? ` — ${VT[hidM.k].n}, SiO₂ ≈ ${nf(st.hid[0], 0)} %, оролдлого ${st.tries}` : ""}<br>` +
      `${ok(c4)} Энгэрийн налууг ${st.probes} цэгт уншсан (≥ 3, 10)<br>${ok(c5)} ${st.styles.length} төрлийн дэлбэрэлт ажигласан (≥ 2, 20)<br>` +
      "Лавлах: бамбай галт уул 2–10° (Мауна-Лоа ≈ 4–6°), шлакан конус 30–33° (сул чулууны тогтох өнцөг), давхраат 10–35° (оройдоо эгц), лаавын бөмбөгөр > 30°.");
    X.step(5);
  }
  const rd = () => [["Төрөл", VT[m.k].n], ["Зуурамтгай чанар lg η", nf(m.le, 1), "Па·с"], ["Магмын темп.", nf(m.T, 0), "°C"], ["Өндөр H", nf(m.H, m.H < 1 ? 2 : 1), "км"],
    ["Суурийн диаметр", nf(2 * m.R, 2 * m.R < 10 ? 1 : 0), "км"], ["Дундаж налуу", nf(m.mean, 1), "°"], ["Хамгийн их налуу", nf(m.mx, 1), "°"], ["Цэгийн налуу", nf(slopeAt(m, clamp(+P.pu / 100, 0.02, 0.99)), 1), "°"],
    ["Эзлэхүүн", nf(m.V, m.V < 10 ? 2 : 0), "км³"]];
  return {
    title: "Галт уулын бүтэц: хэлбэр, налуу ба магмын зуурамтгай чанар",
    goal: "Галт уулын <b>3D зүсэлт</b>-ээр магмын камер, суваг, тогоо, дотоод давхаргыг харж; магмын <b>SiO₂</b> ба хийн агууламжаас хамааран <b>бамбай, шлакан конус, давхраат, " +
      "лаавын бөмбөгөр, кальдер</b> үүсэхийг загварчлах; энгэрийн налуу, H/R харьцааг хэмжиж зуурамтгай чанартай холбох; профайлаар нууц галт уулын төрлийг тодорхойлох.",
    kit: ["Галт уулын 270° зүсэлттэй 3D загвар (камер, суваг, давхарга)", "Магмын найрлага: SiO₂ 45–75 %, хий 0.5–6 %", "Эзлэхүүн 0.03–30 000 км³", "Налуу хэмжигч (энгэр дээрх цэг)",
      "Профилийн график (одоогийн ба нууц)", "Төрлийн хүснэгт, дэлхийн жишиг галт уулс (D.W.volc)"],
    theory: "<b>Зуурамтгай чанар</b> SiO₂-оор огцом өснө: Si–O тетраэдр гинжлэгдэж, температур буурна. Загварт lg η ≈ 2 + 0.29·(SiO₂ − 48) Па·с (базальт ≈ 10², андезит ≈ 10⁵·⁵, риолит ≈ 10⁹·⁵ — сургалтын утга).<br>" +
      "<b>Хэлбэр:</b> шингэн базальт лаав хол урсаж налуу бага, өргөн <b>бамбай</b> (2–10°) үүсгэнэ; хийтэй базальт шлак шидэж <b>шлакан конус</b> (сул материалын тогтох өнцөг 30–33°); " +
      "андезит лаав ба үнс ээлжилж <b>давхраат</b> галт уул (оройдоо эгц, хотгор профиль); зуурамтгай хийгүй магма <b>бөмбөгөр</b>; хийтэй их эзлэхүүнтэй риолит камер хоосорч <b>кальдер</b> болж нурна.<br>" +
      "<b>Налуу:</b> tan β = Δz/Δr. Эзлэхүүн V = 2π∫z(r)·r dr. Дэлбэрэлтийн хүч (VEI 0–8) зуурамтгай чанар ба хийгээр өснө: хий зуурамтгай магмаас чөлөөтэй гарч чадахгүй.",
    safety: "Компьютерийн загвар. Идэвхтэй галт ууланд: хориотой бүсэд бүү нэвтэр; пирокласт урсгал (> 100 км/ц, 700 °C), лахар (шавар урсгал), CO₂ ба SO₂ хий хотгорт хуримтлагдана — " +
      "тогоо руу бүү буу; хамгаалалтын малгай, амьсгалын маск, хийн мэдрэгчтэй, салхины дээд талд ажилла.",
    steps: ["SiO₂ ба хийг өөрчилж галт уулын төрөл, зүсэлт дэх камер, давхаргыг ажиглана.", "«Дэлбэрүүлэх» — лаавын урсгал ба үнсний баганыг харьцуулна.",
      "Энгэрийн цэгийг зөөж налууг уншина (≥ 3 цэг).", "SiO₂-ийн өөр утгуудаар «Хэмжилт бүртгэх» — налуу, H/R-ийг харьцуулна.",
      "Нууц галт уулын профилд тааруулж «Таамаг шалгах».", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "si", n: "Магмын SiO₂", u: "%", min: 45, max: 75, step: 1, v: 58 },
      { k: "gas", n: "Ууссан хий (H₂O, CO₂)", u: "%", min: 0.5, max: 6, step: 0.5, v: 2.5 },
      { k: "lv", n: "Эзлэхүүн lg V (км³)", u: "", min: -1.5, max: 4.5, step: 0.5, v: 2 },
      { k: "pu", n: "Хэмжих цэг: төвөөс зай", u: "% R", min: 2, max: 98, step: 2, v: 50 },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 1, max: 4, step: 0.5, v: 1 },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "erupt", n: "Дэлбэрүүлэх", icon: "fire" }, { k: "guess", n: "Таамаг шалгах", icon: "search" },
      { k: "new", n: "Шинэ нууц галт уул", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Төвөөс зай, км", y: "Өндөр (суурнаас), км", type: "line", series: [{ n: "Одоогийн профиль", c: "#dc2626" }, { n: "Нууц галт уул", c: "#2563eb" }] },
    cols: ["SiO₂, %", "Хий, %", "lg η", "Төрөл", "H, км", "Диаметр, км", "Дундаж налуу, °", "Дэлбэрэлт"],
    view: K.view(SM ? { w: 10, h: 8.4, target: [0.4, 2.4, 0], dir: [0, 0.45, 1] } : { w: 16.6, h: 7.4, target: [0.2, 2.3, 0.3], dir: [0, 0.4, 1] }),
    reset() { st.seed = seed0(); st.recs = []; st.probes = 0; st.found = 0; st.tries = 0; st.styles = []; erT = -1; X.clearRows(); X.result(null); newHidden(); update(); },
    onParam(k) { if (k === "pu") { st.probes++; probe(); X.step(2); return; } update(); if (k === "si" || k === "gas") X.step(0); },
    onAction(k) {
      if (k === "rec") { const r = [+P.si, +P.gas, +m.le.toFixed(2), m.k, +m.H.toFixed(3), +(2 * m.R).toFixed(2), +m.mean.toFixed(2)];
        X.row([nf(r[0], 0), nf(r[1], 1), nf(r[2], 1), VT[m.k].n, nf(m.H, 2), nf(2 * m.R, 1), nf(m.mean, 1), VT[m.k].e.split(":")[0]]); st.recs.push(r); if (st.recs.length > 40) st.recs.shift(); X.step(3);
        X.note(`Бүртгэв: ${VT[m.k].n}, налуу ${nf(m.mean, 1)}°`); }
      else if (k === "erupt") erupt();
      else if (k === "guess") { st.tries++; const okT = m.k === hidM.k, okA = Math.abs(m.R / hidM.R - 1) < 0.35 && Math.abs(m.a / hidM.a - 1) < 0.25;
        if (okT && okA) { st.found = 1; X.note(`Зөв! ${VT[hidM.k].n} (SiO₂ ≈ ${nf(st.hid[0], 0)} %)`); X.step(4); }
        else X.note(okT ? "Төрөл зөв, хэмжээ (R, H/R) зөрж байна — эзлэхүүн, SiO₂-ийг тааруул" : "Профиль таарахгүй байна — налуу ба хэлбэрийг харьцуул", true); }
      else if (k === "new") { st.seed = seed0(); st.found = 0; st.tries = 0; newHidden(); plotProf(); X.note("Шинэ нууц галт уул"); }
      else if (k === "chk") score();
    },
    tick(dt) { tickParts(clamp(dt, 0, 0.05)); },
    read: rd,
    busy: () => erT >= 0,
    snap: () => pack({ seed: st.seed, hid: st.hid, recs: st.recs, probes: st.probes, found: st.found, tries: st.tries, styles: st.styles }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      if (Array.isArray(s.hid) && s.hid.length === 3) { st.hid = [num(s.hid[0], 45, 75, 50), num(s.hid[1], 0.5, 6, 1), num(s.hid[2], -1.5, 4.5, 2)]; hidM = vmodel(...st.hid); }
      st.recs = arrIn(s.recs, 40).filter((r) => r.length >= 7).map((r) => [num(r[0], 45, 75, 50), num(r[1], 0, 6, 1), num(r[2], 0, 12, 2), oneOf(r[3], VK, "shield"), num(r[4], 0, 100, 0), num(r[5], 0, 1000, 0),
        num(r[6], 0, 90, 0)]);
      st.probes = Math.round(num(s.probes, 0, 1e6, 0)); st.found = s.found ? 1 : 0; st.tries = Math.round(num(s.tries, 0, 1e6, 0));
      st.styles = (Array.isArray(s.styles) ? s.styles : []).filter((k) => VK.includes(k)).slice(0, 5); update();
    },
    dispose() { vgeo.dispose(); pgeo.dispose(); stex.dispose(); },
  };
};

/* ======================= magma — магмын процесс ======================= */
// Катц ба бусад (2003)-ын перидотитын солидус/ликвидус (P, ГПа = 0.033·z км); устай солидус ΔT = 43·(10·w)^0.75 — сургалтын хялбаршуулалт
const solD = (z) => { const p = 0.033 * z; return 1085.7 + 132.9 * p - 5.1 * p * p; };
const liqL = (z) => { const p = 0.033 * z; return 1475 + 80 * p - 3.2 * p * p; };
const dTw = (w) => (w > 0 ? 43 * Math.pow(10 * w, 0.75) : 0);
const adi = (tp, z) => tp + 0.4 * z;
const MECH = { dec: ["Даралт буурах (тэлэх хил)", 1350, 0.02, 45], flux: ["Ус нэмэгдэх (субдукц)", 1350, 0.5, 70], plume: ["Халуун цэг (мантийн бамбар)", 1550, 0.05, 90],
  none: ["Зузаан литосфер (хайлалтгүй)", 1330, 0.02, 110] };
const FORM = { dike: "Дайк (босоо судал)", sill: "Силл (хэвтээ давхарга)", lacc: "Лакколит (бөмбөгөр)", pluton: "Плутон (шток, батолит)" };
const FK = Object.keys(FORM);
function meltOf(tp, w, zL) {   // zL … 120 км мужид адиабат > солидус
  let F = 0, z0 = NaN, zF = zL, top = NaN;
  for (let z = 120; z >= zL; z -= 1) { const Ts = solD(z) - dTw(w), Tl = liqL(z) - dTw(w) * 0.5, Ta = adi(tp, z); if (Ta > Ts) { const f = Math.pow(clamp((Ta - Ts) / (Tl - Ts), 0, 1), 1.5);
    if (!(z0 === z0)) z0 = z; top = z; if (f > F) { F = f; zF = z; } } }
  return { F, z0, top, zF };
}
M.magma = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, BW = 9, BD = 3, Y0 = 0.12, AT = SM ? [0, Y0, 0] : [-1.4, Y0, 0];
  const SC = [[4, 0.06], [35, 0.035], [120, 0.025]], HB = 4 * 0.06 + 31 * 0.035 + 85 * 0.025;
  const yD = (d) => { let y = 0, pv = 0; for (const [lim, s] of SC) { const a = Math.min(d, lim) - pv; if (a > 0) y += a * s; pv = lim; if (d <= lim) break; } return Y0 + HB - y; };
  const LAY = (zL) => [{ h: (120 - zL) * 0.025, color: "#9a4a2e", name: "Астеносфер", pat: "granite", rho: 3250 }, { h: (zL - 35) * 0.025, color: "#556b3a", name: "Литосферийн манти", pat: "granite", rho: 3300 },
    { h: 17 * 0.035, color: "#5d5866", name: "Доод царцдас", pat: "granite", rho: 2900 }, { h: 14 * 0.035, color: "#b9998a", name: "Дээд царцдас", pat: "granite", rho: 2700 },
    { h: 2 * 0.06, color: "#d8d2c2", name: "Шохойн чулуу", pat: "lime", rho: 2350 }, { h: 2 * 0.06, color: "#c9a26b", name: "Элсэн чулуу", pat: "sand", rho: 2350 }];
  const LD = [[120, 3250], [0, 3300], [35, 2900], [18, 2700], [4, 2350], [2, 2350]];   // давхаргын доод гүн (zL-ээр солигдоно), нягт
  const st = { seed: seed0(), recs: [], last: null };
  let mlt = null, R = null, an = -1, blk = null, zLb = -1;
  const grp = new T.Group(); grp.position.set(AT[0], 0, AT[2]); K.root.add(grp); const ZF = BD / 2 + 0.03;
  const CH = X.col("#f97316"), CR = ["#2f2f33", "#5f5a5a", "#c9b4a6"].map((h) => X.col(h));
  const glowM = K.own("#f97316", { e: "#f97316", ei: 0.9, op: 0.55 }), meltZ = new T.Mesh(K.ballGeo(), glowM); grp.add(meltZ); X.tag(meltZ, "Хэсэгчилсэн хайлалтын бүс (мантид)");
  const hotM = K.own("#f97316", { e: "#ea580c", ei: 1.1 }), chM = K.own("#ef4444", { e: "#dc2626", ei: 0.9 }), aurM = K.own("#f9a8d4", { op: 0.38 });
  const blob = new T.Mesh(K.ballGeo(), hotM), cham = new T.Mesh(K.ballGeo(), chM), intr = new T.Mesh(K.boxGeo(), hotM), lac = new T.Mesh(K.ballGeo(), hotM), aur = new T.Mesh(K.ballGeo(), aurM);
  const feed = K.rod(0.025, "#f97316"), dome = new T.Mesh(K.ballGeo(), X.mat("#c9a26b")), cone = K.sculpt("gv-cone", (s) => s.cone(0.55, 0.42, 0, 0, 0, "#3f3a36", { seg: 24 }).cone(0.14, 0.1, 0, 0.36, 0, "#ea580c"));
  feed.material = hotM; grp.add(blob, cham, intr, lac, aur, feed, dome, cone); X.tag(cham, "Магмын камер (саармаг хөвөлтийн түвшин)"); X.tag(intr, "Интрузи — магмын биет"); X.tag(lac, "Интрузи — магмын биет");
  const lM = K.label("Мохо — 35 км", [0, 0, 0], { wide: true }), lL = K.label("", [0, 0, 0], { wide: true }), lZ = K.label("", meltZ, { cls: "hot" }), lI = K.label("", [0, 0, 0], { cls: "hot" });
  const bd = G.board(1024, 640, { w: 4.8, at: SM ? [6.6, 0, 0.6] : [6.0, 0, 0.9], tilt: -1.0, title: "Магмын камерын самбар" });
  const siOf = () => clamp(48 - 2.5 * (0.25 - Math.min(0.25, mlt.F)) * 4 + 0.3 * +P.dif, 44, 76);
  const rhoM = (si) => 2750 - 13 * (si - 48);
  function layersD(zL) { return LD.map(([d, r], q) => [q === 1 ? zL : d, r]); }
  function model() {
    const tp = +P.tp, w = +P.w, zL = +P.zL; mlt = meltOf(tp, w, zL);
    if (mlt.F <= 0.001) { R = { melt: false }; return; }
    const si = siOf(), rm = rhoM(si), L0 = layersD(zL); let stall = 0, rhoA = 2350;   // доороос дээш: нягт ≤ магм болох анхны давхаргын суурь
    for (let q = 1; q < L0.length; q++) { const [base, rho] = L0[q]; if (rho <= rm) { stall = base; rhoA = rho; break; } }
    const gas = +P.gas, vol = +P.vol, dP = 2.5 * gas + 0.8 * (vol + 3), sig = P.sig, dPc = 10 + (sig === "comp" ? 10 : sig === "ext" ? -5 : 0);
    const dPh = Math.max(0, (rm - rhoA) * G0 * stall * 1000 / 1e6), frac = dP >= dPc || stall === 0;
    let form = "pluton"; if (frac) form = sig === "ext" ? "dike" : sig === "comp" ? "sill" : stall <= 6 && si >= 62 ? "lacc" : "sill"; if (stall === 0) form = "dike";
    const erupt = form === "dike" && dP - dPc >= dPh, v3 = (vol + 3) / 6;
    const thick = form === "dike" ? 1 + 2 * 10 ** v3 : form === "sill" ? 10 ** (1 + 1.5 * v3) : form === "lacc" ? 10 ** (2 + 1.3 * v3) : 10 ** (3 + v3);
    const b = thick / 2, tCool = b * b / (4 * 0.64 * 1e-6) / 3.156e7, grain = 0.03 * Math.sqrt(tCool), Tm = magT(si), Th = 10 + 25 * Math.max(stall, 1);
    const cls = si < 52 ? 0 : si < 63 ? 1 : 2, tex = grain < 0.1 ? 0 : grain < 1 ? 1 : grain < 5 ? 2 : 3;
    const ROCK = [["базальт", "базальт", "долерит", "габбро"], ["андезит", "андезит", "диорит-порфирит", "диорит"], ["риолит", "риолит", "гранит-порфир", "гранит"]];
    const host = stall <= 2 ? "элсэн чулуу → кварцит" : stall <= 4 ? "шохойн чулуу → гантиг" : stall <= 18 ? "гранит, гнейс → эвэрлэг чулуу" : "габбро, гранулит (бага өөрчлөлт)";
    R = { melt: true, si, rm, stall, rhoA, dP, dPc, dPh, frac, form, erupt, thick, tCool, grain, rock: ROCK[cls][tex], tex, Tm, Tc: (Tm + Th) / 2, aur: thick * 0.6, host, zm: (mlt.top + mlt.z0) / 2 };
  }
  function block() {
    const zL = +P.zL; if (blk && zLb === zL) return; zLb = zL; const lays = LAY(zL).map((l) => ({ ...l, h: Math.max(0.02, l.h) }));
    if (!blk) blk = G.block({ w: BW, d: BD, layers: lays, cut: false, at: [AT[0], Y0, AT[2]] }); else blk.set({ layers: lays });
    X.tag(blk.g.children[0] || blk.g, "Литосферийн блок зүсэлт (босоо масштаб бүдүүвч)");
    lM.at([AT[0] - BW / 2 + 1.0, yD(35) + 0.05, ZF]); lL.at([AT[0] + BW / 2 - 1.6, yD(zL) + 0.05, ZF]).set(`Литосферийн суурь — ${zL} км`);
  }
  function chartT() {
    const tp = +P.tp, w = +P.w, zL = +P.zL, a = [], sd = [], sw = [], gt = [], Ta = adi(tp, zL);
    for (let z = 0; z <= 120; z += 5) { a.push([+adi(tp, z).toFixed(1), -z]); sd.push([+solD(z).toFixed(1), -z]); sw.push([+(solD(z) - dTw(w)).toFixed(1), -z]); }
    for (let z = 0; z <= zL; z += 5) gt.push([+(10 + (Ta - 10) * z / zL).toFixed(1), -z]);
    X.plotSet(0, a.filter(([, y]) => -y >= zL)); X.plotSet(1, sd); X.plotSet(2, sw); X.plotSet(3, gt);
  }
  function scene(t) {   // t: 0…1 хөдөлгөөний явц (1 = эцсийн төлөв)
    const F = mlt.F, on = R.melt; meltZ.visible = on;
    if (on) { const y0 = yD(Math.min(120, mlt.z0)), y1 = yD(mlt.top); meltZ.position.set(0, (y0 + y1) / 2, ZF - 0.12); meltZ.scale.set(0.9 + 6 * F, Math.max(0.12, (y1 - y0) / 2), 0.16);
      glowM.opacity = 0.3 + 1.5 * F; lZ.set(`Хайлалт F = ${nf(F * 100, 1)} %`); } else lZ.set("");
    [blob, cham, intr, lac, aur, feed, dome, cone].forEach((q) => (q.visible = false)); lI.show(false); if (!on) return;
    const ys = yD(R.stall), ym = yD(R.zm), t0 = clamp(t / 0.45, 0, 1), t1 = clamp((t - 0.45) / 0.25, 0, 1), t2 = clamp((t - 0.7) / 0.3, 0, 1);
    if (t < 0.45) { blob.visible = true; blob.scale.set(0.16, 0.22, 0.06); blob.position.set(0, lerp(ym, ys - 0.1, t0 * t0), ZF); }
    feed.visible = true; K.seg(feed, [0, ym, ZF], [0, lerp(ym, ys - 0.1, t0 * t0), ZF], 0.025);
    if (t >= 0.45) { cham.visible = true; const s = 0.15 + 0.2 * t1; cham.scale.set(s * 2.2, s * 0.7, 0.07); cham.position.set(0, ys - 0.12, ZF); }
    if (t >= 0.7) { const f = R.form, s = t2, sh = 0.04 + 0.05 * Math.log10(R.thick); lI.show(true);
      if (f === "dike") { const top = R.erupt ? yD(0) : lerp(ys, yD(0), 0.55), yb = ys - 0.1; intr.visible = true; intr.scale.set(sh, (top - yb) * s, 0.05); intr.position.set(0.05, yb, ZF);
        if (R.erupt && s > 0.9) { cone.visible = true; cone.position.set(AT[0] * 0 + 0.05, yD(0), 0.6); } lI.at([0.5, (yb + top) / 2, ZF]); }
      else if (f === "sill") { intr.visible = true; intr.scale.set(2.6 * s, sh, 0.05); intr.position.set(0.6, ys - sh / 2 + 0.02, ZF); lI.at([0.6, ys + 0.12, ZF]); }
      else if (f === "lacc") { lac.visible = true; lac.scale.set(1.1 * s, 0.32 * s, 0.05); lac.position.set(0.4, ys - 0.05, ZF); dome.visible = true; dome.scale.set(1.3, 0.12 * s, 0.9);
        dome.position.set(0.4, yD(0) - 0.02, 0.2);
        lI.at([0.4, ys + 0.3, ZF]); }
      else { lac.visible = true; lac.scale.set(1.3 * s, 0.6 * s, 0.05); lac.position.set(0, ys - 0.25, ZF); lI.at([0, ys + 0.2, ZF]); }
      const bx = f === "dike" || f === "sill", tgt = bx ? intr : lac; aur.visible = s > 0.5; aur.position.copy(tgt.position); aur.position.z = ZF - 0.01; if (bx) aur.position.y += tgt.scale.y / 2;
      aur.scale.set(bx ? tgt.scale.x * 0.62 + 0.07 : tgt.scale.x * 1.2 + 0.05, bx ? tgt.scale.y * 0.56 + 0.07 : tgt.scale.y * 1.25 + 0.05, 0.02);
      const cool = clamp((t2 - 0.4) / 0.6, 0, 1); hotM.color.copy(CH).lerp(R.si < 52 ? CR[0] : R.si < 63 ? CR[1] : CR[2], cool); hotM.emissiveIntensity = 1.1 * (1 - cool);
      lI.set(`${FORM[f].split(" (")[0]} · ${nfi(R.thick)} м`); }
  }
  function board() {
    const c = bd.ctx, W = bd.cw, H = bd.ch; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    txt(c, "Нягт, даралт, хөргөлт", 20, 30, { s: 28, w: 800 });
    if (!R.melt) { txt(c, "Хайлалт алга: адиабат солидусыг огтлохгүй", 20, 100, { s: 26, c: "#fca5a5", max: W - 40 });
      txt(c, "Литосферийг нимгэлэх, Tp-г өсгөх, эсвэл ус нэмнэ үү", 20, 150, { s: 22, max: W - 40 }); bd.dirty(); return; }
    const L0 = layersD(+P.zL), nm = ["Астеносфер", "Лит. манти", "Доод царцдас", "Дээд царцдас", "Шохойн чулуу", "Элсэн чулуу"], x0 = 30, bw = 380, rx = (r) => x0 + (r - 2200) / 1200 * bw;
    L0.forEach(([, r], q) => { const y = 88 + (5 - q) * 40; c.fillStyle = "#334155"; c.fillRect(x0, y, bw, 30); c.fillStyle = r > R.rm ? "#22c55e" : "#ef4444"; c.fillRect(x0, y, rx(r) - x0, 30);
      txt(c, `${nm[q]} ${nfi(r)}`, x0 + 8, y + 15, { s: 18, c: "#fff", max: bw - 12 }); });
    c.strokeStyle = "#facc15"; c.lineWidth = 4; c.beginPath(); c.moveTo(rx(R.rm), 80); c.lineTo(rx(R.rm), 336); c.stroke();
    txt(c, `магм ${nfi(R.rm)} кг/м³ (SiO₂ ${nf(R.si, 0)} %)`, x0, 360, { s: 20, c: "#fde68a", max: bw + 40 });
    const gx = 470, gw = 520; txt(c, `Камерын илүүдэл даралт ΔP = ${nf(R.dP, 1)} МПа`, gx, 100, { s: 22, max: gw });
    c.fillStyle = "#334155"; c.fillRect(gx, 124, gw, 26); c.fillStyle = R.frac ? "#f97316" : "#38bdf8"; c.fillRect(gx, 124, gw * clamp(R.dP / 40, 0, 1), 26);
    c.fillStyle = "#fff"; c.fillRect(gx + gw * clamp(R.dPc / 40, 0, 1) - 2, 116, 4, 42); txt(c, `хагарах босго ${nf(R.dPc, 0)} МПа`, gx, 176, { s: 18, c: "#cbd5e1" });
    txt(c, `Саармаг хөвөлтийн гүн: ${R.stall ? nf(R.stall, 0) + " км" : "гадарга хүртэл"}`, gx, 214, { s: 21, max: gw });
    txt(c, `Хэлбэр: ${FORM[R.form]}${R.erupt ? " → дэлбэрэлт" : ""}`, gx, 252, { s: 21, c: "#fdba74", max: gw });
    txt(c, `Зузаан ${nfi(R.thick)} м · хөргөлт ${tFmt(R.tCool)}`, gx, 290, { s: 21, max: gw });
    txt(c, `Мөхлөг ≈ ${nf(R.grain, 2)} мм → ${R.rock}`, gx, 328, { s: 21, c: "#a7f3d0", max: gw });
    txt(c, `Контактын хувирал: ${R.host}, ≈ ${nfi(R.aur)} м, ${nfi(R.Tc)} °C`, 20, 420, { s: 20, max: W - 40 });
    txt(c, "Хайлалт: адиабат > солидус · Хөвөх: ρ(чулуулаг) > ρ(магм) · Хөргөлт t ≈ b²/(4λ²κ)", 20, 470, { s: 19, c: "#94a3b8", max: W - 40 });
    txt(c, "Нягт, даралт, хэмжээ — сургалтын утга; босоо масштаб бүдүүвч", 20, H - 26, { s: 18, c: "#64748b", max: W - 40 }); bd.dirty();
  }
  const tFmt = (y) => (!Number.isFinite(y) ? "—" : y < 1 / 12 ? `${nf(y * 365, 1)} хоног` : y < 1000 ? `${nf(y, y < 10 ? 1 : 0)} жил` : `${nfi(y)} жил`);
  function update(keepAnim) { model(); block(); chartT(); if (!keepAnim) an = -1; scene(an >= 0 ? an : st.last ? 1 : 0.12); board(); }
  function mechOf(r) { return r[2] >= 0.2 ? "flux" : r[1] >= 1450 ? "plume" : "dec"; }
  function score() {
    const Rr = st.recs, ms = new Set(Rr.filter((r) => r[4] > 0).map(mechOf)), none = Rr.some((r) => r[4] <= 0), fs = new Set(Rr.filter((r) => r[4] > 0).map((r) => r[7]));
    const th = Rr.filter((r) => r[4] > 0).map((r) => [r[8], r[9]]).sort((a, b) => a[0] - b[0]), lo = th[0], hi = th[th.length - 1];
    const c1 = ms.size >= 2, c2 = none, c3 = fs.size >= 3, c4 = !!(lo && hi && hi[0] / lo[0] >= 5), c5 = Rr.some((r) => r[10] === 1) && Rr.some((r) => r[4] > 0 && r[10] === 0);
    const sc = (c1 ? 25 : 0) + (c2 ? 10 : 0) + (c3 ? 25 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    const rt = c4 ? ` — ${nfi(lo[0])} м: ${tFmt(lo[1])}, ${nfi(hi[0])} м: ${tFmt(hi[1])}; хугацааны харьцаа ${nf(hi[1] / lo[1], 0)} ≈ (зузааны харьцаа)² = ${nf((hi[0] / lo[0]) ** 2, 0)}` : "";
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Хайлалтыг ${ms.size} механизмаар үүсгэсэн (даралт буурах, ус, халуун цэг; ≥ 2, 25)<br>` +
      `${ok(c2)} Хайлалт үүсэхгүй нөхцөлийг бүртгэсэн (10)<br>${ok(c3)} ${fs.size} хэлбэрийн интрузи үүсгэсэн (дайк, силл, лакколит, плутон; ≥ 3, 25)<br>` +
      `${ok(c4)} Хөргөлтийн хугацааг зузааны ≥ 5 дахин ялгаатайгаар харьцуулсан (20)${rt}<br>${ok(c5)} Саармаг хөвөлтийн түвшинд зогссон ба гадаргад гарсан тохиолдлыг хоёуланг нь бүртгэсэн (20)<br>` +
      "Лавлах: Tp = 1 350 °C-т хуурай перидотит ≈ 60–80 км гүнд хайлж эхэлнэ; ус солидусыг 100–300 °C бууруулна; t ≈ b²/(4λ²κ), κ ≈ 10⁻⁶ м²/с — 2 м дайк хэдэн хоног, 5 км плутон ≈ 10⁵ жил.");
    X.step(5);
  }
  return {
    title: "Магмын процесс: хайлалт, хөвөлт, интрузи, хөргөлт",
    goal: "Мантид <b>хэсэгчилсэн хайлалт</b> үүсэх гурван механизмыг (даралт буурах, ус нэмэгдэх, халуун цэг) адиабат ба солидусын огтлолцлоор тодорхойлж; магма <b>хөвөх хүчээр</b> дээшилж " +
      "<b>саармаг хөвөлтийн түвшинд</b> зогсох, камерын даралт хагарах босгыг давахад <b>дайк, силл, лакколит</b> үүсэх нөхцөлийг хүчдэлийн орноор шийдэх; интрузийн зузаанаас <b>хөргөлтийн хугацаа</b>, " +
        "мөхлөгийн хэмжээ, контактын хувиралыг тооцох.",
    kit: ["Литосферийн блок зүсэлт (0–120 км, тунамал → астеносфер)", "T–гүний график: адиабат, хуурай ба устай солидус, геотерм", "Механизмын урьдчилсан тохиргоо", "Камерын даралтын хэмжүүр, нягтын багана (самбар)",
      "Интрузийн загвар (дайк, силл, лакколит, плутон), контактын бүс"],
    theory: "<b>Хайлалт:</b> мантийн чулуулаг адиабатаар (≈ 0.4 °C/км) дээшлэхэд солидус хурдан буурдаг тул огтлолцлоос дээш хайлна (даралт буурах). Ус солидусыг бууруулна (субдукц): ΔT ≈ 43·(10w)<sup>0.75</sup> °C. " +
      "Халуун цэгт потенциал темп. Tp 150–250 °C илүү. Хайлалтын хэмжээ F = [(T − T<sub>s</sub>)/(T<sub>l</sub> − T<sub>s</sub>)]<sup>1.5</sup> (Катц ба бусад, 2003-ын хэлбэр).<br>" +
      "<b>Хөвөлт:</b> хөвөх хүч (ρ<sub>чул</sub> − ρ<sub>магм</sub>)·g; базальт магм ≈ 2 750, андезит ≈ 2 600, риолит ≈ 2 450 кг/м³ — нягт тэнцэх түвшинд камер үүснэ.<br>" +
      "<b>Хэлбэр:</b> хагарал хамгийн бага шахалтын хүчдэл σ₃-т перпендикуляр нээгдэнэ: сунах орчинд σ₃ хэвтээ → босоо <b>дайк</b>; шахах орчинд σ₃ босоо → хэвтээ <b>силл</b>; гүехэн, зуурамтгай магма " +
        "давхаргыг өргөж <b>лакколит</b>; хагарахгүй бол камер <b>плутон</b> болж талстжина.<br>" +
      "<b>Хөргөлт:</b> хавтгай биет b хагас зузаантай: t ≈ b²/(4λ²κ), λ ≈ 0.8, κ ≈ 10⁻⁶ м²/с (Теркотт, Шуберт). Удаан хөргөлт — том мөхлөг (гранит, габбро), хурдан — нарийн (базальт, риолит). Контактад " +
        "эвэрлэг чулуу, гантиг, кварцит үүснэ.",
    safety: "Компьютерийн загвар. Хээрт интрузийн контакт, дайкийн хананд унах чулуу, эгц хад анхаар: малгай, бээлий, линз ашиглан дээж ав; чулуу хагалахад нүдний шил заавал зүү.",
    steps: ["«Механизм»-аас даралт буурах, ус нэмэгдэх, халуун цэгийг сонгож T–гүний графикт солидус огтлолцохыг харна.", "«Магма гаргах» — магм хөвж дээшлээд аль түвшинд зогсохыг ажиглана.",
      "SiO₂-ийг (фракцлалт) өсгөж нягт, зогсох гүн өөрчлөгдөхийг шалгана.", "Хүчдэлийн орныг сунах/шахах/тайван болгож дайк, силл, лакколит үүсгэж «Бүртгэх».",
      "Эзлэхүүнийг өөрчилж хөргөлтийн хугацаа, мөхлөгийн хэмжээг харьцуулна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "mech", n: "Механизм (урьдчилсан тохиргоо)", opts: Object.keys(MECH).map((k) => [k, MECH[k][0]]), v: "dec" },
      { k: "tp", n: "Мантийн потенциал темп. Tp", u: "°C", min: 1250, max: 1600, step: 10, v: 1350 },
      { k: "w", n: "Ус (мантид)", u: "%", min: 0, max: 1, step: 0.05, v: 0.02 },
      { k: "zL", n: "Литосферийн зузаан", u: "км", min: 40, max: 115, step: 5, v: 45 },
      { k: "dif", n: "Фракцлалт ба шингээлт (SiO₂ нэмэгдэл)", u: "%", min: 0, max: 80, step: 5, v: 0 },
      { k: "gas", n: "Магмын хий", u: "%", min: 0, max: 6, step: 0.5, v: 2 },
      { k: "vol", n: "Магмын эзлэхүүн lg V (км³)", u: "", min: -3, max: 3, step: 0.5, v: 0 },
      { k: "sig", n: "Хүчдэлийн орон", opts: [["ext", "Сунах (σ₃ хэвтээ)"], ["neut", "Тайван (тэнцүү)"], ["comp", "Шахах (σ₃ босоо)"]], v: "neut" },
    ],
    actions: [{ k: "go", n: "Магма гаргах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Температур, °C", y: "Гүн, км (−)", type: "line", series: [{ n: "Мантийн адиабат", c: "#dc2626" }, { n: "Хуурай солидус", c: "#1d4ed8" }, { n: "Устай солидус", c: "#0891b2" },
      { n: "Литосферийн геотерм", c: "#a16207" }] },
    cols: ["Механизм", "Tp, °C", "Ус, %", "zL, км", "F, %", "SiO₂, %", "Зогссон гүн, км", "Хэлбэр", "Зузаан, м", "Хөргөлт", "Чулуулаг"],
    view: K.view(SM ? { w: 10.6, h: 8.4, target: [0, 2.1, 0], dir: [0.12, 0.3, 1] } : { w: 17, h: 6.8, target: [0.6, 2.0, 0.4], dir: [0.18, 0.3, 1] }),
    reset() { st.seed = seed0(); st.recs = []; st.last = null; an = -1; X.clearRows(); X.result(null); update(); },
    onParam(k) {
      if (k === "mech") { const m0 = MECH[P.mech]; X.setParam("tp", m0[1]); X.setParam("w", m0[2]); X.setParam("zL", m0[3]); X.step(0); }
      st.last = null; update(); if (k === "dif") X.step(2); if (k === "sig") X.step(3); if (k === "vol") X.step(4);
    },
    onAction(k) {
      if (k === "go") { if (!R.melt) { X.note("Хайлалт үүсээгүй — магма алга (адиабат солидусаас доогуур)", true); return; } an = 0; st.last = 1; X.step(1); }
      else if (k === "rec") { const r = R.melt ? R : null, mk = MECH[P.mech][0].split(" (")[0];
        X.row([mk, nfi(+P.tp), nf(+P.w, 2), nfi(+P.zL), nf(mlt.F * 100, 1), r ? nf(r.si, 0) : "—", r ? (r.stall ? nf(r.stall, 0) : "гадарга") : "—",
          r ? FORM[r.form].split(" (")[0] + (r.erupt ? " → дэлбэрэлт" : "") : "хайлалтгүй",
          r ? nfi(r.thick) : "—", r ? tFmt(r.tCool) : "—", r ? r.rock : "—"]);
        st.recs.push([P.mech, +P.tp, +P.w, +P.zL, +(mlt.F * 100).toFixed(2), r ? +r.si.toFixed(1) : 0, r ? r.stall : 0, r ? r.form : "pluton", r ? +r.thick.toFixed(1) : 0, r ? +r.tCool.toPrecision(4) : 0,
          r && r.erupt ? 1 : 0]);
        if (st.recs.length > 40) st.recs.shift(); X.note(r ? `Бүртгэв: ${FORM[r.form].split(" (")[0]}, хөргөлт ${tFmt(r.tCool)}` : "Бүртгэв: хайлалтгүй"); }
      else if (k === "chk") score();
    },
    tick(dt) { if (an < 0) return; an = Math.min(1, an + clamp(dt, 0, 0.05) / 7); scene(an); if (an >= 1) an = -1; },
    read: () => [["Хайлалтын хэмжээ F", nf(mlt.F * 100, 1), "%"], ["Хайлж эхлэх гүн", mlt.F > 0 ? nf(mlt.z0, 0) : "—", "км"], ["Магмын SiO₂", R.melt ? nf(R.si, 0) : "—", "%"],
      ["Магмын нягт", R.melt ? nfi(R.rm) : "—", "кг/м³"], ["Зогсох гүн", R.melt ? nf(R.stall, 0) : "—", "км"], ["Камерын ΔP", R.melt ? nf(R.dP, 1) : "—", "МПа"],
      ["Интрузи", R.melt ? FORM[R.form].split(" (")[0] : "—"], ["Хөргөлтийн хугацаа", R.melt ? tFmt(R.tCool) : "—"]],
    busy: () => an >= 0,
    snap: () => pack({ seed: st.seed, recs: st.recs, last: st.last }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed; st.last = s.last ? 1 : null;
      st.recs = arrIn(s.recs, 40).filter((r) => r.length >= 11).map((r) => [oneOf(r[0], Object.keys(MECH), "dec"), num(r[1], 1200, 1700, 1350), num(r[2], 0, 1, 0), num(r[3], 0, 200, 45), num(r[4], 0, 100, 0),
        num(r[5], 0, 80, 0), num(r[6], 0, 120, 0), oneOf(r[7], FK, "pluton"), num(r[8], 0, 1e5, 0), num(r[9], 0, 1e9, 0), r[10] ? 1 : 0]);
      update();
    },
    dispose() {},
  };
};

/* ======================= cause — газар хөдлөлтийн шалтгаан ======================= */
const FT = { normal: ["Хэвийн хагарал (сунах)", 60], reverse: ["Урвуу хагарал (шахах)", 30], strike: ["Шилжилтийн хагарал (хэвтээ гулсах)", 90] };
const FTK = Object.keys(FT), MU = 3e10;
const mwOf = (m0) => (2 / 3) * (Math.log10(Math.max(m0, 1)) - 9.1);
const eOf = (mw) => 10 ** (1.5 * mw + 4.8);
function gcat(seed) {   // нийлэг каталог (100 жил): Гутенберг–Рихтер, бүрэн бүртгэлийн хязгаар Mc-ээс доош дутуу
  const R = rng(seed), b = +(0.8 + 0.4 * R()).toFixed(2), mcT = +(3.2 + 0.5 * R()).toFixed(1), ms = [];
  for (let i = 0; i < 4000 && ms.length < 700; i++) { const m = 2.5 - Math.log10(1 - R()) / b, p = m >= mcT ? 1 : Math.max(0, 1 - (mcT - m) / 0.9) ** 2; if (R() < p) ms.push(Math.round(m * 10) / 10); }
  return { b, mcT, ms };
}
function grFit(cat, mc) {
  const mx = Math.max(...cat.ms), pts = []; for (let m = 2.5; m <= mx + 1e-9; m += 0.1) { const n = cat.ms.filter((v) => v >= m - 1e-9).length; if (n > 0) pts.push([+m.toFixed(1), +Math.log10(n).toFixed(4)]); }
  const fit = ols(pts.filter(([m]) => m >= mc - 1e-9)); return { pts, a: fit.a, b: -fit.b, r2: fit.r2 };
}
M.cause = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, BW = 8, BD = 4, AT = SM ? [0, 0.12, 0] : [-1.4, 0.12, 0], KMS = 0.14, NF = 26;
  const st = { seed: seed0(), t: 0, s: 0, sc: 0, cum: 0, last: 0, n: 0, qs: [], saw: [], cat: 0, types: [], ivl: [] };
  let blk = null, run = false, shake = 0, wave = -1, cat = null, gr = null, H = 2.8, acc = 0;
  const grp = new T.Group(); grp.position.set(...AT); K.root.add(grp);
  const post = K.inst(K.boxGeo(), NF, { parent: grp }), wire = K.trace(NF - 1, "#e2e8f0", 0.012, { parent: grp, glow: false }), trace = K.trace(1, "#111827", 0.02, { parent: grp, glow: false });
  for (let i = 0; i < NF; i++) post.color(i, "#8b5a2b");
  const hyp = new T.Mesh(K.ballGeo(), X.mat("#ef4444", { e: "#ef4444", ei: 0.8 })), epi = new T.Mesh(K.ballGeo(), X.mat("#facc15", { e: "#facc15", ei: 0.6 })); hyp.scale.setScalar(0.1); epi.scale.setScalar(0.09);
  const vline = K.trace(1, "#ef4444", 0.012, { parent: grp }), wM = K.own("#38bdf8", { op: 0.22, e: "#38bdf8", ei: 0.4 }), wv = new T.Mesh(K.ballGeo(), wM); wv.visible = false;
  const scarp = new T.Mesh(K.boxGeo(), X.mat("#a0522d")); scarp.visible = false; X.tag(scarp, "Хагарлын хана (эскарп) — өргөгдсөн жигүүр");
  grp.add(hyp, epi, wv, scarp); X.tag(hyp, "Голомт (гипоцентр) — хагарал эхэлсэн цэг"); X.tag(epi, "Эпицентр — голомтын яг дээрх гадаргын цэг");
  const lH = K.label("Голомт", hyp, { cls: "hot" }), lE = K.label("Эпицентр", epi), lS = K.label("", [0, 0, 0], { cls: "big" });
  const sArr = [G.arrow([0, 0, 0], [0, 0, 0.1], "#38bdf8", 0.05), G.arrow([0, 0, 0], [0, 0, 0.1], "#38bdf8", 0.05)]; sArr.forEach((a) => grp.add(a.g));
  const dipR = () => clamp(+P.dip, 20, 90) * D2R, sCrit = (k) => +P.str * (0.75 + 0.5 * rng(st.seed + k * 7919)()), Wkm = () => 15 / Math.sin(dipR());
  const tau = () => MU * st.s / (Wkm() * 1000) / 1e6;
  function build() {
    const th = clamp(st.cum * 0.12, 0, 0.9), fa = { x: 0, dipDeg: P.type === "strike" ? 89.5 : +P.dip, throw: th, type: P.type };
    if (!blk) { blk = G.block({ w: BW, d: BD, fault: fa, cut: false, at: [0, 0, 0] }); grp.add(blk.g); } else blk.set({ fault: fa });
    H = blk.H; X.tag(blk.g.children[blk.g.children.length - 1] || blk.g, "Геологийн блок: хагарлын хоёр жигүүр, давхаргын шилжилт");
    trace.set([[0, H + 0.012, -BD / 2], [0, H + 0.012, BD / 2]]); const hs = scarpH(); scarp.visible = hs > 0.005;
    if (scarp.visible) { scarp.scale.set(BW / 2, hs, BD); scarp.position.set(P.type === "normal" ? -BW / 4 : BW / 4, H, 0); }
    const dx = P.type === "strike" ? 0.8 : 1.6; sArr[0].set(...dirs(-1, dx)); sArr[1].set(...dirs(1, dx)); hypo(); fence(); lab();
  }
  function dirs(sgn, dx) {   // хавтангийн хөдөлгөөний сумнууд (гадаргын дээр)
    const y = H + 0.35, x = sgn * 2.6; if (P.type === "strike") return [[x, y, -sgn * 0.6], [x, y, sgn * 0.6]];
    const out = P.type === "normal" ? sgn : -sgn; return [[x - out * dx / 2, y, 0.9], [x + out * dx / 2, y, 0.9]];
  }
  function hypo() {
    const d = st.n ? st.qs[st.qs.length - 1][4] : 10, y = clamp(H - d * KMS, 0.15, H - 0.1), xp = (H - y) / Math.tan(P.type === "strike" ? 89.5 * D2R : dipR());
    hyp.position.set(xp, y, BD / 2 + 0.03); epi.position.set(0, H + 0.03, BD / 2 - 0.05); vline.set([[xp, y, BD / 2 + 0.03], [xp, H, BD / 2 + 0.03]]);
    epi.position.x = xp; const on = st.n > 0; hyp.visible = epi.visible = on; vline.mesh.visible = on; lH.show(on); lE.show(on);
  }
  const scarpH = () => (P.type === "strike" ? 0 : Math.min(0.4, st.cum * 0.05));
  function fence() {   // хашаа: уян харимхай нугаралт (томруулсан) + өмнөх шилжилтийн үлдэгдэл
    const ke = 0.12, s = st.s * ke, th = Math.min(1.2, st.cum * ke), z0 = BD / 2 - 0.6, x0 = -BW / 2 + 0.25, x1 = BW / 2 - 0.25, pts = [], ss = P.type === "strike", hs = scarpH();
    for (let i = 0; i < NF; i++) { const xa = x0 + (x1 - x0) * i / (NF - 1), el = (2 / Math.PI) * Math.atan(xa / 0.7) * s / 2; let x = xa, y = H, z = z0;
      if (ss) z += el + (xa > 0 ? th / 2 : -th / 2); else { x += el * (P.type === "normal" ? 0.6 : -0.6); if ((P.type === "normal") === (xa < 0)) y += hs; }
      post.set(i, x, y, z, 0.05, 0.32, 0.05); pts.push([x, y + 0.26, z]); }
    wire.set(pts);
  }
  function quake() {
    const D0 = st.s, L0 = +P.L, A = L0 * 1000 * Wkm() * 1000, m0 = MU * A * D0, mw = mwOf(m0), E = eOf(mw), R = rng(st.seed + st.n * 31 + 5), dep = +(4 + 11 * R()).toFixed(1);
    const ivl = st.t - st.last; if (st.n > 0) { st.ivl.push([P.type, +ivl.toFixed(1)]); if (st.ivl.length > 30) st.ivl.shift(); }
    st.cum += D0; st.last = st.t; st.s = 0; st.n++; st.qs.push([P.type, +D0.toFixed(3), +mw.toFixed(2), +st.t.toFixed(1), dep, +m0.toPrecision(4)]); if (st.qs.length > 40) st.qs.shift();
    if (!st.types.includes(P.type)) st.types.push(P.type); st.sc = sCrit(st.n); shake = 1.4; wave = 0; build();
    X.note(`Газар хөдлөлт: Mw ${nf(mw, 1)}, шилжилт ${nf(D0, 2)} м, голомтын гүн ${nf(dep, 1)} км`); X.step(1);
  }
  function lab() { lS.at([AT[0], AT[1] + H + 0.9, AT[2]]).set(`τ = ${nf(tau(), 1)} МПа · s = ${nf(st.s, 2)} м`); }
  function chart() {
    if (P.plot === "gr") { X.chartCfg({ x: "Магнитуд M", y: "lg N (≥ M)", type: "both", series: [{ n: "Каталог (100 жил)", c: "#2563eb" }, { n: "Шулуун (M ≥ Mc)", c: "#dc2626" }] });
      if (!cat) return; gr = grFit(cat, +P.mc); X.plotSet(0, gr.pts); const mx = gr.pts.length ? gr.pts[gr.pts.length - 1][0] : 6;
      if (Number.isFinite(gr.b)) X.plotSet(1, [[+P.mc, +(gr.a - gr.b * +P.mc).toFixed(3)], [mx, +(gr.a - gr.b * mx).toFixed(3)]]); }
    else { X.chartCfg({ x: "Хугацаа, жил", y: "Хүчдэл τ, МПа", type: "line", series: [{ n: "Хагарал дээрх хүчдэл", c: "#dc2626" }, { n: "Бат бэх (тасрах босго)", c: "#64748b" }] });
      X.plotSet(0, st.saw); const t1 = Math.max(st.t, 50); X.plotSet(1, [[0, MU * st.sc / (Wkm() * 1000) / 1e6], [t1, MU * st.sc / (Wkm() * 1000) / 1e6]]); }
  }
  function genCat() { st.cat = (st.seed ^ 0x2c1b) + st.n * 13 + 1; cat = gcat(st.cat); if (P.plot !== "gr") X.setParam("plot", "gr"); chart(); X.step(4); X.note(`Каталог: ${cat.ms.length} газар хөдлөлт (100 жил)`); }
  function score() {
    const Q = st.qs, ts = new Set(Q.map((q) => q[0])), mws = Q.map((q) => q[2]), dm = mws.length ? Math.max(...mws) - Math.min(...mws) : 0, be = gr && cat ? Math.abs(gr.b - cat.b) : NaN;
    const iv = st.ivl.filter((r) => r[0] === P.type).map((r) => r[1]), mi = iv.length ? iv.reduce((a, b) => a + b, 0) / iv.length : NaN, th = +P.str / (+P.v / 100);
    const c1 = ts.size >= 3, c2 = Q.length >= 3, c3 = dm >= 0.5, c4 = be <= 0.15, c5 = st.ivl.length >= 2;
    const sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 25 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} ${ts.size} төрлийн хагарал дээр газар хөдлөлт үүсгэсэн (≥ 3, 25)<br>${ok(c2)} ${Q.length} газар хөдлөлтийн Mw, энергийг тооцсон (≥ 3, 15)<br>` +
      `${ok(c3)} Магнитудын зөрүү ΔM = ${nf(dm, 2)} (≥ 0.5, 15)${c3 ? ` — энергийн харьцаа 10<sup>1.5·ΔM</sup> = ${nf(10 ** (1.5 * dm), 0)} (ΔM = 1 → 31.6 дахин)` : ""}<br>` +
      `${ok(c4)} b утгыг каталогоос тооцсон (|алдаа| ≤ 0.15, 25)${cat ? ` — таны b = ${nf(gr?.b, 2)}, жинхэнэ b = ${nf(cat.b, 2)}, бүрэн бүртгэлийн Mc ≈ ${nf(cat.mcT, 1)}` : " — каталог үүсгээгүй"}<br>` +
      `${ok(c5)} Уян харимхай буцалтын ${st.ivl.length} мөчлөгийн давтагдах хугацааг хэмжсэн (≥ 2, 20)${Number.isFinite(mi) ? ` — дундаж ${nf(mi, 0)} жил, онол s<sub>кр</sub>/v ≈ ${nf(th, 0)} жил` : ""}<br>` +
      "Лавлах: M₀ = μ·A·D (μ ≈ 3·10¹⁰ Па), Mw = ⅔(lg M₀ − 9.1), lg E = 1.5·M + 4.8 (Ж); дэлхийн b ≈ 1.0.");
    X.step(5);
  }
  return {
    title: "Газар хөдлөлтийн шалтгаан: хагарал, уян харимхай буцалт, магнитуд",
    goal: "Блок загварт <b>хэвийн, урвуу, шилжилтийн</b> хагарал дээр хавтангийн хөдөлгөөнөөр хүчдэл хуримтлагдаж, бат бэхийг давахад гэнэт гулсах <b>уян харимхай буцалт</b>-ыг хашааны нугаралтаар ажиглах; " +
      "<b>голомт ба эпицентр</b>-ийг тодорхойлж, шилжилт, хагарлын талбайгаас <b>Mw ба энерги</b>-ийг тооцох; каталогоос <b>Гутенберг–Рихтерийн b</b> утга, давтагдах хугацааг гаргах.",
    kit: ["Геологийн блок диаграмм (хагарал, давхарга)", "Хагарлыг огтолсон хашаа (деформацийн заагч)", "Голомт, эпицентр, сейсмийн долгион", "Хүчдэлийн мөчлөгийн график", "Нийлэг каталог (100 жил) ба G–R график"],
    theory: "<b>Уян харимхай буцалт</b> (Рейд, 1910): хавтан v хурдаар хөдлөхөд түгжигдсэн хагарлын орчим чулуулаг уян хэв гажиж, хүчдэл τ ≈ μ·s/W өснө; бат бэхийг давахад гулсаж, хуримтлагдсан шилжилт нэг " +
      "дор суларна.<br>" +
      "<b>Хагарлын төрөл:</b> хэвийн — сунах орчинд өлгөөтэй жигүүр доошилно; урвуу (түлхэлт) — шахах орчинд дээшилнэ; шилжилтийн — хэвтээ гулсана (Сан-Андреас, Болнай).<br>" +
      "<b>Магнитуд:</b> M₀ = μ·A·D (A = L·W), Mw = ⅔(lg M₀ − 9.1); энерги lg E = 1.5·M + 4.8 (Ж) — нэг нэгжээр 31.6 дахин, хоёроор 1 000 дахин.<br>" +
      "<b>Гутенберг–Рихтер:</b> lg N(≥ M) = a − b·M, b ≈ 1; жижиг газар хөдлөлт бүртгэлд дутуу орох тул шулууныг бүрэн бүртгэлийн хязгаар Mc-ээс дээш тааруулна. Давтагдах хугацаа T ≈ s<sub>кр</sub>/v.",
    safety: "Компьютерийн загвар. Газар хөдлөлтийн үед: «Сөхөр — Нуугд — Барь» (ширээн доор, толгойгоо хамгаалж), цонх, шилнээс зайгаа барь; доргио зогссоны дараа хийн хавхлагыг хааж, ил задгай газар гар. " +
      "Хээрт хагарлын ханан доор, хадан цохионы ойролцоо бүү зогс.",
    steps: ["Хагарлын төрлийг сонгоод «Ачаалал хуримтлуулах» — хашаа нугарч, хүчдэл өсөхийг ажиглана.", "Тасрах үед голомт, эпицентр, Mw, энергийг уншиж «Бүртгэх».",
      "Хэвийн, урвуу, шилжилтийн гурван хагарлыг харьцуулна; хагарлын урт ба бат бэхийг өөрчилж Mw-ийн өөрчлөлтийг тооцно.", "Хоёр ба түүнээс олон мөчлөгийн давтагдах хугацааг s<sub>кр</sub>/v-тэй харьцуулна.",
      "«Каталог үүсгэх» — Mc-ийг тааруулж b утгыг тооцно.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "type", n: "Хагарлын төрөл", opts: FTK.map((k) => [k, FT[k][0]]), v: "normal" },
      { k: "dip", n: "Хагарлын налуу", u: "°", min: 20, max: 90, step: 5, v: 60 },
      { k: "v", n: "Хавтангийн хурд", u: "см/жил", min: 0.5, max: 5, step: 0.5, v: 3 },
      { k: "str", n: "Бат бэх (тасрах шилжилт)", u: "м", min: 1, max: 8, step: 0.5, v: 3 },
      { k: "L", n: "Тасрах хагарлын урт", u: "км", min: 10, max: 400, step: 10, v: 60 },
      { k: "spd", n: "Хугацааны хурд", u: "жил/с", min: 10, max: 200, step: 10, v: 60 },
      { k: "plot", n: "График", opts: [["saw", "Хүчдэлийн мөчлөг"], ["gr", "Гутенберг–Рихтер"]], v: "saw" },
      { k: "mc", n: "Бүрэн бүртгэлийн хязгаар Mc", u: "", min: 2.5, max: 5, step: 0.1, v: 2.5 },
    ],
    actions: [{ k: "run", n: "Ачаалал хуримтлуулах", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "cat", n: "Каталог үүсгэх", icon: "chart" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, жил", y: "Хүчдэл τ, МПа", type: "line", series: [{ n: "Хагарал дээрх хүчдэл", c: "#dc2626" }, { n: "Бат бэх (тасрах босго)", c: "#64748b" }] },
    cols: ["Хагарал", "Налуу, °", "Шилжилт D, м", "L × W, км", "M₀, Н·м", "Mw", "Энерги, Ж", "Голомтын гүн, км", "Мөчлөг, жил"],
    view: K.view(SM ? { w: 9, h: 8.2, target: [0, 1.7, 0.4], dir: [0.45, 0.7, 1] } : { w: 12.6, h: 6.8, target: [-0.6, 1.6, 0.3], dir: [0.4, 0.62, 1] }),
    reset() { Object.assign(st, { seed: seed0(), t: 0, s: 0, cum: 0, last: 0, n: 0, qs: [], saw: [], cat: 0, types: [], ivl: [] }); st.sc = sCrit(0); run = false; cat = null; gr = null; shake = 0; wave = -1;
      X.act("run", { n: "Ачаалал хуримтлуулах", icon: "play" }); X.clearRows(); X.result(null); build(); chart(); },
    onParam(k) {
      if (k === "type") { X.setParam("dip", FT[P.type][1]); st.cum = 0; st.s = 0; st.saw = []; st.t = 0; st.last = 0; st.n = 0; build(); chart(); X.step(2); return; }
      if (k === "dip") { if (P.type === "strike" && +P.dip !== 90) X.setParam("dip", 90); build(); chart(); return; }
      if (k === "str") { st.sc = sCrit(st.n); chart(); } if (k === "plot" || k === "mc") chart(); if (k === "L") X.step(2);
    },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Зогсоох" : "Ачаалал хуримтлуулах", icon: run ? "pause" : "play" }); if (run) X.step(0); }
      else if (k === "rec") { const q = st.qs[st.qs.length - 1]; if (!q) { X.note("Эхлээд газар хөдлөлт үүсэх хүртэл ачаалал хуримтлуулна уу", true); return; }
        const iv = st.ivl.length ? st.ivl[st.ivl.length - 1][1] : NaN;
        X.row([FT[q[0]][0].split(" (")[0], nf(+P.dip, 0), nf(q[1], 2), `${nfi(+P.L)} × ${nf(Wkm(), 0)}`, q[5].toExponential(2), nf(q[2], 2), eOf(q[2]).toExponential(2), nf(q[4], 1), nf(iv, 0)]); X.step(1); }
      else if (k === "cat") genCat();
      else if (k === "chk") score();
    },
    tick(dt) {
      dt = clamp(dt, 0, 0.05);
      if (run) { st.t += dt * +P.spd; st.s += dt * +P.spd * +P.v / 100; acc += dt; if (st.s >= st.sc) quake();
        if (acc > 0.1) { acc = 0; const p = [+st.t.toFixed(1), +tau().toFixed(3)]; st.saw.push(p); if (st.saw.length > 300) st.saw.shift(); if (P.plot === "saw") X.plot(0, p[0], p[1]); fence(); lab(); } }
      if (shake > 0) { shake = Math.max(0, shake - dt); const a = 0.04 * shake;
        grp.position.set(AT[0] + a * Math.sin(st.t * 97 + shake * 90), AT[1] + a * 0.4 * Math.sin(shake * 130), AT[2] + a * Math.cos(shake * 110)); }
      else grp.position.set(...AT);
      if (wave >= 0) { wave += dt; const r = wave * 2.4; wv.visible = wave < 2; wv.position.copy(hyp.position); wv.scale.setScalar(Math.max(0.01, r)); wM.opacity = 0.3 * (1 - wave / 2);
        if (wave >= 2) { wave = -1; wv.visible = false; } }
    },
    read: () => { const q = st.qs[st.qs.length - 1]; return [["Хуримтлагдсан шилжилт s", nf(st.s, 2), "м"], ["Хүчдэл τ", nf(tau(), 1), "МПа"], ["Тасрах босго", nf(st.sc, 2), "м"],
      ["Сүүлийн Mw", q ? nf(q[2], 2) : "—"], ["Энерги", q ? eOf(q[2]).toExponential(2) : "—", "Ж"], ["Голомтын гүн", q ? nf(q[4], 1) : "—", "км"], ["Хугацаа", nf(st.t, 0), "жил"],
      ["b (каталог)", gr ? nf(gr.b, 2) : "—"]]; },
    busy: () => run || shake > 0,
    snap: () => pack({ seed: st.seed, t: st.t, s: st.s, sc: st.sc, cum: st.cum, last: st.last, n: st.n, qs: st.qs, saw: st.saw.slice(-200), cat: st.cat, types: st.types, ivl: st.ivl }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) st.seed = s.seed;
      st.t = num(s.t, 0, 1e9, 0); st.s = num(s.s, 0, 100, 0); st.sc = num(s.sc, 0.1, 100, 3); st.cum = num(s.cum, 0, 1e4, 0); st.last = num(s.last, 0, 1e9, 0); st.n = Math.round(num(s.n, 0, 1e6, 0));
      st.qs = arrIn(s.qs, 40).filter((q) => q.length >= 6).map((q) => [oneOf(q[0], FTK, "normal"), num(q[1], 0, 100, 0), num(q[2], 0, 10, 0), num(q[3], 0, 1e9, 0), num(q[4], 0, 30, 10), num(q[5], 0, 1e25, 0)]);
      st.saw = arrIn(s.saw, 300).filter((p) => p.length >= 2).map((p) => [num(p[0], 0, 1e9, 0), num(p[1], 0, 1e4, 0)]); st.cat = Math.round(num(s.cat, 0, 2147483647, 0));
      st.types = (Array.isArray(s.types) ? s.types : []).filter((k) => FTK.includes(k)).slice(0, 3); st.ivl = arrIn(s.ivl, 30).map((r) => [oneOf(r[0], FTK, "normal"), num(r[1], 0, 1e9, 0)]);
      if (st.n > 0 && !st.qs.length) st.n = 0; run = false; X.act("run", { n: "Ачаалал хуримтлуулах", icon: "play" }); cat = st.cat ? gcat(st.cat) : null; gr = null; build(); chart();
    },
    dispose() {},
  };
};

/* ======================= qgeo — газар хөдлөлтийн газарзүй ======================= */
// субдукцийн бүс: нэрийн эхлэл → [дээрх хавтангийн чиглэл (азимут°), налуу°, хамгийн их гүн км] — бүдүүвч, сургалтын утга
const SUBD = [["Алеут", 350, 45, 250], ["Камчатка", 300, 50, 600], ["Японы", 280, 30, 600], ["Изу", 270, 65, 600], ["Рюкю", 320, 45, 300], ["Филиппин", 255, 45, 200],
  ["Зонд", 25, 45, 600], ["Тонга", 280, 55, 670], ["Хикуранги", 290, 30, 250], ["Перу", 75, 25, 300], ["Төв Америк", 35, 40, 250], ["Каскад", 80, 20, 100],
  ["Бага Антил", 260, 50, 200], ["Пуэрто", 190, 35, 150], ["Өмнөд Сандвич", 270, 60, 300]];
const subOf = (b) => SUBD.find((q) => b.name.startsWith(q[0])) || null;
const ROM = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
const mmi = (M, dk, h = 15) => clamp(1.5 * M - 3.5 * Math.log10(Math.sqrt(dk * dk + h * h)) + 3.0, 1, 12);
const romOf = (I) => ROM[clamp(Math.round(I), 1, 12) - 1];
let QCAT = null, HZ = null;
function polyLen(line) { let s = 0; for (let k = 1; k < line.length; k++) s += hav(line[k - 1], line[k]); return s; }
function alongPt(line, f) { const L0 = polyLen(line) * f; let s = 0; for (let k = 1; k < line.length; k++) { const d = hav(line[k - 1], line[k]); if (s + d >= L0) { const t = d ? (L0 - s) / d : 0;
  return [line[k - 1][0] + (line[k][0] - line[k - 1][0]) * t, line[k - 1][1] + (line[k][1] - line[k - 1][1]) * t]; } s += d; } return line[line.length - 1]; }
function qcat(D) {   // нийлэг (сургалтын) сейсмик идэвх: хил дагуу, субдукцид гүн ихсэнэ
  if (QCAT) return QCAT; const R = rng(20261224), ev = [], prof = {};
  D.W.bounds.forEach((b, bi) => {
    const L0 = polyLen(b.line), sub = b.type === "conv" && b.trench > 0 ? subOf(b) : null, n = Math.round(clamp(L0 / (sub ? 120 : 260), 4, 70));
    if (sub) prof[bi] = [];
    for (let q = 0; q < n; q++) {
      const p = alongPt(b.line, R()), M = Math.min(9, 5 - Math.log10(1 - R() * 0.999) / 1.0);
      if (sub) { const xm = sub[3] / Math.tan(sub[2] * D2R), x = Math.pow(R(), 0.85) * xm * 1.02, z = clamp(x * Math.tan(sub[2] * D2R) + (R() - 0.5) * 24, 4, 700), at = dest(p, sub[1], x);
        ev.push([at[0], at[1], z, M, bi]); prof[bi].push([+x.toFixed(1), +z.toFixed(1)]); }
      else { const off = (R() - 0.5) * (b.type === "conv" ? 300 : 60), at = dest(p, R() * 360, Math.abs(off)), z = b.type === "conv" ? 5 + 60 * R() * R() : 2 + 16 * R(); ev.push([at[0], at[1], z, M, bi]); }
    }
  });
  for (let q = 0; q < 26; q++) { const c = D.W.cont[q % 6], p = c.poly[Math.floor(R() * c.poly.length)], at = dest(p, R() * 360, 200 + 600 * R());
    if (D.W.isLand(at[0], at[1])) ev.push([at[0], at[1], 5 + 20 * R(), 4.6 + R(), -1]); }
  return (QCAT = { ev, prof });
}
function hazard(D) {   // 2° тор: хилийн төрлөөр жинлэсэн зай — I (маш өндөр) … IV (бага)
  if (HZ) return HZ; const W = 180, H = 90, a = new Float32Array(W * H), pts = [];
  for (const b of D.W.bounds) { const w = b.type === "conv" ? 1 : b.type === "trans" ? 0.8 : 0.45, lam = b.type === "conv" ? 420 : b.type === "trans" ? 260 : 160;
    for (let k = 1; k < b.line.length; k++) { const A = b.line[k - 1], Bq = b.line[k], n = Math.max(1, Math.ceil(hav(A, Bq) / 80)); for (let s = 0; s < n;
      s++) pts.push([A[0] + (Bq[0] - A[0]) * s / n, A[1] + (Bq[1] - A[1]) * s / n, w, lam]); } }
  for (let j = 0; j < H; j++) { const la = 89 - j * 2, cl = Math.cos(la * D2R); for (let i = 0; i < W; i++) { const lo = -179 + i * 2; let v = 0;
    for (const [px, py, w, lam] of pts) { const dy = (py - la) * 111.2; if (Math.abs(dy) > 1600) continue; let dl = Math.abs(px - lo); if (dl > 180) dl = 360 - dl; const dx = dl * 111.2 * cl;
      if (Math.abs(dx) > 1600) continue;
      const h = w * Math.exp(-Math.hypot(dx, dy) / lam); if (h > v) v = h; }
    a[j * W + i] = v; } }
  return (HZ = { W, H, a });
}
const hzAt = (hz, lon, lat) => hz.a[clamp(Math.floor((89 - lat + 1) / 2), 0, hz.H - 1) * hz.W + clamp(Math.floor((lon + 180) / 2), 0, hz.W - 1)];
const hzCls = (v) => (v > 0.6 ? 0 : v > 0.35 ? 1 : v > 0.15 ? 2 : 3);
const HZC = ["#b91c1c", "#f97316", "#facc15", "#86efac"], HZN = ["I — маш өндөр", "II — өндөр", "III — дунд", "IV — бага"];
const VPN = 8.0, VSN = 4.5, SPK = 1 / (1 / VSN - 1 / VPN);   // Pn, Sn (км/с) — бүс нутгийн зай ≤ 2 000 км
M.qgeo = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, R0 = 2.3, AT = SM ? [-1.2, 3.1, -0.6] : [-3.4, 3.0, -0.6], PB = SM ? [3.2, 0.12, -0.6] : [3.5, 0.12, -0.6], QC = qcat(D);
  const SUBI = D.W.bounds.map((b, i) => [i, b]).filter(([i]) => QC.prof[i]).map(([i]) => i), QS = D.W.quakes;
  const st = { seed: seed0(), guess: null, found: 0, err: NaN, dips: [], iso: [], hz: 0, rr: 0 };
  let tgt = null, stn = [], spin = 0, bDirty = true, bAc = 1, pfit = null;
  const LANDP = D.W.cont.flatMap((c) => c.polys).concat(D.W.isl.map((i) => i.poly));
  const ring = (c, poly, W, H) => { poly.forEach(([lo, la], i) => { const x = (lo + 180) / 360 * W, y = (90 - la) / 180 * H; if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.closePath(); };
  const path = (c, pts, W, H) => { let px = null; for (const [lo, la] of pts) { const x = (lo + 180) / 360 * W, y = (90 - la) / 180 * H; if (px !== null && Math.abs(x - px) < W / 2) c.lineTo(x, y);
    else c.moveTo(x, y); px = x; } };
  const BC = { div: "#f43f5e", conv: "#fde047", trans: "#4ade80" };
  function paint(c, W, H) {
    const s = W / 2048; c.fillStyle = "#1e4f86"; c.fillRect(0, 0, W, H); c.fillStyle = "#7f9363"; c.beginPath(); for (const p of LANDP) ring(c, p, W, H); c.fill("evenodd");
    c.strokeStyle = "rgba(20,40,25,.6)"; c.lineWidth = 1.2 * s; c.stroke();
    if (P.lay === "haz") { const hz = hazard(D), cw = W / hz.W, ch = H / hz.H; c.globalAlpha = 0.55; for (let j = 0; j < hz.H; j++) for (let i = 0; i < hz.W; i++) { c.fillStyle = HZC[hzCls(hz.a[j * hz.W + i])];
      c.fillRect(i * cw, j * ch, cw + 0.5, ch + 0.5); } c.globalAlpha = 1; }
    for (const b of D.W.bounds) { c.strokeStyle = BC[b.type]; c.lineWidth = (b.type === "conv" ? 4.5 : 3.2) * s; c.beginPath(); path(c, b.line, W, H); c.stroke(); }
    if (P.lay === "seis") for (const [lo, la, z, M] of QC.ev) { c.fillStyle = z < 70 ? "#ef4444" : z < 300 ? "#f59e0b" : "#3b82f6"; c.beginPath();
      c.arc((lo + 180) / 360 * W, (90 - la) / 180 * H, (2 + 1.6 * (M - 4.5)) * s * 1.4, 0, TAU); c.fill(); }
    if (P.lay === "plates") { c.font = FNT(Math.round(24 * s), 800); c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 4 * s; c.strokeStyle = "rgba(15,23,42,.85)"; c.fillStyle = "#fff";
      for (const p of D.W.plates) { const x = (p.at[0] + 180) / 360 * W, y = (90 - p.at[1]) / 180 * H; c.strokeText(p.name, x, y); c.fillText(p.name, x, y); } }
    c.strokeStyle = "#fff"; c.lineWidth = 2.5 * s; for (const q of QS) { const x = (q.at[0] + 180) / 360 * W, y = (90 - q.at[1]) / 180 * H; c.beginPath(); c.arc(x, y, (4 + 3 * (q.M - 7)) * s * 1.6, 0, TAU); c.stroke(); }
  }
  const gb = G.globe({ r: R0, at: AT, tilt: 0, grid: true, paint, tag: "Дэлхий: хавтангийн хил, газар хөдлөлт — дарж эпицентрийн таамгаа тэмдэглэнэ" });
  const stand = K.sculpt(`gv-std|${AT[1]}`, (s) => s.cyl(R0 * 0.45, R0 * 0.52, 0.14, 0, 0, 0, "#3b3530").cyl(0.06, 0.08, AT[1] - R0 - 0.1, 0, 0.14, 0, "#b08d57", { m: 1 })); stand.position.set(AT[0], 0, AT[2]);
    K.root.add(stand);
  const _c = new T.Vector3(), _w = new T.Vector3();
  X.tag(gb.mesh, "Дэлхий: хавтангийн хил, газар хөдлөлт — дарж эпицентрийн таамгаа тэмдэглэнэ", () => {
    const ray = G.ray(); if (!ray) return; gb.g.updateWorldMatrix(true, true); gb.g.getWorldPosition(_c); const p = ray.intersectSphere(new T.Sphere(_c, gb.r), _w); if (!p) return;
    const q = gb.spin.worldToLocal(p.clone()).normalize(); st.guess = [+(Math.atan2(-q.z, q.x) * R2D).toFixed(2), +(Math.asin(clamp(q.y, -1, 1)) * R2D).toFixed(2)]; marks(); X.step(0);
    X.note(`Таамаг: ${latS(st.guess[1])}, ${lonS(st.guess[0])}`); });
  const SC3 = ["#22d3ee", "#e879f9", "#a3e635"], mS = SC3.map((c) => gb.marker(0, 0, c, R0 * 0.035)), cir = SC3.map((c) => K.trace(72, c, R0 * 0.006, { parent: gb.spin }));
  const mG = gb.marker(0, 0, "#ffffff", R0 * 0.04), mT = gb.marker(0, 0, "#ef4444", R0 * 0.05), mQ = gb.marker(0, 0, "#f97316", R0 * 0.045), pArc = gb.arc([0, 0], [1, 1], "#fb7185", 0.02);
  X.tag(mG, "Таны эпицентрийн таамаг"); X.tag(mT, "Жинхэнэ эпицентр"); X.tag(mQ, "Сонгосон түүхэн газар хөдлөлт");
  const lG = K.label("Таамаг", mG), lQ = K.label("", mQ, { cls: "hot" });
  // Вадати–Бениоффын 3D профиль
  const pg = new T.Group(); pg.position.set(...PB); K.root.add(pg); const PW = 4.2, PH = 2.7, NPP = 120;
  const pcv = cnv(512, 330), ptex = ctexOf(pcv), pmat = K.own("#ffffff", { r: 0.9 }); pmat.map = ptex; const pan = new T.Mesh(new T.PlaneGeometry(PW, PH), pmat); pan.position.set(0, PH / 2 + 0.1, -0.02); pg.add(pan);
  pg.add(K.sculpt("gv-pbase", (s) => s.rbox(PW + 0.3, 0.1, 1.2, 0.04, 0, 0, 0.3, "#334155")));
  const ppts = G.parts(NPP, { size: 0.11, parent: pg }), slab = new T.Mesh(K.boxGeo(), K.own("#60a5fa", { op: 0.35 })); pg.add(slab); X.tag(pan, "Вадати–Бениоффын бүс: голомтын гүн ба суваг хүртэлх зай");
    X.tag(slab, "Шургаж буй хавтан (субдукц)");
  const lP = K.label("", [PB[0], PB[1] + PH + 0.45, PB[2]], { cls: "hot" });
  const bd = G.board(1024, 640, { w: SM ? 6.4 : 7.2, at: SM ? [0.8, 0, 2.6] : [0, 0, 2.7], tilt: -1.1, title: "Сейсмограмм ба изосейстийн зураг" });
  function newTarget() {
    const R = rng(st.seed ^ 0x9e37), cand = QC.ev.filter((e) => e[2] < 70 && e[3] >= 5.6 && Math.abs(e[1]) < 60); const e = cand[Math.floor(R() * cand.length)] || QC.ev[0];
    tgt = { at: [e[0], e[1]], z: e[2], M: +(Math.max(6, e[3])).toFixed(1) }; const b0 = R() * 360; stn = [0, 1, 2].map((k) => { const brg = b0 + k * 120 + (R() - 0.5) * 50, d = 300 + 900 * R();
      const at = dest(tgt.at, brg, d), dd = hav(tgt.at, at); return { at, d: dd, dt: dd / SPK }; });
    st.guess = null; st.found = 0; st.err = NaN; X.setParam("lon0", Math.round(tgt.at[0] / 5) * 5); spinTo();
  }
  function spinTo() { spin = -(+P.lon0) * D2R - Math.PI / 2; gb.spin.rotation.y = spin; }
  function circle(i) { const s = stn[i], r = +P["r" + (i + 1)], pts = []; for (let k = 0; k <= 72; k++) { const p = dest(s.at, k * 5, r); pts.push(gb.ll(p[1], p[0], 1.006)); } cir[i].set(pts); }
  function marks() {
    stn.forEach((s, i) => { mS[i].position.copy(gb.ll(s.at[1], s.at[0], 1.016)); circle(i); });
    mG.visible = !!st.guess; lG.show(!!st.guess); if (st.guess) mG.position.copy(gb.ll(st.guess[1], st.guess[0], 1.018));
    mT.visible = !!st.found; if (tgt) mT.position.copy(gb.ll(tgt.at[1], tgt.at[0], 1.02));
    const q = QS[+P.q] || QS[0]; mQ.position.copy(gb.ll(q.at[1], q.at[0], 1.02)); lQ.set(`${q.name} ${q.year}, M ${nf(q.M, 1)}`);
  }
  function profile() {
    const bi = SUBI[+P.prof] ?? SUBI[0], b = D.W.bounds[bi], pr = QC.prof[bi] || [], sub = subOf(b), xm = Math.max(200, ...pr.map((p) => p[0])) * 1.05;
    const fit = ols(pr.filter((p) => p[1] > 40)), dip = Math.atan(fit.b) * R2D; pfit = { bi, dip, n: pr.length, xm, tru: sub ? sub[2] : NaN, name: b.name };
    X.plotSet(0, pr.map(([x, z]) => [x, -z])); const ln = []; for (let k = 0; k <= 30; k++) { const x = xm * k / 30, z = fit.a + fit.b * x; if (z >= 0 && z <= 720) ln.push([+x.toFixed(1), +(-z).toFixed(1)]);
      } X.plotSet(1, ln);
    const xs = (x) => -PW / 2 + 0.15 + (x / xm) * (PW - 0.3), ys = (z) => 0.1 + PH - 0.2 - (z / 700) * (PH - 0.35);
    for (let i = 0; i < NPP; i++) { const p = pr[i]; if (!p) { ppts.hide(i); continue; } ppts.set(i, xs(p[0]), ys(p[1]), 0.03); ppts.col(i, p[1] < 70 ? "#ef4444" : p[1] < 300 ? "#f59e0b" : "#3b82f6"); } ppts.flush();
    const x1 = xm * 0.98, z1 = fit.a + fit.b * x1, a0 = [xs(0), ys(Math.max(0, fit.a))], a1 = [xs(x1), ys(clamp(z1, 0, 700))], L1 = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]);
    slab.scale.set(0.09, L1, 0.5); slab.position.set(a0[0], a0[1], 0.05); slab.rotation.set(0, 0, Math.atan2(-(a1[0] - a0[0]), a1[1] - a0[1])); slab.visible = Number.isFinite(L1);
    const c = pcv.getContext("2d"); c.fillStyle = "#0b1220"; c.fillRect(0, 0, 512, 330); c.strokeStyle = "rgba(148,163,184,.35)"; c.lineWidth = 1; c.font = FNT(13, 600); c.fillStyle = "#94a3b8";
    for (let z = 0; z <= 700; z += 100) { const y = 330 - ((ys(z) - 0.1) / PH) * 330; c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke(); c.fillText(`${z} км`, 4, y - 3); }
    c.fillStyle = "#38bdf8"; c.fillRect(0, 0, 512, 6); txt(c, `${b.name}`, 256, 22, { s: 16, a: "center", max: 500 }); ptex.needsUpdate = true;
    lP.set(`Налуу ≈ ${nf(dip, 0)}° (${pr.length} голомт)`); const p1 = dest(alongPt(b.line, 0.5), sub ? sub[1] : 0, xm); pArc.set(alongPt(b.line, 0.5), p1, 0.02);
  }
  function seisBoard() {
    const c = bd.ctx, W = bd.cw, H = bd.ch, w2 = W * 0.5; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    txt(c, "Гурван станцын сейсмограмм (S − P)", 16, 26, { s: 24, w: 800, max: w2 - 30 });
    stn.forEach((s, i) => { const y0 = 96 + i * 150, tP = s.d / VPN, tS = s.d / VSN, R = rng(st.seed + i * 97), xt = (t) => 20 + t / 320 * (w2 - 40);
      c.strokeStyle = "rgba(148,163,184,.3)"; c.lineWidth = 1; for (let t = 0; t <= 320; t += 20) { c.beginPath(); c.moveTo(xt(t), y0 - 50); c.lineTo(xt(t), y0 + 50); c.stroke(); }
      c.strokeStyle = SC3[i]; c.lineWidth = 2; c.beginPath(); for (let px = 0; px <= w2 - 40;
        px += 2) { const t = px / (w2 - 40) * 320, aP = t > tP ? 0.35 * Math.exp(-(t - tP) / 25) : 0, aS = t > tS ? Math.exp(-(t - tS) / 40) : 0;
        const y = y0 + (R() - 0.5) * 6 + 46 * (aP * Math.sin(t * 2.1) + aS * Math.sin(t * 1.3)); px ? c.lineTo(20 + px, y) : c.moveTo(20 + px, y); } c.stroke();
      c.fillStyle = "#fde047"; c.fillRect(xt(tP) - 1, y0 - 54, 3, 14); c.fillStyle = "#f87171"; c.fillRect(xt(tS) - 1, y0 - 54, 3, 14);
      txt(c, `Станц ${i + 1}: S − P = ${nf(s.dt, 1)} с`, 20, y0 - 62, { s: 19, c: SC3[i], max: w2 - 40 }); });
    txt(c, `d = (S − P)·${nf(SPK, 2)} км/с (Pn ${VPN}, Sn ${VSN} км/с)`, 16, H - 22, { s: 18, c: "#94a3b8", max: w2 - 24 });
    const q = QS[+P.q] || QS[0], bb = [q.at[0] - 12, q.at[1] - 8, q.at[0] + 12, q.at[1] + 8], gx = w2 + 10, gw = W - gx - 14, gh = H - 110;
    const g = grid(72, 48, 0, 1); g.bbox = bb; for (let j = 0; j < 48; j++) for (let i = 0; i < 72; i++) { const lo = bb[0] + (i + 0.5) / 72 * 24, la = bb[3] - (j + 0.5) / 48 * 16;
      g.a[j * 72 + i] = mmi(q.M, hav(q.at, [lo, la])); }
    const Mp = map2d(c, { x: gx, y: 60, w: gw, h: gh, bbox: bb, pad: 0 }); Mp.bg("#1e3a5f"); for (const p of LANDP) Mp.poly(p, "#64748b", "rgba(15,23,42,.7)", 1);
    Mp.raster(g, "heat", 0.62, { min: 4, max: 11, classes: [4, 5, 6, 7, 8, 9, 10, 11] });
    let best = null; for (const ct of D.W.cities.concat(D.MN.cities || [])) { if (ct.at[0] < bb[0] || ct.at[0] > bb[2] || ct.at[1] < bb[1] || ct.at[1] > bb[3]) continue; const I = mmi(q.M, hav(q.at, ct.at));
      Mp.pt(ct.at, 5, "#fff", "#0f172a").text(ct.at, `${ct.name} ${romOf(I)}`, { size: 15, dy: -12, color: "#fff", halo: "rgba(15,23,42,.85)" }); if (!best || I > best.I) best = { n: ct.name, I, d: hav(q.at, ct.at) }; }
    Mp.pt(q.at, 9, "#ef4444", "#fff"); Mp.frame("#94a3b8", 1);
    txt(c, `Изосейст: ${q.name} ${q.year}, M ${nf(q.M, 1)}`, gx, 28, { s: 21, w: 800, max: gw });
      txt(c, best ? `Хамгийн их: ${best.n} — ${romOf(best.I)} (${nfi(best.d)} км)` : "Хүрээнд хот алга", gx, H - 34, { s: 18, c: "#fde68a", max: gw });
    bd.dirty(); return best;
  }
  function score() {
    const ds = st.dips.filter((r) => Math.abs(r[1] - r[2]) <= 8), uz = new Set(ds.map((r) => r[0])), rr = stn.every((s, i) => Math.abs(+P["r" + (i + 1)] / s.d - 1) <= 0.05);
    const inHz = QS.filter((q) => hzCls(hzAt(hazard(D), q.at[0], q.at[1])) <= 1).length;
    const c1 = st.found > 0, c2 = uz.size >= 2, c3 = st.hz > 0, c4 = new Set(st.iso.map((r) => r[0])).size >= 2, c5 = rr || st.rr > 0;
    const sc = (c1 ? 25 : 0) + (c2 ? 25 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Эпицентрийг гурван станцаар ≤ 100 км алдаатай тогтоосон (25)${Number.isFinite(st.err) ? ` — алдаа ${nfi(st.err)} км` : ""}<br>` +
      `${ok(c2)} ${uz.size} субдукцийн бүсийн налууг ±8° нарийвчлалтай хэмжсэн (≥ 2, ` +
        `25)${st.dips.length ? " — " + st.dips.slice(-3).map((r) => `${D.W.bounds[r[0]]?.name ?? "—"}: ${nf(r[1], 0)}° (бүдүүвчийн ${nf(r[2], 0)}°)`).join("; ") : ""}<br>` +
      `${ok(c3)} Аюулын бүсчлэлийг харсан: түүхэн ${QS.length} том газар хөдлөлтийн ${inHz} нь (${nf(inHz / QS.length * 100, 0)} %) I–II бүсэд (15)<br>` +
      `${ok(c4)} ${new Set(st.iso.map((r) => r[0])).size} газар хөдлөлтийн изосейст эрчмийг бүртгэсэн (≥ 2, 15)<br>${ok(c5)} Станц бүрийн зайг (S − P)-ээс ±5 % нарийвчлалтай тооцсон (20)<br>` +
      "Лавлах: дэлхийн газар хөдлөлтийн ≈ 80 % Номхон далайн «галт цагираг»-т; гүн голомт (300–700 км) зөвхөн субдукцид; S − P (с) × ≈ 8–10 = зай (км).");
    X.step(5);
  }
  return {
    title: "Газар хөдлөлтийн газарзүй: тархалт, гүн, эпицентр, аюулын бүс",
    goal: "Дэлхийн газар хөдлөлтийн <b>тархалт</b>-ыг хавтангийн хилтэй харьцуулж, голомтын <b>гүн</b>-ээр субдукцийн <b>Вадати–Бениоффын бүс</b>-ийн налууг хэмжих; <b>гурван станцын</b> S − P хугацаанаас зайг тооцож " +
      "бөмбөрцөг дээр эпицентрийг тогтоох; <b>изосейст</b> (эрчмийн муж)-ийн зургаас хотуудын эрчмийг уншиж, <b>сейсмийн аюулын бүсчлэл</b>-ийг газар хөдлөлтийн байршилтай тулгах.",
    kit: ["Дэлхийн бөмбөрцөг: хавтангийн хил (D.W.bounds), түүхэн 20 газар хөдлөлт (D.W.quakes)", "Гүнээр өнгөлсөн сейсмик идэвх (сургалтын нийлэг каталог)", "Вадати–Бениоффын 3D профиль",
      "Гурван станцын сейсмограмм, зайн тойрог", "Изосейстийн зураг (эрчмийн муж)", "Аюулын бүсчлэлийн давхарга (I–IV)"],
    theory: "<b>Тархалт:</b> газар хөдлөлт хавтангийн хилд төвлөрнө — тэлэх хил (гүехэн, сул), шилжих хил (гүехэн, хүчтэй), нийлэх хил (хамгийн хүчтэй, гүн). Номхон далайн «галт цагираг» ≈ 80 %.<br>" +
      "<b>Вадати–Бениоффын бүс:</b> шургаж буй хавтан дагуу голомт сувгаас холдох тусам гүнзгийрнэ (700 км хүртэл); налуу tan δ = Δгүн/Δзай.<br>" +
      "<b>Эпицентр:</b> P долгион S-ээс түрүүлж ирнэ: d = Δt / (1/v<sub>S</sub> − 1/v<sub>P</sub>) ≈ 10.3·Δt км (Pn 8.0, Sn 4.5 км/с). Гурван станцын зайн тойргийн огтлолцол = эпицентр (бөмбөрцөг дээр " +
        "жижиг тойрог).<br>" +
      "<b>Эрчим</b> (MMI, I–XII) зайгаар буурна: I ≈ 1.5·M − 3.5·lg√(d² + h²) + 3 (сургалтын хялбаршуулсан хамаарал); ижил эрчмийн шугам — изосейст. <b>Аюулын бүсчлэл</b> хилийн төрөл ба зайгаар.",
    safety: "Компьютерийн загвар; өгөгдөл ойролцоо (D.NOTE). Сейсмийн бүсэд барилгыг бүсчлэлийн зэрэглэлээр (Монголд 7–9 балл) тооцож барина; газар хөдлөлтийн үед «Сөхөр — Нуугд — Барь».",
    steps: ["«Сейсмик идэвх» давхаргаар газар хөдлөлт ба хилийг харьцуулна (өнгө = гүн).", "Субдукцийн бүсийг сонгож профилийн налууг уншин «Профиль бүртгэх» (≥ 2 бүс).",
      "Сейсмограммаас S − P-г уншиж зайг тооцоод тойргийн радиусуудыг тохируулна.", "Тойргууд огтлолцох цэг дээр бөмбөрцгийг дарж «Эпицентр шалгах».",
      "Түүхэн газар хөдлөлтийн изосейстээс эрчмийг бүртгэж, «Аюулын бүсчлэл» давхаргыг харна.", "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "lay", n: "Давхарга", opts: [["seis", "Сейсмик идэвх (гүнээр)"], ["haz", "Аюулын бүсчлэл (I–IV)"], ["plates", "Хавтангийн нэр"]], v: "seis" },
      { k: "lon0", n: "Бөмбөрцгийг эргүүлэх (төв уртраг)", u: "°", min: -180, max: 180, step: 5, v: 140 },
      { k: "prof", n: "Субдукцийн бүс (профиль)", opts: SUBI.map((i, q) => [q, D.W.bounds[i].name]), v: 0 },
      { k: "r1", n: "Станц 1-ийн зай", u: "км", min: 100, max: 2000, step: 10, v: 600 },
      { k: "r2", n: "Станц 2-ын зай", u: "км", min: 100, max: 2000, step: 10, v: 600 },
      { k: "r3", n: "Станц 3-ын зай", u: "км", min: 100, max: 2000, step: 10, v: 600 },
      { k: "q", n: "Түүхэн газар хөдлөлт (изосейст)", opts: QS.map((q, i) => [i, `${q.name} ${q.year}`]), v: 18 },
    ],
    actions: [{ k: "prec", n: "Профиль бүртгэх", icon: "rec", pri: true }, { k: "loc", n: "Эпицентр шалгах", icon: "target" }, { k: "iso", n: "Эрчим бүртгэх", icon: "plus" },
      { k: "new", n: "Шинэ газар хөдлөлт", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Сувгаас зай, км", y: "Голомтын гүн, км (−)", type: "scatter", series: [{ n: "Голомт", c: "#dc2626" }, { n: "Шулуун (налуу)", c: "#2563eb" }] },
    cols: ["Хэмжилт", "Бүс / газар", "Утга", "Лавлах", "Зөрүү"],
    view: K.view(SM ? { w: 10.6, h: 10, target: [0.6, 2.6, 0.6], dir: [0, 0.5, 1] } : { w: 15.8, h: 8.0, target: [0, 2.6, 0.5], dir: [0, 0.45, 1] }),
    reset() { st.seed = seed0(); st.dips = []; st.iso = []; st.hz = P.lay === "haz" ? 1 : 0; st.rr = 0; X.clearRows(); X.result(null); newTarget(); gb.repaint(); marks(); profile(); seisBoard(); },
    onParam(k) {
      if (k === "lay") { gb.repaint(); if (P.lay === "haz") { st.hz = 1; X.step(4); } return; }
      if (k === "lon0") { spinTo(); return; }
      if (k === "prof") { profile(); X.step(1); return; }
      if (k === "q") { const q = QS[+P.q]; if (q) X.setParam("lon0", Math.round(q.at[0] / 5) * 5); spinTo(); marks(); seisBoard(); return; }
      if (k[0] === "r") { const i = +k[1] - 1; if (stn[i]) circle(i); if (stn.every((s, n) => Math.abs(+P["r" + (n + 1)] / s.d - 1) <= 0.05)) st.rr = 1; X.step(2); }
    },
    onAction(k) {
      if (k === "prec") { const r = [pfit.bi, +pfit.dip.toFixed(1), pfit.tru]; st.dips.push(r); if (st.dips.length > 30) st.dips.shift();
        X.row(["Субдукцийн налуу", pfit.name, `${nf(pfit.dip, 1)}°`, `${nf(pfit.tru, 0)}° (бүдүүвч)`, `${nf(pfit.dip - pfit.tru, 1)}°`]); X.step(1); }
      else if (k === "loc") { if (!st.guess) { X.note("Эхлээд бөмбөрцөг дээр тойргууд огтлолцох цэгийг дарна уу", true); return; } const e = hav(st.guess, tgt.at); st.err = e; if (e <= 100) st.found = 1;
        X.row(["Эпицентр", `${latS(st.guess[1])}, ${lonS(st.guess[0])}`, `алдаа ${nfi(e)} км`, st.found ? `${latS(tgt.at[1])}, ${lonS(tgt.at[0])}` : "—", e <= 100 ? "олдсон" : "дахин"]);
        marks(); X.note(e <= 100 ? `Зөв! Эпицентр ${nfi(e)} км алдаатай` : `Алдаа ${nfi(e)} км — тойргийн радиусуудыг шалгана уу`, e > 100); if (e <= 100) X.step(3); }
      else if (k === "iso") { const q = QS[+P.q], b = seisBoard(); if (!b) { X.note("Сонгосон газар хөдлөлтийн ойролцоо хот алга", true); return; }
        st.iso.push([+P.q, +b.I.toFixed(2)]); if (st.iso.length > 30) st.iso.shift(); X.row(["Изосейст", `${q.name} → ${b.n}`, romOf(b.I), `${nfi(b.d)} км, M ${nf(q.M, 1)}`, "—"]); X.step(4); }
      else if (k === "new") { st.seed = seed0(); newTarget(); marks(); seisBoard(); X.note("Шинэ газар хөдлөлт: станцуудын S − P-г уншина уу"); }
      else if (k === "chk") score();
    },
    read: () => [["Станц 1: S − P", nf(stn[0]?.dt, 1), "с"], ["Станц 2: S − P", nf(stn[1]?.dt, 1), "с"], ["Станц 3: S − P", nf(stn[2]?.dt, 1), "с"],
      ["Эпицентрийн алдаа", Number.isFinite(st.err) ? nfi(st.err) : "—", "км"], ["Профилийн налуу", nf(pfit?.dip, 1), "°"], ["Голомтын тоо (профиль)", String(pfit?.n ?? 0)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, guess: st.guess, found: st.found, err: Number.isFinite(st.err) ? st.err : -1, dips: st.dips, iso: st.iso, hz: st.hz, rr: st.rr }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed) && s.seed !== st.seed) { st.seed = s.seed; newTarget(); }
      st.guess = Array.isArray(s.guess) && s.guess.length === 2 ? [num(s.guess[0], -180, 180, 0), num(s.guess[1], -90, 90, 0)] : null; st.found = s.found ? 1 : 0;
      const e = num(s.err, -1, 3e4, -1); st.err = e >= 0 ? e : NaN; st.hz = s.hz ? 1 : 0; st.rr = s.rr ? 1 : 0;
      st.dips = arrIn(s.dips, 30).filter((r) => r.length >= 3).map((r) => [Math.round(num(r[0], 0, D.W.bounds.length - 1, 0)), num(r[1], -90, 90, 0), num(r[2], 0, 90, 0)]);
      st.iso = arrIn(s.iso, 30).filter((r) => r.length >= 2).map((r) => [Math.round(num(r[0], 0, QS.length - 1, 0)), num(r[1], 1, 12, 1)]);
      spinTo(); marks(); profile(); seisBoard();
    },
    dispose() { ptex.dispose(); pan.geometry.dispose(); },
  };
};

/* ======================= orogeny — уул үүсэх ======================= */
const RC = 2800, RMN = 3300, ISO = (RMN - RC) / RMN, HREF = 33;   // Эйрийн изостаз: h = (H − H_ref)·(ρm − ρc)/ρm
const OT = { cc: "Эх газар – эх газар (Гималай)", oc: "Далай – эх газар (Анд)" };
const RTYPE = { "Гималай": "cc", "Каракорум": "cc", "Памир": "cc", "Альпийн нуруу": "cc", "Кавказ": "cc", "Загрос": "cc", "Андын нуруу": "oc", "Хадат уулс": "oc", "Аляскийн нуруу": "oc",
  "Урал": "old", "Аппалачийн нуруу": "old", "Скандинавын нуруу": "old", "Их хуваах нуруу": "old", "Драконы уулс": "old", "Алтай": "cc" };
M.orogeny = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, N = 81, DX = 10, NJ = 33, XS = (i) => (i - 40) * DX, KAP = 1500, DT = 0.02, TY = 2.55, AT = SM ? [0, TY, -0.4] : [-1.6, TY, -0.4], TS = 8.6;
  const st = { seed: seed0(), t: 0, Hc: new Float32Array(N), recs: [], h0: 0, t0: -1, hist: [] };
  let run = false, acc = 0, accT = 0, T0 = null, gg = null, nz = null, last = null;
  const sec = cnv(512, 300), stx = ctexOf(sec), smat = K.own("#ffffff", { r: 0.92 }); smat.map = stx;
  const TD = TS * (NJ - 1) / (N - 1), boxH = TY - 0.12, base = K.sculpt(`gv-ob|${TS}|${TD}|${boxH}`, (s) => s.box(TS + 0.3, boxH, TD + 0.3, 0, 0, 0, "#1f2937"));
  base.position.set(AT[0], 0.12, AT[2]); K.root.add(base); const spl = new T.Mesh(new T.PlaneGeometry(TS + 0.3, boxH), smat); spl.position.set(AT[0], 0.12 + boxH / 2, AT[2] + TD / 2 + 0.152); K.root.add(spl);
  X.tag(spl, "Царцдасын зүсэлт: уулын үндэс, Мохо, манти (босоо масштаб бүдүүвч)");
  const aL = G.arrow([0, 0, 0], [0.1, 0, 0], "#38bdf8", 0.06), aR = G.arrow([0, 0, 0], [-0.1, 0, 0], "#f97316", 0.06);
  const lH = K.label("", [0, 0, 0], { cls: "hot" }), lR = K.label("Уулын үндэс", [0, 0, 0], { wide: true }), lM = K.label("Мохо", [0, 0, 0], { wide: true });
  const bd = G.board(1024, 640, { w: 4.8, at: SM ? [6.0, 0, 0.6] : [5.4, 0, 0.9], tilt: -1.0, title: "Дэлхийн уулс ба загварын харьцуулалт" });
  const oc = () => P.type === "oc";
  function init() {
    for (let i = 0; i < N; i++) st.Hc[i] = oc() && XS(i) < -60 ? 7 : HREF + 2; st.t = 0; st.hist = []; st.t0 = -1; nz = noise(st.seed); step(Math.round(8 / DT));   // 8 сая жилийн өмнө эхэлсэн
  }
  const elevOf = (i) => { const x = XS(i), H = st.Hc[i]; if (oc() && x < -60) return x < -110 ? -4.6 : lerp(-7.2, -4.6, Math.abs(x + 85) / 25);
    if (oc() && x < 0) return lerp(-2, 0.1, (x + 60) / 60) + (H - HREF - 2) * ISO;
    return (H - HREF) * ISO; };
  const uOf = (i) => { const x = XS(i), v = +P.v; if (oc()) return x < 0 ? 0 : 0.35 * v * 35 * Math.exp(-0.5 * ((x - 120) / 50) ** 2) / (Math.sqrt(TAU) * 50);
    return v * 35 * Math.exp(-0.5 * (x / 60) ** 2) / (Math.sqrt(TAU) * 60); };
  function step(n) {
    const k = +P.k, H = st.Hc, tmp = new Float32Array(N);
    for (let s = 0; s < n; s++) {
      for (let i = 0; i < N; i++) { if (oc() && XS(i) < 0) { tmp[i] = H[i]; continue; } const h = elevOf(i), lap = i > 0 && i < N - 1 ? (H[i - 1] - 2 * H[i] + H[i + 1]) / (DX * DX) : 0, coll = h > 8 ? 4 : 1;
        tmp[i] = Math.max(oc() ? 25 : 30, H[i] + DT * (uOf(i) - k * Math.max(0, h) + KAP * coll * lap)); }
      H.set(tmp); st.t += DT;
    }
  }
  function stats() { let hm = -1e9, im = 0, w = 0, hs = 0; for (let i = 0; i < N; i++) { const h = elevOf(i); if (h > hm) { hm = h; im = i; } if (h > 1) { w += DX; hs += h; } }
    const root = Math.max(0, st.Hc[im] - HREF - hm), um = uOf(oc() ? 52 : 40); return { hm, im, root, ratio: hm > 0.2 ? root / hm : NaN, w, mean: w ? hs / w * DX : 0, Hm: st.Hc[im], U: um, hs: um / +P.k }; }
  function grid3() {
    gg ||= grid(N, NJ, 0, DX * 1000); const fold = P.style === "fold";
    for (let j = 0; j < NJ; j++) for (let i = 0; i < N; i++) { const h = elevOf(i), x = XS(i), a = Math.max(0, h); let z = h * 1000;
      if (h > 0.05) { const nn = nz.fbm(i * 0.11, j * 0.11, { oct: 4 }), rd = nz.ridged(i * 0.07 + 3, j * 0.2, { oct: 3 });
        z += a * 1000 * (fold ? 0.16 * Math.cos(TAU * x / 45 + 0.3 * nn) + 0.1 * nn : 0.22 * (Math.floor((x + 400) / 60) % 2 ? 0.6 : -0.6) + 0.12 * nn) + a * 260 * rd; }
      if (oc() && x > 90 && x < 150 && h > 0.5) { const jj = (j - 4) % 9, dc = Math.hypot((x - 120) / 9, jj < 0 ? 9 : Math.min(jj, 9 - jj) * 1.1); z += Math.max(0, 1 - dc / 2.2) * 1800; }
      gg.a[j * N + i] = z; }
    return gg;
  }
  const colFn = (z) => { if (z < 0) { const t = clamp(-z / 7000, 0, 1); return [40 - 20 * t, 90 - 50 * t, 150 - 40 * t]; } const t = clamp(z / 7000, 0, 1);
    if (t > 0.72) return [236, 240, 244]; return t < 0.12 ? [92 + 120 * t, 140, 70] : t < 0.4 ? [150 + 40 * t, 140 - 20 * t, 90] : [130 - 20 * t, 112 - 20 * t, 96 - 10 * t]; };
  function terr() {
    const g = grid3(); if (!T0) { T0 = G.terrain(g, { size: TS, hx: +P.hx, at: AT, color: colFn, sea: oc() ? 0 : null, zref: oc() ? -7500 : -300, lift: 0.05, tag: "Уулын бүс (гадарга, босоо өсгөлттэй)" }); }
    else T0.set(g);
  }
  function rebuild() { T0?.dispose(); T0 = null; terr(); }
  function section(S) {
    const c = sec.getContext("2d"), W = 512, H = 300, px = (i) => i / (N - 1) * W, dz = H / 130, yz = (z) => 18 + z * dz, ye = (h) => 18 - h * dz * 1.5;
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H); c.fillStyle = "#7c2d12"; c.fillRect(0, 18, W, H);   // манти
    c.fillStyle = "#b45309"; c.globalAlpha = 0.5; c.fillRect(0, yz(100), W, H); c.globalAlpha = 1;
    c.beginPath(); c.moveTo(0, ye(Math.min(0, elevOf(0)))); for (let i = 0; i < N; i++) c.lineTo(px(i), ye(elevOf(i)));
    for (let i = N - 1; i >= 0; i--) { const h = elevOf(i), top = Math.min(0, h); c.lineTo(px(i), yz((oc() && XS(i) < -60 ? 4.6 + 7 : st.Hc[i] - Math.max(0, h)) - top * 0)); } c.closePath();
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#d6c3a5"); gr.addColorStop(1, "#8c6d55"); c.fillStyle = gr; c.fill();
    if (P.style === "fold") { c.save(); c.clip(); c.strokeStyle = "rgba(90,60,30,.55)"; c.lineWidth = 2; for (let L = 0; L < 9; L++) { c.beginPath(); for (let i = 0; i < N;
      i++) { const h = Math.max(0, elevOf(i)), x = XS(i);
      const y = ye(elevOf(i)) + 8 + L * 9 + Math.cos(TAU * x / 45) * 6 * Math.min(1, h / 2); i ? c.lineTo(px(i), y) : c.moveTo(px(i), y); } c.stroke(); } c.restore(); }
    else { c.strokeStyle = "rgba(40,20,10,.7)"; c.lineWidth = 2; for (let x = -340; x <= 340; x += 60) { const i = Math.round(x / DX + 40); if (elevOf(i) < 0.5) continue; c.beginPath();
      c.moveTo(px(i), ye(elevOf(i))); c.lineTo(px(i) + 30, yz(20)); c.stroke(); } }
    if (oc()) { c.fillStyle = "#1e3a8a"; c.beginPath(); c.moveTo(0, 18); for (let i = 0; i < N && XS(i) < 0; i++) c.lineTo(px(i), ye(Math.min(0, elevOf(i)))); c.lineTo(px(40), 18); c.closePath(); c.fill();
      c.strokeStyle = "#475569"; c.lineWidth = 16; c.beginPath(); c.moveTo(px(0), yz(9)); c.lineTo(px(32), yz(12)); c.lineTo(px(58), yz(100)); c.stroke(); c.fillStyle = "#f97316"; c.beginPath();
        c.arc(px(52), yz(75), 7, 0, TAU); c.fill(); }
    c.setLineDash([8, 6]); c.strokeStyle = "#fde047"; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < N; i++) { const y = yz(oc() && XS(i) < -60 ? 11.6 : st.Hc[i] - Math.max(0, elevOf(i)));
      i ? c.lineTo(px(i), y) : c.moveTo(px(i), y); } c.stroke(); c.setLineDash([]);
    txt(c, `Мохо · үндэс ${nf(S.root, 0)} км = ${nf(S.ratio, 1)} × өндөр`, 8, H - 14, { s: 15, c: "#fde68a", max: W - 16 }); txt(c, "0", W - 14, yz(0), { s: 12, c: "#94a3b8" });
      txt(c, "100 км", W - 52, yz(100) - 8, { s: 12, c: "#cbd5e1" });
    stx.needsUpdate = true;
  }
  function board(S) {
    const c = bd.ctx, W = bd.cw, H = bd.ch, R0 = D.W.ranges.slice().sort((a, b) => b.h - a.h).slice(0, 14), mx = 7000, x0 = 250, bw = W - x0 - 40;
    c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H); txt(c, "Нурууны дундаж оргил (D.W.ranges, ойролцоо) ба загвар", 20, 28, { s: 24, w: 800, max: W - 40 });
    const TC = { cc: "#f97316", oc: "#38bdf8", old: "#a3a3a3" };
    R0.forEach((r, q) => { const y = 62 + q * 34, ty = RTYPE[r.name] || "old"; txt(c, r.name, x0 - 10, y + 13, { s: 18, a: "right", max: x0 - 20 }); c.fillStyle = TC[ty]; c.fillRect(x0, y + 2, bw * r.h / mx, 24);
      txt(c, nfi(r.h), x0 + bw * r.h / mx + 6, y + 14, { s: 16, c: "#cbd5e1" }); });
    const xm = x0 + bw * clamp(S.hm * 1000, 0, mx) / mx; c.strokeStyle = "#facc15"; c.lineWidth = 4; c.beginPath(); c.moveTo(xm, 56); c.lineTo(xm, 62 + R0.length * 34); c.stroke();
    txt(c, `загвар: ${nfi(S.hm * 1000)} м`, Math.min(xm + 6, W - 200), 50, { s: 18, c: "#fde047" });
    const ly = H - 40; [["cc", "эх газар – эх газар"], ["oc", "далай – эх газар"], ["old", "эртний (идэвхгүй, элэгдсэн)"]].forEach(([k, t], q) => { c.fillStyle = TC[k]; c.fillRect(20 + q * 330, ly - 10, 22, 20);
      txt(c, t, 50 + q * 330, ly, { s: 18, max: 270 }); });
    bd.dirty();
  }
  function update(full) {
    const S = stats(); last = S; if (full) rebuild(); else terr(); section(S);
    const y = TY + 0.9, v = +P.v, L = 0.25 + v / 60; aL.set([AT[0] - TS / 2 - 0.2 - L, y, AT[2] + 0.6], [AT[0] - TS / 2 - 0.2, y, AT[2] + 0.6]);
      aR.set([AT[0] + TS / 2 + 0.2 + L, y, AT[2] + 0.6], [AT[0] + TS / 2 + 0.2, y, AT[2] + 0.6]);
    aL.g.visible = aR.g.visible = v > 0; const top = T0.c2w(S.im, NJ >> 1, 0.4); lH.at([top.x, top.y, top.z]).set(`h = ${nfi(S.hm * 1000)} м · t = ${nf(st.t, 1)} сая жил`);
    lR.at([AT[0] + (S.im / (N - 1) - 0.5) * TS, 0.12 + boxH * 0.45, AT[2] + TD / 2 + 0.2]); lM.at([AT[0] - TS / 2 + 0.6, 0.12 + boxH * 0.72, AT[2] + TD / 2 + 0.2]); board(S);
  }
  function rec() {
    const S = last; st.recs.push([P.type, +P.v, +P.k, +st.t.toFixed(2), +S.hm.toFixed(3), +S.root.toFixed(2), +S.hs.toFixed(3), st.t0 >= 0 ? +(st.h0).toFixed(3) : -1]); if (st.recs.length > 40) st.recs.shift();
    X.row([OT[P.type].split(" (")[0], nf(+P.v, 0), nf(+P.k, 1), nf(st.t, 1), nfi(S.hm * 1000), nf(S.root, 1), nf(S.ratio, 1), nfi(S.hs * 1000), nfi(S.w)]); X.step(3);
  }
  function score() {
    const R0 = st.recs, ss = R0.filter((r) => r[3] >= 15), vs = [...new Set(ss.filter((r) => r[0] === "cc").map((r) => r[1]))].sort((a, b) => a - b);
    const byV = vs.map((v) => [v, Math.max(...ss.filter((r) => r[0] === "cc" && r[1] === v).map((r) => r[4]))]), mono = byV.every((p, q) => !q || p[1] >= byV[q - 1][1] - 0.05);
    const kk = (() => { for (const a of ss) for (const b of ss) if (a[0] === b[0] && a[1] === b[1] && b[2] >= a[2] * 1.8) return [a, b]; return null; })();
    const dec = R0.find((r) => r[1] === 0 && r[7] > 0 && r[4] <= r[7] * 0.7);
    const c1 = vs.length >= 3 && mono, c2 = R0.some((r) => r[4] > 0.5 && r[5] > 0), c3 = new Set(ss.map((r) => r[0])).size >= 2, c4 = !!kk, c5 = !!dec;
    const sc = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 20 : 0) + (c5 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Эх газрын мөргөлдөөнд ${vs.length} хурдаар тэнцвэрт өндрийг хэмжиж, хурд өсөхөд өндөр өсөхийг харуулсан (≥ 3, 25)` +
      `${byV.length ? " — " + byV.map(([v, h]) => `${v} мм/жил: ${nfi(h * 1000)} м`).join(", ") : ""}<br>${ok(c2)} Изостазын үндсийг хэмжсэн (15) — онол: үндэс/өндөр = ρc/(ρm − ρc) = ${nf(RC / (RMN - RC), 1)}<br>` +
      `${ok(c3)} Хоёр төрлийн мөргөлдөөнийг харьцуулсан (20)<br>${ok(c4)} Элэгдлийн коэффициентыг ≥ 1.8 дахин өөрчилж харьцуулсан ` +
        `(20)${kk ? ` — k ${nf(kk[0][2], 1)}: ${nfi(kk[0][4] * 1000)} м, k ${nf(kk[1][2], 1)}: ${nfi(kk[1][4] * 1000)} м (h* ∝ 1/k)` : ""}<br>` +
      `${ok(c5)} Мөргөлдөөн зогссоны дараа уул ≥ 30 % намссаныг бүртгэсэн (20)${dec ? ` — ${nfi(dec[7] * 1000)} → ${nfi(dec[4] * 1000)} м` : ""}<br>` +
      "Лавлах: Гималай ≈ 4.5 см/жил шахалт, царцдас ≈ 70 км, Төвд ≈ 5 км; Анд ≈ 7 см/жил (Наска); Урал, Аппалач — мөргөлдөөн зогсоод 250+ сая жил элэгдсэн.");
    X.step(5);
  }
  return {
    title: "Уул үүсэх процесс: мөргөлдөөн, изостаз, өргөгдөл ба элэгдэл",
    goal: "Хавтан <b>мөргөлдөх</b> хурдыг өөрчилж уулын бүсийн царцдас зузаарах, <b>изостазын</b> дагуу уулын «үндэс» гүнзгийрэх, <b>өргөгдөл ба элэгдлийн тэнцвэр</b>-ээр уулын өндөр тогтворжихыг ажиглах; " +
      "<b>эх газар – эх газар</b> ба <b>далай – эх газар</b> мөргөлдөөн, <b>атираат ба хагаралт</b> уулыг харьцуулж, загварыг дэлхийн нуруудтай (D.W.ranges) тулгах.",
    kit: ["Уулын бүсийн 3D гадарга (800 × 320 км)", "Царцдасын зүсэлт: үндэс, Мохо, шургах хавтан", "Шахалтын хурд, элэгдлийн коэффициент", "Өндрийн хугацааны график", "Дэлхийн нуруудын харьцуулалтын самбар"],
    theory: "<b>Изостаз (Эйри):</b> зузаарсан царцдас мантид «хөвнө»: h = ΔH·(ρm − ρc)/ρm, үндэс r = ΔH·ρc/ρm, r/h = ρc/(ρm − ρc) ≈ 5.6 (ρc = 2 800, ρm = 3 300 кг/м³).<br>" +
      "<b>Өргөгдөл:</b> шахалт v (мм/жил = км/сая жил) царцдасыг U ≈ v·H₀/(√(2π)·σ) хурдаар зузаатгана. <b>Элэгдэл</b> өндөртэй пропорциональ: E = k·h. Тэнцвэр: <b>h* = U/k</b>, хүрэх хугацаа τ ≈ 1/(k·(ρm " +
        "− ρc)/ρm).<br>" +
      "<b>Төрөл:</b> эх газар – эх газар — хоёр зузаан царцдас давхарлаж өргөн өндөрлөг (Гималай–Төвд); далай – эх газар — далайн хавтан шургаж, эх газрын захад галт уулын нум, суваг (Анд). " +
      "<b>Атираат</b> уул — давхарга нугарч, <b>хагаралт</b> (блок) уул — түлхэлтийн хагаралаар хэсэг өргөгдөнө. Царцдасын доод хэсгийн урсгал (диффуз) өндрийг ≈ 8–9 км-ээр хязгаарлана.",
    safety: "Компьютерийн загвар, тоо — сургалтын утга. Өндөр ууланд: өндрийн өвчин (> 2 500 м — аажим дасах), нуранги, мөсөн хагарал; цаг агаар хурдан өөрчлөгдөнө — маршрутаа мэдэгдэж, хамт явна.",
    steps: ["Мөргөлдөөний төрлийг сонгоод «Эхлүүлэх» — уул өсөж, үндэс гүнзгийрэхийг ажиглана.", "Өндөр тогтворжсон (≥ 15 сая жил) үед «Бүртгэх»; шахалтын хурдыг 3 янзаар давтана.",
      "Элэгдлийн коэффициентыг өөрчилж h* = U/k-ийг шалгана.", "Зүсэлтээс үндэс/өндрийн харьцааг уншиж изостазтай харьцуулна.", "«Мөргөлдөөн зогсоох» — уул элэгдэж намсахыг бүртгэнэ.",
        "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "type", n: "Мөргөлдөөний төрөл", opts: Object.keys(OT).map((k) => [k, OT[k]]), v: "cc" },
      { k: "v", n: "Шахалтын хурд", u: "мм/жил", min: 0, max: 100, step: 5, v: 45 },
      { k: "k", n: "Элэгдлийн коэффициент k", u: "1/сая жил", min: 0.5, max: 4, step: 0.25, v: 2 },
      { k: "style", n: "Уулын бүтэц", opts: [["fold", "Атираат"], ["fault", "Хагаралт (блок)"]], v: "fold" },
      { k: "spd", n: "Хугацааны хурд", u: "сая жил/с", min: 0.5, max: 6, step: 0.5, v: 3 },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 5, max: 40, step: 5, v: 15 },
    ],
    actions: [{ k: "run", n: "Эхлүүлэх", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "stop", n: "Мөргөлдөөн зогсоох", icon: "stop" },
      { k: "rst", n: "Эхнээс", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, сая жил", y: "Өндөр, км", type: "line", series: [{ n: "Хамгийн их өндөр", c: "#dc2626" }, { n: "Тэнцвэрийн h* = U/k", c: "#2563eb" }] },
    cols: ["Төрөл", "v, мм/жил", "k", "t, сая жил", "h, м", "Үндэс, км", "Үндэс/h", "h*, м", "Өргөн (> 1 км), км"],
    view: K.view(SM ? { w: 10.2, h: 8.6, target: [0.6, 2.3, 0], dir: [0, 0.55, 1] } : { w: 16.6, h: 7.4, target: [0.4, 2.3, 0.2], dir: [0, 0.5, 1] }),
    reset() { st.seed = seed0(); st.recs = []; run = false; X.act("run", { n: "Эхлүүлэх", icon: "play" }); X.clearRows(); X.result(null); init(); X.plotClear(); update(true); },
    onParam(k) {
      if (k === "type") { init(); X.plotClear(); update(true); X.step(0); return; }
      if (k === "hx" || k === "style") { update(k === "hx"); return; }
      if (k === "v" && +P.v > 0) st.t0 = -1; if (k === "k") X.step(2); update(false);
    },
    onAction(k) {
      if (k === "run") { run = !run; X.act("run", { n: run ? "Зогсоох" : "Эхлүүлэх", icon: run ? "pause" : "play" }); if (run) X.step(0); }
      else if (k === "rec") rec();
      else if (k === "stop") { st.h0 = last.hm; st.t0 = st.t; X.setParam("v", 0); update(false); X.step(4); X.note(`Мөргөлдөөн зогслоо — эхлэх өндөр ${nfi(st.h0 * 1000)} м`); }
      else if (k === "rst") { run = false; X.act("run", { n: "Эхлүүлэх", icon: "play" }); init(); X.plotClear(); update(false); }
      else if (k === "chk") score();
    },
    tick(dt) {
      if (!run) return; dt = clamp(dt, 0, 0.05); if (st.t >= 80) { run = false; X.act("run", { n: "Эхлүүлэх", icon: "play" }); X.note("80 сая жил хүрэв"); return; }
      accT += dt * +P.spd; const n = Math.min(60, Math.floor(accT / DT)); if (n > 0) { accT -= n * DT; step(n); }
      acc += dt; if (acc >= 0.25) { acc = 0; update(false); const p = [+st.t.toFixed(2), +last.hm.toFixed(3)]; st.hist.push(p); if (st.hist.length > 400) st.hist.shift(); X.plot(0, p[0], p[1]);
        X.plot(1, p[0], +last.hs.toFixed(3)); }
    },
    read: () => { const S = last || stats(); return [["Хугацаа", nf(st.t, 1), "сая жил"], ["Хамгийн их өндөр", nfi(S.hm * 1000), "м"], ["Царцдасын зузаан", nf(S.Hm, 1), "км"], ["Уулын үндэс", nf(S.root, 1), "км"],
      ["Үндэс / өндөр", nf(S.ratio, 1)], ["Өргөгдөл U", nf(S.U, 2), "км/сая жил"], ["Тэнцвэрийн h*", nfi(S.hs * 1000), "м"]]; },
    busy: () => run,
    snap: () => pack({ seed: st.seed, t: st.t, Hc: Array.from(st.Hc, (v) => +v.toFixed(3)), recs: st.recs, h0: st.h0, t0: st.t0, hist: st.hist.slice(-150) }),
    load(s) {
      if (!s || typeof s !== "object") return; if (okS(s.seed)) { st.seed = s.seed; nz = noise(st.seed); }
      if (Array.isArray(s.Hc) && s.Hc.length === N) for (let i = 0; i < N; i++) st.Hc[i] = num(s.Hc[i], 0, 120, HREF);
      st.t = num(s.t, 0, 1000, 0); st.h0 = num(s.h0, -10, 20, 0); st.t0 = num(s.t0, -1, 1000, -1);
      st.recs = arrIn(s.recs, 40).filter((r) => r.length >= 8).map((r) => [oneOf(r[0], ["cc", "oc"], "cc"), num(r[1], 0, 100, 0), num(r[2], 0, 10, 1), num(r[3], 0, 1000, 0), num(r[4], -10, 20, 0), num(r[5], 0,
        200, 0), num(r[6], -10, 100, 0), num(r[7], -1, 20, -1)]);
      st.hist = arrIn(s.hist, 400).filter((p) => p.length >= 2).map((p) => [num(p[0], 0, 1000, 0), num(p[1], -10, 20, 0)]);
      run = false; X.act("run", { n: "Эхлүүлэх", icon: "play" }); X.plotSet(0, st.hist); update(true);
    },
    dispose() { stx.dispose(); spl.geometry.dispose(); },
  };
};

/* ======================= tsunami — цунами ======================= */
const TW = 112, TH = 72, TC = 15000, TOWNS = ["А хот", "Б хот", "В хот", "Г хот"];
function oceanGrid(seed) {   // загвар далай: баруунд суваг, зүүнд эрэг ба тавиур, дунд нь далайн уул (арал)
  const g = grid(TW, TH, 0, TC), nz = noise(seed), R = rng(seed ^ 0x77), ph = R() * 6, ix = 50 + R() * 12, jx = 22 + R() * 28;
  const coast = (j) => 92 + 6 * nz.fbm(j * 0.05, 1.3, { oct: 3 }) + 3.5 * Math.sin(j * 0.16 + ph), trench = (j) => 21 + 3 * nz.fbm(j * 0.03, 7.1, { oct: 2 });
  for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const dc = coast(j) - i, n = nz.fbm(i * 0.08, j * 0.08, { oct: 4 }); let z;
    if (dc < 0) z = 20 + (-dc) * 38 + 260 * Math.max(0, n + 0.2);
    else { z = dc < 3 ? -15 - dc * 45 : dc < 11 ? lerp(-150, -4000, (dc - 3) / 8) : -4100 - 500 * (n + 0.5); if (i < 26) z = Math.min(z, -4800 - 300 * n);
      z -= 3200 * Math.exp(-(((i - trench(j)) / 2.2) ** 2)); z += 4400 * Math.exp(-(((i - ix) ** 2 + (j - jx) ** 2) / 9)); }
    g.a[j * TW + i] = z; }
  g.trench = trench; g.coast = coast; return g;
}
M.tsunami = (X, K, B, G, D) => {
  const P = X.p, SM = K.small, TS = 12, AT = SM ? [0, 0.12, 0] : [-1.2, 0.12, 0], N = TW * TH, NB = 2;
  const st = { seed: seed0(), probes: [], towns: [], b: [[48, 18], [48, 54]], done: 0, mws: [] };
  let g = null, T0 = null, Tarr = new Float32Array(N), Amp = new Float32Array(N), src = [], A0 = 0, Lr = 0, ISOc = null, wav = -1, acc = 0, town = [], pv = null, warn = null;
  const colFn = (z) => { if (z < 0) { const t = clamp(-z / 8000, 0, 1); return [70 - 50 * t, 150 - 100 * t, 205 - 95 * t]; } const t = clamp(z / 1200, 0, 1); return [110 + 80 * t, 150 - 10 * t, 80 + 30 * t]; };
  const wgeo = new T.PlaneGeometry(1, 1, TW - 1, TH - 1), wcol = new Float32Array(N * 3), wmat = K.own("#ffffff", { r: 0.25, m: 0.05, op: 0.78 }); wmat.vertexColors = true;
  wgeo.setAttribute("color", new T.BufferAttribute(wcol, 3)); const wmesh = new T.Mesh(wgeo, wmat); wmesh.renderOrder = 2; X.tag(wmesh, "Далайн гадарга (цунамигийн долгион, өндрийг томруулсан)");
  const mk = { src: null, pr: null, b: [], t: [] }, lT = [], lB = [], lPr = K.label("", [0, 0, 0], { cls: "hot" }), lS = K.label("Голомт (ёроол өргөгдөнө)", [0, 0, 0], { wide: true });
  const bd = G.board(1024, 640, { w: 5.4, at: SM ? [6.6, 0, 0.6] : [5.9, 0, 0.6], tilt: -1.0, title: "Цунамигийн сэрэмжлүүлгийн самбар" });
  const depth = (i, j) => -g.a[j * TW + i];
  function build() {
    g = oceanGrid(st.seed); T0?.dispose(); mk.t = []; mk.b = []; ISOc = null;
    T0 = G.terrain(g, { size: TS, hx: +P.hx, at: AT, color: colFn, zref: -8600, lift: 0.05, pick: onPick, tag: "Далайн ёроол ба эрэг — дарж сонгоно (горимоор)" });
    const P3 = wgeo.attributes.position; for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const v = j * TW + i; P3.setXYZ(v, -T0.W / 2 + T0.W * i / (TW - 1), T0.yOf(0), -T0.D / 2 + T0.D * j / (TH - 1)); }
    P3.needsUpdate = true; wgeo.computeVertexNormals(); wgeo.computeBoundingSphere(); T0.g.add(wmesh);
    town = TOWNS.map((n, q) => { const j = Math.round(TH * (0.14 + 0.24 * q)); let i = TW - 1; for (let x = 75; x < TW; x++) if (g.a[j * TW + x] > 0) { i = x; break; } return { n, i, j }; });
    mk.src = T0.mark(0, 0, "#ef4444", 1.1); mk.pr = T0.mark(0, 0, "#facc15", 0.8);
    town.forEach((t, q) => { const m = T0.mark(t.i, t.j, "#f8fafc", 0.9); mk.t.push(m); lT[q] ||= K.label("", [0, 0, 0]); X.tag(m.head, `${t.n} (загвар эрэг)`); });
    for (let q = 0; q < NB; q++) { const m = T0.mark(0, 0, "#f97316", 0.9); mk.b.push(m); lB[q] ||= K.label(`Буй ${q + 1}`, [0, 0, 0], { wide: true }); X.tag(m.head, `Гүний далайн хэмжигч (буй) ${q + 1}`); }
    compute();
  }
  function onPick(i, j) {
    const pk = P.pk, z = g.a[j * TW + i];
    if (pk === "src") { X.setParam("src", clamp(Math.round(j / (TH - 1) * 100), 5, 95)); compute(); X.step(0); }
    else if (pk === "probe") { if (z >= 0) { X.note("Хуурай газар — далай дээр дарна уу", true); return; } X.setParam("px", Math.round(i / (TW - 1) * 100)); X.setParam("py", Math.round(j / (TH - 1) * 100));
      probe(); X.step(1); }
    else { const q = pk === "b1" ? 0 : 1; if (z > -500) { X.note("Буйг гүн далайд (> 500 м) байрлуулна", true); return; } st.b[q] = [i, j]; compute(); X.step(3); }
  }
  function compute() {
    const mw = +P.mw, jc = Math.round(+P.src / 100 * (TH - 1)); Lr = 10 ** (-3.22 + 0.69 * mw); const Wd = Math.min(100, Lr / 2) * 1000, M0 = 10 ** (1.5 * mw + 9.1), Dm = M0 / (MU * Lr * 1000 * Wd);
    A0 = clamp(0.35 * Dm, 0.05, 15); const half = Math.max(1, Math.round(Lr * 1000 / TC / 2)); src = [];
    for (let j = Math.max(0, jc - half); j <= Math.min(TH - 1, jc + half); j++) src.push([Math.round(g.trench(j) + 2), j]);
    const cost = grid(TW, TH, 0, TC); for (let k = 0; k < N; k++) { const h = -g.a[k]; cost.a[k] = h > 0 ? 1 / Math.sqrt(G0 * Math.max(h, 5)) : NaN; }
    const tt = costDist(cost, src); Tarr.set(tt.a);
    for (let j = 0; j < TH; j++) for (let i = 0; i < TW; i++) { const k = j * TW + i, h = -g.a[k]; if (!(h > 0)) { Amp[k] = 0; continue; } let best = 1e9, bx = 0, by = 0;
      for (const [si, sj] of src) { const d = (i - si) ** 2 + (j - sj) ** 2; if (d < best) { best = d; bx = i - si; by = j - sj; } }
      const r = Math.sqrt(best) * TC / 1000, dir = 0.4 + 0.6 * (r > 0 ? Math.abs(bx) / Math.hypot(bx, by) : 1), deep = A0 * dir / Math.sqrt(1 + r / (0.5 * Lr));
      Amp[k] = deep * Math.pow(4000 / clamp(h, 10, 4000), 0.25); }
    town.forEach((t) => { let tm = Infinity, am = 0; for (let b = -1; b <= 1; b++) for (let a = -2; a <= 1; a++) { const i = t.i + a, j = t.j + b; if (i < 0 || j < 0 || i >= TW || j >= TH) continue; const k = j * TW + i;
      if (g.a[k] < 0 && Tarr[k] === Tarr[k]) { tm = Math.min(tm, Tarr[k]); am = Math.max(am, Amp[k]); } } t.T = tm; t.A = am * Math.pow(Math.max(10, -minNear(t)) / 10, 0.25); t.run = 1.5 * t.A;
      t.d = Math.min(...src.map(([si, sj]) => Math.hypot(t.i - si, t.j - sj))) * TC / 1000; });
    const tb = st.b.map(([i, j]) => { const k = j * TW + i; return Tarr[k] === Tarr[k] && Amp[k] > 0.01 ? Tarr[k] : Infinity; }), tdet = Math.min(...tb);
    warn = { tdet, tw: tdet + 600, lead: town.map((t) => t.T - (tdet + 600)) };
    iso(); place(); probe(); board();
  }
  function minNear(t) { let m = 0; for (let b = -1; b <= 1; b++) for (let a = -2; a <= 1; a++) { const i = t.i + a, j = t.j + b; if (i >= 0 && j >= 0 && i < TW && j < TH) m = Math.min(m, g.a[j * TW + i]); } return m; }
  function iso() {
    const tm = grid(TW, TH, 0, TC); for (let k = 0; k < N; k++) tm.a[k] = Tarr[k] === Tarr[k] && g.a[k] < 0 ? Tarr[k] / 60 : NaN; const lv = []; for (let m = 15; m <= 300; m += 15) lv.push(m);
    const lines = []; for (const c of contours(tm, lv)) for (const ln of c.lines) lines.push(ln); if (ISOc) ISOc.set(lines); else ISOc = T0.segs(lines, "#fef08a", { op: 0.9, lift: 0.03 }); ISOc.mesh.visible = !!P.iso;
  }
  function place() {
    const jc = Math.round(+P.src / 100 * (TH - 1)), sc = [Math.round(g.trench(jc) + 2), jc]; T0.place(mk.src, sc[0], sc[1]); const p = T0.c2w(sc[0], sc[1], 0.5); lS.at([p.x, p.y, p.z]);
    town.forEach((t, q) => { const w = T0.c2w(t.i, t.j, 0.55); lT[q].at([w.x, w.y, w.z]).set(`${t.n}: ${tmin(t.T)}`); });
    st.b.forEach(([i, j], q) => { T0.place(mk.b[q], i, j); const w = T0.c2w(i, j, 0.5); lB[q].at([w.x, w.y, w.z]); });
  }
  const tmin = (s) => (Number.isFinite(s) ? `${nf(s / 60, 0)} мин` : "—");
  function probe() {
    const i = Math.round(+P.px / 100 * (TW - 1)), j = Math.round(+P.py / 100 * (TH - 1)), h = depth(i, j), c = h > 0 ? Math.sqrt(G0 * h) : NaN;
    pv = { i, j, h, c, T: Tarr[j * TW + i] }; T0.place(mk.pr, i, j); const w = T0.c2w(i, j, 0.45); lPr.at([w.x, w.y, w.z]).set(h > 0 ? `h ${nfi(h)} м · c ${nf(c * 3.6, 0)} км/ц` : "хуурай газар");
  }
  function board() {
    const c = bd.ctx, W = bd.cw, H = bd.ch; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    txt(c, `Mw ${nf(+P.mw, 1)} · хагарал ${nfi(Lr)} км · ёроолын өргөлт ≈ ${nf(A0, 1)} м`, 20, 30, { s: 24, w: 800, max: W - 40 });
    txt(c, `Буйд илэрсэн: ${tmin(warn.tdet)} · сэрэмжлүүлэг (+10 мин): ${tmin(warn.tw)}`, 20, 72, { s: 21, c: Number.isFinite(warn.tdet) ? "#a7f3d0" : "#fca5a5", max: W - 40 });
    const cols = [[20, "Хот"], [190, "Зай, км"], [330, "Ирэх"], [470, "Эргийн өндөр"], [680, "Нөөц хугацаа"]]; cols.forEach(([x, t]) => txt(c, t, x, 116, { s: 19, c: "#94a3b8" }));
    town.forEach((t, q) => { const y = 160 + q * 48, ld = warn.lead[q], okL = ld >= 900; txt(c, t.n, 20, y, { s: 22 }); txt(c, nfi(t.d), 190, y, { s: 22 }); txt(c, tmin(t.T), 330, y, { s: 22 });
      txt(c, `${nf(t.A, 1)} м (≈ ${nf(t.run, 1)} м өгсөлт)`, 470, y, { s: 20, max: 200 });
        txt(c, Number.isFinite(ld) ? `${nf(ld / 60, 0)} мин ${okL ? "✓" : "✗"}` : "—", 680, y, { s: 22, c: okL ? "#86efac" : "#fca5a5" }); });
    const gx = 20, gy = 380, gw = W - 40, gh = 200; c.strokeStyle = "#334155"; c.strokeRect(gx, gy, gw, gh);
    c.strokeStyle = "#38bdf8"; c.lineWidth = 3; c.beginPath(); for (let k = 0; k <= 100; k++) { const h = 8000 * k / 100, x = gx + gw * k / 100, y = gy + gh - Math.sqrt(G0 * h) * 3.6 / 1000 * gh;
      k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    for (const p of st.probes) { const x = gx + gw * p[0] / 8000, y = gy + gh - p[1] * 3.6 / 1000 * gh; c.fillStyle = "#f87171"; c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); }
    txt(c, "c = √(g·h): 4 000 м → 713 км/ц, 50 м → 80 км/ц", gx + 10, gy + 20, { s: 18, c: "#cbd5e1", max: gw - 20 }); txt(c, "гүн 0 … 8 000 м", gx + gw - 10, gy + gh - 14, { s: 16, c: "#94a3b8", a: "right" });
    txt(c, "Загвар далай, хот — сургалтын (бодит газар биш)", 20, H - 22, { s: 17, c: "#64748b" }); bd.dirty();
  }
  function frame() {
    const t = wav, P3 = wgeo.attributes.position, tau = 540, es = 0.035, y0 = T0.yOf(0), cb = [0.16, 0.42, 0.75];
    for (let k = 0; k < N; k++) { const a = Amp[k], T1 = Tarr[k]; let e = 0; if (a > 0 && T1 === T1 && t >= 0) { const u = (t - T1) / tau; e = a * (Math.exp(-u * u) - 0.45 * Math.exp(-((u - 1.6) ** 2))); }
      P3.array[k * 3 + 1] = g.a[k] < 0 ? y0 + clamp(e, -20, 30) * es : y0 - 0.05; const w = clamp(e / 3, -1, 1);
      wcol[k * 3] = w > 0 ? lerp(cb[0], 1, w) : cb[0] * (1 + w * 0.5); wcol[k * 3 + 1] = w > 0 ? lerp(cb[1], 0.95, w) : cb[1] * (1 + w * 0.4); wcol[k * 3 + 2] = w > 0 ? lerp(cb[2], 0.9, w) : cb[2]; }
    P3.needsUpdate = true; wgeo.attributes.color.needsUpdate = true; wgeo.computeVertexNormals();
  }
  function score() {
    const pr = st.probes, sh = pr.some((p) => p[0] < 200), dp = pr.some((p) => p[0] > 3000), bOk = st.b.every(([i, j]) => depth(i, j) > 2000), nOk = warn.lead.filter((l) => l >= 900).length;
    const c1 = pr.length >= 3 && sh && dp, c2 = st.towns.length >= 4, c3 = new Set(st.mws).size >= 2, c4 = bOk && nOk >= 3, c5 = st.done > 0;
    const sc = (c1 ? 20 : 0) + (c2 ? 20 : 0) + (c3 ? 15 : 0) + (c4 ? 25 : 0) + (c5 ? 20 : 0);
    const gr = town.length ? Math.pow(4000 / 10, 0.25) : NaN;
    X.result(`<b>Дүгнэлт — ${sc}/100</b><br>${ok(c1)} Хурдыг ${pr.length} гүнд хэмжсэн, тавиур (< 200 м) ба гүн далай (> 3 000 м) хоёулаа (20)<br>` +
      `${ok(c2)} Хотуудын ирэх хугацааг бүртгэсэн (20)<br>${ok(c3)} ${new Set(st.mws).size} өөр магнитудаар эргийн өндрийг харьцуулсан (≥ 2, 15)<br>` +
      `${ok(c4)} Буйнууд гүн далайд (> 2 000 м), ${nOk} хотод нүүлгэлтийн ≥ 15 мин нөөц хугацаа (≥ 3, 25)<br>${ok(c5)} Долгионы тархалтыг эрэг хүртэл ажигласан (20)<br>` +
      `Лавлах: c = √(g·h) — 4 000 м-т ≈ 200 м/с (713 км/ц); Грийний хууль A₂/A₁ = (h₁/h₂)<sup>1/4</sup> — 4 000 → 10 м-т ${nf(gr, 1)} дахин; 2011 Тохоку (Mw 9.1) эрэгт 10–40 м.`);
    X.step(5);
  }
  return {
    title: "Цунамигийн загвар: тархалтын хурд, ирэх хугацаа, сэрэмжлүүлэг",
    goal: "Далайн ёроолын газар хөдлөлтөөр <b>ус шилжиж</b> үүсэх цунамигийн хурд <b>c = √(g·h)</b>-ийг гүнээр хэмжиж; ирэх хугацааны <b>изохрон зураг</b>-аас эргийн хотуудын хугацааг унших; " +
      "эрэгт ойртоход давалгаа <b>өндөрсөх</b> (Грийний хууль)-ийг тооцох; гүний далайн хэмжигч (буй)-ийг байрлуулж <b>сэрэмжлүүлгийн</b> нөөц хугацааг хангах.",
    kit: ["Загвар далайн ёроол (1 680 × 1 080 км): суваг, тавиур, далайн уул", "Цунамигийн долгионы 3D гадарга", "Ирэх хугацааны изохрон (15 мин)", "Гүн, хурд хэмжигч", "2 гүний далайн хэмжигч (буй)",
      "Сэрэмжлүүлгийн самбар: 4 хот"],
    theory: "<b>Үүсэл:</b> субдукцийн газар хөдлөлт ёроолыг гэнэт өргөж/суулгаж бүх усны баганыг хөдөлгөнө. Хагарлын урт lg L ≈ −3.22 + 0.69·M (км, Уэллс–Копперсмит), шилжилт D = M₀/(μ·L·W), гадаргын анхны " +
      "өргөлт ≈ 0.35·D (сургалтын).<br>" +
      "<b>Хурд:</b> долгионы урт (≈ 100–500 км) гүнээс хамаагүй их тул «гүехэн усны» долгион: c = √(g·h). Изохрон — ижил ирэх хугацааны шугам (Дийкстраар, өртөг = 1/c).<br>" +
      "<b>Өндөрсөх:</b> энергийн урсгал хадгалагдана: A ∝ h<sup>−1/4</sup> (Грийн), мөн хагарлаас холдоход A ∝ 1/√r (цилиндр тархалт), хагаралд перпендикуляр чиглэлд их.<br>" +
      "<b>Сэрэмжлүүлэг:</b> гүний даралт мэдрэгч (буй) долгионыг илрүүлж, хиймэл дагуулаар төвд дамжуулна — нөөц хугацаа = хотод ирэх − (илрэх + 10 мин).",
    safety: "Компьютерийн загвар, газар зохиомол. Эрэгт хүчтэй доргио мэдэрвэл эсвэл далай гэнэт татрахад сэрэмжлүүлэг хүлээлгүй өндөр газар (≥ 30 м) эсвэл эрэгээс 3 км дотогш яв; " +
      "анхны давалгааны дараа илүү өндөр давалгаа ирж болно — албан ёсоор зарлах хүртэл бүү буц.",
    steps: ["«Гадаргад дарахад: хурд хэмжих» горимоор тавиур ба гүн далайд хурдыг хэмжиж «Хэмжилт бүртгэх».", "Голомт, магнитудыг сонгож «Цунами үүсгэх» — долгион тархахыг ажиглана.",
      "Изохрон зурагнаас хотуудын ирэх хугацааг уншиж «Хотуудыг бүртгэх».", "Буйнуудыг байрлуулж (гүн > 2 000 м) хотуудад ≥ 15 мин нөөц хугацаа гаргана.", "Магнитудыг өөрчилж эргийн өндрийг харьцуулна.",
        "«Дүгнэлт» — оноо ба харьцуулалт."],
    params: [
      { k: "mw", n: "Газар хөдлөлтийн магнитуд Mw", u: "", min: 7, max: 9.3, step: 0.1, v: 8.6 },
      { k: "src", n: "Голомт: сувгийн дагуу", u: "%", min: 5, max: 95, step: 5, v: 45 },
      { k: "pk", n: "Гадаргад дарахад", opts: [["probe", "Хурд хэмжих цэг"], ["src", "Голомт сонгох"], ["b1", "Буй 1 байрлуулах"], ["b2", "Буй 2 байрлуулах"]], v: "probe" },
      { k: "px", n: "Хэмжих цэг: баруунаас", u: "%", min: 0, max: 100, step: 1, v: 45 },
      { k: "py", n: "Хэмжих цэг: хойноос", u: "%", min: 0, max: 100, step: 1, v: 40 },
      { k: "iso", n: "Изохрон (15 мин)", bool: true, v: true },
      { k: "spd", n: "Хугацааны хурд", u: "мин/с", min: 2, max: 30, step: 2, v: 12 },
      { k: "hx", n: "Босоо өсгөлт", u: "×", min: 20, max: 80, step: 10, v: 40 },
    ],
    actions: [{ k: "go", n: "Цунами үүсгэх", icon: "wave", pri: true }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "town", n: "Хотуудыг бүртгэх", icon: "list" },
      { k: "new", n: "Шинэ далай", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Гүн h, м", y: "Хурд c, км/ц", type: "both", series: [{ n: "Хэмжсэн", c: "#dc2626" }, { n: "√(g·h)", c: "#2563eb" }] },
    cols: ["Хэмжилт", "Цэг / хот", "Гүн / зай", "Хурд / ирэх", "Онол / эргийн өндөр", "Тайлбар"],
    view: K.view(SM ? { w: 13.2, h: 10, target: [0, 1.0, 0.6], dir: [0, 1.25, 1] } : { w: 17.4, h: 8.2, target: [0.3, 1.0, 0.4], dir: [0, 0.95, 1] }),
    reset() {
      st.seed = seed0(); st.probes = []; st.towns = []; st.done = 0; st.mws = []; st.b = [[48, 18], [48, 54]]; wav = -1; X.clearRows(); X.result(null);
      const th = []; for (let h = 0; h <= 8000; h += 250) th.push([h, +(Math.sqrt(G0 * h) * 3.6).toFixed(1)]); X.plotSet(0, []); X.plotSet(1, th); build(); frame();
    },
    onParam(k) {
      if (k === "hx") { build(); frame(); return; } if (k === "iso") { if (ISOc) ISOc.mesh.visible = !!P.iso; return; }
      if (k === "px" || k === "py") { probe(); X.step(0); return; } if (k === "mw" || k === "src") { wav = -1; compute(); frame(); X.step(4); }
      if (k === "pk") X.note(P.pk === "probe" ? "Далай дээр дарж хурд хэмжинэ" : P.pk === "src" ? "Сувгийн дагуу дарж голомт сонгоно" : "Гүн далайд дарж буйг байрлуулна");
    },
    onAction(k) {
      if (k === "go") { wav = 0; X.step(1); X.note(`Mw ${nf(+P.mw, 1)}: ёроол ${nf(A0, 1)} м өргөгдлөө`); }
      else if (k === "rec") { if (!(pv.h > 0)) { X.note("Хэмжих цэг хуурай газар дээр байна", true); return; } st.probes.push([Math.round(pv.h), +pv.c.toFixed(2)]); if (st.probes.length > 30) st.probes.shift();
        X.row(["Хурд", `(${pv.i}, ${pv.j})`, `${nfi(pv.h)} м`, `${nf(pv.c, 1)} м/с = ${nf(pv.c * 3.6, 0)} км/ц`, `√(g·h) = ${nf(Math.sqrt(G0 * pv.h), 1)} м/с`, tmin(pv.T)]);
        X.plotSet(0, st.probes.map((p) => [p[0], +(p[1] * 3.6).toFixed(1)]).sort((a, b) => a[0] - b[0])); board(); X.step(0); }
      else if (k === "town") { town.forEach((t, q) => { X.row(["Ирэх хугацаа", t.n, `${nfi(t.d)} км`, tmin(t.T), `${nf(t.A, 1)} м`,
        Number.isFinite(warn.lead[q]) ? `нөөц ${nf(warn.lead[q] / 60, 0)} мин` : "буйд илрээгүй"]);
          st.towns.push([q, +(t.T / 60).toFixed(1), +t.A.toFixed(2), +P.mw]); }); if (st.towns.length > 40) st.towns.splice(0, st.towns.length - 40);
        if (!st.mws.includes(+P.mw)) st.mws.push(+P.mw); if (st.mws.length > 10) st.mws.shift(); X.step(2); }
      else if (k === "new") { st.seed = seed0(); wav = -1; build(); frame(); X.note("Шинэ далайн ёроол"); }
      else if (k === "chk") score();
    },
    tick(dt) {
      if (wav < 0) return; wav += clamp(dt, 0, 0.05) * +P.spd * 60; acc += dt; if (acc >= 1 / 15) { acc = 0; frame(); }
      const tmax = Math.max(...town.map((t) => (Number.isFinite(t.T) ? t.T : 0))) + 1500; if (wav > tmax) { wav = -1; st.done = 1; frame(); X.step(1); X.note("Долгион бүх эрэгт хүрлээ"); }
    },
    read: () => [["Ёроолын өргөлт", nf(A0, 1), "м"], ["Хагарлын урт", nfi(Lr), "км"], ["Цэгийн гүн", pv && pv.h > 0 ? nfi(pv.h) : "—", "м"], ["Хурд c", pv && pv.h > 0 ? nf(pv.c * 3.6, 0) : "—", "км/ц"],
      ["Хамгийн ойр хотод", tmin(Math.min(...town.map((t) => t.T)))], ["Эргийн хамгийн их өндөр", nf(Math.max(...town.map((t) => t.A)), 1), "м"],
      ["Хамгийн бага нөөц хугацаа", Number.isFinite(Math.min(...warn.lead)) ? nf(Math.min(...warn.lead) / 60, 0) : "—", "мин"]],
    busy: () => wav >= 0,
    snap: () => pack({ seed: st.seed, probes: st.probes, towns: st.towns, b: st.b, done: st.done, mws: st.mws }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.probes = arrIn(s.probes, 30).filter((p) => p.length >= 2).map((p) => [num(p[0], 0, 12000, 0), num(p[1], 0, 400, 0)]);
      st.towns = arrIn(s.towns, 40).filter((r) => r.length >= 4).map((r) => [Math.round(num(r[0], 0, 3, 0)), num(r[1], 0, 1e4, 0), num(r[2], 0, 100, 0), num(r[3], 7, 9.3, 8)]);
      if (Array.isArray(s.b) && s.b.length === NB) st.b = s.b.map((q, n) => (Array.isArray(q) ? [Math.round(num(q[0], 0, TW - 1, 48)), Math.round(num(q[1], 0, TH - 1, 18 + 36 * n))] : [48, 18 + 36 * n]));
      st.done = s.done ? 1 : 0; st.mws = (Array.isArray(s.mws) ? s.mws : []).map((v) => num(v, 7, 9.3, 8)).slice(0, 10); wav = -1;
      X.plotSet(0, st.probes.map((p) => [p[0], +(p[1] * 3.6).toFixed(1)]).sort((a, b) => a[0] - b[0]));
      if (sd !== st.seed) { st.seed = sd; build(); } else compute(); frame();
    },
    dispose() { wgeo.dispose(); },
  };
};

GK.engine("gvol", M);
})();
