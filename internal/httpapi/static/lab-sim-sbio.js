/* surgalt.mn — лабораторийн хөдөлгүүр (сургуулийн биологи, 6–12-р анги): sbio.
   Горимууд: meiosis (мейозын үе шатууд, хромосомын тоо, гамет), dna (ДНХ угсрах, транскрипц, трансляц, мутаци),
   germ (үр соёололтын нөхцөл — хяналтын савтай туршилт), heart (цусны эргэлт, судасны цохилт, артерийн даралт),
   reflex (рефлексийн нум, урвалын хугацаа — унах шугам), food (тал хээрийн идэш тэжээлийн сүлжээ, энергийн пирамид, популяцын динамик).
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Бүтэц: MODES[горим] = (X, K) => инстанс; K = kit(X) — энэ файлын нийтлэг туслах. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const TAU = Math.PI * 2, G = 9.81;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, "0")).join(""); };
const newSeed = () => (Math.random() * 2147483646 + 1) | 0;
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const gaussR = (R) => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
const sdev = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
const angD = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const FONT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const MONO = "ui-monospace, Menlo, Consolas, monospace";
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
// Хамтрагчаас ирсэн snapshot-ийг load() дотор шалгах (гүнзгий хамгаалалт): төгсгөлтэй, мужид хавчсан тоо; урт хязгаартай мөр; объект эсэх
const sNum = (v, a, b, d = 0) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
const sInt = (v, a, b, d = 0) => Math.round(sNum(v, a, b, d));
const sStr = (v, n = 300) => (typeof v === "string" ? v.slice(0, n) : "");
const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const sArr = (v, n) => (Array.isArray(v) ? v.slice(-n) : []);
function txt(c, s, x, y, px, color = "#0f172a", align = "left", w = 700, fam = "Manrope, system-ui, sans-serif") {
  c.font = `${w} ${px}px ${fam}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y);
}
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

/* ======================= K — нийтлэг туслах ======================= */
function kit(X) {
  const T = X.T, K = { T };
  K.canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; };
  K.ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
  // tex(w, h, draw(ctx, w, h)) → {tex, cv, ctx, redraw(fn?)}
  K.tex = (w, h, draw) => { const cv = K.canvas(w, h), ctx = cv.getContext("2d"), tex = K.ctex(cv); const R = { tex, cv, ctx, w, h, redraw(fn = draw) { if (fn) fn(ctx, w, h); tex.needsUpdate = true; } }; R.redraw(); return R; };
  // plane(w, h, tex, {lit, tr, side}) — +z тийш харсан хавтгай
  K.plane = (w, h, tex, o = {}) => new T.Mesh(new T.PlaneGeometry(w, h), o.lit
    ? new T.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.7, transparent: !!o.tr, side: o.side === 2 ? T.DoubleSide : T.FrontSide })
    : new T.MeshBasicMaterial({ map: tex, toneMapped: false, transparent: !!o.tr, depthWrite: !o.tr, side: o.side === 2 ? T.DoubleSide : T.FrontSide }));
  // own(hex, {r, m, op, e, ei, side}) — өөрийн (хуваалцдаггүй) материал: өнгө, тунгалаг байдлыг ажиллах явцад өөрчилнө
  K.own = (hex, o = {}) => { const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0, transparent: o.op != null, opacity: o.op ?? 1, side: o.side === 2 ? T.DoubleSide : o.side === 1 ? T.BackSide : T.FrontSide, flatShading: !!o.flat });
    if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; } if (o.op != null) m.depthWrite = false; return m; };
  K.basic = (hex, op = 1, add) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: op < 1 || !!add, opacity: op, depthWrite: !(op < 1 || add), blending: add ? T.AdditiveBlending : T.NormalBlending, toneMapped: false });
  K.mesh = (geo, m) => new T.Mesh(geo, m);
  // capGeo(r, L) — капсул (суурь y=0, орой y=L), CapsuleGeometry-гүй r128-д
  K.capGeo = (r, L, seg = 12) => { const pts = []; L = Math.max(L, 2 * r + 1e-3);
    for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + Math.PI / 2 * i / 6; pts.push(new T.Vector2(Math.max(1e-4, r * Math.cos(a)), r + r * Math.sin(a))); }
    for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 * i / 6; pts.push(new T.Vector2(Math.max(1e-4, r * Math.cos(a)), L - r + r * Math.sin(a))); }
    return new T.LatheGeometry(pts, seg); };
  // ucyl(r, mat) — өндөр 1, суурь y=0 цилиндр: orient(mesh, a, b)-ээр хоёр цэгийн хооронд сунгана
  const UC = new Map();
  K.ucyl = (r, m, seg = 10) => { const key = seg; let geo = UC.get(key); if (!geo) { geo = new T.CylinderGeometry(1, 1, 1, seg, 1); geo.translate(0, 0.5, 0); UC.set(key, geo); }
    const me = new T.Mesh(geo, typeof m === "string" ? X.mat(m) : m); me.userData.r = r; me.scale.set(r, 1, r); return me; };
  const _a = new T.Vector3(), _b = new T.Vector3(), _d = new T.Vector3(), _up = new T.Vector3(0, 1, 0);
  K.orient = (me, a, b, r) => { _a.set(a[0], a[1], a[2]); _b.set(b[0], b[1], b[2]); _d.subVectors(_b, _a); const L = _d.length();
    me.position.copy(_a); if (L > 1e-6) me.quaternion.setFromUnitVectors(_up, _d.multiplyScalar(1 / L)); const rr = r ?? me.userData.r ?? 0.05; me.scale.set(rr, Math.max(1e-4, L), rr); return L; };
  // arrow(color, r) → {g, set(a, b, r?)} — сум (бие + үзүүр), X.g-ийн координатаар
  K.arrow = (m, r = 0.05) => {
    const g = new T.Group(), body = K.ucyl(r, m), coneG = new T.ConeGeometry(1, 1, 14); coneG.translate(0, -0.5, 0);
    const head = new T.Mesh(coneG, body.material); g.add(body, head);
    return { g, body, head, set(a, b, rr = r) { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1e-6, hl = Math.min(L * 0.45, rr * 4.2);
      const e = [b[0] - dx / L * hl, b[1] - dy / L * hl, b[2] - dz / L * hl]; K.orient(body, a, e, rr); K.orient(head, e, b, rr * 2.4); head.scale.y = hl;
      head.position.set(b[0], b[1], b[2]); head.quaternion.copy(body.quaternion); } };
  };
  // lines(n, color, op) → {obj, pos, set(count)} — байрандаа шинэчлэгддэг шугамын хэрчмүүд
  K.lines = (n, hex = "#475569", op = 0.8) => {
    const pos = new Float32Array(n * 6), geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setDrawRange(0, 0);
    const m = new T.LineBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, depthWrite: false });
    const obj = new T.LineSegments(geo, m); obj.frustumCulled = false;
    return { obj, pos, m, set(cnt) { geo.setDrawRange(0, cnt * 2); geo.attributes.position.needsUpdate = true; } };
  };
  // at(obj, [x,y,z]) — объектын локал цэгийг X.g-ийн координатад
  K.at = (o, p = [0, 0, 0]) => { o.updateWorldMatrix(true, false); _a.set(p[0], p[1], p[2]); o.localToWorld(_a); X.g.worldToLocal(_a); return [_a.x, _a.y, _a.z]; };
  // sign(text, {w, bg, fg, px}) — тавцан дээрх жижиг шошго-хавтгай (гэрэлд үл хамаарах)
  K.setL = (l, s) => { if (l._s !== s) { l._s = s; l.set(s); l.show(!!s); } };
  K.sign = (s, o = {}) => X.text(s, { w: o.w || 1.4, size: o.px || 48, color: o.fg || "#0f172a", bg: o.bg || "#f8fafc" });
  return K;
}

const MODES = {};

/* ======================= meiosis — мейозын үе шатууд ======================= */
MODES.meiosis = (X, K) => {
  const T = X.T, MX = -1.3, YC = 1.13, NPH = 9, NCH = 12;
  const PAIRS = [{ len: 1.4, c: ["#fb7185", "#9f1239"], g: "A" }, { len: 1.0, c: ["#7dd3fc", "#1d4ed8"], g: "B" }, { len: 0.65, c: ["#86efac", "#15803d"], g: "D" }];
  const PH = [
    { n: "Интерфаз (G₂)", s: "Интерфаз", d: "ДНХ S-үед хоёрчлогдсон: хромосом бүр 2 эгч хроматидтай боловч хроматин сул задгай тул бараг харагдахгүй. Цөмийн бүрхүүл бүтэн." },
    { n: "Профаз I", s: "Профаз I", d: "Хромосомууд нягтарна. Гомолог хромосомууд хосолж (<b>синапс</b>) 4 хроматидтай <b>бивалент</b> үүсгэнэ; эхийн ба эцгийн хроматидууд хэсгээ солилцоно (<b>кроссинговер</b>, хиазм). Цөмийн бүрхүүл задарна." },
    { n: "Метафаз I", s: "Метафаз I", d: "Бивалентууд эсийн экваторт <b>хосоороо</b> жагсана. Хос бүрийн аль гомолог аль туйл руу харах нь санамсаргүй — <b>бие даасан хуваарилалт</b>." },
    { n: "Анафаз I", s: "Анафаз I", d: "<b>Гомолог хромосомууд</b> салж эсрэг туйл руу татагдана; эгч хроматидууд центромероороо холбоотой хэвээр." },
    { n: "Телофаз I, цитокинез", s: "Телофаз I", d: "2 эс үүснэ. Эс бүрт <b>n</b> хромосом (тус бүр 2 хроматидтай) — эс аль хэдийн <b>гаплоид</b>. Мейоз II-ийн өмнө ДНХ дахин хоёрчлогдохгүй!" },
    { n: "Профаз II", s: "Профаз II", d: "Эс бүрт хромосомууд дахин нягтарч, эхнийхтэй перпендикуляр шинэ хуваагдлын ээрүүл үүснэ." },
    { n: "Метафаз II", s: "Метафаз II", d: "Хромосомууд (хосгүй, ганц ганцаар) эс бүрийн экваторт жагсана — митозын метафазтай төстэй." },
    { n: "Анафаз II", s: "Анафаз II", d: "Центромер хуваагдаж <b>эгч хроматидууд</b> салан эсрэг туйл руу явна." },
    { n: "Телофаз II, цитокинез", s: "Телофаз II", d: "<b>4 гаплоид эс</b> (n) үүснэ; хромосом бүр 1 хроматидтай. Кроссинговер ба бие даасан хуваарилалтын улмаас эсүүд генетикийн хувьд ялгаатай." },
  ];
  const NP = () => (+X.p.n2 === 4 ? 2 : 3);

  /* ---- 3D: тавиур, микроскоп ---- */
  X.add(X.rbox(8.8, 0.16, 6.6, 0.06, "#1e293b", { r: 0.5 }), MX, 0, 0);
  const grid = K.tex(512, 384, (c, w, h) => { c.fillStyle = "#223047"; c.fillRect(0, 0, w, h); c.strokeStyle = "rgba(148,163,184,.18)"; c.lineWidth = 1; for (let x = 0; x <= w; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } for (let y = 0; y <= h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } });
  const gp = K.plane(8.4, 6.3, grid.tex, { lit: true }); gp.rotation.x = -Math.PI / 2; X.add(gp, MX, 0.165, 0);
  const M = new T.Group(); X.add(M, MX, 0, 0);
  const mic = X.microscope(); X.add(mic.g, 5.3, 0, -1.6, -0.5); mic.g.scale.setScalar(0.85); X.tag(mic.g, "Микроскоп — дарж эсийн бэлдмэлээр сорил өгөх", () => act("quiz"));
  const sign = K.sign("Мейозын 3D загвар", { w: 2.6, bg: "#e0e7ff" }); sign.rotation.x = -Math.PI / 2; X.add(sign, MX - 2.6, 0.18, 3.0);
  // эсийн мембран (4), цөмийн бүрхүүл (4)
  const memM = K.own("#f9a8d4", { op: 0.34, r: 0.6, side: 1 }), nucM = K.own("#a78bfa", { op: 0.3, r: 0.6, side: 1 }), rimM = K.own("#f472b6", { op: 0.55, r: 0.4 });
  const sphG = new T.SphereGeometry(1, 40, 20), rimG = new T.TorusGeometry(1, 0.025, 6, 64);
  const cells = [0, 1, 2, 3].map(() => { const m = K.mesh(sphG, memM); m.renderOrder = 2; M.add(m); const r = K.mesh(rimG, rimM); r.rotation.x = Math.PI / 2; M.add(r); return { m, r }; });
  const nucs = [0, 1, 2, 3].map(() => { const m = K.mesh(sphG, nucM); m.renderOrder = 1; M.add(m); return m; });
  cells.forEach((c) => X.tag(c.m, "Эсийн мембран"));
  // хромосомууд: хос i, эцэг/эх p (0 — эх, 1 — эцэг), эгч хроматид s; хроматид = p-мөр, q1, q2 (+ центромер)
  const R0 = 0.085, MATS = PAIRS.map((P) => P.c.map((c) => K.own(c, { r: 0.45 }))), cenM = K.own("#1f2937", { r: 0.5 });
  const cenG = new T.SphereGeometry(R0 * 1.12, 12, 8);
  const CH = [];
  PAIRS.forEach((P, i) => {
    const pl = P.len * 0.38, q1 = P.len * 0.62 * 0.55, q2 = P.len * 0.62 * 0.45;
    const gP = K.capGeo(R0, pl), g1 = K.capGeo(R0, q1 + 0.02), g2 = K.capGeo(R0, q2 + 0.02);
    for (let p = 0; p < 2; p++) for (let s = 0; s < 2; s++) {
      const grp = new T.Group(); grp.rotation.order = "YXZ"; M.add(grp);
      const a = K.mesh(gP, MATS[i][p]); a.position.y = 0.01; const b = K.mesh(g1, MATS[i][p]); b.position.y = -q1 - 0.01; const c = K.mesh(g2, MATS[i][p]); c.position.y = -q1 - q2;
      // мөрүүд центромерын орчим нугардаг (анафазад туйл руу центромероороо татагдаж, мөрүүд нь хойноосоо чирэгдэнэ)
      const cn = K.mesh(cenG, cenM), pa = new T.Group(), qa = new T.Group(); pa.add(a); qa.add(b, c); grp.add(pa, qa, cn);
      const nm = (sw) => `${i + 1}-р хос — ${p ? "эцгийн" : "эхийн"} хромосомын ${s + 1}-р хроматид (ген ${(sw ? !p : p) ? P.g.toLowerCase() : P.g}${sw ? " — кроссинговероор солигдсон" : ""})`;
      const parts = [a, b, c, cn]; parts.forEach((m) => X.tag(m, nm(false)));
      CH.push({ i, p, s, grp, q2m: c, pl, q1, q2, pa, qa, parts, nm });
    }
  });
  // хиазмын тэмдэг, хуваагдлын ээрүүл, центриоль
  const chiM = K.basic("#fde047", 0.9), chiG = new T.TorusGeometry(0.13, 0.025, 6, 20);
  const chis = PAIRS.map(() => { const m = K.mesh(chiG, chiM); m.rotation.x = Math.PI / 2; M.add(m); return m; });
  const SP = K.lines(48, "#334155", 0.7); M.add(SP.obj);
  const cnM = K.own("#f59e0b", { r: 0.4, e: "#f59e0b", ei: 0.4 }), cnG = new T.CylinderGeometry(0.05, 0.05, 0.2, 10);
  const cents = [0, 1, 2, 3].map(() => { const g = new T.Group(); const a = K.mesh(cnG, cnM), b = K.mesh(cnG, cnM); b.rotation.z = Math.PI / 2; g.add(a, b); M.add(g); return g; });
  const lblPh = X.label("", [MX + 3.3, 1.5, -3.1], { cls: "big" }), lblChi = X.label("Хиазм (кроссинговер)", [0, 0, 0]), lblSp = X.label("Хуваагдлын ээрүүл", [0, 0, 0]);

  /* ---- байршил (үе шат бүрийн) ---- */
  const LX = new Float32Array(NPH * NCH), LZ = new Float32Array(NPH * NCH), LT = new Float32Array(NPH * NCH), LS = new Float32Array(NPH * NCH), LSY = new Float32Array(NPH * NCH), LY = new Float32Array(NPH * NCH);
  const CX = new Float32Array(NPH * 4), CZ = new Float32Array(NPH * 4), CRX = new Float32Array(NPH * 4), CRZ = new Float32Array(NPH * 4);
  const NUC = [1, 0.15, 0, 0, 0.9, 0.1, 0, 0, 1], SPV = [0, 0.25, 1, 1, 0.1, 0.45, 1, 1, 0], NCELL = [1, 1, 1, 1, 2, 2, 2, 2, 4];
  // BEND — мөрүүдийн нугаралт (рад): анафазад V хэлбэр, телофазад бага зэрэг
  const BEND = [0, 0, 0, 0.85, 0.3, 0, 0, 0.85, 0.25];
  // bendOf(k, хроматид, th) — тэмдэгтэй нугаралт: мөрүүдийн үзүүр туйлаас холдох зүгт (мейоз I: гомологийн тал, мейоз II: эгч хроматидын тал)
  const bendOf = (k, c, th) => { if (!BEND[k]) return 0; const side = c.p === 0 ? ori[c.i] : -ori[c.i]; return BEND[k] * (k <= 4 ? -side * Math.cos(th) : (c.s === sis[c.i][side < 0 ? 0 : 1] ? 1 : -1) * Math.sin(th)); };
  let seed = newSeed(), ori = [1, 1, 1], sis = [[0, 0], [0, 0], [0, 0]];
  const chId = (i, p, s) => i * 4 + p * 2 + s;
  function layout() {
    const R = rng(seed), np = NP();
    ori = PAIRS.map(() => (R() < 0.5 ? 1 : -1)); sis = PAIRS.map(() => [R() < 0.5 ? 0 : 1, R() < 0.5 ? 0 : 1]);
    const cell = (k, j, x, z, rx, rz) => { const q = k * 4 + j; CX[q] = x; CZ[q] = z; CRX[q] = rx; CRZ[q] = rz; };
    for (let k = 0; k < NPH; k++) {
      if (k <= 3) { const rx = k === 3 ? 2.95 : 2.3, rz = k === 3 ? 2.05 : 2.3; for (let j = 0; j < 4; j++) cell(k, j, 0, 0, rx, rz); }
      else if (k <= 7) { const rz = k === 7 ? 2.05 : 1.6; cell(k, 0, -2.05, 0, 1.85, rz); cell(k, 1, 2.05, 0, 1.85, rz); cell(k, 2, -2.05, 0, 1.85, rz); cell(k, 3, 2.05, 0, 1.85, rz); }
      else { cell(k, 0, -2.05, -1.25, 1.3, 1.18); cell(k, 1, 2.05, -1.25, 1.3, 1.18); cell(k, 2, -2.05, 1.25, 1.3, 1.18); cell(k, 3, 2.05, 1.25, 1.3, 1.18); }
    }
    const set = (k, id, x, z, th, sc = 1, sy = 1, y = 0) => { const j = k * NCH + id; LX[j] = x; LZ[j] = z; LT[j] = th; LS[j] = sc; LSY[j] = sy; LY[j] = y; };
    const perp = (th) => [Math.cos(th), -Math.sin(th)];
    const scatter = (n, rad, minD) => { const P = []; for (let a = 0; a < n; a++) { let best = null; for (let t = 0; t < 40; t++) { const r = Math.sqrt(R()) * rad, f = R() * TAU, q = [Math.cos(f) * r, Math.sin(f) * r];
      const d = P.reduce((m, o) => Math.min(m, Math.hypot(o[0] - q[0], o[1] - q[1])), 9); if (!best || d > best.d) best = { q, d }; if (d >= minD) break; } P.push(best.q); } return P; };
    const act = PAIRS.map((_, i) => i).filter((i) => i < np);
    // k0 — интерфаз: хромосомууд цөмд замбараагүй, сул
    const s0 = scatter(np * 2, 0.75, 0.42);
    act.forEach((i, a) => [0, 1].forEach((p) => { const [x, z] = s0[a * 2 + p], th = R() * TAU, pp = perp(th); [0, 1].forEach((s) => set(0, chId(i, p, s), x + pp[0] * (s ? 0.045 : -0.045), z + pp[1] * (s ? 0.045 : -0.045), th, 0.36, 1.22, (a * 2 + p) * 0.05 - 0.12)); }));
    // k1 — профаз I: бивалент (синапс)
    const s1 = scatter(np, 1.05, 0.95), OFF = [[-0.25, -0.09], [0.09, 0.25]];
    act.forEach((i, a) => { const [x, z] = s1[a], th = R() * TAU, pp = perp(th); [0, 1].forEach((p) => [0, 1].forEach((s) => { const o = OFF[p][s]; set(1, chId(i, p, s), x + pp[0] * o, z + pp[1] * o, th, 1, 1, a * 0.06); })); });
    // k2..4 — экватор дагуу (z тэнхлэг), гомологууд x тэнхлэгийн дагуу эсрэг талд
    const stack = (sc, gap) => { const tot = act.reduce((s, i) => s + PAIRS[i].len * sc, 0) + gap * (act.length - 1); let cur = -tot / 2; const c = {}; act.forEach((i) => { c[i] = cur + PAIRS[i].len * 0.62 * sc; cur += PAIRS[i].len * sc + gap; }); return c; };
    const zc = stack(1, 0.28);
    act.forEach((i) => [0, 1].forEach((p) => [0, 1].forEach((s) => {
      const side = p === 0 ? ori[i] : -ori[i], inner = (p === 0 && s === 1) || (p === 1 && s === 0), off = inner ? 0.09 : 0.25;
      set(2, chId(i, p, s), side * off, zc[i], 0, 1, 1, 0);
      const tw = (R() - 0.5) * 0.4; set(3, chId(i, p, s), side * 1.65 + (inner ? -side : side) * 0.08, zc[i] * 0.9, tw, 1, 1, 0);
      set(4, chId(i, p, s), side * 2.05 + (inner ? -side : side) * 0.08 + (R() - 0.5) * 0.25, zc[i] * 0.8, (R() - 0.5) * 0.5, 1, 0.92, 0);
    })));
    // k5..8 — мейоз II: эс бүрт (side) хромосомууд
    [-1, 1].forEach((side, si) => {
      const here = act.map((i) => [i, side === ori[i] ? 0 : 1]), sc5 = scatter(here.length, 0.8, 0.7), xc = stack(1, 0.15), cx = side * 2.05;
      here.forEach(([i, p], a) => {
        const th5 = R() * TAU, pp = perp(th5);
        [0, 1].forEach((s) => {
          const ze = s === sis[i][si] ? 1 : -1, id = chId(i, p, s);
          set(5, id, cx + sc5[a][0] + pp[0] * (s ? 0.085 : -0.085), sc5[a][1] + pp[1] * (s ? 0.085 : -0.085), th5, 1, 1, 0);
          set(6, id, cx + xc[i], ze * 0.085, Math.PI / 2, 1, 1, 0);
          set(7, id, cx + xc[i] * 0.95, ze * 1.12, Math.PI / 2 + (R() - 0.5) * 0.35, 1, 1, 0);
          set(8, id, cx + xc[i] * 0.62, ze * 1.25 + (R() - 0.5) * 0.22, Math.PI / 2 + (R() - 0.5) * 0.5, 1, 0.62, 0);
        });
        // мейоз I-ийн үед энэ эсэд ирэхгүй (нөгөө гомолог) — k5..8-д нөгөө эсэд
      });
    });
    // идэвхгүй хос: ил гаргахгүй (байрлалыг 0)
    PAIRS.forEach((_, i) => { if (i >= np) for (let k = 0; k < NPH; k++) for (let q = 0; q < 4; q++) set(k, i * 4 + q, 0, 0, 0); });
  }

  /* ---- төлөв ---- */
  let cur = 0, anim = null, xo = false, autoW = 0, quiz = null, qOk = 0, qN = 0, recs = {}, done8 = false, dirty = true;
  const pos = () => (anim ? anim.from + (anim.to - anim.from) * smooth(anim.t) : cur);
  function setXO(on) {
    if (on === xo) return; xo = on;
    CH.forEach((c) => { const inner = (c.p === 0 && c.s === 1) || (c.p === 1 && c.s === 0); c.q2m.material = MATS[c.i][on && inner ? 1 - c.p : c.p]; const nm = c.nm(on && inner); c.parts.forEach((m) => (m.userData.tag = nm)); });
  }
  const pole = (k, side, ze) => (k <= 4 ? [side * 2.15, 0] : [side * 2.05, ze * 1.45]);
  function apply() {
    const np = NP(), a = anim ? anim.from : cur, b = anim ? anim.to : cur, t = anim ? smooth(anim.t) : 0, P = lerp(a, b, t);
    setXO(!!X.p.cross && P >= 0.6);
    // эсүүд
    const nVis = Math.max(NCELL[a], NCELL[b]);
    cells.forEach((c, j) => {
      const qa = a * 4 + j, qb = b * 4 + j, x = lerp(CX[qa], CX[qb], t), z = lerp(CZ[qa], CZ[qb], t), rx = lerp(CRX[qa], CRX[qb], t), rz = lerp(CRZ[qa], CRZ[qb], t), on = j < nVis;
      c.m.visible = c.r.visible = on; c.m.position.set(x, YC, z); c.m.scale.set(rx, 0.95, rz); c.r.position.set(x, YC, z); c.r.scale.set(rx, rz, 1);
      const nv = lerp(NUC[a], NUC[b], t), nu = nucs[j]; nu.visible = on && nv > 0.05; const nr = nCellR(rx, rz); nu.position.set(x, YC, z); nu.scale.set(nr * Math.max(0.05, nv), 0.55 * Math.max(0.05, nv), nr * Math.max(0.05, nv));
    });
    nucM.opacity = 0.3 * clamp(lerp(NUC[a], NUC[b], t), 0, 1);
    // хроматидууд
    CH.forEach((c, id) => {
      const on = c.i < np; c.grp.visible = on; if (!on) return;
      const ja = a * NCH + id, jb = b * NCH + id, th = LT[ja] + angD(LT[ja], LT[jb]) * t, sc = lerp(LS[ja], LS[jb], t), sy = lerp(LSY[ja], LSY[jb], t);
      c.grp.position.set(lerp(LX[ja], LX[jb], t), YC + lerp(LY[ja], LY[jb], t), lerp(LZ[ja], LZ[jb], t)); c.grp.rotation.set(Math.PI / 2, th, 0); c.grp.scale.set(sc, sy, sc);
      const bd = lerp(bendOf(a, c, th), bendOf(b, c, th), t); c.pa.rotation.z = -bd; c.qa.rotation.z = bd;
    });
    // хиазм
    const chiOn = !!X.p.cross && P >= 0.6 && P <= 2.6;
    chis.forEach((m, i) => { m.visible = chiOn && i < np; if (!m.visible) return; const A = CH[chId(i, 0, 1)], B = CH[chId(i, 1, 0)];
      const th = A.grp.rotation.y, d = -A.q1 * A.grp.scale.y, dx = Math.sin(th) * d, dz = Math.cos(th) * d;
      m.position.set((A.grp.position.x + B.grp.position.x) / 2 + dx, YC + 0.12, (A.grp.position.z + B.grp.position.z) / 2 + dz); });
    if (chiOn) { const m = chis[0]; lblChi.pos = [m.position.x + MX, YC + 0.35, m.position.z]; } lblChi.show(chiOn);
    // ээрүүл
    const sv = lerp(SPV[a], SPV[b], t), kk = Math.round(P) <= 4 && P < 4.5 ? 0 : 1; let n = 0; const pp = SP.pos;
    const seg = (x0, z0, x1, z1) => { const o = n * 6; pp[o] = x0; pp[o + 1] = YC; pp[o + 2] = z0; pp[o + 3] = x1; pp[o + 4] = YC; pp[o + 5] = z1; n++; };
    if (sv > 0.03) {
      CH.forEach((c) => { if (c.i >= np) return; const side = c.p === 0 ? ori[c.i] : -ori[c.i], ze = c.s === sis[c.i][side < 0 ? 0 : 1] ? 1 : -1;
        const [px, pz] = kk === 0 ? pole(2, side, 0) : pole(6, side, ze); seg(px, pz, c.grp.position.x, c.grp.position.z); });
      if (kk === 0) [-0.9, -0.45, 0.45, 0.9].forEach((zo) => { seg(-2.15, 0, 0, zo); seg(0, zo, 2.15, 0); });
      else [-1, 1].forEach((side) => [-0.5, 0.5].forEach((xo2) => { seg(side * 2.05, -1.45, side * 2.05 + xo2, 0); seg(side * 2.05 + xo2, 0, side * 2.05, 1.45); }));
    }
    SP.set(n); SP.m.opacity = 0.75 * clamp(sv, 0, 1);
    cents.forEach((g, j) => { const on = sv > 0.15 && (kk === 0 ? j < 2 : true); g.visible = on; if (!on) return;
      const [x, z] = kk === 0 ? pole(2, j ? 1 : -1, 0) : pole(6, j % 2 ? 1 : -1, j < 2 ? -1 : 1); g.position.set(x, YC, z); });
    lblSp.show(sv > 0.5); if (sv > 0.5) lblSp.pos = kk === 0 ? [MX + 2.15, YC + 0.45, 0] : [MX + 2.05, YC + 0.45, -1.45];
    const k = Math.round(P); lblPh.set(PH[k].n);
  }
  const nCellR = (rx, rz) => Math.min(rx, rz) * 0.62;

  /* ---- тоо, ДНХ ---- */
  function counts(k) {
    const n = NP(), cellsN = NCELL[k];
    const chrom = k <= 3 ? 2 * n : k === 7 ? 2 * n : n, chrd = k <= 3 ? 4 * n : k <= 7 ? 2 * n : n;
    const ploidy = k <= 3 ? "2n" : k === 7 ? "n + n (2 туйлд)" : "n", c = k <= 3 ? 4 : k <= 7 ? 2 : 1;
    return { cellsN, chrom, chrd, ploidy, c };
  }
  // гаметууд (k=8): эс бүрийн хромосомын бүрэлдэхүүн
  function gametes() {
    const np = NP(), out = [];
    [-1, 1].forEach((side, si) => [-1, 1].forEach((ze) => {
      const g = { side, ze, parts: [] };
      for (let i = 0; i < np; i++) { const p = side === ori[i] ? 0 : 1, s = [0, 1].find((s2) => (s2 === sis[i][si] ? 1 : -1) === ze), inner = (p === 0 && s === 1) || (p === 1 && s === 0), q2p = X.p.cross && inner ? 1 - p : p;
        g.parts.push({ i, p, q2p, al: q2p ? PAIRS[i].g.toLowerCase() : PAIRS[i].g }); }
      out.push(g);
    }));
    return out;
  }
  const geno = (g) => g.parts.map((q) => q.al).join("");
  function ui() {
    const CMP = [["Хуваагдлын тоо", "1", "2 (мейоз I, мейоз II)"], ["Үүсэх эс", "2", "4"], ["Хромосомын тоо", "2n → 2n", "2n → n"], ["Гомолог хосолт, кроссинговер", "байхгүй", "профаз I-д"], ["Метафазад жагсах нь", "ганц хромосомоор", "I: хосоороо, II: ганцаар"], ["Охин эсүүд", "эх эстэйгээ адил", "генетикийн хувьд ялгаатай"], ["Хаана явагдах", "биеийн эс (өсөлт, нөхөн төлжилт)", "бэлгийн булчирхай (гамет үүсэх)"]];
    const th = "text-align:left;padding:3px 5px;border-bottom:1px solid #cbd5e1", td = "padding:3px 5px;border-bottom:1px solid #e2e8f0;vertical-align:top";
    let h = `<div style="font-size:12.5px;line-height:1.4"><b>Митоз ба мейозын харьцуулалт</b><table style="width:100%;border-collapse:collapse;margin:4px 0 8px"><tr><th style="${th}">Шинж</th><th style="${th}">Митоз</th><th style="${th}">Мейоз</th></tr>${CMP.map((r) => `<tr><td style="${td};color:#475569">${r[0]}</td><td style="${td}">${r[1]}</td><td style="${td};font-weight:700">${r[2]}</td></tr>`).join("")}</table>`;
    h += `<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:4px">${PAIRS.slice(0, NP()).map((P, i) => `<span><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${P.c[0]};vertical-align:-2px"></span> <span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:${P.c[1]};vertical-align:-2px"></span> ${i + 1}-р хос (${P.g}/${P.g.toLowerCase()})</span>`).join("")}</div><div style="color:#64748b">Цайвар — эхээс, бараан — эцгээс ирсэн хромосом. Ген q-мөрний үзүүрт байрлана.</div>`;
    if (done8) {
      const gs = gametes(), bar = (q) => { const P = PAIRS[q.i], w = Math.round(P.len * 46); return `<span title="${q.i + 1}-р хос" style="display:inline-flex;height:10px;width:${w}px;border-radius:5px;overflow:hidden;margin-right:4px;vertical-align:middle"><span style="flex:${0.38 + 0.62 * 0.55};background:${P.c[q.p]}"></span><span style="flex:${0.62 * 0.45};background:${P.c[q.q2p]}"></span></span>`; };
      h += `<b style="display:block;margin-top:8px">Үүссэн 4 гаплоид эс (гамет)</b>${gs.map((g, j) => `<div style="display:flex;align-items:center;gap:6px;padding:3px 0;border-bottom:1px solid #f1f5f9"><span style="width:44px;color:#475569">Эс ${j + 1}</span>${g.parts.map(bar).join("")}<b style="margin-left:auto;font-family:${MONO}">${geno(g)}</b></div>`).join("")}`;
      const kinds = new Set(gs.map(geno)).size;
      h += `<div style="margin-top:4px">Ялгаатай генотип: <b>${kinds}</b> / 4 · Бие даасан хуваарилалтаар л: 2<sup>n</sup> = <b>${2 ** NP()}</b> хувилбар (хүнд 2<sup>23</sup> ≈ 8.4 сая)</div>`;
    }
    X.ui(h + "</div>");
  }

  /* ---- бичил зураг (сорил): будсан бэлдмэл ---- */
  const ov = X.overlay({ title: "Микроскоп ×400 — аль үе шат вэ?", round: true, w: 300, h: 300, hidden: true });
  function drawMicro(c, W, H, k, rot) {
    const g0 = c.createRadialGradient(W / 2, H / 2, W * 0.1, W / 2, H / 2, W * 0.55); g0.addColorStop(0, "#fbf6ee"); g0.addColorStop(1, "#e9dccb"); c.fillStyle = g0; c.fillRect(0, 0, W, H);
    const s = W / 8.8; c.save(); c.translate(W / 2, H / 2); c.rotate(rot); c.scale(s, s); // 2 эстэй үе шат (±3.9) бүхэлдээ харагдах талбайд багтана
    const np = NP(), cellsN = NCELL[k];
    for (let j = 0; j < cellsN; j++) { const q = k * 4 + j; c.beginPath(); c.ellipse(CX[q], CZ[q], CRX[q], CRZ[q], 0, 0, TAU); c.fillStyle = "rgba(236,170,196,.55)"; c.fill(); c.lineWidth = 0.05; c.strokeStyle = "#b06a8b"; c.stroke();
      if (NUC[k] > 0.5) { c.beginPath(); c.ellipse(CX[q], CZ[q], nCellR(CRX[q], CRZ[q]), nCellR(CRX[q], CRZ[q]), 0, 0, TAU); c.fillStyle = "rgba(160,110,190,.35)"; c.fill(); c.lineWidth = 0.03; c.strokeStyle = "#7c4f9e"; c.stroke(); } }
    if (SPV[k] > 0.5) { c.strokeStyle = "rgba(90,70,110,.28)"; c.lineWidth = 0.02; CH.forEach((ch) => { if (ch.i >= np) return; const id = k * NCH + CH.indexOf(ch), side = ch.p === 0 ? ori[ch.i] : -ori[ch.i], ze = ch.s === sis[ch.i][side < 0 ? 0 : 1] ? 1 : -1, [px, pz] = k <= 4 ? pole(2, side, 0) : pole(6, side, ze); c.beginPath(); c.moveTo(px, pz); c.lineTo(LX[id], LZ[id]); c.stroke(); }); }
    c.lineCap = "round"; c.lineJoin = "round";
    CH.forEach((ch, id) => { if (ch.i >= np) return; const j = k * NCH + id, th = LT[j], dx = Math.sin(th), dz = Math.cos(th), sy = LSY[j], x = LX[j], z = LZ[j];
      const bd = bendOf(k, ch, th), cb = Math.cos(bd), sb = Math.sin(bd), nx = Math.cos(th), nz = -Math.sin(th), lp = ch.pl * sy, lq = (ch.q1 + ch.q2) * sy;
      c.strokeStyle = k === 0 ? "rgba(76,29,110,.35)" : "#4a1d6e"; c.lineWidth = 2 * R0 * LS[j] * 1.1;
      c.beginPath(); c.moveTo(x + (dx * cb + nx * sb) * lp, z + (dz * cb + nz * sb) * lp); c.lineTo(x, z); c.lineTo(x + (-dx * cb + nx * sb) * lq, z + (-dz * cb + nz * sb) * lq); c.stroke(); });
    c.restore();
    const vg = c.createRadialGradient(W / 2, H / 2, W * 0.36, W / 2, H / 2, W * 0.52); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,.55)"); c.fillStyle = vg; c.fillRect(0, 0, W, H);
  }
  function showQuiz() {
    if (!quiz) return;
    drawMicro(ov.ctx, ov.W, ov.H, quiz.k, quiz.rot); ov.show(true);
    const sc = mic.slide; drawMicro(sc.ctx, 256, 256, quiz.k, quiz.rot); sc.refresh();
  }

  /* ---- үйлдэл ---- */
  function go(to) {
    to = clamp(to, 0, NPH - 1); if (to === cur && !anim) return;
    if (anim) { cur = anim.to; anim = null; }
    if (to === cur) return;
    anim = { from: cur, to, t: 0 }; dirty = true;
  }
  function arrived() {
    if (cur >= 1) X.step(0); if (cur === 1) X.step(1);
    if (cur === 8 && !done8) { done8 = true; X.step(3); ui(); conclude(); }
    X.sync();
  }
  function conclude() {
    const gs = gametes(), kinds = new Set(gs.map(geno)).size, n = NP();
    X.result(`Нэг эс (2n = ${2 * n}) хоёр удаа хуваагдаж <b>4 гаплоид эс (n = ${n})</b> үүслээ; эс бүрт ${n} хромосом, нэг нэг хроматидтай, ДНХ 4c → 1c. Гаметуудын генотип: <b>${gs.map(geno).join(", ")}</b> — ${kinds} төрөл.`
      + (X.p.cross ? " Кроссинговерын улмаас эгч хроматидууд хүртэл ялгаатай болсон." : " Кроссинговергүй үед хос хосоороо адил 2 төрөл л гарна.")
      + ` Бие даасан хуваарилалтаар 2<sup>${n}</sup> = ${2 ** n} хувилбар боломжтой. Бордолтоор n + n = 2n сэргэнэ.`);
    if (Object.keys(recs).length >= 5) X.step(5);
  }
  function record() {
    if (anim) { X.note("Үе шат солигдож дуусахыг хүлээнэ үү"); return; }
    const k = cur, c = counts(k);
    X.row([PH[k].s, String(c.cellsN), String(c.chrom), String(c.chrd), c.ploidy, c.c + "c"]);
    recs[k] = c; replot();
    if (Object.keys(recs).length >= 5) X.step(2);
    if (done8 && Object.keys(recs).length >= 5) X.step(5);
  }
  function replot() {
    const ks = Object.keys(recs).map(Number).sort((a, b) => a - b);
    X.plotSet(0, ks.map((k) => [k, recs[k].c])); X.plotSet(1, ks.map((k) => [k, recs[k].chrom]));
  }
  function act(k) {
    if (k === "next") { if (pos() >= 8 - 1e-6 && !anim) { X.note("Мейоз дууссан — «Эхнээс» эсвэл «Өмнөх» товч"); return; } go((anim ? anim.to : cur) + 1); }
    else if (k === "prev") go((anim ? anim.to : cur) - 1);
    else if (k === "rec") record();
    else if (k === "quiz") { let q; do q = Math.floor(Math.random() * NPH); while (quiz && q === quiz.k); quiz = { k: q, rot: Math.random() * TAU, answered: false }; showQuiz(); X.note("Бэлдмэлийг ажиглаад «Таны хариулт»-аас үе шатыг сонгож «Шалгах» дарна уу"); }
    else if (k === "check") {
      if (!quiz) { X.note("Эхлээд «Микроскопын сорил» товчоор бэлдмэл гаргана уу", true); return; }
      if (quiz.answered) { X.note("Энэ бэлдмэлд хариулсан — дараагийн сорил гаргана уу"); return; }
      const ok = +X.p.ans === quiz.k; quiz.answered = true; qN++; if (ok) qOk++;
      X.note(ok ? `✔ Зөв! Энэ бол ${PH[quiz.k].n}.` : `✘ Буруу. Зөв хариулт: ${PH[quiz.k].n} — ${PH[quiz.k].d.replace(/<[^>]+>/g, "").split(".")[0]}.`, !ok);
      if (qOk >= 3) X.step(4);
    }
  }

  return {
    title: "Мейоз — бэлгийн эс үүсэх хуваагдал",
    goal: "Мейозын үе шатуудыг 3D загвар дээр дагаж, хромосом ба хроматидын тоо хэрхэн өөрчлөгдөхийг тоолох; бэлгийн эс яагаад гаплоид бөгөөд генетикийн хувьд ялгаатай болдгийг тайлбарлах; митозтой харьцуулах.",
    kit: ["Мейозын 3D загвар (2n = 4 эсвэл 6, өнгөт хромосом)", "Гэрлийн микроскоп ×400", "Сараана цэцгийн тоосовчны (эсвэл царцааны төмсөгний) бэлэн бэлдмэл", "Хүснэгт, харандаа"],
    theory: "<p><b>Мейоз</b> — бэлгийн эс (гамет) үүсгэх хуваагдал: нэг диплоид (2n) эс <b>2 удаа дараалан</b> хуваагдаж <b>4 гаплоид (n)</b> эс өгнө. ДНХ зөвхөн нэг удаа (интерфазын S-үед) хоёрчлогдоно: 4c → 2c → 1c.</p>"
      + "<p><b>Мейоз I</b> (бууруулах хуваагдал): гомолог хромосомууд хосолж (синапс, бивалент), кроссинговер явагдаж, дараа нь <b>гомологууд</b> салж, хромосомын тоо 2 дахин багасна.<br><b>Мейоз II</b> (митозтой төстэй): <b>эгч хроматидууд</b> салж, хромосом бүр нэг хроматидтай болно.</p>"
      + "<p>Генетикийн олон янз байдлын шалтгаан: (1) <b>кроссинговер</b> — гомолог хроматидуудын хэсэг солилцох; (2) <b>бие даасан хуваарилалт</b> — n хос хромосомоор 2<sup>n</sup> хувилбар (хүнд n = 23 → 2<sup>23</sup> ≈ 8 388 608); (3) санамсаргүй бордолт. Бордолтоор 2n сэргэнэ.</p>",
    safety: "Микроскопын гэрлийг шууд нүд рүү хэт хурц тохируулахгүй; бэлдмэлийн шилийг болгоомжтой барина. Объективийг бэлдмэл рүү доош бууруулахдаа хажуугаас харна.",
    steps: ["Интерфазаас эхлэн «Дараагийн үе шат» товчоор мейоз I-ийн үе шатуудыг дагана", "Профаз I-д гомологуудын хосолт (синапс), кроссинговерыг (шар цагираг) ажиглана", "Үе шат бүрт эс, хромосом, хроматидын тоог «Бүртгэх» товчоор хүснэгтэд тэмдэглэнэ (≥ 5 үе шат)", "Мейоз II-ийг гүйцээж үүссэн 4 гаплоид эсийн генотипийг харьцуулна", "Микроскопын сорил: бэлдмэлээс үе шатыг таньж 3 удаа зөв хариулна", "Митозтой харьцуулж, гамет яагаад гаплоид бас ялгаатай болохыг дүгнэнэ"],
    params: [
      { k: "n2", n: "Хромосомын тоо (2n)", opts: [["4", "2n = 4 (2 хос)"], ["6", "2n = 6 (3 хос)"]], v: "6" },
      { k: "cross", n: "Кроссинговер явагдах", bool: true, v: true },
      { k: "spd", n: "Хөдөлгөөний хурд", u: "×", min: 0.5, max: 3, step: 0.5, v: 1.5 },
      { k: "auto", n: "Автоматаар дараалуулах", bool: true, v: false },
      { k: "ans", n: "Таны хариулт (сорил)", opts: PH.map((p, i) => [String(i), p.n]), v: "1" },
    ],
    actions: [{ k: "next", n: "Дараагийн үе шат", pri: true, icon: "play" }, { k: "prev", n: "Өмнөх", icon: "back" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "quiz", n: "Микроскопын сорил", icon: "eye" }, { k: "check", n: "Шалгах", icon: "check" }],
    chart: { x: "Үе шат (0 — интерфаз … 8 — телофаз II)", y: "Нэг эсэд", type: "both", xr: [0, 8], yr: [0, 7], series: [{ n: "ДНХ, c", c: "#7c3aed" }, { n: "Хромосом", c: "#e11d48" }] },
    cols: ["Үе шат", "Эс", "Хромосом/эс", "Хроматид/эс", "Плоид", "ДНХ/эс"],
    view: { pos: [0.3, 12.2, 6.9], target: [0.3, 0.6, 0.5] },
    reset() {
      seed = newSeed(); layout(); cur = 0; anim = null; quiz = null; qOk = qN = 0; recs = {}; done8 = false; autoW = 0; xo = true; setXO(false);
      X.plotClear(); X.result(null); ov.show(false); ui(); apply(); dirty = false;
    },
    onParam(k) {
      if (k === "n2") { const keep = cur; anim = null; layout(); cur = keep; done8 = cur === 8; recs = {}; X.clearRows(); replot(); X.result(null); ui(); if (done8) conclude(); dirty = true; if (quiz) showQuiz(); }
      if (k === "cross") { dirty = true; ui(); if (done8) conclude(); }
    },
    onAction(k) { act(k); },
    tick(dt) {
      if (anim) { anim.t += dt * X.p.spd / 1.5; if (anim.t >= 1) { cur = anim.to; anim = null; apply(); arrived(); autoW = 0; } else apply(); dirty = false; }
      else if (dirty) { apply(); dirty = false; }
      if (X.p.auto && !anim && cur < 8) { autoW += dt * X.p.spd; if (autoW > 1.4) { autoW = 0; go(cur + 1); } }
    },
    read() { const k = Math.round(pos()), c = counts(k); return [["Үе шат", PH[k].n], ["Эсийн тоо", String(c.cellsN)], ["Хромосом / эс", String(c.chrom)], ["Хроматид / эс", String(c.chrd)], ["Плоид", c.ploidy], ["ДНХ / эс", c.c + "c"], ["Сорил", qN ? `${qOk}/${qN}` : "—"]]; },
    busy: () => !!anim || (!!X.p.auto && cur < 8),
    snap: () => ({ seed, cur, recs, qOk, qN }),
    load(s) { if (!s) return; seed = sInt(s.seed, 1, 2147483647, 0) || seed; layout(); cur = clamp(s.cur | 0, 0, 8); anim = null;
      recs = {}; if (isObj(s.recs)) for (let k = 0; k <= 8; k++) { const r = s.recs[k]; if (isObj(r)) recs[k] = counts(k); } // бүртгэлийг үе шатаас нь дахин тооцно
      qN = sInt(s.qN, 0, 1e6); qOk = sInt(s.qOk, 0, qN); done8 = cur === 8; ui(); if (done8) conclude(); replot(); dirty = true; },
  };
};

/* ======================= dna — ДНХ угсрах, транскрипц, трансляц, мутаци ======================= */
const NT = "TCAG", CODE = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG";
const AA3 = { F: "Phe", L: "Leu", I: "Ile", M: "Met", V: "Val", S: "Ser", P: "Pro", T: "Thr", A: "Ala", Y: "Tyr", H: "His", Q: "Gln", N: "Asn", K: "Lys", D: "Asp", E: "Glu", C: "Cys", W: "Trp", R: "Arg", G: "Gly", "*": "Stop" };
const AAMN = { F: "фенилаланин", L: "лейцин", I: "изолейцин", M: "метионин", V: "валин", S: "серин", P: "пролин", T: "треонин", A: "аланин", Y: "тирозин", H: "гистидин", Q: "глутамин", N: "аспарагин", K: "лизин", D: "аспарагины хүчил", E: "глутамины хүчил", C: "цистеин", W: "триптофан", R: "аргинин", G: "глицин", "*": "төгсгөл (стоп)" };
const aaOf = (cod) => { const c = cod.replace(/U/g, "T"); return c.length === 3 ? CODE[NT.indexOf(c[0]) * 16 + NT.indexOf(c[1]) * 4 + NT.indexOf(c[2])] : "?"; };
const aaCls = (a) => ("GAVLIMFWP".includes(a) ? 0 : "STCYNQ".includes(a) ? 1 : "DE".includes(a) ? 2 : "KRH".includes(a) ? 3 : 4);
const AACOL = ["#f59e0b", "#22c55e", "#ef4444", "#3b82f6", "#64748b"], AACLS = ["гидрофоб", "туйлт", "хүчиллэг (−)", "шүлтлэг (+)", "стоп"];
function translate(g) { const out = []; for (let i = 0; i + 3 <= g.length; i += 3) { const a = aaOf(g.slice(i, i + 3)); out.push(a); if (a === "*") break; } return out; }

MODES.dna = (X, K) => {
  const T = X.T;
  const PRE = { ex: ["Жишээ ген (6 кодон)", "ATGTTTGGCAAATGGTAA"], hbb: ["Гемоглобин β — HBB (эхний 8 кодон)", "ATGGTGCATCTGACTCCTGAGGAG"], ins: ["Инсулин — INS (эхний 8 кодон)", "ATGGCCCTGTGGATGCGCCTCCTG"], own: ["Өөрийн ген (доор бичнэ)", ""] };
  const BC = { A: "#ef4444", T: "#f59e0b", G: "#22c55e", C: "#3b82f6", U: "#a855f7" };
  const COMP = { A: "T", T: "A", G: "C", C: "G" }, TR = { A: "U", T: "A", G: "C", C: "G" };
  const FR = { A: 0.56, G: 0.56, T: 0.44, C: 0.44, U: 0.44 }; // пурин урт, пиримидин богино
  const MAXN = 24, DX = 0.34, YD = 5.9, ZD = -1.7, RD = 0.7, YM = 1.35, ZM = 0.75, XC = -0.3, RUNG = 2 * RD * Math.sin(1.3);
  const BL = (b) => FR[b] * RUNG - 0.03;

  /* ---- 3D: тавиур, тавиур-шил, нуклеотидын сав ---- */
  const posts = [0, 1].map(() => { const g = new T.Group(); g.add(X.rbox(0.9, 0.12, 0.9, 0.04, "#334155")); const r = X.cyl(0.05, 0.05, YD, "#cbd5e1", { m: 0.7, r: 0.3 }); r.position.y = 0.1; g.add(r); const c = X.box(0.2, 0.2, 0.2, "#475569", { m: 0.4 }); c.position.y = YD - 0.1; g.add(c); X.add(g, 0, 0, ZD); return g; });
  const axis = K.ucyl(0.03, K.own("#e2e8f0", { op: 0.5, r: 0.1 })); X.add(axis);
  const shelf = X.add(X.box(9.4, 0.05, 1.5, X.glass()), XC, YM - 0.7, ZM); shelf.renderOrder = 2;
  [-4.4, 4.4].forEach((dx) => X.add(X.box(0.08, YM - 0.7, 0.08, X.glass()), XC + dx, 0, ZM));
  const sTray = X.add(X.rbox(1.8, 0.16, 1.2, 0.05, "#e2e8f0"), 5.7, 0, 1.6);
  X.tag(sTray, "Нуклеотидын сав: A, T, G, C (дезоксирибонуклеотид)");
  const dots = new T.InstancedMesh(new T.BoxGeometry(0.16, 0.06, 0.08), K.own("#ffffff", { r: 0.5 }), 28); X.add(dots, 5.7, 0.19, 1.6);
  { const D0 = new T.Object3D(), R = rng(7); for (let i = 0; i < 28; i++) { D0.position.set((R() - 0.5) * 1.5, 0, (R() - 0.5) * 0.95); D0.rotation.y = R() * 3; D0.updateMatrix(); dots.setMatrixAt(i, D0.matrix); dots.setColorAt(i, X.col(BC["ATGC"[i % 4]])); } }
  const tTray = X.add(X.rbox(1.8, 0.16, 1.2, 0.05, "#fce7f3"), 5.7, 0, -0.4); X.tag(tTray, "тРНХ + амин хүчил (цитоплазм)");
  X.label("Нуклеотидууд", [5.7, 0.6, 1.6]); X.label("тРНХ, амин хүчил", [5.7, 0.6, -0.4]);

  /* ---- инстанс торууд ---- */
  const D = new T.Object3D(), V1 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), Z0 = new T.Matrix4().makeScale(0, 0, 0);
  const IM = (geo, m, n, nm) => { const im = new T.InstancedMesh(geo, m, n); im.frustumCulled = false; for (let i = 0; i < n; i++) im.setMatrixAt(i, Z0); X.add(im); if (nm) X.tag(im, nm); return im; };
  const boxB = new T.BoxGeometry(1, 1, 1); boxB.translate(0, 0.5, 0);
  const cylU = new T.CylinderGeometry(1, 1, 1, 6, 1); cylU.translate(0, 0.5, 0);
  const pent = new T.CylinderGeometry(0.09, 0.09, 0.07, 5); pent.rotateZ(Math.PI / 2);
  const sph = new T.SphereGeometry(0.06, 10, 8);
  const sugD = IM(pent, K.own("#f8fafc", { r: 0.4 }), 2 * MAXN, "Дезоксирибоз — ДНХ-ийн элсэн чихэр (5 нүүрстөрөгчтэй)");
  const phD = IM(sph, K.own("#94a3b8", { r: 0.35, m: 0.2 }), 2 * MAXN, "Фосфатын бүлэг — элсэн чихэр-фосфатын нуруу");
  const lnD = IM(cylU, K.own("#cbd5e1", { r: 0.5 }), 4 * MAXN);
  const baseD = IM(boxB, K.own("#ffffff", { r: 0.45 }), 2 * MAXN, "Азотын суурь (A–T, G–C хос)");
  const hbD = IM(cylU, K.own("#ffffff", { e: "#ffffff", ei: 0.6 }), 3 * MAXN, "Устөрөгчийн холбоо: A=T — 2, G≡C — 3");
  const sugR = IM(pent, K.own("#bef264", { r: 0.4 }), MAXN, "Рибоз — РНХ-ийн элсэн чихэр");
  const phR = IM(sph, K.own("#94a3b8", { r: 0.35 }), MAXN, "иРНХ — фосфат");
  const lnR = IM(cylU, K.own("#d9f99d", { r: 0.5 }), 2 * MAXN);
  const baseR = IM(boxB, K.own("#ffffff", { r: 0.45 }), MAXN, "иРНХ-ийн суурь (A, U, G, C)");
  for (let i = 0; i < 2 * MAXN; i++) baseD.setColorAt(i, X.col("#ffffff")); for (let i = 0; i < MAXN; i++) baseR.setColorAt(i, X.col("#ffffff"));
  const put = (im, i, p, s = 1) => { D.position.set(p[0], p[1], p[2]); D.quaternion.identity(); D.scale.setScalar(s); D.updateMatrix(); im.setMatrixAt(i, D.matrix); };
  const seg = (im, i, a, b, w, t) => { V1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = V1.length(); D.position.set(a[0], a[1], a[2]); if (L > 1e-6) D.quaternion.setFromUnitVectors(UP, V1.multiplyScalar(1 / L)); D.scale.set(w, Math.max(1e-4, L), t ?? w); D.updateMatrix(); im.setMatrixAt(i, D.matrix); };
  const hideI = (im, i) => im.setMatrixAt(i, Z0);
  const done = (...ims) => ims.forEach((im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; });

  // РНХ полимераз, рибосом, чөлөөлөх хүчин зүйл
  const pol = X.add(K.mesh(new T.SphereGeometry(1, 24, 16), K.own("#a78bfa", { op: 0.38, r: 0.3 }))); pol.scale.set(0.95, 1.3, 1.05); pol.renderOrder = 2; X.tag(pol, "РНХ полимераз — матриц гинжийг 3′→5′ чиглэлд уншиж иРНХ-ийг 5′→3′ нийлэгжүүлнэ");
  const ribL = X.add(K.mesh(new T.SphereGeometry(1, 28, 18), K.own("#60a5fa", { op: 0.3, r: 0.3 }))); ribL.scale.set(1.25, 0.95, 0.85); ribL.renderOrder = 2;
  const ribS = X.add(K.mesh(new T.SphereGeometry(1, 28, 18), K.own("#2563eb", { op: 0.45, r: 0.3 }))); ribS.scale.set(1.1, 0.34, 0.75); ribS.renderOrder = 2;
  X.tag(ribL, "Рибосомын том дэд нэгж (P ба A талбай, пептидийн холбоо үүсгэнэ)"); X.tag(ribS, "Рибосомын жижиг дэд нэгж (иРНХ-тэй холбогдоно)");
  const rf = X.add(X.sphere(0.2, "#64748b")); rf.visible = false; X.tag(rf, "Чөлөөлөх хүчин зүйл — стоп кодонд холбогдож уургийг салгана");
  const lblPol = X.label("РНХ полимераз", [0, 0, 0]), lblRib = X.label("Рибосом", [0, 0, 0]), lblMR = X.label("иРНХ 5′→3′", [0, 0, 0]);
  const lbl5 = [X.label("5′", [0, 0, 0]), X.label("3′", [0, 0, 0]), X.label("3′", [0, 0, 0]), X.label("5′", [0, 0, 0])];
  const lblStage = X.label("", [XC, YD + 1.55, ZD], { cls: "big" });

  /* ---- генээс хамаарах объектууд (тРНХ, амин хүчил) ---- */
  const BM = {}; "ATGCU".split("").forEach((b) => (BM[b] = K.own(BC[b], { r: 0.45 })));
  const tM = K.own("#f9a8d4", { r: 0.45 }), aaM = AACOL.map((c) => K.own(c, { r: 0.35 })), pepM = K.own("#e2e8f0", { r: 0.4 });
  const boxC = new T.BoxGeometry(1, 1, 1), cloverG = new T.SphereGeometry(0.13, 12, 8), aaG = new T.SphereGeometry(0.17, 16, 12), stemG = new T.CylinderGeometry(0.06, 0.06, 1, 8);
  const dyn = new T.Group(); X.add(dyn);
  let TRN = [], BEAD = [], PEP = [];
  function clearDyn() {
    for (const o of dyn.children.slice()) { o.traverse((m) => { if (m.userData.txt) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } }); dyn.remove(o); }
    TRN = []; BEAD = []; PEP = [];
  }
  const tagTxt = (s, w, bg) => { const t = X.text(s, { w, size: 44, color: "#0f172a", bg }); t.userData.txt = true; return t; };
  function buildDyn() {
    clearDyn();
    const nc = Math.floor(gene.length / 3);
    for (let j = 0; j < nc; j++) {
      const cod = gene.slice(3 * j, 3 * j + 3), a = aaOf(cod);
      const g = new T.Group(); dyn.add(g); g.visible = false;
      const bar = K.mesh(boxC, tM); bar.scale.set(0.82, 0.08, 0.08); g.add(bar);
      for (let k = 0; k < 3; k++) { const rb = cod[k] === "T" ? "U" : cod[k], anti = { A: "U", U: "A", G: "C", C: "G" }[rb];
        const La = BL(anti), s = K.mesh(boxC, BM[anti]); s.scale.set(0.12, La, 0.05); s.position.set((k - 1) * DX, -0.04 - La / 2, 0); g.add(s); }
      const st = K.mesh(stemG, tM); st.scale.y = 0.75; st.position.y = 0.42; g.add(st);
      [[-0.2, 0.55], [0.2, 0.55], [0, 0.86]].forEach(([x, y]) => { const c = K.mesh(cloverG, tM); c.position.set(x, y, 0); g.add(c); });
      if (a !== "*") { const aa = K.mesh(aaG, aaM[aaCls(a)]); aa.position.y = 1.18; g.add(aa); const lt = tagTxt(AA3[a], 0.42, "#ffffffdd"); lt.position.set(0, 1.18, 0.19); g.add(lt); g.userData.aa = aa; g.userData.lt = lt; }
      X.tag(g, `тРНХ: антикодон 3′-${cod.split("").map((b) => ({ A: "U", T: "A", G: "C", C: "G" })[b]).join("")}-5′ → ${a === "*" ? "стоп кодонд тРНХ байхгүй" : AA3[a] + " (" + AAMN[a] + ")"}`);
      TRN.push(g);
      const bd = new T.Group(); dyn.add(bd); bd.visible = false;
      if (a !== "*") { bd.add(K.mesh(aaG, aaM[aaCls(a)])); const lt = tagTxt(AA3[a], 0.42, "#ffffffdd"); lt.position.z = 0.19; bd.add(lt); X.tag(bd, `${j + 1}-р амин хүчил: ${AA3[a]} — ${AAMN[a]} (${AACLS[aaCls(a)]})`); }
      BEAD.push(bd);
      if (j > 0) { const pb = K.ucyl(0.035, pepM); pb.visible = false; dyn.add(pb); PEP.push(pb); } else PEP.push(null);
    }
  }

  /* ---- төлөв ---- */
  let gene = PRE.ex[1], orig = gene, custom = "ATGTGGCATTAA", mutInfo = null, mutSrc = null, n = gene.length;
  let nb = 0, fly = 1, tx = 0, p = -3, tl = 0, j = 0, u = 0, wantTx = false, wantTl = false, miss = 0, dirty = true, rel = 0, rows = 0;
  const xi = (i) => XC + (i - (n - 1) / 2) * DX;
  const S1 = new Float32Array(3 * MAXN), S2 = new Float32Array(3 * MAXN), S1c = new Float32Array(3 * MAXN), S2c = new Float32Array(3 * MAXN), OPEN = new Float32Array(MAXN);
  const tray = [5.7, 0.6, 1.6], tmpA = [0, 0, 0], tmpB = [0, 0, 0], tmpC = [0, 0, 0];
  const g3 = (A, i, o) => { o[0] = A[3 * i]; o[1] = A[3 * i + 1]; o[2] = A[3 * i + 2]; return o; };
  const stopAt = () => { const pr = translate(gene); return pr.indexOf("*"); };
  const ncod = () => { const s = stopAt(); return s >= 0 ? s + 1 : Math.floor(n / 3); };
  function geom() {
    for (let i = 0; i < n; i++) {
      const ph = i * 0.6283 + 0.4, o = OPEN[i], x = xi(i);
      const c1 = [x, YD + RD * Math.cos(ph), ZD + RD * Math.sin(ph)], c2 = [x, YD + RD * Math.cos(ph + 2.6), ZD + RD * Math.sin(ph + 2.6)];
      S1c.set(c1, 3 * i); S2c.set(c2, 3 * i);
      S1.set([lerp(c1[0], x, o), lerp(c1[1], YD + 0.95, o), lerp(c1[2], ZD + 0.25, o)], 3 * i);
      S2.set([lerp(c2[0], x, o), lerp(c2[1], YD - 0.95, o), lerp(c2[2], ZD + 0.25, o)], 3 * i);
    }
    if (nb > 0 && fly < 1) { const i = nb - 1, e = smooth(fly), x = xi(i); const dx = (tray[0] - x) * (1 - e), dy = (tray[1] - YD) * (1 - e) + Math.sin(e * Math.PI) * 1.2, dz = (tray[2] - ZD) * (1 - e);
      for (const A of [S1, S2, S1c, S2c]) { A[3 * i] += dx; A[3 * i + 1] += dy; A[3 * i + 2] += dz; } }
  }
  function drawDNA() {
    geom();
    let li = 0, hi = 0;
    for (let i = 0; i < MAXN; i++) {
      if (i >= nb || i >= n) { hideI(sugD, 2 * i); hideI(sugD, 2 * i + 1); hideI(phD, 2 * i); hideI(phD, 2 * i + 1); hideI(baseD, 2 * i); hideI(baseD, 2 * i + 1); continue; }
      const b1 = gene[i], b2 = COMP[b1], s1 = g3(S1, i, [0, 0, 0]), s2 = g3(S2, i, [0, 0, 0]), c1 = g3(S1c, i, tmpA), c2 = g3(S2c, i, tmpB), o = OPEN[i];
      put(sugD, 2 * i, s1); put(sugD, 2 * i + 1, s2);
      const ux = c2[0] - c1[0], uy = c2[1] - c1[1], uz = c2[2] - c1[2], ul = Math.hypot(ux, uy, uz) || 1, L1 = BL(b1), L2 = BL(b2);
      const e1 = [s1[0] + lerp(ux / ul * L1, 0, o), s1[1] + lerp(uy / ul * L1, -L1, o), s1[2] + lerp(uz / ul * L1, 0, o)];
      const e2 = [s2[0] + lerp(-ux / ul * L2, 0, o), s2[1] + lerp(-uy / ul * L2, L2, o), s2[2] + lerp(-uz / ul * L2, 0, o)];
      seg(baseD, 2 * i, s1, e1, 0.13, 0.05); seg(baseD, 2 * i + 1, s2, e2, 0.13, 0.05);
      baseD.setColorAt(2 * i, X.col(BC[b1])); baseD.setColorAt(2 * i + 1, X.col(BC[b2]));
      if (o < 0.25 && (i < nb - 1 || fly >= 1)) { const nh = b1 === "G" || b1 === "C" ? 3 : 2; for (let k = 0; k < nh; k++) { const off = nh === 2 ? (k ? 0.035 : -0.035) : (k - 1) * 0.045; seg(hbD, hi++, [e1[0] + off, e1[1], e1[2]], [e2[0] + off, e2[1], e2[2]], 0.012); } }
      // фосфат: кодлох гинж 5′ зүүн (i ба i−1-ийн хооронд), матриц гинж 5′ баруун (i ба i+1-ийн хооронд)
      const out = (a, b, sgn) => { const m = b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] : [a[0] + sgn * DX / 2, a[1], a[2]]; const dy = m[1] - YD, dz = m[2] - ZD, l = Math.hypot(dy, dz) || 1; return [m[0], m[1] + dy / l * 0.1, m[2] + dz / l * 0.1]; };
      const p1 = out(s1, i > 0 ? g3(S1, i - 1, tmpC) : null, -1); put(phD, 2 * i, p1); seg(lnD, li++, s1, p1, 0.022); if (i > 0) seg(lnD, li++, p1, g3(S1, i - 1, tmpC), 0.022);
      const nx = i < nb - 1 && i < n - 1, p2 = out(s2, nx ? g3(S2, i + 1, tmpC) : null, 1); put(phD, 2 * i + 1, p2); seg(lnD, li++, s2, p2, 0.022); if (nx) seg(lnD, li++, p2, g3(S2, i + 1, tmpC), 0.022);
    }
    for (let k = li; k < 4 * MAXN; k++) hideI(lnD, k); for (let k = hi; k < 3 * MAXN; k++) hideI(hbD, k);
    done(sugD, phD, lnD, baseD, hbD);
  }
  // иРНХ: i-р нуклеотидын байдал — 0: полимеразын дотор (матрицтай хосолсон), 1: иРНХ-ийн шугамд
  function drawRNA() {
    let li = 0;
    for (let i = 0; i < MAXN; i++) {
      const made = i < n && (tx === 2 || (tx === 1 && i <= Math.floor(p)));
      if (!made) { hideI(sugR, i); hideI(phR, i); hideI(baseR, i); continue; }
      const uu = tx === 2 ? 1 : clamp((p - 2.2 - i) / 1.6, 0, 1), e = smooth(uu), x = xi(i), rb = TR[COMP[gene[i]]], Lr = BL(rb);
      const a = [x, YD - 0.95 + BL(COMP[gene[i]]) + 0.06 + Lr, ZD + 0.25], m = [x, YM, ZM];
      const s = [lerp(a[0], m[0], e), lerp(a[1], m[1], e), lerp(a[2], m[2], e) + Math.sin(e * Math.PI) * 0.9];
      const dy = -Math.cos(Math.PI * e), dz = Math.sin(Math.PI * e);
      put(sugR, i, s); seg(baseR, i, s, [s[0], s[1] + dy * Lr, s[2] + dz * Lr], 0.13, 0.05); baseR.setColorAt(i, X.col(BC[rb]));
      const pp = [s[0] - DX / 2, s[1], s[2] - 0.06]; put(phR, i, pp); seg(lnR, li++, s, pp, 0.022);
      if (i > 0 && e >= 0.999 && (tx === 2 || (p - 2.2 - (i - 1)) / 1.6 >= 1)) seg(lnR, li++, pp, [s[0] - DX, s[1], s[2]], 0.022);
    }
    for (let k = li; k < 2 * MAXN; k++) hideI(lnR, k);
    done(sugR, phR, lnR, baseR);
  }
  const xcod = (k) => xi(3 * k + 1);
  function drawTL() {
    const nc = ncod(), on = tl > 0;
    const ribX = on ? (j < 1 ? xcod(0) - DX * 1.5 : lerp(xcod(j - 1), xcod(j), 0.5) + (u > 0.6 && j < nc ? smooth((u - 0.6) / 0.4) * 3 * DX : 0)) : xi(0) - 1.0;
    const sep = tl === 2 ? smooth(rel) : 0;
    ribL.visible = ribS.visible = tx === 2; ribL.material.opacity = 0.3 * (1 - sep * 0.8); ribS.material.opacity = 0.45 * (1 - sep * 0.8);
    ribL.position.set(ribX, YM + 1.55 + sep * 1.2, ZM); ribS.position.set(ribX, YM - 0.22 - sep * 0.3, ZM);
    lblRib.show(tx === 2); lblRib.pos = [ribX + sep * 1.4, YM + 2.75 + sep * 0.5, ZM];
    // тРНХ
    TRN.forEach((g, k) => {
      let vis = false;
      if (on && k < nc && gene.slice(3 * k, 3 * k + 3).length === 3 && aaOf(gene.slice(3 * k, 3 * k + 3)) !== "*") {
        const base = [xcod(k), YM + RUNG + 0.04, ZM];
        if (k === j && tl === 1) { const e = smooth(u / 0.45); vis = true; g.position.set(lerp(base[0] + 2.6, base[0], e), lerp(base[1] + 2.4, base[1], e), lerp(ZM + 1.2, ZM, e)); }
        else if (k === j - 1 && tl === 1) { vis = true; const e = smooth((u - 0.6) / 0.4); g.position.set(base[0] - e * 1.2, base[1] + e * 2.2, ZM + e * 0.8); }
        else if (k === nc - 1 && tl === 2 && rel < 0.5) { vis = true; g.position.set(base[0], base[1], ZM); }
        if (g.userData.aa) g.userData.aa.visible = g.userData.lt.visible = k === j && tl === 1 && u < 0.55;
      }
      g.visible = vis;
    });
    // уургийн гинж
    const nb2 = tl === 0 ? 0 : tl === 2 ? BEAD.filter((_, k) => k < nc && aaOf(gene.slice(3 * k, 3 * k + 3)) !== "*").length : (u >= 0.55 ? j + 1 : j);
    const head = [ribX - 0.45, YM + RUNG + 1.2, ZM];
    BEAD.forEach((bd, k) => {
      const vis = k < nb2 && bd.children.length > 0; bd.visible = vis; if (!vis) return;
      const back = nb2 - 1 - k, fl = tl === 2 ? smooth(rel) : 0;
      bd.position.set(head[0] - back * 0.36 + fl * 0.35, head[1] + back * 0.14 + (back % 2 ? 0.1 : -0.05) + fl * 0.45, head[2] + (back % 2 ? 0.12 : -0.12) + fl * 0.4);
    });
    PEP.forEach((pb, k) => { if (!pb) return; const vis = BEAD[k].visible && BEAD[k - 1].visible; pb.visible = vis; if (vis) K.orient(pb, [BEAD[k - 1].position.x, BEAD[k - 1].position.y, BEAD[k - 1].position.z], [BEAD[k].position.x, BEAD[k].position.y, BEAD[k].position.z], 0.035); });
    rf.visible = tl >= 1 && j < nc && aaOf(gene.slice(3 * j, 3 * j + 3)) === "*" && rel < 0.6;
    if (rf.visible) rf.position.set(xcod(j), YM + RUNG + 0.3, ZM);
  }
  function placeStatic() {
    const x0 = xi(0) - 0.55, x1 = xi(n - 1) + 0.55;
    posts[0].position.x = x0; posts[1].position.x = x1; K.orient(axis, [x0, YD, ZD], [x1, YD, ZD], 0.03);
    lblMR.pos = [xi(0) - 0.6, YM + 0.2, ZM];
  }
  // 5′/3′ шошго: гинж бүрийн ЖИНХЭНЭ үзүүрт (мушгиа эргэдэг тул дээд/доод гэж тогтмол байрлуулж болохгүй).
  // lbl5[0], [1] — кодлох гинжийн 5′ (зүүн), 3′ (баруун); lbl5[2], [3] — матриц гинжийн 3′ (зүүн), 5′ (баруун)
  const END = [[0, 0, -1], [1, 0, 1], [0, 2.6, -1], [1, 2.6, 1]];
  function endLbl() {
    const e = Math.max(0, Math.min(nb, n) - 1);
    for (let k = 0; k < 4; k++) { const i = END[k][0] ? e : 0, ph = i * 0.6283 + 0.4 + END[k][1], q = lbl5[k].pos; q[0] = xi(i) + END[k][2] * 0.42; q[1] = YD + (RD + 0.26) * Math.cos(ph); q[2] = ZD + (RD + 0.26) * Math.sin(ph); }
    for (let k = 0; k < 2; k++) { const p = lbl5[k].pos, q = lbl5[k + 2].pos, d = p[1] - q[1]; if (Math.abs(d) < 0.5) { const sh = (0.5 - Math.abs(d)) / 2 * (d >= 0 ? 1 : -1); p[1] += sh; q[1] -= sh; } }
  }
  function draw() {
    for (let i = 0; i < MAXN; i++) OPEN[i] = tx === 1 ? clamp(1 - Math.abs(i - p + 0.5) / 2.6, 0, 1) * 1.2 : 0;
    for (let i = 0; i < MAXN; i++) OPEN[i] = Math.min(1, OPEN[i]);
    drawDNA(); drawRNA(); drawTL();
    pol.visible = tx === 1; lblPol.show(tx === 1); if (tx === 1) { const x = XC + (p - (n - 1) / 2) * DX; pol.position.set(x, YD - 0.05, ZD + 0.15); lblPol.pos = [x, YD + 1.5, ZD + 0.2]; }
    endLbl(); lbl5.forEach((l) => l.show(nb > 0)); lblMR.show(tx > 0);
    lblStage.set(tl === 2 ? "Уураг нийлэгжсэн" : tl === 1 ? "Трансляц (рибосом)" : tx === 1 ? "Транскрипц (цөмд)" : tx === 2 ? "иРНХ бэлэн" : nb < n ? `ДНХ угсрах: ${nb}/${n}` : "ДНХ-ийн давхар мушгиа");
    lblStage.pos = [XC, YD + 1.4, ZD];
  }

  /* ---- хажуугийн самбар ---- */
  let box = null;
  function uiInit() {
    box = X.ui(`<div style="font-size:12.5px;line-height:1.45"><label style="display:flex;gap:6px;align-items:center;font-weight:700;margin-bottom:6px">Кодлох гинж 5′→3′ <input class="sb-gene" maxlength="40" spellcheck="false" autocomplete="off" style="flex:1;min-width:0;padding:5px 7px;border:1px solid #cbd5e1;border-radius:8px;font:700 12.5px ${MONO};text-transform:uppercase"><button type="button" class="lab-mini sb-go">Оруулах</button></label><div class="sb-dyn"></div></div>`);
    lastUi = "";
    const inp = box.querySelector(".sb-gene"); if (inp) { inp.value = gene; const go = () => {
        // жижиг үсэг, зай, кирилл үсгээр (А, Т, Г, Ц, С, У) бичсэнийг ойлгоно; РНХ-ийн U-г T болгоно; бусад тэмдэгтийг хасаад мэдэгдэнэ
        const CYR = { "А": "A", "Т": "T", "Г": "G", "Ц": "C", "С": "C", "У": "U" }; let v = "", badN = 0, uN = 0;
        for (const ch0 of inp.value.toUpperCase().replace(/\s+/g, "")) { const ch = CYR[ch0] || ch0; if (ch === "U") { v += "T"; uN++; } else if ("ATGC".includes(ch)) v += ch; else badN++; }
        if (v.length < 6) { X.note(`Дор хаяж 6 нуклеотид бичнэ үү — зөвхөн A, T, G, C үсэг${badN ? ` (танигдаагүй ${badN} тэмдэгт байна)` : ""}`, true); return; }
        const cut = Math.max(0, v.length - MAXN), msg = []; custom = v.slice(0, MAXN); X.setParam("gene", "own"); setGene(custom); X.step(0);
        if (badN) msg.push(`A, T, G, C-ээс өөр ${badN} тэмдэгтийг хаслаа`); if (uN) msg.push("U-г T болгов (ДНХ-д урацил байдаггүй)"); if (cut) msg.push(`загварт ${MAXN} хос л багтах тул сүүлийн ${cut} нуклеотидыг таслав`);
        if (custom.length % 3) msg.push(`урт нь 3-т хуваагдахгүй — сүүлийн ${custom.length % 3} нуклеотид кодон болохгүй`); if (custom.slice(0, 3) !== "ATG") msg.push("ген эхлэл кодон ATG-ээр эхлээгүй");
        if (msg.length) X.note("Анхаар: " + msg.join("; "), badN > 0);
        X.sync(); };
      box.querySelector(".sb-go").onclick = go; inp.onkeydown = (e) => { if (e.key === "Enter") go(); }; }
    uiDyn();
  }
  let lastUi = "";
  function uiDyn() {
    if (!box) return; const dynEl = box.querySelector(".sb-dyn"); if (!dynEl) return;
    const sp = (s) => s.replace(/(...)/g, "$1 ").trim(), col = (s) => s.split("").map((b) => (b === " " ? " " : `<span style="color:${BC[b] || "#e2e8f0"}">${esc(b)}</span>`)).join("");
    const tmpl = gene.slice(0, nb).split("").map((b) => COMP[b]).join(""), mr = tx === 2 ? gene.replace(/T/g, "U") : tx === 1 ? gene.slice(0, Math.max(0, Math.floor(p) + 1)).replace(/T/g, "U") : "";
    const prot = translate(gene), nc = ncod(), madeAA = tl === 2 ? prot.filter((a) => a !== "*").length : tl === 1 ? (u >= 0.55 ? j + 1 : j) : 0;
    const curCod = tl === 1 && j < nc ? gene.slice(3 * j, 3 * j + 3).replace(/T/g, "U") : "";
    const chip = (a, k, diff) => `<span title="${AAMN[a]}" style="display:inline-block;padding:1px 5px;margin:1px;border-radius:6px;font:700 11px ${MONO};background:${a === "*" ? "#e2e8f0" : AACOL[aaCls(a)] + "33"};${diff ? "outline:2px solid #e11d48;" : ""}">${AA3[a]}</span>`;
    let h = `<div style="font:700 12px/1.6 ${MONO};background:#0f172a;color:#e2e8f0;border-radius:10px;padding:6px 8px;overflow-x:auto;white-space:nowrap">`
      + `<div><span style="color:#94a3b8">ДНХ кодлох  5′ </span>${col(sp(gene))}<span style="color:#94a3b8"> 3′</span></div>`
      + `<div><span style="color:#94a3b8">ДНХ матриц  3′ </span>${col(sp(tmpl)) || "…"}<span style="color:#94a3b8"> 5′</span></div>`
      + `<div><span style="color:#94a3b8">иРНХ        5′ </span>${mr ? col(sp(mr)) : "—"}<span style="color:#94a3b8"> 3′</span></div></div>`;
    if (X.p.gene === "hbb" && !mutInfo) h += `<div style="margin:6px 0 0;padding:5px 8px;border-radius:8px;background:#eff6ff;color:#1e3a8a">Туршиж үз: <b>хадуур эсийн цус багадалт</b>-ын мутаци — орлуулалт, 20-р нуклеотид A → T (7-р кодон GAG → GTG).</div>`;
    h += `<div style="margin:6px 0 2px"><b>Уураг:</b> ${madeAA ? prot.slice(0, madeAA).map((a) => chip(a)).join("–") : "<span style='color:#94a3b8'>трансляц хийгээгүй</span>"}</div>`;
    if (mutInfo) {
      const po = translate(orig), pm = translate(gene);
      h += `<div style="margin:6px 0;padding:6px 8px;border-radius:10px;background:#fff1f2;border:1px solid #fecdd3"><b>Мутаци:</b> ${esc(mutInfo.txt)}<br><span style="color:#475569">Анхны уураг:</span> ${po.map((a) => chip(a)).join("")}<br><span style="color:#475569">Мутант уураг:</span> ${pm.map((a, k) => chip(a, k, po[k] !== a)).join("")}<br><b style="color:#be123c">${mutInfo.safe ? mutInfo.cls : esc(mutInfo.cls)}</b></div>`;
    }
    // генетик кодын хүснэгт
    const U4 = "UCAG", used = new Set(); for (let k = 0; k < nc; k++) used.add(gene.slice(3 * k, 3 * k + 3).replace(/T/g, "U"));
    let t = `<table style="width:100%;border-collapse:collapse;font:600 10.5px/1.25 ${MONO};margin-top:4px"><tr><th style="padding:2px"></th>${U4.split("").map((b) => `<th style="padding:2px;color:${BC[b]}">${b}</th>`).join("")}</tr>`;
    for (const a of U4) { t += `<tr><th style="padding:2px;color:${BC[a]};border-top:1px solid #e2e8f0">${a}</th>`; for (const b of U4) { t += `<td style="padding:2px 3px;border-top:1px solid #e2e8f0;border-left:1px solid #f1f5f9">`; for (const c of U4) { const cd = a + b + c, aa = aaOf(cd), cur = cd === curCod;
      t += `<div style="${cur ? "background:#fde047;border-radius:3px;" : ""}${used.has(cd) ? "font-weight:800;color:#0f172a" : "color:#64748b"}">${cd} ${AA3[aa]}</div>`; } t += "</td>"; } t += "</tr>"; }
    h += `<details ${tl ? "open" : ""} style="margin-top:6px"><summary style="cursor:pointer;font-weight:700">Генетик кодын хүснэгт (иРНХ кодон → амин хүчил)</summary>${t}</table><div style="color:#64748b;margin-top:3px">Мөр — 1-р суурь, багана — 2-р суурь, нүд доторх мөр — 3-р суурь. AUG — эхлэл (Met), UAA, UAG, UGA — төгсгөл.</div></details>`;
    if (h !== lastUi) { lastUi = h; dynEl.innerHTML = h; }
  }
  function bars() {
    const c = { A: 0, T: 0, G: 0, C: 0 }; for (let i = 0; i < nb; i++) { c[gene[i]]++; c[COMP[gene[i]]]++; }
    X.bars([["A", c.A, BC.A], ["T", c.T, BC.T], ["G", c.G, BC.G], ["C", c.C, BC.C]]);
  }

  /* ---- үйлдэл ---- */
  function setGene(g, keepMut) {
    gene = g.slice(0, MAXN); n = gene.length; if (!keepMut) { orig = gene; mutInfo = null; mutSrc = null; }
    nb = 0; fly = 1; tx = 0; p = -3; tl = 0; j = 0; u = 0; rel = 0; wantTx = wantTl = false; X.act("tx", { on: false }); X.act("tl", { on: false });
    X.setParam("mpos", clamp(X.p.mpos, 1, n)); buildDyn(); placeStatic(); bars(); X.result(null); dirty = true; uiInit();
  }
  function link() {
    if (nb >= n) { X.note("ДНХ бүрэн угсарсан — «Транскрипц» товч"); return; }
    if (fly < 1) { fly = 1; }
    const need = COMP[gene[nb]], pick = X.p.pair === "auto" ? need : X.p.pair;
    if (pick !== need) { miss++; X.note(`✘ ${gene[nb]}-тэй ${pick} хосолж чадахгүй: ${gene[nb] === "A" || gene[nb] === "T" ? "A ба T 2" : "G ба C 3"} устөрөгчийн холбоогоор зөвхөн ${gene[nb]}–${need} хос үүснэ.`, true); return; }
    nb++; fly = 0; X.step(1); bars(); uiDyn(); dirty = true;
    if (nb === n) built();
  }
  function built() { X.note(`✔ Давхар мушгиа бүрэн: ${n} хос нуклеотид, ${hb()} устөрөгчийн холбоо`); X.step(5); }
  const hb = () => { let s = 0; for (let i = 0; i < nb; i++) s += "GC".includes(gene[i]) ? 3 : 2; return s; };
  function startTx() {
    if (tx === 1) return; if (nb < n) { nb = n; fly = 1; bars(); built(); }
    tx = 1; p = -2; tl = 0; j = 0; u = 0; X.act("tx", { on: true }); dirty = true;
  }
  function startTl() {
    if (tx !== 2) { wantTl = true; startTx(); X.note("Эхлээд транскрипц — иРНХ бэлэн болмогц трансляц эхэлнэ"); return; }
    if (tl === 1) return; tl = 1; j = 0; u = 0; rel = 0; X.act("tl", { on: true }); dirty = true;
    if (gene.slice(0, 3) !== "ATG") X.note("Анхааруулга: эхлэл кодон AUG биш — 1-р нуклеотидоос шууд уншина");
  }
  function mutate() {
    const pos = clamp(Math.round(X.p.mpos), 1, n) - 1, b = X.p.mbase, type = X.p.mtype, old = gene;
    const r = mutCalc(old, pos, b, type); if (r.err) { X.note(r.err, true); return; }
    mutInfo = { txt: r.txt, cls: r.cls, safe: true }; mutSrc = { old, pos, b, type };
    setGene(r.g, true); nb = n; fly = 1; bars(); dirty = true; uiDyn(); X.step(4);
    X.result(`Мутаци: ${r.txt}. ${r.cls}`); X.sync();
  }
  // мутаци → {g, txt, cls} | {err}; цэвэр функц — хамтрагчийн snapshot-оос мутацийн тайлбарыг (HTML) дамжуулахгүй, эндээс дахин тооцно
  const GENE_RE = /^[ATGC]{6,24}$/;
  function mutCalc(old, pos, b, type) {
    let g, txt;
    if (type === "sub") { if (old[pos] === b) return { err: `${pos + 1}-р байрлалд аль хэдийн ${b} байна — өөр суурь сонгоно уу` }; g = old.slice(0, pos) + b + old.slice(pos + 1); txt = `орлуулалт — ${pos + 1}-р нуклеотид ${old[pos]} → ${b}`; }
    else if (type === "del") { if (old.length <= 6) return { err: "Ген хэт богино болно" }; g = old.slice(0, pos) + old.slice(pos + 1); txt = `хасалт — ${pos + 1}-р нуклеотид (${old[pos]}) устсан`; }
    else { if (old.length >= MAXN) return { err: `Загварт ${MAXN} хосоос урт ген багтахгүй` }; g = old.slice(0, pos) + b + old.slice(pos); txt = `нэмэлт — ${pos + 1}-р байрлалд ${b} орсон`; }
    const ci = Math.floor(pos / 3), p0 = translate(old), stop0 = p0.indexOf("*"), last = stop0 >= 0 ? stop0 : p0.length - 1, same = p0.join("") === translate(g).join("");
    const outside = stop0 >= 0 ? "стоп кодоны цаана (уншигддаггүй хэсэгт)" : "бүтэн кодон болоогүй төгсгөлийн хэсэгт";
    let cls;
    if (type !== "sub") cls = same ? (ci > last ? `Мутаци ${outside} оногдсон тул уураг өөрчлөгдөөгүй.` : "Энэ удаад кодон өөрчлөгдсөн ч уургийн амин хүчлийн дараалал хэвээр үлдлээ (стоп кодон мөн л стоп кодон болсон).")
      : `Уншлагын хүрээ шилжих (frameshift) мутаци: ${Math.min(ci, last) + 1}-р кодоноос хойших бүх кодон өөрөөр уншигдаж, амин хүчлийн дараалал тэр чигтээ солигдоно (стоп кодон эрт үүсэх эсвэл алга болох нь элбэг) — уураг ихэвчлэн ажиллагаагүй болно.`;
    else if (ci > last) cls = `Мутаци ${outside} оногдсон тул уураг өөрчлөгдөхгүй.`;
    else { const c0 = old.slice(3 * ci, 3 * ci + 3), c1 = g.slice(3 * ci, 3 * ci + 3), a0 = aaOf(c0), a1 = aaOf(c1);
      if (ci === 0 && c0 === "ATG") cls = "Эхлэл кодон (ATG → иРНХ-д AUG) алдагдсан: жинхэнэ эсэд рибосом эхлэх цэгээ олохгүй тул энэ уураг нийлэгжихгүй. (Загвар 1-р нуклеотидоос шууд уншдаг тул " + (a0 === a1 ? "өөрчлөлтгүй" : `1-р кодон ${AA3[a0]} → ${AA3[a1]}`) + " гэж харуулна.)";
      else if (a0 === a1) cls = `Чимээгүй мутаци: ${c0} ба ${c1} хоёулаа ${AA3[a0]} (${AAMN[a0]}) — нэг амин хүчлийг хэд хэдэн кодон кодолдог тул уураг өөрчлөгдөхгүй.`;
      else if (a1 === "*") cls = `Утгагүй (nonsense) мутаци: ${ci + 1}-р кодон ${AA3[a0]} → стоп кодон, уураг дутуу тасарна.`;
      else if (a0 === "*") cls = `Стоп кодон алдагдсан: ${c0} (стоп) → ${c1} (${AA3[a1]}) — рибосом энд зогсохгүй, уураг илүү урт болно.`;
      else cls = `Буруу утгатай (missense) мутаци: ${ci + 1}-р кодон ${AA3[a0]} → ${AA3[a1]} (${AAMN[a0]} → ${AAMN[a1]}).`
        + (X.p.gene === "hbb" && ci === 6 && a0 === "E" && a1 === "V" ? " Энэ бол <b>хадуур эсийн цус багадалт</b>-ын (HbS) мутаци: ДНХ-д GAG → GTG, иРНХ-д GAG → GUG. Эхлэлийн Met бэлэн уургаас тасардаг тул сурах бичигт үүнийг β-гинжний <b>6-р</b> амин хүчил Glu → Val гэж дугаарладаг (эхлэл кодоноос тоолбол 7-р кодон, 20-р нуклеотид). Хүчилтөрөгч багатай үед ийм гемоглобин хоорондоо наалдаж, улаан эс хадуур хэлбэртэй болно." : ""); }
    return { g, txt, cls };
  }
  // хамтрагчийн мутаци: эх үүсвэр (old, pos, b, type)-оос дахин тооцож, үр дүн нь ирсэн gene-тэй таарвал л хүлээн авна;
  // хуучин хувилбарын хамтрагч зөвхөн {txt, cls} илгээвэл — шошгогүй энгийн текст болгож, рендер дээр escape хийнэ
  function loadMut(s) {
    mutSrc = null; mutInfo = null;
    const m = s.ms;
    if (isObj(m) && typeof m.old === "string" && GENE_RE.test(m.old) && Number.isInteger(m.pos) && m.pos >= 0 && m.pos < m.old.length && typeof m.b === "string" && /^[ATGC]$/.test(m.b) && (m.type === "sub" || m.type === "del" || m.type === "ins")) {
      const r = mutCalc(m.old, m.pos, m.b, m.type);
      if (!r.err && r.g === gene) { mutInfo = { txt: r.txt, cls: r.cls, safe: true }; mutSrc = { old: m.old, pos: m.pos, b: m.b, type: m.type }; return; }
    }
    if (isObj(s.mutInfo)) { const plain = (v, k) => sStr(v, k).replace(/‹\/?b>/g, "").replace(/[<>]/g, "");
      mutInfo = { txt: plain(s.mutInfo.txt, 200), cls: plain(s.mutInfo.cls, 1200), safe: false }; }
  }

  return {
    title: "ДНХ-ийн бүтэц ба уургийн нийлэгжилт",
    goal: "Нуклеотидоос ДНХ-ийн давхар мушгиаг (A–T, G–C) угсарч, транскрипцаар иРНХ, трансляцаар уураг хэрхэн үүсэхийг генетик кодын хүснэгтээр алхам алхмаар гүйцэтгэх; мутаци уурагт хэрхэн нөлөөлөхийг харьцуулах.",
    kit: ["ДНХ-ийн бөмбөлөг-саваан загвар (24 хос хүртэл)", "Нуклеотидын загварууд: A, T, G, C (ДНХ), U (РНХ)", "РНХ полимераз, рибосом, тРНХ-ийн загвар", "Генетик кодын хүснэгт"],
    theory: "<p><b>ДНХ</b> — 2 полинуклеотид гинжээс тогтсон <b>давхар мушгиа</b>. Нуклеотид = дезоксирибоз + фосфат + азотын суурь (A, T, G, C). Гинжүүд <b>эсрэг чиглэлтэй</b> (5′→3′ ба 3′→5′); суурийн хос <b>комплементар</b>: A=T (2 устөрөгчийн холбоо), G≡C (3). Иймээс <b>Чаргаффын дүрэм</b>: A = T, G = C. Нэг ороолт ≈ 10 хос, 3.4 нм.</p>"
      + "<p><b>Транскрипц</b> (цөмд): РНХ полимераз матриц гинжийг 3′→5′ чиглэлд уншиж, иРНХ-ийг 5′→3′ чиглэлд нийлэгжүүлнэ; РНХ-д T-ийн оронд <b>U (урацил)</b>, дезоксирибозын оронд рибоз. иРНХ нь кодлох гинжтэй адил (T→U).</p>"
      + "<p><b>Трансляц</b> (рибосомд): иРНХ-ийг <b>кодон</b> (3 нуклеотид) бүрээр уншина. тРНХ-ийн <b>антикодон</b> кодонтой комплементар холбогдож тохирох амин хүчлийг авчирна; амин хүчлүүд <b>пептидийн холбоо</b>гоор гинж үүсгэнэ. 64 кодон: 61 нь 20 амин хүчлийг, AUG — эхлэл (Met), UAA, UAG, UGA — төгсгөл.</p>"
      + "<p><b>Мутаци</b>: орлуулалт (чимээгүй, буруу утгатай, утгагүй), нэмэлт/хасалт → уншлагын хүрээ шилжинэ.</p>",
    safety: "Загварын жижиг эд ангийг амандаа хийхгүй, шалан дээр асгахгүй. Жинхэнэ ДНХ ялгах туршилтад (гадил, гүзээлзгэнэ) спирт галд ойртуулахгүй.",
    steps: ["Генээ сонгох эсвэл өөрийн ДНХ дарааллыг (A, T, G, C) бичиж «Оруулах» дарна", "Нөхөх суурийг сонгож «Холбох» товчоор давхар мушгиаг угсарна (A–T, G–C)", "«Транскрипц»: РНХ полимераз матриц гинжээс иРНХ (U-тэй) нийлэгжүүлнэ", "«Трансляц»: рибосом кодон бүрийг уншиж тРНХ амин хүчил авчирна — хүснэгт, кодын хүснэгтээр шалгана", "Мутаци (орлуулалт/хасалт/нэмэлт) хийж уураг хэрхэн өөрчлөгдөхийг харьцуулна", "Чаргаффын дүрмийг (A = T, G = C) баганан графикаар шалгана"],
    params: [
      { k: "gene", n: "Ген", opts: Object.entries(PRE).map(([k, v]) => [k, v[0]]), v: "ex" },
      { k: "pair", n: "Нөхөх суурь (матриц гинжид)", opts: [["auto", "Автомат — дүрмээр"], ["A", "A — аденин"], ["T", "T — тимин"], ["G", "G — гуанин"], ["C", "C — цитозин"]], v: "auto" },
      { k: "mtype", n: "Мутацийн төрөл", opts: [["sub", "Орлуулалт (1 суурь солих)"], ["del", "Хасалт (1 суурь устгах)"], ["ins", "Нэмэлт (1 суурь оруулах)"]], v: "sub" },
      { k: "mpos", n: "Мутацийн байрлал", min: 1, max: MAXN, step: 1, v: 5 },
      { k: "mbase", n: "Шинэ суурь", opts: [["A", "A"], ["T", "T"], ["G", "G"], ["C", "C"]], v: "C" },
      { k: "fast", n: "Хурдан хөдөлгөөн", bool: true, v: true },
    ],
    actions: [{ k: "link", n: "Холбох", pri: true, icon: "plus" }, { k: "all", n: "Бүгдийг угсрах", icon: "zap" }, { k: "tx", n: "Транскрипц", icon: "play" }, { k: "tl", n: "Трансляц", icon: "play" }, { k: "mut", n: "Мутаци хийх", icon: "shuffle" }, { k: "orig", n: "Анхны ген", icon: "reset" }],
    chart: { x: "Азотын суурь (2 гинжинд)", y: "Тоо, ширхэг" },
    cols: ["Ген", "№", "ДНХ кодон (кодлох)", "иРНХ кодон 5′→3′", "тРНХ антикодон 3′→5′", "Амин хүчил"],
    view: { pos: [0.9, 5.6, 14.6], target: [0.7, 3.35, -0.3] },
    reset() { miss = 0; rows = 0; setGene(X.p.gene === "own" ? custom : PRE[X.p.gene][1]); X.step(0); },
    onParam(k, v) {
      if (k === "gene") { setGene(v === "own" ? custom : PRE[v][1]); X.step(0); if (v === "hbb") { X.setParam("mpos", 20); X.setParam("mbase", "T"); } }
    },
    onAction(k) {
      if (k === "link") link();
      else if (k === "all") { if (nb < n) { nb = n; fly = 1; bars(); uiDyn(); dirty = true; built(); X.step(1); } else X.note("ДНХ аль хэдийн бүрэн"); }
      else if (k === "tx") { if (tx === 2) { X.note("иРНХ бэлэн — «Трансляц» товч"); return; } startTx(); }
      else if (k === "tl") { if (tl === 2) { tl = 0; } startTl(); }
      else if (k === "mut") mutate();
      else if (k === "orig") { if (!mutInfo) { X.note("Ген мутацигүй байна"); return; } setGene(orig); nb = n; bars(); uiDyn(); }
    },
    tick(dt) {
      const sp = X.p.fast ? 2.6 : 1;
      if (fly < 1) { fly = Math.min(1, fly + dt * 2.4 * sp); dirty = true; }
      if (tx === 1) { const p0 = Math.floor(p); p += dt * 3.2 * sp; if (Math.floor(p) !== p0) uiDyn(); if (p >= n + 3) { tx = 2; X.act("tx", { on: false }); X.step(2); uiDyn(); if (wantTl) { wantTl = false; startTl(); } } dirty = true; }
      if (tl === 1) {
        const nc = ncod(), u0 = u; u += dt * 0.85 * sp; dirty = true;
        const stop = j < nc && aaOf(gene.slice(3 * j, 3 * j + 3)) === "*";
        if (u0 < 0.55 && u >= 0.55 && j < nc) { const cod = gene.slice(3 * j, 3 * j + 3), a = aaOf(cod); rows++;
          X.row([mutInfo ? "мутант" : "анхны", String(j + 1), cod, cod.replace(/T/g, "U"), a === "*" ? "— (тРНХ байхгүй)" : cod.split("").map((b) => ({ A: "U", T: "A", G: "C", C: "G" })[b]).join(""), a === "*" ? "Стоп — гинж чөлөөлөгдөнө" : `${AA3[a]} (${AAMN[a]})`]); uiDyn(); }
        if (u >= 1) { if (stop || j >= nc - 1) { tl = 2; rel = 0; X.act("tl", { on: false }); X.step(3); finish(); } else { j++; u = 0; uiDyn(); } }
      }
      if (tl === 2 && rel < 1) { rel = Math.min(1, rel + dt * 0.8 * sp); dirty = true; }
      if (dirty) { draw(); dirty = false; }
    },
    read() { const gc = n ? Math.round(gene.split("").filter((b) => b === "G" || b === "C").length / n * 100) : 0, pr = translate(gene).filter((a) => a !== "*");
      return [["Ген", String(n), "хос"], ["Угсарсан", `${nb}/${n}`], ["GC агуулга", String(gc), "%"], ["Устөрөгчийн холбоо", String(hb())], ["иРНХ", tx === 2 ? `${n} нуклеотид` : tx === 1 ? "нийлэгжиж байна" : "—"], ["Уураг", tl === 2 ? `${pr.length} амин хүчил` : "—"], ["Буруу хос", String(miss)]]; },
    busy: () => fly < 1 || tx === 1 || tl === 1,
    snap: () => ({ gene, orig, custom, mutInfo, ms: mutSrc, nb, tx: tx === 1 ? 0 : tx, tl: tl === 1 ? 0 : tl }),
    // gene/orig/custom — зөвхөн ATGC (6–24); mutInfo — loadMut()-оор дахин тооцно
    load(s) { if (!s || typeof s.gene !== "string" || !GENE_RE.test(s.gene)) return; const ok = (v) => typeof v === "string" && GENE_RE.test(v);
      if (ok(s.custom)) custom = s.custom; setGene(s.gene, true); orig = ok(s.orig) ? s.orig : s.gene; loadMut(s); nb = clamp(s.nb | 0, 0, n); tx = s.tx === 2 ? 2 : 0; tl = s.tl === 2 ? 2 : 0; rel = 1; if (tl === 2) j = ncod() - 1; bars(); uiDyn(); dirty = true; },
  };
  function finish() {
    const pr = translate(gene), aa = pr.filter((a) => a !== "*"), stopped = pr.includes("*");
    X.result(`Ген (${n} хос) → иРНХ (${n} нуклеотид) → <b>${aa.length} амин хүчилтэй</b> пептид: ${aa.map((a) => AA3[a]).join("–")}. ${stopped ? "Стоп кодонд рибосом зогсож гинж чөлөөлөгдсөн." : "Стоп кодон хүрээгүй — энэ бол генийн хэсэг."} Нэг амин хүчлийг 3 нуклеотид (кодон) кодлодог.${n % 3 ? ` Сүүлийн ${n % 3} нуклеотид бүтэн кодон болоогүй тул уншигдаагүй.` : ""}${gene.slice(0, 3) !== "ATG" ? " Анхаар: жинхэнэ эсэд трансляц зөвхөн эхлэл кодон AUG-ээс эхэлдэг; энэ ген ATG-ээр эхлээгүй тул загвар 1-р нуклеотидоос шууд уншив." : ""}${mutInfo ? " " + mutInfo.cls : ""}`);
    X.sync();
  }
};

/* ======================= germ — үр соёололтын нөхцөл (хяналтын савтай туршилт) ======================= */
MODES.germ = (X, K) => {
  const T = X.T, NS = 10, DMAX = 10;
  // Tb — доод, To — оновчтой, Tm — дээд температур (°C); th — үндэс цухуйх дулааны нийлбэр (°C·хоног), gr/gs — үндэс/ишний өсөлт (мм/хоног, оновчтой үед)
  const SEED = {
    bean: { n: "Буурцаг", Tb: 10, To: 30, Tm: 40, th: 40, gr: 16, gs: 14, via: 0.9, sz: [0.085, 0.055, 0.05], sw: 1.35, c: "#efe2c4", leaf: true },
    wheat: { n: "Улаан буудай", Tb: 2, To: 25, Tm: 35, th: 36, gr: 12, gs: 14, via: 0.94, sz: [0.042, 0.022, 0.022], sw: 1.15, c: "#d4a24c", leaf: false },
    pea: { n: "Вандуй", Tb: 2, To: 25, Tm: 35, th: 52, gr: 14, gs: 10, via: 0.92, sz: [0.04, 0.038, 0.038], sw: 1.25, c: "#c5c96a", leaf: true },
  };
  const JX = [-5.7, -3.85, 4.95, -2.0, -0.15, 1.8], JZ = [0.4, 0.4, -0.35, 0.4, 0.4, 0.4];
  const JN = ["Хяналт", "Хуурай", "Хүйтэн 4 °C", "Агааргүй", "Харанхуй", "Таны сонголт"];
  const JD = ["чийгтэй, 22 °C, агаартай, гэрэлтэй", "ус огт байхгүй (хуурай хөвөн)", "чийгтэй, агаартай, хөргөгчинд 4 °C (хөргөгч дотор харанхуй — 5-р савтай харьцуулна)", "буцалгаж хөргөсөн усанд живүүлж, тосон бүрхүүлтэй", "чийгтэй, 22 °C, харанхуй хайрцагт", ""];
  const cond = (j) => j === 5 ? { W: !!X.p.cw, T: +X.p.ct, O: !!X.p.ca, L: !!X.p.cl } : [{ W: 1, T: 22, O: 1, L: 1 }, { W: 0, T: 22, O: 1, L: 1 }, { W: 1, T: 4, O: 1, L: 0 }, { W: 1, T: 22, O: 0, L: 1 }, { W: 1, T: 22, O: 1, L: 0 }][j];
  const baseY = (j) => (j === 2 ? 0.22 : j === 5 ? 0.32 : 0);

  /* ---- 3D: хөргөгч, термостат, савнууд ---- */
  const fr = new T.Group(); X.add(fr, JX[2], 0, JZ[2]); const FW = 2.3, FH = 2.75, FD = 2.1, wh = "#f1f5f9";
  [[FW, 0.2, FD, 0, 0, 0], [FW, 0.14, FD, 0, FH - 0.14, 0], [0.12, FH, FD, -FW / 2 + 0.06, 0, 0], [0.12, FH, FD, FW / 2 - 0.06, 0, 0], [FW, FH, 0.12, 0, 0, -FD / 2 + 0.06]].forEach(([w, h, d, x, y, z]) => { const b = X.box(w, h, d, wh, { r: 0.4 }); b.position.set(x, y, z); fr.add(b); });
  const inner = X.box(FW - 0.26, FH - 0.4, 0.02, "#dbeafe", { e: "#dbeafe", ei: 0.35 }); inner.position.set(0, 0.2, -FD / 2 + 0.13); fr.add(inner);
  const door = X.box(FW, FH, 0.06, X.glass()); door.position.set(0, 0, FD / 2); door.renderOrder = 2; fr.add(door);
  const hd = X.box(0.08, 0.9, 0.1, "#94a3b8", { m: 0.6 }); hd.position.set(FW / 2 - 0.25, 1.1, FD / 2 + 0.08); fr.add(hd);
  const frScr = X.screen(0.7, 0.26, { px: 200, bg: "#0b1220", fg: "#7dd3fc", init: "4.0 °C" }); frScr.mesh.position.set(-0.55, FH - 0.32, FD / 2 + 0.04); fr.add(frScr.mesh);
  X.tag(fr, "Хөргөгч — +4 °C");
  const inc = X.device({ w: 1.9, h: 0.32, d: 1.9, color: "#e2e8f0", screen: { w: 0.8, h: 0.2, y: 0.16, px: 200, bg: "#0b1220", fg: "#fca5a5" } }); X.add(inc.g, JX[5], 0, JZ[5]);
  X.tag(inc.g, "Термостат хавтан — 6-р савны температурыг барина");
  const jars = [], cotM = [], covers = [], oils = [], cots = [], lids = [];
  for (let j = 0; j < 6; j++) {
    const v = X.vessel("beaker", { r: 0.66, h: 1.6, level: 0, color: "#cfe8ff", op: 0.55 }); X.add(v.g, JX[j], baseY(j), JZ[j]); jars.push(v);
    X.tag(v.g, `${j + 1}. ${JN[j]}${JD[j] ? " (" + JD[j] + ")" : ""} — дарж томруулан хэмжих`, () => { sel = j; showMeas(); });
    const cm = K.own("#e5e7eb", { r: 0.95, flat: true }); cotM.push(cm);
    const cot = X.add(K.mesh(new T.CylinderGeometry(0.6, 0.62, 0.24, 18, 1), cm), JX[j], baseY(j) + 0.17, JZ[j]); X.tag(cot, "Хөвөн (дэвтээсэн / хуурай)");
    const oil = X.add(X.cyl(0.6, 0.6, 0.07, "#eab308", { op: 0.8, r: 0.15 }), JX[j], baseY(j) + 0.86, JZ[j]); oil.visible = false; oils.push(oil); X.tag(oil, "Ургамлын тосны давхарга — агаар (O₂) нэвтрүүлэхгүй");
    cots.push(cot);
    const lid = X.add(X.cyl(0.74, 0.74, 0.06, "#64748b", { r: 0.4 }), JX[j], baseY(j) + 1.63, JZ[j]); lid.visible = false; lids.push(lid);
    const cv = X.add(X.box(1.7, 2.0, 1.7, K.own("#8b5a2b", { op: 0.55, r: 0.9 })), JX[j], baseY(j), JZ[j]); cv.visible = false; cv.renderOrder = 3; covers.push(cv);
    X.tag(cv, "Харанхуй хайрцаг — дарж өргөөд дотор нь харах", () => { peek[j] = !peek[j]; });
    const sg = K.sign(`${j + 1}. ${JN[j]}`, { w: 1.5, bg: j === 0 ? "#dcfce7" : "#f8fafc", px: 44 }); sg.rotation.x = -0.9;
    if (j === 2) { sg.rotation.x = 0; X.add(sg, JX[j], FH + 0.3, JZ[j] + FD / 2 - 0.2); }
    else X.add(sg, JX[j], j === 5 ? 0.1 : 0.06, JZ[j] + (j === 5 ? 1.8 : 1.15)); // 6-р савны шошго термостатын дэлгэцийг халхлахгүй — урагш
  }
  const peek = [false, false, false, false, false, false], lift = [0, 0, 0, 0, 0, 0];
  // бусад: шугам, дусаагуур, тэмдэглэлийн дэвтэр
  const rul = X.add(X.box(3.0, 0.02, 0.32, "#fde68a"), -3.6, 0, 2.55); rul.rotation.y = 0.1; X.tag(rul, "Шугам (мм)");
  const nb = X.add(X.rbox(1.4, 0.06, 1.0, 0.03, "#2563eb"), -0.8, 0, 2.5); nb.rotation.y = -0.2; X.tag(nb, "Ажиглалтын дэвтэр");
  const lblDay = X.label("", [1.2, 2.6, 0.4], { cls: "big" });

  /* ---- үр, үндэс, иш (инстанс) ---- */
  const N = 6 * NS, D = new T.Object3D(), V1 = new T.Vector3(), UP = new T.Vector3(0, 1, 0), Z0 = new T.Matrix4().makeScale(0, 0, 0);
  const IM = (geo, m, nm) => { const im = new T.InstancedMesh(geo, m, N * (nm === 2 ? 2 : 1)); im.frustumCulled = false; for (let i = 0; i < im.count; i++) im.setMatrixAt(i, Z0); X.add(im); return im; };
  const cylB = new T.CylinderGeometry(0.55, 1, 1, 6, 1); cylB.translate(0, 0.5, 0);
  const seedI = IM(new T.SphereGeometry(1, 12, 9), K.own("#ffffff", { r: 0.6 })), rootI = IM(cylB, K.own("#fafaf9", { r: 0.7 })), shootI = IM(cylB, K.own("#ffffff", { r: 0.6 })), leafI = IM(new T.SphereGeometry(1, 10, 6), K.own("#ffffff", { r: 0.6, side: 2 }), 2);
  X.tag(seedI, "Үр"); X.tag(rootI, "Үр хөврөлийн үндэс"); X.tag(shootI, "Үр хөврөлийн иш (нахиа)"); X.tag(leafI, "Үрийн хэлтэс / анхны навч");
  for (let i = 0; i < N; i++) { seedI.setColorAt(i, X.col("#ffffff")); shootI.setColorAt(i, X.col("#ffffff")); } for (let i = 0; i < 2 * N; i++) leafI.setColorAt(i, X.col("#ffffff"));
  const seg = (im, i, a, d, L, r) => { V1.set(d[0], d[1], d[2]).normalize(); D.position.set(a[0], a[1], a[2]); D.quaternion.setFromUnitVectors(UP, V1); D.scale.set(r, Math.max(1e-4, L), r); D.updateMatrix(); im.setMatrixAt(i, D.matrix); };

  /* ---- загвар ---- */
  let seed = newSeed(), S = [], t = 0, play = false, sel = 0, hist = [], rec = 0, measOpen = false, dirty = true, lastDay = -1;
  function gen() {
    const R = rng(seed), P = SEED[X.p.seed]; S = [];
    for (let j = 0; j < 6; j++) { const pts = [];
      for (let s = 0; s < NS; s++) { let best = null; for (let k = 0; k < 30; k++) { const r = 0.12 + Math.sqrt(R()) * 0.36, a = R() * TAU, q = [Math.cos(a) * r, Math.sin(a) * r], d = pts.reduce((m, o) => Math.min(m, Math.hypot(o[0] - q[0], o[1] - q[1])), 9); if (!best || d > best.d) best = { q, d }; if (d > 0.2) break; } pts.push(best.q); }
      for (let s = 0; s < NS; s++) S.push({ j, x: pts[s][0], z: pts[s][1], yaw: R() * TAU, th: P.th * Math.exp(0.22 * gaussR(R)), vig: Math.exp(0.15 * gaussR(R)), ok: R() < P.via, tilt: (R() - 0.5) * 0.5, ra: Math.atan2(pts[s][1], pts[s][0]) + (R() - 0.5) * 1.2 });
    }
  }
  const fT = (P, Tc) => (Tc <= P.Tb ? 0 : Tc <= P.To ? (Tc - P.Tb) / (P.To - P.Tb) : clamp((P.Tm - Tc) / (P.Tm - P.To), 0, 1));
  // үр бүрийн төлөв t хоногт: swell (0..1), root, shoot (мм)
  function seedAt(s, tt) {
    const P = SEED[X.p.seed], c = cond(s.j), f = fT(P, c.T);
    const swell = c.W ? clamp(tt / 0.9, 0, 1) : 0;
    if (!c.W || !c.O || !s.ok || f <= 0) return { swell, root: 0, shoot: 0, germ: false };
    const rate = f * (P.To - P.Tb), te = s.th / rate; if (tt <= te) return { swell, root: 0, shoot: 0, germ: false };
    const root = Math.min(90, P.gr * f * s.vig * (tt - te)), ts = te + 10 / Math.max(0.5, P.gr * f * s.vig);
    const shoot = tt > ts ? Math.min(c.L ? 75 : 120, P.gs * f * s.vig * (c.L ? 1 : 1.6) * (tt - ts)) : 0;
    return { swell, root, shoot, germ: true };
  }
  function jarStat(j, tt, noisy) {
    let g = 0, r = 0, sh = 0, ns = 0;
    for (const s of S) { if (s.j !== j) continue; const q = seedAt(s, tt); if (q.germ) { g++; r += q.root; if (q.shoot > 0) { sh += q.shoot; ns++; } } }
    const nz = (v) => (noisy && v > 0 ? Math.max(0, v + X.noise(0.6)) : v);
    return { pct: g / NS * 100, n: g, root: g ? nz(r / g) : 0, shoot: ns ? nz(sh / g) : 0 };
  }
  function draw() {
    const P = SEED[X.p.seed];
    S.forEach((s, i) => {
      const q = seedAt(s, t), c = cond(s.j), drown = !c.O && c.W, by = baseY(s.j) + (drown ? 0.07 : 0.3), x = JX[s.j] + s.x, z = JZ[s.j] + s.z, sw = 1 + (P.sw - 1) * q.swell;
      D.position.set(x, by + P.sz[1] * sw * 0.8, z); D.rotation.set(0, s.yaw, q.germ ? 0.15 : 0); D.scale.set(P.sz[0] * sw, P.sz[1] * sw, P.sz[2] * sw); D.updateMatrix(); seedI.setMatrixAt(i, D.matrix);
      seedI.setColorAt(i, X.col(drown && t > 3 ? mix(P.c, "#8b7d5a", clamp((t - 3) / 5, 0, 0.6)) : P.c));
      if (q.root > 0) { const rb = s.x * Math.cos(s.ra) + s.z * Math.sin(s.ra), rmax = -rb + Math.sqrt(Math.max(0, rb * rb - (s.x * s.x + s.z * s.z - 0.3136))), L = Math.min(0.55, q.root / 100, Math.max(0.02, rmax)), dir = [Math.cos(s.ra), -0.1 - Math.min(0.25, q.root / 300), Math.sin(s.ra)]; seg(rootI, i, [x, by + 0.02, z], dir, L, P === SEED.wheat ? 0.007 : 0.011); } else rootI.setMatrixAt(i, Z0);
      if (q.shoot > 0) {
        const L = Math.min(c.L ? 0.75 : 1.15, q.shoot / 100), d = [Math.sin(s.tilt) * 0.35, 1, Math.cos(s.yaw) * 0.12], top = [x + d[0] * L * 0.35, by + L, z + d[2] * L * 0.1];
        seg(shootI, i, [x, by + 0.03, z], d, L, P === SEED.wheat ? 0.008 : 0.013);
        const g = c.L ? clamp(q.shoot / 25, 0, 1) : 0, colr = c.L ? mix("#d9f99d", "#16a34a", g) : "#fde68a"; shootI.setColorAt(i, X.col(colr));
        if (P.leaf && q.shoot > 12) { const ls = Math.min(1, (q.shoot - 12) / 25) * (c.L ? 1 : 0.55), lc = X.col(c.L ? "#22c55e" : "#fef08a");
          [-1, 1].forEach((sd, k) => { D.position.set(top[0] + sd * 0.05 * ls, top[1], top[2]); D.rotation.set(0, s.yaw, sd * 0.6); D.scale.set(0.07 * ls + 1e-4, 0.012, 0.04 * ls + 1e-4); D.updateMatrix(); leafI.setMatrixAt(2 * i + k, D.matrix); leafI.setColorAt(2 * i + k, lc); }); }
        else { leafI.setMatrixAt(2 * i, Z0); leafI.setMatrixAt(2 * i + 1, Z0); }
      } else { shootI.setMatrixAt(i, Z0); leafI.setMatrixAt(2 * i, Z0); leafI.setMatrixAt(2 * i + 1, Z0); }
    });
    [seedI, rootI, shootI, leafI].forEach((im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; });
    lblDay.set(`${t.toFixed(1)} дахь хоног · ${P.n}`);
  }
  function setup() {
    for (let j = 0; j < 6; j++) {
      const c = cond(j), drown = !!(c.W && !c.O);
      cotM[j].color.copy(X.col(!c.W ? "#fbf6e6" : "#a9bfd6")); jars[j].setLevel(drown ? 0.55 : 0); jars[j].setColor("#cfe8ff", 0.45);
      oils[j].visible = drown; cots[j].visible = !drown; lids[j].visible = !c.O && !c.W; covers[j].visible = !c.L && j !== 2;
    }
    inc.scr.set([`${(+X.p.ct).toFixed(0)} °C`]);
    dirty = true;
  }
  function recompute() {
    hist = []; for (let d = 0; d <= Math.floor(t + 1e-6); d++) hist.push([0, 1, 2, 3, 4, 5].map((j) => jarStat(j, d, false)));
    replot();
  }
  function replot() {
    const k = X.p.chart === "root" ? "root" : X.p.chart === "shoot" ? "shoot" : "pct";
    for (let j = 0; j < 6; j++) X.plotSet(j, hist.map((h, d) => [d, +h[j][k].toFixed(1)]));
    X.chartCfg({ y: k === "pct" ? "Соёолсон үр, %" : k === "root" ? "Үндэсний дундаж урт, мм" : "Ишний дундаж урт, мм", yr: k === "pct" ? [0, 100] : [0, k === "root" ? 80 : 110] });
  }
  /* ---- томруулсан хэмжилт (цаасан дээр дэлгэсэн нахиа + мм шугам) ---- */
  const ov = X.overlay({ title: "", w: 340, h: 270, hidden: true, onClose: () => (measOpen = false) });
  function showMeas() {
    measOpen = true; ov.show(true); X.step(3);
    const c = ov.ctx, W = ov.W, H = ov.H, j = sel, P = SEED[X.p.seed], cd = cond(j), sc = 1.15, y0 = 132;
    ov.title(`${j + 1}. ${JN[j]} — ${t.toFixed(1)} хоног`);
    c.fillStyle = "#fffdf5"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(14,116,144,.12)"; c.lineWidth = 1; for (let y = y0 % (10 * sc); y < H; y += 10 * sc) { c.beginPath(); c.moveTo(34, y); c.lineTo(W, y); c.stroke(); }
    c.fillStyle = "#fde68a"; c.fillRect(0, 0, 32, H); c.fillStyle = "#1f2937";
    for (let mm = -100; mm <= 120; mm += 5) { const y = y0 - mm * sc; if (y < 2 || y > H - 2) continue; const big = mm % 10 === 0; c.fillRect(32 - (big ? 12 : 7), y - 0.5, big ? 12 : 7, 1); if (mm % 20 === 0) txt(c, String(Math.abs(mm)), 12, y, 9, "#1f2937", "center", 700); }
    txt(c, "мм", 16, H - 8, 9, "#475569", "center");
    c.strokeStyle = "#94a3b8"; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(34, y0); c.lineTo(W, y0); c.stroke(); c.setLineDash([]);
    const ss = S.filter((s) => s.j === j);
    ss.forEach((s, k) => {
      const q = seedAt(s, t), x = 52 + k * 28.5;
      if (q.root > 0) { c.strokeStyle = "#d6d3d1"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y0 + 4); c.quadraticCurveTo(x + 4, y0 + q.root * sc * 0.5, x + 1, y0 + Math.min(q.root, 115) * sc); c.stroke();
        c.strokeStyle = "#a8a29e"; c.lineWidth = 1; for (let h = 12; h < q.root - 6; h += 7) { const yy = y0 + h * sc; c.beginPath(); c.moveTo(x + 1, yy); c.lineTo(x + 6, yy + 3); c.stroke(); } }
      if (q.shoot > 0) { c.strokeStyle = cd.L ? "#16a34a" : "#eab308"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y0 - 4); c.lineTo(x - 1, y0 - Math.min(q.shoot, 110) * sc); c.stroke();
        if (P.leaf && q.shoot > 12) { c.fillStyle = cd.L ? "#22c55e" : "#fde047"; const yy = y0 - Math.min(q.shoot, 110) * sc; c.beginPath(); c.ellipse(x - 6, yy, 6, 3, -0.5, 0, TAU); c.ellipse(x + 5, yy, 6, 3, 0.5, 0, TAU); c.fill(); } }
      const sw = 1 + (P.sw - 1) * q.swell, rw = P.sz[0] * 90 * sw, rh = P.sz[1] * 90 * sw;
      c.fillStyle = cd.W && !cd.O && t > 3 ? "#9c8f68" : P.c; c.strokeStyle = "#78716c"; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y0, Math.max(3, rw), Math.max(2.5, rh), 0.2, 0, TAU); c.fill(); c.stroke();
    });
    const st = jarStat(j, t, false);
    c.fillStyle = "rgba(255,255,255,.9)"; c.fillRect(36, H - 34, W - 40, 30);
    txt(c, `Соёолсон ${st.n}/${NS} · үндэс ${st.root.toFixed(1)} мм · иш ${st.shoot.toFixed(1)} мм (дундаж)`, 42, H - 19, 11.5, "#0f172a", "left", 700);
    txt(c, "↑ иш", W - 8, 14, 10, "#16a34a", "right"); txt(c, "↓ үндэс", W - 8, y0 + 14, 10, "#78716c", "right");
  }
  function record() {
    const d = t.toFixed(1), P = SEED[X.p.seed];
    for (let j = 0; j < 6; j++) { const s = jarStat(j, t, true); X.row([d, `${j + 1}. ${JN[j]}`, P.n, `${s.n}/${NS} (${s.pct.toFixed(0)}%)`, s.root ? s.root.toFixed(1) : "0", s.shoot ? s.shoot.toFixed(1) : "0"]); }
    rec++; X.step(2); if (t >= 7 && rec >= 2) conclude(); X.sync();
  }
  function conclude() {
    const st = [0, 1, 2, 3, 4, 5].map((j) => jarStat(j, t, false)), P = SEED[X.p.seed], c6 = cond(5);
    const ok6 = st[5].pct > 0;
    X.result(`${t.toFixed(0)} хоногийн дараа (${P.n}): хяналт <b>${st[0].pct.toFixed(0)}%</b>, хуурай ${st[1].pct.toFixed(0)}%, хүйтэн ${st[2].pct.toFixed(0)}%, агааргүй ${st[3].pct.toFixed(0)}%, харанхуй <b>${st[4].pct.toFixed(0)}%</b> соёолсон. `
      + `Үр соёолоход <b>ус, тохиромжтой дулаан, хүчилтөрөгч (агаар)</b> гурвуулаа зайлшгүй; гэрэл шаардлагагүй — харанхуйд ч соёолно, гэхдээ иш нь урт, нарийн, цайвар шар болно (этиоляци${st[4].shoot > 0 && st[0].shoot > 0 ? `: ишний дундаж урт харанхуйд ${st[4].shoot.toFixed(0)} мм, гэрэлд ${st[0].shoot.toFixed(0)} мм` : ""}). `
      + `6-р сав (${c6.W ? "чийгтэй" : "хуурай"}, ${c6.T} °C, ${c6.O ? "агаартай" : "агааргүй"}, ${c6.L ? "гэрэлтэй" : "харанхуй"}): ${ok6 ? st[5].pct.toFixed(0) + "% соёолсон" : "соёолсонгүй"}. `
      + `2, 4, 5-р сав хяналтаас (1-р сав) зөвхөн <b>нэг</b> нөхцөлөөр ялгаатай тул үр дүнгийн ялгааг тэр хүчин зүйлтэй холбож болно; хөргөгч дотор харанхуй байдаг тул 3-р савыг 5-р (харанхуй, дулаан) савтай харьцуулна — тэр хоёр зөвхөн температураар ялгаатай. Хяналтгүйгээр шалтгааныг тогтоох боломжгүй. `
      + `Анхаар: хүйтэн ба хуурай савны үр <b>үхээгүй</b> — хүйтэнд ферментийн урвал хэт удааширч соёололт хойшилдог (улаан буудай, вандуй 4 °C-д 2–3 долоо хоногийн дараа л соёолж эхэлнэ), ус, дулаан өгвөл хэвийн соёолно. Харин усанд удаан живсэн үр хүчилтөрөгчгүйгээс ялзарч үхдэг.`);
    X.step(5);
  }
  function advance(dt) {
    const d0 = Math.floor(t + 1e-6); t = Math.min(DMAX, t + dt); dirty = true;
    const d1 = Math.floor(t + 1e-6); if (d1 > d0) { for (let d = hist.length; d <= d1; d++) hist.push([0, 1, 2, 3, 4, 5].map((j) => jarStat(j, d, false))); replot(); X.step(1); }
    if (t >= DMAX) { play = false; X.act("play", { on: false }); }
  }

  return {
    title: "Үр соёололтод шаардлагатай нөхцөл",
    goal: "Ус, дулаан, агаар (хүчилтөрөгч), гэрэл гэсэн нөхцөлүүдийн аль нь үр соёололтод зайлшгүй болохыг хяналтын савтай харьцуулан тогтоох; соёолсон үрийн хувь, үндэс ба ишний уртыг өдөр бүр хэмжиж график байгуулах.",
    kit: ["Шилэн сав 6 (эсвэл Петрийн аяга)", "Хөвөн эсвэл шүүлтүүр цаас", "Үр: буурцаг, улаан буудай, вандуй (сав бүрт 10 ширхэг)", "Буцалгаж хөргөсөн ус, ургамлын тос", "Хөргөгч (+4 °C), термостат", "Харанхуй хайрцаг", "Шугам (мм), ажиглалтын дэвтэр"],
    theory: "<p>Үр соёолох (үр хөврөл идэвхжих) нөхцөл: <b>ус</b> — үр ус шимж хавдаж, фермент идэвхжинэ; <b>тохиромжтой температур</b> — ферментийн урвал явагдах дулаан (соёолж эхлэх доод хэм: улаан буудай, вандуй ≈ 1–2 °C, буурцаг ≈ 8–10 °C; оновчтой 20–30 °C). Хүйтэнд үр үхдэггүй, харин соёололт маш удааширдаг: 4 °C-д улаан буудай, вандуй 2–3 долоо хоногийн дараа л соёолж эхэлнэ, буурцаг огт соёолохгүй; <b>хүчилтөрөгч</b> — үр амьсгалж нөөц бодисоо (цардуул, уураг, тос) задлан энерги авна.</p>"
      + "<p>Ихэнх үрийн соёололтод <b>гэрэл шаардлагагүй</b>; гэхдээ харанхуйд ургасан нахиа <b>этиоляцид</b> орж — урт, нарийн, цайвар шар болдог (хлорофилл үүсэхгүй).</p>"
      + "<p><b>Хяналтын туршилт</b>: бүх нөхцөл тохиромжтой сав. Бусад сав бүр хяналтаас <b>зөвхөн нэг хүчин зүйлээр</b> ялгаатай байх ёстой (хувьсагчийг тусгаарлах). Хөргөгч дотор харанхуй байдаг тул хүйтэн савыг харанхуй (дулаан) савтай харьцуулна. Соёолсон хувь = соёолсон үр / нийт үр × 100%.</p>",
    safety: "Буцалж буй усыг томчуудын хяналттай халаана, түлэгдэхээс болгоомжил. Үрийг амтлахгүй (зарим үрийг химиар боловсруулсан байдаг). Хөгцөрсөн савыг ангид удаан хадгалахгүй.",
    steps: ["Үрийн төрлийг сонгож 6 саванд 10 ширхэг үр байрлуулна (бэлэн)", "Сав бүр хяналтаас ЯМАР нөхцөлөөр ялгаатайг тэмдэглээд (сав дээр хулганаа аваачвал харагдана) хоногийг урагшлуулна", "Өдөр бүр соёолсон үрийг тоолж «Бүртгэх» товчоор хүснэгтэд оруулна", "Саван дээр дарж (эсвэл «Томруулж хэмжих») үндэс, ишний уртыг мм-ээр хэмжинэ", "6-р саванд өөрийн нөхцөлийг тохируулж таамаглалаа шалгана", "7–10 хоногийн дараа график, хүснэгтээр дүгнэлт гаргана"],
    params: [
      { k: "seed", n: "Үрийн төрөл", opts: Object.entries(SEED).map(([k, v]) => [k, v.n]), v: "bean" },
      { k: "chart", n: "График", opts: [["pct", "Соёолсон үрийн хувь"], ["root", "Үндэсний урт"], ["shoot", "Ишний урт"]], v: "pct" },
      { k: "ct", n: "6-р сав: температур", u: "°C", min: 0, max: 40, step: 1, v: 30 },
      { k: "cw", n: "6-р сав: ус (чийгтэй)", bool: true, v: true },
      { k: "ca", n: "6-р сав: агаар (O₂)", bool: true, v: true },
      { k: "cl", n: "6-р сав: гэрэл", bool: true, v: true },
      { k: "fast", n: "Хурдан гүйлгэх", bool: true, v: true },
    ],
    actions: [{ k: "day", n: "+1 хоног", pri: true, icon: "plus" }, { k: "play", n: "Хоногийг гүйлгэх", icon: "play" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "zoom", n: "Томруулж хэмжих", icon: "search" }],
    chart: { x: "Хоног", y: "Соёолсон үр, %", type: "both", xr: [0, DMAX], yr: [0, 100], series: JN.map((n, j) => ({ n: String(j + 1), c: ["#16a34a", "#a16207", "#0284c7", "#7c3aed", "#475569", "#e11d48"][j] })) },
    cols: ["Хоног", "Сав", "Үр", "Соёолсон", "Үндэс, мм", "Иш, мм"],
    view: { pos: [-0.3, 5.9, 13.4], target: [-0.3, 1.0, 0.0] },
    reset() { seed = newSeed(); t = 0; play = false; rec = 0; sel = 0; gen(); setup(); recompute(); X.plotClear(); replot(); X.result(null); ov.show(false); measOpen = false; X.act("play", { on: false }); X.step(0); peek.fill(false); },
    onParam(k) {
      if (k === "seed") { gen(); recompute(); dirty = true; X.result(null); if (measOpen) showMeas(); }
      else if (k === "chart") replot();
      else if (k === "ct" || k === "cw" || k === "ca" || k === "cl") { setup(); recompute(); X.step(4); if (measOpen && sel === 5) showMeas(); }
    },
    onAction(k) {
      if (k === "day") { if (t >= DMAX) { X.note(`Туршилт ${DMAX} хоног үргэлжилсэн — «Эхнээс» дарж дахин эхлүүлнэ`); return; } play = false; X.act("play", { on: false }); advance(Math.floor(t + 1e-6) + 1 - t); if (measOpen) showMeas(); }
      else if (k === "play") { if (t >= DMAX) { X.note("Туршилт дууссан"); return; } play = !play; X.act("play", { on: play }); }
      else if (k === "rec") record();
      else if (k === "zoom") { if (measOpen) sel = (sel + 1) % 6; showMeas(); }
    },
    tick(dt) {
      if (play) { advance(dt * (X.p.fast ? 0.8 : 0.25)); const dd = Math.floor(t * 2); if (measOpen && dd !== lastDay) { lastDay = dd; showMeas(); } }
      for (let j = 0; j < 6; j++) { const tg = peek[j] ? 2.4 : 0; if (Math.abs(lift[j] - tg) > 1e-3) { lift[j] += (tg - lift[j]) * Math.min(1, dt * 6); covers[j].position.y = baseY(j) + lift[j]; } }
      if (dirty) { draw(); dirty = false; }
    },
    read() { const s0 = jarStat(0, t, false), s = jarStat(sel, t, false); return [["Хоног", t.toFixed(1)], ["Хяналт: соёолсон", s0.pct.toFixed(0), "%"], [`${sel + 1}-р сав: соёолсон`, s.pct.toFixed(0), "%"], [`${sel + 1}-р сав: үндэс`, s.root.toFixed(1), "мм"], [`${sel + 1}-р сав: иш`, s.shoot.toFixed(1), "мм"], ["6-р сав", `${X.p.ct} °C`]]; },
    busy: () => play,
    snap: () => ({ seed, t, sel, rec }),
    load(s) { if (!s) return; seed = sInt(s.seed, 1, 2147483647, 0) || seed; t = sNum(s.t, 0, DMAX); sel = sInt(s.sel, 0, 5); rec = sInt(s.rec, 0, 1e6); gen(); setup(); recompute(); dirty = true; },
  };
};

/* ======================= heart — цусны эргэлт, судасны цохилт, артерийн даралт ======================= */
MODES.heart = (X, K) => {
  const T = X.T, CX0 = 4.25, CZ0 = -2.05, RED = "#dc2626", BLUE = "#2563eb";
  const STATE = { rest: ["Тайван (5 мин амарсан)", 0, 0], squat: ["20 удаа суулт хийсний дараа", 42, 12], run: ["2 мин гүйсний дараа", 78, 22] };

  /* ---- цусны эргэлтийн загвар (баруун тал, самбар дээр) ---- */
  const CM = new T.Group(); X.add(CM, CX0, 0, CZ0);
  const board = X.rbox(5.6, 6.9, 0.14, 0.06, "#f8fafc", { r: 0.8 }); board.position.set(0, 0.25, -0.55); CM.add(board);
  [-2.2, 2.2].forEach((x) => { const f = X.box(0.5, 0.25, 1.0, "#334155"); f.position.set(x, 0, -0.55); CM.add(f); });
  const bt = K.tex(640, 120, (c, w, h) => { c.clearRect(0, 0, w, h); txt(c, "Цусны их ба бага эргэлт", w / 2, 34, 34, "#0f172a", "center", 800);
    c.fillStyle = RED; c.fillRect(60, 78, 26, 14); txt(c, "Артерийн цус (O₂ их)", 94, 85, 22, "#334155"); c.fillStyle = BLUE; c.fillRect(350, 78, 26, 14); txt(c, "Венийн цус (O₂ бага)", 384, 85, 22, "#334155"); });
  const bpl = K.plane(4.6, 0.86, bt.tex, { tr: true }); bpl.position.set(0, 6.55, -0.47); CM.add(bpl);
  const own = (c, op) => K.own(c, { op, r: 0.45 });
  // зүрх: 4 хөндий, булчин, таславч, хавхлага
  const CH = { RA: [-0.52, 3.62, 0, 0.42, 0.38, 0.34, BLUE, "Баруун тосгуур"], RV: [-0.36, 2.72, 0, 0.5, 0.58, 0.37, BLUE, "Баруун ховдол"], LA: [0.5, 3.66, -0.04, 0.4, 0.34, 0.32, RED, "Зүүн тосгуур"], LV: [0.42, 2.66, 0, 0.5, 0.68, 0.4, RED, "Зүүн ховдол"] };
  const sph = new T.SphereGeometry(1, 28, 18), chM = {};
  for (const [k, v] of Object.entries(CH)) { const m = K.mesh(sph, own(v[6], 0.62)); m.position.set(v[0], v[1], v[2]); m.scale.set(v[3], v[4], v[5]); m.renderOrder = 1; CM.add(m); chM[k] = m; X.tag(m, v[7]);
    const s = K.sign({ RA: "БТ", RV: "БХ", LA: "ЗТ", LV: "ЗХ" }[k], { w: 0.34, px: 40, bg: "#ffffffcc" }); s.position.set(v[0], v[1], v[2] + v[5] + 0.12); CM.add(s); }
  const musM = own("#f4a6a6", 0.22), shell = K.mesh(sph, musM); shell.position.set(0.03, 3.08, 0); shell.scale.set(1.22, 1.32, 0.56); shell.rotation.z = 0.32; shell.renderOrder = 2; CM.add(shell); X.tag(shell, "Зүрхний булчин (миокард) — 4 хөндийтэй");
  const sept = X.box(0.08, 1.75, 0.5, "#b45353", { r: 0.6 }); sept.position.set(0.03, 2.25, 0); sept.rotation.z = 0.18; CM.add(sept); X.tag(sept, "Таславч — зүүн, баруун талын цусыг холихгүй");
  const valM = X.mat("#fef3c7", { r: 0.5, side: 2 });
  const mkValve = (x, y, z, rz, nm) => { const g = new T.Group(); g.position.set(x, y, z); g.rotation.z = rz; CM.add(g);
    const fl = [-1, 1].map((s) => { const p = new T.Group(); p.position.x = s * 0.17; g.add(p); const b = X.box(0.17, 0.03, 0.3, valM); b.position.set(-s * 0.085, -0.015, -0.15 + 0.15); p.add(b); return { p, s }; });
    X.tag(g, nm); return { g, set(o) { fl.forEach(({ p, s }) => { p.rotation.z = s * (0.1 + o * 1.25); }); } }; };
  const vTri = mkValve(-0.44, 3.2, 0, 0.1, "Гурван хавтаст хавхлага (тосгуур → ховдол)"), vMit = mkValve(0.46, 3.22, 0, -0.1, "Хоёр хавтаст (митраль) хавхлага");
  const vPul = mkValve(-0.12, 3.42, 0.1, 0, "Уушгины артерийн хавхлага (хагас сар)"), vAor = mkValve(0.16, 3.42, 0.22, 0, "Аортын хавхлага (хагас сар)");
  // уушги, эд эрхтэн
  const lungM = K.own("#f9a8d4", { op: 0.45, r: 0.8, flat: true });
  [-1, 1].forEach((s) => { const l = K.mesh(new T.SphereGeometry(1, 14, 10), lungM); l.position.set(s * 1.3, 5.62, -0.05); l.scale.set(0.68, 0.86, 0.32); l.renderOrder = 2; CM.add(l); X.tag(l, "Уушги — хялгасан судсанд цус O₂ авч CO₂ өгнө (бага эргэлт)"); });
  const body = X.rbox(3.6, 0.7, 0.62, 0.2, own("#fecaca", 0.35)); body.position.set(0, 0.62, 0.1); body.renderOrder = 2; CM.add(body); X.tag(body, "Биеийн эд эрхтэн — хялгасан судсанд цус O₂ өгч CO₂ авна (их эргэлт)");
  X.label("Уушги", [CX0 + 2.3, 5.95, CZ0 + 0.2]); X.label("Эд эрхтэн", [CX0, 0.45, CZ0 + 0.6]);

  // эргэлтийн хоёр гогцоо (баруун/зүүн уушгиар): [x, y, z, O₂]
  const lungPath = (s) => [[s * 0.55, 4.62, 0.12, 0], [s * 1.12, 5.05, 0.05, 0], [s * 1.25, 5.3, 0, 0.1], [s * 1.62, 5.7, -0.02, 0.5], [s * 1.38, 6.15, 0, 0.8], [s * 0.98, 5.82, -0.05, 1], [s * 0.82, 5.12, -0.25, 1], [s * 0.45, 4.25, -0.32, 1]];
  const loop = (s) => [[-0.36, 2.72, 0, 0], [-0.14, 3.38, 0.1, 0], [-0.06, 4.12, 0.15, 0], ...lungPath(s), [0.5, 3.66, -0.04, 1], [0.46, 3.2, 0, 1], [0.42, 2.66, 0, 1],
    [0.16, 3.4, 0.24, 1], [0.15, 4.0, 0.36, 1], [0.55, 4.42, 0.38, 1], [1.15, 4.18, 0.32, 1], [1.72, 3.2, 0.26, 1], [1.88, 1.9, 0.2, 1], [1.6, 0.95, 0.12, 1],
    [0.8, 0.8, 0.1, 0.75], [0, 1.02, 0.1, 0.5], [-0.8, 0.8, 0.1, 0.25], [-1.6, 0.95, 0.12, 0], [-1.88, 1.9, 0.2, 0], [-1.72, 3.05, 0.15, 0], [-1.12, 3.8, 0.05, 0], [-0.52, 3.62, 0, 0], [-0.44, 3.2, 0, 0]];
  const NSMP = 420, PATH = [0, 1].map((k) => { const P = loop(k ? 1 : -1); P.push(P[0]); const seg = [], len = [0]; let L0 = 0;
    for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); L0 += d; len.push(L0); }
    const xs = new Float32Array(NSMP * 4); for (let q = 0; q < NSMP; q++) { const sL = q / NSMP * L0; let i = 1; while (i < len.length - 1 && len[i] < sL) i++; const t = (sL - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]);
      for (let c = 0; c < 4; c++) xs[q * 4 + c] = lerp(P[i - 1][c], P[i][c], t); } void seg; return { xs, L: L0 }; });
  // судасны хоолой (тунгалаг)
  const tubeM = { r: own(RED, 0.3), b: own(BLUE, 0.3) };
  const vessel = (pts, c, nm) => { const t = X.tube(pts.map((p) => [p[0], p[1], p[2]]), 0.11, tubeM[c], { seg: 40 }); t.renderOrder = 2; CM.add(t); X.tag(t, nm); };
  vessel([[-0.14, 3.38, 0.1], [-0.06, 4.12, 0.15], [-0.55, 4.62, 0.12], [-1.12, 5.05, 0.05]], "b", "Уушгины артери — венийн цусыг уушги руу");
  vessel([[-0.06, 4.12, 0.15], [0.55, 4.62, 0.12], [1.12, 5.05, 0.05]], "b", "Уушгины артери");
  vessel([[-0.98, 5.82, -0.05], [-0.82, 5.12, -0.25], [-0.45, 4.25, -0.32], [0.3, 3.75, -0.12]], "r", "Уушгины вен — артерийн цусыг зүүн тосгуур руу");
  vessel([[0.98, 5.82, -0.05], [0.82, 5.12, -0.25], [0.45, 4.25, -0.32], [0.5, 3.8, -0.1]], "r", "Уушгины вен");
  vessel([[0.16, 3.4, 0.24], [0.15, 4.0, 0.36], [0.55, 4.42, 0.38], [1.15, 4.18, 0.32], [1.72, 3.2, 0.26], [1.88, 1.9, 0.2], [1.6, 0.95, 0.12]], "r", "Аорт — хамгийн том артери (их эргэлт эхэлнэ)");
  vessel([[-1.6, 0.95, 0.12], [-1.88, 1.9, 0.2], [-1.72, 3.05, 0.15], [-1.12, 3.8, 0.05], [-0.7, 3.66, 0]], "b", "Хөндий вен — венийн цусыг баруун тосгуур руу");
  X.label("Аорт", [CX0 + 1.95, 2.7, CZ0 + 0.3]); X.label("Хөндий вен", [CX0 - 2.0, 2.4, CZ0 + 0.3]);
  // цусны эсүүд (инстанс)
  const NB = 130, cells = new T.InstancedMesh(new T.SphereGeometry(0.06, 8, 6), K.own("#ffffff", { r: 0.4 }), NB); cells.frustumCulled = false; CM.add(cells); X.tag(cells, "Цусны улаан эс (эритроцит)");
  const ph = new Float32Array(NB), lp = new Uint8Array(NB), jit = new Float32Array(NB * 3), CR = X.col(RED), CB = X.col(BLUE), CC = new T.Color(), D = new T.Object3D();
  { const R = rng(11); for (let i = 0; i < NB; i++) { cells.setColorAt(i, CB); ph[i] = R(); lp[i] = i % 2; for (let c = 0; c < 3; c++) jit[i * 3 + c] = (R() - 0.5) * 0.12; } }

  /* ---- гар, манжет, манометр, чагнуур (зүүн тал) ---- */
  const AY = 0.6, AZ = 0.95, skin = "#e3a97a";
  X.add(X.rbox(6.9, 0.12, 1.3, 0.05, "#cbd5e1", { r: 0.8 }), -4.0, 0, AZ);
  const upA = X.add(X.cyl(0.44, 0.48, 2.95, skin, { r: 0.7 }), -7.05, AY, AZ); upA.rotation.z = -Math.PI / 2;
  X.add(X.sphere(0.42, skin, { seg: 20 }), -4.1, AY - 0.04, AZ);
  const foA = X.add(X.cyl(0.27, 0.39, 2.55, skin, { r: 0.7 }), -4.1, AY - 0.08, AZ); foA.rotation.z = -Math.PI / 2;
  const hand = X.add(X.rbox(0.95, 0.2, 0.72, 0.08, skin, { r: 0.7 }), -1.05, 0.13, AZ);
  [-0.24, -0.08, 0.08, 0.24].forEach((dz, i) => { const f = X.add(X.cyl(0.07, 0.08, 0.62 - Math.abs(i - 1.5) * 0.08, skin, { r: 0.7 }), -0.6, 0.24, AZ + dz); f.rotation.z = -Math.PI / 2 + 0.12; });
  const th = X.add(X.cyl(0.08, 0.09, 0.5, skin, { r: 0.7 }), -1.3, 0.25, AZ + 0.4); th.rotation.set(0, -0.7, -Math.PI / 2);
  X.tag(upA, "Мөр — бугалга"); X.tag(foA, "Шуу"); X.tag(hand, "Алга (дээш харсан)");
  const slv = X.add(X.cyl(0.58, 0.6, 1.0, "#1d4ed8", { r: 0.8 }), -7.75, AY, AZ); slv.rotation.z = -Math.PI / 2; X.tag(slv, "Цамцны ханцуй");
  const cufM = K.own("#334155", { r: 0.85 }), cuff = X.add(X.cyl(0.55, 0.57, 1.25, cufM), -6.25, AY, AZ); cuff.rotation.z = -Math.PI / 2; X.tag(cuff, "Манжет — тохойн хотгороос 2–3 см дээш ороосон");
  const strip = X.add(X.box(1.25, 0.03, 0.22, "#94a3b8"), -5.62, AY + 0.57, AZ); X.tag(strip, "Манжетын туузан бэхэлгээ");
  const pulse = X.add(K.mesh(new T.SphereGeometry(0.1, 12, 8), K.basic("#f43f5e", 0.9, true)), -1.78, AY + 0.22, AZ + 0.28); X.tag(pulse, "Бугуйн (шууны) артери — энд судасны цохилт тэмтэрнэ");
  // манометр
  const GX = -5.0, GY = 2.05, GZ = -0.9;
  X.add(X.cyl(0.45, 0.5, 0.1, "#334155"), GX, 0, GZ); X.add(X.cyl(0.04, 0.04, GY - 0.6, "#94a3b8", { m: 0.7 }), GX, 0.1, GZ);
  const gauge = new T.Group(); X.add(gauge, GX, GY, GZ); gauge.rotation.x = -0.18;
  const hous = X.cyl(0.68, 0.68, 0.16, "#cbd5e1", { m: 0.7, r: 0.3 }); hous.rotation.x = Math.PI / 2; hous.position.z = -0.18; gauge.add(hous);
  const face = K.tex(512, 512, (c, w) => { const r = w / 2; c.fillStyle = "#fbfbf7"; c.beginPath(); c.arc(r, r, r, 0, TAU); c.fill(); c.translate(r, r);
    for (let P = 0; P <= 300; P += 2) { const a = (120 + P) * Math.PI / 180, big = P % 10 === 0, l = big ? 34 : P % 2 === 0 ? 16 : 10; c.strokeStyle = "#111827"; c.lineWidth = big ? 3.2 : 1.4; c.beginPath(); c.moveTo(Math.cos(a) * (r - 14), Math.sin(a) * (r - 14)); c.lineTo(Math.cos(a) * (r - 14 - l), Math.sin(a) * (r - 14 - l)); c.stroke();
      if (P % 20 === 0) txt(c, String(P), Math.cos(a) * (r - 80), Math.sin(a) * (r - 80), 30, "#111827", "center", 800); }
    txt(c, "мм МУБ", 0, 70, 28, "#334155", "center", 700); txt(c, "mmHg", 0, 104, 22, "#64748b", "center", 600); c.setTransform(1, 0, 0, 1, 0, 0); });
  const fp = K.plane(1.24, 1.24, face.tex, { lit: true, tr: true }); fp.position.z = 0.005; gauge.add(fp);
  const ndl = new T.Group(); ndl.position.z = 0.03; gauge.add(ndl); const nb = X.box(0.56, 0.025, 0.012, "#b91c1c"); nb.geometry.translate(0.28 - 0.06, 0, 0); nb.position.set(0, -0.0125, 0); ndl.add(nb);
  const hub = X.cyl(0.05, 0.05, 0.03, "#111827"); hub.rotation.x = Math.PI / 2; hub.position.z = 0.04; gauge.add(hub);
  X.tag(gauge, "Анероид манометр — дарж томруулж харах (мм МУБ, 2 мм-ийн хуваарь)", () => { ov.show(true); drawOv(); });
  const glassF = K.mesh(new T.CircleGeometry(0.64, 40), X.glass()); glassF.position.z = 0.07; glassF.renderOrder = 3; gauge.add(glassF);
  // хий шахагч, хоолой, чагнуур, секундомер
  const bulb = X.add(X.sphere(0.26, "#27272a", { seg: 18 }), -3.0, 0.28, 2.45); bulb.scale.set(1.45, 1, 1); X.tag(bulb, "Хий шахагч (резин бөмбөлөг) — «Хий шахах»", () => X.note("«Хий шахах» товчийг дарж байх хугацаандаа манжетыг шахна"));
  const valve = X.add(X.cyl(0.06, 0.06, 0.25, "#9ca3af", { m: 0.8 }), -3.55, 0.28, 2.45); valve.rotation.z = Math.PI / 2; X.tag(valve, "Хавхлагын эрэг — нээж даралтыг аажим буулгана", () => toggleValve());
  X.add(X.tube([[-5.9, AY + 0.5, AZ - 0.3], [-5.8, 1.0, -0.2], [GX, 1.25, GZ + 0.15], [GX, GY - 0.66, GZ]], 0.035, "#475569"));
  X.add(X.tube([[-5.6, AY + 0.45, AZ + 0.45], [-5.0, 0.5, 1.9], [-3.9, 0.2, 2.45], [-3.65, 0.28, 2.45]], 0.035, "#475569"));
  const chest = X.add(X.cyl(0.22, 0.22, 0.08, "#cbd5e1", { m: 0.85, r: 0.25 }), -4.0, AY + 0.36, AZ + 0.1); chest.rotation.x = 0.25;
  const steth = X.tag(chest, "Чагнуурын хүлээн авагч — тохойн хотгорын артери дээр");
  void steth;
  X.add(X.tube([[-4.0, AY + 0.45, AZ + 0.1], [-3.6, 1.6, 0.4], [-3.1, 1.2, -0.6], [-2.75, 0.3, -1.2], [-2.55, 0.06, -1.5]], 0.03, "#334155"));
  X.add(X.tube([[-3.1, 1.2, -0.6], [-2.6, 0.7, -0.8], [-2.2, 0.06, -1.1]], 0.03, "#334155"));
  const sw = X.device({ w: 1.25, h: 0.95, d: 0.4, color: "#fef3c7", screen: { w: 1.0, h: 0.45, y: 0.6, px: 260 }, label: "Секундомер", labelY: 0.2 }); X.add(sw.g, -0.6, 0, -0.9, 0.2); X.tag(sw.g, "Секундомер");
  const lblTuk = X.label("тук!", [-4.0, AY + 1.05, AZ + 0.1], { cls: "big" }); lblTuk.show(false);
  const lblHR = X.label("", [-0.6, 2.35, -0.9], { cls: "big" });

  /* ---- физиологи ---- */
  const S = () => STATE[X.p.st] || STATE.rest;
  const ex = () => Math.exp(-(+X.p.tr) / 1.6) * (X.p.st === "rest" ? 0 : 1);
  const HR = () => clamp(+X.p.hr + S()[1] * ex(), 35, 200);
  const SV = () => clamp(+X.p.sv + S()[2] * ex(), 30, 160);
  const CO = () => HR() * SV() / 1000;
  function bp() {
    const hr = HR(), sv = SV(), r0 = (+X.p.hr * +X.p.sv) / (72 * 70), map0 = 93 * Math.pow(r0, 0.3), map = map0 * Math.pow(CO() / (+X.p.hr * +X.p.sv / 1000), 0.15);
    const pp = sv / 1.6 * (1 + 0.005 * (hr - 72)), dia = map - pp / 3; return { sys: clamp(dia + pp + per.s, 70, 260), dia: clamp(dia + per.d, 40, 150) };
  }
  let per = { s: 0, d: 0 };

  /* ---- төлөв ---- */
  let P = 0, valveOpen = false, pumping = false, phase = 0, beatN = 0, auto = null, count = null, firstS = null, lastS = null, mk = { s: null, d: null }, peakP = 0, tukT = 0, lastBeatT = 0;
  let res = { hrM: null, sysM: null, diaM: null }, data = [], restLine = {}, simT = 0;
  const strip2 = new Float32Array(240); let stripI = 0, stripAcc = 0, stripAcc2 = 0, warned = false, swLast = "";
  const ov = X.overlay({ title: "Манометр ба чагнуур", w: 310, h: 262, hidden: true });
  const gAng = (p) => (120 + clamp(p, 0, 300)) * Math.PI / 180;
  function drawOv() {
    const c = ov.ctx, W = ov.W, H = ov.H; c.fillStyle = "#0f172a"; c.fillRect(0, 0, W, H);
    const cx = 84, cy = 86, r = 74; c.fillStyle = "#fbfbf7"; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill();
    for (let p = 0; p <= 300; p += 2) { const a = gAng(p), big = p % 10 === 0; c.strokeStyle = "#111827"; c.lineWidth = big ? 1.6 : 0.7; c.beginPath(); c.moveTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3)); c.lineTo(cx + Math.cos(a) * (r - (big ? 11 : 6)), cy + Math.sin(a) * (r - (big ? 11 : 6))); c.stroke();
      if (p % 40 === 0) txt(c, String(p), cx + Math.cos(a) * (r - 22), cy + Math.sin(a) * (r - 22), 10, "#111827", "center", 800); }
    txt(c, "мм МУБ", cx, cy + 30, 9, "#475569", "center"); const a = gAng(P); c.strokeStyle = "#b91c1c"; c.lineWidth = 2.2; c.beginPath(); c.moveTo(cx - Math.cos(a) * 10, cy - Math.sin(a) * 10); c.lineTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8)); c.stroke();
    c.fillStyle = "#111827"; c.beginPath(); c.arc(cx, cy, 4, 0, TAU); c.fill();
    const x0 = 176; txt(c, "Чагнуурт сонсогдох", x0, 14, 10.5, "#cbd5e1", "left", 700);
    txt(c, valveOpen ? `хавхлага нээлттэй · ${(+X.p.dr).toFixed(0)} мм/с` : pumping ? "шахаж байна…" : "хавхлага хаалттай", x0, 32, 10, valveOpen ? "#86efac" : "#fcd34d", "left", 600);
    txt(c, P > 3 && radial() === 0 ? "Бугуйн цохилт: алга" : "Бугуйн цохилт: бий", x0, 50, 10, "#e2e8f0", "left", 600);
    if (mk.s != null) txt(c, `Систол: ${mk.s} мм`, x0, 70, 11, "#93c5fd", "left", 800); if (mk.d != null) txt(c, `Диастол: ${mk.d} мм`, x0, 88, 11, "#86efac", "left", 800);
    if (count) txt(c, `Тоолж байна: ${count.n} цохилт · ${Math.max(0, 15 - count.t).toFixed(1)} с`, x0, 108, 10, "#fda4af", "left", 700);
    // Коротковын авиа — сүүлийн 6 с
    const sx = 10, sy = 222, sw2 = W - 20, sh = 28; c.strokeStyle = "#334155"; c.strokeRect(sx, sy - sh, sw2, sh * 2); txt(c, "Коротковын авиа (сүүлийн 6 с)", sx + 4, sy - sh - 8, 9.5, "#94a3b8");
    c.strokeStyle = "#22d3ee"; c.lineWidth = 1.2; c.beginPath();
    for (let k = 0; k < 240; k++) { const v = strip2[(stripI + k) % 240], x = sx + k / 239 * sw2, y = sy - v * sh * 0.95 * Math.sin(k * 2.7); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  }
  const radial = () => (P >= bp().sys ? 0 : P > bp().dia ? 0.5 : 1);
  function toggleValve() { valveOpen = !valveOpen; pumping = false; X.act("valve", { on: valveOpen }); if (valveOpen && peakP > bp().sys + 15) X.step(2); ov.show(true); }
  function beat() {
    beatN++; lastBeatT = simT;
    const b = bp();
    if (count) count.n += radial() > 0 ? 1 : 0;
    if (P > b.dia && P < b.sys) { // Коротковын авиа
      const x = (b.sys - P) / (b.sys - b.dia), I = x < 0.85 ? 0.55 + 0.35 * Math.sin(Math.PI * x) : 0.3;
      strip2[(stripI + 239) % 240] = Math.max(strip2[(stripI + 239) % 240], I); tukT = 0.28; lblTuk.set(I > 0.5 ? "тук!" : "тук"); lblTuk.show(true);
      if (firstS == null) firstS = P; lastS = P;
    }
  }
  const rnd2 = (v) => Math.round(v / 2) * 2;
  function finishBP(s, d, autoMade) {
    const b = bp(), st = S()[0].split(" (")[0];
    X.row([st, X.p.st === "rest" ? "—" : (+X.p.tr).toFixed(1), autoMade ? "Даралт (автомат)" : "Даралт", "—", "—", String(s), String(d)]);
    res.sysM = s; res.diaM = d; data.push({ k: "bp", st: X.p.st, tr: +X.p.tr, s, d }); replot(); X.step(3);
    const err = Math.max(Math.abs(s - b.sys), Math.abs(d - b.dia));
    X.note(err <= 6 ? `✔ ${s}/${d} мм МУБ — зөв хэмжлээ` : `Хэмжилт ${s}/${d}; алдаа их байж магадгүй — даралтыг 2–3 мм/с-ээр аажим буулгаарай`, err > 6);
    conclude(); X.sync();
  }
  function replot() {
    const ex2 = data.filter((d) => d.st !== "rest");
    X.plotSet(0, ex2.filter((d) => d.k === "hr").map((d) => [d.tr, d.hr]).sort((a, b) => a[0] - b[0]));
    X.plotSet(1, ex2.filter((d) => d.k === "bp").map((d) => [d.tr, d.s]).sort((a, b) => a[0] - b[0]));
    X.plotSet(2, ex2.filter((d) => d.k === "bp").map((d) => [d.tr, d.d]).sort((a, b) => a[0] - b[0]));
    const rh = data.filter((d) => d.st === "rest" && d.k === "hr").pop(), rb = data.filter((d) => d.st === "rest" && d.k === "bp").pop(), L2 = [];
    if (rh) L2.push({ y: rh.hr, n: "тайван ЗЦ", c: "#e11d48" }); if (rb) L2.push({ y: rb.s, n: "тайван систол", c: "#2563eb" });
    X.chartCfg({ lines: L2 }); restLine = { rh, rb };
  }
  function conclude() {
    const ex2 = data.filter((d) => d.st !== "rest"); if (ex2.length >= 3) X.step(4);
    const rh = data.filter((d) => d.st === "rest" && d.k === "hr").pop(), rb = data.filter((d) => d.st === "rest" && d.k === "bp").pop();
    const e0 = ex2.filter((d) => d.k === "hr").sort((a, b) => a.tr - b.tr), b0 = ex2.filter((d) => d.k === "bp").sort((a, b) => a.tr - b.tr);
    if (!rh || !(e0.length || b0.length)) return;
    const h0 = e0[0], s0 = b0[0];
    let txt2 = `Тайван үед ЗЦ ${rh.hr} цохилт/мин${rb ? `, даралт ${rb.s}/${rb.d} мм МУБ` : ""}. `;
    if (h0) txt2 += `Дасгалын дараа ${h0.tr} мин-д ЗЦ <b>${h0.hr}</b> (+${Math.round((h0.hr - rh.hr) / rh.hr * 100)}%). `;
    if (s0 && rb) txt2 += `Систол даралт ${rb.s} → <b>${s0.s}</b> мм МУБ болж өссөн, диастол бараг өөрчлөгдөөгүй (${rb.d} → ${s0.d}) — булчинд их цус хэрэгтэй тул зүрх илүү олон, хүчтэй агшиж минутын эзэлхүүн нэмэгддэг, харин судас тэлдэг. `;
    const last = e0[e0.length - 1]; if (last && e0.length >= 2) txt2 += `${last.tr} мин амарсны дараа ЗЦ ${last.hr} болж ${Math.abs(last.hr - rh.hr) <= 8 ? "<b>тайван үеийн хэмжээндээ буцаж ирсэн</b>" : "сэргэж байна"} — хурдан сэргэх нь бие бялдар сайн байгааг илтгэнэ.`;
    X.result(txt2); if (e0.length + b0.length >= 2) X.step(5);
  }

  return {
    title: "Зүрх ба цусны эргэлт: судасны цохилт, артерийн даралт",
    goal: "Зүрхний 4 хөндий, хавхлага, цусны их ба бага эргэлтийг 3D загвараар ажиглах; бугуйн судасны цохилтыг тоолж, манжеттай манометр ба чагнуураар артерийн даралтыг (Коротковын арга) хэмжих; биеийн дасгалын нөлөө ба сэргэлтийг график, хүснэгтээр судлах.",
    kit: ["Зүрх ба цусны эргэлтийн загвар", "Анероид манометр, манжет, хий шахагч (тонометр)", "Чагнуур (стетоскоп)", "Секундомер", "Биеийн тамирын хувцас (суулт, гүйлт хийхэд)"],
    theory: "<p>Зүрх 4 хөндийтэй: <b>баруун тосгуур, баруун ховдол</b> (венийн цус), <b>зүүн тосгуур, зүүн ховдол</b> (артерийн цус). Хавхлагууд цусыг нэг чиглэлд л урсгана. <b>Бага эргэлт</b>: баруун ховдол → уушгины артери → уушги (O₂ авна) → уушгины вен → зүүн тосгуур. <b>Их эргэлт</b>: зүүн ховдол → аорт → эд эрхтэн (O₂ өгнө) → хөндий вен → баруун тосгуур.</p>"
      + "<p><b>Минутын эзэлхүүн</b> = ЗЦ × цохилтын эзэлхүүн (≈ 72 × 70 мл ≈ 5 л/мин). Тайван үеийн зүрхний цохилт (ЗЦ): насанд хүрэгчид 60–90, өсвөр насныхан (12–17 нас) 60–100, бага насны сурагчид (6–11 нас) 70–110 цохилт/мин; байнга дасгал хийдэг хүнд 50–60 байж болно. Бугуйн артери дээр 3 хуруугаар дарж 15 с тоолоод 4-өөр үржүүлнэ.</p>"
      + "<p><b>Артерийн даралт</b> (Коротковын арга): манжетыг судасны цохилт алга болсноос 20–30 мм МУБ илүү шахаад 2–3 мм МУБ/с-ээр буулгана. Эхний «тук» авиа — <b>систол</b> (зүрх агших үеийн даралт), авиа алга болох үе — <b>диастол</b> (суларсан үеийн). Насанд хүрэгчдэд хэвийн ≈ 120/80 (өсвөр насныханд ≈ 110/70, бага насныханд ≈ 100/65), ≥ 140/90 — даралт ихсэлт. Дасгалын үед систол өсөж, диастол бараг өөрчлөгддөггүй.</p>",
    safety: "Манжетыг 200 мм МУБ-аас хэтрүүлж шахахгүй, 1 минутаас удаан шахсан хэвээр байлгахгүй (гар бадайрна). Зүрх, даралтын өвчтэй сурагч хүчтэй дасгал хийхгүй; толгой эргэвэл зогсоож суулгана.",
    steps: ["Тайван сууж амарсны дараа бугуйн судасны цохилтыг 15 с тоолж (×4) бүртгэнэ", "Манжетыг тохойн хотгороос 2–3 см дээш ороож, чагнуурыг тохойн хотгорт тавина (бэлэн)", "Хий шахагчаар манжетыг систолоос 20–30 мм МУБ илүү шахна", "Хавхлагыг нээж 2–3 мм/с-ээр буулгаад эхний «тук» — систол, сүүлийн «тук» — диастол", "Дасгалын (20 суулт, гүйлт) дараа 0, 1, 2, 3, 5 мин-д дахин хэмжинэ", "Графикаас сэргэлтийг үнэлж дүгнэнэ"],
    params: [
      { k: "st", n: "Төлөв", opts: Object.entries(STATE).map(([k, v]) => [k, v[0]]), v: "rest" },
      { k: "tr", n: "Дасгалын дараах хугацаа", u: "мин", min: 0, max: 5, step: 0.5, v: 0 },
      { k: "hr", n: "Тайван үеийн ЗЦ (хүн бүр өөр)", u: "/мин", min: 50, max: 100, step: 1, v: 72 },
      { k: "sv", n: "Цохилтын эзэлхүүн (тайван)", u: "мл", min: 50, max: 110, step: 5, v: 70 },
      { k: "dr", n: "Даралт буулгах хурд", u: "мм/с", min: 2, max: 10, step: 1, v: 3 },
      { k: "fast", n: "Хэмжилтийн үед хурдасгах (×3–5)", bool: true, v: true },
    ],
    actions: [{ k: "cnt", n: "Судасны цохилт тоолох (15 с)", pri: true, icon: "timer" }, { k: "pump", n: "Хий шахах", hold: true, icon: "plus" }, { k: "valve", n: "Хавхлага нээх/хаах", icon: "drop" }, { k: "msys", n: "Систол", icon: "tag" }, { k: "mdia", n: "Диастол", icon: "tag" }, { k: "auto", n: "Даралт хэмжих (автомат)", icon: "zap" }],
    chart: { x: "Дасгалын дараах хугацаа, мин", y: "ЗЦ (/мин), даралт (мм МУБ)", type: "both", xr: [0, 5], series: [{ n: "ЗЦ", c: "#e11d48" }, { n: "Систол", c: "#2563eb" }, { n: "Диастол", c: "#16a34a" }] },
    cols: ["Төлөв", "Хугацаа, мин", "Хэмжилт", "15 с-д", "ЗЦ, /мин", "Систол", "Диастол"],
    view: { pos: [-0.5, 6.6, 13.8], target: [-0.6, 2.6, -0.5] },
    reset() { P = 0; valveOpen = pumping = false; auto = count = null; firstS = lastS = null; mk = { s: null, d: null }; peakP = 0; data = []; res = { hrM: null, sysM: null, diaM: null }; per = { s: X.noise(3), d: X.noise(2) }; strip2.fill(0); X.plotClear(); X.chartCfg({ lines: [] }); X.result(null); X.act("valve", { on: false }); X.step(1); ov.show(false); },
    onParam(k) {
      if (k === "st" || k === "tr") { firstS = lastS = null; mk = { s: null, d: null }; }
      // төлөв/хүн өөрчлөгдвөл өмнөх хэмжилтийн заалт шинэ нөхцөлд хамаарахгүй — дахин хэмжих хүртэл «—»
      if (k === "st" || k === "tr" || k === "hr" || k === "sv") res = { hrM: null, sysM: null, diaM: null };
    },
    onAction(k, down) {
      if (k === "pump") { if (auto) return; pumping = !!down; if (down) { valveOpen = false; X.act("valve", { on: false }); ov.show(true); } X.act("pump", { on: pumping }); }
      else if (k === "valve") { if (auto) return; toggleValve(); }
      else if (k === "msys" || k === "mdia") {
        if (P < 20) { X.note("Эхлээд манжетыг шахаад, хавхлагыг нээж даралтыг буулгана", true); return; }
        const v = rnd2(P); if (k === "msys") { mk.s = v; X.note(`Систол: ${v} мм МУБ гэж тэмдэглэлээ`); } else { mk.d = v; X.note(`Диастол: ${v} мм МУБ`); if (mk.s != null) { finishBP(mk.s, mk.d, false); mk = { s: null, d: null }; } }
      }
      else if (k === "auto") { if (auto) return; const b = bp(); auto = { tgt: rnd2(b.sys + 30), ph: 0 }; firstS = lastS = null; valveOpen = false; ov.show(true); X.note("Автомат: манжетыг шахаж, 3 мм/с-ээр буулгана…"); }
      else if (k === "cnt") { if (count) return; if (P > bp().dia) { X.note("Манжет шахагдсан үед бугуйн цохилт сулардаг — эхлээд даралтыг суллана уу", true); } count = { t: 0, n: 0 }; ov.show(true); }
    },
    tick(dt) {
      const sc = X.p.fast ? (auto ? 5 : count ? 3 : 1) : 1, h = dt * sc; simT += h;
      // манжетын даралт
      if (auto) {
        if (auto.ph === 0) { P += 45 * h; if (P >= auto.tgt) { P = auto.tgt; auto.ph = 1; firstS = lastS = null; } }
        else if (auto.ph === 1) { P -= 3 * h; if (P < bp().dia - 12) { auto.ph = 2; const s = rnd2(firstS ?? bp().sys), d = rnd2(lastS ?? bp().dia); finishBP(s, d, true); } }
        else { P -= 40 * h; if (P <= 0) { P = 0; auto = null; } }
        peakP = Math.max(peakP, P);
      } else {
        if (pumping) { P = Math.min(300, P + 38 * h); peakP = Math.max(peakP, P); if (P > bp().sys + 20) X.step(2); if (P >= 250 && !warned) { warned = true; X.note("Хэт их шахлаа — систолоос 30 мм МУБ илүү шахахад хангалттай", true); } }
        else if (valveOpen) { warned = false; P = Math.max(0, P - (+X.p.dr) * h * (P > 20 ? 1 : 3)); if (P === 0) { valveOpen = false; X.act("valve", { on: false }); peakP = 0; } }
        else if (P > 0) P = Math.max(0, P - 0.15 * h);
      }
      // зүрхний мөчлөг
      const hr = HR(); phase += h * hr / 60; if (phase >= 1) { phase -= 1; beat(); }
      const at = phase < 0.12 ? Math.sin(phase / 0.12 * Math.PI) : 0, vs = phase > 0.15 && phase < 0.48 ? Math.sin((phase - 0.15) / 0.33 * Math.PI) : 0, amp = 0.2 * SV() / 70;
      ["RA", "LA"].forEach((k) => { const v = CH[k], s = 1 - 0.14 * at; chM[k].scale.set(v[3] * s, v[4] * s, v[5] * s); });
      ["RV", "LV"].forEach((k) => { const v = CH[k], s = 1 - clamp(amp, 0, 0.35) * vs; chM[k].scale.set(v[3] * s, v[4] * (1 - 0.6 * (1 - s)), v[5] * s); });
      shell.scale.set(1.22 * (1 - 0.06 * vs), 1.32 * (1 - 0.04 * vs), 0.56);
      const avOpen = vs > 0.05 ? 0 : 1, slOpen = vs > 0.05 ? 1 : 0; vTri.set(avOpen); vMit.set(avOpen); vPul.set(slOpen); vAor.set(slOpen);
      // цусны эсүүд
      const v0 = clamp(CO() / 5, 0.4, 4) / 8, pul = 0.5 + 1.1 * vs + 0.3 * at;
      for (let i = 0; i < NB; i++) { const L0 = PATH[lp[i]]; ph[i] = (ph[i] + h * v0 * pul * (6 / L0.L)) % 1; const q = Math.floor(ph[i] * NSMP) % NSMP, o = q * 4, xs = L0.xs;
        D.position.set(xs[o] + jit[i * 3], xs[o + 1] + jit[i * 3 + 1], xs[o + 2] + jit[i * 3 + 2]); D.updateMatrix(); cells.setMatrixAt(i, D.matrix); CC.copy(CB).lerp(CR, xs[o + 3]); cells.setColorAt(i, CC); }
      cells.instanceMatrix.needsUpdate = true; if (cells.instanceColor) cells.instanceColor.needsUpdate = true;
      // манометр, манжет, бугуйн цохилт
      ndl.rotation.z = -gAng(P); cuff.scale.set(1 + P / 1400, 1, 1 + P / 1400); strip.position.y = AY + 0.57 * (1 + P / 1400);
      const rad = radial(), since = simT - lastBeatT; pulse.scale.setScalar(0.6 + rad * 0.9 * Math.exp(-since * 9)); pulse.material.opacity = 0.25 + 0.7 * rad * Math.exp(-since * 6);
      if (tukT > 0) { tukT -= h; if (tukT <= 0) lblTuk.show(false); }
      stripAcc += h; while (stripAcc > 0.025) { stripAcc -= 0.025; stripI = (stripI + 1) % 240; strip2[(stripI + 239) % 240] = 0; }
      // тоолох
      if (count) { count.t += h; if (count.t >= 15) { const n = count.n, hrM = n * 4; count = null; res.hrM = hrM; X.row([S()[0].split(" (")[0], X.p.st === "rest" ? "—" : (+X.p.tr).toFixed(1), "Судасны цохилт", String(n), String(hrM), "—", "—"]);
        data.push({ k: "hr", st: X.p.st, tr: +X.p.tr, hr: hrM }); replot(); if (X.p.st === "rest") X.step(0); X.note(`15 с-д ${n} цохилт → ${hrM} цохилт/мин`); conclude(); X.sync(); } }
      const swL = count ? [`${count.t.toFixed(1)} с`, `♥ ${count.n}`] : [res.hrM ? `${res.hrM} /мин` : "00.0 с", sc > 1 ? `×${sc} хурдан` : "бэлэн"], swK = swL.join("|"); if (swK !== swLast) { swLast = swK; sw.scr.set(swL); }
      K.setL(lblHR, `${STATE[X.p.st][0].split(" (")[0]}${X.p.st !== "rest" ? ` · ${(+X.p.tr).toFixed(1)} мин` : ""}`);
      if (!ov.el.hidden) { stripAcc2 += dt; if (stripAcc2 > 0.05) { stripAcc2 = 0; drawOv(); } }
    },
    read() { return [["Төлөв", STATE[X.p.st][0].split(" (")[0]], ["Тоолсон ЗЦ", res.hrM ? String(res.hrM) : "—", "/мин"], ["Хэмжсэн даралт", res.sysM ? `${res.sysM}/${res.diaM}` : "—", "мм МУБ"], ["Цохилтын эзэлхүүн", SV().toFixed(0), "мл"], ["Минутын эзэлхүүн", res.hrM ? (res.hrM * SV() / 1000).toFixed(1) : "—", "л/мин"]]; },
    busy: () => !!auto || !!count || pumping || valveOpen,
    snap: () => ({ data, res }),
    load(s) { if (!s) return; // хэмжилт бүрийг төрөл, төлөв, тоон мужаар шалгана (X.result-д ордог)
      data = sArr(s.data, 300).filter((d) => isObj(d) && (d.k === "hr" || d.k === "bp") && typeof d.st === "string" && Object.prototype.hasOwnProperty.call(STATE, d.st))
        .map((d) => d.k === "hr" ? { k: "hr", st: d.st, tr: sNum(d.tr, 0, 5), hr: sInt(d.hr, 0, 400) } : { k: "bp", st: d.st, tr: sNum(d.tr, 0, 5), s: sInt(d.s, 0, 300), d: sInt(d.d, 0, 300) });
      const r = isObj(s.res) ? s.res : {}, rn = (v) => (v == null ? null : sInt(v, 0, 400));
      res = { hrM: rn(r.hrM), sysM: rn(r.sysM), diaM: rn(r.diaM) }; replot(); conclude(); },
  };
};

/* ======================= reflex — рефлексийн нум, урвалын хугацаа (унах шугам) ======================= */
MODES.reflex = (X, K) => {
  const T = X.T, SC = -0.4, skin = "#e3a97a";
  /* ---- нугасны загвар (төвд) ---- */
  X.add(X.cyl(0.6, 0.65, 0.12, "#334155"), SC, 0, 0); X.add(X.cyl(0.06, 0.06, 2.6, "#94a3b8", { m: 0.7 }), SC, 0.1, 0);
  const cord = X.add(X.cyl(0.55, 0.55, 2.0, "#f1f5f9", { r: 0.6 }), SC, 2.7, 0); X.tag(cord, "Нугас — цагаан бодис (мэдрэлийн утас), саарал бодис (мэдрэлийн эсийн бие)");
  const ctex = K.tex(256, 256, (c, w) => { c.fillStyle = "#f8fafc"; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, TAU); c.fill(); c.fillStyle = "#9ca3af";
    c.beginPath(); c.moveTo(128, 120); c.bezierCurveTo(100, 60, 70, 30, 58, 40); c.bezierCurveTo(90, 70, 96, 110, 92, 128); c.bezierCurveTo(70, 150, 60, 200, 84, 206); c.bezierCurveTo(110, 190, 118, 150, 128, 140);
    c.bezierCurveTo(138, 150, 146, 190, 172, 206); c.bezierCurveTo(196, 200, 186, 150, 164, 128); c.bezierCurveTo(160, 110, 166, 70, 198, 40); c.bezierCurveTo(186, 30, 156, 60, 128, 120); c.fill();
    c.fillStyle = "#334155"; c.beginPath(); c.arc(128, 130, 5, 0, TAU); c.fill(); txt(c, "нуруу", 128, 16, 16, "#64748b", "center"); txt(c, "хэвлий", 128, 242, 16, "#64748b", "center"); });
  const top = K.plane(1.1, 1.1, ctex.tex, { lit: true }); top.rotation.x = -Math.PI / 2; X.add(top, SC, 4.705, 0);
  [-1, 1].forEach((s) => { const g = X.add(X.sphere(0.13, "#fde68a", { seg: 12 }), SC + s * 0.66, 4.45, -0.42); g.scale.set(1, 0.7, 1.3); X.tag(g, "Нугасны зангилаа (мэдрэхүйн мэдрэлийн эсийн бие)"); });
  X.label("Нугас", [SC, 5.15, 0]);

  /* ---- хөл (зүүн тал) ---- */
  X.add(X.rbox(1.9, 3.08, 1.4, 0.08, "#a16207", { r: 0.7 }), -4.3, 0, 0);
  const thigh = X.add(X.cyl(0.42, 0.5, 2.6, skin, { r: 0.7 }), -3.4, 3.6, 0); thigh.rotation.z = Math.PI / 2; X.tag(thigh, "Гуя");
  const shorts = X.add(X.cyl(0.56, 0.58, 0.8, "#1e3a8a", { r: 0.8 }), -2.8, 3.6, 0); shorts.rotation.z = Math.PI / 2;
  X.add(X.sphere(0.43, skin, { seg: 20 }), -6.0, 3.6, 0);
  const pat = X.add(X.sphere(0.2, "#f5d0a9", { seg: 14 }), -6.38, 3.62, 0); pat.scale.set(0.55, 1, 1); X.tag(pat, "Өвдөгний тойг");
  const quadM = K.own("#dc2626", { r: 0.5, e: "#ef4444", ei: 0 }), quad = X.add(X.sphere(1, quadM, { seg: 20 }), -4.75, 3.97, 0); quad.scale.set(1.15, 0.2, 0.34); X.tag(quad, "Гуяны дөрвөн толгойт булчин (эффектор) — доторх булчингийн ээрүүл нь рецептор");
  const shank = new T.Group(); X.add(shank, -6.0, 3.6, 0);
  const shk = X.cyl(0.24, 0.38, 2.8, skin, { r: 0.7 }); shk.rotation.z = Math.PI; shank.add(shk);
  const tend = X.cyl(0.07, 0.07, 0.55, "#fef3c7", { r: 0.5 }); tend.position.set(-0.36, -0.15, 0); tend.rotation.z = Math.PI - 0.12; shank.add(tend); X.tag(tend, "Өвдөгний доорх шөрмөс — алхаар энд цохино");
  const foot = X.rbox(1.05, 0.26, 0.42, 0.08, skin, { r: 0.7 }); foot.position.set(-0.35, -3.05, -0.21 + 0.21); shank.add(foot);
  X.tag(shk, "Шилбэ");
  // дүүжин алх (стандарт хүчээр цохих)
  X.add(X.cyl(0.4, 0.45, 0.1, "#334155"), -7.2, 0, 0.0); X.add(X.cyl(0.05, 0.05, 4.7, "#94a3b8", { m: 0.7 }), -7.2, 0.1, 0);
  X.add(X.box(0.95, 0.1, 0.1, "#475569"), -7.2 + 0.47, 4.72, 0);
  const ham = new T.Group(); X.add(ham, -6.95 + 0.6, 4.7, 0.0);
  const harm = X.cyl(0.03, 0.03, 1.38, "#e5e7eb", { m: 0.6 }); harm.rotation.z = Math.PI; ham.add(harm);
  const hhead = X.cyl(0.12, 0.12, 0.42, "#ef4444", { r: 0.6 }); hhead.rotation.x = Math.PI / 2; hhead.position.set(0, -1.42, -0.21); ham.add(hhead); X.tag(ham, "Рефлексийн алх (дүүжин) — «Өдөөх»", () => act("stim"));
  const HP = [-6.35, 4.7], TP = [-6.42, 3.32], BETA = Math.atan2(TP[0] - HP[0], -(TP[1] - HP[1])), A0 = () => BETA - (0.3 + 0.07 * (+X.p.f || 5));

  /* ---- гар ба халуун хавтан (баруун тал) ---- */
  const hot = X.hotplate({ color: "#f8fafc" }); X.add(hot.g, 1.0, 0, 0.9); X.tag(hot.g, "Халуун хавтан (≈ 60 °C) — «Өдөөх»", () => act("stim"));
  X.add(X.rbox(0.9, 0.95, 0.9, 0.06, "#cbd5e1"), 2.75, 0, 0.9);
  X.add(X.rbox(1.3, 2.0, 1.4, 0.1, "#1e3a8a", { r: 0.8 }), 4.35, 0, 0.9);
  const upper = X.add(X.cyl(0.3, 0.36, 1.85, skin, { r: 0.7 }), 4.3, 2.08, 0.9); upper.rotation.z = Math.PI / 2 + 0.55; X.tag(upper, "Бугалга");
  const bicM = K.own("#dc2626", { r: 0.5, e: "#ef4444", ei: 0 }), bic = X.add(X.sphere(1, bicM, { seg: 16 }), 3.45, 1.72, 0.9); bic.scale.set(0.62, 0.15, 0.24); bic.rotation.z = 0.55; X.tag(bic, "Хоёр толгойт булчин (эффектор) — агшихад шуу дээш татагдана");
  const fore = new T.Group(); X.add(fore, 2.75, 1.13, 0.9);
  const fc = X.cyl(0.2, 0.28, 1.45, skin, { r: 0.7 }); fc.rotation.z = Math.PI / 2; fore.add(fc); X.add(X.sphere(0.29, skin), 2.75, 1.13, 0.9);
  const hnd = X.rbox(0.62, 0.16, 0.55, 0.06, skin, { r: 0.7 }); hnd.position.set(-1.7, -0.36, 0); fore.add(hnd); X.tag(fore, "Шуу, алга — хуруунд өвдөлтийн рецептор");
  /* ---- унах шугам (баруун зах) ---- */
  const RX = 6.05, RZ = 0.3, RUL0 = 3.25;
  X.add(X.rbox(1.4, 0.12, 1.1, 0.04, "#334155"), RX, 0, RZ - 0.4); X.add(X.cyl(0.05, 0.05, 6.5, "#94a3b8", { m: 0.7 }), RX - 0.5, 0.1, RZ - 0.75);
  X.add(X.box(0.55, 0.1, 0.1, "#475569"), RX - 0.25, 6.5, RZ - 0.75); X.add(X.box(0.1, 0.1, 0.5, "#475569"), RX, 6.5, RZ - 0.5); const clip = X.add(X.box(0.22, 0.32, 0.2, "#111827", { m: 0.4 }), RX, 6.15, RZ - 0.11); X.tag(clip, "Цахилгаан соронзон хавчаар — шугамыг санамсаргүй мөчид суллана");
  // 50 см шугам (загварын гар, хөлтэй адил жижгэрүүлсэн масштабаар: 50 см = 3 дм); хуваарь 0.5 см, тоо 5 см тутам
  const rtex = K.tex(96, 960, (c, w, h) => { c.fillStyle = "#fde68a"; c.fillRect(0, 0, w, h); c.fillStyle = "#111827"; for (let mm = 0; mm <= 500; mm += 5) { const y = h - 10 - mm * (h - 20) / 500, big = mm % 50 === 0, cm = mm % 10 === 0; c.fillRect(0, y - (big ? 1.5 : 0.8), big ? 40 : cm ? 26 : 14, big ? 3 : 1.6); if (big) txt(c, String(mm / 10), 68, y, 26, "#111827", "center", 800); } });
  const ruler = new T.Group(); X.add(ruler, RX, RUL0, RZ);
  const rb = K.mesh(new T.BoxGeometry(0.32, 3.0, 0.03), [X.mat("#f59e0b"), X.mat("#f59e0b"), X.mat("#f59e0b"), X.mat("#f59e0b"), new T.MeshStandardMaterial({ map: rtex.tex, roughness: 0.6 }), X.mat("#f59e0b")]); rb.position.y = 1.5; ruler.add(rb); X.tag(ruler, "Шугам 50 см (0 нь доод үзүүрт, хуваарь 0.5 см) — загварт жижгэрүүлж үзүүлсэн");
  X.add(X.rbox(1.2, 2.8, 0.9, 0.06, "#cbd5e1"), RX + 1.15, 0, RZ);
  const sArm = X.add(X.cyl(0.22, 0.27, 1.0, skin, { r: 0.7 }), RX + 1.6, 3.05, RZ); sArm.rotation.z = Math.PI / 2;
  const palm = X.add(X.rbox(0.42, 0.44, 0.34, 0.08, skin, { r: 0.7 }), RX + 0.48, 2.86, RZ);
  const thumbG = new T.Group(), indexG = new T.Group(); X.add(thumbG, RX + 0.3, 3.22, RZ + 0.14); X.add(indexG, RX + 0.3, 3.22, RZ - 0.14);
  const tb = X.cyl(0.065, 0.07, 0.42, skin); tb.rotation.z = Math.PI / 2; thumbG.add(tb); const ib = X.cyl(0.06, 0.065, 0.46, skin); ib.rotation.z = Math.PI / 2; indexG.add(ib);
  X.tag(palm, "Сурагчийн гар — эрхий, долоовор хуруу шугамын 0 тэмдгийн хажууд");
  const lblR = X.label("", [RX - 1.15, 5.9, RZ], { cls: "big" }), lblQ = X.label("", [RX - 1.2, 4.9, RZ + 0.6], { cls: "big" }); lblQ.show(false);

  /* ---- мэдрэлийн замууд ---- */
  const mkPath = (pts) => { const n = 200, xs = new Float32Array(n * 3), len = [0]; let L0 = 0; for (let i = 1; i < pts.length; i++) { L0 += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); len.push(L0); }
    for (let q = 0; q < n; q++) { const s = q / (n - 1) * L0; let i = 1; while (i < len.length - 1 && len[i] < s) i++; const t = (s - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]); for (let c = 0; c < 3; c++) xs[q * 3 + c] = lerp(pts[i - 1][c], pts[i][c], t); }
    return { xs, n, pts }; };
  const NV = { sens: "#38bdf8", mot: "#f43f5e", int: "#22c55e", asc: "#a855f7" };
  const nerve = (pts, c, nm) => { const t = X.tube(pts, 0.042, K.own(NV[c], { r: 0.4, e: NV[c], ei: 0.15 }), { seg: 60 }); X.add(t); X.tag(t, nm); return mkPath(pts); };
  const PK = {
    sens: nerve([[-4.75, 4.1, 0.08], [-4.2, 4.42, -0.2], [-3.0, 4.75, -0.5], [-1.5, 4.62, -0.5], [SC - 0.66, 4.47, -0.42], [SC - 0.3, 4.72, -0.22], [SC - 0.18, 4.73, 0.08]], "sens", "Мэдрэхүйн (төв рүү чиглэсэн) мэдрэл — булчингийн ээрүүлээс нугас руу"),
    mot: nerve([[SC - 0.18, 4.73, 0.14], [SC - 0.45, 4.6, 0.45], [-1.4, 4.4, 0.62], [-3.0, 4.32, 0.5], [-4.4, 4.1, 0.28]], "mot", "Хөдөлгөх (төвөөс чиглэсэн) мэдрэл — нугаснаас булчин руу"),
  };
  const PW = {
    sens: nerve([[0.72, 0.92, 0.9], [1.6, 1.2, 0.72], [2.6, 1.42, 0.68], [3.6, 2.15, 0.62], [4.2, 2.6, 0.4], [3.4, 4.4, -0.45], [1.2, 4.7, -0.55], [SC + 0.66, 4.47, -0.42], [SC + 0.3, 4.72, -0.22]], "sens", "Мэдрэхүйн мэдрэл (өвдөлт) — хуруунаас нугас руу"),
    int: nerve([[SC + 0.3, 4.73, -0.22], [SC + 0.22, 4.74, -0.02], [SC + 0.2, 4.73, 0.14]], "int", "Завсрын мэдрэлийн эс (нугасны саарал бодист)"),
    mot: nerve([[SC + 0.2, 4.73, 0.16], [SC + 0.5, 4.55, 0.5], [1.5, 4.2, 0.75], [3.0, 2.9, 0.95], [3.45, 1.9, 0.95]], "mot", "Хөдөлгөх мэдрэл — хоёр толгойт булчин руу"),
    asc: nerve([[SC + 0.1, 4.74, -0.1], [SC + 0.05, 5.6, -0.15], [SC, 6.5, -0.2]], "asc", "Нугасны дээш чиглэсэн зам — тархи руу (өвдөлт мэдрэгдэнэ)"),
  };
  X.label("Тархи руу", [SC, 6.75, -0.2]);
  const glowG = new T.SphereGeometry(0.11, 12, 8), GL = [0, 1, 2, 3].map((k) => { const m = K.mesh(glowG, K.basic("#fef08a", 0.95, true)); m.visible = false; X.add(m); return m; });
  const brk = [0, 1].map(() => { const g = new T.Group(); [-1, 1].forEach((s) => { const b = X.box(0.3, 0.05, 0.05, "#111827"); b.geometry.translate(0, -0.025, 0); b.rotation.z = s * 0.785; g.add(b); }); g.visible = false; X.add(g); return g; });
  const lblImp = X.label("", [0, 0, 0]), lblSlow = X.label("", [-3.8, 6.1, 0], { cls: "big" }), lblPain = X.label("Өвдөлт мэдрэгдлээ!", [SC + 1.6, 6.4, -0.2]); lblImp.show(false); lblPain.show(false);

  /* ---- рефлексийн хугацааны загвар (мс) ---- */
  // өвдөгний: Ia утас ~65 м/с, 0.6 м; моносинапс 0.8 мс; α-мотонейрон ~60 м/с, 0.6 м; булчин идэвхжих ~10 мс
  // татах: Aδ утас ~15 м/с, 1.15 м; 2 синапс (завсрын эс) 1.8 мс; мотонейрон 60 м/с, 0.75 м; булчин ~15 мс; тархи хүрэх 0.45 м /15 м/с + ~120 мс
  const TL = {
    knee: { sens: 600 / 65, syn: 0.8, mot: 600 / 60, mus: 10, nm: "Өвдөгний рефлекс" },
    wd: { sens: 1150 / 15, syn: 1.8, mot: 750 / 60, mus: 15, asc: 450 / 15 + 120, nm: "Татах рефлекс" },
  };
  let rf = null, rec = [], trials = [], rt = null, autoQ = null, qT = 0, nTrial = 0, zoomed = false;
  const kind = () => (X.p.rx === "wd" ? "wd" : "knee");
  function act(k) {
    if (k === "stim") {
      if (rf) { X.note("Өмнөх рефлекс дуусахыг хүлээнэ үү"); return; }
      if (zoomed) { zoomed = false; X.look([0.1, 2.8, 0], 17.5); } // шугамын хэсгээс буцааж бүх загварыг харуулна
      const kd = kind(), F = +X.p.f, L2 = TL[kd], ok = X.p.path;
      const amp = kd === "knee" ? clamp((F - 2) / 6, 0, 1) : clamp((F - 1) / 4, 0, 1);
      rf = { kd, ms: -350, F, amp, cut: ok, peak: 0, lat: L2.sens + L2.syn + (kd === "wd" ? 0.4 : 0) + L2.mot + L2.mus, done: false, pain: kd === "wd" ? L2.sens + L2.asc : null };
      if (kd === "knee") X.step(0); else X.step(1); if (ok !== "ok") X.step(2);
      brk[0].visible = ok === "sens"; brk[1].visible = ok === "mot";
      const P = kd === "knee" ? PK : PW, sp = ok === "sens" ? P.sens : P.mot, q = Math.floor(sp.n * (ok === "sens" ? 0.45 : 0.5)) * 3, bg = brk[ok === "sens" ? 0 : 1];
      if (ok !== "ok") bg.position.set(sp.xs[q], sp.xs[q + 1], sp.xs[q + 2]);
    }
    else if (k === "ready") {
      if (autoQ) return; if (rt && (rt.st === "wait" || rt.st === "fall")) { X.note("Шугам аль хэдийн бэлэн"); return; }
      rt = { st: "wait", at: performance.now() + 1000 + Math.random() * 2000, t0: 0, d: 0, real: true }; ruler.position.y = RUL0; fingers(0); zoomed = true; X.look(RVIEW, 10.5);
      X.note("Шугамыг ажигла — унамагц «Барих!» дар"); X.step(3);
    }
    else if (k === "catch") {
      if (rt && !rt.real) { X.note("Одоо виртуал сурагч барьж байна — дуусахыг хүлээнэ үү"); return; }
      if (!rt || rt.st === "held" || rt.st === "miss") { X.note("Эхлээд «Бэлэн» товч дарна уу", true); return; }
      if (rt.st === "wait") { rt = null; X.note("✘ Эрт дарлаа — шугам унаагүй байсан. Дахин «Бэлэн»", true); return; }
      if (rt.st === "fall") { const t = (performance.now() - rt.t0) / 1000; if (t < 0.1) { rt = null; ruler.position.y = RUL0; X.note("✘ 0.1 с-ээс хурдан — таамаглаж дарсан байна (хүний урвал ийм хурдан байж чадахгүй). Дахин «Бэлэн»", true); return; } catchAt(t); }
    }
    else if (k === "auto5") { if (autoQ || (rt && rt.st !== "held" && rt.st !== "miss")) return; autoQ = { n: 5, ph: 0, w: 0 }; zoomed = true; X.look(RVIEW, 10.5); X.note("Виртуал сурагч 5 удаа барина (сонгосон нөхцөлөөр)"); }
  }
  // RLEN — шугамын урт (см); KS — 1 см-ийн загвар дахь урт (дм); TMAX — шугам бүхэлдээ гараар өнгөрөх хугацаа (с)
  const G9 = 9.81, RLEN = 50, KS = 3.0 / RLEN, TMAX = Math.sqrt(2 * RLEN / 100 / G9), RVIEW = [RX - 0.3, 3.4, RZ];
  function catchAt(t) {
    const d = 0.5 * G9 * t * t * 100; if (d > RLEN) { miss(); return; } // d — см (t — с, g — м/с²)
    rt.st = "held"; rt.d = d; ruler.position.y = RUL0 - d * KS; fingers(1); record(t, d);
  }
  function miss() { rt.st = "miss"; ruler.position.y = 0.14; nTrial++; X.row([`Шугам №${nTrial}`, cond(), `> ${RLEN}`, "—"]); X.note(`Шугам гараас мултарч уналаа — ${RLEN} см-ээс хол (t > ${TMAX.toFixed(2)} с). Дахин оролдоно уу`, true); }
  const cond = () => `${X.p.hand === "non" ? "давамгай бус гар" : "давамгай гар"}${X.p.dis ? ", анхаарал сарнисан" : ""}`;
  const ckey = () => (X.p.dis ? 2 : X.p.hand === "non" ? 1 : 0);
  function record(t, d) {
    nTrial++; const ms = Math.round(t * 1000); trials.push({ k: ckey(), n: nTrial, ms });
    X.row([`Шугам №${nTrial}`, cond(), d.toFixed(1), String(ms)]); replot();
    X.note(`d = ${d.toFixed(1)} см → t = √(2d/g) = ${t.toFixed(3)} с`);
    const ks = new Set(trials.map((q) => q.k)); if (trials.length >= 5 && ks.size >= 2) X.step(4); conclude(); X.sync();
  }
  function replot() {
    for (let k = 0; k < 3; k++) X.plotSet(k, trials.filter((q) => q.k === k).map((q) => [q.n, q.ms]));
    const L2 = []; [0, 1, 2].forEach((k) => { const a = trials.filter((q) => q.k === k); if (a.length >= 2) L2.push({ y: Math.round(mean(a.map((q) => q.ms))), n: `дундаж ${Math.round(mean(a.map((q) => q.ms)))}`, c: ["#2563eb", "#f59e0b", "#e11d48"][k] }); });
    X.chartCfg({ lines: L2 });
  }
  function conclude() {
    if (trials.length < 3) return; const av = [0, 1, 2].map((k) => { const a = trials.filter((q) => q.k === k).map((q) => q.ms); return a.length ? { m: mean(a), s: sdev(a), n: a.length } : null; });
    const kn = rec.find((r) => r.kd === "knee"), parts = [];
    ["давамгай гар", "давамгай бус гар", "анхаарал сарнисан"].forEach((nm, k) => { if (av[k]) parts.push(`${nm}: <b>${Math.round(av[k].m)} ± ${Math.round(av[k].s)} мс</b> (${av[k].n} удаа)`); });
    let s = `Урвалын хугацаа — ${parts.join("; ")}. `;
    if (av[0] && av[2]) s += av[2].m > av[0].m ? `Анхаарал сарнихад ${Math.round(av[2].m - av[0].m)} мс-ээр удааширсан — тархи нэг зэрэг хоёр ажил боловсруулж байгаа тул. ` : "Энэ удаад анхаарал сарнисан үед удаашралт ажиглагдсангүй — оролдлогын тоог нэмж дахин шалгаарай. ";
    if (av[0] && av[1]) s += `Давамгай бус гар ${Math.abs(Math.round(av[1].m - av[0].m))} мс ${av[1].m >= av[0].m ? "удаан" : "хурдан"}. `;
    s += `Ухамсартай урвал (нүд → тархи → гар) ~200 мс, харин нугасны рефлекс ${kn ? "≈ " + Math.round(kn.lat) + " мс" : "~30 мс"} — тархины оролцоогүй тул 5–7 дахин хурдан.`;
    X.result(s); if (trials.length >= 5 && rec.length) X.step(5);
  }
  function fingers(c) { thumbG.rotation.y = -c * 0.3; indexG.rotation.y = c * 0.3; }
  const rnd = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };
  function vrt() { const base = X.p.hand === "non" ? 0.205 : 0.188, extra = X.p.dis ? 0.06 + Math.abs(rnd()) * 0.02 : 0; return clamp(base + extra + rnd() * (X.p.dis ? 0.032 : 0.022), 0.12, 0.4); }
  const QS = () => { const a = 11 + Math.floor(Math.random() * 60), b = 11 + Math.floor(Math.random() * 30); return `${a} + ${b} = ?`; };
  function glow(P, u, k) { const m = GL[k]; if (u < 0 || u > 1) { m.visible = false; return; } const q = Math.min(P.n - 1, Math.floor(u * (P.n - 1))) * 3; m.visible = true; m.position.set(P.xs[q], P.xs[q + 1], P.xs[q + 2]); }

  return {
    title: "Рефлексийн нум ба урвалын хугацаа",
    goal: "Өвдөгний ба татах рефлексийн нумын хэсгүүдийг (рецептор → мэдрэхүйн мэдрэл → нугас → хөдөлгөх мэдрэл → эффектор) мэдрэлийн импульсийн хөдөлгөөнөөр ажиглах; унах шугамаар өөрийн урвалын хугацааг хэмжиж (t = √(2d/g)), гар, анхаарал сарнилтын нөлөөг харьцуулах.",
    kit: ["Хөл, гар, нугасны загвар", "Рефлексийн алх", "Халуун хавтан (загвар)", "50 см шугам, штатив", "Тооцоолуур"],
    theory: "<p><b>Рефлекс</b> — цочролд мэдрэлийн системийн оролцоотой, ухамсаргүй, хурдан хариу үйлдэл. <b>Рефлексийн нум</b>: рецептор → мэдрэхүйн мэдрэл → төв (нугас) → хөдөлгөх мэдрэл → эффектор (булчин). Өвдөгний рефлекс <b>моносинапсын</b> (1 синапс), татах рефлекс — завсрын мэдрэлийн эсээр (2+ синапс). Нумын аль нэг хэсэг тасарвал рефлекс алга болно.</p>"
      + "<p>Импульсийн хурд: бүдүүн миелинт утас 60–120 м/с, өвдөлтийн Aδ утас 5–30 м/с. Хугацаа = зам / хурд: жишээ нь 0.6 м / 60 м/с = 10 мс.</p>"
      + "<p><b>Урвалын хугацаа</b> (унах шугам): шугам чөлөөт уналтаар d зай унана: d = gt²/2 → <b>t = √(2d/g)</b>, g = 9.81 м/с². d-г заавал <b>метрээр</b> орлуулна. Жишээ: d = 18 см = 0.18 м → t = √(2·0.18/9.81) ≈ 0.19 с. Энэ урвал тархиар дамждаг тул рефлексээс хэд дахин удаан.</p>"
      + "<p>Виртуал туршилтад шугам 50 см урт: 0.32 с-ээс удаан барьвал гараас мултарна. Дэлгэц, хулгана (хүрэлт)-ийн саатал 20–60 мс нэмэгддэг тул жинхэнэ шугамаар хэмжсэнээс арай удаан гарч болно — ангидаа жинхэнэ шугамаар давтаж харьцуулаарай.</p>",
    safety: "Рефлексийн алхаар зөвхөн өвдөгний доорх шөрмөсийг зөөлөн цохино — яс, үе рүү цохихгүй. Халуун зүйлд жинхэнээр хүрч туршихгүй (энэ нь загвар). Шугам унахдаа хөл дээр унахгүй байхыг анхаар.",
    steps: ["Алхаар өвдөгний шөрмөсийг цохиж рефлексийн нумын 5 хэсгийг ажиглана", "Татах рефлекс: халуун хавтанд хүрэхэд гар татагдах, өвдөлт хэзээ мэдрэгдэхийг харьцуулна", "Мэдрэлийн замыг тасалж (гэмтэл) рефлекс алга болохыг шалгана", "«Бэлэн» → шугам унамагц «Барих!» — 5-аас доошгүй оролдлого", "Давамгай бус гараар эсвэл анхаарал сарнисан үед дахин хэмжиж харьцуулна", "Дундаж урвалын хугацааг рефлексийн хугацаатай харьцуулж дүгнэнэ"],
    params: [
      { k: "rx", n: "Рефлекс", opts: [["knee", "Өвдөгний (сунгах) рефлекс"], ["wd", "Татах (хамгаалах) рефлекс"]], v: "knee" },
      { k: "f", n: "Өдөөлтийн хүч", min: 1, max: 10, step: 1, v: 6 },
      { k: "path", n: "Мэдрэлийн зам", opts: [["ok", "Хэвийн"], ["sens", "Мэдрэхүйн мэдрэл гэмтсэн"], ["mot", "Хөдөлгөх мэдрэл гэмтсэн"]], v: "ok" },
      { k: "hand", n: "Шугам барих гар", opts: [["dom", "Давамгай (бичдэг) гар"], ["non", "Давамгай бус гар"]], v: "dom" },
      { k: "dis", n: "Анхаарал сарниулах (толгойгоор бодох)", bool: true, v: false },
    ],
    actions: [{ k: "stim", n: "Өдөөх (алх / халуун)", pri: true, icon: "zap" }, { k: "ready", n: "Бэлэн — шугам тавих", icon: "timer" }, { k: "catch", n: "Барих!", pri: true, hold: true, icon: "check" }, { k: "auto5", n: "Виртуал сурагч ×5", icon: "users" }],
    chart: { x: "Оролдлогын дугаар", y: "Урвалын хугацаа, мс", type: "scatter", yr: [100, 340], series: [{ n: "Давамгай", c: "#2563eb" }, { n: "Давамгай бус", c: "#f59e0b" }, { n: "Сарнисан", c: "#e11d48" }] },
    cols: ["Туршилт", "Нөхцөл", "d, см", "t, мс"],
    view: { pos: [0.1, 7.2, 16.9], target: [0.1, 2.8, 0] },
    reset() { rf = null; rec = []; trials = []; rt = null; autoQ = null; nTrial = 0; zoomed = false; ruler.position.y = RUL0; fingers(0); GL.forEach((m) => (m.visible = false)); brk.forEach((b) => (b.visible = false)); X.plotClear(); X.chartCfg({ lines: [] }); X.result(null); lblPain.show(false); K.setL(lblSlow, ""); K.setL(lblR, "Шугам 0 см"); quadM.emissiveIntensity = bicM.emissiveIntensity = 0; shank.rotation.z = 0; fore.rotation.z = -0.12; ham.rotation.z = A0(); hot.set(0.8); },
    onParam(k) { if (k === "path") brk.forEach((b) => (b.visible = false)); if (k === "f" && !rf) ham.rotation.z = A0(); },
    // «Барих!» — hold товч: дарах мөчид (pointerdown) шууд бүртгэнэ — click-ийг хүлээвэл хуруу өргөх хугацаа нэмэгдэнэ
    onAction(k, down) { if (k === "catch" && down === false) return; act(k); },
    tick(dt) {
      // рефлекс
      if (rf) {
        const kd = rf.kd, L2 = TL[kd], P = kd === "knee" ? PK : PW;
        const slow = rf.ms < 0 ? 1000 * dt : rf.ms < rf.lat + 5 ? dt * 1000 / (kd === "knee" ? 120 : 40) : dt * 1000 / 4;
        rf.ms += slow; const m = rf.ms;
        K.setL(lblSlow, m < 0 ? "" : m < rf.lat + 5 ? `×${kd === "knee" ? 120 : 40} удаашруулсан · ${m.toFixed(1)} мс` : `×4 удаашруулсан · ${m.toFixed(0)} мс`);
        // өдөөлт
        if (kd === "knee") { const sw = m < 0 ? smooth((m + 350) / 350) : 1 - smooth(clamp(m / 300, 0, 1)); ham.rotation.z = lerp(A0(), BETA - 0.02, sw); }
        else { const dn = m < 0 ? smooth((m + 350) / 350) : 1; if (rf.peak <= 0) fore.rotation.z = -0.12 * (1 - dn); }
        // импульс
        const sEnd = L2.sens, iEnd = sEnd + L2.syn + (kd === "wd" ? 0.4 : 0), mEnd = iEnd + L2.mot, cutS = rf.cut === "sens", cutM = rf.cut === "mot";
        glow(P.sens, m / sEnd, 0); if (cutS && m / sEnd > 0.45) GL[0].visible = false;
        if (kd === "wd") { glow(P.int, cutS ? -1 : (m - sEnd) / (iEnd - sEnd), 1); glow(P.asc, cutS ? -1 : (m - sEnd) / (L2.asc - 120), 3); } else GL[1].visible = GL[3].visible = false;
        glow(P.mot, cutS ? -1 : (m - iEnd) / L2.mot, 2); if (cutM && (m - iEnd) / L2.mot > 0.5) GL[2].visible = false;
        // эффектор
        const act2 = !cutS && !cutM && rf.amp > 0, tm = m - mEnd - L2.mus;
        const resp = act2 && tm > 0 ? rf.amp * (1 - Math.exp(-tm / 45)) * Math.exp(-tm / 260) * 1.25 : 0; rf.peak = Math.max(rf.peak, resp);
        if (kd === "knee") { shank.rotation.z = -resp * 0.95; quadM.emissiveIntensity = act2 && tm > -L2.mus ? clamp(resp * 2, 0, 0.9) : 0; quad.scale.x = 1.15 * (1 - 0.12 * resp); }
        else { fore.rotation.z = resp > 0 ? -resp * 0.9 : fore.rotation.z; bicM.emissiveIntensity = clamp(resp * 2, 0, 0.9); bic.scale.x = 0.62 * (1 - 0.15 * resp);  }
        if (kd === "wd" && !cutS && m > rf.pain) lblPain.show(true);
        lblImp.show(m >= 0 && m < mEnd); if (m >= 0 && m < mEnd) { const g = GL[m < sEnd ? 0 : m < iEnd ? 1 : 2]; if (g.visible) lblImp.pos = [g.position.x, g.position.y + 0.3, g.position.z]; lblImp.set(m < sEnd ? "мэдрэхүйн импульс" : m < iEnd ? "синапс" : "хөдөлгөх импульс"); }
        if (m > mEnd + 700) {
          const ok = act2 && rf.peak > 0.02; rec.push({ kd, lat: rf.lat, ok });
          X.row([L2.nm, `хүч ${rf.F}${rf.cut === "ok" ? "" : rf.cut === "sens" ? ", мэдрэхүйн мэдрэл тасарсан" : ", хөдөлгөх мэдрэл тасарсан"}`, "—", ok ? `≈ ${Math.round(rf.lat)} (рефлекс)` : "хариу үгүй"]);
          X.note(ok ? `${L2.nm}: ≈ ${Math.round(rf.lat)} мс` : rf.cut !== "ok" ? "Рефлексийн нум тасарсан — хариу үйлдэл гарсангүй" : "Өдөөлт сул — босгоос доош", !ok);
          rf = null; GL.forEach((g) => (g.visible = false)); lblImp.show(false); K.setL(lblSlow, ""); lblPain.show(false); quadM.emissiveIntensity = bicM.emissiveIntensity = 0; shank.rotation.z = 0; fore.rotation.z = -0.12; quad.scale.x = 1.15; bic.scale.x = 0.62; conclude(); X.sync();
        }
      }
      // шугам
      if (autoQ && (!rt || rt.st === "held" || rt.st === "miss")) {
        autoQ.w += dt; if (autoQ.w > 0.7) { autoQ.w = 0; if (autoQ.n <= 0) { autoQ = null; } else { autoQ.n--; ruler.position.y = RUL0; fingers(0); rt = { st: "fall", t0: 0, sim: 0, real: false, rtv: vrt() }; } }
      }
      if (rt) {
        const now = performance.now();
        if (rt.st === "wait" && now >= rt.at) { rt.st = "fall"; rt.t0 = now; }
        if (rt.st === "fall") {
          let t; if (rt.real) t = (now - rt.t0) / 1000; else { rt.sim += dt * 0.5; t = rt.sim; if (t >= rt.rtv) { if (rt.rtv > TMAX) { miss(); } else catchAt(rt.rtv); } }
          if (rt.st === "fall") { const d = 0.5 * G9 * t * t * 100; ruler.position.y = RUL0 - Math.min(d, RLEN) * KS; if (d > RLEN) miss(); }
        }
        K.setL(lblR, rt.st === "held" ? `${rt.d.toFixed(1)} см` : rt.st === "fall" ? "унаж байна!" : rt.st === "wait" ? "бэлэн…" : rt.st === "miss" ? "унасан" : "");
        if (X.p.dis && rt.real && (rt.st === "wait" || rt.st === "fall")) { qT -= dt; if (qT <= 0) { qT = 1.4; lblQ.set(QS()); } lblQ.show(true); } else lblQ.show(false);
      } else { lblQ.show(false); K.setL(lblR, "Шугам 0 см"); }
    },
    read() { const a = trials.map((q) => q.ms), kn = rec.filter((r) => r.ok).pop();
      return [["Оролдлого", String(trials.length)], ["Сүүлийн t", trials.length ? String(trials[trials.length - 1].ms) : "—", "мс"], ["Дундаж t", a.length ? String(Math.round(mean(a))) : "—", "мс"], ["Рефлексийн хугацаа", kn ? String(Math.round(kn.lat)) : "—", "мс"], ["Өдөөлт", X.p.rx === "wd" ? "халуун" : "алх"]]; },
    busy: () => !!rf || !!autoQ || (!!rt && (rt.st === "wait" || rt.st === "fall")),
    snap: () => ({ trials, rec, nTrial }),
    load(s) { if (!s) return; // оролдлого бүрийг тоон мужаар шалгана (X.result, график руу ордог)
      trials = sArr(s.trials, 500).filter(isObj).map((q) => ({ k: sInt(q.k, 0, 2), n: sInt(q.n, 0, 1e6), ms: sInt(q.ms, 0, 5000) }));
      rec = sArr(s.rec, 200).filter((r) => isObj(r) && (r.kd === "knee" || r.kd === "wd")).map((r) => ({ kd: r.kd, lat: sNum(r.lat, 0, 1000), ok: r.ok === true }));
      nTrial = sInt(s.nTrial, 0, 1e6); replot(); conclude(); },
  };
};

/* ======================= food — тал хээрийн идэш тэжээлийн сүлжээ, энергийн пирамид, популяцын динамик ======================= */
MODES.food = (X, K) => {
  const T = X.T, BZ = -2.75, DXC = -2.4, DZC = 0.75;
  // 0 өвс, 1 царцаа, 2 туулай, 3 зурам, 4 тарвага, 5 үнэг, 6 чоно, 7 бүргэд, 8 задлагч, 9 мал (гадны ачаалал)
  const SPC = [
    { n: "Өвс", acc: "өвсийг", c: "#65a30d", bx: -3.0, by: 1.15, lv: 1, m: 0, u: "т/км²", k: 1e-3, d: 1 },
    { n: "Царцаа", acc: "царцааг", c: "#84cc16", bx: -6.2, by: 2.55, lv: 2, m: 3e-4, u: "/м²", k: 1 / 3e-4 / 1e6, d: 1 },
    { n: "Туулай", acc: "туулайг", c: "#a8a29e", bx: -4.6, by: 2.55, lv: 2, m: 2, u: "/км²", k: 1 / 2, d: 1 },
    { n: "Зурам", acc: "зурмыг", c: "#ca8a04", bx: -3.0, by: 2.55, lv: 2, m: 0.3, u: "/км²", k: 1 / 0.3, d: 0 },
    { n: "Тарвага", acc: "тарвагыг", c: "#92400e", bx: -1.4, by: 2.55, lv: 2, m: 5, u: "/км²", k: 1 / 5, d: 1 },
    { n: "Үнэг", acc: "үнэгийг", c: "#ea580c", bx: -5.0, by: 3.95, lv: 3, m: 2.5, u: "/100 км²", k: 100 / 2.5, d: 0 },
    { n: "Чоно", acc: "чоныг", c: "#475569", bx: -1.6, by: 4.35, lv: 3, m: 40, u: "/100 км²", k: 100 / 40, d: 1 },
    { n: "Бүргэд", acc: "бүргэдийг", c: "#78350f", bx: -3.6, by: 5.2, lv: 4, m: 4, u: "/100 км²", k: 100 / 4, d: 1 },
    { n: "Задлагч", acc: "задлагчийг", c: "#a16207", bx: 1.35, by: 1.15, lv: 0 },
    { n: "Мал", acc: "малыг", c: "#e2e8f0", bx: 0.3, by: 2.55, lv: 2 },
  ];
  const LINKS = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 9], [1, 3], [1, 5], [2, 5], [2, 6], [2, 7], [3, 5], [3, 7], [4, 5], [4, 6], [4, 7], [5, 7], [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8], [6, 8], [7, 8], [9, 8]];
  const NL = LINKS.length;
  /* ---- популяцын загвар (биомасс, кг/км²; тэнцвэрт утга BS) ---- */
  const BS = [60000, 600, 10, 60, 100, 2, 0.6, 0.04], N = 8, D0 = 30000;
  const FLOW = [[0, 1, 22000], [0, 2, 220], [0, 3, 900], [0, 4, 800], [1, 3, 400], [1, 5, 60], [2, 5, 6], [3, 5, 25], [4, 5, 10], [2, 6, 4], [4, 6, 14], [2, 7, 0.15], [3, 7, 0.45], [4, 7, 0.25], [5, 7, 0.05]];
  const EFF = [0, 0.15, 0.1, 0.1, 0.1, 0.03, 0.03, 0.03], GP = { r: 2.5, K: 150000, sen: 0.6, gmax: 43400, gh: 40000 };
  const A = new Float64Array(N * N), H = new Float64Array(N), MM = new Float64Array(N), QQ = new Float64Array(N);
  { const sumIn = new Float64Array(N), pred = new Float64Array(N); for (const [i, j, c] of FLOW) { A[i * N + j] = 2 * c / (BS[i] * BS[j]); sumIn[j] += c; pred[i] += c; }
    for (let j = 1; j < N; j++) { let s = 0; for (let i = 0; i < N; i++) s += A[i * N + j] * BS[i]; H[j] = s > 0 ? 1 / s : 0; const R = EFF[j] * sumIn[j] - pred[j]; MM[j] = 0.5 * R / BS[j]; QQ[j] = 0.5 * R / (BS[j] * BS[j]); } }
  const B = new Float64Array(N), C = new Float64Array(N * N), FL = new Float64Array(N * N), rem = new Uint8Array(N);
  let Dt = D0, year = 0, drought = 0, npp = 0, grazeF = 0;
  function step(dt) {
    const rf = clamp((+X.p.rain) * (drought > 0 ? 0.5 : 1) / 250, 0.2, 1.6), L = +X.p.graze;
    for (let j = 1; j < N; j++) { let den = 1; for (let i = 0; i < N; i++) den += A[i * N + j] * H[j] * B[i]; for (let i = 0; i < N; i++) C[i * N + j] = A[i * N + j] * B[i] * B[j] / den; }
    let eatenG = 0; for (let j = 1; j < N; j++) eatenG += C[j];
    const graze = L * GP.gmax * B[0] * B[0] / (B[0] * B[0] + GP.gh * GP.gh), Kc = GP.K * Math.min(1.5, Math.max(0.15, rf)) * (0.8 + 0.2 * Math.min(1.5, Dt / D0));
    const prod = GP.r * Math.min(1.3, rf) * B[0] * (1 - B[0] / Kc);
    npp = lerp(npp, Math.max(0, prod), 0.05); grazeF = lerp(grazeF, graze, 0.05);
    let detIn = GP.sen * B[0];
    const g0 = Math.max(0, B[0] + dt * (prod - eatenG - graze - GP.sen * B[0]));
    for (let j = 1; j < N; j++) {
      if (rem[j] && B[j] <= 0) { B[j] = 0; continue; }
      let gain = 0, loss = 0; for (let i = 0; i < N; i++) { gain += C[i * N + j]; loss += C[j * N + i]; }
      const die = MM[j] * B[j] + QQ[j] * B[j] * B[j], pc = B[j] > 0 ? (EFF[j] * gain - die - loss) / B[j] : 0;
      B[j] = B[j] * Math.exp(clamp(dt * pc, -5, 5)) + (rem[j] ? 0 : dt * 0.002 * BS[j]);
      if (rem[j] && B[j] < BS[j] * 1e-3) B[j] = 0;
      detIn += die + 0.3 * (1 - EFF[j]) * gain;
    }
    B[0] = g0; Dt = Math.max(0, Dt + dt * (detIn - 1.5 * Dt));
    for (let q = 0; q < N * N; q++) FL[q] = lerp(FL[q], C[q], 0.05);
  }
  function year1() { for (let k = 0; k < 50; k++) step(0.02); year++; if (drought > 0) drought--; hist.push(Array.from(B).concat([Dt])); if (hist.length > 201) hist.shift(); }

  /* ---- 3D: самбар, зангилаа, сум ---- */
  const board = X.add(X.rbox(9.6, 5.7, 0.12, 0.06, "#f8fafc", { r: 0.8 }), -2.4, 0.3, BZ - 0.1); X.tag(board, "Идэш тэжээлийн сүлжээний самбар");
  [-6.6, 1.8].forEach((x) => X.add(X.box(0.5, 0.3, 0.9, "#334155"), x, 0, BZ - 0.1));
  const bt = K.tex(1024, 600, (c, w, h) => { c.clearRect(0, 0, w, h); txt(c, "Идэш тэжээлийн сүлжээ — Монголын тал хээр", w / 2, 34, 34, "#0f172a", "center", 800);
    [["III эрэмбийн хэрэглэгч", 5.2], ["II эрэмбийн хэрэглэгч", 4.52], ["I эрэмбийн хэрэглэгч", 3.2], ["Продуцент", 1.15]].forEach(([s, y]) => txt(c, s, 14, (5.7 + 0.3 - y) / 5.7 * h + 4, 19, "#64748b", "left", 700)); });
  const bp = K.plane(9.4, 5.5, bt.tex, { tr: true }); X.add(bp, -2.4, 3.15, BZ - 0.03);
  const nodeG = new T.CylinderGeometry(0.4, 0.4, 0.08, 32); nodeG.rotateX(Math.PI / 2);
  const selM = K.basic("#f59e0b", 0.95), ringG = new T.TorusGeometry(0.47, 0.04, 8, 36), ring = X.add(K.mesh(ringG, selM)); ring.visible = false;
  const NODE = SPC.map((s, i) => {
    const m = X.add(K.mesh(nodeG, X.mat(s.c, { r: 0.5 })), s.bx, s.by, BZ + 0.05); const tl = K.tex(256, 72, (c, w, h) => { c.clearRect(0, 0, w, h); rrect(c, 4, 4, w - 8, h - 8, 16); c.fillStyle = "#ffffffee"; c.fill(); txt(c, s.n, w / 2, h / 2 + 1, 34, "#0f172a", "center", 800); });
    const lp = K.plane(1.12, 0.315, tl.tex, { tr: true }); X.add(lp, s.bx, s.by - 0.02, BZ + 0.2); X.tag(m, `${s.n} — дарж сонгох (эхлээд хоол, дараа нь идэгч)`, () => pickNode(i)); X.tag(lp, s.n, () => pickNode(i));
    return m; });
  const arrM = { 2: K.own("#16a34a", { r: 0.5 }), 3: K.own("#ea580c", { r: 0.5 }), 4: K.own("#7f1d1d", { r: 0.5 }), 0: K.own("#a16207", { r: 0.6 }), 9: K.own("#64748b", { r: 0.6 }) };
  const ARR = LINKS.map(([a, b]) => {
    const A1 = SPC[a], B1 = SPC[b], dx = B1.bx - A1.bx, dy = B1.by - A1.by, L1 = Math.hypot(dx, dy), ux = dx / L1, uy = dy / L1, z = BZ + 0.16 + (b === 8 ? 0.03 : 0);
    const ar = K.arrow(arrM[b === 8 ? 0 : b === 9 ? 9 : SPC[b].lv], 0.035); X.add(ar.g); ar.from = [A1.bx + ux * 0.44, A1.by + uy * 0.44, z]; ar.to = [B1.bx - ux * 0.46, B1.by - uy * 0.46, z]; ar.set(ar.from, ar.to, b === 8 ? 0.018 : 0.035); ar.g.visible = false;
    X.tag(ar.g, `${A1.n} → ${B1.n}${b === 8 ? " (үхсэн үлдэгдэл, ялгадас задлагчид)" : ""}`); return ar; });
  /* ---- 3D: диорама ---- */
  X.add(X.rbox(9.2, 0.3, 4.6, 0.1, "#7c5a3a", { r: 0.9 }), DXC, 0, DZC);
  const gtex = K.tex(512, 256, (c, w, h) => { const R = rng(5); c.fillStyle = "#a3b65a"; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = ["#93a84a", "#b5c26a", "#8a9a45", "#c2b26a", "#7f9a3e"][i % 5]; c.fillRect(R() * w, R() * h, 2 + R() * 4, 1 + R() * 3); } });
  const gm = new T.MeshStandardMaterial({ map: gtex.tex, roughness: 0.95 }), gplane = X.add(K.mesh(new T.PlaneGeometry(9.0, 4.4), gm), DXC, 0.305, DZC); gplane.rotation.x = -Math.PI / 2; X.tag(gplane, "Тал хээрийн бэлчээр");
  const NG = 150, tufts = new T.InstancedMesh(new T.ConeGeometry(0.06, 0.3, 5), K.own("#ffffff", { r: 0.9, flat: true }), NG); tufts.frustumCulled = false; X.add(tufts);
  const TUF = []; { const R = rng(9); for (let i = 0; i < NG; i++) TUF.push([DXC + (R() - 0.5) * 8.6, DZC + (R() - 0.5) * 4.1, 0.6 + R() * 0.8, R()]); }
  X.tag(tufts, "Өвс (продуцент) — нарны энергийг фотосинтезээр шингээнэ");
  const own = (c, o) => K.own(c, o || { r: 0.7, flat: true }), sphG = new T.SphereGeometry(1, 10, 8), coneG = new T.ConeGeometry(1, 1, 8), cylG = new T.CylinderGeometry(1, 1, 1, 6), boxG = new T.BoxGeometry(1, 1, 1);
  const part = (g, geo, m, p, s, r) => { const me = K.mesh(geo, m); me.position.set(...p); me.scale.set(...s); if (r) me.rotation.set(...r); g.add(me); return me; };
  const MT = { hop: own("#65a30d"), hare: own("#b8a48a"), white: own("#f8fafc"), sus: own("#c8a165"), mar: own("#8b5e34"), fox: own("#ea7a1f"), wolf: own("#6b7280"), dark: own("#1f2937"), eag: own("#5b3a1e"), eagH: own("#c08a3e"), yel: own("#facc15"), cap: own("#b45309"), stalk: own("#f5f5f4"), sheep: own("#f1f5f9"), soil: own("#6b4f33") };
  const BUILD = {
    1: () => { const g = new T.Group(); part(g, sphG, MT.hop, [0, 0.05, 0], [0.11, 0.04, 0.04]); part(g, boxG, MT.hop, [-0.04, 0.04, 0], [0.12, 0.012, 0.11], [0, 0, 0.5]); return g; },
    2: () => { const g = new T.Group(); part(g, sphG, MT.hare, [0, 0.15, 0], [0.2, 0.14, 0.12]); part(g, sphG, MT.hare, [0.17, 0.26, 0], [0.08, 0.08, 0.075]); part(g, sphG, MT.hare, [0.14, 0.4, 0.03], [0.025, 0.11, 0.035]); part(g, sphG, MT.hare, [0.14, 0.4, -0.03], [0.025, 0.11, 0.035]); part(g, sphG, MT.white, [-0.2, 0.17, 0], [0.04, 0.04, 0.04]); return g; },
    3: () => { const g = new T.Group(); part(g, sphG, MT.sus, [0, 0.15, 0], [0.07, 0.15, 0.07]); part(g, sphG, MT.sus, [0.01, 0.33, 0], [0.06, 0.055, 0.055]); part(g, sphG, MT.dark, [0.06, 0.34, 0], [0.012, 0.012, 0.03]); return g; },
    4: () => { const g = new T.Group(); part(g, sphG, MT.soil, [-0.1, 0, 0], [0.32, 0.12, 0.28]); part(g, sphG, MT.mar, [0, 0.18, 0], [0.22, 0.15, 0.15]); part(g, sphG, MT.mar, [0.2, 0.24, 0], [0.09, 0.085, 0.085]); return g; },
    5: () => { const g = new T.Group(); part(g, sphG, MT.fox, [0, 0.22, 0], [0.24, 0.1, 0.09]); part(g, sphG, MT.fox, [0.27, 0.3, 0], [0.08, 0.07, 0.07]); part(g, coneG, MT.fox, [0.37, 0.28, 0], [0.04, 0.12, 0.04], [0, 0, -Math.PI / 2]); part(g, coneG, MT.dark, [0.26, 0.4, 0], [0.035, 0.09, 0.08]);
      part(g, sphG, MT.fox, [-0.32, 0.2, 0], [0.17, 0.055, 0.055], [0, 0, 0.35]); part(g, boxG, MT.dark, [0.12, 0.07, 0], [0.04, 0.15, 0.14]); part(g, boxG, MT.dark, [-0.14, 0.07, 0], [0.04, 0.15, 0.14]); return g; },
    6: () => { const g = new T.Group(); part(g, sphG, MT.wolf, [0, 0.33, 0], [0.34, 0.14, 0.13]); part(g, sphG, MT.wolf, [0.37, 0.43, 0], [0.11, 0.1, 0.09]); part(g, coneG, MT.wolf, [0.5, 0.4, 0], [0.05, 0.14, 0.05], [0, 0, -Math.PI / 2]); part(g, coneG, MT.dark, [0.35, 0.56, 0], [0.045, 0.1, 0.1]);
      part(g, sphG, MT.wolf, [-0.42, 0.3, 0], [0.18, 0.05, 0.05], [0, 0, 0.6]); part(g, boxG, MT.wolf, [0.18, 0.11, 0], [0.06, 0.22, 0.18]); part(g, boxG, MT.wolf, [-0.2, 0.11, 0], [0.06, 0.22, 0.18]); return g; },
    7: () => { const g = new T.Group(); part(g, sphG, MT.eag, [0, 0.2, 0], [0.12, 0.2, 0.12], [0, 0, -0.25]); part(g, sphG, MT.eagH, [0.06, 0.42, 0], [0.07, 0.065, 0.065]); part(g, coneG, MT.yel, [0.13, 0.42, 0], [0.025, 0.06, 0.025], [0, 0, -Math.PI / 2]); return g; },
    8: () => { const g = new T.Group(); part(g, cylG, MT.stalk, [0, 0.06, 0], [0.025, 0.12, 0.025]); part(g, sphG, MT.cap, [0, 0.12, 0], [0.08, 0.045, 0.08]); return g; },
    9: () => { const g = new T.Group(); part(g, sphG, MT.sheep, [0, 0.2, 0], [0.22, 0.15, 0.14]); part(g, sphG, MT.dark, [0.22, 0.25, 0], [0.07, 0.07, 0.06]); part(g, boxG, MT.dark, [0.1, 0.06, 0], [0.04, 0.12, 0.14]); part(g, boxG, MT.dark, [-0.12, 0.06, 0], [0.04, 0.12, 0.14]); return g; },
  };
  const MAXV = { 1: 10, 2: 5, 3: 6, 4: 4, 5: 3, 6: 3, 7: 1, 8: 5, 9: 6 }, BASEV = { 1: 5, 2: 3, 3: 4, 4: 3, 5: 2, 6: 2, 7: 1, 8: 3, 9: 2 };
  const AN = {}; { const R = rng(21); const used = [];
    const spot = (xr, zr) => { let best = null; for (let k = 0; k < 40; k++) { const p = [DXC + (R() - 0.5) * xr, DZC + (R() - 0.5) * zr], d = used.reduce((m, q) => Math.min(m, Math.hypot(q[0] - p[0], q[1] - p[1])), 9); if (!best || d > best.d) best = { p, d }; if (d > 0.75) break; } used.push(best.p); return best.p; };
    for (const k of [6, 5, 4, 2, 3, 9, 8, 1]) { AN[k] = []; for (let i = 0; i < MAXV[k]; i++) { const g = BUILD[k](), p = k === 9 ? [DXC + 2.6 + (R() - 0.5) * 1.6, DZC - 1.2 + R() * 1.4] : spot(8.0, 3.8); X.add(g, p[0], 0.3, p[1], R() * TAU); g.visible = false; X.tag(g, SPC[k].n); AN[k].push({ g, ph: R() * TAU, x: p[0], z: p[1] }); } } }
  // бүргэд: хадан дээр суусан + нисэж буй
  const rock = X.add(K.mesh(new T.DodecahedronGeometry(0.45, 0), own("#8d8a82")), DXC - 3.6, 0.45, DZC - 1.4); rock.scale.y = 0.8; X.tag(rock, "Хад");
  const eP = BUILD[7](); X.add(eP, DXC - 3.6, 0.78, DZC - 1.4, 0.4); X.tag(eP, "Бүргэд (дээд махчин)");
  const eF = new T.Group(); part(eF, sphG, MT.eag, [0, 0, 0], [0.18, 0.07, 0.08]); part(eF, sphG, MT.eagH, [0.2, 0.02, 0], [0.06, 0.05, 0.05]); const wing = part(eF, boxG, MT.eag, [0, 0.01, 0], [0.18, 0.015, 0.95]); void wing; X.add(eF, DXC, 1.55, DZC); X.tag(eF, "Бүргэд — агнуурын нислэг");
  const ger = new T.Group(); X.add(ger, DXC + 3.6, 0.3, DZC - 1.6); ger.add(X.cyl(0.42, 0.42, 0.3, "#f8fafc")); const roof = K.mesh(coneG, X.mat("#f1f5f9")); roof.position.y = 0.42; roof.scale.set(0.46, 0.24, 0.46); ger.add(roof); const door = X.box(0.14, 0.2, 0.03, "#c2410c"); door.position.set(0, 0, 0.42); ger.add(door); X.tag(ger, "Малчны гэр");
  const log = X.add(X.cyl(0.08, 0.09, 0.9, "#6b4423", { r: 0.95 }), DXC + 1.2, 0.38, DZC + 1.6); log.rotation.z = Math.PI / 2; X.tag(log, "Үхсэн мод, сэг — задлагч (мөөг, бактери) органик бодисыг эрдэс болгоно");
  /* ---- энергийн пирамид ---- */
  const PX = 5.4, PZ = 0.4, tiers = [], tierTex = [];
  const TCOL = ["#65a30d", "#facc15", "#f97316", "#b91c1c"], TN = ["Продуцент (өвс)", "I эрэмбийн хэрэглэгч", "II эрэмбийн хэрэглэгч", "III эрэмбийн хэрэглэгч"];
  for (let k = 0; k < 4; k++) { const w = 3.6 - k * 0.85, t = X.add(X.box(w, 0.6, w * 0.6, X.mat(TCOL[k], { r: 0.6 })), PX, k * 0.6, PZ); tiers.push(t); X.tag(t, `${TN[k]} — дээд шат руу ≈ 10% энерги шилжинэ`, () => X.step(1));
    const tx = K.tex(512, 80, () => {}); tierTex.push(tx); const lp = K.plane(2.4, 0.375, tx.tex, { tr: true }); X.add(lp, PX, k * 0.6 + 0.3, PZ + w * 0.3 + 0.012); }
  X.label("Энергийн пирамид (10%-ийн дүрмээр)", [PX, 2.95, PZ]);
  const meter = X.add(X.box(0.32, 2.2, 0.32, X.glass()), PX - 2.35, 0, PZ + 2.0); meter.renderOrder = 2; const fillM = K.own("#16a34a", { r: 0.4, e: "#16a34a", ei: 0.25 }), fill = X.add(X.box(0.26, 1, 0.26, fillM), PX - 2.35, 0.02, PZ + 2.0);
  X.tag(meter, "Экосистемийн тэнцвэрийн үзүүлэлт (0–100)"); const lblBal = X.label("", [PX - 2.35, 2.55, PZ + 2.0]);
  const lblYear = X.label("", [DXC, 6.35, BZ], { cls: "big" });

  /* ---- төлөв ---- */
  let found = new Set(), sel = -1, play = false, acc = 0, hist = [], evLog = [], recN = 0, lastPyr = "", lastUi = "", ev0 = null;
  const bal = () => {
    if (hist.length < 3) return 100; const a = hist[hist.length - 1], n = Math.min(6, hist.length - 1), b = hist[hist.length - 1 - n];
    let ch = 0, cnt = 0, ext = 0; for (let j = 0; j < N; j++) { if (a[j] < BS[j] * 0.01) { ext++; continue; } ch += Math.abs(Math.log(Math.max(a[j], 1e-9) / Math.max(b[j], 1e-9))) / n; cnt++; }
    const dev = (() => { let s = 0; for (let j = 0; j < N; j++) s += Math.abs(Math.log(Math.max(a[j], BS[j] * 0.01) / BS[j])); return s / N; })();
    return clamp(Math.round(100 - 28 * ext - 160 * (cnt ? ch / cnt : 0) - 22 * dev), 0, 100); };
  const balTxt = (v) => (v >= 75 ? "тогтвортой" : v >= 45 ? "тогтворгүй" : "эвдэрсэн");
  function pickNode(i) {
    if (sel < 0) { sel = i; ring.visible = true; ring.position.set(SPC[i].bx, SPC[i].by, BZ + 0.1); X.note(`Хоол: ${SPC[i].n} — одоо түүнийг иддэг амьтныг (идэгч) сонго`); return; }
    const a = sel; sel = -1; ring.visible = false; if (a === i) return; tryLink(a, i);
  }
  function tryLink(a, b) {
    const k = LINKS.findIndex(([p, q]) => p === a && q === b), A1 = SPC[a].n, B1 = SPC[b].n;
    if (k >= 0) { if (found.has(k)) { X.note(`${A1} → ${B1} аль хэдийн холбогдсон`); return; } found.add(k); ARR[k].g.visible = true; X.note(`✔ ${A1} → ${B1}: ${b === 8 ? "үхсэн үлдэгдэл, ялгадсыг задлагч задалж эрдэс бодис болгоно" : b === 9 ? "мал бэлчээрийн өвсөөр хооллоно" : B1 + " " + SPC[a].acc + " иднэ"}`); if (found.size >= 8) X.step(0); if (found.size === NL) X.step(1); ui(); X.sync(); return; }
    if (a === b) { X.note("Хоол, идэгч хоёрт ижил зүйл сонгосон байна — өөр зүйл сонгоно уу", true); return; }
    let why;
    if (a === 8 && b === 0) why = "Задлагч өвсөнд эрдэс бодис буцааж өгдөг ч энэ нь энергийн шилжилт биш — өвс энергээ нарнаас авдаг тул идэш тэжээлийн сум тавихгүй";
    else if (LINKS.some(([p, q]) => p === b && q === a)) why = "Сумны чиглэл буруу — сум энерги шилжих чиглэлийг (хоол → идэгч) заана";
    else if (b === 0) why = "Өвс бусдыг иддэггүй — нарны энергиэр фотосинтез хийж органик бодис үүсгэдэг (продуцент)";
    else if (a === 8) why = "Задлагч эрдэс бодисыг хөрсөнд буцаадаг ч бусдын хоол болж энерги дамжуулахгүй (энэ загварт)";
    else if ([2, 4, 9].includes(b) && a !== 0) why = `${B1} өвсөн тэжээлтэн — амьтан иддэггүй`;
    else if (b === 1 && a !== 0) why = "Царцаа ургамлаар хооллоно";
    else if (b === 3) why = "Зурам өвс, үр, шавжаар хооллоно — сээр нуруутан агнадаггүй";
    else if (a === 6 || a === 7) why = `${A1} — дээд махчин, бусад амьтан бараг агнадаггүй`;
    else if (a === 9) why = "Малыг энэ загварт хүн маллана (чоно заримдаа халддаг ч бид тооцохгүй)";
    else if ((a === 3 || a === 5) && b === 6) why = `Чоно ${SPC[a].acc} хааяа барьдаг ч гол хоол нь биш тул энэ загварт тооцоогүй`;
    else why = `${B1} ${SPC[a].acc} иддэггүй`;
    X.note(`✘ ${A1} → ${B1}: ${why}`, true);
  }
  function setFig() {
    const v = Array.from(B);
    for (const k of [1, 2, 3, 4, 5, 6, 8, 9]) { let n;
      if (k === 9) n = Math.round(clamp(+X.p.graze * 2, 0, MAXV[9]));
      else if (k === 8) n = Math.round(clamp(BASEV[8] * Dt / D0, 1, MAXV[8]));
      else n = v[k] < BS[k] * 0.01 ? 0 : clamp(Math.round(BASEV[k] * v[k] / BS[k]), 1, MAXV[k]);
      AN[k].forEach((a, i) => (a.g.visible = i < n)); }
    eP.visible = v[7] >= BS[7] * 0.01; eF.visible = v[7] >= BS[7] * 0.6;
    const D = new T.Object3D(), gr = clamp(v[0] / BS[0], 0, 1.8), col = new T.Color();
    TUF.forEach(([x, z, s, r], i) => { const h = Math.max(0.05, Math.pow(gr, 0.7)) * s; D.position.set(x, 0.3 + 0.15 * h, z); D.scale.set(1 + 0.3 * gr, h, 1 + 0.3 * gr); D.rotation.set(0, r * 6, 0); D.updateMatrix(); tufts.setMatrixAt(i, D.matrix);
      col.copy(X.col(gr > 0.6 ? "#4d7c0f" : gr > 0.3 ? "#a3a33a" : "#c2a25a")).lerp(X.col("#65a30d"), (r - 0.5) * 0.3); tufts.setColorAt(i, col); });
    tufts.instanceMatrix.needsUpdate = true; if (tufts.instanceColor) tufts.instanceColor.needsUpdate = true;
    gm.color.copy(X.col(gr > 0.6 ? "#ffffff" : gr > 0.3 ? "#e8dcc0" : "#d8c49a"));
    // сумны зузаан — энергийн урсгалд пропорциональ
    LINKS.forEach(([a, b], k) => { if (!ARR[k].g.visible || b >= 8) return; const f = FL[a * N + b] / Math.max(1e-9, FLOW.find((q) => q[0] === a && q[1] === b)?.[2] || 1); ARR[k].set(ARR[k].from, ARR[k].to, 0.018 + 0.03 * clamp(Math.sqrt(f), 0, 2)); });
    // тэнцвэр
    const b2 = bal(); fill.scale.y = Math.max(0.02, b2 / 100 * 2.1); fillM.color.copy(X.col(b2 >= 75 ? "#16a34a" : b2 >= 45 ? "#f59e0b" : "#dc2626")); fillM.emissive.copy(fillM.color); lblBal.set(`Тэнцвэр ${b2}`);
    lblYear.set(`${year}-р жил${drought > 0 ? " · ган" : ""}`);
    pyr();
  }
  function pyr() {
    const E1 = Math.max(0, npp) / 1000 * 18, E = [E1, E1 * 0.1, E1 * 0.01, E1 * 0.001], key = E.map((e) => e.toPrecision(3)).join("|"); if (key === lastPyr) return; lastPyr = key;
    tierTex.forEach((tx, k) => tx.redraw((c, w, h) => { c.clearRect(0, 0, w, h); txt(c, `${TN[k]}`, w / 2, 24, 26, "#0f172a", "center", 800); txt(c, `${E[k] >= 10 ? E[k].toFixed(0) : E[k].toFixed(k === 3 ? 2 : 1)} кЖ/м²·жил`, w / 2, 58, 26, "#1f2937", "center", 700); }));
  }
  function ui() {
    const v = Array.from(B), lv = [v[0], v[1] + v[2] + v[3] + v[4], v[5] + v[6], v[7]], E1 = npp / 1000 * 18;
    const row = (s, i) => `<tr><td style="padding:2px 5px"><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${s.c};margin-right:4px"></span>${s.n}</td><td style="padding:2px 5px;text-align:right;font-family:${MONO}">${fmtN(v[i] * s.k)}</td><td style="padding:2px 5px;color:#64748b">${s.u}</td><td style="padding:2px 5px;text-align:right;font-family:${MONO};color:${v[i] < BS[i] * 0.01 ? "#dc2626" : Math.abs(v[i] / BS[i] - 1) > 0.25 ? "#d97706" : "#16a34a"}">${v[i] < BS[i] * 0.01 ? "устсан" : Math.round(v[i] / BS[i] * 100) + "%"}</td></tr>`;
    const h = `<div style="font-size:12.5px;line-height:1.4"><b>Сүлжээ: ${found.size}/${NL} холбоо</b> <span style="color:#64748b">(зангилаан дээр дарж: эхлээд хоол, дараа нь идэгч)</span>`
      + `<table style="width:100%;border-collapse:collapse;margin:6px 0">${SPC.slice(0, 8).map(row).join("")}</table>`
      + `<div><b>Энергийн пирамид</b> — өвсний жилийн бүтээмжээс <b>10%-ийн дүрмээр тооцсон</b>: ${E1.toFixed(0)} → ${(E1 * 0.1).toFixed(0)} → ${(E1 * 0.01).toFixed(1)} → ${(E1 * 0.001).toFixed(2)} кЖ/м²·жил.</div>`
      + `<div style="margin-top:3px"><b>Загварын биомасс</b> (амьд жин): ${fmtN(lv[0])} → ${fmtN(lv[1])} → ${fmtN(lv[2])} → ${fmtN(lv[3])} кг/км².</div>`
      + `<div style="color:#64748b;margin-top:2px">Яагаад яг 10% биш вэ? 10% бол дундаж ойролцоолол — бодит хээрт шат хоорондын шилжилт 1–20%: өвсний ихэнх нь идэгдэлгүй хагдарч задлагчид очдог, халуун цуст амьтад энергийнхээ ихэнхийг амьсгал, дулаанд зарцуулдаг. Мөн биомасс бол нөөц, харин пирамид жилийн энергийн урсгалыг харуулна.</div>`
      + (evLog.length ? `<div style="margin-top:4px;color:#475569"><b>Өөрчлөлтүүд:</b> ${evLog.map((e) => `${e.y | 0}-р жил — ${esc(e.n)}`).join("; ")}</div>` : "") + "</div>";
    if (h !== lastUi) { lastUi = h; X.ui(h); }
  }
  const fmtN = (x) => (x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1) : x >= 1 ? x.toFixed(2) : x.toFixed(3));
  const EV = {
    wolf: ["Чоныг агнаж устгах", () => { B[6] = 0; rem[6] = 1; }], eagle: ["Бүргэдийг хууль бусаар агнах", () => { B[7] = 0; rem[7] = 1; }],
    poison: ["Мэрэгчдийн эсрэг хор цацах", () => { B[3] *= 0.1; B[2] *= 0.6; B[5] *= 0.6; B[7] *= 0.4; }], marmot: ["Тарвагыг хэт агнах (−80%)", () => { B[4] *= 0.2; }],
    hopper: ["Царцааны дэгдэлт (×4)", () => { B[1] *= 4; }], drought: ["Ган гачиг (3 жил, хур тунадас −50%)", () => { drought = 3; }],
    back: ["Устсан амьтдыг нутагшуулах", () => { for (let j = 1; j < N; j++) if (rem[j] || B[j] < BS[j] * 0.01) { rem[j] = 0; B[j] = Math.max(B[j], BS[j] * 0.3); } }],
  };
  function applyEv() {
    const k = X.p.ev, e = EV[k]; if (!e) return; e[1](); evLog.push({ y: year, n: e[0] }); ev0 = { y: year, B: Array.from(hist.length ? hist[hist.length - 1] : B), n: e[0] }; X.step(3); X.note(`${year}-р жил: ${e[0]}`); setFig(); ui(); X.result(null); X.sync();
  }
  function conclude() {
    if (!ev0 || year - ev0.y < 10) return;
    const a = ev0.B, b = Array.from(B), ch = [], n0 = Math.max(0, hist.length - (year - ev0.y));
    for (let j = 0; j < N; j++) {
      const lo = BS[j] * 0.01, r = b[j] / Math.max(a[j], 1e-9); if (a[j] < lo && b[j] < lo) continue;
      if (a[j] > lo && b[j] < lo) ch.push(`${SPC[j].n} устсан`); else if (a[j] < lo && b[j] > BS[j] * 0.05) ch.push(`${SPC[j].n} эргэн нутагшсан`); else if (Math.abs(r - 1) > 0.12) ch.push(`${SPC[j].n} ${r > 1 ? "+" : "−"}${Math.abs(Math.round((r - 1) * 100))}%`);
      else if (a[j] > lo) { let ext = 1; for (let q = n0; q < hist.length; q++) { const rr = Math.max(hist[q][j] / a[j], 1e-6); if (Math.abs(Math.log(rr)) > Math.abs(Math.log(ext))) ext = rr; }
        if (Math.abs(ext - 1) > 0.2) ch.push(`${SPC[j].n} түр зуур ${ext > 1 ? "+" : "−"}${Math.abs(Math.round((ext - 1) * 100))}% болоод сэргэсэн`); }
    }
    const v = bal();
    X.result(`«${ev0.n}» өөрчлөлтөөс хойш ${year - ev0.y} жилд: ${ch.length ? ch.join(", ") : "популяцууд бараг өөрчлөгдөөгүй"}. Тэнцвэрийн үзүүлэлт <b>${v} — ${balTxt(v)}</b>. `
      + "Нэг зүйлийн тоо өөрчлөгдөхөд түүнийг иддэг ба түүний иддэг зүйлүүд дамжин нөлөөлж (шаталсан нөлөө) сүлжээ шинэ тэнцвэрт шилжинэ; нөлөөний хэмжээ тухайн зүйлээр дамжих энергийн урсгалаас хамаарна. Махчныг устгавал түүний олз болдог амьтад олширч бэлчээрт ирэх ачаалал нэмэгдэнэ; бэлчээр доройтвол (малын хэт ачаалал, ган) дээд шатууд дараалан хомсдоно. Олон янзын хоолтой (олон холбоотой) сүлжээ илүү тогтвортой.");
    X.step(5);
  }
  function replot() {
    const grp = X.p.grp === "pred" ? [5, 6, 7, 8] : [0, 1, 2, 3, 4], y0 = Math.max(0, year - hist.length + 1);
    grp.forEach((j, s) => X.plotSet(s, hist.map((h, k) => [y0 + k, +(100 * (j === 8 ? h[8] / D0 : h[j] / BS[j])).toFixed(1)])));
    for (let s = grp.length; s < 5; s++) X.plotSet(s, []);
  }
  function setGrp() {
    const grp = X.p.grp === "pred" ? [5, 6, 7, 8] : [0, 1, 2, 3, 4];
    X.chartCfg({ series: grp.map((j) => ({ n: SPC[j].n, c: j === 0 ? "#65a30d" : j === 8 ? "#a16207" : SPC[j].c === "#a8a29e" ? "#64748b" : SPC[j].c })), lines: [{ y: 100, n: "эхний түвшин", c: "#94a3b8" }] });
    replot();
  }
  function advanceYear() { year1(); replot(); setFig(); ui(); if (year >= 10 && !evLog.length) X.step(2); conclude(); }

  return {
    title: "Тал хээрийн экосистем: идэш тэжээлийн сүлжээ ба тэнцвэр",
    goal: "Монголын тал хээрийн амьд организмуудаар идэш тэжээлийн сүлжээ угсарч, энергийн пирамид (10%-ийн дүрэм)-ыг тайлбарлах; нэг зүйлийг устгах, бэлчээрийн доройтол, ган зэрэг өөрчлөлт бүх сүлжээнд хэрхэн нөлөөлж, тэнцвэр алдагдах/сэргэхийг олон жилийн загварчлалаар судлах.",
    kit: ["Тал хээрийн диорама (өвс, царцаа, туулай, зурам, тарвага, үнэг, чоно, бүргэд, мөөг)", "Идэш тэжээлийн сүлжээний самбар, сум", "Энергийн пирамидын загвар", "Популяцын динамикийн компьютер загвар"],
    theory: "<p><b>Идэш тэжээлийн хэлхээ</b>: продуцент (ногоон ургамал) → I эрэмбийн хэрэглэгч (өвсөн тэжээлтэн) → II, III эрэмбийн хэрэглэгч (махчин) ; бүх үхсэн үлдэгдлийг <b>задлагч</b> (бактери, мөөг) эрдэс болгоно. Хэлхээнүүд огтлолцож <b>сүлжээ</b> үүсгэнэ. Сум энерги шилжих чиглэлийг (хоол → идэгч) заана.</p>"
      + "<p><b>10%-ийн дүрэм</b> (Линдеман): дараагийн шатанд өмнөх шатны энергийн дунджаар ≈ 10% л шилжинэ (бодит экосистемд 1–20%) — үлдсэн нь амьсгал, дулаан, ялгадас, иддэггүй хэсэгт зарцуулагдана. Тиймээс хэлхээ 4–5 шатаас урт байдаггүй, дээд махчид цөөхөн.</p>"
      + "<p>Загвар: зүйл бүрийн биомасс B хоол идэлт (Холлингийн II хэлбэрийн функциональ хариу), үхэл, бусдад идэгдэлтээр өөрчлөгдөнө; өвсний өсөлт хур тунадас, бэлчээрийн ачааллаас хамаарна. Тэнцвэрийн үзүүлэлт — сүүлийн жилүүдийн хэлбэлзэл, тэнцвэрээс хазайлт, устсан зүйлийн тоогоор. Энэ хялбарчилсан загварт популяцууд огцом өөрчлөлтийн дараа аажмаар шинэ тэнцвэрт очдог; байгальд махчин–олзны тоо ихэвчлэн мөчлөгөөр хэлбэлздэг.</p>",
    safety: "Байгальд ажиглалт хийхдээ зэрлэг амьтанд ойртохгүй, тарвага, зурам хүнд тарваган тахал дамжуулж болзошгүй тул гараар барихгүй. Ховор амьтан (бүргэд, тарвага)-ыг хамгаалах хуульд захирагдана.",
    steps: ["Сүлжээг угсрах: хоол → идэгч чиглэлд сум холбоно (≥ 8 холбоо)", "Энергийн пирамидыг ажиглаж 10%-ийн дүрмийг тайлбарлана (пирамид дээр дарна)", "Өөрчлөлтгүйгээр 10 жил загварчилж тэнцвэрт байдлыг шалгана", "Өөрчлөлт хийж (чоно агнах, бэлчээр доройтох, ган) нөлөөг ажиглана", "Популяцын тоог «Бүртгэх» товчоор хүснэгтэд тэмдэглэж графикаар харьцуулна", "Өөрчлөлтөөс 10+ жилийн дараа экосистемийн тэнцвэрийн талаар дүгнэнэ"],
    params: [
      { k: "food", n: "Хоол (сумны эхлэл)", opts: SPC.map((s, i) => [String(i), s.n]), v: "0" },
      { k: "eat", n: "Идэгч (сумны төгсгөл)", opts: SPC.map((s, i) => [String(i), s.n]), v: "2" },
      { k: "ev", n: "Өөрчлөлт", opts: Object.entries(EV).map(([k, v]) => [k, v[0]]), v: "wolf" },
      { k: "graze", n: "Малын бэлчээрийн ачаалал", u: "×", min: 0, max: 3, step: 0.25, v: 1 },
      { k: "rain", n: "Жилийн хур тунадас", u: "мм", min: 100, max: 400, step: 10, v: 250 },
      { k: "grp", n: "Графикт", opts: [["herb", "Өвс ба өвсөн тэжээлтэн"], ["pred", "Махчид ба задлагч"]], v: "herb" },
    ],
    actions: [{ k: "link", n: "Сум холбох", pri: true, icon: "plus" }, { k: "all", n: "Бүх холбоо", icon: "zap" }, { k: "year", n: "+1 жил", icon: "plus" }, { k: "play", n: "Жилүүдийг гүйлгэх", icon: "play" }, { k: "ev", n: "Өөрчлөлт хийх", icon: "shuffle" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "Жил", y: "Популяц, эхний түвшнээс %", type: "line", series: [0, 1, 2, 3, 4].map((j) => ({ n: SPC[j].n, c: SPC[j].c })) },
    cols: ["Жил", "Өвс, т/км²", "Царцаа, /м²", "Туулай, /км²", "Зурам, /км²", "Тарвага, /км²", "Үнэг, /100км²", "Чоно, /100км²", "Бүргэд, /100км²", "Тэнцвэр"],
    view: { pos: [-0.3, 8.0, 15.8], target: [-0.3, 2.4, -0.5] },
    reset() {
      for (let j = 0; j < N; j++) B[j] = BS[j]; rem.fill(0); Dt = D0; year = 0; drought = 0; npp = 90000; grazeF = 30000; FL.fill(0); for (const [i, j, c] of FLOW) FL[i * N + j] = c;
      hist = [Array.from(B).concat([Dt])]; found = new Set(); ARR.forEach((a) => (a.g.visible = false)); sel = -1; ring.visible = false; play = false; evLog = []; recN = 0; ev0 = null; lastPyr = ""; lastUi = "";
      X.act("play", { on: false }); X.result(null); X.plotClear(); setGrp(); setFig(); ui();
    },
    onParam(k) { if (k === "grp") setGrp(); if (k === "graze" || k === "rain") { setFig(); if (k === "graze") X.note(`Малын ачаалал ×${(+X.p.graze).toFixed(2)} — ${+X.p.graze > 1.5 ? "бэлчээр доройтох эрсдэлтэй" : "хэвийн"}`); } },
    onAction(k) {
      if (k === "link") tryLink(+X.p.food, +X.p.eat);
      else if (k === "all") { LINKS.forEach((_, i) => { found.add(i); ARR[i].g.visible = true; }); X.step(0); X.step(1); setFig(); ui(); }
      else if (k === "year") { if (year >= 200) return; advanceYear(); }
      else if (k === "play") { play = !play; X.act("play", { on: play }); }
      else if (k === "ev") applyEv();
      else if (k === "rec") { const v = Array.from(B), b2 = bal(); X.row([String(year), ...[0, 1, 2, 3, 4, 5, 6, 7].map((j) => v[j] < BS[j] * 0.01 && j ? "0" : fmtN(v[j] * SPC[j].k)), `${b2} (${balTxt(b2)})`]); recN++; if (recN >= 3) X.step(4); X.sync(); }
    },
    tick(dt, t) {
      if (play) { acc += dt * 2; while (acc >= 1) { acc -= 1; if (year < 200) advanceYear(); else { play = false; acc = 0; X.act("play", { on: false }); } } }
      // амьтдын хөдөлгөөн
      for (const k of [1, 2]) AN[k].forEach((a) => { if (!a.g.visible) return; const h = Math.max(0, Math.sin(t * (k === 1 ? 5 : 3) + a.ph)); a.g.position.y = 0.3 + h * (k === 1 ? 0.12 : 0.08); });
      AN[3].forEach((a) => { if (a.g.visible) a.g.rotation.y = a.ph + Math.sin(t * 0.7 + a.ph) * 0.6; });
      for (const k of [5, 6, 9]) AN[k].forEach((a) => { if (!a.g.visible) return; const s = Math.sin(t * 0.25 + a.ph); a.g.position.x = a.x + s * 0.35; a.g.rotation.y = Math.cos(t * 0.25 + a.ph) > 0 ? 0 : Math.PI; });
      if (eF.visible) { const a = t * 0.35; eF.position.set(DXC + Math.cos(a) * 2.6, 1.55 + Math.sin(t * 0.8) * 0.1, DZC + Math.sin(a) * 1.4); eF.rotation.set(0.25 * Math.sin(t * 0.8), -a - Math.PI / 2, -0.3); }
    },
    read() { const b2 = bal(); return [["Жил", String(year)], ["Холбоо", `${found.size}/${NL}`], ["Өвс", fmtN(B[0] / 1000), "т/км²"], ["Чоно", fmtN(B[6] * SPC[6].k), "/100 км²"], ["Туулай", fmtN(B[2] * SPC[2].k), "/км²"], ["Тэнцвэр", `${b2} — ${balTxt(b2)}`]]; },
    busy: () => play,
    snap: () => ({ B: Array.from(B), rem: Array.from(rem), Dt, year, drought, found: [...found], hist: hist.slice(-60), evLog, ev0 }),
    // хамтрагчийн төлөв: биомасс — N тоо, холбоо — LINKS-ийн индекс, үйл явдлын нэр — EV-ийн мэдэгдэх нэрсээс (X.ui-д ордог)
    load(s) { if (!s || !Array.isArray(s.B)) return;
      const nums = (a, n, d) => Array.from({ length: n }, (_, j) => sNum(a[j], 0, 1e12, d ? d[j] : 0)), evN = (v) => Object.values(EV).some((e) => e[0] === v) ? v : null;
      nums(s.B, N, BS).forEach((v, j) => (B[j] = v)); const rm = Array.isArray(s.rem) ? s.rem : []; for (let j = 0; j < N; j++) rem[j] = rm[j] ? 1 : 0;
      Dt = sNum(s.Dt, 0, 1e9) || D0; year = sInt(s.year, 0, 1000); drought = sInt(s.drought, 0, 3);
      found = new Set(sArr(s.found, NL).filter((i) => Number.isInteger(i) && i >= 0 && i < NL)); ARR.forEach((a, i) => (a.g.visible = found.has(i)));
      const hh = sArr(s.hist, 201).filter((h) => Array.isArray(h) && h.length >= N + 1).map((h) => nums(h, N + 1)); if (hh.length) hist = hh;
      evLog = sArr(s.evLog, 100).filter((e) => isObj(e) && evN(e.n)).map((e) => ({ y: sInt(e.y, 0, 1000), n: e.n }));
      ev0 = isObj(s.ev0) && evN(s.ev0.n) && Array.isArray(s.ev0.B) ? { y: sInt(s.ev0.y, 0, 1000), B: nums(s.ev0.B, s.ev0.B.length > N ? N + 1 : N), n: s.ev0.n } : null;
      replot(); setFig(); ui(); },
  };
};

/* ======================= бүртгэл ======================= */
L.sim("sbio", (X, mode) => { const f = MODES[mode] || MODES.meiosis; return f(X, kit(X)); });
})();
