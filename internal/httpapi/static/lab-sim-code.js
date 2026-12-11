/* surgalt.mn — лабораторийн хөдөлгүүр «code» (Программчлал, компьютер): компьютерийн ангийн ширээн дээрх 9 горим.
   pc — компьютер угсрах (POST, тэжээлийн төсөв), flow — блок схем (3D блок, жетон), block — блок программчлал (тайз, робот, үзэг),
   py — Python мөр мөрөөр (жижиг интерпретатор, санах ойн хайрцаг), web — HTML/CSS (жижиг задлагч + байршуулагч, box model),
   db — өгөгдлийн сангийн асуулга (SQL үүсгэгч, индекс), net — сүлжээний пакет (ARP, свич, чиглүүлэгч, TTL),
   pass — нууц үгийн бат бөх (энтропи, brute-force), sheet — хүснэгт, график (томьёоны хөдөлгүүр, 3D график).
   Бүх тооцоо, интерпретатор JS дээр бодитоор ажиллана (eval ашиглахгүй). Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const toward = (v, to, d) => v < to ? Math.min(to, v + d) : Math.max(to, v - d);
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const PALC = ["#3b82f6", "#f97316", "#22c55e", "#e11d48", "#a855f7", "#14b8a6", "#eab308", "#ec4899", "#64748b", "#84cc16"];
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; };
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", p10 = (k) => "10" + String(k).replace("-", "⁻").replace(/\d/g, (d) => SUP[d]);
const big = (v) => { if (!isFinite(v)) return "∞"; if (v < 1e6) return Math.round(v).toLocaleString("en-US").replace(/,/g, " "); const k = Math.floor(Math.log10(v)); return (v / 10 ** k).toFixed(2) + "·" + p10(k); };
// Хугацааг уншигдахуйц болгох (с → мин/цаг/хоног/жил)
const dur = (s) => { if (!isFinite(s)) return "∞"; if (s < 1e-3) return "агшин зуур"; if (s < 1) return (s * 1e3).toFixed(0) + " мс"; if (s < 120) return s.toFixed(1) + " с"; if (s < 7200) return (s / 60).toFixed(1) + " мин"; if (s < 172800) return (s / 3600).toFixed(1) + " цаг"; if (s < 3.156e7 * 2) return (s / 86400).toFixed(0) + " хоног"; const y = s / 3.156e7; if (y < 1e4) return y.toFixed(0) + " жил"; if (y < 1e6) return (y / 1e3).toFixed(0) + " мянган жил"; if (y < 1e9) return (y / 1e6).toFixed(1) + " сая жил"; if (y < 1e12) return (y / 1e9).toFixed(1) + " тэрбум жил"; return big(y) + " жил"; };

/* ---------- 2D канвас (дэлгэцийн програм) ---------- */
const FN = "Manrope, system-ui, sans-serif", MONO = "ui-monospace, Menlo, Consolas, monospace";
function tx(c, s, x, y, o = {}) { c.font = `${o.w || 600} ${o.s || 15}px ${o.m ? MONO : FN}`; c.fillStyle = o.c || "#e2e8f0"; c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillText(String(s), x, y); }
function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function pnl(c, x, y, w, h, t, sub) { rr(c, x, y, w, h, 10); c.fillStyle = "#0f172a"; c.fill(); c.strokeStyle = "#24324f"; c.lineWidth = 1.5; c.stroke(); if (t) tx(c, t, x + 12, y + 16, { s: 15, w: 700, c: "#93c5fd" }); if (sub) tx(c, sub, x + w - 12, y + 16, { s: 13, c: "#94a3b8", a: "right" }); }
function chrome(c, W, H, title, right) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0c1324"); g.addColorStop(1, "#080d18"); c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = "#141d33"; c.fillRect(0, 0, W, 34);
  ["#ef4444", "#f59e0b", "#22c55e"].forEach((cc, i) => { c.fillStyle = cc; c.beginPath(); c.arc(18 + i * 18, 17, 5.5, 0, TAU); c.fill(); });
  tx(c, title, 78, 17, { s: 16, w: 700, c: "#e2e8f0" });
  if (right) tx(c, right, W - 14, 17, { s: 15, c: "#93c5fd", a: "right", m: true });
}
function barH(c, x, y, w, h, f, col, bg = "#1e293b") { rr(c, x, y, w, h, h / 2); c.fillStyle = bg; c.fill(); if (f > 0) { rr(c, x, y, Math.max(h, w * clamp(f, 0, 1)), h, h / 2); c.fillStyle = col; c.fill(); } }
function clipTx(c, s, x, y, mw, o) { c.save(); c.beginPath(); c.rect(x - 2, y - 30, mw + 2, 60); c.clip(); tx(c, s, x, y, o); c.restore(); }
function wrapTx(c, s, x, y, mw, lh, o = {}, max = 9) { c.font = `${o.w || 600} ${o.s || 15}px ${o.m ? MONO : FN}`; const words = String(s).split(" "); let line = "", n = 0; for (const w of words) { const t = line ? line + " " + w : w; if (c.measureText(t).width > mw && line) { tx(c, line, x, y, o); y += lh; line = w; if (++n >= max) return y; } else line = t; } if (line) tx(c, line, x, y, o); return y + lh; }
// Өнгөт кодын мөр: [[текст, өнгө], …] хэсгүүдийг моно үсгээр дараалуулан зурна
function segs(c, parts, x, y, s = 15) { c.font = `600 ${s}px ${MONO}`; c.textAlign = "left"; c.textBaseline = "middle"; for (const [t, col] of parts) { c.fillStyle = col || "#e2e8f0"; c.fillText(t, x, y); x += c.measureText(t).width; } return x; }

/* ---------- 3D туслах ---------- */
function texOf(X, cv) { const t = new X.T.CanvasTexture(cv); t.encoding = X.T.sRGBEncoding; t.anisotropy = 4; return t; }
function planeTex(X, w, h, cv, o = {}) {
  const T = X.T, tex = texOf(X, cv);
  const m = new T.Mesh(new T.PlaneGeometry(w, h), o.basic ? new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.tr, side: o.side ? T.DoubleSide : T.FrontSide }) : new T.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.6, metalness: o.m ?? 0, transparent: !!o.tr, side: o.side ? T.DoubleSide : T.FrontSide }));
  if (o.tr) m.material.depthWrite = false;
  m.refresh = () => { tex.needsUpdate = true; }; return m;
}
const ledMat = (X, c, i = 1) => new X.T.MeshStandardMaterial({ color: X.col("#0a0a0a"), emissive: X.col(c), emissiveIntensity: i, roughness: 0.4 });
const ownMat = (X, c, o = {}) => { const m = new X.T.MeshStandardMaterial({ color: X.col(c), roughness: o.r ?? 0.55, metalness: o.m ?? 0 }); if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; } if (o.op != null && o.op < 1) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; } return m; };
// Төвтэй хайрцаг / тэнхлэг сонгодог цилиндр
function prim(X) {
  const T = X.T, M_ = (c, o) => typeof c === "string" ? X.mat(c, o || {}) : c;
  const bx = (w, h, d, c, o, x = 0, y = 0, z = 0) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), M_(c, o)); m.position.set(x, y, z); return m; };
  const cy = (r, h, c, o, x = 0, y = 0, z = 0, ax = "y", seg = 24) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, h, seg), M_(c, o)); if (ax === "z") m.rotation.x = Math.PI / 2; else if (ax === "x") m.rotation.z = Math.PI / 2; m.position.set(x, y, z); return m; };
  return { bx, cy };
}
// a → b хоёр цэгийн хоорондох саваа
function rod(X, r, c, o) { const T = X.T, m = new T.Mesh(new T.CylinderGeometry(r, r, 1, 10), typeof c === "string" ? X.mat(c, o || {}) : c), d = new T.Vector3(), up = new T.Vector3(0, 1, 0); m.setAB = (a, b) => { d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = Math.max(1e-4, d.length()); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(up, d.multiplyScalar(1 / l)); return m; }; return m; }
// Сэнс: цагираг + эргэдэг далбаа (+z тийш харна)
function fanBlades() { const bc = canvas(128, 128), b2 = bc.getContext("2d"); b2.translate(64, 64); b2.fillStyle = "rgba(190,215,245,.82)"; for (let i = 0; i < 7; i++) { b2.rotate(TAU / 7); b2.beginPath(); b2.ellipse(0, -30, 13, 30, 0.5, 0, TAU); b2.fill(); } b2.fillStyle = "#374151"; b2.beginPath(); b2.arc(0, 0, 15, 0, TAU); b2.fill(); return bc; }
function fan(X, r, ringC = "#111827") { const T = X.T, g = new T.Group(); const ring = new T.Mesh(new T.TorusGeometry(r, r * 0.09, 8, 36), X.mat(ringC, { r: 0.4 })); g.add(ring); const back = new T.Mesh(new T.CircleGeometry(r, 28), X.mat("#0b0d11", { side: 2 })); back.position.z = -0.02; g.add(back); const bl = planeTex(X, r * 1.9, r * 1.9, fanBlades(), { tr: true, basic: true, side: true }); bl.position.z = 0.01; g.add(bl); g.blade = bl; return g; }
// Таблет (налуу жижиг дэлгэц)
function tablet(X, w, h, px) {
  const T = X.T, g = new T.Group(), sl = new T.Group(); sl.position.set(0, 0.06, 0); sl.rotation.x = -1.02; g.add(sl);
  sl.add(X.rbox(w + 0.24, h + 0.24, 0.1, 0.06, "#111827", { r: 0.4 })); const cv = canvas(px, Math.round(px * h / w)), p = planeTex(X, w, h, cv, { basic: true }); p.position.set(0, (h + 0.24) / 2, 0.056); sl.add(p);
  const leg = X.box(w * 0.5, 0.06, (h + 0.24) * 0.55, "#1f2937"); leg.position.set(0, 0, -(h + 0.24) * 0.28); g.add(leg);
  const st = X.box(0.5, (h + 0.24) * 0.5, 0.06, "#1f2937"); st.position.set(0, 0, -(h + 0.24) * 0.5); st.rotation.x = 0.25; g.add(st);
  return { g, cv, ctx: cv.getContext("2d"), W: cv.width, H: cv.height, refresh: p.refresh };
}
let AC = null;
function beep(pat, f = 880) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== "running") return; let t = AC.currentTime + 0.05; for (const d of pat) { const o = AC.createOscillator(), g = AC.createGain(); o.type = "square"; o.frequency.value = f; g.gain.value = 0.05; o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d); t += d + 0.16; } } catch {} }

/* ======================= нийтлэг ширээ: дэлгэц, гар, хулгана ======================= */
function desk(X, o = {}) {
  const T = X.T, mx = o.mx ?? -4.6, mz = o.mz ?? -1.7, kx = o.kx ?? mx, kz = o.kz ?? 1.5;
  const mon = X.monitor({ w: o.mw || 5.2, h: o.mh || 3.2 }); X.add(mon.g, mx, 0, mz, o.mr || 0);
  let mouse = null;
  if (o.kb !== false) {
    const kb = new T.Group(); kb.add(X.rbox(3.4, 0.13, 1.15, 0.05, "#252b35", { r: 0.5 }));
    const kc = canvas(512, 168), k2 = kc.getContext("2d"); k2.fillStyle = "#171b22"; k2.fillRect(0, 0, 512, 168);
    const key = (x, y, w) => { rr(k2, x, y, w, 27, 5); k2.fillStyle = "#3b4352"; k2.fill(); k2.fillStyle = "#4d5767"; k2.fillRect(x + 3, y + 2, w - 6, 3); };
    [14, 14, 13, 12].forEach((n, r) => { const w = (500 - (n - 1) * 4) / n; for (let i = 0; i < n; i++) key(6 + i * (w + 4), 6 + r * 32, w); });
    [[6, 44], [54, 44], [104, 44], [154, 206], [364, 44], [412, 44], [460, 46]].forEach(([x, w]) => key(x, 134, w));
    const kp = planeTex(X, 3.26, 1.04, kc); kp.rotation.x = -Math.PI / 2; kp.position.y = 0.136; kb.add(kp);
    X.add(kb, kx, 0, kz, o.kr || 0); X.tag(kb, "Гар (клавиатур)");
    if (o.mouse !== false) { X.add(X.rbox(1.3, 0.03, 1.1, 0.03, "#1e3a5f", { r: 0.9 }), kx + 2.55, 0, kz); mouse = X.add(X.sphere(0.2, "#2b313b", { seg: 18, r: 0.35 }), kx + 2.55, 0.06, kz + 0.05); mouse.scale.set(0.82, 0.45, 1.3); X.tag(mouse, "Хулгана"); }
  }
  const ov = X.overlay({ title: o.title || "Дэлгэц", w: 340, h: Math.round(340 * mon.H / mon.W), hidden: !!o.ovHidden || innerWidth < 760 });
  let pk = 0;
  const D = { mon, ov, c: mon.ctx, W: mon.W, H: mon.H, draw: null, _d: true, _t: 9, mx, mz,
    dirty() { D._d = true; },
    poke() { pk = 0.2; D._d = true; },
    paint() {
      if (!D.draw) return;
      const c = D.c; c.save(); try { D.draw(c, D.W, D.H); } catch (e) { console.error(e); } c.restore(); mon.refresh();
      if (!ov.el.hidden) { ov.ctx.clearRect(0, 0, ov.W, ov.H); ov.ctx.drawImage(mon.cv, 0, 0, ov.W, ov.H); }
    },
    tick(dt) {
      if (pk > 0 && mouse) { pk -= dt; mouse.position.y = pk > 0.1 ? 0.035 : 0.06; }
      D._t += dt; if (D._d && D._t >= 0.1) { D._t = 0; D._d = false; D.paint(); }
    } };
  X.tag(mon.g, "Дэлгэц — дарж томоор харах", () => { ov.show(ov.el.hidden); D.paint(); });
  return D;
}
const M = {};

/* ======================= pc — компьютер угсрах ======================= */
M.pc = (X, D) => {
  const T = X.T, { bx, cy } = prim(X), C = [0.6, 0, -0.7], ZB = -0.84;
  const BOARD = [{ n: "A суурь · DDR4", sock: "A", ddr: 4 }, { n: "B суурь · DDR5", sock: "B", ddr: 5 }];
  const CPU = [{ n: "4 цөм · 3.6 ГГц", sock: "A", tdp: 65, sc: 4200, ig: 1 }, { n: "6 цөм · 4.4 ГГц", sock: "A", tdp: 95, sc: 9500, ig: 1 }, { n: "8 цөм · 5.0 ГГц", sock: "B", tdp: 125, sc: 16500, ig: 0 }, { n: "16 цөм · 5.5 ГГц", sock: "B", tdp: 170, sc: 30000, ig: 0 }];
  const COOL = [{ n: "Хайрцагны хөргөгч", cap: 95 }, { n: "Цамхаг хөргөгч", cap: 200 }];
  const RAM = [{ n: "8 ГБ DDR4", gb: 8, ddr: 4, k: 1 }, { n: "16 ГБ DDR4", gb: 16, ddr: 4, k: 2 }, { n: "16 ГБ DDR5", gb: 16, ddr: 5, k: 2 }, { n: "32 ГБ DDR5", gb: 32, ddr: 5, k: 2 }];
  const GPU = [{ n: "Байхгүй", w: 0, sc: 0 }, { n: "Анхан шат 4 ГБ", w: 75, sc: 5200 }, { n: "Дунд 8 ГБ", w: 200, sc: 14500 }, { n: "Дээд 16 ГБ", w: 350, sc: 30500 }];
  const DISK = [{ n: "HDD 1 ТБ", w: 9, boot: 38, sp: 160 }, { n: "SATA SSD 500 ГБ", w: 3, boot: 14, sp: 550 }, { n: "NVMe SSD 1 ТБ", w: 6, boot: 7, sp: 3500 }];
  const PSU = [300, 450, 650, 850];
  const S = () => ({ board: BOARD[X.p.board], cpu: CPU[X.p.cpu], cool: COOL[X.p.cool], ram: RAM[X.p.ram], gpu: GPU[X.p.gpu], disk: DISK[X.p.disk], psu: PSU[X.p.psu] });
  const ORDER = ["cpu", "cool", "ram", "disk", "gpu", "psu", "cab"];
  const NAME = { cpu: "Процессор (CPU)", cool: "Хөргөгч", ram: "Санах ой (RAM)", disk: "Диск", gpu: "Видео карт (GPU)", psu: "Тэжээлийн блок (PSU)", cab: "Кабелиуд" };

  /* ---- их бие (хажуугийн таг нь авагдсан) ---- */
  const cg = new T.Group(); X.add(cg, ...C);
  const steel = { m: 0.45, r: 0.45 };
  cg.add(bx(4.8, 0.08, 2.0, "#2a2f38", steel, 0, 0.16, 0), bx(4.8, 0.08, 2.0, "#2a2f38", steel, 0, 5.24, 0), bx(4.8, 5.16, 0.06, "#3a414d", steel, 0, 2.7, -1.0), bx(0.08, 5.16, 2.0, "#2a2f38", steel, -2.4, 2.7, 0), bx(0.3, 5.16, 2.04, "#181c22", { r: 0.4, m: 0.3 }, 2.55, 2.7, 0));
  [[-2.1, -0.75], [-2.1, 0.75], [2.3, -0.75], [2.3, 0.75]].forEach(([x, z]) => cg.add(cy(0.15, 0.12, "#111827", null, x, 0.06, z)));
  const pcb = canvas(512, 544), pc = pcb.getContext("2d"); pc.fillStyle = "#0f3d2a"; pc.fillRect(0, 0, 512, 544); pc.strokeStyle = "rgba(250,204,21,.38)"; pc.lineWidth = 1.3;
  for (let k = 0; k < 34; k++) { pc.beginPath(); const y = 60 + k * 9; pc.moveTo(250, y); pc.lineTo(330, y); pc.lineTo(350, y + 14); pc.lineTo(470, y + 14); pc.stroke(); }
  for (let k = 0; k < 22; k++) { pc.beginPath(); const x = 40 + k * 9; pc.moveTo(x, 300); pc.lineTo(x, 380); pc.lineTo(x + 12, 400); pc.lineTo(x + 12, 520); pc.stroke(); }
  for (let k = 0; k < 90; k++) { pc.fillStyle = k % 5 ? "rgba(203,213,225,.55)" : "rgba(30,41,59,.9)"; pc.fillRect((k * 53) % 490 + 8, (k * 97) % 520 + 8, k % 5 ? 5 : 12, k % 5 ? 3 : 8); }
  cg.add(bx(3.3, 3.5, 0.05, "#0f3d2a", { r: 0.6 }, -0.65, 3.3, ZB - 0.025)); const pt = planeTex(X, 3.3, 3.5, pcb, { r: 0.55 }); pt.position.set(-0.65, 3.3, ZB + 0.002); cg.add(pt);
  cg.add(bx(0.78, 0.78, 0.06, "#cbd5e1", { m: 0.8, r: 0.3 }, -0.9, 4.05, ZB + 0.03), bx(0.6, 0.6, 0.064, "#1e293b", null, -0.9, 4.05, ZB + 0.03));
  [0.15, 0.42].forEach((x) => cg.add(bx(0.09, 1.6, 0.08, "#111827", null, x, 3.95, ZB + 0.04)));
  cg.add(bx(2.2, 0.09, 0.08, "#111827", null, -0.9, 2.5, ZB + 0.04), bx(1.1, 0.24, 0.26, "#475569", { m: 0.6, r: 0.35 }, -0.9, 4.78, ZB + 0.13), bx(0.5, 1.3, 0.5, "#9ca3af", { m: 0.7, r: 0.35 }, -2.02, 4.2, ZB + 0.25));
  cg.add(bx(0.6, 0.6, 0.12, "#334155", { m: 0.5, r: 0.4 }, 0.5, 2.0, ZB + 0.06), bx(0.14, 0.7, 0.14, "#e5e7eb", null, 0.87, 3.9, ZB + 0.07), bx(0.4, 0.14, 0.14, "#e5e7eb", null, -1.7, 4.92, ZB + 0.07), bx(0.95, 0.26, 0.02, "#0b1220", null, -0.9, 3.0, ZB + 0.01), cy(0.11, 0.03, "#d1d5db", { m: 0.9, r: 0.2 }, 0.2, 2.75, ZB + 0.02, "z"));
  const dled = ["CPU", "DRAM", "VGA", "BOOT"].map((n, i) => { const l = new T.Mesh(new T.SphereGeometry(0.045, 10, 8), ledMat(X, "#ef4444", 0)); l.position.set(0.87, 3.3 - i * 0.14, ZB + 0.03); cg.add(l); return l; });
  const dl = X.text("CPU\nDRAM\nVGA\nBOOT", { w: 0.3, size: 30, color: "#e2e8f0" }); dl.position.set(0.62, 3.09, ZB + 0.004); cg.add(dl);
  cg.add(bx(1.3, 0.04, 1.6, "#3b424e", steel, 1.6, 0.62, -0.1), bx(1.3, 0.04, 1.6, "#3b424e", steel, 1.6, 1.12, -0.1), bx(0.04, 0.94, 1.6, "#3b424e", steel, 0.95, 0.67, -0.1), bx(0.04, 0.94, 1.6, "#3b424e", steel, 2.25, 0.67, -0.1));
  const fans = []; // {f, k, sp}
  [2.45, 4.05].forEach((y) => { const f = fan(X, 0.6); f.rotation.y = -Math.PI / 2; f.position.set(2.36, y, 0); cg.add(f); fans.push({ f, k: null, sp: 1 }); });
  const pbtn = cy(0.11, 0.05, "#9ca3af", { m: 0.7, r: 0.3 }, 2.55, 5.3, 0.6); cg.add(pbtn); X.tag(pbtn, "Асаах товч", () => power());
  const pled = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), ledMat(X, "#22c55e", 0)); pled.position.set(2.55, 5.3, 0.25); cg.add(pled);
  X.tag(cg, "Их бие (case) — эх хавтантай, хажуугийн таг авагдсан");
  X.tag(pt, "Эх хавтан: CPU суурь, RAM үүр, PCIe үүр, M.2, оношилгооны LED");
  // кабелиуд (их биен доторх) — холбосны дараа харагдана
  const cabG = new T.Group(); cg.add(cabG); cabG.visible = false;
  const tubeL = (pts, r, c) => { const m = X.tube(pts.map((p) => [p[0], p[1], p[2]]), r, c, { r: 0.6, seg: 28 }); cabG.add(m); return m; };
  tubeL([[-0.95, 1.12, -0.35], [0.4, 1.35, -0.55], [1.2, 2.2, -0.7], [1.15, 3.5, -0.72], [0.9, 3.9, ZB + 0.16]], 0.085, "#111827");
  tubeL([[-2.1, 1.12, -0.5], [-2.28, 2.2, -0.86], [-2.3, 4.2, -0.9], [-2.1, 4.95, -0.82], [-1.75, 4.93, ZB + 0.16]], 0.05, "#1f2937");
  const cabGpu = tubeL([[-1.3, 1.12, 0.3], [0.3, 1.5, 0.55], [0.72, 2.1, 0.45], [0.6, 2.62, 0.2], [0.2, 2.56, 0.05]], 0.055, "#1f2937");
  const cabSata = [tubeL([[-0.8, 1.0, 0.5], [0.3, 0.5, 0.75], [1.1, 0.5, 0.78], [1.5, 0.8, 0.72]], 0.04, "#1f2937"), tubeL([[1.75, 0.8, 0.72], [1.9, 1.5, 0.3], [1.4, 1.9, -0.5], [0.9, 2.1, ZB + 0.06]], 0.03, "#dc2626")];

  /* ---- эд ангиуд ---- */
  const parts = {}, items = [];
  const item = (g, k) => { const it = { g, k, hp: new T.Vector3(), hq: new T.Quaternion(), sp: new T.Vector3(), sq: new T.Quaternion(), t: 0, to: 0 }; X.g.add(g); items.push(it); return it; };
  const eu = new T.Euler();
  const pose = (it, hp, hr, sp, sr) => { it.hp.set(...hp); it.hq.setFromEuler(eu.set(...hr)); it.sp.set(sp[0] + C[0], sp[1] + C[1], sp[2] + C[2]); it.sq.setFromEuler(eu.set(...sr)); it._d = true; };
  // Шошго нь эд ангийн дээд-арын ирмэгт (layout() байрлуулна): шошго эд анги, бусад шошгоо халхлахгүй
  const mkPart = (k, its) => { parts[k] = { k, on: false, items: its }; its.forEach((it) => X.tag(it.g, NAME[k] + " — дарж суулгана / авна", () => click(k))); parts[k].lbl = X.label(NAME[k].replace(/ \(.*/, ""), [0, 0, 0]); };
  // CPU
  const gCpu = new T.Group(); gCpu.add(bx(0.56, 0.56, 0.03, "#166534", null, 0, 0, 0.015), bx(0.44, 0.44, 0.04, "#cbd5e1", { m: 0.9, r: 0.22 }, 0, 0, 0.05));
  const cpuT = X.text("CPU", { w: 0.3, size: 40, color: "#334155" }); cpuT.position.z = 0.072; gCpu.add(cpuT);
  mkPart("cpu", [item(gCpu, "cpu")]);
  // хөргөгч: суурь, хавирга, сэнс
  const gCool = new T.Group(), coolIn = new T.Group(); gCool.add(coolIn);
  coolIn.add(bx(0.6, 0.6, 0.08, "#b45309", { m: 0.8, r: 0.3 }, 0, 0, 0.04));
  for (let i = 0; i < 9; i++) coolIn.add(bx(0.96, 0.96, 0.03, "#cbd5e1", { m: 0.85, r: 0.3 }, 0, 0, 0.14 + i * 0.065));
  [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].forEach(([x, y]) => coolIn.add(cy(0.035, 0.62, "#b45309", { m: 0.8, r: 0.3 }, x, y, 0.38, "z", 10)));
  const cf = fan(X, 0.44, "#1f2937"); cf.position.z = 0.76; coolIn.add(cf); fans.push({ f: cf, k: "cool", sp: 1.6 });
  mkPart("cool", [item(gCool, "cool")]);
  // RAM ×2
  const ramC = canvas(64, 256), rc = ramC.getContext("2d"); const ramTex = texOf(X, ramC), ramMat = new T.MeshStandardMaterial({ map: ramTex, roughness: 0.45, metalness: 0.2 });
  const paintRam = () => { const d5 = S().ram.ddr === 5; rc.fillStyle = d5 ? "#7c2d12" : "#1e3a8a"; rc.fillRect(0, 0, 64, 256); rc.fillStyle = "rgba(255,255,255,.14)"; for (let i = 0; i < 6; i++) rc.fillRect(8, 14 + i * 40, 48, 26); rc.save(); rc.translate(34, 128); rc.rotate(-Math.PI / 2); rc.fillStyle = "#fff"; rc.font = "800 26px Manrope, sans-serif"; rc.textAlign = "center"; rc.fillText(S().ram.n, 0, 8); rc.restore(); ramTex.needsUpdate = true; };
  const ramIt = [0, 1].map(() => { const g = new T.Group(); const m = new T.Mesh(new T.BoxGeometry(0.06, 1.5, 0.3), [ramMat, ramMat, X.mat("#111827"), X.mat("#111827"), X.mat("#111827"), X.mat("#111827")]); m.position.z = 0.2; g.add(m, bx(0.03, 1.4, 0.05, "#eab308", { m: 0.9, r: 0.3 }, 0, 0, 0.025)); return item(g, "ram"); });
  mkPart("ram", ramIt);
  // диск: HDD / SATA SSD / NVMe
  const gDisk = new T.Group(), dHdd = new T.Group(), dSsd = new T.Group(), dNv = new T.Group(); gDisk.add(dHdd, dSsd, dNv);
  dHdd.add(bx(1.0, 0.26, 1.46, "#9ca3af", { m: 0.8, r: 0.3 }, 0, 0.13, 0)); const hl = X.text("HDD 1 ТБ\n7200 эрг/мин", { w: 0.8, size: 44, color: "#111827", bg: "#f8fafc" }); hl.rotation.x = -Math.PI / 2; hl.position.set(0, 0.265, 0.1); dHdd.add(hl);
  dSsd.add(bx(0.7, 0.07, 1.0, "#111827", { r: 0.4 }, 0, 0.035, 0)); const sl2 = X.text("SSD\n500 ГБ", { w: 0.5, size: 44, color: "#f8fafc", bg: "#2563eb" }); sl2.rotation.x = -Math.PI / 2; sl2.position.set(0, 0.075, 0); dSsd.add(sl2);
  dNv.add(bx(0.8, 0.22, 0.02, "#14532d", null, 0, 0, 0.01), bx(0.3, 0.16, 0.03, "#111827", null, -0.15, 0, 0.03), bx(0.16, 0.14, 0.03, "#111827", null, 0.2, 0, 0.03), bx(0.03, 0.2, 0.022, "#eab308", { m: 0.9 }, -0.39, 0, 0.011));
  mkPart("disk", [item(gDisk, "disk")]);
  // видео карт
  const gGpu = new T.Group(), gpuIn = new T.Group(); gGpu.add(gpuIn);
  gpuIn.add(bx(2.4, 0.34, 1.08, "#1f2937", { r: 0.4, m: 0.3 }, 0, -0.2, 0.56), bx(2.4, 0.03, 1.1, "#475569", { m: 0.7, r: 0.3 }, 0, -0.015, 0.55), bx(0.04, 0.5, 1.2, "#d1d5db", { m: 0.9, r: 0.25 }, -1.22, -0.2, 0.55), bx(1.6, 0.06, 0.06, "#eab308", { m: 0.9, r: 0.3 }, -0.3, -0.02, 0.0));
  const gled = bx(2.0, 0.05, 0.03, ledMat(X, "#22d3ee", 0.15), null, 0, -0.12, 1.11); gpuIn.add(gled);
  [-0.6, 0.6].forEach((x) => { const f = fan(X, 0.42, "#0b0d11"); f.rotation.x = Math.PI / 2; f.position.set(x, -0.385, 0.56); gpuIn.add(f); fans.push({ f, k: "gpu", sp: 1.3 }); });
  mkPart("gpu", [item(gGpu, "gpu")]);
  // тэжээлийн блок
  const gPsu = new T.Group(); gPsu.add(bx(1.6, 0.9, 1.5, "#111827", { r: 0.45, m: 0.3 }, 0, 0.45, 0));
  const pf = fan(X, 0.55, "#374151"); pf.rotation.x = -Math.PI / 2; pf.position.set(0, 0.91, 0); gPsu.add(pf); fans.push({ f: pf, k: "psu", sp: 0.9 });
  const psuC = canvas(256, 128), psc = psuC.getContext("2d"), psuL = planeTex(X, 1.3, 0.65, psuC, { r: 0.5 }); psuL.position.set(0, 0.45, 0.752); gPsu.add(psuL);
  const paintPsu = () => { psc.fillStyle = "#f8fafc"; psc.fillRect(0, 0, 256, 128); psc.fillStyle = "#111827"; psc.font = "800 54px Manrope, sans-serif"; psc.textAlign = "center"; psc.fillText(S().psu + " Вт", 128, 62); psc.font = "700 20px Manrope, sans-serif"; psc.fillStyle = "#b45309"; psc.fillText("ТЭЖЭЭЛИЙН БЛОК · 80+", 128, 102); psuL.refresh(); };
  mkPart("psu", [item(gPsu, "psu")]);
  // кабелийн багц
  const gCab = new T.Group(); [0.42, 0.34, 0.26].forEach((r, i) => { const t = new T.Mesh(new T.TorusGeometry(r, 0.055, 8, 28), X.mat(i === 1 ? "#dc2626" : "#111827", { r: 0.6 })); t.rotation.x = -Math.PI / 2; t.position.y = 0.06 + i * 0.09; gCab.add(t); });
  gCab.add(bx(0.2, 0.14, 0.5, "#e5e7eb", null, 0.5, 0.08, 0), bx(0.16, 0.12, 0.2, "#e5e7eb", null, -0.45, 0.07, 0.15));
  mkPart("cab", [item(gCab, "cab")]);

  function layout() {
    const s = S(), R = Math.PI / 2, at = (k, x, y, z) => { parts[k].lbl.pos = [x, y, z]; };
    // Угсраагүй эд ангиуд: их биеийн өмнө нэг эгнээ (хөргөгч, CPU, RAM, кабель, видео карт), баруун талд тэжээлийн блок, диск.
    // Шошгоны цэг — эд ангийн дээд арын ирмэг: анхны харагдацад шошгонууд давхцахгүй, эд анги (сэнс, Вт-ын наалт)-ыг халхлахгүй.
    pose(parts.cpu.items[0], [-1.05, 0.0, 2.85], [-R, 0, 0], [-0.9, 4.05, ZB + 0.06], [0, 0, 0]); at("cpu", -1.05, 0.1, 2.57);
    const cs = X.p.cool ? 1.14 : 1; coolIn.scale.set(cs, cs, X.p.cool ? 1.55 : 1);
    pose(parts.cool.items[0], [-2.45, 0.0, 2.8], [-R, 0, 0], [-0.9, 4.05, ZB + 0.13], [0, 0, 0]); at("cool", -2.45, X.p.cool ? 1.24 : 0.84, 2.8 - 0.5 * cs);
    ramIt.forEach((it, i) => { pose(it, [0.65, 0.035, 2.4 + i * 0.5], [0, 0, R], [0.15 + i * 0.27, 3.95, ZB + 0.06], [0, 0, 0]); it.g.visible = i < s.ram.k; }); at("ram", 0.65, 0.1, 2.45);
    dHdd.visible = X.p.disk === 0; dSsd.visible = X.p.disk === 1; dNv.visible = X.p.disk === 2;
    if (X.p.disk === 2) pose(parts.disk.items[0], [6.73, 0.0, 1.4], [-R, 0, 0], [-0.9, 3.0, ZB + 0.025], [0, 0, 0]); else pose(parts.disk.items[0], [6.73, 0.0, 1.4], [0, R, 0], [1.6, 0.64, -0.1], [0, 0, 0]);
    at("disk", 6.73, [0.3, 0.1, 0.07][X.p.disk], 1.4 - [0.5, 0.35, 0.11][X.p.disk]);
    gpuIn.scale.x = [1, 0.8, 1, 1.14][X.p.gpu]; gGpu.visible = X.p.gpu > 0; parts.gpu.lbl.show(X.p.gpu > 0 && !parts.gpu.on);
    pose(parts.gpu.items[0], [4.4, 0.0, 2.0], [0, 0, Math.PI], [-0.8, 2.5, ZB + 0.08], [0, 0, 0]); at("gpu", 4.4, 0.45, 2.0);
    pose(parts.psu.items[0], [6.9, 0, -2.2], [0, -0.35, 0], [-1.5, 0.2, 0], [0, 0, 0]); at("psu", 6.9, 0.98, -2.95);
    pose(parts.cab.items[0], [2.2, 0, 2.75], [0, 0, 0], [-1.2, 1.3, 0.4], [0, 0, 0]); at("cab", 2.2, 0.33, 2.27);
    paintRam(); paintPsu(); cabVis();
  }
  function cabVis() { const on = parts.cab.on && parts.cab.items[0].t > 0.97; cabG.visible = on; gCab.visible = !on; cabGpu.visible = parts.gpu.on && X.p.gpu >= 2; cabSata.forEach((m) => (m.visible = parts.disk.on && X.p.disk < 2)); }

  /* ---- нийцэл, тэжээл, оношилгоо ---- */
  const used = (k) => parts[k].on && (k !== "gpu" || X.p.gpu > 0);
  function compat(k) {
    const s = S();
    if (k === "cpu" && s.cpu.sock !== s.board.sock) return `Процессор ${s.cpu.sock} суурьтай, эх хавтан ${s.board.sock} суурьтай — тохирохгүй, суухгүй`;
    if (k === "ram" && s.ram.ddr !== s.board.ddr) return `DDR${s.ram.ddr} санах ой DDR${s.board.ddr} үүрэнд суухгүй (түлхүүрийн ховил өөр)`;
    return "";
  }
  function watts(all) { const s = S(), u = (k) => all || used(k); const l = [["Эх хавтан", 45], ["CPU", u("cpu") ? s.cpu.tdp : 0], ["RAM", u("ram") ? s.ram.k * 5 : 0], ["GPU", (all ? X.p.gpu > 0 : used("gpu")) ? s.gpu.w : 0], ["Диск", u("disk") ? s.disk.w : 0], ["Сэнс", 12 + (u("cool") ? 4 : 0)]]; return { l, total: l.reduce((a, b) => a + b[1], 0) }; }
  function diag() {
    const s = S(), W = watts().total, LG = 0.55, SH = 0.14;
    if (!parts.psu.on) return { st: "dead", txt: "Асахгүй", msg: "Тэжээлийн блок суулгаагүй — компьютер огт асахгүй." };
    if (!parts.cab.on) return { st: "dead", txt: "Асахгүй", msg: "Тэжээлийн кабелиуд (24 пин, CPU 8 пин) холбогдоогүй — эх хавтанд хүчдэл очихгүй." };
    if (W > s.psu) return { st: "trip", txt: "Тэжээл хүрэхгүй", msg: `Хэрэглээ ${W} Вт > тэжээлийн блок ${s.psu} Вт — хэт ачааллын хамгаалалт ажиллаж унтарна.` };
    if (!parts.cpu.on) return { st: "halt", led: 0, beeps: [], txt: "CPU алга", msg: "Процессоргүй: сэнс эргэх боловч POST эхлэхгүй, дохио ч гарахгүй. Оношилгооны «CPU» LED асна." };
    if (!parts.ram.on) return { st: "halt", led: 1, beeps: [LG, LG, LG, LG], txt: "RAM алга · давтагдах урт дохио", msg: "Санах ойгүй: POST зогсож <b>урт дохио тасралтгүй давтагдана</b> (Award BIOS-ийн код; AMI BIOS-д 3 богино дохио), «DRAM» LED асна." };
    if (!used("gpu") && !s.cpu.ig) return { st: "halt", led: 2, beeps: [LG, SH, SH], txt: "Видео алга · 1 урт 2 богино", msg: "Видео гаралтгүй (видео карт алга, процессор дотоод графикгүй): <b>1 урт, 2 богино дохио</b> (Award BIOS; AMI BIOS-д 1 урт 8 богино), «VGA» LED асна." };
    if (!parts.cool.on) return { st: "nofan", video: 1, beeps: [SH], txt: "CPU Fan Error · хэт халалт", msg: "Хөргөгчгүй: «CPU Fan Error», процессор хэдхэн секундэд 105 °C хүрч хамгаалалтаар унтарна." };
    if (!parts.disk.on) return { st: "noboot", video: 1, led: 3, beeps: [SH], txt: "Ачаалах диск алга", msg: "POST амжилттай (1 богино дохио), гэвч үйлдлийн систем ачаалах диск олдсонгүй — «BOOT» LED асна." };
    return { st: "ok", video: 1, beeps: [SH], txt: "POST OK", hot: s.cpu.tdp > s.cool.cap, tight: W > s.psu * 0.8, msg: "" };
  }
  function score() { const s = S(), hot = s.cpu.tdp > s.cool.cap; const g = used("gpu") ? s.gpu.sc : (s.cpu.ig ? 1500 : 0); return { cpu: Math.round(s.cpu.sc * (hot ? 0.6 : 1)), gpu: g, hot, total: Math.round((0.5 * s.cpu.sc * (hot ? 0.6 : 1) + 0.5 * g) * ({ 8: 0.85, 16: 1, 32: 1.08 }[s.ram.gb]) * (s.ram.ddr === 5 ? 1.05 : 1) * [0.9, 1, 1.06][X.p.disk]) }; }

  /* ---- суулгах / авах ---- */
  const pw = { on: false, t: 0, d: {}, stage: "", temp: 38, lines: [], bt: 3, beeped: false };
  let queue = [], qT = 0, lastTest = null, quiet = false, pend = false;
  const say = (m, bad) => { if (!quiet) X.note(m, bad); };
  function setOn(k, on) { const p = parts[k]; p.on = on; p.items.forEach((it) => (it.to = on ? 1 : 0)); p.lbl.show(!on && (k !== "gpu" || X.p.gpu > 0)); paintTab(); bars(); steps(); }
  function install(k) {
    if (pw.on) return say("Эхлээд компьютерээ унтраана — тэжээлтэй үед эд анги бүү хөнд!", true), false;
    if (parts[k].on) return true;
    if (k === "gpu" && X.p.gpu === 0) return say("Видео карт сонгогдоогүй («Видео карт» параметр)", true), false;
    const e = compat(k); if (e) return say(e, true), false;
    if (k === "cool" && !parts.cpu.on) return say("Эхлээд процессороо сууринд нь суулгана", true), false;
    if (k === "cab" && !parts.psu.on) return say("Кабель холбохын өмнө тэжээлийн блокоо суулгана", true), false;
    setOn(k, true); say(NAME[k] + " суулгалаа" + (k === "cool" ? " (дулаан дамжуулагч тостой)" : k === "ram" ? " — түгжээ «тог» хийтэл дарна" : "")); return true;
  }
  function remove(k) {
    if (pw.on) return say("Эхлээд компьютерээ унтраана!", true);
    if (k === "cpu" && parts.cool.on) return say("Процессорыг авахын тулд эхлээд хөргөгчийг авна", true);
    if (k !== "cab" && parts.cab.on && k !== "cpu" && k !== "cool" && k !== "ram") return say("Эхлээд кабелиудыг салгана", true);
    setOn(k, false); say(NAME[k] + " авлаа");
  }
  const click = (k) => (parts[k].on ? remove(k) : install(k));
  const nextK = () => ORDER.find((k) => !parts[k].on && (k !== "gpu" || X.p.gpu > 0) && !compat(k));
  function steps() { if (parts.cpu.on && parts.cool.on) X.step(1); if (parts.ram.on && parts.disk.on && (parts.gpu.on || X.p.gpu === 0)) X.step(2); if (parts.psu.on && parts.cab.on) X.step(3); }
  function power(force) {
    if (pw.on) { pw.on = false; pw.stage = ""; dled.forEach((l) => (l.material.emissiveIntensity = 0)); X.act("power", { on: false, n: "Асаах" }); D.dirty(); return; }
    if (items.some((it) => it.t !== it.to) || queue.length) { if (!force) { pend = true; return say("Угсралт дуусмагц асаана"); } items.forEach((it) => (it.t = it.to)); queue = []; }
    const d = diag(), s = S(); pw.d = d; lastTest = { txt: d.txt, sc: d.st === "ok" ? score().total : null, W: watts().total }; X.step(4);
    if (d.st === "dead") { X.result("⚫ " + d.msg); return say("Юу ч болсонгүй — тэжээл алга", true); }
    pw.on = true; pw.t = 0; pw.stage = "post"; pw.temp = 38; pw.beeped = false; pw.bt = clamp(s.disk.boot / 6, 1.4, 6.5); X.act("power", { on: true, n: "Унтраах" });
    const L = [["SURGALT BIOS v2.6 — эх хавтан: " + s.board.n, "#93c5fd"], ["CPU: " + s.cpu.n + " · " + s.cpu.tdp + " Вт … OK", "#e2e8f0"], ["Санах ой: " + s.ram.gb * 1024 + " МБ DDR" + s.ram.ddr + " (" + s.ram.k + " модуль) … OK", "#e2e8f0"], ["Видео: " + (used("gpu") ? s.gpu.n : "процессорын дотоод график"), "#e2e8f0"], ["Диск: " + (parts.disk.on ? s.disk.n + " · " + s.disk.sp + " МБ/с" : "илэрсэнгүй"), parts.disk.on ? "#e2e8f0" : "#fca5a5"], ["Хөргөлт: CPU сэнс " + (parts.cool.on ? "1250 эрг/мин" : "0 эрг/мин ✗"), parts.cool.on ? "#e2e8f0" : "#fca5a5"], ["Тэжээл: " + watts().total + " / " + s.psu + " Вт" + (d.tight ? "  ⚠ нөөц бага" : ""), d.tight ? "#fde68a" : "#e2e8f0"]];
    pw.lines = L; if (d.st !== "ok") X.result("🔴 " + d.msg); else X.result(null);
  }
  function finishOk() {
    const sc = score(), s = S(); X.step(4);
    X.result(`🟢 POST амжилттай (1 богино дохио), ${s.disk.n}-ээс ${s.disk.boot} с-д ачааллаа. Хэрэглээ <b>${watts().total} Вт</b> / ${s.psu} Вт. Гүйцэтгэлийн оноо <b>${sc.total}</b> (CPU ${sc.cpu}, GPU ${sc.gpu}).` + (sc.hot ? ` ⚠ ${s.cpu.tdp} Вт процессорт «${s.cool.n}» (${s.cool.cap} Вт) хүрэлцэхгүй — халж, хурдаа 40% бууруулав.` : "") + (pw.d.tight ? " ⚠ Тэжээлийн блокийн нөөц 20%-иас бага." : ""));
  }

  /* ---- таблет: жагсаалт, тэжээлийн төсөв ---- */
  const tab = tablet(X, 2.7, 1.9, 640); X.add(tab.g, -4.7, 0, 1.75, 0.18); X.tag(tab.g, "Таблет — угсралтын хуудас, нийцэл, тэжээлийн төсөв");
  function paintTab() {
    const c = tab.ctx, W = tab.W, H = tab.H, s = S(); c.fillStyle = "#0b1020"; c.fillRect(0, 0, W, H);
    tx(c, "Угсралтын хуудас", 18, 24, { s: 22, w: 800, c: "#93c5fd" });
    const rows = [["cpu", s.cpu.n + " · " + s.cpu.sock], ["cool", s.cool.n + " ≤" + s.cool.cap + " Вт"], ["ram", s.ram.n], ["disk", s.disk.n], ["gpu", s.gpu.n + (s.gpu.w ? " · " + s.gpu.w + " Вт" : "")], ["psu", s.psu + " Вт"], ["cab", "24 пин, CPU, SATA/GPU"]];
    rows.forEach(([k, t], i) => { const y = 62 + i * 38, e = compat(k), skip = k === "gpu" && X.p.gpu === 0; c.fillStyle = parts[k].on ? "#16a34a" : e ? "#b91c1c" : "#334155"; rr(c, 18, y - 13, 26, 26, 6); c.fill(); tx(c, parts[k].on ? "✓" : e ? "✗" : skip ? "–" : "", 31, y + 1, { s: 18, w: 800, a: "center", c: "#fff" }); tx(c, NAME[k].replace(/ \(.*/, ""), 54, y, { s: 18, w: 700, c: "#e2e8f0" }); clipTx(c, e ? "тохирохгүй!" : t, 250, y, 380, { s: 17, c: e ? "#fca5a5" : "#94a3b8" }); });
    const w = watts(true).total, f = w / s.psu; tx(c, `Тэжээлийн төсөв: ${w} / ${s.psu} Вт`, 18, 346, { s: 19, w: 800, c: f > 1 ? "#fca5a5" : f > 0.8 ? "#fde68a" : "#86efac" });
    barH(c, 18, 366, W - 36, 18, f, f > 1 ? "#ef4444" : f > 0.8 ? "#f59e0b" : "#22c55e"); c.fillStyle = "#e2e8f0"; c.fillRect(18 + (W - 36) * 0.8, 362, 2, 26);
    tx(c, s.cpu.tdp > s.cool.cap ? "⚠ Хөргөгчийн чадал хүрэлцэхгүй" : !s.cpu.ig && X.p.gpu === 0 ? "⚠ Видео гаралтгүй болно" : "Нийцэл: " + (compat("cpu") || compat("ram") ? "алдаатай" : "зөв"), 18, 418, { s: 18, w: 700, c: "#cbd5e1" });
    tab.refresh();
  }
  function bars() { X.bars(watts(true).l.map(([n, v], i) => [n, v, PALC[i]])); X.chartCfg({ lines: [{ y: S().psu, n: "PSU " + S().psu + " Вт", c: "#e11d48" }] }); }

  /* ---- дэлгэц (угсарч буй компьютерт холбогдсон) ---- */
  D.draw = (c, W, H) => {
    c.fillStyle = "#04060a"; c.fillRect(0, 0, W, H);
    if (!pw.on) { tx(c, "Дохио алга", W / 2, H / 2 - 12, { s: 30, c: "#3b4a63", a: "center", w: 700 }); tx(c, "Компьютерээ угсарч «Асаах» дарна уу", W / 2, H / 2 + 28, { s: 18, c: "#27344a", a: "center" }); return; }
    if (!pw.d.video || pw.t < 0.8) return;
    const s = S(), t = pw.t;
    if (pw.stage === "desk") {
      const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#1e3a8a"); g.addColorStop(1, "#0f766e"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = "rgba(8,12,24,.82)"; c.fillRect(0, H - 44, W, 44); tx(c, "⊞  Surgalt OS", 16, H - 22, { s: 18, w: 700 }); tx(c, "ачаалсан: " + s.disk.boot + " с", W - 16, H - 22, { s: 16, a: "right", c: "#93c5fd" });
      const sc = score(); rr(c, 150, 60, 724, 470, 16); c.fillStyle = "rgba(10,16,32,.93)"; c.fill();
      tx(c, "Гүйцэтгэлийн тест", 180, 100, { s: 28, w: 800 }); tx(c, String(sc.total), 844, 104, { s: 54, w: 800, a: "right", m: true, c: "#fde68a" });
      [["Процессор", sc.cpu, 30000, "#60a5fa", s.cpu.n + (sc.hot ? " — хэт халж удаашрав" : "")], ["График", sc.gpu, 30500, "#34d399", used("gpu") ? s.gpu.n : "дотоод график"], ["Санах ой", s.ram.gb, 32, "#c084fc", s.ram.n], ["Диск, МБ/с", s.disk.sp, 3500, "#fb923c", s.disk.n]].forEach(([n, v, mx, col, sub], i) => { const y = 176 + i * 78; tx(c, n, 180, y, { s: 20, w: 700 }); tx(c, sub, 180, y + 26, { s: 15, c: sc.hot && i === 0 ? "#fca5a5" : "#94a3b8" }); barH(c, 420, y - 9, 320, 18, v / mx, col); tx(c, String(v), 844, y, { s: 20, w: 800, a: "right", m: true }); });
      tx(c, `Тэжээл ${watts().total} / ${s.psu} Вт · CPU ${sc.hot ? 98 : 42 + Math.round(s.cpu.tdp / s.cool.cap * 22)} °C`, 180, 500, { s: 17, c: pw.d.tight || sc.hot ? "#fde68a" : "#86efac" });
      return;
    }
    if (pw.stage === "boot") { const f = clamp((t - 3.4) / pw.bt, 0, 1); tx(c, "Surgalt OS", W / 2, H / 2 - 50, { s: 56, w: 800, a: "center", c: "#e2e8f0" }); barH(c, W / 2 - 200, H / 2 + 30, 400, 12, f, "#60a5fa"); tx(c, `${s.disk.n} — уншиж байна… ${(f * 100).toFixed(0)}%`, W / 2, H / 2 + 74, { s: 18, a: "center", c: "#94a3b8" }); return; }
    pw.lines.forEach(([l, col], i) => { if (t > 0.9 + i * 0.3) tx(c, l, 36, 56 + i * 38, { s: 22, m: true, c: col }); });
    if (t > 3.2) {
      if (pw.d.st === "noboot") { tx(c, "Boot device not found — ачаалах диск олдсонгүй.", 36, 380, { s: 24, m: true, c: "#fca5a5", w: 700 }); tx(c, "Диск суулгаад дахин асаана уу_", 36, 420, { s: 22, m: true, c: "#fca5a5" }); }
      else if (pw.d.st === "nofan") { tx(c, "CPU Fan Error!  Хөргөгч илэрсэнгүй.", 36, 380, { s: 24, m: true, c: "#fca5a5", w: 700 }); tx(c, `CPU температур: ${pw.temp.toFixed(0)} °C  (хязгаар 105 °C)`, 36, 424, { s: 24, m: true, c: pw.temp > 85 ? "#f87171" : "#fde68a", w: 700 }); barH(c, 36, 452, 600, 16, (pw.temp - 30) / 75, pw.temp > 85 ? "#ef4444" : "#f59e0b"); }
    }
  };

  return {
    title: "Компьютер угсрах: эд ангийн нийцэл, тэжээлийн төсөв, POST шалгалт",
    goal: "Эх хавтан, процессор, хөргөгч, санах ой, диск, видео карт, тэжээлийн блокийг зөв дарааллаар, зөв үүрэнд нь суулгаж компьютер угсрах; эд ангийн нийцэл (суурь, DDR), тэжээлийн төсөв (Вт)-ийг тооцоолж, асаах үеийн POST шалгалтын алдааны дохиогоор гэмтлийг оношлох.",
    kit: ["Их бие, эх хавтан (CPU суурь, 2 RAM үүр, PCIe, M.2)", "Процессор, хөргөгч (дулаан дамжуулагч тос)", "RAM модулиуд DDR4/DDR5", "HDD / SATA SSD / NVMe SSD", "Видео карт", "Тэжээлийн блок 300–850 Вт, кабелиуд", "Дэлгэц, таблет (угсралтын хуудас)"],
    theory: "<p><b>Нийцэл.</b> Процессорын суурь (socket) эх хавтангийнхтай, санах ойн үе (DDR4/DDR5) үүртэйгээ таарах ёстой — ховил нь өөр тул буруу эд анги суухгүй.</p><p><b>Тэжээлийн төсөв.</b> P<sub>нийт</sub> = ΣP<sub>эд анги</sub>. Тэжээлийн блокийн чадал P<sub>нийт</sub>-ээс 20–30% илүү байвал зохино; хүрэлцэхгүй бол хамгаалалт ажиллаж унтарна.</p><p><b>POST</b> (Power-On Self-Test) — BIOS асах бүрт CPU → RAM → видео → ачаалах төхөөрөмжийг шалгана. Алдааг <b>дохионы код</b>, оношилгооны LED-ээр мэдэгдэнэ. Дохионы код нь <b>BIOS үйлдвэрлэгчээс хамаардаг</b> тул эх хавтангийн гарын авлагаас шалгана. Энд Award BIOS-ийн кодыг загварчилсан: 1 богино — хэвийн; тасралтгүй давтагдах урт — RAM; 1 урт 2 богино — видео; дохиогүй, сэнс эргэнэ — CPU. Харьцуулбал AMI BIOS-д: 3 богино — RAM, 1 урт 8 богино — видео.</p><p>Процессорын дулааны чадал (TDP) хөргөгчийн чадлаас их бол хэт халж, хурдаа бууруулна (throttling).</p>",
    safety: "Эд ангид хүрэхийн өмнө <b>тэжээлийг салгаж</b>, биеийн статик цэнэгээ (төмөр их биед хүрч) зайлуулна. Процессорын хөл, алтан контактад гараар бүү хүр. Эд ангийг хүчээр бүү шаа — ховил таарахгүй бол буруу эд анги. Асаалттай үед юу ч бүү сугал.",
    steps: ["Эд ангиудын үзүүлэлтийг сонгож, таблет дээрх нийцэл ба тэжээлийн төсвийг шалгана", "Процессорыг сууринд, дээр нь хөргөгчийг суулгана (эд анги дээр дарж эсвэл «Дараагийнхыг суулгах»)", "Санах ой, диск, видео картыг үүрэнд нь суулгана", "Тэжээлийн блокийг суулгаж кабелиудыг холбоно", "«Асаах» — POST шалгалт, ачаалалт, гүйцэтгэлийн оноог ажиглана", "Унтраагаад нэг эд ангийг авч (эсвэл сул тэжээл сонгож) дахин асаан алдааны дохиог бүртгэнэ"],
    params: [
      { k: "board", n: "Эх хавтан", opts: BOARD.map((b, i) => [i, b.n]), v: 0 },
      { k: "cpu", n: "Процессор", opts: CPU.map((b, i) => [i, `${b.n} · ${b.tdp} Вт · ${b.sock} суурь${b.ig ? " · дотоод график" : ""}`]), v: 1 },
      { k: "cool", n: "Хөргөгч", opts: COOL.map((b, i) => [i, `${b.n} (≤${b.cap} Вт)`]), v: 0 },
      { k: "ram", n: "Санах ой", opts: RAM.map((b, i) => [i, `${b.n} (${b.k}×${b.gb / b.k} ГБ)`]), v: 1 },
      { k: "disk", n: "Диск", opts: DISK.map((b, i) => [i, `${b.n} · ${b.sp} МБ/с`]), v: 1 },
      { k: "gpu", n: "Видео карт", opts: GPU.map((b, i) => [i, b.w ? `${b.n} · ${b.w} Вт` : "Байхгүй (дотоод график)"]), v: 1 },
      { k: "psu", n: "Тэжээлийн блок", opts: PSU.map((b, i) => [i, b + " Вт"]), v: 1 },
    ],
    actions: [{ k: "next", n: "Дараагийнхыг суулгах", pri: true, icon: "plus" }, { k: "all", n: "Бүгдийг угсрах", icon: "zap" }, { k: "power", n: "Асаах", icon: "bolt" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Эд анги", y: "Чадал, Вт" },
    cols: ["Процессор", "RAM", "Видео", "Диск", "PSU, Вт", "Хэрэглээ, Вт", "POST үр дүн", "Оноо"],
    view: { pos: [0.3, 8.2, 18.4], target: [0.2, 2.0, -0.2] },
    reset() { pw.on = false; pw.stage = ""; queue = []; lastTest = null; ORDER.forEach((k) => { parts[k].on = false; parts[k].items.forEach((it) => { it.t = it.to = 0; it._d = true; }); parts[k].lbl.show(true); }); layout(); paintTab(); bars(); X.result(null); X.act("power", { on: false, n: "Асаах" }); dled.forEach((l) => (l.material.emissiveIntensity = 0)); X.step(0); D.dirty(); },
    onParam(k) {
      if (pw.on) power();
      const m = { board: ["cpu", "ram"], cpu: ["cpu"], ram: ["ram"], gpu: ["gpu"] }[k] || [];
      m.forEach((q) => { if (parts[q].on && (compat(q) || (q === "gpu" && X.p.gpu === 0))) { if (q === "cpu" && parts.cool.on) setOn("cool", false); setOn(q, false); X.note(NAME[q] + " шинэ сонголттой таарахгүй тул авлаа", true); } });
      layout(); paintTab(); bars(); X.step(0);
    },
    onAction(k) {
      if (k === "next") { const n = nextK(); if (!n) return X.note("Суулгах боломжтой бүх эд анги суусан — «Асаах» дарна уу"); install(n); }
      else if (k === "all") { if (pw.on) return X.note("Эхлээд унтраана", true); queue = ORDER.filter((q) => !parts[q].on && (q !== "gpu" || X.p.gpu > 0)); qT = 0; }
      else if (k === "power") power();
      else if (k === "rec") { const s = S(), d = lastTest || { txt: "асаагаагүй", sc: null, W: watts().total }; X.row([s.cpu.n, s.ram.n, s.gpu.n, s.disk.n, s.psu, d.W, d.txt, d.sc ?? "—"]); X.step(5); }
    },
    tick(dt) {
      if (queue.length) { qT -= dt; if (qT <= 0) { const q = queue.shift(); quiet = true; const ok = install(q); quiet = false; if (!ok) X.note(compat(q) || NAME[q] + " суулгаж чадсангүй", true); qT = 0.55; } }
      for (const it of items) { if (it.t === it.to && !it._d) continue; it._d = false; it.t = toward(it.t, it.to, dt * 1.25); const e = ease(it.t), a = Math.sin(Math.PI * e); it.g.position.lerpVectors(it.hp, it.sp, e); it.g.position.y += a * 1.3; it.g.position.z += a * 1.7; it.g.quaternion.copy(it.hq).slerp(it.sq, e); if (it.k === "cab") cabVis(); }
      if (pend && !queue.length && items.every((it) => it.t === it.to)) { pend = false; power(); }
      const spin = pw.on ? 1 : 0; for (const f of fans) if (spin && (!f.k || parts[f.k].on)) f.f.blade.rotation.z -= dt * 22 * f.sp;
      pled.material.emissiveIntensity = pw.on ? 2 : 0; gled.material.emissiveIntensity = pw.on && parts.gpu.on ? 1.6 : 0.1;
      if (!pw.on) return;
      pw.t += dt; const d = pw.d, t = pw.t;
      if (!pw.beeped && t > 0.8) { pw.beeped = true; if (d.beeps?.length && !quiet) beep(d.beeps); if (d.led != null) dled[d.led].material.emissiveIntensity = 2.4; }
      if (d.st === "trip" && t > 1.3) { power(); X.result("🔴 " + d.msg); X.note("Хамгаалалт ажиллаж унтарлаа — тэжээл хүрэлцэхгүй", true); return; }
      if (d.st === "nofan" && t > 3.2) { pw.temp += dt * 16; if (pw.temp >= 105) { power(); X.note("105 °C — хэт халалтын хамгаалалтаар унтарлаа", true); return; } }
      if (d.st === "ok") { if (pw.stage === "post" && t > 3.4) pw.stage = "boot"; if (pw.stage === "boot" && t > 3.4 + pw.bt) { pw.stage = "desk"; finishOk(); } }
      if (d.video && pw.stage !== "desk") D.dirty(); else if (pw.stage === "desk" && t < 3.4 + pw.bt + 0.4) D.dirty();
    },
    read: () => { const s = S(), w = watts(true).total, n = ORDER.filter((k) => parts[k].on).length; return [["Суулгасан", `${n}/${X.p.gpu ? 7 : 6}`], ["Хэрэглээ", w, "Вт"], ["PSU-ийн ачаалал", (w / s.psu * 100).toFixed(0), "%"], ["Төлөв", pw.on ? (pw.stage === "desk" ? "ажиллаж байна" : pw.d.txt) : "унтраалттай"], ["Оноо", pw.stage === "desk" ? score().total : "—"]]; },
    busy: () => pw.on && pw.stage !== "desk" || queue.length > 0,
    snap: () => ({ on: ORDER.filter((k) => parts[k].on), pw: pw.on ? 1 : 0 }),
    load(s) { if (!s) return; quiet = true; try { if (pw.on && !s.pw) power(); ORDER.forEach((k) => { const on = (s.on || []).includes(k); if (parts[k].on !== on) { parts[k].on = on; parts[k].items.forEach((it) => (it.to = on ? 1 : 0)); } parts[k].lbl.show(!on && (k !== "gpu" || X.p.gpu > 0)); }); paintTab(); bars(); steps(); if (s.pw && !pw.on) power(true); } finally { quiet = false; } D.dirty(); },
  };
};

/* ======================= flow — блок схем (алгоритм) ======================= */
M.flow = (X, D) => {
  const T = X.T, { bx } = prim(X);
  // DY = 1.0: хоёр ромбо дээр-доороо байхад (D1→D2) сум, «Тийм/Үгүй» шошго тодорхой харагдах зай үлдэнэ
  const DX = 2.9, DY = 1.0, YT = 7.4, BX = 2.3, BZ = -2.35, HW = 1.15, HH = 0.27;
  const LIN = new Set(["max", "sum", "even"]); // алхмын тоо N-ээс шугаман (тэгш/сондгой — тогтмол) → графикт шулуун шугам тааруулна
  const gx = (c) => (c - 1) * DX, gy = (r) => YT - r * DY;
  const data = (len, seed) => { const r = rng(seed * 7919 + len * 131); return Array.from({ length: len }, () => 1 + Math.floor(r() * 99)); };
  const LOOP = (r, c, rt) => [[1, r], [c, r], [c, rt], [1, rt]], range = (a, b, st = 1) => { const o = []; for (let i = a; i <= b; i += st) o.push(i); return o; };
  const ALG = {
    max: { n: "Хамгийн их тоог олох", vars: ["n", "i", "max"], arr: 1, xl: "n — тооны хэмжээ",
      init: (P) => ({ a: data(P.len, P.seed), n: P.len, i: null, max: null }), hi: (e) => [e.i],
      nodes: [["S", "term", "Эхлэл", 1, 0], ["IN", "io", "a[0..n−1] оруулах", 1, 1], ["A1", "proc", "max ← a[0];  i ← 1", 1, 2, (e) => { e.max = e.a[0]; e.i = 1; }], ["D1", "dec", "i < n ?", 1, 3, (e) => e.i < e.n], ["D2", "dec", "a[i] > max ?", 1, 4, (e) => e.a[e.i] > e.max], ["A2", "proc", "max ← a[i]", 2, 4, (e) => { e.max = e.a[e.i]; }], ["A3", "proc", "i ← i + 1", 1, 5, (e) => { e.i++; }], ["OUT", "io", "max гаргах", 0, 4, (e, o) => o.push("max = " + e.max)], ["E", "term", "Төгсгөл", 0, 5]],
      edges: [["S", "IN"], ["IN", "A1"], ["A1", "D1"], ["D1", "D2", "y"], ["D1", "OUT", "n", [[0, 3]]], ["D2", "A2", "y"], ["D2", "A3", "n"], ["A2", "A3", "", [[2, 5]]], ["A3", "D1", "", LOOP(5.7, 2.66, 2.5)], ["OUT", "E"]],
      sweep: (P) => range(3, 10).map((n) => [n, { ...P, len: n }]), x: (P) => P.len, inp: (P) => `n = ${P.len}` },
    sum: { n: "1-ээс N хүртэлх нийлбэр", vars: ["N", "i", "s"], xl: "N", bars: ["i", "s"],
      init: (P) => ({ N: P.a, i: null, s: null }),
      nodes: [["S", "term", "Эхлэл", 1, 0], ["IN", "io", "N оруулах", 1, 1], ["A1", "proc", "s ← 0;  i ← 1", 1, 2, (e) => { e.s = 0; e.i = 1; }], ["D1", "dec", "i ≤ N ?", 1, 3, (e) => e.i <= e.N], ["A2", "proc", "s ← s + i", 1, 4, (e) => { e.s += e.i; }], ["A3", "proc", "i ← i + 1", 1, 5, (e) => { e.i++; }], ["OUT", "io", "s гаргах", 0, 4, (e, o) => o.push("s = " + e.s)], ["E", "term", "Төгсгөл", 0, 5]],
      edges: [["S", "IN"], ["IN", "A1"], ["A1", "D1"], ["D1", "A2", "y"], ["D1", "OUT", "n", [[0, 3]]], ["A2", "A3"], ["A3", "D1", "", LOOP(5.7, 2.2, 2.5)], ["OUT", "E"]],
      sweep: (P) => range(1, 60).map((n) => [n, { ...P, a: n }]), x: (P) => P.a, inp: (P) => `N = ${P.a}` },
    even: { n: "Тэгш, сондгойг тодорхойлох", vars: ["N", "r"], xl: "N", bars: ["N", "r"],
      init: (P) => ({ N: P.a, r: null }),
      nodes: [["S", "term", "Эхлэл", 1, 0], ["IN", "io", "N оруулах", 1, 1], ["A1", "proc", "r ← N mod 2", 1, 2, (e) => { e.r = e.N % 2; }], ["D1", "dec", "r = 0 ?", 1, 3, (e) => e.r === 0], ["O1", "io", "«тэгш» гаргах", 0, 4, (e, o) => o.push(e.N + " — тэгш")], ["O2", "io", "«сондгой» гаргах", 2, 4, (e, o) => o.push(e.N + " — сондгой")], ["E", "term", "Төгсгөл", 1, 5]],
      edges: [["S", "IN"], ["IN", "A1"], ["A1", "D1"], ["D1", "O1", "y", [[0, 3]]], ["D1", "O2", "n", [[2, 3]]], ["O1", "E", "", [[0, 5]]], ["O2", "E", "", [[2, 5]]]],
      sweep: (P) => range(1, 40).map((n) => [n, { ...P, a: n }]), x: (P) => P.a, inp: (P) => `N = ${P.a}` },
    gcd: { n: "ХИЕХ — Евклидийн алгоритм", vars: ["a", "b", "r"], xl: "A (B тогтмол)", bars: ["a", "b", "r"],
      init: (P) => ({ a: P.a, b: P.b, r: null }),
      nodes: [["S", "term", "Эхлэл", 1, 0], ["IN", "io", "a, b оруулах", 1, 1], ["D1", "dec", "b ≠ 0 ?", 1, 2, (e) => e.b !== 0], ["A1", "proc", "r ← a mod b", 1, 3, (e) => { e.r = e.a % e.b; }], ["A2", "proc", "a ← b;  b ← r", 1, 4, (e) => { e.a = e.b; e.b = e.r; }], ["OUT", "io", "a гаргах (ХИЕХ)", 0, 3, (e, o) => o.push("ХИЕХ = " + e.a)], ["E", "term", "Төгсгөл", 0, 4]],
      edges: [["S", "IN"], ["IN", "D1"], ["D1", "A1", "y"], ["D1", "OUT", "n", [[0, 2]]], ["A1", "A2"], ["A2", "D1", "", LOOP(4.7, 2.2, 1.5)], ["OUT", "E"]],
      sweep: (P) => range(1, 120).map((n) => [n, { ...P, a: n }]), x: (P) => P.a, inp: (P) => `a = ${P.a}, b = ${P.b}` },
    bub: { n: "Бөмбөлгөн эрэмбэлэлт", vars: ["n", "i", "сольсон", "дамжлага"], arr: 1, xl: "n — тооны хэмжээ",
      init: (P) => ({ a: data(P.len, P.seed), n: P.len, i: null, "сольсон": null, "дамжлага": 0 }), hi: (e) => e.i == null ? [] : [e.i, e.i + 1],
      nodes: [["S", "term", "Эхлэл", 1, 0], ["IN", "io", "a[0..n−1] оруулах", 1, 1], ["A1", "proc", "сольсон ← үгүй;  i ← 0", 1, 2, (e) => { e["сольсон"] = false; e.i = 0; e["дамжлага"]++; }], ["D1", "dec", "i < n − 1 ?", 1, 3, (e) => e.i < e.n - 1], ["D2", "dec", "a[i] > a[i+1] ?", 1, 4, (e) => e.a[e.i] > e.a[e.i + 1]], ["A2", "proc", "a[i] ↔ a[i+1]\nсольсон ← тийм", 2, 4, (e) => { const t = e.a[e.i]; e.a[e.i] = e.a[e.i + 1]; e.a[e.i + 1] = t; e["сольсон"] = true; }], ["A3", "proc", "i ← i + 1", 1, 5, (e) => { e.i++; }], ["D3", "dec", "сольсон ?", 0, 4, (e) => e["сольсон"]], ["OUT", "io", "a гаргах", 0, 5, (e, o) => o.push("a = [" + e.a.join(", ") + "]")], ["E", "term", "Төгсгөл", 0, 6]],
      edges: [["S", "IN"], ["IN", "A1"], ["A1", "D1"], ["D1", "D2", "y"], ["D1", "D3", "n", [[0, 3]]], ["D2", "A2", "y"], ["D2", "A3", "n"], ["A2", "A3", "", [[2, 5]]], ["A3", "D1", "", LOOP(5.7, 2.66, 2.5)], ["D3", "A1", "y", [[-0.46, 4], [-0.46, 2]]], ["D3", "OUT", "n"], ["OUT", "E"]],
      sweep: (P) => range(3, 10).map((n) => [n, { ...P, len: n }]), x: (P) => P.len, inp: (P) => `n = ${P.len}` },
    prime: { n: "Анхны тоо мөн эсэх", vars: ["N", "d"], xl: "N", bars: ["N", "d"],
      init: (P) => ({ N: Math.max(2, P.a), d: null }),
      nodes: [["S", "term", "Эхлэл", 1, 0], ["IN", "io", "N оруулах (N ≥ 2)", 1, 1], ["A1", "proc", "d ← 2", 1, 2, (e) => { e.d = 2; }], ["D1", "dec", "d · d ≤ N ?", 1, 3, (e) => e.d * e.d <= e.N], ["D2", "dec", "N mod d = 0 ?", 1, 4, (e) => e.N % e.d === 0], ["A2", "proc", "d ← d + 1", 1, 5, (e) => { e.d++; }], ["O1", "io", "«анхны тоо» гаргах", 0, 4, (e, o) => o.push(e.N + " — анхны тоо")], ["O2", "io", "«зохиомол тоо» гаргах", 2, 4, (e, o) => o.push(e.N + " — зохиомол (" + e.d + "-д хуваагдана)")], ["E", "term", "Төгсгөл", 0, 5], ["E2", "term", "Төгсгөл", 2, 5]],
      edges: [["S", "IN"], ["IN", "A1"], ["A1", "D1"], ["D1", "D2", "y"], ["D1", "O1", "n", [[0, 3]]], ["D2", "O2", "y"], ["D2", "A2", "n"], ["A2", "D1", "", LOOP(5.7, -0.46, 2.5)], ["O1", "E"], ["O2", "E2"]],
      sweep: (P) => range(2, 200).map((n) => [n, { ...P, a: n }]), x: (P) => Math.max(2, P.a), inp: (P) => `N = ${Math.max(2, P.a)}` },
  };
  for (const A of Object.values(ALG)) { A.N = {}; A.nodes.forEach(([id, t, s, c, r, f]) => (A.N[id] = { id, t, s, c, r, f })); A.E = A.edges.map(([from, to, lab = "", via = []]) => ({ from, to, lab, via })); }
  const PP = () => ({ a: +X.p.a, b: +X.p.b, len: +X.p.len, seed: +X.p.seed });
  /* ---- гүйцэтгэгч ---- */
  const mkRun = (A, P) => ({ e: A.init(P), cur: "S", steps: 0, out: [], done: false, log: [] });
  function stepRun(A, r, log) {
    const n = A.N[r.cur]; let lab = "";
    if (n.t === "dec") lab = n.f(r.e) ? "y" : "n"; else if (n.f) n.f(r.e, r.out);
    r.steps++; if (log) { r.log.push([r.steps, n.s.replace("\n", "; "), n.t, lab]); if (r.log.length > 40) r.log.shift(); }
    const ed = A.E.find((x) => x.from === r.cur && x.lab === lab); if (!ed) { r.done = true; return null; }
    r.cur = ed.to; return ed;
  }
  const runAll = (A, P) => { const r = mkRun(A, P); while (!r.done && r.steps < 100000) stepRun(A, r); return r; };

  /* ---- 3D самбар: блокууд, сум ---- */
  const brd = new T.Group(); X.add(brd, BX, 0, BZ);
  brd.add(bx(10.0, 7.4, 0.12, "#f1f5f9", { r: 0.7 }, 0.32, 4.15, -0.06), bx(10.2, 0.14, 0.2, "#475569", { m: 0.5 }, 0.32, 7.9, -0.04), bx(10.2, 0.14, 0.3, "#475569", { m: 0.5 }, 0.32, 0.42, 0), bx(0.14, 7.6, 0.2, "#475569", { m: 0.5 }, -4.75, 4.15, -0.04), bx(0.14, 7.6, 0.2, "#475569", { m: 0.5 }, 5.39, 4.15, -0.04));
  [-3.8, 4.4].forEach((x) => brd.add(bx(0.16, 0.42, 1.3, "#334155", { m: 0.5 }, x, 0.21, -0.1)));
  X.tag(brd, "Блок схемийн самбар — алгоритмын алхмууд");
  const COLR = { term: "#16a34a", io: "#2563eb", proc: "#d97706", dec: "#7c3aed", end: "#dc2626" };
  const geo = { term: (() => { const g = new T.CylinderGeometry(HH, HH, 2 * HW - 2 * HH, 16); g.rotateZ(Math.PI / 2); return g; })(), cap: new T.SphereGeometry(HH, 16, 12), proc: new T.BoxGeometry(2 * HW, 2 * HH, 0.22),
    io: (() => { const g = new T.BoxGeometry(2 * HW - 0.2, 2 * HH, 0.22), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + p.getY(i) * 0.55); return g; })(),
    dec: (() => { const g = new T.CylinderGeometry(1, 1, 0.22, 4); g.rotateX(Math.PI / 2); g.scale(HW + 0.12, HH + 0.13, 1); return g; })(), seg: new T.BoxGeometry(1, 1, 1), head: (() => { const g = new T.ConeGeometry(0.1, 0.24, 12); g.rotateZ(-Math.PI / 2); return g; })() };
  const lineM = X.mat("#334155", { r: 0.6 }), built = {};
  // Блокийн бичиг: гэрэлтүүлэгт цайвар харагдах өнгөт нүүрэн дээр бараан (#0f172a) үсэг — контраст ≈ 10:1
  function label(s, col) { const cv = canvas(384, 96), c = cv.getContext("2d"), L = s.split("\n"); let fs = L.length > 1 ? 30 : 38; c.font = `800 ${fs}px ${FN}`; const mw = Math.max(...L.map((l) => c.measureText(l).width)); if (mw > 350) fs = Math.floor(fs * 350 / mw); L.forEach((l, i) => tx(c, l, 192, 48 + (i - (L.length - 1) / 2) * fs * 1.15, { s: fs, w: 800, a: "center", c: col || "#0f172a" })); return cv; }
  function build(key) {
    if (built[key]) return built[key];
    const A = ALG[key], g = new T.Group(); brd.add(g); const B = { g, mats: {}, paths: {} };
    for (const n of Object.values(A.N)) {
      const end = n.t === "term" && n.id !== "S", m = ownMat(X, end ? COLR.end : COLR[n.t], { r: 0.45, e: end ? COLR.end : COLR[n.t], ei: 0 }), ng = new T.Group(); ng.position.set(gx(n.c), gy(n.r), 0.13);
      const mesh = new T.Mesh(geo[n.t], m); ng.add(mesh); mesh.castShadow = true;
      if (n.t === "term") [-1, 1].forEach((s) => { const c = new T.Mesh(geo.cap, m); c.position.x = s * (HW - HH); ng.add(c); });
      const w = n.t === "dec" ? 1.75 : 2.05, t = planeTex(X, w, w * 0.25, label(n.s), { tr: true, basic: true }); t.position.z = n.t === "term" ? HH + 0.012 : 0.125; t.renderOrder = 3; ng.add(t);
      g.add(ng); B.mats[n.id] = m; X.tag(ng, { term: "Эхлэл/Төгсгөл", io: "Оролт/Гаралт", proc: "Үйлдэл", dec: "Нөхцөл (салаалалт)" }[n.t] + ": " + n.s.replace("\n", "; "));
    }
    for (const ed of A.E) {
      const a = A.N[ed.from], b = A.N[ed.to], pts = [[gx(a.c), gy(a.r)], ...ed.via.map(([c, r]) => [gx(c), gy(r)]), [gx(b.c), gy(b.r)]];
      for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], s = new T.Mesh(geo.seg, lineM); s.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.04); s.scale.set(Math.abs(x1 - x0) + 0.07, Math.abs(y1 - y0) + 0.07, 0.05); g.add(s); }
      const [px, py] = pts[pts.length - 2], [qx, qy] = pts[pts.length - 1], hz = Math.abs(qx - px) > Math.abs(qy - py), dx = hz ? Math.sign(qx - px) : 0, dy = hz ? 0 : Math.sign(qy - py), ext = (hz ? HW : HH) + (b.t === "dec" ? (hz ? 0.12 : 0.13) : 0) + 0.12;
      const h = new T.Mesh(geo.head, lineM); h.position.set(qx - dx * ext, qy - dy * ext, 0.06); h.rotation.z = Math.atan2(dy, dx); g.add(h);
      if (ed.lab) { // хэвтээ гаралт: ромбын үзүүрийн гадна, шугамын дээр; босоо гаралт: эх блокийн доод үзүүрийн яг доор, шугамын хажууд; z = 0.3 — блокийн нүүрний урд
        const [sx, sy] = pts[0], [nx, ny] = pts[1], hz2 = Math.abs(nx - sx) > Math.abs(ny - sy), sh = a.t === "dec" ? HH + 0.13 : HH, sw = a.t === "dec" ? HW + 0.12 : HW;
        const t = X.text(ed.lab === "y" ? "Тийм" : "Үгүй", { w: 0.56, size: 44, color: ed.lab === "y" ? "#15803d" : "#b91c1c", bg: "rgba(255,255,255,.92)" });
        if (hz2) t.position.set(sx + Math.sign(nx - sx) * Math.min(sw + 0.3, Math.abs(nx - sx) - 0.32), sy + 0.19, 0.3); else t.position.set(sx + 0.4, sy - sh - 0.2, 0.3);
        g.add(t); }
      const len = [0]; for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
      B.paths[ed.from + ">" + ed.to + ed.lab] = { pts, len };
    }
    return (built[key] = B);
  }
  const tok = new T.Mesh(new T.SphereGeometry(0.17, 20, 14), new T.MeshStandardMaterial({ color: X.col("#fde047"), emissive: X.col("#facc15"), emissiveIntensity: 1.3, roughness: 0.3 })); brd.add(tok); X.tag(tok, "Жетон — одоо гүйцэтгэх блок");
  // массив / хувьсагчийн 3D багана
  const barG = new T.Group(); X.add(barG, BX - 3.3, 0, 1.25); barG.add(X.rbox(8.0, 0.1, 1.5, 0.04, "#1f2937", { r: 0.6 }).translateX(3.6));
  const bM = [X.mat("#60a5fa", { r: 0.4 }), X.mat("#f59e0b", { r: 0.4, e: "#f59e0b", ei: 0.5 }), X.mat("#34d399", { r: 0.4 })];
  const barsM = Array.from({ length: 10 }, (_, i) => { const m = X.box(0.56, 1, 0.56, bM[0]); m.position.set(i * 0.8, 0.1, -0.15); barG.add(m); return m; });
  // a[i] = утгын шошгоны налуу самбар (тавиурын урд, 60° налуу — камер руу харж уншигдана)
  const stripC = canvas(1024, 72), strip = planeTex(X, 8.0, 0.5625, stripC, { basic: true, tr: true }); strip.rotation.x = -1.05; strip.position.set(3.6, 0.17, 0.81); barG.add(strip);
  const rail = bx(8.1, 0.62, 0.04, "#cbd5e1", { r: 0.6 }, 3.6, 0.148, 0.797); rail.rotation.x = -1.05; barG.add(rail);
  X.tag(barG, "Өгөгдлийн загвар — массив/хувьсагчийн утга (баганын өндөр)");

  let A = ALG.max, B = null, R = null, run = false, mv = null, wait = 0, lastEd = null, swept = false, pulse = 0;
  const key = () => X.p.alg;
  function setTok(id) { const n = A.N[id]; tok.position.set(gx(n.c), gy(n.r), 0.45); }
  function glow() { for (const [id, m] of Object.entries(B.mats)) m.emissiveIntensity = id === R.cur && !R.done ? 0.55 + 0.25 * Math.sin(pulse * 6) : 0; }
  function paintBars() {
    const e = R.e, c = stripC.getContext("2d"); c.clearRect(0, 0, 1024, 72); let vals, names, hi = [];
    if (A.arr) { vals = e.a; names = e.a.map((v, i) => `a[${i}]=${v}`); hi = A.hi(e); } else { vals = A.bars.map((k) => e[k]); names = A.bars.map((k) => `${k} = ${e[k] ?? "?"}`); }
    const mx = Math.max(1, ...vals.map((v) => Math.abs(v || 0))), sp = A.arr ? 0.8 : 1.9;
    barsM.forEach((m, i) => { m.visible = i < vals.length; if (!m.visible) return; m.position.x = i * sp + (A.arr ? 0 : 0.6); m.scale.y = Math.max(0.03, Math.abs(vals[i] || 0) / mx * 1.9); m.material = hi.includes(i) ? bM[1] : R.done && A.arr ? bM[2] : bM[0];
      const px = (m.position.x + 0.4) / 8 * 1024; tx(c, names[i], px, 36, { s: A.arr ? 22 : 30, w: 800, a: "center", c: hi.includes(i) ? "#b45309" : "#0f172a", m: true }); });
    strip.refresh();
  }
  function init() { A = ALG[key()]; Object.values(built).forEach((b) => (b.g.visible = false)); B = build(key()); B.g.visible = true; R = mkRun(A, PP()); run = false; mv = null; lastEd = null; setTok("S"); paintBars(); glow(); X.act("run", { on: false, n: "Ажиллуулах", icon: "play" }); X.result(null); D.dirty(); }
  function doStep() {
    if (R.done) return false;
    if (mv) { mv = null; setTok(R.cur); }
    const ed = stepRun(A, R, true); paintBars(); D.dirty();
    if (!ed) { finish(); return false; }
    mv = { p: B.paths[ed.from + ">" + ed.to + ed.lab], u: 0 }; lastEd = ed; return true;
  }
  function finish() { run = false; X.act("run", { on: false, n: "Ажиллуулах", icon: "play" }); X.step(3); glow(); X.result(`«${A.n}» (${A.inp(PP())}): гаралт <b>${R.out.join("; ") || "—"}</b>, нийт <b>${R.steps}</b> блок гүйцэтгэв.`); X.plotSet(1, [[A.x(PP()), R.steps]]); }
  function sweep() { const pts = A.sweep(PP()).map(([x, P]) => [x, runAll(A, P).steps]); X.chartCfg({ x: A.xl }); X.plotSet(0, pts); swept = true; X.step(4); const f = pts[0], l = pts[pts.length - 1]; X.note(`${A.xl}: ${f[0]} → ${l[0]} болоход гүйцэтгэх блок ${f[1]} → ${l[1]}`); }

  D.draw = (c, W, H) => {
    chrome(c, W, H, "Алгоритмын гүйцэтгэл · " + A.n, `алхам ${R.steps}`);
    pnl(c, 12, 44, 480, 250, "Хувьсагчид", A.inp(PP()));
    A.vars.forEach((k, i) => { const y = 92 + i * 44, v = R.e[k]; rr(c, 28, y - 17, 448, 36, 8); c.fillStyle = "#16213a"; c.fill(); tx(c, k, 44, y, { s: 22, w: 700, m: true, c: "#93c5fd" }); tx(c, v == null ? "—" : v === true ? "тийм" : v === false ? "үгүй" : v, 460, y, { s: 24, w: 800, m: true, a: "right", c: "#fde68a" }); });
    if (A.arr) { const a = R.e.a, hi = A.hi(R.e), cw = Math.min(46, 448 / a.length); tx(c, "a =", 28, 266, { s: 18, m: true, c: "#93c5fd" }); a.forEach((v, i) => { const x = 70 + i * cw * 0.9; c.fillStyle = hi.includes(i) ? "#b45309" : "#1e293b"; rr(c, x, 250, cw * 0.9 - 4, 32, 5); c.fill(); tx(c, v, x + (cw * 0.9 - 4) / 2, 267, { s: 17, w: 800, a: "center", m: true }); }); }
    pnl(c, 12, 304, 480, 314, "Гаралт");
    R.out.slice(-4).forEach((l, i) => clipTx(c, "> " + l, 28, 350 + i * 34, 450, { s: 20, m: true, c: "#86efac", w: 700 }));
    const n = A.N[R.cur]; tx(c, R.done ? "✓ Алгоритм дууслаа" : "Дараагийн блок:", 28, 520, { s: 17, c: R.done ? "#86efac" : "#94a3b8", w: 700 });
    if (!R.done) { c.fillStyle = n.t === "term" && n.id !== "S" ? COLR.end : COLR[n.t]; rr(c, 28, 540, 448, 56, 12); c.fill(); clipTx(c, n.s.replace("\n", "; "), 44, 568, 420, { s: 22, w: 800, c: "#fff" }); }
    pnl(c, 504, 44, 508, 574, "Гүйцэтгэлийн мөр (trace)", "блок · үр дүн");
    const lg = R.log.slice(-15); lg.forEach(([k, s, t, lab], i) => { const y = 88 + i * 35, last = i === lg.length - 1; if (last) { c.fillStyle = "rgba(250,204,21,.12)"; c.fillRect(512, y - 16, 492, 33); } tx(c, String(k).padStart(3, " "), 520, y, { s: 17, m: true, c: "#64748b" }); c.fillStyle = COLR[t]; rr(c, 566, y - 9, 18, 18, t === "dec" ? 9 : 4); c.fill(); clipTx(c, s, 596, y, 320, { s: 18, w: 600, c: "#e2e8f0" }); if (lab) tx(c, lab === "y" ? "Тийм" : "Үгүй", 996, y, { s: 17, w: 800, a: "right", c: lab === "y" ? "#86efac" : "#fca5a5" }); });
    if (!lg.length) tx(c, "«Алхам» эсвэл «Ажиллуулах» дарна уу", 520, 100, { s: 17, c: "#64748b" });
  };
  return {
    title: "Блок схем: алгоритмыг алхам алхмаар гүйцэтгэх",
    goal: "Алгоритмыг блок схемийн стандарт дүрсээр (эхлэл/төгсгөл, оролт/гаралт, үйлдэл, нөхцөл) дүрслэн, жетоныг сумны дагуу хөдөлгөж алхам алхмаар гүйцэтгэх; хувьсагчийн утгын өөрчлөлтийг мөшгих, оролтын хэмжээнээс гүйцэтгэх алхмын тоо хэрхэн хамаарахыг хэмжих.",
    kit: ["Блок схемийн самбар (3D блокууд, сум)", "Жетон (гүйцэтгэлийн заагч)", "Өгөгдлийн багана — массив/хувьсагч", "Дэлгэц: хувьсагчийн цонх, гаралт, гүйцэтгэлийн мөр"],
    theory: "<p><b>Блок схемийн дүрс:</b> зууван — эхлэл/төгсгөл; параллелограмм — оролт/гаралт; тэгш өнцөгт — үйлдэл (утга олгох ←); ромбо — нөхцөл (Тийм/Үгүй гэсэн хоёр гаралттай).</p><p><b>Гурван үндсэн бүтэц:</b> дараалал, салаалалт, давталт. Давталт нь нөхцөл рүү буцсан сумаар илэрнэ.</p><p><b>Алхмын тоо.</b> Нийлбэр, хамгийн их тоо — N-тэй шууд пропорциональ (шугаман, O(N)); тэгш/сондгой — тогтмол (O(1)); анхны тоо шалгах — √N хүртэл; бөмбөлгөн эрэмбэлэлт — N² орчим; Евклидийн алгоритм — маш цөөн (логарифм) алхам.</p>",
    steps: ["Алгоритм ба оролтын утгаа сонгоно", "«Алхам» дарж жетоныг блок блокоор хөдөлгөн хувьсагчийн утгыг урьдчилан таана", "Нөхцөлийн блок дээр аль салаагаар явахыг таамаглаж шалгана", "«Ажиллуулах» — төгсгөл хүртэл гүйцэтгэж гаралт, алхмын тоог харна", "«N-ээр харьцуулах» — оролтын хэмжээнээс алхмын тоо хамаарах графикийг байгуулна", "Өөр оролтоор давтаж «Бүртгэх» — алгоритмуудын үр ашгийг харьцуулна"],
    params: [
      { k: "alg", n: "Алгоритм", opts: Object.entries(ALG).map(([k, a]) => [k, a.n]), v: "max" },
      { k: "a", n: "Тоо N (эсвэл A)", min: 1, max: 200, step: 1, v: 48 },
      { k: "b", n: "Тоо B (ХИЕХ-д)", min: 1, max: 200, step: 1, v: 18 },
      { k: "len", n: "Массивын урт n", min: 3, max: 10, step: 1, v: 6 },
      { k: "seed", n: "Өгөгдлийн хувилбар", min: 1, max: 9, step: 1, v: 1 },
      { k: "speed", n: "Хурд", u: "блок/с", min: 1, max: 12, step: 1, v: 4 },
    ],
    actions: [{ k: "step", n: "Алхам", pri: true, icon: "plus" }, { k: "run", n: "Ажиллуулах", icon: "play" }, { k: "sweep", n: "N-ээр харьцуулах", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "N", y: "Гүйцэтгэсэн блок", type: "both", series: [{ n: "N-ээс хамаарал" }, { n: "Одоогийн", c: "#e11d48" }] },
    cols: ["Алгоритм", "Оролт", "Гаралт", "Алхам (блок)"],
    view: { pos: [0.2, 6.6, 20.0], target: [0.2, 3.1, -0.4] },
    reset() { X.plotClear(); swept = false; init(); X.step(0); },
    onParam(k) { if (k === "speed") return; if (k === "alg") { X.plotClear(); swept = false; } init(); if (swept) sweep(); X.step(0); },
    onAction(k) {
      if (k === "step") { if (R.done) init(); run = false; X.act("run", { on: false, n: "Ажиллуулах", icon: "play" }); doStep(); X.step(1); if (lastEd?.lab) X.step(2); }
      else if (k === "run") { if (R.done) init(); run = !run; wait = 0; X.act("run", { on: run, n: run ? "Зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play" }); }
      else if (k === "sweep") sweep();
      else if (k === "rec") { if (!R.done) { const r = runAll(A, PP()); X.row([A.n, A.inp(PP()), r.out.join("; "), r.steps]); } else X.row([A.n, A.inp(PP()), R.out.join("; "), R.steps]); X.step(5); }
    },
    tick(dt) {
      pulse += dt; const per = 1 / +X.p.speed;
      if (mv) { mv.u += dt / Math.min(0.5, per * 0.75); const P = mv.p, tot = P.len[P.len.length - 1], d = ease(clamp(mv.u, 0, 1)) * tot; let i = 1; while (i < P.len.length - 1 && P.len[i] < d) i++; const f = (d - P.len[i - 1]) / Math.max(1e-6, P.len[i] - P.len[i - 1]); tok.position.set(lerp(P.pts[i - 1][0], P.pts[i][0], f), lerp(P.pts[i - 1][1], P.pts[i][1], f), 0.45); if (mv.u >= 1) { mv = null; wait = per * 0.25; } }
      else if (run) { wait -= dt; if (wait <= 0) doStep(); }
      glow(); tok.scale.setScalar(1 + 0.08 * Math.sin(pulse * 8));
    },
    read: () => [["Алгоритм", A.n], ["Оролт", A.inp(PP())], ["Алхам", R.steps, "блок"], ["Гаралт", R.out[R.out.length - 1] || "—"]],
    busy: () => run,
    snap: () => ({ n: R.steps }),
    load(s) { if (!s) return; const n = s.n | 0; if (n < R.steps) init(); mv = null; while (R.steps < n && !R.done) stepRun(A, R, true); setTok(R.cur); paintBars(); if (R.done) finish(); D.dirty(); },
  };
};

/* ======================= block — блок программчлал (тайз, робот, үзэг) ======================= */
M.block = (X, D) => {
  const T = X.T, { bx, cy } = prim(X), K = 0.02, CX = 2.9, CZ = 0, DEG = Math.PI / 180;
  const CM = "#4c97ff", CC = "#e6a100", CP = "#0fbd8c", CL = "#9966ff", CV = "#ff8c1a";
  const cell = (cx, cy_) => [-125 + 50 * cx, 125 - 50 * cy_];
  const W1 = [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [4, 2], [1, 3], [2, 3], [4, 3], [1, 4], [2, 4], [3, 4], [4, 4]];
  const W2 = [[3, 0], [0, 1], [1, 1], [3, 1], [5, 1], [1, 3], [2, 3], [3, 3], [4, 3], [3, 4], [0, 5], [1, 5], [4, 5]];
  const W3 = [[2, 5], [3, 4], [4, 3], [5, 2], [0, 4], [1, 3], [2, 2], [3, 1], [4, 0]];
  const poly = (P) => [{ t: "pen", down: true }, { t: "repeat", n: P.n, body: [{ t: "move", v: P.s }, { t: "turn", v: P.a, dir: 1 }] }, { t: "say", s: "Боллоо!" }];
  const LV = {
    sq: { n: "1. Квадрат зурах", goal: "Үзгээр 4 тэнцүү талтай, битүү квадрат зур. (4 удаа: урагшлах, 90° эргэх)", start: [-60, -60, 0], def: { n: 4, s: 120, a: 90, d: 0 }, prog: poly, chk: { k: 4, turn: 360 } },
    tri: { n: "2. Зөв гурвалжин", goal: "Зөв гурвалжин зур. Санамж: робот ГАДААД өнцгөөр эргэнэ — 3 удаа эргээд нийт 360° болох ёстой.", start: [-70, -60, 0], def: { n: 3, s: 140, a: 60, d: 0 }, prog: poly, chk: { k: 3, turn: 360 } },
    hex: { n: "3. Зөв зургаан өнцөгт", goal: "Зөв зургаан өнцөгт зур: давталтын тоо × эргэх өнцөг = 360°.", start: [-40, -70, 0], def: { n: 4, s: 80, a: 90, d: 0 }, prog: poly, chk: { k: 6, turn: 360 } },
    star: { n: "4. Таван хошуут од", goal: "Таван хошуут од зур: 5 тал, нийт эргэлт 720° (хоёр бүтэн эргэлт).", start: [-90, 20, 0], def: { n: 5, s: 180, a: 120, d: 0 }, prog: poly, chk: { k: 5, turn: 720 } },
    spir: { n: "5. Спираль", goal: "Хананд хүрэлгүйгээр 12-оос доошгүй хэрчимтэй, тэлэх спираль зур (хэрчим бүр өмнөхөөсөө урт, 2-оос доошгүй бүтэн эргэлт).", start: [0, 0, 0], def: { n: 8, s: 10, a: 90, d: 0 },
      prog: (P) => [{ t: "set", k: "урт", v: P.s }, { t: "pen", down: true }, { t: "repeat", n: P.n, body: [{ t: "move", v: "урт" }, { t: "turn", v: P.a, dir: 1 }, { t: "change", k: "урт", v: P.d }] }], chk: { spiral: 1 } },
    stair: { n: "6. Шатаар тугт хүрэх", goal: "Шат хэлбэрийн хонгилоор хананд хүрэлгүй тугт хүр. Нэг нүд = 50 алхам.", start: [...cell(0, 5), 0], flag: [5, 0], walls: W3, def: { n: 3, s: 50, a: 90, d: 0 },
      prog: (P) => [{ t: "pen", down: true }, { t: "repeat", n: P.n, body: [{ t: "move", v: P.s }, { t: "turn", v: P.a, dir: -1 }, { t: "move", v: P.s }, { t: "turn", v: P.a, dir: 1 }] }] },
    mz1: { n: "7. Төөрдөг: хана мэдрэгч", goal: "«Урд хана байвал эргэ, үгүй бол урагшил» дүрмээр эргүүлэг төөрдгийн төвд буй тугт хүр. Нэг нүд = 50 алхам.", start: [...cell(0, 0), 0], flag: [3, 3], walls: W1, def: { n: 4, s: 50, a: -90, d: 0 },
      prog: (P) => [{ t: "pen", down: true }, { t: "until", body: [{ t: "if", c: "ahead", body: [{ t: "turn", v: P.a, dir: 1 }], else: [{ t: "move", v: P.s }] }] }, { t: "say", s: "Туг!" }] },
    mz2: { n: "8. Төөрдөг: баруун гарын дүрэм", goal: "Баруун гараа хананд тулгаж явах дүрмээр салаа замтай төөрдгөөс гар. Алхам ба өнцгийг зөв тохируул.", start: [...cell(0, 0), 0], flag: [4, 4], walls: W2, def: { n: 4, s: 50, a: 90, d: 0 },
      prog: (P) => [{ t: "pen", down: true }, { t: "until", body: [{ t: "if", c: "right", not: true, body: [{ t: "turn", v: P.a, dir: 1 }, { t: "move", v: P.s }], else: [{ t: "if", c: "ahead", body: [{ t: "turn", v: P.a, dir: -1 }], else: [{ t: "move", v: P.s }] }] }] }, { t: "say", s: "Гарлаа!" }] },
  };
  const txtOf = (b) => { const v = (e) => typeof e === "string" ? e : String(e); switch (b.t) {
    case "move": return [`${v(b.v)} алхам урагшлах`, CM]; case "turn": return [`${b.dir > 0 ? "↻ баруун" : "↺ зүүн"} тийш ${v(b.v)}° эргэх`, CM];
    case "repeat": return [`${v(b.n)} удаа давтах`, CC]; case "until": return ["туганд хүртэл давтах", CC];
    case "if": return [`хэрэв ⟨${b.c === "ahead" ? "урд" : "баруун талд"} хана ${b.not ? "байхгүй" : "байвал"}${b.not ? " бол" : ""}⟩`, CC];
    case "pen": return [b.down ? "үзэг буулгах" : "үзэг өргөх", CP]; case "set": return [`${b.k} ← ${v(b.v)}`, CV]; case "change": return [`${b.k}-ыг ${v(b.v)}-ээр нэмэгдүүлэх`, CV]; case "say": return [`«${b.s}» гэж хэлэх`, CL]; } return ["?", CC]; };
  function flat(list, depth, out) { for (const b of list) { b.id = out.length; const [txt, col] = txtOf(b); out.push({ id: b.id, depth, txt, col, c: !!b.body }); if (b.body) flat(b.body, depth + 1, out); if (b.else) { out.push({ id: -1, of: b.id, depth, txt: "үгүй бол", col: CC, c: true }); flat(b.else, depth + 1, out); } } return out; }

  /* ---- 3D тайз ---- */
  const stage = new T.Group(); X.add(stage, CX, 0, CZ);
  stage.add(X.rbox(6.5, 0.14, 6.5, 0.06, "#334155", { r: 0.6 }));
  const fc = canvas(512, 512), f2 = fc.getContext("2d"); f2.fillStyle = "#f8fafc"; f2.fillRect(0, 0, 512, 512);
  for (let i = 0; i <= 6; i++) { const p = 6 + i * (500 / 6); f2.strokeStyle = i === 3 ? "#94a3b8" : "#cbd5e1"; f2.lineWidth = i === 0 || i === 6 ? 5 : i === 3 ? 3 : 1.5; f2.beginPath(); f2.moveTo(p, 6); f2.lineTo(p, 506); f2.moveTo(6, p); f2.lineTo(506, p); f2.stroke(); }
  f2.fillStyle = "#94a3b8"; f2.font = "700 15px Manrope, sans-serif"; f2.fillText("x", 492, 250); f2.fillText("y", 262, 22); f2.fillText("50 алхам", 12, 500);
  const floor = planeTex(X, 6.15, 6.15, fc, { r: 0.8 }); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.142; stage.add(floor); X.tag(stage, "Тайз — 300×300 алхам, нэг нүд 50 алхам");
  const wx = (x) => x * K, wz = (y) => -y * K;
  const wallM = X.mat("#64748b", { r: 0.7 }), walls = Array.from({ length: 14 }, () => { const m = X.rbox(0.96, 0.5, 0.96, 0.06, wallM); m.visible = false; stage.add(m); return m; });
  const flag = new T.Group(); flag.add(cy(0.03, 0.9, "#e5e7eb", { m: 0.6 }, 0, 0.45, 0), cy(0.16, 0.04, "#16a34a", null, 0, 0.02, 0)); const fl = new T.Mesh(new T.ConeGeometry(0.2, 0.42, 3), X.mat("#dc2626", { side: 2 })); fl.rotation.z = -Math.PI / 2; fl.position.set(0.22, 0.72, 0); fl.scale.z = 0.12; flag.add(fl); flag.position.y = 0.142; stage.add(flag); X.tag(flag, "Туг — хүрэх цэг");
  const startM = cy(0.2, 0.012, "#22c55e", { e: "#22c55e", ei: 0.4 }, 0, 0.15, 0); stage.add(startM);
  // робот
  const bot = new T.Group(); stage.add(bot);
  bot.add(X.rbox(0.46, 0.24, 0.4, 0.08, "#f59e0b", { r: 0.4 }).translateY(0.1), X.rbox(0.28, 0.24, 0.3, 0.08, "#fbbf24", { r: 0.4 }).translateY(0.34).translateX(0.04));
  [-1, 1].forEach((s) => { bot.add(cy(0.12, 0.07, "#1f2937", { r: 0.8 }, -0.04, 0.12, s * 0.235, "z", 18)); const e = X.sphere(0.055, "#ffffff", { seg: 12, r: 0.2 }); e.position.set(0.18, 0.48, s * 0.075); const p = X.sphere(0.028, "#0f172a", { seg: 10 }); p.position.set(0.225, 0.48, s * 0.075); bot.add(e, p); });
  bot.add(cy(0.012, 0.2, "#475569", null, 0, 0.68, 0)); const ant = new T.Mesh(new T.SphereGeometry(0.045, 12, 8), ledMat(X, "#ef4444", 1.2)); ant.position.set(0, 0.8, 0); bot.add(ant);
  const pen = new T.Group(); pen.add(cy(0.03, 0.36, "#2563eb", null, 0, 0.2, 0, "y", 10)); const tip = new T.Mesh(new T.ConeGeometry(0.03, 0.07, 10), X.mat("#1e3a8a")); tip.rotation.x = Math.PI; tip.position.y = 0.0; pen.add(tip); pen.position.set(-0.26, 0.04, 0); bot.add(pen);
  bot.position.y = 0.142; X.tag(bot, "Робот — блок программыг гүйцэтгэнэ (цэнхэр үзэгтэй)");
  const bub = X.label("", ant, { cls: "say" }); bub.show(false);
  // үзэгний мөр
  const NS = 260, trail = new T.InstancedMesh(new T.BoxGeometry(1, 0.025, 0.07), new T.MeshBasicMaterial({ color: X.col("#2563eb"), toneMapped: false }), NS); trail.count = 0; trail.position.y = 0.16; trail.frustumCulled = false; stage.add(trail);
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), yAx = new T.Vector3(0, 1, 0);
  function segMat(i) { const s = segs[i], dx = s[2] - s[0], dy = s[3] - s[1], l = Math.hypot(dx, dy); q4.setFromAxisAngle(yAx, Math.atan2(dy, dx)); v3.set(wx((s[0] + s[2]) / 2), 0, wz((s[1] + s[3]) / 2)); s3.set(Math.max(0.001, l * K + 0.07), 1, 1); m4.compose(v3, q4, s3); trail.setMatrixAt(i, m4); trail.count = segs.length; trail.instanceMatrix.needsUpdate = true; }

  /* ---- төлөв, интерпретатор ---- */
  let lv = LV.sq, prog = [], lines = [], gen = null, st = null, env = {}, segs = [], cur = null, curId = -1, mode = "idle", fails = {}, sayT = 0, ctlInfo = "", lastRes = null;
  const PP = () => ({ n: +X.p.n, s: +X.p.s, a: +X.p.a, d: +X.p.d });
  const val = (e) => typeof e === "string" ? (env[e] ?? 0) : e;
  const isWall = (x, y) => { if (Math.abs(x) > 150 || Math.abs(y) > 150) return true; if (!lv.walls) return false; const cx = Math.floor((x + 150) / 50), cy_ = Math.floor((150 - y) / 50); return lv.walls.some(([a, b]) => a === cx && b === cy_); };
  const sense = (rel) => { const h = (st.h + rel) * DEG; return isWall(st.x + Math.cos(h) * 34, st.y + Math.sin(h) * 34); };
  const atFlag = () => { if (!lv.flag) return false; const [fx, fy] = cell(...lv.flag); return Math.hypot(st.x - fx, st.y - fy) < 16; };
  function* exec(list) {
    for (const b of list) {
      if (st.fail) return;
      switch (b.t) {
        case "move": yield { b, k: "move", v: val(b.v) }; break;
        case "turn": yield { b, k: "turn", v: val(b.v) * b.dir }; break;
        case "pen": case "set": case "change": case "say": yield { b, k: b.t }; break;
        case "repeat": { const n = Math.round(val(b.n)); for (let i = 0; i < n; i++) { yield { b, k: "ctl", info: `${i + 1}/${n}` }; yield* exec(b.body); if (st.fail) return; } break; }
        case "until": { let g = 0; while (!atFlag()) { if (++g > 90) { st.fail = "Давталт дуусахгүй байна — робот тугт хүрч чадсангүй"; return; } yield { b, k: "ctl", info: "туг хүрээгүй" }; yield* exec(b.body); if (st.fail) return; } break; }
        case "if": { const c = sense(b.c === "ahead" ? 0 : -90) !== !!b.not; yield { b, k: "ctl", info: c ? "тийм" : "үгүй" }; if (c) yield* exec(b.body); else if (b.else) yield* exec(b.else); break; }
      }
    }
  }
  function place() { bot.position.x = wx(st.x); bot.position.z = wz(st.y); bot.rotation.y = st.h * DEG; pen.position.y = st.pen ? 0.04 : 0.16; }
  function init() {
    lv = LV[X.p.lv]; prog = lv.prog(PP()); lines = flat(prog, 0, []); env = {}; segs = []; trail.count = 0; cur = null; curId = -1; mode = "idle"; ctlInfo = ""; lastRes = null;
    st = { x: lv.start[0], y: lv.start[1], h: lv.start[2], pen: false, blocks: 0, dist: 0, turn: 0, fail: "", done: false, won: false, say: "" };
    gen = exec(prog); walls.forEach((m, i) => { const w = lv.walls?.[i]; m.visible = !!w; if (w) { const [x, y] = cell(...w); m.position.set(wx(x), 0.142, wz(y)); } });
    flag.visible = !!lv.flag; if (lv.flag) { const [x, y] = cell(...lv.flag); flag.position.x = wx(x); flag.position.z = wz(y); }
    startM.position.x = wx(st.x); startM.position.z = wz(st.y); bub.show(false); place(); X.act("run", { on: false, n: "Ажиллуулах", icon: "play" }); X.result(null); X.plotSet(0, [[st.x, st.y]]); X.plotSet(1, lv.flag ? [cell(...lv.flag)] : []); D.dirty();
  }
  function fetch() {
    const r = gen.next(); if (r.done || st.fail) { end(); return false; }
    const a = r.value, b = a.b; st.blocks++; curId = b.id; ctlInfo = a.info || "";
    if (a.k === "move") { cur = { k: "move", rem: Math.abs(a.v), sg: Math.sign(a.v) || 1 }; if (st.pen && segs.length < NS) { segs.push([st.x, st.y, st.x, st.y]); cur.seg = segs.length - 1; } }
    else if (a.k === "turn") cur = { k: "turn", rem: Math.abs(a.v), sg: Math.sign(a.v) };
    else { if (a.k === "pen") st.pen = b.down; else if (a.k === "set") env[b.k] = val(b.v); else if (a.k === "change") env[b.k] = (env[b.k] || 0) + val(b.v); else if (a.k === "say") { st.say = b.s; sayT = 2.5; bub.set(b.s); bub.show(true); } cur = { k: "pause", rem: 0.22 }; }
    D.dirty(); return true;
  }
  function adv(amount) { // идэвхтэй блокийг amount (алхам | градус | секунд)-аар урагшлуулна; дууссан бол true
    if (cur.k === "pause") { cur.rem -= amount; return cur.rem <= 0; }
    if (cur.k === "turn") { const d = Math.min(cur.rem, amount); st.h -= d * cur.sg; st.turn += d * cur.sg; cur.rem -= d; return cur.rem <= 1e-9; }
    let left = Math.min(cur.rem, amount); const hx = Math.cos(st.h * DEG) * cur.sg, hy = Math.sin(st.h * DEG) * cur.sg;
    while (left > 1e-9) { const q = Math.min(2, left), nx = st.x + hx * q, ny = st.y + hy * q; if (isWall(nx + hx * 11, ny + hy * 11)) { st.fail = "Хана мөргөлөө!"; break; } st.x = nx; st.y = ny; st.dist += q; left -= q; cur.rem -= q; }
    if (cur.seg != null) { const s = segs[cur.seg]; s[2] = st.x; s[3] = st.y; segMat(cur.seg); }
    return !!st.fail || cur.rem <= 1e-9;
  }
  function check() {
    if (st.fail) return [false, st.fail];
    if (lv.flag) return atFlag() ? [true, "Тугт хүрлээ"] : [false, "Тугт хүрсэнгүй"];
    const S = segs.filter((s) => Math.hypot(s[2] - s[0], s[3] - s[1]) > 1), c = lv.chk, tt = Math.round(Math.abs(st.turn));
    if (c.spiral) { const L = S.map((s) => Math.hypot(s[2] - s[0], s[3] - s[1])); if (S.length < 12) return [false, `Хэрчим цөөн (${S.length} < 12)`]; if (!L.every((l, i) => !i || l > L[i - 1])) return [false, "Хэрчмүүд уртсахгүй байна (Δ > 0 байх ёстой)"]; if (tt < 720) return [false, "Эргэлт хангалтгүй (< 720°)"]; return [true, `Спираль: ${S.length} хэрчим`]; }
    const closed = Math.hypot(st.x - lv.start[0], st.y - lv.start[1]) < 3;
    if (S.length !== c.k) return [false, `${c.k} тал байх ёстой, одоо ${S.length}`]; if (!closed) return [false, "Дүрс битүүрсэнгүй"]; if (tt !== c.turn) return [false, `Нийт эргэлт ${tt}° (≠ ${c.turn}°)`];
    return [true, "Дүрс зөв, битүү"];
  }
  function end() {
    if (st.done) return; st.done = true; cur = null; mode = "idle"; curId = -1; X.act("run", { on: false, n: "Ажиллуулах", icon: "play" });
    const [ok, why] = check(), key = X.p.lv; st.won = ok; if (!ok) fails[key] = (fails[key] || 0) + 1;
    const sc = ok ? Math.max(40, 100 - 15 * (fails[key] || 0)) : 0; lastRes = { ok, why, sc };
    bub.set(ok ? "Амжилттай! ⭐" : st.fail ? "Ой!" : "Хмм…"); bub.show(true); sayT = 4; X.step(2); if (ok) X.step(4);
    X.plotSet(0, path()); const P = PP();
    X.result(`${ok ? "✅" : "❌"} «${lv.n}»: ${why}. Давталт ${P.n}, алхам ${P.s}, өнцөг ${P.a}° → ${st.blocks} блок гүйцэтгэж, ${Math.round(st.dist)} алхам явав, нийт эргэлт ${Math.round(Math.abs(st.turn))}°.` + (ok ? ` Оноо <b>${sc}</b>.` : " Утгаа өөрчилж дахин оролдоорой."));
    D.dirty();
  }
  const path = () => { const p = [[lv.start[0], lv.start[1]]]; segs.forEach((s) => { const l = p[p.length - 1]; if (Math.hypot(l[0] - s[0], l[1] - s[1]) > 0.5) p.push([+s[0].toFixed(1), +s[1].toFixed(1)]); p.push([+s[2].toFixed(1), +s[3].toFixed(1)]); }); return p; };
  function instant(maxBlocks) { let g = 0; while (!st.done && st.blocks < maxBlocks && g++ < 3000) { if (!cur && !fetch()) break; if (adv(1e9)) { cur = null; if (st.fail) end(); } } place(); }

  D.draw = (c, W, H) => {
    chrome(c, W, H, "Блок программ · " + lv.n, `блок ${st.blocks}`);
    pnl(c, 12, 44, 560, 574, "Программ", "утгыг параметрээр өөрчилнө");
    const lh = Math.min(44, 520 / (lines.length + 1)); let y = 78;
    tx(c, "▶ эхлэхэд", 30, y + lh / 2 - 4, { s: 17, w: 800, c: "#fde68a" }); y += lh;
    lines.forEach((l) => { const x = 30 + l.depth * 30, act = l.id === curId, w = 520 - l.depth * 30;
      c.fillStyle = l.col; rr(c, x, y + 2, w, lh - 5, 9); c.fill(); if (act) { c.strokeStyle = "#fff"; c.lineWidth = 3.5; rr(c, x, y + 2, w, lh - 5, 9); c.stroke(); }
      for (let d = 0; d < l.depth; d++) { c.fillStyle = CC; c.fillRect(30 + d * 30, y - 2, 12, lh + 2); }
      clipTx(c, l.txt, x + 14, y + lh / 2, w - 90, { s: Math.min(20, lh * 0.5), w: 800, c: "#fff" });
      if (act && ctlInfo) tx(c, ctlInfo, x + w - 10, y + lh / 2, { s: 15, w: 800, a: "right", c: "#111827" });
      y += lh; });
    pnl(c, 584, 44, 428, 574, "Тайз (дээрээс)");
    const ox = 618, oy = 74, sz = 300, mp = (x, y_) => [ox + (x + 150) / 300 * sz, oy + (150 - y_) / 300 * sz]; c.fillStyle = "#f8fafc"; c.fillRect(ox, oy, sz, sz);
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(ox + i * 50, oy); c.lineTo(ox + i * 50, oy + sz); c.moveTo(ox, oy + i * 50); c.lineTo(ox + sz, oy + i * 50); c.stroke(); }
    (lv.walls || []).forEach(([a, b]) => { c.fillStyle = "#64748b"; c.fillRect(ox + a * 50 + 1, oy + b * 50 + 1, 48, 48); });
    if (lv.flag) { const [fx, fy] = mp(...cell(...lv.flag)); tx(c, "⚑", fx, fy, { s: 30, a: "center", c: "#dc2626" }); }
    c.strokeStyle = "#2563eb"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); segs.forEach((s) => { const a = mp(s[0], s[1]), b = mp(s[2], s[3]); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }); c.stroke();
    const [rx, ry] = mp(st.x, st.y); c.save(); c.translate(rx, ry); c.rotate(-st.h * DEG); c.fillStyle = "#f59e0b"; c.beginPath(); c.moveTo(13, 0); c.lineTo(-9, 9); c.lineTo(-9, -9); c.closePath(); c.fill(); c.restore();
    tx(c, `x = ${st.x.toFixed(0)}   y = ${st.y.toFixed(0)}   чиглэл ${(((st.h % 360) + 360) % 360).toFixed(0)}°`, 618, 402, { s: 17, m: true, c: "#93c5fd" });
    tx(c, `үзэг: ${st.pen ? "буусан" : "өргөсөн"}   зам: ${Math.round(st.dist)}   эргэлт: ${Math.round(Math.abs(st.turn))}°` + (env["урт"] != null ? `   урт=${env["урт"]}` : ""), 618, 430, { s: 15, m: true, c: "#cbd5e1" });
    const yy = wrapTx(c, "Зорилт: " + lv.goal, 618, 466, 380, 22, { s: 15, c: "#e2e8f0" }, 5);
    if (lastRes) tx(c, (lastRes.ok ? "✓ " : "✗ ") + lastRes.why + (lastRes.ok ? `  · оноо ${lastRes.sc}` : ""), 618, Math.max(yy + 12, 590), { s: 17, w: 800, c: lastRes.ok ? "#86efac" : "#fca5a5" });
  };
  const setDef = () => { for (const [k, v] of Object.entries(lv.def)) X.setParam(k, v); };
  return {
    title: "Блок программчлал: роботыг блокоор удирдаж дүрс зурах, төөрдгөөс гарах",
    goal: "Scratch маягийн блокуудаар (урагшлах, эргэх, давтах, хэрэв, үзэг) роботыг удирдах; давталтын тоо, алхам, өнцгийн утгыг өөрчилж үр дүнг урьдчилан таамаглах; олон өнцөгт, од, спираль зурах, мэдрэгчтэй нөхцөлөөр төөрдгөөс гарах.",
    kit: ["Тайз 300×300 алхам (нэг нүд 50 алхам)", "Робот: дугуй, урд/баруун ханын мэдрэгч, үзэг", "Блокууд: хөдөлгөөн, удирдлага, мэдрэхүй, үзэг, хувьсагч", "Туг, ханын шоонууд", "Дэлгэц: программ, тайзны зураг"],
    theory: "<p><b>Дараалал, давталт, салаалалт</b> — программын гурван үндсэн бүтэц. «N удаа давтах» блок доторх командуудыг N удаа гүйцэтгэнэ.</p><p><b>Зөв олон өнцөгт.</b> Робот <i>гадаад өнцгөөр</i> эргэнэ: n талт дүрсэд эргэх өнцөг = <b>360° / n</b> (квадрат 90°, гурвалжин 120°, зургаан өнцөгт 60°). Таван хошуут одонд 720° / 5 = <b>144°</b>.</p><p><b>Спираль:</b> алхам бүрт уртыг Δ-аар нэмэгдүүлнэ (хувьсагч).</p><p><b>Мэдрэгч ба нөхцөл.</b> «хэрэв ⟨урд хана байвал⟩ … үгүй бол …» — робот орчноо мэдэрч шийдвэр гаргана. <b>Баруун гарын дүрэм</b>: баруун тал чөлөөтэй бол баруун эргэж урагшил; үгүй бөгөөд урд хана байвал зүүн эргэ; бусад үед урагшил.</p>",
    steps: ["Даалгавраа сонгож зорилтыг уншина", "Программыг уншаад робот юу зурахыг/хаашаа явахыг урьдчилан таамаглана", "«Ажиллуулах» (эсвэл «Алхам») — роботын хөдөлгөөн, идэвхтэй блокийг ажиглана", "Давталт, алхам, өнцгийн утгыг өөрчилж алдаагаа засна", "Зорилт биелтэл давтана (оноо: оролдлого цөөн байх тусам өндөр)", "«Бүртгэх» — утгууд ба үр дүнг хүснэгтэд тэмдэглэнэ"],
    params: [
      { k: "lv", n: "Даалгавар", opts: Object.entries(LV).map(([k, l]) => [k, l.n]), v: "sq" },
      { k: "n", n: "Давталтын тоо", min: 1, max: 40, step: 1, v: 4 },
      { k: "s", n: "Алхам", min: 10, max: 200, step: 5, v: 120 },
      { k: "a", n: "Эргэх өнцөг", u: "°", min: -180, max: 180, step: 1, v: 90 },
      { k: "d", n: "Спиралийн Δ алхам", min: 0, max: 20, step: 1, v: 0 },
      { k: "speed", n: "Хурд", min: 1, max: 10, step: 1, v: 4 },
    ],
    actions: [{ k: "run", n: "Ажиллуулах", pri: true, icon: "play" }, { k: "step", n: "Алхам", icon: "plus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "x, алхам", y: "y, алхам", type: "line", xr: [-150, 150], yr: [-150, 150], series: [{ n: "Роботын зам" }, { n: "Туг", c: "#e11d48" }] },
    cols: ["Даалгавар", "Давталт", "Алхам", "Өнцөг, °", "Δ", "Блок", "Зам", "Үр дүн", "Оноо"],
    view: { pos: [0.2, 11.4, 16.4], target: [0.2, 0.8, 0.1] },
    reset() { fails = {}; init(); X.step(0); },
    onParam(k) { if (k === "speed") return; if (k === "lv") { lv = LV[X.p.lv]; setDef(); } init(); if (k !== "lv") X.step(3); },
    onAction(k) {
      if (k === "run") { if (st.done) init(); mode = mode === "run" ? "idle" : "run"; X.act("run", { on: mode === "run", n: mode === "run" ? "Зогсоох" : "Ажиллуулах", icon: mode === "run" ? "pause" : "play" }); X.step(1); }
      else if (k === "step") { if (st.done) init(); if (cur) { if (adv(1e9)) { cur = null; if (st.fail) end(); } place(); } else { mode = "step"; X.act("run", { on: false, n: "Ажиллуулах", icon: "play" }); } X.step(1); }
      else if (k === "rec") { const P = PP(); if (!st.done) { mode = "idle"; instant(1e6); if (!st.done) end(); } X.row([lv.n, P.n, P.s, P.a, P.d, st.blocks, Math.round(st.dist), lastRes ? (lastRes.ok ? "✓ " : "✗ ") + lastRes.why : "—", lastRes?.sc ?? 0]); X.step(5); }
    },
    tick(dt) {
      if (sayT > 0) { sayT -= dt; if (sayT <= 0) bub.show(false); }
      ant.material.emissiveIntensity = mode === "idle" ? 0.6 : 1.2 + Math.sin(performance.now() / 90);
      if (mode === "idle" || st.done) return;
      const sp = +X.p.speed; let budget = dt, g = 0;
      while (budget > 1e-6 && mode !== "idle" && !st.done && g++ < 40) {
        if (!cur && !fetch()) break;
        const rate = cur.k === "move" ? 45 * sp : cur.k === "turn" ? 150 * sp : sp * 0.7, need = cur.rem / rate, use = Math.min(budget, need);
        const fin = adv(use * rate + 1e-7); budget -= use;
        if (fin) { cur = null; if (st.fail) { end(); break; } if (mode === "step") { mode = "idle"; break; } }
      }
      place(); D.dirty();
    },
    read: () => [["Даалгавар", lv.n.replace(/^\d+\. /, "")], ["Блок", st.blocks], ["Байрлал", `${st.x.toFixed(0)}; ${st.y.toFixed(0)}`], ["Чиглэл", (((st.h % 360) + 360) % 360).toFixed(0), "°"], ["Төлөв", st.done ? (st.won ? "зорилт биелэв" : "биелээгүй") : mode === "idle" ? "бэлэн" : "ажиллаж байна"]],
    busy: () => mode !== "idle",
    snap: () => ({ b: st.blocks, d: st.done ? 1 : 0 }),
    load(s) { if (!s) return; if (s.b < st.blocks) init(); mode = "idle"; instant(s.d ? 1e6 : s.b); if (s.d && !st.done) end(); D.dirty(); },
  };
};

/* ======================= py — Python мөр мөрөөр (жижиг интерпретатор) ======================= */
class Fl { constructor(v) { this.v = v; } }      // Python float (int-ээс ялгахын тулд)
class PyErr extends Error {}
const PYKW = new Set(["def", "return", "if", "elif", "else", "for", "while", "in", "and", "or", "not", "True", "False", "None", "break", "continue", "pass"]);
const PYBI = new Set(["print", "range", "len", "str", "int", "float", "abs", "min", "max", "sum", "round"]);
const OPS2 = ["**", "//", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/="];
function pyLex(s) {
  const out = [], n = s.length; let i = 0;
  while (i < n) {
    const ch = s[i]; let j = i;
    if (ch === " " || ch === "\t") { i++; continue; }
    if (ch === "#") { out.push({ t: "com", v: s.slice(i), p: i, e: n }); break; }
    if (ch >= "0" && ch <= "9") { while (j < n && /[0-9.]/.test(s[j])) j++; out.push({ t: "num", v: s.slice(i, j), p: i, e: j }); }
    else if (/[A-Za-z_Ѐ-ӿ]/.test(ch)) { while (j < n && /[\wЀ-ӿ]/.test(s[j])) j++; const v = s.slice(i, j); out.push({ t: PYKW.has(v) ? "kw" : "id", v, p: i, e: j }); }
    else if (ch === '"' || ch === "'") { j = i + 1; while (j < n && s[j] !== ch) j++; out.push({ t: "str", v: s.slice(i + 1, j), p: i, e: Math.min(n, j + 1) }); j++; }
    else { j = i + (OPS2.includes(s.slice(i, i + 2)) ? 2 : 1); out.push({ t: "op", v: s.slice(i, j), p: i, e: j }); }
    i = j;
  }
  return out;
}
function pyColor(line) { const parts = []; let pos = 0; for (const t of pyLex(line)) { if (t.p > pos) parts.push([line.slice(pos, t.p), "#e2e8f0"]); parts.push([line.slice(t.p, t.e), t.t === "kw" ? "#c084fc" : t.t === "str" ? "#86efac" : t.t === "num" ? "#fdba74" : t.t === "com" ? "#64748b" : t.t === "op" ? "#94a3b8" : PYBI.has(t.v) ? "#7dd3fc" : "#e2e8f0"]); pos = t.e; } return parts; }
function pyParse(src) {
  const L = src.split("\n").map((s, i) => ({ ln: i, ind: s.length - s.trimStart().length, tk: pyLex(s).filter((t) => t.t !== "com") })).filter((l) => l.tk.length);
  let p = 0, tk = [], k = 0;
  const is = (v) => k < tk.length && tk[k].v === v && tk[k].t !== "str", eat = (v) => { if (!is(v)) throw new PyErr(`SyntaxError: «${v}» хүлээгдэж байв`); k++; };
  const bin = (next, ops, mk) => () => { let a = next(); while (k < tk.length && tk[k].t !== "str" && ops.includes(tk[k].v)) { const op = tk[k++].v; a = mk(op, a, next()); } return a; };
  const atom = () => { const t = tk[k++]; if (!t) throw new PyErr("SyntaxError: илэрхийлэл дутуу");
    if (t.t === "num") return { t: "num", v: +t.v, f: t.v.includes(".") }; if (t.t === "str") return { t: "str", v: t.v }; if (t.t === "id") return { t: "name", v: t.v };
    if (t.v === "True" || t.v === "False") return { t: "const", v: t.v === "True" }; if (t.v === "None") return { t: "const", v: null };
    if (t.v === "(") { const e = expr(); eat(")"); return e; }
    if (t.v === "[") { const items = []; while (!is("]")) { items.push(expr()); if (is(",")) k++; else if (!is("]")) throw new PyErr("SyntaxError: «]» хүлээгдэж байв"); } k++; return { t: "list", items }; }
    throw new PyErr("SyntaxError: «" + t.v + "»"); };
  const post = () => { let a = atom(); for (;;) { if (is("(")) { k++; const args = []; while (!is(")")) { args.push(expr()); if (is(",")) k++; else if (!is(")")) throw new PyErr("SyntaxError: «)» хүлээгдэж байв"); } k++; a = { t: "call", f: a, args }; } else if (is("[")) { k++; const i = expr(); eat("]"); a = { t: "idx", a, i }; } else if (is(".")) { k++; a = { t: "attr", a, name: tk[k++].v }; } else return a; } };
  const unary = () => { if (is("-")) { k++; return { t: "un", a: unary() }; } if (is("+")) { k++; return unary(); } const a = post(); if (is("**")) { k++; return { t: "bin", op: "**", a, b: unary() }; } return a; };
  const mkb = (op, a, b) => ({ t: "bin", op, a, b });
  const mul = bin(unary, ["*", "/", "//", "%"], mkb), add = bin(mul, ["+", "-"], mkb), cmp = bin(add, ["==", "!=", "<", ">", "<=", ">=", "in"], (op, a, b) => ({ t: "cmp", op, a, b }));
  const not = () => { if (is("not")) { k++; return { t: "not", a: not() }; } return cmp(); };
  const and = bin(not, ["and"], (op, a, b) => ({ t: "and", a, b })), expr = bin(and, ["or"], (op, a, b) => ({ t: "or", a, b }));
  const body = (ind) => { if (p >= L.length || L[p].ind <= ind) throw new PyErr("IndentationError: догол мөр хүлээгдэж байв"); return block(L[p].ind); };
  function block(ind) { const out = []; while (p < L.length && L[p].ind === ind) out.push(stmt(ind)); if (p < L.length && L[p].ind > ind) throw new PyErr("IndentationError: илүү догол мөр"); return out; }
  function stmt(ind) {
    const l = L[p++], ln = l.ln; tk = l.tk; k = 1; const t0 = tk[0];
    if (t0.t === "kw") switch (t0.v) {
      case "def": { const name = tk[k++].v; eat("("); const params = []; while (!is(")")) { params.push(tk[k++].v); if (is(",")) k++; } k++; eat(":"); return { t: "def", ln, name, params, body: body(ind) }; }
      case "return": return { t: "ret", ln, e: k < tk.length ? expr() : null };
      case "if": { const cond = expr(); eat(":"); const arms = [{ ln, cond, body: body(ind) }]; let els = null;
        while (p < L.length && L[p].ind === ind && (L[p].tk[0].v === "elif" || L[p].tk[0].v === "else") && L[p].tk[0].t === "kw") { const l2 = L[p++]; tk = l2.tk; k = 1; if (l2.tk[0].v === "elif") { const c2 = expr(); eat(":"); arms.push({ ln: l2.ln, cond: c2, body: body(ind) }); } else { eat(":"); els = body(ind); break; } }
        return { t: "if", ln, arms, els }; }
      case "for": { const v = tk[k++].v; eat("in"); const it = expr(); eat(":"); return { t: "for", ln, v, it, body: body(ind) }; }
      case "while": { const cond = expr(); eat(":"); return { t: "while", ln, cond, body: body(ind) }; }
      case "break": return { t: "brk", ln }; case "continue": return { t: "cont", ln }; case "pass": return { t: "pass", ln };
    }
    k = 0; const e = expr();
    if (k < tk.length && ["=", "+=", "-=", "*=", "/="].includes(tk[k].v)) { const op = tk[k++].v; if (e.t !== "name" && e.t !== "idx") throw new PyErr("SyntaxError: утга олгох зорилт буруу"); return { t: "asg", ln, tg: e, op, e: expr() }; }
    if (k < tk.length) throw new PyErr("SyntaxError: «" + tk[k].v + "»");
    return { t: "expr", ln, e };
  }
  return block(L.length ? L[0].ind : 0);
}
const pyType = (v) => v instanceof Fl ? "float" : typeof v === "number" ? "int" : typeof v === "string" ? "str" : typeof v === "boolean" ? "bool" : v == null ? "NoneType" : Array.isArray(v) ? "list" : "function";
const pyRepr = (v) => typeof v === "string" ? "'" + v + "'" : pyStr(v);
const pyStr = (v) => v instanceof Fl ? (Number.isInteger(v.v) && Math.abs(v.v) < 1e16 ? v.v.toFixed(1) : String(+v.v.toPrecision(12))) : v === true ? "True" : v === false ? "False" : v == null ? "None" : Array.isArray(v) ? "[" + v.map(pyRepr).join(", ") + "]" : v && v.fn ? "<function " + v.fn.name + ">" : String(v);
function pyMachine(src, maxSteps = 3000) {
  const G = { vars: new Map(), name: "" }, I = { out: [], n: 0, line: -1, done: false, err: "", stack: [G], changed: new Set(), mut: new Set(), calls: 0 };
  const num = (v) => v instanceof Fl ? v.v : v === true ? 1 : v === false ? 0 : v, isNum = (v) => typeof v === "number" || v instanceof Fl || typeof v === "boolean";
  const terr = (op, a, b) => new PyErr(`TypeError: «${op}» үйлдлийг ${pyType(a)} ба ${pyType(b)} төрөлд хийх боломжгүй`), zde = () => new PyErr("ZeroDivisionError: тэгд хуваах боломжгүй");
  function arith(op, a, b) {
    if (op === "+" && typeof a === "string" && typeof b === "string") return a + b;
    if (op === "+" && Array.isArray(a) && Array.isArray(b)) return a.concat(b);
    if (op === "*" && (typeof a === "string" || Array.isArray(a)) && typeof b === "number") { if (typeof a === "string") return a.repeat(Math.max(0, b)); let o = []; for (let i = 0; i < b; i++) o = o.concat(a); return o; }
    if (op === "*" && typeof a === "number" && (typeof b === "string" || Array.isArray(b))) return arith(op, b, a);
    if (!isNum(a) || !isNum(b)) throw terr(op, a, b);
    let fl = a instanceof Fl || b instanceof Fl, r; const x = num(a), y = num(b);
    switch (op) { case "+": r = x + y; break; case "-": r = x - y; break; case "*": r = x * y; break;
      case "/": if (!y) throw zde(); r = x / y; fl = true; break; case "//": if (!y) throw zde(); r = Math.floor(x / y); break; case "%": if (!y) throw zde(); r = x - Math.floor(x / y) * y; break;
      default: r = Math.pow(x, y); if (y < 0) fl = true; }
    return fl ? new Fl(r) : r;
  }
  const eq = (a, b) => isNum(a) && isNum(b) ? num(a) === num(b) : Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((v, i) => eq(v, b[i])) : a === b;
  function compare(op, a, b) { if (op === "in") { if (typeof b === "string") return typeof a === "string" && b.includes(a); if (!Array.isArray(b)) throw terr(op, a, b); return b.some((v) => eq(v, a)); } if (op === "==") return eq(a, b); if (op === "!=") return !eq(a, b);
    const x = isNum(a) ? num(a) : a, y = isNum(b) ? num(b) : b; if (typeof x !== typeof y || (typeof x !== "number" && typeof x !== "string")) throw terr(op, a, b); return op === "<" ? x < y : op === ">" ? x > y : op === "<=" ? x <= y : x >= y; }
  const truthy = (v) => v instanceof Fl ? v.v !== 0 : Array.isArray(v) ? v.length > 0 : !!v;
  const seq = (a) => { const l = a.length === 1 && Array.isArray(a[0]) ? a[0] : a; if (!l.length) throw new PyErr("ValueError: хоосон дараалал"); return l; };
  const BI = {
    print: (a) => { I.out.push(a.map(pyStr).join(" ")); if (I.out.length > 200) I.out.shift(); return null; },
    range: (a) => { const s = a.length > 1 ? num(a[0]) : 0, e = num(a[a.length > 1 ? 1 : 0]), st = a.length > 2 ? num(a[2]) : 1, o = []; if (!st) throw new PyErr("ValueError: range() алхам 0 байж болохгүй"); for (let i = s; st > 0 ? i < e : i > e; i += st) { o.push(i); if (o.length > 5000) throw new PyErr("MemoryError: range хэт том"); } return o; },
    len: (a) => { if (typeof a[0] !== "string" && !Array.isArray(a[0])) throw new PyErr(`TypeError: ${pyType(a[0])} төрөлд len() байхгүй`); return a[0].length; },
    str: (a) => pyStr(a[0]), float: (a) => new Fl(typeof a[0] === "string" ? parseFloat(a[0]) : num(a[0])), round: (a) => a.length > 1 ? new Fl(+num(a[0]).toFixed(num(a[1]))) : Math.round(num(a[0])),
    int: (a) => { const v = typeof a[0] === "string" ? parseInt(a[0], 10) : Math.trunc(num(a[0])); if (Number.isNaN(v)) throw new PyErr("ValueError: int() хөрвүүлж чадсангүй"); return v; },
    abs: (a) => num(a[0]) < 0 ? arith("-", 0, a[0]) : a[0], min: (a) => seq(a).reduce((m, v) => compare("<", v, m) ? v : m), max: (a) => seq(a).reduce((m, v) => compare(">", v, m) ? v : m), sum: (a) => a[0].reduce((s, v) => arith("+", s, v), 0),
  };
  function method(o, name, a) {
    if (Array.isArray(o)) { if (name === "append") { o.push(a[0]); I.mut.add(o); return null; } if (name === "pop") { if (!o.length) throw new PyErr("IndexError: хоосон жагсаалтаас pop хийв"); I.mut.add(o); return a.length ? o.splice(num(a[0]), 1)[0] : o.pop(); } }
    if (typeof o === "string") { if (name === "upper") return o.toUpperCase(); if (name === "lower") return o.toLowerCase(); }
    throw new PyErr(`AttributeError: ${pyType(o)} төрөлд «${name}» арга байхгүй`);
  }
  const lookup = (sc, n) => { if (sc.vars.has(n)) return sc.vars.get(n); if (G.vars.has(n)) return G.vars.get(n); if (BI[n]) return { bi: n }; throw new PyErr(`NameError: «${n}» нэр тодорхойлогдоогүй`); };
  const setv = (sc, n, v) => { sc.vars.set(n, v); I.changed.add((sc === G ? "" : sc.name + ".") + n); };
  const index = (a, i) => { if (!Array.isArray(a) && typeof a !== "string") throw new PyErr(`TypeError: ${pyType(a)} төрлийг индекслэх боломжгүй`); const q = num(i) < 0 ? a.length + num(i) : num(i); if (q < 0 || q >= a.length || !Number.isInteger(q)) throw new PyErr("IndexError: индекс хязгаараас гарлаа"); return q; };
  function* ev(n, sc) {
    switch (n.t) {
      case "num": return n.f ? new Fl(n.v) : n.v; case "str": case "const": return n.v; case "name": return lookup(sc, n.v);
      case "list": { const a = []; for (const it of n.items) a.push(yield* ev(it, sc)); return a; }
      case "bin": { const a = yield* ev(n.a, sc); return arith(n.op, a, yield* ev(n.b, sc)); }
      case "un": return arith("-", 0, yield* ev(n.a, sc));
      case "cmp": { const a = yield* ev(n.a, sc); return compare(n.op, a, yield* ev(n.b, sc)); }
      case "and": { const a = yield* ev(n.a, sc); return truthy(a) ? yield* ev(n.b, sc) : a; }
      case "or": { const a = yield* ev(n.a, sc); return truthy(a) ? a : yield* ev(n.b, sc); }
      case "not": return !truthy(yield* ev(n.a, sc));
      case "idx": { const a = yield* ev(n.a, sc); return a[index(a, yield* ev(n.i, sc))]; }
      case "attr": throw new PyErr("AttributeError: аргыг () -тай дуудна");
      case "call": {
        if (n.f.t === "attr") { const o = yield* ev(n.f.a, sc), args = []; for (const a of n.args) args.push(yield* ev(a, sc)); return method(o, n.f.name, args); }
        const f = yield* ev(n.f, sc), args = []; for (const a of n.args) args.push(yield* ev(a, sc));
        if (f && f.bi) return BI[f.bi](args);
        if (!f || !f.fn) throw new PyErr(`TypeError: ${pyType(f)} төрлийг дуудах боломжгүй`);
        if (I.stack.length > 30) throw new PyErr("RecursionError: дуудлагын гүн хэтэрлээ");
        if (args.length !== f.fn.params.length) throw new PyErr(`TypeError: ${f.fn.name}() ${f.fn.params.length} аргумент авна, ${args.length} өгөгдөв`);
        const ns = { vars: new Map(), name: f.fn.name }; I.stack.push(ns); I.calls++; f.fn.params.forEach((p, i) => setv(ns, p, args[i]));
        const r = yield* block(f.fn.body, ns); I.stack.pop(); return r && r.k === "ret" ? r.v : null;
      }
    }
    throw new PyErr("InternalError: " + n.t);
  }
  function* block(list, sc) { for (const s of list) { const r = yield* stmt(s, sc); if (r) return r; } }
  function* stmt(s, sc) {
    yield s.ln;
    switch (s.t) {
      case "asg": { let v = yield* ev(s.e, sc);
        if (s.tg.t === "name") { if (s.op !== "=") v = arith(s.op[0], lookup(sc, s.tg.v), v); setv(sc, s.tg.v, v); }
        else { const a = yield* ev(s.tg.a, sc), i = index(a, yield* ev(s.tg.i, sc)); if (!Array.isArray(a)) throw new PyErr("TypeError: str төрлийн элементийг өөрчлөх боломжгүй"); a[i] = s.op === "=" ? v : arith(s.op[0], a[i], v); I.mut.add(a); }
        return; }
      case "expr": yield* ev(s.e, sc); return;
      case "if": { for (let i = 0; i < s.arms.length; i++) { const a = s.arms[i]; if (i) yield a.ln; if (truthy(yield* ev(a.cond, sc))) return yield* block(a.body, sc); } if (s.els) return yield* block(s.els, sc); return; }
      case "for": { const it = yield* ev(s.it, sc); if (!Array.isArray(it) && typeof it !== "string") throw new PyErr(`TypeError: ${pyType(it)} төрлөөр давтах боломжгүй`);
        for (let i = 0; ; i++) { if (i) yield s.ln; if (i >= it.length) break; setv(sc, s.v, it[i]); const r = yield* block(s.body, sc); if (r) { if (r.k === "brk") break; if (r.k === "ret") return r; } } return; }
      case "while": { for (let i = 0; ; i++) { if (i) yield s.ln; if (!truthy(yield* ev(s.cond, sc))) break; const r = yield* block(s.body, sc); if (r) { if (r.k === "brk") break; if (r.k === "ret") return r; } } return; }
      case "def": setv(sc, s.name, { fn: s }); return;
      case "ret": return { k: "ret", v: s.e ? yield* ev(s.e, sc) : null };
      case "brk": return { k: "brk" }; case "cont": return { k: "cont" };
    }
  }
  let gen = null;
  const adv = () => { try { const r = gen.next(); if (r.done) { I.done = true; I.line = -1; } else I.line = r.value; } catch (e) { I.done = true; I.err = e instanceof PyErr ? e.message : "InternalError: " + e.message; I.errLine = I.line; } };
  try { gen = block(pyParse(src), G); adv(); } catch (e) { I.done = true; I.err = e.message; }
  I.step = () => { if (I.done) return false; I.changed.clear(); I.mut.clear(); if (++I.n > maxSteps) { I.done = true; I.err = "Хэт олон алхам — давталт дуусахгүй байж магадгүй"; I.errLine = I.line; return false; } adv(); return !I.done; };
  return I;
}

M.py = (X, D) => {
  const T = X.T;
  const PRG = {
    vars: { n: "Хувьсагч ба арифметик", sv: "a", sr: [1, 30], src: `a = {a}\nb = {b}\ns = a + b\nd = a - b\np = a * b\nq = a // b\nr = a % b\navg = (a + b) / 2\nprint("Нийлбэр:", s, "ялгавар:", d)\nprint("Ноогдвор:", q, "үлдэгдэл:", r)\nprint("Дундаж:", avg)` },
    cond: { n: "Нөхцөл: if / elif / else", sv: "a", sr: [40, 100], src: `onoo = {a}\nif onoo >= 90:\n    dun = "A"\nelif onoo >= 80:\n    dun = "B"\nelif onoo >= 70:\n    dun = "C"\nelif onoo >= 60:\n    dun = "D"\nelse:\n    dun = "F"\ntentsev = onoo >= 60\nprint("Оноо:", onoo, "үнэлгээ:", dun)\nif tentsev and onoo % 2 == 0:\n    print("Тэнцсэн, тэгш оноо")` },
    loop: { n: "Давталт: for, range", sv: "n", sr: [1, 12], src: `n = {n}\ntotal = 0\nfor i in range(1, n + 1):\n    total = total + i\nprint("1-ээс", n, "хүртэлх нийлбэр:", total)\nprint("Томьёогоор:", n * (n + 1) // 2)` },
    whl: { n: "Давталт: while (Коллатц)", sv: "a", sr: [1, 30], src: `x = {a}\nalham = 0\nwhile x != 1:\n    if x % 2 == 0:\n        x = x // 2\n    else:\n        x = 3 * x + 1\n    alham += 1\nprint("Алхмын тоо:", alham)` },
    list: { n: "Жагсаалт (list)", sv: "a", sr: [1, 100], src: `dun = [72, 95, 58, 84]\ndun.append({a})\nih = dun[0]\nniit = 0\nfor x in dun:\n    niit += x\n    if x > ih:\n        ih = x\ndundaj = niit / len(dun)\nprint("Хамгийн их:", ih)\nprint("Дундаж:", dundaj)\ndun[0] = {b}\nprint(dun)` },
    func: { n: "Функц: def, return", sv: "n", sr: [1, 12], src: `def factorial(k):\n    ur = 1\n    for i in range(2, k + 1):\n        ur *= i\n    return ur\n\nn = {n}\nf = factorial(n)\nprint(n, "! =", f)` },
    nest: { n: "Давхар давталт: хээ", sv: "n", sr: [1, 12], src: `n = {n}\nfor i in range(1, n + 1):\n    mor = ""\n    for j in range(i):\n        mor = mor + "*"\n    print(mor)` },
  };
  const srcOf = (k, P) => PRG[k].src.replace(/\{(\w)\}/g, (_, v) => P[v]), PP = () => ({ n: +X.p.n, a: +X.p.a, b: +X.p.b });
  const TC = { int: "#2563eb", float: "#0d9488", str: "#16a34a", bool: "#9333ea", NoneType: "#64748b", list: "#ea580c" };

  /* ---- 3D санах ойн хайрцгууд ---- */
  const tray = X.rbox(8.6, 0.08, 6.2, 0.04, "#1e293b", { r: 0.7 }); X.add(tray, 3.3, 0, 0.05); X.tag(tray, "Санах ой — хувьсагч бүр нэг хайрцагт утгаа хадгална");
  const slots = Array.from({ length: 10 }, (_, i) => {
    const g = new T.Group(), m = ownMat(X, "#2563eb", { r: 0.45, e: "#ffffff", ei: 0 }), cv = canvas(256, 150);
    g.add(new T.Mesh(X.rbox(1.34, 0.8, 0.82, 0.07).geometry, m)); const pl = planeTex(X, 1.22, 0.715, cv, { basic: true }); pl.position.set(0, 0.4, 0.416); g.add(pl);
    const top = planeTex(X, 1.22, 0.7, cv, { basic: true }); top.rotation.x = -Math.PI / 2; top.position.set(0, 0.805, 0); g.add(top);
    X.add(g, -0.35 + (i % 5) * 1.62, 0.08, i < 5 ? 2.2 : 0.75); g.visible = false; return { g, m, cv, c: cv.getContext("2d"), r: () => { pl.refresh(); top.refresh(); }, sig: "", p: 0 };
  });
  const cells = Array.from({ length: 9 }, (_, i) => {
    const g = new T.Group(), m = ownMat(X, i ? "#ea580c" : "#7c2d12", { r: 0.45, e: "#ffffff", ei: 0 }), cv = canvas(160, 128), w = i ? 0.84 : 1.2;
    g.add(new T.Mesh(X.rbox(w, 0.7, 0.8, 0.06).geometry, m)); const pl = planeTex(X, w - 0.1, 0.62, cv, { basic: true }); pl.position.set(0, 0.35, 0.406); g.add(pl); const top = planeTex(X, w - 0.1, 0.66, cv, { basic: true }); top.rotation.x = -Math.PI / 2; top.position.set(0, 0.705, 0); g.add(top);
    X.add(g, i ? 0.05 + i * 0.9 : -0.25, 0.08, -0.95); g.visible = false; return { g, m, cv, c: cv.getContext("2d"), r: () => { pl.refresh(); top.refresh(); }, sig: "", p: 0 };
  });
  const lblG = X.label("Санах ой (RAM): хувьсагчид", [3.2, 0.3, 3.3]);
  function drawSlot(s, name, fr, v) {
    const c = s.c, t = pyType(v), txt = pyRepr(v); c.fillStyle = "#0b1020"; c.fillRect(0, 0, 256, 150); c.fillStyle = TC[t] || "#475569"; c.fillRect(0, 0, 256, 46);
    clipTx(c, (fr ? fr + "· " : "") + name, 10, 24, 170, { s: 27, w: 800, m: true, c: "#fff" }); tx(c, t, 248, 25, { s: 17, w: 700, a: "right", c: "rgba(255,255,255,.85)" });
    let fs = 60; c.font = `800 ${fs}px ${MONO}`; const w = c.measureText(txt).width; if (w > 236) fs = Math.max(20, Math.floor(fs * 236 / w)); tx(c, txt, 128, 100, { s: fs, w: 800, m: true, a: "center", c: "#fde68a" });
    s.m.color.copy(X.col(fr ? "#7c3aed" : TC[t] || "#475569")); s.r();
  }
  function drawCell(s, top, big) { const c = s.c; c.fillStyle = "#0b1020"; c.fillRect(0, 0, 160, 128); c.fillStyle = "#9a3412"; c.fillRect(0, 0, 160, 38); tx(c, top, 80, 20, { s: 22, w: 800, m: true, a: "center", c: "#fff" }); let fs = 50; c.font = `800 ${fs}px ${MONO}`; const w = c.measureText(big).width; if (w > 146) fs = Math.max(18, Math.floor(fs * 146 / w)); tx(c, big, 80, 84, { s: fs, w: 800, m: true, a: "center", c: "#fde68a" }); s.r(); }

  let I = null, src = "", lines = [], colored = [], run = false, acc = 0, swept = false, pk = "vars";
  function varList() { const o = []; I.stack.forEach((sc, d) => { if (d && d < I.stack.length - 1) return; for (const [k, v] of sc.vars) if (!(v && v.fn)) o.push({ key: (d ? sc.name + "." : "") + k, name: k, fr: d ? sc.name : "", v }); }); return o; }
  function syncBoxes(force) {
    const vs = varList(); let si = 0, lst = null;
    for (const v of vs) { if (Array.isArray(v.v)) { lst = lst || v; continue; } if (si >= slots.length) break; const s = slots[si++], sig = v.key + "|" + pyType(v.v) + "|" + pyRepr(v.v); s.g.visible = true; if (s.sig !== sig || force) { s.sig = sig; drawSlot(s, v.name, v.fr, v.v); s.p = 1; } else if (I.changed.has(v.key)) s.p = 1; }
    for (; si < slots.length; si++) { slots[si].g.visible = false; slots[si].sig = ""; }
    cells.forEach((s, i) => { const on = !!lst && (i === 0 || i - 1 < lst.v.length); s.g.visible = on; if (!on) { s.sig = ""; return; } const sig = i ? i + "|" + pyRepr(lst.v[i - 1]) : lst.name + lst.v.length; if (s.sig !== sig || force) { s.sig = sig; if (i) drawCell(s, "[" + (i - 1) + "]", pyRepr(lst.v[i - 1])); else drawCell(s, "list", lst.name); s.p = 1; } });
  }
  function init() { pk = X.p.prog; src = srcOf(pk, PP()); lines = src.split("\n"); colored = lines.map(pyColor); I = pyMachine(src); run = false; acc = 0; slots.forEach((s) => (s.sig = "")); cells.forEach((s) => (s.sig = "")); syncBoxes(true); X.act("run", { on: false, n: "Ажиллуулах", icon: "play" }); X.result(null); D.dirty(); }
  function step() { if (I.done) return false; I.step(); syncBoxes(); D.dirty(); if (I.done) finish(); return !I.done; }
  function finish() {
    run = false; X.act("run", { on: false, n: "Ажиллуулах", icon: "play" }); X.step(3); const P = PP(), sv = PRG[pk].sv;
    if (I.err) X.result(`🔴 ${lines.length} мөрт программ ${I.errLine + 1}-р мөр дээр зогслоо: <b>${I.err}</b>`);
    else X.result(`«${PRG[pk].n}»: <b>${I.n}</b> мөр гүйцэтгэгдэв (эх код ${lines.filter((l) => l.trim()).length} мөр)${I.calls ? `, функц ${I.calls} удаа дуудагдав` : ""}. Гаралтын сүүлчийн мөр: <b>${(I.out[I.out.length - 1] || "—").replace(/</g, "&lt;")}</b>`);
    X.plotSet(1, [[P[sv], I.n]]);
  }
  const runAll = (k, P) => { const m = pyMachine(srcOf(k, P), 20000); while (m.step()); return m; };
  function sweep() { const { sv, sr } = PRG[pk], P = PP(), pts = []; for (let v = sr[0]; v <= sr[1]; v += Math.max(1, Math.round((sr[1] - sr[0]) / 40))) pts.push([v, runAll(pk, { ...P, [sv]: v }).n]); X.chartCfg({ x: sv + " (оролтын утга)" }); X.plotSet(0, pts); swept = true; X.step(4); X.note(`${sv} = ${sr[0]}…${sr[1]}: гүйцэтгэсэн мөр ${pts[0][1]} → ${pts[pts.length - 1][1]}`); }

  D.draw = (c, W, H) => {
    chrome(c, W, H, "main.py — Python мөр мөрөөр", I.done ? (I.err ? "алдаа" : "дууссан") : `мөр ${I.line + 1}`);
    pnl(c, 12, 44, 606, 574); const lh = Math.min(36, 548 / Math.max(lines.length, 8)), fs = Math.min(20, lh * 0.6), el = I.err ? I.errLine : -2;
    lines.forEach((l, i) => { const y = 62 + i * lh + lh / 2;
      if (i === I.line && !I.done) { c.fillStyle = "rgba(250,204,21,.2)"; c.fillRect(14, y - lh / 2, 602, lh); c.fillStyle = "#facc15"; c.beginPath(); c.moveTo(18, y - 7); c.lineTo(30, y); c.lineTo(18, y + 7); c.fill(); }
      if (i === el) { c.fillStyle = "rgba(239,68,68,.28)"; c.fillRect(14, y - lh / 2, 602, lh); }
      tx(c, i + 1, 58, y, { s: fs * 0.85, m: true, a: "right", c: "#475569" }); segs(c, colored[i], 72, y, fs); });
    pnl(c, 630, 44, 382, 330, "Хувьсагчид", I.stack.length > 1 ? "функц: " + I.stack[I.stack.length - 1].name + "()" : "глобал");
    const vs = varList(); vs.slice(0, 9).forEach((v, i) => { const y = 92 + i * 31, t = pyType(v.v); if (I.changed.has(v.key) || (Array.isArray(v.v) && I.mut.has(v.v))) { c.fillStyle = "rgba(250,204,21,.16)"; c.fillRect(636, y - 15, 370, 30); }
      c.fillStyle = v.fr ? "#7c3aed" : TC[t] || "#475569"; c.fillRect(640, y - 11, 6, 22); tx(c, v.name, 654, y, { s: 18, w: 700, m: true, c: v.fr ? "#d8b4fe" : "#93c5fd" }); tx(c, t, 772, y, { s: 14, c: "#64748b" }); clipTx(c, pyRepr(v.v), 824, y, 180, { s: 18, w: 700, m: true, c: "#fde68a" }); });
    if (!vs.length) tx(c, "хараахан хувьсагч үүсээгүй", 648, 96, { s: 15, c: "#64748b" });
    pnl(c, 630, 384, 382, 234, "Консол (гаралт)", `гүйцэтгэсэн мөр: ${I.n}`);
    const out = I.out.slice(I.err ? -4 : -6); out.forEach((l, i) => clipTx(c, l, 644, 428 + i * 29, 360, { s: 17, m: true, c: "#e2e8f0" }));
    if (I.err) wrapTx(c, I.err, 644, 428 + out.length * 29, 356, 22, { s: 15, m: true, c: "#fca5a5", w: 700 }, 3);
  };
  return {
    title: "Python: программыг мөр мөрөөр гүйцэтгэж хувьсагчийн утгыг мөшгих",
    goal: "Python программыг интерпретатор хэрхэн мөр мөрөөр гүйцэтгэдгийг ажиглах: хувьсагч санах ойд үүсэж утга нь өөрчлөгдөх, нөхцөлийн аль салаа биелэх, давталт хэдэн удаа эргэх, функц дуудагдаж буцахыг мөшгин, гүйцэтгэсэн мөрийн тоо оролтоос хэрхэн хамаарахыг хэмжих.",
    kit: ["Компьютер: кодын засварлагч, хувьсагчийн цонх, консол", "Python-ы жижиг интерпретатор (int, float, str, bool, list; if/elif/else, for, while, def)", "Санах ойн загвар — хувьсагч бүрт хайрцаг, жагсаалтад эгнээ хайрцаг"],
    theory: "<p><b>Хувьсагч</b> — санах ой дахь утгын нэр. <code>x = 5</code> нь «5 утгыг x нэртэй хайрцагт хий» гэсэн үг; <code>x = x + 1</code> — хуучин утгаас шинийг тооцож буцааж хийнэ.</p><p><b>Төрөл:</b> int (бүхэл), float (бутархай), str (тэмдэгт мөр), bool (True/False), list (жагсаалт, индекс 0-ээс). <code>/</code> — үргэлж float; <code>//</code> — бүхэл ноогдвор; <code>%</code> — үлдэгдэл.</p><p><b>Удирдах бүтэц.</b> <code>if/elif/else</code> — эхний үнэн нөхцөлийн салаа л биелнэ. <code>for i in range(a, b)</code> — i = a … b−1. <code>while</code> — нөхцөл үнэн байх зуур давтана. Догол мөр (4 зай) блокийг заана.</p><p><b>Функц.</b> <code>def</code> тодорхойлно; дуудахад өөрийн локал хувьсагчтай шинэ хүрээ үүсэж, <code>return</code>-оор утга буцаана.</p><p>Гүйцэтгэсэн мөрийн тоо: нэг давталт — n-тэй пропорциональ, давхар давталт — n²-тай.</p>",
    steps: ["Программ ба оролтын утгуудаа сонгоно", "«Алхам» дарахын өмнө шар мөр юу хийхийг, аль хувьсагч хэрхэн өөрчлөгдөхийг таана", "Нөхцөл, давталтын мөр дээр дараагийн мөр аль нь болохыг таамаглана", "«Ажиллуулах» — төгсгөл хүртэл гүйцэтгэж консолын гаралтыг шалгана", "«Оролтоор харьцуулах» — гүйцэтгэсэн мөрийн тоо оролтоос хамаарах графикийг байгуулна", "Өөр утгаар давтаж «Бүртгэх»"],
    params: [
      { k: "prog", n: "Программ", opts: Object.entries(PRG).map(([k, p]) => [k, p.n]), v: "loop" },
      { k: "n", n: "n", min: 1, max: 12, step: 1, v: 5 },
      { k: "a", n: "a", min: 1, max: 100, step: 1, v: 17 },
      { k: "b", n: "b", min: 1, max: 100, step: 1, v: 5 },
      { k: "speed", n: "Хурд", u: "мөр/с", min: 1, max: 20, step: 1, v: 5 },
    ],
    actions: [{ k: "step", n: "Алхам", pri: true, icon: "plus" }, { k: "run", n: "Ажиллуулах", icon: "play" }, { k: "sweep", n: "Оролтоор харьцуулах", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "n (оролтын утга)", y: "Гүйцэтгэсэн мөр", type: "both", series: [{ n: "Оролтоос хамаарал" }, { n: "Одоогийн", c: "#e11d48" }] },
    cols: ["Программ", "n", "a", "b", "Гүйцэтгэсэн мөр", "Гаралт (сүүлчийн мөр)"],
    view: { pos: [0.2, 9.6, 17.8], target: [0.2, 1.3, 0] },
    reset() { X.plotClear(); swept = false; init(); X.step(0); },
    onParam(k) { if (k === "speed") return; if (k === "prog") { X.plotClear(); swept = false; } init(); if (swept) sweep(); X.step(0); },
    onAction(k) {
      if (k === "step") { if (I.done) init(); else { run = false; X.act("run", { on: false, n: "Ажиллуулах", icon: "play" }); step(); } X.step(1); if (/^\s*(if|elif|for|while)/.test(lines[I.line] || "")) X.step(2); }
      else if (k === "run") { if (I.done) init(); run = !run; acc = 0; X.act("run", { on: run, n: run ? "Зогсоох" : "Ажиллуулах", icon: run ? "pause" : "play" }); }
      else if (k === "sweep") sweep();
      else if (k === "rec") { const P = PP(), m = I.done ? I : runAll(pk, P); X.row([PRG[pk].n, P.n, P.a, P.b, m.n, m.err || m.out[m.out.length - 1] || "—"]); X.step(5); }
    },
    tick(dt) {
      if (run) { acc += dt * +X.p.speed; let g = 0; while (acc >= 1 && run && g++ < 8) { acc -= 1; step(); } }
      for (const s of slots) if (s.p > 0) { s.p = Math.max(0, s.p - dt * 1.8); s.m.emissiveIntensity = s.p * 0.5; s.g.scale.setScalar(1 + 0.1 * Math.sin(s.p * Math.PI)); }
      for (const s of cells) if (s.p > 0) { s.p = Math.max(0, s.p - dt * 1.8); s.m.emissiveIntensity = s.p * 0.5; s.g.scale.setScalar(1 + 0.1 * Math.sin(s.p * Math.PI)); }
    },
    read: () => [["Мөр", I.done ? "—" : I.line + 1], ["Гүйцэтгэсэн", I.n, "мөр"], ["Хувьсагч", varList().length], ["Төлөв", I.err ? "алдаа" : I.done ? "дууссан" : run ? "ажиллаж байна" : "зогссон"]],
    busy: () => run,
    snap: () => ({ n: I.n }),
    load(s) { if (!s) return; const n = s.n | 0; if (n < I.n) init(); while (I.n < n && I.step()); syncBoxes(); if (I.done) finish(); D.dirty(); lblG.show(true); },
  };
};

/* ======================= web — HTML, CSS (жижиг задлагч + байршуулагч) ======================= */
function parseHTML(src) {
  const root = { tag: "body", cls: "", kids: [], attr: {} }, st = [root], re = /<(\/?)([a-z0-9]+)([^>]*)>|([^<]+)/g; let m;
  while ((m = re.exec(src))) {
    if (m[4] != null) { const t = m[4].replace(/\s+/g, " ").trim(); if (t) st[st.length - 1].kids.push({ text: t }); continue; }
    if (m[1]) { if (st.length > 1) st.pop(); continue; }
    const el = { tag: m[2], kids: [], attr: {} }; m[3].replace(/([a-z-]+)="([^"]*)"/g, (_, k, v) => (el.attr[k] = v)); el.cls = el.attr.class || ""; st[st.length - 1].kids.push(el); if (m[2] !== "img" && m[2] !== "br") st.push(el);
  }
  return root;
}
function parseCSS(src) {
  const rules = [], decl = (s) => { const d = {}; s.split(";").forEach((p) => { const i = p.indexOf(":"); if (i > 0) d[p.slice(0, i).trim()] = p.slice(i + 1).trim(); }); return d; };
  const re = /@media\s*\(max-width:\s*(\d+)px\)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}|([^{}@]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(src))) { if (m[1] != null) { const inner = /([^{}]+)\{([^{}]*)\}/g; let q; while ((q = inner.exec(m[2]))) rules.push({ sel: q[1].trim(), d: decl(q[2]), max: +m[1] }); } else rules.push({ sel: m[3].trim(), d: decl(m[4]), max: null }); }
  return rules;
}
const INLINE = new Set(["b", "a", "span", "i"]);
// layoutDoc → {boxes, h, overflow}: блок урсгал, flex мөр/багана, үгээр мөр таслах; c — хэмжих 2D контекст
function layoutDoc(root, rules, vw, c) {
  const boxes = []; let overflow = false;
  const px = (v) => parseFloat(v) || 0, four = (v) => { const a = String(v).split(/\s+/).map(px); return a.length === 1 ? [a[0], a[0], a[0], a[0]] : a.length === 2 ? [a[0], a[1], a[0], a[1]] : [a[0], a[1], a[2] ?? a[0], a[3] ?? a[1]]; };
  function style(el, par) {
    const S = { fs: par.fs, color: par.color, bold: par.bold, align: par.align, m: [0, 0, 0, 0], p: [0, 0, 0, 0], bw: 0, bc: "#000", bg: "", rad: 0, disp: "block", dir: "row", gap: 0, flex: 0, h: 0, ul: false };
    const e = S.fs;
    switch (el.tag) { case "h1": S.fs = Math.round(e * 2); S.bold = true; S.m = [e * 0.3, 0, e * 0.5, 0]; break; case "h2": S.fs = Math.round(e * 1.3); S.bold = true; S.m = [0, 0, e * 0.4, 0]; break; case "p": S.m = [0, 0, e * 0.6, 0]; break;
      case "ul": S.p = [0, 0, 0, 24]; S.m = [e * 0.4, 0, e * 0.6, 0]; break; case "b": S.bold = true; S.disp = "inline"; break; case "a": S.disp = "inline"; S.ul = true; break; case "button": S.disp = "inline-block"; S.bold = true; S.m = [e * 0.4, 0, 0, 0]; break; case "img": S.h = 120; S.bg = "#cbd5e1"; S.m = [0, 0, e * 0.6, 0]; break; }
    const cls = el.cls ? el.cls.split(/\s+/) : [], hit = rules.map((r, i) => ({ r, i, sp: r.sel[0] === "." ? (cls.includes(r.sel.slice(1)) ? 2 : 0) : r.sel === el.tag ? 1 : 0 })).filter((h) => h.sp && (h.r.max == null || vw <= h.r.max)).sort((a, b) => a.sp - b.sp || a.i - b.i);
    for (const { r } of hit) for (const [k, v] of Object.entries(r.d)) switch (k) {
      case "background": S.bg = v; break; case "color": S.color = v; break; case "font-size": S.fs = px(v); break; case "font-weight": S.bold = v === "bold" || px(v) >= 600; break; case "text-align": S.align = v; break;
      case "padding": S.p = four(v); break; case "margin": S.m = four(v); break; case "border-radius": S.rad = px(v); break; case "border": { const a = v.split(/\s+/); S.bw = px(a[0]); S.bc = a[2] || "#000"; break; }
      case "display": S.disp = v; break; case "flex-direction": S.dir = v; break; case "gap": S.gap = px(v); break; case "flex": S.flex = px(v); break; case "height": S.h = px(v); break; }
    return S;
  }
  const font = (S) => `${S.bold ? 700 : 500} ${S.fs}px ${FN}`;
  const inlineOnly = (el) => el.kids.length > 0 && el.kids.every((k) => k.text != null || INLINE.has(k.tag));
  const textOf = (el) => el.kids.map((k) => k.text != null ? k.text : textOf(k)).join(" ");
  function wrap(str, S, w) { c.font = font(S); const out = []; let line = ""; for (const word of str.split(" ")) { const t = line ? line + " " + word : word; if (c.measureText(t).width > w && line) { out.push(line); line = word; } else line = t; if (c.measureText(word).width > w + 0.5) overflow = true; } if (line) out.push(line); return out; }
  const intrinsic = (el, S) => { c.font = font(S); return c.measureText(textOf(el)).width + S.p[1] + S.p[3] + 2 * S.bw; };
  function lay(el, x, y, w, par, fixedW) {
    if (el.text != null) el = { tag: "#text", cls: "", kids: [el], attr: {} };
    const S = el.tag === "#text" ? { ...par, m: [0, 0, 0, 0], p: [0, 0, 0, 0], bw: 0, bg: "", disp: "block", h: 0, ul: false, flex: 0 } : style(el, par), b = { el, S }; boxes.push(b);
    let bw_ = fixedW != null ? fixedW - S.m[1] - S.m[3] : w - S.m[1] - S.m[3]; if ((S.disp === "inline-block" || S.disp === "inline") && fixedW == null) bw_ = Math.min(bw_, intrinsic(el, S) + 1);
    const cx = x + S.m[3] + S.bw + S.p[3], cw = bw_ - 2 * S.bw - S.p[1] - S.p[3], cy = y + S.m[0] + S.bw + S.p[0]; let h = 0;
    if (cw < 8) overflow = true;
    if (el.tag === "img") h = S.h;
    else if (inlineOnly(el)) { b.lines = wrap(textOf(el), S, Math.max(4, cw)); b.lh = S.fs * 1.4; h = b.lines.length * b.lh; }
    else if (S.disp === "flex" && S.dir === "row") { const n = el.kids.length, st = el.kids.map((k) => k.text != null ? null : style(k, S)), free = cw - S.gap * (n - 1); let ox = 0; const anyFlex = st.some((s) => s && s.flex);
      el.kids.forEach((k, i) => { const iw = anyFlex ? free / n : Math.min(free, (k.text != null ? (c.font = font(S), c.measureText(k.text).width) : intrinsic(k, st[i]) + st[i].m[1] + st[i].m[3]) + 1); h = Math.max(h, lay(k, cx + ox, cy, iw, S, iw)); ox += iw + S.gap; }); if (ox - S.gap > cw + 0.5) overflow = true; }
    else el.kids.forEach((k, i) => { h += lay(k, cx, cy + h, cw, S) + (S.disp === "flex" && i < el.kids.length - 1 ? S.gap : 0); });
    if (S.h && el.tag !== "img") h = Math.max(h, S.h);
    Object.assign(b, { x: x + S.m[3], y: y + S.m[0], w: bw_, h: h + 2 * S.bw + S.p[0] + S.p[2], cx, cy, cw, ch: h });
    if (b.x + b.w > vw + 0.5) overflow = true;
    return S.m[0] + b.h + S.m[2];
  }
  const base = { fs: 16, color: "#111827", bold: false, align: "left" }, bs = style(root, base), h = lay(root, 0, 0, vw, base);
  return { boxes, h, overflow, body: bs };
}
function paintDoc(c, L, vw, vh) {
  c.fillStyle = L.body.bg || "#ffffff"; c.fillRect(0, 0, vw, Math.max(vh, L.h));
  for (const b of L.boxes) { const S = b.S, el = b.el;
    if (S.bg && el.tag !== "body") { rr(c, b.x, b.y, b.w, b.h, S.rad); c.fillStyle = S.bg; c.fill(); }
    if (S.bw > 0) { rr(c, b.x + S.bw / 2, b.y + S.bw / 2, b.w - S.bw, b.h - S.bw, Math.max(0, S.rad - S.bw / 2)); c.strokeStyle = S.bc; c.lineWidth = S.bw; c.stroke(); }
    if (el.tag === "img") { c.save(); rr(c, b.x, b.y, b.w, b.h, S.rad); c.clip(); c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 2; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + b.w, b.y + b.h); c.moveTo(b.x + b.w, b.y); c.lineTo(b.x, b.y + b.h); c.stroke(); c.restore(); tx(c, "🖼 " + (el.attr.alt || "img"), b.x + b.w / 2, b.y + b.h / 2, { s: 15, a: "center", c: "#334155", w: 700 }); }
    if (b.lines) { c.font = `${S.bold ? 700 : 500} ${S.fs}px ${FN}`; c.fillStyle = S.color; c.textBaseline = "middle"; c.textAlign = S.align === "center" ? "center" : "left"; b.lines.forEach((l, i) => { const x = S.align === "center" ? b.cx + b.cw / 2 : b.cx, y = b.cy + (i + 0.5) * b.lh; c.fillText(l, x, y); if (S.ul) c.fillRect(x, y + S.fs * 0.55, c.measureText(l).width, 1.2); });
      if (el.tag === "li") { c.beginPath(); c.arc(b.cx - 12, b.cy + b.lh / 2, S.fs * 0.17, 0, TAU); c.fill(); } }
  }
}
const lum = (hex) => { const n = parseInt(hex.slice(1), 16), f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(n >> 16 & 255) + 0.7152 * f(n >> 8 & 255) + 0.0722 * f(n & 255); };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

M.web = (X, D) => {
  const T = X.T, { bx } = prim(X);
  const THEME = { light: { n: "Цайвар цэнхэр", bg: "#f8fafc", fg: "#0f172a", acc: "#2563eb", card: "#ffffff", img: "#bfdbfe" }, dark: { n: "Харанхуй", bg: "#0f172a", fg: "#e2e8f0", acc: "#0ea5e9", card: "#1e293b", img: "#334155" }, forest: { n: "Ногоон", bg: "#f0fdf4", fg: "#14532d", acc: "#15803d", card: "#ffffff", img: "#bbf7d0" }, sunset: { n: "Улбар шар", bg: "#fff7ed", fg: "#7c2d12", acc: "#c2410c", card: "#ffffff", img: "#fed7aa" }, pale: { n: "Бүдэг саарал (муу жишээ)", bg: "#f8fafc", fg: "#cbd5e1", acc: "#93c5fd", card: "#ffffff", img: "#e2e8f0" } };
  const TASK = { free: "Чөлөөт туршилт", stack: "Утсан дээр картуудыг босоо, компьютер дээр хэвтээ жагсаа", read: "Уншигдахуйц болго: үсэг ≥ 16px, контраст ≥ 4.5:1", round: "Карт, товчийг дугуй булантай (≥ 12px), хүрээтэй (≥ 2px) болго", fit: "Утсан дээр агуулга багтсан байх (халилтгүй), padding ≥ 12px" };
  const PP = () => ({ theme: X.p.theme, fs: +X.p.fs, dir: X.p.dir, pad: +X.p.pad, mar: +X.p.mar, bor: +X.p.bor, rad: +X.p.rad, img: !!X.p.img, list: !!X.p.list, mq: !!X.p.mq, vw: +X.p.vw });
  function htmlLines(P) { const L = ['<nav class="nav">', "  <b>10А анги</b>", "  <a>Нүүр</a> <a>Мэдээ</a> <a>Холбоо</a>", "</nav>", '<main class="page">', "  <h1>Манай ангийн хуудас</h1>", "  <p>Тавтай морил! Энд ангийн мэдээ, хуваарь, зураг байна.</p>"];
    if (P.img) L.push('  <img alt="Ангийн зураг">');
    L.push('  <div class="cards">'); [["Мэдээ", "Баасан гарагт спортын өдөрлөг болно."], ["Хуваарь", "Даваа: математик, физик, англи хэл."], ["Дугуйлан", "Робот, шатар, урлагийн дугуйлан."]].forEach(([h, p]) => L.push('    <div class="card">', `      <h2>${h}</h2>`, `      <p>${p}</p>`, "    </div>")); L.push("  </div>");
    if (P.list) L.push("  <ul>", "    <li>Математикийн олимпиад</li>", "    <li>Номын өдөр</li>", "    <li>Хаврын аялал</li>", "  </ul>");
    L.push("  <button>Бүртгүүлэх</button>", "</main>"); return L; }
  function cssLines(P) { const th = THEME[P.theme], L = [];
    const rule = (sel, decls, ind = 0) => { const I = "  ".repeat(ind); L.push({ s: I + sel + " {", k: "sel" }); let cur = "", keys = []; const flush = () => { if (cur) L.push({ s: I + "  " + cur, k: "decl", keys }); cur = ""; keys = []; };
      decls.forEach(([p, v, key]) => { const d = `${p}: ${v};`; if (cur && (cur + " " + d).length > 40) flush(); cur = cur ? cur + " " + d : d; if (key) keys.push(key); }); flush(); L.push({ s: I + "}", k: "close" }); };
    rule("body", [["background", th.bg, "theme"], ["color", th.fg, "theme"], ["font-size", P.fs + "px", "fs"]]);
    rule(".nav", [["display", "flex"], ["gap", "16px"], ["background", th.acc, "theme"], ["color", "#ffffff"], ["padding", "12px"]]);
    rule(".page", [["padding", P.pad + "px", "pad"]]); L.push({ s: `h1 { color: ${th.acc}; }`, k: "one", keys: ["theme"] });
    rule("img", [["height", "110px"], ["border-radius", P.rad + "px", "rad"], ["background", th.img, "theme"]]);
    rule(".cards", [["display", "flex"], ["flex-direction", P.dir, "dir"], ["gap", P.mar + "px", "mar"]]);
    rule(".card", [["flex", "1"], ["background", th.card, "theme"], ["padding", P.pad + "px", "pad"], ["margin", P.mar + "px", "mar"], ["border", `${P.bor}px solid ${th.acc}`, "bor"], ["border-radius", P.rad + "px", "rad"]]);
    rule("button", [["background", th.acc, "theme"], ["color", "#ffffff"], ["padding", "10px 18px"], ["border-radius", P.rad + "px", "rad"]]);
    if (P.mq) { L.push({ s: "@media (max-width: 600px) {", k: "media", keys: ["mq"] }); rule(".cards", [["flex-direction", "column", "mq"]], 1); L.push({ s: "}", k: "close" }); }
    return L; }
  const htmlColor = (l) => l.split(/(<\/?[a-z0-9]+|>|[a-z-]+=|"[^"]*")/).filter(Boolean).map((s) => [s, s[0] === "<" || s === ">" ? "#7dd3fc" : s[0] === '"' ? "#86efac" : /=$/.test(s) ? "#c4b5fd" : "#e2e8f0"]);
  const cssColor = (o) => { if (o.k === "media") return [[o.s, "#c084fc"]]; if (o.k === "close") return [[o.s, "#94a3b8"]]; if (o.k === "sel") return [[o.s.replace(" {", ""), "#fde047"], [" {", "#94a3b8"]]; if (o.k === "one") { const m = o.s.match(/^(\S+) \{ ([a-z-]+): (.*); \}$/); return [[m[1], "#fde047"], [" { ", "#94a3b8"], [m[2], "#7dd3fc"], [": ", "#94a3b8"], [m[3], "#fdba74"], ["; }", "#94a3b8"]]; }
    const out = []; o.s.split(/([a-z-]+: [^;]+;)/).filter(Boolean).forEach((s) => { const m = s.match(/^([a-z-]+): ([^;]+);$/); if (m) out.push([m[1], "#7dd3fc"], [": ", "#94a3b8"], [m[2], "#fdba74"], [";", "#94a3b8"]); else out.push([s, "#e2e8f0"]); }); return out; };

  /* ---- 3D: кодын дэлгэц, утас, box model ---- */
  const mon2 = X.monitor({ w: 5.0, h: 3.1 }); X.add(mon2.g, -4.75, 0, -1.5, 0.22);
  const ov2 = X.overlay({ title: "Эх код — HTML, CSS", w: 340, h: Math.round(340 * mon2.H / mon2.W), hidden: true }); X.tag(mon2.g, "Кодын засварлагч — дарж томоор харах", () => { ov2.show(ov2.el.hidden); paintCode(); });
  const ph = new T.Group(), phIn = new T.Group(); phIn.rotation.x = -0.95; phIn.position.y = 0.1; ph.add(phIn);
  phIn.add(X.rbox(1.5, 2.9, 0.1, 0.12, "#0b0d11", { r: 0.3, m: 0.4 })); const phC = canvas(360, 720), phS = planeTex(X, 1.36, 2.72, phC, { basic: true }); phS.position.set(0, 1.45, 0.056); phIn.add(phS);
  ph.add(X.box(1.0, 0.1, 0.5, "#1f2937").translateZ(-0.5), bx(0.9, 0.9, 0.08, "#1f2937", null, 0, 0.45, -1.3)); ph.children[2].rotation.x = 0.5;
  X.add(ph, 3.9, 0, 2.3, -0.12); X.tag(ph, "Гар утас — 360px өргөнтэй дэлгэц дээрх хуудас");
  const bm = new T.Group(); X.add(bm, 6.1, 0, -1.0, -0.2); bm.add(X.rbox(3.3, 0.1, 2.4, 0.04, "#1f2937", { r: 0.6 }), bx(0.08, 2.2, 0.08, "#94a3b8", { m: 0.7 }, 0, 1.2, 0));
  const lay3 = [["margin", "#fb923c", 0.35, 0.45], ["border", "#334155", 0.95, 1], ["padding", "#4ade80", 1.55, 0.9], ["content", "#60a5fa", 2.15, 1]].map(([n, col, y, op]) => { const m = new T.Mesh(new T.BoxGeometry(1, 0.12, 1), ownMat(X, col, { r: 0.5, op })); m.position.y = y; bm.add(m); const lb = X.label(n, m); return { n, m, lb }; });
  X.tag(bm, "Box model — content, padding, border, margin давхаргууд (задалж харуулсан)");

  let P = PP(), html = [], css = [], Lc = null, Lp = null, hi = "", task = null, score = 0, hiT = 0;
  const lc = () => D.c;
  function rebuild() {
    P = PP(); html = htmlLines(P); css = cssLines(P); const root = parseHTML(html.join("\n")), rules = parseCSS(css.map((o) => o.s).join("\n"));
    Lc = layoutDoc(root, rules, P.vw, lc()); Lp = layoutDoc(root, rules, 360, lc());
    const pts = []; for (let w = 320; w <= 1200; w += 40) pts.push([w, Math.round(layoutDoc(root, rules, w, lc()).h)]); X.plotSet(0, pts); X.plotSet(1, [[P.vw, Math.round(Lc.h)]]);
    // box model: .card-ын хэмжээс
    const k = 0.01, cw = 1.3, cd = 0.8, pw = P.pad * k * 2, bw = Math.max(0.02, P.bor * 0.03 * 2), mw = P.mar * k * 2;
    lay3[3].m.scale.set(cw, 1, cd); lay3[2].m.scale.set(cw + pw, 1, cd + pw); lay3[1].m.scale.set(cw + pw + bw, 1, cd + pw + bw); lay3[0].m.scale.set(cw + pw + bw + mw, 1, cd + pw + bw + mw);
    const cb = card(Lc); lay3[3].lb.set(`content ${Math.round(cb.cw)}×${Math.round(cb.ch)}`); lay3[2].lb.set(`padding ${P.pad}px`); lay3[1].lb.set(`border ${P.bor}px`); lay3[0].lb.set(`margin ${P.mar}px`);
    const c = phC.getContext("2d"); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 360, 720); paintDoc(c, Lp, 360, 720); c.restore(); c.fillStyle = "#0b0d11"; c.fillRect(140, 0, 80, 14); phS.refresh();
    paintCode(); D.dirty();
  }
  const card = (L) => L.boxes.find((b) => b.el.cls === "card"), cards = (L) => L.boxes.filter((b) => b.el.cls === "card");
  const cr = () => contrast(THEME[P.theme].fg, THEME[P.theme].bg);
  function paintCode() {
    const c = mon2.ctx, W = mon2.W, H = mon2.H; chrome(c, W, H, "index.html  ·  style.css", "VS Code");
    pnl(c, 8, 42, 612, H - 50); pnl(c, 628, 42, W - 636, H - 50);
    const lh = Math.min(20, (H - 70) / html.length); html.forEach((l, i) => { const y = 58 + i * lh; tx(c, i + 1, 36, y, { s: 11, m: true, a: "right", c: "#475569" }); segs(c, htmlColor(l), 46, y, Math.min(14, lh * 0.72)); });
    const lh2 = Math.min(20, (H - 70) / css.length); css.forEach((o, i) => { const y = 58 + i * lh2; if (hi && o.keys && o.keys.includes(hi)) { c.fillStyle = "rgba(250,204,21,.2)"; c.fillRect(632, y - lh2 / 2, W - 644, lh2); } segs(c, cssColor(o), 642, y, Math.min(13.5, lh2 * 0.8)); });
    mon2.refresh(); if (!ov2.el.hidden) { ov2.ctx.clearRect(0, 0, ov2.W, ov2.H); ov2.ctx.drawImage(mon2.cv, 0, 0, ov2.W, ov2.H); }
  }
  D.draw = (c, W, H) => {
    c.fillStyle = "#1e293b"; c.fillRect(0, 0, W, H); c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, 44);
    ["#ef4444", "#f59e0b", "#22c55e"].forEach((cc, i) => { c.fillStyle = cc; c.beginPath(); c.arc(20 + i * 20, 22, 6, 0, TAU); c.fill(); });
    rr(c, 96, 8, 600, 28, 14); c.fillStyle = "#1e293b"; c.fill(); tx(c, "🔒 surgalt.mn/manai-angi", 112, 22, { s: 15, c: "#cbd5e1" });
    tx(c, `${P.vw} × ${Math.round(Lc.h)} px` + (Lc.overflow ? "  ⚠ халилт" : ""), W - 14, 22, { s: 16, a: "right", m: true, c: Lc.overflow ? "#fca5a5" : "#93c5fd", w: 700 });
    const ah = H - 54, sc = Math.min((W - 20) / P.vw, ah / Math.max(Lc.h, 200), 1.25), w = P.vw * sc, x0 = (W - w) / 2;
    c.save(); c.beginPath(); c.rect(x0, 49, w, ah); c.clip(); c.translate(x0, 49); c.scale(sc, sc); paintDoc(c, Lc, P.vw, ah / sc); c.restore();
    c.strokeStyle = "#475569"; c.lineWidth = 2; c.strokeRect(x0, 49, w, ah);
  };
  function check() {
    const k = X.p.task; if (k === "free") return [true, "Чөлөөт горим — даалгавар сонгоно уу"];
    const root = parseHTML(html.join("\n")), rules = parseCSS(css.map((o) => o.s).join("\n")), a = cards(layoutDoc(root, rules, 360, lc())), b = cards(layoutDoc(root, rules, 960, lc()));
    if (k === "stack") { const col = a.every((q) => Math.abs(q.x - a[0].x) < 1) && a[1].y > a[0].y, row = b.every((q) => Math.abs(q.y - b[0].y) < 1) && b[1].x > b[0].x; return [col && row, col && row ? "Утсан дээр босоо, компьютер дээр хэвтээ — хариу үйлдэлт загвар боллоо" : !col ? "360px дээр картууд босоо жагсаагүй байна (@media дүрэм хэрэгтэй)" : "960px дээр картууд хэвтээ биш байна (flex-direction: row)"]; }
    if (k === "read") { const c = cr(); return [P.fs >= 16 && c >= 4.5, P.fs < 16 ? `Үсэг ${P.fs}px — 16px-ээс бага` : c < 4.5 ? `Контраст ${c.toFixed(1)}:1 — 4.5:1-ээс бага` : `Үсэг ${P.fs}px, контраст ${c.toFixed(1)}:1 — сайн уншигдана`]; }
    if (k === "round") return [P.rad >= 12 && P.bor >= 2, P.rad < 12 ? `border-radius ${P.rad}px < 12px` : P.bor < 2 ? `border ${P.bor}px < 2px` : "Дугуй булан, хүрээ зөв"];
    return [!Lp.overflow && P.pad >= 12, Lp.overflow ? "360px дээр агуулга багтахгүй халиж байна — картуудыг босоо болго эсвэл зайг багасга" : P.pad < 12 ? `padding ${P.pad}px < 12px` : "Утсан дээр бүгд багтсан"];
  }
  return {
    title: "HTML, CSS: хуудасны бүтэц, загвар, box model, хариу үйлдэлт байрлал",
    goal: "HTML элементүүдээр хуудасны бүтцийг, CSS шинж чанаруудаар (өнгө, үсгийн хэмжээ, padding, margin, border, border-radius, flex) загварыг тодорхойлж, хөтөч хэрхэн байршуулан зурдгийг шууд ажиглах; box model-ийг ойлгох, дэлгэцийн өргөнөөс хамаарах (responsive) байрлал хийх.",
    kit: ["Кодын засварлагч (index.html, style.css)", "Хөтөч — жижиг HTML/CSS задлагч ба байршуулагч", "Гар утас (360px), компьютерын дэлгэц", "Box model-ийн задалсан 3D загвар"],
    theory: "<p><b>HTML</b> — бүтэц: <code>&lt;h1&gt;</code> гарчиг, <code>&lt;p&gt;</code> догол мөр, <code>&lt;img&gt;</code> зураг, <code>&lt;ul&gt;&lt;li&gt;</code> жагсаалт, <code>&lt;button&gt;</code> товч, <code>&lt;div&gt;</code> сав. <b>CSS</b> — загвар: <code>сонгогч { шинж: утга; }</code>. Сонгогч нь таг (<code>p</code>) эсвэл анги (<code>.card</code>).</p><p><b>Box model.</b> Элемент бүр хайрцаг: <b>content</b> → <b>padding</b> (дотор зай) → <b>border</b> (хүрээ) → <b>margin</b> (гадна зай). Нийт өргөн = content + 2·padding + 2·border (+ 2·margin эзлэх зай).</p><p><b>Flexbox.</b> <code>display: flex</code> хүүхэд элементүүдээ <code>flex-direction: row</code> — хэвтээ, <code>column</code> — босоо байрлуулна; <code>gap</code> — хоорондын зай; <code>flex: 1</code> — тэнцүү хуваана.</p><p><b>Responsive.</b> <code>@media (max-width: 600px) { … }</code> доторх дүрэм зөвхөн нарийн дэлгэц дээр үйлчилнэ. <b>Контраст</b> (WCAG): текст/дэвсгэрийн харьцаа ≥ 4.5:1 байвал уншихад хялбар.</p>",
    steps: ["Зүүн дэлгэцийн HTML бүтэц ба CSS дүрмийг уншиж, баруун дэлгэцийн хуудастай харьцуулна", "Өнгө, үсгийн хэмжээг өөрчилж аль CSS мөр өөрчлөгдөхийг (шараар тодорно) ажиглана", "padding, margin, border-ийг өөрчилж box model-ийн 3D давхарга ба картын хэмжээг харна", "Байрлалыг row ↔ column болгож, дэлгэцийн өргөнийг 360–1200px-д сольж үзнэ", "@media дүрмийг асааж утсан дээр л картууд босоо болохыг шалгана", "Даалгавар сонгож «Шалгах», үр дүнгээ «Бүртгэх»"],
    params: [
      { k: "task", n: "Даалгавар", opts: Object.entries(TASK), v: "free" },
      { k: "theme", n: "Өнгөний загвар", opts: Object.entries(THEME).map(([k, t]) => [k, t.n]), v: "light" },
      { k: "fs", n: "font-size", u: "px", min: 10, max: 24, step: 1, v: 16 },
      { k: "dir", n: "Картын байрлал (flex-direction)", opts: [["row", "row — хэвтээ"], ["column", "column — босоо"]], v: "row" },
      { k: "pad", n: "padding", u: "px", min: 0, max: 32, step: 2, v: 14 },
      { k: "mar", n: "margin / gap", u: "px", min: 0, max: 32, step: 2, v: 8 },
      { k: "bor", n: "border", u: "px", min: 0, max: 6, step: 1, v: 1 },
      { k: "rad", n: "border-radius", u: "px", min: 0, max: 24, step: 2, v: 6 },
      { k: "vw", n: "Дэлгэцийн өргөн", opts: [[1200, "Том дэлгэц — 1200px"], [960, "Компьютер — 960px"], [600, "Таблет — 600px"], [360, "Гар утас — 360px"]], v: 960 },
      { k: "mq", n: "@media (max-width: 600px) дүрэм", bool: true, v: false },
      { k: "img", n: "Зураг <img> харуулах", bool: true, v: true },
      { k: "list", n: "Жагсаалт <ul> харуулах", bool: true, v: true },
    ],
    actions: [{ k: "check", n: "Шалгах", pri: true, icon: "check" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Дэлгэцийн өргөн, px", y: "Хуудасны өндөр, px", type: "both", series: [{ n: "Өндөр(өргөн)" }, { n: "Одоогийн", c: "#e11d48" }] },
    cols: ["Өргөн, px", "Өндөр, px", "font", "padding", "margin", "border", "radius", "Байрлал", "Контраст", "Даалгавар"],
    view: { pos: [0.3, 7.8, 18.8], target: [0.3, 1.7, -0.2] },
    reset() { task = null; hi = ""; rebuild(); X.result(null); X.step(0); },
    onParam(k) { hi = k; hiT = 3; rebuild(); if (k === "theme" || k === "fs") X.step(1); if (["pad", "mar", "bor"].includes(k)) X.step(2); if (k === "dir" || k === "vw") X.step(3); if (k === "mq") X.step(4); },
    onAction(k) {
      if (k === "check") { const [ok, why] = check(); task = { ok, why }; if (X.p.task !== "free") { X.result(`${ok ? "✅" : "❌"} «${TASK[X.p.task]}»: ${why}.`); if (ok) X.step(5); } X.note(why, !ok); }
      else if (k === "rec") { const [ok, why] = check(); X.row([P.vw, Math.round(Lc.h), P.fs, P.pad, P.mar, P.bor, P.rad, P.dir + (P.mq ? " +@media" : ""), +cr().toFixed(2), X.p.task === "free" ? "—" : ok ? "✓" : "✗ " + why]); X.step(5); }
    },
    tick(dt) { if (hiT > 0) { hiT -= dt; if (hiT <= 0) { hi = ""; paintCode(); } } },
    read: () => { const b = card(Lc); return [["Хуудас", `${P.vw}×${Math.round(Lc.h)}`, "px"], ["Картын content", `${Math.round(b.cw)}×${Math.round(b.ch)}`, "px"], ["Картын нийт өргөн", Math.round(b.w), "px"], ["Контраст", cr().toFixed(1) + ":1"], ["Халилт", Lc.overflow ? "байна" : "үгүй"]]; },
    snap: () => null, load() { rebuild(); },
  };
};

/* ======================= db — өгөгдлийн сангийн асуулга ======================= */
M.db = (X, D) => {
  const T = X.T, { bx } = prim(X);
  const AIM = ["Улаанбаатар", "Дархан-Уул", "Орхон", "Хөвсгөл", "Архангай", "Дорнод", "Ховд"];
  const RAW = "Анар,9,15,88,0|Билгүүн,10,16,74,1|Болор,8,14,93,0|Ганзориг,11,17,61,2|Дөлгөөн,7,13,79,3|Энхжин,12,18,96,0|Жавхлан,9,15,55,4|Золбоо,10,16,82,0|Мишээл,6,12,90,1|Номин,8,14,68,5|Одгэрэл,11,17,77,0|Оюунчимэг,12,18,84,3|Пүрэвдорж,7,13,47,6|Сарнай,6,12,71,0|Тэмүүлэн,9,15,66,2|Төгөлдөр,10,16,91,0|Уянга,8,14,58,4|Хулан,11,17,89,1|Цэлмэг,7,13,73,0|Чинзориг,12,18,64,5|Эрдэнэ,6,11,85,3|Ямаахүү,9,14,70,0|Ариунаа,10,15,95,2|Баясгалан,8,13,52,6|Гэрэлмаа,11,16,80,0|Дашням,7,12,62,1|Мөнхзул,12,17,87,4|Нандин,6,11,76,0|Сүхбат,9,15,43,3|Тунгалаг,10,16,69,5";
  const ROWS = RAW.split("|").map((s, i) => { const [ner, angi, nas, dun, a] = s.split(","); return { id: i + 1, ner, angi: +angi, nas: +nas, dun: +dun, aimag: AIM[+a] }; });
  const FN_ = { ner: "нэр", angi: "анги", nas: "нас", dun: "дүн", aimag: "аймаг" }, OPS = { eq: "=", ne: "<>", gt: ">", ge: ">=", lt: "<", le: "<=" };
  const cmpOp = (op, a, b) => op === "eq" ? a === b : op === "ne" ? a !== b : op === "gt" ? a > b : op === "ge" ? a >= b : op === "lt" ? a < b : a <= b;
  const IDX = {}; ["angi", "nas", "dun", "aimag"].forEach((f) => (IDX[f] = ROWS.map((_, i) => i).sort((a, b) => ROWS[a][f] < ROWS[b][f] ? -1 : ROWS[a][f] > ROWS[b][f] ? 1 : a - b)));
  const Q = () => { const wf = X.p.wf, op = wf === "aimag" && !["eq", "ne"].includes(X.p.op) ? "eq" : X.p.op; return { wf, op, val: wf === "aimag" ? X.p.aim : +X.p.val, ord: X.p.ord, lim: +X.p.lim, agg: X.p.agg, grp: X.p.grp, idx: !!X.p.idx }; };
  function sqlOf(q) {
    const g = q.grp !== "none", a = q.agg !== "none" ? q.agg : g ? "COUNT" : "", sel = a ? (g ? FN_[q.grp] + ", " : "") + (a === "COUNT" ? "COUNT(*)" : `${a}(дүн)`) : "нэр, анги, нас, дүн, аймаг", L = [["SELECT", sel], ["FROM", "сурагчид"]];
    if (q.wf !== "none") L.push(["WHERE", `${FN_[q.wf]} ${OPS[q.op]} ${q.wf === "aimag" ? "'" + q.val + "'" : q.val}`]);
    if (g) L.push(["GROUP BY", FN_[q.grp]]);
    if (q.ord !== "none") { const [f, d] = q.ord.split("-"); L.push(["ORDER BY", (a ? (f === "dun" ? (a === "COUNT" ? "COUNT(*)" : `${a}(дүн)`) : g ? FN_[q.grp] : "1") : FN_[f]) + (d === "d" ? " DESC" : " ASC")]); }
    if (q.lim > 0) L.push(["LIMIT", String(q.lim)]);
    return L;
  }
  // Асуулгыг бодитоор гүйцэтгэнэ → {match[], trace[] (харьцуулсан мөрүүд), scans, head[], out[][], plan}
  function exec(q) {
    let match = [], trace = [], scans = 0, plan = "Бүтэн уншилт (full scan)";
    if (q.wf === "none") { match = ROWS.map((_, i) => i); trace = match.slice(); plan = "Нөхцөлгүй — бүх мөрийг уншина"; }
    else if (q.idx && q.op !== "ne") {
      const ix = IDX[q.wf], key = (k) => ROWS[ix[k]][q.wf], n = ix.length, v = q.val; plan = `Индекс (${FN_[q.wf]}) — хоёртын хайлт`;
      const bound = (strict) => { let lo = 0, hi = n; while (lo < hi) { const mid = (lo + hi) >> 1; scans++; trace.push(ix[mid]); if (strict ? key(mid) <= v : key(mid) < v) lo = mid + 1; else hi = mid; } return lo; };
      let a = 0, b = n; if (q.op === "eq") { a = bound(false); b = a; while (b < n) { scans++; if (key(b) !== v) { trace.push(ix[b]); break; } b++; } } else if (q.op === "gt") a = bound(true); else if (q.op === "ge") a = bound(false); else if (q.op === "lt") b = bound(false); else b = bound(true);
      match = ix.slice(a, b).sort((x, y) => x - y);
    } else { ROWS.forEach((r, i) => { scans++; trace.push(i); if (cmpOp(q.op, r[q.wf], q.val)) match.push(i); }); if (q.idx) plan = "<> нөхцөлд индекс тус болохгүй — бүтэн уншилт"; }
    const g = q.grp !== "none", a = q.agg !== "none" ? q.agg : g ? "COUNT" : "", rows = match.map((i) => ROWS[i]);
    const aggOf = (rs) => { const d = rs.map((r) => r.dun); if (a === "COUNT") return rs.length; if (!d.length) return null; return a === "SUM" ? d.reduce((s, v) => s + v, 0) : a === "AVG" ? +(d.reduce((s, v) => s + v, 0) / d.length).toFixed(2) : a === "MAX" ? Math.max(...d) : Math.min(...d); };
    let head, out, groups = null; const [of, od] = q.ord === "none" ? [null, "a"] : q.ord.split("-"), sgn = od === "d" ? -1 : 1, cmp = (x, y) => (x < y ? -1 : x > y ? 1 : 0) * sgn;
    if (a) { const an = a === "COUNT" ? "COUNT(*)" : `${a}(дүн)`;
      if (g) { const m = new Map(); rows.forEach((r) => { if (!m.has(r[q.grp])) m.set(r[q.grp], []); m.get(r[q.grp]).push(r); }); out = [...m].map(([k, rs]) => [k, aggOf(rs)]); if (of) out.sort((x, y) => of === "dun" ? cmp(x[1], y[1]) : cmp(x[0], y[0])); else out.sort((x, y) => (x[0] < y[0] ? -1 : 1)); head = [FN_[q.grp], an]; groups = new Map(out.map((o, i) => [o[0], i])); }
      else { head = [an]; out = [[aggOf(rows) ?? "NULL"]]; } }
    else { if (of) rows.sort((x, y) => cmp(x[of], y[of])); head = ["нэр", "анги", "нас", "дүн", "аймаг"]; out = rows.map((r) => [r.ner, r.angi, r.nas, r.dun, r.aimag]); }
    if (q.lim > 0) out = out.slice(0, q.lim);
    return { match, trace, scans: q.wf === "none" ? 0 : scans, read: q.wf === "none" ? ROWS.length : (q.idx && q.op !== "ne" ? match.length : ROWS.length), head, out, plan, groups, a };
  }
  /* ---- 3D: серверийн шүүгээ, бичлэгийн картууд ---- */
  const rack = new T.Group(); X.add(rack, 6.5, 0, -1.7, -0.25); rack.add(X.rbox(1.9, 5.2, 1.7, 0.06, "#1f2937", { r: 0.4, m: 0.4 }));
  const rleds = []; for (let i = 0; i < 9; i++) { rack.add(bx(1.6, 0.42, 0.05, i % 3 === 2 ? "#0f172a" : "#374151", { m: 0.5, r: 0.4 }, 0, 0.5 + i * 0.52, 0.86)); for (let k = 0; k < 3; k++) { const l = new T.Mesh(new T.SphereGeometry(0.035, 8, 6), ledMat(X, k ? "#22c55e" : "#38bdf8", 0.4)); l.position.set(-0.62 + k * 0.13, 0.5 + i * 0.52, 0.895); rack.add(l); rleds.push(l); } for (let k = 0; k < 6; k++) rack.add(bx(0.11, 0.26, 0.02, "#111827", null, -0.1 + k * 0.15, 0.5 + i * 0.52, 0.89)); }
  X.tag(rack, "Өгөгдлийн сангийн сервер — «сурагчид» хүснэгтийг хадгална"); X.label("DB сервер", [6.5, 5.5, -1.7]);
  const tray = X.rbox(7.4, 0.12, 3.5, 0.05, "#334155", { r: 0.6 }); X.add(tray, 2.3, 0, 1.2);
  const cM = { idle: X.mat("#f1f5f9", { r: 0.7 }), scan: X.mat("#fbbf24", { r: 0.5, e: "#f59e0b", ei: 0.9 }), hit: X.mat("#4ade80", { r: 0.5, e: "#22c55e", ei: 0.7 }), read: X.mat("#93c5fd", { r: 0.6 }), grp: PALC.map((c) => X.mat(c, { r: 0.5, e: c, ei: 0.45 })) };
  const cards = ROWS.map((r, i) => { const g = new T.Group(), m = new T.Mesh(new T.BoxGeometry(0.56, 0.72, 0.045), cM.idle); m.position.y = 0.36; g.add(m); const t = X.text(String(r.id), { w: 0.3, size: 40, color: "#334155" }); t.position.set(0, 0.52, 0.026); g.add(t); g.rotation.x = -0.28; X.add(g, -0.75 + (i % 10) * 0.68, 0.12, 0.05 + Math.floor(i / 10) * 1.05); X.tag(g, `№${r.id} ${r.ner} · ${r.angi}-р анги · ${r.nas} нас · дүн ${r.dun} · ${r.aimag}`); return { g, m, y: 0, ty: 0 }; });
  const head = new T.Mesh(new T.ConeGeometry(0.13, 0.3, 14), ledMat(X, "#f43f5e", 1.4)); head.rotation.x = Math.PI; head.visible = false; X.g.add(head);
  X.label("Бичлэгүүд (30 мөр)", [2.3, 0.35, 3.2]);

  let R = null, sql = [], play = null, hist = 0, seen = new Set(), cmpDone = false;
  function mark(done) { cards.forEach((c, i) => { const hit = R.match.includes(i); c.ty = done && hit ? 0.42 : 0; c.m.material = !done ? (seen.has(i) ? cM.scan : cM.idle) : hit ? (R.groups ? cM.grp[(R.groups.get(ROWS[i][Q().grp]) ?? 9) % 10] : cM.hit) : seen.has(i) ? cM.read : cM.idle; }); }
  function plan() { const q = Q(); sql = sqlOf(q); R = exec(q); play = null; seen = new Set(); head.visible = false; mark(false); cards.forEach((c) => (c.ty = 0)); D.dirty(); }
  function run(instant) {
    plan(); const q = Q(); X.step(2);
    play = { i: 0, acc: 0, done: false }; if (instant) { R.trace.forEach((i) => seen.add(i)); play.i = R.trace.length; }
  }
  function finish() {
    play.done = true; head.visible = false; mark(true); const q = Q(); hist++;
    if (R.groups && R.out.length) { X.plotClear(); X.chartCfg({ x: FN_[q.grp], y: R.head[1], logy: false }); X.bars(R.out.map((o, i) => [String(o[0]), o[1], PALC[i % 10]])); cmpDone = false; }
    X.result(`<code>${sql.map((l) => l.join(" ")).join(" ")}</code> → <b>${R.out.length}</b> мөр буцаав (нөхцөлд тохирсон ${R.match.length}/30). ${R.plan}: <b>${R.scans}</b> харьцуулалт.` + (q.idx && q.wf !== "none" && q.op !== "ne" ? ` Индексгүй бол 30 харьцуулалт хэрэгтэй байсан.` : ""));
    D.dirty();
  }
  // Индексийн үр ашиг: N мөртэй хүснэгтэд = нөхцөлөөр хайх харьцуулалтын тоог бодитоор хэмжинэ
  function compare() {
    const full = [], bin = [], r = rng(4242);
    for (let e = 1; e <= 6; e++) { const N = 10 ** e, keys = new Int32Array(N); for (let i = 0; i < N; i++) keys[i] = i * 2; let sb = 0, sf = 0; const K = 20;
      for (let t = 0; t < K; t++) { const v = Math.floor(r() * N) * 2; let lo = 0, hi = N; while (lo < hi) { const mid = (lo + hi) >> 1; sb++; if (keys[mid] < v) lo = mid + 1; else hi = mid; } sb++; if (e <= 5 || t < 3) { let c = 0; for (let i = 0; i < N; i++) { c++; if (keys[i] === v) { /* давхардалгүй гэдгийг мэдэхгүй тул төгсгөл хүртэл */ } } sf += c; } else sf += N; }
      full.push([e, sf / K]); bin.push([e, +(sb / K).toFixed(1)]); }
    X.plotClear(); X.chartCfg({ x: "Хүснэгтийн хэмжээ, log₁₀(мөр)", y: "Харьцуулалтын тоо", logy: true }); X.plotSet(0, full); X.plotSet(1, bin); cmpDone = true; X.step(4);
    X.note(`1 сая мөр: бүтэн уншилт ${big(full[5][1])}, индекс ${bin[5][1]} харьцуулалт`);
    X.result(`Индексийн үр ашиг: 1 000 000 мөртэй хүснэгтээс нэг утга хайхад бүтэн уншилт <b>${big(full[5][1])}</b>, эрэмбэлэгдсэн индекс дээрх хоёртын хайлт ердөө <b>${bin[5][1]}</b> харьцуулалт (≈ log₂N) хийнэ.`);
  }
  D.draw = (c, W, H) => {
    chrome(c, W, H, "SQL консол — сургууль.db", R.plan);
    pnl(c, 12, 42, W - 24, 104); let x = 28, y = 68; sql.forEach(([k, v], i) => { if (i === 2 || i === 4) { x = 28; y += 30; } x = segs(c, [[k + " ", "#c084fc"], [v + "   ", k === "FROM" ? "#fde047" : "#e2e8f0"]], x, y, 20); }); tx(c, ";", x - 22, y, { s: 20, m: true, c: "#94a3b8" });
    pnl(c, 12, 154, 520, H - 164, "сурагчид", "30 мөр · 5 багана"); const cx = [26, 62, 210, 268, 322, 380], hd = ["№", "нэр", "анги", "нас", "дүн", "аймаг"], rh = (H - 220) / 30;
    hd.forEach((h, i) => tx(c, h, cx[i], 190, { s: 14, w: 800, c: "#93c5fd" })); const done = play && play.done;
    ROWS.forEach((r, i) => { const yy = 204 + i * rh + rh / 2, hit = done && R.match.includes(i), cur = play && !play.done && R.trace[play.i - 1] === i; if (hit || cur || seen.has(i)) { c.fillStyle = cur ? "rgba(251,191,36,.5)" : hit ? "rgba(34,197,94,.3)" : "rgba(148,163,184,.13)"; c.fillRect(18, yy - rh / 2, 508, rh); }
      [r.id, r.ner, r.angi, r.nas, r.dun, r.aimag].forEach((v, k) => tx(c, v, cx[k], yy, { s: Math.min(14, rh * 0.86), c: hit ? "#bbf7d0" : "#cbd5e1", m: k !== 1 && k !== 5 })); });
    pnl(c, 544, 154, W - 556, H - 164, "Үр дүн", done ? `${R.out.length} мөр · ${R.scans} харьцуулалт` : play ? "гүйцэтгэж байна…" : "«Асуулга ажиллуулах» дарна уу");
    if (done) { const n = R.head.length, cw = (W - 590) / n, rh2 = Math.min(26, (H - 250) / Math.max(1, R.out.length)); R.head.forEach((h, i) => tx(c, h, 560 + i * cw, 192, { s: 15, w: 800, c: "#fde047" }));
      R.out.forEach((o, j) => { if (j % 2) { c.fillStyle = "rgba(148,163,184,.07)"; c.fillRect(550, 206 + j * rh2, W - 568, rh2); } if (R.groups) { c.fillStyle = PALC[j % 10]; c.fillRect(550, 208 + j * rh2, 5, rh2 - 4); } o.forEach((v, i) => clipTx(c, v, 560 + i * cw, 206 + j * rh2 + rh2 / 2, cw - 8, { s: Math.min(16, rh2 * 0.72), c: "#e2e8f0", m: typeof v === "number" })); });
      if (!R.out.length) tx(c, "(хоосон үр дүн)", 560, 230, { s: 16, c: "#64748b" }); }
    else tx(c, `Төлөвлөгөө: ${R.plan}`, 560, 196, { s: 15, c: "#94a3b8" });
  };
  return {
    title: "Өгөгдлийн сангийн асуулга: SELECT, WHERE, ORDER BY, GROUP BY, индекс",
    goal: "«сурагчид» хүснэгтээс WHERE нөхцөлөөр шүүх, ORDER BY-аар эрэмбэлэх, LIMIT-ээр хязгаарлах, COUNT/AVG/MAX/MIN/SUM-ыг GROUP BY-тай хэрэглэх SQL асуулга зохиож үр дүнг урьдчилан таах; индекс ашигласан хоёртын хайлт бүтэн уншилтаас хэд дахин хурдныг хэмжих.",
    kit: ["Өгөгдлийн сангийн сервер", "«сурагчид» хүснэгт: 30 бичлэг (нэр, анги, нас, дүн, аймаг)", "Бичлэгийн картууд — уншсан нь шар, тохирсон нь ногоон болж өргөгдөнө", "SQL консол"],
    theory: "<p><b>Хүснэгт</b> = мөр (бичлэг) × багана (талбар). Асуулгын ерөнхий хэлбэр:</p><p><code>SELECT баганууд FROM хүснэгт WHERE нөхцөл GROUP BY талбар ORDER BY талбар [DESC] LIMIT n;</code></p><p><b>Гүйцэтгэх дараалал:</b> FROM → WHERE (мөр шүүнэ) → GROUP BY (бүлэглэнэ) → нэгтгэх функц (COUNT, AVG, SUM, MAX, MIN) → ORDER BY → LIMIT.</p><p><b>Индекс</b> — талбарын утгаар эрэмбэлсэн туслах бүтэц. Индексгүй бол мөр бүрийг шалгана: N харьцуулалт. Индекстэй бол <b>хоёртын хайлт</b>: ≈ log₂N харьцуулалт (1 сая мөрт ≈ 20). <code>&lt;&gt;</code> (тэнцүү биш) нөхцөлд индекс бараг тус болохгүй.</p>",
    steps: ["Хүснэгтийг ажиглаж талбаруудын утгын төрлийг тогтооно", "WHERE талбар, оператор, утгаа сонгож хэдэн мөр гарахыг таамаглана", "«Асуулга ажиллуулах» — уншигдсан ба тохирсон бичлэг, үр дүнг шалгана", "ORDER BY, LIMIT, нэгтгэх функц, GROUP BY нэмж үр дүн хэрхэн өөрчлөгдөхийг харна", "Индексийг асааж харьцуулалтын тоог жишнэ; «Индексийг харьцуулах» графикийг байгуулна", "Асуулга бүрээ «Бүртгэх»"],
    params: [
      { k: "wf", n: "WHERE талбар", opts: [["none", "— (нөхцөлгүй)"], ["angi", "анги"], ["nas", "нас"], ["dun", "дүн"], ["aimag", "аймаг"]], v: "dun" },
      { k: "op", n: "Оператор", opts: [["eq", "= тэнцүү"], ["ne", "<> тэнцүү биш"], ["gt", "> их"], ["ge", ">= их буюу тэнцүү"], ["lt", "< бага"], ["le", "<= бага буюу тэнцүү"]], v: "ge" },
      { k: "val", n: "Утга (тоо)", min: 0, max: 100, step: 1, v: 80 },
      { k: "aim", n: "Утга (аймаг)", opts: AIM.map((a) => [a, a]), v: AIM[0] },
      { k: "agg", n: "Нэгтгэх функц", opts: [["none", "— (мөрүүдийг харуулах)"], ["COUNT", "COUNT(*) — тоо"], ["AVG", "AVG(дүн) — дундаж"], ["MAX", "MAX(дүн)"], ["MIN", "MIN(дүн)"], ["SUM", "SUM(дүн)"]], v: "none" },
      { k: "grp", n: "GROUP BY", opts: [["none", "—"], ["angi", "анги"], ["aimag", "аймаг"]], v: "none" },
      { k: "ord", n: "ORDER BY", opts: [["none", "—"], ["ner-a", "нэр ↑"], ["nas-a", "нас ↑"], ["dun-a", "дүн ↑"], ["dun-d", "дүн ↓ (DESC)"]], v: "dun-d" },
      { k: "lim", n: "LIMIT (0 — хязгааргүй)", min: 0, max: 30, step: 1, v: 0 },
      { k: "idx", n: "WHERE талбарын индекс ашиглах", bool: true, v: false },
    ],
    actions: [{ k: "run", n: "Асуулга ажиллуулах", pri: true, icon: "play" }, { k: "cmp", n: "Индексийг харьцуулах", icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Хүснэгтийн хэмжээ, log₁₀(мөр)", y: "Харьцуулалтын тоо", type: "both", logy: true, series: [{ n: "Бүтэн уншилт" }, { n: "Индекс (хоёртын хайлт)", c: "#16a34a" }] },
    cols: ["SQL", "Буцаасан мөр", "Тохирсон", "Харьцуулалт", "Төлөвлөгөө"],
    view: { pos: [0.3, 9.4, 18.0], target: [0.3, 1.4, 0] },
    reset() { hist = 0; cmpDone = false; X.plotClear(); plan(); X.result(null); X.step(0); },
    onParam(k) { plan(); X.step(1); if (["agg", "grp", "ord", "lim"].includes(k)) X.step(3); },
    onAction(k) {
      if (k === "run") run(false);
      else if (k === "cmp") compare();
      else if (k === "rec") { if (!play || !play.done) { run(true); finish(); } X.row([sql.map((l) => l.join(" ")).join(" "), R.out.length, R.match.length, R.scans, R.plan]); X.step(5); }
    },
    tick(dt, t) {
      rleds.forEach((l, i) => (l.material.emissiveIntensity = play && !play.done ? (Math.sin(t * 30 + i * 2.1) > 0 ? 2.2 : 0.2) : Math.sin(t * 1.7 + i * 1.3) > 0.9 ? 1.6 : 0.35));
      for (const c of cards) if (c.y !== c.ty) { c.y = toward(c.y, c.ty, dt * 1.6); c.g.position.y = 0.12 + c.y; }
      if (!play || play.done) return;
      play.acc += dt * Math.max(14, R.trace.length / 2.2); let ch = false;
      while (play.acc >= 1 && play.i < R.trace.length) { play.acc -= 1; const i = R.trace[play.i++]; seen.add(i); cards[i].m.material = cM.scan; ch = true; const p = cards[i].g.position; head.visible = true; head.position.set(p.x, 1.25, p.z - 0.15); }
      if (ch) D.dirty();
      if (play.i >= R.trace.length) finish();
    },
    read: () => { const d = play && play.done; return [["Тохирсон мөр", d ? R.match.length : "—", d ? "/30" : ""], ["Буцаасан", d ? R.out.length : "—"], ["Харьцуулалт", d ? R.scans : play ? play.i : "—"], ["Төлөвлөгөө", Q().idx && Q().wf !== "none" && Q().op !== "ne" ? "индекс" : "бүтэн уншилт"]]; },
    busy: () => !!play && !play.done,
    snap: () => ({ d: play && play.done ? 1 : 0 }),
    load(s) { if (s && s.d && !(play && play.done)) { run(true); finish(); } D.dirty(); },
  };
};

/* ======================= net — сүлжээний пакет (ARP, свич, чиглүүлэгч, TTL) ======================= */
M.net = (X, D) => {
  const T = X.T, { bx, cy } = prim(X);
  const ip2n = (s) => s.split(".").reduce((a, b) => a * 256 + +b, 0), same = (a, b, pre) => Math.floor(ip2n(a) / 2 ** (32 - pre)) === Math.floor(ip2n(b) / 2 ** (32 - pre));
  const ACFG = { ok: { n: "192.168.1.10 /24 · гарц 192.168.1.1 (зөв)", ip: "192.168.1.10", pre: 24, gw: "192.168.1.1" }, nogw: { n: "192.168.1.10 /24 · гарц тохируулаагүй", ip: "192.168.1.10", pre: 24, gw: "" }, sub: { n: "192.168.3.10 /24 · гарц 192.168.1.1 (буруу дэд сүлжээ)", ip: "192.168.3.10", pre: 24, gw: "192.168.1.1" }, dup: { n: "192.168.1.20 /24 · B-тэй давхцсан хаяг", ip: "192.168.1.20", pre: 24, gw: "192.168.1.1" }, m16: { n: "192.168.1.10 /16 · буруу маск", ip: "192.168.1.10", pre: 16, gw: "192.168.1.1" } };
  const POS = { A: [-6.7, 1.7], B: [-3.6, 2.7], S1: [-4.6, 0.5], R: [0, 1.5], S2: [4.6, 0.5], C: [3.6, 2.7], D: [6.8, 1.7], NET: [3.4, -2.2] };
  const NM = { A: "PC-A", B: "PC-B", C: "PC-C", D: "Сервер D", S1: "Свич 1", S2: "Свич 2", R: "Чиглүүлэгч", NET: "Интернэт сервер" };
  const N = {
    A: { mac: "AA", ifs: [{ ip: "192.168.1.10", pre: 24, gw: "192.168.1.1", nb: "S1" }] }, B: { mac: "BB", ifs: [{ ip: "192.168.1.20", pre: 24, gw: "192.168.1.1", nb: "S1" }] },
    C: { mac: "CC", ifs: [{ ip: "192.168.2.10", pre: 24, gw: "192.168.2.1", nb: "S2" }] }, D: { mac: "DD", ifs: [{ ip: "192.168.2.20", pre: 24, gw: "192.168.2.1", nb: "S2" }] },
    NET: { mac: "EE", ifs: [{ ip: "203.0.113.10", pre: 24, gw: "203.0.113.1", nb: "R" }] },
    R: { mac: "R0", router: true, ifs: [{ ip: "192.168.1.1", pre: 24, nb: "S1" }, { ip: "192.168.2.1", pre: 24, nb: "S2" }, { ip: "203.0.113.1", pre: 24, nb: "NET" }] },
    S1: { sw: true, nbs: ["A", "B", "R"], tab: new Map() }, S2: { sw: true, nbs: ["R", "C", "D"], tab: new Map() },
  };
  const LINKS = [["A", "S1"], ["B", "S1"], ["S1", "R"], ["R", "S2"], ["S2", "C"], ["S2", "D"], ["R", "NET", 1]].map(([a, b, wan]) => ({ a, b, wan: !!wan, up: true }));
  const link = (a, b) => LINKS.find((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
  const DST = { B: "192.168.1.20", C: "192.168.2.10", D: "192.168.2.20", NET: "203.0.113.10" }, hosts = ["A", "B", "C", "D", "NET", "R"];
  const arpC = {}; hosts.forEach((h) => (arpC[h] = new Map()));
  const macName = (m) => "MAC-" + m;
  /* ---- симуляци: нэг ping → үйл явдлын жагсаалт ---- */
  let S = null;
  function ping() {
    const evs = [], loss = +X.p.loss / 100, latL = +X.p.latl, latW = +X.p.latw; let t = 0, reason = "", lostF = false, links = 0, mute = false, ttlLeft = 0, gotAt = "";
    const log = (txt, cls = "") => evs.push({ segs: [], txt, cls }), fail = (r) => { if (!reason && !mute) reason = r; return false; };
    const hop = (a, b, segs) => { const l = link(a, b); if (!l.up) { segs.push({ a, b, lost: 2 }); return false; } if (Math.random() < loss) { segs.push({ a, b, lost: 1 }); lostF = true; return false; } segs.push({ a, b }); return true; };
    function frame(src, nb, sMac, dMac, kind, txt) {
      const s1 = [], l = link(src, nb); t += (l.wan ? latW : latL) * (0.95 + Math.random() * 0.1) + 0.02; const ok = hop(src, nb, s1); evs.push({ segs: s1, kind, txt, cls: kind }); if (kind === "icmp") links++; if (!ok) return [];
      if (!N[nb].sw) return dMac === "FF" || N[nb].mac === dMac ? [nb] : [];
      const sw = N[nb], known = dMac !== "FF" && sw.tab.has(dMac), outs = known ? [sw.tab.get(dMac)] : sw.nbs.filter((x) => x !== src), s2 = [], recv = []; sw.tab.set(sMac, src);
      const l2 = link(nb, outs[0]); t += (l2 && l2.wan ? latW : latL) * (0.95 + Math.random() * 0.1) + 0.02; outs.forEach((o) => { if (hop(nb, o, s2)) recv.push(o); }); if (kind === "icmp") links++;
      evs.push({ segs: s2, kind, cls: "sw", txt: `${NM[nb]}: эх ${macName(sMac)}-г «${NM[src]}» порт дээр сурав; ` + (dMac === "FF" ? "өргөн нэвтрүүлэг → бүх порт руу" : known ? `${macName(dMac)} хүснэгтэд байна → «${NM[outs[0]]}» порт руу` : `${macName(dMac)} үл мэдэгдэх → бүх порт руу (flood)`) });
      return recv.filter((n) => dMac === "FF" || N[n].mac === dMac);
    }
    function arp(n, ifc, ip) {
      const c = arpC[n]; if (c.has(ip)) { log(`${NM[n]}: ARP хүснэгтэд ${ip} → ${macName(c.get(ip))} байна`, "arp"); return c.get(ip); }
      const recv = frame(n, ifc.nb, N[n].mac, "FF", "arp", `${NM[n]} → бүгдэд: ARP «${ip} хэнийх вэ?»`), own = recv.filter((r) => N[r].ifs.some((i) => i.ip === ip && (i.nb === ifc.nb || !N[r].router)));
      for (const o of own) { const oi = N[o].ifs.find((i) => i.ip === ip); if (frame(o, oi.nb, N[o].mac, N[n].mac, "arpr", `${NM[o]} → ${NM[n]}: ARP хариу «${ip} бол ${macName(N[o].mac)}»`).includes(n)) c.set(ip, N[o].mac); }
      if (own.length > 1) log(`⚠ ${ip} хаягт ${own.length} төхөөрөмж хариуллаа — IP хаягийн зөрчил!`, "err");
      return c.get(ip) || null;
    }
    function send(n, pkt) {
      const nd = N[n]; let ifc = nd.ifs[0], nh = pkt.dst;
      if (nd.router) { ifc = nd.ifs.find((i) => same(i.ip, pkt.dst, i.pre)); if (!ifc) { log(`${NM[n]}: ${pkt.dst} рүү чиглэл хүснэгтэд алга`, "err"); return fail("Чиглүүлэгчид чиглэл алга (Destination net unreachable)"); } log(`${NM[n]}: ${pkt.dst} → ${ifc.ip.replace(/\.\d+$/, ".0")}/${ifc.pre} сүлжээ, «${NM[ifc.nb]}» интерфэйсээр; TTL = ${pkt.ttl}`, "rt"); }
      else { const local = same(ifc.ip, pkt.dst, ifc.pre); log(`${NM[n]} (${ifc.ip}/${ifc.pre}): ${pkt.dst} нь ${local ? "миний дэд сүлжээнд — шууд илгээнэ" : "өөр сүлжээнд — гарц руу илгээнэ"}`);
        if (!local) { if (!ifc.gw) return fail("Гарц (gateway) тохируулаагүй — өөр сүлжээ рүү гарах замгүй"); if (!same(ifc.ip, ifc.gw, ifc.pre)) return fail(`Гарц ${ifc.gw} нь ${ifc.ip}/${ifc.pre}-ийн дэд сүлжээнд биш — хүрэх боломжгүй`); nh = ifc.gw; } }
      if (!link(n, ifc.nb).up) { evs.push({ segs: [{ a: n, b: ifc.nb, lost: 2 }], kind: pkt.kind, cls: "err", txt: `${NM[n]}: «${NM[ifc.nb]}» рүү очих кабель салсан` }); return fail(`Кабель салсан (${NM[n]} — ${NM[ifc.nb]})`); }
      const mac = arp(n, ifc, nh); if (!mac) return fail(lostF ? "ARP пакет алдагдлаа (Request timed out)" : nh === pkt.dst ? `ARP хариугүй — ${nh} хост энэ сүлжээнд алга (Destination host unreachable)` : `Гарц ${nh} хариу өгсөнгүй`);
      const recv = frame(n, ifc.nb, nd.mac, mac, pkt.kind, `${NM[n]} → ${macName(mac)}: ${pkt.kind === "icmp" ? "ICMP echo request" : pkt.kind === "rep" ? "ICMP echo reply" : "ICMP time exceeded"} ${pkt.src} → ${pkt.dst}, TTL ${pkt.ttl}`);
      if (!recv.length) return fail(lostF ? "Пакет замдаа алдагдлаа (Request timed out)" : "Кабель салсан — пакет хүрсэнгүй");
      return arrive(recv[0], pkt);
    }
    function arrive(r, pkt) {
      const nd = N[r];
      if (nd.router && !nd.ifs.some((i) => i.ip === pkt.dst)) { pkt.ttl--; if (pkt.ttl <= 0) { log(`${NM[r]}: TTL 0 боллоо — пакетыг устгаж, илгээгчид мэдэгдэнэ`, "err"); const rs = fail("TTL дууссан (Time to live exceeded)"); mute = true; send(r, { src: nd.ifs[0].ip, dst: pkt.src, ttl: 64, kind: "err" }); mute = false; return rs; } return send(r, pkt); }
      if (!nd.ifs.some((i) => i.ip === pkt.dst)) return fail("Пакет буруу хостод очлоо");
      if (pkt.kind === "icmp") { ttlLeft = pkt.ttl; log(`${NM[r]}: echo request хүлээн авлаа → хариу илгээнэ`, "ok"); return send(r, { src: pkt.dst, dst: pkt.src, ttl: 64, kind: "rep" }); }
      if (pkt.kind === "rep") { gotAt = r; if (r !== "A") { log(`⚠ Хариу ${NM[r]}-д очлоо (ижил IP хаягтай) — PC-A хариу аваагүй`, "err"); return fail("IP хаягийн зөрчил — хариу өөр хостод очсон"); } log(`PC-A: хариу ирлээ — ${t.toFixed(2)} мс`, "ok"); return true; }
      return true;
    }
    const a = N.A.ifs[0], dst = DST[X.p.dst]; let ok;
    log(`C:\\> ping ${dst}   (TTL=${X.p.ttl})`, "cmd");
    if (dst === a.ip) { log("PC-A: энэ бол миний өөрийн хаяг — пакет сүлжээнд гарахгүй (loopback)", "err"); ok = false; reason = "IP хаягийн зөрчил: PC-A өөрөө " + dst + " хаягтай"; }
    else ok = send("A", { src: a.ip, dst, ttl: +X.p.ttl, kind: "icmp" });
    log(ok ? `Reply from ${dst}: time=${t.toFixed(2)}ms TTL=${ttlLeft}` : `✗ ${reason}`, ok ? "ok" : "err");
    return { evs, ok: !!ok, reason: ok ? "Амжилттай" : reason, ms: t, hops: Math.ceil(links / 1), ttl: ttlLeft, dst };
  }
  /* ---- 3D ---- */
  const pcM = (c) => { const g = new T.Group(); g.add(X.rbox(0.9, 0.62, 0.06, 0.04, "#111827").translateY(0.42), bx(0.8, 0.5, 0.01, c, { e: c, ei: 0.55 }, 0, 0.73, 0.036), bx(0.1, 0.36, 0.08, "#374151", null, 0, 0.24, -0.04), cy(0.26, 0.05, "#1f2937", null, 0, 0.025, 0), X.rbox(0.36, 0.8, 0.8, 0.04, "#20242b", { r: 0.4 }).translateX(0.75), X.rbox(0.8, 0.05, 0.3, 0.02, "#252b35").translateZ(0.5)); return g; };
  const swM = () => { const g = new T.Group(); g.add(X.rbox(1.7, 0.26, 0.8, 0.04, "#1e3a5f", { r: 0.4, m: 0.3 })); for (let i = 0; i < 8; i++) g.add(bx(0.13, 0.1, 0.02, "#0b0d11", null, -0.6 + i * 0.17, 0.11, 0.41)); g.leds = [0, 1, 2, 3].map((i) => { const l = new T.Mesh(new T.SphereGeometry(0.03, 8, 6), ledMat(X, "#22c55e", 1)); l.position.set(-0.6 + i * 0.17, 0.21, 0.41); g.add(l); return l; }); return g; };
  const G3 = {};
  G3.A = X.add(pcM("#2563eb"), ...[POS.A[0], 0, POS.A[1]], 0.35); G3.B = X.add(pcM("#7c3aed"), POS.B[0], 0, POS.B[1], 0.1); G3.C = X.add(pcM("#0891b2"), POS.C[0], 0, POS.C[1], -0.1);
  G3.S1 = X.add(swM(), POS.S1[0], 0, POS.S1[1]); G3.S2 = X.add(swM(), POS.S2[0], 0, POS.S2[1]);
  const rt = new T.Group(); rt.add(X.rbox(1.5, 0.3, 1.0, 0.08, "#0f172a", { r: 0.35, m: 0.3 })); [-0.55, 0.55].forEach((x) => { const a = cy(0.03, 0.9, "#111827", null, x, 0.7, -0.4); a.rotation.z = -x * 0.3; rt.add(a); }); const rled = bx(0.9, 0.04, 0.02, ledMat(X, "#38bdf8", 1.2), null, 0, 0.16, 0.51); rt.add(rled); G3.R = X.add(rt, POS.R[0], 0, POS.R[1]);
  const srv = new T.Group(); srv.add(X.rbox(0.9, 1.7, 1.1, 0.05, "#1f2937", { r: 0.4, m: 0.3 })); for (let i = 0; i < 4; i++) srv.add(bx(0.74, 0.3, 0.02, "#374151", { m: 0.5 }, 0, 0.3 + i * 0.38, 0.56), bx(0.05, 0.05, 0.03, ledMat(X, "#22c55e", 1.3), null, -0.28, 0.3 + i * 0.38, 0.575)); G3.D = X.add(srv, POS.D[0], 0, POS.D[1], -0.3);
  const cl = new T.Group(); cl.add(cy(0.5, 0.08, "#475569", { m: 0.5 }, 0, 0.04, 0), cy(0.05, 1.9, "#94a3b8", { m: 0.7 }, 0, 0.95, 0)); [[0, 2.5, 0, 0.75], [-0.75, 2.3, 0, 0.55], [0.8, 2.3, 0.05, 0.6], [-0.3, 2.85, -0.1, 0.5], [0.4, 2.9, 0, 0.48]].forEach(([x, y, z, r]) => { const s = X.sphere(r, "#e0f2fe", { r: 0.9 }); s.position.set(x, y, z); cl.add(s); }); const ct = X.text("Интернэт", { w: 1.5, size: 56, color: "#0369a1" }); ct.position.set(0, 2.45, 0.78); cl.add(ct); G3.NET = X.add(cl, POS.NET[0], 0, POS.NET[1]);
  Object.entries(G3).forEach(([k, g]) => X.tag(g, NM[k] + (N[k].sw ? " — MAC хаягаар кадр дамжуулна" : N[k].router ? " — IP хаягаар сүлжээ хооронд чиглүүлнэ" : "")));
  const lb = {}; Object.keys(G3).forEach((k) => (lb[k] = X.label("", [POS[k][0], k === "NET" ? 3.7 : k === "D" ? 2.0 : N[k].sw || k === "R" ? 0.9 : 1.3, POS[k][1]])));
  const setLabels = () => { Object.keys(lb).forEach((k) => lb[k].set(N[k].sw ? NM[k] : k === "R" ? "Чиглүүлэгч .1.1 | .2.1" : `${NM[k]} · ${N[k].ifs[0].ip}/${N[k].ifs[0].pre}`)); };
  const cabM = { lan: X.mat("#2563eb", { r: 0.6 }), wan: X.mat("#eab308", { r: 0.6 }), down: X.mat("#ef4444", { r: 0.6, op: 0.35 }) };
  LINKS.forEach((l) => { l.m = rod(X, 0.035, l.wan ? cabM.wan : cabM.lan); l.m.setAB([POS[l.a][0], 0.05, POS[l.a][1]], [POS[l.b][0], 0.05, POS[l.b][1]]); X.g.add(l.m); X.tag(l.m, `Кабель ${NM[l.a]} — ${NM[l.b]}` + (l.wan ? " (WAN)" : " (Ethernet)")); });
  const KC = { arp: "#f59e0b", arpr: "#fbbf24", icmp: "#3b82f6", rep: "#22c55e", err: "#ef4444" };
  const pk = Array.from({ length: 3 }, () => { const m = new T.Mesh(new T.BoxGeometry(0.3, 0.2, 0.22), new T.MeshStandardMaterial({ color: X.col("#3b82f6"), emissive: X.col("#3b82f6"), emissiveIntensity: 0.9, roughness: 0.4 })); m.visible = false; X.g.add(m); return m; });

  let play = null, last = null, hist = [], stat = { n: 0, ok: 0, sum: 0 }, shown = [];
  function applyCfg() { const c = ACFG[X.p.acfg]; Object.assign(N.A.ifs[0], { ip: c.ip, pre: c.pre, gw: c.gw }); const cb = X.p.cable; LINKS.forEach((l) => { l.up = !((cb === "a" && l.a === "A") || (cb === "r2" && l.a === "R" && l.b === "S2") || (cb === "wan" && l.wan)); l.m.material = l.up ? (l.wan ? cabM.wan : cabM.lan) : cabM.down; }); setLabels(); }
  const clearArp = () => { hosts.forEach((h) => arpC[h].clear()); N.S1.tab.clear(); N.S2.tab.clear(); };
  function doPing(anim) {
    const r = ping(); last = r; stat.n++; if (r.ok) { stat.ok++; stat.sum += r.ms; X.plot(0, r.hops, +r.ms.toFixed(2)); }
    X.row([NM[X.p.dst] || X.p.dst, r.dst, r.ok ? "✓" : "✗", r.hops, r.ok ? r.ttl : "—", r.ok ? +r.ms.toFixed(2) : "—", r.reason]);
    if (anim) { play = { i: -1, u: 1, r }; shown = []; } else { shown = r.evs; play = null; done(r); }
    return r;
  }
  function done(r) { pk.forEach((m) => (m.visible = false)); X.step(2); if (!r.ok) X.step(4); X.result(r.ok ? `✅ <b>ping ${r.dst}</b>: хариу ирлээ — <b>${r.ms.toFixed(2)} мс</b>, ${r.hops} холбоосоор дамжсан, очихдоо TTL = ${r.ttl}.` + (r.evs.some((e) => e.kind === "arp") ? " Эхний пакетын өмнө ARP-аар MAC хаяг тодруулсан тул хугацаа урт гарлаа." : "") : `❌ <b>ping ${r.dst}</b> амжилтгүй: ${r.reason}.`); D.dirty(); }
  D.draw = (c, W, H) => {
    chrome(c, W, H, "Сүлжээний шинжлүүр — PC-A", stat.n ? `${stat.ok}/${stat.n} хариу` : "");
    pnl(c, 12, 42, 640, H - 52, "Пакетын зам (алхам алхмаар)");
    const col = { cmd: "#f8fafc", arp: "#fcd34d", arpr: "#fde68a", icmp: "#93c5fd", rep: "#86efac", err: "#fca5a5", ok: "#86efac", sw: "#a5b4fc", rt: "#67e8f9", "": "#cbd5e1" }; let y = 78; const ls = shown.slice(-13);
    c.save(); c.beginPath(); c.rect(14, 60, 636, H - 72); c.clip(); ls.forEach((e) => { y = wrapTx(c, e.txt, 26, y, 612, 19, { s: 15, c: col[e.cls] || "#cbd5e1", w: e.cls === "cmd" || e.cls === "ok" || e.cls === "err" ? 800 : 600, m: e.cls === "cmd" }, 3) + 5; }); c.restore();
    if (!shown.length) tx(c, "«Ping илгээх» дарна уу", 26, 84, { s: 16, c: "#64748b" });
    const a = N.A.ifs[0]; pnl(c, 664, 42, 348, 132, "PC-A тохиргоо"); [["IP хаяг", a.ip], ["Маск", "/" + a.pre + (a.pre === 24 ? "  (255.255.255.0)" : "  (255.255.0.0)")], ["Гарц", a.gw || "— (алга)"]].forEach(([k, v], i) => { tx(c, k, 680, 86 + i * 28, { s: 15, c: "#94a3b8" }); tx(c, v, 770, 86 + i * 28, { s: 16, m: true, w: 700, c: "#fde68a" }); });
    pnl(c, 664, 182, 348, 140, "ARP хүснэгт (PC-A)", "IP → MAC"); const ac = [...arpC.A]; ac.slice(0, 4).forEach(([ip, m], i) => tx(c, `${ip.padEnd(15)} ${macName(m)}`, 680, 224 + i * 24, { s: 15, m: true })); if (!ac.length) tx(c, "(хоосон)", 680, 224, { s: 14, c: "#64748b" });
    pnl(c, 664, 330, 348, 132, "MAC хүснэгт (Свич 1)", "MAC → порт"); const st = [...N.S1.tab]; st.slice(0, 4).forEach(([m, p], i) => tx(c, `${macName(m).padEnd(8)} → ${NM[p]}`, 680, 370 + i * 23, { s: 15, m: true })); if (!st.length) tx(c, "(хоосон — кадр ирэхэд сурна)", 680, 370, { s: 14, c: "#64748b" });
    pnl(c, 664, 470, 348, H - 480, "Чиглүүлэгчийн хүснэгт"); N.R.ifs.forEach((f, i) => tx(c, `${f.ip.replace(/\.\d+$/, ".0")}/${f.pre}`.padEnd(17) + "→ " + NM[f.nb], 680, 508 + i * 24, { s: 14, m: true, c: link("R", f.nb).up ? "#e2e8f0" : "#fca5a5" }));
  };
  return {
    title: "Сүлжээний пакет: IP хаяг, ARP, свич, чиглүүлэгч, TTL",
    goal: "PC-A-аас өөр төхөөрөмж рүү ping илгээж пакет свич, чиглүүлэгчээр хэрхэн дамжихыг алхам алхмаар мөшгих: дэд сүлжээний шалгалт, ARP-аар MAC хаяг олох, свичийн MAC хүснэгт, чиглүүлэгчийн шийдвэр, TTL; буруу тохиргоо, салсан кабель, пакет алдагдлын шалтгааныг оношлох.",
    kit: ["3 компьютер, 1 сервер, 2 свич, 1 чиглүүлэгч", "LAN 1: 192.168.1.0/24 · LAN 2: 192.168.2.0/24", "Интернэт сервер 203.0.113.10 (WAN холбоос)", "Ethernet кабелиуд", "Сүлжээний шинжлүүр (пакетын бүртгэл)"],
    theory: "<p><b>IP хаяг ба маск.</b> /24 маск: эхний 3 тоо — сүлжээний хэсэг. Илгээгч <code>(миний IP AND маск) = (очих IP AND маск)</code> эсэхийг шалгана: тэнцүү бол <b>шууд</b>, үгүй бол <b>гарц (gateway)</b> руу илгээнэ.</p><p><b>ARP</b> — IP хаягаар MAC хаяг олох: «энэ IP хэнийх вэ?» гэж бүгдээс асууж (broadcast), эзэн нь хариулна. Хариуг ARP хүснэгтэд хадгална.</p><p><b>Свич</b> кадрын эх MAC-ийг портоор нь сурч, очих MAC-ийг мэдвэл зөвхөн тэр порт руу, мэдэхгүй бол бүх порт руу дамжуулна. <b>Чиглүүлэгч</b> очих IP-гаар хүснэгтээсээ сүлжээг олж, TTL-ийг 1-ээр хорогдуулна; TTL = 0 бол пакетыг устгана.</p><p><b>Саатал</b> ≈ Σ(холбоосын саатал) — очих ба буцах замын нийлбэр.</p>",
    safety: "Бодит сүлжээнд зөвшөөрөлгүй төхөөрөмж рүү хандах, бусдын хаягийг ашиглахыг хориглоно. Кабелийг залгуураас нь түгжээг дарж салгана.",
    steps: ["PC-A-ийн IP тохиргоо, очих төхөөрөмжөө сонгоно", "Пакет шууд очих уу, гарцаар дамжих уу гэдгийг маскаар тооцож таамаглана", "«Ping илгээх» — ARP, свич, чиглүүлэгчийн алхмуудыг бүртгэлээс уншина", "Дахин ping хийж ARP хүснэгт бөглөгдсөний дараа хугацаа багассаныг харна", "Буруу тохиргоо / салсан кабель / TTL = 1 / алдагдал сонгож шалтгааныг оношилно", "Өөр өөр зайд (LAN, өөр LAN, Интернэт) ping хийж саатал–холбоосын графикийг байгуулна"],
    params: [
      { k: "dst", n: "Очих төхөөрөмж", opts: [["B", "PC-B · 192.168.1.20 (ижил LAN)"], ["C", "PC-C · 192.168.2.10 (өөр LAN)"], ["D", "Сервер D · 192.168.2.20"], ["NET", "Интернэт сервер · 203.0.113.10"]], v: "C" },
      { k: "acfg", n: "PC-A-ийн IP тохиргоо", opts: Object.entries(ACFG).map(([k, c]) => [k, c.n]), v: "ok" },
      { k: "cable", n: "Кабель", opts: [["ok", "Бүгд залгаатай"], ["a", "PC-A — Свич 1 салсан"], ["r2", "Чиглүүлэгч — Свич 2 салсан"], ["wan", "WAN (Интернэт) салсан"]], v: "ok" },
      { k: "ttl", n: "TTL", min: 1, max: 64, step: 1, v: 64 },
      { k: "loss", n: "Пакет алдагдал", u: "%", min: 0, max: 50, step: 5, v: 0 },
      { k: "latl", n: "LAN холбоосын саатал", u: "мс", min: 0.1, max: 5, step: 0.1, v: 0.4 },
      { k: "latw", n: "WAN холбоосын саатал", u: "мс", min: 5, max: 100, step: 5, v: 20 },
    ],
    actions: [{ k: "ping", n: "Ping илгээх", pri: true, icon: "play" }, { k: "p4", n: "Ping × 4", icon: "zap" }, { k: "arp", n: "ARP/MAC хүснэгт цэвэрлэх", icon: "reset" }],
    chart: { x: "Дамжсан холбоос (нэг чигт)", y: "Хариуны хугацаа, мс", type: "scatter", series: [{ n: "ping" }] },
    cols: ["Очих", "IP", "Үр дүн", "Холбоос", "TTL", "Хугацаа, мс", "Шалтгаан"],
    view: { pos: [0, 11.0, 16.8], target: [0, 1.0, 0.2] },
    reset() { clearArp(); applyCfg(); play = null; last = null; shown = []; stat = { n: 0, ok: 0, sum: 0 }; pk.forEach((m) => (m.visible = false)); X.plotClear(); X.result(null); X.step(0); D.dirty(); },
    onParam(k) { if (k === "acfg" || k === "cable") { applyCfg(); if (k === "acfg") clearArp(); } X.step(1); },
    onAction(k) {
      if (k === "ping") { if (play) { shown = play.r.evs; done(play.r); play = null; } doPing(true); if (stat.n > 1) X.step(3); if (new Set(X.rows.filter((r) => r[2] === "✓").map((r) => r[0])).size >= 3) X.step(5); }
      else if (k === "p4") { play = null; let ok = 0, sum = 0, r; for (let i = 0; i < 4; i++) { r = doPing(false); if (r.ok) { ok++; sum += r.ms; } } X.step(3); X.result(`<b>ping × 4 → ${r.dst}</b>: илгээсэн 4, хүлээн авсан ${ok}, алдагдсан ${4 - ok} (${(4 - ok) * 25}%)` + (ok ? `; дундаж хугацаа <b>${(sum / ok).toFixed(2)} мс</b>.` : `. Шалтгаан: ${r.reason}.`)); }
      else if (k === "arp") { clearArp(); X.note("ARP ба MAC хүснэгтүүдийг цэвэрлэлээ"); }
    },
    tick(dt, t) {
      [G3.S1, G3.S2].forEach((g, k) => g.leds.forEach((l, i) => (l.material.emissiveIntensity = Math.sin(t * (7 + i * 3) + k) > 0.2 ? 1.6 : 0.2))); rled.material.emissiveIntensity = 1 + 0.5 * Math.sin(t * 4);
      if (!play) return;
      play.u += dt / (play.cur && play.cur.segs.length ? 0.42 : 0.12);
      if (play.u >= 1) { play.i++; play.u = 0; if (play.i >= play.r.evs.length) { const r = play.r; play = null; shown = r.evs; done(r); return; } play.cur = play.r.evs[play.i]; shown = play.r.evs.slice(0, play.i + 1); D.dirty();
        pk.forEach((m, i) => { const s = play.cur.segs[i]; m.visible = !!s; if (s) { m.material.color.copy(X.col(KC[play.cur.kind] || "#3b82f6")); m.material.emissive.copy(X.col(KC[play.cur.kind] || "#3b82f6")); m.scale.setScalar(1); } }); }
      const e = play.cur; if (!e) return;
      e.segs.forEach((s, i) => { const m = pk[i]; if (!m) return; const a = POS[s.a], b = POS[s.b], lim = s.lost === 2 ? 0.12 : s.lost ? 0.5 : 1, u = Math.min(ease(play.u), lim); m.position.set(lerp(a[0], b[0], u), 0.42 + Math.sin(u * Math.PI) * 0.25 - (s.lost && play.u > lim ? (play.u - lim) * 0.6 : 0), lerp(a[1], b[1], u)); if (s.lost && play.u > lim) { m.material.color.copy(X.col("#ef4444")); m.material.emissive.copy(X.col("#ef4444")); m.scale.setScalar(Math.max(0.05, 1 - (play.u - lim) * 2)); } });
    },
    read: () => [["Илгээсэн / хариу", `${stat.n} / ${stat.ok}`], ["Алдагдал", stat.n ? ((1 - stat.ok / stat.n) * 100).toFixed(0) : "—", "%"], ["Дундаж хугацаа", stat.ok ? (stat.sum / stat.ok).toFixed(2) : "—", "мс"], ["Сүүлийн ping", last ? (last.ok ? last.ms.toFixed(2) + " мс" : "амжилтгүй") : "—"]],
    busy: () => !!play,
    snap: () => ({ n: stat.n }), load() { D.dirty(); },
  };
};

/* ======================= pass — нууц үгийн бат бөх ======================= */
M.pass = (X, D) => {
  const T = X.T, { bx, cy } = prim(X);
  const SETS = { lo: "abcdefghijklmnopqrstuvwxyz", up: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", dg: "0123456789", sy: "!@#$%^&*()-_=+[]{};:,.<>?/|~`'\"\\" };
  const COMMON = ["1234", "pass", "0000", "qwer", "love", "1111", "abcd", "bold", "bat1", "admi", "2024", "mama", "asdf", "9999", "zaya", "test", "user", "4321", "aaaa", "monk"];
  const SPD = { 1: "10 / с — вэб нэвтрэлт (хязгаартай)", 3: "1 000 / с — хязгааргүй онлайн", 6: "1 сая / с — нэг компьютер", 10: "10 тэрбум / с — график картууд", 12: "1 их наяд / с — том кластер" };
  const YEAR = 3.156e7;
  const charset = () => { let s = ""; if (X.p.lo) s += SETS.lo; if (X.p.up) s += SETS.up; if (X.p.dg) s += SETS.dg; if (X.p.sy) s += SETS.sy; return s || SETS.lo; };
  function calc(L = +X.p.len, N = charset().length, word = !!X.p.word) { const lg = L * Math.log10(N), dict = Math.min(lg, 7), l10 = word ? dict : lg, bits = l10 / Math.log10(2), sp = +X.p.spd; return { L, N, l10, space: 10 ** l10, bits, t: 10 ** (l10 - sp) / 2, lt: l10 - sp - Math.log10(2) }; }
  const grade = (b) => b < 28 ? ["Маш сул", "#ef4444", 1] : b < 40 ? ["Сул", "#f97316", 3] : b < 60 ? ["Дунд", "#eab308", 5] : b < 80 ? ["Сайн", "#84cc16", 8] : ["Маш сайн", "#22c55e", 10];
  const rules = () => { const n = [X.p.lo, X.p.up, X.p.dg, X.p.sy].filter(Boolean).length; return [[+X.p.len >= 12, "12-оос доошгүй тэмдэгт"], [n >= 3, "3-аас доошгүй төрлийн тэмдэгт"], [!X.p.word, "Түгээмэл үг, нэр, огноо ороогүй"], [!!X.p.tfa, "2 шатлалт баталгаажуулалт асаалттай"], [true, "Сайт бүрт өөр нууц үг (нууц үгийн менежер)"]]; };

  /* ---- 3D: сейф, кодон түгжээ, хэмжүүр ---- */
  const vg = new T.Group(); X.add(vg, 2.6, 0, -1.3);
  vg.add(X.rbox(4.6, 4.6, 1.5, 0.12, "#475569", { m: 0.6, r: 0.4 }), bx(3.9, 3.9, 0.06, "#1e293b", null, 0, 2.3, 0.74));
  const door = new T.Group(); door.position.set(-1.75, 2.3, 0.78); vg.add(door); const dIn = new T.Group(); dIn.position.x = 1.75; door.add(dIn);
  dIn.add(cy(1.75, 0.32, "#94a3b8", { m: 0.8, r: 0.3 }, 0, 0, 0.16, "z", 48), cy(1.45, 0.06, "#64748b", { m: 0.8, r: 0.35 }, 0, 0, 0.35, "z", 48));
  const ringM = ledMat(X, "#ef4444", 1.2), ring = new T.Mesh(new T.TorusGeometry(1.58, 0.06, 10, 64), ringM); ring.position.z = 0.35; dIn.add(ring);
  const wheel = new T.Group(); wheel.position.z = 0.45; dIn.add(wheel); wheel.add(new T.Mesh(new T.TorusGeometry(0.62, 0.06, 10, 40), X.mat("#e5e7eb", { m: 0.9, r: 0.2 })), cy(0.16, 0.2, "#e5e7eb", { m: 0.9, r: 0.2 }, 0, 0, 0, "z"));
  for (let i = 0; i < 3; i++) { const s = bx(1.24, 0.07, 0.07, "#e5e7eb", { m: 0.9, r: 0.2 }); s.rotation.z = i * Math.PI / 3; wheel.add(s); }
  for (let i = 0; i < 8; i++) { const a = i * TAU / 8; dIn.add(cy(0.09, 0.08, "#cbd5e1", { m: 0.9, r: 0.25 }, Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0.38, "z", 12)); }
  [-1, 1].forEach((s) => vg.add(bx(0.3, 0.6, 0.3, "#334155", { m: 0.7 }, -1.95, 2.3 + s * 1.2, 0.85)));
  X.tag(vg, "Сейф — таны бүртгэл (өнгөт цагираг нь нууц үгийн бат бөхийг заана)");
  const meter = Array.from({ length: 10 }, (_, i) => { const m = bx(0.4, 0.3, 0.12, ledMat(X, "#22c55e", 0), null, 2.65, 0.75 + i * 0.38, 0.72); vg.add(m); return m; });
  // кодон түгжээ — тэмдэгт бүрт нэг цонх
  const bar = new T.Group(); X.add(bar, 2.6, 0, 1.6); bar.add(X.rbox(7.9, 0.2, 0.9, 0.06, "#1f2937", { r: 0.5, m: 0.3 }));
  const dials = Array.from({ length: 20 }, (_, i) => { const g = new T.Group(), cv = canvas(64, 80), p = planeTex(X, 0.3, 0.375, cv, { basic: true }); g.add(X.rbox(0.34, 0.46, 0.3, 0.04, "#cbd5e1", { m: 0.8, r: 0.3 })); p.position.set(0, 0.24, 0.153); g.add(p); g.position.set(-3.61 + i * 0.38, 0.2, 0); g.rotation.x = -0.35; bar.add(g); return { g, c: cv.getContext("2d"), r: p.refresh, ch: null }; });
  const setDial = (d, ch, col) => { const k = ch + col; if (d.ch === k) return; d.ch = k; d.c.fillStyle = "#0b1020"; d.c.fillRect(0, 0, 64, 80); tx(d.c, ch, 32, 42, { s: 50, w: 800, m: true, a: "center", c: col }); d.r(); };
  X.tag(bar, "Кодон түгжээ — нууц үгийн тэмдэгт бүрт нэг цонх");
  const ph = new T.Group(); ph.add(X.rbox(0.8, 0.08, 1.5, 0.05, "#0b0d11", { r: 0.3 })); const phs = X.screen(0.68, 1.3, { px: 136, bg: "#052e16", fg: "#86efac" }); phs.mesh.rotation.x = -Math.PI / 2; phs.mesh.position.y = 0.084; ph.add(phs.mesh); X.add(ph, 7.0, 0, 2.6, -0.3); X.tag(ph, "Гар утас — 2 шатлалт баталгаажуулалтын код");
  X.label("Таах оролдлого", [-0.6, 0.9, 2.2]);

  let cr = null, open = 0, charts = false;
  function refresh() {
    const c = calc(), [gn, gc, lv] = grade(c.bits); ringM.emissive.copy(X.col(gc)); meter.forEach((m, i) => { m.material.emissive.copy(X.col(i < lv ? gc : "#1e293b")); m.material.emissiveIntensity = i < lv ? 1.5 : 0.25; });
    dials.forEach((d, i) => { d.g.visible = i < c.L; if (!cr) setDial(d, "•", "#64748b"); });
    phs.set(X.p.tfa ? ["2FA", "код", String(100000 + Math.floor(Math.random() * 899999))] : ["2FA", "унтраалттай"]);
    // график: log10(хугацаа) — урт, тэмдэгтийн төрөл бүрээр
    const sp = +X.p.spd, cs = [10, 26, 62, 94]; cs.forEach((N, k) => { const pts = []; for (let L = 1; L <= 20; L++) pts.push([L, +(L * Math.log10(N) - sp - Math.log10(2)).toFixed(2)]); X.plotSet(k, pts); }); X.plotSet(4, [[c.L, +c.lt.toFixed(2)]]);
    D.dirty();
  }
  function startCrack() {
    const cs = X.p.word ? null : charset(), L = Math.min(+X.p.len, 4), r = Math.random;
    let secret; if (X.p.word) secret = COMMON[Math.floor(r() * COMMON.length)].slice(0, Math.max(L, 4)); else { secret = ""; for (let i = 0; i < L; i++) secret += cs[Math.floor(r() * cs.length)]; }
    const tg = cs ? [...secret].map((ch) => cs.indexOf(ch)) : null, space = cs ? cs.length ** L : COMMON.length;
    cr = { cs, L: secret.length, secret, tg, cur: new Array(secret.length).fill(0), n: 0, t: 0, space, found: false, acc: 0, rate: cs ? Math.max(14, space / 7) : 4, guess: "" }; open = 0; X.act("crack", { on: true, n: "Зогсоох" }); X.step(3); X.result(null); D.dirty();
  }
  function attempt() { // нэг оролдлого: одоогийн хослолыг нууц үгтэй жишнэ
    cr.n++;
    if (!cr.cs) { cr.guess = COMMON[cr.n - 1]; return cr.guess === cr.secret; }
    let ok = true; for (let i = 0; i < cr.L; i++) if (cr.cur[i] !== cr.tg[i]) { ok = false; break; }
    if (ok) return true;
    for (let i = cr.L - 1; i >= 0; i--) { if (++cr.cur[i] < cr.cs.length) break; cr.cur[i] = 0; }
    return false;
  }
  function found() {
    cr.found = true; X.act("crack", { on: false, n: "Brute-force үзүүлэх" }); const sp = 10 ** +X.p.spd, full = calc();
    X.result(`🔓 ${cr.L} тэмдэгттэй «<b>${cr.secret.replace(/</g, "&lt;")}</b>» нууц үгийг ${cr.cs ? `бүх хослолыг дараалан шалгаж (${cr.cs.length}<sup>${cr.L}</sup> = ${big(cr.space)} боломж)` : "түгээмэл нууц үгийн толь бичгээр"} <b>${big(cr.n)}</b> оролдлогоор таалаа — халдагчийн хурдаар ${dur(cr.n / sp)}. ` + (X.p.tfa ? "Гэвч <b>2 шатлалт баталгаажуулалт</b> асаалттай тул утасны кодгүйгээр нэвтэрч чадсангүй — сейф хаалттай үлдэв." : "2 шатлалт баталгаажуулалтгүй тул сейф нээгдлээ.") + ` Таны сонгосон ${full.L} тэмдэгттэй нууц үгэнд дунджаар <b>${dur(full.t)}</b> шаардагдана.`);
    D.dirty();
  }
  D.draw = (c, W, H) => {
    const q = calc(), [gn, gc] = grade(q.bits), sp = 10 ** +X.p.spd; chrome(c, W, H, "Нууц үгийн бат бөхийн шинжилгээ", gn);
    pnl(c, 12, 42, 500, 300, "Тооцоо"); const rows = [["Тэмдэгтийн олонлог N", String(q.N)], ["Урт L", String(q.L)], ["Боломжит хослол", X.p.word ? "≈ " + big(q.space) + " (толь бичиг)" : `${q.N}^${q.L} ≈ ${big(q.space)}`], ["Энтропи", q.bits.toFixed(1) + " бит"], ["Халдагчийн хурд", big(sp) + " / с"]];
    rows.forEach(([k, v], i) => { tx(c, k, 28, 88 + i * 36, { s: 17, c: "#94a3b8" }); tx(c, v, 496, 88 + i * 36, { s: 19, w: 800, m: true, a: "right" }); });
    tx(c, "Дундаж таах хугацаа", 28, 274, { s: 17, c: "#94a3b8" }); tx(c, dur(q.t), 496, 304, { s: 34, w: 800, a: "right", c: gc });
    pnl(c, 12, 352, 500, H - 362, "Аюулгүй нууц үгийн дүрэм"); rules().forEach(([ok, t], i) => { tx(c, ok ? "✓" : "✗", 30, 394 + i * 34, { s: 22, w: 800, c: ok ? "#86efac" : "#fca5a5" }); tx(c, t, 58, 394 + i * 34, { s: 17, c: ok ? "#e2e8f0" : "#fecaca" }); });
    barH(c, 28, H - 44, 468, 16, q.bits / 100, gc); tx(c, `${gn} · ${q.bits.toFixed(0)} бит`, 262, H - 62, { s: 15, a: "center", c: gc, w: 800 });
    pnl(c, 524, 42, W - 536, H - 52, "Brute-force үзүүлэн", cr ? (cr.cs ? "бүх хослол" : "толь бичгийн дайралт") : "");
    if (!cr) { wrapTx(c, "«Brute-force үзүүлэх» дарвал компьютер таны сонгосон тэмдэгтүүдээс бүрдсэн богино (≤ 4 тэмдэгт) санамсаргүй нууц үгийг бүх хослолыг дараалан шалгаж бодитоор тайлна.", 540, 96, W - 580, 26, { s: 17, c: "#94a3b8" }, 6); return; }
    const g = cr.found ? cr.secret : cr.cs ? cr.cur.map((i) => cr.cs[i]).join("") : cr.guess; tx(c, "Одоогийн таамаг", 540, 92, { s: 16, c: "#94a3b8" });
    [...g.padEnd(cr.L, " ")].forEach((ch, i) => { rr(c, 540 + i * 78, 110, 68, 84, 10); c.fillStyle = cr.found ? "#14532d" : "#16213a"; c.fill(); tx(c, ch, 574 + i * 78, 154, { s: 52, w: 800, m: true, a: "center", c: cr.found ? "#86efac" : "#fde68a" }); });
    [["Оролдлого", big(cr.n)], ["Боломжит хослол", big(cr.space)], ["Шалгасан хэсэг", (cr.n / cr.space * 100).toFixed(1) + " %"], ["Үзүүлэнгийн хугацаа", cr.t.toFixed(1) + " с"], ["Халдагчийн хурдаар", dur(cr.n / sp)]].forEach(([k, v], i) => { tx(c, k, 540, 236 + i * 38, { s: 17, c: "#94a3b8" }); tx(c, v, W - 28, 236 + i * 38, { s: 20, w: 800, m: true, a: "right" }); });
    barH(c, 540, 426, W - 568, 14, cr.n / cr.space, cr.found ? "#22c55e" : "#f59e0b");
    if (cr.found) { tx(c, "🔓 НУУЦ ҮГ ТАЙЛАГДЛАА", 540, 476, { s: 24, w: 800, c: "#fca5a5" }); wrapTx(c, X.p.tfa ? "2FA асаалттай: халдагчид таны утсан дээрх нэг удаагийн код хэрэгтэй — нэвтэрч чадсангүй." : "2FA унтраалттай: халдагч шууд нэвтэрлээ. 2 шатлалт баталгаажуулалтыг асаа!", 540, 514, W - 580, 24, { s: 17, c: X.p.tfa ? "#86efac" : "#fde68a", w: 700 }, 4); }
    else tx(c, "хайж байна…", 540, 476, { s: 20, c: "#fde68a", w: 700 });
  };
  return {
    title: "Нууц үгийн бат бөх: хослолын тоо, энтропи, таах хугацаа",
    goal: "Нууц үгийн урт ба тэмдэгтийн төрөл боломжит хослолын тоо, энтропи (бит), brute-force дайралтаар таах дундаж хугацаанд хэрхэн нөлөөлөхийг тооцоолох; богино нууц үгийг компьютер хэдхэн секундэд тайлдгийг бодитоор үзэж, аюулгүй нууц үгийн дүрмийг гаргах.",
    kit: ["Сейф (бүртгэлийн загвар) — бат бөхийн цагираг, хэмжүүр", "Кодон түгжээ: тэмдэгт бүрт нэг цонх", "Таах программ (бүх хослол / толь бичиг)", "Гар утас — 2 шатлалт баталгаажуулалт"],
    theory: "<p><b>Хослолын тоо:</b> N төрлийн тэмдэгтээс L урттай нууц үг — <b>N<sup>L</sup></b> боломж. Жижиг үсэг 26, том үсэг 26, цифр 10, тэмдэгт ≈ 32 → нийт 94.</p><p><b>Энтропи:</b> H = L · log₂N (бит). Бит бүр таах ажлыг 2 дахин ихэсгэнэ.</p><p><b>Таах дундаж хугацаа:</b> t = N<sup>L</sup> / (2 · v), v — секундэд шалгах тоо. Уртыг 1-ээр нэмэхэд хугацаа N дахин өснө — <i>урт нь төрлөөс илүү чухал</i>.</p><p><b>Толь бичгийн дайралт:</b> түгээмэл үг, нэр, огноог эхэлж шалгадаг тул тийм нууц үг урт байсан ч сул. <b>2 шатлалт баталгаажуулалт (2FA)</b> — нууц үг алдагдсан ч хоёр дахь хүчин зүйл (утасны код) хамгаална.</p>",
    safety: "Энэ туршилт зөвхөн өөрийн нууц үгийг сайжруулах боловсролын зорилготой. Бусдын бүртгэлд зөвшөөрөлгүй нэвтрэхийг оролдох нь хууль зөрчсөн үйлдэл. Жинхэнэ нууц үгээ хэзээ ч бусдад, сэжигтэй сайтад бүү оруул.",
    steps: ["Нууц үгийн урт ба тэмдэгтийн төрлүүдийг сонгоно", "Хослолын тоо N^L, энтропи, таах хугацааг дэлгэцээс уншиж гараар шалгана", "Уртыг 1-ээр нэмэх ба тэмдэгтийн төрөл нэмэхийн аль нь илүү үр дүнтэйг графикаас харьцуулна", "«Brute-force үзүүлэх» — богино нууц үг хэдэн оролдлогоор тайлагдахыг үзнэ", "«Түгээмэл үг» ба 2FA-г асааж/унтрааж үр дүнг харьцуулна", "Хэд хэдэн хувилбарыг «Бүртгэх» — аюулгүй нууц үгийн дүрмээ томьёолно"],
    params: [
      { k: "len", n: "Нууц үгийн урт", u: "тэмдэгт", min: 1, max: 20, step: 1, v: 8 },
      { k: "lo", n: "Жижиг үсэг a–z (26)", bool: true, v: true },
      { k: "up", n: "Том үсэг A–Z (26)", bool: true, v: false },
      { k: "dg", n: "Цифр 0–9 (10)", bool: true, v: true },
      { k: "sy", n: "Тусгай тэмдэгт !@#… (32)", bool: true, v: false },
      { k: "word", n: "Түгээмэл үг / нэр / огноо ашигласан", bool: true, v: false },
      { k: "spd", n: "Халдагчийн хурд", opts: Object.entries(SPD).map(([k, n]) => [+k, n]), v: 10 },
      { k: "tfa", n: "2 шатлалт баталгаажуулалт (2FA)", bool: true, v: false },
    ],
    actions: [{ k: "crack", n: "Brute-force үзүүлэх", pri: true, icon: "zap" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Нууц үгийн урт, тэмдэгт", y: "log₁₀(хугацаа, с)", type: "line", xr: [1, 20], series: [{ n: "цифр (10)", c: "#ef4444" }, { n: "a–z (26)", c: "#f59e0b" }, { n: "a–z A–Z 0–9 (62)", c: "#2563eb" }, { n: "бүгд (94)", c: "#16a34a" }, { n: "Таных", c: "#111827" }], lines: [{ y: Math.log10(YEAR), n: "1 жил", c: "#64748b" }, { y: Math.log10(YEAR * 1.38e10), n: "Орчлонгийн нас", c: "#94a3b8" }] },
    cols: ["Урт", "N", "Хослол", "Энтропи, бит", "Хурд, 1/с", "Дундаж хугацаа", "Үнэлгээ", "2FA"],
    view: { pos: [0.3, 8.0, 18.4], target: [0.3, 1.8, 0] },
    reset() { cr = null; open = 0; X.act("crack", { on: false, n: "Brute-force үзүүлэх" }); refresh(); X.result(null); X.step(0); },
    onParam(k) { if (cr && !cr.found) { cr = null; X.act("crack", { on: false, n: "Brute-force үзүүлэх" }); } if (cr && k !== "tfa" && k !== "spd") cr = null; refresh(); X.step(1); if (k === "len" || ["lo", "up", "dg", "sy"].includes(k)) X.step(2); if (k === "word" || k === "tfa") X.step(4); },
    onAction(k) {
      if (k === "crack") { if (cr && !cr.found) { cr = null; X.act("crack", { on: false, n: "Brute-force үзүүлэх" }); refresh(); } else startCrack(); }
      else if (k === "rec") { const c = calc(); X.row([c.L, c.N, big(c.space), +c.bits.toFixed(1), big(10 ** +X.p.spd), dur(c.t), grade(c.bits)[0] + (X.p.word ? " (толь)" : ""), X.p.tfa ? "тийм" : "үгүй"]); X.step(5); }
    },
    tick(dt, t) {
      ringM.emissiveIntensity = 1.1 + 0.3 * Math.sin(t * 2.4);
      const tgt = cr && cr.found && !X.p.tfa ? 1 : 0; if (open !== tgt) { open = toward(open, tgt, dt * 0.7); door.rotation.y = -ease(open) * 1.25; }
      if (!cr || cr.found) return;
      wheel.rotation.z -= dt * 5; cr.t += dt; cr.acc += dt * cr.rate; let k = Math.min(300000, Math.floor(cr.acc)); cr.acc -= k; let hit = false;
      while (k-- > 0) { if (attempt()) { hit = true; break; } if (cr.n >= cr.space) { hit = true; break; } }
      const g = cr.cs ? cr.cur.map((i) => cr.cs[i]).join("") : (cr.guess || "").padEnd(cr.L, " ");
      for (let i = 0; i < cr.L && i < 20; i++) setDial(dials[i], hit ? cr.secret[i] : g[i] || " ", hit ? "#86efac" : "#fde68a");
      for (let i = cr.L; i < +X.p.len; i++) setDial(dials[i], "•", "#64748b");
      if (hit) found(); D.dirty();
    },
    read: () => { const c = calc(); return [["Хослол", (X.p.word ? "≈" : "") + big(c.space)], ["Энтропи", c.bits.toFixed(1), "бит"], ["Таах хугацаа", dur(c.t)], ["Үнэлгээ", grade(c.bits)[0]], ["Оролдлого", cr ? big(cr.n) : "—"]]; },
    busy: () => !!cr && !cr.found,
    snap: () => null, load() { refresh(); },
  };
};

/* ======================= sheet — хүснэгт, график (томьёоны хөдөлгүүр) ======================= */
// Томьёо: тоо, нүдний хаяг (B2), муж (B2:D7), + − * /, харьцуулалт, SUM AVERAGE MAX MIN COUNT IF ROUND
function fxEval(src, get) {
  const tk = []; const re = /\s*(?:(\d+(?:\.\d+)?)|([A-Z]+\d+)(?::([A-Z]+\d+))?|([A-Z]+)(?=\()|"([^"]*)"|(<=|>=|<>|[-+*/(),<>=]))/gy; let m, pos = 0;
  while (pos < src.length) { re.lastIndex = pos; m = re.exec(src); if (!m) { if (!src.slice(pos).trim()) break; throw new Error("#ТОМЬЁО?"); } pos = re.lastIndex; tk.push(m[1] != null ? { t: "n", v: +m[1] } : m[2] ? (m[3] ? { t: "rng", a: m[2], b: m[3] } : { t: "ref", v: m[2] }) : m[4] ? { t: "fn", v: m[4] } : m[5] != null ? { t: "s", v: m[5] } : { t: "op", v: m[6] }); }
  let k = 0; const is = (v) => tk[k] && tk[k].t === "op" && tk[k].v === v, numv = (v) => { if (typeof v === "number") return v; if (v === "" || v == null) return 0; const n = +v; if (Number.isNaN(n)) throw new Error("#УТГА!"); return n; };
  const cellsOf = (a, b) => { const pa = /([A-Z]+)(\d+)/.exec(a), pb = /([A-Z]+)(\d+)/.exec(b), out = []; for (let c = pa[1].charCodeAt(0); c <= pb[1].charCodeAt(0); c++) for (let r = +pa[2]; r <= +pb[2]; r++) out.push(String.fromCharCode(c) + r); return out; };
  function args() { const out = []; k++; while (!is(")")) { if (tk[k] && tk[k].t === "rng") { const r = tk[k++]; out.push({ list: cellsOf(r.a, r.b).map(get) }); } else out.push(cmp()); if (is(",")) k++; else if (!is(")")) throw new Error("#ТОМЬЁО?"); } k++; return out; }
  function prim_() { const t = tk[k++]; if (!t) throw new Error("#ТОМЬЁО?");
    if (t.t === "n" || t.t === "s") return t.v; if (t.t === "ref") return get(t.v);
    if (t.t === "op" && t.v === "(") { const v = cmp(); if (!is(")")) throw new Error("#ТОМЬЁО?"); k++; return v; }
    if (t.t === "op" && t.v === "-") return -numv(prim_());
    if (t.t === "fn") { const a = args(), flat = [].concat(...a.map((x) => (x && x.list ? x.list : [x]))).filter((v) => typeof v === "number");
      switch (t.v) { case "SUM": return flat.reduce((s, v) => s + v, 0); case "AVERAGE": if (!flat.length) throw new Error("#ХУВААХ/0!"); return flat.reduce((s, v) => s + v, 0) / flat.length; case "MAX": return flat.length ? Math.max(...flat) : 0; case "MIN": return flat.length ? Math.min(...flat) : 0; case "COUNT": return flat.length;
        case "IF": return a[0] ? a[1] : a[2]; case "ROUND": return +numv(a[0]).toFixed(numv(a[1] ?? 0)); } throw new Error("#НЭР?"); }
    throw new Error("#ТОМЬЁО?"); }
  function mul() { let a = prim_(); while (is("*") || is("/")) { const op = tk[k++].v, b = numv(prim_()); a = numv(a); if (op === "/" && b === 0) throw new Error("#ХУВААХ/0!"); a = op === "*" ? a * b : a / b; } return a; }
  function add() { let a = mul(); while (is("+") || is("-")) { const op = tk[k++].v, b = numv(mul()); a = op === "+" ? numv(a) + b : numv(a) - b; } return a; }
  function cmp() { const a = add(); if (tk[k] && tk[k].t === "op" && ["<", ">", "<=", ">=", "=", "<>"].includes(tk[k].v)) { const op = tk[k++].v, b = add(); return op === "<" ? a < b : op === ">" ? a > b : op === "<=" ? a <= b : op === ">=" ? a >= b : op === "=" ? a === b : a !== b; } return a; }
  const v = cmp(); if (k < tk.length) throw new Error("#ТОМЬЁО?"); return v;
}
function sheetCalc(raw) { // raw: {A1: утга | "=томьёо"} → утгууд (мөчлөг илрүүлнэ)
  const val = {}, busy = new Set();
  const get = (a) => { if (a in val) return val[a]; const r = raw[a]; if (typeof r !== "string" || r[0] !== "=") return (val[a] = r ?? ""); if (busy.has(a)) throw new Error("#МӨЧЛӨГ!"); busy.add(a); let v; try { v = fxEval(r.slice(1), get); } catch (e) { v = e.message[0] === "#" ? e.message : "#АЛДАА"; } busy.delete(a); return (val[a] = v); };
  Object.keys(raw).forEach(get); return val;
}

M.sheet = (X, D) => {
  const T = X.T, { bx, cy } = prim(X);
  const DS = {
    cost: { n: "Сарын зардал (мянган ₮)", head: ["Зүйл", "1-р сар", "2-р сар", "3-р сар", "Нийт"], fx: (r) => `=B${r}+C${r}+D${r}`, rows: [["Хоол", 420, 450, 480], ["Түрээс", 600, 600, 600], ["Тээвэр", 90, 110, 95], ["Утас", 45, 45, 50], ["Хувцас", 120, 60, 200], ["Чөлөөт цаг", 80, 150, 70]], max: 800 },
    grade: { n: "Ангийн дүн", head: ["Сурагч", "Матем", "Физик", "Монгол хэл", "Дундаж"], fx: (r) => `=ROUND(AVERAGE(B${r}:D${r}),1)`, rows: [["Анар", 88, 76, 92], ["Билгүүн", 74, 81, 69], ["Болор", 93, 90, 97], ["Ганзориг", 61, 58, 72], ["Дөлгөөн", 79, 85, 80], ["Энхжин", 96, 94, 91], ["Жавхлан", 55, 62, 70]], max: 100 },
    wx: { n: "Цаг агаар (7 хоног)", head: ["Гараг", "Өдөр °C", "Шөнө °C", "Тунадас мм", "Зөрүү °C"], fx: (r) => `=B${r}-C${r}`, rows: [["Даваа", 18, 4, 0], ["Мягмар", 21, 6, 0], ["Лхагва", 16, 7, 5], ["Пүрэв", 12, 3, 12], ["Баасан", 15, 2, 2], ["Бямба", 20, 5, 0], ["Ням", 23, 8, 0]], max: 40 },
    sale: { n: "Дэлгүүрийн борлуулалт", head: ["Бараа", "Үнэ ₮", "Тоо", "Хөнгөлөлт %", "Орлого ₮"], fx: (r) => `=B${r}*C${r}*(1-D${r}/100)`, rows: [["Дэвтэр", 2500, 40, 0], ["Үзэг", 800, 120, 10], ["Цүнх", 45000, 6, 15], ["Харандаа", 500, 90, 0], ["Тооны машин", 28000, 9, 5], ["Будаг", 12000, 14, 20]], max: 50000 },
  };
  const FXS = { SUM: "SUM — нийлбэр", AVERAGE: "AVERAGE — дундаж", MAX: "MAX — хамгийн их", MIN: "MIN — хамгийн бага", COUNT: "COUNT — тоо", RANGE: "MAX − MIN — далайц", IF: "IF(AVERAGE > MAX/2; …)" };
  const COLS = "ABCDE";
  let data = [], raw = {}, val = {}, nr = 0, fxS = "", fxA = "", edits = 0, shown = [], tgt = [], kind = "bar";
  const ds = () => DS[X.p.ds], col = () => +X.p.col;
  function load() { data = ds().rows.map((r) => r.slice()); edits = 0; }
  function recalc() {
    const d = ds(), rows = data.slice(), sc = +X.p.scol, so = X.p.sort; nr = rows.length;
    raw = {}; d.head.forEach((h, i) => (raw[COLS[i] + 1] = h));
    const tmp = rows.map((r, i) => ({ r, i })); if (so !== "none") { const v0 = sheetCalc(Object.assign({}, ...rows.map((r, i) => ({ ["A" + (i + 2)]: r[0], ["B" + (i + 2)]: r[1], ["C" + (i + 2)]: r[2], ["D" + (i + 2)]: r[3], ["E" + (i + 2)]: d.fx(i + 2) })))); tmp.sort((a, b) => (v0[COLS[sc] + (a.i + 2)] - v0[COLS[sc] + (b.i + 2)]) * (so === "asc" ? 1 : -1)); }
    tmp.forEach(({ r }, i) => { const n = i + 2; raw["A" + n] = r[0]; raw["B" + n] = r[1]; raw["C" + n] = r[2]; raw["D" + n] = r[3]; raw["E" + n] = d.fx(n); });
    const tr = nr + 2; raw["A" + tr] = "Нийт"; for (let c = 1; c <= 4; c++) raw[COLS[c] + tr] = `=SUM(${COLS[c]}2:${COLS[c]}${nr + 1})`;
    const rg = `${COLS[col()]}2:${COLS[col()]}${nr + 1}`, f = X.p.fx; fxS = f === "RANGE" ? `=MAX(${rg})-MIN(${rg})` : f === "IF" ? `=IF(AVERAGE(${rg})>MAX(${rg})/2,"Дунджаас дээш","Тэгш бус")` : `=${f}(${rg})`;
    fxA = "B" + (nr + 4); raw["A" + (nr + 4)] = "Томьёо:"; raw[fxA] = fxS; val = sheetCalc(raw);
    tgt = Array.from({ length: nr }, (_, i) => +val[COLS[col()] + (i + 2)] || 0); kind = X.p.chart; sync3();
    X.bars(tgt.map((v, i) => [String(raw["A" + (i + 2)]), v, PALC[i % 10]])); X.chartCfg({ x: d.head[0], y: d.head[col()] }); D.dirty();
  }
  const fmtV = (v) => typeof v === "number" ? (Math.abs(v) >= 1000 ? Math.round(v).toLocaleString("en-US").replace(/,/g, " ") : String(+v.toFixed(2))) : v === true ? "ҮНЭН" : v === false ? "ХУДАЛ" : String(v ?? "");
  /* ---- 3D график ---- */
  const base = X.rbox(6.6, 0.12, 4.6, 0.05, "#1f2937", { r: 0.6 }); X.add(base, 3.3, 0, 0.3); X.tag(base, "3D график — сонгосон баганын утгууд");
  const cg = new T.Group(); X.add(cg, 3.3, 0.12, 0.3);
  const back = bx(6.2, 3.3, 0.06, "#f1f5f9", { r: 0.8 }, 0, 1.65, -2.0); cg.add(back); for (let i = 1; i <= 4; i++) cg.add(bx(6.2, 0.015, 0.02, "#94a3b8", null, 0, i * 0.7, -1.96));
  const bars = Array.from({ length: 8 }, (_, i) => { const m = X.box(0.56, 1, 0.56, X.mat(PALC[i], { r: 0.45 })); cg.add(m); return m; });
  const pts = Array.from({ length: 8 }, (_, i) => { const m = X.sphere(0.13, "#e11d48", { r: 0.3 }); cg.add(m); return m; }), rods = Array.from({ length: 7 }, () => { const m = rod(X, 0.045, "#e11d48", { r: 0.4 }); cg.add(m); return m; });
  const NW = 72, pie = new T.InstancedMesh(new T.CylinderGeometry(1.75, 1.75, 0.45, 2, 1, false, 0, TAU / NW), new T.MeshStandardMaterial({ roughness: 0.5 }), NW); pie.position.set(0, 0.3, -0.1); pie.frustumCulled = false; cg.add(pie);
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), one = new T.Vector3(1, 1, 1), yAx = new T.Vector3(0, 1, 0), pc = PALC.map((c) => X.col(c));
  const lbs = Array.from({ length: 8 }, () => X.label("", [0, 0, 0])); const lbo = Array.from({ length: 8 }, () => { const o = new T.Object3D(); cg.add(o); return o; }); lbs.forEach((l, i) => { l.obj = lbo[i]; l.pos = null; });
  function sync3() {
    const n = nr, pieOn = kind === "pie"; bars.forEach((m, i) => (m.visible = kind === "bar" && i < n)); pts.forEach((m, i) => (m.visible = kind === "line" && i < n)); rods.forEach((m, i) => (m.visible = kind === "line" && i < n - 1)); pie.visible = pieOn;
    while (shown.length < 8) shown.push(0); lbs.forEach((l, i) => l.show(i < n));
    if (pieOn) { const tot = tgt.reduce((s, v) => s + Math.abs(v), 0) || 1; let acc = 0, w = 0; tgt.forEach((v, i) => { const a0 = acc / tot * TAU; acc += Math.abs(v); const a1 = acc / tot * TAU, mid = (a0 + a1) / 2, k1 = i === n - 1 ? NW : Math.round(a1 / TAU * NW);
        for (; w < k1; w++) { q4.setFromAxisAngle(yAx, w * TAU / NW); v3.set(Math.sin(mid) * 0.12, i * 0.0, Math.cos(mid) * 0.12); m4.compose(v3, q4, one); pie.setMatrixAt(w, m4); pie.setColorAt(w, pc[i % 10]); }
        lbo[i].position.set(Math.sin(mid) * 1.45, 0.75, -0.1 + Math.cos(mid) * 1.45); lbs[i].set(`${raw["A" + (i + 2)]} ${(Math.abs(v) / tot * 100).toFixed(0)}%`); });
      pie.instanceMatrix.needsUpdate = true; if (pie.instanceColor) pie.instanceColor.needsUpdate = true; }
  }
  function anim3(dt) {
    if (kind === "pie") return; const n = nr, mx = Math.max(1e-9, ...tgt.map(Math.abs)), sp = Math.min(0.8, 5.6 / n); let moved = false;
    for (let i = 0; i < n; i++) { const d = tgt[i] - shown[i]; if (Math.abs(d) > mx * 1e-4) { shown[i] += d * Math.min(1, dt * 6); moved = true; } else shown[i] = tgt[i]; }
    if (!moved && anim3.k === kind + n + X.p.ds + X.p.col + X.p.sort + edits) return; anim3.k = moved ? "" : kind + n + X.p.ds + X.p.col + X.p.sort + edits;
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * sp, h = Math.max(0.02, Math.abs(shown[i]) / mx * 2.7);
      if (kind === "bar") { bars[i].position.set(x, 0, 0.2); bars[i].scale.set(sp / 0.8, h, 1); } else { pts[i].position.set(x, h, 0.2); if (i) rods[i - 1].setAB([(i - 1 - (n - 1) / 2) * sp, Math.max(0.02, Math.abs(shown[i - 1]) / mx * 2.7), 0.2], [x, h, 0.2]); }
      lbo[i].position.set(x, h + 0.25, 0.2); lbs[i].set(fmtV(+(+shown[i]).toPrecision(4))); }
  }
  D.draw = (c, W, H) => {
    c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); c.fillStyle = "#166534"; c.fillRect(0, 0, W, 36); tx(c, "▦ " + ds().n + ".xlsx", 14, 18, { s: 17, w: 700, c: "#fff" });
    c.fillStyle = "#e2e8f0"; c.fillRect(0, 36, W, 40); rr(c, 10, 42, 76, 28, 4); c.fillStyle = "#fff"; c.fill(); tx(c, fxA, 48, 56, { s: 16, w: 700, a: "center", c: "#0f172a", m: true }); tx(c, "fx", 104, 56, { s: 17, w: 700, c: "#64748b" }); rr(c, 130, 42, W - 140, 28, 4); c.fillStyle = "#fff"; c.fill(); clipTx(c, fxS, 140, 56, W - 160, { s: 17, m: true, c: "#0f172a", w: 700 });
    const rows = nr + 4, rh = Math.min(46, (H - 84 - 30) / rows), cw = [150, 180, 180, 180, 220], x0 = 46, y0 = 80, cx = [x0]; cw.forEach((w, i) => cx.push(cx[i] + w));
    c.fillStyle = "#e2e8f0"; c.fillRect(0, y0, W, 26); c.fillRect(0, y0, x0, 26 + rows * rh); for (let i = 0; i < 5; i++) tx(c, COLS[i], cx[i] + cw[i] / 2, y0 + 13, { s: 14, w: 700, a: "center", c: i === col() ? "#166534" : "#475569" });
    for (let r = 1; r <= rows; r++) { const y = y0 + 26 + (r - 1) * rh; tx(c, r, x0 / 2, y + rh / 2, { s: 13, a: "center", c: "#475569" });
      for (let i = 0; i < 5; i++) { const a = COLS[i] + r, rw = raw[a], v = val[a], isF = typeof rw === "string" && rw[0] === "=", inR = i === col() && r >= 2 && r <= nr + 1;
        c.fillStyle = a === fxA ? "#fef9c3" : r === 1 ? "#dcfce7" : inR ? "#dbeafe" : isF ? "#f1f5f9" : "#fff"; c.fillRect(cx[i], y, cw[i], rh); c.strokeStyle = "#cbd5e1"; c.lineWidth = 1; c.strokeRect(cx[i] + 0.5, y + 0.5, cw[i], rh);
        if (v === "" || v == null) continue; const num = typeof v === "number", err = typeof v === "string" && v[0] === "#";
        c.save(); c.beginPath(); c.rect(cx[i] + 2, y, (a === fxA ? cw[i] + cw[i + 1] : cw[i]) - 4, rh); c.clip(); tx(c, fmtV(v), num ? cx[i] + cw[i] - 10 : cx[i] + 10, y + rh / 2, { s: Math.min(19, rh * 0.5), w: r === 1 || r === nr + 2 || a === fxA ? 800 : 500, a: num ? "right" : "left", c: err ? "#dc2626" : isF ? "#1d4ed8" : "#0f172a", m: num }); c.restore(); }
      if (r >= 2 && r <= nr + 1 && r - 1 === +X.p.erow && col() < 4) { c.strokeStyle = "#f59e0b"; c.lineWidth = 3; c.strokeRect(cx[col()] + 1.5, y + 1.5, cw[col()] - 3, rh - 3); } }
    c.strokeStyle = "#16a34a"; c.lineWidth = 2.5; c.strokeRect(cx[col()], y0 + 26 + rh, cw[col()], nr * rh);
    tx(c, `Цэнхэр тоо — томьёогоор тооцсон нүд (жишээ: E2 ${raw.E2})`, 14, H - 16, { s: 14, c: "#475569" });
  };
  return {
    title: "Хүснэгт, график: нүдний хаяг, томьёо, функц, эрэмбэлэлт, диаграмм",
    goal: "Хүснэгтийн нүдний хаяг (B2), муж (B2:B7), томьёо (=B2+C2), SUM, AVERAGE, MAX, MIN, COUNT, IF функцийг хэрэглэж өгөгдлийг боловсруулах; утга өөрчлөгдөхөд томьёо автоматаар дахин тооцогдохыг ажиглах; өгөгдлийг эрэмбэлж, баганан, шугаман, дугуй диаграммаар дүрслэх.",
    kit: ["Хүснэгтийн программ (томьёоны хөдөлгүүртэй)", "4 өгөгдлийн багц: зардал, дүн, цаг агаар, борлуулалт", "3D диаграммын тавцан: багана, шугам, дугуй"],
    theory: "<p><b>Нүдний хаяг</b> = баганын үсэг + мөрийн дугаар (B2). <b>Муж</b> — B2:B7. <b>Томьёо</b> «=» тэмдгээр эхэлнэ: <code>=B2+C2+D2</code>, <code>=B2*C2*(1-D2/100)</code>.</p><p><b>Функц:</b> <code>SUM(муж)</code> нийлбэр, <code>AVERAGE</code> дундаж = нийлбэр / тоо, <code>MAX</code>, <code>MIN</code>, <code>COUNT</code> — тоон нүдний тоо, <code>IF(нөхцөл, үнэн бол, худал бол)</code>.</p><p>Эх нүдний утга өөрчлөгдөхөд түүнээс хамаарах бүх томьёо <b>автоматаар дахин тооцогдоно</b>.</p><p><b>Диаграмм сонгох:</b> баганан — утгуудыг харьцуулах; шугаман — цаг хугацааны өөрчлөлт; дугуй — бүхлийн хувь хэмжээ (нийлбэр нь утга учиртай үед).</p>",
    steps: ["Өгөгдлийн багцаа сонгож баганын гарчиг, томьёотой (цэнхэр) нүднүүдийг ажиглана", "Багана ба функцээ сонгож үр дүнг гараар тооцож шалгана", "Засах мөр, шинэ утгаа сонгож «Утга оруулах» — аль нүднүүд дахин тооцогдохыг харна", "Өгөгдлөө өсөх/буурах дарааллаар эрэмбэлнэ", "Баганан, шугаман, дугуй диаграммыг сольж аль нь энэ өгөгдөлд тохирохыг дүгнэнэ", "Үр дүнгээ «Бүртгэх»"],
    params: [
      { k: "ds", n: "Өгөгдлийн багц", opts: Object.entries(DS).map(([k, d]) => [k, d.n]), v: "cost" },
      { k: "col", n: "Багана (томьёо, график)", opts: [[1, "B багана"], [2, "C багана"], [3, "D багана"], [4, "E багана (томьёотой)"]], v: 1 },
      { k: "fx", n: "Нийлбэр нүдний функц", opts: Object.entries(FXS), v: "SUM" },
      { k: "chart", n: "Диаграмм", opts: [["bar", "Баганан"], ["line", "Шугаман"], ["pie", "Дугуй"]], v: "bar" },
      { k: "sort", n: "Эрэмбэлэх", opts: [["none", "— (анхны дараалал)"], ["asc", "Өсөхөөр ↑"], ["desc", "Буурахаар ↓"]], v: "none" },
      { k: "scol", n: "Эрэмбэлэх багана", opts: [[1, "B"], [2, "C"], [3, "D"], [4, "E"]], v: 1 },
      { k: "erow", n: "Засах мөр (өгөгдлийн №)", min: 1, max: 7, step: 1, v: 1 },
      { k: "eval", n: "Шинэ утга (хамгийн ихийн %)", u: "%", min: 0, max: 100, step: 1, v: 50 },
    ],
    actions: [{ k: "set", n: "Утга оруулах", pri: true, icon: "rec" }, { k: "undo", n: "Анхны өгөгдөл", icon: "reset" }, { k: "rec", n: "Бүртгэх", icon: "plus" }],
    chart: { x: "Мөр", y: "Утга" },
    cols: ["Өгөгдөл", "Томьёо", "Үр дүн", "Эрэмбэ", "Диаграмм", "Засвар"],
    view: { pos: [0.2, 8.4, 18.0], target: [0.2, 1.6, 0] },
    reset() { load(); shown = []; recalc(); X.result(null); X.step(0); },
    onParam(k) { if (k === "ds") { load(); shown = []; } recalc(); if (k === "col" || k === "fx") { X.step(1); X.result(`<code>${fxA}: ${fxS.replace(/</g, "&lt;")}</code> = <b>${fmtV(val[fxA])}</b>`); } if (k === "sort" || k === "scol") X.step(3); if (k === "chart") X.step(4); },
    onAction(k) {
      if (k === "set") { const c = col(), r = Math.min(+X.p.erow, nr); if (c === 4) return X.note("E багана томьёотой — эх утгыг (B–D) өөрчилбөл өөрөө дахин тооцогдоно", true);
        const name = raw["A" + (r + 1)], row = data.find((d) => d[0] === name), old = row[c], nv = Math.round(ds().max * +X.p.eval / 100), before = { ...val }; row[c] = nv; edits++; recalc();
        const ch = Object.keys(val).filter((a) => typeof raw[a] === "string" && raw[a][0] === "=" && val[a] !== before[a]); X.step(2);
        X.result(`${COLS[c]}${r + 1} («${name}»): ${old} → <b>${nv}</b>. Дахин тооцогдсон томьёоны нүд: <b>${ch.join(", ") || "байхгүй"}</b>. ${fxA} = ${fmtV(val[fxA])}.`); }
      else if (k === "undo") { load(); recalc(); X.note("Анхны өгөгдлийг сэргээлээ"); }
      else if (k === "rec") { X.row([ds().n, fxS, fmtV(val[fxA]), X.p.sort === "none" ? "—" : COLS[+X.p.scol] + (X.p.sort === "asc" ? " ↑" : " ↓"), { bar: "баганан", line: "шугаман", pie: "дугуй" }[X.p.chart], edits]); X.step(5); }
    },
    tick(dt) { anim3(dt); },
    read: () => [["Нүд " + fxA, fmtV(val[fxA])], ["Томьёо", fxS.length > 26 ? fxS.slice(0, 25) + "…" : fxS], ["Мөр", nr], ["Засвар", edits]],
    snap: () => ({ d: data }), load(s) { if (s && s.d && s.d.length === data.length) { data = s.d.map((r) => r.slice()); recalc(); } },
  };
};

L.sim("code", (X, mode) => {
  const LAY = {
    pc: { title: "Угсарч буй компьютерын дэлгэц", mx: -5.0, mz: -2.0, kb: false, mw: 4.8, mh: 3.0 }, flow: { title: "Алгоритмын гүйцэтгэл", mx: -5.35, mz: -1.2, mw: 4.6, mh: 2.9, mr: 0.3, kb: false },
    block: { title: "Блок программ", mx: -4.7, mz: -1.6, mr: 0.2, kx: -4.5, kz: 1.6, mouse: false }, py: { title: "Python — main.py", mx: -4.75, mz: -1.6, mr: 0.15, kx: -4.7, kz: 1.7, mouse: false },
    web: { title: "Хөтөч — хуудасны үр дүн", mx: 0.9, mz: -1.75, mw: 5.0, mh: 3.1, kx: 0.4, kz: 1.4, mouse: false }, db: { title: "SQL консол", mx: -4.6, mz: -1.5, mw: 5.6, mh: 3.5, mr: 0.2, kx: -4.6, kz: 2.2, mouse: false },
    net: { title: "Сүлжээний шинжлүүр", mx: -2.9, mz: -2.5, mw: 4.8, mh: 3.0, kb: false }, pass: { title: "Нууц үгийн шинжилгээ", mx: -4.9, mz: -1.5, mr: 0.25, kx: -4.8, kz: 1.9, mouse: false }, sheet: { title: "Хүснэгт", mx: -4.6, mz: -1.5, mw: 5.6, mh: 3.5, mr: 0.2, kx: -4.6, kz: 2.2, mouse: false },
  };
  const D = desk(X, LAY[mode] || {}), inst = (M[mode] || M.pc)(X, D);
  const tk = inst.tick, oa = inst.onAction, op = inst.onParam;
  inst.tick = (dt, t) => { tk?.(dt, t); D.tick(dt); };
  inst.onAction = (k, down) => { if (down !== false) D.poke(); oa?.(k, down); D.dirty(); };
  inst.onParam = (k, v) => { op?.(k, v); D.dirty(); };
  return inst;
});
})();
