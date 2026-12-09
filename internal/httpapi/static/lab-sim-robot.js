/* surgalt.mn — лабораторийн хөдөлгүүрүүд (робот, электроник): robot (угсралт, хөдөлгөөн, шугам дагагч, хэт авиа, ухаалаг гэр),
   elx (LED ба эсэргүүцэл, мэдрэгчийн хүчдэл хуваагч, автомат гэрэлтүүлэг, дохиолол).
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. Бүтэц: горим бүр ROBOT/ELX хүснэгтэд (X, K) => инстанс функц;
   K = kit(X) — нийтлэг 3D загвар (хоёр дугуйт робот, хянагч хавтан, талбайн дэвсгэр, туршилтын хавтан, резистор, LED,
   мультиметр, дохионы цагираг). Нэгж: 1 = 1 дм; роботын талбайн координат — см (ax баруун тийш, ay цаашаа), өнцөг — рад (зүүн тийш эерэг). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t));
const every = (hz) => { let a = 1e9; return (dt) => ((a += dt) >= 1 / hz ? ((a = 0), true) : false); };
const hm = (h) => { const m = Math.round(h * 60) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
const fmtR = (r) => (r >= 1e6 ? +(r / 1e6).toPrecision(3) + " МОм" : r >= 1000 ? +(r / 1000).toPrecision(3) + " кОм" : +r.toPrecision(3) + " Ом");
const BAND = ["#18181b", "#7b3f00", "#dc2626", "#f97316", "#facc15", "#16a34a", "#2563eb", "#7c3aed", "#6b7280", "#f8fafc"];
const TS = () => ({ k: "ts", n: "Симуляцийн хурд", opts: [[2, "×2"], [1, "×1 (бодит хугацаа)"], [5, "×5"]], v: 2 });
const txt = (c, s, x, y, size = 30, color = "#e2e8f0", align = "left", wt = 700) => { c.font = `${wt} ${size}px Manrope, system-ui, sans-serif`; c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y); };
const mono = (c, s, x, y, size = 28, color = "#7dffb2", align = "left") => { c.font = `700 ${size}px ui-monospace, Menlo, Consolas, monospace`; c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y); };
const wrap = (c, s, x, y, maxW, lh, size = 26, color = "#cbd5e1") => { c.font = `600 ${size}px Manrope, system-ui, sans-serif`; c.fillStyle = color; c.textAlign = "left"; c.textBaseline = "middle"; let line = "";
  for (const w of String(s).split(" ")) { if (line && c.measureText(line + " " + w).width > maxW) { c.fillText(line, x, y); y += lh; line = w; } else line = line ? line + " " + w : w; } if (line) c.fillText(line, x, y); return y + lh; };
const rrect = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
// Битүү олон өнцөгтийг ds алхмаар жигд дахин түүвэрлэнэ
function resample(pts, ds) {
  const out = []; let carry = 0;
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]); let d = carry;
    while (d < len) { out.push([a[0] + (b[0] - a[0]) * d / len, a[1] + (b[1] - a[1]) * d / len]); d += ds; } carry = d - len; }
  return out;
}

/* ======================= нийтлэг 3D хэрэгсэл ======================= */
function kit(X) {
  const T = X.T, G = () => new T.Group(), _v = new T.Vector3();
  const own = (hex, o = {}) => { const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0 }); if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 0; } if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; } return m; };
  const basic = (hex, op = 1, add) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, depthWrite: false, toneMapped: false, blending: add ? T.AdditiveBlending : T.NormalBlending, side: T.DoubleSide });
  const put = (p, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); p.add(o); return o; };
  const cylX = (r, len, c, o) => { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.geometry.rotateZ(Math.PI / 2); return m; };
  const cylZ = (r, len, c, o) => { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.geometry.rotateX(Math.PI / 2); return m; };
  const wpos = (obj, p = [0, 0, 0]) => { X.g.updateMatrixWorld(true); _v.set(p[0], p[1], p[2]); obj.localToWorld(_v); X.g.worldToLocal(_v); return [_v.x, _v.y, _v.z]; };
  const K = { T, G, own, basic, put, cylX, cylZ, wpos };
  K.mon = (M, fn) => { const c = M.ctx; c.fillStyle = "#0b1220"; c.fillRect(0, 0, M.W, M.H); fn(c, M.W, M.H); M.refresh(); };

  // Хянагч хавтан (Arduino Uno төст): төв нь эх, суурь y=0, хэмжээ 0.53 × 0.69 дм
  K.ctrl = () => { const g = G();
    g.add(X.box(0.53, 0.03, 0.69, "#0e7490", { r: 0.4 }));
    put(g, X.box(0.16, 0.11, 0.13, "#c7ccd4", { m: 0.8, r: 0.3 }), -0.12, 0.03, -0.3);
    put(g, X.box(0.13, 0.11, 0.14, "#111827"), 0.15, 0.03, -0.29);
    put(g, X.box(0.1, 0.035, 0.36, "#111827", { r: 0.3 }), 0.08, 0.03, 0.1);
    for (const x of [-0.235, 0.235]) { put(g, X.box(0.04, 0.085, 0.5, "#111827"), x, 0.03, 0.07); put(g, X.box(0.014, 0.088, 0.46, "#d4a017", { m: 0.8, r: 0.3 }), x, 0.03, 0.07); }
    put(g, X.cyl(0.035, 0.035, 0.05, "#c7ccd4", { m: 0.8, seg: 12 }), -0.1, 0.03, -0.08);
    put(g, X.cyl(0.025, 0.025, 0.045, "#dc2626", { seg: 10 }), -0.17, 0.03, 0.27);
    put(g, X.box(0.06, 0.05, 0.06, "#1f2937"), -0.1, 0.03, 0.1);
    const m13 = own("#b45309", { e: "#fbbf24" }), mp = own("#166534", { e: "#22c55e" });
    put(g, new T.Mesh(new T.BoxGeometry(0.035, 0.02, 0.045), m13), -0.02, 0.04, -0.12); put(g, new T.Mesh(new T.BoxGeometry(0.035, 0.02, 0.045), mp), -0.02, 0.04, 0.27);
    return { g, m13, mp }; };

  // Хоёр дугуйт сургалтын робот. Эх — хоёр дугуйн дунд, шалан дээр; урагш = +x, баруун = +z. Эд анги бүр тусдаа бүлэг (P.*).
  K.robot = (o = {}) => {
    const g = G(), P = {}, part = (k) => (P[k] = put(g, G()));
    let p = part("ch");
    put(p, X.rbox(1.8, 0.05, 1.0, 0.02, "#e8ecf1", { r: 0.35 }), 0.1, 0.44, 0);
    for (const [x, z] of [[-0.74, -0.44], [-0.74, 0.44], [0.94, -0.44], [0.94, 0.44]]) put(p, X.cyl(0.03, 0.03, 0.015, "#9ca3af", { m: 0.8, r: 0.3, seg: 10 }), x, 0.49, z);
    for (const z of [-0.25, 0.25]) put(p, X.box(0.55, 0.24, 0.02, "#cbd5e1"), 0, 0.2, z);
    const motor = (k, s) => { const q = part(k);
      put(q, X.rbox(0.4, 0.22, 0.19, 0.03, "#facc15", { r: 0.5 }), 0.05, 0.22, s * 0.36);
      put(q, cylX(0.095, 0.3, "#c7ccd4", { m: 0.8, r: 0.3 }), -0.3, 0.33, s * 0.36);
      put(q, cylX(0.07, 0.04, "#111827"), -0.47, 0.33, s * 0.36);
      put(q, cylZ(0.028, 0.22, "#f8fafc"), 0, 0.33, s * 0.55); };
    motor("ml", -1); motor("mr", 1);
    const wheel = (k, s) => { const q = part(k), w = put(q, G(), 0, 0.33, s * 0.66);
      w.add(cylZ(0.33, 0.25, "#1f2937", { r: 0.95 })); w.add(cylZ(0.22, 0.262, "#fde047", { r: 0.5 }));
      for (let i = 0; i < 3; i++) { const sp = X.box(0.4, 0.07, 0.27, "#ca8a04"); sp.geometry.translate(0, -0.035, 0); sp.rotation.z = i * Math.PI / 3; w.add(sp); }
      const mk = X.box(0.09, 0.09, 0.256, "#f8fafc"); mk.geometry.translate(0.275, -0.045, 0); w.add(mk);
      w.add(cylZ(0.05, 0.28, "#475569", { m: 0.6 })); return w; };
    const wl = wheel("wl", -1), wr = wheel("wr", 1);
    p = part("cs");
    put(p, X.cyl(0.11, 0.11, 0.22, "#9ca3af", { m: 0.7, r: 0.35, seg: 16 }), -0.62, 0.22, 0); put(p, X.sphere(0.12, "#e5e7eb", { m: 0.8, r: 0.25, seg: 16 }), -0.62, 0.12, 0);
    p = part("bt");
    put(p, X.box(0.6, 0.1, 0.62, "#111827", { r: 0.6 }), -0.45, 0.49, 0);
    for (const z of [-0.3, 0.3]) put(p, X.box(0.6, 0.17, 0.02, "#111827"), -0.45, 0.49, z);
    [-0.225, -0.075, 0.075, 0.225].forEach((z, i) => { put(p, cylX(0.068, 0.44, i % 2 ? "#f59e0b" : "#2563eb", { r: 0.35, seg: 14 }), -0.45, 0.6, z); put(p, cylX(0.03, 0.5, "#d1d5db", { m: 0.8, seg: 10 }), -0.45, 0.6, z); });
    p = part("dr");
    put(p, X.box(0.43, 0.03, 0.43, "#b91c1c", { r: 0.4 }), 0.06, 0.51, 0);
    put(p, X.box(0.12, 0.26, 0.24, "#111827", { m: 0.4, r: 0.4 }), -0.06, 0.54, 0);
    for (let i = -2; i <= 2; i++) put(p, X.box(0.06, 0.24, 0.012, "#374151", { m: 0.5 }), -0.15, 0.55, i * 0.05);
    for (const [x, z] of [[0.06, -0.17], [0.06, 0.17], [-0.1, 0]]) put(p, X.box(z ? 0.16 : 0.08, 0.1, z ? 0.08 : 0.2, "#1d4ed8", { r: 0.4 }), z ? x : -0.11, 0.54, z ? z : 0.0);
    put(p, X.box(0.035, 0.09, 0.22, "#111827"), 0.25, 0.54, 0); put(p, X.box(0.012, 0.12, 0.2, "#d4a017", { m: 0.8 }), 0.25, 0.54, 0);
    for (const z of [-0.08, 0.08]) put(p, X.cyl(0.035, 0.035, 0.1, "#cbd5e1", { m: 0.7, seg: 12 }), 0.14, 0.54, z);
    p = part("mc");
    for (const [x, z] of [[-0.2, -0.3], [-0.2, 0.3], [0.2, -0.3], [0.2, 0.3]]) put(p, X.cyl(0.02, 0.02, 0.04, "#d4a017", { m: 0.8, seg: 8 }), 0.58 + x, 0.49, z);
    const ctrl = K.ctrl(); put(p, ctrl.g, 0.58, 0.53, 0);
    p = part("us");
    put(p, X.box(0.13, 0.2, 0.24, "#1d4ed8", { r: 0.4 }), 0.93, 0.49, 0); put(p, X.cyl(0.05, 0.05, 0.04, "#f8fafc", { seg: 14 }), 0.93, 0.69, 0);
    const head = put(p, G(), 0.93, 0.73, 0);
    put(head, X.box(0.22, 0.02, 0.1, "#f8fafc"), 0.03, 0, 0); put(head, X.box(0.025, 0.21, 0.46, "#1e40af", { r: 0.4 }), 0.12, 0.02, 0);
    for (const z of [-0.13, 0.13]) { put(head, cylX(0.08, 0.12, "#d1d5db", { m: 0.7, r: 0.3, seg: 20 }), 0.19, 0.125, z); put(head, cylX(0.06, 0.012, "#111827", { seg: 16 }), 0.25, 0.125, z); }
    put(head, X.box(0.03, 0.035, 0.1, "#c7ccd4", { m: 0.8 }), 0.14, 0.19, 0);
    p = part("ls");
    put(p, X.box(0.14, 0.02, 0.72, "#4c1d95", { r: 0.4 }), 0.85, 0.07, 0);
    for (const z of [-0.3, 0.3]) put(p, X.cyl(0.02, 0.02, 0.35, "#d4a017", { m: 0.8, seg: 8 }), 0.85, 0.09, z);
    const sens = [-1, 0, 1].map((i) => { const sg = put(p, G(), 0.85, 0, i * 0.13), m = own("#450a0a", { e: "#ef4444" });
      put(sg, X.box(0.06, 0.04, 0.07, "#0f172a"), 0, 0.03, 0); put(sg, new T.Mesh(new T.BoxGeometry(0.04, 0.02, 0.04), m), 0.03, 0.1, 0); return { g: sg, m }; });
    p = part("lb");
    put(p, X.box(0.3, 0.03, 0.18, "#065f46", { r: 0.4 }), 0.06, 0.5, 0.38);
    const mLed = own("#7f1d1d", { e: "#ff3b30", r: 0.25 });
    put(p, new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.07, 14), mLed), -0.03, 0.565, 0.38); put(p, new T.Mesh(new T.SphereGeometry(0.04, 14, 10), mLed), -0.03, 0.6, 0.38);
    put(p, X.cyl(0.065, 0.065, 0.09, "#111827", { seg: 18 }), 0.13, 0.53, 0.38); put(p, X.cyl(0.015, 0.015, 0.092, "#6b7280", { seg: 8 }), 0.13, 0.53, 0.38);
    const buz = put(p, G(), 0.13, 0.66, 0.38); buz.rotation.x = -Math.PI / 2;
    if (o.wired) {
      const w = (pts, c) => g.add(X.tube(pts, 0.012, c, { seg: 20 }));
      w([[-0.16, 0.62, 0.1], [-0.14, 0.7, 0.05], [-0.12, 0.62, 0.02]], "#dc2626"); w([[-0.16, 0.62, -0.1], [-0.14, 0.7, -0.05], [-0.12, 0.62, -0.02]], "#111827");
      [-0.08, -0.03, 0.03, 0.08].forEach((z, i) => w([[0.25, 0.64, z], [0.3, 0.74, z * 1.4], [0.345, 0.64, z * 2]], ["#f59e0b", "#22c55e", "#3b82f6", "#a855f7"][i]));
      [-0.06, 0.06].forEach((z, i) => w([[0.97, 0.66, z], [0.9, 0.78, z * 2], [0.815, 0.64, z * 3]], i ? "#facc15" : "#22c55e"));
      w([[0.0, 0.55, 0.38], [0.18, 0.72, 0.36], [0.345, 0.64, 0.26]], "#ef4444");
    }
    const R = { g, P, wl, wr, head, ctrl, sens, mLed, buz,
      spin(aL, aR) { wl.rotation.z = -aL; wr.rotation.z = -aR; },
      setSens(n, sp = 0.13) { sens[1].g.visible = n === 3; sens[0].g.position.z = -sp; sens[2].g.position.z = sp; P.ls.visible = n > 0; } };
    return R;
  };

  // Талбайн дэвсгэр: канвас 1 px = 1 мм. Талбайн координат (см): ax ∈ [0, wc] баруун тийш, ay ∈ [0, hc] цаашаа (−z).
  K.arena = (wc, hc, cx, cz, o = {}) => {
    const W = wc * 10, H = hc * 10, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d"), tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
    const w = wc / 10, d = hc / 10, y = 0.045;
    X.tag(X.add(X.box(w + 0.5, 0.04, d + 0.5, "#4b5563", { r: 0.8 }), cx, 0, cz), "Талбайн суурь");
    const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: tex, roughness: 0.85 })); m.rotation.x = -Math.PI / 2; X.add(m, cx, y, cz); X.tag(m, o.name || "Туршилтын талбай");
    if (o.wall) { const hw = o.wall, c = o.wallC || "#d6b98c";
      for (const s of [-1, 1]) { const gl = s > 0 && o.glass, fw = X.add(X.box(w + 0.3, hw, 0.1, gl ? "#cfe3f5" : c, gl ? { r: 0.08, op: 0.28 } : { r: 0.7 }), cx, 0.04, cz + s * (d / 2 + 0.1)); if (gl) X.tag(fw, "Тунгалаг акрил хашлага");
        X.add(X.box(0.1, hw, d + 0.1, c, { r: 0.7 }), cx + s * (w / 2 + 0.1), 0.04, cz); } }
    let dirty = true;
    const A = { cv, ctx, W, H, wc, hc, y, tex,
      wx: (ax) => cx - w / 2 + ax / 10, wz: (ay) => cz + d / 2 - ay / 10,
      place(obj, ax, ay, th) { obj.position.set(A.wx(ax), y, A.wz(ay)); if (th != null) obj.rotation.y = th; },
      clear(fn) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = o.bg || "#f3f1ea"; ctx.fillRect(0, 0, W, H);
        if (o.grid !== false) { for (let i = 0; i <= wc; i += 10) { ctx.fillStyle = i % 50 ? "#e2ded2" : "#cfc9b8"; ctx.fillRect(i * 10 - 1, 0, 2, H); } for (let j = 0; j <= hc; j += 10) { ctx.fillStyle = j % 50 ? "#e2ded2" : "#cfc9b8"; ctx.fillRect(0, H - j * 10 - 1, W, 2); } }
        fn?.(ctx, (ax, ay) => [ax * 10, H - ay * 10]); dirty = true; },
      seg(x0, y0, x1, y1, c = "#2563eb", lw = 5) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x0 * 10, H - y0 * 10); ctx.lineTo(x1 * 10, H - y1 * 10); ctx.stroke(); dirty = true; },
      touch() { dirty = true; }, flush() { if (dirty) { tex.needsUpdate = true; dirty = false; } } };
    return A;
  };

  // Туршилтын хавтан (breadboard) 60 багана: мөр "+t","-t", a…e, f…j, "+b","-b". hole(col,row) → [x, y, z] (хавтангийн координат)
  K.bboard = () => { const g = G(), w = 5.0, d = 1.7, h = 0.14, P = 0.08, N = 60;
    g.add(X.rbox(w, h, d, 0.03, "#ecebe4", { r: 0.6 }));
    const RZ = { "+t": -0.74, "-t": -0.66, "+b": 0.66, "-b": 0.74 }; "abcde".split("").forEach((c, i) => (RZ[c] = -0.44 + i * P)); "fghij".split("").forEach((c, i) => (RZ[c] = 0.12 + i * P));
    const hx = (c) => -w / 2 + 0.14 + c * P;
    const cv = document.createElement("canvas"); cv.width = 1500; cv.height = 510; const c = cv.getContext("2d"), sx = 1500 / w, sz = 510 / d, px = (x) => (x + w / 2) * sx, pz = (z) => (z + d / 2) * sz;
    c.fillStyle = "#f4f3ec"; c.fillRect(0, 0, 1500, 510); c.fillStyle = "#d9d7cc"; c.fillRect(0, pz(-0.035), 1500, 0.07 * sz);
    c.fillStyle = "#dc2626"; c.fillRect(px(hx(0)) - 8, pz(-0.79), px(hx(59)) - px(hx(0)) + 16, 3); c.fillRect(px(hx(0)) - 8, pz(0.61), px(hx(59)) - px(hx(0)) + 16, 3);
    c.fillStyle = "#2563eb"; c.fillRect(px(hx(0)) - 8, pz(-0.61), px(hx(59)) - px(hx(0)) + 16, 3); c.fillRect(px(hx(0)) - 8, pz(0.79), px(hx(59)) - px(hx(0)) + 16, 3);
    const hole = (x, z) => { c.fillStyle = "#3f3f46"; c.fillRect(px(x) - 5, pz(z) - 5, 10, 10); c.fillStyle = "#18181b"; c.fillRect(px(x) - 3, pz(z) - 3, 6, 6); };
    for (let i = 0; i < N; i++) { for (const r of "abcdefghij") hole(hx(i), RZ[r]); if (i % 6 !== 5) for (const r of ["+t", "-t", "+b", "-b"]) hole(hx(i), RZ[r]); }
    c.fillStyle = "#71717a"; c.font = "700 13px ui-monospace, Menlo, monospace"; c.textAlign = "center"; c.textBaseline = "middle";
    for (let i = 0; i < N; i += 5) { c.fillText(String(i || 1), px(hx(i ? i - 1 : 0)), pz(-0.52)); c.fillText(String(i || 1), px(hx(i ? i - 1 : 0)), pz(0.52)); }
    "abcdefghij".split("").forEach((r) => { c.fillText(r, px(hx(0)) - 22, pz(RZ[r])); c.fillText(r, px(hx(59)) + 22, pz(RZ[r])); });
    c.fillStyle = "#dc2626"; c.fillText("+", px(hx(0)) - 22, pz(-0.74)); c.fillText("+", px(hx(0)) - 22, pz(0.66)); c.fillStyle = "#2563eb"; c.fillText("−", px(hx(0)) - 22, pz(-0.66)); c.fillText("−", px(hx(0)) - 22, pz(0.74));
    const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding; tex.anisotropy = 8;
    const top = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: tex, roughness: 0.7 })); top.rotation.x = -Math.PI / 2; put(g, top, 0, h + 0.003, 0);
    const B = { g, h, w, d, hole: (col, row, dy = 0) => [hx(col), h + dy, RZ[row]], at: (col, row, dy = 0.03) => wpos(g, [hx(col), h + dy, RZ[row]]) };
    return B; };

  // Тэнхлэгт резистор (x дагуу), хөлийн зай span. set(ohm) — өнгөт цагираг (2 орон + үржүүлэгч + алт)
  K.resistor = (span = 0.64) => { const g = G();
    put(g, cylX(0.065, 0.36, "#d9c7a0", { r: 0.5, seg: 18 }), 0, 0.15, 0);
    for (const s of [-1, 1]) { const e = X.sphere(0.085, "#d9c7a0", { r: 0.5, seg: 16 }); e.scale.set(0.8, 1, 1); put(g, e, s * 0.17, 0.15, 0); }
    g.add(X.tube([[-span / 2, -0.07, 0], [-span / 2, 0.1, 0], [-span / 2 + 0.05, 0.15, 0], [span / 2 - 0.05, 0.15, 0], [span / 2, 0.1, 0], [span / 2, -0.07, 0]], 0.013, "#b8bcc4", { m: 0.8, r: 0.3, seg: 40 }));
    const bm = [0, 1, 2, 3].map(() => own("#111111", { r: 0.4 }));
    [-0.165, -0.09, -0.02, 0.165].forEach((x, i) => put(g, cylX(i === 0 || i === 3 ? 0.088 : 0.069, 0.04, bm[i], { seg: 18 }), x, 0.15, 0));
    return { g, set(ohm) { let cols;
      if (ohm < 1) cols = ["#d9c7a0", "#18181b", "#d9c7a0", "#d9c7a0"]; else { let e = 0, v = ohm; while (v >= 100) { v /= 10; e++; } v = Math.round(v); cols = [BAND[Math.floor(v / 10)], BAND[v % 10], BAND[e], "#c9a227"]; }
      cols.forEach((cc, i) => bm[i].color.copy(X.col(cc))); } }; };

  // 5 мм LED (босоо). set(0..1) — гэрэлтэлт; color(hex); burn(b) — шатсан төлөв
  K.led = (hex = "#ef4444", sc = 1, legs = true) => { const g = G(), m = own(hex, { e: hex, r: 0.25 }), hm2 = basic(hex, 0, true); let burnt = false, cur = hex;
    put(g, new T.Mesh(new T.CylinderGeometry(0.088, 0.088, 0.03, 20), m), 0, 0.2, 0); put(g, new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.15, 20), m), 0, 0.29, 0); put(g, new T.Mesh(new T.SphereGeometry(0.075, 20, 12), m), 0, 0.365, 0);
    if (legs) for (const x of [-0.04, 0.04]) put(g, X.cyl(0.011, 0.011, 0.27, "#b8bcc4", { m: 0.8, seg: 8 }), x, -0.07, 0);
    const halo = put(g, new T.Mesh(new T.SphereGeometry(0.26, 16, 12), hm2), 0, 0.33, 0); halo.visible = false; g.scale.setScalar(sc);
    return { g, mat: m, set(lv) { if (burnt) lv = 0; m.emissiveIntensity = lv * 2.6; hm2.opacity = Math.min(0.5, lv * 0.42); halo.visible = lv > 0.02; },
      color(h2) { cur = h2; if (!burnt) { m.color.copy(X.col(h2)); m.emissive.copy(X.col(h2)); hm2.color.copy(X.col(h2)); } },
      burn(b) { burnt = b; m.color.copy(X.col(b ? "#33261c" : cur)); m.emissive.copy(X.col(cur)); if (b) { m.emissiveIntensity = 0; halo.visible = false; } } }; };

  // Гар мультиметр (налуу тавиуртай). → {g, scr, jR, jB, set(mode, value)}
  K.dmm = (label, o = {}) => { const g = G(), b = put(g, G(), 0, 0.11, 0); b.rotation.x = -0.95;
    b.add(X.rbox(1.3, 2.1, 0.26, 0.1, o.color || "#f59e0b", { r: 0.6 })); put(b, X.rbox(1.12, 1.92, 0.06, 0.025, "#1f2937", { r: 0.5 }), 0, 0.09, 0.115);
    put(b, X.rbox(1.0, 0.5, 0.03, 0.012, "#0b0f14"), 0, 1.44, 0.14);
    const scr = X.screen(0.92, 0.42, { px: 256, bg: "#b9c4a4", fg: "#10140c" }); put(b, scr.mesh, 0, 1.69, 0.172);
    put(b, cylZ(0.3, 0.05, "#0f172a", { seg: 28 }), 0, 0.92, 0.165); const ptr = put(b, X.box(0.05, 0.3, 0.03, "#f8fafc"), 0, 0.92, 0.185); ptr.rotation.z = o.dial ?? 0.6;
    const t = X.text(label, { w: 0.95, size: 40, color: "#fde68a" }); put(b, t, 0, 1.33, 0.15);
    const jack = (x, c) => { put(b, cylZ(0.075, 0.05, c, { seg: 16 }), x, 0.3, 0.165); put(b, cylZ(0.04, 0.052, "#0b0f14", { seg: 12 }), x, 0.3, 0.167); return put(b, new T.Object3D(), x, 0.3, 0.2); };
    const jR = jack(0.36, "#dc2626"), jB = jack(0, "#111827"); jack(-0.36, "#ca8a04");
    put(g, X.box(1.0, 0.72, 0.1, "#3f3f46"), 0, 0, -1.02);
    return { g, scr, jR, jB, set(mode, val) { scr.set([mode, val]); } }; };

  // Дохионы цагираг (дуу, хэт авиа): parent-ийн XY хавтгайд тэлэх n цагираг. set(0..1)
  K.rings = (parent, hex, n = 3, r = 0.2) => { const arr = []; let ph = 0, lv = 0;
    for (let i = 0; i < n; i++) { const m = new T.Mesh(new T.TorusGeometry(r, r * 0.07, 6, 28), basic(hex, 0)); m.visible = false; m.renderOrder = 5; parent.add(m); arr.push(m); }
    X.anim((dt) => { if (lv < 0.01) { if (arr[0].visible) arr.forEach((m) => (m.visible = false)); return; } ph += dt * 1.5; arr.forEach((m, i) => { const u = (ph + i / n) % 1; m.visible = true; m.scale.setScalar(0.5 + u * 3.4); m.material.opacity = lv * (1 - u) * 0.85; }); });
    return { set(v) { lv = v; } }; };

  // Утаа (LED шатах): puff() — хэдэн саарал бөмбөлөг дээш хөөрч замхарна
  K.smoke = (parent) => { const P = []; for (let i = 0; i < 7; i++) { const m = new T.Mesh(new T.SphereGeometry(0.07, 8, 6), basic("#9ca3af", 0)); m.visible = false; parent.add(m); P.push({ m, t: 9, d: i * 0.12, dx: (i % 3 - 1) * 0.05 }); }
    X.anim((dt) => { for (const p of P) { if (p.t > 2.2) { if (p.m.visible) p.m.visible = false; continue; } p.t += dt; const u = p.t - p.d; if (u < 0) continue; p.m.visible = true; p.m.position.set(p.dx * u * 3, 0.1 + u * 0.75, 0); p.m.scale.setScalar(0.6 + u * 1.6); p.m.material.opacity = Math.max(0, 0.6 - u * 0.33); } });
    return { puff() { for (const p of P) p.t = 0; } }; };

  // Хүн / амьтны энгийн дүрс
  K.pawn = (hex = "#2563eb", h = 1.2) => { const g = G(); g.add(X.cyl(h * 0.14, h * 0.24, h * 0.72, hex, { r: 0.6, seg: 16 })); put(g, X.sphere(h * 0.16, "#f1c9a5", { seg: 14 }), 0, h * 0.86, 0); return g; };
  return K;
}

const ROBOT = {}, ELX = {};

/* ======================= robot.build — Робот угсрах ======================= */
ROBOT.build = (X, K) => {
  const T = X.T, S = 2.0, LIFT = 0.12;
  const root = X.add(new T.Group(), -0.8, LIFT * S, 0.1); root.scale.setScalar(S);
  const R = K.robot(); root.add(R.g);
  X.tag(K.put(root, X.box(0.5, 0.44 + LIFT, 0.4, "#475569", { r: 0.7 }), 0, -LIFT, 0), "Угсралтын тавиур — дугуй агаарт чөлөөтэй эргэнэ");
  X.tag(K.put(root, X.box(0.08, 0.9, 1.1, "#f8fafc"), 2.71, -LIFT, 0), "Туршилтын хана — мэдрэгчээс 15 см");
  const card = K.put(root, new T.Group(), 0.85, -LIFT, 0.2); card.add(X.box(0.5, 0.01, 1.0, "#f8fafc")); K.put(card, X.box(0.5, 0.013, 0.3, "#111827"), 0, 0, 0.3); X.tag(card, "Шугамын туршилтын карт (цагаан / хар)");
  const M = X.monitor({ w: 3.0, h: 2.0 }); X.add(M.g, 6.3, 0, -1.7, -0.5); X.tag(M.g, "Дэлгэц — блок схем, тестийн бүртгэл");
  const pulse = K.put(root, new T.Mesh(new T.TorusGeometry(0.14, 0.012, 6, 24), K.basic("#38bdf8", 0)), 1.2, 0.86, 0); pulse.rotation.y = Math.PI / 2; pulse.visible = false;
  const buzz = K.rings(R.buz, "#f59e0b", 3, 0.09);
  const DEF = [
    { k: "ch", n: "Суурь хавтан (шасси)", f: "Бүх эд ангийг тогтоох их бие. Хүндийн төв нам, дугуйн тэнхлэгт ойр байх тусам робот тогтвортой.", need: [], home: [-2.4, 1.2], c: [0.1, 0.2, 0], top: 0.5, s: "Шасси", lv: 0 },
    { k: "ml", n: "Зүүн мотор", f: "Редуктортой тогтмол гүйдлийн мотор: 6 В-д ≈ 200 эрг/мин. Редуктор хурдыг бууруулж, эргүүлэх моментыг ≈ 48 дахин өсгөнө.", need: ["ch"], home: [-3.15, -1.25], c: [-0.1, 0.22, -0.36], top: 0.46, s: "Зүүн мотор", lv: 0 },
    { k: "mr", n: "Баруун мотор", f: "Хоёр моторыг тус тусад нь удирдана: хурд ижил бол шулуун, ялгаатай бол нумаар, эсрэг бол байрандаа эргэнэ (дифференциал хөтлөгч).", need: ["ch"], home: [-1.55, -1.25], c: [-0.1, 0.22, 0.36], top: 0.46, s: "Баруун мотор", lv: 0 },
    { k: "wl", n: "Зүүн дугуй", f: "Диаметр 66 мм: нэг эргэлтэд π·6.6 ≈ 20.7 см явна. Резинэн хучлага гулсалтыг багасгана.", need: ["ml"], why: "Дугуй нь моторын гол дээр сууна.", home: [-2.35, -1.25], c: [0, 0, -0.66], top: 0.68, s: "Зүүн дугуй", lv: 1 },
    { k: "wr", n: "Баруун дугуй", f: "Хоёр дугуйн хоорондын зай (13.2 см) нь эргэлтийн радиусыг тодорхойлно.", need: ["mr"], why: "Дугуй нь моторын гол дээр сууна.", home: [-0.75, -1.25], c: [0, 0, 0.66], top: 0.68, s: "Баруун дугуй", lv: 1 },
    { k: "cs", n: "Тулгуур бөмбөлөг дугуй", f: "Гурав дахь тулах цэг. Аль ч чиглэлд чөлөөтэй өнхөрч, роботыг хазайлгахгүй барина.", need: ["ch"], home: [0.05, -1.25], c: [-0.62, 0, 0], top: 0.46, s: "Тулгуур дугуй", lv: 0 },
    { k: "bt", n: "Батарейн хайрцаг 4×AA", f: "Тэжээл: 4 × 1.5 В = 6 В. Моторууд их гүйдэл (≈ 0.2–1 А) авдаг тул хянагчийн USB-ээс биш, батарейгаас тэжээнэ.", need: ["ch"], home: [0.85, -1.25], c: [-0.45, 0.49, 0], top: 0.7, s: "Батарей 4×AA", lv: 1 },
    { k: "dr", n: "Моторын драйвер L298N", f: "Н-гүүр: хянагчийн сул дохиогоор (мА) моторын их гүйдлийг (А) залгаж, чиглэлийг IN1–IN4, хурдыг ENA/ENB-ийн ШИМ (PWM)-ээр удирдана.", need: ["ch"], home: [1.65, -1.25], c: [0.06, 0.49, 0], top: 0.82, s: "Драйвер L298N", lv: 0 },
    { k: "mc", n: "Хянагч хавтан (микроконтроллер)", f: "Роботын «тархи»: мэдрэгчийг уншиж (оролт), программын дагуу шийдвэр гаргаж, мотор/LED-ийг удирдана (гаралт). Тоон хөл D0–D13, аналог A0–A5.", need: ["ch"], home: [2.45, -1.25], c: [0.58, 0.49, 0], top: 0.68, s: "Хянагч хавтан", lv: 1 },
    { k: "us", n: "Хэт авианы мэдрэгч HC-SR04", f: "40 кГц-ийн хэт авиа илгээж цуурайг хүлээнэ: d = v·t/2 (v ≈ 343 м/с). Хэмжих муж 2–400 см. Тэжээл 5 В.", need: ["ch"], home: [0.25, 1.25], c: [0.93, 0.49, 0], top: 0.98, s: "Хэт авианы мэдрэгч", lv: 1 },
    { k: "ls", n: "Шугамын мэдрэгч (3 суваг)", f: "Хэт улаан LED + фототранзистор: цагаан гадаргуу гэрлийг сайн ойлгоно, хар нь шингээнэ — аналог оролтоор 0–1023 утга уншина.", need: ["ch"], home: [1.35, 1.25], c: [0.85, 0.03, 0], top: 0.47, s: "Шугамын мэдрэгч", lv: 0 },
    { k: "lb", n: "LED ба дуут дохио", f: "Гаралтын төхөөрөмж: роботын төлөвийг гэрэл, дуугаар мэдээлнэ. LED — тоон гаралт D13, дуут дохио — D8 (давтамжит дохио).", need: ["ch"], home: [-0.9, 1.25], c: [0.06, 0.49, 0.38], top: 0.66, s: "LED, дуут дохио", lv: 0 },
  ];
  const byK = Object.fromEntries(DEF.map((d) => [d.k, d]));
  const WIRES = [
    { k: "w1", n: "Моторууд → драйвер OUT1–OUT4", need: ["ml", "mr", "dr"], seg: [-1, 1].flatMap((s) => [0, 1].map((j) => ({ p: [[-0.48, 0.33 + j * 0.03, s * 0.36], [-0.86, 0.4, s * (0.33 + j * 0.03)], [-0.8, 0.66, s * (0.33 + j * 0.03)], [-0.3, 0.74 + j * 0.02, s * (0.32 + j * 0.02)], [0.03 + j * 0.06, 0.64, s * 0.2]], c: j ? "#111827" : "#dc2626" }))) },
    { k: "w2", n: "Драйвер IN1–IN4, ENA, ENB → хянагч D5–D10", need: ["dr", "mc"], seg: [-0.09, -0.055, -0.02, 0.02, 0.055, 0.09].map((z, i) => ({ p: [[0.25, 0.66, z], [0.345, 0.64, z * 2.4]], c: ["#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#f8fafc", "#f97316"][i], sag: -0.09 })) },
    { k: "w3", n: "Хэт авиа: VCC→5V, GND→GND, TRIG→D2, ECHO→D3", need: ["us", "mc"], seg: [-0.09, -0.03, 0.03, 0.09].map((z, i) => ({ p: [[0.99, 0.66, z], [0.815, 0.64, -0.22 + i * 0.05]], c: ["#dc2626", "#facc15", "#22c55e", "#111827"][i], sag: -0.14 })) },
    { k: "w4", n: "Шугамын мэдрэгч: OUT→A0, A1, A2, VCC, GND", need: ["ls", "mc"], seg: [0, 1, 2].map((i) => ({ p: [[0.85, 0.1, 0.2 + i * 0.04], [1.04, 0.2, 0.3 + i * 0.04], [1.05, 0.5, 0.3 + i * 0.04], [0.815, 0.64, 0.1 + i * 0.06]], c: ["#a855f7", "#3b82f6", "#f8fafc"][i] })) },
    { k: "w5", n: "LED → D13, дуут дохио → D8, GND", need: ["lb", "mc"], seg: [0, 1, 2].map((i) => ({ p: [[-0.02 + i * 0.07, 0.56, 0.42], [0.345, 0.64, 0.2 + i * 0.045]], c: ["#ef4444", "#f59e0b", "#111827"][i], sag: -0.16 })) },
    { k: "w6", n: "Батарей (+,−) → драйвер 12V/GND; драйвер 5V → хянагч VIN", need: ["bt", "dr", "mc"], last: true, seg: [{ p: [[-0.16, 0.62, 0.1], [-0.11, 0.64, 0.04]], c: "#dc2626", sag: -0.1 }, { p: [[-0.16, 0.62, -0.1], [-0.11, 0.64, -0.04]], c: "#111827", sag: -0.1 }, { p: [[-0.11, 0.64, 0], [0.345, 0.64, -0.26]], c: "#dc2626", sag: -0.3 }] },
  ];
  const I = {}, Wd = {}, wm = {}, labs = {};
  for (const d of DEF) { const g = R.P[d.k]; d.hp = [d.home[0] - d.c[0], -LIFT - d.c[1], d.home[1] - d.c[2]]; d.a = 0;
    // Шошго: богино нэр, хоёр түвшинд ээлжлэн (хөрш шошгууд давхцахгүй); бүтэн нэр — товшиход ба дэлгэцэнд
    const an = K.put(g, new T.Object3D(), d.c[0], d.c[1] + Math.max(d.top - d.c[1] + 0.08, d.lv ? 0.95 : 0.55), d.c[2]); labs[d.k] = X.label(d.s || d.n, an);
    X.tag(g, d.n, () => pick(d)); }
  let sel = null, pw = false, test = null, auto = null, log = [], wsp = [0, 0], aw = [0, 0], cardZ = 0.2, ledLv = 0, passN = 0, tested = false;
  const pose = (d) => { const e = ease(d.a); R.P[d.k].position.set(d.hp[0] * (1 - e), d.hp[1] * (1 - e) + Math.sin(Math.PI * d.a) * 0.45, d.hp[2] * (1 - e)); };
  const settled = (ks) => ks.every((k) => I[k] && byK[k].a >= 1);
  function install(d, force) {
    if (I[d.k]) return true;
    const miss = d.need.find((k) => !I[k]);
    if (miss && !force) { X.note(`«${d.n}»: эхлээд «${byK[miss].n}»-г бэхэлнэ. ${d.why || "Эд ангиуд шасси дээр тогтоно."}`, true); return false; }
    I[d.k] = 1; labs[d.k].show(false); progress(); return true;
  }
  function pick(d) { sel = d; if (!I[d.k]) install(d); draw(); }
  function wire(w, force) {
    if (Wd[w.k]) return true;
    const miss = w.need.find((k) => !I[k]);
    if (miss && !force) { X.note(`Утас холбох боломжгүй: «${byK[miss].n}» суулгаагүй байна.`, true); return false; }
    if (w.last && !force && WIRES.some((q) => !q.last && !Wd[q.k])) { X.note("Тэжээлийн утсыг хамгийн сүүлд холбоно — угсралтын үед богино холбоос үүсэж эд анги гэмтэхээс сэргийлнэ.", true); return false; }
    Wd[w.k] = 1; progress(); return true;
  }
  function mkWires() { for (const w of WIRES) { if (!Wd[w.k] || wm[w.k] || !settled(w.need)) continue;
    wm[w.k] = w.seg.map((s) => { const m = s.p.length > 2 ? X.tube(s.p, 0.012, s.c, { seg: 28 }) : X.wire(s.p[0], s.p[1], s.c, { sag: s.sag ?? -0.1, r: 0.012 }); root.add(m); return m; }); } }
  function rmWires() { for (const k in wm) { wm[k].forEach((m) => { root.remove(m); m.geometry.dispose(); }); delete wm[k]; } }
  function progress() {
    const has = (ks) => ks.every((k) => I[k]);
    if (has(["ch", "ml", "mr", "wl", "wr", "cs"])) X.step(0); if (has(["bt", "dr", "mc"])) X.step(1); if (has(["us", "ls", "lb"])) X.step(2);
    if (WIRES.every((w) => Wd[w.k])) X.step(3);
    const np = DEF.filter((d) => I[d.k]).length;
    X.ui(`<div style="line-height:1.55"><b>Эд анги: ${np}/${DEF.length}</b> · <b>Холболт: ${WIRES.filter((w) => Wd[w.k]).length}/${WIRES.length}</b>${WIRES.map((w) => `<div>${Wd[w.k] ? "✅" : "⬜"} ${w.n}</div>`).join("")}</div>`);
    X.act("next", { disabled: np === DEF.length }); X.act("wire", { disabled: WIRES.every((w) => Wd[w.k]) });
    draw();
  }
  // Цахилгаан төлөв
  const vbat = () => (X.p.bat === "6" ? 6 : X.p.bat === "3" ? 3 : 0);
  const batOK = () => I.bt && Wd.w6 && pw && vbat() > 0;
  const logic = () => !!I.mc && ((batOK() && vbat() >= 4.5) || (pw && X.p.bat === "usb"));
  const noPow = () => (!pw ? "тэжээл унтраалттай" : !I.mc ? "хянагч суулгаагүй" : X.p.bat === "usb" ? null : !I.bt ? "батарей суулгаагүй" : !Wd.w6 ? "тэжээлийн утас холбоогүй" : vbat() < 4.5 ? "хүчдэл бага (3 В) — хянагч дахин ачаалж байна; 4×AA хэрэгтэй" : null);
  const motRpm = (duty) => { const vm = batOK() ? vbat() : 0; return 200 * Math.max(0, vm * duty - 1.4 * (duty > 0 ? 1 : 0)) / 4.6 * (1 + X.noise(0.015)); };
  const motPre = (side) => noPow() || (!I[side] ? "мотор суулгаагүй" : !I.dr ? "драйвер суулгаагүй" : !Wd.w1 ? "мотор драйверт холбогдоогүй (OUT)" : !Wd.w2 ? "драйвер хянагчид холбогдоогүй (IN/EN)" : !batOK() ? "моторын тэжээл алга — USB моторыг эргүүлж чадахгүй, батарей холбоно" : null);
  const STG = [
    { n: "Тэжээл", exp: "батарей 6 В, логик 5 В", dur: 0.7, pre: () => null, vis() {}, meas() { const vb = I.bt && Wd.w6 && pw ? vbat() : 0, lg = logic(); return [`батарей ${vb ? (vb * (1 + X.noise(0.01))).toFixed(2) : "0"} В, логик ${lg ? "5.0" : "0"} В`, lg && vb >= 5, noPow() || (vb < 5 ? "моторын тэжээл алга (зөвхөн USB)" : "")]; } },
    { n: "LED (D13)", exp: "3 удаа анивчина", dur: 1.5, pre: () => noPow() || (!I.lb ? "LED модуль суулгаагүй" : !Wd.w5 ? "LED утас холбоогүй (D13)" : null), vis(u) { ledLv = Math.floor(u * 6) % 2 ? 0 : 1; }, meas: () => ["3 удаа анивчсан", true] },
    { n: "Дуут дохио (D8)", exp: "2 кГц, 1 с", dur: 1.1, pre: () => noPow() || (!I.lb ? "дуут дохио суулгаагүй" : !Wd.w5 ? "утас холбоогүй (D8)" : null), vis(u, on) { buzz.set(on ? 1 : 0); }, meas: () => [`${(2000 + X.noise(8)).toFixed(0)} Гц`, true] },
    { n: "Зүүн мотор урагш", exp: "+200 эрг/мин", dur: 1.4, pre: () => motPre("ml"), vis(u, on) { wsp[0] = on ? this.v || 0 : 0; }, start() { this.rpm = motRpm(1) * (X.p.mw === "rev" ? -1 : 1); this.v = this.rpm * TAU / 60; },
      meas() { const r = this.rpm; return [`${r >= 0 ? "+" : ""}${r.toFixed(0)} эрг/мин${I.wl ? "" : " (дугуйгүй)"}`, r > 150 && !!I.wl, r < -50 ? "мотор ухарч эргэв — OUT1/OUT2 утсыг сольж холбоно" : !I.wl ? "дугуй суулгаагүй" : "эргэлт сул"]; } },
    { n: "Баруун мотор урагш", exp: "+200 эрг/мин", dur: 1.4, pre: () => motPre("mr"), vis(u, on) { wsp[1] = on ? this.v || 0 : 0; }, start() { this.rpm = motRpm(1); this.v = this.rpm * TAU / 60; },
      meas() { const r = this.rpm; return [`+${r.toFixed(0)} эрг/мин${I.wr ? "" : " (дугуйгүй)"}`, r > 150 && !!I.wr, !I.wr ? "дугуй суулгаагүй" : "эргэлт сул"]; } },
    { n: "Хурд 50 % (ШИМ)", exp: "≈ 70 эрг/мин (60–120)", dur: 1.4, pre: () => motPre("ml") || motPre("mr"), vis(u, on) { wsp[0] = wsp[1] = on ? this.v || 0 : 0; wsp[0] *= X.p.mw === "rev" ? -1 : 1; }, start() { this.rpm = motRpm(X.p.pw === "pwm" ? 0.5 : 1); this.v = this.rpm * TAU / 60; },
      meas() { const r = this.rpm; return [`${r.toFixed(0)} эрг/мин`, r > 60 && r < 120, "хурд буурсангүй — ENA/ENB-г ШИМ (~) гаралттай D5/D6 хөлд холбоно"]; } },
    { n: "Хэт авианы мэдрэгч", exp: "15 ± 1 см", dur: 1.2, pre: () => noPow() || (!I.us ? "мэдрэгч суулгаагүй" : !Wd.w3 ? "утас холбоогүй (TRIG/ECHO)" : null), vis(u, on) { pulse.visible = on; if (on) { const v = u < 0.5 ? u * 2 : 2 - u * 2; pulse.position.x = 1.2 + v * 1.45; pulse.scale.setScalar(1 + v * 2.2); pulse.material.opacity = 0.75 - v * 0.3; } },
      meas() { if (X.p.sv === "3") return ["0 см (цуурай алга)", false, "HC-SR04 нь 5 В-оор ажиллана — VCC-г 3.3V биш 5V хөлд холбоно"]; const d = 15 + X.noise(0.25); return [`${d.toFixed(1)} см (t = ${(d / 0.01715).toFixed(0)} мкс)`, Math.abs(d - 15) < 1, ""]; } },
    { n: "Шугамын мэдрэгч", exp: "цагаан < 200, хар > 700", dur: 1.6, pre: () => noPow() || (!I.ls ? "мэдрэгч суулгаагүй" : !Wd.w4 ? "утас холбоогүй (A0–A2)" : null), vis(u, on) { cardZ = on ? 0.2 - 0.5 * clamp((u - 0.25) * 3, 0, 1) : 0.2; const bl = on && u > 0.5; R.sens.forEach((s) => (s.m.emissiveIntensity = bl ? 2 : 0)); }, start() { this.w = 90 + X.noise(12); this.b = 870 + X.noise(15); },
      meas() { return [`цагаан ${this.w.toFixed(0)}, хар ${this.b.toFixed(0)}`, this.b - this.w > 400, ""]; } },
  ];
  function draw() { K.mon(M, (c, W, H) => {
    txt(c, "РОБОТЫН БҮТЭЦ: мэдрэгч → хянагч → гүйцэтгэгч", 28, 36, 27, "#fdba74", "left", 800);
    const wired = { us: "w3", ls: "w4", mc: "w2", dr: "w1", bt: "w6", lb: "w5", mot: "w1" };
    const B = [["us", "Хэт авиа", 30, 80], ["ls", "Шугам", 30, 180], ["mc", "ХЯНАГЧ", 300, 130], ["dr", "Драйвер", 560, 130], ["mot", "Мотор ×2", 810, 130], ["bt", "Батарей", 560, 250], ["lb", "LED / дуу", 300, 250]];
    c.strokeStyle = "#64748b"; c.lineWidth = 4; const ln = (a, b2, c2, d2) => { c.beginPath(); c.moveTo(a, b2); c.lineTo(c2, d2); c.stroke(); };
    ln(210, 112, 300, 150); ln(210, 212, 300, 175); ln(480, 162, 560, 162); ln(740, 162, 810, 162); ln(650, 250, 650, 194); ln(390, 250, 390, 194);
    for (const [k, n, x, y] of B) { const ins = k === "mot" ? I.ml && I.mr && I.wl && I.wr : I[k], wd = Wd[wired[k]] && (k !== "dr" || Wd.w2);
      c.fillStyle = !ins ? "#334155" : wd ? "#15803d" : "#b45309"; rrect(c, x, y, 180, 64, 12); c.fill(); if (sel && sel.k === k) { c.strokeStyle = "#f8fafc"; c.lineWidth = 4; c.stroke(); }
      txt(c, n, x + 90, y + 33, 25, "#f8fafc", "center"); }
    txt(c, "■ суулгаагүй", 30, 345, 20, "#94a3b8"); txt(c, "■ суулгасан", 200, 345, 20, "#f59e0b"); txt(c, "■ холбосон", 360, 345, 20, "#4ade80"); txt(c, pw ? "ТЭЖЭЭЛ: АСААЛТТАЙ" : "ТЭЖЭЭЛ: УНТРААЛТТАЙ", W - 30, 345, 21, pw ? "#4ade80" : "#94a3b8", "right");
    c.fillStyle = "#111c33"; c.fillRect(0, 372, W, H - 372);
    if (log.length) { txt(c, "ӨӨРИЙГӨӨ ШАЛГАХ ТЕСТ", 30, 402, 23, "#7dd3fc", "left", 800); log.slice(-8).forEach(([s, ok], i) => mono(c, (ok ? "✔ " : "✘ ") + s, 30, 440 + i * 30, 21, ok ? "#86efac" : "#fca5a5")); }
    else if (sel) { txt(c, sel.n, 30, 408, 28, "#fde68a", "left", 800); wrap(c, sel.f, 30, 452, W - 60, 34, 24); }
    else { txt(c, "Эд анги дээр товшиж суулгана", 30, 408, 27, "#fde68a", "left", 800); wrap(c, "Эд анги бүр дээр товшиход түүний үүрэг энд гарна. Дарааллыг баримтална: шасси → мотор → дугуй → хавтангууд → мэдрэгч → утас → тэжээл.", 30, 452, W - 60, 34, 24); }
  }); }
  function startTest() { if (test) return; if (auto) finishAuto(); log = []; passN = 0; X.clearRows(); X.result(null); test = { i: 0, t: 0, st: null }; X.act("test", { disabled: true }); X.step(4); }
  function finishAuto() { for (const d of DEF) { if (!I[d.k]) install(d, true); d.a = 1; pose(d); } for (const w of WIRES) wire(w, true); auto = null; mkWires(); X.act("auto", { disabled: true }); }
  function stageTick(dt) {
    const s = STG[test.i]; if (!s) return;
    if (!test.st) { const pre = s.pre(); test.st = { pre, dur: pre ? 0.35 : s.dur }; test.t = 0; if (!pre) s.start?.(); }
    test.t += dt; const u = clamp(test.t / test.st.dur, 0, 1); if (!test.st.pre) s.vis(u, u < 1);
    if (u >= 1) { let val = "—", ok = false, why = test.st.pre;
      if (!why) { const r = s.meas(); val = r[0]; ok = r[1]; why = ok ? "" : r[2]; s.vis(1, false); }
      if (ok) passN++; X.row([s.n, s.exp, val, ok ? "✔ хэвийн" : "✘ " + (why || "алдаа")]); log.push([`${s.n}: ${ok ? val : why || val}`, ok]);
      test.i++; test.st = null; draw();
      if (test.i >= STG.length) { test = null; tested = true; ledLv = 0; X.act("test", { disabled: false });
        if (passN === STG.length) { X.step(5); X.result(`<b>Тест ${passN}/${STG.length} — бүх дэд систем хэвийн.</b> Робот ажиллахад бэлэн: мэдрэгч (оролт) → хянагч (шийдвэр) → драйвер, мотор, LED (гаралт) гэсэн гинж бүрэн холбогдлоо.`); }
        else X.result(`<b>Тест ${passN}/${STG.length}.</b> Хүснэгтийн «✘» мөр бүрийн оношийг уншиж засаад тестийг дахин ажиллуулна. Ихэнх алдаа нь дутуу эд анги, буруу хөлд холбосон утас эсвэл тэжээлийн дутагдлаас үүдэлтэй.`, true); } }
  }
  return {
    title: "Хоёр дугуйт роботыг угсарч, шалгах",
    goal: "Сургалтын роботын иж бүрдлийн эд анги бүрийн үүргийг таньж, зөв дарааллаар угсарч, утсыг зохих хөлд холбоод, дэд систем бүрийг өөрөө шалгах тестээр баталгаажуулах.",
    kit: ["Шасси, тулгуур бөмбөлөг дугуй", "Редуктортой DC мотор 2 ш, дугуй Ø66 мм 2 ш", "Хянагч хавтан (Arduino Uno төст)", "Моторын драйвер L298N (Н-гүүр)", "Батарейн хайрцаг 4×AA (6 В)", "Хэт авианы мэдрэгч HC-SR04", "Шугамын 3 сувагт мэдрэгч", "LED, дуут дохио, холбогч утас"],
    theory: "<p><b>Роботын бүтэц:</b> мэдрэгч (оролт) → хянагч (боловсруулалт) → гүйцэтгэгч (гаралт) + тэжээл.</p><p><b>Н-гүүр (L298N):</b> IN1/IN2-ын төлөв моторын эргэх чиглэлийг, ENA-гийн ШИМ-ийн дүүргэлт D хурдыг тодорхойлно: U<sub>мотор</sub> ≈ D·U<sub>бат</sub> − 1.4 В.</p><p><b>Дугуй:</b> нэг эргэлтийн зам s = π·d = π·6.6 ≈ 20.7 см; хурд v = n·π·d/60 (n — эрг/мин). 200 эрг/мин → ≈ 69 см/с.</p><p><b>Хэт авиа:</b> d = v·t/2. <b>Тэжээл:</b> 4×AA = 6 В; хянагчийн USB (5 В, ≤ 0.5 А) моторт хүрэлцэхгүй.</p>",
    safety: "Утсыг холбож дуусаад л тэжээлийг залгана. «+», «−» туйлыг солих, 5 В-ын мэдрэгчийг 6 В-д шууд холбохоос зайлсхий. Моторыг хянагчийн хөлөөс шууд тэжээж болохгүй — заавал драйвер ашиглана.",
    steps: ["Шасси, хоёр мотор, дугуй, тулгуур дугуйг бэхэлнэ (эд анги дээр товшино)", "Батарей, драйвер, хянагч хавтанг суулгана", "Хэт авиа, шугамын мэдрэгч, LED/дуут дохиог суулгана", "Утсыг хүснэгтийн дагуу зөв хөлд холбоно — тэжээлийг хамгийн сүүлд", "Тэжээлийг асааж «Өөрийгөө шалгах» тестийг ажиллуулна", "Алдааг оношилж засна — 8/8 тэнцэх хүртэл"],
    params: [
      { k: "bat", n: "Тэжээл", opts: [["6", "4×AA батарей = 6 В"], ["3", "2×AA батарей = 3 В"], ["usb", "Батарейгүй — зөвхөн USB"]], v: "6" },
      { k: "mw", n: "Зүүн моторын утас (OUT1/OUT2)", opts: [["ok", "Шууд"], ["rev", "Сольж холбосон"]], v: "ok" },
      { k: "pw", n: "Драйверийн ENA/ENB", opts: [["pwm", "D5, D6 (ШИМ ~)"], ["dig", "D2, D4 (ШИМ-гүй)"]], v: "pwm" },
      { k: "sv", n: "Хэт авианы мэдрэгчийн VCC", opts: [["5", "5V хөл"], ["3", "3.3V хөл"]], v: "5" }],
    actions: [{ k: "next", n: "Дараагийн эд анги", icon: "plus", pri: true }, { k: "wire", n: "Утас холбох", icon: "zap" }, { k: "auto", n: "Жишээ угсралт", icon: "play" }, { k: "pwr", n: "Тэжээл асаах", icon: "bolt" }, { k: "test", n: "Өөрийгөө шалгах", icon: "check" }],
    chart: null, cols: ["Шалгалт", "Хүлээгдэх", "Хэмжсэн", "Дүн"],
    view: { pos: [0.2, 9.6, 15.4], target: [-0.2, 0.2, -0.3] },
    reset() { rmWires(); for (const d of DEF) { I[d.k] = 0; d.a = 0; pose(d); labs[d.k].show(true); } for (const w of WIRES) Wd[w.k] = 0;
      sel = null; pw = false; test = null; auto = null; log = []; wsp = [0, 0]; cardZ = 0.2; ledLv = 0; tested = false; buzz.set(0); pulse.visible = false;
      X.act("pwr", { on: false, n: "Тэжээл асаах" }); X.act("test", { disabled: false }); X.act("auto", { disabled: false }); progress(); },
    onParam() { if (tested && !test) X.note("Холболт өөрчлөгдлөө — тестийг дахин ажиллуулна."); draw(); },
    onAction(k) {
      if (k === "next") { const d = DEF.find((q) => !I[q.k]); if (d) { sel = d; install(d); draw(); } }
      else if (k === "wire") { const w = WIRES.find((q) => !Wd[q.k] && q.need.every((n) => I[n]) && !(q.last && WIRES.some((z) => !z.last && !Wd[z.k]))) || WIRES.find((q) => !Wd[q.k]); if (w) wire(w); }
      else if (k === "auto") { auto = { q: [...DEF.filter((d) => !I[d.k]).map((d) => () => install(d, true)), ...WIRES.filter((w) => !Wd[w.k]).map((w) => () => wire(w, true))], t: 0 }; X.act("auto", { disabled: true }); }
      else if (k === "pwr") { if (auto) finishAuto(); pw = !pw; X.act("pwr", { on: pw, n: pw ? "Тэжээл унтраах" : "Тэжээл асаах" }); const np = pw ? noPow() : null; if (np) X.note("Хянагч асахгүй байна: " + np, true); draw(); }
      else if (k === "test") startTest();
    },
    tick(dt) {
      if (auto) { auto.t += dt; while (auto && auto.t > 0.11) { auto.t -= 0.11; const f = auto.q.shift(); if (f) f(); else auto = null; } }
      for (const d of DEF) { const tg = I[d.k] ? 1 : 0; if (d.a !== tg) { d.a = clamp(d.a + Math.sign(tg - d.a) * dt / 0.55, 0, 1); pose(d); } }
      mkWires();
      if (test) stageTick(dt);
      aw[0] += wsp[0] * dt; aw[1] += wsp[1] * dt; if (I.wl && byK.wl.a >= 1) R.wl.rotation.z = -aw[0]; if (I.wr && byK.wr.a >= 1) R.wr.rotation.z = -aw[1];
      card.position.z += (cardZ - card.position.z) * Math.min(1, dt * 10);
      const lg = logic(); R.ctrl.mp.emissiveIntensity = lg ? 1.8 : 0; R.mLed.emissiveIntensity = lg ? ledLv * 2.5 : 0; R.ctrl.m13.emissiveIntensity = lg ? ledLv * 2 : 0;
    },
    read: () => [["Суулгасан эд анги", `${DEF.filter((d) => I[d.k]).length} / ${DEF.length}`], ["Холболт", `${WIRES.filter((w) => Wd[w.k]).length} / ${WIRES.length}`], ["Тэжээл", pw ? (logic() ? "асаалттай" : "алдаатай") : "унтраалттай"], ["Тест", test ? `${test.i + 1} / ${STG.length}…` : tested ? `${passN} / ${STG.length}` : "—"]],
    busy: () => !!(test || auto),
    snap: () => ({ I: { ...I }, W: { ...Wd }, pw }),
    load(s) { if (!s) return; rmWires(); for (const d of DEF) { I[d.k] = s.I?.[d.k] ? 1 : 0; d.a = I[d.k]; pose(d); labs[d.k].show(!I[d.k]); } for (const w of WIRES) Wd[w.k] = s.W?.[w.k] ? 1 : 0; pw = !!s.pw; X.act("pwr", { on: pw, n: pw ? "Тэжээл унтраах" : "Тэжээл асаах" }); mkWires(); progress(); },
  };
};

/* ======================= robot.drive — Роботын хөдөлгөөн (дифференциал хөтлөгч) ======================= */
ROBOT.drive = (X, K) => {
  const T = X.T, A = K.arena(110, 60, -2.3, 0, { wall: 0.16 }), R = K.robot({ wired: true }); X.add(R.g); X.tag(R.g, "Хоёр дугуйт робот (дифференциал хөтлөгч)");
  const M = X.monitor({ w: 3.0, h: 2.1 }); X.add(M.g, 5.75, 0, -1.5, -0.5); X.tag(M.g, "Программын дэлгэц");
  const B = 13.2, RW = 3.3, V0 = 20, VT = 10, H = 1 / 240;
  const TASK = {
    sq: { n: "Дөрвөлжин зурах (35 см)", s: [30, 10, 0], tgt: [30, 10], def: { prog: "sq", D: 35, A: 90, N: 4 } },
    flag: { n: "Туганд хүрэх", s: [15, 10, 0], tgt: [75, 42], def: { prog: "tf", D: 50, A: 20, N: 1 } },
    sl: { n: "Слалом (3 конус)", s: [11, 30, 0], tgt: [92, 30], cones: [[22, 30], [50, 30], [78, 30]], def: { prog: "arc", A: 90, N: 3, v1: 17.5, v2: 6, Tm: 3.7 } } };
  const PN = { sq: "Олон өнцөгт", tf: "Эргээд урагш", arc: "Нуман слалом", ln: "Шулуун" };
  const flag = X.add(new T.Group()); flag.add(X.cyl(0.13, 0.15, 0.04, "#374151")); flag.add(X.cyl(0.022, 0.022, 1.3, "#e5e7eb", { m: 0.6, seg: 10 })); K.put(flag, X.box(0.5, 0.3, 0.02, "#dc2626"), 0.27, 0.98, 0); X.tag(flag, "Зорилтын туг");
  const cones = [0, 1, 2].map(() => { const g = X.add(new T.Group()); g.add(X.box(0.4, 0.03, 0.4, "#ea580c")); g.add(X.cyl(0.03, 0.17, 0.5, "#f97316", { seg: 18 })); K.put(g, X.cyl(0.085, 0.115, 0.1, "#f8fafc", { seg: 18 }), 0, 0.2, 0); X.tag(g, "Конус — тойрч гарна"); return g; });
  const lbl = X.label("Зорилт", [0, 0, 0]);
  let S = null, prog = [], list = [], run = false, acc = 0, trail = [], runs = [], lastLn = -2, last = null;
  const mk = (tk) => ({ x: tk.s[0], y: tk.s[1], th: tk.s[2] * D2R, wl: 0, wr: 0, nl: 0, nr: 0, aL: 0, aR: 0, odo: 0, t: 0, ci: 0, c0: 0, ct: 0, enc: 0, done: false, hit: "", pass: [] });
  function compile() { const p = X.p, P = []; list = [];
    if (p.prog === "sq") { list.push(`давт ${p.N} удаа:`, `    урагш(${p.D} см)`, `    эргэ(${p.A}°)`); for (let i = 0; i < p.N; i++) P.push({ op: "fwd", d: p.D, ln: 1 }, { op: "turn", a: p.A, ln: 2 }); }
    else if (p.prog === "tf") { list.push(`эргэ(${p.A}°)`, `урагш(${p.D} см)`); P.push({ op: "turn", a: p.A, ln: 0 }, { op: "fwd", d: p.D, ln: 1 }); }
    else if (p.prog === "arc") { list.push(`эргэ(${p.A}°)`, `давт ${p.N} удаа (ээлжлэн):`, `    дугуй(зүүн ${p.v1}, баруун ${p.v2} см/с)`, `    хүлээ(${p.Tm} с); зүүн↔баруун соль`); P.push({ op: "turn", a: p.A, ln: 0 }); for (let i = 0; i < p.N; i++) P.push({ op: "arc", vl: i % 2 ? p.v2 : p.v1, vr: i % 2 ? p.v1 : p.v2, t: p.Tm, ln: 2 }); }
    else { list.push(`урагш(${p.D} см)`); P.push({ op: "fwd", d: p.D, ln: 0 }); }
    list.push("зогс()"); return P; }
  // Нэг алхам (H секунд): командын гүйцэтгэл → дугуйн хурд → дифференциал кинематик
  function step(s, P, e, rnd, tk) {
    const c = P[s.ci]; if (!c) { s.done = true; s.wl = s.wr = 0; return; }
    let fin;
    if (c.op === "arc") { s.ct += H; const k = H / 0.08; s.wl += (c.vl - s.wl) * k; s.wr += (c.vr - s.wr) * k; fin = s.ct >= c.t; }
    else { const fw = c.op === "fwd", tot = fw ? Math.abs(c.d) : Math.abs(c.a) * D2R * B / 2, rem = tot - (s.enc - s.c0), sg = Math.sign(fw ? c.d : c.a) || 1;
      const v = Math.min(fw ? V0 : VT, 2.5 + 9 * Math.sqrt(Math.max(rem, 0)), Math.abs(s.wr) + 150 * H);
      s.wl = fw ? v * sg : -v * sg; s.wr = v * sg; fin = rem <= 1e-3; }
    s.enc += Math.abs(s.wl) * H;
    if (fin) { s.ci++; s.c0 = s.enc; s.ct = 0; }
    if (rnd) { const k = H / 0.5, q = 0.012 * Math.sqrt(2 * k); s.nl += -s.nl * k + q * X.noise(1); s.nr += -s.nr * k + q * X.noise(1); }
    const gl = s.wl * (1 + s.nl), gr = s.wr * (1 + e / 100) * (1 + s.nr), v = (gl + gr) / 2, w = (gr - gl) / B, tm = s.th + w * H / 2, px = s.x;
    s.x += v * Math.cos(tm) * H; s.y += v * Math.sin(tm) * H; s.th += w * H; s.odo += Math.abs(v) * H; s.aL += s.wl * H / RW; s.aR += s.wr * (1 + e / 100) * H / RW; s.t += H; s.gl = gl; s.gr = gr;
    if (s.x < 9 || s.x > A.wc - 9 || s.y < 9 || s.y > A.hc - 9) s.hit = "хана";
    if (tk.cones) tk.cones.forEach((cn, i) => { if (Math.hypot(s.x - cn[0], s.y - cn[1]) < 10) s.hit = "конус"; if (px < cn[0] && s.x >= cn[0] && s.pass[i] == null) s.pass[i] = s.y - cn[1]; });
  }
  function evalRun(s, tk, key) { const err = Math.hypot(s.x - tk.tgt[0], s.y - tk.tgt[1]); let ok = !s.hit && err < 3;
    if (key === "sq") ok = ok && s.odo > 100; if (key === "sl") ok = !s.hit && err < 6 && s.pass[0] > 0 && s.pass[1] < 0 && s.pass[2] > 0;
    return { err, ok }; }
  function paint() { const key = X.p.task, tk = TASK[key];
    A.clear((c, P) => { const [sx, sy] = P(tk.s[0], tk.s[1]), [tx, ty] = P(tk.tgt[0], tk.tgt[1]);
      c.setLineDash([16, 12]); c.strokeStyle = "#a8a29e"; c.lineWidth = 4; c.beginPath();
      if (key === "sq") c.rect(sx, sy - 350, 350, 350); else if (key === "flag") { c.moveTo(sx, sy); c.lineTo(tx, ty); }
      else { c.moveTo(sx, sy); tk.cones.forEach((cn, i) => { const [qx, qy] = P(cn[0], cn[1] + (i % 2 ? -12 : 12)), [ex, ey] = P(cn[0] + 14, cn[1]); c.quadraticCurveTo(qx - 60, qy, qx, qy); c.quadraticCurveTo(qx + 60, qy, ex, ey); }); c.lineTo(tx, ty); }
      c.stroke(); c.setLineDash([]);
      c.strokeStyle = "#16a34a"; c.lineWidth = 6; c.beginPath(); c.arc(sx, sy, 92, 0, TAU); c.stroke(); c.fillStyle = "#16a34a"; c.font = "800 26px Manrope, sans-serif"; c.textAlign = "center"; c.fillText("ЭХЛЭЛ", sx, sy + 122 > A.H - 6 ? sy - 104 : sy + 122);
      c.strokeStyle = "#dc2626"; c.lineWidth = 5; c.beginPath(); c.arc(tx, ty, key === "sl" ? 60 : 30, 0, TAU); c.moveTo(tx - 14, ty); c.lineTo(tx + 14, ty); c.moveTo(tx, ty - 14); c.lineTo(tx, ty + 14); c.stroke();
      if (tk.cones) for (const cn of tk.cones) { const [qx, qy] = P(cn[0], cn[1]); c.fillStyle = "rgba(234,88,12,.25)"; c.beginPath(); c.arc(qx, qy, 34, 0, TAU); c.fill(); } });
    for (let i = 1; i < trail.length; i++) A.seg(trail[i - 1][0], trail[i - 1][1], trail[i][0], trail[i][1]);
    flag.visible = key !== "sq"; A.place(flag, tk.tgt[0], tk.tgt[1]); lbl.pos = [A.wx(tk.tgt[0]), 1.5, A.wz(tk.tgt[1])]; lbl.set(key === "sq" ? "Эхлэл = төгсгөл" : key === "flag" ? "Туг (60; 32 см-ийн зайд)" : "Бариа"); if (key === "sq") lbl.pos[1] = 1.2;
    cones.forEach((g, i) => { g.visible = !!tk.cones; if (tk.cones) A.place(g, tk.cones[i][0], tk.cones[i][1]); }); }
  function home() { S = mk(TASK[X.p.task]); trail = [[S.x, S.y]]; run = false; acc = 0; prog = compile(); paint(); show(); draw(true); X.act("run", { n: "Программ ажиллуулах", icon: "play", on: false }); }
  const show = () => { A.place(R.g, S.x, S.y, S.th); R.spin(S.aL, S.aR); };
  function draw(force) { const ln = run || S.done ? (prog[S.ci] ? prog[S.ci].ln : list.length - 1) : -1; if (!force && ln === lastLn) return; lastLn = ln;
    K.mon(M, (c, W, Hh) => { txt(c, "ПРОГРАММ: " + PN[X.p.prog], 30, 44, 34, "#fdba74", "left", 800);
      list.forEach((s, i) => { if (i === ln) { c.fillStyle = "#1d4ed8"; c.fillRect(16, 92 + i * 62, W - 32, 54); } mono(c, String(i + 1).padStart(2) + "  " + s, 30, 120 + i * 62, 31, i === ln ? "#ffffff" : "#a7f3d0"); });
      c.fillStyle = "#111c33"; c.fillRect(0, Hh - 250, W, 250);
      txt(c, "Даалгавар: " + TASK[X.p.task].n, 30, Hh - 210, 28, "#7dd3fc"); txt(c, `Дугуйн зай b = ${B} см · дугуй Ø ${RW * 2} см`, 30, Hh - 165, 25, "#94a3b8");
      txt(c, `Баруун дугуйн зөрүү: ${X.p.slip > 0 ? "+" : ""}${X.p.slip} %${X.p.rnd ? " + санамсаргүй гулсалт" : ""}`, 30, Hh - 122, 25, "#94a3b8");
      if (last) { txt(c, `Сүүлийн дүн: алдаа ${last.err.toFixed(1)} см — ${last.ok ? "АМЖИЛТТАЙ" : last.hit ? "МӨРГӨЛДСӨН" : "ЗОРИЛТОД ХҮРСЭНГҮЙ"}`, 30, Hh - 60, 30, last.ok ? "#4ade80" : "#fca5a5", "left", 800); } else txt(c, run ? "Гүйцэтгэж байна…" : "«Программ ажиллуулах» товчийг дарна", 30, Hh - 60, 28, "#e2e8f0"); }); }
  function finish() { run = false; const key = X.p.task, r = evalRun(S, TASK[key], key); last = { ...r, hit: S.hit };
    X.row([PN[X.p.prog], X.p.slip, +S.odo.toFixed(1), +r.err.toFixed(1), +S.t.toFixed(1), S.hit ? "мөргөлдсөн (" + S.hit + ")" : r.ok ? "амжилттай" : "хүрээгүй"]);
    runs.push([X.p.slip, +r.err.toFixed(2)]); X.plotSet(0, runs.slice().sort((a, b) => a[0] - b[0])); X.step(1); if (r.ok) X.step(key === "sq" ? 2 : key === "flag" ? 3 : 4);
    X.result(S.hit ? `Робот <b>${S.hit}</b>-тай мөргөлдөж зогслоо (туулсан зам ${S.odo.toFixed(0)} см). Командын параметрээ засаж дахин оролдоно.` : `Эцсийн байрлалын алдаа <b>${r.err.toFixed(1)} см</b>, туулсан зам ${S.odo.toFixed(0)} см, хугацаа ${S.t.toFixed(1)} с — ${r.ok ? "<b>даалгавар биеллээ</b>." : "зорилтод хүрсэнгүй (зөвшөөрөгдөх алдаа " + (key === "sl" ? 6 : 3) + " см)."} ${Math.abs(X.p.slip) > 0.4 ? "Дугуйн хурдны зөрүүгээс болж шулуун зам нум болж, эргэлт бүрд өнцгийн алдаа хуримтлагдана." : ""}`);
    X.act("run", { n: "Программ ажиллуулах", icon: "play", on: false }); draw(true); }
  function sweep() { const key = X.p.task, tk = TASK[key], P = compile(), pts = [];
    for (let e = -10; e <= 10; e += 1) { const s = mk(tk); let n = 0; while (!s.done && !s.hit && n++ < 40000) step(s, P, e, false, tk); pts.push([e, +evalRun(s, tk, key).err.toFixed(2)]); }
    X.plotSet(1, pts); X.step(5);
    const f = pts.filter((p) => p[0] >= 0), k = (f[f.length - 1][1] - f[0][1]) / 10;
    X.result(`Загварын тооцоо: дугуйн хурдны зөрүү 1 %-иар өсөхөд эцсийн алдаа дунджаар <b>≈ ${k.toFixed(1)} см</b>-ээр нэмэгдэнэ (зөрүү 0 % үед ${pts[10][1].toFixed(1)} см). Иймээс бодит роботод энкодер, гироскопоор эргэх холбоотой удирдлага хэрэгтэй.`); }
  return {
    title: "Роботын хөдөлгөөнийг программчлах",
    goal: "Командын дараалал (урагш, эргэ, давт) болон зүүн, баруун дугуйн хурдаар дифференциал хөтлөгчтэй роботыг удирдаж дөрвөлжин зурах, туганд хүрэх, слаломоор явах; дугуйн хурдны зөрүү замын алдаанд хэрхэн нөлөөлөхийг судлах.",
    kit: ["Хоёр дугуйт робот (дугуй Ø 6.6 см, дугуйн зай 13.2 см)", "Талбай 110 × 60 см (10 см-ийн тор)", "Туг, 3 конус", "Программын дэлгэц", "Замын мөр зурагч"],
    theory: "<p><b>Дифференциал хөтлөгч:</b> шугаман хурд v = (v<sub>з</sub> + v<sub>б</sub>)/2, өнцөг хурд ω = (v<sub>б</sub> − v<sub>з</sub>)/b; нумын радиус R = v/ω.</p><p><b>Байрлал:</b> x′ = v·cos θ, y′ = v·sin θ, θ′ = ω.</p><p><b>Байрандаа эргэх:</b> v<sub>з</sub> = −v<sub>б</sub>; α өнцгөөр эргэхэд дугуй бүр s = α·b/2 зам явна (90° → 10.4 см).</p><p><b>Туг:</b> α = arctg(Δy/Δx), D = √(Δx² + Δy²).</p><p>Баруун дугуй ε %-иар хурдан бол «шулуун» зам R ≈ b·100/ε радиустай нум болно (ε = 2 % → R ≈ 6.6 м).</p>",
    safety: "Бодит роботыг ширээний ирмэгээс хол, хашлагатай талбайд ажиллуулна. Эргэлдэж буй дугуйнд хуруу, үс, утас ойртуулахгүй.",
    steps: ["Даалгавар, программаа сонгож командын параметрийг тохируулна", "Программыг ажиллуулж замын мөр, эцсийн алдааг ажиглана", "Дөрвөлжин: N = 4, 90°-аар — эхэлсэн цэгтээ ≤ 3 см алдаатай буцаж ирнэ", "Туг: эргэх өнцөг, замыг тооцоолж (Δx = 60, Δy = 32 см) туганд хүрнэ", "Слалом: зүүн/баруун дугуйн хурд, хугацаагаар 3 конусыг тойрно", "Дугуйн хурдны зөрүүг өөрчилж, «Алдааны шинжилгээ» хийж графикийг тайлбарлана"],
    params: [
      { k: "task", n: "Даалгавар", opts: Object.entries(TASK).map(([k, v]) => [k, v.n]), v: "sq" },
      { k: "prog", n: "Программ", opts: [["sq", "давт N {урагш D; эргэ A}"], ["tf", "эргэ A → урагш D"], ["arc", "эргэ A → N нум (v₁, v₂, T)"], ["ln", "урагш D (шулуун)"]], v: "sq" },
      { k: "D", n: "Урагшлах зам D", u: "см", min: 5, max: 100, step: 1, v: 35 }, { k: "A", n: "Эргэх өнцөг A (зүүн +)", u: "°", min: -180, max: 180, step: 1, v: 90 }, { k: "N", n: "Давталтын тоо N", min: 1, max: 8, step: 1, v: 4 },
      { k: "v1", n: "Дугуйн хурд v₁", u: "см/с", min: 0, max: 25, step: 0.5, v: 17.5 }, { k: "v2", n: "Дугуйн хурд v₂", u: "см/с", min: 0, max: 25, step: 0.5, v: 6 }, { k: "Tm", n: "Нумын хугацаа T", u: "с", min: 0.5, max: 8, step: 0.1, v: 3.7 },
      { k: "slip", n: "Баруун дугуйн хурдны зөрүү", u: "%", min: -10, max: 10, step: 0.5, v: 0 }, { k: "rnd", n: "Санамсаргүй гулсалт (≈ 1 %)", bool: true, v: true }, TS()],
    actions: [{ k: "run", n: "Программ ажиллуулах", pri: true }, { k: "sweep", n: "Алдааны шинжилгээ", icon: "timer" }],
    chart: { x: "Баруун дугуйн хурдны зөрүү, %", y: "Эцсийн алдаа, см", type: "both", series: [{ n: "Туршилт", c: "#e11d48" }, { n: "Загвар", c: "#2563eb" }] },
    cols: ["Программ", "Зөрүү, %", "Зам, см", "Алдаа, см", "t, с", "Дүн"],
    view: { pos: [-0.4, 10.2, 13.6], target: [-0.6, 0, 0.2] },
    reset() { runs = []; last = null; X.plotClear(); home(); X.step(0); },
    onParam(k) { if (k === "ts") return;
      if (k === "task") { const d = TASK[X.p.task].def; for (const q in d) X.setParam(q, d[q]); runs = []; last = null; X.plotClear(); X.result(null); }
      if (k === "prog") { last = null; }
      home(); },
    onAction(k) { if (k === "sweep") return sweep();
      if (run) { run = false; X.act("run", { n: "Программ ажиллуулах", icon: "play", on: false }); return; }
      home(); last = null; run = true; X.result(null); X.act("run", { n: "Зогсоох", icon: "stop", on: true }); draw(true); },
    tick(dt) {
      if (run) { acc += dt * X.p.ts; const tk = TASK[X.p.task]; let n = Math.min(600, Math.floor(acc / H)); acc -= n * H;
        while (n-- > 0 && !S.done && !S.hit) { step(S, prog, X.p.slip, X.p.rnd, tk); const q = trail[trail.length - 1]; if (Math.hypot(S.x - q[0], S.y - q[1]) > 1) { A.seg(q[0], q[1], S.x, S.y); trail.push([S.x, S.y]); if (trail.length > 700) trail.shift(); } }
        show(); draw(); if (S.done || S.hit) finish(); }
      A.flush();
    },
    read: () => [["Байрлал x; y", `${S.x.toFixed(1)}; ${S.y.toFixed(1)}`, "см"], ["Чиглэл θ", (((S.th / D2R) % 360 + 540) % 360 - 180).toFixed(1), "°"], ["Дугуй зүүн / баруун", `${(S.gl || 0).toFixed(1)} / ${(S.gr || 0).toFixed(1)}`, "см/с"], ["Туулсан зам", S.odo.toFixed(1), "см"], ["Хугацаа", S.t.toFixed(1), "с"], ["Зорилт хүртэл", Math.hypot(S.x - TASK[X.p.task].tgt[0], S.y - TASK[X.p.task].tgt[1]).toFixed(1), "см"]],
    busy: () => run,
    snap: () => ({ S: { ...S, pass: S.pass.slice() }, run, trail: trail.filter((_, i) => i % 3 === 0 || i === trail.length - 1), runs }),
    load(s) { if (!s || !s.S) return; prog = compile(); S = s.S; S.pass = S.pass || []; trail = s.trail || [[S.x, S.y]]; runs = s.runs || []; run = !!s.run; paint(); show(); draw(true); X.act("run", run ? { n: "Зогсоох", icon: "stop", on: true } : { n: "Программ ажиллуулах", icon: "play", on: false }); },
  };
};

/* ======================= robot.line — Шугам дагагч ======================= */
ROBOT.line = (X, K) => {
  const A = K.arena(110, 60, -2.3, 0, { grid: false, bg: "#f6f5f0", name: "Шугамын дэвсгэр (хар шугам 18 мм)" }), R = K.robot({ wired: true }); X.add(R.g); X.tag(R.g, "Шугам дагагч робот");
  const M = X.monitor({ w: 3.0, h: 2.1 }); X.add(M.g, 5.75, 0, -1.5, -0.5); X.tag(M.g, "Мэдрэгч, удирдлагын дэлгэц");
  const B = 13.2, RW = 3.3, H = 1 / 400, SX = 8.5, TM = 0.07, VMAX = 60;
  const TRK = {
    oval: { n: "Зууван", f() { const p = []; p.push([55, 11], [77, 11]); for (let a = -85; a <= 85; a += 5) p.push([77 + 19 * Math.cos(a * D2R), 30 + 19 * Math.sin(a * D2R)]); p.push([77, 49], [33, 49]); for (let a = 95; a <= 265; a += 5) p.push([33 + 19 * Math.cos(a * D2R), 30 + 19 * Math.sin(a * D2R)]); p.push([33, 11]); return p; } },
    s: { n: "S муруй", f() { const p = []; for (let i = 0; i < 180; i++) { const t = -Math.PI / 2 + i / 180 * TAU; p.push([55 + 44 * Math.cos(t), 30 + 15 * Math.sin(t) + 6 * Math.sin(3 * t)]); } return p; } },
    sharp: { n: "Огцом эргэлттэй", f: () => [[30, 10], [95, 10], [95, 50], [68, 50], [68, 30], [42, 30], [42, 50], [15, 50], [15, 10]] } };
  const CN = { bang: "Хоёр байрлалт", p: "P", pd: "PD" };
  let lum = null, poly = [], S = null, run = false, acc = 0, ck = 0, pk = 0, laps = new Set(), nrow = 0, msg = "";
  const tk = every(8);
  function build() { poly = resample(TRK[X.p.trk].f(), 0.5);
    A.clear((c, P) => { c.strokeStyle = "#0a0a0a"; c.lineWidth = 18; c.lineJoin = X.p.trk === "sharp" ? "miter" : "round"; c.lineCap = "butt"; c.beginPath(); poly.forEach(([x, y], i) => { const [px, py] = P(x, y); if (i) c.lineTo(px, py); else c.moveTo(px, py); }); c.closePath(); c.stroke(); });
    const d = A.ctx.getImageData(0, 0, A.W, A.H).data; lum = new Uint8Array(A.W * A.H); for (let i = 0; i < lum.length; i++) lum[i] = d[i * 4 + 1];
    const c = A.ctx, p0 = poly[0]; c.fillStyle = "#16a34a"; c.beginPath(); c.moveTo(p0[0] * 10, A.H - p0[1] * 10 + 40); c.lineTo(p0[0] * 10 + 34, A.H - p0[1] * 10 + 58); c.lineTo(p0[0] * 10, A.H - p0[1] * 10 + 76); c.fill(); c.font = "800 24px Manrope, sans-serif"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("ГАРАА", p0[0] * 10 + 44, A.H - p0[1] * 10 + 59 > A.H - 14 ? A.H - 14 : A.H - p0[1] * 10 + 59); }
  const sample = (ax, ay) => { const px = Math.round(ax * 10), py = Math.round(A.H - ay * 10); if (px < 3 || py < 3 || px >= A.W - 3 || py >= A.H - 3) return 40; return (lum[py * A.W + px] * 2 + lum[py * A.W + px - 3] + lum[py * A.W + px + 3] + lum[(py - 3) * A.W + px] + lum[(py + 3) * A.W + px]) / 6; };
  function nearest(bx, by, full) { const N = poly.length; let bi = S.pi, bd = 1e9; const a = full ? 0 : -30, b = full ? N : 70;
    for (let k = a; k < b; k++) { const i = ((S.pi + k) % N + N) % N, d = (poly[i][0] - bx) ** 2 + (poly[i][1] - by) ** 2; if (d < bd) { bd = d; bi = i; } }
    let dl = bi - S.pi; if (dl > N / 2) dl -= N; if (dl < -N / 2) dl += N; if (!full) S.prog += dl; S.pi = bi;
    const q = poly[(bi + 1) % N], p = poly[bi]; return ((q[0] - p[0]) * (by - p[1]) - (q[1] - p[1]) * (bx - p[0])) / 0.5; }
  function home() { const p0 = poly[0], p1 = poly[6], th = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
    S = { x: p0[0] - SX * Math.cos(th) * 0.6, y: p0[1] - SX * Math.sin(th) * 0.6, th, wl: 0, wr: 0, aL: 0, aR: 0, t: 0, pi: 0, prog: 0, e: 0, le: 1, d: 0, u: 0, r: [0, 0, 0], dev: 0, maxDev: 0, sq: 0, n: 0, lostT: 0, lx: p0[0], ly: p0[1] };
    nearest(S.x + SX * Math.cos(th), S.y + SX * Math.sin(th), true); S.prog = 0; run = false; acc = 0; msg = ""; show(); draw(); X.act("run", { n: "Эхлүүлэх", icon: "play", on: false }); }
  const show = () => { A.place(R.g, S.x, S.y, S.th); R.spin(S.aL, S.aR); const n = X.p.ns; R.sens.forEach((q, i) => (q.m.emissiveIntensity = (n === 3 ? S.r[i] : i === 1 ? 0 : S.r[i ? 1 : 0]) > 0.5 ? 2.2 : 0)); };
  function control() { const n = X.p.ns, lat = n === 3 ? [-1.3, 0, 1.3] : [-1.0, 1.0], c = Math.cos(S.th), sn = Math.sin(S.th), bx = S.x + SX * c, by = S.y + SX * sn; let sum = 0, mom = 0;
    for (let i = 0; i < n; i++) { const r = clamp(1 - sample(bx + lat[i] * sn, by - lat[i] * c) / 225 + X.noise(0.015), 0, 1); S.r[i] = r; sum += r; mom += lat[i] * r; }
    let e; if (n === 3) e = sum > 0.25 ? mom / sum : Math.sign(S.le) * 2.2; else e = sum > 0.1 ? (S.r[1] - S.r[0]) * 1.6 : Math.sign(S.le) * 2.2;
    if (Math.abs(e) > 0.25) S.le = e; S.d += ((e - S.e) / 0.01 - S.d) * 0.25; S.e = e;
    const v0 = X.p.v0, ct = X.p.ctl; S.u = ct === "bang" ? (Math.abs(e) < 0.3 ? 0 : Math.sign(e) * 0.75 * v0) : ct === "p" ? X.p.kp * e : X.p.kp * e + X.p.kd * S.d;
    S.cl = clamp(v0 + S.u, -VMAX, VMAX); S.cr = clamp(v0 - S.u, -VMAX, VMAX);
    S.dev = nearest(bx, by); const ad = Math.abs(S.dev); if (ad > S.maxDev) S.maxDev = ad; S.sq += S.dev * S.dev; S.n++;
    S.lostT = ad > 6 ? S.lostT + 0.01 : 0; }
  function step() { if (ck-- <= 0) { ck = 3; control(); }
    const k = H / TM; S.wl += (S.cl - S.wl) * k; S.wr += (S.cr - S.wr) * k; const v = (S.wl + S.wr) / 2, w = (S.wr - S.wl) / B, tm = S.th + w * H / 2;
    S.x += v * Math.cos(tm) * H; S.y += v * Math.sin(tm) * H; S.th += w * H; S.aL += S.wl * H / RW; S.aR += S.wr * H / RW; S.t += H; }
  function finish(ok) { run = false; X.act("run", { n: "Эхлүүлэх", icon: "play", on: false }); const rms = Math.sqrt(S.sq / Math.max(1, S.n));
    X.row([TRK[X.p.trk].n, `${CN[X.p.ctl]} · ${X.p.ns} мэдрэгч`, X.p.ctl === "bang" ? "—" : X.p.kp, X.p.ctl === "pd" ? X.p.kd : "—", X.p.v0, ok ? +S.t.toFixed(2) : "—", +S.maxDev.toFixed(1), +rms.toFixed(2), ok ? "тойрог дууссан" : "шугамаас гарсан"]);
    nrow++; X.step(0); if (ok) { laps.add(X.p.ctl); if (X.p.ctl === "bang") X.step(1); if (X.p.ctl === "p") X.step(2); if (X.p.ctl === "pd") X.step(3); } if (nrow >= 4) X.step(4);
    msg = ok ? `ТОЙРОГ: ${S.t.toFixed(2)} с` : "ШУГАМААС ГАРЛАА";
    X.result(ok ? `Тойргийн хугацаа <b>${S.t.toFixed(2)} с</b>, хамгийн их хазайлт ${S.maxDev.toFixed(1)} см, дундаж квадрат хазайлт ${rms.toFixed(2)} см. ${X.p.ctl === "bang" ? "Хоёр байрлалт удирдлага шугамын хоёр талд тасралтгүй савлана — P, PD-тэй харьцуул." : S.maxDev > 2.5 ? "Хазайлт их байна — K<sub>p</sub>-г тааруулж, K<sub>d</sub> нэмж савлалтыг намдаана." : "Тогтвортой явлаа — суурь хурдыг нэмж хамгийн хурдан тогтвортой тойргийг ол."}` : `Робот <b>шугамаас гарлаа</b> (t = ${S.t.toFixed(1)} с). Суурь хурдыг багасгах, K<sub>p</sub>-г тааруулах эсвэл K<sub>d</sub> нэмж огцом эргэлтэд хурдан хариу үзүүлдэг болгоно.`); draw(); }
  function draw() { K.mon(M, (c, W, Hh) => { const n = X.p.ns;
    txt(c, "ШУГАМЫН МЭДРЭГЧ (0–1023)", 30, 42, 30, "#fdba74", "left", 800);
    for (let i = 0; i < n; i++) { const x = 60 + i * (n === 3 ? 320 : 480), v = Math.round(S.r[i] * 1023); c.fillStyle = "#1e293b"; c.fillRect(x, 80, 240, 190); c.fillStyle = S.r[i] > 0.5 ? "#ef4444" : "#64748b"; c.fillRect(x, 270 - 190 * S.r[i], 240, 190 * S.r[i]); mono(c, String(v), x + 120, 300, 34, "#e2e8f0", "center"); txt(c, n === 3 ? ["Зүүн", "Дунд", "Баруун"][i] : ["Зүүн", "Баруун"][i], x + 120, 106, 24, "#cbd5e1", "center"); }
    mono(c, `алдаа e = ${S.e >= 0 ? "+" : ""}${S.e.toFixed(2)} см`, 30, 366, 32); mono(c, `залуур u = ${S.u >= 0 ? "+" : ""}${S.u.toFixed(1)} см/с`, 30, 414, 32);
    c.fillStyle = "#1e293b"; c.fillRect(30, 450, W - 60, 34); c.fillStyle = "#38bdf8"; const uw = clamp(S.u / 40, -1, 1) * (W - 60) / 2; c.fillRect(W / 2 + Math.min(0, uw), 450, Math.abs(uw), 34); c.fillStyle = "#f8fafc"; c.fillRect(W / 2 - 2, 444, 4, 46);
    mono(c, `v зүүн ${S.wl.toFixed(1)}   v баруун ${S.wr.toFixed(1)} см/с`, 30, 530, 30, "#a7f3d0");
    mono(c, `t = ${S.t.toFixed(1)} с   зам ${Math.max(0, S.prog * 0.5).toFixed(0)} / ${(poly.length * 0.5).toFixed(0)} см`, 30, 580, 30, "#a7f3d0");
    txt(c, msg || `${CN[X.p.ctl]} удирдлага${run ? " — явж байна" : ""}`, 30, Hh - 50, 34, msg ? (msg[0] === "Т" ? "#4ade80" : "#fca5a5") : "#e2e8f0", "left", 800); }); }
  return {
    title: "Шугам дагагч роботын удирдлагыг тохируулах",
    goal: "Ойлтын мэдрэгчээр хар шугамыг илрүүлж, хоёр байрлалт, P, PD удирдлагаар роботыг шугам дагуулан явуулах; K<sub>p</sub>, K<sub>d</sub>, суурь хурдыг тааруулж хамгийн хурдан тогтвортой тойргийг олох.",
    kit: ["Хоёр дугуйт робот, 2–3 ойлтын (хэт улаан) мэдрэгч", "Хар шугамтай дэвсгэр 110 × 60 см (шугамын өргөн 18 мм)", "Гурван төрлийн зам: зууван, S муруй, огцом эргэлттэй", "Мэдрэгч, удирдлагын дэлгэц", "Секунд хэмжигч (автомат)"],
    theory: "<p><b>Мэдрэгч:</b> цагаан гадаргуу хэт улаан гэрлийг ойлгож, хар шугам шингээнэ → аналог утга 0–1023.</p><p><b>Алдаа</b> (3 мэдрэгч): e = Σx<sub>i</sub>·r<sub>i</sub> / Σr<sub>i</sub> — шугамын төвийн хазайлт (см).</p><p><b>Хоёр байрлалт:</b> u = ±u<sub>max</sub>. <b>P:</b> u = K<sub>p</sub>·e. <b>PD:</b> u = K<sub>p</sub>·e + K<sub>d</sub>·de/dt.</p><p><b>Дугуй:</b> v<sub>з</sub> = v<sub>0</sub> + u, v<sub>б</sub> = v<sub>0</sub> − u; ω = (v<sub>б</sub> − v<sub>з</sub>)/b.</p><p>K<sub>p</sub> бага — эргэлтэд хоцорно; их — савлана (мотор τ ≈ 70 мс хоцрогдолтой). K<sub>d</sub> нь алдааны өөрчлөлтийн хурдад хариулж савлалтыг намдаана.</p>",
    safety: "Мэдрэгчийг гадаргуугаас 3–8 мм өндөрт тогтооно. Нарны шууд гэрэл хэт улаан мэдрэгчийг сатааруулдаг — сүүдэртэй газар тохируулна.",
    steps: ["Зам, мэдрэгчийн тоог сонгож «Эхлүүлэх» дарж нэг тойрог явуулна", "Хоёр байрлалт удирдлагаар тойрог хийж савлалтыг ажиглана", "P удирдлага: K<sub>p</sub>-г тааруулж тойргийг дуусгана", "PD удирдлага: K<sub>d</sub> нэмж хазайлтыг багасгана", "Суурь хурдыг нэмж хамгийн хурдан тогтвортой тойргийг олж хүснэгтээр харьцуулна"],
    params: [
      { k: "trk", n: "Зам", opts: Object.entries(TRK).map(([k, v]) => [k, v.n]), v: "oval" }, { k: "ns", n: "Мэдрэгчийн тоо", opts: [[3, "3 мэдрэгч (төвийн тооцоо)"], [2, "2 мэдрэгч (ялгавар)"]], v: 3 },
      { k: "ctl", n: "Удирдлага", opts: [["p", "P — пропорциональ"], ["bang", "Хоёр байрлалт (bang-bang)"], ["pd", "PD — пропорциональ-дифференциал"]], v: "p" },
      { k: "kp", n: "Kp", u: "(см/с)/см", min: 1, max: 40, step: 0.5, v: 10 }, { k: "kd", n: "Kd (хэмжээсгүй)", min: 0, max: 2, step: 0.05, v: 0.3 }, { k: "v0", n: "Суурь хурд v₀", u: "см/с", min: 5, max: 50, step: 1, v: 22 }, TS()],
    actions: [{ k: "run", n: "Эхлүүлэх", pri: true }, { k: "kick", n: "Хажуу тийш түлхэх", icon: "shuffle" }],
    chart: { x: "t, с", y: "Хазайлт, см", series: [{ n: "Мэдрэгчийн алдаа e", c: "#e11d48" }, { n: "Бодит хазайлт", c: "#2563eb" }], lines: [{ y: 0, c: "#94a3b8" }] },
    cols: ["Зам", "Удирдлага", "Kp", "Kd", "v₀, см/с", "Тойрог, с", "Их хазайлт, см", "ДКХ, см", "Дүн"],
    view: { pos: [-0.4, 10.2, 13.6], target: [-0.6, 0, 0.2] },
    reset() { laps = new Set(); nrow = 0; build(); R.setSens(X.p.ns); home(); X.plotClear(); },
    onParam(k) { if (k === "trk") { build(); home(); X.plotClear(); } else if (k === "ns") { R.setSens(X.p.ns, X.p.ns === 3 ? 0.13 : 0.1); S.r = [0, 0, 0]; } if (!run) draw(); },
    onAction(k) {
      if (k === "kick") { if (!run) return X.note("Эхлээд роботыг явуулна уу", true); S.x += 1.8 * Math.sin(S.th); S.y -= 1.8 * Math.cos(S.th); S.th -= 0.14; return; }
      if (run) { run = false; X.act("run", { n: "Эхлүүлэх", icon: "play", on: false }); return; }
      build(); home(); X.plotClear(); X.result(null); run = true; pk = 0; ck = 0; S.cl = S.cr = 0; X.act("run", { n: "Зогсоох", icon: "stop", on: true }); },
    tick(dt) {
      if (run) { acc += dt * X.p.ts; let n = Math.min(900, Math.floor(acc / H)); acc -= n * H; const N = poly.length;
        while (n-- > 0) { step(); if (S.t >= pk) { pk += 0.05; X.plot(0, +S.t.toFixed(2), +S.e.toFixed(2)); X.plot(1, +S.t.toFixed(2), +S.dev.toFixed(2)); }
          if (Math.hypot(S.x - S.lx, S.y - S.ly) > 1) { A.seg(S.lx, S.ly, S.x, S.y, "rgba(37,99,235,.55)", 4); S.lx = S.x; S.ly = S.y; }
          if (S.prog >= N) { finish(true); break; } if (S.lostT > 0.5 || S.x < 2 || S.y < 2 || S.x > 108 || S.y > 58 || S.t > 120) { finish(false); break; } }
        show(); if (run && tk(dt)) draw(); }
      A.flush();
    },
    read: () => [["Мэдрэгч", (X.p.ns === 3 ? S.r : S.r.slice(0, 2)).map((v) => Math.round(v * 1023)).join(" · ")], ["Алдаа e", S.e.toFixed(2), "см"], ["Залуур u", S.u.toFixed(1), "см/с"], ["Хугацаа", S.t.toFixed(1), "с"], ["Их хазайлт", S.maxDev.toFixed(1), "см"], ["Тойргийн явц", clamp(S.prog / poly.length * 100, 0, 100).toFixed(0), "%"]],
    busy: () => run,
    snap: () => ({ S: { ...S, r: S.r.slice() }, run }),
    load(s) { if (!s || !s.S) return; build(); R.setSens(X.p.ns, X.p.ns === 3 ? 0.13 : 0.1); S = s.S; run = !!s.run; pk = S.t; show(); draw(); X.act("run", run ? { n: "Зогсоох", icon: "stop", on: true } : { n: "Эхлүүлэх", icon: "play", on: false }); },
  };
};

/* ======================= robot.sonar — Хэт авианы мэдрэгч, саад тойрох ======================= */
ROBOT.sonar = (X, K) => {
  const T = X.T, A = K.arena(110, 60, -2.3, 0, { wall: 1.2, wallC: "#e7d3ac", glass: true, name: "Хашлагатай талбай 110 × 60 см" }), R = K.robot({ wired: true }); X.add(R.g); R.setSens(0); X.tag(R.g, "Робот: серво дээрх хэт авианы мэдрэгчтэй");
  const M = X.monitor({ w: 3.0, h: 2.1 }); X.add(M.g, 5.75, 0, -1.5, -0.5); X.tag(M.g, "Цуурайн дохио / радарын дэлгэц");
  const B = 13.2, RW = 3.3, H = 1 / 200, PX = 9.3, EY = 2.4, RR = 9.3, TRUN = 60;
  const OB = [{ x: 38, y: 44, w: 16, h: 10, c: "#60a5fa" }, { x: 74, y: 13, w: 10, h: 16, c: "#f472b6" }, { x: 60, y: 33, r: 6, c: "#fbbf24" }, { x: 92, y: 44, r: 5, c: "#34d399" }, { x: 32, y: 11, w: 9, h: 9, c: "#a78bfa" }];
  const obsG = X.add(new T.Group());
  for (const o of OB) { const m = o.r ? X.cyl(o.r / 10, o.r / 10, 1.3, o.c, { r: 0.6 }) : X.box(o.w / 10, 1.2, o.h / 10, o.c, { r: 0.6 }); K.put(obsG, m, A.wx(o.x), A.y, A.wz(o.y)); X.tag(m, o.r ? "Саад: цилиндр — дугуй гадаргуу цуурайг сарниулна" : "Саад: хайрцаг"); }
  const cw = X.add(X.box(0.1, 1.2, 3.0, "#8b9bb0", { r: 0.6 })); X.tag(cw, "Зөөдөг хана — зайн жишиг");
  const cg = new T.ConeGeometry(1, 1, 20, 1, true); cg.translate(0, -0.5, 0); cg.rotateZ(Math.PI / 2);
  const cone = K.put(R.head, new T.Mesh(cg, K.basic("#38bdf8", 0.16)), 0.25, 0.125, 0); cone.renderOrder = 4;
  const rg = K.put(R.head, new T.Group(), 0.3, 0.125, 0); rg.rotation.y = Math.PI / 2; const rings = K.rings(rg, "#0ea5e9", 3, 0.13);
  const lbl = X.label("", R.head, { cls: "big" });
  const COLS = { cal: ["d бодит, см", "t цуурай, мкс", "d хэмжсэн, см", "Алдаа, см"], run: ["t, с", "d урд, см", "d зүүн, см", "d баруун, см", "Шийдвэр"] };
  let segs = [], circs = [], S = null, run = false, acc = 0, cal = { d: null, t: 0, dm: null }, pingT = 9, auto = null, pts = [], inst = null, sum = null;
  const tk = every(8), vs = () => (331.3 + 0.606 * X.p.T) * 1e-4;
  // Цацрагийн конус: урт = зай (см), хагас өнцөг 7.5° (tg 7.5° = 0.132)
  const setCone = (cm) => { const l = clamp(cm, 2, 80) / 10; cone.scale.set(l, l * 0.132, l * 0.132); };
  const beamLen = () => { const [ox, oy, a] = eye(), h = ray(ox, oy, Math.cos(a), Math.sin(a)); return h ? Math.min(h[0], 60) : 60; };
  function geom() { segs = [[0, 0, 110, 0], [110, 0, 110, 60], [110, 60, 0, 60], [0, 60, 0, 0]]; circs = [];
    if (X.p.part === "cal") { const cx = 26.7 + X.p.d, a = X.p.wa * D2R, dx = Math.sin(a) * 15, dy = Math.cos(a) * 15; segs.push([cx - dx, 30 - dy, cx + dx, 30 + dy]); }
    else for (const o of OB) { if (o.r) circs.push(o); else { const x0 = o.x - o.w / 2, x1 = o.x + o.w / 2, y0 = o.y - o.h / 2, y1 = o.y + o.h / 2; segs.push([x0, y0, x1, y0], [x1, y0, x1, y1], [x1, y1, x0, y1], [x0, y1, x0, y0]); } } }
  // Туяа: хамгийн ойрын огтлолцол → [зай, тусгалын cos, дугуй эсэх]
  function ray(ox, oy, dx, dy) { let bt = 1e9, bc = 0, cir = 0;
    for (const s of segs) { const ex = s[2] - s[0], ey = s[3] - s[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue; const t = ((s[0] - ox) * ey - (s[1] - oy) * ex) / den, u = ((s[0] - ox) * dy - (s[1] - oy) * dx) / den; if (t > 0.01 && u >= 0 && u <= 1 && t < bt) { bt = t; bc = Math.abs(den) / Math.hypot(ex, ey); cir = 0; } }
    for (const c of circs) { const qx = ox - c.x, qy = oy - c.y, b = qx * dx + qy * dy, disc = b * b - (qx * qx + qy * qy - c.r * c.r); if (disc <= 0) continue; const t = -b - Math.sqrt(disc); if (t > 0.01 && t < bt) { bt = t; bc = -(dx * (qx + t * dx) + dy * (qy + t * dy)) / c.r; cir = 1; } }
    return bt < 1e9 ? [bt, bc, cir] : null; }
  // Хэт авианы мэдрэгч: ±7.5°-ын цацраг (7 туяа); гадаргууд хэт ташуу тусвал цуурай буцахгүй
  function sonar(ox, oy, ang) { let best = Infinity; for (let k = -3; k <= 3; k++) { const a = ang + k * 2.5 * D2R, h = ray(ox, oy, Math.cos(a), Math.sin(a)); if (h && h[1] > (h[2] ? 0.8 : 0.906) && h[0] < best) best = h[0]; } return best; }
  function measure(d) { if (!isFinite(d) || d > 400 || Math.random() < 0.02) return { t: 38000, dm: null }; const t = Math.max(120, 2 * Math.max(d, 2) / vs() + X.noise(12)); return { t, dm: t * 0.0343 / 2 }; }
  function paint() { A.clear((c, P) => { if (X.p.part !== "cal") return; c.fillStyle = "#57534e"; c.font = "700 22px Manrope, sans-serif"; c.textAlign = "center"; for (let d = 0; d <= 80; d += 10) { const [x, y] = P(26.7 + d, 12); c.fillRect(x - 2, y - 26, 4, 26); c.fillText(String(d), x, y + 22); } const [x0, y0] = P(26.7, 12); c.fillRect(x0, y0 - 3, 800, 3); c.fillText("см", x0 + 840, y0 + 22); }); }
  function setup() { const calm = X.p.part === "cal"; geom(); paint(); obsG.visible = !calm; cw.visible = calm; run = false; auto = null; acc = 0; sum = null;
    inst.cols = COLS[X.p.part]; X.clearRows(); X.plotClear(); X.result(null); pts = [];
    X.chartCfg(calm ? { x: "Бодит зай, см", y: "Хэмжсэн зай, см", type: "scatter", fit: true, lines: [], series: [{ n: "Хэмжилт", c: "#2563eb" }] } : { x: "t, с", y: "Урдах зай, см", type: "line", fit: false, yr: [0, 120], lines: [{ y: X.p.thr, n: "босго", c: "#e11d48" }], series: [{ n: "d урд", c: "#2563eb" }] });
    S = { x: calm ? 15 : 14, y: 30, th: 0, sv: calm ? X.p.sa * D2R : 0, sd: 1, mode: "scan", mt: 0.6, rem: 0, dir: 1, bins: new Array(13).fill(200), bt: new Array(13).fill(-9), pt: 0, t: 0, odo: 0, col: 0, nav: 0, front: Infinity, aL: 0, aR: 0, wl: 0, wr: 0, lx: 14, ly: 30, pk: 0, rp: [] };
    X.act("run", { n: "Саад тойрох программ", icon: "play", on: false }); X.act("ping", { disabled: !calm }); X.act("auto", { disabled: !calm }); place(); if (!calm) setCone(60); show(); draw(); }
  function place() { if (X.p.part !== "cal") return; A.place(cw, 26.7 + X.p.d + 0.5, 30, -X.p.wa * D2R); S.sv = X.p.sa * D2R; geom(); setCone(beamLen()); }
  const eye = () => { const a = S.th + S.sv; return [S.x + PX * Math.cos(S.th) + EY * Math.cos(a), S.y + PX * Math.sin(S.th) + EY * Math.sin(a), a]; };
  const show = () => { A.place(R.g, S.x, S.y, S.th); R.spin(S.aL, S.aR); R.head.rotation.y = S.sv; };
  function ping() { const [ox, oy, a] = eye(), m = measure(sonar(ox, oy, a)); cal = { d: X.p.d, t: m.t, dm: m.dm }; pingT = 0;
    setCone(m.dm ?? 60);
    if (m.dm == null) X.row([X.p.d, "> 38 000", "цуурай алга", "—"]); else { X.row([X.p.d, +m.t.toFixed(0), +m.dm.toFixed(1), +(m.dm - X.p.d).toFixed(1)]); pts.push([X.p.d, +m.dm.toFixed(2)]); X.plot(0, X.p.d, +m.dm.toFixed(2)); }
    X.step(0); if (pts.length >= 6) { X.step(1); const f = X.linfit(pts); if (f) X.result(`Шулууны налалт k = <b>${f.a.toFixed(3)}</b>, шилжилт ${f.b.toFixed(2)} см (R² = ${f.r2.toFixed(4)}). Программ v = 343 м/с гэж тооцдог тул агаарын бодит дууны хурд ≈ 343/k = <b>${(343 / f.a).toFixed(0)} м/с</b> (${X.p.T} °C-д онолоор ${(331.3 + 0.606 * X.p.T).toFixed(0)} м/с). ${Math.abs(f.a - 1) > 0.015 ? "Температурын засвар оруулбал системт алдаа арилна." : "Мэдрэгч сайн тохирч байна."}`); }
    if (X.p.T !== 20 || X.p.wa > 0 || X.p.sa !== 0) X.step(2); draw(); }
  function collide(x, y) { if (x < RR || y < RR || x > 110 - RR || y > 60 - RR) return true;
    for (const o of OB) { if (o.r) { if (Math.hypot(x - o.x, y - o.y) < RR + o.r) return true; } else { const nx = clamp(x, o.x - o.w / 2, o.x + o.w / 2), ny = clamp(y, o.y - o.h / 2, o.y + o.h / 2); if (Math.hypot(x - nx, y - ny) < RR) return true; } } return false; }
  const side = (a, b) => { let s = 0, n = 0; for (let i = a; i <= b; i++) if (S.t - S.bt[i] < 1.5) { s += Math.min(S.bins[i], 150); n++; } return n ? s / n : 100; };
  function decide(why) { const l = side(9, 12), r = side(0, 3); S.dir = l >= r ? 1 : -1; S.nav++;
    X.row([+S.t.toFixed(1), isFinite(S.front) ? +S.front.toFixed(0) : "—", +l.toFixed(0), +r.toFixed(0), (why || "") + (S.dir > 0 ? `зүүн тийш ${X.p.ta}°` : `баруун тийш ${X.p.ta}°`)]); }
  function stepRun() { const p = X.p, s = S;
    s.sv += s.sd * 240 * D2R * H; if (s.sv > 60 * D2R) { s.sv = 60 * D2R; s.sd = -1; } else if (s.sv < -60 * D2R) { s.sv = -60 * D2R; s.sd = 1; }
    if ((s.pt -= H) <= 0) { s.pt = 0.04; const [ox, oy, a] = eye(), m = measure(sonar(ox, oy, a)), d = m.dm ?? 200, i = Math.round((s.sv / D2R + 60) / 10); s.bins[i] = d; s.bt[i] = s.t; s.rp.push(s.sv, d); if (s.rp.length > 100) s.rp.splice(0, 2);
      let f = Infinity; for (let j = 4; j <= 8; j++) if (s.t - s.bt[j] < 1.2 && s.bins[j] < f) f = s.bins[j]; s.front = f; }
    let cl = 0, cr = 0;
    if (s.mode === "fwd") { cl = cr = p.v; if (s.front < p.thr) { decide(); s.mode = "turn"; s.rem = p.ta * D2R; } }
    else if (s.mode === "scan") { if ((s.mt -= H) <= 0) s.mode = "fwd"; }
    else if (s.mode === "turn") { cl = -s.dir * 9.9; cr = s.dir * 9.9; if ((s.rem -= 1.5 * H) <= 0) { s.bt.fill(-9); s.front = Infinity; s.mode = "scan"; s.mt = 0.55; } }
    else { cl = cr = -10; if ((s.rem -= 10 * H) <= 0) { s.mode = "turn"; s.rem = p.ta * D2R; } }
    const k = H / 0.06; s.wl += (cl - s.wl) * k; s.wr += (cr - s.wr) * k; const v = (s.wl + s.wr) / 2, w = (s.wr - s.wl) / B, tm = s.th + w * H / 2, nx = s.x + v * Math.cos(tm) * H, ny = s.y + v * Math.sin(tm) * H;
    if (collide(nx + 1.5 * Math.cos(s.th), ny + 1.5 * Math.sin(s.th))) { if (s.mode !== "back") { s.col++; decide("МӨРГӨЛДӨВ → ухраад "); s.mode = "back"; s.rem = 6; } s.wl = s.wr = 0; }
    else { s.x = nx; s.y = ny; s.odo += Math.abs(v) * H; }
    s.th += w * H; s.aL += s.wl * H / RW; s.aR += s.wr * H / RW; s.t += H; }
  function finish() { run = false; X.act("run", { n: "Саад тойрох программ", icon: "play", on: false }); sum = { col: S.col, odo: S.odo, nav: S.nav }; X.step(3); if (!S.col) X.step(4);
    X.row([TRUN, "—", "—", "—", `НИЙТ: зам ${S.odo.toFixed(0)} см, тойролт ${S.nav}, мөргөлт ${S.col}`]);
    X.result(`${TRUN} секундэд робот <b>${S.odo.toFixed(0)} см</b> явж, ${S.nav} удаа чиглэлээ өөрчилж, <b>${S.col} удаа мөргөлдөв</b> (босго ${X.p.thr} см, эргэлт ${X.p.ta}°, хурд ${X.p.v} см/с). ${S.col ? "Мөргөлтийн шалтгаан: босго зай бага / хурд их (зогсох зай + сканы хоцрогдол), эсвэл нарийн цацраг хайрцгийн булан, ташуу ханыг «харахгүй» өнгөрсөн." : "Мөргөлтгүй — одоо босгыг багасгаж эсвэл хурдыг нэмж туулах замыг уртасгаж үз."}`); draw(); }
  function draw() { K.mon(M, (c, W, Hh) => {
    if (X.p.part === "cal") { txt(c, "HC-SR04 — цуурайн хугацаа", 30, 42, 32, "#fdba74", "left", 800);
      const t = cal.dm == null ? (cal.d == null ? 0 : 38000) : cal.t, tmax = 6000, x0 = 150, pw = W - 200, X1 = (u) => x0 + Math.min(u, tmax) / tmax * pw;
      txt(c, "TRIG", 30, 150, 26, "#94a3b8"); txt(c, "40 кГц", 30, 260, 26, "#94a3b8"); txt(c, "ECHO", 30, 370, 26, "#94a3b8");
      c.strokeStyle = "#facc15"; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, 170); c.lineTo(x0 + 6, 170); c.lineTo(x0 + 6, 125); c.lineTo(x0 + 14, 125); c.lineTo(x0 + 14, 170); c.lineTo(x0 + pw, 170); c.stroke();
      c.strokeStyle = "#38bdf8"; c.beginPath(); c.moveTo(x0, 260); for (let i = 0; i <= 32; i++) c.lineTo(x0 + 16 + i * 2.5, 260 + (i % 2 ? -26 : 26)); c.lineTo(x0 + 98, 260); if (cal.dm != null) { const xe = X1(t); c.lineTo(xe, 260); for (let i = 0; i <= 24; i++) c.lineTo(xe + i * 2.5, 260 + (i % 2 ? -11 : 11)); c.lineTo(xe + 62, 260); } c.lineTo(x0 + pw, 260); c.stroke();
      c.strokeStyle = "#4ade80"; c.beginPath(); c.moveTo(x0, 392); if (cal.d != null) { c.lineTo(x0 + 16, 392); c.lineTo(x0 + 16, 345); c.lineTo(X1(t), 345); c.lineTo(X1(t), 392); } c.lineTo(x0 + pw, 392); c.stroke();
      for (let u = 0; u <= tmax; u += 1000) { c.fillStyle = "#475569"; c.fillRect(X1(u), 410, 2, 12); txt(c, String(u), X1(u), 440, 20, "#94a3b8", "center"); } txt(c, "мкс", W - 30, 440, 20, "#94a3b8", "right");
      if (cal.d == null) txt(c, "«Зай хэмжих» товчийг дарна", 30, 530, 32, "#e2e8f0");
      else if (cal.dm == null) { mono(c, "t > 38 мс — цуурай буцаж ирсэнгүй", 30, 520, 32, "#fca5a5"); txt(c, "Гадаргуу хэт ташуу эсвэл хүрээнээс гадна", 30, 580, 27, "#cbd5e1"); }
      else { mono(c, `t = ${cal.t.toFixed(0)} мкс`, 30, 510, 38); mono(c, `d = v·t/2 = 343 м/с × ${(cal.t / 1e6).toExponential(2)} с / 2`, 30, 570, 28, "#a7f3d0"); mono(c, `  = ${cal.dm.toFixed(1)} см   (бодит ${cal.d} см)`, 30, 620, 34, "#fde68a"); } }
    else { txt(c, "РАДАР: серво −60°…+60°", 30, 40, 30, "#fdba74", "left", 800); const cx = W / 2, cy = Hh - 70, sc = (Hh - 170) / 120;
      c.strokeStyle = "#1e3a5f"; c.lineWidth = 2; for (const r of [30, 60, 90, 120]) { c.beginPath(); c.arc(cx, cy, r * sc, Math.PI * 7 / 6, Math.PI * 11 / 6); c.stroke(); txt(c, r + " см", cx + 6, cy - r * sc - 14, 18, "#64748b", "center"); }
      for (let a = -60; a <= 60; a += 30) { c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx - Math.sin(a * D2R) * 120 * sc, cy - Math.cos(a * D2R) * 120 * sc); c.stroke(); }
      c.strokeStyle = "#e11d48"; c.setLineDash([8, 8]); c.beginPath(); c.arc(cx, cy, X.p.thr * sc, Math.PI * 7 / 6, Math.PI * 11 / 6); c.stroke(); c.setLineDash([]);
      c.strokeStyle = "#4ade80"; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx - Math.sin(S.sv) * 120 * sc, cy - Math.cos(S.sv) * 120 * sc); c.stroke();
      for (let i = 0; i < S.rp.length; i += 2) { const d = Math.min(S.rp[i + 1], 120); c.fillStyle = S.rp[i + 1] < X.p.thr ? "#f87171" : `rgba(125,255,178,${0.25 + 0.75 * i / S.rp.length})`; c.beginPath(); c.arc(cx - Math.sin(S.rp[i]) * d * sc, cy - Math.cos(S.rp[i]) * d * sc, 7, 0, TAU); c.fill(); }
      c.fillStyle = "#f59e0b"; c.fillRect(cx - 22, cy - 6, 44, 30);
      mono(c, `t ${S.t.toFixed(1)} с  зам ${S.odo.toFixed(0)} см  мөргөлт ${S.col}`, 30, Hh - 22, 26, "#e2e8f0");
      txt(c, { fwd: "УРАГШ", scan: "СКАН", turn: "ЭРГЭЖ БАЙНА", back: "УХАРЧ БАЙНА" }[S.mode], W - 30, 40, 28, S.mode === "fwd" ? "#4ade80" : "#fde68a", "right", 800); } }); }
  inst = {
    title: "Хэт авиагаар зай хэмжиж, саад тойрох",
    goal: "Хэт авианы мэдрэгчийн цуурайн хугацаанаас зайг d = v·t/2 томьёогоор тооцож шалгах (1-р хэсэг); босго зай, эргэх өнцгөөр саад тойрох программыг тохируулж мөргөлтгүй явуулах (2-р хэсэг).",
    kit: ["Робот: серво дээр суурилуулсан HC-SR04 мэдрэгч", "Хашлагатай талбай 110 × 60 см, хайрцаг ба цилиндр саадууд", "Зөөдөг хана (хуванцар самбар), см-ийн хуваарь", "Цуурайн дохио / радарын дэлгэц", "Агаарын термометр"],
    theory: "<p><b>Зай:</b> d = v·t/2 — дуу саад хүрээд буцах тул 2-т хуваана. t = 1000 мкс → d ≈ 17.2 см.</p><p><b>Дууны хурд:</b> v ≈ 331.3 + 0.606·T (м/с); 20 °C-д 343 м/с. Программ 343 гэж тооцвол хүйтэнд зайг илүү, халуунд дутуу заана.</p><p><b>Цацраг:</b> ≈ ±7.5° конус; гадаргууд 25°-аас ташуу тусвал цуурай хажуу тийш ойж буцаж ирэхгүй. Хэмжих муж 2–400 см, хариу хүлээх дээд хугацаа 38 мс.</p><p><b>Саад тойрох:</b> ХЭРЭВ d<sub>урд</sub> &lt; босго БОЛ зогсоод зүүн/баруун талын зайг харьцуулж, чөлөөтэй тал руу эргэнэ.</p>",
    safety: "Хэт авиа (40 кГц) хүнд сонсогдохгүй, аюулгүй. Зөөлөн даавуу, хөөсөнцөр дууг шингээж, налуу гадаргуу ойлгон зайлуулдаг тул робот ийм саадыг «харахгүй» байж болохыг анхаар.",
    steps: ["1-р хэсэг: ханыг тодорхой зайд тавьж «Зай хэмжих» дарна", "5-аас дээш зайд хэмжиж (эсвэл «Автомат шалгалт») хэмжсэн–бодит зайн графикийг байгуулна", "Агаарын температур, ханын хазайлт, сервоны өнцгийг өөрчилж нөлөөг ажиглана", "2-р хэсэг: саад тойрох программыг 60 с ажиллуулна", "Босго зай, эргэх өнцөг, хурдыг тааруулж мөргөлтгүй явуулна"],
    params: [
      { k: "part", n: "Хэсэг", opts: [["cal", "1. Зай хэмжих, шалгах"], ["run", "2. Саад тойрох"]], v: "cal" },
      { k: "d", n: "Хана хүртэлх бодит зай", u: "см", min: 2, max: 80, step: 1, v: 30 }, { k: "wa", n: "Ханын хазайлт", u: "°", min: 0, max: 45, step: 1, v: 0 }, { k: "sa", n: "Сервоны өнцөг", u: "°", min: -60, max: 60, step: 5, v: 0 },
      { k: "T", n: "Агаарын температур", u: "°C", min: -20, max: 40, step: 1, v: 20 },
      { k: "thr", n: "Босго зай", u: "см", min: 5, max: 50, step: 1, v: 20 }, { k: "ta", n: "Эргэх өнцөг", u: "°", min: 30, max: 180, step: 15, v: 90 }, { k: "v", n: "Явах хурд", u: "см/с", min: 5, max: 30, step: 1, v: 15 }, TS()],
    actions: [{ k: "ping", n: "Зай хэмжих", pri: true, icon: "zap" }, { k: "auto", n: "Автомат шалгалт", icon: "timer" }, { k: "run", n: "Саад тойрох программ", icon: "play" }],
    chart: { x: "Бодит зай, см", y: "Хэмжсэн зай, см", type: "scatter", fit: true, series: [{ n: "Хэмжилт" }] }, cols: COLS.cal,
    view: { pos: [-0.4, 10.2, 13.6], target: [-0.6, 0, 0.2] },
    reset() { setup(); },
    onParam(k) { if (k === "part") return setup(); if (k === "thr" && X.p.part === "run") X.chartCfg({ lines: [{ y: X.p.thr, n: "босго", c: "#e11d48" }] });
      if (X.p.part === "cal" && (k === "d" || k === "wa" || k === "sa")) { place(); show(); } },
    onAction(k) {
      if (k === "ping") { if (X.p.part === "cal") ping(); }
      else if (k === "auto") { if (X.p.part === "cal" && !auto) { auto = { i: 1, t: 0 }; X.setParam("wa", 0); X.setParam("sa", 0); } }
      else { if (X.p.part !== "run") { X.setParam("part", "run"); setup(); }
        if (run) { run = false; X.act("run", { n: "Саад тойрох программ", icon: "play", on: false }); return; }
        setup(); run = true; X.act("run", { n: "Зогсоох", icon: "stop", on: true }); } },
    tick(dt) {
      if (auto && (auto.t += dt) > 0.22) { auto.t = 0; X.setParam("d", auto.i * 5); place(); show(); ping(); if (++auto.i > 16) auto = null; }
      pingT += dt; rings.set(pingT < 0.5 ? 1 : 0);
      if (run) { acc += dt * X.p.ts; let n = Math.min(500, Math.floor(acc / H)); acc -= n * H;
        while (n-- > 0 && S.t < TRUN) { stepRun(); if (S.t >= S.pk) { S.pk += 0.1; X.plot(0, +S.t.toFixed(1), Math.min(S.front, 120)); } if (Math.hypot(S.x - S.lx, S.y - S.ly) > 1) { A.seg(S.lx, S.ly, S.x, S.y, "rgba(37,99,235,.6)", 5); S.lx = S.x; S.ly = S.y; } }
        setCone(Math.min(S.bins[Math.round((S.sv / D2R + 60) / 10)], 60)); show(); if (S.t >= TRUN) finish(); else if (tk(dt)) draw(); }
      if (tk.l !== (tk.l = X.p.part === "cal" ? (cal.dm == null ? "—" : `d = ${cal.dm.toFixed(1)} см`) : isFinite(S.front) ? `${S.front.toFixed(0)} см` : "…")) lbl.set(tk.l);
      A.flush();
    },
    read: () => X.p.part === "cal" ? [["Бодит зай", X.p.d, "см"], ["Цуурайн хугацаа", cal.dm == null ? "—" : cal.t.toFixed(0), "мкс"], ["Хэмжсэн зай", cal.dm == null ? "—" : cal.dm.toFixed(1), "см"], ["Алдаа", cal.dm == null ? "—" : (cal.dm - cal.d).toFixed(1), "см"], ["Дууны хурд", (331.3 + 0.606 * X.p.T).toFixed(1), "м/с"]]
      : [["Урдах зай", isFinite(S.front) ? S.front.toFixed(0) : "—", "см"], ["Төлөв", { fwd: "урагш", scan: "скан", turn: "эргэж байна", back: "ухарч байна" }[S.mode]], ["Туулсан зам", S.odo.toFixed(0), "см"], ["Мөргөлт", S.col], ["Тойролт", S.nav], ["Хугацаа", S.t.toFixed(1), "с"]],
    busy: () => run || !!auto,
    snap: () => ({ S: { ...S, bins: S.bins.slice(), bt: S.bt.slice(), rp: [] }, run, cal, pts }),
    load(s) { if (!s || !s.S) return; const calm = X.p.part === "cal"; inst.cols = COLS[X.p.part]; geom(); obsG.visible = !calm; cw.visible = calm; S = s.S; S.rp = []; run = !!s.run; cal = s.cal || cal; pts = s.pts || []; if (calm) A.place(cw, 26.7 + X.p.d + 0.5, 30, -X.p.wa * D2R); show(); setCone(calm ? beamLen() : 60); draw(); X.act("run", run ? { n: "Зогсоох", icon: "stop", on: true } : { n: "Саад тойрох программ", icon: "play", on: false }); },
  };
  return inst;
};

/* ======================= robot.home — Ухаалаг гэр ======================= */
ROBOT.home = (X, K) => {
  const T = X.T, FY = 0.12, HW = 2.4, ZB = -2.3, C = 9e5, UA0 = 60, PMAX = 3000;
  // Өдрийн дундаж дулааны орлого (Вт): нар 600·(11/24)·(2/π) ≈ 175 + хүн 100·(14.5/24) ≈ 60
  const QAVG = 600 * (11 / 24) * (2 / Math.PI) + 100 * (1440 - 570) / 1440;
  const hs = X.add(new T.Group(), 0, 0, 0.2);
  const P = (o, x, y, z) => K.put(hs, o, x, y, z);
  X.tag(P(X.box(9.8, FY, 5.0, "#c8a877", { r: 0.8 }), -1.7, 0, 0), "Гэрийн загварын шал");
  P(X.box(3.4, 0.012, 2.2, "#7c9a92", { r: 0.95 }), -3.2, FY, 0.5); P(X.box(2.4, 0.012, 1.8, "#b08968", { r: 0.95 }), 1.4, FY, 0.9);
  const wc = "#f3ece0", wb = (xa, xb, ya, yb) => P(X.box(xb - xa, yb - ya, 0.14, wc, { r: 0.85 }), (xa + xb) / 2, FY + ya, ZB);
  wb(-6.4, -5.9, 0, HW); wb(-5.0, -3.9, 0, HW); wb(-2.1, 0.9, 0, HW); wb(2.3, 3.0, 0, HW); wb(-5.9, -5.0, 1.9, HW); for (const [a, b] of [[-3.9, -2.1], [0.9, 2.3]]) { wb(a, b, 0, 0.9); wb(a, b, 1.9, HW); }
  for (const x of [-6.4, 3.0]) P(X.box(0.14, HW, 4.74, wc, { r: 0.85 }), x, FY, 0);
  P(X.box(9.54, 0.3, 0.14, wc, { r: 0.85 }), -1.7, FY, 2.3); X.tag(P(X.box(0.14, HW, 3.1, wc, { r: 0.85 }), -0.4, FY, ZB + 1.55), "Тасалгааны хана");
  const cDay = X.col("#9ed0ff"), cNight = X.col("#0b1530"), gm = [0, 1].map(() => K.own("#dbeafe", { e: "#9ed0ff", ei: 0.9, r: 0.1 }));
  [[-3.0, 1.8], [1.6, 1.4]].forEach(([x, w], i) => X.tag(P(new T.Mesh(new T.BoxGeometry(w, 1.0, 0.03), gm[i]), x, FY + 1.4, ZB), "Цонх"));
  const blinds = [[-3.0, 1.8], [1.6, 1.4]].map(([x, w]) => { const b = X.box(w, 1.0, 0.04, "#fef3c7", { r: 0.9 }); b.geometry.translate(0, -1.0, 0); P(b, x, FY + 1.92, ZB + 0.1); X.tag(b, "Хөшиг (моторт)"); return b; });
  const door = P(new T.Group(), -5.9, FY, ZB); { const d = X.box(0.9, 1.88, 0.07, "#92400e", { r: 0.6 }); d.geometry.translate(0.45, 0, 0); door.add(d); K.put(door, X.sphere(0.05, "#facc15", { m: 0.8, seg: 10 }), 0.78, 0.95, 0.07); } X.tag(door, "Гадна хаалга (соронзон контакттай)");
  P(X.box(0.16, 0.07, 0.05, "#f8fafc"), -5.2, FY + 1.93, ZB + 0.09);
  const mkLamp = (x, z, h, r) => { const g = P(new T.Group(), x, FY, z), m = K.own("#fde68a", { e: "#ffd27a", r: 0.4 }); g.add(X.cyl(0.18, 0.2, 0.04, "#374151")); g.add(X.cyl(0.02, 0.02, h, "#9ca3af", { m: 0.7, seg: 8 })); const sh = new T.Mesh(new T.CylinderGeometry(0.16, 0.28, 0.32, 20), m); sh.position.y = h + 0.1; g.add(sh);
    const gl = new T.Mesh(new T.CircleGeometry(r, 28), K.basic("#ffd27a", 0, true)); gl.rotation.x = -Math.PI / 2; gl.position.y = 0.03; gl.visible = false; g.add(gl); X.tag(g, "Гэрэлтүүлэг (LED чийдэн)"); return { m, gl }; };
  const lampL = mkLamp(-1.0, -1.7, 1.5, 1.9), lampB = mkLamp(2.6, -1.8, 0.75, 1.4);
  const htm = [0, 1].map(() => K.own("#f8fafc", { e: "#ff4d2e", r: 0.5 }));
  [[-3.0, 1.6], [1.6, 1.2]].forEach(([x, w], i) => { const g = P(new T.Group(), x, FY + 0.12, ZB + 0.16); g.add(new T.Mesh(new T.BoxGeometry(w, 0.55, 0.1).translate(0, 0.275, 0), htm[i])); for (let k = 0; k < w / 0.2 - 0.5; k++) K.put(g, X.box(0.03, 0.5, 0.13, "#e5e7eb"), -w / 2 + 0.1 + k * 0.2, 0.025, 0); X.tag(g, "Цахилгаан халаагуур"); });
  const fan = P(new T.Group(), -1.25, FY + 1.85, ZB + 0.1); fan.add(K.cylZ(0.3, 0.08, "#e5e7eb", { seg: 24 })); const blades = K.put(fan, new T.Group(), 0, 0, 0.06); for (let i = 0; i < 4; i++) { const b = X.box(0.26, 0.09, 0.015, "#475569"); b.geometry.translate(0.13, -0.045, 0); b.rotation.z = i * Math.PI / 2; blades.add(b); } X.tag(fan, "Агаар сорох сэнс");
  const sir = P(new T.Group(), -6.4, FY + HW, 1.4); sir.add(X.box(0.3, 0.12, 0.3, "#1f2937")); const sm = K.own("#7f1d1d", { e: "#ff2d2d", r: 0.3 }); K.put(sir, new T.Mesh(new T.SphereGeometry(0.13, 16, 10, 0, TAU, 0, Math.PI / 2), sm), 0, 0.12, 0); X.tag(sir, "Дохиоллын дуут дохио, гэрэл");
  const srg = K.put(sir, new T.Group(), 0, 0.3, 0); srg.rotation.x = -Math.PI / 2; const srings = K.rings(srg, "#ef4444", 3, 0.2);
  const pm = [0, 1].map(() => K.own("#7f1d1d", { e: "#ff3b30" }));
  [[-4.45, "Хөдөлгөөний мэдрэгч (PIR) — зочны өрөө"], [0.3, "Хөдөлгөөний мэдрэгч (PIR) — унтлагын өрөө"]].forEach(([x, n], i) => { const g = P(new T.Group(), x, FY + 2.15, ZB + 0.08); g.add(X.sphere(0.11, "#f8fafc", { seg: 14 })); K.put(g, new T.Mesh(new T.SphereGeometry(0.025, 8, 6), pm[i]), 0, -0.07, 0.09); X.tag(g, n); });
  X.tag(P(X.box(0.16, 0.1, 0.16, "#1e293b"), -1.0, FY + HW, ZB), "Гэрлийн мэдрэгч (LDR) — гадна"); P(X.sphere(0.05, "#fca5a5", { seg: 10 }), -1.0, FY + HW + 0.1, ZB);
  X.tag(P(X.box(0.05, 0.3, 0.2, "#38bdf8"), -0.5, FY + 1.3, 0.2), "Температур, чийгийн мэдрэгч (DHT22)");
  X.tag(P(X.box(0.06, 0.5, 0.7, "#f8fafc"), -6.3, FY + 1.2, -0.4), "Ухаалаг гэрийн хянагч (hub)"); const hubm = K.own("#14532d", { e: "#22c55e", ei: 1.6 }); P(new T.Mesh(new T.BoxGeometry(0.02, 0.05, 0.05), hubm), -6.26, FY + 1.55, -0.2);
  P(X.rbox(0.8, 0.45, 1.8, 0.1, "#64748b", { r: 0.9 }), -5.7, FY, 0.6); P(X.rbox(0.25, 0.85, 1.8, 0.08, "#475569", { r: 0.9 }), -6.1, FY, 0.6);
  P(X.cyl(0.55, 0.55, 0.05, "#8b5e34"), -3.2, FY + 0.5, 0.6); P(X.cyl(0.06, 0.2, 0.5, "#6b4423"), -3.2, FY, 0.6);
  P(X.rbox(1.9, 0.38, 1.3, 0.08, "#e0e7ff", { r: 0.9 }), 1.5, FY, -0.9); P(X.rbox(0.5, 0.14, 0.9, 0.05, "#f8fafc", { r: 0.9 }), 2.15, FY + 0.38, -0.9); P(X.box(0.5, 0.5, 0.5, "#8b5e34"), 2.6, FY, -1.8);
  const man = P(K.pawn("#2563eb", 1.25), 0, FY, 0), thief = P(K.pawn("#111827", 1.25), 0, FY, 0); X.tag(man, "Оршин суугч"); X.tag(thief, "Зөвшөөрөлгүй зочин (туршилт)");
  const sun = X.add(new T.Mesh(new T.SphereGeometry(0.38, 20, 14), K.own("#fde047", { e: "#ffd21f", ei: 2.2 }))), moon = X.add(new T.Mesh(new T.SphereGeometry(0.26, 16, 12), K.own("#e2e8f0", { e: "#cbd5e1", ei: 0.9 }))); X.tag(sun, "Нар"); X.tag(moon, "Сар");
  const M = X.monitor({ w: 2.8, h: 1.96 }); X.add(M.g, 5.25, 0, -2.5, -0.3); X.tag(M.g, "Ухаалаг гэрийн самбар");
  const lblT = X.label("", [-3.0, 3.3, -2.0], { cls: "big" });
  const POS = { bed: [1.0, FY, 0.35], liv: [-3.2, FY, 1.5], out: [-5.45, FY, -3.2] };
  const RN = { rl: "гэрэл", rh: "термостат", rs: "хуваарь", rb: "хөшиг", rf: "сэнс", ra: "дохиолол" };
  const dayF = (h) => clamp(Math.sin(Math.PI * (h - 7) / 11), 0, 1), eout = (h) => 0.2 + 30000 * Math.pow(dayF(h), 1.2), tout = (h, tm) => tm + 5 * Math.cos(TAU * (h - 15) / 24);
  const locAt = (t) => (t < 390 ? "bed" : t < 480 ? "liv" : t < 1050 ? "out" : t < 1350 ? "liv" : "bed");
  const mk = (p) => ({ t: 0, T: p.tset - 1, Hm: 42, heat: 0, lL: 0, lB: 0, fan: 0, blind: 1, door: 0, siren: 0, armed: 0, eH: 0, eL: 0, occ: 0, ok: 0, alarms: 0, stolen: 0, thief: 0, pL: 0, pB: 0, loc: "bed", Tmin: 99, Tmax: -99, Hmax: 0, E: 0, To: 0 });
  // Нэг минутын алхам: мэдрэгч → дүрэм → төхөөрөмж → дулааны баланс
  function stepMin(s, p, r) { const t = s.t, h = t / 60, loc = locAt(t), awake = loc !== "out" && t >= 390 && t < 1380, asleep = loc === "bed" && !awake, day = dayF(h), E = eout(h), To = tout(h, p.tm);
    s.loc = loc; s.E = E; s.To = To; s.door = t === 480 || t === 1050 ? 1 : 0;
    s.armed = r.ra && loc === "out" ? 1 : 0;
    if (p.brk && t === 660) { s.thief = 1; s.door = 1; if (s.armed) { s.siren = 10; s.alarms++; } else s.stolen = 1; }
    if (s.thief) { s.thief++; if (s.thief > (s.siren ? 3 : 11)) s.thief = 0; }
    if (s.siren) s.siren--;
    s.blind = r.rb ? (E < 50 ? 1 : 0) : 0;
    const dark = E * 0.015 * (s.blind ? 0.1 : 1) < 80;
    s.pL = (loc === "liv" && awake) || s.thief ? 5 : Math.max(0, s.pL - 1); s.pB = loc === "bed" && awake ? 5 : Math.max(0, s.pB - 1);
    if (r.rl) { s.lL = dark && s.pL > 0 ? 1 : 0; s.lB = dark && s.pB > 0 ? 1 : 0; }
    else { if (awake && dark) { if (loc === "liv") s.lL = 1; else s.lB = 1; } if (asleep) s.lL = s.lB = 0; }
    if (r.rh) { const away = t >= 480 && t < 1020, night = t >= 1380 || t < 360, set = p.tset - (r.rs && (away || night) ? 4 : 0); if (s.T < set - p.hy / 2) s.heat = 1; else if (s.T > set + p.hy / 2) s.heat = 0; }
    else s.heat = clamp((UA0 * (p.tset - p.tm) - QAVG) / PMAX, 0, 1);
    s.Hm += (40 - s.Hm) / 90 + (t >= 405 && t < 420 ? 1.5 : 0) + (t >= 1110 && t < 1155 ? 0.9 : 0) - (s.fan ? (s.Hm - 35) / 8 : 0);
    if (r.rf) { if (s.Hm > 65) s.fan = 1; else if (s.Hm < 55) s.fan = 0; } else s.fan = 0;
    const Ph = s.heat * PMAX, Pl = s.lL * 30 + s.lB * 12 + s.fan * 30 + (s.siren ? 15 : 0), Q = (s.blind ? 0 : 600 * day) + (loc !== "out" ? 100 : 0) + Pl, UA = UA0 * (s.blind ? 0.88 : 1) + (s.door ? 200 : 0) + (s.fan ? 8 : 0);
    s.T += (Ph + Q - UA * (s.T - To)) * 60 / C; s.eH += Ph / 6e4; s.eL += Pl / 6e4;
    if (loc !== "out") { s.occ++; if (s.T >= p.tset - (asleep ? 5 : 1.5) && s.T <= p.tset + 1.5) s.ok++; }
    if (s.T < s.Tmin) s.Tmin = s.T; if (s.T > s.Tmax) s.Tmax = s.T; if (s.Hm > s.Hmax) s.Hmax = s.Hm; s.t++; }
  const rules = () => ({ rl: X.p.rl, rh: X.p.rh, rs: X.p.rs, rb: X.p.rb, rf: X.p.rf, ra: X.p.ra });
  const rname = (r) => Object.keys(RN).filter((k) => r[k]).map((k) => RN[k]).join(" + ") || "автоматжуулалтгүй";
  let S = null, run = false, acc = 0, base = null, autoR = null, doorA = 0, mp = [0, 0, 0], tp = [0, 0, 0], fa = 0;
  const tk = every(6);
  const summ = (s) => ({ eH: s.eH, eL: s.eL, tot: s.eH + s.eL, cf: s.occ ? 100 * s.ok / s.occ : 0, Tmin: s.Tmin, Tmax: s.Tmax, alarms: s.alarms, stolen: s.stolen, Hmax: s.Hmax });
  function rowOf(name, q) { X.row([name, +q.eH.toFixed(1), +q.eL.toFixed(2), +q.tot.toFixed(1), +q.cf.toFixed(0), `${q.Tmin.toFixed(0)}…${q.Tmax.toFixed(0)}`, X.p.brk ? (q.alarms ? "дохио өгсөн" : "илрүүлээгүй") : "—"]); }
  function compare() { if (!base || !autoR) return; const sv = (1 - autoR.tot / base.tot) * 100; X.step(4);
    X.result(`Автоматжуулалттай өдөр: <b>${autoR.tot.toFixed(1)} кВт·ц</b>, тав тух ${autoR.cf.toFixed(0)} %. Автоматжуулалтгүй: <b>${base.tot.toFixed(1)} кВт·ц</b>, тав тух ${base.cf.toFixed(0)} %. → Энерги <b>${sv >= 0 ? sv.toFixed(0) + " % хэмнэв" : (-sv).toFixed(0) + " % илүү зарцуулав"}</b>${autoR.cf > base.cf + 3 ? ", тав тух сайжрав" : ""}. Термостат (эргэх холбоо) температурыг тогтвортой барьж тав тухыг, эзгүй/шөнийн хуваарь эрчим хүчний гол хэмнэлтийг өгнө; гэрэл, сэнсний хэрэглээ харьцангуй бага.${X.p.brk ? (autoR.alarms ? " Хамгаалалттай үед хаалга нээгдэхэд дохиолол ажиллав." : " Дохиоллын дүрэм идэвхгүй тул халдлага илрээгүй.") : ""}`); }
  function finish() { run = false; X.act("run", { n: "Өдрийг эхлүүлэх", icon: "play", on: false }); autoR = summ(S); rowOf(rname(rules()), autoR); X.step(2); X.step(3);
    if (!base) X.result(`Өдрийн дүн: халаалт ${autoR.eH.toFixed(1)} кВт·ц, гэрэл/сэнс ${autoR.eL.toFixed(2)} кВт·ц, тав тухтай хугацаа <b>${autoR.cf.toFixed(0)} %</b> (T = ${autoR.Tmin.toFixed(0)}…${autoR.Tmax.toFixed(0)} °C). «Автоматжуулалтгүй харьцуулах» товчоор хэмнэлтийг тооцоолно.`); compare(); draw(); }
  function visual(dt) { const s = S, h = s.t / 60, f = dayF(h);
    gm.forEach((m) => m.emissive.copy(cNight).lerp(cDay, Math.pow(f, 0.5)));
    blinds.forEach((b) => (b.scale.y += ((s.blind ? 1 : 0.06) - b.scale.y) * Math.min(1, dt * 4)));
    lampL.m.emissiveIntensity = s.lL * 2.4; lampL.gl.visible = !!s.lL; lampL.gl.material.opacity = 0.3; lampB.m.emissiveIntensity = s.lB * 2.4; lampB.gl.visible = !!s.lB; lampB.gl.material.opacity = 0.3;
    htm.forEach((m) => (m.emissiveIntensity += (s.heat * 1.5 - m.emissiveIntensity) * Math.min(1, dt * 3)));
    if (s.fan) { fa += dt * 14; blades.rotation.z = fa; }
    doorA += ((s.door || s.thief === 1 ? 1 : 0) - doorA) * Math.min(1, dt * 5); door.rotation.y = -doorA * 1.25;
    const al = s.siren > 0; sm.emissiveIntensity = al ? (Math.sin(fa * 0 + performance.now() / 80) > 0 ? 3 : 0.2) : s.armed ? 0.35 : 0; srings.set(al ? 1 : 0);
    pm[0].emissiveIntensity = s.pL >= 5 ? 2.5 : 0; pm[1].emissiveIntensity = s.pB >= 5 ? 2.5 : 0;
    const asleep = s.loc === "bed" && !(s.t >= 390 && s.t < 1380), tg = asleep ? [1.5, FY + 0.5, -0.9] : POS[s.loc]; for (let i = 0; i < 3; i++) mp[i] += (tg[i] - mp[i]) * Math.min(1, dt * 3); man.position.set(mp[0], mp[1], mp[2]); man.rotation.z = asleep ? Math.PI / 2 : 0; man.visible = !(s.loc === "out" && Math.abs(mp[2] - POS.out[2]) < 0.2);
    const tt = s.thief ? [-4.6, FY, -0.9] : POS.out; for (let i = 0; i < 3; i++) tp[i] += (tt[i] - tp[i]) * Math.min(1, dt * 3); thief.position.set(tp[0], tp[1], tp[2]); thief.visible = !!s.thief || Math.abs(tp[2] - POS.out[2]) > 0.3;
    const a = Math.PI * (h - 7) / 11, b = Math.PI * (((h + 12) % 24) - 6.5) / 12; sun.position.set(-1.7 + 6.2 * Math.cos(a), 0.4 + 4.3 * Math.sin(a), -3.3); sun.visible = sun.position.y > 0.3; moon.position.set(-1.7 + 5.6 * Math.cos(b), 0.4 + 3.6 * Math.sin(b), -3.3); moon.visible = !sun.visible && moon.position.y > 0.3; }
  function draw() { K.mon(M, (c, W, Hh) => { const s = S;
    txt(c, "УХААЛАГ ГЭР", 30, 44, 34, "#fdba74", "left", 800); mono(c, hm(s.t / 60), W - 30, 46, 54, "#fde68a", "right");
    const cell = (i, n, v, col) => { const x = 30 + (i % 3) * 330, y = 100 + Math.floor(i / 3) * 118; c.fillStyle = "#16233d"; rrect(c, x, y, 310, 100, 12); c.fill(); txt(c, n, x + 16, y + 28, 21, "#94a3b8"); mono(c, v, x + 16, y + 68, 32, col || "#e2e8f0"); };
    cell(0, "Гадна T", s.To.toFixed(1) + " °C"); cell(1, "Гадна гэрэл", (s.E >= 1000 ? (s.E / 1000).toFixed(1) + " к" : s.E.toFixed(0) + " ") + "лк"); cell(2, "Оршин суугч", { bed: "унтлагын өрөө", liv: "зочны өрөө", out: "эзгүй" }[s.loc]);
    cell(3, "Дотор T", s.T.toFixed(1) + " °C", Math.abs(s.T - X.p.tset) <= 1.5 ? "#4ade80" : "#fca5a5"); cell(4, "Чийгшил", s.Hm.toFixed(0) + " %", s.Hm > 65 ? "#fca5a5" : "#e2e8f0"); cell(5, "Хаалга / хамгаалалт", (s.door ? "нээлттэй" : "хаалттай") + (s.armed ? " 🔒" : ""), s.siren ? "#f87171" : "#e2e8f0");
    const dev = [["Халаагуур", s.heat > 0, s.heat > 0 && s.heat < 1 ? Math.round(s.heat * 100) + " %" : ""], ["Гэрэл (зочны)", s.lL], ["Гэрэл (унтлагын)", s.lB], ["Хөшиг хаалттай", s.blind], ["Сэнс", s.fan], ["ДОХИОЛОЛ", s.siren > 0]];
    dev.forEach(([n, on, ex], i) => { const x = 30 + (i % 3) * 330, y = 350 + Math.floor(i / 3) * 70; c.fillStyle = on ? (i === 5 ? "#dc2626" : "#15803d") : "#334155"; rrect(c, x, y, 310, 56, 28); c.fill(); txt(c, n + (ex ? " " + ex : ""), x + 155, y + 30, 23, "#f8fafc", "center"); });
    mono(c, `Халаалт ${s.eH.toFixed(1)} кВт·ц   Гэрэл/сэнс ${s.eL.toFixed(2)} кВт·ц`, 30, 530, 27, "#a7f3d0"); mono(c, `Тав тухтай хугацаа ${s.occ ? (100 * s.ok / s.occ).toFixed(0) : "—"} %`, 30, 575, 27, "#a7f3d0");
    txt(c, "Дүрэм: " + rname(rules()), 30, Hh - 60, 23, "#7dd3fc"); if (s.stolen) txt(c, "⚠ 11:00 — зөвшөөрөлгүй нэвтрэлт илрээгүй!", 30, Hh - 24, 24, "#fca5a5", "left", 800); else if (s.alarms) txt(c, "✔ 11:00 — халдлагыг илрүүлж дохио өглөө", 30, Hh - 24, 24, "#4ade80", "left", 800); }); }
  return {
    title: "Ухаалаг гэрийн автоматжуулалт",
    goal: "Гэрэл, температур, хөдөлгөөн, хаалга, чийгийн мэдрэгч болон «ХЭРЭВ … БОЛ …» дүрмээр гэрэл, халаалт, хөшиг, сэнс, дохиоллыг удирдах загвар гэрийн 24 цагийг загварчилж, автоматжуулалттай ба автоматжуулалтгүй үеийн эрчим хүч, тав тухыг харьцуулах.",
    kit: ["Зүсэлттэй загвар гэр: зочны ба унтлагын өрөө, хаалга, 2 цонх", "Мэдрэгч: LDR (гэрэл), DHT22 (температур, чийг), PIR 2 ш (хөдөлгөөн), хаалганы соронзон контакт", "Гүйцэтгэгч: LED гэрэл 2 ш, халаагуур 3 кВт, моторт хөшиг, сэнс, дуут дохио", "Ухаалаг гэрийн хянагч (hub), самбарын дэлгэц", "Цахилгааны тоолуур"],
    theory: "<p><b>Дүрэм:</b> ХЭРЭВ (харанхуй) БА (хөдөлгөөн) БОЛ гэрэл асна. ХЭРЭВ T &lt; T<sub>тог</sub> − Δ/2 БОЛ халаагуур асна; T &gt; T<sub>тог</sub> + Δ/2 БОЛ унтарна (Δ — гистерезис, ойр ойрхон залгахаас сэргийлнэ).</p><p><b>Дулааны баланс:</b> C·dT/dt = P<sub>хал</sub> + Q<sub>нар, хүн</sub> − UA·(T − T<sub>гадна</sub>); UA = 60 Вт/К, C = 0.9 МЖ/К, P = 3 кВт.</p><p><b>Энерги:</b> E = P·t (кВт·ц). T<sub>тог</sub>-ыг 1 °C бууруулахад халаалтын зардал ≈ 3–6 % буурна.</p><p><b>Тав тух:</b> гэртээ байх хугацаанд T нь T<sub>тог</sub> ± 1.5 °C мужид байсан хувь (унтах үед −5 °C хүртэл зөвшөөрнө).</p><p><b>Автоматжуулалтгүй үед</b> халаагуурыг өдрийн дундаж алдагдлыг нөхөх тогтмол чадлаар ажиллуулна: P = UA·(T<sub>тог</sub> − T<sub>гадна, дундаж</sub>) − Q<sub>дундаж</sub> (−10 °C-д ≈ 1.6 кВт); гэрлийг гараар асааж унтраана. Энерги ойролцоо ч эргэх холбоогүй тул өглөө хүйтэн, өдөр нарны дулаанаар хэт халуун болно. Термостат (эргэх холбоо) тав тухыг, эзгүй/шөнийн хуваарь эрчим хүчийг хэмнэнэ.</p>",
    safety: "Бодит гэрт 220 В-ын төхөөрөмжийг зөвхөн реле/ухаалаг залгуураар, мэргэжлийн хүний хяналтад холбоно. Халаагуурыг хэт халалтын хамгаалалтгүйгээр эзэнгүй орхиж болохгүй.",
    steps: ["Тогтоох температур, гистерезис, гадна температурыг сонгоно", "Автоматжуулалтын дүрмүүдийг идэвхжүүлнэ", "«Өдрийг эхлүүлэх» дарж 24 цагийн турш төхөөрөмжүүдийг ажиглана", "Температур, халаагуурын графикийг тайлбарлана (гистерезис, шөнийн бууралт)", "«Автоматжуулалтгүй харьцуулах» дарж энерги, тав тухыг харьцуулна", "Дүрмүүдийг нэг нэгээр унтрааж аль нь хамгийн их хэмнэдгийг олно"],
    params: [
      { k: "tset", n: "Тогтоох температур", u: "°C", min: 16, max: 26, step: 0.5, v: 21 }, { k: "hy", n: "Гистерезис Δ", u: "°C", min: 0.2, max: 3, step: 0.1, v: 1 }, { k: "tm", n: "Гадна дундаж температур", u: "°C", min: -25, max: 20, step: 1, v: -10 },
      { k: "rl", n: "Гэрэл: харанхуй БА хөдөлгөөн → асна", bool: true, v: true }, { k: "rh", n: "Халаалт: T < тогтоосон → асна (термостат)", bool: true, v: true }, { k: "rs", n: "Хуваарь: эзгүй / шөнө −4 °C", bool: true, v: true },
      { k: "rb", n: "Хөшиг: харанхуйд хаана", bool: true, v: true }, { k: "rf", n: "Сэнс: чийг > 65 % → асна", bool: true, v: true }, { k: "ra", n: "Дохиолол: эзгүйд хаалга нээгдвэл → дохио", bool: true, v: true },
      { k: "brk", n: "Туршилт: 11:00-д зөвшөөрөлгүй нэвтрэлт", bool: true, v: true }, { k: "ts", n: "Симуляцийн хурд", opts: [[4, "×4 (өдөр ≈ 8 с)"], [1, "×1 (өдөр ≈ 30 с)"], [2, "×2"]], v: 4 }],
    actions: [{ k: "run", n: "Өдрийг эхлүүлэх", pri: true }, { k: "base", n: "Автоматжуулалтгүй харьцуулах", icon: "timer" }],
    chart: { x: "Цаг", y: "T, °C", xr: [0, 24], series: [{ n: "Дотор", c: "#e11d48" }, { n: "Гадна", c: "#2563eb" }, { n: "Халаагуур (ассан = 5)", c: "#f59e0b" }] },
    cols: ["Дүрэм", "Халаалт, кВт·ц", "Гэрэл, кВт·ц", "Нийт, кВт·ц", "Тав тух, %", "T, °C", "Халдлага"],
    view: { pos: [-0.35, 8.9, 13.1], target: [-0.65, 0.6, -0.6] },
    reset() { S = mk(X.p); stepMin(S, X.p, rules()); S.t = 0; S.eH = S.eL = 0; S.occ = S.ok = 0; run = false; acc = 0; base = null; autoR = null; mp = [1.5, FY + 0.5, -0.9]; tp = POS.out.slice(); doorA = 0; X.plotClear(); X.act("run", { n: "Өдрийг эхлүүлэх", icon: "play", on: false }); visual(1); draw(); },
    onParam(k) { if (k === "tset" || k === "hy" || k === "tm") X.step(0); else if (k !== "ts") X.step(1); if (!run) draw(); },
    onAction(k) {
      if (k === "base") { const s = mk(X.p), r = {}; for (let i = 0; i < 1440; i++) stepMin(s, X.p, r); base = summ(s); rowOf("автоматжуулалтгүй", base); X.step(4); if (!autoR) X.result(`Автоматжуулалтгүй өдөр: <b>${base.tot.toFixed(1)} кВт·ц</b>, тав тух ${base.cf.toFixed(0)} % (T = ${base.Tmin.toFixed(0)}…${base.Tmax.toFixed(0)} °C). Одоо дүрмүүдтэй өдрийг ажиллуулж харьцуулна.`); compare(); return; }
      if (run) { run = false; X.act("run", { n: "Үргэлжлүүлэх", icon: "play", on: false }); return; }
      if (S.t >= 1440 || S.t === 0) { S = mk(X.p); X.plotClear(); autoR = null; if (!base) X.result(null); }
      run = true; X.act("run", { n: "Түр зогсоох", icon: "pause", on: true }); },
    tick(dt) {
      if (run) { acc += dt * 48 * X.p.ts; const r = rules(); while (acc >= 1 && S.t < 1440) { acc -= 1; stepMin(S, X.p, r); if (S.t % 4 === 0) { const h = S.t / 60; X.plot(0, h, +S.T.toFixed(2)); X.plot(1, h, +S.To.toFixed(2)); X.plot(2, h, +(S.heat * 5).toFixed(2)); } }
        if (S.t >= 1440) finish(); }
      visual(dt); if (tk(dt)) { if (run) draw(); lblT.set(`${hm(S.t / 60)} · ${S.T.toFixed(1)} °C`); }
    },
    read: () => [["Цаг", hm(S.t / 60)], ["Дотор T", S.T.toFixed(1), "°C"], ["Гадна T", S.To.toFixed(1), "°C"], ["Гадна гэрэл", S.E >= 100 ? S.E.toFixed(0) : S.E.toFixed(1), "лк"], ["Чийгшил", S.Hm.toFixed(0), "%"], ["Энерги", (S.eH + S.eL).toFixed(2), "кВт·ц"], ["Тав тух", S.occ ? (100 * S.ok / S.occ).toFixed(0) : "—", "%"]],
    busy: () => run,
    snap: () => ({ S, run, base, autoR }),
    load(s) { if (!s || !s.S) return; S = s.S; run = !!s.run; base = s.base || null; autoR = s.autoR || null; X.act("run", run ? { n: "Түр зогсоох", icon: "pause", on: true } : { n: "Өдрийг эхлүүлэх", icon: "play", on: false }); draw(); },
  };
};

/* ======================= elx — нийтлэг электроникийн хэрэгсэл ======================= */
const E12 = (() => { const b = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82], o = []; for (const m of [1, 10, 100]) for (const v of b) o.push(v * m); o.push(10000); return o; })();
const VT = 0.02585; // дулааны хүчдэл kT/q, 25 °C
function EK(X, K) {
  const T = X.T, E = {};
  // Түр объектууд (схем солигдоход устгана; материал нь нийтийн кэшийнх тул зөвхөн геометрийг чөлөөлнө)
  E.lay = () => { const it = []; return { add(p, m) { p.add(m); it.push([p, m]); return m; }, clear() { for (const [p, m] of it) { p.remove(m); m.traverse((o) => o.geometry && o.geometry.dispose()); } it.length = 0; } }; };
  // Хавтангийн хоёр нүхийг холбох утас (хавтангийн координат)
  E.jumper = (B, a, b, c) => { const pa = B.hole(a[0], a[1]), pb = B.hole(b[0], b[1]), d = Math.hypot(pb[0] - pa[0], pb[2] - pa[2]), hh = 0.07 + d * 0.16;
    return X.tube([[pa[0], pa[1] - 0.03, pa[2]], [pa[0], pa[1] + hh * 0.75, pa[2]], [(pa[0] + pb[0]) / 2, pa[1] + hh, (pa[2] + pb[2]) / 2], [pb[0], pb[1] + hh * 0.75, pb[2]], [pb[0], pb[1] - 0.03, pb[2]]], 0.016, c, { seg: 26, r: 0.45 }); };
  // LED-ийг хоёр нүхэнд суулгана (анод a, катод k), хөлийг нугалж зурна. o = {led, pool}
  E.ledAt = (B, L, o, a, k, lift = 0.13) => { const pa = B.hole(a[0], a[1]), pk = B.hole(k[0], k[1]), cx = (pa[0] + pk[0]) / 2, cz = (pa[2] + pk[2]) / 2, ux = pk[0] - pa[0], uz = pk[2] - pa[2], n = Math.hypot(ux, uz) || 1, yb = B.h + lift, sc = o.led.g.scale.x;
    o.led.g.position.set(cx, yb - 0.185 * sc, cz); o.led.g.rotation.y = Math.atan2(-uz, ux); if (o.led.g.parent !== B.g) B.g.add(o.led.g);
    if (o.pool) o.pool.position.set(cx, B.h + 0.006, cz);
    [[pa, -0.04 * sc, 0.05], [pk, 0.04 * sc, 0]].forEach(([p, s, ex]) => { const tx = cx + ux / n * s, tz = cz + uz / n * s;
      L.add(B.g, X.tube([[tx, yb + 0.01, tz], [tx, yb - 0.05 - ex * 0.3, tz], [(tx + p[0]) / 2, B.h + 0.06 + ex * 0.2, (tz + p[2]) / 2], [p[0], B.h + 0.03, p[2]], [p[0], B.h - 0.05, p[2]]], 0.011, "#b8bcc4", { m: 0.8, r: 0.3, seg: 20 })); }); };
  // Мультиметрийн щуп (X.g координат): үзүүр нь at цэгт; утас залгах дээд цэгийг буцаана
  E.probe = (L, at, c) => { const g = new T.Group(); g.add(X.cyl(0.008, 0.008, 0.08, "#d1d5db", { m: 0.9, r: 0.25, seg: 8 }));
    K.put(g, X.cyl(0.032, 0.022, 0.34, c, { r: 0.5, seg: 14 }), 0, 0.07, 0); K.put(g, X.cyl(0.05, 0.05, 0.025, c, { r: 0.5, seg: 14 }), 0, 0.14, 0);
    X.add(g, at[0], at[1] - 0.04, at[2]); L.add(X.g, g); return [at[0], at[1] + 0.36, at[2]]; };
  // Мультиметрийн LCD: том орон + нэгж + жижиг мөр
  E.lcd = (scr, big, unit, top) => scr.set((c, W, H) => { c.fillStyle = "#10140c"; c.textBaseline = "middle";
    c.font = "700 17px ui-monospace, Menlo, Consolas, monospace"; c.textAlign = "left"; if (top) c.fillText(top, 8, 15);
    c.font = "700 56px ui-monospace, Menlo, Consolas, monospace"; c.textAlign = "right"; c.fillText(big, W - 60, H * 0.62);
    c.font = "800 24px Manrope, system-ui, sans-serif"; c.textAlign = "left"; c.fillText(unit, W - 54, H * 0.66); });
  // Тэжээлийн эх үүсвэр: kind 3 (2×AA), 5 (USB), 9 (9 В «Крона»). → {g, tp, tn} (терминалын дотоод цэг)
  E.batt = (kind) => { const g = new T.Group();
    if (kind === 3) { g.add(X.rbox(1.05, 0.3, 1.75, 0.05, "#1f2937", { r: 0.6 }));
      for (const x of [-0.25, 0.25]) { K.put(g, K.cylZ(0.2, 1.42, "#1d4ed8", { r: 0.35, seg: 22 }), x, 0.26, 0); K.put(g, K.cylZ(0.205, 0.32, "#d4a017", { m: 0.6, r: 0.3, seg: 22 }), x, 0.26, x < 0 ? -0.55 : 0.55); K.put(g, K.cylZ(0.07, 0.05, "#c7ccd4", { m: 0.85, seg: 12 }), x, 0.26, x < 0 ? -0.73 : 0.73); }
      return { g, tp: [0.53, 0.16, -0.62], tn: [0.53, 0.16, -0.78] }; }
    if (kind === 9) { g.add(X.rbox(0.8, 0.53, 1.45, 0.05, "#18181b", { r: 0.5 })); K.put(g, X.box(0.812, 0.42, 0.62, "#d97706", { r: 0.45 }), 0, 0.055, 0.1);
      K.put(g, X.box(0.5, 0.2, 0.12, "#111827", { r: 0.6 }), 0, 0.16, -0.78); K.put(g, X.cyl(0.07, 0.07, 0.09, "#c7ccd4", { m: 0.85, seg: 8 }), 0.16, 0.36, -0.66); K.put(g, X.cyl(0.07, 0.07, 0.09, "#c7ccd4", { m: 0.85, seg: 14 }), -0.16, 0.36, -0.66);
      const t = X.text("9 V", { w: 0.5, size: 60, color: "#111827" }); t.rotation.x = -Math.PI / 2; K.put(g, t, 0, 0.535, 0.12);
      return { g, tp: [0.16, 0.26, -0.84], tn: [-0.16, 0.26, -0.84] }; }
    g.add(X.rbox(0.95, 0.32, 1.75, 0.09, "#334155", { r: 0.45 })); for (let i = 0; i < 4; i++) K.put(g, X.box(0.05, 0.02, 0.05, "#38bdf8", { e: "#38bdf8", ei: 1.5 }), -0.22 + i * 0.09, 0.32, 0.62);
    K.put(g, X.box(0.42, 0.1, 0.38, "#0f172a"), 0.12, 0.32, -0.55); K.put(g, X.box(0.06, 0.12, 0.06, "#dc2626"), 0.25, 0.4, -0.48); K.put(g, X.box(0.06, 0.12, 0.06, "#111827"), 0.25, 0.4, -0.64);
    const t = X.text("5 V USB", { w: 0.6, size: 56, color: "#e2e8f0" }); t.rotation.x = -Math.PI / 2; K.put(g, t, -0.05, 0.325, 0.15);
    return { g, tp: [0.25, 0.52, -0.48], tn: [0.25, 0.52, -0.64] }; };
  // Канвас дээрх LED-ийн тэмдэг (гүйдэл дээрээс доош)
  E.ledSym = (c, x, y, hex, burnt, s = 1) => { c.strokeStyle = "#e2e8f0"; c.lineWidth = 4; c.fillStyle = burnt ? "#334155" : hex; c.beginPath(); c.moveTo(x - 26 * s, y - 20 * s); c.lineTo(x + 26 * s, y - 20 * s); c.lineTo(x, y + 20 * s); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x - 28 * s, y + 20 * s); c.lineTo(x + 28 * s, y + 20 * s); c.stroke(); c.strokeStyle = burnt ? "#64748b" : hex; c.lineWidth = 3;
    for (const d of [0, 16]) { c.beginPath(); c.moveTo(x + 30 * s, y - 6 * s + d * s); c.lineTo(x + 52 * s, y - 20 * s + d * s); c.stroke(); c.beginPath(); c.moveTo(x + 52 * s, y - 20 * s + d * s); c.lineTo(x + 42 * s, y - 19 * s + d * s); c.lineTo(x + 48 * s, y - 11 * s + d * s); c.fill(); }
    if (burnt) { c.strokeStyle = "#f87171"; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 30, y - 30); c.lineTo(x + 30, y + 30); c.moveTo(x + 30, y - 30); c.lineTo(x - 30, y + 30); c.stroke(); } };
  // Хавтангийн бусад элемент: резистор (хоёр нүхний дунд, x эсвэл z дагуу)
  // Хоёр хөлт эд анги (LDR, NTC г.м): g-ийн эх нь их биеийн доод төв; хөлийг (±sep) цэгээс нүх рүү нугална
  E.mount = (B, L, g, a, k, yb, sep) => { const pa = B.hole(a[0], a[1]), pk = B.hole(k[0], k[1]), cx = (pa[0] + pk[0]) / 2, cz = (pa[2] + pk[2]) / 2, ux = pk[0] - pa[0], uz = pk[2] - pa[2], n = Math.hypot(ux, uz) || 1;
    g.position.set(cx, B.h + yb, cz); g.rotation.y = Math.atan2(-uz, ux); if (g.parent !== B.g) B.g.add(g);
    for (const [p, s] of [[pa, -sep], [pk, sep]]) { const tx = cx + ux / n * s, tz = cz + uz / n * s;
      L.add(B.g, X.tube([[tx, B.h + yb + 0.01, tz], [tx, B.h + yb * 0.55, tz], [(tx + p[0]) / 2, B.h + yb * 0.3, (tz + p[2]) / 2], [p[0], B.h + 0.03, p[2]], [p[0], B.h - 0.05, p[2]]], 0.011, "#b8bcc4", { m: 0.8, r: 0.3, seg: 18 })); } };
  // Фоторезистор (LDR): керамик диск, CdS-ийн могой зам
  E.ldr = () => { const g = new T.Group(), cv = document.createElement("canvas"); cv.width = cv.height = 128; const c = cv.getContext("2d");
    c.fillStyle = "#e9e2d0"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#b8bcc4"; c.fillRect(12, 14, 104, 14); c.fillRect(12, 100, 104, 14); c.strokeStyle = "#c2410c"; c.lineWidth = 9; c.lineJoin = "round"; c.beginPath(); c.moveTo(22, 36);
    for (let i = 0; i < 4; i++) { const y = 36 + i * 16; c.lineTo(106, y); c.lineTo(106, y + 8); c.lineTo(22, y + 8); c.lineTo(22, y + 16); } c.stroke();
    const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
    g.add(X.cyl(0.115, 0.115, 0.05, "#e7e1d3", { r: 0.5, seg: 24 })); const top = new T.Mesh(new T.CircleGeometry(0.105, 24), new T.MeshStandardMaterial({ map: tex, roughness: 0.4 })); top.rotation.x = -Math.PI / 2; K.put(g, top, 0, 0.052, 0);
    const dome = X.sphere(0.112, K.own("#ffffff", { op: 0.25, r: 0.05 }), { seg: 20 }); dome.scale.y = 0.22; K.put(g, dome, 0, 0.05, 0); return g; };
  // NTC термистор: хөх эпокси бөмбөлөг
  E.ntc = () => { const g = new T.Group(); K.put(g, X.cyl(0.018, 0.04, 0.07, "#1e3a8a", { r: 0.35, seg: 14 }), 0, 0, 0); K.put(g, X.sphere(0.062, "#1e40af", { r: 0.3, seg: 18 }), 0, 0.1, 0); return g; };
  E.resAt = (B, r, a, b) => { const pa = B.hole(a[0], a[1]), pb = B.hole(b[0], b[1]); r.g.position.set((pa[0] + pb[0]) / 2, B.h - 0.0, (pa[2] + pb[2]) / 2); r.g.rotation.y = Math.abs(pb[2] - pa[2]) > Math.abs(pb[0] - pa[0]) ? Math.PI / 2 : 0; if (r.g.parent !== B.g) B.g.add(r.g); };
  return E;
}

/* ======================= elx.led — LED ба эсэргүүцэл ======================= */
ELX.led = (X, K) => {
  const T = X.T, E = EK(X, K), L = E.lay();
  const LEDS = { red: { n: "Улаан", nm: "625 нм", uf: 2.0, nid: 1.9, rs: 10, c: "#ff2a1a" }, ylw: { n: "Шар", nm: "590 нм", uf: 2.1, nid: 2.0, rs: 10, c: "#ffc400" }, grn: { n: "Ногоон", nm: "570 нм", uf: 2.2, nid: 2.1, rs: 12, c: "#2ee85a" },
    blu: { n: "Цэнхэр", nm: "470 нм", uf: 3.1, nid: 3.4, rs: 12, c: "#3b74ff" }, wht: { n: "Цагаан", nm: "люминофор", uf: 3.2, nid: 3.6, rs: 12, c: "#f3f6ff" } };
  const SRC = { 3: { n: "2×AA батарей", r: 0.3 }, 5: { n: "USB тэжээл", r: 0.15 }, 9: { n: "9 В батарей", r: 1.7 } }, RAMM = 1.0, IMAX = 0.03;
  const CFG = { one: "1 LED", ser: "2 LED цуваа", par: "2 LED зэрэгцээ" };
  const B = K.bboard(); X.add(B.g, -0.6, 0, 0.9); X.tag(B.g, "Туршилтын хавтан: a–e (f–j) мөрийн 5 нүх босоо чигтээ холбоотой, «+» ба «−» шугам хэвтээ чигтээ");
  const bat = {}; for (const k of [3, 5, 9]) { bat[k] = E.batt(k); X.add(bat[k].g, -3.7, 0, 0.75); X.tag(bat[k].g, SRC[k].n + " — тэжээлийн эх үүсвэр"); }
  const res = K.resistor(0.64); E.resAt(B, res, [10, "c"], [18, "c"]); X.tag(res.g, "Резистор — өнгөт цагиргаар эсэргүүцлээ заана");
  const mkL = () => { const led = K.led("#ff2a1a", 1.3, false), pool = new T.Mesh(new T.CircleGeometry(0.4, 28), K.basic("#ff2a1a", 0)); pool.rotation.x = -Math.PI / 2; B.g.add(pool); X.tag(led.g, "LED — гэрэл цацруулагч диод (урт хөл — анод +)"); return { led, pool, smoke: K.smoke(led.g), dmg: 0, burnt: false, sp: X.noise(0.012) }; };
  const LD = [mkL(), mkL()];
  const am = K.dmm("АМПЕРМЕТР", { color: "#f59e0b", dial: 1.2 }), vm = K.dmm("ВОЛЬТМЕТР", { color: "#38bdf8", dial: 0.3 });
  X.add(am.g, -2.0, 0, -0.45); X.add(vm.g, 0.95, 0, -0.45); X.tag(am.g, "Амперметр (200 мА) — хэлхээнд цуваа холбоно"); X.tag(vm.g, "Вольтметр (20 В) — LED-д зэрэгцээ холбоно");
  const M = X.monitor({ w: 2.9, h: 1.98 }); X.add(M.g, 3.7, 0, -1.6, -0.36); X.tag(M.g, "Хэлхээний схем ба тооцоо");
  // Эд ангийн тавиур
  const tray = X.add(new T.Group(), 2.75, 0, 1.6); tray.scale.setScalar(0.85); tray.add(X.rbox(1.9, 0.1, 1.1, 0.04, "#cbd5e1", { r: 0.6 })); for (const x of [-0.32, 0.32]) K.put(tray, X.box(0.03, 0.12, 1.0, "#94a3b8"), x, 0.08, 0); X.tag(tray, "Нөөц эд анги: резистор, янз бүрийн өнгийн LED");
  [[220, -0.62, -0.25], [1000, -0.62, 0.05], [100, -0.62, 0.32]].forEach(([o, x, z]) => { const r = K.resistor(0.5); r.set(o); r.g.scale.setScalar(0.8); r.g.rotation.x = Math.PI / 2; r.g.rotation.z = 0.3; K.put(tray, r.g, x, 0.17, z); });
  ["#ff2a1a", "#ffc400", "#2ee85a", "#3b74ff", "#f3f6ff"].forEach((h, i) => { const l = K.led(h, 0.8); l.g.rotation.z = Math.PI / 2; l.g.rotation.y = 0.4 * i; K.put(tray, l.g, -0.05 + (i % 2) * 0.22, 0.15, -0.38 + i * 0.18); });
  const lblU = X.label("", [-3.7, 1.0, 0.75], { cls: "big" });
  let st = null, pts = [], disp = { t: 9 }, did = new Set(), sw = null, lastSig = "", tmon = 0;
  const dio = (i) => { const t = LEDS[X.p.clr], nv = t.nid * VT, uf = t.uf * (1 + LD[i].sp), is = 0.02 / Math.exp((uf - 0.02 * t.rs) / nv); return { rs: t.rs, V: (I) => (I <= 0 ? 0 : nv * Math.log(I / is + 1) + I * t.rs) }; };
  const invI = (d, v) => { if (v <= 0) return 0; let a = 0, b = v / d.rs; for (let k = 0; k < 48; k++) { const m = (a + b) / 2; if (d.V(m) > v) b = m; else a = m; } return (a + b) / 2; };
  const bis = (f, a, b) => { for (let k = 0; k < 56; k++) { const m = (a + b) / 2; if (f(m) > 0) a = m; else b = m; } return (a + b) / 2; };
  // Хэлхээг бодно: Кирхгофын хүчдэлийн хууль + Шоклийн диодын тэгшитгэл (дотоод эсэргүүцэлтэй)
  function solve(Ri = E12[X.p.ri], U = +X.p.U, cfg = X.p.cfg, ok = [!LD[0].burnt, !LD[1].burnt]) {
    const Rt = Ri + SRC[U].r + RAMM, d1 = dio(0), d2 = dio(1); let I = 0, i1 = 0, i2 = 0, v1 = 0, v2 = 0;
    if (cfg === "one") { if (ok[0]) { I = i1 = bis((x) => U - x * Rt - d1.V(x), 0, U / Rt); v1 = d1.V(i1); } else v1 = U; }
    else if (cfg === "ser") { if (ok[0] && ok[1]) { I = i1 = i2 = bis((x) => U - x * Rt - d1.V(x) - d2.V(x), 0, U / Rt); v1 = d1.V(I); v2 = d2.V(I); } else if (ok[1]) { v1 = Math.max(0, U - d2.V((U - 1.2) / 1e7)); } }
    else { if (ok[0] || ok[1]) { const vn = bis((v) => U - ((ok[0] ? invI(d1, v) : 0) + (ok[1] ? invI(d2, v) : 0)) * Rt - v, 0, U); i1 = ok[0] ? invI(d1, vn) : 0; i2 = ok[1] ? invI(d2, vn) : 0; I = i1 + i2; v1 = v2 = vn; } else v1 = v2 = U; }
    return { I, i: [i1, i2], v: [v1, v2], ur: I * Ri, Rt, U, Ri }; }
  function layout() { L.clear(); const cfg = X.p.cfg, U = +X.p.U, n2 = cfg !== "one";
    for (const k of [3, 5, 9]) bat[k].g.visible = k === U;
    const LAY = { one: [[[18, "e"], [18, "f"]]], ser: [[[18, "e"], [18, "f"]], [[18, "i"], [20, "i"]]], par: [[[18, "e"], [18, "f"]], [[21, "e"], [21, "f"]]] }[cfg];
    LAY.forEach(([a, k], i) => E.ledAt(B, L, LD[i], a, k)); LD[1].led.g.visible = LD[1].pool.visible = n2;
    const J = { one: [[[18, "j"], [18, "-b"], "#111827"]], ser: [[[20, "j"], [20, "-b"], "#111827"]], par: [[[18, "b"], [21, "b"], "#facc15"], [[18, "j"], [18, "-b"], "#111827"], [[21, "j"], [21, "-b"], "#111827"]] }[cfg];
    for (const [a, b, c] of J) L.add(B.g, E.jumper(B, a, b, c));
    const bt = bat[U], tp = K.wpos(bt.g, bt.tp), tn = K.wpos(bt.g, bt.tn);
    L.add(X.g, X.wire(tp, B.at(0, "+t", 0), "#dc2626", { sag: 0.12, r: 0.02 })); L.add(X.g, X.wire(tn, B.at(0, "-b", 0), "#111827", { sag: 0.12, r: 0.02 }));
    const pr = (dmm, a, b) => { const ta = E.probe(L, B.at(a[0], a[1], 0), "#dc2626"), tb = E.probe(L, B.at(b[0], b[1], 0), "#111827"), jr = K.wpos(dmm.jR), jb = K.wpos(dmm.jB);
      L.add(X.g, X.wire(jr, ta, "#dc2626", { sag: Math.min(jr[1], ta[1]) - 0.05, r: 0.016 })); L.add(X.g, X.wire(jb, tb, "#111827", { sag: Math.min(jb[1], tb[1]) - 0.04, r: 0.016 })); };
    pr(am, [6, "+t"], [10, "a"]); pr(vm, [18, "a"], [18, "g"]);
    lblU.pos = [-3.7, U === 9 ? 0.95 : 0.85, 0.75]; lblU.set(`${SRC[U].n}: ${U} В`); }
  const ledHex = () => LEDS[X.p.clr].c;
  function recolor() { const h = ledHex(); for (const l of LD) { l.led.color(h); l.pool.material.color.copy(X.col(h)); } }
  function recalc() { st = solve(); disp.t = 9; }
  function burn(i) { const l = LD[i]; l.burnt = true; l.led.burn(true); l.smoke.puff(); l.pool.material.opacity = 0; recalc(); X.step(4);
    X.row([+X.p.U, LEDS[X.p.clr].n, CFG[X.p.cfg], E12[X.p.ri], "> 30", "—", "—", "—", `LED${X.p.cfg === "one" ? "" : i + 1} шатсан`]);
    X.note(`LED шатлаа: гүйдэл 30 мА-ээс хэтэрсэн. R = (U − U_f)/I томьёогоор илүү том эсэргүүцэл сонгоод «LED солих» товчийг дарна.`, true);
    X.result(`<b>LED шатлаа.</b> R = ${fmtR(E12[X.p.ri])} үед гүйдэл зөвшөөрөгдөх 30 мА-ээс хэтэрч, p-n шилжилт хэт халж эвдэрсэн. ${X.p.cfg === "par" ? "Зэрэгцээ холболтод нэг LED шатвал бүх гүйдэл нөгөө LED-ээр гүйж түүнийг ч шатааж болно — LED бүрт тусдаа резистор тавьдаг нь үүнээс сэргийлнэ." : X.p.cfg === "one" ? "Шатсан LED тасархай болсон тул хэлхээнд гүйдэл гүйхгүй, вольтметр тэжээлийн бүтэн хүчдэлийг заана." : "Цуваа холболтод нэг LED тасарвал хэлхээ бүхэлдээ тасарна."}`, true); }
  function fix() { for (const l of LD) { l.burnt = false; l.dmg = 0; l.sp = X.noise(0.012); l.led.burn(false); } recolor(); recalc(); }
  function chartMode() { if (X.p.gr === "ir") { X.chartCfg({ x: "1/R, 1/кОм", y: "I, мА", type: "scatter", fit: true, xr: null, yr: null, lines: [], series: [{ n: "Хэмжилт", c: "#e11d48" }] }); X.plotSet(0, pts); }
    else { X.chartCfg({ x: "U (нэг LED), В", y: "I (нэг LED), мА", type: "line", fit: false, xr: [0, 4], yr: [0, 40], lines: [{ y: 30, n: "30 мА — дээд хязгаар", c: "#e11d48" }], series: [{ n: `LED (${LEDS[X.p.clr].n.toLowerCase()})`, c: ledHex() === "#f3f6ff" ? "#64748b" : ledHex() }, { n: "R-ийн шулуун", c: "#2563eb" }, { n: "Ажлын цэг", c: "#0f172a" }] }); ivPlot(); } }
  function ivPlot() { if (X.p.gr !== "iv") return; const d = dio(0), c1 = [], c2 = [], U = +X.p.U, Rt = E12[X.p.ri] + SRC[U].r + RAMM, cfg = X.p.cfg;
    for (let v = 0; v <= 4.0001; v += 0.05) { const i = invI(d, v) * 1000; if (i <= 45) c1.push([+v.toFixed(2), +i.toFixed(3)]); const il = (cfg === "ser" ? (U - 2 * v) / Rt : cfg === "par" ? (U - v) / (2 * Rt) : (U - v) / Rt) * 1000; if (il >= -1 && il <= 60) c2.push([+v.toFixed(2), +il.toFixed(3)]); }
    X.plotSet(0, c1); X.plotSet(1, c2); X.plotSet(2, LD[0].burnt ? [] : [[+st.v[0].toFixed(3), +(st.i[0] * 1000).toFixed(3)]]); X.step(5); }
  function fitRes() { if (pts.length < 4) return; const f = X.linfit(pts); if (!f) return; const m = X.p.cfg === "ser" ? 2 : 1, U = +X.p.U, k = f.a, uf = (U - k) / m; X.step(1);
    X.result(`Шугаман хамаарал I = k·(1/R): налалт k = <b>${f.a.toFixed(2)} мА·кОм = ${f.a.toFixed(2)} В</b> (R² = ${f.r2.toFixed(4)}). Ом-ын хуулиар k ≈ U − ${m === 2 ? "2·" : ""}U<sub>f</sub>${X.p.cfg === "par" ? " (зэрэгцээ үед резистороор гүйх нийт гүйдэл (U − U<sub>f</sub>)/R хоёр LED-д хуваагдана — нэг LED-д ойролцоогоор хагас нь)" : ""} → LED-ийн шууд хүчдэл <b>U<sub>f</sub> ≈ ${uf.toFixed(2)} В</b> (${LEDS[X.p.clr].n.toLowerCase()} LED-ийн лавлах утга ≈ ${LEDS[X.p.clr].uf.toFixed(1)} В). Бага гүйдэлд U<sub>f</sub> бага зэрэг буурдаг тул цэгүүд шулуунаас үл ялиг хазайна.`); }
  function record() { if (!st) return; const s = st, n = X.p.cfg === "one" ? 1 : 2, burnt = LD.slice(0, n).some((l) => l.burnt), Ri = E12[X.p.ri];
    X.row([+X.p.U, LEDS[X.p.clr].n, CFG[X.p.cfg], Ri, +(s.I * 1000).toFixed(2), +s.v[0].toFixed(3), +s.ur.toFixed(3), +(s.I * s.I * Ri * 1000).toFixed(1), burnt ? "шатсан LED" : s.i[0] > IMAX ? "хэт их гүйдэл" : s.i[0] < 0.002 ? "бүдэг" : "хэвийн"]);
    if (!burnt && s.I > 0) { pts.push([+(1000 / Ri).toFixed(4), +(s.I * 1000 * (1 + X.noise(0.002))).toFixed(3)]); if (X.p.gr === "ir") X.plotSet(0, pts); }
    did.add("c:" + X.p.clr); did.add("f:" + X.p.cfg); X.step(0); if ([...did].filter((q) => q[0] === "c").length >= 3) X.step(2); if (did.has("f:ser") && did.has("f:par")) X.step(3); fitRes(); }
  function draw() { const s = st, U = +X.p.U, cfg = X.p.cfg, hex = ledHex(), Ri = E12[X.p.ri]; K.mon(M, (c, W, H) => {
    txt(c, "ХЭЛХЭЭНИЙ СХЕМ", 30, 40, 30, "#fdba74", "left", 800); txt(c, `${CFG[cfg]} · ${LEDS[X.p.clr].n} (${LEDS[X.p.clr].nm})`, W - 30, 40, 24, "#94a3b8", "right");
    const xl = 120, xr = cfg === "par" ? 700 : 740, yt = 120, yb = 430; c.strokeStyle = "#e2e8f0"; c.lineWidth = 4; c.beginPath(); c.moveTo(xl, 250); c.lineTo(xl, yt); c.lineTo(xr + (cfg === "par" ? 120 : 0), yt); c.moveTo(xl, 310); c.lineTo(xl, yb); c.lineTo(xr + (cfg === "par" ? 120 : 0), yb); c.stroke();
    c.lineWidth = 5; c.beginPath(); c.moveTo(xl - 34, 262); c.lineTo(xl + 34, 262); c.stroke(); c.lineWidth = 9; c.beginPath(); c.moveTo(xl - 18, 298); c.lineTo(xl + 18, 298); c.stroke(); txt(c, "+", xl + 44, 250, 26, "#f87171"); txt(c, `U = ${U} В`, xl - 44, 280, 24, "#fde68a", "right");
    c.fillStyle = "#0b1220"; c.strokeStyle = "#f59e0b"; c.lineWidth = 4; c.beginPath(); c.arc(270, yt, 30, 0, TAU); c.fill(); c.stroke(); txt(c, "A", 270, yt + 1, 30, "#f59e0b", "center", 800); txt(c, `${(disp.I ?? 0).toFixed(1)} мА`, 270, yt + 56, 24, "#fde68a", "center");
    c.fillStyle = "#0b1220"; c.strokeStyle = "#e2e8f0"; c.fillRect(420, yt - 20, 130, 40); c.strokeRect(420, yt - 20, 130, 40); txt(c, `R = ${fmtR(Ri)}`, 485, yt - 44, 24, "#e2e8f0", "center"); txt(c, `U_R = ${s.ur.toFixed(2)} В`, 485, yt + 46, 22, "#94a3b8", "center");
    const sym = (x, y, i) => E.ledSym(c, x, y, hex, LD[i].burnt);
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 4;
    if (cfg === "one") { c.beginPath(); c.moveTo(xr, yt); c.lineTo(xr, 255); c.moveTo(xr, 300); c.lineTo(xr, yb); c.stroke(); sym(xr, 278, 0); }
    else if (cfg === "ser") { c.beginPath(); c.moveTo(xr, yt); c.lineTo(xr, 185); c.moveTo(xr, 230); c.lineTo(xr, 315); c.moveTo(xr, 360); c.lineTo(xr, yb); c.stroke(); sym(xr, 208, 0); sym(xr, 338, 1); }
    else { for (const [x, i] of [[xr, 0], [xr + 120, 1]]) { c.beginPath(); c.moveTo(x, yt); c.lineTo(x, 255); c.moveTo(x, 300); c.lineTo(x, yb); c.stroke(); sym(x, 278, i); } }
    const vy0 = cfg === "ser" ? 185 : 255, vy1 = cfg === "ser" ? 232 : 300, vx = cfg === "par" ? xr - 110 : xr + 130; c.setLineDash([8, 7]); c.strokeStyle = "#38bdf8"; c.lineWidth = 3; c.beginPath(); c.moveTo(xr, vy0 - 18); c.lineTo(vx, vy0 - 18); c.lineTo(vx, 248); c.moveTo(vx, 312); c.lineTo(vx, vy1 + 18); c.lineTo(xr, vy1 + 18); c.stroke(); c.setLineDash([]);
    c.fillStyle = "#0b1220"; c.beginPath(); c.arc(vx, 280, 30, 0, TAU); c.fill(); c.stroke(); txt(c, "V", vx, 281, 30, "#38bdf8", "center", 800); txt(c, `${(disp.V ?? 0).toFixed(2)} В`, vx + (cfg === "par" ? -40 : 40), 334, 24, "#bae6fd", cfg === "par" ? "right" : "left");
    c.fillStyle = "#111c33"; c.fillRect(0, 470, W, H - 470); const It = X.p.It / 1000, m = cfg === "ser" ? 2 : 1, uf = LEDS[X.p.clr].uf, Rn = (U - m * uf) / (cfg === "par" ? 2 * It : It);
    mono(c, `R = (U − ${m === 2 ? "2·" : ""}U_f) / ${cfg === "par" ? "(2·I)" : "I"}`, 30, 508, 28, "#fde68a");
    mono(c, Rn > 0 ? `  = (${U} − ${m === 2 ? "2·" : ""}${uf.toFixed(1)}) / ${cfg === "par" ? "(2·" + (It).toFixed(3) + ")" : It.toFixed(3)} = ${Rn.toFixed(0)} Ом → E12: ${fmtR(E12.find((v) => v >= Rn) || 10000)}` : "  U < U_f — LED асахгүй: хүчдэл хүрэлцэхгүй", 30, 550, 26, Rn > 0 ? "#a7f3d0" : "#fca5a5");
    const i0 = s.i[0] * 1000, sev = LD.some((l, i) => (i === 0 || cfg !== "one") && l.burnt);
    mono(c, `I_LED = ${i0.toFixed(1)} мА   P_R = ${(s.I * s.I * Ri * 1000).toFixed(0)} мВт   гэрэлтэлт ${Math.round(Math.min(1.5, Math.pow(Math.max(0, s.i[0]) / 0.02, 0.85)) * 100)} %`, 30, 598, 25, "#cbd5e1");
    txt(c, sev ? "✘ LED ШАТСАН — «LED солих»" : i0 > 30 ? "⚠ ГҮЙДЭЛ 30 мА-ЭЭС ИХ — LED хэт халж байна!" : i0 < 1 ? "LED бараг асахгүй: гүйдэл хэт бага" : i0 <= 20 ? "✔ Хэвийн горим (5–20 мА)" : "Гэрэлтэлт их, гэхдээ хязгаарт ойр (20–30 мА)", 30, H - 40, 30, sev || i0 > 30 ? "#f87171" : i0 <= 20 && i0 >= 1 ? "#4ade80" : "#fde68a", "left", 800); }); }
  return {
    title: "LED-ийн гүйдлийг резистороор хязгаарлах",
    goal: "Туршилтын хавтан дээр тэжээл, резистор, LED-ээс хэлхээ угсарч гүйдэл, хүчдэлийг мультиметрээр хэмжих; R = (U − U<sub>f</sub>)/I томьёогоор хязгаарлагч резисторыг сонгох; LED-ийн өнгө, цуваа ба зэрэгцээ холболтын нөлөөг судлах.",
    kit: ["Туршилтын хавтан (breadboard), холбох утас", "Тэжээл: 2×AA (3 В), USB (5 В), 9 В батарей", "LED Ø5 мм: улаан, шар, ногоон, цэнхэр, цагаан", "E12 цувааны резисторууд 10 Ом – 10 кОм (±5 %)", "Мультиметр 2 ш: амперметр (200 мА), вольтметр (20 В)"],
    theory: "<p><b>LED</b> нь хагас дамжуулагч диод: шууд хүчдэл U<sub>f</sub>-ээс бага үед бараг гүйдэл гүйхгүй, түүнээс дээш гүйдэл экспоненциалаар өснө (Шоклийн тэгшитгэл I = I<sub>s</sub>·(e<sup>U/(nU<sub>T</sub>)</sup> − 1)). Тиймээс LED-ийг заавал резистортой холбоно.</p><p><b>Кирхгофын хууль:</b> U = I·R + U<sub>f</sub> → <b>R = (U − U<sub>f</sub>)/I</b>. Цуваа хоёр LED: R = (U − 2U<sub>f</sub>)/I; нэг резистортой зэрэгцээ хоёр LED: R = (U − U<sub>f</sub>)/(2I).</p><p><b>Шууд хүчдэл</b> (20 мА): улаан ≈ 2.0 В, шар ≈ 2.1 В, ногоон ≈ 2.2 В, цэнхэр ≈ 3.1 В, цагаан ≈ 3.2 В — долгионы урт богиносох тусам фотоны энерги E = hc/λ их.</p><p>Ердийн LED-д 5–20 мА хэвийн, <b>30 мА-ээс их</b> гүйдэл p-n шилжилтийг хэт халааж шатаана. Резисторт ялгарах чадал P = I²R.</p><p><b>Өнгөт цагираг:</b> 1-р, 2-р цагираг — орон, 3-р — үржүүлэгч 10<sup>n</sup>, алтан — ±5 %. Жишээ: улаан-улаан-хүрэн = 22·10 = 220 Ом.</p>",
    safety: "LED-ийг резисторгүйгээр батарейд шууд бүү холбо — шатаж, хагарч болно. Батарейн туйлыг богино залгахгүй (утас халж, батарей гэмтэнэ). Амперметрийг хэзээ ч тэжээлд шууд зэрэгцээ холбож болохгүй.",
    steps: ["Тэжээл, LED-ийг сонгоод зорилтот гүйдэлд R-ийг тооцож («R тооцоолох») хэмжилт бүртгэнэ", "R-ийг өөрчилж 5-аас доошгүй хэмжилт хийнэ (эсвэл «R автоматаар») — I-ийн 1/R-ээс хамаарах шулууныг байгуулна", "3-аас доошгүй өнгийн LED-ээр хэмжиж U<sub>f</sub>-ийг харьцуулна", "Цуваа ба зэрэгцээ холболтоор хэмжиж ялгааг тайлбарлана", "R-ийг багасгаж 30 мА-ээс хэтрүүлэхэд LED шатахыг ажиглана", "«LED-ийн I–V» графикаар ажлын цэгийг (диодын шинж × резисторын шулуун) тайлбарлана"],
    params: [
      { k: "U", n: "Тэжээлийн хүчдэл", opts: [[5, "5 В (USB)"], [3, "3 В (2×AA)"], [9, "9 В батарей"]], v: 5 },
      { k: "clr", n: "LED-ийн өнгө", opts: Object.entries(LEDS).map(([k, v]) => [k, `${v.n} (U_f ≈ ${v.uf.toFixed(1)} В)`]), v: "red" },
      { k: "cfg", n: "Холболт", opts: Object.entries(CFG), v: "one" },
      { k: "ri", n: "Резистор R (E12)", min: 0, max: E12.length - 1, step: 1, v: 16, fmt: (i) => fmtR(E12[Math.round(i)]) },
      { k: "It", n: "Зорилтот гүйдэл (тооцоонд)", u: "мА", min: 5, max: 25, step: 1, v: 15 },
      { k: "gr", n: "График", opts: [["ir", "I — 1/R (Ом-ын хууль)"], ["iv", "LED-ийн I–V ба ажлын цэг"]], v: "ir" }],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "plus", pri: true }, { k: "calc", n: "R тооцоолж тавих", icon: "check" }, { k: "sweep", n: "R автоматаар", icon: "timer" }, { k: "fix", n: "LED солих", icon: "reset" }],
    chart: { x: "1/R, 1/кОм", y: "I, мА", type: "scatter", fit: true, series: [{ n: "Хэмжилт", c: "#e11d48" }] },
    cols: ["U, В", "LED", "Холболт", "R, Ом", "I, мА", "U_LED, В", "U_R, В", "P_R, мВт", "Төлөв"],
    view: { pos: [0.35, 7.8, 8.3], target: [0.35, 0.45, -0.1] },
    reset() { pts = []; did = new Set(); sw = null; fix(); layout(); recolor(); recalc(); chartMode(); X.result(null); lastSig = ""; },
    onParam(k) {
      if (k === "U" || k === "cfg") { layout(); pts = []; X.plotClear(); }
      if (k === "clr") { recolor(); pts = []; X.plotClear(); }
      if (k === "gr") { chartMode(); return; }
      recalc(); if (k === "U" || k === "cfg" || k === "clr") chartMode(); else ivPlot(); },
    onAction(k) {
      if (k === "rec") record();
      else if (k === "fix") { fix(); X.result(null); X.note("Шинэ LED суулгалаа"); }
      else if (k === "calc") { const U = +X.p.U, It = X.p.It / 1000, m = X.p.cfg === "ser" ? 2 : 1, uf = LEDS[X.p.clr].uf, Rn = (U - m * uf) / (X.p.cfg === "par" ? 2 * It : It);
        if (Rn <= 0) { X.note(`U = ${U} В нь ${m === 2 ? "2·" : ""}U_f = ${(m * uf).toFixed(1)} В-оос бага — LED асахгүй. Илүү өндөр хүчдэл сонгоно.`, true); return; }
        const idx = Math.max(0, E12.findIndex((v) => v >= Rn)), i2 = idx < 0 ? E12.length - 1 : idx; X.setParam("ri", i2); recalc(); ivPlot();
        X.result(`Тооцоо: R = (${U} − ${m === 2 ? "2·" : ""}${uf.toFixed(1)}) / ${X.p.cfg === "par" ? "(2·" + It.toFixed(3) + ")" : It.toFixed(3)} А = <b>${Rn.toFixed(0)} Ом</b>. E12 цувааны дараагийн том утга — <b>${fmtR(E12[i2])}</b> (гүйдэл зорилтоос бага зэрэг бага болж, LED-ийг хамгаална). Хэмжсэн гүйдэл: <b>${(st.i[0] * 1000).toFixed(1)} мА</b> нэг LED-д.`); X.step(0); }
      else if (k === "sweep") { if (sw) { sw = null; X.act("sweep", { on: false, n: "R автоматаар" }); return; } fix(); pts = []; X.plotClear(); if (X.p.gr !== "ir") { X.setParam("gr", "ir"); chartMode(); } sw = { i: E12.length - 1, t: 0 }; X.act("sweep", { on: true, n: "Зогсоох" }); }
    },
    tick(dt) {
      if (sw && (sw.t += dt) > 0.28) { sw.t = 0; const nx = sw.i >= 0 ? solve(E12[sw.i]) : null; if (!nx || nx.i[0] > 0.028 || nx.i[1] > 0.028) { sw = null; X.act("sweep", { on: false, n: "R автоматаар" }); X.note("Аюулгүй хязгаарт (≈ 28 мА) хүрлээ — автомат хэмжилт зогслоо"); }
        else { X.setParam("ri", sw.i); recalc(); record(); sw.i -= 2; } }
      const n = X.p.cfg === "one" ? 1 : 2;
      for (let i = 0; i < 2; i++) { const l = LD[i], cur = i < n ? st.i[i] : 0; if (!l.burnt && cur > IMAX) { l.dmg += dt * (cur / IMAX - 1) * 2.5; if (l.dmg >= 1) { burn(i); break; } }
        const lv = l.burnt ? 0 : Math.min(1.6, Math.pow(Math.max(0, cur) / 0.02, 0.85)) * (cur > IMAX ? 0.9 + 0.3 * Math.random() : 1); l.led.set(lv); l.pool.material.opacity = Math.min(0.42, lv * 0.26); }
      if ((disp.t += dt) > 0.35) { disp.t = 0; disp.I = st.I * 1000 * (1 + X.noise(0.0015)) + X.noise(0.015); disp.V = st.v[0] + X.noise(0.0015);
        E.lcd(am.scr, Math.abs(disp.I) < 0.05 ? "0.00" : disp.I.toFixed(disp.I >= 100 ? 1 : 2), "мА", "DC 200m"); E.lcd(vm.scr, disp.V.toFixed(2), "В", "DC 20V");
        const sig = [X.p.U, X.p.ri, X.p.cfg, X.p.clr, X.p.It, disp.I.toFixed(1), disp.V.toFixed(2), LD[0].burnt, LD[1].burnt].join("|"); if (sig !== lastSig) { lastSig = sig; draw(); } }
    },
    read: () => { const s = st, n = X.p.cfg === "one" ? 1 : 2; return [["Тэжээл", X.p.U, "В"], ["R", fmtR(E12[X.p.ri])], ["Гүйдэл I", (s.I * 1000).toFixed(2), "мА"], ["U_LED", s.v[0].toFixed(3), "В"], ["U_R", s.ur.toFixed(2), "В"], ["P_R", (s.I * s.I * E12[X.p.ri] * 1000).toFixed(1), "мВт"], ["LED", LD.slice(0, n).some((l) => l.burnt) ? "шатсан" : s.i[0] > IMAX ? "хэт их гүйдэл!" : `гэрэлтэлт ${Math.round(Math.min(1.5, Math.pow(s.i[0] / 0.02, 0.85)) * 100)} %`]]; },
    busy: () => !!sw,
    snap: () => ({ pts, b: LD.map((l) => l.burnt), d: [...did] }),
    load(s) { if (!s) return; pts = s.pts || []; did = new Set(s.d || []); layout(); recolor(); LD.forEach((l, i) => { l.burnt = !!s.b?.[i]; l.led.burn(l.burnt); }); recalc(); chartMode(); lastSig = ""; },
  };
};

/* ======================= elx.sensor — Мэдрэгч, хүчдэл хуваагч ======================= */
ELX.sensor = (X, K) => {
  const T = X.T, E = EK(X, K), L = E.lay();
  const RF = [1000, 2200, 4700, 10000, 22000, 47000, 100000], NB = 200;
  const B = K.bboard(); X.add(B.g, -1.0, 0, 0.75); X.tag(B.g, "Туршилтын хавтан: хүчдэл хуваагч (мэдрэгч + тогтмол резистор)");
  const ldr = E.ldr(), ntc = E.ntc(); X.tag(ldr, "Фоторезистор (LDR, GL5528): гэрэл ихсэх тусам эсэргүүцэл буурна"); X.tag(ntc, "NTC термистор 10 кОм (B = 3950 К): халах тусам эсэргүүцэл буурна");
  const res = K.resistor(0.64); E.resAt(B, res, [22, "d"], [30, "d"]); X.tag(res.g, "Тогтмол резистор R₀ (хуваагчийн доод/дээд гишүүн)");
  // Хянагч (Arduino Uno төст), компьютер
  const C = K.ctrl(); C.g.scale.setScalar(2.4); X.add(C.g, 2.95, 0, 0.7); X.tag(C.g, "Хянагч: аналог оролт A0 — 10 бит АЦХ (0…1023), U_ref = 5 В"); C.mp.emissiveIntensity = 1.8;
  const M = X.monitor({ w: 3.0, h: 2.05 }); X.add(M.g, 4.7, 0, -1.85, -0.4); X.tag(M.g, "Компьютер: Serial Plotter — A0-ийн утга");
  const usb = K.wpos(C.g, [-0.12, 0.09, -0.36]); X.g.add(X.tube([usb, [usb[0], 0.08, usb[2] - 0.5], [4.0, 0.04, -1.45], [4.5, 0.06, -1.82]], 0.03, "#334155", { seg: 30 }));
  const vm = K.dmm("ВОЛЬТМЕТР", { color: "#38bdf8", dial: 0.3 }); X.add(vm.g, -0.45, 0, -0.55); X.tag(vm.g, "Вольтметр: хуваагчийн гаралтын хүчдэл U_гар");
  // Ширээний чийдэн / хэт улаан халаагч
  const lamp = X.add(new T.Group(), 0, 0, 0), sp = B.at(21, "c", 0);
  K.put(lamp, X.cyl(0.42, 0.48, 0.1, "#1f2937", { m: 0.3 }), -3.95, 0, -0.85);
  lamp.add(X.tube([[-3.95, 0.08, -0.85], [-3.95, 1.4, -0.8], [-3.3, 2.15, -0.3], [sp[0] - 0.25, 1.95, sp[2] - 0.1]], 0.04, "#cbd5e1", { m: 0.7, r: 0.3, seg: 30 }));
  const head = K.put(lamp, new T.Group(), sp[0], 1.78, sp[2]); head.add(X.lathe([[0.12, 0.28], [0.2, 0.2], [0.3, 0.02], [0.32, 0]], "#334155", { seg: 28 }));
  const bm = K.own("#fff7d6", { e: "#ffe9a8", r: 0.3 }), bulb = K.put(head, new T.Mesh(new T.SphereGeometry(0.11, 18, 12), bm), 0, 0.08, 0);
  const cg = new T.ConeGeometry(0.5, 1.6, 28, 1, true); cg.translate(0, -0.8, 0); const beamM = K.basic("#ffe9a8", 0, true), beam = K.put(head, new T.Mesh(cg, beamM), 0, 0.02, 0); beam.renderOrder = 4;
  const poolM = K.basic("#ffe9a8", 0, true), pool = new T.Mesh(new T.CircleGeometry(0.55, 32), poolM); pool.rotation.x = -Math.PI / 2; X.add(pool, sp[0], B.h + 0.01, sp[2]);
  X.tag(lamp, "Гэрлийн эх үүсвэр / халаагч — түвшинг гулсуураар өөрчилнө");
  // Эталон хэмжүүр (люксметр / термометр)
  const ref = X.device({ w: 1.1, h: 0.42, d: 0.7, color: "#e5e7eb", screen: { w: 0.85, h: 0.26, y: 0.26, px: 256, bg: "#0f1d16" } }); X.add(ref.g, -2.55, 0, 2.35, 0.35);
  const refHead = X.add(new T.Group(), sp[0] - 0.05, B.h, sp[2] + 0.62); refHead.add(X.cyl(0.07, 0.08, 0.06, "#111827", { seg: 16 })); K.put(refHead, X.sphere(0.06, "#f8fafc", { seg: 14 }), 0, 0.06, 0);
  const rb = K.wpos(ref.g, [0, 0.25, -0.34]); X.g.add(X.tube([rb, [rb[0] + 0.07, 0.1, 1.82], [sp[0] - 0.62, 0.27, 1.5], [sp[0] - 0.18, 0.22, sp[2] + 0.7], [sp[0] - 0.11, B.h + 0.04, sp[2] + 0.64]], 0.014, "#111827", { seg: 30 })); X.tag(ref.g, "Эталон хэмжүүр — бодит гэрэлтүүлэг / температур");
  const lblS = X.label("", [sp[0], 0.65, sp[2]], { cls: "big" });
  const part = { g: 1 + X.noise(0.06), r10: 15000 * (1 + X.noise(0.08)), b: 3950 + X.noise(40) }; part.g = 0.75 * part.g;
  let env = { E: 3, T: 22 }, cal = [], lin = [], buf = new Float32Array(NB), bi = 0, bn = 0, smp = 0, last = null, auto = null, did = new Set(), fr = 0, mon = 0, bars = false;
  const isL = () => X.p.typ === "ldr";
  const Esrc = () => 3 + 1000 * Math.pow(X.p.lv / 100, 1.3), Tsrc = () => 22 + 58 * X.p.lv / 100;
  const Rl = (e) => { const r = part.r10 * Math.pow(Math.max(e, 0.01) / 10, -part.g), rd = 1.5e6; return r * rd / (r + rd); };
  const Rn = (t) => 10000 * Math.exp(part.b * (1 / (t + 273.15) - 1 / 298.15));
  const Rs = () => (isL() ? Rl(env.E) : Rn(env.T)), Rf = () => RF[X.p.rf];
  const Uo = (rs, rf = Rf()) => (X.p.pos === "top" ? 5 * rf / (rs + rf) : 5 * rs / (rs + rf));
  const xval = () => (isL() ? env.E : env.T);
  // АЦХ: N = ⌊U·1024/5⌋, хэмжилтийн шуугиантай
  const adc = (u) => clamp(Math.floor((u + X.noise(0.003)) * 1024 / 5), 0, 1023);
  const Rcalc = (n) => { const u = (n + 0.5) * 5 / 1024; return X.p.pos === "top" ? Rf() * (5 - u) / u : Rf() * u / (5 - u); };
  function layout() { L.clear(); const L1 = isL(); ldr.visible = L1; ntc.visible = !L1;
    E.mount(B, L, L1 ? ldr : ntc, [20, "c"], [22, "c"], L1 ? 0.2 : 0.16, L1 ? 0.075 : 0.02);
    const top = X.p.pos === "top", J = [[[20, "a"], [20, top ? "+t" : "-t"], top ? "#dc2626" : "#111827"], [[30, "a"], [30, top ? "-t" : "+t"], top ? "#111827" : "#dc2626"]];
    for (const [a, b, c] of J) L.add(B.g, E.jumper(B, a, b, c));
    const pin = (z) => K.wpos(C.g, [-0.235, 0.12, z]);
    L.add(X.g, X.wire(B.at(44, "+t", 0.02), pin(-0.06), "#dc2626", { sag: -0.35, r: 0.02 })); L.add(X.g, X.wire(B.at(45, "-t", 0.02), pin(0.02), "#111827", { sag: -0.3, r: 0.02 })); L.add(X.g, X.wire(B.at(22, "b", 0.02), pin(0.2), "#facc15", { sag: -0.55, r: 0.02 }));
    const ta = E.probe(L, B.at(22, "e", 0), "#dc2626"), tb = E.probe(L, B.at(26, "-t", 0), "#111827"), jr = K.wpos(vm.jR), jb = K.wpos(vm.jB);
    L.add(X.g, X.wire(jr, ta, "#dc2626", { sag: Math.min(jr[1], ta[1]) - 0.05, r: 0.016 })); L.add(X.g, X.wire(jb, tb, "#111827", { sag: Math.min(jb[1], tb[1]) - 0.05, r: 0.016 }));
    bm.color.copy(X.col(L1 ? "#fff7d6" : "#ffb199")); bm.emissive.copy(X.col(L1 ? "#ffe9a8" : "#ff4d1f")); beamM.color.copy(X.col(L1 ? "#ffe9a8" : "#ff5a2a")); poolM.color.copy(X.col(L1 ? "#ffe9a8" : "#ff5a2a")); res.set(Rf()); }
  function chartMode() { bars = false; X.bars(null); const L1 = isL();
    if (X.p.gr === "cal") { X.chartCfg({ x: L1 ? "Гэрэлтүүлэг E, лк" : "Температур T, °C", y: "U_гар, В", type: "both", fit: false, yr: [0, 5], xr: L1 ? [0, 1000] : [20, 80], series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "Онолын муруй", c: "#2563eb" }] }); X.plotSet(0, cal.slice().sort((a, b) => a[0] - b[0])); model(); }
    else { X.chartCfg({ x: L1 ? "lg E (E — лк)" : "1000 / T, 1/К", y: L1 ? "lg R (R — кОм)" : "ln R (R — кОм)", type: "scatter", fit: true, xr: null, yr: null, series: [{ n: "Хэмжилтээс тооцсон R", c: "#7c3aed" }] }); X.plotSet(0, lin); } }
  function model() { if (X.p.gr !== "cal" || bars) return; const p = [], L1 = isL(); for (let i = 0; i <= 24; i++) { const x = L1 ? 3 + 997 * Math.pow(i / 24, 2) : 20 + 60 * i / 24; p.push([+x.toFixed(1), +Uo(L1 ? Rl(x) : Rn(x)).toFixed(3)]); } X.plotSet(1, p); }
  function fit() { if (lin.length < 4) return; const f = X.linfit(lin); if (!f) return; X.step(2);
    if (isL()) X.result(`Шугаман хамаарал lg R = a·lg E + b: a = <b>${f.a.toFixed(3)}</b>, R² = ${f.r2.toFixed(4)} → R ∝ E<sup>−γ</sup>, <b>γ = ${(-f.a).toFixed(2)}</b>. 10 лк-д R ≈ <b>${Math.pow(10, f.a + f.b).toFixed(1)} кОм</b> (энэ LDR-ийн паспортын утга 8–20 кОм, γ ≈ 0.6–0.9). Гэрэл 10 дахин ихсэхэд эсэргүүцэл ${Math.pow(10, -f.a).toFixed(1)} дахин буурна.`);
    else X.result(`Шугаман хамаарал ln R = a·(1000/T) + b: a = <b>${f.a.toFixed(3)}</b>, R² = ${f.r2.toFixed(4)} → B = 1000·a = <b>${(1000 * f.a).toFixed(0)} К</b> (паспортын утга 3950 К). Иймээс R(T) = R₂₅·e<sup>B(1/T − 1/298)</sup>: 25 °C-д ${Math.exp(f.a * 1000 / 298.15 + f.b).toFixed(2)} кОм.`); }
  function record() { const rs = Rs(), u = Uo(rs) + X.noise(0.002), n = adc(u), rc = Rcalc(n), x = xval(); last = { x, rs, u, n, rc };
    X.row([isL() ? "LDR" : "NTC", +x.toFixed(isL() ? 0 : 1), +(rs / 1000).toFixed(3), +(Rf() / 1000).toFixed(1), +u.toFixed(3), n, +(rc / 1000).toFixed(3)]);
    if (bars) chartMode(); cal.push([+x.toFixed(2), +u.toFixed(3)]); if (n > 2 && n < 1021) lin.push(isL() ? [+Math.log10(x).toFixed(4), +Math.log10(rc / 1000).toFixed(4)] : [+(1000 / (x + 273.15)).toFixed(4), +Math.log(rc / 1000).toFixed(4)]);
    if (X.p.gr === "cal") X.plotSet(0, cal.slice().sort((a, b) => a[0] - b[0])); else X.plotSet(0, lin);
    did.add("p:" + X.p.pos); did.add("t:" + X.p.typ); X.step(0); if (cal.length >= 6) X.step(1); if (did.has("p:top") && did.has("p:bot")) X.step(4); if (did.has("t:ldr") && did.has("t:ntc")) X.step(5); fit(); }
  function sens() { const L1 = isL(), a = L1 ? 10 : 20, b = L1 ? 1000 : 80, ra = L1 ? Rl(a) : Rn(a), rb = L1 ? Rl(b) : Rn(b); let best = 0;
    const d = RF.map((rf, i) => { const v = Math.abs(Uo(ra, rf) - Uo(rb, rf)); if (v > Math.abs(Uo(ra, RF[best]) - Uo(rb, RF[best]))) best = i; return v; });
    X.chartCfg({ x: "Тогтмол резистор R₀", y: `ΔU (${L1 ? "10 → 1000 лк" : "20 → 80 °C"}), В`, type: "line", fit: false, xr: null, yr: [0, 5] }); bars = true;
    X.bars(RF.map((rf, i) => [fmtR(rf).replace(" кОм", "к").replace(" Ом", ""), +d[i].toFixed(3), i === best ? "#16a34a" : i === X.p.rf ? "#f59e0b" : "#94a3b8"]));
    const opt = Math.sqrt(ra * rb); X.step(3);
    X.result(`Мэдрэмжийн шинжилгээ: ${L1 ? "10…1000 лк" : "20…80 °C"} мужид мэдрэгчийн эсэргүүцэл ${fmtR(ra)} … ${fmtR(rb)} хооронд өөрчлөгдөнө. Гаралтын хүчдэлийн өөрчлөлт ΔU хамгийн их байх нь <b>R₀ = ${fmtR(RF[best])}</b> (ΔU = ${d[best].toFixed(2)} В, АЦХ-ийн ≈ ${Math.round(d[best] * 1024 / 5)} алхам). Онолоор оновчтой R₀ = √(R<sub>min</sub>·R<sub>max</sub>) ≈ <b>${fmtR(opt)}</b>. Одоогийн R₀ = ${fmtR(Rf())}: ΔU = ${d[X.p.rf].toFixed(2)} В.`); }
  function draw() { const L1 = isL(), rs = Rs(), u = Uo(rs), n = last ? last.n : adc(u); K.mon(M, (c, W, H) => {
    txt(c, "SERIAL PLOTTER — A0", 28, 36, 28, "#fdba74", "left", 800); txt(c, "115200 бод · 10 Гц", W - 28, 36, 22, "#64748b", "right");
    const x0 = 92, y0 = 70, pw = W - 120, ph = H - 270; c.strokeStyle = "#1e293b"; c.lineWidth = 2;
    for (const v of [0, 256, 512, 768, 1023]) { const y = y0 + ph - v / 1023 * ph; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + pw, y); c.stroke(); txt(c, String(v), x0 - 10, y, 20, "#64748b", "right", 600); }
    c.strokeStyle = "#38bdf8"; c.lineWidth = 4; c.beginPath(); for (let k = 0; k < bn; k++) { const v = buf[(bi - bn + k + NB) % NB], x = x0 + pw * (NB - bn + k) / (NB - 1), y = y0 + ph - v / 1023 * ph; if (k) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
    const v = bn ? buf[(bi - 1 + NB) % NB] : 0; mono(c, String(Math.round(v)), x0 + pw - 8, y0 + ph - v / 1023 * ph - 24, 30, "#7dd3fc", "right");
    c.fillStyle = "#111c33"; c.fillRect(0, H - 186, W, 186); txt(c, "Serial Monitor", 28, H - 160, 22, "#94a3b8", "left", 800);
    mono(c, `A0 = ${String(Math.round(v)).padStart(4)}   U = ${(v * 5 / 1024).toFixed(3)} В`, 28, H - 118, 30, "#a7f3d0");
    mono(c, `R_${L1 ? "LDR" : "NTC"} = R0·${X.p.pos === "top" ? "(5 − U)/U" : "U/(5 − U)"} = ${(Rcalc(Math.round(v)) / 1000).toFixed(2)} кОм`, 28, H - 72, 27, "#fde68a");
    txt(c, `${L1 ? "E" : "T"} (эталон) = ${L1 ? env.E.toFixed(0) + " лк" : env.T.toFixed(1) + " °C"}   ·   R0 = ${fmtR(Rf())}   ·   мэдрэгч ${X.p.pos === "top" ? "дээд" : "доод"} талд`, 28, H - 28, 22, "#94a3b8"); }); }
  return {
    title: "Мэдрэгчийн хүчдэл хуваагч ба аналог оролт",
    goal: "Фоторезистор (LDR) эсвэл NTC термисторыг тогтмол резистортой хүчдэл хуваагчаар холбож гаралтын хүчдэлийг хянагчийн 10 битийн аналог оролтоор уншиж, мэдрэгчийн тохируулгын муруйг байгуулах; хамгийн өндөр мэдрэмж өгөх тогтмол резисторыг сонгох.",
    kit: ["Фоторезистор GL5528 (LDR), NTC термистор 10 кОм (B = 3950 К)", "Тогтмол резисторууд 1 кОм – 100 кОм", "Туршилтын хавтан, холбох утас", "Хянагч хавтан (Arduino Uno төст), USB кабель, компьютер", "Вольтметр, эталон люксметр ба термометр", "Ширээний чийдэн / хэт улаан халаагч (тохируулгатай)"],
    theory: "<p><b>Хүчдэл хуваагч:</b> мэдрэгч дээд талд бол U<sub>гар</sub> = U·R₀/(R<sub>м</sub> + R₀); доод талд бол U<sub>гар</sub> = U·R<sub>м</sub>/(R<sub>м</sub> + R₀), U = 5 В.</p><p><b>LDR:</b> R = R₁₀·(E/10 лк)<sup>−γ</sup>, γ ≈ 0.7 → lg R = −γ·lg E + const (шулуун). Харанхуйд R &gt; 1 МОм.</p><p><b>NTC:</b> R(T) = R₂₅·e<sup>B·(1/T − 1/T₂₅)</sup> (T — Кельвин) → ln R = B·(1/T) + const (шулуун).</p><p><b>10 бит АЦХ:</b> N = U·1024/5 (0…1023), нэг алхам ≈ 4.9 мВ. Эндээс R<sub>м</sub> = R₀·(5 − U)/U (дээд талд).</p><p><b>Мэдрэмж:</b> ажлын мужийн хоёр төгсгөлд мэдрэгчийн эсэргүүцэл R<sub>min</sub>, R<sub>max</sub> бол ΔU хамгийн их байх тогтмол резистор R₀ = √(R<sub>min</sub>·R<sub>max</sub>).</p>",
    safety: "Халаагч, чийдэнгийн бүрхүүл халуун байдаг — гараар бүү хүр. Хянагчийн аналог оролтод 5 В-оос их хүчдэл өгөхгүй. Резисторгүйгээр мэдрэгчийг 5 В ба GND-д шууд холбохгүй.",
    steps: ["Мэдрэгч, тогтмол резисторыг сонгож эхний хэмжилтийг бүртгэнэ", "Чийдэн/халаагчийн түвшинг өөрчилж 6-аас доошгүй цэгээр тохируулгын муруй байгуулна (эсвэл «Автомат тохируулга»)", "«Шугаман» графикаар γ (LDR) эсвэл B (NTC) коэффициентыг олно", "«Мэдрэмжийн шинжилгээ»-гээр хамгийн тохиромжтой R₀-ийг сонгоно", "Мэдрэгчийг дээд/доод талд сольж хариу урвуу болохыг ажиглана", "Нөгөө мэдрэгчээр туршилтаа давтана"],
    params: [
      { k: "typ", n: "Мэдрэгч", opts: [["ldr", "Фоторезистор (LDR) + чийдэн"], ["ntc", "NTC термистор + халаагч"]], v: "ldr" },
      { k: "pos", n: "Мэдрэгчийн байрлал", opts: [["top", "Дээд талд (5 В — мэдрэгч — A0 — R₀ — GND)"], ["bot", "Доод талд (5 В — R₀ — A0 — мэдрэгч — GND)"]], v: "top" },
      { k: "rf", n: "Тогтмол резистор R₀", min: 0, max: RF.length - 1, step: 1, v: 3, fmt: (i) => fmtR(RF[Math.round(i)]) },
      { k: "lv", n: "Чийдэн / халаагчийн түвшин", u: "%", min: 0, max: 100, step: 1, v: 30 },
      { k: "gr", n: "График", opts: [["cal", "Тохируулгын муруй U(E) / U(T)"], ["lin", "Шугаман: lg R–lg E / ln R–1/T"]], v: "cal" }, TS()],
    actions: [{ k: "rec", n: "Хэмжилт бүртгэх", icon: "plus", pri: true }, { k: "auto", n: "Автомат тохируулга", icon: "timer" }, { k: "sens", n: "Мэдрэмжийн шинжилгээ", icon: "check" }],
    chart: { x: "Гэрэлтүүлэг E, лк", y: "U_гар, В", type: "both", series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "Онолын муруй", c: "#2563eb" }] },
    cols: ["Мэдрэгч", "E, лк / T, °C", "R_мэдр, кОм", "R₀, кОм", "U_гар, В", "АЦХ", "R тооцсон, кОм"],
    view: { pos: [0.75, 6.9, 8.6], target: [0.75, 0.55, -0.25] },
    reset() { cal = []; lin = []; bn = 0; bi = 0; auto = null; last = null; did = new Set(); env = { E: Esrc(), T: Tsrc() }; layout(); chartMode(); X.result(null); X.act("auto", { on: false, n: "Автомат тохируулга" }); },
    onParam(k) {
      if (k === "typ") { cal = []; lin = []; env.T = 22; layout(); chartMode(); X.result(null); }
      else if (k === "pos" || k === "rf") { cal = []; layout(); chartMode(); }
      else if (k === "gr") chartMode();
      mon = 9; },
    onAction(k) {
      if (k === "rec") record();
      else if (k === "sens") sens();
      else if (k === "auto") { if (auto) { auto = null; X.act("auto", { on: false, n: "Автомат тохируулга" }); return; } cal = []; if (X.p.gr !== "cal") X.setParam("gr", "cal"); chartMode(); auto = { i: 0, w: 0 }; X.setParam("lv", 0); X.act("auto", { on: true, n: "Зогсоох" }); }
    },
    tick(dt) { const s = dt * X.p.ts;
      env.E += (Esrc() - env.E) * Math.min(1, s / 0.12); env.T += (Tsrc() - env.T) * Math.min(1, s / 6);
      if (auto) { auto.w += s; const ok = isL() ? auto.w > 0.5 : Math.abs(env.T - Tsrc()) < 0.35 && auto.w > 1;
        if (ok) { record(); auto.i++; auto.w = 0; if (auto.i > 10) { auto = null; X.act("auto", { on: false, n: "Автомат тохируулга" }); X.note("Тохируулга дууслаа — 11 цэг"); } else X.setParam("lv", auto.i * 10); } }
      if ((smp += s) >= 0.1) { smp = 0; buf[bi] = adc(Uo(Rs())); bi = (bi + 1) % NB; if (bn < NB) bn++; }
      const lv = X.p.lv / 100; bm.emissiveIntensity = 0.2 + lv * 2.8; beamM.opacity = lv * 0.16; poolM.opacity = lv * 0.45;
      if ((mon += dt) > 0.2) { mon = 0; draw(); const u = Uo(Rs()) + X.noise(0.0012); E.lcd(vm.scr, u.toFixed(3), "В", "DC 20V");
        ref.scr.set((c, W, H) => { c.fillStyle = "#7dffb2"; c.font = "700 20px ui-monospace, monospace"; c.textAlign = "left"; c.textBaseline = "middle"; c.fillText(isL() ? "ЛЮКСМЕТР" : "ТЕРМОМЕТР", 10, 18); c.font = "700 44px ui-monospace, monospace"; c.textAlign = "right"; c.fillText(isL() ? env.E.toFixed(0) + " lx" : env.T.toFixed(1) + " °C", W - 10, H * 0.64); });
        if ((fr = (fr + 1) % 3) === 0) lblS.set(`${isL() ? "LDR" : "NTC"}: ${fmtR(Rs())}`); }
    },
    read: () => { const rs = Rs(), u = Uo(rs), L1 = isL(), h = L1 ? env.E * 0.02 : 0.5, du = Math.abs(Uo(L1 ? Rl(env.E + h) : Rn(env.T + h)) - u) / h;
      return [[L1 ? "Гэрэлтүүлэг" : "Температур", L1 ? env.E.toFixed(0) : env.T.toFixed(1), L1 ? "лк" : "°C"], ["R мэдрэгч", fmtR(rs)], ["U_гар", u.toFixed(3), "В"], ["АЦХ (A0)", String(Math.floor(u * 1024 / 5))], ["Мэдрэмж", L1 ? (du * 1000).toFixed(2) : (du * 1000).toFixed(1), L1 ? "мВ/лк" : "мВ/°C"]]; },
    busy: () => !!auto,
    snap: () => ({ cal, lin, env, did: [...did], part }),
    load(s) { if (!s) return; cal = s.cal || []; lin = s.lin || []; env = s.env || env; did = new Set(s.did || []); if (s.part) Object.assign(part, s.part); layout(); chartMode(); },
  };
};

/* ======================= elx.autolight — Автомат гэрэлтүүлэг ======================= */
ELX.autolight = (X, K) => {
  const T = X.T, E = EK(X, K), L = E.lay(), H = 0.01, PL = 40, RF0 = 10000;
  // Диорама: зам, явган хүний зам, байшин, гудамжны гэрэл, тэнгэрийн дэвсгэр
  const dio = X.add(new T.Group(), 0.9, 0, -1.4); X.tag(dio, "Гудамжны загвар (масштаб 1:50)");
  dio.add(X.rbox(6.4, 0.14, 2.5, 0.04, "#475569", { r: 0.8 })); K.put(dio, X.box(6.3, 0.02, 0.9, "#4d7c0f", { r: 0.95 }), 0, 0.14, -0.75); K.put(dio, X.box(6.3, 0.04, 0.45, "#a8a29e", { r: 0.9 }), 0, 0.14, -0.1); K.put(dio, X.box(6.3, 0.02, 0.95, "#1f2937", { r: 0.9 }), 0, 0.14, 0.6);
  for (let i = 0; i < 9; i++) K.put(dio, X.box(0.36, 0.005, 0.05, "#f8fafc"), -2.9 + i * 0.72, 0.16, 0.6);
  const hs = K.put(dio, new T.Group(), -1.7, 0.16, -0.78); hs.add(X.box(1.5, 0.95, 0.75, "#fde68a", { r: 0.8 })); const roof = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 1.62, 3), X.mat("#b91c1c", { r: 0.7 })); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 2; roof.scale.set(1, 1, 0.8); K.put(hs, roof, 0, 1.18, 0);
  const winM = K.own("#1e293b", { e: "#ffcf6e", r: 0.3 }); for (const x of [-0.42, 0.42]) K.put(hs, new T.Mesh(new T.BoxGeometry(0.3, 0.3, 0.02), winM), x, 0.5, 0.385); K.put(hs, X.box(0.26, 0.55, 0.02, "#78350f"), 0, 0, 0.385); X.tag(hs, "Байшин");
  const tree = K.put(dio, new T.Group(), 2.6, 0.16, -0.8); tree.add(X.cyl(0.06, 0.08, 0.5, "#78350f")); K.put(tree, X.cyl(0.0, 0.45, 1.1, "#166534", { r: 0.9, seg: 12 }), 0, 0.45, 0); X.tag(tree, "Мод");
  const sl = K.put(dio, new T.Group(), 0.6, 0.18, -0.12); sl.add(X.cyl(0.1, 0.12, 0.08, "#475569")); sl.add(X.cyl(0.035, 0.05, 2.35, "#64748b", { m: 0.6, r: 0.35 }));
  sl.add(X.tube([[0, 2.3, 0], [0, 2.5, 0.1], [0, 2.52, 0.45], [0, 2.46, 0.7]], 0.03, "#64748b", { m: 0.6, r: 0.35 })); const lh = K.put(sl, new T.Group(), 0, 2.4, 0.78); lh.add(X.rbox(0.28, 0.08, 0.5, 0.03, "#334155", { r: 0.5 }));
  const lampM = K.own("#e5e7eb", { e: "#fff1c9", r: 0.3 }), lens = new T.Mesh(new T.PlaneGeometry(0.22, 0.42), lampM); lens.rotation.x = Math.PI / 2; K.put(lh, lens, 0, -0.005, 0);
  const pc = K.put(lh, new T.Group(), 0, 0.08, -0.16); pc.add(X.cyl(0.05, 0.05, 0.05, "#111827", { seg: 14 })); const pcd = X.sphere(0.045, K.own("#fef3c7", { op: 0.85, r: 0.1 }), { seg: 12 }); pcd.scale.y = 0.6; K.put(pc, pcd, 0, 0.05, 0); X.tag(pc, "Фото мэдрэгч (LDR) — тэнгэр рүү харсан");
  const cg = new T.ConeGeometry(1.0, 2.3, 30, 1, true); cg.translate(0, -1.15, 0); const beamM = K.basic("#fff1c9", 0, true), beam = K.put(lh, new T.Mesh(cg, beamM), 0, -0.02, 0); beam.renderOrder = 4;
  const poolM = K.basic("#fff1c9", 0, true), pool = new T.Mesh(new T.CircleGeometry(1.05, 36), poolM); pool.rotation.x = -Math.PI / 2; K.put(dio, pool, 0.6, 0.175, 0.62); X.tag(sl, "Гудамжны LED гэрэл 40 Вт (12 В)");
  const skyM = new T.MeshBasicMaterial({ color: X.col("#7dd3fc"), toneMapped: false }), sky = new T.Mesh(new T.PlaneGeometry(6.6, 3.3), skyM); K.put(dio, sky, 0, 1.8, -1.3); X.tag(sky, "Тэнгэр");
  const scv = document.createElement("canvas"); scv.width = 512; scv.height = 256; { const c = scv.getContext("2d"); for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${0.4 + Math.random() * 0.6})`; const r = Math.random() < 0.1 ? 1.6 : 0.9; c.beginPath(); c.arc(Math.random() * 512, Math.random() * 230, r, 0, TAU); c.fill(); } }
  const stTex = new T.CanvasTexture(scv); stTex.encoding = T.sRGBEncoding; const starM = new T.MeshBasicMaterial({ map: stTex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); K.put(dio, new T.Mesh(new T.PlaneGeometry(6.6, 3.3), starM), 0, 1.8, -1.29);
  const sun = K.put(dio, new T.Mesh(new T.SphereGeometry(0.22, 20, 14), K.own("#fde047", { e: "#ffd21f", ei: 2.2 })), 0, 0, -1.2), moon = K.put(dio, new T.Mesh(new T.SphereGeometry(0.15, 16, 12), K.own("#e2e8f0", { e: "#cbd5e1", ei: 1 })), 0, 0, -1.2);
  // Хэлхээ: туршилтын хавтан (0.72 масштаб), реле модуль, 12 В адаптер
  const B = K.bboard(); B.g.scale.setScalar(0.72); X.add(B.g, -1.75, 0, 1.3); X.tag(B.g, "Хэлхээ: LDR хуваагч, босгын потенциометр, LM393 харьцуулагч, транзистор");
  const rlg = X.add(new T.Group(), 1.35, 0, 1.25); rlg.add(X.box(0.9, 0.04, 0.62, "#1d4ed8", { r: 0.5 })); K.put(rlg, X.box(0.42, 0.34, 0.32, "#2563eb", { r: 0.4 }), -0.1, 0.04, 0); K.put(rlg, X.box(0.18, 0.16, 0.5, "#16a34a"), 0.32, 0.04, 0);
  const t2 = X.text("RELAY 5V", { w: 0.36, size: 40, color: "#e0f2fe" }); t2.rotation.x = -Math.PI / 2; K.put(rlg, t2, -0.1, 0.385, 0); const rlM = K.own("#450a0a", { e: "#ff3b30" }); K.put(rlg, new T.Mesh(new T.BoxGeometry(0.05, 0.03, 0.05), rlM), -0.36, 0.05, 0.22); X.tag(rlg, "Реле модуль: 5 В-ын ороомог 12 В-ын чийдэнг залгана");
  const ad = X.add(new T.Group(), 2.6, 0, 1.4); ad.add(X.rbox(0.7, 0.42, 0.95, 0.06, "#111827", { r: 0.5 })); const t3 = X.text("12 V  4 A", { w: 0.45, size: 40, color: "#cbd5e1" }); t3.rotation.x = -Math.PI / 2; K.put(ad, t3, 0, 0.425, 0); X.tag(ad, "12 В-ын тэжээлийн адаптер");
  const pot = new T.Group(); pot.add(X.box(0.26, 0.2, 0.24, "#1d4ed8", { r: 0.5 })); const screw = K.put(pot, new T.Group(), 0, 0.2, 0); screw.add(X.cyl(0.07, 0.07, 0.03, "#f8fafc", { seg: 16 })); K.put(screw, X.box(0.12, 0.012, 0.02, "#475569"), 0, 0.03, 0); X.tag(pot, "Босгын потенциометр 10 кОм (U_босго)");
  const chip = new T.Group(); chip.add(X.box(0.36, 0.1, 0.2, "#18181b", { r: 0.5 })); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) K.put(chip, X.box(0.025, 0.08, 0.04, "#c7ccd4", { m: 0.8 }), -0.12 + i * 0.08, -0.05, s * 0.12);
  const ct = X.text("LM393", { w: 0.24, size: 40, color: "#d4d4d8" }); ct.rotation.x = -Math.PI / 2; K.put(chip, ct, 0, 0.102, 0.02); X.tag(chip, "LM393 — харьцуулагч (компаратор)");
  const tr = new T.Group(); const trb = X.cyl(0.07, 0.07, 0.16, "#18181b", { seg: 18 }); trb.scale.z = 0.6; tr.add(trb); X.tag(tr, "BC547 — NPN транзистор (реле залгагч)");
  const term = new T.Group(); term.add(X.box(0.26, 0.17, 0.16, "#15803d", { r: 0.5 })); for (const x of [-0.06, 0.06]) K.put(term, X.cyl(0.035, 0.035, 0.02, "#c7ccd4", { m: 0.8, seg: 10 }), x, 0.17, 0); X.tag(term, "Клемм: LDR-ийн кабель");
  const pm = new T.Group(); pm.add(X.box(0.5, 0.06, 1.75, "#1e3a8a", { r: 0.5 })); K.put(pm, X.box(0.24, 0.22, 0.3, "#111827"), -0.05, 0.06, 0.55); K.put(pm, X.box(0.18, 0.1, 0.22, "#c7ccd4", { m: 0.7 }), -0.05, 0.06, -0.2); X.tag(pm, "5 В-ын тэжээлийн модуль");
  const rset = { f: K.resistor(0.64), h: K.resistor(0.64), p: K.resistor(0.64), b: K.resistor(0.64) }; rset.f.set(10000); rset.p.set(10000); rset.b.set(4700); X.tag(rset.f.g, "R₁ = 10 кОм (хуваагч)"); X.tag(rset.h.g, "R_г — гистерезисийн эерэг эргэх холбоо"); X.tag(rset.p.g, "Татах резистор 10 кОм"); X.tag(rset.b.g, "Базын резистор 4.7 кОм");
  const place = (o, col, row, y = 0) => { const p = B.hole(col, row); o.position.set(p[0], B.h + y, p[2]); B.g.add(o); };
  place(pot, 21, "c"); place(chip, 27.5, "e", 0.03); chip.position.z = 0; place(tr, 44, "e", 0.1); place(term, 16.5, "e"); place(pm, 1.5, "e"); pm.position.z = 0;
  E.resAt(B, rset.f, [8, "c"], [16, "c"]); E.resAt(B, rset.h, [28, "g"], [36, "g"]); E.resAt(B, rset.p, [26, "j"], [34, "j"]); E.resAt(B, rset.b, [36, "c"], [44, "c"]);
  const st0 = [];
  [[[8, "a"], [8, "+t"], "#dc2626"], [[17, "a"], [16, "-t"], "#111827"], [[20, "a"], [20, "+t"], "#dc2626"], [[22, "a"], [22, "-t"], "#111827"], [[21, "b"], [27, "h"], "#facc15"], [[16, "a"], [28, "i"], "#22c55e"],
   [[26, "a"], [26, "+t"], "#dc2626"], [[29, "j"], [30, "-b"], "#111827"], [[26, "g"], [36, "a"], "#f97316"], [[36, "i"], [26, "h"], "#a855f7"], [[34, "h"], [34, "+b"], "#dc2626"], [[57, "+t"], [57, "+b"], "#dc2626"], [[56, "-t"], [56, "-b"], "#111827"], [[45, "a"], [45, "-t"], "#111827"]]
    .forEach(([a, b, c]) => { const m = E.jumper(B, a, b, c); B.g.add(m); st0.push(m); });
  for (const [col, row] of [[43, "e"], [44, "e"], [45, "e"]]) { const p = B.hole(col, row); B.g.add(X.tube([[tr.position.x + (col - 44) * 0.03, B.h + 0.1, p[2]], [p[0], B.h + 0.05, p[2]], [p[0], B.h - 0.04, p[2]]], 0.01, "#b8bcc4", { m: 0.8, seg: 8 })); }
  const pcw = K.wpos(pc), pb = K.wpos(sl, [0.05, 0.1, 0.06]);
  X.g.add(X.tube([pcw, [pcw[0], pcw[1] - 0.1, pcw[2] - 0.3], K.wpos(sl, [0.05, 2.2, 0.06]), pb, [pb[0] - 0.4, 0.03, pb[2] + 1.6], [B.at(16.5, "e", 0.1)[0] + 0.3, 0.04, 2.3], B.at(16.5, "e", 0.12)], 0.016, "#111827", { seg: 60 }));
  const rl = K.wpos(rlg, [-0.42, 0.05, -0.15]); X.g.add(X.wire(B.at(43, "b", 0.02), rl, "#f97316", { sag: -0.2, r: 0.016 })); X.g.add(X.wire(B.at(50, "+t", 0.02), K.wpos(rlg, [-0.42, 0.05, -0.05]), "#dc2626", { sag: -0.25, r: 0.016 }));
  X.g.add(X.wire(K.wpos(ad, [-0.35, 0.2, 0]), K.wpos(rlg, [0.4, 0.12, 0.1]), "#111827", { sag: 0.1, r: 0.022 })); X.g.add(X.tube([K.wpos(rlg, [0.4, 0.12, -0.1]), [2.0, 0.05, 0.6], [1.9, 0.05, 0.0], [pb[0] + 0.2, 0.18, pb[2] + 0.2], [pb[0] + 0.05, 0.25, pb[2]]], 0.022, "#334155", { seg: 40 }));
  const M = X.monitor({ w: 2.7, h: 1.85 }); X.add(M.g, 5.6, 0, -0.5, -0.55); X.tag(M.g, "Харьцуулагчийн схем, утгууд");
  const lbl = X.label("", K.wpos(sl, [0, 2.75, 0.2]), { cls: "big" });
  const ph = Array.from({ length: 6 }, () => Math.random() * TAU), noiseC = (t) => 0.5 + 0.18 * Math.sin(t / 1300 + ph[0]) + 0.14 * Math.sin(t / 470 + ph[1]) + 0.1 * Math.sin(t / 170 + ph[2]) + 0.08 * Math.sin(t / 61 + ph[3]);
  const elev = (t) => 50 * Math.sin(TAU * (t / 3600 - 6.5) / 24);
  const Eamb = (t) => { const e = elev(t); let v = e >= 0 ? 400 + 70000 * Math.pow(Math.sin(e * D2R), 1.15) : 400 * Math.pow(10, e / 2.4); return Math.max(v, 0.3); };
  const R10 = 15000, GM = 0.75, Rl = (e) => R10 * Math.pow(Math.max(e, 0.01) / 10, -GM) * 1.5e6 / (R10 * Math.pow(Math.max(e, 0.01) / 10, -GM) + 1.5e6);
  const Eof = (u) => { const r = RF0 * u / Math.max(1e-6, 5 - u); return r >= 1.49e6 ? 0 : 10 * Math.pow((r * 1.5e6 / (1.5e6 - r)) / R10, -1 / GM); };
  let S = null, run = false, acc = 0, runs = [], bin = { on: 0, n: 0 }, mon = 0, swF = 0, did = new Set(), dusk = null;
  const D0 = 18.5 * 3600, D1 = (19 + 5 / 60) * 3600; // «бүрэнхий»-г удаан үзэх цонх 18:30–19:05
  // Шөнө дунд (00:00) хуваагчийн хүчдэл, харьцуулагч, реле, чийдэнгийн төлөв хоорондоо тохирно
  const mk = () => { const E0 = Eamb(0), R0 = Rl(E0), u0 = 5 * R0 / (R0 + RF0), on = u0 > uth() ? 1 : 0;
    return { t: 0, lnR: Math.log(R0), u: u0, cmp: on, relay: on, rd: 0, light: on, car: 0, carT: 0, sw: 0, onT: 0, Wh: 0, tOn: null, tOff: null, E: E0, Es: E0, first: true }; };
  const uth = () => 5 * X.p.pot / 100, uon = () => Math.min(4.98, uth() + X.p.hy / 2), uoff = () => Math.max(0.02, uth() - X.p.hy / 2);
  // E12 цувааны ойрын утга (дурын декад)
  const e12 = (x) => { const b = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82, 100], p = Math.pow(10, Math.floor(Math.log10(x)) - 1), m = x / p; return b.reduce((a, v) => (Math.abs(Math.log(v / m)) < Math.abs(Math.log(a / m)) ? v : a), 10) * p; };
  // Гистерезисийн резистор: ΔU ≈ 5 В·R_Тев/(R_Тев + R_г + R_тат); R_Тев = R_LDR ∥ R₁ босгын цэг дээр, R_тат = 10 кОм
  const rgOf = () => { const u = uth(), rl = RF0 * u / (5 - u), rth = rl * RF0 / (rl + RF0); return e12(Math.max(1000, rth * (5 / Math.max(0.05, X.p.hy) - 1) - 10000)); };
  function hyst() { const on = X.p.hy > 0.02; rset.h.g.visible = on; if (!on) return; const r = rgOf(); rset.h.set(r); X.tag(rset.h.g, `R_г ≈ ${fmtR(r)} — гистерезисийн эерэг эргэх холбоо (ΔU ≈ 5 В·R_Тев/(R_Тев + R_г + R_тат))`); }
  function stepS(s) { const t = s.t; let e = Eamb(t) * (1 - X.p.cl / 100 * 0.8 * clamp(noiseC(t) + 0.1 * Math.sin(t / 9 + ph[4]) * X.p.cl / 100, 0, 1));
    if (X.p.car) { if (s.car > 0) { s.car -= H; e += 80; } else if (Eamb(t) < 50 && Math.random() < H / 420) s.car = 2.5; }
    s.E = e; const es = e + (X.p.fb ? 45 * s.light : 0); s.Es = es; const tg = Math.log(Rl(es)), tau = tg < s.lnR ? 0.03 : 0.35; s.lnR += (tg - s.lnR) * Math.min(1, H / tau);
    const R = Math.exp(s.lnR); s.u = 5 * R / (R + RF0) + X.noise(0.002);
    if (s.first) { s.cmp = s.u > uth() ? 1 : 0; s.relay = s.cmp; s.light = s.cmp; s.first = false; }
    if (!s.cmp && s.u > uon()) s.cmp = 1; else if (s.cmp && s.u < uoff()) s.cmp = 0;
    if (s.cmp !== s.relay) { s.rd += H; if (s.rd >= 0.012) { s.relay = s.cmp; s.rd = 0; s.sw++; swF++; const hh = t / 3600; if (s.relay && (s.tOn == null || (hh > 12 && s.tOn < 12))) s.tOn = hh; if (!s.relay && s.tOff == null && hh < 12) s.tOff = hh; } } else s.rd = 0;
    s.light += (s.relay - s.light) * Math.min(1, H / 0.15); if (s.relay) { s.onT += H; s.Wh += PL * H / 3600; } bin.on += s.relay; bin.n++; s.t += H; }
  function finish() { run = false; X.act("run", { n: "Өдрийг эхлүүлэх", icon: "play", on: false }); const s = S, hy = X.p.hy, timer = PL * 13;
    X.row([`${uth().toFixed(2)} (≈${Eof(uth()).toFixed(0)} лк)`, hy, X.p.fb ? "тийм" : "үгүй", X.p.cl, s.tOff != null ? hm(s.tOff) : "—", s.tOn != null ? hm(s.tOn) : "—", +(s.onT / 3600).toFixed(2), s.sw, +s.Wh.toFixed(0)]);
    runs.push({ sw: s.sw, fb: X.p.fb, hy }); did.add(X.p.fb ? (hy > 0.05 ? (s.sw <= 4 ? "stable" : "fbh") : s.sw > 20 ? "flick" : "fb0") : "nofb"); X.step(0);
    const oh = s.onT / 3600; if (oh > 10.5 && oh < 13.5) X.step(1); if (did.has("flick")) X.step(2); if (did.has("flick") && did.has("stable")) X.step(3); if (X.p.cl >= 50 || X.p.car) X.step(4); X.step(5);
    X.result(`Өдрийн дүн: чийдэн <b>${oh.toFixed(1)} цаг</b> асаалттай, реле <b>${s.sw} удаа</b> шилжив, зарцуулсан энерги <b>${s.Wh.toFixed(0)} Вт·ц</b> (тогтмол таймер 18:00–07:00: ${timer} Вт·ц → ${s.Wh <= timer ? "хэмнэлт " + (100 * (1 - s.Wh / timer)).toFixed(0) + " %" : "илүү " + (100 * (s.Wh / timer - 1)).toFixed(0) + " %"}). ${s.sw > 20 ? "<b>Анивчилт:</b> " + (X.p.fb ? "чийдэнгийн өөрийн гэрэл мэдрэгчид тусаж, асмагц U босгоос доош унаж унтардаг — гистерезис (ΔU) нэмнэ." : "үүл, машины гэрэл босгын ойролцоо хэлбэлзэл үүсгэв — гистерезис нэмнэ.") : hy > 0.05 ? "Гистерезис (асах ба унтрах босгын ялгаа) нь бүрэнхийн үед хэлбэлзлийг дарж, нэг удаа л шилжүүлэв." : "Гистерезисгүй үед босгын ойролцоо шуугиан, эргэх холбоо анивчилт үүсгэж болно."}`, s.sw > 20); draw(); }
  function lines() { X.chartCfg({ lines: X.p.hy > 0.02 ? [{ y: uon(), n: "асах", c: "#e11d48" }, { y: uoff(), n: "унтрах", c: "#16a34a" }] : [{ y: uth(), n: "босго", c: "#e11d48" }] }); }
  function home() { S = mk(); run = false; acc = 0; dusk = null; bin = { on: 0, n: 0 }; X.plotClear(); lines(); hyst(); visual(1); draw(); X.act("run", { n: "Өдрийг эхлүүлэх", icon: "play", on: false }); }
  function visual(dt) { const s = S, h = s.t / 3600, e = elev(s.t), day = clamp((e + 8) / 20, 0, 1), fl = swF > 1;
    skyM.color.copy(X.col("#0b1530")).lerp(X.col(e > -3 && e < 8 ? "#fb923c" : "#7dd3fc"), day); starM.opacity = (1 - day) * 0.9;
    const a = Math.PI * (h - 6.5) / 12; sun.position.set(-3.0 * Math.cos(a), 0.3 + 2.8 * Math.sin(a), -1.2); sun.visible = sun.position.y > 0.25;
    const b = Math.PI * (((h + 12) % 24) - 6.5) / 12; moon.position.set(-2.8 * Math.cos(b), 0.3 + 2.4 * Math.sin(b), -1.2); moon.visible = moon.position.y > 0.25 && !sun.visible;
    const lv = fl ? (Math.random() < 0.5 ? 1 : 0.15) : s.light; lampM.emissiveIntensity = lv * 3; beamM.opacity = lv * 0.14; poolM.opacity = lv * 0.5; rlM.emissiveIntensity = s.relay ? 2.2 : 0;
    winM.emissiveIntensity = (h > 18.3 && h < 23.2) || (h > 6.2 && h < 7.5) ? 1.4 : 0; screw.rotation.y = -(X.p.pot / 100) * 4.7 + 2.35; swF = 0; }
  function draw() { const s = S; K.mon(M, (c, W, Hh) => {
    txt(c, "ХАРЬЦУУЛАГЧ (LM393)", 26, 36, 26, "#fdba74", "left", 800); mono(c, hm(s.t / 3600), W - 26, 38, 40, "#fde68a", "right");
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 3; c.beginPath(); c.moveTo(90, 90); c.lineTo(90, 116); c.moveTo(90, 176); c.lineTo(90, 206); c.moveTo(90, 266); c.lineTo(90, 290); c.stroke(); c.strokeRect(74, 116, 32, 60); txt(c, "10к", 118, 146, 20, "#94a3b8");
    c.strokeRect(74, 206, 32, 60); c.beginPath(); c.moveTo(60, 196); c.lineTo(84, 214); c.moveTo(60, 214); c.lineTo(80, 226); c.stroke(); txt(c, "LDR", 118, 236, 20, "#fde68a"); txt(c, "+5 В", 90, 78, 18, "#f87171", "center"); txt(c, "GND", 90, 304, 18, "#94a3b8", "center");
    c.beginPath(); c.moveTo(90, 191); c.lineTo(300, 191); c.moveTo(250, 120); c.lineTo(250, 159); c.lineTo(300, 159); c.stroke(); c.strokeRect(234, 70, 32, 50); txt(c, `U_б = ${uth().toFixed(2)} В`, 200, 60, 20, "#7dd3fc", "center");
    c.beginPath(); c.moveTo(300, 130); c.lineTo(300, 220); c.lineTo(390, 175); c.closePath(); c.stroke(); txt(c, "+", 312, 191, 22, "#e2e8f0"); txt(c, "−", 312, 159, 22, "#e2e8f0");
    c.beginPath(); c.moveTo(390, 175); c.lineTo(450, 175); c.stroke(); txt(c, `U = ${s.u.toFixed(2)} В`, 150, 191 + 24, 20, "#a7f3d0");
    if (X.p.hy > 0.02) { c.setLineDash([]); c.beginPath(); c.moveTo(420, 175); c.lineTo(420, 250); c.lineTo(250, 250); c.lineTo(250, 191); c.stroke(); c.strokeRect(310, 238, 60, 24); txt(c, "R_г ≈ " + fmtR(rgOf()), 340, 276, 18, "#94a3b8", "center"); }
    c.fillStyle = s.cmp ? "#22c55e" : "#334155"; c.beginPath(); c.arc(470, 175, 18, 0, TAU); c.fill(); txt(c, s.cmp ? "OUT=1" : "OUT=0", 470, 215, 18, "#cbd5e1", "center");
    c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(488, 175); c.lineTo(540, 175); c.stroke(); c.strokeRect(540, 150, 80, 50); txt(c, "реле", 580, 176, 20, s.relay ? "#4ade80" : "#94a3b8", "center");
    const lc = s.light > 0.5 ? "#fde047" : "#475569"; c.fillStyle = lc; c.beginPath(); c.arc(700, 175, 34, 0, TAU); c.fill(); txt(c, "40 Вт", 700, 230, 20, "#cbd5e1", "center"); c.strokeStyle = "#e2e8f0"; c.beginPath(); c.moveTo(620, 175); c.lineTo(666, 175); c.stroke();
    c.fillStyle = "#111c33"; c.fillRect(0, 320, W, Hh - 320);
    mono(c, `E гадна = ${s.E < 10 ? s.E.toFixed(1) : s.E.toFixed(0)} лк   (мэдрэгчид ${s.Es < 10 ? s.Es.toFixed(1) : s.Es.toFixed(0)} лк)`, 26, 356, 24, "#a7f3d0");
    mono(c, X.p.hy > 0.02 ? `асах: U > ${uon().toFixed(2)} В (≈${Eof(uon()).toFixed(0)} лк)  унтрах: U < ${uoff().toFixed(2)} В (≈${Eof(uoff()).toFixed(0)} лк)` : `босго: ${uth().toFixed(2)} В (≈${Eof(uth()).toFixed(0)} лк) — гистерезисгүй`, 26, 396, 21, "#fde68a");
    mono(c, `асаалттай ${(s.onT / 3600).toFixed(2)} ц   шилжилт ${s.sw}   ${s.Wh.toFixed(0)} Вт·ц`, 26, 436, 24, "#e2e8f0");
    txt(c, s.relay ? "ЧИЙДЭН АСААЛТТАЙ" : "ЧИЙДЭН УНТАРСАН", 26, Hh - 30, 28, s.relay ? "#fde047" : "#94a3b8", "left", 800); }); }
  return {
    title: "Харанхуйд асдаг автомат гэрэлтүүлэг",
    goal: "Фоторезисторын хүчдэл хуваагч, босгын потенциометр, харьцуулагч (LM393) ба транзистор-релеэр гудамжны гэрлийг харанхуй болоход автоматаар асааж, үүрээр унтраах; босго ба гистерезисийн нөлөөг, анивчилт үүсэх шалтгааныг, асаалттай хугацаа ба эрчим хүчийг судлах.",
    kit: ["Фоторезистор GL5528 (гэрлийн мэдрэгч), резистор 10 кОм", "Потенциометр 10 кОм (босго), LM393 харьцуулагч", "Гистерезисийн резистор, татах резистор, BC547 транзистор", "5 В-ын реле модуль, 12 В адаптер, 40 Вт LED гудамжны гэрэл", "Туршилтын хавтан, 5 В тэжээлийн модуль", "Гудамжны загвар (байшин, зам, тэнгэр)"],
    theory: "<p><b>Хуваагч:</b> LDR доод талд: U = 5·R<sub>LDR</sub>/(R<sub>LDR</sub> + 10 кОм) — харанхуйд R<sub>LDR</sub> өсөж U ихэснэ.</p><p><b>Харьцуулагч:</b> U<sub>+</sub> &gt; U<sub>−</sub> бол гаралт 1 (реле, чийдэн асна). U<sub>−</sub> = U<sub>босго</sub> — потенциометрээр тохируулна.</p><p><b>Гистерезис (Шмиттийн триггер):</b> гаралтаас эерэг оролт руу R<sub>г</sub> резистор холбоход асах ба унтрах босго ялгаатай болно: U<sub>асах</sub> = U<sub>б</sub> + ΔU/2, U<sub>унтрах</sub> = U<sub>б</sub> − ΔU/2. Ингэснээр босгын ойролцоох шуугиан, үүл, чийдэнгийн өөрийн ойсон гэрэл анивчилт үүсгэхгүй. ΔU ≈ 5 В·R<sub>Тев</sub>/(R<sub>Тев</sub> + R<sub>г</sub> + R<sub>тат</sub>) — R<sub>г</sub> бага байх тусам ΔU их (R<sub>Тев</sub> — хуваагчийн эквивалент эсэргүүцэл, R<sub>тат</sub> = 10 кОм).</p><p><b>Энерги:</b> W = P·t; 40 Вт × 12 ц = 480 Вт·ц. Гудамжны гэрэл ихэвчлэн 10–30 лк-д асаж, 20–70 лк-д унтардаг.</p><p>Гадна гэрэлтүүлэг: нартай өдөр 10–70 мянган лк, нар жаргахад ≈ 400 лк, иргэний бүрэнхий дуусахад ≈ 1–3 лк.</p>",
    safety: "220 В-ын гэрлийг зөвхөн тусгаарлагдсан реле модулиар, мэргэжилтний хяналттайгаар холбоно. Энэ загварт аюулгүй 12 В ашиглав. Реле ороомогт зэрэгцээ диод (эсвэл бэлэн модуль) заавал байна.",
    steps: ["«Өдрийг эхлүүлэх» дарж 24 цагийн туршид чийдэн хэзээ асаж, унтрахыг ажиглана", "Потенциометрээр босгыг тааруулж чийдэнг 11–13 цаг асаалттай болгоно", "«Чийдэнгийн гэрэл мэдрэгчид тусна»-г асааж гистерезисгүй (ΔU = 0) үед анивчилтыг (>20 шилжилт) ажиглана", "Гистерезисийг нэмж эргэх холбоотой ч ≤ 4 шилжилттэй тогтвортой ажиллуулна", "Үүлшилт, машины гэрлийн нөлөөг шалгана", "Энергийн зарцуулалтыг тогтмол таймертай харьцуулна"],
    params: [
      { k: "pot", n: "Босгын потенциометр", u: "%", min: 5, max: 95, step: 1, v: 47 }, { k: "hy", n: "Гистерезис ΔU", u: "В", min: 0, max: 1.5, step: 0.05, v: 0 },
      { k: "fb", n: "Чийдэнгийн гэрэл мэдрэгчид тусна", bool: true, v: false }, { k: "cl", n: "Үүлшилт", u: "%", min: 0, max: 100, step: 5, v: 20 }, { k: "car", n: "Шөнө машины гэрэл тусна", bool: true, v: false },
      { k: "spd", n: "Симуляцийн хурд", opts: [[1800, "×1800 (өдөр ≈ 48 с)"], [600, "×600"], [120, "×120"], [30, "×30 (бүрэнхийг нарийвчлах)"]], v: 1800 }],
    actions: [{ k: "run", n: "Өдрийг эхлүүлэх", pri: true }, { k: "dusk", n: "Бүрэнхий рүү (18:30–19:05, ×120)", icon: "timer" }],
    chart: { x: "Цаг", y: "U, В", xr: [0, 24], yr: [0, 5], series: [{ n: "U (LDR хуваагч)", c: "#2563eb" }, { n: "Чийдэн (асаалттай = 5)", c: "#f59e0b" }] },
    cols: ["Босго, В", "ΔU, В", "Эргэх холбоо", "Үүл, %", "Унтарсан", "Асасан", "Асаалттай, ц", "Шилжилт", "Энерги, Вт·ц"],
    view: { pos: [1.1, 6.0, 9.4], target: [1.1, 0.9, -0.4] },
    reset() { runs = []; did = new Set(); home(); X.result(null); },
    onParam(k) { if (k === "pot" || k === "hy") { lines(); hyst(); } if (!run) { visual(0); draw(); } },
    onAction(k) {
      if (k === "dusk") { if (!S || S.t >= D1) { S = mk(); acc = 0; bin = { on: 0, n: 0 }; X.plotClear(); lines(); X.result(null); }
        dusk = { prev: dusk ? dusk.prev : X.p.spd, slow: false }; run = true; X.act("run", { n: "Түр зогсоох", icon: "pause", on: true }); return; }
      if (run) { run = false; X.act("run", { n: "Үргэлжлүүлэх", icon: "play", on: false }); return; }
      if (S.t >= 86400 || S.t === 0) { S = mk(); dusk = null; X.plotClear(); lines(); }
      run = true; X.result(null); X.act("run", { n: "Түр зогсоох", icon: "pause", on: true }); },
    tick(dt) {
      if (run) { const ff = !!dusk && S.t < D0, lim = ff ? D0 : 86400; acc += dt * (ff ? 7200 : X.p.spd); let n = Math.min(12000, Math.floor(acc / H)); acc -= n * H; if (n >= 12000) acc = 0;
        while (n-- > 0 && S.t < lim) { stepS(S); if (bin.n >= 18000 || (X.p.spd <= 120 && bin.n >= 3000)) { const hh = S.t / 3600; X.plot(0, +hh.toFixed(3), +S.u.toFixed(3)); X.plot(1, +hh.toFixed(3), +(5 * bin.on / bin.n).toFixed(2)); bin = { on: 0, n: 0 }; } }
        if (dusk) { if (!dusk.slow && S.t >= D0) { dusk.slow = true; acc = 0; X.setParam("spd", 120); } else if (dusk.slow && S.t >= D1) { if (X.p.spd === 120) X.setParam("spd", dusk.prev); dusk = null; } }
        if (S.t >= 86400) finish(); }
      visual(dt); if ((mon += dt) > 0.2) { mon = 0; draw(); lbl.set(`${hm(S.t / 3600)} · ${S.E < 10 ? S.E.toFixed(1) : S.E.toFixed(0)} лк`); }
    },
    read: () => { const s = S; return [["Цаг", hm(s.t / 3600)], ["Гадна гэрэлтүүлэг", s.E < 10 ? s.E.toFixed(1) : s.E.toFixed(0), "лк"], ["U (хуваагч)", s.u.toFixed(2), "В"], ["Босго асах / унтрах", `${uon().toFixed(2)} / ${uoff().toFixed(2)}`, "В"], ["Чийдэн", s.relay ? "асаалттай" : "унтарсан"], ["Шилжилт", String(s.sw)], ["Энерги", s.Wh.toFixed(0), "Вт·ц"]]; },
    busy: () => run,
    snap: () => ({ S, run, did: [...did] }),
    load(s) { if (!s || !s.S) return; S = s.S; run = !!s.run; did = new Set(s.did || []); dusk = null; hyst(); lines(); X.act("run", run ? { n: "Түр зогсоох", icon: "pause", on: true } : { n: "Өдрийг эхлүүлэх", icon: "play", on: false }); draw(); },
  };
};

/* ======================= elx.alarm — Дохиоллын систем ======================= */
ELX.alarm = (X, K) => {
  const T = X.T, SN = ["ХАМГААЛАЛТГҮЙ", "ГАРАХ САТААЛ", "ХАМГААЛАЛТТАЙ", "ОРОХ САТААЛ", "ДОХИО!"], SC = ["#15803d", "#0e7490", "#b45309", "#c2410c", "#dc2626"];
  const PB = { hum: [1.0, 0.25], cat: [0.3, 0.1], dog: [0.55, 0.15] };
  // Загвар өрөө (1:20): шал, хана, хаалга, цонх
  const rm = X.add(new T.Group(), -0.9, 0, -0.35), P = (o, x, y, z) => K.put(rm, o, x, y, z), FY = 0.1, HW = 2.2, ZB = -1.5, wc = "#f1ebe0";
  X.tag(P(X.box(6.3, FY, 3.15, "#c9b08a", { r: 0.85 }), 0, 0, 0), "Загвар өрөөний шал (1:20)"); P(X.box(2.2, 0.012, 1.4, "#7c9a92", { r: 0.95 }), -0.6, FY, 0.2);
  const wb = (xa, xb, ya, yb) => P(X.box(xb - xa, yb - ya, 0.12, wc, { r: 0.85 }), (xa + xb) / 2, FY + ya, ZB);
  wb(-3.15, -2.3, 0, HW); wb(-2.3, -1.3, 1.9, HW); wb(-1.3, 0.6, 0, HW); wb(0.6, 1.9, 0, 0.85); wb(0.6, 1.9, 1.85, HW); wb(1.9, 3.15, 0, HW);
  X.tag(P(X.box(0.12, HW, 3.1, wc, { r: 0.85 }), -3.1, FY, 0.06), "Өрөөний хана");
  const door = P(new T.Group(), -2.3, FY, ZB); { const d = X.box(1.0, 1.88, 0.06, "#92400e", { r: 0.6 }); d.geometry.translate(0.5, 0, 0); door.add(d); K.put(door, X.sphere(0.045, "#facc15", { m: 0.8, seg: 10 }), 0.88, 0.95, 0.06); K.put(door, X.box(0.14, 0.05, 0.04, "#f8fafc"), 0.9, 1.8, 0.05); } X.tag(door, "Гадна хаалга — дээд буланд соронз");
  X.tag(P(X.box(0.18, 0.06, 0.05, "#f8fafc"), -1.42, FY + 1.94, ZB + 0.08), "Хаалганы геркон (соронзон контакт): соронз ойртоход хаалттай");
  for (const [x, y, w, h] of [[1.25, 0.85, 1.36, 0.05], [1.25, 1.82, 1.36, 0.05], [0.62, 0.85, 0.05, 1.0], [1.88, 0.85, 0.05, 1.0]]) P(X.box(w, h, 0.14, "#e5e7eb"), x, FY + y, ZB);
  const sash = P(new T.Group(), 1.25, FY + 0.88, ZB + 0.02); sash.add(X.box(1.24, 0.94, 0.04, K.own("#bfdbfe", { op: 0.35, r: 0.05 }))); for (const [x, w] of [[-0.6, 0.05], [0.6, 0.05]]) K.put(sash, X.box(w, 0.94, 0.06, "#f8fafc"), x, 0, 0); K.put(sash, X.box(1.24, 0.05, 0.06, "#f8fafc"), 0, 0.89, 0); K.put(sash, X.box(0.1, 0.05, 0.04, "#f8fafc"), 0.5, 0.86, 0.04); X.tag(sash, "Цонх — геркон, соронзтой");
  X.tag(P(X.box(0.16, 0.06, 0.05, "#f8fafc"), 1.75, FY + 1.86, ZB + 0.08), "Цонхны геркон");
  // PIR, гарын самбар, дуут дохио
  const pir = P(new T.Group(), 2.85, FY + 2.0, ZB + 0.1); pir.rotation.y = -0.55; pir.add(X.rbox(0.26, 0.3, 0.14, 0.04, "#f8fafc", { r: 0.5 })); const lensD = X.sphere(0.09, "#e2e8f0", { seg: 16 }); lensD.scale.z = 0.6; K.put(pir, lensD, 0, 0.15, 0.08); const pirM = K.own("#450a0a", { e: "#ff2d2d" }); K.put(pir, new T.Mesh(new T.SphereGeometry(0.02, 8, 6), pirM), 0.08, 0.25, 0.08); X.tag(pir, "PIR хөдөлгөөний мэдрэгч — хүний биеийн дулааны (8–14 мкм) цацрагийн өөрчлөлтийг илрүүлнэ");
  const fanM = K.basic("#ef4444", 0.06, true), fan = new T.Mesh(new T.CircleGeometry(3.0, 28, Math.PI * 0.9, Math.PI * 0.62), fanM); fan.rotation.x = -Math.PI / 2; P(fan, 2.85, FY + 0.012, ZB + 0.15); fan.renderOrder = 3;
  const kp = P(new T.Group(), -0.95, FY + 1.05, ZB + 0.07); kp.add(X.rbox(0.44, 0.62, 0.05, 0.03, "#e5e7eb", { r: 0.5 })); X.tag(kp, "Гарын самбар: 4 оронтой код (зөв код — 1234)");
  const kcv = document.createElement("canvas"); kcv.width = 192; kcv.height = 256; { const c = kcv.getContext("2d"); c.fillStyle = "#cbd5e1"; c.fillRect(0, 0, 192, 256); c.font = "800 30px Manrope, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
    "123456789*0#".split("").forEach((ch, i) => { const x = 36 + (i % 3) * 60, y = 34 + Math.floor(i / 3) * 62; c.fillStyle = "#334155"; rrect(c, x - 26, y - 25, 52, 50, 9); c.fill(); c.fillStyle = "#f8fafc"; c.fillText(ch, x, y + 1); }); }
  const ktex = new T.CanvasTexture(kcv); ktex.encoding = T.sRGBEncoding; K.put(kp, new T.Mesh(new T.PlaneGeometry(0.36, 0.48), new T.MeshStandardMaterial({ map: ktex, roughness: 0.6 })), 0, 0.26, 0.052);
  const keyM = K.basic("#fde047", 0, true), keyHi = K.put(kp, new T.Mesh(new T.PlaneGeometry(0.105, 0.1), keyM), 0, 0.3, 0.056);
  const kscr = X.screen(0.36, 0.09, { px: 256, bg: "#0f1d16", fg: "#7dffb2" }); K.put(kp, kscr.mesh, 0, 0.555, 0.053);
  const kled = [0, 1].map((i) => { const m = K.own(i ? "#450a0a" : "#052e16", { e: i ? "#ff3b30" : "#22c55e" }); K.put(kp, new T.Mesh(new T.SphereGeometry(0.018, 8, 6), m), -0.16 + i * 0.32, 0.555, 0.06); return m; });
  const sir = P(new T.Group(), -3.02, FY + 1.95, -0.25); sir.rotation.z = -Math.PI / 2; sir.add(X.box(0.3, 0.1, 0.3, "#1f2937")); const sirM = K.own("#7f1d1d", { e: "#ff2d2d", r: 0.3 }); K.put(sir, new T.Mesh(new T.SphereGeometry(0.13, 16, 10, 0, TAU, 0, Math.PI / 2), sirM), 0, 0.1, 0); X.tag(sir, "Сирен, анивчдаг гэрэл (дохио)");
  const sirR = K.rings(K.put(sir, new T.Group(), 0, 0.3, 0), "#ef4444", 3, 0.18); sirR.rotX = 0;
  // Хянагчийн тавиур: хянагч, буззер, LED
  const cab = P(new T.Group(), 2.35, FY, 0.55); cab.add(X.rbox(1.2, 0.5, 0.75, 0.04, "#f8fafc", { r: 0.6 })); X.tag(cab, "Дохиоллын төв: хянагч, буззер, LED");
  const C = K.ctrl(); C.g.scale.setScalar(1.25); K.put(cab, C.g, -0.2, 0.5, 0); C.mp.emissiveIntensity = 1.8; C.g.rotation.y = Math.PI / 2;
  const bz = K.put(cab, new T.Group(), 0.38, 0.5, -0.12); bz.add(X.cyl(0.1, 0.1, 0.1, "#111827", { seg: 20 })); K.put(bz, X.cyl(0.02, 0.02, 0.102, "#4b5563", { seg: 8 }), 0, 0, 0); X.tag(bz, "Пьезо буззер (дуут дохио) — дууг цагиргаар дүрсэлнэ");
  const bzR = K.rings(K.put(bz, new T.Group(), 0, 0.14, 0), "#f59e0b", 3, 0.08); bz.children[bz.children.length - 1].rotation.x = -Math.PI / 2;
  const ledG = K.led("#22c55e", 0.7), ledR = K.led("#ef4444", 0.7); K.put(cab, ledG.g, 0.3, 0.55, 0.18); K.put(cab, ledR.g, 0.46, 0.55, 0.18); X.tag(ledG.g, "Ногоон LED — хамгаалалтгүй"); X.tag(ledR.g, "Улаан LED — хамгаалалттай / дохио");
  const wireC = "#64748b"; [[[-1.42, FY + 1.97, ZB + 0.1], [-1.4, FY + 2.12, ZB + 0.1], [1.6, FY + 2.12, ZB + 0.1], [2.95, FY + 2.12, ZB + 0.12], [3.05, FY + 1.0, ZB + 0.3], [2.9, FY + 0.5, 0.2]], [[1.75, FY + 1.89, ZB + 0.1], [1.9, FY + 2.08, ZB + 0.12]], [[2.85, FY + 1.85, ZB + 0.12], [2.98, FY + 1.6, ZB + 0.2]], [[-0.95, FY + 1.36, ZB + 0.07], [-0.95, FY + 2.1, ZB + 0.1]], [[-3.0, FY + 1.95, -0.25], [-3.0, FY + 2.12, -1.0], [-2.6, FY + 2.12, ZB + 0.1]]]
    .forEach((p) => rm.add(X.tube(p, 0.015, wireC, { seg: 30 })));
  const man = P(K.pawn("#2563eb", 1.15), -1.8, FY, -2.4); X.tag(man, "Хүн");
  const pet = P(new T.Group(), -2.4, FY, 0.75), dogG = K.put(pet, new T.Group()), catG = K.put(pet, new T.Group());
  { const b = K.cylX(0.1, 0.42, "#a16207", { r: 0.8 }); K.put(dogG, b, 0, 0.2, 0); K.put(dogG, X.sphere(0.09, "#a16207", { seg: 12 }), 0.25, 0.3, 0); K.put(dogG, X.box(0.06, 0.06, 0.1, "#78350f"), 0.33, 0.28, 0); for (const [x, z] of [[-0.15, -0.06], [-0.15, 0.06], [0.13, -0.06], [0.13, 0.06]]) K.put(dogG, X.cyl(0.025, 0.025, 0.16, "#78350f", { seg: 8 }), x, 0, z); const tl0 = K.put(dogG, K.cylX(0.015, 0.16, "#78350f"), -0.27, 0.27, 0); tl0.rotation.z = -0.5; }
  { K.put(catG, K.cylX(0.065, 0.28, "#9ca3af", { r: 0.85 }), 0, 0.13, 0); K.put(catG, X.sphere(0.06, "#9ca3af", { seg: 12 }), 0.17, 0.2, 0); for (const z of [-0.03, 0.03]) K.put(catG, X.cyl(0, 0.022, 0.05, "#6b7280", { seg: 8 }), 0.17, 0.245, z);
    for (const [x, z] of [[-0.1, -0.04], [-0.1, 0.04], [0.09, -0.04], [0.09, 0.04]]) K.put(catG, X.cyl(0.016, 0.016, 0.1, "#6b7280", { seg: 8 }), x, 0, z); catG.add(X.tube([[-0.13, 0.15, 0], [-0.2, 0.2, 0], [-0.22, 0.3, 0], [-0.18, 0.36, 0]], 0.012, "#6b7280", { seg: 16 })); }
  const petShape = () => { const dog = X.p.pet === "dog"; dogG.visible = dog; catG.visible = !dog; X.tag(pet, dog ? "Тэжээвэр амьтан: нохой (≈ 15 кг)" : "Тэжээвэр амьтан: муур (≈ 4 кг)"); };
  const M = X.monitor({ w: 2.75, h: 1.88 }); X.add(M.g, 4.0, 0, -1.1, -0.45); X.tag(M.g, "Төлөвийн диаграм (төгсгөлөг автомат)");
  const lbl = X.label("", [-0.95 - 0.9, FY + 2.55, ZB - 0.35], { cls: "big" });
  let S = null, scen = null, keyQ = [], trs = -1, tl = [], pirD = null, mon = 0, did = new Set(), hold = 0;
  const mk = () => ({ t: 0, st: 0, tm: 0, door: 0, win: 0, pir: 0, pirT: 0, wrong: 0, memo: 0, chime: 0, inside: false, dA: 0, wA: 0, entered: "" });
  const sens = () => X.p.sens, thr = () => 1.6 / Math.pow(1.22, sens() - 1);
  const amp = (who) => { const [m, sd] = PB[who]; return Math.max(0, m + X.noise(sd)) * (X.p.imm ? (who === "hum" ? 0.95 : 0.55) : 1); };
  const outs = () => { const s = S; return s.st === 4 ? "сирен + буззер" : s.st === 3 ? "буззер 4 Гц" : s.st === 1 ? "буззер 1 Гц" : s.st === 2 ? "улаан LED" : "ногоон LED"; };
  const TR = [["Хамгаалалтгүй", "зөв код", "Гарах саатал", "буззер 1 Гц"], ["Гарах саатал", "хугацаа дуусав, хаалга ба цонх хаалттай", "Хамгаалалттай", "улаан LED"], ["Гарах саатал", "хугацаа дуусав, хаалга/цонх нээлттэй", "Хамгаалалтгүй", "алдааны дохио"], ["Хамгаалалттай", "хаалга нээгдэв", "Орох саатал", "буззер 4 Гц"],
    ["Хамгаалалттай", "цонх нээгдэв эсвэл PIR", "ДОХИО", "сирен"], ["Орох саатал", "зөв код", "Хамгаалалтгүй", "—"], ["Орох саатал", "хугацаа дуусав", "ДОХИО", "сирен"], ["ДОХИО", "зөв код", "Хамгаалалтгүй", "—"], ["ДОХИО", "сирений хугацаа дуусав", "Хамгаалалттай", "санах ойд тэмдэглэнэ"], ["Гарах/хамг./орох", "3 удаа буруу код", "ДОХИО", "сирен"]];
  function table() { X.ui(`<div style="font-size:12.5px;line-height:1.35"><b>Логик хүснэгт (шилжилтийн дүрэм)</b><table style="width:100%;border-collapse:collapse;margin-top:6px">${["Төлөв", "Нөхцөл", "Дараах төлөв", "Гаралт"].map((h) => `<th style="text-align:left;padding:3px 4px;border-bottom:1px solid #cbd5e1">${h}</th>`).join("")}${TR.map((r, i) => `<tr style="${i === trs ? "background:#fde68a;font-weight:700" : ""}">${r.map((c) => `<td style="padding:3px 4px;border-bottom:1px solid #e2e8f0">${c}</td>`).join("")}</tr>`).join("")}</table></div>`); }
  function go(ns, ti, ev) { const s = S, os = s.st; s.st = ns; s.tm = 0; trs = ti; if (ns === 0) s.wrong = 0; if (ns === 4) s.memo++;
    if (X.p.gr === "time") { X.plot(0, +s.t.toFixed(2), os); X.plot(0, +s.t.toFixed(2), ns); } tl.push([+s.t.toFixed(2), os], [+s.t.toFixed(2), ns]); if (tl.length > 600) tl.splice(0, tl.length - 600);
    log(ev + " → " + SN[ns].toLowerCase()); table(); draw();
    if (os === 1 && ns === 2) X.step(0); if (os === 3 && ns === 0) X.step(1); if (ns === 4) X.step(2); if (ti === 2) X.step(3); }
  function log(ev) { const s = S; X.row([+s.t.toFixed(1), ev, s.door ? "нээлттэй" : "хаалттай", s.win ? "нээлттэй" : "хаалттай", s.pir ? "хөдөлгөөн" : "—", SN[s.st].toLowerCase(), outs()]); }
  function code(ok) { const s = S;
    if (ok) { if (s.st === 0) go(1, 0, "Зөв код"); else go(0, s.st === 3 ? 5 : s.st === 4 ? 7 : -1, "Зөв код"); return; }
    s.wrong++; if (s.st !== 0 && s.wrong >= 3) { go(4, 9, "3 дахь буруу код"); return; } log(`Буруу код (${s.wrong}/3)`); s.chime = 0.6; }
  function pirEval(who) { const s = S, a = amp(who), det = a > thr(); pirD = { who, a, det }; if (!det) return; s.pir = 1; s.pirT = 2.0;
    if (s.st === 2) go(4, 4, who === "hum" ? "PIR: хөдөлгөөн" : "PIR: амьтан (худал дохио)"); else log(`PIR: хөдөлгөөн${who !== "hum" ? " (амьтан)" : ""}`); }
  function setDoor(v) { const s = S; if (s.door === v) return; s.door = v; if (v && s.st === 2) go(3, 3, "Хаалга нээгдэв"); else { log(v ? "Хаалга нээгдэв" : "Хаалга хаагдав"); if (v && s.st === 0) s.chime = 0.25; } }
  function setWin(v) { const s = S; if (s.win === v) return; s.win = v; if (v && (s.st === 2 || s.st === 3)) go(4, 4, "Цонх нээгдэв"); else log(v ? "Цонх нээгдэв" : "Цонх хаагдав"); }
  function pressSeq(str, ok) { if (keyQ.length) return; [...str].forEach((ch, i) => keyQ.push({ ch, t: i * 0.28 })); keyQ.push({ done: ok, t: str.length * 0.28 }); hold = 0; S.entered = ""; }
  // Хүн / амьтны хөдөлгөөний скрипт: [хугацаа, үйлдэл]
  function startScen(kind) { if (scen) return; const s = S;
    if (kind === "walk") scen = s.inside ? { k: "out", t: 0, ev: [[0.2, () => setDoor(1)], [1.6, () => setDoor(0)], [1.65, () => { s.inside = false; X.act("walk", { n: "Хүн орж ирэх" }); }]], path: [[0, -1.0, -1.05], [0.8, -1.8, -1.1], [1.4, -1.8, -2.4]] }
      : { k: "in", t: 0, ev: [[0.4, () => setDoor(1)], [1.4, () => pirEval("hum")], [2.4, () => setDoor(0)], [2.8, () => pirEval("hum")], [3.2, () => { s.inside = true; X.act("walk", { n: "Хүн гарах" }); }]], path: [[0, -1.8, -2.4], [0.5, -1.8, -2.4], [1.6, -1.8, -0.8], [3.2, -1.0, -1.05]] };
    else scen = { k: "pet", t: 0, ev: [[1.0, () => pirEval(X.p.pet)], [2.1, () => pirEval(X.p.pet)], [3.2, () => { if (S.st === 2 && X.p.imm) X.step(5); }]], path: [[0, -2.4, 0.75], [3.2, 1.2, 0.6]] }; }
  function scenTick(dt) { const c = scen; c.t += dt; for (const e of c.ev) if (!e.d && c.t >= e[0]) { e.d = 1; e[1](); }
    const p = c.path; let i = 0; while (i < p.length - 2 && c.t > p[i + 1][0]) i++; const a = p[i], b = p[i + 1], u = clamp((c.t - a[0]) / Math.max(1e-6, b[0] - a[0]), 0, 1), x = lerp(a[1], b[1], u), z = lerp(a[2], b[2], u);
    if (c.k === "pet") { pet.position.set(x, FY + Math.abs(Math.sin(c.t * 14)) * 0.03, z); pet.rotation.y = Math.atan2(-(b[2] - a[2]), b[1] - a[1]); } else { man.position.set(x, FY + Math.abs(Math.sin(c.t * 9)) * 0.02, z); }
    if (c.t > p[p.length - 1][0] + 0.1 && c.ev.every((e) => e.d)) { if (c.k === "pet") pet.position.set(-2.4, FY, 0.75); scen = null; } }
  function mc() { const pts = [[], []], N = 300; for (let s = 1; s <= 10; s++) { const th = 1.6 / Math.pow(1.22, s - 1); let h = 0, f = 0; for (let i = 0; i < N; i++) { if (amp("hum") > th) h++; if (amp(X.p.pet) > th) f++; } pts[0].push([s, +(100 * h / N).toFixed(1)]); pts[1].push([s, +(100 * f / N).toFixed(1)]); } return pts; }
  function chartMode() { if (X.p.gr === "time") { X.chartCfg({ x: "t, с", y: "Төлөв (0 … 4)", type: "line", xr: null, yr: [-0.2, 4.4], lines: [], series: [{ n: "Төлөв", c: "#dc2626" }, { n: "Мэдрэгч (хаалга+цонх+PIR)", c: "#2563eb" }] }); X.plotSet(0, tl); X.plotSet(1, []); }
    else { X.chartCfg({ x: "PIR-ийн мэдрэмж (1 … 10)", y: "Магадлал, %", type: "both", xr: [1, 10], yr: [0, 100], lines: [{ x: sens(), n: "одоогийн", c: "#0f172a" }], series: [{ n: "Хүнийг илрүүлэх", c: "#16a34a" }, { n: "Амьтнаас худал дохио", c: "#e11d48" }] }); const p = mc(); X.plotSet(0, p[0]); X.plotSet(1, p[1]); return p; } }
  function draw() { const s = S; K.mon(M, (c, W, Hh) => {
    txt(c, "ДОХИОЛЛЫН ТӨЛӨВИЙН ДИАГРАМ", 24, 34, 25, "#fdba74", "left", 800); mono(c, `t = ${s.t.toFixed(1)} с`, W - 24, 36, 24, "#94a3b8", "right");
    // Дээд мөр: хамгаалалтгүй → гарах саатал → хамгаалалттай; доод мөр: дохио (дунд), орох саатал (баруун)
    const BX = [[24, 70], [382, 70], [740, 70], [740, 300], [382, 300]], bw = 260, bh = 76;
    const arr = (pts, lab, lx, ly, act, al = "center") => { c.strokeStyle = act ? "#fde047" : "#475569"; c.fillStyle = c.strokeStyle; c.lineWidth = act ? 5 : 3; c.lineJoin = "round"; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.stroke();
      const a = pts[pts.length - 2], b = pts[pts.length - 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]); c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(b[0] - 16 * Math.cos(an - 0.4), b[1] - 16 * Math.sin(an - 0.4)); c.lineTo(b[0] - 16 * Math.cos(an + 0.4), b[1] - 16 * Math.sin(an + 0.4)); c.fill(); txt(c, lab, lx, ly, 18, act ? "#fde047" : "#94a3b8", al, 700); };
    arr([[284, 94], [382, 94]], "код", 333, 80, trs === 0); arr([[382, 124], [284, 124]], "нээлттэй", 333, 166, trs === 2); arr([[642, 108], [740, 108]], "t ≥ T", 691, 92, trs === 1);
    arr([[935, 146], [935, 300]], "хаалга", 948, 223, trs === 3, "left"); arr([[775, 146], [600, 300]], "цонх/PIR", 680, 205, trs === 4, "right"); arr([[640, 300], [815, 146]], "t ≥ T_сир", 735, 238, trs === 8, "left");
    arr([[740, 338], [642, 338]], "t ≥ T", 691, 322, trs === 6); arr([[230, 350], [382, 350]], "3× буруу код", 306, 330, trs === 9);
    arr([[870, 376], [870, 394], [110, 394], [110, 146]], "код", 124, 280, trs === 5, "left"); arr([[400, 300], [230, 146]], "код", 318, 240, trs === 7, "right");
    for (let i = 0; i < 5; i++) { const on = s.st === i, [x, y] = BX[i]; c.fillStyle = on ? SC[i] : "#1e293b"; rrect(c, x, y, bw, bh, 16); c.fill(); c.strokeStyle = on ? "#f8fafc" : "#334155"; c.lineWidth = on ? 4 : 2; c.stroke(); txt(c, SN[i], x + bw / 2, y + (on && (i === 1 || i === 3 || i === 4) ? 28 : 39), 24, on ? "#ffffff" : "#94a3b8", "center", 800);
      if (on && (i === 1 || i === 3)) mono(c, `${Math.max(0, (i === 1 ? X.p.xd : X.p.ed) - s.tm).toFixed(1)} с`, x + bw / 2, y + 56, 24, "#fde68a", "center"); if (on && i === 4) mono(c, `сирен ${Math.max(0, X.p.siren - s.tm).toFixed(0)} с`, x + bw / 2, y + 56, 22, "#fde68a", "center"); }
    c.fillStyle = "#111c33"; c.fillRect(0, 410, W, Hh - 410); txt(c, "ОРОЛТ", 24, 440, 20, "#94a3b8", "left", 800); txt(c, "ГАРАЛТ", 24, 540, 20, "#94a3b8", "left", 800);
    const chip = (x, y, n, on, col) => { c.fillStyle = on ? col : "#334155"; rrect(c, x, y, 220, 44, 22); c.fill(); txt(c, n, x + 110, y + 23, 19, "#f8fafc", "center", 700); };
    chip(24, 456, "Хаалга: " + (s.door ? "нээлттэй" : "хаалттай"), s.door, "#c2410c"); chip(258, 456, "Цонх: " + (s.win ? "нээлттэй" : "хаалттай"), s.win, "#c2410c"); chip(492, 456, "PIR: " + (s.pir ? "хөдөлгөөн" : "тайван"), s.pir, "#c2410c"); chip(726, 456, "Код: " + (s.entered.padEnd(4, "·")), keyQ.length > 0, "#0e7490");
    const bOn = buzzOn(); chip(24, 556, "Буззер " + (s.st === 4 ? "3 кГц тасралтгүй" : s.st === 3 ? "4 Гц" : s.st === 1 ? "1 Гц" : "—"), bOn, "#b45309"); chip(258, 556, "LED: " + (s.st === 0 ? "ногоон" : "улаан"), true, s.st === 0 ? "#15803d" : "#b91c1c"); chip(492, 556, "Сирен: " + (s.st === 4 ? "ДОХИО" : "унтраалттай"), s.st === 4, "#dc2626"); chip(726, 556, `Санах ой: ${s.memo} дохио`, s.memo > 0, "#7c3aed");
    if (pirD) txt(c, `PIR сүүлийн дохио: ${pirD.who === "hum" ? "хүн" : pirD.who === "cat" ? "муур" : "нохой"}, далайц ${pirD.a.toFixed(2)} ${pirD.det ? ">" : "<"} босго ${thr().toFixed(2)} → ${pirD.det ? "ИЛРҮҮЛСЭН" : "илрүүлээгүй"}`, 24, Hh - 26, 20, pirD.det ? "#fca5a5" : "#a7f3d0"); }); }
  const buzzOn = () => { const s = S, ph = s.t % 1; return s.st === 4 || (s.st === 3 && (s.t * 4) % 1 < 0.5) || (s.st === 1 && ph < 0.15) || s.chime > 0; };
  return {
    title: "Хаалга, хөдөлгөөний мэдрэгчтэй дохиоллын систем",
    goal: "Геркон (соронзон контакт), PIR хөдөлгөөний мэдрэгч, гарын самбар, буззер, LED-ээс бүрдэх дохиоллын системийн ажиллагааг төлөвийн диаграм (хамгаалалтгүй → гарах саатал → хамгаалалттай → орох саатал → дохио) ба логик хүснэгтээр судлах; PIR-ийн мэдрэмж ба худал дохиоллын хамаарлыг тодорхойлох.",
    kit: ["Хаалга, цонхны геркон + соронз (NC контакт)", "PIR хөдөлгөөний мэдрэгч (HC-SR501 төст)", "4 оронтой кодтой гарын самбар", "Хянагч хавтан, пьезо буззер, ногоон ба улаан LED", "Сирен (дуут дохио + анивчдаг гэрэл)", "Загвар өрөө (1:20), хүн, тэжээвэр амьтны загвар"],
    theory: "<p><b>Геркон:</b> шилэн бүрхүүлтэй хоёр ферросоронзон хавтгай контакт; соронз ойр (хаалга хаалттай) үед контакт битүү. Хаалга нээгдэхэд хэлхээ тасарч, хянагчийн оролт 1 болно (татах резистортой).</p><p><b>PIR:</b> хүний бие ≈ 9.4 мкм долгионы хэт улаан цацраг ялгаруулна. Френелийн линз харах талбайг бүсүүдэд хувааж, бие бүс дамжин хөдлөхөд пироэлектрик элемент импульс өгнө. Импульсийн далайц биеийн хэмжээ, температурын ялгаа, зайнаас хамаарна → жижиг амьтанд бага.</p><p><b>Төгсгөлөг автомат:</b> систем нэг агшинд нэг л төлөвт байна; оролтын үйл явдал ба хугацаа төлөвийг солино (логик хүснэгт). Гарах/орох саатал нь эзэнд хаалгаар гарах, орж ирээд код оруулах хугацаа өгнө.</p><p><b>Мэдрэмжийн буулт:</b> мэдрэмжийг өсгөхөд хүнийг илрүүлэх магадлал өснө, гэвч амьтан, агаарын урсгалаас худал дохио ихэснэ. «Амьтны хамгаалалт» (2 импульс тоолох) жижиг биеийн дохиог сулруулна.</p>",
    safety: "Сирений дуу 100 дБ хүрдэг — чихэнд ойр туршихгүй. Дохиоллын системийг 12 В-ын тэжээл, нөөц батарейгаар ажиллуулна. Кодоо бусдад бүү задруул.",
    steps: ["Зөв код оруулж гарах саатлын дараа «Хамгаалалттай» төлөвт оруулна (хүн хаалгаар гарч болно)", "Хамгаалалттай үед хүнийг оруулж, орох саатлын хугацаанд код оруулж унтраана", "Орох саатлыг хэтрүүлэх эсвэл цонх нээж «ДОХИО» төлөвийг ажиглана (сирений хугацаа дуусахад дахин хамгаална)", "Цонх нээлттэй үед хамгаалалтад авах оролдлого бүтэлгүйтэхийг логик хүснэгтээс тайлбарлана", "«Худал дохиоллын тест»-ээр PIR-ийн мэдрэмжийг сонгоно", "Амьтны хамгаалалттайгаар амьтан гүйхэд хамгаалалттай систем дохио өгөхгүй байхыг шалгана"],
    params: [
      { k: "xd", n: "Гарах саатал", u: "с", min: 5, max: 30, step: 1, v: 8 }, { k: "ed", n: "Орох саатал", u: "с", min: 5, max: 30, step: 1, v: 10 }, { k: "siren", n: "Сирений хугацаа", u: "с", min: 10, max: 120, step: 5, v: 30 },
      { k: "sens", n: "PIR-ийн мэдрэмж", min: 1, max: 10, step: 1, v: 5 }, { k: "pet", n: "Тэжээвэр амьтан", opts: [["cat", "Муур (≈ 4 кг)"], ["dog", "Нохой (≈ 15 кг)"]], v: "cat" }, { k: "imm", n: "Амьтны хамгаалалт (2 импульс)", bool: true, v: false },
      { k: "gr", n: "График", opts: [["time", "Төлөвийн цагийн диаграм"], ["pir", "PIR: илрүүлэлт ба худал дохио"]], v: "time" }, { k: "ts", n: "Симуляцийн хурд", opts: [[1, "×1 (бодит хугацаа)"], [2, "×2"], [5, "×5"]], v: 1 }],
    actions: [{ k: "code", n: "Код 1234 оруулах", icon: "check", pri: true }, { k: "wrong", n: "Буруу код", icon: "x" }, { k: "door", n: "Хаалга нээх", icon: "shuffle" }, { k: "win", n: "Цонх нээх", icon: "shuffle" }, { k: "walk", n: "Хүн орж ирэх", icon: "play" }, { k: "pet", n: "Амьтан гүйх", icon: "play" }, { k: "test", n: "Худал дохиоллын тест", icon: "timer" }],
    chart: { x: "t, с", y: "Төлөв (0 … 4)", yr: [-0.2, 4.4], series: [{ n: "Төлөв", c: "#dc2626" }, { n: "Мэдрэгч (хаалга+цонх+PIR)", c: "#2563eb" }] },
    cols: ["t, с", "Үйл явдал", "Хаалга", "Цонх", "PIR", "Төлөв", "Гаралт"],
    view: { pos: [0.5, 6.6, 8.6], target: [0.5, 0.95, -0.7] },
    reset() { S = mk(); scen = null; keyQ = []; trs = -1; tl = [[0, 0]]; pirD = null; did = new Set(); man.position.set(-1.8, FY, -2.4); pet.position.set(-2.4, FY, 0.75); petShape(); X.act("walk", { n: "Хүн орж ирэх" }); X.act("door", { n: "Хаалга нээх" }); X.act("win", { n: "Цонх нээх" }); chartMode(); table(); draw(); X.result(null); },
    onParam(k) { if (k === "pet") petShape(); if (k === "gr" || (k === "sens" && X.p.gr === "pir") || ((k === "pet" || k === "imm") && X.p.gr === "pir")) chartMode(); draw(); },
    onAction(k) { const s = S;
      if (k === "code") pressSeq("1234", true); else if (k === "wrong") pressSeq("0000", false);
      else if (k === "door") { if (scen && scen.k !== "pet") return; setDoor(s.door ? 0 : 1); X.act("door", { n: s.door ? "Хаалга хаах" : "Хаалга нээх" }); }
      else if (k === "win") { setWin(s.win ? 0 : 1); X.act("win", { n: s.win ? "Цонх хаах" : "Цонх нээх" }); }
      else if (k === "walk") startScen("walk"); else if (k === "pet") startScen("pet");
      else if (k === "test") { if (X.p.gr !== "pir") X.setParam("gr", "pir"); const p = chartMode(), sv = sens(), h = p[0][sv - 1][1], f = p[1][sv - 1][1]; let best = 10; for (let i = 9; i >= 0; i--) if (p[0][i][1] >= 95) best = i + 1;
        X.step(4); X.result(`Монте-Карло тест (мэдрэмж бүрт 300 туршилт): одоогийн мэдрэмж ${sv}-д хүнийг <b>${h.toFixed(0)} %</b> илрүүлж, ${X.p.pet === "cat" ? "муур" : "нохой"}ноос <b>${f.toFixed(0)} %</b> худал дохио өгнө. Хүнийг ≥ 95 % илрүүлэх хамгийн бага худал дохиотой мэдрэмж ≈ <b>${best}</b>. ${X.p.imm ? "Амьтны хамгаалалт асаалттай — жижиг биеийн дохио сулрав." : "«Амьтны хамгаалалт»-ыг асааж харьцуул."}`); }
    },
    tick(dt) { const s = S, d = dt * X.p.ts; s.t += d; s.tm += d;
      if (keyQ.length) { hold += dt; while (keyQ.length && hold >= keyQ[0].t) { const q = keyQ.shift(); if (q.ch != null) { const i = "123456789*0#".indexOf(q.ch); keyHi.position.set(-0.12 + (i % 3) * 0.12, 0.44 - Math.floor(i / 3) * 0.124, 0.056); keyM.opacity = 0.75; s.entered += "•"; s.chime = 0.08; } else { code(q.done); s.entered = ""; } } }
      keyM.opacity = Math.max(0, keyM.opacity - dt * 3);
      if (scen) scenTick(d);
      if (s.pirT > 0 && (s.pirT -= d) <= 0) s.pir = 0;
      if (s.chime > 0) s.chime -= d;
      if (s.st === 1 && s.tm >= X.p.xd) { if (s.door || s.win) { go(0, 2, `Гарах саатал дуусав: ${s.win ? "цонх" : "хаалга"} нээлттэй`); X.note("Хамгаалалтад авч чадсангүй — хаалга, цонхоо хаана уу", true); } else go(2, 1, "Гарах саатал дуусав"); }
      else if (s.st === 3 && s.tm >= X.p.ed) go(4, 6, "Орох саатал дуусав, код оруулаагүй");
      else if (s.st === 4 && s.tm >= X.p.siren) go(2, 8, "Сирений хугацаа дуусав");
      s.dA += ((s.door ? 1 : 0) - s.dA) * Math.min(1, dt * 5); door.rotation.y = -s.dA * 1.35; s.wA += ((s.win ? 1 : 0) - s.wA) * Math.min(1, dt * 4); sash.position.x = 1.25 - s.wA * 0.62;
      const b = buzzOn(), blink = (f, on) => (s.t * f) % 1 < on; bzR.set(b ? 1 : 0); sirR.set(s.st === 4 ? 1 : 0); sirM.emissiveIntensity = s.st === 4 ? (blink(3, 0.5) ? 3 : 0.2) : 0;
      ledG.set(s.st === 0 ? 1 : s.st === 1 ? (blink(2, 0.5) ? 1 : 0) : 0); ledR.set(s.st === 4 ? 1 : s.st === 3 ? (blink(4, 0.5) ? 1 : 0) : s.st === 2 ? (blink(0.5, 0.12) ? 1 : 0.05) : 0);
      kled[0].emissiveIntensity = s.st === 0 ? 2 : 0; kled[1].emissiveIntensity = s.st >= 2 ? (s.st === 2 ? (blink(0.5, 0.15) ? 2.5 : 0.2) : 2.5) : 0;
      pirM.emissiveIntensity = s.pir ? 2.5 : 0; fanM.opacity = s.pir ? 0.22 : 0.05; man.visible = s.inside || !!scen || s.door > 0;
      if ((mon += dt) > 0.15) { mon = 0; const sig = [s.st, s.tm.toFixed(1), s.door, s.win, s.pir, s.entered, trs, s.memo, pirD && pirD.a, buzzOn(), X.p.sens].join("|"); if (sig !== draw.sig) { draw(); draw.sig = sig; } const ktx = s.entered ? "КОД: " + s.entered.padEnd(4, "_") : s.st === 1 || s.st === 3 ? `${SN[s.st].split(" ")[0]} ${Math.max(0, Math.ceil((s.st === 1 ? X.p.xd : X.p.ed) - s.tm))}с` : SN[s.st]; if (ktx !== kscr.last) { kscr.last = ktx; kscr.set([ktx]); }
        lbl.set(SN[s.st] + (s.st === 1 || s.st === 3 ? ` · ${Math.max(0, (s.st === 1 ? X.p.xd : X.p.ed) - s.tm).toFixed(0)} с` : ""));
        if (X.p.gr === "time") { X.plot(0, +s.t.toFixed(2), s.st); X.plot(1, +s.t.toFixed(2), s.door + s.win + s.pir); } tl.push([+s.t.toFixed(2), s.st]); if (tl.length > 600) tl.splice(0, tl.length - 600); }
    },
    read: () => { const s = S; return [["Төлөв", SN[s.st].toLowerCase()], ["Хугацаа", s.st === 1 || s.st === 3 ? Math.max(0, (s.st === 1 ? X.p.xd : X.p.ed) - s.tm).toFixed(1) : s.st === 4 ? Math.max(0, X.p.siren - s.tm).toFixed(0) : "—", "с"], ["Хаалга / цонх", `${s.door ? "нээлттэй" : "хаалттай"} / ${s.win ? "нээлттэй" : "хаалттай"}`], ["PIR", s.pir ? "хөдөлгөөн" : "тайван"], ["Буззер", buzzOn() ? "дуугарч байна" : "чимээгүй"], ["Буруу код", `${s.wrong} / 3`], ["Дохионы санах ой", String(s.memo)]]; },
    busy: () => S.st === 1 || S.st === 3 || S.st === 4 || !!scen || keyQ.length > 0,
    snap: () => ({ S: { ...S }, tl: tl.slice(-200), trs }),
    load(s) { if (!s || !s.S) return; S = Object.assign(mk(), s.S); tl = s.tl || tl; trs = s.trs ?? -1; man.position.set(S.inside ? -1.0 : -1.8, FY, S.inside ? -1.05 : -2.4); X.act("walk", { n: S.inside ? "Хүн гарах" : "Хүн орж ирэх" }); X.act("door", { n: S.door ? "Хаалга хаах" : "Хаалга нээх" }); X.act("win", { n: S.win ? "Цонх хаах" : "Цонх нээх" }); petShape(); chartMode(); table(); draw(); },
  };
};

/* ======================= бүртгэл ======================= */
const run = (TAB, def) => (X, mode) => { const f = TAB[mode] || TAB[def]; return f(X, kit(X)); };
L.sim("robot", run(ROBOT, "build"));
L.sim("elx", run(ELX, "led"));
})();
