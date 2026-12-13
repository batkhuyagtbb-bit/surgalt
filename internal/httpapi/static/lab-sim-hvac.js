/* surgalt.mn — лабораторийн хөдөлгүүр «hvac»: халаалт, агаар сэлгэлт, дотоод агаарын чанар (их сургуулийн бакалаврын түвшин).
   rad    — радиаторт халаалт: өрөөний дулааны алдагдал (хана, цонх, дээвэр, агаар нэвчилт, t_г = −39 °C), радиаторын сонголт
            Q = Qn·(ΔT/50)^n (хавтан 22/11, ширэм МС-140), хоёр хоолойт систем 3 радиатор, тэнцвэржүүлэх хавхлага (Kv), насосны муруй,
            95/70 · 70/50 · 55/45 горим, цаг агаарын нөхөн тохируулгын муруй, өрөөний температурын хариу, тепловизорын дүрс;
   boiler — зуухны ашигт үйл: Багануурын хүрэн нүүрс / шингэрүүлсэн хий / байгалийн хий, утааны хийн шинжлүүр (O₂, CO₂, CO, t_ут),
            λ = 21/(21 − O₂), Зигертийн томьёо, шууд бус аргын тэнцэл q₂…q₅, агаарын хаалт → η-ийн оргил, CO-ийн өсөлт;
   phx    — хавтант дулаан солилцуур (ДТ): LMTD ба ε-NTU, урсгал, гадаргуу, U (Nu = f(Re, Pr)), бохирдлын эсэргүүцэл, эсрэг/зэрэг урсгал,
            сувгийн температурын өнгөт загвар, температурын профиль;
   duct   — агаарын суваг, сэнс: тэнцүү үрэлтийн аргаар хэмжээ сонгох (Альтшуль), орон нутгийн эсэргүүцэл, сэнс ба системийн муруй,
            ажлын цэг, хаалтаар салааг тэнцвэржүүлэх, агаар солилцооны давтамж, хурд ба дуу чимээний хязгаар;
   airm   — Пито хоолойн траверс (лог-Чебышев / тэнцүү талбай), налуу ба дижитал манометр, ρ = p/(R·T) 1350 м өндөрт,
            сараалжны анемометр, агаарын юүлүүр — аргын харьцуулалт, хурдны профиль;
   iaq    — ангийн CO₂ (dC/dt = (G − Q(C − C₀))/V), цонх ба механик агааржуулалт, чийгшил, Фангерийн PMV/PPD (ISO 7730), EN 16798-1 ангилал.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Кадр бүрд геометр/материал үүсгэхгүй; канвасыг өөрчлөгдсөн үед л зурна. */
(() => {
"use strict";
const SG = window.SGLab; if (!SG) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, D2R = Math.PI / 180, GRAV = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return v.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)).replace("-", "−"); };
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gss = (r) => { let u = 0; while (!u) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); };
const UP = T ? new T.Vector3(0, 1, 0) : null, _d = T ? new T.Vector3() : null;
// seg(mesh, a…, b…) — суурь y=0, өндөр 1 мешийг a → b хооронд байрлуулна
function seg(m, ax, ay, az, bx, by, bz) { _d.set(bx - ax, by - ay, bz - az); const len = _d.length() || 1e-6; m.position.set(ax, ay, az); m.scale.set(1, len, 1); m.quaternion.setFromUnitVectors(UP, _d.divideScalar(len)); return m; }
const setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); } };
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
// Горим бүрийн өөрийн материал/текстурыг цуглуулж dispose()-д чөлөөлнө
function bag(X) {
  const L = [];
  const own = (hex, o = {}) => {
    const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0, flatShading: !!o.flat });
    if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
    if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
    if (o.side) m.side = T.DoubleSide; if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true; L.push(m); return m;
  };
  const basic = (o = {}) => { const tr = o.op != null || !!o.tr; const m = new T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? T.DoubleSide : T.FrontSide, depthWrite: !tr, toneMapped: false, vertexColors: !!o.vc }); if (o.add) m.blending = T.AdditiveBlending; L.push(m); return m; };
  const tex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; L.push(t); return t; };
  const keep = (o) => { L.push(o); return o; };
  return { own, basic, tex, keep, free() { L.forEach((o) => { try { o.dispose(); } catch {} }); L.length = 0; } };
}
function shadow(g) { g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } }); return g; }
// Шулуун хоолой (суурь y=0 өндөр 1 цилиндр): a → b; set(a, b) — байрлал шинэчилнэ (шинэ геометргүй)
function pipe(X, r, m, parent) { const c = X.cyl(r, r, 1, m, { seg: 14 }); (parent || X.g).add(c); return { m: c, set(a, b) { seg(c, a[0], a[1], a[2], b[0], b[1], b[2]); return this; } }; }
// Олон цэгт хоолой (тохойтой): цилиндр + бөмбөрцөг холбоос
function pipeRun(X, pts, r, m, parent) { const out = []; for (let i = 0; i + 1 < pts.length; i++) out.push(pipe(X, r, m, parent).set(pts[i], pts[i + 1]).m);
  for (let i = 1; i + 1 < pts.length; i++) { const s = X.sphere(r * 1.12, m, { seg: 12 }); (parent || X.g).add(s); s.position.set(...pts[i]); out.push(s); } return out; }
// Хөдөлгөөнт шугам (хоолой, шланг): n цэгтэй THREE.Line — set(a, b, sag)
function cable(X, n, hex, parent) {
  const P = new Float32Array(n * 3), geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(P, 3));
  const line = new T.Line(geo, new T.LineBasicMaterial({ color: X.col(hex) })); line.frustumCulled = false; (parent || X.g).add(line);
  return { line, set(a, b, sag = 0.4) { for (let i = 0; i < n; i++) { const t = i / (n - 1), s = 4 * t * (1 - t); P[i * 3] = lerp(a[0], b[0], t); P[i * 3 + 1] = lerp(a[1], b[1], t) - sag * s; P[i * 3 + 2] = lerp(a[2], b[2], t); } geo.attributes.position.needsUpdate = true; } };
}

/* ---------- физик: агаар, ус ---------- */
const patm = (h) => 101.325 * Math.pow(1 - 2.25577e-5 * h, 5.25588); // кПа (ISA)
const P_UB = patm(1350); // ≈ 86.1 кПа — Улаанбаатар
const rhoAir = (tC, pk = P_UB) => pk * 1000 / (287.05 * (tC + 273.15));
const psat = (tC) => tC >= 0 ? 610.94 * Math.exp(17.625 * tC / (tC + 243.04)) : 611.21 * Math.exp(22.587 * tC / (tC + 273.86)); // Па (Магнус)
const xOf = (tC, rh, pk = P_UB) => { const pv = clamp(rh, 0, 1) * psat(tC); return 0.622 * pv / Math.max(1, pk * 1000 - pv); }; // кг/кг
const rhOf = (tC, x, pk = P_UB) => { const pv = x * pk * 1000 / (0.622 + x); return pv / psat(tC); };
const muW = (tC) => 2.414e-5 * Math.pow(10, 247.8 / (tC + 133.15)); // усны зуурамтгай чанар, Па·с
const rhoW = (tC) => 1000 * (1 - (tC + 288.9414) / (508929.2 * (tC + 68.12963)) * (tC - 3.9863) ** 2);
const kW = (tC) => 0.5706 + 0.001756 * tC - 6.46e-6 * tC * tC;
// Логарифм дундаж температурын зөрүү (ойролцоо тэнцүү үед арифметик)
function lmtd(d1, d2) { if (d1 <= 0 || d2 <= 0) return Math.max(0, Math.min(d1, d2)); const r = d1 / d2; return Math.abs(r - 1) < 1e-4 ? (d1 + d2) / 2 : (d1 - d2) / Math.log(r); }

/* ---------- өнгөний шкал ---------- */
const IRON = [[0, 0, 0, 0], [0.15, 32, 0, 90], [0.35, 140, 0, 140], [0.55, 220, 40, 40], [0.72, 250, 130, 0], [0.88, 255, 210, 40], [1, 255, 255, 230]];
const JET = [[0, 30, 64, 175], [0.25, 37, 150, 235], [0.5, 120, 200, 120], [0.75, 250, 180, 40], [1, 220, 38, 38]];
function cmap(S, t) { t = clamp(fin(t), 0, 1); for (let i = 1; i < S.length; i++) if (t <= S[i][0]) { const a = S[i - 1], b = S[i], k = (t - a[0]) / (b[0] - a[0] || 1); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)]; } const l = S[S.length - 1]; return [l[1], l[2], l[3]]; }
const rgbS = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
const hex2 = (c) => "#" + c.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("");

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const FM = (px, w = 700) => `${w} ${px}px ui-monospace, Menlo, Consolas, monospace`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
// Хүснэгт зурах: cols [[гарчиг, x, align]], rows [[…]], y0, dy
function table(c, cols, rows, y0, dy, o = {}) {
  cols.forEach(([h, x, a]) => txt(c, h, x, y0, { f: F(o.hf || 17, 800), c: o.hc || "#93c5fd", a: a || "left" }));
  rows.forEach((r, i) => r.forEach((v, j) => { const [, x, a] = cols[j]; const cc = typeof v === "object" && v ? v.c : null; txt(c, typeof v === "object" && v ? v.t : String(v), x, y0 + dy * (i + 1), { f: FM(o.fs || 18, 700), c: cc || o.fc || "#e2e8f0", a: a || "left" }); }));
}

/* =====================================================================================================
   rad — радиаторт халаалт
   ===================================================================================================== */
const TED = -39; // Улаанбаатарын халаалтын тооцооны гадна температур
const R_CONS = {
  panel: { n: "1980-аад оны панел (U_хана 1.05, U_дээвэр 0.85)", Uw: 1.05, Ur: 0.85 },
  brick: { n: "Тоосгон хана 510 мм, дулаалгагүй (U 1.25 / 0.95)", Uw: 1.25, Ur: 0.95 },
  ins: { n: "Дулаалсан (БНбД 23-02-09: U 0.30 / 0.20)", Uw: 0.30, Ur: 0.20 },
};
const R_WIN = { wood: { n: "Модон давхар хүрээ (U 2.8)", U: 2.8 }, pvc2: { n: "ПВХ 2 шилт (U 1.6)", U: 1.6 }, pvc3: { n: "ПВХ 3 шилт, low-e (U 0.9)", U: 0.9 } };
const R_TYPE = {
  p22: { n: "Хавтан радиатор, 22 төрөл, h = 500 мм", q: 1451, ex: 1.33, d: 0.42, col: "#f8fafc" },
  p11: { n: "Хавтан радиатор, 11 төрөл, h = 500 мм", q: 754, ex: 1.30, d: 0.24, col: "#f8fafc" },
  ci: { n: "Ширэм МС-140-500 (секц)", q: 105, ex: 1.32, d: 0.55, col: "#d6d3d1", sec: 0.108 },
};
const R_REG = { r95: [95, 70, "95/70 °C (төвлөрсөн дулаан хангамж)"], r70: [70, 50, "70/50 °C"], r55: [55, 45, "55/45 °C (бага температурт)"] };
const R_PRE = [0, 0.04, 0.07, 0.10, 0.14, 0.20, 0.28, 0.40, 0.75]; // урьдчилсан тохиргоо 1…7, 8 = N (бүрэн нээлттэй), Kv м³/ц
const R_KVB = 1.1, R_KVT = 0.85, R_MAIN = [10, 150, 400], R_KP = 30; // салааны (радиатор+холболт), TRV-ийн Kv; магистралын эсэргүүцэл кПа/(м³/ц)²
const ROOMS = [
  { n: "Өрөө 1", s: "булан", a: 4.0, b: 5.0, ext: 9.0, nw: 1 },
  { n: "Өрөө 2", s: "дунд", a: 3.5, b: 5.0, ext: 3.5, nw: 1 },
  { n: "Өрөө 3", s: "төгсгөлийн булан", a: 4.5, b: 5.0, ext: 9.5, nw: 2 },
];
const AWIN = 1.5 * 1.6, HWALL = 3.0, HROOM = 2.7, CPW = 4190, R_CAP = 120e3; // Ж/(м²·K) шалны талбайд (дунд жинтэй, EN ISO 13790: 110…165)

function RAD(X) {
  const p = X.p, B = bag(X);
  const BX = [-2.9, 1.5, 5.6], RY = 1.3, RH = 2.0, RZ = -2.28, ZM = -2.42, YS = 0.92, YR = 0.55, PZ = -2.78;
  /* ---------- стенд: арын самбар, тавиур ---------- */
  const alu = X.mat("#cbd5e1", { m: 0.7, r: 0.3 }), panelM = X.mat("#eef2f6", { r: 0.85 });
  X.tag(X.add(X.box(15.8, 8.2, 0.26, panelM), 0, 0, PZ), "Сургалтын стендийн самбар");
  for (const x of [-7.95, 7.95]) X.add(X.box(0.18, 8.3, 0.36, alu), x, 0, PZ);
  X.add(X.box(16.1, 0.16, 0.36, alu), 0, 8.2, PZ);
  for (const x of [-0.7, 3.55]) X.add(X.box(0.05, 4.9, 0.02, X.mat("#94a3b8")), x, 0.2, PZ + 0.14);
  /* ---------- дулааны төв (ДТ): хавтант солилцуур, насос, тэлэлтийн сав, хянагч ---------- */
  const steel = X.mat("#64748b", { m: 0.55, r: 0.4 }), redP = X.mat("#c2410c", { m: 0.35, r: 0.4 }), bluP = X.mat("#2563eb", { m: 0.3, r: 0.4 }), insul = X.mat("#d4d4d8", { m: 0.6, r: 0.35 });
  const sub = new T.Group(); X.add(sub, -6.6, 0, -2.2);
  { const fr = X.box(0.9, 2.6, 0.75, "#1e3a8a", { m: 0.3, r: 0.45 }); fr.position.set(-0.55, 0.5, 0); sub.add(fr);
    for (let i = 0; i < 9; i++) { const pl = X.box(0.05, 2.3, 0.66, "#cbd5e1", { m: 0.7, r: 0.3 }); pl.position.set(-0.05 + i * 0.07, 0.62, 0); sub.add(pl); }
    const pp = X.box(0.14, 2.6, 0.75, "#1e3a8a", { m: 0.3, r: 0.45 }); pp.position.set(0.62, 0.5, 0); sub.add(pp);
    for (const y of [0.62, 2.95]) { const bolt = X.cyl(0.03, 0.03, 1.5, steel); bolt.rotation.z = Math.PI / 2; bolt.position.set(0.7, y, 0.36); sub.add(bolt); }
    const pump = X.cyl(0.26, 0.26, 0.55, "#dc2626", { m: 0.3, r: 0.4 }); pump.position.set(1.05, 0.62, 0.25); sub.add(pump);
    const mot = X.cyl(0.2, 0.2, 0.45, "#1f2937", { m: 0.4 }); mot.rotation.x = Math.PI / 2; mot.position.set(1.05, 0.9, 0.25); sub.add(mot); }
  X.tag(sub, "Дулааны төв (ДТ): хавтант дулаан солилцуур, эргэлтийн насос — төвлөрсөн дулаан хангамжаас (ДЦС) хамааралгүй холболт");
  const ev = X.add(X.cyl(0.42, 0.42, 1.25, "#dc2626", { m: 0.35, r: 0.35 }), -7.35, 0, -0.9); X.tag(ev, "Мембрант тэлэлтийн сав (18 л)");
  X.add(X.cyl(0.06, 0.06, 0.4, steel), -7.35, 1.25, -0.9);
  pipeRun(X, [[-7.35, 1.6, -0.9], [-7.35, 1.6, -1.9], [-7.0, 1.6, -1.9]], 0.05, steel);
  pipeRun(X, [[-7.2, 8.15, -2.5], [-7.2, 3.6, -2.5], [-7.15, 3.1, -2.2]], 0.11, insul); pipeRun(X, [[-6.75, 8.15, -2.5], [-6.75, 3.6, -2.5], [-6.75, 3.1, -2.2]], 0.11, insul);
  X.tag(X.add(X.box(0.7, 0.2, 0.2, insul), -6.95, 7.6, -2.5), "Анхдагч шугам: ДЦС-аас ирэх 130…70 °C (температурын хуваарь)");
  const ctrl = X.device({ w: 1.5, h: 1.15, d: 0.3, color: "#e2e8f0", screen: { w: 1.25, h: 0.62, px: 300, bg: "#0b1220", fg: "#7dffb2" } });
  X.add(ctrl.g, -6.75, 4.25, PZ + 0.28); X.tag(ctrl.g, "Цаг агаарын нөхөн тохируулгын хянагч (t_г мэдрэгчтэй)");
  const tsens = X.add(X.box(0.32, 0.42, 0.14, "#f1f5f9"), -7.6, 6.0, PZ + 0.2); X.tag(tsens, "Гадна агаарын температурын мэдрэгч (хойд фасад)");
  /* ---------- магистраль ---------- */
  X.tag(pipeRun(X, [[-6.0, 1.15, -2.0], [-6.0, YS, -2.0], [-5.7, YS, ZM], [7.4, YS, ZM]], 0.075, redP)[2], "Хангах магистраль (DN20)");
  X.tag(pipeRun(X, [[-6.5, 1.0, -2.0], [-6.5, YR, -2.0], [-6.2, YR, ZM], [7.4, YR, ZM]], 0.075, bluP)[2], "Буцах магистраль (DN20)");
  for (const y of [YS, YR]) X.add(X.sphere(0.09, y === YS ? redP : bluP, { seg: 10 }), 7.42, y, ZM);
  /* ---------- радиаторууд ---------- */
  const RAD3 = [0, 1, 2].map((i) => {
    const cx = BX[i], body = B.own("#f8fafc", { r: 0.4 });
    const box = X.add(X.rbox(1, RH, 1, 0.03, body), cx, RY, RZ);
    const [cv, c] = canvas(512, 192), tx = B.tex(cv);
    const front = X.add(new T.Mesh(new T.PlaneGeometry(1, RH * 0.96), B.basic({ map: tx })), cx, RY + RH / 2, RZ + 0.3);
    const sup = pipe(X, 0.05, redP), sup2 = pipe(X, 0.05, redP), ret = pipe(X, 0.05, bluP), ret2 = pipe(X, 0.05, bluP);
    const trv = X.add(X.cyl(0.13, 0.13, 0.36, "#f8fafc", { r: 0.5 }), 0, 0, 0);
    const lsv = X.add(X.cyl(0.09, 0.09, 0.26, "#1f2937", { m: 0.4 }), 0, 0, 0), lcap = X.add(X.cyl(0.1, 0.1, 0.06, "#ef4444"), 0, 0, 0);
    X.tag(box, `Радиатор ${i + 1}`); X.tag(front, `Радиатор ${i + 1} — гадаргуу`); X.tag(trv, "Термостат хавхлага (TRV) — P-зохицуулалт, xp = 2 K");
    X.tag(lsv, "Тэнцвэржүүлэх хавхлага (урьдчилсан тохиргоо 1…7, N)");
    const [ccv, cc] = canvas(400, 150), ctx2 = B.tex(ccv);
    const card = X.add(new T.Mesh(new T.PlaneGeometry(3.6, 1.35), B.basic({ map: ctx2 })), cx, 4.4, PZ + 0.135);
    X.tag(card, `${ROOMS[i].n}: ${ROOMS[i].s}, ${ROOMS[i].a}×${ROOMS[i].b} м, дээд давхар`);
    return { i, cx, body, box, cv, c, tx, front, sup, sup2, ret, ret2, trv, lsv, lcap, ccv, cc, ctx2, L: 2, Lr: 1, n: 0, Qn: 1000 };
  });
  /* ---------- SCADA дэлгэц ---------- */
  X.add(X.rbox(10.9, 2.65, 0.1, 0.05, "#111827"), 1.3, 5.35, PZ + 0.16);
  const scr = X.screen(10.6, 2.4, { px: 1060, bg: "#07131f" }); X.add(scr.mesh, 1.3, 5.35 + 1.325, PZ + 0.225);
  X.tag(scr.mesh, "Диспетчерийн дэлгэц: алдагдал, зарцуулга, температур");
  /* ---------- тепловизор (гурван хөлтэй) ---------- */
  const cam = new T.Group(); X.add(cam, 7.15, 0, 2.3);
  { for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.4, leg = X.cyl(0.03, 0.03, 1, "#1f2937"); cam.add(leg); seg(leg, Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55, 0, 2.6, 0); }
    const col = X.cyl(0.05, 0.05, 0.5, "#1f2937"); col.position.y = 2.55; cam.add(col); }
  const head = new T.Group(); head.position.set(0, 3.15, 0); head.rotation.y = 0.5; cam.add(head);
  { head.add(X.rbox(0.62, 0.55, 0.9, 0.06, "#f59e0b", { r: 0.5 })); const lens = X.cyl(0.17, 0.2, 0.25, "#111827"); lens.rotation.x = -Math.PI / 2; lens.position.set(0, 0.3, -0.45); head.add(lens);
    const grip = X.box(0.26, 0.45, 0.3, "#1f2937"); grip.position.set(0, -0.42, 0.15); head.add(grip); }
  const tcv = X.screen(0.56, 0.42, { px: 240, bg: "#000" }); tcv.mesh.position.set(0, 0.29, 0.455); head.add(tcv.mesh);
  X.tag(cam, "Тепловизор (ИЧ камер, ε = 0.95 — будагтай гадаргуу)");
  shadow(X.g);
  const lbSub = X.label("Дулааны төв", [-6.6, 3.5, -1.8]), lbTh = X.label("Тепловизор", [6.5, 4.05, 2.3]);

  /* ======= тооцоо ======= */
  const st = { t: 0, run: false, heat: true, Ti: [14, 14, 14], Q: [0, 0, 0], Tr: [0, 0, 0], G: [0, 0, 0], o: [1, 1, 1], H: 0, Qt: 0, Ts: 70, Trm: 50, hist: [], sized: null, pend: false, logT: -1, steps: { te: false } };
  const cons = () => R_CONS[p.cons] || R_CONS.panel, win = () => R_WIN[p.win] || R_WIN.wood, rt = () => R_TYPE[p.rt] || R_TYPE.p22, reg = () => R_REG[p.reg] || R_REG.r95;
  function loss(i, ti, te) {
    const R = ROOMS[i], C = cons(), Aw = R.nw * AWIN, Awl = R.ext * HWALL - Aw, Ar = R.a * R.b, V = Ar * HROOM, rho = rhoAir(te);
    const hw = C.Uw * Awl, hwin = win().U * Aw, hr = C.Ur * Ar, hi = rho * 1005 * (+p.n) * V / 3600, d = ti - te;
    return { w: hw * d, win: hwin * d, roof: hr * d, inf: hi * d, UA: hw + hwin + hr + hi, tot: (hw + hwin + hr + hi) * d };
  }
  // Цаг агаарын нөхөн тохируулгын муруй (EN 12828 маягийн): φ = (t_д − t_г)/(t_д − t_г,тооц)
  function curve(te) {
    const [Tsd, Trd] = reg(), ti = +p.ti, n = 1.3, phi = clamp((ti - te) / (ti - TED), 0, 1.15);
    if (phi <= 0) return [ti, ti];
    const dm = (Tsd + Trd) / 2 - ti, dl = Tsd - Trd;
    return [ti + dm * Math.pow(phi, 1 / n) + 0.5 * dl * phi, ti + dm * Math.pow(phi, 1 / n) - 0.5 * dl * phi];
  }
  const supplyT = () => p.wc ? curve(+p.te)[0] : reg()[0];
  function size() { // радиаторын сонголт: t_г = −39 °C, сонгосон горим
    const [Tsd, Trd] = reg(), ti = +p.ti, R = rt(), dT = lmtd(Tsd - ti, Trd - ti), f = Math.pow(dT / 50, R.ex);
    st.sized = { rt: p.rt, reg: p.reg, ti, dT, f, list: [] };
    RAD3.forEach((r, i) => { const Qd = loss(i, ti, TED).tot, need = Qd / f;
      if (R.sec) { r.n = clamp(Math.ceil(need / R.q - 1e-9), 3, 30); r.Qn = r.n * R.q; r.Lr = r.n * R.sec; }
      else { r.Lr = clamp(Math.ceil(need / R.q / 0.1 - 1e-9) * 0.1, 0.4, 3.0); r.n = 0; r.Qn = r.Lr * R.q; }
      r.Qd = Qd; r.Gd = Qd / (CPW * (Tsd - Trd)) * 3600 / rhoW((Tsd + Trd) / 2); // м³/ц
      st.sized.list.push({ Qd, need, Qn: r.Qn, L: r.Lr, n: r.n, short: r.Qn < need * 0.995 }); });
    place(); drawCards(); drawScr();
  }
  // Хоёр хоолойт системийн гидравлик: салааны Kv, магистралын эсэргүүцэл, насосны муруй H = H0 − kp·Q²
  function kvB(i) { const v = R_PRE[clamp(Math.round(+p["v" + (i + 1)]), 1, 8)], o = Math.max(0.03, st.o[i]) * R_KVT; return 1 / Math.sqrt(1 / (v * v) + 1 / (R_KVB * R_KVB) + 1 / (o * o)); }
  function hyd() {
    if (!st.heat) { st.G = [0, 0, 0]; st.H = 0; st.Qt = 0; return; }
    const kv = [kvB(0), kvB(1), kvB(2)], H0 = +p.H0;
    const f = (P3) => { const Q3 = kv[2] * Math.sqrt(P3 / 100), P2 = P3 + R_MAIN[2] * Q3 * Q3, Q2 = kv[1] * Math.sqrt(P2 / 100), P1 = P2 + R_MAIN[1] * (Q2 + Q3) ** 2, Q1 = kv[0] * Math.sqrt(P1 / 100), Qt = Q1 + Q2 + Q3;
      return { g: P1 + R_MAIN[0] * Qt * Qt - (H0 - R_KP * Qt * Qt), Q: [Q1, Q2, Q3], Qt, H: P1 + R_MAIN[0] * Qt * Qt }; };
    let a = 0, b = H0; for (let k = 0; k < 44; k++) { const m = (a + b) / 2; if (f(m).g > 0) b = m; else a = m; }
    const s = f((a + b) / 2); st.G = s.Q; st.Qt = s.Qt; st.H = s.H;
  }
  // Радиаторын дулаан ялгаруулалт: Q = K·LMTD^n = G·c·(Ts − Tr) → Tr-ийг хувааж олно
  function emit(r, Ts, Gm3, ti) {
    const R = rt(), m = Gm3 * rhoW(Ts - 10) / 3600, K = r.Qn / Math.pow(50, R.ex);
    if (m < 1e-6 || Ts <= ti + 0.05) return [0, ti + Math.max(0, Ts - ti) * 0.2];
    let a = ti + 1e-4, b = Ts - 1e-6;
    for (let k = 0; k < 40; k++) { const Tr = (a + b) / 2, g = K * Math.pow(lmtd(Ts - ti, Tr - ti), R.ex) - m * CPW * (Ts - Tr); if (g > 0) b = Tr; else a = Tr; }
    const Tr = (a + b) / 2; return [m * CPW * (Ts - Tr), Tr];
  }
  function stepSim(dts) {
    const te = +p.te, Ts = st.heat ? supplyT() : 0;
    for (let i = 0; i < 3; i++) st.o[i] = p.trv ? clamp((+p.ti + 1 - st.Ti[i]) / 2, 0.03, 1) : 1;
    hyd(); st.Ts = Ts;
    let sQ = 0, sG = 0;
    for (let i = 0; i < 3; i++) {
      const r = RAD3[i], [Q, Tr] = st.heat ? emit(r, Ts, st.G[i], st.Ti[i]) : [0, st.Ti[i]];
      st.Q[i] = Q; st.Tr[i] = Tr; sQ += Tr * st.G[i]; sG += st.G[i];
      const L = loss(i, st.Ti[i], te), C = R_CAP * ROOMS[i].a * ROOMS[i].b; // эффектив (идэвхтэй) дулаан багтаамж
      st.Ti[i] += dts * (Q - L.UA * (st.Ti[i] - te)) / C;
      st.Ti[i] = clamp(st.Ti[i], te, 45);
    }
    st.Trm = sG > 1e-9 ? sQ / sG : Ts;
  }
  /* ---------- дүрслэл ---------- */
  function place() {
    const R = rt();
    RAD3.forEach((r) => {
      r.L = clamp(0.6 + r.Lr * 1.4, 0.9, 3.8);
      r.box.scale.set(r.L, 1, R.d); r.box.position.set(r.cx, RY, RZ); r.front.scale.x = r.L * 0.985; r.front.position.z = RZ + R.d / 2 + 0.006;
      const xl = r.cx - r.L / 2, xr = r.cx + r.L / 2, yt = RY + RH - 0.25, yb = RY + 0.2;
      r.sup.set([xl - 0.42, YS, ZM], [xl - 0.42, yt, ZM]); r.sup2.set([xl - 0.42, yt, ZM], [xl, yt, ZM]);
      r.ret.set([xr, yb, ZM], [xr + 0.42, yb, ZM]); r.ret2.set([xr + 0.42, yb, ZM], [xr + 0.42, YR, ZM]);
      r.trv.position.set(xl - 0.22, yt + 0.02, ZM + 0.02); r.trv.rotation.set(0, 0, 0); r.trv.visible = true;
      r.lsv.position.set(xr + 0.42, yb - 0.32, ZM); r.lcap.position.set(xr + 0.42, yb - 0.06, ZM);
      r.ret2.m.visible = true;
    });
    lbSub.show(true);
  }
  // Радиаторын гадаргуу: энгийн (хавтан/секц) эсвэл тепловизор (төмрийн шкал 0…100 °C)
  function paintRad(r) {
    const c = r.c, W = 512, H = 192, R = rt(), th = !!p.thermo, Ts = st.Ts, Tr = st.Tr[r.i], ti = st.Ti[r.i];
    if (!th) {
      c.fillStyle = R.sec ? "#d6d3d1" : "#f8fafc"; c.fillRect(0, 0, W, H);
      if (R.sec) { const n = Math.max(3, r.n), w = W / n; for (let k = 0; k < n; k++) { const g = c.createLinearGradient(k * w, 0, (k + 1) * w, 0); g.addColorStop(0, "#a8a29e"); g.addColorStop(0.5, "#e7e5e4"); g.addColorStop(1, "#a8a29e"); c.fillStyle = g; rr(c, k * w + 2, 6, w - 4, H - 12, 8); c.fill(); } }
      else { c.strokeStyle = "rgba(100,116,139,.35)"; c.lineWidth = 3; for (let x = 10; x < W; x += 16) { c.beginPath(); c.moveTo(x, 10); c.lineTo(x, H - 10); c.stroke(); } c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, 10); }
    } else {
      const k = Ts > ti + 0.5 && Tr > ti + 0.05 ? Math.log((Ts - ti) / (Tr - ti)) : 6, img = c.createImageData(64, 24), D = img.data;
      for (let y = 0; y < 24; y++) for (let x = 0; x < 64; x++) {
        const s = clamp(0.78 * (y / 23) + 0.22 * (x / 63), 0, 1), T0 = st.heat && Ts > ti ? ti + (Ts - ti) * Math.exp(-k * s) : ti;
        const cl = cmap(IRON, (T0 - 10) / 85), o = (y * 64 + x) * 4; D[o] = cl[0]; D[o + 1] = cl[1]; D[o + 2] = cl[2]; D[o + 3] = 255; }
      const [tcv2, tc] = TMP; tc.putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(tcv2, 0, 0, 64, 24, 0, 0, W, H);
    }
    r.tx.needsUpdate = true;
  }
  const TMP = canvas(64, 24);
  // Радиаторын гадаргуугийн дундаж температур (экспоненциал хөргөлтийн профилийн дундаж) — тепловизорын уншилт
  function surfT(i) { const Ts = st.Ts, Tr = st.Tr[i], ti = st.Ti[i]; if (!st.heat || Ts <= ti + 0.5) return ti; if (Tr <= ti + 0.05) return ti + (Ts - ti) / 6;
    const k = Math.log((Ts - ti) / (Tr - ti)); return k < 1e-4 ? (Ts + Tr) / 2 : ti + (Ts - ti) * (1 - Math.exp(-k)) / k; }
  function drawThermo() {
    tcv.set((c, W, H) => {
      c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
      if (!p.thermo) { txt(c, "ИЧ камер · бэлэн", W / 2, H / 2, { f: F(20, 800), c: "#94a3b8", a: "center" }); return; }
      RAD3.forEach((r, i) => { const x0 = 8 + i * 74; c.drawImage(r.cv, x0, 40, 68, 62); txt(c, nf(surfT(i), 0) + "°", x0 + 34, 120, { f: F(16, 800), c: "#fde68a", a: "center" }); });
      for (let x = 0; x < W - 16; x++) { c.fillStyle = rgbS(cmap(IRON, x / (W - 16))); c.fillRect(8 + x, 140, 1, 14); }
      txt(c, "10 °C", 8, 168, { f: F(14, 700), c: "#e2e8f0" }); txt(c, "95 °C", W - 8, 168, { f: F(14, 700), c: "#e2e8f0", a: "right" });
      txt(c, "Тепловизор · дундаж t_гад", W / 2, 18, { f: F(16, 800), c: "#fbbf24", a: "center" });
    });
  }
  function drawCards() {
    RAD3.forEach((r, i) => {
      const c = r.cc, W = 400, H = 150, R = ROOMS[i], ti = st.Ti[i], dv = ti - +p.ti, colr = Math.abs(dv) < 0.75 ? "#16a34a" : dv < 0 ? "#2563eb" : "#dc2626";
      c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H); c.strokeStyle = "#cbd5e1"; c.lineWidth = 3; c.strokeRect(1.5, 1.5, W - 3, H - 3);
      // өрөөний план: гадна хана — зузаан хар, цонх — цэнхэр
      const px = 16, py = 34, pw = 96 * R.a / 4.5, ph = 96;
      c.fillStyle = "#f1f5f9"; c.fillRect(px, py, pw, ph); c.strokeStyle = "#94a3b8"; c.lineWidth = 2; c.strokeRect(px, py, pw, ph);
      c.strokeStyle = "#0f172a"; c.lineWidth = 7; c.beginPath(); c.moveTo(px, py); c.lineTo(px + pw, py); c.stroke();
      if (R.ext > R.a + 0.1) { c.beginPath(); if (i === 0) { c.moveTo(px, py); c.lineTo(px, py + ph); } else { c.moveTo(px + pw, py); c.lineTo(px + pw, py + ph); } c.stroke(); }
      c.strokeStyle = "#38bdf8"; c.lineWidth = 7; c.beginPath(); c.moveTo(px + pw * 0.3, py); c.lineTo(px + pw * 0.7, py); c.stroke();
      if (R.nw > 1) { c.beginPath(); c.moveTo(px + pw, py + ph * 0.35); c.lineTo(px + pw, py + ph * 0.7); c.stroke(); }
      c.fillStyle = "#ef4444"; c.fillRect(px + pw * 0.3, py + 6, pw * 0.4, 6);
      { const t0 = `${R.n} · ${R.s}`; c.font = F(21, 800); const fs = Math.min(21, 21 * 258 / Math.max(1, c.measureText(t0).width)); txt(c, t0, 130, 22, { f: F(fs, 800) }); }
      txt(c, `${R.a}×${R.b} м, дээд давхар`, 130, 48, { f: F(16, 600), c: "#475569" });
      txt(c, `Q₋₃₉ = ${nf(loss(i, +p.ti, TED).tot, 0)} Вт`, 130, 76, { f: F(18, 700), c: "#334155" });
      txt(c, `t = ${nf(ti, 1)} °C`, 130, 118, { f: F(34, 800), c: colr });
      r.tx2u = true; r.ctx2.needsUpdate = true;
    });
  }
  function drawScr() {
    const te = +p.te, [Tsd, Trd] = reg(), R = rt();
    scr.set((c, W, H) => {
      c.fillStyle = "#07131f"; c.fillRect(0, 0, W, H);
      txt(c, `ДИСПЕТЧЕР · t_г = ${nf(te, 0)} °C · горим ${Tsd}/${Trd} · ${p.wc ? "цаг агаарын тохируулгатай" : "тогтмол T_ш"} · ${st.heat ? "систем АЖИЛЛАЖ байна" : "систем ЗОГССОН"}`, 16, 24, { f: F(19, 800), c: "#fbbf24" });
      const cols = [["", 16], ["Q₋₃₉, Вт", 190, "right"], ["Qn, Вт", 300, "right"], [R.sec ? "секц" : "L, м", 380, "right"], ["Q одоо", 490, "right"], ["G, л/ц", 590, "right"], ["G/G_т", 680, "right"], ["T_б, °C", 770, "right"], ["тохиргоо", 880, "right"], ["t, °C", 1040, "right"]];
      const rows = RAD3.map((r, i) => { const gr = r.Gd > 0 ? st.G[i] / r.Gd : 0, gc = !st.heat ? "#94a3b8" : gr < 0.9 ? "#60a5fa" : gr > 1.15 ? "#f87171" : "#4ade80", dv = st.Ti[i] - +p.ti;
        return [ROOMS[i].n, nf(r.Qd, 0), nf(r.Qn, 0), R.sec ? String(r.n) : nf(r.Lr, 1), nf(st.Q[i], 0), nf(st.G[i] * 1000, 0), { t: nf(gr, 2), c: gc }, nf(st.Tr[i], 1), (+p["v" + (i + 1)] >= 8 ? "N" : String(p["v" + (i + 1)])) + (p.trv ? ` · ${nf(st.o[i] * 100, 0)}%` : ""), { t: nf(st.Ti[i], 1), c: Math.abs(dv) < 0.75 ? "#4ade80" : dv < 0 ? "#60a5fa" : "#f87171" }]; });
      table(c, cols, rows, 62, 34, { fs: 19 });
      txt(c, `T_ш ${nf(st.Ts, 1)} °C · T_б ${nf(st.Trm, 1)} °C · насос ${nf(st.Qt * 1000, 0)} л/ц, ${nf(st.H, 1)} кПа · хугацаа ${nf(st.t, 1)} ц`, 16, 214, { f: FM(18, 700), c: "#7dd3fc" });
    });
    ctrl.scr.set([`t_г ${nf(te, 0)}°C`, `T_ш ${nf(st.heat ? st.Ts : 0, 0)}°C`]);
  }
  function labels() { setL(lbTh, p.thermo ? "Тепловизор · идэвхтэй" : "Тепловизор"); }
  /* ---------- график ---------- */
  function cfgChart() {
    if (p.ch === "wc") X.chartCfg({ x: "Гадна агаарын температур t_г, °C", y: "Усны температур, °C", type: "line", xr: [-40, 10], yr: [15, 100], series: [{ n: "T_ш (муруй)", c: "#dc2626" }, { n: "T_б (муруй)", c: "#2563eb" }, { n: "одоогийн T_ш", c: "#f59e0b" }], lines: [{ x: +p.te, n: "t_г одоо", c: "#64748b" }] });
    else if (p.ch === "loss") X.chartCfg({ x: "Алдагдлын бүрэлдэхүүн (3 өрөө, одоогийн t_г)", y: "Q, Вт", type: "line", xr: undefined, yr: undefined, lines: [] });
    else X.chartCfg({ x: "Хугацаа τ, ц", y: "Өрөөний температур t, °C", type: "line", xr: undefined, yr: undefined, series: [{ n: "Өрөө 1", c: "#dc2626" }, { n: "Өрөө 2", c: "#16a34a" }, { n: "Өрөө 3", c: "#2563eb" }], lines: [{ y: +p.ti, n: "тохируулга", c: "#64748b" }] });
    replot();
  }
  function replot() {
    if (p.ch === "wc") { const a = [], b = []; for (let te = -40; te <= 10; te += 2) { const [s, r] = curve(te); a.push([te, s]); b.push([te, r]); } X.bars(null); X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[+p.te, supplyT()]]); }
    else if (p.ch === "loss") { let w = 0, wi = 0, ro = 0, inf = 0; for (let i = 0; i < 3; i++) { const L = loss(i, +p.ti, +p.te); w += L.w; wi += L.win; ro += L.roof; inf += L.inf; } X.bars([["Хана", Math.round(w), "#94a3b8"], ["Цонх", Math.round(wi), "#38bdf8"], ["Дээвэр", Math.round(ro), "#a16207"], ["Нэвчилт", Math.round(inf), "#16a34a"]]); }
    else { X.bars(null); for (let k = 0; k < 3; k++) X.plotSet(k, st.hist.map((h) => [h[0], h[k + 1]])); }
  }
  let dirtyT = 0, thermoT = 0;
  function refresh(all) { drawScr(); drawCards(); if (all || p.thermo) { RAD3.forEach(paintRad); drawThermo(); } labels(); }
  const I = {
    title: "Радиаторт халаалт: өрөөний дулааны алдагдал, радиаторын сонголт, хоёр хоолойт системийн тэнцвэржүүлэлт",
    goal: "Улаанбаатарын нөхцөлд (t_г = −39 °C, 1350 м) дээд давхрын гурван өрөөний <b>дулааны алдагдлыг</b> (хана, цонх, дээвэр, агаар нэвчилт) тооцож, <b>радиаторыг</b> Q = Qn·(ΔT/50)<sup>n</sup> томьёогоор сонгох; хоёр хоолойт системд <b>тэнцвэржүүлэх хавхлагын</b> нөлөө, 95/70 ба 70/50 горим, <b>цаг агаарын нөхөн тохируулгын муруй</b>, өрөөний температурын хариуг судлах.",
    kit: ["Сургалтын стенд: 3 радиатор (хавтан 22/11 эсвэл ширэм МС-140), хоёр хоолойт DN20 систем", "Дулааны төв: хавтант солилцуур, эргэлтийн насос, тэлэлтийн сав", "Термостат хавхлага (TRV), урьдчилсан тохиргоотой тэнцвэржүүлэх хавхлага (Kv 0.04…0.75)", "Цаг агаарын нөхөн тохируулгын хянагч, t_г мэдрэгч", "Хэт авианы зарцуулга хэмжигч, контакт термометр", "Тепловизор (ИЧ камер)"],
    theory: "<b>Дулааны алдагдал</b>: Q = Σ U·A·(t_д − t_г) + Q_нэвч, Q_нэвч = ρ·c<sub>p</sub>·n·V·(t_д − t_г)/3600; 1350 м-т p ≈ 86 кПа тул ρ(−39 °C) ≈ 1.28 кг/м³ (далайн түвшинд 1.51). Цонх 1.5×1.6 м, хананы өндөр 3.0 м, өрөөний өндөр 2.7 м; доод давхар халаалттай (шалны алдагдалгүй).<br><b>Радиатор</b> (EN 442): Q = Q<sub>n</sub>·(ΔT/50)<sup>n</sup>, ΔT = (T<sub>ш</sub> − T<sub>б</sub>)/ln((T<sub>ш</sub> − t_д)/(T<sub>б</sub> − t_д)) — логарифм дундаж зөрүү; хавтан 22: 1451 Вт/м, n = 1.33; хавтан 11: 754 Вт/м, n = 1.30; МС-140: 105 Вт/секц, n = 1.32 (ΔT = 50 K).<br><b>Зарцуулга</b>: G = Q/(c·(T<sub>ш</sub> − T<sub>б</sub>)); хавхлага Δp = 100·(G/Kv)² кПа (G м³/ц). Насосны муруй H = H₀ − 30·G². Магистралийн алдагдлаас болж ойрын радиатор илүү, алсынх дутуу зарцуулга авна → урьдчилсан тохиргоогоор тэнцвэржүүлнэ.<br><b>Цаг агаарын муруй</b>: φ = (t_д − t_г)/(t_д + 39), T<sub>ш</sub> = t_д + Δt<sub>m</sub>·φ<sup>1/n</sup> + ½δ·φ, T<sub>б</sub> = t_д + Δt<sub>m</sub>·φ<sup>1/n</sup> − ½δ·φ.<br><b>Өрөөний динамик</b>: C·dt/dτ = Q<sub>рад</sub> − UA·(t − t_г), C ≈ 120 кЖ/(м²·K) (шалны талбайд — агаар, тавилга, хана/хучилтын идэвхтэй давхарга); хугацааны тогтмол τ = C/UA ≈ 10…12 ц (панел), 25…30 ц (дулаалсан).<br><b>Тохируулгагүй систем</b>: T<sub>ш</sub> = 95 °C тогтмол үед t_г дулаарахад радиаторын дулаан алдагдлаас хамаагүй их болж өрөө 30…40 °C хүртэл халдаг — бодит амьдралд оршин суугчид цонх нээж дулааныг гадагш хаядаг. Иймээс эх үүсвэрийн температурын хуваарь (цаг агаарын нөхөн тохируулга) ба TRV заавал шаардлагатай.",
    safety: "95 °C-ийн хоолой, радиаторт гар хүргэхгүй (түлэгдэх аюул); хавхлагыг системийн даралттай үед салгахгүй; тэлэлтийн савны урьдчилсан даралтыг шалгана; тепловизорын хэмжилтэд будагтай гадаргуугийн ε = 0.95-ыг ашиглана, гялгар металлд алдаа их.",
    steps: [
      "Барилгын хийц, цонх, агаар нэвчилтийг сонгож гурван өрөөний дулааны алдагдлыг t_г = −39 °C-д тооцоолно («Алдагдал» график).",
      "Горимыг (95/70, 70/50, 55/45) ба радиаторын төрлийг сонгоод «Радиатор сонгох»-оор урт/секцийн тоог тодорхойлно.",
      "«Хугацаа ▶»-оор системийг ажиллуулж өрөөний температурын хариуг (14 °C-ээс) ажиглана.",
      "Тэнцвэржүүлэх хавхлага бүрэн нээлттэй (N) үед G/G_т-г тэмдэглээд урьдчилсан тохиргоог тааруулна (эсвэл «Автомат тэнцвэржүүлэлт»).",
      "t_г-г өөрчилж, цаг агаарын нөхөн тохируулгатай ба тохируулгагүй (тогтмол T_ш) горимыг харьцуулна.",
      "Тепловизороор радиаторын гадаргууг шалгана: дутуу зарцуулгатай радиаторын доод хэсэг хүйтэн байна.",
      "Хэмжилтээ хүснэгтэд бүртгэж дүгнэлт гаргана.",
    ],
    params: [
      { k: "te", n: "Гадна агаарын температур t_г", u: "°C", min: -39, max: 10, step: 1, v: -39 },
      { k: "ti", n: "Өрөөний тооцооны температур t_д", u: "°C", min: 18, max: 24, step: 1, v: 20 },
      { k: "cons", n: "Хана, дээврийн хийц", opts: Object.entries(R_CONS).map(([k, v]) => [k, v.n]), v: "panel" },
      { k: "win", n: "Цонх", opts: Object.entries(R_WIN).map(([k, v]) => [k, v.n]), v: "wood" },
      { k: "n", n: "Агаар нэвчилт n", u: "1/ц", min: 0.1, max: 1.5, step: 0.05, v: 0.5 },
      { k: "reg", n: "Тооцооны горим T_ш/T_б", opts: Object.entries(R_REG).map(([k, v]) => [k, v[2]]), v: "r95" },
      { k: "rt", n: "Радиаторын төрөл", opts: Object.entries(R_TYPE).map(([k, v]) => [k, v.n]), v: "p22" },
      { k: "wc", n: "Цаг агаарын нөхөн тохируулга (ДТ-ийн хянагч)", bool: true, v: true },
      { k: "trv", n: "Термостат хавхлага (TRV) суурилуулсан", bool: true, v: false },
      { k: "v1", n: "Тэнцвэржүүлэх хавхлага 1 (тохиргоо)", min: 1, max: 8, step: 1, v: 8, fmt: (v) => v >= 8 ? "N" : String(v) },
      { k: "v2", n: "Тэнцвэржүүлэх хавхлага 2 (тохиргоо)", min: 1, max: 8, step: 1, v: 8, fmt: (v) => v >= 8 ? "N" : String(v) },
      { k: "v3", n: "Тэнцвэржүүлэх хавхлага 3 (тохиргоо)", min: 1, max: 8, step: 1, v: 8, fmt: (v) => v >= 8 ? "N" : String(v) },
      { k: "H0", n: "Насосны напор H₀ (тэг зарцуулгад)", u: "кПа", min: 10, max: 50, step: 1, v: 30 },
      { k: "spd", n: "Загварын хурд", opts: [[0.1, "1 с = 6 мин"], [0.5, "1 с = 30 мин"], [2, "1 с = 2 ц (хурдан)"]], v: 0.5 },
      { k: "thermo", n: "Тепловизорын харагдац", bool: true, v: false },
      { k: "ch", n: "График", opts: [["t", "Өрөөний температур — хугацаа"], ["wc", "Цаг агаарын нөхөн тохируулгын муруй"], ["loss", "Алдагдлын бүрэлдэхүүн (багана)"]], v: "t" },
    ],
    actions: [
      { k: "size", n: "Радиатор сонгох (тооцоо)", icon: "check", pri: true },
      { k: "run", n: "Хугацаа ▶", icon: "play" },
      { k: "heat", n: "Систем зогсоох", icon: "fire" },
      { k: "bal", n: "Автомат тэнцвэржүүлэлт", icon: "shuffle" },
      { k: "rec", n: "Бүртгэх", icon: "plus" },
    ],
    chart: { x: "Хугацаа τ, ц", y: "Өрөөний температур t, °C", series: [{ n: "Өрөө 1", c: "#dc2626" }, { n: "Өрөө 2", c: "#16a34a" }, { n: "Өрөө 3", c: "#2563eb" }] },
    cols: ["τ, ц", "t_г, °C", "T_ш / T_б, °C", "G₁/G₂/G₃, л/ц", "t₁/t₂/t₃, °C", "Q_рад Σ, Вт"],
    view: { pos: [0.4, 6.2, 17.6], target: [0.2, 3.6, -1.6] },
    reset() {
      st.t = 0; st.run = false; st.heat = true; st.Ti = [14, 14, 14]; st.hist = []; st.logT = -1; st.steps = { te: false };
      size(); stepSim(0); st.hist.push([0, ...st.Ti]);
      X.act("run", { n: "Хугацаа ▶", on: false }); X.act("heat", { n: "Систем зогсоох", on: false });
      cfgChart(); refresh(true); X.result(null);
    },
    onParam(k) {
      if (k === "ch") { cfgChart(); return; }
      if (k === "te") st.steps.te = true;
      if (["te", "ti", "cons", "win", "n", "reg", "wc"].includes(k) && p.ch !== "t") replot();
      if (k === "ti" && p.ch === "t") cfgChart();
      if (["reg", "rt", "cons", "win", "n", "ti"].includes(k)) { st.pend = true; X.note("Өгөгдөл өөрчлөгдсөн — «Радиатор сонгох»-оор радиаторыг дахин тооцоолно уу (одоогийн радиатор хэвээр)."); }
      if (k === "rt") { const R = rt(); RAD3.forEach((r) => { if (R.sec) { r.n = clamp(Math.ceil(r.Qn / R.q), 3, 30); r.Qn = r.n * R.q; r.Lr = r.n * R.sec; } else { r.Lr = clamp(Math.round(r.Qn / R.q * 10) / 10, 0.4, 3); r.Qn = r.Lr * R.q; } }); place(); }
      if (k === "thermo") { if (p.thermo) X.step(5); RAD3.forEach(paintRad); drawThermo(); }
      if (k === "wc" && !p.wc) X.note("Цаг агаарын тохируулга унтарсан: T_ш = " + reg()[0] + " °C тогтмол. t_г дулаарахад өрөө хэт халж (30…40 °C хүртэл) — TRV асаах эсвэл тохируулгыг буцааж асаана уу.");
      stepSim(0); refresh(k === "thermo" || k === "rt");
    },
    onAction(k) {
      if (k === "size") { size(); st.pend = false; stepSim(0); refresh(true); X.step(0); X.step(1); if (p.ch !== "t") replot();
        const s = st.sized, short = s.list.some((l) => l.short);
        X.result(`<b>Радиаторын сонголт</b> (ΔT = ${nf(s.dT, 1)} K, (ΔT/50)<sup>n</sup> = ${nf(s.f, 3)}): ` + s.list.map((l, i) => `${ROOMS[i].n}: Q = ${nf(l.Qd, 0)} Вт → Qn ≥ ${nf(l.need, 0)} Вт → <b>${rt().sec ? l.n + " секц" : nf(l.L, 1) + " м"}</b>`).join("; ") + "." + (short ? " ⚠️ Зарим өрөөнд нэг радиатор хүрэлцэхгүй (3.0 м / 30 секц хязгаар) — хоёр радиатор эсвэл дулаалга шаардлагатай." : ""));
        return; }
      if (k === "run") { st.run = !st.run; X.act("run", { n: st.run ? "Хугацаа ⏸" : "Хугацаа ▶", on: st.run, icon: st.run ? "pause" : "play" }); return; }
      if (k === "heat") { st.heat = !st.heat; X.act("heat", { n: st.heat ? "Систем зогсоох" : "Систем асаах", on: !st.heat }); X.note(st.heat ? "Халаалтын систем ажиллаж эхэллээ" : "Систем зогслоо — өрөөнүүд хөрнө (дулааны тасалдал)"); stepSim(0); refresh(true); return; }
      if (k === "bal") { // 8³ хувилбараас тооцоот зарцуулгад хамгийн ойрыг сонгоно (TRV бүрэн нээлттэй үед)
        const keep = [p.v1, p.v2, p.v3], o0 = st.o.slice(); st.o = [1, 1, 1]; let best = null;
        const heat0 = st.heat; st.heat = true;
        for (let a = 1; a <= 8; a++) for (let b = 1; b <= 8; b++) for (let c = 1; c <= 8; c++) { p.v1 = a; p.v2 = b; p.v3 = c; hyd(); const e = Math.max(...st.G.map((g, i) => Math.abs(Math.log(Math.max(g, 1e-6) / RAD3[i].Gd)))); if (!best || e < best.e - 1e-9) best = { e, v: [a, b, c] }; }
        p.v1 = keep[0]; p.v2 = keep[1]; p.v3 = keep[2]; st.heat = heat0; st.o = o0;
        best.v.forEach((v, i) => X.setParam("v" + (i + 1), v)); stepSim(0); refresh(); X.step(3);
        X.result(`<b>Тэнцвэржүүлэлт</b>: урьдчилсан тохиргоо ${best.v.map((v) => v >= 8 ? "N" : v).join(" / ")} → G/G_т = ${st.G.map((g, i) => nf(g / RAD3[i].Gd, 2)).join(" / ")} (хамгийн их хазайлт ${nf((Math.exp(best.e) - 1) * 100, 0)} %). Алслагдсан радиатор (3) бүрэн нээлттэй байх нь «индекс хэлхээ» — насосны напорыг түүгээр тодорхойлно.`);
        return; }
      if (k === "rec") { record(); return; }
    },
    tick(dt) {
      if (st.run) {
        let sim = dt * (+p.spd) * 3600; const sub = Math.max(1, Math.ceil(sim / 180)), h = sim / sub;
        for (let k = 0; k < sub; k++) stepSim(h);
        const t0 = st.t; st.t += sim / 3600;
        if (Math.floor(st.t * 10) !== Math.floor(t0 * 10)) { st.hist.push([+st.t.toFixed(2), ...st.Ti.map((v) => +v.toFixed(2))]); if (st.hist.length > 600) st.hist.shift(); if (p.ch === "t") for (let k = 0; k < 3; k++) X.plot(k, st.t, st.Ti[k]); }
        if (st.t > 2 && st.heat) X.step(2);
        if (st.steps.te && st.t > 1) X.step(4);
        if (Math.floor(st.t) !== Math.floor(t0) && st.t > 0.5) { /* цаг тутам автоматаар бүртгэх биш — гараар */ }
        dirtyT += dt; if (dirtyT > 0.35) { dirtyT = 0; refresh(); }
        if (p.ch === "wc" && (thermoT += dt) > 1) { thermoT = 0; X.plotSet(2, [[+p.te, supplyT()]]); }
      }
    },
    read() {
      const sQ = st.Q.reduce((a, b) => a + b, 0), sL = [0, 1, 2].reduce((a, i) => a + loss(i, st.Ti[i], +p.te).tot, 0), sD = RAD3.reduce((a, r) => a + r.Qd, 0);
      return [["Гадна агаар / тооцооны", `${nf(+p.te, 0)} / ${nf(TED, 0)}`, "°C"], ["Тооцоот алдагдал Σ (t_г = −39 °C)", nf(sD, 0), "Вт"],
        ["Радиаторын дулаан Σ / одоогийн алдагдал Σ", `${nf(sQ, 0)} / ${nf(sL, 0)}`, "Вт"], ["Хангах / буцах ус", `${nf(st.heat ? st.Ts : 0, 1)} / ${nf(st.heat ? st.Trm : 0, 1)}`, "°C"],
        ["t₁ / t₂ / t₃", st.Ti.map((v) => nf(v, 1)).join(" / "), "°C"], ["G / G_т (1 / 2 / 3)", st.G.map((g, i) => nf(g / RAD3[i].Gd, 2)).join(" / ")],
        ["Радиатор (1 / 2 / 3)", RAD3.map((r) => rt().sec ? r.n + " с" : nf(r.Lr, 1) + " м").join(" / ")], ["Насос: G / H", `${nf(st.Qt * 1000, 0)} л/ц / ${nf(st.H, 1)} кПа`], ["Загварын хугацаа", nf(st.t, 1), "ц"]];
    },
    busy: () => st.run,
    snap: () => ({ t: st.t, run: st.run, heat: st.heat, Ti: st.Ti, hist: st.hist.slice(-300), sz: RAD3.map((r) => [r.Lr, r.n, r.Qn, r.Qd, r.Gd]) }),
    load(s) {
      if (!s) return; st.t = fin(+s.t); st.run = !!s.run; st.heat = s.heat !== false;
      if (Array.isArray(s.Ti)) st.Ti = s.Ti.slice(0, 3).map((v) => clamp(fin(+v, 14), -40, 45));
      if (Array.isArray(s.hist)) st.hist = s.hist.filter((h) => Array.isArray(h) && h.length === 4);
      if (Array.isArray(s.sz)) s.sz.slice(0, 3).forEach((z, i) => { const r = RAD3[i]; [r.Lr, r.n, r.Qn, r.Qd, r.Gd] = z.map((v) => fin(+v, 1)); });
      place(); stepSim(0); X.act("run", { n: st.run ? "Хугацаа ⏸" : "Хугацаа ▶", on: st.run, icon: st.run ? "pause" : "play" }); X.act("heat", { n: st.heat ? "Систем зогсоох" : "Систем асаах", on: !st.heat });
      cfgChart(); refresh(true);
    },
    dispose() { B.free(); },
  };
  function record() {
    X.row([nf(st.t, 1), nf(+p.te, 0), `${nf(st.heat ? st.Ts : 0, 1)} / ${nf(st.heat ? st.Trm : 0, 1)}`, st.G.map((g) => nf(g * 1000, 0)).join(" / "), st.Ti.map((v) => nf(v, 1)).join(" / "), nf(st.Q.reduce((a, b) => a + b, 0), 0)]);
    X.step(6);
    const dv = st.Ti.map((v) => v - +p.ti), worst = dv.reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a, 0);
    X.result(`<b>Бүртгэв</b> (τ = ${nf(st.t, 1)} ц, t_г = ${nf(+p.te, 0)} °C): өрөөний температур ${st.Ti.map((v) => nf(v, 1)).join(" / ")} °C. ` +
      (Math.abs(worst) < 0.75 ? "Бүх өрөө тохируулгын ±0.75 K дотор — систем тэнцвэртэй." : worst < 0 ? "Зарим өрөө дутуу халж байна — зарцуулга (тэнцвэржүүлэлт), радиаторын хэмжээ эсвэл T_ш-ийг шалгана." : !p.wc && +p.te > TED + 5 && !p.trv ? `Өрөө хэт халж байна: тохируулгагүй (T_ш = ${reg()[0]} °C тогтмол) системд t_г = ${nf(+p.te, 0)} °C үед радиаторын чадал алдагдлаас их — дулааны тэнцэл ${nf(Math.max(...st.Ti), 0)} °C орчимд тогтоно. Цаг агаарын нөхөн тохируулга эсвэл TRV асаана уу.` : "Зарим өрөө хэт халж байна — цаг агаарын тохируулга, TRV эсвэл тэнцвэржүүлэлт шаардлагатай."));
  }
  return I;
}

/* =====================================================================================================
   boiler — зуухны ашигт үйл, утааны хийн шинжилгээ
   ===================================================================================================== */
// Түлшний элементийн найрлага (ажлын масс, %), Q_н МЖ/кг; A2/B — Зигертийн коэффициент; lf — хаалт 100 %-д λ; leak — ангархайн агаар
const FUEL = {
  lig: { n: "Багануурын хүрэн нүүрс (Q_н = 14.4 МЖ/кг)", s: "хүрэн нүүрс", C: 40.5, H: 2.7, O: 12.0, N: 0.6, S: 0.3, A: 10.0, W: 33.9, LHV: 14.4, A2: 0.79, Bs: 0.008, lf: 2.4, leak: 0.15, co: [250, 3000, 1.25, 0.08, 1500, 1.9], Tf0: 170, lo: 1.5, q5: 1.8, solid: true, xr: [1.0, 3.0] },
  lpg: { n: "Шингэрүүлсэн хий, пропан-бутан (46.0 МЖ/кг)", s: "шингэрүүлсэн хий", C: 82.0, H: 18.0, O: 0, N: 0, S: 0, A: 0, W: 0, LHV: 46.0, A2: 0.63, Bs: 0.008, lf: 1.75, leak: 0.03, co: [10, 250, 1.07, 0.03, 300, 1.9], Tf0: 135, lo: 1.15, q5: 1.0, xr: [0.9, 2.0] },
  ng: { n: "Байгалийн хий, CH₄ (50.0 МЖ/кг)", s: "байгалийн хий", C: 75.0, H: 25.0, O: 0, N: 0, S: 0, A: 0, W: 0, LHV: 50.0, A2: 0.66, Bs: 0.009, lf: 1.7, leak: 0.03, co: [8, 220, 1.06, 0.03, 300, 1.9], Tf0: 130, lo: 1.15, q5: 1.0, xr: [0.9, 2.0] },
};
// Шаталтын тэнцэл (1 кг түлшинд, Нм³): V0 — онолын агаар, VR — RO₂, Vdg — хуурай утаа, VH — усны уур
function comb(F, lam) {
  const V0 = 0.0889 * (F.C + 0.375 * F.S) + 0.265 * F.H - 0.0333 * F.O, VR = 0.01866 * (F.C + 0.375 * F.S), VN0 = 0.79 * V0 + 0.008 * F.N, l = Math.max(0.7, lam);
  let Vdg, O2, COf = 0;
  if (l >= 1) { Vdg = VR + VN0 + (l - 1) * V0; O2 = 21 * (l - 1) * V0 / Vdg; }
  else { Vdg = VR + 0.79 * l * V0 + 0.008 * F.N; O2 = 0.1; COf = Math.min(VR, 2 * (1 - l) * 0.21 * V0) / Vdg; }
  return { V0, VR, Vdg, O2, COf, CO2: 100 * (VR - COf * Vdg) / Vdg, CO2max: 100 * VR / (VR + VN0), VH: 0.111 * F.H + 0.0124 * F.W + 0.0161 * l * V0 };
}
const TAIR = 20;
function boilerModel(F, lam, load, soot) {
  const c = comb(F, lam), [b0, A, l1, w, Bq, lq] = F.co;
  let co = b0 * (1 + 0.8 * (1 - load)) + A * Math.exp(Math.min(12, -(lam - l1) / w)) + Bq * Math.max(0, lam - lq) ** 2;
  if (lam < 1) co = Math.max(co, c.COf * 1e6);
  co = Math.min(co, 1e5);
  const Tf = clamp(F.Tf0 + 20 * (lam - F.lo) + 55 * (load - 1) + (soot ? 45 : 0), 60, 400);
  const q2 = (c.Vdg * 1.35 + c.VH * 1.50) * (Tf - TAIR) / (F.LHV * 1000) * 100;
  const q3 = co * 1e-6 * c.Vdg * 12.64 / F.LHV * 100;
  const q4 = F.solid ? 3.0 + 40 * Math.max(0, 1.5 - lam) ** 2 + 1.5 * Math.max(0, lam - 2.0) : 0; // гинжин сараалж, хүрэн нүүрс: q₄ ≈ 3 % (оновчтой λ-д)
  const q5 = F.q5 / Math.max(0.2, load);
  return { lam, O2: c.O2, CO2: c.CO2, CO2max: c.CO2max, CO: co, Tf, q2, q3, q4, q5, eta: 100 - q2 - q3 - q4 - q5, Vdg: c.Vdg, V0: c.V0 };
}
const siegert = (F, O2, Tf) => (Tf - TAIR) * (F.A2 / Math.max(0.3, 21 - O2) + F.Bs);

function BOILER(X) {
  const p = X.p, B = bag(X), R = rng(2024);
  const BXc = -2.8, BZc = -1.0, FZ = 0.7;
  const jacket = X.mat("#1e40af", { m: 0.35, r: 0.45 }), trim = X.mat("#cbd5e1", { m: 0.6, r: 0.35 }), dark = X.mat("#1f2937", { m: 0.5, r: 0.5 }), insul = X.mat("#d4d4d8", { m: 0.6, r: 0.35 });
  /* ---------- зуух ---------- */
  X.add(X.box(5.0, 0.3, 3.8, "#475569"), BXc, 0, BZc);
  X.tag(X.add(X.rbox(4.6, 4.8, 3.4, 0.1, jacket), BXc, 0.3, BZc), "Усан халаалтын зуух 100 кВт (галын хоолойт, 3 эргэлттэй), дулаалгатай бүрхүүл");
  X.add(X.box(4.3, 4.4, 0.06, trim), BXc, 0.5, FZ + 0.03);
  const plate = X.text("ЗУУХ · 100 кВт · 0.6 МПа · 95 °C", { w: 2.1, size: 40, color: "#0f172a", bg: "#f8fafc" }); X.add(plate, -1.9, 4.55, FZ + 0.07);
  // нүүрсний: түлэх хаалга, үнсний хаалга, бункер, үлээгч
  const coalG = new T.Group(); X.add(coalG, 0, 0, 0);
  { const door = X.rbox(1.5, 1.2, 0.1, 0.04, dark); door.position.set(BXc - 0.4, 2.35, FZ + 0.08); coalG.add(door);
    const ash = X.rbox(1.7, 0.8, 0.1, 0.04, dark); ash.position.set(BXc - 0.4, 0.75, FZ + 0.08); coalG.add(ash);
    for (const y of [2.95, 1.15]) { const h = X.cyl(0.05, 0.05, 0.5, trim); h.rotation.z = Math.PI / 2; h.position.set(BXc + 0.15, y, FZ + 0.22); coalG.add(h); }
    const hop = X.box(2.3, 1.3, 1.7, dark); hop.position.set(BXc - 0.4, 5.1, BZc + 0.6); coalG.add(hop);
    const top = X.box(2.1, 0.04, 1.5, "#1c1917", { r: 0.95 }); top.position.set(BXc - 0.4, 6.38, BZc + 0.6); coalG.add(top);
    const bin = X.box(1.7, 0.75, 1.3, "#57534e", { m: 0.4 }); bin.position.set(-6.7, 0, 0.9); coalG.add(bin);
    const lump = new T.InstancedMesh(new T.DodecahedronGeometry(0.12, 0), X.mat("#1c1917", { r: 0.8, flat: true }), 70); B.keep(lump.geometry);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3(); const r = rng(9);
    for (let i = 0; i < 70; i++) { v.set(-6.7 + (r() - 0.5) * 1.4, 0.78 + r() * 0.12, 0.9 + (r() - 0.5) * 1.05); q.setFromEuler(e.set(r() * 6, r() * 6, r() * 6)); const k = 0.6 + r() * 0.8; s.set(k, k * 0.8, k); m4.compose(v, q, s); lump.setMatrixAt(i, m4); }
    coalG.add(lump); X.tag(bin, "Багануурын хүрэн нүүрс 0…50 мм (W 34 %, A 10 %, Q_н 14.4 МЖ/кг)"); X.tag(hop, "Түлшний бункер (механик тэжээгч, гинжин сараалж)"); }
  // хийн: шатаагч, хийн шугам
  const gasG = new T.Group(); X.add(gasG, 0, 0, 0);
  { const bur = X.cyl(0.55, 0.55, 1.2, "#e5e7eb", { m: 0.4, r: 0.35 }); bur.rotation.x = Math.PI / 2; bur.position.set(BXc - 0.4, 2.65, FZ + 0.05); gasG.add(bur);
    const fan = X.rbox(0.9, 0.8, 0.9, 0.06, "#dc2626", { r: 0.45 }); fan.position.set(BXc - 0.4, 3.2, FZ + 0.75); gasG.add(fan);
    const gp = pipeRun(X, [[BXc - 1.0, 2.65, FZ + 0.8], [-6.2, 2.65, FZ + 0.8], [-6.2, 2.65, -2.9], [-6.2, 8.2, -2.9]], 0.07, X.mat("#eab308", { m: 0.4, r: 0.4 }), gasG);
    const gv = X.box(0.3, 0.3, 0.3, "#b91c1c"); gv.position.set(-5.2, 2.5, FZ + 0.8); gasG.add(gv);
    X.tag(bur, "Хийн шатаагч (2 шаттай, үлээгчтэй), шатаагчийн хоолой"); X.tag(gp[0], "Хийн шугам, хаах хавхлага"); }
  // үзэх цонх ба дөл
  const [fcv, fc] = canvas(128, 128), ftx = B.tex(fcv);
  const flame = X.add(new T.Mesh(new T.CircleGeometry(0.3, 28), B.basic({ map: ftx })), 0, 0, 0);
  const ring = X.add(new T.Mesh(new T.TorusGeometry(0.33, 0.05, 8, 28), trim), 0, 0, 0);
  X.tag(flame, "Үзэх цонх — дөлийн өнгө, хэлбэр (агаарын илүүдлийн шинж)");
  /* ---------- үлээгч сэнс, агаарын суваг, хаалт ---------- */
  X.add(X.box(1.6, 0.2, 1.3, dark), 0.9, 0, -0.3);
  const scroll = X.cyl(0.72, 0.72, 0.55, "#334155", { m: 0.45, r: 0.4 }); scroll.rotation.x = Math.PI / 2; X.add(scroll, 0.9, 0.95, -0.55); scroll.rotation.x = Math.PI / 2;
  const motor = X.cyl(0.32, 0.32, 0.7, "#0f766e", { m: 0.4 }); motor.rotation.x = Math.PI / 2; X.add(motor, 0.9, 1.0, 0.0); motor.rotation.x = Math.PI / 2;
  X.tag(scroll, "Үлээгч сэнс (шаталтын агаар)");
  const duct = X.cyl(0.26, 0.26, 1, "#94a3b8", { m: 0.6, r: 0.35 }); X.add(duct, 0, 0, 0); seg(duct, 0.35, 1.0, -0.45, BXc + 2.28, 1.0, -0.45);
  const quad = X.text("0   25   50   75   100 %", { w: 0.95, size: 34, color: "#0f172a", bg: "#fde68a" }); X.add(quad, -0.05, 1.55, -0.17);
  const lever = new T.Group(); X.add(lever, -0.05, 1.0, -0.17);
  { const ax = X.cyl(0.06, 0.06, 0.1, dark); ax.rotation.x = Math.PI / 2; lever.add(ax); const arm = X.box(0.07, 0.55, 0.05, "#dc2626"); arm.position.set(0, 0.02, 0.06); lever.add(arm); }
  X.tag(lever, "Агаарын хаалт (дэлбээт) — бариул, 0…100 %"); X.tag(duct, "Шаталтын агаарын суваг");
  /* ---------- утааны хоолой, сорьц авах цэг ---------- */
  X.tag(pipeRun(X, [[BXc, 5.1, -2.2], [BXc, 7.7, -2.2], [BXc, 7.7, -6.95]], 0.38, insul)[0], "Утааны хоолой Ø 200 мм (дулаалгатай)");
  X.add(X.box(0.9, 0.3, 0.9, insul), BXc, 4.9, -2.2);
  const port = X.cyl(0.09, 0.09, 0.3, dark); X.add(port, 0, 0, 0); seg(port, BXc + 0.35, 6.3, -2.2, BXc + 0.62, 6.3, -2.2);
  X.tag(port, "Сорьц авах цэг (зуухнаас 2D зайд, урсгалын голд)");
  const tc = X.add(X.box(0.22, 0.22, 0.22, "#ca8a04"), BXc + 0.4, 6.9, -2.2); X.tag(tc, "Термопар (K төрөл) — t_ут");
  // халаалтын ус
  const redP = X.mat("#c2410c", { m: 0.35, r: 0.4 }), bluP = X.mat("#2563eb", { m: 0.3, r: 0.4 });
  X.tag(pipeRun(X, [[BXc + 1.3, 5.1, BZc - 0.4], [BXc + 1.3, 8.3, BZc - 0.4]], 0.1, redP)[0], "Хангах ус 85 °C");
  X.tag(pipeRun(X, [[BXc - 2.25, 0.8, BZc - 1.0], [BXc - 2.7, 0.8, BZc - 1.0], [BXc - 2.7, 8.3, BZc - 1.0]], 0.1, bluP)[0], "Буцах ус 60 °C");
  /* ---------- зонд, шланг, шинжлүүр ---------- */
  const probe = new T.Group(); X.add(probe, 0, 0, 0);
  { const rod = X.cyl(0.025, 0.025, 1.3, "#9ca3af", { m: 0.8, r: 0.3 }); rod.rotation.z = Math.PI / 2; rod.position.set(0, 0, 0); probe.add(rod);
    const hd = X.rbox(0.55, 0.22, 0.2, 0.05, "#111827"); hd.position.set(0.25, -0.11, 0); probe.add(hd);
    const cone = X.cyl(0.05, 0.03, 0.12, "#111827"); cone.rotation.z = Math.PI / 2; cone.position.set(0.0, 0, 0); probe.add(cone); }
  X.tag(probe, "Сорьцын зонд (халаадаг, 1.3 м-ийн хоолой, хурц үзүүр)");
  const anal = X.device({ w: 2.4, h: 3.3, d: 0.5, color: "#1f2937", screen: { w: 2.1, h: 2.25, y: 2.05, px: 420, bg: "#06101c" }, label: "Утааны хийн шинжлүүр", labelColor: "#fbbf24", labelY: 0.42, knobs: [[-0.7, 0.75, "#f59e0b"], [0, 0.75], [0.7, 0.75]] });
  X.add(anal.g, 3.4, 0, 0.6, -0.28); X.tag(anal.g, "Утааны хийн шинжлүүр: O₂ (цахилгаан химийн), CO (H₂ нөхөлттэй, 0…8000 ppm), t_ут, t_аг; CO₂, λ, q_A тооцоолно");
  const hose = cable(X, 28, "#0f172a"); const ANC = [2.25, 0.5, 0.27];
  const PIN = [BXc + 1.3, 6.3, -2.2], POUT = [1.7, 0.23, 1.9]; // тавцан дээр хэвтэх байрлал (толгойн доод тал y ≈ 0)
  const lbD = X.label("", [-0.05, 2.0, -0.17]), lbP = X.label("Сорьц авах цэг", [BXc + 0.6, 6.75, -2.2]);
  shadow(X.g);

  /* ======= төлөв ======= */
  const st = { tt: 0, probe: 0, pTo: 0, m: { O2: 20.9, CO2: 0.04, CO: 0, Tf: 20 }, stab: 0, pend: false, ser: null, pts: [], flT: -1, scrT: 0, lastLam: -1 };
  const fuel = () => FUEL[p.fuel] || FUEL.lig, load = () => +p.load / 100;
  const lamOf = () => clamp((fuel().lf * Math.sin(clamp(+p.damp / 100, 0.05, 1) * Math.PI / 2) + fuel().leak) / load(), 0.7, 6);
  let M = null; const recalc = () => { M = boilerModel(fuel(), lamOf(), load(), !!p.soot); };
  const tau = () => p.quick ? 0.8 : 3.0, settleT = () => p.quick ? 3 : 10;
  function target() { if (st.probe < 0.999) return { O2: 20.9, CO2: 0.04, CO: 0, Tf: 20 };
    const tt = st.tt, fl = fuel().solid ? 0.25 * Math.sin(tt * 0.7) + 0.15 * Math.sin(tt * 1.9 + 1) : 0.04 * Math.sin(tt * 1.3);
    return { O2: clamp(M.O2 + fl, 0, 20.9), CO2: clamp(M.CO2 - fl * M.CO2max / 21, 0, 25), CO: M.CO * (1 + 0.06 * Math.sin(tt * 1.1)), Tf: M.Tf + 0.6 * Math.sin(tt * 0.5) }; }
  function setVis() {
    const s = !!fuel().solid; coalG.visible = s; gasG.visible = !s;
    const fx = s ? BXc - 0.4 : BXc + 1.0, fy = s ? 2.95 : 3.55, fz = s ? FZ + 0.15 : FZ + 0.1;
    flame.position.set(fx, fy, fz); ring.position.set(fx, fy, fz - 0.01);
    lever.rotation.z = -(+p.damp / 100) * Math.PI / 2 + Math.PI / 4;
    setL(lbD, `Агаарын хаалт ${p.damp} %`);
  }
  function drawFlame() {
    const lam = M.lam, s = !!fuel().solid, c = fc; c.clearRect(0, 0, 128, 128);
    c.fillStyle = "#0b0705"; c.beginPath(); c.arc(64, 64, 64, 0, TAU); c.fill();
    let inner, outer, size = 1;
    if (s) { if (lam < 1.2) { inner = "#f97316"; outer = "rgba(120,53,15,.9)"; size = 1.0; } else if (lam < 1.9) { inner = "#fde047"; outer = "rgba(249,115,22,.85)"; size = 0.9; } else { inner = "#fef3c7"; outer = "rgba(251,191,36,.5)"; size = 0.65; } }
    else { if (lam < 1.04) { inner = "#fde047"; outer = "rgba(234,88,12,.85)"; size = 1.0; } else if (lam < 1.5) { inner = "#bfdbfe"; outer = "rgba(37,99,235,.85)"; size = 0.75; } else { inner = "#dbeafe"; outer = "rgba(96,165,250,.45)"; size = 0.55; } }
    if (s) { c.fillStyle = "#7c2d12"; c.fillRect(0, 92, 128, 36); for (let i = 0; i < 14; i++) { c.fillStyle = i % 2 ? "#ea580c" : "#fbbf24"; c.beginPath(); c.arc(8 + i * 9, 98 + (i % 3) * 4, 5, 0, TAU); c.fill(); } }
    const g = c.createRadialGradient(64, 78, 4, 64, 66, 60 * size); g.addColorStop(0, inner); g.addColorStop(0.55, outer); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.beginPath(); c.ellipse(64, 70, 40 * size, 58 * size, 0, 0, TAU); c.fill();
    if (s && lam < 1.25) { c.fillStyle = "rgba(30,20,15,.55)"; c.fillRect(0, 0, 128, 40); }
    ftx.needsUpdate = true; st.lastLam = lam;
  }
  // Тогтворжилт: хамгийн бага хугацаа + шинжлүүрийн уншилт зорилтот утгад ойртсон (термопар удаан — t_ут ±1.5 K, O₂ ±0.4 %)
  function stable() { if (st.probe < 0.999 || st.stab < settleT()) return false; const tg = target(); return Math.abs(st.m.Tf - tg.Tf) < 1.5 && Math.abs(st.m.O2 - tg.O2) < 0.4; }
  function drawScr() {
    const m = st.m, F = fuel(), on = st.probe >= 0.999, lamA = m.O2 < 20.4 ? 21 / (21 - m.O2) : NaN, qA = on && m.O2 < 20.4 ? siegert(F, m.O2, m.Tf) : NaN;
    anal.scr.set((c, W, H) => {
      c.fillStyle = "#06101c"; c.fillRect(0, 0, W, H);
      txt(c, F.solid ? "Түлш: Хүрэн нүүрс" : F === FUEL.lpg ? "Түлш: Пропан-бутан" : "Түлш: Байгалийн хий", 14, 22, { f: F_(18, 800), c: "#fbbf24" });
      const co = m.CO > 8000 ? ">8000" : nf(m.CO, 0);
      const L = [["O₂", nf(m.O2, 1), "%"], ["CO₂", nf(m.CO2, 1), "%"], ["CO", co, "ppm"], ["t_ут", nf(m.Tf, 1), "°C"], ["t_аг", nf(TAIR, 1), "°C"], ["λ", Number.isFinite(lamA) ? nf(lamA, 2) : "—", ""], ["q_A", Number.isFinite(qA) ? nf(qA, 1) : "—", "%"], ["η", Number.isFinite(qA) ? nf(100 - qA, 1) : "—", "%"]];
      L.forEach(([a, b, u], i) => { const y = 62 + i * 46; txt(c, a, 18, y, { f: F_(26, 800), c: "#93c5fd" }); txt(c, b, 300, y, { f: FM(32, 800), c: a === "CO" && m.CO > 1000 ? "#f87171" : "#7dffb2", a: "right" }); txt(c, u, 312, y, { f: F_(20, 700), c: "#94a3b8" }); });
      txt(c, !on ? "Зонд гадна — орчны агаар" : stable() ? "Тогтвортой ✓ — бүртгэж болно" : "Тогтворжиж байна…", W / 2, H - 18, { f: F_(19, 800), c: !on ? "#94a3b8" : stable() ? "#4ade80" : "#fbbf24", a: "center" });
    });
  }
  const F_ = F;
  /* ---------- график ---------- */
  function cfgChart() {
    const F = fuel();
    if (p.ch === "co") X.chartCfg({ x: "Агаарын илүүдлийн коэффициент λ", y: "CO, ppm (лог)", type: "line", xr: F.xr, yr: [1, 1e5], logy: true, series: [{ n: "CO загвар", c: "#94a3b8" }, { n: "CO хэмжсэн", c: "#dc2626" }], lines: [{ x: M.lam, n: "одоо", c: "#64748b" }] });
    else X.chartCfg({ x: "Агаарын илүүдлийн коэффициент λ", y: "Ашигт үйл, %", type: "line", xr: F.xr, yr: [F.solid ? 60 : 75, 100], logy: false, series: [{ n: "η_з загвар", c: "#94a3b8" }, { n: "η_з хэмжсэн", c: "#2563eb" }, { n: "η_ут = 100 − q_A", c: "#f59e0b" }], lines: [{ x: M.lam, n: "одоо", c: "#64748b" }] });
    replot();
  }
  function replot() {
    const F = fuel(), cur = [], sp = st.pts.filter((q) => q.fuel === p.fuel).sort((a, b) => a.lam - b.lam);
    for (let l = F.xr[0]; l <= F.xr[1] + 1e-9; l += 0.05) { const m = boilerModel(F, l, load(), !!p.soot); cur.push([+l.toFixed(2), p.ch === "co" ? Math.max(1, m.CO) : m.eta]); }
    X.plotSet(0, cur);
    if (p.ch === "co") X.plotSet(1, sp.map((q) => [q.lamA, Math.max(1, q.CO)]));
    else { X.plotSet(1, sp.map((q) => [q.lamA, q.eta])); X.plotSet(2, sp.map((q) => [q.lamA, q.etaA])); }
  }
  /* ---------- бүртгэл ---------- */
  function record(auto) {
    if (st.probe < 0.999) { X.note("Эхлээд зондыг сорьц авах цэгт оруулна уу («Зонд оруулах»)", true); return false; }
    if (!stable()) { if (!st.pend) X.note("Утгууд тогтворжоогүй — тогтворжмогц автоматаар бүртгэнэ"); st.pend = true; return false; }
    st.pend = false; const F = fuel(), m = st.m, n = () => gss(R);
    const O2 = clamp(m.O2 + n() * 0.05, 0, 20.9), CO2 = clamp(m.CO2 + n() * 0.05, 0, 25), CO = Math.max(0, m.CO * (1 + n() * 0.03) + n() * 2), Tf = m.Tf + n() * 0.3;
    const lamA = 21 / Math.max(0.3, 21 - O2), qA = siegert(F, O2, Tf);
    const mm = boilerModel(F, M.lam, load(), !!p.soot), q3 = CO * 1e-6 * mm.Vdg * 12.64 / F.LHV * 100, eta = 100 - qA - q3 - mm.q4 - mm.q5;
    const pt = { fuel: p.fuel, d: +p.damp, lam: M.lam, lamA, O2, CO2, CO, Tf, qA, etaA: 100 - qA, eta, q3, q4: mm.q4, q5: mm.q5 };
    st.pts.push(pt); if (st.pts.length > 80) st.pts.shift();
    X.row([String(p.damp), nf(O2, 1), nf(CO2, 1), CO > 8000 ? ">8000" : nf(CO, 0), nf(Tf, 1), nf(lamA, 2), nf(qA, 1), `${nf(100 - qA, 1)} / ${nf(eta, 1)}`]);
    X.step(1); const sp = st.pts.filter((q) => q.fuel === p.fuel);
    if (sp.length >= 5) X.step(2); if (sp.length >= 3) X.step(3);
    replot(); if (!auto) summary();
    return true;
  }
  function summary() {
    const sp = st.pts.filter((q) => q.fuel === p.fuel); if (!sp.length) return;
    const best = sp.reduce((a, b) => b.eta > a.eta ? b : a), F = fuel(), coL = F.solid ? 500 : 100;
    const okCO = sp.filter((q) => q.CO <= coL), bestOk = okCO.length ? okCO.reduce((a, b) => b.eta > a.eta ? b : a) : null;
    if (sp.length >= 5) X.step(4); if (p.soot || +p.load < 100) X.step(5);
    X.result(`<b>${F.s}, ачаалал ${p.load} %</b>: ${sp.length} хэмжилт. Хамгийн их η_з = <b>${nf(best.eta, 1)} %</b> (λ = ${nf(best.lamA, 2)}, O₂ = ${nf(best.O2, 1)} %, хаалт ${best.d} %). ` +
      (bestOk ? `CO ≤ ${coL} ppm хязгаартай оновчтой цэг: λ ≈ ${nf(bestOk.lamA, 2)} (η_з ${nf(bestOk.eta, 1)} %). ` : "") +
      `Агаар бага үед CO огцом өсч (q₃${F.solid ? ", q₄" : ""} ↑), их үед утааны хийн эзэлхүүн ба q₂ (q_A) өснө.` + (sp.some((q) => q.O2 < 0.6) ? " ⚠️ O₂ ≈ 0 цэгүүдэд агаар дутагдаж (λ < 1) CO2 < CO₂max, CO хэмжээнээс хэтэрсэн — 21/(21 − O₂) томьёо ≈ 1 гэж буруу гаргана; η_ут-ийн өндөр утга хуурамч." : "") + (p.soot ? " ⚠️ Тортогжилт t_ут-г ≈ 45 K өсгөж η-г 2…3 %-иар бууруулна — халаалтын гадаргууг цэвэрлэнэ." : ""));
  }
  const I = {
    title: "Зуухны ашигт үйл: утааны хийн шинжилгээ, агаарын илүүдэл, Зигертийн алдагдал",
    goal: "Усан халаалтын зуухны утааны хийг шинжлүүрээр хэмжиж (O₂, CO₂, CO, t_ут), <b>агаарын илүүдлийн коэффициент</b> λ = 21/(21 − O₂), <b>Зигертийн томьёогоор</b> утааны алдагдал q_A, шаталтын ашигт үйлийг тооцох; агаарын хаалтыг өөрчилж <b>η-ийн оргил</b> ба агаар дутагдахад CO-ийн огцом өсөлтийг тогтоох (Багануурын хүрэн нүүрс ба хийн түлш).",
    kit: ["Усан халаалтын зуух 100 кВт (гинжин сараалжтай / хийн шатаагчтай)", "Утааны хийн шинжлүүр (O₂, CO мэдрэгч, K термопар), халаадаг сорьцын зонд", "Үлээгч сэнс, дэлбээт агаарын хаалт", "Түлш: Багануурын хүрэн нүүрс, пропан-бутан, байгалийн хий", "Үзэх цонх, утааны хоолойн сорьц авах цэг"],
    theory: "<b>Шаталт</b> (1 кг түлшинд, Нм³): онолын агаар V⁰ = 0.0889(C + 0.375S) + 0.265H − 0.0333O; хуурай утаа V_хут = V_RO₂ + 0.79V⁰ + 0.008N + (λ − 1)V⁰. Багануурын нүүрс (ажлын масс): C 40.5, H 2.7, O 12.0, N 0.6, S 0.3, A 10.0, W 33.9 % → V⁰ ≈ 3.93 Нм³/кг, CO₂max ≈ 19.6 %; хий: CO₂max 11.7 (CH₄)…13.8 % (C₃H₈).<br><b>Агаарын илүүдэл</b>: λ = 21/(21 − O₂) (хуурай утааны O₂, %); CO₂ = CO₂max·(21 − O₂)/21.<br><b>Зигерт</b>: q_A = (t_ут − t_аг)·(A₂/(21 − O₂) + B), A₂/B: байгалийн хий 0.66/0.009, шингэрүүлсэн хий 0.63/0.008, хүрэн нүүрс 0.79/0.008 (тооцоогоор тааруулсан). Шинжлүүрийн η_ут = 100 − q_A.<br><b>Шууд бус арга</b>: η_з = 100 − q₂ − q₃ − q₄ − q₅; q₃ = CO·V_хут·12.64/Q_н (химийн дутуу шаталт), q₄ — механик дутуу шаталт (нүүрс, шаар; гинжин сараалжид оновчтой λ-д ≈ 3 %, агаар дутахад огцом өснө), q₅ — гадаргуугийн алдагдал (ачаалал бага үед өснө).<br>Хүрэн нүүрсний гинжин сараалжид оновчтой λ ≈ 1.4…1.6, хийн шатаагчид 1.1…1.2.",
    safety: "Утааны хоолой 150…250 °C — зондыг халуун хамгаалалтын бээлийтэй барина; CO хорт хий — өрөөг агааржуулж, CO мэдрэгчтэй ажиллана; хийн шатаагчийг хийн алдагдал шалгасны дараа асаана; ажлын үед түлэх хаалгыг онгойлгохгүй (дөл үсрэх аюул).",
    steps: [
      "Түлш, ачааллыг сонгоод зондыг утааны хоолойн сорьц авах цэгт (урсгалын голд) оруулна.",
      "Утга тогтворжсоны дараа O₂, CO₂, CO, t_ут-г бүртгэнэ.",
      "Агаарын хаалтыг 15…100 %-д алхамаар өөрчилж (эсвэл «Цуврал хэмжилт») 5-аас доошгүй цэг хэмжинэ.",
      "λ = 21/(21 − O₂) ба Зигертийн q_A-г гараар тооцож шинжлүүрийн утгатай харьцуулна.",
      "η–λ, CO–λ графикаас CO-ийн хязгаартай оновчтой λ-г тодорхойлно.",
      "Тортогжилт ба бага ачааллын нөлөөг шалгаж дүгнэнэ.",
    ],
    params: [
      { k: "fuel", n: "Түлш", opts: Object.entries(FUEL).map(([k, v]) => [k, v.n]), v: "lig" },
      { k: "damp", n: "Агаарын хаалтын нээлт θ", u: "%", min: 15, max: 100, step: 1, v: 60 },
      { k: "load", n: "Зуухны ачаалал (түлшний зарцуулга)", u: "%", min: 40, max: 100, step: 5, v: 100 },
      { k: "soot", n: "Халаалтын гадаргуу тортогжсон", bool: true, v: false },
      { k: "quick", n: "Хурдан горим (тогтворжилт 4×)", bool: true, v: false },
      { k: "ch", n: "График", opts: [["eta", "Ашигт үйл — λ"], ["co", "CO — λ (лог)"]], v: "eta" },
    ],
    actions: [
      { k: "probe", n: "Зонд оруулах", icon: "drop", pri: true },
      { k: "rec", n: "Бүртгэх", icon: "plus" },
      { k: "ser", n: "Цуврал хэмжилт (хаалт 15→100 %)", icon: "play" },
      { k: "clr", n: "Цэгүүдийг цэвэрлэх", icon: "x" },
    ],
    chart: { x: "Агаарын илүүдлийн коэффициент λ", y: "Ашигт үйл, %", series: [{ n: "η_з загвар", c: "#94a3b8" }, { n: "η_з хэмжсэн", c: "#2563eb" }, { n: "η_ут = 100 − q_A", c: "#f59e0b" }] },
    cols: ["θ, %", "O₂, %", "CO₂, %", "CO, ppm", "t_ут, °C", "λ", "q_A, %", "η_ут / η_з, %"],
    view: { pos: [0.2, 6.4, 15.8], target: [-0.9, 3.7, -1.2] },
    reset() {
      st.probe = 0; st.pTo = 0; st.m = { O2: 20.9, CO2: 0.04, CO: 0, Tf: 20 }; st.stab = 0; st.pend = false; st.ser = null; st.pts = [];
      recalc(); setVis(); drawFlame(); placeProbe(); drawScr(); cfgChart(); X.result(null);
      X.act("probe", { n: "Зонд оруулах", on: false }); X.act("ser", { n: "Цуврал хэмжилт (хаалт 15→100 %)", on: false });
    },
    onParam(k) {
      recalc(); if (k !== "ch" && k !== "quick") st.stab = 0; setVis();
      if (Math.abs(M.lam - st.lastLam) > 0.03 || k === "fuel") drawFlame();
      if (k === "fuel") { cfgChart(); if (st.ser) stopSer(); } else if (k === "ch") cfgChart(); else { X.chartCfg({ lines: [{ x: M.lam, n: "одоо", c: "#64748b" }] }); replot(); }
      if (k === "soot" || k === "load") summary();
    },
    onAction(k) {
      if (k === "probe") { st.pTo = st.pTo ? 0 : 1; st.stab = 0; if (!st.pTo) { st.pend = false; if (st.ser) stopSer(); } else X.step(0); X.act("probe", { n: st.pTo ? "Зонд гаргах" : "Зонд оруулах", on: !!st.pTo }); return; }
      if (k === "rec") { record(); return; }
      if (k === "ser") {
        if (st.ser) { stopSer(); return; }
        if (!st.pTo) { st.pTo = 1; X.act("probe", { n: "Зонд гаргах", on: true }); X.step(0); }
        st.ser = { list: fuel().solid ? [15, 20, 25, 30, 35, 40, 50, 60, 75, 100] : [15, 20, 25, 30, 35, 45, 60, 80, 100], i: 0 };
        X.setParam("damp", st.ser.list[0]); I.onParam("damp"); X.act("ser", { n: "Цуврал зогсоох", on: true }); return;
      }
      if (k === "clr") { st.pts = []; replot(); X.result(null); X.note("Хэмжсэн цэгүүдийг цэвэрлэв (хүснэгт хэвээр)"); }
    },
    tick(dt) {
      st.tt += dt; const pr = st.probe; st.probe = st.pTo ? Math.min(1, pr + dt / 1.2) : Math.max(0, pr - dt / 1.2);
      if (st.probe !== pr) placeProbe();
      const tg = target(), k = 1 - Math.exp(-dt / tau());
      st.m.O2 += (tg.O2 - st.m.O2) * k; st.m.CO2 += (tg.CO2 - st.m.CO2) * k; st.m.CO += (tg.CO - st.m.CO) * k; st.m.Tf += (tg.Tf - st.m.Tf) * k * 0.6;
      if (st.probe >= 0.999) st.stab += dt; else st.stab = 0;
      if (st.pend && stable()) record();
      if (st.ser && stable()) { if (record(true)) { st.ser.i++; if (st.ser.i >= st.ser.list.length) { stopSer(); summary(); } else { X.setParam("damp", st.ser.list[st.ser.i]); I.onParam("damp"); } } }
      const s = 0.9 + 0.1 * Math.sin(performance.now() / 70) * Math.sin(performance.now() / 113); flame.scale.set(s, 0.94 + 0.08 * Math.sin(performance.now() / 90), 1);
      if ((st.scrT += dt) > 0.25) { st.scrT = 0; drawScr(); }
    },
    read() {
      const m = st.m, F = fuel(), on = st.probe >= 0.999, lamA = on ? 21 / Math.max(0.3, 21 - m.O2) : NaN, qA = on ? siegert(F, m.O2, m.Tf) : NaN;
      return [["Түлш / ачаалал", `${F.s} / ${p.load} %`], ["Хаалт θ → λ (бодит)", `${p.damp} % → ${nf(M.lam, 2)}`],
        ["O₂ / CO₂ (шинжлүүр)", on ? `${nf(m.O2, 1)} / ${nf(m.CO2, 1)}` : "— (зонд гадна)", "%"], ["CO", on ? (m.CO > 8000 ? ">8000" : nf(m.CO, 0)) : "—", "ppm"], ["t_ут / t_аг", `${nf(m.Tf, 1)} / ${TAIR}`, "°C"],
        ["λ = 21/(21 − O₂)", on ? nf(lamA, 2) : "—"], ["q_A (Зигерт) / η_ут", on ? `${nf(qA, 1)} / ${nf(100 - qA, 1)}` : "—", "%"],
        ["q₂ / q₃ / q₄ / q₅ (загвар)", `${nf(M.q2, 1)} / ${nf(M.q3, 2)} / ${nf(M.q4, 1)} / ${nf(M.q5, 1)}`, "%"], ["η_з (шууд бус, загвар)", nf(M.eta, 1), "%"]];
    },
    busy: () => !!st.ser || (st.probe > 0 && st.probe < 1) || st.pend,
    snap: () => ({ pTo: st.pTo, pts: st.pts.slice(-60) }),
    load(s) { if (!s) return; st.pTo = s.pTo ? 1 : 0; st.probe = st.pTo; if (Array.isArray(s.pts)) st.pts = s.pts.filter((q) => q && FUEL[q.fuel]); recalc(); setVis(); drawFlame(); placeProbe(); X.act("probe", { n: st.pTo ? "Зонд гаргах" : "Зонд оруулах", on: !!st.pTo }); cfgChart(); drawScr(); },
    dispose() { B.free(); },
  };
  function stopSer() { st.ser = null; X.act("ser", { n: "Цуврал хэмжилт (хаалт 15→100 %)", on: false }); }
  function placeProbe() {
    const t = st.probe, e = t * t * (3 - 2 * t), arc = Math.sin(Math.PI * e) * 1.5;
    probe.position.set(lerp(POUT[0], PIN[0], e), lerp(POUT[1], PIN[1], e) + arc, lerp(POUT[2], PIN[2], e));
    const hx = probe.position.x + 0.5, hy = probe.position.y - 0.12;
    hose.set([hx, hy, probe.position.z], ANC, 0.5 + (1 - e) * 0.2);
    lbP.show(t < 0.5);
  }
  return I;
}

/* =====================================================================================================
   phx — хавтант дулаан солилцуур (дулааны төв)
   ===================================================================================================== */
const PL = { b: 0.002, w: 0.15, L: 0.55, phi: 1.17, A: 0.096, d: 0.0005, kw: 16, Dp: 0.05 }; // хавтан: завсар, өргөн, урт, томсголт, талбай м², зузаан, λ (AISI 316), портын Ø
const cpW = (tC) => 4217 - 3.0 * tC + 0.035 * tC * tC - 1.1e-4 * tC ** 3; // Ж/(кг·K), 20…130 °C-д ±0.3 %
function phxSide(V, n, Tm) { // V м³/ц, n — сувгийн тоо
  const rho = rhoW(Tm), mu = muW(Tm), k = kW(Tm), cp = cpW(Tm), Dh = 2 * PL.b / PL.phi;
  const v = V / 3600 / (Math.max(1, n) * PL.b * PL.w), Re = rho * v * Dh / mu, Pr = mu * cp / k;
  const Nu = Re > 50 ? 0.348 * Math.pow(Re, 0.663) * Math.pow(Pr, 1 / 3) : Math.max(3.8, 0.348 * Math.pow(50, 0.663) * Math.pow(Pr, 1 / 3) * Math.pow(Re / 50, 0.5));
  const f = 1.441 * Math.pow(Math.max(Re, 10), -0.206), vp = V / 3600 / (Math.PI * PL.Dp * PL.Dp / 4);
  const dp = 4 * f * (PL.L / Dh) * rho * v * v / 2 + 1.4 * rho * vp * vp / 2;
  return { rho, cp, v, Re, Pr, h: Nu * k / Dh, dp, C: V / 3600 * rho * cp };
}
function phxCalc(P) {
  const N = Math.max(5, P.N), nh = Math.floor((N - 1) / 2), nc = N - 1 - nh, A = (N - 2) * PL.A, Rf = P.Rf;
  let Thm = P.Th - 10, Tcm = P.Tc + 10, H, Cc, U, out;
  for (let it = 0; it < 3; it++) {
    H = phxSide(P.Vh, nh, Thm); Cc = phxSide(P.Vc, nc, Tcm);
    U = 1 / (1 / H.h + PL.d / PL.kw + 1 / Cc.h + Rf);
    const Ch = H.C, Ck = Cc.C, Cmin = Math.min(Ch, Ck), Cmax = Math.max(Ch, Ck), Cr = Cmin / Math.max(Cmax, 1e-9), NTU = U * A / Math.max(Cmin, 1e-9);
    let eps;
    if (P.par) eps = (1 - Math.exp(-NTU * (1 + Cr))) / (1 + Cr);
    else eps = Cr > 0.999 ? NTU / (1 + NTU) : (1 - Math.exp(-NTU * (1 - Cr))) / (1 - Cr * Math.exp(-NTU * (1 - Cr)));
    const Q = eps * Cmin * (P.Th - P.Tc), Tho = P.Th - Q / Ch, Tco = P.Tc + Q / Ck;
    const d1 = P.par ? P.Th - P.Tc : P.Th - Tco, d2 = P.par ? Tho - Tco : Tho - P.Tc, LM = lmtd(Math.abs(d1), Math.abs(d2));
    out = { N, nh, nc, A, U, H, Cc, Ch, Ck, Cmin, Cr, NTU, eps, Q, Tho, Tco, LM, d1, d2 };
    Thm = (P.Th + Tho) / 2; Tcm = (P.Tc + Tco) / 2;
  }
  return out;
}
// Температурын профиль: x — гадаргуугийн хувь (0 = анхдагчийн оролт, дээд тал)
function phxProf(P, R, x) {
  const UA = R.U * R.A, Ch = R.Ch, Ck = R.Ck;
  if (P.par) { const k = UA * (1 / Ch + 1 / Ck), d0 = P.Th - P.Tc, I = Math.abs(k) < 1e-9 ? d0 * x : d0 * (1 - Math.exp(-k * x)) / k; return [P.Th - UA / Ch * I, P.Tc + UA / Ck * I]; }
  const k = UA * (1 / Ch - 1 / Ck), d0 = P.Th - R.Tco, I = Math.abs(k) < 1e-9 ? d0 * x : d0 * (1 - Math.exp(-k * x)) / k;
  return [P.Th - UA / Ch * I, R.Tco - UA / Ck * I];
}
const TCOL = (t) => cmap(JET, (t - 20) / 110);

function PHX(X) {
  const p = X.p, B = bag(X), R = rng(77);
  const HX = 0, ZF = -2.55, PITCH = 0.028, NMAX = 121, GX = -3.3; // солилцуурыг локал координатад барьж y-ээр 90° эргүүлнэ (багц x тэнхлэгийн дагуу)
  const blueP = X.mat("#1d4ed8", { m: 0.35, r: 0.45 }), steel = X.mat("#94a3b8", { m: 0.7, r: 0.3 }), dark = X.mat("#334155", { m: 0.5, r: 0.45 });
  const hxG = new T.Group(); X.add(hxG, GX, 0, 0); hxG.rotation.y = Math.PI / 2;
  const put = (o, x, y, z) => { hxG.add(o); o.position.set(x, y, z); return o; };
  /* ---------- хавтант солилцуур ---------- */
  X.tag(put(X.box(2.9, 7.4, 0.38, blueP), HX, 0, ZF), "Тогтмол хавтан (frame plate) — 4 холболтын хошуутай");
  const plateG = new T.BoxGeometry(2.2, 6.0, 0.018); plateG.translate(0, 3.0, 0); B.keep(plateG);
  const plates = new T.InstancedMesh(plateG, B.own("#ffffff", { m: 0.65, r: 0.3 }), NMAX); plates.frustumCulled = false; put(plates, 0, 0, 0);
  X.tag(plates, "Хавтангийн багц: AISI 316, 0.5 мм, шеврон 60°, EPDM жийргэвч; A₁ = 0.096 м²");
  { const m4 = new T.Matrix4(), c1 = X.col("#cbd5e1"), c2 = X.col("#475569"); for (let i = 0; i < NMAX; i++) { m4.makeTranslation(HX, 0.75, ZF + 0.21 + i * PITCH); plates.setMatrixAt(i, m4); plates.setColorAt(i, i % 2 ? c2 : c1); } plates.instanceMatrix.needsUpdate = true; if (plates.instanceColor) plates.instanceColor.needsUpdate = true; }
  const pp = put(X.box(2.9, 6.9, 0.3, blueP), HX, 0.4, 0); X.tag(pp, "Шахах хавтан (pressure plate)");
  put(X.box(0.5, 7.6, 0.5, blueP), HX, 0, 2.6); put(X.box(0.9, 0.2, 0.9, dark), HX, 0, 2.6); put(X.box(3.2, 0.2, 0.9, dark), HX, 0, ZF);
  X.tag(put(X.box(0.24, 0.3, 5.3, steel), HX, 7.2, 0.05), "Даацын шугам (carrying bar)");
  X.tag(put(X.box(0.2, 0.22, 5.3, steel), HX, 0.42, 0.05), "Чиглүүлэх шугам (guide bar)");
  const bolts = [[-1.3, 1.1], [1.3, 1.1], [-1.3, 6.4], [1.3, 6.4]].map(([dx, y]) => { const b = X.cyl(0.05, 0.05, 1, steel, { seg: 10 }); put(b, 0, 0, 0); const n1 = put(X.cyl(0.11, 0.11, 0.12, dark, { seg: 6 }), 0, 0, 0); n1.rotation.x = Math.PI / 2; X.tag(b, "Чангалах боолт (багцын урт = N·2.8 мм)"); return { b, n1, dx, y }; });
  // хошуу ба босоо хоолой (өнгө — температур); анхдагч — урд (локал x −1), хоёрдогч — ард
  const NZ = [{ k: "h1", x: HX - 1.0, y: 6.2, z: -3.15, n: "T₁′ ДШС оролт" }, { k: "h2", x: HX - 1.0, y: 1.6, z: -3.55, n: "T₁″ ДШС гаралт" }, { k: "c1", x: HX + 1.0, y: 1.6, z: -3.55, n: "T₂′ халаалт буцах" }, { k: "c2", x: HX + 1.0, y: 6.2, z: -3.15, n: "T₂″ халаалт хангах" }];
  NZ.forEach((q) => { q.m = B.own("#94a3b8", { m: 0.3, r: 0.45 }); const pr = pipeRun(X, [[q.x, q.y, ZF - 0.19], [q.x, q.y, q.z], [q.x, 8.9, q.z]], 0.13, q.m, hxG);
    put(X.cyl(0.2, 0.2, 0.08, dark), q.x, q.y, ZF - 0.27).rotation.x = Math.PI / 2; X.tag(pr[1], q.n); });
  const fmH = put(X.rbox(0.5, 0.55, 0.4, 0.05, "#0f766e"), HX - 1.0, 6.75, -3.15), fmC = put(X.rbox(0.5, 0.55, 0.4, 0.05, "#0f766e"), HX + 1.0, 6.75, -3.15);
  X.tag(fmH, "Хэт авианы зарцуулга хэмжигч (анхдагч)"); X.tag(fmC, "Хэт авианы зарцуулга хэмжигч (хоёрдогч)");
  const lbT1 = X.label("", [GX - 2.4, 8.3, 1.0]), lbT2 = X.label("", [GX - 2.4, 9.25, -1.0]);
  /* ---------- сувгийн томруулсан загвар ---------- */
  const CX0 = 0.75, CW = 0.72, PW = 0.1, NC = 8, YB = 1.1, YT = 6.5, CZ = -0.8, NSEG = 30;
  X.add(X.box(7.1, 0.9, 1.3, "#475569", { m: 0.3 }), CX0 + 3.3, 0, CZ);
  X.add(X.box(7.1, 0.25, 1.1, dark), CX0 + 3.3, YT, CZ); X.add(X.box(7.1, 0.25, 1.1, dark), CX0 + 3.3, YB - 0.2, CZ);
  const chans = [];
  for (let k = 0; k <= NC; k++) X.add(X.box(PW, YT - YB + 0.05, 1.0, steel), CX0 + k * (CW + PW) + PW / 2, YB - 0.02, CZ);
  for (let k = 0; k < NC; k++) {
    const geo = new T.PlaneGeometry(CW, YT - YB, 1, NSEG), col = new Float32Array(geo.attributes.position.count * 3); geo.setAttribute("color", new T.BufferAttribute(col, 3));
    const m = X.add(new T.Mesh(geo, B.basic({ vc: true })), CX0 + PW + k * (CW + PW) + CW / 2, (YB + YT) / 2, CZ + 0.3);
    const back = X.add(X.box(CW, YT - YB, 0.04, "#1e293b"), m.position.x, YB, CZ - 0.42);
    chans.push({ m, geo, col, hot: k % 2 === 0, x: m.position.x });
    X.tag(m, k % 2 === 0 ? "Анхдагч (ДШС) суваг — урсгал дээрээс доош" : "Хоёрдогч (халаалтын) суваг");
  }
  const NPP = 22, PP = new Float32Array(NC * NPP * 3), PS = new Float32Array(NC * NPP); { const r = rng(5); for (let i = 0; i < PS.length; i++) PS[i] = r(); }
  const pgeo = new T.BufferGeometry(); pgeo.setAttribute("position", new T.BufferAttribute(PP, 3)); B.keep(pgeo);
  const pts = new T.Points(pgeo, B.keep(new T.PointsMaterial({ color: X.col("#ffffff"), size: 0.09, transparent: true, opacity: 0.9, depthWrite: false }))); pts.frustumCulled = false; X.add(pts, 0, 0, 0);
  const [tcv, tcc] = canvas(1024, 150), ttx = B.tex(tcv);
  const title = X.add(new T.Mesh(new T.PlaneGeometry(6.9, 1.01), B.basic({ map: ttx, tr: true })), CX0 + 3.3, YT + 0.95, CZ + 0.1);
  X.tag(title, "Сувгийн томруулсан загвар: өнгө — температур");
  shadow(X.g);

  /* ======= төлөв ======= */
  const st = { m: { Tho: 0, Tco: 0 }, pend: false, scrT: 0, ser: [], seen: { par: false, cnt: false, N: new Set(), rf: false } };
  const P_ = () => ({ Th: +p.th, Tc: +p.tc, Vh: +p.vh, Vc: +p.vc, N: +p.np, Rf: +p.rf * 1e-4, par: p.arr === "par" });
  let RS = null; const recalc = () => { RS = phxCalc(P_()); };
  const settled = () => Math.abs(st.m.Tho - RS.Tho) < 0.06 && Math.abs(st.m.Tco - RS.Tco) < 0.06;
  function placeHX() {
    const N = +p.np; plates.count = N; const zE = ZF + 0.21 + N * PITCH;
    pp.position.z = zE + 0.05;
    bolts.forEach((b) => { seg(b.b, HX + b.dx, b.y, ZF - 0.3, HX + b.dx, b.y, zE + 0.6); b.n1.position.set(HX + b.dx, b.y, zE + 0.36); });
  }
  function paint() {
    const P = P_(), par = P.par;
    chans.forEach((c) => { const pos = c.geo.attributes.position.array;
      for (let i = 0; i < pos.length / 3; i++) { const y = pos[i * 3 + 1], x = clamp(((YT - YB) / 2 - y) / (YT - YB), 0, 1), [th, tc] = phxProf(P, RS, x), cl = TCOL(c.hot ? th : tc);
        c.col[i * 3] = (cl[0] / 255) ** 2.2; c.col[i * 3 + 1] = (cl[1] / 255) ** 2.2; c.col[i * 3 + 2] = (cl[2] / 255) ** 2.2; }
      c.geo.attributes.color.needsUpdate = true; });
    NZ.forEach((q) => { const t = q.k === "h1" ? P.Th : q.k === "h2" ? st.m.Tho : q.k === "c1" ? P.Tc : st.m.Tco; q.m.color.copy(X.col(hex2(TCOL(t)))); });
    const c = tcc; c.clearRect(0, 0, 1024, 150);
    { const t0 = `Сувгийн загвар · ${par ? "ЗЭРЭГ" : "ЭСРЭГ"} урсгал · ДШС ↓ · халаалт ${par ? "↓" : "↑"}`; c.font = F(32, 800); const fs = Math.min(32, 32 * 980 / Math.max(1, c.measureText(t0).width)); txt(c, t0, 512, 30, { f: F(fs, 800), a: "center", c: "#0f172a" }); }
    for (let x = 0; x < 900; x++) { c.fillStyle = rgbS(cmap(JET, x / 899)); c.fillRect(62 + x, 66, 1, 34); }
    for (let t = 20; t <= 130; t += 10) txt(c, String(t), 62 + (t - 20) / 110 * 899, 122, { f: F(22, 700), a: "center", c: "#334155" });
    txt(c, "°C", 990, 84, { f: F(24, 800), c: "#334155" });
    ttx.needsUpdate = true;
  }
  function labels() {
    const P = P_();
    setL(lbT1, `ДШС: T₁′ ${nf(P.Th, 1)} → T₁″ ${nf(st.m.Tho, 1)} °C`); setL(lbT2, `Халаалт: T₂′ ${nf(P.Tc, 1)} → T₂″ ${nf(st.m.Tco, 1)} °C`);
  }
  /* ---------- график ---------- */
  function cfgChart() {
    if (p.ch === "en") X.chartCfg({ x: "NTU = U·A/C_min", y: "Үр ашиг ε", type: "line", xr: [0, 6], yr: [0, 1], series: [{ n: "эсрэг урсгал", c: "#dc2626" }, { n: "зэрэг урсгал", c: "#2563eb" }, { n: "одоогийн цэг", c: "#16a34a" }], lines: [] });
    else X.chartCfg({ x: "Гадаргуугийн хувь (анхдагчийн оролтоос)", y: "Температур, °C", type: "line", xr: [0, 1], yr: undefined, series: [{ n: "T₁ анхдагч (ДШС)", c: "#dc2626" }, { n: "T₂ хоёрдогч", c: "#2563eb" }], lines: [] });
    replot();
  }
  function replot() {
    const P = P_();
    if (p.ch === "en") { const Cr = RS.Cr, a = [], b = []; for (let n = 0; n <= 6.001; n += 0.2) { a.push([+n.toFixed(1), Cr > 0.999 ? n / (1 + n) : (1 - Math.exp(-n * (1 - Cr))) / (1 - Cr * Math.exp(-n * (1 - Cr)))]); b.push([+n.toFixed(1), (1 - Math.exp(-n * (1 + Cr))) / (1 + Cr)]); }
      X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, [[Math.min(6, RS.NTU), RS.eps]]); }
    else { const a = [], b = []; for (let i = 0; i <= 40; i++) { const x = i / 40, [th, tc] = phxProf(P, RS, x); a.push([x, th]); b.push([x, tc]); } X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, []); }
  }
  function record() {
    if (!settled()) { if (!st.pend) X.note("Температур тогтворжоогүй — тогтворжмогц автоматаар бүртгэнэ"); st.pend = true; return; }
    st.pend = false; const P = P_(), n = () => gss(R) * 0.05;
    const T1o = RS.Tho + n(), T2o = RS.Tco + n(), Vh = P.Vh * (1 + gss(R) * 0.004), Vc = P.Vc * (1 + gss(R) * 0.004);
    const Q1 = Vh / 3600 * RS.H.rho * RS.H.cp * (P.Th - T1o) / 1000, Q2 = Vc / 3600 * RS.Cc.rho * RS.Cc.cp * (T2o - P.Tc) / 1000;
    const d1 = P.par ? P.Th - P.Tc : P.Th - T2o, d2 = P.par ? T1o - T2o : T1o - P.Tc, LM = lmtd(Math.abs(d1), Math.abs(d2)), Qm = (Q1 + Q2) / 2, U = Qm * 1000 / (RS.A * Math.max(LM, 1e-6));
    X.row([`${RS.N} (${nf(RS.A, 2)} м²)`, `${nf(Vh, 2)} / ${nf(Vc, 2)}`, `${nf(P.Th, 1)} / ${nf(T1o, 1)}`, `${nf(P.Tc, 1)} / ${nf(T2o, 1)}`, `${nf(Q1, 1)} / ${nf(Q2, 1)}`, nf(LM, 2), nf(U, 0), `${nf(RS.eps, 3)} / ${nf(RS.NTU, 2)}`]);
    X.step(1); X.step(2); st.ser.push({ par: P.par, N: P.N, Rf: P.Rf });
    if (P.par) st.seen.par = true; else st.seen.cnt = true; st.seen.N.add(P.N); if (P.Rf > 0) st.seen.rf = true;
    if (st.seen.par && st.seen.cnt) X.step(3); if (st.seen.N.size >= 2) X.step(4);
    X.result(`<b>${P.par ? "Зэрэг" : "Эсрэг"} урсгал, N = ${RS.N}</b>: Q₁ = ${nf(Q1, 1)} кВт, Q₂ = ${nf(Q2, 1)} кВт (зөрүү ${nf(Math.abs(Q1 - Q2) / Math.max(Qm, 1e-6) * 100, 1)} %). LMTD = ${nf(LM, 2)} K → U = Q/(A·LMTD) = <b>${nf(U, 0)} Вт/(м²·K)</b> (загвар ${nf(RS.U, 0)}). ε-NTU: NTU = ${nf(RS.NTU, 2)}, C_r = ${nf(RS.Cr, 2)} → ε = ${nf(RS.eps, 3)}.` +
      (P.par ? " Зэрэг урсгалд T₂″ < T₁″ байх ёстой — ε хязгаарлагдмал." : RS.Tco > RS.Tho ? " Эсрэг урсгалд T₂″ > T₁″ (температурын «огтлолцол») боломжтой." : "") + (P.Rf > 0 ? ` Бохирдол R_f = ${nf(P.Rf * 1e4, 1)}·10⁻⁴ м²K/Вт нь U-г ${nf((1 - RS.U / phxCalc({ ...P, Rf: 0 }).U) * 100, 0)} %-иар бууруулав.` : ""));
  }
  const I = {
    title: "Хавтант дулаан солилцуур: LMTD ба ε-NTU арга, урсгалын схем, бохирдол",
    goal: "Дулааны төвийн (ДТ) <b>хавтант дулаан солилцуурын</b> анхдагч (дулааны сүлжээ) ба хоёрдогч (барилгын халаалт) урсгалын гаралтын температурыг хэмжиж, <b>LMTD</b> аргаар дулаан дамжуулалтын коэффициент U-г, <b>ε-NTU</b> аргаар үр ашгийг тооцох; эсрэг ба зэрэг урсгал, хавтангийн тоо, зарцуулга, <b>бохирдлын эсэргүүцлийн</b> нөлөөг судлах.",
    kit: ["Хавтант дулаан солилцуур (5…121 хавтан, A₁ = 0.096 м², шеврон 60°, AISI 316)", "Анхдагч ба хоёрдогч эргэлтийн насос, тохируулах хавхлага", "Pt100 термометр 4 ш (±0.1 K)", "Хэт авианы зарцуулга хэмжигч 2 ш (±0.5 %)", "CIP угаалгын төхөөрөмж"],
    theory: "<b>Дулааны тэнцэл</b>: Q = G₁c₁(T₁′ − T₁″) = G₂c₂(T₂″ − T₂′).<br><b>LMTD</b>: Q = U·A·ΔT<sub>лог</sub>, ΔT<sub>лог</sub> = (ΔT₁ − ΔT₂)/ln(ΔT₁/ΔT₂); эсрэг урсгалд ΔT₁ = T₁′ − T₂″, ΔT₂ = T₁″ − T₂′; зэрэг урсгалд ΔT₁ = T₁′ − T₂′, ΔT₂ = T₁″ − T₂″.<br><b>ε-NTU</b>: NTU = U·A/C<sub>min</sub>, C<sub>r</sub> = C<sub>min</sub>/C<sub>max</sub>; эсрэг: ε = (1 − e<sup>−NTU(1−C_r)</sup>)/(1 − C<sub>r</sub>e<sup>−NTU(1−C_r)</sup>); зэрэг: ε = (1 − e<sup>−NTU(1+C_r)</sup>)/(1 + C<sub>r</sub>); Q = ε·C<sub>min</sub>·(T₁′ − T₂′).<br><b>U</b>: 1/U = 1/h₁ + δ/λ + 1/h₂ + R<sub>f</sub>; h = Nu·λ/D<sub>h</sub>, Nu = 0.348·Re<sup>0.663</sup>·Pr<sup>1/3</sup> (шеврон 60°), D<sub>h</sub> = 2b/φ = 3.4 мм. Δp = 4f(L/D<sub>h</sub>)ρv²/2 + порт, f = 1.441·Re<sup>−0.206</sup>.<br>Улаанбаатарын дулааны сүлжээний хуваарь: −39 °C-д анхдагч ≈ 130/70 °C, хоёрдогч 95/70 эсвэл 80/60 °C.",
    safety: "Анхдагч шугам 100…130 °C, 1.0…1.6 МПа — хавхлагыг аажуу онгойлгож/хаана (усан цохилт); боолтыг даралттай үед сулруулахгүй; CIP угаалгын хүчил (азотын/фосфорын) — нүдний шил, бээлий.",
    steps: [
      "Анхдагч (ДШС) ба хоёрдогч урсгал, оролтын температурыг тохируулж тогтворжилтыг хүлээнэ.",
      "Гаралтын температур, зарцуулгыг бүртгэж Q₁ ≈ Q₂ тэнцлийг шалгана.",
      "LMTD аргаар U-г, ε-NTU аргаар ε, NTU-г тооцож харьцуулна.",
      "Эсрэг ба зэрэг урсгалыг (гаралтын температур, профиль) харьцуулна.",
      "Хавтангийн тоо (A) ба зарцуулгын нөлөөг судална.",
      "Бохирдлын эсэргүүцэл R_f-ийн нөлөөг тогтоож, CIP угаалгаар сэргээнэ.",
    ],
    params: [
      { k: "th", n: "Анхдагч оролт T₁′ (ДШС)", u: "°C", min: 65, max: 130, step: 1, v: 100 },
      { k: "vh", n: "Анхдагч зарцуулга V₁", u: "м³/ц", min: 0.3, max: 6, step: 0.1, v: 1.5 },
      { k: "tc", n: "Хоёрдогч оролт T₂′ (халаалтын буцах)", u: "°C", min: 30, max: 60, step: 1, v: 55 },
      { k: "vc", n: "Хоёрдогч зарцуулга V₂", u: "м³/ц", min: 0.3, max: 8, step: 0.1, v: 3.0 },
      { k: "np", n: "Хавтангийн тоо N", min: 5, max: 121, step: 2, v: 25 },
      { k: "rf", n: "Бохирдлын эсэргүүцэл R_f (×10⁻⁴)", u: "м²K/Вт", min: 0, max: 5, step: 0.25, v: 0 },
      { k: "arr", n: "Урсгалын схем", opts: [["cnt", "Эсрэг урсгал"], ["par", "Зэрэг урсгал"]], v: "cnt" },
      { k: "ch", n: "График", opts: [["prof", "Температурын профиль"], ["en", "ε — NTU муруй"]], v: "prof" },
    ],
    actions: [
      { k: "rec", n: "Бүртгэх", icon: "plus", pri: true },
      { k: "cip", n: "CIP угаалга (R_f → 0)", icon: "drop" },
    ],
    chart: { x: "Гадаргуугийн хувь", y: "Температур, °C", series: [{ n: "T₁ анхдагч (ДШС)", c: "#dc2626" }, { n: "T₂ хоёрдогч", c: "#2563eb" }] },
    cols: ["N (A)", "V₁ / V₂, м³/ц", "T₁′ / T₁″, °C", "T₂′ / T₂″, °C", "Q₁ / Q₂, кВт", "LMTD, K", "U, Вт/(м²K)", "ε / NTU"],
    view: { pos: [0.4, 7.4, 18.6], target: [0.0, 4.3, -1.0] },
    reset() { recalc(); st.m.Tho = RS.Tho; st.m.Tco = RS.Tco; st.pend = false; st.ser = []; st.seen = { par: false, cnt: false, N: new Set(), rf: false }; placeHX(); paint(); labels(); cfgChart(); X.result(null); X.step(0); },
    onParam(k) {
      recalc(); if (k === "np") placeHX();
      if (k === "rf" && +p.rf > 0) st.seen.rf = true;
      if (k === "ch") cfgChart(); else replot();
      paint(); labels();
    },
    onAction(k) {
      if (k === "rec") { record(); return; }
      if (k === "cip") { if (+p.rf <= 0) { X.note("Хавтан цэвэр байна (R_f = 0)"); return; } const u0 = RS.U; X.setParam("rf", 0); I.onParam("rf"); if (st.seen.rf) X.step(5); X.note(`CIP угаалга: U ${nf(u0, 0)} → ${nf(RS.U, 0)} Вт/(м²K)`); }
    },
    tick(dt) {
      const k = 1 - Math.exp(-dt / 1.6); st.m.Tho += (RS.Tho - st.m.Tho) * k; st.m.Tco += (RS.Tco - st.m.Tco) * k;
      if (st.pend && settled()) record();
      // урсгалын бөөм: ДШС доош, халаалт — эсрэгд дээш
      const vh = RS.H.v, vc = RS.Cc.v, par = p.arr === "par";
      for (let c = 0; c < NC; c++) { const hot = c % 2 === 0, sp = dt * 0.9 * (hot ? vh : vc) / 0.15, x = chans[c].x;
        for (let j = 0; j < NPP; j++) { const i = c * NPP + j; PS[i] = (PS[i] + Math.min(sp, 0.05)) % 1; const s = PS[i], y = hot || par ? YT - s * (YT - YB) : YB + s * (YT - YB);
          PP[i * 3] = x + ((j * 37) % 7 - 3) * 0.07; PP[i * 3 + 1] = y; PP[i * 3 + 2] = CZ + 0.34; } }
      pgeo.attributes.position.needsUpdate = true;
      if ((st.scrT += dt) > 0.3) { st.scrT = 0; labels(); if (!settled()) paint(); }
    },
    read() {
      const P = P_();
      return [["Q (ε-NTU) / Q (U·A·LMTD)", `${nf(RS.Q / 1000, 1)} / ${nf(RS.U * RS.A * RS.LM / 1000, 1)}`, "кВт"], ["T₁′ → T₁″ (анхдагч)", `${nf(P.Th, 1)} → ${nf(st.m.Tho, 1)}`, "°C"], ["T₂′ → T₂″ (хоёрдогч)", `${nf(P.Tc, 1)} → ${nf(st.m.Tco, 1)}`, "°C"],
        ["LMTD", nf(RS.LM, 2), "K"], ["U / h₁ / h₂", `${nf(RS.U, 0)} / ${nf(RS.H.h, 0)} / ${nf(RS.Cc.h, 0)}`, "Вт/(м²K)"], ["A (N − 2 хавтан)", nf(RS.A, 2), "м²"],
        ["NTU / C_r / ε", `${nf(RS.NTU, 2)} / ${nf(RS.Cr, 2)} / ${nf(RS.eps, 3)}`], ["v / Re (1 | 2)", `${nf(RS.H.v, 2)} | ${nf(RS.Cc.v, 2)} м/с · ${nf(RS.H.Re, 0)} | ${nf(RS.Cc.Re, 0)}`], ["Δp (1 / 2)", `${nf(RS.H.dp / 1000, 1)} / ${nf(RS.Cc.dp / 1000, 1)}`, "кПа"]];
    },
    busy: () => !settled() || st.pend,
    snap: () => ({ m: st.m }),
    load(s) { if (!s) return; recalc(); if (s.m) { st.m.Tho = fin(+s.m.Tho, RS.Tho); st.m.Tco = fin(+s.m.Tco, RS.Tco); } placeHX(); paint(); labels(); cfgChart(); },
    dispose() { B.free(); },
  };
  return I;
}

/* =====================================================================================================
   duct — агаарын сувгийн сүлжээ, сэнс
   ===================================================================================================== */
const DSTD = [100, 125, 160, 200, 250, 315, 355, 400, 450, 500, 560, 630]; // дугуй спираль сувгийн стандарт Ø, мм
const DK_EPS = 0.15e-3, D_QD = 300, D_ROOM = 9 * 7 * 3.2; // барзгаршил, нэг диффузорын тооцоот зарцуулга м³/ц, ангийн эзэлхүүн
const D_FAN = { Qn: 1500, p0: 420 }; // сэнсний муруй: p = s²·p0·(1 + 0.3q − 0.95q²), q = Q/(s·Qn)
const dRho = rhoAir(20), dNu = 1.81e-5 / dRho;
const altshul = (D, v) => { const Re = Math.max(2300, v * D / dNu); return 0.11 * Math.pow(DK_EPS / D + 68 / Re, 0.25); };
const zDamp = (th) => 0.2 * Math.exp(0.105 * th); // дэлбээт хаалт (0° — нээлттэй)
const fanP = (Qh, s) => { const q = Qh / (Math.max(0.05, s) * D_FAN.Qn); return s * s * D_FAN.p0 * (1 + 0.3 * q - 0.95 * q * q); };
const fanEta = (Qh, s) => clamp(0.72 * (1 - ((Qh / (Math.max(0.05, s) * D_FAN.Qn) - 0.8) / 0.85) ** 2), 0.12, 0.72);
// Хэсэг: {L м, z Σζ, D мм} — Δp = (λL/D + Σζ)·ρv²/2
function segDp(sg, Qh) { const D = sg.D / 1000, A = Math.PI * D * D / 4, v = Qh / 3600 / A; return { v, dp: (altshul(D, v) * sg.L / D + sg.z) * dRho * v * v / 2, R: altshul(D, v) / D * dRho * v * v / 2 }; }

function DUCT(X) {
  const p = X.p, B = bag(X);
  const YM = 6.4, ZM = -1.6, ZB = 0.9, YD = 4.95, TX = [-3.2, 0.0, 3.2, 6.4], FX = -5.8;
  const galv = X.mat("#cbd5e1", { m: 0.75, r: 0.32 }), dark = X.mat("#334155", { m: 0.45, r: 0.45 }), unist = X.mat("#f59e0b", { m: 0.4, r: 0.45 });
  /* ---------- тулгуур хүрээ ---------- */
  for (const x of [-7.85, 7.85]) X.add(X.box(0.22, 8.3, 0.22, unist), x, 0, ZM);
  X.tag(X.add(X.box(15.9, 0.22, 0.26, unist), 0, 8.1, ZM), "Unistrut хүрээ (суваг өлгөх)");
  /* ---------- сэнс, шүүлтүүр, давтамж хувиргагч ---------- */
  X.add(X.box(1.9, 0.18, 2.4, dark), -6.3, 0, -1.2);
  const scroll = X.cyl(1.05, 1.05, 0.9, "#2563eb", { m: 0.35, r: 0.4 }); X.add(scroll, -6.3, 1.25, -2.05); scroll.rotation.x = Math.PI / 2;
  X.tag(scroll, "Төвөөс зугтах сэнс (хойш нугалсан далбаа), Q_н 1500 м³/ц");
  const outl = X.add(X.box(0.8, 1.1, 0.9, "#2563eb", { m: 0.35, r: 0.4 }), FX, 1.75, ZM);
  const mot = X.cyl(0.38, 0.38, 0.75, "#0f766e", { m: 0.4 }); X.add(mot, -6.3, 1.25, -2.8); mot.rotation.x = Math.PI / 2;
  const flt = X.add(X.box(1.5, 1.5, 0.7, "#e2e8f0", { m: 0.3 }), -6.3, 0.18, -0.75); X.tag(flt, "Халаасан шүүлтүүр F7 (EN ISO 16890 ePM1 55 %)");
  const fface = X.text("F7", { w: 0.6, size: 60, color: "#334155", bg: "#fef9c3" }); X.add(fface, -6.3, 0.93, -0.39);
  const vfd = X.device({ w: 1.7, h: 2.0, d: 0.45, color: "#e2e8f0", screen: { w: 1.45, h: 0.95, y: 1.4, px: 320, bg: "#06101c" }, label: "Давтамж хувиргагч", labelY: 0.45 });
  X.add(vfd.g, -3.9, 0, 2.1, 0.25); X.tag(vfd.g, "Давтамж хувиргагч (VFD): сэнсний эргэлт n, хэрэглэх чадал");
  /* ---------- сувгууд (нэгж радиустай цилиндр, хэмжээнд нь масштаблана) ---------- */
  const cylU = () => { const c = X.cyl(1, 1, 1, galv, { seg: 24 }); X.add(c, 0, 0, 0); return c; }, sphU = () => X.add(X.sphere(1, galv, { seg: 16 }), 0, 0, 0);
  const segR = (m, a, b, r) => { seg(m, ...a, ...b); m.scale.x = m.scale.z = r; };
  const riser = cylU(), el0 = sphU(), mains = [0, 1, 2, 3].map(() => cylU()), elE = sphU();
  const brs = [0, 1, 2, 3].map((k) => ({ h: cylU(), d: cylU(), e: sphU(), k }));
  mains.forEach((m, k) => X.tag(m, `Магистраль M${k + 1}`)); brs.forEach((b) => X.tag(b.h, `Салаа ${b.k + 1} (дэлбээт хаалттай)`));
  X.tag(riser, "Сэнсний гаралтын босоо суваг");
  // хаалтын бариул, диффузор
  const levers = brs.map((b) => { const g = new T.Group(); X.add(g, TX[b.k], YM, -0.55); const a = X.box(0.06, 0.06, 0.7, "#dc2626"); a.position.set(0, 0, 0); g.add(a);
    const hub = X.cyl(0.08, 0.08, 0.1, "#111827"); hub.rotation.z = Math.PI / 2; g.add(hub); X.tag(g, `Хаалт ${b.k + 1}: бариулын өнцөг = дэлбээний өнцөг θ`); return g; });
  const [dcv, dcc] = canvas(128, 128); { dcc.fillStyle = "#f1f5f9"; dcc.fillRect(0, 0, 128, 128); dcc.strokeStyle = "#94a3b8"; dcc.lineWidth = 6; for (let i = 1; i < 5; i++) dcc.strokeRect(i * 12, i * 12, 128 - i * 24, 128 - i * 24); }
  const dtx = B.tex(dcv), dmat = B.own("#ffffff", { map: dtx, r: 0.5 });
  const diffs = TX.map((x, k) => { const pl = X.add(X.box(0.75, 0.35, 0.75, galv), x, YD - 0.02, ZB); const face = X.add(X.box(1.25, 0.1, 1.25, dmat), x, YD - 0.1, ZB);
    X.tag(face, `Диффузор ${k + 1} (4 чиглэлт таазны, хүзүү Ø250, тооцоот 300 м³/ц)`); return face; });
  /* ---------- агаарын урсгалын бөөм ---------- */
  const NPD = 40, PP = new Float32Array(4 * NPD * 3), PS = new Float32Array(4 * NPD); { const r = rng(8); for (let i = 0; i < PS.length; i++) PS[i] = r(); }
  const pgeo = new T.BufferGeometry(); pgeo.setAttribute("position", new T.BufferAttribute(PP, 3)); B.keep(pgeo);
  const pts = new T.Points(pgeo, B.keep(new T.PointsMaterial({ color: X.col("#38bdf8"), size: 0.12, transparent: true, opacity: 0.85, depthWrite: false }))); pts.frustumCulled = false; X.add(pts, 0, 0, 0);
  const lbs = TX.map((x) => X.label("", [x, 3.95, ZB])), lbF = X.label("", [-6.3, 2.75, -1.2]);
  const room = X.text("Анги: 9 × 7 × 3.2 м, V = 202 м³ · 30 суралцагч", { w: 4.2, size: 44, color: "#334155", bg: "#f8fafc" }); X.add(room, 4.8, 7.45, ZM + 0.15);
  // магистралийг хүрээнээс өлгөх утсан шон (M10) — суваг агаарт хөвөхгүй; хаяг 4.8-ын шон дээр бэхлэгдэнэ
  for (const x of [-4.6, -1.6, 1.6, 4.8, 7.2]) { const rod = X.add(X.cyl(0.03, 0.03, 8.1 - YM, "#64748b", { m: 0.7, r: 0.35 }), x, YM, ZM); X.tag(rod, "Утсан шон M10 (сувгийн өлгүүр)"); }
  shadow(X.g);

  /* ======= тооцоо ======= */
  const st = { D: { M: [315, 315, 250, 200], B: [200, 200, 200, 200], riser: 315 }, Q: [0, 0, 0, 0], Qt: 0, pf: 0, P: [0, 0, 0, 0], pend: null, scrT: 0, did: { size: false, bal: false } };
  // Хэсгийн тодорхойлолт: магистраль M1 (сэнс → T1, 2 тохой + шилжилт), M2…M4 (тройникийн шулуун ζ 0.15), салаа (тройникийн салаа ζ 1.0 / төгсгөлийн тохой 0.3, тохой 0.3, хаалт)
  const mainSeg = (k) => ({ L: k === 0 ? 5.5 : 3.2, z: k === 0 ? 0.8 : 0.15, D: st.D.M[k] });
  const brSeg = (k) => ({ L: 3.0, z: (k === 3 ? 0.3 : 1.0) + 0.3 + zDamp(+p["d" + (k + 1)]), D: st.D.B[k] });
  const diffDp = (Qh) => 15 * (Qh / D_QD) ** 2, fltDp = (Qh) => (+p.flt) * (Qh / 1200) ** 2;
  function brDp(k, Qh) { return segDp(brSeg(k), Qh).dp + diffDp(Qh); }
  function solve(s = +p.spd / 100) {
    const brQ = (k, P) => { let a = 0, b = 6000; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (brDp(k, m) > P) b = m; else a = m; } return (a + b) / 2; };
    const f = (P4) => { const Q = [0, 0, 0, 0], P = [0, 0, 0, P4]; Q[3] = brQ(3, P4); let down = Q[3];
      for (let k = 2; k >= 0; k--) { P[k] = P[k + 1] + segDp(mainSeg(k + 1), down).dp; Q[k] = brQ(k, P[k]); down += Q[k]; }
      const req = P[0] + segDp(mainSeg(0), down).dp + fltDp(down); return { g: req - fanP(down, s), Q, P, Qt: down, req }; };
    let a = 0, b = 3000; for (let i = 0; i < 46; i++) { const m = (a + b) / 2; if (f(m).g > 0) b = m; else a = m; }
    const r = f((a + b) / 2); return r.Qt > 1 && fanP(r.Qt, s) > 0 ? r : { Q: [0, 0, 0, 0], P: [0, 0, 0, 0], Qt: 0, req: 0 };
  }
  function run() { const r = solve(); st.Q = r.Q; st.Qt = r.Qt; st.pf = r.req; st.P = r.P; }
  // Тэнцүү үрэлтийн арга: хэсэг бүрийн Ø-ийг R_тооц-д тохируулж, стандартаас дээш нь сонгоно
  function sizeAll() {
    const R0 = +p.R, pick = (Qh) => { let a = 0.05, b = 1.5; for (let i = 0; i < 40; i++) { const m = (a + b) / 2, v = Qh / 3600 / (Math.PI * m * m / 4); if (altshul(m, v) / m * dRho * v * v / 2 > R0) a = m; else b = m; } const Dc = b * 1000; return { Dc, D: DSTD.find((d) => d >= Dc * 0.97) || 630 }; };
    const out = []; [4, 3, 2, 1].forEach((n, k) => { const r = pick(n * D_QD); st.D.M[k] = r.D; out.push(["M" + (k + 1), n * D_QD, r.Dc, r.D]); });
    const rb = pick(D_QD); st.D.B = [rb.D, rb.D, rb.D, rb.D]; out.push(["Салаа", D_QD, rb.Dc, rb.D]); st.D.riser = st.D.M[0];
    return out;
  }
  /* ---------- дүрслэл ---------- */
  function place() {
    const r = (d) => d / 800; // дүрслэлд Ø-ийг 1:4 масштабаар
    segR(riser, [FX, 2.3, ZM], [FX, YM, ZM], r(st.D.riser)); el0.position.set(FX, YM, ZM); el0.scale.setScalar(r(st.D.riser));
    const xs = [FX, ...TX]; mains.forEach((m, k) => segR(m, [xs[k], YM, ZM], [xs[k + 1], YM, ZM], r(st.D.M[k])));
    elE.position.set(TX[3], YM, ZM); elE.scale.setScalar(r(st.D.M[3]));
    brs.forEach((b) => { const x = TX[b.k], rb = r(st.D.B[b.k]); segR(b.h, [x, YM, ZM], [x, YM, ZB], rb); segR(b.d, [x, YM, ZB], [x, YD + 0.3, ZB], rb); b.e.position.set(x, YM, ZB); b.e.scale.setScalar(rb);
      levers[b.k].position.set(x, YM + rb + 0.06, -0.55); levers[b.k].rotation.y = (+p["d" + (b.k + 1)]) * D2R; });
  }
  function labels() {
    TX.forEach((x, k) => { const q = st.Q[k], r = q / D_QD, ok = Math.abs(r - 1) <= 0.1; setL(lbs[k], `Д${k + 1}: ${nf(q, 0)} м³/ц (${nf(r * 100, 0)} %)${ok ? " ✓" : ""}`); });
    setL(lbF, `Сэнс ${p.spd} % · ${nf(st.pf, 0)} Па`);
  }
  const vMain = () => st.D.M.map((d, k) => segDp(mainSeg(k), st.Q.slice(k).reduce((a, b) => a + b, 0)).v);
  const vBr = () => st.Q.map((q, k) => segDp(brSeg(k), q).v);
  const noise = (k) => { const vn = st.Q[k] / 3600 / (Math.PI * 0.25 * 0.25 / 4); return st.Q[k] < 5 ? 0 : 26 + 55 * Math.log10(Math.max(0.1, vn)) + 0.15 * (+p["d" + (k + 1)]) - 10; }; // диффузорын L_WA − өрөөний шингээлт ≈ 10 дБ
  const roomNoise = () => 10 * Math.log10(st.Q.reduce((a, q, k) => a + (q > 5 ? 10 ** (noise(k) / 10) : 0), 1e-3));
  function drawVfd() {
    const s = +p.spd / 100, P = st.Qt / 3600 * st.pf / fanEta(st.Qt, s);
    vfd.scr.set([`${nf(50 * s, 1)} Гц`, `${nf(P / 1000, 2)} кВт`]);
  }
  /* ---------- график ---------- */
  function cfgChart() {
    if (p.ch === "br") X.chartCfg({ x: "Диффузор", y: "Q / Q_тооц, %", type: "line", xr: undefined, yr: [0, 160], lines: [{ y: 90, n: "−10 %", c: "#16a34a" }, { y: 110, n: "+10 %", c: "#16a34a" }] });
    else X.chartCfg({ x: "Зарцуулга Q, м³/ц", y: "Даралт Δp, Па", type: "line", xr: [0, 2200], yr: [0, 500], series: [{ n: `Сэнс n`, c: "#2563eb" }, { n: "Сэнс 100 %", c: "#93c5fd" }, { n: "Систем", c: "#dc2626" }, { n: "Ажлын цэг", c: "#0f172a" }], lines: [{ x: 1200, n: "тооцоот 1200", c: "#16a34a" }] });
    replot();
  }
  function replot() {
    if (p.ch === "br") { X.bars(st.Q.map((q, k) => [`Д${k + 1}`, Math.round(q / D_QD * 100), Math.abs(q / D_QD - 1) <= 0.1 ? "#16a34a" : q < D_QD ? "#2563eb" : "#dc2626"])); return; }
    X.bars(null); const s = +p.spd / 100, a = [], b = [], c = [], K = st.Qt > 1 ? st.pf / (st.Qt * st.Qt) : 0;
    for (let Q = 0; Q <= 2200; Q += 50) { const pa = fanP(Q, s), pb = fanP(Q, 1); if (pa > 0) a.push([Q, pa]); if (pb > 0) b.push([Q, pb]); c.push([Q, K * Q * Q]); }
    X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c.filter((q) => q[1] <= 600)); X.plotSet(3, [[st.Qt, st.pf]]);
  }
  function upd() { run(); place(); labels(); drawVfd(); replot(); }
  function record() {
    const s = +p.spd / 100, P = st.Qt / 3600 * st.pf / fanEta(st.Qt, s);
    X.row([String(p.spd), [1, 2, 3, 4].map((k) => String(p["d" + k])).join("/"), st.Q.map((q) => nf(q, 0)).join(" / "), nf(st.Qt, 0), nf(st.pf, 0), nf(P, 0), nf(st.Qt / D_ROOM, 1)]);
    X.step(5); const dev = Math.max(...st.Q.map((q) => Math.abs(q / D_QD - 1))) * 100, vm = Math.max(...vMain()), vb = Math.max(...vBr()), L = roomNoise();
    X.result(`<b>Ажлын цэг</b>: Q = ${nf(st.Qt, 0)} м³/ц, Δp = ${nf(st.pf, 0)} Па, N = ${nf(P, 0)} Вт (η = ${nf(fanEta(st.Qt, s) * 100, 0)} %). Агаар солилцоо <b>${nf(st.Qt / D_ROOM, 1)} 1/ц</b> (${nf(st.Qt / 3.6 / 30, 1)} л/с/хүн; EN 16798-1 II анги ≈ 7 л/с/хүн + талбайн 0.7 л/(с·м²)). Салааны хамгийн их хазайлт ${nf(dev, 0)} %${dev <= 10 ? " — тэнцвэртэй ✓" : " — тэнцвэржүүлэх шаардлагатай"}. ` +
      `v_магистраль max ${nf(vm, 1)} м/с ${vm > 8 ? "⚠️ (> 8)" : "✓"}, v_салаа max ${nf(vb, 1)} м/с ${vb > 5 ? "⚠️ (> 5)" : "✓"}; ангийн дуу чимээ ≈ ${nf(L, 0)} дБ(A) ${L > 35 ? "⚠️ (> 35)" : "✓"}.`);
  }
  const I = {
    title: "Агаарын суваг, сэнс: тэнцүү үрэлтийн арга, сэнс ба системийн муруй, салааны тэнцвэржүүлэлт",
    goal: "Ангийн (9×7×3.2 м, 30 хүн) механик агааржуулалтын 4 диффузортой сувгийн сүлжээг <b>тэнцүү үрэлтийн аргаар</b> хэмжээ сонгож, үрэлт ба орон нутгийн эсэргүүцлийг тооцох; <b>сэнсний муруй ба системийн муруйн</b> огтлолцлоор ажлын цэгийг тодорхойлох; дэлбээт хаалтаар <b>салааны зарцуулгыг тэнцвэржүүлж</b>, агаар солилцооны давтамж, хурд, дуу чимээний хязгаарыг шалгах.",
    kit: ["Төвөөс зугтах сэнс (Q_н 1500 м³/ц), давтамж хувиргагч", "F7 халаасан шүүлтүүр", "Дугуй спираль суваг Ø100…630 (цайрдсан ган, k = 0.15 мм)", "Дэлбээт тохируулах хаалт 4 ш, 4 чиглэлт таазны диффузор 4 ш (хүзүү Ø250)", "Агаарын юүлүүр, дифференциал манометр"],
    theory: "<b>Үрэлт</b>: R = λ/D·ρv²/2, λ = 0.11·(k/D + 68/Re)<sup>0.25</sup> (Альтшуль), Re = vD/ν; ρ(20 °C, 1350 м) ≈ 1.02 кг/м³ — далайн түвшнээс 15 % бага.<br><b>Орон нутгийн</b>: Δp = Σζ·ρv²/2 (тохой ζ 0.3, тройникийн шулуун 0.15, салаа 1.0, дэлбээт хаалт ζ ≈ 0.2·e<sup>0.105θ</sup>), диффузор 15 Па (300 м³/ц) — диффузорын эсэргүүцэл их байх тусам салаанууд өөрөө тэнцвэржих хандлагатай.<br><b>Тэнцүү үрэлтийн арга</b>: бүх хэсэгт R ≈ R_тооц (0.8…1.5 Па/м) байхаар Ø-ийг сонгож стандарт руу дээш бөөрөнхийлнө.<br><b>Сэнс</b>: Δp_с(Q, n) — ижил төстэйн хууль: Q ~ n, Δp ~ n², N ~ n³; систем Δp = K·Q². Ажлын цэг — огтлолцол; N = Q·Δp/η.<br><b>Шалгуур</b>: магистраль v ≤ 6…8 м/с, салаа ≤ 4…5 м/с, ангид L ≤ 35 дБ(A); n = Q/V (1/ц).",
    safety: "Сэнсний бүрхүүлийг ажиллаж байхад нээхгүй, тэжээлийг салгаж түгжинэ (LOTO); өндөрт ажиллахдаа шат/тавцан ашиглана; сувгийн хурц ирмэгт бээлий өмсөнө.",
    steps: [
      "R_тооц-ыг сонгоод «Хэмжээ сонгох»-оор магистраль, салааны Ø-ийг тэнцүү үрэлтийн аргаар тодорхойлно.",
      "Сэнсний эргэлтийг өөрчилж ажлын цэг (сэнс ↔ систем муруй) хэрхэн шилжихийг ажиглана.",
      "Хаалт бүгд нээлттэй үед салааны зарцуулгыг (ойрын салаа илүү) тэмдэглэнэ.",
      "Хаалтуудаар (эсвэл «Пропорционал тэнцвэржүүлэлт») салаа бүрийг ±10 %-д оруулна.",
      "Шүүлтүүрийн бохирдлын (Δp өсөлт) нөлөөг ажлын цэг дээр шалгана.",
      "Хэмжилтээ бүртгэж агаар солилцоо, хурд, дуу чимээг хязгаартай харьцуулна.",
    ],
    params: [
      { k: "spd", n: "Сэнсний эргэлт n (VFD)", u: "%", min: 40, max: 100, step: 1, v: 85 },
      { k: "R", n: "Тооцооны хувийн үрэлт R_тооц", u: "Па/м", min: 0.5, max: 2.5, step: 0.1, v: 1.0 },
      { k: "flt", n: "Шүүлтүүрийн Δp (1200 м³/ц-д)", u: "Па", min: 50, max: 300, step: 10, v: 100 },
      { k: "d1", n: "Хаалт 1 (θ, 0 = нээлттэй)", u: "°", min: 0, max: 70, step: 1, v: 0 },
      { k: "d2", n: "Хаалт 2", u: "°", min: 0, max: 70, step: 1, v: 0 },
      { k: "d3", n: "Хаалт 3", u: "°", min: 0, max: 70, step: 1, v: 0 },
      { k: "d4", n: "Хаалт 4 (төгсгөл)", u: "°", min: 0, max: 70, step: 1, v: 0 },
      { k: "ch", n: "График", opts: [["fan", "Сэнс ба системийн муруй"], ["br", "Салааны зарцуулга, % (багана)"]], v: "fan" },
    ],
    actions: [
      { k: "size", n: "Хэмжээ сонгох (тэнцүү үрэлт)", icon: "check", pri: true },
      { k: "bal", n: "Пропорционал тэнцвэржүүлэлт", icon: "shuffle" },
      { k: "rec", n: "Бүртгэх", icon: "plus" },
    ],
    chart: { x: "Зарцуулга Q, м³/ц", y: "Даралт Δp, Па", series: [{ n: "Сэнс n", c: "#2563eb" }, { n: "Сэнс 100 %", c: "#93c5fd" }, { n: "Систем", c: "#dc2626" }, { n: "Ажлын цэг", c: "#0f172a" }] },
    cols: ["n, %", "θ₁/θ₂/θ₃/θ₄, °", "Q₁ / Q₂ / Q₃ / Q₄, м³/ц", "Q_Σ, м³/ц", "Δp_с, Па", "N, Вт", "n, 1/ц"],
    view: { pos: [0.2, 6.6, 17.2], target: [0.2, 4.0, -0.6] },
    reset() { st.D = { M: [315, 315, 250, 200], B: [200, 200, 200, 200], riser: 315 }; sizeAll(); st.did = { size: false, bal: false, spd: false, flt: false }; upd(); cfgChart(); X.result(null); },
    onParam(k) {
      if (k === "ch") { cfgChart(); return; }
      if (k === "R") X.note("R_тооц өөрчлөгдлөө — «Хэмжээ сонгох»-оор сувгийг дахин сонгоно");
      if (k === "spd") { X.step(1); } if (k === "flt") X.step(4);
      upd();
      if (/^d\d$/.test(k) && Math.max(...st.Q.map((q) => Math.abs(q / D_QD - 1))) <= 0.1) X.step(3);
    },
    onAction(k) {
      if (k === "size") { const t = sizeAll(); upd(); X.step(0); X.step(2);
        X.result(`<b>Тэнцүү үрэлтийн арга</b> (R_тооц = ${nf(+p.R, 1)} Па/м): ` + t.map(([n, q, dc, d]) => `${n}: ${q} м³/ц → Ø${nf(dc, 0)} → <b>Ø${d}</b>`).join("; ") + `. Хаалт нээлттэй үед салааны зарцуулга ${st.Q.map((q) => nf(q / D_QD * 100, 0)).join(" / ")} % — ойрын салаа илүү авна.`); return; }
      if (k === "bal") { // пропорционал арга: индекс салааг (хамгийн бага харьцаа) нээлттэй үлдээж бусдыг хааж, дараа нь сэнсээр нийт зарцуулгыг тохируулна
        const th = [0, 0, 0, 0]; for (let k2 = 1; k2 <= 4; k2++) p["d" + k2] = 0;
        for (let it = 0; it < 60; it++) { const r = solve(); const ra = r.Q.map((q) => q / D_QD), mn = Math.min(...ra);
          ra.forEach((x, j) => { th[j] = clamp(th[j] + 18 * Math.log(x / mn), 0, 70); }); const m0 = Math.min(...th); for (let j = 0; j < 4; j++) { th[j] -= m0; p["d" + (j + 1)] = th[j]; } }
        let a = 0.4, b = 1.0; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (solve(m).Qt > 4 * D_QD) b = m; else a = m; }
        const sp = clamp(Math.round((a + b) / 2 * 100), 40, 100);
        th.forEach((t, j) => X.setParam("d" + (j + 1), Math.round(t))); X.setParam("spd", sp); upd(); X.step(3);
        X.result(`<b>Пропорционал тэнцвэржүүлэлт</b>: θ = ${th.map((t) => Math.round(t)).join(" / ")}°, сэнс ${sp} % → Q = ${st.Q.map((q) => nf(q, 0)).join(" / ")} м³/ц (Σ ${nf(st.Qt, 0)}). Индекс хэлхээ (хамгийн их эсэргүүцэлтэй) салааны хаалт бүрэн нээлттэй үлдэнэ — илүүдэл даралтыг хаалтаар биш, сэнсний эргэлтээр бууруулж эрчим хүч хэмнэнэ.`);
        return; }
      if (k === "rec") record();
    },
    tick(dt) {
      for (let k = 0; k < 4; k++) { const sp = dt * 0.35 * st.Q[k] / D_QD, x0 = TX[k];
        for (let j = 0; j < NPD; j++) { const i = k * NPD + j; PS[i] = (PS[i] + Math.min(0.05, sp)) % 1; const s = PS[i], dir = j % 4, ang = dir * Math.PI / 2 + ((j * 13) % 7 - 3) * 0.06, rr2 = 0.62 + s * 2.1;
          const vis = st.Q[k] > 5; PP[i * 3] = vis ? x0 + Math.cos(ang) * rr2 : 0; PP[i * 3 + 1] = vis ? YD - 0.16 - s * s * 1.6 : -50; PP[i * 3 + 2] = vis ? ZB + Math.sin(ang) * rr2 * 0.85 : 0; } }
      pgeo.attributes.position.needsUpdate = true;
    },
    read() {
      const s = +p.spd / 100, P = st.Qt / 3600 * st.pf / fanEta(st.Qt, s), vm = vMain(), vb = vBr();
      return [["Q_Σ / n (агаар солилцоо)", `${nf(st.Qt, 0)} м³/ц / ${nf(st.Qt / D_ROOM, 1)}`, "1/ц"], ["Q₁ / Q₂ / Q₃ / Q₄", st.Q.map((q) => nf(q, 0)).join(" / "), "м³/ц"], ["Сэнс: Δp / N / η", `${nf(st.pf, 0)} Па / ${nf(P, 0)} Вт / ${nf(fanEta(st.Qt, s) * 100, 0)} %`],
        ["Ø M1…M4 / салаа", `${st.D.M.join("/")} / ${st.D.B[0]}`, "мм"], ["v магистраль M1…M4", vm.map((v) => nf(v, 1)).join(" / "), "м/с"], ["v салаа 1…4", vb.map((v) => nf(v, 1)).join(" / "), "м/с"],
        ["R (M1 / салаа 1)", `${nf(segDp(mainSeg(0), st.Qt).R, 2)} / ${nf(segDp(brSeg(0), st.Q[0]).R, 2)}`, "Па/м"], ["Шүүлтүүр / диффузор Δp", `${nf(fltDp(st.Qt), 0)} / ${nf(diffDp(st.Q[0]), 0)}`, "Па"], ["Дуу чимээ (анги)", nf(roomNoise(), 0), "дБ(A)"]];
    },
    busy: () => false,
    snap: () => ({ D: st.D }),
    load(s) { if (!s || !s.D) return; const ok = (a) => Array.isArray(a) && a.length === 4 && a.every((d) => DSTD.includes(+d)); if (ok(s.D.M) && ok(s.D.B)) { st.D = { M: s.D.M.map(Number), B: s.D.B.map(Number), riser: +s.D.M[0] }; } upd(); cfgChart(); },
    dispose() { B.free(); },
  };
  return I;
}

/* =====================================================================================================
   airm — Пито хоолойн траверс, анемометр, агаарын юүлүүр
   ===================================================================================================== */
// Траверсын цэгүүд x/D (ASHRAE Fundamentals ch. 36, ISO 3966): лог-Чебышев ба тэнцүү талбай
const A_METH = {
  lt6: { n: "Лог-Чебышев, 6 цэг", x: [0.032, 0.135, 0.321, 0.679, 0.865, 0.968] },
  lt8: { n: "Лог-Чебышев, 8 цэг", x: [0.021, 0.117, 0.184, 0.345, 0.655, 0.816, 0.883, 0.979] },
  lt10: { n: "Лог-Чебышев, 10 цэг", x: [0.019, 0.076, 0.153, 0.217, 0.361, 0.639, 0.783, 0.847, 0.924, 0.981] },
  ea10: { n: "Тэнцүү талбай, 10 цэг", x: [0.026, 0.082, 0.146, 0.226, 0.342, 0.658, 0.774, 0.854, 0.918, 0.974] },
};
const A_D = 0.16, A_AREA = Math.PI * A_D * A_D / 4, A_OIL = 826, A_LMAX = 150; // сувгийн Ø, м; налуу манометрийн шингэн кг/м³; шкал мм
const A_CORE = 0.18 * 0.12, A_AK = 0.80, A_AKTRUE = 0.776; // сараалжны цөмийн талбай, үйлдвэрийн Ak, бодит үйлчлэх хувь

function AIRM(X) {
  const p = X.p, B = bag(X);
  const AR = 0.8, AY = 3.2, ELX = -7.0, RB = 1.2, DX0 = ELX + RB, PLX = 6.2, PORT = { A: 5.2, B: DX0 + 2 * 1.6 };
  const galv = X.mat("#cbd5e1", { m: 0.75, r: 0.32 }), dark = X.mat("#334155", { m: 0.45, r: 0.45 }), clear = B.own("#e0f2fe", { op: 0.22, r: 0.05, side: true });
  /* ---------- сэнс, тохой, суваг ---------- */
  X.tag(X.add(X.rbox(1.6, 1.7, 1.6, 0.08, "#2563eb", { m: 0.35, r: 0.4 }), ELX, 0, 0), "Сувгийн сэнс (давтамж хувиргагчтай), Q ≤ 0.24 м³/с");
  X.add(X.cyl(AR, AR, AY - RB - 1.7, galv, { seg: 28 }), ELX, 1.7, 0);
  { const pts = []; for (let i = 0; i <= 12; i++) { const a = Math.PI - (Math.PI / 2) * i / 12; pts.push(new T.Vector3(ELX + RB + RB * Math.cos(a), AY - RB + RB * Math.sin(a), 0)); }
    const tg = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, AR, 24, false); X.tag(X.add(new T.Mesh(tg, galv), 0, 0, 0), "90° тохой (R/D = 0.75) — гажсан профилийн эх үүсвэр"); }
  const ductPiece = (x0, x1, m) => { const c = X.cyl(AR, AR, 1, m, { seg: 28, open: m === clear }); X.add(c, 0, 0, 0); seg(c, x0, AY, 0, x1, AY, 0); return c; };
  const segs = [[DX0, PORT.B - 0.7, galv], [PORT.B - 0.7, PORT.B + 0.7, clear], [PORT.B + 0.7, PORT.A - 0.7, galv], [PORT.A - 0.7, PORT.A + 0.7, clear], [PORT.A + 0.7, PLX, galv]];
  segs.forEach(([a, b, m]) => { const c = ductPiece(a, b, m); X.tag(c, m === clear ? "Тунгалаг хэмжилтийн хэсэг (акрил)" : "Дугуй суваг Ø160 мм"); });
  for (const x of [PORT.B, PORT.A]) { X.add(X.cyl(0.11, 0.11, 0.18, dark), x, AY + AR - 0.04, 0); const f = X.add(X.cyl(0.11, 0.11, 0.18, dark), x, AY, AR - 0.04); f.rotation.x = Math.PI / 2; }
  for (const x of [-4.5, 0.4, 3.4]) { X.add(X.box(0.16, AY - AR, 0.16, dark), x, 0, 0); X.add(X.box(0.5, 0.12, 0.7, dark), x, 0, 0); X.add(X.box(0.2, 0.12, 1.7, dark), x, AY - AR - 0.12, 0); }
  // камер, сараалж
  X.tag(X.add(X.box(1.75, 2.4, 1.9, "#e2e8f0", { m: 0.4 }), PLX + 0.875, AY - 1.2, -0.05), "Хуваарилах камер");
  for (const x of [PLX + 0.2, PLX + 1.55]) X.add(X.box(0.14, AY - 1.2, 0.14, dark), x, 0, -0.05);
  const [gcv, gc] = canvas(256, 180); gc.fillStyle = "#f8fafc"; gc.fillRect(0, 0, 256, 180); gc.fillStyle = "#94a3b8"; for (let y = 14; y < 170; y += 16) gc.fillRect(10, y, 236, 7); gc.strokeStyle = "#64748b"; gc.lineWidth = 8; gc.strokeRect(4, 4, 248, 172);
  const grille = X.add(new T.Mesh(new T.PlaneGeometry(1.45, 1.02), B.own("#ffffff", { map: B.tex(gcv), r: 0.5 })), PLX + 0.875, AY, 0.91);
  X.tag(grille, "Агаар гаргах сараалж 180×120 мм (Ak = 0.80 — үйлдвэрийн)");
  /* ---------- Пито хоолой ---------- */
  const pit = new T.Group(); X.add(pit, 0, 0, 0);
  { const steelP = X.mat("#e5e7eb", { m: 0.85, r: 0.2 }); const hd = X.cyl(0.04, 0.04, 0.5, steelP, { seg: 10 }); hd.rotation.z = Math.PI / 2; hd.position.set(0, 0, 0); pit.add(hd);
    const nose = X.sphere(0.04, steelP, { seg: 10 }); nose.position.set(-0.5, 0, 0); pit.add(nose);
    const stem = X.cyl(0.04, 0.04, 3.0, steelP, { seg: 10 }); pit.add(stem);
    const hnd = X.cyl(0.1, 0.1, 0.35, "#111827"); hnd.position.y = 3.0; pit.add(hnd);
    for (const [dz, c] of [[0.06, "#dc2626"], [-0.06, "#2563eb"]]) { const t = X.cyl(0.025, 0.025, 0.25, c); t.position.set(0, 3.35, dz); pit.add(t); }
    const mk = X.text("0  ·  ·  ·  ·  D", { w: 0.18, size: 30, color: "#111827", bg: "#fef08a" }); mk.position.set(0.06, 2.2, 0); mk.rotation.z = Math.PI / 2; pit.add(mk); }
  X.tag(pit, "L хэлбэрийн Пито-статик хоолой (ISO 3966, Ø8 мм, K = 1.00): нийт ба статик даралт");
  /* ---------- налуу манометр ---------- */
  const incl = new T.Group(); X.add(incl, -2.0, 0, 2.35);
  incl.add(X.rbox(3.8, 0.14, 0.8, 0.04, "#7c4a1d", { r: 0.6 }));
  const res = X.cyl(0.22, 0.22, 0.75, B.own("#e0f2fe", { op: 0.45, r: 0.1 }), { seg: 20 }); res.position.set(1.55, 0.14, 0); incl.add(res);
  const resL = X.cyl(0.2, 0.2, 0.35, "#dc2626", { seg: 20 }); resL.position.set(1.55, 0.15, 0); incl.add(resL);
  const tubeG = new T.Group(); tubeG.position.set(1.32, 0.34, 0); incl.add(tubeG);
  const gl = X.cyl(0.055, 0.055, 1, B.own("#e0f2fe", { op: 0.4, r: 0.05 }), { seg: 12 }); tubeG.add(gl); seg(gl, 0.05, 0, 0, -3.1, 0, 0);
  const colm = X.cyl(0.04, 0.04, 1, "#dc2626", { seg: 10 }); tubeG.add(colm);
  const [scv, sc] = canvas(1024, 72); { sc.fillStyle = "#fefce8"; sc.fillRect(0, 0, 1024, 72); sc.fillStyle = "#111827"; for (let mm = 0; mm <= A_LMAX; mm += 5) { const x = 1004 - mm / A_LMAX * 980, maj = mm % 25 === 0; sc.fillRect(x - 1, 0, 2, maj ? 34 : 18); if (maj) txt(sc, String(mm), x, 54, { f: F(22, 800), a: "center" }); } }
  const scale = new T.Mesh(new T.PlaneGeometry(3.06, 0.22), B.basic({ map: B.tex(scv) })); scale.position.set(-1.53, 0.17, 0.0); scale.rotation.x = -0.6; tubeG.add(scale);
  X.tag(incl, "Налуу манометр (шингэн ρ = 826 кг/м³, налуу 1:10 / 1:5 / 1:2, 0…150 мм)");
  const dig = X.device({ w: 1.6, h: 1.0, d: 0.9, color: "#f1f5f9", screen: { w: 1.35, h: 0.55, y: 0.62, px: 300, bg: "#0b1220", fg: "#7dffb2" }, label: "Δp дижитал", labelY: 0.15 });
  X.add(dig.g, 1.9, 0, 2.4, -0.15); X.tag(dig.g, "Дижитал дифференциал манометр (±1 % + 1 Па, 0.1 Па нарийвчлал)");
  const hT = cable(X, 26, "#dc2626"), hS = cable(X, 26, "#2563eb");
  /* ---------- анемометр, юүлүүр ---------- */
  const anG = new T.Group(); X.add(anG, 0, 0, 0);
  const vanes = new T.Group(); anG.add(vanes);
  { const rg = X.add(new T.Mesh(new T.TorusGeometry(0.5, 0.05, 8, 32), dark), 0, 0, 0); anG.add(rg); rg.position.set(0, 0, 0);
    for (let i = 0; i < 8; i++) { const v = X.box(0.42, 0.02, 0.12, "#f59e0b"); v.geometry.translate(0.21, 0, 0); v.rotation.set(0.5, 0, i * TAU / 8); vanes.add(v); }
    const hub = X.cyl(0.07, 0.07, 0.12, dark); hub.rotation.x = Math.PI / 2; anG.add(hub);
    const hdl = X.cyl(0.05, 0.05, 1.0, dark); hdl.position.set(0, -1.5, 0); anG.add(hdl); const arm = X.cyl(0.03, 0.03, 0.5, dark); arm.position.set(0, -0.55, 0); anG.add(arm); }
  X.tag(anG, "Далбаат анемометр Ø100 мм (0.3…30 м/с, ±(0.2 м/с + 2 %))");
  const hoodGeo = new T.CylinderGeometry(0.32, 1.05, 1.7, 4, 1, true); hoodGeo.rotateY(Math.PI / 4); hoodGeo.translate(0, 0.85, 0); B.keep(hoodGeo);
  const hood = new T.Group(); X.add(hood, 0, 0, 0); hood.add(new T.Mesh(hoodGeo, B.own("#e5e7eb", { r: 0.85, side: true })));
  { const mb = X.rbox(0.5, 0.35, 0.5, 0.05, "#1f2937"); mb.position.y = 1.7; hood.add(mb); }
  X.tag(hood, "Агаарын юүлүүр (flow hood) 610×610 мм, ±3 % + 7 м³/ц, буцах эсэргүүцлийн засвартай");
  const ov = X.overlay({ title: "Хөндлөн огтлол · хэмжилтийн цэгүүд", w: 200, h: 200 });
  const lbP = X.label("", [0, 0, 0], { cls: "big" }), lbA = X.label("Порт А (≈ 7D)", [PORT.A, AY - AR - 0.65, 0.3]), lbB = X.label("Порт Б (тохойноос 2D)", [PORT.B, AY - AR - 0.65, 0.3]);
  shadow(X.g);

  /* ======= физик ======= */
  const R = rng(31);
  const st = { cur: 0, from: 0, to: 0, ph: "idle", t: 0, queue: 0, auto: false, pts: [], done: { A: false, B: false }, res: { tr: NaN, an: NaN, hood: NaN }, anim: null, an: { pos: [3.6, 0.06, 2.8], rx: Math.PI / 2 }, hoodS: 0, hoodTo: 0, liveDp: 0, qref: 0, ovDirty: true, Lshow: 0 };
  const rhoT = () => rhoAir(+p.T), rhoU = () => p.rho === "std" ? 1.2 : rhoT(), meth = () => A_METH[p.meth] || A_METH.lt8, U = () => 12 * (+p.spd) / 100;
  const Re = () => U() * A_D * rhoT() / 1.81e-5, nExp = () => clamp(-1.7 + 1.8 * Math.log10(Re()), 5, 10);
  const dist = () => p.port === "B";
  function fRaw(eta, zeta) { const r = Math.min(1, Math.hypot(eta, zeta)), b = Math.pow(Math.max(0, 1 - r), 1 / nExp()); return dist() ? b * (1 + 0.38 * eta) * (1 - 0.14 * zeta * zeta) : b; }
  let MF = 1; function norm() { let s = 0, c = 0; for (let i = -60; i <= 60; i++) for (let j = -60; j <= 60; j++) { const e = i / 60, z = j / 60; if (e * e + z * z > 1) continue; s += fRaw(e, z); c++; } MF = s / c; }
  const uAt = (xD) => { const q = 1 - 2 * xD; return U() * (p.ax === "v" ? fRaw(q, 0) : fRaw(0, q)) / MF; };
  function readDp(dp) { // багажийн уншилт
    if (p.man === "incl") { const s = +p.inc, L = dp / (A_OIL * GRAV * s) * 1000; if (L > A_LMAX) return { dp: NaN, L, over: true }; const Lr = Math.round((L + gss(R) * 0.25) * 2) / 2; return { dp: A_OIL * GRAV * s * Lr / 1000, L: Lr }; }
    return { dp: Math.round((dp * (1 + 0.005 * gss(R)) + 0.3 * gss(R)) * 10) / 10 };
  }
  /* ---------- байрлал ---------- */
  function tipPos(xD) { const x = PORT[p.port] || PORT.A, q = 1 - 2 * xD; return p.ax === "v" ? [x, AY + q * (AR - 0.06), 0] : [x, AY, q * (AR - 0.06)]; }
  function placePit() {
    const [x, y, z] = tipPos(st.cur); pit.position.set(x, y, z); pit.rotation.set(p.ax === "v" ? 0 : Math.PI / 2, 0, 0);
    const top = p.ax === "v" ? [x, y + 3.45, 0] : [x, y, z + 3.45];
    const dst = p.man === "incl" ? [[-2.0 + 1.55, 0.95, 2.35], [-2.0 - 1.75, 0.65, 2.35]] : [[1.65, 1.0, 2.25], [2.05, 1.0, 2.2]];
    hT.set([top[0], top[1], top[2] + 0.06], dst[0], 1.2); hS.set([top[0], top[1], top[2] - 0.06], dst[1], 1.4);
    lbP.pos = [x, p.ax === "v" ? y + 3.75 : y + 0.5, p.ax === "v" ? 0 : z + 3.4];
  }
  function placeTools() {
    const a = st.an; anG.position.set(...a.pos); anG.rotation.set(a.rx, 0, 0);
    const h = st.hoodS, e = h * h * (3 - 2 * h), P0 = [5.3, 0, 2.3], P1 = [PLX + 0.875, AY, 0.93];
    hood.position.set(lerp(P0[0], P1[0], e), lerp(P0[1], P1[1], e) + Math.sin(Math.PI * e) * 1.2, lerp(P0[2], P1[2], e)); hood.rotation.set(e * Math.PI / 2, 0, 0);
  }
  /* ---------- зураг: огтлол ---------- */
  const IMG = canvas(64, 64);
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H, cx = W / 2, cy = H / 2 + 4, r = 80, [icv, ic] = IMG, img = ic.createImageData(64, 64), D = img.data, mx = (dist() ? 1.45 : 1.25);
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const z = (i - 31.5) / 31.5, e = -(j - 31.5) / 31.5, o = (j * 64 + i) * 4; if (z * z + e * e > 1) { D[o + 3] = 0; continue; } const cl = cmap(JET, fRaw(e, z) / MF / mx); D[o] = cl[0]; D[o + 1] = cl[1]; D[o + 2] = cl[2]; D[o + 3] = 255; }
    ic.putImageData(img, 0, 0);
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H); c.save(); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.clip(); c.imageSmoothingEnabled = true; c.drawImage(icv, cx - r, cy - r, 2 * r, 2 * r); c.restore();
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
    const v = p.ax === "v", xs = meth().x; c.strokeStyle = "rgba(255,255,255,.55)"; c.setLineDash([4, 4]); c.beginPath(); if (v) { c.moveTo(cx, cy - r); c.lineTo(cx, cy + r); } else { c.moveTo(cx + r, cy); c.lineTo(cx - r, cy); } c.stroke(); c.setLineDash([]);
    xs.forEach((xD, i) => { const q = (1 - 2 * xD) * r, px = v ? cx : cx + q, py = v ? cy - q : cy; c.fillStyle = i < st.pts.length ? "#4ade80" : i === st.pts.length && st.ph !== "idle" ? "#f43f5e" : "#f8fafc"; c.beginPath(); c.arc(px, py, 4.2, 0, TAU); c.fill(); c.strokeStyle = "#0f172a"; c.lineWidth = 1.2; c.stroke(); });
    txt(c, v ? "босоо тэнхлэг (дээрээс)" : "хэвтээ тэнхлэг (урдаас)", W / 2, 12, { f: F(11, 700), c: "#cbd5e1", a: "center" });
    txt(c, dist() ? "тохойноос 2D — гажсан" : "≈ 7D — хөгжсөн", W / 2, H - 6, { f: F(11, 700), c: dist() ? "#fbbf24" : "#86efac", a: "center" });
    st.ovDirty = false;
  }
  /* ---------- график ---------- */
  function cfgChart() {
    if (p.ch === "cmp") X.chartCfg({ x: "Арга", y: "Q, м³/ц", type: "line", xr: undefined, yr: undefined, lines: [{ y: st.qref, n: "лавлах", c: "#0f172a" }] });
    else X.chartCfg({ x: "Байрлал x/D (" + (p.ax === "v" ? "дээд" : "урд") + " хананаас)", y: "Хурд v, м/с", type: "line", xr: [0, 1], yr: [0, Math.ceil(U() * 1.6)], series: [{ n: "хэмжсэн (траверс)", c: "#dc2626" }, { n: "онолын профиль", c: "#94a3b8" }], lines: [{ y: U(), n: "v̄ (бодит)", c: "#16a34a" }] });
    replot();
  }
  function replot() {
    if (p.ch === "cmp") { const r = st.res; X.bars([["Траверс", Math.round(fin(r.tr)), "#dc2626"], ["Анемометр", Math.round(fin(r.an)), "#f59e0b"], ["Юүлүүр", Math.round(fin(r.hood)), "#2563eb"], ["Лавлах", Math.round(st.qref), "#0f172a"]]); return; }
    X.bars(null); const th = []; for (let i = 0; i <= 40; i++) { const x = 0.005 + 0.99 * i / 40; th.push([x, uAt(x)]); }
    X.plotSet(0, st.pts.filter((q) => Number.isFinite(q.v)).map((q) => [q.xD, q.v])); X.plotSet(1, th);
  }
  function resetTr(msg) { if (st.pts.length && msg) X.note(msg); st.pts = []; st.ph = "idle"; st.queue = 0; st.auto = false; st.ovDirty = true; X.act("auto", { n: "Траверс (автомат)", on: false }); replot(); }
  function config() { norm(); st.qref = U() * A_AREA * 3600 * (1 + 0.004 * gss(rng(Math.round(+p.spd * 7 + 3)))); st.ovDirty = true; }
  /* ---------- хэмжилт ---------- */
  function startNext() {
    const xs = meth().x; if (st.pts.length >= xs.length) { resetTr(); }
    st.from = st.cur; st.to = xs[st.pts.length]; st.ph = "move"; st.t = 0; st.ovDirty = true;
  }
  function takePoint() {
    const xs = meth().x, i = st.pts.length, xD = xs[i], u = uAt(xD), dp0 = 0.5 * rhoT() * u * u * (1 + 0.02 * gss(R)), rd = readDp(dp0);
    const v = Number.isFinite(rd.dp) ? Math.sqrt(2 * Math.max(0, rd.dp) / rhoU()) : NaN;
    st.pts.push({ xD, dp: rd.dp, v, L: rd.L });
    X.row([`Пито ${i + 1}/${xs.length}`, `x/D ${nf(xD, 3)}${rd.L != null ? ` · L ${nf(rd.L, 1)} мм` : ""}`, rd.over ? "> шкал" : nf(rd.dp, 1), nf(v, 2), "—"]);
    if (rd.over) X.note(`Налуу манометрийн шкалаас хэтэрлээ (L ≈ ${nf(rd.L, 0)} мм > 150) — налууг 1:5 эсвэл 1:2 болгоно уу`, true);
    X.step(0); X.step(1); st.ovDirty = true; replot();
    if (st.pts.length === xs.length) finishTr();
  }
  function finishTr() {
    const ok = st.pts.filter((q) => Number.isFinite(q.v)); if (!ok.length) return;
    const vb = ok.reduce((a, q) => a + q.v, 0) / ok.length, Q = vb * A_AREA * 3600, err = (Q / st.qref - 1) * 100;
    st.res.tr = Q; st.done[p.port] = true;
    X.row(["Траверс (дундаж)", `${ok.length} цэг · порт ${p.port === "A" ? "А" : "Б"} · ${p.ax === "v" ? "босоо" : "хэвтээ"}`, "—", nf(vb, 2), nf(Q, 0)]);
    X.step(2); if (st.done.A && st.done.B) X.step(3); if (p.rho === "std") X.step(5);
    X.result(`<b>Траверс</b> (${meth().n}, порт ${p.port === "A" ? "А ≈ 7D" : "Б — тохойноос 2D"}): v̄ = ${nf(vb, 2)} м/с, Q = v̄·A = <b>${nf(Q, 0)} м³/ц</b>; лавлах ${nf(st.qref, 0)} м³/ц → алдаа ${err >= 0 ? "+" : "−"}${nf(Math.abs(err), 1)} %. ρ = ${nf(rhoU(), 3)} кг/м³${p.rho === "std" ? ` (далайн түвшний утга — бодит ${nf(rhoT(), 3)}; хурд √(1.2/${nf(rhoT(), 3)}) = ${nf(Math.sqrt(1.2 / rhoT()), 3)} дахин бага гарна)` : " (p = 86.1 кПа, T-ээс)"}.` + (p.port === "B" ? " Тохойн ойрын гажсан профильд цэгийн тоог нэмэх эсвэл хоёр тэнхлэгээр хэмжинэ (ISO 3966: ≥ 7.5D шулуун хэсэг)." : ""));
    if (p.ch === "cmp") replot();
  }
  const ANP = [[-0.45, 0.28], [0.45, 0.28], [0, 0], [-0.45, -0.28], [0.45, -0.28]], ANK = [1.08, 0.94, 1.12, 0.9, 0.99];
  function anemDone() {
    const Qt = st.qref / (1 + 0.0), vcore = Qt / 3600 / (A_CORE * A_AKTRUE), r2 = rng(Math.round(+p.spd * 13 + 5)), vs = ANK.map((k) => vcore * k * (1 + 0.02 * gss(r2)) + 0.05 * gss(r2));
    const vm = vs.reduce((a, b) => a + b, 0) / vs.length, Q = vm * A_CORE * A_AK * 3600; st.res.an = Q;
    X.row(["Анемометр", "сараалж, 5 цэг · Ak 0.80", "—", nf(vm, 2), nf(Q, 0)]);
    X.result(`<b>Анемометр</b>: сараалжны 5 цэгийн дундаж v = ${nf(vm, 2)} м/с (${vs.map((v) => nf(v, 1)).join(", ")}), Q = v·A_k = v·${A_AK}·${A_CORE} м² = <b>${nf(Q, 0)} м³/ц</b> (лавлахаас ${nf((Q / st.qref - 1) * 100, 1)} %). Сараалжны тийрэлтэнд цэгийн тархалт их, Ak-ийн тодорхойгүй байдал ±5…10 %.`);
    if (Number.isFinite(st.res.hood)) X.step(4); if (p.ch === "cmp") replot();
  }
  function hoodDone() {
    const r2 = rng(Math.round(+p.spd * 17 + 9)), Q = st.qref * (1 - 0.03 * clamp(st.qref / 600, 0.2, 1.5)) * (1 + 0.012 * gss(r2)) + 2 * gss(r2), Qc = Q / (1 - 0.03 * clamp(st.qref / 600, 0.2, 1.5)); st.res.hood = Qc;
    X.row(["Агаарын юүлүүр", "сараалж · буцах эсэргүүцлийн засвар", "—", "—", nf(Qc, 0)]);
    X.result(`<b>Агаарын юүлүүр</b>: уншилт ${nf(Q, 0)} м³/ц, юүлүүрийн эсэргүүцлийн засвартай Q = <b>${nf(Qc, 0)} м³/ц</b> (лавлахаас ${nf((Qc / st.qref - 1) * 100, 1)} %). Сараалжны зарцуулгын хамгийн шууд арга.`);
    if (Number.isFinite(st.res.an)) X.step(4); if (p.ch === "cmp") replot();
  }
  const sp = () => p.quick ? 0.3 : 1;
  const I = {
    title: "Пито хоолой: сувгийн хурдны траверс, налуу манометр, анемометр ба юүлүүртэй харьцуулалт",
    goal: "Ø160 мм сувагт <b>Пито-статик хоолойгоор</b> лог-Чебышевын цэгүүдэд динамик даралт Δp-г хэмжиж, 1350 м өндрийн <b>агаарын нягт</b> ρ = p/(R·T)-ээр v = √(2Δp/ρ), дундаж хурд ба зарцуулгыг тооцох; тохойн ойрын гажсан профиль, <b>налуу ба дижитал манометрийн</b> нарийвчлал, сараалжинд <b>анемометр, агаарын юүлүүрийн</b> аргатай харьцуулах.",
    kit: ["Дугуй суваг Ø160 мм, 90° тохой, сэнс (давтамж хувиргагч)", "L хэлбэрийн Пито-статик хоолой Ø8 мм (ISO 3966)", "Налуу шингэнт манометр (ρ = 826 кг/м³, 1:10 / 1:5 / 1:2)", "Дижитал дифференциал манометр", "Далбаат анемометр Ø100 мм, агаарын юүлүүр", "Барометр, термометр"],
    theory: "<b>Пито</b>: нийт − статик = динамик даралт Δp = ρv²/2 → v = √(2Δp/ρ).<br><b>Агаарын нягт</b>: ρ = p/(R·T), R = 287 Ж/(кг·K); Улаанбаатарт p ≈ 86.1 кПа → ρ(20 °C) ≈ 1.023 кг/м³. 1.2 кг/м³ гэж авбал хурд ≈ 8 % бага гарна.<br><b>Налуу манометр</b>: Δp = ρ<sub>ш</sub>·g·L·sin α (L — хоолойн дагуух уншилт); 1:10 налуу мэдрэмжийг 10 дахин өсгөнө.<br><b>Траверс</b>: лог-Чебышевын цэгүүд (6/8/10 цэг) — v̄ = Σv<sub>i</sub>/n (жин тэнцүү); тэнцүү талбайн аргаас хананы ойрын бүсийг илүү зөв жинлэнэ. Q = v̄·A.<br><b>Профиль</b>: u/u<sub>max</sub> = (1 − r/R)<sup>1/n</sup>, n ≈ 1.8·lg Re − 1.7; тохойн дараа хурд гадна хана руу шилжинэ.<br><b>Сараалж</b>: Q = v̄·A<sub>k</sub> (үйлдвэрийн Ak коэффициент); юүлүүр — шууд, буцах эсэргүүцлийн засвартай.",
    safety: "Сэнс ажиллаж байхад сувгийн нээлхийд гар хийхгүй; Пито хоолойг портоор аажуу оруулж хананд цохихгүй; налуу манометрийг тэгшилж (түвшин), шингэнийг тэглэнэ; шлангийг (+/−) зөв холбоно.",
    steps: [
      "Агаарын температур ба барометрийн даралтаас ρ-г тооцож, манометрийг тэглэнэ.",
      "Пито хоолойг портоор оруулж траверсын цэг бүрт Δp-г хэмжинэ («Дараагийн цэг»).",
      "v = √(2Δp/ρ)-оор хурд, v̄ ба Q = v̄·A-г олно.",
      "Порт А (≈ 7D) ба порт Б (тохойноос 2D) траверсыг харьцуулж профилийн гажилтыг үнэлнэ.",
      "Сараалжинд анемометр ба агаарын юүлүүрээр хэмжиж аргуудыг лавлах зарцуулгатай харьцуулна.",
      "ρ-г далайн түвшний 1.2 кг/м³ гэж авсан үеийн алдааг үнэлнэ.",
    ],
    params: [
      { k: "spd", n: "Сэнсний эргэлт", u: "%", min: 30, max: 100, step: 5, v: 70 },
      { k: "port", n: "Хэмжилтийн порт", opts: [["A", "Порт А — шулуун хэсэг ≈ 7D"], ["B", "Порт Б — тохойноос 2D (гажсан)"]], v: "A" },
      { k: "ax", n: "Траверсын тэнхлэг", opts: [["v", "Босоо (тохойн хавтгайд)"], ["h", "Хэвтээ"]], v: "v" },
      { k: "meth", n: "Цэгийн арга", opts: Object.entries(A_METH).map(([k, v]) => [k, v.n]), v: "lt8" },
      { k: "man", n: "Манометр", opts: [["incl", "Налуу шингэнт"], ["dig", "Дижитал"]], v: "incl" },
      { k: "inc", n: "Налуу (sin α)", opts: [[0.1, "1:10"], [0.2, "1:5"], [0.5, "1:2"]], v: 0.2 },
      { k: "T", n: "Агаарын температур", u: "°C", min: 0, max: 40, step: 1, v: 20 },
      { k: "rho", n: "Нягтын тооцоо", opts: [["ub", "ρ = p/(R·T), p = 86.1 кПа (1350 м)"], ["std", "ρ = 1.2 кг/м³ (далайн түвшин — алдаатай)"]], v: "ub" },
      { k: "quick", n: "Хурдан горим", bool: true, v: false },
      { k: "ch", n: "График", opts: [["prof", "Хурдны профиль"], ["cmp", "Аргын харьцуулалт (Q)"]], v: "prof" },
    ],
    actions: [
      { k: "next", n: "Дараагийн цэг", icon: "play", pri: true },
      { k: "auto", n: "Траверс (автомат)", icon: "timer" },
      { k: "anem", n: "Анемометр (сараалж)", icon: "zap" },
      { k: "hood", n: "Агаарын юүлүүр", icon: "eye" },
    ],
    chart: { x: "Байрлал x/D", y: "Хурд v, м/с", series: [{ n: "хэмжсэн (траверс)", c: "#dc2626" }, { n: "онолын профиль", c: "#94a3b8" }] },
    cols: ["Хэмжилт", "Байрлал", "Δp, Па", "v, м/с", "Q, м³/ц"],
    view: { pos: [0.0, 6.4, 16.6], target: [-0.1, 2.7, 0.2] },
    reset() { st.cur = 0; st.pts = []; st.ph = "idle"; st.queue = 0; st.auto = false; st.res = { tr: NaN, an: NaN, hood: NaN }; st.done = { A: false, B: false }; st.anim = null; st.an = { pos: [3.6, 0.06, 2.8], rx: Math.PI / 2 }; st.hoodS = 0; st.hoodTo = 0;
      config(); placePit(); placeTools(); drawOv(); cfgChart(); X.result(null); X.act("auto", { n: "Траверс (автомат)", on: false }); },
    onParam(k) {
      if (k === "ch") { cfgChart(); return; }
      if (["spd", "port", "ax", "meth", "T"].includes(k)) { config(); resetTr("Тохиргоо өөрчлөгдсөн — траверсыг шинээр эхэлнэ"); if (k === "spd") st.res = { tr: NaN, an: NaN, hood: NaN }; cfgChart(); }
      if (k === "port" || k === "ax") { st.cur = 0; }
      placePit(); st.ovDirty = true;
    },
    onAction(k) {
      if (k === "next") { if (st.ph !== "idle" || st.anim) { st.queue++; X.note("Хэмжилт явагдаж байна — дараагийн цэгийг дараалалд нэмэв"); return; } startNext(); return; }
      if (k === "auto") { st.auto = !st.auto; X.act("auto", { n: st.auto ? "Траверс зогсоох" : "Траверс (автомат)", on: st.auto }); if (st.auto && st.pts.length >= meth().x.length) resetTr(); if (st.auto && st.ph === "idle" && !st.anim) startNext(); if (!st.auto) st.queue = 0; return; }
      if (k === "anem" || k === "hood") { if (st.anim) { X.note("Өөр багажаар хэмжиж байна — дууссаны дараа дахин дарна уу"); return; } st.anim = { k, t: 0 }; return; }
    },
    tick(dt) {
      // Пито: шилжих → дундажлах → бүртгэх
      if (st.ph === "move") { st.t += dt / (0.8 * sp()); const e = clamp(st.t, 0, 1); st.cur = lerp(st.from, st.to, e * e * (3 - 2 * e)); placePit(); if (st.t >= 1) { st.ph = "avg"; st.t = 0; } }
      else if (st.ph === "avg") { st.t += dt; if (st.t >= 2.0 * sp()) { st.ph = "idle"; takePoint(); const more = st.pts.length < meth().x.length; if (more && (st.auto || st.queue > 0)) { if (st.queue > 0) st.queue--; startNext(); } else if (!more && st.auto) { st.auto = false; X.act("auto", { n: "Траверс (автомат)", on: false }); } } }
      // анемометр / юүлүүр
      if (st.anim) { const a = st.anim; a.t += dt / sp();
        if (a.k === "anem") { const seq = 1.0, n = ANP.length; const G = [PLX + 0.875, AY, 1.05];
          if (a.t < 1) { const e = a.t; st.an.pos = [lerp(3.6, G[0] + ANP[0][0], e), lerp(0.06, G[1] + ANP[0][1], e) + Math.sin(Math.PI * e) * 1.0, lerp(2.8, G[2], e)]; st.an.rx = lerp(Math.PI / 2, 0, e); }
          else if (a.t < 1 + n * seq) { const i = Math.min(n - 1, Math.floor((a.t - 1) / seq)), f = clamp(((a.t - 1) % seq) / 0.35, 0, 1), pi = ANP[Math.max(0, i - 1)], pc = ANP[i], e = i === 0 ? 1 : f; st.an.pos = [G[0] + lerp(pi[0], pc[0], e), G[1] + lerp(pi[1], pc[1], e), G[2]]; st.an.rx = 0; vanes.rotation.z -= dt * 3 * U(); }
          else if (a.t < 2 + n * seq) { if (!a.fired) { a.fired = true; anemDone(); } const e = a.t - 1 - n * seq; st.an.pos = [lerp(G[0] + ANP[n - 1][0], 3.6, e), lerp(G[1] + ANP[n - 1][1], 0.06, e) + Math.sin(Math.PI * e) * 1.0, lerp(G[2], 2.8, e)]; st.an.rx = lerp(0, Math.PI / 2, e); }
          else { st.an = { pos: [3.6, 0.06, 2.8], rx: Math.PI / 2 }; st.anim = null; }
        } else { if (a.t < 1.5) st.hoodS = clamp(a.t / 1.5, 0, 1); else if (a.t < 3.5) { st.hoodS = 1; } else if (a.t < 5) { if (!a.fired) { a.fired = true; hoodDone(); } st.hoodS = clamp(1 - (a.t - 3.5) / 1.5, 0, 1); } else { st.hoodS = 0; st.anim = null; } }
        placeTools(); }
      // шууд уншилт (манометрийн шингэн)
      const u = uAt(st.cur), live = 0.5 * rhoT() * u * u * (1 + 0.015 * Math.sin(performance.now() / 230) + 0.01 * Math.sin(performance.now() / 97)); st.liveDp = live;
      const L = clamp(live / (A_OIL * GRAV * (+p.inc)) * 1000, 0, A_LMAX + 6); st.Lshow += (L - st.Lshow) * (1 - Math.exp(-dt * 4));
      const Lv = (p.man === "incl" ? st.Lshow : 0) / A_LMAX * 3.0; seg(colm, 0, 0, 0, -Math.max(0.01, Lv), 0, 0); tubeG.rotation.z = -Math.asin(+p.inc);
      resL.scale.y = 1 - Lv * 0.05;
      if ((st.scrT = (st.scrT || 0) + dt) > 0.25) { st.scrT = 0; dig.scr.set(p.man === "dig" ? [`${nf(live, 1)} Па`, `${nf(Math.sqrt(2 * live / rhoU()), 2)} м/с`] : ["— Па", "налуу ашиглаж байна"]);
        setL(lbP, st.ph === "idle" ? `x/D ${nf(st.cur, 3)}` : st.ph === "move" ? "→ шилжиж байна" : `дундажлаж… ${nf(live, 1)} Па`); if (st.ovDirty) drawOv(); }
    },
    read() {
      const u = uAt(st.cur), ok = st.pts.filter((q) => Number.isFinite(q.v)), vb = ok.length ? ok.reduce((a, q) => a + q.v, 0) / ok.length : NaN, Lr = st.liveDp / (A_OIL * GRAV * (+p.inc)) * 1000;
      return [["p / T / ρ", `86.1 кПа / ${p.T} °C / ${nf(rhoT(), 3)} кг/м³`], ["Пито: x/D, Δp (шууд)", `${nf(st.cur, 3)} · ${nf(st.liveDp, 1)} Па`], [p.man === "incl" ? "Налуу манометр L" : "v = √(2Δp/ρ)", p.man === "incl" ? (Lr > A_LMAX ? "> 150 (шкал хэтэрсэн)" : nf(Lr, 1)) : nf(Math.sqrt(2 * st.liveDp / rhoU()), 2), p.man === "incl" ? "мм" : "м/с"],
        ["Траверс: цэг", `${st.pts.length} / ${meth().x.length}`], ["v̄ / Q (траверс)", Number.isFinite(vb) ? `${nf(vb, 2)} м/с / ${nf(vb * A_AREA * 3600, 0)} м³/ц` : "—"],
        ["Анемометр / юүлүүр Q", `${nf(st.res.an, 0)} / ${nf(st.res.hood, 0)}`, "м³/ц"], ["Лавлах Q (хэмжүүрийн хошуу ±1 %)", nf(st.qref, 0), "м³/ц"], ["Re / n (профиль)", `${nf(Re() / 1000, 0)}·10³ / ${nf(nExp(), 1)}`]];
    },
    busy: () => st.ph !== "idle" || !!st.anim || st.auto,
    snap: () => ({ pts: st.pts, res: st.res, done: st.done, cur: st.cur }),
    load(s) { if (!s) return; if (Array.isArray(s.pts)) st.pts = s.pts.filter((q) => q && Number.isFinite(+q.xD)).slice(0, 10); if (s.res) st.res = { tr: +s.res.tr, an: +s.res.an, hood: +s.res.hood }; if (s.done) st.done = { A: !!s.done.A, B: !!s.done.B }; st.cur = clamp(fin(+s.cur), 0, 1); st.ph = "idle"; config(); placePit(); placeTools(); drawOv(); cfgChart(); },
    dispose() { B.free(); },
  };
  return I;
}

/* =====================================================================================================
   iaq — ангийн CO₂, агааржуулалт, чийгшил, дулааны тав тух (PMV/PPD)
   ===================================================================================================== */
// Фангерийн PMV (ISO 7730:2005, Хавсралт D): ta, tr °C, vel м/с, rh %, met, clo
function pmvCalc(ta, tr, vel, rh, met, clo) {
  const pa = rh * 10 * Math.exp(16.6536 - 4030.183 / (ta + 235)), icl = 0.155 * clo, m = met * 58.15, mw = m;
  const fcl = icl <= 0.078 ? 1 + 1.29 * icl : 1.05 + 0.645 * icl, hcf = 12.1 * Math.sqrt(Math.max(0, vel)), taa = ta + 273, tra = tr + 273;
  const tcla = taa + (35.5 - ta) / (3.5 * icl + 0.1), p1 = icl * fcl, p2 = p1 * 3.96, p3 = p1 * 100, p4 = p1 * taa, p5 = 308.7 - 0.028 * mw + p2 * Math.pow(tra / 100, 4);
  let xn = tcla / 100, xf = tcla / 50, hc = hcf, n = 0;
  while (Math.abs(xn - xf) > 0.00015 && n < 150) { xf = (xf + xn) / 2; const hcn = 2.38 * Math.pow(Math.abs(100 * xf - taa), 0.25); hc = Math.max(hcf, hcn); xn = (p5 + p4 * hc - p2 * Math.pow(xf, 4)) / (100 + p3 * hc); n++; }
  const tcl = 100 * xn - 273;
  const hl1 = 3.05e-3 * (5733 - 6.99 * mw - pa), hl2 = mw > 58.15 ? 0.42 * (mw - 58.15) : 0, hl3 = 1.7e-5 * m * (5867 - pa), hl4 = 0.0014 * m * (34 - ta);
  const hl5 = 3.96 * fcl * (Math.pow(xn, 4) - Math.pow(tra / 100, 4)), hl6 = fcl * hc * (tcl - ta), ts = 0.303 * Math.exp(-0.036 * m) + 0.028;
  return clamp(ts * (mw - hl1 - hl2 - hl3 - hl4 - hl5 - hl6), -4, 4);
}
const ppdOf = (pmv) => 100 - 95 * Math.exp(-0.03353 * pmv ** 4 - 0.2179 * pmv * pmv);
const Q_V = 9 * 7 * 3.2, Q_CO = 420, Q_UA = 43, Q_CTH = 2.6e6; // анги: м³, гадна CO₂ ppm, бүрхүүлийн UA Вт/K, дулааны багтаамж Ж/K
const Q_WIN = { c: { n: "Хаалттай", t: 0, o: 0 }, t1: { n: "1 цонх сэрээтэй (налуу)", t: 1, o: 0 }, t3: { n: "3 цонх сэрээтэй", t: 3, o: 0 }, o1: { n: "1 цонх бүрэн нээлттэй", t: 0, o: 1 }, o3: { n: "3 цонх бүрэн нээлттэй", t: 0, o: 3 } };

function IAQ(X) {
  const p = X.p, B = bag(X);
  const RX0 = -4.5, RX1 = 4.5, RZ0 = -3.3, RZ1 = 3.1, H = 3.2, FY = 0.1;
  const wallM = X.mat("#f1f5f9", { r: 0.9 }), floorM = X.mat("#d6b98c", { r: 0.8 }), frameM = X.mat("#f8fafc", { r: 0.5 }), glassM = B.own("#bae6fd", { op: 0.3, r: 0.05, side: true });
  /* ---------- анги (зүсэлт): шал, арын ба зүүн хана, цонх ---------- */
  X.tag(X.add(X.box(RX1 - RX0 + 0.2, FY, RZ1 - RZ0 + 0.2, floorM), 0, 0, (RZ0 + RZ1) / 2), "Анги 9×7×3.2 м (V = 202 м³), 1:10 масштабтай загвар");
  const WX = [-2.7, 0, 2.7], WW = 1.8, WY0 = FY + 0.9, WH = 1.5;
  { // арын хана — цонхны нүхтэй (хэсгүүдээр)
    const z = RZ0 - 0.1, put = (w, h, x, y) => X.add(X.box(w, h, 0.2, wallM), x, y, z);
    put(RX1 - RX0, WY0 - FY, 0, FY); put(RX1 - RX0, H - (WY0 + WH) + FY, 0, WY0 + WH);
    const xs = [RX0, ...WX.flatMap((x) => [x - WW / 2, x + WW / 2]), RX1]; for (let i = 0; i < xs.length; i += 2) put(xs[i + 1] - xs[i], WH, (xs[i] + xs[i + 1]) / 2, WY0);
    X.add(X.box(0.2, H, RZ1 - RZ0 + 0.2, wallM), RX0 - 0.1, FY, (RZ0 + RZ1) / 2);
  }
  X.tag(X.add(X.box(0.04, 1.0, 3.0, "#ffffff", { r: 0.3 }), RX0 + 0.03, FY + 1.0, 0), "Самбар");
  X.add(X.box(0.06, 0.06, 3.1, "#94a3b8"), RX0 + 0.05, FY + 0.98, 0);
  const sashes = WX.map((x, i) => { X.add(X.box(WW, 0.08, 0.3, frameM), x, WY0 - 0.04, RZ0); X.add(X.box(WW, 0.08, 0.3, frameM), x, WY0 + WH - 0.04, RZ0);
    const fix = X.add(X.box(WW / 2 - 0.04, WH - 0.08, 0.04, glassM), x - WW / 4, WY0 + 0.04, RZ0 - 0.04);
    const hinge = new T.Group(); X.add(hinge, x + 0.02, WY0 + 0.04, RZ0 + 0.02); // бариулын тэнхлэг — доод (налуу) ба хажуу (бүрэн)
    const sash = new T.Group(); hinge.add(sash);
    const gp = X.box(WW / 2 - 0.08, WH - 0.12, 0.03, glassM); gp.position.set(WW / 4 - 0.02, 0.02, 0); sash.add(gp);
    for (const [w, h, dx, dy] of [[WW / 2 - 0.04, 0.05, WW / 4 - 0.02, 0], [WW / 2 - 0.04, 0.05, WW / 4 - 0.02, WH - 0.13], [0.05, WH - 0.08, 0.01, 0], [0.05, WH - 0.08, WW / 2 - 0.05, 0]]) { const b = X.box(w, h, 0.06, frameM); b.position.set(dx, dy, 0); sash.add(b); }
    X.tag(gp, `Цонх ${i + 1} — сэрээ (налуу) / бүрэн нээх`);
    const rad = X.add(X.box(1.2, 0.5, 0.1, "#f8fafc", { r: 0.4 }), x, FY + 0.2, RZ0 + 0.15); X.tag(rad, "Радиатор (термостаттай)");
    return { hinge, sash, x };
  });
  /* ---------- ширээ, сандал, суралцагчид (InstancedMesh) ---------- */
  const ROWS = [-2.2, -0.9, 0.4, 1.7, 3.0], COLS = [-2.1, 0.0, 2.1], seats = [];
  ROWS.forEach((x) => COLS.forEach((z) => { seats.push([x + 0.45, z - 0.3], [x + 0.45, z + 0.3]); }));
  const nD = ROWS.length * COLS.length, NS = seats.length;
  const mkIM = (geo, m, n) => { const im = new T.InstancedMesh(geo, m, n); B.keep(geo); im.frustumCulled = false; X.add(im, 0, 0, 0); return im; };
  const dTop = mkIM(new T.BoxGeometry(0.5, 0.04, 1.2), X.mat("#c08a52", { r: 0.6 }), nD), dLeg = mkIM(new T.BoxGeometry(0.46, 0.7, 0.04), X.mat("#475569", { m: 0.4 }), nD * 2);
  const chS = mkIM(new T.BoxGeometry(0.4, 0.04, 0.4), X.mat("#1d4ed8", { r: 0.5 }), NS), chL = mkIM(new T.BoxGeometry(0.04, 0.42, 0.04), X.mat("#334155", { m: 0.4 }), NS);
  const body = mkIM(new T.CylinderGeometry(0.15, 0.18, 0.55, 12), B.own("#ffffff", { r: 0.7 }), NS), headM = mkIM(new T.SphereGeometry(0.11, 14, 10), X.mat("#c68863", { r: 0.6 }), NS);
  const hair = mkIM(new T.SphereGeometry(0.115, 12, 8, 0, TAU, 0, 1.3), X.mat("#1f1410", { r: 0.8 }), NS);
  { const m4 = new T.Matrix4(), r = rng(12), pal = ["#2563eb", "#dc2626", "#16a34a", "#f59e0b", "#7c3aed", "#0891b2", "#e11d48", "#64748b", "#0f766e", "#a16207"];
    let k = 0; ROWS.forEach((x) => COLS.forEach((z) => { m4.makeTranslation(x, FY + 0.72, z); dTop.setMatrixAt(k, m4); m4.makeTranslation(x, FY + 0.37, z - 0.55); dLeg.setMatrixAt(2 * k, m4); m4.makeTranslation(x, FY + 0.37, z + 0.55); dLeg.setMatrixAt(2 * k + 1, m4); k++; }));
    seats.forEach(([x, z], i) => { m4.makeTranslation(x + 0.05, FY + 0.43, z); chS.setMatrixAt(i, m4); m4.makeTranslation(x + 0.05, FY + 0.22, z); chL.setMatrixAt(i, m4);
      m4.makeTranslation(x, FY + 0.45 + 0.3, z); body.setMatrixAt(i, m4); body.setColorAt(i, X.col(pal[Math.floor(r() * pal.length)]));
      m4.makeTranslation(x - 0.02, FY + 1.15, z); headM.setMatrixAt(i, m4); m4.makeTranslation(x + 0.0, FY + 1.17, z); hair.setMatrixAt(i, m4); });
    [dTop, dLeg, chS, chL, body, headM, hair].forEach((im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }); }
  X.tag(body, "Суралцагчид (суугаа, 1.2 met — лекц бичих)"); X.tag(dTop, "Хос ширээ");
  const teach = new T.Group(); X.add(teach, RX0 + 0.8, FY, 1.6);
  { const b = X.cyl(0.16, 0.19, 0.85, "#0f172a"); b.position.y = 0.75; teach.add(b); const lg = X.cyl(0.13, 0.12, 0.75, "#334155"); teach.add(lg); const h = X.sphere(0.12, "#c68863"); h.position.y = 1.72; teach.add(h); }
  X.tag(teach, "Багш (зогсоо, 1.6 met)");
  X.add(X.box(0.6, 0.75, 1.2, "#a16207", { r: 0.6 }), RX0 + 1.2, FY, -1.6);
  /* ---------- механик агааржуулалт (агаар оруулах суваг, сараалж) ---------- */
  X.tag(X.add(X.box(8.4, 0.3, 0.35, "#cbd5e1", { m: 0.6, r: 0.35 }), 0.1, H - 0.35, RZ0 + 0.3), "Агаар оруулах суваг (дулаан сэргээгчтэй AHU-аас, 18 °C)");
  const grs = [-3.0, 0.1, 3.2].map((x) => X.add(X.box(0.5, 0.2, 0.04, "#475569"), x, H - 0.3, RZ0 + 0.49));
  const ahu = X.add(X.rbox(2.4, 1.8, 1.6, 0.08, "#e2e8f0", { m: 0.35 }), -6.3, 0, -1.6); X.tag(ahu, "Агаар бэлтгэх төхөөрөмж (AHU): F7 шүүлтүүр, хавтант дулаан сэргээгч η ≈ 75 %, халаагч");
  X.add(X.box(0.3, 0.3, 0.3, "#cbd5e1", { m: 0.6 }), -6.3, 1.8, -1.6); pipeRun(X, [[-6.3, 2.1, -1.6], [-6.3, H - 0.2, -1.6], [-6.3, H - 0.2, RZ0 + 0.3], [RX0 - 0.2, H - 0.2, RZ0 + 0.3]], 0.15, X.mat("#cbd5e1", { m: 0.6, r: 0.35 }));
  /* ---------- хэмжих багаж ---------- */
  const glob = new T.Group(); X.add(glob, 3.8, FY, 2.6);
  { for (let k = 0; k < 3; k++) { const a = k * TAU / 3, leg = X.cyl(0.02, 0.02, 1, "#334155"); glob.add(leg); seg(leg, Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25, 0, 1.0, 0); }
    const g = X.sphere(0.15, "#111827", { r: 0.95 }); g.position.y = 1.15; glob.add(g); }
  X.tag(glob, "Бөмбөрцөг термометр Ø150 мм (дундаж цацрагийн температур t_r), анемометр, чийгшил хэмжигч — 1.1 м өндөрт");
  const co2d = X.screen(1.0, 0.55, { px: 260, bg: "#0b1220" }); X.add(co2d.mesh, -1.35, FY + 1.9, RZ0 + 0.01);
  X.add(X.box(1.08, 0.63, 0.03, "#111827"), -1.35, FY + 1.585, RZ0 - 0.005); X.tag(co2d.mesh, "Ханын CO₂ мэдрэгч (NDIR, ±50 ppm) — гэрлэн дохиотой");
  const meter = X.device({ w: 2.3, h: 3.0, d: 0.5, color: "#1f2937", screen: { w: 2.0, h: 2.2, y: 1.85, px: 400, bg: "#06101c" }, label: "Дулааны тав тух · IAQ", labelColor: "#fbbf24", labelY: 0.35 });
  X.add(meter.g, 6.4, 0, 0.6, -0.45); X.tag(meter.g, "Дотоод агаарын чанар ба дулааны тав тухын хэмжигч (ISO 7726): t_a, t_r, v_a, RH, CO₂ → PMV/PPD");
  /* ---------- CO₂ «манан», урсгалын бөөм ---------- */
  const haze = X.add(X.box(RX1 - RX0 - 0.1, H - FY - 0.05, RZ1 - RZ0 - 0.1, B.own("#a3a3a3", { op: 0, r: 1 })), 0, FY + 0.02, (RZ0 + RZ1) / 2);
  haze.renderOrder = 5; haze.castShadow = false; haze.material.depthWrite = false;
  const NP = 150, PPa = new Float32Array(NP * 3), PSa = new Float32Array(NP); { const r = rng(4); for (let i = 0; i < NP; i++) PSa[i] = r(); }
  const pgeo = new T.BufferGeometry(); pgeo.setAttribute("position", new T.BufferAttribute(PPa, 3)); B.keep(pgeo);
  const pts = new T.Points(pgeo, B.keep(new T.PointsMaterial({ color: X.col("#7dd3fc"), size: 0.07, transparent: true, opacity: 0.85, depthWrite: false }))); pts.frustumCulled = false; X.add(pts, 0, 0, 0);
  shadow(X.g); haze.castShadow = haze.receiveShadow = false;
  const lbC = X.label("", [-1.35, FY + 2.35, RZ0 + 0.05], { cls: "big" });

  /* ======= төлөв ======= */
  const R = rng(99);
  const st = { t: 0, run: false, in: false, C: 600, ta: 21, x: 0, brk: null, hist: [], logT: 0, scrT: 0, maxC: 600, over1000: 0, over1400: 0, pmvMin: 9, pmvMax: -9, done: false };
  const win = () => Q_WIN[p.win] || Q_WIN.c, met = () => +p.met, Nppl = () => (st.in ? +p.N + 1 : 0);
  const winEff = () => st.brk ? { t: 0, o: 3 } : win();
  function flows() { // м³/ц
    const te = +p.te, dT = Math.abs(st.ta - te), Tm = (st.ta + te) / 2 + 273.15, w = winEff(), g = Math.sqrt(GRAV * dT / Tm);
    const qt = w.t * 0.6 * 0.12 * Math.sqrt(1.2) * g / 3 * 3600, qo = w.o * 0.6 * 1.2 * Math.sqrt(1.5) * g / 3 * 3600;
    return { inf: 0.2 * Q_V, win: qt + qo, mech: +p.mech, tot: 0.2 * Q_V + qt + qo + (+p.mech) };
  }
  const tr = () => { const w = winEff(); return st.ta - 0.045 * (st.ta - +p.te) - 0.25 * (w.o > 0 ? w.o : 0) * clamp((st.ta - +p.te) / 40, 0, 1.5); };
  const va = () => { const w = winEff(); return 0.08 + (+p.mech) / 1500 * 0.1 + w.t * 0.03 + w.o * 0.12; };
  const rh = () => clamp(rhOf(st.ta, st.x) * 100, 1, 100);
  const pmv = () => pmvCalc(st.ta, tr(), va(), rh(), met(), +p.clo);
  function step(dts) { // dts — секунд
    const te = +p.te, F = flows(), rho = rhoAir(st.ta), cpv = rho * 1005 / 3600; // Вт/(м³/ц·K)
    const nSt = st.in ? +p.N : 0, nT = st.in ? 1 : 0;
    // CO₂: 0.0039·met л/с хүн (СТН) → 1350 м-т эзэлхүүн × p₀/p
    const G = (nSt * 0.0039 * met() + nT * 0.0039 * 1.6) * 3.6 * (101.325 / P_UB); // л/с → м³/ц
    const Qt = Math.max(1, F.tot), Css = Q_CO + G * 1e6 / Qt; st.C = Css + (st.C - Css) * Math.exp(-Qt * dts / 3600 / Q_V);
    // дулаан: радиатор (цаг агаарын тохируулгатай, TRV), хүн, агааржуулалт
    let Qr = (Q_UA + 0.2 * Q_V * cpv) * (21 - te); if (p.trv) Qr *= clamp((22 - st.ta) / 2, 0, 1);
    const Qp = (nSt * 58 * met() + nT * 58 * 1.6) * 1.0, Ql = (Q_UA + (F.inf + F.win) * cpv) * (st.ta - te) + F.mech * cpv * (st.ta - 18);
    st.ta = clamp(st.ta + dts * (Qr + Qp - Ql) / Q_CTH, te, 40);
    // чийг: хүн 45·met г/ц; материалын чийг шингээлт (буфер ×8)
    const xo = xOf(te, 0.75), W = (nSt * 45 * met() + nT * 45 * 1.6) / 1000; // кг/ц
    st.x = clamp(st.x + dts / 3600 * (W - rho * Qt * (st.x - xo)) / (rho * Q_V * 8), xo, 0.03);
  }
  /* ---------- дүрслэл ---------- */
  function setVis() {
    const n = st.in ? +p.N : 0; [body, headM, hair].forEach((im) => { im.count = n; }); teach.visible = st.in;
    const w = winEff(); sashes.forEach((s, i) => { const open = i < w.o, tilt = !open && i < w.t; s.hinge.rotation.set(tilt ? -0.18 : 0, open ? -1.35 : 0, 0); });
    const a = clamp((st.C - 700) / 3500, 0, 0.32); haze.material.opacity = a; haze.visible = a > 0.005;
  }
  const catOf = (C) => C - Q_CO <= 550 ? "I" : C - Q_CO <= 800 ? "II" : C - Q_CO <= 1350 ? "III" : "IV";
  function drawScr() {
    const C = st.C, col = C < 1000 ? "#4ade80" : C < 1400 ? "#fbbf24" : "#f87171";
    co2d.set((c, W, Hh) => { c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, Hh); txt(c, "CO₂", 14, 26, { f: F(22, 800), c: "#94a3b8" }); txt(c, nf(C, 0), W - 16, 76, { f: FM(58, 800), c: col, a: "right" }); txt(c, "ppm", W - 16, 120, { f: F(18, 700), c: "#94a3b8", a: "right" }); c.fillStyle = col; c.beginPath(); c.arc(30, 100, 14, 0, TAU); c.fill(); });
    const pv = pmv(), pd = ppdOf(pv), F_ = flows();
    meter.scr.set((c, W, Hh) => { c.fillStyle = "#06101c"; c.fillRect(0, 0, W, Hh);
      const L = [["t_a", nf(st.ta, 1), "°C"], ["t_r", nf(tr(), 1), "°C"], ["v_a", nf(va(), 2), "м/с"], ["RH", nf(rh(), 0), "%"], ["CO₂", nf(C, 0), "ppm"], ["Q", nf(F_.tot, 0), "м³/ц"], ["PMV", (pv >= 0 ? "+" : "−") + nf(Math.abs(pv), 2), ""], ["PPD", nf(pd, 0), "%"]];
      L.forEach(([a, b, u], i) => { const y = 34 + i * 47; txt(c, a, 18, y, { f: F(26, 800), c: "#93c5fd" }); txt(c, b, 292, y, { f: FM(32, 800), c: a === "PMV" ? (Math.abs(pv) <= 0.5 ? "#4ade80" : Math.abs(pv) <= 0.7 ? "#fbbf24" : "#f87171") : a === "CO₂" ? col : "#7dffb2", a: "right" }); txt(c, u, 302, y, { f: F(20, 700), c: "#94a3b8" }); });
      txt(c, `τ = ${nf(st.t, 0)} мин · ${st.brk ? "завсарлага" : st.in ? "хичээл" : "хоосон"}`, W / 2, Hh - 14, { f: F(19, 800), c: "#fbbf24", a: "center" }); });
    setL(lbC, `CO₂ ${nf(C, 0)} ppm · ${catOf(C)} анги`);
  }
  /* ---------- график ---------- */
  function cfgChart() {
    if (p.ch === "pmv") X.chartCfg({ x: "Хугацаа τ, мин", y: "PMV", type: "line", xr: undefined, yr: [-2.5, 2.5], logy: false, series: [{ n: "PMV", c: "#7c3aed" }], lines: [{ y: 0.5, n: "+0.5 (II анги)", c: "#16a34a" }, { y: -0.5, n: "−0.5", c: "#16a34a" }] });
    else if (p.ch === "ppd") X.chartCfg({ x: "PMV", y: "PPD, %", type: "line", xr: [-3, 3], yr: [0, 100], logy: false, series: [{ n: "PPD(PMV)", c: "#7c3aed" }, { n: "одоо", c: "#dc2626" }], lines: [{ y: 10, n: "PPD 10 %", c: "#16a34a" }] });
    else X.chartCfg({ x: "Хугацаа τ, мин", y: "CO₂, ppm", type: "line", xr: undefined, yr: [300, undefined], logy: false, series: [{ n: "CO₂ анги", c: "#dc2626" }, { n: "t_a ×100 (харьц.)", c: "#f59e0b" }], lines: [{ y: Q_CO + 800, n: "II анги (1220)", c: "#16a34a" }, { y: Q_CO + 1350, n: "III анги (1770)", c: "#f59e0b" }, { y: Q_CO, n: "гадна 420", c: "#64748b" }] });
    replot();
  }
  function replot() {
    if (p.ch === "pmv") { X.plotSet(0, st.hist.map((h) => [h[0], h[2]])); X.plotSet(1, []); }
    else if (p.ch === "ppd") { const a = []; for (let v = -3; v <= 3.001; v += 0.1) a.push([+v.toFixed(1), ppdOf(v)]); X.plotSet(0, a); const pv = pmv(); X.plotSet(1, [[pv, ppdOf(pv)]]); }
    else { X.plotSet(0, st.hist.map((h) => [h[0], h[1]])); X.plotSet(1, st.hist.map((h) => [h[0], h[3] * 100])); }
  }
  function record(auto) {
    const pv = pmv(), F_ = flows();
    X.row([nf(st.t, 0), nf(st.C + gss(R) * 8, 0), nf(st.ta, 1), nf(rh(), 0), (pv >= 0 ? "+" : "−") + nf(Math.abs(pv), 2), nf(ppdOf(pv), 0), nf(F_.tot, 0)]);
    if (!auto) X.step(4);
  }
  function summary() {
    const lps = flows().tot / 3.6 / Math.max(1, +p.N + 1);
    X.result(`<b>Хичээл (${nf(st.t, 0)} мин)</b>: CO₂ max ${nf(st.maxC, 0)} ppm (EN 16798-1 ${catOf(st.maxC)} анги), 1000 ppm-ээс дээш ${nf(st.over1000, 0)} мин, 1400-аас дээш ${nf(st.over1400, 0)} мин. PMV ${nf(st.pmvMin, 2)} … ${nf(st.pmvMax, 2)} (тав тухын бүс ±0.5). Одоогийн агаар ${nf(lps, 1)} л/с/хүн (II ангид ≈ 7 + 0.7·А/n л/с). ` +
      (st.maxC > 1400 ? "Агааржуулалт хангалтгүй — механик агааржуулалт (≈ 25…30 м³/ц/хүн) эсвэл завсарлагаар бүрэн агааржуулах шаардлагатай. " : "") + (rh() < 30 ? "Чийгшил 30 %-иас бага — Улаанбаатарын өвлийн хуурай гадна агаар (x ≈ 0.5 г/кг) шалтгаантай; чийгшүүлэгч хэрэгтэй. " : "") +
      (+p.te < -10 && win().o > 0 ? "Хүйтэнд цонх бүрэн нээх нь CO₂-г хурдан бууруулах ч t_a, t_r, PMV огцом унаж, ноорог үүснэ." : ""));
  }
  const I = {
    title: "Ангийн CO₂ ба дулааны тав тух: агааржуулалт, чийгшил, Фангерийн PMV/PPD",
    goal: "30 хүртэлх суралцагчтай ангид <b>CO₂-ийн хуримтлалыг</b> масс тэнцлийн тэгшитгэлээр (dC/dτ = (G − Q(C − C₀))/V) загварчилж, <b>цонхоор ба механик агааржуулалтаар</b> агаар солих нөлөө, Улаанбаатарын өвлийн нөхцөлд <b>чийгшил</b>, агаарын ба цацрагийн температур, хурд, met, clo-оос <b>Фангерийн PMV/PPD</b>-г (ISO 7730) тооцож EN 16798-1-ийн ангиллаар үнэлэх.",
    kit: ["Ангийн загвар 9×7×3.2 м (1:10), 3 цонх (сэрээ / бүрэн нээх)", "NDIR CO₂ мэдрэгч (±50 ppm)", "Бөмбөрцөг термометр Ø150 мм, халуун утсан анемометр, чийгшил хэмжигч (ISO 7726)", "Механик агааржуулалт: AHU дулаан сэргээгчтэй, 0…1500 м³/ц", "Термостаттай радиатор"],
    theory: "<b>CO₂-ийн тэнцэл</b>: V·dC/dτ = G·10⁶ + Q(C₀ − C) → C(τ) = C<sub>∞</sub> + (C(0) − C<sub>∞</sub>)·e<sup>−Qτ/V</sup>, C<sub>∞</sub> = C₀ + G·10⁶/Q; C₀ = 420 ppm. Нэг хүний ялгаруулалт G ≈ 0.0039·met л/с (стандарт нөхцөлд); 1350 м-т ×101.3/86.1.<br><b>Цонх</b> (нэг талын, CIBSE AM10): Q = C<sub>d</sub>·A/3·√(g·H·ΔT/T̄) — өвөл ΔT их тул жижиг нээлтээр ч их агаар орно. Нэвчилт 0.2 1/ц.<br><b>Чийг</b>: x<sub>гадна</sub>(−20 °C, 75 %) ≈ 0.5 г/кг → Улаанбаатарын ангид RH 15…30 % байх нь элбэг; хүн 45·met г/ц.<br><b>PMV</b> (ISO 7730): дулааны тэнцлийн Фангерийн тэгшитгэл (t_a, t_r, v_a, p_a, M, I<sub>cl</sub>); PPD = 100 − 95·e<sup>−0.03353·PMV⁴ − 0.2179·PMV²</sup>. Тав тухын бүс: |PMV| ≤ 0.5 (B / II анги, PPD < 10 %).<br><b>EN 16798-1</b>: CO₂ гаднаас илүү: I ≤ 550, II ≤ 800, III ≤ 1350 ppm.",
    safety: "Хүйтэнд (−20…−39 °C) цонхыг удаан бүрэн нээвэл радиатор хөлдөж гэмтэх, ноорогт өвдөх аюултай — богино хугацаагаар бүрэн агааржуулна; механик агааржуулалтын шүүлтүүрийг тогтмол солино; CO₂ > 5000 ppm нь ажлын байрны хязгаар.",
    steps: [
      "Суралцагчийн тоо, үйл ажиллагаа (met), хувцас (clo), гадна температурыг тохируулна.",
      "«Хичээл эхлүүлэх»-ээр 90 минутын хичээлийг загварчилж CO₂-ийн өсөлтийг ажиглана.",
      "Цонхыг сэрээтэй / бүрэн нээх, механик агааржуулалт (м³/ц)-ын нөлөөг харьцуулна.",
      "PMV/PPD ба чийгшлийг тав тухын бүстэй (|PMV| ≤ 0.5) харьцуулна.",
      "Хэмжилтийг бүртгэж (10 мин тутам автоматаар) EN 16798-1 ангиллаар дүгнэнэ.",
      "«Завсарлага»-аар 10 минутын бүрэн агааржуулалтын үр дүнг (CO₂ ↓, t_a ↓) шалгана.",
    ],
    params: [
      { k: "N", n: "Суралцагчийн тоо", min: 0, max: 30, step: 1, v: 28 },
      { k: "met", n: "Үйл ажиллагаа (met)", opts: [[1.0, "1.0 — тайван сонсох"], [1.2, "1.2 — лекц, бичих"], [1.6, "1.6 — зогсож лабораторийн ажил"], [2.0, "2.0 — хөдөлгөөнтэй дасгал"]], v: 1.2 },
      { k: "clo", n: "Хувцас (clo)", opts: [[0.5, "0.5 — зуны"], [0.7, "0.7 — хөнгөн"], [1.0, "1.0 — өвлийн дотуур"], [1.3, "1.3 — цамц + хүрэм"]], v: 1.0 },
      { k: "te", n: "Гадна агаарын температур", u: "°C", min: -39, max: 25, step: 1, v: -20 },
      { k: "win", n: "Цонх", opts: Object.entries(Q_WIN).map(([k, v]) => [k, v.n]), v: "c" },
      { k: "mech", n: "Механик агааржуулалт (оруулах)", u: "м³/ц", min: 0, max: 1500, step: 50, v: 0 },
      { k: "trv", n: "Радиатор термостаттай (TRV)", bool: true, v: true },
      { k: "spd", n: "Загварын хурд", opts: [[1, "1 с = 1 мин"], [5, "1 с = 5 мин (хурдан)"]], v: 1 },
      { k: "ch", n: "График", opts: [["co2", "CO₂ — хугацаа"], ["pmv", "PMV — хугацаа"], ["ppd", "PPD(PMV) муруй"]], v: "co2" },
    ],
    actions: [
      { k: "start", n: "Хичээл эхлүүлэх", icon: "play", pri: true },
      { k: "brk", n: "Завсарлага (10 мин агааржуулах)", icon: "timer" },
      { k: "rec", n: "Бүртгэх", icon: "plus" },
    ],
    chart: { x: "Хугацаа τ, мин", y: "CO₂, ppm", series: [{ n: "CO₂ анги", c: "#dc2626" }, { n: "t_a ×100 (харьц.)", c: "#f59e0b" }] },
    cols: ["τ, мин", "CO₂, ppm", "t_a, °C", "RH, %", "PMV", "PPD, %", "Q, м³/ц"],
    view: { pos: [0.6, 8.6, 12.8], target: [0.6, 1.0, -0.3] },
    reset() {
      st.t = 0; st.run = false; st.in = false; st.C = 600; st.ta = 21; st.x = xOf(21, 0.25); st.brk = null; st.hist = []; st.logT = 0; st.maxC = 600; st.over1000 = 0; st.over1400 = 0; st.pmvMin = 9; st.pmvMax = -9; st.done = false;
      st.hist.push([0, st.C, pmv(), st.ta]); setVis(); drawScr(); cfgChart(); X.result(null); X.act("start", { n: "Хичээл эхлүүлэх", on: false, icon: "play" });
    },
    onParam(k) {
      if (k === "ch") { cfgChart(); return; }
      if (["N", "met", "clo", "te"].includes(k)) X.step(0);
      if (k === "win" || k === "mech") X.step(2);
      setVis(); drawScr(); if (p.ch === "ppd") replot();
    },
    onAction(k) {
      if (k === "start") {
        if (st.run) { st.run = false; X.act("start", { n: "Үргэлжлүүлэх", on: false, icon: "play" }); return; }
        if (st.done || st.t >= 90) { st.t = 0; st.hist = [[0, st.C, pmv(), st.ta]]; st.maxC = st.C; st.over1000 = 0; st.over1400 = 0; st.pmvMin = 9; st.pmvMax = -9; st.logT = 0; st.done = false; replot(); }
        st.run = true; st.in = true; setVis(); X.step(0); X.act("start", { n: "Түр зогсоох", on: true, icon: "pause" }); return;
      }
      if (k === "brk") { if (st.brk) { X.note("Завсарлага явагдаж байна"); return; } st.brk = { t: 0 }; st.in = false; if (!st.run) { st.run = true; X.act("start", { n: "Түр зогсоох", on: true, icon: "pause" }); } setVis(); X.note("Завсарлага: суралцагчид гарч, 3 цонхыг 10 мин бүрэн нээв"); return; }
      if (k === "rec") { record(); }
    },
    tick(dt) {
      if (!st.run) return;
      const simMin = dt * (+p.spd), n = Math.max(1, Math.ceil(simMin / 0.5)), h = simMin * 60 / n;
      for (let i = 0; i < n; i++) step(h);
      const t0 = st.t; st.t += simMin;
      if (st.brk) { st.brk.t += simMin; if (st.brk.t >= 10) { st.brk = null; st.in = true; X.step(5); X.note("Завсарлага дууслаа — цонх хаагдаж, хичээл үргэлжилнэ"); } setVis(); }
      if (st.in && !st.brk) { st.maxC = Math.max(st.maxC, st.C); if (st.C > 1000) st.over1000 += simMin; if (st.C > 1400) st.over1400 += simMin; const pv = pmv(); st.pmvMin = Math.min(st.pmvMin, pv); st.pmvMax = Math.max(st.pmvMax, pv); }
      if (Math.floor(st.t) !== Math.floor(t0)) { const pv = pmv(); st.hist.push([Math.round(st.t), st.C, pv, st.ta]); if (st.hist.length > 400) st.hist.shift();
        if (p.ch === "co2") { X.plot(0, Math.round(st.t), st.C); X.plot(1, Math.round(st.t), st.ta * 100); } else if (p.ch === "pmv") X.plot(0, Math.round(st.t), pv); else if (p.ch === "ppd") X.plotSet(1, [[pv, ppdOf(pv)]]); }
      if (Math.floor(st.t / 10) !== Math.floor(t0 / 10)) { record(true); X.step(1); if (st.t >= 30) X.step(3); }
      if (st.t >= 90 && !st.done) { st.done = true; st.run = false; X.act("start", { n: "Шинэ хичээл", on: false, icon: "play" }); X.step(4); summary(); }
      const a = clamp((st.C - 700) / 3500, 0, 0.32); haze.material.opacity = a; haze.visible = a > 0.005;
      if ((st.scrT += dt) > 0.3) { st.scrT = 0; drawScr(); }
    },
    read() {
      const F_ = flows(), pv = pmv();
      return [["CO₂ (C₀ = 420)", `${nf(st.C, 0)} ppm · ${catOf(st.C)} анги`], ["t_a / t_r", `${nf(st.ta, 1)} / ${nf(tr(), 1)}`, "°C"], ["RH / x", `${nf(rh(), 0)} % / ${nf(st.x * 1000, 2)} г/кг`], ["v_a", nf(va(), 2), "м/с"],
        ["Q: нэвчилт + цонх + механик", `${nf(F_.inf, 0)} + ${nf(F_.win, 0)} + ${nf(F_.mech, 0)} = ${nf(F_.tot, 0)}`, "м³/ц"], ["Агаар солилцоо / нэг хүнд", `${nf(F_.tot / Q_V, 1)} 1/ц / ${nf(F_.tot / 3.6 / Math.max(1, Nppl()), 1)} л/с`],
        ["PMV / PPD", `${pv >= 0 ? "+" : "−"}${nf(Math.abs(pv), 2)} / ${nf(ppdOf(pv), 0)} %`], ["Хугацаа", `${nf(st.t, 0)} мин${st.brk ? " (завсарлага)" : ""}`]];
    },
    busy: () => st.run,
    snap: () => ({ t: st.t, run: st.run, in: st.in, C: st.C, ta: st.ta, x: st.x, brk: st.brk, hist: st.hist.slice(-200), mx: [st.maxC, st.over1000, st.over1400, st.pmvMin, st.pmvMax], done: st.done }),
    load(s) {
      if (!s) return; st.t = fin(+s.t); st.run = !!s.run; st.in = !!s.in; st.C = clamp(fin(+s.C, 600), 300, 1e4); st.ta = clamp(fin(+s.ta, 21), -40, 40); st.x = clamp(fin(+s.x, 0.004), 0, 0.03); st.brk = s.brk && Number.isFinite(+s.brk.t) ? { t: +s.brk.t } : null; st.done = !!s.done;
      if (Array.isArray(s.hist)) st.hist = s.hist.filter((h) => Array.isArray(h) && h.length === 4); if (Array.isArray(s.mx)) [st.maxC, st.over1000, st.over1400, st.pmvMin, st.pmvMax] = s.mx.map((v) => fin(+v));
      X.act("start", { n: st.run ? "Түр зогсоох" : st.done ? "Шинэ хичээл" : "Хичээл эхлүүлэх", on: st.run, icon: st.run ? "pause" : "play" }); setVis(); drawScr(); cfgChart();
    },
    dispose() { B.free(); },
  };
  return I;
}

/* ======================= бүртгэл ======================= */
const MODES = { rad: RAD, boiler: BOILER, phx: PHX, duct: DUCT, airm: AIRM, iaq: IAQ };
SG.sim("hvac", (X, mode) => (MODES[mode] || RAD)(X));
})();
