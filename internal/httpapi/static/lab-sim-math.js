/* surgalt.mn — лабораторийн хөдөлгүүр (сургуулийн математик, 6–12-р анги): math.
   Горимууд: net (биетийн дэлгээс ба огтлол), solid (гадаргуу ба эзлэхүүн), func (функцийн график), prob (магадлалын туршилт).
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Бүтэц: P[горим] = (X, K) => инстанс; K = kit(X) — математикийн ангийн нийтлэг зүйлс
   (ханын/зогсоолтой ухаалаг самбар — канвас, зурагт хуудас, тавиур дээрх модон биетүүд), өөрийн материал, параметр нуух/харуулах. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const SANS = "Manrope, system-ui, sans-serif";
// fx(v, d) — d орны нарийвчлалтай, илүү тэггүй, «−» тэмдэгтэй тоо
const fx = (v, d = 2) => { if (!Number.isFinite(v)) return "—"; let s = (+v).toFixed(d); if (d > 0) s = s.replace(/\.?0+$/, ""); if (s === "-0") s = "0"; return s.replace("-", "−"); };
const sg = (v, d = 2) => (v < 0 ? " − " : " + ") + fx(Math.abs(v), d);
// Хамтрагчаас ирсэн snapshot-ийг load() дотор шалгах (гүнзгий хамгаалалт): төгсгөлтэй, мужид хавчсан тоо; урт хязгаартай мөр; [x, y, …] цэгийн жагсаалт
const sNum = (v, a, b, d = 0) => { v = +v; return typeof v === "number" && Number.isFinite(v) ? clamp(v, a, b) : d; };
const sInt = (v, a, b, d = 0) => Math.round(sNum(v, a, b, d));
const sStr = (v, n = 300) => (typeof v === "string" ? v.slice(0, n) : "");
const sPts = (a, n = 600) => (Array.isArray(a) ? a.slice(-n).filter((p) => Array.isArray(p) && p.length >= 2).map((p) => [sNum(p[0], -1e9, 1e9), sNum(p[1], -1e9, 1e9), ...p.slice(2, 3).map((t) => sStr(t, 16))]) : []);
function txt(c, s, x, y, px, color = "#0f172a", align = "left", w = 700, maxW = 0) {
  c.font = `${w} ${px}px ${SANS}`;
  if (maxW) { const mw = c.measureText(s).width; if (mw > maxW) c.font = `${w} ${Math.max(10, Math.floor(px * maxW / mw))}px ${SANS}`; }
  c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y);
}
function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// mulberry32 — үр (seed)-тэй давтагдах санамсаргүй тоо
function mulberry(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const v3 = { dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };

/* ======================= K — математикийн ангийн нийтлэг зүйлс ======================= */
function kit(X) {
  const T = X.T, K = {};
  K.canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; };
  K.ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
  // own(hex, {r, m, op, side, e, ei, po}) — энэ туршилтын өөрийн материал (core X.g-ээс устгана; хуваалцсан X.mat-ыг өөрчлөхгүй)
  K.own = (hex, o = {}) => {
    const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0, side: o.side === 2 ? T.DoubleSide : T.FrontSide, flatShading: !!o.flat });
    if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
    if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
    if (o.po) { m.polygonOffset = true; m.polygonOffsetFactor = o.po; m.polygonOffsetUnits = o.po; }
    if (o.vc) m.vertexColors = true;
    return m;
  };
  K.lmat = (hex, op) => { const m = new T.LineBasicMaterial({ color: X.col(hex) }); if (op != null) { m.transparent = true; m.opacity = op; } return m; };
  // board({w, h, px, legs}) → {g, ctx, W, H, draw(fn)} — ухаалаг самбар (+z тийш харна; суурь y=0)
  K.board = (o = {}) => {
    const w = o.w || 7.6, h = o.h || 4.4, W = o.px || 1280, H = Math.round(W * h / w), g = new T.Group();
    const fr = X.rbox(w + 0.26, h + 0.26, 0.12, 0.05, "#cbd5e1", { m: 0.55, r: 0.35 }); fr.position.set(0, -0.13, -0.08); g.add(fr);
    const cv = K.canvas(W, H), ctx = cv.getContext("2d"), tex = K.ctex(cv);
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); mesh.position.set(0, h / 2, 0.002); g.add(mesh);
    const tray = X.box(w * 0.45, 0.06, 0.24, "#94a3b8", { m: 0.5 }); tray.position.set(0, -0.2, 0.06); g.add(tray);
    [["#2563eb", -0.9], ["#e11d48", -0.6], ["#16a34a", -0.3]].forEach(([c, dx]) => { const mk = X.cyl(0.05, 0.05, 0.42, c, { r: 0.4 }); mk.rotation.z = Math.PI / 2; mk.position.set(dx * w * 0.3 + 0.2, -0.09, 0.08); g.add(mk); });
    if (o.legs) [-1, 1].forEach((s) => { const x = s * (w / 2 - 0.5); const leg = X.box(0.14, o.legs, 0.14, "#64748b", { m: 0.6, r: 0.35 }); leg.position.set(x, -o.legs - 0.13, -0.12); g.add(leg);
      const ft = X.rbox(0.3, 0.1, 1.5, 0.04, "#475569", { m: 0.5 }); ft.position.set(x, -o.legs - 0.13, -0.12); g.add(ft); });
    return { g, cv, ctx, W, H, w, h, mesh, draw(fn) { ctx.save(); fn(ctx, W, H); ctx.restore(); tex.needsUpdate = true; } };
  };
  // decor() — математикийн анги: ханын зурагт хуудас (стандарт хуудсыг дарна), тавиур дээр модон геометр биетүүд
  K.decor = () => {
    const pv = K.canvas(720, 420), p = pv.getContext("2d");
    p.fillStyle = "#faf7ff"; p.fillRect(0, 0, 720, 420); p.fillStyle = "#7c3aed"; p.fillRect(0, 0, 720, 64);
    txt(p, "МАТЕМАТИК · ГЕОМЕТР", 360, 34, 34, "#ffffff", "center", 800);
    p.strokeStyle = "#1e293b"; p.lineWidth = 4; p.beginPath(); p.moveTo(40, 220); p.lineTo(200, 220); p.lineTo(40, 110); p.closePath(); p.stroke();
    p.strokeRect(40, 196, 24, 24); txt(p, "a", 120, 244, 26, "#2563eb", "center"); txt(p, "b", 22, 166, 26, "#2563eb", "center"); txt(p, "c", 132, 152, 26, "#2563eb", "center");
    txt(p, "a² + b² = c²", 120, 290, 32, "#0f172a", "center", 800);
    p.beginPath(); p.arc(360, 170, 66, 0, TAU); p.stroke(); p.beginPath(); p.moveTo(360, 170); p.lineTo(426, 170); p.stroke(); txt(p, "r", 392, 154, 26, "#e11d48", "center");
    txt(p, "S = πr²", 360, 268, 30, "#0f172a", "center", 800); txt(p, "C = 2πr", 360, 304, 30, "#0f172a", "center", 800);
    p.beginPath(); p.moveTo(540, 240); p.lineTo(690, 240); p.lineTo(640, 200); p.lineTo(600, 92); p.closePath(); p.stroke(); p.beginPath(); p.moveTo(600, 92); p.lineTo(640, 200); p.stroke();
    p.setLineDash([8, 6]); p.beginPath(); p.moveTo(600, 92); p.lineTo(612, 222); p.stroke(); p.setLineDash([]);
    txt(p, "V = ⅓·S·h", 610, 290, 30, "#0f172a", "center", 800);
    txt(p, "π = 3.14159 26535 89793 …", 360, 380, 28, "#7c3aed", "center", 800);
    X.add(new T.Mesh(new T.PlaneGeometry(7.2, 4.2), new T.MeshStandardMaterial({ map: K.ctex(pv), roughness: 0.8 })), -4.6, 7.2, -6.92);
    const Y = 6.42, Z = -6.3, put = (m, x, y = 0) => { m.castShadow = true; return X.add(m, x, Y + y, Z); };
    put(X.box(0.7, 0.7, 0.7, "#e8c690", { r: 0.7 }), -0.3);
    put(X.cyl(0.33, 0.33, 0.85, "#93c5fd", { r: 0.6 }), 0.8);
    const cn = new T.Mesh(new T.ConeGeometry(0.42, 0.95, 28).translate(0, 0.475, 0), X.mat("#fca5a5", { r: 0.6 })); put(cn, 1.9);
    put(X.sphere(0.4, "#fde68a", { r: 0.5 }), 2.95, 0.4);
    const py = new T.Mesh(new T.ConeGeometry(0.55, 0.9, 4).rotateY(Math.PI / 4).translate(0, 0.45, 0), X.mat("#c4b5fd", { r: 0.6, flat: true })); put(py, 4.05);
    const pr = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 0.8, 3).translate(0, 0.4, 0), X.mat("#86efac", { r: 0.6, flat: true })); put(pr, 5.15);
    const dd = new T.Mesh(new T.DodecahedronGeometry(0.42, 0), X.mat("#f9a8d4", { r: 0.5, flat: true })); put(dd, 6.25, 0.4);
  };
  // vis(all, on) — тухайн үед хамааралгүй параметрийн мөрийг нууна (самбарын DOM)
  K.vis = (all, on) => { try { for (const k of all) { const el = document.querySelector(`.lab-side [data-p="${k}"]`), row = el && el.closest(".lab-pr"); if (row) row.style.display = on.includes(k) ? "" : "none"; } } catch {} };
  return K;
}

const P = {};

/* ======================= net — биетийн дэлгээс ба огтлол ======================= */
P.net = (X, K) => {
  const T = X.T, CM = 10, CS = 1.5; // 1 нэгж = 10 см; огтлолын загвар 1.5 дахин том
  const NM = { cube: "Куб", box: "Тэгш өнцөгт параллелепипед", tri: "Гурвалжин призм", pyr: "Дөрвөн өнцөгт зөв пирамид", cyl: "Цилиндр", cone: "Конус", sph: "Бөмбөрцөг" };
  const NMG = { cube: "Кубын", box: "Тэгш өнцөгт параллелепипедийн", tri: "Гурвалжин призмийн", pyr: "Дөрвөн өнцөгт зөв пирамидын", cyl: "Цилиндрийн", cone: "Конусын", sph: "Бөмбөрцгийн" };
  const FD = { cube: { a: 2 }, box: { a: 2.4, b: 1.6, c: 1.2 }, tri: { s: 1.8, L: 2.6 }, pyr: { a: 2, h: 1.6 }, cyl: { r: 0.8, h: 2 }, cone: { r: 0.9, h: 2 }, sph: { r: 1 } };
  const NETS = [[[0, 1], [1, 1], [2, 1], [3, 1], [0, 0], [0, 2]], [[0, 1], [1, 1], [2, 1], [3, 1], [0, 0], [1, 2]], [[0, 1], [1, 1], [2, 1], [3, 1], [0, 0], [2, 2]],
    [[0, 1], [1, 1], [2, 1], [3, 1], [0, 0], [3, 2]], [[0, 1], [1, 1], [2, 1], [3, 1], [1, 0], [1, 2]], [[0, 1], [1, 1], [2, 1], [3, 1], [1, 0], [2, 2]],
    [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [1, 2]], [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [2, 2]], [[0, 0], [1, 0], [1, 1], [2, 1], [3, 1], [3, 2]],
    [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [3, 2]], [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [4, 1]]];
  const NETN = ["1–4–1", "1–4–1", "1–4–1", "1–4–1", "1–4–1 (загалмай)", "1–4–1", "2–3–1", "2–3–1", "2–3–1", "2–2–2 (шат)", "3–3"];
  const FCOL = ["#60a5fa", "#f472b6", "#34d399", "#fbbf24", "#a78bfa", "#fb923c", "#22d3ee", "#f87171"];
  const SCOL = { cube: "#60a5fa", box: "#34d399", tri: "#fbbf24", pyr: "#a78bfa", cyl: "#22d3ee", cone: "#fb923c", sph: "#f472b6" };
  const PRE = { "c-tri": ["cube", 54.7356, 45, 17], "c-sq": ["cube", 0, 0, 0], "c-rect": ["cube", 45, 0, 0], "c-pent": ["cube", 35, 45, 7], "c-hex": ["cube", 54.7356, 45, 0],
    "k-circ": ["cone", 0, 0, 0], "k-ell": ["cone", 30, 0, 0], "k-par": ["cone", 65.77, 0, 0], "k-hyp": ["cone", 90, 0, 3.5], "k-tri": ["cone", 90, 0, 0] };
  const ALLP = ["solid", "show", "net", "fold", "pre", "al", "ph", "d", "clip"], PARTOL = 0.12; // α ≈ γ гэж үзэх хязгаар (°)
  K.decor();
  const board = K.board({ w: 8.6, h: 4.7 }); X.add(board.g, 3.6, 1.15, -6.84);
  const faceMats = FCOL.map((c) => K.own(c, { side: 2, r: 0.65 })), redMat = K.own("#dc2626", { side: 2, e: "#7f1d1d", ei: 0.3 });
  const edgeMat = K.lmat("#1e293b"), gore2 = K.own("#ffffff", { side: 2, r: 0.6, vc: true });
  const BZ = 0.3, VF = [[1, 9.8, 12.6], [1, 1.3, -2.4]], VC = [[0.4, 7.4, 13.2], [0.9, 2.3, -2.4]];
  const foldG = X.add(new T.Group(), 0, 0, BZ), cutG = X.add(new T.Group(), -0.6, 0, BZ);
  let net = null, cs = null, foldT = 0, foldTo = null, quiz = null, qn = 0, qok = 0, sec = null, sweep = [], last = null, seenC = new Set(), seenK = new Set(), hexo = null;
  const rq = mulberry(20261213);

  /* ---- дэлгээсийн нүүрнүүд (хавтгай координат [x, z]) ---- */
  function cubeFaces(cells, a) {
    const key = (c, r) => c + "," + r, idx = new Map(cells.map((p, i) => [key(p[0], p[1]), i])), D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const mc = cells.reduce((s, p) => s + p[0], 0) / 6, mr = cells.reduce((s, p) => s + p[1], 0) / 6;
    let root = 0, best = -1e9;
    cells.forEach(([c, r], i) => { const dg = D4.filter(([dc, dr]) => idx.has(key(c + dc, r + dr))).length, sc = dg - 0.05 * Math.hypot(c - mc, r - mr); if (sc > best) { best = sc; root = i; } });
    const faces = [], fid = new Map(), q = [root];
    const sq = (c, r) => [[c * a, r * a], [(c + 1) * a, r * a], [(c + 1) * a, (r + 1) * a], [c * a, (r + 1) * a]];
    fid.set(root, 0); faces.push({ poly: sq(...cells[root]), par: -1, cell: root });
    while (q.length) {
      const i = q.shift(), [c, r] = cells[i];
      for (const [dc, dr] of D4) {
        const j = idx.get(key(c + dc, r + dr)); if (j == null || fid.has(j)) continue;
        const hinge = dc === 1 ? [[(c + 1) * a, r * a], [(c + 1) * a, (r + 1) * a]] : dc === -1 ? [[c * a, r * a], [c * a, (r + 1) * a]]
          : dr === 1 ? [[c * a, (r + 1) * a], [(c + 1) * a, (r + 1) * a]] : [[c * a, r * a], [(c + 1) * a, r * a]];
        fid.set(j, faces.length); faces.push({ poly: sq(c + dc, r + dr), par: fid.get(i), hinge, ang: Math.PI / 2, cell: j }); q.push(j);
      }
    }
    return faces;
  }
  function polyFaces(kind, D) {
    if (kind === "box") { const { a, b, c } = D, A = a / 2, B = b / 2;
      return [{ poly: [[-A, -B], [A, -B], [A, B], [-A, B]], par: -1 },
        { poly: [[-A, B], [A, B], [A, B + c], [-A, B + c]], par: 0, hinge: [[-A, B], [A, B]], ang: Math.PI / 2 },
        { poly: [[-A, -B - c], [A, -B - c], [A, -B], [-A, -B]], par: 0, hinge: [[-A, -B], [A, -B]], ang: Math.PI / 2 },
        { poly: [[-A, -B - c - b], [A, -B - c - b], [A, -B - c], [-A, -B - c]], par: 2, hinge: [[-A, -B - c], [A, -B - c]], ang: Math.PI / 2 },
        { poly: [[-A - c, -B], [-A, -B], [-A, B], [-A - c, B]], par: 0, hinge: [[-A, -B], [-A, B]], ang: Math.PI / 2 },
        { poly: [[A, -B], [A + c, -B], [A + c, B], [A, B]], par: 0, hinge: [[A, -B], [A, B]], ang: Math.PI / 2 }]; }
    if (kind === "tri") { const { s, L: Ln } = D, S = s / 2, Z = Ln / 2, H = s * Math.sqrt(3) / 2;
      return [{ poly: [[-S, -Z], [S, -Z], [S, Z], [-S, Z]], par: -1 },
        { poly: [[S, -Z], [3 * S, -Z], [3 * S, Z], [S, Z]], par: 0, hinge: [[S, -Z], [S, Z]], ang: 2 * Math.PI / 3 },
        { poly: [[-3 * S, -Z], [-S, -Z], [-S, Z], [-3 * S, Z]], par: 0, hinge: [[-S, -Z], [-S, Z]], ang: 2 * Math.PI / 3 },
        { poly: [[-S, Z], [S, Z], [0, Z + H]], par: 0, hinge: [[-S, Z], [S, Z]], ang: Math.PI / 2 },
        { poly: [[-S, -Z], [S, -Z], [0, -Z - H]], par: 0, hinge: [[-S, -Z], [S, -Z]], ang: Math.PI / 2 }]; }
    // pyr
    const { a, h } = D, A = a / 2, m = Math.hypot(h, A), ang = Math.PI - Math.atan2(h, A);
    return [{ poly: [[-A, -A], [A, -A], [A, A], [-A, A]], par: -1 },
      { poly: [[-A, A], [A, A], [0, A + m]], par: 0, hinge: [[-A, A], [A, A]], ang }, { poly: [[-A, -A], [A, -A], [0, -A - m]], par: 0, hinge: [[-A, -A], [A, -A]], ang },
      { poly: [[A, -A], [A, A], [A + m, 0]], par: 0, hinge: [[A, -A], [A, A]], ang }, { poly: [[-A, -A], [-A, A], [-A - m, 0]], par: 0, hinge: [[-A, -A], [-A, A]], ang }];
  }
  // Нугаслан эвхэх мод: хүүхэд нүүр бүр эцгийнхээ хүрээнд «нугас» бүлэгтэй (локал x — нугасны тэнхлэг, +z — хүүхэд рүү)
  function buildHinged(faces) {
    const root = new T.Group(), fr = [], nodes = [], folds = [], meshes = [];
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    faces.forEach((f, i) => {
      let O = [0, 0], U = [1, 0];
      if (f.par >= 0) {
        let [p, q] = f.hinge, u = [q[0] - p[0], q[1] - p[1]]; const ul = Math.hypot(u[0], u[1]); u = [u[0] / ul, u[1] / ul];
        const c = f.poly.reduce((s, v) => [s[0] + v[0] / f.poly.length, s[1] + v[1] / f.poly.length], [0, 0]);
        if ((c[0] - p[0]) * -u[1] + (c[1] - p[1]) * u[0] < 0) { [p, q] = [q, p]; u = [-u[0], -u[1]]; }
        O = p; U = u;
      }
      const W = [-U[1], U[0]], th = Math.atan2(-U[1], U[0]); fr[i] = { O, U, W, th };
      let fold;
      if (f.par < 0) { fold = new T.Group(); root.add(fold); }
      else { const Pp = fr[f.par], pv = new T.Group(), d = [O[0] - Pp.O[0], O[1] - Pp.O[1]];
        pv.position.set(d[0] * Pp.U[0] + d[1] * Pp.U[1], 0, d[0] * Pp.W[0] + d[1] * Pp.W[1]); pv.rotation.y = th - Pp.th; nodes[f.par].add(pv);
        fold = new T.Group(); pv.add(fold); folds.push({ g: fold, ang: f.ang }); }
      nodes[i] = fold;
      const loc = f.poly.map((v) => { const d = [v[0] - O[0], v[1] - O[1]]; return [d[0] * U[0] + d[1] * U[1], d[0] * W[0] + d[1] * W[1]]; });
      const n = loc.length, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), ix = [];
      loc.forEach(([x, z], k) => { pos[k * 3] = x; pos[k * 3 + 2] = z; nor[k * 3 + 1] = 1; });
      for (let k = 1; k < n - 1; k++) ix.push(0, k, k + 1);
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.setAttribute("normal", new T.BufferAttribute(nor, 3)); geo.setIndex(ix);
      const mesh = new T.Mesh(geo, faceMats[i % faceMats.length]); mesh.castShadow = true; mesh.receiveShadow = true; fold.add(mesh); meshes.push(mesh);
      [0.007, -0.007].forEach((dy) => { const lp = new Float32Array(n * 3); loc.forEach(([x, z], k) => { lp[k * 3] = x; lp[k * 3 + 1] = dy; lp[k * 3 + 2] = z; });
        const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.BufferAttribute(lp, 3)); fold.add(new T.LineLoop(lg, edgeMat)); });
      f.poly.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); });
    });
    const rc = faces[0].poly.reduce((s, v) => [s[0] + v[0] / faces[0].poly.length, s[1] + v[1] / faces[0].poly.length], [0, 0]);
    return { root, meshes, flat: [(x0 + x1) / 2, (z0 + z1) / 2], fold: rc, ext: [x1 - x0, z1 - z0], upd(t) { for (const f of folds) f.g.rotation.x = -f.ang * t; } };
  }
  // Цилиндр: хажуу гадаргуу (тэгш өнцөгт 2πr × h) ороолт, суурь хоёр тойрог нугасаар
  function buildCyl(r, h) {
    const root = new T.Group(), NU = 48, NV = (NU + 1) * 2, pos = new Float32Array(NV * 3), nor = new Float32Array(NV * 3), ix = [];
    for (let i = 0; i < NU; i++) { const a = i * 2, b = a + 2; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const geo = new T.BufferGeometry(), pa = new T.BufferAttribute(pos, 3), na = new T.BufferAttribute(nor, 3); geo.setAttribute("position", pa); geo.setAttribute("normal", na); geo.setIndex(ix);
    const mesh = new T.Mesh(geo, faceMats[0]); mesh.frustumCulled = false; mesh.castShadow = true; root.add(mesh);
    const lp = new Float32Array(NV * 3), lg = new T.BufferGeometry(), la = new T.BufferAttribute(lp, 3); lg.setAttribute("position", la); const ln = new T.LineLoop(lg, edgeMat); ln.frustumCulled = false; root.add(ln);
    const caps = [1, -1].map((s, k) => { const pv = new T.Group(); pv.position.set(0, 0, s * h / 2); pv.rotation.y = s > 0 ? 0 : Math.PI; root.add(pv);
      const fg = new T.Group(); pv.add(fg); const cg = new T.CircleGeometry(r, 40); cg.rotateX(-Math.PI / 2);
      const cm = new T.Mesh(cg, faceMats[1 + k]); cm.position.set(0, 0, r); cm.castShadow = true; fg.add(cm);
      const cp = []; for (let i = 0; i < 48; i++) cp.push(new T.Vector3(Math.cos(i / 48 * TAU) * r, 0.007, Math.sin(i / 48 * TAU) * r));
      const cl = new T.LineLoop(new T.BufferGeometry().setFromPoints(cp), edgeMat); cl.position.set(0, 0, r); fg.add(cl); return fg; });
    return { root, flat: [0, 0], fold: [0, 0], ext: [TAU * r, h + 4 * r], upd(t) {
      const th = TAU * t, rho = th > 1e-4 ? TAU * r / th : 0;
      for (let i = 0; i <= NU; i++) { const s = (i / NU - 0.5) * TAU * r; let x = s, y = 0, nx = 0, ny = 1;
        if (rho) { const ps = s / rho; x = rho * Math.sin(ps); y = rho * (1 - Math.cos(ps)); nx = -Math.sin(ps); ny = Math.cos(ps); }
        for (let j = 0; j < 2; j++) { const k = (i * 2 + j) * 3; pos[k] = x; pos[k + 1] = y; pos[k + 2] = (j - 0.5) * h; nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = 0; } }
      for (let i = 0; i <= NU; i++) { const a = (i * 2) * 3, b = ((NU - i) * 2 + 1) * 3, k1 = i * 3, k2 = (NU + 1 + i) * 3; lp[k1] = pos[a]; lp[k1 + 1] = pos[a + 1] + 0.006; lp[k1 + 2] = pos[a + 2]; lp[k2] = pos[b]; lp[k2 + 1] = pos[b + 1] + 0.006; lp[k2 + 2] = pos[b + 2]; }
      pa.needsUpdate = na.needsUpdate = la.needsUpdate = true; geo.computeBoundingSphere();
      caps.forEach((fg) => (fg.rotation.x = -Math.PI / 2 * t)); } };
  }
  // Конус: хажуу гадаргуу — дугуйн сектор (өнцөг 2πr/l) конус болж ороогдоно; суурь тойрог нугасаар 180° эргэнэ
  function buildCone(r, h) {
    const root = new T.Group(), l = Math.hypot(r, h), th0 = TAU * r / l, NR = 8, NA = 44, NV = (NR + 1) * (NA + 1), pos = new Float32Array(NV * 3), ix = [];
    for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const a = i * (NA + 1) + j, b = a + NA + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const geo = new T.BufferGeometry(), pa = new T.BufferAttribute(pos, 3); geo.setAttribute("position", pa); geo.setIndex(ix); geo.computeVertexNormals();
    const mesh = new T.Mesh(geo, faceMats[5]); mesh.frustumCulled = false; mesh.castShadow = true; root.add(mesh);
    const NL = 2 * (NR + 1) + NA + 1, lp = new Float32Array(NL * 3), lg = new T.BufferGeometry(), la = new T.BufferAttribute(lp, 3); lg.setAttribute("position", la);
    const ln = new T.Line(lg, edgeMat); ln.frustumCulled = false; root.add(ln);
    const pv = new T.Group(); pv.rotation.y = Math.PI / 2; root.add(pv); const fg = new T.Group(); pv.add(fg);
    const cg = new T.CircleGeometry(r, 40); cg.rotateX(-Math.PI / 2); const cm = new T.Mesh(cg, faceMats[4]); cm.position.set(0, 0, r); cm.castShadow = true; fg.add(cm);
    const cp = []; for (let i = 0; i < 48; i++) cp.push(new T.Vector3(Math.cos(i / 48 * TAU) * r, 0.007, Math.sin(i / 48 * TAU) * r));
    const cl = new T.LineLoop(new T.BufferGeometry().setFromPoints(cp), edgeMat); cl.position.set(0, 0, r); fg.add(cl);
    const xmin = th0 / 2 > Math.PI / 2 ? -l + l * Math.cos(th0 / 2) : -l, zh = th0 / 2 > Math.PI / 2 ? l : l * Math.sin(th0 / 2);
    const P3 = (rho, psi, s, c, ax, o, k) => { const al = psi * TAU / ax; o[k] = -l * s + rho * s * Math.cos(al); o[k + 1] = l * c - rho * c; o[k + 2] = rho * s * Math.sin(al); };
    return { root, l, th0, flat: [(xmin + 2 * r) / 2, 0], fold: [-r, 0], ext: [2 * r - xmin, 2 * Math.max(zh, r)], upd(t) {
      const ax = lerp(TAU, th0, t), s = ax / TAU, c = Math.sqrt(Math.max(0, 1 - s * s));
      for (let i = 0; i <= NR; i++) for (let j = 0; j <= NA; j++) P3(l * i / NR, (j / NA - 0.5) * th0, s, c, ax, pos, (i * (NA + 1) + j) * 3);
      let k = 0; for (let i = 0; i <= NR; i++, k += 3) P3(l * i / NR, -th0 / 2, s, c, ax, lp, k);
      for (let j = 0; j <= NA; j++, k += 3) P3(l, (j / NA - 0.5) * th0, s, c, ax, lp, k);
      for (let i = NR; i >= 0; i--, k += 3) P3(l * i / NR, th0 / 2, s, c, ax, lp, k);
      for (let q = 1; q < NL * 3; q += 3) lp[q] += 0.006;
      pa.needsUpdate = la.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
      fg.rotation.x = -Math.PI * t; } };
  }
  // Бөмбөрцөг: яг дэлгээсгүй — 8 «дэлбээ» (гор) экватороор холбогдсон, тэнцүү талбайт (синусоид) ойролцоолол
  function buildSph(R) {
    const root = new T.Group(), N = 8, NW = 4, NL = 16, PG = (NW + 1) * (NL + 1), NV = N * PG, pos = new Float32Array(NV * 3), colA = new Float32Array(NV * 3), ix = [];
    const ca = X.col("#f472b6"), cb = X.col("#fde68a");
    for (let k = 0; k < N; k++) { for (let i = 0; i < NW; i++) for (let j = 0; j < NL; j++) { const a = k * PG + i * (NL + 1) + j, b = a + NL + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
      const cc = k % 2 ? cb : ca; for (let q = 0; q < PG; q++) { const o = (k * PG + q) * 3; colA[o] = cc.r; colA[o + 1] = cc.g; colA[o + 2] = cc.b; } }
    const geo = new T.BufferGeometry(), pa = new T.BufferAttribute(pos, 3); geo.setAttribute("position", pa); geo.setAttribute("color", new T.BufferAttribute(colA, 3)); geo.setIndex(ix);
    const mesh = new T.Mesh(geo, gore2); mesh.frustumCulled = false; mesh.castShadow = true; root.add(mesh);
    const NS = N * 2 * NL * 2, lp = new Float32Array(NS * 3), lg = new T.BufferGeometry(), la = new T.BufferAttribute(lp, 3); lg.setAttribute("position", la);
    const ln = new T.LineSegments(lg, edgeMat); ln.frustumCulled = false; root.add(ln);
    return { root, flat: [0, 0], fold: [0, 0], ext: [TAU * R, Math.PI * R], upd(t) {
      for (let k = 0; k < N; k++) { const lk = (k + 0.5 - N / 2) * TAU / N;
        for (let i = 0; i <= NW; i++) for (let j = 0; j <= NL; j++) {
          const ph = -Math.PI / 2 + Math.PI * j / NL, eta = -1 + 2 * i / NW, c = Math.cos(ph), le = lk + eta * Math.PI / N * lerp(c, 1, t), o = (k * PG + i * (NL + 1) + j) * 3;
          if (t < 1e-3) { pos[o] = R * le; pos[o + 1] = 0; pos[o + 2] = R * ph; continue; }
          const rho = R / t, a = le * t, b = ph * t, Ex = rho * Math.sin(a), Ey = rho * (1 - Math.cos(a)), dm = rho * (1 - Math.cos(b));
          pos[o] = Ex - Math.sin(a) * dm; pos[o + 1] = Ey + Math.cos(a) * dm; pos[o + 2] = rho * Math.sin(b);
        } }
      let q = 0; for (let k = 0; k < N; k++) for (const i of [0, NW]) for (let j = 0; j < NL; j++) for (const jj of [j, j + 1]) { const o = (k * PG + i * (NL + 1) + jj) * 3; lp[q++] = pos[o]; lp[q++] = pos[o + 1] + 0.006; lp[q++] = pos[o + 2]; }
      pa.needsUpdate = la.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere(); } };
  }
  function disposeTree(o) { o.traverse((m) => m.geometry?.dispose?.()); o.parent?.remove(o); }
  function cubeCells() { if (quiz) return quiz.cells; return NETS[+X.p.net] || NETS[4]; }
  function buildNet() {
    if (net) disposeTree(net.root);
    const k = X.p.solid, D = FD[k];
    net = k === "cube" ? buildHinged(cubeFaces(orient(cubeCells()), D.a)) : k === "cyl" ? buildCyl(D.r, D.h) : k === "cone" ? buildCone(D.r, D.h) : k === "sph" ? buildSph(D.r) : buildHinged(polyFaces(k, D));
    foldG.add(net.root); markQuiz(); placeNet();
  }
  // урт тал нь x тэнхлэгийн дагуу байхаар эргүүлнэ
  function orient(cells) { const w = Math.max(...cells.map((p) => p[0])), h = Math.max(...cells.map((p) => p[1])); return h > w ? cells.map(([c, r]) => [r, c]) : cells; }
  function placeNet() {
    if (!net) return; const t = foldT, e = ease(t);
    net.upd(t); net.root.position.set(-lerp(net.flat[0], net.fold[0], e), 0.03, -lerp(net.flat[1], net.fold[1], e));
  }
  function rollFaces(cells) { // шоог дэлгээсээр өнхрүүлэхэд нүд бүрд буух талын дугаар (0–5)
    const key = (c, r) => c + "," + r, idx = new Map(cells.map((p, i) => [key(p[0], p[1]), i])), face = new Array(cells.length).fill(null);
    face[0] = { dn: 0, up: 1, px: 2, nx: 3, pz: 4, nz: 5 }; const q = [0];
    while (q.length) { const i = q.shift(), o = face[i], [c, r] = cells[i];
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = idx.get(key(c + dc, r + dr)); if (j == null || face[j]) continue;
        face[j] = dc === 1 ? { dn: o.px, nx: o.dn, up: o.nx, px: o.up, pz: o.pz, nz: o.nz } : dc === -1 ? { dn: o.nx, px: o.dn, up: o.px, nx: o.up, pz: o.pz, nz: o.nz }
          : dr === 1 ? { dn: o.pz, nz: o.dn, up: o.nz, pz: o.up, px: o.px, nx: o.nx } : { dn: o.nz, pz: o.dn, up: o.pz, nz: o.up, px: o.px, nx: o.nx }; q.push(j); } }
    return face.map((f) => f.dn);
  }
  const canon = (cells) => { let best = null; for (let s = 0; s < 8; s++) { let p = cells.map(([c, r]) => { let x = c, y = r; if (s & 4) [x, y] = [y, x]; if (s & 1) x = -x; if (s & 2) y = -y; return [x, y]; });
    const mx = Math.min(...p.map((a) => a[0])), my = Math.min(...p.map((a) => a[1])); const k = JSON.stringify(p.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[0] - b[0] || a[1] - b[1])); if (best == null || k < best) best = k; } return best; };
  function hexominoes() { // 35 чөлөөт гексомино (6 нүдтэй дүрс)
    if (hexo) return hexo; let sh = new Set([JSON.stringify([[0, 0]])]);
    for (let k = 1; k < 6; k++) { const nx = new Set(); for (const s of sh) { const c = JSON.parse(s); for (const [x, y] of c) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (c.some((p) => p[0] === x + dx && p[1] === y + dy)) continue; nx.add(canon(c.concat([[x + dx, y + dy]]))); } } sh = nx; }
    return (hexo = [...sh].map((s) => JSON.parse(s)));
  }
  const qAnc = X.add(new T.Object3D()), qLab = X.label("давхцсан тал", qAnc, { cls: "hot" }); qLab.show(false);
  function markQuiz() {
    qLab.show(false);
    if (!net?.meshes || X.p.solid !== "cube") return;
    net.meshes.forEach((m, i) => (m.material = faceMats[i % faceMats.length]));
    if (!quiz || quiz.ans == null || quiz.valid || foldT < 0.98) return;
    // эвхсэний дараа давхцсан нүүрийг улаанаар
    const cells = orient(quiz.cells), faces = cubeFaces(cells, 1), order = faces.map((f) => f.cell), fc = rollFaces(order.map((i) => cells[i])), cnt = {};
    fc.forEach((f) => (cnt[f] = (cnt[f] || 0) + 1)); let first = null; fc.forEach((f, i) => { if (cnt[f] > 1) { net.meshes[i].material = redMat; first ??= net.meshes[i]; } });
    if (first) { first.geometry.computeBoundingBox(); const v = new T.Vector3(); first.geometry.boundingBox.getCenter(v); first.updateWorldMatrix(true, false); first.localToWorld(v); qAnc.position.copy(v); qLab.show(true); }
  }

  /* ---- огтлол ---- */
  function cutDims() { const D = FD[X.p.solid], o = {}; for (const k in D) o[k] = D[k] * CS; return o; }
  function makeCutSolid() {
    if (cs) { disposeTree(cs.g); cs.mat.dispose(); cs.em.dispose(); }
    const k = X.p.solid, D = cutDims(), g = new T.Group(); cutG.add(g);
    const mat = K.own(SCOL[k], { op: 0.32, side: 2, r: 0.4 }), em = K.lmat("#1e293b"); mat.depthWrite = false;
    let V = null, F = null, H, geo, apex = null;
    if (k === "cube" || k === "box") { const a = D.a, b = k === "cube" ? D.a : D.b, c = k === "cube" ? D.a : D.c; H = c;
      V = []; for (let i = 0; i < 8; i++) V.push([(i & 1 ? 0.5 : -0.5) * a, i & 2 ? c : 0, (i & 4 ? 0.5 : -0.5) * b]);
      F = [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]]; }
    else if (k === "tri") { const s = D.s, Z = D.L / 2; H = s * Math.sqrt(3) / 2;
      V = [[-s / 2, 0, -Z], [s / 2, 0, -Z], [0, H, -Z], [-s / 2, 0, Z], [s / 2, 0, Z], [0, H, Z]]; F = [[0, 1, 2], [3, 5, 4], [0, 3, 4, 1], [1, 4, 5, 2], [2, 5, 3, 0]]; }
    else if (k === "pyr") { const A = D.a / 2; H = D.h; V = [[-A, 0, -A], [A, 0, -A], [A, 0, A], [-A, 0, A], [0, H, 0]]; F = [[0, 1, 2, 3], [0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]; apex = V[4]; }
    else if (k === "cyl") { H = D.h; geo = new T.CylinderGeometry(D.r, D.r, H, 56, 1).translate(0, H / 2, 0); }
    else if (k === "cone") { H = D.h; geo = new T.ConeGeometry(D.r, H, 56, 1).translate(0, H / 2, 0); apex = [0, H, 0]; }
    else { H = 2 * D.r; geo = new T.SphereGeometry(D.r, 44, 30).translate(0, D.r, 0); }
    // Цилиндр, конусын огтлолыг 360 талт призм/пирамидаар орлуулж ЯГ бодно (орой, шулуун тал хурц гарна). Олон өнцөгтийн талбай тойргийнхтой
    // тэнцүү байхаар радиусыг засдаг тул тойрог, эллипс огтлолын талбай πr², πab-тай яг таарна. Бөмбөрцгийн огтлолыг томьёогоор (section дотор).
    let PV = null, PE = null;
    if (k === "cyl" || k === "cone") { const NS = 360, rr = D.r * Math.sqrt((TAU / NS) / Math.sin(TAU / NS)); PV = []; PE = [];
      for (let i = 0; i < NS; i++) PV.push([Math.cos(i / NS * TAU) * rr, 0, Math.sin(i / NS * TAU) * rr]);
      if (k === "cyl") { for (let i = 0; i < NS; i++) PV.push([PV[i][0], H, PV[i][2]]); for (let i = 0; i < NS; i++) PE.push([i, (i + 1) % NS], [NS + i, NS + (i + 1) % NS], [i, NS + i]); }
      else { PV.push([0, H, 0]); for (let i = 0; i < NS; i++) PE.push([i, (i + 1) % NS], [i, NS]); } }
    let E = null;
    if (V) { const ix = []; F.forEach((f) => { for (let q = 1; q < f.length - 1; q++) ix.push(f[0], f[q], f[q + 1]); });
      geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(new Float32Array(V.flat()), 3)); geo.setIndex(ix); geo.computeVertexNormals();
      const es = new Set(); E = []; F.forEach((f) => f.forEach((a, q) => { const b = f[(q + 1) % f.length], key = Math.min(a, b) + "-" + Math.max(a, b); if (!es.has(key)) { es.add(key); E.push([a, b]); } }));
      const lp = []; E.forEach(([a, b]) => lp.push(...V[a], ...V[b])); const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.BufferAttribute(new Float32Array(lp), 3)); g.add(new T.LineSegments(lg, em)); }
    else { const circ = (y, r) => { const p = []; for (let i = 0; i < 64; i++) p.push(new T.Vector3(Math.cos(i / 64 * TAU) * r, y, Math.sin(i / 64 * TAU) * r)); g.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(p), em)); };
      if (k === "cyl") { circ(0, D.r); circ(H, D.r); } else if (k === "cone") circ(0, D.r); else circ(D.r, D.r); }
    const mesh = new T.Mesh(geo, mat); mesh.renderOrder = 1; g.add(mesh);
    cs = { g, k, D, V, F, E, PV, PE, H, C: [0, H / 2, 0], apex, mat, em, Rb: k === "sph" ? D.r : Math.hypot(...(V ? V.reduce((m, v) => [Math.max(m[0], Math.abs(v[0])), Math.max(m[1], Math.abs(v[1] - H / 2)), Math.max(m[2], Math.abs(v[2]))], [0, 0, 0]) : [D.r, H / 2, D.r])) };
    applyClip();
  }
  const planeM = new T.Mesh(new T.PlaneGeometry(1, 1), (() => { const m = K.own("#7c3aed", { op: 0.16, side: 2 }); return m; })());
  planeM.renderOrder = 3; cutG.add(planeM);
  const pbord = new T.LineLoop(new T.BufferGeometry().setFromPoints([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([x, y]) => new T.Vector3(x, y, 0))), K.lmat("#7c3aed")); planeM.add(pbord);
  const CAP = 400, sPos = new Float32Array((CAP + 1) * 3), sIdx = new Uint16Array(CAP * 3), sGeo = new T.BufferGeometry(), sPa = new T.BufferAttribute(sPos, 3), sIa = new T.BufferAttribute(sIdx, 1);
  sGeo.setAttribute("position", sPa); sGeo.setIndex(sIa); const sNor = new Float32Array((CAP + 1) * 3), sNa = new T.BufferAttribute(sNor, 3); sGeo.setAttribute("normal", sNa);
  const secM = new T.Mesh(sGeo, K.own("#f43f5e", { side: 2, e: "#be123c", ei: 0.55, r: 0.5, po: -2 })); secM.renderOrder = 4; secM.frustumCulled = false; cutG.add(secM);
  const oPos = new Float32Array(CAP * 3), oGeo = new T.BufferGeometry(), oPa = new T.BufferAttribute(oPos, 3); oGeo.setAttribute("position", oPa);
  const secL = new T.LineLoop(oGeo, K.lmat("#881337")); secL.frustumCulled = false; secL.renderOrder = 5; cutG.add(secL);
  const anchor = new T.Object3D(); cutG.add(anchor); const lab = X.label("", anchor, { cls: "hot" });
  const clipPlane = new T.Plane(new T.Vector3(0, -1, 0), 0);
  function applyClip() { if (!cs) return; const on = !!X.p.clip && X.p.show === "cut"; for (const m of [cs.mat, cs.em]) { m.clippingPlanes = on ? [clipPlane] : null; m.needsUpdate = true; } }
  const nrm = () => { const a = X.p.al * D2R, f = X.p.ph * D2R; return [Math.sin(a) * Math.cos(f), Math.cos(a), Math.sin(a) * Math.sin(f)]; };
  function basis(n) { const ref = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], e1 = v3.norm(v3.cross(ref, n)), e2 = v3.cross(n, e1); return [e1, e2]; }
  // section(n, dU) → {P: [[x,y,z]], uv, area, name, ok} — огтлолын олон өнцөгт (локал координат)
  function section(n, dU) {
    if (!cs) return null; const C = cs.C, c = v3.dot(n, C) + dU, [e1, e2] = basis(n), O = [C[0] + n[0] * dU, C[1] + n[1] * dU, C[2] + n[2] * dU];
    let P = [], exact = null; const VV = cs.V || cs.PV, EE = cs.E || cs.PE;
    if (VV) {
      const NVv = VV.length, sd = new Float64Array(NVv), on = new Uint8Array(NVv); // орой бүрийн хавтгай хүртэлх тэмдэгт зай; хавтгай дээрх оройг нэг л удаа авна
      for (let i = 0; i < NVv; i++) { const q = VV[i]; sd[i] = n[0] * q[0] + n[1] * q[1] + n[2] * q[2] - c; if (Math.abs(sd[i]) < 1e-9) { on[i] = 1; P.push(q); } }
      // ирмэг хавтгайг огтлох цэг (үзүүр нь хавтгай дээр байвал завсрын хуурамч цэг үүсгэхгүй)
      for (const [i, j] of EE) { if (on[i] || on[j] || sd[i] * sd[j] >= 0) continue; const A = VV[i], B = VV[j], t = sd[i] / (sd[i] - sd[j]); P.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]); }
      if (P.length < 3) return null;
      const m = [0, 0, 0]; for (const p of P) { m[0] += p[0] / P.length; m[1] += p[1] / P.length; m[2] += p[2] / P.length; }
      const srt = P.map((p) => { const x = p[0] - m[0], y = p[1] - m[1], z = p[2] - m[2]; return [Math.atan2(x * e2[0] + y * e2[1] + z * e2[2], x * e1[0] + y * e1[1] + z * e1[2]), p]; }).sort((p, q) => p[0] - q[0]);
      P = []; for (const [, p] of srt) { const q = P[P.length - 1]; if (!q || (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2 > 1e-12) P.push(p); } // давхардсан (оройн дэргэдэх) цэгийг нэгтгэнэ
      if (P.length > 1) { const p = P[0], q = P[P.length - 1]; if ((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2 <= 1e-12) P.pop(); }
      if (P.length > 3) { // нэг шулуун дээр орших илүү оройг хасна
        const K = [], N0 = P.length; for (let i = 0; i < N0; i++) { const a = P[(i + N0 - 1) % N0], b = P[i], d2 = P[(i + 1) % N0], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d2[0] - b[0], d2[1] - b[1], d2[2] - b[2]], cr = v3.cross(u, w);
          if (Math.hypot(cr[0], cr[1], cr[2]) > 1e-7 * Math.hypot(u[0], u[1], u[2]) * Math.hypot(w[0], w[1], w[2])) K.push(b); }
        if (K.length >= 3) P = K; }
      if (P.length < 3) return null;
    } else { // бөмбөрцөг: төвөөс d зайд огтлол — r = √(R² − d²) радиустай дугуй
      const R = cs.D.r, r2 = R * R - dU * dU; if (r2 <= 1e-9) return null; const rho = Math.sqrt(r2); exact = Math.PI * r2;
      for (let k = 0; k < 128; k++) { const a = k / 128 * TAU, cu = Math.cos(a) * rho, cv = Math.sin(a) * rho; P.push([O[0] + e1[0] * cu + e2[0] * cv, O[1] + e1[1] * cu + e2[1] * cv, O[2] + e1[2] * cu + e2[2] * cv]); }
    }
    const uv = P.map((p) => { const d = [p[0] - O[0], p[1] - O[1], p[2] - O[2]]; return [v3.dot(d, e1), v3.dot(d, e2)]; });
    let area = 0; for (let i = 0; i < uv.length; i++) { const [x1, y1] = uv[i], [x2, y2] = uv[(i + 1) % uv.length]; area += x1 * y2 - x2 * y1; }
    area = exact ?? Math.abs(area) / 2; if (area < 1e-5) return null;
    return { P, uv, area, n, c, name: classify(P, uv, n, c) };
  }
  function classify(P, uv, n, c) {
    const k = cs.k, al = Math.acos(clamp(n[1], -1, 1)) / D2R, sides = uv.map((p, i) => Math.hypot(uv[(i + 1) % uv.length][0] - p[0], uv[(i + 1) % uv.length][1] - p[1]));
    if (cs.V) { const m = uv.length, eq = (a, b) => Math.abs(a - b) < 1e-3 * Math.max(a, b, 1e-6), allEq = sides.every((s) => eq(s, sides[0]));
      const vec = (i) => [uv[(i + 1) % m][0] - uv[i][0], uv[(i + 1) % m][1] - uv[i][1]], dotv = (a, b) => a[0] * b[0] + a[1] * b[1], crs = (a, b) => a[0] * b[1] - a[1] * b[0];
      const right = (i) => Math.abs(dotv(vec(i), vec((i + 1) % m))) < 1e-3 * sides[i] * sides[(i + 1) % m];
      if (m === 3) { if (allEq) return "Зөв гурвалжин"; if ([0, 1, 2].some(right)) return "Тэгш өнцөгт гурвалжин"; if (eq(sides[0], sides[1]) || eq(sides[1], sides[2]) || eq(sides[0], sides[2])) return "Адил хажуут гурвалжин"; return "Гурвалжин"; }
      if (m === 4) { const allR = [0, 1, 2, 3].every(right), par = (i) => Math.abs(crs(vec(i), vec(i + 2))) < 1e-3 * sides[i] * sides[(i + 2) % m];
        if (allR) return allEq ? "Квадрат" : "Тэгш өнцөгт"; if (par(0) && par(1)) return allEq ? "Ромб" : "Параллелограмм"; if (par(0) || par(1)) return "Трапец"; return "Дөрвөн өнцөгт"; }
      if (m === 5) return "Таван өнцөгт"; if (m === 6) return allEq ? "Зөв зургаан өнцөгт" : "Зургаан өнцөгт"; return m + " өнцөгт"; }
    const onBase = P.some((p) => p[1] < 0.004 || p[1] > cs.H - 0.004);
    if (k === "sph") return "Дугуй (тойрог)";
    if (k === "cyl") { if (al < 0.05) return "Дугуй (тойрог)"; if (al > 89.95) return "Тэгш өнцөгт"; return onBase ? "Эллипсийн хэсэг" : "Эллипс"; }
    const gam = Math.atan2(cs.H, cs.D.r) / D2R, thruApex = Math.abs(v3.dot(n, cs.apex) - c) < 0.012;
    if (thruApex && al > gam) return "Адил хажуут гурвалжин"; if (al < 0.05) return "Дугуй (тойрог)";
    if (Math.abs(al - gam) < PARTOL) return "Параболын сегмент"; if (al < gam) return onBase ? "Эллипсийн хэсэг" : "Эллипс"; return "Гиперболын сегмент";
  }
  function updCut() {
    if (!cs) return; const n = nrm(), dU = X.p.d / CM, C = cs.C, O = [C[0] + n[0] * dU, C[1] + n[1] * dU, C[2] + n[2] * dU], show = X.p.show === "cut";
    planeM.position.set(...O); planeM.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(...n)); const S = cs.Rb * 2.1; planeM.scale.set(S, S, 1);
    planeM.visible = show && !X.p.clip;
    const wp = new T.Vector3(O[0] + cutG.position.x, O[1], O[2] + cutG.position.z); clipPlane.normal.set(-n[0], -n[1], -n[2]); clipPlane.constant = n[0] * wp.x + n[1] * wp.y + n[2] * wp.z;
    sec = show ? section(n, dU) : null;
    const m = sec ? Math.min(CAP, sec.P.length) : 0;
    if (m) { const cen = sec.P.reduce((s, p) => [s[0] + p[0] / m, s[1] + p[1] / m, s[2] + p[2] / m], [0, 0, 0]);
      sPos[0] = cen[0]; sPos[1] = cen[1]; sPos[2] = cen[2];
      for (let i = 0; i < m; i++) { sPos[3 + i * 3] = sec.P[i][0]; sPos[4 + i * 3] = sec.P[i][1]; sPos[5 + i * 3] = sec.P[i][2]; oPos[i * 3] = sec.P[i][0]; oPos[i * 3 + 1] = sec.P[i][1]; oPos[i * 3 + 2] = sec.P[i][2];
        sIdx[i * 3] = 0; sIdx[i * 3 + 1] = 1 + i; sIdx[i * 3 + 2] = 1 + ((i + 1) % m); }
      for (let i = 0; i <= m; i++) { sNor[i * 3] = n[0]; sNor[i * 3 + 1] = n[1]; sNor[i * 3 + 2] = n[2]; }
      const top = sec.P.reduce((a, p) => (p[1] > a[1] ? p : a), sec.P[0]); anchor.position.set(lerp(cen[0], top[0], 0.6), top[1] + 0.12, lerp(cen[2], top[2], 0.6));
      lab.set(`${sec.name} · S = ${fx(sec.area * CM * CM, 1)} см²`); }
    sGeo.setDrawRange(0, m * 3); oGeo.setDrawRange(0, m); sPa.needsUpdate = sIa.needsUpdate = sNa.needsUpdate = oPa.needsUpdate = true;
    secM.visible = secL.visible = !!m; lab.show(!!m);
    if (sec) { if (cs.k === "cube") seenC.add(sec.P.length); if (cs.k === "cone") seenK.add(sec.name.split(" ")[0]);
      if (seenC.size >= 4 || [3, 5, 6].every((q) => seenC.has(q))) X.step(3); if (seenK.size >= 3) X.step(4); }
  }

  /* ---- самбар ---- */
  function dims(k, D, s = 1) { const c = (v) => fx(v * CM * s, 1) + " см";
    return k === "cube" ? `a = ${c(D.a)}` : k === "box" ? `a = ${c(D.a)}, b = ${c(D.b)}, c = ${c(D.c)}` : k === "tri" ? `суурийн тал ${c(D.s)}, урт ${c(D.L)}` : k === "pyr" ? `a = ${c(D.a)}, h = ${c(D.h)}`
      : k === "sph" ? `R = ${c(D.r)}` : `r = ${c(D.r)}, h = ${c(D.h)}`; }
  function surf(k, D) { // [томьёо, талбай (нэгж²)]
    if (k === "cube") return ["S = 6a²", 6 * D.a * D.a]; if (k === "box") return ["S = 2(ab + bc + ac)", 2 * (D.a * D.b + D.b * D.c + D.a * D.c)];
    if (k === "tri") return ["S = 3·s·L + 2·(√3/4)s²", 3 * D.s * D.L + Math.sqrt(3) / 2 * D.s * D.s];
    if (k === "pyr") { const m = Math.hypot(D.h, D.a / 2); return ["S = a² + 4·(½·a·m),  m = √(h² + (a/2)²)", D.a * D.a + 2 * D.a * m]; }
    if (k === "cyl") return ["S = 2πr² + 2πrh", TAU * D.r * (D.r + D.h)]; if (k === "cone") { const l = Math.hypot(D.r, D.h); return ["S = πr² + πrl,  l = √(r² + h²)", Math.PI * D.r * (D.r + l)]; }
    return ["S = 4πR²", 4 * Math.PI * D.r * D.r];
  }
  const VEF = { cube: [8, 12, 6], box: [8, 12, 6], tri: [6, 9, 5], pyr: [5, 8, 5] };
  function drawBoard() {
    const k = X.p.solid, D = FD[k];
    board.draw((c, W, H) => {
      c.fillStyle = "#fbfdff"; c.fillRect(0, 0, W, H); c.fillStyle = "#7c3aed"; c.fillRect(0, 0, W, 96);
      const line = (s, y, px = 46, col = "#0f172a", w = 700) => txt(c, s, 36, y, px, col, "left", w), head = (s) => txt(c, s, 36, 50, 54, "#ffffff", "left", 800);
      if (X.p.show === "fold") {
        head(quiz ? `Сорил №${qn}: кубын дэлгээс мөн үү?` : k === "cube" ? `Кубын дэлгээс №${+X.p.net + 1} (11-ээс)` : NMG[k] + " дэлгээс");
        let y = 162;
        if (quiz) {
          line("Энэ 6 дөрвөлжинг эвхэхэд куб болох уу?", y); y += 76;
          if (quiz.ans == null) { line("«Тийм» эсвэл «Үгүй» товчоор хариул.", y, 44, "#475569"); y += 70; }
          else { const ok = quiz.ans === quiz.valid; line(ok ? "✓ Зөв хариулт!" : "✗ Буруу хариулт.", y, 58, ok ? "#16a34a" : "#dc2626", 800); y += 76;
            (quiz.valid ? ["6 тал бүгд өөр байрлалд —", "кубын 11 дэлгээсийн нэг."] : ["Эвхэхэд зарим тал давхцаж", "(улаан), куб битүү болохгүй."]).forEach((s) => { line(s, y, 42, "#334155"); y += 58; }); }
          line(`Оноо: ${qok} / ${qn}`, H - 50, 50, "#7c3aed", 800);
        } else {
          const [fm, s] = surf(k, D);
          if (VEF[k]) { const [v, e, f] = VEF[k]; line(`F = ${f} тал,  V = ${v} орой,  E = ${e} ирмэг`, y, 44); y += 72; line(`V − E + F = ${v} − ${e} + ${f} = ${v - e + f}`, y, 52, "#7c3aed", 800); y += 76; }
          else { (k === "cyl" ? ["Хажуу: тэгш өнцөгт 2πr × h", "Суурь: 2 тойрог"] : k === "cone" ? ["Хажуу гадаргуу — сектор", `θ = 360°·r/l = ${fx(360 * D.r / Math.hypot(D.r, D.h), 1)}°`] : ["Яг дэлгээс байхгүй: 8 дэлбээ", "(тэнцүү талбайт ойролцоолол)"]).forEach((q, i) => { line(q, y, 44, i ? "#7c3aed" : "#0f172a", i ? 800 : 700); y += 70; }); }
          fm.split(",  ").forEach((q, i) => { txt(c, i ? q : `${q};  ${dims(k, D)}`, 36, y, 42, "#334155", "left", 700, k === "cube" ? 800 : W - 72); y += 60; });
          line(`S = ${fx(s * CM * CM, 1)} см²`, y + 6, 54, "#0f172a", 800);
          line(`Эвхэлт: ${Math.round(foldT * 100)} %`, H - 46, 40, "#64748b");
        }
        if (k === "cube") { const cells = orient(cubeCells()), cw = Math.max(...cells.map((p) => p[0])) + 1, ch = Math.max(...cells.map((p) => p[1])) + 1, sz = Math.min(330 / cw, 300 / ch), ox = W - 44 - cw * sz, oy = H - 50 - ch * sz;
          cells.forEach(([cc, r], i) => { c.fillStyle = FCOL[i % FCOL.length]; c.fillRect(ox + cc * sz, oy + r * sz, sz, sz); c.strokeStyle = "#1e293b"; c.lineWidth = 4; c.strokeRect(ox + cc * sz, oy + r * sz, sz, sz); }); }
      } else {
        head(sec ? "Огтлол: " + sec.name : "Огтлол алга");
        const Dc = cutDims(), gam = Math.atan2(cutDims().h || 1, cutDims().r || 1) / D2R; let y = 162;
        line(NM[k] + ":", y, 42, "#334155"); y += 60; line(dims(k, Dc), y, 40, "#334155"); y += 72;
        line(`α = ${fx(X.p.al, 1)}°,  φ = ${fx(X.p.ph, 0)}°`, y, 44); y += 64; line(`d = ${fx(X.p.d, 1)} см`, y, 44); y += 82;
        if (sec) { line(`S = ${fx(sec.area * CM * CM, 1)} см²`, y, 58, "#be123c", 800); y += 76;
          if (cs.V) line(`${sec.P.length} орой — ${sec.P.length} талыг огтолсон`, y, 38, "#475569");
          else if (cs.k === "cone") line(`γ = ${fx(gam, 1)}°  ⇒  α ${X.p.al < gam - PARTOL ? "<" : X.p.al > gam + PARTOL ? ">" : "≈"} γ`, y, 40, "#475569");
          else if (cs.k === "sph") line(`r = √(R² − d²) = ${fx(Math.sqrt(Math.max(0, cs.D.r ** 2 - (X.p.d / CM) ** 2)) * CM, 1)} см`, y, 38, "#475569");
          const bx = W - 500, by = 120, bw = 466, bh = H - 150; c.fillStyle = "#f1f5f9"; rrect(c, bx, by, bw, bh, 18); c.fill();
          txt(c, "Жинхэнэ хэлбэр", bx + bw / 2, by + 34, 34, "#64748b", "center", 700);
          const us = sec.uv.map((p) => p[0]), vs = sec.uv.map((p) => p[1]), u0 = Math.min(...us), u1 = Math.max(...us), w0 = Math.min(...vs), w1 = Math.max(...vs);
          const sc = Math.min((bw - 120) / Math.max(1e-6, u1 - u0), (bh - 150) / Math.max(1e-6, w1 - w0)), cx = bx + bw / 2, cy = by + 66 + (bh - 66) / 2;
          const map = ([u, v]) => [cx + (u - (u0 + u1) / 2) * sc, cy - (v - (w0 + w1) / 2) * sc];
          c.beginPath(); sec.uv.forEach((p, i) => { const [x, yy] = map(p); i ? c.lineTo(x, yy) : c.moveTo(x, yy); }); c.closePath();
          c.fillStyle = "rgba(244,63,94,.35)"; c.fill(); c.strokeStyle = "#be123c"; c.lineWidth = 5; c.stroke();
          if (cs.V) sec.uv.forEach((p, i) => { const q = sec.uv[(i + 1) % sec.uv.length], [x1, y1] = map(p), [x2, y2] = map(q), L2 = Math.hypot(q[0] - p[0], q[1] - p[1]) * CM;
            const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, ox = mx - cx, oy = my - cy, ol = Math.hypot(ox, oy) || 1; txt(c, fx(L2, 1), mx + ox / ol * 36, my + oy / ol * 26, 32, "#1e293b", "center", 800); });
        } else { line("α эсвэл d-г өөрчилж", y, 40, "#64748b"); line("биеттэй огтлолцуул.", y + 56, 40, "#64748b"); }
      }
    });
  }

  /* ---- үйл ажиллагаа ---- */
  function setShow() {
    const cut = X.p.show === "cut";
    foldG.visible = !cut; cutG.visible = cut;
    K.vis(ALLP, cut ? ["solid", "show", "pre", "al", "ph", "d", "clip"] : X.p.solid === "cube" ? ["solid", "show", "net", "fold"] : ["solid", "show", "fold"]);
    X.act("fold", { disabled: cut }); X.act("yes", { disabled: cut }); X.act("no", { disabled: cut });
    X.view(cut ? VC[0] : VF[0], cut ? VC[1] : VF[1]);
    applyClip(); updCut(); drawBoard();
  }
  function rebuild() { buildNet(); makeCutSolid(); updCut(); drawBoard(); }
  function setFold(t) { foldT = clamp(t, 0, 1); placeNet(); X.setParam("fold", Math.round(foldT * 100)); markQuiz(); }
  function newQuiz() {
    if (X.p.solid !== "cube") X.setParam("solid", "cube");
    if (X.p.show !== "fold") { X.setParam("show", "fold"); }
    const want = rq() < 0.5, all = hexominoes(), pool = all.filter((c) => (new Set(rollFaces(c)).size === 6) === want);
    let cells = pool[Math.floor(rq() * pool.length)];
    const s = Math.floor(rq() * 8); cells = cells.map(([c, r]) => { let x = c, y = r; if (s & 4) [x, y] = [y, x]; if (s & 1) x = -x; if (s & 2) y = -y; return [x, y]; });
    const mx = Math.min(...cells.map((p) => p[0])), my = Math.min(...cells.map((p) => p[1])); cells = cells.map(([x, y]) => [x - mx, y - my]);
    qn++; quiz = { cells, valid: want, ans: null }; foldT = 0; foldTo = null; X.result(null); rebuild(); setShow(); setFold(0);
  }
  // хамтрагчийн сорил: яг 6 нүдтэй холбоост гексомино байх ёстой; «дэлгээс мөн эсэх»-ийг өөрсдөө дахин тооцно
  function cleanQuiz(q) {
    if (!q || typeof q !== "object" || !Array.isArray(q.cells) || q.cells.length !== 6) return null;
    const ok = (v) => Number.isInteger(v) && v >= 0 && v <= 5;
    if (!q.cells.every((p) => Array.isArray(p) && ok(p[0]) && ok(p[1]))) return null;
    const cells = q.cells.map((p) => [p[0], p[1]]), ck = canon(cells); if (!hexominoes().some((h) => JSON.stringify(h) === ck)) return null;
    return { cells, valid: new Set(rollFaces(cells)).size === 6, ans: typeof q.ans === "boolean" ? q.ans : null };
  }
  function answer(yes) {
    if (!quiz) { X.note("Эхлээд «Сорил: шинэ дүрс» товчийг дарна уу"); return; }
    if (quiz.ans != null) { X.note("Энэ сорилд хариулсан — дараагийн сорилыг ав"); return; }
    quiz.ans = yes; const ok = yes === quiz.valid; if (ok) qok++;
    X.row([`Куб (сорил №${qn})`, "6 дөрвөлжин", yes ? "Таны хариу: дэлгээс" : "Таны хариу: дэлгээс биш", ok ? "✓ зөв" : "✗ буруу"]);
    X.note(ok ? "Зөв! Одоо эвхэж шалгая" : "Буруу — эвхэж харцгаая", !ok); foldTo = 1;
    if (qn >= 3) X.step(2);
    drawBoard();
  }
  function rec() {
    if (X.p.show === "fold") { const [, s] = surf(X.p.solid, FD[X.p.solid]); X.row([NM[X.p.solid], dims(X.p.solid, FD[X.p.solid]), X.p.solid === "cube" ? `дэлгээс №${+X.p.net + 1}` : "дэлгээс", fx(s * CM * CM, 1)]); X.step(1); return; }
    X.row([NM[X.p.solid], `α=${fx(X.p.al, 1)}°, φ=${fx(X.p.ph, 0)}°, d=${fx(X.p.d, 1)} см`, sec ? sec.name : "огтлол алга", sec ? fx(sec.area * CM * CM, 1) : "0"]);
    X.step(6);
  }
  function doSweep() {
    if (!cs) return; const n = nrm(), pts = []; let best = [0, -1];
    for (let d = -27; d <= 27.001; d += 0.5) { const s = section(n, d / CM), A = s ? s.area * CM * CM : 0; pts.push([+d.toFixed(1), +A.toFixed(2)]); if (A > best[1]) best = [d, A]; }
    sweep = pts; X.plotSet(0, pts); X.plotSet(1, [[X.p.d, sec ? +(sec.area * CM * CM).toFixed(2) : 0]]);
    X.result(`<b>S(d) муруй:</b> ${NM[X.p.solid]}, α = ${fx(X.p.al, 1)}°, φ = ${fx(X.p.ph, 0)}°. Огтлолын талбай хамгийн их нь <b>${fx(best[1], 1)} см²</b> (d ≈ ${fx(best[0], 1)} см).`
      + (X.p.solid === "cube" && Math.abs(X.p.al - 54.74) < 0.5 && Math.abs(X.p.ph - 45) < 1 ? " Диагональд перпендикуляр хавтгай: гурвалжин → зургаан өнцөгт (d = 0-д зөв зургаан өнцөгт) → гурвалжин." : ""));
    X.step(5);
  }

  return {
    title: "Огторгуйн биетийн дэлгээс ба огтлол",
    goal: "Куб, призм, пирамид, цилиндр, конус, бөмбөрцгийн <b>дэлгээсийг</b> эвхэж/дэлгэж, кубын 11 дэлгээсийг таньж, биетийг <b>хавтгайгаар огтлоход</b> ямар дүрс, ямар талбайтай огтлол гарахыг судлах.",
    kit: ["Геометр биетийн модон/хуванцар загварууд", "Цаасан дэлгээсийн загвар (куб, призм, пирамид, цилиндр, конус)", "Огтлох хавтгай (тунгалаг хавтан)", "Шугам, транспортир", "Хайч, цавуу, зузаан цаас", "Ухаалаг самбар"],
    theory: "<b>Дэлгээс</b> — биетийн гадаргууг ирмэгээр нь зүсэж нэг хавтгайд дэлгэсэн дүрс. Дэлгээсийн талбай = биетийн бүтэн гадаргуугийн талбай.<br>"
      + "Кубын ялгаатай <b>11 дэлгээс</b> бий (1–4–1 хэлбэрийн 6, 2–3–1-ийн 3, 2–2–2 ба 3–3 тус бүр 1). 2×2 дөрвөлжин эсвэл мөрөнд 5 дөрвөлжин агуулсан дүрс дэлгээс болохгүй.<br>"
      + "<b>Эйлерийн томьёо</b> (гүдгэр олон талст): V − E + F = 2 (V — орой, E — ирмэг, F — тал).<br>"
      + "Гадаргуу: куб S = 6a²; параллелепипед S = 2(ab + bc + ac); цилиндр S = 2πr(r + h); конус S = πr(r + l), l = √(r² + h²); бөмбөрцөг S = 4πR².<br>"
      + "Конусын хажуу гадаргуу — радиус нь l, өнцөг нь θ = 360°·r/l сектор. Бөмбөрцгийг хавтгайд яг дэлгэх боломжгүй (газрын зургийн проекц үүнээс үүдэлтэй).<br>"
      + "<b>Огтлол</b> — биет ба хавтгайн огтлолцол. Кубыг огтлоход 3, 4, 5, 6 өнцөгт гарна (кубын 6 тал тул 6-аас илүү өнцөгт гарахгүй); диагональд перпендикуляр, төвийг дайрсан хавтгай — зөв зургаан өнцөгт.<br>"
      + "<b>Конусын огтлол</b>: хавтгай тэнхлэгт перпендикуляр — тойрог; хазайлт α нь үүсгэгчийн налалт γ-аас бага — эллипс; α = γ — парабол; α > γ — гипербол; оройг дайрсан — гурвалжин. Огтлолын талбайг олон өнцөгтийн (Гауссын) томьёогоор бодно.",
    safety: "Цаасан дэлгээс хайчлахдаа хайчийг өөрөөсөө холдуулан барь. Компьютерийн өмнө 20 минут тутамд нүдээ амраа (20–20–20 дүрэм).",
    steps: ["Биет сонгож, «Эвхэх/Дэлгэх» товч эсвэл гулсуураар дэлгээсийг эвхэж ажигла.", "Кубын 11 дэлгээсийг сонгож үзээд, тал, орой, ирмэгийн тоогоор Эйлерийн томьёог шалга («Бүртгэх»).",
      "«Сорил: шинэ дүрс» — дүрс кубын дэлгээс мөн эсэхийг таа (3-аас доошгүй сорил).", "«Огтлол» горимд кубыг огтолж гурвалжин, дөрвөлжин, таван ба зургаан өнцөгт гарга (бэлэн хувилбар эсвэл α, φ, d).",
      "Конусыг огтолж тойрог, эллипс, парабол, гурвалжин гарга.", "«S(d) муруй» — огтлолын талбай хавтгайн байрлалаас хэрхэн хамаарахыг графикаар үз.", "Огтлол бүрийн хэлбэр, талбайг хүснэгтэд бүртгэж дүгнэ."],
    params: [
      { k: "solid", n: "Биет", opts: Object.entries(NM), v: "cube" },
      { k: "show", n: "Горим", opts: [["fold", "Дэлгээс (эвхэх/дэлгэх)"], ["cut", "Огтлол (хавтгайгаар)"]], v: "fold" },
      { k: "net", n: "Кубын дэлгээс", opts: NETS.map((_, i) => [String(i), `№${i + 1} · ${NETN[i]}`]), v: "4" },
      { k: "fold", n: "Эвхэлт", u: "%", min: 0, max: 100, step: 1, v: 0 },
      { k: "pre", n: "Огтлолын бэлэн хувилбар", opts: [["free", "Чөлөөт (α, φ, d)"], ["c-tri", "Куб: гурвалжин"], ["c-sq", "Куб: квадрат"], ["c-rect", "Куб: тэгш өнцөгт"], ["c-pent", "Куб: таван өнцөгт"], ["c-hex", "Куб: зөв зургаан өнцөгт"],
        ["k-circ", "Конус: тойрог"], ["k-ell", "Конус: эллипс"], ["k-par", "Конус: парабол"], ["k-hyp", "Конус: гипербол"], ["k-tri", "Конус: гурвалжин"]], v: "free" },
      { k: "al", n: "Хавтгайн хазайлт α", u: "°", min: 0, max: 90, step: 0.1, v: 30 },
      { k: "ph", n: "Хавтгайн эргэлт φ", u: "°", min: 0, max: 360, step: 5, v: 30 },
      { k: "d", n: "Хавтгайн байрлал d (төвөөс)", u: "см", min: -27, max: 27, step: 0.5, v: 0 },
      { k: "clip", n: "Хавтгайн дээд хэсгийг авч хаях", bool: true, v: false },
    ],
    actions: [{ k: "fold", n: "Эвхэх", icon: "play", pri: true }, { k: "quiz", n: "Сорил: шинэ дүрс", icon: "shuffle" }, { k: "yes", n: "Тийм — дэлгээс", icon: "check" }, { k: "no", n: "Үгүй", icon: "x" },
      { k: "sweep", n: "S(d) муруй", icon: "board" }, { k: "rec", n: "Бүртгэх", icon: "plus" }],
    chart: { x: "Хавтгайн байрлал d, см", y: "Огтлолын талбай S, см²", type: "line", series: [{ n: "S(d)", c: "#be123c" }, { n: "одоогийн", c: "#2563eb" }] },
    cols: ["Биет / даалгавар", "Нөхцөл", "Үр дүн", "S, см²"],
    view: { pos: VF[0], target: VF[1] },
    reset() { quiz = null; qn = 0; qok = 0; foldT = 0; foldTo = null; sweep = []; seenC.clear(); seenK.clear(); X.plotClear(); X.result(null); rebuild(); setShow(); X.act("fold", { n: "Эвхэх" }); },
    onParam(k, v) {
      if (k === "solid") { quiz = null; if (X.p.pre !== "free" && PRE[X.p.pre][0] !== v) X.setParam("pre", "free"); rebuild(); setShow(); return; }
      if (k === "net") { quiz = null; buildNet(); drawBoard(); X.step(1); return; }
      if (k === "show") { setShow(); return; }
      if (k === "fold") { foldTo = null; foldT = v / 100; placeNet(); markQuiz(); drawBoard(); if (foldT > 0.99) X.step(0); return; }
      if (k === "pre") { if (v === "free") return; const [s, a, f, d] = PRE[v]; if (X.p.show !== "cut") X.setParam("show", "cut");
        if (X.p.solid !== s) { X.setParam("solid", s); quiz = null; rebuild(); } X.setParam("al", a); X.setParam("ph", f); X.setParam("d", d); setShow(); return; }
      if (k === "al" || k === "ph" || k === "d") { if (X.p.pre !== "free") X.setParam("pre", "free"); updCut(); drawBoard(); if (sweep.length) X.plotSet(1, [[X.p.d, sec ? +(sec.area * CM * CM).toFixed(2) : 0]]); return; }
      if (k === "clip") { applyClip(); updCut(); }
    },
    onAction(k) {
      if (k === "fold") { if (X.p.show !== "fold") return; foldTo = foldT > 0.5 ? 0 : 1; X.act("fold", { n: foldTo ? "Дэлгэх" : "Эвхэх" }); }
      else if (k === "quiz") newQuiz();
      else if (k === "yes" || k === "no") answer(k === "yes");
      else if (k === "sweep") doSweep();
      else if (k === "rec") rec();
    },
    tick(dt) {
      if (foldTo != null) { const sp = 0.42 * dt, d = foldTo - foldT; foldT = Math.abs(d) <= sp ? foldTo : foldT + Math.sign(d) * sp; placeNet();
        if (foldT === foldTo) { const end = foldTo; foldTo = null; X.setParam("fold", Math.round(foldT * 100)); markQuiz(); drawBoard(); if (end === 1) X.step(0); X.act("fold", { n: foldT > 0.5 ? "Дэлгэх" : "Эвхэх" }); }
        else if (Math.round(foldT * 100) !== last) { last = Math.round(foldT * 100); X.setParam("fold", last); if (last % 5 === 0) drawBoard(); } }
    },
    read() {
      const k = X.p.solid, [, s] = surf(k, FD[k]);
      if (X.p.show === "fold") return [["Биет", NM[k]], ["Эвхэлт", String(Math.round(foldT * 100)), "%"], ["Гадаргуу S", fx(s * CM * CM, 1), "см²"], ["Сорил", `${qok} / ${qn}`]];
      return [["Огтлол", sec ? sec.name : "—"], ["Талбай S", sec ? fx(sec.area * CM * CM, 1) : "0", "см²"], ["Оройн тоо", sec && cs.V ? String(sec.P.length) : "—"], ["Хавтгай α / d", `${fx(X.p.al, 1)}° / ${fx(X.p.d, 1)} см`]];
    },
    busy: () => foldTo != null,
    snap: () => ({ q: quiz, qn, qok, f: foldT, sw: sweep }),
    load(s) { if (!s) return; quiz = cleanQuiz(s.q); qn = sInt(s.qn, 0, 1e6); qok = sInt(s.qok, 0, qn); foldT = sNum(s.f, 0, 1); foldTo = null; sweep = sPts(s.sw); rebuild(); setShow(); placeNet(); markQuiz(); drawBoard(); if (sweep.length) X.plotSet(0, sweep); },
    dispose() { [...faceMats, redMat, gore2, edgeMat].forEach((m) => m.dispose()); },
  };
};

/* ======================= solid — гадаргуу ба эзлэхүүн ======================= */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
P.solid = (X, K) => {
  const T = X.T, S = 0.42; // 1 см = 0.42 нэгж (томруулсан үзүүлэн загвар)
  const NM = { cube: "Куб", box: "Тэгш өнцөгт параллелепипед", tri: "Гурвалжин призм", pyr: "Дөрвөн өнцөгт зөв пирамид", cyl: "Цилиндр", cone: "Конус", sph: "Бөмбөрцөг" };
  const NMG = { cube: "Кубын", box: "Параллелепипедийн", tri: "Призмийн", pyr: "Пирамидын", cyl: "Цилиндрийн", cone: "Конусын", sph: "Бөмбөрцгийн" };
  const VIS = { cube: ["a"], box: ["a", "b", "c"], tri: ["a", "b", "h"], pyr: ["a", "h", "l"], cyl: ["r", "h"], cone: ["r", "h", "l"], sph: ["r"] };
  const COL = { cube: "#60a5fa", box: "#34d399", tri: "#fbbf24", pyr: "#a78bfa", cyl: "#22d3ee", cone: "#fb923c", sph: "#f472b6" };
  const ALLP = ["shape", "a", "b", "c", "r", "h", "l", "xv", "pi", "quick"];
  const MX = -3.4, MZ = 0.7, RX = 2.4;
  K.decor();
  const board = K.board({ w: 8.6, h: 4.7 }); X.add(board.g, 3.6, 1.15, -6.84);
  const solidMat = K.own("#60a5fa", { op: 0.34, side: 2, r: 0.35 }), edgeM = K.lmat("#1e293b"), dashM = new T.LineDashedMaterial({ color: X.col("#be123c"), dashSize: 0.1, gapSize: 0.07 });
  const model = X.add(new T.Group(), MX, 0, MZ);
  let mdl = null, fill = null, pour = null, rig = null, pr = null, prN = 0, score = 0, tried = 0, fb = "", fbOk = true, wrong = 0, sweepPts = [], recPts = [];
  const rnd = mulberry(7351);
  const LB = {}; ["a", "b", "c", "r", "h", "l"].forEach((k) => (LB[k] = X.label("", [0, 0, 0])));
  // нэгж шоо (1 см³): InstancedMesh 1000
  const cubeM = K.own("#ffffff", { r: 0.5 }), unit = new T.InstancedMesh(new T.BoxGeometry(S * 0.9, S * 0.9, S * 0.9), cubeM, 1000);
  unit.castShadow = true; model.add(unit);
  const ccol = [X.col("#f59e0b"), X.col("#ef4444"), X.col("#3b82f6"), X.col("#22c55e")], cutCol = X.col("#cbd5e1"), m4 = new T.Matrix4();
  let unitN = 0;
  for (let i = 0; i < 1000; i++) unit.setColorAt(i, ccol[0]); unit.count = 0; // instanceColor-ийг эхний зурахаас өмнө үүсгэнэ

  const pv = () => (X.p.pi ? 3.14 : Math.PI), pis = () => (X.p.pi ? "3.14" : "π");
  const lOf = () => (X.p.shape === "pyr" ? Math.hypot(X.p.h, X.p.a / 2) : Math.hypot(X.p.r, X.p.h));
  // calc(shape, d, π) → {S, V, l}
  function calc(sh, d, p = Math.PI) {
    const { a, b, c, r, h } = d;
    if (sh === "cube") return { S: 6 * a * a, V: a ** 3 };
    if (sh === "box") return { S: 2 * (a * b + b * c + a * c), V: a * b * c };
    if (sh === "tri") { const hy = Math.hypot(a, b); return { S: a * b + (a + b + hy) * h, V: a * b / 2 * h, hy }; }
    if (sh === "pyr") { const m = Math.hypot(h, a / 2); return { S: a * a + 2 * a * m, V: a * a * h / 3, l: m }; }
    if (sh === "cyl") return { S: 2 * p * r * (r + h), V: p * r * r * h };
    if (sh === "cone") { const l = Math.hypot(r, h); return { S: p * r * (r + l), V: p * r * r * h / 3, l }; }
    return { S: 4 * p * r * r, V: 4 / 3 * p * r ** 3 };
  }
  const D = () => ({ a: X.p.a, b: X.p.b, c: X.p.c, r: X.p.r, h: X.p.h });
  function lines() { // томьёоны алхмууд
    const sh = X.p.shape, d = D(), R = calc(sh, d, pv()), f = (v) => fx(v, 2), P = pis(), { a, b, c, r, h } = d;
    const s = [], v = [];
    if (sh === "cube") { s.push("S = 6a²", `= 6·${f(a)}² = ${f(R.S)} см²`); v.push(`V = a³ = ${f(a)}³ = ${f(R.V)} см³`); }
    else if (sh === "box") { s.push("S = 2(ab + bc + ac)", `= 2(${f(a)}·${f(b)} + ${f(b)}·${f(c)} + ${f(a)}·${f(c)})`, `= 2·${f(a * b + b * c + a * c)} = ${f(R.S)} см²`); v.push(`V = abc = ${f(a)}·${f(b)}·${f(c)} = ${f(R.V)} см³`); }
    else if (sh === "tri") { s.push(`S = 2·½ab + (a + b + c)·h,  c = √(a² + b²) = ${f(R.hy)}`, `= ${f(a * b)} + ${f(a + b + R.hy)}·${f(h)} = ${f(R.S)} см²`); v.push(`V = (суурийн талбай)·h = ½ab·h`, `= ½·${f(a)}·${f(b)}·${f(h)} = ${f(R.V)} см³`); }
    else if (sh === "pyr") { s.push(`S = a² + 4·½·a·m,  m = √(h² + (a/2)²) = ${f(R.l)}`, `= ${f(a * a)} + 2·${f(a)}·${f(R.l)} = ${f(R.S)} см²`); v.push(`V = ⅓·a²·h = ⅓·${f(a)}²·${f(h)} = ${f(R.V)} см³`); }
    else if (sh === "cyl") { s.push("S = 2πr² + 2πrh = 2πr(r + h)", `= 2·${P}·${f(r)}·(${f(r)} + ${f(h)}) = ${f(R.S)} см²`); v.push(`V = πr²h = ${P}·${f(r)}²·${f(h)} = ${f(R.V)} см³`); }
    else if (sh === "cone") { s.push(`S = πr² + πrl,  l = √(r² + h²) = ${f(R.l)}`, `= ${P}·${f(r)}·(${f(r)} + ${f(R.l)}) = ${f(R.S)} см²`); v.push(`V = ⅓πr²h = ⅓·${P}·${f(r)}²·${f(h)} = ${f(R.V)} см³`); }
    else { s.push(`S = 4πr² = 4·${P}·${f(r)}² = ${f(R.S)} см²`); v.push(`V = ⁴⁄₃πr³ = ⁴⁄₃·${P}·${f(r)}³ = ${f(R.V)} см³`); }
    return { s, v, R };
  }
  function dimTxt(sh = X.p.shape, d = D()) { const f = (v) => fx(v, 1);
    return sh === "cube" ? `a = ${f(d.a)} см` : sh === "box" ? `a = ${f(d.a)}, b = ${f(d.b)}, c = ${f(d.c)} см` : sh === "tri" ? `a = ${f(d.a)}, b = ${f(d.b)}, h = ${f(d.h)} см`
      : sh === "pyr" ? `a = ${f(d.a)}, h = ${f(d.h)} см` : sh === "sph" ? `r = ${f(d.r)} см` : `r = ${f(d.r)}, h = ${f(d.h)} см`; }
  function drawBoard() {
    const { s, v } = lines(), sh = X.p.shape;
    board.draw((c, W, H) => {
      c.fillStyle = "#fbfdff"; c.fillRect(0, 0, W, H); c.fillStyle = "#7c3aed"; c.fillRect(0, 0, W, 96);
      txt(c, `${NM[sh]}: ${dimTxt()}`, 36, 50, 54, "#ffffff", "left", 800, W - 72);
      let y = 140; const L = (t, px, col, w) => { txt(c, t, 36, y, px, col, "left", w, W - 72); y += px * 1.3; };
      if (sh === "tri") L("Суурь — a, b катеттай тэгш өнцөгт гурвалжин (гипотенуз c)", 34, "#475569", 700);
      L("Бүтэн гадаргуугийн талбай", 42, "#7c3aed", 800); s.forEach((t) => L(t, 48, "#0f172a", 700)); y += 8;
      L("Эзлэхүүн", 42, "#16a34a", 800); v.forEach((t) => L(t, 48, "#0f172a", 700));
      if (X.p.pi && (sh === "cyl" || sh === "cone" || sh === "sph")) txt(c, "π ≈ 3.14", W - 36, H - 46, 40, "#64748b", "right", 700);
      if (fill) txt(c, fill.approx ? `Давхаргад: бүтэн ${fill.full} шоо + зүсэгдэх ${fill.cut} (саарал)` : `Нэгж шоо (1 см³): ${Math.min(fill.n, Math.floor(fill.k))} / ${fill.n}`, W - 36, H - 46, fill.approx ? 38 : 46, "#b45309", "right", 800, W - 72);
      else if (pour) txt(c, `${pour.name}: ${pour.i} / ${pour.n} удаа`, W - 36, 150, 42, "#0369a1", "right", 800);
    });
  }

  /* ---- 3D загвар ---- */
  function clearModel() { if (!mdl) return; mdl.traverse((m) => { if (m !== unit) m.geometry?.dispose?.(); }); model.remove(mdl); mdl = null; }
  function setLab(k, txt2, p) { LB[k].set(txt2); LB[k].pos = [p[0] + MX, p[1], p[2] + MZ]; LB[k].show(true); }
  function buildModel() {
    clearModel(); const sh = X.p.shape, d = D(), g = new T.Group(); mdl = g; model.add(g);
    for (const k in LB) LB[k].show(false);
    solidMat.color.copy(X.col(COL[sh]));
    const a = d.a * S, b = d.b * S, c = d.c * S, r = d.r * S, h = d.h * S;
    let geo, ext = null;
    const seg = (pts, dashed) => { const gg = new T.BufferGeometry().setFromPoints(pts.map((p) => new T.Vector3(...p))); const ln = new T.LineSegments(gg, dashed ? dashM : edgeM); if (dashed) ln.computeLineDistances(); g.add(ln); };
    const circ = (y, rr) => { const p = []; for (let i = 0; i < 64; i++) p.push(new T.Vector3(Math.cos(i / 64 * TAU) * rr, y, Math.sin(i / 64 * TAU) * rr)); g.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(p), edgeM)); };
    if (sh === "cube" || sh === "box") { const A = sh === "cube" ? a : a, B = sh === "cube" ? a : b, C = sh === "cube" ? a : c;
      geo = new T.BoxGeometry(A, C, B).translate(0, C / 2, 0); ext = true;
      setLab("a", `a = ${fx(d.a, 1)} см`, [0, 0, B / 2 + 0.4]);
      if (sh === "box") { setLab("b", `b = ${fx(d.b, 1)} см`, [A / 2 + 0.75, 0, -B / 4]); setLab("c", `c = ${fx(d.c, 1)} см`, [-A / 2 - 0.75, Math.max(C / 2, 0.45), B / 2]); } }
    else if (sh === "tri") { const V = [[-a / 2, 0, b / 2], [a / 2, 0, b / 2], [-a / 2, 0, -b / 2]], pos = [];
      const tri = (p, q, s2) => pos.push(...p, ...q, ...s2), up = (p) => [p[0], h, p[2]];
      tri(V[0], V[2], V[1]); tri(up(V[0]), up(V[1]), up(V[2]));
      [[0, 1], [1, 2], [2, 0]].forEach(([i, j]) => { tri(V[i], V[j], up(V[j])); tri(V[i], up(V[j]), up(V[i])); });
      geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3)); geo.computeVertexNormals(); ext = true;
      setLab("a", `a = ${fx(d.a, 1)} см`, [0, 0, b / 2 + 0.4]); setLab("b", `b = ${fx(d.b, 1)} см`, [-a / 2 - 0.75, 0, -b / 4 - 0.3]); setLab("h", `h = ${fx(d.h, 1)} см`, [a / 2 + 0.75, Math.max(h / 2, 0.45), b / 2]); }
    else if (sh === "pyr") { geo = new T.ConeGeometry(a / Math.SQRT2, h, 4, 1).rotateY(Math.PI / 4).translate(0, h / 2, 0); ext = true;
      seg([[0, h, 0], [0, 0, 0]], true); seg([[0, h, 0], [0, 0, a / 2]], true);
      setLab("a", `a = ${fx(d.a, 1)} см`, [0, 0, a / 2 + 0.4]); setLab("h", `h = ${fx(d.h, 1)} см`, [-0.8, Math.max(h * 0.3, 0.3), 0]); setLab("l", `m = ${fx(lOf(), 2)} см`, [0.85, Math.max(h * 0.5, 0.3) + 0.45, a / 4]); }
    else if (sh === "cyl") { geo = new T.CylinderGeometry(r, r, h, 56, 1).translate(0, h / 2, 0); circ(0, r); circ(h, r); seg([[0, h, 0], [r, h, 0]], true); seg([[r, 0, 0], [r, h, 0]], false);
      setLab("r", `r = ${fx(d.r, 1)} см`, [r / 2, h + 0.35, 0]); setLab("h", `h = ${fx(d.h, 1)} см`, [r + 0.75, h / 2, 0]); }
    else if (sh === "cone") { geo = new T.ConeGeometry(r, h, 56, 1).translate(0, h / 2, 0); circ(0, r); seg([[0, 0, 0], [0, h, 0], [0, 0, 0], [r, 0, 0]], true); seg([[r, 0, 0], [0, h, 0]], false);
      setLab("r", `r = ${fx(d.r, 1)} см`, [r / 2, 0, 0.55]); setLab("h", `h = ${fx(d.h, 1)} см`, [-0.8, Math.max(h * 0.4, 0.3), 0]); setLab("l", `l = ${fx(lOf(), 2)} см`, [r / 2 + 0.8, h / 2 + 0.45, 0]); }
    else { geo = new T.SphereGeometry(r, 44, 30).translate(0, r, 0); circ(r, r); seg([[0, r, 0], [r, r, 0]], true); setLab("r", `r = ${fx(d.r, 1)} см`, [r / 2, r + 0.12, 0]); }
    if (ext) { const eg = new T.EdgesGeometry(geo, 20); g.add(new T.LineSegments(eg, edgeM)); }
    const mesh = new T.Mesh(geo, solidMat); mesh.renderOrder = 1; g.add(mesh);
    unit.count = 0; fill = null; solidMat.opacity = 0.34;
  }
  function hideLabels() { for (const k in LB) LB[k].show(false); }
  // нэгж шоогоор дүүргэх (куб, параллелепипед, призм)
  function startFill() {
    const sh = X.p.shape, d = D(); let n = 0, approx = false;
    let full = 0, cut = 0;
    const put = (i, j, k, w, dd, fy = 1, col = ccol[k % 4]) => { if (n >= 1000) return; m4.makeScale(1, fy, 1).setPosition((i + 0.5) * S - w / 2, (k + fy / 2) * S, (j + 0.5) * S - dd / 2); unit.setMatrixAt(n, m4); unit.setColorAt(n, col); n++; };
    if (sh === "cube" || sh === "box") { const A = d.a, B = sh === "cube" ? d.a : d.b, C = sh === "cube" ? d.a : d.c;
      for (let k = 0; k < C; k++) for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) put(i, j, k, A * S, B * S); }
    else { // тэгш өнцөгт гурвалжин суурьтай призм: бүтэн багтах шоо (өнгөт) ба налуу талаар зүсэгдэх шоо (саарал); дээд давхарга хагас байж болно
      const A = Math.round(d.a), B = Math.round(d.b), nl = Math.ceil(d.h - 1e-9); approx = true;
      for (let k = 0; k < nl; k++) { const fy = Math.min(1, d.h - k);
        for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const jj = B - 1 - j;
          if ((i + 1) / A + (jj + 1) / B <= 1 + 1e-9) { put(i, j, k, A * S, B * S, fy); if (!k) full++; }
          else if (i / A + jj / B < 1 - 1e-9) { put(i, j, k, A * S, B * S, fy, cutCol); if (!k) cut++; } } } }
    unit.instanceMatrix.needsUpdate = true; if (unit.instanceColor) unit.instanceColor.needsUpdate = true;
    fill = { n, k: 0, approx, full, cut, rate: n / (X.p.quick ? 3 : 7) }; unit.count = 0; unitN = 0; solidMat.opacity = 0.14;
  }

  /* ---- усаар харьцуулах төхөөрөмж ---- */
  const glassM = K.own("#dbeafe", { op: 0.22, side: 2, r: 0.1 }), waterM = K.own("#38bdf8", { op: 0.72, side: 2, r: 0.15 }), rimM = K.lmat("#0369a1");
  function clearRig() { if (!rig) return; rig.g.traverse((m) => m.geometry?.dispose?.()); rig.own.forEach((m) => m.dispose()); X.g.remove(rig.g); rig.labs.forEach((l) => l.show(false)); rig = null; }
  const rigLabs = [X.label("", [0, 0, 0]), X.label("", [0, 0, 0]), X.label("", [0, 0, 0]), X.label("", [0, 0, 0])];
  rigLabs.forEach((l) => l.show(false));
  function buildRig() {
    clearRig(); const sh = X.p.shape, d = D(), g = new T.Group(); X.add(g);
    const sq = sh === "pyr", sphM = sh === "sph", R = (sq ? d.a / 2 : d.r) * S, Hc = (sphM ? 2 * d.r : d.h) * S, Hs = sphM ? d.r * S : d.h * S;
    // сав (цилиндр эсвэл дөрвөлжин призм) — дээд тал нь нээлттэй
    const cont = sq ? new T.Mesh(new T.BoxGeometry(2 * R, Hc, 2 * R).translate(0, Hc / 2, 0), glassM) : new T.Mesh(new T.CylinderGeometry(R, R, Hc, 48, 1, true).translate(0, Hc / 2, 0), glassM);
    cont.renderOrder = 3; g.add(cont); cont.position.set(RX, 0, MZ);
    const bot = sq ? new T.Mesh(new T.BoxGeometry(2 * R, 0.03, 2 * R), glassM) : new T.Mesh(new T.CylinderGeometry(R, R, 0.03, 48), glassM); bot.position.set(RX, 0.015, MZ); g.add(bot);
    const wgeo = sq ? new T.BoxGeometry(2 * R * 0.97, 1, 2 * R * 0.97).translate(0, 0.5, 0) : new T.CylinderGeometry(R * 0.97, R * 0.97, 1, 40).translate(0, 0.5, 0);
    const water = new T.Mesh(wgeo, waterM); water.position.set(RX, 0.03, MZ); water.scale.y = 1e-4; water.renderOrder = 2; g.add(water);
    [1 / 3, 2 / 3, 1].forEach((f, i) => { const p = []; if (sq) [[-R, -R], [R, -R], [R, R], [-R, R]].forEach(([x, z]) => p.push(new T.Vector3(x, 0, z))); else for (let q = 0; q < 48; q++) p.push(new T.Vector3(Math.cos(q / 48 * TAU) * R, 0, Math.sin(q / 48 * TAU) * R));
      const ln = new T.LineLoop(new T.BufferGeometry().setFromPoints(p), rimM); ln.position.set(RX, f * Hc, MZ); g.add(ln);
      if (i < 2) { rigLabs[i].set(i ? "⅔" : "⅓"); rigLabs[i].pos = [RX + R + 0.12, f * Hc, MZ]; rigLabs[i].show(true); } });
    // шанага (конус/пирамид — орой доош; хагас бөмбөрцөг)
    const outer = new T.Group(), inner = new T.Group(); outer.add(inner); g.add(outer);
    let sg, wg;
    if (sh === "pyr") { sg = new T.ConeGeometry(R * Math.SQRT2, Hs, 4, 1, true).rotateX(Math.PI).rotateY(Math.PI / 4).translate(0, Hs / 2, 0);
      wg = new T.ConeGeometry(R * Math.SQRT2 * 0.95, Hs * 0.95, 4, 1).rotateX(Math.PI).rotateY(Math.PI / 4).translate(0, Hs * 0.95 / 2, 0); }
    else if (sphM) { sg = new T.SphereGeometry(R, 36, 14, 0, TAU, Math.PI / 2, Math.PI / 2).translate(0, R, 0);
      wg = new T.SphereGeometry(R * 0.96, 30, 12, 0, TAU, Math.PI / 2, Math.PI / 2).translate(0, R, 0); }
    else { sg = new T.ConeGeometry(R, Hs, 48, 1, true).rotateX(Math.PI).translate(0, Hs / 2, 0); wg = new T.ConeGeometry(R * 0.95, Hs * 0.95, 40, 1).rotateX(Math.PI).translate(0, Hs * 0.95 / 2, 0); }
    const scM = K.own(COL[sh], { op: 0.4, side: 2, r: 0.3 }), stM = K.own("#64748b", { m: 0.6, r: 0.35 }), scoop = new T.Mesh(sg, scM); scoop.renderOrder = 3; inner.add(scoop);
    const swg = new T.Group(); inner.add(swg); const sw = new T.Mesh(wg, waterM); sw.renderOrder = 2; swg.add(sw);
    if (sphM) { const cap = new T.Mesh(new T.CircleGeometry(R * 0.96, 30).rotateX(-Math.PI / 2).translate(0, R, 0), waterM); swg.add(cap); }
    const rimR = sh === "pyr" ? R : R, rimP = []; for (let q = 0; q < 48; q++) rimP.push(new T.Vector3(Math.cos(q / 48 * TAU) * R, Hs, Math.sin(q / 48 * TAU) * R));
    if (sh !== "pyr") inner.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(rimP), rimM));
    inner.position.set(-rimR, -Hs, 0); // шанаганы ирмэг (асгах хошуу) — outer-ийн эх
    const home = [MX + rimR, Hs, MZ], dest = [RX - R * 0.35, Hc + 0.3, MZ];
    outer.position.set(...home); swg.scale.setScalar(1e-4);
    const stream = new T.Mesh(new T.CylinderGeometry(0.045, 0.06, 1, 10).translate(0, -0.5, 0), waterM); stream.visible = false; g.add(stream);
    rigLabs[2].set(sh === "pyr" ? "Пирамид" : sphM ? "Хагас бөмбөрцөг" : "Конус"); rigLabs[2].pos = [MX, 0.02, MZ + R + 0.35]; rigLabs[2].show(true);
    rigLabs[3].set(sh === "pyr" ? "Призм (ижил суурь, өндөр)" : sphM ? "Цилиндр (r, h = 2r)" : "Цилиндр (ижил r, h)"); rigLabs[3].pos = [RX, 0.02, MZ + R + 0.35]; rigLabs[3].show(true);
    if (sh !== "sph") { const ry = Hs * 0.3, rr = R * 0.3 + 0.03, ring = new T.Mesh(new T.TorusGeometry(rr, 0.03, 8, 32).rotateX(Math.PI / 2), stM); ring.position.set(MX, ry, MZ); g.add(ring); // шанаганы тулгуур
      for (let q = 0; q < 3; q++) { const a = q * TAU / 3 + 0.4, x = MX + Math.cos(a) * (rr + 0.12), z = MZ + Math.sin(a) * (rr + 0.12), lg2 = new T.Mesh(new T.CylinderGeometry(0.025, 0.025, ry, 6).translate(0, ry / 2, 0), stM); lg2.position.set(x, 0, z); g.add(lg2);
        const br = new T.Mesh(new T.CylinderGeometry(0.02, 0.02, 0.14, 6).rotateZ(Math.PI / 2), stM); br.position.set(MX + Math.cos(a) * (rr + 0.06), ry, MZ + Math.sin(a) * (rr + 0.06)); br.rotation.y = -a; g.add(br); } }
    rig = { g, water, outer, swg, stream, home, dest, Hc, Hs, labs: rigLabs, own: [scM, stM] };
  }
  function startPour() {
    const sh = X.p.shape; mdl && (mdl.visible = false); hideLabels(); unit.count = 0; fill = null; buildRig();
    pour = { n: sh === "sph" ? 2 : 3, i: 0, ph: 0, t: 0, lvl: 0, name: sh === "pyr" ? "Пирамид → призм" : sh === "sph" ? "Хагас бөмбөрцөг → цилиндр" : "Конус → цилиндр" };
    drawBoard();
  }
  const PD = [0.6, 0.9, 1.1, 0.7];
  function tickPour(dt) {
    const sp = X.p.quick ? 2 : 1; pour.t += dt * sp; const p = pour, dur = PD[p.ph], u = clamp(p.t / dur, 0, 1), e = ease(u), R2 = rig;
    const tilt = 2.05, setPos = (k) => R2.outer.position.set(lerp(R2.home[0], R2.dest[0], k), lerp(R2.home[1], R2.dest[1], k) + Math.sin(k * Math.PI) * 0.6, R2.home[2]);
    if (p.ph === 0) { const f = Math.max(1e-4, Math.cbrt(u)); R2.swg.scale.setScalar(f); }
    else if (p.ph === 1) { setPos(e); R2.outer.rotation.z = -tilt * e; }
    else if (p.ph === 2) { R2.swg.scale.setScalar(Math.max(1e-4, Math.cbrt(1 - u))); const lv = (p.i + u) / 3; R2.water.scale.y = Math.max(1e-4, lv * R2.Hc - 0.03);
      const lip = R2.outer.position, wy = lv * R2.Hc; R2.stream.visible = u < 0.97; R2.stream.position.set(lip.x, lip.y, lip.z); R2.stream.scale.y = Math.max(0.01, lip.y - wy); }
    else { setPos(1 - e); R2.outer.rotation.z = -tilt * (1 - e); R2.stream.visible = false; }
    if (u >= 1) { p.t = 0; p.ph++; if (p.ph === 3) { p.i++; drawBoard(); }
      if (p.ph > 3) { p.ph = 0; if (p.i >= p.n) { finishPour(); return; } } }
  }
  function finishPour() {
    const sh = X.p.shape, d = D(), R = calc(sh === "cyl" ? "cone" : sh, d, pv()), pp = pour; pour = null; // цилиндр сонгосон үед ч конусыг юүлнэ; π-ийн сонголт самбар, заалттай ижил
    rig.stream.visible = false; drawBoard();
    const msg = sh === "sph" ? `2 хагас бөмбөрцөг (нэг бүтэн бөмбөрцөг) усаар цилиндрийн <b>⅔</b>-ыг дүүргэлээ. V<sub>цил</sub> = πr²·2r = 2πr³ ⇒ V<sub>бөм</sub> = ⅔·2πr³ = <b>⁴⁄₃πr³</b> = ${fx(R.V, 2)} см³ (Архимед).`
      : sh === "pyr" ? `Пирамидын усыг ${pp.n} удаа юүлэхэд ижил суурь, өндөртэй призм дүүрлээ ⇒ V<sub>пир</sub> = <b>⅓</b>·S<sub>суурь</sub>·h = ${fx(R.V, 2)} см³.`
        : `Конусын усыг ${pp.n} удаа юүлэхэд ижил r, h-тай цилиндр дүүрлээ ⇒ V<sub>конус</sub> = <b>⅓</b>πr²h = ${fx(R.V, 2)} см³.`;
    X.result(msg); X.step(3);
  }

  /* ---- бодлого (самбарын доорх хариу оруулах хэсэг) ---- */
  function genProblem() {
    const sh = X.p.shape, ask = rnd() < 0.5 ? "S" : "V", ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    const d = { a: 0, b: 0, c: 0, r: 0, h: 0 };
    if (sh === "cube") d.a = ri(2, 12);
    else if (sh === "box") { d.a = ri(2, 10); d.b = ri(2, 8); d.c = ri(2, 9); }
    else if (sh === "tri") { const [x, y] = pick([[3, 4], [6, 8], [5, 12], [4, 3], [8, 6]]); d.a = x; d.b = y; d.h = ri(3, 10); }
    else if (sh === "pyr") { const [x, y] = pick([[3, 4, 5], [6, 8, 10], [4, 3, 5], [5, 12, 13], [8, 6, 10]]); d.a = 2 * x; d.h = y; }
    else if (sh === "cyl") { d.r = ri(2, 8); d.h = ri(3, 12); }
    else if (sh === "cone") { const [x, y] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 6, 10]]); d.r = x; d.h = y; }
    else d.r = ri(2, 10);
    prN++; wrong = 0; fb = "";
    pr = mkPr(sh, ask, d, false);
    renderUI();
  }
  // бодлогын текст — зөвхөн биет, асуулт, хэмжээсээс (хамтрагчийн snapshot-оос текст авахгүй, дахин үүсгэнэ)
  function prText(sh, ask, d) {
    const what = ask === "S" ? "бүтэн гадаргуугийн талбайг" : "эзлэхүүнийг", pin = " (π ≈ 3.14)", n = (v) => +v.toFixed(3);
    if (sh === "cube") return `Кубын ирмэг a = ${n(d.a)} см. Түүний ${what} ол.`;
    if (sh === "box") return `Тэгш өнцөгт параллелепипедийн хэмжээс a = ${n(d.a)} см, b = ${n(d.b)} см, c = ${n(d.c)} см. Түүний ${what} ол.`;
    if (sh === "tri") return `Призмийн суурь нь катет нь a = ${n(d.a)} см, b = ${n(d.b)} см тэгш өнцөгт гурвалжин, өндөр h = ${n(d.h)} см. Призмийн ${what} ол.`;
    if (sh === "pyr") return ask === "S" ? `Дөрвөн өнцөгт зөв пирамидын суурийн ирмэг a = ${n(d.a)} см, апофем (хажуу талын өндөр) m = ${n(Math.hypot(d.a / 2, d.h))} см. Түүний ${what} ол.` : `Дөрвөн өнцөгт зөв пирамидын суурийн ирмэг a = ${n(d.a)} см, өндөр h = ${n(d.h)} см. Түүний ${what} ол.`;
    if (sh === "cyl") return `Цилиндрийн суурийн радиус r = ${n(d.r)} см, өндөр h = ${n(d.h)} см. Түүний ${what} ол${pin}.`;
    if (sh === "cone") return ask === "S" ? `Конусын суурийн радиус r = ${n(d.r)} см, үүсгэгч (налуу өндөр) l = ${n(Math.hypot(d.r, d.h))} см. Түүний ${what} ол${pin}.` : `Конусын суурийн радиус r = ${n(d.r)} см, өндөр h = ${n(d.h)} см. Түүний ${what} ол${pin}.`;
    return `Бөмбөрцгийн радиус r = ${n(d.r)} см. Түүний ${what} ол${pin}.`;
  }
  function mkPr(sh, ask, d, done) {
    const piS = sh === "cyl" || sh === "cone" || sh === "sph", R = calc(sh, d, piS ? 3.14 : Math.PI), R2 = calc(sh, d);
    return { sh, ask, d, text: prText(sh, ask, d), ans: ask === "S" ? R.S : R.V, alt: ask === "S" ? R2.S : R2.V, piS, unit: ask === "S" ? "см²" : "см³", done }; // ans — бодлогын нөхцөлөөр (π ≈ 3.14), alt — яг π-ээр
  }
  // хамтрагчийн бодлого: биет, асуултыг мэдэгдэх жагсаалтаар, хэмжээсийг тоогоор шалгаж, текст/хариу/нэгжийг өөрсдөө дахин тооцно
  function cleanPr(p) {
    if (!p || typeof p !== "object" || typeof p.sh !== "string" || !Object.prototype.hasOwnProperty.call(NM, p.sh) || (p.ask !== "S" && p.ask !== "V")) return null;
    const s = p.d && typeof p.d === "object" ? p.d : {}, d = {}; for (const k of ["a", "b", "c", "r", "h"]) d[k] = sNum(s[k], 0, 100);
    return mkPr(p.sh, p.ask, d, p.done === true);
  }
  const HINT = { cube: ["S = 6a²", "V = a³"], box: ["S = 2(ab + bc + ac)", "V = abc"], tri: ["S = ab + (a + b + c)h, c = √(a² + b²)", "V = ½ab·h"], pyr: ["S = a² + 2am", "V = ⅓a²h"],
    cyl: ["S = 2πr(r + h)", "V = πr²h"], cone: ["S = πr(r + l)", "V = ⅓πr²h"], sph: ["S = 4πr²", "V = ⁴⁄₃πr³"] };
  function check(val) {
    if (!pr || pr.done) return; const str = String(val).replace(/\s+/g, "").replace(",", ".").replace(/^\+/, ""), x = /^\d+(\.\d*)?/.test(str) ? parseFloat(str) : NaN;
    if (!Number.isFinite(x)) { fb = "Тоо оруулна уу (жишээ нь 150 эсвэл 37.7)."; fbOk = false; renderUI(); return; }
    const alt = pr.alt ?? pr.ans, tol = 0.06; // 0.1-ийн нарийвчлал (±0.05); π орсон бол 3.14-өөр болон яг π-ээр бодсон хариуны аль аль нь (тэдгээрийн хоорондох утга) зөв
    tried++; const ok = x >= Math.min(pr.ans, alt) - tol && x <= Math.max(pr.ans, alt) + tol;
    if (ok) { score++; fb = `✓ Зөв! ${pr.ask} = ${fx(pr.ans, 2)} ${pr.unit}`; fbOk = true; X.row([`Бодлого №${prN}: ${NM[pr.sh]}`, pr.ask === "S" ? "гадаргуу" : "эзлэхүүн", fx(x, 2), "✓ зөв"]); X.step(5); pr.done = true; }
    else { wrong++; fbOk = false; fb = wrong >= 2 ? `✗ Буруу. Зөв хариу: ${fx(pr.ans, 2)} ${pr.unit} (${HINT[pr.sh][pr.ask === "S" ? 0 : 1]})` : `✗ Буруу. Зөвлөмж: ${HINT[pr.sh][pr.ask === "S" ? 0 : 1]}`;
      if (wrong >= 2) { X.row([`Бодлого №${prN}: ${NM[pr.sh]}`, pr.ask === "S" ? "гадаргуу" : "эзлэхүүн", fx(x, 2), "✗ (" + fx(pr.ans, 2) + ")"]); pr.done = true; } }
    renderUI();
  }
  function renderUI() {
    const box = X.ui(`<div style="border:1px solid #ddd6fe;border-radius:12px;padding:10px 12px;background:#faf5ff;line-height:1.45">
      <div style="display:flex;justify-content:space-between;gap:8px"><b>Бодлого${pr ? " №" + (prN | 0) : ""}</b><b style="color:#7c3aed">Оноо: ${score | 0} / ${tried | 0}</b></div>
      <p style="margin:6px 0 8px">${pr ? esc(pr.text) : "«Бодлого» товчийг дарж сонгосон биетийн шинэ бодлого ав. Хариугаа 0.1-ийн нарийвчлалтай оруул."}</p>
      ${pr && !pr.done ? `<div style="display:flex;gap:6px;align-items:center"><input class="mp-in" type="text" inputmode="decimal" autocomplete="off" placeholder="Хариу" style="flex:1;min-width:0;padding:7px 9px;border:1px solid #c4b5fd;border-radius:8px;font:inherit"><span>${esc(pr.unit)}</span><button type="button" class="lab-btn pri mp-ok">Шалгах</button></div>` : ""}
      ${fb ? `<p style="margin:8px 0 0;font-weight:700;color:${fbOk ? "#15803d" : "#b91c1c"}">${esc(fb)}</p>` : ""}</div>`);
    const inp = box.querySelector(".mp-in"), btn = box.querySelector(".mp-ok");
    if (btn && inp) { btn.addEventListener("click", () => check(inp.value)); inp.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); check(inp.value); } }); }
  }

  /* ---- хүснэгт, график ---- */
  function varKey() { const sh = X.p.shape, hv = X.p.xv === "h"; return sh === "cube" ? "a" : sh === "sph" ? "r" : sh === "box" ? (hv ? "c" : "a") : (sh === "cyl" || sh === "cone") ? (hv ? "h" : "r") : (hv ? "h" : "a"); }
  const VN = { a: "Ирмэг a", b: "b", c: "Өндөр c", r: "Радиус r", h: "Өндөр h" };
  const linVar = (sh, k) => k === "h" || k === "c" || (k === "a" && (sh === "box" || sh === "tri")); // V нь энэ хувьсагчаас шугаман хамаарах уу
  function chartSetup() { const k = varKey(); X.chartCfg({ x: `${VN[k]}, см`, y: "Эзлэхүүн V, см³", fit: linVar(X.p.shape, k) }); }
  function doSweep() {
    const k = varKey(), sh = X.p.shape, rng2 = k === "r" ? [1, 6, 0.5] : k === "h" ? [1, 12, 1] : [1, 10, 1], pts = [];
    chartSetup(); X.plotSet(1, recPts.filter((p) => p[2] === sh + k).map((p) => [p[0], p[1]]));
    for (let x = rng2[0]; x <= rng2[1] + 1e-9; x += rng2[2]) { const d = D(); d[k] = x; if (sh === "cube") d.a = x; const R = calc(sh, d, pv()); pts.push([x, +R.V.toFixed(2)]);
      X.row([NM[sh], dimTxt(sh, d), fx(R.S, 1), fx(R.V, 1)]); }
    sweepPts = pts; X.plotSet(0, pts);
    const lin = linVar(sh, k);
    X.result(lin ? (k === "a" ? `V(a) — <b>шугаман</b> хамаарал: бусад хэмжээс тогтмол үед a 2 дахин ихэсвэл эзлэхүүн 2 дахин ихэснэ (${sh === "box" ? "V = a·b·c" : "V = ½·a·b·h"}).`
      : `V(${k}) — <b>шугаман</b> хамаарал: өндөр 2 дахин ихэсвэл эзлэхүүн 2 дахин ихэснэ (V = S<sub>суурь</sub>·${k}${sh === "cone" || sh === "pyr" ? "/3" : ""}).`)
      : `V(${k}) — <b>шугаман бус</b>: ${sh === "cube" || sh === "sph" ? `V ~ ${k}³ — ${k} 2 дахин ихсэхэд V 8 дахин` : `V ~ ${k}² — ${k} 2 дахин ихсэхэд V 4 дахин`} ихэснэ.`);
    X.step(4);
  }
  function rec() { const sh = X.p.shape, R = calc(sh, D(), pv()), k = varKey(); X.row([NM[sh], dimTxt(), fx(R.S, 1), fx(R.V, 1)]);
    recPts.push([X.p[k] ?? X.p.a, +R.V.toFixed(2), sh + k]); chartSetup(); X.plotSet(1, recPts.filter((p) => p[2] === sh + k).map((p) => [p[0], p[1]])); X.step(1); }

  function apply(full) {
    const sh = X.p.shape; K.vis(ALLP, ["shape", ...VIS[sh], "xv", "pi", "quick"]);
    if (sh === "cone" || sh === "pyr") X.setParam("l", +lOf().toFixed(2));
    clearRig(); pour = null; buildModel(); drawBoard(); if (full) chartSetup();
  }
  return {
    title: "Биетийн гадаргуу ба эзлэхүүн",
    goal: "Куб, параллелепипед, призм, пирамид, цилиндр, конус, бөмбөрцгийн хэмжээсийг өөрчилж <b>гадаргуу, эзлэхүүнийг</b> томьёогоор алхам алхмаар бодох; нэгж шоо, усаар юүлэх туршилтаар <b>⅓</b> (конус, пирамид) ба <b>⅔</b> (Архимед) харьцааг нүдээр батлах.",
    kit: ["Геометр биетийн тунгалаг загварууд (конус ба цилиндр, пирамид ба призм — ижил суурь, өндөртэй)", "Хагас бөмбөрцөг ба r, 2r хэмжээтэй цилиндр", "1 см³ нэгж шоо", "Ус, юүлүүр", "Шугам, хэмжих тууз", "Тооны машин"],
    theory: "<b>Гадаргуу</b> — биетийн бүх талын талбайн нийлбэр (см²). <b>Эзлэхүүн</b> — биетийн эзлэх огторгуйн хэмжээ, 1 см³ нэгж шооны тоо (см³; 1 л = 1000 см³).<br>"
      + "Куб: S = 6a², V = a³ · Параллелепипед: S = 2(ab + bc + ac), V = abc<br>Призм: V = S<sub>суурь</sub>·h; тэгш өнцөгт гурвалжин суурьтай бол V = ½ab·h<br>"
      + "Пирамид: V = ⅓S<sub>суурь</sub>·h; дөрвөн өнцөгт зөв пирамид S = a² + 2am, апофем m = √(h² + (a/2)²)<br>"
      + "Цилиндр: S = 2πr(r + h), V = πr²h · Конус: S = πr(r + l), l = √(r² + h²), V = ⅓πr²h<br>Бөмбөрцөг: S = 4πr², V = ⁴⁄₃πr³<br>"
      + "<b>⅓ дүрэм:</b> ижил суурь, өндөртэй конус (пирамид) цилиндрийн (призмийн) эзлэхүүний ⅓ байна — усыг 3 удаа юүлж батална.<br>"
      + "<b>Архимедийн нээлт:</b> бөмбөрцөг багтсан цилиндрийн (r, h = 2r) эзлэхүүний ⅔ нь бөмбөрцөг: ⅔·2πr³ = ⁴⁄₃πr³.<br>"
      + "Зөвхөн өндрийг k дахин ихэсгэвэл эзлэхүүн k дахин (шугаман); зөвхөн радиусыг (эсвэл квадрат суурийн талыг) k дахин ихэсгэвэл эзлэхүүн k² дахин; <b>бүх</b> хэмжээсийг k дахин ихэсгэвэл (төсөөтэй биет) гадаргуу k², эзлэхүүн k³ дахин ихэснэ.",
    safety: "Усаар юүлэх туршилтын үед ширээгээ хуурай байлга, асгарсан усыг даруй арчина. Шилэн савыг болгоомжтой барина.",
    steps: ["Биетээ сонгож хэмжээсийг гулсуураар өөрчил — гадаргуу ба эзлэхүүн самбар дээр шууд бодогдоно.", "Томьёоны алхам бүрийг дэвтэртээ бичиж, «Бүртгэх» товчоор хүснэгтэд тэмдэглэ.",
      "Куб, параллелепипедийг «Эзлэхүүнийг үзүүлэх» товчоор нэгж шоогоор дүүргэж, шооны тоо = abc болохыг тоол.", "Конус → цилиндр, пирамид → призм (3 удаа), хагас бөмбөрцөг → цилиндр (2 удаа) юүлж ⅓, ⅔ харьцааг ажигла.",
      "«V(h) график» — өндөр эсвэл радиусаас эзлэхүүн хэрхэн хамаарахыг хүснэгт, графикаар судал.", "«Бодлого» — бодлогын хариуг оруулж шалгуул."],
    params: [
      { k: "shape", n: "Биет", opts: Object.entries(NM), v: "box" },
      { k: "a", n: "Ирмэг / суурийн тал a", u: "см", min: 1, max: 10, step: 1, v: 5 },
      { k: "b", n: "Өргөн b", u: "см", min: 1, max: 10, step: 1, v: 3 },
      { k: "c", n: "Өндөр c", u: "см", min: 1, max: 10, step: 1, v: 4 },
      { k: "r", n: "Радиус r", u: "см", min: 1, max: 6, step: 0.5, v: 3 },
      { k: "h", n: "Өндөр h", u: "см", min: 1, max: 12, step: 0.5, v: 7, fmt: (v) => fx(Number.isFinite(X.p.h) && Math.abs(X.p.h - v) < 0.26 ? X.p.h : v, 2) }, // l-ээр тохируулсан үед h нь 0.5-ын үржвэр биш байж болно
      { k: "l", n: "Налуу өндөр l (апофем m)", u: "см", min: 1, max: 13.5, step: 0.01, v: 7.62 },
      { k: "xv", n: "Графикийн хувьсагч", opts: [["h", "Өндөр (V–h)"], ["r", "Радиус / ирмэг (V–r)"]], v: "h" },
      { k: "pi", n: "π ≈ 3.14 гэж бодох", bool: true, v: true },
      { k: "quick", n: "Хурдан хөдөлгөөн", bool: true, v: true },
    ],
    actions: [{ k: "show", n: "Эзлэхүүнийг үзүүлэх", icon: "drop", pri: true }, { k: "sweep", n: "V(h) график", icon: "board" }, { k: "rec", n: "Бүртгэх", icon: "plus" }, { k: "task", n: "Бодлого", icon: "shuffle" }],
    chart: { x: "Өндөр h, см", y: "Эзлэхүүн V, см³", type: "both", series: [{ n: "V (бодсон)", c: "#7c3aed" }, { n: "бүртгэсэн", c: "#e11d48" }] },
    cols: ["Биет", "Хэмжээс", "S, см²", "V, см³"],
    view: { pos: [-0.5, 7.4, 12.6], target: [-0.3, 2.4, -1.8] },
    reset() { pr = null; prN = 0; score = 0; tried = 0; fb = ""; sweepPts = []; recPts = []; fill = null; X.plotClear(); X.result(null); apply(true); renderUI(); },
    onParam(k, v) {
      if (k === "l") { const sh = X.p.shape, q = sh === "pyr" ? X.p.a / 2 : X.p.r, lmin = Math.hypot(q, 1), lmax = Math.hypot(q, 12), l = clamp(v, lmin, lmax);
        if (sh !== "cone" && sh !== "pyr") return; X.setParam("h", +Math.sqrt(l * l - q * q).toFixed(3)); if (l !== v) X.setParam("l", +l.toFixed(2)); clearRig(); pour = null; buildModel(); drawBoard(); X.step(0); return; }
      if (k === "pi") { drawBoard(); return; }
      if (k === "quick") return;
      if (k === "xv") { chartSetup(); X.plotSet(0, []); X.plotSet(1, recPts.filter((p) => p[2] === X.p.shape + varKey()).map((p) => [p[0], p[1]])); return; }
      if (k === "shape") { pr = null; fb = ""; renderUI(); X.result(null); X.plotSet(0, []); }
      apply(k === "shape"); if (k === "shape") X.plotSet(1, recPts.filter((p) => p[2] === X.p.shape + varKey()).map((p) => [p[0], p[1]])); X.step(0);
    },
    onAction(k) {
      if (k === "show") { const sh = X.p.shape; if (pour || fill && fill.k < fill.n) { X.note("Түр хүлээнэ үү — үзүүлэн явагдаж байна"); return; }
        if (sh === "cube" || sh === "box" || sh === "tri") { clearRig(); if (mdl) mdl.visible = true; startFill(); X.step(2); } else startPour(); }
      else if (k === "sweep") doSweep();
      else if (k === "rec") rec();
      else if (k === "task") genProblem();
    },
    tick(dt) {
      if (fill && fill.k < fill.n) { fill.k = Math.min(fill.n, fill.k + fill.rate * dt); const c = Math.floor(fill.k); if (c !== unitN) { unitN = c; unit.count = c; drawBoard(); }
        if (fill.k >= fill.n) { const sh = X.p.shape, d = D(), V = calc(sh, d).V; X.result(fill.approx ? `Нэг давхаргад <b>${fill.full}</b> шоо бүтнээрээ багтаж, <b>${fill.cut}</b> шоо (саарал) налуу талаар зүсэгдэнэ. Зүсэгдсэн шоонуудын призм доторх хэсгүүд нийлээд ${fx(d.a * d.b / 2 - fill.full, 2)} шоо болох тул давхаргад S<sub>суурь</sub> = ½ab = ${fx(d.a * d.b / 2, 2)} шоо, өндөр h = ${fx(d.h, 1)} давхарга ⇒ V = ½ab·h = <b>${fx(V, 2)} см³</b> — ижил a, b, h хэмжээстэй параллелепипедийн (${fx(d.a * d.b * d.h, 1)} см³) яг тал.`
          : `${fill.n} нэгж шоо = ${fx(sh === "cube" ? d.a : d.a, 0)} × ${fx(sh === "cube" ? d.a : d.b, 0)} × ${fx(sh === "cube" ? d.a : d.c, 0)} ⇒ <b>V = ${fill.n} см³</b>. Нэг давхаргад ${sh === "cube" ? d.a * d.a : d.a * d.b} шоо, ${sh === "cube" ? d.a : d.c} давхарга.`); } }
      if (pour) tickPour(dt);
    },
    read() { const sh = X.p.shape, R = calc(sh, D(), pv()), o = [["Биет", NM[sh]], ["Гадаргуу S", fx(R.S, 2), "см²"], ["Эзлэхүүн V", fx(R.V, 2), "см³"]];
      if (R.l) o.push([sh === "pyr" ? "Апофем m" : "Налуу өндөр l", fx(R.l, 2), "см"]); if (fill) o.push(["Нэгж шоо", `${Math.floor(fill.k)} / ${fill.n}`]); if (pour) o.push(["Юүлэлт", `${pour.i} / ${pour.n}`]); return o; },
    busy: () => !!pour || !!(fill && fill.k < fill.n),
    snap: () => ({ pr, prN, score, tried, fb, fbOk, sw: sweepPts, rc: recPts.slice(-40) }),
    load(s) { if (!s) return; pr = cleanPr(s.pr); prN = sInt(s.prN, 0, 1e6); tried = sInt(s.tried, 0, 1e6); score = sInt(s.score, 0, tried); fb = sStr(s.fb, 300); fbOk = s.fbOk !== false; sweepPts = sPts(s.sw); recPts = sPts(s.rc, 40);
      apply(true); renderUI(); X.plotSet(0, sweepPts); X.plotSet(1, recPts.filter((p) => p[2] === X.p.shape + varKey()).map((p) => [p[0], p[1]])); },
    dispose() { clearRig(); [solidMat, edgeM, dashM, glassM, waterM, rimM, cubeM].forEach((m) => m.dispose()); },
  };
};

/* ======================= func — функцийн график ======================= */
P.func = (X, K) => {
  const T = X.T;
  const TY = { lin: "Шугаман: y = kx + b", qv: "Квадрат: y = a(x − h)² + k", qs: "Квадрат: y = ax² + bx + c", sin: "Синус: y = A·sin(ωx + φ) + d", cos: "Косинус: y = A·cos(ωx + φ) + d" };
  const PK = { lin: ["lk", "lb"], qv: ["qa", "qh", "qk"], qs: ["sa", "sb", "sc"], sin: ["tA", "tw", "tp", "td"], cos: ["tA", "tw", "tp", "td"] };
  const PN = { lk: "k", lb: "b", qa: "a", qh: "h", qk: "k", sa: "a", sb: "b", sc: "c", tA: "A", tw: "ω", tp: "φ", td: "d" };
  const SW = { lk: [-3, 3], lb: [-5, 5], qa: [-2, 2], qh: [-4, 4], qk: [-4, 4], sa: [-2, 2], sb: [-4, 4], sc: [-4, 4], tA: [-3, 3], tw: [0.5, 3], tp: [-180, 180], td: [-3, 3] };
  const ALLP = ["type", "lk", "lb", "qa", "qh", "qk", "sa", "sb", "sc", "tA", "tw", "tp", "td", "tx", "g", "zoom"];
  // g(x): [нэр, функц, олон гишүүнтийн коэффициент [x², x, 1] | null]
  const GF = { none: null, x: ["y = x", (x) => x, [0, 1, 0]], l2: ["y = 2x − 3", (x) => 2 * x - 3, [0, 2, -3]], l3: ["y = −0.5x + 2", (x) => -0.5 * x + 2, [0, -0.5, 2]], c1: ["y = 1", () => 1, [0, 0, 1]],
    q: ["y = x² − 2", (x) => x * x - 2, [1, 0, -2]], s: ["y = sin x", Math.sin, null] };
  const F = (p, x) => { switch (p.type) { case "lin": return p.lk * x + p.lb; case "qv": return p.qa * (x - p.qh) ** 2 + p.qk; case "qs": return p.sa * x * x + p.sb * x + p.sc;
    case "sin": return p.tA * Math.sin(p.tw * x + p.tp * D2R) + p.td; default: return p.tA * Math.cos(p.tw * x + p.tp * D2R) + p.td; } };
  const G = (x) => (GF[X.p.g] ? GF[X.p.g][1](x) : NaN);
  const XR = () => 10 / (+X.p.zoom || 1);
  const trig = () => X.p.type === "sin" || X.p.type === "cos";
  // томьёоны мөр
  const num = (v) => fx(v, 2);
  function poly(terms) { let s = ""; terms.forEach(([c, v]) => { if (Math.abs(c) < 1e-12) return; const a = Math.abs(c), cs = v && Math.abs(a - 1) < 1e-12 ? "" : num(a); s += s ? (c < 0 ? " − " : " + ") + cs + v : (c < 0 ? "−" : "") + cs + v; }); return s || "0"; }
  function piFrac(deg) { const q = deg / 180; if (Math.abs(q) < 1e-9) return "0"; for (const den of [1, 2, 3, 4, 6, 12]) { const nu = q * den; if (Math.abs(nu - Math.round(nu)) < 1e-6) { const n = Math.round(nu), a = Math.abs(n); return (n < 0 ? "−" : "") + (a === 1 ? "" : a) + "π" + (den > 1 ? "/" + den : ""); } } return fx(deg * D2R, 2); }
  function formula(p) {
    if (p.type === "lin") return "y = " + poly([[p.lk, "x"], [p.lb, ""]]);
    if (p.type === "qv") { if (Math.abs(p.qa) < 1e-12) return "y = " + num(p.qk); const a = Math.abs(p.qa) === 1 ? (p.qa < 0 ? "−" : "") : num(p.qa), xx = Math.abs(p.qh) < 1e-12 ? "x²" : `(x ${p.qh > 0 ? "−" : "+"} ${num(Math.abs(p.qh))})²`;
      return "y = " + a + xx + (Math.abs(p.qk) < 1e-12 ? "" : sg(p.qk)); }
    if (p.type === "qs") return "y = " + poly([[p.sa, "x²"], [p.sb, "x"], [p.sc, ""]]);
    const fn = p.type === "sin" ? "sin" : "cos", A = Math.abs(p.tA) === 1 ? (p.tA < 0 ? "−" : "") : num(p.tA) + "·", w = Math.abs(p.tw - 1) < 1e-12 ? "x" : num(p.tw) + "x", ph = Math.abs(p.tp) < 1e-9 ? "" : (p.tp < 0 ? " − " : " + ") + piFrac(Math.abs(p.tp));
    if (Math.abs(p.tA) < 1e-12) return "y = " + num(p.td); // A = 0 — тогтмол функц
    return `y = ${A + fn + "(" + w + ph + ")"}` + (Math.abs(p.td) < 1e-12 ? "" : sg(p.td));
  }
  const cur = () => { const o = { type: X.p.type }; for (const k of PK[X.p.type]) o[k] = X.p[k]; return o; };
  function abc(p) { return p.type === "lin" ? [0, p.lk, p.lb] : p.type === "qv" ? [p.qa, -2 * p.qa * p.qh, p.qa * p.qh * p.qh + p.qk] : p.type === "qs" ? [p.sa, p.sb, p.sc] : null; }
  // ax² + bx + c = 0-ийн бодит шийд (өсөх эрэмбээр); a = b = c = 0 бол {all: true} (бүх x шийд)
  function quadRoots(a, b, c) {
    const out = [], E = 1e-12;
    if (Math.abs(a) < E) { if (Math.abs(b) < E) { if (Math.abs(c) < E) out.all = true; return out; } out.push(-c / b); return out; }
    const Dd = b * b - 4 * a * c, tol = 1e-10 * Math.max(1, b * b, Math.abs(4 * a * c));
    if (Math.abs(Dd) <= tol) out.push(-b / (2 * a)); else if (Dd > 0) { const q = Math.sqrt(Dd); out.push((-b - q) / (2 * a), (-b + q) / (2 * a)); out.sort((u, v) => u - v); }
    return out;
  }
  // тоон аргаар язгуур / огтлолцол: тэмдэг солигдох завсар (хагаслах арга) + шүргэх цэг (|f|-ийн локал минимум нь 0); бүх цэгт 0 бол {all: true}
  function zeros(fn, a, b, n = 800) {
    const out = [], xs = new Float64Array(n + 1), ys = new Float64Array(n + 1); let nz = 0, sc = 1;
    for (let i = 0; i <= n; i++) { xs[i] = a + (b - a) * i / n; ys[i] = fn(xs[i]); if (Math.abs(ys[i]) < 1e-9) nz++; if (Number.isFinite(ys[i])) sc = Math.max(sc, Math.abs(ys[i])); }
    if (nz === n + 1) { out.all = true; return out; }
    const add = (x) => { if (!out.length || Math.abs(x - out[out.length - 1]) > 1e-6) out.push(x); };
    for (let i = 0; i < n; i++) { const y0 = ys[i], y1 = ys[i + 1]; if (!Number.isFinite(y0) || !Number.isFinite(y1)) continue;
      if (y0 === 0) { add(xs[i]); continue; }
      if (y0 * y1 < 0) { let lo = xs[i], hi = xs[i + 1], fl = y0; for (let k = 0; k < 50; k++) { const m = (lo + hi) / 2, fm = fn(m); if (fl * fm <= 0) hi = m; else { lo = m; fl = fm; } } add((lo + hi) / 2); continue; }
      if (i > 0 && y1 !== 0 && y0 * ys[i - 1] > 0 && Math.abs(y0) <= Math.abs(ys[i - 1]) && Math.abs(y0) <= Math.abs(y1)) { // шүргэлт байж болзошгүй — алтан огтлолын хайлт
        let lo = xs[i - 1], hi = xs[i + 1]; const g = 0.6180339887498949, af = (x) => Math.abs(fn(x)); let c1 = hi - g * (hi - lo), c2 = lo + g * (hi - lo), f1 = af(c1), f2 = af(c2);
        for (let k = 0; k < 70; k++) { if (f1 < f2) { hi = c2; c2 = c1; f2 = f1; c1 = hi - g * (hi - lo); f1 = af(c1); } else { lo = c1; c1 = c2; f1 = f2; c2 = lo + g * (hi - lo); f2 = af(c2); } }
        if (Math.min(f1, f2) < 1e-9 * sc) add(f1 < f2 ? c1 : c2); } }
    if (ys[n] === 0) add(xs[n]);
    return out; }

  K.decor();
  const board = K.board({ w: 12.4, h: 6.6, px: 1280, legs: 0.75 }); X.add(board.g, 0, 0.88, -2.8);
  // тооны машин (график зурдаг): цэгийн координатыг харуулна
  const calc = new T.Group(); X.add(calc, 4.7, 0, 1.3, -0.35);
  calc.add(X.rbox(1.5, 0.16, 2.6, 0.08, "#1e293b", { r: 0.45 }));
  const scr = X.screen(1.2, 0.8, { px: 300, bg: "#dfe9d8", fg: "#1f2937" }); scr.mesh.rotation.x = -Math.PI / 2; scr.mesh.position.set(0, 0.17, -0.65); calc.add(scr.mesh);
  for (let r = 0; r < 5; r++) for (let q = 0; q < 4; q++) { const kb = X.rbox(0.24, 0.07, 0.2, 0.03, r === 0 ? "#7c3aed" : q === 3 ? "#f59e0b" : "#475569", { r: 0.5 }); kb.position.set(-0.45 + q * 0.3, 0.15, 0.05 + r * 0.26); calc.add(kb); }
  // шугам, гурвалжин
  const rul = X.box(3.2, 0.04, 0.42, "#fde68a", { r: 0.5 }); X.add(rul, -4.6, 0, 1.9, 0.25);
  const sqs = new T.Mesh(new T.ExtrudeGeometry(new T.Shape([new T.Vector2(0, 0), new T.Vector2(1.6, 0), new T.Vector2(0, 1.1)]), { depth: 0.04, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 0.04, 0), K.own("#93c5fd", { op: 0.75, side: 2 }));
  X.add(sqs, -5.6, 0, 0.9, 0.4);

  const PW = 880; // зургийн талбай (px), баруун тал — тайлбар
  let task = null, solvedN = 0, anim = null, animAcc = 0, dirty = true, info = null;
  const rt = mulberry(424242);
  function analyse() { // самбар, уншилтын мэдээлэл
    const p = cur(), xr = XR(), o = { f: formula(p), lines: [] }, L = o.lines;
    if (p.type === "lin") { const kz = Math.abs(p.lk) < 1e-12;
      L.push([`k = ${num(p.lk)} ${p.lk > 0 ? "> 0 — өсөх функц" : p.lk < 0 ? "< 0 — буурах функц" : "— тогтмол функц"}`, "#0f172a"]);
      L.push([`tg α = k ⇒ α = ${fx(kz ? 0 : (Math.atan(p.lk) / D2R + (p.lk < 0 ? 180 : 0)), 1)}°${p.lk < 0 ? " (мохоо өнцөг)" : ""}`, "#334155"]); L.push([`Oy-тэй огтлолцох цэг: (0; ${num(p.lb)})`, "#334155"]);
      L.push([!kz ? `Тэг (Ox-тэй): x = −b/k = ${num(-p.lb / p.lk)}` : "Тэг: " + (Math.abs(p.lb) < 1e-12 ? "бүх x" : "байхгүй"), "#16a34a"]); o.roots = quadRoots(0, p.lk, p.lb); }
    else if (p.type === "qv" || p.type === "qs") { const [a, b, c] = abc(p);
      if (Math.abs(a) < 1e-12) { L.push([Math.abs(b) < 1e-12 ? "a = 0, b = 0 ⇒ тогтмол функц (квадрат биш)!" : "a = 0 ⇒ квадрат биш, шугаман функц!", "#dc2626"]); o.roots = quadRoots(0, b, c);
        L.push([o.roots.all ? "Тэг: бүх x" : o.roots.length ? `Тэг (Ox-тэй): x = ${num(o.roots[0])}` : "Тэг: байхгүй", "#16a34a"]); }
      else { const qv = p.type === "qv", x0 = qv ? p.qh : -b / (2 * a), y0 = qv ? p.qk : c - b * b / (4 * a), Dd = qv ? -4 * a * p.qk : b * b - 4 * a * c; o.vertex = [x0, y0];
        const dz = Math.abs(Dd) <= 1e-10 * Math.max(1, b * b, Math.abs(4 * a * c)), sq = Math.sqrt(Math.max(0, Dd));
        if (qv) L.push([`= ${poly([[a, "x²"], [b, "x"], [c, ""]])}`, "#334155"]);
        L.push([`Орой (${num(x0)}; ${num(y0)}), тэнхлэг x = ${num(x0)}`, "#7c3aed"]);
        L.push([`a ${a > 0 ? "> 0: салаа дээш, y ≥" : "< 0: салаа доош, y ≤"} ${num(y0)}`, "#334155"]);
        L.push([`D = b² − 4ac = ${dz ? "0" : num(Dd)}`, "#0f172a"]);
        o.roots = dz ? [x0] : Dd > 0 ? [x0 - sq / (2 * Math.abs(a)), x0 + sq / (2 * Math.abs(a))] : [];
        L.push([dz ? `D = 0 ⇒ нэг (давхар) язгуур x = ${num(x0)}` : Dd > 0 ? `D > 0 ⇒ x₁ = ${num(o.roots[0])}, x₂ = ${num(o.roots[1])}` : "D < 0 ⇒ бодит язгуургүй", "#16a34a"]); } }
    else { const A = Math.abs(p.tA), Tp = TAU / p.tw, fz = zeros((x) => F(p, x), -xr, xr);
      L.push([`Далайц |A| = ${num(A)}, үе T = 2π/ω = ${num(Tp)}`, "#0f172a"]);
      if (A < 1e-12) L.push(["A = 0 ⇒ тогтмол функц y = d", "#dc2626"]);
      if (p.tA < 0) L.push(["A < 0: y = d шулуунд тусгагдана", "#334155"]);
      L.push([`Шилжилт: ${Math.abs(p.tp) < 1e-9 ? "байхгүй" : `|φ|/ω = ${num(Math.abs(p.tp) * D2R / p.tw)} (${p.tp > 0 ? "зүүн" : "баруун"} тийш)`}`, "#334155"]);
      L.push([`Утгын муж: [${num(p.td - A)}; ${num(p.td + A)}]`, "#7c3aed"]); L.push([fz.all ? "Тэг: бүх x (y = 0)" : `Тэгийн тоо (харагдах хэсэгт): ${fz.length}`, "#16a34a"]); o.roots = fz; }
    if (GF[X.p.g]) { const fc = abc(p), gc = GF[X.p.g][2];
      const xs = fc && gc ? quadRoots(fc[0] - gc[0], fc[1] - gc[1], fc[2] - gc[2]) : zeros((x) => F(p, x) - G(x), -xr, xr); o.inter = xs.map((x) => [x, G(x)]); o.inter.all = !!xs.all;
      o.gl = [`g(x): ${GF[X.p.g][0]}`, xs.all ? "f ≡ g: графикууд давхцана" : xs.length ? "f = g: " + o.inter.slice(0, 3).map(([x, y]) => `(${num(x)}; ${num(y)})`).join(", ") + (xs.length > 3 ? " …" : "") : fc && gc ? "f ба g огтлолцохгүй" : "f ба g огтлолцохгүй (харагдах хэсэгт)"]; }
    const tx = X.p.tx; o.P = [tx, F(p, tx)];
    return o;
  }
  function draw() {
    dirty = false; info = analyse(); const p = cur(), xr = XR(), I = info;
    board.draw((c, W, H) => {
      const sx = PW / (2 * xr), yr = H / 2 / sx, X0 = PW / 2, Y0 = H / 2, tx = (x) => X0 + x * sx, ty = (y) => Y0 - y * sx;
      c.fillStyle = "#fdfefe"; c.fillRect(0, 0, W, H);
      c.save(); c.beginPath(); c.rect(0, 0, PW, H); c.clip();
      // тор
      const gs = xr <= 5 ? 0.5 : xr <= 10 ? 1 : 2, ls = xr <= 5 ? 1 : xr <= 10 ? 2 : 5;
      c.lineWidth = 1; c.strokeStyle = "#e2e8f0";
      if (trig()) { for (let k = -Math.ceil(xr / (Math.PI / 2)); k * Math.PI / 2 <= xr; k++) { c.beginPath(); c.moveTo(tx(k * Math.PI / 2), 0); c.lineTo(tx(k * Math.PI / 2), H); c.stroke(); } }
      else for (let x = -Math.floor(xr / gs) * gs; x <= xr; x += gs) { c.beginPath(); c.moveTo(tx(x), 0); c.lineTo(tx(x), H); c.stroke(); }
      for (let y = -Math.floor(yr / gs) * gs; y <= yr; y += gs) { c.beginPath(); c.moveTo(0, ty(y)); c.lineTo(PW, ty(y)); c.stroke(); }
      // тэнхлэг
      c.strokeStyle = "#334155"; c.lineWidth = 3; c.beginPath(); c.moveTo(0, Y0); c.lineTo(PW, Y0); c.moveTo(X0, H); c.lineTo(X0, 0); c.stroke();
      c.fillStyle = "#334155"; c.beginPath(); c.moveTo(PW, Y0); c.lineTo(PW - 18, Y0 - 9); c.lineTo(PW - 18, Y0 + 9); c.fill(); c.beginPath(); c.moveTo(X0, 0); c.lineTo(X0 - 9, 18); c.lineTo(X0 + 9, 18); c.fill();
      txt(c, "x", PW - 18, Y0 + 30, 30, "#334155", "center", 800); txt(c, "y", X0 + 24, 18, 30, "#334155", "center", 800); txt(c, "O", X0 - 16, Y0 + 20, 24, "#334155", "center", 700);
      if (trig()) { for (let k = -Math.floor(xr / (Math.PI / 2)); k * Math.PI / 2 <= xr; k++) if (k && (xr < 6 || k % 2 === 0)) txt(c, piFrac(k * 90), tx(k * Math.PI / 2), Y0 + 22, 21, "#475569", "center", 700); }
      else for (let x = -Math.floor(xr / ls) * ls; x <= xr; x += ls) if (Math.abs(x) > 1e-9 && Math.abs(x) < xr - 0.2) { c.fillRect(tx(x) - 1, Y0 - 6, 2, 12); txt(c, fx(x, 1), tx(x), Y0 + 22, 21, "#475569", "center", 700); }
      for (let y = -Math.floor(yr / ls) * ls; y <= yr; y += ls) if (Math.abs(y) > 1e-9 && Math.abs(y) < yr - 0.3) { c.fillRect(X0 - 6, ty(y) - 1, 12, 2); txt(c, fx(y, 1), X0 - 12, ty(y), 21, "#475569", "right", 700); }
      const curve = (fn, col, lw, dash) => { c.strokeStyle = col; c.lineWidth = lw; c.setLineDash(dash || []); c.beginPath(); let on = false;
        for (let px = 0; px <= PW; px += 2) { const x = (px - X0) / sx, y = fn(x); if (!Number.isFinite(y)) { on = false; continue; } const py = clamp(ty(y), -2000, H + 2000); on ? c.lineTo(px, py) : c.moveTo(px, py); on = true; }
        c.stroke(); c.setLineDash([]); };
      if (anim && anim.ghost) anim.ghost.forEach((q) => curve((x) => F(q, x), "rgba(37,99,235,.22)", 3));
      if (p.type !== "lin" && I.vertex) { c.strokeStyle = "#a78bfa"; c.setLineDash([8, 8]); c.lineWidth = 2; c.beginPath(); c.moveTo(tx(I.vertex[0]), 0); c.lineTo(tx(I.vertex[0]), H); c.stroke(); c.setLineDash([]); }
      if (trig()) { [p.td + Math.abs(p.tA), p.td - Math.abs(p.tA)].forEach((y) => { c.strokeStyle = "#c4b5fd"; c.setLineDash([10, 8]); c.lineWidth = 2; c.beginPath(); c.moveTo(0, ty(y)); c.lineTo(PW, ty(y)); c.stroke(); }); c.setLineDash([]); }
      if (task) curve((x) => F(task.p, x), "#f59e0b", 6, [18, 12]);
      if (GF[X.p.g]) curve(G, "#e11d48", 4);
      curve((x) => F(p, x), "#2563eb", 6);
      const dot = (x, y, col, r = 8) => { if (Math.abs(x) > xr || Math.abs(y) > yr) return; c.fillStyle = col; c.beginPath(); c.arc(tx(x), ty(y), r, 0, TAU); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke(); };
      (I.roots || []).forEach((x) => dot(x, 0, "#16a34a"));
      if (I.vertex) { dot(I.vertex[0], I.vertex[1], "#7c3aed", 10); txt(c, `(${num(I.vertex[0])}; ${num(I.vertex[1])})`, tx(I.vertex[0]) + 14, ty(I.vertex[1]) + (p.type !== "lin" && abc(p)[0] > 0 ? 26 : -26), 24, "#6d28d9", "left", 800); }
      if (p.type === "lin") dot(0, p.lb, "#0ea5e9");
      (I.inter || []).forEach(([x, y]) => { dot(x, y, "#be123c", 9); txt(c, `(${num(x)}; ${num(y)})`, tx(x) + 12, ty(y) - 22, 22, "#be123c", "left", 800); });
      // мөрдөх цэг P
      const [px0, py0] = I.P;
      if (Number.isFinite(py0) && Math.abs(py0) <= yr) { c.strokeStyle = "#f43f5e"; c.setLineDash([6, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(tx(px0), ty(py0)); c.lineTo(tx(px0), Y0); c.moveTo(tx(px0), ty(py0)); c.lineTo(X0, ty(py0)); c.stroke(); c.setLineDash([]);
        dot(px0, py0, "#f43f5e", 10); const lx = tx(px0) > PW - 230 ? tx(px0) - 14 : tx(px0) + 14; txt(c, `P(${num(px0)}; ${num(py0)})`, lx, ty(py0) - 26, 26, "#be123c", tx(px0) > PW - 230 ? "right" : "left", 800); }
      c.restore();
      // тайлбар (баруун багана)
      c.fillStyle = "#f5f3ff"; c.fillRect(PW, 0, W - PW, H); c.fillStyle = "#7c3aed"; c.fillRect(PW, 0, W - PW, 70);
      const LX = PW + 18, MW = W - PW - 34; txt(c, TY[p.type].split(":")[0] + " функц", LX, 36, 36, "#ffffff", "left", 800, MW);
      let y = 112; txt(c, "f(x): " + I.f.replace("y = ", ""), LX, y, 34, "#1d4ed8", "left", 800, MW); y += 50;
      I.lines.forEach(([s, col]) => { txt(c, s, LX, y, 26, col, "left", 700, MW); y += 40; });
      if (I.gl) { y += 6; I.gl.forEach((s, i) => { txt(c, s, LX, y, 26, "#be123c", "left", i ? 700 : 800, MW); y += 38; }); }
      y += 6; txt(c, `P: x = ${num(I.P[0])} ⇒ f(x) = ${num(I.P[1])}`, LX, y, 26, "#be123c", "left", 800, MW); y += 44;
      if (task) { txt(c, task.ok ? "✓ Таалаа! Графикууд давхцлаа" : "Даалгавар: улбар шар тасархай", LX, H - 82, 28, task.ok ? "#15803d" : "#b45309", "left", 800, MW);
        txt(c, task.ok || task.show ? formula(task.p) : "муруйтай давхцуул (параметр тааруул)", LX, H - 40, 26, task.ok ? "#15803d" : "#b45309", "left", 700, MW); }
      if (anim) txt(c, `${PN[anim.keys[anim.i]]} өөрчлөгдөж байна: ${num(X.p[anim.keys[anim.i]])}`, PW / 2, H - 30, 30, "#1d4ed8", "center", 800);
    });
    scr.set([`x=${fx(I.P[0], 2)}`, `y=${fx(I.P[1], 3)}`]);
    plotChart();
  }
  function plotChart() {
    const p = cur(), xr = XR(), yr = xr * board.H / PW, pts = [], gp = [], tp = [];
    for (let i = 0; i <= 240; i++) { const x = -xr + 2 * xr * i / 240, y = F(p, x); pts.push([x, clamp(y, -yr * 3, yr * 3)]); if (GF[X.p.g]) gp.push([x, clamp(G(x), -yr * 3, yr * 3)]); if (task) tp.push([x, clamp(F(task.p, x), -yr * 3, yr * 3)]); }
    X.chartCfg({ xr: [-xr, xr], yr: [-yr, yr], lines: [{ y: 0, c: "#94a3b8" }, { x: 0, c: "#94a3b8" }, { x: X.p.tx, n: "P", c: "#e11d48" }] });
    X.plotSet(0, pts); X.plotSet(1, gp); X.plotSet(2, tp);
  }
  function checkTask() {
    if (!task || task.ok) return; const xr = XR(), p = cur(); let m = 0;
    for (let i = 0; i <= 120; i++) { const x = -xr + 2 * xr * i / 120; m = Math.max(m, Math.abs(F(p, x) - F(task.p, x))); }
    if (m < 0.03) { task.ok = true; solvedN++; X.row([`Таах №${task.n}`, formula(task.p), `${task.tries} өөрчлөлт`]); X.result(`<b>Таалаа!</b> Графикийн томьёо: ${formula(task.p)}. Оролдлого: ${task.tries} удаа параметр өөрчилсөн.`); X.step(5); X.note("Зөв! Графикууд давхцлаа"); }
  }
  function newTask() {
    const ty2 = X.p.type, pick = (a) => a[Math.floor(rt() * a.length)];
    let p;
    for (let tries = 0; tries < 30; tries++) {
      p = { type: ty2 };
      if (ty2 === "lin") { p.lk = pick([-3, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 3]); p.lb = pick([-4, -3, -2, -1, 0, 1, 2, 3, 4]); }
      else if (ty2 === "qv") { p.qa = pick([-2, -1, -0.5, 0.5, 1, 2]); p.qh = pick([-4, -3, -2, -1, 1, 2, 3, 4]); p.qk = pick([-4, -3, -2, -1, 0, 1, 2, 3]); }
      else if (ty2 === "qs") { const a = pick([-1, 1, 2, -2, 0.5]), x1 = pick([-4, -3, -2, -1, 0]), x2 = pick([1, 2, 3, 4]); p.sa = a; p.sb = -a * (x1 + x2); p.sc = a * x1 * x2; if (Math.abs(p.sb) > 8 || Math.abs(p.sc) > 8) continue; }
      else { p.tA = pick([-3, -2, -1, 1, 2, 3, 0.5, 1.5]); p.tw = pick([0.5, 1, 2]); p.tp = pick([-90, -45, 0, 45, 90, 60]); p.td = pick([-2, -1, 0, 1, 2]); }
      let m = 0; for (let i = 0; i <= 60; i++) { const x = -10 + i / 3; m = Math.max(m, Math.abs(F(p, x) - F(cur(), x))); } if (m > 0.5) break;
    }
    task = { p, n: (task?.n || 0) + 1, tries: 0, ok: false, show: false }; X.result(null); dirty = true;
    X.note("Улбар шар тасархай муруйтай давхцтал параметрүүдийг тааруул");
  }
  // хамтрагчийн даалгавар: төрлийг мэдэгдэх жагсаалтаар, коэффициентийг тоогоор шалгана
  function cleanTask(t) {
    if (!t || typeof t !== "object" || !t.p || typeof t.p !== "object" || typeof t.p.type !== "string" || !Object.prototype.hasOwnProperty.call(PK, t.p.type)) return null;
    const p = { type: t.p.type }; for (const k of PK[p.type]) p[k] = sNum(t.p[k], -1000, 1000);
    return { p, n: sInt(t.n, 0, 1e6), tries: sInt(t.tries, 0, 1e7), ok: t.ok === true, show: t.show === true };
  }
  function startAnim() {
    if (anim) return; const keys = PK[X.p.type].slice(), v0 = {}; keys.forEach((k) => (v0[k] = X.p[k]));
    anim = { keys, i: 0, t: 0, v0, ghost: null }; setGhost(); X.step(1);
  }
  function setGhost() { const k = anim.keys[anim.i], [lo, hi] = SW[k]; anim.ghost = [0, 1, 2, 3, 4].map((j) => { const q = cur(); for (const kk of anim.keys) q[kk] = anim.v0[kk]; q[k] = lerp(lo, hi, j / 4); return q; }); }
  function tickAnim(dt) {
    const DUR = 3.2; anim.t += dt; const k = anim.keys[anim.i], [lo, hi] = SW[k], v0 = anim.v0[k], u = anim.t / DUR;
    let v = u < 1 / 3 ? lerp(v0, hi, ease(u * 3)) : u < 2 / 3 ? lerp(hi, lo, ease(u * 3 - 1)) : lerp(lo, v0, ease(u * 3 - 2));
    if (k === "tw") v = Math.max(0.2, v);
    X.p[k] = v; X.setParam(k, +v.toFixed(3));
    if (u >= 1) { X.setParam(k, v0); anim.i++; anim.t = 0; if (anim.i >= anim.keys.length) { anim = null; dirty = true; return; } setGhost(); }
    animAcc += dt; if (animAcc > 0.06) { animAcc = 0; dirty = true; }
  }
  function table() {
    const p = cur(), xs = trig() ? [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => [k * Math.PI / 4, piFrac(k * 45)]) : (p.type === "qv" ? [-3, -2, -1, 0, 1, 2, 3].map((d) => p.qh + d) : [-3, -2, -1, 0, 1, 2, 3]).map((x) => [x, fx(x, 2)]);
    for (const [x, lab] of xs) X.row([trig() && Math.abs(x) > 1e-12 ? `${lab} ≈ ${fx(x, 2)}` : lab, fx(F(p, x), 3), GF[X.p.g] ? fx(G(x), 3) : "—"]);
    X.result(`<b>Утгын хүснэгт:</b> ${formula(p)} — x-ийн ${xs.length} утгад y-г бодлоо. Цэгүүдийг координатын хавтгайд тэмдэглэж холбоход график гарна.`); X.step(3);
  }
  function setType() { K.vis(ALLP, ["type", ...PK[X.p.type], "tx", "g", "zoom"]); X.act("show", { disabled: !task || task.ok }); }
  return {
    title: "Функцийн график",
    goal: "Шугаман, квадрат, тригонометрийн функцийн графикийг параметрээр нь судлах: <b>k, b</b> — налалт ба шилжилт; <b>a, h, k</b> — парабол сунах, шилжих; <b>A, ω, φ, d</b> — далайц, үе, фазын шилжилт; язгуур, оройн цэг, хоёр функцийн огтлолцлыг олох.",
    kit: ["Ухаалаг самбар (координатын хавтгай)", "График зурдаг тооны машин", "Шугам, гурвалжин", "Торон (миллиметрийн) цаас", "Харандаа, баллуур"],
    theory: "<b>Шугаман функц</b> y = kx + b: k — өнцгийн коэффициент (tg α = k), k > 0 бол өснө; b — Oy тэнхлэгийг (0; b) цэгт огтолно; тэг x = −b/k.<br>"
      + "<b>Квадрат функц</b> y = ax² + bx + c = a(x − h)² + k: орой (h; k), h = −b/2a; a > 0 бол параболын салаа дээш (хамгийн бага утга k), a < 0 бол доош (хамгийн их утга k), |a| их байх тусам парабол нарийн.<br>"
      + "Дискриминант D = b² − 4ac: D > 0 — хоёр язгуур x₁,₂ = (−b ± √D)/2a; D = 0 — нэг; D < 0 — бодит язгуургүй.<br>"
      + "<b>Тригонометр</b> y = A·sin(ωx + φ) + d: далайц |A|, үе T = 2π/ω, фазын шилжилт φ/ω (φ > 0 — зүүн тийш), дунд шугам y = d, утгын муж [d − |A|; d + |A|]. cos x = sin(x + π/2).<br>"
      + "Хоёр функцийн огтлолцол: f(x) = g(x) тэгшитгэлийн шийд. Энд тэмдэг солигдох завсрыг олж, хагаслах (бисекц) аргаар нарийвчилж бодно.",
    safety: "Дэлгэцийн өмнө 20 минут тутамд 20 секунд алсыг хар (20–20–20). Сандал, ширээний өндрийг тохируул.",
    steps: ["Функцийн төрлийг сонгож, гулсуураар параметрийг өөрчилж графикийн өөрчлөлтийг ажигла.", "«Параметрийн нөлөө» — параметр бүр графикийг хэрхэн шилжүүлж, сунгаж буйг үз.",
      "Квадрат функцийн орой, дискриминант, язгуурыг самбараас уншиж, гараар бодсонтойгоо тулга.", "«Утгын хүснэгт» зохиож, P цэгийн x-ийг өөрчлөн координатыг унш («Цэг бүртгэх»).",
      "g(x)-ийг сонгож хоёр функцийн огтлолцлын цэгийг ол.", "«Графикийг таах» — улбар шар тасархай графикийн томьёог параметр тааруулж ол."],
    params: [
      { k: "type", n: "Функц", opts: Object.entries(TY), v: "qv" },
      { k: "lk", n: "k (налалт)", min: -5, max: 5, step: 0.1, v: 1 },
      { k: "lb", n: "b (шилжилт)", min: -8, max: 8, step: 0.5, v: 1 },
      { k: "qa", n: "a", min: -3, max: 3, step: 0.1, v: 1 },
      { k: "qh", n: "h (оройн x)", min: -8, max: 8, step: 0.5, v: 1 },
      { k: "qk", n: "k (оройн y)", min: -8, max: 8, step: 0.5, v: -3 },
      { k: "sa", n: "a", min: -3, max: 3, step: 0.1, v: 1 },
      { k: "sb", n: "b", min: -8, max: 8, step: 0.5, v: -2 },
      { k: "sc", n: "c", min: -8, max: 8, step: 0.5, v: -3 },
      { k: "tA", n: "A (далайц)", min: -4, max: 4, step: 0.1, v: 2 },
      { k: "tw", n: "ω (тойрог давтамж)", min: 0.2, max: 4, step: 0.1, v: 1 },
      { k: "tp", n: "φ (фаз)", min: -180, max: 180, step: 15, v: 0, fmt: (v) => `${v}° = ${piFrac(v)}` },
      { k: "td", n: "d (босоо шилжилт)", min: -4, max: 4, step: 0.5, v: 0 },
      { k: "tx", n: "P цэгийн x", min: -10, max: 10, step: 0.1, v: 2 },
      { k: "g", n: "Хоёр дахь функц g(x)", opts: [["none", "— байхгүй —"], ...Object.entries(GF).filter(([k]) => k !== "none").map(([k, v]) => [k, v[0]])], v: "none" },
      { k: "zoom", n: "Масштаб", opts: [["1", "x: −10 … 10"], ["2", "x: −5 … 5 (томруулсан)"], ["0.5", "x: −20 … 20"]], v: "1" },
    ],
    actions: [{ k: "anim", n: "Параметрийн нөлөө", icon: "play", pri: true }, { k: "task", n: "Графикийг таах", icon: "shuffle" }, { k: "show", n: "Хариуг харах", icon: "eye" },
      { k: "tbl", n: "Утгын хүснэгт", icon: "board" }, { k: "rec", n: "Цэг бүртгэх", icon: "plus" }],
    chart: { x: "x", y: "y", type: "line", series: [{ n: "f(x)", c: "#2563eb" }, { n: "g(x)", c: "#e11d48" }, { n: "даалгавар", c: "#f59e0b" }] },
    cols: ["x", "f(x)", "g(x)"],
    view: { pos: [0, 4.7, 13.8], target: [0, 4.0, -2.8] },
    reset() { task = null; anim = null; solvedN = 0; X.result(null); setType(); dirty = true; draw(); },
    onParam(k) {
      if (k === "type") { if (task && task.p.type !== X.p.type) task = null; setType(); X.step(0); }
      if (anim && k !== "tx" && k !== "g" && k !== "zoom") { /* хэрэглэгч гараар өөрчилбөл хөдөлгөөнийг зогсооно */ if (!PK[X.p.type].includes(k) || Math.abs(X.p[k] - (anim.v0[k] ?? X.p[k])) > 1e-9) { const a = anim; anim = null; for (const kk of a.keys) if (kk !== k) X.setParam(kk, a.v0[kk]); } }
      if (task && PK[X.p.type].includes(k)) { task.tries++; checkTask(); }
      if (k === "g" && X.p.g !== "none") X.step(4);
      if ((X.p.type === "qv" || X.p.type === "qs") && k !== "tx") X.step(2);
      if (k === "tx") X.step(3);
      dirty = true;
    },
    onAction(k) {
      if (k === "anim") startAnim();
      else if (k === "task") { newTask(); setType(); }
      else if (k === "show") { if (!task) { X.note("Эхлээд «Графикийг таах» товчийг дарна уу"); return; } task.show = true; X.result(`Хариу: <b>${formula(task.p)}</b>`); dirty = true; }
      else if (k === "tbl") table();
      else if (k === "rec") { const p = cur(), x = X.p.tx; X.row([fx(x, 2), fx(F(p, x), 3), GF[X.p.g] ? fx(G(x), 3) : "—"]); X.step(3); }
    },
    tick(dt) { if (anim) tickAnim(dt); if (dirty) draw(); },
    read() { const I = info || analyse(), o = [["f(x)", I.f]];
      o.push(["P(x; y)", `(${num(I.P[0])}; ${num(I.P[1])})`]);
      if (I.vertex) o.push(["Орой", `(${num(I.vertex[0])}; ${num(I.vertex[1])})`]);
      o.push(["Тэг (язгуур)", I.roots && I.roots.all ? "бүх x" : I.roots && I.roots.length ? I.roots.slice(0, 4).map(num).join("; ") + (I.roots.length > 4 ? " …" : "") : "байхгүй"]);
      if (I.inter) o.push(["f = g", I.inter.all ? "давхцана (бүх x)" : I.inter.length ? I.inter.slice(0, 3).map(([x, y]) => `(${num(x)}; ${num(y)})`).join(" ") + (I.inter.length > 3 ? " …" : "") : "огтлолцохгүй"]);
      if (task) o.push(["Таах", task.ok ? "✓" : `${task.tries} өөрчлөлт`]); return o; },
    busy: () => !!anim,
    snap: () => ({ task, solvedN }),
    load(s) { if (!s) return; task = cleanTask(s.task); solvedN = sInt(s.solvedN, 0, 1e6); anim = null; setType(); dirty = true; draw(); },
  };
};

/* ======================= prob — магадлалын туршилт ======================= */
P.prob = (X, K) => {
  const T = X.T;
  const EXN = { d1: "1 шоо", d2: "2 шоо (нийлбэр)", coin: "Зоос (n ширхэг)" };
  const EV = {
    d1: { six: ["6 буух", (v) => v === 6], even: ["Тэгш тоо буух", (v) => v % 2 === 0], ge5: ["5 буюу 6 буух", (v) => v >= 5], prime: ["Анхны тоо (2, 3, 5) буух", (v) => v === 2 || v === 3 || v === 5] },
    d2: { ge9: ["Нийлбэр ≥ 9", (a, b) => a + b >= 9], s7: ["Нийлбэр = 7", (a, b) => a + b === 7], dbl: ["Давхар (ижил тоо)", (a, b) => a === b], le4: ["Нийлбэр ≤ 4", (a, b) => a + b <= 4], has6: ["Дор хаяж нэг нь 6", (a, b) => a === 6 || b === 6] },
    coin: { all: ["Бүгд сүлд", (k, n) => k === n], atl1: ["Дор хаяж 1 сүлд", (k) => k >= 1], k1: ["Яг 1 сүлд", (k) => k === 1], maj: ["Сүлд нь тооноосоо олон", (k, n) => k > n / 2] },
  };
  const EK = { d1: "ev1", d2: "ev2", coin: "evc" };
  const ALLP = ["exp", "nc", "ev1", "ev2", "evc", "N", "view", "quick", "seed"];
  const C = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return r; };
  const TX = -1.7, TZ = 0.6, FL = 0.06, DS = 0.8, CR = 0.46, CT = 0.08;
  K.decor();
  const board = K.board({ w: 8.6, h: 4.7 }); X.add(board.g, 3.6, 1.15, -6.84);
  // шоо шидэх тавиур: модон хүрээ, ногоон эсгий
  const tray = X.add(new T.Group(), TX, 0, TZ);
  tray.add(X.box(6.6, FL, 4.6, "#166534", { r: 0.95 }));
  [[0, 2.37, 6.9, 0.15], [0, -2.37, 6.9, 0.15], [3.37, 0, 0.15, 4.6], [-3.37, 0, 0.15, 4.6]].forEach(([x, z, w, d]) => { const b = X.box(w, 0.42, d, "#9a6b3f", { r: 0.6 }); b.position.set(x, 0, z); tray.add(b); });
  // шооны нүүрний текстур (+x,−x,+y,−y,+z,−z → 2,5,1,6,3,4; эсрэг талуудын нийлбэр 7)
  const VAL = [2, 5, 1, 6, 3, 4], FN = { 1: [0, 1, 0], 6: [0, -1, 0], 2: [1, 0, 0], 5: [-1, 0, 0], 3: [0, 0, 1], 4: [0, 0, -1] };
  const PIPS = { 1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[34, 34], [64, 64], [94, 94]], 4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[34, 34], [94, 34], [64, 64], [34, 94], [94, 94]], 6: [[34, 30], [94, 30], [34, 64], [94, 64], [34, 98], [94, 98]] };
  const faceTex = (v) => { const cv = K.canvas(128, 128), c = cv.getContext("2d"); c.fillStyle = "#d6d3d1"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#fafaf9"; rrect(c, 3, 3, 122, 122, 22); c.fill();
    PIPS[v].forEach(([x, y]) => { c.fillStyle = v === 1 ? "#dc2626" : "#111827"; c.beginPath(); c.arc(x, y, v === 1 ? 17 : 11, 0, TAU); c.fill(); }); return K.ctex(cv); };
  const dieMats = VAL.map((v) => new T.MeshStandardMaterial({ map: faceTex(v), roughness: 0.35 }));
  const dieGeo = new T.BoxGeometry(DS, DS, DS);
  const dice = [0, 1].map(() => { const m = new T.Mesh(dieGeo, dieMats); m.castShadow = true; X.add(m); return { m, plan: null }; });
  // зоос: сүлд тал (+y), тоон тал (−y)
  const coinTex = (heads) => { const cv = K.canvas(256, 256), c = cv.getContext("2d"), gr = c.createRadialGradient(110, 100, 20, 128, 128, 128); gr.addColorStop(0, "#fde68a"); gr.addColorStop(1, "#b7791f");
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256); c.strokeStyle = "#92400e"; c.lineWidth = 8; c.beginPath(); c.arc(128, 128, 112, 0, TAU); c.stroke();
    c.fillStyle = "#78350f"; c.strokeStyle = "#78350f";
    if (heads) { c.beginPath(); c.moveTo(128, 46); c.quadraticCurveTo(142, 66, 128, 80); c.quadraticCurveTo(114, 66, 128, 46); c.fill(); // гал
      c.lineWidth = 6; c.beginPath(); c.arc(128, 104, 16, 0, TAU); c.stroke(); c.beginPath(); c.arc(128, 128, 22, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); // нар, сар
      c.fillRect(102, 150, 52, 8); c.fillRect(102, 164, 52, 8); txt(c, "СҮЛД", 128, 204, 34, "#78350f", "center", 800); }
    else { txt(c, "₮", 128, 104, 110, "#78350f", "center", 800); txt(c, "100", 128, 186, 52, "#78350f", "center", 800); }
    return K.ctex(cv); };
  const coinMats = [K.own("#b7791f", { m: 0.7, r: 0.35 }), new T.MeshStandardMaterial({ map: coinTex(true), metalness: 0.45, roughness: 0.4 }), new T.MeshStandardMaterial({ map: coinTex(false), metalness: 0.45, roughness: 0.4 })];
  const coinGeo = new T.CylinderGeometry(CR, CR, CT, 40);
  const coins = Array.from({ length: 8 }, () => { const m = new T.Mesh(coinGeo, coinMats); m.castShadow = true; X.add(m); return { m, plan: null }; });
  const slot = (i, n) => { const row = n > 4 ? Math.floor(i / 4) : 0, cols = n > 4 ? 4 : n, col = n > 4 ? i % 4 : i, nr = n > 4 ? 2 : 1;
    return [TX + (col - (cols - 1) / 2) * 1.35, TZ + (row - (nr - 1) / 2) * 1.6]; };
  const labL = X.label("", [TX, 1.6, TZ]);

  // ---- төлөв ----
  let rng = mulberry(1), rv = mulberry(99), N = 0, m = 0, cnt = [], lln = [], last = null, seq = new Uint8Array(100000), seqN = 0, runs = 0, queue = [], cur = null, runInfo = null;
  const q1 = new T.Quaternion(), q2 = new T.Quaternion(), q3 = new T.Quaternion(), vA = new T.Vector3(), vB = new T.Vector3(), UP = new T.Vector3(0, 1, 0), m4 = new T.Matrix4();
  const ex = () => X.p.exp, nc = () => (ex() === "coin" ? +X.p.nc : 0);
  const evKey = () => X.p[EK[ex()]], evName = () => EV[ex()][evKey()][0];
  const ncat = () => (ex() === "d1" ? 6 : ex() === "d2" ? 36 : nc() + 1);
  const evOf = (code) => { const e = EV[ex()][evKey()][1]; return ex() === "d1" ? e(code + 1) : ex() === "d2" ? e(Math.floor(code / 6) + 1, code % 6 + 1) : e(code, nc()); };
  function theo() { // онолын магадлал [m, n, P]
    const e = ex(); let a = 0, b = 0;
    if (e === "d1") { for (let v = 0; v < 6; v++) if (evOf(v)) a++; b = 6; } else if (e === "d2") { for (let v = 0; v < 36; v++) if (evOf(v)) a++; b = 36; }
    else { const n = nc(); b = 2 ** n; for (let k = 0; k <= n; k++) if (evOf(k)) a += C(n, k); }
    return [a, b, a / b];
  }
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const frac = () => { const [a, b, p] = theo(), g = gcd(a, b) || 1; return `${a}/${b}${a && g > 1 && a !== b ? ` = ${a / g}/${b / g}` : ""} ${a === 0 || a === b ? "=" : "≈"} ${fx(p, 3)}`; };
  function sample() { // нэг шидэлт → код
    const e = ex(); if (e === "d1") { const v = 1 + Math.floor(rng() * 6); return { code: v - 1, vals: [v] }; }
    if (e === "d2") { const a = 1 + Math.floor(rng() * 6), b = 1 + Math.floor(rng() * 6); return { code: (a - 1) * 6 + b - 1, vals: [a, b] }; }
    const n = nc(), hs = []; let k = 0; for (let i = 0; i < n; i++) { const h = rng() < 0.5; hs.push(h); if (h) k++; } return { code: k, vals: hs };
  }
  const every = (n) => (n <= 100 ? 1 : n <= 1000 ? 10 : n <= 10000 ? 100 : 1000);
  function apply(o) { if (N >= seq.length) return false; seq[seqN++] = o.code; N++; cnt[o.code]++; if (evOf(o.code)) m++; if (N % every(N) === 0) { lln.push([N, +(m / N).toFixed(5)]); if (lln.length > 2000) lln.shift(); } last = o; return true; }
  function resetStats() { reseed(); N = 0; m = 0; cnt = new Array(ncat()).fill(0); lln = []; last = null; seqN = 0; runs = 0; queue = []; cur = null; runInfo = null; X.clearRows(); X.plotClear(); X.result(null); idlePose(); }
  function recomputeEvent() { m = 0; lln = []; if (seqN === N) { for (let i = 0; i < seqN; i++) { if (evOf(seq[i])) m++; const n = i + 1; if (n % every(n) === 0) lln.push([n, +(m / n).toFixed(5)]); } }
    else { for (let c = 0; c < cnt.length; c++) if (evOf(c)) m += cnt[c]; if (N) lln.push([N, +(m / N).toFixed(5)]); } }
  // тархалт: [нэр, туршилт, онол]
  function dist() {
    const e = ex(), out = [];
    if (e === "d1") for (let v = 1; v <= 6; v++) out.push([String(v), N ? cnt[v - 1] / N : 0, 1 / 6]);
    else if (e === "d2") for (let s = 2; s <= 12; s++) { let c = 0; for (let a = 1; a <= 6; a++) { const b = s - a; if (b >= 1 && b <= 6) c += cnt[(a - 1) * 6 + b - 1]; } out.push([String(s), N ? c / N : 0, (6 - Math.abs(s - 7)) / 36]); }
    else { const n = nc(); for (let k = 0; k <= n; k++) out.push([String(k), N ? cnt[k] / N : 0, C(n, k) / 2 ** n]); }
    return out;
  }
  function updChart() {
    const P0 = theo()[2];
    if (X.p.view === "lln") { X.bars(null); X.chartCfg({ x: "Шидэлтийн тоо N", y: "Давтамж m/N", type: "line", yr: [0, undefined], lines: [{ y: P0, n: "P = " + frac(), c: "#e11d48" }] }); X.plotSet(0, lln.slice(-600)); }
    else { X.chartCfg({ x: ex() === "d2" ? "Нийлбэр (цэнхэр — туршилт, саарал — онол)" : ex() === "d1" ? "Буусан тоо (цэнхэр — туршилт, саарал — онол)" : "Сүлдний тоо k (цэнхэр — туршилт, саарал — онол)", y: "Харьцангуй давтамж", yr: [0, undefined], lines: [] });
      const L2 = []; dist().forEach(([n2, f, p]) => { L2.push([n2, +f.toFixed(4), "#2563eb"], ["", +p.toFixed(4), "#cbd5e1"]); }); X.bars(L2); }
  }
  function drawBoard() {
    const [, , P0] = theo(), d = dist();
    board.draw((c, W, H) => {
      c.fillStyle = "#fbfdff"; c.fillRect(0, 0, W, H); c.fillStyle = "#7c3aed"; c.fillRect(0, 0, W, 96);
      txt(c, `${EXN[ex()].replace(" (n ширхэг)", ex() === "coin" ? ` (${nc()} ширхэг)` : "")}: ${evName()}`, 36, 50, 50, "#ffffff", "left", 800, W - 72);
      // сүүлийн шидэлт
      let y = 130;
      const die2d = (x, y0, v, s) => { c.fillStyle = "#ffffff"; c.strokeStyle = "#334155"; c.lineWidth = 4; rrect(c, x, y0, s, s, s * 0.16); c.fill(); c.stroke();
        PIPS[v].forEach(([px, py]) => { c.fillStyle = v === 1 ? "#dc2626" : "#111827"; c.beginPath(); c.arc(x + px / 128 * s, y0 + py / 128 * s, (v === 1 ? 17 : 11) / 128 * s, 0, TAU); c.fill(); }); };
      txt(c, "Сүүлийн шидэлт:", 36, y + 10, 36, "#475569", "left", 700);
      if (last) { if (ex() === "coin") { last.vals.forEach((h, i) => { const cx = 60 + (i % 8) * 64; c.fillStyle = h ? "#f59e0b" : "#a16207"; c.beginPath(); c.arc(cx, y + 80, 28, 0, TAU); c.fill(); txt(c, h ? "С" : "Т", cx, y + 82, 30, "#fff", "center", 800); });
          txt(c, `сүлд k = ${last.code}`, 36, y + 150, 40, "#0f172a", "left", 800); }
        else { last.vals.forEach((v, i) => die2d(36 + i * 120, y + 36, v, 100)); if (last.vals.length === 2) txt(c, `${last.vals[0]} + ${last.vals[1]} = ${last.vals[0] + last.vals[1]}`, 290, y + 86, 46, "#0f172a", "left", 800); } }
      else txt(c, "— «Шидэх» товч дар —", 36, y + 80, 38, "#94a3b8", "left", 700);
      y = 330; const L = (s, px, col, w = 700) => { txt(c, s, 36, y, px, col, "left", w, 560); y += px * 1.32; };
      L(`N = ${N} шидэлт,  m = ${m} удаа`, 44, "#0f172a", 800); L(`m/N = ${N ? fx(m / N, 4) : "—"}`, 48, "#2563eb", 800); L(`P (онол) = ${frac()}`, 44, "#e11d48", 800);
      if (N) L(`Зөрүү |m/N − P| = ${fx(Math.abs(m / N - P0), 4)}`, 36, "#475569");
      // жижиг тархалт
      const bx = 640, by = 130, bw = W - bx - 36, bh = H - by - 70, mx = Math.max(0.01, ...d.map((q) => Math.max(q[1], q[2]))) * 1.12, cw = bw / d.length;
      c.fillStyle = "#f1f5f9"; rrect(c, bx - 10, by - 10, bw + 20, bh + 60, 14); c.fill();
      d.forEach(([n2, f, p], i) => { const x = bx + i * cw, hf = f / mx * bh, hp = p / mx * bh; c.fillStyle = "#3b82f6"; c.fillRect(x + cw * 0.15, by + bh - hf, cw * 0.7, hf);
        c.strokeStyle = "#e11d48"; c.lineWidth = 4; c.beginPath(); c.moveTo(x + cw * 0.08, by + bh - hp); c.lineTo(x + cw * 0.92, by + bh - hp); c.stroke(); txt(c, n2, x + cw / 2, by + bh + 26, Math.min(28, cw * 0.7), "#334155", "center", 700); });
      txt(c, "цэнхэр — туршилт, улаан — онол", bx + bw / 2, by + 8, 24, "#64748b", "center", 700);
    });
  }

  // ---- 3D хөдөлгөөн ----
  function idlePose() {
    const e = ex(); dice.forEach((d, i) => { d.plan = null; d.m.visible = e === "d1" ? i === 0 : e === "d2"; d.m.quaternion.identity(); d.m.position.set(TX - 0.6 + i * 1.3, FL + DS / 2, TZ + (e === "d1" ? 0 : i ? 0.7 : -0.7)); });
    coins.forEach((cn, i) => { cn.plan = null; cn.m.visible = e === "coin" && i < nc(); const [x, z] = slot(i, nc()); cn.m.quaternion.identity(); cn.m.position.set(x, FL + CT / 2, z); });
    labL.show(false);
  }
  function aaQ(q, ax, ang) { return q.setFromAxisAngle(ax, ang); }
  function planDie(d, val, from, to) {
    const axis = new T.Vector3(rv() - 0.5, rv() - 0.5, rv() - 0.5).normalize(), q0 = new T.Quaternion().setFromEuler(new T.Euler(rv() * TAU, rv() * TAU, rv() * TAU));
    const Om = 13 + rv() * 7, tau = 0.42, ts = 1.12, te = 1.5, ang = (t) => Om * tau * (1 - Math.exp(-t / tau));
    const qs = q0.clone().multiply(aaQ(new T.Quaternion(), axis, ang(ts)));
    let best = null, bv = -2; for (const b of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const w = new T.Vector3(...b).applyQuaternion(qs); if (w.y > bv) { bv = w.y; best = b; } }
    const qe = new T.Quaternion().setFromUnitVectors(new T.Vector3(...best).applyQuaternion(qs), UP).multiply(qs);
    const R0 = new T.Quaternion().setFromUnitVectors(new T.Vector3(...FN[val]), new T.Vector3(...best)); // хүссэн тал дээшээ харах тэгш хэмийн эргэлт
    d.plan = { t: 0, axis, q0, ang, ts, te, qs, qe, R0, from, to, H: 1.3 + rv() * 0.5 }; d.m.visible = true;
  }
  function tickDie(d, dt) {
    const p = d.plan; p.t += dt; const t = p.t;
    if (t < p.ts) q1.copy(p.q0).multiply(aaQ(q2, p.axis, p.ang(t))); else q1.copy(p.qs).slerp(p.qe, ease((t - p.ts) / (p.te - p.ts)));
    q1.multiply(p.R0); d.m.quaternion.copy(q1); m4.makeRotationFromQuaternion(q1); const e = m4.elements, sup = DS / 2 * (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9]));
    const u = Math.min(1, t / p.te), k = 1 - (1 - u) ** 3, hop = t < p.te ? p.H * Math.exp(-2.6 * t) * Math.abs(Math.cos(Math.PI * t / 0.44)) : 0;
    d.m.position.set(lerp(p.from[0], p.to[0], k), FL + sup + hop, lerp(p.from[1], p.to[1], k));
    if (t >= p.te + 0.15) { d.plan = null; return true; } return false;
  }
  function planCoin(cn, heads, at) {
    const Nh = 6 + 2 * Math.floor(rv() * 3) + (heads ? 0 : 1); cn.plan = { t: 0, Nh, yaw0: rv() * TAU, yr: (rv() - 0.5) * 6, H: 1.6 + rv() * 0.6, at, dz: (rv() - 0.5) * 0.3, dx: (rv() - 0.5) * 0.3 };
  }
  function tickCoin(cn, dt) {
    const p = cn.plan; p.t += dt; const t = p.t, TA = 0.95, u = Math.min(1, t / TA);
    const rot = p.Nh * Math.PI * (1 - (1 - u) ** 1.6), wob = t > TA ? 0.35 * Math.exp(-6 * (t - TA)) * Math.sin(16 * (t - TA)) : 0;
    q1.setFromAxisAngle(UP, p.yaw0 + p.yr * Math.min(t, TA)); q2.setFromAxisAngle(vA.set(1, 0, 0), rot + wob); q1.multiply(q2); cn.m.quaternion.copy(q1);
    const ny = Math.abs(Math.cos(rot + wob)), sup = CR * Math.sqrt(Math.max(0, 1 - ny * ny)) + CT / 2 * ny;
    const y = t < TA ? FL + sup + 4 * p.H * u * (1 - u) : FL + sup + 0.12 * Math.exp(-7 * (t - TA)) * Math.abs(Math.sin(12 * (t - TA)));
    cn.m.position.set(p.at[0] + p.dx * u, y, p.at[1] + p.dz * u);
    if (t >= 1.75) { cn.plan = null; return true; } return false;
  }
  function animate(o) {
    const e = ex();
    if (e === "coin") o.vals.forEach((h, i) => { const cn = coins[i]; planCoin(cn, h, slot(i, nc())); });
    else o.vals.forEach((v, i) => { const zc = e === "d1" ? TZ : TZ + (i ? 0.9 : -0.9); planDie(dice[i], v, [TX - 2.6 + rv() * 0.3, zc + (rv() - 0.5) * 0.6], [TX - 0.6 + rv() * 2.4, zc + (rv() - 0.5) * 0.5]); });
    cur = o; labL.show(false);
  }
  function landed() {
    const o = cur; cur = null; apply(o);
    labL.set(ex() === "coin" ? `сүлд: ${o.code} / ${nc()}` : o.vals.length === 2 ? `${o.vals[0]} + ${o.vals[1]} = ${o.vals[0] + o.vals[1]}` : `буусан: ${o.vals[0]}`);
    labL.pos = [TX + 0.4, 2.0, TZ]; labL.show(true);
    if (queue.length) animate(queue.shift()); else finishRun();
    drawBoard(); updChart();
  }
  function run(n) {
    if (cur || queue.length) { X.note("Шидэлт явагдаж байна — түр хүлээнэ үү"); return; }
    if (N + n > seq.length) { X.note("Нийт 100 000 шидэлтийн хязгаарт хүрлээ — «Эхнээс» дарна уу", true); return; }
    runInfo = { n, N0: N, m0: m }; const nAnim = X.p.quick || n === 1 ? 1 : Math.min(n, 10);
    for (let i = 0; i < n - nAnim; i++) apply(sample());
    for (let i = 0; i < nAnim; i++) queue.push(sample());
    animate(queue.shift()); drawBoard(); updChart();
    X.step(n === 1 ? 1 : 2);
    if (!X.p.quick && n > 10) X.note(`Эхний ${n - 10} шидэлтийг шууд, сүүлийн 10-ыг хөдөлгөөнтэй харуулна`);
  }
  function finishRun() {
    const r = runInfo; if (!r) return; runInfo = null; runs++; const P0 = theo()[2];
    X.row([`№${runs} (+${r.n})`, String(N), String(m), fx(m / N, 4), fx(P0, 4), fx(Math.abs(m / N - P0), 4)]);
    const se = 1.96 * Math.sqrt(P0 * (1 - P0) / N);
    X.result(`<b>Монте-Карлогийн үнэлгээ:</b> «${evName()}» — P̂ = m/N = ${m}/${N} = <b>${fx(m / N, 4)}</b>; онолын P = ${frac()}. Зөрүү ${fx(Math.abs(m / N - P0), 4)}${N * P0 * (1 - P0) >= 5 ? ` (95%-ийн хязгаар ±${fx(se, 4)})` : ""}.`
      + (N >= 1000 ? " N их байх тусам давтамж магадлал руу тогтворжино — <b>их тооны хууль</b>." : " N-ийг ихэсгэж үзээрэй."));
    if (N >= 1000) X.step(3); if (N >= 1000 && ex() === "d2" && evKey() === "ge9") X.step(5); if (X.p.view === "hist" && N >= 100) X.step(4);
  }
  function setExp() { K.vis(ALLP, ["exp", ...(ex() === "coin" ? ["nc"] : []), EK[ex()], "N", "view", "quick", "seed"]); }
  function reseed() { const s = +X.p.seed; rng = mulberry(s || (Date.now() & 0xffffff)); rv = mulberry((s || 7) * 7919 + 13); }

  return {
    title: "Магадлалын туршилт",
    goal: "Шоо, зоос шидэж <b>харьцангуй давтамж</b> m/N-ийг тоолох, туршилтын тоо N ихсэхэд давтамж онолын <b>магадлал</b> руу тогтворжихыг (их тооны хууль) харах; 2 шооны нийлбэр, сүлдний тооны тархалтыг онолынхтой харьцуулах; Монте-Карлогийн аргаар үзэгдлийн магадлалыг үнэлэх.",
    kit: ["Шоо (2 ширхэг, жигд)", "Зоос (8 хүртэл)", "Шоо шидэх эсгийтэй тавиур", "Тооллын хүснэгт, харандаа", "Компьютер (олон удаагийн шидэлтийг загварчлах)"],
    theory: "<b>Сонгодог магадлал:</b> P(A) = m/n — A үзэгдэлд таатай үр дүнгийн тоо m, бүх тэнцүү боломжит үр дүнгийн тоо n. 0 ≤ P(A) ≤ 1.<br>"
      + "<b>Харьцангуй давтамж:</b> N туршилтад A нь m удаа гарвал W(A) = m/N. <b>Их тооны хууль:</b> N → ∞ үед m/N → P(A); N хангалттай их үед (N·P·(1 − P) ≥ 5) хэлбэлзлийн хэмжээ ойролцоогоор ±1.96·√(P(1 − P)/N) (95%).<br>"
      + "Хоёр шоо: 6·6 = 36 тэнцүү боломжит хос. Нийлбэр s-ийн магадлал P(s) = (6 − |s − 7|)/36: P(7) = 6/36 хамгийн их; P(нийлбэр ≥ 9) = (4 + 3 + 2 + 1)/36 = 10/36.<br>"
      + "n зоос: сүлдний тоо k-ийн магадлал P(k) = C(n, k)/2ⁿ (биномын тархалт), C(n, k) = n!/(k!(n − k)!). Дор хаяж нэг сүлд: 1 − 1/2ⁿ.<br>"
      + "<b>Монте-Карлогийн арга:</b> санамсаргүй туршилтыг олон дахин загварчилж, давтамжаар магадлалыг ойролцоолон үнэлнэ. Санамсаргүй тоог «үр» (seed)-ээр тогтоовол үр дүн давтагдана.",
    safety: "Шоо, зоосыг зөвхөн тавиур дотор шид — шалан дээр унагаж, бусдад тусгахгүй. Магадлалын тоглоомыг мөнгөний бооцоонд бүү ашигла.",
    steps: ["Туршилт ба үзэгдлээ сонгож, онолын магадлалыг P = m/n томьёогоор урьдчилан бод.", "«1 удаа шидэх» — шоо/зоосны 3D шидэлтийг ажиглаж, үр дүнг унш.",
      "N = 10, 100, 1000, 10 000 удаа шидэж, давтамж m/N-ийг хүснэгтэд бүртгэ.", "«Давтамж → магадлал» графикаар m/N нь P шулуун руу тогтворжихыг ажигла (N ≥ 1000).",
      "«Тархалт» графикаар туршилтын ба онолын тархалтыг харьцуул (2 шооны нийлбэр, сүлдний тоо).", "Монте-Карлогийн аргаар P(нийлбэр ≥ 9)-ийг үнэлж (N ≥ 1000), онолын 10/36-тай харьцуулж дүгнэ."],
    params: [
      { k: "exp", n: "Туршилт", opts: Object.entries(EXN), v: "d2" },
      { k: "nc", n: "Зоосны тоо n", min: 1, max: 8, step: 1, v: 3 },
      { k: "ev1", n: "Үзэгдэл A", opts: Object.entries(EV.d1).map(([k, v]) => [k, v[0]]), v: "six" },
      { k: "ev2", n: "Үзэгдэл A", opts: Object.entries(EV.d2).map(([k, v]) => [k, v[0]]), v: "ge9" },
      { k: "evc", n: "Үзэгдэл A", opts: Object.entries(EV.coin).map(([k, v]) => [k, v[0]]), v: "atl1" },
      { k: "N", n: "Нэг цувралын шидэлт N", opts: [["10", "10"], ["100", "100"], ["1000", "1 000"], ["10000", "10 000"]], v: "100" },
      { k: "view", n: "График", opts: [["lln", "Давтамж → магадлал (их тооны хууль)"], ["hist", "Тархалт: туршилт ба онол"]], v: "lln" },
      { k: "quick", n: "Хурдан горим (зөвхөн сүүлийн шидэлтийг хөдөлгөөнтэй)", bool: true, v: true },
      { k: "seed", n: "Санамсаргүйн үр (0 — тогтоохгүй)", min: 0, max: 999, step: 1, v: 1 },
    ],
    actions: [{ k: "many", n: "N удаа шидэх", icon: "play", pri: true }, { k: "one", n: "1 удаа шидэх", icon: "shuffle" }],
    chart: { x: "Шидэлтийн тоо N", y: "Давтамж m/N", type: "line", yr: [0, undefined], series: [{ n: "m/N", c: "#2563eb" }] },
    cols: ["Цуврал", "Нийт N", "m", "m/N", "P (онол)", "|m/N − P|"],
    view: { pos: [0.2, 8.6, 13.2], target: [0.6, 1.5, -1.6] },
    reset() { setExp(); resetStats(); updChart(); drawBoard(); },
    onParam(k) {
      if (k === "exp" || k === "nc") { setExp(); resetStats(); }
      else if (k === "seed") { resetStats(); X.note(+X.p.seed ? `Үр = ${X.p.seed}: үр дүн давтагдана` : "Үр тогтоогоогүй — шидэлт бүр шинэ"); }
      else if (k === EK[ex()]) { recomputeEvent(); X.step(0); }
      else if (k === "view") { if (X.p.view === "hist" && N >= 100) X.step(4); }
      updChart(); drawBoard();
    },
    onAction(k) { if (k === "one") run(1); else if (k === "many") run(+X.p.N); },
    tick(dt) {
      if (!cur) return; let done = true;
      for (const d of dice) if (d.plan && !tickDie(d, dt)) done = false;
      for (const cn of coins) if (cn.plan && !tickCoin(cn, dt)) done = false;
      if (done) landed();
    },
    read() { const P0 = theo()[2], o = [["Туршилт", EXN[ex()]], ["Нийт N", String(N)], ["m (A гарсан)", String(m)], ["m/N", N ? fx(m / N, 4) : "—"], ["P(A) онол", frac()]];
      if (N * P0 * (1 - P0) >= 5) o.push(["95%-ийн хязгаар", "±" + fx(1.96 * Math.sqrt(P0 * (1 - P0) / N), 4)]); return o; },
    busy: () => !!cur,
    snap: () => ({ N, m, cnt, lln: lln.slice(-300), last, runs }),
    load(s) { if (!s) return; queue = []; cur = null; runInfo = null; idlePose(); N = sInt(s.N, 0, seq.length); m = sInt(s.m, 0, N); cnt = Array.isArray(s.cnt) && s.cnt.length === ncat() ? s.cnt.map((v) => sInt(v, 0, N)) : new Array(ncat()).fill(0); lln = sPts(s.lln, 2000).map((p) => [p[0], p[1]]); runs = sInt(s.runs, 0, 1e6); seqN = 0;
      last = null; { const l = s.last; if (l && typeof l === "object" && Array.isArray(l.vals)) { // сүүлийн шидэлт: зоос — ≤ 8 boolean, шоо — 1–2 ширхэг 1…6
        const co = ex() === "coin", vals = co ? l.vals.slice(0, coins.length).map((v) => v === true) : l.vals.slice(0, ex() === "d1" ? 1 : 2).map((v) => sInt(v, 1, 6, 1));
        if (co || vals.length === (ex() === "d1" ? 1 : 2)) last = { code: co ? vals.filter(Boolean).length : ex() === "d1" ? vals[0] - 1 : (vals[0] - 1) * 6 + vals[1] - 1, vals }; } }
      if (last && Array.isArray(last.vals)) last.vals.forEach((v, i) => { // сүүлийн шидэлтийн үр дүнг 3D дээр сэргээнэ
        if (ex() === "coin") { if (!v && coins[i]) coins[i].m.quaternion.setFromAxisAngle(vA.set(1, 0, 0), Math.PI); }
        else if (dice[i] && FN[v]) dice[i].m.quaternion.setFromUnitVectors(vA.set(...FN[v]), UP); });
      updChart(); drawBoard(); },
  };
};

/* ======================= бүртгэл ======================= */
L.sim("math", (X, mode) => { const K = kit(X), f = P[mode] || P.net; return f(X, K); });
})();
