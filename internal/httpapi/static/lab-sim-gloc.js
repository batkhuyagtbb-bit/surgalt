/* surgalt.mn — лабораторийн хөдөлгүүр «gloc»: байршлын шинжилгээ ба хүн амын орон зайн загвар (салбар popgeo, urbgeo). SGGeoKit дээр; SGGeoData ашиглахгүй —
   хот, дүүрэг, сургууль, эмнэлэг, бүс нутаг, хотууд бүгд seed-ээр үүсгэсэн ЗОХИОМОЛ сургалтын өгөгдөл (тоон утга, норм — «сургалтын утга», бодит хот биш).
   fac:school — сургуулийн тойрог (хамгийн ойр сургууль), Евклид ба явган замын зай (гол, төмөр зам — саад), суудал × ээлж, ачаалал, хүртээмжгүй бүс, тойруу замын коэф.
   fac:hosp   — эмнэлэг хүртэх хугацаа (тээвэр, явган), нэг эмчид ногдох хүн ам, хоёр шаттай хөвөгч талбай (2SFCA: хоёртын ба Гауссын бууралт), дүүргийн энгийн харьцаатай тулгах.
   plan:school, plan:hosp — шинэ байгууламжийн байршил: p-медиан (жинлэсэн дундаж зай багасгах), хамрах хүрээний дээд (MCLP), шунахай арга ба бүх хослолын оновч;
              хэрэглэгч газар дээр (эсвэл жагсаалтаас) сонгож оновчтой тулгана.
   udens  — хотын нягтын профиль: цагираг бүрийн нягт, Кларкийн загвар D = D₀·e^(−b·r) (ln D ~ r ХБКА), 4 хотын харьцуулалт (моноцентр, тархмал, олон төвт, гэр хороололтой).
   region — бүс нутгийн хөгжлийн ялгаа: ХХИ (НҮБХХ-ийн томьёо), вариацын коэф. (энгийн, Уильямсон), Тейлийн индекс ба бүс хоорондын задаргаа, төв-захын бүтэц.
   model  — хүн амын потенциал (Стюарт) ба таталцлын загвар T = k·Pᵢ·Pⱼ/dᵝ: β-г гараар ба ХБКА-аар тохируулах, R², потенциалын 3D гадарга, урсгалын нум.
   gis    — тооллогын нэгжийн хороплет (тоо ба нягт, ангиллын 3 арга), дасиметрийн зураглал (жигд, хоёртын, 3 ангийн жин, регресс) ба нарийвчилсан нягттай алдааны шалгалт. */
(() => {
"use strict";
const L = window.SGLab, GK = window.SGGeoKit; if (!L || !GK) return;
const KIT = window.SGLabKit, BIZ = window.SGBizKit, T = window.THREE; if (!KIT || !BIZ || !T) return;
const { clamp, nf, nfi, pack, seed0, tx, mixc } = KIT, { rx, hash } = BIZ;
const { grid, gstats, classify, cmapHex, costDist, noise, terrain, contours, catPal } = GK;
const TAU = Math.PI * 2;

/* ======================= нийтлэг туслах ======================= */
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const okS = (s) => Number.isInteger(s) && s >= 1 && s < 2147483647;
const ok = (b) => (b ? "✓" : "✗");
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const pc = (v, d = 1) => (Number.isFinite(v) ? nf(v * 100, d) : "—");
const BIG = 1e9, WALK = 60 / 4500; // явган 4.5 км/ц → мин/м
const md = (v, d = 0) => (Number.isFinite(v) && v < BIG / 2 ? nf(v, d) : "—");
const cnv = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const cm = (name, t) => cmapHex(name, Math.round(clamp(Number.isFinite(t) ? t : 0, 0, 1) * 48) / 48);
const cmd = (t) => cmapHex("div", Math.round(clamp(Number.isFinite(t) ? t : 0, -1, 1) * 24) / 24); // −1 улаан … +1 цэнхэр
const argmax = (a) => a.reduce((b, v, i) => (v > a[b] ? i : b), 0);
const argmin = (a) => a.reduce((b, v, i) => (v < a[b] ? i : b), 0);
const seen = (list, v) => { if (!list.includes(v)) list.push(v); };
const sum = (a) => { let s = 0; for (const v of a) s += v; return s; };
const sid = (s) => "#" + String(s % 1000).padStart(3, "0");

/* ---------- зохиомол хот (seed): газар ашиглалт, хүн ам, зам, гол, төмөр зам, 9 тооллогын нэгж ---------- */
const LUN = ["Сул газар", "Гэр хороолол", "Орон сууц", "Худалдаа, үйлчилгээ", "Үйлдвэр", "Цэцэрлэгт хүрээлэн", "Гол", "Төмөр зам"];
const LUC = ["#e9e5cf", "#f2d49b", "#ef9f97", "#c3a3ee", "#b9b3ab", "#97dca0", "#7cc3ee", "#6b625a"];
const BLC = ["#d6d3d1", "#f8fafc", "#e7e1d4", "#c7d2fe", "#a8a29e"]; // барилгын өгөгдмөл өнгө (газар ашиглалтаар)
const KIDS = [0, 0.25, 0.19, 0.12, 0, 0, 0, 0], OLDS = [0, 0.04, 0.075, 0.09, 0, 0, 0, 0]; // 6–17 ба 65+ насны хувь (сургалтын утга)
const CC = new Map();
function mkCity(seed, W, H, cell) {
  const key = [seed, W, H, cell].join("|"); let C = CC.get(key); if (C) return C;
  const R = rx(hash(seed, 31)), Nz = noise(hash(seed, 32)), n = W * H, ha = cell * cell / 1e4;
  const pop = new Float32Array(n), kid = new Float32Array(n), old = new Float32Array(n), lu = new Uint8Array(n), road = new Uint8Array(n), fl = new Uint8Array(n), zone = new Uint8Array(n);
  const cx = W * (0.4 + 0.2 * R()), cy = H * (0.42 + 0.16 * R()), cen = [[cx, cy, 1, 4.4]];
  for (let t = 0; t < 80 && cen.length < 3; t++) { const x = W * (0.1 + 0.8 * R()), y = H * (0.14 + 0.72 * R()); if (cen.every((q) => Math.hypot(q[0] - x, q[1] - y) > W * 0.3)) cen.push([x, y, 0.5 + 0.2 * R(), 8]); }
  const ry = cy + (R() < 0.5 ? -1 : 1) * H * (0.18 + 0.07 * R()), ra = 1 + 1.3 * R(), rp = R() * TAU, rf = 0.5 + 0.5 * R(), rv = (i) => ry + ra * Math.sin(i / W * TAU * rf + rp);
  const ri = Math.round(clamp(cx + (R() < 0.5 ? -1 : 1) * W * (0.2 + 0.07 * R()), 3, W - 4));
  let rxs = [], rys = []; for (let i = 2 + R.int(0, 3); i < W - 1; i += 6 + R.int(0, 2)) rxs.push(i); for (let j = 2 + R.int(0, 2); j < H - 1; j += 5 + R.int(0, 2)) rys.push(j);
  rxs = rxs.filter((i) => i !== ri); const br = R.shuffle(rxs.slice()).slice(0, 2), cr = R.shuffle(rys.slice()).slice(0, 2);
  const dn = (i, j) => { let f = 0; for (const [x, y, a, b] of cen) f += a * Math.exp(-b * Math.hypot(i - x, j - y) / W); return f; };
  let tot = 0, pmax = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const k = j * W + i, f = dn(i, j) * (1 + 0.3 * Nz.fbm(i / 7, j / 7, { oct: 3 })), wat = Math.abs(j - rv(i)) < 1.1, rl = i === ri;
    const l = wat ? 6 : rl ? 7 : f > 0.8 ? 3 : f > 0.15 && Nz.n2(i / 4.5 + 31, j / 4.5 - 17) > 0.6 ? 5 : Math.abs(i - ri) <= 2 && f < 0.62 && Nz.n2(i / 3 - 9, j / 3 + 4) > -0.2 ? 4
      : f > 0.4 ? 2 : f > 0.13 ? 1 : 0;
    const rd = (rxs.includes(i) || rys.includes(j)) && (!wat || br.includes(i)) && (!rl || cr.includes(j)); road[k] = rd ? 1 : 0; lu[k] = l;
    const d = l === 1 ? 26 + 64 * f : l === 2 ? 100 + 240 * f : l === 3 ? 30 + 40 * f : l === 4 ? 2 : 0, p = d * ha * (0.8 + 0.4 * R()) * (rd ? 0.65 : 1);
    pop[k] = p; kid[k] = p * KIDS[l] * (0.85 + 0.3 * R()); old[k] = p * OLDS[l] * (0.8 + 0.4 * R());
    fl[k] = l === 1 ? 1 : l === 2 ? Math.round(5 + 10 * f + 4 * R()) : l === 3 ? Math.round(9 + 12 * f + 6 * R()) : l === 4 ? 2 : 0; tot += p; pmax = Math.max(pmax, p);
  }
  const zs = []; for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) zs.push([W * (a + 0.5) / 3 + (R() - 0.5) * W * 0.16, H * (b + 0.5) / 3 + (R() - 0.5) * H * 0.18]);
  const cw = grid(W, H, 1, cell), cd = grid(W, H, 0, cell);
  for (let k = 0; k < n; k++) { const i = k % W, j = (k / W) | 0; let b = 0, bd = Infinity; zs.forEach(([x, y], q) => { const d = Math.hypot(i - x, j - y); if (d < bd) { bd = d; b = q; } }); zone[k] = b;
    const pass = !((lu[k] === 6 || lu[k] === 7) && !road[k]); cw.a[k] = pass ? 1 : NaN; cd.a[k] = pass ? (road[k] ? 60 / 30000 : 60 / 12000) : NaN; }
  C = { W, H, cell, ha, n, pop, kid, old, lu, road, fl, zone, zs, cen, rv, ri, rxs, rys, br, cr, tot, pmax, cw, cd, nz: 9 };
  CC.set(key, C); if (CC.size > 8) CC.delete(CC.keys().next().value); return C;
}
// зай: сүлжээгээр (costDist — Дийкстра; хүрэхгүй → BIG) ба шулуун (Евклид); f — нэгж хувиргах коэф.
function dNet(C, cost, i, j, f = 1) { const g = costDist(cost, [[i, j]]), a = new Float32Array(C.n); for (let k = 0; k < C.n; k++) { const v = g.a[k]; a[k] = v === v ? v * f : BIG; } return a; }
function dEuc(C, i, j, f = 1) { const a = new Float32Array(C.n); for (let k = 0; k < C.n; k++) a[k] = Math.hypot(k % C.W - i, ((k / C.W) | 0) - j) * C.cell * f; return a; }
// байгууламжийн цэгүүд: okf(газар ашиглалт, нүд) зөвшөөрсөн, хоорондоо ≥ sep нүд (олдохгүй бол sep-ийг багасгана)
function sites(C, R, k, sep, okf, avoid = []) {
  const out = []; let s = sep;
  for (let t = 0; out.length < k && t < 24000; t++) { if (t % 3000 === 2999) s *= 0.8; const i = R.int(2, C.W - 3), j = R.int(2, C.H - 3), q = j * C.W + i;
    if (!(C.cw.a[q] > 0) || !okf(C.lu[q], q) || out.concat(avoid).some((p) => Math.hypot(p[0] - i, p[1] - j) < s)) continue; out.push([i, j]); }
  for (let q = 0; out.length < k && q < C.n; q++) if (C.cw.a[q] > 0 && C.lu[q] !== 6) out.push([q % C.W, (q / C.W) | 0]);
  return out;
}

/* ---------- 3D тайз: хавтгай газар + наалт газрын зураг, газрын зургийн самбар ---------- */
const GERG = (K) => K.geo("gloc-ger", () => new T.LatheGeometry([[0, 0], [0.5, 0], [0.5, 0.5], [0.16, 0.8], [0, 0.84]].map(([x, y]) => new T.Vector2(x, y)), 12));
const CYLG = (K) => K.geo("gloc-cyl", () => new T.CylinderGeometry(1, 1, 1, 18).translate(0, 0.5, 0));
const schoolM = (K) => K.sculpt("gloc-sch", (s) => s.box(0.36, 0.14, 0.22, 0, 0, 0, "#f3dcb0").box(0.38, 0.025, 0.24, 0, 0.14, 0, "#9a3412").box(0.1, 0.07, 0.23, 0, 0.165, 0, "#b45309")
  .box(0.07, 0.07, 0.01, 0, 0, 0.112, "#7c2d12").box(0.3, 0.035, 0.005, 0, 0.08, 0.111, "#bfdbfe").cyl(0.006, 0.006, 0.34, 0.22, 0, 0.13, "#475569").box(0.09, 0.055, 0.005, 0.265, 0.27, 0.13, "#1d4ed8"));
const hospM = (K) => K.sculpt("gloc-hos", (s) => s.box(0.4, 0.24, 0.26, 0, 0, 0, "#f8fafc").box(0.18, 0.13, 0.2, 0.27, 0, 0, "#e2e8f0").box(0.14, 0.04, 0.006, 0, 0.15, 0.131, "#dc2626")
  .box(0.04, 0.14, 0.006, 0, 0.1, 0.131, "#dc2626").box(0.36, 0.03, 0.005, 0, 0.05, 0.131, "#93c5fd").cyl(0.075, 0.075, 0.012, 0, 0.24, 0, "#475569").box(0.06, 0.004, 0.012, 0, 0.252, 0, "#f8fafc"));
// тайзны байрлал: том дэлгэцэд газар зүүн, самбар баруун; нарийн (≤ 560 px) дэлгэцэд газар урд, самбар ард
function lay(K, W, H) {
  const SM = K.small, ar = (H - 1) / (W - 1), tw = SM ? Math.min(8.6, 5.6 / ar) : Math.min(9.6, 6.6 / ar), D = tw * ar;
  const LY = SM ? { ta: [0, 0, 3.7 - D / 2], ba: [0, 0, 3.3 - D - 0.35], bw: 8.4, bt: -0.16 } : { ta: [-7.95 + tw / 2, 0, 0.35], ba: [4.95, 0, -0.9], bw: 5.8, bt: -0.3 }, bh = LY.bw * 0.625;
  const view = SM ? K.view({ w: 9.2, h: D * 0.8 + bh + 1.1, target: [0, bh * 0.38, LY.ta[2] - D * 0.45], dir: [0, 0.78, 1] })
    : K.view({ w: 16.9, h: 7.2, target: [0.1, 0.62, 0.2], dir: [0, 0.85, 1] });
  return Object.assign(LY, { ar, tw, D, bh, view, SM });
}
function mkScene(X, K, G, W, H, cell, o = {}) {
  const LY = lay(K, W, H), tw = LY.tw, ar = LY.ar;
  const T0 = G.terrain(grid(W, H, 0, cell), { size: tw, hx: 1, at: LY.ta, color: () => [226, 222, 205], lift: 0.1, tag: o.tag, pick: o.pick });
  const brd = G.board(1024, 640, { w: LY.bw, at: LY.ba, tilt: LY.bt, title: o.title }), ow = G.low ? 576 : 864, oh = Math.round(ow * ar), ocv = cnv(ow, oh);
  return { T: T0, brd, ocv, oc: ocv.getContext("2d"), ow, oh, sx: ow / (W - 1), sy: oh / (H - 1), cs: tw / (W - 1), W, H, cell, view: LY.view, SM: LY.SM, at: (i, j, l = 0) => T0.c2w(i, j, l) };
}
const cellR = (S, c, i, j, col) => { c.fillStyle = col; c.fillRect((i - 0.5) * S.sx, (j - 0.5) * S.sy, S.sx + 0.7, S.sy + 0.7); };
// суурь зураг: нүдний өнгө (col(k) | газар ашиглалт), гол, зам, төмөр зам
function baseMap(S, C, c, o = {}) {
  const W = C.W; for (let k = 0; k < C.n; k++) cellR(S, c, k % W, (k / W) | 0, (o.col && o.col(k)) || LUC[C.lu[k]]);
  if (o.fade) { c.fillStyle = `rgba(248,250,252,${o.fade})`; c.fillRect(0, 0, S.ow, S.oh); }
  c.lineCap = "round"; c.strokeStyle = "#4aa3df"; c.lineWidth = S.sy * 2; c.beginPath(); for (let i = -1; i <= W; i += 0.5) { const y = C.rv(i) * S.sy; if (i === -1) c.moveTo(i * S.sx, y); else c.lineTo(i * S.sx, y); }
  c.stroke(); c.strokeStyle = "rgba(51,65,85,.8)"; c.lineWidth = Math.max(2, S.sx * 0.26); c.beginPath();
  for (let k = 0; k < C.n; k++) { if (!C.road[k]) continue; const i = k % W, j = (k / W) | 0, x = i * S.sx, y = j * S.sy;
    if (C.rxs.includes(i)) { c.moveTo(x, y - S.sy / 2); c.lineTo(x, y + S.sy / 2); } if (C.rys.includes(j)) { c.moveTo(x - S.sx / 2, y); c.lineTo(x + S.sx / 2, y); } }
  c.stroke(); c.save(); c.strokeStyle = "#292524"; c.lineWidth = Math.max(2, S.sx * 0.2); c.setLineDash([S.sy * 0.5, S.sy * 0.3]); c.beginPath(); c.moveTo(C.ri * S.sx, -S.sy); c.lineTo(C.ri * S.sx, S.oh + S.sy);
  c.stroke(); c.restore(); c.lineCap = "butt";
}
// ялгаатай утгатай хөрш нүдний хил
function borders(S, c, id, col, lw) {
  const W = S.W, H = S.H; c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i, a = id(k);
    if (i < W - 1 && id(k + 1) !== a) { const x = (i + 0.5) * S.sx; c.moveTo(x, (j - 0.5) * S.sy); c.lineTo(x, (j + 0.5) * S.sy); }
    if (j < H - 1 && id(k + W) !== a) { const y = (j + 0.5) * S.sy; c.moveTo((i - 0.5) * S.sx, y); c.lineTo((i + 0.5) * S.sx, y); } }
  c.stroke();
}
function hatch(S, c, test, col = "rgba(220,38,38,.9)") {
  c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath();
  for (let k = 0; k < S.W * S.H; k++) if (test(k)) { const x = (k % S.W) * S.sx, y = ((k / S.W) | 0) * S.sy; c.moveTo(x - S.sx / 2, y + S.sy / 2); c.lineTo(x + S.sx / 2, y - S.sy / 2); }
  c.stroke();
}
function dot(c, x, y, r, fill, stroke = "#ffffff", lw = 2.5) { c.beginPath(); c.arc(x, y, r, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
const mlab = (c, t, x, y, s = 15) => tx(c, t, x, y, { s, w: 800, c: "#0f172a", a: "center", halo: "rgba(255,255,255,.92)" });
// 3D барилга: орон сууц, худалдаа, үйлдвэр — хайрцаг; гэр хороолол — гэр; цэцэрлэг — мод
function mkBld(X, K, G, S) {
  const n = S.W * S.H, bI = K.inst(K.boxGeo(), n), gI = K.inst(GERG(K), n), tr = G.trees(Math.min(240, n), { kind: "broad" }), cs = S.cs; let C = null, nt = 0;
  X.tag(bI.mesh, "Барилга (өндөр — давхрын тоо)"); X.tag(gI.mesh, "Гэр хороолол");
  return {
    set(C0) { C = C0; let t = 0;
      for (let k = 0; k < n; k++) { const i = k % S.W, j = (k / S.W) | 0, l = C.lu[k], p = S.at(i, j);
        if (l >= 2 && l <= 4) { const h = l === 4 ? 0.07 : 0.03 + C.fl[k] * 0.024, f = l === 4 ? 0.8 : 0.58; bI.set(k, p.x, p.y, p.z, cs * f, h, cs * f); } else bI.hide(k);
        if (l === 1) gI.set(k, p.x + cs * 0.1, p.y, p.z - cs * 0.06, cs * 0.34, cs * 0.3, cs * 0.34); else gI.hide(k);
        if (l === 5 && t < tr.count) tr.set(t++, p.x, p.y, p.z, cs * 0.8, ((i * 7 + j * 13) % 9) / 9 - 0.5); }
      for (let q = t; q < nt; q++) tr.hide(q); nt = t; },
    paint(fn) { if (!C) return; for (let k = 0; k < n; k++) { const l = C.lu[k]; if (l < 1 || l > 4) continue; const c = (fn && fn(k, l)) || BLC[l]; if (l === 1) gI.color(k, c); else bI.color(k, c); } },
  };
}
/* ---------- самбарын канвас ---------- */
function bHead(c, t, s) {
  c.fillStyle = "#f8fafc"; c.fillRect(0, 0, 1024, 640); c.fillStyle = "#0f172a"; c.fillRect(0, 0, 1024, 60);
  tx(c, t, 22, 30, { s: 28, w: 800, c: "#f8fafc", max: s ? 600 : 980 }); if (s) tx(c, s, 1002, 30, { s: 21, w: 600, c: "#93c5fd", a: "right", max: 360 });
}
// хүснэгт: cols [[гарчиг, өргөн, "r"?]], rows [[текст | [текст, өнгө]] …]; hi — тодруулах мөр
function bTab(c, x, y, cols, rows, o = {}) {
  const rh = o.rh || 44, s = o.s || 24, tw = cols.reduce((a, q) => a + q[1], 0); let cx = x; c.fillStyle = "#e2e8f0"; c.fillRect(x, y, tw, rh);
  cols.forEach(([t, w, al]) => { tx(c, t, al === "r" ? cx + w - 10 : cx + 10, y + rh / 2, { s: s - 3, w: 800, c: "#334155", a: al === "r" ? "right" : "left", max: w - 14 }); cx += w; });
  rows.forEach((r, q) => { const yy = y + rh * (q + 1); c.fillStyle = o.hi === q ? "#fef3c7" : q % 2 ? "#f1f5f9" : "#ffffff"; c.fillRect(x, yy, tw, rh); cx = x;
    r.forEach((v, k) => { const [t, col] = Array.isArray(v) ? v : [v], [, w, al] = cols[k]; tx(c, t, al === "r" ? cx + w - 10 : cx + 10, yy + rh / 2, { s, w: 650, c: col || "#0f172a",
      a: al === "r" ? "right" : "left", max: w - 14 }); cx += w; }); });
  return y + rh * (rows.length + 1);
}
function hbar(c, x, y, w, h, f, col, mark) { c.fillStyle = "#e2e8f0"; c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x, y, w * clamp(Number.isFinite(f) ? f : 0, 0, 1), h);
  if (mark != null) { c.fillStyle = "#0f172a"; c.fillRect(x + w * mark - 1.5, y - 4, 3, h + 8); } }
function lines(c, L0, x, y, lh = 36, s = 24) { for (const q of L0) { const [t, col] = Array.isArray(q) ? q : [q]; tx(c, t, x, y, { s, w: 650, c: col || "#1e293b", max: 1024 - x - 20 }); y += lh; } return y; }
const loadCol = (l) => (l > 1.1 ? "#dc2626" : l > 0.9 ? "#d97706" : "#16a34a");

const M = {};

/* ======================= fac:school — сургуулийн тойрог, зай, багтаамж, ачаалал ======================= */
function facSchool(X, K, B, G) {
  const W = 48, H = 32, CELL = 100, NF = 7, P = X.p, PAL = catPal(NF);
  const st = { seed: seed0(), probes: 0, log: [], views: [], pv: null };
  let C = null, F = [], dE = [], dN = [], asg = null, dmin = null, load = [], dem = [], sm = {}, curE = [], curN = [];
  const S = mkScene(X, K, G, W, H, CELL, { title: "Сургуулийн ачаалал", tag: "Хотын загвар — дарж хамгийн ойр сургууль хүртэлх зайг хэмжинэ",
    pick: (i, j) => { st.probes++; probe(i, j); X.step(3); } });
  const BL = mkBld(X, K, G, S), sc = S.cs / 0.2, mods = [], lbs = [], col = K.inst(CYLG(K), NF), mk = S.T.mark(0, 0, "#2563eb", 0.8); mk.visible = false;
  for (let q = 0; q < NF; q++) { const m = K.put(schoolM(K), 0, -5, 0, 0, sc); X.tag(m, `Сургууль С${q + 1}`); mods.push(m); lbs.push(K.label("С" + (q + 1), [0, -5, 0], { wide: true })); }
  X.tag(col.mesh, "Ачааллын багана: өндөр ∝ сурагч / суудал (улаан > 110 %)");
  function build() {
    C = mkCity(st.seed, W, H, CELL); const R = rx(hash(st.seed, 41)), kt = sum(C.kid);
    const ss = sites(C, R, NF, 7, (l, q) => l >= 1 && l <= 3 && R() < 0.2 + C.pop[q] / C.pmax);
    const wt = ss.map(() => 0.6 + 0.8 * R()), ws = sum(wt), tot = kt / (1.25 + 0.35 * R());
    F = ss.map(([i, j], q) => ({ i, j, seats: Math.max(320, Math.round(tot * wt[q] / ws / 40) * 40) }));
    dE = F.map((f) => dEuc(C, f.i, f.j)); dN = F.map((f) => dNet(C, C.cw, f.i, f.j)); BL.set(C);
    F.forEach((f, q) => { const p = S.at(f.i, f.j); mods[q].position.copy(p); lbs[q].at([p.x, p.y + 0.5, p.z]); });
    curves(); analyze();
  }
  function curves() {
    const nE = new Float64Array(32), nN = new Float64Array(32); let kt = 0;
    for (let k = 0; k < C.n; k++) { const w = C.kid[k]; if (!(w > 0)) continue; kt += w; let a = BIG, b = BIG; for (let f = 0; f < NF; f++) { a = Math.min(a, dE[f][k]); b = Math.min(b, dN[f][k]); }
      nE[Math.min(31, Math.ceil(a / 100))] += w; nN[Math.min(31, Math.ceil(b / 100))] += w; }
    curE = []; curN = []; let sa = 0, sb = 0;
    for (let q = 0; q <= 30; q++) { sa += nE[q]; sb += nN[q]; curE.push([q * 100, +(sa / kt * 100).toFixed(2)]); curN.push([q * 100, +(sb / kt * 100).toFixed(2)]); }
  }
  function analyze() {
    const Dm = P.dist === "net" ? dN : dE, thr = +P.thr, sh = +P.sh; asg = new Int8Array(C.n).fill(-1); dmin = new Float32Array(C.n); dem = F.map(() => 0);
    let kt = 0, cov = 0, und = 0, sd = 0, sE = 0, sN = 0;
    for (let k = 0; k < C.n; k++) { let b = -1, bd = BIG, e = BIG, nn = BIG;
      for (let f = 0; f < NF; f++) { const v = Dm[f][k]; if (v < bd) { bd = v; b = f; } e = Math.min(e, dE[f][k]); nn = Math.min(nn, dN[f][k]); }
      asg[k] = bd < BIG ? b : -1; dmin[k] = bd; const w = C.kid[k]; if (!(w > 0)) continue;
      kt += w; if (b >= 0) dem[b] += w; if (bd <= thr) cov += w; else und += w; sd += w * Math.min(bd, 6000); sE += w * e; sN += w * Math.min(nn, 9000); }
    load = dem.map((d, q) => d / (F[q].seats * sh)); const wq = argmax(load);
    sm = { kt, cov: cov / kt, und, mean: sd / kt, det: sN / sE, over: load.filter((v) => v > 1).length, wq, wl: load[wq], seats: F.reduce((a, f) => a + f.seats * sh, 0), p: sm.p };
    paint(); board(); X.plotSet(0, curE); X.plotSet(1, curN); X.chartCfg({ lines: [{ x: thr, n: "босго", c: "#dc2626" }] });
    if (st.pv) probe(st.pv[0], st.pv[1]);
  }
  function paint() {
    const v = P.view, c = S.oc, thr = +P.thr;
    if (v === "lu") baseMap(S, C, c);
    else if (v === "dist") baseMap(S, C, c, { col: (k) => (C.lu[k] >= 6 ? null : cm("viridis", 1 - dmin[k] / 2500)) });
    else baseMap(S, C, c, { col: (k) => (asg[k] < 0 || C.lu[k] >= 6 ? null : mixc(PAL[asg[k]], "#ffffff", C.kid[k] > 0 ? 0.3 : 0.72)) });
    if (v !== "lu") { hatch(S, c, (k) => C.kid[k] > 0 && dmin[k] > thr); borders(S, c, (k) => asg[k], "#111827", 2.2); }
    if (P.dist === "eu") { c.save(); c.setLineDash([8, 6]); c.strokeStyle = "rgba(15,23,42,.75)"; c.lineWidth = 2;
      F.forEach((f) => { c.beginPath(); c.ellipse(f.i * S.sx, f.j * S.sy, thr / CELL * S.sx, thr / CELL * S.sy, 0, 0, TAU); c.stroke(); }); c.restore(); }
    F.forEach((f, q) => { dot(c, f.i * S.sx, f.j * S.sy, 10, PAL[q]); mlab(c, "С" + (q + 1), f.i * S.sx, f.j * S.sy - 20, 17); });
    S.T.overlay(S.ocv);
    BL.paint((k) => (v === "lu" ? null : v === "dist" ? cm("viridis", 1 - dmin[k] / 2500) : asg[k] < 0 ? "#9ca3af" : C.kid[k] > 0 && dmin[k] > thr ? "#ef4444" : PAL[asg[k]]));
    F.forEach((f, q) => { const p = S.at(f.i, f.j), l = load[q]; col.set(q, p.x + S.cs * 1.05, p.y, p.z, S.cs * 0.2, 0.1 + 0.45 * Math.min(l, 2.5), S.cs * 0.2); col.color(q, loadCol(l)); });
  }
  function board() {
    const c = S.brd.ctx, sh = +P.sh; bHead(c, "Сургуулийн ачаалал", `${sh} ээлж · ${P.dist === "net" ? "замын зай" : "Евклидийн зай"}`);
    const rows = F.map((f, q) => [[`С${q + 1}`, PAL[q]], nfi(f.seats * sh), nfi(dem[q]), [pc(load[q], 0) + " %", loadCol(load[q])]]);
    bTab(c, 20, 74, [["Сургууль", 170], ["Суудал", 170, "r"], ["Сурагч", 170, "r"], ["Ачаалал", 160, "r"]], rows, { rh: 46, s: 24, hi: sm.wq });
    F.forEach((f, q) => hbar(c, 710, 74 + 46 * (q + 1) + 12, 290, 22, load[q] / 2, loadCol(load[q]), 0.5)); tx(c, "100 %", 855, 88, { s: 18, w: 700, c: "#475569", a: "center" });
    lines(c, [`Хамрагдсан (≤ ${nfi(+P.thr)} м): ${pc(sm.cov)} %  ·  хүртээмжгүй ${nfi(sm.und)} сурагч`,
      [`Дундаж зай ${md(sm.mean)} м · тойруу замын коэф. ${nf(sm.det, 2)} · хэт ачаалалтай ${sm.over}`, "#334155"]], 20, 538, 40, 25);
    S.brd.dirty();
  }
  function probe(i, j) {
    if (!C) return; const k = j * W + i; let fe = 0, fn = 0; for (let f = 1; f < NF; f++) { if (dE[f][k] < dE[fe][k]) fe = f; if (dN[f][k] < dN[fn][k]) fn = f; }
    st.pv = [i, j]; sm.p = { e: dE[fe][k], n: dN[fn][k], fe, fn, kid: C.kid[k] }; mk.visible = true; S.T.place(mk, i, j);
  }
  function score() {
    const L0 = st.log.filter((r) => r[0] === st.seed), mets = new Set(L0.map((r) => r[1])), thrs = new Set(L0.map((r) => r[2])), shs = new Set(L0.map((r) => r[3]));
    const c1 = mets.size >= 2, c2 = thrs.size >= 2, c3 = shs.size >= 2, c4 = st.probes >= 3, c5 = +P.ans === sm.wq + 1, c6 = st.views.length >= 3;
    const s = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 20 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${s}/100</b><br>${ok(c1)} Нэг хотод Евклид ба замын зайгаар бүртгэсэн (25) — тойруу замын коэф. ${nf(sm.det, 2)} (хотод ихэвчлэн 1.2–1.4, сургалтын утга)<br>` +
      `${ok(c2)} 2 ба түүнээс олон зайн босгоор бүртгэсэн (15) — одоо ${nfi(+P.thr)} м-т ${pc(sm.cov)} % хамрагдана<br>${ok(c3)} 1 ба 2 ээлжээр харьцуулсан (15)<br>` +
      `${ok(c4)} Газар дээр ${st.probes} цэгийн зай хэмжсэн (≥ 3, 10)<br>${ok(c5)} Хамгийн их ачаалалтай сургууль: С${sm.wq + 1} (${pc(sm.wl, 0)} %)${c5 ? "" : " — таны сонголт өөр"} (20)<br>` +
      `${ok(c6)} Газар ашиглалт, тойрог, зайн 3 зургийг харсан (15)<br>Хүртээмжгүй ${nfi(sm.und)} сурагч (${pc(1 - sm.cov)} %); нийт суудал ${nfi(sm.seats)}, сурагч ${nfi(sm.kt)}.`);
    X.step(5);
  }
  return {
    title: "Сургуулийн байршлын шинжилгээ: тойрог, зай, ачаалал",
    goal: "Зохиомол хотын 7 сургуулийн <b>тойрог</b>-ийг (хүүхэд бүр хамгийн ойр сургуульдаа) байгуулж, <b>Евклид ба явган замын зай</b>-г харьцуулах; суудал, ээлжээр <b>ачаалал</b>-ыг " +
      "тооцож, зайн босгоос алслагдсан <b>хүртээмжгүй бүс</b>-ийг илрүүлэх, хамгийн их ачаалалтай сургуулийг тодорхойлох.",
    kit: ["Зохиомол хот 4.8 × 3.2 км (100 м нүд)", "7 сургууль (суудал, ээлж)", "6–17 насны хүүхдийн тор", "Явган замын сүлжээ: гол, төмөр зам — саад", "Зайн хэмжигч (газар дээр дарна)"],
    theory: "<b>Тойрог:</b> нүд бүрийг хамгийн ойр сургуульд оноох (Вороной диаграмм — Евклидийн зайд). <b>Замын зай</b> нь гол, төмөр замыг гүүр, гарцаар л давна — " +
      "<b>тойруу замын коэф.</b> = замын зай / шулуун зай ≥ 1.<br><b>Ачаалал</b> = тойргийн сурагч / (суудал × ээлж); > 100 % бол хэт ачаалалтай.<br>" +
      "<b>Хамрагдалт</b> = босго зайд багтах сурагчийн хувь. Явган хүрэх зайн босго: бага ангид 500–800 м, дунд, ахлах ангид 1–1.5 км (сургалтын утга; норм улс, хотоор өөр).<br>" +
      "Хүүхдийн тоо, суудал, хот бүгд зохиомол — сургалтын утга.",
    safety: "Компьютерийн ажил. Хээрийн судалгаанд сургуулийн орчмын авто зам, явган хүний гарц, гэрэлтүүлгийг шалгахдаа замын хөдөлгөөний дүрэм баримтал; " +
      "сурагчдын гэрийн хаягийг хувийн мэдээлэл тул нэгтгэсэн (нүд, хороо) хэлбэрээр л ашиглана.",
    steps: ["Газар ашиглалт ба сургуулиудын байршлыг харж, тойргийн зурагт шилжинэ.", "Евклид ба замын зайгаар тооцож, тус бүрд «Хэмжилт бүртгэх» — гол, төмөр замын саадын нөлөөг харьцуулна.",
      "Зайн босгыг (500 м – 2 км) өөрчилж, хүртээмжгүй бүс (улаан зураас), хамрагдалтыг бүртгэнэ.", "Газар дээр 3+ цэг дарж хамгийн ойр сургууль хүртэлх Евклид ба замын зайг хэмжинэ.",
      "1 ба 2 ээлжээр ачааллыг харьцуулж, хамгийн их ачаалалтай сургуулийг сонгоно.", "«Дүгнэлт» — оноо, тоон үр дүн."],
    params: [
      { k: "dist", n: "Зай", opts: [["eu", "Евклидийн (шулуун) зай"], ["net", "Явган замын зай"]], v: "eu" },
      { k: "thr", n: "Явган зайн босго", opts: [[500, "500 м"], [800, "800 м"], [1000, "1 км"], [1500, "1.5 км"], [2000, "2 км"]], v: 1000 },
      { k: "sh", n: "Ээлж", opts: [[1, "1 ээлж"], [2, "2 ээлж"]], v: 1 },
      { k: "view", n: "Зураг", opts: [["catch", "Тойрог ба хүртээмжгүй бүс"], ["dist", "Хамгийн ойр сургууль хүртэлх зай"], ["lu", "Газар ашиглалт"]], v: "catch" },
      { k: "ans", n: "Хамгийн их ачаалалтай", opts: [["0", "— сонгоогүй"]].concat(Array.from({ length: NF }, (_, q) => [String(q + 1), "С" + (q + 1)])), v: "0" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ хот", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хамгийн ойр сургууль хүртэлх зай, м", y: "Хүрэх сурагч (хуримтлал), %", type: "line", yr: [0, 100], series: [{ n: "Евклид", c: "#2563eb" }, { n: "Замын зай", c: "#f97316" }] },
    cols: ["Хот", "Зай", "Босго, м", "Ээлж", "Хамрагдсан, %", "Хүртээмжгүй", "Дундаж зай, м", "Хэт ачаалал"],
    view: S.view,
    reset() { st.seed = seed0(); st.probes = 0; st.log = []; st.views = [P.view]; st.pv = null; mk.visible = false; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "view") { seen(st.views, P.view); paint(); X.step(0); return; }
      if (k === "ans") { X.step(4); return; }
      analyze(); X.step(k === "dist" ? 1 : k === "thr" ? 2 : 4);
    },
    onAction(k) {
      if (k === "rec") { X.row([sid(st.seed), P.dist === "net" ? "Зам" : "Евклид", +P.thr, +P.sh, +pc(sm.cov), Math.round(sm.und), Math.round(sm.mean), sm.over]);
        st.log.push([st.seed, P.dist, +P.thr, +P.sh]); if (st.log.length > 40) st.log.shift(); X.note(`Бүртгэв: хамрагдалт ${pc(sm.cov)} %`); X.step(1); }
      else if (k === "new") { st.seed = seed0(); st.pv = null; mk.visible = false; build(); X.note("Шинэ хот үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Хамрагдсан сурагч", pc(sm.cov), "%"], ["Хүртээмжгүй сурагч", nfi(sm.und)], ["Дундаж зай", md(sm.mean), "м"], ["Тойруу замын коэф.", nf(sm.det, 2)],
      ["Хэт ачаалалтай сургууль", String(sm.over ?? 0)], ["Хамгийн их ачаалал", sm.wq != null ? `С${sm.wq + 1}: ${pc(sm.wl, 0)} %` : "—"],
      ["Цэг: Евклид / зам", sm.p ? `${md(sm.p.e)} / ${md(sm.p.n)}` : "—", "м"], ["Цэгийн хүүхэд", sm.p ? nf(sm.p.kid, 0) : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, probes: st.probes, log: st.log, views: st.views, pv: st.pv }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.probes = Math.round(num(s.probes, 0, 1e6, 0)); st.views = arr(s.views, 3).filter((v) => ["catch", "dist", "lu"].includes(v));
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 4).map((r) => [okS(r[0]) ? r[0] : 1, oneOf(r[1], ["eu", "net"], "eu"), num(r[2], 0, 5000, 1000), num(r[3], 1, 2, 1)]);
      const pv = Array.isArray(s.pv) ? [Math.round(num(s.pv[0], 0, W - 1, 0)), Math.round(num(s.pv[1], 0, H - 1, 0))] : null;
      if (sd !== st.seed || !C) { st.seed = sd; st.pv = pv; build(); } else { st.pv = pv; analyze(); }
      if (!pv) { mk.visible = false; sm.p = null; }
    },
    dispose() { CC.clear(); },
  };
}

/* ======================= fac:hosp — эмнэлэг хүртэх хугацаа, нэг эмчид ногдох хүн ам, 2SFCA ======================= */
function facHosp(X, K, B, G) {
  const W = 48, H = 32, CELL = 250, NF = 5, P = X.p, PAL = catPal(NF), E5 = Math.exp(-0.5), ZN = (z) => `${z + 1}-р дүүрэг`;
  const st = { seed: seed0(), probes: 0, log: [], views: [], pv: null };
  let C = null, F = [], tD = [], tW = [], A = null, tn = null, Rj = [], Pc = [], zP = [], zr = [], za = [], sm = {}, cD = [], cW = [];
  const S = mkScene(X, K, G, W, H, CELL, { title: "Эмнэлгийн хүртээмж (2SFCA)", tag: "Хотын загвар — дарж хүртээмжийг хэмжинэ", pick: (i, j) => { st.probes++; probe(i, j); X.step(3); } });
  const BL = mkBld(X, K, G, S), sc = S.cs / 0.2, mods = [], lbs = [], col = K.inst(CYLG(K), NF), mk = S.T.mark(0, 0, "#2563eb", 0.8); mk.visible = false;
  for (let q = 0; q < NF; q++) { const m = K.put(hospM(K), 0, -5, 0, 0, sc); X.tag(m, `Эмнэлэг Э${q + 1}`); mods.push(m); lbs.push(K.label("Э" + (q + 1), [0, -5, 0], { wide: true })); }
  X.tag(col.mesh, "Багана: эмнэлгийн нийлүүлэлт/хэрэгцээний харьцаа Rⱼ (эмч / 1000 хүн)");
  function build() {
    C = mkCity(st.seed, W, H, CELL); const R = rx(hash(st.seed, 51)), ss = sites(C, R, NF, 9, (l, q) => (l === 2 || l === 3) && R() < 0.3 + C.pop[q] / C.pmax);
    const wt = ss.map(() => 0.5 + R()), ws = sum(wt), td = C.tot / 1000 * (0.8 + 0.5 * R());
    F = ss.map(([i, j], q) => { const doc = Math.max(12, Math.round(td * wt[q] / ws)); return { i, j, doc, bed: doc * (3 + R.int(0, 2)) }; });
    tD = F.map((f) => dNet(C, C.cd, f.i, f.j)); tW = F.map((f) => dNet(C, C.cw, f.i, f.j, WALK)); BL.set(C);
    F.forEach((f, q) => { const p = S.at(f.i, f.j); mods[q].position.copy(p); lbs[q].at([p.x, p.y + 0.55, p.z]); });
    curves(); analyze();
  }
  function curves() {
    const a = new Float64Array(32), b = new Float64Array(32); let pt = 0;
    for (let k = 0; k < C.n; k++) { const w = C.pop[k]; if (!(w > 0)) continue; pt += w; let x = BIG, y = BIG; for (let f = 0; f < NF; f++) { x = Math.min(x, tD[f][k]); y = Math.min(y, tW[f][k]); }
      a[Math.min(31, Math.ceil(x / 2))] += w; b[Math.min(31, Math.ceil(y / 2))] += w; }
    cD = []; cW = []; let s1 = 0, s2 = 0; for (let q = 0; q <= 30; q++) { s1 += a[q]; s2 += b[q]; cD.push([q * 2, +(s1 / pt * 100).toFixed(2)]); cW.push([q * 2, +(s2 / pt * 100).toFixed(2)]); }
  }
  function analyze() {
    const Tm = P.mode === "walk" ? tW : tD, d0 = +P.d0, gau = P.dec === "gau", sup = F.map((f) => (P.sup === "bed" ? f.bed : f.doc)), n = C.n;
    const wf = (t) => (t > d0 ? 0 : gau ? (Math.exp(-0.5 * (t / d0) ** 2) - E5) / (1 - E5) : 1);
    Pc = F.map((f, q) => { let s = 0; for (let k = 0; k < n; k++) { const w = wf(Tm[q][k]); if (w > 0) s += C.pop[k] * w; } return s; });
    Rj = Pc.map((s, q) => (s > 0 ? sup[q] / s : 0)); A = new Float32Array(n); tn = new Float32Array(n);
    let pt = 0, cov = 0, aw = 0, low = 0; const ratio = sum(sup) / C.tot * 1000;
    for (let k = 0; k < n; k++) { let a = 0, t = BIG; for (let q = 0; q < NF; q++) { const tt = Tm[q][k]; a += Rj[q] * wf(tt); t = Math.min(t, tt); } A[k] = a * 1000; tn[k] = t;
      const w = C.pop[k]; if (!(w > 0)) continue; pt += w; aw += w * A[k]; if (t <= d0) cov += w; if (A[k] < ratio * 0.5) low += w; }
    zP = new Array(9).fill(0); const zS = new Array(9).fill(0), zA = new Array(9).fill(0);
    for (let k = 0; k < n; k++) { const z = C.zone[k]; zP[z] += C.pop[k]; zA[z] += C.pop[k] * A[k]; } F.forEach((f, q) => { zS[C.zone[f.j * W + f.i]] += sup[q]; });
    zr = zP.map((p, z) => (p > 0 ? zS[z] / p * 1000 : 0)); za = zP.map((p, z) => (p > 0 ? zA[z] / p : Infinity)); const wz = argmin(za);
    const zv = za.filter(Number.isFinite), zmax = Math.max(...zv), zmin = Math.min(...zv);
    sm = { pt, cov: cov / pt, aw: aw / pt, low: low / pt, ratio, ppd: C.tot / sum(F.map((f) => f.doc)), wz, zmax, zmin, rng: zmin > 0 ? zmax / zmin : Infinity, p: sm.p, u: P.sup === "bed" ? "ор" : "эмч" };
    paint(); board(); X.plotSet(0, cD); X.plotSet(1, cW); X.chartCfg({ lines: [{ x: d0, n: "босго", c: "#dc2626" }] });
    if (st.pv) probe(st.pv[0], st.pv[1]);
  }
  function paint() {
    const v = P.view, c = S.oc, top = Math.max(1e-6, sm.ratio * 2), d0 = +P.d0;
    const fc = (k) => (C.lu[k] >= 6 ? null : v === "acc" ? (C.pop[k] > 0 ? cm("viridis", A[k] / top) : "#e7e5e4") : v === "time" ? cm("temp", tn[k] / 60)
      : cm("viridis", zr[C.zone[k]] / top));
    baseMap(S, C, c, { col: fc });
    if (v === "time") hatch(S, c, (k) => C.pop[k] > 0 && tn[k] > d0);
    borders(S, c, (k) => C.zone[k], "rgba(15,23,42,.85)", v === "dist" ? 3 : 1.6);
    if (v === "dist") C.zs.forEach(([x, y], z) => mlab(c, `${z + 1}`, x * S.sx, y * S.sy, 22));
    F.forEach((f, q) => { dot(c, f.i * S.sx, f.j * S.sy, 11, "#dc2626"); mlab(c, "Э" + (q + 1), f.i * S.sx, f.j * S.sy - 21, 17); });
    S.T.overlay(S.ocv); BL.paint((k) => (C.lu[k] >= 6 ? null : fc(k)));
    const rm = Math.max(...Rj) || 1; F.forEach((f, q) => { const p = S.at(f.i, f.j); col.set(q, p.x + S.cs * 1.15, p.y, p.z, S.cs * 0.2, 0.1 + 0.7 * Rj[q] / rm, S.cs * 0.2);
      col.color(q, Rj[q] * 1000 < sm.ratio * 0.8 ? "#dc2626" : Rj[q] * 1000 > sm.ratio * 1.2 ? "#16a34a" : "#d97706"); });
  }
  function board() {
    const c = S.brd.ctx, u = sm.u; bHead(c, "Эмнэлэг: 2SFCA-ийн 1-р шат", `${P.mode === "walk" ? "явган" : "тээврээр"} ≤ ${P.d0} мин · ${P.dec === "gau" ? "Гаусс" : "хоёртын"}`);
    const rows = F.map((f, q) => [[`Э${q + 1}`, PAL[q]], nfi(f.doc), nfi(f.bed), nf(Pc[q] / 1000, 0), nf(Rj[q] * 1000, 2), Rj[q] > 0 ? nfi(1 / Rj[q]) : "—"]);
    bTab(c, 18, 74, [["Эмнэлэг", 150], ["Эмч", 120, "r"], ["Ор", 120, "r"], ["Хамрах, мян", 190, "r"], [`Rⱼ, ${u}/1000`, 200, "r"], [`Хүн / ${u}`, 208, "r"]], rows, { rh: 50, s: 24 });
    lines(c, [`Хот: ${nfi(sm.ppd)} хүн / эмч · ${nf(sm.ratio, 2)} ${u} / 1000 хүн`, `2SFCA дундаж A = ${nf(sm.aw, 2)}; ${ZN(sm.wz)} хамгийн бага (${nf(sm.zmin, 2)})`,
      [`Дүүргийн ялгаа ${md(sm.rng, 1)} дахин · A < ½ дундаж: ${pc(sm.low)} % хүн ам`, "#334155"]], 18, 428, 44, 25);
    S.brd.dirty();
  }
  function probe(i, j) {
    if (!C) return; const k = j * W + i; let fd = 0, fw = 0; for (let f = 1; f < NF; f++) { if (tD[f][k] < tD[fd][k]) fd = f; if (tW[f][k] < tW[fw][k]) fw = f; }
    st.pv = [i, j]; sm.p = { a: A[k], td: tD[fd][k], tw: tW[fw][k], fd, z: C.zone[k] }; mk.visible = true; S.T.place(mk, i, j);
  }
  function score() {
    const L0 = st.log.filter((r) => r[0] === st.seed), d0s = new Set(L0.map((r) => r[2])), decs = new Set(L0.map((r) => r[3])), mds = new Set(L0.map((r) => r[1]));
    const c1 = d0s.size >= 2, c2 = decs.size >= 2, c3 = mds.size >= 2, c4 = st.probes >= 3, c5 = +P.ans === sm.wz + 1, c6 = st.views.includes("acc") && st.views.includes("dist");
    const s = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 10 : 0) + (c5 ? 20 : 0) + (c6 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${s}/100</b><br>${ok(c1)} 2+ хугацааны босгоор 2SFCA бүртгэсэн (20)<br>${ok(c2)} Хоёртын ба Гауссын бууралтыг харьцуулсан (15)<br>` +
      `${ok(c3)} Тээврийн ба явган хугацаагаар тооцсон (15) — ${P.d0} мин-д ${pc(sm.cov)} % хүн ам хүрнэ<br>${ok(c4)} ${st.probes} цэгт хүртээмж уншсан (≥ 3, 10)<br>` +
      `${ok(c5)} Хамгийн бага хүртээмжтэй: ${ZN(sm.wz)} (A = ${nf(sm.zmin, 2)} ${sm.u}/1000)${c5 ? "" : " — таны сонголт өөр"} (20)<br>` +
      `${ok(c6)} Дүүргийн энгийн харьцааг 2SFCA-тай тулгасан (20) — энгийн харьцаа эмнэлэггүй дүүрэгт 0 гэж гарна, 2SFCA хил давсан үйлчилгээг тооцно.<br>` +
      `Хот: ${nfi(sm.ppd)} хүн / эмч (лавлах: ДЭМБ-ын эрүүл мэндийн ажилтны доод босго ≈ 4.45 / 1000 — эмч, сувилагч, эх баригч нийлээд).`);
    X.step(5);
  }
  return {
    title: "Эмнэлгийн хүртээмж: хугацаа, нэг эмчид ногдох хүн ам, 2SFCA",
    goal: "Зохиомол хотын 5 эмнэлэг хүртэх <b>хугацаа</b>-г (тээвэр, явган) тооцож, <b>нэг эмчид ногдох хүн ам</b>-ыг олох; <b>хоёр шаттай хөвөгч талбайн арга (2SFCA)</b>-аар " +
      "нүд бүрийн хүртээмжийг (эмч / 1000 хүн) зураглаж, дүүргийн энгийн харьцаатай харьцуулан хамгийн дутагдалтай дүүргийг тодорхойлох.",
    kit: ["Зохиомол хот 12 × 8 км (250 м нүд)", "5 эмнэлэг (эмч, ор)", "Замын сүлжээ: 30 км/ц гол зам, 12 км/ц гудамж", "9 дүүрэг (энгийн харьцаа)", "Хүртээмжийн хэмжигч"],
    theory: "<b>2SFCA (Луо, Ван 2003).</b> 1-р шат: эмнэлэг j бүрийн хүрээнд (t ≤ d₀) орох хүн амаар R<sub>j</sub> = S<sub>j</sub> / Σ<sub>k</sub> P<sub>k</sub>·W(t<sub>kj</sub>). " +
      "2-р шат: нүд k-ийн хүртээмж A<sub>k</sub> = Σ<sub>j</sub> R<sub>j</sub>·W(t<sub>kj</sub>).<br>W — хоёртын (t ≤ d₀ бол 1) эсвэл Гауссын: W = (e<sup>−½(t/d₀)²</sup> − e<sup>−½</sup>)/(1 − e<sup>−½</sup>) " +
      "(ойр эмнэлэг илүү жинтэй — E2SFCA-ийн санаа).<br><b>Энгийн харьцаа</b> (эмч / дүүргийн хүн ам) нь хүмүүс дүүргийн хилийг давж эмчлүүлдгийг тооцдоггүй.<br>" +
      "Хугацаа: замын сүлжээгээр Дийкстра; гол, төмөр зам — гүүр, гарцаар. Хурд, эмчийн тоо — сургалтын утга.",
    safety: "Компьютерийн ажил. Яаралтай тусламжийн хүртээмжийг төлөвлөхдөө замын түгжрэл, өвлийн нөхцөл, шөнийн цагийг тусад нь шалгана; өвчтөний мэдээллийг нэгтгэсэн хэлбэрээр л ашиглана.",
    steps: ["Эмнэлгүүдийн байршил, эмч, орны тоо, хотын нэг эмчид ногдох хүн амыг уншина.", "Хугацааны босгыг (10–60 мин) өөрчилж, 2SFCA-ийн хүртээмжийн зургийг бүртгэнэ.",
      "Хоёртын ↔ Гауссын бууралт, тээвэр ↔ явган хугацааг сольж бүртгэнэ.", "Газар дээр 3+ цэг дарж хүртээмж A, хамгийн ойр эмнэлэг хүртэх хугацааг уншина.",
      "Дүүргийн энгийн харьцааны зургийг 2SFCA-тай харьцуулж, хамгийн дутагдалтай дүүргийг сонгоно.", "«Дүгнэлт» — оноо, харьцуулалт."],
    params: [
      { k: "mode", n: "Хөдөлгөөн", opts: [["drive", "Тээврээр (замын сүлжээ)"], ["walk", "Явган (4.5 км/ц)"]], v: "drive" },
      { k: "d0", n: "Хүрээний хугацаа d₀", opts: [[10, "10 мин"], [15, "15 мин"], [20, "20 мин"], [30, "30 мин"], [45, "45 мин"], [60, "60 мин"]], v: 20 },
      { k: "dec", n: "Зайн бууралт", opts: [["bin", "Хоёртын (2SFCA)"], ["gau", "Гауссын (E2SFCA маягийн)"]], v: "bin" },
      { k: "sup", n: "Нийлүүлэлт", opts: [["doc", "Эмчийн тоо"], ["bed", "Орны тоо"]], v: "doc" },
      { k: "view", n: "Зураг", opts: [["acc", "2SFCA хүртээмж A"], ["time", "Хамгийн ойр эмнэлэг хүртэх хугацаа"], ["dist", "Дүүргийн энгийн харьцаа"]], v: "acc" },
      { k: "ans", n: "Хамгийн дутагдалтай дүүрэг", opts: [["0", "— сонгоогүй"]].concat(Array.from({ length: 9 }, (_, z) => [String(z + 1), ZN(z)])), v: "0" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ хот", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хамгийн ойр эмнэлэг хүртэх хугацаа, мин", y: "Хүрэх хүн ам (хуримтлал), %", type: "line", yr: [0, 100], series: [{ n: "Тээврээр", c: "#2563eb" }, { n: "Явган", c: "#f97316" }] },
    cols: ["Хот", "Хөдөлгөөн", "d₀, мин", "Бууралт", "Хүрэх хүн ам, %", "Дундаж A", "Хамгийн бага дүүрэг", "Ялгаа, дахин"],
    view: S.view,
    reset() { st.seed = seed0(); st.probes = 0; st.log = []; st.views = [P.view]; st.pv = null; mk.visible = false; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "view") { seen(st.views, P.view); paint(); X.step(4); return; }
      if (k === "ans") { X.step(4); return; }
      analyze(); X.step(k === "d0" ? 1 : 2);
    },
    onAction(k) {
      if (k === "rec") { X.row([sid(st.seed), P.mode === "walk" ? "Явган" : "Тээвэр", +P.d0, P.dec === "gau" ? "Гаусс" : "Хоёртын", +pc(sm.cov), +nf(sm.aw, 3), ZN(sm.wz), md(sm.rng, 1)]);
        st.log.push([st.seed, P.mode, +P.d0, P.dec]); if (st.log.length > 40) st.log.shift(); X.note(`Бүртгэв: A = ${nf(sm.aw, 2)}`); X.step(1); }
      else if (k === "new") { st.seed = seed0(); st.pv = null; mk.visible = false; build(); X.note("Шинэ хот үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Нэг эмчид ногдох хүн", nfi(sm.ppd)], [`Хотын харьцаа, ${sm.u}/1000`, nf(sm.ratio, 2)], ["2SFCA дундаж A", nf(sm.aw, 2)], [`${P.d0} мин-д хүрэх хүн ам`, pc(sm.cov), "%"],
      ["Дутагдалтай (A < ½) хүн ам", pc(sm.low), "%"], ["Хамгийн бага дүүрэг", sm.wz != null ? ZN(sm.wz) : "—"],
      ["Цэг: A", sm.p ? nf(sm.p.a, 2) : "—"], ["Цэг: тээвэр / явган", sm.p ? `${md(sm.p.td, 1)} / ${md(sm.p.tw, 0)}` : "—", "мин"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, probes: st.probes, log: st.log, views: st.views, pv: st.pv }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.probes = Math.round(num(s.probes, 0, 1e6, 0)); st.views = arr(s.views, 3).filter((v) => ["acc", "time", "dist"].includes(v));
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 4).map((r) => [okS(r[0]) ? r[0] : 1, oneOf(r[1], ["drive", "walk"], "drive"), num(r[2], 0, 90, 20), oneOf(r[3], ["bin", "gau"], "bin")]);
      const pv = Array.isArray(s.pv) ? [Math.round(num(s.pv[0], 0, W - 1, 0)), Math.round(num(s.pv[1], 0, H - 1, 0))] : null;
      if (sd !== st.seed || !C) { st.seed = sd; st.pv = pv; build(); } else { st.pv = pv; analyze(); }
      if (!pv) { mk.visible = false; sm.p = null; }
    },
    dispose() { CC.clear(); },
  };
}
M.fac = (X, K, B, G, D, sub) => (sub === "hosp" ? facHosp(X, K, B, G) : facSchool(X, K, B, G));

/* ======================= plan:school | plan:hosp — p-медиан, MCLP, шунахай ба бүх хослолын оновч ======================= */
const PCFG = {
  school: { cell: 100, nE: 3, code: "С", obj: "сургууль", objG: "сургуулийн", demN: "6–17 насны хүүхэд", S: [[500, "500 м"], [800, "800 м"], [1000, "1 км"], [1500, "1.5 км"]], S0: 800, u: "м", cap: 5000,
    met: [["eu", "Евклидийн зай"], ["net", "Явган замын зай"]], title: "Сургуулийн байршлын төлөвлөлт: p-медиан ба хамрах хүрээ",
    kit: "Зохиомол хот 4.8 × 3.2 км (100 м нүд), одоогийн 3 сургууль", model: schoolM },
  hosp: { cell: 250, nE: 2, code: "Э", obj: "эмнэлэг", objG: "эмнэлгийн", demN: "хүн ам (ахмадыг жинлэж болно)", S: [[10, "10 мин"], [15, "15 мин"], [20, "20 мин"], [30, "30 мин"]], S0: 15, u: "мин", cap: 90,
    met: [["drive", "Тээврийн хугацаа"], ["walk", "Явган хугацаа"]], title: "Эмнэлгийн байршлын төлөвлөлт: хүртээмж ба хүн ам",
    kit: "Зохиомол хот 12 × 8 км (250 м нүд), одоогийн 2 эмнэлэг", model: hospM },
};
M.plan = (X, K, B, G, D, sub) => {
  const SK = sub === "hosp" ? "hosp" : "school", Q = PCFG[SK], HS = SK === "hosp", W = 48, H = 32, NC = 16, P = X.p, met = Q.met.map((m) => m[0]);
  const st = { seed: seed0(), sel: [], log: [], shown: false, probes: 0 };
  let C = null, E = [], Cd = [], wc = null, idx = null, dEx = [], dC = [], sm = {}, best = null, greedy = null, base = 0, user = 0, cur = null;
  const S = mkScene(X, K, G, W, H, Q.cell, { title: "Байршлын хувилбарууд", tag: "Хотын загвар — сул талбай (Б) дээр дарж шинэ байршил сонгоно", pick: (i, j) => pickAt(i, j) });
  const BL = mkBld(X, K, G, S), scl = S.cs / 0.2, exM = [], newM = [], pins = K.inst(CYLG(K), NC), heads = K.inst(K.ballGeo(), NC);
  const rings = K.inst(K.geo("gloc-ring", () => new T.TorusGeometry(1, 0.12, 8, 28).rotateX(Math.PI / 2)), NC);
  for (let q = 0; q < Q.nE; q++) { const m = K.put(Q.model(K), 0, -5, 0, 0, scl); X.tag(m, `Одоогийн ${Q.obj} ${Q.code}${q + 1}`); exM.push(m); }
  for (let q = 0; q < 4; q++) { const m = K.put(Q.model(K), 0, -5, 0, 0, scl * 0.9); m.visible = false; X.tag(m, `Шинэ ${Q.obj} (таны сонголт)`); newM.push(m); }
  X.tag(heads.mesh, "Сул талбай (байршлын хувилбар) — дарж сонгоно"); X.tag(rings.mesh, "Оновчтой байршил (бүх хослолоор)");
  const dist = (i, j) => (HS ? (P.met === "walk" ? dNet(C, C.cw, i, j, WALK) : dNet(C, C.cd, i, j)) : P.met === "net" ? dNet(C, C.cw, i, j) : dEuc(C, i, j));
  function build() {
    C = mkCity(st.seed, W, H, Q.cell); const R = rx(hash(st.seed, 61, HS ? 2 : 1));
    E = sites(C, R, Q.nE, 10, (l, q) => (l === 2 || l === 3) && R() < 0.15 + C.pop[q] / C.pmax);
    Cd = sites(C, R, NC, 4.5, (l) => l === 0 || l === 1 || l === 2 || l === 4, E);
    BL.set(C); E.forEach(([i, j], q) => exM[q].position.copy(S.at(i, j)));
    Cd.forEach(([i, j], q) => { const p = S.at(i, j); pins.set(q, p.x, p.y, p.z, S.cs * 0.05, 0.32, S.cs * 0.05); pins.color(q, "#475569"); });
    distances();
  }
  function distances() {
    const D0 = E.map(([i, j]) => dist(i, j)), DC = Cd.map(([i, j]) => dist(i, j)), m0 = []; const ws = new Float32Array(C.n);
    for (let k = 0; k < C.n; k++) { const w = HS ? C.pop[k] + (P.wt === "old" ? 2 * C.old[k] : 0) : C.kid[k]; ws[k] = w; if (w > 0.01) m0.push(k); }
    idx = Int32Array.from(m0); const m = idx.length; wc = new Float32Array(m); dEx = new Float32Array(m); dC = DC.map(() => new Float32Array(m));
    for (let q = 0; q < m; q++) { const k = idx[q]; wc[q] = ws[k]; let b = BIG; for (const d of D0) b = Math.min(b, d[k]); dEx[q] = Math.min(b, Q.cap * 4);
      DC.forEach((d, c) => { dC[c][q] = Math.min(d[k], Q.cap * 4); }); }
    sm.wt = sum(wc); optimize();
  }
  const val = (cu) => { const m = wc.length, Sv = +P.S; let s = 0; if (P.obj === "mclp") { for (let q = 0; q < m; q++) if (cu[q] <= Sv) s += wc[q]; return s / sm.wt; }
    for (let q = 0; q < m; q++) s += wc[q] * Math.min(cu[q], Q.cap); return s / sm.wt; };
  const better = (a, b) => (P.obj === "mclp" ? a > b + 1e-12 : a < b - 1e-12);
  const minOf = (sel) => { const m = wc.length, o = Float32Array.from(dEx); for (const c of sel) { const d = dC[c]; for (let q = 0; q < m; q++) if (d[q] < o[q]) o[q] = d[q]; } return o; };
  function optimize() {
    const p = +P.p, m = wc.length, buf = Array.from({ length: p }, () => new Float32Array(m)); let bv = P.obj === "mclp" ? -1 : Infinity, bs = [], ncomb = 0;
    const rec = (start, dep, cu, sel) => { if (dep === p) { ncomb++; const v = val(cu); if (better(v, bv)) { bv = v; bs = sel.slice(); } return; }
      for (let c = start; c <= NC - (p - dep); c++) { const nx = buf[dep], d = dC[c]; for (let q = 0; q < m; q++) nx[q] = d[q] < cu[q] ? d[q] : cu[q]; sel.push(c); rec(c + 1, dep + 1, nx, sel); sel.pop(); } };
    rec(0, 0, dEx, []); best = { v: bv, s: bs, n: ncomb }; base = val(dEx);
    const gs = []; let gv = base;
    for (let t = 0; t < p; t++) { let bc = -1, bvv = P.obj === "mclp" ? -1 : Infinity;
      for (let c = 0; c < NC; c++) { if (gs.includes(c)) continue; const v = val(minOf(gs.concat(c))); if (better(v, bvv)) { bvv = v; bc = c; } }
      if (bc < 0) break; gs.push(bc); gv = bvv; }
    greedy = { v: gv, s: gs }; evalUser();
  }
  function evalUser() {
    st.sel = st.sel.filter((c) => c >= 0 && c < NC).slice(-(+P.p)); cur = minOf(st.sel); user = val(cur); const Sv = +P.S; let cv = 0, sd = 0;
    for (let q = 0; q < wc.length; q++) { if (cur[q] <= Sv) cv += wc[q]; sd += wc[q] * Math.min(cur[q], Q.cap); }
    const gap = P.obj === "mclp" ? (best.v > 0 ? (best.v - user) / best.v : 0) : best.v > 0 ? (user - best.v) / best.v : 0;
    sm = Object.assign(sm, { cov: cv / sm.wt, mean: sd / sm.wt, gap: Math.max(0, gap) }); paint(); board(); bars();
  }
  const fmtV = (v) => (P.obj === "mclp" ? pc(v) + " %" : md(v, HS ? 1 : 0) + " " + Q.u), cn = (c) => "Б" + (c + 1);
  function paint() {
    const c = S.oc, Sv = +P.S, wm = Math.max(...wc) || 1, full = new Float32Array(C.n).fill(BIG); for (let q = 0; q < idx.length; q++) full[idx[q]] = cur[q];
    const wv = new Float32Array(C.n); for (let q = 0; q < idx.length; q++) wv[idx[q]] = wc[q];
    baseMap(S, C, c, { col: (k) => (C.lu[k] >= 6 ? null : wv[k] > 0 ? cm("heat", 0.15 + 0.8 * Math.sqrt(wv[k] / wm)) : "#eceae0") });
    hatch(S, c, (k) => wv[k] > 0 && full[k] > Sv, "rgba(30,64,175,.85)");
    E.forEach(([i, j], q) => { dot(c, i * S.sx, j * S.sy, 11, "#111827"); mlab(c, Q.code + (q + 1), i * S.sx, j * S.sy - 21, 16); });
    Cd.forEach(([i, j], q) => { const u = st.sel.includes(q), o = st.shown && best.s.includes(q); if (o) dot(c, i * S.sx, j * S.sy, 15, null, "#f59e0b", 5);
      dot(c, i * S.sx, j * S.sy, 9, u ? "#2563eb" : "#ffffff", "#1e293b", 2); mlab(c, cn(q), i * S.sx, j * S.sy + 20, 14); });
    S.T.overlay(S.ocv); BL.paint((k) => (full[k] < BIG && wv[k] > 0 ? (full[k] <= Sv ? "#86efac" : "#93c5fd") : null));
    let u = 0; Cd.forEach(([i, j], q) => { const p = S.at(i, j), us = st.sel.includes(q), o = st.shown && best.s.includes(q);
      heads.set(q, p.x, p.y + 0.34, p.z, S.cs * 0.16); heads.color(q, us && o ? "#16a34a" : us ? "#2563eb" : o ? "#f59e0b" : "#e2e8f0");
      if (o) { rings.set(q, p.x, p.y + 0.02, p.z, S.cs * 0.9, S.cs * 0.9, S.cs * 0.9); rings.color(q, "#f59e0b"); } else rings.hide(q);
      if (us && u < 4) { newM[u].position.set(p.x + S.cs * 0.6, p.y, p.z); newM[u].visible = true; u++; } });
    for (; u < 4; u++) newM[u].visible = false;
  }
  function board() {
    const c = S.brd.ctx, p = +P.p; bHead(c, P.obj === "mclp" ? "Хамрах хүрээний дээд (MCLP)" : "p-медиан: жинлэсэн дундаж зай", `p = ${p} · ${Q.u === "м" ? "" : "≤ "}${P.S} ${Q.u}`);
    const rows = [["Одоогийн байдал", "—", fmtV(base)], [`Таны (${st.sel.map(cn).join(", ") || "сонгоогүй"})`, `${st.sel.length}/${p}`, fmtV(user)],
      [`Шунахай (${greedy.s.map(cn).join(", ")})`, String(greedy.s.length), fmtV(greedy.v)],
      [st.shown ? `Оновч (${best.s.map(cn).join(", ")})` : "Оновч — «Оновч харуулах»", String(p), st.shown ? fmtV(best.v) : "?"]];
    bTab(c, 18, 76, [["Хувилбар", 620], ["Тоо", 120, "r"], [P.obj === "mclp" ? "Хамрагдалт" : "Дундаж", 248, "r"]], rows, { rh: 56, s: 25, hi: 1 });
    lines(c, [`Нийт хэрэгцээ: ${nfi(sm.wt)} (${Q.demN})`, `Таны хувилбар: дундаж ${md(sm.mean, HS ? 1 : 0)} ${Q.u} · ≤ ${P.S} ${Q.u}: ${pc(sm.cov)} %`,
      [st.shown ? `Оновчоос зөрүү ${pc(sm.gap)} % · ${nfi(best.n)} хослол шалгасан` : "Эхлээд өөрөө сонгоод, дараа нь оновчтой тулга", "#334155"]], 18, 412, 50, 26);
    S.brd.dirty();
  }
  function bars() {
    const L0 = [["Одоо", base, "#94a3b8"], ["Таны", user, "#2563eb"], ["Шунахай", greedy.v, "#a855f7"]]; if (st.shown) L0.push(["Оновч", best.v, "#f59e0b"]);
    X.bars(L0.map(([n, v, c]) => [n, +(P.obj === "mclp" ? v * 100 : v).toFixed(2), c]));
    X.chartCfg({ y: P.obj === "mclp" ? `≤ ${P.S} ${Q.u} хамрагдалт, %` : `Жинлэсэн дундаж зай, ${Q.u}` });
  }
  function toggle(c) { const i = st.sel.indexOf(c); if (i >= 0) st.sel.splice(i, 1); else { st.sel.push(c); if (st.sel.length > +P.p) st.sel.shift(); } evalUser(); X.step(1); }
  function pickAt(i, j) { if (!C) return; let b = -1, bd = 3; Cd.forEach(([a, bb], q) => { const d = Math.hypot(a - i, bb - j); if (d < bd) { bd = d; b = q; } });
    if (b >= 0) { st.probes++; toggle(b); X.setParam("site", String(b + 1)); } }
  function score() {
    const L0 = st.log.filter((r) => r[0] === st.seed), pm = L0.filter((r) => r[1] === "pmed"), mc = L0.filter((r) => r[1] === "mclp");
    const c1 = pm.some((r) => r[5] <= 0.03), c2 = mc.some((r) => r[5] <= 0.03), c3 = new Set(L0.map((r) => r[2])).size >= 2, c4 = new Set(mc.map((r) => r[3])).size >= 2, c5 = st.shown, c6 = L0.length >= 4;
    const s = (c1 ? 25 : 0) + (c2 ? 25 : 0) + (c3 ? 15 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0) + (c6 ? 10 : 0);
    X.result(`<b>Дүгнэлт — ${s}/100</b><br>${ok(c1)} p-медиан: оновчоос ≤ 3 % зөрүүтэй хувилбар бүртгэсэн (25)<br>${ok(c2)} MCLP: оновчоос ≤ 3 % зөрүүтэй хувилбар бүртгэсэн (25)<br>` +
      `${ok(c3)} 2+ өөр p-ээр бүртгэсэн — нэмэлт ${Q.obj} бүрийн ахиц буурдаг (15)<br>${ok(c4)} MCLP-д 2+ хамрах зайгаар бүртгэсэн (15)<br>${ok(c5)} Шунахай ба бүх хослолын оновчийг харьцуулсан (10)<br>` +
      `${ok(c6)} ${L0.length} хувилбар бүртгэсэн (≥ 4, 10)<br>Одоо: таны ${fmtV(user)}, шунахай ${fmtV(greedy.v)}, оновч ${fmtV(best.v)} (${nfi(best.n)} хослол).`);
    X.step(5);
  }
  return {
    title: Q.title,
    goal: `Шинэ ${Q.objG} байршлыг 16 сул талбайгаас сонгох: <b>p-медиан</b> (хэрэгцээгээр жинлэсэн дундаж ${HS ? "хугацааг" : "зайг"} багасгах) ба <b>хамрах хүрээний дээд (MCLP)</b> ` +
      `(босго ${HS ? "хугацаанд" : "зайд"} багтах хэрэгцээг ихэсгэх) зорилгоор өөрөө сонгож, <b>шунахай арга</b> ба <b>бүх хослолын оновч</b>-той тулгах.`,
    kit: [Q.kit, "16 сул талбай (Б1–Б16)", `Хэрэгцээний тор: ${Q.demN}`, "Бүх хослолын оновч (C(16, p) ≤ 1820)", "Шунахай (greedy) арга"],
    theory: "<b>p-медиан (Хакими 1964):</b> min Σ<sub>k</sub> w<sub>k</sub>·min<sub>j∈S</sub> d<sub>kj</sub>, |S| = p — нийт (дундаж) явах зайг багасгана; хотын захын цөөн хүнийг орхиж болно.<br>" +
      "<b>MCLP (Черч, Ревелл 1974):</b> max Σ<sub>k</sub> w<sub>k</sub>·[min<sub>j∈S</sub> d<sub>kj</sub> ≤ S] — босго дотор хамрагдах хэрэгцээг ихэсгэнэ.<br>" +
      "<b>Шунахай арга:</b> хамгийн их сайжруулалт өгөх байршлыг нэг нэгээр нэмнэ — хурдан ч оновч биш байж болно. Энд бүх C(16, p) хослолыг шалгаж жинхэнэ оновчийг олно.<br>" +
      (HS ? "Ахмад настныг (65+) ×3 жинлэх нь эмнэлгийн хэрэгцээ насаар ялгаатайг тусгана. " : "Хэрэгцээ = 6–17 насны хүүхэд. ") + "Хот, хэрэгцээ — зохиомол, сургалтын утга.",
    safety: "Компьютерийн ажил. Бодит байршил сонгоход газрын өмчлөл, инженерийн шугам, үерийн бүс, хөрс, хөрш барилгын сүүдрийг заавал шалгана; оновчтой цэг ч хууль, нийгмийн хэлэлцүүлгээр батлагдана.",
    steps: ["Одоогийн байдал, хэрэгцээний зураг (улаан → их), хамрагдаагүй хэсгийг (цэнхэр зураас) харна.", "Сул талбай дээр дарж (эсвэл жагсаалтаас) p байршлыг сонгож, «Хувилбар бүртгэх».",
      "p-ийг 1 → 4 болгож, нэмэлт байгууламж бүрийн ахиц хэрхэн буурахыг бүртгэнэ.", "Зорилгыг MCLP болгож, хамрах босгыг өөрчлөн сонголтоо дахин хийнэ.",
      "«Оновч харуулах» — шунахай ба бүх хослолын оновчтой тулгана.", "«Дүгнэлт» — оноо, харьцуулалт."],
    params: [
      { k: "obj", n: "Зорилго", opts: [["pmed", "p-медиан (дундаж зай багасгах)"], ["mclp", "Хамрах хүрээний дээд (MCLP)"]], v: "pmed" },
      { k: "p", n: "Шинэ байгууламжийн тоо p", opts: [[1, "1"], [2, "2"], [3, "3"], [4, "4"]], v: 2 },
      { k: "S", n: HS ? "Хамрах хугацаа" : "Хамрах зай", opts: Q.S, v: Q.S0 },
      { k: "met", n: HS ? "Хугацаа" : "Зай", opts: Q.met, v: Q.met[HS ? 0 : 1][0] },
      ...(HS ? [{ k: "wt", n: "Хэрэгцээний жин", opts: [["pop", "Нийт хүн ам"], ["old", "Ахмад настан (65+) ×3"]], v: "pop" }] : []),
      { k: "site", n: "Байршил (жагсаалт)", opts: Array.from({ length: NC }, (_, q) => [String(q + 1), "Б" + (q + 1)]), v: "1" },
      { k: "show", n: "Оновчийг газрын зурагт харуулах", bool: true, v: false },
    ],
    actions: [{ k: "tog", n: "Байршил сонгох / болих", icon: "plus", pri: true }, { k: "rec", n: "Хувилбар бүртгэх", icon: "rec" }, { k: "opt", n: "Оновч харуулах", icon: "eye" },
      { k: "clr", n: "Сонголт цэвэрлэх", icon: "x" }, { k: "new", n: "Шинэ хот", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хувилбар", y: "Жинлэсэн дундаж зай", type: "line", series: [] },
    cols: ["Хот", "Зорилго", "p", `Босго, ${Q.u}`, "Сонголт", "Дундаж", "Хамрагдалт, %", "Оновчоос, %"],
    view: S.view,
    reset() { st.seed = seed0(); st.sel = []; st.log = []; st.shown = !!P.show; st.probes = 0; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "site") return;
      if (k === "show") { if (P.show) st.shown = true; evalUser(); X.step(4); return; }
      if (k === "met" || k === "wt") distances(); else optimize();
      X.step(k === "p" ? 2 : k === "obj" || k === "S" ? 3 : 0);
    },
    onAction(k) {
      if (k === "tog") toggle(Math.round(num(+P.site, 1, NC, 1)) - 1);
      else if (k === "clr") { st.sel = []; evalUser(); }
      else if (k === "opt") { st.shown = true; X.setParam("show", true); evalUser(); X.step(4); X.note(`Оновч: ${best.s.map(cn).join(", ")} — ${fmtV(best.v)}`); }
      else if (k === "rec") { X.row([sid(st.seed), P.obj === "mclp" ? "MCLP" : "p-медиан", +P.p, +P.S, st.sel.map(cn).join(" ") || "—", +md(sm.mean, 1) || 0, +pc(sm.cov), +pc(sm.gap)]);
        st.log.push([st.seed, P.obj, +P.p, +P.S, st.sel.length, +sm.gap.toFixed(4)]); if (st.log.length > 40) st.log.shift(); X.note(`Бүртгэв: оновчоос ${pc(sm.gap)} %`); X.step(1); }
      else if (k === "new") { st.seed = seed0(); st.sel = []; build(); X.note("Шинэ хот үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Таны сонголт", st.sel.map(cn).join(", ") || "—"], [P.obj === "mclp" ? "Таны хамрагдалт" : "Таны дундаж", fmtV(user)], ["Одоогийн байдал", fmtV(base)],
      ["Шунахай арга", fmtV(greedy?.v)], ["Оновч", st.shown ? fmtV(best?.v) : "нуусан"], ["Оновчоос зөрүү", st.shown ? pc(sm.gap) : "—", st.shown ? "%" : ""],
      [`≤ ${P.S} ${Q.u} хамрагдалт`, pc(sm.cov), "%"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, sel: st.sel, log: st.log, shown: st.shown, probes: st.probes }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.sel = [...new Set(arr(s.sel, 4).map((v) => Math.round(num(v, 0, NC - 1, 0))))]; st.shown = s.shown === true; st.probes = Math.round(num(s.probes, 0, 1e6, 0));
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 6).map((r) => [okS(r[0]) ? r[0] : 1, oneOf(r[1], ["pmed", "mclp"], "pmed"), num(r[2], 1, 4, 1), num(r[3], 0, 5000, 0),
        num(r[4], 0, 4, 0), num(r[5], 0, 10, 1)]);
      if (sd !== st.seed || !C) { st.seed = sd; build(); } else evalUser();
    },
    dispose() { CC.clear(); },
  };
};

/* ======================= udens — хотын нягтын профиль, Кларкийн загвар ======================= */
const UCITY = [
  { n: "Моноцентр нягт хот", s: "Моноцентр", D0: 300, b: 0.42 },
  { n: "Тархмал (тэлэлттэй) хот", s: "Тархмал", D0: 85, b: 0.16 },
  { n: "Олон төвт хот", s: "Олон төвт", D0: 170, b: 0.4, subs: [[7.5, 0.6, 150, 0.6], [8.5, 2.8, 120, 0.6], [6.5, 4.6, 90, 0.7]] },
  { n: "Гэр хороололтой хот", s: "Гэр хороолол", D0: 260, b: 0.62, belt: [4.5, 10.5, 34] },
];
const UW = 49, UCELL = 500, UHA = UCELL * UCELL / 1e4, URMAX = 12;
const UC = new Map();
function mkUcity(seed, q) {
  const key = seed + "|" + q; let U = UC.get(key); if (U) return U;
  const Cq = UCITY[q], R = rx(hash(seed, 71, q)), Nz = noise(hash(seed, 72, q)), n = UW * UW, c0 = (UW - 1) / 2, D0 = Cq.D0 * (0.88 + 0.24 * R()), b = Cq.b * (0.88 + 0.24 * R());
  const pop = new Float32Array(n), land = new Uint8Array(n), ger = new Uint8Array(n), rr = new Float32Array(n), rp = R() * TAU, ra = 0.8 + R();
  for (let j = 0; j < UW; j++) for (let i = 0; i < UW; i++) {
    const k = j * UW + i, x = (i - c0) * UCELL / 1000, y = (j - c0) * UCELL / 1000, r = Math.hypot(x, y); rr[k] = r;
    const wat = Math.abs(y - 2.2 - ra * Math.sin(x / 4 + rp)) < 0.3; land[k] = wat ? 0 : 1; if (wat) continue;
    let d = D0 * Math.exp(-b * r); for (const [sr, sa, sd, sb] of Cq.subs || []) d += sd * Math.exp(-sb * Math.hypot(x - sr * Math.cos(sa), y - sr * Math.sin(sa)));
    if (Cq.belt && r > Cq.belt[0] && r < Cq.belt[1]) { const g = Cq.belt[2] * (0.75 + 0.5 * R()); if (g > d) { d = g; ger[k] = 1; } }
    if (r > 13) d *= Math.exp(-(r - 13)); if (Nz.n2(i / 3 + 11, j / 3 - 5) > 0.68) d *= 0.15;
    pop[k] = Math.max(0, d * (1 + 0.28 * Nz.fbm(i / 5, j / 5, { oct: 3 }))) * UHA;
  }
  U = { pop, land, ger, rr, D0, b, q }; UC.set(key, U); if (UC.size > 12) UC.delete(UC.keys().next().value); return U;
}
// цагирагийн нягт (хүн/га): [r0, r1) км, зөвхөн хуурай газар
function ringD(U, r0, r1) { let p = 0, a = 0; for (let k = 0; k < U.pop.length; k++) { const r = U.rr[k]; if (r >= r0 && r < r1 && U.land[k]) { p += U.pop[k]; a++; } } return a ? p / (a * UHA) : NaN; }
function clark(pts) { const v = pts.filter((p) => p[1] > 0); if (v.length < 3) return null; const f = BIZ.ols(v.map((p) => p[0]), v.map((p) => Math.log(p[1])));
  return f && f.ok ? { D0: Math.exp(f.b[0]), b: -f.b[1], r2: f.r2, n: v.length } : null; }
M.udens = (X, K, B, G) => {
  const P = X.p, n = UW * UW, c0 = (UW - 1) / 2;
  const st = { seed: seed0(), pts: [], fits: [], logv: false, ws: [], cities: [] };
  let U = null, sm = {}, fitC = null, truthB = [];
  const S = mkScene(X, K, G, UW, UW, UCELL, { title: "Нягтын профиль", tag: "Хотын нягтын загвар — дарж цэгийн нягт, төвөөс зайг хэмжинэ", pick: (i, j) => probe(i, j) });
  const bI = K.inst(K.boxGeo(), n), gI = K.inst(GERG(K), n), ring = K.trace(73, "#2563eb", 0.025), cen = S.T.mark(c0, c0, "#dc2626", 1.1), mk = S.T.mark(0, 0, "#2563eb", 0.8); mk.visible = false;
  X.tag(bI.mesh, "Хотын блок: өндөр ∝ хүн амын нягт (хүн/га)"); X.tag(gI.mesh, "Гэр хороолол (нам нягт)");
  const cs = S.cs, rkm = (i, j) => Math.hypot(i - c0, j - c0) * UCELL / 1000;
  function build() {
    U = mkUcity(st.seed, +P.city); truthB = UCITY.map((_, q) => { const V = mkUcity(st.seed, q), pts = []; for (let r = 0; r < URMAX; r += 1) pts.push([r + 0.5, ringD(V, r, r + 1)]); return clark(pts)?.b ?? 0; });
    for (let k = 0; k < n; k++) { const i = k % UW, j = (k / UW) | 0, p = S.at(i, j), d = U.pop[k] / UHA;
      if (!U.land[k] || d < 1) { bI.hide(k); gI.hide(k); continue; }
      if (U.ger[k]) { gI.set(k, p.x, p.y, p.z, cs * 0.42, cs * 0.36, cs * 0.42); gI.color(k, "#f8fafc"); bI.hide(k); }
      else { bI.set(k, p.x, p.y, p.z, cs * 0.72, 0.012 + 0.0042 * Math.min(d, 420), cs * 0.72); bI.color(k, cm("heat", 0.12 + 0.85 * Math.sqrt(Math.min(d, 400) / 400))); gI.hide(k); } }
    sm.cur = 0; paint(); board(); chart();
  }
  const rw = () => +P.w, nR = () => Math.floor(URMAX / rw() + 1e-9);
  function measure(kk) { const w = rw(), r0 = kk * w, D = ringD(U, r0, r0 + w); if (!st.pts.some((p) => Math.abs(p[0] - (r0 + w / 2)) < 1e-6)) st.pts.push([r0 + w / 2, +D.toFixed(3)]);
    st.pts.sort((a, b) => a[0] - b[0]); sm.cur = kk; return D; }
  const dcol = (d) => cm("heat", 0.12 + 0.85 * Math.sqrt(Math.min(d, 400) / 400));
  function paint() {
    const c = S.oc, w = rw(), kk = sm.cur ?? 0, pxk = S.sx / (UCELL / 1000);
    for (let k = 0; k < n; k++) { const d = U.pop[k] / UHA; cellR(S, c, k % UW, (k / UW) | 0, !U.land[k] ? "#7cc3ee" : d < 1 ? "#ece9dc" : U.ger[k] ? "#f2d49b" : dcol(d)); }
    const x0 = c0 * S.sx, y0 = c0 * S.sy; c.save(); c.fillStyle = "rgba(37,99,235,.16)"; c.beginPath(); c.arc(x0, y0, (kk + 1) * w * pxk, 0, TAU); c.arc(x0, y0, kk * w * pxk, 0, TAU, true); c.fill();
    c.strokeStyle = "rgba(15,23,42,.55)"; c.lineWidth = 1.4; for (let q = 1; q <= nR(); q++) { c.beginPath(); c.arc(x0, y0, q * w * pxk, 0, TAU); c.stroke(); }
    c.strokeStyle = "#1d4ed8"; c.lineWidth = 3.5; c.beginPath(); c.arc(x0, y0, (kk + 1) * w * pxk, 0, TAU); c.stroke(); c.restore();
    for (let q = 2; q <= URMAX; q += 2) mlab(c, q + " км", x0 + q * pxk, y0 - 8, 15);
    S.T.overlay(S.ocv); const R0 = (kk + 1) * w * 1000 / UCELL, pts = []; for (let a = 0; a <= 72; a++) { const t = a / 72 * TAU, i = c0 + R0 * Math.cos(t), j = c0 + R0 * Math.sin(t);
      const p = S.at(clamp(i, 0, UW - 1), clamp(j, 0, UW - 1), 0.03); pts.push([p.x, p.y, p.z]); } ring.set(pts);
  }
  function board() {
    const c = S.brd.ctx; bHead(c, "Нягтын профиль ба Кларкийн загвар", UCITY[+P.city].s);
    const x0 = 70, y0 = 80, w = 560, h = 390, lg = st.logv, Dm = 400, ylo = 1, yv = (d) => (lg ? Math.log10(Math.max(d, ylo)) / Math.log10(Dm) : Math.min(d, Dm) / Dm);
    c.fillStyle = "#ffffff"; c.fillRect(x0, y0, w, h); c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(x0, y0, w, h);
    for (let r = 0; r <= URMAX; r += 2) { const x = x0 + r / URMAX * w; tx(c, String(r), x, y0 + h + 18, { s: 19, w: 600, c: "#475569", a: "center" }); }
    (lg ? [1, 10, 100] : [0, 100, 200, 300, 400]).forEach((d) => { const y = y0 + h - yv(d) * h; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + w, y); c.stroke();
      tx(c, String(d), x0 - 8, y, { s: 18, w: 600, c: "#475569", a: "right" }); });
    tx(c, "Төвөөс зай, км", x0 + w / 2, y0 + h + 44, { s: 20, w: 700, c: "#334155", a: "center" });
    if (fitC) { c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.beginPath(); for (let q = 0; q <= 60; q++) { const r = q / 60 * URMAX, y = y0 + h - clamp(yv(fitC.D0 * Math.exp(-fitC.b * r)), 0, 1) * h;
      if (q) c.lineTo(x0 + r / URMAX * w, y); else c.moveTo(x0, y); } c.stroke(); }
    for (const [r, d] of st.pts) dot(c, x0 + r / URMAX * w, y0 + h - clamp(yv(d), 0, 1) * h, 7, "#2563eb", "#ffffff", 2);
    const rows = UCITY.map((u, q) => { const f = st.fits.filter((z) => z[0] === q).pop(); return [u.s, f ? nf(f[2], 0) : "—", f ? nf(f[3], 3) : "—", f ? nf(f[4], 2) : "—"]; });
    bTab(c, 650, 80, [["Хот", 150], ["D₀", 66, "r"], ["b", 80, "r"], ["R²", 66, "r"]], rows, { rh: 50, s: 21, hi: +P.city });
    lines(c, ["D = D₀·e^(−b·r)", [fitC ? `b = ${nf(fitC.b, 3)} /км` : "Загвар тохируулаагүй", "#b91c1c"],
      [fitC ? `хагас зай ${nf(Math.LN2 / fitC.b, 1)} км` : `${st.pts.length} цагираг хэмжсэн`, "#334155"]], 656, 360, 40, 23);
    S.brd.dirty();
  }
  function chart() {
    X.plotSet(0, st.pts.map((p) => [p[0], Math.max(p[1], 0.01)])); const L0 = [];
    if (fitC) for (let q = 0; q <= 48; q++) { const r = 0.25 + q / 48 * (URMAX - 0.25); L0.push([+r.toFixed(3), +(fitC.D0 * Math.exp(-fitC.b * r)).toFixed(3)]); }
    X.plotSet(1, L0); X.chartCfg({ logy: st.logv });
  }
  function fit() { const f = clark(st.pts); if (!f) { X.note("Загвар тохируулахад дор хаяж 3 цагираг хэмжинэ үү", true); return; } fitC = f;
    st.fits.push([+P.city, rw(), +f.D0.toFixed(2), +f.b.toFixed(4), +f.r2.toFixed(4), f.n]); if (st.fits.length > 24) st.fits.shift(); seen(st.cities, +P.city);
    X.row([UCITY[+P.city].s, "Кларк", `${f.n} цагираг`, +f.D0.toFixed(1), +f.b.toFixed(3), +f.r2.toFixed(3), +(Math.LN2 / f.b).toFixed(2)]);
    X.note(`Кларк: D₀ = ${nf(f.D0, 0)} хүн/га, b = ${nf(f.b, 3)} /км, R² = ${nf(f.r2, 3)}`);
    board(); chart(); X.step(3); }
  function probe(i, j) { if (!U) return; const k = j * UW + i; sm.pv = [i, j]; sm.p = { r: rkm(i, j), d: U.land[k] ? U.pop[k] / UHA : NaN }; mk.visible = true; S.T.place(mk, i, j); X.step(1); }
  function score() {
    const F = st.fits, q2 = new Set(F.map((f) => f[0])), poly = F.filter((f) => f[0] === 2).pop(), mono = F.filter((f) => f[0] === 0).pop(), ans = +P.ans - 1, tb = argmax(truthB);
    const c1 = q2.size >= 2, c2 = q2.size >= 3 && q2.has(2), c3 = ans === tb, c4 = !!st.logSeen, c5 = new Set(F.map((f) => f[1])).size >= 2, c6 = !!(poly && mono && poly[4] < mono[4]);
    const s = (c1 ? 20 : 0) + (c2 ? 15 : 0) + (c3 ? 20 : 0) + (c4 ? 10 : 0) + (c5 ? 15 : 0) + (c6 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${s}/100</b><br>${ok(c1)} 2+ хотод Кларкийн загвар тохируулсан (20)<br>${ok(c2)} Олон төвт хотыг оруулж 3+ хотыг харьцуулсан (15)<br>` +
      `${ok(c3)} Нягт хамгийн огцом буурах хот: ${UCITY[tb].s} (b ≈ ${nf(truthB[tb], 3)} /км)${c3 ? "" : " — таны сонголт өөр"} (20)<br>${ok(c4)} Логарифм хуваарьт шулуун болохыг харсан (10)<br>` +
      `${ok(c5)} 2+ цагирагийн өргөнөөр хэмжсэн (15)<br>${ok(c6)} Олон төвт хотод R² моноцентрээс бага (${poly ? nf(poly[4], 3) : "—"} < ${mono ? nf(mono[4], 3) : "—"}) — нэг төвт загвар тохирохгүй (20)<br>` +
      `Лавлах: Кларк (1951) — хотуудын b ≈ 0.1–1.0 /км; хот томрох, тээвэр хөгжих тусам b буурдаг (тархалт). Тоо — сургалтын утга.`);
    X.step(5);
  }
  return {
    title: "Хотын хүн амын нягтшил: Кларкийн загвар, нягтын профиль",
    goal: "Хотын төвөөс <b>цагираг</b> бүрийн хүн амын нягтыг (хүн/га) хэмжиж <b>нягтын профиль</b> байгуулах; ln D ~ r шугаман регрессээр <b>Кларкийн загвар</b> D = D₀·e<sup>−br</sup>-ийг " +
      "тохируулж, 4 хэв шинжийн хотын нягтын градиент b, R²-ийг <b>харьцуулах</b>.",
    kit: ["4 зохиомол хот, 24.5 × 24.5 км (500 м нүд)", "Цагирагийн хэмжигч (0.5, 1, 2 км)", "Хотын блокийн 3D загвар (өндөр ∝ нягт)", "ХБКА (хамгийн бага квадратын арга)", "Цэгийн нягтын хэмжигч"],
    theory: "<b>Кларк (1951):</b> D(r) = D₀·e<sup>−b·r</sup> — D₀ төвийн нягт, b нягтын градиент (1/км). Логарифмчилбал ln D = ln D₀ − b·r: шугаман регресс (ХБКА)-оор D₀, b олно.<br>" +
      "<b>Хагас зай</b> = ln 2 / b — нягт хоёр дахин буурах зай. <b>Цагирагийн (бохир) нягт</b> = цагираг дахь хүн ам / хуурай газрын талбай (ус хасна).<br>" +
      "Олон төвт хотод нэг экспоненц муу тохирно (R² бага); гэр хороололтой хотод төвийн өндөр нягт ба захын нам нягт бүс профилийг гажуудуулна. Хотууд зохиомол — сургалтын утга.",
    safety: "Компьютерийн ажил. Хүн амын нягтыг хороо, блокоор нэгтгэж ашиглана; хувийн хаягийн мэдээлэл хэрэглэхгүй. Хээрийн тооллогод замын хөдөлгөөн, нохойноос болгоомжил.",
    steps: ["Хотыг сонгож 3D блок, нягтын зургийг харна; газар дээр дарж цэгийн нягтыг уншина.", "«Дараагийн цагираг»-аар төвөөс гадагш нягтыг нэг нэгээр хэмжинэ (эсвэл «Бүх цагираг»).",
      "Хуваарийг логарифм болгож, цэгүүд шулуун дагуу байрлахыг харна.", "«Загвар тохируулах» — D₀, b, R²-ийг бүртгэнэ.", "Бусад хотод давтаж, нягт хамгийн огцом буурах хотыг сонгоно.", "«Дүгнэлт» — оноо, харьцуулалт."],
    params: [
      { k: "city", n: "Хот", opts: UCITY.map((u, q) => [q, u.n]), v: 0 },
      { k: "w", n: "Цагирагийн өргөн", opts: [[0.5, "0.5 км"], [1, "1 км"], [2, "2 км"]], v: 1 },
      { k: "sc", n: "Нягтын хуваарь", opts: [["lin", "Шугаман"], ["log", "Логарифм"]], v: "lin" },
      { k: "ans", n: "Нягт хамгийн огцом буурах", opts: [["0", "— сонгоогүй"]].concat(UCITY.map((u, q) => [String(q + 1), u.s])), v: "0" },
    ],
    actions: [{ k: "ring", n: "Дараагийн цагираг", icon: "plus", pri: true }, { k: "all", n: "Бүх цагираг", icon: "arrow" }, { k: "fit", n: "Загвар тохируулах", icon: "zap" },
      { k: "new", n: "Шинэ хотууд", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Төвөөс зай, км", y: "Нягт, хүн/га", type: "scatter", xr: [0, URMAX], series: [{ n: "Цагирагийн нягт", c: "#2563eb" }, { n: "Кларкийн загвар", c: "#dc2626" }] },
    cols: ["Хот", "Мөр", "Цагираг / тоо", "Нягт, D₀ (хүн/га)", "b, 1/км", "R²", "Хагас зай, км"],
    view: S.view,
    reset() { st.seed = seed0(); st.pts = []; st.fits = []; st.cities = []; st.ws = []; st.logv = P.sc === "log"; st.logSeen = st.logv; fitC = null; sm = { cur: 0 }; mk.visible = false;
      X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "sc") { st.logv = P.sc === "log"; if (st.logv) st.logSeen = true; board(); chart(); X.step(2); return; }
      if (k === "ans") { X.step(4); return; }
      st.pts = []; fitC = null; sm.cur = 0; if (k === "city") build(); else { seen(st.ws, rw()); paint(); board(); chart(); }
    },
    onAction(k) {
      if (k === "ring") { const nr = nR(), kk = st.pts.length ? Math.min(nr - 1, sm.cur + 1) : 0, D = measure(kk);
        X.row([UCITY[+P.city].s, "цагираг", `${nf(kk * rw(), 1)}–${nf((kk + 1) * rw(), 1)} км`, +nf(D, 1) || 0, "—", "—", "—"]); paint(); board(); chart();
        X.note(`Цагираг ${nf(kk * rw(), 1)}–${nf((kk + 1) * rw(), 1)} км: ${nf(D, 1)} хүн/га`); X.step(1); }
      else if (k === "all") { for (let q = 0; q < nR(); q++) measure(q); sm.cur = nR() - 1; paint(); board(); chart(); X.step(1); }
      else if (k === "fit") fit();
      else if (k === "new") { st.seed = seed0(); st.pts = []; st.fits = []; fitC = null; build(); X.note("Шинэ хотууд үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Хэмжсэн цагираг", String(st.pts.length)], ["Сүүлийн цагирагийн нягт", st.pts.length ? nf(st.pts.find((p) => Math.abs(p[0] - (sm.cur + 0.5) * rw()) < 1e-6)?.[1], 1) : "—", "хүн/га"],
      ["D₀ (загвар)", fitC ? nf(fitC.D0, 0) : "—", "хүн/га"], ["Градиент b", fitC ? nf(fitC.b, 3) : "—", "1/км"], ["R²", fitC ? nf(fitC.r2, 3) : "—"],
      ["Цэг: төвөөс", sm.p ? nf(sm.p.r, 1) : "—", "км"], ["Цэг: нягт", sm.p ? nf(sm.p.d, 0) : "—", "хүн/га"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, pts: st.pts, fits: st.fits, logv: st.logv, logSeen: !!st.logSeen, ws: st.ws, cur: sm.cur ?? 0, pv: sm.pv || null, fit: fitC ? [fitC.D0, fitC.b, fitC.r2, fitC.n] : null }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.pts = arr(s.pts, 30).filter((p) => Array.isArray(p) && p.length >= 2).map((p) => [num(p[0], 0, URMAX, 0), num(p[1], 0, 1e4, 0)]);
      st.fits = arr(s.fits, 24).filter((f) => Array.isArray(f) && f.length >= 6).map((f) => [Math.round(num(f[0], 0, 3, 0)), oneOf(f[1], [0.5, 1, 2], 1), num(f[2], 0, 1e5, 0), num(f[3], -5, 5, 0), num(f[4], -1, 1, 0),
        Math.round(num(f[5], 0, 100, 0))]);
      st.logv = s.logv === true; st.logSeen = s.logSeen === true; st.ws = arr(s.ws, 3).filter((v) => [0.5, 1, 2].includes(v)); st.cities = [...new Set(st.fits.map((f) => f[0]))];
      const f = Array.isArray(s.fit) && s.fit.length >= 4 ? { D0: num(s.fit[0], 0, 1e5, 1), b: num(s.fit[1], -5, 5, 0), r2: num(s.fit[2], -1, 1, 0), n: Math.round(num(s.fit[3], 0, 100, 0)) } : null;
      if (sd !== st.seed || !U) { st.seed = sd; build(); } fitC = f; sm.cur = Math.round(num(s.cur, 0, 30, 0)); paint(); board(); chart();
      if (Array.isArray(s.pv)) probe(Math.round(num(s.pv[0], 0, UW - 1, 0)), Math.round(num(s.pv[1], 0, UW - 1, 0))); else { sm.p = null; sm.pv = null; mk.visible = false; }
    },
    dispose() { UC.clear(); },
  };
};

/* ======================= region — бүс нутгийн хөгжлийн ялгаа: ХХИ, CV, Тейл, төв-зах ======================= */
const RW = 81, RH = 55, RKM = 12, NRG = 16, YRS = [2000, 2010, 2020], ZONES = ["Төв", "Баруун", "Хангай", "Зүүн", "Говь"];
const RIND = { hdi: ["ХХИ", "", 3], gni: ["Нэг хүнд ногдох ҮНО", "ам.$ (ХЧТ)", 0], le: ["Дундаж наслалт", "жил", 1], edu: ["Боловсролын индекс", "", 3] };
const RC = new Map();
function mkCountry(seed) {
  let Z = RC.get(seed); if (Z) return Z;
  const R = rx(hash(seed, 81)), t = terrain(hash(seed, 82), { n: RW, kind: "hill", relief: 120, cell: 60 }), j0 = (RW - RH) >> 1, g = grid(RW, RH, 0, 60); g.a.set(t.a.subarray(j0 * RW, (j0 + RH) * RW));
  const sd = []; for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) sd.push([RW * (a + 0.5) / 4 + (R() - 0.5) * RW * 0.13, RH * (b + 0.5) / 4 + (R() - 0.5) * RH * 0.15]);
  const cap = argmin(sd.map(([x, y]) => Math.hypot(x - RW * 0.5, y - RH * 0.5))); [sd[0], sd[cap]] = [sd[cap], sd[0]];
  const reg = new Uint8Array(RW * RH), cnt = new Array(NRG).fill(0), cx = new Array(NRG).fill(0), cy = new Array(NRG).fill(0);
  for (let k = 0; k < RW * RH; k++) { const i = k % RW, j = (k / RW) | 0; let b = 0, bd = Infinity; sd.forEach(([x, y], q) => { const d = Math.hypot(i - x, (j - y) * 1.05); if (d < bd) { bd = d; b = q; } });
    reg[k] = b; cnt[b]++; cx[b] += i; cy[b] += j; }
  const trend = R() < 0.5 ? "conv" : "div", gam = trend === "conv" ? [1.7, 1.25, 0.85] : [0.9, 1.35, 1.75], nat = [4000, 7600, 11600], mine = 1 + R.int(0, NRG - 2);
  const rg = sd.map((_, q) => { const c = [cx[q] / cnt[q], cy[q] / cnt[q]], d = q ? Math.hypot(c[0] - cx[0] / cnt[0], c[1] - cy[0] / cnt[0]) * RKM : 0;
    const a = Math.atan2(-(c[1] - cy[0] / cnt[0]), c[0] - cx[0] / cnt[0]) * 180 / Math.PI, zone = q === 0 || d < 170 ? 0 : a > 135 || a < -135 ? 1 : a >= 45 ? 2 : a > -45 ? 3 : 4;
    const dev = clamp(Math.exp(-d / (420 + 160 * R())) + 0.16 * R.g() * 0.6, 0.05, 1.1), e = [];
    for (let y = 0; y < 3; y++) { const gni = nat[y] * Math.pow(0.35 + 0.95 * dev, gam[y]) * (q === mine ? 1.9 + 0.4 * y : 1) * (q === 0 ? 1.35 : 1) * Math.exp(0.08 * R.g());
      e.push({ gni, le: 59 + 3.3 * y + 8 * dev + 0.8 * R.g(), mys: 6.8 + 1.1 * y + 3.2 * dev + 0.3 * R.g(), eys: 10.6 + 1 * y + 3 * dev + 0.4 * R.g(),
        pop: q === 0 ? 0.95e6 * (1 + 0.28 * y) : (40 + 100 * R()) * 1e3 * (1 - 0.04 * y) }); }
    return { c, d, zone, e, n: q === 0 ? "Нийслэл" : `${q}-р аймаг`, s: q === 0 ? "Нсл" : String(q) }; });
  Z = { g, reg, rg, trend, mine }; RC.set(seed, Z); if (RC.size > 6) RC.delete(RC.keys().next().value); return Z;
}
// НҮБХХ-ийн ХХИ (2010 оноос): эрүүл мэнд (20–85), боловсрол (EYS/18, MYS/15), орлого (ln 100 – ln 75 000)
function hdiOf(e) { const h = clamp((e.le - 20) / 65, 0, 1), ed = clamp((Math.min(e.eys, 18) / 18 + Math.min(e.mys, 15) / 15) / 2, 0, 1);
  const inc = clamp((Math.log(e.gni) - Math.log(100)) / (Math.log(75000) - Math.log(100)), 0, 1);
  return { h, ed, inc, hdi: Math.cbrt(h * ed * inc) }; }
function disparity(ys, ps, zs) {
  const n = ys.length, mu = sum(ys) / n, sdv = Math.sqrt(ys.reduce((a, y) => a + (y - mu) ** 2, 0) / n), P0 = sum(ps), yw = ys.reduce((a, y, q) => a + y * ps[q], 0) / P0;
  const cvw = Math.sqrt(ys.reduce((a, y, q) => a + ps[q] * (y - yw) ** 2, 0) / P0) / yw, th = ys.reduce((a, y, q) => a + ps[q] / P0 * (y / yw) * Math.log(y / yw), 0);
  let tb = 0; const zm = [];
  for (let z = 0; z < ZONES.length; z++) { let p = 0, s = 0; ys.forEach((y, q) => { if (zs[q] === z) { p += ps[q]; s += y * ps[q]; } });
    if (p > 0) { const m = s / p; zm.push([z, m]); tb += p / P0 * (m / yw) * Math.log(m / yw); } else zm.push([z, NaN]); }
  return { mu, cv: sdv / mu, cvw, th, tb, bsh: th > 1e-9 ? tb / th : 0, mm: Math.max(...ys) / Math.min(...ys), yw, zm };
}
M.region = (X, K, B, G) => {
  const P = X.p, SM = K.small, PAL5 = ["#b91c1c", "#f97316", "#facc15", "#84cc16", "#15803d"];
  const st = { seed: seed0(), log: [], probes: 0, sel: 0 };
  let Z = null, val = [], cls = [], sm = {}, br = [];
  const LY = lay(K, RW, RH), ar = LY.ar, tw = LY.tw, view = LY.view;
  let T0 = null; const brd = G.board(1024, 640, { w: LY.bw, at: LY.ba, tilt: LY.bt, title: "Бүс нутгийн ялгаа" }), ow = G.low ? 576 : 864, oh = Math.round(ow * ar), ocv = cnv(ow, oh), oc = ocv.getContext("2d");
  const sx = ow / (RW - 1), sy = oh / (RH - 1), bars3 = K.inst(CYLG(K), NRG), capM = K.put(K.sculpt("gloc-cap", (s) => s.cyl(0.012, 0.012, 0.75, 0, 0, 0, "#334155").box(0.22, 0.13, 0.006, 0.11, 0.6, 0, "#dc2626")
    .sph(0.035, 0, 0.77, 0, "#facc15")), 0, -5, 0); X.tag(bars3.mesh, "Бүсийн багана: өндөр ∝ сонгосон үзүүлэлт"); X.tag(capM, "Нийслэл");
  const vOf = (q, y = YRS.indexOf(+P.yr)) => { const e = Z.rg[q].e[y], h = hdiOf(e); return P.ind === "hdi" ? h.hdi : P.ind === "gni" ? e.gni : P.ind === "le" ? e.le : h.ed; };
  const fmt = (v) => nf(v, RIND[P.ind][2]), inc = (q) => P.cap || q > 0;
  function build() {
    Z = mkCountry(st.seed); const s = gstats(Z.g);
    if (!T0) T0 = G.terrain(Z.g, { size: tw, hx: 3, at: LY.ta, color: () => [220, 220, 210], lift: 0.12, tag: "Зохиомол улсын газрын зураг — бүс дээр дарж ХХИ-ийн бүрэлдэхүүнийг уншина",
      pick: (i, j) => { st.probes++; st.sel = Z.reg[j * RW + i]; X.setParam("reg", String(st.sel)); analyze(); X.step(2); } });
    else T0.set(Z.g, { rebase: true });
    sm.zr = [s.min, s.max]; const c = Z.rg[0].c; capM.position.copy(T0.c2w(c[0], c[1], 0.02)); analyze();
  }
  function analyze() {
    const yi = YRS.indexOf(+P.yr), ids = Z.rg.map((_, q) => q).filter(inc); val = Z.rg.map((_, q) => vOf(q, yi));
    const ys = ids.map((q) => val[q]), ps = ids.map((q) => Z.rg[q].e[yi].pop), zs = ids.map((q) => Z.rg[q].zone); sm = Object.assign(sm, disparity(ys, ps, zs));
    const per = ids.filter((q) => q > 0), f = BIZ.ols(per.map((q) => Z.rg[q].d), per.map((q) => val[q])); sm.slope = f && f.ok ? f.b[1] * 100 : NaN; sm.r2 = f && f.ok ? f.r2 : NaN;
    const core = per.filter((q) => Z.rg[q].zone === 0), peri = per.filter((q) => Z.rg[q].zone !== 0), mean = (a) => (a.length ? sum(a.map((q) => val[q])) / a.length : NaN);
    sm.cp = P.cap ? val[0] / mean(per) : mean(core) / mean(peri); br = classify(ys, 5, "quant"); cls = val.map((v) => clamp(GK.classOf(v, br), 0, 4));
    const cvY = (y) => { const v = Z.rg.map((__, q) => q).filter(inc).map((q) => Z.rg[q].e[y].gni), m = sum(v) / v.length; return Math.sqrt(v.reduce((s0, x) => s0 + (x - m) ** 2, 0) / v.length) / m; };
    const cvs = [cvY(0), cvY(2)]; sm.cv00 = cvs[0]; sm.cv20 = cvs[1]; const sel = Z.rg[st.sel]; sm.hd = hdiOf(sel.e[yi]); sm.selE = sel.e[yi];
    paint(); board(); chart();
  }
  function paint() {
    const c = oc; for (let k = 0; k < RW * RH; k++) { const q = Z.reg[k]; c.fillStyle = inc(q) ? PAL5[cls[q]] : "#cbd5e1"; c.fillRect(((k % RW) - 0.5) * sx, (((k / RW) | 0) - 0.5) * sy, sx + 0.7, sy + 0.7); }
    c.globalAlpha = 0.25; c.fillStyle = "#ffffff"; c.fillRect(0, 0, ow, oh); c.globalAlpha = 1;
    const S0 = { W: RW, H: RH, sx, sy }; borders(S0, c, (k) => Z.reg[k], "rgba(15,23,42,.7)", 1.5); borders(S0, c, (k) => Z.rg[Z.reg[k]].zone, "#0f172a", 4);
    Z.rg.forEach((r, q) => { mlab(c, r.s, r.c[0] * sx, r.c[1] * sy + 18, q === 0 ? 17 : 16); });
    const sr = Z.rg[st.sel]; dot(c, sr.c[0] * sx, sr.c[1] * sy, 12, null, "#1d4ed8", 5); T0.overlay(ocv);
    const ids = Z.rg.map((_, q) => q).filter(inc), lo = Math.min(...ids.map((q) => val[q])), hi = Math.max(...ids.map((q) => val[q]));
    Z.rg.forEach((r, q) => { if (!inc(q)) { bars3.hide(q); return; } const p = T0.c2w(r.c[0], r.c[1], 0); bars3.set(q, p.x + (q === 0 ? 0.25 : 0), p.y, p.z, 0.11, 0.15 + 1.3 * (val[q] - lo) / ((hi - lo) || 1), 0.11);
      bars3.color(q, q === st.sel ? "#1d4ed8" : PAL5[cls[q]]); });
  }
  function board() {
    const c = brd.ctx, yi = YRS.indexOf(+P.yr), sel = Z.rg[st.sel], h = sm.hd; bHead(c, `${sel.n}: ХХИ ${nf(h.hdi, 3)}`, `${P.yr} он · ${RIND[P.ind][0]}`);
    [["Эрүүл мэнд", h.h, `${nf(sm.selE.le, 1)} жил`], ["Боловсрол", h.ed, `${nf(sm.selE.mys, 1)} / ${nf(sm.selE.eys, 1)} жил`], ["Орлого", h.inc, `${nfi(sm.selE.gni)} $`]].forEach(([t, v, u], q) => {
      const y = 86 + q * 62; tx(c, t, 24, y + 14, { s: 24, w: 700, c: "#0f172a" }); hbar(c, 210, y, 260, 28, v, ["#16a34a", "#2563eb", "#d97706"][q]);
      tx(c, `${nf(v, 3)} · ${u}`, 484, y + 14, { s: 21, w: 600, c: "#334155", max: 520 }); });
    lines(c, [`Вариацын коэф. CV = ${nf(sm.cv, 3)} · жинлэсэн CVw = ${nf(sm.cvw, 3)}`, `Тейлийн индекс T = ${nf(sm.th, 4)} · бүс хооронд ${pc(sm.bsh, 0)} %`,
      `Хамгийн их / бага = ${nf(sm.mm, 2)} · ${P.cap ? "нийслэл / бусад" : "төв / зах"} = ${nf(sm.cp, 2)}`,
      [`Зай 100 км тутам: ${sm.slope >= 0 ? "+" : "−"}${fmt(Math.abs(sm.slope))} (R² ${nf(sm.r2, 2)})`, "#334155"]], 24, 300, 44, 25);
    const zm = sm.zm, vv = zm.map((z) => z[1]).filter(Number.isFinite), zx = Math.max(...vv), zn = Math.min(...vv) * 0.9;
    zm.forEach(([z, v], q) => { const x = 24 + q * 198; tx(c, ZONES[z], x + 90, 498, { s: 20, w: 700, c: "#334155", a: "center" }); if (!Number.isFinite(v)) return;
      const hh = 90 * (v - zn) / ((zx - zn) || 1) + 8; c.fillStyle = "#6366f1"; c.fillRect(x + 50, 610 - hh, 80, hh); tx(c, fmt(v), x + 90, 600 - hh, { s: 18, w: 700, c: "#1e293b", a: "center" }); });
    brd.dirty();
  }
  function chart() { const ids = Z.rg.map((_, q) => q).filter((q) => inc(q) && q > 0); X.plotSet(0, ids.map((q) => [+Z.rg[q].d.toFixed(1), +(+val[q]).toPrecision(5)]));
    X.plotSet(1, P.cap ? [[0, +(+val[0]).toPrecision(5)]] : []); X.chartCfg({ y: `${RIND[P.ind][0]}${RIND[P.ind][1] ? ", " + RIND[P.ind][1] : ""}` }); }
  function score() {
    const L0 = st.log.filter((r) => r[0] === st.seed), inds = new Set(L0.map((r) => r[1])), yrs = new Set(L0.filter((r) => r[1] === "gni" || r[1] === "hdi").map((r) => r[1] + r[2])), caps = new Set(L0.map((r) => r[3]));
    const yAll = ["gni", "hdi", "le", "edu"].some((i) => [2000, 2010, 2020].every((y) => L0.some((r) => r[1] === i && r[2] === y))), truth = sm.cv20 < sm.cv00 ? "conv" : "div";
    const c1 = inds.size >= 2, c2 = yAll, c3 = P.ans === truth, c4 = caps.size >= 2, c5 = st.probes >= 3, c6 = L0.length >= 5; void yrs;
    const s = (c1 ? 15 : 0) + (c2 ? 20 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${s}/100</b><br>${ok(c1)} 2+ үзүүлэлтээр (ХХИ, ҮНО …) ялгааг бүртгэсэн (15)<br>${ok(c2)} Нэг үзүүлэлтийг 2000, 2010, 2020 онд бүртгэсэн (20)<br>` +
      `${ok(c3)} σ-нийлэлт: ҮНО-ий CV ${nf(sm.cv00, 3)} → ${nf(sm.cv20, 3)} — ялгаа ${truth === "conv" ? "буурсан (нийлэлт)" : "өссөн (ялгарал)"}${c3 ? "" : " — таны хариулт өөр"} (25)<br>` +
      `${ok(c4)} Нийслэлтэй ба нийслэлгүй тооцож харьцуулсан (15)<br>${ok(c5)} ${st.probes} бүсийн ХХИ-ийн бүрэлдэхүүнийг уншсан (≥ 3, 10)<br>${ok(c6)} ${L0.length} мөр бүртгэсэн (≥ 5, 15)<br>` +
      `Анхаар: ${Z.rg[Z.mine].n} уул уурхайн орлоготой — ҮНО өндөр ч ХХИ дунд; ХХИ нь зөвхөн орлого биш. Улс, тоо — зохиомол, сургалтын утга.`);
    X.step(5);
  }
  return {
    title: "Бүс нутгийн хөгжлийн ялгаа: ХХИ, вариац, Тейл, төв-зах",
    goal: "Зохиомол улсын 16 бүсийн <b>хүний хөгжлийн индекс (ХХИ)</b>-ийг бүрэлдэхүүнээр нь тооцож, бүс нутгийн ялгааг <b>вариацын коэффициент</b> (энгийн, хүн амаар жинлэсэн) ба " +
      "<b>Тейлийн индекс</b> (бүс хоорондын задаргаатай)-ээр хэмжих; нийслэлээс алслахад үзүүлэлт буурах <b>төв-захын бүтэц</b>, 2000–2020 оны нийлэлт/ялгарлыг тодорхойлох.",
    kit: ["Зохиомол улс: 16 бүс (нийслэл + 15 аймаг), 5 бүсчлэл", "3 он: 2000, 2010, 2020", "ХХИ-ийн тооцоолуур (НҮБХХ)", "CV, CVw, Тейлийн задаргаа", "3D багана, хороплет"],
    theory: "<b>ХХИ</b> = ∛(I<sub>эрүүл</sub>·I<sub>боловс</sub>·I<sub>орлого</sub>): I<sub>эрүүл</sub> = (наслалт − 20)/65; I<sub>боловс</sub> = (хүлээгдэх жил/18 + дундаж жил/15)/2; " +
      "I<sub>орлого</sub> = (ln ҮНО − ln 100)/(ln 75 000 − ln 100).<br><b>CV</b> = σ/μ (бүс бүр нэг жинтэй); <b>Уильямсоны CVw</b> = √(Σ p<sub>i</sub>(y<sub>i</sub> − ȳ)²)/ȳ (p — хүн амын хувь).<br>" +
      "<b>Тейл</b> T = Σ p<sub>i</sub>(y<sub>i</sub>/ȳ)·ln(y<sub>i</sub>/ȳ) = T<sub>хооронд</sub> + T<sub>дотор</sub> — бүсчлэлээр задарна. <b>σ-нийлэлт:</b> CV цаг хугацаанд буурвал бүсүүд ойртож байна.<br>" +
      "Төв-зах: үзүүлэлтийг нийслэл хүртэлх зайгаар регрессдэнэ (сөрөг налуу — төвөөс алслахад буурна). Өгөгдөл зохиомол — сургалтын утга (ойролцоо түвшин).",
    safety: "Компьютерийн ажил. Статистикийн мэдээг албан ёсны эх сурвалжаас (үндэсний статистикийн байгууллага) авч, он, аргачлалын өөрчлөлтийг шалгана; дундаж нь бүсийн доторх тэгш бус байдлыг нуудаг.",
    steps: ["Үзүүлэлт ба оныг сонгож, хороплет ба 3D баганыг харна; «Хэмжилт бүртгэх».", "Бүс дээр дарж (эсвэл жагсаалтаас) ХХИ-ийн 3 бүрэлдэхүүнийг уншина (3+ бүс).",
      "Нийслэлийг тооцоонд оруулах/хасах — CV, Тейл хэрхэн өөрчлөгдөхийг бүртгэнэ.", "2000 → 2010 → 2020 онд бүртгэж, ялгаа буурч (нийлэлт) эсвэл өсч байгааг тодорхойлно.",
      "Тейлийн бүс хоорондын хувь, зай ~ үзүүлэлтийн налуугаар төв-захын бүтцийг тайлбарлана.", "«Дүгнэлт» — оноо, харьцуулалт."],
    params: [
      { k: "ind", n: "Үзүүлэлт", opts: [["hdi", "ХХИ"], ["gni", "Нэг хүнд ногдох ҮНО"], ["le", "Дундаж наслалт"], ["edu", "Боловсролын индекс"]], v: "hdi" },
      { k: "yr", n: "Он", opts: YRS.map((y) => [y, String(y)]), v: 2020 },
      { k: "cap", n: "Нийслэлийг тооцоонд оруулах", bool: true, v: true },
      { k: "reg", n: "Бүс (жагсаалт)", opts: Array.from({ length: NRG }, (_, q) => [String(q), q === 0 ? "Нийслэл" : `${q}-р аймаг`]), v: "0" },
      { k: "ans", n: "2000–2020: бүсийн ялгаа", opts: [["0", "— сонгоогүй"], ["conv", "Буурсан (нийлэлт)"], ["div", "Өссөн (ялгарал)"]], v: "0" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "new", n: "Шинэ улс", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Нийслэл хүртэлх зай, км (ойролцоо)", y: "ХХИ", type: "scatter", fit: true, series: [{ n: "Аймаг", c: "#2563eb" }, { n: "Нийслэл", c: "#dc2626" }] },
    cols: ["Улс", "Үзүүлэлт", "Он", "Нийслэл", "CV", "CVw", "Тейл", "Хооронд, %"],
    view,
    reset() { st.seed = seed0(); st.log = []; st.probes = 0; st.sel = Math.round(num(+P.reg, 0, NRG - 1, 0)); X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "ans") { X.step(3); return; }
      if (k === "reg") { st.sel = Math.round(num(+P.reg, 0, NRG - 1, 0)); st.probes++; analyze(); X.step(1); return; }
      analyze(); X.step(k === "cap" ? 2 : k === "yr" ? 3 : 0);
    },
    onAction(k) {
      if (k === "rec") { X.row([sid(st.seed), RIND[P.ind][0], +P.yr, P.cap ? "тийм" : "үгүй", +nf(sm.cv, 4), +nf(sm.cvw, 4), +nf(sm.th, 5), +pc(sm.bsh)]);
        st.log.push([st.seed, P.ind, +P.yr, P.cap ? 1 : 0]); if (st.log.length > 40) st.log.shift(); X.note(`Бүртгэв: CV ${nf(sm.cv, 3)}, Тейл ${nf(sm.th, 4)}`); X.step(0); }
      else if (k === "new") { st.seed = seed0(); build(); X.note("Шинэ зохиомол улс үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Сонгосон бүс", Z ? Z.rg[st.sel].n : "—"], ["ХХИ (сонгосон)", nf(sm.hd?.hdi, 3)], [RIND[P.ind][0] + " (сонгосон)", Z ? fmt(val[st.sel]) : "—", RIND[P.ind][1]],
      ["Вариацын коэф. CV", nf(sm.cv, 3)], ["Уильямсоны CVw", nf(sm.cvw, 3)], ["Тейлийн индекс", nf(sm.th, 4)], ["Бүс хоорондын хувь", pc(sm.bsh, 0), "%"], ["Их / бага харьцаа", nf(sm.mm, 2)]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, probes: st.probes, sel: st.sel }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 4).map((r) => [okS(r[0]) ? r[0] : 1, oneOf(r[1], Object.keys(RIND), "hdi"), oneOf(r[2], YRS, 2020), r[3] ? 1 : 0]);
      st.probes = Math.round(num(s.probes, 0, 1e6, 0)); st.sel = Math.round(num(s.sel, 0, NRG - 1, 0));
      if (sd !== st.seed || !Z) { st.seed = sd; build(); } else analyze();
    },
    dispose() { RC.clear(); },
  };
};

/* ======================= model — хүн амын потенциал ба таталцлын загвар, тохируулга ======================= */
const MW = 81, MH = 55, MKM = 4, NT = 12, NFL = 14, MZ = 600; // 324 × 216 км; потенциалын гадаргын дээд өндөр (дүрслэлийн м)
const MC = new Map();
function mkTowns(seed) {
  let Z = MC.get(seed); if (Z) return Z;
  const R = rx(hash(seed, 91)), P1 = 420e3 + 260e3 * R(), qz = 0.85 + 0.25 * R(), pos = [];
  for (let t = 0; t < 6000 && pos.length < NT; t++) { const p = [R.int(5, MW - 6), R.int(5, MH - 6)]; if (pos.every((o) => Math.hypot(o[0] - p[0], o[1] - p[1]) > 11)) pos.push(p); }
  while (pos.length < NT) pos.push([5 + pos.length * 6, 5 + (pos.length % 3) * 20]);
  const tw = pos.map((p, r) => ({ i: p[0], j: p[1], pop: Math.round(P1 / Math.pow(r + 1, qz) * (0.9 + 0.2 * R())), n: `Х${r + 1}` }));
  const beta = 1.4 + R() * 1.1, pairs = [], dk = (a, b) => Math.max(8, Math.hypot(a.i - b.i, a.j - b.j) * MKM * 1.15);
  const k0 = 4000 * Math.pow(dk(tw[0], tw[1]), beta) / (tw[0].pop * tw[1].pop);
  for (let a = 0; a < NT; a++) for (let b = a + 1; b < NT; b++) { const d = dk(tw[a], tw[b]); pairs.push([a, b, d, Math.max(1, Math.round(k0 * tw[a].pop * tw[b].pop / Math.pow(d, beta) * Math.exp(0.32 * R.g())))]); }
  Z = { tw, pairs, beta, k0 }; MC.set(seed, Z); if (MC.size > 6) MC.delete(MC.keys().next().value); return Z;
}
// өгөгдсөн β-д ln k-г ХБКА-аар (ln T − ln PᵢPⱼ + β ln d-ийн дундаж), R² ln T дээр
function gravFit(Z, b) {
  const X0 = Z.pairs.map(([a, c, d, t]) => [Math.log(t), Math.log(Z.tw[a].pop * Z.tw[c].pop), Math.log(d)]), n = X0.length;
  const lk = X0.reduce((s, [lt, lp, ld]) => s + lt - lp + b * ld, 0) / n, my = X0.reduce((s, q) => s + q[0], 0) / n; let sse = 0, sst = 0, mape = 0;
  X0.forEach(([lt, lp, ld], q) => { const pr = lk + lp - b * ld; sse += (lt - pr) ** 2; sst += (lt - my) ** 2; mape += Math.abs(Math.exp(pr) - Z.pairs[q][3]) / Z.pairs[q][3]; });
  return { lk, k: Math.exp(lk), r2: 1 - sse / sst, rmse: Math.sqrt(sse / n), mape: mape / n };
}
M.model = (X, K, B, G) => {
  const P = X.p, SM = K.small;
  const st = { seed: seed0(), log: [], ols: null, views: [], betas: [] };
  let Z = null, V = [], sm = {}, T0 = null, segs = null, gpot = null;
  const LY = lay(K, MW, MH), tw = LY.tw;
  const brd = G.board(1024, 640, { w: LY.bw, at: LY.ba, tilt: LY.bt, title: "Таталцлын загвар" }), view = LY.view;
  const flat = grid(MW, MH, 0, 60), cyl = K.inst(CYLG(K), NT), roofs = K.inst(K.boxGeo(), NT * 4), arcs = K.inst(K.rodGeo(), NFL * 12, { glow: true }), lbs = [];
  for (let q = 0; q < 5; q++) lbs.push(K.label("", [0, -5, 0], { wide: true }));
  X.tag(cyl.mesh, "Хот: өндөр ∝ хүн ам"); X.tag(arcs.mesh, "Урсгал (ажигласан): зузаан ∝ урсгал; өнгө — загварын үлдэгдэл (улаан — загвар хэтрүүлсэн, цэнхэр — дутуу)");
  function potGrid(b) {
    const g = grid(MW, MH, 0, 60); let mx = 0; for (let k = 0; k < MW * MH; k++) { const i = k % MW, j = (k / MW) | 0; let v = 0;
      for (const t of Z.tw) v += t.pop / Math.pow(Math.max(6, Math.hypot(i - t.i, j - t.j) * MKM), b); g.a[k] = v; if (v > mx) mx = v; }
    for (let k = 0; k < g.a.length; k++) g.a[k] = g.a[k] / mx * MZ; return g;
  }
  function build() {
    Z = mkTowns(st.seed);
    if (!T0) T0 = G.terrain(flat, { size: tw, hx: 1, at: LY.ta, color: () => [214, 222, 196], lift: 0.12, tag: "Бүс нутаг — потенциалын гадарга (өндөр ∝ хүн амын потенциал)" });
    analyze(true);
  }
  function analyze(geo) {
    const b = +P.b, f = gravFit(Z, b); sm = Object.assign(sm, f);
    V = Z.tw.map((t, a) => Z.tw.reduce((s, u, c) => s + u.pop / Math.pow(a === c ? 5 : Math.max(6, Math.hypot(t.i - u.i, t.j - u.j) * MKM * 1.15), b), 0)); sm.top = argmax(V);
    if (geo !== false) surface(); place(); board(); chart();
  }
  function surface() {
    const pot = P.view === "pot"; gpot = potGrid(+P.b);
    T0.set(pot ? gpot : flat); T0.recolor(pot ? (z) => GK.cmap("viridis", clamp(z / MZ, 0, 1)) : () => [214, 222, 196]);
    if (pot) { const lv = []; for (let z = MZ / 10; z < MZ; z += MZ / 10) lv.push(z); const ln = []; for (const c of contours(gpot, lv)) for (const l of c.lines) ln.push(l);
      if (segs) segs.set(ln); else segs = T0.segs(ln, "#0f172a", { op: 0.45 }); segs.mesh.visible = true; } else if (segs) segs.mesh.visible = false;
  }
  function place() {
    const pm = Z.tw[0].pop, top = Z.tw.map((t) => T0.c2w(t.i, t.j, 0));
    Z.tw.forEach((t, q) => { const p = top[q], r = 0.05 + 0.13 * Math.sqrt(t.pop / pm), h = 0.08 + 0.5 * Math.sqrt(t.pop / pm); cyl.set(q, p.x, p.y, p.z, r, h, r); cyl.color(q, q === sm.top ? "#f59e0b" : "#e2e8f0");
      for (let u = 0; u < 4; u++) { const a = u * 1.57 + q, rr = r * 1.4; roofs.set(q * 4 + u, p.x + Math.cos(a) * rr, p.y, p.z + Math.sin(a) * rr, r * 0.55, h * (0.35 + 0.15 * u), r * 0.55);
        roofs.color(q * 4 + u, "#cbd5e1"); }
      if (q < 5) { lbs[q].set(t.n); lbs[q].at([p.x, p.y + h + 0.25, p.z]); } });
    const fl = Z.pairs.slice().sort((a, c) => c[3] - a[3]).slice(0, NFL), tmax = fl[0][3], b = +P.b;
    fl.forEach(([a, c, d, t], q) => { const A = top[a], Cc = top[c], hgt = 0.25 + d / 400, pred = sm.k * Z.tw[a].pop * Z.tw[c].pop / Math.pow(d, b), res = Math.log(pred / t);
      const col = cmd(-res), r = 0.008 + 0.03 * Math.sqrt(t / tmax); let pv = null;
      for (let s = 0; s <= 12; s++) { const u = s / 12, x = A.x + (Cc.x - A.x) * u, z = A.z + (Cc.z - A.z) * u, y = A.y + (Cc.y - A.y) * u + 4 * hgt * u * (1 - u) + 0.1, pt = [x, y, z];
        if (pv) { arcs.seg(q * 12 + s - 1, pv, pt, r); arcs.color(q * 12 + s - 1, col); } pv = pt; } });
      }
  function board() {
    const c = brd.ctx, b = +P.b; bHead(c, "Таталцлын загвар T = k·Pᵢ·Pⱼ / dᵝ", `β = ${nf(b, 2)}`);
    const ord = V.map((v, q) => q).sort((a, c2) => V[c2] - V[a]).slice(0, 6), vm = V[ord[0]];
    bTab(c, 18, 74, [["Хот", 110], ["Хүн ам", 190, "r"], ["Потенциал", 180, "r"]], ord.map((q) => [Z.tw[q].n, nfi(Z.tw[q].pop), nf(V[q] / vm * 100, 1)]), { rh: 48, s: 23, hi: 0 });
    lines(c, ["Тохируулга (ln T):", `k = ${nf(sm.k, 3)}`, `R² = ${nf(sm.r2, 3)}`, `RMSE (ln) = ${nf(sm.rmse, 3)}`, `Дундаж харьц. алдаа ${pc(sm.mape, 0)} %`,
      [st.ols ? `ХБКА: β̂ = ${nf(st.ols[0], 3)} (R² ${nf(st.ols[1], 3)})` : "ХБКА хийгээгүй", "#b91c1c"]], 540, 100, 48, 25);
    tx(c, "Потенциал — хамгийн ихийг 100 гэж харьцуулсан", 18, 430, { s: 20, w: 600, c: "#64748b", max: 500 });
    brd.dirty();
  }
  function chart() {
    const b = +P.b, pts = Z.pairs.map(([a, c, d, t]) => [+Math.log(d).toFixed(4), +Math.log(t / (Z.tw[a].pop * Z.tw[c].pop)).toFixed(4)]), xs = pts.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
    X.plotSet(0, pts); const L0 = []; for (let q = 0; q <= 40; q++) { const x = x0 + (x1 - x0) * q / 40; L0.push([+x.toFixed(4), +(sm.lk - b * x).toFixed(4)]); } X.plotSet(1, L0);
  }
  function score() {
    const L0 = st.log.filter((r) => r[0] === st.seed), bs = new Set(L0.map((r) => r[1])), err = Math.abs(+P.b - Z.beta);
    const c1 = err <= 0.15, c2 = !!st.ols, c3 = bs.size >= 3, c4 = +P.ans === sm.top + 1, c5 = st.views.includes("pot"), c6 = L0.some((r) => r[2] >= 0.7);
    const s = (c1 ? 25 : 0) + (c2 ? 15 : 0) + (c3 ? 15 : 0) + (c4 ? 20 : 0) + (c5 ? 10 : 0) + (c6 ? 15 : 0);
    X.result(`<b>Дүгнэлт — ${s}/100</b><br>${ok(c1)} β-г ±0.15 нарийвчлалтай тохируулсан (25) — таны β = ${nf(+P.b, 2)}, ажигласан урсгалыг үүсгэсэн β ≈ ${nf(Z.beta, 2)}<br>` +
      `${ok(c2)} ln(T/PᵢPⱼ) ~ ln d шугаман регресс (ХБКА) хийсэн (15)${st.ols ? ` — β̂ = ${nf(st.ols[0], 3)}` : ""}<br>${ok(c3)} 3+ өөр β-гаар бүртгэсэн (15)<br>` +
      `${ok(c4)} Хамгийн өндөр потенциалтай хот: ${Z.tw[sm.top].n}${c4 ? "" : " — таны сонголт өөр"} (20) — том хотуудын дунд оршвол жижиг хот ч өндөр потенциалтай байж болно<br>` +
      `${ok(c5)} Потенциалын 3D гадаргыг харсан (10)<br>${ok(c6)} R² ≥ 0.7 тохируулга бүртгэсэн (15)<br>Лавлах: хот хоорондын шилжилт, зорчилтод β ≈ 1–3 (зай, тээврийн төрлөөс хамаарна). Өгөгдөл зохиомол.`);
    X.step(5);
  }
  return {
    title: "Хүн амын орон зайн загварчлал: потенциал ба таталцлын загвар",
    goal: "12 хотын <b>хүн амын потенциал</b>-ыг (Стюарт) тооцож 3D гадаргаар харах; хот хоорондын ажигласан урсгалд <b>таталцлын загвар</b> T = k·P<sub>i</sub>·P<sub>j</sub>/d<sup>β</sup>-г " +
      "β-г гараар өөрчилж ба <b>ln-шугаман регресс (ХБКА)</b>-аар <b>тохируулж</b>, R², алдаагаар чанарыг үнэлэх.",
    kit: ["Зохиомол бүс 324 × 216 км, 12 хот (эрэмбэ-хэмжээ)", "66 хос хотын ажигласан урсгал", "β гулсуур (0.5–3)", "ХБКА тохируулга", "Потенциалын 3D гадарга, урсгалын нум"],
    theory: "<b>Потенциал (Стюарт 1947):</b> V<sub>i</sub> = Σ<sub>j</sub> P<sub>j</sub>/d<sub>ij</sub><sup>β</sup> (сонгодог β = 1; өөрийн хот: d<sub>ii</sub> ≈ 5 км) — хүн амын «хүрэх боломж».<br>" +
      "<b>Таталцлын загвар:</b> T<sub>ij</sub> = k·P<sub>i</sub>P<sub>j</sub>/d<sub>ij</sub><sup>β</sup>. Логарифмчилбал ln(T/P<sub>i</sub>P<sub>j</sub>) = ln k − β·ln d —<br>" +
      "шугаман регрессээр k, β олно (тохируулга).<br>" +
      "β их бол зай хүчтэй саад (богино аялал, муу зам); бага бол алс холын холбоо хүчтэй. Зай — шулуун × 1.15 (замын тойруу). Хот, урсгал зохиомол — сургалтын утга.",
    safety: "Компьютерийн ажил. Шилжилт, зорчилтын бодит өгөгдлийг хувь хүнийг таниулахгүйгээр нэгтгэж ашиглана; загвар нь шалтгааныг биш, зөвхөн дундаж хэв маягийг тайлбарлана.",
    steps: ["Хотуудын хүн ам, потенциалын хүснэгтийг уншиж, потенциалын 3D гадаргыг харна.", "β-г өөрчилж R² хамгийн их болох утгыг хайж, «Хэмжилт бүртгэх» (3+ утга).",
      "«ХБКА тохируулга» — графикийн налуугаар β̂-г олно.", "Урсгалын нумын өнгөөр (үлдэгдэл) загвар аль хосыг хэтрүүлж/дутуу таамагласныг харна.", "Хамгийн өндөр потенциалтай хотыг сонгоно.", "«Дүгнэлт» — оноо."],
    params: [
      { k: "b", n: "Зайн зэрэг β", min: 0.5, max: 3, step: 0.05, v: 1 },
      { k: "view", n: "Харагдац", opts: [["pot", "Потенциалын 3D гадарга"], ["flow", "Урсгалын нум (хавтгай)"]], v: "pot" },
      { k: "ans", n: "Хамгийн өндөр потенциалтай", opts: [["0", "— сонгоогүй"]].concat(Array.from({ length: NT }, (_, q) => [String(q + 1), `Х${q + 1}`])), v: "0" },
    ],
    actions: [{ k: "ols", n: "ХБКА тохируулга", icon: "zap", pri: true }, { k: "rec", n: "Хэмжилт бүртгэх", icon: "rec" }, { k: "new", n: "Шинэ бүс", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "ln d (км)", y: "ln (T / PᵢPⱼ)", type: "scatter", series: [{ n: "Ажигласан хос", c: "#2563eb" }, { n: "Загвар (одоогийн β)", c: "#dc2626" }] },
    cols: ["Бүс", "β", "k", "R² (ln)", "RMSE (ln)", "Харьц. алдаа, %", "Хамгийн өндөр V"],
    view,
    reset() { st.seed = seed0(); st.log = []; st.ols = null; st.views = [P.view]; st.betas = []; X.clearRows(); X.result(null); X.chartCfg({ fit: false }); build(); },
    onParam(k) {
      if (k === "ans") { X.step(4); return; }
      if (k === "view") { seen(st.views, P.view); analyze(true); X.step(0); return; }
      analyze(P.view === "pot"); X.step(1);
    },
    onAction(k) {
      if (k === "ols") { const pts = Z.pairs.map(([a, c, d, t]) => [Math.log(d), Math.log(t / (Z.tw[a].pop * Z.tw[c].pop))]), f = BIZ.ols(pts.map((p) => p[0]), pts.map((p) => p[1]));
        if (f && f.ok) { st.ols = [+(-f.b[1]).toFixed(4), +f.r2.toFixed(4)]; X.chartCfg({ fit: true }); X.note(`ХБКА: β̂ = ${nf(-f.b[1], 3)}, R² = ${nf(f.r2, 3)}`); board(); X.step(2); } }
      else if (k === "rec") { X.row([sid(st.seed), +P.b, +sm.k.toPrecision(4), +nf(sm.r2, 4), +nf(sm.rmse, 4), +pc(sm.mape), Z.tw[sm.top].n]);
        st.log.push([st.seed, +P.b, +sm.r2.toFixed(4)]); if (st.log.length > 40) st.log.shift(); X.note(`Бүртгэв: β = ${nf(+P.b, 2)}, R² = ${nf(sm.r2, 3)}`); X.step(1); }
      else if (k === "new") { st.seed = seed0(); st.ols = null; X.chartCfg({ fit: false }); build(); X.note("Шинэ зохиомол бүс үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["β (зайн зэрэг)", nf(+P.b, 2)], ["k", sm.k != null ? nf(sm.k, 3) : "—"], ["R² (ln T)", nf(sm.r2, 3)], ["RMSE (ln)", nf(sm.rmse, 3)], ["Дундаж харьц. алдаа", pc(sm.mape, 0), "%"],
      ["ХБКА β̂", st.ols ? nf(st.ols[0], 3) : "—"], ["Хамгийн өндөр потенциал", Z ? Z.tw[sm.top].n : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, ols: st.ols, views: st.views }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 3).map((r) => [okS(r[0]) ? r[0] : 1, num(r[1], 0.5, 3, 1), num(r[2], -10, 1, 0)]);
      st.ols = Array.isArray(s.ols) && s.ols.length >= 2 ? [num(s.ols[0], -10, 10, 0), num(s.ols[1], -1, 1, 0)] : null; st.views = arr(s.views, 2).filter((v) => v === "pot" || v === "flow");
      X.chartCfg({ fit: !!st.ols }); if (sd !== st.seed || !Z) { st.seed = sd; build(); } else analyze(true);
    },
    dispose() { MC.clear(); },
  };
};

/* ======================= gis — тооллогын нэгжийн хороплет ба дасиметрийн зураглал ======================= */
const ORRD = ["#fef0d9", "#fdcc8a", "#fc8d59", "#e34a33", "#b30000"];
const DMN = { area: "Жигд (талбайн жин)", bin: "Хоёртын (суурьшилтай нүд)", w3: "3 ангийн жин", reg: "Регрессээр тооцсон нягт" };
// 3 × 3 шугаман систем (Гауссын арилгал) → x | null
function solve3(A, b) { const M0 = A.map((r, i) => r.concat(b[i])); for (let c = 0; c < 3; c++) { let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(M0[r][c]) > Math.abs(M0[p][c])) p = r;
  if (Math.abs(M0[p][c]) < 1e-9) return null; [M0[c], M0[p]] = [M0[p], M0[c]]; for (let r = 0; r < 3; r++) { if (r === c) continue; const f = M0[r][c] / M0[c][c]; for (let q = c; q < 4; q++) M0[r][q] -= f * M0[c][q]; } }
  return M0.map((r, i) => r[3] / r[i]); }
M.gis = (X, K, B, G) => {
  const W = 48, H = 32, CELL = 100, P = X.p, NZ = 9, ZN = (z) => `${z + 1}-р хороо`;
  const st = { seed: seed0(), log: [], probes: 0, views: [], cls: [], vars: [], pv: null };
  let C = null, uP = [], uA = [], uD = [], br = [], ucl = [], est = null, err = {}, sm = {}, regW = [1, 1, 1];
  const S = mkScene(X, K, G, W, H, CELL, { title: "Тооллогын нэгж ба дасиметр", tag: "Хотын загвар — дарж нүдний тооцоолсон ба нарийвчилсан хүн амыг харьцуулна",
    pick: (i, j) => { st.probes++; probe(i, j); X.step(4); } });
  const n = W * H, prism = K.inst(K.boxGeo(), n), mk = S.T.mark(0, 0, "#2563eb", 0.8); mk.visible = false; X.tag(prism.mesh, "Хүн амын призм: өндөр ∝ тооцоолсон нягт (хүн/га)");
  const wOf = (m, l) => (m === "area" ? 1 : m === "bin" ? (l >= 1 && l <= 3 ? 1 : 0) : m === "w3" ? [0, +P.wg, +P.wa, +P.wc, 0, 0, 0, 0][l] : [0, regW[1], regW[0], regW[2], 0, 0, 0, 0][l]);
  function build() {
    C = mkCity(st.seed, W, H, CELL); uP = new Array(NZ).fill(0); uA = new Array(NZ).fill(0); const A3 = Array.from({ length: NZ }, () => [0, 0, 0]);
    for (let k = 0; k < n; k++) { const z = C.zone[k], l = C.lu[k]; uP[z] += C.pop[k]; uA[z] += C.ha; if (l === 2) A3[z][0] += C.ha; else if (l === 1) A3[z][1] += C.ha; else if (l === 3) A3[z][2] += C.ha; }
    uD = uP.map((p, z) => p / uA[z]);
    const AtA = [0, 1, 2].map((a) => [0, 1, 2].map((b) => A3.reduce((s, r) => s + r[a] * r[b], 0))), Atb = [0, 1, 2].map((a) => A3.reduce((s, r, z) => s + r[a] * uP[z], 0)), x = solve3(AtA, Atb);
    regW = x ? x.map((v) => Math.max(1, v)) : [200, 50, 40]; dasy(); }
  function estimate(m) {
    const e = new Float32Array(n), ws = new Array(NZ).fill(0); for (let k = 0; k < n; k++) ws[C.zone[k]] += wOf(m, C.lu[k]);
    for (let k = 0; k < n; k++) { const z = C.zone[k]; e[k] = ws[z] > 0 ? uP[z] * wOf(m, C.lu[k]) / ws[z] : uP[z] / (uA[z] / C.ha); } return e;
  }
  const errOf = (e) => { let s2 = 0, sa = 0; for (let k = 0; k < n; k++) { const d = e[k] - C.pop[k]; s2 += d * d; sa += Math.abs(d); } return { rmse: Math.sqrt(s2 / n), tae: sa / C.tot }; };
  function dasy() {
    err = {}; for (const m of Object.keys(DMN)) err[m] = errOf(estimate(m)); est = estimate(P.dm); sm.e = err[P.dm]; sm.gain = 1 - err[P.dm].rmse / err.area.rmse;
    const vals = P.var === "dens" ? uD : uP; br = classify(vals, +P.k, P.cls); ucl = vals.map((v) => clamp(GK.classOf(v, br), 0, +P.k - 1));
    paint(); board(); X.bars(Object.keys(DMN).map((m) => [m === "area" ? "Жигд" : m === "bin" ? "Хоёртын" : m === "w3" ? "3 анги" : "Регресс", +err[m].rmse.toFixed(2), m === P.dm ? "#dc2626" : "#94a3b8"]));
    if (st.pv) probe(st.pv[0], st.pv[1]);
  }
  const ccol = (q) => ORRD[Math.round(q / Math.max(1, +P.k - 1) * 4)];
  function paint() {
    const v = P.view, c = S.oc, emax = Math.max(1, ...est) / C.ha;
    const fc = (k) => (v === "lu" ? null : v === "choro" ? ccol(ucl[C.zone[k]]) : v === "dasy" ? (est[k] > 0.5 ? cm("heat", 0.1 + 0.85 * Math.sqrt(est[k] / C.ha / emax)) : "#f1f0e8")
      : cmd(-(est[k] - C.pop[k]) / C.ha / 75));
    baseMap(S, C, c, { col: fc }); borders(S, c, (k) => C.zone[k], "#0f172a", 3.2);
    if (v === "choro") C.zs.forEach(([x, y], z) => mlab(c, `${z + 1}: ${P.var === "dens" ? nf(uD[z], 0) : nfi(uP[z] / 1000) + "к"}`, x * S.sx, y * S.sy, 18));
    S.T.overlay(S.ocv);
    for (let k = 0; k < n; k++) { const val = v === "choro" ? uD[C.zone[k]] : v === "lu" ? C.pop[k] / C.ha : est[k] / C.ha, p = S.at(k % W, (k / W) | 0);
      if (!(val > 0.5) || C.lu[k] >= 6) { prism.hide(k); continue; } prism.set(k, p.x, p.y, p.z, S.cs * 0.86, 0.005 + 0.0021 * Math.min(val, 450), S.cs * 0.86);
      prism.color(k, v === "choro" ? ccol(ucl[C.zone[k]]) : v === "err" ? cmd(-(est[k] - C.pop[k]) / C.ha / 75) : cm("heat", 0.1 + 0.85 * Math.sqrt(Math.min(val, 450) / 450))); }
  }
  function board() {
    const c = S.brd.ctx; bHead(c, P.var === "dens" ? "Хороплет: хүн амын нягт" : "Хороплет: хүн амын тоо (!)", `${{ eq: "тэнцүү завсар", quant: "квантиль", jenks: "Женкс" }[P.cls]} · ${P.k} анги`);
    const rows = uP.map((p, z) => [[ZN(z), "#0f172a"], nfi(p), nfi(uA[z]), nf(uD[z], 1), [String(ucl[z] + 1), ccol(ucl[z]) === ORRD[0] ? "#78716c" : ccol(ucl[z])]]);
    bTab(c, 16, 70, [["Нэгж", 170], ["Хүн ам", 150, "r"], ["Талбай, га", 150, "r"], ["Нягт, хүн/га", 170, "r"], ["Анги", 90, "r"]], rows, { rh: 40, s: 21 });
    for (let q = 0; q < +P.k; q++) { c.fillStyle = ccol(q); c.fillRect(780, 84 + q * 50, 50, 36); tx(c, `${nf(br[q], 0)}–${nf(br[q + 1], 0)}`, 842, 102 + q * 50, { s: 20, w: 650, c: "#334155", max: 175 }); }
    lines(c, [`Дасиметр: ${DMN[P.dm]}`, `RMSE ${nf(sm.e.rmse, 1)} хүн/нүд · нийт алдаа ${pc(sm.e.tae)} %`, [`Жигдээс ${pc(sm.gain, 0)} % сайжирсан`, sm.gain > 0.3 ? "#15803d" : "#b45309"]], 16, 520, 38, 23);
    S.brd.dirty();
  }
  function probe(i, j) { if (!C) return; const k = j * W + i; st.pv = [i, j]; sm.p = { z: C.zone[k], t: C.pop[k], e: est[k], l: C.lu[k] }; mk.visible = true; S.T.place(mk, i, j); }
  function score() {
    const L0 = st.log.filter((r) => r[0] === st.seed), r0 = L0.filter((r) => r[1] !== "area"), best = Math.min(...L0.map((r) => r[3]), Infinity);
    const c1 = st.vars.includes("dens") && L0.length > 0, c2 = st.cls.length >= 2, c3 = r0.some((r) => r[3] <= err.area.rmse * 0.7), c4 = L0.some((r) => (r[1] === "w3" || r[1] === "reg") && r[3] < err.bin.rmse);
    const c5 = st.probes >= 3, c6 = st.views.includes("err") && L0.length >= 4;
    const s = (c1 ? 15 : 0) + (c2 ? 15 : 0) + (c3 ? 25 : 0) + (c4 ? 15 : 0) + (c5 ? 10 : 0) + (c6 ? 20 : 0);
    X.result(`<b>Дүгнэлт — ${s}/100</b><br>${ok(c1)} Хороплетэд нягтыг (хүн/га) ашигласан (15) — тоо нь том нэгжийг хуурамчаар «их» харагдуулна<br>${ok(c2)} 2+ ангиллын аргыг харьцуулсан (15)<br>` +
      `${ok(c3)} Дасиметрээр алдааг жигдээс ≥ 30 % бууруулсан (25) — жигд RMSE ${nf(err.area.rmse, 1)}, таны хамгийн бага ${Number.isFinite(best) ? nf(best, 1) : "—"} хүн/нүд<br>` +
      `${ok(c4)} 3 ангийн жин эсвэл регрессээр хоёртын аргаас (${nf(err.bin.rmse, 1)}) сайжруулсан (15)<br>${ok(c5)} ${st.probes} нүдийг шалгасан (≥ 3, 10)<br>${ok(c6)} Алдааны зургийг харж, ≥ 4 мөр бүртгэсэн (20)<br>` +
      `Регрессийн нягт: орон сууц ${nf(regW[0], 0)}, гэр ${nf(regW[1], 0)}, худалдаа ${nf(regW[2], 0)} хүн/га. Хот зохиомол — сургалтын утга.`);
    X.step(5);
  }
  return {
    title: "Хүн амын GIS зураглал: хороплет ба дасиметр",
    goal: "9 тооллогын нэгжийн (хороо) хүн амыг <b>хороплет</b>-оор (тоо ба нягт, тэнцүү завсар / квантиль / Женкс) зураглах; газар ашиглалтыг туслах өгөгдөл болгон " +
      "<b>дасиметрийн зураглал</b>-аар хүн амыг 100 м-ийн нүдэнд дахин хуваарилж, нарийвчилсан нягттай харьцуулан <b>алдаа (RMSE)</b>-г бууруулах.",
    kit: ["Зохиомол хот 4.8 × 3.2 км, 9 тооллогын нэгж", "Газар ашиглалтын растер (туслах өгөгдөл)", "Ангиллын 3 арга, 3–5 анги", "Дасиметрийн 4 арга, жингийн гулсуур", "Нүдний нарийвчилсан хүн ам (шалгах)"],
    theory: "<b>Хороплет:</b> нэгж бүрийг нэг өнгөөр — <b>нягт</b> (хүн/га) зурна; тоо зурвал том талбайтай нэгж хуурамчаар онцлогдоно. Анги: тэнцүү завсар, квантиль (тэнцүү тоо), Женкс (байгалийн завсар).<br>" +
      "<b>Талбайн жин (жигд):</b> нэгжийн хүн амыг бүх нүдэнд тэнцүү. <b>Дасиметр:</b> P<sub>k</sub> = P<sub>u</sub>·w(l<sub>k</sub>)/Σ<sub>k∈u</sub> w(l) — w нь газар ашиглалтын ангийн харьцангуй нягт; " +
      "хоёртын: суурьшилтай нүд 1, бусад 0.<br><b>Регресс (Лэнгфорд):</b> P<sub>u</sub> = Σ<sub>c</sub> d<sub>c</sub>·A<sub>uc</sub> — нэгжийн хүн амыг ангийн талбайгаар регрессдэж нягт d<sub>c</sub>-г олно.<br>" +
      "<b>Шалгалт:</b> RMSE = √(Σ(тооцоолсон − үнэн)²/n). Хот зохиомол; бодит ажилд нарийвчилсан (блокийн) тооллогоор шалгана — сургалтын утга.",
    safety: "Компьютерийн ажил. Тооллогын жижиг нэгжийн өгөгдөл хувь хүнийг таниулж болзошгүй тул нууцлалын дүрмээр (хамгийн бага бүлэг, нэгтгэл) ашиглана; зурагт эх сурвалж, оныг заавал бичнэ.",
    steps: ["Хүн амын «тоо» ба «нягт»-аар хороплетыг харьцуулж, нягтыг сонгоно.", "Ангиллын арга (тэнцүү завсар, квантиль, Женкс) ба ангийн тоог сольж зургийг харьцуулна.",
      "Дасиметрийн аргыг жигд → хоёртын → 3 ангийн жин болгож, RMSE-ийг бүртгэнэ.", "Жингийн гулсуур эсвэл «Регрессээр жин олох»-оор алдааг цааш бууруулж, алдааны зургийг харна.",
      "Газар дээр 3+ нүд дарж тооцоолсон ба нарийвчилсан хүн амыг харьцуулна.", "«Дүгнэлт» — оноо, харьцуулалт."],
    params: [
      { k: "var", n: "Хороплетын хэмжигдэхүүн", opts: [["dens", "Нягт, хүн/га"], ["cnt", "Хүн амын тоо"]], v: "cnt" },
      { k: "cls", n: "Ангилал", opts: [["eq", "Тэнцүү завсар"], ["quant", "Квантиль"], ["jenks", "Женкс (байгалийн завсар)"]], v: "eq" },
      { k: "k", n: "Ангийн тоо", opts: [[3, "3"], [4, "4"], [5, "5"]], v: 5 },
      { k: "dm", n: "Дасиметрийн арга", opts: Object.entries(DMN), v: "area" },
      { k: "wa", n: "Жин: орон сууц", min: 0, max: 20, step: 0.5, v: 4 },
      { k: "wg", n: "Жин: гэр хороолол", min: 0, max: 20, step: 0.5, v: 4 },
      { k: "wc", n: "Жин: худалдаа", min: 0, max: 20, step: 0.5, v: 4 },
      { k: "view", n: "Зураг", opts: [["choro", "Хороплет (нэгжээр)"], ["dasy", "Дасиметр (нүдээр)"], ["err", "Алдаа: тооцоолсон − үнэн"], ["lu", "Газар ашиглалт + үнэн нягт"]], v: "choro" },
    ],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "rec", pri: true }, { k: "reg", n: "Регрессээр жин олох", icon: "zap" }, { k: "new", n: "Шинэ хот", icon: "shuffle" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Дасиметрийн арга", y: "RMSE, хүн / нүд", type: "line", series: [] },
    cols: ["Хот", "Хэмжигдэхүүн", "Ангилал", "Дасиметр", "Жин (о.с / гэр / худ.)", "RMSE", "Нийт алдаа, %", "Жигдээс, %"],
    view: S.view,
    reset() { st.seed = seed0(); st.log = []; st.probes = 0; st.views = [P.view]; st.cls = [P.cls]; st.vars = [P.var]; st.pv = null; mk.visible = false; X.clearRows(); X.result(null); build(); },
    onParam(k) {
      if (k === "view") { seen(st.views, P.view); paint(); X.step(3); return; }
      if (k === "var") seen(st.vars, P.var); if (k === "cls") seen(st.cls, P.cls);
      dasy(); X.step(k === "var" ? 0 : k === "cls" || k === "k" ? 1 : k === "dm" ? 2 : 3);
    },
    onAction(k) {
      if (k === "rec") { X.row([sid(st.seed), P.var === "dens" ? "Нягт" : "Тоо", { eq: "Тэнцүү", quant: "Квантиль", jenks: "Женкс" }[P.cls] + " " + P.k, DMN[P.dm].split(" (")[0],
        P.dm === "w3" ? `${P.wa} / ${P.wg} / ${P.wc}` : P.dm === "reg" ? `${nf(regW[0], 0)} / ${nf(regW[1], 0)} / ${nf(regW[2], 0)}` : "—", +sm.e.rmse.toFixed(2), +pc(sm.e.tae), +pc(sm.gain)]);
        st.log.push([st.seed, P.dm, P.var, +sm.e.rmse.toFixed(3)]); if (st.log.length > 40) st.log.shift(); X.note(`Бүртгэв: RMSE ${nf(sm.e.rmse, 1)}`); X.step(2); }
      else if (k === "reg") { X.setParam("dm", "reg"); dasy(); X.note(`Регресс: орон сууц ${nf(regW[0], 0)}, гэр ${nf(regW[1], 0)}, худалдаа ${nf(regW[2], 0)} хүн/га`); X.step(3); }
      else if (k === "new") { st.seed = seed0(); st.pv = null; mk.visible = false; build(); X.note("Шинэ хот үүсгэв"); }
      else if (k === "chk") score();
    },
    read: () => [["Дасиметрийн арга", DMN[P.dm]], ["RMSE", nf(sm.e?.rmse, 1), "хүн/нүд"], ["Нийт үнэмлэхүй алдаа", pc(sm.e?.tae), "%"], ["Жигдээс сайжирсан", pc(sm.gain, 0), "%"],
      ["Цэг: нэгж", sm.p ? ZN(sm.p.z) : "—"], ["Цэг: тооцоолсон / үнэн", sm.p ? `${nf(sm.p.e, 0)} / ${nf(sm.p.t, 0)}` : "—", "хүн"], ["Цэг: газар ашиглалт", sm.p ? LUN[sm.p.l] : "—"]],
    busy: () => false,
    snap: () => pack({ seed: st.seed, log: st.log, probes: st.probes, views: st.views, cls: st.cls, vars: st.vars, pv: st.pv }),
    load(s) {
      if (!s || typeof s !== "object") return; const sd = okS(s.seed) ? s.seed : st.seed;
      st.log = arr(s.log, 40).filter((r) => Array.isArray(r) && r.length >= 4).map((r) => [okS(r[0]) ? r[0] : 1, oneOf(r[1], Object.keys(DMN), "area"), oneOf(r[2], ["dens", "cnt"], "cnt"), num(r[3], 0, 1e6, 0)]);
      st.probes = Math.round(num(s.probes, 0, 1e6, 0)); st.views = arr(s.views, 4).filter((v) => ["choro", "dasy", "err", "lu"].includes(v));
      st.cls = arr(s.cls, 3).filter((v) => ["eq", "quant", "jenks"].includes(v)); st.vars = arr(s.vars, 2).filter((v) => v === "dens" || v === "cnt");
      const pv = Array.isArray(s.pv) ? [Math.round(num(s.pv[0], 0, W - 1, 0)), Math.round(num(s.pv[1], 0, H - 1, 0))] : null; st.pv = pv;
      if (sd !== st.seed || !C) { st.seed = sd; build(); } else dasy(); if (!pv) { mk.visible = false; sm.p = null; }
    },
    dispose() { CC.clear(); },
  };
};

GK.engine("gloc", M);
})();
