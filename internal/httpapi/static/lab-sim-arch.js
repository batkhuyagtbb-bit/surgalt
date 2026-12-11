/* surgalt.mn — лабораторийн хөдөлгүүр «arch»: архитектур (их сургуулийн түвшин, 6 горим).
   mass     — барилгын параметрт масс загвар: ул мөр, давхар, дээвэр, фасадын WWR, чиглэл → GFA, V, A/V, FAR, нягтрал
   draw     — 2 давхар барилгын загвар, хэвтээ/босоо зүсэлт (clipping) → план, фасад, огтлолын зураг (масштаб, формат), асуулт
   maquette — макетын эд ангийг дэлгэж лазер зүсэгчийн 600×400 мм хуудсанд байрлуулах, зүсэх, угсрах; хугацаа, зардал
   land     — ландшафтын төлөвлөлт: мод бут (монгол зүйлүүд), хучилт, ургалт, зуны үдийн сүүдэр, урсац Q = C·i·A, усалгаа (ET)
   walk     — нийтийн барилгаар нэгдүгээр биеэр аялах, тэргэнцэртэй хэрэглэгч, хүртээмжийн шалгуурууд геометрээс
   egress   — сургуулийн давхрын нүүлгэн шилжүүлэлт: нийгмийн хүчний загвар (Helbing), гарцын урсгал, нягтрал, SFPE харьцуулалт
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Канвасыг зөвхөн өөрчлөгдсөн үед дахин зурна; кадр бүрт геометр/материал үүсгэхгүй. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const TAU = Math.PI * 2, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const every = (hz) => { let a = 1e9; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const sp3 = (v, d = 0) => { if (!isFinite(v)) return "—"; const s = Math.abs(v).toFixed(d), [i, f] = s.split("."); return (v < 0 ? "−" : "") + i.replace(/\B(?=(\d{3})+$)/g, " ") + (f ? "." + f : ""); };
const fx = (v, d = 1) => (isFinite(v) ? (+v).toFixed(d) : "—");
const rng = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };

/* ---------- 2D канвас ---------- */
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return [cv, cv.getContext("2d")]; };
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; if (o.halo) { c.strokeStyle = o.halo; c.lineWidth = o.hw || 4; c.lineJoin = "round"; c.strokeText(s, x, y); } c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function line(c, x1, y1, x2, y2, w, col, dash) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineWidth = w; c.strokeStyle = col; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]); }
// 45°-ын зураасан штрих (ГОСТ 2.306: тоосго, чулуу — 45° шугам)
function hatchPat(c, step, col, bg, w = 1.4, ang = 1) {
  const n = Math.max(4, Math.round(step)), [pc, p] = canvas(n, n);
  if (bg) { p.fillStyle = bg; p.fillRect(0, 0, n, n); }
  p.strokeStyle = col; p.lineWidth = w; p.beginPath();
  if (ang > 0) { p.moveTo(-1, n + 1); p.lineTo(n + 1, -1); p.moveTo(-1 - n, n + 1); p.lineTo(1, -1); p.moveTo(n - 1, n + 1); p.lineTo(2 * n + 1, -1); }
  else { p.moveTo(-1, -1); p.lineTo(n + 1, n + 1); p.moveTo(-1 - n, -1); p.lineTo(1, n + 1); p.moveTo(n - 1, -1); p.lineTo(2 * n + 1, n + 1); }
  p.stroke(); return c.createPattern(pc, "repeat");
}

/* ---------- 3D туслах ---------- */
const ctex = (X, cv, rep) => { const t = new X.T.CanvasTexture(cv); t.encoding = X.T.sRGBEncoding; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = X.T.RepeatWrapping; return t; };
// own — энэ туршилтын өөрийн материал (өнгө нь өөрчлөгдөж болно; clip — зүсэх хавтгайнууд)
const own = (X, hex, o = {}) => {
  const m = new X.T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.6, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = o.side === "back" ? X.T.BackSide : X.T.DoubleSide;
  if (o.map) m.map = o.map; if (o.vc) m.vertexColors = true;
  if (o.clip) { m.clippingPlanes = o.clip; m.clipShadows = true; }
  if (o.tmp) m.userData.tmp = true; return m;
};
const basic = (X, o = {}) => { const tr = o.op != null || !!o.tr; const m = new X.T.MeshBasicMaterial({ color: X.col(o.c || "#ffffff"), map: o.map || null, transparent: tr, opacity: o.op ?? 1, side: o.side ? X.T.DoubleSide : X.T.FrontSide, depthWrite: !tr, toneMapped: false }); if (o.tmp) m.userData.tmp = true; return m; };
const flat = (X, w, d, m) => { const p = new X.T.Mesh(new X.T.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; return p; };
const shadow = (o, cast = true, recv = true) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = cast && !m.material.transparent; m.receiveShadow = recv; } }); return o; };
// Бүлгийг цэвэрлэх: геометрийг устгаж, userData.tmp материалыг чөлөөлнө (хуваалцсан материалд хүрэхгүй)
function clearGroup(grp) {
  for (let i = grp.children.length - 1; i >= 0; i--) {
    const o = grp.children[i]; grp.remove(o);
    o.traverse((m) => { m.geometry?.dispose?.(); for (const mm of [].concat(m.material || [])) if (mm && mm.userData?.tmp && !mm.userData?.shared) { mm.map?.dispose?.(); mm.dispose(); } });
  }
}
// Олон геометрийг нэг болгох (индексгүй, position/normal/uv)
function mergeGeos(T, geos) {
  let n = 0; const parts = geos.map((g) => { const ng = g.index ? g.toNonIndexed() : g; n += ng.attributes.position.count; return ng; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const g of parts) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += c; }
  for (const g of geos) g.dispose(); for (const g of parts) if (!geos.includes(g)) g.dispose();
  const out = new T.BufferGeometry(); out.setAttribute("position", new T.BufferAttribute(pos, 3)); out.setAttribute("normal", new T.BufferAttribute(nor, 3)); out.setAttribute("uv", new T.BufferAttribute(uv, 2));
  out.computeBoundingSphere(); return out;
}
const boxAt = (T, w, h, d, x, y, z) => { const g = new T.BoxGeometry(Math.max(1e-3, w), Math.max(1e-3, h), Math.max(1e-3, d)); g.translate(x, y + h / 2, z); return g; };
// Модны энгийн загвар (суурь y=0): {g, trunk, crown}
function simpleTree(X, h, r, crownCol = "#4d7c2f", trunkCol = "#6b4f36", shape = "ball") {
  const g = new X.T.Group(), tr = X.cyl(r * 0.12, r * 0.16, h * 0.45, trunkCol, { r: 0.9, seg: 8 }); g.add(tr);
  const cr = shape === "cone" ? new X.T.Mesh(new X.T.ConeGeometry(r, h * 0.75, 10), X.mat(crownCol, { flat: true, r: 0.9 })) : X.sphere(r, crownCol, { seg: 10, flat: true, r: 0.9 });
  cr.position.y = shape === "cone" ? h * 0.25 + h * 0.375 : h - r; if (shape !== "cone") cr.scale.y = 1.15; g.add(cr); return g;
}

const MODES = {};

/* ======================= mass — барилгын параметрт масс загвар ======================= */
MODES.mass = (X) => {
  const T = X.T, S = 0.1, PY = 0.22, MX = 8, MZ = 6, SB = 6;
  const SITES = { a: ["70 × 50 м (3 500 м²)", 70, 50], b: ["90 × 50 м (4 500 м²)", 90, 50], c: ["60 × 40 м (2 400 м²)", 60, 40] };
  const SHN = { rect: "Тэгш өнцөгт", L: "Г хэлбэр", U: "П хэлбэр", court: "Дотор хашаатай" };
  const RFN = { flat: "Хавтгай (парапеттай)", gable: "Хоёр налуу 30°", hip: "Дөрвөн налуу 30°", shed: "Нэг налуу 12°" };
  const KN = (n) => n >= 16 ? 0.25 : n >= 10 ? 0.29 : n >= 6 ? 0.32 : n === 5 ? 0.36 : n === 4 ? 0.43 : n === 3 ? 0.54 : 0.61;
  const BAY = 3.0, SILL = 0.9;

  /* ---- 3D: эргэдэг тавцан, макетын суурь ---- */
  X.add(X.cyl(2.5, 2.65, 0.1, "#334155", { m: 0.45, r: 0.35, seg: 48 }), 0, 0, 0);
  X.tag(X.add(X.cyl(2.66, 2.66, 0.02, "#cbd5e1", { m: 0.8, r: 0.25, seg: 48 }), 0, 0.04, 0), "Эргэдэг тавцан — «Эргүүлэх» товчоор загварыг тойруулан харна");
  const turn = new T.Group(); turn.position.y = 0.1; X.g.add(turn);
  const siteG = new T.Group(); turn.add(siteG);
  const bm = new T.Group(); bm.position.y = PY; bm.scale.set(S, S, S); turn.add(bm);
  const anH = new T.Object3D(), anS = new T.Object3D(), anN = new T.Object3D(); turn.add(anH, anS, anN);
  const lbH = X.label("", anH), lbS = X.label("", anS); X.label("Хойд", anN);
  // фасадын текстур: фасадын ангилал (Урд, Хойд, Зүүн/Баруун) бүрт нэг модуль (3 м × давхрын өндөр)
  const FT = ["S", "N", "EW"].map(() => { const [cv, c] = canvas(256, 256); return { cv, c, tex: ctex(X, cv, true) }; });
  const wallM = FT.map((f) => own(X, "#ffffff", { map: f.tex, r: 0.7 }));
  const plainM = own(X, "#f1eee8", { r: 0.75 }), roofM = { flat: own(X, "#b9bec5", { r: 0.9 }), pitched: own(X, "#8f4a3b", { r: 0.55, m: 0.25 }), shed: own(X, "#5f6b78", { r: 0.5, m: 0.35 }) };
  const parM = own(X, "#e7e3dc", { r: 0.8 });
  let siteTex = null, siteCv = null;

  const state = { geo: null, m: null, spin: false, dirtyTex: true, dirtyGeo: true, dirtySite: true, opt: null };
  const site = () => SITES[X.p.site] || SITES.a;

  function drawFacade(k, wwr) {
    const f = FT[k], c = f.c, fh = +X.p.fh, sx = 256 / BAY, sy = 256 / fh;
    c.fillStyle = "#f3f0ea"; c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#e4dfd6"; c.fillRect(0, 256 - 0.32 * sy, 256, 0.32 * sy); // хучилтын тууз
    const Aw = wwr / 100 * BAY * fh; let wh = Math.max(0.6, fh - SILL - 0.4), ww = Aw / wh, sill = SILL;
    if (ww > BAY - 0.2) { ww = BAY - 0.2; wh = Math.min(fh - 0.35, Aw / ww); sill = Math.max(0.1, fh - 0.35 - wh); }
    if (Aw <= 0.01) { f.tex.needsUpdate = true; return; }
    const x = (BAY - ww) / 2 * sx, y = 256 - (sill + wh) * sy, w = ww * sx, h = wh * sy;
    c.fillStyle = "#2f3e4e"; c.fillRect(x - 3, y - 3, w + 6, h + 6);
    const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, "#9fb9d0"); g.addColorStop(0.55, "#58789a"); g.addColorStop(1, "#3d5875"); c.fillStyle = g; c.fillRect(x, y, w, h);
    c.fillStyle = "#2f3e4e"; const nm = Math.max(1, Math.round(ww / 1.2)); for (let i = 1; i < nm; i++) c.fillRect(x + w * i / nm - 1.5, y, 3, h);
    c.fillStyle = "rgba(255,255,255,.22)"; c.beginPath(); c.moveTo(x + w * 0.1, y + h); c.lineTo(x + w * 0.35, y); c.lineTo(x + w * 0.5, y); c.lineTo(x + w * 0.25, y + h); c.fill();
    f.tex.needsUpdate = true;
  }
  function buildSite() {
    clearGroup(siteG); siteTex?.dispose();
    const [, Ls, Ws] = site(), Wp = Ls + 2 * MX, Dp = Ws + 2 * MZ, k = 10;
    const board = X.rbox(Wp * S, PY, Dp * S, 0.05, "#c8a57a", { r: 0.7 }); siteG.add(board);
    const [cv, c] = canvas(Math.round(Wp * k), Math.round(Dp * k)); siteCv = cv;
    const P = (x, z) => [(x + Wp / 2) * k, (z + Dp / 2) * k];
    c.fillStyle = "#a9c58a"; c.fillRect(0, 0, cv.width, cv.height);
    // зам (урд), явган хүний зам
    c.fillStyle = "#6b7280"; c.fillRect(0, (Dp - MZ + 1.5) * k, cv.width, (MZ - 1.5) * k);
    for (let x = 0; x < Wp; x += 6) c.fillStyle = "#f8fafc", c.fillRect(x * k, (Dp - MZ / 2 + 0.6) * k, 3 * k, 0.25 * k);
    c.fillStyle = "#d6d3d1"; c.fillRect(0, (Dp - MZ) * k, cv.width, 1.5 * k);
    // талбай: зүлэг, кадастрын хил, барилгын шугам
    let [x0, z0] = P(-Ls / 2, -Ws / 2); c.fillStyle = "#b9d39a"; c.fillRect(x0, z0, Ls * k, Ws * k);
    c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.setLineDash([18, 6, 4, 6]); c.strokeRect(x0, z0, Ls * k, Ws * k);
    c.strokeStyle = "#2563eb"; c.lineWidth = 2; c.setLineDash([10, 8]); c.strokeRect(x0 + SB * k, z0 + SB * k, (Ls - 2 * SB) * k, (Ws - 2 * SB) * k); c.setLineDash([]);
    txt(c, "Кадастрын хил", x0 + 6, z0 - 12, { f: F(15), c: "#b91c1c" });
    txt(c, `Барилгын шугам (${SB} м)`, x0 + SB * k + 6, z0 + SB * k + 14, { f: F(14), c: "#1d4ed8" });
    // хойд зүгийн сум, масштабын шугам
    const [nx, nz] = P(Ls / 2 + MX / 2, -Ws / 2 - MZ / 2 + 1.2);
    c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(nx, nz - 26); c.lineTo(nx + 11, nz + 12); c.lineTo(nx, nz + 5); c.lineTo(nx - 11, nz + 12); c.closePath(); c.fill();
    txt(c, "Х", nx, nz + 26, { f: F(18, 800), a: "center" });
    const [sx0, sz0] = P(-Ls / 2 - MX + 1, -Ws / 2 - MZ + 2.5);
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? "#f8fafc" : "#0f172a"; c.fillRect(sx0 + i * 5 * k, sz0, 5 * k, 0.6 * k); }
    c.strokeStyle = "#0f172a"; c.lineWidth = 1; c.strokeRect(sx0, sz0, 20 * k, 0.6 * k);
    txt(c, "0", sx0, sz0 + 14, { f: F(12), a: "center" }); txt(c, "20 м · М 1:100", sx0 + 20 * k, sz0 + 14, { f: F(12), a: "left" });
    siteTex = ctex(X, cv);
    const gm = own(X, "#ffffff", { map: siteTex, r: 0.95, tmp: true }); const gp = flat(X, Wp * S, Dp * S, gm); gp.position.y = PY + 0.002; siteG.add(gp);
    // зам дагуух мод (захын зайд)
    const r = rng(7);
    for (let x = -Wp / 2 + 3; x < Wp / 2 - 2; x += 9) { const t = simpleTree(X, 0.75 + r() * 0.25, 0.22 + r() * 0.06, r() < 0.5 ? "#4d7c2f" : "#5b8a32"); t.position.set(x * S, PY, (Ws / 2 + 0.9) * S); siteG.add(t); }
    for (let x = -Wp / 2 + 5; x < Wp / 2 - 2; x += 11) { const t = simpleTree(X, 0.85 + r() * 0.3, 0.26, "#2f5d3a", "#7c4a2d", "cone"); t.position.set(x * S, PY, (-Ws / 2 - MZ / 2) * S); siteG.add(t); }
    shadow(siteG); gp.castShadow = false;
    anS.position.set((-Ls / 2 - MX * 0.4) * S, PY + 0.05, (Ws / 2 + MZ) * S); lbS.set(`Талбай ${site()[0]}`);
    anN.position.set((Ls / 2 + MX / 2) * S, PY + 0.25, (-Ws / 2 - MZ / 2 + 1.2) * S);
  }
  // Ул мөрийн геометр (м, төв нь 0): цагираг (outline) ба далавч (тэгш өнцөгт)
  function footprint() {
    const shape = X.p.shape, L = +X.p.L, W = +X.p.W, x0 = -L / 2, x1 = L / 2, z0 = -W / 2, z1 = W / 2;
    let d = +X.p.d, note = "";
    const maxD = shape === "L" ? Math.min(L, W) - 4 : shape === "U" ? Math.min((L - 6) / 2, W - 4) : shape === "court" ? Math.min((L - 6) / 2, (W - 6) / 2) : W;
    if (shape !== "rect") { const dd = clamp(d, 4, Math.max(4, maxD)); if (dd !== d) note = `корпусын гүнийг ${fx(dd, 1)} м болгож хязгаарлав`; d = dd; } else d = W;
    let rings, wings, Af;
    if (shape === "L") { rings = [[[x0, z0], [x0 + d, z0], [x0 + d, z1 - d], [x1, z1 - d], [x1, z1], [x0, z1]]]; wings = [[x0, z1 - d, x1, z1], [x0, z0, x0 + d, z1]]; Af = L * d + (W - d) * d; }
    else if (shape === "U") { rings = [[[x0, z0], [x0 + d, z0], [x0 + d, z1 - d], [x1 - d, z1 - d], [x1 - d, z0], [x1, z0], [x1, z1], [x0, z1]]]; wings = [[x0, z1 - d, x1, z1], [x0, z0, x0 + d, z1], [x1 - d, z0, x1, z1]]; Af = L * d + 2 * (W - d) * d; }
    else if (shape === "court") { rings = [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]], [[x0 + d, z0 + d], [x0 + d, z1 - d], [x1 - d, z1 - d], [x1 - d, z0 + d]]]; wings = [[x0, z0, x1, z0 + d], [x0, z1 - d, x1, z1], [x0, z0, x0 + d, z1], [x1 - d, z0, x1, z1]]; Af = L * W - Math.max(0, L - 2 * d) * Math.max(0, W - 2 * d); }
    else { rings = [[[x0, z0], [x1, z0], [x1, z1], [x0, z1]]]; wings = [[x0, z0, x1, z1]]; Af = L * W; }
    // чиглэл: гадна цагираг CCW (x,z), дотор нь CW → гадагш нормаль (dz, −dx)
    rings.forEach((rg, i) => { let a = 0; for (let j = 0; j < rg.length; j++) { const p = rg[j], q = rg[(j + 1) % rg.length]; a += p[0] * q[1] - q[0] * p[1]; } if ((i === 0) !== (a > 0)) rg.reverse(); });
    return { rings, wings, Af, d, note, L, W };
  }
  const pitch = () => X.p.roof === "shed" ? 12 * D2R : 30 * D2R;
  function wingH(wg, x, z) {
    const [x0, z0, x1, z1] = wg; if (x < x0 - 1e-9 || x > x1 + 1e-9 || z < z0 - 1e-9 || z > z1 + 1e-9) return -1;
    const roof = X.p.roof; if (roof === "flat") return 0;
    const ax = x1 - x0 >= z1 - z0, w = ax ? x1 - x0 : z1 - z0, d = ax ? z1 - z0 : x1 - x0, u = ax ? x - (x0 + x1) / 2 : z - (z0 + z1) / 2, v = ax ? z - (z0 + z1) / 2 : x - (x0 + x1) / 2, tp = Math.tan(pitch());
    if (roof === "gable") return tp * (d / 2 - Math.abs(v));
    if (roof === "hip") return tp * Math.max(0, Math.min(d / 2 - Math.abs(v), w / 2 - Math.abs(u)));
    return tp * (d / 2 - v);
  }
  const roofAt = (fp, x, z) => { let h = -1; for (const w of fp.wings) h = Math.max(h, wingH(w, x, z)); return h; };
  function roofGeo(kind, w, d, hr) {
    const R = [], Wl = [], P = (a) => a, tri = (arr, a, b, c) => arr.push(...a, ...b, ...c);
    const a = [-w / 2, 0, -d / 2], b = [w / 2, 0, -d / 2], c = [w / 2, 0, d / 2], e = [-w / 2, 0, d / 2];
    if (kind === "gable" || kind === "hip") {
      const ins = kind === "hip" ? d / 2 : 0, r1 = [-w / 2 + ins, hr, 0], r2 = [w / 2 - ins, hr, 0];
      tri(R, a, r1, r2); tri(R, a, r2, b); tri(R, e, c, r2); tri(R, e, r2, r1);
      const side = kind === "hip" ? R : Wl; tri(side, a, e, r1); tri(side, b, r2, c);
    } else {
      const A = [-w / 2, hr, -d / 2], B = [w / 2, hr, -d / 2];
      tri(R, e, c, B); tri(R, e, B, A); tri(Wl, a, A, B); tri(Wl, a, B, b); tri(Wl, a, e, A); tri(Wl, b, B, c);
    }
    P(0); const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(R.concat(Wl), 3));
    g.addGroup(0, R.length / 3, 0); if (Wl.length) g.addGroup(R.length / 3, Wl.length / 3, 1); g.computeVertexNormals(); return g;
  }
  // Фасадын ангилал: эргүүлсний дараах гадагш нормалийн азимут (0 = хойд, 90 = зүүн)
  const phi = () => -(+X.p.orient) * D2R;
  function facadeCls(nx, nz) { const f = phi(), x = nx * Math.cos(f) + nz * Math.sin(f), z = -nx * Math.sin(f) + nz * Math.cos(f); const az = (Math.atan2(x, -z) * R2D + 360) % 360; return { cls: az >= 135 && az < 225 ? 0 : az >= 315 || az < 45 ? 1 : 2, az }; }
  const wwrOf = (k) => k === 0 ? +X.p.wwrS : k === 1 ? +X.p.wwrN : +X.p.wwrE;

  function compute() {
    const fp = footprint(), n = +X.p.floors, fh = +X.p.fh, H = n * fh, [, Ls, Ws] = site();
    let P = 0, Aw = 0, Agab = 0, Awin = 0; const edges = [];
    for (const rg of fp.rings) for (let j = 0; j < rg.length; j++) {
      const p = rg[j], q = rg[(j + 1) % rg.length], dx = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(dx, dz); if (len < 1e-6) continue;
      const nx = dz / len, nz = -dx / len, { cls, az } = facadeCls(nx, nz); P += len;
      let gab = 0; const NS = 48; for (let i = 0; i < NS; i++) { const t = (i + 0.5) / NS, h = roofAt(fp, p[0] + dx * t - nx * 0.02, p[1] + dz * t - nz * 0.02); gab += Math.max(0, h) * len / NS; }
      Agab += gab; Awin += wwrOf(cls) / 100 * len * H; edges.push({ p, q, len, nx, nz, cls, az });
    }
    Aw = P * H + Agab;
    // дээврийн эзэлхүүн: тор дээр интеграл (далавчуудын нэгдэл = max)
    let Vr = 0, hmax = 0; if (X.p.roof !== "flat") { const N = 90, hx = fp.L / N, M = Math.max(10, Math.round(fp.W / hx)), hz = fp.W / M;
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const h = roofAt(fp, -fp.L / 2 + (i + 0.5) * hx, -fp.W / 2 + (j + 0.5) * hz); if (h > 0) { Vr += h * hx * hz; if (h > hmax) hmax = h; } } }
    const Ar = X.p.roof === "flat" ? fp.Af : fp.Af / Math.cos(pitch()), V = fp.Af * H + Vr, Aenv = Aw + Ar + fp.Af, GFA = fp.Af * n;
    // ухралт: эргүүлсэн оройн цэгүүдээс талбайн хил хүртэлх хамгийн бага зай
    const f = phi(); let sb = Infinity; for (const rg of fp.rings) for (const [x, z] of rg) { const xr = x * Math.cos(f) + z * Math.sin(f), zr = -x * Math.sin(f) + z * Math.cos(f); sb = Math.min(sb, Ls / 2 - Math.abs(xr), Ws / 2 - Math.abs(zr)); }
    return { fp, n, fh, H, Hr: H + hmax, P, Aw, Agab, Awin, Ar, Vr, V, Aenv, AV: Aenv / V, GFA, FAR: GFA / (Ls * Ws), cov: fp.Af / (Ls * Ws) * 100, wwr: Awin / Math.max(1e-6, Aw) * 100, sb, edges, Asite: Ls * Ws, kn: KN(n) };
  }
  const avOf = (m, n) => { const H = n * m.fh; return (m.P * H + m.Agab + m.Ar + m.fp.Af) / (m.fp.Af * H + m.Vr); };

  function buildBuilding() {
    clearGroup(bm); const m = state.m, fp = m.fp, H = m.H, roof = X.p.roof;
    for (const e of m.edges) {
      const geo = new T.PlaneGeometry(e.len, H), uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * e.len / BAY, uv.getY(i) * m.n);
      const w = new T.Mesh(geo, wallM[e.cls]); w.position.set((e.p[0] + e.q[0]) / 2, H / 2, (e.p[1] + e.q[1]) / 2); w.rotation.y = Math.atan2(e.nx, e.nz); bm.add(w);
    }
    if (roof === "flat") {
      const sh = new T.Shape(fp.rings[0].map(([x, z]) => new T.Vector2(x, -z)));
      if (fp.rings[1]) sh.holes.push(new T.Path(fp.rings[1].map(([x, z]) => new T.Vector2(x, -z))));
      const cap = new T.Mesh(new T.ShapeGeometry(sh), roofM.flat); cap.rotation.x = -Math.PI / 2; cap.position.y = H + 0.02; bm.add(cap);
      const pg = []; for (const e of m.edges) { const g = new T.BoxGeometry(e.len + 0.3, 0.9, 0.3); g.rotateY(Math.atan2(e.nx, e.nz)); g.translate((e.p[0] + e.q[0]) / 2 - e.nx * 0.15, H + 0.45, (e.p[1] + e.q[1]) / 2 - e.nz * 0.15); pg.push(g); }
      bm.add(new T.Mesh(mergeGeos(T, pg), parM));
    } else {
      const tp = Math.tan(pitch()), rm = roof === "shed" ? roofM.shed : roofM.pitched;
      for (const wg of fp.wings) {
        const [x0, z0, x1, z1] = wg, ax = x1 - x0 >= z1 - z0, w = ax ? x1 - x0 : z1 - z0, d = ax ? z1 - z0 : x1 - x0, hr = roof === "shed" ? tp * d : tp * d / 2;
        const r = new T.Mesh(roofGeo(roof, w, d, hr), [rm, plainM]); r.position.set((x0 + x1) / 2, H, (z0 + z1) / 2); if (!ax) r.rotation.y = Math.PI / 2; bm.add(r);
      }
    }
    // доод давхрын шаталт (цоколь)
    const pl = []; for (const e of m.edges) { const g = new T.BoxGeometry(e.len + 0.16, 0.6, 0.08); g.rotateY(Math.atan2(e.nx, e.nz)); g.translate((e.p[0] + e.q[0]) / 2 + e.nx * 0.04, 0.3, (e.p[1] + e.q[1]) / 2 + e.nz * 0.04); pl.push(g); }
    bm.add(new T.Mesh(mergeGeos(T, pl), own(X, "#9ca3af", { r: 0.8, tmp: true })));
    shadow(bm);
  }
  function refresh(geo) {
    state.m = compute();
    if (geo) buildBuilding();
    bm.rotation.y = phi();
    anH.position.set(0, PY + (state.m.Hr + 2) * S, 0);
    lbH.set(`H = ${fx(state.m.Hr, 1)} м · ${state.m.n} давхар`);
    // график: A/V(n) энэ ул мөрөөр, норм
    const pts = [], nr = []; for (let n = 1; n <= 16; n++) { pts.push([n, +avOf(state.m, n).toFixed(4)]); nr.push([n, KN(n)]); if (n < 16 && KN(n + 1) !== KN(n)) nr.push([n + 0.999, KN(n)]); }
    X.plotSet(0, pts); X.plotSet(1, nr);
  }
  function variantRow() {
    const m = state.m; X.row([SHN[X.p.shape], `${X.p.L}×${X.p.W}`, String(m.n), RFN[X.p.roof].replace(/\s*\(.*\)|\s*\d+°/g, ""), sp3(m.GFA), sp3(m.V), +m.AV.toFixed(3), fx(m.FAR, 2), fx(m.cov, 1), fx(m.wwr, 1)]);
    X.plot(1 + X.rows.length, m.n, +m.AV.toFixed(4));
    X.step(4); if (X.rows.length >= 3) { X.step(5); conclude(); }
  }
  function conclude() {
    const rows = X.rows; if (!rows.length) return;
    let best = rows[0]; for (const r of rows) if (r[6] < best[6]) best = r;
    const m = state.m, ok = m.AV <= m.kn;
    X.result(`Одоогийн хувилбар: A/V = <b>${fx(m.AV, 3)} м⁻¹</b> (норм ≤ ${m.kn} — ${ok ? "хангана ✓" : "хэтэрсэн ✗"}), FAR = ${fx(m.FAR, 2)}, нягтрал ${fx(m.cov, 1)} %. Бүртгэсэн ${rows.length} хувилбараас хамгийн компакт нь <b>${best[0]}, ${best[1]} м, ${best[2]} давхар</b> (A/V = ${best[6]}). Давхар нэмэх, ул мөрийг энгийн (тэгш өнцөгт) болгох, гүнийг ихэсгэх нь A/V-г бууруулж, дулааны алдагдлыг багасгана; дотор хашаатай, П хэлбэр нь гэрэлтүүлэг сайн боловч фасадын талбай их.`);
  }
  function optimize() {
    const m0 = compute(), target = m0.GFA, ratio = +X.p.L / +X.p.W, dr = +X.p.d / +X.p.W; let best = null;
    const save = { L: X.p.L, W: X.p.W, d: X.p.d, floors: X.p.floors };
    for (let n = 1; n <= 16; n++) {
      const Af0 = m0.fp.Af / (+X.p.L * +X.p.W) || 1, A = target / n / Af0, W = clamp(Math.round(Math.sqrt(A / ratio)), 9, 30), Lb = clamp(Math.round(W * ratio), 12, 60);
      X.p.L = Lb; X.p.W = W; X.p.d = clamp(Math.round(W * dr), 6, 18); X.p.floors = n;
      const m = compute(); if (m.sb < SB || m.cov > 40 || Math.abs(m.GFA - target) / target > 0.12) continue;
      if (!best || m.AV < best.AV) best = { AV: m.AV, L: Lb, W, d: X.p.d, n };
    }
    Object.assign(X.p, save);
    if (!best) { X.note("Ижил GFA-тай, ухралт ба нягтралын шаардлага хангах хувилбар олдсонгүй", true); return; }
    X.setParam("L", best.L); X.setParam("W", best.W); X.setParam("d", best.d); X.setParam("floors", best.n);
    state.dirtyGeo = true; state.dirtyTex = true; refresh(true); state.dirtyGeo = false;
    X.note(`Компакт хувилбар: ${best.L}×${best.W} м, ${best.n} давхар, A/V = ${fx(best.AV, 3)}`);
  }

  const inst = {
    title: "Барилгын параметрт масс загвар — талбайн үзүүлэлт, компакт байдал",
    goal: "Талбай дээр барилгын эзэлхүүнийг (ул мөрийн хэлбэр, давхар, дээвэр, фасадын цонхжилт, чиглэл) параметрээр загварчилж, <b>GFA, эзэлхүүн, фасадын талбай, WWR, компакт байдлын үзүүлэлт A/V, FAR, нягтрал</b>-ыг тооцоолох; хувилбаруудыг харьцуулж, нормтой тулгах.",
    kit: ["Талбайн макет М 1:100 (кадастрын хил, барилгын шугам)", "Эргэдэг тавцан", "Масс загвар (пенокартон, хавтгай/налуу дээвэр)", "Хойд зүгийн сум, масштабын шугам", "Тооцооны хүснэгт (GFA, A/V, FAR)"],
    theory: "<p><b>GFA</b> (нийт талбай) = A<sub>ул</sub>·n; <b>V</b> = A<sub>ул</sub>·H + V<sub>дээвэр</sub>, H = n·h<sub>давхар</sub>. Дээвэр налуу бол хөндийг дулаалсан (мансард) гэж үзэж эзэлхүүнд тооцов.</p>" +
      "<p><b>Компакт байдал</b> k = A<sub>бүрхүүл</sub>/V, A<sub>бүрхүүл</sub> = A<sub>хана</sub> + A<sub>дээвэр</sub> + A<sub>шал</sub>. БНбД 23-02-09 (СНиП 23-02-2003)-ын орон сууцны нормчилсон утга: 16+ давхар ≤ 0.25; 10–15 ≤ 0.29; 6–9 ≤ 0.32; 5 ≤ 0.36; 4 ≤ 0.43; 3 ≤ 0.54; 1–2 ≤ 0.61 м⁻¹. Улаанбаатарт халаалтын тооцооны гадна агаар −39 °C, улирал ~8 сар тул A/V бага байх нь дулааны алдагдлыг шууд бууруулна.</p>" +
      "<p><b>WWR</b> = ΣA<sub>цонх</sub>/ΣA<sub>фасад</sub>; фасад бүрийн чиглэлийг эргүүлсэн нормалийн азимутаар (урд 135–225°) тодорхойлно. <b>FAR</b> = GFA/A<sub>талбай</sub>; <b>нягтрал</b> = A<sub>ул</sub>/A<sub>талбай</sub>·100 %. Жишээ шаардлага: барилгын шугамаас ухралт ≥ 6 м, нягтрал ≤ 40 %.</p>",
    safety: "Пенокартон зүсэхэд хурц хутгыг төмөр шугамаар хөтөлж, хуруугаа шугамын ард байлгана; эргэдэг тавцангийн хөдөлгөөнт хэсэгт хуруу хавчуулахаас болгоомжил.",
    steps: ["Талбайн хэмжээ ба ул мөрийн хэлбэрийг сонгох", "Ул мөрийн урт L, өргөн W, корпусын гүн d-г тохируулах", "Давхрын тоо, давхрын өндөр, дээврийн хэлбэрийг сонгох", "Фасад бүрийн цонхжилт (WWR) ба барилгын чиглэлийг тохируулах", "Хувилбарыг хүснэгтэд бүртгэх (дор хаяж 3)", "A/V, FAR, нягтралыг нормтой харьцуулж дүгнэх"],
    params: [
      { k: "site", n: "Талбай", opts: Object.entries(SITES).map(([k, v]) => [k, v[0]]), v: "a" },
      { k: "shape", n: "Ул мөрийн хэлбэр", opts: Object.entries(SHN), v: "L" },
      { k: "L", n: "Урт L (зүүн–баруун)", u: "м", min: 12, max: 60, step: 1, v: 42 },
      { k: "W", n: "Өргөн W (хойд–урд)", u: "м", min: 9, max: 30, step: 1, v: 24 },
      { k: "d", n: "Корпусын гүн d", u: "м", min: 6, max: 18, step: 0.5, v: 12 },
      { k: "floors", n: "Давхрын тоо n", min: 1, max: 16, step: 1, v: 5 },
      { k: "fh", n: "Давхрын өндөр", u: "м", min: 2.8, max: 4.5, step: 0.1, v: 3.0 },
      { k: "roof", n: "Дээвэр", opts: Object.entries(RFN), v: "flat" },
      { k: "wwrS", n: "WWR — урд фасад", u: "%", min: 10, max: 80, step: 5, v: 45 },
      { k: "wwrN", n: "WWR — хойд фасад", u: "%", min: 10, max: 80, step: 5, v: 20 },
      { k: "wwrE", n: "WWR — зүүн/баруун фасад", u: "%", min: 10, max: 80, step: 5, v: 30 },
      { k: "orient", n: "Эргэлт (цагийн зүүгээр)", u: "°", min: -90, max: 90, step: 5, v: 0 },
    ],
    actions: [{ k: "rec", n: "Хувилбар бүртгэх", icon: "rec", pri: true }, { k: "opt", n: "Компакт хувилбар санал болгох", icon: "play" }, { k: "spin", n: "Эргүүлэх", icon: "reset" }],
    chart: { x: "Давхрын тоо n", y: "A/V, м⁻¹", type: "line", xr: [1, 16], series: [{ n: "Энэ ул мөр", c: "#2563eb" }, { n: "Норм (БНбД 23-02)", c: "#dc2626" }, { n: "Хувилбар", c: "#16a34a" }] },
    cols: ["Хэлбэр", "L×W, м", "n", "Дээвэр", "GFA, м²", "V, м³", "A/V", "FAR", "Нягтрал, %", "WWR, %"],
    view: { pos: [3.2, 7.6, 10.6], target: [0, 0.9, 0] },
    reset() { state.spin = false; turn.rotation.y = 0; X.act("spin", { on: false }); X.clearRows(); X.result(null); buildSite(); FT.forEach((_, k) => drawFacade(k, wwrOf(k))); refresh(true); state.dirtyGeo = state.dirtyTex = state.dirtySite = false; },
    onParam(k) {
      if (k === "site") { state.dirtySite = true; X.step(0); }
      if (k === "shape") X.step(0);
      if (["L", "W", "d"].includes(k)) X.step(1);
      if (["floors", "fh", "roof"].includes(k)) X.step(2);
      if (["wwrS", "wwrN", "wwrE", "orient"].includes(k)) X.step(3);
      if (k === "fh" || k.startsWith("wwr")) state.dirtyTex = true;
      if (k !== "orient" && !k.startsWith("wwr")) state.dirtyGeo = true;
      if (k === "orient") state.dirtyGeo = true; // фасадын ангилал өөрчлөгдөнө
    },
    onAction(k) {
      if (k === "rec") variantRow();
      else if (k === "opt") optimize();
      else if (k === "spin") { state.spin = !state.spin; X.act("spin", { on: state.spin }); }
    },
    tick(dt) {
      if (state.dirtySite) { state.dirtySite = false; buildSite(); state.dirtyGeo = true; }
      if (state.dirtyTex) { state.dirtyTex = false; FT.forEach((_, k) => drawFacade(k, wwrOf(k))); }
      if (state.dirtyGeo) { state.dirtyGeo = false; refresh(true); }
      if (state.spin) turn.rotation.y += dt * 0.35;
    },
    read() {
      const m = state.m; if (!m) return [];
      return [["GFA", sp3(m.GFA), "м²"], ["Эзэлхүүн V", sp3(m.V), "м³"], ["Ул мөр", sp3(m.fp.Af), "м²"], ["Өндөр (орой)", fx(m.Hr, 1), "м"], ["Фасадын талбай", sp3(m.Aw), "м²"], ["WWR (нийт)", fx(m.wwr, 1), "%"],
        ["A/V", `${fx(m.AV, 3)} ${m.AV <= m.kn ? "✓" : "✗"} (≤ ${m.kn})`, "м⁻¹"], ["FAR", fx(m.FAR, 2)], ["Нягтрал", `${fx(m.cov, 1)} ${m.cov <= 40 ? "✓" : "✗"}`, "%"], ["Ухралт (min)", m.sb < 0 ? "талбайгаас гарсан ✗" : `${fx(m.sb, 1)} ${m.sb >= SB ? "✓" : "✗"}`, m.sb < 0 ? "" : "м"]].concat(m.fp.note ? [["Анхаар", m.fp.note]] : []);
    },
    busy: () => state.spin,
    snap: () => ({ spin: state.spin, rot: +turn.rotation.y.toFixed(3) }),
    load(s) { if (!s) return; state.spin = !!s.spin; turn.rotation.y = s.rot || 0; X.act("spin", { on: state.spin }); state.dirtyGeo = state.dirtyTex = state.dirtySite = true; },
  };
  return inst;
};

/* ======================= draw — план, фасад, огтлол ======================= */
MODES.draw = (X) => {
  const T = X.T;
  /* ---- барилгын өгөгдөл (м): x — зүүнээс зүүн тийш (1→4), y — урдаас хойш (А→В) ---- */
  const AX = [0, 4.5, 7.5, 12], AXN = ["1", "2", "3", "4"], AY = [0, 5.4, 10.5], AYN = ["А", "Б", "В"], FH = 3.0, SLAB = 0.22, PAR = 0.9, GND = -0.45;
  const TE = 0.38, TB = 0.25, TP = 0.12;
  // ханын тэнхлэг: [x1, y1, x2, y2, t, төрөл]; гадна хана тэнхлэгт төвлөрсөн
  const WALLS = [[0, 0, 12, 0, TE, "ext"], [12, 0, 12, 10.5, TE, "ext"], [0, 10.5, 12, 10.5, TE, "ext"], [0, 0, 0, 10.5, TE, "ext"],
    [0, 5.4, 12, 5.4, TB, "int"], [4.5, 0, 4.5, 10.5, TP, "part"], [7.5, 0, 7.5, 10.5, TP, "part"], [9.6, 5.4, 9.6, 10.5, TP, "part"]];
  // нүх: w — ханын индекс, c — ханын дагуух төв, b — өргөн, k — win/door, f — давхрууд, s — нээгдэх тал (±1, нормалийн дагуу), hg — нугас (±1)
  const OP = [
    { w: 0, c: 2.25, b: 1.8, k: "win", f: [0, 1] }, { w: 0, c: 6.0, b: 1.2, k: "door", f: [0], s: 1, hg: -1 }, { w: 0, c: 6.0, b: 1.5, k: "win", f: [1] }, { w: 0, c: 9.75, b: 1.8, k: "win", f: [0, 1] },
    { w: 2, c: 2.25, b: 1.8, k: "win", f: [0, 1] }, { w: 2, c: 6.0, b: 1.2, k: "win", f: [0, 1] }, { w: 2, c: 8.55, b: 0.6, k: "win", f: [0, 1], sill: 1.5 }, { w: 2, c: 10.8, b: 1.2, k: "win", f: [0, 1] },
    { w: 3, c: 2.7, b: 1.5, k: "win", f: [0, 1] }, { w: 3, c: 7.95, b: 1.5, k: "win", f: [0, 1] }, { w: 1, c: 2.7, b: 1.5, k: "win", f: [0, 1] }, { w: 1, c: 7.95, b: 1.2, k: "win", f: [0, 1] },
    { w: 4, c: 6.0, b: 1.0, k: "door", f: [0, 1], s: 1, hg: 1 }, { w: 4, c: 10.8, b: 0.9, k: "door", f: [0, 1], s: 1, hg: 1 },
    { w: 5, c: 1.2, b: 0.9, k: "door", f: [0, 1], s: -1, hg: -1 }, { w: 6, c: 1.2, b: 0.9, k: "door", f: [0, 1], s: 1, hg: -1 },
    { w: 5, c: 6.15, b: 0.9, k: "door", f: [0, 1], s: -1, hg: 1 }, { w: 6, c: 6.1, b: 0.8, k: "door", f: [0, 1], s: 1, hg: 1 },
  ].map((o) => Object.assign({ sill: o.k === "win" ? 0.9 : 0, head: o.k === "win" ? 2.4 : 2.1 }, o));
  const ROOMS = [[0, 0, 4.5, 5.4, ["101", "Ажлын өрөө"], ["201", "Ажлын өрөө"]], [4.5, 0, 7.5, 5.4, ["102", "Үүдний танхим"], ["202", "Танхим"]], [7.5, 0, 12, 5.4, ["103", "Ажлын өрөө"], ["203", "Ажлын өрөө"]],
    [0, 5.4, 4.5, 10.5, ["104", "Хурлын өрөө"], ["204", "Номын сан"]], [4.5, 5.4, 7.5, 10.5, ["105", "Шатны хонгил"], ["205", "Шатны хонгил"]], [7.5, 5.4, 9.6, 10.5, ["106", "АЦӨ"], ["206", "АЦӨ"]], [9.6, 5.4, 12, 10.5, ["107", "Агуулах"], ["207", "Цайны өрөө"]]];
  const halfT = (v, isX) => { for (const w of WALLS) { const vert = w[0] === w[2]; if (isX && vert && Math.abs(w[0] - v) < 1e-6) return w[4] / 2; if (!isX && !vert && Math.abs(w[1] - v) < 1e-6) return w[4] / 2; } return 0; };
  const roomClear = (r) => { const x0 = r[0] + halfT(r[0], true), x1 = r[2] - halfT(r[2], true), y0 = r[1] + halfT(r[1], false), y1 = r[3] - halfT(r[3], false); return [x0, y0, x1, y1, (x1 - x0) * (y1 - y0)]; };
  // шат: R = 3000/18, T = 280; 1-р марш (баруун тал) хойш өгсөнө, 2-р марш (зүүн тал) урагш
  const ST = { x0: 4.56, x1: 5.94, x2: 6.06, x3: 7.44, y0: 6.8, n: 9, R: FH / 18, Tr: 0.28 }; ST.y1 = ST.y0 + (ST.n - 1) * ST.Tr; ST.y2 = 10.5 - TE / 2;
  const wallRect = (w) => { const [x1, y1, x2, y2, t, k] = w, e = k === "ext" ? t / 2 : 0; return x1 === x2 ? [x1 - t / 2, Math.min(y1, y2) - e, x1 + t / 2, Math.max(y1, y2) + e] : [Math.min(x1, x2) - e, y1 - t / 2, Math.max(x1, x2) + e, y1 + t / 2]; };
  const isV = (w) => w[0] === w[2];
  const opsOf = (wi, fl) => OP.filter((o) => o.w === wi && o.f.includes(fl));
  // ханыг нүхээр хуваах: [a0, a1] хэсгүүд (дагуу координатаар); gap(o) — тухайн нүх энэ огтлолд хоосон эсэх
  function splitWall(wi, fl, gap) {
    const r = wallRect(WALLS[wi]), v = isV(WALLS[wi]), a0 = v ? r[1] : r[0], a1 = v ? r[3] : r[2], segs = []; let a = a0;
    for (const o of opsOf(wi, fl).filter(gap).sort((p, q) => p.c - q.c)) { const s = o.c - o.b / 2, e = o.c + o.b / 2; if (s > a) segs.push([a, s]); a = Math.max(a, e); }
    if (a < a1) segs.push([a, a1]); return segs.map(([s, e]) => v ? [r[0], s, r[2], e] : [s, r[1], e, r[3]]);
  }

  /* ---- 3D загвар (М ≈ 1:28 тавцан дээр) ---- */
  const S = 0.36, BY = 0.08, MX0 = -4.25 - 6 * S, MZ0 = -0.2 + 5.25 * S;
  const W2 = (x, y, h) => [MX0 + x * S, BY + (h - GND) * S, MZ0 - y * S];
  const clipH = new T.Plane(new T.Vector3(0, -1, 0), 10), clipV = new T.Plane(new T.Vector3(-1, 0, 0), 10), planes = [clipH, clipV];
  X.add(X.rbox(12.38 * S + 0.9, BY, 10.88 * S + 0.9, 0.04, "#cdb38c", { r: 0.8 }), MX0 + 6 * S, 0, MZ0 - 5.25 * S);
  const grass = X.add(flat(X, 12.38 * S + 0.8, 10.88 * S + 0.8, X.mat("#b5cf98", { r: 0.95 })), MX0 + 6 * S, BY + 0.002, MZ0 - 5.25 * S);
  const mdl = new T.Group(); mdl.position.set(MX0, BY - GND * S, MZ0); mdl.scale.set(S, S, S); X.g.add(mdl);
  const MATS = [];
  const mk = (geo, hex, back, o = {}) => { const fm = own(X, hex, Object.assign({ clip: planes, r: 0.8 }, o)); MATS.push(fm); const m = new T.Mesh(geo, fm); mdl.add(m);
    if (back) { const bmat = new T.MeshBasicMaterial({ color: X.col(back), side: T.BackSide, clippingPlanes: planes, toneMapped: false }); MATS.push(bmat); const b = new T.Mesh(geo, bmat); b.userData.noShadow = true; mdl.add(b); } return m; };
  const bx = (x0, y0, x1, y1, h0, h1) => boxAt(T, x1 - x0, h1 - h0, y1 - y0, (x0 + x1) / 2, h0, -(y0 + y1) / 2);
  {
    const wg = [], gl = [], fr = [], dl = [], sl = [], stg = [], fu = [];
    for (let wi = 0; wi < WALLS.length; wi++) {
      const w = WALLS[wi], ext = w[5] === "ext", r = wallRect(w), v = isV(w), a0 = v ? r[1] : r[0], a1 = v ? r[3] : r[2];
      for (let fl = 0; fl < 2; fl++) {
        const h0 = fl * FH + (ext || fl ? 0 : 0), h1 = ext ? (fl + 1) * FH : fl * FH + FH - SLAB, ops = opsOf(wi, fl).sort((p, q) => p.c - q.c); let a = a0;
        const seg = (s, e, hb, ht) => { if (e - s < 1e-4 || ht - hb < 1e-4) return; s -= 0.003; e += 0.003; hb -= 0.003; ht += 0.003; wg.push(v ? bx(r[0], s, r[2], e, hb, ht) : bx(s, r[1], e, r[3], hb, ht)); };
        for (const o of ops) {
          const s = o.c - o.b / 2, e = o.c + o.b / 2; seg(a, s, h0, h1); seg(s, e, h0, h0 + o.sill); seg(s, e, h0 + o.head, h1); a = e;
          const t = w[4], cx = v ? r[0] + t / 2 : o.c, cy = v ? o.c : r[1] + t / 2;
          if (o.k === "win") { // шил, хүрээ
            const gw = 0.04, hb = h0 + o.sill, ht = h0 + o.head;
            gl.push(v ? bx(cx - gw / 2, s + 0.05, cx + gw / 2, e - 0.05, hb + 0.05, ht - 0.05) : bx(s + 0.05, cy - gw / 2, e - 0.05, cy + gw / 2, hb + 0.05, ht - 0.05));
            const f = 0.07; [[s, s + f], [e - f, e]].forEach(([p, q]) => fr.push(v ? bx(cx - 0.05, p, cx + 0.05, q, hb, ht) : bx(p, cy - 0.05, q, cy + 0.05, hb, ht)));
            fr.push(v ? bx(cx - 0.05, s, cx + 0.05, e, hb, hb + f) : bx(s, cy - 0.05, e, cy + 0.05, hb, hb + f)); fr.push(v ? bx(cx - 0.05, s, cx + 0.05, e, ht - f, ht) : bx(s, cy - 0.05, e, cy + 0.05, ht - f, ht));
            fr.push(v ? bx(cx - 0.05, o.c - 0.03, cx + 0.05, o.c + 0.03, hb, ht) : bx(o.c - 0.03, cy - 0.05, o.c + 0.03, cy + 0.05, hb, ht));
            if (ext) fr.push(v ? bx(cx + (w[0] > 6 ? 0.1 : -0.35) , s - 0.05, cx + (w[0] > 6 ? 0.35 : -0.1), e + 0.05, hb - 0.05, hb) : bx(s - 0.05, cy + (w[1] > 5 ? 0.1 : -0.35), e + 0.05, cy + (w[1] > 5 ? 0.35 : -0.1), hb - 0.05, hb));
          } else { // хаалганы хавтас (≈75° нээлттэй)
            const hx = o.c + o.hg * o.b / 2, L0 = o.b * 0.96, ang = 75 * D2R, dir = -o.hg;
            const ex = v ? cx + o.s * Math.sin(ang) * L0 : hx + dir * Math.cos(ang) * L0, ey = v ? hx + dir * Math.cos(ang) * L0 : cy + o.s * Math.sin(ang) * L0;
            const sx = v ? cx : hx, sy = v ? hx : cy, len = Math.hypot(ex - sx, ey - sy), g = new T.BoxGeometry(len, 2.05, 0.05);
            g.rotateY(Math.atan2(ey - sy, ex - sx)); g.translate((sx + ex) / 2, h0 + 1.025, -(sy + ey) / 2); dl.push(g);
          }
        }
        seg(a, a1, h0, h1);
        if (ext && fl === 1) seg(a0, a1, 2 * FH, 2 * FH + PAR); // парапет
        if (ext && fl === 0) seg(a0, a1, GND, 0); // цоколь
      }
    }
    // хавтан: шал, 2-р давхрын хучилт (шатны нүхтэй), дээврийн хавтан, дээврийн бүрээс
    const i0 = TE / 2, xe = 12 - i0, ye = 10.5 - i0;
    sl.push(bx(i0, i0, xe, ye, -0.15, 0));
    sl.push(bx(i0, i0, ST.x0, ye, FH - SLAB, FH), bx(ST.x3, i0, xe, ye, FH - SLAB, FH), bx(ST.x0, i0, ST.x3, ST.y0, FH - SLAB, FH));
    sl.push(bx(i0, i0, xe, ye, 2 * FH - SLAB, 2 * FH), bx(i0, i0, xe, ye, 2 * FH, 2 * FH + 0.25));
    sl.push(bx(ST.x0, ST.y1, ST.x3, ST.y2, FH / 2 - 0.2, FH / 2)); // завсрын талбай
    sl.push(bx(5.0, -1.4, 7.0, i0 - 0.19, 2.55, 2.7)); // халхавч
    sl.push(bx(5.1, -1.6, 6.9, -0.19, GND, -0.02)); // орцны тавцан
    for (let i = 0; i < ST.n - 1; i++) { const top = (i + 1) * ST.R; stg.push(bx(ST.x0, ST.y0 + i * ST.Tr, ST.x1, ST.y0 + (i + 1) * ST.Tr, Math.max(0, top - 0.42), top)); }
    for (let j = 0; j < ST.n - 1; j++) { const top = FH / 2 + (j + 1) * ST.R; stg.push(bx(ST.x2, ST.y1 - (j + 1) * ST.Tr, ST.x3, ST.y1 - j * ST.Tr, top - 0.42, top)); }
    // хашлага: 2-р давхрын шатны нүхний ирмэг, маршуудын завсар
    for (const [x0, y0, x1, y1, hb] of [[ST.x0, ST.y0 - 0.03, ST.x1, ST.y0 + 0.03, FH], [5.97, ST.y0, 6.03, ST.y1, 0]]) fr.push(bx(x0, y0, x1, y1, hb + 0.9, hb + 0.95));
    for (let i = 0; i <= 4; i++) { const y = ST.y0 + i * (ST.y1 - ST.y0) / 4; fr.push(bx(5.98, y - 0.02, 6.02, y + 0.02, (y - ST.y0) / ST.Tr * ST.R, (y - ST.y0) / ST.Tr * ST.R + 0.92)); }
    // тавилга: ширээ, сандал, ариун цэврийн хэрэгсэл
    const desk = (x, y, fl) => { const h = fl * FH; fu.push(bx(x - 0.7, y - 0.35, x + 0.7, y + 0.35, h + 0.72, h + 0.76)); [[-0.65, -0.3], [0.65, -0.3], [-0.65, 0.3], [0.65, 0.3]].forEach(([dx, dy]) => fu.push(bx(x + dx - 0.03, y + dy - 0.03, x + dx + 0.03, y + dy + 0.03, h, h + 0.72))); fu.push(bx(x - 0.22, y - 0.85, x + 0.22, y - 0.45, h + 0.42, h + 0.46)); };
    for (const fl of [0, 1]) { desk(1.6, 2.4, fl); desk(3.1, 3.8, fl); desk(9.3, 2.4, fl); desk(10.8, 3.8, fl); }
    fu.push(bx(1.2, 7.0, 3.3, 8.6, 0.72, 0.76)); fu.push(bx(1.2, 7.0, 3.3, 8.6, 3.72, 3.76)); fu.push(bx(1.9, 7.4, 2.6, 8.2, 0.0, 0.72));
    fu.push(bx(8.9, 9.7, 9.4, 10.25, 0, 0.42), bx(7.65, 8.0, 8.15, 8.5, 0.75, 0.85), bx(8.9, 9.7, 9.4, 10.25, FH, FH + 0.42));
    mk(mergeGeos(T, wg), "#efe9df", "#7a2e22", { r: 0.85 });
    mk(mergeGeos(T, sl), "#c9ced4", "#374151", { r: 0.9 });
    mk(mergeGeos(T, stg), "#d6d3d1", "#57534e", { r: 0.8 });
    mk(mergeGeos(T, fr), "#475569", null, { r: 0.5, m: 0.3 });
    mk(mergeGeos(T, dl), "#a16207", null, { r: 0.6 });
    mk(mergeGeos(T, fu), "#94a3b8", null, { r: 0.7 });
    const gm = own(X, "#9ec5e8", { clip: planes, op: 0.38, r: 0.05, m: 0.1 }); MATS.push(gm); mdl.add(new T.Mesh(mergeGeos(T, gl), gm));
  }
  // зүсэх хавтгайн дүрслэл (хагас тунгалаг улаан)
  const cutHM = basic(X, { c: "#ef4444", op: 0.05, side: true }), cutVM = basic(X, { c: "#2563eb", op: 0.07, side: true });
  const qH = X.add(new T.Mesh(new T.PlaneGeometry(14.4 * S, 12.6 * S), cutHM)); qH.rotation.x = -Math.PI / 2;
  const qV = X.add(new T.Mesh(new T.PlaneGeometry(1, 1), cutVM));
  const frameGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(-0.5, -0.5, 0), new T.Vector3(0.5, -0.5, 0), new T.Vector3(0.5, 0.5, 0), new T.Vector3(-0.5, 0.5, 0)]);
  qH.add(new T.LineLoop(frameGeo, new T.LineBasicMaterial({ color: X.col("#dc2626") }))); qH.children[0].scale.set(14.4 * S, 12.6 * S, 1);
  qV.add(new T.LineLoop(frameGeo, new T.LineBasicMaterial({ color: X.col("#1d4ed8") })));
  const lbCut = X.label("", [0, 0, 0]), lbMdl = X.label("Загвар М 1:28", [MX0 + 6 * S, BY + 0.05, MZ0 + 0.55]);
  // зургийн самбар (A хэлбэрийн харьцаа √2)
  const BW = 7.6, BH = BW / Math.SQRT2, BCX = 3.5, BZ = -2.55, TILT = -0.16;
  const [dcv, dc] = canvas(1800, 1273), dtex = ctex(X, dcv);
  const bg = new T.Group(); bg.position.set(BCX, 0.86, BZ + 0.45); bg.rotation.x = TILT; X.g.add(bg);
  const fb = X.rbox(BW + 0.3, BH + 0.3, 0.14, 0.05, "#3f3f46", { r: 0.5 }); fb.position.set(0, -0.15, -0.09); bg.add(fb);
  const sheetM = new T.Mesh(new T.PlaneGeometry(BW, BH), basic(X, { map: dtex })); sheetM.position.y = BH / 2; bg.add(sheetM); X.tag(sheetM, "Зургийн хуудас — план, фасад, огтлол");
  const pz = BZ + 0.45 - Math.sin(-TILT) * (BH + 0.15) - 0.2;
  [-1, 1].forEach((sx) => { const x = BCX + sx * (BW / 2 - 0.5); X.add(X.cyl(0.07, 0.07, 6.55, "#52525b", { m: 0.6, r: 0.35, seg: 10 }), x, 0, pz); X.add(X.box(0.12, 0.12, BZ + 0.6 - pz, "#52525b", { m: 0.5 }), x, 0.6, (pz + BZ + 0.6) / 2); });
  X.add(X.box(BW + 0.2, 0.14, 0.42, "#52525b", { m: 0.5 }), BCX, 0.6, BZ + 0.38);

  /* ---- 2D зураг ---- */
  const SC = [[50, "1:50"], [100, "1:100"], [200, "1:200"]], FMT = { A3: [420, 297], A2: [594, 420], A1: [841, 594] };
  const VB = { plan: [17, 15.6], facade: [16, 9.5], section: [15, 11] }; // харагдах бүсийн хэмжээ (м), хүрээ/хэмжээсийн хамт
  let anchors = [], quiz = null, score = { ok: 0, n: 0 }, dirty = true;
  const cfg = () => ({ fl: +X.p.floor, cutH: +X.p.cutH, dir: X.p.sdir, pos: +X.p.spos, N: +X.p.scale, fmt: X.p.fmt, view: X.p.dwg });
  const secPos = (c) => c.dir === "x" ? clamp(c.pos, 0.3, 11.7) : clamp(c.pos, 0.3, 10.2);
  function levelMark(c, x, y, s, lab, o, left) {
    const d = left ? -1 : 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x - s * 0.6, y - s * 0.6); c.lineTo(x + s * 0.6, y - s * 0.6); c.closePath(); c.lineWidth = o.lw * 0.6; c.strokeStyle = "#0f172a"; c.stroke();
    line(c, x, y - s * 0.6, x, y - s * 1.6, o.lw * 0.6, "#0f172a"); line(c, x, y - s * 1.6, x + d * s * 4.2, y - s * 1.6, o.lw * 0.6, "#0f172a");
    txt(c, lab, x + d * s * 0.3, y - s * 1.6 - o.fs * 0.55, { f: F(o.fs * 0.9, 700), a: left ? "right" : "left" });
    anchors.push({ t: "level", x, y: y - s * 0.3 });
  }
  const fmtLv = (v) => Math.abs(v) < 1e-6 ? "±0.000" : (v > 0 ? "+" : "−") + Math.abs(v).toFixed(3);
  function bubble(c, x, y, lab, o) { c.beginPath(); c.arc(x, y, o.fs * 0.78, 0, TAU); c.fillStyle = "#fff"; c.fill(); c.lineWidth = o.lw * 0.6; c.strokeStyle = "#0f172a"; c.stroke(); txt(c, lab, x, y + 1, { f: F(o.fs * 0.95, 800), a: "center" }); anchors.push({ t: "axis", x, y }); }
  // хэмжээсийн гинж: pos — канвасын координатууд (эрэмбэлсэн), at — шугамын байрлал, vert — босоо эсэх, from — сунгалтын шугамын эхлэл
  function dims(c, pos, at, vert, from, o, rec) {
    const t = o.fs * 0.32, col = "#1e293b", lw = Math.max(1, o.lw * 0.45);
    if (pos.length < 2) return;
    vert ? line(c, at, pos[0] - t * 2, at, pos[pos.length - 1] + t * 2, lw, col) : line(c, pos[0] - t * 2, at, pos[pos.length - 1] + t * 2, at, lw, col);
    for (const p of pos) { if (vert) { line(c, from, p, at + Math.sign(at - from) * t * 2, p, lw * 0.8, col); line(c, at - t, p + t, at + t, p - t, lw * 2, col); } else { line(c, p, from, p, at + Math.sign(at - from) * t * 2, lw * 0.8, col); line(c, p - t, at + t, p + t, at - t, lw * 2, col); } }
    for (let i = 0; i < pos.length - 1; i++) {
      const v = Math.round(Math.abs(pos[i + 1] - pos[i]) / o.k * 1000), mid = (pos[i] + pos[i + 1]) / 2, sz = Math.abs(pos[i + 1] - pos[i]); if (v < 1) continue;
      const s = String(v), fs = o.fs * 0.82; c.font = F(fs, 600); const tw = c.measureText(s).width, off = tw > sz * 0.92 ? (i % 2 ? fs * 1.05 : 0) : 0;
      if (vert) { c.save(); c.translate(at - fs * 0.55 - off, mid); c.rotate(-Math.PI / 2); txt(c, s, 0, 0, { f: F(fs, 600), a: "center", c: col }); c.restore(); }
      else txt(c, s, mid, at - fs * 0.6 - off, { f: F(fs, 600), a: "center", c: col });
      if (rec && i === 0) anchors.push({ t: "dim", x: vert ? at : mid, y: vert ? mid : at });
    }
  }
  function title(c, x, y, s, sc, o) { txt(c, s, x, y, { f: F(o.fs * 1.25, 800), a: "center" }); c.font = F(o.fs * 1.25, 800); const w = c.measureText(s).width; line(c, x - w / 2, y + o.fs * 0.85, x + w / 2, y + o.fs * 0.85, o.lw * 0.8, "#0f172a"); if (sc) txt(c, sc, x + w / 2 + o.fs * 0.6, y, { f: F(o.fs, 700), c: "#334155" }); }

  // ---------- план ----------
  function plan(c, ox, oy, k, o) {
    const fl = o.fl, hc = o.cutH, P = (x, y) => [ox + x * k, oy - y * k], det = o.det, ink = "#0f172a";
    // тэнхлэгүүд
    c.save(); c.setLineDash([o.fs * 1.2, o.fs * 0.3, o.fs * 0.15, o.fs * 0.3]); c.lineWidth = Math.max(1, o.lw * 0.35); c.strokeStyle = "#64748b";
    AX.forEach((x) => { const [px, py0] = P(x, 10.5 + 1.0), [, py1] = P(x, -3.1); c.beginPath(); c.moveTo(px, py0); c.lineTo(px, py1); c.stroke(); });
    AY.forEach((y) => { const [px0, py] = P(-3.2, y), [px1] = P(12 + 1.0, y); c.beginPath(); c.moveTo(px0, py); c.lineTo(px1, py); c.stroke(); }); c.restore();
    AX.forEach((x, i) => { const [px, py] = P(x, -3.1); bubble(c, px, py + o.fs * 0.8, AXN[i], o); });
    AY.forEach((y, i) => { const [px, py] = P(-3.2, y); bubble(c, px - o.fs * 0.8, py, AYN[i], o); });
    // шат
    const sx = (x) => P(x, 0)[0], sy = (y) => P(0, y)[1], thin = Math.max(1, o.lw * 0.4);
    const brk = fl === 0 ? ST.y0 + clamp(hc / ST.R - 1, 0, ST.n - 1) * ST.Tr : ST.y1;
    const drawFlight = (x0, x1, y0, y1, ys, dashed) => { c.save(); if (dashed) c.setLineDash([o.fs * 0.4, o.fs * 0.3]); c.strokeStyle = ink; c.lineWidth = thin; c.strokeRect(sx(x0), sy(y1), (x1 - x0) * k, (y1 - y0) * k); for (const y of ys) line(c, sx(x0), sy(y), sx(x1), sy(y), thin, ink, dashed ? [o.fs * 0.4, o.fs * 0.3] : null); c.restore(); };
    const treads = (a, b) => { const r = []; for (let i = 1; i < ST.n - 1; i++) { const y = ST.y0 + i * ST.Tr; if (y > a + 1e-6 && y < b - 1e-6) r.push(y); } return r; };
    if (fl === 0) {
      drawFlight(ST.x0, ST.x1, ST.y0, brk, treads(ST.y0, brk), false);
      drawFlight(ST.x0, ST.x1, brk, ST.y1, treads(brk, ST.y1), true); drawFlight(ST.x2, ST.x3, ST.y0, ST.y1, treads(ST.y0, ST.y1), true);
      c.save(); c.setLineDash([o.fs * 0.4, o.fs * 0.3]); c.lineWidth = thin; c.strokeStyle = ink; c.strokeRect(sx(ST.x0), sy(ST.y2), (ST.x3 - ST.x0) * k, (ST.y2 - ST.y1) * k); c.restore();
      // таслах шугам (зиг-заг)
      c.beginPath(); c.moveTo(sx(ST.x0) - 4, sy(brk - 0.25)); c.lineTo(sx(5.1), sy(brk - 0.05)); c.lineTo(sx(5.2), sy(brk - 0.3)); c.lineTo(sx(5.35), sy(brk + 0.15)); c.lineTo(sx(5.45), sy(brk - 0.1)); c.lineTo(sx(ST.x1) + 4, sy(brk + 0.1)); c.lineWidth = thin * 1.4; c.strokeStyle = ink; c.stroke();
      const ax0 = sx(5.25); line(c, ax0, sy(ST.y0 + 0.1), ax0, sy(brk - 0.45), thin * 1.3, ink); c.beginPath(); c.moveTo(ax0, sy(brk - 0.3)); c.lineTo(ax0 - o.fs * 0.3, sy(brk - 0.3) + o.fs * 0.7); c.lineTo(ax0 + o.fs * 0.3, sy(brk - 0.3) + o.fs * 0.7); c.closePath(); c.fillStyle = ink; c.fill();
      c.beginPath(); c.arc(ax0, sy(ST.y0 + 0.1), o.fs * 0.18, 0, TAU); c.fill();
      txt(c, "Дээш", ax0, sy(ST.y0) + o.fs * 0.75, { f: F(o.fs * 0.75, 700), a: "center" });
    } else {
      drawFlight(ST.x0, ST.x1, ST.y0, ST.y1, treads(ST.y0, ST.y1), false); drawFlight(ST.x2, ST.x3, ST.y0, ST.y1, treads(ST.y0, ST.y1), false);
      c.lineWidth = thin; c.strokeStyle = ink; c.strokeRect(sx(ST.x0), sy(ST.y2), (ST.x3 - ST.x0) * k, (ST.y2 - ST.y1) * k);
      line(c, sx(ST.x0), sy(ST.y0), sx(ST.x1), sy(ST.y0), o.lw * 0.9, ink); line(c, sx(6.0), sy(ST.y0), sx(6.0), sy(ST.y1), o.lw * 0.9, ink);
      const ax1 = sx(6.75), ax0 = sx(5.25); c.beginPath(); c.moveTo(ax1, sy(ST.y0 + 0.1)); c.lineTo(ax1, sy(ST.y1 + 0.6)); c.lineTo(ax0, sy(ST.y1 + 0.6)); c.lineTo(ax0, sy(ST.y0 + 0.6)); c.lineWidth = thin * 1.3; c.stroke();
      c.beginPath(); c.moveTo(ax0, sy(ST.y0 + 0.35)); c.lineTo(ax0 - o.fs * 0.3, sy(ST.y0 + 0.35) - o.fs * 0.7); c.lineTo(ax0 + o.fs * 0.3, sy(ST.y0 + 0.35) - o.fs * 0.7); c.closePath(); c.fillStyle = ink; c.fill();
      c.beginPath(); c.arc(ax1, sy(ST.y0 + 0.1), o.fs * 0.18, 0, TAU); c.fill(); txt(c, "Доош", sx(6.75), sy(ST.y0) + o.fs * 0.75, { f: F(o.fs * 0.75, 700), a: "center" });
    }
    anchors.push({ t: "stair", x: sx(fl === 0 ? 5.25 : 6.75), y: sy((ST.y0 + ST.y1) / 2) });
    // хана: эхлээд тойм (2×), дараа нь штрих — нийлсэн тойм үүснэ
    const gapOf = (o2) => o2.k === "door" ? hc < o2.head : (hc > o2.sill && hc < o2.head);
    const pieces = WALLS.map((w, wi) => splitWall(wi, fl, gapOf).map((r) => ({ r, k: w[5] })));
    const all = pieces.flat();
    c.lineWidth = o.lw * 2; c.strokeStyle = ink; c.lineJoin = "miter";
    for (const p of all) { const [a, b] = P(p.r[0], p.r[3]); c.strokeRect(a, b, (p.r[2] - p.r[0]) * k, (p.r[3] - p.r[1]) * k); }
    const hatchE = det === 0 ? ink : hatchPat(c, Math.max(5, o.fs * 0.42), "#334155", "#ffffff", Math.max(1, o.lw * 0.32)), hatchP = det === 0 ? "#475569" : hatchPat(c, Math.max(4, o.fs * 0.28), "#64748b", "#f8fafc", Math.max(0.8, o.lw * 0.25), -1);
    for (const p of all) { const [a, b] = P(p.r[0], p.r[3]); c.fillStyle = p.k === "part" ? hatchP : hatchE; c.fillRect(a, b, (p.r[2] - p.r[0]) * k, (p.r[3] - p.r[1]) * k); }
    { const pe = pieces[0][0]; const [a, b] = P((pe.r[0] + pe.r[2]) / 2 - 1.2, (pe.r[1] + pe.r[3]) / 2); anchors.push({ t: "wall", x: a, y: b }); const [a2, b2] = P(4.5, 3.6); anchors.push({ t: "part", x: a2, y: b2 }); }
    // нүхнүүд
    for (const op of OP) {
      if (!op.f.includes(fl)) continue; const w = WALLS[op.w], v = isV(w), r = wallRect(w), t = w[4], s0 = op.c - op.b / 2, s1 = op.c + op.b / 2, cut = gapOf(op);
      const A = (al, ac) => v ? P(r[0] + ac, al) : P(al, r[1] + ac); // al — дагуу, ac — зузаан доторх (0..t)
      if (op.k === "win") {
        if (cut) { // цонхны тэмдэг: хоёр нүүр, төвийн давхар шугам, тавцан
          for (const ac of [0, t]) { const [a1, b1] = A(s0, ac), [a2, b2] = A(s1, ac); line(c, a1, b1, a2, b2, thin, ink); }
          for (const ac of [t * 0.42, t * 0.58]) { const [a1, b1] = A(s0, ac), [a2, b2] = A(s1, ac); line(c, a1, b1, a2, b2, thin * 1.2, ink); }
          for (const al of [s0, s1]) { const [a1, b1] = A(al, 0), [a2, b2] = A(al, t); line(c, a1, b1, a2, b2, o.lw, ink); }
          const inside = (w[0] === 12 || w[1] === 10.5) ? -1 : 1, acS = inside > 0 ? t + 0.06 : -0.06; { const [a1, b1] = A(s0 - 0.05, acS), [a2, b2] = A(s1 + 0.05, acS); line(c, a1, b1, a2, b2, thin, ink); }
        } else { // зүсэгдээгүй: нүхний ирмэгийг тасархай шугамаар
          for (const ac of [t * 0.5]) { const [a1, b1] = A(s0, ac), [a2, b2] = A(s1, ac); line(c, a1, b1, a2, b2, thin, "#475569", [o.fs * 0.3, o.fs * 0.25]); }
        }
        const [ax, ay] = A(op.c, t / 2); anchors.push({ t: "win", x: ax, y: ay });
      } else {
        const hgA = op.c + op.hg * op.b / 2, otherA = op.c - op.hg * op.b / 2, nOut = op.s; // нугас, эсрэг хүрээ
        const base = (ac) => A(hgA, ac), acFace = nOut > 0 ? t : 0;
        const [hx, hy] = base(acFace); const lv = v ? [nOut * op.b * k, 0] : [0, -nOut * op.b * k];
        if (cut) for (const al of [s0, s1]) { const [a1, b1] = A(al, 0), [a2, b2] = A(al, t); line(c, a1, b1, a2, b2, o.lw, ink); }
        const dsh = cut ? null : [o.fs * 0.3, o.fs * 0.25];
        line(c, hx, hy, hx + lv[0], hy + lv[1], thin * 1.5, ink, dsh);
        const [ox2, oy2] = A(otherA, acFace), a0 = Math.atan2(lv[1], lv[0]), a1 = Math.atan2(oy2 - hy, ox2 - hx); let da = a1 - a0; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
        c.beginPath(); c.arc(hx, hy, op.b * k, a0, a1, da < 0); c.lineWidth = thin * 0.8; c.strokeStyle = ink; c.setLineDash(dsh || []); c.stroke(); c.setLineDash([]);
        anchors.push({ t: "door", x: hx + lv[0] * 0.7 + (ox2 - hx) * 0.25, y: hy + lv[1] * 0.7 + (oy2 - hy) * 0.25 });
      }
    }
    // өрөөний нэр, талбай
    if (det > 0) for (const rm of ROOMS) { const [x0, y0, x1, y1, A] = roomClear(rm), [cx, cy] = P((x0 + x1) / 2, (y0 + y1) / 2), nm = rm[4 + fl], st = rm === ROOMS[4];
      const yy = st ? P(0, 6.2)[1] : cy; if (st) continue;
      txt(c, nm[0], cx, yy - o.fs * 0.9, { f: F(o.fs * 0.95, 800), a: "center", c: "#7c2d12" }); txt(c, nm[1], cx, yy + o.fs * 0.2, { f: F(o.fs * 0.72, 600), a: "center", c: "#334155" });
      txt(c, `${A.toFixed(1)} м²`, cx, yy + o.fs * 1.15, { f: F(o.fs * 0.72, 700), a: "center", c: "#334155" }); }
    // түвшин
    { const [lx, ly] = P(6.0, 4.4); const s = fmtLv(fl * FH); c.font = F(o.fs * 0.8, 700); const tw = c.measureText(s).width; c.fillStyle = "#fff"; c.fillRect(lx - tw / 2 - 6, ly - o.fs * 0.55, tw + 12, o.fs * 1.1); c.strokeStyle = ink; c.lineWidth = thin; c.strokeRect(lx - tw / 2 - 6, ly - o.fs * 0.55, tw + 12, o.fs * 1.1); txt(c, s, lx, ly, { f: F(o.fs * 0.8, 700), a: "center" }); anchors.push({ t: "level", x: lx - tw / 2, y: ly }); }
    // хэмжээс: урд (А) хана — нүх, тэнхлэг, нийт; баруун (1) хана
    const south = [-TE / 2, 12 + TE / 2]; for (const op of opsOf(0, fl)) south.push(op.c - op.b / 2, op.c + op.b / 2); south.sort((a, b) => a - b);
    const yb = (m) => P(0, -m)[1];
    dims(c, south.map((x) => P(x, 0)[0]), yb(1.05), false, yb(0.35), o, true); dims(c, AX.map((x) => P(x, 0)[0]), yb(1.85), false, yb(1.0), o); dims(c, [P(-TE / 2, 0)[0], P(12 + TE / 2, 0)[0]], yb(2.6), false, yb(1.8), o);
    const west = [-TE / 2, 10.5 + TE / 2]; for (const op of opsOf(3, fl)) west.push(op.c - op.b / 2, op.c + op.b / 2); west.sort((a, b) => a - b);
    const xl = (m) => P(-m, 0)[0];
    dims(c, west.map((y) => P(0, y)[1]).reverse(), xl(1.05), true, xl(0.35), o); dims(c, AY.map((y) => P(0, y)[1]).reverse(), xl(1.85), true, xl(1.0), o); dims(c, [P(0, 10.5 + TE / 2)[1], P(0, -TE / 2)[1]], xl(2.6), true, xl(1.8), o);
    // огтлолын шугам
    const cs = o.cfg, sp = secPos(cs), tk = o.lw * 1.6;
    const mark = (x, y, dx, dy) => { line(c, x, y, x + dx * o.fs * 1.3, y + dy * o.fs * 1.3, tk, ink); txt(c, "1", x + dx * o.fs * 1.9, y + dy * o.fs * 1.9, { f: F(o.fs * 1.1, 800), a: "center" }); anchors.push({ t: "cut", x, y }); };
    if (cs.dir === "x") { const [x, y0] = P(sp, -0.9), [, y1] = P(sp, 11.4); line(c, x, y0, x, y0 - o.fs * 1.2, tk, ink); line(c, x, y1, x, y1 + o.fs * 1.2, tk, ink); mark(x, y0, -1, 0); mark(x, y1, -1, 0); }
    else { const [x0, y] = P(-0.9, sp), [x1] = P(12.9, sp); line(c, x0, y, x0 + o.fs * 1.2, y, tk, ink); line(c, x1, y, x1 - o.fs * 1.2, y, tk, ink); mark(x0, y, 0, -1); mark(x1, y, 0, -1); }
    // хойд зүгийн сум
    { const [nx, ny] = P(13.4, 1.4); c.beginPath(); c.moveTo(nx, ny - o.fs * 1.4); c.lineTo(nx + o.fs * 0.5, ny + o.fs * 0.4); c.lineTo(nx, ny); c.lineTo(nx - o.fs * 0.5, ny + o.fs * 0.4); c.closePath(); c.fillStyle = ink; c.fill(); txt(c, "Х", nx, ny + o.fs * 1.1, { f: F(o.fs * 0.9, 800), a: "center" }); }
  }
  // ---------- фасад 1–4 ----------
  function facade(c, ox, oy, k, o) {
    const P = (x, h) => [ox + x * k, oy - h * k], ink = "#0f172a", thin = Math.max(1, o.lw * 0.4), x0 = -TE / 2, x1 = 12 + TE / 2;
    const [a, b] = P(x0, 2 * FH + PAR); c.fillStyle = "#f8f5ef"; c.fillRect(a, b, (x1 - x0) * k, (2 * FH + PAR) * k);
    const [pa, pb] = P(x0, 0); c.fillStyle = o.det ? hatchPat(c, Math.max(5, o.fs * 0.5), "#a8a29e", "#e7e5e4", thin * 0.7) : "#d6d3d1"; c.fillRect(pa, pb, (x1 - x0) * k, -GND * k);
    c.lineWidth = o.lw * 1.3; c.strokeStyle = ink; c.strokeRect(a, b, (x1 - x0) * k, (2 * FH + PAR - GND) * k);
    line(c, ...P(x0, 0), ...P(x1, 0), thin, ink); line(c, ...P(x0, 2 * FH), ...P(x1, 2 * FH), thin, ink);
    line(c, ...P(x0 - 0.12, 2 * FH + PAR), ...P(x1 + 0.12, 2 * FH + PAR), o.lw * 1.1, ink);
    for (const fl of [0, 1]) for (const op of opsOf(0, fl)) {
      const s0 = op.c - op.b / 2, h0 = fl * FH + op.sill, h1 = fl * FH + op.head, [u0, v0] = P(s0, h1), w = op.b * k, h = (h1 - h0) * k;
      if (op.k === "win") {
        c.fillStyle = "#c7dbea"; c.fillRect(u0, v0, w, h); c.lineWidth = o.lw * 0.8; c.strokeStyle = ink; c.strokeRect(u0, v0, w, h);
        line(c, u0 + w / 2, v0, u0 + w / 2, v0 + h, thin, ink); line(c, u0, v0 + h * 0.3, u0 + w, v0 + h * 0.3, thin, ink);
        if (o.det > 1) { line(c, u0 + w * 0.06, v0 + h * 0.36, u0 + w * 0.45, v0 + h * 0.65, thin * 0.6, "#64748b"); }
        c.fillStyle = "#d6d3d1"; c.fillRect(u0 - 0.06 * k, v0 + h, w + 0.12 * k, 0.07 * k); c.strokeRect(u0 - 0.06 * k, v0 + h, w + 0.12 * k, 0.07 * k);
        anchors.push({ t: "win", x: u0 + w * 0.25, y: v0 + h * 0.6 });
      } else {
        c.fillStyle = "#8b5e3c"; c.fillRect(u0, v0, w, h); c.lineWidth = o.lw * 0.8; c.strokeStyle = ink; c.strokeRect(u0, v0, w, h); line(c, u0 + w / 2, v0, u0 + w / 2, v0 + h, thin, ink);
        c.fillStyle = "#c7dbea"; c.fillRect(u0 + w * 0.12, v0 + h * 0.1, w * 0.26, h * 0.5); c.fillRect(u0 + w * 0.62, v0 + h * 0.1, w * 0.26, h * 0.5);
        const [ca, cb] = P(5.0, 2.7); c.fillStyle = "#94a3b8"; c.fillRect(ca, cb, 2 * k, 0.15 * k); c.strokeRect(ca, cb, 2 * k, 0.15 * k);
        const [ta, tb] = P(5.1, -0.02); c.fillStyle = "#cbd5e1"; c.fillRect(ta, tb, 1.8 * k, -GND * k * 0.98); c.strokeRect(ta, tb, 1.8 * k, -GND * k * 0.98);
        for (let i = 1; i < 3; i++) line(c, ta, tb + i * 0.15 * k, ta + 1.8 * k, tb + i * 0.15 * k, thin, ink);
        anchors.push({ t: "door", x: u0 + w * 0.3, y: v0 + h * 0.75 });
      }
    }
    line(c, ...P(x0 - 1.4, GND), ...P(x1 + 1.4, GND), o.lw * 2, ink);
    const xr = P(x1 + 0.6, 0)[0]; [[GND, "−0.450"], [0, "±0.000"], [FH, "+3.000"], [2 * FH, "+6.000"], [2 * FH + PAR, "+6.900"]].forEach(([h, s]) => { const [, y] = P(0, h); line(c, P(x1, 0)[0] + 4, y, xr, y, thin * 0.7, "#475569"); levelMark(c, xr, y, o.fs * 0.6, s, o); });
    [[0, "1"], [12, "4"]].forEach(([x, s]) => { const [px, py] = P(x, GND); line(c, px, py, px, py + o.fs * 1.4, thin, "#64748b", [o.fs * 0.6, o.fs * 0.2]); bubble(c, px, py + o.fs * 2.2, s, o); });
    dims(c, [P(x0, 0)[0], P(x1, 0)[0]], P(0, GND)[1] + o.fs * 4.1, false, P(0, GND)[1] + o.fs * 3.2, o, true);
  }
  // ---------- огтлол ----------
  function section(c, ox, oy, k, o) {
    const cs = o.cfg, sp = secPos(cs), dx = cs.dir === "x", ink = "#0f172a", thin = Math.max(1, o.lw * 0.4);
    const P = (u, h) => [ox + u * k, oy - h * k];
    const hatch = o.det === 0 ? ink : hatchPat(c, Math.max(5, o.fs * 0.42), "#334155", "#ffffff", Math.max(1, o.lw * 0.32));
    const conc = o.det === 0 ? "#334155" : hatchPat(c, Math.max(6, o.fs * 0.55), "#475569", "#e5e7eb", Math.max(1, o.lw * 0.3), -1);
    const cutR = [], cutC = [];
    const U = dx ? (w) => [w[1], w[3]] : (w) => [w[0], w[2]]; // ханын u муж (план тэгш өнцөгтөөс)
    // хана: огтлолын хавтгай хана дундуур гарвал (зузаан эсвэл дагуу)
    WALLS.forEach((w, wi) => {
      const r = wallRect(w); const inn = dx ? sp >= r[0] && sp <= r[2] : sp >= r[1] && sp <= r[3]; if (!inn) return;
      const [u0, u1] = U(r), ext = w[5] === "ext", along = dx ? isV(w) : !isV(w);
      for (let fl = 0; fl < 2; fl++) {
        const h0 = fl * FH, h1 = ext ? (fl + 1) * FH : fl * FH + FH - SLAB, ops = opsOf(wi, fl);
        if (!along) { // хөндлөн огтлогдсон: нүх энэ байрлалд байвал доод/дээд хэсэг
          const op = ops.find((q) => Math.abs(sp - q.c) < q.b / 2);
          if (op) { cutR.push([u0, h0, u1, h0 + op.sill], [u0, h0 + op.head, u1, h1]); if (op.k === "win") cutR.push({ win: [u0, h0 + op.sill, u1, h0 + op.head] }); }
          else cutR.push([u0, h0, u1, h1]);
        } else { let a = u0; for (const q of ops.sort((p2, q2) => p2.c - q2.c)) { cutR.push([a, h0, q.c - q.b / 2, h1], [q.c - q.b / 2, h0 + q.head, q.c + q.b / 2, h1]); if (q.sill > 0) cutR.push([q.c - q.b / 2, h0, q.c + q.b / 2, h0 + q.sill]); a = q.c + q.b / 2; } cutR.push([a, h0, u1, h1]); }
        if (ext && fl === 1) cutR.push([u0, 2 * FH, u1, 2 * FH + PAR]);
      }
      if (ext) cutR.push([u0, GND, u1, 0]);
      if (w[5] !== "part") cutC.push([(u0 + u1) / 2 - 0.45, -1.65, (u0 + u1) / 2 + 0.45, -1.2], [u0 - 0.02, -1.2, u1 + 0.02, GND]);
    });
    // хавтан (шатны нүх, завсрын талбай)
    const i0 = TE / 2, span = dx ? [i0, 10.5 - i0] : [i0, 12 - i0], inStairX = dx ? sp > ST.x0 && sp < ST.x3 : false, inStairY = !dx && sp > ST.y0 && sp < ST.y2;
    cutC.push([span[0], -0.15, span[1], 0]);
    if (dx && inStairX) cutC.push([span[0], FH - SLAB, ST.y0, FH]); else if (!dx && sp > ST.y0 && sp < ST.y2) { cutC.push([span[0], FH - SLAB, ST.x0, FH], [ST.x3, FH - SLAB, span[1], FH]); } else cutC.push([span[0], FH - SLAB, span[1], FH]);
    cutC.push([span[0], 2 * FH - SLAB, span[1], 2 * FH]);
    if ((dx && inStairX) || (!dx && sp > ST.y1 && sp < ST.y2)) cutC.push(dx ? [ST.y1, FH / 2 - 0.2, ST.y2, FH / 2] : [ST.x0, FH / 2 - 0.2, ST.x3, FH / 2]);
    // цаана харагдах хана (хамгийн ойроос), давхцал хасна
    const beyond = WALLS.map((w, wi) => ({ w, wi, r: wallRect(w) })).filter(({ w, r }) => (dx ? isV(w) && r[2] < sp : !isV(w) && r[1] > sp)).sort((p, q) => dx ? q.r[2] - p.r[2] : p.r[1] - q.r[1]);
    let cov = []; const sub = (iv) => { let res = [iv]; for (const [a, b] of cov) res = res.flatMap(([s, e]) => (b <= s || a >= e) ? [[s, e]] : [[s, Math.max(s, a)], [Math.min(e, b), e]].filter(([p, q]) => q - p > 1e-3)); return res; };
    for (const { w, wi, r } of beyond) {
      const [u0, u1] = U(r), vis = sub([u0, u1]); if (!vis.length) continue;
      for (const [s, e] of vis) for (let fl = 0; fl < 2; fl++) {
        const h0 = fl * FH, h1 = w[5] === "ext" ? (fl + 1) * FH + (fl ? PAR : 0) : fl * FH + FH - SLAB;
        line(c, ...P(s, h0), ...P(s, h1), thin, "#475569"); line(c, ...P(e, h0), ...P(e, h1), thin, "#475569");
        for (const op of opsOf(wi, fl)) { const a = op.c - op.b / 2, b2 = op.c + op.b / 2; if (b2 <= s || a >= e) continue; const [pu, pv] = P(Math.max(a, s), h0 + op.head); c.lineWidth = thin; c.strokeStyle = "#475569"; c.strokeRect(pu, pv, (Math.min(b2, e) - Math.max(a, s)) * k, (op.head - op.sill) * k); if (op.k === "door") line(c, pu, pv + (op.head - op.sill) * k, pu + (Math.min(b2, e) - Math.max(a, s)) * k * 0.5, pv, thin * 0.6, "#94a3b8"); }
      }
      cov.push([u0, u1]);
    }
    // шат
    const flightPoly = (y0, y1, hb, up) => { const pts = []; for (let i = 0; i < ST.n - 1; i++) { const ya = up ? y0 + i * ST.Tr : y0 - i * ST.Tr, yb2 = up ? ya + ST.Tr : ya - ST.Tr, h = hb + (i + 1) * ST.R; pts.push([ya, h], [yb2, h]); } return pts; };
    const drawFlightSec = (pts, hb, cut) => { c.beginPath(); const [fu, fv] = P(pts[0][0], hb); c.moveTo(fu, fv); let prevH = hb; for (const [u, h] of pts) { c.lineTo(...P(u, prevH)); c.lineTo(...P(u, h)); prevH = h; } const last = pts[pts.length - 1]; c.lineTo(...P(last[0], last[1] - 0.18)); c.lineTo(...P(pts[0][0], hb - 0.18)); c.closePath();
      if (cut) { c.fillStyle = conc; c.fill(); c.lineWidth = o.lw * 1.2; c.strokeStyle = ink; c.stroke(); } else { c.lineWidth = thin; c.strokeStyle = "#475569"; c.stroke(); } };
    if (dx && sp > ST.x0 - 0.01 && sp < ST.x3 + 0.01) {
      const f1 = flightPoly(ST.y0, ST.y1, 0, true), f2 = flightPoly(ST.y1, ST.y0, FH / 2, false);
      const inF1 = sp <= ST.x1, inF2 = sp >= ST.x2;
      if (!inF1) drawFlightSec(f1, 0, false);
      if (inF2 || inF1) drawFlightSec(inF1 ? f1 : f2, inF1 ? 0 : FH / 2, true);
      anchors.push({ t: "stair", x: P((ST.y0 + ST.y1) / 2, 0)[0], y: P(0, inF2 ? FH * 0.75 : FH * 0.3)[1] });
    } else if (!dx && sp > ST.y0 && sp < ST.y1) {
      const i = Math.floor((sp - ST.y0) / ST.Tr), h1 = (i + 1) * ST.R, j = Math.floor((ST.y1 - sp) / ST.Tr), h2 = FH / 2 + (j + 1) * ST.R;
      cutC.push([ST.x0, h1 - 0.2, ST.x1, h1], [ST.x2, h2 - 0.2, ST.x3, h2]); anchors.push({ t: "stair", x: P((ST.x0 + ST.x1) / 2, 0)[0], y: P(0, h1)[1] });
    }
    // зүсэгдсэн хэсгийг будах
    const fillR = (r, pat) => { const [a, b] = P(r[0], r[3]), w = (r[2] - r[0]) * k, h = (r[3] - r[1]) * k; c.fillStyle = pat; c.fillRect(a, b, w, h); };
    c.lineWidth = o.lw * 2; c.strokeStyle = ink; for (const r of cutR.concat(cutC)) if (Array.isArray(r) && r[3] - r[1] > 1e-3 && r[2] - r[0] > 1e-3) { const [a, b] = P(r[0], r[3]); c.strokeRect(a, b, (r[2] - r[0]) * k, (r[3] - r[1]) * k); }
    for (const r of cutR) if (Array.isArray(r) && r[3] - r[1] > 1e-3) fillR(r, hatch);
    for (const r of cutC) fillR(r, conc);
    for (const r of cutR) if (r.win) { const [u0, h0, u1, h1] = r.win, [a, b] = P(u0, h1), w = (u1 - u0) * k; c.lineWidth = thin; c.strokeStyle = ink; c.strokeRect(a, b, w, (h1 - h0) * k); line(c, a + w * 0.42, b, a + w * 0.42, b + (h1 - h0) * k, thin, ink); line(c, a + w * 0.58, b, a + w * 0.58, b + (h1 - h0) * k, thin, ink); }
    { const wr = cutR.find((r) => Array.isArray(r) && r[1] >= 0 && r[3] - r[1] > 1); if (wr) { const [a, b] = P((wr[0] + wr[2]) / 2, (wr[1] + wr[3]) / 2); anchors.push({ t: "wall", x: a, y: b }); } const sr = cutC.find((r) => r[1] > 2 && r[1] < 3); if (sr) { const [a, b] = P(sr[0] + 0.6, (sr[1] + sr[3]) / 2); anchors.push({ t: "slab", x: a, y: b }); } }
    // дээврийн бүрээс (дулаалга), газрын шугам
    { const [a, b] = P(span[0], 2 * FH + 0.25); c.fillStyle = o.det ? "#fde68a" : "#e5e7eb"; c.fillRect(a, b, (span[1] - span[0]) * k, 0.25 * k); c.lineWidth = thin; c.strokeStyle = ink; c.strokeRect(a, b, (span[1] - span[0]) * k, 0.25 * k);
      if (o.det) for (let u = span[0] + 0.15; u < span[1]; u += 0.3) { c.beginPath(); c.arc(...P(u, 2 * FH + 0.125), Math.max(1.5, 0.07 * k), 0, TAU); c.strokeStyle = "#a16207"; c.lineWidth = thin * 0.6; c.stroke(); } }
    const ue = dx ? 10.5 : 12; line(c, ...P(-TE / 2 - 1.5, GND), ...P(-TE / 2, GND), o.lw * 2, ink); line(c, ...P(ue + TE / 2, GND), ...P(ue + TE / 2 + 1.5, GND), o.lw * 2, ink);
    // түвшний тэмдэг, босоо хэмжээс, тэнхлэг
    const xl = P(-TE / 2 - 0.9, 0)[0]; [[GND, "−0.450"], [0, "±0.000"], [FH, "+3.000"], [2 * FH, "+6.000"], [2 * FH + PAR, "+6.900"]].forEach(([h, s]) => { const [, y] = P(0, h); line(c, xl, y, P(-TE / 2, 0)[0] - 4, y, thin * 0.7, "#475569"); levelMark(c, xl, y, o.fs * 0.6, s, o, true); });
    dims(c, [GND, 0, FH, 2 * FH, 2 * FH + PAR].map((h) => P(0, h)[1]).reverse(), P(ue + TE / 2 + 1.1, 0)[0], true, P(ue + TE / 2 + 0.3, 0)[0], o, true);
    (dx ? AY.map((y, i) => [y, AYN[i]]) : AX.map((x, i) => [x, AXN[i]])).forEach(([u, s]) => { const [px, py] = P(u, -1.65); line(c, px, P(0, 2 * FH + PAR)[1], px, py + o.fs * 0.6, thin * 0.6, "#94a3b8", [o.fs * 0.8, o.fs * 0.25, o.fs * 0.12, o.fs * 0.25]); bubble(c, px, py + o.fs * 1.4, s, o); });
  }
  // ---------- хуудас / харагдац ----------
  function render() {
    const c = dc, W = dcv.width, H = dcv.height, cf = cfg(); anchors = [];
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
    const det = cf.N <= 50 ? 2 : cf.N <= 100 ? 1 : 0, scS = "М " + (SC.find((s) => s[0] === cf.N) || SC[1])[1];
    const flN = cf.fl === 0 ? "1-р" : "2-р";
    const ttl = { plan: `${flN} давхрын план (тайрах өндөр ${fmtLv(cf.cutH)})`, facade: "Фасад 1–4 (урд)", section: `1–1 огтлол (${cf.dir === "x" ? "хөндлөн" : "дагуу"})` };
    const sf = sheetFit(cf), fits = sf.fits, use = sf.use;
    if (cf.view !== "sheet") {
      const vb = VB[cf.view], k = cf.view === "plan" ? Math.min((W - 640) / 17.4, (H - 170) / 15) : Math.min((W - 140) / vb[0], (H - 170) / vb[1]) * 0.98, o = { k, fs: 30, lw: 3.2, det, fl: cf.fl, cutH: cf.cutH, cfg: cf };
      const left = cf.view === "plan" ? 100 + 3.6 * k : cf.view === "facade" ? (W - 12.4 * k) / 2 - 0.6 * k : (W - (cf.dir === "x" ? 10.9 : 12.4) * k) / 2;
      const top = cf.view === "plan" ? 110 + 1.3 * k + 10.5 * k : cf.view === "facade" ? 150 + 7.2 * k : 140 + 7.4 * k;
      if (cf.view === "plan") plan(c, left, top, k, o); else if (cf.view === "facade") facade(c, left, top, k, o); else section(c, left, top, k, o);
      title(c, W / 2, 56, ttl[cf.view], scS, o);
      if (cf.view === "plan") { // экспликаци
        const ex = W - 560, ey = 150, rw = 520, rh = 40; c.lineWidth = 2; c.strokeStyle = "#0f172a"; txt(c, "Өрөөний экспликаци", ex + rw / 2, ey - 26, { f: F(28, 800), a: "center" });
        c.strokeRect(ex, ey, rw, rh * (ROOMS.length + 2)); line(c, ex + 80, ey, ex + 80, ey + rh * (ROOMS.length + 2), 1.5, "#0f172a"); line(c, ex + 400, ey, ex + 400, ey + rh * (ROOMS.length + 2), 1.5, "#0f172a");
        txt(c, "№", ex + 40, ey + rh / 2, { f: F(22, 800), a: "center" }); txt(c, "Нэр", ex + 240, ey + rh / 2, { f: F(22, 800), a: "center" }); txt(c, "м²", ex + 460, ey + rh / 2, { f: F(22, 800), a: "center" });
        let tot = 0; ROOMS.forEach((r, i) => { const y = ey + rh * (i + 1.5), A = roomClear(r)[4]; tot += A; line(c, ex, ey + rh * (i + 1), ex + rw, ey + rh * (i + 1), 1, "#94a3b8"); const nm = r[4 + cf.fl];
          txt(c, nm[0], ex + 40, y, { f: F(22, 700), a: "center" }); txt(c, nm[1], ex + 92, y, { f: F(22, 600) }); txt(c, A.toFixed(1), ex + 460, y, { f: F(22, 700), a: "center" }); });
        line(c, ex, ey + rh * (ROOMS.length + 1), ex + rw, ey + rh * (ROOMS.length + 1), 2, "#0f172a"); txt(c, "Нийт ашигт талбай", ex + 92, ey + rh * (ROOMS.length + 1.5), { f: F(22, 800) }); txt(c, tot.toFixed(1), ex + 460, ey + rh * (ROOMS.length + 1.5), { f: F(22, 800), a: "center" });
        const ly = ey + rh * (ROOMS.length + 2) + 50; txt(c, "Тэмдэглэгээ", ex, ly, { f: F(24, 800) });
        [["Даацын хана (тоосго 380/250)", hatchPat(c, 13, "#334155", "#fff", 1.3)], ["Хуваах хана (120)", hatchPat(c, 9, "#64748b", "#f8fafc", 1, -1)]].forEach(([s, p], i) => { c.fillStyle = p; c.fillRect(ex, ly + 26 + i * 44, 70, 26); c.strokeRect(ex, ly + 26 + i * 44, 70, 26); txt(c, s, ex + 86, ly + 39 + i * 44, { f: F(21, 600) }); });
        txt(c, `Тайрах хавтгай: ${flN} давхрын шалнаас ${cf.cutH.toFixed(2)} м`, ex, ly + 130, { f: F(20, 600), c: "#475569" });
      }
    } else {
      const [sw, sh] = FMT[cf.fmt] || FMT.A3, pxmm = Math.min(W / sw, H / sh), ox = (W - sw * pxmm) / 2, oy = (H - sh * pxmm) / 2, m2 = (m) => m * 1000 / cf.N * pxmm;
      c.fillStyle = "#e2e8f0"; c.fillRect(0, 0, W, H); c.fillStyle = "#ffffff"; c.fillRect(ox, oy, sw * pxmm, sh * pxmm);
      c.lineWidth = Math.max(1.5, 0.7 * pxmm); c.strokeStyle = "#0f172a"; c.strokeRect(ox + 20 * pxmm, oy + 5 * pxmm, (sw - 25) * pxmm, (sh - 10) * pxmm);
      const o = { k: m2(1), fs: Math.max(7, 3.5 * pxmm * (cf.N <= 50 ? 1 : cf.N >= 200 ? 0.8 : 0.9)), lw: Math.max(1, 0.5 * pxmm), det, fl: cf.fl, cutH: cf.cutH, cfg: cf };
      const gx = ox + 26 * pxmm, gy = oy + 10 * pxmm, gap = 8 * pxmm, pw = m2(VB.plan[0]), ph = m2(VB.plan[1]), fw = m2(VB.facade[0]), fhh = m2(VB.facade[1]), sw2 = m2(VB.section[0]), shh = m2(VB.section[1]);
      const tbW = 185 * pxmm, tbH = 55 * pxmm, row1H = Math.max(ph, fhh);
      c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
      plan(c, gx + m2(3.6), gy + m2(1.4 + 10.5), o.k, o); txt(c, ttl.plan, gx + pw / 2, gy + o.fs * 0.2, { f: F(o.fs, 800), a: "center" });
      facade(c, gx + pw + gap + m2(1.8), gy + m2(7.6), o.k, o); txt(c, ttl.facade, gx + pw + gap + fw / 2, gy + o.fs * 0.2, { f: F(o.fs, 800), a: "center" });
      section(c, gx + m2(2.6), gy + row1H + gap + m2(7.6), o.k, o); txt(c, ttl.section, gx + sw2 / 2, gy + row1H + gap + o.fs * 0.2, { f: F(o.fs, 800), a: "center" });
      c.restore();
      // гарчгийн хүснэгт (ГОСТ 21.101, 185×55 мм)
      const tx = ox + (sw - 5) * pxmm - tbW, ty = oy + (sh - 5) * pxmm - tbH; c.fillStyle = "#fff"; c.fillRect(tx, ty, tbW, tbH); c.lineWidth = Math.max(1.5, 0.7 * pxmm); c.strokeRect(tx, ty, tbW, tbH);
      [15, 30, 40].forEach((mm) => line(c, tx, ty + mm * pxmm, tx + tbW, ty + mm * pxmm, Math.max(1, 0.35 * pxmm), "#0f172a")); line(c, tx + 65 * pxmm, ty, tx + 65 * pxmm, ty + tbH, Math.max(1, 0.35 * pxmm), "#0f172a"); line(c, tx + 150 * pxmm, ty + 30 * pxmm, tx + 150 * pxmm, ty + tbH, Math.max(1, 0.35 * pxmm), "#0f172a");
      const tf = Math.max(8, 3.2 * pxmm);
      txt(c, "Сургалтын төсөл · 2 давхар барилга", tx + 108 * pxmm, ty + 7.5 * pxmm, { f: F(tf * 1.1, 800), a: "center" });
      txt(c, "Архитектурын шийдэл (АШ)", tx + 108 * pxmm, ty + 22.5 * pxmm, { f: F(tf, 700), a: "center" });
      txt(c, "План, фасад, огтлол", tx + 108 * pxmm, ty + 35 * pxmm, { f: F(tf, 700), a: "center" });
      txt(c, scS, tx + 108 * pxmm, ty + 47.5 * pxmm, { f: F(tf, 800), a: "center" }); txt(c, `${cf.fmt} · 1/1`, tx + 167 * pxmm, ty + 47.5 * pxmm, { f: F(tf, 700), a: "center" });
      txt(c, "Зурсан: оюутан", tx + 4 * pxmm, ty + 7.5 * pxmm, { f: F(tf * 0.9, 600) }); txt(c, "Шалгасан: багш", tx + 4 * pxmm, ty + 22.5 * pxmm, { f: F(tf * 0.9, 600) }); txt(c, "Улаанбаатар", tx + 4 * pxmm, ty + 47.5 * pxmm, { f: F(tf * 0.9, 600) });
      txt(c, `${cf.fmt} ${sw}×${sh} мм`, ox + sw * pxmm - 8, oy + 3 * pxmm + 2, { f: F(Math.max(9, 2.6 * pxmm), 700), a: "right", c: "#475569" });
      if (!fits) { c.save(); c.translate(W / 2, H / 2); c.rotate(-0.18); c.strokeStyle = "rgba(220,38,38,.85)"; c.lineWidth = 8; rr(c, -430, -70, 860, 140, 18); c.stroke(); txt(c, "ХУУДСАНД БАГТАХГҮЙ", 0, 0, { f: F(64, 800), a: "center", c: "rgba(220,38,38,.9)" }); c.restore(); }
    }
    // асуултын тэмдэг
    if (quiz) { let a = anchors.filter((p) => p.t === quiz.t); if (!a.length) { quiz = null; } else { const p = a[quiz.i % a.length]; quiz.x = p.x; quiz.y = p.y;
      const lx = p.x + (p.x > W * 0.8 ? -110 : 110), ly = p.y + (p.y < 160 ? 110 : -110); line(c, p.x, p.y, lx, ly, 6, "#dc2626"); c.beginPath(); c.arc(p.x, p.y, 12, 0, TAU); c.fillStyle = "#dc2626"; c.fill();
      c.beginPath(); c.arc(lx, ly, 46, 0, TAU); c.fillStyle = "#dc2626"; c.fill(); c.lineWidth = 5; c.strokeStyle = "#fff"; c.stroke(); txt(c, "?", lx, ly + 3, { f: F(58, 800), a: "center", c: "#fff" }); } }
    dtex.needsUpdate = true; state.fits = fits; state.use = use;
  }
  const state = { fits: true, use: 0 };
  // Хуудсанд багтах эсэх (мм): план + фасад дээд эгнээнд, огтлол + гарчгийн хүснэгт (185×55) доод эгнээнд; зай 8 мм
  function sheetFit(cf) {
    const [sw, sh] = FMT[cf.fmt] || FMT.A3, m2 = (m) => m * 1000 / cf.N, gap = 8, availW = sw - 31, availH = sh - 15;
    const pw = m2(VB.plan[0]), ph = m2(VB.plan[1]), fw = m2(VB.facade[0]), fhh = m2(VB.facade[1]), sw2 = m2(VB.section[0]), shh = m2(VB.section[1]);
    const fits = pw + gap + fw <= availW && Math.max(ph, fhh) + gap + Math.max(shh, 55) <= availH && sw2 + gap + 185 <= availW;
    return { fits, use: (pw * ph + fw * fhh + sw2 * shh) / (availW * availH) * 100 };
  }
  function apply3D() {
    const cf = cfg(), v = cf.view, sp = secPos(cf);
    const hcut = BY + (cf.fl * FH + cf.cutH - GND) * S;
    clipH.constant = v === "plan" ? hcut : 1e3;
    if (cf.dir === "x") { clipV.normal.set(-1, 0, 0); clipV.constant = v === "section" ? MX0 + sp * S : 1e3; }
    else { clipV.normal.set(0, 0, -1); clipV.constant = v === "section" ? MZ0 - sp * S : 1e3; }
    qH.visible = v === "plan"; qH.position.set(MX0 + 6 * S, hcut + 0.003, MZ0 - 5.25 * S);
    qV.visible = v === "section";
    if (cf.dir === "x") { qV.scale.set(12.6 * S, 8.2 * S, 1); qV.rotation.set(0, Math.PI / 2, 0); qV.position.set(MX0 + sp * S + 0.003, BY + (8.2 / 2 - 0.6) * S, MZ0 - 5.25 * S); }
    else { qV.scale.set(14.4 * S, 8.2 * S, 1); qV.rotation.set(0, 0, 0); qV.position.set(MX0 + 6 * S, BY + (8.2 / 2 - 0.6) * S, MZ0 - sp * S - 0.003); }
    if (v === "plan") { lbCut.set(`Тайрах хавтгай ${fmtLv(cf.fl * FH + cf.cutH)}`); lbCut.pos[0] = MX0 + 12.7 * S; lbCut.pos[1] = hcut; lbCut.pos[2] = MZ0 - 0.2; lbCut.show(true); }
    else if (v === "section") { lbCut.set(`1–1 огтлолын хавтгай (${cf.dir === "x" ? "x" : "y"} = ${sp.toFixed(2)} м)`); if (cf.dir === "x") { lbCut.pos[0] = MX0 + sp * S; lbCut.pos[2] = MZ0 + 0.3; } else { lbCut.pos[0] = MX0 + 12.9 * S; lbCut.pos[2] = MZ0 - sp * S; } lbCut.pos[1] = BY + 7.8 * S; lbCut.show(true); }
    else lbCut.show(false);
  }
  const QOPT = [["door", "Хаалга (нээгдэх чиглэлтэй)"], ["win", "Цонх"], ["stair", "Шат (маршийн чиглэл)"], ["axis", "Зохицуулах тэнхлэг"], ["level", "Түвшний тэмдэг"], ["dim", "Хэмжээсийн гинж (мм)"], ["cut", "Огтлолын шугам"], ["wall", "Даацын хана (зүсэгдсэн)"], ["part", "Хуваах хана"], ["slab", "Хучилтын хавтан (зүсэгдсэн)"]];
  const qName = (t) => (QOPT.find((q) => q[0] === t) || ["", "—"])[1];
  let ren = null, prevClip = true;
  const hook = new T.Mesh(new T.PlaneGeometry(0.01, 0.01), basic(X, { c: "#ffffff", op: 0 })); hook.position.set(0, -0.5, 0); hook.frustumCulled = false; X.g.add(hook);
  hook.onBeforeRender = (r) => { if (!ren) { ren = r; prevClip = r.localClippingEnabled; } r.localClippingEnabled = true; };
  function bars() { const fl = +X.p.floor; X.bars(ROOMS.map((r) => [r[4 + fl][0], +roomClear(r)[4].toFixed(1), r === ROOMS[4] || r === ROOMS[1] ? "#94a3b8" : "#c2410c"])); }

  return {
    title: "Архитектурын зураг: план, фасад, огтлол — загвараас зураг гаргах",
    goal: "2 давхар барилгын 3D загварыг <b>хэвтээ (план) ба босоо (огтлол) хавтгайгаар зүсэж</b>, ГОСТ 21.501 / 21.101-ийн дүрмээр план, фасад, огтлолын зураг гаргах: хананы штрих, хаалганы нээгдэх нум, цонхны тэмдэг, хэмжээсийн гинж, тэнхлэг, түвшний тэмдэг; масштаб ба хуудасны форматыг сонгож багтах эсэхийг шалгах.",
    kit: ["Барилгын загвар (2 давхар, 12.0 × 10.5 м тэнхлэгээр)", "Зүсэх хавтгай — хэвтээ (+1.2 м), босоо (1–1)", "Зургийн самбар, хуудас А3/А2/А1", "Масштабын шугам 1:50, 1:100, 1:200", "Гарчгийн хүснэгт (185×55 мм)"],
    theory: "<p><b>План</b> — барилгыг шалнаас ~1.0–1.5 м (ихэвчлэн +1.2 м) өндөрт хэвтээ хавтгайгаар зүсээд дээрээс харсан дүрс; зүсэгдсэн хана штрихтэй, цонх, хаалганы нүх ил гарна. <b>Огтлол</b> — босоо хавтгайгаар зүсэж, харах чиглэлийн дагуух бүх элементийг (хучилт, шат, цаана байгаа хана) харуулна. <b>Фасад</b> — гаднаас харсан дүрс.</p>" +
      "<p>Масштаб: зургийн хэмжээ = бодит хэмжээ / N. 12.38 м урттай фасад 1:100-д 124 мм, 1:50-д 248 мм. 1:200-д хананы зузааныг хар өнгөөр бөглөнө (ГОСТ 21.501). Хэмжээсийг мм-ээр, түвшний тэмдгийг метрээр (±0.000 = 1-р давхрын цэвэр шал, гурван оронтой) бичнэ.</p>" +
      "<p>Шат: R = 3000/18 = 167 мм, T = 280 мм → 2R + T = 613 мм (600–640 ✓). Хуудасны формат: А3 420×297, А2 594×420, А1 841×594 мм; зүүн талд 20 мм хавтасны зай, бусад нь 5 мм; гарчгийн хүснэгт 185×55 мм.</p>",
    safety: "Зургийн самбар тогтвортой эсэхийг шалга; харандааг хурц хутгаар биш, тусгай ирлүүрээр ирлэнэ. Компьютерээр удаан зурахдаа 45–60 минут тутам нүдээ амраа.",
    steps: ["3D загварыг эргүүлж, давхар ба өрөөнүүдтэй танилцах", "Хэвтээ зүсэлтийг +1.2 м-т тавьж давхрын план гаргах (тайрах өндрийг өөрчилж нөлөөг ажиглах)", "Босоо зүсэлтийн байрлал, чиглэлийг сонгож 1–1 огтлол гаргах", "Фасадыг гаргаж түвшний тэмдгүүдийг шалгах", "Масштаб, хуудасны форматыг сонгож багтах эсэхийг шалгаж бүртгэх", "«Асуулт» — зурган дээрх элементийг таних (≥ 3 зөв)"],
    params: [
      { k: "dwg", n: "Зураг", opts: [["plan", "План (хэвтээ зүсэлт)"], ["section", "Огтлол (босоо зүсэлт)"], ["facade", "Фасад"], ["sheet", "Хуудас бүтнээр"]], v: "plan" },
      { k: "floor", n: "Давхар", opts: [[0, "1-р давхар"], [1, "2-р давхар"]], v: 0 },
      { k: "cutH", n: "Тайрах өндөр (шалнаас)", u: "м", min: 0.3, max: 2.7, step: 0.05, v: 1.2 },
      { k: "sdir", n: "Огтлолын чиглэл", opts: [["x", "Хөндлөн (А–В тэнхлэг дагуу)"], ["y", "Дагуу (1–4 тэнхлэг дагуу)"]], v: "x" },
      { k: "spos", n: "Огтлолын байрлал", u: "м", min: 0.5, max: 11.5, step: 0.05, v: 5.5 },
      { k: "scale", n: "Масштаб", opts: SC, v: 100 },
      { k: "fmt", n: "Хуудасны формат", opts: [["A3", "А3 (420×297)"], ["A2", "А2 (594×420)"], ["A1", "А1 (841×594)"]], v: "A3" },
      { k: "ans", n: "Асуултын хариулт", opts: QOPT, v: "door" },
    ],
    actions: [{ k: "q", n: "Асуулт", icon: "play", pri: true }, { k: "chk", n: "Хариулт шалгах", icon: "check" }, { k: "rec", n: "Хуудас бүртгэх", icon: "rec" }],
    chart: { x: "Өрөө", y: "Цэвэр талбай, м²" },
    cols: ["Даалгавар", "Хариулт / утга", "Зөв / шаардлага", "Үнэлгээ"],
    view: { pos: [0.5, 8.6, 16.8], target: [0.4, 2.3, -0.5] },
    reset() { quiz = null; score = { ok: 0, n: 0 }; X.result(null); dirty = true; apply3D(); bars(); mdl.traverse((m) => { if (m.isMesh && (m.userData.noShadow || m.material.transparent)) m.castShadow = false; }); },
    onParam(k) {
      dirty = true;
      if (k === "dwg") { const v = X.p.dwg; if (v === "plan") X.step(1); else if (v === "section") X.step(2); else if (v === "facade") X.step(3); }
      if (k === "cutH" || k === "floor") X.step(1);
      if (k === "spos" || k === "sdir") X.step(2);
      if (k === "scale" || k === "fmt") X.step(4);
      if (k === "floor") bars();
      if (k !== "ans") X.step(0);
    },
    onAction(k) {
      if (k === "q") { const types = [...new Set(anchors.map((a) => a.t))]; if (!types.length) return; const t = types[Math.floor(Math.random() * types.length)]; quiz = { t, i: Math.floor(Math.random() * 6) }; dirty = true; X.note("Улаан «?» тэмдэгтэй элемент юу вэ? «Асуултын хариулт»-аас сонгоод «Хариулт шалгах» дар"); }
      else if (k === "chk") {
        if (!quiz) { X.note("Эхлээд «Асуулт» товчийг дарна уу", true); return; }
        const ok = X.p.ans === quiz.t; score.n++; if (ok) score.ok++;
        X.row([`Элемент таних (${X.p.dwg === "sheet" ? "хуудас" : X.p.dwg === "plan" ? "план" : X.p.dwg === "facade" ? "фасад" : "огтлол"})`, qName(X.p.ans), qName(quiz.t), ok ? "✓ зөв" : "✗ буруу"]);
        X.note(ok ? "Зөв!" : `Буруу — зөв хариулт: ${qName(quiz.t)}`, !ok); quiz = null; dirty = true;
        if (score.ok >= 3) X.step(5);
        X.result(`Асуулт: <b>${score.ok}/${score.n}</b> зөв (${Math.round(score.ok / score.n * 100)} %). ${score.ok >= 3 ? "Зургийн тэмдэглэгээг сайн эзэмшжээ." : "Дор хаяж 3 зөв хариулт шаардлагатай."}`);
      } else if (k === "rec") {
        const cf = cfg(), [sw, sh] = FMT[cf.fmt]; const mmW = Math.round(12.38 * 1000 / cf.N), mmH = Math.round(7.35 * 1000 / cf.N);
        if (X.p.dwg !== "sheet") { X.setParam("dwg", "sheet"); dirty = true; render(); apply3D(); }
        X.row([`Хуудас ${cf.fmt} (${sw}×${sh}), М 1:${cf.N}`, `фасад ${mmW}×${mmH} мм; ашиглалт ${state.use.toFixed(0)} %`, "3 зураг + гарчиг багтах", state.fits ? (cf.N >= 200 ? "✓ багтана (жижиг — нарийвчлал бага)" : "✓ багтана") : "✗ багтахгүй"]);
        X.step(4); X.result(state.fits ? `М 1:${cf.N}, ${cf.fmt}: гурван зураг гарчгийн хүснэгттэй багтлаа (ашиглалт ≈ ${state.use.toFixed(0)} %).${cf.N >= 200 ? " Гэвч 1:200 нь ажлын зурагт хэт жижиг — 1:100 ашиглана." : ""}` : `М 1:${cf.N}-д ${cf.fmt} хуудсанд багтахгүй — масштабыг багасгах (1:${cf.N * 2}) эсвэл том формат сонгох хэрэгтэй.`);
      }
    },
    tick() { if (dirty) { dirty = false; render(); apply3D(); } },
    read() {
      const cf = cfg(); return [["Зураг", { plan: "План", section: "1–1 огтлол", facade: "Фасад 1–4", sheet: "Хуудас" }[cf.view]], ["Масштаб", "1:" + cf.N], ["Тайрах түвшин", fmtLv(cf.fl * FH + cf.cutH), "м"],
        ["Огтлол", `${cf.dir === "x" ? "x" : "y"} = ${secPos(cf).toFixed(2)}`, "м"], ["Фасад хуудсан дээр", `${Math.round(12.38 * 1000 / cf.N)} × ${Math.round(7.35 * 1000 / cf.N)}`, "мм"], ["Хуудас " + cf.fmt, sheetFit(cf).fits ? "багтана ✓" : "багтахгүй ✗"], ["Асуулт", `${score.ok}/${score.n}`]];
    },
    snap: () => ({ q: quiz ? { t: quiz.t, i: quiz.i } : null, s: score }),
    load(s) { if (!s) return; quiz = s.q ? { t: s.q.t, i: s.q.i } : null; score = s.s || { ok: 0, n: 0 }; dirty = true; },
    dispose() { if (ren) ren.localClippingEnabled = prevClip; },
  };
};

/* ======================= maquette — макетын эд анги, лазер зүсэлт, угсралт ======================= */
MODES.maquette = (X) => {
  const T = X.T, SW = 600, SH = 400, MG = 5;
  const BLD = {
    house: { n: "Хувийн сууц (2 давхар, хоёр налуу)", L: 10, W: 8, H: 6.0, fl: 2, roof: "gable", ridge: 2.4, oh: 0.4, wl: [3, 1.4, 1.4], ws: [1, 1.0, 1.2], door: true },
    school: { n: "Сургуулийн байр (3 давхар)", L: 36, W: 14, H: 11.4, fl: 3, roof: "flat", par: 0.6, wl: [10, 2.4, 1.8], ws: [2, 1.5, 1.8], door: true },
    apt: { n: "Орон сууц (9 давхар)", L: 27, W: 12, H: 28.2, fl: 9, roof: "flat", par: 1.2, wl: [8, 1.5, 1.5], ws: [2, 1.0, 1.5], door: true },
    ger: { n: "Монгол гэр (5 ханатай, Ø 6 м)", D: 6.0, Hw: 1.6, Hc: 2.6, rt: 0.6 },
  };
  const MAT = {
    foam: { n: "Пенокартон 5 мм", t: 5, v: 18, kerf: 0.35, price: 9000, col: "#f8fafc", sh: "#f5f5f0" },
    ply: { n: "Фанер 3 мм", t: 3, v: 12, kerf: 0.2, price: 7500, col: "#d9b98f", sh: "#dcc097" },
    acr: { n: "Акрил (PMMA) 2 мм", t: 2, v: 10, kerf: 0.15, price: 22000, col: "#dbeafe", sh: "#e8f1fb", op: 0.55 },
    card: { n: "Картон 1.5 мм", t: 1.5, v: 35, kerf: 0.15, price: 2500, col: "#c8a97e", sh: "#cdb089" },
  };
  const VENG = 150, VRAP = 300, PIERCE = 0.15, RATE = 2000;

  /* ---- эд анги үүсгэх (мм, y доош) ---- */
  function parts(bk, N, mk, win, slabs) {
    const B = BLD[bk], M = MAT[mk], k = 1000 / N, t = M.t, kf = M.kerf, out = [];
    const add = (p) => { p.w += kf; p.h += kf; (p.holes || []).forEach((h) => { h[0] += kf; h[1] += kf; /* контур k/2-оор томорсон + нүх k/2-оор жижгэрсэн */ h[2] = Math.max(0.2, h[2] - kf); h[3] = Math.max(0.2, h[3] - kf); }); out.push(p); return p; };
    if (bk === "ger") {
      const R = B.D / 2, hA = (B.Hc - B.Hw) * R / (R - B.rt), Rs = Math.hypot(R, hA) * k, rs = Rs * B.rt / R, th = TAU * R / Math.hypot(R, hA);
      const len = Math.PI * (B.D * k - t), hw = B.Hw * k, dw = 0.9 * k, dh = 1.3 * k;
      add({ name: "Хана (тууз)", w: len + 8, h: hw, holes: win !== "none" ? [[len / 2 - dw / 2, hw - dh, dw, dh]] : [], kind: "strip" });
      // конусын дэлгэц: бүтэн өнцөг θ (гарц дээш харсан)
      const a0 = -Math.PI / 2 + (TAU - th) / 2 + Math.PI, pts = []; let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9;
      for (let i = 0; i <= 40; i++) { const a = a0 + th * i / 40; for (const r of [Rs, rs]) { const x = Math.cos(a) * r, y = -Math.sin(a) * r; mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mny = Math.min(mny, y); mxy = Math.max(mxy, y); } }
      add({ name: "Дээвэр (конусын дэлгэц)", w: mxx - mnx, h: mxy - mny, kind: "sector", sec: { Rs, rs, th, a0, cx: -mnx, cy: -mny } });
      add({ name: "Тооно", w: 2 * B.rt * k * 1.15, h: 2 * B.rt * k * 1.15, kind: "disc" });
      add({ name: "Суурь хавтан", w: (B.D + 3) * k, h: (B.D + 3) * k, kind: "rect", base: true });
      return { list: out, k, t, B };
    }
    const fh = (B.H - (B.par || 0)) / B.fl, H = B.H * k, L = B.L * k, W = B.W * k;
    const holesFor = (len, cnt, ww, wh, isFront) => { if (win === "none") return []; const hs = []; for (let f = 0; f < B.fl; f++) for (let i = 0; i < cnt; i++) {
      const cx = (i + 0.5) * len / cnt; let w2 = ww * k, h2 = wh * k, sill = (f * fh + 0.9) * k; if (isFront && B.door && f === 0 && i === Math.floor(cnt / 2)) { w2 = 1.2 * k; h2 = 2.2 * k; sill = 0; }
      hs.push([cx - w2 / 2, H - sill - h2, w2, h2]); } return hs; };
    add({ name: "Урд хана", w: L, h: H, holes: holesFor(L, B.wl[0], B.wl[1], B.wl[2], true), kind: "wall", role: "front" });
    add({ name: "Арын хана", w: L, h: H, holes: holesFor(L, B.wl[0], B.wl[1], B.wl[2], false), kind: "wall", role: "back" });
    const sideW = W - 2 * t, gable = B.roof === "gable", ap = gable ? B.ridge * k : 0;
    for (const s of [1, -1]) { const p = add({ name: s > 0 ? "Хажуу хана (зүүн)" : "Хажуу хана (баруун)", w: sideW, h: H + ap, holes: holesFor(sideW, B.ws[0], B.ws[1], B.ws[2], false).map((h) => [h[0], h[1] + ap, h[2], h[3]]), kind: gable ? "pent" : "wall", role: "side", s, ap }); }
    if (gable) { const sl = Math.hypot(B.W / 2, B.ridge) * k + B.oh * k; add({ name: "Дээврийн налуу А", w: L + 2 * B.oh * k, h: sl + t, kind: "rect", role: "roofA" }); add({ name: "Дээврийн налуу Б", w: L + 2 * B.oh * k, h: sl, kind: "rect", role: "roofB" }); }
    else add({ name: "Дээврийн хавтан", w: L - 2 * t, h: W - 2 * t, kind: "rect", role: "roof" });
    if (slabs) for (let f = 1; f < B.fl; f++) add({ name: `Давхрын хавтан ${f}`, w: L - 2 * t, h: W - 2 * t, kind: "rect", role: "slab", f });
    add({ name: "Суурь хавтан", w: (B.L + 6) * k, h: (B.W + 6) * k, kind: "rect", base: true });
    return { list: out, k, t, B, fh };
  }
  // хэлбэрийн контурууд (эд ангийн локал мм, y доош): [{pts, eng}] — дотор нүх эхэнд, гадна контур сүүлд
  function contours(p, win) {
    const C = [];
    for (const h of p.holes || []) C.push({ pts: [[h[0], h[1]], [h[0] + h[2], h[1]], [h[0] + h[2], h[1] + h[3]], [h[0], h[1] + h[3]]], eng: win === "eng" });
    if (p.kind === "pent") C.push({ pts: [[0, p.h], [p.w, p.h], [p.w, p.ap], [p.w / 2, 0], [0, p.ap]] });
    else if (p.kind === "disc") { const r = p.w / 2, pts = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; pts.push([r + Math.cos(a) * r, r + Math.sin(a) * r]); } C.push({ pts }); }
    else if (p.kind === "sector") { const s = p.sec, pts = []; for (let i = 0; i <= 40; i++) { const a = s.a0 + s.th * i / 40; pts.push([s.cx + Math.cos(a) * s.Rs, s.cy - Math.sin(a) * s.Rs]); } for (let i = 40; i >= 0; i--) { const a = s.a0 + s.th * i / 40; pts.push([s.cx + Math.cos(a) * s.rs, s.cy - Math.sin(a) * s.rs]); } C.push({ pts }); }
    else C.push({ pts: [[0, 0], [p.w, 0], [p.w, p.h], [0, p.h]] });
    return C;
  }
  const polyLen = (pts) => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; };
  const polyArea = (pts) => { let s = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
  // тавиурын (shelf FFDH) байрлуулалт
  function nest(list, gap) {
    const items = list.map((p, i) => { let w = p.w, h = p.h, rot = false; if (h > w && h <= SW - 2 * MG && w <= SH - 2 * MG) { [w, h] = [h, w]; rot = true; } if (w > SW - 2 * MG && h <= SW - 2 * MG && w <= SH - 2 * MG) { [w, h] = [h, w]; rot = !rot; } return { p, i, w, h, rot }; });
    items.sort((a, b) => b.h - a.h || b.w - a.w);
    const sheets = [], over = [], place = [];
    for (const it of items) {
      if (it.w > SW - 2 * MG + 1e-6 || it.h > SH - 2 * MG + 1e-6) { over.push(it.p); continue; }
      let done = false;
      for (let s = 0; s < sheets.length && !done; s++) { const sh = sheets[s];
        for (const f of sh.shelves) if (it.h <= f.h + 1e-6 && f.x + it.w <= SW - MG + 1e-6) { place.push({ p: it.p, s, x: f.x, y: f.y, w: it.w, h: it.h, rot: it.rot }); f.x += it.w + gap; done = true; break; }
        if (!done && sh.top + it.h <= SH - MG + 1e-6) { const f = { y: sh.top, h: it.h, x: MG }; sh.shelves.push(f); sh.top += it.h + gap; place.push({ p: it.p, s, x: f.x, y: f.y, w: it.w, h: it.h, rot: it.rot }); f.x += it.w + gap; done = true; } }
      if (!done) { const sh = { shelves: [], top: MG }; sheets.push(sh); const f = { y: MG, h: it.h, x: MG }; sh.shelves.push(f); sh.top += it.h + gap; place.push({ p: it.p, s: sheets.length - 1, x: MG, y: MG, w: it.w, h: it.h, rot: it.rot }); f.x += it.w + gap; }
    }
    return { place, n: sheets.length, over };
  }
  // ажлын явц: хуудас бүрийн сегментүүд (цаг хугацаагаар параметрчилсэн)
  function plan(st) {
    const M = MAT[X.p.mat], win = X.p.win; const sheets = [];
    for (let s = 0; s < st.nest.n; s++) sheets.push({ segs: [], T: 0, cut: 0, eng: 0, trav: 0, pier: 0 });
    let cx = 0, cy = 0, cs = -1;
    for (const pl of st.nest.place) {
      const sh = sheets[pl.s]; if (cs !== pl.s) { cx = 0; cy = 0; cs = pl.s; }
      const tf = (q) => pl.rot ? [pl.x + q[1], pl.y + (pl.p.w - q[0])] : [pl.x + q[0], pl.y + q[1]];
      for (const c of contours(pl.p, win)) {
        const P = c.pts.map(tf), d = Math.hypot(P[0][0] - cx, P[0][1] - cy); sh.segs.push({ a: [cx, cy], b: P[0], t0: sh.T, t1: sh.T + d / VRAP, ty: 0 }); sh.T += d / VRAP; sh.trav += d;
        sh.T += PIERCE; sh.pier++; const v = c.eng ? VENG : M.v;
        for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L0 = Math.hypot(b[0] - a[0], b[1] - a[1]); sh.segs.push({ a, b, t0: sh.T, t1: sh.T + L0 / v, ty: c.eng ? 2 : 1 }); sh.T += L0 / v; if (c.eng) sh.eng += L0; else sh.cut += L0; }
        cx = P[0][0]; cy = P[0][1];
      }
      const d0 = Math.hypot(cx, cy); sh.segs.push({ a: [cx, cy], b: [cx, cy], t0: sh.T, t1: sh.T, ty: 0 }); void d0;
    }
    return sheets;
  }

  /* ---- 3D: лазер зүсэгч ---- */
  const MCX = -4.0, MCZ = -0.55, BED_Y = 1.36, SX0 = MCX - 3, SZ0 = MCZ - 2.1;
  const body = new T.Group(); body.position.set(MCX, 0, MCZ); X.g.add(body);
  const mGrey = "#d4d8de", mDark = "#2b3038";
  body.add(X.rbox(7.8, 1.25, 5.8, 0.08, mGrey, { r: 0.55 }));
  for (const sx of [-1, 1]) { const w = X.box(0.42, 1.15, 5.8, mGrey, { r: 0.55 }); w.position.set(sx * 3.69, 1.25, 0); body.add(w); }
  { const bw = X.box(7.8, 1.15, 0.42, mGrey, { r: 0.55 }); bw.position.set(0, 1.25, -2.69); body.add(bw); const fw = X.box(7.8, 0.42, 0.3, mGrey, { r: 0.55 }); fw.position.set(0, 1.25, 2.75); body.add(fw); }
  for (const [w, d, x, z] of [[7.84, 0.06, 0, -2.9], [7.84, 0.06, 0, 2.9], [0.06, 5.84, -3.9, 0], [0.06, 5.84, 3.9, 0]]) { const tr = X.box(w, 0.06, d, mDark, { r: 0.4 }); tr.position.set(x, 2.4, z); body.add(tr); }
  { const bay = X.rbox(1.3, 2.46, 5.8, 0.08, "#c4c9d0", { r: 0.5 }); bay.position.set(4.55, 0, 0); body.add(bay);
    for (let i = 0; i < 6; i++) { const v = X.box(0.9, 0.05, 0.03, "#6b7280"); v.position.set(4.55, 0.4 + i * 0.13, 2.91); body.add(v); } }
  { const [hc, h] = canvas(256, 192); h.fillStyle = "#3a3f47"; h.fillRect(0, 0, 256, 192); h.strokeStyle = "#596170"; h.lineWidth = 2; for (let y = 0; y < 192; y += 12) for (let x = (y / 12) % 2 ? 6 : 0; x < 256; x += 12) { h.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; h.lineTo(x + Math.cos(a) * 5.5, y + Math.sin(a) * 5.5); } h.closePath(); h.stroke(); }
    const bed = flat(X, 6.8, 4.8, own(X, "#ffffff", { map: ctex(X, hc), r: 0.8, m: 0.3 })); bed.position.set(0, BED_Y - 0.02, -0.1); body.add(bed); X.tag(bed, "Зөгийн сархинаг ширээ (honeycomb) — утаа, туяаг доош нэвтрүүлнэ"); }
  const [scv, sc] = canvas(900, 600), stex = ctex(X, scv);
  const sheet = flat(X, 6, 4, own(X, "#ffffff", { map: stex, r: 0.75 })); sheet.position.set(MCX, BED_Y + 0.01, MCZ - 0.1); X.g.add(sheet); X.tag(sheet, "Материалын хуудас 600×400 мм — хэсгүүдийн байрлал, зүсэлтийн явц");
  // гентри (Y тэнхлэг), толгой (X тэнхлэг)
  for (const sx of [-1, 1]) { const r = X.cyl(0.06, 0.06, 5.2, "#9ca3af", { m: 0.85, r: 0.25, seg: 10 }); r.rotation.x = Math.PI / 2; r.position.set(MCX + sx * 3.35, 2.12, MCZ - 2.7); X.g.add(r); }
  const gantry = new T.Group(); gantry.position.x = MCX; X.g.add(gantry);
  { const gb = X.box(6.9, 0.26, 0.34, "#e5e7eb", { m: 0.4, r: 0.4 }); gb.position.y = 1.98; gantry.add(gb); }
  for (const sx of [-1, 1]) { const c = X.box(0.32, 0.36, 0.5, mDark, { m: 0.4 }); c.position.set(sx * 3.35, 1.94, 0); gantry.add(c); }
  const head = new T.Group(); gantry.add(head);
  { const hb = X.box(0.36, 0.5, 0.42, "#f97316", { r: 0.45 }); hb.position.set(0, 1.78, 0.22); head.add(hb); }
  const nz = new T.Mesh(new T.ConeGeometry(0.09, 0.3, 14), X.mat("#cbd5e1", { m: 0.85, r: 0.25 })); nz.rotation.x = Math.PI; nz.position.set(0, 1.63, 0.22); head.add(nz);
  const beamM = basic(X, { c: "#ff3b1f", op: 0.85 }); beamM.blending = T.AdditiveBlending; const beam = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1, 6), beamM); head.add(beam);
  const spot = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), beamM); head.add(spot);
  X.tag(head, "Лазер толгой (CO₂ 60 Вт, фокусын линз 2″)");
  // таг (нээлттэй, улбар шар акрил), удирдлагын самбар, агааржуулалт
  const lid = new T.Group(); lid.position.set(MCX, 2.43, MCZ - 2.9); lid.rotation.x = -1.32; X.g.add(lid);
  for (const [w, d, x, z] of [[7.8, 0.28, 0, 0.14], [7.8, 0.28, 0, 5.66], [0.28, 5.8, -3.76, 2.9], [0.28, 5.8, 3.76, 2.9]]) { const fr = X.box(w, 0.12, d, mDark, { r: 0.4 }); fr.position.set(x, 0, z); lid.add(fr); }
  { const hd = X.box(2.0, 0.1, 0.12, "#9ca3af", { m: 0.7, r: 0.3 }); hd.position.set(0, -0.08, 5.86); lid.add(hd);
    const win = new T.Mesh(new T.BoxGeometry(6.8, 0.04, 4.8), own(X, "#f97316", { op: 0.35, r: 0.1 })); win.position.set(0, 0.13, 2.9); lid.add(win); X.tag(win, "Улбар шар акрил таг — CO₂ лазерын 10.6 мкм туяаг шингээнэ"); }
  const scr = X.screen(1.0, 0.55, { px: 300, bg: "#06140d" }); scr.mesh.rotation.x = -Math.PI / 2 + 0.25; scr.mesh.position.set(MCX + 4.55, 2.5, MCZ + 1.75); X.g.add(scr.mesh);
  X.add(X.box(1.12, 0.06, 0.68, mDark), MCX + 4.55, 2.44, MCZ + 1.75);
  X.tag(X.add(X.cyl(0.14, 0.14, 0.12, "#dc2626", { r: 0.4 }), MCX + 4.55, 2.46, MCZ + 2.55), "Яаралтай зогсоох товч");
  X.add(X.tube([[MCX + 2.6, 0.9, MCZ - 2.95], [MCX + 2.6, 0.9, MCZ - 3.35], [MCX + 3.4, 1.5, MCZ - 3.5], [MCX + 4.4, 3.4, MCZ - 3.55]], 0.24, "#9ca3af", { m: 0.6, r: 0.4, seg: 30 }));
  X.label("Лазер зүсэгч (CO₂ 60 Вт, 600×400 мм)", [MCX - 1.6, 0.95, MCZ + 3.0]);
  // угсралтын дэвсгэр (зүсэх дэвсгэр)
  const MATX = 4.75, MATZ = 0.7;
  { const [mc, m] = canvas(512, 352); m.fillStyle = "#2f6f4f"; m.fillRect(0, 0, 512, 352); m.strokeStyle = "rgba(255,255,255,.35)"; m.lineWidth = 1; for (let x = 0; x <= 512; x += 512 / 31) { m.beginPath(); m.moveTo(x, 0); m.lineTo(x, 352); m.stroke(); } for (let y = 0; y <= 352; y += 352 / 21) { m.beginPath(); m.moveTo(0, y); m.lineTo(512, y); m.stroke(); }
    m.fillStyle = "rgba(255,255,255,.75)"; m.font = F(12, 700); m.fillText("A2 · 10 мм тор", 8, 344);
    const pad = X.add(X.box(6.4, 0.03, 4.4, own(X, "#ffffff", { map: ctex(X, mc), r: 0.85 })), MATX, 0, MATZ); X.tag(pad, "Зүсэх дэвсгэр (10 мм тор) — угсралтын талбай"); }
  const asm = new T.Group(); asm.position.set(MATX, 0.03, MATZ); X.g.add(asm);
  const mdl = new T.Group(); mdl.scale.set(0.01, 0.01, 0.01); asm.add(mdl);
  const lbM = X.label("", [MATX, 0.5, MATZ + 2.0]);
  // масштабын шугам (дэвсгэр дээр)
  const [rcv, rc] = canvas(1024, 96), rtex = ctex(X, rcv);
  const ruler = X.add(flat(X, 4.0, 0.375, own(X, "#ffffff", { map: rtex, r: 0.6 })), MATX - 0.8, 0.035, MATZ + 1.85);

  /* ---- төлөв ---- */
  const st = { P: null, nest: null, sheets: null, phase: "idle", t: 0, si: 0, cf: 1, done: false, asmT: 0, objs: [], lastDraw: -1, cutAll: 0 };
  const gate = every(10);
  function drawRuler() { const N = +X.p.scale, c = rc, W = 1024, H = 96; c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H); c.fillStyle = "#0f172a"; const mmPx = W / 400; // 400 мм урт шугам
    const stepM = N <= 100 ? 1 : N <= 200 ? 2 : 5, lab = N <= 100 ? 5 : N <= 200 ? 10 : 25;
    for (let m = 0; m * 1000 / N <= 400 + 1e-6; m += stepM) { const x = m * 1000 / N * mmPx; const big = m % lab === 0; c.fillRect(x, 0, 2, big ? 40 : 22); if (big) txt(c, `${m} м`, Math.min(W - 30, Math.max(18, x)), 62, { f: F(20, 700), a: "center" }); }
    txt(c, `М 1:${N} — 1 мм загвар = ${N} мм бодит`, W - 10, 86, { f: F(16, 700), a: "right", c: "#475569" }); rtex.needsUpdate = true; }
  function drawSheet(tNow) {
    const c = sc, k = scv.width / SW, M = MAT[X.p.mat], win = X.p.win, si = st.si;
    c.fillStyle = M.sh; c.fillRect(0, 0, scv.width, scv.height);
    if (X.p.mat === "ply") { c.strokeStyle = "rgba(120,80,40,.12)"; c.lineWidth = 2; for (let y = 6; y < scv.height; y += 11) { c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= scv.width; x += 60) c.lineTo(x, y + Math.sin(x * 0.01 + y) * 3); c.stroke(); } }
    if (X.p.mat === "acr") { c.fillStyle = "rgba(255,255,255,.4)"; c.fillRect(0, 0, scv.width, scv.height * 0.3); }
    c.strokeStyle = "rgba(15,23,42,.25)"; c.lineWidth = 1; c.strokeRect(MG * k, MG * k, (SW - 2 * MG) * k, (SH - 2 * MG) * k);
    for (const pl of st.nest.place) { if (pl.s !== si) continue; const tf = (q) => pl.rot ? [pl.x + q[1], pl.y + (pl.p.w - q[0])] : [pl.x + q[0], pl.y + q[1]];
      for (const cn of contours(pl.p, win)) { c.beginPath(); cn.pts.forEach((q, i) => { const [x, y] = tf(q); i ? c.lineTo(x * k, y * k) : c.moveTo(x * k, y * k); }); c.closePath(); c.strokeStyle = cn.eng ? "#2563eb" : "#dc2626"; c.lineWidth = 1.2; c.stroke(); }
      const fs = clamp(Math.min(pl.w, pl.h) * k * 0.16, 9, 18); txt(c, pl.p.name, (pl.x + pl.w / 2) * k, (pl.y + pl.h / 2) * k, { f: F(fs, 700), a: "center", c: "rgba(15,23,42,.55)" }); }
    const sh = st.sheets[si];
    if (sh && tNow > 0) { c.lineCap = "round"; for (const s of sh.segs) { if (s.ty === 0 || s.t0 >= tNow) continue; const f = s.t1 > s.t0 ? clamp((tNow - s.t0) / (s.t1 - s.t0), 0, 1) : 1;
      c.beginPath(); c.moveTo(s.a[0] * k, s.a[1] * k); c.lineTo(lerp(s.a[0], s.b[0], f) * k, lerp(s.a[1], s.b[1], f) * k); c.strokeStyle = s.ty === 2 ? "#1e3a8a" : "#3b2412"; c.lineWidth = s.ty === 2 ? 1.6 : 2.6; c.stroke(); } }
    txt(c, `Хуудас ${si + 1}/${st.nest.n} · ${M.n}`, 10, scv.height - 12, { f: F(15, 700), c: "rgba(15,23,42,.6)" });
    stex.needsUpdate = true;
  }
  function headAt(tNow) {
    const sh = st.sheets[st.si]; let x = 0, y = 0, on = false;
    if (sh && sh.segs.length) { let lo = 0, hi = sh.segs.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (sh.segs[m].t1 < tNow) lo = m + 1; else hi = m; } const s = sh.segs[lo], f = s.t1 > s.t0 ? clamp((tNow - s.t0) / (s.t1 - s.t0), 0, 1) : 1; x = lerp(s.a[0], s.b[0], f); y = lerp(s.a[1], s.b[1], f); on = s.ty > 0 && tNow < sh.T; }
    head.position.x = SX0 + x / 100 - MCX; beam.visible = spot.visible = on && st.phase === "cut";
    beam.scale.y = 0.11; beam.position.set(0, 1.425, 0.22); spot.position.set(0, BED_Y + 0.02, 0.22);
    gantry.position.z = SZ0 + y / 100 - 0.22;
  }
  // 3D эд анги (угсралт): ExtrudeGeometry, нүхтэй
  function shapeOf(p, win) {
    const sh = new T.Shape(), C = contours(p, win === "eng" ? "none" : win), outer = C[C.length - 1].pts;
    outer.forEach((q, i) => (i ? sh.lineTo(q[0], p.h - q[1]) : sh.moveTo(q[0], p.h - q[1])));
    if (win === "cut") for (const c of C.slice(0, -1)) sh.holes.push(new T.Path(c.pts.slice().reverse().map((q) => new T.Vector2(q[0], p.h - q[1]))));
    return sh;
  }
  function buildModel() {
    clearGroup(mdl); st.objs = [];
    const P = st.P, M = MAT[X.p.mat], t = P.t, k = P.k, B = P.B, win = X.p.win, mm = own(X, M.col, { r: X.p.mat === "acr" ? 0.1 : 0.7, op: M.op, tmp: true, side: M.op ? 2 : 0 });
    const flatPose = (pl) => { const sx = st.nest.place.indexOf(pl); void sx; const x = -300 + pl.x + pl.w / 2, z = -200 + pl.y + pl.h / 2, y = t / 2 + pl.s * (t + 0.6); const q = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0)); if (pl.rot) q.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI / 2)); return { pos: new T.Vector3(x, y, z), q }; };
    const order = { base: 0, front: 2, back: 1, side: 3, slab: 4, roof: 5, roofA: 6, roofB: 7, strip: 2, sector: 6, disc: 7 };
    for (const pl of st.nest.place) {
      const p = pl.p; let geo, pos = new T.Vector3(), eul = new T.Euler(), swap = null;
      if (p.kind === "strip" || p.kind === "sector") { // гэр: хавтгай хэсэг, угсарсан хэлбэр нь цилиндр/конус
        geo = new T.ExtrudeGeometry(p.kind === "strip" ? shapeOf(p, win) : (() => { const s = p.sec, sh = new T.Shape(); sh.absarc(s.cx, p.h - s.cy, s.Rs, -s.a0, -(s.a0 + s.th), true); sh.absarc(s.cx, p.h - s.cy, s.rs, -(s.a0 + s.th), -s.a0, false); sh.closePath(); return sh; })(), { depth: t, bevelEnabled: false, curveSegments: 24 });
        const R = B.D / 2 * k;
        if (p.kind === "strip") { const cg = new T.CylinderGeometry(R - t / 2, R - t / 2, B.Hw * k, 48, 1, true); cg.translate(0, B.Hw * k / 2 + t, 0); swap = new T.Mesh(cg, mm); }
        else { const hr = (B.Hc - B.Hw) * k, cg = new T.CylinderGeometry(B.rt * k, R + 0.15 * k, hr, 48, 1, true); cg.translate(0, B.Hw * k + t + hr / 2, 0); swap = new T.Mesh(cg, mm); }
        pos.set(0, -1000, 0);
      } else if (p.kind === "disc") { geo = new T.CylinderGeometry(p.w / 2, p.w / 2, t, 32); geo.rotateX(Math.PI / 2); pos.set(0, t + (B.Hc) * k + t / 2, 0); eul.set(-Math.PI / 2, 0, 0); }
      else {
        geo = new T.ExtrudeGeometry(shapeOf(p, win), { depth: t, bevelEnabled: false });
        const L = (B.L || B.D + 3) * k, W = (B.W || B.D + 3) * k, H = (B.H || 0) * k;
        if (p.base) { pos.set(0, t / 2, 0); eul.set(-Math.PI / 2, 0, 0); }
        else if (p.role === "front") pos.set(0, t + H / 2, W / 2 - t / 2);
        else if (p.role === "back") { pos.set(0, t + H / 2, -W / 2 + t / 2); eul.set(0, Math.PI, 0); }
        else if (p.role === "side") { pos.set(p.s * (L / 2 - t / 2), t + (H + p.ap) / 2, 0); eul.set(0, -p.s * Math.PI / 2, 0); }
        else if (p.role === "roof" || p.role === "slab") { const y = p.role === "roof" ? t + H - (B.par || 0) * k : t + p.f * P.fh * k; pos.set(0, y + t / 2, 0); eul.set(-Math.PI / 2, 0, 0); }
        else if (p.role === "roofA" || p.role === "roofB") { const pa = Math.atan2(B.ridge, B.W / 2), s = p.role === "roofA" ? 1 : -1, ez = s * (W / 2 + B.oh * k * Math.cos(pa)), ey = t + H - B.oh * k * Math.sin(pa), ry = t + (B.H + B.ridge) * k;
          pos.set(0, (ey + ry) / 2 + t * 0.6, ez / 2); eul.set(s > 0 ? pa - Math.PI / 2 : Math.PI / 2 - pa, 0, 0); }
      }
      geo.computeBoundingBox(); const bb = geo.boundingBox; geo.translate(-(bb.min.x + bb.max.x) / 2, -(bb.min.y + bb.max.y) / 2, -(bb.min.z + bb.max.z) / 2);
      const mesh = new T.Mesh(geo, mm); shadow(mesh); mdl.add(mesh); if (swap) { shadow(swap); swap.visible = false; mdl.add(swap); }
      const f = flatPose(pl), q1 = new T.Quaternion().setFromEuler(eul);
      st.objs.push({ mesh, swap, f, pos1: swap ? new T.Vector3(f.pos.x * 0.2, 60, 0) : pos, q1, ord: (order[p.role] ?? order[p.kind] ?? (p.base ? 0 : 5)) + (p.base ? 0 : 0), on: false });
    }
    st.objs.sort((a, b) => a.ord - b.ord);
    st.objs.forEach((o) => { o.mesh.position.copy(o.f.pos); o.mesh.quaternion.copy(o.f.q); o.mesh.visible = false; });
  }
  function compute() {
    const P = parts(X.p.bld, +X.p.scale, X.p.mat, X.p.win, !!X.p.slabs), M = MAT[X.p.mat];
    st.P = P; st.nest = nest(P.list, 3 + M.kerf); st.sheets = plan(st);
    let cut = 0, eng = 0, trav = 0, pier = 0, Tt = 0, area = 0;
    for (const s of st.sheets) { cut += s.cut; eng += s.eng; trav += s.trav; pier += s.pier; Tt += s.T; }
    for (const pl of st.nest.place) { const C = contours(pl.p, X.p.win); area += polyArea(C[C.length - 1].pts) - (X.p.win === "cut" ? C.slice(0, -1).reduce((a, c) => a + polyArea(c.pts), 0) : 0); }
    const n = Math.max(1, st.nest.n), use = area / (n * SW * SH) * 100, cost = n * M.price + Tt / 60 * RATE;
    st.res = { cut, eng, trav, pier, T: Tt, n: st.nest.n, use, cost, over: st.nest.over, parts: P.list.length };
    // загварын гадна хэмжээ (мм)
    const B = P.B; st.dims = X.p.bld === "ger" ? [B.D * P.k, B.D * P.k, B.Hc * P.k] : [B.L * P.k, B.W * P.k, (B.H + (B.ridge || 0)) * P.k];
    drawRuler(); buildModel(); st.si = 0; st.t = 0; st.phase = "idle"; st.asmT = 0; drawSheet(0); headAt(0);
    lbM.set(`Загвар ${st.dims.map((v) => v.toFixed(0)).join(" × ")} мм (М 1:${X.p.scale})`);
    partsUI(); chartPts(); refreshScreen();
  }
  function partsUI() {
    const P = st.P, rows = P.list.map((p, i) => `<tr><td>${i + 1}</td><td>${p.name}</td><td>${p.w.toFixed(1)} × ${p.h.toFixed(1)}</td><td>${(p.holes || []).length || "—"}</td></tr>`).join("");
    X.ui(`<section class="lab-tblsec"><h4>Эд ангийн жагсаалт (керф ${MAT[X.p.mat].kerf} мм, t = ${P.t} мм нөхсөн)</h4><div class="lab-tbl"><table><thead><tr><th>#</th><th>Нэр</th><th>Хэмжээ, мм</th><th>Нүх</th></tr></thead><tbody>${rows}</tbody></table></div>${st.res.over.length ? `<p class="lab-muted">⚠ ${st.res.over.map((p) => p.name).join(", ")} — 600×400 хуудаснаас том, хэсэглэх эсвэл масштабаа багасгах.</p>` : ""}</section>`);
  }
  function chartPts() {
    const save = { scale: X.p.scale, mat: X.p.mat };
    Object.keys(MAT).forEach((mk, si) => { const pts = []; for (const N of [100, 200, 500]) { X.p.scale = N; X.p.mat = mk; const P = parts(X.p.bld, N, mk, X.p.win, !!X.p.slabs), ns = nest(P.list, 3 + MAT[mk].kerf); const tmp = { nest: ns }; const sh = plan(tmp); let Tt = 0; for (const s of sh) Tt += s.T; pts.push([N, +(Tt / 60).toFixed(2)]); } X.plotSet(si, pts); });
    Object.assign(X.p, save);
  }
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  function refreshScreen() { const r = st.res, sh = st.sheets[st.si]; scr.set([st.phase === "cut" ? `ЗҮСЭЖ БАЙНА ${st.si + 1}/${r.n}` : st.phase === "idle" ? "БЭЛЭН" : "ДУУССАН", `${mmss(st.phase === "cut" ? st.t : 0)} / ${mmss(sh ? sh.T : 0)}`, `${MAT[X.p.mat].v} мм/с · 60 Вт`]); }
  function startCut() { if (!st.nest.n) { X.note("Хуудсанд байрлах эд анги алга — масштабаа өөрчил", true); return; } st.phase = "cut"; st.si = 0; st.t = 0; st.cutAll = 0; st.objs.forEach((o) => { o.mesh.visible = false; o.on = false; if (o.swap) o.swap.visible = false; }); st.cf = Math.max(1, st.sheets[0].T / 7); X.step(3); X.act("cut", { on: true }); }
  function finishCut() { st.phase = "cutdone"; beam.visible = spot.visible = false; st.si = st.nest.n - 1; st.t = st.sheets[st.si]?.T || 0; drawSheet(st.t + 1); st.objs.forEach((o) => { o.mesh.visible = true; o.mesh.position.copy(o.f.pos); o.mesh.quaternion.copy(o.f.q); if (o.swap) o.swap.visible = false; }); X.act("cut", { on: false }); refreshScreen();
    X.result(`Зүсэлт дууслаа: ${st.res.n} хуудас, зүсэлт ${(st.res.cut / 1000).toFixed(2)} м${st.res.eng ? `, сийлбэр ${(st.res.eng / 1000).toFixed(2)} м` : ""}, ${st.res.pier} нэвтрэлт → <b>${(st.res.T / 60).toFixed(1)} мин</b>. Эд ангиа дэвсгэр дээр авч «Угсрах» дарна уу.`); }
  function startAsm() { if (st.phase === "cut" || st.phase === "idle") finishCut(); st.phase = "asm"; st.asmT = 0; X.step(4); }
  function record() {
    const r = st.res; X.row([BLD[X.p.bld].n.split(" (")[0], "1:" + X.p.scale, MAT[X.p.mat].n, String(r.parts), String(r.n), fx(r.use, 1), fx((r.cut + r.eng) / 1000, 2), fx(r.T / 60, 1), sp3(r.cost)]);
    X.step(5); conclude();
  }
  function conclude() {
    const r = st.res, d = st.dims, N = +X.p.scale;
    X.result(`<b>${BLD[X.p.bld].n}</b>, М 1:${N}, ${MAT[X.p.mat].n}: ${r.parts} эд анги ${r.n} хуудсанд (ашиглалт ${r.use.toFixed(1)} %), зүсэлтийн урт ${((r.cut + r.eng) / 1000).toFixed(2)} м, хугацаа ${(r.T / 60).toFixed(1)} мин, зардал ≈ ${sp3(r.cost)} ₮. Масштабын шалгалт: ${X.p.bld === "ger" ? `Ø ${BLD.ger.D} м → ${d[0].toFixed(0)} мм` : `${BLD[X.p.bld].L} м → ${d[0].toFixed(0)} мм`} (= бодит / ${N}). ${r.over.length ? "⚠ Зарим хэсэг хуудаснаас том!" : ""}`);
  }
  // угсралтын анимац
  const _p = new T.Vector3();
  function tickAsm(dt) {
    st.asmT += dt; const per = 0.75; let all = true;
    st.objs.forEach((o, i) => {
      const f = clamp((st.asmT - i * per) / per, 0, 1); if (f < 1) all = false; const e = ease(f);
      if (o.swap) { if (f >= 1) { o.mesh.visible = false; o.swap.visible = true; o.swap.scale.setScalar(1); } else { o.mesh.visible = true; o.swap.visible = false; _p.copy(o.f.pos).lerp(o.pos1, e); _p.y += Math.sin(e * Math.PI) * 60; o.mesh.position.copy(_p); o.mesh.quaternion.copy(o.f.q); } return; }
      _p.copy(o.f.pos).lerp(o.pos1, e); _p.y += Math.sin(e * Math.PI) * 50;
      o.mesh.position.copy(_p); o.mesh.quaternion.copy(o.f.q).slerp(o.q1, e);
    });
    if (all) { st.phase = "built"; conclude(); X.note("Макет угсарч дууслаа"); }
  }

  const inst = {
    title: "Архитектурын макет: дэлгэц, лазер зүсэлт, угсралт",
    goal: "Барилга, масштаб, материалыг сонгож макетын эд ангийг <b>дэлгэж</b> (материалын зузаан ба керфийг нөхөж), 600×400 мм хуудсанд <b>байрлуулах</b> (nesting), лазераар зүсэх хугацаа t = L/v, хуудасны ашиглалт, зардлыг тооцоолж, макетыг угсран масштабыг шалгах.",
    kit: ["CO₂ лазер зүсэгч 60 Вт, ширээ 600×400 мм", "Пенокартон 5 мм, фанер 3 мм, акрил 2 мм, картон 1.5 мм", "Зүсэх дэвсгэр, төмөр шугам, макетын хутга", "PVA / акрилын цавуу, хавчаар", "Масштабын шугам 1:100, 1:200, 1:500"],
    theory: "<p><b>Масштаб</b>: загварын хэмжээ = бодит / N (1:100-д 1 м = 10 мм). <b>Зузааны нөхөлт</b>: урд/арын хана бүтэн урттай L, хажуу хана хоорондоо орох тул W − 2t; дээврийн хавтан (L − 2t)×(W − 2t). Гэрийн ханын тууз дундаж диаметрээр: π(D − t). Конусан дээвэр: дэлгэцийн радиус s = √(R² + h²), өнцөг θ = 2πR/s.</p>" +
      "<p><b>Керф</b> (туяаны зүсэх өргөн 0.15–0.4 мм): гадна контурыг k/2-оор томсгож, нүхийг k/2-оор жижигрүүлнэ. <b>Байрлуулалт</b> — өндрөөр эрэмбэлсэн тавиурын (FFDH) алгоритм, зай 3 мм + керф; ашиглалт η = ΣA<sub>эд анги</sub>/(n·600·400).</p>" +
      "<p><b>Хугацаа</b>: t = L<sub>зүсэлт</sub>/v<sub>зүсэлт</sub> + L<sub>сийлбэр</sub>/150 + L<sub>шилжилт</sub>/300 + n<sub>нэвтрэлт</sub>·0.15 с. Дотор нүхийг эхэлж, гадна контурыг сүүлд зүсдэг — эс тэгвээс эд анги хөдөлж нарийвчлал алдагдана. Зардал = n<sub>хуудас</sub>·үнэ + t·2 000 ₮/мин (жишээ үнэ).</p>",
    safety: "Лазер ажиллаж байхад тагийг бүү нээ, хажуунаас нь бүү холд (гал авалцах эрсдэлтэй); агааржуулалтыг заавал асаа. <b>PVC (ПВХ) хөөсөнцөр, винил, поликарбонатыг лазераар зүсэхийг хориглоно</b> — хлор, хорт хий ялгарна. Пенокартоны полистирол хайлж утаа гаргадаг тул бага чадлаар, сайн агааржуулалттай зүснэ.",
    steps: ["Барилга, масштаб, материалыг сонгох", "Эд ангийн жагсаалт, зузаан ба керфийн нөхөлтийг шалгах", "Хуудсанд байрлуулалт (nesting), ашиглалтыг үнэлэх", "Лазераар зүсэх — хугацааг ажиглах", "Эд ангийг угсарч, масштабыг шалгах", "Хувилбаруудыг (масштаб, материал) бүртгэж харьцуулах"],
    params: [
      { k: "bld", n: "Барилга", opts: Object.entries(BLD).map(([k, v]) => [k, v.n]), v: "house" },
      { k: "scale", n: "Масштаб", opts: [[100, "1:100"], [200, "1:200"], [500, "1:500"]], v: 100 },
      { k: "mat", n: "Материал", opts: Object.entries(MAT).map(([k, v]) => [k, v.n]), v: "foam" },
      { k: "win", n: "Цонх", opts: [["cut", "Нүх гаргаж зүсэх"], ["eng", "Сийлбэр (гравюр)"], ["none", "Цонхгүй (масс)"]], v: "cut" },
      { k: "slabs", n: "Давхар хоорондын хавтан", bool: true, v: false },
    ],
    actions: [{ k: "cut", n: "Зүсэх", icon: "play", pri: true }, { k: "asm", n: "Угсрах", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Масштабын хуваагч N (1:N)", y: "Зүсэх хугацаа, мин", type: "both", series: Object.values(MAT).map((m, i) => ({ n: m.n.split(" ")[0], c: ["#64748b", "#b45309", "#0284c7", "#a16207"][i] })) },
    cols: ["Барилга", "Масштаб", "Материал", "Эд анги", "Хуудас", "Ашиглалт, %", "Зүсэлт, м", "Хугацаа, мин", "Зардал, ₮"],
    view: { pos: [0.3, 11.8, 16.6], target: [0.2, 1.2, -0.6] },
    reset() { X.result(null); compute(); X.step(0); X.step(1); X.step(2); },
    onParam(k) { st.dirty = true; if (k === "bld" || k === "scale" || k === "mat") X.step(0); },
    onAction(k) {
      if (k === "cut") { if (st.phase === "cut") finishCut(); else startCut(); }
      else if (k === "asm") startAsm();
      else if (k === "rec") record();
    },
    tick(dt) {
      if (st.dirty) { st.dirty = false; compute(); }
      if (st.phase === "cut") {
        const sh = st.sheets[st.si]; st.t += dt * st.cf;
        if (st.t >= sh.T) { if (st.si < st.nest.n - 1) { st.si++; st.t = 0; st.cf = Math.max(1, st.sheets[st.si].T / 7); drawSheet(0); } else finishCut(); }
        if (st.phase === "cut") { headAt(st.t); if (gate(dt)) { drawSheet(st.t); refreshScreen(); } }
      } else if (st.phase === "asm") tickAsm(dt);
    },
    read() {
      const r = st.res; if (!r) return [];
      return [["Эд анги", String(r.parts)], ["Хуудас (600×400)", String(r.n) + (r.over.length ? " ⚠" : "")], ["Ашиглалт", fx(r.use, 1), "%"], ["Зүсэлтийн урт", fx((r.cut + r.eng) / 1000, 2), "м"], ["Нэвтрэлт", String(r.pier)], ["Хугацаа", (r.T / 60).toFixed(1), "мин"], ["Зардал", sp3(r.cost), "₮"],
        ["Загвар", st.dims.map((v) => v.toFixed(0)).join("×"), "мм"], ["Явц", st.phase === "cut" ? `хуудас ${st.si + 1}: ${mmss(st.t)}` : { idle: "бэлэн", cutdone: "зүсэгдсэн", asm: "угсарч байна", built: "угсарсан ✓" }[st.phase] || "—"]];
    },
    busy: () => st.phase === "cut" || st.phase === "asm",
    snap: () => ({ ph: st.phase, si: st.si, t: +st.t.toFixed(2), a: +st.asmT.toFixed(2) }),
    load(s) { if (!s) return; compute(); if (s.ph === "cut") { st.phase = "cut"; st.si = Math.min(s.si || 0, st.nest.n - 1); st.t = s.t || 0; st.cf = Math.max(1, (st.sheets[st.si]?.T || 7) / 7); } else if (s.ph === "cutdone") finishCut(); else if (s.ph === "asm" || s.ph === "built") { finishCut(); st.phase = "asm"; st.asmT = s.ph === "built" ? 1e3 : s.a || 0; } },
  };
  return inst;
};

/* ======================= land — ландшафтын төлөвлөлт ======================= */
MODES.land = (X) => {
  const T = X.T, S = 0.1, SWm = 64, SHm = 42, PY = 0.18, CS = 0.5, NX = SWm / CS, NY = SHm / CS, BETA = (90 - 47.92 + 23.44) * D2R;
  const SP = {
    poplar: { n: "Улиас (Populus laurifolia)", H: 18, D: 9, k: 0.12, h0: 3.0, d0: 1.0, cb: 0.28, ks: 0.7, cost: 35000, col: "#4d7c2f", tr: "#6b5a44", sh: "ell", ar: 1.55 },
    elm: { n: "Хайлаас (Ulmus pumila)", H: 12, D: 9, k: 0.09, h0: 2.5, d0: 1.2, cb: 0.35, ks: 0.3, cost: 40000, col: "#5b8a32", tr: "#5b4636", sh: "ball", ar: 0.85 },
    larch: { n: "Шинэс (Larix sibirica)", H: 22, D: 6.5, k: 0.06, h0: 2.0, d0: 0.8, cb: 0.15, ks: 0.5, cost: 60000, col: "#7fae4e", tr: "#7c4a2d", sh: "cone" },
    pine: { n: "Нарс (Pinus sylvestris)", H: 18, D: 6.5, k: 0.05, h0: 1.8, d0: 0.9, cb: 0.3, ks: 0.3, cost: 80000, col: "#2f5d3a", tr: "#9a5b32", sh: "cone" },
    birch: { n: "Хус (Betula platyphylla)", H: 15, D: 7, k: 0.08, h0: 2.5, d0: 0.9, cb: 0.3, ks: 0.6, cost: 50000, col: "#8bbf4a", tr: "#eeeeea", sh: "ell", ar: 1.3 },
    currant: { n: "Үхрийн нүд (Ribes) бут", H: 1.5, D: 1.6, k: 0.35, h0: 0.5, d0: 0.4, cb: 0, ks: 0.5, cost: 15000, col: "#3f7d3a", tr: "#5b4636", sh: "bush" },
  };
  const PV = { asph: ["Асфальт", 0.90, 45000, "#4b5563"], pav: ["Бетон хавтан", 0.75, 65000, "#c3c8cf"], perm: ["Ус нэвтрүүлэх хавтан", 0.35, 95000, "#aab6a0"], grav: ["Хайрга", 0.45, 25000, "#cbbf9f"] };
  const ET0 = [125, 150, 140, 115, 75], RAIN = [15, 45, 75, 60, 25], MON = ["5-р сар", "6-р сар", "7-р сар", "8-р сар", "9-р сар"], DAYS = [31, 30, 31, 31, 30];
  const ZONES = { bld: [20, 24, 44, 36], plaza: [26, 13, 38, 24], walk: [30, 2, 34, 13], pathW: [15, 10, 26, 13], pathE: [38, 12, 46, 15], side: [0, 0, 64, 2], park: [46, 4, 62, 20], drive: [50, 2, 56, 4], play: [3, 6, 15, 18] };
  const SPOTS = [[6, 3.4, "elm"], [18, 3.4, "elm"], [26, 3.4, "elm"], [40, 3.4, "elm"], [60, 3.0, "elm"], [44.4, 6, "poplar"], [44.4, 12, null], [44.4, 18, "poplar"], [49, 21.6, "birch"], [55, 21.6, null], [61, 21.6, "birch"],
    [24.4, 16, "birch"], [39.6, 19, "birch"], [5, 22, "larch"], [11, 27, "pine"], [5, 33, null], [12, 38, "larch"], [26, 39.6, "pine"], [37, 39.6, null], [50, 28, "larch"], [57, 34, "pine"], [51, 38.5, null],
    [17, 16.5, "currant"], [17, 6.5, "currant"], [22, 21.5, "currant"], [42, 21.5, "currant"], [16.5, 20, null]];
  const W = (x, y) => [(x - SWm / 2) * S, -(y - SHm / 2) * S];
  const grid = new Uint8Array(NX * NY); // 0 зүлэг, 1 дээвэр, 2 зогсоол, 3 явган зам, 4 тоглоомын талбай
  const inR = (r, x, y) => x >= r[0] && x < r[2] && y >= r[1] && y < r[3];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x = (i + 0.5) * CS, y = (j + 0.5) * CS; let v = 0;
    if (inR(ZONES.bld, x, y)) v = 1; else if (inR(ZONES.park, x, y) || inR(ZONES.drive, x, y)) v = 2; else if (inR(ZONES.play, x, y)) v = 4; else if (["plaza", "walk", "pathW", "pathE", "side"].some((z) => inR(ZONES[z], x, y))) v = 3; grid[j * NX + i] = v; }

  /* ---- 3D ---- */
  X.add(X.rbox((SWm + 3) * S, PY, (SHm + 3) * S, 0.04, "#b08a5e", { r: 0.75 }), 0, 0, 0);
  const [gcv, gc] = canvas(1280, 840), gtex = ctex(X, gcv);
  const ground = X.add(flat(X, SWm * S, SHm * S, own(X, "#ffffff", { map: gtex, r: 0.92 })), 0, PY + 0.002, 0); ground.receiveShadow = true;
  X.tag(ground, "Талбайн план М 1:100 — бүсчлэл, хучилт, зуны үдийн сүүдэр");
  // барилга
  const BH = 10.5, [bx0, bz0] = W(ZONES.bld[0], ZONES.bld[3]), bw = 24 * S, bd = 12 * S;
  { const [fc, f] = canvas(256, 128); f.fillStyle = "#efe9df"; f.fillRect(0, 0, 256, 128); for (let fl = 0; fl < 3; fl++) for (let i = 0; i < 8; i++) { f.fillStyle = "#5a7a99"; f.fillRect(8 + i * 31, 12 + fl * 38, 20, 24); }
    const fm = own(X, "#ffffff", { map: ctex(X, fc), r: 0.7 }), roofCol = own(X, "#c3c7cc", { r: 0.9 });
    const bb = new T.Mesh(new T.BoxGeometry(bw, BH * S, bd), [fm, fm, roofCol, roofCol, fm, fm]); bb.position.set(bx0 + bw / 2, PY + BH * S / 2, bz0 + bd / 2); X.g.add(bb); shadow(bb);
    X.tag(bb, "Нийтийн барилга — 3 давхар, H = 10.5 м, дээвэр 288 м²");
    const par = X.add(X.box(bw + 0.02, 0.09, bd + 0.02, "#e5e0d6"), bx0 + bw / 2, PY + BH * S, bz0 + bd / 2); par.scale.set(1, 1, 1);
    var roofTop = X.add(flat(X, bw - 0.06, bd - 0.06, own(X, "#c3c7cc", { r: 0.9 })), bx0 + bw / 2, PY + BH * S + 0.092, bz0 + bd / 2);
    X.add(X.box(0.5, 0.03, 0.25, "#94a3b8"), bx0 + bw / 2, PY + 0.32, bz0 + bd + 0.12); }
  // зогсоолын машин, тоглоомын хэрэгсэл, сандал
  { const cols = ["#dc2626", "#1d4ed8", "#e5e7eb", "#111827", "#9ca3af", "#16a34a"];
    [[47.25, 6, 0], [49.75, 6, 1], [54.75, 6, 2], [59.75, 6, 3], [47.25, 18, 4], [52.25, 18, 5], [57.25, 18, 2]].forEach(([x, y, c]) => { const [wx, wz] = W(x, y), g = new T.Group(); g.add(X.rbox(0.18, 0.08, 0.44, 0.03, cols[c], { r: 0.35, m: 0.3 })); const cab = X.rbox(0.16, 0.06, 0.22, 0.03, "#1f2937", { r: 0.2 }); cab.position.set(0, 0.07, -0.02); g.add(cab); g.position.set(wx, PY + 0.012, wz); X.g.add(g); });
    const [px, pz] = W(9, 12); X.add(X.box(0.04, 0.22, 0.04, "#f59e0b"), px - 0.2, PY, pz); X.add(X.box(0.04, 0.22, 0.04, "#f59e0b"), px + 0.2, PY, pz); X.add(X.box(0.44, 0.03, 0.04, "#f59e0b"), px, PY + 0.22, pz);
    const sl = X.add(X.box(0.08, 0.012, 0.36, "#2563eb"), px + 0.05, PY + 0.1, pz + 0.3); sl.rotation.x = 0.5; X.add(X.cyl(0.08, 0.08, 0.02, "#a16207"), px - 0.25, PY, pz + 0.25);
    for (const [x, y] of [[28, 17], [36, 17], [28, 21], [36, 21]]) { const [wx, wz] = W(x, y); X.add(X.box(0.16, 0.03, 0.05, "#8b5e3c"), wx, PY + 0.04, wz); } }
  // мод бут: зүйл бүрт нэг удаа үүсгэсэн геометр
  const GEO = { ball: new T.SphereGeometry(1, 12, 9), ell: new T.SphereGeometry(1, 12, 10), cone: new T.ConeGeometry(1, 1, 10), bush: new T.SphereGeometry(1, 10, 7), trunk: new T.CylinderGeometry(0.6, 1, 1, 7) };
  GEO.cone.translate(0, 0.5, 0); GEO.trunk.translate(0, 0.5, 0); GEO.bush.scale(1, 0.7, 1);
  const pitM = X.mat("#5b4636", { r: 1 }), hitM = basic(X, { op: 0 });
  const spots = SPOTS.map(([x, y, sp], i) => {
    const [wx, wz] = W(x, y), g = new T.Group(); g.position.set(wx, PY, wz); X.g.add(g);
    const pit = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.012, 16), pitM); pit.position.y = 0.006; g.add(pit);
    const hit = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.5, 8), hitM); hit.position.y = 0.25; g.add(hit);
    const tr = new T.Mesh(GEO.trunk, X.mat("#6b5a44", { r: 0.9 })), cr = new T.Mesh(GEO.ball, X.mat("#4d7c2f", { flat: true, r: 0.9 })); g.add(tr, cr); tr.visible = cr.visible = false;
    const S0 = { i, x, y, sp: null, def: sp, g, tr, cr };
    X.tag(g, `Тарих цэг №${i + 1}`, () => clickSpot(S0)); return S0;
  });
  X.label("Зогсоол", [W(54, 12)[0], PY + 0.3, W(54, 12)[1]]); X.label("Тоглоомын талбай", [W(9, 16)[0], PY + 0.35, W(9, 16)[1]]); X.label("Хойд ↑", [W(64, 42)[0] + 0.1, PY + 0.2, W(64, 42)[1] - 0.15]);
  const lbYr = X.label("", [W(32, 30)[0], PY + BH * S + 0.5, W(32, 30)[1]], { cls: "big" });

  /* ---- тооцоо ---- */
  const grow = (sp, t) => { const s = SP[sp], f = Math.pow(1 - Math.exp(-s.k * t), 1.3); return [s.h0 + (s.H - s.h0) * f, s.d0 + (s.D - s.d0) * f]; };
  const st = { yr: 10, run: false, m: null, dirty: true, series: null };
  function setTree(s) {
    if (!s.sp) { s.tr.visible = s.cr.visible = false; return; }
    const d = SP[s.sp], [H, D] = grow(s.sp, st.yr), cb = H * d.cb, R = D / 2;
    s.tr.visible = s.cr.visible = true; s.tr.material = X.mat(d.tr, { r: 0.9 }); s.cr.material = X.mat(d.col, { flat: true, r: 0.9 });
    s.cr.geometry = d.sh === "cone" ? GEO.cone : d.sh === "bush" ? GEO.bush : d.sh === "ell" ? GEO.ell : GEO.ball;
    const tw = Math.max(0.08, D * 0.035) * S; s.tr.scale.set(tw, Math.max(0.05, (d.sh === "cone" ? H * 0.5 : cb + (H - cb) * 0.3)) * S, tw); s.tr.visible = d.sh !== "bush";
    if (d.sh === "cone") { s.cr.scale.set(R * S, (H - cb) * S, R * S); s.cr.position.y = cb * S; }
    else if (d.sh === "bush") { s.cr.scale.set(R * S, H * S / 0.7 * 0.7, R * S); s.cr.position.y = H * 0.35 * S; }
    else { const a = (H - cb) / 2; s.cr.scale.set(R * S, a * S, R * S); s.cr.position.y = (cb + a) * S; }
    s.cr.castShadow = s.tr.castShadow = true;
  }
  // сүүдэр (зуны туйлын өдөр 12:00, β = 65.5°), титмийн бүрхэц — 0.5 м тор
  const shadeG = new Uint8Array(NX * NY), canG = new Uint8Array(NX * NY);
  function shadeCalc(yr, out) {
    shadeG.fill(0); canG.fill(0); const tb = Math.tan(BETA), sb = Math.sin(BETA), cbv = Math.cos(BETA);
    const bl = BH / tb; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const x = (i + 0.5) * CS, y = (j + 0.5) * CS; if (x >= 20 && x < 44 && y >= 24 && y < 36 + bl) shadeG[j * NX + i] = 1; }
    for (const s of spots) { if (!s.sp) continue; const d = SP[s.sp], [H, D] = grow(s.sp, yr), R = D / 2, cb = H * d.cb, a = (H - cb) / 2, hc = cb + a, ox = s.x, oy = s.y + hc / tb, ry = Math.sqrt(R * R * sb * sb + a * a * cbv * cbv) / sb;
      const i0 = Math.max(0, Math.floor((ox - R) / CS)), i1 = Math.min(NX - 1, Math.ceil((ox + R) / CS)), j0 = Math.max(0, Math.floor((Math.min(s.y - R, oy - ry)) / CS)), j1 = Math.min(NY - 1, Math.ceil((oy + ry) / CS));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = (i + 0.5) * CS, y = (j + 0.5) * CS, dx = (x - ox) / R, dy = (y - oy) / ry; if (dx * dx + dy * dy <= 1) shadeG[j * NX + i] = 1; const ex = (x - s.x) / R, ey = (y - s.y) / R; if (ex * ex + ey * ey <= 1) canG[j * NX + i] = 1; } }
    let hard = 0, hs = 0, can = 0, siteN = NX * NY; for (let n = 0; n < siteN; n++) { const g2 = grid[n]; if (g2 >= 2) { hard++; if (shadeG[n]) hs++; } if (canG[n]) can++; }
    out.shade = hard ? hs / hard * 100 : 0; out.canopy = can / siteN * 100; return out;
  }
  function compute() {
    const A = [0, 0, 0, 0, 0]; for (let n = 0; n < grid.length; n++) A[grid[n]] += CS * CS;
    const Asite = SWm * SHm, cRoof = X.p.groof ? 0.45 : 0.95, pv = PV[X.p.pv], pw = PV[X.p.pw];
    const C = (A[0] * 0.20 + A[1] * cRoof + A[2] * pv[1] + A[3] * pw[1] + A[4] * 0.85) / Asite, i = +X.p.rain;
    const Q = C * i * Asite / 3600, Q0 = 0.20 * i * Asite / 3600, Vdet = Math.max(0, Q - Q0) * 20 * 60 / 1000;
    const m = { A, Asite, C, Q, Q0, Vdet, green: (A[0] + (X.p.groof ? A[1] * 0.5 : 0)) / Asite * 100 };
    shadeCalc(st.yr, m);
    // усалгаа (WUCOLS: K_L = k_s·k_d·k_mc), P_e = 0.75·P
    const Et = X.p.irr === "spr" ? [0.70, 0.70] : X.p.irr === "drip" ? [0.90, 0.70] : [0.90, 0.75], save = X.p.irr === "smart" ? 0.85 : 1;
    let lawnL = 0, treeL = 0, peak = 0; const lawnA = A[0];
    for (let k = 0; k < 5; k++) { const pe = 0.75 * RAIN[k], nl = Math.max(0, 0.8 * ET0[k] - pe) * lawnA / Et[1]; let nt = 0;
      for (const s of spots) if (s.sp) { const d = SP[s.sp], [, D] = grow(s.sp, st.yr), Ac = Math.max(1, Math.PI * D * D / 4); nt += Math.max(0, d.ks * ET0[k] - pe) * Ac / Et[0]; }
      lawnL += nl * save; treeL += nt * save; peak = Math.max(peak, (nl + nt) * save / DAYS[k]); }
    m.irr = (lawnL + treeL) / 1000; m.irrLawn = lawnL / 1000; m.irrTree = treeL / 1000; m.peak = peak;
    const nTree = spots.filter((s) => s.sp).length, trees = spots.reduce((a, s) => a + (s.sp ? SP[s.sp].cost : 0), 0);
    m.cost = trees + A[2] * pv[2] + A[3] * pw[2] + A[0] * 15000 + A[4] * 120000 + (X.p.groof ? A[1] * 150000 : 0) + A[0] * 10000 + nTree * (X.p.irr === "spr" ? 0 : 25000);
    m.n = nTree; return m;
  }
  function series() {
    const c = [], s2 = [], o = {}; for (let y = 0; y <= 40; y += 2) { shadeCalc(y, o); c.push([y, +o.canopy.toFixed(2)]); s2.push([y, +o.shade.toFixed(2)]); }
    X.plotSet(0, c); X.plotSet(1, s2); shadeCalc(st.yr, {});
  }
  function drawGround() {
    const c = gc, k = gcv.width / SWm, P = (x, y) => [x * k, (SHm - y) * k], R = (r, fill) => { const [a, b] = P(r[0], r[3]); c.fillStyle = fill; c.fillRect(a, b, (r[2] - r[0]) * k, (r[3] - r[1]) * k); };
    c.fillStyle = "#8fbf5a"; c.fillRect(0, 0, gcv.width, gcv.height);
    const rr2 = rng(3); c.fillStyle = "rgba(60,110,40,.18)"; for (let n = 0; n < 2600; n++) c.fillRect(rr2() * gcv.width, rr2() * gcv.height, 2, 2);
    const surf = (r, key) => { const p = PV[key]; R(r, p[3]); const [a, b] = P(r[0], r[3]), w = (r[2] - r[0]) * k, h = (r[3] - r[1]) * k;
      c.save(); c.beginPath(); c.rect(a, b, w, h); c.clip();
      if (key === "pav" || key === "perm") { c.strokeStyle = key === "perm" ? "#6b8f4e" : "rgba(80,90,100,.45)"; c.lineWidth = key === "perm" ? 2 : 1; for (let x = a; x < a + w; x += 0.4 * k) { c.beginPath(); c.moveTo(x, b); c.lineTo(x, b + h); c.stroke(); } for (let y = b; y < b + h; y += 0.4 * k) { c.beginPath(); c.moveTo(a, y); c.lineTo(a + w, y); c.stroke(); } }
      else if (key === "grav") { const r3 = rng(9); for (let n = 0; n < w * h / 9; n++) { c.fillStyle = r3() < 0.5 ? "#b5a98a" : "#ddd3b8"; c.fillRect(a + r3() * w, b + r3() * h, 2, 2); } }
      else { const r3 = rng(5); c.fillStyle = "rgba(255,255,255,.05)"; for (let n = 0; n < w * h / 30; n++) c.fillRect(a + r3() * w, b + r3() * h, 1.5, 1.5); }
      c.restore(); };
    surf(ZONES.side, X.p.pw); surf(ZONES.walk, X.p.pw); surf(ZONES.plaza, X.p.pw); surf(ZONES.pathW, X.p.pw); surf(ZONES.pathE, X.p.pw);
    surf(ZONES.park, X.p.pv); surf(ZONES.drive, X.p.pv);
    c.strokeStyle = X.p.pv === "asph" ? "#f8fafc" : "#1f2937"; c.lineWidth = 2; for (const yy of [[4, 9.3], [14.7, 20]]) for (let x = 46; x <= 62; x += 2.5) { const [a, b] = P(x, yy[1]), [, b2] = P(x, yy[0]); c.beginPath(); c.moveTo(a, b); c.lineTo(a, b2); c.stroke(); }
    R(ZONES.play, "#d9735a"); { const [a, b] = P(9, 12); c.strokeStyle = "#fde68a"; c.lineWidth = 3; c.beginPath(); c.arc(a, b, 3 * k, 0, TAU); c.stroke(); }
    R(ZONES.bld, "#d1d5db");
    // мод, бутны суулгацын нүх (дугуй хүрээ)
    for (const s of spots) { const [a, b] = P(s.x, s.y); c.beginPath(); c.arc(a, b, 0.75 * k, 0, TAU); c.fillStyle = s.sp ? "#6b5132" : "rgba(107,81,50,.55)"; c.fill(); if (!s.sp) { c.strokeStyle = "#fef3c7"; c.lineWidth = 2; c.setLineDash([4, 3]); c.beginPath(); c.arc(a, b, 1.1 * k, 0, TAU); c.stroke(); c.setLineDash([]); } }
    if (X.p.shade) { // shadeCalc-ийн ижил дүрсүүд (барилгын тэгш өнцөгт, титмийн эллипс) — нэг path-аар (nonzero) бөглөж давхцлыг давхар харлуулахгүй
      const tb = Math.tan(BETA), sb = Math.sin(BETA), cbv = Math.cos(BETA), bl = BH / tb;
      c.beginPath(); { const [a, b] = P(ZONES.bld[0], ZONES.bld[3] + bl); c.rect(a, b, (ZONES.bld[2] - ZONES.bld[0]) * k, bl * k); }
      for (const s of spots) { if (!s.sp) continue; const d = SP[s.sp], [H, D] = grow(s.sp, st.yr), R = D / 2, cb = H * d.cb, a2 = (H - cb) / 2, ry = Math.sqrt(R * R * sb * sb + a2 * a2 * cbv * cbv) / sb, [ex, ey] = P(s.x, s.y + (cb + a2) / tb);
        c.moveTo(ex + R * k, ey); c.ellipse(ex, ey, R * k, ry * k, 0, 0, TAU); }
      c.fillStyle = "rgba(15,35,25,.36)"; c.fill("nonzero"); }
    c.strokeStyle = "#dc2626"; c.lineWidth = 3; c.setLineDash([16, 6, 4, 6]); c.strokeRect(1.5, 1.5, gcv.width - 3, gcv.height - 3); c.setLineDash([]);
    txt(c, "Зуны туйл 12:00, β = 65.5° — сүүдэр", 14, 22, { f: F(18, 700), c: "#0f172a", halo: "rgba(255,255,255,.8)" });
    gtex.needsUpdate = true;
  }
  function refresh(full) {
    for (const s of spots) setTree(s);
    st.m = compute(); drawGround();
    roofTop.material.color.copy(X.col(X.p.groof ? "#6f9d49" : "#c3c7cc"));
    lbYr.set(`${st.yr} жил`);
    if (full) series(); X.chartCfg({ lines: [{ x: st.yr, n: `${st.yr} жил`, c: "#0f172a" }, { y: 50, n: "LEED сүүдэр 50 %", c: "#16a34a" }] });
  }
  function clickSpot(s) {
    const sp = X.p.sp; if (s.sp === sp) { s.sp = null; X.note(`№${s.i + 1}: ${SP[sp].n.split(" (")[0]} авлаа`); } else { s.sp = sp; X.note(`№${s.i + 1}: ${SP[sp].n.split(" (")[0]} тарьлаа`); }
    X.step(1); st.dirty = "full";
  }
  function conclude() {
    const m = st.m; X.result(`${st.yr} жилийн дараа: титмийн бүрхэц <b>${fx(m.canopy, 1)} %</b>, хатуу хучилтын сүүдэр <b>${fx(m.shade, 1)} %</b> ${m.shade >= 50 ? "(LEED дулааны арлын шалгуур ≥ 50 % ✓)" : "(< 50 % — зогсоол, замын дагуу мод нэм)"}; ногоон талбай ${fx(m.green, 1)} % ${m.green >= 30 ? "✓" : "✗ (≥ 30 %)"}. ` +
      `Урсац: C = ${fx(m.C, 2)}, Q = ${fx(m.Q, 1)} л/с (байгалийн нөхцөлд ${fx(m.Q0, 1)} л/с) → 20 минутын бороонд саатуулах эзэлхүүн ≈ <b>${fx(m.Vdet, 1)} м³</b>. Улирлын усалгаа ${sp3(m.irr, 0)} м³ (оргил ${sp3(m.peak, 0)} л/хон). Нийт өртөг ≈ ${fx(m.cost / 1e6, 1)} сая ₮.`);
  }
  function preset() { for (const s of spots) s.sp = s.def; st.dirty = "full"; X.step(1); }

  const inst = {
    title: "Ландшафтын төлөвлөлт: мод бут, хучилт, сүүдэр, урсац, усалгаа",
    goal: "Барилгын орчны талбайд (64 × 42 м) Монголын нутгийн мод бутыг тарьж, хучилтын төрлийг сонгоод <b>жилээр ургалт, зуны үдийн сүүдэр, титмийн бүрхэц, борооны урсац Q = C·i·A, усалгааны улирлын хэрэгцээ (ET), ногоон талбайн хувь, өртгийг</b> тооцоолж, хувилбаруудыг харьцуулах.",
    kit: ["Талбайн макет М 1:100 (64 × 42 м)", "Мод бутны загвар: улиас, хайлаас, шинэс, нарс, хус, үхрийн нүд", "Хучилтын дээж: асфальт, бетон хавтан, ус нэвтрүүлэх хавтан, хайрга", "Нарны өнцгийн хүснэгт (47.9° Х.Ө.)", "Цаг уурын өгөгдөл (ET₀, хур тунадас, Улаанбаатар)"],
    theory: "<p><b>Ургалт</b> (Чапман–Ричардс): X(t) = X₀ + (X<sub>max</sub> − X₀)·(1 − e<sup>−kt</sup>)<sup>1.3</sup> — өндөр H ба титмийн диаметр D. <b>Сүүдэр</b>: 6-р сарын 22-ны 12:00-д нарны өндөр β = 90° − 47.9° + 23.44° = 65.5°; h өндөртэй цэгийн сүүдэр хойш h/tanβ шилжинэ; титмийн (эллипсоид) сүүдэр — эллипс, хойд–урд тэнхлэг √(R²sin²β + a²cos²β)/sinβ.</p>" +
      "<p><b>Урсац</b> (рационал арга): Q = C·i·A/3600 [л/с], C = ΣC<sub>j</sub>A<sub>j</sub>/ΣA (зүлэг 0.20, дээвэр 0.95, ногоон дээвэр 0.45, асфальт 0.90, бетон хавтан 0.75, ус нэвтрүүлэх хавтан 0.35, хайрга 0.45, резин хучилт 0.85). Саатуулах эзэлхүүн V = (Q − Q<sub>байгалийн</sub>)·t<sub>d</sub>, t<sub>d</sub> = 20 мин.</p>" +
      "<p><b>Усалгаа</b> (WUCOLS): K<sub>L</sub> = k<sub>s</sub>k<sub>d</sub>k<sub>mc</sub> (зүлэг 0.8; улиас 0.7, хус 0.6, шинэс 0.5, хайлаас ба нарс 0.3 — гандуу тэсвэртэй); I = Σ(K<sub>L</sub>·ET₀ − 0.75P)·A/E, ET₀ (5–9 сар) = 125, 150, 140, 115, 75 мм, P = 15, 45, 75, 60, 25 мм; E — шүршигч 0.70, дусаах 0.90.</p>",
    safety: "Мод тарихдаа газар доорх шугам сүлжээний (цахилгаан, дулаан, ус) байршлыг тодруулж, кабелиас ≥ 2 м, барилгын хананаас ≥ 5 м зайтай тарина. Улаанбаатарт хөрс 2.5–3 м хүртэл хөлддөг тул усалгааны шугамыг 9-р сарын сүүлээр шавхаж хоослоно.",
    steps: ["Зогсоол ба явган замын хучилтын төрлийг сонгох", "Мод, бут тарих — цэг дээр дарах эсвэл «Схемээр тарих»", "Жилээр ургалтыг ажиглах (0 → 30 жил)", "Зуны үдийн сүүдэр, титмийн бүрхэцийг үнэлэх (LEED ≥ 50 %)", "Урсац Q = C·i·A ба саатуулах эзэлхүүнийг тооцох", "Усалгааны хэрэгцээ, өртгийг харьцуулж хувилбар бүртгэх"],
    params: [
      { k: "sp", n: "Тарих зүйл (цэг дээр дарж тарина)", opts: Object.entries(SP).map(([k, v]) => [k, v.n]), v: "birch" },
      { k: "years", n: "Хугацаа (тарьснаас хойш)", u: "жил", min: 0, max: 40, step: 1, v: 10 },
      { k: "pv", n: "Зогсоолын хучилт", opts: Object.entries(PV).map(([k, v]) => [k, `${v[0]} (C = ${v[1]})`]), v: "asph" },
      { k: "pw", n: "Явган зам, талбайн хучилт", opts: Object.entries(PV).map(([k, v]) => [k, `${v[0]} (C = ${v[1]})`]), v: "pav" },
      { k: "groof", n: "Ногоон дээвэр", bool: true, v: false },
      { k: "rain", n: "Борооны эрчим i (20 мин)", u: "мм/ц", min: 20, max: 120, step: 5, v: 50 },
      { k: "irr", n: "Усалгааны систем", opts: [["spr", "Шүршигч (бүгд, E = 0.70)"], ["drip", "Мод — дусаах, зүлэг — шүршигч"], ["smart", "Дусаах + чийгийн мэдрэгч (−15 %)"]], v: "drip" },
      { k: "shade", n: "Сүүдрийг харуулах", bool: true, v: true },
    ],
    actions: [{ k: "clear", n: "Бүгдийг арилгах", icon: "reset" }, { k: "plant", n: "Схемээр тарих", icon: "play", pri: true }, { k: "grow", n: "Жил гүйлгэх", icon: "play" }, { k: "rec", n: "Хувилбар бүртгэх", icon: "rec" }],
    chart: { x: "Хугацаа, жил", y: "Бүрхэц, %", type: "line", xr: [0, 40], yr: [0, 100], series: [{ n: "Титмийн бүрхэц", c: "#16a34a" }, { n: "Хучилтын сүүдэр", c: "#0f766e" }] },
    cols: ["Жил", "Мод/бут", "Ногоон, %", "Титэм, %", "Сүүдэр, %", "C", "Q, л/с", "Усалгаа, м³", "Өртөг, сая ₮"],
    view: { pos: [0.4, 6.4, 6.9], target: [0, 0.35, 0.25] },
    reset() { st.yr = +X.p.years; st.run = false; preset(); refresh(true); st.dirty = false; X.result(null); },
    onParam(k, v) {
      if (k === "years") { st.yr = +v; X.step(2); st.dirty = st.dirty || true; }
      else if (k === "pv" || k === "pw") { X.step(0); st.dirty = st.dirty || true; }
      else if (k === "rain") { X.step(4); st.dirty = st.dirty || true; }
      else if (k === "irr") { X.step(5); st.dirty = st.dirty || true; }
      else if (k === "shade") { X.step(3); st.dirty = st.dirty || true; }
      else if (k === "groof") { X.step(4); st.dirty = st.dirty || true; }
    },
    onAction(k) {
      if (k === "clear") { for (const s of spots) s.sp = null; st.dirty = "full"; }
      else if (k === "plant") preset();
      else if (k === "grow") { st.run = !st.run; if (st.run && st.yr >= 30) st.yr = 0; X.act("grow", { on: st.run }); X.step(2); }
      else if (k === "rec") { const m = st.m; X.row([String(Math.round(st.yr)), String(m.n), fx(m.green, 1), fx(m.canopy, 1), fx(m.shade, 1), fx(m.C, 3), fx(m.Q, 1), sp3(m.irr), fx(m.cost / 1e6, 1)]); X.step(3); X.step(4); X.step(5); conclude(); }
    },
    tick(dt) {
      if (st.run) { const y0 = Math.floor(st.yr); st.yr = Math.min(30, st.yr + dt * 3); if (Math.floor(st.yr) !== y0 || st.yr >= 30) { X.setParam("years", Math.floor(st.yr)); st.dirty = st.dirty || true; } if (st.yr >= 30) { st.run = false; X.act("grow", { on: false }); conclude(); } }
      if (st.dirty) { const full = st.dirty === "full"; st.dirty = false; refresh(full); }
    },
    read() {
      const m = st.m; if (!m) return [];
      return [["Мод / бут", String(m.n), "ш"], ["Ногоон талбай", `${fx(m.green, 1)} ${m.green >= 30 ? "✓" : "✗"}`, "%"], ["Титмийн бүрхэц", fx(m.canopy, 1), "%"], ["Хучилтын сүүдэр", `${fx(m.shade, 1)}${m.shade >= 50 ? " ✓" : ""}`, "%"],
        ["C (жигнэсэн)", fx(m.C, 3)], ["Урсац Q", fx(m.Q, 1), "л/с"], ["Саатуулах V", fx(m.Vdet, 1), "м³"], ["Усалгаа (5–9 сар)", sp3(m.irr), "м³"], ["Оргил хэрэгцээ", sp3(m.peak), "л/хон"], ["Өртөг", fx(m.cost / 1e6, 1), "сая ₮"]];
    },
    busy: () => st.run,
    snap: () => ({ sp: spots.map((s) => s.sp || 0), yr: +st.yr.toFixed(2), run: st.run }),
    load(s) { if (!s) return; (s.sp || []).forEach((v, i) => { if (spots[i]) spots[i].sp = v || null; }); st.yr = s.yr ?? st.yr; st.run = !!s.run; X.act("grow", { on: st.run }); st.dirty = "full"; },
  };
  return inst;
};

/* ======================= walk — виртуал аялал, хүртээмжийн шалгалт ======================= */
MODES.walk = (X) => {
  const T = X.T, S = 0.42, BY = 0.06, CELL = 0.025;
  const WCS = { s: [1.2, 1.5, "1.2 × 1.5 м (энгийн)"], m: [1.65, 1.8, "1.65 × 1.8 м"], l: [2.2, 2.25, "2.2 × 2.25 м"] };
  const LIFT = { a: [1.1, 1.4, 0.9, "1100 × 1400 мм, хаалга 900"], b: [1.0, 1.25, 0.8, "1000 × 1250 мм, хаалга 800"], c: [0.8, 1.1, 0.7, "800 × 1100 мм, хаалга 700"] };
  const g = new T.Group(); X.g.add(g);
  const av = new T.Group(); // дүр (дээрээс харахад)
  const st = { x: 10, y: -6, a: 0, mv: 0, tr: 0, auto: null, L: null, dirty: true, msgT: 0, visited: new Set(), routeOK: null, camDirty: true, checks: null };
  const labels = { ramp: X.label("", [0, 0, 0]), vest: X.label("Тамбур", [0, 0, 0]), cor: X.label("", [0, 0, 0]), wc: X.label("АЦӨ ♿", [0, 0, 0]), lift: X.label("Лифт", [0, 0, 0]), stair: X.label("", [0, 0, 0]) };
  const lbZone = X.label("", [0, 0, 0], { cls: "big" });

  function layout() {
    const p = X.p, h = +p.hent, N = +p.slope, dw = +p.dw / 1000, cw = +p.cw, R = +p.R / 1000, Tr = +p.Tr / 1000, [wcW, wcD] = WCS[p.wcsz] || WCS.m, [lw, ld, ldoor] = LIFT[p.lift] || LIFT.a;
    const nS = Math.max(2, Math.round(h / R)), Ra = h / nS, ys0 = -2.0 - (nS - 1) * Tr;
    const run = h * N, two = !!p.land && run > 9, r1 = two ? run / 2 : run, rampEnd = 13 + run + (two ? 1.5 : 0);
    const xmax = Math.max(20.6, rampEnd + 2.2), ymin = Math.min(ys0, -2) - 3.4;
    const W = [], fix = [], doors = [];
    const wall = (x0, y0, x1, y1, t = "w") => W.push([Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), t]);
    // хана нүхтэй: тэнхлэгийн дагуу хуваана (op: [[төв, өргөн], …]); doors-д бүртгэнэ
    const hwall = (x0, x1, y, t, ops, kind = "w") => { let a = x0; for (const [c, w, nm, sw] of ops.sort((q, r) => q[0] - r[0])) { if (c - w / 2 > a) wall(a, y - t / 2, c - w / 2, y + t / 2, kind); a = c + w / 2; doors.push({ x: c, y, w, hz: true, nm, sw: sw ?? 1, t, ext: kind === "ext" }); } if (x1 > a) wall(a, y - t / 2, x1, y + t / 2, kind); };
    const vwall = (y0, y1, x, t, ops, kind = "w") => { let a = y0; for (const [c, w, nm, sw] of ops.sort((q, r) => q[0] - r[0])) { if (c - w / 2 > a) wall(x - t / 2, a, x + t / 2, c - w / 2, kind); a = c + w / 2; doors.push({ x, y: c, w, hz: false, nm, sw: sw ?? 1, t, ext: kind === "ext" }); } if (y1 > a) wall(x - t / 2, a, x + t / 2, y1, kind); };
    const op = dw + 0.1; // нүхний өргөн = цэвэр өргөн + хүрээ
    hwall(0, 20, 0.2, 0.4, [[10, op, "Гадна хаалга", 1]], "ext"); hwall(0, 20, 11.8, 0.4, [], "ext"); vwall(0, 12, 0.2, 0.4, [], "ext"); vwall(0, 12, 19.8, 0.4, [], "ext");
    vwall(0.4, 2.8, 8.5, 0.15, []); vwall(0.4, 2.8, 11.5, 0.15, []); hwall(8.425, 11.575, 2.875, 0.15, [[10, op, "Тамбурын дотор хаалга", 1]]);
    const yc0 = 7.0, yc1 = 7.0 + cw;
    hwall(0.4, 19.6, yc1 + 0.075, 0.15, [[3.5, op, "Ажлын өрөө 1", 1], [10, op, "Ажлын өрөө 2", 1], [16.5, op, "Ажлын өрөө 3", 1]]);
    vwall(yc1 + 0.15, 11.6, 6.8, 0.15, []); vwall(yc1 + 0.15, 11.6, 13.2, 0.15, []);
    // лифт: босоо хонгил x < 6, үүд нь танхим руу
    const cabX1 = 5.925, cabX0 = cabX1 - ld, cabY0 = 5.6 - lw / 2, cabY1 = 5.6 + lw / 2;
    vwall(0.4, 7.0, 6.0, 0.15, [[2.0, op, "Хувцасны өлгүүр", -1], [5.6, ldoor, "Лифтний хаалга", 0]]);
    wall(cabX0 - 0.15, cabY0 - 0.15, cabX1, cabY0); wall(cabX0 - 0.15, cabY1, cabX1, cabY1 + 0.15); wall(cabX0 - 0.15, cabY0, cabX0, cabY1);
    hwall(0.4, 6.0, 6.925, 0.15, []);
    // лифтний хонгилын ар талын техникийн өрөө (хаалттай): хувцасны өлгүүрээс тусгаарлах хана
    wall(0.4, 3.925, cabX0 - 0.15, 4.075); wall(cabX0 - 0.3, 4.075, cabX0 - 0.15, cabY0 - 0.15); wall(cabX0 - 0.3, cabY1 + 0.15, cabX0 - 0.15, 6.925);
    // АЦӨ: коридорын урд хана (x 14–19.6), хаалга нь коридор руу гадагш нээгдэнэ
    const wx0 = 14.075, wx1 = wx0 + wcW, wy1 = 6.925, wy0 = wy1 - wcD, wcDoor = wx0 + 0.2 + op / 2;
    vwall(0.4, 7.0, 14.0, 0.15, []); hwall(14.0, 19.6, 7.0, 0.15, [[wcDoor, op, "АЦӨ-ний хаалга", 1]]);
    vwall(wy0 - 0.15, 6.925, wx1 + 0.075, 0.15, []); hwall(14.0, wx1 + 0.15, wy0 - 0.075, 0.15, []);
    // тавилга, ариун цэврийн хэрэгсэл (саад)
    fix.push([wx1 - 0.65, wy0, wx1 - 0.25, wy0 + 0.7, "toilet"], [wx0, wy0 + 0.45, wx0 + 0.45, wy0 + 0.95, "sink"]);
    fix.push([12.2, 3.6, 13.6, 4.4, "desk"], [12.0, 0.75, 13.6, 1.25, "bench"], [1.0, 1.0, 1.6, 3.5, "rack"]);
    // гадна: тавцан, шат, налуу зам, хашлага
    const ext = [];
    ext.push([7, -2.0, 7.08, 0, "rail"], [7, -2.08, 7.6, -2.0, "rail"], [12.4, -2.08, 13, -2.0, "rail"], [12.92, -2.08, 13.0, -1.95, "rail"], [12.92, -0.65, 13.0, 0, "rail"]);
    ext.push([7.5, ys0, 7.6, -2.0, "cheek"], [12.4, ys0, 12.5, -2.0, "cheek"]);
    ext.push([13, -2.0, rampEnd, -1.92, "curb"], [13, -0.68, rampEnd, -0.6, "curb"]);
    return { h, N, dw, cw, R, Tr, nS, Ra, ys0, run, two, r1, rampEnd, xmax, ymin, W, fix, ext, doors, yc0, yc1, cab: [cabX0, cabY0, cabX1, cabY1], lw, ld, ldoor, wc: [wx0, wy0, wx1, wy1], wcW, wcD, wcDoor, op, cx: xmax / 2 - 0.3, cy: (ymin + 12.3) / 2 };
  }
  function heightAt(L, x, y) {
    if (x >= 0 && x <= 20 && y >= 0 && y <= 12) return L.h;
    if (x >= 7 && x <= 13 && y >= -2.0 && y < 0) return L.h;
    if (x >= 7.6 && x <= 12.4 && y >= L.ys0 && y < -2.0) { const k = Math.floor((y - L.ys0) / L.Tr) + 1; return Math.min(L.nS - 1, k) * L.Ra; }
    if (x > 13 && x <= L.rampEnd && y >= -1.92 && y <= -0.68) { let d = x - 13; if (L.two) { if (d <= L.r1) return L.h - d / L.N; if (d <= L.r1 + 1.5) return L.h / 2; d -= 1.5; } return Math.max(0, L.h - d / L.N); }
    return 0;
  }
  // эзлэлтийн тор: 1 хана/саад, 2 шат (тэргэнцэрт хаалттай), 3 налуу (эгц бол тэргэнцэрт хаалттай)
  let occ = null, gx0 = 0, gy0 = 0, gnx = 0, gny = 0;
  function rasterize(L) {
    gx0 = -1.5; gy0 = L.ymin - 0.5; gnx = Math.ceil((L.xmax + 2 - gx0) / CELL); gny = Math.ceil((13 - gy0) / CELL); occ = new Uint8Array(gnx * gny);
    const fill = (r, v) => { const i0 = Math.max(0, Math.round((r[0] - gx0) / CELL)), i1 = Math.min(gnx - 1, Math.round((r[2] - gx0) / CELL) - 1), j0 = Math.max(0, Math.round((r[1] - gy0) / CELL)), j1 = Math.min(gny - 1, Math.round((r[3] - gy0) / CELL) - 1); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (!occ[j * gnx + i] || v === 1) occ[j * gnx + i] = v; };
    fill([7.6, L.ys0, 12.4, -2.0], 2); fill([13.0, -1.92, L.rampEnd, -0.68], 3);
    for (const r of L.W.concat(L.fix, L.ext)) fill(r, 1);
    for (const d of L.doors) if (d.sw) { const f = 0.05; if (d.hz) { fill([d.x - d.w / 2, d.y - d.t / 2, d.x - d.w / 2 + f, d.y + d.t / 2], 1); fill([d.x + d.w / 2 - f, d.y - d.t / 2, d.x + d.w / 2, d.y + d.t / 2], 1); } else { fill([d.x - d.t / 2, d.y - d.w / 2, d.x + d.t / 2, d.y - d.w / 2 + f], 1); fill([d.x - d.t / 2, d.y + d.w / 2 - f, d.x + d.t / 2, d.y + d.w / 2], 1); } }
    // лифтний кабины гадна, хонгилын бусад хэсэг
    fill([0.4, 4.0, L.cab[0] - 0.15, 6.85], 1);
  }
  const occAt = (x, y) => { const i = Math.floor((x - gx0) / CELL), j = Math.floor((y - gy0) / CELL); if (i < 0 || j < 0 || i >= gnx || j >= gny) return 1; return occ[j * gnx + i]; };
  function blocked(x, y) {
    const wc = X.p.user === "wc", r = wc ? 0.42 : 0.25; let why = 0;
    for (let k = -1; k < 12; k++) { const px = k < 0 ? x : x + Math.cos(k / 12 * TAU) * r, py = k < 0 ? y : y + Math.sin(k / 12 * TAU) * r, v = occAt(px, py);
      if (v === 1) return 1; if (v === 2 && wc) why = 2; if (v === 3 && wc && st.L.N < 12) why = 3; }
    return why;
  }
  // АЦӨ-д эргэх тойргийн диаметр: чөлөөт хэсгийн хамгийн их бичигдсэн тойрог (зай хувиргалт)
  function turnCircle(L) {
    const [x0, y0, x1, y1] = L.wc, h = 0.025, nx = Math.max(2, Math.round((x1 - x0) / h)), ny = Math.max(2, Math.round((y1 - y0) / h)), D = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + (i + 0.5) * h, y = y0 + (j + 0.5) * h; let d = Math.min(x - x0, x1 - x, y - y0, y1 - y);
      for (const f of L.fix) { if (f[4] !== "toilet" && f[4] !== "sink") continue; const dx = Math.max(f[0] - x, 0, x - f[2]), dy = Math.max(f[1] - y, 0, y - f[3]); d = Math.min(d, Math.hypot(dx, dy)); } D[j * nx + i] = d; }
    let best = 0, bi = 0; for (let n = 0; n < D.length; n++) if (D[n] > best) { best = D[n]; bi = n; }
    return { d: 2 * best, x: x0 + ((bi % nx) + 0.5) * h, y: y0 + (Math.floor(bi / nx) + 0.5) * h };
  }

  /* ---- 3D барилга ---- */
  const MT = { wall: X.mat("#e9e2d6", { r: 0.85 }), floor: X.mat("#cfc6b8", { r: 0.7 }), ceil: X.mat("#f8fafc", { r: 0.9 }), door: X.mat("#a16207", { r: 0.6 }), frame: X.mat("#334155", { r: 0.5 }), metal: X.mat("#9ca3af", { m: 0.8, r: 0.3 }),
    ramp: X.mat("#b8b1a6", { r: 0.9 }), tact: X.mat("#facc15", { r: 0.6 }), furn: X.mat("#8b6b4a", { r: 0.7 }), white: X.mat("#f8fafc", { r: 0.3 }), site: X.mat("#c9c3b8", { r: 0.95 }), grass: X.mat("#9cc27a", { r: 0.95 }), steel: X.mat("#cbd5e1", { m: 0.7, r: 0.3 }), light: X.mat("#ffffff", { e: "#fffbe6", ei: 1.1 }) };
  MT.ext = X.mat("#cdb89c", { r: 0.9 }); MT.whead = MT.wall; MT.extHead = MT.ext; MT.steelTop = MT.steel; MT.rackTop = MT.metal; // дээрээс харахад нуух/богиносгох хэсгүүд тусдаа mesh-д
  let ceilMeshes = [], topHide = [], KM = {}, circleMesh = null, circM = { ok: own(X, "#22c55e", { op: 0.45 }), bad: own(X, "#ef4444", { op: 0.45 }) };
  // «Дээрээс» харагдац: тааз, хаалганы дээд хана, тэмдгийг нууж, хана/хүрээ/хавтсыг 1.35 м-т «зүсэж» план мэт харуулна
  function applyTop() {
    const top = X.p.vmode === "top", sy = 0.45, h = st.L ? st.L.h : 0;
    ceilMeshes.forEach((m) => (m.visible = !top)); topHide.forEach((m) => (m.visible = !top));
    for (const k of ["wall", "ext", "frame", "door", "rackTop"]) { const m = KM[k]; if (!m) continue; m.scale.y = top ? sy : 1; m.position.y = top ? h * (1 - sy) : 0; }
    Object.values(labels).forEach((l) => l.show(top)); av.visible = top;
  }
  function build() {
    clearGroup(g); ceilMeshes = []; topHide = []; KM = {}; const L = st.L, B = {}, h = L.h, H3 = 3.0;
    const put = (k, geo) => (B[k] || (B[k] = [])).push(geo);
    const box = (k, x0, y0, x1, y1, h0, h1) => put(k, boxAt(T, x1 - x0, h1 - h0, y1 - y0, (x0 + x1) / 2, h0, -(y0 + y1) / 2));
    const rod = (k, a, b, r = 0.03) => { const va = new T.Vector3(a[0], a[2], -a[1]), vb = new T.Vector3(b[0], b[2], -b[1]), d = vb.clone().sub(va), len = d.length(); if (len < 1e-4) return; const geo = new T.CylinderGeometry(r, r, len, 8); geo.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()))); geo.translate((va.x + vb.x) / 2, (va.y + vb.y) / 2, (va.z + vb.z) / 2); put(k, geo); };
    // талбай, явган хүний зам
    box("grass", -1.2, L.ymin, L.xmax + 1.2, 12.9, -0.1, 0); box("site", -1.2, L.ymin + 0.4, L.xmax + 1.2, -0.0001, -0.1 + 0.002, 0.004);
    // шал (цоколь), хана, тааз
    box("floor", 0, 0, 20, 12, 0, h);
    for (const w of L.W) box(w[4] === "ext" ? "ext" : "wall", w[0], w[1], w[2], w[3], h, h + H3);
    for (const d of L.doors) { const t = d.t + 0.02; // тотго, хаалганы дээд хэсэг
      if (d.hz) { box(d.ext ? "extHead" : "whead", d.x - d.w / 2, d.y - d.t / 2, d.x + d.w / 2, d.y + d.t / 2, h + 2.1, h + H3); box("frame", d.x - d.w / 2 - 0.05, d.y - t / 2, d.x - d.w / 2, d.y + t / 2, h, h + 2.1); box("frame", d.x + d.w / 2, d.y - t / 2, d.x + d.w / 2 + 0.05, d.y + t / 2, h, h + 2.1); }
      else { box(d.ext ? "extHead" : "whead", d.x - d.t / 2, d.y - d.w / 2, d.x + d.t / 2, d.y + d.w / 2, h + 2.1, h + H3); box("frame", d.x - t / 2, d.y - d.w / 2 - 0.05, d.x + t / 2, d.y - d.w / 2, h, h + 2.1); box("frame", d.x - t / 2, d.y + d.w / 2, d.x + t / 2, d.y + d.w / 2 + 0.05, h, h + 2.1); }
      if (d.sw) { const lw = d.w - 0.06; if (d.hz) box("door", d.x - d.w / 2 + 0.03, d.y + d.sw * d.t / 2, d.x - d.w / 2 + 0.07, d.y + d.sw * (d.t / 2 + lw), h + 0.01, h + 2.05); else box("door", d.x + d.sw * d.t / 2, d.y - d.w / 2 + 0.03, d.x + d.sw * (d.t / 2 + lw), d.y - d.w / 2 + 0.07, h + 0.01, h + 2.05); }
    }
    // тавцан, шат, налуу зам
    box("floor", 7, -2.0, 13, 0, 0, h);
    for (let k = 1; k < L.nS; k++) box("ramp", 7.6, L.ys0 + (k - 1) * L.Tr, 12.4, -2.0, 0, k * L.Ra);
    box("tact", 7.6, -2.0 + 0.0, 12.4, -1.7, h, h + 0.012); box("tact", 7.6, L.ys0 - 0.3, 12.4, L.ys0, 0, 0.012);
    box("ramp", 7.5, L.ys0, 7.6, -2.0, 0, h + 0.05); box("ramp", 12.4, L.ys0, 12.5, -2.0, 0, h + 0.05);
    { const sh = new T.Shape(), ptsU = []; const d0 = L.run + (L.two ? 1.5 : 0); for (let i = 0; i <= 40; i++) { const x = 13 + d0 * i / 40; ptsU.push([x, heightAt(L, Math.min(L.rampEnd - 1e-6, x + 1e-6), -1.3)]); }
      sh.moveTo(13, 0); sh.lineTo(L.rampEnd, 0); for (let i = ptsU.length - 1; i >= 0; i--) sh.lineTo(ptsU[i][0], Math.max(0.005, ptsU[i][1])); sh.closePath();
      const rg = new T.ExtrudeGeometry(sh, { depth: 1.4, bevelEnabled: false }); rg.translate(0, 0, 0.6); put("ramp", rg);
      for (const yy of [-1.96, -0.64]) { const pts = ptsU.filter((_, i) => i % 4 === 0); for (let i = 0; i < pts.length - 1; i++) box("ramp", pts[i][0], yy - 0.04, pts[i + 1][0], yy + 0.04, 0, Math.max(pts[i][1], pts[i + 1][1]) + 0.05); } }
    if (X.p.rails) {
      for (const yy of [-1.96, -0.64]) for (const hh of [0.7, 0.9]) { const pts = []; for (let i = 0; i <= 20; i++) { const x = 13 - 0.3 + (L.rampEnd - 13 + 0.6) * i / 20; pts.push([x, yy, heightAt(L, clamp(x, 13.01, L.rampEnd - 0.01), -1.3) + hh]); } for (let i = 0; i < pts.length - 1; i++) rod("metal", pts[i], pts[i + 1], 0.022); }
      for (const yy of [-1.96, -0.64]) for (let i = 0; i <= 6; i++) { const x = 13 + (L.rampEnd - 13) * i / 6; rod("metal", [x, yy, heightAt(L, clamp(x, 13.01, L.rampEnd - 0.01), -1.3)], [x, yy, heightAt(L, clamp(x, 13.01, L.rampEnd - 0.01), -1.3) + 0.9], 0.02); }
      for (const xx of [7.55, 12.45]) { rod("metal", [xx, L.ys0 - 0.3, 0.9], [xx, L.ys0, 0.9]); rod("metal", [xx, L.ys0, 0.9], [xx, -2.0, h + 0.9]); rod("metal", [xx, -2.0, h + 0.9], [xx, -1.7, h + 0.9]); rod("metal", [xx, L.ys0, 0], [xx, L.ys0, 0.9], 0.02); rod("metal", [xx, -2.0, h], [xx, -2.0, h + 0.9], 0.02); }
      const [wx0, wy0, wx1] = L.wc; rod("metal", [wx1 - 0.03, wy0 + 0.2, h + 0.75], [wx1 - 0.03, wy0 + 0.9, h + 0.75], 0.02); rod("metal", [wx1 - 0.9, wy0 + 0.6, h + 0.75], [wx1 - 0.9, wy0 + 0.05, h + 0.75], 0.02); void wx0;
    }
    for (const r of L.ext) if (r[4] === "rail") { box("metal", r[0], r[1], r[2], r[3], h + 0.85, h + 0.9); box("metal", (r[0] + r[2]) / 2 - 0.02, (r[1] + r[3]) / 2 - 0.02, (r[0] + r[2]) / 2 + 0.02, (r[1] + r[3]) / 2 + 0.02, h, h + 0.9); }
    // лифт (кабины ган хана, задгай хаалга), АЦӨ хэрэгсэл, тавилга
    const [cx0, cy0, cx1, cy1] = L.cab; box("steel", cx0, cy0, cx1, cy1, h, h + 0.01); box("steelTop", cx0 - 0.15, cy0 - 0.15, cx1, cy1 + 0.15, h + 2.3, h + 2.4);
    box("steel", 6.0 - 0.06, 5.6 - L.ldoor / 2 - 0.5, 6.0 + 0.06, 5.6 - L.ldoor / 2, h, h + 2.1); box("steel", 6.0 + 0.08, 5.6 + L.ldoor / 2 + 0.25, 6.12, 5.6 + L.ldoor / 2 + 0.4, h + 0.9, h + 1.1);
    for (const f of L.fix) {
      if (f[4] === "toilet") { box("white", f[0], f[1], f[2], f[1] + 0.18, h, h + 0.8); put("white", (() => { const c = new T.CylinderGeometry(0.2, 0.17, 0.42, 16); c.translate((f[0] + f[2]) / 2, h + 0.21, -(f[1] + 0.45)); return c; })()); }
      else if (f[4] === "sink") box("white", f[0], f[1], f[2], f[3], h + 0.78, h + 0.86);
      else if (f[4] === "desk") { box("furn", f[0], f[1], f[2], f[3], h, h + 1.05); box("white", f[0] - 0.05, f[1] - 0.05, f[2] + 0.05, f[3] + 0.05, h + 1.05, h + 1.09); }
      else if (f[4] === "bench") box("furn", f[0], f[1], f[2], f[3], h, h + 0.45);
      else if (f[4] === "rack") { box("rackTop", f[0], f[1], f[2], f[3], h + 1.6, h + 1.65); box("frame", f[0], f[1], f[2], f[1] + 0.05, h, h + 1.65); box("frame", f[0], f[3] - 0.05, f[2], f[3], h, h + 1.65); }
    }
    for (const [x0, x1] of [[1.0, 6.0], [7.4, 12.6], [14.0, 19.0]]) { box("furn", x0 + 0.6, L.yc1 + 1.0, x0 + 2.0, L.yc1 + 1.7, h, h + 0.75); }
    // тааз, гэрэлтүүлэг
    const cg = []; cg.push(boxAt(T, 20, 0.15, 12, 10, h + H3, -6)); const ceil = new T.Mesh(mergeGeos(T, cg), MT.ceil); ceilMeshes.push(ceil);
    const lg = []; for (const [x, y] of [[10, 1.6], [10, 4.5], [8, 4.5], [12, 4.5], [3, L.yc0 + L.cw / 2], [7, L.yc0 + L.cw / 2], [13, L.yc0 + L.cw / 2], [17, L.yc0 + L.cw / 2], [(L.wc[0] + L.wc[2]) / 2, (L.wc[1] + L.wc[3]) / 2]]) lg.push(boxAt(T, 0.6, 0.03, 0.6, x, h + H3 - 0.03, -y));
    const lights = new T.Mesh(mergeGeos(T, lg), MT.light); ceilMeshes.push(lights);
    for (const [k, list] of Object.entries(B)) { const m = new T.Mesh(mergeGeos(T, list), MT[k]); m.castShadow = k !== "grass" && k !== "site" && k !== "tact"; m.receiveShadow = true; g.add(m); KM[k] = m; if (k === "whead" || k === "extHead" || k === "steelTop") topHide.push(m); }
    ceil.receiveShadow = true; ceil.castShadow = false; lights.castShadow = false; g.add(ceil, lights);
    // тэмдэг (3D текст), эргэх тойрог
    const sign = (s, x, y, hh, ry, w = 0.9) => { const t = X.text(s, { w, size: 64, color: "#ffffff", bg: "#1e40af" }); t.material.userData.tmp = true; t.position.set(x, hh, -y); t.rotation.y = ry; g.add(t); topHide.push(t); };
    sign("ОРЦ ♿", 10, -0.02, h + 2.5, 0, 1.2); sign("♿ АЦӨ", L.wcDoor, 7.0 + 0.09, h + 2.35, Math.PI, 0.9); sign("ЛИФТ ♿", 6.0 + 0.09, 5.6, h + 2.35, Math.PI / 2, 0.9); sign("Коридор →", 10, L.yc1 - 0.02, h + 2.5, Math.PI, 1.1);
    const tc = turnCircle(L); st.tc = tc;
    circleMesh = new T.Mesh(new T.CircleGeometry(tc.d / 2, 40), tc.d >= 1.5 ? circM.ok : circM.bad); circleMesh.rotation.x = -Math.PI / 2; circleMesh.position.set(tc.x, h + 0.015, -tc.y); g.add(circleMesh);
    const ring = new T.Mesh(new T.RingGeometry(0.74, 0.76, 48), basic(X, { c: "#1d4ed8", tmp: true, side: true })); ring.rotation.x = -Math.PI / 2; ring.position.set(tc.x, h + 0.02, -tc.y); g.add(ring);
    g.add(av); g.position.set(-L.cx * S, BY, L.cy * S); g.scale.set(S, S, S);
    // шошго
    const P = (x, y, hh) => [(x - L.cx) * S, BY + hh * S, -(y - L.cy) * S];
    labels.ramp.pos.splice(0, 3, ...P(13 + L.run / 2, -1.3, h + 1.6)); labels.ramp.set(`Налуу 1:${L.N} · ${L.run.toFixed(1)} м${L.two ? " + тавцан" : ""}`);
    labels.vest.pos.splice(0, 3, ...P(10, 1.6, h + 3.4)); labels.cor.pos.splice(0, 3, ...P(16.5, L.yc0 + L.cw / 2, h + 3.4)); labels.cor.set(`Коридор ${L.cw.toFixed(1)} м`);
    labels.wc.pos.splice(0, 3, ...P((L.wc[0] + L.wc[2]) / 2, (L.wc[1] + L.wc[3]) / 2, h + 3.4)); labels.wc.set(`АЦӨ · тойрог Ø${tc.d.toFixed(2)} м`);
    labels.lift.pos.splice(0, 3, ...P(4.9, 5.6, h + 3.4)); labels.stair.pos.splice(0, 3, ...P(10, (L.ys0 - 2) / 2, h + 1.4)); labels.stair.set(`Шат ${L.nS - 1}×${Math.round(L.Tr * 1000)} · R ${Math.round(L.Ra * 1000)}`);
  }
  function buildAvatar() {
    clearGroup(av); const wc = X.p.user === "wc";
    if (wc) { const seat = X.box(0.5, 0.08, 0.5, "#1f2937"); seat.position.y = 0.48; av.add(seat); for (const s of [-1, 1]) { const w = new T.Mesh(new T.TorusGeometry(0.3, 0.03, 8, 20), X.mat("#111827")); w.rotation.y = Math.PI / 2; w.position.set(s * 0.3, 0.3, 0.05); av.add(w); }
      const bd = X.cyl(0.16, 0.18, 0.55, "#2563eb"); bd.position.set(0, 0.56, 0.08); av.add(bd); const hd = X.sphere(0.12, "#f2c9a0"); hd.position.set(0, 1.25, 0.08); av.add(hd); }
    else { const bd = X.cyl(0.17, 0.2, 1.05, "#2563eb"); bd.position.y = 0.5; av.add(bd); for (const s of [-1, 1]) { const l = X.cyl(0.06, 0.06, 0.55, "#1f2937"); l.position.set(s * 0.09, 0, 0); av.add(l); } const hd = X.sphere(0.13, "#f2c9a0"); hd.position.y = 1.68; av.add(hd); }
    const nose = X.box(0.08, 0.08, 0.25, "#f97316"); nose.position.set(0, wc ? 1.1 : 1.5, -0.2); av.add(nose);
  }
  function placeAvatar() { const L = st.L; av.position.set(st.x, heightAt(L, st.x, st.y), -st.y); av.rotation.y = -st.a; av.visible = X.p.vmode === "top"; }
  function camera() {
    const L = st.L;
    if (X.p.vmode === "top") { X.view([0, 11.0, 6.6], [0, 0.4, -0.2]); return; }
    const eh = X.p.user === "wc" ? 1.2 : 1.6, h = heightAt(L, st.x, st.y), wx = (st.x - L.cx) * S, wz = -(st.y - L.cy) * S, wy = BY + (h + eh) * S, dx = Math.sin(st.a), dz = -Math.cos(st.a);
    X.view([wx, wy, wz], [wx + dx * 0.3, wy - 0.004, wz + dz * 0.3]);
  }
  function zoneAt(x, y) {
    const L = st.L;
    if (y < L.ys0 - 0.01 || (y < 0 && (x < 7 || x > L.rampEnd))) return "Явган хүний зам";
    if (x > 13 && y < 0) return "Налуу зам"; if (y < -2.0) return "Шат"; if (y < 0) return "Орцны тавцан";
    if (x >= L.wc[0] && x <= L.wc[2] && y >= L.wc[1] && y <= L.wc[3]) return "АЦӨ";
    if (x >= L.cab[0] && x <= L.cab[2] && y >= L.cab[1] && y <= L.cab[3]) return "Лифтний кабин";
    if (x > 8.5 && x < 11.5 && y < 2.85) return "Тамбур"; if (y >= L.yc0 && y <= L.yc1) return "Коридор"; if (y > L.yc1) return "Ажлын өрөө";
    if (x < 6) return "Хувцасны өлгүүр"; if (x > 14) return "Агуулах"; return "Үүдний танхим";
  }
  let lastWhy = 0;
  function move(d) {
    const wc = X.p.user === "wc", sp = wc ? 0.9 : 1.2, nx = st.x + Math.sin(st.a) * d * sp, ny = st.y + Math.cos(st.a) * d * sp;
    let b = blocked(nx, ny);
    if (!b) { st.x = nx; st.y = ny; }
    else if (b === 1) { if (!blocked(nx, st.y)) st.x = nx; else if (!blocked(st.x, ny)) st.y = ny; else return note(1); }
    else return note(b);
    st.camDirty = true; const z = zoneAt(st.x, st.y); if (!st.visited.has(z)) { st.visited.add(z); if (z === "Орцны тавцан") X.step(1); if (z === "Коридор" || z === "Үүдний танхим") X.step(2); if (z === "АЦӨ" || z === "Лифтний кабин") X.step(3); }
    return 0;
  }
  function note(why) {
    if (st.msgT > 0 && why === lastWhy) return why; lastWhy = why; st.msgT = 2.2; const L = st.L;
    const m = why === 2 ? "Тэргэнцэр шатаар гарах боломжгүй — налуу замыг ашигла" : why === 3 ? `Налуу 1:${L.N} (${(100 / L.N).toFixed(1)} %) хэт эгц — 1:12-оос (8.3 %) зөөлөн байх ёстой` : X.p.user === "wc" ? `Нэвтрэх зай хүрэлцэхгүй — тэргэнцэрт ≥ 0.85 м чөлөөт өргөн хэрэгтэй (хаалга ${Math.round(L.dw * 1000)} мм, лифт ${Math.round(L.ldoor * 1000)} мм)` : "Хана, саад тулав";
    X.note(m, true); return why;
  }
  function route() {
    const L = st.L, wc = X.p.user === "wc", cy = L.yc0 + L.cw / 2;
    const pts = wc ? [[L.rampEnd + 0.9, L.ys0 - 1.6], [L.rampEnd + 0.9, -1.3], [13.4, -1.3], [10, -1.0]] : [[10, L.ys0 - 1.2], [10, -1.0]];
    pts.push([10, 1.5], [10, 4.6], [10, cy], [L.wcDoor, cy], [L.wcDoor, (L.wc[1] + L.wc[3]) / 2 + 0.15], [L.wcDoor, cy], [6.9, cy - 0.3], [6.7, 5.6], [(L.cab[0] + L.cab[2]) / 2, 5.6]);
    return pts;
  }
  function autoStep(dt) {
    const A = st.auto, p = A.pts[A.i]; if (!p) { st.auto = null; X.act("auto", { on: false }); st.routeOK = true; st.a = Math.PI / 2; st.camDirty = true; /* кабинаас гарц руу харна */ X.note("Маршрут амжилттай дууслаа ✓"); return; }
    const dx = p[0] - st.x, dy = p[1] - st.y, dist = Math.hypot(dx, dy), tgt = Math.atan2(dx, dy); let da = tgt - st.a; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
    if (dist < 0.15) { A.i++; A.stuck = 0; return; }
    const turn = clamp(da, -2.2 * dt, 2.2 * dt); st.a += turn; st.camDirty = true;
    if (Math.abs(da) < 0.5) { const ox = st.x, oy = st.y, r = move(Math.min(dt, dist / 1.2)); if (r || (Math.abs(st.x - ox) + Math.abs(st.y - oy) < 1e-4)) { A.stuck += dt; if (A.stuck > 0.6) { st.auto = null; X.act("auto", { on: false }); st.routeOK = false; X.result(`Маршрут тасарлаа: <b>${zoneAt(st.x, st.y)}</b> орчимд ${r === 2 ? "шат" : r === 3 ? "налуу хэт эгц" : X.p.user === "wc" && st.L.dw < 0.85 ? `хаалга нарийн (${Math.round(st.L.dw * 1000)} мм)` : "саад"} тулав. Хүртээмжгүй цэг!`); } } else A.stuck = 0; }
  }
  function checks() {
    const L = st.L, tc = st.tc, rails = !!X.p.rails, s2 = 2 * L.Ra * 1000 + L.Tr * 1000, flight = L.two ? L.r1 : L.run;
    return [
      ["Налуугийн хэвгий", "≤ 1:12 (8.3 %)", `1:${L.N} (${(100 / L.N).toFixed(1)} %)`, L.N >= 12, Math.min(200, L.N / 12 * 100)],
      ["Налуугийн маршийн урт", "≤ 9.0 м, өндөр ≤ 0.8 м", `${flight.toFixed(1)} м, ${(flight / L.N).toFixed(2)} м`, flight <= 9.0 && flight / L.N <= 0.8, Math.min(200, 9 / Math.max(0.1, flight) * 100)],
      ["Налуугийн тавцан", "≥ 1.5 м (дээд/завсрын/доод)", L.run > 9 ? (L.two ? "2.0 / 1.5 / 1.5 м" : "завсрын тавцангүй") : "2.0 / — / 1.5 м", L.run <= 9 || L.two, L.run <= 9 || L.two ? 133 : 40],
      ["Бариул (налуу, шат)", "хоёр талд 0.7 ба 0.9 м", rails ? "байгаа" : "байхгүй", rails, rails ? 100 : 0],
      ["Шат: 2R + T", "600–640 мм", `${Math.round(s2)} мм (R ${Math.round(L.Ra * 1000)}, T ${Math.round(L.Tr * 1000)})`, s2 >= 600 && s2 <= 640, s2 < 600 ? s2 / 600 * 100 : s2 > 640 ? 640 / s2 * 100 : 100],
      ["Шат: гишгүүрийн өндөр R", "≤ 150 мм", `${Math.round(L.Ra * 1000)} мм`, L.Ra <= 0.1505, Math.min(200, 150 / (L.Ra * 1000) * 100)],
      ["Хаалганы цэвэр өргөн", "≥ 900 мм", `${Math.round(L.dw * 1000)} мм`, L.dw >= 0.9, L.dw / 0.9 * 100],
      ["Тамбур (гүн × өргөн)", "≥ 2.3 × 1.5 м", "2.40 × 2.85 м", true, 104],
      ["Коридорын өргөн", "≥ 1.5 м (2 чиглэлд 1.8)", `${L.cw.toFixed(2)} м`, L.cw >= 1.5, L.cw / 1.5 * 100],
      ["АЦӨ: эргэх тойрог", "Ø ≥ 1.5 м", `Ø ${tc.d.toFixed(2)} м (${L.wcW}×${L.wcD})`, tc.d >= 1.5, tc.d / 1.5 * 100],
      ["АЦӨ: түшлэг бариул", "хоёр талд", rails ? "байгаа" : "байхгүй", rails, rails ? 100 : 0],
      ["Лифтний кабин", "≥ 1100 × 1400, хаалга ≥ 900", `${Math.round(L.lw * 1000)} × ${Math.round(L.ld * 1000)}, ${Math.round(L.ldoor * 1000)}`, L.lw >= 1.1 && L.ld >= 1.4 && L.ldoor >= 0.9, Math.min(L.lw / 1.1, L.ld / 1.4, L.ldoor / 0.9) * 100],
    ];
  }
  function bars() { const c = checks(); st.checks = c; X.bars(c.map((r, i) => [String(i + 1), +r[4].toFixed(0), r[3] ? "#16a34a" : "#dc2626"])); }
  function rebuild() {
    st.L = layout(); rasterize(st.L); build(); buildAvatar();
    if (blocked(st.x, st.y) === 1) { st.x = 10; st.y = st.L.ys0 - 2.6; st.a = 0; }
    placeAvatar(); bars(); st.camDirty = true;
    applyTop();
  }

  const inst = {
    title: "Виртуал аялал ба хүртээмжийн шалгалт (тэргэнцэртэй хэрэглэгч)",
    goal: "Нийтийн жижиг барилгаар (налуу зам ба шаттай орц, тамбур, үүдний танхим, коридор, хүртээмжтэй АЦӨ, лифт) <b>нэгдүгээр биеэр аялж</b>, тэргэнцэртэй хэрэглэгчийн нүдээр хүртээмжийг үнэлэх; налуу (≤ 1:12, тавцан), хаалга (≥ 900 мм), коридор (≥ 1500 мм), эргэх тойрог (Ø1500), шат (2R + T = 600–640 мм), бариулыг <b>геометрээс тооцож</b> шалгах.",
    kit: ["Барилгын загвар М 1:24 (нэг давхар, 20 × 12 м)", "Виртуал камер: нүдний өндөр 1.60 м (явган) / 1.20 м (тэргэнцэр)", "Тэргэнцэр: өргөн 700 мм, эргэх тойрог Ø1500", "Шалгах хуудас: СП 59.13330, ISO 21542, ADA 2010-ын шаардлага", "Метр, налуу хэмжигч"],
    theory: "<p><b>Налуу зам</b>: хэвгий i = h/L ≤ 1:12 (8.3 %); нэг маршийн өндөр ≤ 0.8 м (урт ≤ 9 м), дээд/завсрын/доод тавцан ≥ 1.5 м, цэвэр өргөн ≥ 1.0 м, хоёр талд 0.7 ба 0.9 м өндөрт бариул, ирмэгт ≥ 50 мм хашлага. Цоколь өндөр (h = 0.9 м) бол 1:12-оор 10.8 м урт болж завсрын тавцан шаардлагатай.</p>" +
      "<p><b>Шат</b>: алхмын томьёо 2R + T = 600–640 мм (хүний алхмын урт ≈ 630 мм); хүртээмжтэй шатанд R ≤ 150 мм, T ≥ 300 мм, дээд ба доод гишгүүрийн өмнө 0.3 м өнгө ялгаатай мэдрэгч хучилт. <b>Хаалга</b> ≥ 900 мм цэвэр өргөн (тэргэнцэр 700 мм + гарын зай), босго ≤ 14 мм. <b>Коридор</b> ≥ 1.5 м (хоёр тэргэнцэр зөрөх 1.8 м). <b>АЦӨ</b> — Ø1.5 м эргэх тойрог, хаалга гадагш нээгдэнэ. <b>Лифт</b> ≥ 1100 × 1400 мм (EN 81-70), хаалга ≥ 900 мм.</p>" +
      "<p>Эргэх тойргийг АЦӨ-ний чөлөөт хэсгийн (суултуур, угаалтуураас бусад) хамгийн их бичигдсэн тойргоор тооцно. Улаанбаатарын хүйтэн уур амьсгалд налуу замыг халхавчтай, халаалттай (мөс тогтохгүй) хийх, тамбур заавал байх нь тохиромжтой.</p>",
    safety: "Бодит барилгад хүртээмжийн шалгалт хийхдээ тэргэнцэртэй туршигчийг ганцааранг нь налуу зам, шатны ойролцоо орхихгүй; нойтон, мөстэй гадаргуу дээр туршихгүй.",
    steps: ["Хэрэглэгчийн төрөл (явган / тэргэнцэр), харагдацыг сонгох", "Урагш, эргэх товчоор орцны тавцан хүрэх (налуу эсвэл шат)", "Тамбур, үүдний танхимаар коридор руу орох", "АЦӨ ба лифт хүртэл явах (тэргэнцэртэй)", "Налуу, хаалга, коридор, шатны параметрийг өөрчилж нөлөөг ажиглах", "«Шалгалт хийх» — шалгах хуудсыг бөглөж дүгнэх"],
    params: [
      { k: "vmode", n: "Харагдац", opts: [["fp", "Нэгдүгээр биеэр (нүдний өндөрт)"], ["top", "Дээрээс (таазгүй)"]], v: "fp" },
      { k: "user", n: "Хэрэглэгч", opts: [["wc", "Тэргэнцэртэй (нүд 1.20 м)"], ["walk", "Явган (нүд 1.60 м)"]], v: "wc" },
      { k: "hent", n: "Орцны өндөр (цоколь)", u: "м", min: 0.3, max: 0.9, step: 0.05, v: 0.6 },
      { k: "slope", n: "Налуугийн хэвгий 1:N", min: 6, max: 20, step: 1, v: 12, fmt: (v) => `1:${v} (${(100 / v).toFixed(1)} %)` },
      { k: "land", n: "Завсрын тавцан (урт > 9 м бол)", bool: true, v: true },
      { k: "dw", n: "Хаалганы цэвэр өргөн", opts: [[800, "800 мм"], [900, "900 мм"], [1000, "1000 мм"], [1200, "1200 мм"]], v: 900 },
      { k: "cw", n: "Коридорын өргөн", u: "м", min: 1.0, max: 2.4, step: 0.1, v: 1.8 },
      { k: "R", n: "Шатны гишгүүрийн өндөр R", u: "мм", min: 120, max: 200, step: 5, v: 150 },
      { k: "Tr", n: "Гишгүүрийн гүн T", u: "мм", min: 250, max: 380, step: 10, v: 320 },
      { k: "rails", n: "Бариул, түшлэг (налуу, шат, АЦӨ)", bool: true, v: true },
      { k: "wcsz", n: "АЦӨ-ний хэмжээ", opts: Object.entries(WCS).map(([k, v]) => [k, v[2]]), v: "l" },
      { k: "lift", n: "Лифтний кабин", opts: Object.entries(LIFT).map(([k, v]) => [k, v[3]]), v: "a" },
    ],
    actions: [{ k: "fw", n: "Урагш", icon: "play", hold: true, pri: true }, { k: "bk", n: "Ухрах", icon: "back", hold: true }, { k: "tl", n: "Зүүн эргэх", icon: "back", hold: true }, { k: "tr", n: "Баруун эргэх", icon: "play", hold: true }, { k: "auto", n: "Маршрутаар явах", icon: "play" }, { k: "chk", n: "Шалгалт хийх", icon: "check" }],
    chart: { x: "Шалгуур №", y: "Шаардлагын хангалт, %", lines: [{ y: 100, n: "шаардлага", c: "#0f172a" }] },
    cols: ["Шалгуур", "Норм", "Төсөл", "Дүгнэлт"],
    view: { pos: [0, 2, 9], target: [0, 0.6, 0] },
    reset() { st.L = layout(); st.x = 10; st.y = st.L.ys0 - 2.6; st.a = 0; st.visited.clear(); rebuild(); camera(); st.camDirty = false; X.result(null); },
    onParam(k) {
      if (k === "vmode") { applyTop(); st.camDirty = true; X.step(0); return; }
      if (k === "user") { buildAvatar(); placeAvatar(); st.camDirty = true; X.step(0); if (blocked(st.x, st.y) === 1) { st.x = 10; st.y = st.L.ys0 - 2.6; } return; }
      X.step(4); st.dirty = true;
    },
    onAction(k, down) {
      if (k === "fw") st.mv = down ? 1 : 0; else if (k === "bk") st.mv = down ? -1 : 0;
      else if (k === "tl") st.tr = down ? -1 : 0; else if (k === "tr") st.tr = down ? 1 : 0;
      else if (k === "auto") { if (st.auto) { st.auto = null; X.act("auto", { on: false }); } else { st.x = route()[0][0]; st.y = route()[0][1] - 0.01; st.a = 0; if (blocked(st.x, st.y) === 1) { st.x = 10; st.y = st.L.ys0 - 2.6; } st.auto = { pts: route(), i: 0, stuck: 0 }; st.routeOK = null; X.act("auto", { on: true }); st.camDirty = true; } }
      else if (k === "chk") {
        const c = checks(); X.clearRows(); for (const r of c) X.row([r[0], r[1], r[2], r[3] ? "✓ хангана" : "✗ хангахгүй"]);
        const bad = c.filter((r) => !r[3]); X.step(5); bars();
        X.result(bad.length ? `<b>${bad.length} зөрчил</b>: ${bad.map((r) => `${r[0]} — ${r[2]} (шаардлага ${r[1]})`).join("; ")}.${st.routeOK === false ? " Тэргэнцэртэй маршрут тасарсан." : ""}` : `Геометрийн бүх ${c.length} шалгуурыг хангаж байна ✓${st.routeOK === true ? (X.p.user === "wc" ? " Тэргэнцэртэй хэрэглэгч бүх маршрутыг (АЦӨ, лифт) туулсан." : " Явган хэрэглэгч маршрутыг туулсан — тэргэнцэртэйгээр давтан шалга.") : st.routeOK === false ? " Гэвч маршрут тасарсан — саадыг арилгах шаардлагатай." : " «Маршрутаар явах»-аар тэргэнцэртэй туршилт хий."}`);
      }
    },
    tick(dt) {
      if (st.dirty) { st.dirty = false; rebuild(); }
      if (st.msgT > 0) st.msgT -= dt;
      if (st.auto) autoStep(dt);
      else { if (st.tr) { st.a += st.tr * 1.2 * dt; st.camDirty = true; } if (st.mv) move(st.mv * dt); }
      if (st.camDirty) { st.camDirty = false; placeAvatar(); camera(); const L = st.L; lbZone.pos.splice(0, 3, (st.x - L.cx) * S, BY + (heightAt(L, st.x, st.y) + 2.3) * S, -(st.y - L.cy) * S); lbZone.set(zoneAt(st.x, st.y)); lbZone.show(X.p.vmode === "top"); }
    },
    read() {
      const L = st.L; if (!L) return []; const c = st.checks || checks();
      return [["Байрлал", zoneAt(st.x, st.y)], ["Шалын түвшин", `+${heightAt(L, st.x, st.y).toFixed(2)}`, "м"], ["Налуу", `1:${L.N} · ${L.run.toFixed(1)} м`], ["Шат 2R+T", `${Math.round(2 * L.Ra * 1000 + L.Tr * 1000)}`, "мм"], ["АЦӨ тойрог", `Ø ${st.tc ? st.tc.d.toFixed(2) : "—"}`, "м"], ["Зөрчил", `${c.filter((r) => !r[3]).length} / ${c.length}`], ["Маршрут", st.auto ? "явж байна…" : st.routeOK === true ? "амжилттай ✓" : st.routeOK === false ? "тасарсан ✗" : "—"]];
    },
    busy: () => !!st.auto || !!st.mv || !!st.tr,
    snap: () => ({ x: +st.x.toFixed(3), y: +st.y.toFixed(3), a: +st.a.toFixed(3) }),
    load(s) { if (!s) return; st.x = s.x ?? st.x; st.y = s.y ?? st.y; st.a = s.a ?? st.a; st.camDirty = true; },
  };
  return inst;
};

/* ======================= egress — сургуулийн давхрын нүүлгэн шилжүүлэлт (нийгмийн хүчний загвар) ======================= */
MODES.egress = (X) => {
  const T = X.T, S = 0.25, BY = 0.12, HG = 0.25, LX = 58, RD = 7.5, XA = 5, XB = 53, TE = 0.4, TI = 0.2, WH = 1.2, NMAX = 450, DT = 0.01, MAXS = 45, TMAX = 900;
  // Helbing, Farkas, Vicsek (2000): A, B, k, κ, τ; LAM — анизотропи (арын хүнд бага хариу үйлдэл)
  const A_ = 2000, B_ = 0.08, K_ = 1.2e5, KAP = 2.4e5, TAU_ = 0.5, LAM = 0.5, FSM = 1.3, BLY = 0.15;
  const DMAX = 2 * RD + 4.0, NX = Math.ceil(LX / HG), NYM = Math.ceil(DMAX / HG), NCM = NX * NYM, HX = LX, HYM = Math.ceil(DMAX), HD = 0.5, NXD = Math.ceil(LX / HD), NYDM = Math.ceil(DMAX / HD);
  const LOS = [[0.31, "A", "#16a34a"], [0.43, "B", "#84cc16"], [0.72, "C", "#eab308"], [1.08, "D", "#f97316"], [2.17, "E", "#dc2626"], [1e9, "F", "#7f1d1d"]];
  const losI = (d) => { let k = 0; while (k < 5 && d > LOS[k][0]) k++; return k; };
  const CWAIT = X.col("#475569"), CLOS = LOS.map((l) => X.col(l[2]));
  const DCOL = LOS.map((l) => { const [r, g, b] = hex2rgb(l[2]); return `rgba(${r},${g},${b},.55)`; });
  const DIST = Array.from({ length: 81 }, (_, k) => { const t = k / 80, c = t < 0.4 ? mix("#22c55e", "#facc15", t / 0.4) : t < 0.76 ? mix("#facc15", "#ef4444", (t - 0.4) / 0.36) : mix("#ef4444", "#7f1d1d", (t - 0.76) / 0.24); const [r, g, b] = hex2rgb(c); return `rgba(${r},${g},${b},.5)`; });
  const NB_I = [1, -1, 0, 0, 1, 1, -1, -1], NB_J = [0, 0, 1, -1, 1, -1, 1, -1];

  /* ---- агентууд (typed arrays) ---- */
  const px = new Float64Array(NMAX), py = new Float64Array(NMAX), vx = new Float64Array(NMAX), vy = new Float64Array(NMAX), fx_ = new Float64Array(NMAX), fy_ = new Float64Array(NMAX);
  const rad = new Float64Array(NMAX), ms = new Float64Array(NMAX), v0 = new Float64Array(NMAX), tp = new Float64Array(NMAX), edx = new Float64Array(NMAX), edy = new Float64Array(NMAX), sx0 = new Float64Array(NMAX), sy0 = new Float64Array(NMAX), tout = new Float64Array(NMAX);
  const sta = new Uint8Array(NMAX), rm = new Int16Array(NMAX), exi = new Int8Array(NMAX), head = new Int32Array(HX * HYM), nxt = new Int32Array(NMAX);
  /* ---- навигацийн тор (0.25 м), нягтралын тор (0.5 м) ---- */
  const OPEN = new Uint8Array(NCM), COST = new Float32Array(NCM), PHI = new Float64Array(NCM), GD = new Float64Array(NCM), LAB = new Int8Array(NCM), DXF = new Float32Array(NCM), DYF = new Float32Array(NCM);
  const HK = new Float64Array(NCM * 8), HI = new Int32Array(NCM * 8);
  const CNT = new Uint16Array(NXD * NYDM), SATC = new Float32Array((NXD + 1) * (NYDM + 1)), SATA = new Float32Array((NXD + 1) * (NYDM + 1)), DEN = new Float32Array(NXD * NYDM);

  const st = { L: null, ph: "idle", t: 0, acc: 0, N: 0, out: 0, seed: 1, rnd: Math.random, cross: [[], [], []], curve: [[0, 0]], prev: null, hyd: { T: 0, T95: 0, curve: [] }, lastPlot: 0, dmax: 0, dmaxAt: [0, 0], dNow: 0, flow: 0, qs: 0, qsFin: null, nWait: 0, runs: [], sweep: null, dirty: false, want: null, catchTo: 0, res: null };
  const gate = every(5);

  /* ---- геометр: хана, өрөө, гарц (м; x — баруунаас зүүн тийш, y — урдаас хойш) ---- */
  function layout() {
    const cw = +X.p.cw, we = +X.p.we, dr = +X.p.dr, ne = clamp(Math.round(+X.p.exits), 1, 3), blk = !!X.p.blk && ne >= 2;
    const yc0 = RD, yc1 = RD + cw, D = 2 * RD + cw, ecy = (yc0 + yc1) / 2, W = [], closed = [];
    const wall = (x0, y0, x1, y1) => { if (x1 - x0 > 1e-3 && y1 - y0 > 1e-3) W.push([x0, y0, x1, y1]); };
    const hwall = (x0, x1, y, t, ops) => { let a = x0; for (const [c, w] of ops.slice().sort((p, q) => p[0] - q[0])) { wall(a, y - t / 2, c - w / 2, y + t / 2); a = c + w / 2; } wall(a, y - t / 2, x1, y + t / 2); };
    const vwall = (y0, y1, x, t, ops) => { let a = y0; for (const [c, w] of ops.slice().sort((p, q) => p[0] - q[0])) { wall(x - t / 2, a, x + t / 2, c - w / 2); a = c + w / 2; } wall(x - t / 2, a, x + t / 2, y1); };
    const present = [ne >= 2, true, ne >= 3], wE = Math.min(we, cw - 0.3), wM = Math.min(we, 3.4);
    const EX = [
      { n: "Гарц 1 (Ш-1)", x: XA, y: ecy, w: wE, reg: [TE, TE, XA - TI / 2, D - TE], dir: [-1, 0], cx: XA, out: (x) => x < XA - 0.4 },
      { n: "Гарц 2 (Ш-2)", x: XB, y: ecy, w: wE, reg: [XB + TI / 2, TE, LX - TE, D - TE], dir: [1, 0], cx: XB, out: (x) => x > XB + 0.4 },
      { n: "Гарц 3 (Ш-3)", x: 27, y: yc0, w: wM, reg: [25 + TI / 2, TE, 29 - TI / 2, yc0 - TI / 2], dir: [0, -1], cx: 27, out: (x, y) => y < yc0 - 0.45 && x > 25 && x < 29 },
    ].map((e, k) => Object.assign(e, { present: present[k], open: present[k] && !(blk && k === 0) }));
    const R = [];
    for (let i = 0; i < 6; i++) { const x0 = XA + 8 * i; R.push({ nm: String(201 + i), x0, x1: x0 + 8, y0: yc1, y1: D, side: 1, door: x0 + 8 - 1.3 - dr / 2, w: dr, cls: true }); }
    for (const [x0, x1, nm] of [[5, 13, "207"], [13, 21, "208"], [21, 25, "АЦӨ"], [25, 29, "st"], [29, 37, "209"], [37, 45, "210"], [45, 53, "211"]]) {
      const wc = nm === "АЦӨ", stc = nm === "st";
      R.push({ nm: stc ? (present[2] ? "Ш-3" : "Агуулах") : nm, x0, x1, y0: 0, y1: yc0, side: -1, door: stc ? 27 : wc ? 22.2 : x1 - 1.3 - dr / 2, w: stc ? wM : wc ? 0.9 : dr, cls: !wc && !stc, wc, stc });
    }
    for (const r of R) { r.ix0 = r.x0 + TI / 2; r.ix1 = r.x1 - TI / 2; r.iy0 = r.side > 0 ? yc1 + TI / 2 : TE; r.iy1 = r.side > 0 ? D - TE : yc0 - TI / 2; r.dIn = r.side > 0 ? yc1 + 0.45 : yc0 - 0.45; r.dOut = r.side > 0 ? yc1 - 0.45 : yc0 + 0.45; r.n = 0; }
    hwall(XA, XB, yc0, TI, R.filter((r) => r.side < 0 && (!r.stc || present[2])).map((r) => [r.door, r.w]));
    hwall(XA, XB, yc1, TI, R.filter((r) => r.side > 0).map((r) => [r.door, r.w]));
    for (const x of [13, 21, 29, 37, 45]) vwall(yc1 + TI / 2, D - TE, x, TI, []);
    for (const x of [13, 21, 25, 29, 37, 45]) vwall(TE, yc0 - TI / 2, x, TI, []);
    vwall(TE, D - TE, XA, TI, present[0] ? [[ecy, wE]] : []); vwall(TE, D - TE, XB, TI, [[ecy, wE]]);
    wall(0, 0, LX, TE); wall(0, D - TE, LX, D); wall(0, TE, TE, D - TE); wall(LX - TE, TE, LX, D - TE);
    if (blk) { const r = [XA - 0.06, ecy - wE / 2, XA + 0.06, ecy + wE / 2]; closed.push(r); W.push(r); }
    const xs = EX.filter((e) => e.open).map((e) => e.cx), dead = Math.max(Math.min(...xs) - XA, XB - Math.max(...xs), 0);
    return { cw, we, dr, ne, blk, yc0, yc1, D, ecy, W, closed, EX, R, dead, NY: Math.ceil(D / HG), HY: Math.ceil(D), NYD: Math.ceil(D / HD) };
  }
  // Дейкстра (8 хөрш, булан огтлохгүй): useCost — ханын ойролцоох торгуультай (чиглэлийн талбар) эсвэл цэвэр геодезийн зай
  function dijk(L, useCost, Dst, lab) {
    const NY = L.NY, NC = NX * NY, R2 = Math.SQRT2 * HG; Dst.fill(Infinity, 0, NC); if (lab) lab.fill(-1, 0, NC);
    let hs = 0;
    const push = (k, v) => { let p = hs++; while (p > 0) { const q = (p - 1) >> 1; if (HK[q] <= k) break; HK[p] = HK[q]; HI[p] = HI[q]; p = q; } HK[p] = k; HI[p] = v; };
    L.EX.forEach((e, ei) => { if (!e.open) return; const [x0, y0, x1, y1] = e.reg;
      for (let j = Math.max(0, Math.floor(y0 / HG)); j < Math.min(NY, Math.ceil(y1 / HG)); j++) for (let i = Math.max(0, Math.floor(x0 / HG)); i < Math.min(NX, Math.ceil(x1 / HG)); i++) {
        const c = j * NX + i, x = (i + 0.5) * HG, y = (j + 0.5) * HG; if (!OPEN[c] || x < x0 || x > x1 || y < y0 || y > y1) continue; Dst[c] = 0; if (lab) lab[c] = ei; push(0, c); } });
    while (hs > 0) {
      const k = HK[0], c = HI[0]; hs--;
      if (hs > 0) { const lk = HK[hs], lv = HI[hs]; let p = 0; for (;;) { let q = 2 * p + 1; if (q >= hs) break; if (q + 1 < hs && HK[q + 1] < HK[q]) q++; if (HK[q] >= lk) break; HK[p] = HK[q]; HI[p] = HI[q]; p = q; } HK[p] = lk; HI[p] = lv; }
      if (k > Dst[c]) continue;
      const i = c % NX, j = (c / NX) | 0;
      for (let n = 0; n < 8; n++) {
        const di = NB_I[n], dj = NB_J[n], ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= NX || jj >= NY) continue;
        const cc = jj * NX + ii; if (!OPEN[cc]) continue; if (di && dj && (!OPEN[j * NX + ii] || !OPEN[jj * NX + i])) continue;
        const len = di && dj ? R2 : HG, nk = k + (useCost ? len * 0.5 * (COST[c] + COST[cc]) : len);
        if (nk < Dst[cc]) { Dst[cc] = nk; if (lab) lab[cc] = lab[c]; if (hs < HK.length) push(nk, cc); }
      }
    }
  }
  const cellAt = (L, x, y) => { const i = clamp(Math.floor(x / HG), 0, NX - 1), j = clamp(Math.floor(y / HG), 0, L.NY - 1); return j * NX + i; };
  // Ойрын нээлттэй нүд (радиус 3 нүд хүртэл)
  function openNear(L, x, y) { const c0 = cellAt(L, x, y); if (OPEN[c0]) return c0; const i0 = c0 % NX, j0 = (c0 / NX) | 0;
    for (let r = 1; r <= 3; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= NX || j >= L.NY) continue; if (OPEN[j * NX + i]) return j * NX + i; } return c0; }
  function nav(L) {
    const NY = L.NY;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const x = (i + 0.5) * HG, y = (j + 0.5) * HG, c = j * NX + i; let dm = 1e9;
      for (const w of L.W) { const dx = Math.max(w[0] - x, 0, x - w[2]), dy = Math.max(w[1] - y, 0, y - w[3]), d = dx * dx + dy * dy; if (d < dm) dm = d; }
      dm = Math.sqrt(dm); OPEN[c] = dm > 0.14 && y < L.D ? 1 : 0; const p = Math.max(0, 0.65 - dm) / 0.65; COST[c] = 1 + 3 * p * p;
    }
    dijk(L, true, PHI, LAB); dijk(L, false, GD, null);
    // чиглэлийн талбар e = −∇φ/|∇φ| (хананы тал руу нэг талын ялгавар зөвхөн «уруу» бол)
    const val = (ii, jj) => (ii < 0 || jj < 0 || ii >= NX || jj >= NY || !OPEN[jj * NX + ii] || !isFinite(PHI[jj * NX + ii])) ? NaN : PHI[jj * NX + ii];
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const c = j * NX + i; DXF[c] = DYF[c] = 0; if (!OPEN[c] || !isFinite(PHI[c])) continue;
      if (PHI[c] === 0) { const e = L.EX[LAB[c]]; DXF[c] = e.dir[0]; DYF[c] = e.dir[1]; continue; }
      const p0 = PHI[c], a = val(i + 1, j), b = val(i - 1, j), u = val(i, j + 1), d = val(i, j - 1);
      const gx = a === a && b === b ? (a - b) / 2 : a === a ? Math.min(0, a - p0) : b === b ? Math.max(0, p0 - b) : 0;
      const gy = u === u && d === d ? (u - d) / 2 : u === u ? Math.min(0, u - p0) : d === d ? Math.max(0, p0 - d) : 0;
      const n = Math.hypot(gx, gy); if (n > 1e-9) { DXF[c] = -gx / n; DYF[c] = -gy / n; }
    }
    // хананы ойрын жагсаалт (1 м нүд), хүчний тооцоонд
    const HY = L.HY, WO = new Int32Array(HX * HY + 1), tmp = [];
    for (let cy = 0; cy < HY; cy++) for (let cx = 0; cx < HX; cx++) { WO[cy * HX + cx] = tmp.length; L.W.forEach((w, k) => { const dx = Math.max(w[0] - (cx + 1), 0, cx - w[2]), dy = Math.max(w[1] - (cy + 1), 0, cy - w[3]); if (dx * dx + dy * dy <= 1.21) tmp.push(k); }); }
    WO[HX * HY] = tmp.length; L.WO = WO; L.WI = Int32Array.from(tmp); L.WR = Float64Array.from(L.W.flat());
    // өрөөний хаалганаас гарц хүртэлх зай, хамгийн их хүрэх зай
    for (const r of L.R) { const c = openNear(L, r.door, r.dOut); r.gd = isFinite(GD[c]) ? GD[c] : 0; r.ex = LAB[c] >= 0 ? LAB[c] : 1; }
    let Lm = 0, at = [0, 0];
    for (const r of L.R) { if (!r.cls && !r.wc) continue; for (let j = Math.floor(r.iy0 / HG); j < Math.ceil(r.iy1 / HG); j++) for (let i = Math.floor(r.ix0 / HG); i < Math.ceil(r.ix1 / HG); i++) { const c = j * NX + i; if (OPEN[c] && isFinite(GD[c]) && GD[c] > Lm) { Lm = GD[c]; at = [(i + 0.5) * HG, (j + 0.5) * HG]; } } }
    L.Lmax = Lm; L.LmaxAt = at;
    // нягтралын торын нээлттэй талбай (SAT)
    const NYD = L.NYD, W1 = NXD + 1; SATA.fill(0);
    for (let j = 0; j < NYD; j++) { let row = 0; for (let i = 0; i < NXD; i++) { let o = 0; for (let q = 0; q < 4; q++) { const ii = 2 * i + (q & 1), jj = 2 * j + (q >> 1); if (ii < NX && jj < NY && OPEN[jj * NX + ii]) o++; } row += o * 0.0625; SATA[(j + 1) * W1 + i + 1] = SATA[j * W1 + i + 1] + row; } }
  }

  /* ---- 3D: макетын суурь, шал (канвас), хана, тэмдэг ---- */
  const PX = 24, [fcv, fc] = canvas(LX * PX, Math.ceil(DMAX * PX)), ftex = ctex(X, fcv), [bcv, bc] = canvas(fcv.width, fcv.height);
  X.tag(X.add(X.rbox(LX * S + 0.5, BY, DMAX * S + 0.5, 0.05, "#a8875f", { r: 0.75 }), 0, 0, 0), "Давхрын макет М 1:40 — хана 1.2 м өндөрт зүсэгдсэн");
  const floor = flat(X, 1, 1, own(X, "#ffffff", { map: ftex, r: 0.92 })); floor.position.y = BY + 0.003; floor.receiveShadow = true; X.g.add(floor);
  X.tag(floor, "Сургуулийн 2-р давхар: 11 анги, коридор, шатны хонгил (Ш-1…Ш-3)");
  const lay = new T.Group(); X.g.add(lay);
  const MWALL = own(X, "#f3efe7", { r: 0.85 }), MCAP = own(X, "#3f4652", { r: 0.7 }), MRED = own(X, "#dc2626", { r: 0.5 }), MSTEP = own(X, "#d5dbe2", { r: 0.8 }), MFIRE = basic(X, { c: "#ff7a1a", op: 0.85 }), MSMOKE = own(X, "#6b7280", { op: 0.45, r: 1 });
  const wx = (x) => (x - LX / 2) * S, wz = (y) => (st.L.D / 2 - y) * S;
  // хүмүүс: нэг InstancedMesh (макетын «хүн» дүрс), өнгө — нягтрал/төлөвөөр
  const pawn = new T.LatheGeometry([[0, 0], [0.82, 0], [0.86, 0.04], [0.78, 0.3], [0.92, 0.58], [0.82, 0.66], [0.36, 0.72], [0.3, 0.76], [0.42, 0.8], [0.46, 0.88], [0.4, 0.96], [0.22, 1.0], [0, 1.0]].map(([r, h]) => new T.Vector2(r, h)), 10);
  const agents = new T.InstancedMesh(pawn, new T.MeshStandardMaterial({ color: X.col("#ffffff"), roughness: 0.55 }), NMAX);
  agents.frustumCulled = false; agents.instanceMatrix.setUsage(T.DynamicDrawUsage); for (let i = 0; i < NMAX; i++) agents.setColorAt(i, CWAIT); X.g.add(agents);
  X.tag(agents, "Сурагч (агент): r = 0.22–0.27 м, v₀ ± 15 %; өнгө — орчны нягтрал (Fruin LOS)");
  const M4 = new T.Matrix4();
  // дэлгэц (хугацаа, гарсан хүн)
  X.add(X.cyl(0.035, 0.035, 1.1, "#6b7280", { m: 0.6, seg: 10 }), -1.05, 0, -3.1); X.add(X.cyl(0.035, 0.035, 1.1, "#6b7280", { m: 0.6, seg: 10 }), 1.05, 0, -3.1);
  X.add(X.rbox(2.62, 0.74, 0.08, 0.03, "#1f2937", { r: 0.4 }), 0, 1.05, -3.14);
  const scr = X.screen(2.46, 0.6, { px: 560, bg: "#0b1220", fg: "#86efac" }); scr.mesh.position.set(0, 1.42, -3.095); X.g.add(scr.mesh);
  const lbE = [0, 1, 2].map(() => X.label("", [0, 0, 0]));

  function buildLay(L) {
    clearGroup(lay);
    const wg = [], cg = [], rg = [], sg = [];
    for (const w of L.W) { const cx = (w[0] + w[2]) / 2, cy = (w[1] + w[3]) / 2, ww = (w[2] - w[0]) * S, dd = (w[3] - w[1]) * S;
      if (L.closed.includes(w)) { rg.push(boxAt(T, ww, 2.05 * S * 0.55, dd, wx(cx), BY, wz(cy))); continue; }
      wg.push(boxAt(T, ww, WH * S, dd, wx(cx), BY, wz(cy))); cg.push(boxAt(T, ww + 0.002, 0.012, dd + 0.002, wx(cx), BY + WH * S, wz(cy))); }
    lay.add(shadow(new T.Mesh(mergeGeos(T, wg), MWALL))); lay.add(new T.Mesh(mergeGeos(T, cg), MCAP)); if (rg.length) lay.add(shadow(new T.Mesh(mergeGeos(T, rg), MRED)));
    // шатны дээш өгсөх марш (8 гишгүүр, R 150 / T 300 мм — 1.2 м-т зүсэгдэнэ)
    const flight = (x0, x1, y0, dir) => { for (let k = 0; k < 8; k++) { const ya = y0 + dir * k * 0.3, yb = ya + dir * 0.3; sg.push(boxAt(T, (x1 - x0) * S, (k + 1) * 0.15 * S, 0.3 * S, wx((x0 + x1) / 2), BY, wz((ya + yb) / 2))); } };
    if (L.EX[0].present) flight(0.8, 2.3, L.yc1 + 0.7, 1);
    flight(55.7, 57.2, L.yc1 + 0.7, 1);
    if (L.EX[2].present) flight(25.5, 26.9, L.yc0 - 1.4, -1);
    if (sg.length) lay.add(shadow(new T.Mesh(mergeGeos(T, sg), MSTEP)));
    // гарцын тэмдэг (ногоон), хаагдсан гарц (улаан, гал утаа)
    L.EX.forEach((e, k) => { if (!e.present) return;
      const t = X.text(e.open ? `ГАРЦ ${k + 1}` : "ХААЛТТАЙ", { w: 0.72, size: 60, color: "#ffffff", bg: e.open ? "#15803d" : "#b91c1c" }); t.material.userData.tmp = true;
      const sx = k === 2 ? e.x : e.x + (k === 0 ? -0.9 : 0.9), sy = k === 2 ? e.y - 0.9 : e.y; t.position.set(wx(sx), BY + WH * S + 0.2, wz(sy)); t.rotation.x = -0.42; lay.add(t); });
    if (L.blk) { for (const [x, y, s] of [[3.6, L.ecy - 0.5, 1], [2.6, L.ecy + 0.6, 0.8], [1.6, L.ecy - 0.2, 0.9]]) { const f = new T.Mesh(new T.ConeGeometry(0.07 * s, 0.26 * s, 10), MFIRE); f.position.set(wx(x), BY + 0.13 * s, wz(y)); lay.add(f);
      const sm = new T.Mesh(new T.SphereGeometry(0.16 * s, 10, 8), MSMOKE); sm.position.set(wx(x - 0.3), BY + 0.42 * s, wz(y + 0.2)); lay.add(sm); } }
    // шошго
    L.EX.forEach((e, k) => { const lb = lbE[k]; lb.show(e.present); if (!e.present) return; const p = k === 0 ? [2.6, L.ecy] : k === 1 ? [55.4, L.ecy] : [27, 3.2]; lb.pos[0] = wx(p[0]); lb.pos[1] = BY + 0.55; lb.pos[2] = wz(p[1]); });
    floor.scale.set(LX * S, L.D * S, 1); ftex.repeat.set(1, L.D / DMAX); ftex.needsUpdate = true;
  }

  /* ---- суудлын хуваарилалт, анхны төлөв ---- */
  function spawn(L) {
    const rnd = rng(st.seed * 7919 + 101), gs = () => { let u = 0; while (u < 1e-9) u = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * rnd()); };
    const N = clamp(Math.round(+X.p.N), 1, NMAX), tpre = +X.p.tpre, vm = +X.p.v, cls = L.R.filter((r) => r.cls), wc = L.R.find((r) => r.wc);
    const nWC = Math.min(4, Math.floor(N / 90)), base = Math.floor((N - nWC) / cls.length), rem = N - nWC - base * cls.length;
    L.R.forEach((r) => (r.n = 0)); cls.forEach((r, k) => (r.n = base + (k < rem ? 1 : 0))); if (wc) wc.n = nWC;
    let i = 0;
    L.R.forEach((r, ri) => { if (!r.n) return;
      const pts = []; for (let y = r.iy0 + 0.6; y <= r.iy1 - 0.6 + 1e-6; y += 0.8) for (let x = r.ix0 + 0.6; x <= r.ix1 - 0.6 + 1e-6; x += 0.8) pts.push([x, y]);
      for (let k = pts.length - 1; k > 0; k--) { const q = (rnd() * (k + 1)) | 0, t = pts[k]; pts[k] = pts[q]; pts[q] = t; }
      const troom = tpre * (0.5 + 0.5 * rnd());
      for (let k = 0; k < r.n && i < N; k++, i++) {
        const p = pts[k % pts.length], ex2 = k >= pts.length ? 0.38 : 0;
        px[i] = sx0[i] = p[0] + (rnd() - 0.5) * 0.14 + ex2; py[i] = sy0[i] = p[1] + (rnd() - 0.5) * 0.14 + ex2 * 0.5;
        vx[i] = vy[i] = 0; rad[i] = 0.22 + 0.05 * rnd(); ms[i] = 52 + (rad[i] - 0.22) * 500; v0[i] = clamp(vm * (1 + 0.15 * gs()), 0.5 * vm, 1.5 * vm);
        tp[i] = troom + 0.5 * tpre * rnd(); sta[i] = 0; rm[i] = ri; exi[i] = -1; tout[i] = 0;
        const c = openNear(L, px[i], py[i]); edx[i] = DXF[c]; edy[i] = DYF[c];
      }
    });
    st.N = i; st.rnd = rng(st.seed * 31 + 7);
  }
  // Гидравлик (SFPE) 2 шаттай дарааллын загвар: ангийн хаалга → шатны гарц; b — гарцын өргөнийг орлуулах (график)
  function hydro(L, b) {
    const n = st.N; if (!n) return { T: 0, T95: 0, curve: [[0, 0]] };
    const wE = b == null ? null : [Math.min(b, L.cw - 0.3), Math.min(b, L.cw - 0.3), Math.min(b, 3.4)];
    const ce = L.EX.map((e, k) => (e.open ? FSM * Math.max(0.3, (wE ? wE[k] : e.w) - 2 * BLY) : 0)), per = L.R.map(() => []), ea = L.EX.map(() => []);
    for (let i = 0; i < n; i++) { const r = L.R[rm[i]]; per[rm[i]].push([tp[i] + Math.hypot(sx0[i] - r.door, sy0[i] - r.dIn) / v0[i], i]); }
    per.forEach((arr, k) => { if (!arr.length) return; const r = L.R[k], cr = FSM * Math.max(0.3, r.w - 2 * BLY); arr.sort((p, q) => p[0] - q[0]); let last = -1e9;
      for (const [a, i] of arr) { last = Math.max(a, last + 1 / cr); ea[ce[r.ex] ? r.ex : 1].push(last + r.gd / v0[i]); } });
    const dep = []; ea.forEach((arr, e) => { if (!arr.length) return; arr.sort((p, q) => p - q); const ci = ce[e] || FSM * 0.6; let last = -1e9; for (const a of arr) { last = Math.max(a, last + 1 / ci); dep.push(last); } });
    dep.sort((p, q) => p - q);
    const Tt = dep[dep.length - 1], T95 = dep[Math.max(0, Math.ceil(0.95 * n) - 1)], curve = [[0, 0], [+dep[0].toFixed(1), 0]], stp = Math.max(1, Math.floor(n / 80));
    for (let k = 0; k < n; k += stp) curve.push([+dep[k].toFixed(1), k + 1]); curve.push([+Tt.toFixed(1), n]);
    return { T: Tt, T95, curve };
  }
  function resetRun() {
    const L = st.L; spawn(L);
    st.t = 0; st.acc = 0; st.out = 0; st.cross = [[], [], []]; st.curve = [[0, 0]]; st.lastPlot = 0; st.dmax = 0; st.dmaxAt = [0, 0]; st.flow = 0; st.qs = 0; st.qsFin = null; st.catchTo = 0; st.res = null;
    st.hyd = hydro(L); densUpd(); updInst(); scrUpd();
  }

  /* ---- нийгмийн хүчний алхам (хагас далд Эйлер) ---- */
  function sampleDir(x, y, i) {
    const NY = st.L.NY, gx = x / HG - 0.5, gy = y / HG - 0.5, i0 = Math.floor(gx), j0 = Math.floor(gy), ax = gx - i0, ay = gy - j0; let sx = 0, sy = 0;
    for (let q = 0; q < 4; q++) { const ii = i0 + (q & 1), jj = j0 + (q >> 1); if (ii < 0 || jj < 0 || ii >= NX || jj >= NY) continue; const c = jj * NX + ii, w = ((q & 1) ? ax : 1 - ax) * ((q >> 1) ? ay : 1 - ay); sx += w * DXF[c]; sy += w * DYF[c]; }
    const n = Math.hypot(sx, sy); if (n > 1e-4) { edx[i] = sx / n; edy[i] = sy / n; }
  }
  function step(dt) {
    const L = st.L, n = st.N, HY = L.HY, WO = L.WO, WI = L.WI, WR = L.WR, t = st.t, rnd = st.rnd, EX = L.EX;
    head.fill(-1, 0, HX * HY);
    for (let i = 0; i < n; i++) { if (sta[i] === 2) continue; const cx = clamp(px[i] | 0, 0, HX - 1), cy = clamp(py[i] | 0, 0, HY - 1), c = cy * HX + cx; nxt[i] = head[c]; head[c] = i; }
    for (let i = 0; i < n; i++) {
      if (sta[i] === 0 && t >= tp[i]) sta[i] = 1;
      if (sta[i] !== 1) continue;
      const x = px[i], y = py[i], r = rad[i], m = ms[i], vix = vx[i], viy = vy[i];
      sampleDir(x, y, i); const ex = edx[i], ey = edy[i];
      let Fx = m * (v0[i] * ex - vix) / TAU_, Fy = m * (v0[i] * ey - viy) / TAU_;
      const cx = x | 0, cy = y | 0;
      for (let gy = cy - 1; gy <= cy + 1; gy++) { if (gy < 0 || gy >= HY) continue;
        for (let gx = cx - 1; gx <= cx + 1; gx++) { if (gx < 0 || gx >= HX) continue;
          for (let j = head[gy * HX + gx]; j >= 0; j = nxt[j]) { if (j === i) continue;
            const dx = x - px[j], dy = y - py[j], d2 = dx * dx + dy * dy; if (d2 > 1.44 || d2 < 1e-12) continue;
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ov = r + rad[j] - d, wa = LAM + (1 - LAM) * 0.5 * (1 - (nx * ex + ny * ey));
            let f = A_ * Math.exp(ov / B_) * wa;
            if (ov > 0) { f += K_ * ov; const tx = -ny, ty = nx, dvt = (vx[j] - vix) * tx + (vy[j] - viy) * ty, fm = m * Math.abs(dvt) / (2 * dt); let ft = KAP * ov * dvt; if (ft > fm) ft = fm; else if (ft < -fm) ft = -fm; Fx += ft * tx; Fy += ft * ty; }
            Fx += f * nx; Fy += f * ny;
          } } }
      const wc = clamp(cy, 0, HY - 1) * HX + clamp(cx, 0, HX - 1);
      for (let k = WO[wc], ke = WO[wc + 1]; k < ke; k++) {
        const o = WI[k] * 4, x0 = WR[o], y0 = WR[o + 1], x1 = WR[o + 2], y1 = WR[o + 3], qx = x < x0 ? x0 : x > x1 ? x1 : x, qy = y < y0 ? y0 : y > y1 ? y1 : y;
        let nx = x - qx, ny = y - qy, d = Math.sqrt(nx * nx + ny * ny);
        if (d < 1e-6) { const l = x - x0, rr3 = x1 - x, b = y - y0, tt = y1 - y, mn = Math.min(l, rr3, b, tt); nx = mn === l ? -1 : mn === rr3 ? 1 : 0; ny = nx ? 0 : mn === b ? -1 : 1; d = -mn; }
        else { if (d > 1.0) continue; nx /= d; ny /= d; }
        const ov = r - d; let f = A_ * Math.exp(Math.min(ov, 0.6) / B_);
        if (ov > 0) { f += K_ * ov; const tx = -ny, ty = nx, vt = vix * tx + viy * ty, fm = m * Math.abs(vt) / (2 * dt); let ft = KAP * ov * vt; if (ft > fm) ft = fm; else if (ft < -fm) ft = -fm; Fx -= ft * tx; Fy -= ft * ty; }
        Fx += f * nx; Fy += f * ny;
      }
      Fx += (rnd() - 0.5) * 24; Fy += (rnd() - 0.5) * 24; // жижиг санамсаргүй хэлбэлзэл (тэгш хэмт гацалтыг задлана)
      fx_[i] = Fx; fy_[i] = Fy;
    }
    for (let i = 0; i < n; i++) {
      if (sta[i] !== 1) continue;
      const m = ms[i]; let ax = fx_[i] / m, ay = fy_[i] / m; const am = Math.hypot(ax, ay); if (am > 60) { ax *= 60 / am; ay *= 60 / am; }
      let nvx = vx[i] + ax * dt, nvy = vy[i] + ay * dt; const sp = Math.hypot(nvx, nvy), vmax = 1.4 * v0[i] + 0.2; if (sp > vmax) { nvx *= vmax / sp; nvy *= vmax / sp; }
      vx[i] = nvx; vy[i] = nvy; px[i] += nvx * dt; py[i] += nvy * dt;
      if (!(px[i] > 0.05 && px[i] < LX - 0.05 && py[i] > 0.05 && py[i] < L.D - 0.05)) { px[i] = clamp(isFinite(px[i]) ? px[i] : sx0[i], 0.5, LX - 0.5); py[i] = clamp(isFinite(py[i]) ? py[i] : sy0[i], 0.5, L.D - 0.5); vx[i] = vy[i] = 0; }
      for (let e = 0; e < 3; e++) if (EX[e].open && EX[e].out(px[i], py[i])) { sta[i] = 2; exi[i] = e; tout[i] = t + dt; st.out++; st.cross[e].push(t + dt); break; }
    }
  }

  /* ---- хэмжилт: нягтрал (1.5 × 1.5 м цонх), урсгал ---- */
  function densUpd() {
    const L = st.L, NYD = L.NYD, W1 = NXD + 1; CNT.fill(0, 0, NXD * NYD); let wait = 0;
    for (let i = 0; i < st.N; i++) { if (sta[i] === 0) wait++; if (sta[i] !== 1) continue; const a = clamp((px[i] / HD) | 0, 0, NXD - 1), b = clamp((py[i] / HD) | 0, 0, NYD - 1); CNT[b * NXD + a]++; }
    for (let j = 0; j < NYD; j++) { let row = 0; for (let i = 0; i < NXD; i++) { row += CNT[j * NXD + i]; SATC[(j + 1) * W1 + i + 1] = SATC[j * W1 + i + 1] + row; } }
    let mx = 0, mi = 0;
    for (let j = 0; j < NYD; j++) for (let i = 0; i < NXD; i++) {
      const i0 = Math.max(0, i - 1), i1 = Math.min(NXD, i + 2), j0 = Math.max(0, j - 1), j1 = Math.min(NYD, j + 2);
      const s = SATC[j1 * W1 + i1] - SATC[j0 * W1 + i1] - SATC[j1 * W1 + i0] + SATC[j0 * W1 + i0], a = SATA[j1 * W1 + i1] - SATA[j0 * W1 + i1] - SATA[j1 * W1 + i0] + SATA[j0 * W1 + i0];
      const d = s > 0 ? s / Math.max(0.75, a) : 0; DEN[j * NXD + i] = d; if (d > mx) { mx = d; mi = j * NXD + i; }
    }
    st.dNow = mx; st.nWait = wait; if (mx > st.dmax && st.ph !== "idle") { st.dmax = mx; st.dmaxAt = [((mi % NXD) + 0.5) * HD, (Math.floor(mi / NXD) + 0.5) * HD]; }
    for (let i = 0; i < st.N; i++) agents.setColorAt(i, sta[i] === 1 ? CLOS[losI(DEN[clamp((py[i] / HD) | 0, 0, NYD - 1) * NXD + clamp((px[i] / HD) | 0, 0, NXD - 1)])] : CWAIT);
    if (agents.instanceColor) agents.instanceColor.needsUpdate = true;
    // урсгал: сүүлийн 10 секунд
    let c10 = 0, be = 0; st.cross.forEach((arr, e) => { if (!L.EX[e].open) return; be += Math.max(0.3, L.EX[e].w - 2 * BLY); for (let k = arr.length - 1; k >= 0 && arr[k] > st.t - 10; k--) c10++; });
    const win = Math.min(10, Math.max(1, st.t)); st.flow = c10 / win; st.qs = be ? st.flow / be : 0;
  }
  function updInst() {
    const n = st.N, hz = st.L.D / 2; agents.count = n;
    for (let i = 0; i < n; i++) { if (sta[i] === 2) { M4.makeScale(1e-4, 1e-4, 1e-4); M4.setPosition(0, -1, 0); } else { const s = rad[i] * S; M4.makeScale(s, 1.55 * S, s); M4.setPosition((px[i] - LX / 2) * S, BY + 0.004, (hz - py[i]) * S); } agents.setMatrixAt(i, M4); }
    agents.instanceMatrix.needsUpdate = true;
  }
  const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  function scrUpd() {
    const ph = st.ph === "run" ? (st.sweep ? `ЦУВРАЛ ${st.sweep.k + 1}/${st.sweep.list.length}` : "НҮҮЛГЭЛТ") : st.ph === "pause" ? "ТҮР ЗОГССОН" : st.ph === "done" ? "ДУУССАН" : "БЭЛЭН";
    scr.set([`${ph}  ${mmss(st.t)}`, `Гарсан ${st.out}/${st.N} · ${fx(st.flow, 1)} хүн/с`]);
  }
  function labUpd() {
    const L = st.L; L.EX.forEach((e, k) => { if (!e.present) return; const n = st.cross[k].length;
      lbE[k].set(e.open ? `Ш-${k + 1}: ${n} хүн · b ${fx(e.w, 1)} м` : `Ш-${k + 1}: хаалттай (гал)`); });
  }

  /* ---- шалны зураг ---- */
  function drawBase() {
    const L = st.L, c = bc, H = bcv.height, W = bcv.width, lim = limits();
    const R = (x0, y0, x1, y1, col) => { c.fillStyle = col; c.fillRect(x0 * PX, H - y1 * PX, (x1 - x0) * PX, (y1 - y0) * PX); };
    const P = (x, y) => [x * PX, H - y * PX];
    c.fillStyle = "#b9c0c8"; c.fillRect(0, 0, W, H); R(0, 0, LX, L.D, "#d9dee4");
    for (const r of L.R) R(r.x0, r.y0, r.x1, r.y1, r.wc ? "#d4e4ec" : r.stc ? (L.EX[2].present ? "#c5d0dc" : "#d8d2c6") : "#ecdcc0");
    R(XA, L.yc0, XB, L.yc1, "#e6e9ee"); R(0, 0, XA, L.D, "#c5d0dc"); R(XB, 0, LX, L.D, "#c5d0dc");
    c.strokeStyle = "rgba(146,110,60,.18)"; c.lineWidth = 1; c.beginPath(); for (const r of L.R) if (r.cls) for (let y = r.iy0 + 0.5; y < r.iy1; y += 0.5) { const [a, b] = P(r.ix0, y), [a2] = P(r.ix1, y); c.moveTo(a, b); c.lineTo(a2, b); } c.stroke();
    if (X.p.map === "dist") {
      for (let j = 0; j < L.NY; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; if (!OPEN[k] || !isFinite(GD[k])) continue; c.fillStyle = DIST[Math.min(80, Math.round(GD[k] / lim.L * 61))]; c.fillRect(i * HG * PX, H - (j + 1) * HG * PX, HG * PX + 0.5, HG * PX + 0.5); }
      c.fillStyle = "rgba(15,23,42,.75)"; const band = (v) => (isFinite(v) ? Math.floor(v / 10) : -1);
      for (let j = 0; j < L.NY - 1; j++) for (let i = 0; i < NX - 1; i++) { const k = j * NX + i; if (!OPEN[k]) continue; const b0 = band(GD[k]);
        if (OPEN[k + 1] && band(GD[k + 1]) !== b0) c.fillRect((i + 1) * HG * PX - 1, H - (j + 1) * HG * PX, 2, HG * PX);
        if (OPEN[k + NX] && band(GD[k + NX]) !== b0) c.fillRect(i * HG * PX, H - (j + 1) * HG * PX - 1, HG * PX, 2); }
      for (let x = XA + 0.5; x < XB; x += 0.25) { const g = GD[cellAt(L, x, L.ecy)], g2 = GD[cellAt(L, x + 0.25, L.ecy)]; if (isFinite(g) && isFinite(g2) && Math.floor(g / 10) !== Math.floor(g2 / 10)) { const [a, b] = P(x + 0.12, L.ecy); txt(c, `${Math.max(Math.floor(g / 10), Math.floor(g2 / 10)) * 10} м`, a, b, { f: F(17, 800), a: "center", c: "#0f172a", halo: "rgba(255,255,255,.85)" }); } }
    }
    // шатны гишгүүр
    const treads = (x0, x1, y0, y1, n) => { c.strokeStyle = "#64748b"; c.lineWidth = 1.5; c.strokeRect(x0 * PX, H - Math.max(y0, y1) * PX, (x1 - x0) * PX, Math.abs(y1 - y0) * PX); c.beginPath(); for (let k = 1; k < n; k++) { const y = y0 + (y1 - y0) * k / n; c.moveTo(x0 * PX, H - y * PX); c.lineTo(x1 * PX, H - y * PX); } c.stroke(); };
    const core = (xu, xd, y0, dir, lab) => { treads(xu[0], xu[1], y0, y0 + dir * 2.4, 8); treads(xd[0], xd[1], y0, y0 + dir * 2.4, 8); const [a, b] = P((xd[0] + xd[1]) / 2, y0 + dir * 1.2);
      txt(c, "доош", a, b, { f: F(15, 800), a: "center", c: "#166534", halo: "#e2e8f0" }); const [a2, b2] = P((xu[0] + xu[1]) / 2, y0 + dir * 2.8); txt(c, lab, a2, b2, { f: F(16, 800), a: "center", c: "#334155" }); };
    if (L.EX[0].present) core([0.8, 2.3], [2.7, 4.2], L.yc1 + 0.7, 1, "Ш-1");
    core([55.7, 57.2], [53.8, 55.3], L.yc1 + 0.7, 1, "Ш-2");
    if (L.EX[2].present) core([25.5, 26.9], [27.1, 28.5], L.yc0 - 1.4, -1, "Ш-3");
    // хана (зүсэгдсэн), хаалганы нээгдэх нум
    for (const w of L.W) R(w[0], w[1], w[2], w[3], L.closed.includes(w) ? "#dc2626" : "#2b3340");
    c.strokeStyle = "#475569"; c.lineWidth = 1.4;
    for (const r of L.R) { if (r.stc && !L.EX[2].present) continue; const yW = r.side > 0 ? L.yc1 + TI / 2 : L.yc0 - TI / 2, out = r.side > 0 ? 1 : -1, hx = r.door - r.w / 2, [a, b] = P(hx, yW);
      c.beginPath(); c.moveTo(a, b); c.lineTo(a, b - out * r.w * PX); c.stroke(); c.beginPath(); c.arc(a, b, r.w * PX, out > 0 ? -Math.PI / 2 : 0, out > 0 ? 0 : Math.PI / 2); c.stroke(); }
    for (const k of [0, 1]) { const e = L.EX[k]; if (!e.present) continue; const dir = k === 0 ? -1 : 1, xw = e.x + dir * TI / 2, [a, b] = P(xw, e.y - e.w / 2); c.beginPath(); c.moveTo(a, b); c.lineTo(a + dir * e.w * PX, b); c.stroke(); c.beginPath(); c.arc(a, b, e.w * PX, dir > 0 ? -Math.PI / 2 : Math.PI, dir > 0 ? 0 : -Math.PI / 2); c.stroke(); }
    // өрөөний нэр, хүний тоо
    for (const r of L.R) { if (r.stc && L.EX[2].present) continue; const [a, b] = P((r.x0 + r.x1) / 2, (r.iy0 + r.iy1) / 2 + (r.side > 0 ? 0.4 : -0.2));
      txt(c, r.cls ? `Анги ${r.nm}` : r.nm, a, b - 12, { f: F(r.cls ? 25 : 20, 800), a: "center", c: r.cls ? "#7c2d12" : "#334155" }); if (r.n) txt(c, `${r.n} хүн`, a, b + 16, { f: F(19, 700), a: "center", c: "#475569" }); }
    // нүүлгэлтийн чиглэлийн сум (коридорт)
    c.fillStyle = "#16a34a";
    for (let x = XA + 1.5; x < XB - 1; x += 2.5) { const k = openNear(L, x, L.ecy), dx = DXF[k], dy = DYF[k]; if (!dx && !dy) continue; const [a, b] = P(x, L.ecy + (L.cw > 2.9 ? 0.55 : 0.4)), ang = Math.atan2(-dy, dx);
      c.save(); c.translate(a, b); c.rotate(ang); c.beginPath(); c.moveTo(11, 0); c.lineTo(-7, -8); c.lineTo(-3, 0); c.lineTo(-7, 8); c.closePath(); c.fill(); c.restore(); }
    { const [a, b] = P(XA + 0.6, L.yc0 + 0.42); txt(c, `КОРИДОР · b = ${fx(L.cw, 1)} м`, a, b, { f: F(16, 800), c: "#475569" }); }
    // хамгийн алслагдсан цэг
    { const [a, b] = P(L.LmaxAt[0], L.LmaxAt[1]); c.strokeStyle = "#b91c1c"; c.lineWidth = 3; c.beginPath(); c.moveTo(a - 8, b - 8); c.lineTo(a + 8, b + 8); c.moveTo(a + 8, b - 8); c.lineTo(a - 8, b + 8); c.stroke();
      txt(c, `L max ${fx(L.Lmax, 1)} м`, a + (L.LmaxAt[0] > LX / 2 ? -12 : 12), b - 14, { f: F(16, 800), a: L.LmaxAt[0] > LX / 2 ? "right" : "left", c: "#b91c1c", halo: "rgba(255,255,255,.85)" }); }
    // хойд зүг, масштаб
    { const [a, b] = P(LX - 2.6, 1.6); c.fillStyle = "#0f172a"; c.beginPath(); c.moveTo(a, b - 22); c.lineTo(a + 9, b + 8); c.lineTo(a, b + 3); c.lineTo(a - 9, b + 8); c.closePath(); c.fill(); txt(c, "Х", a, b + 20, { f: F(15, 800), a: "center" });
      const [s0, s1] = P(0.8, 1.0); for (let k = 0; k < 2; k++) { c.fillStyle = k ? "#f8fafc" : "#0f172a"; c.fillRect(s0 + k * 2 * PX, s1, 2 * PX, 6); } c.strokeStyle = "#0f172a"; c.lineWidth = 1; c.strokeRect(s0, s1, 4 * PX, 6); txt(c, "0     4 м", s0, s1 - 9, { f: F(13, 700) }); }
  }
  function drawFloor() {
    fc.drawImage(bcv, 0, 0);
    if (X.p.map === "dens" && st.ph !== "idle") { const H = fcv.height, L = st.L; for (let j = 0; j < L.NYD; j++) for (let i = 0; i < NXD; i++) { const d = DEN[j * NXD + i]; if (d < 0.43) continue; fc.fillStyle = DCOL[losI(d)]; fc.fillRect(i * HD * PX, H - (j + 1) * HD * PX, HD * PX + 0.5, HD * PX + 0.5); } }
    ftex.needsUpdate = true;
  }

  /* ---- норм, график, дүгнэлт ---- */
  function limits() { const sp = !!X.p.sprk; return { L: sp ? 76 : 61, de: sp ? 15.2 : 6.1, mm: sp ? 3.8 : 5.1 }; }
  function checks() {
    const L = st.L, lim = limits(), nOpen = L.EX.filter((e) => e.open).length, bSum = L.EX.reduce((a, e) => a + (e.open ? e.w : 0), 0), need = st.N * lim.mm / 1000, rmax = Math.max(0, ...L.R.map((r) => r.n || 0));
    return [["Шатны гарцын тоо", "≥ 2 (давхарт 1–500 хүн)", String(nOpen), nOpen >= 2], ["Хүрэх зай (хамгийн алс цэгээс)", `≤ ${lim.L} м`, `${fx(L.Lmax, 1)} м`, L.Lmax <= lim.L],
      ["Мухар коридор", `≤ ${lim.de} м`, `${fx(L.dead, 1)} м`, L.dead <= lim.de], ["Гарцын нийт цэвэр өргөн", `≥ ${lim.mm} мм/хүн = ${fx(need, 2)} м`, `${fx(bSum, 2)} м`, bSum >= need - 1e-9],
      ["Коридорын өргөн", "≥ 1.83 м (≥ 100 хүн)", `${fx(L.cw, 1)} м`, L.cw >= 1.83], ["Анги нэг хаалгатай", "≤ 49 хүн/өрөө", `${rmax} хүн`, rmax <= 49]];
  }
  function checksUI() {
    const rows = checks().map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td><td>${r[3] ? "✓" : "✗"}</td></tr>`).join("");
    const chips = LOS.map((l, k) => `<span style="display:inline-block;padding:1px 6px;margin:2px 3px 0 0;border-radius:4px;background:${l[2]};color:#fff;font-weight:700">${l[1]} ${k < 5 ? "≤ " + l[0] : "> 2.17"}</span>`).join("");
    X.ui(`<section class="lab-tblsec"><h4>Нормын шалгалт (IBC 2018, E — боловсролын барилга${X.p.sprk ? ", шүршигчтэй" : ""})</h4><div class="lab-tbl"><table><thead><tr><th>Шалгуур</th><th>Шаардлага</th><th>Төсөл</th><th></th></tr></thead><tbody>${rows}</tbody></table></div><p class="lab-muted">Нягтрал, хүн/м² (Fruin LOS): ${chips}<br>Саарал — бэлтгэж буй (хөдлөөгүй) сурагч.</p></section>`);
  }
  function chartMode() {
    const L = st.L, nOpen = L.EX.filter((e) => e.open).length;
    if (X.p.cv === "width") {
      X.chartCfg({ x: "Гарцын хаалганы цэвэр өргөн b, м", y: "Нүүлгэлтийн хугацаа T, с", type: "both", xr: [0.8, 2.5], yr: null, lines: [], series: [{ n: "Сим · 1 гарц", c: "#7c3aed" }, { n: "Сим · 2 гарц", c: "#2563eb" }, { n: "Сим · 3 гарц", c: "#16a34a" }, { n: `Гидравлик · ${nOpen} гарц`, c: "#dc2626" }] });
      for (let k = 1; k <= 3; k++) X.plotSet(k - 1, st.runs.filter((r) => r.ne === k && r.N === st.N).map((r) => [r.we, +r.T.toFixed(1)]).sort((p, q) => p[0] - q[0]));
      X.plotSet(3, [0.9, 1.2, 1.5, 1.8, 2.1, 2.4].map((b) => [b, +hydro(L, b).T.toFixed(1)]));
    } else {
      X.chartCfg({ x: "Хугацаа t, с", y: "Гарсан хүний тоо", type: "line", xr: null, yr: [0, Math.max(10, st.N) * 1.06], lines: [{ y: st.N, n: `N = ${st.N}`, c: "#0f172a" }], series: [{ n: "Симуляц (нийгмийн хүч)", c: "#2563eb" }, { n: "Гидравлик (SFPE дараалал)", c: "#dc2626" }, { n: "Өмнөх туршилт", c: "#94a3b8" }] });
      X.plotSet(0, st.curve); X.plotSet(1, st.hyd.curve); if (st.prev) X.plotSet(2, st.prev);
    }
  }
  function zoneName(x, y) {
    const L = st.L; for (const [k, e] of L.EX.entries()) if (e.open && Math.hypot(x - e.x, y - e.y) < 3.2) return `${e.n}-ын өмнө`;
    if (y >= L.yc0 && y <= L.yc1) return "коридорт"; const r = L.R.find((q) => x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1); return r ? (r.cls ? `${r.nm} ангийн хаалганы орчимд` : `${r.nm} орчимд`) : "—";
  }
  function finish(stuck) {
    const L = st.L; st.ph = "done"; X.act("go", { on: false, n: "Дахин эхлүүлэх" });
    const outs = []; for (let i = 0; i < st.N; i++) if (sta[i] === 2) outs.push(tout[i]); outs.sort((a, b) => a - b);
    const Tn = outs.length ? outs[outs.length - 1] : st.t, k95 = Math.ceil(0.95 * st.N) - 1, T95 = outs.length > k95 ? outs[Math.max(0, k95)] : NaN;
    let qn = 0, qw = 0; L.EX.forEach((e, k) => { const a = st.cross[k], n = a.length; if (!e.open || n < 10) return; const i0 = Math.floor(0.1 * n), i1 = Math.floor(0.9 * n) - 1; if (a[i1] - a[i0] < 1e-6) return; const q = (i1 - i0) / (a[i1] - a[i0]) / Math.max(0.3, e.w - 2 * BLY); qn += q * n; qw += n; });
    st.qsFin = qw ? qn / qw : NaN; st.curve.push([+st.t.toFixed(1), st.out]); if (X.p.cv === "curve") X.plot(0, +st.t.toFixed(1), st.out);
    const nOpen = L.EX.filter((e) => e.open).length;
    st.res = { T: Tn, T95, stuck: !!stuck, n: st.out };
    X.row([String(st.N), `${nOpen} × ${fx(L.EX[1].w, 1)}`, fx(L.cw, 1), String(+X.p.tpre), fx(+X.p.v, 2), fx(Tn, 1), isFinite(T95) ? fx(T95, 1) : "—", fx(st.hyd.T, 1), isFinite(st.qsFin) ? fx(st.qsFin, 2) : "—", fx(st.dmax, 2), fx(L.Lmax, 1)]);
    st.runs.push({ ne: nOpen, we: +L.EX[1].w.toFixed(2), T: Tn, Th: st.hyd.T, N: st.N });
    X.step(3); X.step(4);
    const distinct = new Set(st.runs.map((r) => r.ne + ":" + r.we)).size; if (distinct >= 3) X.step(5);
    conclude(); updInst(); scrUpd(); labUpd(); densUpd(); drawFloor();
    if (st.sweep) { const sw = st.sweep; sw.k++;
      if (sw.k < sw.list.length) { X.setParam("we", sw.list[sw.k]); rebuildAll(); st.ph = "run"; X.act("go", { on: true, n: "Түр зогсоох" }); }
      else { st.sweep = null; X.act("sweep", { on: false }); X.setParam("cv", "width"); chartMode(); conclude(true); } }
    else if (X.p.cv === "width") chartMode();
  }
  function conclude(sweepDone) {
    const L = st.L, r = st.res, lim = limits(); if (!r) return;
    const ck = checks(), bad = ck.filter((c) => !c[3]), dev = st.hyd.T > 0 ? (r.T - st.hyd.T) / st.hyd.T * 100 : 0, li = losI(st.dmax);
    let s = r.stuck ? `⚠ ${TMAX} с-д ${r.n}/${st.N} хүн л гарсан — гацаа үүссэн. ` : `Нүүлгэлт дууслаа: <b>T = ${fx(r.T, 0)} с</b>${isFinite(r.T95) ? ` (95 % — ${fx(r.T95, 0)} с)` : ""}; гидравлик (SFPE дараалал) тооцоо ${fx(st.hyd.T, 0)} с — зөрүү ${dev >= 0 ? "+" : "−"}${fx(Math.abs(dev), 0)} %. `;
    if (isFinite(st.qsFin)) s += `Гарцын дундаж тусгай урсгал <b>${fx(st.qsFin, 2)} хүн/(м·с)</b> (үр ашигт өргөнөөр; SFPE дээд утга 1.3). `;
    s += `Хамгийн их нягтрал ${fx(st.dmax, 2)} хүн/м² (LOS ${LOS[li][1]}) — ${zoneName(st.dmaxAt[0], st.dmaxAt[1])}. Хүрэх зай ${fx(L.Lmax, 1)} м ${L.Lmax <= lim.L ? "✓" : "✗"}, мухар коридор ${fx(L.dead, 1)} м ${L.dead <= lim.de ? "✓" : "✗"}. `;
    s += bad.length ? `<b>Нормын зөрчил:</b> ${bad.map((c) => `${c[0]} (${c[2]}; шаардлага ${c[1]})`).join("; ")}.` : "Нормын бүх шалгуур хангагдсан ✓.";
    if (sweepDone) { const pts = st.runs.filter((q) => q.N === st.N && q.ne === L.EX.filter((e) => e.open).length).sort((a, b) => a.we - b.we); if (pts.length >= 2) { const a = pts[0], b = pts[pts.length - 1]; s += ` Цуврал: b = ${fx(a.we, 1)} → ${fx(b.we, 1)} м болоход T ${fx(a.T, 0)} → ${fx(b.T, 0)} с (${fx((1 - b.T / a.T) * 100, 0)} % буурав) — нарийн гарцад дараалал давамгайлж T ≈ N/(n·F<sub>s</sub>·b<sub>e</sub>), өргөн гарцад алхах зай ба бэлтгэлийн хугацаа хязгаарлана.`; } }
    X.result(s);
  }
  function rebuildAll() { st.L = layout(); nav(st.L); buildLay(st.L); resetRun(); drawBase(); drawFloor(); checksUI(); chartMode(); labUpd(); st.ph = "idle"; X.act("go", { on: false, n: "Нүүлгэлт эхлүүлэх" }); scrUpd(); }
  function startRun() {
    if (st.ph === "done") { st.prev = st.curve.slice(); resetRun(); chartMode(); }
    st.ph = "run"; X.act("go", { on: true, n: "Түр зогсоох" }); X.step(2); scrUpd();
  }

  const inst = {
    title: "Нүүлгэн шилжүүлэлт: сургуулийн давхрын олны хөдөлгөөний загвар",
    goal: "Сургуулийн 2-р давхраас (11 анги, коридор, 1–3 шатны хонгил) сурагчдыг нүүлгэх үйл явцыг <b>нийгмийн хүчний загвар</b>аар (Helbing, агент бүрийн хөдөлгөөний тэгшитгэл) загварчилж <b>нүүлгэлтийн хугацаа, гарцын урсгал хүн/(м·с), нягтралын халуун цэг (LOS), хүрэх зай</b>-г тооцоолох; гарцын тоо, өргөн, коридорын өргөн, хөдлөхийн өмнөх хугацааны нөлөөг SFPE гидравлик (дарааллын) аргатай харьцуулж, нормоор шалгах.",
    kit: ["Давхрын макет М 1:40 (58 × 17.4–19 м, 11 анги, 3 шатны хонгил)", "Агент: биеийн радиус 0.22–0.27 м, жин 52–77 кг, хурд v₀ ± 15 %", "Навигацийн талбар — гарц хүртэлх геодезийн зай (Дейкстра, 0.25 м тор)", "Нягтрал хэмжигч: 1.5 × 1.5 м цонх, Fruin LOS A–F", "Гарцын тоолуур, секундомер, нормын шалгах хуудас"],
    theory: "<p><b>Нийгмийн хүчний загвар</b> (Helbing, Farkas, Vicsek, 2000): m<sub>i</sub>·dv<sub>i</sub>/dt = m<sub>i</sub>(v<sub>0i</sub>e<sub>i</sub> − v<sub>i</sub>)/τ + Σ<sub>j</sub>f<sub>ij</sub> + Σ<sub>W</sub>f<sub>iW</sub>; f<sub>ij</sub> = [A·e<sup>(r<sub>ij</sub>−d<sub>ij</sub>)/B</sup> + k·g(r<sub>ij</sub>−d<sub>ij</sub>)]·n<sub>ij</sub> + κ·g(r<sub>ij</sub>−d<sub>ij</sub>)·Δv<sup>t</sup><sub>ji</sub>·t<sub>ij</sub>; A = 2000 Н, B = 0.08 м, k = 1.2·10⁵ кг/с², κ = 2.4·10⁵ кг/(м·с), τ = 0.5 с (g(x) = x, x > 0 үед — шүргэлцэх). Хүсэх чиглэл e<sub>i</sub> — хамгийн ойрын нээлттэй гарц хүртэлх зайн талбарын (ханаас зай барих торгуультай) градиент. Интеграл — хагас далд Эйлер, Δt = 0.01 с.</p>" +
      "<p><b>Гидравлик (SFPE) арга</b>: хаалганы үр ашигт өргөн b<sub>e</sub> = b − 2·0.15 м; тусгай урсгал F<sub>s</sub> = S·D, S = 1.40 − 0.372·D м/с → дээд утга F<sub>s,max</sub> ≈ 1.3 хүн/(м·с) (D ≈ 1.9 хүн/м²). Нэвтрэх чадвар F<sub>c</sub> = F<sub>s</sub>·b<sub>e</sub>. Хүн бүр t<sub>i</sub> = t<sub>өмнөх,i</sub> + L<sub>i</sub>/v<sub>i</sub>-д хаалганд ирж, ангийн хаалга → шатны гарц гэсэн 2 шатны дараалалд орно. T = t<sub>өмнөх</sub> + t<sub>явах</sub> + t<sub>дараалал</sub> (RSET).</p>" +
      "<p><b>Нягтрал, LOS</b> (Fruin): A ≤ 0.31, B ≤ 0.43, C ≤ 0.72, D ≤ 1.08, E ≤ 2.17, F > 2.17 хүн/м². <b>Нормын шалгалт</b> (IBC 2018, E ангилал — жишээ): шатны гарц ≥ 2 (давхарт 1–500 хүн); хүрэх зай ≤ 61 м (шүршигчтэй 76 м); мухар коридор ≤ 6.1 м (шүршигчтэй 15.2 м); гарцын нийт өргөн ≥ 5.1 мм/хүн (шүршигч ба дохиололтой 3.8 мм/хүн); коридор ≥ 1.83 м; нэг хаалгатай өрөө ≤ 49 хүн. Монголын БНбД 21-01-02 «Барилга байгууламжийн галын аюулгүй байдал» ижил зарчимтай (гарц ≥ 2, хаалга нүүлгэлтийн чиглэлд нээгдэнэ).</p>",
    safety: "Бодит нүүлгэлтийн сургуулилтыг жилд 2-оос доошгүй удаа, урьдчилан төлөвлөж хийнэ; багш ангиа тоолж гаргаад цуглах цэгт дахин тоолно. Шатанд гүйх, түлхэлцэхийг хориглоно. Гарцын хаалга нүүлгэлтийн чиглэлд нээгддэг, түгжээгүй, коридор, шатны хонгилд эд зүйл овоолоогүй байх ёстой. Утаатай үед доош бөхийж, ханаа дагаж хамгийн ойрын аюулгүй гарц руу явна.",
    steps: ["Давхрын ачааллыг тохируулах: хүний тоо, хөдлөхийн өмнөх хугацаа, алхах хурд", "Гарцын тоо, өргөн, коридорын өргөнийг сонгож хүрэх зай, мухар коридорыг шалгах («Хүрэх зай» зураглал)", "«Нүүлгэлт эхлүүлэх» — урсгал, нягтралын халуун цэгийг (LOS) ажиглах", "Гарц бүрийн тусгай урсгалыг хэмжиж (хүн/(м·с)) SFPE-ийн 1.3-тай харьцуулах", "Симуляцийн хугацааг гидравлик (дарааллын) тооцоотой харьцуулах — мөр автоматаар бүртгэгдэнэ", "Гарцын өргөн/тоог өөрчилж (эсвэл «Өргөнөөр цуврал») T – b хамаарлыг гаргаж дүгнэх (≥ 3 хувилбар)"],
    params: [
      { k: "N", n: "Хүний тоо (давхарт)", min: 40, max: NMAX, step: 10, v: 300 },
      { k: "tpre", n: "Хөдлөхийн өмнөх хугацаа (дундаж)", u: "с", min: 0, max: 180, step: 10, v: 60 },
      { k: "v", n: "Чөлөөт алхах хурд v₀", u: "м/с", min: 0.6, max: 1.6, step: 0.05, v: 1.25 },
      { k: "exits", n: "Шатны гарцын тоо", opts: [[1, "1 (зөвхөн Ш-2)"], [2, "2 (Ш-1, Ш-2)"], [3, "3 (+ төв Ш-3)"]], v: 2 },
      { k: "we", n: "Гарцын хаалганы цэвэр өргөн b", u: "м", min: 0.9, max: 2.4, step: 0.1, v: 1.2 },
      { k: "cw", n: "Коридорын өргөн", u: "м", min: 2.4, max: 4.0, step: 0.2, v: 3.0 },
      { k: "dr", n: "Ангийн хаалга", opts: [[0.9, "0.9 м"], [1.2, "1.2 м"]], v: 0.9 },
      { k: "blk", n: "Ш-1 гарц галд хаагдсан", bool: true, v: false },
      { k: "sprk", n: "Автомат шүршигчтэй (норм зөөлрөнө)", bool: true, v: false },
      { k: "map", n: "Шалны зураглал", opts: [["dens", "Нягтрал (Fruin LOS)"], ["dist", "Хүрэх зай, м"], ["none", "Энгийн план"]], v: "dens" },
      { k: "cv", n: "График", opts: [["curve", "Нүүлгэлтийн муруй N(t)"], ["width", "Хугацаа – гарцын өргөн"]], v: "curve" },
      { k: "spd", n: "Симуляцийн хурд", min: 1, max: 20, step: 1, v: 6, fmt: (v) => `×${v}` },
    ],
    actions: [{ k: "go", n: "Нүүлгэлт эхлүүлэх", icon: "play", pri: true }, { k: "seed", n: "Шинэ суудлын хуваарилалт", icon: "shuffle" }, { k: "sweep", n: "Өргөнөөр цуврал (0.9–2.4 м)", icon: "timer" }],
    chart: { x: "Хугацаа t, с", y: "Гарсан хүний тоо", type: "line", series: [{ n: "Симуляц (нийгмийн хүч)", c: "#2563eb" }, { n: "Гидравлик (SFPE дараалал)", c: "#dc2626" }, { n: "Өмнөх туршилт", c: "#94a3b8" }] },
    cols: ["N", "Гарц × b, м", "Коридор, м", "t өмнөх, с", "v₀, м/с", "T сим, с", "T₉₅, с", "T гидр., с", "Урсгал, хүн/(м·с)", "ρ max, хүн/м²", "L max, м"],
    view: { pos: [0, 13.4, 10.4], target: [0, 0.1, 0.3] },
    reset() { st.sweep = null; X.act("sweep", { on: false }); X.result(null); rebuildAll(); },
    onParam(k) {
      if (k === "spd") return;
      if (k === "map") { if (X.p.map === "dist") X.step(1); drawBase(); drawFloor(); return; }
      if (k === "cv") { chartMode(); return; }
      if (k === "sprk") { checksUI(); drawBase(); drawFloor(); X.step(1); if (st.res) conclude(); return; }
      if (st.sweep) { st.sweep = null; X.act("sweep", { on: false }); }
      X.step(["N", "tpre", "v"].includes(k) ? 0 : 1); st.dirty = true;
    },
    onAction(k) {
      if (k === "go") { if (st.ph === "run") { st.ph = "pause"; X.act("go", { on: false, n: "Үргэлжлүүлэх" }); scrUpd(); } else startRun(); }
      else if (k === "seed") { st.seed++; if (st.ph === "done") st.prev = st.curve.slice(); resetRun(); st.ph = "idle"; X.act("go", { on: false, n: "Нүүлгэлт эхлүүлэх" }); drawFloor(); chartMode(); scrUpd(); X.note(`Суудлын шинэ хуваарилалт (#${st.seed}) — хөдлөхийн өмнөх хугацаа, хурд санамсаргүйгээр шинэчлэгдэв`); }
      else if (k === "sweep") {
        if (st.sweep) { st.sweep = null; X.act("sweep", { on: false }); if (st.ph === "run") { st.ph = "pause"; X.act("go", { on: false, n: "Үргэлжлүүлэх" }); } return; }
        st.sweep = { list: [0.9, 1.2, 1.5, 1.8, 2.1, 2.4], k: 0 }; X.act("sweep", { on: true }); X.setParam("we", 0.9); rebuildAll(); st.ph = "run"; X.act("go", { on: true, n: "Түр зогсоох" }); X.step(2); X.step(5);
        X.note("Цуврал: b = 0.9 … 2.4 м, 6 туршилт ×20 хурдтай");
      }
    },
    tick(dt) {
      if (st.dirty) { st.dirty = false; rebuildAll(); }
      if (st.want) { const w = st.want; st.want = null;
        if (w.ph === "idle" && st.ph !== "idle") { resetRun(); st.ph = "idle"; drawFloor(); }
        else if (w.ph !== "idle" && st.ph === "idle") { st.ph = "run"; st.catchTo = w.t; st.wantPh = w.ph; }
        else if (w.ph === "pause" && st.ph === "run" && Math.abs(st.t - w.t) < 2) st.ph = "pause";
        else if (w.ph === "run" && st.ph === "pause") st.ph = "run";
        if (w.ph === "run" || w.ph === "done") st.catchTo = Math.max(st.catchTo, w.t); }
      if (st.ph !== "run") return;
      const spd = st.sweep ? 20 : +X.p.spd, behind = st.catchTo - st.t; st.acc = Math.min(0.6, st.acc + dt * spd);
      let n = Math.min(MAXS, Math.floor(st.acc / DT)); if (behind > 0.05) n = Math.max(n, Math.min(120, Math.ceil(behind / DT)));
      st.acc = Math.max(0, st.acc - n * DT);
      for (let s = 0; s < n && st.ph === "run"; s++) {
        step(DT); st.t += DT;
        if (st.t - st.lastPlot >= (st.t < 300 ? 1 : 3)) { st.lastPlot = st.t; const p = [+st.t.toFixed(1), st.out]; st.curve.push(p); if (X.p.cv === "curve") X.plot(0, p[0], p[1]); }
        if (st.out >= st.N) finish(false); else if (st.t >= TMAX) finish(true);
        if (st.wantPh === "pause" && st.t >= st.catchTo) { st.ph = "pause"; st.wantPh = null; }
      }
      if (st.ph === "run" || st.ph === "pause") { updInst(); if (gate(dt)) { densUpd(); drawFloor(); scrUpd(); labUpd(); } }
    },
    read() {
      const L = st.L; if (!L) return []; const lim = limits();
      return [["Хугацаа t", fx(st.t, 1), "с"], ["Гарсан", `${st.out} / ${st.N}`], ["Бэлтгэж буй", String(st.nWait), "хүн"], ["Урсгал (10 с)", fx(st.flow, 2), "хүн/с"],
        ["Тусгай урсгал", fx(st.ph === "done" && isFinite(st.qsFin) ? st.qsFin : st.qs, 2), "хүн/(м·с)"], ["Нягтрал max", `${fx(st.dmax, 2)} (LOS ${LOS[losI(st.dmax)][1]})`, "хүн/м²"],
        ["Хүрэх зай max", `${fx(L.Lmax, 1)} ${L.Lmax <= lim.L ? "✓" : "✗"} (≤ ${lim.L})`, "м"], ["Мухар коридор", `${fx(L.dead, 1)} ${L.dead <= lim.de ? "✓" : "✗"}`, "м"], ["Гидравлик T", fx(st.hyd.T, 0), "с"]];
    },
    busy: () => st.ph === "run",
    snap: () => ({ ph: st.ph, t: +st.t.toFixed(2), seed: st.seed }),
    load(s) { if (!s) return; if ((s.seed | 0) && s.seed !== st.seed) { st.seed = s.seed | 0; st.dirty = true; } st.want = { ph: s.ph || "idle", t: +s.t || 0 }; },
  };
  return inst;
};

L.sim("arch", (X, mode, sub) => (MODES[mode] || MODES.mass)(X, sub));
})();
