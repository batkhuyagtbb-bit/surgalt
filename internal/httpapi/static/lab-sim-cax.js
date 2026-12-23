/* surgalt.mn — лабораторийн хөдөлгүүр «cax»: аналитик химийн лаборатори (салбар chanal) — 4 горим.
   paper — цаасан (хуваарилалтын) хроматографи: 20×20 см цаас, 4 зам (3 бэх/ургамал + үл мэдэгдэх «Х»), 6 уусгагч, Уошберний
           фронт z² = κt (тагтай/тагүй — ууршилт, уурын ханалт), толбоны тэлэлт, ялгарал, Rf хэмжилт, 2D (хатааж 90° эргүүлэх).
   cond  — кондуктометр: 3 эс (K ≈ 0.1 / 1 / 10 см⁻¹), KCl стандартаар эсийн тогтмол, туйлшрал ба шуугиан, ATC, усны суурь;
           KCl, NaCl, HCl, CH₃COONa, CH₃COOH-ийн цуваа → Λm–√c (Кольрауш), Λ°m экстраполяц, бие даасан шилжилт → Λ°(CH₃COOH), α, Ka.
   conc  — концентрацийн тооцооны станц: хатуу бодисоор бэлтгэх (кристалл ус), өтгөн хүчил шингэлэх (эхлээд ус), нэгж хувиргах
           (C, моляль, ppm, N, χ — нягтаар), стехиометр (тунадас/хий); алхам бүрийн хариуг шалгана, жин/пипетк/бюреткээр гүйцэтгэнэ.
   err   — шинжилгээний алдаа: NaOH-ийг KHP (А) ба оксалийн хүчлээр (Б) давтан стандартчлах, бай (А, Б-ийн алдаа) дээр систем/санамсаргүй
           алдаа, Диксоны Q-сорил, дундаж, s, RSD, 95% итгэх завсар, t-сорил, тодорхойгүй байдлын төсөв (GUM) ба Монте-Карло тархалт.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap-д), канвас ≤ 10 Гц, давтагдах биет — InstancedMesh. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const num = (v, a, b, d) => { const x = +v; return v !== null && v !== "" && Number.isFinite(x) ? clamp(x, a, b) : d; };
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nf = (v, d = 2) => { if (v == null || !Number.isFinite(+v)) return "—"; v = +v; const s = Math.abs(v).toFixed(d); return (v < 0 && +s !== 0 ? "−" : "") + s; };
const sg = (v, n = 4) => { if (v == null || !Number.isFinite(+v)) return "—"; v = +v; if (v === 0) return "0"; return nf(v, clamp(n - 1 - Math.floor(Math.log10(Math.abs(v))), 0, 8)); };
const SUP = { "-": "⁻", 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
const sci = (v, d = 2) => { if (v == null || !Number.isFinite(+v)) return "—"; v = +v; if (v === 0) return "0"; const e = Math.floor(Math.log10(Math.abs(v))), m = v / 10 ** e;
  return e >= -2 && e <= 3 ? sg(v, d + 1) : `${nf(m, d)}·10${String(e).split("").map((c) => SUP[c] || c).join("")}`; };
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 1e4) / 1e4;
const LOW = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hash = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  f.get = () => s; f.set = (v) => { s = (+v >>> 0); };
  return f;
}
let seedK = 0;
const newSeed = () => (Math.imul((Date.now() & 0x7fffffff) ^ (++seedK * 0x9E3779B1), 2654435761) >>> 0) || 1;
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mixHex = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, "0")).join(""); };
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, col, w = 2, dash) { c.strokeStyle = col; c.lineWidth = w; c.setLineDash(dash || []); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); }
// канвас шошго (хавтгай, гэрэлд үл хамаарах) — set(мөрүүд) дахин зурна
function cvLabel(X, w, h, px = 256, o = {}) {
  const [cv, c] = canvas(px, Math.round(px * h / w)), tex = ctex(cv);
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, depthWrite: false })); mesh.renderOrder = 3;
  const S = { mesh, set(lines) { const L0 = [].concat(lines), W = cv.width, H = cv.height; c.clearRect(0, 0, W, H); c.fillStyle = o.bg || "#fffbeb"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "#94a3b8"; c.lineWidth = 3; c.strokeRect(1.5, 1.5, W - 3, H - 3); const fs = Math.min(H / (L0.length * 1.25 + 0.3), W / Math.max(5, ...L0.map((s) => String(s).length)) * 1.7);
    L0.forEach((s, i) => txt(c, String(s), W / 2, H * (i + 0.5) / L0.length, { f: F(fs, i ? 700 : 800), a: "center", c: o.fg || "#111827" })); tex.needsUpdate = true; } };
  S.set(o.init || ""); return S;
}
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m);
  for (let i = 0; i < Math.max(1, n); i++) hide(m, i); return m; }
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
const tick5 = (b) => (b ? "✓" : "✗");
const crit = (C) => C.map(([n, p, ok]) => `<li class="${ok ? "ok" : "bad"}">${tick5(ok)} ${n} — ${ok ? p : 0}/${p}</li>`).join("");

const M = {};

/* ======================= paper — цаасан хроматографи ======================= */
M.paper = (X) => {
  const P = X.p, S = 20, V0 = 2, TOP = S - 0.2, TOPD = TOP - V0, TF = 6, LN = ["1", "2", "3", "Х"], LC = ["#2563eb", "#16a34a", "#f59e0b", "#e11d48"];
  // [түлхүүр, нэр, богино, κ — Уошберний тогтмол (см²/мин, сургалтын), өнгө]
  const SOL = [["w", "Нэрмэл ус", "Ус", 4.2, "#cfe8ff"], ["salt", "NaCl 1%-ийн уусмал", "NaCl", 4.0, "#d6e4ff"], ["eth", "Этанол 70%", "EtOH", 2.4, "#e6f4ff"],
    ["ipa", "Изопропанол : ус (1:1)", "iPrOH", 1.7, "#eef2f7"], ["baw", "Бутанол : цууны хүчил : ус (4:1:5)", "БЦУ", 0.9, "#fdf0c4"], ["pea", "Петролейн эфир : ацетон (9:1)", "ПЭ:А", 6.5, "#fdf8d8"]];
  const SK = SOL.map((s) => s[0]), sIdx = (k) => Math.max(0, SK.indexOf(k));
  // [нэр, өнгө, өнгөний нэр, Rf уусгагч бүрд: ус, NaCl, EtOH, iPrOH, БЦУ, ПЭ:А — сургалтын утга]
  const DYE = {
    Y: ["шар будаг", "#e8b500", "шар", [0.88, 0.93, 0.70, 0.62, 0.55, 0.00]], M: ["ягаан будаг", "#e0218a", "ягаан", [0.55, 0.63, 0.80, 0.74, 0.66, 0.02]],
    C: ["цэнхэр будаг", "#1d8fe0", "цэнхэр", [0.30, 0.40, 0.88, 0.80, 0.42, 0.03]], V: ["нил ягаан будаг", "#6d28d9", "нил ягаан", [0.08, 0.11, 0.62, 0.52, 0.76, 0.05]],
    K: ["хар суурь будаг", "#374151", "хар саарал", [0.02, 0.02, 0.15, 0.10, 0.22, 0.00]], P: ["спиртэд уусдаг будаг", "#0f766e", "хөх ногоон", [0.00, 0.00, 0.90, 0.84, 0.58, 0.30]],
    car: ["β-каротин", "#f97316", "улбар шар", [0.00, 0.00, 0.95, 0.90, 0.93, 0.95]], xan: ["ксантофилл", "#facc15", "шар", [0.00, 0.00, 0.88, 0.80, 0.86, 0.71]],
    cha: ["хлорофилл a", "#15803d", "хөх ногоон", [0.00, 0.00, 0.80, 0.72, 0.76, 0.46]], chb: ["хлорофилл b", "#84cc16", "шар ногоон", [0.00, 0.00, 0.74, 0.65, 0.69, 0.33]],
    ant: ["антоциан", "#be185d", "улаан ягаан", [0.55, 0.62, 0.36, 0.30, 0.42, 0.00]],
  };
  const SETS = {
    ink: { n: "Хар бэх", lanes: [["Үзэг А", { Y: 0.7, M: 0.5, C: 0.9, K: 0.35 }], ["Үзэг Б", { M: 1, C: 0.6, V: 0.7, K: 0.3 }], ["Маркер В", { P: 1, V: 0.35, K: 0.5 }]],
      ux: "Бичиг Х", mix2: { Y: 0.8, M: 0.7, C: 0.8, V: 0.7, K: 0.4 } },
    pig: { n: "Ургамлын пигмент", lanes: [["Бууцай", { car: 0.5, xan: 0.45, cha: 1, chb: 0.6 }], ["Шар навч", { car: 0.8, xan: 1, cha: 0.12 }], ["Улаан байцаа", { ant: 1, cha: 0.12 }]],
      ux: "Ханд Х", mix2: { car: 0.5, xan: 0.45, cha: 1, chb: 0.6, ant: 0.9 } },
  };
  /* ---- төлөв ---- */
  let sd = 1, uk = 0, rfn = {}, ph = 0, st = 1, w = 0, dv = 0, tm = 0, tOpen = 0, sat = 1, wet = false, mk = 0, measd = false, nSp = 0;
  let D1 = null, runs = [], hist = [], hist2 = [], dirty = true;
  const R = rng(1);
  function seedInit(s) { sd = (s >>> 0) || 1; const r0 = rng(sd ^ 0x5bd1e995); uk = Math.floor(r0() * 3) % 3; rfn = {}; for (const id in DYE) rfn[id] = SOL.map(() => r0.g() * 0.008); }
  const twoD = () => P.dim === "2", set = () => SETS[P.set] || SETS.ink;
  const curS = () => (twoD() && st === 2 ? sIdx(P.solv2) : sIdx(P.solv)), lvl = () => +P.lvl;
  const fz = () => Math.sqrt(Math.max(0, w)), dF = () => Math.max(0, Math.min(TOP, lvl() + fz()) - V0), isOver = () => lvl() + fz() >= TOP - 1e-6;
  const openF = () => (tm > 0 ? clamp(tOpen / tm, 0, 1) : 0);
  const comp = (ln) => { const L0 = set().lanes; if (ln < 3) return L0[ln][1]; const o = {}, c = L0[uk][1]; for (const k in c) o[k] = c[k] * 0.85; return o; };
  const laneName = (ln) => (ln < 3 ? set().lanes[ln][0] : set().ux);
  const rfOf = (id, s, open) => { const b = DYE[id][3][s]; return b <= 0 ? 0 : clamp(b + (rfn[id]?.[s] || 0), 0.01, 0.99) * (1 - 0.05 * open); };
  const sgm = (s0, d, t, open) => Math.sqrt(s0 * s0 + (0.03 * d) ** 2 + 0.0012 * t) * (1 + 0.3 * open);
  const rate = () => { if (ph !== 2 || isOver()) return 0; const f = Math.max(0.05, fz()); return SOL[curS()][3] / (2 * f) - 0.012 * (1 - sat) * f; };
  // одоогийн цаасан дээрх толбууд (см): {ln, id, a — эрчим, u, v, su, sv}
  function spots() {
    if (ph === 0) return [];
    const out = [], ld = +P.load, s0 = 0.10 + 0.045 * ld, tail = ld > 5 ? 1 + 0.12 * (ld - 5) : 1, of = openF(), tr = dF() + dv, s = curS(), k0 = ld / 3;
    if (twoD()) {
      const mix = set().mix2, wt = wet || !!D1?.wet;
      for (const id in mix) {
        let u = V0, v, su = s0, sv;
        if (st === 1) { const d = Math.min(TOPD, rfOf(id, s, of) * tr); v = V0 + d; sv = sgm(s0, d, tm, of) * tail; }
        else { const d1 = Math.min(TOPD, rfOf(id, D1.s, D1.open) * D1.tr); v = V0 + d1; sv = sgm(s0, d1, D1.tm, D1.open) * tail;
          const d2 = Math.min(TOPD, rfOf(id, s, of) * tr); u = V0 + d2; su = sgm(s0, d2, tm, of) * tail; }
        out.push({ ln: 0, id, a: mix[id] * k0 * (wt ? 0.15 : 1), u, v, su, sv });
      }
      return out;
    }
    for (let ln = 0; ln < 4; ln++) { const cm = comp(ln), u = 3.5 + ln * 4.3;
      for (const id in cm) { const d = Math.min(TOPD, rfOf(id, s, of) * tr);
        out.push({ ln, id, a: cm[id] * k0 * (wet ? 0.15 : 1), u, v: V0 + d, su: Math.sqrt(s0 * s0 + 0.0006 * tm) * (1 + 0.3 * of), sv: sgm(s0, d, tm, of) * tail }); } }
    return out;
  }
  // илрэх толбыг бүлэглэх (ялгарал муу бол нийлнэ)
  function detect() {
    const sp = spots().filter((q) => q.a >= 0.25), gs = [];
    const add = (g, q) => { const A = g.a + q.a; g.u = (g.u * g.a + q.u * q.a) / A; g.v = (g.v * g.a + q.v * q.a) / A; g.col = mixHex(g.col, DYE[q.id][1], q.a / A); g.a = A; g.ids.push(q.id);
      g.su = Math.max(g.su, q.su); g.sv = Math.max(g.sv, q.sv); g.vl = q.v; g.sl = q.sv; };
    const mk0 = (q) => ({ ln: q.ln, ids: [q.id], a: q.a, u: q.u, v: q.v, su: q.su, sv: q.sv, vl: q.v, sl: q.sv, col: DYE[q.id][1] });
    if (twoD() && st === 2) { for (const q of sp) { const g = gs.find((G) => Math.hypot(G.u - q.u, G.v - q.v) < 1.2 * (Math.max(G.su, G.sv) + Math.max(q.su, q.sv))); if (g) add(g, q); else gs.push(mk0(q)); } }
    else for (let ln = 0; ln < (twoD() ? 1 : 4); ln++) { let g = null;
      for (const q of sp.filter((x) => x.ln === ln).sort((a, b) => a.v - b.v)) { if (g && q.v - g.vl < 1.2 * (g.sl + q.sv)) add(g, q); else { g = mk0(q); gs.push(g); } } }
    return gs;
  }
  const gName = (g) => (g.ids.length > 1 ? `холилдсон (${g.ids.length})` : DYE[g.ids[0]][2]);

  /* ---- 3D ---- */
  const nar = X.size().w < 600, gm = X.glass();
  const TX = -0.6, TW = 2.6, TH = 2.8, TD = 1.2, BX = 2.7, BZ = -1.0, PB = 2.0;
  [[TW, 0.04, TD, 0, 0], [TW, TH, 0.03, 0, -TD / 2], [TW, TH, 0.03, 0, TD / 2], [0.03, TH, TD, -TW / 2, 0], [0.03, TH, TD, TW / 2, 0]].forEach(([a, b, c, x, z], i) => {
    const m = X.box(a, b, c, gm); m.renderOrder = 2; X.add(m, TX + x, 0, z); if (i === 1) X.tag(m, "Хроматографийн сав — уусгагчийн уураар ханасан орчин"); });
  const solM = own(X, SOL[0][4], { op: 0.55, r: 0.12 }), solB = X.add(X.box(TW - 0.06, 1, TD - 0.06, solM), TX, 0.04, 0); solB.renderOrder = 1; X.tag(solB, "Уусгагч — хөдөлгөөнт фаз");
  const vapM = own(X, "#dbeafe", { op: 0.08 }), vap = X.add(X.box(TW - 0.08, TH - 0.12, TD - 0.08, vapM), TX, 0.06, 0); vap.renderOrder = 1;
  const lid = X.add(X.box(TW + 0.14, 0.05, TD + 0.14, gm), TX, TH, 0); lid.renderOrder = 2; X.tag(lid, "Таг — дарж авах/тавих (уурын ханалт)", () => toggleLid());
  const rod = X.cyl(0.025, 0.025, TW + 0.3, gm, { seg: 10 }); rod.rotation.z = Math.PI / 2; X.add(rod, TX + (TW + 0.3) / 2, TH - 0.07, 0);
  const pg = new T.Group(); X.g.add(pg); const pp = new T.Group(); pp.position.y = 1; pg.add(pp);
  const [pcv, pctx] = canvas(512, 512), ptex = ctex(pcv);
  const pmesh = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshStandardMaterial({ map: ptex, roughness: 0.92, side: T.DoubleSide })); pp.add(pmesh); pmesh.userData.zoom = pcv;
  X.tag(pmesh, "Хроматографийн цаас 20×20 см — целлюлозод шингэсэн ус бол суурин фаз (дарж томруулна)");
  const hang = [];
  for (const s of [-1, 1]) { const c = X.box(0.16, 0.12, 0.06, "#111827", { m: 0.4 }); c.position.set(s * 0.6, 1.94, 0); pg.add(c);
    const h = X.cyl(0.008, 0.008, 0.7, "#9ca3af", { m: 0.8 }); h.position.set(s * 0.6, 2.04, 0); pg.add(h); hang.push(h); }
  X.add(X.box(2.3, 0.02, 2.3, "#f8fafc", { r: 0.5 }), PB, 0, 1.6);
  const board = X.add(X.box(2.5, 2.7, 0.06, "#e2e8f0", { r: 0.8 }), BX, 0, BZ - 0.08); X.tag(board, "Хэмжих самбар — цаасыг хатааж, шугамаар хэмжинэ");
  const [rcv, rc] = canvas(64, 512); rc.fillStyle = "#fefce8"; rc.fillRect(0, 0, 64, 512);
  for (let i = 0; i <= 200; i++) { const y = 512 - i * 512 / 200, L0 = i % 10 === 0 ? 26 : i % 5 === 0 ? 17 : 9; line(rc, 0, y, L0, y, "#1f2937", i % 10 ? 1 : 2);
    if (i % 20 === 0 && i > 0 && i < 200) txt(rc, String(i / 10), 30, y, { f: F(16, 800) }); }
  const rul = new T.Mesh(new T.PlaneGeometry(0.2, 2), new T.MeshStandardMaterial({ map: ctex(rcv), roughness: 0.6 })); rul.position.set(BX + 1.13, 1.3, BZ - 0.03); X.g.add(rul);
  X.tag(rul, "Шугам (1 мм хуваарь) — эхлэлийн шугамаас толбоны төв ба фронт хүртэл хэмжинэ");
  const bots = SOL.map((s, i) => { const b = X.bottle({ label: String(i + 1), color: i < 2 ? "#93c5fd" : "#a16207", h: 0.85, r: 0.22 });
    X.add(b, -4.6 + i * 0.56, 0, -1.5); X.tag(b, `${i + 1} · ${s[1]}`); return b; });
  const selM = own(X, "#f59e0b", { e: "#f59e0b", ei: 0.9 }), selR = new T.Mesh(new T.TorusGeometry(0.3, 0.025, 8, 32), selM); selR.rotation.x = -Math.PI / 2; X.g.add(selR);
  const tmr = X.device({ w: 1.5, h: 0.9, d: 0.9, screen: { w: 1.25, h: 0.46, y: 0.6, px: 256 }, label: "Таймер" }); X.add(tmr.g, -3.5, 0, 1.3, 0.3);
  const rack = X.rack(4, { gap: 0.36 }); X.add(rack.g, 4.3, 0, 0.7); X.tag(rack.g, "Дээжийн сорьцууд: 1, 2, 3 ба үл мэдэгдэх «Х»");
  const vials = rack.slots.map(([x, y, z]) => { const v = X.vessel("tube", { r: 0.08, h: 0.8, color: "#cbd5e1", level: 0.55, op: 0.7 }); X.add(v.g, 4.3 + x, y, 0.7 + z); return v; });
  const capB = X.vessel("beaker", { r: 0.18, h: 0.4, level: 0.2, color: "#e2e8f0", op: 0.3 }); X.add(capB.g, 0.55, 0, 2.75); X.tag(capB.g, "Капилляр — толбыг жижиг (≤ 3 мм) түрхэнэ");
  for (let i = 0; i < 3; i++) { const c = X.cyl(0.01, 0.01, 0.7, gm, { seg: 6 }); c.position.set(0.55 + (i - 1) * 0.05, 0.03, 2.75); c.rotation.z = (i - 1) * 0.14; X.g.add(c); }
  X.label("Хроматографийн сав", [TX, TH + 0.45, 0]); if (!nar) X.label("Хэмжих самбар", [BX, 3.0, BZ]);
  /* ---- байрлал (цаас) ---- */
  const POS = { bench: [PB, 0.03, 2.6, -Math.PI / 2], tank: [TX, 0.045, 0, 0], out: [BX, 0.3, BZ, 0] };
  let poseK = "bench", pa = 1, p0 = POS.bench.slice(), lidU = 0;
  const SOLC = SOL.map((s) => X.col(s[4]));
  const poseFor = () => (ph === 2 ? "tank" : ph === 3 ? "out" : "bench");
  function applyPose(t) { const q = POS[poseK], e = t * t * (3 - 2 * t), lift = poseK === "tank" || p0[0] === TX ? 3.1 : 0.6;
    pg.position.set(lerp(p0[0], q[0], e), lerp(p0[1], q[1], e) + Math.sin(Math.PI * e) * lift, lerp(p0[2], q[2], e)); pg.rotation.x = lerp(p0[3], q[3], e); hang.forEach((h) => (h.visible = poseK !== "bench")); }
  function pose(k, inst) { if (k === poseK && !inst) return; p0 = [pg.position.x, pg.position.y, pg.position.z, pg.rotation.x]; poseK = k; pa = inst ? 1 : 0; if (inst) { p0 = POS[k].slice(); applyPose(1); } }
  function placeLid() { const u = lidU, a = clamp(u / 0.5, 0, 1); lid.position.set(TX - 0.2 * u, u < 0.5 ? TH + 0.5 * a : (TH + 0.5) * (1 - (u - 0.5) / 0.5), 1.5 * a); }
  function toggleLid() { X.setParam("lid", !P.lid); X.note(P.lid ? "Таг тавив — сав уураар ханана" : "Таг авав — уусгагч цааснаас ууршина", !P.lid); X.sync(); }
  function vialCols() { for (let ln = 0; ln < 4; ln++) { const c = comp(ln); let col = "#f8fafc", A = 0; for (const id in c) { A += c[id]; col = mixHex(col, DYE[id][1], c[id] / A); } vials[ln].setColor(col, 0.8); } }
  /* ---- канвас ---- */
  const [bgc, bgx] = canvas(512, 512); bgx.fillStyle = "#fbfaf5"; bgx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) { const a = hash(i), b = hash(i + 7.1), c = hash(i + 3.3); bgx.fillStyle = `rgba(120,110,90,${(0.02 + 0.04 * c).toFixed(3)})`; bgx.fillRect(a * 512, b * 512, 1 + c * 3, 1); }
  function drawPaper() {
    const c = pctx, W = 512, cm = W / S, Y = (v) => W - v * cm, Xp = (u) => u * cm, rot = twoD() && st === 2, fr = Math.min(TOP, lvl() + fz());
    c.drawImage(bgc, 0, 0);
    if (rot && D1) { c.fillStyle = "rgba(110,140,180,.05)"; c.fillRect(0, Y(V0 + D1.mk), W, W - Y(V0 + D1.mk)); }
    if (ph >= 2) { const a = ph === 2 ? 0.2 : 0.07; c.fillStyle = `rgba(110,140,180,${a})`;
      if (!rot) { c.fillRect(0, Y(fr), W, W - Y(fr)); if (ph === 2) { c.fillStyle = "rgba(80,110,160,.18)"; c.fillRect(0, Y(fr), W, 5); } }
      else { c.fillRect(0, 0, Xp(fr), W); if (ph === 2) { c.fillStyle = "rgba(80,110,160,.18)"; c.fillRect(Xp(fr) - 5, 0, 5, W); } } }
    const pen = "rgba(60,60,72,.7)";
    if (!twoD()) { line(c, 10, Y(V0), W - 10, Y(V0), pen, 1.5, [6, 4]); LN.forEach((l, i) => txt(c, l, Xp(3.5 + i * 4.3), Y(1.0), { f: F(26, 800), a: "center", c: pen })); }
    else { const x0 = Xp(V0), y0 = Y(V0); line(c, x0 - 8, y0, x0 + 8, y0, pen, 2); line(c, x0, y0 - 8, x0, y0 + 8, pen, 2);
      txt(c, "1 ↑", Xp(0.6), Y(4), { f: F(17, 800), c: pen }); txt(c, "2 →", Xp(3.6), Y(0.7), { f: F(17, 800), c: pen }); }
    if (rot && D1) { line(c, 10, Y(V0 + D1.mk), W - 10, Y(V0 + D1.mk), pen, 1.6); txt(c, "фронт 1", W - 12, Y(V0 + D1.mk) - 11, { f: F(14, 800), a: "right", c: pen }); }
    if (ph === 3 && mk > 0) { if (!rot) { line(c, 10, Y(V0 + mk), W - 10, Y(V0 + mk), pen, 1.6); txt(c, "фронт", W - 12, Y(V0 + mk) - 11, { f: F(15, 800), a: "right", c: pen }); }
      else { line(c, Xp(V0 + mk), 10, Xp(V0 + mk), W - 10, pen, 1.6); txt(c, "фронт 2", Xp(V0 + mk) - 6, 22, { f: F(14, 800), a: "right", c: pen }); } }
    if (wet || D1?.wet) { for (let ln = 0; ln < (twoD() ? 1 : 4); ln++) { const cmp = twoD() ? set().mix2 : comp(ln); let col = "#ffffff", A = 0; for (const id in cmp) { A += cmp[id];
      col = mixHex(col, DYE[id][1], cmp[id] / A); }
      const [r, g, b] = hex2rgb(col), x = twoD() ? Xp(V0) : Xp(3.5 + ln * 4.3), y = Y(lvl()), gr = c.createRadialGradient(x, y, 2, x, y, 60);
      gr.addColorStop(0, `rgba(${r},${g},${b},.35)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`); c.fillStyle = gr; c.fillRect(x - 60, y - 60, 120, 120); } }
    for (const q of spots()) { if (q.a < 0.08) continue;
      const [r, g, b] = hex2rgb(DYE[q.id][1]), x = Xp(q.u), y = Y(q.v), rx = Math.max(3, 2 * q.su * cm), ry = Math.max(3, 2 * q.sv * cm);
      const al = clamp(0.2 + 0.45 * q.a, 0, 0.85) * clamp(0.32 / q.sv, 0.35, 1), gr = c.createRadialGradient(0, 0, 0, 0, 0, rx);
      gr.addColorStop(0, `rgba(${r},${g},${b},${al.toFixed(3)})`); gr.addColorStop(0.6, `rgba(${r},${g},${b},${(al * 0.7).toFixed(3)})`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
      c.save(); c.translate(x, y); c.scale(1, ry / rx); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore(); }
    if (measd) for (const g of detect()) { c.strokeStyle = pen; c.lineWidth = 1.3; c.beginPath(); c.ellipse(Xp(g.u), Y(g.v), 2.2 * g.su * cm + 3, 2.2 * g.sv * cm + 3, 0, 0, TAU); c.stroke(); }
    ptex.needsUpdate = true;
  }
  function setChart() {
    if (twoD()) { X.chartCfg({ x: "Rf₂ (2-р уусгагч)", y: "Rf₁ (1-р уусгагч)", type: "scatter", xr: [0, 1], yr: [0, 1], series: [{ n: "Толбо", c: "#7c3aed" }] });
      X.plotSet(0, hist2.filter((h) => h.set === P.set).map((h) => [h.rf2, h.rf1])); return; }
    X.chartCfg({ x: "Уусгагч №", y: "Rf", type: "scatter", xr: [0.5, 6.5], yr: [0, 1], series: LN.map((l, i) => ({ n: i < 3 ? "Зам " + l : "Х", c: LC[i] })) });
    for (let ln = 0; ln < 4; ln++) X.plotSet(ln, hist.filter((h) => h.set === P.set && h.t === 1 && h.ln === ln).map((h) => [h.s + 1 + (ln - 1.5) * 0.12, h.rf]));
  }
  function newPaper() { st = 1; D1 = null; w = 0; dv = 0; tm = 0; tOpen = 0; wet = false; mk = 0; measd = false; nSp = 0; ph = 0; pose("bench", true); pp.rotation.z = 0; dirty = true; }
  function develop(dm) {
    tm += dm; if (!P.lid) tOpen += dm;
    const k = SOL[curS()][3], eps = 0.012 * (1 - sat), fmax = TOP - lvl();
    if (fz() < fmax - 1e-9) { if (eps > 1e-6) { const wi = k / (2 * eps); w = wi + (w - wi) * Math.exp(-2 * eps * dm); } else w += k * dm; w = Math.min(w, fmax * fmax); }
    else dv += 0.6 * k / (2 * fmax) * dm;
  }
  function measure() {
    if (ph !== 3) return X.note("Эхлээд хөгжүүлж, цаасыг гаргаад фронтыг тэмдэглэнэ үү", true);
    if (measd) return X.note("Энэ цаасыг хэмжсэн — шинэ цаас, өөр уусгагчаар давтана уу");
    const gs = detect(), s = curS(), mkm = Math.max(0.1, r1(mk + R.g() * 0.03)); measd = true; nSp = gs.length; dirty = true;
    if (!gs.length) X.note("Толбо илэрсэнгүй — дээж бага эсвэл уусгагчид уусчээ", true);
    if (twoD() && st === 2) { const m1 = Math.max(0.1, r1(D1.mk + R.g() * 0.03));
      for (const g of gs) { const d1 = Math.max(0, r1(g.v - V0 + R.g() * 0.04)), d2 = Math.max(0, r1(g.u - V0 + R.g() * 0.04)), f1 = r2(d1 / m1), f2 = r2(d2 / mkm);
        hist2.push({ set: P.set, s1: D1.s, s2: s, id: g.ids.length === 1 ? g.ids[0] : "", rf1: f1, rf2: f2 });
        X.row([`${SOL[D1.s][2]} → ${SOL[s][2]}`, "2D", gName(g), `${nf(d1, 1)} / ${nf(d2, 1)}`, `${nf(m1, 1)} / ${nf(mkm, 1)}`, `${nf(f1, 2)} / ${nf(f2, 2)}`]); }
      if (hist2.length > 30) hist2.splice(0, hist2.length - 30);
    } else for (const g of gs) { const d = Math.max(0, r1(g.v - V0 + R.g() * 0.04)), rf = r2(d / mkm), id = g.ids.length === 1 ? g.ids[0] : "";
      hist.push({ set: P.set, s, ln: g.ln, id, rf, ref: id ? DYE[id][3][s] : -1, t: twoD() ? 2 : 1 });
      X.row([SOL[s][2], `${LN[g.ln]} · ${twoD() ? set().n : laneName(g.ln)}`, gName(g), d, mkm, rf]); }
    if (hist.length > 60) hist.splice(0, hist.length - 60);
    setChart(); X.step(3); if (solvUsed().size >= 2 || hist2.some((h) => h.set === P.set)) X.step(4);
    X.note(`${gs.length} толбо хэмжив (фронт ${nf(mkm, 1)} см)`);
  }
  const solvUsed = () => new Set(hist.filter((h) => h.set === P.set).map((h) => h.s));
  function verdict() {
    const rr = runs.filter((r) => r.set === P.set), any = rr.length > 0, pure = hist.filter((h) => h.set === P.set && h.id && h.ref > 0.02);
    const good = pure.filter((h) => Math.abs(h.rf - h.ref) <= 0.04).length, ansOk = +P.ans === uk + 1 && hist.some((h) => h.set === P.set && h.t === 1 && h.ln === 3);
    const C = [["Эхлэлийн шугам уусгагчийн түвшнээс дээр байсан", 10, any && rr.every((r) => !r.wet)],
      ["Фронтыг ирмэгт хүрэхээс өмнө, ≥ 10 см-т тэмдэглэсэн", 15, any && rr.every((r) => !r.over && r.d >= 10)],
      ["Тагтай, уураар ханасан саванд хөгжүүлсэн", 10, any && rr.every((r) => r.open < 0.1)],
      ["Толбоны хэмжээ тохиромжтой (2–5 дусал)", 10, any && rr.every((r) => r.load >= 2 && r.load <= 5)],
      [`Rf лавлахтай ±0.04 давхцсан (${good}/${pure.length} цэвэр толбо)`, 15, pure.length >= 3 && good >= 0.8 * pure.length],
      ["Уусгагч сонголт: ≥ 2 уусгагч харьцуулсан эсвэл 2D", 15, solvUsed().size >= 2 || hist2.some((h) => h.set === P.set)],
      ["Үл мэдэгдэх дээж «Х»-ийг зөв тодорхойлсон", 25, ansOk]];
    const sc = C.reduce((a, c) => a + (c[2] ? c[1] : 0), 0);
    const ex = pure.slice(-5).map((h) => `${esc(LN[h.ln])}-р зам, ${esc(DYE[h.id][2])}: Rf ${nf(h.rf, 2)} (лавлах ${nf(h.ref, 2)})`).join("; ");
    const who = +P.ans ? (ansOk ? `✓ «Х» = ${esc(laneName(uk))}` : "✗ Rf-ийн хэв маягийг (толбо бүрийн өнгө, байрлал) дахин харьцуулна уу") : "«Х»-ийн хариуг сонгоогүй";
    X.result(`<b>Цаасан хроматографи — ${sc}/100</b> (${esc(set().n)})<ul>${crit(C)}</ul>${who}.<br>${ex ? "Жишээ: " + ex + ". " : ""}` +
      `<small>Лавлах Rf — энэ загварын сургалтын утга; бодит Rf нь цаас, температур, ханалтаас хамаарна.</small>`);
    X.step(5); return sc;
  }
  const g10 = gate(10), g4 = gate(4);
  const PHN = ["бэлтгэл", "толбо түрхсэн", "хөгжиж байна", "гаргасан, хатаасан"];
  const I = {
    title: "Цаасан хроматографи: уусгагчийн фронт, Rf, уусгагч сонголт, 2D",
    goal: "Бэх ба ургамлын пигментийг <b>цаасан хроматографиар</b> ялгаж, толбо бүрийн <b>Rf</b>-ийг хэмжин, уусгагчийн туйлшрал ялгаралд хэрхэн нөлөөлөхийг " +
      "харьцуулах; Rf-ийн хэв маягаар <b>үл мэдэгдэх дээж «Х»</b> аль замынхтай ижил болохыг тогтоох; <b>2D хроматографиар</b> нэг уусгагчид давхцсан толбыг салгах.",
    kit: ["Хроматографийн шүүлтүүр цаас 20×20 см", "Шилэн сав (26×28×12 см), таг, шилэн саваа, хавчаар", "Капилляр, харандаа, 1 мм хуваарьтай шугам",
      "Уусгагч: нэрмэл ус, NaCl 1%, этанол 70%, изопропанол:ус (1:1), бутанол:цууны хүчил:ус (4:1:5), петролейн эфир:ацетон (9:1)",
      "Дээж: 3 хар үзэг/маркер, бичгийн хэсэг «Х»; бууцай, шар навч, улаан байцааны ацетонт ханд «Х»", "Үс хатаагч (хүйтэн горим), таймер"],
    theory: "<p><b>Хуваарилалтын хроматографи</b>: целлюлозын эсүүдэд шингэсэн ус — суурин фаз, капилляраар дээш урсах уусгагч — хөдөлгөөнт фаз. " +
      "Бодис хоёр фазын хооронд хуваарилагдана: K = c<sub>суурин</sub>/c<sub>хөдөлгөөнт</sub> бага бол хурдан шилжинэ.</p>" +
      "<p><b>Rf</b> = (эхлэлийн шугамаас толбоны төв хүртэлх зай) / (эхлэлээс уусгагчийн фронт хүртэлх зай), 0 ≤ Rf ≤ 1. " +
      "Тогтмол нөхцөлд (цаас, уусгагч, температур, ханалт) бодис бүрд тогтмол — стандарттай зэрэгцүүлж танина.</p>" +
      "<p><b>Фронт</b> Уошберний хуулиар z² ≈ κt — эхэндээ хурдан, дараа нь удааширна. Таггүй саванд уусгагч цааснаас ууршиж фронт тогтворжиж, " +
      "толбо тэлж, Rf хазайна. Фронт цаасны ирмэгт хүрвэл жинхэнэ фронт алдагдаж Rf хэт өндөр гарна.</p>" +
      "<p><b>Уусгагч сонголт</b>: усанд уусдаг будаг (бэх, антоциан) туйлт уусгагчид, туйлт бус пигмент (каротин, ксантофилл, хлорофилл) — " +
      "петролейн эфир:ацетон зэрэг туйлт бус хольцонд шилжинэ. <b>Ялгарал</b>: ΔRf·фронт > 1.2(σ₁ + σ₂) үед хоёр толбо салангид харагдана.</p>" +
      "<p><b>2D хроматографи</b>: дээжийг буланд түрхэж 1-р уусгагчаар хөгжүүлнэ, хатааж 90° эргүүлээд 2-р (өөр сонгомол чанартай) уусгагчаар хөгжүүлнэ — " +
      "толбо бүр (Rf₂, Rf₁) цэгт байрлана.</p><p><small>Rf, κ — энэ загварын <b>сургалтын утга</b>.</small></p>",
    safety: "Органик уусгагчийг (петролейн эфир, ацетон, бутанол, изопропанол) <b>татах шүүгээнд</b> хэрэглэнэ — шатамхай, ууртай; ойр гал, халаагуур байлгахгүй. " +
      "Хамгаалах шил, бээлий өмсөнө. Цууны хүчил агуулсан хольц арьс, нүдийг цочроодог. Цаасыг үс хатаагчийн <b>хүйтэн</b> горимоор хатаана. " +
      "Хаягдал уусгагчийг тусгай саванд цуглуулна, угаалтуурт асгахгүй.",
    steps: ["Харандаагаар 2 см-т эхлэлийн шугам татаж, капилляраар дээжийг жижиг толбоор түрхэх", "Уусгагч сонгож, гүнийг эхлэлийн шугамаас доош тохируулж, тагтай саванд хөгжүүлэх",
      "Фронт дээд ирмэгт хүрэхээс өмнө (≥ 10 см) цаасыг гаргаж, фронтыг харандаагаар тэмдэглэх", "Толбо бүрийн зайг хэмжиж Rf-ийг хүснэгтэд бүртгэх",
      "Өөр уусгагчаар давтах эсвэл 2D хроматографи хийж харьцуулах", "Үл мэдэгдэх дээжийг тодорхойлж «Дүгнэлт» хийх"],
    params: [
      { k: "set", n: "Дээж", opts: [["ink", "Хар бэх (үзэг А, Б, маркер В, бичиг Х)"], ["pig", "Ургамлын пигмент (бууцай, шар навч, улаан байцаа, ханд Х)"]], v: "ink" },
      { k: "dim", n: "Хэлбэр", opts: [["1", "1D — 4 зам"], ["2", "2D — холимог, 2 уусгагч"]], v: "1" },
      { k: "solv", n: "Уусгагч (2D-д 1-р чиглэл)", opts: SOL.map((s, i) => [s[0], `${i + 1} · ${s[1]}`]), v: "w" },
      { k: "solv2", n: "2D — 2-р чиглэлийн уусгагч", opts: SOL.map((s, i) => [s[0], `${i + 1} · ${s[1]}`]), v: "eth" },
      { k: "lvl", n: "Уусгагчийн гүн (эхлэлийн шугам 2 см)", u: "см", min: 0.5, max: 3, step: 0.5, v: 1 },
      { k: "load", n: "Түрхэх дусал", u: "дусал", min: 1, max: 8, step: 1, v: 3 },
      { k: "lid", n: "Савны таг (уураар ханасан)", bool: true, v: true },
      { k: "ans", n: "«Х» дээж аль замынхтай ижил вэ?", opts: [["0", "— сонгоогүй"], ["1", "1-р зам"], ["2", "2-р зам"], ["3", "3-р зам"]], v: "0" },
    ],
    actions: [{ k: "spot", n: "Дээж түрхэх (шинэ цаас)", icon: "drop" }, { k: "dev", n: "Хөгжүүлэх", icon: "play", pri: true }, { k: "stop", n: "Гаргаж, фронт тэмдэглэх", icon: "stop" },
      { k: "rot", n: "Хатааж, 90° эргүүлэх (2D)", icon: "arrow" }, { k: "meas", n: "Хэмжиж бүртгэх", icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Уусгагч №", y: "Rf", type: "scatter", xr: [0.5, 6.5], yr: [0, 1], series: LN.map((l, i) => ({ n: i < 3 ? "Зам " + l : "Х", c: LC[i] })) },
    cols: ["Уусгагч", "Зам", "Толбо", "Зай, см", "Фронт, см", "Rf"],
    view: nar ? { pos: [0.2, 5.4, 14.2], target: [0, 1.1, 0] } : { pos: [0.3, 4.6, 10.4], target: [0, 1.15, 0] },
    reset() { seedInit(newSeed()); R.set(sd ^ 0x2545F491); sat = 1; runs = []; hist = []; hist2 = []; newPaper(); vialCols(); setChart(); X.result(null); lidU = P.lid ? 0 : 1; placeLid(); },
    onParam(k) {
      if (k === "lid" || k === "ans") return;
      if (k === "solv2") { if (twoD() && st === 2 && ph >= 2) { X.note("2-р уусгагч солигдлоо — шинэ цаас бэлтгэнэ үү"); newPaper(); } return; }
      if (k === "set" || k === "dim") { newPaper(); vialCols(); setChart(); return; }
      if (ph >= 1) { X.note("Нөхцөл өөрчлөгдлөө — шинэ цаас бэлтгэв (дээжээ дахин түрхэнэ үү)"); newPaper(); }
    },
    onAction(k) {
      if (k === "spot") { newPaper(); ph = 1; X.step(0);
        const pts = twoD() ? [[V0, V0]] : LN.map((_, i) => [3.5 + i * 4.3, V0]);
        pts.forEach(([u, v], i) => X.drop([PB + (u - 10) / 10, 0.9, 1.6 - (v - 10) / 10], 0.05, twoD() ? "#6d28d9" : LC[i]));
        X.note(`${+P.load} дуслаар ${twoD() ? "холимгийг буланд" : "4 замд"} түрхэв`); }
      else if (k === "dev") {
        if (ph === 2) return X.note("Хөгжиж байна…");
        if (ph === 0) return X.note("Эхлээд дээж түрхэнэ үү", true);
        if (ph === 3) return X.note(twoD() && st === 1 ? "2-р чиглэлд: эхлээд «Хатааж, 90° эргүүлэх»" : "Энэ цаас хөгжсөн — шинэ цаасанд дээж түрхэнэ үү", true);
        w = 0.0025; dv = 0; tm = 0; tOpen = 0; wet = lvl() >= V0 - 0.15; ph = 2; pose("tank"); dirty = true; X.step(1);
        if (wet) X.note("Эхлэлийн шугам уусгагчид живлээ — толбо уусгагч руу уусна!", true);
        else if (!P.lid) X.note("Таггүй сав — уусгагч ууршиж, фронт удааширна", true);
      } else if (k === "stop") {
        if (ph !== 2) return X.note("Цаас саванд алга — эхлээд хөгжүүлнэ үү", true);
        mk = dF(); ph = 3; pose("out"); dirty = true; const ov = isOver();
        runs.push({ s: curS(), set: P.set, d: ov ? mk + dv : mk, wet, over: ov, open: openF(), load: +P.load }); if (runs.length > 16) runs.shift();
        if (ov) X.note("Фронт ирмэгт хүрч алга болсон — Rf хэт өндөр гарна", true); else if (mk < 8) X.note("Фронт богино (< 8 см) — толбо муу ялгарна", true);
        else { X.step(2); X.note(`Фронт ${nf(mk, 1)} см, ${nf(tm, 0)} мин`); }
      } else if (k === "rot") {
        if (!twoD()) return X.note("Энэ үйлдэл зөвхөн 2D хэлбэрт", true);
        if (st !== 1 || ph !== 3) return X.note("1-р чиглэлийн хөгжүүлэлтийг дуусгаж гаргасны дараа эргүүлнэ", true);
        D1 = { s: curS(), tr: dF() + dv, mk, tm, open: openF(), wet, over: isOver() };
        st = 2; ph = 1; w = 0; dv = 0; tm = 0; tOpen = 0; wet = false; mk = 0; measd = false; nSp = 0; pose("bench"); dirty = true;
        X.note(`Хатааж, 90° эргүүлэв — одоо «${SOL[curS()][1]}»-аар хөгжүүлнэ`);
      } else if (k === "meas") measure();
      else if (k === "chk") verdict();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const dm = dt * TF;
      const s1 = P.lid ? sat + (1 - sat) * (1 - Math.exp(-dm / 6)) : sat * Math.exp(-dm / 1.2); sat = s1 > 0.9995 ? 1 : s1;
      if (ph === 2) { develop(dm); dirty = true; }
      if (pa < 1) { pa = Math.min(1, pa + dt / 0.8); applyPose(pa); }
      const rz = twoD() && st === 2 ? Math.PI / 2 : 0; pp.rotation.z += (rz - pp.rotation.z) * Math.min(1, dt * 5);
      lidU += ((P.lid ? 0 : 1) - lidU) * Math.min(1, dt * 4); placeLid();
      solB.scale.y = Math.max(0.001, lvl() / 10); solM.color.copy(SOLC[curS()]); vapM.opacity = 0.03 + 0.08 * sat;
      selR.position.set(-4.6 + curS() * 0.56, 0.02, -1.5);
      if (dirty && g10(dt)) { dirty = false; drawPaper(); }
      if (g4(dt)) tmr.scr.set([`t ${nf(tm, 1)} мин`, `фронт ${nf(dF(), 1)} см`]);
    },
    read() {
      return [["Үе шат", PHN[ph] + (twoD() ? ` · ${st}-р чиглэл` : "")], ["Хөгжүүлэлтийн хугацаа", nf(tm, 1), "мин"], ["Фронт (эхлэлээс)", nf(dF(), 1), "см"],
        ["Фронтын хурд", ph === 2 ? nf(rate(), 2) : "—", "см/мин"], ["Уурын ханалт", nf(sat * 100, 0), "%"], ["Уусгагч", SOL[curS()][1]], ["Хэмжсэн толбо", String(nSp)]];
    },
    busy: () => ph === 2 || pa < 1,
    snap: () => ({ sd, rs: R.get(), ph, st, w, dv, tm, to: tOpen, sat, wet, mk, ms: measd, ns: nSp, D1, runs, hist, hist2 }),
    load(s) {
      if (!isObj(s)) return;
      seedInit(int(s.sd, 1, 4294967295, sd)); R.set(int(s.rs, 0, 4294967295, 1));
      ph = int(s.ph, 0, 3, 0); st = int(s.st, 1, 2, 1); w = num(s.w, 0, 400, 0); dv = num(s.dv, 0, 60, 0); tm = num(s.tm, 0, 1e5, 0); tOpen = num(s.to, 0, 1e5, 0);
      sat = num(s.sat, 0, 1, 1); wet = !!s.wet; mk = num(s.mk, 0, 20, 0); measd = !!s.ms; nSp = int(s.ns, 0, 50, 0);
      const d = s.D1; D1 = isObj(d) ? { s: int(d.s, 0, 5, 0), tr: num(d.tr, 0, 80, 0), mk: num(d.mk, 0, 20, 0), tm: num(d.tm, 0, 1e5, 0), open: num(d.open, 0, 1, 0), wet: !!d.wet, over: !!d.over } : null;
      if (st === 2 && !D1) st = 1;
      runs = arr(s.runs, 16).filter(isObj).map((r) => ({ s: int(r.s, 0, 5, 0), set: oneOf(r.set, ["ink", "pig"], "ink"), d: num(r.d, 0, 80, 0), wet: !!r.wet, over: !!r.over, open: num(r.open, 0, 1, 0),
        load: int(r.load, 1, 8, 3) }));
      hist = arr(s.hist, 60).filter(isObj).map((h) => ({ set: oneOf(h.set, ["ink", "pig"], "ink"), s: int(h.s, 0, 5, 0), ln: int(h.ln, 0, 3, 0), id: oneOf(h.id, Object.keys(DYE), ""),
        rf: num(h.rf, 0, 2, 0), ref: num(h.ref, -1, 1, -1), t: int(h.t, 1, 2, 1) }));
      hist2 = arr(s.hist2, 30).filter(isObj).map((h) => ({ set: oneOf(h.set, ["ink", "pig"], "ink"), s1: int(h.s1, 0, 5, 0), s2: int(h.s2, 0, 5, 0), id: oneOf(h.id, Object.keys(DYE), ""),
        rf1: num(h.rf1, 0, 2, 0), rf2: num(h.rf2, 0, 2, 0) }));
      pose(poseFor(), true); pp.rotation.z = twoD() && st === 2 ? Math.PI / 2 : 0; lidU = P.lid ? 0 : 1; placeLid(); vialCols(); setChart(); dirty = true;
    },
    dispose() {},
  };
  return I;
};

/* ======================= cond — кондуктометр: эсийн тогтмол, Кольраушийн хууль ======================= */
M.cond = (X) => {
  const P = X.p, CS = [0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005];
  // Λ° (См·см²/моль, 25 °C — стандарт хүснэгт), ионы λ°, aT — температурын коэффициент (1/°C, сургалтын), Ka (25 °C)
  const EL = {
    KCl: { n: "KCl", L0: 149.9, aT: 0.0191, ka: 0, ci: ["K⁺", 73.5, 0.06], an: ["Cl⁻", 76.3, 0.07], c: "#2563eb" },
    NaCl: { n: "NaCl", L0: 126.5, aT: 0.0214, ka: 0, ci: ["Na⁺", 50.1, 0.05], an: ["Cl⁻", 76.3, 0.07], c: "#16a34a" },
    HCl: { n: "HCl", L0: 426.2, aT: 0.0142, ka: 0, ci: ["H⁺", 349.8, 0.04], an: ["Cl⁻", 76.3, 0.07], c: "#e11d48" },
    NaAc: { n: "CH₃COONa", L0: 91.0, aT: 0.022, ka: 0, ci: ["Na⁺", 50.1, 0.05], an: ["CH₃COO⁻", 40.9, 0.085], c: "#f59e0b" },
    HAc: { n: "CH₃COOH", L0: 390.7, aT: 0.0165, ka: 1.75e-5, ci: ["H⁺", 349.8, 0.04], an: ["CH₃COO⁻", 40.9, 0.085], c: "#7c3aed" },
  };
  const EK = Object.keys(EL), STRONG = ["KCl", "NaCl", "HCl", "NaAc"], STD = { "0.001": 146.9, "0.01": 1413, "0.1": 12880 };
  const CELLK = { c01: 0.1, c1: 1, c10: 10 }, CELLN = { c01: "K ≈ 0.1 см⁻¹", c1: "K ≈ 1 см⁻¹", c10: "K ≈ 10 см⁻¹" }, GPOL = 1e6;
  /* ---- загвар ---- */
  let sd = 1, Kt = { c01: 0.1, c1: 1, c10: 10 }, kw25 = 1, cal = {}, pts = [], kwM = null, ext = {}, koh = null, last = null, at = -1;
  const R = rng(1);
  function seedInit(s) { sd = (s >>> 0) || 1; const r0 = rng(sd ^ 0x68e31da4); for (const k in CELLK) Kt[k] = CELLK[k] * (1 + clamp(r0.g() * 0.06, -0.14, 0.14)); kw25 = 0.7 + 0.7 * r0(); }
  const lamS = (L0, I) => { const s = Math.sqrt(Math.max(0, I)); return L0 - (60.2 + 0.229 * L0) * s / (1 + 1.58 * s); };
  const alpha = (ka, c) => (-ka + Math.sqrt(ka * ka + 4 * ka * c)) / (2 * c);
  const lam25 = (k, c) => { const e = EL[k]; if (!e.ka) return lamS(e.L0, c); const a = alpha(e.ka, c); return a * lamS(e.L0, c * a); };
  const kwT = (T) => kw25 * (1 + 0.02 * (T - 25));
  const kapTrue = (k, c, T) => (k === "H2O" ? kwT(T) : lam25(k, c) * c * 1000 * (1 + EL[k].aT * (T - 25)) + kwT(T)); // мкС/см
  const kapStd = (T) => STD[P.std] * (1 + 0.0191 * (T - 25));
  const Kset = () => cal[P.cell]?.K ?? CELLK[P.cell];
  function readG(kap) { const G = kap / Kt[P.cell], Gp = G / (1 + G / GPOL); return { G: Math.max(0, Gp * (1 + R.g() * 0.0008) + R.g() * 0.02), pol: 1 - Gp / G, nz: 0.02 / Math.max(G, 1e-6) }; }
  const lamOf = (p) => { const c = CS[p.ci]; if (!(c > 0)) return NaN; return (p.k - (P.wcor && kwM ? kwM.k : 0)) / (c * 1000); };
  const fmtK = (k) => (!Number.isFinite(k) ? "—" : k >= 1000 ? `${nf(k / 1000, 3)} мС/см` : `${nf(k, k < 10 ? 3 : 1)} мкС/см`);
  const fmtG = (g) => (!Number.isFinite(g) ? "—" : g >= 1000 ? `${nf(g / 1000, 3)} мС` : `${nf(g, g < 10 ? 3 : 1)} мкС`);
  const elName = (e) => (e === "H2O" ? "H₂O (нэрмэл)" : e === "std" ? `KCl ${P.std} М (стандарт)` : EL[e]?.n || "—");

  /* ---- 3D ---- */
  const nar = X.size().w < 600, gm = X.glass(), low = LOW();
  const met = X.device({ w: 2.2, h: 1.3, d: 1.5, screen: { w: 1.9, h: 0.66, y: 0.84, px: 420, bg: "#0b1f17" }, label: "Кондуктометр", knobs: [[-0.75, 0.28], [0.75, 0.28]] });
  X.add(met.g, -5.0, 0, -0.3, 0.3); X.tag(met.g, "Кондуктометр — хувьсах гүйдэл (1 кГц), автомат температурын нөхөлт 2.0 %/°C");
  const bath = X.add(X.box(7.2, 0.28, 1.0, own(X, "#93c5fd", { op: 0.32 })), 0.85, 0, 0.95); bath.renderOrder = 1; X.tag(bath, "Термостатлах ванн — дээжийг сонгосон температурт барина");
  const BXS = [-2.5, -1.85, -1.2].concat(CS.map((_, i) => -0.45 + i * 0.62));
  const bks = BXS.map((x, i) => { const v = X.vessel("beaker", { r: 0.24, h: 0.62, color: "#e0f2fe", op: 0.3, level: 0.72 }); X.add(v.g, x, 0.02, 0.95); return v; });
  X.tag(bks[0].g, "Угаах нэрмэл ус — электродыг хэмжилт бүрийн өмнө зайлна"); X.tag(bks[1].g, "KCl стандарт уусмал — эсийн тогтмолыг тохируулна");
  X.tag(bks[2].g, "Нэрмэл ус — суурь дамжуулалт (CO₂ ууссан)"); bks.slice(3).forEach((b, i) => X.tag(b.g, `Дээж: ${CS[i]} М (хэмжүүрийн колбоор шингэлсэн цуваа)`));
  ["Угаах", "KCl ст.", "H₂O"].concat(CS.map(String)).forEach((s, i) => { const t = X.text(s, { w: 0.52, size: 44, color: "#0f172a", bg: "#f8fafc" }); X.add(t, BXS[i], 0.012, 1.68); t.rotation.x = -Math.PI / 2; });
  const RZ = 0.3, RY = 2.4;
  const rail = X.cyl(0.04, 0.04, 8.2, "#cbd5e1", { m: 0.8, r: 0.3 }); rail.rotation.z = Math.PI / 2; X.add(rail, 4.6, RY, RZ);
  for (const x of [-3.5, 4.4]) X.add(X.cyl(0.05, 0.06, RY, "#94a3b8", { m: 0.7 }), x, 0, RZ);
  const cg = new T.Group(); X.g.add(cg); cg.position.set(-3.0, RY, RZ);
  const car = X.box(0.3, 0.22, 0.24, "#334155", { m: 0.4 }); car.position.y = -0.11; cg.add(car); X.tag(car, "Электродын зөөгч"); const arm = X.box(0.08, 0.06, 0.72, "#475569", { m: 0.5 });
    arm.position.set(0, -0.06, 0.34); cg.add(arm);
  const eg = new T.Group(); cg.add(eg); eg.position.set(0, -1.2, 0.65);
  const body = X.cyl(0.06, 0.06, 1.0, "#1e293b", { r: 0.4 }); eg.add(body); const bell = X.cyl(0.085, 0.085, 0.32, gm, { open: true, seg: 18 }); bell.position.y = -0.32; bell.renderOrder = 2; eg.add(bell);
  for (const s of [-1, 1]) { const pl = X.box(0.012, 0.2, 0.11, "#d1d5db", { m: 0.95, r: 0.2 }); pl.position.set(s * 0.035, -0.29, 0); eg.add(pl); }
  const cab = X.tube([[0, 1.0, 0], [0, 1.25, -0.1], [0, 1.2, -0.45]], 0.02, "#111827"); eg.add(cab);
  X.g.add(X.tube([[-3.5, RY + 0.05, RZ], [-3.85, 1.9, 0.15], [-4.15, 1.0, 0.05]], 0.025, "#111827"));
  X.tag(body, "Дамжуулалтын эс: 2 цагаан алтан хавтан (A — талбай, l — зай), K = l/A");
  // томруулсан ионы загвар
  const IX = 0.6, IY = 1.45, IZ = -1.6, IW = 3.2, IH = 1.2, ID = 0.6;
  const ibox = X.add(X.box(IW, IH, ID, gm), IX, IY, IZ); ibox.renderOrder = 2; X.tag(ibox, "Томруулсан загвар: хувьсах цахилгаан оронд ионууд хэлбэлзэнэ (H⁺ хамгийн хурдан)");
  for (const s of [-1, 1]) { X.add(X.box(0.05, IH * 0.92, ID * 0.9, "#9ca3af", { m: 0.9, r: 0.25 }), IX + s * (IW / 2 - 0.09), IY + IH * 0.04, IZ);
    X.add(X.cyl(0.04, 0.04, IY, "#64748b", { m: 0.6 }), IX + s * (IW / 2 - 0.3), 0, IZ); }
  const NI = low ? 24 : 40, sph = new T.SphereGeometry(1, 12, 8);
  const catM = own(X, "#ef4444", { r: 0.35, e: "#7f1d1d", ei: 0.3 }), anM = own(X, "#3b82f6", { r: 0.35, e: "#1e3a8a", ei: 0.3 }), neuM = own(X, "#9ca3af", { r: 0.5 });
  const IMc = imesh(X, sph, catM, NI), IMa = imesh(X, sph, anM, NI), IMn = imesh(X, sph, neuM, NI);
  const vr = rng(11), base = Array.from({ length: NI * 3 }, () => [vr() * (IW - 0.5) - (IW - 0.5) / 2, vr() * (IH - 0.2) - (IH - 0.2) / 2, vr() * (ID - 0.16) - (ID - 0.16) / 2, vr() * TAU]);
  const ilbl = X.label("", [IX, IY + IH + 0.28, IZ]);
  const bots = [["KCl ст.", "#f1f5f9"], ["KCl", "#dbeafe"], ["NaCl", "#dcfce7"], ["HCl", "#fee2e2"], ["CH₃COONa", "#fef3c7"], ["CH₃COOH", "#ede9fe"], ["H₂O", "#e0f2fe"]];
  bots.forEach(([n, c], i) => { const b = X.bottle({ label: n, color: c, h: 0.9, r: 0.24, amber: true }); X.add(b, 3.2 + (i % 4) * 0.58, 0, -1.9 + Math.floor(i / 4) * 0.62); X.tag(b, `${n} — нөөц уусмал`); });
  const th = X.device({ w: 1.2, h: 0.7, d: 0.8, screen: { w: 1.0, h: 0.36, y: 0.46, px: 200 }, label: "Термостат" }); X.add(th.g, -2.7, 0, -1.75, 0.1);
  /* ---- хөдөлгөөн ---- */
  let ex = -3.0, ey = 1, dS = true;
  const tgtX = () => (at < 0 ? -3.0 : BXS[at]);
  function ionCounts() {
    const e = P.el; if (e === "H2O") return [2, 2, 0];
    const c = CS[+P.c] || 0.01, a = EL[e].ka ? alpha(EL[e].ka, c) : 1, f = (x) => clamp(Math.round(6 + 12 * (Math.log10(Math.max(x, 1e-6)) + 3.5)), 0, NI);
    return [f(c * a), f(c * a), EL[e].ka ? f(c * (1 - a)) : 0];
  }
  function drawIons(t) {
    const e = EL[P.el] || EL.KCl, [nc, na, nn] = ionCounts(), E = Math.sin(TAU * 0.6 * t), hw = IW / 2 - 0.2;
    const ac = 0.05 + 0.0011 * (P.el === "H2O" ? 349.8 : e.ci[1]), aa = 0.05 + 0.0011 * (P.el === "H2O" ? 198 : e.an[1]);
    const rc = P.el === "H2O" ? 0.04 : e.ci[2], ra = P.el === "H2O" ? 0.065 : e.an[2];
    for (let i = 0; i < NI; i++) {
      const b = base[i], q = base[i + NI], n = base[i + 2 * NI];
      if (i < nc) put(IMc, i, IX + clamp(b[0] + E * ac + 0.03 * Math.sin(t * 3 + b[3]), -hw, hw), IY + IH / 2 + b[1], IZ + b[2], rc, rc, rc); else hide(IMc, i);
      if (i < na) put(IMa, i, IX + clamp(q[0] - E * aa + 0.03 * Math.sin(t * 2.6 + q[3]), -hw, hw), IY + IH / 2 + q[1], IZ + q[2], ra, ra, ra); else hide(IMa, i);
      if (i < nn) put(IMn, i, IX + n[0] + 0.02 * Math.sin(t * 2 + n[3]), IY + IH / 2 + n[1], IZ + n[2], 0.09, 0.055, 0.055, n[3]); else hide(IMn, i);
    }
    U(IMc); U(IMa); U(IMn);
  }
  function ionLabel() { const e = P.el, [nc, , nn] = ionCounts();
    ilbl.set(e === "H2O" ? "H₂O: H⁺ ба OH⁻ маш цөөн" : `${EL[e].n} ${CS[+P.c]} М: ${EL[e].ci[0]} + ${EL[e].an[0]}${nn ? ` · ${nn} молекул задраагүй` : ""}${nc ? "" : " · ион бараг алга"}`); }
  function tints() { const e = P.el, col = e === "H2O" ? "#e0f2fe" : mixHex("#f1f5f9", EL[e].c, 0.18); bks.slice(3).forEach((b) => b.setColor(col, 0.32)); }
  function drawMeter() {
    met.scr.set((c, W, H) => {
      const p = last, big = p ? fmtK(p.k) : "— — —";
      txt(c, "κ", 18, H * 0.3, { f: F(34, 800), c: "#7dffb2" }); txt(c, big, W - 16, H * 0.3, { f: F(46, 800), a: "right", c: "#7dffb2" });
      txt(c, `G ${p ? fmtG(p.G) : "—"}`, 18, H * 0.66, { f: F(24, 700), c: "#a7f3d0" }); txt(c, `${nf(p ? p.T : +P.T, 1)} °C ${P.atc ? "ATC" : "ATC унтраалттай"}`, W - 16, H * 0.66, { f: F(22, 700), a: "right",
        c: "#a7f3d0" });
      txt(c, `K = ${nf(Kset(), 4)} см⁻¹ ${cal[P.cell] ? "(калибровк)" : "(нэрлэсэн)"}`, 18, H * 0.88, { f: F(20, 700), c: cal[P.cell] ? "#a7f3d0" : "#fbbf24" });
    });
    th.scr.set([`${nf(+P.T, 1)} °C`]);
  }
  /* ---- үйлдэл ---- */
  function calibrate() {
    const T = +P.T, ks = kapStd(T), r = readG(ks), K = ks / Math.max(r.G, 1e-9);
    cal[P.cell] = { K, std: P.std, pol: r.pol, nz: r.nz }; last = { e: "std", ci: -1, G: r.G, k: ks, T, atc: !!P.atc, cell: P.cell, cal: true, pol: r.pol, nz: r.nz }; at = 1; dS = true;
    X.step(0); X.note(`Эсийн тогтмол K = ${nf(K, 4)} см⁻¹ (нэрлэсэн ${CELLK[P.cell]})${r.pol > 0.01 ? " — туйлшрал их: стандарт/эс тохиромжгүй!" : r.nz > 0.005 ? " — дохио сул: шуугиан их" : ""}`,
      r.pol > 0.01 || r.nz > 0.005);
  }
  function measure(ci, quiet) {
    const T = +P.T, e = P.el, c = CS[ci], kt = kapTrue(e, c, T), r = readG(kt);
    let k = Kset() * r.G; if (P.atc) k /= 1 + 0.02 * (T - 25);
    const p = { e, ci, G: r.G, k, T, atc: !!P.atc, cell: P.cell, cal: !!cal[P.cell], pol: r.pol, nz: r.nz }; last = p; dS = true;
    if (e === "H2O") { kwM = { k, T }; at = 2; X.row([elName(e), "—", "—", r.G, k, "—"]); if (!quiet) X.note(`Нэрмэл усны κ = ${fmtK(k)} — суурь болгон хадгаллаа`); return; }
    pts = pts.filter((q) => !(q.e === e && q.ci === ci)); pts.push(p); if (pts.length > 60) pts.shift(); at = 3 + ci;
    X.row([elName(e), c, r4(Math.sqrt(c)), r.G, k, r2(lamOf(p))]); X.step(1);
    if (!quiet && r.pol > 0.02) X.note("Туйлшралын алдаа > 2% — илүү их K-тэй эс сонгоно уу", true);
    else if (!quiet && r.nz > 0.01) X.note("Дохио сул (шуугиан > 1%) — бага K-тэй эс сонгоно уу", true);
  }
  function extrap() {
    const done = [];
    for (const e of STRONG) { let q = pts.filter((p) => p.e === e); if (q.length < 3) continue; const lo = q.filter((p) => CS[p.ci] <= 0.02); if (lo.length >= 3) q = lo;
      const f = X.linfit(q.map((p) => [Math.sqrt(CS[p.ci]), lamOf(p)])); if (!f || !Number.isFinite(f.b)) continue; ext[e] = { L0: f.b, A: -f.a, n: q.length, r2: f.r2 }; done.push(e); }
    if (!done.length) return X.note("Хүчтэй электролитын ≥ 3 концентраци хэмжинэ үү (CH₃COOH-ийг шулуунаар экстраполяц хийх боломжгүй)", true);
    X.step(2); if (P.cv !== "lam") X.setParam("cv", "lam"); setChart();
    X.note(done.map((e) => `Λ°(${EL[e].n}) = ${nf(ext[e].L0, 1)}`).join(" · ")); summary();
  }
  function kohl() {
    if (!ext.HCl || !ext.NaAc || !ext.NaCl) return X.note("Λ°(HCl), Λ°(CH₃COONa), Λ°(NaCl) хэрэгтэй — эдгээрийн цувааг хэмжиж экстраполяц хийнэ үү", true);
    const L0 = ext.HCl.L0 + ext.NaAc.L0 - ext.NaCl.L0, q = pts.filter((p) => p.e === "HAc");
    const ks = q.map((p) => { const a = lamOf(p) / L0, c = CS[p.ci]; return c * a * a / (1 - a); }).filter((v) => Number.isFinite(v) && v > 0);
    let kaO = null; if (q.length >= 3) { const f = X.linfit(q.map((p) => { const l = lamOf(p); return [CS[p.ci] * l, 1 / l]; })); if (f && f.a > 0 && f.b > 0) kaO = f.b * f.b / f.a; }
    koh = { L0, ka: ks.length ? ks.reduce((a, b) => a + b, 0) / ks.length : null, kaO, n: ks.length }; X.step(3); if (koh.ka != null) X.step(4);
    X.note(`Λ°(CH₃COOH) = ${nf(ext.HCl.L0, 1)} + ${nf(ext.NaAc.L0, 1)} − ${nf(ext.NaCl.L0, 1)} = ${nf(L0, 1)}${koh.ka != null ? `; Ka = ${sci(koh.ka, 2)}` : " — CH₃COOH-ийн цувааг хэмжвэл α, Ka тооцно"}`); summary();
  }
  // хажуугийн самбар: Λ°m (экстр.) ↔ λ°₊ + λ°₋, хэмжсэн налуу ↔ Онсагерийн онол, CH₃COOH-ийн α ба Ka (бүх утга тоо/тогтмол — esc)
  function summary() {
    const ek = STRONG.filter((e) => ext[e]);
    if (!ek.length && !koh) { X.ui(""); return; }
    const td = (v) => `<td style="padding:3px 4px;border-top:1px solid #e2e8f0">${esc(v)}</td>`, th = (v) => `<th style="padding:3px 4px;text-align:left">${esc(v)}</th>`;
    const tbl = (head, body) => `<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse"><thead><tr>${head.map(th).join("")}</tr></thead><tbody>${body}</tbody></table></div>`;
    const rows = ek.map((e) => { const x = ext[e], E = EL[e], on = 60.2 + 0.229 * x.L0;
      return `<tr>${td(E.n)}${td(nf(x.L0, 1))}${td(nf(E.ci[1] + E.an[1], 1))}${td(`${nf(x.A, 0)} / ${nf(on, 0)}`)}${td(nf(x.r2, 4))}</tr>`; }).join("");
    const ha = koh ? pts.filter((p) => p.e === "HAc").sort((a, b) => CS[a.ci] - CS[b.ci]).map((p) => { const l = lamOf(p), a = l / koh.L0, c = CS[p.ci];
      return `<tr>${td(String(c))}${td(nf(l, 1))}${td(nf(a, 3))}${td(a > 0 && a < 1 ? sci(c * a * a / (1 - a), 2) : "—")}</tr>`; }).join("") : "";
    X.ui(`<div style="display:grid;gap:6px;font-size:13px"><div style="font-weight:800">Кольраушийн хууль — экстраполяцын хүснэгт</div>` +
      (rows ? tbl(["Электролит", "Λ°m (экстр.)", "λ°₊ + λ°₋", "𝒦: хэмжсэн / Онсагер", "r²"], rows) : "") +
      (koh ? `<div>Λ°(CH₃COOH) = Λ°(HCl) + Λ°(CH₃COONa) − Λ°(NaCl) = <b>${esc(nf(koh.L0, 1))}</b> (λ°(H⁺) + λ°(CH₃COO⁻) = 390.7)</div>` +
        (ha ? tbl(["c, М", "Λm", "α = Λm/Λ°m", "Ka = cα²/(1 − α)"], ha) : "") : "") +
      `<div class="lab-muted" style="font-size:12px">Онсагерийн налуу 𝒦 = 60.2 + 0.229·Λ°m (1:1 электролит, ус, 25 °C). Хэмжсэн налуу онолоос бага бол өтгөн ` +
      `цэгүүд шулуунаас хазайсан — экстраполяцад зөвхөн c ≤ 0.02 М-ийн цэгийг ашиглана.</div></div>`);
  }
  function setChart() {
    const cv = P.cv, used = EK.filter((e) => pts.some((p) => p.e === e)), srt = (a) => a.filter((q) => q.every(Number.isFinite)).sort((x, y) => x[0] - y[0]);
    if (cv === "ost") { X.chartCfg({ x: "c·Λm", y: "1/Λm", type: "scatter", fit: true, xr: null, yr: null, lines: [], series: [{ n: "CH₃COOH", c: EL.HAc.c }] });
      X.plotSet(0, srt(pts.filter((p) => p.e === "HAc").map((p) => { const l = lamOf(p); return [CS[p.ci] * l, 1 / l]; }))); return; }
    if (cv === "kap") { X.chartCfg({ x: "c, моль/л", y: "κ, мС/см", type: "both", fit: false, xr: [0, 0.1], yr: null, lines: [], series: used.map((e) => ({ n: EL[e].n, c: EL[e].c })) });
      used.forEach((e, i) => X.plotSet(i, srt(pts.filter((p) => p.e === e).map((p) => [CS[p.ci], p.k / 1000])))); return; }
    X.chartCfg({ x: "√c, (моль/л)^½", y: "Λm, См·см²/моль", type: "both", fit: false, xr: [0, 0.33], yr: null, lines: [], series: used.map((e) => ({ n: EL[e].n, c: EL[e].c })) });
    used.forEach((e, i) => X.plotSet(i, srt(pts.filter((p) => p.e === e).map((p) => [Math.sqrt(CS[p.ci]), lamOf(p)]).concat(ext[e] ? [[0, ext[e].L0]] : []))));
  }
  function verdict() {
    const cells = [...new Set(pts.map((p) => p.cell))], nS = STRONG.filter((e) => new Set(pts.filter((p) => p.e === e).map((p) => p.ci)).size >= 4).length, ek = Object.keys(ext);
    const dil = pts.some((p) => CS[p.ci] <= 0.001), any = pts.length > 0;
    const C = [["Эсийн тогтмолыг стандартаар тохируулсан (≤ 1.5%)", 15, any && pts.every((p) => p.cal) && cells.every((c) => cal[c] && Math.abs(cal[c].K / Kt[c] - 1) <= 0.015)],
      ["Хэмжлийн мужид тохирох эс (туйлшрал ≤ 2%, шуугиан ≤ 1%)", 10, any && pts.every((p) => p.pol <= 0.02 && p.nz <= 0.01)],
      ["≥ 2 хүчтэй электролитын ≥ 4 концентраци хэмжсэн", 15, nS >= 2],
      ["Λ°m-ийг экстраполяцаар ±2%-д олсон", 20, ek.length >= 2 && ek.every((e) => Math.abs(ext[e].L0 / EL[e].L0 - 1) <= 0.02)],
      ["Кольраушийн хуулиар Λ°(CH₃COOH) ±3%", 15, !!koh && Math.abs(koh.L0 / 390.7 - 1) <= 0.03],
      ["Ka(CH₃COOH) ±20%", 15, !!koh && koh.ka != null && Math.abs(koh.ka / 1.75e-5 - 1) <= 0.2],
      ["Температур (ATC эсвэл 25 °C), шингэнд усны суурийг хассан", 10, any && pts.every((p) => p.atc || Math.abs(p.T - 25) <= 0.5) && (!dil || (!!P.wcor && !!kwM))]];
    const sc = C.reduce((a, c) => a + (c[2] ? c[1] : 0), 0);
    const ex = ek.map((e) => `${EL[e].n}: ${nf(ext[e].L0, 1)} (лавлах ${nf(EL[e].L0, 1)}, ${nf((ext[e].L0 / EL[e].L0 - 1) * 100, 1)}%)`).join("; ");
    X.result(`<b>Кондуктометр — ${sc}/100</b><ul>${crit(C)}</ul>Λ°m: ${ex || "экстраполяц хийгээгүй"}.<br>` +
      (koh ? `Λ°(CH₃COOH) = ${nf(koh.L0, 1)} (лавлах 390.7); Ka = ${koh.ka != null ? sci(koh.ka, 2) : "—"}${koh.kaO != null ? `, Оствальдын шулуунаар ${sci(koh.kaO, 2)}` : ""} (лавлах 1.75·10⁻⁵).<br>` : "") +
      `Эсийн жинхэнэ тогтмол: ${cells.map((c) => `${CELLN[c]} → ${nf(Kt[c], 4)}`).join(", ") || "—"}. <small>Туйлшрал, шуугиан, усны суурь — сургалтын загвар.</small>`);
    X.step(5); return sc;
  }
  const g5 = gate(5);
  const I = {
    title: "Дамжуулах чанар: эсийн тогтмол, Кольраушийн хууль, Λ°m ба Ka",
    goal: "Кондуктометрийн <b>эсийн тогтмолыг</b> KCl стандартаар тохируулж, хүчтэй (KCl, NaCl, HCl, CH₃COONa) ба сул (CH₃COOH) электролитын " +
      "<b>молийн цахилгаан дамжуулал Λm</b>-ийг концентрацийн цуваагаар хэмжих; Λm–√c графикаар <b>Кольраушийн хуулийг</b> шалгаж <b>Λ°m</b>-ийг экстраполяцаар олох; " +
      "ионуудын бие даасан шилжилтийн хуулиар Λ°(CH₃COOH)-ийг тооцож диссоциацын зэрэг <b>α</b> ба <b>Ka</b>-г тодорхойлох.",
    kit: ["Кондуктометр (1 кГц, ATC)", "Дамжуулалтын 3 эс: K ≈ 0.1, 1, 10 см⁻¹ (цагаан алтан хавтан)", "KCl стандарт: 0.001 М (146.9 мкС/см), 0.01 М (1413), 0.1 М (12.88 мС/см) — 25 °C",
      "KCl, NaCl, HCl, CH₃COONa, CH₃COOH-ийн 0.1 М нөөц ба шингэлсэн цуваа (0.1–0.0005 М)", "Нэрмэл ус (κ ≈ 1 мкС/см), хэмжүүрийн колбо, пипетк", "Термостатлах ванн 15–35 °C"],
    theory: "<p><b>Эсийн тогтмол</b> K = l/A (см⁻¹); хэмжсэн дамжуулалт G (См) → хувийн дамжуулал <b>κ = K·G</b>. K-г геометрээр биш, κ нь мэдэгдэх " +
      "<b>KCl стандартаар</b> тохируулна: K = κ<sub>ст</sub>/G. Их κ-д бага K-тэй эс туйлширч (G дутуу), бага κ-д их K-тэй эсийн дохио шуугианд живнэ.</p>" +
      "<p><b>Молийн дамжуулал</b> Λm = κ/c = 1000·κ(См/см)/c(моль/л), См·см²/моль. Хүчтэй электролитод <b>Кольраушийн квадрат язгуурын хууль</b>: " +
      "Λm = Λ°m − 𝒦√c — шулууныг c → 0 руу экстраполяц хийж <b>хязгаарын молийн дамжуулал Λ°m</b>-ийг олно.</p>" +
      "<p>Сул электролит (CH₃COOH) хэсэгчлэн задарна: Λm шингэлэхэд огцом өснө, шулуун биш. <b>Ионуудын бие даасан шилжилт</b>: Λ°m = ν₊λ°₊ + ν₋λ°₋ → " +
      "Λ°(CH₃COOH) = Λ°(HCl) + Λ°(CH₃COONa) − Λ°(NaCl). Диссоциацын зэрэг α = Λm/Λ°m, <b>Оствальд</b>: Ka = cα²/(1 − α); " +
      "шугаман хэлбэр 1/Λm = 1/Λ°m + cΛm/(Ka·Λ°m²).</p>" +
      "<p>Лавлах (25 °C): Λ°: KCl 149.9, NaCl 126.5, HCl 426.2, CH₃COONa 91.0, CH₃COOH 390.7; λ°(H⁺) = 349.8 — протоны үсрэлт (Гроттгус). " +
      "κ нь ~2%/°C өснө — ATC 25 °C руу хөрвүүлнэ. Шингэн уусмалд нэрмэл усны суурь κ-г хасна.</p><p><small>Эсийн жинхэнэ K, туйлшрал, шуугиан, ионы температурын коэффициент — <b>сургалтын утга</b>.</small></p>",
    safety: "HCl, CH₃COOH-ийн нөөц уусмалыг хамгаалах шил, бээлийтэй, татах шүүгээнд шингэлнэ. Электродын цагаан алтан хавтанд гараар хүрэхгүй, " +
      "хэмжилт бүрийн дараа нэрмэл усаар зайлж, цаасаар арчихгүй (платинжуулсан бүрхүүл гэмтэнэ). Цахилгаан хэрэгслийг ваннаас ус асгарахаас хамгаална.",
    steps: ["Эс сонгож, KCl стандартаар эсийн тогтмолыг тохируулах (калибровк)", "Электролит бүрийн концентрацийн цувааг шингэнээс өтгөн рүү хэмжих",
      "Λm–√c графикаар хүчтэй электролитын Λ°m-ийг экстраполяцаар олох", "Кольраушийн бие даасан шилжилтийн хуулиар Λ°(CH₃COOH) тооцох",
      "CH₃COOH-ийн α ба Ka-г тооцож, Оствальдын шулуунаар шалгах", "«Дүгнэлт» — лавлах утгатай харьцуулах"],
    params: [
      { k: "cell", n: "Дамжуулалтын эс", opts: [["c01", "K ≈ 0.1 см⁻¹ — бага дамжуулалт"], ["c1", "K ≈ 1 см⁻¹ — ерөнхий"], ["c10", "K ≈ 10 см⁻¹ — их дамжуулалт"]], v: "c1" },
      { k: "std", n: "Калибровкийн стандарт (KCl)", opts: [["0.001", "0.001 М — 146.9 мкС/см"], ["0.01", "0.01 М — 1413 мкС/см"], ["0.1", "0.1 М — 12.88 мС/см"]], v: "0.01" },
      { k: "el", n: "Уусмал", opts: EK.map((e) => [e, EL[e].n + (EL[e].ka ? " (сул)" : " (хүчтэй)")]).concat([["H2O", "Нэрмэл ус (суурь)"]]), v: "KCl" },
      { k: "c", n: "Концентраци", opts: CS.map((c, i) => [String(i), `${c} М`]), v: "3" },
      { k: "T", n: "Температур", u: "°C", min: 15, max: 35, step: 0.5, v: 25 },
      { k: "atc", n: "Температурын нөхөлт (ATC → 25 °C)", bool: true, v: true },
      { k: "wcor", n: "Нэрмэл усны суурь κ-г хасах", bool: true, v: false },
      { k: "cv", n: "График", opts: [["lam", "Λm – √c (Кольрауш)"], ["kap", "κ – c"], ["ost", "Оствальд: 1/Λm – cΛm (CH₃COOH)"]], v: "lam" },
    ],
    actions: [{ k: "cal", n: "Калибровк (KCl стандарт)", icon: "zap" }, { k: "meas", n: "Хэмжих, бүртгэх", icon: "rec", pri: true }, { k: "ser", n: "Цувааг бүтнээр хэмжих", icon: "play" },
      { k: "ext", n: "Экстраполяц: Λ°m", icon: "arrow" }, { k: "koh", n: "Кольрауш: Λ°(CH₃COOH), Ka", icon: "flask" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "√c, (моль/л)^½", y: "Λm, См·см²/моль", type: "both", xr: [0, 0.33], series: [] },
    cols: ["Уусмал", "c, М", "√c", "G, мкС", "κ, мкС/см", "Λm, См·см²/моль"],
    view: nar ? { pos: [-0.4, 6.6, 16.2], target: [-0.4, 1.1, -0.2] } : { pos: [-0.5, 5.6, 12.6], target: [-0.5, 1.1, -0.2] },
    reset() { seedInit(newSeed()); R.set(sd ^ 0x2545F491); cal = {}; pts = []; kwM = null; ext = {}; koh = null; last = null; at = -1;
      ex = -3.0; ey = 1; dS = true; tints(); ionLabel(); setChart(); summary(); X.result(null); },
    onParam(k) {
      if (k === "el" || k === "c") { tints(); ionLabel(); }
      if (k === "cv" || k === "wcor") setChart();
      if (k === "cell" && !cal[P.cell]) X.note("Эс солигдлоо — эсийн тогтмолыг дахин тохируулна уу", true);
      dS = true;
    },
    onAction(k) {
      if (k === "cal") calibrate();
      else if (k === "meas") { measure(+P.c || 0); setChart(); }
      else if (k === "ser") { if (P.el === "H2O") { measure(0); return; } for (let i = CS.length - 1; i >= 0; i--) measure(i, true); at = 3; setChart();
        const bad = pts.filter((p) => p.e === P.el && (p.pol > 0.02 || p.nz > 0.01)).length;
        X.note(`${EL[P.el].n}: 8 концентраци хэмжив (шингэнээс өтгөн рүү)${bad ? ` — ${bad} цэгт эсийн муж тохирохгүй!` : ""}`, bad > 0); }
      else if (k === "ext") extrap();
      else if (k === "koh") kohl();
      else if (k === "chk") verdict();
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); const tx = tgtX(), far = Math.abs(ex - tx) > 0.005;
      if (far || at < 0) ey = Math.min(1, ey + dt * 2.5); if (ey >= 1 && far) ex += clamp(tx - ex, -dt * 5, dt * 5); if (!far && at >= 0) ey = Math.max(0, ey - dt * 2.5);
      cg.position.x = ex; eg.position.y = -1.95 + 0.85 * ey; drawIons(fin(t));
      if (dS && g5(dt)) { dS = false; drawMeter(); }
    },
    read() {
      const p = last, lm = p && EL[p.e] ? lamOf(p) : NaN;
      return [["Эс", CELLN[P.cell]], ["Эсийн тогтмол K", nf(Kset(), 4) + (cal[P.cell] ? " ✓" : " (нэрлэсэн)"), "см⁻¹"], ["Сүүлийн дээж", p ? elName(p.e) + (p.ci >= 0 ? ` ${CS[p.ci]} М` : "") : "—"],
        ["Дамжуулалт G", p ? fmtG(p.G) : "—"], ["Хувийн дамжуулал κ", p ? fmtK(p.k) : "—"], ["Молийн дамжуулал Λm", nf(lm, 1), "См·см²/моль"],
        ["Хэмжсэн цэг", String(pts.length)], ["Λ°(CH₃COOH) · Ka", koh ? `${nf(koh.L0, 1)} · ${koh.ka != null ? sci(koh.ka, 2) : "—"}` : "—"]];
    },
    busy: () => Math.abs(ex - tgtX()) > 0.005 || (at >= 0 && ey > 0),
    snap: () => ({ sd, rs: R.get(), cal, pts, kwM, ext, koh, last, at }),
    load(s) {
      if (!isObj(s)) return;
      seedInit(int(s.sd, 1, 4294967295, sd)); R.set(int(s.rs, 0, 4294967295, 1));
      const pt = (p) => ({ e: oneOf(p.e, EK.concat(["H2O", "std"]), "KCl"), ci: int(p.ci, -1, 7, 0), G: num(p.G, 0, 1e7, 0), k: num(p.k, -1e3, 1e7, 0), T: num(p.T, 15, 35, 25),
        atc: !!p.atc, cell: oneOf(p.cell, Object.keys(CELLK), "c1"), cal: !!p.cal, pol: num(p.pol, 0, 1, 0), nz: num(p.nz, 0, 100, 0) });
      cal = {}; if (isObj(s.cal)) for (const c of Object.keys(CELLK)) { const v = s.cal[c]; if (isObj(v)) cal[c] = { K: num(v.K, 0.01, 50, CELLK[c]), std: oneOf(v.std, Object.keys(STD), "0.01"),
        pol: num(v.pol, 0, 1, 0), nz: num(v.nz, 0, 100, 0) }; }
      pts = arr(s.pts, 60).filter(isObj).map(pt).filter((p) => EL[p.e] && p.ci >= 0);
      kwM = isObj(s.kwM) ? { k: num(s.kwM.k, -100, 1e4, 0), T: num(s.kwM.T, 15, 35, 25) } : null;
      ext = {}; if (isObj(s.ext)) for (const e of STRONG) { const v = s.ext[e]; if (isObj(v)) ext[e] = { L0: num(v.L0, -1e4, 1e4, 0), A: num(v.A, -1e5, 1e5, 0), n: int(v.n, 0, 60, 0), r2: num(v.r2, -10, 1, 0) }; }
      const h = s.koh; koh = isObj(h) ? { L0: num(h.L0, -1e4, 1e4, 0), ka: h.ka == null ? null : num(h.ka, -1, 1, 0), kaO: h.kaO == null ? null : num(h.kaO, -1, 1, 0), n: int(h.n, 0, 60, 0) } : null;
      last = isObj(s.last) ? pt(s.last) : null; at = int(s.at, -1, 10, -1); ex = tgtX(); ey = at >= 0 ? 0 : 1; dS = true; tints(); ionLabel(); setChart(); summary();
    },
    dispose() {},
  };
  return I;
};

/* ======================= conc — концентрацийн тооцооны станц ======================= */
M.conc = (X) => {
  const P = X.p, CR = 0.1;
  // хатуу бодис: [томьёо, M, M усгүй, z (экв/моль), ρ-ийн өсөлт (г/мл·%⁻¹, сургалтын), өнгө, z-ийн тайлбар]
  const SOLID = [["CuSO₄·5H₂O", 249.69, 159.61, 2, 0.0107, "#38bdf8", "Cu²⁺ — 2 экв/моль"], ["NaCl", 58.44, 58.44, 1, 0.0071, "#e0f2fe", "1 экв/моль"],
    ["KMnO₄", 158.03, 158.03, 5, 0.007, "#7e22ce", "хүчиллэг орчинд MnO₄⁻ + 8H⁺ + 5e⁻ — 5 экв/моль"], ["Na₂CO₃", 105.99, 105.99, 2, 0.0105, "#e0f2fe", "CO₃²⁻ + 2H⁺ — 2 экв/моль"],
    ["H₂C₂O₄·2H₂O", 126.07, 90.03, 2, 0.004, "#e0f2fe", "2H⁺ — 2 экв/моль"], ["K₂Cr₂O₇", 294.18, 294.18, 6, 0.0072, "#f97316", "Cr₂O₇²⁻ + 14H⁺ + 6e⁻ — 6 экв/моль"],
    ["FeSO₄·7H₂O", 278.01, 151.91, 1, 0.01, "#d9f99d", "Fe²⁺ → Fe³⁺ + e⁻ — 1 экв/моль"]];
  // өтгөн уусмал ба нэгж хувиргах уусмал: [томьёо, ω %, ρ (г/мл, 20 °C), M, z]
  const CONC = [["HCl", 37, 1.19, 36.46, 1], ["H₂SO₄", 96, 1.84, 98.08, 2], ["HNO₃", 65, 1.39, 63.01, 1], ["NH₃", 25, 0.91, 17.03, 1], ["CH₃COOH", 99.8, 1.05, 60.05, 1]];
  const GIV = [["NaCl", 10, 1.0707, 58.44, 1], ["NaOH", 10, 1.1089, 40.0, 1], ["H₂SO₄", 20, 1.1394, 98.08, 2], ["HCl", 10, 1.0474, 36.46, 1],
    ["HNO₃", 20, 1.115, 63.01, 1], ["Na₂CO₃", 10, 1.1029, 105.99, 2], ["KCl", 10, 1.0633, 74.55, 1]];
  const RX = [{ n: "KCl + AgNO₃ → AgCl↓ + KNO₃", s: "KCl", Ms: 74.55, r: "AgNO₃", k: 1, p: "AgCl", Mp: 143.32, col: "#f1f5f9" },
    { n: "Na₂SO₄ + BaCl₂ → BaSO₄↓ + 2NaCl", s: "Na₂SO₄", Ms: 142.04, r: "BaCl₂", k: 1, p: "BaSO₄", Mp: 233.39, col: "#ffffff" },
    { n: "FeCl₃ + 3NaOH → Fe(OH)₃↓ + 3NaCl", s: "FeCl₃", Ms: 162.2, r: "NaOH", k: 3, p: "Fe(OH)₃", Mp: 106.87, col: "#9a3412" },
    { n: "Na₂CO₃ + 2HCl → 2NaCl + H₂O + CO₂↑", s: "Na₂CO₃", Ms: 105.99, r: "HCl", k: 2, p: "CO₂", Mp: 44.01, col: "#ffffff", gas: true }];
  /* ---- төлөв ---- */
  let sd = 1;
  const G = { prep: { i: 0, C: 0.1, V: 250 }, dil: { i: 0, N: 0.1, V: 250 }, conv: { i: 0 }, st: { i: 0, m: 0.15 } };
  let mw = 0, made = false, rho = false, water = false, acidF = false, v1 = 0, Vadd = 0, tests = 0, tOk = false, filt = false, yld = 0, SS = [], hintOn = -1, holding = false, focusNext = false;
  const R = rng(1);
  function seedInit(s) {
    sd = (s >>> 0) || 1; const r = rng(sd ^ 0x1b873593), pick = (a) => a[Math.floor(r() * a.length) % a.length], ix = (n) => Math.floor(r() * n) % n;
    const si = ix(SOLID.length); G.prep = { i: si, C: pick(si === 2 || si === 5 ? [0.02, 0.05, 0.1] : [0.05, 0.1, 0.15, 0.2]), V: pick([100, 250]) };
    G.dil = { i: ix(CONC.length), N: pick([0.1, 0.2, 0.25, 0.5]), V: pick([100, 250, 500]) }; G.conv = { i: ix(GIV.length) };
    const ri = ix(RX.length), Ve = 18 + 16 * r(); G.st = { i: ri, m: Math.round(Ve * CR * RX[ri].Ms / RX[ri].k) / 1000 };
  }
  const prepRho = () => { const g = G.prep, s = SOLID[g.i], ma = mw * s[2] / s[1], k = 100 * s[4] * ma / g.V; return Math.round((0.9982 + Math.sqrt(0.9982 ** 2 + 4 * k)) / 2 * 1000) / 1000; };
  const rhoOf = () => (P.task === "conv" ? Math.round(GIV[G.conv.i][2] * 1000) / 1000 : prepRho());
  const Veq = () => { const g = G.st, r = RX[g.i]; return r.k * g.m / r.Ms * 1000 / CR; };
  const needMade = (m) => () => (made ? "" : m);
  function TASK() {
    const t = P.task;
    if (t === "dil") { const g = G.dil, s = CONC[g.i], C1 = 10 * s[1] * s[2] / s[3], C2 = g.N / s[4], V1 = C2 * g.V / C1, C2a = C1 * v1 / g.V;
      return { title: `${g.V} мл ${g.N} н ${s[0]} бэлтгэх`, plain: `Өтгөн ${s[0]}: ω = ${s[1]}%, ρ = ${s[2]} г/мл, M = ${s[3]}; зорилт ${g.N} н, ${g.V} мл`, V1,
        given: `Өтгөн <b>${s[0]}</b>: ω = ${s[1]}%, ρ = ${s[2]} г/мл, M = ${s[3]} г/моль. Зорилт: <b>${g.N} н</b> (эквивалентын), V₂ = ${g.V} мл.`,
        steps: [{ q: `C₁ (өтгөн ${s[0]})`, u: "моль/л", a: C1, tol: 0.004, h: "C = 10·ω·ρ/M (ω — %, ρ — г/мл)", alt: [[10 * s[1] / s[3], "нягтыг (ρ) тооцоогүй"]] },
          { q: `C₂ = N/z (z = ${s[4]})`, u: "моль/л", a: C2, tol: 0.002, h: "N = z·C → C = N/z", alt: s[4] > 1 ? [[g.N * s[4], "N-ийг z-д үржүүлсэн — хуваана"]] : [] },
          { q: "V₁ = C₂·V₂/C₁", u: "мл", a: V1, tol: 0.005, h: "Шингэлэхэд бодисын моль хадгалагдана: C₁V₁ = C₂V₂" },
          { q: "Бодит C₂ (авсан V₁-ээр)", u: "моль/л", a: C2a, tol: 0.004, need: needMade("Колбонд ус хийж, пипеткээр V₁ авч, хүчлийг колбонд хийгээд шугам хүртэл шингэлнэ үү"),
            h: "C₂ = C₁·V₁(авсан)/V₂" },
          { q: "Массын концентраци", u: "мг/л", a: C2a * s[3] * 1000, tol: 0.005, need: needMade("Эхлээд уусмалаа бэлтгэнэ үү"), h: "мг/л = C·M·1000; шингэн усан уусмалд 1 мг/л ≈ 1 ppm" }] }; }
    if (t === "conv") { const [f, w, , Mm, z] = GIV[G.conv.i], rh = rhoOf(), C = 10 * w * rh / Mm, nr = () => (rho ? "" : "Эхлээд нягтыг ареометрээр хэмжинэ үү");
      return { title: `${w}%-ийн ${f} уусмалын нэгж хувиргах`, plain: `${f}: ω = ${w}%, M = ${Mm}, z = ${z}; ρ — ареометрээр`,
        given: `Уусмал: <b>${f}</b>, ω = ${w}% (масс), M = ${Mm} г/моль, z = ${z}; нягтыг ареометрээр хэмжинэ (20 °C).`,
        steps: [{ q: "Моляр концентраци C", u: "моль/л", a: C, tol: 0.004, need: nr, h: "C = 10·ω·ρ/M", alt: [[10 * w / Mm, "нягтыг (ρ) тооцоогүй"]] },
          { q: "Моляль b", u: "моль/кг", a: 1000 * w / ((100 - w) * Mm), tol: 0.004, h: "100 г уусмалд ω г бодис ба (100 − ω) г ус: b = (ω/M)/((100 − ω)/1000)", alt: [[C, "моляр биш — уусгагчийн кг-аар"]] },
          { q: "Сая хувь (ppm, мг/кг)", u: "ppm", a: w * 1e4, tol: 0.002, h: "ppm = ω(%)·10⁴" },
          { q: "Эквивалентын концентраци N", u: "н", a: z * C, tol: 0.004, need: nr, h: `N = z·C; ${f}-д z = ${z}` },
          { q: "Мольн хувь χ", u: "", a: (w / Mm) / (w / Mm + (100 - w) / 18.015), tol: 0.01, h: "χ = n(бодис)/(n(бодис) + n(ус)), M(H₂O) = 18.015 г/моль" }] }; }
    if (t === "st") { const g = G.st, r = RX[g.i], n = g.m / r.Ms * 1000, nr = r.k * n, ve = nr / CR, pr = r.gas ? n * 22.414 : n * r.Mp / 1000;
      return { title: r.n, plain: `${r.n}; m(${r.s}) = ${g.m.toFixed(3)} г, C(${r.r}) = ${CR.toFixed(4)} М`,
        given: `Урвал: <b>${r.n}</b>. Дээж m(${r.s}) = ${g.m.toFixed(3)} г (усанд уусгасан); урвалж ${r.r} ${CR.toFixed(4)} М (бюретк).`,
        steps: [{ q: `n(${r.s}) = m/M`, u: "ммоль", a: n, tol: 0.004, h: "n(ммоль) = m(г)/M(г/моль)·1000" },
          { q: `n(${r.r}) = ${r.k}·n(${r.s})`, u: "ммоль", a: nr, tol: 0.004, h: "Урвалын тэгшитгэлийн коэффициентын харьцаа", alt: r.k > 1 ? [[n, "коэффициентыг тооцоогүй"]] : [] },
          { q: `V(${r.r}) = n/C`, u: "мл", a: ve, tol: 0.005, h: "V(мл) = n(ммоль)/C(моль/л)" },
          { q: r.gas ? "V(CO₂) хэвийн нөхцөлд (0 °C, 101.3 кПа)" : `m(${r.p}) онолын`, u: r.gas ? "мл" : "г", a: pr, tol: 0.005, h: r.gas ? "V = n·22.414 л/моль (ммоль·22.414 = мл)" : "m = n·M" },
          { q: "Урвалжийн илүүдэл", u: "%", a: (Vadd - ve) / ve * 100, abs: 0.6, need: () => (filt ? "" : "Бюреткээр урвалж нэмж, сорил дуслаар бүрэн эсэхийг шалгаад урвалыг дуусгана уу"),
            h: "(V<sub>нэмсэн</sub> − V<sub>экв</sub>)/V<sub>экв</sub>·100" }] }; }
    const g = G.prep, s = SOLID[g.i], n = g.C * g.V / 1000, Ca = mw / s[1] / (g.V / 1000), rh = rhoOf();
    return { title: `${g.V} мл ${g.C} М ${s[0]} бэлтгэх`, plain: `${s[0]}: зорилт ${g.C} М, ${g.V} мл`, m: n * s[1],
      given: `Хатуу бодис: <b>${s[0]}</b>. Зорилт: C = ${g.C} моль/л, V = ${g.V} мл (хэмжүүрийн колбо).`,
      steps: [{ q: `M(${s[0]})`, u: "г/моль", a: s[1], tol: 0.002, h: "Атомын массуудын нийлбэр; кристалл ус (·nH₂O)-ыг оруулна", alt: s[1] !== s[2] ? [[s[2], "кристалл усыг (·nH₂O) оруулаагүй"]] : [] },
        { q: "n = C·V", u: "моль", a: n, tol: 0.004, h: "V-г литрт шилжүүлнэ: n = C·V/1000" },
        { q: "m = n·M (жинлэх масс)", u: "г", a: n * s[1], tol: 0.004, h: "m = n·M" },
        { q: "Бодит C (жинлэсэн массаар)", u: "моль/л", a: Ca, tol: 0.003, need: needMade("Жинлүүрээр жинлэж, колбонд уусгаад шугам хүртэл шингэлнэ үү"), h: "C = m<sub>жинлэсэн</sub>/(M·V)" },
        { q: "Эквивалентын концентраци N", u: "н", a: s[3] * Ca, tol: 0.004, need: needMade("Эхлээд уусмалаа бэлтгэнэ үү"), h: `N = z·C; ${s[6]}` },
        { q: "Массын хувь ω (усгүй давс)", u: "%", a: (mw * s[2] / s[1]) / (rh * g.V) * 100, tol: 0.01, need: () => (!made ? "Эхлээд уусмалаа бэлтгэнэ үү" : rho ? "" : "Уусмалын нягтыг ареометрээр хэмжинэ үү"),
          h: "ω = m(усгүй)/(ρ·V)·100; m(усгүй) = m·M<sub>усгүй</sub>/M", alt: s[1] !== s[2] ? [[mw / (rh * g.V) * 100, "кристалл устай массаар тооцсон — усгүй давсны масс хэрэгтэй"]] : [] }] };
  }
  const curStep = () => { const t = TASK(); for (let i = 0; i < t.steps.length; i++) if (!SS[i]?.ok && !SS[i]?.shown) return i; return t.steps.length; };
  const parseNum = (v) => { const s = String(v ?? "").trim().replace(/\s/g, "").replace(/,/g, ".").replace(/−/g, "-").replace(/[·×x*]10\^?(-?\d+)/i, "e$1"); return s ? Number(s) : NaN; };
  const near = (v, a, tol) => Math.abs(v - a) <= Math.abs(a) * tol + 1e-12;

  /* ---- 3D ---- */
  const nar = X.size().w < 600, gm = X.glass(), low = LOW();
  const bal = X.device({ w: 2.0, h: 0.5, d: 2.0, screen: { w: 1.1, h: 0.3, y: 0.27, px: 256 }, color: "#f1f5f9" }); X.add(bal.g, -4.0, 0, 0.3, 0.2);
  X.tag(bal.g, "Аналитик жинлүүр (0.001 г)");
  const pan = X.cyl(0.5, 0.5, 0.03, "#cbd5e1", { m: 0.85, r: 0.25 }); pan.position.y = 0.5; bal.g.add(pan);
  const shield = X.box(1.9, 1.4, 1.9, gm); shield.position.y = 0.5; shield.renderOrder = 2; bal.g.add(shield);
  const boat = X.box(0.6, 0.05, 0.45, "#e5e7eb"); boat.position.y = 0.53; bal.g.add(boat);
  const pileM = own(X, "#38bdf8", { r: 0.85 }), pile = new T.Mesh(new T.ConeGeometry(1, 0.6, 18), pileM); pile.position.y = 0.58; bal.g.add(pile);
  const jar = new T.Group(); X.add(jar, -2.8, 0, -1.3); jar.add(X.cyl(0.36, 0.36, 0.8, "#a16207", { r: 0.25 })); const jc = X.cyl(0.38, 0.38, 0.16, "#111827"); jc.position.y = 0.8; jar.add(jc);
  const jl = cvLabel(X, 0.62, 0.3, 256); jl.mesh.position.set(0, 0.42, 0.365); jar.add(jl.mesh); X.tag(jar, "Хатуу урвалж (анализын цэвэр)");
  const spat = X.box(0.05, 0.02, 0.9, "#cbd5e1", { m: 0.9 }); X.add(spat, -3.1, 0.9, -0.2); spat.rotation.x = 0.4;
  const fl = X.vessel("rbf", { r: 0.5, h: 2.5, color: "#e0f2fe", level: 0, op: 0.55 }); X.add(fl.g, -1.4, 0, 0.4); X.tag(fl.g, "Хэмжүүрийн колбо — шугам хүртэл шингэлнэ");
  const ring = new T.Mesh(new T.TorusGeometry(0.15, 0.007, 6, 28), own(X, "#111827")); ring.rotation.x = Math.PI / 2; ring.position.y = 2.0; fl.g.add(ring);
  const stp = X.cyl(0.11, 0.09, 0.2, "#e2e8f0", { r: 0.5 }); stp.position.y = 2.5; fl.g.add(stp);
  const fll = cvLabel(X, 0.5, 0.22, 256, { bg: "#ffffff" }); fll.mesh.position.set(0, 0.55, 0.52); fl.g.add(fll.mesh);
  const MARK = (2.0 - fl.prof.y0) / (fl.prof.y1 - fl.prof.y0);
  const bot = new T.Group(); X.add(bot, 0.2, 0, -1.6); bot.add(X.bottle({ color: "#78350f", h: 1.2, r: 0.34 })); const bl = cvLabel(X, 0.58, 0.32, 256); bl.mesh.position.set(0, 0.62, 0.345); bot.add(bl.mesh);
  X.tag(bot, "Нөөц уусмалын лонх");
  const pip = new T.Group(); X.add(pip, -0.5, 0.75, -0.7); const ptb = X.cyl(0.03, 0.03, 1.8, gm, { seg: 10 }); ptb.renderOrder = 2; pip.add(ptb);
  const pliq = X.cyl(0.022, 0.022, 1, own(X, "#fde68a", { op: 0.8 })); pliq.position.y = 0.05; pip.add(pliq); const pb = X.sphere(0.1, "#dc2626", { seg: 12 }); pb.position.y = 1.9; pip.add(pb);
  X.tag(pip, "Хуваарьтай пипетк 25 мл (0.05 мл) + резинэн соруул");
  const SX = 1.8, SZ = -0.3, stand = X.stand(4.6); X.add(stand.g, SX, 0, SZ + 0.55); stand.clamp(3.4, 1.05);
  const bur = X.vessel("burette", { r: 0.07, h: 3.4, color: "#e0f2fe", level: 0.96, op: 0.5, marks: 50, every: 10, markLabels: (i) => 50 - i }); X.add(bur.g, SX, 1.25, SZ);
  X.tag(bur.g, `Бюретк 50 мл — урвалж ${CR.toFixed(4)} М`);
  const bk = X.vessel("beaker", { r: 0.42, h: 0.85, color: "#e0f2fe", level: 0.42, op: 0.4 }); X.add(bk.g, SX, 0.22, SZ); X.tag(bk.g, "Дээжийн уусмал");
  const NPR = low ? 70 : 140, prM = own(X, "#f8fafc", { r: 0.9 }), prI = imesh(X, new T.SphereGeometry(1, 6, 4), prM, NPR);
  const vr = rng(23), prP = Array.from({ length: NPR }, () => { const a = vr() * TAU, rr = Math.sqrt(vr()) * 0.32; return [Math.cos(a) * rr, Math.sin(a) * rr, vr()]; }), born = new Float32Array(NPR).fill(-99);
  const bub = X.bubbles({ parent: bk.g, x: 0, z: 0, r: 0.25, y0: 0.08, y1: 0.36, size: 0.025, n: low ? 20 : 40, speed: 0.6 });
  const cyl = X.vessel("cyl", { r: 0.24, h: 2.2, color: "#e0f2fe", level: 0, op: 0.45 }); X.add(cyl.g, 1.9, 0, 0.4); X.tag(cyl.g, "Хэмжүүрийн цилиндр — ареометрийг чөлөөтэй хөвүүлнэ");
  const hyd = X.lathe([[0, 0], [0.09, 0.06], [0.12, 0.3], [0.1, 0.62], [0.035, 0.72], [0.03, 1.6], [0, 1.62]], own(X, "#f8fafc", { op: 0.75, r: 0.2 }), { seg: 20 }); X.add(hyd, 1.9, 0.6, 0.4);
  X.tag(hyd, "Ареометр (0.001 г/мл хуваарь)");
  const mon = X.monitor({ w: 3.4, h: 2.1 }); X.add(mon.g, 4.1, 0, -1.9, -0.35); X.tag(mon.mesh, "Тооцооны станцын дэлгэц — дарж томруулна");
  const wb = X.lathe([[0, 0], [0.28, 0], [0.3, 0.05], [0.3, 0.7], [0.2, 0.85], [0.07, 0.9], [0.07, 0.96]], own(X, "#e2e8f0", { op: 0.85, r: 0.4 }), { seg: 20 }); X.add(wb, -0.3, 0, 1.6);
  X.tag(wb, "Угаагуур лонх (нэрмэл ус)");
  /* ---- харагдац ---- */
  let dM = true, wig = 0, balK = "";
  const lk = {}, once = (n, k, f) => { if (lk[n] !== k) { lk[n] = k; f(); } }; // канвас, өнгийг зөвхөн өөрчлөгдвөл (барих үед кадр бүр биш)
  const lset = (n, l, v) => once(n, String(v), () => l.set(v));
  function look() {
    const t = P.task, s = SOLID[G.prep.i], prep = t === "prep", dil = t === "dil", st = t === "st", conv = t === "conv";
    pile.visible = (prep && mw > 0) || st; const pc = prep && s[5] !== "#e0f2fe" ? s[5] : "#f8fafc"; once("pc", pc, () => pileM.color.copy(X.col(pc)));
    const pm = prep ? mw : st ? G.st.m : 0, pr = 0.05 + 0.11 * Math.cbrt(Math.max(0, pm)); pile.scale.set(pr, pr * 0.8, pr);
    jar.visible = prep || st; lset("j", jl, prep ? [s[0], "ч.д.а."] : [RX[G.st.i].s, "дээж"]);
    fl.g.visible = prep || dil; lset("f", fll, `${prep ? G.prep.V : G.dil.V} мл`); fl.setLevel(made ? MARK : dil && water ? MARK * 0.35 : 0);
    const fc = prep && made ? mixHex("#e0f2fe", s[5], clamp(G.prep.C * 6, 0.25, 0.9)) : "#e0f2fe"; once("fc", fc, () => fl.setColor(fc, 0.55));
    bot.visible = dil || conv; const cc = dil ? CONC[G.dil.i] : GIV[G.conv.i]; lset("b", bl, [`${cc[0]} ${cc[1]}%`, dil ? `ρ ${cc[2]} г/мл` : "ρ — ?"]);
    pip.visible = dil; pliq.scale.y = Math.max(0.001, Math.min(1, v1 / 25) * 1.6); pliq.visible = v1 > 0.001 && !made;
    stand.g.visible = bur.g.visible = bk.g.visible = prI.visible = st; bur.setLevel(0.96 - 0.94 * Math.min(1, Vadd / 50));
    if (st) { const r = RX[G.st.i], bc = r.gas ? "#e0f2fe" : mixHex("#e0f2fe", r.col, 0.12 * Math.min(1, Vadd / Veq()));
      once("pr", r.col, () => prM.color.copy(X.col(r.col))); once("bc", bc, () => bk.setColor(bc, 0.42)); }
    cyl.g.visible = (prep && made) || conv; cyl.setLevel(rho ? 0.85 : 0); const yc = conv ? "#f1f5f9" : fc; once("yc", yc, () => cyl.setColor(yc, 0.5));
    hyd.visible = cyl.g.visible && rho; hyd.position.y = 0.55 + (rhoOf() - 1.0) * 2.2;
    dM = true;
  }
  function drawBal() { const k = `${(P.task === "prep" ? mw : P.task === "st" ? G.st.m : 0).toFixed(3)} г`; if (k !== balK) { balK = k; bal.scr.set([k]); } }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, t = TASK(), i0 = curStep(), k = P.task;
    c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    txt(c, "Тооцооны станц", 36, 44, { f: F(30, 800), c: "#93c5fd" }); txt(c, t.title, W - 36, 44, { f: F(28, 800), a: "right", c: "#fde68a" });
    txt(c, t.plain, 36, 92, { f: F(22, 600), c: "#cbd5e1" });
    t.steps.forEach((s, i) => { const z = SS[i] || {}, y = 150 + i * 58, done = z.ok || z.shown;
      txt(c, `${i + 1}. ${s.q}`, 36, y, { f: F(27, 700), c: i === i0 ? "#ffffff" : "#cbd5e1" });
      txt(c, done ? `${sg(z.v, 4)} ${s.u}  ${z.shown ? "(харсан)" : z.tries ? "✓ (засаж)" : "✓"}` : i === i0 ? "?" : "…", W - 36, y, { f: F(27, 800), a: "right",
        c: done ? (z.shown ? "#fbbf24" : "#4ade80") : "#64748b" }); });
    const y = 150 + t.steps.length * 58 + 16;
    const ph = k === "prep" ? `Жин ${mw.toFixed(3)} г · колбо ${made ? "шугам хүртэл ✓" : "бэлтгээгүй"} · ρ ${rho ? rhoOf().toFixed(3) + " г/мл" : "—"}`
      : k === "dil" ? `Колбонд ус ${water ? "✓" : "—"} · пипетк ${v1.toFixed(2)} мл · ${made ? "шугам хүртэл ✓" : "бэлтгээгүй"}${acidF ? " · ⚠ хүчил рүү ус!" : ""}`
      : k === "conv" ? `ρ ${rho ? rhoOf().toFixed(3) + " г/мл (ареометр)" : "— (хэмжээгүй)"}`
      : `Бюретк ${Vadd.toFixed(2)} мл · сорил ${tests} · ${tOk ? "бүрэн ✓" : "бүрэн эсэх нь тодорхойгүй"}${filt ? ` · гарц ${nf(yld * 100, 1)}%` : ""}`;
    line(c, 36, y - 20, W - 36, y - 20, "#334155", 2); txt(c, ph, 36, y + 14, { f: F(24, 700), c: "#a7f3d0" }); mon.refresh();
  }
  /* ---- UI (алхамтай тооцоо) ---- */
  let uiBox = null;
  function renderUI() {
    const t = TASK(), i = curStep(), s = t.steps[i];
    const li = t.steps.map((q, k) => { const z = SS[k] || {}, m = z.shown ? "👁" : z.ok ? "✓" : k === i ? "▶" : "○", col = z.shown ? "#b45309" : z.ok ? "#047857" : k === i ? "#1e3a8a" : "#64748b";
      return `<li style="color:${col}"><b>${m}</b> ${esc(q.q)}${z.ok || z.shown ? ` = <b>${esc(sg(z.v, 4))}</b> ${esc(q.u)}${z.tries && z.ok ? " <small>(засаж)</small>" : ""}` : ""}</li>`; }).join("");
    let act;
    if (s) { const nd = s.need ? s.need() : "";
      act = nd ? `<p style="margin:0;color:#b45309;font-weight:700">⏳ ${esc(nd)}</p>` :
        `<label style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-weight:700">${esc(s.q)} = <input data-u="in" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" ` +
        `aria-label="${esc(s.q)}, ${esc(s.u)}" style="width:128px;font:700 14px ui-monospace,Menlo,Consolas,monospace;padding:7px 8px;border:1px solid #94a3b8;border-radius:8px"> ${esc(s.u)}</label>` +
        `<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="lab-btn pri" data-u="ok">Шалгах</button><button type="button" class="lab-btn" data-u="hint">Томьёо</button>` +
        `<button type="button" class="lab-btn ghost" data-u="show">Хариуг харах</button></div>${hintOn === i ? `<p style="margin:0;color:#334155">💡 ${s.h}</p>` : ""}`;
    } else act = `<p style="margin:0;color:#047857;font-weight:700">Бүх алхам дууслаа — «Дүгнэлт» дарна уу.</p>`;
    uiBox = X.ui(`<div style="display:grid;gap:8px"><div style="font-weight:800">🧮 ${esc(t.title)}</div><div style="color:#334155">${t.given}</div>` +
      `<ol style="margin:0;padding-left:4px;list-style:none;display:grid;gap:3px">${li}</ol>${act}</div>`);
    const q = (k) => uiBox.querySelector(`[data-u="${k}"]`), inp = q("in");
    q("ok")?.addEventListener("click", check); q("hint")?.addEventListener("click", () => { hintOn = curStep(); renderUI(); X.sync(); });
    q("show")?.addEventListener("click", show); inp?.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); check(); } });
    if (focusNext && inp) { focusNext = false; inp.focus({ preventScroll: true }); }
  }
  function progress() { const t = TASK(), n = t.steps.filter((_, i) => SS[i]?.ok || SS[i]?.shown).length; if (n >= 1) X.step(0); if (n >= 3) X.step(1); if (n >= t.steps.length) X.step(4); }
  function check() {
    const t = TASK(), i = curStep(), s = t.steps[i]; if (!s || (s.need && s.need())) return;
    const v = parseNum(uiBox?.querySelector('[data-u="in"]')?.value);
    if (!Number.isFinite(v)) return X.note("Тоон хариу оруулна уу (жишээ нь 0.125 эсвэл 2.5e-3)", true);
    const z = SS[i] || (SS[i] = { ok: false, tries: 0, shown: false, v: null });
    const ok = s.abs != null ? Math.abs(v - s.a) <= s.abs : near(v, s.a, s.tol);
    if (ok) { z.ok = true; z.v = v; hintOn = -1; focusNext = true; X.note(`✓ Зөв: ${sg(v, 4)} ${s.u}`); }
    else { z.tries++; const alt = (s.alt || []).find(([a]) => near(v, a, Math.max(0.006, s.tol * 1.5))), r = v / s.a;
      const why = alt ? alt[1] : Math.abs(r / 1000 - 1) < 0.01 || Math.abs(r * 1000 - 1) < 0.01 ? "нэгжээ шалгана уу (мл ↔ л, г ↔ мг)" : "томьёо, нэгжээ дахин шалгана уу";
      X.note(`✗ Буруу (${z.tries}-р оролдлого) — ${why}`, true); }
    progress(); renderUI(); dM = true; X.sync();
  }
  function show() { const t = TASK(), i = curStep(), s = t.steps[i]; if (!s || (s.need && s.need())) return;
    SS[i] = { ok: false, tries: SS[i]?.tries || 0, shown: true, v: s.a }; hintOn = -1; X.note(`Хариу: ${sg(s.a, 4)} ${s.u} (оноо тооцохгүй)`); progress(); renderUI(); dM = true; X.sync(); }
  function physCrit() {
    const k = P.task;
    if (k === "dil") { const V1 = TASK().V1; // пипеткийн хуваарь 0.05 мл тул бага V₁-д хүлцэл ±0.03 мл-ээс багагүй
      return [["Эхлээд ус, дараа нь хүчил (аюулгүй журам)", 10, made && water && !acidF], ["V₁-ийг ±1%-д (≥ ±0.03 мл) авсан", 15, made && Math.abs(v1 - V1) <= Math.max(0.01 * V1, 0.03)],
        ["Шугам хүртэл шингэлсэн", 5, made]]; }
    if (k === "conv") return [["Нягтыг ареометрээр хэмжсэн", 10, rho]];
    if (k === "st") { const ve = Veq(); return [["Сорил дуслаар бүрэн тунадасжилтыг шалгасан", 10, tOk], ["Урвалжийн илүүдэл 0–10%", 15, filt && Vadd >= ve && Vadd <= ve * 1.1], ["Урвалыг дуусгаж шүүсэн", 5, filt]]; }
    return [["Жинлэлт ±0.5%", 15, made && near(mw, TASK().m, 0.005)], ["Колбонд шугам хүртэл шингэлсэн", 5, made], ["Уусмалын нягтыг хэмжсэн", 10, rho]];
  }
  function verdict() {
    const t = TASK(), C = physCrit(), pm = C.reduce((a, c) => a + c[1], 0), per = (100 - pm) / t.steps.length;
    let sp = 0; t.steps.forEach((_, i) => { const z = SS[i]; if (z?.ok) sp += per * (z.tries ? 0.6 : 1); });
    const sc = Math.round(sp + C.reduce((a, c) => a + (c[2] ? c[1] : 0), 0));
    const rows = t.steps.map((s, i) => { const z = SS[i] || {};
      return `<tr><td>${i + 1}. ${esc(s.q)}</td><td>${z.ok ? "✓" + (z.tries ? " (засаж)" : "") : z.shown ? "харсан" : "✗"}</td><td>${esc(sg(s.a, 4))} ${esc(s.u)}</td></tr>`; }).join("");
    X.result(`<b>Тооцооны станц — ${sc}/100</b> (${esc(t.title)})<br>Алхмууд: ${nf(sp, 0)}/${nf(100 - pm, 0)} оноо (эхний оролдлогоор бүтэн, засаж 60%, харсан 0)` +
      `<table><thead><tr><th>Алхам</th><th>Дүн</th><th>Зөв хариу</th></tr></thead><tbody>${rows}</tbody></table><ul>${crit(C)}</ul>` +
      `<small>Молийн масс, өтгөн уусмалын нягт — стандарт хүснэгтийн утга; бэлтгэсэн уусмалын нягт — сургалтын (шугаман) ойролцоолол.</small>`);
    X.step(5); return sc;
  }
  function addV(d) { Vadd = clamp(Vadd + d, 0, 50); }
  function labels() { const t = P.task, n = { prep: ["Халбагаар нэмэх (дарж байх)", "Бага зэрэг нэмэх", "Бага зэрэг авах", "Колбонд шилжүүлж, шугам хүртэл"],
    dil: ["Пипеткээр соруулах (дарж байх)", "+0.05 мл", "−0.05 мл", "Хүчлийг колбонд хийж, шугам хүртэл"], conv: ["Нэмэх (дарж байх)", "Бага зэрэг нэмэх", "Бага зэрэг хасах", "Колбо (шаардлагагүй)"],
    st: ["Бюреткээс нэмэх (дарж байх)", "Дусал дуслаар", "Бага зэрэг хасах", "Урвалыг дуусгаж шүүх"] }[t] || [];
    ["add", "tap", "rem", "mk"].forEach((k, i) => X.act(k, { n: n[i], disabled: t === "conv" })); X.act("water", { disabled: t !== "dil" }); X.act("rho", { disabled: t !== "prep" && t !== "conv" });
    X.act("test", { disabled: t !== "st" }); X.act("rem", { disabled: t === "conv" || t === "st" }); }
  function resetTask() { mw = 0; made = false; rho = false; water = false; acidF = false; v1 = 0; Vadd = 0; tests = 0; tOk = false; filt = false; yld = 0; SS = []; hintOn = -1; holding = false;
    born.fill(-99); look(); renderUI(); }
  const g5 = gate(5);
  return {
    title: "Концентраци тооцоолох: моляр, моляль, ω, ppm, N — алхамтай станц",
    goal: "Уусмалын концентрацийг <b>моляр (моль/л)</b>, <b>моляль (моль/кг)</b>, <b>массын хувь ω</b>, <b>ppm</b>, <b>эквивалентын (н)</b>, <b>мольн хувь</b> хэлбэрт " +
      "хооронд нь хувиргах; <b>нягтыг</b> ашиглах; хатуу бодисоор (кристалл устай) болон өтгөн хүчлийг шингэлж уусмал <b>бодитоор бэлтгэх</b>; " +
      "<b>стехиометрийн</b> тооцоогоор урвалжийн эзлэхүүн, бүтээгдэхүүний массыг олох — алхам бүрийг станц шалгана.",
    kit: ["Аналитик жинлүүр (0.001 г), жигнэх хөлөг, халбага", "Хэмжүүрийн колбо 100/250/500 мл, хуваарьтай пипетк 25 мл", "Бюретк 50 мл, химийн аяга, штатив",
      "Ареометр (0.001 г/мл), хэмжүүрийн цилиндр", "Хатуу урвалж: CuSO₄·5H₂O, NaCl, KMnO₄, Na₂CO₃, H₂C₂O₄·2H₂O, K₂Cr₂O₇, FeSO₄·7H₂O",
      "Өтгөн HCl 37%, H₂SO₄ 96%, HNO₃ 65%, NH₃ 25%, CH₃COOH 99.8%", "Урвалж 0.1000 М: AgNO₃, BaCl₂, NaOH, HCl"],
    theory: "<p><b>Моляр</b> C = n/V (моль/л) · <b>моляль</b> b = n/m<sub>уусгагч</sub> (моль/кг, температураас хамаарахгүй) · <b>массын хувь</b> ω = m<sub>бодис</sub>/m<sub>уусмал</sub>·100% · " +
      "<b>ppm</b> = ω·10⁴ (мг/кг; шингэн усан уусмалд ≈ мг/л) · <b>мольн хувь</b> χ = n<sub>i</sub>/Σn.</p>" +
      "<p><b>Эквивалентын концентраци</b> N = z·C (экв/л, «н»): z — нэг молекулын өгөх/авах H⁺, OH⁻-ийн тоо эсвэл исэлдэн ангижрахад шилжих электрон " +
      "(H₂SO₄ — 2, Na₂CO₃ — 2, KMnO₄ (хүчиллэг) — 5, K₂Cr₂O₇ — 6).</p>" +
      "<p><b>Нягтаар хувиргах</b>: C = 10·ω·ρ/M (ω — %, ρ — г/мл). <b>Шингэлэх</b>: C₁V₁ = C₂V₂. <b>Кристалл ус</b>: CuSO₄·5H₂O-ийн 249.69 г-д 159.61 г CuSO₄ байна — " +
      "ω-д усгүй давсны массыг авна.</p><p><b>Стехиометр</b>: n<sub>урвалж</sub> = (коэффициентын харьцаа)·n<sub>дээж</sub>; V = n/C; хий — 22.414 л/моль (0 °C, 101.3 кПа).</p>",
    safety: "<b>Хүчлийг усанд</b> хийнэ — хэзээ ч эсрэгээр биш (H₂SO₄ шингэлэхэд их дулаан ялгарч цацна). Өтгөн хүчил, аммиакийг <b>татах шүүгээнд</b>, хамгаалах шил, бээлийтэй " +
      "хэрэглэнэ; пипеткийг амаар соруулахгүй — резинэн соруул. K₂Cr₂O₇ хорт, хорт хавдар үүсгэгч; KMnO₄ хүчтэй исэлдүүлэгч. AgNO₃ арьсыг харлуулна. Хаягдлыг ангилж цуглуулна.",
    steps: ["Даалгавар сонгож өгөгдлийг унших (алхам бүрийн хариуг станц шалгана)", "Томьёогоор тооцож, хариуг нэгжтэй нь оруулах", "Жинлэх / пипеткээр авах / бюреткээр нэмэх — бодитоор гүйцэтгэх",
      "Нягтыг ареометрээр хэмжиж, нягт шаардах хувиргалтыг хийх", "Бүх алхмыг дуусгах (бодит концентраци, илүүдэл)", "«Дүгнэлт» — оноо, зөв хариутай харьцуулах"],
    params: [{ k: "task", n: "Даалгавар", opts: [["prep", "1 · Хатуу бодисоор уусмал бэлтгэх"], ["dil", "2 · Өтгөн хүчлийг шингэлэх (н)"], ["conv", "3 · Нэгж хувиргах (нягтаар)"], ["st",
      "4 · Стехиометр (тунадас/хий)"]], v: "prep" }],
    actions: [{ k: "add", n: "Нэмэх (дарж байх)", icon: "drop", hold: true }, { k: "tap", n: "Бага зэрэг нэмэх", icon: "plus" }, { k: "rem", n: "Бага зэрэг хасах", icon: "minus" },
      { k: "water", n: "Колбонд ус хийх (⅓)", icon: "drop" }, { k: "mk", n: "Колбонд шилжүүлж, шугам хүртэл", icon: "flask", pri: true }, { k: "rho", n: "Нягт хэмжих (ареометр)", icon: "eye" },
      { k: "test", n: "Сорил дусал", icon: "eye" }, { k: "new", n: "Шинэ даалгавар", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: null,
    cols: ["Үйлдэл", "Хэмжигдэхүүн", "Утга", "Нэгж"],
    view: nar ? { pos: [0.2, 6.4, 15.6], target: [0.1, 1.2, -0.3] } : { pos: [0.3, 5.4, 12.4], target: [0.2, 1.2, -0.4] },
    reset() { seedInit(newSeed()); R.set(sd ^ 0x2545F491); resetTask(); labels(); X.result(null); },
    onParam(k) { if (k === "task") { resetTask(); labels(); X.note("Даалгавар солигдлоо — алхмууд эхнээс"); } },
    onAction(k, down) {
      const t = P.task;
      if (k === "add") { if (down === true) { holding = t !== "conv"; if (!holding) X.note("Энэ даалгаварт нэмэх үйлдэл байхгүй"); } else if (down === false) holding = false; return; }
      if (k === "tap" || k === "rem") { const s1 = k === "tap" ? 1 : -1;
        if (t === "prep") { if (made) return X.note("Уусмал бэлтгэгдсэн — «Шинэ даалгавар»", true); mw = Math.max(0, mw + s1 * (0.008 + 0.02 * R())); }
        else if (t === "dil") { if (made) return X.note("Уусмал бэлтгэгдсэн", true); v1 = clamp(v1 + s1 * 0.05, 0, 25); }
        else if (t === "st") { if (s1 < 0) return X.note("Нэмсэн урвалжийг буцааж авах боломжгүй", true); if (filt) return X.note("Урвал дууссан", true); addV(0.05 + 0.1 * R()); }
        else return X.note("Энэ даалгаварт жинлэх зүйлгүй — нягтыг хэмжинэ үү");
        look(); return; }
      if (k === "water") { if (t !== "dil") return X.note("Колбонд ус хийх нь 2-р даалгаварт"); if (made) return; water = true; X.note("Колбонд ⅓ орчим нэрмэл ус хийв — одоо хүчлийг нэмж болно"); look(); return; }
      if (k === "mk") {
        if (t === "prep") { if (made) return X.note("Колбо бэлэн"); if (mw < 0.001) return X.note("Эхлээд бодисоо жинлэнэ үү", true);
          made = true; X.step(2); X.row(["Жинлэх", "m", +mw.toFixed(3), "г"]); X.note(`${mw.toFixed(3)} г-ийг колбонд угааж шилжүүлэн, ${G.prep.V} мл шугам хүртэл шингэлэв`); }
        else if (t === "dil") { if (made) return X.note("Колбо бэлэн"); if (v1 < 0.05) return X.note("Эхлээд пипеткээр хүчил авна уу", true);
          acidF = !water; made = true; X.step(2); X.row(["Пипетк", "V₁", +v1.toFixed(2), "мл"]);
          X.note(acidF ? "⚠ Хоосон колбонд хүчил хийгээд ус нэмэв — дулаан ялгарч цацах аюултай! Эхлээд ус хийх ёстой." : `${v1.toFixed(2)} мл хүчлийг усанд хийж, шугам хүртэл шингэлэв`, acidF); }
        else if (t === "st") { if (filt) return X.note("Урвал дууссан"); if (!tOk) return X.note("Эхлээд сорил дуслаар урвал бүрэн эсэхийг шалгана уу", true);
          filt = true; yld = 0.985 + 0.01 * R(); X.step(2); X.row(["Бюретк", "V нэмсэн", +Vadd.toFixed(2), "мл"]); X.row(["Шүүх, хатаах", "Гарц", r2(yld * 100), "%"]);
          X.note(RX[G.st.i].gas ? "Урвал дуусав — CO₂ бүрэн ялгарсан" : `Тунадсыг шүүж, угааж, хатааж жинлэв — гарц ${nf(yld * 100, 1)}%`); }
        else return X.note("Энэ даалгаварт колбо хэрэггүй — нягт хэмжинэ үү");
        look(); renderUI(); return; }
      if (k === "rho") { if (t === "prep" && !made) return X.note("Эхлээд уусмалаа бэлтгэнэ үү", true); if (t !== "prep" && t !== "conv") return X.note("Нягт 1, 3-р даалгаварт хэрэгтэй");
        rho = true; X.step(3); X.row(["Ареометр", "ρ (20 °C)", rhoOf(), "г/мл"]); X.note(`Ареометрийн заалт ρ = ${rhoOf().toFixed(3)} г/мл`); look(); renderUI(); return; }
      if (k === "test") { if (t !== "st") return X.note("Сорил дусал 4-р даалгаварт"); if (Vadd <= 0) return X.note("Эхлээд урвалж нэмнэ үү", true);
        tests++; X.drop([SX, 1.4, SZ], 0.6, "#e0f2fe"); tOk = Vadd >= Veq();
        X.note(tOk ? "Тунгалаг хэсэгт дусал нэмэхэд шинэ тунадас/хий үүссэнгүй — урвал бүрэн" : "Шинэ тунадас/бөмбөлөг үүслээ — урвалж дутуу байна", !tOk); look(); return; }
      if (k === "new") { seedInit(newSeed()); resetTask(); labels(); X.note("Шинэ даалгавар (шинэ өгөгдөл)"); return; }
      if (k === "chk") verdict();
    },
    tick(dt, tt) {
      dt = clamp(fin(dt), 0, 0.05); const t = P.task;
      if (holding) { if (t === "prep" && !made) mw += dt * 0.6; else if (t === "dil" && !made) v1 = Math.min(25, v1 + dt * 2); else if (t === "st" && !filt) addV(dt * 4); wig += dt; look(); }
      spat.position.y = 0.9 + (holding && t === "prep" ? 0.06 * Math.sin(wig * 14) : 0);
      if (t === "st") { const r = RX[G.st.i], n = Math.round(NPR * Math.min(1, Vadd / Veq())), now = fin(tt);
        for (let i = 0; i < NPR; i++) { if (r.gas || i >= n) { hide(prI, i); continue; } if (born[i] < -98) born[i] = now; const a = clamp((now - born[i]) / 1.6, 0, 1), p = prP[i];
          put(prI, i, SX + p[0], 0.22 + lerp(0.36, 0.06 + p[2] * 0.05, a), SZ + p[1], 0.02, 0.012, 0.02); }
        U(prI); bub.set(r.gas && holding && Vadd < Veq() ? 0.8 : 0); }
      if (g5(dt)) { drawBal(); if (dM) { dM = false; drawMon(); } }
    },
    read() {
      const t = TASK(), k = P.task, i = curStep();
      const ph = k === "prep" ? ["Жин", mw.toFixed(3), "г"] : k === "dil" ? ["Пипетк", v1.toFixed(2), "мл"] : k === "st" ? ["Нэмсэн урвалж", Vadd.toFixed(2), "мл"] : ["Нягт", rho ? rhoOf().toFixed(3) : "—", "г/мл"];
      return [["Даалгавар", t.title], ["Алхам", `${Math.min(i + 1, t.steps.length)}/${t.steps.length}${i >= t.steps.length ? " ✓" : ""}`], ph,
        ["Эхний оролдлогоор зөв", String(t.steps.filter((_, j) => SS[j]?.ok && !SS[j]?.tries).length)], ["Нягт (ареометр)", rho ? rhoOf().toFixed(3) : "—", "г/мл"]];
    },
    busy: () => holding,
    snap: () => ({ sd, rs: R.get(), mw, made, rho, water, acidF, v1, Vadd, tests, tOk, filt, yld, SS, hint: hintOn }),
    load(s) {
      if (!isObj(s)) return;
      seedInit(int(s.sd, 1, 4294967295, sd)); R.set(int(s.rs, 0, 4294967295, 1));
      mw = num(s.mw, 0, 500, 0); made = !!s.made; rho = !!s.rho; water = !!s.water; acidF = !!s.acidF; v1 = num(s.v1, 0, 25, 0); Vadd = num(s.Vadd, 0, 50, 0);
      tests = int(s.tests, 0, 999, 0); tOk = !!s.tOk; filt = !!s.filt; yld = num(s.yld, 0, 1.2, 0); hintOn = int(s.hint, -1, 9, -1); holding = false;
      SS = arr(s.SS, 8).map((z) => (isObj(z) ? { ok: !!z.ok, tries: int(z.tries, 0, 99, 0), shown: !!z.shown, v: z.v == null ? null : num(z.v, -1e9, 1e9, 0) } : null));
      born.fill(-99); labels(); look(); renderUI();
    },
    dispose() {},
  };
};

/* ======================= err — шинжилгээний алдаа: бай, Q-сорил, итгэх завсар, тодорхойгүй байдал ======================= */
M.err = (X) => {
  const P = X.p, MA = 204.22, PA = 0.9995, MB = 126.07, NMAX = 10, VT = 24.5, RB = 1.4;
  const QC = [0, 0, 0, 0.970, 0.829, 0.710, 0.625, 0.568, 0.526, 0.493, 0.466]; // Диксоны Q (95 %), n = 3..10
  const TT = [0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262]; // Стьюдентийн t (95 %, хоёр талт), df = 1..9
  const HS = ["rand", "diag", "a", "b", "bub"];
  const DXN = { rand: "зөвхөн санамсаргүй алдаа", diag: "хоёр аргад нийтлэг систем алдаа", a: "зөвхөн А аргын систем алдаа", b: "зөвхөн Б аргын систем алдаа",
    mix: "хэд хэдэн систем алдаа хамт (нийтлэг + нэг арга, эсвэл А ба Б)" };
  const HSN = { rand: "санамсаргүй алдаа л (туршлагатай лаборант)", diag: "төгсгөлийн цэгийг хэтрүүлсэн (тод ягаан) + NaOH CO₂ шингээсэн", a: "KHP-г хатаагаагүй (чийгтэй)",
    b: "оксалийн хүчил кристалл усаа алдсан", bub: "бюреткийн хошуунд агаарын бөмбөлөг — гажсан утга (бүдүүлэг алдаа)" };
  /* ---- төлөв ---- */
  let sd = 1, Ct = 0.1, hs = 0, runs = [], qlog = [], unc = false, mc = null, anim = 0, dB = true;
  const R = rng(1);
  function seedInit(s) { sd = (s >>> 0) || 1; const r0 = rng(sd ^ 0x27d4eb2f); Ct = Math.round((0.095 + 0.01 * r0()) * 1e4) / 1e4; hs = Math.floor(r0() * HS.length) % HS.length; }
  function eff() {
    if (P.who === "x") { const h = HS[hs]; return { endB: h === "diag" ? 0.08 : 0.01, readB: 0, cal: false, wetA: h === "a", effB: h === "b", co2: h === "diag", bub: h === "bub", sR: 0.015, sE: 0.02 }; }
    return { endB: P.end === "dark" ? 0.08 : 0.01, readB: P.read === "above" ? -0.04 : P.read === "below" ? 0.04 : 0, cal: !!P.cal, wetA: !!P.wetA, effB: !!P.effB, co2: !!P.co2, bub: !!P.bub,
      sR: P.skill === "nov" ? 0.03 : 0.01, sE: P.skill === "nov" ? 0.05 : 0.015 };
  }
  // үнэн хариу — идэвхтэй систем алдааны эх үүсвэрээс шууд (хэмжээний босгогүй): нийтлэг — тод ягаан төгсгөл, бюреткийг дээрээс/доороос уншсан,
  // жингийн калибровк, NaOH-ийн CO₂; зөвхөн А — чийгтэй KHP; зөвхөн Б — кристалл усаа алдсан оксалийн хүчил; бөмбөлөг — бүдүүлэг (санамсаргүй) алдаа
  function truth() {
    const e = eff(), c = e.endB > 0.05 || e.readB !== 0 || e.cal || e.co2, a = e.wetA, b = e.effB;
    if (!a && !b) return c ? "diag" : "rand";
    return !c && a !== b ? (a ? "a" : "b") : "mix";
  }
  function titrate() {
    const e = eff(), Ce = Ct * (e.co2 ? 0.995 : 1), mA = 0.44 + 0.12 * R(), mB = 0.145 + 0.03 * R();
    const VtA = mA * PA * (e.wetA ? 0.994 : 1) / MA / Ce * 1000, VtB = 2 * mB / (e.effB ? MB * 0.99 : MB) / Ce * 1000, bA = e.bub && R() < 0.22, bB = e.bub && R() < 0.22;
    const V = (Vt, b) => r2(Vt + e.endB + e.readB + R.g() * e.sE + R.g() * e.sR * Math.SQRT2 + (b ? 0.3 + 0.3 * R() : 0)), k = e.cal ? 1.003 : 1;
    return { mA: r4(mA * k + R.g() * 0.00014), VA: V(VtA, bA), mB: r4(mB * k + R.g() * 0.00014), VB: V(VtB, bB), bA, bB, xA: false, xB: false };
  }
  const CA = (r) => r.mA * PA / MA / r.VA * 1000, CB = (r) => 2 * r.mB / MB / r.VB * 1000;
  const vals = (k) => runs.filter((r) => !(k === "A" ? r.xA : r.xB)).map(k === "A" ? CA : CB);
  function stats(v) {
    const n = v.length; if (!n) return null; const m = v.reduce((a, b) => a + b, 0) / n, s = n > 1 ? Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)) : NaN;
    const t = n > 1 ? TT[Math.min(n - 1, 9)] : NaN, ci = t * s / Math.sqrt(n), tc = Math.abs(m - Ct) / (s / Math.sqrt(n));
    return { n, m, s, rsd: s / m * 100, ci, bias: (m / Ct - 1) * 100, tc, t, sig: tc > t };
  }
  function qOne(k, apply) {
    const xk = k === "A" ? "xA" : "xB", f = k === "A" ? CA : CB, live = runs.map((r, i) => ({ i, v: f(r) })).filter((o) => !runs[o.i][xk]).sort((a, b) => a.v - b.v), n = live.length;
    if (n < 3) return { k, n, Q: NaN, Qc: NaN, rej: false };
    const rg = live[n - 1].v - live[0].v; if (!(rg > 0)) return { k, n, Q: 0, Qc: QC[Math.min(n, 10)], rej: false };
    const qL = (live[1].v - live[0].v) / rg, qH = (live[n - 1].v - live[n - 2].v) / rg, sus = qH >= qL ? live[n - 1] : live[0], Q = Math.max(qL, qH), Qc = QC[Math.min(n, 10)], rej = Q > Qc;
    if (rej && apply) runs[sus.i][xk] = true; return { k, n, Q, Qc, rej, v: sus.v };
  }
  function budget() {
    const e = eff(), a = stats(vals("A")), rep = a && a.n > 1 ? a.s / Math.sqrt(a.n) / a.m * 100 : NaN;
    const L = [["m", "Жин (2 жинлэлт, 0.1 мг)", 0.0001 * Math.SQRT2 / 0.5 * 100], ["P", "KHP-ийн цэвэршил ±0.05%", 0.05 / Math.sqrt(3) / 99.95 * 100],
      ["M", "Молийн масс", 0.0038 / Math.sqrt(3) / MA * 100], ["Vхүл", "Бюреткийн хүлцэл ±0.05 мл", 0.05 / Math.sqrt(6) / VT * 100],
      ["Унш", "Уншилт (2 удаа)", e.sR * Math.SQRT2 / VT * 100], ["Төгс", "Төгсгөлийн цэг", e.sE / VT * 100], ["T", "Температур ±3 °C", VT * 2.1e-4 * 3 / Math.sqrt(3) / VT * 100]];
    const uc = Math.sqrt(L.reduce((s, x) => s + x[2] ** 2, 0)), mean = a ? a.m : Ct;
    return { L, uc, U: 2 * uc, Uabs: 2 * uc / 100 * mean, rep };
  }
  function monte() {
    const e = eff(), N = LOW() ? 1000 : 2000, out = new Float64Array(N); let sm = 0;
    for (let i = 0; i < N; i++) { const m = 0.5 + R.g() * 0.0001 * Math.SQRT2, Pu = PA + (R() - 0.5) * 0.001, Mm = MA + (R() - 0.5) * 0.0076;
      const V = VT + (R() + R() - 1) * 0.05 + R.g() * e.sR * Math.SQRT2 + R.g() * e.sE + (R() - 0.5) * 6 * 2.1e-4 * VT; out[i] = m * Pu / Mm / V * 1000; sm += out[i]; }
    const m = sm / N; let ss = 0; for (let i = 0; i < N; i++) ss += (out[i] - m) ** 2; const s = Math.sqrt(ss / (N - 1)), h = new Array(16).fill(0), lo = m - 4 * s, w = 8 * s / 16;
    for (let i = 0; i < N; i++) { const b = Math.floor((out[i] - lo) / w); if (b >= 0 && b < 16) h[b]++; }
    mc = { n: N, m, s, rel: s / m * 100, h, lo, w };
  }
  /* ---- 3D ---- */
  const nar = X.size().w < 600, gm = X.glass();
  const BXr = -2.2, BZr = -0.3, stand = X.stand(5.0); X.add(stand.g, BXr, 0, BZr + 0.55); stand.clamp(4.2, 1.05);
  const bur = X.vessel("burette", { r: 0.075, h: 3.6, color: "#f8fafc", level: 0.95, op: 0.5, marks: 50, every: 10, markLabels: (i) => 50 - i }); X.add(bur.g, BXr, 1.3, BZr);
  X.tag(bur.g, "Бюретк 50 мл, A анги (±0.05 мл) — NaOH ≈ 0.1 М");
  const fk = X.vessel("flask", { r: 0.42, h: 1.0, color: "#f8fafc", op: 0.35, level: 0.25 }); X.add(fk.g, BXr, 0.22, BZr); X.tag(fk.g, "Колбо: стандарт бодис + фенолфталейн");
  const drop = X.sphere(0.035, "#f8fafc", { seg: 8 }); drop.scale.y = 1.4; X.add(drop, BXr, 1.2, BZr); drop.visible = false;
  const bal = X.device({ w: 1.8, h: 0.5, d: 1.8, screen: { w: 1.0, h: 0.28, y: 0.27, px: 256 }, color: "#f1f5f9" }); X.add(bal.g, -4.7, 0, 0.5, 0.2); X.tag(bal.g, "Аналитик жинлүүр (0.1 мг)");
  const pan = X.cyl(0.45, 0.45, 0.03, "#cbd5e1", { m: 0.85 }); pan.position.y = 0.5; bal.g.add(pan);
  const jars = [["KHP", "А"], ["H₂C₂O₄·2H₂O", "Б"], ["NaOH ≈0.1 М", ""]].map(([n, s], i) => { const g = new T.Group(); X.add(g, -4.6 + i * 0.85, 0, -1.7);
    g.add(i < 2 ? X.cyl(0.3, 0.3, 0.7, "#a16207", { r: 0.25 }) : X.bottle({ color: "#e2e8f0", h: 1.2, r: 0.34, amber: false })); const l = cvLabel(X, 0.52, 0.26, 256); l.mesh.position.set(0, 0.38, i < 2 ? 0.305 : 0.345);
    g.add(l.mesh); l.set(s ? [n, `стандарт ${s}`] : [n, "стандартчлах"]); X.tag(g,
      i === 0 ? "А: калийн гидрофталат KHC₈H₄O₄ (M = 204.22, 99.95%)" : i === 1 ? "Б: оксалийн хүчил H₂C₂O₄·2H₂O (M = 126.07)" : "Стандартчлах NaOH уусмал"); return g; });
  // бай
  const TXb = 2.7, TYb = 2.15, TZb = -1.2, board = new T.Group(); X.add(board, TXb, TYb, TZb, -0.18);
  const back = X.cyl(RB + 0.08, RB + 0.08, 0.08, "#334155", { r: 0.6, seg: 48 }); back.rotation.x = Math.PI / 2; back.position.z = -0.08; board.add(back);
  const [tcv, tc] = canvas(512, 512), ttex = ctex(tcv), face = new T.Mesh(new T.CircleGeometry(RB, 64), new T.MeshStandardMaterial({ map: ttex, roughness: 0.8 })); face.position.z = 0.002; board.add(face);
  face.userData.zoom = tcv; X.tag(face, "Бай: төв — лавлах утга; хэвтээ — А аргын, босоо — Б аргын харьцангуй алдаа (%) — дарж томруулна");
  for (const s of [-1, 1]) { const lg = X.cyl(0.04, 0.05, TYb + 0.2, "#475569", { m: 0.5 }); lg.position.set(TXb + s * 0.7, 0, TZb - 0.25); X.g.add(lg); }
  const NI = NMAX * 2, dartM = own(X, "#ffffff", { r: 0.35, m: 0.2 }), dart = imesh(X, new T.ConeGeometry(0.05, 0.32, 10).rotateX(-Math.PI / 2).translate(0, 0, 0.16), dartM, NI, board);
  dart.instanceColor = new T.InstancedBufferAttribute(new Float32Array(NI * 3).fill(1), 3);
  const cBl = X.col("#2563eb"), cRd = X.col("#e11d48"), cGy = X.col("#94a3b8"), cAm = X.col("#f59e0b");
  // тархалтын блок (3D гистограм)
  const HX0 = 1.0, HX1 = 4.4, HZ = [0.55, 1.15], blkM = own(X, "#ffffff", { r: 0.5 }), blk = imesh(X, new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), blkM, NI);
  blk.instanceColor = new T.InstancedBufferAttribute(new Float32Array(NI * 3).fill(1), 3);
  X.add(X.box(HX1 - HX0 + 0.3, 0.02, 1.3, "#e2e8f0"), (HX0 + HX1) / 2, 0, 0.85); X.add(X.box(0.02, 0.25, 1.3, "#16a34a"), (HX0 + HX1) / 2, 0, 0.85);
  [["А", HZ[0]], ["Б", HZ[1]]].forEach(([s, z]) => { const t = X.text(s, { w: 0.24, size: 48, color: "#0f172a" }); X.add(t, HX0 - 0.3, 0.03, z); t.rotation.x = -Math.PI / 2; });
  [["−1.5%", HX0], ["0", (HX0 + HX1) / 2], ["+1.5%", HX1]].forEach(([s, x]) => { const t = X.text(s, { w: 0.42, size: 40, color: "#334155" }); X.add(t, x, 0.03, 1.62); t.rotation.x = -Math.PI / 2; });
  X.tag(blk, "Тархалт: давталт бүрийн алдаа (0.25%-ийн нүд), ногоон — лавлах утга");
  if (!nar) X.label("Бай (А ↔, Б ↕)", [TXb, TYb + RB + 0.35, TZb]);
  /* ---- зураг ---- */
  const err = (r) => [(CA(r) / Ct - 1) * 100, (CB(r) / Ct - 1) * 100], dpos = [];
  function growNew() { const i = runs.length - 1, p = dpos[i]; if (i < 0 || !p) return; const sc = clamp(1 - anim, 0.05, 1); put(dart, i, p[0], p[1], 0, sc, sc, sc); U(dart); }
  function drawBoard() {
    const c = tc, W = 512, cx = 256, cy = 256, Rp = 250, k = Rp / 1.5;
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, W);
    [[1.5, "#e2e8f0"], [1.0, "#fde68a"], [0.5, "#fca5a5"], [0.25, "#ef4444"]].forEach(([r, col]) => { c.fillStyle = col; c.beginPath(); c.arc(cx, cy, r * k, 0, TAU); c.fill(); });
    [1.5, 1.0, 0.5, 0.25].forEach((r) => { c.strokeStyle = "#475569"; c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, r * k, 0, TAU); c.stroke();
      txt(c, `${r}%`, cx + r * k * 0.71 + 4, cy - r * k * 0.71 - 6, { f: F(15, 800), c: "#334155" }); });
    line(c, cx - Rp, cy, cx + Rp, cy, "rgba(30,41,59,.55)", 1.5, [6, 5]); line(c, cx, cy - Rp, cx, cy + Rp, "rgba(30,41,59,.55)", 1.5, [6, 5]);
    line(c, cx - Rp * 0.72, cy + Rp * 0.72, cx + Rp * 0.72, cy - Rp * 0.72, "rgba(22,101,52,.7)", 2, [10, 6]);
    txt(c, "нийтлэг систем", cx + Rp * 0.3, cy - Rp * 0.42, { f: F(15, 800), c: "#166534" }); txt(c, "А +", W - 14, cy - 12, { f: F(18, 800), a: "right", c: "#1e3a8a" });
      txt(c, "Б +", cx + 8, 18, { f: F(18, 800), c: "#1e3a8a" });
    const a = stats(vals("A")), b = stats(vals("B"));
    if (a && b) { const mx = cx + (a.bias) * k, my = cy - (b.bias) * k;
      if (a.n > 1 && b.n > 1 && Number.isFinite(a.ci) && Number.isFinite(b.ci)) { c.strokeStyle = "#7c3aed"; c.lineWidth = 2.5; c.setLineDash([5, 4]); c.beginPath();
        c.ellipse(mx, my, Math.max(3, a.ci / Ct * 100 * k), Math.max(3, b.ci / Ct * 100 * k), 0, 0, TAU); c.stroke(); c.setLineDash([]); }
      line(c, mx - 14, my, mx + 14, my, "#7c3aed", 3); line(c, mx, my - 14, mx, my + 14, "#7c3aed", 3); }
    runs.forEach((r, i) => { const [ea, eb] = err(r); txt(c, String(i + 1), cx + clamp(ea, -1.6, 1.6) * k + 8, cy - clamp(eb, -1.6, 1.6) * k - 8, { f: F(13, 800), c: "#0f172a" }); });
    ttex.needsUpdate = true;
  }
  function place() {
    const n = runs.length, bins = [new Array(12).fill(0), new Array(12).fill(0)];
    for (let i = 0; i < NI; i++) { hide(dart, i); hide(blk, i); }
    runs.forEach((r, i) => { const [ea, eb] = err(r), rr = Math.hypot(ea, eb), f = rr > 1.55 ? 1.55 / rr : 1, sc = i === n - 1 ? clamp(1 - anim, 0.05, 1) : 1;
      dpos[i] = [clamp(ea * f, -1.6, 1.6) / 1.5 * RB, clamp(eb * f, -1.6, 1.6) / 1.5 * RB]; put(dart, i, dpos[i][0], dpos[i][1], 0, sc, sc, sc); dart.setColorAt(i, r.xA || r.xB ? cGy : i === n - 1 ? cRd : cBl);
      [[ea, r.xA], [eb, r.xB]].forEach(([e, x], j) => { const bi = clamp(Math.floor((e + 1.5) / 0.25), 0, 11), h = bins[j][bi]++, ix = j === 0 ? i : NMAX + i;
        put(blk, ix, HX0 + (bi + 0.5) * (HX1 - HX0) / 12, 0.02 + h * 0.16, HZ[j], 0.26, 0.15, 0.4); blk.setColorAt(ix, x ? cGy : j ? cAm : cBl); }); });
    U(dart); U(blk); dB = true;
  }
  function setChart() {
    const cv = P.cv;
    if (cv === "budget") { const b = budget(); X.chartCfg({ x: "Тодорхойгүй байдлын эх үүсвэр (А)", y: "u, %", type: "line", series: [{ n: "u, %" }], lines: [{ y: +b.uc.toFixed(3), n: "u(C)", c: "#7c3aed" }], xr: null,
      yr: null });
      X.bars(b.L.map((x, i) => [x[0], +x[2].toFixed(4), ["#2563eb", "#0891b2", "#64748b", "#16a34a", "#f59e0b", "#e11d48", "#7c3aed"][i]])); return; }
    X.bars(null);
    if (cv === "mc") { X.chartCfg({ x: "C(NaOH), М", y: "Давтамж", type: "line", series: [{ n: "Монте-Карло", c: "#2563eb" }, { n: "GUM (Гаусс)", c: "#e11d48" }], lines: [], xr: null, yr: null });
      if (mc && mc.m > 0 && mc.w > 0) { const b = budget(), sg2 = b.uc / 100 * mc.m, A = mc.n * mc.w / (sg2 * Math.sqrt(TAU));
        X.plotSet(0, mc.h.map((v, i) => [+(mc.lo + (i + 0.5) * mc.w).toFixed(6), v])); X.plotSet(1, mc.h.map((_, i) => { const x = mc.lo + (i + 0.5) * mc.w;
          return [+x.toFixed(6), +(A * Math.exp(-0.5 * ((x - mc.m) / sg2) ** 2)).toFixed(2)]; })); }
      else { X.plotSet(0, []); X.plotSet(1, []); } return; }
    X.chartCfg({ x: "Давталт №", y: "C(NaOH), М", type: "both", series: [{ n: "А (KHP)", c: "#2563eb" }, { n: "Б (оксал.)", c: "#f59e0b" }, { n: "хасагдсан", c: "#94a3b8" }],
      lines: [{ y: Ct, n: "лавлах", c: "#16a34a" }], xr: [0.5, NMAX + 0.5], yr: null });
    X.plotSet(0, runs.map((r, i) => [i + 1, CA(r)]).filter((_, i) => !runs[i].xA)); X.plotSet(1, runs.map((r, i) => [i + 1, CB(r)]).filter((_, i) => !runs[i].xB));
    X.plotSet(2, runs.flatMap((r, i) => [r.xA ? [i + 1, CA(r)] : null, r.xB ? [i + 1, CB(r)] : null]).filter(Boolean));
  }
  function rows() { X.clearRows(); runs.forEach((r, i) => X.row([i + 1, r.mA, r.VA, CA(r).toFixed(5) + (r.xA ? " ✗" : ""), r.mB, r.VB, CB(r).toFixed(5) + (r.xB ? " ✗" : "")])); }
  function newSeries(msg) { runs = []; qlog = []; unc = false; mc = null; anim = 0; X.clearRows(); place(); setChart(); if (msg) X.note(msg); }
  function doRun(n) {
    if (runs.length >= NMAX) return X.note(`Хамгийн ихдээ ${NMAX} давталт — «Шинэ цуваа» эсвэл дүгнэлт`, true);
    for (let k = 0; k < n && runs.length < NMAX; k++) { const r = titrate(); runs.push(r); X.row([runs.length, r.mA, r.VA, CA(r).toFixed(5), r.mB, r.VB, CB(r).toFixed(5)]); }
    anim = 1; place(); setChart(); if (runs.length >= 5) X.step(0); if (runs.length >= 3) X.step(3);
  }
  function verdict() {
    const a = stats(vals("A")), b = stats(vals("B")), nA = a?.n || 0, nB = b?.n || 0, qa = qOne("A", false), qb = qOne("B", false), tr = truth(), bu = budget();
    const C = [["≥ 5 давталт (хоёр аргаар)", 15, nA >= 5 && nB >= 5], ["Q-сорил хийж, гажсан утга үлдээгүй (95%)", 15, qlog.length > 0 && !qa.rej && !qb.rej],
      ["Дундаж, s, RSD, 95% итгэх завсар, t-сорил (n ≥ 3)", 10, nA >= 3 && nB >= 3], [`Оношлогоо зөв (${P.dx !== "0" ? esc(DXN[P.dx] || "") : "сонгоогүй"})`, 30, P.dx === tr],
      ["Тодорхойгүй байдлын төсөв (GUM)", 15, unc], ["Монте-Карлогоор тархалтыг шалгасан", 15, !!mc]];
    const sc = C.reduce((s, c) => s + (c[2] ? c[1] : 0), 0);
    const ln = (s, nm) => (s ? `${nm}: ${s.m.toFixed(5)} ± ${Number.isFinite(s.ci) ? sg(s.ci, 2) : "—"} М (95%, n = ${s.n}), RSD ${nf(s.rsd, 2)}%, хазайлт ${nf(s.bias, 2)}% — ` +
      (s.n > 2 ? (s.sig ? `t = ${nf(s.tc, 1)} > ${nf(s.t, 2)}: <b>систем алдаа ач холбогдолтой</b>` : `t = ${nf(s.tc, 1)} ≤ ${nf(s.t, 2)}: ач холбогдолгүй`) : "t-сорилд n бага") : `${nm}: өгөгдөлгүй`);
    X.result(`<b>Шинжилгээний алдаа — ${sc}/100</b> (лавлах C = ${Ct.toFixed(4)} М)<ul>${crit(C)}</ul>${ln(a, "А (KHP)")}<br>${ln(b, "Б (оксалийн хүчил)")}<br>` +
      `GUM: u<sub>c</sub> = ${nf(bu.uc, 3)}%, U (k = 2) = ±${nf(bu.U, 2)}%${mc ? `; Монте-Карло u = ${nf(mc.rel, 3)}% (${mc.n} загвар)` : ""}.<br>` +
      (P.dx !== "0" ? `Бодит нөхцөл: <b>${esc(DXN[tr])}</b>${P.who === "x" ? ` — Лаборант Х: ${esc(HSN[HS[hs]])}` : ""}.` : "Оношлогоо сонгоогүй — байн дээрх цэгийн байрлалыг шинжилнэ үү.") +
      `<br><small>Q, t — стандарт хүснэгт (95%); алдааны хэмжээ, лаборантын нөхцөл — сургалтын утга.</small>`);
    X.step(5); return sc;
  }
  const g10 = gate(10);
  const errP = ["read", "end", "skill", "cal", "wetA", "effB", "co2", "bub"];
  const I = {
    title: "Шинжилгээний алдаа: систем ба санамсаргүй алдаа, Q-сорил, итгэх завсар, тодорхойгүй байдал",
    goal: "Нэг NaOH уусмалыг <b>хоёр стандарт бодисоор</b> (А — KHP, Б — оксалийн хүчил) давтан стандартчилж, үр дүнг <b>бай</b> дээр байрлуулан " +
      "<b>систем</b> (хазайлт) ба <b>санамсаргүй</b> (тархалт) алдааг ялгах; <b>Q-сорилоор</b> гажсан утгыг хасах; дундаж, стандарт хазайлт, " +
      "<b>95% итгэх завсар</b>, t-сорил тооцох; <b>тодорхойгүй байдлын төсөв</b> (GUM) ба <b>Монте-Карлогоор</b> тархалтыг үнэлэх; «Лаборант Х»-ийн нууц алдааг оношлох.",
    kit: ["Бюретк 50 мл (A анги, ±0.05 мл), колбо 250 мл", "Аналитик жинлүүр (0.1 мг)", "KHC₈H₄O₄ (KHP, 99.95 ± 0.05%, 110 °C-т хатаасан)",
      "H₂C₂O₄·2H₂O (кристалл устай)", "NaOH ≈ 0.1 М (лавлах утга баталгаажсан)", "Фенолфталеин 0.1%"],
    theory: "<p><b>Дундаж</b> x̄ = Σx/n · <b>стандарт хазайлт</b> s = √(Σ(x − x̄)²/(n − 1)) · <b>RSD</b> = s/x̄·100% · <b>95% итгэх завсар</b> x̄ ± t·s/√n " +
      "(t: n = 3 — 4.303, 5 — 2.776, 10 — 2.262).</p><p><b>Систем алдаа</b> бүх хэмжилтийг нэг тийш шилжүүлнэ (нарийвчлал биш, <b>үнэн зөв</b> байдал). " +
      "Байн дээр цэгийн бөөгнөрөл төвөөс зөрнө; хоёр аргад нийтлэг шалтгаан (бюретк, төгсгөлийн цэг, жин, NaOH-ийн CO₂) — <b>диагональ</b> дагуу, " +
      "нэг стандарт бодисын асуудал (чийг, кристалл ус) — зөвхөн <b>нэг тэнхлэг</b> дагуу. <b>Санамсаргүй алдаа</b> — бөөрөнхий тархалт. " +
      "t = |x̄ − μ|/(s/√n) > t<sub>крит</sub> бол хазайлт ач холбогдолтой.</p>" +
      "<p><b>Диксоны Q-сорил</b>: Q = |сэжигтэй − хөрш|/(хамгийн их − хамгийн бага); Q > Q₉₅ (n = 3 — 0.970, 5 — 0.710, 10 — 0.466) бол гажсан утгыг хасна. " +
      "Хоёр гажсан утга бие биенээ далдлах (masking) боломжтой.</p>" +
      "<p><b>Тодорхойгүй байдлын тархалт</b> (GUM): C = m·P/(M·V) → (u<sub>c</sub>/C)² = (u<sub>m</sub>/m)² + (u<sub>P</sub>/P)² + (u<sub>M</sub>/M)² + (u<sub>V</sub>/V)²; " +
      "тэгш өнцөгт тархалт a/√3, гурвалжин a/√6; U = k·u<sub>c</sub> (k = 2 ≈ 95%). <b>Монте-Карло</b>: оролтыг тархалтаас нь олон удаа санамсаргүй сонгож C-ийн тархалтыг шууд гаргана.</p>",
    safety: "NaOH уусмал арьс, нүдийг түлнэ — хамгаалах шил зүүнэ. Бюреткийг нүдний түвшнээс доош буулгаж дүүргэнэ, юүлүүрийг дүүргэсний дараа авна " +
      "(дусал уншилтыг өөрчилнө). Оксалийн хүчил хорт — залгихаас сэргийлж, гараа угаана. KHP-г 110 °C-ийн шүүгээнд хатааж, эксикаторт хөргөнө.",
    steps: ["NaOH-ийг А (KHP) ба Б (оксалийн хүчил) аргаар ≥ 5 удаа стандартчлах", "Бай дээрх цэгийн байрлалаар систем ба санамсаргүй алдааг ялгаж оношлох",
      "Q-сорилоор гажсан утгыг шалгаж хасах", "Дундаж, s, RSD, 95% итгэх завсар, t-сорилоор хазайлтыг үнэлэх",
      "Тодорхойгүй байдлын төсөв (GUM) ба Монте-Карлогоор тархалтыг тооцох", "«Дүгнэлт» — оношлогоо ба тоон үр дүн"],
    params: [
      { k: "who", n: "Хэн хэмжих вэ", opts: [["own", "Би — алдааны эх үүсвэрийг өөрөө сонгоно"], ["x", "Лаборант Х — нууц алдаа (оношлох)"]], v: "own" },
      { k: "read", n: "Бюреткийн уншилт (өөрийн горимд)", opts: [["eye", "Нүдний түвшинд"], ["above", "Дээрээс харсан (−0.04 мл)"], ["below", "Доороос харсан (+0.04 мл)"]], v: "eye" },
      { k: "end", n: "Төгсгөлийн цэг", opts: [["pale", "Цайвар ягаан (30 с тогтвортой)"], ["dark", "Тод ягаан (хэтрүүлсэн, +0.08 мл)"]], v: "pale" },
      { k: "skill", n: "Ур чадвар (санамсаргүй алдаа)", opts: [["exp", "Туршлагатай (σ ≈ 0.02 мл)"], ["nov", "Шинэхэн (σ ≈ 0.06 мл)"]], v: "exp" },
      { k: "cal", n: "Жингийн калибровк алдагдсан (+0.3%)", bool: true, v: false },
      { k: "wetA", n: "KHP-г хатаагаагүй (чийг 0.6%)", bool: true, v: false },
      { k: "effB", n: "Оксалийн хүчил кристалл усаа алдсан (1%)", bool: true, v: false },
      { k: "co2", n: "NaOH задгай хадгалсан (CO₂, −0.5%)", bool: true, v: false },
      { k: "bub", n: "Бюреткийн хошуунд агаарын бөмбөлөг", bool: true, v: false },
      { k: "dx", n: "Оношлогоо (байн дээрх хэв маяг)", opts: [["0", "— сонгоогүй"]].concat(Object.keys(DXN).map((k) => [k, DXN[k][0].toUpperCase() + DXN[k].slice(1)])), v: "0" },
      { k: "cv", n: "График", opts: [["run", "Давталт бүрийн C"], ["budget", "Тодорхойгүй байдлын төсөв"], ["mc", "Монте-Карлогийн тархалт"]], v: "run" },
    ],
    actions: [{ k: "run", n: "Титрлэх (А ба Б)", icon: "drop", pri: true }, { k: "run5", n: "5 удаа давтах", icon: "play" }, { k: "q", n: "Q-сорил", icon: "search" },
      { k: "unc", n: "Тодорхойгүй байдлын төсөв", icon: "board" }, { k: "mc", n: "Монте-Карло", icon: "shuffle" }, { k: "clr", n: "Шинэ цуваа", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Давталт №", y: "C(NaOH), М", type: "both", series: [{ n: "А (KHP)", c: "#2563eb" }, { n: "Б (оксал.)", c: "#f59e0b" }, { n: "хасагдсан", c: "#94a3b8" }] },
    cols: ["№", "m(KHP), г", "V(А), мл", "C(А), М", "m(H₂C₂O₄·2H₂O), г", "V(Б), мл", "C(Б), М"],
    view: nar ? { pos: [-0.4, 6.3, 15.8], target: [-0.5, 1.6, -0.3] } : { pos: [-0.4, 5.4, 12.6], target: [-0.5, 1.5, -0.4] },
    reset() { seedInit(newSeed()); R.set(sd ^ 0x2545F491); newSeries(); X.result(null); },
    onParam(k) {
      if (k === "cv") return setChart();
      if (k === "dx") { if (runs.length >= 3 && P.dx !== "0") X.step(1); return; }
      if ((k === "who" || (errP.includes(k) && P.who === "own")) && runs.length) newSeries("Нөхцөл өөрчлөгдлөө — шинэ цуваа эхэллээ");
      if (k === "who") X.note(P.who === "x" ? "Лаборант Х хэмжинэ — алдааны тохиргоо нууц, байн дээрх хэв маягаар оношилно уу" : "Өөрийн тохиргоогоор хэмжинэ");
    },
    onAction(k) {
      if (k === "run") doRun(1);
      else if (k === "run5") doRun(5);
      else if (k === "q") { const a = qOne("A", true), b = qOne("B", true); if (a.n < 3 && b.n < 3) return X.note("Q-сорилд дор хаяж 3 утга хэрэгтэй", true);
        qlog.push({ a: a.rej, b: b.rej }); if (qlog.length > 12) qlog.shift(); X.step(2); rows(); place(); setChart();
        const f = (q, nm) => (q.n < 3 ? `${nm}: n < 3` : `${nm}: Q = ${nf(q.Q, 3)} ${q.rej ? ">" : "≤"} Q₉₅ = ${nf(q.Qc, 3)}${q.rej ? ` → ${q.v.toFixed(5)} хасав` : " — гажсан утга алга"}`);
        X.note(`${f(a, "А")} · ${f(b, "Б")}`, a.rej || b.rej); }
      else if (k === "unc") { unc = true; X.step(4); if (P.cv !== "budget") X.setParam("cv", "budget"); setChart(); const b = budget();
        X.note(`u(C) = ${nf(b.uc, 3)}%, U (k = 2) = ±${nf(b.U, 2)}%; хамгийн их хувь нэмэр — ${b.L.slice().sort((x, y) => y[2] - x[2])[0][1]}`); }
      else if (k === "mc") { monte(); X.step(4); if (P.cv !== "mc") X.setParam("cv", "mc"); setChart(); X.note(`Монте-Карло (${mc.n}): u = ${nf(mc.rel, 3)}% · GUM u(C) = ${nf(budget().uc, 3)}%`); }
      else if (k === "clr") newSeries("Шинэ цуваа");
      else if (k === "chk") verdict();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (anim > 0) { anim = Math.max(0, anim - dt / 1.1); const e = eff(), p = 1 - anim, pk = p > 0.82 ? (e.endB > 0.05 ? "#db2777" : "#fbcfe8") : "#f8fafc";
        bur.setLevel(0.95 - 0.47 * p); fk.setLevel(0.25 + 0.2 * p); fk.setColor(pk, 0.4); drop.visible = anim > 0.05; drop.position.y = 1.2 - ((p * 9) % 1) * 0.7; growNew(); }
      else if (drop.visible) { drop.visible = false; bur.setLevel(0.95); fk.setLevel(0.25); }
      if (dB && g10(dt)) { dB = false; drawBoard(); bal.scr.set([runs.length ? `${runs[runs.length - 1].mA.toFixed(4)} г` : "0.0000 г"]); }
    },
    read() {
      const a = stats(vals("A")), b = stats(vals("B")), bu = unc ? budget() : null, ms = (s) => (s ? `${s.m.toFixed(5)} ± ${Number.isFinite(s.s) ? sg(s.s, 2) : "—"}` : "—");
      return [["Лавлах утга C", Ct.toFixed(4), "М"], ["Давталт А / Б", `${a?.n || 0} / ${b?.n || 0}`], ["А: дундаж ± s", ms(a), "М"], ["Б: дундаж ± s", ms(b), "М"],
        ["А: RSD · 95% ИЗ", a && a.n > 1 ? `${nf(a.rsd, 2)}% · ±${sg(a.ci, 2)}` : "—"], ["Хазайлт А / Б", a && b ? `${nf(a.bias, 2)} / ${nf(b.bias, 2)}` : "—", "%"],
        ["t-сорил (А)", a && a.n > 2 ? `t = ${nf(a.tc, 1)} ${a.sig ? ">" : "≤"} ${nf(a.t, 2)}` : "—"], ["U (k = 2), А", bu ? `±${sg(bu.Uabs, 2)} М (${nf(bu.U, 2)}%)` : "—"],
        ["Монте-Карло u", mc ? nf(mc.rel, 3) : "—", "%"]];
    },
    busy: () => anim > 0,
    snap: () => ({ sd, rs: R.get(), runs, q: qlog, unc, mc }),
    load(s) {
      if (!isObj(s)) return;
      seedInit(int(s.sd, 1, 4294967295, sd)); R.set(int(s.rs, 0, 4294967295, 1));
      runs = arr(s.runs, NMAX).filter(isObj).map((r) => ({ mA: num(r.mA, 0.01, 5, 0.5), VA: num(r.VA, 0.5, 60, VT), mB: num(r.mB, 0.01, 5, 0.16), VB: num(r.VB, 0.5, 60, VT),
        bA: !!r.bA, bB: !!r.bB, xA: !!r.xA, xB: !!r.xB }));
      qlog = arr(s.q, 12).filter(isObj).map((q) => ({ a: !!q.a, b: !!q.b })); unc = !!s.unc;
      const m = s.mc; mc = isObj(m) ? { n: int(m.n, 1, 5000, 1000), m: num(m.m, 0, 1, 0.1), s: num(m.s, 0, 1, 0), rel: num(m.rel, 0, 100, 0), h: arr(m.h, 16).map((v) => int(v, 0, 5000, 0)),
        lo: num(m.lo, -1, 1, 0), w: num(m.w, 0, 1, 0) } : null;
      if (mc) while (mc.h.length < 16) mc.h.push(0);
      anim = 0; place(); setChart();
    },
    dispose() {},
  };
  return I;
};

L.sim("cax", (X, mode, sub) => (M[mode] || M.paper)(X, sub));
})();
