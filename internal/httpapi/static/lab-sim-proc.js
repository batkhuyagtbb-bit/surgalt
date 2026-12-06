/* surgalt.mn — лабораторийн хөдөлгүүрүүд (процесс, ялгалт): хроматограф (chrom), нэрэлт (dist), электрохими (elec), ялгах процесс (sep).
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Бүтэц, хэв маяг — lab-sim-chem.js-ийн titr жишиг. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * Math.min(1, Math.max(0, t))).toString(16).padStart(2, "0")).join(""); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const G = (x, m, s) => Math.exp(-0.5 * ((x - m) / s) ** 2);
const erf = (x) => { const s = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
const Phi = (z) => 0.5 * (1 + erf(z / Math.SQRT2));
const interp = (xs, ys, x) => { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]); return ys[ys.length - 1]; };
const mmss = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const fx = (v, d = 2) => v == null || !Number.isFinite(+v) ? "—" : (+v).toFixed(d);
const sp3 = (v) => String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const FAR = 96485, RG = 8.314;
// Хроматографийн оргилуудын дохио: түүвэрлэлтийн интервал (dt) дахь дундаж — нарийн оргилын талбай хадгалагдана
const peakSig = (pk, t, dt) => { let y = 0; for (const p of pk) { if (Math.abs(t - p.t) > 7 * p.s + dt) continue; y += p.A * (Phi((t + dt / 2 - p.t) / p.s) - Phi((t - dt / 2 - p.t) / p.s)) / dt; } return y; };

/* ---------- канвас график (монитор, дэлгэц дээр) ---------- */
function ticks(a, b, n = 5) { if (!(b > a)) return [a]; const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag, out = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + st * 1e-6; v += st) out.push(+v.toFixed(10)); return out; }
function logTicks(a, b) { const out = []; for (let k = Math.floor(Math.log10(a)); k <= Math.ceil(Math.log10(b)); k++) for (const m of [1, 2, 5]) { const v = m * 10 ** k; if (v >= a * 0.999 && v <= b * 1.001) out.push(+v.toPrecision(3)); } return out; }
const tf = (v) => { const a = Math.abs(v); return a >= 1e5 ? v.toExponential(0).replace("e+", "e") : String(+v.toFixed(a >= 100 ? 0 : a >= 1 ? 2 : 3)); };
// pane(ctx, x, y, w, h, {xr, yr, xl, yl, title, logx, series:[{pts, c, w, dots, sticks, dash}], marks:[{x, y, t, c}], vl:[{x, c, t}], hl:[{y, c, t}]})
function pane(c, x, y, w, h, o) {
  const [xa, xb] = o.xr, [ya, yb] = o.yr, tx = o.logx ? Math.log10 : (v) => v, X0 = tx(xa), X1 = tx(xb);
  const ml = 74, mr = 16, mt = o.title ? 42 : 16, mb = 52, pw = w - ml - mr, ph = h - mt - mb;
  const PX = (v) => x + ml + (tx(v) - X0) / (X1 - X0) * pw, PY = (v) => y + mt + ph - (v - ya) / (yb - ya) * ph;
  c.save(); c.fillStyle = o.bg || "#0b1222"; c.fillRect(x, y, w, h);
  if (o.title) { c.fillStyle = "#e2e8f0"; c.font = "700 22px Manrope, system-ui, sans-serif"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(o.title, x + 14, y + 22); }
  c.font = "600 17px ui-monospace, Consolas, monospace"; c.lineWidth = 1; c.textAlign = "right"; c.textBaseline = "middle";
  for (const v of ticks(ya, yb, o.ny || 4)) { const py = PY(v); c.strokeStyle = "rgba(148,163,184,.17)"; c.beginPath(); c.moveTo(x + ml, py); c.lineTo(x + ml + pw, py); c.stroke(); c.fillStyle = "#94a3b8"; c.fillText(tf(v), x + ml - 7, py); }
  c.textAlign = "center"; c.textBaseline = "top";
  for (const v of (o.logx ? logTicks(xa, xb) : ticks(xa, xb, o.nx || 6))) { const px = PX(v); c.strokeStyle = "rgba(148,163,184,.17)"; c.beginPath(); c.moveTo(px, y + mt); c.lineTo(px, y + mt + ph); c.stroke(); c.fillStyle = "#94a3b8"; c.fillText(tf(v), px, y + mt + ph + 6); }
  c.strokeStyle = "#475569"; c.strokeRect(x + ml, y + mt, pw, ph);
  c.fillStyle = "#cbd5e1"; c.font = "700 18px Manrope, system-ui, sans-serif"; c.textBaseline = "bottom"; c.fillText(o.xl || "", x + ml + pw / 2, y + h - 4);
  c.save(); c.translate(x + 18, y + mt + ph / 2); c.rotate(-Math.PI / 2); c.textBaseline = "middle"; c.fillText(o.yl || "", 0, 0); c.restore();
  c.save(); c.beginPath(); c.rect(x + ml, y + mt, pw, ph); c.clip();
  for (const l of o.hl || []) { c.strokeStyle = l.c || "#f43f5e"; c.setLineDash([8, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(x + ml, PY(l.y)); c.lineTo(x + ml + pw, PY(l.y)); c.stroke(); if (l.t) { c.fillStyle = l.c || "#f43f5e"; c.font = "700 16px Manrope, sans-serif"; c.textAlign = "right"; c.textBaseline = "bottom"; c.fillText(l.t, x + ml + pw - 6, PY(l.y) - 3); } }
  for (const l of o.vl || []) { c.strokeStyle = l.c || "#f43f5e"; c.setLineDash([8, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(PX(l.x), y + mt); c.lineTo(PX(l.x), y + mt + ph); c.stroke(); if (l.t) { c.fillStyle = l.c || "#f43f5e"; c.font = "700 16px Manrope, sans-serif"; c.textAlign = "left"; c.textBaseline = "top"; c.fillText(l.t, PX(l.x) + 4, y + mt + 4); } }
  c.setLineDash([]);
  for (const s of o.series || []) {
    c.strokeStyle = c.fillStyle = s.c || "#38bdf8"; c.lineWidth = s.w || 2.6; c.setLineDash(s.dash || []); c.lineJoin = "round";
    if (s.sticks) { for (const [a, b] of s.pts) { c.beginPath(); c.moveTo(PX(a), PY(0)); c.lineTo(PX(a), PY(b)); c.stroke(); } continue; }
    if (s.dots) { for (const [a, b] of s.pts) { c.beginPath(); c.arc(PX(a), PY(b), s.r || 6, 0, 7); c.fill(); } continue; }
    c.beginPath(); s.pts.forEach(([a, b], i) => (i ? c.lineTo(PX(a), PY(b)) : c.moveTo(PX(a), PY(b)))); c.stroke();
  }
  c.setLineDash([]);
  c.font = "700 16px Manrope, system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "bottom";
  for (const t of o.marks || []) { c.fillStyle = t.c || "#fde68a"; c.fillText(t.t, PX(t.x), Math.max(y + mt + 18, PY(t.y) - 5)); }
  c.restore(); c.restore();
  return { PX, PY };
}
// mon — компьютерын дэлгэц + гар; head(гарчиг, баруун текст) — толгойн мөр
function mon(X, x, z, o = {}) {
  const m = X.monitor({ w: o.w || 4.6, h: o.h || 2.8 }); X.add(m.g, x, 0, z, o.ry || 0); X.tag(m.g, o.tag || "Компьютер — хэмжилтийн програм");
  X.add(X.rbox(2.1, 0.07, 0.62, 0.03, "#1f2937", { r: 0.5 }), x - 0.2, 0, z + 1.35, o.ry || 0);
  m.head = (t, r) => { const c = m.ctx; c.fillStyle = "#0b1222"; c.fillRect(0, 0, m.W, m.H); c.fillStyle = "#1e293b"; c.fillRect(0, 0, m.W, 46); c.font = "800 24px Manrope, system-ui, sans-serif"; c.textBaseline = "middle"; c.textAlign = "left"; c.fillStyle = "#e2e8f0"; c.fillText(t, 16, 24); if (r) { c.textAlign = "right"; c.fillStyle = "#7dd3fc"; c.fillText(r, m.W - 16, 24); } };
  return m;
}
// dmat — өнгө нь өөрчлөгддөг өөрийн материал (setHex)
function dmat(X, hex, o = {}) {
  const m = new X.T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0 });
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 0; }
  let last = hex; m.setHex = (h) => { if (h !== last) { last = h; m.color.copy(X.col(h)); } }; m.glow = (e, i) => { m.emissive.copy(X.col(e)); m.emissiveIntensity = i; };
  return m;
}
// gradMesh — хоолойн хуваарь (нээлттэй цилиндрийн нум, +z тийш)
function gradMesh(X, r, h, n, o = {}) {
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 1024; const c = cv.getContext("2d");
  c.strokeStyle = c.fillStyle = o.color || "#1e293b"; c.lineWidth = 3; c.font = "700 30px Manrope, sans-serif";
  for (let i = 0; i <= n; i++) { const yy = 1016 - 1008 * i / n, maj = i % (o.every || 5) === 0; c.beginPath(); c.moveTo(0, yy); c.lineTo(maj ? 40 : 22, yy); c.stroke(); if (maj && o.lab) c.fillText(String(o.lab(i)), 44, yy + 10); }
  const tex = new X.T.CanvasTexture(cv); tex.encoding = X.T.sRGBEncoding;
  const geo = new X.T.CylinderGeometry(r, r, h, 20, 1, true, -0.85, 1.7); geo.translate(0, h / 2, 0);
  const m = new X.T.Mesh(geo, new X.T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: X.T.DoubleSide, toneMapped: false })); m.renderOrder = 3; return m;
}
const addMesh = (X, geo, mt, x = 0, y = 0, z = 0) => { const m = new X.T.Mesh(geo, mt); m.position.set(x, y, z); X.g.add(m); return m; };

/* ======================= chrom — хроматограф ======================= */
/* ---- tlc: нимгэн давхаргын хроматограф ---- */
function chromTLC(X) {
  // [нэр, Rf (100% туйлт уусгагчид), n (туйлшралын мэдрэг чанар), өнгө (харагдах гэрэлд)]  — Rf = 1/(1+k), k = k₁·φ⁻ⁿ (Снайдер–Сочевинский)
  const CMP = { asp: ["Аспирин", 0.65, 1.2], par: ["Парацетамол", 0.45, 1.4], caf: ["Кофеин", 0.2, 1.5],
    car: ["β-Каротин", 0.98, 0.5, "#f59e0b"], phe: ["Феофитин", 0.85, 1.0, "#78716c"], cha: ["Хлорофилл a", 0.75, 1.1, "#15803d"], chb: ["Хлорофилл b", 0.65, 1.2, "#84cc16"], xan: ["Ксантофилл", 0.6, 1.3, "#eab308"],
    bza: ["Бензойн хүчил", 0.45, 1.4], mbz: ["Метил бензоат", 0.9, 0.9] };
  const MIX = {
    cit: { n: "Цитрамон шахмал", sol: "этилацетат", ids: ["asp", "par", "caf"], lanes: [["А", [["asp", 1]]], ["П", [["par", 1]]], ["К", [["caf", 1]]], ["Д", [["asp", 0.9], ["par", 0.7], ["caf", 0.6]], 1]] },
    par: { n: "Парацетамол шахмал", sol: "этилацетат", ids: ["asp", "par", "caf"], lanes: [["А", [["asp", 1]]], ["П", [["par", 1]]], ["К", [["caf", 1]]], ["Д", [["par", 1]], 1]] },
    pig: { n: "Ногооны пигмент (бууцай, лууван)", sol: "ацетон", ids: ["car", "phe", "cha", "chb", "xan"], lanes: [["Бу", [["car", 0.5], ["phe", 0.25], ["cha", 1], ["chb", 0.6], ["xan", 0.5]], 1], ["Лу", [["car", 1], ["xan", 0.15]], 1]] },
    syn: { n: "Эфиржүүлэлт: бензойн хүчил → метил бензоат", sol: "этилацетат", ids: ["bza", "mbz"], lanes: [["ЭБ", [["bza", 1]]], ["УХ", [["bza", 0.45], ["mbz", 0.8]], 1], ["ЦБ", [["mbz", 1], ["bza", 0.06]], 1]] },
  };
  const KAP = 3.2, ZMAX = 8; // Уошберн: z² = κt (хурдасгасан; бодитоор 8 см ≈ 15 мин)
  const M = () => MIX[X.p.mix] || MIX.cit;
  const rf0 = (id, phi) => { const [, r1, n] = CMP[id]; return 1 / (1 + (1 - r1) / r1 * Math.pow(Math.max(0.02, phi), -n)); };
  /* ---- 3D ---- */
  const cx = -2.3;
  const tank = X.add(X.box(1.9, 2.4, 1.0, X.glass()), cx, 0, 0); tank.renderOrder = 2; X.tag(tank, "Хөгжүүлэх сав (уусгагчийн уураар ханасан)");
  const lid = X.add(X.box(2.06, 0.08, 1.14, X.glass()), cx, 2.4, 0); lid.renderOrder = 2; X.tag(lid, "Таг — уусгагчийн уурыг хадгална");
  X.add(X.box(1.84, 0.1, 0.94, "#c7ddff", { op: 0.55 }), cx, 0.005, 0);
  X.add(X.box(1.6, 2.0, 0.01, "#eef2f7"), cx, 0.05, -0.43);
  const plate = X.screen(1.0, 2.0, { px: 256, bg: "#f5f6f1" }), pg = new X.T.Group(); X.add(pg, cx, 1.07, 0.06);
  plate.mesh.position.z = 0.012; pg.add(plate.mesh); const back = X.box(1.03, 2.03, 0.02, "#cfd4dc", { m: 0.6, r: 0.3 }); back.position.y = -1.015; pg.add(back);
  X.tag(plate.mesh, "ТДХ хавтан — силикагель F₂₅₄, 5×10 см");
  const IN = [cx, 1.07, 0.06, -0.1], OUT = [1.95, 1.4, 0.3, -0.12];
  X.add(X.rbox(1.4, 0.32, 0.5, 0.05, "#475569"), 1.95, 0, 0.3); // хавтан тавих тавиур
  const lamp = new X.T.Group(); X.add(lamp, 1.95, 2.8, 1.05); lamp.rotation.x = 0.5;
  lamp.add(X.rbox(1.5, 0.3, 0.55, 0.06, "#1f2937", { r: 0.4 })); const hnd = X.cyl(0.06, 0.06, 0.6, "#111827"); hnd.position.set(0, 0.28, 0); lamp.add(hnd);
  const tubeM = dmat(X, "#4c1d95", { e: "#8b5cf6", ei: 0 }), tube = X.box(1.3, 0.04, 0.32, tubeM); tube.position.y = -0.03; lamp.add(tube);
  const beamM = new X.T.MeshBasicMaterial({ color: X.col("#8b5cf6"), transparent: true, opacity: 0.16, depthWrite: false, blending: X.T.AdditiveBlending, side: X.T.DoubleSide, toneMapped: false });
  const beam = X.cyl(0.75, 0.3, 1.55, beamM, { open: true }); beam.rotation.x = Math.PI; beam.position.y = -0.03; beam.visible = false; lamp.add(beam);
  X.tag(lamp, "УЯ чийдэн 254 нм — дарж асаах/унтраах", () => toggleUV());
  const rack = X.rack(4, { gap: 0.42 }); X.add(rack.g, -0.1, 0, -1.6);
  rack.slots.forEach(([x, y, z], i) => { const t = X.vessel("tube", { r: 0.1, h: 0.95, color: ["#fef3c7", "#e0f2fe", "#dcfce7", "#fce7f3"][i], level: 0.5, op: 0.5 }); X.add(t.g, -0.1 + x, y, -1.6 + z); });
  X.tag(rack.g, "Дээж ба стандартын уусмал (метанолд)");
  const cap = X.vessel("beaker", { r: 0.24, h: 0.55, level: 0.3, color: "#e2e8f0", op: 0.3 }); X.add(cap.g, 0.25, 0, 0.95);
  for (let i = 0; i < 3; i++) { const c = X.cyl(0.012, 0.012, 1.0, X.glass()); c.position.set(0.25 + (i - 1) * 0.06, 0.05, 0.95); c.rotation.z = (i - 1) * 0.12; X.g.add(c); }
  X.tag(cap.g, "Капилляр — дээжийг толбо болгон түрхэнэ");
  const b1 = X.add(X.bottle({ label: "Гексан", color: "#e5e7eb", h: 1.2 }), -5.0, 0, -1.7), b2 = X.add(X.bottle({ label: "", color: "#fde68a", h: 1.2 }), -4.1, 0, -2.0);
  X.tag(b1, "Гексан (туйлт бус уусгагч)"); X.tag(b2, "Туйлт уусгагч");
  const ruler = X.add(X.box(2.2, 0.02, 0.3, "#f8fafc"), 0.6, 0, 1.9); X.tag(ruler, "Шугам (1 мм хуваарьтай) — Rf хэмжинэ");
  const rt = X.text("0   1   2   3   4   5   6   7   8   9  10 см", { w: 2.1, size: 40, color: "#111827" }); rt.rotation.x = -Math.PI / 2; rt.position.set(0.6, 0.025, 1.9); X.g.add(rt);
  const lbl = X.label("", [cx, 2.95, 0.3], { cls: "big" }); X.label("УЯ 254 нм", [1.95, 3.35, 1.1]);
  /* ---- төлөв ---- */
  let phase = 0, t = 0, front = 0, uvOn = false, pmv = 1, rfN = {}, dAcc = 0, done = new Set(), polRec = new Set();
  const rfOf = (id) => clamp(rf0(id, X.p.pol / 100) + (rfN[id] || 0), 0.01, 0.99);
  function newPlate() { phase = 0; t = 0; front = 0; pmv = 1; rfN = {}; for (const id in CMP) rfN[id] = X.noise(0.006); setPose(IN); draw(); }
  function setPose(P) { pg.position.set(P[0], P[1], P[2]); pg.rotation.x = P[3]; }
  function draw() {
    const mx = M(), zf = front;
    plate.set((c, W, H) => {
      const pc = H / 10, uv = uvOn;
      c.fillStyle = uv ? "#79eb9b" : "#f5f6f1"; c.fillRect(0, 0, W, H);
      if (phase === 1) { c.fillStyle = uv ? "rgba(8,60,40,.17)" : "rgba(100,120,150,.14)"; c.fillRect(0, H - (1 + zf) * pc, W, (1 + zf) * pc); }
      c.strokeStyle = "rgba(55,60,70,.6)"; c.lineWidth = 1.5; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(8, H - pc); c.lineTo(W - 8, H - pc); c.stroke(); c.setLineDash([]);
      if (phase === 2) { const fy = H - (1 + zf) * pc; c.strokeStyle = "rgba(30,35,45,.85)"; c.beginPath(); c.moveTo(8, fy); c.lineTo(W - 8, fy); c.stroke(); c.fillStyle = "#334155"; c.font = "700 15px Manrope, sans-serif"; c.textAlign = "right"; c.fillText("фронт", W - 8, fy - 7); }
      const n = mx.lanes.length;
      mx.lanes.forEach(([nm, comps], li) => {
        const x = W * (li + 1) / (n + 1);
        c.fillStyle = "#334155"; c.font = "800 19px Manrope, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(nm, x, H - pc * 0.45);
        for (const [id, amt] of comps) {
          const col = CMP[id][3]; if (!uv && !col) continue;
          const rf = rfOf(id), d = rf * zf, yy = H - (1 + d) * pc, rx = (0.17 + 0.07 * amt + 0.022 * d) * pc, ry = (0.09 + 0.04 * amt + 0.03 * d) * pc, a = clamp(0.22 + 0.7 * amt, 0, 0.92);
          const rgb = uv ? [55, 25, 85] : hex2rgb(col), gr = c.createRadialGradient(0, 0, 0, 0, 0, rx);
          gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.65, `rgba(${rgb},${a * 0.75})`); gr.addColorStop(1, `rgba(${rgb},0)`);
          c.save(); c.translate(x, yy); c.scale(1, ry / rx); c.fillStyle = gr; c.beginPath(); c.arc(0, 0, rx, 0, 7); c.fill(); c.restore();
        }
      });
    });
  }
  function toggleUV() { uvOn = !uvOn; tubeM.glow("#8b5cf6", uvOn ? 2.4 : 0); tubeM.setHex(uvOn ? "#c4b5fd" : "#4c1d95"); beam.visible = uvOn; draw(); if (uvOn && phase === 2) X.step(4); X.act("uv", { on: uvOn }); }
  function setSol() { const s = M().sol; X.tag(b2, `${s[0].toUpperCase() + s.slice(1)} (туйлт уусгагч)`); }
  function measure() {
    const mx = M(), fm = Math.round((front + X.noise(0.04)) * 20) / 20, spots = [];
    mx.lanes.forEach(([nm, comps, smp]) => comps.forEach(([id, amt]) => { if (!uvOn && !CMP[id][3]) return; const d = Math.round((rfOf(id) * front + X.noise(0.03)) * 20) / 20; spots.push({ lane: nm, id, amt, smp: !!smp, d, rf: d / fm }); }));
    return { fm, spots };
  }
  function conclude(ms) {
    const mx = M(), std = ms.spots.filter((s) => !s.smp), smp = ms.spots.filter((s) => s.smp), out = [];
    const name = (s) => { const m = std.find((q) => Math.abs(q.rf - s.rf) <= 0.035); return m ? CMP[m.id][0] : null; };
    if (X.p.mix === "pig") { const bu = smp.filter((s) => s.lane === "Бу").sort((a, b) => b.rf - a.rf); out.push(`Бууцайнаас ${bu.length} пигмент ялгарлаа: ${bu.map((s) => `${CMP[s.id][0]} (Rf ${s.rf.toFixed(2)})`).join(", ")}. Лууванд голчлон β-каротин.`); }
    else if (X.p.mix === "syn") { const ux = smp.filter((s) => s.lane === "УХ"), cb = smp.filter((s) => s.lane === "ЦБ"), sm = std[0];
      out.push(`Урвалын хольцод ${ux.length} толбо: эхлэлийн бодистой ижил Rf ${sm ? sm.rf.toFixed(2) : "—"} (үлдсэн бензойн хүчил → урвал бүрэн биш) ба шинэ толбо Rf ${ux.find((s) => s.id === "mbz")?.rf.toFixed(2) ?? "—"} (метил бензоат). Цэвэршүүлсэн бүтээгдэхүүнд ${cb.length > 1 ? "үндсэн толбоос гадна эхлэлийн бодисын бүдэг ул мөр үлдсэн — дахин цэвэршүүлэх" : "ганц толбо — цэвэр"}.`); }
    else { const d = smp.map((s) => ({ s, n: name(s) })); out.push(`Дээжийн толбууд: ${d.map(({ s, n }) => `Rf ${s.rf.toFixed(2)} → ${n || "үл таних"}`).join("; ")}. Шахмалд <b>${[...new Set(d.map((q) => q.n).filter(Boolean))].join(", ") || "—"}</b> илэрлээ.`); }
    const rs = smp.map((s) => s.rf).sort((a, b) => a - b), gaps = rs.slice(1).map((v, i) => v - rs[i]), mg = gaps.length ? Math.min(...gaps) : null;
    let q = "";
    if (rs.length && rs[rs.length - 1] > 0.85) q = "Толбо фронт руу дөхсөн — туйлт уусгагчийн хувийг багасга.";
    else if (rs.length && rs[0] < 0.12) q = "Толбо эхлэлийн шугамд ойр — туйлт уусгагчийн хувийг нэмэгдүүл.";
    else if (mg != null && mg < 0.06) q = `Хамгийн ойр толбуудын ΔRf = ${mg.toFixed(2)} — бүрэн ялгарсангүй.`;
    else q = mg != null ? `Хамгийн бага ΔRf = ${mg.toFixed(2)}, бүх толбо 0.15–0.85 мужид — ялгарал сайн.` : "";
    return out.join(" ") + " " + q;
  }
  const params = [{ k: "mix", n: "Дээж", opts: Object.entries(MIX).map(([k, v]) => [k, v.n]), v: "cit" }, { k: "pol", n: "Туйлт уусгагчийн хувь (гександ)", u: "%", min: 5, max: 100, step: 5, v: 50 }];
  return {
    title: "Нимгэн давхаргын хроматограф (ТДХ): Rf ба туйлшрал",
    goal: "Уусгагчийн туйлшралыг өөрчилж ТДХ хавтан дээр бодисуудыг ялгах, УЯ гэрлээр толбыг илрүүлж Rf тооцоолох, стандарттай харьцуулан таних, цэвэршилтийг үнэлэх.",
    kit: ["ТДХ хавтан (силикагель 60 F₂₅₄, 5×10 см)", "Хөгжүүлэх сав, таг, шүүлтүүр цаас", "Капилляр, харандаа, шугам", "Гексан, этилацетат, ацетон", "Стандарт ба дээжийн уусмал", "УЯ чийдэн 254 нм"],
    theory: "<p><b>Адсорбцийн хроматограф</b>: туйлт силикагель (суурин фаз) туйлт бодисыг хүчтэй барина. Уусгагчийн (хөдөлгөөнт фаз) туйлшрал өсөхөд бодисууд дээш явна. Элюотроп эгнээ: гексан &lt; толуол &lt; дихлорметан &lt; этилацетат &lt; ацетон &lt; метанол.</p><p><b>R<sub>f</sub> = толбоны явсан зай / уусгагчийн фронтын зай</b> (0…1). Тохиромжтой муж 0.2–0.8, ялгарал ΔR<sub>f</sub> ≥ 0.1. Загвар: R<sub>f</sub> = 1/(1+k), lg k = lg k₁ − n·lg φ.</p><p>F₂₅₄ индикатор УЯ (254 нм) гэрэлд ногоон гэрэлтэнэ; ароматик бодис гэрлийг шингээж <b>бараан толбо</b> болно. Эхлэлийн шугам уусгагчийн түвшнээс дээр байх ёстой.</p>",
    safety: "Уусгагчийг татах шүүгээнд хэрэглэнэ — гексан, этилацетат шатамхай. УЯ чийдэн рүү шууд харахгүй (нүд, арьс гэмтээнэ), хамгаалалтын шил зүүнэ.",
    steps: ["Хавтанд харандаагаар эхлэлийн шугам (1 см) татаж, капилляраар дээж, стандартуудыг түрхэнэ (бэлэн)", "Уусгагчийн туйлшралыг сонгож, саванд 0.5 см өндөрт хийж ханаана", "Хавтанг саванд хийж хөгжүүлнэ («Хөгжүүлэх»)", "Фронт дээд захаас 1 см үлдэхэд гаргаж, фронтыг тэмдэглэнэ", "УЯ чийдэн (254 нм) дор толбуудыг харж дугуйлна", "Rf = толбоны зай / фронтын зай-г тооцож стандарттай харьцуулна («Бүртгэх»)", "Өөр туйлшралаар давтаж, ялгарлыг оновчлоно"],
    params,
    actions: [{ k: "dev", n: "Хөгжүүлэх", pri: true, icon: "play" }, { k: "uv", n: "УЯ чийдэн", icon: "eye" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Туйлт уусгагч, %", y: "Rf", type: "both", yr: [0, 1], xr: [0, 100], series: MIX.cit.ids.map((id) => ({ n: CMP[id][0] })) },
    cols: ["Уусгагч, %", "Зам", "Бодис / толбо", "Зай, см", "Фронт, см", "Rf"],
    view: { pos: [-0.2, 4.4, 11.5], target: [-0.5, 1.4, 0] },
    reset() { uvOn = true; toggleUV(); newPlate(); polRec = new Set(); X.chartCfg({ series: M().ids.map((id) => ({ n: CMP[id][0] })) }); X.result(null); X.step(0); setSol(); },
    onParam(k) { if (phase !== 0 || front > 0) X.note("Шинэ хавтан бэлтгэлээ — уусгагч/дээж солигдсон"); newPlate(); if (k === "mix") { X.chartCfg({ series: M().ids.map((id) => ({ n: CMP[id][0] })) }); polRec = new Set(); X.result(null); setSol(); } X.step(1); },
    onAction(k) {
      if (k === "dev") { if (phase === 1) return X.note("Хавтан хөгжиж байна…"); newPlate(); phase = 1; X.step(1); X.step(2); X.act("dev", { n: "Хөгжиж байна…" }); }
      else if (k === "uv") toggleUV();
      else if (k === "rec") {
        if (phase !== 2) return X.note("Эхлээд хавтанг хөгжүүлнэ үү", true);
        if (!uvOn && !M().lanes.some(([, cs]) => cs.some(([id]) => CMP[id][3]))) return X.note("Толбо харагдахгүй байна — УЯ чийдэнг асаана уу", true);
        const ms = measure(), mx = M(), seen = new Set();
        ms.spots.forEach((s, i) => { const nm = s.smp ? (X.p.mix === "pig" ? CMP[s.id][0] : `толбо ${i + 1}`) : CMP[s.id][0]; X.row([X.p.pol, s.lane, nm, s.d, ms.fm, +s.rf.toFixed(3)]); if (!seen.has(s.id)) { seen.add(s.id); X.plot(mx.ids.indexOf(s.id), X.p.pol, +s.rf.toFixed(3)); } });
        polRec.add(X.p.pol); X.step(5); if (polRec.size >= 2) X.step(6);
        X.result(conclude(ms)); X.sync();
      }
    },
    tick(dt) {
      if (phase === 1) { t += dt; front = Math.min(ZMAX, Math.sqrt(KAP * t)); dAcc += dt; if (dAcc > 0.12) { dAcc = 0; draw(); }
        if (front >= ZMAX) { phase = 2; pmv = 0; X.step(3); X.act("dev", { n: "Шинэ хавтан" }); X.note("Фронтыг тэмдэглэлээ — хавтанг хатааж УЯ гэрлээр харна"); draw(); X.sync(); } }
      if (phase === 2 && pmv < 1) { pmv = Math.min(1, pmv + dt * 0.9); const e = pmv * pmv * (3 - 2 * pmv), lift = Math.sin(pmv * Math.PI) * 1.4; setPose([IN[0] + (OUT[0] - IN[0]) * e, IN[1] + (OUT[1] - IN[1]) * e + lift, IN[2] + (OUT[2] - IN[2]) * e, IN[3] + (OUT[3] - IN[3]) * e]); lid.position.y = 2.4 + Math.sin(pmv * Math.PI) * 0.5; }
      lbl.set(phase === 0 ? "Хавтан бэлэн" : `Фронт ${front.toFixed(1)} см`);
    },
    read: () => [["Фронт", front.toFixed(2), "см"], ["Хугацаа (бодит)", mmss(t * 45)], ["Уусгагч", `${X.p.pol}% ${M().sol}`], ["Хавтан", ["бэлэн", "хөгжиж байна", "хөгжсөн"][phase]]],
    busy: () => phase === 1,
    snap: () => ({ phase, t: +t.toFixed(2), uv: uvOn }),
    load(s) { if (!s) return; t = s.t || 0; front = Math.min(ZMAX, Math.sqrt(KAP * t)); phase = s.phase || 0; pmv = 1; setPose(phase === 2 ? OUT : IN); if (!!s.uv !== uvOn) toggleUV(); draw(); },
  };
}

/* ---- hplc / pest / gpc: шингэний хроматограф ---- */
function chromLC(X, kind) {
  const gpc = kind === "gpc", pest = kind === "pest";
  // [нэр, lg k_w, S, хариу (mAU·с / (мг/л))] — урвуу фазын LSS загвар: lg k = lg k_w − S·φ
  const AN = pest ? [["Тиаметоксам", 1.9, 4.6, 95], ["Имидаклоприд", 2.3, 4.9, 110], ["Карбендазим", 2.55, 5.0, 130]]
    : [["Кофеин", 1.5, 4.0, 12], ["Сорбины хүчил", 2.2, 5.0, 30], ["Бензойн хүчил", 2.5, 5.7, 9]];
  const VI = gpc ? { ps: { n: "PS стандарт хольц", std: true }, rad: { n: "Полистирол (радикал)", Mn: 85000, D: 2.1 }, ani: { n: "Полистирол (анион)", Mn: 52000, D: 1.06 }, rec: { n: "Дахин боловсруулсан ПС", Mn: 41000, D: 2.8 } }
    : pest ? { std: { n: "Стандарт 0.50 мг/л", c: [0.5, 0.5, 0.5], std: true }, tom: { n: "Улаан лооль", c: [0.06, 0.32, 0.41], mrl: [0.2, 0.5, 0.3] }, app: { n: "Алим", c: [0, 0.12, 0.08], mrl: [0.3, 0.5, 0.2] }, cab: { n: "Байцаа", c: [0.27, 0.04, 0], mrl: [0.2, 0.5, 0.1] } }
    : { std: { n: "Стандарт хольц", c: [50, 20, 30], std: true }, en: { n: "Энерги ундаа (1:10)", c: [32, 0, 16.4], dil: 10 }, cola: { n: "Кола (1:5)", c: [19.6, 0, 29.8], dil: 5 }, jui: { n: "Жимсний ундаа (1:5)", c: [0, 41, 12.5], dil: 5 } };
  const LIM = [null, 300, 150]; // ундаанд зөвшөөрөгдөх дээд хэмжээ, мг/л (сорбины, бензойн хүчил)
  const PSM = [1090000, 285000, 66000, 19000, 4900, 1200];
  const lgMv = (ve) => 10.45 - 0.36 * ve - 0.0035 * (ve - 15.5) ** 3; // баганын жинхэнэ калибровк (үл мэдэгдэх)
  const veOf = (lm) => { let lo = 6, hi = 26; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (lgMv(m) > lm) lo = m; else hi = m; } return (lo + hi) / 2; };
  const keys = Object.keys(VI);
  /* ---- 3D: HPLC систем ---- */
  const sx = -3.7, W = 2.7, D = 2.2; let yy = 0;
  const mod = (h, label, scr) => { const d = X.device({ w: W, h, d: D, color: "#eef1f5", label, labelY: h * 0.27, screen: scr === false ? false : { w: 0.95, h: 0.34, x: 0.74, y: h * 0.67, px: 220 } }); X.add(d.g, sx, yy, 0); d.y = yy; yy += h + 0.03; return d; };
  const pump = mod(0.9, gpc ? "Изократ насос" : "Бинар насос"), as = mod(1.2, "Автосэмплер"), oven = mod(0.85, gpc ? "Баганын зуух 35 °C" : "Баганын термостат 30 °C", false), det = mod(0.85, gpc ? "RI детектор" : "УЯ-ДАД детектор");
  X.tag(pump.g, "Өндөр даралтын насос — хөдөлгөөнт фазыг тогтмол урсгана"); X.tag(as.g, "Автосэмплер — дээжийг автоматаар тарина"); X.tag(oven.g, "Баганын термостат");
  X.tag(det.g, gpc ? "Хугарлын илтгэгчийн (RI) детектор — массын концентрацад пропорц" : "Диодын матриц детектор (УЯ-харагдах гэрэл)");
  X.add(X.rbox(W, 0.1, D, 0.03, "#d8dee8"), sx, yy, 0); yy += 0.1;
  const bA = X.add(X.bottle({ label: gpc ? "ТГФ" : pest ? "Ус" : "Буфер", color: "#dbeafe", h: 1.1, r: 0.36 }), sx - (gpc ? 0 : 0.6), yy, 0);
  X.tag(bA, gpc ? "Тетрагидрофуран (ТГФ) — хөдөлгөөнт фаз" : pest ? "А: ус + 0.1% шоргоолжны хүчил" : "А: фосфатын буфер pH 3.0");
  if (!gpc) X.tag(X.add(X.bottle({ label: "ACN", color: "#fef9c3", h: 1.1, r: 0.36 }), sx + 0.45, yy, 0), "B: ацетонитрил (органик модификатор)");
  X.add(X.tube([[sx - 0.3, yy + 1.45, 0], [sx + 1.2, yy + 0.9, 0.35], [sx + 1.44, yy - 1.6, 0.6], [sx + 1.44, 0.7, 0.9], [sx + 1.15, 0.45, D / 2 + 0.04]], 0.025, "#f59e0b", { seg: 40 }));
  X.add(X.rbox(1.5, 0.07, 0.72, 0.03, "#cbd5e1"), sx - 0.42, as.y + 0.2, D / 2 + 0.36);
  const vx = (i) => sx - 0.95 + i * 0.34, vz = D / 2 + 0.36, vy = as.y + 0.27;
  keys.forEach((k, i) => { const v = X.cyl(0.07, 0.07, 0.28, X.glass()); v.position.set(vx(i), vy, vz); X.g.add(v); const c = X.cyl(0.076, 0.076, 0.07, i === 0 ? "#dc2626" : "#2563eb"); c.position.set(vx(i), vy + 0.28, vz); X.g.add(c); X.tag(v, `Шил (вайл) ${i + 1}: ${VI[k].n}`); });
  const nd = X.add(X.box(0.24, 0.16, 0.24, "#334155"), vx(0), as.y + 0.95, vz), ndl = X.add(X.cyl(0.015, 0.015, 0.42, "#cbd5e1", { m: 0.9, r: 0.2 }), vx(0), as.y + 0.53, vz);
  X.tag(nd, "Тарилгын зүү");
  const cl = gpc ? 1.7 : 1.4, cols = gpc ? [0.3, 0.6] : [0.5];
  const colM = cols.map((cy) => { const c = X.add(X.cyl(0.075, 0.075, cl, "#d4d4d8", { m: 0.9, r: 0.22 }), sx + 0.85, oven.y + cy, D / 2 + 0.12); c.rotation.z = Math.PI / 2; X.tag(c, gpc ? "GPC багана — стирол-дивинилбензол гель (10²–10⁷ г/моль), 300×7.8 мм" : "C18 багана 150×4.6 мм, 5 мкм"); return c; });
  X.add(X.tube([[sx + 0.6, as.y + 0.25, D / 2 + 0.06], [sx + 1.15, as.y - 0.05, D / 2 + 0.2], [sx + 1.05, oven.y + cols[0], D / 2 + 0.13], [sx + 0.88, oven.y + cols[0], D / 2 + 0.12]], 0.02, "#94a3b8", { m: 0.8 }));
  X.add(X.tube([[sx + 0.85 - cl, oven.y + cols[cols.length - 1], D / 2 + 0.12], [sx - 1.2, oven.y + 0.7, D / 2 + 0.15], [sx - 1.05, det.y + 0.4, D / 2 + 0.06]], 0.02, "#94a3b8", { m: 0.8 }));
  const wst = X.add(X.bottle({ label: "Хаягдал", color: "#d6d3d1", h: 1.0, r: 0.34 }), sx - 2.05, 0, 0.9); X.tag(wst, "Хаягдлын сав");
  X.add(X.tube([[sx - 1.3, det.y + 0.3, 0.6], [sx - 1.9, det.y - 0.5, 0.9], [sx - 2.05, 1.6, 0.9]], 0.02, "#e5e7eb"));
  const ledM = dmat(X, "#14532d", { e: "#22c55e", ei: 1.2 }); X.add(X.sphere(0.05, ledM), sx - 1.15, det.y + 0.68, D / 2 + 0.03);
  const m = mon(X, 2.0, -0.3, { w: 4.6, h: 2.9, tag: gpc ? "Компьютер — GPC програм (калибровк, Mn, Mw)" : "Компьютер — хроматограммын програм" });
  const lblT = X.label("", [2.0, 4.55, -0.3], { cls: "big" }); X.label(gpc ? "GPC багана" : "Багана", colM[0]);
  /* ---- загвар ---- */
  let run = null, prev = null, last = null, scrAcc = 0, ledOn = false, fit = null, stats = null;
  const RF = [null, null, null], RES = {}, cal = [];
  const eta = (phi) => 0.89 * (1 - phi) + 0.37 * phi + 0.55 * phi * (1 - phi);
  const press = () => gpc ? 31 * X.p.F : 92 * X.p.F * eta(X.p.phi / 100) / 0.89;
  function mkRun(k) {
    const v = VI[k], F = +X.p.F, pk = []; let T;
    if (gpc) {
      const sb = 0.12 + 0.06 * F; // зурвасын тэлэлт (σ), мл
      if (v.std) PSM.forEach((Mw) => { const ve = veOf(Math.log10(Mw)) + X.noise(0.008); pk.push({ n: sp3(Mw), M: Mw, t: ve / F, s: sb / F, A: 40 / F * (1 + X.noise(0.01)), named: true }); });
      else { const s2 = Math.log(v.D), sl = Math.sqrt(s2), mu = Math.log(v.Mn) + s2 / 2, n = 48, dl = 7 * sl / (n - 1);
        for (let i = 0; i < n; i++) { const ln = mu + sl * (-3.5 + 7 * i / (n - 1)), w = G(ln, mu, sl) * dl / (sl * Math.sqrt(2 * Math.PI)); pk.push({ t: veOf(ln / Math.LN10) / F, s: sb / F, A: 170 / F * w }); } }
      pk.push({ t: 20.7 / F, s: 0.12 / F, A: -5 / F }, { t: 21.4 / F, s: 0.1 / F, A: 3.5 / F }); T = 23 / F;
    } else {
      const phi = X.p.phi / 100, t0 = 1.5 / F, H = 6 + 4 / F + 5 * F, N = 150000 / H, sc = pest ? 0.12 : 1;
      v.c.forEach((c, i) => { if (!(c > 0)) return; const [n, lk, S, rf] = AN[i], t = t0 * (1 + 10 ** (lk - S * phi)) * (1 + X.noise(0.002)); pk.push({ i, n, t, s: t / Math.sqrt(N), A: c * rf / 60 * (1 + X.noise(0.007)), named: true }); });
      pk.push({ t: t0, s: 0.03, A: -0.35 * sc }, { t: t0 * 1.1, s: 0.05, A: 0.45 * sc });
      if (!v.std) pk.push({ t: t0 * (1 + 10 ** (0.9 - 2.5 * phi)), s: 0.1, A: 2.2 * sc }, { t: t0 * (1 + 10 ** (2.0 - 5.2 * phi)), s: 0.12, A: 1.1 * sc });
      T = clamp(Math.max(t0 * 3, ...pk.filter((p) => p.named).map((p) => p.t)) * 1.12 + 0.8, 5, 45);
    }
    return { k, pk, T, F, phi: X.p.phi, t: 0, nx: 0, dt: T / 560, pts: [], done: false, x: gpc ? F : 1 };
  }
  function finish() {
    const r = run; r.done = true; last = r; ledOn = false;
    const named = r.pk.filter((p) => p.named).sort((a, b) => a.t - b.t);
    r.res = named.map((p, j) => { const q = named[j - 1], t = p.t + X.noise(0.002); return { n: p.n, i: p.i, M: p.M, t, ve: t * r.F, A: p.A * 60 * (1 + X.noise(0.006)), Rs: q ? 2 * (p.t - q.t) / (4 * p.s + 4 * q.s) : null }; });
    if (VI[r.k].std) X.step(gpc ? 1 : 2); else X.step(3);
    X.note(`Тарилга дууслаа: ${VI[r.k].n}`); drawMon(); X.sync();
  }
  function mwd(r) {
    const ys = r.pts.filter(([v]) => v > 8 && v < 20.2), mx = Math.max(...ys.map((p) => p[1]));
    let s0 = 0, s1 = 0, sm = 0, vp = 0, yp = -1;
    for (const [v, y] of ys) { if (y < mx * 0.02) continue; const Mm = 10 ** (fit.a * v + fit.b); s0 += y; s1 += y / Mm; sm += y * Mm; if (y > yp) { yp = y; vp = v; } }
    const Mn = s0 / s1, Mw = sm / s0; return { Mn, Mw, D: Mw / Mn, vp, Mp: 10 ** (fit.a * vp + fit.b) };
  }
  function drawMon() {
    const c = m.ctx, r = run, ttl = r ? VI[r.k].n : "—";
    m.head(gpc ? "GPC — RI хроматограмм" : `Хроматограмм — ${pest ? "270" : "254"} нм`, r ? `${ttl} · ${r.done ? "дууссан" : (r.t * r.x).toFixed(2) + (gpc ? " мл" : " мин")}` : "Тарилга хүлээж байна");
    const series = [], marks = [];
    let xmax = gpc ? 23 : Math.max(r?.T || 10, prev?.T || 0), ymax = 1;
    if (prev) { series.push({ pts: prev.pts, c: "#64748b", w: 2 }); ymax = Math.max(ymax, ...prev.pts.map((p) => p[1])); }
    if (r) { series.push({ pts: r.pts, c: "#38bdf8", w: 2.8 }); if (r.pts.length) ymax = Math.max(ymax, ...r.pts.map((p) => p[1])); }
    if (r?.done) for (const p of r.res) marks.push({ x: gpc ? p.ve : p.t, y: peakSig(r.pk.filter((q) => q.named), p.t, 0.002) * 0.98, t: gpc ? p.n : `${p.n} ${p.t.toFixed(2)}`, c: "#fde68a" });
    const w1 = gpc ? m.W * 0.6 : m.W;
    pane(c, 0, 46, w1, m.H - 46, { xr: [gpc ? 8 : 0, xmax], yr: [-ymax * 0.06, ymax * 1.18], xl: gpc ? "Vₑ, мл" : "t, мин", yl: gpc ? "RI, мВ" : "mAU", series, marks });
    if (gpc) { const cp = [{ pts: cal.slice(), c: "#f472b6", dots: true }]; if (fit) cp.push({ pts: [[10, fit.a * 10 + fit.b], [21, fit.a * 21 + fit.b]], c: "#e2e8f0", w: 2, dash: [8, 6] });
      pane(c, w1, 46, m.W - w1, m.H - 46, { title: stats ? `Mn ${sp3(stats.Mn)}  PDI ${stats.D.toFixed(2)}` : "Калибровк lg M – Vₑ", xr: [10, 21], yr: [2.5, 6.8], xl: "Vₑ, мл", yl: "lg M", series: cp, nx: 4 }); }
    m.refresh();
  }
  function scr() {
    const y = run && !run.done ? (run.pts[run.pts.length - 1]?.[1] || 0) : 0;
    pump.scr.set([`${press().toFixed(0)} бар`, `${(+X.p.F).toFixed(2)} мл/мин`]);
    as.scr.set([run && !run.done ? "Тарьж байна" : "Бэлэн", `Вайл ${keys.indexOf(X.p.vial) + 1}`]);
    det.scr.set(gpc ? [`RI ${y.toFixed(2)} мВ`, "35.0 °C"] : [`${pest ? 270 : 254} нм`, `${y.toFixed(1)} mAU`]);
  }
  function conclude(k) {
    const v = VI[k], parts = [];
    AN.forEach(([n], i) => { if (!RF[i]) return; const C = RES[k]?.[i];
      if (pest) parts.push(C ? `${n} <b>${C.toFixed(3)} мг/кг</b> ${C > v.mrl[i] ? `&gt; ЗДХ ${v.mrl[i]} — <b>хэтэрсэн</b>` : `≤ ЗДХ ${v.mrl[i]} — зөвшөөрөгдөх`}` : `${n} илрээгүй (&lt; 0.01 мг/кг)`);
      else parts.push(C ? `${n} <b>${C.toFixed(0)} мг/л</b>${LIM[i] ? (C > LIM[i] ? ` (&gt; ${LIM[i]} мг/л — <b>хэтэрсэн</b>)` : ` (≤ ${LIM[i]} мг/л)`) : C > 150 ? " (кофеин өндөр — шошгонд заана)" : ""}` : `${n} илрээгүй`); });
    const rs = last.res.map((p) => p.Rs).filter((x) => x != null), mr = rs.length ? Math.min(...rs) : null;
    return `<b>${v.n}</b>: ${parts.join("; ")}.` + (mr != null ? ` Хамгийн бага ялгарал R<sub>s</sub> = ${mr.toFixed(2)}${mr < 1.5 ? " — бүрэн ялгараагүй, органик фазын хувийг багасга" : " (≥ 1.5 — суурь шугам хүртэл ялгарсан)"}.` : "");
  }
  const params = [{ k: "vial", n: "Тарих дээж", opts: keys.map((k, i) => [k, `${i + 1}. ${VI[k].n}`]), v: keys[0] }];
  if (!gpc) params.push({ k: "phi", n: "Хөдөлгөөнт фазын ацетонитрил", u: "%", min: 15, max: 60, step: 1, v: pest ? 35 : 30 });
  params.push({ k: "F", n: "Урсгал", u: "мл/мин", min: 0.5, max: 2, step: 0.1, v: 1 });
  return {
    title: gpc ? "Гель шүүх хроматограф (GPC/SEC): молекул жингийн тархалт" : pest ? "HPLC: хүнсэн дэх пестицидийн үлдэгдэл" : "HPLC: хадгалах хугацаа, ялгарал, тоон шинжилгээ",
    goal: gpc ? "Полистирол стандартаар lg M – Vₑ калибровк байгуулж, полимер дээжийн Mn, Mw, полидисперсийн индекс (PDI)-ийг тодорхойлох." : pest ? "QuEChERS-ээр бэлтгэсэн жимс, ногооны хандыг HPLC-ээр шинжилж карбендазим, имидаклоприд, тиаметоксамын үлдэгдлийг стандартаар тооцоолон зөвшөөрөгдөх дээд хэмжээ (ЗДХ)-тэй харьцуулах." : "Хөдөлгөөнт фазын органик хувь ба урсгалын хадгалах хугацаа, ялгаралд үзүүлэх нөлөөг судалж, стандартаар ундаан дахь кофеин, хадгалалтын бодисын концентрацыг тодорхойлох.",
    kit: gpc ? ["HPLC насос, автосэмплер", "GPC багана ×2 (300×7.8 мм)", "RI детектор", "ТГФ (HPLC зэрэг)", "Нарийн тархалттай PS стандартууд", "Полимер дээж (2 мг/мл ТГФ-д)"] : ["HPLC систем (насос, автосэмплер, термостат, ДАД)", "C18 багана 150×4.6 мм, 5 мкм", pest ? "Ус (0.1% HCOOH), ацетонитрил" : "Фосфатын буфер pH 3, ацетонитрил", pest ? "QuEChERS иж бүрдэл (MgSO₄, NaCl, PSA)" : "Мембран шүүлтүүр 0.45 мкм", "Стандарт уусмал", "Дээж"],
    theory: gpc ? "<p>GPC-д молекулууд <b>хэмжээгээрээ</b> ялгарна: том молекул сүвэнд орж чадахгүй тул эрт (бага Vₑ), жижиг нь сүвээр тойрч хожуу гарна.</p><p>Калибровк: <b>lg M = a + b·Vₑ</b> (b &lt; 0). Хэсэг бүрийн RI дохио hᵢ ∝ массын концентрац:</p><p><b>M<sub>n</sub> = Σhᵢ / Σ(hᵢ/Mᵢ)</b>, <b>M<sub>w</sub> = Σ(hᵢMᵢ) / Σhᵢ</b>, <b>PDI = M<sub>w</sub>/M<sub>n</sub></b> (≥ 1). Анион полимержилт PDI ≈ 1.05, радикал ≈ 1.5–2.5. Баганын зурвасын тэлэлт PDI-г бага зэрэг ихэсгэдэг.</p>"
      : `<p>Урвуу фазын хроматограф: туйлт бус C18, туйлт хөдөлгөөнт фаз. Хадгалах хүчин зүйл <b>k = (t<sub>R</sub> − t₀)/t₀</b>, t₀ = V<sub>m</sub>/F. Органик хувь φ өсөхөд <b>lg k = lg k<sub>w</sub> − S·φ</b> — бүх оргил эрт гарч, ялгарал муудна.</p><p>Ялгарал <b>R<sub>s</sub> = 2(t<sub>R2</sub> − t<sub>R1</sub>)/(w₁ + w₂)</b>; R<sub>s</sub> ≥ 1.5 — бүрэн ялгарсан. Тавагийн тоо N = 16(t<sub>R</sub>/w)²; ван Деемтер: H = A + B/u + C·u.</p><p>Тоон шинжилгээ (гадаад стандарт): <b>C<sub>x</sub> = C<sub>ст</sub>·A<sub>x</sub>/A<sub>ст</sub></b>${pest ? "; QuEChERS-д 10 г дээж → 10 мл ACN тул мг/л = мг/кг." : " × шингэлэлт."}</p>`,
    safety: gpc ? "ТГФ маш шатамхай, хэт исэл үүсгэдэг — татах шүүгээнд, галаас хол. Хаягдлыг тусгай саванд цуглуулна." : "Ацетонитрил хортой, шатамхай — бээлий, нүдний шил. Насосны даралт 400 бараас хэтэрвэл зогсооно; хаягдлыг тусгай саванд.",
    steps: gpc ? ["ТГФ-ийг 1 мл/мин урсгаж, RI детекторыг тогтворжуулна (бэлэн)", "Полистирол стандарт хольцыг тарина", "Стандартуудын Vₑ-г бүртгэж lg M – Vₑ калибровк байгуулна («Бүртгэх»)", "Полимер дээжийг тарина", "Калибровкоор Mn, Mw, PDI-г тооцоолно («Бүртгэх»)"]
      : ["Хөдөлгөөнт фазыг бэлтгэж, насосыг асаан баганыг тэнцвэржүүлнэ (бэлэн)", "Органик хувь, урсгалыг тохируулна", "Стандарт хольцыг тарьж хадгалах хугацааг (t_R) тодорхойлно", "Дээжийг тарьж хроматограмм авна", "Оргилуудыг интегралчилж, Rs-ийг үнэлнэ («Бүртгэх»)", pest ? "Стандартын хариугаар үлдэгдлийг тооцоолж ЗДХ-тэй харьцуулна" : "Стандартын хариугаар концентрацыг тооцоолно"],
    params,
    actions: [{ k: "inj", n: "Тарих", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: gpc ? { x: "Vₑ, мл", y: "lg M", type: "scatter", fit: true } : { x: "t, мин", y: `Дохио (${pest ? 270 : 254} нм), mAU`, series: [{ n: "Одоогийн тарилга", c: "#2563eb" }, { n: "Өмнөх", c: "#94a3b8" }] },
    cols: gpc ? ["Дээж", "Vₑ, мл", "M (оргил), г/моль", "lg M", "Mn", "Mw", "PDI"] : ["Дээж", "Бодис", "t_R, мин", "Талбай, mAU·с", "Rs", pest ? "C, мг/кг" : "C, мг/л"],
    view: { pos: [0.2, 4.6, 15.5], target: [-0.8, 2.5, 0] },
    reset() { run = prev = last = null; fit = stats = null; cal.length = 0; RF.fill(null); for (const k in RES) delete RES[k]; X.plotClear(); X.result(null); X.step(0); scr(); drawMon(); lblT.set("Бэлэн"); },
    onParam(k) { if (run && !run.done && k !== "vial") X.note("Шинэ тохиргоо дараагийн тарилгад хэрэглэгдэнэ"); if (k === "phi" || k === "F") X.step(gpc ? 0 : 1); scr(); },
    onAction(k) {
      if (k === "inj") {
        if (run && !run.done) return X.note("Өмнөх тарилга явагдаж байна…");
        if (run) prev = run; run = mkRun(X.p.vial); ledOn = true;
        if (!gpc) { X.plotClear(); if (prev) X.plotSet(1, prev.pts); }
        X.note(`Тарилаа: ${VI[run.k].n}`);
      } else if (k === "rec") {
        if (!last) return X.note("Эхлээд дээжээ тарьж, хроматограмм дуусахыг хүлээнэ үү", true);
        const v = VI[last.k];
        if (gpc) {
          if (v.std) { if (cal.length) return X.note("Калибровкийн цэгүүд аль хэдийн бүртгэгдсэн"); for (const p of last.res) { const lm = Math.log10(p.M); cal.push([+p.ve.toFixed(3), +lm.toFixed(4)]); X.plot(0, +p.ve.toFixed(3), +lm.toFixed(4)); X.row(["PS " + p.n, +p.ve.toFixed(2), p.M, +lm.toFixed(3), "—", "—", "—"]); } fit = X.linfit(cal); X.step(2); X.result(`Калибровк: lg M = ${fit.b.toFixed(3)} ${fit.a < 0 ? "−" : "+"} ${Math.abs(fit.a).toFixed(4)}·Vₑ, R² = ${fit.r2.toFixed(4)}. Одоо полимер дээжээ тарина уу.`); }
          else { if (!fit) return X.note("Эхлээд PS стандартаар калибровк байгуулна уу", true); stats = mwd(last); X.row([v.n, +stats.vp.toFixed(2), Math.round(stats.Mp), +Math.log10(stats.Mp).toFixed(3), Math.round(stats.Mn), Math.round(stats.Mw), +stats.D.toFixed(2)]); X.step(4);
            X.result(`<b>${v.n}</b>: M<sub>n</sub> = <b>${sp3(stats.Mn)}</b> г/моль, M<sub>w</sub> = <b>${sp3(stats.Mw)}</b> г/моль, PDI = <b>${stats.D.toFixed(2)}</b> (жинхэнэ M<sub>n</sub> ${sp3(v.Mn)}, PDI ${v.D}). ${stats.D < 1.2 ? "Нарийн тархалт — амьд (анион) полимержилтын шинж." : stats.D > 2.3 ? "Өргөн тархалт — задрал/холимог (дахин боловсруулсан)." : "Радикал полимержилтын ердийн тархалт."}`); }
        } else {
          for (const p of last.res) { let C = null; if (v.std) { RF[p.i] = p.A / v.c[p.i]; C = v.c[p.i]; } else if (RF[p.i]) { C = p.A / RF[p.i] * (v.dil || 1); (RES[last.k] ||= {})[p.i] = C; }
            X.row([v.n, p.n, +p.t.toFixed(2), +p.A.toFixed(1), p.Rs == null ? "—" : +p.Rs.toFixed(2), C == null ? "—" : +C.toFixed(pest ? 3 : 1)]); }
          X.step(4);
          if (!v.std) { if (RF.some(Boolean)) { RES[last.k] ||= {}; X.step(5); X.result(conclude(last.k)); } else X.note("Концентрац тооцоолохын тулд стандартаа тарьж бүртгэнэ үү", true); }
          else X.result(`Стандартын хариу: ${last.res.map((p) => `${p.n} ${(p.A / v.c[p.i]).toFixed(pest ? 0 : 1)} mAU·с/(мг/л)`).join("; ")}. Одоо дээжээ тарина уу.`);
        }
        X.sync();
      }
    },
    tick(dt) {
      if (run && !run.done) {
        const r = run, sp = r.T / (gpc ? 16 : 14); r.t = Math.min(r.T, r.t + dt * sp);
        const nz = gpc ? 0.025 : pest ? 0.012 : 0.04;
        while (r.nx * r.dt <= r.t && r.nx <= 560) { const tt = r.nx * r.dt, y = peakSig(r.pk, tt, r.dt) + X.noise(nz) + (gpc ? 0 : 0.03 * Math.sin(tt * 0.7)); const xv = +(tt * r.x).toFixed(3); r.pts.push([xv, +y.toFixed(3)]); if (!gpc) X.plot(0, xv, +y.toFixed(3)); r.nx++; }
        const nk = clamp(r.t / Math.max(0.3, r.T * 0.06), 0, 1), ki = keys.indexOf(r.k), dip = Math.sin(nk * Math.PI);
        nd.position.x = ndl.position.x = vx(0) + (vx(ki) - vx(0)) * Math.min(1, nk * 2); ndl.position.y = as.y + 0.53 - dip * 0.22; nd.position.y = as.y + 0.95 - dip * 0.22;
        lblT.set(gpc ? `Vₑ = ${(r.t * r.F).toFixed(2)} мл` : `t = ${r.t.toFixed(2)} мин`);
        if (r.t >= r.T) finish();
      }
      scrAcc += dt; if (scrAcc > 0.12) { scrAcc = 0; scr(); if (run && !run.done) drawMon(); ledM.glow(ledOn ? "#f59e0b" : "#22c55e", 1.4); ledM.setHex(ledOn ? "#78350f" : "#14532d"); }
    },
    read: () => { const y = run?.pts.length ? run.pts[run.pts.length - 1][1] : 0; return gpc ? [["Даралт", press().toFixed(0), "бар"], ["Vₑ", run ? (run.t * run.F).toFixed(2) : "—", "мл"], ["RI дохио", y.toFixed(2), "мВ"], ["Калибровк", fit ? `R² ${fit.r2.toFixed(4)}` : "—"]]
      : [["Даралт", press().toFixed(0), "бар"], ["Хугацаа", run ? run.t.toFixed(2) : "—", "мин"], ["Дохио", y.toFixed(1), "mAU"], ["t₀", (1.5 / X.p.F).toFixed(2), "мин"], ["Тарилга", run ? VI[run.k].n : "—"]]; },
    busy: () => !!run && !run.done,
    snap: () => ({ k: run?.k, t: run ? +run.t.toFixed(3) : 0, d: !!run?.done }),
    load(s) { if (!s || !s.k || !VI[s.k]) return; if (!run || run.k !== s.k || s.t < run.t - 0.5) { run = mkRun(s.k); if (!gpc) X.plotClear(); } if (run.t < s.t) { run.t = s.t - 1e-6; this.tick(1e-6); } },
  };
}

/* ---- gc / alc / ghg: хийн хроматограф ---- */
function chromGC(X, kind) {
  const alc = kind === "alc", ghg = kind === "ghg";
  // [нэр, T_эф (K) — хадгалалтын үр дүнтэй буцлах цэг, FID хариу]; ln k = 10.6·T_эф/T − 11.3 (Трутоны дүрмээс)
  const CP = alc ? [["Метанол", 320, 0.55], ["Ацетальдегид", 326, 0.5], ["Этанол", 333, 1.0], ["Изопропанол", 340, 1.25], ["Ацетон", 344, 0.95], ["н-Пропанол (ДС)", 356, 1.4]]
    : ghg ? [["Агаар", 283], ["CH₄", 333], ["CO₂", 384], ["N₂O", 391.5]]
    : [["н-Пентан", 309, 1], ["н-Гексан", 342, 1], ["Бензол", 353, 1.1], ["н-Гептан", 371.6, 1], ["Толуол", 383.8, 1.1], ["н-Октан", 398.8, 1], ["Этилбензол", 409.3, 1.1], ["п-Ксилол", 411.5, 1.1], ["н-Нонан", 424, 1], ["н-Декан", 447.3, 1]];
  const DET = { fid: ["FID + метанжуулагч", [0, 1.0, 0.97, 0], 0.02], ecd: ["ECD (⁶³Ni)", [40, 0, 0, 55], 0.03], tcd: ["TCD (дулаан дамжуулалт)", [25, 0.004, 0.004, 0.0036], 0.03] };
  const SAMP = alc ? { c05: { n: "Калибратор 0.5 ‰", c: [0, 0, 0.5, 0, 0, 0.5], cal: 0.5 }, c10: { n: "Калибратор 1.0 ‰", c: [0, 0, 1, 0, 0, 0.5], cal: 1 }, c20: { n: "Калибратор 2.0 ‰", c: [0, 0, 2, 0, 0, 0.5], cal: 2 }, c40: { n: "Калибратор 4.0 ‰", c: [0, 0, 4, 0, 0, 0.5], cal: 4 },
      a: { n: "Цусны дээж А", c: [0, 0.01, 0.84, 0, 0, 0.5] }, b: { n: "Цусны дээж Б", c: [0, 0.02, 2.35, 0, 0.04, 0.5] }, v: { n: "Цусны дээж В", c: [0.35, 0, 0.12, 0, 0, 0.5] } }
    : ghg ? { std: { n: "Стандарт хий (CO₂ 500, CH₄ 5, N₂O 1 ppm)", c: [1, 5, 500, 1], std: true }, city: { n: "Хотын агаар (өвөл)", c: [1, 2.3, 480, 0.34] }, pas: { n: "Малын хашаа", c: [1, 9.5, 520, 0.42] }, land: { n: "Хогийн цэг", c: [1, 85, 900, 0.6] }, soil: { n: "Бордсон хөрсний камер", c: [1, 2.1, 1500, 3.5] } }
    : null;
  const keys = SAMP ? Object.keys(SAMP) : [];
  /* ---- 3D: хийн хроматограф ---- */
  const gx = -2.7;
  const body = X.add(X.rbox(3.4, 2.6, 2.4, 0.1, "#e9edf2", { r: 0.5 }), gx, 0, 0);
  X.tag(body, ghg ? "Хийн хроматограф (дүүргэгдсэн багана Porapak Q)" : alc ? "Хийн хроматограф + headspace дээж авагч" : "Хийн хроматограф (капилляр багана 30 м × 0.25 мм)");
  X.add(X.rbox(2.1, 2.05, 0.08, 0.04, "#d5dbe3", { r: 0.45 }), gx - 0.55, 0.28, 1.24);
  const winM = dmat(X, "#0f172a", { r: 0.25 }); X.add(X.box(1.35, 1.15, 0.02, winM), gx - 0.55, 0.72, 1.29);
  const fan = new X.T.Group(); fan.position.set(gx - 0.55, 1.3, 1.305); X.g.add(fan);
  for (let i = 0; i < 4; i++) { const b = X.box(0.09, 0.4, 0.01, "#475569", { m: 0.6 }); b.rotation.z = i * Math.PI / 2; fan.add(b); }
  const coil = addMesh(X, new X.T.TorusGeometry(0.42, 0.016, 6, 72), X.mat(ghg ? "#94a3b8" : "#b45309", { m: 0.6, r: 0.3 }), gx - 0.55, 1.3, 1.32);
  X.tag(coil, ghg ? "Дүүргэгдсэн багана (2 м, Porapak Q)" : alc ? "Капилляр багана (туйлт, спиртийн)" : "Капилляр багана (5% фенил-метилполисилоксан)");
  const gl = X.add(X.box(1.35, 1.15, 0.01, X.glass()), gx - 0.55, 0.72, 1.345); gl.renderOrder = 2;
  const pan = X.screen(1.0, 0.62, { px: 256 }); pan.mesh.position.set(gx + 1.12, 1.85, 1.205); X.g.add(pan.mesh);
  X.add(X.box(0.9, 0.55, 0.03, "#cbd5e1"), gx + 1.12, 0.85, 1.2);
  X.add(X.cyl(0.13, 0.15, 0.28, "#9ca3af", { m: 0.85, r: 0.25 }), gx + 0.35, 2.6, 0.45);
  X.tag(X.add(X.cyl(0.17, 0.17, 0.5, "#6b7280", { m: 0.7, r: 0.3 }), gx + 1.1, 2.6, 0.15), ghg ? "Детекторууд: FID, ECD, TCD" : "Дөлний ионжуулах детектор (FID)");
  if (ghg) { X.add(X.cyl(0.13, 0.13, 0.35, "#475569", { m: 0.6 }), gx + 1.1, 2.6, -0.4); X.add(X.cyl(0.13, 0.13, 0.3, "#334155", { m: 0.6 }), gx + 0.55, 2.6, -0.5); }
  let syr = null;
  if (!ghg) {
    X.tag(X.add(X.rbox(0.55, 1.25, 0.5, 0.05, "#d1d5db", { r: 0.4 }), gx + 0.35, 2.88, 0.2), alc ? "Headspace дээж авагч — вайлыг халааж, уурын фазаас тарина" : "Автосэмплер (тарилгын шприц)");
    syr = X.add(X.cyl(0.03, 0.03, 0.55, X.glass()), gx + 0.35, 3.15, 0.5); X.add(X.cyl(0.012, 0.012, 0.3, "#cbd5e1", { m: 0.9 }), gx + 0.35, 2.88, 0.5);
    X.add(X.cyl(0.62, 0.62, 0.07, "#334155", { r: 0.4 }), gx - 0.65, 2.6, -0.45);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, v = X.cyl(0.065, 0.065, 0.26, i < Math.max(1, keys.length) ? "#bfdbfe" : "#e5e7eb", { op: 0.75 }); v.position.set(gx - 0.65 + Math.cos(a) * 0.45, 2.67, -0.45 + Math.sin(a) * 0.45); X.g.add(v); }
  } else {
    X.tag(X.add(X.rbox(0.5, 0.35, 0.4, 0.04, "#94a3b8", { m: 0.5 }), gx + 0.35, 2.6, 0.6), "Хийн дээжийн 6 замт хавхлага (1 мл гогцоо)");
    X.tag(X.add(X.rbox(1.0, 0.1, 0.75, 0.05, "#d4d4d8", { m: 0.5, r: 0.35 }), -0.5, 0, 1.55), "Хийн дээжийн уут (Tedlar)");
    X.add(X.tube([[-0.5, 0.1, 1.2], [-0.8, 1.6, 1.0], [gx + 0.35, 2.75, 0.75]], 0.02, "#f8fafc"));
  }
  const cyls = ghg ? [["N₂", "#1f2937"], ["H₂", "#b91c1c"], ["Агаар", "#334155"]] : [["He", "#a8a29e"], ["H₂", "#b91c1c"], ["Агаар", "#334155"]];
  cyls.forEach(([n, c], i) => { const x = -6.3 + i * 0.75, z = -2.45; X.add(X.cyl(0.3, 0.3, 4.3, c, { m: 0.4, r: 0.4 }), x, 0, z); X.add(X.sphere(0.3, c, { m: 0.4, r: 0.4 }), x, 4.3, z); X.add(X.box(0.22, 0.28, 0.22, "#cbd5e1", { m: 0.8 }), x, 4.55, z);
    const t = X.text(n, { w: 0.42, size: 60, color: "#f8fafc" }); t.position.set(x, 3.2, z + 0.31); X.g.add(t); X.tag(t, n === "Агаар" ? "Агаар (FID-ийн дөлөнд)" : n === "H₂" ? "Устөрөгч (FID-ийн түлш)" : `${n} — зөөгч хий`);
    X.add(X.tube([[x, 4.8, z], [x + 0.4, 4.4, z + 0.6], [gx - 1.3, 2.2, -1.25]], 0.02, "#a1a1aa", { m: 0.7 })); });
  const m = mon(X, 2.4, -0.3, { w: 4.4, h: 2.8 });
  const lblT = X.label("", [gx - 0.55, 2.35, 1.45], { cls: "big" });
  /* ---- загвар ---- */
  let run = null, prev = null, last = null, Tov = 0, scrAcc = 0, fit = null; const calP = [], RS = {}, RES = {};
  const t0f = () => alc ? 1.2 : ghg ? 0.42 : 3000 / X.p.u / 60;
  const Nf = () => alc ? 60000 : ghg ? 2500 : 100000 / (0.5 * (30 / X.p.u + X.p.u / 30));
  const T0 = () => ghg ? X.p.T : X.p.T0, rr = () => ghg ? 0 : X.p.ramp, Tm = alc ? 200 : 250;
  const prog = (t) => Math.min(Tm, T0() + rr() * t);
  function elute(Te, t0, tmax) { let p = 0, t = 0; const h = 0.004; while (t < tmax) { const TK = prog(t) + 273.15, k = Math.exp(10.6 * Te / TK - 11.3); p += h / (t0 * (1 + k)); t += h; if (p >= 1) return { t, k, T: TK - 273.15 }; } return null; }
  function mkRun() {
    const t0 = t0f(), N = Nf(), tmax = alc ? 12 : ghg ? 8 : 40, pk = [], miss = [];
    const s = alc ? SAMP[X.p.vial] : ghg ? SAMP[X.p.samp] : null, amt = s ? s.c : [3, 8, 2, 9, 6, 7, 2, 3, 5, 3];
    CP.forEach(([n, Te, rf], i) => { const a = amt[i]; if (!(a > 0)) return; const resp = ghg ? DET[X.p.det][1][i] : rf; if (!resp) return; const e = elute(Te, t0, tmax); if (!e) { miss.push(n); return; }
      pk.push({ i, n, t: e.t * (1 + X.noise(0.001)), s: t0 * (1 + e.k) / Math.sqrt(N), A: a * resp * (ghg ? 1 : alc ? 30 : 12) / 60 * (1 + X.noise(0.008)), Te: e.T, named: true }); });
    if (!ghg) pk.push({ t: t0 * 0.98, s: 0.006, A: 0.02 });
    const tl = Math.max(t0 * 2, ...pk.filter((p) => p.named).map((p) => p.t + 4 * p.s));
    const T = clamp(tl + (ghg ? 0.4 : 1.2), alc ? 4 : 2, tmax);
    return { s: s ? (alc ? X.p.vial : X.p.samp) : "", det: ghg ? X.p.det : "fid", pk, miss, T, t: 0, nx: 0, dt: T / 560, pts: [], done: false };
  }
  const nz = () => ghg ? DET[X.p.det][2] : 0.05;
  function finish() {
    const r = run; r.done = true; last = r; const nm = r.pk.filter((p) => p.named).sort((a, b) => a.t - b.t), n0 = ghg ? DET[r.det][2] : 0.05;
    r.res = nm.map((p, j) => { const q = nm[j - 1], h = p.A / (p.s * Math.sqrt(2 * Math.PI)); return { i: p.i, n: p.n, t: p.t + X.noise(0.001), Te: p.Te, A: p.A * 60 * (1 + X.noise(0.006)), h, lod: h < 3 * n0, Rs: q ? 2 * (p.t - q.t) / (4 * p.s + 4 * q.s) : null }; });
    X.step(alc ? 2 : ghg ? 2 : 2); if (r.miss.length) X.note(`${r.miss.join(", ")} ${alc || ghg ? (alc ? 12 : 8) : 40} минутад гарсангүй — температурыг өсгө`, true); else X.note("Хроматограмм дууслаа"); drawMon(); X.sync();
  }
  function drawMon() {
    const c = m.ctx, r = run; m.head(ghg ? `Хийн хроматограмм — ${DET[r?.det || X.p.det][0]}` : alc ? "Цусан дахь спирт — headspace GC-FID" : "Хийн хроматограмм — FID", r ? `${r.s ? SAMP[r.s].n : "Бензиний хольц"} · ${r.done ? "дууссан" : r.t.toFixed(2) + " мин"}` : "Тарилга хүлээж байна");
    const series = [], marks = [], xm = Math.max(r?.T || 5, 1); let ym = 1;
    if (prev && r && prev.det === r.det) series.push({ pts: prev.pts, c: "#64748b", w: 2 });
    if (r) { series.push({ pts: r.pts, c: "#38bdf8", w: 2.6 }); const ys = r.pts.filter(([x]) => x > t0f() * 1.15).map((p) => p[1]); if (ys.length) ym = Math.max(0.3, ...ys); }
    if (r?.done) for (const p of r.res) if (!p.lod) marks.push({ x: p.t, y: Math.min(p.h, ym * 1.1), t: p.n });
    pane(c, 0, 46, m.W, m.H - 46 - 150, { xr: [0, xm], yr: [-ym * 0.05, ym * 1.2], xl: "", yl: ghg ? "Дохио" : "pA", series, marks });
    const tp = []; for (let i = 0; i <= 40; i++) { const t = xm * i / 40; tp.push([t, prog(t)]); }
    pane(c, 0, m.H - 150, m.W, 150, { xr: [0, xm], yr: [0, ghg ? 150 : 260], xl: "t, мин", yl: "T, °C", ny: 2, series: [{ pts: tp, c: "#fb923c", w: 2 }, { pts: r ? [[r.t, 0], [r.t, 260]] : [], c: "#e2e8f0", w: 1.5, dash: [6, 5] }] });
    m.refresh();
  }
  function concl() {
    if (alc) {
      const sm = Object.entries(RES).map(([k, v]) => { const C = v.C, cls = C < 0.3 ? "согтууруулах ундааны нөлөөгүй" : C < 0.5 ? "үл ялиг нөлөө" : C < 1.5 ? "хөнгөн согтолт" : C < 2.5 ? "дунд зэргийн согтолт" : C < 3 ? "хүнд согтолт" : "хүнд хордлого";
        return `${SAMP[k].n}: <b>${C.toFixed(2)} ‰</b> (${cls})${v.me > 0.05 ? `; <b>метанол ≈ ${v.me.toFixed(2)} ‰ — хордлогын сэжиг!</b>` : ""}${v.ac > 0.02 ? `; ацетон ${v.ac.toFixed(2)} ‰ (кетоз)` : ""}`; });
      return `Калибровк: A/A<sub>ДС</sub> = ${fit.a.toFixed(3)}·C ${fit.b < 0 ? "−" : "+"} ${Math.abs(fit.b).toFixed(3)}, R² = ${fit.r2.toFixed(4)}. ` + sm.join(". ") + ".";
    }
    if (ghg) {
      return Object.entries(RES).map(([k, v]) => { const ok = v[1] != null && v[2] != null && v[3] != null, eq = ok ? v[2] + 27 * v[1] + 273 * v[3] : null;
        return `${SAMP[k].n}: ${["", "CH₄", "CO₂", "N₂O"].map((n, i) => i && v[i] != null ? `${n} <b>${v[i].toFixed(i === 2 ? 0 : 2)} ppm</b>` : "").filter(Boolean).join(", ")}${eq ? ` → CO₂-экв (GWP₁₀₀: 27, 273) = <b>${eq.toFixed(0)} ppm</b>` : " (бүх хийг тодорхойлохын тулд FID ба ECD-ээр хэмжинэ)"}`; }).join(". ") + ". Цэвэр агаарт CO₂ ≈ 420, CH₄ ≈ 1.9, N₂O ≈ 0.34 ppm.";
    }
    const r = last, ex = r.res.find((p) => p.n === "п-Ксилол");
    return `Шинжилгээ ${r.T.toFixed(1)} мин үргэлжиллээ (${r.res.length}/${CP.length} бодис гарсан). Нүүрсустөрөгчид буцлах цэгийн дарааллаар гарав. ${ex?.Rs != null ? `Хамгийн хэцүү хос этилбензол/п-ксилол: R<sub>s</sub> = <b>${ex.Rs.toFixed(2)}</b>${ex.Rs < 1.5 ? " — бүрэн ялгараагүй: эхний температур эсвэл өсөлтийн хурдыг бууруул" : " — ялгарсан"}.` : ""} ${r.miss.length ? "Изотерм/бага температурт хүнд бодис гарахгүй — температурын програм хэрэглэ." : X.p.ramp > 0 ? "Температурын програм хожуу оргилуудыг нарийн, хурдан гаргалаа." : ""}`;
  }
  const params = [];
  if (alc) params.push({ k: "vial", n: "Вайл", opts: keys.map((k) => [k, SAMP[k].n]), v: "c05" });
  if (ghg) params.push({ k: "samp", n: "Хийн дээж", opts: keys.map((k) => [k, SAMP[k].n]), v: "std" }, { k: "det", n: "Детектор", opts: Object.entries(DET).map(([k, v]) => [k, v[0]]), v: "fid" }, { k: "T", n: "Зуухны температур (изотерм)", u: "°C", min: 40, max: 120, step: 5, v: 60 });
  else params.push({ k: "T0", n: "Эхний температур", u: "°C", min: 35, max: alc ? 80 : 120, step: 5, v: 40 }, { k: "ramp", n: "Температурын өсөлт", u: "°C/мин", min: 0, max: alc ? 20 : 30, step: 1, v: alc ? 0 : 10 });
  if (!alc && !ghg) params.push({ k: "u", n: "Зөөгч хийн (He) хурд", u: "см/с", min: 20, max: 50, step: 1, v: 30 });
  return {
    title: alc ? "Цусан дахь этанол: headspace GC-FID, дотоод стандарт" : ghg ? "Хүлэмжийн хий: CO₂, CH₄, N₂O (GC — FID/ECD/TCD)" : "Хийн хроматограф: температурын програм, FID",
    goal: alc ? "Н-пропанол дотоод стандарттай калибраторуудаар A(этанол)/A(ДС) – C шугаман хамаарал байгуулж, цусны дээжийн спиртийн агууламжийг промиллоор (‰) тодорхойлох." : ghg ? "Агаар, хөрсний дээж дэх CO₂, CH₄, N₂O-ийн концентрацыг тохирох детектороор хэмжиж, CO₂-эквивалентаар үнэлэх." : "Зуухны температурын програм, зөөгч хийн хурдны хадгалах хугацаа, ялгаралд үзүүлэх нөлөөг судлах.",
    kit: alc ? ["Хийн хроматограф, FID", "Headspace дээж авагч (60 °C)", "Туйлт капилляр багана", "Калибраторууд 0.5–4.0 ‰", "Н-пропанол (дотоод стандарт)", "20 мл вайл, хавчих таг"] : ghg ? ["Хийн хроматограф", "Porapak Q багана (2 м)", "FID + метанжуулагч, ECD, TCD", "6 замт хавхлага, 1 мл гогцоо", "Стандарт хийн холимог", "Tedlar уут, хөрсний камер"] : ["Хийн хроматограф, FID", "Капилляр багана 30 м × 0.25 мм × 0.25 мкм", "He, H₂, агаар", "Микрошприц 1 мкл", "Нүүрсустөрөгчийн загвар хольц"],
    theory: alc ? "<p>Цусыг (0.5 мл) н-пропанолтой (ДС) хольж битүү вайлд 60 °C-д халаахад спирт уурын фаз руу шилжинэ (Генри). Уураас тарьж FID-ээр хэмжинэ.</p><p><b>Дотоод стандартын арга</b>: харьцаа R = A<sub>этанол</sub>/A<sub>ДС</sub> = a·C + b — тарилгын эзэлхүүн, матрицын нөлөө хасагдана. C = (R − b)/a.</p><p>1 ‰ = 1 г этанол / 1 кг цус. Ангилал: &lt; 0.3 ‰ нөлөөгүй, 0.5–1.5 хөнгөн, 1.5–2.5 дунд, 2.5–3 хүнд, &gt; 3 хордлого. Метанол, ацетон тусдаа оргилоор илэрнэ.</p>"
      : ghg ? "<p><b>FID</b> зөвхөн нүүрстөрөгчийн органик бодист мэдрэг (CH₄); CO₂-ийг Ni катализатор дээр H₂-оор CH₄ болгож (метанжуулагч) хэмжинэ. <b>ECD</b> электрон шингээгч (N₂O, O₂)-д маш мэдрэг. <b>TCD</b> бүх хийд мэдрэг боловч илрүүлэх хязгаар ~50–100 ppm.</p><p>Нэг цэгийн калибровк: <b>C<sub>x</sub> = C<sub>ст</sub>·A<sub>x</sub>/A<sub>ст</sub></b>.</p><p>Дулаарлын потенциал (GWP₁₀₀, IPCC AR6): CO₂ = 1, CH₄ = 27, N₂O = 273 → <b>CO₂-экв = CO₂ + 27·CH₄ + 273·N₂O</b>.</p>"
      : "<p>Хийн хроматографт бодисууд уурын даралт (буцлах цэг) болон суурин фазтай харилцан үйлчлэлээрээ ялгарна. <b>ln k = ΔH/(RT) − ΔS/R</b> — температур өсөхөд k экспоненциалаар буурна.</p><p><b>Температурын програм</b> (жишээ нь 40 °C → 10 °C/мин): эрт гарах дэгдэмхий бодисууд сайн ялгарч, хүнд бодисууд нарийн оргилтой богино хугацаанд гарна. Изотерм горимд хожуу оргилууд өргөн, удаан.</p><p>R<sub>s</sub> = 2Δt<sub>R</sub>/(w₁+w₂); ван Деемтер: зөөгч хийн оновчтой хурд (He ≈ 30–35 см/с) дээр H хамгийн бага.</p>",
    safety: (alc ? "Цусны дээжтэй ажиллахдаа бээлий, нүдний шил; биологийн хаягдлыг тусгайлан устгана. " : "Хийн баллоныг гинжээр бэхэлнэ. ") + "H₂ шатамхай, тэсрэмтгий холимог үүсгэнэ — алдагдлыг саван усаар шалгана." + (ghg ? " ECD цацраг идэвхт ⁶³Ni эх үүсвэртэй — задлахгүй." : ""),
    steps: alc ? ["Цус 0.5 мл + ДС уусмалыг вайлд хийж битүүлнэ (бэлэн)", "Калибраторуудыг тарина", "Хроматограммд этанол ба н-пропанолын оргилыг танина", "Харьцаа – концентрацын калибровк байгуулна («Бүртгэх»)", "Цусны дээжийг тарьж ‰-ийг тооцоолно"]
      : ghg ? ["Баганыг тогтворжуулж, стандарт хийг бэлтгэнэ (бэлэн)", "Детекторыг сонгоно (CH₄ — FID, N₂O — ECD)", "Стандарт хий ба дээжийг гогцоогоор тарина", "Оргилуудыг интегралчилж бүртгэнэ", "Концентрац, CO₂-эквивалентыг тооцоолно"]
      : ["Зөөгч хий, FID-ийн дөлийг асааж тогтворжуулна (бэлэн)", "Зуухны температурын програм, хийн хурдыг тохируулна", "Хольцыг тарьж хроматограмм авна", "Оргилуудын t_R, ялгаралыг бүртгэнэ", "Изотерм ба програмтай горимыг харьцуулж дүгнэнэ"],
    params,
    actions: [{ k: "inj", n: "Тарих", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: alc ? { x: "C(этанол), ‰", y: "A(этанол) / A(ДС)", type: "scatter", fit: true } : { x: "t, мин", y: ghg ? "Детекторын дохио" : "FID дохио, pA", series: [{ n: "Одоогийн", c: "#2563eb" }, { n: "Өмнөх", c: "#94a3b8" }] },
    cols: alc ? ["Дээж", "t_R(этанол), мин", "A(этанол)", "A(ДС)", "A/A_ДС", "C, ‰"] : ghg ? ["Дээж", "Детектор", "Хий", "t_R, мин", "Талбай", "C, ppm"] : ["Бодис", "t_R, мин", "T_элюц, °C", "Талбай, pA·с", "Rs"],
    view: { pos: [0.0, 4.8, 15.0], target: [-1.2, 2.2, 0] },
    reset() { run = prev = last = null; fit = null; calP.length = 0; for (const k in RS) delete RS[k]; for (const k in RES) delete RES[k]; Tov = T0(); X.plotClear(); X.result(null); X.step(0); drawMon(); },
    onParam(k) { if (run && !run.done) X.note("Тохиргоо дараагийн тарилгад хэрэглэгдэнэ"); if (k !== "vial" && k !== "samp") X.step(1); if (!run || run.done) drawMon(); },
    onAction(k) {
      if (k === "inj") { if (run && !run.done) return X.note("Шинжилгээ явагдаж байна…"); if (run) prev = run; run = mkRun(); Tov = T0(); if (!alc) { X.plotClear(); if (prev && prev.det === run.det) X.plotSet(1, prev.pts); } X.step(alc ? 1 : 2); X.note("Тарилаа"); }
      else if (k === "rec") {
        if (!last) return X.note("Эхлээд дээжээ тарьж, шинжилгээ дуусахыг хүлээнэ үү", true);
        const r = last;
        if (alc) {
          const e = r.res.find((p) => p.i === 2), is = r.res.find((p) => p.i === 5), s = SAMP[r.s]; if (!is) return X.note("Дотоод стандартын оргил олдсонгүй", true);
          const R = (e ? e.A : 0) / is.A; let C = null;
          if (s.cal != null) { calP.push([s.cal, +R.toFixed(4)]); X.plot(0, s.cal, +R.toFixed(4)); C = s.cal; if (calP.length >= 2) fit = X.linfit(calP); X.step(3); }
          else if (fit) { C = Math.max(0, (R - fit.b) / fit.a); const me = r.res.find((p) => p.i === 0), ac = r.res.find((p) => p.i === 4); RES[r.s] = { C, me: me ? me.A / is.A / (0.55 / 1.4) * 0.5 : 0, ac: ac ? ac.A / is.A / (0.95 / 1.4) * 0.5 : 0 }; X.step(4); }
          else X.note("Калибровкийн хувьд дор хаяж 2 калибратор тарьж бүртгэнэ үү", true);
          X.row([s.n, e ? +e.t.toFixed(3) : "—", e ? +e.A.toFixed(1) : 0, +is.A.toFixed(1), +R.toFixed(4), C == null ? "—" : +C.toFixed(2)]);
          if (fit && Object.keys(RES).length) X.result(concl()); else if (fit) X.result(`Калибровк: A/A<sub>ДС</sub> = ${fit.a.toFixed(3)}·C ${fit.b < 0 ? "−" : "+"} ${Math.abs(fit.b).toFixed(3)}, R² = ${fit.r2.toFixed(4)} — одоо цусны дээжээ тарина уу.`);
        } else if (ghg) {
          const s = SAMP[r.s];
          for (const p of r.res) { if (p.i === 0) continue; let C = null;
            if (s.std) { (RS[r.det] ||= {})[p.i] = p.A / s.c[p.i]; C = s.c[p.i]; }
            else if (RS[r.det]?.[p.i] && !p.lod) { C = p.A / RS[r.det][p.i]; (RES[r.s] ||= {})[p.i] = C; }
            X.row([s.n, r.det.toUpperCase(), p.n, +p.t.toFixed(3), +p.A.toFixed(2), p.lod ? "< LOD" : C == null ? "—" : +C.toFixed(p.i === 2 ? 0 : 3)]); }
          X.step(3);
          if (!s.std && !RS[r.det]) X.note("Энэ детектороор стандарт хийг эхлээд тарьж бүртгэнэ үү", true);
          if (Object.keys(RES).length) { X.step(4); X.result(concl()); }
        } else { for (const p of r.res) X.row([p.n, +p.t.toFixed(3), +p.Te.toFixed(0), +p.A.toFixed(1), p.Rs == null ? "—" : +p.Rs.toFixed(2)]); X.step(3); X.step(4); X.result(concl()); }
        X.sync();
      }
    },
    tick(dt) {
      if (run && !run.done) {
        const r = run; r.t = Math.min(r.T, r.t + dt * r.T / 15); Tov = prog(r.t); const n0 = nz();
        while (r.nx * r.dt <= r.t && r.nx <= 560) { const tt = r.nx * r.dt, bl = ghg ? 0 : 0.4 + 0.004 * Math.max(0, prog(tt) - 150), y = peakSig(r.pk, tt, r.dt) + bl + X.noise(n0); r.pts.push([+tt.toFixed(4), +y.toFixed(3)]); if (!alc) X.plot(0, +tt.toFixed(4), +y.toFixed(3)); r.nx++; }
        if (syr) syr.position.y = 3.15 - Math.sin(clamp(r.t / Math.max(0.2, r.T * 0.05), 0, 1) * Math.PI) * 0.35;
        if (r.t >= r.T) finish();
      } else Tov += (T0() - Tov) * (1 - Math.exp(-dt * 0.8));
      fan.rotation.z -= dt * 18;
      scrAcc += dt; if (scrAcc > 0.12) { scrAcc = 0; winM.setHex(mix("#0f172a", "#7c2d12", (Tov - 40) / 260)); pan.set([`Зуух ${Tov.toFixed(1)} °C`, run && !run.done ? `Явц ${run.t.toFixed(2)} мин` : "Бэлэн", ghg ? DET[X.p.det][0].split(" ")[0] : "FID 300 °C"]); lblT.set(`${Tov.toFixed(0)} °C${run && !run.done ? " · " + run.t.toFixed(2) + " мин" : ""}`); if (run && !run.done) drawMon(); }
    },
    read: () => { const y = run?.pts.length ? run.pts[run.pts.length - 1][1] : 0; return [["Зуух", Tov.toFixed(1), "°C"], ["Хугацаа", run ? run.t.toFixed(2) : "—", "мин"], ["Дохио", y.toFixed(2), ghg ? "" : "pA"], ["t₀", t0f().toFixed(2), "мин"]].concat(alc && fit ? [["Калибровк R²", fit.r2.toFixed(4)]] : []); },
    busy: () => !!run && !run.done,
    snap: () => ({ t: run ? +run.t.toFixed(3) : 0, on: !!run }),
    load(s) { if (!s || !s.on) return; if (!run || s.t < run.t - 0.5) { run = mkRun(); if (!alc) X.plotClear(); } if (run.t < s.t) { run.t = s.t - 1e-6; this.tick(1e-6); } },
  };
}

/* ---- ms: масс-спектрометр (tox — GC-MS сан, prot — уураг ESI/PMF) ---- */
function msBase(X, prot) {
  const bx = -1.0;
  X.tag(X.add(X.rbox(4.2, 2.1, 2.3, 0.1, "#e7ebf1", { r: 0.5 }), bx, 0, 0), prot ? "Масс-спектрометр (ESI — квадруполь/нислэгийн хугацаа)" : "Масс-спектрометр (EI 70 эВ — квадруполь)");
  X.add(X.box(2.7, 0.62, 0.02, "#0b1222", { op: 0.9 }), bx + 0.25, 1.02, 1.16);
  [[-0.09, 1.22], [0.09, 1.22], [0, 1.18], [0, 1.26]].forEach(([dy, z]) => { const r = X.cyl(0.03, 0.03, 1.7, "#cbd5e1", { m: 0.9, r: 0.2 }); r.rotation.z = Math.PI / 2; r.position.set(bx + 1.35, 1.33 + dy, z); X.g.add(r); });
  X.tag(X.add(X.cyl(0.11, 0.11, 0.18, "#a16207", { m: 0.7 }), bx - 0.75, 1.24, 1.22), prot ? "Ион нэвтрүүлэх капилляр" : "Ион эх үүсвэр (EI, 70 эВ)");
  const de = X.add(X.cyl(0.1, 0.1, 0.16, "#7c3aed", { m: 0.5 }), bx + 1.6, 1.24, 1.22); de.rotation.z = Math.PI / 2; X.tag(de, "Электрон үржүүлэгч детектор");
  const gp = X.add(X.box(2.7, 0.62, 0.01, X.glass()), bx + 0.25, 1.02, 1.19); gp.renderOrder = 2;
  const tt = X.text("Ион эх үүсвэр → Квадруполь → Детектор", { w: 2.6, size: 40, color: "#334155" }); tt.position.set(bx + 0.25, 1.82, 1.16); X.g.add(tt);
  const ionM = X.mat("#f472b6", { e: "#f472b6", ei: 2.2 }), ions = []; for (let i = 0; i < 6; i++) { const s = X.sphere(0.028, ionM, { seg: 8 }); s.position.set(bx, 1.33, 1.22); X.g.add(s); ions.push(s); }
  const vac = X.screen(0.8, 0.36, { px: 200 }); vac.mesh.position.set(bx + 1.6, 0.45, 1.16); X.g.add(vac.mesh); vac.set(["2·10⁻⁵ мбар"]);
  X.tag(X.add(X.rbox(1.0, 0.7, 0.75, 0.08, "#64748b", { m: 0.4, r: 0.4 }), bx + 1.6, 0, -2.0), "Урьдчилсан вакуум насос (турбо насос дотор)");
  X.add(X.tube([[bx + 1.6, 0.7, -2.0], [bx + 1.7, 1.1, -1.5], [bx + 1.5, 1.0, -1.15]], 0.06, "#1f2937"));
  const m = mon(X, 3.4, -0.3, { w: 4.3, h: 2.8, tag: prot ? "Компьютер — спектр, задаргаа, пептидийн сан" : "Компьютер — TIC, масс-спектр, сангийн хайлт" });
  let ph = 0;
  return { m, bx, tick(dt, on) { ph += dt; ions.forEach((s, i) => { const u = (ph * 0.9 + i / 6) % 1; s.visible = on; s.position.set(bx - 0.7 + u * 2.3, 1.33 + Math.sin(u * 28 + i) * 0.05 * (1 - u * 0.6), 1.22 + Math.cos(u * 28 + i) * 0.03); }); } };
}
function msTox(X) {
  // [нэр, томьёо, M, EI 70 эВ оргилууд [[m/z, I%],…], C-ийн тоо, t_R мин]
  const LIB = { caf: ["Кофеин", "C₈H₁₀N₄O₂", 194, [[194, 100], [109, 52], [82, 38], [67, 25], [55, 22], [42, 15], [137, 8]], 8, 10.4],
    par: ["Парацетамол", "C₈H₉NO₂", 151, [[109, 100], [151, 62], [43, 26], [80, 16], [81, 12], [108, 11], [53, 7]], 8, 8.1],
    nic: ["Никотин", "C₁₀H₁₄N₂", 162, [[84, 100], [133, 32], [162, 22], [161, 21], [42, 16], [105, 9], [119, 7]], 10, 6.6],
    cot: ["Котинин", "C₁₀H₁₂N₂O", 176, [[98, 100], [176, 35], [118, 16], [119, 12], [147, 9], [42, 8]], 10, 9.6],
    ibu: ["Ибупрофен", "C₁₃H₁₈O₂", 206, [[161, 100], [91, 30], [119, 26], [206, 22], [163, 18], [105, 15], [117, 12]], 13, 9.0],
    asa: ["Ацетилсалицилын хүчил", "C₉H₈O₄", 180, [[120, 100], [138, 48], [43, 40], [92, 35], [121, 22], [65, 10], [180, 9]], 9, 7.2] };
  const SMP = { uri: { n: "Шээсний дээж", c: { nic: 0.6, cot: 1.0, caf: 0.8 }, msg: "никотин ба котинин (метаболит) — тамхины хэрэглээ; кофеин — кофе/цай" },
    tab: { n: "Үл мэдэгдэх шахмал", c: { asa: 1.0, par: 0.9, caf: 0.5 }, msg: "ацетилсалицилын хүчил + парацетамол + кофеин — «Цитрамон» төрлийн хавсарсан өвдөлт намдаагч" },
    pla: { n: "Цусны сийвэн", c: { ibu: 1.0, caf: 0.3 }, msg: "ибупрофен — эмчилгээний тунгаар хэрэглэсэн; кофеин" } };
  const B = msBase(X, false), m = B.m, gx = -5.0;
  X.tag(X.add(X.rbox(2.0, 2.2, 2.0, 0.08, "#e9edf2", { r: 0.5 }), gx, 0, 0), "Хийн хроматограф (GC) — дээжийг бүрэлдэхүүнд ялгана");
  const gw = dmat(X, "#1f2937"); X.add(X.box(1.2, 0.9, 0.02, gw), gx, 0.7, 1.01);
  X.add(X.cyl(0.12, 0.14, 0.25, "#9ca3af", { m: 0.85 }), gx + 0.3, 2.2, 0.4); const syr = X.add(X.cyl(0.03, 0.03, 0.5, X.glass()), gx + 0.3, 2.55, 0.4); X.tag(syr, "Микрошприц 1 мкл");
  X.tag(X.add(X.tube([[gx + 1.0, 1.2, 0], [gx + 1.6, 1.3, 0.2], [B.bx - 2.1, 1.25, 0.3]], 0.05, "#a8a29e", { m: 0.6 })), "Халаалттай дамжуулах шугам (280 °C)");
  const lbl = X.label("", [B.bx + 0.25, 2.45, 0.8], { cls: "big" });
  let run = null, peaks = [], sel = -1, spec = null, hit = null, done = {}, scrAcc = 0;
  const specOf = (id, E, noisy) => {
    const [, , Mz, pk, nC] = LIB[id], f = clamp((E - 10) / 30, 0, 1);
    const out = pk.map(([mz, I]) => [mz, mz === Mz ? I * (1 + 2.2 * (1 - f)) : I * f ** 1.4]); const mI = out.find(([mz]) => mz === Mz)[1]; out.push([Mz + 1, mI * 0.011 * nC]);
    const mx = Math.max(...out.map((p) => p[1])); const sp = out.map(([mz, I]) => [mz, I / mx * 100 * (noisy ? 1 + X.noise(0.05) : 1)]);
    if (noisy) { const on = clamp((E - 8) / 8, 0.05, 1); for (let i = 0; i < 7; i++) sp.push([Math.round(X.rand(40, Mz - 2)), X.rand(0.4, 2.2) / on]); }
    return sp.filter(([, I]) => I > 0.3).sort((a, b) => a[0] - b[0]);
  };
  const wv = (sp) => { const mp = new Map(); for (const [mz, I] of sp) mp.set(mz, (mp.get(mz) || 0) + mz * Math.sqrt(Math.max(0, I))); return mp; };
  const score = (a, b) => { const A = wv(a), Bm = wv(b); let ab = 0, aa = 0, bb = 0; for (const [k, v] of A) { aa += v * v; if (Bm.has(k)) ab += v * Bm.get(k); } for (const v of Bm.values()) bb += v * v; return Math.round(999 * ab * ab / (aa * bb)); };
  const mPlus = (sp) => { const s = sp.filter(([, I]) => I >= 5).sort((a, b) => b[0] - a[0]); for (const [mz, I] of s) { const p = sp.find(([q]) => q === mz - 1); if (p && I < 0.25 * p[1]) continue; return mz; } return "—"; };
  function mkRun() { const s = SMP[X.p.smp], pk = []; for (const [id, a] of Object.entries(s.c)) pk.push({ id, t: LIB[id][5] + X.noise(0.01), s: 0.035, A: a * 2.2 }); return { s: X.p.smp, pk, T: 13, t: 0, nx: 0, dt: 13 / 520, pts: [], done: false }; }
  function select(i) { sel = i; const p = peaks[i]; spec = specOf(p.id, X.p.ev, true); hit = null; const pts = []; for (const [mz, I] of spec) pts.push([mz - 0.01, 0], [mz, +I.toFixed(1)], [mz + 0.01, 0]); X.plotSet(0, pts); X.step(2); drawMon(); }
  function search() { if (sel < 0) return null; hit = Object.keys(LIB).map((id) => ({ id, sc: score(spec, specOf(id, 70, false)) })).sort((a, b) => b.sc - a.sc); X.step(3); drawMon(); return hit; }
  function drawMon() {
    const c = m.ctx, r = run; m.head("GC-MS: TIC ба масс-спектр", r ? `${SMP[r.s].n} · ${r.done ? "дууссан" : r.t.toFixed(2) + " мин"}` : "Тарилга хүлээж байна");
    const h1 = (m.H - 46) * 0.45, ym = r && r.pts.length ? Math.max(1, ...r.pts.map((p) => p[1])) : 1;
    pane(c, 0, 46, m.W, h1, { xr: [4, 13], yr: [-ym * 0.05, ym * 1.25], xl: "t, мин (TIC)", yl: "TIC", series: [{ pts: r ? r.pts : [], c: "#38bdf8" }], marks: peaks.map((p, i) => ({ x: p.t, y: ym * 0.95, t: (i === sel ? "▶ " : "") + p.t.toFixed(2), c: i === sel ? "#f472b6" : "#94a3b8" })), nx: 9 });
    const sp = spec || [], top = sp.slice().sort((a, b) => b[1] - a[1]).slice(0, 6);
    pane(c, 0, 46 + h1, m.W, m.H - 46 - h1, { title: sel >= 0 ? `Спектр t = ${peaks[sel].t.toFixed(2)} мин${hit ? ` — ${LIB[hit[0].id][0]} (${hit[0].sc})` : ""}` : "Спектр — оргил сонгоно уу", xr: [40, 220], yr: [0, 118], xl: "m/z", yl: "I, %", series: [{ pts: sp, c: "#f472b6", sticks: true, w: 3 }], marks: top.map(([mz, I]) => ({ x: mz, y: I, t: String(mz), c: "#fde68a" })), nx: 9 });
    m.refresh();
  }
  return {
    title: "GC-MS: масс-спектрийг сантай тааруулж хорт бодис илрүүлэх",
    goal: "Биологийн дээж, шахмалын бүрэлдэхүүнийг GC-ээр ялгаж, EI масс-спектрийн молекул ион (M⁺), фрагментийг сангийн спектртэй тааруулан таних.",
    kit: ["GC-MS (EI эх үүсвэр, квадруполь)", "Капилляр багана 30 м (5% фенил)", "He зөөгч хий", "Хатуу фазын экстракцын (SPE) хайрцаг", "Дээж: шээс, сийвэн, шахмал", "Масс-спектрийн сан"],
    theory: "<p><b>EI (70 эВ)</b>: электроны цохилтоор молекул M⁺• ион болж, тогтвортой фрагментүүдэд задарна. Спектр — m/z (масс/цэнэг) ба харьцангуй эрчим (хамгийн өндөр — <b>суурь оргил</b> = 100%).</p><p>Жишээ: кофеин M⁺ 194, суурь 194, фрагмент 109, 82; парацетамол M⁺ 151, суурь 109 (−CH₂CO); никотин суурь 84 (пирролидины хэсэг). M+1 изотоп оргил ≈ 1.1%·n(C).</p><p>Сангийн хайлт: жигнэсэн цэгэн үржвэр (m·√I векторуудын косинус²) × 999. &gt; 900 — маш сайн, 800–900 — сайн. Сан 70 эВ-д бүртгэгдсэн тул бага энергид фрагмент суларч, таарал муудна.</p>",
    safety: "Биологийн дээжийг халдвартай гэж үзэж бээлий, нүдний шил хэрэглэнэ. Органик уусгагчийг татах шүүгээнд. Вакуум систем, өндөр хүчдэлийн хэсгийг нээхгүй.",
    steps: ["Дээжийг SPE-ээр цэвэршүүлж, 1 мкл-ийг тарихад бэлтгэнэ (бэлэн)", "GC-MS-д тарьж TIC хроматограмм авна", "Оргилыг сонгож масс-спектрийг харна («Дараагийн оргил»)", "Спектрийг сантай тааруулна («Сангаас хайх»)", "M⁺, суурь оргил, тааралыг бүртгэж бодисыг тодорхойлно"],
    params: [{ k: "smp", n: "Дээж", opts: Object.entries(SMP).map(([k, v]) => [k, v.n]), v: "uri" }, { k: "ev", n: "Ионжуулах энерги", u: "эВ", min: 12, max: 70, step: 2, v: 70 }],
    actions: [{ k: "inj", n: "Тарих", pri: true, icon: "play" }, { k: "next", n: "Дараагийн оргил", icon: "shuffle" }, { k: "lib", n: "Сангаас хайх", icon: "search" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "m/z", y: "Харьцангуй эрчим, %", yr: [0, 110], xr: [40, 220] },
    cols: ["t_R, мин", "M⁺ (m/z)", "Суурь оргил", "Сангийн нэр", "Таарал (0–999)"],
    view: { pos: [0.2, 4.4, 14.2], target: [-0.6, 1.8, 0] },
    reset() { run = null; peaks = []; sel = -1; spec = hit = null; done = {}; X.plotClear(); X.result(null); X.step(0); drawMon(); lbl.set("Бэлэн"); },
    onParam(k) { if (k === "ev" && sel >= 0) select(sel); if (k === "smp") { run = null; peaks = []; sel = -1; spec = hit = null; done = {}; X.plotClear(); X.result(null); drawMon(); } },
    onAction(k) {
      if (k === "inj") { if (run && !run.done) return X.note("Шинжилгээ явагдаж байна…"); run = mkRun(); peaks = []; sel = -1; spec = hit = null; done = {}; X.plotClear(); X.result(null); X.step(1); }
      else if (k === "next") { if (!peaks.length) return X.note("Эхлээд дээж тарьж, TIC дуусахыг хүлээнэ үү", true); select((sel + 1) % peaks.length); }
      else if (k === "lib") { if (sel < 0) return X.note("Эхлээд оргил сонгоно уу («Дараагийн оргил»)", true); const h = search(); X.note(`Сан: ${h.slice(0, 3).map((q) => `${LIB[q.id][0]} ${q.sc}`).join(" · ")}`); }
      else if (k === "rec") {
        if (sel < 0) return X.note("Эхлээд оргил сонгож спектрийг харна уу", true);
        if (!hit) search();
        const p = peaks[sel], base = spec.reduce((a, b) => (b[1] > a[1] ? b : a)), h = hit[0];
        X.row([+p.t.toFixed(2), mPlus(spec), base[0], h.sc >= 700 ? LIB[h.id][0] : "таараагүй", h.sc]); done[sel] = h; X.step(4);
        const n = Object.keys(done).length;
        X.result(`${n}/${peaks.length} оргил: ${Object.entries(done).map(([i, q]) => `${LIB[q.id][0]} (t<sub>R</sub> ${peaks[i].t.toFixed(2)}, M⁺ ${LIB[q.id][2]}, таарал <b>${q.sc}</b>)`).join("; ")}.` + (n >= peaks.length ? ` Дүгнэлт: ${SMP[run.s].msg}.` : " Үлдсэн оргилуудыг шалгана уу.") + (X.p.ev < 50 ? " ⚠️ Ионжуулах энерги 70 эВ-ээс бага тул фрагмент сул, таарал буурсан." : ""));
        X.sync();
      }
    },
    tick(dt) {
      const r = run; if (r && !r.done) { r.t = Math.min(r.T, r.t + dt * r.T / 14);
        while (r.nx * r.dt <= r.t && r.nx <= 520) { const tt = r.nx * r.dt, y = peakSig(r.pk, tt, r.dt) + 0.4 + 0.08 * Math.max(0, tt - 9) + X.noise(0.04) * clamp((X.p.ev - 8) / 20, 0.2, 1); r.pts.push([+tt.toFixed(3), +y.toFixed(3)]); r.nx++; }
        syr.position.y = 2.55 - Math.sin(clamp(r.t / 0.7, 0, 1) * Math.PI) * 0.3;
        if (r.t >= r.T) { r.done = true; peaks = r.pk.slice().sort((a, b) => a.t - b.t); X.note(`TIC дууслаа — ${peaks.length} оргил`); select(0); X.sync(); } }
      B.tick(dt, (!!r && !r.done) || sel >= 0);
      scrAcc += dt; if (scrAcc > 0.12) { scrAcc = 0; if (r && !r.done) drawMon(); gw.setHex(r && !r.done ? "#7c2d12" : "#1f2937"); lbl.set(r ? (r.done ? `${peaks.length} оргил` : `t = ${r.t.toFixed(2)} мин`) : "Бэлэн"); }
    },
    read: () => [["Хугацаа", run ? run.t.toFixed(2) : "—", "мин"], ["Сонгосон оргил", sel >= 0 ? peaks[sel].t.toFixed(2) : "—", sel >= 0 ? "мин" : ""], ["M⁺", spec ? mPlus(spec) : "—", spec ? "m/z" : ""], ["Сангийн таарал", hit ? `${LIB[hit[0].id][0]} ${hit[0].sc}` : "—"]],
    busy: () => !!run && !run.done,
    snap: () => ({ s: run?.s, t: run ? +run.t.toFixed(2) : 0, sel }),
    load(s) { if (!s || !s.s) return; if (!run) run = mkRun(); if (run.t < s.t) { run.t = s.t - 1e-6; this.tick(1e-6); } if (s.sel >= 0 && peaks[s.sel] && s.sel !== sel) select(s.sel); },
  };
}
function msProt(X) {
  const AA = { G: 57.02146, A: 71.03711, S: 87.03203, P: 97.05276, V: 99.06841, T: 101.04768, C: 103.00919, L: 113.08406, I: 113.08406, N: 114.04293, D: 115.02694, Q: 128.05858, K: 128.09496, E: 129.04259, M: 131.04049, H: 137.05891, F: 147.06841, R: 156.10111, Y: 163.06333, W: 186.07931 };
  const HP = 1.00728;
  // [нэр, дараалал, дундаж масс (Да), денатуржсан төлөвийн төв z, уугуул масс]
  const PR = { ubq: ["Убиквитин (хүн)", "MQIFVKTLTGKTITLEVEPSDTIENVKAKIQDKEGIPPDQQRLIFAGKQLEDGRTLSDYNIQKESTLHLVLRLRGG", 8564.84, 10.5, 8564.84],
    cyt: ["Цитохром c (адуу)", "GDVEKGKKIFVQKCAQCHTVEKGGKHKTGPNLHGLFGRKTGQAPGFTYTDANKNKGITWKEETLMEYLENPKKYIPGTKMIFAGIKKKTEREDLIAYLKKATNE", 12360.1, 15.5, 12360.1],
    myo: ["Миоглобин (адуу)", "GLSDGEWQQVLNVWGKVEADIAGHGQEVLIRLFTGHPETLEKFDKFKHLKTEAEMKASEDLKKHGTVVLTALGGILKKKGHHEAELKPLAQSHATKHKIPIKYLEFISDAIIHVLHSKHPGDFGADAQGAMTKALELFRNDIAAKYKELGFQG", 16951.5, 20.5, 17568],
    lys: ["Лизоцим (тахианы өндөг)", "KVFGRCELAAAMKRHGLDNYRGYSLGNWVCAAKFESNFNTQATNRNTDGSTDYGILQINSRWWCNDGRTPGSRNLCNIPCSALLSSDITASVNCAKKIVSDGNGMNAWVAWRNRCKGTDVQAWIRGCRL", 14305.1, 9.5, 14305.1] };
  const tryp = (seq) => { const out = []; let s = 0; for (let i = 0; i < seq.length; i++) if (((seq[i] === "K" || seq[i] === "R") && seq[i + 1] !== "P") || i === seq.length - 1) { const p = seq.slice(s, i + 1); let mz = 18.01056 + HP; for (const a of p) mz += AA[a]; out.push({ p, a: s + 1, b: i + 1, mz }); s = i + 1; } return out; };
  const hash = (s) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 100003; return h; };
  const DIG = {}; for (const k in PR) DIG[k] = tryp(PR[k][1]);
  const B = msBase(X, true), m = B.m, sx = -5.0;
  X.add(X.rbox(1.7, 0.5, 0.8, 0.06, "#e2e8f0", { r: 0.45 }), sx, 0, 0.3);
  const barrel = X.add(X.cyl(0.09, 0.09, 1.0, X.glass()), sx + 0.5, 0.66, 0.3); barrel.rotation.z = Math.PI / 2; barrel.renderOrder = 2; X.tag(barrel, "Шприц — уургийн уусмал 10 мкМ");
  const liq = X.add(X.cyl(0.075, 0.075, 0.9, "#bfdbfe", { op: 0.6 }), sx + 0.45, 0.66, 0.3); liq.rotation.z = Math.PI / 2;
  const push = X.add(X.box(0.12, 0.4, 0.5, "#475569", { m: 0.5 }), sx - 0.75, 0.5, 0.3); X.tag(push, "Шприцэн насос — 5 мкл/мин");
  X.add(X.tube([[sx + 0.55, 0.66, 0.3], [sx + 1.4, 0.9, 0.5], [B.bx - 2.6, 1.24, 0.6], [B.bx - 2.32, 1.24, 0.6]], 0.02, "#e5e7eb"));
  const ndl = X.add(X.cyl(0.02, 0.02, 0.35, "#cbd5e1", { m: 0.9 }), B.bx - 1.98, 1.24, 0.6); ndl.rotation.z = Math.PI / 2; X.tag(ndl, "ESI зүү (+3.5 кВ) — Тейлорын конус");
  const spg = new X.T.Group(); spg.position.set(B.bx - 1.98, 1.24, 0.6); spg.rotation.z = -Math.PI / 2; X.g.add(spg);
  const spray = X.bubbles({ parent: spg, x: 0, z: 0, r: 0.02, y0: 0, y1: 0.95, size: 0.012, n: 30, speed: 1.6, color: "#93c5fd" });
  const lbl = X.label("", [B.bx + 0.25, 2.45, 0.8], { cls: "big" });
  let acq = 0, peaks = [], dec = null, hits = null, scrAcc = 0;
  const P = () => PR[X.p.prot];
  function build() {
    const [, seq, M, zd, Mn] = P(), out = [];
    if (X.p.mode === "pmf") { DIG[X.p.prot].forEach((d) => { if (d.mz < 600 || d.mz > 3500 || hash(d.p) % 100 >= 78) return; out.push({ mz: d.mz + X.noise(0.003), I: 25 + hash(d.p + "i") % 75, d }); });
      for (let i = 0; i < 6; i++) out.push({ mz: 600 + (hash(seq.slice(i * 7, i * 7 + 9)) % 2700) + 0.37, I: 6 + hash(seq.slice(i * 5)) % 10 }); }
    else { const nat = X.p.sol === "nat", Mm = nat ? Mn : M, zc = nat ? 0.065 * Math.sqrt(Mm) : zd, sz = nat ? 0.6 : 1.9;
      for (let z = 1; z <= 45; z++) { const I = 100 * G(z, zc, sz); if (I < 2) continue; const mz = (Mm + z * HP) / z; if (mz < 300 || mz > 3500) continue; out.push({ mz: mz + X.noise(0.01), I: I * (1 + X.noise(0.04)), z }); } }
    const mx = Math.max(...out.map((p) => p.I)); out.forEach((p) => (p.I = p.I / mx * 100)); return out.sort((a, b) => a.mz - b.mz);
  }
  function plotSp() { const pts = []; for (const p of peaks) pts.push([+(p.mz - 0.02).toFixed(2), 0], [+p.mz.toFixed(3), +(p.I * Math.min(1, acq)).toFixed(1)], [+(p.mz + 0.02).toFixed(2), 0]); X.plotSet(0, pts); }
  function deconv() {
    const s = peaks.slice().sort((a, b) => b.I - a.I), p1 = s[0], q = peaks.filter((p) => p.mz < p1.mz).sort((a, b) => b.mz - a.mz)[0];
    if (!q) return null; const z1 = Math.round((q.mz - HP) / (p1.mz - q.mz));
    const list = peaks.filter((p) => p.I > 8).map((p) => { const z = Math.round((z1 * (p1.mz - HP)) / (p.mz - HP)); return { mz: p.mz, z, M: z * (p.mz - HP), I: p.I }; });
    const Ms = list.map((x) => x.M), av = Ms.reduce((a, b) => a + b, 0) / Ms.length, sd = Math.sqrt(Ms.reduce((a, b) => a + (b - av) ** 2, 0) / Math.max(1, Ms.length - 1));
    return { list, M: av, sd, z1, p1, q };
  }
  function search() { return Object.keys(PR).map((k) => { const th = DIG[k], used = []; let cov = 0; for (const p of peaks) { const t = th.find((d) => Math.abs(d.mz - p.mz) < 0.02); if (t && !used.includes(t)) { used.push(t); cov += t.p.length; } } return { k, n: used.length, cov: cov / PR[k][1].length * 100, used }; }).sort((a, b) => b.n - a.n || b.cov - a.cov); }
  function drawMon() {
    const c = m.ctx, pmf = X.p.mode === "pmf", xr = pmf ? [500, 3600] : [300, 3000], prof = [];
    m.head(pmf ? "Пептидийн масс хээ (трипсин)" : `ESI спектр — ${X.p.sol === "nat" ? "уугуул" : "денатуржсан"}`, `${P()[0]} · ${acq >= 1 ? "бэлэн" : acq > 0 ? "авч байна…" : "—"}`);
    if (acq > 0) for (let i = 0; i <= 900; i++) { const x = xr[0] + (xr[1] - xr[0]) * i / 900; let y = 0; for (const p of peaks) { const s = pmf ? 1.2 : 1.5 + p.mz * 0.0012; if (Math.abs(x - p.mz) < 5 * s) y += p.I * G(x, p.mz, s); } prof.push([x, y * Math.min(1, acq) + Math.abs(Math.sin(i * 12.9898) * 43758.5453 % 1) * 1.2]); }
    const marks = acq >= 1 ? peaks.filter((p) => p.I > (pmf ? 15 : 12)).map((p) => ({ x: p.mz, y: p.I, t: pmf ? p.mz.toFixed(1) : (dec ? `${dec.list.find((q) => Math.abs(q.mz - p.mz) < 0.01)?.z ?? ""}+` : p.mz.toFixed(1)) })) : [];
    pane(c, 0, 46, m.W, m.H - 46, { title: dec ? `M = ${dec.M.toFixed(1)} ± ${dec.sd.toFixed(1)} Да` : hits ? `${PR[hits[0].k][0]}: ${hits[0].n} пептид, бүрхэлт ${hits[0].cov.toFixed(0)}%` : "", xr, yr: [0, 118], xl: "m/z", yl: "I, %", series: [{ pts: prof, c: "#34d399", w: 2.2 }], marks });
    m.refresh();
  }
  return {
    title: "Уургийн масс-спектр: ESI цэнэгийн төлөв, пептидийн масс хээ",
    goal: "ESI спектрийн олон цэнэгт ионуудаас (M+zH)ᶻ⁺ уургийн молекул массыг тооцоолох, трипсиний задралын пептидийн массаар уургийг сангаас таних.",
    kit: ["ESI масс-спектрометр (Q-TOF)", "Шприцэн насос 5 мкл/мин", "Уураг 10 мкМ", "50% ацетонитрил + 0.1% шоргоолжны хүчил", "10 мМ аммонийн ацетат (уугуул)", "Трипсин (37 °C, 16 ц)"],
    theory: "<p><b>ESI</b>: уусмалыг өндөр хүчдэлтэй зүүгээр цацахад уураг олон протон авч <b>(M + zH)ᶻ⁺</b> ионууд үүснэ: <b>m/z = (M + z·1.00728)/z</b>.</p><p>Зэргэлдээ хоёр оргил (m₁ &gt; m₂, цэнэг z ба z+1): <b>z = (m₂ − 1.007)/(m₁ − m₂)</b>, <b>M = z·(m₁ − 1.007)</b>. Денатуржсан уураг задгай тул олон цэнэг (өргөн тархалт), уугуул нь нягт — цөөн, бага цэнэг (z ≈ 0.078·√M).</p><p><b>Пептидийн масс хээ</b>: трипсин K, R-ийн дараа (P-ийн өмнө биш) тасална. [M+H]⁺ = Σ(үлдэгдлийн моноизотоп масс) + 18.011 + 1.007. Хэмжсэн массуудыг онолын задралтай (±0.02 Да) тааруулж, хамгийн олон таарсан уургийг сонгоно.</p>",
    safety: "ESI зүү өндөр хүчдэлтэй (3–4 кВ) — ажиллаж байхад хүрэхгүй. Ацетонитрил хортой, шатамхай. Трипсин харшил үүсгэж болно.",
    steps: ["Уургийн уусмалыг шприцэд авч ESI эх үүсвэрт 5 мкл/мин-ээр шахна (бэлэн)", "Уураг, горим, уусгагчийг сонгоно", "Спектр авна («Спектр авах»)", "Зэргэлдээ оргилоос цэнэг z, массыг тооцоолно (эсвэл пептидийг сантай тааруулна)", "Онолын масстай харьцуулж бүртгэнэ"],
    params: [{ k: "prot", n: "Уураг", opts: Object.entries(PR).map(([k, v]) => [k, v[0]]), v: "ubq" }, { k: "mode", n: "Горим", opts: [["int", "Бүтэн уураг (ESI)"], ["pmf", "Трипсиний задрал (PMF)"]], v: "int" }, { k: "sol", n: "Уусгагч", opts: [["den", "Денатуржуулах (50% ACN, 0.1% HCOOH)"], ["nat", "Уугуул (10 мМ CH₃COONH₄)"]], v: "den" }],
    actions: [{ k: "acq", n: "Спектр авах", pri: true, icon: "play" }, { k: "calc", n: "Масс тооцоолох / сангаас хайх", icon: "search" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "m/z", y: "Эрчим, %", yr: [0, 110] },
    cols: ["m/z", "z", "M (Да) / пептид", "Байрлал", "Δ, ppm"],
    view: { pos: [0.0, 4.2, 14.2], target: [-0.8, 1.7, 0] },
    reset() { acq = 0; peaks = []; dec = hits = null; X.plotClear(); X.result(null); X.step(0); drawMon(); spray.set(0); lbl.set("Бэлэн"); },
    onParam() { acq = 0; peaks = []; dec = hits = null; X.plotClear(); X.result(null); X.step(1); drawMon(); spray.set(0); },
    onAction(k) {
      if (k === "acq") { peaks = build(); acq = 0.001; dec = hits = null; X.result(null); X.step(2); X.chartCfg({ xr: X.p.mode === "pmf" ? [500, 3600] : [300, 3000] }); }
      else if (k === "calc") {
        if (acq < 1) return X.note("Эхлээд спектрээ авна уу", true);
        if (X.p.mode === "pmf") { hits = search(); const h = hits[0]; X.result(`Сангийн хайлт: <b>${PR[h.k][0]}</b> — ${h.n} пептид таарсан, дарааллын бүрхэлт ${h.cov.toFixed(0)}% (бусад: ${hits.slice(1).map((q) => `${PR[q.k][0].split(" ")[0]} ${q.n}`).join(", ")}).`); }
        else { dec = deconv(); if (!dec) return X.note("Зэргэлдээ оргил олдсонгүй", true); const th = X.p.sol === "nat" ? P()[4] : P()[2];
          X.result(`Зэргэлдээ оргилууд m/z ${dec.p1.mz.toFixed(2)} ба ${dec.q.mz.toFixed(2)} → z = (${dec.q.mz.toFixed(2)} − 1.007)/(${dec.p1.mz.toFixed(2)} − ${dec.q.mz.toFixed(2)}) = <b>${dec.z1}</b>. ${dec.list.length} оргилын дунджаар M = <b>${dec.M.toFixed(1)} ± ${dec.sd.toFixed(1)} Да</b> (онол ${th.toFixed(1)} Да, зөрүү ${((dec.M - th) / th * 1e6).toFixed(0)} ppm)${X.p.sol === "nat" && X.p.prot === "myo" ? " — уугуул миоглобин гем (616 Да)-тэйгээ хадгалагдсан" : ""}. Цэнэгийн төлөв ${Math.min(...dec.list.map((q) => q.z))}–${Math.max(...dec.list.map((q) => q.z))}+.`); }
        X.step(3); drawMon(); X.sync();
      } else if (k === "rec") {
        if (acq < 1) return X.note("Эхлээд спектрээ авна уу", true);
        if (X.p.mode === "pmf") { if (!hits) hits = search(); const h = hits[0]; for (const p of peaks) { const t = h.used.find((d) => Math.abs(d.mz - p.mz) < 0.02); if (t) X.row([+p.mz.toFixed(4), 1, t.p, `${t.a}–${t.b}`, +((p.mz - t.mz) / t.mz * 1e6).toFixed(1)]); } }
        else { if (!dec) dec = deconv(); if (dec) dec.list.slice().sort((a, b) => b.I - a.I).slice(0, 6).forEach((q) => X.row([+q.mz.toFixed(3), q.z, +q.M.toFixed(1), "—", "—"])); }
        X.step(4); drawMon(); X.sync();
      }
    },
    tick(dt) {
      if (acq > 0 && acq < 1) { acq = Math.min(1, acq + dt / 2.5); plotSp(); if (acq >= 1) { X.note("Спектр бэлэн"); X.sync(); } }
      spray.set(acq > 0 ? 0.8 : 0); B.tick(dt, acq > 0); push.position.x = sx - 0.75 + (acq > 0 ? 0.08 * Math.min(1, acq) : 0);
      scrAcc += dt; if (scrAcc > 0.15) { scrAcc = 0; if (acq > 0 && acq < 1) drawMon(); lbl.set(acq >= 1 ? `${peaks.length} оргил` : acq > 0 ? `Скан ${Math.round(acq * 60)}` : "Бэлэн"); }
    },
    read: () => [["Уураг", P()[0].split(" ")[0]], ["Оргил", acq >= 1 ? peaks.length : "—"], ["M (тооцоолсон)", dec ? dec.M.toFixed(1) : "—", dec ? "Да" : ""], ["Таарсан пептид", hits ? hits[0].n : "—"]],
    busy: () => acq > 0 && acq < 1,
    snap: () => ({ acq: +acq.toFixed(2) }),
    load(s) { if (!s) return; if (s.acq > 0 && !peaks.length) peaks = build(); acq = s.acq || 0; if (acq >= 1) plotSp(); drawMon(); },
  };
}

L.sim("chrom", (X, mode, sub) => mode === "tlc" ? chromTLC(X) : mode === "gpc" ? chromLC(X, "gpc") : mode === "gc" ? chromGC(X, sub === "alc" || sub === "ghg" ? sub : "gc")
  : mode === "ms" ? (sub === "prot" ? msProt(X) : msTox(X)) : chromLC(X, sub === "pest" ? "pest" : "hplc"));

/* ======================= dist — нэрэлт ======================= */
/* ---- simple (+etoh): энгийн нэрэлт ---- */
function distSimple(X, etoh) {
  // [нэр, M г/моль, ρ г/мл, ΔH_ууршилт кЖ/моль, Cp Ж/(моль·К)]
  const SB = { w: ["ус", 18.02, 0.997, 40.7, 75.3], e: ["этанол", 46.07, 0.789, 38.6, 112], a: ["ацетон", 58.08, 0.784, 29.1, 125], c: ["циклогексан", 84.16, 0.779, 30.0, 156], t: ["толуол", 92.14, 0.867, 33.2, 157] };
  const MX = etoh ? { et: { n: "Исгэсэн хольц (брага)", A: "e", B: "w", col: "#e7d7a3", op: 0.75 } }
    : { ac: { n: "Ацетон – ус (50:50 v/v)", A: "a", B: "w", col: "#e0f2fe", op: 0.4 }, ch: { n: "Циклогексан – толуол (50:50 v/v)", A: "c", B: "t", col: "#fef9c3", op: 0.4 }, sw: { n: "Давстай ус (3.5% NaCl)", A: null, B: "w", col: "#dbeafe", op: 0.45 } };
  // Шингэн–уурын тэнцвэр (1 атм): x, y — дэгдэмхий бүрэлдэхүүний моль хувь, T °C
  const VE = { x: [0, 0.019, 0.0721, 0.0966, 0.1238, 0.1661, 0.2337, 0.2608, 0.3273, 0.3965, 0.5079, 0.5198, 0.5732, 0.6763, 0.7472, 0.8943, 1], y: [0, 0.17, 0.3891, 0.4375, 0.4704, 0.5089, 0.5445, 0.558, 0.5826, 0.6122, 0.6564, 0.6599, 0.6841, 0.7385, 0.7815, 0.8943, 1], T: [100, 95.5, 89, 86.7, 85.3, 84.1, 82.7, 82.3, 81.5, 80.7, 79.8, 79.7, 79.3, 78.74, 78.41, 78.15, 78.3] };
  const VA = { x: [0, 0.01, 0.02, 0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 1], y: [0, 0.253, 0.425, 0.624, 0.755, 0.798, 0.815, 0.83, 0.839, 0.849, 0.859, 0.874, 0.898, 0.935, 0.963, 1], T: [100, 92.7, 86.5, 75.8, 66.5, 63.4, 62.1, 61, 60.4, 60, 59.5, 58.9, 58.2, 57.4, 56.9, 56.1] };
  const ANT = { c: [6.8413, 1201.53, 222.65], t: [6.95464, 1344.8, 219.482] }, Pv = (k, T) => 10 ** (ANT[k][0] - ANT[k][1] / (T + ANT[k][2]));
  const mk = () => etoh ? "et" : X.p.mix, C = () => MX[mk()] || MX.ac;
  function vle(x) {
    const k = mk();
    if (k === "ac") return [interp(VA.x, VA.y, x), interp(VA.x, VA.T, x)];
    if (k === "et") return [interp(VE.x, VE.y, x), interp(VE.x, VE.T, x)];
    let lo = 60, hi = 125; for (let i = 0; i < 36; i++) { const T = (lo + hi) / 2; if (x * Pv("c", T) + (1 - x) * Pv("t", T) > 760) hi = T; else lo = T; }
    const T = (lo + hi) / 2; return [x * Pv("c", T) / 760, T];
  }
  /* ---- 3D: энгийн нэрэлтийн угсралт ---- */
  const px = -3.6, hp = X.hotplate({ color: "#e5e7eb" }); X.add(hp.g, px, 0, 0); X.tag(hp.g, "Халаагч (колбоны халаагуур)");
  const rbf = X.vessel("rbf", { r: 0.75, color: "#e7d7a3", level: 0.4, op: 0.7 }); X.add(rbf.g, px, 0.68, 0); X.tag(rbf.g, "Дугуй ёроолт колба 500 мл (буцлах чулуутай)");
  const bub = X.bubbles({ parent: rbf.g, r: 0.42, y0: 0.12, y1: () => rbf.y, size: 0.035, n: 40, speed: 1.4 });
  const head = X.add(X.cyl(0.13, 0.13, 1.35, X.glass()), px, 3.28, 0); head.renderOrder = 2; X.tag(head, "Нэрэх толгой (Вюрц)");
  const vap = X.add(X.cyl(0.11, 0.11, 1, "#ffffff", { op: 0.2 }), px, 3.3, 0); vap.scale.y = 0.001;
  X.add(X.cyl(0.035, 0.035, 2.2, X.glass()), px, 3.95, 0).renderOrder = 2; X.add(X.sphere(0.05, "#cbd5e1", { m: 0.7 }), px, 3.99, 0);
  const merc = X.add(X.cyl(0.015, 0.015, 1, "#dc2626"), px, 4.0, 0); X.tag(X.add(X.cyl(0.1, 0.1, 0.18, "#334155"), px, 4.62, 0), "Термометр — бөмбөлөг нь хажуугийн салааны түвшинд");
  const A = [px + 0.18, 4.18], Bp = [0.75, 2.45], dx = Bp[0] - A[0], dy = Bp[1] - A[1], len = Math.hypot(dx, dy), phi = Math.atan2(dy, dx) - Math.PI / 2, cph = Math.cos(phi), sph = Math.sin(phi);
  const cpt = (lx, ly) => [A[0] + lx * cph - ly * sph, A[1] + lx * sph + ly * cph, 0];
  const cg = new X.T.Group(); cg.position.set(A[0], A[1], 0); cg.rotation.z = phi; X.g.add(cg);
  const inner = X.cyl(0.055, 0.055, len, X.glass()); inner.renderOrder = 2; cg.add(inner);
  const jk = X.cyl(0.2, 0.2, len - 1.0, X.glass()); jk.position.y = 0.5; jk.renderOrder = 2; cg.add(jk); X.tag(jk, "Либихийн хөргөгч — ус доороос орж дээрээс гарна");
  const wM = dmat(X, "#60a5fa", { op: 0.32 }), wtr = X.cyl(0.185, 0.185, len - 1.05, wM); wtr.position.y = 0.52; cg.add(wtr);
  [[0.2, len - 0.75, -1], [-0.2, 0.75, 1]].forEach(([lx, ly, s]) => { const n = X.cyl(0.04, 0.04, 0.22, X.glass()); n.rotation.z = s * Math.PI / 2; n.position.set(lx, ly, 0); cg.add(n); });
  const tap = [1.7, 2.3, -2.75], sink = [1.1, 0.25, -2.6];
  X.add(X.cyl(0.08, 0.08, 0.5, "#94a3b8", { m: 0.85 }), tap[0], tap[1], tap[2]).rotation.x = Math.PI / 2; X.tag(X.add(X.box(0.3, 0.06, 0.06, "#1d4ed8"), tap[0], tap[1] + 0.12, tap[2]), "Усны цорго — дарж хөргөх усыг нээх/хаах", () => X.setParam("cool", !X.p.cool) || onP("cool"));
  const pi = cpt(0.42, len - 0.75), po = cpt(-0.42, 0.75);
  X.add(X.tube([pi, [pi[0] + 0.3, pi[1] - 0.6, 0.4], [1.3, 1.2, -1.5], [tap[0], tap[1], tap[2] + 0.25]], 0.05, "#2563eb", { r: 0.5 }));
  X.add(X.tube([po, [po[0] - 0.1, po[1] + 0.6, -0.5], [-0.5, 4.2, -2.2], [sink[0], sink[1] + 1.2, sink[2]], sink], 0.05, "#2563eb", { r: 0.5 }));
  X.add(X.tube([[Bp[0], Bp[1], 0], [Bp[0] + 0.25, Bp[1] - 0.1, 0], [Bp[0] + 0.35, 1.97, 0]], 0.05, X.glass())).renderOrder = 2;
  const rx = Bp[0] + 0.35, rcv = X.vessel("cyl", { r: 0.3, h: 1.75, marks: 25, every: 5, markLabels: (i) => i * 10, color: "#eef6ff", level: 0, op: 0.4 }); X.add(rcv.g, rx, 0, 0); X.tag(rcv.g, "Хүлээн авагч — хэмжээст цилиндр 250 мл");
  const fr = [0, 1, 2].map((i) => { const f = X.vessel("flask", { r: 0.36, h: 0.9, color: "#eef6ff", level: 0, op: 0.4 }); X.add(f.g, 2.3 + i * 0.85, 0, 0.9); X.tag(f.g, `Фракц ${i + 1}`); return f; });
  const stand = (x, z, h, to, y) => { X.add(X.rbox(1.4, 0.12, 1.0, 0.04, "#2b3340", { r: 0.4 }), x, 0, z + 0.3); X.add(X.cyl(0.06, 0.06, h, "#c7ccd4", { m: 0.85, r: 0.25 }), x, 0.1, z); X.add(X.box(0.2, 0.2, 0.2, "#374151", { m: 0.5 }), x, y - 0.1, z); X.add(X.tube([[x, y, z], to], 0.03, "#c7ccd4", { m: 0.85 })); };
  stand(px - 0.95, -0.6, 6.4, [px - 0.14, 3.1, -0.05], 3.1); const mid = cpt(0, len / 2); stand(mid[0] + 0.25, -0.9, 4.6, [mid[0], mid[1] - 0.05, -0.15], mid[1] - 0.05);
  const lblT = X.label("", [px, 6.55, 0], { cls: "big" }), lblV = X.label("", [rx, 2.25, 0.35]);
  /* ---- төлөв ---- */
  const V0 = 250, SPD = 60; // мл; хугацааны хурдасгал (1 с = 1 мин)
  let nA, nB, salt, Tp, Th, vf, on, dA, dB, Vtot, frs, lost, tm, dripAcc, scrAcc, lastPlotV, warnDry, Vfirst;
  const vol = (a, b) => (C().A ? a * SB[C().A][1] / SB[C().A][2] : 0) + b * SB[C().B][1] / SB[C().B][2];
  const pur = (a, b) => { const va = C().A ? a * SB[C().A][1] / SB[C().A][2] : 0, v = vol(a, b); return v > 1e-9 ? va / v * 100 : 0; };
  const bpe = () => 0.512 * 2 * (salt / 58.44) / Math.max(0.005, nB * 0.01802);
  function init() {
    const c = C(), phiA = etoh ? X.p.abv / 100 : 0.5;
    if (c.A) { nA = V0 * phiA * SB[c.A][2] / SB[c.A][1]; nB = V0 * (1 - phiA) * SB[c.B][2] / SB[c.B][1]; salt = 0; } else { nA = 0; nB = V0 * 0.997 / 18.02; salt = 9.0; }
    Tp = 20; Th = 20; vf = 0; on = false; dA = dB = 0; Vtot = 0; frs = []; lost = 0; tm = 0; dripAcc = 0; scrAcc = 0; lastPlotV = -1; warnDry = false; Vfirst = null;
    rbf.setColor(c.col, c.op); rcv.setColor(etoh ? "#f8fafc" : c.col, 0.4); fr.forEach((f) => f.setLevel(0));
  }
  const Vpot = () => vol(nA, nB);
  function levelOf(v) { const R = 0.75, f = clamp(v / 520, 0, 1); let lo = 0, hi = 2 * R; for (let i = 0; i < 30; i++) { const h = (lo + hi) / 2; if ((3 * h * h * R - h * h * h) / (4 * R ** 3) > f) hi = h; else lo = h; } return clamp(((lo + hi) / 2 - 0.04) / (2.6 * 0.96 - 0.04), 0, 1); }
  function step(h) { // h — бодит секунд
    const c = C(), Cp = (c.A ? nA * SB[c.A][4] : 0) + nB * SB[c.B][4] + 260, P = on ? X.p.P * 0.85 : 0, loss = 0.45 * (Tp - 20);
    const x = c.A ? nA / Math.max(1e-9, nA + nB) : 0, [y, Tb0] = c.A ? vle(x) : [0, 100 + bpe()];
    if (Tp < Tb0 - 0.02 || P - loss <= 0) { Tp = Math.min(Tb0, Tp + (P - loss) * h / Cp); vf = Math.max(0, vf - h / 60); }
    else {
      Tp = Tb0; const Hv = ((c.A ? y * SB[c.A][3] : 0) + (1 - y) * SB[c.B][3]) * 1000, dn = Math.min((P - loss) * h / Hv, (nA + nB) * 0.02);
      if (vf < 1) vf = Math.min(1, vf + h / 45);
      else { const a = y * dn, b = (1 - y) * dn; nA = Math.max(0, nA - a); nB = Math.max(0, nB - b); const k = X.p.cool ? 0.985 : 0.25; dA += a * k; dB += b * k; lost += vol(a, b) * (1 - k); if (Vfirst == null) { Vfirst = 0; X.step(3); } }
    }
    const Ttg = vf >= 1 ? (c.A ? (vle(clamp(y, 0, 1))[1] + 0.3 * (Tp - vle(clamp(y, 0, 1))[1])) : 100.0) : 20 + (Th - 20) * 0.98;
    Th += (Ttg - Th) * (1 - Math.exp(-h / (vf >= 1 ? 6 : 30)));
    if (on && Vpot() < 15) { on = false; X.act("heat", { n: "Халаах", on: false }); if (!warnDry) { warnDry = true; X.note("Колбыг хуурай болгохгүй — халаалтыг унтраалаа", true); } }
  }
  const curV = () => vol(dA, dB), totV = () => frs.reduce((s, f) => s + f.v, 0) + curV();
  const qty = () => etoh || mk() === "ac" || mk() === "ch" ? pur(dA, dB) : 0;
  const qname = () => ({ et: "Этанол", ac: "Ацетон", ch: "Циклогексан", sw: "Давс" })[mk()];
  function conclude() {
    const all = frs.concat(curV() > 0.1 ? [{ v: curV(), a: dA, b: dB, p: qty() }] : []), V = all.reduce((s, f) => s + f.v, 0);
    if (V < 5) return null;
    const c = C(), f1 = all[0];
    if (mk() === "sw") return `Нэрмэл ус ${V.toFixed(0)} мл, цахилгаан дамжуулалт ≈ ${(1.5 + Math.random()).toFixed(1)} мкСм/см (анхны давстай ус ≈ 53 000 мкСм/см). Давс колбонд үлдэж, буцлах цэг ${(100 + bpe()).toFixed(1)} °C болж өслөө — нэрэлтээр дэгдэмхий биш бодисыг бүрэн салгана.`;
    const aT = all.reduce((s, f) => s + f.a, 0), a0 = V0 * (etoh ? X.p.abv / 100 : 0.5) * SB[c.A][2] / SB[c.A][1], rec = aT / a0 * 100, avg = pur(aT, all.reduce((s, f) => s + f.b, 0));
    const fr1 = `Эхний фракц ${f1.v.toFixed(0)} мл: ${qname().toLowerCase()} <b>${f1.p.toFixed(1)}%</b> (v/v)`;
    if (etoh) return `${fr1}; нийт нэрмэл ${V.toFixed(0)} мл, дундаж <b>${avg.toFixed(1)}%</b> этанол, брагаас этанолын авалт <b>${rec.toFixed(0)}%</b>. Нэг удаагийн энгийн нэрэлтээр ~50–60% хүрдэг; 95.6% (азеотроп) хүртэл баяжуулахад фракцын багана эсвэл дахин нэрэлт хэрэгтэй.${lost > 1 ? ` ⚠️ Хөргөх усгүй үед ${lost.toFixed(0)} мл уур алдагдсан.` : ""}`;
    if (mk() === "ac") return `${fr1}; толгойн температур 56–60 °C байх үед ацетон, 80 °C-ээс дээш өсөхөд ус гарна. Ацетоны авалт ${rec.toFixed(0)}% — буцлах цэгийн зөрүү их (44 °C) тул энгийн нэрэлтээр сайн ялгарна.${lost > 1 ? ` ⚠️ ${lost.toFixed(0)} мл уур алдагдсан.` : ""}`;
    return `${fr1}; толгойн T 81 → 110 °C аажмаар өссөн, огцом шилжилтгүй. Буцлах цэгийн зөрүү ~30 °C тул энгийн нэрэлтээр бүрэн ялгагдахгүй — фракцын (Вигре) багана хэрэглэнэ. Циклогексаны авалт ${rec.toFixed(0)}%.`;
  }
  function render() {
    const c = C(), Vd = curV();
    rbf.setLevel(levelOf(Vpot())); rcv.setLevel(clamp(Vd / 250, 0, 1)); bub.set(Tp >= vle(c.A ? nA / Math.max(1e-9, nA + nB) : 0)[1] - 0.05 && on ? 0.85 : 0);
    if (etoh) rbf.setColor(mix("#e7d7a3", "#c8b273", 1 - Vpot() / V0), 0.75);
    vap.scale.y = Math.max(0.001, vf * 1.3); merc.scale.y = 0.05 + clamp(Th, 0, 150) / 150 * 2.0; wtr.visible = !!X.p.cool;
    hp.set(on ? clamp(X.p.P / 400, 0.2, 1) : 0);
    lblT.set(`T = ${Th.toFixed(1)} °C`); lblV.set(`${Vd.toFixed(1)} мл`);
  }
  function onP(k) { if (k === "mix" || k === "abv") { init(); X.plotClear(); X.result(null); render(); } if (k === "cool") { if (X.p.cool) X.step(1); else if (on) X.note("Хөргөх усгүй бол уур хүлээн авагчид конденсацгүй алдагдана!", true); } }
  const params = [];
  if (etoh) params.push({ k: "abv", n: "Брагийн спиртийн агууламж", u: "% (v/v)", min: 6, max: 14, step: 1, v: 10 });
  else params.push({ k: "mix", n: "Хольц", opts: Object.entries(MX).map(([k, v]) => [k, v.n]), v: "ac" });
  params.push({ k: "P", n: "Халаагчийн чадал", u: "Вт", min: 60, max: 400, step: 10, v: 200 }, { k: "cool", n: "Хөргөх ус", bool: true, v: true });
  return {
    title: etoh ? "Биоэтанол: исгэсэн хольцоос энгийн нэрэлтээр спирт ялгах" : "Энгийн нэрэлт: толгойн температур ба фракц",
    goal: etoh ? "~10%-ийн спирттэй брагаас энгийн нэрэлтээр биоэтанол ялгаж, фракцуудын спиртийн агууламж, этанолын авалтыг тодорхойлох." : "Шингэн хольцыг энгийн нэрэлтээр ялгаж, толгойн температур – цуглуулсан эзэлхүүний муруйг байгуулах, фракцын цэвэршлийг үнэлэх.",
    kit: ["Дугуй ёроолт колба 500 мл, буцлах чулуу", "Колбоны халаагуур", "Вюрцын толгой, термометр (0–150 °C)", "Либихийн хөргөгч, усны хоолой", "Аллонж, хэмжээст цилиндр 250 мл", "Штатив, хавчаар", etoh ? "Исгэсэн хольц (брага) 250 мл, ареометр" : "Хольц 250 мл"],
    theory: `<p>Нэрэлт — хольцын бүрэлдэхүүний <b>уурын даралтын (буцлах цэгийн)</b> ялгаан дээр суурилна. Раулийн хууль: p<sub>i</sub> = x<sub>i</sub>·p<sub>i</sub>°; уурт дэгдэмхий бүрэлдэхүүн баяжина: y &gt; x.</p><p>Энгийн нэрэлт = нэг тэнцвэрийн шат. Рэйлейн тэгшитгэл: dn/n = dx/(y − x) — нэрэх тусам колбо дахь шингэн хүнд бүрэлдэхүүнээр баяжиж, толгойн температур өснө. Буцлах цэгийн зөрүү &gt; 25–30 °C үед сайн ялгарна.</p>${etoh ? "<p>Этанол–ус хольц <b>азеотроп</b> (95.6% масс, 78.2 °C) үүсгэдэг тул нэрэлтээр түүнээс цэвэр спирт гарахгүй. 10%-ийн брагаас эхний уур ≈ 50–55% (v/v) спирттэй.</p>" : "<p>Термометрийн бөмбөлөг хажуугийн салааны түвшинд байж уурын температурыг хэмжинэ. Хөргөгчийн ус доороос орж дээрээс гарна (эсрэг урсгал).</p>"}`,
    safety: "Буцлах чулуугүй халаахгүй (огцом буцалт). Колбыг хэзээ ч хуурай болтол нэрэхгүй. Систем битүү биш байх ёстой (хүлээн авагч нээлттэй). Спирт, ацетон, циклогексан шатамхай — ил галгүй халаагуур хэрэглэнэ.",
    steps: ["Колбонд хольцыг (250 мл) хийж, буцлах чулуу нэмнэ (бэлэн)", "Хөргөгчийн усыг нээнэ (доороос орж, дээрээс гарна)", "Халаагчийг асаана («Халаах»)", "Толгойн температур тогтворжиход нэрмэлийг цуглуулна", "Температур өсөхөд хүлээн авагчийг сольж фракц ялгана", "Фракц бүрийн эзэлхүүн, агууламжийг бүртгэж дүгнэнэ"],
    params,
    actions: [{ k: "heat", n: "Халаах", pri: true, icon: "fire" }, { k: "frac", n: "Хүлээн авагч солих", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Цуглуулсан нэрмэл, мл", y: "T, °C", series: [{ n: "Толгойн T", c: "#2563eb" }, { n: "Колбоны T", c: "#e11d48" }] },
    cols: ["t, мин", "T толгой, °C", "T колбо, °C", "V нэрмэл, мл", mk() === "sw" ? "Давс, %" : `${qname()}, % (v/v)`, "Фракц"],
    view: { pos: [-0.6, 5.2, 13.2], target: [-1.3, 2.6, 0] },
    reset() { init(); X.plotClear(); X.result(null); X.step(0); if (X.p.cool) X.step(1); render(); X.act("heat", { n: "Халаах", on: false }); },
    onParam: onP,
    onAction(k) {
      if (k === "heat") { if (!on && Vpot() < 15) return X.note("Колбонд шингэн бараг үлдсэнгүй — «Эхнээс» дарна уу", true); on = !on; X.act("heat", { n: on ? "Унтраах" : "Халаах", on }); if (on) { X.step(2); if (!X.p.cool) X.note("Хөргөх ус хаалттай байна!", true); } }
      else if (k === "frac") { const v = curV(); if (v < 0.5) return X.note("Одоогийн хүлээн авагчид нэрмэл алга"); frs.push({ v, a: dA, b: dB, p: qty(), T: Th }); const i = Math.min(2, frs.length - 1); fr[i].setLevel(clamp((fr[i].level * 120 + v) / 120, 0, 1)); fr[i].setColor(etoh ? "#f8fafc" : C().col, 0.4); dA = dB = 0; X.step(4); X.note(`Фракц ${frs.length}: ${v.toFixed(0)} мл хадгаллаа`); }
      else if (k === "rec") { const v = totV(); X.row([+(tm / 60).toFixed(1), +Th.toFixed(1), +Tp.toFixed(1), +v.toFixed(1), mk() === "sw" ? 0 : +qty().toFixed(1), frs.length + 1]); X.step(5); const r = conclude(); if (r) X.result(r); X.sync(); }
    },
    tick(dt) {
      const hR = dt * SPD, n = Math.max(1, Math.ceil(hR / 1.5)); const v0 = curV();
      for (let i = 0; i < n; i++) step(hR / n);
      tm += hR; const dv = curV() - v0;
      if (dv > 0) { dripAcc += dv; if (dripAcc > 0.6) { dripAcc = 0; X.drop([rx, 1.95, 0], Math.max(0.2, rcv.y), etoh ? "#f8fafc" : "#dbeafe"); } }
      const V = totV(); if ((on || vf > 0) && (V - lastPlotV >= 1 || (lastPlotV < 0 && Th > 25))) { if (V - lastPlotV >= 1 || lastPlotV < 0) { lastPlotV = V; X.plot(0, +V.toFixed(1), +Th.toFixed(1)); X.plot(1, +V.toFixed(1), +Tp.toFixed(1)); } }
      scrAcc += dt; if (scrAcc > 0.1) { scrAcc = 0; render(); }
    },
    read: () => [["T толгой", Th.toFixed(1), "°C"], ["T колбо", Tp.toFixed(1), "°C"], ["Нэрмэл", totV().toFixed(1), "мл"], mk() === "sw" ? ["Цахилгаан дамж.", totV() > 0 ? "≈2" : "—", "мкСм/см"] : [`${qname()} (одоогийн)`, curV() > 0.2 ? qty().toFixed(1) : "—", "%"], ["Хугацаа", mmss(tm)]],
    busy: () => on,
    snap: () => ({ nA: +nA.toFixed(4), nB: +nB.toFixed(4), Tp: +Tp.toFixed(2), Th: +Th.toFixed(2), vf: +vf.toFixed(3), on, dA: +dA.toFixed(5), dB: +dB.toFixed(5), tm: Math.round(tm), frs: frs.map((f) => ({ v: +f.v.toFixed(2), a: +f.a.toFixed(5), b: +f.b.toFixed(5), p: +f.p.toFixed(2) })) }),
    load(s) { if (!s) return; ({ nA, nB, Tp, Th, vf, dA, dB, tm } = Object.assign({ nA, nB, Tp, Th, vf, dA, dB, tm }, s)); on = !!s.on; frs = s.frs || []; X.act("heat", { n: on ? "Унтраах" : "Халаах", on }); render(); },
  };
}

/* ---- frac: газрын тосны фракцын нэрэлт ---- */
function distFrac(X) {
  const CR = { lt: { n: "Хөнгөн газрын тос (API 38)", y: [2, 30, 15, 23, 30], c: "#6b4423" }, md: { n: "Дунд газрын тос (API 31)", y: [1.5, 22, 13, 22, 41.5], c: "#3f2a14" }, hv: { n: "Хүнд газрын тос (API 22)", y: [1, 12, 10, 20, 57], c: "#1c1208" } };
  const FR = [["Хий (C₁–C₄)", -40, 40, "#e0f2fe"], ["Бензин (C₅–C₁₀)", 40, 180, "#fef9c3"], ["Керосин (C₁₀–C₁₆)", 180, 250, "#fde047"], ["Дизель (C₁₄–C₂₀)", 250, 350, "#f59e0b"], ["Мазут, үлдэгдэл", 350, 600, "#1c1917"]];
  const cum = () => { const y = CR[X.p.crude].y; let s = 0; return [0].concat(y.map((v) => (s += v))); }; // [0, хий, +бензин, …, 100]
  const TT = [-40, 40, 180, 250, 350, 600];
  const Fof = (T) => interp(TT, cum(), T), Tof = (F) => interp(cum(), TT, F);
  /* ---- 3D ---- */
  const fx0 = -5.1, colX = -2.7;
  X.tag(X.add(X.rbox(1.9, 1.7, 1.7, 0.08, "#57534e", { m: 0.3, r: 0.6 }), fx0, 0, 0), "Хоолойт зуух — түүхий нефтийг 360 °C хүртэл халаана");
  const fireM = dmat(X, "#1c1917", { e: "#f97316", ei: 0 }); X.add(X.box(1.0, 0.55, 0.02, fireM), fx0, 0.35, 0.86);
  X.add(X.cyl(0.18, 0.2, 2.2, "#78716c", { m: 0.4 }), fx0 - 0.5, 1.7, -0.4);
  const sg = X.add(X.box(0.22, 1.1, 0.06, X.glass()), fx0 + 0.6, 0.4, 0.87); sg.renderOrder = 2; const sgl = dmat(X, "#3f2a14"), sgL = X.add(X.box(0.18, 1, 0.04, sgl), fx0 + 0.6, 0.45, 0.87); X.tag(sg, "Түвшний шил — кубд үлдсэн нефть");
  const pnl = X.screen(0.95, 0.42, { px: 220 }); pnl.mesh.position.set(fx0 - 0.25, 1.3, 0.86); X.g.add(pnl.mesh);
  X.add(X.tube([[fx0 + 0.95, 0.8, 0], [colX - 1.0, 0.8, 0.2], [colX - 0.42, 1.0, 0]], 0.07, "#78716c", { m: 0.6 }));
  X.add(X.cyl(0.5, 0.55, 0.45, "#64748b", { m: 0.5 }), colX, 0, 0);
  const col = X.add(X.cyl(0.42, 0.42, 6.0, "#d6d3d1", { m: 0.55, r: 0.35 }), colX, 0.45, 0); X.add(X.sphere(0.42, "#d6d3d1", { m: 0.55, r: 0.35 }), colX, 6.45, 0);
  X.tag(col, "Фракцын нэрэх багана (тавагтай) — дээшлэх тусам хүйтэн");
  for (let i = 0; i < 6; i++) X.add(X.cyl(0.46, 0.46, 0.05, "#57534e", { m: 0.6 }), colX, 1.3 + i * 0.85, 0);
  const DR = [6.55, 5.0, 3.8, 2.6]; // хий, бензин, керосин, дизель — татах өндөр
  const RX = [null, -0.9, 0.6, 2.1], rcv = [];
  DR.forEach((y, i) => { if (i === 0) return; const rx = RX[i]; X.add(X.tube([[colX + 0.42, y, 0], [colX + 1.0, y, 0.15], [rx, 2.75, 0.3], [rx, 2.5, 0.3]], 0.045, "#a8a29e", { m: 0.7 }));
    const v = X.vessel("cyl", { r: 0.4, h: 2.3, color: FR[i][3], level: 0, op: i === 1 ? 0.5 : 0.75, marks: 20, every: 5, markLabels: (k) => k * 20 }); X.add(v.g, rx, 0, 0.3); X.tag(v.g, `${FR[i][0]} — ${FR[i][1]}…${FR[i][2]} °C`); rcv[i] = v;
    const t = X.text(`${FR[i][0].split(" ")[0]}\n${FR[i][1]}–${FR[i][2]} °C`, { w: 0.95, size: 44, color: "#1e293b", bg: "#f8fafc" }); t.position.set(rx, 0.55, 0.72); X.g.add(t); });
  X.add(X.tube([[colX, 6.85, 0], [colX + 0.8, 7.0, -0.6], [3.9, 4.0, -1.3], [4.0, 2.85, -1.3]], 0.045, "#a8a29e", { m: 0.7 }));
  X.add(X.cyl(0.06, 0.06, 2.0, "#64748b", { m: 0.6 }), 4.0, 0, -1.3); const gas = X.add(X.sphere(0.55, "#e2e8f0", { r: 0.3, m: 0.3 }), 4.0, 2.1, -1.3); X.tag(gas, "Хийн хураагуур (C₁–C₄)");
  const lblT = X.label("", [colX, 7.3, 0], { cls: "big" });
  /* ---- төлөв ---- */
  const VF = 1000, SPD = 2; // мл; 1 с = 2 мин
  let Tpot, on, F, tm, scrAcc, dripAcc, lastF, done;
  const Ttop = () => F > 0.05 ? Tof(F) : Math.min(Tpot, 25);
  const Vfr = (i) => { const c = cum(); return VF * (clamp(F, c[i], c[i + 1]) - c[i]) / 100; };
  const cur = () => { const T = Ttop(); return FR.findIndex(([, a, b]) => T >= a && T < b); };
  function render() {
    for (let i = 1; i < 4; i++) rcv[i].setLevel(clamp(Vfr(i) / 400, 0, 1));
    const g = clamp(Vfr(0) / 30, 0, 1), s = 0.35 + 0.65 * g; gas.scale.set(s, s, s);
    sgL.scale.y = clamp(1 - F / 100, 0.02, 1); sgL.position.y = 0.45; sgl.setHex(CR[X.p.crude].c);
    fireM.glow("#f97316", on ? 1.2 + 0.4 * Math.sin(tm * 0.2) : 0.05 * clamp((Tpot - 20) / 300, 0, 1));
    pnl.set([`Зуух ${Tpot.toFixed(0)} °C`, `Орой ${Ttop().toFixed(0)} °C`]); lblT.set(`Оройн T = ${Ttop().toFixed(0)} °C`);
  }
  function summary() { const out = FR.map(([n, a, b], i) => { const v = i < 4 ? Vfr(i) : VF - Vfr(0) - Vfr(1) - Vfr(2) - Vfr(3); return { n, a, b, v, p: v / VF * 100 }; }); return out; }
  function conclude() {
    const s = summary(), wh = s[1].p + s[2].p + s[3].p;
    return `${CR[X.p.crude].n}: ${s.map((q) => `${q.n.split(" (")[0]} <b>${q.p.toFixed(1)}%</b>`).join(", ")}. «Цагаан» бүтээгдэхүүн (бензин + керосин + дизель) = <b>${wh.toFixed(1)}%</b> — ${wh > 60 ? "хөнгөн тос, хөнгөн фракцын гарц өндөр" : wh > 50 ? "дунд зэргийн тос" : "хүнд тос: үлдэгдэл их, крекинг/вакуум нэрэлт шаардлагатай"}.${done ? "" : " (Нэрэлт дуусаагүй — 360 °C хүрэх хүртэл үргэлжлүүл.)"}`;
  }
  return {
    title: "Газрын тосны фракцын нэрэлт (ИБЦ муруй)",
    goal: "Түүхий нефтийг халааж буцлах температурын хүрээгээр хий, бензин, керосин, дизель, үлдэгдэл фракцад ялгаж, жинхэнэ буцлах цэгийн (ИБЦ) муруй байгуулан фракц бүрийн гарцыг тодорхойлох.",
    kit: ["Түүхий нефть 1 л", "Зуух (360 °C хүртэл)", "Тавагтай фракцын багана", "Хөргөгч, хүлээн авагчууд", "Хийн хураагуур", "Термопар (зуух, баганын орой)"],
    theory: "<p>Нефть — олон мянган нүүрсустөрөгчийн хольц. Фракцын баганад уур дээшилж, таваг бүр дээр конденсацлах–ууршихыг давтана: <b>баганын орой хүйтэн</b> (хөнгөн бүрэлдэхүүн), ёроол халуун (хүнд).</p><p>Фракцууд (атмосферын даралтад): хий &lt; 40 °C (C₁–C₄), бензин 40–180 °C (C₅–C₁₀), керосин 180–250 °C, дизель 250–350 °C, &gt; 350 °C — мазут (үлдэгдэл; 360 °C-ээс дээш халаахад крекинг эхэлдэг тул вакуумд нэрнэ).</p><p><b>Гарц, % = V<sub>фракц</sub>/V<sub>түүхий</sub>·100</b>. ИБЦ муруй: нэрэгдсэн хувь – оройн температур. API зэрэг өндөр (хөнгөн) тос хөнгөн фракц ихтэй.</p>",
    safety: "Нефтийн уур шатамхай, хортой — татах систем, галын хор бэлэн байлгана. 360 °C-ээс дээш халаахгүй (крекинг, кокс). Халуун үлдэгдлийг хөргөсний дараа юүлнэ.",
    steps: ["Кубд 1 л түүхий нефть хийж, хөргөгчийн усыг нээнэ (бэлэн)", "Тосны төрөл, халаалтын хурдыг сонгоно", "Зуухыг асааж халаана («Халаах»)", "Оройн температур хүрээ давахад фракц хүлээн авагч солигдоно (автомат)", "ИБЦ муруйг ажиглаж, фракц бүрийн эзэлхүүнийг бүртгэнэ", "360 °C хүрэхэд зогсоож, гарцыг дүгнэнэ"],
    params: [{ k: "crude", n: "Түүхий нефть", opts: Object.entries(CR).map(([k, v]) => [k, v.n]), v: "lt" }, { k: "ramp", n: "Халаалтын хурд", u: "°C/мин", min: 2, max: 10, step: 1, v: 5 }],
    actions: [{ k: "heat", n: "Халаах", pri: true, icon: "fire" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Нэрэгдсэн хэсэг, % (эзэлхүүн)", y: "Оройн T, °C", xr: [0, 100], yr: [0, 400], lines: [{ y: 40, n: "хий/бензин", c: "#0ea5e9" }, { y: 180, n: "бензин/керосин", c: "#ca8a04" }, { y: 250, n: "керосин/дизель", c: "#ea580c" }, { y: 350, n: "дизель/мазут", c: "#57534e" }] },
    cols: ["Фракц", "T хүрээ, °C", "V, мл", "Гарц, %"],
    view: { pos: [0.4, 5.4, 15.8], target: [-0.5, 3.0, 0] },
    reset() { Tpot = 20; on = false; F = 0; tm = 0; scrAcc = 0; dripAcc = 0; lastF = -1; done = false; X.plotClear(); X.result(null); X.step(0); render(); X.act("heat", { n: "Халаах", on: false }); },
    onParam(k) { if (k === "crude") { this.reset(); } X.step(1); },
    onAction(k) {
      if (k === "heat") { if (done) return X.note("Нэрэлт дууссан — «Эхнээс» дарж шинээр эхлүүлнэ"); on = !on; X.act("heat", { n: on ? "Зогсоох" : "Халаах", on }); if (on) X.step(2); }
      else if (k === "rec") {
        if (F < 0.5) return X.note("Нэрэгдсэн фракц алга — халаана уу", true);
        if (done || !on) summary().forEach((q) => X.row([q.n, `${q.a < 0 ? "<" + q.b : q.a >= 350 ? ">" + q.a : q.a + "–" + q.b}`, +q.v.toFixed(0), +q.p.toFixed(1)]));
        else { const i = cur(), q = summary()[Math.max(0, i)]; X.row([q.n + " (явц)", `${q.a}–${q.b}`, +q.v.toFixed(0), +q.p.toFixed(1)]); }
        X.step(4); X.result(conclude()); X.sync();
      }
    },
    tick(dt) {
      const h = dt * SPD; tm += h * 60;
      if (on) { Tpot = Math.min(360, Tpot + X.p.ramp * h); if (Tpot >= 360 && !done) { done = true; on = false; X.act("heat", { n: "Дууссан", on: false }); X.step(5); X.note("360 °C хүрлээ — нэрэлт дууслаа (үлдэгдэл кубд)"); X.result(conclude()); X.sync(); } }
      else Tpot += (20 - Tpot) * (1 - Math.exp(-h * 0.02));
      const Fn = Math.max(F, Fof(Tpot - 25)); if (Fn > F) { const i0 = cur(); F = Fn; const i1 = cur(); if (i1 !== i0 && i1 > 0) { X.step(3); X.note(`Оройн T ${FR[i1][1]} °C давлаа → ${FR[i1][0]}`); }
        dripAcc += dt; if (dripAcc > 0.25 && i1 >= 1 && i1 <= 3) { dripAcc = 0; X.drop([RX[i1], 2.45, 0.3], Math.max(0.2, rcv[i1].y), FR[i1][3]); } }
      if (F - lastF >= 1 && F > 0.2) { lastF = F; X.plot(0, +F.toFixed(1), +Ttop().toFixed(1)); }
      scrAcc += dt; if (scrAcc > 0.1) { scrAcc = 0; render(); }
    },
    read: () => [["Зуух", Tpot.toFixed(0), "°C"], ["Оройн T", Ttop().toFixed(0), "°C"], ["Нэрэгдсэн", F.toFixed(1), "%"], ["Одоогийн фракц", F > 0.05 ? FR[Math.max(0, cur())][0].split(" (")[0] : "—"]],
    busy: () => on,
    snap: () => ({ Tpot: +Tpot.toFixed(2), F: +F.toFixed(3), on, done }),
    load(s) { if (!s) return; Tpot = s.Tpot ?? Tpot; F = s.F ?? F; on = !!s.on; done = !!s.done; X.act("heat", { n: done ? "Дууссан" : on ? "Зогсоох" : "Халаах", on }); render(); },
  };
}

L.sim("dist", (X, mode, sub) => mode === "frac" ? distFrac(X) : distSimple(X, sub === "etoh"));

/* ======================= elec — электрохими ======================= */
/* ---- cv: циклийн вольтамметр ---- */
function elecCV(X) {
  const fF = FAR / (RG * 298.15), E0 = 0.22, Ei = -0.1, El = 0.6, dE = 0.0025, NP = Math.round(2 * (El - Ei) / dE), D = 6.7e-6, Ru = 80, Cdl = 20e-6;
  const EL = { gc: ["Шилэн нүүрстөрөгч (Ø 3 мм)", 0.0707, "#111827"], pt: ["Платин (Ø 2 мм)", 0.0314, "#d4d4d8"], au: ["Алт (Ø 1.6 мм)", 0.0201, "#eab308"] };
  const W = [1]; for (let j = 1; j <= NP + 2; j++) W.push(W[j - 1] * (j - 1.5) / j); // Грюнвальд–Летников жин (q = ½)
  /* ---- 3D ---- */
  const cx = -3.3, st = X.hotplate({ color: "#f8fafc" }); X.add(st.g, cx, 0, 0); X.tag(st.g, "Соронзон хутгагч — скануудын хооронд уусмалыг хутгана");
  const cell = X.vessel("beaker", { r: 0.55, h: 1.2, color: "#fef3c7", level: 0.72, op: 0.35 }); X.add(cell.g, cx, 0.68, 0); X.tag(cell.g, "Электрохимийн эс: 5 мМ K₄[Fe(CN)₆] + 0.1 М KCl");
  X.add(X.cyl(0.6, 0.6, 0.1, "#e2e8f0", { r: 0.5 }), cx, 1.86, 0);
  const bar = X.add(X.cyl(0.04, 0.04, 0.34, "#ffffff"), cx, 0.76, 0); bar.rotation.z = Math.PI / 2;
  const weM = dmat(X, "#111827", { r: 0.4 }), we = X.add(X.cyl(0.07, 0.07, 1.9, weM), cx - 0.12, 0.95, 0.08); X.tag(we, "Ажлын электрод (WE)");
  const glowM = new X.T.MeshBasicMaterial({ color: X.col("#facc15"), transparent: true, opacity: 0, depthWrite: false }), glow = X.add(X.sphere(0.13, glowM, { seg: 14 }), cx - 0.12, 0.96, 0.08);
  X.add(X.cyl(0.06, 0.06, 1.8, X.glass()), cx + 0.2, 1.05, -0.15).renderOrder = 2; X.add(X.cyl(0.013, 0.013, 1.6, "#e5e7eb", { m: 0.9 }), cx + 0.2, 1.15, -0.15); X.add(X.cyl(0.05, 0.05, 0.06, "#f5f5f4"), cx + 0.2, 1.02, -0.15); X.add(X.cyl(0.07, 0.07, 0.15, "#1f2937"), cx + 0.2, 2.85, -0.15);
  X.tag(X.add(X.cyl(0.012, 0.012, 1.85, "#e5e7eb", { m: 1, r: 0.15 }), cx + 0.15, 1.0, 0.25), "Туслах электрод (CE) — Pt утас");
  addMesh(X, new X.T.TorusGeometry(0.06, 0.01, 6, 20), X.mat("#e5e7eb", { m: 1, r: 0.15 }), cx + 0.15, 1.02, 0.25).rotation.x = Math.PI / 2;
  const ps = X.device({ w: 2.4, h: 1.3, d: 1.8, label: "Потенциостат", screen: { w: 1.7, h: 0.5, y: 0.92 }, knobs: [[-0.85, 0.35], [0.85, 0.35]] }); X.add(ps.g, -0.6, 0, -0.3); X.tag(ps.g, "Потенциостат — E-г шугаман скан хийж, гүйдлийг хэмжинэ");
  const jx = [-0.95, -0.7, -0.45], jc = ["#16a34a", "#f8fafc", "#dc2626"]; jx.forEach((x, i) => X.add(X.cyl(0.05, 0.05, 0.08, jc[i]), x, 0.32, 0.62).rotation.x = Math.PI / 2);
  X.wire([cx - 0.12, 2.85, 0.08], [jx[0], 0.32, 0.66], "#16a34a", { sag: 0.15 }); X.wire([cx + 0.2, 2.95, -0.15], [jx[1], 0.32, 0.66], "#e5e7eb", { sag: 0.2 }); X.wire([cx + 0.15, 2.85, 0.25], [jx[2], 0.32, 0.66], "#dc2626", { sag: 0.25 });
  const m = mon(X, 2.6, -0.4, { w: 4.4, h: 2.8, tag: "Компьютер — вольтамперограмм" });
  X.label("WE", [cx - 0.12, 3.05, 0.08]); X.label("RE Ag/AgCl", [cx + 0.2, 3.15, -0.15]); X.label("CE Pt", [cx + 0.15, 3.0, 0.3]);
  /* ---- загвар ---- */
  let sc = null, runs = [], rsd = [], last = null, acc = 0, scrAcc = 0;
  const A = () => EL[X.p.el][1], Cs = () => X.p.c * 1e-6; // моль/см³
  function newScan() { const v = X.p.v / 1000; sc = { v, A: A(), C: Cs(), h: dE / v, k: 0, m: [], i: [], pts: [], sp: Math.max(1, (2 * (El - Ei) / v) / 7), t: 0, done: false }; }
  const Eof = (k) => k <= NP / 2 ? Ei + k * dE : El - (k - NP / 2) * dE;
  function calc(k) {
    const s = sc, E = Eof(k), ip = k ? s.i[k - 1] : 0, Ee = E - ip * Ru, th = Math.exp(fF * (Ee - E0));
    s.m[k] = FAR * s.A * Math.sqrt(D) * s.C * th / (1 + th);
    let g = 0; for (let j = 0; j <= k; j++) g += W[j] * s.m[k - j];
    const ic = Cdl * s.A * s.v * (k <= NP / 2 ? 1 : -1);
    s.i[k] = g / Math.sqrt(s.h) + ic + X.noise(4e-8);
    return [E, s.i[k] * 1e6];
  }
  function analyze(s) {
    const fw = s.pts.slice(0, NP / 2 + 1), rv = s.pts.slice(NP / 2);
    const pa = fw.reduce((a, b) => (b[1] > a[1] ? b : a)), pc = rv.reduce((a, b) => (b[1] < a[1] ? b : a)), isp = fw[fw.length - 1][1];
    const ratio = -pc[1] / pa[1] + 0.485 * isp / pa[1] + 0.086; // Никольсоны эмпирик томьёо
    return { v: s.v * 1000, Epa: pa[0], Epc: pc[0], ipa: pa[1], ipc: ratio * pa[1], dEp: (pa[0] - pc[0]) * 1000, E12: (pa[0] + pc[0]) / 2 };
  }
  function cfg() { X.chartCfg({ series: runs.map((r) => ({ n: `${r.v.toFixed(0)} мВ/с` })) }); runs.forEach((r, i) => X.plotSet(i, r.pts)); }
  function drawMon() {
    const c = m.ctx; m.head("Циклийн вольтамперограмм — Fe(CN)₆³⁻/⁴⁻", sc ? (sc.done ? "скан дууссан" : `E = ${Eof(sc.k).toFixed(3)} В`) : "Бэлэн");
    const pal = ["#64748b", "#a78bfa", "#f472b6", "#fbbf24", "#38bdf8"], ser = runs.map((r, i) => ({ pts: r.pts, c: i === runs.length - 1 ? "#38bdf8" : pal[i % 5], w: i === runs.length - 1 ? 3 : 2 }));
    const ym = Math.max(5, ...runs.flatMap((r) => r.pts.map((p) => Math.abs(p[1]))));
    const w1 = m.W * 0.66; pane(c, 0, 46, w1, m.H - 46, { xr: [-0.1, 0.6], yr: [-ym * 1.1, ym * 1.15], xl: "E, В (Ag/AgCl)", yl: "i, мкА", series: ser, vl: [{ x: E0, c: "#475569", t: "E°′" }] });
    const pts = rsd.map(([s, i]) => [s, i]), f = pts.length >= 2 ? X.linfit(pts) : null, xm = Math.max(0.75, ...pts.map((p) => p[0] * 1.15)), yM = Math.max(10, ...pts.map((p) => p[1] * 1.2));
    pane(c, w1, 46, m.W - w1, m.H - 46, { title: "Рэндлс–Шевчик", xr: [0, xm], yr: [0, yM], xl: "√v, (В/с)^½", yl: "i_pa, мкА", nx: 3, series: [{ pts, c: "#f472b6", dots: true }].concat(f ? [{ pts: [[0, f.b], [xm, f.a * xm + f.b]], c: "#e2e8f0", w: 2, dash: [8, 6] }] : []) });
    m.refresh();
  }
  return {
    title: "Циклийн вольтамметр: ферроцианидын исэлдэх-ангижрах оргил",
    goal: "Fe(CN)₆⁴⁻/³⁻ хосын вольтамперограммаас оргилын потенциал, гүйдлийг хэмжиж E½, ΔEp-г тодорхойлох; скан хурдаар Рэндлс–Шевчикийн i_p ∝ √v хамаарлыг шалгаж диффузын коэффициентийг тооцоолох.",
    kit: ["Потенциостат", "Ажлын электрод (шилэн нүүрстөрөгч Ø 3 мм)", "Жишиг электрод Ag/AgCl (3 М KCl)", "Туслах электрод (Pt утас)", "5 мМ K₄[Fe(CN)₆] + 0.1 М KCl", "Хөнгөн цагааны исэл (өнгөлгөө)"],
    theory: "<p>Потенциалыг шугаман өөрчилж (E₁ → E₂ → E₁) гүйдлийг бүртгэнэ. Шууд скан: Fe(CN)₆⁴⁻ → Fe(CN)₆³⁻ + e⁻ (анодын оргил), буцах скан: ангижрал (катодын оргил).</p><p>Урвуу системд: <b>E½ = (E<sub>pa</sub> + E<sub>pc</sub>)/2 ≈ E°′</b> (≈ 0.22 В Ag/AgCl-ийн эсрэг), <b>ΔE<sub>p</sub> ≈ 59/n мВ</b> (уусмалын эсэргүүцэл, кинетикийн улмаас бага зэрэг их), i<sub>pa</sub>/i<sub>pc</sub> ≈ 1.</p><p><b>Рэндлс–Шевчик</b>: i<sub>p</sub> = 2.69·10⁵·n<sup>3/2</sup>·A·D<sup>1/2</sup>·C·v<sup>1/2</sup> (А, см², см²/с, моль/см³, В/с) — i<sub>p</sub> ∝ √v бол процесс диффузоор хязгаарлагдана. Налалтаас D-г олно.</p>",
    safety: "Цианидын комплекс тогтвортой боловч хүчилтэй холихгүй (HCN ялгарна). Электродыг өнгөлсний дараа усаар зайлна. Хаягдлыг тусгай саванд.",
    steps: ["Ажлын электродыг өнгөлж, гурван электродыг эсэд суулгана (бэлэн)", "Скан хурд, концентрацыг тохируулна", "Сканыг эхлүүлж вольтамперограмм авна («Скан»)", "Оргилын E, i-г бүртгэнэ («Бүртгэх»)", "Өөр 3+ скан хурдаар давтана", "i_p – √v графикаас D, E½-ийг дүгнэнэ"],
    params: [{ k: "v", n: "Скан хурд", u: "мВ/с", min: 10, max: 500, step: 10, v: 100 }, { k: "c", n: "K₄[Fe(CN)₆]-ийн концентрац", u: "мМ", min: 1, max: 10, step: 0.5, v: 5 }, { k: "el", n: "Ажлын электрод", opts: Object.entries(EL).map(([k, v]) => [k, v[0]]), v: "gc" }],
    actions: [{ k: "scan", n: "Скан", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "E, В (Ag/AgCl)", y: "i, мкА", xr: [-0.1, 0.6], series: [{ n: "" }] },
    cols: ["v, мВ/с", "√v, (В/с)^½", "E_pa, В", "E_pc, В", "ΔE_p, мВ", "i_pa, мкА", "i_pc, мкА"],
    view: { pos: [0.0, 4.2, 12.8], target: [-0.8, 1.6, 0] },
    reset() { sc = null; runs = []; rsd = []; last = null; X.plotClear(); X.chartCfg({ series: [{ n: "" }] }); X.result(null); X.step(0); drawMon(); ps.scr.set(["E = −0.100 В", "i = 0.00 мкА"]); },
    onParam(k) { if (k === "el") weM.setHex(EL[X.p.el][2]); X.step(1); if (sc && !sc.done) X.note("Тохиргоо дараагийн сканд хэрэглэгдэнэ"); },
    onAction(k) {
      if (k === "scan") { if (sc && !sc.done) return X.note("Скан явагдаж байна…"); newScan(); runs.push({ v: X.p.v, pts: sc.pts }); if (runs.length > 5) runs.shift(); cfg(); X.step(2); }
      else if (k === "rec") {
        if (!last) return X.note("Эхлээд скан хийнэ үү", true);
        const a = last; X.row([a.v, +Math.sqrt(a.v / 1000).toFixed(4), +a.Epa.toFixed(3), +a.Epc.toFixed(3), +a.dEp.toFixed(0), +a.ipa.toFixed(2), +a.ipc.toFixed(2)]); X.step(3);
        const sv = Math.sqrt(a.v / 1000); if (!rsd.some(([s]) => Math.abs(s - sv) < 1e-6)) rsd.push([+sv.toFixed(4), +a.ipa.toFixed(3)]);
        let res = `E½ = <b>${a.E12.toFixed(3)} В</b>, ΔE<sub>p</sub> = <b>${a.dEp.toFixed(0)} мВ</b> (онол 59 мВ; уусмалын эсэргүүцлээс их), i<sub>pa</sub>/i<sub>pc</sub> = ${(a.ipa / a.ipc).toFixed(2)}.`;
        if (rsd.length >= 3) { const f = X.linfit(rsd), Dx = (f.a * 1e-6 / (2.69e5 * A() * Cs())) ** 2; X.step(4); X.step(5); res += ` i<sub>pa</sub> – √v: налалт ${f.a.toFixed(1)} мкА/(В/с)^½, R² = ${f.r2.toFixed(4)} → диффузоор хязгаарлагдсан; <b>D = ${(Dx * 1e6).toFixed(2)}·10⁻⁶ см²/с</b> (лит. 6.5–7.0·10⁻⁶).`; }
        else res += ` Рэндлс–Шевчикийн шалгалтад дор хаяж 3 өөр скан хурдаар бүртгэнэ үү (одоо ${rsd.length}).`;
        X.result(res); drawMon(); X.sync();
      }
    },
    tick(dt) {
      if (sc && !sc.done) {
        sc.t += dt * sc.sp; const kt = Math.min(NP, Math.floor(sc.t / sc.h)), si = runs.length - 1;
        while (sc.k <= kt) { const [E, i] = calc(sc.k); const p = [+E.toFixed(4), +i.toFixed(3)]; sc.pts.push(p); X.plot(si, p[0], p[1]); sc.k++; }
        if (sc.k > NP) { sc.done = true; last = analyze(sc); X.note(`Скан дууслаа: E_pa = ${last.Epa.toFixed(3)} В, i_pa = ${last.ipa.toFixed(1)} мкА`); drawMon(); X.sync(); }
      } else bar.rotation.y += dt * 12;
      scrAcc += dt; if (scrAcc > 0.1) { scrAcc = 0; const k = sc ? Math.min(sc.k, NP) : 0, i = sc && sc.i.length ? sc.i[sc.i.length - 1] * 1e6 : 0, E = sc ? Eof(Math.max(0, k - 1)) : Ei;
        ps.scr.set([`E = ${E.toFixed(3)} В`, `i = ${i.toFixed(2)} мкА`]); const th = Math.exp(fF * (E - E0)); glowM.opacity = sc && !sc.done ? 0.5 * th / (1 + th) : 0; if (sc && !sc.done) drawMon(); }
    },
    read: () => { const i = sc && sc.i.length ? sc.i[sc.i.length - 1] * 1e6 : 0; return [["E", sc ? Eof(Math.max(0, Math.min(sc.k, NP) - 1)).toFixed(3) : Ei.toFixed(3), "В"], ["i", i.toFixed(2), "мкА"], ["i_pa", last ? last.ipa.toFixed(1) : "—", "мкА"], ["ΔE_p", last ? last.dEp.toFixed(0) : "—", "мВ"], ["i_p (онол)", (2.69e5 * A() * Math.sqrt(D) * Cs() * Math.sqrt(X.p.v / 1000) * 1e6).toFixed(1), "мкА"]]; },
    busy: () => !!sc && !sc.done,
    snap: () => ({ s: sc ? { v: sc.v, k: sc.k, d: sc.done } : null }),
    load(s) { if (!s?.s) return; if (!sc || sc.k > s.s.k + 5) { newScan(); runs.push({ v: X.p.v, pts: sc.pts }); if (runs.length > 5) runs.shift(); cfg(); } sc.t = Math.max(sc.t, s.s.k * sc.h); },
  };
}

/* ---- h2o: Хофманы аппарат ---- */
function elecH2O(X) {
  const EZ = { na: ["Na₂SO₄ 0.5 М", 9], h2: ["H₂SO₄ 0.5 М", 3.5], oh: ["NaOH 1 М", 4.5], dw: ["Нэрмэл ус", 6e4] };
  const Vm = RG * 293.15 / (101325 - 2339) * 1e6, CAP = 50, SPD = 30; // мл/моль (20 °C, усны уурын даралтыг хассан)
  /* ---- 3D ---- */
  const hx = -2.4, xs = [hx - 0.6, hx + 0.6], y0 = 0.95, yT = 4.85, gH = 3.6; // зүүн — анод (O₂), баруун — катод (H₂)
  X.add(X.rbox(2.8, 0.15, 1.4, 0.05, "#2b3340", { r: 0.4 }), hx, 0, -0.2); X.add(X.cyl(0.06, 0.06, 6.2, "#c7ccd4", { m: 0.85, r: 0.25 }), hx, 0.1, -0.7);
  [1.6, 4.2].forEach((y) => { X.add(X.box(0.2, 0.2, 0.2, "#374151", { m: 0.5 }), hx, y, -0.7); X.add(X.tube([[hx, y + 0.1, -0.7], [hx, y + 0.1, -0.1]], 0.03, "#c7ccd4", { m: 0.85 })); X.add(X.tube([[xs[0], y + 0.1, -0.05], [xs[1], y + 0.1, -0.05]], 0.03, "#c7ccd4", { m: 0.85 })); });
  const eM = dmat(X, "#dbeafe", { op: 0.45 }), liq = [], bub = [];
  xs.forEach((x, i) => {
    X.tag(X.add(X.cyl(0.17, 0.17, yT - y0 + 0.15, X.glass(), { open: true }), x, y0 - 0.05, 0), i ? "Катодын хоолой — H₂ (50 мл хуваарьтай)" : "Анодын хоолой — O₂ (50 мл хуваарьтай)").renderOrder = 2;
    X.add(gradMesh(X, 0.176, gH, 50, { every: 10, lab: (k) => 50 - k }), x, yT - gH, 0);
    X.add(X.cyl(0.05, 0.05, 0.2, X.glass()), x, yT + 0.1, 0).renderOrder = 2; X.add(X.box(0.32, 0.06, 0.06, "#1f2937"), x, yT + 0.14, 0);
    const l = X.add(X.cyl(0.155, 0.155, 1, eM), x, y0, 0); liq.push(l);
    X.add(X.box(0.12, 0.32, 0.02, "#e5e7eb", { m: 1, r: 0.15 }), x, y0 + 0.08, 0); X.add(X.cyl(0.13, 0.11, 0.2, "#111827"), x, y0 - 0.2, 0);
    bub.push(X.bubbles({ x, z: 0, r: 0.07, y0: y0 + 0.25, y1: () => l.position.y + l.scale.y, size: i ? 0.022 : 0.026, n: 40, speed: 1.3 }));
  });
  const cn = X.add(X.cyl(0.08, 0.08, 1.2, X.glass()), xs[1], y0 - 0.02, 0); cn.rotation.z = Math.PI / 2; cn.renderOrder = 2;
  X.add(X.cyl(0.07, 0.07, 1.2, eM), xs[1], y0 - 0.02, 0).rotation.z = Math.PI / 2;
  X.tag(X.add(X.cyl(0.1, 0.1, 4.7, X.glass()), hx, y0 - 0.05, 0), "Төв хоолой — электролитийн нөөц").renderOrder = 2;
  X.add(X.sphere(0.38, X.glass(), { seg: 20 }), hx, 5.95, 0).renderOrder = 2;
  const res = X.add(X.cyl(0.085, 0.085, 1, eM), hx, y0, 0);
  const ps = X.device({ w: 2.4, h: 1.4, d: 1.6, label: "Тогтмол гүйдлийн тэжээл", screen: { w: 1.8, h: 0.52, y: 1.0 }, knobs: [[-0.8, 0.35], [0.8, 0.35]] }); X.add(ps.g, 1.0, 0, 0.3);
  X.tag(ps.g, "Тогтмол гүйдлийн тэжээл (CC/CV, 30 В хүртэл)", () => act("pow"));
  X.add(X.cyl(0.06, 0.06, 0.1, "#dc2626"), 0.75, 0.35, 1.12).rotation.x = Math.PI / 2; X.add(X.cyl(0.06, 0.06, 0.1, "#111827"), 1.25, 0.35, 1.12).rotation.x = Math.PI / 2;
  X.wire([xs[0], y0 - 0.3, 0], [0.75, 0.35, 1.16], "#dc2626", { sag: 0.4, dz: 0.5 }); X.wire([xs[1], y0 - 0.3, 0], [1.25, 0.35, 1.16], "#111827", { sag: 0.5, dz: 0.6 });
  const lO = X.label("", [xs[0], yT + 0.55, 0]), lH = X.label("", [xs[1], yT + 0.55, 0]);
  /* ---- төлөв ---- */
  let on = false, Q = 0, tm = 0, VH = 0, VO = 0, I = 0, U = 0, scrAcc = 0, lastPlot = -1, act;
  const elec = () => { const R = EZ[X.p.el][1], U0 = 1.23 + 0.3 + 0.12 * Math.log10(1 + X.p.I / 0.05), Im = Math.max(0, (30 - U0) / R), Ii = Math.min(X.p.I, Im); return [Ii, U0 + Ii * R]; };
  const etaO = () => 0.975 - 0.07 * Math.exp(-Q / 250);
  function render() {
    const hH = VH / CAP * gH, hO = VO / CAP * gH;
    liq[0].scale.y = Math.max(0.01, yT - hO - y0); liq[1].scale.y = Math.max(0.01, yT - hH - y0); res.scale.y = Math.min(5.5, (yT - y0) * 0.97 + (VH + VO) / CAP * 0.55);
    bub[0].set(on ? clamp(I, 0.1, 1) * 0.5 : 0); bub[1].set(on ? clamp(I, 0.1, 1) : 0);
    ps.scr.set(on ? [`U ${U.toFixed(2)} В`, `I ${I.toFixed(3)} А`] : ["ГАРАЛТ ХААЛТТАЙ", `I уст ${(+X.p.I).toFixed(2)} А`]);
    lO.set(`O₂ ${VO.toFixed(1)} мл`); lH.set(`H₂ ${VH.toFixed(1)} мл`);
  }
  function conclude() {
    if (Q < 30) return null; const nH = Q / (2 * FAR), Vth = nH * Vm, fe = VH / Vth, eE = 1.48 * fe / (U || 1.48) * 100, Fx = Q * Vm / (2 * VH);
    return `Q = I·t = <b>${Q.toFixed(0)} Кл</b> → онолоор V(H₂) = Q·V<sub>m</sub>/(2F) = ${Vth.toFixed(1)} мл; хэмжсэн <b>${VH.toFixed(1)} мл</b> → Фарадейн үр ашиг <b>${(fe * 100).toFixed(1)}%</b>. H₂ : O₂ = <b>${(VH / Math.max(0.01, VO)).toFixed(2)}</b> (онол 2.00; O₂ усанд илүү уусдаг тул бага зэрэг их). F (туршилтаар) = ${(Fx / 1000).toFixed(1)}·10³ Кл/моль. Эрчим хүчний үр ашиг (HHV) = 1.48·η<sub>F</sub>/U = <b>${eE.toFixed(0)}%</b> (U = ${U.toFixed(2)} В).`;
  }
  act = (k) => {
    if (k === "pow") { if (!on && VH >= CAP - 0.5) return X.note("H₂ хоолой дүүрсэн — «Хий гаргах» дарна уу", true); on = !on; X.act("pow", { n: on ? "Тэжээл унтраах" : "Тэжээл асаах", on }); if (on) { X.step(1); if (EZ[X.p.el][1] > 100) X.note("Нэрмэл ус гүйдэл бараг дамжуулахгүй — электролит хэрэгтэй", true); } }
    else if (k === "vent") { if (VH < 1) return X.note("Хоолойд хий бараг алга"); X.note(`H₂ (${VH.toFixed(0)} мл): асаасан шүдэнз дөхүүлэхэд «пах» дуу. O₂ (${VO.toFixed(0)} мл): цог бүхий хэлтэрхий дүрэлзэн асна.`); VH = VO = 0; Q = 0; tm = 0; lastPlot = -1; X.plotClear(); X.step(4); render(); }
    else if (k === "rec") { X.row([+(tm / 60).toFixed(2), +Q.toFixed(1), +VH.toFixed(2), +VO.toFixed(2), VO > 0.05 ? +(VH / VO).toFixed(3) : "—", +U.toFixed(2)]); X.step(3); const r = conclude(); if (r) { X.result(r); X.step(5); } X.sync(); }
  };
  return {
    title: "Усны электролиз: Хофманы аппарат, Фарадейн хууль",
    goal: "Усыг электролизоор задалж катод дээр H₂, анод дээр O₂-ийг цуглуулах; эзэлхүүний 2 : 1 харьцааг шалгаж, Фарадейн хуулиар онолын эзэлхүүнтэй харьцуулан гүйдлийн ба эрчим хүчний үр ашгийг тооцоолох.",
    kit: ["Хофманы аппарат (50 мл хоолой ×2)", "Pt электрод", "Тогтмол гүйдлийн тэжээл (0–30 В, 0–1 А)", "Электролит: Na₂SO₄, H₂SO₄ эсвэл NaOH", "Секундомер", "Шүдэнз, модны хэлтэрхий"],
    theory: "<p>Катод (−): 4H₂O + 4e⁻ → 2H₂ + 4OH⁻; анод (+): 2H₂O → O₂ + 4H⁺ + 4e⁻. Нийт: 2H₂O → 2H₂ + O₂ — <b>V(H₂) : V(O₂) = 2 : 1</b>.</p><p><b>Фарадейн хууль</b>: n = Q/(zF), Q = I·t, F = 96 485 Кл/моль; H₂-д z = 2, O₂-д z = 4. Эзэлхүүн V = n·RT/(p − p<sub>H₂O</sub>) (20 °C-д ≈ 24.6 л/моль).</p><p>Онолын задралын хүчдэл 1.23 В, хэт хүчдэл ба эсэргүүцлийн улмаас U ≈ 2–8 В. Эрчим хүчний үр ашиг η = 1.48 В·η<sub>F</sub>/U (дулааны HHV-ээр).</p>",
    safety: "H₂ + O₂ хольц тэсрэмтгий — хийг галаас хол, бага хэмжээгээр шалгана. H₂SO₄, NaOH түлэгдэл үүсгэнэ — нүдний шил, бээлий. Тэжээлийг унтраасны дараа электрод холбоно.",
    steps: ["Аппаратыг электролитээр дүүргэж, хоолойн цоргыг хаана (бэлэн)", "Тэжээлийг асааж гүйдлийг тохируулна", "Бөмбөлөг ялгарч, хий хоолойд цуглахыг ажиглана", "Хугацаа, эзэлхүүнийг тогтмол бүртгэнэ («Бүртгэх»)", "Хийг гаргаж шалгана (H₂ — «пах», O₂ — дүрэлзэнэ)", "Фарадейн хуулиар үр ашгийг тооцоолно"],
    params: [{ k: "I", n: "Гүйдэл", u: "А", min: 0.1, max: 1, step: 0.05, v: 0.5 }, { k: "el", n: "Электролит", opts: Object.entries(EZ).map(([k, v]) => [k, v[0]]), v: "na" }],
    actions: [{ k: "pow", n: "Тэжээл асаах", pri: true, icon: "bolt" }, { k: "vent", n: "Хий гаргах, шалгах", icon: "fire" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, мин", y: "V, мл", type: "both", fit: true, series: [{ n: "H₂", c: "#2563eb" }, { n: "O₂", c: "#e11d48" }] },
    cols: ["t, мин", "Q, Кл", "V(H₂), мл", "V(O₂), мл", "H₂ : O₂", "U, В"],
    view: { pos: [-0.4, 4.4, 12.2], target: [-1.2, 2.7, 0] },
    reset() { on = false; Q = tm = VH = VO = 0; lastPlot = -1; [I, U] = [0, 0]; X.plotClear(); X.result(null); X.step(0); X.act("pow", { n: "Тэжээл асаах", on: false }); render(); },
    onParam() { if (on) [I, U] = elec(); },
    onAction: (k) => act(k),
    tick(dt) {
      if (on) { [I, U] = elec(); const h = dt * SPD; tm += h; Q += I * h; const dn = I * h / FAR; VH += dn / 2 * 0.995 * Vm; VO += dn / 4 * etaO() * Vm; X.step(2);
        if (VH >= CAP) { VH = CAP; on = false; X.act("pow", { n: "Тэжээл асаах", on: false }); X.note("H₂ хоолой дүүрлээ — тэжээлийг унтраалаа", true); }
        if (tm - lastPlot >= 15) { lastPlot = tm; X.plot(0, +(tm / 60).toFixed(2), +VH.toFixed(2)); X.plot(1, +(tm / 60).toFixed(2), +VO.toFixed(2)); } } else { I = 0; }
      scrAcc += dt; if (scrAcc > 0.1) { scrAcc = 0; render(); }
    },
    read: () => [["Гүйдэл", I.toFixed(3), "А"], ["Хүчдэл", U.toFixed(2), "В"], ["Q", Q.toFixed(0), "Кл"], ["V(H₂)", VH.toFixed(1), "мл"], ["V(O₂)", VO.toFixed(1), "мл"], ["Хугацаа", mmss(tm)]],
    busy: () => on,
    snap: () => ({ on, Q: +Q.toFixed(2), tm: Math.round(tm), VH: +VH.toFixed(3), VO: +VO.toFixed(3) }),
    load(s) { if (!s) return; on = !!s.on; Q = s.Q || 0; tm = s.tm || 0; VH = s.VH || 0; VO = s.VO || 0; X.act("pow", { n: on ? "Тэжээл унтраах" : "Тэжээл асаах", on }); render(); },
  };
}

/* ---- galv: гальваник (Даниелийн) элемент ---- */
function elecGalv(X) {
  // [E° (В), n, металлын өнгө, ион, уусмалын өнгө]
  const MT = { Zn: [-0.762, 2, "#a1a1aa", "Zn²⁺", "#f1f5f9"], Fe: [-0.447, 2, "#71717a", "Fe²⁺", "#ecfccb"], Ni: [-0.257, 2, "#a8a29e", "Ni²⁺", "#bbf7d0"], Pb: [-0.126, 2, "#52525b", "Pb²⁺", "#f8fafc"], Cu: [0.342, 2, "#b87333", "Cu²⁺", "#60a5fa"], Ag: [0.8, 1, "#e5e7eb", "Ag⁺", "#f8fafc"] };
  const N = 0.05916, Rint = 40, RL = 100, SPD = 120;
  /* ---- 3D ---- */
  const bxL = -2.5, bxR = 0.9, bz = 0.3;
  const bL = X.vessel("beaker", { r: 0.6, h: 1.3, level: 0.75, op: 0.45 }), bR = X.vessel("beaker", { r: 0.6, h: 1.3, level: 0.75, op: 0.5 }); X.add(bL.g, bxL, 0, bz); X.add(bR.g, bxR, 0, bz);
  const mL = dmat(X, "#a1a1aa", { m: 0.8, r: 0.35 }), mR = dmat(X, "#b87333", { m: 0.8, r: 0.35 });
  const sL = X.add(X.box(0.32, 1.7, 0.035, mL), bxL, 0.35, bz), sR = X.add(X.box(0.32, 1.7, 0.035, mR), bxR, 0.35, bz);
  [bxL, bxR].forEach((x) => X.add(X.box(0.14, 0.12, 0.1, "#111827"), x, 1.98, bz));
  const vm = X.device({ w: 2.0, h: 1.3, d: 1.2, label: "Вольтметр", screen: { w: 1.5, h: 0.5, y: 0.9 } }); X.add(vm.g, -0.8, 0, -1.5); X.tag(vm.g, "Дижитал вольтметр (дотоод эсэргүүцэл 10 МОм)");
  X.add(X.cyl(0.05, 0.05, 0.08, "#111827"), -1.05, 0.35, -0.88).rotation.x = Math.PI / 2; X.add(X.cyl(0.05, 0.05, 0.08, "#dc2626"), -0.55, 0.35, -0.88).rotation.x = Math.PI / 2;
  const PL = [[bxL, 2.04, bz], [bxL + 0.25, 2.6, 0], [-1.25, 1.4, -0.82], [-1.05, 0.36, -0.86]], PR2 = [[bxR, 2.04, bz], [bxR - 0.25, 2.6, 0], [-0.35, 1.4, -0.82], [-0.55, 0.36, -0.86]];
  X.add(X.tube(PL, 0.035, "#111827", { r: 0.4 })); X.add(X.tube(PR2, 0.035, "#dc2626", { r: 0.4 }));
  const cL = new X.T.CatmullRomCurve3(PL.map((p) => new X.T.Vector3(...p))), cR = new X.T.CatmullRomCurve3(PR2.map((p) => new X.T.Vector3(...p)).reverse()), tmpV = new X.T.Vector3();
  const elM = X.mat("#38bdf8", { e: "#38bdf8", ei: 2 }), els = []; for (let i = 0; i < 10; i++) { const s = X.sphere(0.035, elM, { seg: 8 }); s.visible = false; X.g.add(s); els.push(s); }
  const brg = new X.T.Group(); X.g.add(brg);
  const bt = X.tube([[bxL + 0.4, 0.55, bz], [bxL + 0.5, 2.0, bz], [(bxL + bxR) / 2, 2.4, bz], [bxR - 0.5, 2.0, bz], [bxR - 0.4, 0.55, bz]], 0.1, X.mat("#f8fafc", { op: 0.75 }), { seg: 40 }); brg.add(bt);
  X.tag(bt, "Давсны гүүр (KNO₃ гель) — дарж оруулах/авах", () => act("bridge"));
  const rs = X.add(X.box(0.6, 0.16, 0.2, "#d6a77a"), -0.8, 0, 1.45); X.tag(rs, "Ачааллын эсэргүүцэл 100 Ом — дарж залгах/салгах", () => act("load"));
  [-0.95, -0.82, -0.69].forEach((x, i) => X.add(X.box(0.04, 0.165, 0.205, ["#7c2d12", "#111827", "#b91c1c"][i]), x, 0, 1.45));
  const ledM = dmat(X, "#14532d", { e: "#22c55e", ei: 0 }); X.add(X.sphere(0.05, ledM), -0.4, 0.12, 1.45);
  X.wire([-1.1, 0.08, 1.45], [-1.05, 0.36, -0.86], "#111827", { sag: 0.05, dz: 0.3 }); X.wire([-0.5, 0.08, 1.45], [-0.55, 0.36, -0.86], "#dc2626", { sag: 0.05, dz: 0.3 });
  const lL = X.label("", [bxL, 2.55, bz]), lR = X.label("", [bxR, 2.55, bz]);
  /* ---- төлөв ---- */
  let bridge = true, load = false, c1 = 1, c2 = 1, tm = 0, scrAcc = 0, ph = 0, act;
  const Eh = (m, c) => MT[m][0] + N / MT[m][1] * Math.log10(Math.max(1e-9, c));
  const emf = () => Eh(X.p.m2, c2) - Eh(X.p.m1, c1);
  const cur = () => bridge && load ? emf() / (Rint + RL) : 0;
  const Vread = () => !bridge ? 0 : load ? cur() * RL : emf();
  function setup() { c1 = 10 ** X.p.lc1; c2 = 10 ** X.p.lc2; mL.setHex(MT[X.p.m1][2]); mR.setHex(MT[X.p.m2][2]);
    bL.setColor(mix("#f8fafc", MT[X.p.m1][4], clamp(1 + X.p.lc1 / 3, 0.1, 1)), 0.45); bR.setColor(mix("#f8fafc", MT[X.p.m2][4], clamp(1 + X.p.lc2 / 3, 0.1, 1)), 0.5);
    X.tag(bL.g, `${X.p.m1} | ${MT[X.p.m1][3]} (${fx(c1, 3)} М)`); X.tag(bR.g, `${X.p.m2} | ${MT[X.p.m2][3]} (${fx(c2, 3)} М)`); X.tag(sL, `${X.p.m1} электрод (E° = ${MT[X.p.m1][0].toFixed(3)} В)`); X.tag(sR, `${X.p.m2} электрод (E° = ${MT[X.p.m2][0].toFixed(3)} В)`); }
  function render() {
    const E = emf(), V = Vread(); vm.scr.set(!bridge ? [`${(X.noise(0.002)).toFixed(3)} В`, "хэлхээ тасархай"] : [`${(V + X.noise(0.0004)).toFixed(3)} В`, load ? `I = ${(cur() * 1000).toFixed(2)} мА` : "задгай хэлхээ"]);
    lL.set(E >= 0 ? `Анод (−) ${X.p.m1}` : `Катод (+) ${X.p.m1}`); lR.set(E >= 0 ? `Катод (+) ${X.p.m2}` : `Анод (−) ${X.p.m2}`);
    brg.position.set(bridge ? 0 : 1.6, bridge ? 0 : 1.2, bridge ? 0 : -1.2); ledM.glow("#22c55e", load && bridge ? 1.5 : 0);
  }
  act = (k) => {
    if (k === "bridge") { bridge = !bridge; X.note(bridge ? "Давсны гүүр холбогдлоо — ионы хэлхээ битүүрэв" : "Давсны гүүрийг авлаа — хэлхээ тасарч, хүчдэл 0 болно"); X.act("bridge", { on: !bridge }); X.step(2); render(); }
    else if (k === "load") { load = !load; X.act("load", { on: load }); if (load) X.step(4); render(); }
    else if (k === "rec") { const E = emf(), V = Vread(); X.row([`${X.p.m1}|${X.p.m2}`, +c1.toPrecision(3), +c2.toPrecision(3), +(V + X.noise(0.0004)).toFixed(4), bridge ? +E.toFixed(4) : 0, +(cur() * 1000).toFixed(3)]);
      if (bridge && !load) X.plot(0, +(X.p.lc2 - X.p.lc1).toFixed(2), +(V + X.noise(0.0004)).toFixed(4)); X.step(3); conclude(); X.sync(); }
  };
  function conclude() {
    const rows = X.rows.filter((r) => r[0] === `${X.p.m1}|${X.p.m2}` && r[5] === 0 && r[3] !== 0), E0c = MT[X.p.m2][0] - MT[X.p.m1][0];
    const pts = rows.map((r) => [Math.log10(r[2]) - Math.log10(r[1]), r[3]]), xs = new Set(pts.map((p) => p[0].toFixed(2)));
    let s = `${X.p.m1}|${MT[X.p.m1][3]}||${MT[X.p.m2][3]}|${X.p.m2}: E°<sub>эл</sub> = E°<sub>катод</sub> − E°<sub>анод</sub> = <b>${E0c.toFixed(3)} В</b>; Нернстээр E = ${emf().toFixed(3)} В.`;
    if (xs.size >= 3 && MT[X.p.m1][1] === MT[X.p.m2][1]) { const f = X.linfit(pts), n = N / f.a; X.step(5); s += ` E – lg([${MT[X.p.m2][3]}]/[${MT[X.p.m1][3]}]) налалт <b>${(f.a * 1000).toFixed(1)} мВ</b> (онол ${(N / MT[X.p.m1][1] * 1000).toFixed(1)}) → n ≈ <b>${n.toFixed(2)}</b>; огтлол E° = <b>${f.b.toFixed(3)} В</b>.`; }
    else s += ` Нернстийн налалтыг шалгахад концентрацыг 3+ удаа өөрчилж бүртгэнэ үү.`;
    if (emf() < 0) s += " ⚠️ E &lt; 0: туйлшрал эсрэг — зүүн электрод нь катод болжээ.";
    X.result(s);
  }
  const lg = (v) => `${(10 ** v).toPrecision(2)} М`;
  return {
    title: "Гальваник элемент: Даниелийн элемент, Нернстийн тэгшитгэл",
    goal: "Zn|Zn²⁺||Cu²⁺|Cu болон бусад металлын хосоор гальваник элемент угсарч, ЦХХ-ийг хэмжих; концентрацын нөлөөг Нернстийн тэгшитгэлээр шалгах, давсны гүүрийн үүргийг тайлбарлах.",
    kit: ["Химийн аяга 150 мл ×2", "Металл хавтан: Zn, Fe, Ni, Pb, Cu, Ag", "1 М–0.001 М давсны уусмалууд", "Давсны гүүр (KNO₃ гель)", "Дижитал вольтметр, утас, хавчаар", "Эсэргүүцэл 100 Ом"],
    theory: "<p>Анод (исэлдэлт): Zn → Zn²⁺ + 2e⁻; катод (ангижрал): Cu²⁺ + 2e⁻ → Cu. Электрон гадаад утсаар аноодоос катод руу урсана; <b>давсны гүүр</b> ионыг дамжуулж цэнэгийн тэнцвэрийг хадгална — гүүргүй бол гүйдэл тасарна.</p><p><b>E°<sub>эл</sub> = E°<sub>катод</sub> − E°<sub>анод</sub></b> (Zn–Cu: 0.342 − (−0.762) = 1.104 В).</p><p><b>Нернст</b>: E = E° + (0.0592/n)·lg([Mⁿ⁺]) электрод бүрд; Даниелийн элементэд E = E° − (0.0592/2)·lg([Zn²⁺]/[Cu²⁺]). Ачаалал залгахад дотоод эсэргүүцэл дээр хүчдэл унана: U = E·R/(R + r).</p>",
    safety: "Металлын давсны уусмал (Cu²⁺, Ni²⁺, Pb²⁺, Ag⁺) хортой — бээлий өмсөж, гараа угаана. Pb ба Ag-ийн хаягдлыг тусад нь цуглуулна.",
    steps: ["Хоёр аяганд металлын давсны уусмал хийж, хавтангуудыг дүрнэ (бэлэн)", "Металл, концентрацыг сонгоно", "Давсны гүүрээр холбож вольтметрээр ЦХХ хэмжинэ", "Хэмжилтээ бүртгэнэ («Бүртгэх»)", "Ачаалал залгаж гүйдэл, хүчдлийн уналтыг ажиглана", "Концентрацыг өөрчилж Нернстийн налалтыг шалгана"],
    params: [{ k: "m1", n: "Зүүн электрод (анод)", opts: Object.keys(MT).map((k) => [k, `${k} (E° ${MT[k][0].toFixed(3)} В)`]), v: "Zn" }, { k: "m2", n: "Баруун электрод (катод)", opts: Object.keys(MT).map((k) => [k, `${k} (E° ${MT[k][0].toFixed(3)} В)`]), v: "Cu" },
      { k: "lc1", n: "Зүүн уусмалын концентрац", min: -3, max: 0, step: 0.5, v: 0, fmt: lg }, { k: "lc2", n: "Баруун уусмалын концентрац", min: -3, max: 0, step: 0.5, v: 0, fmt: lg }],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "rec" }, { k: "bridge", n: "Давсны гүүр авах", icon: "shuffle" }, { k: "load", n: "Ачаалал 100 Ом", icon: "bolt" }],
    chart: { x: "lg[M₂ⁿ⁺] − lg[M₁ⁿ⁺]", y: "E, В", type: "scatter", fit: true },
    cols: ["Хос", "[M₁], М", "[M₂], М", "U хэмжсэн, В", "E (Нернст), В", "I, мА"],
    view: { pos: [-0.6, 4.6, 11.6], target: [-0.8, 1.2, 0] },
    reset() { bridge = true; load = false; tm = 0; setup(); X.plotClear(); X.result(null); X.step(0); X.step(2); X.act("bridge", { on: false }); X.act("load", { on: false }); render(); },
    onParam(k) { setup(); if (k === "m1" || k === "m2") { X.plotClear(); X.result(null); } X.step(1); render(); },
    onAction: (k) => act(k),
    tick(dt) {
      const I = cur(); if (I) { const h = dt * SPD, dn = I * h / FAR; c1 = Math.min(5, c1 + dn / MT[X.p.m1][1] / 0.1); c2 = Math.max(1e-6, c2 - dn / MT[X.p.m2][1] / 0.1); tm += h; }
      ph += dt * (0.25 + Math.abs(I) * 60); const vis = !!I;
      els.forEach((s, i) => { s.visible = vis; if (!vis) return; let u = (ph + i / els.length) % 1; if (I < 0) u = 1 - u; (u < 0.5 ? cL : cR).getPoint(u < 0.5 ? u * 2 : (u - 0.5) * 2, tmpV); s.position.copy(tmpV); });
      scrAcc += dt; if (scrAcc > 0.15) { scrAcc = 0; render(); }
    },
    read: () => [["ЦХХ (Нернст)", emf().toFixed(3), "В"], ["Вольтметр", Vread().toFixed(3), "В"], ["Гүйдэл", (cur() * 1000).toFixed(2), "мА"], ["Давсны гүүр", bridge ? "холбосон" : "салгасан"], [`[${MT[X.p.m1][3]}]`, c1.toPrecision(3), "М"]],
    busy: () => load && bridge,
    snap: () => ({ bridge, load, c1: +c1.toPrecision(5), c2: +c2.toPrecision(5) }),
    load(s) { if (!s) return; bridge = s.bridge !== false; load = !!s.load; c1 = s.c1 ?? c1; c2 = s.c2 ?? c2; X.act("bridge", { on: !bridge }); X.act("load", { on: load }); render(); },
  };
}

/* ---- corr: зэврэлтийн хурд ---- */
function elecCorr(X) {
  // [нэр, ган CR 25 °C (мм/жил), Ea (кЖ/моль), уусмалын өнгө, ингибиторын коэф, цайрын CR (мм/жил)]
  const EN = { nacl: ["3.5% NaCl (далайн ус)", 0.15, 15, "#e0f2fe", 0.35, 0.03], hcl: ["1 М HCl", 8.0, 45, "#f0fdf4", 0.08, 60], h2so4: ["0.5 М H₂SO₄", 5.0, 50, "#f7fee7", 0.1, 40], tap: ["Цоргоны ус", 0.06, 20, "#f0f9ff", 0.4, 0.015] };
  const CO = { zn: ["Цайр (20 мкм, цайрдсан)", "#cbd5e1"], ep: ["Эпокси будаг", "#1d4ed8"] };
  const A = 28, RHO = 7.86, M0 = 19.65, ZNM = A * 20e-4 * 7.14, SPD = 4 * 3600; // см², г/см³, г; 1 с = 4 цаг
  /* ---- 3D ---- */
  X.add(X.rbox(5.6, 0.5, 1.8, 0.06, "#cbd5e1", { r: 0.5 }), -1.6, 0, 0.2); X.add(X.box(5.4, 0.02, 1.6, "#93c5fd", { op: 0.45 }), -1.6, 0.42, 0.2);
  const bth = X.screen(0.9, 0.34, { px: 200 }); bth.mesh.position.set(-3.7, 0.26, 1.11); X.g.add(bth.mesh);
  const BX = [-3.3, -1.6, 0.1], NM = ["Хамгаалалтгүй", "Ингибитортой", "Бүрхүүлтэй"], bk = [], cp = [], cpM = [], bb = [];
  BX.forEach((x, i) => {
    const b = X.vessel("beaker", { r: 0.55, h: 1.45, level: 0.72, op: 0.35 }); X.add(b.g, x, 0.06, 0.2); bk.push(b); X.tag(b.g, NM[i]);
    const t = X.text(NM[i], { w: 0.9, size: 44, color: "#1e293b", bg: "#f8fafc" }); t.position.set(x, 0.62, 0.81); X.g.add(t);
    const g = new X.T.Group(); g.position.set(x, 1.15, 0.2); X.g.add(g); const mt = dmat(X, "#9ca3af", { m: 0.6, r: 0.4 }); cpM.push(mt);
    const c = X.box(0.5, 0.9, 0.05, mt); c.position.y = -0.9; g.add(c); const hk = X.cyl(0.008, 0.008, 0.9, "#cbd5e1", { m: 0.9 }); g.add(hk); cp.push(g); X.tag(c, `Ган дээж 50×25×2 мм (A = ${A} см²) — ${NM[i]}`);
    bb.push(X.bubbles({ x, z: 0.2, r: 0.2, y0: 0.4, y1: 1.15, size: 0.018, n: 25, speed: 0.9 }));
  });
  const rod = X.add(X.cyl(0.035, 0.035, 4.6, X.glass()), 0.7, 2.06, 0.2); rod.rotation.z = Math.PI / 2;
  const bal = X.device({ w: 1.8, h: 0.55, d: 2.0, color: "#f1f5f9", label: "", screen: { w: 1.2, h: 0.32, y: 0.36, px: 220 } }); X.add(bal.g, 2.7, 0, 0.3); X.tag(bal.g, "Аналитик жин (0.1 мг)");
  X.add(X.cyl(0.45, 0.45, 0.04, "#cbd5e1", { m: 0.8 }), 2.7, 0.55, 0.1); const sh = X.add(X.box(1.5, 1.2, 1.5, X.glass()), 2.7, 0.55, 0.0); sh.renderOrder = 2;
  const lbl = X.label("", [-1.6, 2.6, 0.2], { cls: "big" });
  /* ---- төлөв ---- */
  let on = false, t = 0, ml = [0, 0, 0], zn = ZNM, scrAcc = 0, lastW = null, pos = 0;
  const Tk = () => X.p.T + 273.15, fT = (Ea) => Math.exp(-Ea * 1000 / RG * (1 / Tk() - 1 / 298.15));
  function rates() { // г/ц
    const e = EN[X.p.env], cr = e[1] * fT(e[2]), g = (c) => c * A * RHO / 8.76e4;
    const r0 = g(cr), r1 = g(cr * e[4]);
    let r2; if (X.p.coat === "ep") r2 = g(cr * 0.012); else { r2 = zn > 0 ? e[5] * fT(e[2]) * A * 7.14 / 8.76e4 : g(cr); }
    return [r0, r1, r2];
  }
  const CR = (dm, h) => 8.76e4 * dm / (A * h * RHO);
  function render() {
    const e = EN[X.p.env], acid = X.p.env === "hcl" || X.p.env === "h2so4";
    cp.forEach((g, i) => { g.position.y = 1.15 + (1 - pos) * 0.95; const f = clamp(ml[i] * 1000 / A / (acid ? 40 : 6), 0, 1);
      cpM[i].setHex(i === 2 ? (X.p.coat === "ep" ? mix(CO.ep[1], "#1e3a8a", f) : zn > 0 ? mix("#d1d5db", "#f1f5f9", f) : mix("#9ca3af", acid ? "#374151" : "#9a3412", f)) : mix("#9ca3af", acid ? "#374151" : "#9a3412", f)); });
    const r = rates(); bb.forEach((b, i) => b.set(on && pos > 0.9 && (X.p.env === "hcl" || X.p.env === "h2so4") ? clamp(r[i] * 8, 0, 1) : 0));
    bk.forEach((b, i) => b.setColor(mix(e[3], X.p.env === "nacl" || X.p.env === "tap" ? "#c2410c" : "#bef264", clamp(ml[i] * 3, 0, 0.5)), 0.35));
    bth.set([`${(+X.p.T).toFixed(1)} °C`]); lbl.set(`t = ${(t / 3600).toFixed(0)} ц`);
  }
  function conclude() {
    if (t < 24 * 3600) return null; const h = t / 3600, crs = ml.map((m) => CR(m, h)), z = (1 - crs[1] / crs[0]) * 100, zc = (1 - crs[2] / crs[0]) * 100;
    const cls = (c) => c < 0.1 ? "маш тэсвэртэй" : c < 1 ? "тэсвэртэй" : c < 5 ? "тэсвэр муу" : "тэсвэргүй";
    return `${EN[X.p.env][0]}, ${X.p.T} °C, ${h.toFixed(0)} ц: CR = 8.76·10⁴·Δm/(A·t·ρ) → хамгаалалтгүй <b>${crs[0].toFixed(3)} мм/жил</b> (${cls(crs[0])}), ингибитортой <b>${crs[1].toFixed(3)}</b> (үр ашиг Z = ${z.toFixed(0)}%), ${CO[X.p.coat][0].split(" (")[0].toLowerCase()} <b>${crs[2].toFixed(3)} мм/жил</b> (${zc.toFixed(0)}%)${X.p.coat === "zn" ? (zn <= 0 ? " — цайрын давхарга бүрэн уусч, ган зэврэж эхэлсэн" : " — цайр өөрөө уусч ганг катодоор хамгаалж байна (Δm нь цайрын алдагдал)") : ""}.`;
  }
  return {
    title: "Зэврэлтийн хурд: массын алдагдлын арга, ингибитор ба бүрхүүл",
    goal: "Ган дээжийг давсны болон хүчлийн орчинд байлгаж массын алдагдлаар зэврэлтийн хурдыг (мм/жил) тодорхойлох; ингибитор, цайр/будгийн бүрхүүлийн хамгаалах үр ашгийг харьцуулах.",
    kit: ["Ган дээж 50×25×2 мм ×3 (нүүрэлсэн, жигнэсэн)", "Химийн аяга 250 мл ×3, шилэн саваа", "Усан термостат", "3.5% NaCl, 1 М HCl, 0.5 М H₂SO₄", "Ингибитор (уротропин 0.5%)", "Цайрдсан ба будсан дээж", "Аналитик жин (0.1 мг)"],
    theory: "<p>Төмрийн зэврэлт: анод Fe → Fe²⁺ + 2e⁻; катод — саармаг орчинд O₂ + 2H₂O + 4e⁻ → 4OH⁻ (зэв Fe(OH)₃, FeOOH), хүчилд 2H⁺ + 2e⁻ → H₂↑.</p><p><b>CR (мм/жил) = 8.76·10⁴·Δm / (A·t·ρ)</b> — Δm г, A см², t цаг, ρ = 7.86 г/см³ (ASTM G31). Температур өсөхөд Аррениусаар хурдасна.</p><p>Ингибиторын үр ашиг <b>Z = (CR₀ − CR)/CR₀·100%</b>. Цайр (E° = −0.76 В) төмрөөс идэвхтэй тул <b>протектор (катодын хамгаалалт)</b> болж өөрөө уусна; будаг — саадын хамгаалалт.</p>",
    safety: "HCl, H₂SO₄ түлэгдэл үүсгэнэ — нүдний шил, бээлий, татах шүүгээ. Хүчилд ган ууссаны H₂ шатамхай. Дээжийг хавчуураар авна.",
    steps: ["Дээжүүдийг өнгөлж, тосгүйжүүлж, жигнэнэ (бэлэн)", "Орчин, температур, бүрхүүлийг сонгоно", "Дээжүүдийг уусмалд дүрж туршилтыг эхлүүлнэ", "Тодорхой хугацааны дараа гаргаж, цэвэрлэж жигнэнэ («Жигнэх»)", "Хугацааны дагуу дор хаяж 3 удаа жигнэнэ", "Зэврэлтийн хурд, хамгаалалтын үр ашгийг тооцоолно"],
    params: [{ k: "env", n: "Орчин", opts: Object.entries(EN).map(([k, v]) => [k, v[0]]), v: "nacl" }, { k: "T", n: "Температур", u: "°C", min: 20, max: 60, step: 5, v: 25 }, { k: "coat", n: "3-р дээжийн бүрхүүл", opts: Object.entries(CO).map(([k, v]) => [k, v[0]]), v: "zn" }],
    actions: [{ k: "run", n: "Дүрж эхлүүлэх", pri: true, icon: "play" }, { k: "rec", n: "Жигнэх", icon: "rec" }],
    chart: { x: "t, цаг", y: "Δm, мг", type: "both", series: NM.map((n, i) => ({ n, c: ["#e11d48", "#16a34a", "#2563eb"][i] })) },
    cols: ["Дээж", "t, ц", "m, г", "Δm, мг", "CR, мм/жил"],
    view: { pos: [-0.4, 4.3, 11.6], target: [-1.0, 1.0, 0] },
    reset() { on = false; t = 0; ml = [0, 0, 0]; zn = ZNM; pos = 0; lastW = null; X.plotClear(); X.result(null); X.step(0); X.act("run", { n: "Дүрж эхлүүлэх", on: false }); render(); },
    onParam() { if (t > 0) { X.note("Орчин өөрчлөгдсөн — шинэ дээжээр эхэллээ"); this.reset(); } X.step(1); },
    onAction(k) {
      if (k === "run") { on = !on; X.act("run", { n: on ? "Түр зогсоох" : "Үргэлжлүүлэх", on }); if (on) X.step(2); }
      else if (k === "rec") {
        if (t < 3600) return X.note("Эхлээд дээжийг уусмалд хэсэг хугацаа байлгана уу", true);
        const h = t / 3600; ml.forEach((m, i) => { const mm = m + X.noise(0.0002), base = M0 + (i === 2 && X.p.coat === "zn" ? ZNM : 0); X.row([NM[i], +h.toFixed(0), +(base - mm).toFixed(4), +(mm * 1000).toFixed(1), +CR(Math.max(0, mm), h).toFixed(4)]); X.plot(i, +h.toFixed(1), +(mm * 1000).toFixed(1)); });
        lastW = h; X.step(3); if (X.rows.length >= 9) X.step(4); const r = conclude(); if (r) { X.result(r); X.step(5); } X.sync();
      }
    },
    tick(dt) {
      const tgt = on ? 1 : 0; pos += (tgt - pos) * (1 - Math.exp(-dt * 3));
      if (on && pos > 0.9) { const h = dt * SPD, r = rates(); t += h; ml = ml.map((m, i) => m + r[i] * h / 3600); if (X.p.coat === "zn") zn = Math.max(0, ZNM - ml[2]); }
      scrAcc += dt; if (scrAcc > 0.12) { scrAcc = 0; render(); bal.scr.set([lastW == null ? `${M0.toFixed(4)} г` : `${(M0 - ml[0]).toFixed(4)} г`]); }
    },
    read: () => { const h = Math.max(1e-9, t / 3600); return [["Хугацаа", (t / 3600).toFixed(0), "ц"], ["Δm (хамгаал.)", (ml[0] * 1000).toFixed(1), "мг"], ["CR (хамгаал.)", t > 0 ? CR(ml[0], h).toFixed(3) : "—", "мм/жил"], ["CR (ингибитор)", t > 0 ? CR(ml[1], h).toFixed(3) : "—", "мм/жил"], ["CR (бүрхүүл)", t > 0 ? CR(ml[2], h).toFixed(3) : "—", "мм/жил"]]; },
    busy: () => on,
    snap: () => ({ on, t: Math.round(t), ml: ml.map((m) => +m.toFixed(6)), zn: +zn.toFixed(6) }),
    load(s) { if (!s) return; on = !!s.on; t = s.t || 0; ml = s.ml || ml; zn = s.zn ?? zn; pos = on ? 1 : pos; X.act("run", { n: on ? "Түр зогсоох" : "Үргэлжлүүлэх", on }); render(); },
  };
}

/* ---- plate: цахилгаан бүрэх / электролитээр цэвэршүүлэх ---- */
function elecPlate(X) {
  const Mcu = 63.546, RHOc = 8.96, SPD = 60; // 1 с = 1 мин
  /* ---- 3D ---- */
  const tx = -2.0;
  const tank = X.add(X.box(3.0, 1.9, 1.5, X.glass()), tx, 0, 0); tank.renderOrder = 2; X.tag(tank, "Электролизёр: CuSO₄ 0.8 М + H₂SO₄ 0.5 М");
  X.add(X.box(2.9, 1.5, 1.4, "#2563eb", { op: 0.36 }), tx, 0.04, 0);
  [-1.1, 0, 1.1].forEach((dx) => { const r = X.add(X.cyl(0.04, 0.04, 1.8, "#b87333", { m: 0.9, r: 0.25 }), tx + dx, 2.05, -0.9); r.rotation.x = Math.PI / 2; });
  const anM = dmat(X, "#b45f3a", { m: 0.75, r: 0.4 }), an = [-1.1, 1.1].map((dx) => { const a = X.add(X.box(0.08, 1.4, 1.0, anM), tx + dx, 0.45, 0); X.add(X.cyl(0.01, 0.01, 0.22, "#94a3b8"), tx + dx, 1.85, 0); X.tag(a, "Анод (+): зэс"); return a; });
  const caM = dmat(X, "#9ca3af", { m: 0.75, r: 0.35 }), ca = X.add(X.box(0.04, 1.1, 0.8, caM), tx, 0.6, 0); X.add(X.cyl(0.01, 0.01, 0.35, "#94a3b8"), tx, 1.7, 0);
  const slime = X.add(X.box(2.6, 0.04, 1.2, "#3f3f46"), tx, 0.02, 0); slime.scale.y = 0.01;
  const bub = X.bubbles({ x: tx, z: 0, r: 0.3, y0: 0.6, y1: 1.5, size: 0.015, n: 30, speed: 1.1 });
  const ps = X.device({ w: 2.3, h: 1.4, d: 1.6, label: "Тогтмол гүйдлийн тэжээл", screen: { w: 1.7, h: 0.52, y: 1.0 }, knobs: [[-0.8, 0.35], [0.8, 0.35]] }); X.add(ps.g, 1.3, 0, -0.3);
  X.add(X.cyl(0.06, 0.06, 0.1, "#dc2626"), 1.05, 0.35, 0.52).rotation.x = Math.PI / 2; X.add(X.cyl(0.06, 0.06, 0.1, "#111827"), 1.55, 0.35, 0.52).rotation.x = Math.PI / 2;
  X.wire([tx - 1.1, 2.05, -1.8], [1.05, 0.35, 0.56], "#dc2626", { sag: 0.8 }); X.wire([tx + 1.1, 2.05, -1.8], [tx - 1.1, 2.05, -1.8], "#dc2626", { sag: 0.4 }); X.wire([tx, 2.05, -1.8], [1.55, 0.35, 0.56], "#111827", { sag: 1.0, dz: 0.3 });
  const bal = X.device({ w: 1.6, h: 0.5, d: 1.8, color: "#f1f5f9", label: "", screen: { w: 1.1, h: 0.3, y: 0.33, px: 220 } }); X.add(bal.g, 3.7, 0, 0.6); X.tag(bal.g, "Аналитик жин (0.1 мг)"); X.add(X.cyl(0.4, 0.4, 0.04, "#cbd5e1", { m: 0.8 }), 3.7, 0.5, 0.4);
  X.label("Анод (+) Cu", [tx - 1.1, 2.45, 0]); const lC = X.label("Катод (−)", [tx, 2.45, 0.2]); const lbl = X.label("", [tx + 1.6, 2.7, 0], { cls: "big" });
  /* ---- төлөв ---- */
  let on = false, Q = 0, tm = 0, mD = 0, mA = 0, U = 0, scrAcc = 0, burnt = 0;
  const ref = () => X.p.mode === "ref", j = () => X.p.I / (X.p.A / 100), eta = () => clamp(0.985 - 0.035 * Math.max(0, j() - 3) ** 2, 0.4, 0.985);
  const Uc = () => ref() ? 0.22 + X.p.I * 0.12 + 0.03 * Math.log(1 + j()) : 0.35 + X.p.I * 0.9 + 0.08 * Math.log(1 + j());
  const qual = (jj) => jj < 0.5 ? "нимгэн, жигд" : jj <= 3 ? "гөлгөр, гялалзсан" : jj <= 5 ? "барзгар, бүдэг" : "хар, шатсан (хөвөн)";
  const mth = () => Mcu * Q / (2 * FAR), dlt = () => mD / (RHOc * X.p.A) * 1e4;
  function render() {
    const d = dlt(), base = ref() ? "#c47a4f" : "#9ca3af"; let c = mix(base, "#d98a5b", clamp(d / 3, 0, 1)); if (burnt > 0) c = mix(c, "#4a2c1d", clamp(burnt / Math.max(1e-6, mD) * 1.5, 0, 0.85)); caM.setHex(c);
    an.forEach((a) => (a.scale.x = clamp(1 - mA / 60, 0.45, 1))); slime.scale.y = ref() ? clamp(mA * 0.004 / 0.02, 0.01, 2) : 0.01;
    bub.set(on && eta() < 0.95 ? clamp((0.985 - eta()) * 3, 0.2, 1) : 0);
    ps.scr.set(on ? [`U ${U.toFixed(2)} В`, `I ${(+X.p.I).toFixed(2)} А`] : ["ГАРАЛТ ХААЛТТАЙ", `I уст ${(+X.p.I).toFixed(2)} А`]); lbl.set(`Δm = ${mD.toFixed(3)} г`);
    lC.set(ref() ? "Катод (−) цэвэр Cu" : "Катод (−) ган");
  }
  function conclude() {
    const pts = X.rows.filter((r) => typeof r[1] === "number").map((r) => [r[1], r[2]]); if (pts.length < 2) return null;
    const f = X.linfit(pts), ex = f.a * 2 * FAR / Mcu * 100, Fx = Mcu / (2 * f.a);
    let s = `Δm – Q налалт ${(f.a * 1e3).toFixed(4)} мг/Кл (онол M/(nF) = ${(Mcu / 2 / FAR * 1e3).toFixed(4)}) → гүйдлийн үр ашиг <b>${ex.toFixed(1)}%</b>; 100% гэж үзвэл F ≈ ${(Fx / 1000).toFixed(1)}·10³ Кл/моль. Зузаан δ = m/(ρA) = <b>${dlt().toFixed(2)} мкм</b>, гүйдлийн нягт ${j().toFixed(2)} А/дм² — бүрхүүл ${qual(j())}.`;
    if (ref()) s += ` Анодын алдагдал ${mA.toFixed(3)} г &gt; катодын өсөлт ${mD.toFixed(3)} г: Ni, Fe, Zn уусмалд, Ag, Au анодын шаварт (${(mA * 0.004 * 1000).toFixed(1)} мг) үлдэж, катодын зэс <b>99.99%</b> цэвэр болно.`;
    return s;
  }
  return {
    title: "Зэс бүрэх ба электролитээр цэвэршүүлэх: Фарадейн хууль",
    goal: "Зэсийн сульфатын уусмалд гүйдэл өнгөрүүлж катод дээр тунасан зэсийн массыг жигнэх; Фарадейн хуулиар онолын масс, гүйдлийн үр ашиг, бүрхүүлийн зузааныг тооцоолох, гүйдлийн нягтын чанарт нөлөөг үнэлэх.",
    kit: ["Электролизёр (шилэн ванн)", "Зэсийн анод ×2, катод (ган хавтан / цэвэр зэсийн хуудас)", "CuSO₄·5H₂O 200 г/л + H₂SO₄ 50 г/л", "Тогтмол гүйдлийн тэжээл, амперметр", "Аналитик жин", "Секундомер, ацетон (тос арилгах)"],
    theory: "<p>Катод: Cu²⁺ + 2e⁻ → Cu; анод: Cu → Cu²⁺ + 2e⁻ (уусмалын концентрац тогтмол).</p><p><b>Фарадей</b>: m = M·I·t/(n·F) — зэсэд M = 63.55 г/моль, n = 2; 1 А·ц ≈ 1.186 г Cu. Гүйдлийн үр ашиг η = m<sub>хэмжсэн</sub>/m<sub>онол</sub>; гүйдлийн нягт хэт их үед (&gt; 4–5 А/дм²) H₂ ялгарч, бүрхүүл барзгар, шатсан болно.</p><p>Зузаан <b>δ = m/(ρ·A)</b>, ρ = 8.96 г/см³. Цэвэршүүлэхэд бохир анодын Ni, Fe, Zn уусмалд шилжиж, Ag, Au зэрэг үнэт металл <b>анодын шавар</b>т унана.</p>",
    safety: "Хүхрийн хүчилтэй электролит — нүдний шил, бээлий. Тэжээлийг унтраасны дараа электрод солино. Зэсийн давсны хаягдлыг тусад нь цуглуулна.",
    steps: ["Катодыг тосгүйжүүлж, хатааж жигнэнэ (бэлэн)", "Горим, гүйдэл, катодын талбайг тохируулна", "Тэжээлийг асааж электролиз явуулна", "Тодорхой хугацаанд катодыг гаргаж угааж, хатааж жигнэнэ («Жигнэх»)", "Δm – Q графикаар гүйдлийн үр ашгийг тооцоолно", "Бүрхүүлийн зузаан, чанарыг дүгнэнэ"],
    params: [{ k: "mode", n: "Горим", opts: [["plate", "Зэс бүрэх (ган катод)"], ["ref", "Электролитээр цэвэршүүлэх (бохир анод)"]], v: "plate" }, { k: "I", n: "Гүйдэл", u: "А", min: 0.1, max: 3, step: 0.1, v: 0.6 }, { k: "A", n: "Катодын талбай", u: "см²", min: 10, max: 50, step: 5, v: 20 }],
    actions: [{ k: "pow", n: "Тэжээл асаах", pri: true, icon: "bolt" }, { k: "rec", n: "Жигнэх", icon: "rec" }],
    chart: { x: "Q, Кл", y: "Δm, г", type: "both", fit: true, series: [{ n: "Хэмжсэн", c: "#b45309" }, { n: "Онол (100%)", c: "#94a3b8" }] },
    cols: ["t, мин", "Q, Кл", "Δm хэмжсэн, г", "m онол, г", "η, %", "δ, мкм"],
    view: { pos: [-0.2, 4.4, 11.6], target: [-0.9, 1.1, 0] },
    reset() { on = false; Q = tm = mD = mA = burnt = 0; U = 0; X.plotClear(); X.result(null); X.step(0); X.act("pow", { n: "Тэжээл асаах", on: false }); render(); },
    onParam(k) { if (k === "mode" && Q > 0) { X.note("Горим солигдлоо — шинэ катодоор эхэллээ"); this.reset(); } X.step(1); if (j() > 5) X.note(`Гүйдлийн нягт ${j().toFixed(1)} А/дм² — бүрхүүл шатна!`, true); },
    onAction(k) {
      if (k === "pow") { on = !on; X.act("pow", { n: on ? "Тэжээл унтраах" : "Тэжээл асаах", on }); if (on) X.step(2); }
      else if (k === "rec") { if (Q < 1) return X.note("Эхлээд электролиз явуулна уу", true); const mm = mD + X.noise(0.0002), th = mth(); X.row([+(tm / 60).toFixed(1), +Q.toFixed(0), +mm.toFixed(4), +th.toFixed(4), +(mm / th * 100).toFixed(1), +dlt().toFixed(2)]); X.plot(0, +Q.toFixed(0), +mm.toFixed(4)); X.plot(1, +Q.toFixed(0), +th.toFixed(4)); X.step(3); const r = conclude(); if (r) { X.result(r); X.step(4); X.step(5); } X.sync(); }
    },
    tick(dt) {
      if (on) { const h = dt * SPD, dq = X.p.I * h, dm = Mcu * dq / (2 * FAR); Q += dq; tm += h; mD += dm * eta(); if (j() > 5) burnt += dm * eta(); mA += ref() ? dm / 0.985 : dm; U = Uc(); }
      scrAcc += dt; if (scrAcc > 0.12) { scrAcc = 0; render(); bal.scr.set([`${mD.toFixed(4)} г`]); }
    },
    read: () => [["Гүйдлийн нягт", j().toFixed(2), "А/дм²"], ["Q", Q.toFixed(0), "Кл"], ["m онол", mth().toFixed(4), "г"], ["Зузаан", dlt().toFixed(2), "мкм"], ["Хугацаа", mmss(tm)]],
    busy: () => on,
    snap: () => ({ on, Q: +Q.toFixed(2), tm: Math.round(tm), mD: +mD.toFixed(6), mA: +mA.toFixed(6), b: +burnt.toFixed(6) }),
    load(s) { if (!s) return; on = !!s.on; Q = s.Q || 0; tm = s.tm || 0; mD = s.mD || 0; mA = s.mA || 0; burnt = s.b || 0; X.act("pow", { n: on ? "Тэжээл унтраах" : "Тэжээл асаах", on }); render(); },
  };
}

L.sim("elec", (X, mode) => mode === "h2o" ? elecH2O(X) : mode === "galv" ? elecGalv(X) : mode === "corr" ? elecCorr(X) : mode === "plate" ? elecPlate(X) : elecCV(X));

/* ======================= sep — ялгах процессууд ======================= */
/* ---- extract: шингэн–шингэний экстракц ---- */
function sepExtract(X) {
  const SV = { hex: ["Гексан", 40, 0.66, "#7e22ce"], dcm: ["Дихлорметан", 80, 1.33, "#9d174d"] }; // [нэр, K (орг/ус), ρ, өнгө]
  const INN = [[0.03, 0.95], [0.05, 1.05], [0.15, 1.2], [0.3, 1.45], [0.45, 1.8], [0.55, 2.2], [0.58, 2.5], [0.55, 2.8], [0.42, 3.1], [0.2, 3.3], [0.12, 3.36]];
  const OUT = [[0.045, 0], [0.045, 0.95], [0.07, 1.05], [0.17, 1.2], [0.32, 1.45], [0.47, 1.8], [0.57, 2.2], [0.6, 2.5], [0.57, 2.8], [0.44, 3.1], [0.22, 3.3], [0.14, 3.36], [0.14, 3.6]];
  const VT = [[INN[0][1], 0]]; for (let i = 1; i < INN.length; i++) { const [r0, y0] = INN[i - 1], [r1, y1] = INN[i]; VT.push([y1, VT[i - 1][1] + Math.PI * (y1 - y0) * (r0 * r0 + r0 * r1 + r1 * r1) / 3]); }
  const VMAX = VT[VT.length - 1][1], yOf = (ml) => interp(VT.map((p) => p[1]), VT.map((p) => p[0]), clamp(ml / 250, 0, 1) * VMAX), rAt = (y) => interp(INN.map((p) => p[1]), INN.map((p) => p[0]), y);
  /* ---- 3D ---- */
  const fx0 = -1.6, fy = 1.25;
  X.add(X.rbox(2.6, 0.15, 1.6, 0.05, "#2b3340", { r: 0.4 }), fx0 - 0.4, 0, -0.3); X.add(X.cyl(0.06, 0.06, 6, "#c7ccd4", { m: 0.85, r: 0.25 }), fx0 - 1.3, 0.1, -0.7);
  X.add(X.tube([[fx0 - 1.3, fy + 2.0, -0.7], [fx0 - 0.5, fy + 2.0, -0.35]], 0.03, "#c7ccd4", { m: 0.85 })); addMesh(X, new X.T.TorusGeometry(0.52, 0.03, 8, 40), X.mat("#c7ccd4", { m: 0.85, r: 0.25 }), fx0, fy + 2.0, 0).rotation.x = Math.PI / 2;
  const fg = new X.T.Group(); fg.position.set(fx0, fy, 0); X.g.add(fg);
  const gl = X.lathe(OUT, X.glass()); gl.renderOrder = 2; fg.add(gl); X.tag(gl, "Хуваах юүлүүр 250 мл");
  const stp = X.cyl(0.13, 0.1, 0.22, "#e5e7eb", { op: 0.8 }); stp.position.y = 3.55; fg.add(stp);
  const ck = X.box(0.5, 0.08, 0.08, "#1f2937"); ck.position.y = 0.72; fg.add(ck); X.tag(ck, "Цорго — дарж доод давхаргыг юүлэх", () => act("sep"));
  const mkL = () => { const pl = [new X.T.Plane(new X.T.Vector3(0, -1, 0), 0), new X.T.Plane(new X.T.Vector3(0, 1, 0), 0)]; const mt = new X.T.MeshPhysicalMaterial({ color: X.col("#ffffff"), roughness: 0.15, transparent: true, opacity: 0.75, clippingPlanes: pl, side: X.T.DoubleSide, depthWrite: false }); const me = X.lathe(INN, mt); me.renderOrder = 1; fg.add(me); return { me, mt, pl, hex: "" }; };
  const Lo = mkL(), Up = mkL();
  const setL = (L, y0, y1, hex, op) => { L.me.visible = y1 - y0 > 0.004; L.pl[0].constant = fy + y1; L.pl[1].constant = -(fy + y0); if (hex !== L.hex) { L.hex = hex; L.mt.color.copy(X.col(hex)); } L.mt.opacity = op; };
  const bk = X.vessel("beaker", { r: 0.5, h: 1.0, level: 0, color: "#fde68a", op: 0.5 }); X.add(bk.g, fx0, 0, 0); X.tag(bk.g, "Аяга — усан давхарга");
  const fl = X.vessel("flask", { r: 0.6, h: 1.4, level: 0, color: "#7e22ce", op: 0.7 }); X.add(fl.g, 0.9, 0, 0.5); X.tag(fl.g, "Колбо — нэгтгэсэн органик ханд");
  const bt = X.add(X.bottle({ label: "Гексан", color: "#e5e7eb" }), 2.4, 0, -0.6); X.tag(bt, "Органик уусгагч");
  X.tag(X.add(X.bottle({ label: "I₂ (ус)", color: "#b45309", h: 1.1 }), 3.3, 0, -1.0), "Иодын усан уусмал 250 мг/л");
  const lbl = X.label("", [fx0 + 1.2, fy + 2.6, 0], { cls: "big" });
  /* ---- төлөв ---- */
  const VA = 100, M0 = 25; // мл ус, мг I₂
  let mAq, Vo, mOr, k, used, ext, emul, drain, holding, shT, Kexp, act, scrAcc = 0, ph = 0;
  const S = () => SV[X.p.sol], por = () => X.p.vt / X.p.n;
  const cAq = () => mAq / VA * 1000, colA = (c) => mix("#f8fafc", "#b45309", clamp(c / 250, 0, 1) ** 0.6), colO = (c) => mix("#f5f3ff", S()[3], clamp(c / 1500, 0, 1) ** 0.5);
  function render() {
    const low = S()[2] > 1, d = drain > 0 ? drain : 1, vA = VA * (low ? 1 : d), vO = Vo * (low ? d : 1), cO = Vo > 0 ? mOr / Vo * 1000 : 0;
    if (emul > 0.5 && Vo > 0) { setL(Lo, INN[0][1], yOf(vA + vO), mix(colA(cAq()), colO(cO), 0.5), 0.9); setL(Up, 0, 0, "#ffffff", 0); }
    else { const v1 = low ? vO : vA, v2 = low ? vA : vO; setL(Lo, INN[0][1], yOf(v1), low ? colO(cO) : colA(cAq()), low ? 0.85 : 0.6); setL(Up, yOf(v1), yOf(v1 + v2), low ? colA(cAq()) : colO(cO), low ? 0.6 : 0.85); }
    fg.rotation.z = holding ? Math.sin(ph * 14) * 0.28 : fg.rotation.z * 0.8;
    fl.setLevel(clamp(used > 0 ? (used - Vo) / 120 : 0, 0, 0.9)); fl.setColor(colO(used - Vo > 0 ? ext / (used - Vo) * 1000 : 0), 0.75);
    bk.setLevel(!low && drain > 0 ? (1 - drain) * 0.6 : 0); bk.setColor(colA(cAq()), 0.5);
    lbl.set(`Усанд ${cAq().toFixed(1)} мг/л I₂`);
  }
  const theo = (n, vt) => (1 - (VA / (VA + S()[1] * vt / n)) ** n) * 100;
  act = (kk, down) => {
    if (kk === "shake") { holding = !!down; if (down && !Vo) { holding = false; return X.note("Эхлээд уусгагчийн порц нэмнэ үү", true); } if (down) { X.step(2); emul = 1; } else if (Vo) X.note("Даралтыг гаргаж, давхаргууд ялгартал тогтооно"); return; }
    if (kk === "add") { if (Vo > 0) return X.note("Юүлүүрт уусгагч байна — сэгсэрч, ялгана уу"); if (k >= X.p.n) return X.note("Бүх порцыг хэрэглэсэн — «Эхнээс» эсвэл тохиргоог өөрчил"); Vo = por(); mOr = 0; used += Vo; shT = 0; X.step(1); X.note(`${Vo.toFixed(1)} мл ${S()[0].toLowerCase()} нэмлээ (${k + 1}/${X.p.n})`); }
    else if (kk === "sep") { if (!Vo) return X.note("Ялгах органик давхарга алга", true); if (emul > 0.15) return X.note("Давхаргууд бүрэн ялгараагүй — түр хүлээнэ үү"); if (drain > 0) return; if (shT < 0.3) X.note("Сэгсрээгүй тул иод бараг шилжээгүй!", true); drain = 1; X.step(3); }
    else if (kk === "rec") { X.row([X.p.n, k, +por().toFixed(1), +cAq().toFixed(2), +(ext / M0 * 100).toFixed(1), Kexp ? +Kexp.toFixed(0) : "—"]); X.step(4);
      if (k >= X.p.n) { X.step(5); X.result(`${S()[0]}, ${X.p.n} × ${por().toFixed(1)} мл (нийт ${X.p.vt} мл): <b>${(ext / M0 * 100).toFixed(1)}%</b> иод ялгагдлаа (онол ${theo(X.p.n, X.p.vt).toFixed(1)}%). Нэг удаа ${X.p.vt} мл-ээр онолоор ${theo(1, X.p.vt).toFixed(1)}%, 5 хувааж ${theo(5, X.p.vt).toFixed(1)}% — ижил эзэлхүүнийг <b>олон жижиг порцоор</b> хэрэглэх нь үр дүнтэй. K ≈ ${Kexp ? Kexp.toFixed(0) : S()[1]}; органик давхарга ${S()[2] > 1 ? "доод (ρ > 1)" : "дээд (ρ < 1)"}.`); }
      X.sync(); }
  };
  function init() { mAq = M0; Vo = 0; mOr = 0; k = 0; used = 0; ext = 0; emul = 0; drain = 0; holding = false; shT = 0; Kexp = null; }
  return {
    title: "Экстракц: хуваарилалтын коэффициент, олон удаагийн ялгалт",
    goal: "Усан уусмал дахь иодыг органик уусгагчаар хуваах юүлүүрт ялгаж, хуваарилалтын коэффициент K-г тодорхойлох; ижил эзэлхүүний уусгагчийг нэг ба олон порцоор хэрэглэх үр дүнг харьцуулах.",
    kit: ["Хуваах юүлүүр 250 мл, штатив, цагираг", "Иодын усан уусмал 100 мл (250 мг/л)", "Гексан, дихлорметан", "Конус колбо, химийн аяга", "Хэмжээст цилиндр 25 мл", "Фотоколориметр (I₂ тодорхойлох)"],
    theory: "<p>Хоёр үл холилдох шингэний хооронд бодис <b>K = C<sub>орг</sub>/C<sub>ус</sub></b> харьцаагаар хуваарилагдана (Нернстийн хуваарилалтын хууль). Иод туйлт бус тул органик давхаргад (нил ягаан) шилжинэ.</p><p>Нэг удаа V<sub>о</sub>-оор ялгасны дараа усанд үлдэх хувь: q = V<sub>у</sub>/(V<sub>у</sub> + K·V<sub>о</sub>). <b>n удаа V<sub>о</sub>/n-ээр: q<sub>n</sub> = [V<sub>у</sub>/(V<sub>у</sub> + K·V<sub>о</sub>/n)]ⁿ</b> — n өсөхөд үлдэгдэл огцом буурна.</p><p>Нягт ихтэй шингэн доор: гексан (0.66) — дээд, дихлорметан (1.33) — доод давхарга.</p>",
    safety: "Сэгсрэх бүрд цоргыг дээш харуулан нээж даралтыг гаргана. Гексан шатамхай, дихлорметан хортой — татах шүүгээнд, бээлийтэй. Юүлүүрийн тагийг юүлэхийн өмнө авна.",
    steps: ["Юүлүүрт 100 мл иодын усан уусмал хийнэ (бэлэн)", "Уусгагчийн порц нэмнэ («Уусгагч нэмэх»)", "Сэгсэрч, даралтыг гаргана («Сэгсрэх» — дарж барина)", "Давхаргууд ялгарахад доод давхаргыг юүлнэ («Ялгах»)", "Үлдэгдэл концентрацыг бүртгэнэ («Бүртгэх»)", "Бүх порцоор давтаж, нэг ба олон удаагийн үр дүнг харьцуулна"],
    params: [{ k: "sol", n: "Уусгагч", opts: Object.entries(SV).map(([kk, v]) => [kk, `${v[0]} (K ≈ ${v[1]}, ρ ${v[2]})`]), v: "hex" }, { k: "vt", n: "Уусгагчийн нийт эзэлхүүн", u: "мл", min: 10, max: 60, step: 5, v: 30 }, { k: "n", n: "Порцын тоо", min: 1, max: 5, step: 1, v: 3 }],
    actions: [{ k: "add", n: "Уусгагч нэмэх", pri: true, icon: "plus" }, { k: "shake", n: "Сэгсрэх", hold: true, icon: "shuffle" }, { k: "sep", n: "Ялгах", icon: "drop" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Зарцуулсан уусгагч, мл", y: "Ялгасан I₂, %", type: "both", yr: [0, 100], series: [1, 2, 3, 4, 5].map((n) => ({ n: `n=${n}` })) },
    cols: ["n", "Порц №", "V порц, мл", "C усанд, мг/л", "Ялгасан, %", "K"],
    view: { pos: [0.6, 4.4, 11.5], target: [-0.3, 2.3, 0] },
    reset() { init(); X.plotClear(); X.result(null); X.step(0); render(); },
    onParam(kk) { init(); if (kk === "sol") { X.plotClear(); X.tag(bt, `${S()[0]} — органик уусгагч`); } X.result(null); render(); },
    onAction: (kk, d) => act(kk, d),
    tick(dt) {
      ph += dt;
      if (holding && Vo) { shT += dt; const mt = mAq + mOr, eq = mt * VA / (VA + S()[1] * Vo); mAq += (eq - mAq) * (1 - Math.exp(-dt * 1.6)); mOr = mt - mAq; emul = 1; }
      else if (emul > 0) emul = Math.max(0, emul - dt / 2.2);
      if (drain > 0) { drain -= dt / 1.6; if (Math.random() < 0.5) X.drop([fx0, fy - 0.02, 0], 0.3, S()[2] > 1 ? S()[3] : "#fde68a");
        if (drain <= 0) { drain = 0; if (mOr > 0 && mAq > 0) Kexp = (mOr / Vo) / (mAq / VA) * (1 + X.noise(0.03)); ext += mOr; Vo = 0; mOr = 0; k++; X.plot(X.p.n - 1, +used.toFixed(1), +(ext / M0 * 100).toFixed(1)); X.note(`Порц ${k}: нийт ${(ext / M0 * 100).toFixed(1)}% ялгагдлаа`); X.sync(); } }
      scrAcc += dt; if (scrAcc > 0.05) { scrAcc = 0; render(); }
    },
    read: () => [["C(I₂) усанд", cAq().toFixed(1), "мг/л"], ["Ялгасан", (ext / M0 * 100).toFixed(1), "%"], ["Порц", `${k}/${X.p.n}`], ["Юүлүүрт уусгагч", Vo.toFixed(1), "мл"], ["Онол (бүгд)", theo(X.p.n, X.p.vt).toFixed(1), "%"]],
    busy: () => holding || drain > 0,
    snap: () => ({ mAq: +mAq.toFixed(4), Vo, mOr: +mOr.toFixed(4), k, used, ext: +ext.toFixed(4), shT: +shT.toFixed(2) }),
    load(s) { if (!s) return; ({ mAq, Vo, mOr, k, used, ext, shT } = Object.assign({ mAq, Vo, mOr, k, used, ext, shT }, s)); render(); },
  };
}

/* ---- cryst: талсжилт ---- */
function sepCryst(X) {
  const TS = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
  // [нэр, уусах чадвар г/100 г ус, талст дахь усгүй давсны хувь, уусмалын өнгө, талстын өнгө, хэлбэр [x,y,z]]
  const SL = { kno3: ["KNO₃", [13.3, 20.9, 31.6, 45.8, 63.9, 85.5, 110, 138, 169, 202, 246], 1, "#eef6ff", "#f8fafc", [0.4, 0.4, 2.2]], nacl: ["NaCl", [35.7, 35.8, 36, 36.3, 36.6, 37, 37.3, 37.8, 38.4, 39, 39.8], 1, "#eef6ff", "#ffffff", [1, 1, 1]], cuso4: ["CuSO₄·5H₂O", [14.3, 17.4, 20.7, 25, 28.5, 33.3, 40, 47, 55, 64.2, 75.4], 0.639, "#3b82f6", "#1d4ed8", [1.2, 0.7, 1]] };
  const Sl = () => SL[X.p.salt], sol = (T) => interp(TS, Sl()[1], T);
  /* ---- 3D ---- */
  const HP = [-2.8, 0.68, 0], IB = [0.2, 0.25, 0.2];
  const hp = X.hotplate(); X.add(hp.g, HP[0], 0, 0); X.tag(hp.g, "Халаагч");
  const bk = X.vessel("beaker", { r: 0.6, h: 1.3, level: 0.55, op: 0.4 }); X.add(bk.g, HP[0], HP[1], 0); X.tag(bk.g, "Химийн аяга — 100 г ус + давс");
  const th = X.cyl(0.03, 0.03, 1.9, X.glass()); th.position.set(0.3, 0.15, -0.1); th.rotation.z = -0.15; bk.g.add(th); const tr = X.cyl(0.012, 0.012, 1, "#dc2626"); tr.position.set(0.3, 0.18, -0.1); tr.rotation.z = -0.15; bk.g.add(tr);
  X.tag(X.add(X.cyl(1.15, 1.0, 0.85, X.glass(), { open: true }), IB[0], 0, IB[2]), "Мөсөн ванн").renderOrder = 2; X.add(X.cyl(1.08, 0.98, 0.5, "#bfdbfe", { op: 0.45 }), IB[0], 0.03, IB[2]);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; X.add(X.box(0.22, 0.2, 0.22, "#f0f9ff", { op: 0.8 }), IB[0] + Math.cos(a) * 0.85, 0.42, IB[2] + Math.sin(a) * 0.85, a); }
  const NC = 70, cM = dmat(X, "#f8fafc", { r: 0.2 }), im = new X.T.InstancedMesh(new X.T.BoxGeometry(0.05, 0.05, 0.05), cM, NC); bk.g.add(im);
  const CP = Array.from({ length: NC }, () => { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.5; return [Math.cos(a) * r, Math.sin(a) * r, Math.random() * 3.14, 0.6 + Math.random() * 0.8]; }), m4 = new X.T.Matrix4(), q4 = new X.T.Quaternion(), e4 = new X.T.Euler(), v4 = new X.T.Vector3(), s4 = new X.T.Vector3();
  X.tag(X.add(X.vessel("flask", { r: 0.6, h: 1.4, level: 0.15, color: "#e0f2fe", op: 0.4 }).g, 2.9, 0, 0.2), "Бунзений колбо (вакуум шүүлт)");
  const bf = X.add(X.lathe([[0.12, 0], [0.12, 0.35], [0.5, 0.45], [0.55, 0.95], [0.5, 0.95], [0.46, 0.5], [0, 0.5]], "#f5f5f4", { r: 0.35 }), 2.9, 1.4, 0.2); X.tag(bf, "Бюхнерийн юүлүүр");
  const cake = X.add(X.cyl(0.45, 0.45, 0.2, cM), 2.9, 1.92, 0.2); cake.scale.y = 0.01;
  const lbl = X.label("", [HP[0], 3.0, 0], { cls: "big" }), lm = X.label("", [2.9, 2.8, 0.2]);
  /* ---- төлөв ---- */
  let T, st, mcr, ncr, pos, got, scrAcc = 0, lastT = 999, SPD = 20; // st: 0 хүйтэн, 1 халааж байна, 2 хөргөж байна; 1 с = 20 с
  const AW = () => { const f = Sl()[2], m = X.p.m; return [f * m, 100 + (1 - f) * m]; }; // усгүй давс, ус (г)
  const eqx = (Tc) => { const [A, W] = AW(), f = Sl()[2], s = sol(Tc) / 100; return clamp((A - s * W) / (f - s * (1 - f)), 0, X.p.m); };
  const conc = () => { const [A, W] = AW(), f = Sl()[2]; return (A - f * mcr) / (W - (1 - f) * mcr) * 100; };
  function render() {
    const s = Sl(), big = Math.cbrt(mcr / Math.max(1, ncr)) * 0.9, show = Math.min(NC, ncr);
    for (let i = 0; i < NC; i++) { const [x, z, a, k] = CP[i], sc = i < show && mcr > 0.05 ? big * k : 0; e4.set(0, a, s[5][2] > 1.5 ? 1.3 : 0); q4.setFromEuler(e4); v4.set(x, 0.08 + sc * 0.02 + (i % 3) * 0.03 * Math.min(1, mcr / 30), z); s4.set(sc * s[5][0], sc * s[5][1], sc * s[5][2]); m4.compose(v4, q4, s4); im.setMatrixAt(i, m4); }
    im.instanceMatrix.needsUpdate = true; cM.setHex(s[4]);
    bk.setColor(X.p.salt === "cuso4" ? mix("#bfdbfe", "#1d4ed8", clamp(conc() / 60, 0, 1)) : "#eef6ff", X.p.salt === "cuso4" ? 0.7 : 0.4);
    bk.g.position.set(HP[0] + (IB[0] - HP[0]) * pos, HP[1] + (IB[1] - HP[1]) * pos + Math.sin(pos * Math.PI) * 1.2, IB[2] * pos);
    tr.scale.y = 0.1 + T / 100 * 1.6; hp.set(st === 1 ? 0.8 : 0); cake.scale.y = got ? clamp(got / 120, 0.05, 1.6) : 0.01;
    lbl.set(`T = ${T.toFixed(1)} °C`); lm.set(got ? `Талст ${got.toFixed(1)} г` : "");
  }
  function init() { T = 20; st = 0; pos = 0; got = 0; ncr = 0; mcr = eqx(20); if (mcr > 0) ncr = 40; lastT = 999; }
  function curve() { X.plotSet(0, TS.map((t, i) => [t, Sl()[1][i]])); X.plotSet(1, []); }
  return {
    title: "Талсжилт: уусах чадварын муруй, хөргөх талсжилтын гарц",
    goal: "Халуун ханасан уусмалыг хөргөж талсжуулах, уусах чадварын муруйгаар талстын онолын гарцыг тооцоолж туршилтын гарцтай харьцуулах; хөргөлтийн хурд талстын хэмжээнд нөлөөлөхийг ажиглах.",
    kit: ["KNO₃, NaCl, CuSO₄·5H₂O", "Химийн аяга 250 мл, 100 г нэрмэл ус", "Халаагч, термометр", "Мөсөн ванн", "Бюхнерийн юүлүүр, Бунзений колбо, шүүлтүүр цаас", "Техникийн жин"],
    theory: "<p>Уусах чадвар S(T) — 100 г усанд уусах давсны хамгийн их масс. KNO₃-ийнх температураас хүчтэй хамаарна (20 °C-д 31.6 г, 80 °C-д 169 г), NaCl-ийнх бараг хамаарахгүй — тиймээс NaCl-ийг хөргөж биш, <b>ууршуулж</b> талсжуулна.</p><p>Хөргөхөд уусмал хэт ханаж, төв үүсэж, талст ургана. Гарц (усгүй давс): <b>m = m<sub>ус</sub>·(S<sub>халуун</sub> − S<sub>хүйтэн</sub>)/100</b>. Талст ус агуулдаг бол (CuSO₄·5H₂O, давсны хувь 63.9%) усны балансыг тооцно.</p><p>Удаан хөргөхөд цөөн, том; хурдан хөргөхөд олон, жижиг талст үүснэ.</p>",
    safety: "Халуун аягыг хавчуураар барина. CuSO₄ хортой — бээлий; KNO₃ исэлдүүлэгч — шатамхай бодисоос хол.",
    steps: ["100 г усанд давсаа хийнэ (бэлэн)", "80 °C хүртэл халааж бүрэн уусгана («Халаах»)", "Хөргөж талсжуулна («Хөргөх»)", "Температур, уусмал дахь концентрацыг бүртгэнэ («Бүртгэх»)", "Талстыг шүүж, хатааж жигнэнэ («Шүүх, жигнэх»)", "Онолын гарцтай харьцуулна"],
    params: [{ k: "salt", n: "Давс", opts: Object.entries(SL).map(([k, v]) => [k, v[0]]), v: "kno3" }, { k: "m", n: "Давсны масс (100 г усанд)", u: "г", min: 20, max: 180, step: 5, v: 120 }, { k: "tc", n: "Хөргөх температур", u: "°C", min: 0, max: 40, step: 5, v: 20 }, { k: "fast", n: "Мөсөн ваннд хурдан хөргөх", bool: true, v: false }],
    actions: [{ k: "heat", n: "Халаах", pri: true, icon: "fire" }, { k: "cool", n: "Хөргөх", icon: "drop" }, { k: "filt", n: "Шүүх, жигнэх", icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "T, °C", y: "г давс / 100 г ус", xr: [0, 100], series: [{ n: "Уусах чадвар", c: "#2563eb" }, { n: "Уусмал", c: "#e11d48" }] },
    cols: ["T, °C", "S(T), г/100 г", "Уусмалд, г/100 г", "Талст, г"],
    view: { pos: [0.2, 4.4, 11.5], target: [0, 1.4, 0] },
    reset() { init(); X.result(null); X.step(0); curve(); render(); },
    onParam(k) { if (k === "salt" || k === "m") { init(); X.result(null); curve(); } render(); },
    onAction(k) {
      if (k === "heat") { if (got) return X.note("Талстыг шүүсэн — «Эхнээс» дарна уу"); st = 1; X.step(1); }
      else if (k === "cool") { if (got) return; if (T < 40) return X.note("Эхлээд халааж уусгана уу", true); if (mcr > 0.5) X.note(`${mcr.toFixed(0)} г давс уусаагүй үлдсэн — энэ температурт ханасан`, true); st = 2; X.step(2); }
      else if (k === "filt") { if (got) return; if (st !== 2 || T > X.p.tc + 3) return X.note("Эхлээд тогтоосон температур хүртэл хөргөнө үү", true); got = mcr * (0.95 + X.noise(0.01)); const th = eqx(X.p.tc); X.step(4); X.step(5);
        X.result(`${Sl()[0]}: ${X.p.m} г давсыг 80 °C-д уусгаж ${X.p.tc} °C хүртэл хөргөхөд онолоор <b>${th.toFixed(1)} г</b> талст ялгарна; шүүж жигнэхэд <b>${got.toFixed(1)} г</b> (${th > 0.5 ? (got / th * 100).toFixed(0) + "%" : "—"}, анхны давсны ${(got / X.p.m * 100).toFixed(0)}%). ${X.p.salt === "nacl" ? "NaCl-ийн уусах чадвар температураас бараг хамаарахгүй тул хөргөж талсжуулах гарц маш бага — ууршуулна." : X.p.fast ? "Хурдан хөргөсөн тул олон жижиг талст үүссэн." : "Удаан хөргөсөн тул цөөн, том талст ургасан."}`); mcr = 0; X.sync(); }
      else if (k === "rec") { X.row([+T.toFixed(1), +sol(T).toFixed(1), +conc().toFixed(1), +mcr.toFixed(1)]); X.step(3); X.sync(); }
    },
    tick(dt) {
      const h = dt * SPD;
      if (st === 1) { T = Math.min(80, T + h * 0.35); if (T >= 80) { st = 0; X.note(mcr > 0.5 ? "80 °C — давсны хэсэг уусаагүй үлдлээ" : "80 °C — давс бүрэн ууслаа"); } }
      else if (st === 2) { T += (X.p.tc - T) * (1 - Math.exp(-h * (X.p.fast ? 0.012 : 0.004))); if (Math.abs(T - X.p.tc) < 0.3) T = X.p.tc; }
      pos += ((st === 2 && X.p.fast ? 1 : 0) - pos) * (1 - Math.exp(-dt * 2.5));
      if (!got) { const eq = eqx(T); if (eq < mcr) mcr += (eq - mcr) * (1 - Math.exp(-h * 0.05)); else if (eq > mcr + 0.01) { const ss = conc() / sol(T); if (ncr === 0 && ss > 1.04) ncr = X.p.fast ? 70 : 14; if (ncr > 0) mcr += (eq - mcr) * (1 - Math.exp(-h * (X.p.fast ? 0.04 : 0.015))); } if (mcr < 0.02 && st === 1) ncr = 0; }
      if (st && Math.abs(T - lastT) >= 2) { lastT = T; X.plot(1, +T.toFixed(1), +conc().toFixed(1)); }
      scrAcc += dt; if (scrAcc > 0.08) { scrAcc = 0; render(); }
    },
    read: () => [["Температур", T.toFixed(1), "°C"], ["Уусах чадвар", sol(T).toFixed(1), "г/100 г"], ["Уусмалд", conc().toFixed(1), "г/100 г"], ["Талст", (got || mcr).toFixed(1), "г"], ["Онолын гарц", eqx(X.p.tc).toFixed(1), "г"]],
    busy: () => st > 0 && Math.abs(T - (st === 1 ? 80 : X.p.tc)) > 0.4,
    snap: () => ({ T: +T.toFixed(2), st, mcr: +mcr.toFixed(3), ncr, got: +got.toFixed(2) }),
    load(s) { if (!s) return; T = s.T ?? T; st = s.st || 0; mcr = s.mcr ?? mcr; ncr = s.ncr || 0; got = s.got || 0; render(); },
  };
}

/* ---- filter: коагуляци + элс/нүүрсний шүүлтүүр ---- */
function sepFilter(X) {
  /* ---- 3D ---- */
  const raw = X.vessel("beaker", { r: 0.85, h: 1.8, level: 0.8, color: "#a8a29e", op: 0.8 }); X.add(raw.g, -4.6, 0, 0); X.tag(raw.g, "Түүхий ус (булингартай)");
  const jar = X.vessel("beaker", { r: 0.7, h: 1.5, level: 0.8, color: "#a8a29e", op: 0.7 }); X.add(jar.g, -2.5, 0, 0.2); X.tag(jar.g, "Флокуляцийн сав — коагулянттай хутгана");
  X.add(X.rbox(0.9, 0.4, 0.7, 0.06, "#475569"), -2.5, 2.5, 0.2); X.add(X.cyl(0.05, 0.05, 2.6, "#c7ccd4", { m: 0.85 }), -3.35, 0, -0.3); X.add(X.box(0.9, 0.08, 0.1, "#94a3b8"), -2.95, 2.6, -0.3);
  const shaft = X.add(X.cyl(0.03, 0.03, 2.0, "#cbd5e1", { m: 0.9 }), -2.5, 0.5, 0.2), pad = X.box(0.7, 0.28, 0.03, "#cbd5e1", { m: 0.8 }); shaft.add(pad);
  const fgp = new X.T.Group(); fgp.position.set(-2.5, 1.2, 0.2); fgp.rotation.x = Math.PI; X.g.add(fgp); const floc = X.bubbles({ parent: fgp, r: 0.55, y0: 0, y1: 1.05, size: 0.03, n: 40, speed: 0.35, color: "#78716c" });
  X.tag(X.add(X.bottle({ label: "Хөнөөр", color: "#f5f5f4", h: 0.9, r: 0.3 }), -3.6, 0, 1.6), "Коагулянт — хөнгөн цагааны сульфат (хөнөөр) 1%");
  const cxF = 0.3; X.tag(X.add(X.cyl(0.55, 0.55, 4.4, X.glass(), { open: true }), cxF, 0.5, 0), "Шүүлтүүрийн багана").renderOrder = 2; X.add(X.cyl(0.6, 0.6, 0.5, "#64748b", { m: 0.4 }), cxF, 0, 0);
  X.tag(X.add(X.cyl(0.52, 0.52, 0.5, "#9ca3af", { r: 0.95 }), cxF, 0.5, 0), "Хайрга (тулгуур давхарга)"); X.tag(X.add(X.cyl(0.52, 0.52, 1.5, "#d6b77a", { r: 0.95 }), cxF, 1.0, 0), "Кварцын элс 0.5–1 мм");
  X.tag(X.add(X.cyl(0.52, 0.52, 0.8, "#1c1917", { r: 0.95 }), cxF, 2.5, 0), "Идэвхжүүлсэн нүүрс (мөхлөгт)"); const wM = dmat(X, "#a8a29e", { op: 0.6 }), wtop = X.add(X.cyl(0.52, 0.52, 1, wM), cxF, 3.3, 0);
  const pmp = X.device({ w: 1.2, h: 0.9, d: 1.0, label: "Насос", screen: false }); X.add(pmp.g, -1.1, 0, 1.0); const rot = X.add(X.cyl(0.28, 0.28, 0.08, "#1f2937"), -1.1, 0.5, 1.52); rot.rotation.x = Math.PI / 2; X.add(X.box(0.5, 0.06, 0.03, "#f59e0b"), 0, 0, 0).position.set(0, 0.04, 0); rot.add(X.box(0.5, 0.03, 0.06, "#f59e0b"));
  X.add(X.tube([[-2.3, 1.0, 0.5], [-1.6, 1.7, 1.2], [-1.1, 0.95, 1.5], [-0.4, 2.5, 0.9], [cxF, 5.1, 0.2], [cxF, 4.75, 0]], 0.04, "#e2e8f0", { seg: 60 }));
  X.add(X.tube([[cxF + 0.6, 0.3, 0], [1.4, 0.3, 0.3], [2.0, 1.5, 0.4], [2.0, 1.35, 0.4]], 0.04, "#e2e8f0"));
  const out = X.vessel("beaker", { r: 0.6, h: 1.2, level: 0.1, color: "#e0f2fe", op: 0.4 }); X.add(out.g, 2.0, 0, 0.4); X.tag(out.g, "Шүүгдсэн ус");
  const tm = X.device({ w: 1.9, h: 1.2, d: 1.4, label: "Турбидиметр", screen: { w: 1.4, h: 0.45, y: 0.82 } }); X.add(tm.g, 4.2, 0, 0); X.tag(tm.g, "Булингар хэмжигч (нефелометр, NTU)");
  const lbl = X.label("", [2.0, 1.8, 0.4], { cls: "big" });
  /* ---- загвар ---- */
  let on, tmn, load, outN, vol, scrAcc = 0, ph = 0;
  const Dopt = () => 8 + 0.18 * X.p.t0, wd = () => 6 + 0.12 * X.p.t0, cg = () => Math.exp(-(((X.p.d - Dopt()) / wd()) ** 2));
  const settled = () => X.p.t0 * (0.8 - 0.75 * cg()), hl = () => 0.25 * X.p.v / 5 + load * 0.0009;
  const target = () => { const rf = 1 - (0.95 - 0.03 * X.p.v) * (0.7 + 0.3 * cg()); return settled() * rf * (1 + Math.max(0, hl() - 2) * 2) + 0.08; };
  const pH = () => 7.6 - 0.012 * X.p.d;
  function render() { const t0 = X.p.t0, tc = (n) => mix("#e0f2fe", "#8a7f72", clamp(Math.log10(1 + n) / 2.4, 0, 1)); raw.setColor(tc(t0), 0.45 + 0.4 * clamp(t0 / 200, 0, 1)); jar.setColor(tc(settled() + (t0 - settled()) * 0.3), 0.6); wM.setHex(tc(settled()));
    out.setColor(tc(outN), 0.3 + 0.4 * clamp(outN / 40, 0, 1)); out.setLevel(clamp(0.1 + vol / 40, 0.1, 0.9)); wtop.scale.y = clamp(0.5 + hl() * 0.2, 0.5, 1.25); floc.set(on ? cg() * 0.9 : cg() * 0.3);
    tm.scr.set([`${outN.toFixed(2)} NTU`, on ? "хэмжиж байна" : "зогссон"]); lbl.set(`${outN.toFixed(2)} NTU`); }
  return {
    title: "Ус цэвэрлэгээ: коагуляци ба элс–нүүрсний шүүлтүүр",
    goal: "Булингартай усанд коагулянтын (хөнөөр) оновчтой тунг олж, элс–идэвхжүүлсэн нүүрсний шүүлтүүрээр шүүн гарах усны булингар (NTU), цэвэрлэгээний үр ашиг, шүүлтийн хурдны нөлөөг тодорхойлох.",
    kit: ["Түүхий ус 10 л", "Хөнгөн цагааны сульфат 1% уусмал", "Флокулятор (хутгуур)", "Шүүлтүүрийн багана: хайрга, элс, идэвхжүүлсэн нүүрс", "Перистальт насос", "Турбидиметр, pH-метр"],
    theory: "<p>Булингар үүсгэгч коллоид хэсгүүд сөрөг цэнэгтэй тул тунадаггүй. <b>Коагулянт</b> Al³⁺ цэнэгийг саармагжуулж Al(OH)₃ бөөгнөрөл (флок) үүсгэн хэсгүүдийг барина. Тун бага бол саармагжилт дутуу, хэт их бол хэсгүүд эерэгээр дахин цэнэглэгдэж (рестабилизаци) булингар эргэж өснө — <b>оновчтой тун</b>-г сав туршилтаар олно.</p><p>Шүүлтүүр: элс флокыг барина, идэвхжүүлсэн нүүрс органик бодис, өнгө, үнэрийг адсорбцлоно. Шүүлтийн хурд v = Q/A (м/ц) их бол нэвт гарна. Үр ашиг <b>E = (NTU₀ − NTU)/NTU₀·100%</b>. Шүүлтүүр бөглөрөхөд түрэлтийн алдагдал өсч, буцааж угаана. ДЭМБ: ундны ус &lt; 1 NTU.</p>",
    safety: "Хөнөөрийн уусмал хүчиллэг — нүднээс хамгаална. Түүхий усыг уухгүй, ажлын дараа гараа угаана.",
    steps: ["Түүхий усны булингарыг хэмжинэ (бэлэн)", "Коагулянтын тунг сонгож хутгана", "Насосыг асааж шүүлтүүрээр шүүнэ", "Гарах усны булингар тогтворжиход бүртгэнэ («Бүртгэх»)", "Тунг өөрчилж 4+ удаа давтан оновчтой тунг олно", "Шүүлтийн хурдны нөлөөг шалгаж дүгнэнэ"],
    params: [{ k: "t0", n: "Түүхий усны булингар", u: "NTU", min: 10, max: 300, step: 10, v: 80 }, { k: "d", n: "Хөнөөрийн тун", u: "мг/л", min: 0, max: 80, step: 2, v: 10 }, { k: "v", n: "Шүүлтийн хурд", u: "м/ц", min: 2, max: 15, step: 1, v: 5 }],
    actions: [{ k: "pump", n: "Насос асаах", pri: true, icon: "play" }, { k: "wash", n: "Буцааж угаах", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хөнөөрийн тун, мг/л", y: "Гарах булингар, NTU", type: "scatter", logy: true, yr: [0.1, 100], xr: [0, 80], lines: [{ y: 1, n: "ДЭМБ < 1 NTU", c: "#16a34a" }] },
    cols: ["Тун, мг/л", "v, м/ц", "NTU орох", "NTU гарах", "Үр ашиг, %", "pH"],
    view: { pos: [0.2, 4.6, 13.5], target: [-0.2, 2.0, 0] },
    reset() { on = false; tmn = 0; load = 0; vol = 0; outN = X.p.t0; X.plotClear(); X.result(null); X.step(0); X.act("pump", { n: "Насос асаах", on: false }); render(); },
    onParam(k) { if (k === "d") X.step(1); render(); },
    onAction(k) {
      if (k === "pump") { on = !on; X.act("pump", { n: on ? "Насос зогсоох" : "Насос асаах", on }); if (on) X.step(2); }
      else if (k === "wash") { load = 0; vol = 0; X.note("Шүүлтүүрийг буцааж угаалаа — түрэлтийн алдагдал буурлаа"); }
      else if (k === "rec") { if (tmn < 3) return X.note("Насосыг асааж гарах ус тогтворжихыг хүлээнэ үү", true); const o = Math.max(0.05, outN * (1 + X.noise(0.03)));
        X.row([X.p.d, X.p.v, X.p.t0, +o.toFixed(2), +((1 - o / X.p.t0) * 100).toFixed(1), +pH().toFixed(2)]); X.plot(0, X.p.d, +o.toFixed(2)); X.step(3);
        const rs = X.rows.filter((r) => r[2] === X.p.t0), ds = new Set(rs.map((r) => r[0]));
        if (ds.size >= 4) { const b = rs.reduce((a, c) => (c[3] < a[3] ? c : a)); X.step(4); if (new Set(rs.map((r) => r[1])).size > 1) X.step(5);
          X.result(`Оновчтой тун ≈ <b>${b[0]} мг/л</b>: гарах булингар <b>${b[3]} NTU</b> (үр ашиг ${b[4]}%) — ${b[3] < 1 ? "ДЭМБ-ын &lt; 1 NTU шаардлага хангана" : "1 NTU-ээс их: шүүлтийн хурдыг бууруул"}. Тун бага үед флок үүсэхгүй, хэт их үед рестабилизаци болж булингар эргэж өснө; pH ${pH().toFixed(1)} хүртэл буурна${X.p.d > 2 * Dopt() ? ", үлдэгдэл Al өснө" : ""}.`); }
        else X.result(`Гарах булингар ${o.toFixed(2)} NTU (үр ашиг ${((1 - o / X.p.t0) * 100).toFixed(1)}%). Оновчтой тунг олохын тулд 4+ өөр тунгаар бүртгэнэ үү (одоо ${ds.size}).`);
        X.sync(); }
    },
    tick(dt) {
      ph += dt; shaft.rotation.y += dt * 4;
      if (on) { const h = dt * 1; tmn += h; load += settled() * X.p.v * h * 0.25; vol += h; outN += (target() - outN) * (1 - Math.exp(-h / 2.2)); rot.rotation.z -= dt * 6; if (Math.random() < 0.35) X.drop([2.0, 1.33, 0.4], Math.max(0.2, out.y), "#bae6fd"); if (hl() > 2.4 && Math.random() < 0.01) X.note("Түрэлтийн алдагдал их — шүүлтүүр бөглөрч, булингар нэвт гарч байна. Буцааж угаана уу", true); }
      scrAcc += dt; if (scrAcc > 0.12) { scrAcc = 0; render(); }
    },
    read: () => [["NTU орох", X.p.t0, "NTU"], ["Тунасны дараа", settled().toFixed(1), "NTU"], ["NTU гарах", outN.toFixed(2), "NTU"], ["Түрэлтийн алдагдал", hl().toFixed(2), "м"], ["pH", pH().toFixed(2)], ["Хугацаа", tmn.toFixed(0), "мин"]],
    busy: () => on,
    snap: () => ({ on, tmn: +tmn.toFixed(1), load: +load.toFixed(1), outN: +outN.toFixed(3) }),
    load(s) { if (!s) return; on = !!s.on; tmn = s.tmn || 0; load = s.load || 0; outN = s.outN ?? outN; X.act("pump", { n: on ? "Насос зогсоох" : "Насос асаах", on }); render(); },
  };
}

/* ---- dry: чийг хэмжигч, хатаалтын муруй ---- */
function sepDry(X) {
  // [нэр, чийг (нойтон суурь), X_кр, N_c (1/мин, 105 °C, 2 мм), задралын мэдрэг чанар, нойтон өнгө, хуурай өнгө]
  const SM = { veg: ["Хулууны зүсмэл", 0.9, 4.0, 0.55, 0.6, "#fb923c", "#b45309"], meat: ["Үхрийн мах (борц)", 0.72, 1.2, 0.18, 1.0, "#be123c", "#4a1d1d"], bread: ["Талх", 0.38, 0.35, 0.06, 0.8, "#fde68a", "#b08d57"], flour: ["Улаан буудайн гурил", 0.14, 0.2, 0.014, 0.3, "#fefce8", "#f5f0d8"] };
  const s = () => SM[X.p.smp], M0 = 5;
  /* ---- 3D ---- */
  X.add(X.rbox(2.4, 0.6, 2.8, 0.1, "#e7ebf1", { r: 0.5 }), -1.8, 0, 0); const scr = X.screen(1.5, 0.75, { px: 320 }); scr.mesh.position.set(-1.8, 0.62, 0.95); scr.mesh.rotation.x = -1.1; X.g.add(scr.mesh);
  X.tag(scr.mesh, "Чийг хэмжигчийн дэлгэц — масс, чийг %, хатаалтын муруй");
  X.add(X.cyl(0.75, 0.75, 0.12, "#94a3b8", { m: 0.6 }), -1.8, 0.6, -0.5); X.tag(X.add(X.cyl(0.6, 0.6, 0.03, "#e5e7eb", { m: 0.9, r: 0.25 }), -1.8, 0.74, -0.5), "Хөнгөн цагаан таваг");
  const smM = dmat(X, "#fb923c", { r: 0.8 }), smp = X.add(X.cyl(0.5, 0.5, 0.2, smM), -1.8, 0.77, -0.5);
  const lid = new X.T.Group(); lid.position.set(-1.8, 0.85, -1.35); X.g.add(lid); const lb = X.rbox(1.9, 0.5, 1.7, 0.12, "#475569", { r: 0.4 }); lb.position.set(0, 0, 0.85); lid.add(lb); X.tag(lb, "Халаагч таг (галоген чийдэн)");
  const hM = dmat(X, "#451a03", { e: "#fb923c", ei: 0 }), ring = new X.T.Mesh(new X.T.TorusGeometry(0.5, 0.05, 8, 40), hM); ring.rotation.x = Math.PI / 2; ring.position.set(0, -0.02, 0.85); lid.add(ring);
  const vp = X.bubbles({ x: -1.8, z: -0.5, r: 0.45, y0: 0.9, y1: 2.4, size: 0.035, n: 30, speed: 0.8, color: "#f8fafc" });
  const ov = X.add(X.rbox(2.6, 2.6, 2.0, 0.1, "#d8dee8", { r: 0.5 }), 2.2, 0, -0.5); X.tag(ov, "Хатаах шүүгээ 105 °C (жишиг арга)"); X.add(X.box(1.6, 1.5, 0.02, "#1e293b", { op: 0.7 }), 1.95, 0.7, 0.51); X.add(X.box(1.5, 0.04, 0.02, "#cbd5e1"), 1.95, 1.4, 0.53);
  X.tag(X.add(X.lathe([[0, 0], [0.6, 0], [0.7, 0.5], [0.72, 0.9], [0.5, 1.25], [0.12, 1.35], [0.12, 1.5]], X.glass()), 4.6, 0, 0.6), "Эксикатор — хөргөхөд чийг татуулахгүй").renderOrder = 2; X.add(X.cyl(0.6, 0.6, 0.12, "#bae6fd", { op: 0.5 }), 4.6, 0.25, 0.6);
  const lbl = X.label("", [-1.8, 2.2, -0.4], { cls: "big" });
  /* ---- загвар ---- */
  let on, t, Xd, md, dec, hist, rate, done, lastP, stable, scrAcc = 0, cst;
  const X0 = () => s()[1] / (1 - s()[1]), Nc = () => s()[3] * Math.max(0.05, (X.p.T - 35) / 70) * 2 / X.p.th;
  const mass = () => md * (1 + Xd) - dec, MC = () => (M0 - mass()) / M0 * 100;
  function init() { on = false; t = 0; md = M0 * (1 - s()[1]); Xd = X0(); dec = 0; hist = []; rate = 0; done = false; lastP = 1e9; stable = 0; cst = null; }
  function draw() { scr.set((c, W, H) => { c.fillStyle = "#7dffb2"; c.font = "700 30px ui-monospace, Consolas, monospace"; c.textBaseline = "top"; c.fillText(`${mass().toFixed(3)} г`, 10, 6); c.textAlign = "right"; c.fillText(`${MC().toFixed(2)} %`, W - 10, 6); c.textAlign = "left"; c.font = "600 17px ui-monospace, monospace"; c.fillText(`${X.p.T} °C  ${mmss(t * 60)}  ${done ? "ТӨГСӨВ" : on ? "ХАТААЖ БАЙНА" : "БЭЛЭН"}`, 10, 42);
    c.strokeStyle = "#1f5a3f"; c.strokeRect(10, 68, W - 20, H - 78); if (hist.length > 1) { const tm = Math.max(5, hist[hist.length - 1][0]); c.strokeStyle = "#7dffb2"; c.lineWidth = 2.5; c.beginPath(); hist.forEach(([a, b], i) => { const px = 10 + a / tm * (W - 20), py = H - 10 - b / Math.max(1, s()[1] * 105) * (H - 82); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); } }); }
  function render() { const f = clamp(1 - Xd / X0(), 0, 1); smM.setHex(mix(s()[5], dec > 0.02 ? "#1c1917" : s()[6], dec > 0.02 ? clamp(f * 0.6 + dec * 4, 0, 1) : f)); smp.scale.set(1 - 0.15 * f, clamp(X.p.th / 4 * (1 - 0.6 * f), 0.08, 2), 1 - 0.15 * f);
    lid.rotation.x += ((on ? 0 : -1.15) - lid.rotation.x) * 0.2; hM.glow("#fb923c", on ? 1 + X.p.T / 80 : 0); vp.set(on ? clamp(rate / 0.3, 0, 1) : 0); lbl.set(`${MC().toFixed(2)} % · ${mass().toFixed(3)} г`); draw(); }
  function conclude() { const tr = s()[1] * 100, mc = MC(), xc = s()[2];
    return `${s()[0]}: чийг <b>${mc.toFixed(2)}%</b> (нойтон суурь; жишиг арга 105 °C-д ${tr.toFixed(1)}%), хугацаа ${t.toFixed(0)} мин. ${X0() > xc ? `Тогтмол хурдны үе ${cst != null ? "0–" + cst.toFixed(0) + " мин" : ""} (N<sub>c</sub> ≈ ${Nc().toFixed(3)} кг/(кг·мин)), X<sub>кр</sub> ≈ ${xc} кг/кг-аас доош <b>буурах хурдны үе</b> (дотоод диффуз хязгаарлана).` : "Анхны чийг X<sub>кр</sub>-ээс бага тул бүхэлдээ буурах хурдны үе."}${dec > 0.02 ? ` ⚠️ ${X.p.T} °C-д задрал (өөх, сахар) явагдаж чийг ${(dec / M0 * 100).toFixed(1)}%-иар хэтрүүлэн гарлаа — температурыг бууруул.` : Math.abs(mc - tr) < 0.6 ? " Жишиг аргатай сайн таарч байна." : ""}`; }
  return {
    title: "Хатаалт ба чийг: галоген чийг хэмжигч, хатаалтын хурдны муруй",
    goal: "Хүнсний дээжийн чийгийг (%) жингийн алдагдлаар тодорхойлж, хатаалтын хурдны муруйгаас тогтмол ба буурах хурдны үе, критик чийгийг олох; температур, зузааны нөлөөг судлах.",
    kit: ["Галоген чийг хэмжигч (0.001 г)", "Хөнгөн цагаан таваг", "Дээж 5 г (жигд зузаантай тараана)", "Хатаах шүүгээ 105 °C, бюкс", "Эксикатор (силикагель)", "Хутга, хавчуур"],
    theory: "<p>Чийг (нойтон суурь): <b>W = (m₀ − m)/m₀·100%</b>; хуурай суурь: X = m<sub>ус</sub>/m<sub>хуурай</sub> (кг/кг).</p><p><b>Тогтмол хурдны үе</b>: гадаргуу нойтон, ууршилт гадны дулаан солилцоогоор хязгаарлагдана: −dX/dt = N<sub>c</sub>. <b>Критик чийг X<sub>кр</sub></b>-ээс доош гадаргуу хуурайшиж, чийг дотроос диффузээр гарна — <b>буурах хурдны үе</b>: −dX/dt = N<sub>c</sub>·(X − X<sub>т</sub>)/(X<sub>кр</sub> − X<sub>т</sub>).</p><p>Нимгэн давхарга, өндөр температурт хурдан хатна; хэт өндөр температурт (&gt; 130 °C) өөх, нүүрс ус задарч чийгийг хэтрүүлэн гаргана. Төгсгөлийн шалгуур: жингийн өөрчлөлт &lt; 1 мг / 30 с.</p>",
    safety: "Халаагч таг, таваг халуун (160 °C хүртэл) — хавчуураар барина. Шатамхай, тэсрэмтгий дээж хатаахгүй.",
    steps: ["Тавгийг тэглэж, 5 г дээжийг жигд тараана (бэлэн)", "Дээж, температур, зузааныг сонгоно", "Тагийг хааж хатаалтыг эхлүүлнэ («Эхлүүлэх»)", "Масс, чийгийн өөрчлөлтийг бүртгэнэ («Бүртгэх»)", "Жин тогтворжиход (автомат төгсгөл) чийгийг уншина", "Хатаалтын хурдны муруйгаас үеүдийг ялгаж дүгнэнэ"],
    params: [{ k: "smp", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, `${v[0]} (~${(v[1] * 100).toFixed(0)}%)`]), v: "veg" }, { k: "T", n: "Хатаах температур", u: "°C", min: 60, max: 160, step: 5, v: 105 }, { k: "th", n: "Давхаргын зузаан", u: "мм", min: 1, max: 8, step: 1, v: 2 }],
    actions: [{ k: "run", n: "Эхлүүлэх", pri: true, icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "X, кг ус / кг хуурай бодис", y: "−dX/dt, кг/(кг·мин)", type: "line" },
    cols: ["t, мин", "m, г", "Чийг W, %", "X, кг/кг", "−dX/dt, 1/мин"],
    view: { pos: [0.6, 4.6, 11.5], target: [0.6, 1.0, 0] },
    reset() { init(); X.plotClear(); X.result(null); X.step(0); X.act("run", { n: "Эхлүүлэх", on: false }); render(); },
    onParam(k) { if (k === "smp" || (t > 0 && !on)) { init(); X.plotClear(); X.result(null); X.act("run", { n: "Эхлүүлэх", on: false }); } X.step(1); render(); },
    onAction(k) {
      if (k === "run") { if (done) { init(); X.plotClear(); X.result(null); } on = !on; X.act("run", { n: on ? "Зогсоох" : "Эхлүүлэх", on }); if (on) X.step(2); }
      else if (k === "rec") { if (t <= 0) return X.note("Эхлээд хатаалтыг эхлүүлнэ үү", true); X.row([+t.toFixed(1), +mass().toFixed(3), +MC().toFixed(2), +Xd.toFixed(3), +rate.toFixed(4)]); X.step(3); if (done) X.result(conclude()); X.sync(); }
    },
    tick(dt) {
      if (on) { const h = dt * 1.0, n = 6; // 1 с = 1 мин
        for (let i = 0; i < n; i++) { const hh = h / n, nc = Nc(), xc = s()[2]; rate = Xd > xc ? nc : nc * Math.max(0, Xd) / xc; if (Xd <= xc && cst == null) cst = t; Xd = Math.max(0, Xd - rate * hh); if (X.p.T > 130) dec += md * s()[4] * 0.0006 * (X.p.T - 130) / 30 * hh; t += hh; }
        hist.push([t, MC()]); if (hist.length > 400) hist.splice(0, 2);
        if (lastP - Xd >= X0() / 60 && rate > 0) { lastP = Xd; X.plot(0, +Xd.toFixed(3), +rate.toFixed(4)); }
        stable = rate * md < 0.002 ? stable + h : 0;
        if (stable > 0.5 || t > 240) { on = false; done = true; X.act("run", { n: "Шинэ дээж", on: false }); X.step(4); X.step(5); X.note(`Жин тогтворжлоо — чийг ${MC().toFixed(2)}%`); X.result(conclude()); X.sync(); } }
      scrAcc += dt; if (scrAcc > 0.12) { scrAcc = 0; render(); }
    },
    read: () => [["Масс", mass().toFixed(3), "г"], ["Чийг W", MC().toFixed(2), "%"], ["X", Xd.toFixed(3), "кг/кг"], ["Хурд", rate.toFixed(4), "1/мин"], ["Хугацаа", t.toFixed(1), "мин"]],
    busy: () => on,
    snap: () => ({ on, t: +t.toFixed(2), Xd: +Xd.toFixed(4), dec: +dec.toFixed(4), done }),
    load(sn) { if (!sn) return; on = !!sn.on; t = sn.t || 0; Xd = sn.Xd ?? Xd; dec = sn.dec || 0; done = !!sn.done; X.act("run", { n: done ? "Шинэ дээж" : on ? "Зогсоох" : "Эхлүүлэх", on }); render(); },
  };
}

/* ---- sieve (+agg): шигшүүрийн шинжилгээ ---- */
function sepSieve(X, agg) {
  const SZ = agg ? [25, 19, 12.5, 9.5, 4.75, 2.36, 1.18, 0.6, 0.3, 0.15, 0.075] : [9.5, 4.75, 2.0, 0.85, 0.425, 0.25, 0.15, 0.075], n = SZ.length;
  const LO = [100, 90, 70, 56, 35, 23, 15, 10, 5, 4, 2], HI = [100, 100, 90, 80, 65, 49, 37, 28, 19, 12, 8];
  const SM = agg ? { a: ["Дайрга А", [100, 95, 80, 68, 48, 35, 25, 18, 12, 8, 5]], b: ["Дайрга Б (нарийн ширхэг ихтэй)", [100, 98, 92, 85, 72, 55, 42, 32, 22, 14, 9]], c: ["Дайрга В (бүдүүн)", [100, 85, 62, 50, 30, 20, 14, 9, 6, 4, 2]] }
    : { sw: ["Элс (олон янзын ширхэгтэй)", [100, 97, 80, 58, 34, 23, 15, 7]], sp: ["Жигд ширхэгтэй элс (манхан)", [100, 100, 100, 98, 80, 40, 10, 2]], ore: ["Бутлагдсан хүдэр", [100, 96, 85, 72, 58, 46, 36, 25]] };
  const P = () => SM[X.p.smp][1], fr = () => { const p = P(); return p.map((v, i) => (i ? p[i - 1] : 100) - v).concat([p[n - 1]]); };
  /* ---- 3D ---- */
  const sx = -2.2, hs = Math.min(0.36, 3.3 / (n + 1)), R = agg ? 1.05 : 0.9;
  X.tag(X.add(X.rbox(2.6, 0.9, 2.6, 0.1, "#475569", { r: 0.5 }), sx, 0, 0), "Чичиргээт шигшүүрийн машин"); const pn = X.screen(0.9, 0.36, { px: 220 }); pn.mesh.position.set(sx, 0.5, 1.31); X.g.add(pn.mesh);
  const stk = new X.T.Group(); stk.position.set(sx, 0.9, 0); X.g.add(stk);
  const sand = agg ? "#9ca3af" : "#d6b77a", fills = [], fM = X.mat(sand, { r: 0.95 });
  for (let i = 0; i <= n; i++) { const y = (n - i) * hs, rim = X.cyl(R, R, hs - 0.02, i === n ? "#94a3b8" : "#d4d4d8", { m: 0.85, r: 0.3, open: true }); rim.position.y = y; stk.add(rim); X.tag(rim, i === n ? "Тэвш (ёроол)" : `Шигшүүр ${SZ[i]} мм`);
    const ms = X.cyl(R - 0.02, R - 0.02, 0.012, i === n ? "#64748b" : "#374151", { m: 0.5 }); ms.position.y = y; stk.add(ms); const f = X.cyl(R - 0.04, R - 0.04, hs - 0.06, fM); f.position.y = y + 0.012; f.scale.y = 0.01; stk.add(f); fills.push(f);
    const t = X.text(i === n ? "тэвш" : `${SZ[i]} мм`, { w: 0.62, size: 44, color: "#0f172a", bg: "#f8fafc" }); t.position.set(0, y + hs / 2, R + 0.02); stk.add(t); }
  const top = (n + 1) * hs; const ld = X.cyl(R + 0.02, R + 0.02, 0.06, "#94a3b8", { m: 0.8 }); ld.position.y = top; stk.add(ld);
  [-1, 1].forEach((s) => X.add(X.cyl(0.04, 0.04, top + 0.5, "#cbd5e1", { m: 0.9 }), sx + s * (R + 0.15), 0.9, 0)); X.add(X.box(2 * R + 0.5, 0.08, 0.14, "#64748b", { m: 0.6 }), sx, 0.9 + top + 0.3, 0);
  const m = mon(X, 2.9, -0.3, { w: 4.4, h: 2.8, tag: "Компьютер — ширхэглэлийн муруй (лог тэнхлэг)" });
  const lbl = X.label("", [sx, 0.9 + top + 0.8, 0], { cls: "big" });
  /* ---- загвар ---- */
  let on, t, mm, meas, scrAcc = 0, ph = 0;
  const M = () => X.p.mass;
  function init() { on = false; t = 0; meas = null; const f = fr(); mm = Array.from({ length: n + 1 }, (_, i) => f.map((v) => (i === 0 ? v / 100 * M() : 0))); }
  const ret = () => mm.map((r) => r.reduce((a, b) => a + b, 0));
  const Dx = (ps, p) => { for (let i = 0; i < n - 1; i++) if (ps[i] >= p && ps[i + 1] <= p && ps[i] > ps[i + 1]) return SZ[i + 1] * (SZ[i] / SZ[i + 1]) ** ((p - ps[i + 1]) / (ps[i] - ps[i + 1])); return null; };
  function drawMon() { const c = m.ctx; m.head("Ширхэглэлийн муруй", `${SM[X.p.smp][0]} · ${t.toFixed(1)} мин`); const ser = [];
    if (agg) ser.push({ pts: SZ.map((d, i) => [d, LO[i]]), c: "#f43f5e", w: 2, dash: [8, 6] }, { pts: SZ.map((d, i) => [d, HI[i]]), c: "#f43f5e", w: 2, dash: [8, 6] });
    if (meas) ser.push({ pts: SZ.map((d, i) => [d, meas[i]]), c: "#38bdf8", w: 3 }, { pts: SZ.map((d, i) => [d, meas[i]]), c: "#38bdf8", dots: true, r: 5 });
    pane(c, 0, 46, m.W, m.H - 46, { xr: [0.05, agg ? 40 : 20], yr: [0, 100], logx: true, xl: "Ширхгийн хэмжээ d, мм (лог)", yl: "Нэвтэрсэн, %", series: ser, hl: agg ? [] : [{ y: 60, c: "#475569", t: "D60" }, { y: 30, c: "#475569", t: "D30" }, { y: 10, c: "#475569", t: "D10" }] }); m.refresh(); }
  function render() { const r = ret(); fills.forEach((f, i) => (f.scale.y = clamp(r[i] / M() * 3.2, 0.01, 1))); pn.set([on ? "ШИГШИЖ БАЙНА" : "ЗОГССОН", `${t.toFixed(1)} мин`]); lbl.set(`t = ${t.toFixed(1)} мин`); }
  function conclude() { const ps = meas, d10 = Dx(ps, 10), d30 = Dx(ps, 30), d60 = Dx(ps, 60), p80 = Dx(ps, 80), w = t < 8 ? ` ⚠️ Шигшилт ${t.toFixed(0)} мин — бүрэн биш (≥ 10 мин шигшинэ), нарийн ширхэг дээд шигшүүрт үлдсэн.` : "";
    if (agg) { const bad = SZ.map((d, i) => ps[i] < LO[i] - 0.5 ? `${d} мм (${ps[i].toFixed(0)}% < ${LO[i]})` : ps[i] > HI[i] + 0.5 ? `${d} мм (${ps[i].toFixed(0)}% > ${HI[i]})` : null).filter(Boolean), fmS = [0.15, 0.3, 0.6, 1.18, 2.36, 4.75, 9.5, 19], fm = fmS.reduce((a, d) => a + 100 - ps[SZ.indexOf(d)], 0) / 100;
      return `${SM[X.p.smp][0]}: ${bad.length ? `жишиг хүрээнээс <b>${bad.length} шигшүүр дээр гарсан</b> — ${bad.slice(0, 4).join(", ")}${bad.length > 4 ? "…" : ""}; хольцын найрлагыг засна` : "бүх шигшүүр дээр <b>жишиг хүрээнд</b> (асфальтбетон, 19 мм) багтаж байна"}. Нарийн ширхгийн модуль ${fm.toFixed(2)}, 0.075 мм-ээс нарийн ${ps[n - 1].toFixed(1)}%.` + w; }
    if (d10 == null) return `${SM[X.p.smp][0]}: 0.075 мм-ээс нарийн ${ps[n - 1].toFixed(0)}% (> 10%) тул D10-ийг шигшүүрээр тодорхойлох боломжгүй (ареометрийн шинжилгээ хэрэгтэй). ${p80 ? `P80 = <b>${p80.toFixed(2)} мм</b> (80% нэвтрэх хэмжээ — нунтаглалтын үзүүлэлт).` : ""}` + w;
    if (d30 == null || d60 == null) return `Муруйгаас D10/D30/D60-ийг тодорхойлох боломжгүй — дээж дээд шигшүүрүүдэд үлдсэн байна.` + (w || " Илүү удаан шигшинэ үү.");
    const Cu = d60 / d10, Cc = d30 * d30 / (d10 * d60);
    return `D10 = ${d10.toFixed(3)}, D30 = ${d30.toFixed(3)}, D60 = ${d60.toFixed(3)} мм → <b>C<sub>u</sub> = D60/D10 = ${Cu.toFixed(1)}</b>, <b>C<sub>c</sub> = D30²/(D10·D60) = ${Cc.toFixed(2)}</b> → ${Cu >= 6 && Cc >= 1 && Cc <= 3 ? "сайн ангилалтай элс (SW)" : "муу ангилалтай / жигд элс (SP)"}.${p80 ? ` P80 = ${p80.toFixed(2)} мм.` : ""}` + w; }
  return {
    title: agg ? "Дайргын ширхэглэл: стандартын хүрээтэй харьцуулах" : "Шигшүүрийн шинжилгээ: ширхэглэлийн муруй, D10/D30/D60",
    goal: agg ? "Замын хучилтын дайргын ширхэглэлийг шигшүүрийн багцаар тодорхойлж, асфальтбетоны хольцын жишиг хүрээтэй харьцуулан тохирох эсэхийг үнэлэх." : "Хөрс, элс, хүдрийн дээжийг шигшүүрийн багцаар ангилж ширхэглэлийн муруй байгуулах, D10, D30, D60, жигд бус байдлын (Cu) ба муруйлтын (Cc) коэффициентийг тооцоолох.",
    kit: ["Шигшүүрийн багц " + SZ.join(", ") + " мм, тэвш, таг", "Чичиргээт шигшүүрийн машин", "Техникийн жин (0.1 г)", "Хатаасан дээж", "Сойз, тавиур"],
    theory: `<p>Шигшүүр бүр дээр үлдсэн массыг жигнэж: <b>үлдэгдэл % = mᵢ/Σm·100</b>, <b>нэвтэрсэн % = 100 − Σ(үлдэгдэл)</b>. Муруйг хагас логарифм тэнхлэгт (d — лог) байгуулна.</p>${agg ? "<p>Дайргын ширхэглэл нягт, бат бөх хольц үүсгэхийн тулд шигшүүр бүр дээрх нэвтрэлт <b>доод–дээд хязгаарын хооронд</b> байх ёстой. Нарийн ширхэг их бол битум их шаардана, бүдүүн их бол хоосон зай ихэснэ. Нарийн ширхгийн модуль = Σ(нийлбэр үлдэгдэл)/100.</p>" : "<p>D10, D30, D60 — 10, 30, 60% нэвтрэх ширхгийн хэмжээ (лог интерполяци). <b>C<sub>u</sub> = D60/D10</b>, <b>C<sub>c</sub> = D30²/(D10·D60)</b>. Элс C<sub>u</sub> ≥ 6 ба 1 ≤ C<sub>c</sub> ≤ 3 бол сайн ангилалтай (SW), үгүй бол жигд (SP). Баяжуулалтад P80 — нунтаглалтын бүтээгдэхүүний хэмжээ.</p>"}<p>Шигших хугацаа хүрэлцэхгүй бол нарийн ширхэг дээд шигшүүрт үлдэж муруй бүдүүн тал руу хазайна.</p>`,
    safety: "Тоосны маск, нүдний шил зүүнэ (кварцын тоос — силикоз). Машин ажиллаж байхад багцыг барихгүй.",
    steps: ["Дээжийг 105 °C-д хатааж жигнээд дээд шигшүүрт хийнэ (бэлэн)", "Дээж, масс, далайцыг сонгоно", "Машиныг асааж 10+ минут шигшинэ («Шигших»)", "Шигшүүр бүрийн үлдэгдлийг жигнэнэ («Жигнэх»)", agg ? "Муруйг жишиг хүрээтэй харьцуулна" : "Муруйгаас D10, D30, D60, Cu, Cc-г тооцоолно"],
    params: [{ k: "smp", n: "Дээж", opts: Object.entries(SM).map(([k, v]) => [k, v[0]]), v: Object.keys(SM)[0] }, { k: "mass", n: "Дээжийн масс", u: "г", min: agg ? 2000 : 200, max: agg ? 8000 : 1000, step: agg ? 500 : 50, v: agg ? 5000 : 500 }, { k: "amp", n: "Чичиргээний далайц", u: "мм", min: 0.5, max: 2.5, step: 0.25, v: 1.5 }],
    actions: [{ k: "run", n: "Шигших", pri: true, icon: "play" }, { k: "rec", n: "Жигнэх", icon: "rec" }],
    chart: { x: "lg d (d — мм)", y: "Нэвтэрсэн, %", yr: [0, 100], type: "line", series: agg ? [{ n: "Хэмжсэн", c: "#2563eb" }, { n: "Доод хязгаар", c: "#e11d48" }, { n: "Дээд хязгаар", c: "#f59e0b" }] : [{ n: "" }] },
    cols: ["d, мм", "Үлдэгдэл, г", "Үлдэгдэл, %", "Нийлбэр үлдэгдэл, %", "Нэвтэрсэн, %"],
    view: { pos: [0.6, 4.6, 13.2], target: [0.2, 2.3, 0] },
    reset() { init(); X.plotClear(); if (agg) { X.plotSet(1, SZ.map((d, i) => [+Math.log10(d).toFixed(3), LO[i]])); X.plotSet(2, SZ.map((d, i) => [+Math.log10(d).toFixed(3), HI[i]])); } X.result(null); X.step(0); X.act("run", { n: "Шигших", on: false }); render(); drawMon(); },
    onParam(k) { if (k !== "amp") { init(); X.plotSet(0, []); X.result(null); X.act("run", { n: "Шигших", on: false }); drawMon(); } X.step(1); render(); },
    onAction(k) {
      if (k === "run") { on = !on; X.act("run", { n: on ? "Зогсоох" : "Шигших", on }); if (on) X.step(2); }
      else if (k === "rec") { if (t < 0.3) return X.note("Эхлээд шигшинэ үү", true); if (on) { on = false; X.act("run", { n: "Шигших", on: false }); }
        const r = ret().map((v) => Math.max(0, v * (1 + X.noise(0.004)) - M() * 0.0004)), tot = r.reduce((a, b) => a + b, 0); let cumv = 0; meas = [];
        r.forEach((v, i) => { cumv += v / tot * 100; if (i < n) meas.push(100 - cumv); X.row([i < n ? SZ[i] : "тэвш", +v.toFixed(1), +(v / tot * 100).toFixed(1), +cumv.toFixed(1), +(100 - cumv).toFixed(1)]); });
        X.plotSet(0, SZ.map((d, i) => [+Math.log10(d).toFixed(3), +meas[i].toFixed(1)]).reverse()); X.step(3); X.step(4); X.result(conclude()); drawMon(); X.sync(); }
    },
    tick(dt) {
      ph += dt;
      if (on) { const h = dt * 0.5, r = ret(); t += h; // 1 с = 0.5 мин
        for (let i = n - 1; i >= 0; i--) { const kk = X.p.amp / 1.5 / (0.6 + 0.25 * i * (agg ? 0.6 : 1)) / (1 + r[i] / (agg ? 3000 : 300)), f = 1 - Math.exp(-kk * h); for (let c = i + 1; c <= n; c++) { const d = mm[i][c] * f; mm[i][c] -= d; mm[i + 1][c] += d; } }
        stk.position.y = 0.9 + Math.sin(ph * 55) * 0.012 * X.p.amp; stk.rotation.y = Math.sin(ph * 9) * 0.04; }
      scrAcc += dt; if (scrAcc > 0.12) { scrAcc = 0; render(); }
    },
    read: () => { const r = ret(); return [["Хугацаа", t.toFixed(1), "мин"], ["Дээд шигшүүрт", r[0].toFixed(0), "г"], ["Тэвшинд", r[n].toFixed(0), "г"], ["Төлөв", on ? "шигшиж байна" : "зогссон"]]; },
    busy: () => on,
    snap: () => ({ on, t: +t.toFixed(2) }),
    load(s) { if (!s) return; if (s.t > t + 0.2) { const o = on; on = true; const d = s.t - t; for (let i = 0; i < 20; i++) this.tick(d / 0.5 / 20); on = o; } on = !!s.on; X.act("run", { n: on ? "Зогсоох" : "Шигших", on }); render(); },
  };
}

/* ---- sieve:waste — хог хаягдлын найрлага ---- */
function sepWaste(X) {
  const CT = [["Органик", "#65a30d", "бордоо"], ["Хуванцар", "#2563eb", "дахин боловсруулна"], ["Цаас", "#ca8a04", "дахин боловсруулна"], ["Шил", "#0891b2", "дахин боловсруулна"], ["Металл", "#64748b", "дахин боловсруулна"], ["Үнс, шороо", "#57534e", "булшлах"], ["Бусад", "#9333ea", "булшлах"]];
  const SRC = { ger: ["Гэр хороолол", [14, 11, 7, 5, 2, 55, 6], [30, 22, 14, 9, 4, 10, 11]], apt: ["Орон сууц", [38, 20, 17, 10, 4, 3, 8], [42, 19, 16, 10, 4, 2, 7]], mkt: ["Зах, худалдааны төв", [47, 18, 23, 3, 3, 1, 5], [49, 18, 22, 3, 3, 0.5, 4.5]] };
  const comp = () => SRC[X.p.src][X.p.sea === "w" ? 1 : 2], M0 = 100;
  /* ---- 3D ---- */
  X.tag(X.add(X.rbox(4.2, 0.9, 2.0, 0.08, "#94a3b8", { m: 0.4, r: 0.5 }), -2.6, 0, -0.6), "Ангилах ширээ (10 мм торон шигшүүртэй)"); X.add(X.box(1.6, 0.04, 1.4, "#334155", { m: 0.5 }), -1.5, 0.9, -0.6);
  const pile = X.add(X.sphere(1.0, "#78716c", { r: 0.95, flat: true, seg: 10 }), -3.4, 0.9, -0.6); pile.scale.y = 0.6; X.tag(pile, "Хогийн дээж 100 кг (дөрөвлөх аргаар авсан)");
  const fills = [], bx = (i) => -4.6 + i * 1.5;
  CT.forEach(([nm, c], i) => { const x = bx(i), b = X.add(X.cyl(0.55, 0.45, 1.1, c, { open: true, side: 2, r: 0.6 }), x, 0, 1.6); X.tag(b, `${nm} — ${CT[i][2]}`); const f = X.add(X.cyl(0.48, 0.44, 1.0, mix(c, "#ffffff", 0.25), { r: 0.9 }), x, 0.03, 1.6); f.scale.y = 0.01; fills.push(f);
    const t = X.text(nm, { w: 1.0, size: 44, color: "#ffffff", bg: c }); t.position.set(x, 0.55, 2.16); X.g.add(t); });
  const its = []; for (let i = 0; i < 8; i++) { const s = X.add(X.box(0.16, 0.12, 0.14, CT[i % 7][1]), 0, -5, 0); its.push({ s, u: i / 8, c: i % 7 }); }
  const sc = X.device({ w: 1.8, h: 0.4, d: 1.5, color: "#1f2937", label: "", screen: { w: 1.0, h: 0.28, y: 0.26, px: 220 } }); X.add(sc.g, 3.8, 0, -1.2); X.tag(sc.g, "Тавцант жин (150 кг)");
  const lbl = X.label("", [-3.4, 2.3, -0.6], { cls: "big" });
  let on, sorted, scrAcc = 0, nz;
  const masses = () => comp().map((p, i) => p / 100 * M0 * sorted * nz[i]);
  function render() { const m = masses(); fills.forEach((f, i) => (f.scale.y = clamp(m[i] / 40, 0.01, 1))); const s = 1 - sorted * 0.9; pile.scale.set(s, 0.6 * s, s); sc.scr.set([`${(sorted * M0).toFixed(1)} кг`]); lbl.set(`Ангилсан ${(sorted * 100).toFixed(0)}%`); if (sorted > 0.02) X.bars(m.map((v, i) => [CT[i][0], +(v / Math.max(1e-6, m.reduce((a, b) => a + b, 0)) * 100).toFixed(1), CT[i][1]])); }
  return {
    title: "Хог хаягдлын найрлага: гараар ангилах шинжилгээ",
    goal: "Ахуйн хатуу хог хаягдлын дээжийг шигшиж, бүрэлдэхүүн тус бүрээр ангилан жигнэж найрлагыг (%) тодорхойлох; дахин боловсруулах, бордоо болгох боломжит хувийг тооцоолох.",
    kit: ["Хогийн дээж 100 кг (дөрөвлөх аргаар)", "Ангилах ширээ, 10 мм торон шигшүүр", "Ангиллын сав ×7", "Тавцант жин", "Бээлий, маск, хормогч", "Бүртгэлийн хуудас"],
    theory: "<p>Найрлагын шинжилгээ: том дээжийг хольж дөрөвлөн (эсрэг талын хоёрыг авах) ~100 кг болгоно; 10 мм шигшүүрээр <b>нарийн хэсэг</b> (үнс, шороо)-ийг салгаж, үлдсэнийг гараар ангилна. <b>Хувь = mᵢ/Σm·100</b>.</p><p>Дахин боловсруулах боломж = хуванцар + цаас + шил + металл; бордоо = органик. Гэр хорооллын хог <b>өвөл үнс ихтэй</b> (түлшний шаталт), зун органик, сав баглаа давамгайлна.</p><p>Ангилан ялгаснаар хогийн цэгт очих хэмжээг бууруулж, метан ялгарлыг (органик хаягдлын задрал) багасгана.</p>",
    safety: "Зузаан бээлий, маск, хамгаалалтын хувцас заавал. Хурц зүйл, эмнэлгийн болон аюултай хаягдлыг гараар барихгүй, тусад нь ялгана.",
    steps: ["Дээжийг хольж дөрөвлөн 100 кг авна (бэлэн)", "Эх үүсвэр, улирлыг сонгоно", "Шигшиж, бүрэлдэхүүнээр ангилна («Ангилах»)", "Ангилал бүрийг жигнэж бүртгэнэ («Жигнэх»)", "Дахин боловсруулах, бордоо болгох хувийг тооцоолно"],
    params: [{ k: "src", n: "Эх үүсвэр", opts: Object.entries(SRC).map(([k, v]) => [k, v[0]]), v: "ger" }, { k: "sea", n: "Улирал", opts: [["w", "Өвөл"], ["s", "Зун"]], v: "w" }],
    actions: [{ k: "run", n: "Ангилах", pri: true, icon: "play" }, { k: "rec", n: "Жигнэх", icon: "rec" }],
    chart: { x: "Ангилал", y: "Эзлэх хувь, %" },
    cols: ["Ангилал", "Масс, кг", "Хувь, %", "Зориулалт"],
    view: { pos: [0.2, 5.4, 12.5], target: [-0.3, 0.8, 0.4] },
    reset() { on = false; sorted = 0; nz = CT.map(() => 1 + X.noise(0.04)); X.plotClear(); X.result(null); X.step(0); X.act("run", { n: "Ангилах", on: false }); render(); },
    onParam() { this.reset(); X.step(1); },
    onAction(k) {
      if (k === "run") { if (sorted >= 1) return X.note("Дээжийг бүрэн ангилсан — «Жигнэх» дарна уу"); on = !on; X.act("run", { n: on ? "Зогсоох" : "Ангилах", on }); if (on) X.step(2); }
      else if (k === "rec") { if (sorted < 0.05) return X.note("Эхлээд ангилна уу", true); const m = masses(), tot = m.reduce((a, b) => a + b, 0), p = m.map((v) => v / tot * 100); m.forEach((v, i) => X.row([CT[i][0], +v.toFixed(2), +p[i].toFixed(1), CT[i][2]])); X.step(3);
        const rc = p[1] + p[2] + p[3] + p[4]; X.step(4);
        X.result(`${SRC[X.p.src][0]}, ${X.p.sea === "w" ? "өвөл" : "зун"}${sorted < 1 ? ` (дээжийн ${(sorted * 100).toFixed(0)}%)` : ""}: дахин боловсруулах боломжтой <b>${rc.toFixed(1)}%</b> (хуванцар ${p[1].toFixed(0)}, цаас ${p[2].toFixed(0)}, шил ${p[3].toFixed(0)}, металл ${p[4].toFixed(0)}), бордоо болгох органик <b>${p[0].toFixed(1)}%</b>, үнс/шороо ${p[5].toFixed(1)}%. Ангилан ялгавал хогийн цэгт очих хэмжээг <b>${(rc + p[0]).toFixed(0)}%</b>-иар бууруулна.${p[5] > 30 ? " Үнс давамгайлж байна — сайжруулсан түлш, дулаалга үнсийг бууруулна." : ""}`); X.sync(); }
    },
    tick(dt) {
      if (on) { sorted = Math.min(1, sorted + dt / 22); if (sorted >= 1) { on = false; X.act("run", { n: "Ангилсан", on: false }); X.note("Дээжийг бүрэн ангиллаа"); X.sync(); } }
      its.forEach((o) => { if (!on) { o.s.position.y = -5; return; } o.u += dt * 0.9; if (o.u >= 1) { o.u -= 1; const c = comp(); let r = Math.random() * 100, k = 0; while (k < 6 && (r -= c[k]) > 0) k++; o.c = k; o.s.material = X.mat(CT[k][1]); } const x0 = -3.0, x1 = bx(o.c); o.s.position.set(x0 + (x1 - x0) * o.u, 1.3 + Math.sin(o.u * Math.PI) * 1.2 - o.u * 0.4, -0.6 + 2.2 * o.u); o.s.rotation.set(o.u * 5, o.u * 3, 0); });
      scrAcc += dt; if (scrAcc > 0.15) { scrAcc = 0; render(); }
    },
    read: () => { const m = masses(), tot = Math.max(1e-6, m.reduce((a, b) => a + b, 0)); return [["Ангилсан", (sorted * M0).toFixed(1), "кг"], ["Органик", (m[0] / tot * 100).toFixed(1), "%"], ["Дахин боловсруулах", ((m[1] + m[2] + m[3] + m[4]) / tot * 100).toFixed(1), "%"], ["Үнс, шороо", (m[5] / tot * 100).toFixed(1), "%"]]; },
    busy: () => on,
    snap: () => ({ on, sorted: +sorted.toFixed(3), nz }),
    load(s) { if (!s) return; on = !!s.on; sorted = s.sorted || 0; if (s.nz) nz = s.nz; X.act("run", { n: on ? "Зогсоох" : "Ангилах", on }); render(); },
  };
}

/* ---- sieve:cement — цементийн нарийн ширхэг ---- */
function sepCement(X) {
  const TY = { p: ["Портландцемент (CEM I)", 1, 3.15], s: ["Шлакан портландцемент (CEM III)", 0.88, 2.95] }, SREF = 3640, TREF = 62.0; // жишиг цементийн S (см²/г), хугацаа (с)
  const Strue = () => (2200 + 3300 * (1 - Math.exp(-X.p.tg / 35))) * TY[X.p.ty][1], Rtrue = () => (45 * Math.exp(-X.p.tg / 18) + 1.5) / TY[X.p.ty][1];
  /* ---- 3D ---- */
  const ax = -3.0; X.tag(X.add(X.rbox(2.4, 0.9, 2.2, 0.1, "#e7ebf1", { r: 0.5 }), ax, 0, 0), "Агаарын урсгалт шигшүүр (45 мкм)"); const pn = X.screen(0.9, 0.36, { px: 220 }); pn.mesh.position.set(ax + 0.5, 0.5, 1.11); X.g.add(pn.mesh);
  X.add(X.cyl(0.85, 0.85, 0.22, "#d4d4d8", { m: 0.85, r: 0.3, open: true }), ax, 0.9, 0); X.add(X.cyl(0.83, 0.83, 0.01, "#52525b", { m: 0.5 }), ax, 0.95, 0);
  const pwM = dmat(X, "#9ca3af", { r: 0.95 }), pw = X.add(X.cyl(0.7, 0.7, 0.05, pwM), ax, 0.96, 0); const noz = X.add(X.box(1.5, 0.03, 0.08, "#f59e0b"), ax, 1.02, 0);
  X.add(X.cyl(0.86, 0.86, 0.25, X.glass()), ax, 1.12, 0).renderOrder = 2; const dust = X.bubbles({ x: ax, z: 0, r: 0.7, y0: 1.0, y1: 1.35, size: 0.015, n: 40, speed: 0.6, color: "#d6d3d1" });
  X.add(X.tube([[ax - 1.2, 0.5, 0], [ax - 1.9, 0.8, 0.3], [ax - 2.2, 0.6, 0.6]], 0.09, "#1f2937")); X.tag(X.add(X.cyl(0.45, 0.45, 1.1, "#334155", { r: 0.5 }), ax - 2.3, 0, 0.8), "Тоос сорогч (вакуум 2–2.5 кПа)");
  const bx = 0.6; X.add(X.rbox(1.6, 0.12, 1.0, 0.04, "#2b3340"), bx, 0, 0); X.tag(X.add(X.box(1.3, 3.6, 0.06, "#f8fafc"), bx, 0.12, -0.3), "Блейний хэрэгсэл — U хэлбэрийн манометр");
  X.add(X.tube([[bx - 0.25, 3.3, 0], [bx - 0.25, 0.7, 0], [bx, 0.45, 0], [bx + 0.25, 0.7, 0], [bx + 0.25, 2.6, 0]], 0.07, X.glass(), { seg: 50 })).renderOrder = 2;
  const lq = "#be123c", lL = X.add(X.cyl(0.05, 0.05, 1, lq), bx - 0.25, 0.7, 0), lR = X.add(X.cyl(0.05, 0.05, 1, lq), bx + 0.25, 0.7, 0); X.add(X.tube([[bx - 0.25, 0.7, 0], [bx, 0.47, 0], [bx + 0.25, 0.7, 0]], 0.05, lq));
  [2.6, 2.2, 1.5].forEach((y) => X.add(X.box(0.3, 0.015, 0.02, "#0f172a"), bx - 0.25, y, 0.09));
  X.tag(X.add(X.cyl(0.14, 0.14, 0.5, "#cbd5e1", { m: 0.9, r: 0.2 }), bx - 0.25, 3.3, 0), "Нэвчилтийн эс — цементийн нягтруулсан давхарга (ε = 0.500)"); X.add(X.sphere(0.2, "#7f1d1d", { r: 0.7 }), bx + 0.75, 2.2, 0); X.add(X.tube([[bx + 0.25, 2.2, 0], [bx + 0.6, 2.2, 0]], 0.03, "#7f1d1d"));
  const bal = X.device({ w: 1.6, h: 0.5, d: 1.8, color: "#f1f5f9", label: "", screen: { w: 1.1, h: 0.3, y: 0.33, px: 220 } }); X.add(bal.g, 3.4, 0, 0.3); X.tag(bal.g, "Аналитик жин"); X.add(X.cyl(0.4, 0.4, 0.04, "#cbd5e1", { m: 0.8 }), 3.4, 0.5, 0.1);
  const lbl = X.label("", [bx, 4.1, 0], { cls: "big" }), l2 = X.label("", [ax, 1.9, 0]);
  let sv, st, R45, bl, tb, Tm, Sm, scrAcc = 0, ph = 0;
  const Tt = () => TREF * (Strue() / SREF) ** 2;
  function render() { const res = sv > 0 ? Rtrue() + (100 - Rtrue()) * Math.exp(-st / 0.4) : 100; pw.scale.y = clamp(res / 100, 0.05, 1); pwM.setHex(mix("#78716c", "#a8a29e", res / 100)); dust.set(sv === 1 ? 0.9 : 0);
    const lv = bl === 1 ? 2.6 - (2.6 - 1.5) * clamp(tb / (Tt() * 1.15), 0, 1) : bl === 2 ? 1.5 : 1.6; lL.scale.y = lv - 0.7; lR.scale.y = Math.max(0.2, 3.2 - lv - 0.7);
    pn.set([sv === 1 ? `${mmss(st * 60)} / 3:00` : "45 мкм", sv ? `R ${res.toFixed(1)} %` : "бэлэн"]); bal.scr.set([R45 != null ? `${(R45 / 10).toFixed(4)} г` : "10.0000 г"]);
    lbl.set(bl === 1 ? `t = ${Math.max(0, tb - Tt() * 0.15 * 0).toFixed(1)} с` : Sm ? `S = ${Sm.toFixed(0)} см²/г` : "Блейн"); l2.set(R45 != null ? `R₄₅ = ${R45.toFixed(1)} %` : "45 мкм шигшүүр"); }
  return {
    title: "Цементийн нарийн ширхэг: 45 мкм шигшүүрийн үлдэгдэл ба Блейн",
    goal: "Цементийн нунтаглалтын нарийныг 45 мкм шигшүүрийн үлдэгдэл (%) болон Блейний агаар нэвчилтийн аргаар хувийн гадаргуугаар (см²/г) тодорхойлж, нунтаглалтын хугацааны нөлөөг судлах.",
    kit: ["Агаарын урсгалт шигшүүр, 45 мкм тор", "Блейний хэрэгсэл (манометр, нэвчилтийн эс)", "Жишиг цемент (S мэдэгдэх)", "Аналитик жин", "Секундомер", "Цементийн дээж 10 г + 2.8 г"],
    theory: "<p><b>Шигшүүрийн үлдэгдэл</b>: R₄₅ = m<sub>үлдэгдэл</sub>/m<sub>дээж</sub>·100% — бүдүүн хэсгийн хувь. <b>Блейн</b>: тогтмол сүвэрхэгтэй (ε = 0.500) цементийн давхаргаар тодорхой эзэлхүүн агаар нэвтрэх хугацаа t-г хэмжинэ; нарийн ширхэгтэй бол сүв жижиг, агаар удаан нэвтэрнэ.</p><p>Козени–Карманаас: <b>S = S<sub>ж</sub>·√(t/t<sub>ж</sub>)</b> (жишиг цементтэй ижил ρ, ε, T үед). Ердийн портландцемент 3000–4000 см²/г, эрт бат бэхтэй нь 4500+.</p><p>Нарийн цемент хурдан гидратжиж эрт бат бэх өгөх боловч ус шаардлага, дулаан ялгаралт, агшилт, нунтаглалтын эрчим хүч өснө. ASTM C150: S ≥ 2600 см²/г.</p>",
    safety: "Цементийн тоос шүлтлэг — маск, нүдний шил, бээлий. Манометрийн шингэнийг асгахгүй.",
    steps: ["Дээжийг хатааж 10.000 г жигнэнэ (бэлэн)", "Цементийн төрөл, нунтаглалтын хугацааг сонгоно", "45 мкм шигшүүрээр 3 мин шигшиж үлдэгдлийг жигнэнэ («Шигших»)", "Блейний эсэд дээжийг нягтруулж, шингэний уналтын хугацааг хэмжинэ («Блейн»)", "Үр дүнг бүртгэж, өөр нунтаглалтаар давтана («Бүртгэх»)"],
    params: [{ k: "ty", n: "Цементийн төрөл", opts: Object.entries(TY).map(([k, v]) => [k, v[0]]), v: "p" }, { k: "tg", n: "Нунтаглалтын хугацаа (бөмбөлөгт тээрэм)", u: "мин", min: 10, max: 90, step: 5, v: 30 }],
    actions: [{ k: "sv", n: "Шигших (3 мин)", pri: true, icon: "play" }, { k: "bl", n: "Блейн", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "S (Блейн), см²/г", y: "R₄₅, %", type: "scatter", lines: [{ x: 2600, n: "ASTM C150 доод", c: "#e11d48" }] },
    cols: ["Төрөл", "Нунтаглалт, мин", "R₄₅, %", "t (Блейн), с", "S, см²/г"],
    view: { pos: [0.2, 4.4, 12.4], target: [-0.2, 1.7, 0] },
    reset() { sv = 0; st = 0; R45 = null; bl = 0; tb = 0; Tm = Sm = null; X.plotClear(); X.result(null); X.step(0); render(); },
    onParam() { sv = 0; st = 0; R45 = null; bl = 0; tb = 0; Tm = Sm = null; X.step(1); render(); },
    onAction(k) {
      if (k === "sv") { if (sv === 1) return; sv = 1; st = 0; R45 = null; }
      else if (k === "bl") { if (bl === 1) return; bl = 1; tb = 0; Tm = Sm = null; }
      else if (k === "rec") { if (R45 == null && Sm == null) return X.note("Эхлээд шигших эсвэл Блейний хэмжилт хийнэ үү", true); X.row([TY[X.p.ty][0].split(" (")[0], X.p.tg, R45 == null ? "—" : +R45.toFixed(1), Tm == null ? "—" : +Tm.toFixed(1), Sm == null ? "—" : Math.round(Sm)]);
        if (R45 != null && Sm != null) { X.plot(0, Math.round(Sm), +R45.toFixed(1)); X.step(4); X.result(`${TY[X.p.ty][0]}, нунтаглалт ${X.p.tg} мин: R₄₅ = <b>${R45.toFixed(1)}%</b>, Блейн t = ${Tm.toFixed(1)} с → S = ${SREF}·√(${Tm.toFixed(1)}/${TREF}) = <b>${Sm.toFixed(0)} см²/г</b> — ${Sm < 2600 ? "ASTM C150-ийн ≥ 2600 шаардлага хангахгүй, нунтаглалтыг уртасга" : Sm > 4500 ? "маш нарийн (эрт бат бэхтэй), ус шаардлага өндөр" : "ердийн портландцементийн хүрээнд"}. Нунтаглах тусам S өсч, R₄₅ буурна (урвуу хамаарал).`); } X.sync(); }
    },
    tick(dt) {
      ph += dt;
      if (sv === 1) { st += dt * 0.5; noz.rotation.y += dt * 6; if (st >= 3) { sv = 2; R45 = Rtrue() * (1 + X.noise(0.02)); X.step(2); X.note(`Шигшилт дууслаа: үлдэгдэл ${R45.toFixed(1)}%`); X.sync(); } }
      if (bl === 1) { tb += dt * 6; if (tb >= Tt() * 1.15) { bl = 2; Tm = Tt() * (1 + X.noise(0.008)); Sm = SREF * Math.sqrt(Tm / TREF); X.step(3); X.note(`Блейн: t = ${Tm.toFixed(1)} с → S = ${Sm.toFixed(0)} см²/г`); X.sync(); } }
      scrAcc += dt; if (scrAcc > 0.08) { scrAcc = 0; render(); }
    },
    read: () => [["R₄₅", R45 == null ? "—" : R45.toFixed(1), "%"], ["t (Блейн)", Tm == null ? (bl === 1 ? tb.toFixed(1) : "—") : Tm.toFixed(1), "с"], ["S (Блейн)", Sm == null ? "—" : Sm.toFixed(0), "см²/г"], ["Жишиг", `${SREF} / ${TREF} с`]],
    busy: () => sv === 1 || bl === 1,
    snap: () => ({ sv, st: +st.toFixed(2), R45, bl, tb: +tb.toFixed(1), Tm, Sm }),
    load(s) { if (!s) return; ({ sv, st, R45, bl, tb, Tm, Sm } = Object.assign({ sv, st, R45, bl, tb, Tm, Sm }, s)); render(); },
  };
}

/* ---- flot: флотаци ---- */
function sepFlot(X) {
  const FEED = 1000, F0 = 0.6, CPG = 34.6, mCp = FEED * F0 / CPG, mPy = 30, mG = FEED - mCp - mPy; // г; халькопирит, пирит, хоосон чулуу
  /* ---- 3D ---- */
  const cx = -1.6; const tk = X.add(X.box(2.6, 2.1, 1.9, X.glass()), cx, 0.3, 0); tk.renderOrder = 2; X.tag(tk, "Флотацийн камер (3 л, Денвер төрлийн)"); X.add(X.rbox(3.0, 0.3, 2.2, 0.06, "#475569"), cx, 0, 0);
  const plM = dmat(X, "#64748b", { op: 0.82, r: 0.6 }), pulp = X.add(X.box(2.5, 1.55, 1.8, plM), cx, 0.33, 0); const frM = dmat(X, "#d6d3d1", { r: 0.9 }), froth = X.add(X.box(2.5, 0.3, 1.8, frM), cx, 1.88, 0);
  const bub = X.bubbles({ x: cx, z: 0, r: 0.9, y0: 0.5, y1: 1.9, size: 0.03, n: 60, speed: 1.2 });
  X.add(X.rbox(1.0, 0.7, 0.9, 0.08, "#1f2937"), cx, 3.3, -0.3); X.add(X.box(0.3, 3.4, 0.3, "#64748b", { m: 0.5 }), cx - 1.6, 0.3, -0.6); X.add(X.box(1.8, 0.25, 0.3, "#64748b", { m: 0.5 }), cx - 0.8, 3.45, -0.6);
  const shaft = X.add(X.cyl(0.05, 0.05, 2.7, "#cbd5e1", { m: 0.9 }), cx, 0.6, -0.3); const imp = X.cyl(0.35, 0.35, 0.08, "#94a3b8", { m: 0.8, seg: 6 }); shaft.add(imp); X.tag(shaft, "Импеллер — пульпыг хутгаж агаарыг жижиглэнэ");
  const lip = X.add(X.box(2.4, 0.05, 0.6, "#94a3b8", { m: 0.6 }), cx, 2.05, 1.2); lip.rotation.x = 0.5; const pan = X.add(X.rbox(2.6, 0.35, 1.0, 0.05, "#e2e8f0"), cx, 0, 1.75); X.tag(pan, "Концентратын тэвш");
  const cnM = dmat(X, "#a3a34a", { r: 0.9 }), cn = X.add(X.box(2.4, 0.3, 0.85, cnM), cx, 0.05, 1.75); cn.scale.y = 0.02;
  const pad = X.add(X.box(2.2, 0.35, 0.04, "#f59e0b"), cx, 2.2, 0.85); X.tag(pad, "Хөөс хусуур");
  X.add(X.cyl(0.07, 0.07, 1.4, X.glass()), cx + 1.75, 1.2, -0.5).renderOrder = 2; const flo = X.add(X.sphere(0.06, "#dc2626"), cx + 1.75, 1.4, -0.5); X.add(X.tube([[cx + 1.75, 1.2, -0.5], [cx + 1.5, 0.7, -0.4], [cx + 1.25, 0.6, -0.3]], 0.03, "#e5e7eb")); X.tag(flo, "Ротаметр — агаарын зарцуулалт");
  const phm = X.device({ w: 1.8, h: 1.1, d: 1.3, label: "pH-метр", screen: { w: 1.3, h: 0.42, y: 0.75 } }); X.add(phm.g, 2.2, 0, -0.4); X.wire([cx + 1.0, 2.2, 0.3], [1.5, 0.6, 0.2], "#1f2937", { sag: 0.8 }); X.add(X.cyl(0.04, 0.04, 1.2, "#e2e8f0"), cx + 1.0, 1.3, 0.3);
  [["Ксантогенат", "#ca8a04"], ["Шохой", "#f5f5f4"], ["Хөөсрүүлэгч", "#0e7490"]].forEach(([n, c], i) => X.tag(X.add(X.bottle({ label: n.slice(0, 6), color: c, h: 0.9, r: 0.3 }), 3.6 + i * 0.75, 0, 0.9 - i * 0.6), ["Цуглуулагч: калийн бутилксантогенат", "pH тохируулагч, пирит дарагч: шохой (CaO)", "Хөөсрүүлэгч (МИБК)"][i]));
  const lbl = X.label("", [cx, 4.3, 0], { cls: "big" });
  let on, t, run, scrAcc = 0, cfgK = "";
  const gC = () => 0.15 + 0.85 * (1 - Math.exp(-X.p.col / 18)), hP = () => 1 / (1 + Math.exp((X.p.ph - 12) * 3)), aA = () => X.p.air / 6;
  const kin = () => { const g = gC(), a = aA(), od = Math.max(0, X.p.col - 60) / 40; return { kc: 0.75 * g * hP() * (0.5 + 0.5 * a), Rc: 0.96 * g * hP(), kp: 0.5 * g * (1 + od) * (0.5 + 0.5 * a) / (1 + Math.exp((X.p.ph - 9.5) * 2.5)), Rp: 0.9 * g / (1 + Math.exp((X.p.ph - 10) * 2)), kg: 0.0035 * a * a * (1 + 0.6 * od) }; };
  let Rc = 0, Rp = 0, Rg = 0;
  const cm = () => mCp * Rc + mPy * Rp + mG * Rg, grade = () => cm() > 0.01 ? mCp * Rc * CPG / 100 / cm() * 100 : 0;
  function render() { const a = on ? aA() : 0; bub.set(clamp(a, 0, 1)); froth.scale.y = on ? 0.4 + a * 0.9 : 0.15; frM.setHex(mix("#d6d3d1", "#8a8f3a", clamp(grade() / 20, 0, 1) * (on ? 1 : 0.3))); cn.scale.y = clamp(cm() / 150, 0.02, 1); plM.setHex(mix("#64748b", "#94a3b8", Rc)); flo.position.y = 1.3 + X.p.air / 10 * 1.1;
    phm.scr.set([`pH ${(X.p.ph + X.noise(0.01)).toFixed(2)}`, "25.0 °C"]); lbl.set(`ε = ${(Rc * 100).toFixed(1)}% · β = ${grade().toFixed(1)}% Cu`); }
  return {
    title: "Флотаци: зэсийн хүдрийн авалт ба концентратын агуулга",
    goal: "Зэс-порфирийн хүдрийг (0.6% Cu) хөөсөн флотациар баяжуулж, цуглуулагчийн тун, pH, агаарын зарцуулалтын нөлөөг судлах; агуулга–авалтын (β–ε) муруй байгуулах.",
    kit: ["Лабораторийн флотомашин (3 л камер)", "Нунтагласан хүдэр 1 кг (−74 мкм 65%)", "Калийн бутилксантогенат (цуглуулагч)", "Шохой (pH тохируулагч), МИБК (хөөсрүүлэгч)", "pH-метр, ротаметр", "Шүүлтүүр, хатаах шүүгээ, жин"],
    theory: "<p>Флотаци — эрдсийн гадаргуугийн <b>норох чанарын ялгаа</b>нд суурилна. Ксантогенат сульфидын эрдэс (халькопирит CuFeS₂) дээр шингэж гидрофоб болгоно → агаарын бөмбөлөгт наалдаж хөөс рүү гарна; хоосон чулуу (кварц) нордог тул пульпд үлдэнэ.</p><p>Кинетик: <b>ε(t) = ε<sub>∞</sub>·(1 − e<sup>−kt</sup>)</b>. Шохойгоор pH 10–11 болгоход <b>пирит дарагдаж</b> концентратын агуулга өснө; pH &gt; 12-т халькопирит ч дарагдана. Агаар их бол хоосон чулуу хөөсөнд механикаар дагаж агуулга буурна.</p><p>Авалт <b>ε = γ·β/α</b> (γ — концентратын гарц), хоёр бүтээгдэхүүний томьёо ε = β(α − θ)/(α(β − θ))·100. Агуулга ба авалт <b>урвуу хамааралтай</b>.</p>",
    safety: "Ксантогенат хортой, задрахад CS₂ ялгарна — татах шүүгээ, бээлий. Шохой шүлтлэг — нүдний шил. Импеллер эргэж байхад гар хийхгүй.",
    steps: ["Пульпыг (30% хатуу) камерт хийж 2 мин хутгана (бэлэн)", "Цуглуулагчийн тун, pH, агаарыг тохируулна", "Агаарыг нээж флотацийг эхлүүлнэ («Флотаци»)", "1, 2, 4, 8 минутад концентратыг хусаж авч бүртгэнэ («Концентрат авах»)", "β–ε муруйг ажиглана", "Нөхцөлийг өөрчилж шинэ туршилтаар харьцуулна"],
    params: [{ k: "col", n: "Цуглуулагчийн тун (ксантогенат)", u: "г/т", min: 0, max: 100, step: 5, v: 30 }, { k: "ph", n: "pH (шохойгоор)", min: 7, max: 12.5, step: 0.5, v: 10.5 }, { k: "air", n: "Агаарын зарцуулалт", u: "л/мин", min: 2, max: 10, step: 1, v: 6 }],
    actions: [{ k: "run", n: "Флотаци", pri: true, icon: "play" }, { k: "rec", n: "Концентрат авах", icon: "rec" }, { k: "new", n: "Шинэ туршилт", icon: "reset" }],
    chart: { x: "Cu-ийн авалт ε, %", y: "Концентратын агуулга β, % Cu", type: "both", xr: [0, 100], series: [1, 2, 3, 4].map((i) => ({ n: `Туршилт ${i}` })) },
    cols: ["Туршилт", "t, мин", "Концентрат, г", "β, % Cu", "ε, %", "Баяжилт β/α"],
    view: { pos: [0.6, 4.8, 12.4], target: [0.2, 1.7, 0] },
    reset() { on = false; t = 0; run = 0; Rc = Rp = Rg = 0; cfgK = ""; X.plotClear(); X.result(null); X.step(0); X.act("run", { n: "Флотаци", on: false }); render(); },
    onParam() { X.step(1); render(); },
    onAction(k) {
      if (k === "run") { on = !on; X.act("run", { n: on ? "Зогсоох" : "Флотаци", on }); if (on) X.step(2); }
      else if (k === "new") { on = false; t = 0; Rc = Rp = Rg = 0; run = Math.min(3, run + 1); X.act("run", { n: "Флотаци", on: false }); X.step(5); X.note(`Шинэ хүдрийн дээж — туршилт ${run + 1}`); render(); }
      else if (k === "rec") { if (t < 0.2) return X.note("Эхлээд флотацийг эхлүүлнэ үү", true); const b = grade() * (1 + X.noise(0.015)), e = Rc * 100 * (1 + X.noise(0.008)), c = cm();
        X.row([run + 1, +t.toFixed(1), +c.toFixed(1), +b.toFixed(2), +e.toFixed(1), +(b / F0).toFixed(1)]); X.plot(run, +e.toFixed(1), +b.toFixed(2)); X.step(3); if (X.rows.filter((r) => r[0] === run + 1).length >= 3) X.step(4);
        const th = (FEED * F0 / 100 - c * b / 100) / (FEED - c) * 100;
        X.result(`Туршилт ${run + 1} (${X.p.col} г/т, pH ${X.p.ph}, агаар ${X.p.air} л/мин), ${t.toFixed(1)} мин: концентрат ${c.toFixed(0)} г (гарц γ = ${(c / FEED * 100).toFixed(1)}%), агуулга <b>β = ${b.toFixed(1)}% Cu</b>, авалт <b>ε = ${e.toFixed(1)}%</b>, баяжилтын зэрэг ${(b / F0).toFixed(0)}, хаягдал θ = ${th.toFixed(3)}% Cu. ${X.p.ph < 9.5 ? "pH бага — пирит хамт хөвж агуулгыг бууруулж байна (шохой нэм)." : X.p.ph > 12 ? "pH хэт өндөр — халькопирит дарагдаж авалт буурлаа." : X.p.col < 15 ? "Цуглуулагч дутуу — авалт бага." : "Хугацаа уртсах тусам авалт өсч, агуулга буурна."}`); X.sync(); }
    },
    tick(dt) {
      shaft.rotation.y += dt * (on ? 16 : 3);
      if (on) { const h = dt * 0.5, q = kin(); t += h; Rc += (q.Rc - Rc) * (1 - Math.exp(-q.kc * h)) * (Rc < q.Rc ? 1 : 0); Rp += (q.Rp - Rp) * (1 - Math.exp(-q.kp * h)) * (Rp < q.Rp ? 1 : 0); Rg = Math.min(0.6, Rg + q.kg * h * (1 - Rg)); pad.rotation.x = Math.sin(t * 6) * 0.5;
        if (t >= 16) { on = false; X.act("run", { n: "Флотаци", on: false }); X.note("16 минут — флотаци дууслаа"); } }
      scrAcc += dt; if (scrAcc > 0.12) { scrAcc = 0; render(); }
    },
    read: () => [["Хугацаа", t.toFixed(1), "мин"], ["Авалт ε", (Rc * 100).toFixed(1), "%"], ["Агуулга β", grade().toFixed(2), "% Cu"], ["Концентрат", cm().toFixed(0), "г"], ["Эх хүдэр α", F0.toFixed(2), "% Cu"]],
    busy: () => on,
    snap: () => ({ on, t: +t.toFixed(2), run, Rc: +Rc.toFixed(4), Rp: +Rp.toFixed(4), Rg: +Rg.toFixed(5) }),
    load(s) { if (!s) return; on = !!s.on; t = s.t || 0; run = s.run || 0; Rc = s.Rc || 0; Rp = s.Rp || 0; Rg = s.Rg || 0; X.act("run", { n: on ? "Зогсоох" : "Флотаци", on }); render(); },
  };
}

L.sim("sep", (X, mode, sub) => mode === "extract" ? sepExtract(X) : mode === "cryst" ? sepCryst(X) : mode === "filter" ? sepFilter(X) : mode === "dry" ? sepDry(X) : mode === "flot" ? sepFlot(X)
  : sub === "waste" ? sepWaste(X) : sub === "cement" ? sepCement(X) : sepSieve(X, sub === "agg"));

})();
