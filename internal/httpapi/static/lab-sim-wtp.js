/* surgalt.mn — лабораторийн хөдөлгүүр «wtp»: ус цэвэршүүлэх ба бохир ус цэвэрлэх технологи (их сургуулийн «Усан хангамж, ариутгах татуурга» хөтөлбөр).
   jar    — Коагуляцийн савны туршилт (jar test): 6 хутгууртай төхөөрөмж, 2 л-ийн дөрвөлжин сав; алюминийн сульфат / PAC / FeCl₃-ийн тунгийн цуваа;
            хурдан холилт → удаан холилт (флокулын өсөлт) → тунгаалт; G = √(P/μV), P = Nₚρn³D⁵; карбонатын тэнцвэрээр pH-ийн бууралт,
            шүлтлэгийн зарцуулалт; үлдэгдэл булингар — тунгийн муруй, оновчтой тун.
   filter — Хурдан элсэн / хос үетэй шүүлтүүрийн багана: Карман–Козенигийн цэвэр давхаргын даралтын алдагдал, 1-D шүүлтийн загвар
            (Ивс: ∂C/∂z = −λC, ∂σ/∂t = vλC), бохирдлоор даралт өсөх, булингар нэвтрэлт, мөчлөгийн урт, пьезометрийн самбар;
            угаалга: хамгийн бага шингэрүүлэх хурд (Эргун), давхаргын тэлэлт (Ричардсон–Заки).
   chlor  — Хлоржуулалт: аммиактай усны эргэлтийн цэгийн муруй (холбоот → эргэлтийн цэг → чөлөөт хлор), DPD колориметр;
            контакт савны трасерын туршилт (N сав цуваа, t₁₀, хаалтын коэффициент), C·t₁₀, Giardia/вирусийн инактиваци (US EPA SWTR),
            HOCl/OCl⁻ (pKa(T)), хлорын задрал, ТГМ (THM) тооцоо.
   bod    — БХХ₅ (SM 5210 B): шингэлэлт, үржүүлэгч, 20 °C инкубатор, DO мэдрэгч; БХХ = [(D₁−D₂) − (B₁−B₂)f]/P; L(1−e^(−kt)) муруй, нитрификац;
            ХХХ (SM 5220 B): дихроматын буцалгалт 2 ц, ферроинтой FAS титрлэлт ХХХ = (A−B)·N·8000/V; БХХ/ХХХ — биологийн задрал.
   asp    — Идэвхтэй лагийн байгууламжийн загвар: анхдагч тунгаагуур → агааржуулах сав (сарниулагч) → хоёрдогч тунгаагуур → RAS/WAS;
            Монодын тогтвортой горим (θc, θ, S₀, T), MLSS/MLVSS, F/M, лагийн гарц, хүчилтөрөгчийн хэрэгцээ, агаарын зарцуулалт (1350 м),
            нитрификац, SVI-ийн 30 минутын цилиндрийн туршилт (Дайггер), эх. БХХ — θc муруй.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм; тавцангийн гадаргуу y = 0. Кадр бүрд геометр/материал/текстур үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
// nf(v, d) — тоог тогтмол бутархайтай мөр болгоно («−» тэмдэгтэй); fx — хүснэгтийн нүдэнд
const nf = (v, d = 1) => (Number.isFinite(v) ? (+v).toFixed(d).replace("-", "−") : "—");
const fx = nf;
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gauss = (r) => { let u = 0; while (u === 0) u = r(); const v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
// hash(...) — параметрүүдээс давтагдах үр (seed): ижил нөхцөл → ижил хэмжилт
function hash(...a) { let h = 2166136261; for (const v of a) { const s = String(v); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } } return h >>> 0; }
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null, _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, _p = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null;
// seg(mesh, a, b) — суурь нь y=0, өндөр нь 1 цилиндрийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.y = len; m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
function ctex(cv) { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
// cplane(w, h, pxW, {alpha}) → {mesh, cv, ctx, W, H, tex, refresh()} — канвас бүхий хавтгай (+z тийш харна)
function cplane(w, h, W, o = {}) {
  const H = Math.round(W * h / w), cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d"), tex = ctex(cv);
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.alpha, depthWrite: !o.alpha }));
  if (o.alpha) mesh.renderOrder = 3;
  return { mesh, cv, ctx, W, H, tex, refresh() { tex.needsUpdate = true; } };
}
const FN = "Manrope, system-ui, sans-serif", MONO = "ui-monospace, Menlo, Consolas, monospace";
function tx(c, s, x, y, o = {}) { c.font = `${o.w || 600} ${o.s || 15}px ${o.m ? MONO : FN}`; c.fillStyle = o.c || "#e2e8f0"; c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillText(String(s), x, y); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// own — өөрийн (дундын биш) материал: өнгө, тунгалаг байдлыг кодоор өөрчилж болно
function own(X, hex, o = {}) {
  const tr = o.op != null && o.op < 1 || !!o.tr;
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0, transparent: tr, opacity: o.op ?? 1, depthWrite: !tr, side: o.side2 ? T.DoubleSide : T.FrontSide, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  return m;
}
// Шилэн/акрил хана — өөрийн тунгалаг материал (дундын glass-ийг өөрчлөхгүй)
const acryl = (X, op = 0.2, hex = "#e8f4fa") => { const m = own(X, hex, { r: 0.08, op, side2: true }); m.userData.glass = 1; return m; };
const glassMat = (X) => acryl(X, 0.25, "#ffffff");
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
// setCol(материал, "color"|"emissive", hex) — өнгө өөрчлөгдсөн үед л шинэчилнэ (кадр бүрд Color үүсгэхгүй)
const _cc = T ? new T.Color() : null;
function setCol(m, k, hex) { const u = m.userData; if (u["_" + k] === hex) return; u["_" + k] = hex; m[k].copy(_cc.set(hex).convertSRGBToLinear()); }
const h2r = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mixHex = (a, b, t) => { const A = h2r(a), B = h2r(b), k = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
function rampHex(st, x) { if (x <= st[0][0]) return st[0][1]; for (let i = 1; i < st.length; i++) if (x <= st[i][0]) return mixHex(st[i - 1][1], st[i][1], (x - st[i - 1][0]) / (st[i][0] - st[i - 1][0])); return st[st.length - 1][1]; }
// Усны физик шинж: динамик зуурамтгай чанар μ(T), Па·с; нягт ρ(T), кг/м³
const muW = (t) => 2.414e-5 * Math.pow(10, 247.8 / (t + 273.15 - 140));
const rhoW = (t) => 1000 * (1 - (t + 288.9414) / (508929.2 * (t + 68.12963)) * (t - 3.9863) ** 2);
// Хүчилтөрөгчийн ханалт (мг/л), цэвэр ус, далайн түвшинд (APHA) ба өндрийн засвар (УБ 1350 м ≈ 86.5 кПа)
const doSat0 = (t) => 14.652 - 0.41022 * t + 0.007991 * t * t - 0.000077774 * t * t * t;
const P_UB = 101.325 * Math.pow(1 - 2.25577e-5 * 1350, 5.25588);
const doSatUB = (t) => doSat0(t) * P_UB / 101.325;
// Хос тэнхлэг (бүтэн дэлгэцэн график): канваст муруй зурна
function miniPlot(c, x, y, w, h, ser, o = {}) {
  c.fillStyle = o.bg || "#0b1220"; c.fillRect(x, y, w, h);
  const xa = o.xr[0], xb = o.xr[1], ya = o.yr[0], yb = o.yr[1], X = (v) => x + 6 + (v - xa) / (xb - xa) * (w - 12), Y = (v) => y + h - 6 - (v - ya) / (yb - ya) * (h - 12);
  c.strokeStyle = "rgba(148,163,184,.25)"; c.lineWidth = 1; for (let i = 0; i <= 4; i++) { const yy = y + 6 + (h - 12) * i / 4; c.beginPath(); c.moveTo(x + 6, yy); c.lineTo(x + w - 6, yy); c.stroke(); }
  for (const s of ser) { if (!s.pts.length) continue; c.strokeStyle = s.c; c.lineWidth = s.lw || 2; c.beginPath(); s.pts.forEach(([a, b], i) => { const px = X(a), py = Y(clamp(b, ya, yb)); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); }
}

const MODES = {};

/* ======================= jar — коагуляцийн савны туршилт ======================= */
MODES.jar = (X) => {
  const NJ = 6, JZ = -0.35, BY = 0.55, JY = BY + 0.04, WH = 1.51, HS = 0.8; // суурийн өндөр, савны ёроол, 2 л-ийн түвшин (11.5 см дөрвөлжин)
  const JXS = Array.from({ length: NJ }, (_, i) => -4.25 + i * 1.7);
  // Коагулянт: k — оновчтой тунгийн коэффициент (бүтээгдэхүүнээр), a — шүлтлэгийн зарцуулалт (мг CaCO₃ / мг), pc±hw — pH-ийн оновчтой муж
  const CG = {
    alum: { n: "Alum — Al₂(SO₄)₃·14H₂O", sh: "Alum", k: 1.0, a: 0.505, pc: 6.6, hw: 0.55, tl: 0.70, ov: 0.35, c: "#2563eb", fl: "#d6cfb6" },
    pac: { n: "PAC — полиалюминийн хлорид (30 % Al₂O₃)", sh: "PAC", k: 0.52, a: 0.26, pc: 7.0, hw: 1.15, tl: 0.90, ov: 0.15, c: "#16a34a", fl: "#d2cdbd" },
    fecl3: { n: "FeCl₃ — төмрийн (III) хлорид", sh: "FeCl₃", k: 0.72, a: 0.925, pc: 6.5, hw: 1.3, tl: 0.80, ov: 0.30, c: "#d97706", fl: "#c08a4e" },
  };
  const CK = Object.keys(CG);
  const NP = 1.9, DP = 0.0762, VJ = 0.002; // хавтгай хутгуурын хүчний тоо, диаметр (3″), савны эзэлхүүн
  const gOf = (rpm, t) => { const n = rpm / 60; return Math.sqrt(NP * rhoW(t) * n * n * n * Math.pow(DP, 5) / (muW(t) * VJ)); };
  const pK1 = (t) => 6.58 - 0.0093 * t;
  function phAfter(ph0, alk0, dA, t) { // хаалттай карбонатын систем: HCO₃⁻ + H⁺ → H₂CO₃*
    const k = pK1(t), hc0 = Math.max(alk0, 0.5) / 50000, h2 = hc0 * Math.pow(10, k - ph0), ct = hc0 + h2;
    const at = (a) => { const hc = a / 50000, hh = Math.max(ct - hc, 1e-7); return k + Math.log10(hc / hh); };
    const a1 = alk0 - dA; if (a1 > 0.5) return at(a1);
    const p05 = at(0.5), H = Math.pow(10, -p05) + Math.max(0, 0.5 - a1) / 50000; return Math.max(2.8, -Math.log10(H));
  }
  const dOpt = (c, ntu) => CG[c].k * (6 + 3.2 * Math.pow(ntu, 0.55));
  // Флокулын чанар Q (0..1): тун, pH, температур, булингар, холилтын эрчмээс
  function quality(c, d, ph, t, ntu, gr, gt, g2) {
    const C = CG[c], r = d / Math.max(1e-6, dOpt(c, ntu));
    let ec = 1 - Math.exp(-Math.pow(r / 0.6, 2.5));
    if (r > 2) ec -= C.ov * clamp(r - 2, 0, 1.5) / 1.5 * (ph < C.pc - C.hw ? 1 : 0.35);
    const pf = Math.exp(-Math.pow(Math.max(0, Math.abs(ph - C.pc) - C.hw) / 0.45, 2));
    const tf = C.tl + (1 - C.tl) * clamp((t - 1) / 19, 0, 1), lf = 0.78 + 0.22 * clamp(ntu / 20, 0, 1);
    const ff = (1 - Math.exp(-gt / 1.2e4)) * (g2 > 60 ? clamp(1 - 0.006 * (g2 - 60), 0.55, 1) : 1), fr = 0.7 + 0.3 * clamp(gr / 250, 0, 1);
    return clamp(ec, 0, 1) * pf * tf * lf * ff * fr;
  }
  const ntuAt = (ntu0, q, tmin) => ntu0 * Math.pow(10, -2.05 * q * (1 - Math.exp(-tmin * q / 8))) + 0.25;
  const NTU_RAMP = [[0, "#d9eef6"], [2, "#d3e8ec"], [10, "#cfdcc9"], [40, "#c3b88f"], [150, "#a88d60"], [400, "#8d714c"]];

  /* ---- 3D: савны туршилтын төхөөрөмж ---- */
  const base = X.add(X.rbox(11.4, BY, 2.6, 0.08, "#e5e7eb", { r: 0.45 }), 0, 0, JZ);
  X.tag(base, "Гэрэлтүүлэгтэй суурь (савны доорх цагаан гэрэл флокулыг харагдуулна)");
  X.add(X.box(10.9, 0.03, 2.0, "#ffffff", { e: "#f8fafc", ei: 0.55 }), 0, BY - 0.01, JZ);
  [-5.55, 5.55].forEach((x) => X.add(X.rbox(0.4, 3.75, 0.55, 0.06, "#d1d5db", { r: 0.4 }), x, BY - 0.02, JZ - 0.6));
  const beam = X.add(X.rbox(11.7, 0.78, 1.05, 0.1, "#334155", { r: 0.45 }), 0, 3.5, JZ - 0.1);
  X.tag(beam, "Хутгуурын хөтлөгч: хурдыг (rpm) 6 хутгуурт зэрэг тохируулна");
  const scr = cplane(3.6, 0.56, 640); scr.mesh.position.set(0, 3.89, JZ + 0.43); X.g.add(scr.mesh);
  const fl = cplane(11.0, 0.4, 1320); fl.mesh.position.set(0, 0.28, JZ + 1.302); X.g.add(fl.mesh);
  const glassM = acryl(X, 0.18), sludgeM = own(X, "#e8e4d4", { r: 0.9 });
  const jarGeo = new T.CylinderGeometry(0.813, 0.813, 2.1, 4, 1, true); jarGeo.rotateY(Math.PI / 4); jarGeo.translate(0, 1.05, 0);
  const watGeo = new T.CylinderGeometry(0.79, 0.79, WH, 4, 1); watGeo.rotateY(Math.PI / 4); watGeo.translate(0, WH / 2, 0);
  const J = JXS.map((x, i) => {
    const gl = X.add(new T.Mesh(jarGeo, glassM), x, BY, JZ); gl.renderOrder = 2;
    X.add(X.box(1.15, 0.04, 1.15, glassM), x, BY, JZ);
    const wm = own(X, "#c3b88f", { r: 0.15, op: 0.7 }); const w = X.add(new T.Mesh(watGeo, wm), x, JY, JZ); w.renderOrder = 1;
    X.tag(w, `Сав ${i + 1}: 2 л түүхий ус`);
    const port = X.cyl(0.045, 0.045, 0.2, "#cbd5e1", { r: 0.3 }); port.rotation.x = Math.PI / 2; X.add(port, x, JY + 0.5, JZ + 0.66);
    const sl = X.add(X.box(1.12, 1, 1.12, sludgeM), x, JY, JZ); sl.scale.y = 0.001; sl.visible = false;
    const pg = new T.Group(); pg.position.set(x, 0, JZ); X.g.add(pg);
    const sh = X.cyl(0.032, 0.032, 2.55, "#cbd5e1", { m: 0.85, r: 0.25 }); sh.position.y = 0.98; pg.add(sh);
    const bl = X.box(0.762, 0.254, 0.025, "#94a3b8", { m: 0.7, r: 0.3 }); bl.position.y = 0.95; pg.add(bl);
    const hub = X.cyl(0.07, 0.07, 0.12, "#1f2937"); hub.position.y = 3.43; pg.add(hub);
    X.tag(bl, "Хавтгай хутгуур 76 × 25 мм");
    return { x, wm, sl, pg, d: 0, q: 0, ph: 0, alk: 0, ntu: 0, nt: 0, done: false };
  });
  // Флокул: 6 × 40 жижиг бөөм (нэг InstancedMesh)
  const NF = 54, flM = own(X, "#f1f3ee", { r: 0.8, op: 0.95 });
  const flk = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), flM, NJ * NF); flk.renderOrder = 2; X.g.add(flk);
  const FP = [];
  // Дозатор: 6 туршуурын хоолой (коагулянтын хэсэглэсэн уусмал) ба уусмалын лонх, pH метр, турбидиметр
  const rk = X.rack(NJ, { gap: 0.36 }); X.add(rk.g, 6.55, 0, 2.05);
  const tubes = rk.slots.map(([sx, sy, sz]) => { const v = X.vessel("tube", { r: 0.12, h: 1.05, color: "#f8fafc", level: 0.7, op: 0.6 }); X.add(v.g, 6.55 + sx, sy, 2.05 + sz); return v; });
  X.tag(rk.g, "Дозатор: сав тус бүрийн тунг 10 г/л уусмалаас хэмжиж бэлтгэсэн хоолойнууд — зэрэг юүлнэ");
  const bA = X.add(X.bottle({ label: "Alum 10 г/л", color: "#dbeafe", h: 1.2, r: 0.36 }), -6.95, 0, -1.75);
  const bP = X.add(X.bottle({ label: "PAC 10 г/л", color: "#dcfce7", h: 1.2, r: 0.36 }), -6.95, 0, -0.75);
  const bF = X.add(X.bottle({ label: "FeCl₃ 10 г/л", color: "#d97706", h: 1.2, r: 0.36 }), -7.1, 0, 0.25);
  X.tag(bA, "Алюминийн сульфатын нөөц уусмал 10 г/л (1 мл → 2 л-д 5 мг/л)"); X.tag(bP, "PAC нөөц уусмал 10 г/л"); X.tag(bF, "FeCl₃ нөөц уусмал 10 г/л");
  const tm = X.device({ w: 1.7, h: 0.95, d: 1.45, color: "#e2e8f0", screen: { w: 1.2, h: 0.42, y: 0.62, bg: "#06281d", fg: "#7dffb2", px: 300 } });
  X.add(tm.g, 6.75, 0, -0.95); X.tag(tm.g, "Нефелометр турбидиметр (ISO 7027, 860 нм, 90°)");
  const cell = X.add(X.cyl(0.1, 0.1, 0.5, glassMat(X), { seg: 16 }), 6.75, 0.95, -0.95); void cell;
  const phm = X.device({ w: 1.5, h: 0.85, d: 1.3, color: "#f1f5f9", screen: { w: 1.1, h: 0.38, y: 0.55, bg: "#0f172a", fg: "#93c5fd", px: 300 } });
  X.add(phm.g, -6.85, 0, 1.75); X.tag(phm.g, "pH метр (шилэн электрод, 3 цэгийн тохируулга)");
  // Дээжийн аяга (100 мл) ба түүнд дүрсэн шилэн электрод — сав тус бүрийн цоргоноос авсан дээжийн pH
  const smpB = X.vessel("beaker", { r: 0.3, h: 0.7, color: "#d8e4dc", level: 0.6, op: 0.55 }); X.add(smpB.g, -5.5, 0, 1.95); X.tag(smpB.g, "Дээжийн аяга — цоргоноос авсан тунгаасан ус");
  const probe = X.add(X.cyl(0.045, 0.045, 1.3, "#1f2937", { r: 0.4 }), -5.5, 0.06, 1.95); probe.rotation.z = 0.12; X.tag(probe, "Хосолсон шилэн pH электрод");
  X.wire([-5.66, 1.34, 1.95], [-6.35, 0.86, 1.45], "#111827", { sag: 0.25, r: 0.02 });
  X.label("Турбидиметр", [6.75, 1.55, -0.95]); X.label("pH метр", [-6.85, 1.15, 1.75]); X.label("Коагулянт 10 г/л", [-6.95, 2.25, -1.25]); X.label("Дозатор", [6.55, 0.05, 2.75]);

  /* ---- төлөв ---- */
  const DUR = { dose: 1.4, meas: 0.7 * NJ };
  const st = { s: "idle", ph: 0, tmin: 0, gr: 0, gt: 0, run: 0, fast: 1, qRef: false, c: "alum", seed: 1, ntu0: 40, alk0: 80, ph0: 7.6, t: 10, tsSet: 30, mi: -1, last: null, scrT: 0, scrDirty: true };
  let R = rng(1);
  const doses = () => J.map((_, i) => Math.max(0, +X.p.d0 + i * X.p.dd));
  function drawFront() {
    const c = fl.ctx, W = fl.W, H = fl.H; c.fillStyle = "#e5e7eb"; c.fillRect(0, 0, W, H);
    const ds = st.s === "idle" ? doses() : J.map((j) => j.d), cg = CG[st.s === "idle" ? X.p.coag : st.c];
    J.forEach((j, i) => { const cx = (j.x + 5.5) / 11 * W; rr(c, cx - 70, 6, 140, H - 12, 10); c.fillStyle = i === st.mi ? "#fde68a" : "#f8fafc"; c.fill();
      tx(c, `${i + 1} · ${nf(ds[i], ds[i] % 1 ? 1 : 0)} мг/л`, cx, H / 2, { s: 26, w: 800, c: "#0f172a", a: "center" }); });
    tx(c, cg.sh, 14, H / 2, { s: 22, w: 800, c: cg.c }); fl.refresh();
  }
  function drawScr() {
    const c = scr.ctx, W = scr.W, H = scr.H; c.fillStyle = "#06120e"; c.fillRect(0, 0, W, H);
    const rpm = st.s === "rapid" ? +X.p.rpm1 : st.s === "slow" ? +X.p.rpm2 : 0, g = rpm ? gOf(rpm, +X.p.temp) : 0;
    const ph = { idle: "БЭЛЭН", dose: "ТУНЛАЖ БАЙНА", rapid: "ХУРДАН ХОЛИЛТ", slow: "УДААН ХОЛИЛТ", settle: "ТУНГААЛТ", meas: "ХЭМЖИЛТ", done: "ДУУССАН" }[st.s];
    const mm = Math.floor(st.tmin), ss = Math.floor((st.tmin - mm) * 60);
    tx(c, ph, 16, 30, { s: 26, w: 800, c: "#fbbf24" });
    tx(c, `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`, W - 16, 30, { s: 30, w: 800, m: true, c: "#7dffb2", a: "right" });
    tx(c, `${rpm} rpm   G = ${nf(g, 0)} с⁻¹   Gt = ${nf(st.gt, 0)}`, 16, 74, { s: 24, w: 700, m: true, c: "#a7f3d0" });
    scr.refresh();
  }
  function seedFlocs() {
    FP.length = 0; const r = rng(77);
    for (let j = 0; j < NJ; j++) for (let k = 0; k < NF; k++) FP.push({ j, rad: 0.12 + Math.sqrt(r()) * 0.5, a: r() * TAU, y: 0.08 + r() * (WH - 0.16), y0: 0, s: 0, f: 0.6 + r() * 0.8, sp: r() * 6, bed: 0.01 + r() * 0.03, rot: r() * 6 });
    FP.forEach((p) => (p.y0 = p.y));
  }
  function updFlocs(dt) {
    const om = st.s === "rapid" ? X.p.rpm1 / 60 * TAU : st.s === "slow" ? X.p.rpm2 / 60 * TAU : 0;
    for (let i = 0; i < FP.length; i++) {
      const p = FP[i], j = J[p.j];
      let s = p.s;
      if (st.s === "slow") { const gro = 1 - Math.exp(-st.gt / 1.2e4); p.s = s = 0.068 * Math.sqrt(j.qf) * gro * p.f; }
      if (om > 0) { p.a += om * 0.3 * dt * (0.7 + 0.3 * p.f); p.y = p.y0 + Math.sin(p.a * 1.7 + p.sp) * 0.05; }
      else if (st.s === "settle" || st.s === "meas" || st.s === "done") {
        const v = (0.02 + 0.55 * j.qf * p.f) * (st.s === "settle" ? Math.max(0.2, +X.p.ts / 30) : 1) * (1.6 / 1.0);
        if (p.y > p.bed) p.y = Math.max(p.bed, p.y - v * dt * 0.45);
        p.a += 0.15 * dt * Math.max(0, p.y - p.bed);
      }
      if (s < 0.002 || st.s === "idle" || st.s === "dose" || st.s === "rapid") _m4.makeScale(0, 0, 0);
      else { const rx = clamp(p.rad, 0, 0.55); _p.set(j.x + Math.cos(p.a) * rx, JY + p.y, JZ + Math.sin(p.a) * rx); _e.set(p.rot, p.a, 0); _q.setFromEuler(_e); _s.set(s, s * 0.8, s); _m4.compose(_p, _q, _s); }
      flk.setMatrixAt(i, _m4);
    }
    flk.instanceMatrix.needsUpdate = true;
  }
  function waterLook(j, ntu) { const k = clamp(Math.log10(1 + ntu) / 2.5, 0, 1); setCol(j.wm, "color", rampHex(NTU_RAMP, ntu)); j.wm.opacity = 0.2 + 0.55 * k; }

  /* ---- туршилтын явц ---- */
  function start() {
    if (st.s !== "idle" && st.s !== "done") { // явагдаж байхад дахин дарвал — хугацааг хурдасгана (×4)
      if (st.fast === 1) { st.fast = 4; X.act("run", { n: "Хурдасгасан ×4", icon: "zap", on: true, disabled: true }); X.note("Туршилтыг 4 дахин хурдасгалаа"); }
      return; }
    st.c = X.p.coag; st.fast = 1; st.ntu0 = +X.p.ntu; st.alk0 = +X.p.alk; st.ph0 = +X.p.ph0; st.t = +X.p.temp; st.run++;
    st.seed = hash("jar", st.c, X.p.d0, X.p.dd, st.ntu0, st.alk0, st.ph0, st.t, X.p.rpm1, X.p.rpm2, X.p.ts); R = rng(st.seed);
    const ds = doses(); J.forEach((j, i) => { j.d = ds[i]; j.qf = 0; j.done = false; j.ntu = st.ntu0; j.sl.visible = false; j.sl.scale.y = 0.001;
      const dA = CG[st.c].a * j.d; j.alk = Math.max(0, st.alk0 - dA); j.ph = phAfter(st.ph0, st.alk0, dA, st.t); waterLook(j, st.ntu0); });
    tubes.forEach((v, i) => { v.setLevel(clamp(0.15 + ds[i] / 5 / 30, 0.1, 0.95)); v.setColor(st.c === "fecl3" ? "#e3a44f" : "#f1f5f9", 0.6); });
    setCol(flM, "color", CG[st.c].fl); setCol(sludgeM, "color", CG[st.c].fl);
    st.gt = 0; st.gr = 0; st.tmin = 0; st.mi = -1; seedFlocs(); go("dose"); X.result(null); X.step(0);
  }
  function go(s) { st.s = s; st.ph = 0; st.scrDirty = true; drawFront(); if (s === "settle") st.tsSet = +X.p.ts;
    if (s === "dose") X.act("run", { n: "Хурдасгах ×4", icon: "zap", on: false, disabled: false });
    if (s === "done" || s === "idle") { st.fast = 1; X.act("run", { n: "Туршилт эхлүүлэх", icon: "play", on: false, disabled: false }); } }
  function finishMeas() {
    const cg = CG[st.c], pts = [];
    let best = null;
    J.forEach((j) => { if (!best || j.nt < best.nt) best = j; });
    const thr = best.nt * 1.15 + 0.1, opt = J.find((j) => j.nt <= thr) || best;
    J.forEach((j) => pts.push([j.d, +j.nt.toFixed(2)]));
    X.plotSet(CK.indexOf(st.c), pts);
    st.last = { c: st.c, opt: opt.d, nt: opt.nt, ph: opt.ph, alk: opt.alk, best: best.d, ntu0: st.ntu0, edge: best === J[0] || best === J[NJ - 1] };
    const g1 = gOf(+X.p.rpm1, st.t), g2 = gOf(+X.p.rpm2, st.t);
    const kgd = opt.d * 1000 * 24 / 1000; // 1000 м³/ц станцад кг/хоног
    const alkLow = opt.alk < 20, edge = st.last.edge;
    X.result(`<b>${cg.n}</b>, түүхий ус ${nf(st.ntu0, 0)} NTU, шүлтлэг ${nf(st.alk0, 0)} мг/л CaCO₃, ${nf(st.t, 0)} °C. ` +
      `Оновчтой тун ≈ <b>${nf(opt.d, 0)} мг/л</b> (сав ${J.indexOf(opt) + 1}): тунгаасны дараа <b>${nf(opt.nt, 2)} NTU</b> (арилгалт ${nf(100 * (1 - opt.nt / st.ntu0), 1)} %), pH ${nf(st.ph0, 2)} → <b>${nf(opt.ph, 2)}</b>, шүлтлэг ${nf(opt.alk, 0)} мг/л үлдсэн. ` +
      `Хурдан холилт G = ${nf(g1, 0)} с⁻¹, удаан холилт G = ${nf(g2, 0)} с⁻¹ (Gt = ${nf(st.gt, 0)}). 1000 м³/ц станцад ≈ ${nf(kgd, 0)} кг/хоног бүтээгдэхүүн.` +
      (edge ? " <b>Хамгийн бага булингар цувааны захад байна — тунгийн мужийг шилжүүлж давтана.</b>" : " «Нарийвчлах» товчоор оновчтой тунг тойрсон жижиг алхамтай цуврал хийж болно.") +
      (alkLow ? " Үлдэгдэл шүлтлэг < 20 мг/л — ус тогтворгүй, шохой/сод нэмж шүлтлэгийг нөхнө." : "") +
      (st.t < 6 && st.c === "alum" ? " Хүйтэн усанд (< 6 °C) алюминийн сульфатын флокул удаан, сул үүсдэг — PAC эсвэл флокулянт (полиакриламид) туршина." : ""));
    X.step(4); X.step(5); if (new Set(X.rows.map((r) => r[1])).size >= 2) X.step(6);
    X.note("Хэмжилт дууслаа — график, хүснэгтийг үзнэ үү"); X.sync();
    if (st.qRef) { st.qRef = false; refine(); }
  }
  function refine() {
    if (!st.last) { X.note("Эхлээд нэг бүтэн туршилт хийнэ үү — оновчтой тунг тойруулж нарийвчилна"); return; }
    if (st.s !== "idle" && st.s !== "done") { st.qRef = true; X.note("Энэ цуврал дуусмагц оновчтой тунг тойруулсан шинэ цувралыг тохируулна"); return; }
    if (X.p.coag !== st.last.c) X.setParam("coag", st.last.c);
    const step = Math.max(1, Math.round(+X.p.dd / 2)), d0 = Math.max(0, Math.round(st.last.best - 2.5 * step));
    X.setParam("dd", Math.min(30, step)); X.setParam("d0", Math.min(80, d0)); drawFront();
    X.note(`Шинэ цуврал: ${d0} … ${d0 + 5 * step} мг/л (алхам ${step}) — «Туршилт эхлүүлэх»`);
  }

  const I = {
    title: "Коагуляцийн савны туршилт (jar test) — оновчтой тун, pH, G-утга",
    goal: "Түүхий усанд коагулянтын тунгийн цуврал нэмж, хурдан холилт → удаан холилт → тунгаалтын дараах <b>үлдэгдэл булингар</b>-ыг хэмжин <b>оновчтой тун</b>-г тодорхойлох; тунгаар <b>pH, шүлтлэг</b> буурахыг, хутгуурын хурднаас <b>G-утга, Gt</b>-г тооцох; алюминийн сульфат, PAC, FeCl₃-ийг харьцуулах (ASTM D2035).",
    kit: ["6 хутгууртай савны туршилтын төхөөрөмж (10–300 rpm, гэрэлтүүлэгтэй суурь)", "2 л-ийн дөрвөлжин сав (B-KER², 11.5 × 11.5 см, дээж авах цорготой) × 6", "Коагулянтын нөөц уусмал 10 г/л: Al₂(SO₄)₃·14H₂O, PAC, FeCl₃", "Дозаторын 6 хоолой, пипетк 1–10 мл", "Нефелометр турбидиметр (ISO 7027), pH метр", "Шүлтлэг тодорхойлох: 0.02 н H₂SO₄, метил улбар шар"],
    theory: "<p><b>Коагуляци.</b> Коллоид хэсгүүдийн (шавар, органик) сөрөг цэнэгийг Al³⁺/Fe³⁺-ийн гидролизийн бүтээгдэхүүн саармагжуулж (цэнэг саармагжуулалт), их тунд аморф Al(OH)₃/Fe(OH)₃-ийн тунадсанд хэсгүүд баригдана (sweep floc). Хэт их тунд цэнэг эсрэгээр солигдож дахин тогтворжино.</p>" +
      "<p><b>Шүлтлэгийн зарцуулалт:</b> Al₂(SO₄)₃·14H₂O + 6HCO₃⁻ → 2Al(OH)₃↓ + 3SO₄²⁻ + 6CO₂ + 14H₂O — 1 мг/л alum нь 0.50 мг/л (CaCO₃-аар) шүлтлэг зарцуулна; FeCl₃ — 0.92, PAC (суурилаг 70 %) — ≈ 0.26. pH-ийг хаалттай карбонатын системээр: pH = pK₁ + lg([HCO₃⁻]/[H₂CO₃*]), pK₁(T) ≈ 6.58 − 0.0093T.</p>" +
      "<p><b>Хурдны градиент</b> (Камп–Штейн): G = √(P/(μV)), P = Nₚ·ρ·n³·D⁵ (Nₚ ≈ 1.9 хавтгай хутгуур, D = 76 мм, V = 2 л). Хүйтэн усанд μ өсөж G буурна (1 °C-д μ = 1.73 мПа·с, 20 °C-д 1.00). Хурдан холилт G ≈ 300–1000 с⁻¹, 30–60 с; флокуляц G ≈ 20–60 с⁻¹, Gt ≈ 2·10⁴–10⁵.</p>" +
      "<p><b>Үнэлгээ.</b> Үлдэгдэл булингар — тунгийн муруйн хамгийн бага цэгийн ойролцоох хамгийн бага тун = оновчтой тун. Тунгаасны дараах зорилт ≤ 2 NTU (шүүлтүүрийн дараа ≤ 0.3–1 NTU). Станцын тун, кг/хоног = D (мг/л) × Q (м³/хоног) / 1000.</p>",
    safety: "Коагулянтын уусмал хүчиллэг (alum pH ≈ 3.5, FeCl₃ pH < 2) — нүдний шил, бээлий; FeCl₃ металл, арьсыг идэнэ. Хутгуур ажиллаж байхад савнаас дээж авахгүй, хутгуурт гар хүргэхгүй. Асгарсан уусмалыг усаар шингэлж арчина.",
    steps: ["Түүхий усны булингар, pH, шүлтлэг, температурыг хэмжиж, коагулянт ба тунгийн цувааг сонгоно.", "6 саванд 2 л ус хийж, дозаторын хоолойноос тунг зэрэг юүлнэ («Туршилт эхлүүлэх»).", "Хурдан холилт 1 мин (G ≈ 200–500 с⁻¹) — коагулянт жигд тарна.", "Удаан холилт 20 мин (G ≈ 20–50 с⁻¹) — флокул томорно; хэмжээ, хэлбэрийг ажиглана.", "Тунгаалтын дараа цоргоноос дээж авч булингар, pH-ийг хэмжинэ.", "Үлдэгдэл булингар — тунгийн муруйгаас оновчтой тунг тодорхойлж, станцын тунг тооцно.", "Өөр коагулянтаар (PAC, FeCl₃) эсвэл хүйтэн усаар давтаж харьцуулна."],
    params: [
      { k: "coag", n: "Коагулянт", opts: CK.map((k) => [k, CG[k].n]), v: "alum" },
      { k: "d0", n: "Эхний савны тун", u: "мг/л", min: 0, max: 80, step: 1, v: 10 },
      { k: "dd", n: "Тунгийн алхам", u: "мг/л", min: 1, max: 30, step: 1, v: 10 },
      { k: "ntu", n: "Түүхий усны булингар", u: "NTU", min: 5, max: 300, step: 1, v: 40 },
      { k: "alk", n: "Шүлтлэг", u: "мг/л CaCO₃", min: 15, max: 250, step: 1, v: 80 },
      { k: "ph0", n: "Түүхий усны pH", min: 6.5, max: 8.6, step: 0.05, v: 7.6 },
      { k: "temp", n: "Усны температур", u: "°C", min: 1, max: 25, step: 0.5, v: 10 },
      { k: "rpm1", n: "Хурдан холилт", u: "rpm", min: 100, max: 300, step: 10, v: 200 },
      { k: "rpm2", n: "Удаан холилт", u: "rpm", min: 15, max: 80, step: 1, v: 35 },
      { k: "ts", n: "Тунгаалтын хугацаа", u: "мин", min: 5, max: 45, step: 1, v: 30 },
    ],
    actions: [{ k: "run", n: "Туршилт эхлүүлэх", icon: "play", pri: true }, { k: "ref", n: "Нарийвчлах", icon: "search" }],
    chart: { x: "Коагулянтын тун, мг/л", y: "Тунгаасан усны булингар, NTU", type: "both", series: CK.map((k) => ({ n: CG[k].sh, c: CG[k].c })), yr: [0, null], lines: [{ y: 2, n: "зорилт 2 NTU", c: "#e11d48" }] },
    cols: ["Сав", "Коагулянт", "Тун, мг/л", "Уусмал, мл", "pH", "Шүлтлэг, мг/л", "Булингар, NTU", "Арилгалт, %"],
    view: { pos: [0.2, 6.9, 17.6], target: [0, 1.55, 0] },
    reset() {
      X.clearRows(); X.result(null); X.plotClear(); st.last = null; st.tmin = 0; st.gt = 0; st.mi = -1; st.qRef = false; go("idle");
      J.forEach((j) => { j.d = 0; j.qf = 0; j.ntu = +X.p.ntu; j.sl.visible = false; waterLook(j, +X.p.ntu); });
      tubes.forEach((v, i) => v.setLevel(clamp(0.15 + doses()[i] / 5 / 30, 0.1, 0.95)));
      seedFlocs(); updFlocs(0); drawFront(); drawScr();
      setL(tm.scr, "— NTU"); setL(phm.scr, `pH ${nf(+X.p.ph0, 2)}`);
    },
    onParam(k) {
      if (st.s === "idle" || st.s === "done") {
        if (k === "ntu") J.forEach((j) => waterLook(j, +X.p.ntu));
        if (k === "ph0") setL(phm.scr, `pH ${nf(+X.p.ph0, 2)}`);
        if (k === "d0" || k === "dd" || k === "coag") tubes.forEach((v, i) => v.setLevel(clamp(0.15 + doses()[i] / 5 / 30, 0.1, 0.95)));
        drawFront(); X.step(0);
      } else if (k === "rpm1" || k === "rpm2") st.scrDirty = true;
      else if (k !== "ts") X.note("Энэ параметр дараагийн туршилтад үйлчилнэ");
    },
    onAction(k) { if (k === "run") start(); else if (k === "ref") refine(); },
    tick(dt0, t) {
      const dt = dt0 * st.fast; // фазын явц (хурдасгалтай); хутгуурын эргэлт бодит dt0-оор
      st.ph += dt;
      if (st.s === "dose") { const k = clamp(st.ph / DUR.dose, 0, 1); tubes.forEach((v) => v.setLevel(Math.max(0, v.level - dt * 0.9))); if (k >= 1) { tubes.forEach((v) => v.setLevel(0)); go("rapid"); X.step(1); } }
      else if (st.s === "rapid") { const dm = dt * 0.4; st.tmin += dm; const g = gOf(+X.p.rpm1, st.t); st.gr = st.gr ? lerp(st.gr, g, 0.5) : g;
        if (st.tmin >= 1) { st.tmin = 1; go("slow"); X.step(2); } }
      else if (st.s === "slow") { const dm = dt * 1.6667; st.tmin += dm; const g2 = gOf(+X.p.rpm2, st.t); st.gt += g2 * dm * 60; st.g2 = g2;
        J.forEach((j) => { j.qf = quality(st.c, j.d, j.ph, st.t, st.ntu0, st.gr, st.gt, g2); });
        if (st.tmin >= 21) { st.tmin = 21; go("settle"); X.step(3); } }
      else if (st.s === "settle") { const dm = dt * st.tsSet / 12, tt = st.tmin - 21 + dm; st.tmin += dm;
        J.forEach((j) => { j.ntu = ntuAt(st.ntu0, j.qf, Math.min(tt, st.tsSet)); waterLook(j, j.ntu); const h = 0.004 + 0.05 * (1 - j.ntu / st.ntu0) * Math.sqrt(st.ntu0 / 100) * clamp(tt / st.tsSet, 0, 1); j.sl.visible = h > 0.006; j.sl.scale.y = h; });
        if (tt >= st.tsSet) { st.tmin = 21 + st.tsSet; go("meas"); st.mi = -1; } }
      else if (st.s === "meas") { const i = Math.floor(st.ph / 0.7);
        if (i !== st.mi && i < NJ) { st.mi = i; const j = J[i], cg = CG[st.c];
          j.nt = Math.max(0.12, j.ntu * (1 + 0.035 * gauss(R))); const php = j.ph + 0.02 * gauss(R);
          setL(tm.scr, `${nf(j.nt, j.nt < 10 ? 2 : 1)} NTU`); setL(phm.scr, `pH ${nf(php, 2)}`);
          X.row([String(i + 1), cg.sh, nf(j.d, j.d % 1 ? 1 : 0), nf(j.d / 5, 1), nf(php, 2), nf(j.alk, 0), nf(j.nt, 2), nf(100 * (1 - j.nt / st.ntu0), 1)]);
          drawFront(); X.step(4); }
        if (st.ph >= DUR.meas) { st.mi = -1; go("done"); finishMeas(); } }
      const om = st.s === "rapid" ? X.p.rpm1 / 60 * TAU : st.s === "slow" ? X.p.rpm2 / 60 * TAU : 0;
      J.forEach((j) => { j.pg.rotation.y += om * dt0; });
      updFlocs(dt);
      st.scrT += dt0; if (st.scrDirty || (st.s !== "idle" && st.s !== "done" && st.scrT > 0.25)) { st.scrT = 0; st.scrDirty = false; drawScr(); }
      void t;
    },
    read() {
      const tt = +X.p.temp, r = [["Төлөв", { idle: "бэлэн", dose: "тунлаж байна", rapid: "хурдан холилт", slow: "удаан холилт", settle: "тунгаалт", meas: "хэмжилт", done: "дууссан" }[st.s]],
        ["Хугацаа", `${nf(st.tmin, 1)} мин`], ["G (хурдан / удаан)", `${nf(gOf(+X.p.rpm1, tt), 0)} / ${nf(gOf(+X.p.rpm2, tt), 0)}`, "с⁻¹"], ["Gt", nf(st.gt, 0)], ["μ усны", nf(muW(tt) * 1000, 3), "мПа·с"]];
      if (st.s === "settle" || st.s === "meas" || st.s === "done") r.push(["Булингар 1…6", J.map((j) => nf(j.ntu, j.ntu < 10 ? 1 : 0)).join(" · "), "NTU"]);
      if (st.s !== "idle") r.push(["pH 1…6", J.map((j) => nf(j.ph, 2)).join(" · ")]);
      if (st.last) r.push(["Оновчтой тун", nf(st.last.opt, 0), "мг/л"], ["Хамгийн бага булингар", nf(st.last.nt, 2), "NTU"]);
      return r;
    },
    busy: () => st.s !== "idle" && st.s !== "done",
    snap: () => ({ s: st.s, ph: +st.ph.toFixed(2), tm: +st.tmin.toFixed(2), gt: Math.round(st.gt) }),
    load(s) {
      if (!s || typeof s.s !== "string") return;
      if (s.s !== "idle" && st.s === "idle") start();
      if (["idle", "dose", "rapid", "slow", "settle", "meas", "done"].includes(s.s)) { st.s = s.s; st.ph = clamp(+s.ph || 0, 0, 10); st.tmin = clamp(+s.tm || 0, 0, 70); st.gt = Math.max(0, +s.gt || 0); st.scrDirty = true; if (st.s === "settle") st.tsSet = +X.p.ts; }
    },
    dispose() { [scr.tex, fl.tex].forEach((t) => t.dispose()); jarGeo.dispose(); watGeo.dispose(); },
  };
  return I;
};

/* ======================= filter — хурдан элсэн / хос үетэй шүүлтүүр ======================= */
MODES.filter = (X) => {
  const G = 9.81, SC = 5, CX = -1.5, CZ = -0.6, RC = 0.6, YB = 1.65, YW = 10.3, YTR = 9.45, HMAX = 2.0, CLIM = 0.3, NC = 28, VF = 4.0e-5, SSK = 1.4;
  // SC — босоо масштаб (дм/м, 1:2 загвар), YB — тулгуур хайргын дээд, YW — шүүх үеийн усны түвшин, YTR — угаалгын ховил
  const MED = {
    sand: { n: "Кварцын элс", c: "#d9c193", eps: 0.42, phi: 0.85, rs: 2650, su: 0.24, l0: 9.0 },
    anth: { n: "Антрацит", c: "#2a2a2e", eps: 0.50, phi: 0.70, rs: 1600, su: 0.30, l0: 9.0 },
  };
  /* ---- физик ---- */
  // Ширхэгийн тунах хурд (Cd = 24/Re + 3/√Re + 0.34, давталт), хэлбэрийн засвар φ
  function vSettle(d, rs, phi, t) { const mu = muW(t), rho = rhoW(t); let v = 0.1; for (let i = 0; i < 40; i++) { const re = Math.max(1e-6, rho * v * d / mu), cd = 24 / re + 3 / Math.sqrt(re) + 0.34; v = Math.sqrt(4 * G * (rs - rho) * d / (3 * cd * rho)); } return v * phi; }
  const nRZ = (re) => { const a = Math.pow(Math.max(re, 1e-6), 0.9); return (5.1 + 0.27 * a) / (1 + 0.1 * a); }; // Гарсайд–Ал-Дибуни
  // Карман–Козени (Эргун) — нэгж зузааны даралтын алдагдал, м/м
  const hGrad = (eps, d, phi, v, mu, rho) => 150 * mu * v * (1 - eps) ** 2 / (rho * G * phi * phi * d * d * eps ** 3) + 1.75 * v * v * (1 - eps) / (G * phi * d * eps ** 3);
  let LY = [], N = 0, dz, eps0, sig, lam0, su, dd, ph, lay; // нүд бүрийн өгөгдөл (дээрээс доош)
  function buildBed() {
    const ds = +X.p.d / 1000, dual = X.p.media === "dual";
    LY = dual ? [{ k: "anth", L: 0.5, d: ds * 2.0 }, { k: "sand", L: 0.3, d: ds }] : [{ k: "sand", L: 0.7, d: ds }];
    LY.forEach((l) => Object.assign(l, MED[l.k], { exp: 1 }));
    N = LY.length * NC; dz = new Float64Array(N); eps0 = new Float64Array(N); sig = new Float64Array(N); lam0 = new Float64Array(N); su = new Float64Array(N); dd = new Float64Array(N); ph = new Float64Array(N); lay = new Uint8Array(N);
    let i = 0; LY.forEach((l, li) => { for (let k = 0; k < NC; k++, i++) { dz[i] = l.L / NC; eps0[i] = l.eps; su[i] = l.su; dd[i] = l.d; ph[i] = l.phi; lay[i] = li; } });
  }
  const Ltot = () => LY.reduce((a, l) => a + l.L, 0);
  const Cprof = new Float64Array(64), Hcum = new Float64Array(64);
  // Нэг агшны төлөв: C(z), h(z)
  function profile(v, cin, t) {
    const vs = v / 3600, mu = muW(t), rho = rhoW(t), mf = Math.sqrt(1.0e-3 / mu);
    let C = cin, H = 0; Cprof[0] = C; Hcum[0] = 0;
    for (let i = 0; i < N; i++) {
      const s = sig[i], e = Math.max(0.05, eps0[i] - s);
      const l0 = MED[LY[lay[i]].k].l0 * Math.pow(0.8e-3 * (LY[lay[i]].k === "anth" ? 2 : 1) / dd[i], 1.2) * Math.pow(10 / Math.max(2, v), 0.6) * mf * (LY[lay[i]].k === "anth" ? 0.8 : 1);
      const lam = l0 * (1 + 12 * s) * Math.pow(Math.max(0, 1 - s / su[i]), 2);
      lam0[i] = lam; C *= Math.exp(-lam * dz[i]); Cprof[i + 1] = C;
      H += hGrad(e, dd[i], ph[i], vs, mu, rho) * dz[i]; Hcum[i + 1] = H;
    }
    return { cout: C, h: H };
  }
  function stepBed(dtH, v, cin, t) { // ∂σ/∂t = v·(C_i − C_{i+1})/Δz · SS·V_f
    profile(v, cin, t);
    for (let i = 0; i < N; i++) { const ds = v * (Cprof[i] - Cprof[i + 1]) * SSK * VF / dz[i] * dtH; sig[i] = Math.min(su[i] * 0.995, sig[i] + ds); }
  }
  // Угаалга: Ричардсон–Заки
  function bwLayer(l, vb, t) {
    const mu = muW(t), rho = rhoW(t), vs = vSettle(l.d, l.rs, l.phi, t), re = rho * vs * l.d / mu, n = nRZ(re);
    const vmf = vs * Math.pow(l.eps, n), ee = vb / 3600 > vmf ? Math.min(0.92, Math.pow(vb / 3600 / vs, 1 / n)) : l.eps;
    const E = (1 - l.eps) / (1 - ee), hf = l.L * (1 - l.eps) * (l.rs - rho) / rho;
    return { vs, n, vmf, ee, E, hf, re };
  }
  function bwAll(vb, t) { let hf = 0, Le = 0, L0 = 0, vmf = 0; const out = LY.map((l) => { const r = bwLayer(l, vb, t); hf += vb / 3600 > r.vmf ? r.hf : r.hf * vb / 3600 / r.vmf; Le += l.L * r.E; L0 += l.L; vmf = Math.max(vmf, r.vmf); return r; }); return { lay: out, hf, E: Le / L0, vmf, Le }; }

  /* ---- 3D ---- */
  const pipe = (pts, r, c) => { const m = X.tube(pts, r, c, { r: 0.35 }); X.g.add(m); return m; };
  X.add(X.rbox(1.9, 0.4, 1.9, 0.06, "#475569", { r: 0.6 }), CX, 0, CZ);
  const colM = acryl(X, 0.16, "#eaf6fb");
  const colMesh = X.add(X.cyl(RC + 0.04, RC + 0.04, 10.55, colM, { open: true, seg: 36 }), CX, 0.4, CZ); colMesh.renderOrder = 2;
  X.tag(colMesh, "Шүүлтүүрийн багана (акрил Ø240 мм, загвар 1:2)");
  [0.4, 10.85].forEach((y) => X.add(X.cyl(RC + 0.16, RC + 0.16, 0.1, "#64748b", { m: 0.5, r: 0.4 }), CX, y, CZ));
  X.add(X.cyl(RC, RC, 0.04, "#94a3b8", { m: 0.6 }), CX, 0.88, CZ); // хушуут хавтан
  const grv = X.add(X.cyl(RC - 0.01, RC - 0.01, YB - 0.92, "#8b8680", { r: 0.95, flat: true, seg: 28 }), CX, 0.92, CZ); X.tag(grv, "Тулгуур хайрга 2–25 мм (0.15 м)");
  // Шүүх материалын давхарга: канвас текстур (ширхэг + тунадас σ)
  const mk = (hex) => {
    const cv = document.createElement("canvas"); cv.width = 64; cv.height = 128; const base = document.createElement("canvas"); base.width = 64; base.height = 128;
    const b = base.getContext("2d"), r = rng(hash(hex)); b.fillStyle = hex; b.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 900; i++) { const v = r(); b.fillStyle = v < 0.5 ? "rgba(0,0,0,.18)" : "rgba(255,255,255,.22)"; b.fillRect(r() * 64, r() * 128, 1 + r() * 1.6, 1 + r() * 1.6); }
    const tex = ctex(cv); tex.wrapS = T.RepeatWrapping; tex.repeat.set(3, 1);
    const m = new T.MeshStandardMaterial({ map: tex, roughness: 0.95 });
    const geo = new T.CylinderGeometry(RC - 0.01, RC - 0.01, 1, 36, 1); geo.translate(0, 0.5, 0);
    const mesh = new T.Mesh(geo, m); X.g.add(mesh); mesh.position.set(CX, YB, CZ);
    return { mesh, cv, ctx: cv.getContext("2d"), base, tex };
  };
  const mSand = mk("#d9c193"), mAnth = mk("#2a2a2e");
  X.tag(mSand.mesh, "Кварцын элс (ρ = 2650 кг/м³, ε₀ = 0.42)"); X.tag(mAnth.mesh, "Антрацит (ρ = 1600 кг/м³, ε₀ = 0.50)");
  const watM = own(X, "#cfe7ef", { r: 0.1, op: 0.35 }), wat = X.add(new T.Mesh(new T.CylinderGeometry(RC - 0.015, RC - 0.015, 1, 32, 1).translate(0, 0.5, 0), watM), CX, YB, CZ); wat.renderOrder = 1;
  // Угаалгын ховил ба гадагшлах хоолой
  X.add(X.box(0.9, 0.08, 0.3, "#94a3b8", { m: 0.5 }), CX, YTR - 0.08, CZ);
  [-1, 1].forEach((s) => X.add(X.box(0.04, 0.3, 0.3, "#94a3b8", { m: 0.5 }), CX + s * 0.43, YTR - 0.08, CZ));
  const trP = X.cyl(0.07, 0.07, 1.0, "#64748b", { m: 0.5 }); trP.rotation.z = Math.PI / 2; X.add(trP, CX - RC - 0.45, YTR, CZ);
  X.add(X.cyl(0.07, 0.07, YTR, "#64748b", { m: 0.5 }), CX - RC - 0.95, 0, CZ); X.tag(trP, "Угаалгын усны ховил → бохир усны шугам");
  // Баганы тулгуур (босоо шон, хавчаар)
  X.add(X.cyl(0.07, 0.07, 11.4, "#c7ccd4", { m: 0.85, r: 0.25 }), CX, 0, CZ - 1.05);
  X.add(X.rbox(0.9, 0.12, 0.9, 0.04, "#334155"), CX, 0, CZ - 1.05);
  [3.0, 8.0].forEach((y) => { X.add(X.box(0.12, 0.14, 0.45, "#475569", { m: 0.5 }), CX, y, CZ - 0.8); X.add(MMtorus(RC + 0.06), CX, y + 0.07, CZ); });
  function MMtorus(r) { const m = new T.Mesh(new T.TorusGeometry(r, 0.035, 8, 40), X.mat("#475569", { m: 0.5 })); m.rotation.x = Math.PI / 2; return m; }
  // Пьезометрийн самбар
  const BX = 2.6, BZ = -1.35, NT = 8, TG = 0.36, bw = NT * TG + 0.5;
  X.add(X.rbox(bw, 11.4, 0.12, 0.04, "#f8fafc", { r: 0.7 }), BX, 0.25, BZ);
  [-1, 1].forEach((s) => X.add(X.box(0.2, 0.25, 0.9, "#475569"), BX + s * (bw / 2 - 0.2), 0, BZ));
  const sb = cplane(bw - 0.1, 11.2, 256); sb.mesh.position.set(BX, 0.35 + 5.6, BZ + 0.065); X.g.add(sb.mesh);
  { const c = sb.ctx, W = sb.W, H = sb.H, py = (y) => H - (y - 0.35) / 11.2 * H; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
    for (let hm = 0; hm <= 2.0001; hm += 0.1) { const y = py(YW - hm * SC), maj = Math.abs(hm * 10 % 5) < 1e-6; c.strokeStyle = maj ? "#334155" : "#94a3b8"; c.lineWidth = maj ? 2 : 1; c.beginPath(); c.moveTo(0, y); c.lineTo(maj ? 18 : 10, y); c.stroke(); if (maj) tx(c, nf(hm, 1), 21, y, { s: 11, w: 800, c: "#334155" }); }
    tx(c, "h, м", 4, py(YW) - 14, { s: 11, w: 800, c: "#0f172a" }); c.strokeStyle = "#0ea5e9"; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(0, py(YW)); c.lineTo(W, py(YW)); c.stroke(); c.setLineDash([]); sb.refresh(); }
  const tubeM = own(X, "#3b82f6", { r: 0.2, op: 0.85 }), TUB = [];
  for (let i = 0; i < NT; i++) {
    const x = BX - (NT - 1) * TG / 2 + i * TG;
    const gt = X.add(X.cyl(0.055, 0.055, 11.0, glassMat(X), { open: true, seg: 12 }), x, 0.4, BZ + 0.15); gt.renderOrder = 2;
    const wc = X.add(new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1, 10).translate(0, 0.5, 0), tubeM), x, 0.4, BZ + 0.15); wc.renderOrder = 1;
    TUB.push({ x, wc, f: 0, y: 0 });
  }
  X.tag(sb.mesh, "Пьезометрийн самбар: давхаргын гүний даралтын шугам (Линдквистийн диаграм)");
  const tapLines = []; // хоолой: баганын хананаас самбарын хоолойн ёроол хүртэл (давхарга солигдоход шинэчилнэ)
  function tapsY() { const Lv = Ltot() * SC, ys = [YB + Lv + 1.6]; [0, 0.1, 0.2, 0.35, 0.5, 0.75, 1.0].forEach((f) => ys.push(YB + Lv * (1 - f))); return ys; }
  function buildTaps() {
    tapLines.forEach((m) => { X.g.remove(m); m.geometry.dispose(); }); tapLines.length = 0;
    tapsY().forEach((y, i) => { const t = TUB[i], a = [CX + RC + 0.05, y, CZ + 0.1], b = [t.x, 0.42, BZ + 0.15];
      const m = X.tube([a, [a[0] + 0.5, y - 0.1, a[2]], [lerp(a[0], b[0], 0.6), Math.min(y, 1.4) * 0.5 + 0.2, lerp(a[2], b[2], 0.5) + 0.35], [b[0], 0.18, b[2] + 0.25], b], 0.022, "#93c5fd", { r: 0.3 }); X.g.add(m); tapLines.push(m); });
  }
  // Түүхий (тунгаасан) усны сав, насос, ротаметр, хоолой
  const TX = -6.3, TZ = -0.9;
  const tk = X.add(X.cyl(1.05, 1.05, 2.6, acryl(X, 0.2), { open: true, seg: 32 }), TX, 0, TZ); tk.renderOrder = 2;
  const tkW = X.add(X.cyl(1.0, 1.0, 2.2, own(X, "#cbbf98", { r: 0.2, op: 0.55 }), { seg: 32 }), TX, 0.02, TZ); tkW.renderOrder = 1;
  X.tag(tkW, "Тунгаасан ус (коагуляци, тунгаалтын дараах)");
  const pump = X.add(X.rbox(1.0, 0.7, 0.7, 0.08, "#1d4ed8", { r: 0.4, m: 0.3 }), -4.75, 0, 0.75); X.tag(pump, "Тогтмол урсгалын насос");
  const mot = X.cyl(0.25, 0.25, 0.5, "#94a3b8", { m: 0.7 }); mot.rotation.z = Math.PI / 2; X.add(mot, -4.0, 0.35, 0.75);
  pipe([[TX + 0.6, 0.25, TZ + 0.85], [TX + 0.6, 0.12, 0.75], [-5.25, 0.35, 0.75]], 0.06, "#2563eb");
  const RX = -3.55, RZ = -0.6;
  const rot = X.add(X.cyl(0.13, 0.13, 3.0, glassMat(X), { open: true, seg: 14 }), RX, 1.0, RZ); rot.renderOrder = 2;
  X.add(X.cyl(0.18, 0.18, 0.15, "#334155", { m: 0.5 }), RX, 0.86, RZ); X.add(X.cyl(0.18, 0.18, 0.15, "#334155", { m: 0.5 }), RX, 4.0, RZ);
  const flt = X.add(X.cyl(0.11, 0.03, 0.16, "#ef4444", { m: 0.3 }), RX, 1.2, RZ); X.tag(rot, "Ротаметр — шүүлтийн хурд v = Q/A");
  pipe([[-4.75, 0.7, 0.75], [-4.75, 0.75, 0.1], [RX, 0.55, RZ], [RX, 0.86, RZ]], 0.06, "#2563eb");
  X.add(X.cyl(0.06, 0.06, 7.4, "#2563eb", { m: 0.3 }), RX, 4.15, RZ);
  X.add(X.cyl(0.07, 0.07, 11.7, "#c7ccd4", { m: 0.85, r: 0.25 }), RX - 0.35, 0, RZ - 0.3); X.add(X.rbox(0.7, 0.1, 0.7, 0.03, "#334155"), RX - 0.35, 0, RZ - 0.3);
  [2.5, 6.0, 9.5].forEach((y) => X.add(X.box(0.4, 0.1, 0.1, "#475569"), RX - 0.18, y, RZ - 0.15));
  pipe([[RX, 11.5, RZ], [RX, 11.65, RZ], [lerp(RX, CX, 0.5), 11.65, CZ], [CX, 11.6, CZ], [CX, 11.05, CZ]], 0.06, "#2563eb");
  // Шүүсэн ус: доод камераас → тохируулагч хавхлага → турбидиметр
  pipe([[CX, 0.62, CZ + RC], [CX, 0.3, CZ + 1.3], [CX + 1.0, 0.1, 1.55], [4.8, 0.1, 1.55], [5.55, 0.35, 1.3]], 0.06, "#0ea5e9");
  const vlv = X.add(X.cyl(0.14, 0.14, 0.3, "#b91c1c", { m: 0.4 }), 1.2, 0.0, 1.55); X.tag(vlv, "Урсгал тохируулагч хавхлага (тогтмол хурдтай шүүлт)");
  const tb = X.device({ w: 1.8, h: 1.1, d: 1.4, color: "#e2e8f0", screen: { w: 1.4, h: 0.5, y: 0.72, bg: "#06281d", fg: "#7dffb2", px: 320 } });
  X.add(tb.g, 6.45, 0, 1.05); X.tag(tb.g, "Онлайн турбидиметр (шүүсэн ус)");
  // Угаалгын насос: цэвэр усны савнаас доод камер руу
  const bwp = X.add(X.rbox(1.1, 0.8, 0.8, 0.08, "#0f766e", { r: 0.4, m: 0.3 }), 6.2, 0, -2.3); X.tag(bwp, "Угаалгын насос (доороос дээш урсгал)");
  pipe([[5.65, 0.35, -2.3], [3.0, 0.1, -2.5], [CX + 0.45, 0.22, -2.4], [CX + 0.35, 0.3, -1.3], [CX, 0.55, CZ - RC - 0.05]], 0.06, "#0d9488");
  X.label("Пьезометр", [BX, 11.75, BZ]); X.label("Ротаметр", [RX + 0.1, 4.35, RZ + 0.2]); X.label("Турбидиметр", [6.45, 1.75, 1.05]); X.label("Тунгаасан ус", [TX, 2.75, TZ]);
  const lbA = X.label("Антрацит", [CX - RC - 0.15, 4, CZ + 0.3]), lbS = X.label("Элс", [CX - RC - 0.15, 3, CZ + 0.3]), lbG = X.label("Хайрга", [CX - RC - 0.15, 1.05, CZ + 0.3]);
  const lbBig = X.label("", [CX + 0.15, 12.05, CZ], { cls: "big" });

  /* ---- төлөв ---- */
  const st = { run: false, end: null, t: 0, acc: 0, rec: 0, data: [], bwPts: [], bw: 0, bwRes: null, h0: 0, cout: 0, h: 0, set: 0, R: rng(5), dirtyTex: true, texT: 0, ws: YW, expV: [1, 1], cw: 0 };
  const lastOut = { c: 0, h: 0 };
  function paintMedia() {
    const dual = LY.length === 2;
    const paint = (m, li) => { const c = m.ctx; c.drawImage(m.base, 0, 0); const i0 = li * NC; for (let k = 0; k < NC; k++) { const s = sig[i0 + k] / su[i0 + k]; if (s < 0.01) continue; c.fillStyle = `rgba(92,64,28,${Math.min(0.92, 0.1 + s * 1.5)})`; const y0 = Math.floor(k / NC * 128); c.fillRect(0, y0, 64, Math.ceil(128 / NC) + 1); } m.tex.needsUpdate = true; };
    if (dual) { paint(mAnth, 0); paint(mSand, 1); } else paint(mSand, 0);
  }
  function placeMedia(eA, eS) {
    const dual = LY.length === 2, Ls = (dual ? LY[1].L : LY[0].L) * SC * eS, La = dual ? LY[0].L * SC * eA : 0;
    mSand.mesh.scale.y = Ls; mSand.mesh.position.y = YB; mAnth.mesh.visible = dual; mAnth.mesh.scale.y = Math.max(0.01, La); mAnth.mesh.position.y = YB + Ls;
    lbS.pos[1] = YB + Ls * 0.5; lbA.pos[1] = YB + Ls + La * 0.5; lbA.show(dual);
    const top = YB + Ls + La; wat.position.y = top; wat.scale.y = Math.max(0.01, st.ws - top);
    return top;
  }
  function setTubes(levels) { TUB.forEach((t, i) => { const y = clamp(levels[i], 0.42, 11.35); t.y = y; t.wc.scale.y = Math.max(0.01, y - 0.4); }); }
  function pieZ() { // пьезометрийн түвшин: усны гадаргуу − хуримтлагдсан даралтын алдагдал
    const Lv = Ltot(), fr = [0, 0.1, 0.2, 0.35, 0.5, 0.75, 1.0], out = [st.ws];
    fr.forEach((f) => { const k = Math.round(f * N); out.push(st.ws - Hcum[Math.min(N, k)] * SC); });
    void Lv; return out;
  }
  function chartRun() { X.chartCfg({ x: "Шүүлтийн хугацаа t, ц", y: "h, м  ·  гарах булингар, NTU", type: "line", xr: null, yr: [0, 2.4], series: [{ n: "Даралтын алдагдал h, м", c: "#2563eb" }, { n: "Шүүсэн усны булингар, NTU", c: "#e11d48" }], lines: [{ y: HMAX, n: `h_max = ${HMAX} м`, c: "#1e3a8a" }, { y: CLIM, n: `${CLIM} NTU`, c: "#e11d48" }] });
    X.plotSet(0, st.data.map((p) => [p[0], p[1]])); X.plotSet(1, st.data.map((p) => [p[0], Math.min(2.4, p[2])])); }
  function chartBW() { const t = +X.p.temp, pts = [];
    for (let vb = 0; vb <= 90.001; vb += 5) pts.push([vb, +(100 * (bwAll(vb, t).E - 1)).toFixed(2)]);
    X.chartCfg({ x: "Угаалгын хурд v_b, м/ц", y: "Давхаргын тэлэлт, %", type: "both", xr: [0, 90], yr: null, series: [{ n: `Ричардсон–Заки (${nf(t, 0)} °C)`, c: "#0891b2" }, { n: "Хэмжсэн", c: "#e11d48" }], lines: [{ x: bwAll(0, t).vmf * 3600, n: "v_mf", c: "#64748b" }] });
    X.plotSet(0, pts); X.plotSet(1, st.bwPts.slice().sort((a, b) => a[0] - b[0])); }
  const chartNow = () => (X.p.chv === "bw" ? chartBW() : chartRun());
  function newBed() { buildBed(); st.run = false; st.end = null; st.t = 0; st.acc = 0; st.data = []; st.bw = 0; st.ws = YW; buildTaps(); placeMedia(1, 1); paintMedia(); const p = profile(+X.p.v, +X.p.cin, +X.p.temp); st.h0 = p.h; st.h = p.h; st.cout = p.cout; setTubes(pieZ()); X.act("run", { n: "Шүүлт эхлүүлэх", icon: "play", on: false }); }
  function outC(cout, t) { const cin = +X.p.cin, rip = 1 + 2.5 * Math.exp(-t / 0.3); return (cout + 0.012 * cin) * rip + 0.03; }
  function startStop() {
    if (st.bw) { X.note("Угаалга явагдаж байна — дуусахыг хүлээнэ үү"); return; }
    if (st.run) { st.run = false; X.act("run", { n: "Үргэлжлүүлэх", icon: "play", on: false }); X.note("Шүүлтийг түр зогсоолоо"); return; }
    if (st.end) { X.note("Шүүлтүүр бохирдсон (мөчлөг дууссан) — эхлээд «Угаах» товчоор угаана уу"); return; }
    if (st.t === 0) { st.data = []; if (X.p.chv !== "bw") chartRun(); X.step(1); }
    st.run = true; X.act("run", { n: "Зогсоох", icon: "pause", on: true });
  }
  function endRun(why) {
    st.run = false; st.end = why; X.act("run", { n: "Мөчлөг дууссан", icon: "play", on: false });
    const v = +X.p.v, uf = v * st.t, net = 100 * (uf - 6) / Math.max(1e-6, uf);
    X.row(["Мөчлөг дуусав", nf(st.t, 1), nf(v, 1), nf(st.h, 2), nf(lastOut.c, 2), why === "head" ? "даралтын хязгаар" : "булингар нэвтэрсэн"]);
    const dual = LY.length === 2, tip = why === "head" ? (dual ? "Даралт түрүүлж хязгаарт хүрлээ — мөчлөгийг уртасгахад шүүлтийн хурдыг бууруулах эсвэл илүү том ширхэгтэй антрацит хэрэглэнэ." : "Даралт түрүүлж хязгаарт хүрлээ — бохирдол элсний дээд 10–15 см-т хуримтлагдсан (гадаргын шүүлт); хос үетэй (антрацит + элс) давхарга гүн шүүлт хийж мөчлөгийг уртасгана.") : "Булингар түрүүлж нэвтэрлээ — давхаргыг зузаалах, ширхэгийг жижигрүүлэх эсвэл коагуляцийг сайжруулна (полимер нэмэх).";
    X.result(`<b>Шүүлтийн мөчлөг ${nf(st.t, 1)} ц</b> (${why === "head" ? `терминал даралтын алдагдал ${HMAX} м` : `шүүсэн ус > ${CLIM} NTU`}). Цэвэр давхаргын алдагдал h₀ = ${nf(st.h0, 2)} м → ${nf(st.h, 2)} м. ` +
      `Нэгж талбайн шүүсэн ус UFRV = v·t = <b>${nf(uf, 0)} м³/м²</b>; угаалгад ≈ 6 м³/м² зарцуулбал цэвэр гарц ${nf(net, 1)} %. ${tip}`);
    X.step(3); X.note("Шүүлтийн мөчлөг дууслаа"); X.sync();
  }
  function backwash() {
    if (st.bw) { X.note("Угаалга явагдаж байна"); return; }
    if (st.run) { st.run = false; X.note("Шүүлтийг зогсоож угаалга эхэллээ"); }
    const vb = +X.p.vb, t = +X.p.temp, r = bwAll(vb, t); st.bwRes = r; st.bw = 1e-6; st.cw = 0;
    const rough = st.R(), Emeas = (r.E - 1) * (1 + 0.04 * gauss(st.R)) + 0.003 * rough;
    st.bwMeas = Math.max(0, Emeas);
    X.step(4);
  }
  function endBW() {
    const r = st.bwRes, vb = +X.p.vb, fl = r.E > 1.005, top = YB + r.Le * SC;
    st.bw = 0; st.bwPts.push([vb, +(100 * st.bwMeas).toFixed(1)]);
    X.row(["Угаалга", "—", nf(vb, 0), nf(r.hf, 2), "—", fl ? `тэлэлт ${nf(100 * st.bwMeas, 1)} %, ε = ${r.lay.map((l) => nf(l.ee, 3)).join("/")}` : "шингэрээгүй"]);
    const lose = top > YTR - 0.1;
    X.result(`<b>Угаалга v_b = ${nf(vb, 0)} м/ц</b> (${nf(+X.p.temp, 0)} °C): ` + r.lay.map((l, i) => `${MED[LY[i].k].n.toLowerCase()} — v_s = ${nf(l.vs * 3600, 0)} м/ц, n = ${nf(l.n, 2)}, v_mf ≈ ${nf(l.vmf * 3600, 1)} м/ц, ε = ${nf(l.ee, 3)}, L_e/L = ${nf(l.E, 3)}`).join("; ") +
      `. Нийт тэлэлт <b>${nf(100 * st.bwMeas, 1)} %</b>, шингэрсэн давхаргын даралтын алдагдал ${nf(r.hf, 2)} м. ` +
      (!fl ? "Хурд v_mf-ээс бага — давхарга шингэрэхгүй, бохирдол бүрэн угаагдахгүй." : r.E - 1 < 0.15 ? "Тэлэлт бага (< 15 %) — ширхэг хангалттай үрэгдэхгүй; агаараар угаах эсвэл хурдыг нэмнэ." : lose ? "<b>Тэлэлт хэт их — материал ховилоор урсаж алдагдана!</b>" : "Тэлэлт 20–40 %-ийн оновчтой мужид ойр — давхарга бүрэн шингэрч цэвэрлэгдэнэ.") +
      (+X.p.temp < 6 ? " Хүйтэн усанд μ их тул ижил хурдад тэлэлт илүү — өвөл угаалгын хурдыг бууруулна." : ""));
    st.end = null; st.t = 0; st.acc = 0; st.data = []; const p = profile(+X.p.v, +X.p.cin, +X.p.temp); st.h0 = p.h; st.h = p.h; st.cout = p.cout;
    X.act("run", { n: "Шүүлт эхлүүлэх", icon: "play", on: false }); X.step(5); if (X.p.chv === "bw") chartBW(); else chartRun(); X.sync();
  }

  const I = {
    title: "Хурдан шүүлтүүр — даралтын алдагдал, булингар нэвтрэлт, угаалгын тэлэлт",
    goal: "Элсэн (моно) ба антрацит–элсэн (хос) давхаргатай шүүлтүүрийн баганаар <b>цэвэр давхаргын даралтын алдагдлыг</b> (Карман–Козени) тооцож хэмжих, бохирдох явцад <b>даралт өсөх, булингар нэвтрэх</b>-ийг ажиглан <b>мөчлөгийн уртыг</b> тодорхойлох; угаалгын хурдаас <b>давхаргын тэлэлтийг</b> (Ричардсон–Заки) хэмжиж онолтой харьцуулах.",
    kit: ["Акрил багана Ø240 мм (загвар, босоо масштаб 1:2), хушуут хавтан, тулгуур хайрга", "Кварцын элс d₅₀ 0.4–1.4 мм; антрацит (d ≈ 2·d_элс)", "8 хоолойт пьезометрийн самбар", "Тогтмол урсгалын насос, ротаметр, урсгал тохируулагч хавхлага", "Онлайн турбидиметр (0.001–10 NTU)", "Угаалгын насос, ховил, секундомер, шугам"],
    theory: "<p><b>Цэвэр давхарга</b> (Карман–Козени / Эргун): h/L = 150μv(1−ε)²/(ρgφ²d²ε³) + 1.75v²(1−ε)/(gφdε³). Элс: ε₀ = 0.42, φ = 0.85; антрацит: ε₀ = 0.50, φ = 0.70. Хүйтэн усанд μ өсч h₀ нэмэгдэнэ.</p>" +
      "<p><b>Шүүлт</b> (Ивс): ∂C/∂z = −λC, ∂σ/∂t = v·λ·C·V_f; λ = λ₀(1 + 12σ)(1 − σ/σ_u)², λ₀ ∝ d⁻¹·²v⁻⁰·⁶μ⁻⁰·⁵. Тунадас σ сүвшлэгийг ε = ε₀ − σ болгож бууруулна → даралт өснө; σ → σ_u үед давхарга ханаж булингар нэвтэрнэ. Мөчлөг дуусах нөхцөл: h ≥ h_max (2.0 м) эсвэл C ≥ 0.3 NTU. UFRV = v·t (м³/м²).</p>" +
      "<p><b>Угаалга</b>: ширхэгийн тунах хурд v_s (C_D = 24/Re + 3/√Re + 0.34), Ричардсон–Заки v_b = v_s·εⁿ, n = (5.1 + 0.27Re⁰·⁹)/(1 + 0.1Re⁰·⁹); шингэрэх хамгийн бага хурд v_mf ≈ v_s·ε₀ⁿ. Тэлэлт L_e/L = (1−ε₀)/(1−ε). Шингэрсэн давхаргын алдагдал h = L(1−ε₀)(ρ_s−ρ)/ρ.</p>" +
      "<p><b>Хос давхарга</b>: хөнгөн, том ширхэгтэй антрацит дээр, жижиг элс доор — бохирдол гүнд тархаж мөчлөг уртасна; угаалгын дараа d_а/d_э ≈ ((ρ_э−ρ)/(ρ_а−ρ))^0.67 ≈ 2 үед давхарга холилдохгүй ялгарна.</p>",
    safety: "Багана 2.5 м-ээс өндөр — шат, хашлагатай тавцангаас ажиллана; хоолойн холболт, хавчаарыг шалгана. Угаалгын үед хурдыг аажмаар нэмнэ (гэнэт нэмбэл хушуут хавтан, хайрга эвдэрнэ). Цахилгаан насос — газардуулгатай, ус цацагдахаас хамгаална.",
    steps: ["Давхаргын төрөл, ширхэгийн хэмжээ, шүүлтийн хурд, усны температурыг сонгоно.", "Шүүлтийг эхлүүлж цэвэр давхаргын даралтын алдагдлыг (h₀) пьезометрээр хэмжинэ.", "Хугацааны явцад даралтын шугам ба шүүсэн усны булингарыг бүртгэнэ («Бүртгэх»).", "Мөчлөг дуусах шалтгаан (даралтын хязгаар / булингар нэвтрэлт) ба уртыг тодорхойлно.", "Угаалгын хурдыг сонгож давхаргыг угаана, тэлэлтийг хэмжинэ.", "Хэд хэдэн угаалгын хурдаар тэлэлтийг хэмжиж Ричардсон–Закийн муруйтай харьцуулна.", "Моно ба хос давхарга, зун/өвлийн температурын үр дүнг харьцуулж дүгнэнэ."],
    params: [
      { k: "media", n: "Шүүх давхарга", opts: [["mono", "Элс (моно) 0.7 м"], ["dual", "Антрацит 0.5 м + элс 0.3 м"]], v: "mono" },
      { k: "d", n: "Элсний ширхэг d₅₀", u: "мм", min: 0.4, max: 1.4, step: 0.05, v: 0.8 },
      { k: "v", n: "Шүүлтийн хурд", u: "м/ц", min: 4, max: 20, step: 0.5, v: 10 },
      { k: "cin", n: "Орох усны булингар", u: "NTU", min: 0.5, max: 10, step: 0.1, v: 3 },
      { k: "temp", n: "Усны температур", u: "°C", min: 2, max: 25, step: 0.5, v: 8 },
      { k: "vb", n: "Угаалгын хурд", u: "м/ц", min: 10, max: 90, step: 1, v: 45 },
      { k: "spd", n: "Хугацааны хурд", opts: [["1", "1 ц/с"], ["3", "3 ц/с"], ["6", "6 ц/с"]], v: "3" },
      { k: "chv", n: "График", opts: [["run", "Шүүлтийн мөчлөг: h, NTU — t"], ["bw", "Угаалга: тэлэлт — v_b"]], v: "run" },
    ],
    actions: [{ k: "run", n: "Шүүлт эхлүүлэх", icon: "play", pri: true }, { k: "bw", n: "Угаах", icon: "drop" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Шүүлтийн хугацаа t, ц", y: "h, м  ·  гарах булингар, NTU", series: [{ n: "Даралтын алдагдал h, м", c: "#2563eb" }, { n: "Шүүсэн усны булингар, NTU", c: "#e11d48" }] },
    cols: ["Үйлдэл", "t, ц", "v, м/ц", "h, м", "Гарах NTU", "Тэмдэглэл"],
    view: { pos: [1.2, 8.6, 21.6], target: [0.3, 5.9, 0] },
    reset() { X.clearRows(); X.result(null); st.bwPts = []; st.R = rng(5); newBed(); chartNow(); setL(tb.scr, `${nf(outC(st.cout, 0), 2)} NTU`); setL(lbBig, `h₀ = ${nf(st.h, 2)} м · t = 0 ц`); },
    onParam(k) {
      if (k === "media" || k === "d") { if (st.run) X.note("Давхарга солигдсон — шинэ (цэвэр) шүүлтүүрээр эхэлнэ"); newBed(); chartNow(); X.step(0); return; }
      if (k === "chv") { chartNow(); return; }
      if (k === "temp" && X.p.chv === "bw") chartBW();
      if (k === "v" || k === "cin" || k === "temp") { const p = profile(+X.p.v, +X.p.cin, +X.p.temp); st.h = p.h; st.cout = p.cout; if (st.t === 0) st.h0 = p.h; if (!st.bw) setTubes(pieZ()); X.step(0); }
    },
    onAction(k) {
      if (k === "run") startStop();
      else if (k === "bw") backwash();
      else if (k === "rec") { if (st.bw) { X.note("Угаалгын үр дүн дуусахад автоматаар бүртгэгдэнэ"); return; } X.row(["Шүүлт", nf(st.t, 1), nf(+X.p.v, 1), nf(st.h, 2), nf(st.t > 0 ? lastOut.c : outC(st.cout, 0), 3), st.t === 0 ? "цэвэр давхарга h₀" : ""]); X.step(st.t === 0 ? 1 : 2); }
    },
    tick(dt, t) {
      const v = +X.p.v, cin = +X.p.cin, tc = +X.p.temp;
      if (st.run) {
        st.acc += dt * +X.p.spd; let n = 0;
        while (st.acc >= 0.05 && n < 8 && st.run) { st.acc -= 0.05; n++; stepBed(0.05, v, cin * (1 + 0.05 * Math.sin(st.t * 0.9)), tc); st.t += 0.05;
          const p = profile(v, cin, tc); st.h = p.h; st.cout = p.cout; const co = outC(p.cout, st.t) * (1 + 0.03 * gauss(st.R)); lastOut.c = co;
          if (Math.abs(st.t / 0.25 - Math.round(st.t / 0.25)) < 1e-6) { st.data.push([+st.t.toFixed(2), +st.h.toFixed(3), +co.toFixed(3)]); if (X.p.chv !== "bw") { X.plot(0, st.data.at(-1)[0], st.data.at(-1)[1]); X.plot(1, st.data.at(-1)[0], Math.min(2.4, co)); } }
          if (st.t > 0.5 && st.data.length > 2) X.step(2);
          if (st.h >= HMAX) endRun("head"); else if (st.t > 1.0 && co >= CLIM) endRun("turb"); }
        if (st.acc > 0.4) st.acc = 0;
        st.dirtyTex = true;
      }
      if (st.bw) { // угаалгын хөдөлгөөн: тэлэх → бохирдол угаагдах → тогтох
        st.bw += dt; const r = st.bwRes, k = ease(st.bw / 0.9), fl = r.E > 1.005, dur = 5.0;
        const relax = st.bw > dur - 0.8 ? ease((dur - st.bw) / 0.8) : 1;
        const eA = r.lay.length === 2 ? lerp(1, r.lay[0].E, k * relax) : 1, eS = lerp(1, r.lay[r.lay.length - 1].E, k * relax);
        st.ws = lerp(st.ws, YTR, Math.min(1, dt * 3));
        const kc = fl ? (r.E - 1 > 0.12 ? 1.6 : 0.7) : 0.12; let mass = 0;
        for (let i = 0; i < N; i++) { const d0 = sig[i]; sig[i] *= Math.exp(-kc * dt); mass += d0 - sig[i]; }
        st.cw = lerp(st.cw, clamp(mass * 900, 0, 1), Math.min(1, dt * 4)); setCol(watM, "color", mixHex("#cfe7ef", "#8a6a3c", st.cw)); watM.opacity = 0.35 + 0.45 * st.cw;
        placeMedia(eA, eS);
        const top = YB + LY.reduce((a, l, i) => a + l.L * (r.lay.length === 2 ? (i === 0 ? eA : eS) : eS), 0) * SC; void top;
        const hfl = lerp(0, r.hf, k * relax), lv = [st.ws]; for (let i = 1; i < NT; i++) lv.push(st.ws + hfl * SC * Math.min(1, (i - 1) / 6) + 0.1 * Math.sin(t * 9 + i) * k * relax);
        setTubes(lv);
        mSand.tex.offset.y = fl ? 0.02 * Math.sin(t * 13) * relax : 0; mAnth.tex.offset.y = fl ? 0.02 * Math.sin(t * 11 + 1) * relax : 0;
        st.dirtyTex = true;
        if (st.bw >= dur) { for (let i = 0; i < N; i++) if (fl && r.E - 1 > 0.08) sig[i] = 0; mSand.tex.offset.y = mAnth.tex.offset.y = 0; endBW(); }
      } else {
        st.ws = lerp(st.ws, YW, Math.min(1, dt * 2)); placeMedia(1, 1);
        if (st.cw > 0.001) { st.cw = Math.max(0, st.cw - dt * 0.6); }
        setCol(watM, "color", mixHex(mixHex("#d6ecf3", "#c9bb92", clamp(cin / 12, 0, 1)), "#8a6a3c", st.cw)); watM.opacity = 0.3 + 0.12 * clamp(cin / 10, 0, 1) + 0.45 * st.cw;
        setTubes(pieZ());
      }
      st.texT += dt; if (st.dirtyTex && st.texT > 0.35) { st.texT = 0; st.dirtyTex = false; paintMedia(); }
      const q = v / 20; flt.position.y = lerp(flt.position.y, st.run ? 1.2 + q * 2.5 : st.bw ? 1.2 : 1.2 + q * 2.5 * 0.0, Math.min(1, dt * 4));
      const co = st.bw ? NaN : st.run || st.t > 0 ? lastOut.c : outC(st.cout, 0);
      setL(tb.scr, Number.isFinite(co) ? `${nf(co, co < 1 ? 3 : 2)} NTU` : "УГААЛГА");
      setL(lbBig, st.bw ? `Угаалга v_b = ${nf(+X.p.vb, 0)} м/ц · тэлэлт ${nf(100 * (st.bwRes.E - 1), 0)} %` : `t = ${nf(st.t, 1)} ц · h = ${nf(st.h, 2)} м · ${nf(Number.isFinite(co) ? co : 0, 2)} NTU`);
    },
    read() {
      const tc = +X.p.temp, r = bwAll(+X.p.vb, tc), Lt = Ltot();
      return [["Төлөв", st.bw ? "угаалга" : st.run ? "шүүлт" : st.end ? "мөчлөг дууссан" : st.t > 0 ? "түр зогссон" : "цэвэр давхарга"], ["Хугацаа t", nf(st.t, 2), "ц"],
        ["Даралтын алдагдал h (h₀)", `${nf(st.h, 3)} (${nf(st.h0, 3)})`, "м"], ["Шүүсэн ус", nf(st.t > 0 ? lastOut.c : outC(st.cout, 0), 3), "NTU"], ["Шүүлтийн хурд", `${nf(+X.p.v, 1)} (${nf(+X.p.v * 0.0452, 3)} м³/ц)`, "м/ц"],
        ["Давхаргын зузаан L", nf(Lt, 2), "м"], ["UFRV = v·t", nf(+X.p.v * st.t, 0), "м³/м²"], ["μ усны", nf(muW(tc) * 1000, 3), "мПа·с"],
        ["v_mf / тэлэлт (v_b)", `${nf(r.vmf * 3600, 1)} м/ц / ${nf(100 * (r.E - 1), 1)} %`]];
    },
    busy: () => st.run || !!st.bw,
    snap: () => ({ run: st.run, t: +st.t.toFixed(2), bw: !!st.bw }),
    load(s) {
      if (!s) return;
      const tt = clamp(+s.t || 0, 0, 200);
      if (tt > st.t + 0.04 && !st.end && !st.bw) { const v = +X.p.v, cin = +X.p.cin, tc = +X.p.temp; let n = 0; while (st.t < tt && n < 4000) { stepBed(0.05, v, cin, tc); st.t += 0.05; n++;
          if (Math.abs(st.t / 0.25 - Math.round(st.t / 0.25)) < 1e-6) { const q = profile(v, cin, tc); st.data.push([+st.t.toFixed(2), +q.h.toFixed(3), +outC(q.cout, st.t).toFixed(3)]); } }
        const p = profile(v, cin, tc); st.h = p.h; st.cout = p.cout; lastOut.c = outC(p.cout, st.t); st.dirtyTex = true; chartNow(); }
      if (!!s.run !== st.run && !st.end && !st.bw) { st.run = !!s.run; X.act("run", { n: st.run ? "Зогсоох" : "Үргэлжлүүлэх", icon: st.run ? "pause" : "play", on: st.run }); }
      if (s.bw && !st.bw) backwash();
    },
    dispose() { [mSand, mAnth].forEach((m) => m.tex.dispose()); sb.tex.dispose(); },
  };
  return I;
};

/* ======================= chlor — хлоржуулалт: эргэлтийн цэг, CT ======================= */
MODES.chlor = (X) => {
  const VT = 400, NB = 12, BR = 50; // контакт савны эзэлхүүн (м³), шилний тоо, бромид (мкг/л)
  const BAF = {
    none: { n: "Хаалтгүй (богино холбоос)", nb: 0, N: 1, bf: 0.1 },
    poor: { n: "Муу — 1 хаалт", nb: 1, N: 2, bf: 0.3 },
    avg: { n: "Дунд — 3 хаалт", nb: 3, N: 6, bf: 0.5 },
    sup: { n: "Сайн — 7 хаалт (могой хэлбэр)", nb: 7, N: 17, bf: 0.7 },
  };
  /* ---- хими ---- */
  const demand = () => 0.25 + 0.12 * +X.p.doc; // шууд хэрэглээ (Fe²⁺, Mn²⁺, H₂S, органик)
  // Эргэлтийн цэгийн муруй: Cl₂:N < 5.07 — моно/дихлорамин; 5.07…7.6 — хлораминууд N₂ болж задрана; > 7.6 — чөлөөт хлор
  function bp(dose, nh3) {
    const d = Math.max(0, dose - demand()), a = 5.07 * nh3, b = 7.6 * nh3, irr = 0.06 + 0.08 * nh3;
    if (nh3 < 0.01) return { free: d * 0.98, comb: 0.02 * d };
    if (d <= a) return { free: 0, comb: d * 0.97 };
    if (d <= b) { const f = (d - a) / (b - a); return { free: 0, comb: lerp(a * 0.97, irr, f) }; }
    return { free: (d - b) * 0.97, comb: irr };
  }
  const pKa = (t) => { const k = t + 273.15; return 3000 / k - 10.0686 + 0.0253 * k; }; // Моррис (1966)
  const hocl = (ph, t) => 1 / (1 + Math.pow(10, ph - pKa(t)));
  // US EPA SWTR — Giardia 3-log, чөлөөт хлор (Кларк–Реглигийн регресс)
  const ctG3 = (c, ph, t) => { const C = Math.max(0.2, c); return t < 12.5 ? 0.353 * 3 * (12.006 + Math.exp(2.46 - 0.073 * t + 0.125 * C + 0.389 * ph)) : 0.361 * 3 * (-2.216 + Math.exp(2.69 - 0.065 * t + 0.111 * C + 0.361 * ph)); };
  const interp = (tb, x) => { if (x <= tb[0][0]) return tb[0][1]; for (let i = 1; i < tb.length; i++) if (x <= tb[i][0]) return lerp(tb[i - 1][1], tb[i][1], (x - tb[i - 1][0]) / (tb[i][0] - tb[i - 1][0])); return tb[tb.length - 1][1]; };
  const CTV4 = [[0.5, 12], [5, 8], [10, 6], [15, 4], [20, 3], [25, 2]]; // вирус 4-log, чөлөөт хлор, pH 6–9
  const CTM3 = [[0.5, 3800], [5, 2200], [10, 1850], [15, 1500], [20, 1100], [25, 750]]; // Giardia 3-log, монохлорамин
  const kDecay = () => 0.08 * +X.p.doc * Math.pow(1.07, +X.p.temp - 20); // 1/ц
  const thm = (dose, t, ph, doc, th) => 0.0412 * Math.pow(doc, 1.098) * Math.pow(Math.max(0.1, dose), 0.152) * Math.pow(BR, 0.068) * Math.pow(Math.max(1, t), 0.609) * Math.pow(ph, 1.601) * Math.pow(th, 0.263);
  // N савны цувааны трасерын F(θ) (Эрлангийн тархалт)
  function Fn(N, th) { if (th <= 0) return 0; const x = N * th; let s = 0, term = 1; for (let k = 0; k < N; k++) { if (k > 0) term *= x / k; s += term; } return clamp(1 - Math.exp(-x) * s, 0, 1); }
  function t10theta(N) { let a = 0, b = 2; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (Fn(N, m) < 0.1) a = m; else b = m; } return (a + b) / 2; }

  /* ---- 3D: эргэлтийн цэгийн цуврал ---- */
  X.add(X.rbox(4.6, 0.08, 2.6, 0.04, "#f8fafc", { r: 0.6 }), -5.12, 0, 0.5);
  const BK = Array.from({ length: NB }, (_, i) => { const row = i < 6 ? 0 : 1, col = i % 6, x = -7.0 + col * 0.75, z = row ? 0.9 : -0.15;
    const v = X.vessel("beaker", { r: 0.29, h: 0.72, color: "#f1f5f9", level: 0.82, op: 0.35 }); X.add(v.g, x, 0.08, z);
    X.tag(v.g, `Шил ${i + 1}: 250 мл ус + хлорын тун`); return { v, x, z, d: 0, free: 0, comb: 0, tot: 0, shown: false }; });
  const bpLbl = cplane(4.4, 0.42, 880); bpLbl.mesh.position.set(-5.12, 0.09, 1.55); bpLbl.mesh.rotation.x = -Math.PI / 2; X.g.add(bpLbl.mesh);
  const bN = X.add(X.bottle({ label: "NaOCl 1 г/л", color: "#fef9c3", h: 1.15, r: 0.33 }), -2.0, 0, -1.9);
  const bA = X.add(X.bottle({ label: "NH₄Cl", color: "#e0f2fe", h: 1.0, r: 0.3, amber: false }), -2.0, 0, -0.95);
  X.tag(bN, "Натрийн гипохлорит, 1 г/л Cl₂ (стандартжуулсан)"); X.tag(bA, "Аммонийн хлоридын уусмал — NH₃-N нэмэх");
  const cm = X.device({ w: 1.5, h: 0.55, d: 1.05, color: "#1f2937", screen: { w: 1.05, h: 0.3, y: 0.36, bg: "#0b1a12", fg: "#7dffb2", px: 300 } });
  cm.g.rotation.x = 0; X.add(cm.g, -1.75, 0, 1.2); X.tag(cm.g, "DPD колориметр (528 нм): чөлөөт (DPD №1) ба нийт (DPD №3) хлор");
  const vialM = own(X, "#f8fafc", { r: 0.1, op: 0.55 }), vial = X.add(X.cyl(0.11, 0.11, 0.42, vialM, { seg: 16 }), -1.75, 0.55, 0.95); vial.renderOrder = 2;
  X.add(X.cyl(0.12, 0.12, 0.08, "#111827"), -1.75, 0.97, 0.95);
  /* ---- 3D: контакт сав (хуванцар загвар) ---- */
  const KX = 3.55, KZ = -0.55, KW = 6.0, KD = 3.0, KH = 1.0, KY = 0.32;
  [[-KW / 2 + 0.3, -KD / 2 + 0.3], [KW / 2 - 0.3, -KD / 2 + 0.3], [-KW / 2 + 0.3, KD / 2 - 0.3], [KW / 2 - 0.3, KD / 2 - 0.3]].forEach(([dx, dz]) => X.add(X.box(0.3, KY, 0.3, "#475569"), KX + dx, 0, KZ + dz));
  X.add(X.box(KW + 0.1, 0.06, KD + 0.1, acryl(X, 0.35)), KX, KY, KZ);
  const kwM = acryl(X, 0.16);
  [[0, KD / 2, KW, 0.04], [0, -KD / 2, KW, 0.04]].forEach(([dx, dz, w, d]) => { const m = X.add(X.box(w, KH, d, kwM), KX + dx, KY + 0.06, KZ + dz); m.renderOrder = 2; });
  [[-KW / 2, 0], [KW / 2, 0]].forEach(([dx]) => { const m = X.add(X.box(0.04, KH, KD, kwM), KX + dx, KY + 0.06, KZ); m.renderOrder = 2; });
  const kwat = X.add(X.box(KW - 0.06, KH * 0.78, KD - 0.06, own(X, "#bfe3f2", { r: 0.1, op: 0.28 })), KX, KY + 0.06, KZ); kwat.renderOrder = 1;
  X.tag(kwat, `Хлорын контакт сав (V = ${VT} м³, загвар 1:50)`);
  const bafM = own(X, "#93c5fd", { r: 0.3, op: 0.55 }), BW = {};
  for (const [k, b] of Object.entries(BAF)) { BW[k] = []; const n = b.nb + 1, w = KW / n;
    for (let i = 1; i <= b.nb; i++) { const x = KX - KW / 2 + i * w, front = i % 2 === 1; const m = X.add(X.box(0.035, KH - 0.04, KD - 0.55, bafM), x, KY + 0.06, KZ + (front ? -0.275 : 0.275)); m.renderOrder = 2; m.visible = false; BW[k].push(m); } }
  const inP = X.tube([[KX - KW / 2 - 1.0, KY + 0.9, KZ - KD / 2 + 0.35], [KX - KW / 2 - 0.3, KY + 0.95, KZ - KD / 2 + 0.35], [KX - KW / 2 + 0.25, KY + 0.9, KZ - KD / 2 + 0.35], [KX - KW / 2 + 0.3, KY + 0.6, KZ - KD / 2 + 0.35]], 0.08, "#2563eb", { r: 0.35 }); X.g.add(inP);
  X.add(X.cyl(0.08, 0.08, KY + 0.9, "#2563eb", { m: 0.3 }), KX - KW / 2 - 1.0, 0, KZ - KD / 2 + 0.35);
  const wr = X.add(X.box(0.06, 0.25, 0.6, "#64748b", { m: 0.5 }), KX + KW / 2 - 0.2, KY + 0.64, KZ - KD / 2 + 0.4); X.tag(wr, "Гарах хаалт (weir) → цэвэр усны сан");
  const outP = X.tube([[KX + KW / 2 - 0.1, KY + 0.75, KZ - KD / 2 + 0.4], [KX + KW / 2 + 0.35, KY + 0.75, KZ - KD / 2 + 0.4], [7.25, 0.65, KZ - KD / 2 + 0.6], [7.25, 0.35, -1.12]], 0.07, "#0ea5e9", { r: 0.35 }); X.g.add(outP);
  const drum = X.add(X.cyl(0.42, 0.42, 1.25, "#fde68a", { r: 0.5 }), 0.45, 0, -2.85); X.tag(drum, "Натрийн гипохлоритын сав 12 % (NaOCl)");
  X.add(X.cyl(0.2, 0.2, 0.12, "#1f2937"), 0.45, 1.25, -2.85);
  const dp = X.device({ w: 0.9, h: 0.6, d: 0.7, color: "#e5e7eb", screen: { w: 0.6, h: 0.2, y: 0.42, bg: "#111827", fg: "#fbbf24", px: 200 } }); X.add(dp.g, -0.75, 0, -2.75); X.tag(dp.g, "Дозатор насос (мембрант)");
  const dosT = X.tube([[-0.75, 0.6, -2.75], [-0.6, 1.4, -2.2], [KX - KW / 2 - 0.6, KY + 1.15, KZ - KD / 2 + 0.35], [KX - KW / 2 - 0.4, KY + 0.98, KZ - KD / 2 + 0.35]], 0.025, "#facc15", { r: 0.4 }); X.g.add(dosT);
  const fm = X.device({ w: 1.25, h: 0.7, d: 1.0, color: "#e2e8f0", screen: { w: 0.95, h: 0.32, y: 0.47, bg: "#0b1220", fg: "#f472b6", px: 260 } }); X.add(fm.g, 7.25, 0, -0.6);
  X.tag(fm.g, "Флуорометр — гарах усан дахь трасерын (родамин WT) концентрац");
  // Урсгалын бөөм (ус — цэнхэр, трасер — ягаан)
  const NPT = 110, pW = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), own(X, "#3b82f6", { r: 0.4 }), NPT), pD = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), own(X, "#ec4899", { r: 0.4 }), NPT);
  X.g.add(pW); X.g.add(pD);
  X.label("Эргэлтийн цэгийн цуврал", [-5.12, 1.15, -0.4]); X.label("DPD колориметр", [-1.75, 1.2, 1.4]); X.label("Контакт сав", [KX - 2.3, KY + 1.15, KZ + KD / 2]);
  X.label("Флуорометр", [7.25, 1.0, -0.4]); X.label("NaOCl дозатор", [-0.75, 0.95, -2.75]);
  const lbT = X.label("", [KX + 0.4, KY + 2.2, KZ - KD / 2 - 0.2], { cls: "big" });

  /* ---- төлөв ---- */
  const st = { s: "idle", ph: 0, i: -1, R: rng(3), bp: null, tr: null, trT: 0, bfM: {}, pts: [], t: 0, res: null, fmV: 0, q: [] };
  // Дараалал: туршилт явагдаж байхад дарсан товчийг дуусмагц автоматаар эхлүүлнэ
  const QN = { bp: "Эргэлтийн цэгийн цуврал", tr: "Трасерын туршилт", ct: "CT тооцоо" };
  function enqueue(k) { if (k !== "ct" && (k === "tr") === (st.s === "tracer")) { X.note(`«${QN[k]}» явагдаж байна`); return; } if (!st.q.includes(k)) st.q.push(k); X.note(`«${QN[k]}» дараалалд орлоо — одоогийн туршилт дуусмагц эхэлнэ`); }
  function nextQ() { const k = st.q.shift(); if (k === "bp") startBP(); else if (k === "tr") startTR(); else if (k === "ct") recCT(); }
  const PT = Array.from({ length: NPT }, () => ({ te: 0, tau: 1, off: 0, dyed: false }));
  let path = [], plen = [], ptot = 1;
  function buildPath() {
    const b = BAF[X.p.baf], n = b.nb + 1, w = KW / n, z0 = KZ - KD / 2 + 0.35, z1 = KZ + KD / 2 - 0.35;
    path = [];
    if (n === 1) path.push([KX - KW / 2 + 0.3, z0], [KX, z1 - 0.3], [KX + KW / 2 - 0.4, z0]);
    else for (let i = 0; i < n; i++) { const x = KX - KW / 2 + w * (i + 0.5), up = i % 2 === 0; if (i === 0) path.push([KX - KW / 2 + 0.3, z0]); path.push([x, up ? z0 : z1], [x, up ? z1 : z0]); }
    if (n > 1) path.push([KX + KW / 2 - 0.4, path.at(-1)[1]]);
    plen = [0]; for (let i = 1; i < path.length; i++) plen.push(plen[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); ptot = plen.at(-1) || 1;
    for (const [k, arr] of Object.entries(BW)) arr.forEach((m) => (m.visible = k === X.p.baf));
  }
  const Tdisp = () => 5 * Math.sqrt(60 / tHyd()); // дэлгэцийн секунд = гидравлик хугацаа T
  const tHyd = () => VT / +X.p.q * 60; // мин
  function spawn(p, t, first) {
    const N = BAF[X.p.baf].N, Td = Tdisp(); let s = 0; for (let k = 0; k < N; k++) s += -Math.log(1 - st.R() * 0.999); p.tau = Math.max(0.05, s / N * Td);
    p.te = first ? t - st.R() * p.tau : t; p.off = (st.R() - 0.5) * (BAF[X.p.baf].nb ? 0.5 : 1.6); p.dyed = st.s === "tracer" && p.te >= st.trT;
  }
  function placeP(t) {
    for (let i = 0; i < NPT; i++) { const p = PT[i]; let u = (t - p.te) / p.tau; if (u >= 1 || u < 0) { spawn(p, t, false); u = 0; }
      const s = u * ptot; let k = 1; while (k < plen.length - 1 && plen[k] < s) k++;
      const a = path[k - 1], b = path[k], f = clamp((s - plen[k - 1]) / ((plen[k] - plen[k - 1]) || 1), 0, 1), dx = b[0] - a[0], dz = b[1] - a[1], L0 = Math.hypot(dx, dz) || 1;
      const x = lerp(a[0], b[0], f) - dz / L0 * p.off, z = lerp(a[1], b[1], f) + dx / L0 * p.off, y = KY + 0.25 + 0.4 * ((i * 0.37) % 1);
      _m4.makeScale(0.05, 0.05, 0.05); _m4.setPosition(x, y, z);
      if (p.dyed) { pD.setMatrixAt(i, _m4); _m4.makeScale(0, 0, 0); pW.setMatrixAt(i, _m4); } else { pW.setMatrixAt(i, _m4); _m4.makeScale(0, 0, 0); pD.setMatrixAt(i, _m4); } }
    pW.instanceMatrix.needsUpdate = true; pD.instanceMatrix.needsUpdate = true;
  }
  const bpDoses = () => { const mx = Math.max(4, Math.ceil(9.5 * +X.p.nh3 + demand() + 2)); return Array.from({ length: NB }, (_, i) => +(mx * i / (NB - 1)).toFixed(2)); };
  function drawBpLbl() { const c = bpLbl.ctx, W = bpLbl.W, H = bpLbl.H; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); const ds = st.bp ? st.bp.map((b) => b.d) : bpDoses();
    tx(c, "Cl₂, мг/л", 8, H / 2, { s: 20, w: 800, c: "#334155" }); ds.forEach((d, i) => tx(c, nf(d, 1), 190 + (i % 6) * 128, i < 6 ? H * 0.28 : H * 0.72, { s: 22, w: 700, c: i < 6 ? "#64748b" : "#0f172a", a: "center" })); bpLbl.refresh(); }
  function ctNow() {
    const t = +X.p.temp, ph = +X.p.ph, b = BAF[X.p.baf], bfM = st.bfM[X.p.baf], bf = bfM ?? b.bf, T0 = tHyd(), t10 = bf * T0;
    const r = bp(+X.p.dose, +X.p.nh3), kd = kDecay(), dec = Math.exp(-kd * T0 / 60);
    const free = r.free * dec, comb = r.comb * Math.exp(-0.02 * T0 / 60), useFree = free >= 0.2;
    const C = useFree ? free : comb, CT = C * t10;
    const req = useFree ? ctG3(C, ph, t) : interp(CTM3, t), logG = CT > 0 ? 3 * CT / req : 0, logV = useFree ? 4 * CT / interp(CTV4, t) : 0;
    return { t10, bf, meas: bfM != null, T0, free, comb, C, CT, req, logG, logV, useFree, hf: hocl(ph, t), thm: thm(+X.p.dose, t, ph, +X.p.doc, 24) };
  }
  function startBP() {
    if (st.s !== "idle") { enqueue("bp"); return; }
    const ds = bpDoses(); st.bp = BK.map((b, i) => ({ d: ds[i] })); BK.forEach((b) => { b.shown = false; b.v.setColor("#f1f5f9", 0.35); });
    st.s = "dose"; st.ph = 0; st.i = -1; drawBpLbl(); X.step(0);
  }
  function startTR() {
    if (st.s !== "idle") { enqueue("tr"); return; }
    st.tr = { baf: X.p.baf, N: BAF[X.p.baf].N, T0: tHyd(), pts: [] }; st.trT = st.t; st.s = "tracer"; st.ph = 0;
    if (X.p.chv !== "tr") X.setParam("chv", "tr"); chartTR(); X.step(2);
  }
  function chartBP() { const ln = st.bp && st.bp.done ? [{ x: 7.6 * +X.p.nh3 + demand(), n: "эргэлтийн цэг (онол)", c: "#64748b" }] : [];
    X.chartCfg({ x: "Хлорын тун, мг/л", y: "Үлдэгдэл хлор, мг/л", type: "both", xr: null, yr: [0, null], series: [{ n: "Нийт", c: "#7c3aed" }, { n: "Чөлөөт", c: "#16a34a" }, { n: "Холбоот", c: "#ea580c" }], lines: ln });
    if (st.bp) { const pts = st.bp.filter((b) => b.m); X.plotSet(0, pts.map((b) => [b.d, b.mt])); X.plotSet(1, pts.map((b) => [b.d, b.mf])); X.plotSet(2, pts.map((b) => [b.d, Math.max(0, b.mt - b.mf)])); } }
  function chartTR() { const T0 = st.tr ? st.tr.T0 : tHyd(), N = st.tr ? st.tr.N : BAF[X.p.baf].N, th = [];
    for (let i = 0; i <= 50; i++) { const x = 2.5 * T0 * i / 50; th.push([+x.toFixed(2), +Fn(N, x / T0).toFixed(4)]); }
    X.chartCfg({ x: "Хугацаа t, мин", y: "F(t) = C/C₀", type: "line", xr: [0, 2.5 * T0], yr: [0, 1.05], series: [{ n: "Хэмжсэн", c: "#db2777" }, { n: `${N} савны загвар`, c: "#94a3b8" }], lines: [{ y: 0.1, n: "F = 0.1 → t₁₀", c: "#0f172a" }, { x: T0, n: "T = V/Q", c: "#2563eb" }] });
    X.plotSet(0, st.tr ? st.tr.pts : []); X.plotSet(1, th); }
  const chartNow = () => (X.p.chv === "tr" ? chartTR() : chartBP());
  function finishBP() {
    st.bp.done = true; const nh3 = +X.p.nh3, ms = st.bp.filter((b) => b.m), mn = ms.slice(1).reduce((a, b) => (b.mt < a.mt ? b : a), ms[1] || ms[0]);
    const pk = ms.reduce((a, b) => (b.mt > a.mt && b.mf < 0.15 ? b : a), ms[0]);
    if (X.p.chv !== "tr") chartBP();
    X.result(`<b>Эргэлтийн цэгийн муруй</b> (NH₃-N = ${nf(nh3, 2)} мг/л, шууд хэрэглээ ≈ ${nf(demand(), 2)} мг/л): холбоот хлорын оргил ≈ ${nf(pk.mt, 2)} мг/л (тун ${nf(pk.d, 1)} мг/л, Cl₂:N ≈ ${nf(nh3 > 0 ? (pk.d - demand()) / nh3 : 0, 1)}), ` +
      `хамгийн бага үлдэгдэл ${nf(mn.mt, 2)} мг/л — эргэлтийн цэг ≈ <b>${nf(mn.d, 1)} мг/л</b> (онол: ${nf(demand(), 2)} + 7.6 × ${nf(nh3, 2)} = ${nf(demand() + 7.6 * nh3, 2)} мг/л). ` +
      `Эргэлтийн цэгээс хойш тун 1 мг/л нэмэхэд чөлөөт хлор ≈ 1 мг/л өснө. Чөлөөт хлорын үлдэгдэл 0.3–0.5 мг/л үлдээхэд ≈ ${nf(demand() + 7.6 * nh3 + 0.4, 1)} мг/л тун хэрэгтэй.`);
    X.step(1); st.s = "idle"; X.sync(); nextQ();
  }
  function finishTR() {
    const tr = st.tr, pts = tr.pts; let t10 = null;
    for (let i = 1; i < pts.length; i++) if (pts[i - 1][1] < 0.1 && pts[i][1] >= 0.1) { t10 = lerp(pts[i - 1][0], pts[i][0], (0.1 - pts[i - 1][1]) / (pts[i][1] - pts[i - 1][1])); break; }
    t10 = t10 ?? t10theta(tr.N) * tr.T0; const bf = t10 / tr.T0; st.bfM[tr.baf] = bf;
    const c = ctNow();
    X.row(["Трасер", BAF[tr.baf].n.split(" —")[0].split(" (")[0], "—", "—", "—", nf(t10, 1), `BF = ${nf(bf, 2)}`, "—"]);
    X.result(`<b>Трасерын туршилт</b> (${BAF[tr.baf].n}, Q = ${nf(+X.p.q, 0)} м³/ц): T = V/Q = ${nf(tr.T0, 1)} мин, <b>t₁₀ = ${nf(t10, 1)} мин</b>, хаалтын коэффициент BF = t₁₀/T = <b>${nf(bf, 2)}</b> (EPA-ийн ангилал: ${nf(BAF[tr.baf].bf, 1)}). ` +
      `Одоогийн тун ${nf(+X.p.dose, 1)} мг/л-д CT = ${nf(c.CT, 1)} мг·мин/л → Giardia ${nf(c.logG, 2)} log${c.useFree ? `, вирус ${c.logV >= 4 ? "≥ 4" : nf(c.logV, 1)} log` : " (монохлорамин)"}. Хаалт нэмэх нь ижил эзэлхүүнд t₁₀-ийг ${nf(0.7 / Math.max(0.1, bf), 1)} дахин хүртэл уртасгана.`);
    X.step(3); st.s = "idle"; X.sync(); nextQ();
  }
  function recCT() {
    if (st.s === "tracer") { enqueue("ct"); return; }
    const c = ctNow(), r = bp(+X.p.dose, +X.p.nh3);
    if (!c.meas) X.note("Энэ хаалтын трасерын туршилт хийгээгүй — EPA-ийн жишиг BF ашиглав");
    X.row(["CT", nf(+X.p.dose, 2), nf(c.free, 2), nf(c.comb, 2), nf(r.free + r.comb, 2), nf(c.t10, 1) + (c.meas ? "" : "*"), nf(c.CT, 1), nf(c.logG, 2)]);
    const ok = c.logG >= 0.5, cold = +X.p.temp < 5;
    X.result(`<b>CT = C·t₁₀ = ${nf(c.C, 2)} × ${nf(c.t10, 1)} = ${nf(c.CT, 1)} мг·мин/л</b> (${c.useFree ? "чөлөөт хлор" : "холбоот хлор — монохлорамин"}, гарах үлдэгдлээр, задрал k = ${nf(kDecay(), 3)} 1/ц). ` +
      `3-log Giardia-д шаардлагатай CT = ${nf(c.req, 0)} (pH ${nf(+X.p.ph, 1)}, ${nf(+X.p.temp, 1)} °C) → <b>${nf(c.logG, 2)} log</b>${c.useFree ? `, вирус ${c.logV >= 4 ? "≥ 4" : nf(c.logV, 2)} log` : ""}. HOCl-ийн хувь ${nf(100 * c.hf, 0)} % (pKa = ${nf(pKa(+X.p.temp), 2)}). ` +
      `ТГМ (24 ц, WTP загвар) ≈ <b>${nf(c.thm, 0)} мкг/л</b>${c.thm > 80 ? " — US EPA-ийн 80 мкг/л-ээс их: урьдчилан исэлдүүлэх/ОНОС-ийг бууруулах, хлораминжуулалт авч үзнэ" : " (US EPA ≤ 80 мкг/л)"}. ` +
      (cold ? "Хүйтэн усанд (< 5 °C) шаардлагатай CT 2–3 дахин өснө — Улаанбаатарын өвлийн горимд контакт хугацааг уртасгах, pH-ийг бууруулна. " : "") + (!ok ? "Инактиваци хангалтгүй — тун, t₁₀ (хаалт), эсвэл pH-ийг өөрчил." : ""));
    X.step(4); if (X.rows.filter((r2) => r2[0] === "CT").length >= 3) X.step(5); X.sync();
  }

  const I = {
    title: "Хлоржуулалт — эргэлтийн цэгийн муруй, C·t₁₀, инактиваци",
    goal: "Аммиак агуулсан усанд хлорын тунгийн цуврал нэмж <b>эргэлтийн цэгийн муруй</b> (холбоот → эргэлтийн цэг → чөлөөт хлор)-г DPD аргаар байгуулах; контакт савны <b>трасерын туршилтаар t₁₀</b>, хаалтын коэффициентыг тодорхойлж <b>C·t₁₀</b> ба Giardia/вирусийн <b>инактивацийг</b> тооцох; температур, pH (HOCl/OCl⁻), ТГМ үүсэлтийн нөлөөг үнэлэх.",
    kit: ["250 мл шил × 12, NaOCl 1 г/л Cl₂ ажлын уусмал, NH₄Cl уусмал", "DPD колориметр (528 нм), DPD №1 (чөлөөт), №3 (нийт) урвалж", "Хлорын контакт савны загвар (хаалт солигддог), урсгал хэмжигч", "Трасер (родамин WT) ба флуорометр, секундомер", "pH метр, термометр, ОНОС (TOC) анализатор"],
    theory: "<p><b>Эргэлтийн цэг.</b> HOCl + NH₃ → NH₂Cl + H₂O (Cl₂:N жингийн харьцаа ≤ 5.07:1 — холбоот хлор өснө); 2NH₂Cl + HOCl → N₂ + 3HCl + H₂O (5.07…7.6:1 — хлораминууд задарч үлдэгдэл буурна); 7.6:1-ээс хойш чөлөөт хлор (HOCl + OCl⁻) тунтай 1:1 өснө. Эргэлтийн цэгийн тун ≈ D₀ + 7.6·NH₃-N.</p>" +
      "<p><b>HOCl/OCl⁻.</b> α(HOCl) = 1/(1 + 10<sup>pH − pKa</sup>), pKa = 3000/T − 10.0686 + 0.0253T (Моррис); HOCl нь OCl⁻-оос ≈ 80 дахин хүчтэй ариутгана — pH өсөхөд шаардлагатай CT өснө.</p>" +
      "<p><b>CT</b> = C·t₁₀ (мг·мин/л), C — савнаас гарах үлдэгдэл, t₁₀ — трасерын 10 % гарах хугацаа. N савны цуваа: F(θ) = 1 − e<sup>−Nθ</sup>Σ(Nθ)<sup>k</sup>/k!. Хаалтын коэффициент BF = t₁₀/T: 0.1 (хаалтгүй) … 0.7 (могой хэлбэр). Giardia 3-log (US EPA SWTR): T &lt; 12.5 °C-д CT = 0.353·I·(12.006 + e<sup>2.46 − 0.073T + 0.125C + 0.389pH</sup>), бусад үед 0.361·I·(−2.216 + e<sup>2.69 − 0.065T + 0.111C + 0.361pH</sup>); log = 3·CT/CT₃.</p>" +
      "<p><b>ДТБ.</b> Чөлөөт хлор байгалийн органиктой урвалд орж тригалометан (ТГМ), галоцууны хүчил үүсгэнэ: TTHM ≈ 0.0412·DOC<sup>1.098</sup>Cl₂<sup>0.152</sup>Br<sup>0.068</sup>T<sup>0.609</sup>pH<sup>1.601</sup>t<sup>0.263</sup> (WTP загвар, мкг/л). Хязгаар: US EPA 80 мкг/л, ДЭМБ хлороформ 300 мкг/л.</p>",
    safety: "Хлор, гипохлорит — хүчтэй исэлдүүлэгч; хүчилтэй холих хориотой (Cl₂ хий ялгарна). Нүдний шил, бээлий; агааржуулалттай орчинд ажиллана. Хлорын савны өрөөнд хийн мэдрэгч, хийн маск байна. DPD урвалжийг арьсанд хүргэхгүй.",
    steps: ["NH₃-N, ОНОС, pH, температурыг тохируулж хлорын тунгийн цувралыг бэлтгэнэ.", "12 шилэнд тун нэмж 2 цаг харилцан үйлчлүүлээд DPD-ээр чөлөөт, нийт хлорыг хэмжинэ — эргэлтийн цэгийг олно.", "Контакт савны хаалтын хувилбарыг сонгож трасерын туршилт хийнэ.", "F(t) муруйгаас t₁₀ ба хаалтын коэффициентыг (BF = t₁₀/T) тодорхойлно.", "Ажлын тунг сонгож CT, Giardia/вирусийн инактивацийг тооцно («CT тооцоолох»).", "Температур (0.5–25 °C) ба pH-ийг өөрчилж CT-ийн шаардлага, ТГМ-ийг харьцуулна."],
    params: [
      { k: "nh3", n: "Аммонийн азот NH₃-N", u: "мг/л", min: 0, max: 2, step: 0.05, v: 0.5 },
      { k: "doc", n: "Уусмал органик нүүрстөрөгч (ОНОС)", u: "мг/л", min: 0.5, max: 8, step: 0.1, v: 2.5 },
      { k: "ph", n: "pH", min: 6, max: 9, step: 0.1, v: 7.5 },
      { k: "temp", n: "Усны температур", u: "°C", min: 0.5, max: 25, step: 0.5, v: 5 },
      { k: "dose", n: "Ажлын хлорын тун", u: "мг/л", min: 0.5, max: 12, step: 0.1, v: 6 },
      { k: "q", n: "Урсгал Q", u: "м³/ц", min: 100, max: 1000, step: 10, v: 400 },
      { k: "baf", n: "Контакт савны хаалт", opts: Object.entries(BAF).map(([k, b]) => [k, b.n]), v: "avg" },
      { k: "chv", n: "График", opts: [["bp", "Эргэлтийн цэгийн муруй"], ["tr", "Трасерын F(t) муруй"]], v: "bp" },
    ],
    actions: [{ k: "bp", n: "Эргэлтийн цэгийн цуврал", icon: "drop", pri: true }, { k: "tr", n: "Трасерын туршилт", icon: "timer" }, { k: "ct", n: "CT тооцоолох", icon: "check" }],
    chart: { x: "Хлорын тун, мг/л", y: "Үлдэгдэл хлор, мг/л", type: "both", series: [{ n: "Нийт", c: "#7c3aed" }, { n: "Чөлөөт", c: "#16a34a" }, { n: "Холбоот", c: "#ea580c" }] },
    cols: ["Туршилт", "Cl₂ тун, мг/л", "Чөлөөт, мг/л", "Холбоот, мг/л", "Нийт, мг/л", "t₁₀, мин", "CT, мг·мин/л", "Giardia, log"],
    view: { pos: [0.3, 8.0, 15.2], target: [0.2, 0.5, -0.3] },
    reset() { X.clearRows(); X.result(null); st.s = "idle"; st.q = []; st.bp = null; st.tr = null; st.bfM = {}; st.R = rng(hash("chlor", X.p.nh3, X.p.doc)); BK.forEach((b) => b.v.setColor("#f1f5f9", 0.35));
      buildPath(); PT.forEach((p) => spawn(p, st.t, true)); chartNow(); drawBpLbl(); setL(cm.scr, "Cl₂ — мг/л"); setL(fm.scr, "F = 0.00"); setL(dp.scr, `${nf(+X.p.dose, 1)} мг/л`); },
    onParam(k) {
      if (k === "baf") { buildPath(); PT.forEach((p) => spawn(p, st.t, true)); if (st.s === "tracer") { st.s = "idle"; st.tr = null; X.note("Хаалт солигдсон — трасерын туршилтыг дахин эхлүүлнэ үү"); nextQ(); } }
      if (k === "q" && st.s === "tracer") { st.s = "idle"; st.tr = null; X.note("Урсгал өөрчлөгдсөн — трасерын туршилтыг дахин хийнэ"); nextQ(); }
      if (k === "chv") { chartNow(); return; }
      if ((k === "nh3" || k === "doc") && st.s === "idle") { drawBpLbl(); if (st.bp && st.bp.done) X.note("Шинэ усны найрлагаар эргэлтийн цэгийн цувралыг дахин хийнэ үү"); }
      if (k === "dose") setL(dp.scr, `${nf(+X.p.dose, 1)} мг/л`);
      if (k === "temp" || k === "ph" || k === "dose") X.step(5);
    },
    onAction(k) { if (k === "bp") startBP(); else if (k === "tr") startTR(); else if (k === "ct") recCT(); },
    tick(dt) {
      st.t += dt; st.ph += dt;
      if (st.s === "dose") { const i = Math.floor(st.ph / 0.12);
        if (i !== st.i && i < NB) { st.i = i; const b = BK[i]; if (st.bp[i].d > 0) X.drop([b.x, 1.7, b.z], 0.68, "#fef08a"); }
        if (st.ph > NB * 0.12 + 0.5) { st.s = "react"; st.ph = 0; X.note("2 цагийн харилцан үйлчлэл (хурдасгасан)…"); } }
      else if (st.s === "react") { if (st.ph > 1.4) { st.s = "dpd"; st.ph = 0; st.i = -1; } }
      else if (st.s === "dpd") { const i = Math.floor(st.ph / 0.32);
        if (i !== st.i && i < NB) { st.i = i; const b = BK[i], m = st.bp[i], r = bp(m.d, +X.p.nh3), n1 = 1 + 0.03 * gauss(st.R), n2 = 1 + 0.03 * gauss(st.R);
          m.mf = Math.max(0, r.free * n1 + 0.01 * gauss(st.R)); m.mt = Math.max(m.mf, (r.free + r.comb) * n2 + 0.01 * gauss(st.R)); m.m = true;
          b.v.setColor(mixHex("#f8fafc", "#db2777", clamp(m.mt / 3.5, 0, 1)), 0.45 + 0.35 * clamp(m.mt / 3.5, 0, 1)); setCol(vialM, "color", mixHex("#f8fafc", "#db2777", clamp(m.mt / 3.5, 0, 1)));
          setL(cm.scr, [`Ч ${nf(m.mf, 2)}`, `Н ${nf(m.mt, 2)}`]);
          X.row(["Эргэлтийн цэг", nf(m.d, 2), nf(m.mf, 2), nf(Math.max(0, m.mt - m.mf), 2), nf(m.mt, 2), "—", "—", "—"]); if (X.p.chv !== "tr") chartBP(); }
        if (st.ph > NB * 0.32 + 0.2) finishBP(); }
      else if (st.s === "tracer") { const tr = st.tr, Td = Tdisp(), tt = st.ph / Td * tr.T0, last = tr.pts.length ? tr.pts.at(-1)[0] : -1;
        if (tt - last >= tr.T0 * 0.05 || last < 0) { const f = clamp(Fn(tr.N, tt / tr.T0) + 0.012 * gauss(st.R), 0, 1.02); tr.pts.push([+tt.toFixed(2), +f.toFixed(4)]); st.fmV = f; if (X.p.chv === "tr") X.plotSet(0, tr.pts); }
        if (tt >= 2.5 * tr.T0) finishTR(); }
      placeP(st.t);
      setL(fm.scr, `F = ${nf(st.s === "tracer" ? st.fmV : st.tr ? st.fmV : 0, 2)}`);
      const c = ctNow(); setL(lbT, `T = ${nf(c.T0, 0)} мин · t₁₀ = ${nf(c.t10, 0)} мин${c.meas ? "" : "*"} · CT = ${nf(c.CT, 0)}`);
    },
    read() {
      const c = ctNow(), r = bp(+X.p.dose, +X.p.nh3);
      return [["Төлөв", { idle: "бэлэн", dose: "тунлаж байна", react: "харилцан үйлчлэл", dpd: "DPD хэмжилт", tracer: "трасерын туршилт" }[st.s]],
        ["Ажлын тунд: чөлөөт / холбоот", `${nf(r.free, 2)} / ${nf(r.comb, 2)}`, "мг/л"], ["Эргэлтийн цэг (онол)", nf(demand() + 7.6 * +X.p.nh3, 2), "мг/л"],
        ["HOCl-ийн хувь (pKa)", `${nf(100 * c.hf, 0)} % (${nf(pKa(+X.p.temp), 2)})`], ["T = V/Q · t₁₀", `${nf(c.T0, 1)} · ${nf(c.t10, 1)}${c.meas ? "" : "*"}`, "мин"],
        ["Гарах үлдэгдэл C", `${nf(c.C, 2)} (${c.useFree ? "чөлөөт" : "холбоот"})`, "мг/л"], ["CT / CT₃ шаардлага", `${nf(c.CT, 0)} / ${nf(c.req, 0)}`, "мг·мин/л"],
        ["Giardia · вирус", `${nf(c.logG, 2)} · ${c.useFree ? (c.logV >= 4 ? "≥4" : nf(c.logV, 1)) : "—"}`, "log"], ["ТГМ (24 ц)", nf(c.thm, 0), "мкг/л"]];
    },
    busy: () => st.s !== "idle",
    snap: () => ({ s: st.s, ph: +st.ph.toFixed(2), bf: st.bfM }),
    load(s) {
      if (!s) return;
      if (s.bf && typeof s.bf === "object") for (const k of Object.keys(BAF)) if (Number.isFinite(+s.bf[k])) st.bfM[k] = +s.bf[k];
      if (s.s === "dose" && st.s === "idle") startBP(); else if (s.s === "tracer" && st.s === "idle") startTR();
    },
    dispose() { bpLbl.tex.dispose(); },
  };
  return I;
};

/* ======================= bod — БХХ₅ ба ХХХ ======================= */
MODES.bod = (X) => {
  // Дээж: b5 — БХХ₅ (20 °C), k — 1/хоног (e суурьтай), cod — ХХХ, tkn — Кьельдалийн азот, tn — нитрификац эхлэх хоног,
  // seed — үржүүлэгч шаардлагатай эсэх, tox — хоруу чанар (шингэлэлт багасахад БХХ буурна), do — дээжийн өөрийн DO
  const SM = {
    dom: { n: "Ахуйн бохир ус (ТЦБ-ийн орох ус)", b5: 235, k: 0.23, cod: 520, tkn: 45, tn: 7, seed: false, tox: 0, do: 0.8 },
    dairy: { n: "Сүүний үйлдвэрийн хаягдал ус", b5: 1650, k: 0.30, cod: 2750, tkn: 70, tn: 9, seed: false, tox: 0, do: 0.5 },
    tan: { n: "Арьс ширний үйлдвэр (хромоор идээлэх)", b5: 880, k: 0.16, cod: 3450, tkn: 160, tn: 12, seed: true, tox: 1.8, do: 0.3 },
    efl: { n: "Цэвэрлэсэн бохир ус (гарах)", b5: 16, k: 0.12, cod: 58, tkn: 12, tn: 2, seed: false, tox: 0, do: 5.5 },
  };
  const PS = [0.2, 0.5, 1, 2, 3, 5, 10, 20, 50];
  const M_FAS = 0.2497, A_BL = 25 * 0.25 / M_FAS - 0.1; // FAS-ийн молярь (стандартжуулсан), хоосон туршилт A
  const S = () => SM[X.p.smp];
  const kT = (k) => k * Math.pow(1.047, +X.p.temp - 20);
  // t хоногийн БХХ (мг/л): нүүрстөрөгчийн + (ATU-гүй бол) нитрификацийн
  function bodT(s, t, P, seeded, atu) {
    let L = s.b5 / (1 - Math.exp(-5 * s.k)), y = L * (1 - Math.exp(-kT(s.k) * t));
    if (s.seed && !seeded) y *= 0.18 * clamp(t / 10, 0.2, 1); // үржүүлэгчгүй — хоцрогдол, бичил биетэн бага
    if (s.tox) y /= 1 + s.tox * P / 100 * 50; // хоруу: дээжийн хувь их байх тусам дарангуйлна
    if (!atu && t > s.tn) y += 4.57 * 0.65 * s.tkn * (1 - Math.exp(-0.35 * kT(1) * (t - s.tn)));
    return y;
  }
  const seedB5 = 160, seedC = 6, seedS = 2; // үржүүлэгч (тунгаасан бохир ус) БХХ₅, хяналтын шилэнд 6 мл, дээжийн шилэнд 2 мл

  /* ---- 3D: инкубатор ---- */
  const IX = -5.55, IZ = -1.45, IW = 3.8, IH = 4.3, ID = 2.3, wallC = "#e8edf3";
  X.add(X.box(IW, 0.12, ID, wallC), IX, 0, IZ); X.add(X.box(IW, 0.14, ID, wallC), IX, IH - 0.14, IZ);
  X.add(X.box(0.1, IH, ID, wallC), IX - IW / 2 + 0.05, 0, IZ); X.add(X.box(0.1, IH, ID, wallC), IX + IW / 2 - 0.05, 0, IZ);
  X.add(X.box(IW, IH, 0.1, "#dfe5ec"), IX, 0, IZ - ID / 2 + 0.05);
  X.add(X.box(IW - 0.2, 0.06, ID - 0.15, "#94a3b8", { m: 0.6 }), IX, 2.1, IZ); // тавиур
  X.add(X.box(IW - 0.4, 0.04, 0.3, "#fffbe6", { e: "#fff7cc", ei: 0.9 }), IX, IH - 0.2, IZ - 0.4);
  const top = X.add(X.rbox(IW + 0.04, 0.55, ID + 0.04, 0.05, "#cbd5e1", { r: 0.5 }), IX, IH, IZ); X.tag(top, "БХХ-ийн инкубатор 20 ± 1 °C, харанхуй (фотосинтезгүй)");
  const disp = cplane(2.4, 0.42, 480); disp.mesh.position.set(IX + 0.5, IH + 0.28, IZ + ID / 2 + 0.03); X.g.add(disp.mesh);
  const doorM = acryl(X, 0.22, "#dbeafe"), DOORS = [-1, 1].map((sd) => { const p = new T.Group(); p.position.set(IX + sd * IW / 2, 0.06, IZ + ID / 2 + 0.03); X.g.add(p);
    const d = X.box(IW / 2 - 0.02, IH - 0.1, 0.05, doorM); d.position.x = -sd * (IW / 4); d.renderOrder = 2; p.add(d);
    const h = X.box(0.08, 0.9, 0.1, "#475569", { m: 0.6 }); h.position.set(-sd * (IW / 2 - 0.2), 1.6, 0.08); p.add(h); return { p, sd }; });
  // БХХ-ийн шил 300 мл (зүлгүүртэй бөглөө)
  const bGeo = new T.LatheGeometry([[0.001, 0], [0.33, 0], [0.35, 0.05], [0.35, 0.82], [0.25, 1.02], [0.13, 1.12], [0.12, 1.3], [0.17, 1.36], [0.16, 1.38]].map(([r, y]) => new T.Vector2(r, y)), 30);
  const lGeo = new T.CylinderGeometry(0.32, 0.32, 1, 24); lGeo.translate(0, 0.5, 0);
  const bGlass = acryl(X, 0.25, "#f1f5f9");
  const SLOT = Array.from({ length: 6 }, (_, i) => [-7.0 + i * 0.72, 0, 2.25]);
  const SHELF = Array.from({ length: 6 }, (_, i) => [IX - 1.2 + (i % 3) * 1.2, i < 3 ? 0.12 : 2.16, IZ + 0.1]);
  const BT = ["Б", "Ү", "1", "2", "3", "4"].map((nm, i) => {
    const g = new T.Group(); X.g.add(g); g.position.set(...SLOT[i]);
    const gl = new T.Mesh(bGeo, bGlass); gl.renderOrder = 2; g.add(gl);
    const lm = own(X, "#e0f2fe", { r: 0.15, op: 0.5 }), lq = new T.Mesh(lGeo, lm); lq.position.y = 0.03; lq.scale.y = 0.95; lq.renderOrder = 1; g.add(lq);
    const st0 = X.cyl(0.12, 0.1, 0.16, "#e2e8f0", { r: 0.2 }); st0.position.y = 1.3; g.add(st0);
    const cap = X.cyl(0.16, 0.16, 0.08, "#94a3b8", { r: 0.5 }); cap.position.y = 1.44; g.add(cap);
    const stp = [st0, cap];
    const t = X.text(nm, { w: 0.26, size: 70, color: "#0f172a", bg: "#ffffff", bold: true }); t.position.set(0, 0.5, 0.36); g.add(t);
    X.tag(gl, ["Хоосон (шингэлэх ус)", "Үржүүлэгчийн хяналт", "Дээж — шингэлэлт 1", "Дээж — шингэлэлт 2", "Дээж — шингэлэлт 3", "Дээж — шингэлэлт 4"][i]);
    return { g, lm, lq, stp, i, P: 0, D1: 0, D2: 0, valid: false, bod: 0, on: true };
  });
  // DO мэдрэгчийн хөдөлгөөнт гүүр (автомат хэмжигч)
  [-7.7, -2.85].forEach((x) => { X.add(X.rbox(0.5, 0.1, 0.5, 0.03, "#334155"), x, 0, 2.25); X.add(X.cyl(0.05, 0.05, 2.9, "#c7ccd4", { m: 0.85, r: 0.25 }), x, 0.1, 2.25); });
  const rail = X.box(4.95, 0.12, 0.14, "#64748b", { m: 0.6 }); X.add(rail, -5.275, 2.95, 2.25);
  const car = new T.Group(); X.g.add(car); car.position.set(-3.3, 3.01, 2.25);
  const carB = X.box(0.34, 0.3, 0.3, "#1e293b", { m: 0.4 }); carB.position.y = -0.15; car.add(carB);
  const prb = new T.Group(); car.add(prb); prb.position.y = -0.15;
  const pbody = X.cyl(0.07, 0.07, 1.3, "#111827", { r: 0.4 }); pbody.position.y = -1.3; prb.add(pbody);
  const ptip = X.cyl(0.05, 0.05, 0.12, "#e5e7eb", { m: 0.7 }); ptip.position.y = -1.42; prb.add(ptip);
  X.tag(pbody, "Өөрөө хутгагч оптик DO мэдрэгч (люминесцент, ISO 17289)");
  const dom = X.device({ w: 1.3, h: 0.75, d: 1.0, color: "#e2e8f0", screen: { w: 1.0, h: 0.36, y: 0.5, bg: "#06281d", fg: "#7dffb2", px: 300 } });
  X.add(dom.g, -1.75, 0, 1.15); X.tag(dom.g, "DO метр (мг/л, % ханалт, °C)");
  X.wire([-2.85, 2.95, 2.25], [-1.75, 0.6, 0.68], "#111827", { sag: 0.35, r: 0.02 });
  /* ---- 3D: ХХХ — нээлттэй буцалгалт ба FAS титрлэлт ---- */
  const MX = [-0.05, 1.3, 2.65], MZ = -1.35, FL = [], mantM = own(X, "#3f1d1d", { r: 0.6, e: "#ff3b1f", ei: 0 });
  X.add(X.box(4.2, 0.08, 1.3, "#475569", { m: 0.3 }), 1.3, 0, MZ);
  [-0.9, 3.5].forEach((x) => X.add(X.cyl(0.06, 0.06, 5.4, "#c7ccd4", { m: 0.85, r: 0.25 }), x, 0.08, MZ - 0.55));
  const bar = X.cyl(0.045, 0.045, 4.4, "#c7ccd4", { m: 0.85, r: 0.25 }); bar.rotation.z = -Math.PI / 2; X.add(bar, -0.9, 5.2, MZ - 0.55);
  const NAMES = ["Хоосон", "Дээж", "Давталт"];
  MX.forEach((x, i) => {
    const m = X.add(X.cyl(0.55, 0.48, 0.5, "#374151", { r: 0.6 }), x, 0.08, MZ); X.tag(m, "Халаах мантл (буцалгалт 2 ц, 150 °C)");
    const ring = X.add(new T.Mesh(new T.TorusGeometry(0.42, 0.04, 8, 30), mantM), x, 0.6, MZ); ring.rotation.x = Math.PI / 2;
    const f = X.vessel("rbf", { r: 0.42, color: "#f59e0b", level: 0.45, op: 0.8 }); X.add(f.g, x, 0.36, MZ);
    const nkY = 0.36 + f.h;
    const cnd = X.add(X.cyl(0.12, 0.12, 3.6, acryl(X, 0.3, "#e0f2fe"), { seg: 16 }), x, nkY + 0.02, MZ); cnd.renderOrder = 2;
    X.add(X.cyl(0.045, 0.045, 3.75, acryl(X, 0.4, "#ffffff"), { seg: 10 }), x, nkY - 0.05, MZ);
    X.add(X.box(0.14, 0.12, 0.45, "#475569", { m: 0.5 }), x, 5.14, MZ - 0.33);
    X.add(X.cyl(0.15, 0.15, 0.12, "#475569", { m: 0.5 }), x, 5.14, MZ);
    const hsI = X.tube([[x + 0.12, nkY + 0.3, MZ], [x + 0.35, nkY + 0.2, MZ + 0.1], [x + 0.45, 0.25, MZ + 0.5], [x + 0.5, 0.06, MZ + 0.9]], 0.03, "#2563eb", { r: 0.4 }); X.g.add(hsI);
    const hsO = X.tube([[x - 0.12, nkY + 3.3, MZ], [x - 0.35, nkY + 3.2, MZ + 0.1], [x - 0.45, 3.0, MZ + 0.5], [x - 0.5, 0.06, MZ + 0.9]], 0.03, "#0ea5e9", { r: 0.4 }); X.g.add(hsO);
    X.tag(cnd, "Либихийн хөргөгч (буцаах) — уур конденсацлагдаж буцна");
    const bb = X.bubbles({ parent: f.g, r: 0.25, y0: 0.15, y1: () => f.y, size: 0.035, n: 26, speed: 1.2, color: "#fde68a" });
    FL.push({ f, bb, x, nm: NAMES[i] });
  });
  const lbBoil = X.label("Буцалгалт 2 ц", [1.3, 5.45, MZ - 0.55]);
  // Титрлэлт
  const SX = 5.65, SZ = 0.45;
  const hp = X.hotplate({ stir: true }); X.add(hp.g, SX, 0, SZ); X.tag(hp.g, "Соронзон хутгагч");
  const er = X.vessel("flask", { r: 0.6, h: 1.05, color: "#0f766e", level: 0.35, op: 0.8 }); X.add(er.g, SX, hp.topY, SZ);
  X.add(X.rbox(0.9, 0.12, 0.9, 0.03, "#334155"), SX, 0, SZ - 1.75); X.add(X.cyl(0.06, 0.06, 6.9, "#c7ccd4", { m: 0.85, r: 0.25 }), SX, 0.12, SZ - 1.75);
  const arm = X.add(X.cyl(0.035, 0.035, 1.75, "#c7ccd4", { m: 0.85, r: 0.25 }), SX, 5.6, SZ - 1.75); arm.rotation.x = Math.PI / 2;
  X.add(X.box(0.2, 0.22, 0.2, "#374151", { m: 0.5 }), SX, 5.49, SZ - 1.75); X.add(X.box(0.26, 0.22, 0.16, "#475569", { m: 0.4 }), SX, 5.49, SZ - 0.04);
  const bur = X.vessel("burette", { r: 0.085, h: 4.6, color: "#fde68a", level: 1, op: 0.7, marks: 50, every: 10 }); X.add(bur.g, SX, 1.85, SZ);
  X.tag(bur.g, "Бюретк 50 мл — FAS 0.25 М (Мор давс)");
  const fasB = X.add(X.bottle({ label: "FAS 0.25 М", color: "#e5e7eb", h: 1.15, r: 0.33, amber: false }), 7.4, 0, -1.6);
  const ferB = X.add(X.bottle({ label: "Ферроин", color: "#9a3412", h: 0.7, r: 0.22 }), 7.45, 0, -0.65);
  X.tag(fasB, "Төмрийн аммонийн сульфат Fe(NH₄)₂(SO₄)₂ 0.25 М — K₂Cr₂O₇-оор өдөр бүр стандартжуулна"); X.tag(ferB, "Ферроин заагч: цэнхэр-ногоон → улаан хүрэн");
  X.label("Инкубатор 20 °C", [IX, IH + 0.75, IZ]); X.label("DO мэдрэгч", [-5.3, 3.35, 2.25]); X.label("FAS титрлэлт", [SX + 0.9, 2.3, SZ + 0.2]);
  const lbBig = X.label("", [SX + 1.25, 1.05, SZ + 0.9], { cls: "big" });

  /* ---- төлөв ---- */
  const st = { s: "idle", ph: 0, i: -1, day: 0, dur: 0, R: rng(9), door: 0, doorT: 0, carX: -3.3, carT: -3.3, dip: 0, dipT: 0, last: null, cod: null, curve: null, ti: -1, burL: 1, burT: 1, heat: 0 };
  // ХХХ-ын төлөв (буцалгалт, титрлэлт) — инкубатороос үл хамааран зэрэг явна; БХХ/муруй нэг инкубатор, DO мэдрэгч ашиглах тул дараалалд орно
  const cs = { s: "idle", ph: 0, ti: -1 }, BQ = [], QN = { bod: "БХХ туршилт", curve: "БХХ-ийн муруй" };
  function enqueue(k) { if ((k === "curve") === (st.s === "curve")) { X.note(`«${QN[k]}» явагдаж байна`); return; } if (!BQ.includes(k)) BQ.push(k); X.note(`«${QN[k]}» дараалалд орлоо — инкубатор чөлөөлөгдмөгц эхэлнэ`); }
  function nextQ() { const k = BQ.shift(); if (k === "bod") startBOD(); else if (k === "curve") startCurve(); }
  const Psets = () => { const p = +X.p.p; return [p / 2, p, 2 * p, 4 * p].map((v) => Math.min(100, v)); };
  function drawDisp(line2) { const c = disp.ctx, W = disp.W, H = disp.H; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    tx(c, `${nf(+X.p.temp, 1)} °C`, 18, H / 2, { s: 44, w: 800, m: true, c: "#fca5a5" }); tx(c, line2 || "", W - 16, H / 2, { s: 30, w: 700, m: true, c: "#7dffb2", a: "right" }); disp.refresh(); }
  const doorTo = (v) => { st.doorT = v; };
  function posBottles(f) { // f: 0 — тавцан дээр, 1 — инкубаторт (хаалганы гадна завсрын цэгээр)
    BT.forEach((b, i) => { const a = SLOT[i], c = SHELF[i], k = clamp(f * 1.6 - (i < 3 ? 0 : 0.6) * (f < 1 ? 1 : 0), 0, 1), e = ease(k);
      const mid = [lerp(a[0], c[0], 0.5), Math.max(a[1], c[1]) + 0.35, IZ + ID / 2 + 0.75];
      const p = e < 0.5 ? [lerp(a[0], mid[0], e * 2), lerp(a[1], mid[1], e * 2), lerp(a[2], mid[2], e * 2)] : [lerp(mid[0], c[0], e * 2 - 1), lerp(mid[1], c[1], e * 2 - 1), lerp(mid[2], c[2], e * 2 - 1)];
      b.g.position.set(p[0], p[1], p[2]); });
  }
  function startBOD() {
    if (st.s !== "idle") { enqueue("bod"); return; }
    const s = S(), ps = Psets(), seeded = !!X.p.seed, dsat = doSatUB(20);
    st.R = rng(hash("bod", X.p.smp, X.p.p, X.p.seed, X.p.atu, X.p.temp, X.p.days));
    BT.forEach((b, i) => { b.on = i !== 1 || seeded; b.g.visible = b.on; b.g.position.set(...SLOT[i]);
      b.P = i === 0 ? 0 : i === 1 ? seedC / 300 * 100 : ps[i - 2];
      const pf = b.P / 100; b.D1 = Math.min(dsat + 0.1, (1 - pf) * (dsat - 0.05) + pf * (i === 1 ? 2.5 : s.do)) + 0.03 * gauss(st.R);
      b.lm.opacity = 0.35 + 0.4 * clamp(pf * (i === 1 ? 0.3 : s.cod / 800), 0, 0.9); setCol(b.lm, "color", i === 1 ? "#d6d3c4" : mixHex("#e0f2fe", X.p.smp === "tan" ? "#7c6a58" : X.p.smp === "dairy" ? "#f5f5f4" : "#b8a98a", clamp(pf * 3, 0, 1))); b.lq.scale.y = 0.02; });
    st.s = "fill"; st.ph = 0; st.i = -1; st.dur = +X.p.days; X.step(0);
  }
  function d2Of(b) {
    const s = S(), seeded = !!X.p.seed, days = st.dur, pf = b.P / 100;
    let dep = 0.08 + 0.02 * days / 5; // шингэлэх усны хэрэглээ (≤ 0.2)
    if (b.i === 1) dep += pf * seedB5 * (1 - Math.exp(-0.23 * days)) / (1 - Math.exp(-1.15));
    else if (b.i > 1) { dep += pf * bodT(s, days, b.P, seeded, !!X.p.atu); if (seeded) dep += seedS / 300 * seedB5 * (1 - Math.exp(-0.23 * days)) / (1 - Math.exp(-1.15)); }
    return Math.max(0.04 + 0.03 * st.R(), b.D1 - dep + 0.04 * gauss(st.R));
  }
  function finishBOD() {
    const seeded = !!X.p.seed, B = BT[0], SC0 = BT[1], f = seedS / seedC, s = S();
    const seedCorr = seeded ? (SC0.D1 - SC0.D2) * f : 0, valid = [];
    X.row(["БХХ", "Б (хоосон)", "—", nf(B.D1, 2), nf(B.D2, 2), "—", B.D1 - B.D2 <= 0.2 ? "ΔDO ≤ 0.2 — хэвийн" : "ΔDO > 0.2 — шингэлэх ус бохир!"]);
    if (seeded) X.row(["БХХ", "Ү (үржүүлэгч)", `${seedC} мл`, nf(SC0.D1, 2), nf(SC0.D2, 2), "—", `засвар ${nf(seedCorr, 2)} мг/л (f = ${nf(f, 2)})`]);
    BT.slice(2).forEach((b) => { const dep = b.D1 - b.D2, ok = dep >= 2 && b.D2 >= 1, v = ((dep - seedCorr) / (b.P / 100)); b.bod = v; b.valid = ok; if (ok) valid.push(v);
      X.row(["БХХ" + (st.dur === 5 ? "₅" : `(${st.dur})`), `шил ${b.i - 1}`, `${nf(b.P, b.P < 1 ? 2 : 1)} %`, nf(b.D1, 2), nf(b.D2, 2), nf(v, 0), ok ? "хүчинтэй" : dep < 2 ? "ΔDO < 2 — хүчингүй" : "D₂ < 1 — хүчингүй"]); });
    const avg = valid.length ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
    st.last = { avg, n: valid.length, smp: X.p.smp, days: st.dur, P: Psets() };
    if (avg != null && st.dur === 5) X.plotSet(2, [[5, +avg.toFixed(1)]]);
    const tox = s.tox && valid.length >= 2 && valid[0] > valid.at(-1) * 1.15;
    let html = `<b>${s.n}</b>: ` + (avg != null ? `БХХ${st.dur === 5 ? "₅" : `<sub>${st.dur}</sub>`} = <b>${nf(avg, 0)} мг/л</b> (${valid.length} хүчинтэй шилний дундаж; ΔDO ≥ 2, D₂ ≥ 1 мг/л). ` : "<b>Хүчинтэй шил алга</b> — шингэлэлтийг өөрчил: ΔDO хэт бага бол дээжийн хувийг нэмж, D₂ < 1 бол бууруулна. ");
    html += `D₁ ≈ ${nf(BT[0].D1, 2)} мг/л — 1350 м өндөрт (P ≈ ${nf(P_UB, 1)} кПа) 20 °C-ийн ханалт ${nf(doSatUB(20), 2)} мг/л (далайн түвшинд 9.09). `;
    if (s.seed && !seeded) html += "Үйлдвэрийн дээж ариун/хоруу тул бичил биетэнгүй — <b>үржүүлэгч нэмээгүй тул БХХ хэт бага</b> гарлаа. ";
    if (tox) html += "Дээжийн хувь ихсэхэд тооцоолсон БХХ буурч байна — хоруу (Cr³⁺, сульфид) дарангуйлал; илүү шингэлсэн шилний утгыг авна. ";
    if (!X.p.atu && st.dur > s.tn) html += "ATU нэмээгүй, урт инкубаци — нитрификацийн хэрэглээ (NБХХ) орсон. ";
    if (st.cod && st.cod.v > 0 && st.cod.smp === st.last.smp) html += `БХХ₅/ХХХ = ${avg != null ? nf(avg / st.cod.v, 2) : "—"}.`;
    X.result(html); X.step(3); X.sync();
  }
  function startCurve() {
    if (st.s !== "idle") { enqueue("curve"); return; }
    st.curve = { pts: [], fit: null }; st.R = rng(hash("curve", X.p.smp, X.p.atu, X.p.temp, X.p.seed)); X.plotSet(0, []); X.plotSet(1, []);
    st.s = "curve"; st.ph = 0; st.ti = -1; doorTo(0); X.step(4);
  }
  function fitCurve(pts) { // Lt = L(1 − e^(−kt)): k-г сүлжээгээр, L-ийг хамгийн бага квадратаар
    let best = null;
    for (let k = 0.03; k <= 0.8; k += 0.0025) { let sf = 0, sy = 0; for (const [t, y] of pts) { const f = 1 - Math.exp(-k * t); sf += f * f; sy += f * y; } const L0 = sy / (sf || 1); let e = 0; for (const [t, y] of pts) { const r = y - L0 * (1 - Math.exp(-k * t)); e += r * r; } if (!best || e < best.e) best = { k, L: L0, e }; }
    return best;
  }
  function finishCurve() {
    const s = S(), atu = !!X.p.atu, all = st.curve.pts, use = atu ? all : all.filter(([t]) => t <= s.tn), fit = fitCurve(use.length >= 4 ? use : all);
    st.curve.fit = fit; const line = []; for (let t = 0; t <= 20.001; t += 0.5) line.push([t, +(fit.L * (1 - Math.exp(-fit.k * t))).toFixed(1)]); X.plotSet(1, line);
    const b5 = fit.L * (1 - Math.exp(-5 * fit.k));
    X.result(`<b>БХХ-ийн муруй</b> (${s.n}, ${nf(+X.p.temp, 0)} °C${atu ? ", ATU" : ""}): тохируулга L = <b>${nf(fit.L, 0)} мг/л</b>, k = <b>${nf(fit.k, 3)} хоног⁻¹</b> (e суурь; 10 суурьтай k₁₀ = ${nf(fit.k / 2.303, 3)}), ` +
      `БХХ₅/L = ${nf(b5 / fit.L, 2)}. ${atu ? "Нитрификацийг ATU-аар дарсан — зөвхөн нүүрстөрөгчийн БХХ (CBOD)." : `${s.tn}-р хоногоос хойш нитрификацийн хоёр дахь шат (NBOD ≈ 4.57 мг O₂/мг NH₄⁺-N) — тохируулгыг ${s.tn} хоног хүртэлх цэгээр хийсэн.`} ` +
      `Температурын засвар k_T = k₂₀·1.047^(T−20).`);
    X.step(4); X.sync();
  }
  function startCOD() {
    if (cs.s !== "idle") { X.note("ХХХ-ын шинжилгээ явагдаж байна"); return; }
    const s = S(), V = +X.p.vc, R2 = rng(hash("cod", X.p.smp, V));
    const codT = s.cod * (1 + 0.025 * gauss(R2)), codD = s.cod * (1 + 0.025 * gauss(R2)), need = (c) => c * V / 8000; // мэкв
    const ex = (c) => 6.25 - need(c) - 0.025;
    st.cod = { V, smp: X.p.smp, A: A_BL + 0.05 * gauss(R2), B: [codT, codD].map((c) => ex(c) > 6.25 * 0.25 ? ex(c) / M_FAS + 0.04 * gauss(R2) : null), c: [codT, codD], v: 0 };
    FL.forEach((f, i) => { f.f.setColor(i === 0 ? "#f59e0b" : (st.cod.B[i - 1] == null ? "#15803d" : mixHex("#f59e0b", "#a3a635", clamp(need(st.cod.c[i - 1]) / 6.25, 0, 1))), 0.8); f.f.setLevel(0.45); });
    cs.s = "reflux"; cs.ph = 0; cs.ti = -1; X.step(5);
  }
  function finishCOD() {
    const c = st.cod, s = S(), vals = c.B.filter((b) => b != null).map((B) => (c.A - B) * M_FAS * 8000 / c.V);
    c.v = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : NaN;
    const b5 = st.last && st.last.smp === X.p.smp && st.last.avg != null ? st.last.avg : null, r = b5 != null ? b5 / c.v : NaN;
    const cls = !Number.isFinite(r) ? "" : r > 0.5 ? "биологийн аргаар <b>амархан задарна</b>" : r >= 0.3 ? "биологийн аргаар <b>дунд зэрэг</b> задарна" : "<b>хүндээр задарна</b> — физик-химийн урьдчилсан цэвэрлэгээ (коагуляци, исэлдүүлэлт) шаардлагатай";
    if (!vals.length) X.result(`<b>Дихромат хүрэлцээгүй</b> — колбын уусмал ногоон болсон (Cr₂O₇²⁻ бүгд Cr³⁺ болж), ХХХ хэт өндөр. V = ${nf(c.V, 0)} мл-ийг бууруулж (шингэлж) давтана.`);
    else X.result(`<b>ХХХ = (A − B)·M·8000/V</b> = (${nf(c.A, 2)} − ${nf(c.B.find((b) => b != null), 2)})·${M_FAS}·8000/${nf(c.V, 0)} ≈ <b>${nf(c.v, 0)} мг O₂/л</b> (хоёр колбын дундаж). ` +
      (b5 != null ? `БХХ₅/ХХХ = ${nf(b5, 0)}/${nf(c.v, 0)} = <b>${nf(r, 2)}</b> — ${cls}.` : "БХХ₅-ийг мөн хэмжвэл задрах чанарыг (БХХ₅/ХХХ) үнэлнэ.") + (X.p.smp === "tan" ? " Арьс ширний усанд Cl⁻ их — HgSO₄ (10:1) нэмж хлоридын саадыг арилгана." : ""));
    X.step(6); X.sync();
  }

  const I = {
    title: "БХХ₅ ба ХХХ — биохимийн ба химийн хүчилтөрөгчийн хэрэгцээ",
    goal: "Бохир усны <b>БХХ₅</b>-ыг шингэлэлтийн аргаар (SM 5210 B) — 300 мл шил, үржүүлэгч, 20 °C-ийн инкубатор, DO мэдрэгчээр; <b>БХХ-ийн муруйгаас</b> L ба k-г; <b>ХХХ</b>-ыг дихроматын буцалгалт ба FAS титрлэлтээр (SM 5220 B) тодорхойлж, <b>БХХ₅/ХХХ</b> харьцаагаар биологийн задралыг үнэлэх (ахуйн, сүүний, арьс ширний ус).",
    kit: ["БХХ-ийн шил 300 мл (зүлгүүртэй бөглөө, усан битүүмж) × 6", "Инкубатор 20 ± 1 °C (харанхуй)", "Оптик DO мэдрэгч, DO метр", "Шингэлэх ус (фосфатын буфер, MgSO₄, CaCl₂, FeCl₃), үржүүлэгч, ATU (нитрификацийн дарангуйлагч)", "Буцалгах колб 500 мл, Либихийн хөргөгч, халаах мантл", "K₂Cr₂O₇ 0.04167 М, H₂SO₄ + Ag₂SO₄, HgSO₄, FAS 0.25 М, ферроин, бюретк 50 мл"],
    theory: "<p><b>БХХ₅</b> = [(D₁ − D₂) − (B₁ − B₂)·f] / P (мг/л); D₁, D₂ — дээжийн шилний эхний ба 5 хоногийн DO, B₁ − B₂ — үржүүлэгчийн хяналтын хэрэглээ, f — үржүүлэгчийн харьцаа, P — шил дэх дээжийн хэсэг. Хүчинтэй: ΔDO ≥ 2 мг/л ба D₂ ≥ 1 мг/л; хоосон шилний хэрэглээ ≤ 0.2 мг/л.</p>" +
      "<p><b>Кинетик</b>: БХХ<sub>t</sub> = L(1 − e<sup>−kt</sup>), k₂₀ ≈ 0.1–0.4 хоног⁻¹, k<sub>T</sub> = k₂₀·1.047<sup>T−20</sup>. 6–10 хоногоос нитрификац (NH₄⁺ → NO₃⁻, 4.57 г O₂/г N) нэмэгдэнэ — ATU-аар дарна.</p>" +
      "<p><b>ХХХ</b>: Cr₂O₇²⁻ + 14H⁺ + 6e⁻ → 2Cr³⁺ + 7H₂O (Ag⁺ катализатор, 2 ц буцалгалт); илүүдэл дихроматыг Fe²⁺-ээр титрлэнэ: Cr₂O₇²⁻ + 6Fe²⁺ + 14H⁺ → 2Cr³⁺ + 6Fe³⁺ + 7H₂O. ХХХ = (A − B)·M·8000/V, A — хоосон, B — дээжийн FAS (мл), 8000 = 8 г O₂/экв × 1000.</p>" +
      "<p><b>Задрал</b>: БХХ₅/ХХХ &gt; 0.5 — амархан, 0.3–0.5 — дунд, &lt; 0.3 — хүнд. Өндөрт (УБ 1350 м) хүчилтөрөгчийн ханалт ≈ 15 % бага — D₁ ≈ 7.7 мг/л.</p>",
    safety: "Буцалгах уусмал нь төвлөрсөн H₂SO₄ + Ag₂SO₄ + HgSO₄ (мөнгөн ус — хортой): татах шүүгээнд, нүүрний хамгаалалт, бээлийтэй; хүчлийг усанд нэмнэ (эсрэгээр биш). Буцалгахын өмнө буцлах чулуу хийнэ. Мөнгөн ус, хромын хаягдлыг тусад нь цуглуулна. Бохир ус — халдвартай, бээлий, гар угаах.",
    steps: ["Дээж, шингэлэлт (P), үржүүлэгч, ATU-г сонгож шилнүүдийг дүүргэнэ, D₁-ийг хэмжинэ.", "Шилнүүдийг 20 °C-ийн инкубаторт 5 хоног харанхуйд байлгана.", "D₂-ийг хэмжиж ΔDO ≥ 2, D₂ ≥ 1 нөхцөлийг шалгана.", "Хүчинтэй шилнүүдээс БХХ₅-ыг (үржүүлэгчийн засвартай) тооцно.", "20 хоногийн БХХ-ийн муруйг байгуулж L, k-г тохируулна.", "Дихроматаар 2 ц буцалгаж, FAS-аар титрлэн ХХХ-ыг тооцно.", "БХХ₅/ХХХ-аар биологийн задралыг үнэлж, дээжүүдийг харьцуулна."],
    params: [
      { k: "smp", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v.n]), v: "dom" },
      { k: "p", n: "Дээжийн хувь P (2-р шил; бусад ×½, ×2, ×4)", opts: PS.map((v) => [String(v), `${v} %  (${nf(v * 3, v * 3 < 10 ? 1 : 0)} мл / 300 мл)`]), v: "2" },
      { k: "seed", n: "Үржүүлэгч нэмэх", bool: true, v: false },
      { k: "atu", n: "Нитрификацийн дарангуйлагч (ATU)", bool: true, v: true },
      { k: "temp", n: "Инкубаторын температур", u: "°C", min: 15, max: 25, step: 0.5, v: 20 },
      { k: "days", n: "Инкубацийн хугацаа", opts: [["5", "5 хоног (БХХ₅)"], ["7", "7 хоног (БХХ₇)"], ["3", "3 хоног"]], v: "5" },
      { k: "vc", n: "ХХХ-ын дээжийн эзэлхүүн V (50 мл хүртэл шингэлнэ)", opts: [["50", "50 мл"], ["20", "20 мл"], ["10", "10 мл"], ["5", "5 мл"], ["2", "2 мл"]], v: "20" },
    ],
    actions: [{ k: "bod", n: "БХХ туршилт", icon: "timer", pri: true }, { k: "curve", n: "БХХ-ийн муруй (20 хоног)", icon: "search" }, { k: "cod", n: "ХХХ (дихромат)", icon: "fire" }],
    chart: { x: "Хугацаа t, хоног", y: "БХХ_t, мг/л", series: [{ n: "Хэмжсэн", c: "#2563eb" }, { n: "L(1 − e^(−kt))", c: "#94a3b8" }, { n: "БХХ₅ (шингэлэлт)", c: "#e11d48" }], xr: [0, 20], yr: [0, null] },
    cols: ["Шинжилгээ", "Шил / колб", "P / V", "D₁ · A", "D₂ · B", "Үр дүн, мг/л", "Тэмдэглэл"],
    view: { pos: [0.1, 8.6, 19.6], target: [0, 2.2, 0] },
    reset() { X.clearRows(); X.result(null); X.plotClear(); st.s = "idle"; cs.s = "idle"; BQ.length = 0; st.last = null; st.cod = null; st.curve = null; st.door = st.doorT = 0; DOORS.forEach((d) => (d.p.rotation.y = 0));
      BT.forEach((b, i) => { b.on = i !== 1 || !!X.p.seed; b.g.visible = b.on; b.g.position.set(...SLOT[i]); b.lq.scale.y = 0.95; setCol(b.lm, "color", "#e0f2fe"); b.lm.opacity = 0.5; });
      FL.forEach((f, i) => { f.f.setColor(i === 0 ? "#f59e0b" : "#d6a23a", 0.8); f.bb.set(0); }); er.setColor("#0f766e", 0.8); bur.setLevel(1); st.burL = st.burT = 1; mantM.emissiveIntensity = 0;
      drawDisp("бэлэн"); setL(dom.scr, `${nf(doSatUB(20), 2)} мг/л`); setL(lbBig, ""); lbBig.show(false); lbBoil.show(false); },
    onParam(k) {
      if (k === "temp") drawDisp(st.s === "inc" ? `хоног ${nf(st.day, 1)}` : "бэлэн");
      if (k === "seed" && st.s === "idle") { BT[1].on = !!X.p.seed; BT[1].g.visible = BT[1].on; }
      if (st.s !== "idle" && (k === "smp" || k === "p" || k === "seed" || k === "atu" || k === "days")) X.note("Энэ өөрчлөлт дараагийн шинжилгээнд үйлчилнэ");
      if (k === "smp" || k === "p") X.step(0);
    },
    onAction(k) { if (k === "bod") startBOD(); else if (k === "curve") startCurve(); else if (k === "cod") startCOD(); },
    tick(dt, t) {
      st.ph += dt;
      if (st.s === "fill") { BT.forEach((b) => { b.lq.scale.y = Math.min(0.95, b.lq.scale.y + dt * 1.2); }); if (st.ph > 0.9) { st.s = "d1"; st.ph = 0; st.i = -1; } }
      else if (st.s === "d1" || st.s === "d2") {
        const i = Math.floor(st.ph / 0.55), b = BT[i];
        if (i < 6 && i !== st.i) { st.i = i; if (b.on) { st.carT = SLOT[i][0]; } }
        if (i < 6 && BT[i].on) { const loc = st.ph - i * 0.55; st.dipT = loc > 0.12 && loc < 0.45 && Math.abs(st.carX - SLOT[i][0]) < 0.05 ? 1 : 0;
          if (loc > 0.3 && !b._r) { b._r = true; if (st.s === "d2") b.D2 = d2Of(b); setL(dom.scr, `${nf(st.s === "d1" ? b.D1 : b.D2, 2)} мг/л`); } }
        if (st.ph > 6 * 0.55 + 0.2) { BT.forEach((q) => (q._r = false)); st.carT = -3.3; st.dipT = 0;
          if (st.s === "d1") { st.s = "in"; st.ph = 0; doorTo(1); X.step(0); } else { st.s = "idle"; finishBOD(); nextQ(); } } }
      else if (st.s === "in") { posBottles(clamp((st.ph - 0.6) / 1.4, 0, 1)); if (st.ph > 2.1) { doorTo(0); st.s = "inc"; st.ph = 0; st.day = 0; } }
      else if (st.s === "inc") { st.day = Math.min(st.dur, st.ph * 1.2); drawDispT(); if (st.day >= st.dur) { st.s = "out"; st.ph = 0; doorTo(1); X.step(1); } }
      else if (st.s === "out") { posBottles(1 - clamp((st.ph - 0.6) / 1.4, 0, 1)); if (st.ph > 2.1) { doorTo(0); st.s = "d2"; st.ph = 0; st.i = -1; X.step(2); } }
      else if (st.s === "curve") { const day = Math.floor(st.ph / 0.33);
        if (day !== st.ti && day <= 20) { st.ti = day; const s = S(), P = +X.p.p, y = day === 0 ? 0 : Math.max(0, bodT(s, day, P, !!X.p.seed, !!X.p.atu) * (1 + 0.03 * gauss(st.R)) + 0.5 * gauss(st.R));
          st.curve.pts.push([day, +y.toFixed(1)]); X.plotSet(0, st.curve.pts); st.day = day; drawDispT(); }
        if (st.ph > 21 * 0.33) { st.s = "idle"; finishCurve(); drawDisp("бэлэн"); nextQ(); } }
      cs.ph += dt;
      if (cs.s === "reflux") { st.heat = Math.min(1, st.heat + dt * 2); FL.forEach((f) => f.bb.set(0.8)); lbBoil.show(true); setL(lbBoil, `Буцалгалт ${nf(Math.min(2, cs.ph / 3 * 2), 1)} / 2 ц`);
        if (cs.ph > 3) { cs.s = "tit"; cs.ph = 0; cs.ti = -1; FL.forEach((f) => f.bb.set(0)); lbBoil.show(false); } }
      else if (cs.s === "tit") { const i = Math.floor(cs.ph / 1.7), loc = cs.ph - i * 1.7, c = st.cod;
        if (i < 3) { const vol = i === 0 ? c.A : c.B[i - 1];
          if (i !== cs.ti) { cs.ti = i; st.burL = 1; bur.setLevel(1); er.setColor(vol == null ? "#15803d" : "#0f766e", 0.8); er.setLevel(0.35); FL[i].f.setLevel(0.08); }
          if (vol != null) { const k = clamp(loc / 1.3, 0, 1); bur.setLevel(1 - (vol / 50) * k); if (k >= 1 && !c["_" + i]) { c["_" + i] = 1; er.setColor("#9a3412", 0.85);
            const cod = i === 0 ? null : (c.A - vol) * M_FAS * 8000 / c.V;
            X.row(["ХХХ", FL[i].nm, `${nf(c.V, 0)} мл`, i === 0 ? nf(c.A, 2) : nf(c.A, 2), i === 0 ? "—" : nf(vol, 2), i === 0 ? "—" : nf(cod, 0), i === 0 ? "хоосон (A)" : "ферроин: ногоон → улаан хүрэн"]); }
            if (k < 1 && k > 0.85) er.setColor(mixHex("#0f766e", "#9a3412", (k - 0.85) / 0.15), 0.8);
            lbBig.show(true); setL(lbBig, `FAS ${nf(vol * clamp(loc / 1.3, 0, 1), 2)} мл`); }
          else if (!c["_" + i]) { c["_" + i] = 1; X.row(["ХХХ", FL[i].nm, `${nf(c.V, 0)} мл`, nf(c.A, 2), "—", "—", "дихромат дутсан (ногоон)"]); } }
        if (cs.ph > 3 * 1.7 + 0.3) { cs.s = "idle"; finishCOD(); lbBig.show(false); } }
      if (cs.s !== "reflux") st.heat = Math.max(0, st.heat - dt * 0.5);
      mantM.emissiveIntensity = st.heat * 1.6;
      st.door = lerp(st.door, st.doorT, Math.min(1, dt * 4)); DOORS.forEach((d) => (d.p.rotation.y = d.sd * st.door * 2.2));
      st.carX = lerp(st.carX, st.carT, Math.min(1, dt * 7)); car.position.x = st.carX;
      st.dip = lerp(st.dip, st.dipT, Math.min(1, dt * 9)); prb.position.y = -0.15 - st.dip * 0.75;
      hp.set(cs.s === "tit" ? 0.25 : 0); const open = st.s === "d1" || st.s === "d2"; BT.forEach((b) => b.stp.forEach((m) => (m.visible = !open))); void t;
    },
    read() {
      const s = S(), r = [["Төлөв", { idle: "бэлэн", fill: "шил дүүргэж байна", d1: "D₁ хэмжилт", in: "инкубаторт хийж байна", inc: `инкубаци ${nf(st.day, 1)} хоног`, out: "гаргаж байна", d2: "D₂ хэмжилт", curve: `муруй: ${st.day} хоног` }[st.s] + (BQ.length ? ` (дараалал: ${BQ.map((k) => QN[k]).join(", ")})` : "")],
        ["ХХХ", { idle: st.cod ? "дууссан" : "—", reflux: `буцалгалт ${nf(Math.min(2, cs.ph / 3 * 2), 1)} / 2 ц`, tit: "FAS титрлэлт" }[cs.s]],
        ["DO ханалт 20 °C (1350 м)", nf(doSatUB(20), 2), "мг/л"], ["Шингэлэлт P", Psets().map((v) => nf(v, v < 1 ? 2 : 1)).join(" · "), "%"], ["k_T (дээж)", nf(kT(s.k), 3), "хоног⁻¹"]];
      if (st.last && st.last.avg != null) r.push([st.last.days === 5 ? "БХХ₅" : `БХХ${st.last.days}`, nf(st.last.avg, 0), "мг/л"]);
      if (st.cod && Number.isFinite(st.cod.v) && st.cod.v > 0) r.push(["ХХХ", nf(st.cod.v, 0), "мг/л"]);
      if (st.last && st.last.avg != null && st.cod && st.cod.v > 0 && st.cod.smp === st.last.smp) r.push(["БХХ₅/ХХХ", nf(st.last.avg / st.cod.v, 2)]);
      if (st.curve && st.curve.fit) r.push(["L · k", `${nf(st.curve.fit.L, 0)} · ${nf(st.curve.fit.k, 3)}`]);
      return r;
    },
    busy: () => st.s !== "idle" || cs.s !== "idle",
    snap: () => ({ s: st.s, ph: +st.ph.toFixed(2), c: cs.s }),
    load(s) { if (!s) return;
      if (st.s === "idle") { if (["fill", "d1", "in", "inc", "out", "d2"].includes(s.s)) startBOD(); else if (s.s === "curve") startCurve(); }
      if (cs.s === "idle" && (s.c === "reflux" || s.c === "tit")) startCOD(); },
    dispose() { disp.tex.dispose(); bGeo.dispose(); lGeo.dispose(); },
  };
  function drawDispT() { drawDisp(`хоног ${nf(st.day, st.s === "curve" ? 0 : 1)}`); }
  return I;
};

/* ======================= asp — идэвхтэй лагийн байгууламж ======================= */
MODES.asp = (X) => {
  // M&E (БХХ-ээр): k = 5 г БХХ/г VSS·хон, Ks = 60 мг/л, Y = 0.6, kd = 0.06 1/хон, fd = 0.15; нитрификаторууд μn = 0.75, Kn = 0.74, bn = 0.08, Ko = 0.5
  const KIN = { k: 5.0, Ks: 60, Y: 0.6, kd: 0.06, fd: 0.15, un: 0.75, Kn: 0.74, bn: 0.08, Ko: 0.5, Yn: 0.12 };
  const PRIM_BOD = 0.32, PRIM_TSS = 0.6, TKN0 = 50, X0I = 25, VSSR = 0.8, LIM = 20;
  function ss(o) { // тогтвортой горим
    const t = o.T, th = o.hrt / 24, sc = o.srt, Q = o.Q;
    const k = KIN.k * Math.pow(1.07, t - 20), kd = KIN.kd * Math.pow(1.04, t - 20), Y = KIN.Y, S0 = o.s0 * (1 - PRIM_BOD);
    const den = sc * (Y * k - kd) - 1, wash = den <= 0;
    const S = wash ? S0 : Math.min(S0, KIN.Ks * (1 + kd * sc) / den);
    const XH = wash ? 0 : sc * Y * (S0 - S) / (th * (1 + kd * sc)), XD = KIN.fd * kd * XH * sc, Xi = X0I * sc / th;
    const un = KIN.un * Math.pow(1.07, t - 20) * o.DO / (KIN.Ko + o.DO), bn = KIN.bn * Math.pow(1.04, t - 20), Kn = KIN.Kn * Math.pow(1.053, t - 20);
    const N0 = TKN0 * 0.9, dn = sc * (un - bn) - 1, nit = dn > 0;
    const Pbio = Y * (S0 - S) / (1 + kd * sc) * (1 + KIN.fd * kd * sc); // мг VSS/л (урсгалд)
    const Navail = Math.max(1, N0 - 0.12 * Pbio);
    const N = nit ? Math.min(Navail, Kn * (1 + bn * sc) / dn) : Navail, NOx = Math.max(0, Navail - N);
    const XN = nit ? sc * KIN.Yn * NOx / (th * (1 + bn * sc)) : 0;
    const MLVSS = XH + XD + Xi + XN, MLSS = MLVSS / VSSR, FM = S0 / Math.max(1e-6, th * MLVSS);
    let svi = 95 + 70 * clamp((0.12 - FM) / 0.1, 0, 1) * (0.6 + 0.4 * clamp((14 - t) / 8, 0, 1)) + 90 * clamp((1.2 - o.DO) / 0.9, 0, 1) * clamp(FM / 0.3, 0.3, 1.5) + 70 * clamp((FM - 0.6) / 0.6, 0, 1);
    svi = clamp(svi, 60, 400);
    const Xr = 0.9e6 / svi, R = MLSS < Xr * 0.95 ? clamp(MLSS / (Xr - MLSS), 0.15, 3) : 3, fail = MLSS >= Xr * 0.8;
    const TSSe = Math.min(300, 8 * (1 + Math.max(0, (svi - 130) / 90)) * (1 + Math.max(0, (MLSS - 4500) / 3000)) + (sc > 25 ? 4 : 0) + (wash ? 40 : 0) + (fail ? 30 : 0));
    const BODe = S + 0.5 * TSSe;
    const PxV = Q * (Pbio + X0I + (nit ? KIN.Yn * NOx / (1 + bn * sc) : 0)) / 1000, PxT = PxV / VSSR + Q * 8 / 1000; // кг/хон
    const V = Q * th, Qw = V * MLSS / (sc * Xr);
    const O2 = Math.max(0, Q * (S0 - S) / 0.68 / 1000 - 1.42 * Q * Pbio / 1000 + 4.57 * Q * NOx / 1000);
    // Агааржуулалт: SOTR = AOTR / [α·F·(β·Cs,T,H·d − C)/Cs20·1.024^(T−20)], нарийн бөмбөлөгт сарниулагч 4.5 м
    const Cs = doSatUB(t) * 1.15, fac = 0.5 * 0.9 * Math.max(0.05, 0.95 * Cs - o.DO) / 9.09 * Math.pow(1.024, t - 20);
    const SOTR = O2 / fac, rhoA = P_UB * 1000 / (287 * (t + 273.15)), air = SOTR / (0.30 * 0.2318 * rhoA) / 1440; // м³/мин
    const w = air / 60 * rhoA, p2 = P_UB + 44 + 10, kW = w * 8.314 * (t + 273.15) / (29.7 * 0.283 * 0.7) * (Math.pow(p2 / P_UB, 0.283) - 1);
    // Бодит мужийн шалгалт: ердийн идэвхтэй лаг MLSS ≈ 1500–5000 (дээд тал 6000) мг/л — хоёрдогч тунгаагуурын хатуу бодисын ачааллаар хязгаарлагдана.
    // MLVSS·θ = const (θc тогтмол үед) тул MLSS = 3000 мг/л байх θ-г шууд олно.
    const hrt3k = MLVSS * th * 24 / (3000 * VSSR), mlssHi = MLSS > 6000, mlssLo = !wash && MLSS < 1200;
    return { hrt3k, mlssHi, mlssLo, S0, S, XH, XD, Xi, XN, MLVSS, MLSS, FM, svi, Xr, R, TSSe, BODe, N, NOx, nit, wash, fail, PxV, PxT, V, Qw, O2, SOTR, air, kW, sc, th, un, bn, scMinN: un > bn ? 1 / (un - bn) : Infinity, scMin: Y * k - kd > 0 ? 1 / (Y * k - kd) : Infinity };
  }
  const P = () => ({ Q: +X.p.q, s0: +X.p.s0, T: +X.p.temp, srt: +X.p.srt, hrt: +X.p.hrt, DO: +X.p.do });

  /* ---- 3D: байгууламжийн загвар ---- */
  const AZ = -0.85, Y0 = 0.25;
  const plinth = X.add(X.rbox(15.4, Y0, 6.4, 0.06, "#64748b", { r: 0.7 }), 0, 0, -0.25); X.tag(plinth, "Байгууламжийн загварын суурь (масштаб ≈ 1:100)");
  const wallM = acryl(X, 0.22, "#e2f1f8"), conM = X.mat("#cbd5e1", { r: 0.7 });
  // анхдагч тунгаагуур
  const PCX = -6.0, PCR = 1.3;
  X.add(X.cyl(PCR + 0.06, PCR + 0.06, 1.0, conM, { open: true, seg: 40 }), PCX, Y0, AZ);
  const pcW = X.add(X.cyl(PCR, PCR, 0.86, own(X, "#b9b08f", { r: 0.1, op: 0.75 }), { seg: 40 }), PCX, Y0 + 0.02, AZ); X.tag(pcW, "Анхдагч тунгаагуур: БХХ −32 %, ЖБ −60 % (2 ц)");
  X.add(X.cyl(0.3, 0.3, 0.6, "#94a3b8", { open: true, seg: 20 }), PCX, Y0 + 0.5, AZ);
  const pcArm = new T.Group(); pcArm.position.set(PCX, Y0 + 1.02, AZ); X.g.add(pcArm);
  { const b = X.box(2 * PCR, 0.08, 0.16, "#475569", { m: 0.5 }); pcArm.add(b); const sk = X.box(0.08, 0.5, 0.12, "#64748b"); sk.position.set(PCR - 0.15, -0.55, 0); pcArm.add(sk); }
  // агааржуулах сав
  const ATX = -1.8, ATW = 4.6, ATD = 2.4, ATH = 1.2;
  [[0, ATD / 2, ATW, 0.06], [0, -ATD / 2, ATW, 0.06]].forEach(([dx, dz, w, d]) => { const m = X.add(X.box(w, ATH, d, wallM), ATX + dx, Y0, AZ + dz); m.renderOrder = 2; });
  [-1, 1].forEach((s) => { const m = X.add(X.box(0.06, ATH, ATD, wallM), ATX + s * ATW / 2, Y0, AZ); m.renderOrder = 2; });
  const mlM = own(X, "#8b6b3e", { r: 0.25, op: 0.78 }), ml = X.add(X.box(ATW - 0.08, ATH * 0.85, ATD - 0.08, mlM), ATX, Y0 + 0.01, AZ); ml.renderOrder = 1;
  X.tag(ml, "Агааржуулах сав: холимог шингэн (MLSS)");
  const difM = X.mat("#e2e8f0", { r: 0.4 });
  for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) X.add(X.cyl(0.16, 0.16, 0.05, difM, { seg: 14 }), ATX - 1.8 + i * 0.9, Y0 + 0.02, AZ - 0.7 + j * 0.7);
  const BUB = [-1.4, 0, 1.4].map((dx) => X.bubbles({ x: ATX + dx, z: AZ, r: 0.85, y0: Y0 + 0.08, y1: Y0 + ATH * 0.85, size: 0.04, n: 45, speed: 1.4, color: "#ffffff" }));
  // хоёрдогч тунгаагуур
  const SCX = 3.35, SCR = 1.5, SCH = 1.1;
  const scWall = X.add(X.cyl(SCR + 0.04, SCR + 0.04, SCH, wallM, { open: true, seg: 44 }), SCX, Y0, AZ); scWall.renderOrder = 2;
  X.add(X.cyl(SCR + 0.1, SCR + 0.1, 0.05, conM, { seg: 44 }), SCX, Y0, AZ);
  const scW = X.add(X.cyl(SCR - 0.02, SCR - 0.02, SCH * 0.9, own(X, "#b9d9e6", { r: 0.1, op: 0.5 }), { seg: 40 }), SCX, Y0 + 0.05, AZ); scW.renderOrder = 1;
  const blkM = own(X, "#7a5a32", { r: 0.7 }), blk = X.add(X.cyl(SCR - 0.04, SCR - 0.04, 1, blkM, { seg: 40 }), SCX, Y0 + 0.05, AZ); blk.scale.y = 0.2;
  X.tag(scW, "Хоёрдогч тунгаагуур: цэвэр давхарга + лагийн давхарга (blanket)"); X.tag(blk, "Лагийн давхарга — SVI их бол дээшилж, лаг гадагшилна");
  X.add(X.cyl(0.35, 0.35, 0.75, "#94a3b8", { open: true, seg: 20 }), SCX, Y0 + 0.4, AZ);
  const scArm = new T.Group(); scArm.position.set(SCX, Y0 + SCH + 0.04, AZ); X.g.add(scArm);
  { const b = X.box(2 * SCR, 0.08, 0.16, "#475569", { m: 0.5 }); scArm.add(b); const sk = X.box(0.08, 0.6, 0.12, "#64748b"); sk.position.set(SCR - 0.2, -0.65, 0); scArm.add(sk); }
  // хоолой ба насос
  const pipe = (pts, r, c) => { const m = X.tube(pts, r, c, { r: 0.35 }); X.g.add(m); return m; };
  const PIN = [[-7.55, Y0, AZ], [-7.55, Y0 + 0.75, AZ], [PCX - PCR - 0.1, Y0 + 0.8, AZ], [PCX - 0.35, Y0 + 0.8, AZ]];
  const P12 = [[PCX + PCR, Y0 + 0.85, AZ], [PCX + PCR + 0.3, Y0 + 0.85, AZ], [ATX - ATW / 2 - 0.2, Y0 + 0.95, AZ + 0.4], [ATX - ATW / 2 + 0.2, Y0 + 0.95, AZ + 0.4]];
  const P23 = [[ATX + ATW / 2 - 0.2, Y0 + 0.95, AZ - 0.4], [ATX + ATW / 2 + 0.3, Y0 + 0.95, AZ - 0.4], [SCX - SCR - 0.2, Y0 + 1.25, AZ], [SCX, Y0 + 1.25, AZ], [SCX, Y0 + 0.9, AZ]];
  const PEF = [[SCX + SCR + 0.05, Y0 + 0.95, AZ], [SCX + SCR + 0.6, Y0 + 0.95, AZ], [7.2, Y0 + 0.6, AZ], [7.35, Y0 + 0.15, AZ]];
  const PRAS = [[SCX, Y0 + 0.08, AZ + 0.4], [SCX, Y0 + 0.12, AZ + 1.9], [1.2, Y0 + 0.12, 1.75], [ATX - ATW / 2 - 0.3, Y0 + 0.12, 1.75], [ATX - ATW / 2 - 0.45, Y0 + 1.05, AZ + 0.85], [ATX - ATW / 2 + 0.2, Y0 + 1.05, AZ + 0.85]];
  const PWAS = [[1.5, Y0 + 0.25, 2.1], [1.9, Y0 + 0.12, 2.4], [5.6, Y0 + 0.12, 2.4], [5.95, Y0 + 0.5, 2.4]];
  const PAIR = [[ATX, Y0 + 0.45, -2.95], [ATX, Y0 + 1.55, -2.95], [ATX, Y0 + 1.55, AZ - ATD / 2 - 0.15], [ATX, Y0 + 0.08, AZ - ATD / 2 - 0.15]];
  pipe(PIN, 0.09, "#78716c"); pipe(P12, 0.08, "#78716c"); pipe(P23, 0.08, "#8b6b3e"); pipe(PEF, 0.08, "#0ea5e9"); pipe(PRAS, 0.07, "#6b4f2a"); pipe(PWAS, 0.06, "#92400e"); pipe(PAIR, 0.06, "#cbd5e1");
  const rasP = X.add(X.rbox(0.6, 0.5, 0.5, 0.06, "#1d4ed8", { m: 0.3 }), 1.2, Y0, 2.1); X.add(X.box(0.35, 0.3, 0.12, "#475569"), 7.35, Y0, AZ); X.tag(rasP, "RAS насос (буцах лаг) / WAS хавхлага (илүүдэл лаг)");
  const blw = X.add(X.rbox(1.6, 0.9, 0.9, 0.08, "#0f766e", { m: 0.3 }), ATX - 1.5, Y0, -2.95); X.tag(blw, "Үлээгч (blower) — агаарын хэрэгцээг хангана");
  const blwM = X.cyl(0.3, 0.3, 0.6, "#94a3b8", { m: 0.7 }); blwM.rotation.z = Math.PI / 2; X.add(blwM, ATX - 0.1, Y0 + 0.45, -2.95);
  const wasB = X.add(X.cyl(0.45, 0.4, 0.8, "#78716c", { r: 0.7 }), 6.3, Y0, 2.4); X.tag(wasB, "Илүүдэл лаг (WAS) → өтгөрүүлэгч");
  // Урсгалын бөөм (хоолой дотор)
  const LINES = [{ p: PIN, c: 0, n: 6 }, { p: P12, c: 0, n: 5 }, { p: P23, c: 1, n: 6 }, { p: PEF, c: 2, n: 6 }, { p: PRAS, c: 1, n: 10 }, { p: PWAS, c: 1, n: 4 }, { p: PAIR, c: 3, n: 5 }];
  LINES.forEach((l) => { l.len = [0]; for (let i = 1; i < l.p.length; i++) l.len.push(l.len[i - 1] + Math.hypot(l.p[i][0] - l.p[i - 1][0], l.p[i][1] - l.p[i - 1][1], l.p[i][2] - l.p[i - 1][2])); l.tot = l.len.at(-1); l.u = 0; });
  const NFP = LINES.reduce((a, l) => a + l.n, 0), fpM = [new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), own(X, "#a8a29e"), NFP), new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), own(X, "#5b3b1a"), NFP), new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), own(X, "#38bdf8"), NFP), new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), own(X, "#ffffff"), NFP)];
  fpM.forEach((m) => X.g.add(m));
  // SVI цилиндр
  const CX = 6.9, CZ = 1.15, CH = 3.6;
  const cyl = X.vessel("cyl", { r: 0.31, h: CH, color: "#e8e2c8", level: 0.92, op: 0.3, marks: 10, every: 2 }); X.add(cyl.g, CX, Y0, CZ);
  X.tag(cyl.g, "1 л-ийн хэмжээст цилиндр — 30 минутын тунгаалт (SV₃₀)");
  const sblM = own(X, "#7a5a32", { r: 0.75, op: 0.92 }), sbl = X.add(X.cyl(0.285, 0.285, 1, sblM, { seg: 24 }), CX, Y0 + 0.17, CZ); sbl.renderOrder = 1;
  const CY0 = 0.17, CY1 = (CH * 0.97 - 0.17) * 0.92 + 0.17; // 1000 мл-ийн тэмдэг
  const tmr = X.device({ w: 1.2, h: 0.7, d: 0.9, color: "#e2e8f0", screen: { w: 0.95, h: 0.34, y: 0.47, bg: "#06281d", fg: "#7dffb2", px: 300 } }); X.add(tmr.g, 5.6, Y0, 1.15);
  const mon = X.monitor({ w: 3.0, h: 1.85 }); X.add(mon.g, 6.25, Y0, -2.55); X.tag(mon.g, "SCADA: тогтвортой горимын үзүүлэлт");
  X.label("Анхдагч тунгаагуур", [PCX, Y0 + 1.45, AZ]); X.label("Агааржуулах сав", [ATX + 0.6, Y0 + 1.5, AZ + 0.6]); X.label("Хоёрдогч тунгаагуур", [SCX, Y0 + 1.6, AZ]);
  X.label("RAS / WAS", [1.2, Y0 + 0.85, 2.1]); X.label("SVI цилиндр", [CX, Y0 + CH + 0.35, CZ]); X.label("Үлээгч", [ATX - 1.5, Y0 + 1.15, -2.95]);

  /* ---- төлөв ---- */
  const st = { r: null, cur: null, svi: null, sv: { on: false, t: 0, h: 1, hc: 1, vs: 0, tc: 0, tau: 1, v30: 0 }, dirty: true, monT: 0, R: rng(11), ang: 0 };
  function chartCurve() {
    const o = P(), a = [], b = [], c = [];
    for (let sc = 1; sc <= 30.001; sc += 0.5) { const r = ss({ ...o, srt: sc }); a.push([sc, +Math.min(80, r.S).toFixed(2)]); b.push([sc, +Math.min(80, r.BODe).toFixed(2)]); c.push([sc, +Math.min(80, r.N).toFixed(2)]); }
    X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c);
    X.chartCfg({ lines: [{ y: LIM, n: "MNS 4943: БХХ₅ ≤ 20", c: "#e11d48" }, { x: o.srt, n: "θc", c: "#0f172a" }] });
  }
  function recompute() { st.r = ss(P()); if (!st.cur) st.cur = { MLSS: st.r.MLSS, svi: st.r.svi, R: st.r.R, bl: 0.2 }; chartCurve(); st.dirty = false; drawMon(); }
  function drawMon() {
    const r = st.r, c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    tx(c, "ИДЭВХТЭЙ ЛАГ — ТОГТВОРТОЙ ГОРИМ", 28, 38, { s: 30, w: 800, c: "#93c5fd" });
    const L = [["θc / θ", `${nf(r.sc, 1)} хон / ${nf(r.th * 24, 1)} ц`], ["MLSS / MLVSS", `${nf(r.MLSS, 0)} / ${nf(r.MLVSS, 0)} мг/л`, r.mlssHi || r.mlssLo], ["F/M", `${nf(r.FM, 2)} 1/хон`], ["Гарах БХХ₅", `${nf(r.BODe, 1)} мг/л`, r.BODe > LIM], ["NH₄-N", `${nf(r.N, 1)} мг/л`, !r.nit],
      ["O₂ хэрэгцээ", `${nf(r.O2 / 1000, 2)} т/хон`], ["Агаар", `${nf(r.air, 0)} м³/мин · ${nf(r.kW, 0)} кВт`], ["Лаг (ЖБ)", `${nf(r.PxT / 1000, 2)} т/хон`], ["SVI · R", `${nf(r.svi, 0)} мл/г · ${nf(r.R, 2)}`, r.svi > 150]];
    if (r.mlssHi || r.mlssLo) { c.fillStyle = "#7f1d1d"; c.fillRect(0, H - 52, W, 52); tx(c, r.mlssHi ? `MLSS хэт их — бодит бус горим: θ ≈ ${nf(r.hrt3k, 1)} ц болгоно` : `MLSS хэт бага — θ ≈ ${nf(r.hrt3k, 1)} ц болгоно`, W / 2, H - 26, { s: 26, w: 800, c: "#fecaca", a: "center" }); }
    L.forEach(([a, b, bad], i) => { const y = 90 + i * 51; tx(c, a, 28, y, { s: 27, w: 700, c: "#94a3b8" }); tx(c, b, W - 28, y, { s: 29, w: 800, m: true, c: bad ? "#fca5a5" : "#86efac", a: "right" }); });
    mon.refresh();
  }
  const ZM = new T.Matrix4().makeScale(0, 0, 0);
  function placeFlow(dt) {
    const r = st.r, sp = [1, 1, 1, 1, clamp(r.R, 0.2, 2), clamp(r.Qw / (r.V || 1) * 20, 0.15, 1), clamp(r.air / 300, 0.3, 2)];
    let idx = 0;
    LINES.forEach((l, li) => { l.u = (l.u + dt * 0.35 * sp[li] / Math.max(1, l.tot) * 4) % 1;
      for (let k = 0; k < l.n; k++, idx++) { const s2 = ((l.u + k / l.n) % 1) * l.tot; let j = 1; while (j < l.p.length - 1 && l.len[j] < s2) j++;
        const a2 = l.p[j - 1], b2 = l.p[j], f = clamp((s2 - l.len[j - 1]) / ((l.len[j] - l.len[j - 1]) || 1), 0, 1);
        _m4.makeScale(0.045, 0.045, 0.045); _m4.setPosition(lerp(a2[0], b2[0], f), lerp(a2[1], b2[1], f), lerp(a2[2], b2[2], f));
        for (let m = 0; m < 4; m++) fpM[m].setMatrixAt(idx, m === l.c ? _m4 : ZM); } });
    fpM.forEach((m) => (m.instanceMatrix.needsUpdate = true));
  }
  function startSVI() {
    if (st.sv.on) { X.note("SVI туршилт явагдаж байна"); return; }
    const r = st.r, Xg = r.MLSS / 1000, H = 1, sv30 = clamp(r.svi * Xg / 1000, 0.05, 0.98);
    const vs = 7.8 * Math.exp(-(0.148 + 0.0021 * r.svi) * Xg) / 0.33 / 60; // цилиндрийн өндрийн хэсэг/мин
    const hc = Math.min(H, sv30 * 1.3), tc = (H - hc) / Math.max(1e-4, vs);
    st.sv = { on: true, t: 0, h: H, hc, vs, tc, sv30, tau: Math.max(1.5, (30 - tc) / 4.5), mlss: r.MLSS, v30: 0, svi0: r.svi };
    st.R = rng(hash("svi", X.p.q, X.p.s0, X.p.temp, X.p.srt, X.p.hrt, X.p.do)); X.step(4);
  }
  function svH(t) { const s = st.sv; if (t <= s.tc) return Math.max(s.hc, 1 - s.vs * t); return s.sv30 + (s.hc - s.sv30) * Math.exp(-(t - s.tc) / s.tau); }
  function finishSVI() {
    const s = st.sv; s.on = false; s.v30 = clamp(svH(30) * 1000 * (1 + 0.02 * gauss(st.R)), 30, 1000); const svi = s.v30 / (s.mlss / 1000);
    st.svi = { v30: s.v30, svi, mlss: s.mlss };
    X.row([nf(+X.p.srt, 1), nf(+X.p.hrt, 1), nf(+X.p.temp, 1), nf(s.mlss, 0), "SVI", `SV₃₀ ${nf(s.v30, 0)} мл/л`, "—", "—", "—", "—", nf(svi, 0)]);
    X.result(`<b>SVI = SV₃₀/MLSS = ${nf(s.v30, 0)} мл/л ÷ ${nf(s.mlss / 1000, 2)} г/л = ${nf(svi, 0)} мл/г</b>. ` + (svi < 100 ? "Сайн тунадаг лаг (SVI < 100)." : svi <= 150 ? "Хэвийн (100–150)." : "<b>Хөөсрөлт (bulking, SVI > 150)</b> — утаслаг бактери: бага F/M ба хүйтэнд Microthrix parvicella, бага DO-д Sphaerotilus; хоёрдогч тунгаагуураас лаг алдагдана. Сонгогчийн бүс (selector), DO нэмэх, хлоржуулах арга хэрэглэнэ.") +
      (s.v30 > 800 ? " SV₃₀ > 800 мл/л — дээжийг шингэлж (DSVI) давтах нь зүйтэй." : "") + ` Буцах лагийн концентрац X<sub>r</sub> ≈ 10⁶/SVI ≈ ${nf(0.9e6 / svi, 0)} мг/л → R = X/(X<sub>r</sub> − X) ≈ ${nf(st.r.R, 2)}.`);
    X.sync();
  }
  function record() {
    const r = st.r;
    X.row([nf(r.sc, 1), nf(r.th * 24, 1), nf(+X.p.temp, 1), nf(r.MLSS, 0), nf(r.FM, 2), nf(r.S, 1), nf(r.BODe, 1), nf(r.N, 1), nf(r.O2 / 1000, 2), nf(r.PxT / 1000, 2), nf(r.svi, 0)]);
    const cold = +X.p.temp < 12;
    X.result(`<b>θc = ${nf(r.sc, 1)} хоног, θ = ${nf(r.th * 24, 1)} ц, ${nf(+X.p.temp, 1)} °C</b>: V = ${nf(r.V, 0)} м³, MLSS = ${nf(r.MLSS, 0)} мг/л (MLVSS ${nf(r.MLVSS, 0)}), F/M = ${nf(r.FM, 2)} 1/хон. ` +
      (r.wash ? "<b>Угаагдал (washout)</b> — θc &lt; θc,min: бактери үржихээсээ хурдан гадагшилна. " : `Гарах БХХ₅ = ${nf(r.S, 1)} (уусдаг) + ${nf(0.5 * r.TSSe, 1)} (ЖБ) = <b>${nf(r.BODe, 1)} мг/л</b> ${r.BODe <= LIM ? "≤" : "&gt;"} ${LIM} мг/л. `) +
      `NH₄-N = ${nf(r.N, 1)} мг/л (${r.nit ? `нитрификац явагдана, θc,min(N) = ${nf(r.scMinN, 1)} хон, нөөцийн коэф. ${nf(r.sc / r.scMinN, 1)}` : `<b>нитрификац угаагдсан</b> — θc &lt; ${nf(r.scMinN, 1)} хон`}). ` +
      (r.mlssHi ? `<b>MLSS = ${nf(r.MLSS, 0)} мг/л — бодит бус (ердийн муж 1500–5000, дээд тал ≈ 6000 мг/л)</b>: ийм өтгөн лагийг хоёрдогч тунгаагуур тунгааж чадахгүй, хүчилтөрөгч дамжуулалт муудна. Энэ θc-д савыг томруулж θ ≈ <b>${nf(r.hrt3k, 1)} ц</b> (MLSS ≈ 3000 мг/л) болгоно. ` :
        r.mlssLo ? `<b>MLSS = ${nf(r.MLSS, 0)} мг/л — хэт шингэн</b> (сав хэт том): флокул муу үүсч, F/M өснө; θ ≈ ${nf(r.hrt3k, 1)} ц-д MLSS ≈ 3000 мг/л болно. ` : "") +
      `O₂ = ${nf(r.O2 / 1000, 2)} т/хон → агаар ${nf(r.air, 0)} м³/мин (${nf(r.kW, 0)} кВт, 1350 м-т агаарын нягт бага тул далайн түвшнээс ≈ 18 % их). Лаг ${nf(r.PxT / 1000, 2)} т ЖБ/хон, WAS ${nf(r.Qw, 0)} м³/хон, RAS R = ${nf(r.R, 2)}.` +
      (cold ? " Хүйтэнд (УБ-ын өвөл 10–12 °C) нитрификацийн бактери удаан ургадаг — θc-ийг 10–15 хоног болгоно." : ""));
    X.step(3); if (X.rows.length >= 3) X.step(5); X.sync();
  }

  const I = {
    title: "Идэвхтэй лагийн байгууламж — Монодын тогтвортой горим, θc, SVI",
    goal: "Анхдагч тунгаагуур → агааржуулах сав → хоёрдогч тунгаагуур, RAS/WAS бүхий байгууламжийн загвар дээр <b>Монодын кинетикээр</b> тогтвортой горимыг тооцож, <b>лагийн нас θc</b>, гидравлик хугацаа θ, температур, нөлөөлөх БХХ-ээс <b>гарах БХХ, MLSS, хүчилтөрөгчийн хэрэгцээ, лагийн гарц</b>, нитрификацийн нөхцөлийг тодорхойлох; <b>SVI</b>-г 30 минутын цилиндрийн туршилтаар хэмжих.",
    kit: ["Идэвхтэй лагийн байгууламжийн загвар (анхдагч, агааржуулах, хоёрдогч тунгаагуур)", "Нарийн бөмбөлгийн сарниулагч, үлээгч, DO мэдрэгч", "RAS насос, WAS хавхлага, урсгал хэмжигч", "1 л-ийн хэмжээст цилиндр, секундомер", "MLSS/MLVSS: шүүлтүүр 1.2 мкм, 105 °C ба 550 °C-ийн зуух"],
    theory: "<p><b>Монод</b>: μ = μ<sub>m</sub>S/(K<sub>s</sub> + S); тогтвортой горимд S = K<sub>s</sub>(1 + k<sub>d</sub>θc)/[θc(Yk − k<sub>d</sub>) − 1]. X<sub>H</sub> = θc·Y(S₀ − S)/[θ(1 + k<sub>d</sub>θc)], MLVSS = X<sub>H</sub> + f<sub>d</sub>k<sub>d</sub>X<sub>H</sub>θc + X₀ᵢθc/θ. k = 5 г/г·хон, K<sub>s</sub> = 60 мг/л, Y = 0.6, k<sub>d</sub> = 0.06 1/хон (20 °C); k<sub>T</sub> = k₂₀·1.07<sup>T−20</sup>, k<sub>d,T</sub> = k<sub>d</sub>·1.04<sup>T−20</sup>.</p>" +
      "<p><b>Нитрификац</b>: μ<sub>n</sub> = 0.75·1.07<sup>T−20</sup>·DO/(0.5 + DO), b<sub>n</sub> = 0.08·1.04<sup>T−20</sup>; θc,min = 1/(μ<sub>n</sub> − b<sub>n</sub>) — 10 °C-д ≈ 4 хон тул нөөцийн коэффициент 1.5–2.5.</p>" +
      "<p><b>Хүчилтөрөгч</b>: R<sub>o</sub> = Q(S₀ − S)/0.68 − 1.42P<sub>x,bio</sub> + 4.57Q·NO<sub>x</sub>; SOTR = AOTR/[αF(βC<sub>s,T,H</sub> − C)/C<sub>s,20</sub>·1.024<sup>T−20</sup>], α = 0.5, F = 0.9, β = 0.95, SOTE = 30 %. Лагийн гарц P<sub>x</sub> = V·X/θc; F/M = S₀/(θ·X); R = X/(X<sub>r</sub> − X).</p>" +
      "<p><b>SVI</b> = SV₃₀ (мл/л)/MLSS (г/л): &lt; 100 сайн, 100–150 хэвийн, &gt; 150 хөөсрөлт. Бүсийн тунах хурд (Дайггер): v = 7.8·e<sup>−(0.148 + 0.0021·SVI)X</sup> м/ц.</p>",
    safety: "Бохир ус ба лаг — халдвартай (гепатит A, E. coli): бээлий, нүдний шил, гар угаах; дээж авахдаа хашлагатай тавцангаас. Агааржуулах савны хөөс гулгамтгай; хаалттай өрөөнд H₂S хий хуримтлагдаж болно — хийн мэдрэгч.",
    steps: ["Урсгал Q, нөлөөлөх БХХ, температур, θc, θ, DO-г тохируулна.", "Байгууламжийн урсгал, агааржуулалт, RAS/WAS-ийн ажиллагааг ажиглана.", "Гарах БХХ — θc муруйгаас θc,min ба стандартыг (≤ 20 мг/л) хангах θc-г тодорхойлно.", "Тогтвортой горимын үзүүлэлтийг (MLSS, F/M, O₂, лаг) бүртгэнэ.", "SVI-ийн 30 минутын цилиндрийн туршилт хийнэ.", "Өвлийн (10 °C) ба зуны (20 °C) горимыг харьцуулж нитрификацийн θc-г дүгнэнэ."],
    params: [
      { k: "q", n: "Урсгал Q", u: "м³/хон", min: 10000, max: 200000, step: 5000, v: 50000 },
      { k: "s0", n: "Түүхий усны БХХ₅", u: "мг/л", min: 120, max: 450, step: 5, v: 280 },
      { k: "temp", n: "Бохир усны температур", u: "°C", min: 8, max: 24, step: 0.5, v: 12 },
      { k: "srt", n: "Лагийн нас θc (SRT)", u: "хоног", min: 1, max: 30, step: 0.5, v: 8 },
      { k: "hrt", n: "Гидравлик хугацаа θ (HRT)", u: "ц", min: 2, max: 16, step: 0.5, v: 6 },
      { k: "do", n: "Агааржуулах савны DO", u: "мг/л", min: 0.5, max: 4, step: 0.1, v: 2 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", icon: "rec", pri: true }, { k: "svi", n: "SVI туршилт (30 мин)", icon: "timer" }, { k: "sweep", n: "θc цуврал", icon: "search" }],
    chart: { x: "Лагийн нас θc, хоног", y: "Гарах ус, мг/л", type: "line", xr: [0, 30], yr: [0, 60], series: [{ n: "S (уусдаг БХХ)", c: "#16a34a" }, { n: "Нийт БХХ₅", c: "#2563eb" }, { n: "NH₄-N", c: "#d97706" }] },
    cols: ["θc, хон", "θ, ц", "T, °C", "MLSS, мг/л", "F/M", "S, мг/л", "БХХ₅ гарах", "NH₄-N", "O₂, т/хон", "Лаг, т/хон", "SVI, мл/г"],
    view: { pos: [0.3, 9.6, 17.8], target: [0.3, 0.7, -0.5] },
    reset() { X.clearRows(); X.result(null); st.cur = null; st.svi = null; st.sv.on = false; recompute(); setL(tmr.scr, "SV — мл/л"); sbl.scale.y = CY1 - CY0; cyl.setColor("#e8e2c8", 0.3); },
    onParam(k) { st.dirty = true; if (k === "srt") X.step(2); else if (k === "temp") X.step(5); else X.step(0); if (st.sv.on && k !== "q") X.note("SVI туршилт өмнөх лагаар үргэлжилнэ"); },
    onAction(k) {
      if (k === "rec") { if (st.dirty) recompute(); record(); }
      else if (k === "svi") { if (st.dirty) recompute(); startSVI(); }
      else if (k === "sweep") { if (st.dirty) recompute(); const o = P(); [2, 4, 6, 8, 12, 16, 20, 25].forEach((sc) => { const r = ss({ ...o, srt: sc }); X.row([nf(sc, 1), nf(o.hrt, 1), nf(o.T, 1), nf(r.MLSS, 0), nf(r.FM, 2), nf(r.S, 1), nf(r.BODe, 1), nf(r.N, 1), nf(r.O2 / 1000, 2), nf(r.PxT / 1000, 2), nf(r.svi, 0)]); });
        const r = st.r; let ok = null; for (let sc = 1; sc <= 30; sc += 0.5) { const q = ss({ ...o, srt: sc }); if (q.BODe <= LIM && q.nit && q.N < 3) { ok = sc; break; } }
        X.result(`θc-ийн цуврал (${nf(o.T, 1)} °C): БХХ-ийн θc,min = ${nf(r.scMin, 2)} хон, нитрификацийн θc,min = ${nf(r.scMinN, 1)} хон. ` + (ok ? `Гарах БХХ₅ ≤ ${LIM} мг/л ба NH₄-N < 3 мг/л-ийг хангах хамгийн бага θc ≈ <b>${nf(ok, 1)} хоног</b>; θc ихсэх тусам MLSS, O₂ өсч, лагийн гарц буурна.` : "Энэ нөхцөлд 30 хоног хүртэл стандартыг хангахгүй — θ, DO, нөлөөлөх ачааллыг өөрчил."));
        X.step(2); X.step(3); }
    },
    tick(dt, t) {
      if (st.dirty) recompute();
      const r = st.r, cur = st.cur, k = Math.min(1, dt * 2 / Math.max(1, r.sc) * 4);
      cur.MLSS = lerp(cur.MLSS, r.MLSS, k); cur.svi = lerp(cur.svi, r.svi, k); cur.R = lerp(cur.R, r.R, k);
      const blT = clamp(0.12 + (cur.svi * cur.MLSS / 1e6) * 0.3 * (1 + cur.R) / 1.6 + (r.fail ? 0.4 : 0), 0.08, 0.9); cur.bl = lerp(cur.bl, blT, Math.min(1, dt * 1.5));
      blk.scale.y = cur.bl * SCH * 0.9; setCol(mlM, "color", mixHex("#b39a6c", "#5b3b1a", clamp(cur.MLSS / 7000, 0, 1))); mlM.opacity = 0.6 + 0.3 * clamp(cur.MLSS / 5000, 0, 1);
      const ar = clamp(r.air / 400, 0.15, 1); BUB.forEach((b) => b.set(ar));
      st.ang += dt * 0.25; pcArm.rotation.y = st.ang; scArm.rotation.y = -st.ang * 0.8;
      placeFlow(dt);
      if (st.sv.on) { const s = st.sv; s.t += dt * 5; const h = svH(Math.min(30, s.t)); sbl.scale.y = Math.max(0.01, h * (CY1 - CY0)); cyl.setColor("#e9e6d2", 0.25);
        setL(tmr.scr, [`${nf(Math.min(30, s.t), 0)} мин`, `${nf(h * 1000, 0)} мл/л`]); if (s.t >= 30) finishSVI(); }
      st.monT += dt; if (st.monT > 1.5) { st.monT = 0; drawMon(); } void t;
    },
    read() {
      const r = st.r; if (!r) return [];
      return [["MLSS (одоо → тогтв.)", `${nf(st.cur ? st.cur.MLSS : r.MLSS, 0)} → ${nf(r.MLSS, 0)}`, "мг/л"], ["F/M", nf(r.FM, 3), "1/хон"], ["S уусдаг / нийт БХХ₅", `${nf(r.S, 1)} / ${nf(r.BODe, 1)}`, "мг/л"],
        ["NH₄-N · NOₓ-N", `${nf(r.N, 1)} · ${nf(r.NOx, 1)}`, "мг/л"], ["θc,min БХХ / N", `${nf(r.scMin, 2)} / ${nf(r.scMinN, 1)}`, "хон"], ["Горимын шалгалт", r.mlssHi ? `MLSS хэт их — θ ≈ ${nf(r.hrt3k, 1)} ц болго` : r.mlssLo ? `MLSS хэт бага — θ ≈ ${nf(r.hrt3k, 1)} ц болго` : "MLSS бодит мужид (1200–6000 мг/л)"], ["V = Qθ", nf(r.V, 0), "м³"],
        ["O₂ хэрэгцээ", nf(r.O2 / 1000, 2), "т/хон"], ["Агаар · үлээгч", `${nf(r.air, 0)} м³/мин · ${nf(r.kW, 0)} кВт`], ["Лаг P_x (ЖБ)", nf(r.PxT / 1000, 2), "т/хон"],
        ["SVI · R · WAS", `${nf(r.svi, 0)} · ${nf(r.R, 2)} · ${nf(r.Qw, 0)} м³/хон`], ...(st.svi ? [["SVI (хэмжсэн)", nf(st.svi.svi, 0), "мл/г"]] : [])];
    },
    busy: () => st.sv.on,
    snap: () => ({ sv: st.sv.on, t: +st.sv.t.toFixed(2) }),
    load(s) { if (!s) return; if (s.sv && !st.sv.on) { startSVI(); st.sv.t = clamp(+s.t || 0, 0, 29.9); } },
    dispose() {},
  };
  return I;
};

L.sim("wtp", (X, mode, sub) => (MODES[mode] || MODES.jar)(X, sub));
})();
