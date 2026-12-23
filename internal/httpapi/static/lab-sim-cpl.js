/* surgalt.mn — лабораторийн хөдөлгүүр «cpl»: полимер химийн лаборатори (салбар «chpoly»).
   chain — идеал гинжний 3D ороомог (чөлөөт холбоост ба тетраэдр өнцөгтэй чөлөөт эргэлттэй загвар), шугаман/салаалсан/сүлжээ бүтэц;
           200 ороомгийн статистикаар ⟨R²⟩ = C·n·l², Rg, ν илтгэгч; шаталсан, радикал, амьд полимержилтийн дээжийн Mn, Mw, Đ, массын тархалт.
   thpl  — термопластик: дулааны камерт гурван цэгийн нугалалтын модуль E(T) → Tg, Tm; халааж хэвэнд хэлбэржүүлэх ↔ хөргөж бэхжүүлэх ↔ дахин
           халаахад сэргэх мөчлөг; хайлмалын урсах индекс (MFI, экструзийн пластометр, зүсэлт жинлэх), дахин боловсруулах мөчлөгийн нөлөө.
   thset — эпокси (DGEBA) + амин хатууруулагч: стехиометр (phr = AHEW·100/EEW), Камалын кинетик + шилжилтээр удаашрах, экзотерм, Флори–
           Стокмайерийн гельжих цэг (модоор шалгах), ДиБенедеттогийн Tg(α), резин модулиас сүлжээний нягт; 250 °C-т термопластиктай харьцуулах.
   nat   — целлюлоз, цардуул, гликоген, уураг, байгалийн каучук, хитин: иод, Бенедикт, биурет, уусах чанар; хүчлийн гидролиз (санамсаргүй
           тасралт 1/DP = 1/DP₀ + kt), ахромат цэг, α ба β гликозидын холбооны 3D загвар; үл мэдэгдэх дээжийг таних.
   dens  — хуванцрын хэлтэрхийг нягт нь мэдэгдэх шингэнд (ус, этанол–ус, NaCl, CaCl₂) хөвөх/живэхээр ялгах, ареометр, Бейлштейний сорил
           (PVC ↔ PET), тэнцвэрийн (дүүжлэгдэх) нягтаас кристаллаг чанар; дахин боловсруулах код 1–6.
   bio   — хөрс ба компост дахь биозадрал: 5 биореактор (хоосон, цаас, крахмалын хальс, PLA, PE), CO₂-ийн хуримтлал ба ThCO₂-оос биозадралын
           хувь, хоцрогдлын үе, ухаж жинлэх масс алдалт, хүчинтэй байдлын шалгуур, компостлогдох эсэхийг ангилах.
   Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм. Кадр бүрд геометр, материал үүсгэхгүй; давтагдах биет — InstancedMesh;
   санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д хадгална); канвас ≤ 10 Гц. Кинетикийн тогтмолууд — сургалтын утга. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, RG = 8.314;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const nf = (v, d) => { if (v == null || !Number.isFinite(v)) return "—"; const a = Math.abs(v); return (v < -1e-12 ? "−" : "") + a.toFixed(d ?? (a >= 100 ? 0 : a >= 10 ? 1 : 2)); };
const rv = (v, d) => (Number.isFinite(v) ? +v.toFixed(d) : "—");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sig = (x) => 1 / (1 + Math.exp(-x));
const LOW = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  return f;
}
const newSeed = () => ((Date.now() * 2654435761) >>> 0) || 1;
const mixS = (a, b) => ((Math.imul(a >>> 0, 2654435761) ^ Math.imul((b >>> 0) + 0x9E37, 40503)) >>> 0) || 1;
const hash = (i) => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
const h2r = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixc = (a, b, t) => { const A = h2r(a), B = h2r(b); t = clamp(t, 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
// өнгөний шкал: [[утга, "#hex"], …] дээр шугаман интерполяц
const ramp = (st, v) => { if (v <= st[0][0]) return st[0][1]; for (let i = 1; i < st.length; i++) if (v <= st[i][0]) return mixc(st[i - 1][1], st[i][1], (v - st[i - 1][0]) / (st[i][0] - st[i - 1][0]));
  return st[st.length - 1][1]; };
const interp = (tb, x) => { if (x <= tb[0][0]) return tb[0][1]; for (let i = 1; i < tb.length; i++) if (x <= tb[i][0]) return lerp(tb[i - 1][1], tb[i][1], (x - tb[i - 1][0]) / (tb[i][0] - tb[i - 1][0]));
  return tb[tb.length - 1][1]; };
// дүгнэлт: [[биелэлт 0..1 | bool, оноо, "шалгуур"], …] → {sc, html}
function verdict(title, crit, extra) {
  let sc = 0; const li = crit.map(([ok, pts, s]) => { const f = ok === true ? 1 : ok === false ? 0 : clamp(fin(+ok), 0, 1), p = Math.round(pts * f); sc += p;
    return `${f >= 0.999 ? "✓" : f > 0 ? "◐" : "✗"} ${s} — ${p}/${pts}`; });
  return { sc, html: `<b>${title} — оноо ${sc}/100</b><br>${li.join("<br>")}${extra ? "<br>" + extra : ""}` };
}

/* ---------- 2D канвас ---------- */
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(s, x, y); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

/* ---------- 3D туслах ---------- */
const _m4 = T ? new T.Matrix4() : null, _v = T ? new T.Vector3() : null, _q = T ? new T.Quaternion() : null, _s = T ? new T.Vector3() : null;
const _d = T ? new T.Vector3() : null, _e = T ? new T.Euler() : null, UPV = T ? new T.Vector3(0, 1, 0) : null;
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side) m.side = T.DoubleSide; return m;
};
const basic = (X, hex, op = 1) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: op < 1, opacity: op, depthWrite: op >= 1, toneMapped: false });
function imesh(X, geo, mt, n, parent, colr) {
  n = Math.max(1, n); const m = new T.InstancedMesh(geo, mt, n); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false;
  (parent || X.g).add(m); for (let i = 0; i < n; i++) hide(m, i);
  const c = X.col(colr || "#ffffff"); for (let i = 0; i < n; i++) m.setColorAt(i, c); return m;
}
function put(im, i, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) { _q.setFromAxisAngle(UPV, ry); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function put3(im, i, x, y, z, sx, sy, sz, rx, ry, rz) { _e.set(rx, ry, rz, "YXZ"); _q.setFromEuler(_e); _m4.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };
// a → b хоорондох савх (геометр: Y тэнхлэгийн дагуу 0..1 өндөртэй цилиндр)
function rod(im, i, ax, ay, az, bx, by, bz, r) {
  _d.set(bx - ax, by - ay, bz - az); const len = _d.length(); if (len < 1e-6) { hide(im, i); return; }
  _q.setFromUnitVectors(UPV, _d.multiplyScalar(1 / len)); _m4.compose(_v.set(ax, ay, az), _q, _s.set(r, len, r)); im.setMatrixAt(i, _m4);
}
const rodG = (seg = 6) => { const g = new T.CylinderGeometry(1, 1, 1, seg, 1); g.translate(0, 0.5, 0); return g; };
// өөрийн хийн бөмбөлөг (детерминист): parent доторх цилиндр бүсэд дээш хөвнө
function bubbler(X, parent, n, o = {}) {
  const im = imesh(X, new T.SphereGeometry(1, 8, 6), own(X, o.color || "#ffffff", { op: 0.65, r: 0.1 }), n, parent);
  const y = new Float32Array(n), cyc = new Uint16Array(n); for (let i = 0; i < n; i++) y[i] = (o.y0 ?? 0) + hash(i * 3.1 + (o.k || 0)) * ((o.y1 ?? 1) - (o.y0 ?? 0));
  let rate = 0;
  return { im, set(v) { rate = clamp(v, 0, 1); }, upd(dt) {
    const act = Math.round(n * rate), y0 = o.y0 ?? 0, y1 = typeof o.y1 === "function" ? o.y1() : (o.y1 ?? 1), R = o.r ?? 0.2;
    for (let i = 0; i < n; i++) {
      if (i >= act) { hide(im, i); continue; }
      y[i] += dt * (o.speed || 0.8) * (0.6 + 0.6 * hash(i + cyc[i] * 7.7)); if (y[i] > y1) { y[i] = y0; cyc[i]++; }
      const a = TAU * hash(i * 1.7 + cyc[i] * 3.3 + (o.k || 0)), rr2 = R * Math.sqrt(hash(i * 2.9 + cyc[i] * 5.1)), s = (o.size || 0.03) * (0.6 + 0.8 * hash(i * 4.3 + cyc[i]));
      put(im, i, (o.x || 0) + Math.cos(a) * rr2, y[i], (o.z || 0) + Math.sin(a) * rr2, s, s, s);
    }
    U(im);
  } };
}

const M = {};

/* ======================= chain — полимер гинж, ороомог, молекул массын тархалт ======================= */
M.chain = (X) => {
  const P = X.p, LB = 0.154, COS = 1 / 3, SIN = Math.sqrt(8 / 9), NS = 3000, NBIN = 24, NMAXA = 1120;
  const MON = { pe: ["Полиэтилен (PE)", 28.05, "–CH₂–CH₂–"], pp: ["Полипропилен (PP)", 42.08, "–CH₂–CH(CH₃)–"], ps: ["Полистирол (PS)", 104.15, "–CH₂–CH(C₆H₅)–"],
    pvc: ["Поливинилхлорид (PVC)", 62.5, "–CH₂–CHCl–"] };
  const MECH = [["step", "Шаталсан (поликонденсац)", "#2563eb"], ["rad", "Чөлөөт радикал (рекомбинац)", "#e11d48"], ["liv", "Амьд анион", "#16a34a"]];
  const ARCH = { lin: "Шугаман", br: "Салаалсан", net: "Сүлжээ" };
  const pos = new Float32Array(NMAXA * 3), par = new Int32Array(NMAXA), cid = new Uint8Array(NMAXA);
  let seed = 1, cs = 0, kst = 0, nat = 0, ends = [0, 0], xl = [], st = [], ms = [null, null, null], lm = -1, nv = false, hist = [null, null, null];
  let cur = { R: NaN, Rg: NaN }, dirtyS = true;
  const nB = () => 2 * Math.round(+P.x), frc = () => P.model === "frc";
  const Cth = (n, f) => (f ? (1 + COS) / (1 - COS) - (2 * COS * (1 - COS ** n)) / (n * (1 - COS) ** 2) : 1);

  /* ---- идеал гинж: s атомоос n холбоо, шинэ атомууд a0-оос ---- */
  function grow(R, s, a0, n, f, c) {
    let x = pos[s * 3], y = pos[s * 3 + 1], z = pos[s * 3 + 2], dx = 0, dy = 0, dz = 1, prev = s;
    for (let i = 0; i < n; i++) {
      if (i === 0 || !f) { const u = 2 * R() - 1, ph = TAU * R(), q = Math.sqrt(1 - u * u); dx = q * Math.cos(ph); dy = q * Math.sin(ph); dz = u; }
      else {
        const ay = Math.abs(dx) < 0.9 ? 0 : 1, ax = 1 - ay; let e1x = -dz * ay, e1y = dz * ax, e1z = dx * ay - dy * ax; const l1 = Math.hypot(e1x, e1y, e1z) || 1; e1x /= l1; e1y /= l1; e1z /= l1;
        const e2x = dy * e1z - dz * e1y, e2y = dz * e1x - dx * e1z, e2z = dx * e1y - dy * e1x, ph = TAU * R(), cp = Math.cos(ph) * SIN, sp = Math.sin(ph) * SIN;
        dx = COS * dx + cp * e1x + sp * e2x; dy = COS * dy + cp * e1y + sp * e2y; dz = COS * dz + cp * e1z + sp * e2z; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      }
      x += dx * LB; y += dy * LB; z += dz * LB; const a = a0 + i; pos[a * 3] = x; pos[a * 3 + 1] = y; pos[a * 3 + 2] = z; par[a] = prev; cid[a] = c; prev = a;
    }
    return a0 + n;
  }
  function build(R, n, arch, f) {
    pos[0] = pos[1] = pos[2] = 0; par[0] = -1; cid[0] = 0; xl = [];
    if (arch === "lin") { nat = grow(R, 0, 1, n, f, 0); ends = [0, n]; }
    else if (arch === "br") {
      const nm = Math.round(n * 0.7), nb = clamp(Math.round(n / 90), 2, 8), lb = Math.floor((n - nm) / nb);
      nat = grow(R, 0, 1, nm, f, 0); ends = [0, nm];
      for (let b = 0; b < nb; b++) { const s = clamp(Math.round((nm * (b + 0.5 + (R() - 0.5) * 0.6)) / nb), 1, nm - 1); nat = grow(R, s, nat, lb, f, 1); }
    } else {
      const nc = Math.floor(n / 3), off = Math.sqrt(nc * 2) * LB * 0.45; nat = 0;
      for (let c = 0; c < 3; c++) { const s = nat, a = (c * TAU) / 3; pos[s * 3] = Math.cos(a) * off; pos[s * 3 + 1] = (R() - 0.5) * off; pos[s * 3 + 2] = Math.sin(a) * off; par[s] = -1; cid[s] = 2 + c; nat = grow(R,
        s, s + 1, nc, f, 2 + c); }
      ends = [0, nc]; const used = []; // сүлжээний зангилаа: өөр гинжний ойр атомууд (≤ 0.5 нм), гинжийн дагуу ≥ 12 атомын зайтай
      for (let i = 0; i < nat && xl.length < 16; i += 2) for (let j = i + 1; j < nat; j += 2) {
        if (cid[i] === cid[j]) continue; const dx = pos[i * 3] - pos[j * 3], dy = pos[i * 3 + 1] - pos[j * 3 + 1], dz = pos[i * 3 + 2] - pos[j * 3 + 2];
        if (dx * dx + dy * dy + dz * dz > 0.25 || used.some((u) => Math.abs(u - i) < 12 || Math.abs(u - j) < 12)) continue;
        xl.push([i, j]); used.push(i, j); break;
      }
    }
  }
  function meas(arch) {
    let cx = 0, cy = 0, cz = 0; for (let a = 0; a < nat; a++) { cx += pos[a * 3]; cy += pos[a * 3 + 1]; cz += pos[a * 3 + 2]; } cx /= nat; cy /= nat; cz /= nat;
    let g = 0; for (let a = 0; a < nat; a++) g += (pos[a * 3] - cx) ** 2 + (pos[a * 3 + 1] - cy) ** 2 + (pos[a * 3 + 2] - cz) ** 2;
    const e0 = ends[0] * 3, e1 = ends[1] * 3, R2 = arch === "net" ? NaN : (pos[e1] - pos[e0]) ** 2 + (pos[e1 + 1] - pos[e0 + 1]) ** 2 + (pos[e1 + 2] - pos[e0 + 2]) ** 2;
    return { R2, Rg2: g / nat, c: [cx, cy, cz] };
  }

  /* ---- 3D: симуляцийн хайрцаг, ороомог, MWD багана, дэлгэц ---- */
  const BXc = -2.9, BYc = 2.25, BS = 3.0;
  X.add(X.rbox(3.5, 0.5, 2.4, 0.1, "#1e293b", { r: 0.5 }), BXc, 0, 0);
  const tl = X.text("Идеал гинжний загвар (θ-уусгагч)", { w: 2.9, size: 44, color: "#e2e8f0" }); tl.position.set(BXc, 0.27, 1.21); X.g.add(tl);
  const cage = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(BS, BS, BS)), new T.LineBasicMaterial({ color: X.col("#64748b"), transparent: true, opacity: 0.7 }));
  cage.position.set(BXc, BYc, 0); X.g.add(cage); X.tag(cage, "Симуляцийн хайрцаг — нэг макромолекулын конформаци");
  const coil = new T.Group(); coil.position.set(BXc, BYc, 0); X.g.add(coil);
  const NBD = LOW() ? 240 : 560, bead = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#ffffff", { r: 0.35 }), NBD, coil);
  const bond = imesh(X, rodG(6), own(X, "#ffffff", { r: 0.5 }), NBD + 20, coil, "#94a3b8");
  X.tag(bead, "Мономер нэгж (бөмбөлөг) — гинжний сегмент"); X.tag(bond, "C–C холбоо (дүрслэлд хэд хэдэн холбоог нэгтгэсэн)");
  const endM = [0, 1].map(() => { const m = X.sphere(1, "#f59e0b", { seg: 14 }); coil.add(m); X.tag(m, "Гинжний үзүүр"); return m; });
  const rvec = new T.Mesh(rodG(10), basic(X, "#dc2626")); coil.add(rvec); X.tag(rvec, "Үзүүр хоорондын вектор R");
  const lblR = X.label("", [BXc, BYc + BS / 2 + 0.35, 0], { cls: "big" });
  const HX0 = -0.2, HX1 = 5.0, HZ = 0.9;
  X.add(X.rbox(5.7, 0.12, 1.5, 0.05, "#e2e8f0", { r: 0.7 }), (HX0 + HX1) / 2, 0, HZ);
  const barI = imesh(X, new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), own(X, "#ffffff", { r: 0.45 }), NBIN, null, "#2563eb");
  X.tag(barI, "Молекул массын тархалт: баганын өндөр — массын хэсэг w(M)");
  const flag = [["#1d4ed8", "Mn"], ["#b91c1c", "Mw"]].map(([c, n]) => { const m = X.cyl(0.025, 0.025, 1, c); X.g.add(m); m.visible = false; const lb = X.label(n, [0, 0, HZ]); lb.show(false); return { m, lb }; });
  const axL = [X.label("0", [HX0, 0.15, HZ + 0.85]), X.label("", [HX1, 0.15, HZ + 0.85])];
  const at = X.text("M, кг/моль →", { w: 1.5, size: 44, color: "#334155" }); at.rotation.x = -Math.PI / 2; at.position.set((HX0 + HX1) / 2, 0.13, HZ + 0.62); X.g.add(at);
  const mon = X.monitor({ w: 3.4, h: 1.9 }); X.add(mon.g, 2.5, 0, -2.4); X.tag(mon.mesh, "Үр дүнгийн дэлгэц");

  function show() {
    const m = meas(P.arch); cur = { R: Math.sqrt(m.R2), Rg: Math.sqrt(m.Rg2) };
    const n = nB(), S = 1.5 / Math.sqrt(n * Cth(n, frc()) * LB * LB), stp = Math.max(1, Math.ceil(nat / NBD)), br = clamp(0.32 / Math.sqrt(nat / stp), 0.03, 0.09);
    const colOf = (a) => cid[a] === 1 ? "#16a34a" : cid[a] === 2 ? "#2563eb" : cid[a] === 3 ? "#ea580c" : cid[a] === 4 ? "#0d9488" : mixc("#2563eb", "#a21caf", a / Math.max(1, ends[1]));
    const P3 = (a) => [(pos[a * 3] - m.c[0]) * S, (pos[a * 3 + 1] - m.c[1]) * S, (pos[a * 3 + 2] - m.c[2]) * S];
    let k = 0, kb = 0;
    for (let a = 0; a < nat && k < NBD; a++) {
      if (a % stp && a !== ends[1]) continue; const p = P3(a); put(bead, k, p[0], p[1], p[2], br, br, br); bead.setColorAt(k, X.col(colOf(a))); k++;
      let j = par[a]; while (j >= 0 && j % stp && j !== ends[1]) j = par[j];
      if (j >= 0 && kb < NBD) { const q = P3(j); rod(bond, kb, q[0], q[1], q[2], p[0], p[1], p[2], br * 0.35); bond.setColorAt(kb, X.col("#94a3b8")); kb++; }
    }
    for (const [i, j] of xl) { if (kb >= NBD + 20) break; const p = P3(i), q = P3(j); rod(bond, kb, p[0], p[1], p[2], q[0], q[1], q[2], br * 0.6); bond.setColorAt(kb, X.col("#facc15")); kb++; }
    for (; k < NBD; k++) hide(bead, k); for (; kb < NBD + 20; kb++) hide(bond, kb); U(bead); U(bond);
    const e0 = P3(ends[0]), e1 = P3(ends[1]), net = P.arch === "net";
    endM.forEach((em, i) => { const p = i ? e1 : e0; em.position.set(p[0], p[1], p[2]); em.scale.setScalar(br * 1.7); em.visible = !net; });
    rvec.visible = !net; if (!net) { rvec.position.set(e0[0], e0[1], e0[2]); _d.set(e1[0] - e0[0], e1[1] - e0[1], e1[2] - e0[2]); const len = _d.length();
      if (len > 1e-6) { rvec.quaternion.setFromUnitVectors(UPV, _d.multiplyScalar(1 / len)); rvec.scale.set(br * 0.45, len, br * 0.45); } else rvec.visible = false; }
    lblR.set(net ? `Сүлжээ: ${xl.length} зангилаа (хөндлөн холбоо)` : `R = ${nf(cur.R, 2)} нм · Rg = ${nf(cur.Rg, 2)} нм`); dirtyS = true;
  }
  function regen() { build(rng(mixS(seed, cs + 1)), nB(), P.arch, frc()); show(); }

  /* ---- 200 ороомгийн статистик ---- */
  function stats() {
    if (P.arch === "net") { X.note("Сүлжээ нь нэг аварга молекул — R, Rg-ийн статистикийг шугаман эсвэл салаалсан бүтцэд хий", true); return; }
    kst++; const R = rng(mixS(seed, 7919 * kst)), n = nB(), f = frc(); let s2 = 0, sg = 0;
    for (let i = 0; i < 200; i++) { build(R, n, P.arch, f); const m = meas(P.arch); s2 += m.R2; sg += m.Rg2; }
    const R2 = s2 / 200, Rg2 = sg / 200; st.push([n, f ? 1 : 0, P.arch === "br" ? 1 : 0, +R2.toFixed(4), +Rg2.toFixed(4)]); if (st.length > 24) st.shift();
    X.row(["Дундаж (200)", `${ARCH[P.arch]} · ${f ? "тетраэдр" : "чөлөөт"}`, n, rv(Math.sqrt(R2), 3), rv(Math.sqrt(Rg2), 3), rv(R2 / (n * LB * LB), 3)]);
    regen(); setChart(); X.step(2);
    const ne = P.arch === "br" ? Math.round(n * 0.7) : n;
    X.note(`⟨R²⟩ = ${nf(R2, 2)} нм² · онол ${nf(ne * LB * LB * Cth(ne, f), 2)} нм² (C = ${nf(Cth(ne, f), 2)}${P.arch === "br" ? `, үндсэн гинж n = ${ne}` : ""})`);
  }
  /* ---- полимержилтийн дээж: NS гинжний полимержилтийн зэргийн тархалт ---- */
  function sample(mi, xn, sd) {
    const R = rng(sd), M0 = MON[P.mon][1], xs = new Float64Array(NS);
    for (let i = 0; i < NS; i++) {
      let x;
      if (mi === 0) { const p = 1 - 1 / xn; x = 1 + Math.floor(Math.log(1 - R()) / Math.log(p)); }
      else if (mi === 1) { const p = 1 - 2 / xn; x = 2 + Math.floor(Math.log(1 - R()) / Math.log(p)) + Math.floor(Math.log(1 - R()) / Math.log(p)); }
      else { const lam = xn - 1; if (lam < 40) { const Lm = Math.exp(-lam); let k = 0, pr = R(); while (pr > Lm && k < 400) { pr *= R(); k++; } x = 1 + k; } else x = 1 + Math.max(0, Math.round(lam +
        Math.sqrt(lam) * R.g())); }
      xs[i] = Math.max(1, x);
    }
    let s1 = 0, s2 = 0; for (let i = 0; i < NS; i++) { s1 += xs[i]; s2 += xs[i] * xs[i]; }
    const sorted = Array.from(xs).sort((a, b) => a - b), lo = sorted[Math.floor(NS * 0.002)], hi = Math.max(lo + NBIN, sorted[Math.floor(NS * 0.995)]), w = new Float64Array(NBIN);
    for (let i = 0; i < NS; i++) { const b = Math.floor(((xs[i] - lo) / (hi - lo)) * NBIN); if (b >= 0 && b < NBIN) w[b] += xs[i]; }
    return { Mn: (M0 * s1) / NS / 1000, Mw: (M0 * s2) / s1 / 1000, D: (s2 * NS) / (s1 * s1), lo: (lo * M0) / 1000, hi: (hi * M0) / 1000, w: Array.from(w, (v) => (100 * v) / s1), xn };
  }
  function synth() {
    const mi = Math.max(0, MECH.findIndex((m) => m[0] === P.mech)), sd = mixS(seed, 104729 + mi * 31 + cs * 7 + Math.round(+P.xn));
    ms[mi] = [Math.round(+P.xn), sd]; lm = mi; hist[mi] = sample(mi, +P.xn, sd); const h = hist[mi];
    X.row(["Дээж (3000 гинж)", MECH[mi][1], Math.round(+P.xn), rv(h.Mn, 2), rv(h.Mw, 2), rv(h.D, 3)]);
    if (P.cv !== "mwd") X.setParam("cv", "mwd"); setChart(); drawBars(); X.step(3);
    X.note(`${MECH[mi][1]}: Mn = ${nf(h.Mn, 1)}, Mw = ${nf(h.Mw, 1)} кг/моль, Đ = ${nf(h.D, 3)}`);
  }
  function drawBars() {
    const h = lm >= 0 ? hist[lm] : null; flag.forEach((f) => { f.m.visible = !!h; f.lb.show(!!h); });
    axL.forEach((l) => l.show(!!h)); if (!h) { for (let i = 0; i < NBIN; i++) hide(barI, i); U(barI); return; }
    const mx = Math.max(...h.w, 1e-9), bw = (HX1 - HX0) / NBIN, c = X.col(MECH[lm][2]);
    for (let i = 0; i < NBIN; i++) { put(barI, i, HX0 + bw * (i + 0.5), 0.12, HZ, bw * 0.8, Math.max(0.004, (2.2 * h.w[i]) / mx), 0.5); barI.setColorAt(i, c); } U(barI);
    const xOf = (Mv) => HX0 + ((Mv - h.lo) / (h.hi - h.lo)) * (HX1 - HX0);
    [h.Mn, h.Mw].forEach((Mv, i) => { const x = clamp(xOf(Mv), HX0, HX1); flag[i].m.position.set(x, 0.12, HZ + 0.4); flag[i].m.scale.y = 2.6 + i * 0.25; flag[i].lb.pos = [x, 2.85 + i * 0.3, HZ + 0.4];
      flag[i].lb.set(`${i ? "Mw" : "Mn"} = ${nf(Mv, 1)}`); });
    axL[0].set(nf(h.lo, 1)); axL[1].set(nf(h.hi, 1)); dirtyS = true;
  }
  function nu() { // ν: ln√⟨R²⟩ ↔ ln n (одоогийн загвар, шугаман)
    const pts = st.filter((s) => s[1] === (frc() ? 1 : 0) && s[2] === 0), ns = new Set(pts.map((s) => s[0]));
    if (ns.size < 3) return NaN; const f = X.linfit(pts.map((s) => [Math.log(s[0]), 0.5 * Math.log(s[3])])); return f ? f.a : NaN;
  }
  function setChart() {
    if (P.cv === "mwd") {
      const h = lm >= 0 ? hist[lm] : null;
      X.chartCfg({ x: "M, кг/моль", y: "Массын хэсэг w, % (бин бүрд)", type: "line", fit: false, xr: null, yr: null, series: MECH.map((m) => ({ n: m[1].split(" ")[0], c: m[2] })),
        lines: h ? [{ x: +h.Mn.toFixed(2), n: "Mn", c: "#1d4ed8" }, { x: +h.Mw.toFixed(2), n: "Mw", c: "#b91c1c" }] : [] });
      hist.forEach((hh, i) => { if (hh) X.plotSet(i, hh.w.map((v, b) => [+(hh.lo + ((b + 0.5) * (hh.hi - hh.lo)) / NBIN).toFixed(3), +v.toFixed(3)])); });
      return;
    }
    const f = frc() ? 1 : 0, pts = st.filter((s) => s[1] === f && s[2] === 0);
    X.chartCfg({ x: "Холбооны тоо n", y: "⟨R²⟩, нм²", type: "scatter", fit: true, xr: null, yr: null, lines: [],
      series: [{ n: `Хэмжилт (${f ? "тетраэдр" : "чөлөөт"} холбоост, шугаман)`, c: "#2563eb" }, { n: "Онол C·n·l²", c: "#f59e0b" }] });
    X.plotSet(0, pts.map((s) => [s[0], s[3]])); X.plotSet(1, pts.map((s) => [s[0], +(s[0] * LB * LB * Cth(s[0], !!f)).toFixed(4)]));
  }
  function drawMon() {
    if (!dirtyS) return; dirtyS = false; const c = mon.ctx, W = mon.W, H = mon.H, n = nB(), M0 = MON[P.mon][1];
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    txt(c, `${MON[P.mon][0]}  ${MON[P.mon][2]}`, 28, 40, { f: F(30, 800), c: "#93c5fd" });
    txt(c, `x = ${Math.round(+P.x)} · M = ${nf((M0 * +P.x) / 1000, 1)} кг/моль · n = ${n} холбоо`, 28, 88, { f: F(24, 700), c: "#e2e8f0" });
    txt(c, `Контур урт L = n·l·sin(θ/2) = ${nf(n * LB * 0.8165, 1)} нм · ${ARCH[P.arch]}`, 28, 128, { f: F(24, 700), c: "#cbd5e1" });
    let y = 190; txt(c, "Дээж", 28, y, { f: F(22, 800), c: "#94a3b8" }); txt(c, "Mn", 430, y, { f: F(22, 800), c: "#94a3b8" }); txt(c, "Mw", 590, y, { f: F(22, 800), c: "#94a3b8" });
    txt(c, "Đ", 750, y, { f: F(22, 800), c: "#94a3b8" }); txt(c, "DP=Mn/M₀", 840, y, { f: F(22, 800), c: "#94a3b8" });
    MECH.forEach((m, i) => { y += 50; const h = hist[i]; txt(c, m[1], 28, y, { f: F(23, 700), c: m[2] === "#2563eb" ? "#93c5fd" : m[2] === "#e11d48" ? "#fda4af" : "#86efac" });
      txt(c, h ? nf(h.Mn, 1) : "—", 430, y, { f: F(24, 800), c: "#f8fafc" }); txt(c, h ? nf(h.Mw, 1) : "—", 590, y, { f: F(24, 800), c: "#f8fafc" });
      txt(c, h ? nf(h.D, 3) : "—", 750, y, { f: F(24, 800), c: "#fde68a" }); txt(c, h ? nf((h.Mn * 1000) / M0, 0) : "—", 840, y, { f: F(24, 800), c: "#f8fafc" }); });
    const v = nu(); txt(c, `ν (ln R ↔ ln n) = ${nf(v, 3)} · идеал гинж 0.5, сайн уусгагч ≈ 0.59`, 28, H - 36, { f: F(22, 700), c: "#a7f3d0" });
    mon.refresh();
  }
  function summary() {
    const f = frc() ? 1 : 0, pts = st.filter((s) => s[1] === f && s[2] === 0), ns = new Set(pts.map((s) => s[0])), last = pts[pts.length - 1];
    const cm = last ? last[3] / (last[0] * LB * LB) : NaN, ct = last ? Cth(last[0], !!f) : NaN, v = nu(), done = hist.filter(Boolean).length;
    const lin = st.filter((s) => s[2] === 0), brs = st.filter((s) => s[2] === 1);
    const pair = brs.map((b) => { const l = lin.find((q) => q[0] === b[0] && q[1] === b[1]); return l ? b[4] / l[4] : NaN; }).find(Number.isFinite);
    const r = verdict("Полимер гинжний бүтэц ба тархалт", [
      [ns.size >= 3, 20, `⟨R²⟩-ийг ${ns.size} өөр n-д хэмжсэн (≥ 3)`],
      [Number.isFinite(cm) && Math.abs(cm / ct - 1) <= 0.15, 20, `Хэмжсэн C = ${nf(cm, 2)} ↔ онол ${nf(ct, 2)} (±15%)`],
      [Number.isFinite(v) && Math.abs(v - 0.5) <= 0.06, 15, `ν = ${nf(v, 3)} (идеал гинж 0.5 ± 0.06)`],
      [done / 3, 20, `Полимержилтийн ${done}/3 механизмаар дээж нийлэгжүүлж Đ-г харьцуулсан`],
      [Number.isFinite(pair) && pair < 1, 15, `Салаалалтын коэффициент g = Rg²(салаалсан)/Rg²(шугаман) = ${nf(pair, 2)} (&lt; 1)`],
      [nv, 10, "Сүлжээ бүтцийг үүсгэж хөндлөн холбоог ажигласан"]],
      `Лавлах: шаталсан полимержилтэд Đ = 1 + p ≈ 2, рекомбинацаар төгсөх радикалд ≈ 1.5, амьд полимержилтэд Đ ≈ 1 + 1/Xn.` +
      hist.map((h, i) => (h ? ` ${MECH[i][1]}: Đ = ${nf(h.D, 3)} (онол ${nf(i === 0 ? 2 - 1 / h.xn : i === 1 ? 1.5 : 1 + (h.xn - 1) / h.xn ** 2, 3)}).` : "")).join(""));
    X.result(r.html); X.step(4);
  }

  const g2 = gate(2);
  const I = {
    title: "Полимер гинж: ороомгийн хэмжээ, салаалалт, молекул массын тархалт (Mn, Mw, Đ)",
    goal: "Нэг макромолекулын <b>санамсаргүй ороомгийг</b> 3D-д загварчилж үзүүр хоорондын зай R ба эргэлтийн радиус Rg-г хэмжих; олон ороомгийн дунджаар " +
      "<b>⟨R²⟩ = C·n·l²</b> ба R ∝ n<sup>ν</sup> хуулийг шалгах; шугаман, салаалсан, сүлжээ бүтцийг харьцуулах; шаталсан, радикал, амьд полимержилтийн " +
      "дээжийн <b>Mn, Mw, тархалтын индекс Đ</b> ба полимержилтийн зэргийг тооцох.",
    kit: ["Идеал гинжний симуляц (C–C холбоо l = 0.154 нм, тетраэдр өнцөг 109.5°)", "Мономер: этилен 28.05, пропилен 42.08, стирол 104.15, винил хлорид 62.50 г/моль",
      "200 ороомгийн статистик (seed-тэй санамсаргүй тоо)", "3000 гинжний полимержилтийн дээж (молекул массын тархалт)", "Үр дүнгийн дэлгэц, 3D багана диаграм"],
    theory: "<p><b>Идеал гинж</b> (θ-уусгагч, эзлэхүүний саадгүй): чөлөөт холбоост загварт ⟨R²⟩ = n·l²; холбоо хоорондын өнцөг θ тогтмол, эргэлт чөлөөтэй үед " +
      "⟨R²⟩ = n·l²·(1 + cos θ′)/(1 − cos θ′), θ′ = 180° − 109.5° → cos θ′ = 1/3, <b>C<sub>∞</sub> = 2</b> (бодит PE-д эргэлтийн саадаас C<sub>∞</sub> ≈ 6.7). " +
      "Эргэлтийн радиус ⟨Rg²⟩ = ⟨R²⟩/6; R ∝ n<sup>ν</sup>, идеал гинжид ν = 0.5, сайн уусгагчид ≈ 0.59 (Флори). Салаалсан молекул ижил массандаа нягт: g = Rg²<sub>сал</sub>/Rg²<sub>шуг</sub> &lt; 1. " +
      "Сүлжээ — хөндлөн холбоогоор нэгдсэн нэг аварга молекул: уусахгүй, хавдана.</p>" +
      "<p><b>Молекул масс:</b> M<sub>n</sub> = ΣN<sub>i</sub>M<sub>i</sub>/ΣN<sub>i</sub>, M<sub>w</sub> = ΣN<sub>i</sub>M<sub>i</sub>²/ΣN<sub>i</sub>M<sub>i</sub>, Đ = M<sub>w</sub>/M<sub>n</sub> ≥ 1; " +
      "полимержилтийн зэрэг DP = M<sub>n</sub>/M<sub>0</sub>. Шаталсан (Флори): N<sub>x</sub> ∝ p<sup>x−1</sup>(1 − p), X<sub>n</sub> = 1/(1 − p), Đ = 1 + p; " +
      "радикал, рекомбинацаар төгсөх: Đ ≈ 1.5; амьд анион (Пуассон): Đ = 1 + (X<sub>n</sub> − 1)/X<sub>n</sub>² ≈ 1 + 1/X<sub>n</sub>. Дээжийн хэмжээ хязгаартай тул тархалт статистик хэлбэлзэлтэй.</p>",
    safety: "Энэ нь тооцооллын туршилт. Бодит полимержилтэд мономерууд (стирол, винил хлорид — хорт, хорт хавдар үүсгэх магадлалтай) ба инициаторыг (органик хэт исэл — " +
      "дэлбэрэх аюултай) зөвхөн татах шүүгээнд, хамгаалах шил, бээлийтэй, бага хэмжээгээр хэрэглэнэ; амьд анион полимержилт чийг, агаараас маш мэдрэг (инерт хий).",
    steps: ["Бүтэц (шугаман, салаалсан, сүлжээ), загварыг сонгож ороомгийг 3D-д эргүүлж ажигла", "«Шинэ ороомог»-оор R, Rg-г хэд хэдэн удаа хэмжиж хэлбэлзлийг үз",
      "x-ийг 3-аас доошгүй утгаар өөрчилж «200 ороомгийн дундаж»-аар ⟨R²⟩ ∝ n ба ν-г шалга", "Гурван механизмаар дээж нийлэгжүүлж Mn, Mw, Đ, DP-г харьцуул", "«Дүгнэлт» — оноо ба лавлах утгатай харьцуулалт"],
    params: [
      { k: "mon", n: "Мономер", opts: Object.keys(MON).map((k) => [k, MON[k][0]]), v: "pe" },
      { k: "arch", n: "Бүтэц", opts: Object.keys(ARCH).map((k) => [k, ARCH[k]]), v: "lin" },
      { k: "model", n: "Гинжний загвар", opts: [["fjc", "Чөлөөт холбоост"], ["frc", "Тетраэдр өнцөг, чөлөөт эргэлт"]], v: "frc" },
      { k: "x", n: "Полимержилтийн зэрэг x (ороомог)", min: 20, max: 500, step: 10, v: 150 },
      { k: "mech", n: "Полимержилтийн механизм", opts: MECH.map((m) => [m[0], m[1]]), v: "step" },
      { k: "xn", n: "Зорилтот Xn (дээж)", min: 20, max: 1000, step: 10, v: 200 },
      { k: "cv", n: "График", opts: [["r2", "⟨R²⟩ ↔ n"], ["mwd", "Молекул массын тархалт"]], v: "r2" },
    ],
    actions: [{ k: "new", n: "Шинэ ороомог", icon: "shuffle" }, { k: "stat", n: "200 ороомгийн дундаж", icon: "rec", pri: true }, { k: "syn", n: "Дээж нийлэгжүүлэх", icon: "play" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Холбооны тоо n", y: "⟨R²⟩, нм²", type: "scatter", fit: true, series: [{ n: "Хэмжилт" }, { n: "Онол" }] },
    cols: ["Төрөл", "Бүтэц / механизм", "n холбоо / Xn", "R, нм / Mn, кг/моль", "Rg, нм / Mw, кг/моль", "C = R²/nl² / Đ"],
    view: { pos: [0.4, 5.4, 12.8], target: [0.4, 1.8, 0] },
    reset() { seed = newSeed(); cs = 0; kst = 0; st = []; ms = [null, null, null]; hist = [null, null, null]; lm = -1; nv = false; regen(); drawBars(); setChart(); X.clearRows(); X.result(null); },
    onParam(k) {
      if (k === "x" || k === "arch" || k === "model" || k === "mon") { regen(); if (k === "arch") { X.step(0); if (P.arch === "net") nv = true; } if (k === "model" || k === "x") setChart(); }
      if (k === "mon") { hist = ms.map((m, i) => (m ? sample(i, m[0], m[1]) : null)); drawBars(); setChart(); }
      if (k === "cv") setChart(); dirtyS = true;
    },
    onAction(k) {
      if (k === "new") { cs++; regen(); X.step(1); if (P.arch !== "net") X.row(["Ороомог", `${ARCH[P.arch]} · ${frc() ? "тетраэдр" : "чөлөөт"}`, nB(), rv(cur.R, 3), rv(cur.Rg, 3), rv(cur.R ** 2 / (nB() * LB * LB),
        3)]); else nv = true; }
      else if (k === "stat") stats();
      else if (k === "syn") synth();
      else if (k === "chk") summary();
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); coil.rotation.y += dt * 0.25; if (g2(dt)) drawMon(); },
    read() {
      const h = lm >= 0 ? hist[lm] : null, n = nB(), last = st[st.length - 1];
      return [["M₀ (мономер нэгж)", nf(MON[P.mon][1], 2), "г/моль"], ["n = 2x (C–C холбоо)", String(n)],
        ["R (үзүүр–үзүүр)", P.arch === "net" ? "— (сүлжээ)" : nf(cur.R, 2), "нм"], ["Rg", nf(cur.Rg, 2), "нм"],
        ["Сүүлийн ⟨R²⟩/(n·l²)", last ? nf(last[3] / (last[0] * LB * LB), 3) : "—"], ["ν", nf(nu(), 3)],
        ["Mn / Mw", h ? `${nf(h.Mn, 1)} / ${nf(h.Mw, 1)}` : "—", "кг/моль"], ["Đ = Mw/Mn", h ? nf(h.D, 3) : "—"]];
    },
    busy: () => false,
    snap: () => ({ sd: seed, cs, kst, st: st.map((s) => s.slice()), ms: ms.map((m) => (m ? m.slice() : null)), lm, nv }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, seed); cs = int(s.cs, 0, 1e6, 0); kst = int(s.kst, 0, 1e6, 0); lm = int(s.lm, -1, 2, -1); nv = s.nv === true;
      st = arr(s.st, 24).filter(Array.isArray).map((q) => [int(q[0], 2, 2000, 40), int(q[1], 0, 1, 0), int(q[2], 0, 1, 0), num(q[3], 0, 1e5, 0), num(q[4], 0, 1e5, 0)]);
      ms = [0, 1, 2].map((i) => { const m = Array.isArray(s.ms) ? s.ms[i] : null; return Array.isArray(m) ? [int(m[0], 20, 1000, 200), int(m[1], 1, 4294967295, 1)] : null; });
      if (lm >= 0 && !ms[lm]) lm = -1; hist = ms.map((m, i) => (m ? sample(i, m[0], m[1]) : null)); regen(); drawBars(); setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= thpl — термопластик: E(T) → Tg, Tm; хэлбэржүүлэх мөчлөг; MFI ба дахин боловсруулалт ======================= */
M.thpl = (X) => {
  const P = X.p, TS = 20, CHG = 6, LDS = [2.16, 5, 10, 21.6];
  // Tg, Tm — лавлах утга; модуль, MFI, Ea, ks — сургалтын утга
  const PLY = {
    ldpe: { n: "PE-LD (бага нягттай полиэтилен)", Tg: -110, Tm: 110, Eg: 3000, Em: 380, wg: 8, Ts: 190, Ls: 2.16, mfi: 2.0, Ea: 55, fe: 1.6, ks: -0.02, Td: 300, c: "#e5e7eb" },
    hdpe: { n: "PE-HD (их нягттай полиэтилен)", Tg: -110, Tm: 133, Eg: 3200, Em: 1500, wg: 8, Ts: 190, Ls: 2.16, mfi: 4.0, Ea: 27, fe: 1.9, ks: -0.01, Td: 300, c: "#f1f5f9" },
    pp: { n: "PP (изотакт полипропилен)", Tg: -10, Tm: 165, Eg: 3400, Em: 1500, wg: 7, Ts: 230, Ls: 2.16, mfi: 12, Ea: 40, fe: 1.3, ks: 0.06, Td: 290, c: "#fef9c3" },
    ps: { n: "PS (атакт полистирол — аморф)", Tg: 100, Tm: null, Eg: 3200, Em: 1.5, wg: 4, Ts: 200, Ls: 5, mfi: 8, Ea: 110, fe: 1.4, ks: 0.03, Td: 280, c: "#dbeafe" },
    pla: { n: "PLA (полилактид)", Tg: 60, Tm: 165, Eg: 3500, Em: 160, wg: 5, Ts: 210, Ls: 2.16, mfi: 6, Ea: 90, fe: 1.2, ks: 0.1, Td: 240, c: "#dcfce7" },
  };
  const pl = () => PLY[P.ply] || PLY.ldpe;
  function logE(T, p = pl()) {
    let l = Math.log10(p.Eg) - 0.001 * (T + 150) - (Math.log10(p.Eg) - Math.log10(p.Em)) * sig((T - p.Tg) / p.wg);
    if (p.Tm != null) { l -= 0.5 * sig((T - (p.Tm - 20)) / 7); l -= (l + 1.7) * sig((T - p.Tm) / 3.5); }
    else l -= (l + 1.7) * sig((T - (p.Tg + 65)) / 12);
    return l;
  }
  const Emod = (T) => 10 ** logE(T);
  let seed = 1, Tch = 25, scan = null, form = 0, melt = false, fx = 0, rc = 0, cyc = 0, fw = 1, ye = 0, pE = [], nm = 0;
  let st = "idle", ts = 0, mx = 0, mc = 0, tcut = 0, cuts = [], purge = false, mf = [], ri = 0, plugT = 0, knifeT = 0, dirty = true;
  const mfiT = () => { const p = pl(), Tb = +P.Tb, ld = +P.ld; return p.mfi * (ld / p.Ls) ** p.fe * Math.exp(((p.Ea * 1000) / RG) * (1 / (p.Ts + 273.15) - 1 / (Tb + 273.15))) * fw ** -3.4; };
  const mfiNow = () => (cuts.length ? (cuts.reduce((a, c) => a + c[1] / c[0], 0) / cuts.length) * 600 : NaN);

  /* ---- 3D: дулааны камер (гурван цэгийн нугалалт, хэв) ---- */
  const CX = -2.8, CY = 0.3;
  X.add(X.rbox(3.6, 0.3, 2.1, 0.08, "#334155", { r: 0.5 }), CX, 0, 0);
  const box = X.add(X.box(3.3, 2.1, 1.8, X.glass()), CX, CY, 0); box.renderOrder = 2; X.tag(box, "Дулааны камер −150…300 °C (халаагч + шингэн азотын хөргөлт)");
  const frost = own(X, "#bfdbfe", { op: 0 }); X.add(X.box(3.2, 2.0, 1.7, frost), CX, CY + 0.04, 0).renderOrder = 1;
  const heatM = own(X, "#7f1d1d", { e: "#ff4d1f", ei: 0 }); [-0.62, 0.62].forEach((z) => { const h = X.cyl(0.04, 0.04, 3.0, heatM); h.rotation.z = Math.PI / 2; X.add(h, CX + 1.5, CY + 0.25, z); });
  [-1, 1].forEach((s) => X.add(X.box(0.12, 0.55, 0.6, "#64748b", { m: 0.5 }), CX + s, CY, 0));
  const SW = 2.4, NSEG = 30, sGeo = new T.BoxGeometry(SW, 0.05, 0.55, NSEG, 1, 1), sBase = Float32Array.from(sGeo.attributes.position.array);
  const stripM = own(X, "#e5e7eb", { r: 0.4 }), strip = new T.Mesh(sGeo, stripM); strip.position.set(CX, CY + 0.58, 0); X.g.add(strip); X.tag(strip, "Полимер хуудас (50 × 10 × 2 мм) тулгуур дээр");
  const probe = X.add(X.cyl(0.035, 0.035, 0.9, "#cbd5e1", { m: 0.8 }), CX, CY + 0.62, 0);
  const plug = new T.Group(), pc = X.cyl(0.3, 0.3, 0.6, "#a16207", { r: 0.6 }); pc.rotation.x = Math.PI / 2; pc.position.z = -0.3; plug.add(pc);
  const prd = X.cyl(0.04, 0.04, 1.2, "#94a3b8", { m: 0.8 }); prd.position.y = 0.2; plug.add(prd); X.add(plug, CX, CY + 1.7, 0); X.tag(pc, "Хэлбэржүүлэх хэв (пуансон)");
  const dew = X.add(X.cyl(0.38, 0.38, 1.5, "#cbd5e1", { m: 0.85, r: 0.25 }), CX - 2.25, 0, -1.2); X.tag(dew, "Шингэн азотын дьюар (−196 °C) — камерыг 0 °C-аас доош хөргөнө");
  const cdev = X.device({ w: 1.5, h: 0.7, d: 0.6, screen: { w: 1.3, h: 0.46, y: 0.36, px: 320 } }); X.add(cdev.g, CX, CY + 2.1, -0.45);
  X.label("Дулааны камер · E(T)", [CX, 3.6, 0]);
  /* ---- 3D: экструзийн пластометр ---- */
  const MX = 1.9, DIEY = 1.0;
  X.add(X.rbox(2.2, 0.16, 1.6, 0.06, "#334155", { r: 0.5 }), MX, 0, 0);
  [-0.6, 0.6].forEach((x) => X.add(X.cyl(0.05, 0.05, 4.6, "#cbd5e1", { m: 0.85, r: 0.25 }), MX + x, 0.16, -0.55));
  X.add(X.box(1.5, 0.16, 0.5, "#475569", { m: 0.4 }), MX, 1.0, -0.4);
  const brl = X.add(X.cyl(0.24, 0.24, 2.3, "#9ca3af", { m: 0.85, r: 0.3 }), MX, DIEY + 0.05, 0); X.tag(brl, "Цилиндр (Ø 9.55 мм), матриц Ø 2.095 × 8 мм");
  const jackM = own(X, "#78350f", { e: "#f97316", ei: 0, r: 0.6 }); X.add(X.cyl(0.36, 0.36, 1.8, jackM), MX, DIEY + 0.3, 0);
  const pis = new T.Group(); X.add(pis, MX, 0, 0); const pr = X.cyl(0.07, 0.07, 1.6, "#e5e7eb", { m: 0.9, r: 0.2 }); pis.add(pr);
  const wts = [0, 1, 2, 3, 4].map((i) => { const w = X.cyl(0.42, 0.42, 0.16, "#374151", { m: 0.7, r: 0.35 }); w.position.y = 1.6 + i * 0.17; pis.add(w); return w; });
  X.tag(pis, "Поршень ба ачаа (2.16 / 5 / 10 / 21.6 кг)");
  const strM = own(X, "#e5e7eb", { r: 0.35 }), sg = new T.CylinderGeometry(0.03, 0.03, 1, 10); sg.translate(0, -0.5, 0);
  const strand = new T.Mesh(sg, strM); strand.position.set(MX, DIEY, 0); X.g.add(strand); X.tag(strand, "Экструдат (хайлмалын утас)");
  const knife = X.add(X.box(0.4, 0.02, 0.08, "#94a3b8", { m: 0.9 }), MX + 0.3, DIEY - 0.04, 0);
  X.add(X.cyl(0.5, 0.45, 0.06, "#e2e8f0", { r: 0.3 }), MX, 0.16, 0.25);
  const pcs = imesh(X, new T.CylinderGeometry(0.03, 0.03, 1, 8), strM, 10);
  const bal = X.device({ w: 1.2, h: 0.45, d: 1.0, screen: { w: 0.9, h: 0.26, y: 0.27, px: 256 } }); X.add(bal.g, MX + 1.85, 0, 0.9, -0.3);
  const mdev = X.device({ w: 1.5, h: 0.9, d: 0.8, screen: { w: 1.3, h: 0.6, y: 0.48, px: 320 } }); X.add(mdev.g, MX + 1.85, 0, -1.0, -0.35);
  X.label("Экструзийн пластометр (MFI)", [MX + 1.2, 3.4, 0]);

  function stripShape() {
    const a = strip.geometry.attributes.position, E = Emod(Tch), dl = clamp((390 / E) * 0.004, 0, 0.35), hw = SW / 2;
    for (let i = 0; i < a.count; i++) {
      const x = sBase[i * 3]; let dy = 0; const u = Math.abs(x) / 1.0;
      if (melt) dy = u <= 1 ? -0.42 * (1 - u * u) - 0.05 : -0.05 - 0.6 * (u - 1) / (hw - 1);
      else { if (u <= 1) dy -= dl * (1 - u * u); if (form) dy -= 0.3 * Math.max(0, Math.cos((Math.PI * x) / 1.3)); }
      a.array[i * 3 + 1] = sBase[i * 3 + 1] + dy;
    }
    a.needsUpdate = true; strip.geometry.computeVertexNormals();
  }
  function stateTxt() { return melt ? "хайлмал (урсана)" : form === 1 ? "хэвэнд (зөөлөн)" : form === 2 ? "хэлбэр бэхэлсэн" : "хавтгай"; }
  function finishRun() { if (cuts.length >= 3) { const v = mfiNow(); mf.push([cyc, +P.Tb, +P.ld, +v.toFixed(3), cuts.length]); if (mf.length > 20) mf.shift();
    X.row(["MFI (дундаж)", +P.Tb, +P.ld, cyc, "—", "—", rv(v, 3)]); setChart(); } cuts = []; st = "idle"; ts = 0; mx = 0; mc = 0; tcut = 0; }
  function setChart() {
    if (P.cv === "mfi") {
      X.chartCfg({ x: "Дахин боловсруулсан мөчлөг", y: "MFI, г/10 мин", type: "scatter", logy: false, xr: [0, 8], yr: null, lines: [], series: [{ n: "Стандарт нөхцөл", c: "#2563eb" }, { n: "Бусад нөхцөл",
        c: "#94a3b8" }] });
      const p = pl(); X.plotSet(0, mf.filter((m) => m[1] === p.Ts && m[2] === p.Ls).map((m) => [m[0], m[3]])); X.plotSet(1, mf.filter((m) => !(m[1] === p.Ts && m[2] === p.Ls)).map((m) => [m[0], m[3]]));
      return;
    }
    const p = pl(); X.chartCfg({ x: "T, °C", y: "E, МПа (лог)", type: "both", logy: true, xr: [-150, 300], yr: [0.01, 10000], series: [{ n: "E(T)", c: "#2563eb" }],
      lines: [{ x: p.Tg, n: "Tg (лавлах)", c: "#7c3aed" }].concat(p.Tm != null ? [{ x: p.Tm, n: "Tm", c: "#dc2626" }] : []).filter(() => P.ref) });
    X.plotSet(0, pE.slice().sort((a, b) => a[0] - b[0]));
  }
  function recE(T) {
    if (pE.some((q) => q[0] === T)) { X.note(`${T} °C-т аль хэдийн хэмжсэн`); return false; }
    nm++; const E = Emod(T) * (1 + 0.03 * rng(mixS(seed, 5000 + nm)).g()); pE.push([T, +E.toPrecision(4)]); if (pE.length > 60) pE.shift();
    X.row(["Модуль E", T, "—", "—", "—", "—", +E.toPrecision(4)]); setChart(); return true;
  }
  // шилжилтийн температур: хэрэглэгчийн цэгүүд дээр загварын дунд түвшин (logE(Tref))-г огтлох цэг, хоорондын зай ≤ 12 °C
  function trans(Tref) {
    if (Tref == null) return null; const mid = logE(Tref), s = pE.slice().sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < s.length; i++) { const la = Math.log10(s[i - 1][1]), lb = Math.log10(s[i][1]);
      if (la >= mid && lb < mid && s[i][0] - s[i - 1][0] <= 12 && s[i - 1][0] >= Tref - 20 && s[i][0] <= Tref + 20) return s[i - 1][0] + ((la - mid) / (la - lb)) * (s[i][0] - s[i - 1][0]); }
    return null;
  }
  function cut() {
    if (st !== "run") { X.note(st === "heat" ? "Урьдчилан халааж дуусаагүй (240 с)" : st === "empty" ? "Цилиндр хоосорсон — дахин цэнэглэ" : "Эхлээд цилиндрийг цэнэглэж эхлүүл", true); return; }
    const t = ts, dt = t - tcut, m = mx - mc; knifeT = 0.4;
    if (dt < 5) { X.note("Зүсэлт хоорондын хугацаа хэт богино (≥ 5 с)", true); return; }
    mc = mx; tcut = t; addPiece();
    if (!purge) { purge = true; X.note("Эхний зүсэлтийг хаяв (агаарын бөмбөлөг, тогтворжоогүй урсгал)"); return; }
    nm++; const mm = Math.round(m * (1 + 0.004 * rng(mixS(seed, 9000 + nm)).g()) * 1000) / 1000; cuts.push([+dt.toFixed(1), mm]); if (cuts.length > 12) cuts.shift();
    X.row(["Зүсэлт", +P.Tb, +P.ld, cyc, +dt.toFixed(1), mm, rv((mm / dt) * 600, 3)]); X.step(3); dirty = true;
  }
  let npc = 0; function addPiece() { const i = npc % 10; npc++; put3(pcs, i, MX - 0.3 + (i % 5) * 0.14, 0.24, 0.1 + Math.floor(i / 5) * 0.2, 1, 0.3, 1, 0, 0.3 * i, Math.PI / 2); U(pcs); }
  function charge() {
    if (st === "run" || st === "heat") finishRun(); ri++; st = "heat"; ts = 0; mx = 0; mc = 0; tcut = 0; cuts = []; purge = false; npc = 0; for (let i = 0; i < 10; i++) hide(pcs, i); U(pcs);
    X.note(`Цилиндрт ${CHG} г мөхлөг цэнэглэв — ${+P.Tb} °C-т 240 с урьдчилан халаана`); X.step(3);
  }
  function reproc() {
    if (cyc >= 8) { X.note("Хамгийн ихдээ 8 мөчлөг", true); return; } if (st !== "idle" && st !== "empty") finishRun();
    const p = pl(), Tb = +P.Tb, k = p.ks * Math.exp((Tb - p.Ts) / 35) * (Tb > p.Td ? 2.5 : 1); cyc++; fw = clamp(fw * (1 - k), 0.3, 2); ye = clamp(ye + (Tb > p.Td ? 0.25 : 0.06), 0, 1);
    const eff = p.ks < 0 ? "хөндлөн холбоо/салаалалт — MFI буурна" : "гинж тасарч MFI өснө", hot = Tb > p.Td ? " · ХЭТ ХАЛСАН — шарлалт, задрал" : "";
    X.note(`Бутлаад ${Tb} °C-т дахин хайлуулав (${cyc}-р мөчлөг): Mw ×${nf(1 - k, 3)} → ${eff}${hot}`, Tb > p.Td);
    stripM.color.copy(X.col(mixc(p.c, "#b45309", ye))); strM.color.copy(X.col(mixc(p.c, "#b45309", ye))); setChart(); X.step(4);
  }
  function doForm() {
    const E = Emod(Tch);
    if (melt || E < 0.08) { X.note("Хайлмал болсон — хэвэнд наалдаж урсав. Бага зэрэг хөргө", true); return; }
    if (E > 80) { X.note(`Хэт хатуу (E = ${nf(E, 0)} МПа) — хуудас хагарах/буцаж хавтгайрна. ${pl().Tm == null ? "Tg-ээс дээш" : "Tm-д ойртуулж"} халаа`, true); return; }
    form = 1; plugT = 1.2; X.step(2); X.note(`Хэвэнд дарж хэлбэржүүлэв (E = ${nf(E, 1)} МПа). Одоо хэвтэй нь хөргө`); dirty = true;
  }
  const g10 = gate(10), g4 = gate(4);
  function drawDev() {
    const E = Emod(Tch);
    cdev.scr.set([`${nf(Tch, 0)} °C → ${+P.Tc}`, `E ${E >= 100 ? nf(E, 0) : E >= 1 ? nf(E, 1) : nf(E, 3)} МПа`]);
    const sl = st === "heat" ? `халаалт ${Math.round(ts)}/240 с` : st === "run" ? `t ${Math.round(ts)} с · ${cuts.length} зүсэлт` : st === "empty" ? "цилиндр хоосон" : "бэлэн";
    mdev.scr.set([`${+P.Tb} °C · ${+P.ld} кг`, sl]);
    bal.scr.set(cuts.length ? `${cuts[cuts.length - 1][1].toFixed(3)} г` : "0.000 г");
  }
  function summary() {
    const p = pl(), tg = trans(p.Tg), tm = p.Tm != null ? trans(p.Tm) : null, std = mf.filter((m) => m[1] === p.Ts && m[2] === p.Ls), cy = new Set(mf.map((m) => m[0]));
    const tru = (m) => p.mfi * Math.exp(0) * fwAt(m[0]) ** -3.4, best = std.length ? std[std.length - 1] : null, err = best ? Math.abs(best[3] / tru(best) - 1) : NaN;
    const amOk = p.Tm == null && pE.some((q) => q[0] >= p.Tg + 60 && q[1] < 1);
    const r = verdict(`Термопластик ${esc(p.n)}`, [
      [pE.length >= 12, 10, `E(T)-г ${pE.length} температурт хэмжсэн (≥ 12)`],
      [tg == null ? 0 : Math.abs(tg - p.Tg) <= 8 ? 1 : Math.abs(tg - p.Tg) <= 15 ? 0.5 : 0, 20,
        `Tg = ${tg == null ? "тодорхойлоогүй (шилжилтийн хоёр талд ≤ 12 °C зайтай цэг хэрэгтэй)" : nf(tg, 0) + " °C"} ↔ лавлах ${p.Tg} °C`],
      [p.Tm != null ? (tm == null ? 0 : Math.abs(tm - p.Tm) <= 8 ? 1 : Math.abs(tm - p.Tm) <= 15 ? 0.5 : 0) : amOk, 15,
        p.Tm != null ? `Tm = ${tm == null ? "тодорхойлоогүй" : nf(tm, 0) + " °C"} ↔ лавлах ${p.Tm} °C` : `Аморф: Tg + 60 °C-аас дээш E &lt; 1 МПа — тодорхой Tm-гүй, аажим урсана`],
      [(fx >= 1 ? 0.67 : 0) + (fx >= 2 && rc >= 1 ? 0.33 : 0), 15, `Хэлбэржүүлж бэхэлсэн ${fx} удаа, дахин халааж сэргээсэн ${rc} удаа`],
      [Number.isFinite(err) && err <= 0.05, 20,
        `Стандарт нөхцөлийн (${p.Ts} °C / ${p.Ls} кг) MFI = ${best ? nf(best[3], 2) : "—"} г/10 мин${Number.isFinite(err) ? ` (загвар ${nf(tru(best), 2)}, алдаа ${nf(err * 100, 1)}%)` : ""}`],
      [cy.size >= 3 ? 1 : cy.size / 3, 20, `MFI-г ${cy.size} өөр мөчлөгт хэмжсэн (≥ 3)`]],
      `Дахин боловсруулалт: ${cyc} мөчлөг, Mw/Mw₀ ≈ ${nf(fw, 3)}. ` + (p.ks < 0 ? "Полиэтилен дахин хайлуулахад голдуу хөндлөн холбоо үүсч MFI буурдаг." :
        "Гинж тасарч (β-задрал, гидролиз) MFI өсдөг; η₀ ∝ Mw³·⁴ тул Mw/Mw₀ = (MFI₀/MFI)^(1/3.4)."));
    X.result(r.html); X.step(5);
  }
  const fwHist = [1]; const fwAt = (c) => fwHist[clamp(c | 0, 0, fwHist.length - 1)] ?? fw;

  const I = {
    title: "Термопластик: модуль E(T) → Tg ба Tm, хэлбэржүүлэх мөчлөг, хайлмалын урсах индекс (MFI)",
    goal: "Дулааны камерт <b>гурван цэгийн нугалалтын модулийг</b> −150…300 °C-т хэмжиж шилжилтийн температур <b>Tg</b> ба хайлах <b>Tm</b>-г тодорхойлох; " +
      "хуудсыг зөөлөн төлөвт <b>хэвэнд хэлбэржүүлж, хөргөж бэхжүүлэх, дахин халааж сэргээх</b> мөчлөгөөр термопластикийн дахин хэлбэржих чадварыг харуулах; " +
      "экструзийн пластометрээр <b>MFI</b>-г (г/10 мин) зүсэлт жинлэж хэмжих, <b>дахин боловсруулах</b> мөчлөг бүрийн дараа MFI хэрхэн өөрчлөгдөхийг судлах.",
    kit: ["Дулааны камер (халаагч, шингэн азотын хөргөлт), 3 цэгийн нугалалтын датчик (1 Н, 50 мм зай)", "Хэлбэржүүлэх хэв (пуансон)",
      "Экструзийн пластометр: цилиндр Ø 9.55 мм, матриц Ø 2.095 × 8.000 мм, ачаа 2.16 / 5 / 10 / 21.6 кг", "Аналитик жин (0.001 г), зүсэгч хутга, секундомер",
      "Мөхлөг: PE-LD, PE-HD, PP, PS, PLA (MFI, модулийн утга — сургалтын)"],
    theory: "<p><b>Модуль ба температур:</b> Tg-ээс доош аморф хэсэг шилэн (E ≈ 3 ГПа); Tg-д сегментийн хөдөлгөөн чөлөөлөгдөж E огцом буурна — аморф полимерт ≈ 1 МПа резин төст " +
      "тавцан, дараа нь урсалт; хагас талст полимерт талстууд модулийг Tm хүртэл барина (PE: Tg ≈ −110 °C, Tm 110–135 °C; PP: −10 / 165 °C; PS: Tg 100 °C, Tm байхгүй; PLA: 60 / 165 °C). " +
      "Хотойлт δ = F·L³/(48·E·I). Шилжилтийн температурыг log E муруйн огцом бууралтын дунд цэгээр тогтооно.</p>" +
      "<p><b>Хэлбэржүүлэх мөчлөг:</b> зөөлөн төлөвт (аморф — Tg-ээс дээш, хагас талст — Tm-д ойр) хэлбэрийг өгч, хэвтэй нь хөргөхөд гинжний чиглэл «хөлдөнө». " +
      "Чөлөөтэй дахин халаахад энтропийн уян харимхай чанараар хавтгай руу сэргэнэ (уян санамж) — термопластик олон удаа хэлбэржинэ.</p>" +
      "<p><b>MFI</b> = m̄·600/t (г/10 мин) — тогтоосон T ба ачааны дор матрицаар 10 минутад гарах хайлмалын масс; урсамтгай чанарын урвуу хэмжүүр. η₀ ∝ M<sub>w</sub><sup>3.4</sup> тул " +
      "MFI ∝ M<sub>w</sub><sup>−3.4</sup>; температурын нөлөө — Аррениус (E<sub>a</sub>), ачааны харьцаа MFI<sub>21.6</sub>/MFI<sub>2.16</sub> — тархалтын өргөнийг илтгэнэ. " +
      "Стандарт нөхцөл: PE 190 °C/2.16 кг, PP 230 °C/2.16 кг, PS 200 °C/5 кг, PLA 210 °C/2.16 кг. Дахин боловсруулахад PP, PLA, PS-ийн гинж тасарч MFI өсдөг, PE-д хөндлөн холбоо давамгайлж буурдаг.</p>",
    safety: "Цилиндр, матриц 190–300 °C — дулаан тэсвэртэй бээлий, хамгаалах шил; хайлмалын утас ба зүсэгч хутгыг гараар бүү барь. Шингэн азот (−196 °C) — криоген бээлий, нүүрний " +
      "хамгаалалт, агааржуулалттай өрөө (азот хүчилтөрөгчийг шахаж гаргана). PLA, PS-ийг задрах температураас дээш халаахад утаа, хорт уур ялгарна — татах шүүгээ.",
    steps: ["Полимерийг сонгож «Автомат скан» эсвэл камерын T-г тохируулж «Модуль хэмжих»-ээр E(T)-г бүртгэ", "Огцом бууралтын орчимд 5–10 °C-ийн алхамтай нэмж хэмжиж Tg, Tm-г нарийвчил",
      "Зөөлөн төлөвт «Хэвэнд дарах» → хөргөж бэхжүүл → дахин халааж сэргэхийг ажигла",
      "Цилиндрийг стандарт нөхцөлөөр цэнэглэж 240 с халаагаад экструдатыг ≥ 3 удаа зүсэж жинлэ — MFI-г тооцоол", "«Дахин боловсруулах» → MFI-г дахин хэмж (≥ 3 мөчлөг)", "«Дүгнэлт»"],
    params: [
      { k: "ply", n: "Полимер", opts: Object.keys(PLY).map((k) => [k, PLY[k].n]), v: "ldpe" },
      { k: "Tc", n: "Камерын температур", u: "°C", min: -150, max: 300, step: 5, v: 25 },
      { k: "Tb", n: "Пластометрийн цилиндрийн T", u: "°C", min: 150, max: 300, step: 5, v: 190 },
      { k: "ld", n: "Ачаа", opts: LDS.map((v) => [v, `${v} кг`]), v: 2.16 },
      { k: "ref", n: "Лавлах Tg, Tm-г графикт харуулах", bool: true, v: false },
      { k: "cv", n: "График", opts: [["E", "E(T) — модуль"], ["mfi", "MFI ↔ мөчлөг"]], v: "E" },
    ],
    actions: [{ k: "meas", n: "Модуль хэмжих", icon: "rec", pri: true }, { k: "scan", n: "Автомат скан (20 °C алхам)", icon: "timer" }, { k: "form", n: "Хэвэнд дарах", icon: "arrow" },
      { k: "mfi", n: "Цэнэглэж эхлүүлэх", icon: "play" }, { k: "cut", n: "Зүсэх", icon: "zap" }, { k: "rep", n: "Дахин боловсруулах", icon: "reset" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "T, °C", y: "E, МПа (лог)", type: "both", logy: true, series: [{ n: "E(T)" }] },
    cols: ["Хэмжилт", "T, °C", "Ачаа, кг", "Мөчлөг", "t, с", "m, г", "E, МПа / MFI, г/10 мин"],
    view: { pos: [0, 5.4, 12.6], target: [0, 1.8, 0] },
    reset() {
      seed = newSeed(); Tch = +P.Tc; scan = null; form = 0; melt = false; fx = 0; rc = 0; cyc = 0; fw = 1; ye = 0; pE = []; nm = 0; fwHist.length = 1;
      st = "idle"; ts = 0; mx = 0; mc = 0; tcut = 0; cuts = []; purge = false; mf = []; ri = 0; npc = 0; for (let i = 0; i < 10; i++) hide(pcs, i); U(pcs);
      stripM.color.copy(X.col(pl().c)); strM.color.copy(X.col(pl().c)); stripShape(); setChart(); X.clearRows(); X.result(null);
    },
    onParam(k, v) {
      if (k === "ply") { const p = pl(); X.setParam("Tb", p.Ts); X.setParam("ld", p.Ls); pE = []; form = 0; melt = false; fx = 0; rc = 0; cyc = 0; fw = 1; ye = 0; fwHist.length = 1; mf = [];
        st = "idle"; cuts = []; mx = mc = tcut = ts = 0; stripM.color.copy(X.col(p.c)); strM.color.copy(X.col(p.c)); setChart(); X.step(0); }
      if (k === "Tc") { scan = null; X.step(1); } if (k === "cv" || k === "ref") setChart();
      if (k === "Tb" && st === "run") X.note("Цилиндрийн T өөрчлөгдөв — тогтворжих хүртэл зүсэлт найдваргүй", true);
      dirty = true; void v;
    },
    onAction(k) {
      if (k === "meas") { if (scan) { X.note("Скан явагдаж байна", true); return; } if (Math.abs(Tch - +P.Tc) > 2) { X.note("Камерын температур тогтворжоогүй — хүлээ", true); return; }
        if (recE(Math.round(Tch / 5) * 5)) X.step(0); }
      else if (k === "scan") { scan = { T: -150, next: -150 }; X.setParam("cv", "E"); setChart(); X.note("Скан −150 → 290 °C (20 °C алхам)"); }
      else if (k === "form") doForm();
      else if (k === "mfi") charge();
      else if (k === "cut") cut();
      else if (k === "rep") { reproc(); fwHist[cyc] = fw; }
      else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); const p = pl();
      if (scan) { scan.T += dt * 40; Tch = scan.T; if (scan.T >= scan.next) { recE(scan.next); scan.next += 20; } if (scan.next > 290) { X.setParam("Tc", 290); Tch = 290; scan = null;
        X.note("Скан дууслаа — огцом бууралтын орчимд нарийвчилж хэмж"); } }
      else Tch += (+P.Tc - Tch) * (1 - Math.exp(-dt * 1.6));
      const E = Emod(Tch);
      if (!melt && E < 0.08) { melt = true; form = 0; X.note("Хуудас хайлж урсав (E < 0.1 МПа)", true); }
      else if (melt && E > 150) { melt = false; form = 0; X.note("Хайлмал хөрж хатуурав — хавтгай хэвэнд дахин цутгасан мэт (дахин хэлбэржинэ)"); }
      if (form === 1 && E > 150) { form = 2; fx++; X.note("Хэлбэр бэхжив — гинжний чиглэл «хөлдсөн»"); X.step(2); }
      else if (form === 2 && E < 30) { form = 0; rc++; X.note("Дахин халаахад хавтгай руу сэргэв — уян санамж; дахин хэлбэржүүлж болно"); }
      if (st === "heat" || st === "run") { const sd = dt * TS; ts += sd;
        if (st === "heat" && ts >= 240) { st = "run"; ts = 0; tcut = 0; mc = 0; X.note("Ачааг тавьж поршенийг суллав — экструз эхэллээ"); }
        else if (st === "run") { mx += (mfiT() / 600) * sd * (1 + 0.01 * Math.sin(ts * 0.7)); if (mx >= CHG - 0.5) { finishRun(); st = "empty"; X.note("Цилиндр хоосорлоо — дахин цэнэглэ"); } } }
      plugT = Math.max(0, plugT - dt); knifeT = Math.max(0, knifeT - dt);
      plug.position.y = CY + 1.7 - 1.0 * Math.sin((Math.PI * clamp(plugT, 0, 1.2)) / 1.2); knife.position.x = MX + 0.3 - 0.45 * Math.sin((Math.PI * knifeT) / 0.4);
      frost.opacity = clamp(-Tch / 300, 0, 0.35); heatM.emissiveIntensity = clamp((Tch - 30) / 220, 0, 1) * 1.8; jackM.emissiveIntensity = clamp((+P.Tb - 100) / 200, 0, 1) * 1.4 * (st === "idle" ? 0.4 : 1);
      probe.position.y = CY + 0.62 - clamp((390 / E) * 0.004, 0, 0.35) * (melt ? 0 : 1);
      const used = st === "run" || st === "empty" ? clamp(mx / CHG, 0, 1) : 0; pis.position.y = DIEY + 2.35 - 1.6 * used;
      const nw = [1, 2, 3, 5][LDS.indexOf(+P.ld)] ?? 1; wts.forEach((w, i) => (w.visible = i < nw));
      strand.visible = st === "run" && mx - mc > 1e-4; strand.scale.y = clamp((mx - mc) * 3.2, 0.001, 0.82);
      if (g10(dt)) stripShape(); if (g4(dt) || dirty) { dirty = false; drawDev(); } void p;
    },
    read() {
      const E = Emod(Tch), v = mfiNow();
      return [["Камерын T", nf(Tch, 0), "°C"], ["E (3 цэгийн нугалалт)", E >= 100 ? nf(E, 0) : E >= 1 ? nf(E, 1) : nf(E, 3), "МПа"],
        ["Хотойлт δ (1 Н)", melt ? "урсана" : nf(Math.min(390 / E, 99), 3), melt ? "" : "мм"], ["Хуудас", stateTxt()],
        ["Пластометр", st === "heat" ? `халааж ${Math.round(ts)}/240 с` : st === "run" ? `экструз ${Math.round(ts)} с` : st === "empty" ? "хоосон" : "бэлэн"],
        ["Гарсан масс", nf(mx, 3), "г"], ["MFI (одоогийн ажиллалт)", cuts.length ? nf(v, 3) : "—", "г/10 мин"], ["Мөчлөг · Mw/Mw₀", `${cyc} · ${nf(fw, 3)}`]];
    },
    busy: () => !!scan || st === "heat" || st === "run" || plugT > 0,
    snap: () => ({ sd: seed, tc: +Tch.toFixed(3), sc: scan ? [+scan.T.toFixed(3), scan.next] : null, fm: form, ml: melt, fx, rc, cyc, fw: +fw.toFixed(6), ye: +ye.toFixed(4),
      fh: fwHist.map((v) => +(+v).toFixed(6)), pE: pE.map((q) => q.slice()), nm, st, ts: +ts.toFixed(3), mx: +mx.toFixed(6), mc: +mc.toFixed(6), tcut: +tcut.toFixed(3),
      cuts: cuts.map((c) => c.slice()), pg: purge, mf: mf.map((m) => m.slice()), ri, npc }),
    load(s) {
      if (!s || typeof s !== "object") return; const p = pl();
      seed = int(s.sd, 1, 4294967295, seed); Tch = num(s.tc, -150, 300, Tch); scan = Array.isArray(s.sc) ? { T: num(s.sc[0], -150, 300, -150), next: int(s.sc[1], -150, 310, -150) } : null;
      form = int(s.fm, 0, 2, 0); melt = s.ml === true; fx = int(s.fx, 0, 999, 0); rc = int(s.rc, 0, 999, 0); cyc = int(s.cyc, 0, 8, 0); fw = num(s.fw, 0.3, 2, 1); ye = num(s.ye, 0, 1, 0);
      fwHist.length = 0; arr(s.fh, 9).forEach((v) => fwHist.push(num(v, 0.3, 2, 1))); if (!fwHist.length) fwHist.push(1);
      pE = arr(s.pE, 60).filter(Array.isArray).map((q) => [int(q[0], -150, 300, 25), num(q[1], 1e-4, 1e5, 1)]); nm = int(s.nm, 0, 1e6, 0);
      st = oneOf(s.st, ["idle", "heat", "run", "empty"], "idle"); ts = num(s.ts, 0, 1e5, 0); mx = num(s.mx, 0, CHG, 0); mc = num(s.mc, 0, CHG, 0); tcut = num(s.tcut, 0, 1e5, 0);
      cuts = arr(s.cuts, 12).filter(Array.isArray).map((c) => [num(c[0], 0, 1e5, 1), num(c[1], 0, CHG, 0)]); purge = s.pg === true;
      mf = arr(s.mf, 20).filter(Array.isArray).map((m) => [int(m[0], 0, 8, 0), int(m[1], 150, 300, 190), num(m[2], 2.16, 21.6, 2.16), num(m[3], 0, 1e5, 0), int(m[4], 0, 99, 0)]);
      ri = int(s.ri, 0, 1e6, 0); npc = int(s.npc, 0, 1e6, 0); for (let i = 0; i < 10; i++) { if (i < Math.min(10, npc)) put3(pcs, i, MX - 0.3 + (i % 5) * 0.14, 0.24, 0.1 + Math.floor(i / 5) * 0.2, 1, 0.3, 1, 0,
        0.3 * i, Math.PI / 2); else hide(pcs, i); } U(pcs);
      stripM.color.copy(X.col(mixc(p.c, "#b45309", ye))); strM.color.copy(X.col(mixc(p.c, "#b45309", ye))); stripShape(); setChart(); dirty = true;
    },
    dispose() { sGeo.dispose(); sg.dispose(); },
  };
  return I;
};

/* ======================= thset — эпокси хатууруулалт: стехиометр, кинетик, гельжилт, сүлжээ ======================= */
M.thset = (X) => {
  const P = X.p, EEW = 187, DH = 105000, CP = 1.8, TG0 = -35, LAM = 0.4, EA = 55000;
  // AHEW — тооцоолсон (M/идэвхт H-ийн тоо f): TETA 146.2/6, IPDA 170.3/4, ПОП-диамин ≈ 230/4; Tg∞, k₂₅, ν — сургалтын утга
  const HD = {
    teta: { n: "Триэтилентетрамин (TETA)", s: "TETA", ahew: 24.4, f: 6, tg: 125, k: 0.005, nu: 3200 },
    ipda: { n: "Изофорондиамин (IPDA)", s: "IPDA", ahew: 42.6, f: 4, tg: 155, k: 0.0008, nu: 2600 },
    pea: { n: "Полиоксипропилендиамин (M ≈ 230)", s: "ПОП-диамин", ahew: 60, f: 4, tg: 88, k: 0.00025, nu: 1400 },
  };
  const HK = Object.keys(HD), SK = ["шингэн — урсана", "утас татна (гельжих ойр)", "гель — уян, утас татахгүй", "хатуу (шилжсэн)"];
  let seed = 1, mixd = false, ov = false, t = 0, a = 0, Tk = 25, Tmax = 25, tgel = NaN, b = { h: "teta", mr: 100, phr: 13 }, hs = [], sk = [], nw = null, cp = null, warn = false, ct = 0, nextH = 0, dx = 0, gb = null;
  const hd = () => HD[b.h] || HD.teta, mh = () => (b.mr * b.phr) / 100;
  const rr0 = () => (b.phr * EEW) / (100 * hd().ahew), amax = () => Math.min(1, rr0()), agel = () => Math.sqrt(rr0() / (hd().f - 1));
  // Флори–Стокмайер (f_E = 2): α_гель ≤ α_max ⇔ 1/(f − 1) ≤ r ≤ f − 1
  const gelOK = () => agel() <= amax() + 1e-9, tgInf = () => Math.max(TG0 + 20, hd().tg - 160 * Math.abs(1 - rr0()) ** 1.2);
  const TgOf = (al) => { const p = clamp(al / amax(), 0, 1); return TG0 + (tgInf() - TG0) * ((LAM * p) / (1 - (1 - LAM) * p)); };
  const Tenv = () => (ov ? +P.Tc : 25);
  function rate(al, T) {
    const h = hd(), k1 = h.k * Math.exp((-EA / RG) * (1 / (T + 273.15) - 1 / 298.15)), fd = 1 / (1 + Math.exp((TgOf(al) - T - 10) / 4));
    return (k1 + 5 * k1 * al) * Math.max(0, amax() - al) ** 1.5 * fd;
  }
  function visc() { if (a >= agel() && gelOK()) return Infinity; const ag = gelOK() ? agel() : 1.2; return 1.2 * Math.exp(6000 * (1 / (Tk + 273.15) - 1 / 298.15)) * (ag / Math.max(1e-4, ag - a)) ** 2.2; }

  /* ---- 3D ---- */
  const BX = -4.1, OX = -1.3, NX = 1.3, HX = 3.6;
  const bal = X.device({ w: 1.7, h: 0.45, d: 1.5, screen: { w: 1.0, h: 0.24, y: 0.27, px: 256 } }); X.add(bal.g, BX, 0, 0.4); X.tag(bal.g, "Техникийн жин (0.01 г)");
  X.add(X.bottle({ label: "DGEBA", color: "#b45309", h: 1.0, r: 0.3 }), BX - 1.0, 0, -1.5); X.add(X.bottle({ label: "Амин", color: "#1e3a8a", h: 0.85, r: 0.26 }), BX - 0.2, 0, -2.1);
  const cup = X.vessel("beaker", { r: 0.42, h: 0.95, color: "#f59e0b", op: 0.85, level: 0 }); X.add(cup.g, BX, 0.46, 0.4); X.tag(cup.g, "Холих аяга (полипропилен, 400 мл)");
  const stick = X.add(X.box(0.04, 1.2, 0.08, "#d6b07a", { r: 0.8 }), BX + 0.2, 0.5, 0.4); stick.rotation.z = -0.25; X.tag(stick, "Модон савх — гельжилтийг шалгана");
  X.add(X.rbox(2.6, 2.3, 1.9, 0.1, "#475569", { r: 0.5, m: 0.2 }), OX, 0, -0.1);
  const ovIn = own(X, "#1f2937", { e: "#ff5a1f", ei: 0 }); X.add(X.box(2.2, 1.8, 0.05, ovIn), OX, 0.25, -0.95);
  const door = X.add(X.box(2.1, 1.7, 0.04, X.glass()), OX, 0.3, 0.86); door.renderOrder = 2; X.tag(door, "Хатууруулах зуух (25–180 °C)");
  const tcd = X.device({ w: 1.7, h: 0.75, d: 0.5, label: "Термопар", labelY: 0.13, screen: { w: 1.45, h: 0.42, y: 0.48, px: 320 } }); X.add(tcd.g, OX, 2.3, -0.4);
  X.label("Зуух", [OX, 3.3, -0.4]);
  const smoke = bubbler(X, cup.g, 24, { y0: 0.9, y1: 2.4, r: 0.25, size: 0.07, speed: 0.6, color: "#9ca3af", k: 3 });
  // сүлжээний загвар
  const NRm = LOW() ? 22 : 34, NAm = 40, ncube = new T.Group(); ncube.position.set(NX, 2.9, -1.6); X.g.add(ncube);
  X.add(X.cyl(0.05, 0.05, 1.7, "#94a3b8", { m: 0.7 }), NX, 0, -1.6); X.add(X.cyl(0.5, 0.55, 0.08, "#334155"), NX, 0, -1.6);
  ncube.add(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2.3, 2.3, 2.3)), new T.LineBasicMaterial({ color: X.col("#94a3b8"), transparent: true, opacity: 0.6 })));
  const rRod = imesh(X, rodG(6), own(X, "#ffffff", { r: 0.5 }), NRm, ncube), rEnd = imesh(X, new T.SphereGeometry(1, 8, 6), own(X, "#ffffff"), NRm * 2, ncube);
  const aN = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#ffffff"), NAm, ncube), bnd = imesh(X, rodG(5), own(X, "#ffffff", { e: "#f59e0b", ei: 0.3 }), NRm * 2, ncube, "#facc15");
  X.tag(rRod, "Эпокси давирхайн молекул (2 эпокси бүлэг — улаан үзүүр)"); X.tag(aN, "Амин хатууруулагч (идэвхт H — цэнхэр зангилаа)"); X.tag(bnd, "Үүссэн C–N холбоо");
  const lblN = X.label("", [NX, 4.35, -1.6]);
  let net = null, shownK = -1;
  function buildNet() {
    const R = rng(mixS(seed, 77)), r = rr0(), fa = hd().f, nr = NRm, na = clamp(Math.round((2 * nr * r) / fa), 1, NAm), Rp = [], Ep = [], Ap = [];
    X.tag(aN, `Амин хатууруулагч ${hd().s} (${fa} идэвхт H — цэнхэр зангилаа)`);
    for (let i = 0; i < nr; i++) { const c = [(R() - 0.5) * 1.9, (R() - 0.5) * 1.9, (R() - 0.5) * 1.9], u = 2 * R() - 1, ph = TAU * R(), q = Math.sqrt(1 - u * u), d = [q * Math.cos(ph) * 0.2, q * Math.sin(ph) * 0.2,
      u * 0.2];
      Rp.push(c); Ep.push([c[0] - d[0], c[1] - d[1], c[2] - d[2]], [c[0] + d[0], c[1] + d[1], c[2] + d[2]]); }
    for (let i = 0; i < na; i++) Ap.push([(R() - 0.5) * 2, (R() - 0.5) * 2, (R() - 0.5) * 2]);
    const ord = Ep.map((_, i) => i); for (let i = ord.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [ord[i], ord[j]] = [ord[j], ord[i]]; }
    const free = new Array(na).fill(fa), seq = [];
    for (const e of ord) { let best = -1, bd = 0.95 * 0.95; for (let k = 0; k < na; k++) { if (!free[k]) continue; const dx = Ep[e][0] - Ap[k][0], dy = Ep[e][1] - Ap[k][1], dz = Ep[e][2] - Ap[k][2], d2 = dx * dx +
      dy * dy + dz * dz; if (d2 < bd) { bd = d2; best = k; } }
      if (best >= 0) { free[best]--; seq.push([e, best]); } }
    net = { nr, na, Rp, Ep, Ap, seq }; shownK = -1;
    for (let i = 0; i < NRm; i++) { if (i < nr) rod(rRod, i, Ep[2 * i][0], Ep[2 * i][1], Ep[2 * i][2], Ep[2 * i + 1][0], Ep[2 * i + 1][1], Ep[2 * i + 1][2], 0.045); else hide(rRod, i); }
    for (let i = 0; i < NAm; i++) { if (i < na) put(aN, i, Ap[i][0], Ap[i][1], Ap[i][2], 0.1, 0.1, 0.1); else hide(aN, i); }
    U(rRod); U(aN); drawNet();
  }
  function drawNet() {
    if (!net) { for (let i = 0; i < NRm; i++) hide(rRod, i); for (let i = 0; i < NAm; i++) hide(aN, i); for (let i = 0; i < NRm * 2; i++) { hide(rEnd, i); hide(bnd, i); } U(rRod); U(aN); U(rEnd); U(bnd); lblN.set("");
      return; }
    const k = Math.min(net.seq.length, Math.round(a * 2 * net.nr)); if (k === shownK) return; shownK = k;
    const { nr, na, Ep, Ap, seq } = net, pa = Array.from({ length: nr + na }, (_, i) => i), f = (x) => { while (pa[x] !== x) x = pa[x] = pa[pa[x]]; return x; };
    const used = new Uint8Array(2 * nr);
    for (let i = 0; i < 2 * NRm; i++) { if (i < k) { const [e, ak] = seq[i]; used[e] = 1; rod(bnd, i, Ep[e][0], Ep[e][1], Ep[e][2], Ap[ak][0], Ap[ak][1], Ap[ak][2], 0.025); pa[f(e >> 1)] = f(nr + ak); } else hide(bnd,
      i); }
    const cnt = new Map(); for (let i = 0; i < nr + na; i++) { const r = f(i); cnt.set(r, (cnt.get(r) || 0) + 1); }
    let big = -1, bc = 0; cnt.forEach((v, r) => { if (v > bc) { bc = v; big = r; } }); const frac = bc / (nr + na), gel = frac >= 0.5 && k > 0;
    const cG = X.col("#f97316"), cR = X.col("#64748b"), cA = X.col("#2563eb"), cE = X.col("#dc2626"), cU = X.col("#cbd5e1");
    for (let i = 0; i < nr; i++) rRod.setColorAt(i, gel && f(i) === big ? cG : cR);
    for (let i = 0; i < na; i++) aN.setColorAt(i, gel && f(nr + i) === big ? cG : cA);
    for (let i = 0; i < 2 * NRm; i++) { if (i < 2 * nr) { put(rEnd, i, Ep[i][0], Ep[i][1], Ep[i][2], 0.065, 0.065, 0.065); rEnd.setColorAt(i, used[i] ? cU : cE); } else hide(rEnd, i); }
    U(rRod); U(aN); U(rEnd); U(bnd); lblN.set(`Холбоо ${k}/${2 * nr} · хамгийн том бөөгнөрөл ${Math.round(frac * 100)}%${gel ? " — нэвт сүлжээ (гель)" : ""}`);
  }
  // 250 °C-ийн харьцуулалт
  const hp = X.hotplate({ color: "#f8fafc" }); hp.g.scale.set(0.8, 0.8, 0.8); X.add(hp.g, HX, 0, 0.9); X.tag(hp.g, "Халаагч 250 °C");
  const psB = X.add(X.box(0.8, 0.2, 0.3, "#bfdbfe", { r: 0.2, op: 0.85 }), HX - 0.45, hp.topY * 0.8, 0.9); X.tag(psB, "Термопластик: полистирол");
  const epM = own(X, "#d97706", { r: 0.25 }), epB = X.add(X.box(0.8, 0.2, 0.3, epM), HX + 0.45, hp.topY * 0.8, 0.9); X.tag(epB, "Хатууруулсан эпокси");
  X.label("250 °C: термопластик ↔ термореактив", [HX, 1.3, 0.9]);
  const dma = X.device({ w: 1.4, h: 0.9, d: 0.8, label: "DMA", labelY: 0.15, screen: { w: 1.15, h: 0.42, y: 0.58, px: 320 } }); X.add(dma.g, 1.0, 0, 1.6);
  X.tag(dma.g, "Динамик механик шинжилгээ: Tg + 40 °C-т резин модуль E′");

  function placeCup() {
    const lv = mixd ? clamp((b.mr + mh()) / 1.16 / 400, 0.04, 0.95) : 0; cup.setLevel(lv);
    if (ov) cup.g.position.set(OX, 0.08, -0.1); else cup.g.position.set(BX, 0.46, 0.4);
    stick.visible = !ov; cup.setColor(mixc("#fbbf24", "#9a3412", clamp(a * 0.8 + (dx > 120 ? 0.3 : 0), 0, 1)), a >= agel() && gelOK() ? 0.97 : 0.85);
  }
  function addH() { hs.push([+t.toFixed(2), +(a * 100).toFixed(2), +Tk.toFixed(2), +TgOf(a).toFixed(2)]); if (hs.length > 160) hs = hs.filter((_, i) => i % 2 === 0 || i === hs.length - 1); }
  function setChart() {
    const ag = gelOK() ? agel() * 100 : null;
    if (P.cv === "T") X.chartCfg({ x: "t, мин", y: "T, °C", type: "line", xr: null, yr: null, lines: ov ? [{ y: +P.Tc, n: "Зуух", c: "#64748b" }] : [], series: [{ n: "T дээж", c: "#dc2626" }, { n: "Tg(α)",
      c: "#7c3aed" }] });
    else X.chartCfg({ x: "t, мин", y: "α, %", type: "line", xr: null, yr: [0, 100], lines: mixd && ag != null ? [{ y: +ag.toFixed(1), n: "α гель", c: "#e11d48" }] : [], series: [{ n: "Эпокси хувирал α",
      c: "#2563eb" }, { n: "", c: "#ffffff" }] });
    plot();
  }
  function plot() { if (P.cv === "T") { X.plotSet(0, hs.map((h) => [h[0], h[2]])); X.plotSet(1, hs.map((h) => [h[0], h[3]])); } else { X.plotSet(0, hs.map((h) => [h[0], h[1]])); X.plotSet(1, []); } }
  function mix() {
    b = { h: oneOf(P.hd, HK, "teta"), mr: +P.mr, phr: +P.phr }; mixd = true; ov = false; t = 0; a = 0; Tk = 25; Tmax = 25; tgel = NaN; hs = []; sk = []; nw = null; nextH = 0; dx = 0; gb = null; addH(); buildNet();
    const r = rr0(); X.row(["Холих", hd().s, b.phr, rv(r, 3), 25, 0, 0, rv(TgOf(0), 0), `m = ${nf(b.mr + mh(), 1)} г`]); X.step(0); setChart(); placeCup();
    X.note(`Холив: ${nf(b.mr, 0)} г давирхай + ${nf(mh(), 2)} г ${hd().s} (r = ${nf(r, 3)})${!gelOK() ? " — ЭНЭ ХАРЬЦААГААР ГЕЛЬЖИХГҮЙ" : ""}`, !gelOK());
  }
  function stickTest() {
    if (!mixd) { X.note("Эхлээд холимог бэлтгэ", true); return; }
    const c = a < 0.85 * agel() || !gelOK() ? 0 : a < agel() ? 1 : TgOf(a) >= Tk ? 3 : 2, pv = sk.length ? sk[sk.length - 1] : null;
    if (pv && pv[1] <= 1 && c >= 2) gb = [pv[0], +t.toFixed(2)];
    sk.push([+t.toFixed(2), c]); if (sk.length > 30) sk.shift();
    X.row(["Модоор шалгах", hd().s, b.phr, rv(rr0(), 3), rv(Tk, 1), rv(t, 1), rv(a * 100, 1), rv(TgOf(a), 0), SK[c]]); X.step(2); X.note(`t = ${nf(t, 1)} мин: ${SK[c]}`);
  }
  function gelEst() {
    let best = gb ? gb.slice() : null; if (!best) for (let i = 1; i < sk.length; i++) if (sk[i - 1][1] <= 1 && sk[i][1] >= 2) best = [sk[i - 1][0], sk[i][0]];
    return best ? { t: (best[0] + best[1]) / 2, u: (best[1] - best[0]) / 2, lo: best[0], hi: best[1] } : null;
  }
  function dmaMeas() {
    if (!mixd || !gelOK() || a < agel()) { X.note("Гельжээгүй — резин модуль хэмжих боломжгүй (зуурамтгай шингэн)", true); return; }
    const h = hd(), r = rr0(), phi = ((a - agel()) / Math.max(1e-6, amax() - agel())) ** 1.8 * clamp(1 - 1.5 * Math.abs(1 - r), 0.1, 1), Td = TgOf(a) + 40;
    const nu = h.nu * phi * (1 + 0.03 * rng(mixS(seed, 3100 + sk.length + Math.round(t))).g()), E = (3 * nu * RG * (Td + 273.15)) / 1e6, Mc = (1160 / Math.max(nu, 1e-6)) * 1000;
    nw = [+E.toFixed(3), +nu.toFixed(1), +Mc.toFixed(0), +(a * 100).toFixed(1)];
    X.row(["DMA (Tg + 40 °C)", h.s, b.phr, rv(r, 3), rv(Td, 0), rv(t, 1), rv(a * 100, 1), rv(TgOf(a), 0), `E′ = ${nf(E, 1)} МПа · ν = ${nf(nu, 0)} моль/м³ · Mc = ${nf(Mc, 0)} г/моль`]);
    X.step(3); X.note(`ν = E′/(3RT) = ${nf(nu, 0)} моль/м³, Mc = ρ/ν = ${nf(Mc, 0)} г/моль`);
  }
  function heatTest() {
    if (!mixd) { X.note("Эхлээд эпокси дээж бэлтгэ", true); return; }
    const ok = gelOK() && a >= agel(); cp = { ok }; ct = 0.001; hp.set(1); psB.scale.set(1, 1, 1); epB.scale.set(1, 1, 1); epM.color.copy(X.col("#d97706"));
    X.row(["Халаах 250 °C", hd().s, b.phr, rv(rr0(), 3), 250, rv(t, 1), rv(a * 100, 1), rv(TgOf(a), 0), ok ? "PS зөөлөрч урсав · эпокси хэлбэрээ хадгалав" : "PS урсав · эпокси ч урсав (гельжээгүй)"]);
    X.step(4);
  }
  function summary() {
    const st = (HD[b.h] || HD.teta).ahew * 100 / EEW, dev = Math.abs(b.phr / st - 1), ge = gelEst();
    const gOk = ge && Number.isFinite(tgel) && tgel >= ge.lo - 1e-6 && tgel <= ge.hi + 1e-6 && ge.u <= 0.2 * tgel;
    const full = mixd && a >= 0.95 * amax() && TgOf(a) >= tgInf() - 10;
    const r = verdict("Эпокси хатууруулалт", [
      [!mixd ? 0 : dev <= 0.05 ? 1 : dev <= 0.1 ? 0.5 : 0, 20, `phr = ${nf(b.phr, 1)} ↔ стехиометр ${nf(st, 1)} (AHEW·100/EEW = ${nf(hd().ahew, 1)}·100/${EEW}); r = ${nf(rr0(), 3)}`],
      [gOk ? 1 : ge ? 0.5 : 0, 20,
        `Гельжих хугацаа: ${ge ? `${nf(ge.lo, 1)}–${nf(ge.hi, 1)} мин (≈ ${nf(ge.t, 1)})` : "модоор шалгаж тогтоогоогүй"}` +
        ` · загвар ${Number.isFinite(tgel) ? nf(tgel, 1) + " мин" : "—"} (α гель = ${nf(agel() * 100, 1)}%)`],
      [full, 20, `Бүрэн хатуурал: α = ${nf(a * 100, 1)}% / ${nf(amax() * 100, 0)}%, Tg = ${nf(TgOf(a), 0)} °C ↔ Tg∞ ${nf(tgInf(), 0)} °C` +
        (!full && mixd && TgOf(a) >= Tenv() - 2 ? " — шилжилтээр зогссон: Tg∞-ээс дээш нэмэлт хатууруул" : "")],
      [!!nw, 15, nw ? `Сүлжээний нягт ν = ${nf(nw[1], 0)} моль/м³, Mc = ${nf(nw[2], 0)} г/моль (E′ = ${nf(nw[0], 1)} МПа)` : "Сүлжээний нягтыг хэмжээгүй"],
      [cp ? (cp.ok ? 1 : 0.5) : 0, 15, cp ? (cp.ok ? "250 °C-т термопластик урсаж, термореактив хэлбэрээ хадгалав" : "Харьцуулсан боловч эпокси гельжээгүй байв") : "Халаах харьцуулалт хийгээгүй"],
      [!mixd ? 0 : dx < 40 ? 1 : dx < 75 ? 0.5 : 0, 10, `Экзотерм: оргил ${nf(Tmax, 0)} °C, орчноосоо ${nf(dx, 0)} °C илүү халсан (&lt; 40 °C — хяналттай)`]],
      `Флори–Стокмайер: α<sub>гель</sub> = √(r/((f<sub>A</sub> − 1)(f<sub>E</sub> − 1))) = √(r/${hd().f - 1}) (${hd().s}: f<sub>A</sub> = ${hd().f}, f<sub>E</sub> = 2; ` +
      `гельжих муж ${nf(1 / (hd().f - 1), 2)} ≤ r ≤ ${hd().f - 1}). Сүлжээ үүссэний дараа дээж дахин хайлахгүй — термореактив.`);
    X.result(r.html); X.step(5);
  }
  const g4 = gate(4), g8 = gate(8);
  function drawScr() {
    tcd.scr.set([`дээж ${nf(Tk, 1)} °C`,
      ov ? `зуух ${+P.Tc} °C · ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}` : `ширээ 25 °C · ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`]);
    bal.scr.set(mixd && !ov ? `${(b.mr + mh()).toFixed(2)} г` : "0.00 г");
    dma.scr.set(nw ? [`E′ ${nf(nw[0], 1)} МПа`, `ν ${nf(nw[1], 0)}`] : ["E′ —", "дээж хүлээж байна"]);
  }

  const I = {
    title: "Эпокси давирхайг хатууруулах: стехиометр, гельжих цэг, шилжилт, сүлжээний нягт",
    goal: "Бисфенол А-ийн диглицидил эфирийг (DGEBA, EEW 187 г/экв) амин хатууруулагчтай <b>стехиометрийн харьцаагаар</b> холиж хатууруулах; эпокси бүлгийн хувирал α, " +
      "экзотерм, зуурамтгай чанарыг хянаж <b>гельжих хугацааг</b> модоор шалгаж тогтоох; хатуурах температур ба <b>шилжилтийн (витрификац)</b> нөлөөг судлах; " +
      "резин модулиас <b>сүлжээний нягт</b> ν ба Mc-г тооцох; 250 °C-т термопластиктай харьцуулж сүлжээ дахин хайлдаггүйг харуулах.",
    kit: ["DGEBA эпокси давирхай (EEW 187 г/экв, ρ ≈ 1.16 г/см³)", "Хатууруулагч: TETA (AHEW 24.4), IPDA (AHEW 42.6), полиоксипропилендиамин M ≈ 230 (AHEW ≈ 60)",
      "Техникийн жин 0.01 г, полипропилен аяга 400 мл, модон савх", "Хатууруулах зуух 25–180 °C, термопар", "DMA (резин модуль), халаагч 250 °C, полистирол савх (харьцуулалт)"],
    theory: "<p><b>Стехиометр:</b> нэг эпокси бүлэгт нэг идэвхт N–H. phr = AHEW·100/EEW (TETA: 24.4·100/187 ≈ 13). r = (m<sub>h</sub>/AHEW)/(m<sub>r</sub>/EEW); r &lt; 1 үед эпокси бүрэн урвалд орохгүй, " +
      "r ≠ 1 бол сүлжээ сул, Tg∞ буурна.</p><p><b>Кинетик (Камал, автокатализ):</b> dα/dt = (k₁ + k₂α)(α<sub>max</sub> − α)<sup>1.5</sup>·f<sub>d</sub>, k = A·e<sup>−Ea/RT</sup> (Ea ≈ 55 кДж/моль); " +
      "үүсэх OH бүлэг урвалыг хурдасгана. Урвалын дулаан ≈ 105 кДж/моль эпокси — их масстай аяганд дулаан гарч чадахгүй хурдасна (экзотерм, «дулааны гүйлт»).</p>" +
      "<p><b>Гельжилт (Флори–Стокмайер):</b> f<sub>A</sub> — амины идэвхт H-ийн тоо (TETA 6; IPDA, ПОП-диамин 4), f<sub>E</sub> = 2: " +
      "α<sub>гель</sub> = √(r/(f<sub>A</sub> − 1)) — r = 1 үед TETA ≈ 0.45, диамин ≈ 0.58; зуурамтгай чанар төгсгөлгүй болж, нэвт сүлжээ үүснэ. " +
      "r &lt; 1/(f<sub>A</sub> − 1) эсвэл r &gt; f<sub>A</sub> − 1 бол α<sub>гель</sub> &gt; α<sub>max</sub> — гельжихгүй. " +
      "<b>Шилжилт:</b> Tg(α) өсч (ДиБенедетто: (Tg − Tg₀)/(Tg∞ − Tg₀) = λα/(1 − (1 − λ)α), λ ≈ 0.4) хатуурах температурт хүрэхэд урвал диффузээр бараг зогсоно — бүрэн хатуурахад " +
      "Tg∞-ээс дээш нэмэлт хатууруулалт хэрэгтэй.</p><p><b>Сүлжээний нягт:</b> резин уян харимхайн онол E′ = 3νRT (Tg-ээс дээш), M<sub>c</sub> = ρ/ν. Хөндлөн холбоостой тул " +
      "термореактив дахин хайлахгүй, уусахгүй — халаахад задарна; термопластик зөөлөрч урсана. Tg∞, k, ν — сургалтын утга.</p>",
    safety: "Амин хатууруулагч идэмхий, арьс мэдрэгшүүлнэ (харшил); эпокси давирхай арьсны харшил үүсгэнэ — нитрил бээлий, хамгаалах шил, агааржуулалт. 100 г-аас их холимгийг " +
      "өндөр идэвхтэй хатууруулагчтай нэг аяганд бүү үлдээ: экзотерм 200 °C-аас давж утаа, хорт уур, гал гарч болно — нимгэн давхаргаар асга, хүйтэн усны ванн бэлэн байлга. " +
      "Хатуураагүй үлдэгдлийг хог руу бүү хий — бага хэмжээгээр бүрэн хатууруулж хая.",
    steps: ["Хатууруулагчийн AHEW-ээс стехиометрийн phr-ийг тооцоолж тохируулаад «Холих»", "Зуухны температурыг сонгож «Зууханд хийх» (эсвэл тасалгааны температурт үлдээ)",
      "Тогтмол хугацаанд «Модоор шалгах» — шингэн → утас → гель шилжилтийн хугацааг тогтоо", "Хатуурсны дараа DMA-аар сүлжээний нягтыг хэмж (шаардлагатай бол Tg∞-ээс дээш нэмэлт хатууруул)",
      "250 °C-ийн халаах сорилоор термопластиктай харьцуул", "«Дүгнэлт»"],
    params: [
      { k: "hd", n: "Хатууруулагч", opts: HK.map((k) => [k, `${HD[k].n} · AHEW ${HD[k].ahew}`]), v: "teta" },
      { k: "mr", n: "Давирхайн масс", u: "г", min: 20, max: 300, step: 10, v: 100 },
      { k: "phr", n: "Хатууруулагч (100 г давирхайд)", u: "phr", min: 5, max: 60, step: 0.5, v: 10 },
      { k: "Tc", n: "Зуухны температур", u: "°C", min: 25, max: 180, step: 5, v: 60 },
      { k: "spd", n: "Хугацааны хурд", opts: [[1, "1 с = 1 мин"], [10, "1 с = 10 мин"], [60, "1 с = 1 цаг"]], v: 10 },
      { k: "cv", n: "График", opts: [["a", "α ↔ t"], ["T", "T дээж ба Tg ↔ t"]], v: "a" },
    ],
    actions: [{ k: "mix", n: "Холих (шинэ аяга)", icon: "drop", pri: true }, { k: "oven", n: "Зууханд хийх / гаргах", icon: "arrow" }, { k: "stick", n: "Модоор шалгах", icon: "check" },
      { k: "dma", n: "Сүлжээний нягт (DMA)", icon: "rec" }, { k: "heat", n: "Халаах сорил 250 °C", icon: "zap" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, мин", y: "α, %", type: "line", series: [{ n: "α" }, { n: "" }] },
    cols: ["Үйлдэл", "Хатууруулагч", "phr", "r", "T, °C", "t, мин", "α, %", "Tg, °C", "Ажиглалт"],
    view: { pos: [0, 5.6, 12.8], target: [0, 1.7, 0] },
    reset() { seed = newSeed(); mixd = false; ov = false; t = 0; a = 0; Tk = 25; Tmax = 25; tgel = NaN; b = { h: oneOf(P.hd, HK, "teta"), mr: +P.mr, phr: +P.phr }; hs = []; sk = []; nw = null; cp = null; warn = false;
      ct = 0; nextH = 0; dx = 0; gb = null;
      buildNet(); hp.set(0); psB.scale.set(1, 1, 1); epB.scale.set(1, 1, 1); epM.color.copy(X.col("#d97706")); placeCup(); setChart(); X.clearRows(); X.result(null); },
    onParam(k) {
      if (k === "hd" || k === "mr" || k === "phr") { if (mixd) X.note("Холимог бэлэн — шинэ харьцаа дараагийн «Холих»-д хэрэглэгдэнэ"); else { b = { h: oneOf(P.hd, HK, "teta"), mr: +P.mr, phr: +P.phr }; buildNet(); } }
      if (k === "Tc" && ov) X.step(1); if (k === "cv" || k === "Tc") setChart();
    },
    onAction(k) {
      if (k === "mix") mix();
      else if (k === "oven") { if (!mixd) { X.note("Эхлээд холимог бэлтгэ", true); return; } ov = !ov; placeCup(); setChart(); X.step(1); X.note(ov ? `Зууханд ${+P.Tc} °C` : "Зуухнаас гаргав (25 °C)"); }
      else if (k === "stick") stickTest();
      else if (k === "dma") dmaMeas();
      else if (k === "heat") heatTest();
      else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (mixd) {
        let rem = dt * +P.spd, it = 0; const mt = b.mr + mh(), K = (DH * b.mr) / (EEW * mt * CP), hc = (0.03 + (0.18 * 100) / mt) * (ov ? 1.5 : 1), Te = Tenv(), ag = agel();
        while (rem > 1e-9 && it++ < 400) {
          const r = rate(a, Tk), h = Math.min(rem, 0.25, 0.003 / Math.max(r, 1e-9), 0.3 / hc); const da = Math.min(r * h, amax() - a);
          const dT = K * da - hc * (Tk - Te) * h; a = Math.min(amax(), a + da); Tk += dT; t += h; rem -= h; if (dT > 0 && Tk - Te > dx) dx = Tk - Te;
          if (!Number.isFinite(tgel) && gelOK() && a >= ag) { tgel = t; X.note(`α = α гель (${nf(ag * 100, 1)}%) — гельжилт (загвар), t = ${nf(t, 1)} мин`); }
          if (Tk > Tmax) Tmax = Tk;
        }
        Tk = clamp(Tk, -50, 400); if (t >= nextH) { addH(); nextH = t + Math.max(0.5, +P.spd * 0.25); }
        if (Tk > 200 && dx > 50 && !warn) { warn = true; X.note("ДУЛААНЫ ГҮЙЛТ: дээж 200 °C-аас халж утаа гарлаа — масс багасга, удаан хатууруулагч эсвэл бага температур сонго", true); }
      }
      smoke.set(Tk > 190 ? clamp((Tk - 190) / 60, 0, 1) : 0); smoke.upd(dt);
      if (ct > 0 && ct < 3) { ct = Math.min(3, ct + dt); const f = clamp(ct / 2.5, 0, 1); psB.scale.set(1 + 0.35 * f, 1 - 0.65 * f, 1 + 0.4 * f); if (cp && !cp.ok) epB.scale.set(1 + 0.3 * f, 1 - 0.6 * f, 1 + 0.3 * f);
        else epM.color.copy(X.col(mixc("#d97706", "#7c2d12", f * 0.6))); if (ct >= 3) hp.set(0); }
      ovIn.emissiveIntensity = ov ? clamp((+P.Tc - 25) / 155, 0, 1) * 1.2 : 0.05;
      if (g8(dt)) { drawNet(); placeCup(); } if (g4(dt)) { drawScr(); plot(); }
    },
    read() {
      const v = visc();
      return [["Хатууруулагч · phr", mixd ? `${hd().s} · ${nf(b.phr, 1)}` : "—"], ["r = N–H / эпокси", mixd ? nf(rr0(), 3) : "—"], ["Хугацаа t", mixd ? nf(t, 1) : "—", "мин"],
        ["α (эпокси хувирал)", mixd ? nf(a * 100, 1) : "—", "%"], ["α гель = √(r/(f − 1))", mixd ? (gelOK() ? nf(agel() * 100, 1) + " %" : "гельжихгүй") : "—"],
        ["T дээж / орчин", `${nf(Tk, 1)} / ${nf(Tenv(), 0)}`, "°C"], ["Tg(α)", mixd ? nf(TgOf(a), 0) : "—", "°C"],
        ["Зуурамтгай η", !mixd ? "—" : v === Infinity ? "∞ (гель)" : v > 1e6 ? ">10⁶" : nf(v, v < 10 ? 2 : 0), v === Infinity || !mixd || v > 1e6 ? "" : "Па·с"]];
    },
    busy: () => mixd && a < amax() - 1e-4,
    snap: () => ({ sd: seed, mx: mixd, ov, t: +t.toFixed(4), a: +a.toFixed(6), tk: +Tk.toFixed(4), tm: +Tmax.toFixed(3), tg: Number.isFinite(tgel) ? +tgel.toFixed(3) : -1,
      b: [b.h, b.mr, b.phr], hs: hs.map((h) => h.slice()), sk: sk.map((s) => s.slice()), nw: nw ? nw.slice() : null, cp: cp ? (cp.ok ? 1 : 0) : -1, wn: warn, ct: +ct.toFixed(3), nh: +nextH.toFixed(3),
      dx: +dx.toFixed(3), gb: gb ? gb.slice() : null }),
    load(s) {
      if (!s || typeof s !== "object") return;
      seed = int(s.sd, 1, 4294967295, seed); mixd = s.mx === true; ov = s.ov === true; t = num(s.t, 0, 1e6, 0); Tk = num(s.tk, -50, 400, 25); Tmax = num(s.tm, -50, 400, 25);
      const bb = Array.isArray(s.b) ? s.b : []; b = { h: oneOf(bb[0], HK, "teta"), mr: num(bb[1], 20, 300, 100), phr: num(bb[2], 5, 60, 13) }; a = num(s.a, 0, amax(), 0);
      const tg = num(s.tg, -1, 1e6, -1); tgel = tg >= 0 ? tg : NaN; nextH = num(s.nh, 0, 1e6, 0);
      hs = arr(s.hs, 170).filter(Array.isArray).map((h) => [num(h[0], 0, 1e6, 0), num(h[1], 0, 100, 0), num(h[2], -50, 400, 25), num(h[3], -100, 300, 0)]);
      sk = arr(s.sk, 30).filter(Array.isArray).map((q) => [num(q[0], 0, 1e6, 0), int(q[1], 0, 3, 0)]);
      nw = Array.isArray(s.nw) ? [num(s.nw[0], 0, 1e4, 0), num(s.nw[1], 0, 1e5, 0), num(s.nw[2], 0, 1e8, 0), num(s.nw[3], 0, 100, 0)] : null;
      const c = int(s.cp, -1, 1, -1); cp = c < 0 ? null : { ok: c === 1 }; warn = s.wn === true; ct = num(s.ct, 0, 3, 0); dx = num(s.dx, 0, 500, 0);
      gb = Array.isArray(s.gb) && s.gb.length === 2 ? [num(s.gb[0], 0, 1e6, 0), num(s.gb[1], 0, 1e6, 0)] : null; if (gb && gb[1] < gb[0]) gb = null;
      { const f = cp && ct > 0 ? clamp(ct / 2.5, 0, 1) : 0; psB.scale.set(1 + 0.35 * f, 1 - 0.65 * f, 1 + 0.4 * f); epB.scale.set(1, 1, 1); epM.color.copy(X.col("#d97706"));
        if (cp && !cp.ok) epB.scale.set(1 + 0.3 * f, 1 - 0.6 * f, 1 + 0.3 * f); else if (cp) epM.color.copy(X.col(mixc("#d97706", "#7c2d12", f * 0.6))); }
      buildNet(); placeCup(); setChart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= nat — байгалийн полимер: сорилууд, хүчлийн гидролиз, 3D бүтэц ======================= */
M.nat = (X) => {
  const P = X.p, KEYS = ["st", "gly", "cel", "prot", "rub", "chit"], TK = KEYS.concat("x");
  // DP₀ — ердийн хэмжээ; k (1/(М·мин), 100 °C) — сургалтын утга
  const SM = {
    st: { n: "Цардуул (төмсний)", s: "Цардуул", dp: 2000, k: 0.0041, ty: "ag" }, gly: { n: "Гликоген", s: "Гликоген", dp: 30000, k: 0.005, ty: "gly" },
    cel: { n: "Целлюлоз (шүүлтүүрийн цаас)", s: "Целлюлоз", dp: 3000, k: 4e-6, ty: "bg" }, prot: { n: "Уураг (өндөгний альбумин)", s: "Уураг", dp: 385, k: 0.0004, ty: "pep" },
    rub: { n: "Байгалийн каучук", s: "Каучук", dp: 20000, k: 0, ty: "iso" }, chit: { n: "Хитин (сам хорхойн хальс)", s: "Хитин", dp: 2000, k: 2e-5, ty: "bg" },
  };
  const SOLV = { w: "Хүйтэн ус", hw: "Халуун ус (90 °C)", naoh: "NaOH 10%", hex: "Гексан" };
  const SOL = { st: { w: "sus", hw: "gel", naoh: "gel", hex: "ins" }, gly: { w: "col", hw: "col", naoh: "sol", hex: "ins" }, cel: { w: "ins", hw: "ins", naoh: "sw", hex: "ins" },
    prot: { w: "sol", hw: "coag", naoh: "sol", hex: "ins" }, rub: { w: "ins", hw: "ins", naoh: "ins", hex: "sw" }, chit: { w: "ins", hw: "ins", naoh: "ins", hex: "ins" } };
  const SOLT = { sol: "тунгалаг уусмал", col: "опалесцент коллоид уусмал", gel: "зуурамтгай клейстер (гель)", sus: "булингар суспенз — уусахгүй, тунана", ins: "уусахгүй — хатуу хэвээр",
    sw: "хавдаж, наалдамхай гель төст", coag: "бүлэгнэж цагаан тунадас (денатурац)" };
  const TESTS = { iod: "Иодын сорил", ben: "Бенедиктийн сорил", biu: "Биуретийн сорил", sol: "Уусах чанар" };
  const IY = "#d6a01e", IODR = [[1.0, IY], [1.26, "#9a3412"], [1.5, "#6d28d9"], [1.7, "#1e1b4b"]];
  const BENR = [[0.15, "#2563eb"], [0.6, "#16a34a"], [2, "#eab308"], [6, "#ea580c"], [15, "#991b1b"]];
  let seed = 1, ux = "st", hy = {}, hyOn = false, hyK = "st", wells = [], done = [], last = "—", tv = {}, iodMol = false, alc = {};
  const id = (k) => (k === "x" ? ux : k), DP = (k) => 1 / hy[k][1], nm = (k) => (k === "x" ? "Дээж X" : SM[k].s);
  const kEff = (k) => SM[id(k)].k * +P.acid * Math.exp((-110000 / RG) * (1 / (+P.Tb + 273.15) - 1 / 373.15));
  const mark = (k, t) => { const s = k + ":" + t; if (!done.includes(s)) { done.push(s); if (done.length > 80) done.shift(); } };
  function iodOf(k) {
    const s = SM[id(k)], dp = DP(k), lg = Math.log10(dp);
    if (s.ty === "ag") return [ramp(IODR, lg), dp > 45 ? "хар хөх (амилоз–иодын комплекс)" : dp > 25 ? "нил ягаан" : dp >= 12 ? "улаан хүрэн" : "шар — ахромат цэг (комплекс үүсэхгүй)"];
    if (s.ty === "gly") return dp >= 12 ? ["#9a3412", "улаан хүрэн (богино салаа)"] : [IY, "шар — ахромат"];
    return [IY, "шар хүрэн — өөрчлөлтгүй (иодын өнгө)"];
  }
  function apply(k, test) {
    const s = SM[id(k)], dp = DP(k), sug = s.ty === "ag" || s.ty === "gly" || s.ty === "bg";
    if (test === "iod") { const [c, t] = iodOf(k); return { c, op: 0.9, t, sc: s.ty === "bg" || s.ty === "iso" ? ["#f1f5f9", 0.6] : null }; }
    if (test === "ben") { const v = sug ? 100 / dp : 0, c = ramp(BENR, v);
      return { c, op: 0.85, t: v < 0.15 ? "цэнхэр — сөрөг (бууруулагч төгсгөл бараг үгүй)" : v < 0.6 ? "ногоон — ул мөр" : v < 2 ? "шар" : v < 6 ? "улбар шар" : "тоосгон улаан тунадас (Cu₂O) — эерэг",
        sc: v >= 2 ? [c, 0.45] : s.ty === "bg" || s.ty === "iso" ? ["#f1f5f9", 0.6] : null }; }
    if (test === "biu") { const pos = s.ty === "pep" && dp >= 3; return { c: pos ? "#7c3aed" : "#60a5fa", op: 0.85, t: pos ? "нил ягаан — пептидийн холбоо (эерэг)" : "цэнхэр — сөрөг",
      sc: s.ty === "bg" || s.ty === "iso" ? ["#f1f5f9", 0.6] : null }; }
    let o = (SOL[id(k)] || {})[P.solv] || "ins"; if ((s.ty === "ag" || s.ty === "gly") && dp < 20 && P.solv !== "hex") o = "sol";
    const col = { sol: ["#e0f2fe", 0.25, null], col: ["#f8fafc", 0.55, null], gel: ["#f1f5f9", 0.8, null], sus: ["#f8fafc", 0.75, ["#ffffff", 0.5]], ins: ["#e0f2fe", 0.25, ["#e5e7eb", 0.75]],
      sw: ["#fef3c7", 0.5, ["#fde68a", 1.0]], coag: ["#e0f2fe", 0.35, ["#ffffff", 0.85]] }[o];
    return { c: col[0], op: col[1], t: `${SOLV[P.solv]}: ${SOLT[o]}`, sc: col[2] };
  }

  /* ---- 3D: тавиур, урвалж, усан ванн, цэгэн хавтан, молекулын загвар ---- */
  const rk = X.rack(7, { gap: 0.56 }); X.add(rk.g, -3.1, 0, 0.7); X.tag(rk.g, "Сорьцны тавиур: 6 дээж ба үл мэдэгдэх X");
  const tubes = TK.map((k, i) => { const v = X.vessel("tube", { r: 0.15, h: 1.25, color: "#e0f2fe", op: 0.25, level: 0.35 }); const [x, , z] = rk.slots[i]; X.add(v.g, -3.1 + x, 0.08, 0.7 + z);
    X.tag(v.g, k === "x" ? "Үл мэдэгдэх дээж X" : SM[k].n); const tl = X.text(k === "x" ? "X" : String(i + 1), { w: 0.2, size: 48, color: "#0f172a", bg: "#ffffff" }); tl.position.set(-3.1 + x, 0.88, 0.7 + z + 0.36);
      X.g.add(tl); return v; });
  const solid = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#ffffff", { r: 0.8 }), 8);
  X.label("1 цардуул · 2 гликоген · 3 целлюлоз · 4 уураг · 5 каучук · 6 хитин · X", [-3.1, 1.75, 0.7]);
  [["Люголь", "#7c2d12"], ["Бенедикт", "#1d4ed8"], ["Биурет", "#5b21b6"], ["HCl", "#475569"], ["NaOH", "#0f766e"], ["Гексан", "#64748b"]].forEach(([n, c], i) =>
    X.add(X.bottle({ label: n, color: c, h: 0.8, r: 0.23 }), -5.0 + i * 0.62, 0, -2.6));
  const BX = 0.5, hpl = X.hotplate({ color: "#f8fafc" }); hpl.g.scale.setScalar(0.85); X.add(hpl.g, BX, 0, 0.5); X.tag(hpl.g, "Халаагч — усан ванн");
  const bath = X.vessel("beaker", { r: 0.75, h: 1.25, color: "#bfdbfe", op: 0.35, level: 0.7 }); X.add(bath.g, BX, hpl.topY * 0.85, 0.5); X.tag(bath.g, "Усан ванн (60–100 °C)");
  const htube = X.vessel("tube", { r: 0.15, h: 1.5, color: "#f8fafc", op: 0.5, level: 0.45 }); X.add(htube.g, BX, hpl.topY * 0.85 + 0.1, 0.5); X.tag(htube.g, "Гидролизын сорьц (дээж + HCl)");
  const bub = bubbler(X, bath.g, 26, { y0: 0.08, y1: () => bath.y, r: 0.55, size: 0.035, speed: 0.9, k: 5 });
  const SPX = 2.0, SPZ = 2.0, spl = X.add(X.rbox(2.0, 0.12, 1.0, 0.05, "#ffffff", { r: 0.25 }), SPX, 0, SPZ); X.tag(spl, "Цэгэн хавтан — аликвот + иод");
  const wellI = imesh(X, new T.CylinderGeometry(1, 1, 1, 18), own(X, "#ffffff", { r: 0.3 }), 12, null, "#cbd5e1");
  for (let i = 0; i < 12; i++) put(wellI, i, SPX - 0.75 + (i % 6) * 0.3, 0.125, SPZ - 0.2 + Math.floor(i / 6) * 0.4, 0.11, 0.012, 0.11); U(wellI);
  const MXp = 3.4, mg = new T.Group(); mg.position.set(MXp, 2.5, -1.2); X.g.add(mg);
  X.add(X.cyl(0.05, 0.05, 1.3, "#94a3b8", { m: 0.7 }), MXp, 0, -1.2); X.add(X.cyl(0.55, 0.6, 0.08, "#334155"), MXp, 0, -1.2);
  const RN = 36, SN = 110, BN = 120, ringI = imesh(X, new T.CylinderGeometry(1, 1, 1, 6), own(X, "#ffffff", { r: 0.4 }), RN, mg);
  const sphI = imesh(X, new T.SphereGeometry(1, 10, 8), own(X, "#ffffff", { r: 0.35 }), SN, mg), stkI = imesh(X, rodG(6), own(X, "#ffffff", { r: 0.5 }), BN, mg);
  X.tag(ringI, "Моносахаридын цагираг (пиранозын 6 гишүүнт)"); X.tag(stkI, "Холбоо: гликозидын / пептидийн / H-холбоо");
  const lblM = X.label("", [MXp - 1.2, 4.2, -1.2]);
  let nr = 0, ns = 0, nb = 0, molK = "";
  const ring = (p, rx, ry, rz, c) => { if (nr >= RN) return; put3(ringI, nr, p[0], p[1], p[2], 0.17, 0.07, 0.17, rx, ry, rz); ringI.setColorAt(nr++, X.col(c)); };
  const at = (p, r, c) => { if (ns >= SN) return; put(sphI, ns, p[0], p[1], p[2], r, r, r); sphI.setColorAt(ns++, X.col(c)); };
  const bd = (p, q, r, c) => { if (nb >= BN) return; rod(stkI, nb, p[0], p[1], p[2], q[0], q[1], q[2], r); stkI.setColorAt(nb++, X.col(c)); };
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  function model() {
    const k = P.smp === "x" ? "x" : P.smp, key = k + (iodMol ? "i" : ""); if (key === molK) return; molK = key; nr = ns = nb = 0; let txt2 = "";
    if (k === "st") { let pv = null; for (let i = 0; i < 18; i++) { const a = (i * TAU) / 6, p = [0.55 * Math.cos(a), -1.15 + i * 0.13, 0.55 * Math.sin(a)]; ring(p, 0, -a, -Math.PI / 2, "#60a5fa");
        if (pv) { bd(pv, p, 0.03, "#94a3b8"); at(mid(pv, p), 0.05, "#ef4444"); } pv = p; }
      if (iodMol) for (let i = 0; i < 9; i++) { const p = [0, -1.0 + i * 0.25, 0]; at(p, 0.09, "#7e22ce"); if (i) bd([0, p[1] - 0.25, 0], p, 0.025, "#a855f7"); }
      txt2 = "Амилоз: α-1,4 → спираль (6 нэгж/эргэлт)" + (iodMol ? " · дотор нь I₅⁻ гинж" : ""); }
    else if (k === "gly") {
      const grow = (p0, ang, len, dep, from) => { let pv = from, p = p0; for (let i = 0; i < len && nr < RN; i++) { p = [p[0] + Math.cos(ang) * 0.36, p[1] + Math.sin(ang) * 0.36, 0]; ring(p, Math.PI / 2, 0, 0,
        dep ? "#34d399" : "#60a5fa");
        if (pv) bd(pv, p, 0.03, i === 0 && dep ? "#16a34a" : "#94a3b8"); pv = p; if (dep < 2 && i % 3 === 1) grow(p, ang + (i % 2 ? 0.95 : -0.95) * (dep ? -1 : 1), 4, dep + 1, p); } };
      grow([-1.3, -0.9, 0], 0.55, 7, 0, null); txt2 = "Гликоген: α-1,4 гинж + α-1,6 салаа (ногоон)"; }
    else if (k === "cel" || k === "chit") {
      for (let c = 0; c < 3; c++) { let pv = null; for (let i = 0; i < 7; i++) { const p = [-1.5 + i * 0.5, (c - 1) * 0.12, (c - 1) * 0.62], up = i % 2 ? 1 : -1; ring(p, 0, 0, 0, k === "cel" ? "#a3e635" : "#fbbf24");
          if (pv) { bd(pv, p, 0.03, "#94a3b8"); at(mid(pv, p), 0.05, "#ef4444"); } pv = p;
          if (k === "cel") at([p[0], p[1] + up * 0.2, p[2] + 0.12], 0.06, "#e5e7eb"); else { const n = [p[0], p[1] + up * 0.22, p[2] + 0.1]; at(n, 0.06, "#2563eb"); at([n[0] + 0.12, n[1] + up * 0.12, n[2]], 0.055,
            "#ef4444"); }
          if (c < 2) { const q = [p[0], p[1] + 0.12, p[2] + 0.62]; bd([p[0], p[1] + 0.02, p[2] + 0.18], [q[0], q[1] - 0.02, q[2] - 0.38], 0.012, "#38bdf8"); bd([p[0], p[1] + 0.06, p[2] + 0.34], [q[0], q[1] - 0.04,
            q[2] - 0.2], 0.012, "#38bdf8"); } } }
      txt2 = k === "cel" ? "Целлюлоз: β-1,4 шулуун гинж + H-холбоо (цэнхэр)" : "Хитин: β-1,4 N-ацетилглюкозамин (N цэнхэр)"; }
    else if (k === "prot") { const ps = []; for (let i = 0; i < 20; i++) { const a = i * 1.745, p = [0.42 * Math.cos(a), -1.2 + i * 0.12, 0.42 * Math.sin(a)]; ps.push(p); at(p, 0.07, "#94a3b8");
        if (i) bd(ps[i - 1], p, 0.03, "#64748b"); const sc = [0.8 * Math.cos(a), p[1], 0.8 * Math.sin(a)]; bd(p, sc, 0.02, "#cbd5e1"); at(sc, 0.06, ["#f97316", "#22c55e", "#3b82f6", "#eab308"][i % 4]);
        if (i >= 4) bd(ps[i - 4], p, 0.01, "#22d3ee"); }
      txt2 = "Уураг: α-спираль, i → i + 4 H-холбоо"; }
    else if (k === "rub") { let pv = null; for (let j = 0; j < 24; j++) { const u = j % 4, p = [-1.6 + j * 0.14, (j % 2 ? 0.1 : -0.1) + 0.35 * Math.sin(j * 0.3), 0.15 * Math.cos(j * 0.5)]; at(p, 0.07, "#475569");
        if (pv) { bd(pv, p, 0.025, "#94a3b8"); if (u === 2) bd([pv[0], pv[1] + 0.05, pv[2]], [p[0], p[1] + 0.05, p[2]], 0.02, "#f59e0b"); } if (u === 1) { const m = [p[0], p[1] + 0.28, p[2]]; bd(p, m, 0.02,
          "#94a3b8"); at(m, 0.06, "#64748b"); } pv = p; }
      txt2 = "Каучук: цис-1,4-полиизопрен (C=C шар)"; }
    else txt2 = "Дээж X — бүтцийг сорилоор тогтооно";
    for (let i = nr; i < RN; i++) hide(ringI, i); for (let i = ns; i < SN; i++) hide(sphI, i); for (let i = nb; i < BN; i++) hide(stkI, i); U(ringI); U(sphI); U(stkI); lblM.set(txt2);
  }
  /* ---- микроскоп: энгийн гэрэл ба солбисон туйлшруулагч (хос хугарал) ---- */
  const MCX = -1.05, MCZ = -1.7, mic = X.microscope(); mic.g.scale.setScalar(0.5); X.add(mic.g, MCX, 0, MCZ); X.tag(mic.g, "Гэрлийн микроскоп ×400 (туйлшруулагч + анализатор)");
  const ecv = document.createElement("canvas"); ecv.width = ecv.height = 256; const ec = ecv.getContext("2d"), etx = new T.CanvasTexture(ecv); etx.encoding = T.sRGBEncoding;
  const eye = new T.Mesh(new T.CircleGeometry(0.6, 40), new T.MeshBasicMaterial({ map: etx, toneMapped: false })); eye.position.set(MCX, 3.0, MCZ + 0.3); X.g.add(eye);
  const eyeR = new T.Mesh(new T.RingGeometry(0.6, 0.68, 40), basic(X, "#1f2937")); eyeR.position.set(MCX, 3.0, MCZ + 0.29); X.g.add(eyeR); X.tag(eye, "Окулярын харагдац (≈ 400 мкм)");
  const lblE = X.label("", [MCX, 3.85, MCZ + 0.3]); let micK = "";
  const MIC = { bf: "энгийн гэрэл", pol: "солбисон туйлшруулагч", polh: "туйлшруулагч, 90 °C-т халаасны дараа" }, MK = Object.keys(MIC);
  const OBS = {
    ag: ["зууван мөхлөг (10–90 мкм), төвөөс зайдуу цэг ба давхаргат цагираг", "мөхлөг бүр гэрэлтэж хар загалмай («Мальтийн загалмай») харагдана", "мөхлөг хавдаж задарсан — гэрэлтэлт, загалмай алга"],
    gly: ["маш жижиг, хэлбэргүй ширхэг — бүтэц ялгагдахгүй", "харанхуй — оптик изотроп", "харанхуй — оптик изотроп"],
    bg: ["урт тууз маягийн эслэг, мушгиралттай", "эслэг гэрэлтэнэ — хос хугарал (талст)", "эслэг гэрэлтсэн хэвээр — халаалтад өөрчлөгдөхгүй"],
    chit: ["хавтгай, давхраат хэлтэрхий, нарийн судалтай", "хэлтэрхий хэсэгчлэн гэрэлтэнэ — хос хугарал", "гэрэлтсэн хэвээр — халаалтад өөрчлөгдөхгүй"],
    pep: ["тунгалаг, өнцөгтэй хэлтэрхий", "харанхуй — оптик изотроп (аморф)", "бүлэгнэсэн бөөгнөрөл — изотроп хэвээр"],
    iso: ["тунгалаг, зөөлөн бөөн хэсэг", "харанхуй — оптик изотроп (суналтгүй)", "харанхуй — изотроп хэвээр"],
  };
  const tyOf = (k) => (id(k) === "chit" ? "chit" : SM[id(k)].ty), stained = (k) => done.includes(k + ":iod");
  function obsOf(k, m) {
    const ty = tyOf(k), i = Math.max(0, MK.indexOf(m));
    if (m === "bf" && stained(k) && ty === "ag" && DP(k) > 45) return "мөхлөг хар хөх өнгөтэй (амилоз–иодын комплекс)";
    if (m === "bf" && stained(k) && ty === "gly") return "ширхэг улаан хүрэн өнгөтэй";
    return OBS[ty][i];
  }
  function drawMic() {
    const k = P.smp, m = oneOf(P.mic, MK, "bf"), ty = tyOf(k), io = m === "bf" && stained(k), key = `${k}|${id(k)}|${m}|${io}|${seed}`; if (key === micK) return; micK = key;
    const c = ec, R = rng(mixS(seed, 900 + TK.indexOf(k))), pol = m !== "bf", heat = m === "polh", br = (a) => Math.sin(2 * a) ** 2;
    c.fillStyle = pol ? "#04060b" : "#f3efe2"; c.fillRect(0, 0, 256, 256); c.lineWidth = 1.5; c.lineCap = "round";
    if (ty === "ag") for (let i = 0; i < 16; i++) {
      const x = 20 + R() * 216, y = 20 + R() * 216, r = (7 + R() * 18) * (heat ? 1.7 : 1), e = 0.7 + R() * 0.25, a = R() * Math.PI, hx = x + Math.cos(a) * r * 0.35, hy2 = y + Math.sin(a) * r * 0.35;
      c.beginPath(); c.ellipse(x, y, r, r * e, a, 0, TAU);
      if (!pol) { c.fillStyle = io ? (DP(k) > 45 ? "#1e1b4b" : "#9a3412") : "rgba(255,255,255,0.6)"; c.fill(); c.strokeStyle = io ? "#0b0a24" : "#8b8574"; c.stroke();
        if (!io) for (const q of [0.4, 0.7]) { c.beginPath(); c.ellipse(hx + (x - hx) * q, hy2 + (y - hy2) * q, r * q, r * e * q, a, 0, TAU); c.strokeStyle = "rgba(139,133,116,0.5)"; c.stroke(); } }
      else if (heat) { c.strokeStyle = "rgba(148,163,184,0.22)"; c.stroke(); }
      else { c.fillStyle = "rgba(226,232,255,0.92)"; c.fill(); c.save(); c.clip(); c.strokeStyle = "#04060b"; c.lineWidth = Math.max(2, r * 0.3);
        c.beginPath(); c.moveTo(hx - 2 * r, hy2); c.lineTo(hx + 2 * r, hy2); c.moveTo(hx, hy2 - 2 * r); c.lineTo(hx, hy2 + 2 * r); c.stroke(); c.restore(); c.lineWidth = 1.5; }
    }
    else if (ty === "gly") { if (!pol) for (let i = 0; i < 70; i++) { c.beginPath(); c.arc(10 + R() * 236, 10 + R() * 236, 0.8 + R() * 1.8, 0, TAU); c.fillStyle = io ? "#9a3412" : "#a8a290"; c.fill(); } }
    else if (ty === "bg") for (let i = 0; i < 7; i++) {
      let x = R() * 256, y = R() * 256, a = R() * Math.PI; const w = 6 + R() * 5;
      for (let j = 0; j < 9; j++) { const a2 = a + (R() - 0.5) * 0.5, x2 = x + Math.cos(a2) * 26, y2 = y + Math.sin(a2) * 26; c.beginPath(); c.moveTo(x, y); c.lineTo(x2, y2);
        if (pol) { const v = 0.12 + 0.88 * br(a2); c.strokeStyle = `rgba(${R() < 0.5 ? "248,250,252" : "253,230,138"},${v.toFixed(2)})`; c.lineWidth = w; c.stroke(); }
        else { c.strokeStyle = "#a8a290"; c.lineWidth = w + 2; c.stroke(); c.strokeStyle = io ? "#fde68a" : "#fbfaf5"; c.lineWidth = w; c.stroke(); }
        x = x2; y = y2; a = a2; }
      c.lineWidth = 1.5;
    }
    else for (let i = 0; i < 10; i++) {
      const x = 22 + R() * 212, y = 22 + R() * 212, r = 10 + R() * 18, nv = ty === "iso" ? 10 : 5 + Math.floor(R() * 3), a0 = R() * TAU, blob = ty === "iso" || (ty === "pep" && heat);
      c.beginPath();
      for (let j = 0; j <= nv; j++) { const a = a0 + (j / nv) * TAU, rr2 = r * (blob ? 0.85 + 0.3 * hash(i * 13 + j) : 0.6 + 0.6 * hash(i * 7 + j)), px = x + Math.cos(a) * rr2, py = y + Math.sin(a) * rr2;
        if (j) c.lineTo(px, py); else c.moveTo(px, py); } c.closePath();
      if (ty === "chit" && pol) { c.fillStyle = `rgba(226,232,240,${(0.15 + 0.8 * br(a0)).toFixed(2)})`; c.fill(); }
      else if (pol) { c.strokeStyle = "rgba(148,163,184,0.12)"; c.stroke(); }
      else { c.fillStyle = ty === "pep" && heat ? "rgba(255,255,255,0.95)" : ty === "iso" ? "rgba(250,236,200,0.65)" : io ? "rgba(253,230,138,0.6)" : "rgba(255,255,255,0.45)"; c.fill();
        c.strokeStyle = "#9c9686"; c.stroke();
        if (ty === "chit") for (let q = -2; q <= 2; q++) { c.beginPath(); c.moveTo(x - r * 0.6, y + q * 4); c.lineTo(x + r * 0.6, y + q * 4 + 3); c.strokeStyle = "rgba(156,150,134,0.6)"; c.stroke(); } }
    }
    const vg = c.createRadialGradient(128, 128, 96, 128, 128, 130); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.55)"); c.fillStyle = vg; c.fillRect(0, 0, 256, 256);
    c.fillStyle = pol ? "#e2e8f0" : "#0f172a"; c.fillRect(170, 222, 32, 3); txt(c, "50 мкм", 186, 236, { f: F(12), a: "center", c: pol ? "#e2e8f0" : "#0f172a" });
    etx.needsUpdate = true; lblE.set(`${nm(k)} · ${MIC[m]}`);
  }
  function micObs() {
    const k = P.smp, m = oneOf(P.mic, MK, "bf"), o = obsOf(k, m); micK = ""; drawMic(); mark(k, "mic-" + m); last = o;
    X.row([nm(k), `Микроскоп (${MIC[m]})`, o, hy[k][0] > 0 ? rv(hy[k][0], 1) : 0, k === "x" ? "?" : rv(DP(k), 0)]); X.note(`${nm(k)} — микроскоп, ${MIC[m]}: ${o}`); X.step(4);
  }
  function paint(i) {
    const k = TK[i], v = tv[k], tb = tubes[i]; if (!v) { tb.setColor("#e0f2fe", 0.22); hide(solid, i); return; }
    tb.setColor(v.c, v.op); const [x, , z] = rk.slots[i];
    if (v.sc) { put(solid, i, -3.1 + x, 0.2, 0.7 + z, 0.09 * v.sc[1] + 0.02, 0.06 * v.sc[1] + 0.02, 0.09 * v.sc[1] + 0.02); solid.setColorAt(i, X.col(v.sc[0])); } else hide(solid, i);
  }
  function paintAll() { TK.forEach((_, i) => paint(i)); U(solid); }
  function paintWells() { for (let i = 0; i < 12; i++) { const w = wells[i]; wellI.setColorAt(i, X.col(w ? w[2] : "#cbd5e1")); } U(wellI); }
  function test(tst) {
    const k = P.smp, i = TK.indexOf(k), r = apply(k, tst); tv[k] = { c: r.c, op: r.op, sc: r.sc }; paint(i); U(solid); last = r.t;
    const [x, , z] = rk.slots[i]; X.drop([-3.1 + x, 2.2, 0.7 + z], 1.0, tst === "iod" ? "#7c2d12" : tst === "ben" ? "#1d4ed8" : tst === "biu" ? "#5b21b6" : "#bae6fd");
    mark(k, tst === "sol" ? "sol-" + P.solv : tst); if (k === "st") { iodMol = tst === "iod" && DP(k) > 45; model(); }
    const hyd = hy[k][0] > 0; X.row([nm(k), TESTS[tst] + (tst === "sol" ? ` (${SOLV[P.solv]})` : "") + (hyd ? " · гидролизат" : ""), r.t, hyd ? rv(hy[k][0], 1) : 0, k === "x" ? "?" : rv(DP(k), 0)]);
    X.step(tst === "iod" ? 0 : tst === "sol" ? 4 : 3); X.note(`${nm(k)} — ${TESTS[tst]}: ${r.t}`); drawMic();
  }
  function aliquot() {
    const k = hyK; if (!(hy[k][0] > 0)) { X.note("Гидролиз эхлээгүй байна", true); return; }
    const [c, t] = iodOf(k); wells.push([TK.indexOf(k), +hy[k][0].toFixed(2), c]); if (wells.length > 12) wells.shift(); paintWells();
    X.drop([SPX - 0.75 + ((wells.length - 1) % 6) * 0.3, 1.6, SPZ - 0.2 + Math.floor((wells.length - 1) / 6) * 0.4], 0.14, "#f8fafc");
    const dp = DP(k); X.row([nm(k), "Аликвот + иод", t, rv(hy[k][0], 1), k === "x" ? "?" : rv(dp, 0)]); X.plot(TK.indexOf(k), +hy[k][0].toFixed(2), +(100 / dp).toFixed(3));
    mark(k, "al"); alc[k] = Math.min(99, (alc[k] || 0) + 1); if (k === "st" && dp < 12) mark(k, "ach"); X.step(2);
  }
  function setChart() {
    X.chartCfg({ x: "Гидролизын хугацаа t, мин", y: "Гидролизын зэрэг 100/DP, %", type: "both", xr: null, yr: null, lines: [{ y: 100 / 12, n: "ахромат цэг (DP ≈ 12)", c: "#ea580c" }],
      series: TK.map((k, i) => ({ n: k === "x" ? "X" : SM[k].s, c: ["#2563eb", "#16a34a", "#84cc16", "#a855f7", "#64748b", "#f59e0b", "#e11d48"][i] })) });
  }
  function summary() {
    const has = (s) => done.includes(s);
    const others = ["gly", "prot", "rub", "chit"].filter((k) => done.some((d) => d.startsWith(k + ":"))).length, xt = done.filter((d) => d.startsWith("x:")).length;
    const benB = has("st:benB"), benA = has("st:benA"), celT = hy.cel[0];
    const r = verdict("Байгалийн полимер", [
      [(has("st:iod") ? 0.5 : 0) + (has("cel:iod") ? 0.5 : 0), 10, "Иодын сорил цардуул (хар хөх) ба целлюлоз (өөрчлөлтгүй) дээр"],
      [has("st:ach") ? (aliN("st") >= 4 ? 1 : 0.6) : 0, 20, `Цардуулын гидролиз: ${aliN("st")} аликвот, ахромат цэг ${has("st:ach") ? "хүрсэн" : "хүрээгүй"}`],
      [celT >= 10 && aliN("cel") >= 2, 15, `Целлюлозыг ижил нөхцөлд ${nf(celT, 1)} мин гидролизлож харьцуулсан (${aliN("cel")} аликвот)`],
      [(benB ? 0.5 : 0) + (benA ? 0.5 : 0), 15, "Бенедикт: гидролизын өмнө сөрөг, дараа эерэг (цардуул)"],
      [others / 3, 5, `Бусад полимер (гликоген, уураг, каучук, хитин): ${others} нь сорилд орсон (≥ 3)`],
      [(has("st:mic-pol") ? 0.4 : 0) + (has("st:mic-polh") ? 0.3 : 0) + (has("cel:mic-pol") || has("chit:mic-pol") ? 0.3 : 0), 10,
        "Микроскоп: цардуулын «Мальтийн загалмай», халаахад алга болох; целлюлоз/хитиний хос хугарал"],
      [P.guess === ux && xt >= 2 ? 1 : 0, 25, `Үл мэдэгдэх X: таны хариу «${P.guess === "-" ? "—" : esc(SM[P.guess]?.s || "—")}» ${P.guess === ux ? "✓" : `(зөв: ${SM[ux].s})`}, ${xt} сорил`]],
      `Хурдны тогтмол (санамсаргүй тасралт, 1/DP = 1/DP₀ + kt): цардуул ${nf(SM.st.k * +P.acid * 1000, 2)}·10⁻³, целлюлоз ${nf(SM.cel.k * +P.acid * 1000, 4)}·10⁻³ мин⁻¹ (${+P.acid} М, 100 °C) — ` +
      "β-1,4 холбоотой талст целлюлоз α-1,4 цардуулаас мянга дахин удаан гидролизлогдоно.");
    X.result(r.html); X.step(5);
  }
  const aliN = (k) => alc[k] || 0;
  const g4 = gate(4);
  const I = {
    title: "Байгалийн полимер: цардуул ба целлюлоз (α ↔ β гликозидын холбоо), иод, гидролиз, уураг, каучук, хитин",
    goal: "Цардуул, гликоген, целлюлоз, уураг, байгалийн каучук, хитиныг <b>иод, Бенедикт, биурет</b>-ийн сорил ба <b>уусах чанараар</b> ялгах; цардуул ба целлюлозыг ижил нөхцөлд " +
      "<b>хүчлээр гидролизлож</b> аликвотыг иодоор шалган ахромат цэгийг тогтоох, гидролизын хурдыг харьцуулах; α-1,4 спираль ба β-1,4 шулуун гинжний <b>3D бүтцийг</b> " +
      "харж ялгааг тайлбарлах; <b>туйлширсан гэрлийн микроскопоор</b> талст ба аморф бүтцийг ялгах; <b>үл мэдэгдэх дээжийг</b> таних.",
    kit: ["Дээж: төмсний цардуул, гликоген, шүүлтүүрийн цаас (целлюлоз), өндөгний альбумин, байгалийн каучук, хитин; үл мэдэгдэх X", "Люголийн уусмал (I₂/KI), Бенедиктийн урвалж, биуретийн урвалж",
      "HCl 0.5–6 М, NaOH 10%, гексан", "Усан ванн (халаагчтай), сорьцны тавиур, цэгэн хавтан, дусаагуур",
      "Туйлшруулагч ба анализатортой гэрлийн микроскоп ×400, тавиур ба бүрхүүл шил"],
    theory: "<p><b>α-глюкан ба β-глюкан:</b> цардуулын амилоз α-1,4 холбоотой — нэгж бүр ижил чиглэлтэй тул гинж спираль (6 нэгж/эргэлт) болно; спиральд полииодид I₅⁻ орж хар хөх " +
      "комплекс үүснэ (гинж ≥ 45 нэгж). Амилопектин, гликоген α-1,6 салаатай — богино салаа нь улаан хүрэн өнгө өгнө. Целлюлоз β-1,4 — нэгж бүр 180° эргэсэн шулуун гинж, " +
      "гинжнүүд H-холбоогоор талст микрофибрил үүсгэнэ: усанд уусахгүй, иодтой комплекс үүсгэхгүй, хүчилд маш удаан гидролизлогдоно. Хитин — β-1,4 N-ацетилглюкозамин.</p>" +
      "<p><b>Хүчлийн гидролиз</b> гликозидын холбоог санамсаргүй тасална: 1/DP = 1/DP₀ + k·t, k ∝ [H⁺]·e<sup>−Ea/RT</sup> (Ea ≈ 110 кДж/моль). DP буурахад иодын өнгө хар хөх → нил ягаан → " +
      "улаан хүрэн → шар (ахромат цэг, DP ≈ 12); бууруулагч төгсгөл (∝ 1/DP) Бенедиктийн урвалжийг Cu₂O болгон тоосгон улаан тунадас өгнө.</p>" +
      "<p><b>Уураг</b> — пептидийн холбоо: биуретийн сорил (Cu²⁺ шүлтлэг орчинд нил ягаан), халаахад денатурацлагдаж бүлэгнэнэ. <b>Байгалийн каучук</b> — цис-1,4-полиизопрен, " +
      "гидролизлогдох холбоогүй, туйлгүй тул гександ хавдаж уусна.</p><p><b>Туйлширсан гэрэл:</b> солбисон туйлшруулагчийн дунд талст (хос хугаралтай) бүтэц гэрэлтэж, " +
      "изотроп (аморф) бүтэц харанхуй үлдэнэ. Цардуулын мөхлөгт амилопектины давхаргууд төвөөс радиаль чиглэсэн тул хар «Мальтийн загалмай» харагдана; 60–70 °C-аас дээш " +
      "усанд халаахад мөхлөг хавдаж (клейстержилт) талст бүтэц алдагдана. Целлюлоз, хитиний эслэг хос хугаралтай; гликоген, уураг, каучук изотроп. Хурдны тогтмол, DP₀ — сургалтын утга.</p>",
    safety: "HCl, NaOH идэмхий — хамгаалах шил, бээлий; хүчлийг усанд хийж шингэлнэ (эсрэгээр биш). Халуун усан ванн, сорьцны амсрыг өөр рүүгээ болон бусад руу бүү чиглүүл. " +
      "Гексан шатамхай — галаас хол, татах шүүгээнд. Люголийн уусмал арьс, хувцас будна. Бенедиктийн сорилд сорьцыг усан ваннд халаана (шууд галд биш).",
    steps: ["Цардуул ба целлюлозод иодын сорил хий — өнгийг харьцуулж 3D бүтцийг үз", "Цардуулыг HCl-тай усан ваннд гидролизлож эхлүүл",
      "1–2 минут тутам аликвот авч иодоор шалга — ахромат цэгийг тогтоо; целлюлозыг ижил нөхцөлд гидролизлож харьцуул", "Бенедиктийн сорилыг гидролизын өмнө ба дараа хий; уурагт биурет",
      "Уусах чанар ба микроскопоор (туйлширсан гэрэл, халаасны дараа) шалга; X дээжийг таниж «Таны хариу»-г сонго", "«Дүгнэлт»"],
    params: [
      { k: "smp", n: "Дээж", opts: TK.map((k, i) => [k, k === "x" ? "X — үл мэдэгдэх дээж" : `${i + 1}. ${SM[k].n}`]), v: "st" },
      { k: "solv", n: "Уусгагч (уусах чанар)", opts: Object.keys(SOLV).map((k) => [k, SOLV[k]]), v: "w" },
      { k: "acid", n: "HCl концентраци", u: "М", min: 0.5, max: 6, step: 0.5, v: 2 },
      { k: "Tb", n: "Усан ванны температур", u: "°C", min: 60, max: 100, step: 5, v: 100 },
      { k: "mic", n: "Микроскопын горим", opts: MK.map((k) => [k, MIC[k][0].toUpperCase() + MIC[k].slice(1)]), v: "bf" },
      { k: "guess", n: "X дээж — таны хариу", opts: [["-", "— сонгоогүй"]].concat(KEYS.map((k) => [k, SM[k].s])), v: "-" },
    ],
    actions: [{ k: "iod", n: "Иодын сорил", icon: "drop" }, { k: "ben", n: "Бенедикт (халаах)", icon: "drop" }, { k: "biu", n: "Биурет", icon: "drop" }, { k: "sol", n: "Уусах чанар", icon: "drop" },
      { k: "hyd", n: "Гидролиз эхлүүлэх / зогсоох", icon: "timer", pri: true }, { k: "al", n: "Аликвот авах (иод)", icon: "rec" }, { k: "mic", n: "Микроскопоор харах", icon: "eye" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "t, мин", y: "100/DP, %", type: "both", series: TK.map(() => ({ n: "" })) },
    cols: ["Дээж", "Сорил", "Ажиглалт", "Гидролиз t, мин", "DP (тооцоо)"],
    view: { pos: [-0.3, 5.6, 12.6], target: [-0.3, 1.6, 0.2] },
    reset() {
      seed = newSeed(); ux = KEYS[Math.floor(rng(mixS(seed, 11))() * KEYS.length)]; hy = {}; TK.forEach((k) => (hy[k] = [0, 1 / SM[id(k)].dp])); hyOn = false; hyK = "st";
      wells = []; done = []; alc = {}; last = "—"; tv = {}; iodMol = false; molK = ""; micK = ""; model(); drawMic(); paintAll(); paintWells(); setChart(); X.clearRows(); X.result(null);
    },
    onParam(k) { if (k === "smp") { iodMol = false; model(); } if (k === "smp" || k === "mic") drawMic(); if (k === "acid" || k === "Tb") X.step(1); },
    onAction(k) {
      if (k === "iod" || k === "biu" || k === "sol") test(k);
      else if (k === "ben") { const kk = P.smp; if (kk === "st") mark("st", DP("st") > 500 ? "benB" : DP("st") < 30 ? "benA" : "benM"); test("ben"); }
      else if (k === "hyd") {
        if (hyOn && hyK === P.smp) { hyOn = false; X.note(`${nm(hyK)}: гидролиз зогслоо (t = ${nf(hy[hyK][0], 1)} мин)`); }
        else { if (SM[id(P.smp)].ty === "iso" && P.smp !== "x") X.note("Каучукийн C–C гинж хүчилд гидролизлогдохгүй — өөрчлөлт гарахгүй"); hyOn = true; hyK = P.smp; mark(hyK, "hyd"); X.step(1);
          X.note(`${nm(hyK)} + ${+P.acid} М HCl, ${+P.Tb} °C усан ваннд — гидролиз эхэллээ`); }
      }
      else if (k === "al") aliquot();
      else if (k === "mic") micObs();
      else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (hyOn) { const m = dt * 2; hy[hyK][0] += m; hy[hyK][1] += kEff(hyK) * m; }
      bub.set(hyOn && +P.Tb >= 95 ? 0.8 : hyOn ? 0.15 : 0); bub.upd(dt); hpl.set(hyOn ? clamp((+P.Tb - 40) / 60, 0, 1) : 0);
      htube.g.visible = hyOn || hy[hyK][0] > 0;
      if (g4(dt)) { const s = SM[id(hyK)]; htube.setColor(s.ty === "bg" || s.ty === "iso" ? "#f1f5f9" : "#f8fafc", s.ty === "ag" && DP(hyK) > 30 ? 0.7 : 0.4); }
    },
    read() {
      const k = P.smp, kh = hyK, x = k === "x";
      return [["Дээж", x ? "X (үл мэдэгдэх)" : SM[k].s], ["DP (тооцоо)", x ? "?" : nf(DP(k), 0)], ["Усан ванн · HCl", `${+P.Tb} °C · ${+P.acid} М`],
        ["Гидролиз", hy[kh][0] > 0 || hyOn ? `${nm(kh)} · ${nf(hy[kh][0], 1)} мин${hyOn ? "" : " (зогссон)"}` : "—"],
        ["k (1/DP = 1/DP₀ + kt)", kh === "x" ? "?" : (kEff(kh) * 1000).toFixed(4) + "·10⁻³", "мин⁻¹"], ["Гидролизын зэрэг 100/DP", kh === "x" ? "?" : nf(100 / DP(kh), 2), "%"],
        ["Сүүлийн ажиглалт", last]];
    },
    busy: () => hyOn,
    snap: () => ({ sd: seed, ux, hy: TK.map((k) => [+hy[k][0].toFixed(4), +hy[k][1].toPrecision(8)]), on: hyOn, hk: hyK, w: wells.map((w) => w.slice()), d: done.slice(), ls: last,
      tv: TK.map((k) => (tv[k] ? [tv[k].c, +tv[k].op.toFixed(3), tv[k].sc ? tv[k].sc[0] : "", tv[k].sc ? tv[k].sc[1] : 0] : null)), im: iodMol,
      ac: TK.map((k) => alc[k] || 0) }),
    load(s) {
      if (!s || typeof s !== "object") return; const hexOk = (c) => (typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c : "#e0f2fe");
      seed = int(s.sd, 1, 4294967295, seed); ux = oneOf(s.ux, KEYS, ux); hyOn = s.on === true; hyK = oneOf(s.hk, TK, "st");
      TK.forEach((k, i) => { const h = Array.isArray(s.hy) ? s.hy[i] : null; hy[k] = Array.isArray(h) ? [num(h[0], 0, 1e6, 0), num(h[1], 1 / SM[id(k)].dp, 10, 1 / SM[id(k)].dp)] : [0, 1 / SM[id(k)].dp]; });
      wells = arr(s.w, 12).filter(Array.isArray).map((w) => [int(w[0], 0, 6, 0), num(w[1], 0, 1e6, 0), hexOk(w[2])]); done = arr(s.d, 80).filter((d) => typeof d === "string" && /^[a-z]+:[a-zA-Z-]+$/.test(d));
      last = typeof s.ls === "string" ? s.ls.slice(0, 160) : "—"; iodMol = s.im === true; tv = {}; alc = {};
      TK.forEach((k, i) => { const n = int(Array.isArray(s.ac) ? s.ac[i] : 0, 0, 99, 0); if (n) alc[k] = n; });
      TK.forEach((k, i) => { const v = Array.isArray(s.tv) ? s.tv[i] : null; if (Array.isArray(v)) tv[k] = { c: hexOk(v[0]), op: num(v[1], 0, 1, 0.5), sc: v[2] ? [hexOk(v[2]), num(v[3], 0, 2, 0.5)] : null }; });
      molK = ""; micK = ""; model(); drawMic(); paintAll(); paintWells(); setChart(); // графикийн цэгүүдийг core snap-аас (s.pts) сэргээнэ
    },
    dispose() {},
  };
  return I;
};

/* ======================= dens — хуванцрыг нягтаар ялгах (хөвөх/живэх), Бейлштейн, кристаллаг чанар ======================= */
M.dens = (X) => {
  const P = X.p, NF = 8;
  // нягтын муж ба аморф/талст фазын нягт — лавлах утга (20 °C)
  const PL = {
    pet: { n: "PET — полиэтилентерефталат", c: 1, lo: 1.37, hi: 1.39, ra: 1.335, rc: 1.455 }, hdpe: { n: "PE-HD — их нягттай полиэтилен", c: 2, lo: 0.945, hi: 0.965, ra: 0.855, rc: 1.0 },
    pvc: { n: "PVC — поливинилхлорид (хатуу)", c: 3, lo: 1.38, hi: 1.42, ra: null, rc: null }, ldpe: { n: "PE-LD — бага нягттай полиэтилен", c: 4, lo: 0.915, hi: 0.925, ra: 0.855, rc: 1.0 },
    pp: { n: "PP — полипропилен", c: 5, lo: 0.9, hi: 0.91, ra: 0.85, rc: 0.946 }, ps: { n: "PS — полистирол", c: 6, lo: 1.04, hi: 1.06, ra: null, rc: null },
  };
  const PK = ["pet", "hdpe", "pvc", "ldpe", "pp", "ps"];
  const LQ = { w: ["Ус", "#dbeafe", null], eth: ["Этанол–ус", "#eef2ff", "ce"], nacl: ["NaCl уусмал", "#e0f2fe", "cn"], cacl: ["CaCl₂ уусмал", "#fef9c3", "cc"] };
  const TB = { eth: [[0, 0.9982], [10, 0.9819], [20, 0.9686], [30, 0.9539], [40, 0.9352], [50, 0.9139], [60, 0.8911], [70, 0.8676], [80, 0.8434], [90, 0.818], [100, 0.7893]],
    nacl: [[0, 0.9982], [4, 1.0268], [8, 1.0559], [12, 1.0857], [16, 1.1162], [20, 1.1478], [26, 1.1972]], cacl: [[0, 0.9982], [10, 1.0835], [20, 1.1775], [30, 1.2816], [40, 1.3957]] };
  const PAL = ["#e5e7eb", "#16a34a", "#2563eb", "#f8fafc", "#dc2626", "#1f2937", "#eab308", "#0ea5e9", "#a855f7", "#f97316"];
  const rho = () => { const q = LQ[P.liq] || LQ.w; return q[2] ? interp(TB[P.liq], +P[q[2]]) : 0.9982; };
  const liqName = () => { const q = LQ[P.liq] || LQ.w; return q[2] ? `${q[0]} ${+P[q[2]]}%` : q[0]; };
  let seed = 1, fl = [], inC = false, obs = [], beil = [], neu = [], asg = [], recs = [], flT = 0, flOn = -1, uiKey = "", nlog = [], hpT = 0, ac = [];
  const ACT = ["өөрчлөлтгүй", "зөөлөрч наалдамхай болж уусна", "бага зэрэг хавдаж бүдгэрнэ"], ACS = ["өөрчлөлтгүй", "уусна", "хавдана"];
  // дулааны боловсруулалт: Xc-ийн өөрчлөлт (масс %, хайлуулж мөсөн усанд / удаан хөргөж жигнэх) — сургалтын утга
  const HT = { hdpe: [-12, 6], ldpe: [-6, 3], pp: [-15, 8], pet: [null, null] }, HN = ["анхны", "огцом хөргөсөн", "удаан хөргөж жигнэсэн"];
  const xcOf = (t, r) => { const p = PL[t]; return p.ra ? (p.rc * (r - p.ra)) / (r * (p.rc - p.ra)) : NaN; };
  const rOfXc = (t, x) => { const p = PL[t]; return 1 / (x / p.rc + (1 - x) / p.ra); };
  function rNow(f) {
    if (!f.h || !HT[f.t]) return f.r0; const x0 = xcOf(f.t, f.r0);
    const x = f.t === "pet" ? (f.h === 1 ? 0.03 : clamp(x0 + 0.06, 0.4, 0.5)) : clamp(x0 + HT[f.t][f.h - 1] / 100, 0.05, 0.9); return +rOfXc(f.t, x).toFixed(4);
  }

  /* ---- 3D ---- */
  const TX = -4.3, TZ = 0.9, CX = -1.7, CZ = 0.3, HX = 0.25, HZ = -0.7, BX = 2.5;
  X.add(X.rbox(2.0, 0.1, 1.3, 0.05, "#f8fafc", { r: 0.4 }), TX, 0, TZ);
  for (let i = 0; i < NF; i++) { const tx = X.text(String(i + 1), { w: 0.15, size: 48, color: "#0f172a" }); tx.rotation.x = -Math.PI / 2; X.add(tx, TX - 0.7 + (i % 4) * 0.46, 0.105, TZ - 0.12 +
    Math.floor(i / 4) * 0.6); }
  const cyl = X.vessel("cyl", { r: 0.55, h: 3.4, color: "#dbeafe", op: 0.35, level: 0.9 }); X.add(cyl.g, CX, 0, CZ); X.tag(cyl.g, "Хэмжээст цилиндр — шингэнд хэлтэрхийг хөвүүлэх/живүүлэх");
  const hcyl = X.vessel("cyl", { r: 0.32, h: 3.0, color: "#dbeafe", op: 0.35, level: 0.9 }); X.add(hcyl.g, HX, 0, HZ); X.tag(hcyl.g, "Ареометрийн цилиндр (ижил шингэн)");
  const hyd = new T.Group(); X.add(hyd, HX, 0, HZ);
  hyd.add(X.lathe([[0, 0], [0.13, 0.05], [0.15, 0.3], [0.13, 0.75], [0.045, 0.95], [0.045, 2.0], [0, 2.02]], X.glass())); const ball = X.sphere(0.1, "#475569"); ball.position.y = 0.12; hyd.add(ball);
  const sc = X.cyl(0.042, 0.042, 0.95, "#fffbeb"); sc.position.y = 1.0; hyd.add(sc); X.tag(hyd, "Ареометр (0.001 г/см³ хуваарь)");
  const lblH = X.label("", [HX + 0.2, 3.5, HZ], { cls: "big" });
  const flI = imesh(X, new T.BoxGeometry(0.17, 0.025, 0.12), own(X, "#ffffff", { r: 0.45 }), NF); X.tag(flI, "Хуванцрын хэлтэрхий (5 × 5 мм-ийн жижиг хэсэг — дүрслэлд томруулсан)");
  const fLbl = X.label("", [0, 0, 0]);
  [["Ус", "#0ea5e9"], ["Этанол", "#6366f1"], ["NaCl", "#64748b"], ["CaCl₂", "#a16207"], ["Угаагч", "#16a34a"], ["Ацетон", "#dc2626"]].forEach(([n, c], i) =>
    X.add(X.bottle({ label: n, color: c, h: 0.8, r: 0.24 }), -5.0 + i * 0.62, 0, -2.4));
  // спиртийн дэн (өөрийн дөл — өнгө өөрчлөгдөнө) ба зэс утас
  X.add(X.cyl(0.32, 0.36, 0.5, X.glass()), BX, 0, 0.6); X.add(X.cyl(0.05, 0.05, 0.25, "#e5e7eb"), BX, 0.5, 0.6);
  const flO = basic(X, "#ff9d3d", 0.6), flIn = basic(X, "#5fb3ff", 0.8); flO.blending = flIn.blending = T.AdditiveBlending;
  const FC = [X.col("#ff9d3d"), X.col("#5fb3ff"), X.col("#22c55e"), X.col("#86efac")];
  const fo = new T.Mesh(new T.ConeGeometry(0.11, 0.6, 16, 1, true), flO), fi = new T.Mesh(new T.ConeGeometry(0.05, 0.28, 16, 1, true), flIn); fo.position.set(BX, 1.05, 0.6); fi.position.set(BX, 0.9, 0.6); X.g.add(fo,
    fi);
  X.tag(fo, "Дөл — Бейлштейний сорил: Cl-тэй хуванцар зэсийн хлорид үүсгэж дөлийг ногоон болгоно");
  X.add(X.tube([[BX + 1.3, 0.6, 0.6], [BX + 0.8, 0.95, 0.6], [BX + 0.15, 1.15, 0.6]], 0.012, "#b45309", { r: 0.3, m: 0.8 }), 0, 0, 0); X.add(X.cyl(0.05, 0.05, 0.6, "#78350f"), BX + 1.3, 0.3, 0.6);
  const board = X.rbox(2.3, 1.5, 0.08, 0.05, "#f8fafc", { r: 0.6 }); X.add(board, 3.9, 0.9, -2.4);
  const bt = X.text("Дахин боловсруулах код\n1 PET · 2 PE-HD · 3 PVC\n4 PE-LD · 5 PP · 6 PS", { w: 2.1, size: 40, color: "#0f172a" }); bt.position.set(3.9, 1.65, -2.35); X.g.add(bt);
  X.add(X.box(0.1, 0.9, 0.1, "#94a3b8"), 3.9, 0, -2.45);
  const hpd = X.hotplate({ color: "#f8fafc" }); hpd.g.scale.setScalar(0.6); X.add(hpd.g, -0.1, 0, 2.0); X.tag(hpd.g, "Халуун хавтан 280 °C — хэлтэрхийг хоёр хавтгай төмрийн дунд хайлуулна");
  const ice = X.vessel("beaker", { r: 0.36, h: 0.6, color: "#bae6fd", op: 0.4, level: 0.7 }); X.add(ice.g, 1.25, 0, 2.1); X.tag(ice.g, "Мөсөн ус — огцом хөргөх");
  [[-0.1, 0.05], [0.12, -0.06], [0.0, -0.14]].forEach(([dx, dz], i) => { const q = X.box(0.14, 0.12, 0.14, X.glass()); q.rotation.y = i * 0.7; X.add(q, 1.25 + dx, ice.y - 0.02, 2.1 + dz); });

  function init() {
    const R = rng(mixS(seed, 21)), types = PK.slice(); for (let i = 0; i < 2; i++) types.push(PK[Math.floor(R() * PK.length)]);
    for (let i = types.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [types[i], types[j]] = [types[j], types[i]]; }
    const bubs = new Set(); while (bubs.size < 2) bubs.add(Math.floor(R() * NF));
    fl = types.map((t, i) => ({ t, r: +(PL[t].lo + (PL[t].hi - PL[t].lo) * R()).toFixed(4), c: PAL[Math.floor(R() * PAL.length)], b: bubs.has(i) && PL[t].lo > 1.0, y: 0, ang: TAU * R(), h: 0 }));
    fl.forEach((f) => (f.r0 = f.r));
    fl.forEach((f, i) => flI.setColorAt(i, X.col(f.c)));
  }
  const top = () => cyl.y - 0.06, bot = () => 0.24;
  const eff = (f) => (f.b && !P.wet ? f.r - 0.15 : f.r);
  const stOf = (f) => { const d = rho() - eff(f); return Math.abs(d) <= 0.003 ? 0 : d > 0 ? 1 : -1; };
  function settled() { return fl.every((f) => { const s = stOf(f); return s === 0 || (s > 0 ? f.y >= top() - 1e-3 : f.y <= bot() + 1e-3); }); }
  function place(t) {
    for (let i = 0; i < NF; i++) {
      const f = fl[i]; let x, y, z, rx = 0, rz = 0;
      if (inC) { const a = (i / NF) * TAU + 0.4; x = CX + Math.cos(a) * 0.3; z = CZ + Math.sin(a) * 0.3; y = f.y; rx = 0.25 * Math.sin(t * 1.3 + i); rz = 0.25 * Math.cos(t * 1.1 + i * 2); }
      else { x = TX - 0.7 + (i % 4) * 0.46; z = TZ - 0.32 + Math.floor(i / 4) * 0.6; y = 0.12; }
      put3(flI, i, x, y, z, 1, 1, 1, rx, f.ang, rz); if (i === +P.fl - 1) { const lp = fLbl.pos; lp[0] = x; lp[1] = y + 0.15; lp[2] = z; fLbl.set(`№${i + 1}`); fLbl.show(inC); }
    }
    U(flI);
  }
  function liqVis() {
    const q = LQ[P.liq] || LQ.w, c = q[1]; cyl.setColor(c, 0.35); hcyl.setColor(c, 0.35); const r = rho();
    hyd.position.y = 1.4 + (r - 0.79) * 0.4; lblH.set(`ρ = ${r.toFixed(3)} г/см³`); sc.material = X.mat(r > 1.05 ? "#fde68a" : "#fffbeb");
  }
  function bounds(i) {
    let lo = -Infinity, hi = Infinity, eq = null; for (const [r, s] of obs[i]) { if (s < 0) lo = Math.max(lo, r); else if (s > 0) hi = Math.min(hi, r); else eq = r; }
    if (neu[i] > 0) eq = neu[i]; return { lo, hi, eq };
  }
  function setChart() {
    X.chartCfg({ x: "Хэлтэрхий №", y: "ρ, г/см³", type: "scatter", xr: [0.5, 8.5], yr: [0.85, 1.45], lines: [{ y: 0.9982, n: "ус", c: "#0ea5e9" }],
      series: [{ n: "доод хязгаар (живсэн)", c: "#dc2626" }, { n: "дээд хязгаар (хөвсөн)", c: "#2563eb" }, { n: "тэнцвэрийн нягт", c: "#16a34a" }] });
    const a = [], b = [], c = []; for (let i = 0; i < NF; i++) { const q = bounds(i); if (Number.isFinite(q.lo)) a.push([i + 1, q.lo]); if (Number.isFinite(q.hi)) b.push([i + 1, q.hi]); if (q.eq) c.push([i + 1, q.eq]); }
    X.plotSet(0, a); X.plotSet(1, b); X.plotSet(2, c);
  }
  const ukey = () => obs.map((o) => o.length).join(",") + "|" + beil.join(",") + "|" + neu.join(",") + "|" + asg.join(",") + "|" + ac.join(",");
  function drawUI() {
    const key = ukey(); if (key === uiKey) return; uiKey = key;
    const f3 = (v) => (Number.isFinite(v) ? v.toFixed(3) : "");
    const rows = fl.map((f, i) => { const q = bounds(i), rg = q.eq ? `≈ ${q.eq.toFixed(3)}` : Number.isFinite(q.lo) || Number.isFinite(q.hi) ? `${f3(q.lo) || "…"} < ρ < ${f3(q.hi) || "…"}` : "—";
      const opts = [["-", "—"]].concat(PK.map((k) => [k, `${PL[k].c} ${k.toUpperCase().replace("HDPE", "PE-HD").replace("LDPE", "PE-LD")}`])).map(([v,
        n]) => `<option value="${v}"${asg[i] === v ? " selected" : ""}>${esc(n)}</option>`).join("");
      const sw = `<span style="display:inline-block;width:12px;height:12px;border-radius:3px;border:1px solid #94a3b8;background:${f.c};vertical-align:-2px"></span>`;
      return `<tr><td style="padding:3px 4px;white-space:nowrap">${sw} <b>№${i + 1}</b></td>` +
        `<td style="padding:3px 4px;font-family:ui-monospace,Consolas,monospace">${rg}</td><td style="padding:3px 4px">${beil[i] < 0 ? "—" : beil[i] ? "ногоон" : "өнгөгүй"}</td>` +
        `<td style="padding:3px 4px">${ac[i] < 0 ? "—" : ACS[ac[i]]}</td>` +
        `<td style="padding:3px 4px"><select data-i="${i}" aria-label="№${i + 1} хэлтэрхийн код" style="min-height:34px;border-radius:8px;border:1px solid #cbd5e1;padding:2px 4px">${opts}</select></td></tr>`;
          }).join("");
    const box = X.ui(`<div style="font-weight:800;margin:2px 0 4px">Таних хүснэгт — хэлтэрхий бүрт дахин боловсруулах код оноо</div><table style="width:100%;border-collapse:collapse;font-size:12.5px">` +
      `<tr style="color:#64748b"><td>Хэлтэрхий</td><td>Нягтын муж, г/см³</td><td>Бейлштейн</td><td>Ацетон</td><td>Код</td></tr>${rows}</table>`);
    box.onchange = (e) => { const s = e.target.closest && e.target.closest("select[data-i]"); if (!s) return; const i = clamp(+s.dataset.i | 0, 0, NF - 1); asg[i] = oneOf(s.value, ["-"].concat(PK), "-");
      uiKey = ukey(); X.step(3); X.sync(); };
  }
  function record() {
    if (!inC) { X.note("Эхлээд хэлтэрхийг цилиндрт хий", true); return; } if (!settled()) { X.note("Хэлтэрхий хөдөлсөөр — тогтворжихыг хүлээ", true); return; }
    const r = +rho().toFixed(4), F = [], S = [], Q = [];
    fl.forEach((f, i) => { const s = f.y >= top() - 1e-3 && stOf(f) > 0 ? 1 : f.y <= bot() + 1e-3 && stOf(f) < 0 ? -1 : 0; obs[i].push([r, s, P.wet ? 1 : 0]); if (obs[i].length > 12) obs[i].shift();
      (s > 0 ? F : s < 0 ? S : Q).push(i + 1); });
    if (!recs.includes(r)) { recs.push(r); if (recs.length > 30) recs.shift(); }
    X.row([liqName(), +rho().toFixed(3), F.join(", ") || "—", S.join(", ") || "—", Q.join(", ") || "—"]); setChart(); drawUI(); X.step(recs.length >= 3 ? 1 : 0);
  }
  function beilTest() {
    const i = clamp((+P.fl | 0) - 1, 0, NF - 1), f = fl[i], g = f.t === "pvc"; beil[i] = g ? 1 : 0; flT = 2.5; flOn = g ? 1 : 0;
    X.row([`Бейлштейн №${i + 1}`, "—", g ? "ногоон дөл (Cl)" : "дөлийн өнгө өөрчлөгдсөнгүй", "—", "—"]); X.note(`№${i + 1}: ${g ? "ногоон дөл — хлор агуулсан (PVC)" : "ногоон өнгө гарсангүй — хлоргүй"}`); X.step(2);
      drawUI();
  }
  function aceTest() {
    const i = clamp((+P.fl | 0) - 1, 0, NF - 1), f = fl[i], r = f.t === "ps" ? 1 : f.t === "pvc" ? 2 : 0; ac[i] = r;
    X.drop([TX - 0.7 + (i % 4) * 0.46, 1.2, TZ - 0.32 + Math.floor(i / 4) * 0.6], 0.2, "#fecaca");
    X.row([`Ацетон №${i + 1}`, "—", ACT[r], "—", "—"]); X.note(`№${i + 1}: ацетоны дусал — ${ACT[r]}${r === 1 ? " (туйлгүй аморф полистирол ацетонд уусна)" : ""}`); X.step(2); drawUI();
  }
  function neuRec() {
    const i = clamp((+P.fl | 0) - 1, 0, NF - 1), f = fl[i];
    if (!inC || stOf(f) !== 0 || (f.b && !P.wet)) { X.note(`№${i + 1} дүүжлэгдээгүй (${stOf(f) > 0 ? "хөвж" : stOf(f) < 0 ? "живж" : "агаарын бөмбөлөгтэй"} байна) — концентрацийг тааруул`, true); return; }
    const r = +rho().toFixed(4); neu[i] = r; const k = asg[i], p = PL[k]; nlog.push([i, f.h, r]); if (nlog.length > 24) nlog.shift();
    const xc = p && p.ra ? (p.rc * (r - p.ra)) / (r * (p.rc - p.ra)) * 100 : NaN;
    X.row([`Тэнцвэр №${i + 1}`, +r.toFixed(3), "дүүжлэгдсэн", k && k !== "-" ? `код ${PL[k].c}` : "код оноогоогүй", Number.isFinite(xc) ? `Xc = ${nf(xc, 1)}%` : "Xc — PE/PP/PET-д"]);
    X.note(Number.isFinite(xc) ? `№${i + 1}: ρ = ${r.toFixed(3)} → кристаллаг чанар ${nf(xc, 1)}% (масс)` : `№${i + 1}: ρ = ${r.toFixed(3)} г/см³ (кристаллаг чанарыг тооцохын тулд PE/PP/PET код оноо)`); setChart();
      drawUI(); X.step(4);
  }
  function treat() {
    const i = clamp((+P.fl | 0) - 1, 0, NF - 1), f = fl[i], h = P.ht === "a" ? 2 : 1; f.h = h; f.r = rNow(f); hpT = 2.5; obs[i] = []; neu[i] = 0;
    if (inC) f.y = (top() + bot()) / 2;
    const am = !HT[f.t];
    X.row([`Дулааны боловсруулалт №${i + 1}`, "—", HN[h], "—", am ? "аморф — нягт өөрчлөгдөхгүй" : "нягтыг дахин хэмж"]);
    if (f.t === "pvc") { X.note(`№${i + 1}: хайлахгүй харлаж, хурц үнэртэй уур (HCl) гарлаа — хлортой полимерийг халуун хавтанд бүү халаа`, true); X.step(4); setChart(); drawUI(); return; }
    X.note(`№${i + 1}: хайлуулж ${h === 1 ? "мөсөн усанд огцом" : "удаан"} хөргөв${f.t === "pet" && h === 1 ? " — хэлтэрхий тунгалаг болов" : ""}. ` +
      (am ? "Аморф полимерт талст фаз үүсэхгүй тул нягт бараг өөрчлөгдөхгүй" : `Нягт өөрчлөгдсөн байх ёстой (хуучин хэмжилт хүчингүй) — тэнцвэрийн нягтыг дахин тогтоо`)); X.step(4);
    setChart(); drawUI();
  }
  function summary() {
    const ok = fl.filter((f, i) => asg[i] === f.t).length, bPvc = fl.some((f, i) => f.t === "pvc" && beil[i] >= 0), bPet = fl.some((f, i) => f.t === "pet" && beil[i] >= 0);
    const pe = fl.map((f, i) => ({ f, i })).filter(({ f, i }) => (f.t === "hdpe" || f.t === "ldpe") && neu[i] > 0 && (asg[i] === "hdpe" || asg[i] === "ldpe"));
    const best = pe.map(({ f, i }) => ({ f, i, e: nlog.find((q) => q[0] === i && q[1] === 0 && Math.abs(q[2] - f.r0) <= 0.004) })).find((q) => q.e), wetUsed = obs.some((o) => o.some((q) => q[2] === 1));
    const pair = fl.map((f, i) => ({ f, i, a: nlog.find((q) => q[0] === i && q[1] === 0), b: nlog.find((q) => q[0] === i && q[1] > 0 && Math.abs(q[2] - rNow({ ...f, h: q[1] })) <= 0.004) }))
      .find((q) => q.a && q.b && HT[q.f.t]);
    const xcT = (f) => xcOf(f.t, f.r0) * 100;
    const r = verdict("Хуванцрыг нягтаар ялгах", [
      [Math.min(1, recs.length / 3), 10, `${recs.length} өөр нягттай шингэнд ажиглалт бүртгэсэн (≥ 3)`],
      [ok / NF, 35, `Зөв таньсан: ${ok}/${NF} хэлтэрхий`],
      [(bPvc ? 0.5 : 0) + (bPet ? 0.5 : 0), 15, "Бейлштейний сорилоор PVC ↔ PET-ийг ялгасан"],
      [!!best, 15, best ? `PE хэлтэрхий №${best.i + 1}: ρ = ${best.e[2].toFixed(3)} г/см³ → Xc ≈ ${nf(xcT(best.f), 1)}%` : "PE хэлтэрхийн тэнцвэрийн нягтыг (±0.004) тогтоогоогүй"],
      [wetUsed, 10, "Угаагч дусал нэмж агаарын бөмбөлгийн алдааг арилгасан"],
      [!!pair, 15, pair ? `№${pair.i + 1}: ${HN[pair.b[1]]} — ρ ${pair.a[2].toFixed(3)} → ${pair.b[2].toFixed(3)} г/см³, Xc ${nf(xcOf(pair.f.t, pair.a[2]) * 100, 1)}% → ` +
        `${nf(xcOf(pair.f.t, pair.b[2]) * 100, 1)}%` : "Дулааны боловсруулалтын өмнө ба дараах тэнцвэрийн нягтыг (PE/PP/PET) хэмжээгүй"]],
      "Зөв хариу: " + fl.map((f, i) => `№${i + 1} — ${PL[f.t].c} ${esc(PL[f.t].n.split(" — ")[0])} (${f.r.toFixed(3)})`).join("; ") + ".");
    X.result(r.html); X.step(5);
  }
  const g10 = gate(10);
  const I = {
    title: "Хуванцрыг нягтаар ялгах: хөвөх–живэх шинжилгээ, Бейлштейний сорил, нягт ба кристаллаг чанар",
    goal: "Үл мэдэгдэх 8 хуванцар хэлтэрхийг нягт нь мэдэгдэх шингэнд (ус, этанол–ус, NaCl, CaCl₂) <b>хөвөх/живэхээр</b> ялгаж нягтын мужийг тогтоох; PVC ба PET-ийг " +
      "<b>Бейлштейний сорилоор</b> ялгах; хэлтэрхий бүрт <b>дахин боловсруулах код</b> (1 PET, 2 PE-HD, 3 PVC, 4 PE-LD, 5 PP, 6 PS) оноох; полиэтиленийн хэлтэрхийг " +
      "дүүжлэгдэх нягтаар нь хэмжиж <b>кристаллаг чанарыг</b> тооцох; хайлуулж огцом ба удаан хөргөхөд кристаллаг чанар, нягт хэрхэн өөрчлөгдөхийг харьцуулах.",
    kit: ["Хэмжээст цилиндр 250 мл (2), ареометр 0.700–1.400 г/см³", "Этанол 96%, NaCl, CaCl₂, нэрмэл ус, угаагч (гадаргуун идэвхт бодис), ацетон", "Хуванцрын хэлтэрхий 8 ширхэг (≈ 5 × 5 мм)",
      "Спиртийн дэн, зэс утас (Бейлштейн), хямсаа", "Халуун хавтан 280 °C, мөсөн ус (дулааны боловсруулалт)", "Нягтын хүснэгт: этанол–ус, NaCl, CaCl₂ уусмал (20 °C)"],
    theory: "<p><b>Хөвөх нөхцөл:</b> ρ<sub>хэлтэрхий</sub> &lt; ρ<sub>шингэн</sub> бол хөвнө, их бол живнэ, тэнцүү бол дүүжлэгдэнэ. Нягт (г/см³): PP 0.90–0.91, PE-LD 0.915–0.925, " +
      "PE-HD 0.945–0.965 (усанд хөвнө); PS 1.04–1.06; PET 1.37–1.39; PVC 1.38–1.42 (сургалтын муж — нэмэлт, дүүргэгчээс хамаарна). Шингэний нягт (20 °C): ус 0.998; этанол–ус " +
      "40% — 0.935, 50% — 0.914; NaCl 26% — 1.197; CaCl₂ 40% — 1.396.</p><p><b>Бейлштейн:</b> халаасан зэс утсыг хуванцарт хүргээд дөлөнд оруулахад хлортой полимер (PVC) " +
      "дэгдэмхий зэсийн хлорид үүсгэж дөлийг ногоон болгоно. <b>Ацетон:</b> аморф PS-ийг уусгаж, PVC-г бага зэрэг хавдаана; " +
      "PE, PP, PET өөрчлөгдөхгүй. <b>Кристаллаг чанар:</b> талст хэсэг нягт; масс хувиар X<sub>c</sub> = ρ<sub>c</sub>(ρ − ρ<sub>a</sub>)/(ρ(ρ<sub>c</sub> − ρ<sub>a</sub>)); " +
      "PE: ρ<sub>a</sub> = 0.855, ρ<sub>c</sub> = 1.000; PP: 0.850 / 0.946; PET: 1.335 / 1.455 г/см³. Нимгэн хэлтэрхийн гадаргууд агаарын бөмбөлөг наалдаж хуурамчаар хөвүүлдэг тул угаагч дусал нэмнэ.</p>" +
      "<p><b>Дулааны түүх:</b> хайлмагийг мөсөн усанд огцом хөргөхөд гинж талстжиж амжихгүй — X<sub>c</sub> ба нягт буурна (PET бараг аморф, тунгалаг болно); удаан хөргөж " +
      "Tg-ээс дээш жигнэхэд талст томорч нягт өснө. PS, PVC аморф тул нягт бараг өөрчлөгдөхгүй. Боловсруулалтын X<sub>c</sub>-ийн өөрчлөлт — сургалтын утга.</p>",
    safety: "Этанол, ацетон шатамхай — спиртийн дэнг тэдгээрийн савнаас хол, дөлийг хараа хяналтгүй бүү орхи. Бейлштейний сорилд PVC-ээс бага хэмжээний HCl, хлорт органик уур ялгарна — " +
      "зөвхөн татах шүүгээнд, маш жижиг хэсгээр. Халуун зэс утсыг хямсаагаар барина. " +
      "Хайлсан хуванцар, 280 °C-ийн хавтан түлэнхий үүсгэнэ — халуунд тэсвэртэй бээлий; PVC-г халуун хавтанд бүү хайлуул (HCl ялгарна). CaCl₂ уусгахад дулаан ялгарна; нүдэнд цацагдвал усаар сайтар угаана.",
    steps: ["Шингэнийг сонгож (нягтыг ареометрээр шалга) «Хэлтэрхий хийх» → тогтворжсоны дараа «Ажиглалт бүртгэх»", "Шингэн, концентрацийг сольж ≥ 3 нягтад давт (угаагч дусал нэмэх)",
      "PVC ба PET-ийг Бейлштейний сорилоор, PS-ийг ацетоны дуслаар шалга", "Таних хүснэгтэд код оноо", "PE хэлтэрхийг дүүжлэгдэх хүртэл этанол нэмж тэнцвэрийн нягтыг бүртгэ; хайлуулж хөргөөд дахин хэмж", "«Дүгнэлт»"],
    params: [
      { k: "liq", n: "Шингэн", opts: Object.keys(LQ).map((k) => [k, LQ[k][0]]), v: "w" },
      { k: "ce", n: "Этанол (масс)", u: "%", min: 0, max: 100, step: 1, v: 40 },
      { k: "cn", n: "NaCl (масс)", u: "%", min: 0, max: 26, step: 0.5, v: 20 },
      { k: "cc", n: "CaCl₂ (масс)", u: "%", min: 0, max: 40, step: 0.5, v: 40 },
      { k: "wet", n: "Угаагч дусал нэмсэн", bool: true, v: false },
      { k: "fl", n: "Сонгосон хэлтэрхий", opts: Array.from({ length: NF }, (_, i) => [String(i + 1), `№${i + 1}`]), v: "1" },
      { k: "ht", n: "Дулааны боловсруулалт", opts: [["q", "Хайлуулж мөсөн усанд огцом хөргөх"], ["a", "Хайлуулж удаан хөргөөд 120 °C-т жигнэх"]], v: "q" },
    ],
    actions: [{ k: "drop", n: "Хэлтэрхий хийх", icon: "drop", pri: true }, { k: "rec", n: "Ажиглалт бүртгэх", icon: "rec" }, { k: "beil", n: "Бейлштейний сорил", icon: "zap" },
      { k: "ace", n: "Ацетоны дусал", icon: "drop" },
      { k: "neu", n: "Тэнцвэрийн нягт бүртгэх", icon: "check" }, { k: "heat", n: "Хайлуулж хөргөх (№)", icon: "fire" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хэлтэрхий №", y: "ρ, г/см³", type: "scatter", series: [{ n: "" }, { n: "" }, { n: "" }] },
    cols: ["Шингэн", "ρ, г/см³", "Хөвсөн №", "Живсэн №", "Дүүжилсэн №"],
    view: { pos: [-0.6, 5.2, 12.2], target: [-0.6, 1.6, 0] },
    reset() {
      seed = newSeed(); init(); inC = false; obs = fl.map(() => []); beil = fl.map(() => -1); neu = fl.map(() => 0); asg = fl.map(() => "-"); recs = []; flT = 0; flOn = -1; uiKey = ""; nlog = []; hpT = 0;
      ac = fl.map(() => -1);
      fl.forEach((f) => (f.y = 0)); liqVis(); place(0); setChart(); drawUI(); X.clearRows(); X.result(null);
    },
    onParam(k) {
      if (k === "liq") { if (inC) { inC = false; X.note("Шинэ шингэн — хэлтэрхийг угааж хатаагаад дахин хий"); } X.step(0); }
      if (k === "liq" || k === "ce" || k === "cn" || k === "cc") liqVis(); if (k === "wet" && P.wet) X.step(1); place(0);
    },
    onAction(k) {
      if (k === "drop") { inC = true; const m = (top() + bot()) / 2; fl.forEach((f) => (f.y = m)); X.step(0); X.note("Хэлтэрхийг цилиндрт хийж хутгав"); }
      else if (k === "rec") record(); else if (k === "beil") beilTest(); else if (k === "ace") aceTest(); else if (k === "neu") neuRec(); else if (k === "heat") treat(); else if (k === "chk") summary();
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05);
      if (inC) fl.forEach((f) => { const d = rho() - eff(f); if (Math.abs(d) <= 0.003) f.y += clamp(((top() + bot()) / 2 - f.y) * 0.2, -0.02, 0.02) * dt;
        else { const v = Math.sign(d) * clamp(Math.abs(d) * 20, 0.08, 0.8); f.y = clamp(f.y + v * dt, bot(), top()); } });
      if (hpT > 0) { hpT = Math.max(0, hpT - dt); hpd.set(hpT > 0.6 ? 1 : 0); }
      if (flT > 0) { flT = Math.max(0, flT - dt); } const g = flT > 0 && flOn === 1; flO.color.copy(FC[g ? 2 : 0]); flIn.color.copy(FC[g ? 3 : 1]);
      const fs = 0.92 + 0.08 * Math.sin(fin(t) * 23); fo.scale.set(1, fs, 1);
      if (g10(dt)) place(fin(t));
    },
    read() {
      const F = [], S = [], Q = []; if (inC) fl.forEach((f, i) => { const s = stOf(f); (s > 0 ? F : s < 0 ? S : Q).push(i + 1); }); const i = clamp((+P.fl | 0) - 1, 0, NF - 1);
      return [["Шингэн", liqName()], ["Нягт (ареометр)", rho().toFixed(3), "г/см³"], ["Хөвөх", inC ? F.join(", ") || "—" : "—"], ["Живэх", inC ? S.join(", ") || "—" : "—"],
        ["Дүүжлэгдэх", inC ? Q.join(", ") || "—" : "—"], [`№${i + 1} · Бейлштейн`, beil[i] < 0 ? "хийгээгүй" : beil[i] ? "ногоон дөл" : "өнгөгүй"],
        ["Тогтворжсон", inC ? (settled() ? "тийм" : "хөдөлж байна") : "—"], ["Угаагч дусал", P.wet ? "нэмсэн" : "үгүй"]];
    },
    busy: () => inC && !settled(),
    snap: () => ({ sd: seed, c: inC, y: fl.map((f) => +f.y.toFixed(4)), o: obs.map((o) => o.map((q) => q.slice())), b: beil.slice(), n: neu.slice(), a: asg.slice(), r: recs.slice(), h: fl.map((f) => f.h), ac: ac.slice(),
      nl: nlog.map((q) => q.slice()) }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = int(s.sd, 1, 4294967295, seed); init(); inC = s.c === true;
      fl.forEach((f, i) => { f.h = int(Array.isArray(s.h) ? s.h[i] : 0, 0, 2, 0); f.r = rNow(f); }); hpT = 0; hpd.set(0);
      nlog = arr(s.nl, 24).filter(Array.isArray).map((q) => [int(q[0], 0, NF - 1, 0), int(q[1], 0, 2, 0), num(q[2], 0.7, 1.5, 1)]);
      fl.forEach((f, i) => (f.y = num(Array.isArray(s.y) ? s.y[i] : 0, 0, 4, 0)));
      obs = fl.map((_, i) => arr(Array.isArray(s.o) ? s.o[i] : [], 12).filter(Array.isArray).map((q) => [num(q[0], 0.7, 1.5, 1), int(q[1], -1, 1, 0), int(q[2], 0, 1, 0)]));
      beil = fl.map((_, i) => int(Array.isArray(s.b) ? s.b[i] : -1, -1, 1, -1));
      ac = fl.map((_, i) => int(Array.isArray(s.ac) ? s.ac[i] : -1, -1, 2, -1)); neu = fl.map((_, i) => num(Array.isArray(s.n) ? s.n[i] : 0, 0, 1.5, 0));
      asg = fl.map((_, i) => oneOf(Array.isArray(s.a) ? s.a[i] : "-", ["-"].concat(PK), "-")); recs = arr(s.r, 30).map((v) => num(v, 0.7, 1.5, 1)); uiKey = "";
      liqVis(); place(0); setChart(); drawUI();
    },
    dispose() { X.ui(""); },
  };
  return I;
};

/* ======================= bio — хөрс ба компост дахь биозадрал: CO₂ респирометр, масс алдалт ======================= */
M.bio = (X) => {
  const P = X.p, DEND = 182, MS = 10;
  // wc — нүүрстөрөгчийн масс хувь (томьёогоор); kr, lag, dm — сургалтын утга (компост 58 °C)
  const SP = [
    { n: "Хоосон (зөвхөн инокулум)", s: "Хоосон", c: "#78716c" },
    { n: "Цаас — целлюлоз (эерэг жишиг)", s: "Цаас", wc: 0.444, kr: 0.045, lag: 3, dm: 0.9, ty: "bio", c: "#f8fafc" },
    { n: "Крахмалын хальс (TPS)", s: "Крахмал", wc: 0.43, kr: 0.06, lag: 2, dm: 0.88, ty: "bio", c: "#fde68a" },
    { n: "PLA хальс", s: "PLA", wc: 0.5, kr: 0.035, lag: 15, dm: 0.9, ty: "hyd", c: "#e0f2fe" },
    { n: "Полиэтилен хальс", s: "PE", wc: 0.857, kr: 0.0002, lag: 30, dm: 0.05, ty: "inert", c: "#f1f5f9" },
  ];
  const MED = { soil: ["Хөрс", 25, 0.3, "#5b4636"], comp: ["Үйлдвэрийн компост", 58, 1, "#3f3122"] };
  const thCO2 = (i) => (MS * SP[i].wc * 44) / 12;
  let seed = 1, day = 0, run = false, st = [], cb = 0, wk = [], dg = [], rep = [6, 6, 6, 6], arc = { soil: null, comp: null }, cls = [false, false, false, false, false, false, false, false], uiKey = "";
  // CO₂ хавх: 0.5 М NaOH 500 мл = 250 ммоль (125 ммоль CO₂ шингээнэ); BaCl₂ нэмээд 20 мл аликвотыг (1/25) HCl 0.25 М-ээр буцаан титрлэнэ
  const N0 = 250, CH = 0.25, AL = 25, MN0 = 100, MNC = 10; let tl = [], tt = [], mnl = [], v45 = null;
  const cum = (i) => cb + (i ? st[i][1] * thCO2(i) : 0), tload = (i) => clamp((((cum(i) - tl[i][1]) / 44) * 1000) / (N0 / 2), 0, 2);
  const bell = (x, o, s) => Math.exp(-(((x - o) / s) ** 2));
  const fM = () => (P.med === "comp" ? bell(+P.T, 58, 12) : 0.35 * bell(+P.T, 30, 12)), fW = () => bell(+P.w, 55, 22);
  const fH = () => Math.exp((-80000 / RG) * (1 / (+P.T + 273.15) - 1 / 331.15)) * ((0.3 + 0.7 * sig((+P.T - 57) / 2.5)) / (0.3 + 0.7 * sig(0.4)));
  function step(h) {
    const m = fM(), w = fW(), th = (50 / +P.th) ** 0.5, hy = fH();
    cb += 0.09 * (P.med === "comp" ? 1 : 0.28) * m * w * (0.6 + 0.4 * Math.exp(-day / 40)) * h;
    for (let i = 1; i < 5; i++) {
      const s = SP[i], q = st[i], lr = s.ty === "hyd" ? (hy * w ** 0.3) / s.lag : (m * w) / s.lag;
      if (q[0] < 1) q[0] = Math.min(1, q[0] + lr * th * h);
      else { const k = s.kr * th * (s.ty === "hyd" ? hy * m * w : m * w); q[1] += k * Math.max(0, s.dm - q[1]) * h; }
      q[2] = s.ty === "inert" ? q[1] : clamp((q[1] / s.dm) * (s.dm + 0.08) * 1.05, 0, 1);
    }
    day += h;
  }
  function advance(days) { let rem = days; while (rem > 1e-9 && day < DEND) { const h = Math.min(rem, 0.25, DEND - day); const d0 = Math.floor(day / 7); step(h); rem -= h; if (Math.floor(day / 7 +
    1e-9) > d0) weekly(); } }
  function weekly() {
    const d = Math.round(day); if (wk.length && wk[wk.length - 1][0] === d) return;
    const R = rng(mixS(seed, 4000 + d)), cbm = +(cb * (1 + 0.015 * R.g())).toFixed(3), c = [1, 2, 3, 4].map((i) => +((cb + st[i][1] * thCO2(i)) * (1 + 0.015 * R.g())).toFixed(3));
    wk.push([d, cbm].concat(c)); if (wk.length > 27) wk.shift();
    const D = [1, 2, 3, 4].map((i) => ((c[i - 1] - cbm) / thCO2(i)) * 100); arc[P.med] = [d].concat(D.map((v) => +v.toFixed(2)));
    if (P.med === "comp" && !v45 && d >= 45) v45 = [d, +D[0].toFixed(2)];
    X.row([d, "D, % (CO₂)", cbm, rv(D[0], 1), rv(D[1], 1), rv(D[2], 1), rv(D[3], 1)]); setChart(); X.step(1); if (d >= 90) X.step(3);
  }
  const Dm = (e, i) => ((e[1 + i] - e[1]) / thCO2(i)) * 100;

  /* ---- 3D: инкубатор, 5 биореактор, CO₂ хавх, насос, жин, дэлгэц ---- */
  const IX = -0.9, JX = (i) => -4.2 + i * 1.65, JZ = -0.9, TZ = 1.0;
  X.add(X.rbox(8.2, 0.25, 2.3, 0.08, "#334155", { r: 0.5 }), IX, 0, JZ);
  const cab = X.add(X.box(8.0, 2.4, 2.1, X.glass()), IX, 0.25, JZ); cab.renderOrder = 2; X.tag(cab, "Инкубатор — тогтмол температур (хөрс 25 °C, компост 58 °C)");
  const jars = [], frag = imesh(X, new T.BoxGeometry(0.13, 0.012, 0.13), own(X, "#ffffff", { r: 0.5 }), 64);
  const traps = [], bubs = [];
  SP.forEach((s, i) => {
    const j = X.vessel("beaker", { r: 0.55, h: 1.5, color: "#3f3122", op: 0.97, level: 0.55 }); X.add(j.g, JX(i), 0.25, JZ); jars.push(j);
    X.tag(j.g, `Биореактор ${i + 1}: ${s.n}`); X.add(X.cyl(0.6, 0.6, 0.08, "#1f2937", { r: 0.5 }), JX(i), 0.25 + 1.55, JZ);
    const tp = X.vessel("flask", { r: 0.3, h: 0.75, color: "#e0f2fe", op: 0.4, level: 0.5 }); X.add(tp.g, JX(i), 0, TZ); traps.push(tp); X.tag(tp.g, `CO₂ хавх ${i + 1} (NaOH 0.5 М, 500 мл) — ханах дөхөхөд ягаан`);
    X.add(X.tube([[JX(i), 1.85, JZ], [JX(i) + 0.15, 2.3, JZ + 0.7], [JX(i), 1.0, TZ], [JX(i), 0.35, TZ]], 0.022, "#cbd5e1", { r: 0.4 }), 0, 0, 0);
    bubs.push(bubbler(X, tp.g, 8, { y0: 0.05, y1: 0.33, r: 0.12, size: 0.025, speed: 0.5, k: i * 7 }));
    const tx = X.text(s.s, { w: 0.6, size: 44, color: "#0f172a", bg: "#f8fafc" }); tx.position.set(JX(i), 0.62, TZ + 0.31); X.g.add(tx);
  });
  X.tag(frag, "Булсан хальсны хэсгүүд — задрахад жижгэрч алга болно (PLA гидролизлогдоход цайж хэврэгшинэ)");
  const FRC = SP.map((s) => X.col(s.c)), fragW = [0, 1, 2, 3, 4].map((k) => X.col(mixc("#e0f2fe", "#fafaf9", k / 4)));
  const pump = X.device({ w: 0.8, h: 0.55, d: 0.7, screen: false, label: "Насос", labelY: 0.28 }); X.add(pump.g, -4.9, 0, 2.0); X.tag(pump.g, "Агаарын насос — CO₂-гүй агаар (натрийн шохойн шүүлтүүр)");
  const bal = X.device({ w: 1.4, h: 0.45, d: 1.2, screen: { w: 1.0, h: 0.24, y: 0.27, px: 256 } }); X.add(bal.g, 4.3, 0, 1.4, -0.3); X.tag(bal.g, "Аналитик жин — ухсан, угааж хатаасан хальс");
  const mon = X.monitor({ w: 2.3, h: 1.5 }); X.add(mon.g, 4.3, 0, -1.7, -0.25); X.tag(mon.mesh, "Респирометрийн дэлгэц");
  const lblD = X.label("", [IX, 3.1, JZ]);

  function placeFrag() {
    let n = 0;
    for (let i = 1; i < 5; i++) { const dis = st[i] ? st[i][2] : 0, c = i === 3 && st[3] ? fragW[Math.round(st[3][0] * 4)] : FRC[i], y = 0.25 + jars[i].y + 0.01;
      for (let k = 0; k < 16; k++, n++) { const h = hash(i * 31 + k * 7.3), sc = 1 - 0.55 * dis;
        if (h < dis * 1.02) { hide(frag, n); continue; } put(frag, n, JX(i) - 0.26 + (k % 4) * 0.17 + (h - 0.5) * 0.04, y, JZ - 0.15 + Math.floor(k / 4) * 0.12, sc, 1, sc, h * 2); frag.setColorAt(n, c); } }
    U(frag);
  }
  function trapVis() { traps.forEach((tp, i) => { const f = tl.length ? clamp(tload(i), 0, 1) : 0; tp.setColor(mixc("#e0f2fe", "#fda4af", f > 0.8 ? 1 : f * 0.4), 0.45); }); }
  function medVis() { const c = (MED[P.med] || MED.soil)[3]; jars.forEach((j) => j.setColor(c, 0.97)); }
  function setChart() {
    if (P.cv === "co2") { X.chartCfg({ x: "Хугацаа, хоног", y: "Хуримтлагдсан CO₂, г", type: "both", xr: [0, DEND], yr: null, lines: [], series: SP.map((s) => ({ n: s.s,
      c: s.c === "#f8fafc" ? "#2563eb" : s.c === "#fde68a" ? "#ca8a04" : s.c === "#e0f2fe" ? "#0891b2" : s.c === "#f1f5f9" ? "#64748b" : "#78716c" })) });
      SP.forEach((_, i) => X.plotSet(i, wk.map((e) => [e[0], e[1 + i]]))); return; }
    if (P.cv === "mn") { X.chartCfg({ x: "Хугацаа, хоног", y: "PLA Mn, кг/моль", type: "both", xr: [0, DEND], yr: [0, 110], lines: [{ y: MNC, n: "шингээх босго ≈ 10", c: "#16a34a" }],
      series: [{ n: "Хөрс", c: "#92400e" }, { n: "Компост", c: "#0891b2" }] });
      [0, 1].forEach((m) => X.plotSet(m, mnl.filter((q) => q[2] === m).map((q) => [q[0], q[1]]))); return; }
    if (P.cv === "rt") { X.chartCfg({ x: "Хугацаа, хоног", y: "CO₂ ялгаралтын хурд, г/хоног", type: "line", xr: [0, DEND], yr: null, lines: [], series: SP.map((s, i) => ({ n: s.s,
      c: ["#78716c", "#2563eb", "#ca8a04", "#0891b2", "#64748b"][i] })) });
      SP.forEach((_, i) => X.plotSet(i, wk.slice(1).map((e, j) => [e[0], +((e[1 + i] - wk[j][1 + i]) / Math.max(1, e[0] - wk[j][0])).toFixed(4)]))); return; }
    if (P.cv === "m") { X.chartCfg({ x: "Хугацаа, хоног", y: "Масс алдалт, %", type: "scatter", xr: [0, DEND], yr: [0, 100], lines: [], series: SP.slice(1).map((s, i) => ({ n: s.s, c: ["#2563eb", "#ca8a04", "#0891b2",
      "#64748b"][i] })) });
      for (let i = 1; i < 5; i++) X.plotSet(i - 1, dg.filter((d) => d[0] === i).map((d) => [d[1], d[2]])); return; }
    X.chartCfg({ x: "Хугацаа, хоног", y: "Биозадрал D, % (CO₂-оор)", type: "both", xr: [0, DEND], yr: [-5, 100], lines: [{ y: 70, n: "жишиг ≥ 70% (45 хоног)", c: "#16a34a" }, { y: 90, n: "90%", c: "#7c3aed" }],
      series: SP.slice(1).map((s, i) => ({ n: s.s, c: ["#2563eb", "#ca8a04", "#0891b2", "#64748b"][i] })) });
    for (let i = 1; i < 5; i++) X.plotSet(i - 1, wk.map((e) => [e[0], +Dm(e, i).toFixed(2)]));
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, e = wk[wk.length - 1]; c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    txt(c, `${(MED[P.med] || MED.soil)[0]} · ${+P.T} °C · чийг ${+P.w}%`, 30, 48, { f: F(34, 800), c: "#93c5fd" }); txt(c, `${Math.floor(day)} хоног`, W - 30, 48, { f: F(34, 800), c: "#fde68a", a: "right" });
    for (let i = 1; i < 5; i++) { const y = 120 + (i - 1) * 120, v = e ? clamp(Dm(e, i), 0, 100) : 0; txt(c, SP[i].s, 30, y, { f: F(32, 800), c: "#e2e8f0" });
      c.fillStyle = "#1e293b"; c.fillRect(250, y - 26, 600, 52); c.fillStyle = ["#3b82f6", "#eab308", "#06b6d4", "#94a3b8"][i - 1]; c.fillRect(250, y - 26, 6 * v, 52);
      txt(c, e ? `${nf(Dm(e, i), 1)}%` : "—", W - 30, y, { f: F(32, 800), c: "#f8fafc", a: "right" });
      if (tl.length) { const q = tload(i); txt(c, `хавх ${Math.round(Math.min(1, q) * 100)}%${q >= 0.96 ? " ханасан" : ""}`, 30, y + 40, { f: F(22, 700), c: q >= 0.8 ? "#fda4af" : "#94a3b8" }); } }
    txt(c, `Хоосон CO₂: ${e ? nf(e[1], 2) : "—"} г · хавх ${tl.length ? Math.round(Math.min(1, tload(0)) * 100) : 0}% · ThCO₂ (цаас) ${nf(thCO2(1), 1)} г`, 30, H - 40,
      { f: F(26, 700), c: "#a7f3d0" }); mon.refresh();
  }
  function drawUI() {
    const key = cls.join(","); if (key === uiKey) return; uiKey = key;
    const cb2 = (j, lab) => `<label style="display:inline-flex;align-items:center;gap:6px;min-height:32px;margin-right:10px"><input type="checkbox" data-j="${j}"${cls[j] ? " checked" : ""}> ${esc(lab)}</label>`;
    const box = X.ui(`<div style="font-weight:800;margin:2px 0 4px">Ангилал — дүгнэлтээ тэмдэглэ</div>` +
      `<div style="font-size:12.5px;color:#475569;margin-bottom:2px">Үйлдвэрийн компостод задрах (6 сард жишгийн ≥ 90%):</div><div>${[1, 2, 3, 4].map((i) => cb2(i - 1, SP[i].s)).join("")}</div>` +
      `<div style="font-size:12.5px;color:#475569;margin:4px 0 2px">Хөрсөнд (25 °C) задрах:</div><div>${[1, 2, 3, 4].map((i) => cb2(i + 3, SP[i].s)).join("")}</div>`);
    box.onchange = (ev) => { const t = ev.target; if (!t || !t.matches || !t.matches("input[data-j]")) return; const j = clamp(+t.dataset.j | 0, 0, 7); cls[j] = !!t.checked; uiKey = cls.join(","); X.step(4); X.sync(); };
  }
  function dig() {
    const i = clamp(+P.smp | 0, 1, 4); if (rep[i - 1] <= 0) { X.note(`${SP[i].s}: давтан дээж дууссан (6/6)`, true); return; } if (day < 1) { X.note("Туршилт эхлээгүй — эхлээд хэдэн хоног ажиллуул", true); return; }
    rep[i - 1]--; const loss = clamp(st[i][2] * 100 + 2 * rng(mixS(seed, 6000 + Math.round(day) * 5 + i)).g(), 0, 100), m = MS * (1 - loss / 100);
    dg.push([i, Math.round(day), +loss.toFixed(1), P.med === "comp" ? 1 : 0]); if (dg.length > 24) dg.shift();
    const cells = [1, 2, 3, 4].map((k) => (k === i ? +loss.toFixed(1) : "—")); X.row([Math.round(day), `Масс алдалт, % — ${SP[i].s}`, "—"].concat(cells));
    bal.scr.set(`${m.toFixed(3)} г`); X.note(`${SP[i].s}: ${MS} г → ${m.toFixed(3)} г (масс алдалт ${nf(loss, 1)}%) — задралын бүтээгдэхүүнээс гадна бутарсан хэсэг шигшүүрээр алдагдана`);
    X.step(2); if (P.cv === "m") setChart();
  }
  function resetRun() { day = 0; run = false; cb = 0; st = SP.map(() => [0, 0, 0]); wk = [[0, 0, 0, 0, 0, 0]]; rep = [6, 6, 6, 6]; tl = SP.map(() => [0, 0]);
    if (P.med === "comp") v45 = null; placeFrag(); setChart(); }
  // PLA-ийн Mn: абиотик гидролиз (хоцрогдлын үе) → бичил биетэн шингээх босго ≈ 10 кг/моль (сургалтын утга)
  const mnNow = () => MN0 / (1 + 9 * st[3][0] + 25 * st[3][1]);
  function measMn() {
    if (day < 1) { X.note("Туршилт эхлээгүй — эхлээд хэдэн хоног ажиллуул", true); return; }
    const v = mnNow() * (1 + 0.03 * rng(mixS(seed, 8000 + Math.round(day * 10))).g()), d = Math.round(day); mnl.push([d, +v.toFixed(2), P.med === "comp" ? 1 : 0]); if (mnl.length > 24) mnl.shift();
    X.row([d, `PLA Mn (гель нэвчүүлэх хроматографи) — ${(MED[P.med] || MED.soil)[0]}`, "—", "—", "—", `${nf(v, 1)} кг/моль`, "—"]);
    X.note(`PLA: Mn = ${nf(v, 1)} кг/моль (анх ${MN0})${v > MNC ? " — гидролиз үргэлжилж байна, бичил биетэн шингээхэд гинж хэт урт" : " — босгоос доош: бичил биетэн шингээж CO₂ ялгарна"}`);
    X.step(2); if (P.cv === "mn") setChart();
  }
  function titrate() {
    const i = clamp(+P.tr | 0, 0, 4), d0 = tl[i][0]; if (day - d0 < 0.5) { X.note("Хавхыг саяхан сольсон — CO₂ хуримтлагдахыг хүлээ", true); return; }
    const g = cum(i) - tl[i][1], n = (g / 44) * 1000, cap = Math.min(n, (N0 / 2) * 0.96), sat = n > cap + 1e-9;
    const V = Math.max(0, ((N0 - 2 * cap) / AL / CH) * (1 + 0.004 * rng(mixS(seed, 7000 + Math.round(day * 10) + i)).g())), Vr = Math.round(V * 20) / 20;
    const nC = Math.max(0, (N0 - AL * CH * Vr) / 2), gC = (nC * 44) / 1000;
    tt.push([i, +d0.toFixed(1), +day.toFixed(1), Vr, +gC.toFixed(3), sat ? 1 : 0]); if (tt.length > 20) tt.shift(); tl[i] = [day, cum(i)];
    const cells = [1, 2, 3, 4].map((k) => (k === i ? `${nf(gC, 2)} г` : "—"));
    X.row([Math.round(day), `Титр: ${SP[i].s} (${nf(d0, 0)}–${nf(day, 0)} хоног), V(HCl) = ${nf(Vr, 2)} мл`, i === 0 ? `${nf(gC, 2)} г` : "—"].concat(cells));
    X.note(sat ? `ХАВХ ХАНАСАН: V(HCl) = ${nf(Vr, 2)} мл — NaOH бараг дууссан, CO₂-ийн нэг хэсэг алдагдсан. Идэвхтэй үед хавхыг ойр ойрхон соль`
      : `n(CO₂) = (n(NaOH)₀ − ${AL}·c(HCl)·V)/2 = (${N0} − ${AL}·${CH}·${nf(Vr, 2)})/2 = ${nf(nC, 1)} ммоль → ${nf(gC, 3)} г CO₂ (хавх шинэчлэгдэв)`, sat); X.step(1);
  }
  // масс алдалт ↔ CO₂-оор тооцсон задрал (сүүлийн ухсан дээж ба тэр өдрийн D): задрал ≠ эрдэсжилт
  function massBal() {
    const out = [];
    for (let i = 1; i < 5; i++) { const d = dg.filter((q) => q[0] === i).pop(); if (!d) continue; const e = wk.filter((q) => q[0] <= d[1]).pop(); if (!e || d[3] !== (P.med === "comp" ? 1 : 0)) continue;
      out.push(`${SP[i].s}: масс алдалт ${nf(d[2], 1)}% ↔ CO₂ ${nf(Dm(e, i), 1)}% (${d[1]}-р хоног)`); }
    return out.length ? "<br>Масс ба CO₂-ийн харьцуулалт — " + out.join("; ") + ". Масс алдалт их гарвал бутарч шигшүүрээр алдагдсан хэсэг (эрдэсжээгүй)." : "";
  }
  function summary() {
    const truth = [true, true, true, false, true, true, false, false], ok = cls.filter((v, j) => v === truth[j]).length;
    const e45 = v45, ref45 = v45 ? v45[1] : NaN, maxDay = Math.max(arc.soil ? arc.soil[0] : 0, arc.comp ? arc.comp[0] : 0);
    const samples = new Set(dg.map((d) => d[0])).size, both = (arc.soil?.[0] ?? 0) >= 28 && (arc.comp?.[0] ?? 0) >= 28, tOk = tt.filter((q) => !q[5]);
    const tPair = tOk.some((q) => q[0] === 0) && tOk.some((q) => q[0] > 0);
    const r = verdict("Биозадрал", [
      [Number.isFinite(ref45) && ref45 >= 70, 15, `Хүчинтэй байдал: компостод жишиг (цаас) ${e45 ? e45[0] : 45}-р хоногт ${Number.isFinite(ref45) ? nf(ref45, 1) + "%" : "хэмжээгүй"} (≥ 70%)`],
      [maxDay >= 90, 10, `Туршилтын үргэлжлэх хугацаа ${Math.round(maxDay)} хоног (≥ 90)`],
      [Math.min(1, samples / 3), 15, `Масс алдалтыг ${samples} дээжид ухаж жинлэсэн (≥ 3)`],
      [both, 15, `Хөрс (${arc.soil ? arc.soil[0] : 0} хоног) ба компост (${arc.comp ? arc.comp[0] : 0} хоног) хоёуланд туршсан (тус бүр ≥ 28)`],
      [tPair ? 1 : tOk.length ? 0.5 : 0, 10, `Буцаан титрлэлт: ${tOk.length} хавх (ханаагүй)${tt.length > tOk.length ? `, ${tt.length - tOk.length} ханасан` : ""} — хоосон ба дээжийн хавх хоёуланг`],
      [mnl.filter((q) => q[2] === 1).length >= 3 ? 1 : mnl.length ? 0.5 : 0, 5, `PLA-ийн Mn-ийг ${mnl.length} удаа хэмжсэн (компостод ≥ 3) — гидролиз ба бичил биетний үе шатыг ялгах`],
      [ok / 8, 20, `Ангилал: ${ok}/8 зөв (компост: цаас, крахмал, PLA задарна, PE үгүй; хөрсөнд PLA бараг задрахгүй — Tg ≈ 60 °C-аас доош гидролиз удаан)`],
      [+P.w >= 45 && +P.w <= 65, 10, `Чийг ${+P.w}% (45–65% — бичил биетний оновчтой муж)`]],
      ["soil", "comp"].filter((m) => arc[m]).map((m) => `${MED[m][0]} (${arc[m][0]} хоног): ` + [1, 2, 3, 4].map((i) => `${SP[i].s} ${nf(arc[m][i], 1)}%`).join(", ")).join("<br>") +
      (Number.isFinite(ref45) ? "" : "<br>Тэмдэглэл: хүчинтэй байдлыг компостын туршилтаар (≥ 45 хоног) шалгана.") + massBal());
    X.result(r.html); X.step(5);
  }
  const g2 = gate(2), g8 = gate(8);
  const I = {
    title: "Биозадрах полимер: хөрс ба компост дахь CO₂ ялгаралт, масс алдалт, биозадралын хувь",
    goal: "Цаас (эерэг жишиг), крахмалын хальс, PLA, полиэтиленийг <b>хөрс ба үйлдвэрийн компостод</b> булж, битүү биореакторт ялгарах <b>CO₂</b>-ийг NaOH хавхаар долоо хоног бүр " +
      "хэмжих; хоосон реакторын CO₂-ийг хасаж онолын ThCO₂-оос <b>биозадралын хувийг</b> тооцох; давтан дээжийг ухаж <b>масс алдалтыг</b> жинлэх; гидролиз ба бичил биетний " +
      "задралын ялгааг (температур, чийг, хальсны зузаан, PLA-ийн Mn-ийн бууралт) судалж материалыг ангилах.",
    kit: ["Битүү биореактор 5 (2 л), инкубатор 20–65 °C", "Боловсорсон компост / шимт хөрс (инокулум), чийгийг 45–65% барих", "CO₂ хавх: NaOH 0.5 М, BaCl₂, HCl 0.25 М-ээр буцаан титрлэх",
      "Хальс: цаас (целлюлоз), термопластик крахмал, PLA, PE — тус бүр 10 г, 6 давтан", "Шигшүүр 2 мм, аналитик жин 0.001 г, CO₂-гүй агаарын насос", "Гель нэвчүүлэх хроматограф (PLA-ийн Mn)"],
    theory: "<p><b>Биозадрал</b> = полимерийн нүүрстөрөгч бичил биетний үйл ажиллагаагаар CO₂ болох (аэроб): D = (CO₂<sub>дээж</sub> − CO₂<sub>хоосон</sub>)/ThCO₂·100%, " +
      "ThCO₂ = m·w<sub>C</sub>·44/12 (w<sub>C</sub>: целлюлоз 0.444, PLA 0.500, PE 0.857). Хавхад CO₂ + 2NaOH → Na₂CO₃ + H₂O; BaCl₂ нэмж карбонатыг тунадасжуулаад " +
      "үлдсэн NaOH-ийг HCl-ээр титрлэнэ: n(CO₂) = (n(NaOH)₀ − c(HCl)·V·25)/2 " +
      "(20 мл аликвот = 1/25). Хавх 125 ммоль (5.5 г) CO₂ шингээх чадалтай — идэвхтэй задралын үед ойр ойрхон солихгүй бол ханана.</p>" +
      "<p><b>Үе шат:</b> хоцрогдлын үе (бичил биетэн дасан зохицох, PLA-д эхлээд абиотик гидролизоор M<sub>n</sub> буурах) → идэвхтэй задрал (≈ нэгдүгээр эрэмбэ) → тавцан. " +
      "PLA-ийн гидролиз Tg ≈ 55–60 °C-аас дээш огцом хурдасна — компостод (58 °C) задарч, хөрсөнд (25 °C) бараг задрахгүй. Бичил биетэн зөвхөн богино гинжийг (Mn ≲ 10 кг/моль — сургалтын утга) " +
      "шингээдэг тул PLA-д эхлээд Mn буурч, дараа нь CO₂ ялгарна. PE-ийн C–C гинж бичил биетэнд бараг хүртээмжгүй. " +
      "Масс алдалт CO₂-оос их гарч болно: бутарч 2 мм-ээс жижиг болсон хэсэг шигшүүрээр алдагдана (задрал ≠ эрдэсжилт).</p>" +
      "<p><b>Хүчинтэй байдал ба шалгуур</b> (компостын стандарт аргын жишгээр): эерэг жишиг 45 хоногт ≥ 70%; компостлогдох материал 6 сарын дотор жишгийн ≥ 90%-д хүрнэ. Кинетикийн тогтмол — сургалтын утга.</p>",
    safety: "Компост, хөрсөнд бичил биетэн, мөөгөнцрийн спор бий — бээлий, амны хаалт; 58 °C-ийн инкубаторын хаалгыг онгойлгохдоо халуун уур, CO₂-д болгоомжил. NaOH, HCl идэмхий — хамгаалах шил. " +
      "BaCl₂ хортой — хаягдлыг тусад нь цуглуул. Ухсан дээжийг угааж хатаахдаа халуун шүүгээний бээлий хэрэглэ.",
    steps: ["Орчныг (компост) сонгож температур, чийгийг тохируулаад «Эхлүүлэх»",
      "Долоо хоног бүрийн CO₂-оос D%-ийг ажигла; хоосон ба дээжийн хавхыг буцаан титрлэж шалга; 45-р хоногт жишгийн хүчинтэй байдлыг шалга",
      "Дээжийг ухаж масс алдалтыг жинлэ (≥ 3 дээж)", "≥ 90 хоног үргэлжлүүлж муруйг гүйцээ; орчныг «Хөрс» болгож дахин туршаад харьцуул", "Ангиллын хүснэгтэд дүгнэлтээ тэмдэглэ", "«Дүгнэлт»"],
    params: [
      { k: "med", n: "Орчин", opts: Object.keys(MED).map((k) => [k, `${MED[k][0]} (${MED[k][1]} °C)`]), v: "comp" },
      { k: "T", n: "Температур", u: "°C", min: 15, max: 65, step: 1, v: 58 },
      { k: "w", n: "Чийг (усны багтаамжийн)", u: "%", min: 20, max: 80, step: 5, v: 50 },
      { k: "th", n: "Хальсны зузаан", u: "мкм", min: 20, max: 200, step: 10, v: 50 },
      { k: "smp", n: "Ухах дээж", opts: [1, 2, 3, 4].map((i) => [String(i), SP[i].n]), v: "3" },
      { k: "tr", n: "Титрлэх хавх", opts: SP.map((s, i) => [String(i), `${i + 1}. ${s.s}`]), v: "1" },
      { k: "cv", n: "График", opts: [["D", "Биозадрал D, %"], ["co2", "CO₂ хуримтлал"], ["rt", "CO₂ ялгаралтын хурд"], ["m", "Масс алдалт"], ["mn", "PLA Mn"]], v: "D" },
    ],
    actions: [{ k: "run", n: "Эхлүүлэх / түр зогсоох", icon: "play", pri: true }, { k: "wk", n: "+7 хоног", icon: "timer" }, { k: "dig", n: "Ухаж жинлэх", icon: "rec" },
      { k: "tit", n: "Хавхыг титрлэх", icon: "flask" }, { k: "mn", n: "PLA Mn хэмжих", icon: "chart" },
      { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хугацаа, хоног", y: "D, %", type: "both", series: [{ n: "" }, { n: "" }, { n: "" }, { n: "" }] },
    cols: ["Өдөр", "Хэмжилт", "Хоосон CO₂, г", "Цаас", "Крахмал", "PLA", "PE"],
    view: { pos: [-0.2, 5.6, 12.8], target: [-0.2, 1.5, -0.2] },
    reset() { seed = newSeed(); arc = { soil: null, comp: null }; dg = []; tt = []; mnl = []; v45 = null; cls = cls.map(() => false); uiKey = "";
      medVis(); resetRun(); drawUI(); bal.scr.set("0.000 г"); X.clearRows(); X.result(null); },
    onParam(k) {
      if (k === "med") { X.setParam("T", MED[P.med][1]); medVis(); if (day > 0) X.note(`Орчин солигдлоо — шинэ туршилт эхэллээ (өмнөх ${Math.round(day)} хоногийн үр дүн хадгалагдсан)`); resetRun(); X.step(3); }
      if ((k === "T" || k === "w" || k === "th") && day > 0) X.note("Нөхцөл туршилтын дундуур өөрчлөгдлөө — үр дүнд нөлөөлнө");
      if (k === "cv") setChart(); if (k === "T" || k === "w") X.step(0);
    },
    onAction(k) {
      if (k === "run") { if (day >= DEND) { X.note("180 хоног дууссан — орчныг сольж шинэ туршилт эхлүүл", true); return; } run = !run; X.step(0); }
      else if (k === "wk") { if (day >= DEND) { X.note("180 хоног дууссан", true); return; } advance(7); placeFrag(); }
      else if (k === "dig") dig(); else if (k === "tit") titrate(); else if (k === "mn") measMn(); else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05);
      if (run) { advance(dt * 4); if (day >= DEND - 1e-9) { run = false; X.note("180 хоног дууслаа"); } }
      const rates = [1, 2, 3, 4].map((i) => (st[i] && st[i][0] >= 1 ? SP[i].kr * Math.max(0, SP[i].dm - st[i][1]) * 25 : 0));
      bubs.forEach((b, i) => { b.set(run ? clamp(0.15 + (i ? rates[i - 1] : 0), 0, 1) : 0); b.upd(dt); });
      if (g8(dt)) placeFrag(); if (g2(dt)) { drawMon(); drawUI(); trapVis(); lblD.set(`${Math.floor(day)}-р хоног${run ? " · явагдаж байна" : ""}`); }
    },
    read() {
      const e = wk[wk.length - 1], v = v45 ? v45[1] : NaN;
      return [["Орчин", `${(MED[P.med] || MED.soil)[0]} · ${+P.T} °C`], ["Хугацаа", `${Math.floor(day)} хоног`], ["Хоосон CO₂", e ? nf(e[1], 2) : "—", "г"]]
        .concat([1, 2, 3, 4].map((i) => [`${SP[i].s} D`, e ? nf(Dm(e, i), 1) : "—", "%"]))
        .concat([["Хүчинтэй байдал (45 хоног)", Number.isFinite(v) ? (v >= 70 ? `✓ ${nf(v, 1)}%` : `✗ ${nf(v, 1)}%`) : "—"]])
        .concat([[`Хавх ${SP[clamp(+P.tr | 0, 0, 4)].s} ачаалал`, tl.length ? nf(Math.min(1, tload(clamp(+P.tr | 0, 0, 4))) * 100, 0) : "—", "%"],
          ["PLA Mn (сүүлийн)", mnl.length ? nf(mnl[mnl.length - 1][1], 1) : "—", "кг/моль"]]);
    },
    busy: () => run,
    snap: () => ({ sd: seed, d: +day.toFixed(4), r: run, cb: +cb.toFixed(6), st: st.map((q) => q.map((v) => +v.toFixed(6))), wk: wk.map((e) => e.slice()), dg: dg.map((d) => d.slice()), rp: rep.slice(),
      ar: [arc.soil ? arc.soil.slice() : null, arc.comp ? arc.comp.slice() : null], cl: cls.slice(),
      tl: tl.map((q) => [+q[0].toFixed(4), +q[1].toFixed(6)]), tt: tt.map((q) => q.slice()), mn: mnl.map((q) => q.slice()), v45: v45 ? v45.slice() : null }),
    load(s) {
      if (!s || typeof s !== "object") return; seed = int(s.sd, 1, 4294967295, seed); day = num(s.d, 0, DEND, 0); run = s.r === true; cb = num(s.cb, 0, 1e4, 0);
      st = SP.map((_, i) => { const q = Array.isArray(s.st) ? s.st[i] : null; return Array.isArray(q) ? [num(q[0], 0, 1, 0), num(q[1], 0, 1, 0), num(q[2], 0, 1, 0)] : [0, 0, 0]; });
      wk = arr(s.wk, 27).filter(Array.isArray).map((e) => [int(e[0], 0, DEND, 0)].concat([1, 2, 3, 4, 5].map((k) => num(e[k], 0, 1e4, 0))));
      dg = arr(s.dg, 24).filter(Array.isArray).map((d) => [int(d[0], 1, 4, 1), int(d[1], 0, DEND, 0), num(d[2], 0, 100, 0), int(d[3], 0, 1, 0)]);
      rep = [0, 1, 2, 3].map((i) => int(Array.isArray(s.rp) ? s.rp[i] : 6, 0, 6, 6));
      tl = SP.map((_, i) => { const q = Array.isArray(s.tl) && Array.isArray(s.tl[i]) ? s.tl[i] : []; return [num(q[0], 0, day, 0), num(q[1], 0, 1e4, 0)]; });
      v45 = Array.isArray(s.v45) ? [int(s.v45[0], 45, DEND, 45), num(s.v45[1], -100, 200, 0)] : null;
      mnl = arr(s.mn, 24).filter(Array.isArray).map((q) => [int(q[0], 0, DEND, 0), num(q[1], 0, 200, 0), int(q[2], 0, 1, 0)]);
      tt = arr(s.tt, 20).filter(Array.isArray).map((q) => [int(q[0], 0, 4, 0), num(q[1], 0, DEND, 0), num(q[2], 0, DEND, 0), num(q[3], 0, 1000, 0), num(q[4], 0, 100, 0), int(q[5], 0, 1, 0)]);
      const ar = Array.isArray(s.ar) ? s.ar : [], ok = (a) => (Array.isArray(a) ? [int(a[0], 0, DEND, 0)].concat([1, 2, 3, 4].map((k) => num(a[k], -100, 200, 0))) : null);
      arc = { soil: ok(ar[0]), comp: ok(ar[1]) }; cls = Array.from({ length: 8 }, (_, j) => (Array.isArray(s.cl) ? s.cl[j] === true : false)); uiKey = "";
      medVis(); placeFrag(); setChart(); drawUI(); drawMon();
    },
    dispose() { X.ui(""); },
  };
  return I;
};

L.sim("cpl", (X, mode, sub) => (M[mode] || M.chain)(X, sub));
})();
