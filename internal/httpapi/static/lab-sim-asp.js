/* surgalt.mn — сансар судлалын хөдөлгүүр «asp»: «Астрофизик» салбарын эхний 9 лаборатори (astrophys-1 … astrophys-9). Kit: lab-sim-spk.js (SGSpace).
   Хууль бүрийг «томьёо + гулсуур» биш, сансрын бодит орчинд ХЭМЖИЖ гаргана. Бусад салбарын ижил сэдэвтэй лабаас (ssy m04/m06/m08/m10, sux m05/m06,
   sfl m05/m09, str m04/m05, plg m10, exo m03) өөр биет, өөр хэмжилт сонгосон:
     m01 — таталцлын хууль: гаригийн зүг чөлөөт унах туршилтын биеийг радараар мөшгөж a(r) ∝ 1/r², a·r²/M = G-г гаргана
     m02 — Кеплерийн хуулиуд: хүчний хуулийн зэрэг n-ийг өөрчилж (F ∝ 1/rⁿ) тоон интегралаар аль хууль хаанаас гардгийг шалгана
     m03 — Ньютоны хуулиуд: DART хөлөг — инерцийн нислэг, хөдөлгүүрийн импульс, Диморф астероидыг мөргөж тойрох үеийг өөрчлөх
     m04 — орбитын механик: Бархасбадийн дэргэдүүр гипербол замаар өнгөрөх таталцлын маневр (нар төвт хурдны өсөлт, эргэлтийн өнцөг)
     m05 — оддын энергийн баланс: эх одны агшилт, цөмийн «термостат», Кельвин–Гельмгольцын хугацаа (L цөм = L гадарга)
     m06 — хар биеийн цацрал: COBE/FIRAS маягийн ялгаварын радиометрээр сансрын бичил долгионы дэвсгэр цацрагийн Планкийн муруй, T = 2.725 K
     m07 — Вийн хууль: бодит 8 одны спектрийг хэт ягаан / үзэгдэх / хэт улаан мэдрэгчээр шүүрдэж λ их → T
     m08 — Стефан–Больцманы хууль: тойрог замд улайссан бөмбөлгийн хөрөлтийг пирометрээр хэмжиж j ∝ T⁴, σ-г гаргана
     m09 — Доплерийн эффект: одны спектрийн шугамын жилийн хэлбэлзлээр Дэлхийн тойрог замын хурд ба а.н.-ийг хэмжинэ
   Гэрээ — lab.js-ийн эхэнд; kit-ийн API — lab-sim-spk.js. Тоон өгөгдөл — SGSpace.B / STARS / C, бусад нь горим бүрийн дээр эх сурвалжтай. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const MODES = {};
const lg = Math.log10;
const gz = (seed) => { const r = SP.rng(seed); return () => SP.gauss(r); };   // суурьтай (seed) хэвийн тархалттай «багажийн шуугиан»
const HCK = (C.h * C.c) / C.k;                                               // hc/k = 0.014388 м·K
const planckL = (lam, T) => (2 * C.h * C.c * C.c) / Math.pow(lam, 5) / Math.expm1(HCK / (lam * T));              // B_λ, Вт·м⁻³·ср⁻¹
const planckN = (nu, T) => (2 * C.h * nu * nu * nu) / (C.c * C.c) / Math.expm1((C.h * nu) / (C.k * T));           // B_ν, Вт·м⁻²·Гц⁻¹·ср⁻¹
const sMat = (S, c, rough = 0.6, metal = 0.15, em = 0.08, side) => new S.T.MeshStandardMaterial({ color: S.col(c), roughness: rough, metalness: metal, emissive: S.col(c).multiplyScalar(em), side: side ?? S.T.FrontSide });
function rod(S, a, b, r, mat) { const T = S.T, va = new T.Vector3(...a), vb = new T.Vector3(...b), d = vb.clone().sub(va), len = d.length() || 1e-6, m = new T.Mesh(new T.CylinderGeometry(r, r, len, 6), mat); m.position.copy(va).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.divideScalar(len)); return m; }
function cardCv(S, html, w, h) { const el = S.card(html), cv = document.createElement("canvas"); cv.width = w * 2; cv.height = h * 2; cv.style.cssText = "width:100%;max-width:" + w + "px;display:block;margin-top:6px;border-radius:6px"; el.append(cv); const c = cv.getContext("2d"); c.scale(2, 2); return { c, el, w, h, head: el.querySelector("h5"), sub: el.querySelector("small") }; }
/* Сансрын хөлгийн бүдүүвч загварууд (сансрын үзэгдэлд гэрэлтдэг стандарт материал; тус бүр ≥ 18 эд анги). Хэлбэрийг NASA-гийн нийтийн зургаас
   бүдүүвчлэн авсан — нарийн хуулбар биш.  "voy" — «Вояжер» (таваг +Y) · "bus" — хэмжилтийн зонд (дуран −Z) · "dart" — DART (урд тал −Z) · "cobe" — COBE (тэнхлэг +Y) */
function craft(S, kind) {
  const T = S.T, g = new T.Group(), wh = sMat(S, "#e9e9e4", 0.5, 0.05, 0.1, T.DoubleSide), gold = sMat(S, "#c9963a", 0.45, 0.3, 0.1, T.DoubleSide), dk = sMat(S, "#2a2c31", 0.6, 0.2, 0.05), al = sMat(S, "#aeb4bb", 0.4, 0.3, 0.08), bl = sMat(S, "#3350b4", 0.35, 0.3, 0.25, T.DoubleSide);
  const add = (geo, mat, p, rx = 0, rz = 0) => { const m = new T.Mesh(geo, mat); m.position.set(p[0], p[1], p[2]); m.rotation.set(rx, 0, rz); g.add(m); return m; };
  const dish = (r, p, rx = 0) => { const pr = []; for (let i = 0; i <= 10; i++) { const q = (i / 10) * r; pr.push(new T.Vector2(q, (0.22 * q * q) / r)); } return add(new T.LatheGeometry(pr, 28), wh, p, rx); };
  const wing = (len, w, side, x0) => { add(new T.BoxGeometry(len, 0.03, w), bl, [side * (x0 + len / 2), 0, 0]); g.add(rod(S, [side * (x0 - 0.25), 0, 0], [side * x0, 0, 0], 0.04, al)); for (let i = 1; i < 4; i++) add(new T.BoxGeometry(0.03, 0.05, w), al, [side * (x0 + (len * i) / 4), 0, 0]); };
  if (kind === "voy") {
    dish(1.85, [0, 0, 0]); add(new T.CylinderGeometry(0.14, 0.2, 0.3, 10), al, [0, 1.25, 0]);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4; g.add(rod(S, [1.8 * Math.cos(a), 0.7, 1.8 * Math.sin(a)], [0.1 * Math.cos(a), 1.2, 0.1 * Math.sin(a)], 0.02, al)); }
    add(new T.CylinderGeometry(0.95, 0.95, 0.5, 10), al, [0, -0.3, 0]); add(new T.CylinderGeometry(0.62, 0.7, 0.7, 12), gold, [0, -0.9, 0]); add(new T.SphereGeometry(0.42, 14, 10), dk, [0, -1.2, 0]);
    g.add(rod(S, [0.9, -0.3, 0], [7.4, 0.3, 0], 0.035, al)); add(new T.BoxGeometry(0.22, 0.22, 0.22), dk, [7.4, 0.3, 0]);                                   // соронзон хэмжигчийн урт гар
    g.add(rod(S, [-0.9, -0.4, 0], [-2.6, -1.3, 0], 0.05, al)); for (let i = 0; i < 3; i++) add(new T.CylinderGeometry(0.2, 0.2, 0.5, 10), dk, [-2.75 - i * 0.48, -1.38 - i * 0.26, 0], 0, 1.07);   // 3 RTG
    g.add(rod(S, [0, -0.4, 0.9], [0, -0.2, 3.1], 0.05, al)); add(new T.BoxGeometry(0.5, 0.4, 0.5), wh, [0, -0.15, 3.3]); add(new T.CylinderGeometry(0.12, 0.12, 0.5, 10), dk, [0.3, -0.15, 3.3], Math.PI / 2);   // шинжилгээний тавцан, камер
    for (let i = 0; i < 2; i++) { const a = i * 1.6 + 0.2; g.add(rod(S, [0.6 * Math.cos(a), -0.5, 0.6 * Math.sin(a)], [3.6 * Math.cos(a), -1.7, 3.6 * Math.sin(a)], 0.018, al)); }
    add(new T.CylinderGeometry(0.1, 0.1, 0.35, 8), wh, [0, 1.55, 0]);
  } else if (kind === "dart") {
    add(new T.BoxGeometry(1.2, 1.3, 1.3), gold, [0, 0, 0]); wing(8.5, 2.4, 1, 0.9); wing(8.5, 2.4, -1, 0.9);                                                // их бие, ROSA нарны зай 2 × 8.5 м
    add(new T.CylinderGeometry(0.22, 0.22, 0.9, 16), dk, [0.2, 0.1, -0.9], Math.PI / 2); add(new T.CylinderGeometry(0.26, 0.26, 0.08, 16), al, [0.2, 0.1, -1.36], Math.PI / 2);   // DRACO дуран
    add(new T.CylinderGeometry(0.5, 0.5, 0.05, 24), wh, [0, 0.68, 0]);                                                                                        // хавтгай антенн
    add(new T.ConeGeometry(0.3, 0.5, 16, 1, true), dk, [0, -0.1, 0.85], -Math.PI / 2); add(new T.CylinderGeometry(0.18, 0.18, 0.2, 12), al, [0, -0.1, 0.7], Math.PI / 2);          // ион хөдөлгүүр NEXT-C
    for (const [x, y] of [[0.5, 0.55], [-0.5, 0.55], [0.5, -0.55], [-0.5, -0.55]]) add(new T.ConeGeometry(0.07, 0.16, 8), dk, [x, y, 0.7], -Math.PI / 2);     // чиглүүлэгч хөдөлгүүрүүд
    add(new T.BoxGeometry(0.2, 0.2, 0.3), dk, [-0.35, 0.5, -0.7]); add(new T.BoxGeometry(0.3, 0.25, 0.25), wh, [-0.3, -0.35, -0.72]);                           // од мөрдөгч, LICIACube-ийн хайрцаг
  } else if (kind === "cobe") {
    add(new T.CylinderGeometry(0.8, 0.8, 2.2, 20), wh, [0, 0, 0]); add(new T.CylinderGeometry(1.95, 0.9, 1.5, 28, 1, true), gold, [0, 1.75, 0]);              // их бие, Нар/Дэлхийн халхавч
    add(new T.CylinderGeometry(0.72, 0.72, 0.9, 20), dk, [0, 1.5, 0]); add(new T.CylinderGeometry(0.3, 0.12, 0.6, 16, 1, true), al, [0, 2.2, 0]);             // гелийн дьюар, FIRAS-ын эвэр антенн
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5, cx = Math.cos(a), sz = Math.sin(a);
      const b = add(new T.BoxGeometry(0.5, 0.45, 0.4), wh, [0.95 * cx, 1.35, 0.95 * sz]); b.rotation.y = -a;                                                 // DMR радиометрийн 3 хайрцаг
      add(new T.ConeGeometry(0.1, 0.3, 10, 1, true), al, [1.0 * cx - 0.12 * sz, 1.72, 1.0 * sz + 0.12 * cx], Math.PI); add(new T.ConeGeometry(0.1, 0.3, 10, 1, true), al, [1.0 * cx + 0.12 * sz, 1.72, 1.0 * sz - 0.12 * cx], Math.PI);
      const a2 = a + TAU / 6, p = add(new T.BoxGeometry(2.3, 2.1, 0.04), bl, [2.0 * Math.cos(a2), -0.9, 2.0 * Math.sin(a2)]); p.rotation.y = -a2 + Math.PI / 2;  // нарны зайн 3 далавч
      g.add(rod(S, [0.8 * Math.cos(a2), -0.9, 0.8 * Math.sin(a2)], [0.9 * Math.cos(a2), -0.9, 0.9 * Math.sin(a2)], 0.05, al)); }
    g.add(rod(S, [0, -1.1, 0], [0, -2.3, 0], 0.04, al)); add(new T.ConeGeometry(0.22, 0.3, 12), wh, [0, -2.4, 0]); add(new T.CylinderGeometry(0.82, 0.82, 0.08, 20), al, [0, -1.1, 0]);
  } else {
    add(new T.BoxGeometry(1, 1, 1.3), gold, [0, 0, 0]); wing(2.4, 1.1, 1, 0.75); wing(2.4, 1.1, -1, 0.75);
    dish(0.55, [0, 0.62, 0.15]); add(new T.CylinderGeometry(0.05, 0.07, 0.14, 8), al, [0, 1.0, 0.15]);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; g.add(rod(S, [0.5 * Math.cos(a), 0.7, 0.15 + 0.5 * Math.sin(a)], [0, 0.98, 0.15], 0.012, al)); }
    add(new T.CylinderGeometry(0.26, 0.26, 1.0, 18), dk, [0, -0.05, -1.05], Math.PI / 2); add(new T.CylinderGeometry(0.3, 0.3, 0.08, 18), al, [0, -0.05, -1.56], Math.PI / 2);   // дуран (радар/спектрометр)
    add(new T.ConeGeometry(0.25, 0.4, 14, 1, true), dk, [0, 0, 0.82], -Math.PI / 2); add(new T.BoxGeometry(0.2, 0.2, 0.25), dk, [0.35, 0.55, -0.5]); add(new T.BoxGeometry(0.25, 0.2, 0.2), wh, [-0.35, -0.55, -0.55]);
    g.add(rod(S, [0.3, -0.5, 0.3], [0.9, -1.5, 0.6], 0.015, al)); g.add(rod(S, [-0.3, -0.5, 0.3], [-0.9, -1.5, 0.6], 0.015, al));
  }
  return g;
}

/* ======================= m01 — Таталцлын хууль =======================
   Радараар мөшгөсөн чөлөөт уналт: a(r) = GM/r². Масс, радиус — SGSpace.B (NASA Planetary Fact Sheet). G = 6.674×10⁻¹¹ (CODATA). */
const GBOD = [["earth", "Дэлхий", "#2563eb"], ["moon", "Сар", "#64748b"], ["mars", "Ангараг", "#dc2626"], ["jupiter", "Бархасбадь", "#d97706"], ["ceres", "Церера", "#059669"]];
MODES.m01 = { title: "Таталцлын хууль", scene: { unit: 1e6, sun: { pos: [70000, 45000, 125000], r: 696 }, sky: { mw: 0.55 }, ambient: 0.02, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, gs = gz(101);
  let pl = null, key = "", R = 6.371, Rm = 6.371e6, M = B.earth.m, GM = C.G * B.earth.m, rm = 6 * 6.371e6, vm = 0, t = 0, falling = false, landed = false, rate = 1, Gs = [], bodies = new Set(), masses = new Set();
  const ship = S.body({ k: "ship", n: "Хэмжих хөлөг (томруулсан)", r: 0.01, proc: "flat", colors: ["#e5e7eb"], flat: true, prio: 6 }), model = craft(S, "bus"); model.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0))); ship.g.add(model);
  const ball = S.body({ k: "mass", n: "Туршилтын бие", r: 0.3, proc: "flat", colors: ["#ffd166"], flat: true, prio: 5 });
  const laser = S.beam([0, 0, 0], [1, 0, 0], { color: "#f87171", opacity: 0.8 }), arr = S.arrow([0, 0, 0], [1, 0, 0], { color: "#34d399" });
  const rul = new T.Group(); S.root.add(rul);
  { const seg = [[1, 0, 0], [12.6, 0, 0]]; for (let i = 2; i <= 12; i++) seg.push([i, -0.12, 0], [i, 0.12, 0]); S.line(seg, { color: "#8fa8d0", opacity: 0.55, segments: true, parent: rul }); }
  const tk = [2, 4, 6, 8, 10, 12].map((i) => { const p = new T.Vector3(); return { i, p, m: S.mark(() => p, i + " R", { color: "#9fb3c8" }) }; }), tip = new T.Vector3();
  S.clock.text = () => (falling || landed ? "Уналтын хугацаа: " + fmt.time(t) : "Туршилтын бие хөлөгт бэхлээтэй");
  function place(view) {
    const r0 = +X.p.r0; rm = r0 * Rm; vm = 0; t = 0; falling = false; landed = false; ship.pos.set((r0 + 0.62) * R, 0, 0);
    const x = Rm / rm, tff = Math.sqrt((rm * rm * rm) / (2 * GM)) * (Math.acos(Math.sqrt(x)) + Math.sqrt(x * (1 - x))); rate = tff / 12; draw();
    if (view) S.frame({ center: [((r0 + 1.4) * R) / 2, 0, 0], w: (r0 + 3.2) * R, h: 3.6 * R, dir: [0, 0.16, 1] }, 0.6);
  }
  function setBody(k) {
    key = k; const d = B[k]; R = d.r / 1e3; Rm = d.r * 1e3; M = d.m; GM = C.G * M; if (pl) pl.remove(); pl = S.planet(k, { r: R, pos: [0, 0, 0] });
    rul.scale.setScalar(R); for (const q of tk) q.p.set(q.i * R, -0.34 * R, 0); model.scale.setScalar(R * 0.2); ball.setR(R * 0.085); ship.rExt = R * 0.7; place(true);
  }
  function draw() { const x = rm / 1e6; ball.pos.set(x, 0, 0); laser.set(ship.pos, ball.pos); tip.set(x - R * (0.3 + 1.7 * (Rm / rm) * (Rm / rm)), 0, 0); arr.set(ball.pos, tip); }
  return {
    goal: "Ньютоны <b>бүх ертөнцийн таталцлын хууль</b> F = G·M·m / r²-ийг сансарт шууд хэмжинэ: туршилтын биеийг гаригийн зүг суллаж, радараар мөшгөн <b>хурдатгал a зайнаас хэрхэн хамаарахыг</b> (1/r²), биеийн өөрийн массаас хамаарахгүйг, гаригийн массад пропорциональ болохыг тогтооно. Хэмжилтээсээ <b>G тогтмолыг</b> гаргана.",
    kit: ["Хэмжих хөлөг: радар зай хэмжигч, Доплерийн хурд хэмжигч (томруулж үзүүлсэн)", "Туршилтын бие: 1 кг, 100 кг, 10 т", "Дэлхий, Сар, Ангараг, Бархасбадь, Церера (NASA-гийн масс, радиус)", "Гаригийн радиусаар хуваарилсан шугам"],
    theory: "Хоёр биеийн таталцлын хүч: <b>F = G·M·m / r²</b>, G = 6.674×10⁻¹¹ Н·м²/кг². Ньютоны 2-р хуулиар туршилтын биеийн хурдатгал <b>a = F/m = G·M / r²</b> — биеийн масс m хураагдана (Галилейн зарчим).<br>Чөлөөт уналтад байгаа биед акселерометр <b>тэг</b> заана (жингүйдэл). Тиймээс хурдатгалыг гаднаас нь — радараар хурдны өөрчлөлтийг мөшгөж a = Δv/Δt гэж хэмжинэ.<br>lg a = lg(GM) − 2·lg r тул логарифм графикт цэгүүд <b>−2 налуутай шулуун</b> дээр оршино. Үржвэр a·r² = GM нь биет бүрд тогтмол; M-д хуваахад бүх биетэд ижил тоо — <b>G</b> гарна.<br>r₀ зайнаас тайван байдлаас унах хурд: v² = 2GM(1/r − 1/r₀).",
    safety: "Хөлөг ба туршилтын биеийг харагдахуйц асар томруулсан; зай, хурд, хугацаа бодит. Уналт хэдэн цаг–хоног үргэлжилдэг тул цагийг автоматаар хурдасгасан (≈ 12 секундэд бүтэн уналт). Гаригийн эргэлт, агаар мандал, бусад биеийн таталцлыг тооцоогүй. Радарын хэмжилтэд ≈ 0.4 %-ийн алдаа оруулсан.",
    steps: ["Биет ба эхлэх зай r₀-г сонго (гаригийн радиусаар).", "«Суллах» товчоор туршилтын биеийг чөлөөт уналтад оруул.", "Унаж байх үед «Хэмжих» товчийг 4–6 удаа дарж r, v, a-г бүртгэ — графикт цэгүүд шулуун үүсгэхийг ажигла.", "Өөр биет (Сар, Бархасбадь…) сонгож давт: ижил зайд a хэд дахин өөр байна вэ?", "Туршилтын биеийн массыг 1 кг-аас 10 т болгож давт: a өөрчлөгдөх үү, F өөрчлөгдөх үү?", "Сүүлийн баганаас G-ийн дундаж утгыг гаргаж, лавлах утгатай харьцуул."],
    params: [
      { k: "body", n: "Татах биет", opts: GBOD.map((q) => [q[0], q[1]]), v: "earth" },
      { k: "r0", n: "Эхлэх зай r₀", u: "R", min: 2, max: 12, step: 0.5, v: 6 },
      { k: "m", n: "Туршилтын биеийн масс", opts: [[100, "100 кг"], [1, "1 кг"], [10000, "10 т"]], v: 100 },
    ],
    actions: [{ k: "drop", n: "Суллах", icon: "drop" }, { k: "rec", n: "Хэмжих", pri: true, icon: "plus" }, { k: "back", n: "Буцааж бэхлэх", icon: "reset" }],
    chart: { x: "lg r (км)", y: "lg a (м/с²)", type: "scatter", fit: true, series: GBOD.map((q) => ({ n: q[1], c: q[2] })) },
    cols: ["Биет", "m, кг", "r, км", "v, м/с", "a, м/с²", "F = m·a, Н", "G = a·r²/M"],
    reset() { Gs = []; bodies = new Set(); masses = new Set(); setBody(X.p.body); },
    onParam(k, v) { if (k === "body") { setBody(v); X.step(0); } else if (k === "r0") { place(true); X.step(0); } },
    onAction(k) {
      if (k === "drop") { if (landed || falling) place(false); falling = true; X.step(1); return; }
      if (k === "back") { place(false); return; }
      if (!falling) { X.note(landed ? "Бие гадаргад хүрсэн. «Буцааж бэхлэх», дараа нь «Суллах» товчийг дарна уу." : "Эхлээд «Суллах» товчоор биеийг чөлөөт уналтад оруулна уу — бэхлээтэй биеийн хурдатгалыг радараар хэмжих боломжгүй."); return; }
      const a = (GM / (rm * rm)) * (1 + 0.004 * gs()), vv = vm * (1 + 0.002 * gs()), m = +X.p.m, Gm = (a * rm * rm) / M;
      X.row([B[key].n, m, fmt.num(rm / 1e3, 6), +vv.toPrecision(5), +a.toPrecision(4), +(a * m).toPrecision(4), fmt.sci(Gm, 4)]);
      X.plot(Math.max(0, GBOD.findIndex((q) => q[0] === key)), +lg(rm / 1e3).toFixed(4), +lg(a).toFixed(4)); Gs.push(Gm); bodies.add(key); masses.add(m);
      if (Gs.length >= 3) X.step(2); if (bodies.size >= 2) X.step(3); if (masses.size >= 2) X.step(4);
      if (Gs.length >= 5) { const g = Gs.reduce((s, q) => s + q, 0) / Gs.length; X.step(5);
        X.result("<b>" + Gs.length + " хэмжилтийн дундаж: G = " + fmt.sci(g, 4) + " Н·м²/кг²</b> (лавлах утга 6.674×10⁻¹¹; зөрүү " + fmt.num(Math.abs(g / C.G - 1) * 100, 2) + " %).<br>Логарифм графикт биет бүрийн цэгүүд −2 налуутай зэрэгцээ шулуун үүсгэнэ: a ∝ 1/r². Шулуунуудын босоо зай нь lg M-ийн зөрүү: a ∝ M. Туршилтын биеийн массыг өөрчлөхөд a хэвээр, харин F = m·a масстай пропорциональ өснө. Гурвыг нэгтгэвэл F = G·M·m / r²."); }
    },
    tick(dt) {
      if (falling) { let rem = Math.min(dt, 0.1) * rate; while (rem > 1e-9) { const h = Math.min(rem, 0.004 * Math.sqrt((rm * rm * rm) / GM)); vm += (GM / (rm * rm)) * h * 0.5; rm -= vm * h; vm += (GM / (rm * rm)) * h * 0.5; t += h; rem -= h;
          if (rm <= Rm) { rm = Rm; falling = false; landed = true; X.note(B[key].n + (key === "jupiter" ? "-ийн үүлний давхаргад " : "-ийн гадаргад ") + fmt.num(vm / 1e3, 3) + " км/с хурдтай хүрлээ (" + fmt.time(t) + ")."); break; } }
        draw(); }
    },
    read() { const a = GM / (rm * rm), m = +X.p.m; return [["Төвөөс зай r", fmt.num(rm / 1e3, 6), "км"], ["r / R", (rm / Rm).toFixed(2)], ["Хурд v (Доплер)", falling || landed ? fmt.num(vm, 4) : "0", "м/с"], ["Хурдатгал a (радар)", falling ? fmt.num(a, 4) : "—", "м/с²"], ["Хүч F = m·a", falling ? fmt.num(a * m, 4) : "—", "Н"], ["Уналтын хугацаа", fmt.time(t)]]; },
    busy: () => falling,
    snap: () => ({ rm, vm, t, f: falling ? 1 : 0 }),
    load(s) { if (Number.isFinite(s.rm) && s.rm >= Rm && s.rm < 20 * Rm && Number.isFinite(s.vm) && Number.isFinite(s.t)) { rm = s.rm; vm = s.vm; t = s.t; falling = !!s.f; landed = false; draw(); } },
  };
} };

/* ======================= m02 — Кеплерийн хуулиуд =======================
   Төв хүч F ∝ 1/rⁿ-ийн оронд туршилтын биетийн хөдөлгөөнийг тоон аргаар (leapfrog) интегралдана; Кеплерийн томьёог урьдчилан ашиглахгүй.
   GM☉ = 1.32712×10¹¹ км³/с² = 990.69 (сая км)³/хоног². Бертраны теорем: битүү тойрог зам зөвхөн n = 2 (ба уян харимхай хүч)-д үүснэ. */
const NEXP = [[2, "n = 2 — Ньютоны таталцал", "#2563eb"], [2.2, "n = 2.2", "#dc2626"], [1.8, "n = 1.8", "#d97706"], [3, "n = 3", "#7c3aed"], [1, "n = 1", "#059669"]];
MODES.m02 = { title: "Кеплерийн хуулиуд", scene: { unit: 1e9, clock: { jd: SP.jdOf(2026, 1, 1), rate: 50, show: true }, sky: { mw: 0.5 } }, make(S, X) {
  const T = S.T, sys = S.system({ scale: "true", bodies: ["mercury", "venus", "earth", "mars", "jupiter"], sizeX: 400, sunMaxX: 12, spots: 0.3 }), AU = sys.AU;
  const GM = 990.693, g0 = GM / (AU * AU), VC = Math.sqrt(GM / AU), KMS = 1e6 / 86400;
  const tb = S.body({ k: "test", n: "Туршилтын биет", r: 3, proc: "rocky", color: "#cdbb9d", seed: 5, prio: 7 });
  const NT = 200, NL = 3000, sp = new Float32Array(NT * 9), sc = new Float32Array(NT * 9), lp = new Float32Array(NL * 3), C1 = [0.22, 0.74, 0.97], C2 = [0.96, 0.62, 0.04];
  const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.BufferAttribute(sp, 3)); sg.setAttribute("color", new T.BufferAttribute(sc, 3));
  const sm = new T.Mesh(sg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false })); sm.frustumCulled = false; sm.renderOrder = 0; S.root.add(sm);
  const lgm = new T.BufferGeometry(); lgm.setAttribute("position", new T.BufferAttribute(lp, 3));
  const ln = new T.Line(lgm, new T.LineBasicMaterial({ color: S.col("#ffd166"), transparent: true, opacity: 0.9, depthWrite: false })); ln.frustumCulled = false; ln.renderOrder = 1; S.root.add(ln);
  const rv = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7dd3fc", opacity: 0.9 }); rv.frustumCulled = false;
  const pq = new T.Vector3(), pQ = new T.Vector3(), mq = S.mark(() => pq, "Перигелий", { color: "#fca5a5" }), mQ = S.mark(() => pQ, "Афелий", { color: "#93c5fd" });
  let x = AU, z = 0, vx = 0, vz = -VC, tt = 0, th = 0, alive = true, nExp = 2, kk = 0.8, secDt = 20, secT = 0, secA = 0, secI = 0, areas = [], ti = 0, nTri = 0, nL = 0, lx = AU, lz = 0, rdPrev = 0, apo = null, peri = null, orb = null, nOrb = 0, armed = false, rmin = AU, rmax = AU, thMark = 0, tMark = 0, lastJd = S.clock.jd, nRows = 0, ns = new Set();
  const idx = (n) => Math.max(0, NEXP.findIndex((q) => q[0] === n));
  const ratio = () => (areas.length >= 2 ? Math.max(...areas.slice(-6)) / Math.min(...areas.slice(-6)) : 0);
  function tri(ax, az, bx, bz, odd) { const o = ti * 9, c = odd ? C1 : C2; sp[o] = sp[o + 1] = sp[o + 2] = 0; sp[o + 3] = ax; sp[o + 4] = 0; sp[o + 5] = az; sp[o + 6] = bx; sp[o + 7] = 0; sp[o + 8] = bz; for (let q = 0; q < 3; q++) { sc[o + q * 3] = c[0]; sc[o + q * 3 + 1] = c[1]; sc[o + q * 3 + 2] = c[2]; } ti = (ti + 1) % NT; nTri = Math.min(nTri + 1, NT); }
  function pushL() { if (nL >= NL) { lp.copyWithin(0, 600 * 3); nL -= 600; } lp[nL * 3] = x; lp[nL * 3 + 1] = 0; lp[nL * 3 + 2] = z; nL++; }
  function commit() { sg.attributes.position.needsUpdate = sg.attributes.color.needsUpdate = true; sg.setDrawRange(0, nTri * 3); lgm.attributes.position.needsUpdate = true; lgm.setDrawRange(0, nL); const p = rv.geometry.attributes.position; p.setXYZ(1, x, 0, z); p.needsUpdate = true; S.V.wake(); }
  function record() {
    if (!orb) return; const a = (orb.q + orb.Q) / 2 / AU, Ty = orb.T / 365.25, ar = ratio();
    X.row([nExp, kk, +(orb.q / AU).toFixed(4), +(orb.Q / AU).toFixed(4), +a.toFixed(4), +Ty.toFixed(4), +((Ty * Ty) / (a * a * a)).toFixed(4), +orb.prec.toFixed(1), ar ? +ar.toFixed(3) : "—"]);
    X.plot(idx(nExp), +lg(a).toFixed(4), +lg(Ty).toFixed(4)); orb = null; nRows++; ns.add(nExp); X.step(2); if (nRows >= 3) X.step(3); if (ns.size >= 2) X.step(4);
    if (nRows >= 4 && ns.size >= 2) { X.step(5); X.result("<b>2-р хууль</b> (тэнцүү хугацаанд тэнцүү талбай) n-ийн ямар ч утгад биелнэ: талбайн харьцаа ≈ 1.00 — энэ нь таталцлын биш, <b>төв хүчний</b> (өнцгийн импульс хадгалагдах) шинж.<br><b>1-р хууль</b> (битүү эллипс, Нар фокуст) зөвхөн <b>n = 2</b>-т биелнэ: бусад n-д перигелий тойрог бүрд эргэж «сарнай» хэлбэр үүснэ, n = 3-т тогтвортой тойрог зам огт байхгүй.<br><b>3-р хууль</b> T² = a³ (T²/a³ = 1) мөн зөвхөн n = 2-т: lg T – lg a графикийн налуу 1.5. Тиймээс Кеплерийн гурван хууль хамтдаа таталцал яг 1/r² хуультайг баталдаг."); }
  }
  function done(o) { orb = o; nOrb++; if (armed) { armed = false; record(); } }
  function apsis(tp, r, bt, bth) { const cur = { r, th: th - bth, t: tt - bt }, prev = tp ? apo : peri; if (tp) { apo = cur; pQ.set(x, 0, z); mQ.show(true); } else { peri = cur; pq.set(x, 0, z); mq.show(true); } if (prev && peri && apo) done({ T: cur.t - prev.t, q: peri.r, Q: apo.r, prec: (cur.th - prev.th) * R2D - 360 }); }
  function launch(fr) {
    nExp = +X.p.n; kk = +X.p.k; x = AU; z = 0; vx = 0; vz = -kk * VC; tt = 0; th = 0; alive = true; orb = null; nOrb = 0; armed = false; areas = []; secT = 0; secA = 0; secI = 0; nTri = 0; ti = 0; nL = 0; lx = x; lz = z; rdPrev = 0; rmin = rmax = AU; thMark = 0; tMark = 0;
    const a0 = kk * kk < 1.9 ? 1 / (2 - kk * kk) : 10; secDt = clamp((Math.pow(a0, 1.5) * 365.25) / 12, 6, 240);
    apo = kk < 1 ? { r: AU, th: 0, t: 0 } : null; peri = kk > 1 ? { r: AU, th: 0, t: 0 } : null; mq.show(!!peri); mQ.show(!!apo); pq.set(x, 0, z); pQ.set(x, 0, z);
    pushL(); commit(); tb.pos.set(x, 0, z); lastJd = S.clock.jd;
    if (fr) { const Q = kk < 1 ? 1 : Math.min(2 * a0 - 1, 11), w = 2.5 * Math.max(1.7, Q) * AU; S.frame({ center: [0, 0, 0], w, h: w * 0.6, dir: [0, 1, 0.75] }, 0.6); }
  }
  return {
    goal: "Кеплерийн гурван хууль <b>яагаад</b> биелдгийг туршина. Туршилтын биетийг Нарны эргэн тойронд хөөргөж, тойрог замыг нь тоон аргаар бодуулна. Дараа нь таталцлын хуулийн зэргийг өөрчилж (F ∝ 1/rⁿ), аль хууль <b>зөвхөн 1/r²</b>-д биелдгийг, аль нь ямар ч төв хүчинд биелдгийг хэмжилтээр ялгана.",
    kit: ["Нар, Буд–Бархасбадийн бодит тойрог зам (JPL-ийн элемент)", "Туршилтын биет (1 а.н.-ээс хөөргөнө)", "Тоон интегратор (leapfrog) — хүчний хуулийн зэрэг n-ийг сонгоно", "Тэнцүү хугацааны секторын талбай хэмжигч", "Перигелий/афелийн тэмдэглэгч, үе хэмжигч"],
    theory: "<b>1-р хууль:</b> гариг эллипсээр хөдөлж, Нар нэг фокуст нь оршино. <b>2-р хууль:</b> радиус-вектор тэнцүү хугацаанд тэнцүү талбай зурна. <b>3-р хууль:</b> T² ∝ a³ (жил, а.н.-ээр T² = a³).<br>Ньютон эдгээрийг хүчний хуулиас гаргасан. Энд хурдатгалыг a(r) = a₀·(1 а.н. / r)ⁿ гэж авна (a₀ — Нарны 1 а.н. дэх бодит таталцал, 5.93 мм/с²).<br>Хүч төв рүү чиглэсэн л бол өнцгийн импульс L = m·r·v⊥ хадгалагдана → секторын хурд dA/dt = L/2m тогтмол (2-р хууль) — n хамаарахгүй.<br>Харин тойрог зам <b>битүү</b> байх нь зөвхөн n = 2-т (Бертраны теорем): бусад тохиолдолд перигелий тойрог бүрд Δφ = 360°·(1/√(3 − n) − 1) орчим эргэнэ. n ≥ 3 бол тогтвортой тойрог зам байхгүй.<br>Хөөргөх хурд: k = v / v<sub>тойрог</sub> (v<sub>тойрог</sub> = 29.78 км/с). n = 2-т k = 1 → тойрог, k = √2 → зугтах хурд.",
    safety: "Нар ба гаригуудын хэмжээг харагдахуйц томруулсан (гариг ×400, Нар ×12); зай, хурд, хугацаа бодит. Гаригуудын таталцлыг тооцоогүй (хоёр биеийн бодлого). n ≠ 2 бол зохиомол ертөнц — гаригуудын бодит тойрог замыг зөвхөн харьцуулах зорилгоор үлдээсэн.",
    steps: ["n = 2 дээр хөөргөх хурд k-г 0.6–1.3 хооронд өөрчилж тойрог замын хэлбэрийг ажигла.", "Улбар шар / цэнхэр секторууд — тэнцүү хугацааных. Заалтаас талбайн харьцааг унш.", "«Хэмжих» товчийг дар: бүтэн тойрог дуусахад q, Q, a, T, T²/a³ хүснэгтэд орно.", "k-ийн 3–4 утгад давтаж, графикийн налуу 1.5 (T² ∝ a³) болохыг шалга.", "n-ийг 2.2, 1.8, 1, 3 болгож давт: перигелий эргэх үү? T²/a³ тогтмол уу? Талбайн харьцаа өөрчлөгдөх үү?", "Аль хууль зөвхөн 1/r²-д, аль нь бүх төв хүчинд биелдгийг дүгнэ."],
    params: [
      { k: "n", n: "Хүчний хууль F ∝ 1/rⁿ", opts: NEXP.map((q) => [q[0], q[1]]), v: 2 },
      { k: "k", n: "Хөөргөх хурд k = v / v тойрог", min: 0.5, max: 1.35, step: 0.05, v: 0.8 },
      { k: "speed", n: "Цагийн хурд", opts: [[50, "50 хоног/с"], [10, "10 хоног/с"], [200, "200 хоног/с"], [730.5, "2 жил/с"]], v: 50 },
      { k: "refs", n: "Бодит гаригууд", bool: true, v: true },
    ],
    actions: [{ k: "launch", n: "Дахин хөөргөх", icon: "play" }, { k: "rec", n: "Хэмжих", pri: true, icon: "plus" }],
    chart: { x: "lg a (а.н.)", y: "lg T (жил)", type: "scatter", fit: true, series: NEXP.map((q) => ({ n: "n = " + q[0], c: q[2] })) },
    cols: ["n", "k", "q, а.н.", "Q, а.н.", "a = (q+Q)/2", "T, жил", "T²/a³", "Перигелийн эргэлт, °", "Талбайн их/бага"],
    reset() { nRows = 0; ns = new Set(); S.clock.rate = +X.p.speed; launch(true); for (const k of sys.keys) { sys.b[k].show(!!X.p.refs); sys.orbits[k].show(!!X.p.refs); } },
    onParam(k, v) {
      if (k === "speed") { S.clock.rate = +v; return; }
      if (k === "refs") { for (const q of sys.keys) { sys.b[q].show(!!v); sys.orbits[q].show(!!v); } return; }
      launch(true); X.step(k === "n" ? 4 : 0);
    },
    onAction(k) {
      if (k === "launch") { launch(true); return; }
      if (!alive) { X.note("Биет тойрог замд алга. k эсвэл n-ийг өөрчилж дахин хөөргөнө үү."); return; }
      if (orb) record(); else { armed = true; X.note("Бүтэн тойрог дуусмагц хэмжилт хүснэгтэд бүртгэгдэнэ."); }
    },
    tick() {
      const jd = S.clock.jd; let rem = jd - lastJd, dirty = false; lastJd = jd; if (!alive || !(rem > 0)) return; if (rem > 6000) rem = 6000;
      while (rem > 1e-9) {
        let r = Math.hypot(x, z), a = g0 * Math.pow(AU / r, nExp); const h = Math.min(rem, 0.012 * Math.sqrt(r / a), 1.5), x0 = x, z0 = z; rem -= h;
        vx -= ((a * x) / r) * h * 0.5; vz -= ((a * z) / r) * h * 0.5; x += vx * h; z += vz * h; r = Math.hypot(x, z); a = g0 * Math.pow(AU / r, nExp); vx -= ((a * x) / r) * h * 0.5; vz -= ((a * z) / r) * h * 0.5; tt += h;
        const cr = x0 * z - z0 * x, dth = -Math.atan2(cr, x0 * x + z0 * z); th += dth; secA += (0.5 * Math.abs(cr)) / (AU * AU); secT += h;
        if (secT >= secDt) { areas.push((secA * secDt) / secT); if (areas.length > 8) areas.shift(); secA = 0; secT = 0; secI++; if (secI === 3) X.step(1); }
        rmin = Math.min(rmin, r); rmax = Math.max(rmax, r); const rd = (x * vx + z * vz) / r;
        if (rmax - rmin > 2e-3 * AU) { const fb = rd / (rd - rdPrev || 1); if (rdPrev < 0 && rd >= 0) apsis(0, r, h * fb, dth * fb); else if (rdPrev > 0 && rd <= 0) apsis(1, r, h * fb, dth * fb); }
        else if (th - thMark >= TAU) { done({ T: tt - tMark, q: rmin, Q: rmax, prec: 0 }); thMark += TAU; tMark = tt; }
        rdPrev = rd;
        if ((x - lx) * (x - lx) + (z - lz) * (z - lz) > 0.0012 * r * r) { tri(lx, lz, x, z, secI & 1); pushL(); lx = x; lz = z; dirty = true; }
        if (r > 45 * AU) { alive = false; armed = false; X.note("Биет Нарны аймгаас зугтлаа — битүү тойрог зам үүссэнгүй (үе хэмжих боломжгүй)."); break; }
        if (r < sys.sun.r * 1.05) { alive = false; armed = false; X.note("Биет Наранд унав" + (nExp >= 3 ? " — n ≥ 3 үед тогтвортой тойрог зам байдаггүй." : ".")); break; }
      }
      tb.pos.set(x, 0, z); tb.spin(tt * 0.3); if (dirty) commit();
    },
    read() { const r = Math.hypot(x, z), ar = ratio(); return [["Нарнаас зай r", (r / AU).toFixed(3), "а.н."], ["Хурд v", (Math.hypot(vx, vz) * KMS).toFixed(2), "км/с"], ["Сүүлийн секторын талбай", areas.length ? areas[areas.length - 1].toFixed(4) : "—", "а.н.²"], ["Талбайн их/бага харьцаа", ar ? ar.toFixed(3) : "—"], ["Бүтэн тойрог", nOrb], ["Перигелийн эргэлт", orb ? orb.prec.toFixed(1) : "—", "°/тойрог"]]; },
    snap: () => ({ x, z, vx, vz, tt }),
    load(s) { if ([s.x, s.z, s.vx, s.vz, s.tt].every(Number.isFinite) && Math.hypot(s.x, s.z) < 45 * AU) { launch(false); x = s.x; z = s.z; vx = s.vx; vz = s.vz; tt = s.tt; lx = x; lz = z; rmin = rmax = Math.hypot(x, z); apo = peri = null; mq.show(false); mQ.show(false); nL = 0; pushL(); commit(); } },
  };
} };

/* ======================= m03 — Ньютоны хөдөлгөөний хуулиуд =======================
   NASA-гийн DART туршилт (2022-09-26). Эх сурвалж: Daly et al. 2023, Nature 616, 443 (мөргөлтийн масс 579.4 кг, хурд 6.1449 км/с, Диморфын масс ≈ 4.3×10⁹ кг);
   Thomas et al. 2023, Nature 616, 448 (тойрох үе 11 ц 55.3 мин → 11 ц 22.3 мин, ΔT = −33.0 ± 1.0 мин); Cheng et al. 2023, Nature 616, 457 (β ≈ 3.6, Δv ≈ −2.7 мм/с).
   Дидим Ø ≈ 780 м, Диморф Ø ≈ 151 м (дундаж), тойрог замын радиус ≈ 1.19 км. β = 1.9 («нягт хад») ба β = 1 нь харьцуулах таамаг утга. */
/* rubble(S, бие, o) — жигд бус «нуранги овоо» астероид: kit-ийн гөлгөр бөмбөрцгийг нууж, шуугианаар хэлбэржүүлсэн, тогоотой тор ба гадаргад суусан
   бул чулуунуудыг (instanced) биеийн эргэдэг бүлэгт нэмнэ. Хэлбэрийг DART/DRACO, LICIACube-ийн зургаас бүдүүвчлэн авсан (Daly et al. 2023): Дидим — экваторын
   хяртай «ээрүүл» хэлбэр, Диморф — хавтгайдуу зууван (≈ 177 × 174 × 116 м), бүхэлдээ бул чулуугаар хучигдсан. Нарийн хуулбар биш. */
function rubble(S, b, o) {
  const T = S.T, nz = S.noise3(o.seed), seg = S.lo ? o.seg[0] : o.seg[1], geo = new T.SphereGeometry(1, seg, Math.round(seg * 0.6)), P = geo.attributes.position, N = geo.attributes.normal, col = new Float32Array(P.count * 3);
  const rr = SP.rng(o.seed * 7 + 1), cr = [], sc = o.scale || [1, 1, 1];
  for (let i = 0; i < o.craters; i++) { const u = rr() * 2 - 1, a = rr() * TAU, q = Math.sqrt(1 - u * u); cr.push([q * Math.cos(a), u, q * Math.sin(a), 0.09 + 0.3 * rr() * rr(), 0.5 + 0.5 * rr()]); }
  const rad = (x, y, z) => {   // нэгж чиглэл → радиус (нэгж бөмбөрцөгтэй харьцуулсан)
    let k = 1 + o.amp * (2 * nz(x * 1.4 + 3, y * 1.4, z * 1.4, 3) - 1) + o.amp * 0.5 * (2 * nz(x * 4 + 7, y * 4, z * 4, 3) - 1) + o.amp * 0.2 * (2 * nz(x * 13, y * 13 + 5, z * 13, 2) - 1);
    if (o.ridge) k += o.ridge * Math.exp(-(y * y) / 0.05);
    for (const c of cr) { const d = Math.acos(clamp(x * c[0] + y * c[1] + z * c[2], -1, 1)) / c[3]; if (d < 1.5) k += c[3] * c[4] * (d < 1 ? -0.26 * (1 - d * d) * (1 - d * d) + 0.05 * d * d * d * d : 0.1 * (1.5 - d)); }
    return k;
  };
  const d0 = new T.Vector3(), t1 = new T.Vector3(), t2 = new T.Vector3(), p0 = new T.Vector3(), pa = new T.Vector3(), pb = new T.Vector3(), up = new T.Vector3();
  const surf = (v, out) => out.copy(v).normalize().multiplyScalar(rad(out.x, out.y, out.z)), fin = (v) => v.set(v.x * sc[0], v.y * sc[1], v.z * sc[2]);
  for (let i = 0; i < P.count; i++) {
    d0.fromBufferAttribute(P, i).normalize(); up.set(0, 1, 0); if (Math.abs(d0.y) > 0.9) up.set(1, 0, 0); t1.crossVectors(up, d0).normalize(); t2.crossVectors(d0, t1);
    surf(d0, p0); const k0 = p0.length(); fin(p0); fin(surf(pa.copy(d0).addScaledVector(t1, 0.03), pa)); fin(surf(pb.copy(d0).addScaledVector(t2, 0.03), pb)); pa.sub(p0); pb.sub(p0); t1.crossVectors(pa, pb).normalize(); if (t1.dot(d0) < 0) t1.negate();
    P.setXYZ(i, p0.x, p0.y, p0.z); N.setXYZ(i, t1.x, t1.y, t1.z);
    const al = (0.62 + 0.55 * nz(d0.x * 3 + 11, d0.y * 3, d0.z * 3, 3)) * (0.82 + 0.36 * nz(d0.x * 17, d0.y * 17, d0.z * 17 + 3, 2)) * clamp(0.55 + 0.45 * k0, 0.6, 1.15), w = nz(d0.x * 2 + 5, d0.y * 2 + 5, d0.z * 2, 2);
    col[i * 3] = al * (1 + 0.06 * w); col[i * 3 + 1] = al; col[i * 3 + 2] = al * (1 - 0.08 * w);
  }
  geo.setAttribute("color", new T.BufferAttribute(col, 3)); geo.computeBoundingSphere();
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 128; const cx = cv.getContext("2d"), im = cx.createImageData(256, 128), rb = SP.rng(o.seed + 99);
  for (let i = 0; i < 256 * 128; i++) { const v = Math.round(110 + 110 * rb() * rb() + (rb() < 0.04 ? 60 : 0)); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = Math.min(255, v); im.data[i * 4 + 3] = 255; }
  cx.putImageData(im, 0, 0); const bt = new T.CanvasTexture(cv); bt.wrapS = bt.wrapT = T.RepeatWrapping; bt.repeat.set(5, 3); S.onDispose(() => bt.dispose());
  const c0 = S.col(o.color), mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ color: c0, vertexColors: true, roughness: 1, metalness: 0, emissive: c0.clone().multiplyScalar(0.035), bumpMap: bt, bumpScale: o.bump ?? 0.8 }));
  b.mesh.material.visible = false; b.mesh.add(mesh);
  const dv = new T.Vector3();
  S.rocks({ n: S.lo ? o.rocks[0] : o.rocks[1], seed: o.seed + 5, color: o.rockColor || o.color, geo: S.rockGeo(o.seed + 5, S.lo ? 1 : 2), parent: b.mesh,
    at: (i, r) => { const u = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - u * u); surf(dv.set(q * Math.cos(a), u, q * Math.sin(a)), dv); const s = o.rs * (0.35 + 2.4 * Math.pow(r(), 5) + 0.5 * r()); dv.multiplyScalar(1 + s * 0.25); fin(dv); return { p: [dv.x, dv.y, dv.z], s: [s * (0.8 + 0.5 * r()), s * (0.55 + 0.4 * r()), s * (0.8 + 0.5 * r())] }; } });
  return mesh;
}
const SURF = { rubble: [3.6, "Нуранги овоо — β ≈ 3.6 (бодит хэмжилт)", "нуранги овоо"], solid: [1.9, "Нягт хад — β ≈ 1.9 (таамаг)", "нягт хад"], none: [1, "Хаягдалгүй наалдах — β = 1", "хаягдалгүй"] };
MODES.m03 = { title: "Ньютоны хөдөлгөөний хуулиуд", scene: { unit: 1, sun: { pos: [5e6, 4.2e6, 5.5e6], r: 3e4 }, sky: { mw: 0.55 }, ambient: 0.035, nearMax: 2, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, gs = gz(303), A0 = 1190, T0 = 11.921 * 3600, MU = (4 * Math.PI * Math.PI * A0 * A0 * A0) / (T0 * T0), MD = 4.3e9, V0 = (TAU * A0) / T0, RD = 75.5, PARK = 3000, SC = 14;
  const did = S.body({ k: "didymos", n: "Дидим", r: 390, proc: "rocky", color: "#7a746b", pp: [2.4, 0, 0.6, 0.5], seed: 11, fl: 0.1, prio: 3 });
  const dim = S.body({ k: "dimorphos", n: "Диморф", r: RD, proc: "rocky", color: "#9a948a", pp: [3.2, 0, 0.4, 0.4], seed: 23, parent: did, prio: 5 });
  const dart = S.body({ k: "dart", n: "DART хөлөг (×14 томруулсан)", r: 1, proc: "flat", colors: ["#f8fafc"], flat: true, prio: 7 }), model = craft(S, "dart"); model.scale.setScalar(SC); dart.g.add(model); dart.rExt = 130;
  rubble(S, did, { seed: 11, seg: [72, 128], amp: 0.045, ridge: 0.075, craters: 16, color: "#8b847a", rockColor: "#7d766c", rocks: [200, 520], rs: 0.022, bump: 0.7 });
  rubble(S, dim, { seed: 23, seg: [48, 88], amp: 0.06, craters: 7, color: "#9c958a", rockColor: "#8d867b", rocks: [220, 560], rs: 0.06, scale: [1.17, 0.77, 1.15], bump: 0.9 });
  S.circle(A0, { color: "#7f9cc4", opacity: 0.5, n: 200 });
  const el = { a: A0, e: 0, w: 0, T: T0 };
  const orbN = S.orbit({ at: (u) => { const nu = u * TAU, rr = (el.a * (1 - el.e * el.e)) / (1 + el.e * Math.cos(nu)); return [rr * Math.cos(nu + el.w), 0, rr * Math.sin(nu + el.w)]; }, color: "#fbbf24", opacity: 0.95, n: 220 });
  const plume = S.glow(dart, { size: 130, color: "#9fd0ff", k: 0, fall: 2.4 }); plume.position.set(0, 0, 1.3 * SC);
  const flash = S.glow([0, 0, 0], { size: 700, color: "#fff1d0", k: 0, fall: 2.2 });
  const NE = S.lo ? 130 : 300, ed = new Float32Array(NE * 4), er = SP.rng(77), tp = [0, 0, 0], eo = { p: tp, s: 1, a: 0 };
  const ej = S.puffs({ n: NE, gain: S.q === "hi" ? 0.16 : 0.4, at: () => ({ p: [0, -1e6, 0], s: 1, a: 0, c: [0.82, 0.76, 0.68] }) });
  const mk = S.mark(() => dart.pos, "", { color: "#fde68a" }); mk.show(false);
  let dx = A0, dz = 0, dvx = 0, dvz = V0, ts = 0, rate = 3600, seq = null, queue = [], dvShow = 0, ejT = -1, nAct = 0, flT = -1, impacted = false, lastDv = 0, kinds = new Set(), nHit = 0, nBurn = 0;
  function elems() { const r = Math.hypot(dx, dz), v2 = dvx * dvx + dvz * dvz, rvv = dx * dvx + dz * dvz, ex = ((v2 - MU / r) * dx - rvv * dvx) / MU, ez = ((v2 - MU / r) * dz - rvv * dvz) / MU; el.a = 1 / (2 / r - v2 / MU); el.e = Math.hypot(ex, ez); el.w = Math.atan2(ez, ex); el.T = TAU * Math.sqrt((el.a * el.a * el.a) / MU); orbN.update(true); }
  function circ(phi) { dx = A0 * Math.cos(phi); dz = A0 * Math.sin(phi); dvx = -V0 * Math.sin(phi); dvz = V0 * Math.cos(phi); impacted = false; elems(); orbN.show(false); }
  function park() { dart.show(true); dart.pos.set(A0, 0, PARK); dvShow = 0; }
  const hm = (s) => Math.floor(s / 3600) + " ц " + ((s % 3600) / 60).toFixed(1) + " мин";
  function start(k) {
    const m = +X.p.m; park();
    if (k === "burn") seq = { k, t: 0, dur: 1.6, m, F: +X.p.F, tau: +X.p.tau };
    else if (k === "coast") seq = { k, t: 0, dur: 1.2, m };
    else { const p0 = Math.atan2(dz, dx); circ(p0); const rem = (TAU - ((p0 % TAU) + TAU) % TAU) % TAU; seq = { k, t: 0, ph: 0, p0, rem, d0: clamp(rem / 3, 0.25, 1.2), m, v: +X.p.v, beta: (SURF[X.p.surf] || SURF.rubble)[0], surf: SURF[X.p.surf] ? X.p.surf : "rubble" }; }
  }
  function impact() {
    const q = seq, J = q.beta * q.m * q.v * 1e3, dv = J / MD; dvz -= dv; impacted = true; elems(); orbN.show(true); dart.show(false); lastDv = dv;
    flT = 0; flash.position.set(dx, 0, dz + RD); ejT = 0; nAct = Math.round(NE * clamp((q.beta - 1) / 2.6, 0, 1));
    for (let i = 0; i < NE; i++) { const ct = 1 - er() * (1 - Math.cos(1.13)), st = Math.sqrt(1 - ct * ct), ph = er() * TAU, u = er(); ed[i * 4] = st * Math.cos(ph); ed[i * 4 + 1] = st * Math.sin(ph); ed[i * 4 + 2] = ct; ed[i * 4 + 3] = 25 + 380 * u * u; }
    // «хэмжилт»: шинэ үеийг ±0.3 мин-ийн алдаатай тогтоож (харилцан халхлалтын цаг), түүнээс Δv-г буцааж бодно
    const Tm = el.T + 18 * gs(), am = Math.cbrt((MU * Tm * Tm) / (4 * Math.PI * Math.PI)), vm = Math.sqrt(Math.max(0, MU * (2 / A0 - 1 / am))), dvm = V0 - vm, p = (q.m * q.v * 1e3) / 1e6;
    X.row(["Мөргөлт: " + q.v + " км/с, " + SURF[q.surf][2], "Диморф, 4.3×10⁹ кг", fmt.sci(J, 3), fmt.num(dvm * 1e3, 3) + " мм/с", fmt.num(dv * 1e3, 3) + " мм/с", fmt.num((Tm - T0) / 60, 3) + " мин"]);
    X.plot(Object.keys(SURF).indexOf(q.surf), +p.toFixed(3), +(dvm * 1e3).toFixed(3)); nHit++; kinds.add("hit"); X.step(3); if (nHit >= 2) X.step(4);
    X.note("Мөргөлөө! Диморфын тойрох үе " + hm(T0) + " → " + hm(Tm) + ". Импульсийн өсгөлт β = " + fmt.num((dvm * MD) / (q.m * q.v * 1e3), 3) + ".");
    concl();
  }
  function concl() { if (kinds.size >= 3) { X.step(5); X.result("<b>1-р хууль:</b> хөдөлгүүр унтраалттай үед хөлгийн хурд өөрчлөгдөөгүй (Δv ≈ 0) — хүч үгүй бол бие шулуун жигд хөдөлсөөр байна.<br><b>2-р хууль:</b> хөдөлгүүрийн импульс F·τ хөлгийн хурдыг Δv = F·τ / m-ээр өөрчилсөн; ижил импульс 580 кг хөлгийг м/с-ээр, 4.3 тэрбум кг Диморфыг ердөө мм/с-ээр хурдасгана.<br><b>3-р хууль:</b> хөлөг Диморфод үзүүлсэн хүчтэй тэнцүү, эсрэг хүчээр зогссон; хөлгийн алдсан импульс m·v Диморфод шилжсэн. Цаашлаад урагш шидэгдсэн хаягдал чулуу, тоос Диморфыг <b>буцааж түлхэж</b> (тийрэлтийн хөдөлгөөн) импульсийг β ≈ 3.6 дахин өсгөсөн — бодит DART-д тойрох үе 33 минутаар богиноссон."); } }
  S.clock.text = () => (seq && seq.k === "hit" ? "Мөргөлтийн дараалал (удаашруулсан)" : "Диморфын тойрох үе: " + hm(el.T));
  return {
    goal: "Ньютоны <b>гурван хуулийг</b> NASA-гийн DART хөлгийн бодит туршилтаар шалгана. Хөдөлгүүр унтраалттай үед хурд хадгалагдахыг (1-р хууль), хөдөлгүүрийн импульсээр хурд Δv = F·τ / m өөрчлөгдөхийг (2-р хууль), хөлөг <b>Диморф</b> астероидыг мөргөхөд импульс шилжиж тойрох үе нь богиносохыг (3-р хууль) хэмжинэ.",
    kit: ["Дидим (Ø 780 м) – Диморф (Ø 151 м) хос астероид", "DART хөлөг: масс, хурдыг тохируулна (14 дахин томруулж үзүүлсэн)", "Доплерийн хурд хэмжигч (Дэлхийн антеннаас)", "Тойрох үе хэмжигч (харилцан халхлалтын цаг)", "Хаягдал бодисын үүл"],
    theory: "<b>1-р хууль (инерц):</b> гадны хүч үгүй бол бие тайван эсвэл шулуун жигд хөдөлнө: F = 0 → Δv = 0.<br><b>2-р хууль:</b> F = m·a, импульсийн хэлбэрээр <b>F·τ = m·Δv</b>. Ижил импульс их масстай биеийг бага хурдасгана.<br><b>3-р хууль:</b> үйлчлэл = эсрэг үйлчлэл. Мөргөлтөд импульс хадгалагдана: M·Δv = β·m·v. β = 1 бол хөлөг зүгээр наалдана; β > 1 бол мөргөлтөөс урагш шидэгдсэн хаягдал нэмэлт түлхэлт өгнө.<br>DART: m = 579 кг, v = 6.14 км/с, M ≈ 4.3×10⁹ кг → β = 1 үед Δv ≈ 0.83 мм/с; хэмжсэн нь ≈ 2.7 мм/с (β ≈ 3.6).<br>Диморфын хурд (174 мм/с) багасахад тойрог зам нь агшиж үе богиносно: ΔT/T ≈ 3·Δv/v.",
    safety: "Хөлгийг 14 дахин томруулсан бөгөөд мөргөлтөөс өмнө 3 км зайд «зогсоож» үзүүлсэн — бодит хөлөг 6.1 км/с хурдтай тасралтгүй ойртсон. Мөргөлтийг эсрэг чиглэлээс яг төвд (бодит өнцөг ≈ 10°-аар зөрсөн) гэж үзсэн. Хаягдлын үүлийн хурд, хэмжээ чанарын зураглал. β = 1.9 ба 1 нь харьцуулах таамаг утга.",
    steps: ["«Инерцээр нисэх» — хөдөлгүүр унтраалттай 100 с-ийн турш хурдны өөрчлөлтийг хэмж.", "«Хөдөлгүүр асаах» — түлхэх хүч F, хугацаа τ-г сонгож Δv-г хэмж; F·τ / m-тэй тулга.", "Хөлгийн массыг өөрчилж хөдөлгүүрийг дахин асаа: ижил импульсэд Δv хэрхэн өөрчлөгдөх вэ?", "«Мөргүүлэх» — Диморфын тойрох үе хэд болсныг, шар шугамаар шинэ тойрог замыг ажигла.", "Масс, хурд, гадаргын төрлийг өөрчилж 2–3 удаа мөргүүл: Δv нь m·v-тэй шугаман уу?", "Гурван хуулийг хүснэгтийн мөрүүдээр тайлбарла."],
    params: [
      { k: "m", n: "Хөлгийн масс m", u: "кг", min: 300, max: 1200, step: 10, v: 580 },
      { k: "v", n: "Мөргөх хурд v", u: "км/с", min: 3, max: 10, step: 0.1, v: 6.1 },
      { k: "surf", n: "Диморфын гадарга", opts: Object.keys(SURF).map((k) => [k, SURF[k][1]]), v: "rubble" },
      { k: "F", n: "Хөдөлгүүрийн түлхэх хүч F", u: "Н", min: 1, max: 90, step: 1, v: 22 },
      { k: "tau", n: "Асаах хугацаа τ", opts: [[60, "60 с"], [30, "30 с"], [120, "120 с"]], v: 60 },
      { k: "speed", n: "Цагийн хурд", opts: [[3600, "1 цаг/с"], [600, "10 мин/с"], [10800, "3 цаг/с"]], v: 3600 },
    ],
    actions: [{ k: "coast", n: "Инерцээр нисэх", icon: "timer" }, { k: "burn", n: "Хөдөлгүүр асаах", icon: "play" }, { k: "hit", n: "Мөргүүлэх", pri: true, icon: "zap" }],
    chart: { x: "Хөлгийн импульс m·v, ×10⁶ кг·м/с", y: "Диморфын Δv, мм/с", type: "scatter", fit: true, series: [{ n: "β ≈ 3.6", c: "#dc2626" }, { n: "β ≈ 1.9", c: "#d97706" }, { n: "β = 1", c: "#2563eb" }] },
    cols: ["Туршилт", "Бие, масс", "Импульс F·τ, Н·с", "Δv хэмжсэн", "Δv = F·τ / m", "ΔT"],
    reset() { seq = null; queue = []; ts = 0; ejT = flT = -1; kinds = new Set(); nHit = nBurn = 0; lastDv = 0; rate = +X.p.speed; circ(2.2); park(); plume.material.uniforms.uK.value = 0; flash.material.uniforms.uK.value = 0; for (let i = 0; i < NE; i++) { eo.a = 0; tp[1] = -1e6; ej.set(i, eo); } ej.commit(); dim.pos.set(dx, 0, dz);
      S.view({ pos: [2240, 810, 4220], target: [760, 0, 1500] }, 0); },
    onParam(k, v) { if (k === "speed") rate = +v; },
    onAction(k) { if (queue.length >= 3) { X.note("Өмнөх туршилтууд дуусахыг хүлээнэ үү."); return; } queue.push(k); },
    tick(dt) {
      dt = Math.min(dt, 0.1); if (!seq && queue.length) start(queue.shift());
      let sim = dt * rate;
      if (seq) { const q = seq; q.t += dt;
        if (q.k === "burn") { const s = clamp(q.t / q.dur, 0, 1); dvShow = ((q.F * q.tau) / q.m) * s; dart.pos.z = PARK - 90 * s * s; plume.material.uniforms.uK.value = (S.q === "hi" ? 1.2 : 2.6) * (s < 1 ? 1 : 0);
          if (q.t >= q.dur) { const J = q.F * q.tau, dvm = (J / q.m) * (1 + 0.006 * gs()); X.row(["Хөдөлгүүр: " + q.F + " Н × " + q.tau + " с", "Хөлөг, " + q.m + " кг", fmt.num(J, 4), fmt.num(dvm, 4) + " м/с", fmt.num(J / q.m, 4) + " м/с", "—"]); kinds.add("burn"); nBurn++; X.step(1); if (nBurn >= 2) X.step(2); plume.material.uniforms.uK.value = 0; seq = null; concl(); } }
        else if (q.k === "coast") { dvShow = 0; if (q.t >= q.dur) { X.row(["Инерцийн нислэг: F = 0, 100 с", "Хөлөг, " + q.m + " кг", "0", (2e-4 * gs()).toFixed(4) + " м/с", "0 м/с", "—"]); kinds.add("coast"); X.step(0); seq = null; concl(); } }
        else { sim = 0;
          if (q.ph === 0) { const s = clamp(q.t / q.d0, 0, 1), phi = q.p0 + q.rem * s * s * (3 - 2 * s); dx = A0 * Math.cos(phi); dz = A0 * Math.sin(phi); if (s >= 1) { circ(0); q.ph = 1; q.t = 0; } }
          else if (q.ph === 1) { const s = clamp(q.t / 1.5, 0, 1); dart.pos.set(A0, 0, lerp(PARK, RD + 6, s * s)); plume.material.uniforms.uK.value = 0; if (s >= 1) { impact(); seq = null; } } }
      }
      while (sim > 1e-9) { const h = Math.min(sim, 40); let r = Math.hypot(dx, dz), a = MU / (r * r * r); dvx -= a * dx * h * 0.5; dvz -= a * dz * h * 0.5; dx += dvx * h; dz += dvz * h; r = Math.hypot(dx, dz); a = MU / (r * r * r); dvx -= a * dx * h * 0.5; dvz -= a * dz * h * 0.5; ts += h; sim -= h; }
      dim.pos.set(dx, 0, dz); dim.spin(-Math.atan2(dz, dx)); did.spin((ts * TAU) / (2.26 * 3600));
      if (flT >= 0) { flT += dt; flash.material.uniforms.uK.value = (S.q === "hi" ? 2 : 5) * Math.exp(-3.2 * flT); if (flT > 2.5) { flT = -1; flash.material.uniforms.uK.value = 0; } }
      if (ejT >= 0) { ejT += dt; const f = Math.max(0, 1 - ejT / 9);
        for (let i = 0; i < NE; i++) { const d = ed[i * 4 + 3] * ejT; tp[0] = dx + ed[i * 4] * d; tp[1] = ed[i * 4 + 1] * d; tp[2] = dz + RD * 0.8 + ed[i * 4 + 2] * d; eo.s = 12 + (6 + (i % 5) * 3) * ejT; eo.a = i < nAct ? 0.55 * f : 0; ej.set(i, eo); }
        ej.commit(); if (ejT > 9) ejT = -1; }
    },
    read() { const v = Math.hypot(dvx, dvz); return [["Диморфын тойрох үе", hm(el.T)], ["Үеийн өөрчлөлт ΔT", impacted ? fmt.num((el.T - T0) / 60, 3) : "0", "мин"], ["Диморфын хурд", fmt.num(v * 1e3, 4), "мм/с"], ["Хөлгийн импульс m·v", fmt.sci(+X.p.m * +X.p.v * 1e3, 3), "кг·м/с"], ["Хөлгийн Δv (Доплер)", fmt.num(dvShow, 3), "м/с"]]; },
    busy: () => !!seq || queue.length > 0,
    snap: () => ({ dx, dz, dvx, dvz, imp: impacted ? 1 : 0 }),
    load(s) { if ([s.dx, s.dz, s.dvx, s.dvz].every(Number.isFinite) && Math.hypot(s.dx, s.dz) > 400 && Math.hypot(s.dx, s.dz) < 3000) { dx = s.dx; dz = s.dz; dvx = s.dvx; dvz = s.dvz; impacted = !!s.imp; elems(); orbN.show(impacted); } },
  };
} };

/* ======================= m04 — Орбитын механик =======================
   Бархасбадийн дэргэдүүр өнгөрөх таталцлын маневр. GM(Бархасбадь) = 1.26687×10⁸ км³/с², экваторын радиус R_J = 71 492 км, тойрог замын хурд 13.06 км/с
   (NASA Jupiter Fact Sheet). Эхний нөхцөлийг гиперболын яг томьёогоор тавьж, цааш нь тоон аргаар (leapfrog) интегралдана. */
MODES.m04 = { title: "Орбитын механик", scene: { unit: 1e6, sun: { pos: [150000, 130000, 760000], r: 696 }, sky: { mw: 0.5 }, ambient: 0.02, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, MU = 1.26687e8, RJ = 71492, VJ = 13.06, D0 = 120 * RJ, U = 1e3, MSC = 40;
  const jup = S.planet("jupiter", { r: 69.911, pos: [0, 0, 0] });
  const MO = ["io", "europa", "ganymede", "callisto"].map((k, i) => { const d = B[k], b = S.planet(k, { r: d.r / U, parent: jup }); S.circle(d.a / U, { color: "#6f8fb8", opacity: 0.28, n: 160 }); return { b, a: d.a / U, per: d.per, ph: 1.3 + i * 1.7 }; });
  const pb = S.body({ k: "probe", n: "Сансрын хөлөг (томруулсан)", r: 0.5, proc: "flat", colors: ["#f8fafc"], flat: true, prio: 7 }), model = craft(S, "voy"); model.scale.setScalar(MSC); model.rotation.x = Math.PI / 2; pb.g.add(model); pb.rExt = 60;
  S.arrow([110, 0, 0], [560, 0, 0], { color: "#34d399" }); S.mark(new T.Vector3(430, 0, 150), "Бархасбадийн хөдөлгөөн 13.06 км/с", { color: "#6ee7b7" });
  S.arrow([0, 0, 110], [0, 0, 420], { color: "#fde68a" }); S.mark(new T.Vector3(0, 0, 470), "Нар руу", { color: "#fde68a" });
  const aim = S.line([[0, 0, 0], [1, 0, 0]], { color: "#fbbf24", opacity: 0.45 }); aim.frustumCulled = false;
  const NL = 1400, lp = new Float32Array(NL * 3), lgm = new T.BufferGeometry(); lgm.setAttribute("position", new T.BufferAttribute(lp, 3));
  const trail = new T.Line(lgm, new T.LineBasicMaterial({ color: S.col("#f472b6"), transparent: true, opacity: 0.95, depthWrite: false })); trail.frustumCulled = false; trail.renderOrder = 1; S.root.add(trail);
  const mrp = new T.Vector3(), mk = S.mark(() => mrp, "", { color: "#f9a8d4" }); mk.show(false);
  let px = 0, pz = 0, vx = 0, vz = 0, ts = 0, active = false, rec = false, rmin = 1e12, v0x = 0, v0z = 0, vinH = 0, nL = 0, lx = 0, lz = 0, rPlot = 0, H = null, tm = 0, nRows = 0, gain = 0, loss = 0, last = null;
  function geom() {
    const g = +X.p.gam * D2R, vi = +X.p.vin, hx = vi * Math.cos(g), hz = -vi * Math.sin(g); let ux = hx - VJ, uz = hz; const vinf = Math.max(0.5, Math.hypot(ux, uz)); ux /= vinf; uz /= vinf;
    const bs = +X.p.b, bb = Math.max(0.3, Math.abs(bs)) * RJ, a = MU / (vinf * vinf), e = Math.sqrt(1 + (bb * bb) / (a * a)), se = Math.sqrt(e * e - 1) / e, ce = 1 / e; let best = null;
    for (const s of [1, -1]) { const rot = Math.atan2(uz, ux) - Math.atan2(s * se, ce), outx = -ce * Math.cos(rot) - s * se * Math.sin(rot), gn = outx - ux; if (!best || (bs >= 0 ? gn > best.gn : gn < best.gn)) best = { s, rot, gn }; }
    return { vinf, ux, uz, a, e, b: bs, s: best.s, rot: best.rot, rp: a * (e - 1), del: 2 * Math.asin(1 / e) };
  }
  function state0() {
    const q = (H = geom()), p = q.a * (q.e * q.e - 1), nu0 = -Math.acos(clamp((p / D0 - 1) / q.e, -1, 1)), kq = Math.sqrt(MU / p);
    const X0 = D0 * Math.cos(nu0), Y0 = q.s * D0 * Math.sin(nu0), VX = -kq * Math.sin(nu0), VY = q.s * kq * (q.e + Math.cos(nu0)), c = Math.cos(q.rot), s = Math.sin(q.rot);
    px = X0 * c - Y0 * s; pz = X0 * s + Y0 * c; vx = VX * c - VY * s; vz = VX * s + VY * c;
    const ap = aim.geometry.attributes.position, vl = Math.hypot(vx, vz); ap.setXYZ(0, px / U, 0, pz / U); ap.setXYZ(1, (px + (vx / vl) * 2.2 * D0) / U, 0, (pz + (vz / vl) * 2.2 * D0) / U); ap.needsUpdate = true; S.V.wake();
  }
  function launch(record) { state0(); ts = 0; active = true; rec = record; rmin = 1e12; v0x = vx; v0z = vz; vinH = Math.hypot(vx + VJ, vz); nL = 0; lx = px; lz = pz; rPlot = 0; mk.show(false); lp[0] = px / U; lp[1] = 0; lp[2] = pz / U; nL = 1; lgm.setDrawRange(0, 1); X.plotClear(); pb.pos.set(px / U, 0, pz / U); }
  function finish(crash) {
    active = false; if (!rec) return; const vo = Math.hypot(vx + VJ, vz), del = Math.acos(clamp((vx * v0x + vz * v0z) / (Math.hypot(vx, vz) * Math.hypot(v0x, v0z)), -1, 1)) * R2D, dv = vo - vinH;
    if (crash) { X.row([H.vinf.toFixed(2), H.b, "< 1", "—", vinH.toFixed(2), "—", "—", "агаар мандалд шатав"]); X.note("Хөлөг Бархасбадийн агаар мандалд орж шатлаа — онилох зай b-г ихэсгэнэ үү."); return; }
    X.row([H.vinf.toFixed(2), H.b, (rmin / RJ).toFixed(2), del.toFixed(1), vinH.toFixed(2), vo.toFixed(2), (dv >= 0 ? "+" : "") + dv.toFixed(2), ((vo * vo - vinH * vinH) / 2).toFixed(1)]);
    nRows++; if (dv > 0.3) gain++; if (dv < -0.3) loss++; last = { dv, del }; X.step(2); if (nRows >= 3) X.step(3); if (gain && loss) X.step(4);
    if (nRows >= 3 && gain && loss) { X.step(5); X.result("Бархасбадьтай холбосон системд хөлгийн хурдны <b>хэмжээ</b> орохдоо ч, гарахдаа ч ижил (цэнхэр муруй тэгш хэмтэй) — зөвхөн чиглэл нь δ өнцгөөр эргэнэ. Харин Нартай холбосон системд гаригийн хурд (13.06 км/с) нэмэгдэх тул хурдны вектор эргэхэд хэмжээ нь өөрчлөгдөнө: гаригийн <b>ардуур</b> өнгөрөхөд вектор гаригийн хөдөлгөөний зүг эргэж хөлөг хурдасна (Δv > 0), <b>урдуур</b> өнгөрөхөд эсрэг зүг эргэнэ — холуур өнгөрвөл (анхны хурд, өнцөгт b = −20 … −40 R_J) хөлөг удаашина (Δv &lt; 0). Гэхдээ урдуур хэт ойр өнгөрвөл вектор хэт их эргэж (δ ≳ 125°) алдагдал арилна: b ≈ −12 R_J-д Δv ≈ 0, түүнээс ойр бол хөлөг дахин хурдасна.<br>Энерги хаанаас гарав? Бархасбадь тэр хэмжээний импульсээ алдсан — гэвч масс нь хөлгөөс ~10²⁴ дахин их тул хурд нь мэдэгдэхүйц өөрчлөгдөхгүй. Ойр өнгөрөх тусам (r<sub>p</sub> бага) эргэлтийн өнцөг их: sin(δ/2) = 1 / (1 + r<sub>p</sub>·v∞² / GM)."); }
  }
  S.clock.text = () => (active ? "Нислэгийн хугацаа: " + fmt.time(ts) : "Хөлөг хөөргөхөд бэлэн");
  return {
    goal: "Сансрын хөлөг түлш зарцуулалгүйгээр гаригийн таталцлаар <b>хурдаа нэмдэг</b> «таталцлын маневр»-ыг судална. Хөлгийг Бархасбадийн дэргэдүүр гипербол замаар өнгөрүүлж, хамгийн ойртох зай r<sub>p</sub>, эргэлтийн өнцөг δ, <b>нар төвт хурдны өөрчлөлт Δv</b>-г хэмжинэ. Онилох зай b ба өнгөрөх талыг өөрчилж хурд нэмэх, хасах нөхцөлийг олно.",
    kit: ["Бархасбадь ба Галилейн 4 дагуул (бодит хэмжээ, зай)", "«Вояжер» маягийн хөлөг (томруулж үзүүлсэн)", "Онилох шугам (шар), нислэгийн мөр (ягаан)", "Хурд хэмжигч: Бархасбадьтай харьцах ба нар төвт", "Тоон интегратор"],
    theory: "Гаригийн дэргэд хөлөг <b>гипербол</b> замаар хөдөлнө. Энерги хадгалагдана (vis-viva): v² = v∞² + 2GM / r — ойртохдоо хурдсаж, холдохдоо буцаж удаашрах тул гаригтай харьцах хурд орох, гарахдаа <b>ижил v∞</b>.<br>Онилох зай b ба хамгийн ойртох зай: b² = r<sub>p</sub>² + 2GM·r<sub>p</sub> / v∞². Чиглэлийн эргэлт: <b>sin(δ/2) = 1 / (1 + r<sub>p</sub>·v∞² / GM)</b>.<br>Нар төвт хурд = хөлгийн Бархасбадьтай харьцах хурд + Бархасбадийн хурд (векторын нийлбэр). Вектор эргэхэд нийлбэр өөрчлөгдөнө: |Δv| ≤ 2·v∞·sin(δ/2).<br>«Вояжер-1, 2», «Кассини», «Шинэ хаяа» хөлгүүд бүгд Бархасбадийн маневраар хурдаа нэмсэн.",
    safety: "Хөлгийг асар томруулсан (бодит таваг Ø 3.7 м). Хурдыг Бархасбадийн төвөөс 120 R_J зайд «орох», «гарах» үед харьцуулсан тул хэмжсэн δ нь хязгааргүй зайн томьёоныхоос 1–3° бага гарна. Нарны таталцал, дагуулуудын таталцал, Бархасбадийн тойрог замын муруйлтыг тооцоогүй. Цагийг гаригаас хол үед автоматаар хурдасгана.",
    steps: ["Шар онилох шугамыг ажигла: b > 0 бол хөлөг гаригийн ардуур (хөдөлгөөнийх нь эсрэг талаар) өнгөрнө.", "«Хөөргөх» товчийг дарж нислэгийг ажигла; графикт хоёр хурд хэрхэн өөрчлөгдөхийг хар.", "Нислэг дуусахад мөр бүртгэгдэнэ: r_p, δ, нар төвт хурдны өөрчлөлт Δv.", "b-г багасгаж (5–10 R_J) давт: δ ба Δv хэрхэн өсөх вэ? Хэт ойртвол юу болох вэ?", "b-г сөрөг (−20 … −40) болгож урдуур нь өнгөрүүл: Δv-ийн тэмдэг яаж өөрчлөгдөв? (b = −12-т Δv ≈ 0 гардгийг шалга — яагаад?)", "Ирэх хурд, өнцгийг өөрчилж хамгийн их хурд нэмэх нөхцөлийг ол."],
    params: [
      { k: "b", n: "Онилох зай b (+ ардуур, − урдуур)", u: "R_J", min: -40, max: 40, step: 1, v: 12 },
      { k: "vin", n: "Ирэх нар төвт хурд", u: "км/с", min: 8, max: 20, step: 0.5, v: 12 },
      { k: "gam", n: "Ирэх чиглэл (Бархасбадийн замтай үүсгэх өнцөг)", u: "°", min: 20, max: 80, step: 5, v: 40 },
      { k: "speed", n: "Үзүүлэх хурд", opts: [[1, "Хэвийн"], [0.35, "Удаан"], [3, "Хурдан"]], v: 1 },
    ],
    actions: [{ k: "launch", n: "Хөөргөх", pri: true, icon: "play" }, { k: "follow", n: "Хөлгийг дагах", icon: "eye" }, { k: "home", n: "Бүхэлд нь харах", icon: "reset" }],
    chart: { x: "Хугацаа, хоног", y: "Хурд, км/с", type: "line", series: [{ n: "Нар төвт хурд", c: "#dc2626" }, { n: "Бархасбадьтай харьцах хурд", c: "#2563eb" }] },
    cols: ["v∞, км/с", "b, R_J", "r_p, R_J", "δ, °", "v орох, км/с", "v гарах, км/с", "Δv, км/с", "ΔE, МДж/кг"],
    reset() { nRows = gain = loss = 0; last = null; launch(false); S.frame({ center: [0, 0, 0], w: 1750, h: 1090, dir: [0, 1, 0.62] }, 0); },
    onParam(k) { if (k === "speed" || (active && rec)) return; launch(false); X.step(0); },
    onAction(k) {
      if (k === "follow") { S.view({ focus: pb, pos: [260, 230, 420], target: [0, 0, 0] }, 0.8, true); return; }
      if (k === "home") { S.goHome(); return; }
      launch(true); X.step(1);
    },
    tick(dt) {
      tm += dt; for (const m of MO) { const a = m.ph + (TAU * ts) / 86400 / m.per; m.b.pos.set(m.a * Math.cos(a), 0, -m.a * Math.sin(a)); } jup.spin((ts / 3600 / 9.925) * TAU);
      if (!active) return; let rem = Math.min(dt, 0.1) * +X.p.speed, dirty = false;
      while (rem > 1e-6 && active) {
        const r0 = Math.hypot(px, pz), hr = Math.min(rem, 0.02); let hl = hr * 0.9 * 86400 * clamp(r0 / (15 * RJ), 0.5, 25); rem -= hr;
        while (hl > 1e-9) { let r = Math.hypot(px, pz), a = MU / (r * r * r); const hs = Math.min(hl, 0.015 * Math.sqrt(1 / a)); vx -= a * px * hs * 0.5; vz -= a * pz * hs * 0.5; px += vx * hs; pz += vz * hs; r = Math.hypot(px, pz); a = MU / (r * r * r); vx -= a * px * hs * 0.5; vz -= a * pz * hs * 0.5; ts += hs; hl -= hs;
          if (r < rmin) { rmin = r; mrp.set(px / U, 0, pz / U); }
          if (r < RJ) { finish(true); break; }
          if (r > D0 * 1.0005 && px * vx + pz * vz > 0) { finish(false); break; } }
        const r = Math.hypot(px, pz);
        if ((px - lx) * (px - lx) + (pz - lz) * (pz - lz) > 2.5e-4 * r * r && nL < NL) { lp[nL * 3] = px / U; lp[nL * 3 + 1] = 0; lp[nL * 3 + 2] = pz / U; nL++; lx = px; lz = pz; dirty = true; }
        if (Math.abs(r - rPlot) > 0.035 * r) { rPlot = r; const d = +(ts / 86400).toFixed(3); X.plot(0, d, +Math.hypot(vx + VJ, vz).toFixed(3)); X.plot(1, d, +Math.hypot(vx, vz).toFixed(3)); }
      }
      pb.pos.set(px / U, 0, pz / U); if (dirty) { lgm.attributes.position.needsUpdate = true; lgm.setDrawRange(0, nL); }
      if (px * vx + pz * vz > 0 && rmin < 1e11 && mk.off !== false) { mk.set("Хамгийн ойр: " + (rmin / RJ).toFixed(2) + " R_J"); mk.show(true); }
    },
    read() { const r = Math.hypot(px, pz); return [["Бархасбадийн төвөөс", (r / RJ).toFixed(1), "R_J"], ["Бархасбадьтай харьцах хурд", Math.hypot(vx, vz).toFixed(2), "км/с"], ["Нар төвт хурд", Math.hypot(vx + VJ, vz).toFixed(2), "км/с"], ["v∞", H ? H.vinf.toFixed(2) : "—", "км/с"], ["Томьёоны r_p / δ", H ? (H.rp / RJ).toFixed(2) + " R_J / " + (H.del * R2D).toFixed(1) + "°" : "—"], ["Сүүлийн Δv", last ? (last.dv >= 0 ? "+" : "") + last.dv.toFixed(2) : "—", "км/с"]]; },
    busy: () => active && rec,
    snap: () => ({ px, pz, vx, vz, ts, a: active ? 1 : 0 }),
    load(s) { if ([s.px, s.pz, s.vx, s.vz, s.ts].every(Number.isFinite) && Math.hypot(s.px, s.pz) < 2 * D0) { px = s.px; pz = s.pz; vx = s.vx; vz = s.vz; ts = s.ts; active = !!s.a; pb.pos.set(px / U, 0, pz / U); } },
  };
} };

/* ======================= m05 — Оддын энергийн баланс =======================
   Нэг бүсийн (гомолог) загвар: вириалын теоремоор T_c ∝ M/R; цөмийн чадал L_цөм ∝ ρ·T^ν ∝ R^−(3+ν); гадаргаас алдах чадал L_гад ∝ R^−0.5 (Крамерсийн
   тунгалаг бус чанар); энергийн тэгшитгэл d/dt(−¾·GM²/R) = L_цөм − L_гад (n = 3 политроп). ν: pp гинж ≈ 4 (15 сая K), CNO ≈ 16–18 (20–30 сая K) —
   Kippenhahn, Weigert & Weiss «Stellar Structure and Evolution». Оддын M, R, L, T — SGSpace.STARS; цөмийн температур: Нар 15.7 сая K (стандарт загвар),
   Сириус A ≈ 21, Спика ≈ 30 сая K (ойролцоо, ижил масстай загвар одны утга). */
const EST = { sun: { n: "Нар", M: 1, R: 1, L: 1, Te: 5772, Tc: 15.7, nu: 4, ch: "pp гинж" }, sirius: { n: "Сириус A", M: 2.063, R: 1.711, L: 25.4, Te: 9940, Tc: 21, nu: 18, ch: "CNO мөчлөг" }, spica: { n: "Спика", M: 11.43, R: 7.47, L: 20500, Te: 25300, Tc: 30, nu: 16, ch: "CNO мөчлөг" } };
MODES.m05 = { title: "Оддын энергийн баланс", scene: { unit: 6.957e8, sky: { mw: 0.5 }, bloom: 0.6, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, gs = gz(505);
  const star = S.star({ k: "star", n: "Нар", r: 1, temp: 5772, gain: 1.5, spots: 0.15 }); S.target({ k: "core", n: "Одны цөм", pos: [0, 0, 0], r: 0.4 });
  const VSN = "varying vec3 vN; varying vec3 vV; varying vec3 vO; void main(){ vO = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = -mv.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * mv; }";
  const us = { uCol: { value: new T.Color(1, 0.8, 0.6) }, uGain: { value: 1.05 } }, uc = { uSurf: us.uCol, uEps: { value: 1 }, uCore: { value: 0.25 }, uGain: { value: 0.95 }, uMass: { value: 0 }, uT: { value: 0 }, uSh: { value: 0 } };
  const OCT = { OCT: S.lo ? 3 : 4 }, ZB = 0.7, ZD = 0.16;   // ZB — конвекцийн бүсийн ёроол (Наранд 0.71 R); ZD — дотоод давхаргыг гүн зүссэн «шат»-ны гүн
  const hemi = new T.Mesh(new T.SphereGeometry(1, 48, 32, 0, Math.PI), new T.ShaderMaterial({ vertexShader: VSN, uniforms: us, defines: OCT, side: T.DoubleSide, fragmentShader: "uniform vec3 uCol; uniform float uGain; varying vec3 vN; varying vec3 vV; varying vec3 vO;\n" + SP.GLSL.NOISE + "void main(){ float mu = abs(dot(normalize(vN), normalize(vV))); float g = fbm(normalize(vO) * 16.0); gl_FragColor = vec4(uCol * uGain * (0.38 + 0.62 * pow(mu, 0.6)) * (0.84 + 0.32 * g), 1.0);" + SP.GLSL.END + "}" }));
  /* Зүсэлт — гурван түвшинтэй: гадна (конвекцийн) давхаргыг төвийн хавтгайгаар, дотоод (цацрагийн) бүсийг арай гүн зүсэж, цөмийг бүтэн бөмбөлгөөр үлдээсэн.
     Нэг шэйдер нь төвөөс авах 3 хэмжээст зайгаар өнгө, бүтцийг тодорхойлно: конвекцийн үүр (гадна бүс; их масстай одонд — цөмд), цацрагийн бүсийн нарийн судал,
     бүсийн заагийн шугам, цөмийн туяа (L цөм-ээс хамаарна), фотосферийн нимгэн ирмэг. */
  const FS_FACE = `uniform vec3 uSurf; uniform float uEps; uniform float uCore; uniform float uGain; uniform float uMass; uniform float uT; uniform float uSh; varying vec3 vO; varying vec3 vN; varying vec3 vV;
    ${SP.GLSL.NOISE}
    void main(){ float r = length(vO), t = pow(max(0.0, 1.0 - r), 1.5); vec3 d = vO / max(r, 1e-4);
      vec3 c = mix(mix(vec3(0.85, 0.3, 0.08), uSurf, 0.25), vec3(1.0, 0.66, 0.22), smoothstep(0.0, 0.5, t)); c = mix(c, vec3(1.0, 0.93, 0.8), smoothstep(0.5, 1.0, t)); c *= 0.5 + 0.45 * t;
      float conv = smoothstep(${(ZB - 0.03).toFixed(2)}, ${(ZB + 0.02).toFixed(2)}, r) * (1.0 - uMass);
      float cell = fbm(d * 7.0 + vec3(0.0, uT * 0.12, r * 3.0)), pl = fbm(vec3(d.xy * 15.0, r * 6.0 - uT * 0.25));
      c *= 1.0 + conv * (0.7 * (cell - 0.5) + 0.45 * (pl - 0.5));
      float rz = (1.0 - conv) * smoothstep(uCore, uCore + 0.08, r); c *= 1.0 + rz * 0.16 * (vnoise(d * 46.0) - 0.5);
      c *= 1.0 - 0.2 * (1.0 - uMass) * smoothstep(${(ZB - 0.015).toFixed(3)}, ${(ZB + 0.005).toFixed(3)}, r) * (1.0 - smoothstep(${(ZB + 0.005).toFixed(3)}, ${(ZB + 0.1).toFixed(2)}, r));
      c += vec3(1.0, 0.82, 0.5) * 0.12 * (1.0 - uMass) * smoothstep(0.012, 0.0, abs(r - ${(ZB + 0.004).toFixed(3)}));
      c += vec3(1.0, 0.86, 0.6) * exp(-max(r - uCore, 0.0) / 0.075) * (0.1 + clamp(uEps, 0.0, 2.5) * 0.3);
      c = mix(c, uSurf * 1.15, smoothstep(0.972, 0.995, r) * 0.7);
      float mu = abs(dot(normalize(vN), normalize(vV))); c *= mix(1.0, 0.5 + 0.5 * mu, uSh);
      gl_FragColor = vec4(c * uGain, 1.0);${SP.GLSL.END}}`;
  const fMat = new T.ShaderMaterial({ vertexShader: VSN, uniforms: uc, defines: OCT, side: T.DoubleSide, fragmentShader: FS_FACE }), wMat = new T.ShaderMaterial({ vertexShader: VSN, uniforms: { ...uc, uSh: { value: 1 } }, defines: OCT, side: T.BackSide, fragmentShader: FS_FACE });
  const ann = new T.Mesh(new T.RingGeometry(ZB, 1, 96, 1), fMat), tg = new T.CircleGeometry(Math.sqrt(ZB * ZB - ZD * ZD), 72); tg.translate(0, 0, -ZD); const terr = new T.Mesh(tg, fMat);
  const wg = new T.SphereGeometry(ZB, 72, 5, 0, TAU, Math.PI / 2, Math.asin(ZD / ZB)); wg.rotateX(Math.PI / 2); const wall = new T.Mesh(wg, wMat);
  const core = new T.Mesh(new T.SphereGeometry(0.25, 40, 24), new T.ShaderMaterial({ vertexShader: VSN, uniforms: uc, defines: OCT, fragmentShader: `uniform float uEps; uniform float uMass; uniform float uT; uniform float uGain; varying vec3 vO; varying vec3 vN; varying vec3 vV;
    ${SP.GLSL.NOISE}
    void main(){ float mu = max(dot(normalize(vN), normalize(vV)), 0.0), k = clamp(uEps, 0.0, 2.5); vec3 d = normalize(vO);
      float n = fbm(d * mix(9.0, 4.5, uMass) + vec3(0.0, uT * 0.3, 0.0));
      vec3 hot = mix(vec3(1.0, 0.7, 0.34), vec3(1.0, 0.95, 0.84), clamp(0.25 + 0.55 * k, 0.0, 1.0));
      vec3 c = mix(vec3(1.0, 0.42, 0.08) * 0.75, hot, pow(mu, 0.9)) * (0.8 + 0.25 * min(k, 1.4)) * (1.0 + mix(0.3, 0.55, uMass) * (n - 0.5));
      gl_FragColor = vec4(c * uGain, 1.0);${SP.GLSL.END}}` }));
  hemi.rotation.y = Math.PI; const cut = new T.Group(); cut.add(hemi, ann, terr, wall, core); S.root.add(cut);
  const gl = S.glow([0, 0, 0], { size: 3.3, color: "#ffd9a0", k: S.q === "hi" ? 0.15 : 0.28, fall: 2.6 }), gv = new T.Vector3(); S.onRender((c) => { gv.copy(S.root.position).sub(c.position).normalize().multiplyScalar(st.R * x * 1.06); gl.position.copy(gv); });   // зүссэн одны ард зөөлөн туяа
  const pc = new T.Vector3(0, 0, 0), ps = new T.Vector3(0, 1, 0), mc = S.mark(() => pc, "", { color: "#fde68a" }), ms = S.mark(() => ps, "", { color: "#bfdbfe" });
  const pz1 = new T.Vector3(), pz2 = new T.Vector3(), mz1 = S.mark(() => (cut.visible ? pz1 : null), "Цацрагийн бүс", { color: "#fed7aa" }), mz2 = S.mark(() => (cut.visible ? pz2 : null), "Конвекцийн бүс", { color: "#fdba74" });
  let st = EST.sun, x = 3, t = 0, tau = 23.6, lastPlot = -1, lastLab = "", nRows = 0, stopped = false, did = new Set();
  const Ln = () => (X.p.fus ? Math.pow(x, -(3 + st.nu)) : 0), Ls = () => Math.pow(x, -0.5);
  function look() { const R = st.R * x, Te = st.Te * Math.pow(x, -0.625); star.setR(R); star.setTemp(Te); cut.scale.setScalar(R); const c = SP.tempRGB(Te); us.uCol.value.setRGB(c[0], c[1], c[2]); uc.uEps.value = Ln(); ps.set(-R * 0.74, R * 0.74, 0);
    pc.set(0, -R * 0.33, 0); pz1.set(R * 0.44, R * 0.1, -R * ZD); pz2.set(R * 0.6, -R * 0.6, 0); gl.material.uniforms.uSize.value = R * 3.3; gl.material.uniforms.uCol.value.copy(us.uCol.value);
    const lab = (st.Tc / x).toFixed(1) + "|" + Math.round(Te / 10); if (lab !== lastLab) { lastLab = lab; mc.set("Цөм: " + (st.Tc / x).toFixed(1) + " сая K"); ms.set("Фотосфер: " + fmt.num(Math.round(Te / 10) * 10, 4) + " K"); } }
  function setStar(k) { st = EST[k] || EST.sun; tau = 0.75 * 31.4 * (st.M * st.M) / (st.R * st.L); S.rename(star, st.n); uc.uMass.value = st.M > 1.5 ? 1 : 0; mz2.set(st.M > 1.5 ? "Гадна давхарга (цацрагаар дамжина)" : "Конвекцийн бүс"); /* 1.5 M☉-аас их одонд конвекц цөмдөө, гадна давхарга нь цацрагийн */ begin(2.2); S.frame({ center: [0, 0, 0], w: st.R * 5.6, h: st.R * 4.9, dir: [0.42, 0.22, 1] }, 0.5); }
  function begin(x0) { x = x0; t = 0; lastPlot = -1; stopped = false; X.plotClear(); look(); }
  function view() { const c = !!X.p.cut; cut.visible = c; gl.visible = c; star.show(!c); }
  const tFmt = (my) => (my >= 0.1 ? fmt.num(my, 3) + " сая жил" : fmt.num(my * 1000, 3) + " мянган жил");
  S.clock.text = () => "t = " + tFmt(t * tau);
  return {
    goal: "Од яагаад тэрбум жилийн турш тогтвортой гэрэлтдэгийг судална. <b>Эх одыг</b> агшаан халааж цөмийн нэгдэл асахыг, дараа нь цөмд үүсэх чадал <b>L<sub>цөм</sub></b> ба гадаргаас цацрах чадал <b>L<sub>гад</sub></b> тэнцэхийг (энергийн баланс) ажиглана. Одыг шахаж, тэлж «термостат» хэрхэн ажилладгийг, нэгдлийг унтраавал од хэдий хугацаанд гэрэлтэхийг хэмжинэ.",
    kit: ["Зүсэлттэй од: Нар, Сириус A, Спика (бодит M, R, L, T)", "Нейтриногийн тоолуур — цөмийн ОДООГИЙН чадал L цөм", "Болометр — гадаргын гэрэлтэлт L гад", "Радиус, цөмийн температурын заалт", "Вириалын теоремын нэг бүсийн загвар"],
    theory: "Тэнцвэрт одонд <b>L<sub>цөм</sub> = L<sub>гад</sub></b>: цөмд секунд тутам үүссэн энерги гадаргаас яг тэр хэмжээгээр цацарна.<br><b>Вириалын теорем:</b> хийн дулааны энерги = −½·таталцлын энерги → цөмийн температур <b>T<sub>c</sub> ∝ M / R</b>. Од энерги алдахдаа <b>агшиж, халдаг</b> (сөрөг дулаан багтаамж).<br>Нэгдлийн чадал температураас огцом хамаарна: L<sub>цөм</sub> ∝ ρ·T<sup>ν</sup>; pp гинжид ν ≈ 4, CNO мөчлөгт ν ≈ 16–18.<br><b>Термостат:</b> цөм хэт халбал → L<sub>цөм</sub> > L<sub>гад</sub> → од тэлнэ → T<sub>c</sub> буурна → нэгдэл сулрана. Эсрэгээр мөн адил.<br>Нэгдэлгүй бол од зөвхөн агшилтын энергиэр гэрэлтэнэ — <b>Кельвин–Гельмгольцын хугацаа</b> t<sub>KH</sub> ≈ GM² / (R·L): Наранд ≈ 30 сая жил. Дэлхийн нас 4.5 тэрбум жил тул Нар цөмийн нэгдлээр гэрэлтэх ёстой гэдэг нь эндээс гарсан.",
    safety: "Нэг бүсийн ойролцоо загвар: од бүхэлдээ жигд агшиж, тэлнэ гэж үзсэн. Бодит эх од конвекцтэй (Хаяшийн мөр) тул илүү тод; бодит одонд устөрөгч дуусахад цөм агшиж, гадна бүрхүүл тэлж улаан аварга болдог — энэ загварт ороогүй. Сириус, Спикагийн цөмийн температур ойролцоо. Зүсэлтийн өнгө нөхцөлт.",
    steps: ["Эх од (R = 2.2 R₀) агшиж байна: радиус, цөмийн температур, L цөм хэрхэн өөрчлөгдөхийг ажигла.", "L цөм = L гад болж од тогтворжих мөчид «Бүртгэх» товчийг дар (үндсэн дараалалд суулаа).", "«Шахах» товчоор одыг 10 % агшаа: L цөм хэд дахин өсөв? Од анхны байдалдаа буцах уу?", "«Тэлэх» товчоор эсрэг туршилт хий. Сириус, Спика дээр (CNO) давтаж хариу үйлдлийг харьцуул.", "«Цөмийн нэгдэл»-ийг унтрааж эх одноос дахин эхлүүл: од зогсолтгүй агшина — R = R₀ хүрэх хугацааг бүртгэ.", "Хүснэгтээс T_c·R үржвэр тогтмол эсэхийг (вириалын теорем) шалга."],
    params: [
      { k: "star", n: "Од", opts: [["sun", "Нар — 1 M☉, pp гинж"], ["sirius", "Сириус A — 2.06 M☉, CNO"], ["spica", "Спика — 11.4 M☉, CNO"]], v: "sun" },
      { k: "fus", n: "Цөмийн нэгдэл", bool: true, v: true },
      { k: "cut", n: "Зүсэлт (дотоод бүтэц)", bool: true, v: true },
      { k: "speed", n: "Цагийн хурд", opts: [[0.08, "Хэвийн"], [0.02, "Удаан"], [0.3, "Хурдан"]], v: 0.08 },
    ],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "squeeze", n: "Шахах (R −10 %)", icon: "arrow" }, { k: "puff", n: "Тэлэх (R +10 %)", icon: "arrow" }, { k: "proto", n: "Эх одноос эхлэх", icon: "reset" }],
    chart: { x: "Хугацаа, сая жил", y: "L / L₀ ба R / R₀", type: "line", logy: true, series: [{ n: "L цөм / L₀ (нейтрино)", c: "#dc2626" }, { n: "L гад / L₀ (фотон)", c: "#2563eb" }, { n: "R / R₀", c: "#64748b" }] },
    cols: ["Од", "t", "R, R☉", "T_c, сая K", "T гадарга, K", "L цөм, L☉", "L гад, L☉", "T_c·R"],
    reset() { nRows = 0; did = new Set(); setStar(X.p.star); view(); },
    onParam(k, v) { if (k === "star") setStar(v); else if (k === "cut") view(); else if (k === "fus") { stopped = false; if (!v) X.step(4); look(); } },
    onAction(k) {
      if (k === "proto") { begin(2.2); return; }
      if (k === "squeeze") { x *= 0.9; stopped = false; look(); X.step(2); did.add("s"); return; }
      if (k === "puff") { x *= 1.1; stopped = false; look(); did.add("p"); if (did.has("s")) X.step(3); return; }
      const R = st.R * x, Tc = st.Tc / x, ln = Ln() * st.L * (1 + 0.01 * gs()), ls = Ls() * st.L * (1 + 0.005 * gs());
      X.row([st.n, tFmt(t * tau), +R.toPrecision(4), +Tc.toPrecision(4), Math.round((st.Te * Math.pow(x, -0.625)) / 10) * 10, ln < 1e-3 * st.L ? fmt.sci(ln, 2) : +ln.toPrecision(4), +ls.toPrecision(4), +(Tc * R).toPrecision(4)]); nRows++;
      if (Math.abs(Ln() / Ls() - 1) < 0.05) X.step(1);
      if (nRows >= 4) { X.step(5); X.result("<b>T<sub>c</sub>·R үржвэр бүх мөрөнд тогтмол</b> — вириалын теорем: од агших тусам цөм нь халдаг. Эх од агшсаар цөм нь ≈ " + st.Tc + " сая K хүрэхэд нэгдлийн чадал гадаргын алдагдалтай тэнцэж агшилт зогссон: энэ бол үндсэн дарааллын од.<br>Шахахад L<sub>цөм</sub> " + (st.nu > 10 ? "бараг 10 дахин" : "хоёр дахин") + " өсөж (∝ R<sup>−" + (3 + st.nu) + "</sup>) од буцаж тэлсэн — <b>өөрийгөө тохируулдаг термостат</b>. ν их байх тусам (CNO) хариу үйлдэл хүчтэй.<br>Нэгдэлгүй бол од t<sub>KH</sub> ≈ " + tFmt(tau / 0.75) + "-ийн дотор агшиж дуусна — Нарны хувьд Дэлхийн наснаас 150 дахин богино."); }
    },
    tick(dt) {
      uc.uT.value += Math.min(dt, 0.1); if (stopped) return; let rem = Math.min(dt, 0.1) * +X.p.speed;
      while (rem > 1e-9) { const h = Math.min(rem, 0.0012); x += x * x * (Ln() - Ls()) * h; t += h; rem -= h; if (x < 0.3) { x = 0.3; stopped = true; X.note("Нэгдэлгүй од R₀-ийн 30 % хүртэл агшлаа (" + tFmt(t * tau) + "). Цаашид электроны даралт зогсооно (цагаан одой) — загвараас гадуур."); break; } }
      look(); if (t - lastPlot >= 0.012) { lastPlot = t; const d = +(t * tau).toPrecision(5); X.plot(0, d, +Math.max(Ln(), 1e-4).toPrecision(4)); X.plot(1, d, +Ls().toPrecision(4)); X.plot(2, d, +x.toPrecision(4)); if (t > 0.3) X.step(0); }
    },
    read() { const ln = Ln(), ls = Ls(); return [["Радиус R", (st.R * x).toFixed(3), "R☉"], ["Цөмийн температур T_c", (st.Tc / x).toFixed(2), "сая K"], ["L цөм (нейтрино)", ln * st.L < 1e-3 * st.L ? fmt.sci(ln * st.L, 2) : fmt.num(ln * st.L, 4), "L☉"], ["L гад (фотон)", fmt.num(ls * st.L, 4), "L☉"], ["Баланс L цөм / L гад", ln / ls < 0.001 ? "≈ 0" : (ln / ls).toFixed(3)], ["Төлөв", Math.abs(ln / ls - 1) < 0.03 ? "тэнцвэрт (үндсэн дараалал)" : ln > ls ? "тэлж, хөрч байна" : "агшиж, халж байна"]]; },
    snap: () => ({ x, t }), load(s) { if (Number.isFinite(s.x) && s.x >= 0.3 && s.x < 5 && Number.isFinite(s.t)) { x = s.x; t = s.t; stopped = false; look(); } },
  };
} };

/* ======================= m06 — Хар биеийн цацрал =======================
   Сансрын бичил долгионы дэвсгэр цацраг (CMB): COBE/FIRAS — T = 2.7255 ± 0.0006 K (Fixsen 2009, ApJ 707, 916), спектр нь төгс хар биеийнхээс 5×10⁻⁵-аас бага зөрнө
   (Mather et al. 1994; Fixsen et al. 1996). COBE: 900 км өндөр, нар-синхрон тойрог зам (1989–1993). Сүүн замын тоосны цацрал (T ≈ 18 K, β ≈ 1.6) ба
   синхротроны хувь нэмэр — ойролцоо загвар (чанарын). Чиглэлүүд: Галактикийн хойд туйл α = 192.86°, δ = +27.13°; Локманы цонх α ≈ 163°, δ ≈ +57.5°;
   Хун (l ≈ 80°, b ≈ 0°) α ≈ 308°, δ ≈ +41°; Галактикийн төв α = 266.42°, δ = −29.01°. */
const SKYT = [["ngp", "Галактикийн хойд туйл", 192.859, 27.128, 0.02], ["lock", "Локманы цонх (хамгийн цэвэр тэнгэр)", 163.0, 57.5, 0.008], ["cyg", "Сүүн замын хавтгай (Хун)", 308.0, 41.0, 1], ["gc", "Галактикийн төв", 266.417, -29.008, 3]];
const CHN = [30, 60, 90, 120, 150, 180, 220, 270, 330, 400, 480, 560, 630];
MODES.m06 = { title: "Хар биеийн цацрал", scene: { unit: 1e6, sun: { pos: [1, 0, 0], r: 696 }, sky: { mw: 0.6 }, ambient: 0.03, clock: { rate: 0, show: false } }, make(S, X) {
  const T = S.T, TCMB = 2.7255, dirs = {}, usum = new T.Vector3();
  for (const q of SKYT) { dirs[q[0]] = new T.Vector3(...SP.eq2three(q[2] * D2R, q[3] * D2R)).normalize(); usum.add(dirs[q[0]]); } usum.normalize();
  const perp = new T.Vector3().crossVectors(usum, new T.Vector3(0, 1, 0)).normalize(), sunDir = usum.clone().multiplyScalar(0.55).addScaledVector(perp, 0.84).normalize(), side = new T.Vector3().crossVectors(perp, usum).normalize();
  S.setSun({ pos: [sunDir.x * 149600, sunDir.y * 149600, sunDir.z * 149600], r: 696 });
  const earth = S.planet("earth", { r: 6.371, pos: [0, 0, 0] });
  const SATP = usum.clone().multiplyScalar(7.271), sat = S.body({ k: "cobe", n: "COBE дагуул (томруулсан)", r: 0.004, pos: [SATP.x, SATP.y, SATP.z], proc: "flat", colors: ["#f8fafc"], flat: true, prio: 7 }), model = craft(S, "cobe");
  model.scale.setScalar(0.085); model.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), usum); sat.g.add(model); sat.rExt = 0.35;
  const horn = SATP.clone().addScaledVector(usum, 0.2), tipV = new T.Vector3(), beam = S.beam(horn, horn, { color: "#7dd3fc", opacity: 0.4, r: 0.012 }), mt = S.mark(() => tipV, "", { color: "#bae6fd" });
  // бичил долгионы тэнгэр: жигд дэвсгэр + (өсгөсөн) анизотропи + Сүүн замын зурвас; тэнгэрийн бүлэгт (чиглэлээр) зурна
  const um = { uNgp: { value: dirs.ngp.clone() }, uGc: { value: dirs.gc.clone() }, uAni: { value: 0 }, uK: { value: 0.5 } };
  const dome = new T.Mesh(new T.IcosahedronGeometry(1, 4), new T.ShaderMaterial({ side: T.BackSide, depthTest: false, depthWrite: false, uniforms: um, defines: { OCT: S.lo ? 3 : 5 },
    vertexShader: "varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.0); gl_Position = p; gl_Position.z = p.w * 0.99999; }",
    fragmentShader: SP.GLSL.NOISE + `uniform vec3 uNgp; uniform vec3 uGc; uniform float uAni; uniform float uK; varying vec3 vD;
      vec3 pal(float t){ vec3 c = mix(vec3(0.03, 0.10, 0.55), vec3(0.10, 0.55, 0.80), smoothstep(-1.0, -0.3, t)); c = mix(c, vec3(0.95, 0.85, 0.45), smoothstep(-0.3, 0.25, t)); return mix(c, vec3(0.80, 0.14, 0.05), smoothstep(0.25, 1.0, t)); }
      void main(){ vec3 d = normalize(vD); float sb = dot(d, uNgp), b = asin(clamp(sb, -1.0, 1.0)); float cl = dot(normalize(d - sb * uNgp), uGc);
        float n = (fbm(d * 11.0) - 0.5) * 3.4; vec3 c = mix(vec3(0.15, 0.065, 0.04), pal(n) * 0.5, uAni);
        float gal = exp(-(b * b) / (0.006 + 0.02 * max(cl, 0.0))) * (0.3 + 0.7 * smoothstep(-1.0, 1.0, cl)) * (0.55 + 0.9 * fbm(d * 6.0 + 3.0));
        c += vec3(1.0, 0.78, 0.5) * gal * 0.9; gl_FragColor = vec4(c * uK, 1.0);` + SP.GLSL.END + "}" }));
  dome.frustumCulled = false; dome.renderOrder = -998; S.sky.group.add(dome);
  const cv = cardCv(S, "<h5>FIRAS — ялгаварын радиометр</h5><small>тэнгэр − лавлах хар бие</small>", 250, 64);
  let nz = {}, sweep = null, nRows = 0, lastKey = "";
  const dust = (nu) => 60 * Math.pow(nu / 545, 1.6) * (planckN(nu * 1e9, 18) / planckN(545e9, 18)) + 0.02 * (30 / nu);   // A = 1 үеийн МЖй/ср (ойролцоо)
  const tgt = () => SKYT.find((q) => q[0] === X.p.tgt) || SKYT[0];
  const sky = (nu) => planckN(nu * 1e9, TCMB) * 1e20 + tgt()[4] * dust(nu);
  const ref = (nu) => planckN(nu * 1e9, +X.p.tref) * 1e20;
  function meas(nu) { const key = tgt()[0] + nu; if (nz[key] == null) { const r = SP.rng(Math.round(nu * 7 + SKYT.indexOf(tgt()) * 1000 + 13)); nz[key] = SP.gauss(r); } const v = sky(nu); return v * (1 + 0.004 * nz[key]) + 0.25 * nz[key]; }
  function aimAt() { const d = dirs[tgt()[0]]; tipV.copy(horn).addScaledVector(d, 3.2); beam.set(horn, tipV); mt.set(tgt()[1]); }
  function curve() { const pts = []; for (let nu = 20; nu <= 640; nu += 8) pts.push([nu, +ref(nu).toFixed(2)]); X.plotSet(1, pts); }
  function meter() { const c = cv.c, w = cv.w, h = cv.h, nu = +X.p.nu, d = meas(nu) - ref(nu), key = d.toFixed(1) + "|" + nu; if (key === lastKey) return; lastKey = key;
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, w, h); c.strokeStyle = "#334155"; c.lineWidth = 1; c.beginPath(); c.moveTo(10, 30); c.lineTo(w - 10, 30); c.stroke();
    for (let i = -4; i <= 4; i++) { const xx = w / 2 + (i * (w - 20)) / 8; c.beginPath(); c.moveTo(xx, i ? 26 : 20); c.lineTo(xx, 34); c.stroke(); }
    const px = w / 2 + clamp(d / 200, -1, 1) * (w - 20) / 2; c.fillStyle = Math.abs(d) < 3 ? "#34d399" : "#f87171"; c.beginPath(); c.moveTo(px, 31); c.lineTo(px - 5, 16); c.lineTo(px + 5, 16); c.fill();
    c.fillStyle = "#cbd5e1"; c.font = "11px sans-serif"; c.textAlign = "center"; c.fillText("−200", 14, 46); c.fillText("0", w / 2, 46); c.fillText("+200", w - 16, 46);
    c.fillStyle = Math.abs(d) < 3 ? "#6ee7b7" : "#e2e8f0"; c.font = "bold 12px sans-serif"; c.fillText(nu + " ГГц: зөрүү " + (d >= 0 ? "+" : "") + d.toFixed(1) + " МЖй/ср" + (Math.abs(d) < 3 ? " — тэг!" : ""), w / 2, 60); }
  function take(nu) { const I = meas(nu), Bv = ref(nu); X.row([tgt()[1], nu, +I.toFixed(1), +Bv.toFixed(1), +(I - Bv).toFixed(1)]); X.plot(0, nu, +I.toFixed(1)); nRows++; X.step(1); if (nRows >= 6) concl(); }
  function concl() {
    const rows = (X.rows || []).filter((r) => r[0] === tgt()[1]); if (rows.length < 6) return; let best = 0, bs = 1e99;
    for (let Tt = 2; Tt <= 3.5; Tt += 0.002) { let s = 0; for (const r of rows) { const d = r[2] - planckN(r[1] * 1e9, Tt) * 1e20; s += d * d; } if (s < bs) { bs = s; best = Tt; } }
    const rms = Math.sqrt(bs / rows.length), clean = tgt()[4] < 0.1; X.step(3); if (!clean) X.step(4);
    X.result("<b>«" + esc(tgt()[1]) + "» чиглэлийн " + rows.length + " хэмжилтэд хамгийн сайн тохирох хар биеийн температур: T = " + best.toFixed(3) + " K</b> (үлдэгдэл зөрүү ≈ " + rms.toFixed(1) + " МЖй/ср). " + (clean ? "Спектр Планкийн муруйтай бүх давтамжид давхцаж байна — Орчлон 2.725 K температуртай <b>төгс хар биеийн</b> цацрагаар дүүрэн. Оргил: ν<sub>их</sub> = 58.8 ГГц/K × T ≈ " + (58.79 * best).toFixed(0) + " ГГц (λ ≈ 1.9 мм)." : "Өндөр давтамжид (> 300 ГГц) хэмжилт муруйгаас дээш гарч байна: Сүүн замын хүйтэн тоос (≈ 18 K) өөрийн цацрагаа нэмдэг. Иймээс CMB-г галактикийн хавтгайгаас хол чиглэлд хэмждэг.") + (Math.abs(+X.p.tref - best) < 0.02 ? " Таны лавлах хар бие яг тохирсон байна." : " Лавлах хар биеийн температурыг " + best.toFixed(2) + " K орчим болгож зөрүү тэглэхийг шалгаарай."));
  }
  function view() { dome.visible = X.p.sky === "mw"; um.uAni.value = X.p.ani ? 1 : 0; S.V.wake(); }
  return {
    goal: "Байгаль дээрх <b>хамгийн төгс хар биеийн цацрал</b> — Их тэсрэлтээс үлдсэн сансрын бичил долгионы дэвсгэр цацрагийг COBE дагуулын аргаар хэмжинэ. Тэнгэрийн эрчмийг дагуул доторх <b>лавлах хар биетэй</b> давтамж бүрд харьцуулж, зөрүүг тэглэх температурыг олсноор Планкийн муруй ба <b>T ≈ 2.725 K</b>-г өөрөө гаргана.",
    kit: ["COBE дагуул: FIRAS спектрометр, эвэр антенн (томруулж үзүүлсэн)", "Температур нь тохируулагддаг лавлах хар бие (2.0–3.5 K)", "30–630 ГГц-ийн 13 суваг", "Тэнгэрийн 4 чиглэл", "Бичил долгионы тэнгэрийн зураг (анизотропийг өсгөж харуулна)"],
    theory: "Хар бие — тусах бүх цацрагийг шингээдэг биет; цацрал нь зөвхөн температураас хамаарна. <b>Планкийн хууль:</b> B<sub>ν</sub>(T) = (2hν³/c²) / (e<sup>hν/kT</sup> − 1).<br>Бага давтамжид (hν ≪ kT) B<sub>ν</sub> ≈ 2ν²kT/c² (Рэлей–Жинс), өндөр давтамжид экспоненциалаар унана (Вин). Оргил: <b>ν<sub>их</sub> = 58.79 ГГц/K × T</b>.<br>FIRAS багаж тэнгэрийн цацрагийг дотоод хар биетэйгээ <b>ялгавараар</b> харьцуулдаг: зөрүү бүх давтамжид тэг болбол тэнгэр тэр температуртай хар бие мөн. 1990 онд COBE: T = 2.725 K, хазайлт 0.005 %-аас бага.<br>Эрчмийн нэгж: 1 МЖй/ср = 10⁻²⁰ Вт·м⁻²·Гц⁻¹·ср⁻¹. Температурын жигд бус байдал (анизотропи) ердөө ±0.0001 K.",
    safety: "Дагуулыг асар томруулсан. Хэмжилтийн шуугианыг бодит FIRAS-аас (0.005 %) том (≈ 0.4 %) авсан — сурагч зөрүүг нүдээр харахын тулд. Сүүн замын тоос, синхротроны цацрал ойролцоо загвар. Бичил долгионы тэнгэрийн зураг чанарын (бодит Planck-ийн зураг биш); анизотропийг ≈ 50 000 дахин өсгөж будсан.",
    steps: ["Чиглэлээр «Галактикийн хойд туйл»-ыг сонго. Давтамжийг өөрчилж зөрүүний заалтыг ажигла.", "«Хэмжих» товчоор хэд хэдэн давтамжид эрчмийг бүртгэ, эсвэл «Бүх сувгаар шүүрдэх»-ийг дар.", "Лавлах хар биеийн температурыг өөрчилж муруйг хэмжсэн цэгүүдтэй давхцуул — зөрүү бүх сувагт тэг болох T-г ол.", "Оргил давтамжийг графикаас уншиж ν их / T харьцааг тооцоол.", "Чиглэлийг «Сүүн замын хавтгай» болгож шүүрд: аль давтамжид хар биеэс хазайж байна вэ? Яагаад?", "«Анизотропийг өсгөх»-ийг асааж тэнгэрийн температурын толбыг хар."],
    params: [
      { k: "tgt", n: "Антенны чиглэл", opts: SKYT.map((q) => [q[0], q[1]]), v: "ngp" },
      { k: "nu", n: "Давтамж ν", u: "ГГц", min: 30, max: 630, step: 10, v: 150 },
      { k: "tref", n: "Лавлах хар биеийн температур", u: "K", min: 2, max: 3.5, step: 0.005, v: 3 },
      { k: "sky", n: "Тэнгэрийн зураг", opts: [["mw", "Бичил долгион (1–10 мм)"], ["vis", "Үзэгдэх гэрэл"]], v: "mw" },
      { k: "ani", n: "Анизотропийг өсгөх (×50 000)", bool: true, v: false },
    ],
    actions: [{ k: "rec", n: "Хэмжих", pri: true, icon: "plus" }, { k: "sweep", n: "Бүх сувгаар шүүрдэх", icon: "play" }, { k: "clear", n: "График цэвэрлэх", icon: "reset" }],
    chart: { x: "Давтамж ν, ГГц", y: "Эрчим, МЖй/ср", type: "scatter", series: [{ n: "Тэнгэр (хэмжсэн)", c: "#dc2626" }, { n: "Лавлах хар бие B(T)", c: "#2563eb" }] },
    cols: ["Чиглэл", "ν, ГГц", "Тэнгэр, МЖй/ср", "Лавлах B(T), МЖй/ср", "Зөрүү"],
    reset() { nz = {}; sweep = null; nRows = 0; lastKey = ""; aimAt(); view(); curve(); meter();
      const cp = SATP.clone().addScaledVector(usum, 0.5).addScaledVector(perp, 0.95).addScaledVector(side, 0.5); S.view({ pos: [cp.x, cp.y, cp.z], target: [SATP.x + usum.x * 0.12, SATP.y + usum.y * 0.12, SATP.z + usum.z * 0.12] }, 0); },
    onParam(k) { if (k === "tgt") { aimAt(); X.step(0); } else if (k === "sky" || k === "ani") { view(); if (k === "ani") X.step(5); } else if (k === "tref") { curve(); X.step(2); } meter(); },
    onAction(k) {
      if (k === "clear") { X.plotClear(); curve(); return; }
      if (k === "sweep") { sweep = { i: 0, t: 0 }; return; }
      take(+X.p.nu);
    },
    tick(dt) { earth.spin(S.t * 0.01); if (sweep) { sweep.t += dt; while (sweep && sweep.t >= 0.16) { sweep.t -= 0.16; const nu = CHN[sweep.i++]; X.setParam("nu", nu); take(nu); if (sweep.i >= CHN.length) sweep = null; } meter(); } },
    read() { const nu = +X.p.nu, I = meas(nu), Bv = ref(nu); return [["Давтамж / долгионы урт", nu + " ГГц / " + (299.79 / nu).toFixed(2) + " мм"], ["Тэнгэрийн эрчим", I.toFixed(1), "МЖй/ср"], ["Лавлах хар бие", Bv.toFixed(1), "МЖй/ср"], ["Зөрүү дохио", (I - Bv >= 0 ? "+" : "") + (I - Bv).toFixed(1), "МЖй/ср"], ["Лавлахын оргил давтамж", (58.79 * +X.p.tref).toFixed(0), "ГГц"]]; },
    busy: () => !!sweep,
    snap: () => ({ n: nRows }), load() {},
  };
} };

/* ======================= m07 — Вийн шилжилтийн хууль =======================
   Бодит оддын спектрийг шүүрдэж оргил долгионы уртаас температурыг олно: λ их·T = b = 2.8978×10⁶ нм·K. Оддын T, R — SGSpace.STARS.
   Спектр: Планкийн функц × шингээлтийн шугамууд (H Бальмерын цуврал, Ca II H/K, Na D, Mg b, хүйтэн одонд TiO-ийн зурвас) — гүн, өргөн нь ойролцоо
   (багажийн нягтрал ≈ 3 нм гэж үзсэн). */
// starSurf(S, од) — одны гадаргыг өөрийн шэйдерээр солино: ирмэгийн бараанжилт, ирмэг рүү улайх өнгө, грануляц (масштаб — kit-ийн uGran). kit-ийн од gain > 1.2 үед
// lo чанарт ямар ч температурт «цөцгийн өнгөтэй хавтгай диск» болж, Вийн хуулийн гол санаа (өнгө ↔ температур) харагддаггүй байсан. → материал (устгахдаа dispose хийнэ)
function starSurf(S, b) {
  const old = b.mesh.material, mat = b.mesh.material = new S.T.ShaderMaterial({ uniforms: { uCol: b.u.uCol, uGain: { value: S.q === "hi" ? 0.82 : 0.92 }, uGran: b.u.uGran, uTime: b.u.uTime }, defines: { OCT: S.lo ? 3 : 4 },
    vertexShader: "varying vec3 vN; varying vec3 vP; varying vec3 vO; void main(){ vO = position; vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * mv; }",
    fragmentShader: `uniform vec3 uCol; uniform float uGain; uniform float uGran; uniform float uTime; varying vec3 vN; varying vec3 vP; varying vec3 vO;
    ${SP.GLSL.NOISE}
    void main(){ vec3 o = normalize(vO); float mu = max(dot(normalize(vN), normalize(-vP)), 0.0), q = 1.0 - mu;
      float ld = pow(1.0 - 0.58 * q - 0.2 * q * q, 1.3);
      float g1 = fbm(o * uGran * 1.6 + vec3(0.0, uTime * 0.015, 0.0)), g2 = fbm(o * uGran * 5.0 + 7.0);
      float cells = 0.92 + 0.36 * (g1 - 0.5) + 0.2 * (g2 - 0.5);
      vec3 c = mix(uCol, uCol * uCol, 0.65) * cells * ld; c = mix(c, c * vec3(1.0, 0.64, 0.4), q * 0.55);
      gl_FragColor = vec4(c * uGain, 1.0);${SP.GLSL.END}}` });
  try { old.dispose(); } catch {} return mat;
}
const WST = ["sun", "betelgeuse", "arcturus", "procyon", "sirius", "rigel", "spica", "proxima"];
const BANDS = { vis: [380, 780, "Үзэгдэх гэрэл: 380–780 нм", 0.012], uv: [100, 400, "Хэт ягаан: 100–400 нм", 0.02], ir: [750, 3000, "Ойрын хэт улаан: 750–3000 нм", 0.02] };
const gdip = (nm, l, w) => Math.exp(-((nm - l) / w) * ((nm - l) / w));
function starSpec(T, nm, lines) {   // гадаргын спектрийн тодрол, кВт·м⁻²·нм⁻¹·ср⁻¹
  let I = planckL(nm * 1e-9, T) * 1e-12; if (!lines) return I;
  const hD = 0.06 + 0.5 * Math.exp(-Math.pow((T - 9500) / 4500, 2)); for (const l of [656.3, 486.1, 434.0, 410.2]) I *= 1 - hD * gdip(nm, l, 3.5);
  if (nm < 364.6) I *= 1 - 0.07 * Math.exp(-Math.pow((T - 9500) / 4000, 2));
  if (T < 7500) { const k = clamp((7500 - T) / 2500, 0, 1); I *= (1 - 0.5 * k * gdip(nm, 393.4, 3)) * (1 - 0.45 * k * gdip(nm, 396.8, 3)) * (1 - 0.22 * k * gdip(nm, 589.3, 3)) * (1 - 0.18 * k * gdip(nm, 517.5, 3.5)); }
  if (T < 3900) { const k = clamp((3900 - T) / 900, 0, 1) * 0.4; for (const l of [620, 670, 715, 775, 850]) I *= 1 - k * gdip(nm, l, 16); }
  return I;
}
function wlRGB(w) {   // долгионы урт → ойролцоо өнгө (Bruton-ы алгоритм)
  let r = 0, g = 0, b = 0; if (w < 380) return [0.42, 0.28, 0.6]; if (w > 780) return [0.45, 0.08, 0.08];
  if (w < 440) { r = (440 - w) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = (510 - w) / 20; } else if (w < 580) { r = (w - 510) / 70; g = 1; } else if (w < 645) { r = 1; g = (645 - w) / 65; } else r = 1;
  const f = w < 420 ? 0.35 + (0.65 * (w - 380)) / 40 : w > 700 ? 0.35 + (0.65 * (780 - w)) / 80 : 1; return [r * f, g * f, b * f];
}
MODES.m07 = { title: "Вийн шилжилтийн хууль", scene: { unit: 6.957e8, sky: { mw: 0.5 }, bloom: 0.7, clock: { rate: 0, show: false } }, make(S, X) {
  const T = S.T, gs = gz(707), WB = 2.8978e6, cp = new T.Vector3(), se = new T.Vector3();
  let st = null, d = SP.STARS[0], scan = null, recd = {}, lastStrip = "", pk = 1;
  const cr = S.body({ k: "spec", n: "Спектрометрийн зонд (томруулсан)", r: 0.001, proc: "flat", colors: ["#f8fafc"], flat: true, prio: 7 }), model = craft(S, "bus"); cr.g.add(model);
  const beam = S.beam([0, 0, 0], [1, 0, 0], { color: "#fff3c4", opacity: 0.55 });
  const cv = cardCv(S, "<h5>Спектр</h5><small>100–1100 нм · цагаан зураас — таны сонгосон λ</small>", 260, 60);
  const band = () => BANDS[X.p.band] || BANDS.vis, inBand = (l) => l >= band()[0] && l <= band()[1];
  const meas = (nm) => starSpec(d.T, nm, !!X.p.lines) * (1 + band()[3] * gs()) + 0.004 * pk * gs();
  function strip() {
    const key = d.k + "|" + X.p.lam + "|" + (X.p.lines ? 1 : 0); if (key === lastStrip) return; lastStrip = key; const c = cv.c, w = cv.w, h = cv.h; let mx = 0; const I = [];
    for (let i = 0; i < w; i++) { const v = starSpec(d.T, 100 + (i / w) * 1000, !!X.p.lines); I.push(v); if (v > mx) mx = v; }
    c.fillStyle = "#05070c"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i++) { const nm = 100 + (i / w) * 1000, k = Math.pow(I[i] / mx, 0.6), q = wlRGB(nm); c.fillStyle = "rgb(" + Math.round(q[0] * k * 255) + "," + Math.round(q[1] * k * 255) + "," + Math.round(q[2] * k * 255) + ")"; c.fillRect(i, 0, 1.2, 40); }
    c.fillStyle = "#94a3b8"; c.font = "10px sans-serif"; c.textAlign = "center"; c.fillText("хэт ягаан", 36, 54); c.fillText("үзэгдэх", 125, 54); c.fillText("хэт улаан", 214, 54);
    c.strokeStyle = "#475569"; c.beginPath(); for (const nm of [380, 780]) { const xx = ((nm - 100) / 1000) * w; c.moveTo(xx, 40); c.lineTo(xx, 46); } c.stroke();
    const lam = +X.p.lam; if (lam <= 1100) { const xx = ((lam - 100) / 1000) * w; c.strokeStyle = "#ffffff"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(xx, 0); c.lineTo(xx, 44); c.stroke(); }
    cv.head.textContent = d.n + " — " + d.sp;
  }
  function setStar(k) {
    d = SP.STARS.find((q) => q.k === k) || SP.STARS[0]; if (st) { st.sm?.dispose(); st.remove(); } const R = d.R;
    st = S.star({ k: "star", n: d.n, r: R, temp: d.T, gain: 1.25, spots: d.T < 7000 ? 0.15 : 0.03, seed: 3 + WST.indexOf(d.k), corona: { size: 2.4, k: 0.22, rays: 0.15 } }); st.sm = starSurf(S, st);
    cp.set(1.75 * R, 0.4 * R, 1.55 * R); cr.pos.copy(cp); model.scale.setScalar(R * 0.11); model.quaternion.setFromUnitVectors(new T.Vector3(0, 0, -1), cp.clone().normalize().negate()); cr.rExt = R * 0.25; pk = planckL((WB / d.T) * 1e-9, d.T) * 1e-12;
    se.copy(cp).multiplyScalar(R / cp.length() * 1.002); beam.set(cp, se); scan = null; X.plotClear(); lastStrip = ""; strip();
    S.frame({ center: [0.55 * R, 0, 0], w: 5.4 * R, h: 3.3 * R, dir: [0.22, 0.2, 1] }, 0.6);
  }
  return {
    goal: "Одны <b>өнгө</b> температурыг нь илтгэдэг. Спектрометрийн зондоор бодит 8 одны цацрагийг долгионы уртаар шүүрдэж, хамгийн тод цацруулдаг <b>оргил долгионы урт λ<sub>их</sub></b>-ийг олно. Вийн хуулиар λ<sub>их</sub>·T = b гэдгээс одны гадаргын температурыг тооцож каталогийн утгатай тулгана; халуун одны оргил яагаад нүдэнд үл үзэгдэх мужид байдгийг тогтооно.",
    kit: ["Бодит 8 од (Проксимагаас Спика хүртэл: 3 000–25 000 K; бодит радиус)", "Спектрометрийн зонд (томруулж үзүүлсэн)", "Гурван мэдрэгч: хэт ягаан, үзэгдэх, ойрын хэт улаан", "Долгионы урт сонгогч (монохроматор)", "Спектрийн зурвас"],
    theory: "Халуун биетийн цацрал бүх долгионы уртад тархах боловч нэг газар оргилтой. <b>Вийн шилжилтийн хууль:</b> λ<sub>их</sub> = b / T, b = 2.898×10⁻³ м·K = 2.898×10⁶ нм·K. Халуун байх тусам оргил богино долгион (цэнхэр, хэт ягаан) руу шилжинэ.<br>Нар (5 772 K): λ<sub>их</sub> ≈ 502 нм — ногоон-цэнхэр; Бетельгейзе (3 600 K): ≈ 805 нм — хэт улаан, тиймээс улаан харагдана; Спика (25 300 K): ≈ 115 нм — алсын хэт ягаан, нүдэнд цэнхэр-цагаан.<br>Планкийн функц: B<sub>λ</sub>(T) = (2hc²/λ⁵) / (e<sup>hc/λkT</sup> − 1). Оргилын өндөр T⁵-аар өснө.<br>Бодит од яг хар бие биш: агаар мандал нь тодорхой долгионы уртыг шингээж (устөрөгчийн Бальмерын шугам, Ca, Na, хүйтэн одонд TiO) спектрт харанхуй зураас үүсгэнэ — оргилыг шугамын ёроолоор биш, <b>ерөнхий хэлбэрээр</b> нь тодорхойлно.",
    safety: "Зондыг асар томруулсан; одны радиус бодит (HUD-ийн зай бодит). Спектр нь Планкийн функц дээр ойролцоо шингээлтийн шугам нэмсэн загвар — бодит одны хэт ягаан мужийн нарийн бүтэц (шугамын «хөнжил», Бальмерын үсрэлт) хялбаршсан. Од хоорондын улайлт, Дэлхийн агаар мандлын шингээлтийг тооцоогүй (зонд одны дэргэд).",
    steps: ["Од сонго. «Шүүрдэх» товчоор сонгосон мэдрэгчийн мужид спектрийг хэмж.", "Оргил мужаас гадна байвал мэдрэгчийг (хэт ягаан / хэт улаан) сольж дахин шүүрд — график нийлж бүтэн муруй болно.", "Долгионы урт λ-г гулсуураар оргил дээр тавь (заалтын эрчим хамгийн их болох цэг).", "«Оргилыг бүртгэх» — T = b / λ их-ийг каталогийн температуртай харьцуул.", "Хүйтэн (Проксима, Бетельгейзе) ба халуун (Сириус, Ригель, Спика) одонд давт.", "Сүүлийн баганын λ их·T үржвэр бүх одонд ижил эсэхийг шалга — энэ бол Вийн тогтмол."],
    params: [
      { k: "star", n: "Од", opts: WST.map((k) => { const q = SP.STARS.find((z) => z.k === k); return [k, q.n + " (" + q.sp + ")"]; }), v: "sun" },
      { k: "band", n: "Мэдрэгч", opts: Object.keys(BANDS).map((k) => [k, BANDS[k][2]]), v: "vis" },
      { k: "lam", n: "Долгионы урт λ", u: "нм", min: 100, max: 3000, step: 5, v: 500 },
      { k: "lines", n: "Одны агаар мандлын шингээлтийн шугам", bool: true, v: true },
    ],
    actions: [{ k: "scan", n: "Шүүрдэх", icon: "play" }, { k: "rec", n: "Оргилыг бүртгэх", pri: true, icon: "plus" }, { k: "clear", n: "График цэвэрлэх", icon: "reset" }],
    chart: { x: "Долгионы урт λ, нм", y: "Тодрол, кВт/(м²·нм·ср)", type: "scatter", series: [{ n: "Шүүрдсэн спектр", c: "#2563eb" }, { n: "Бүртгэсэн оргил", c: "#dc2626" }] },
    cols: ["Од", "λ их, нм", "Тодрол", "T = b / λ их, K", "Каталог T, K", "Зөрүү, %", "λ их·T, ×10⁶ нм·K"],
    reset() { recd = {}; setStar(X.p.star); },
    onParam(k, v) { if (k === "star") { setStar(v); X.step(0); } else { if (k === "band") scan = null; strip(); if (k === "lam") X.step(2); } },
    onAction(k) {
      if (k === "clear") { X.plotClear(); return; }
      if (k === "scan") { scan = { i: 0, t: 0, n: 70 }; X.step(0); return; }
      const lam = +X.p.lam; if (!inBand(lam)) { X.note("λ = " + lam + " нм нь сонгосон мэдрэгчийн мужаас (" + band()[0] + "–" + band()[1] + " нм) гадуур байна. Мэдрэгчээ солино уу."); return; }
      const I = meas(lam), Tm = WB / lam; X.row([d.n, lam, +I.toPrecision(4), Math.round(Tm / 10) * 10, d.T, +((Tm / d.T - 1) * 100).toFixed(1), +((lam * d.T) / 1e6).toFixed(3)]); X.plot(1, lam, +I.toPrecision(4));
      recd[d.k] = (lam * d.T) / 1e6; X.step(3); const ks = Object.keys(recd); if (ks.length >= 2) X.step(4);
      if (ks.length >= 3) { const b = ks.reduce((s, q) => s + recd[q], 0) / ks.length; X.step(5); X.result("<b>" + ks.length + " одны дундаж: λ<sub>их</sub>·T = " + b.toFixed(3) + "×10⁶ нм·K</b> (Вийн тогтмол 2.898×10⁶ нм·K; зөрүү " + Math.abs((b / 2.8978 - 1) * 100).toFixed(1) + " %).<br>Од халуун байх тусам оргил богино долгион руу шилждэг: улаан одой, улаан аваргын оргил хэт улаанд, Нарных үзэгдэх гэрлийн дунд, цэнхэр-цагаан оддынх хэт ягаанд оршино. Иймээс халуун одыг судлахад сансрын хэт ягаан дуран, хүйтэн одонд хэт улаан дуран хэрэгтэй. Зөрүү их гарсан бол оргилыг шингээлтийн шугамын ёроол эсвэл мэдрэгчийн мужийн захаар авсан эсэхээ шалгаарай."); }
    },
    tick(dt) {
      if (st) st.spin(S.t * 0.02);
      if (scan) { scan.t += dt; const b = band(); while (scan && scan.t >= 0.028) { scan.t -= 0.028; const nm = Math.round(b[0] + ((b[1] - b[0]) * scan.i) / (scan.n - 1)); X.plot(0, nm, +Math.max(0, meas(nm)).toPrecision(4)); if (++scan.i >= scan.n) { scan = null; X.step(1); } } }
    },
    read() { const lam = +X.p.lam, ok = inBand(lam); return [["Од", d.n + ", " + d.sp], ["Радиус", fmt.num(d.R, 4), "R☉"], ["λ", lam, "нм"], ["Тодрол (одоогийн λ)", ok ? fmt.num(starSpec(d.T, lam, !!X.p.lines), 4) : "мужаас гадуур", ok ? "кВт/(м²·нм·ср)" : ""], ["T = b / λ", fmt.num(Math.round(WB / lam / 10) * 10, 5), "K"]]; },
    busy: () => !!scan,
    snap: () => ({ k: d.k }), load() {},
  };
} };

/* ======================= m08 — Стефан–Больцманы хууль =======================
   Тойрог замын тавцан дээр улайсгасан бөмбөлөг зөвхөн цацрагаар хөрнө: m·c·dT/dt = −ε·σ·A·(T⁴ − T орчин⁴) + α·S·πR². σ = 5.670×10⁻⁸ Вт·м⁻²·K⁻⁴.
   Материалын шинж (ойролцоо, өндөр температурын дундаж; CRC Handbook, NIST): зэс ρ = 8 960 кг/м³, c ≈ 420 Ж/(кг·K), хар бүрхүүл ε ≈ 0.90;
   графит ρ ≈ 1 800, c ≈ 1 600, ε ≈ 0.85; өнгөлсөн вольфрам ρ = 19 300, c ≈ 150, ε ≈ 0.15, нарны шингээлт α ≈ 0.45. Нарны тогтмол 1 361 Вт/м². */
function hwSun(S, D = 3600, k = 1) { const d = S.sun.fixed; return S.star({ k: "sun", n: "Нар", r: D * 0.00465 * k, pos: [d.x * D, d.y * D, d.z * D], light: false, nav: false, pick: false, gain: 2.0, spots: 0, corona: { size: 7, k: 0.4, rays: 0.5 } }); }
const SBM = { cu: { n: "Хар бүрхүүлтэй зэс", rho: 8960, c: 420, e: 0.9, al: 0.9, col: "#1b1b1d", rough: 0.85, metal: 0.2 }, gr: { n: "Бал чулуу (графит)", rho: 1800, c: 1600, e: 0.85, al: 0.85, col: "#26282b", rough: 0.9, metal: 0.05 }, w: { n: "Өнгөлсөн вольфрам", rho: 19300, c: 150, e: 0.15, al: 0.45, col: "#b9bcc2", rough: 0.25, metal: 0.9 } };
MODES.m08 = { title: "Стефан-Больцманы хууль", scene: { unit: 1, hardware: true, sky: { mw: 0.6 }, fly: { max: 14 }, env: 0.5, clock: { rate: 0, show: true } }, make(S, X) {
  const T = S.T, R = S.V.root, h = S.hw, SIG = C.sigma, gs = gz(808), sd = S.sun.fixed.clone().normalize(), P0 = new T.Vector3(0, 1.5, 0), PF = new T.Vector3(-1.0, 0.62, 0.3), TENV = 180;
  const flag = (m) => { m.userData.noBounds = m.userData.noPick = m.userData.noShadow = true; return m; };
  S.planet("earth", { r: 6371, pos: [0, -6371 - 420, 0], nav: false, label: false, pole: [0.35, 0.25, 1] }); hwSun(S);
  const G = new T.Group(); R.add(G); const put = (m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); G.add(m); return m; };
  put(h.box(3.2, 0.25, 2.2, h.M.foil), 0, 0, 0); put(h.truss(7.4, 0.4, h.M.alu, 12), -3.7, 0.12, -0.8, 0, 0, -Math.PI / 2);
  put(h.panel(2.6, 1.3), 3.3, 0.14, -0.8, -Math.PI / 2 + 0.5); put(h.panel(2.6, 1.3), -3.3, 0.14, -0.8, -Math.PI / 2 + 0.5);
  put(h.cyl(0.33, 0.55, h.M.dark, { open: true }), PF.x, 0.25, PF.z); put(h.cyl(0.4, 0.06, h.M.steel), PF.x, 0.25, PF.z);                                      // зуух
  const coilM = new T.MeshStandardMaterial({ color: S.col("#5a2a12"), roughness: 0.5, metalness: 0.4, emissive: S.col("#ff6a1a"), emissiveIntensity: 0 });
  for (let i = 0; i < 4; i++) put(new T.Mesh(new T.TorusGeometry(0.35, 0.025, 8, 28), coilM), PF.x, 0.36 + i * 0.12, PF.z, Math.PI / 2);                       // индукцийн ороомог
  put(h.cyl(0.035, 1.4, h.M.alu), 1.3, 0.25, 0.6); const pyro = put(h.box(0.22, 0.18, 0.36, h.M.white), 1.3, 1.62, 0.6), lens = h.cyl(0.07, 0.14, h.M.dark); lens.rotation.x = -Math.PI / 2; lens.position.set(0, 0.09, -0.18); pyro.add(lens);
  pyro.quaternion.setFromUnitVectors(new T.Vector3(0, 0, -1), new T.Vector3(P0.x - 1.3, P0.y - 1.71, P0.z - 0.6).normalize());                                                                                                // пирометр бөмбөлөг рүү
  put(h.dish(0.36, 0.1), -1.25, 0.25, -0.75, 0.5, 0, 0.3); put(h.cyl(0.02, 0.3, h.M.alu), -1.25, 0.25, -0.75); put(h.box(0.9, 0.5, 0.05, h.M.white), 0.9, 0.25, -1.0); put(h.box(0.9, 0.5, 0.05, h.M.white), -0.2, 0.25, -1.0);
  for (const [x, z] of [[1.5, 1.0], [-1.5, 1.0], [1.5, -1.0], [-1.5, -1.0]]) put(h.cone(0.06, 0.14, h.M.nozzle), x, 0.25, z);
  put(h.box(0.5, 0.3, 0.4, h.M.silver), 0.5, 0.25, 0.7); put(h.tank(0.22, 0.7, h.M.white), -0.3, 0.25, 0.75, 0, 0, Math.PI / 2);
  // нарны хаалт: босоо тулгуур дээр эргэдэг гар; нээлттэй үед хавтан бөмбөлөг ба Нарны хооронд орно
  const shG = new T.Group(), SB = new T.Vector3(-0.9, 0.25, -0.9), SC = P0.clone().addScaledVector(sd, 1.0); shG.position.copy(SB); G.add(shG);
  { const pole = h.cyl(0.04, SC.y - SB.y, h.M.alu); shG.add(pole); const ax = SC.x - SB.x, az = SC.z - SB.z, al = Math.hypot(ax, az), arm = h.cyl(0.03, al, h.M.alu); arm.position.set(0, SC.y - SB.y, 0); arm.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(ax / al, 0, az / al)); shG.add(arm);
    const pn = new T.Mesh(new T.BoxGeometry(1.25, 1.25, 0.025), h.M.silver); pn.position.set(ax, SC.y - SB.y, az); pn.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), sd); shG.add(pn); }
  const smat = new T.MeshStandardMaterial({ color: S.col("#1b1b1d"), roughness: 0.85, metalness: 0.2, emissive: new T.Color(0, 0, 0), emissiveIntensity: 1 }), ball = new T.Mesh(new T.SphereGeometry(1, 40, 24), smat); ball.position.copy(P0); G.add(ball);
  const lamp = new T.PointLight(0xff8a3a, 0, 7, 2); ball.add(lamp);
  const beam = flag(S.beam([1.3, 1.71, 0.6], P0, { color: "#f87171", parent: G, r: 0.006, opacity: 0.5 }).obj);
  S.target({ k: "ball", n: "Улайссан бөмбөлөг", pos: P0, r: 0.3 });
  const IRP = [[0, 0, 0.18], [0.45, 0, 0.55], [0.9, 0.2, 0.1], [1, 0.7, 0], [1, 1, 0.9]];
  let mat = SBM.cu, Tk = 1300, t = 0, lastPlotT = 1e9, pts = [], seq = null, Rb = 0.1, mc = 1, A = 1, nRows = 0, mats = new Set(), lastLook = -1;
  const rateOf = (Tq) => { const q = mat.e * SIG * A * (Math.pow(Tq, 4) - Math.pow(TENV, 4)) - (X.p.shade ? 0 : mat.al * 1361 * Math.PI * Rb * Rb); return -q / mc; };   // dT/dt, K/с
  function setup() { mat = SBM[X.p.mat] || SBM.cu; Rb = +X.p.R / 100; A = 4 * Math.PI * Rb * Rb; mc = mat.rho * (4 / 3) * Math.PI * Rb * Rb * Rb * mat.c; ball.scale.setScalar(Rb); smat.roughness = mat.rough; smat.metalness = mat.metal; lastLook = -1; look(); }
  function look() {
    const key = Math.round(Tk / 4) + (X.p.ir ? 1e5 : 0); if (key === lastLook) return; lastLook = key;
    if (X.p.ir) { const u = clamp((Tk - 250) / 1100, 0, 1) * 4, i = Math.min(3, Math.floor(u)), f = u - i, a = IRP[i], b = IRP[i + 1]; smat.color.setRGB(0, 0, 0); smat.emissive.setRGB(lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)); smat.emissiveIntensity = 1; lamp.intensity = 0; }
    else { const k = Math.pow(clamp((Tk - 720) / 650, 0, 1.8), 2.2) * (S.q === "hi" ? 1.5 : 2.4), c = SP.tempRGB(Math.max(Tk, 1000)); smat.color.set(mat.col); smat.emissive.setRGB(c[0], c[1] * 0.85, c[2] * 0.7); smat.emissiveIntensity = k; lamp.intensity = k * 3; }
    S.V.wake();
  }
  function heat() { seq = { t: 0 }; ball.position.copy(PF); t = 0; lastPlotT = 1e9; pts = []; X.plotClear(); }
  S.clock.text = () => (seq ? "Зууханд халааж байна…" : "Хөрөлтийн хугацаа: " + fmt.time(t));
  return {
    goal: "Халуун биет секунд тутам хэдий хэмжээний энерги цацруулдгийг хэмжинэ. Тойрог замын тавцан дээр металл бөмбөлгийг улайсган суллаж, <b>зөвхөн цацрагаар хөрөх</b> муруйг пирометрээр бичнэ. Хөрөх хурдаас цацрагийн урсгал j-г тооцож, <b>j ∝ T⁴</b> (Стефан–Больцманы хууль) болохыг логарифм графикийн налуугаар баталж, σ тогтмолыг гаргана.",
    kit: ["Тойрог замын туршилтын тавцан (≈ 420 км өндөр)", "Индукцийн зуух, бөмбөлөг (зэс, графит, вольфрам; R = 5–20 см)", "Пирометр (зайнаас температур хэмжигч), хэт улаан камер", "Эргэдэг нарны хаалт", "Цаг"],
    theory: "<b>Стефан–Больцманы хууль:</b> T температуртай гадаргын нэгж талбайгаас цацрах чадал <b>j = ε·σ·T⁴</b>, σ = 5.670×10⁻⁸ Вт/(м²·K⁴); ε — цацруулах чадвар (хар биед 1).<br>Вакуумд дулаан дамжуулал, конвекц байхгүй тул бөмбөлөг зөвхөн цацрагаар хөрнө: m·c·dT/dt = −ε·σ·A·T⁴. Эндээс хэмжсэн хөрөх хурдаар <b>j = m·c·|dT/dt| / A</b>.<br>lg j = lg(εσ) + 4·lg T → логарифм графикт <b>4 налуутай шулуун</b>. Температур 2 дахин буурахад цацрал 16 дахин сулрана — тиймээс эхэндээ хурдан, сүүлдээ маш удаан хөрнө.<br>Од мөн адил: L = 4πR²·σ·T⁴. Нар (R = 696 000 км, T = 5 772 K) → L = 3.83×10²⁶ Вт.<br>≈ 800 K-ээс доош биет нүдэнд харагдах гэрэл цацруулахаа болих боловч хэт улаан туяагаар цацруулсаар байна.",
    safety: "Бөмбөлгийн температурыг эзэлхүүнээрээ жигд гэж үзсэн (металлд зөв ойролцоолол). Дулаан багтаамж c ба ε-г тогтмол (өндөр температурын дундаж) авсан — бодитоор T-ээс хамаарна. Хаалттай үед орчны цацрагийг (Дэлхийн дулааны цацраг, тавцан) 180 K-ийн тэнцүү дэвсгэрээр орлуулсан. Дэлхийг 1:1000 масштабаар дэвсгэр болгон үзүүлсэн. Пирометрийн алдаа ±1 K.",
    steps: ["Бөмбөлөг улайсан хөрч байна: өнгө хэрхэн өөрчлөгдөж, хэзээ «унтрахыг» ажигла.", "Хөрөх явцад «Бүртгэх» товчийг 5–6 удаа дар: T, хөрөх хурд, цацрагийн урсгал j хүснэгтэд орно.", "Графикийн шулууны налуу 4-тэй ойр эсэхийг шалга; сүүлийн баганаас σ-г унш.", "«Хэт улаан камер»-ыг асааж унтарсан бөмбөлөг цацруулсаар байгааг хар.", "Материал, радиусыг өөрчилж «Халааж суллах»: хөрөх хугацаа юунаас хамаарах вэ?", "Нарны хаалтыг хааж (унтрааж) хөргө: температур ямар утган дээр тогтох вэ? Яагаад?"],
    params: [
      { k: "mat", n: "Материал", opts: Object.keys(SBM).map((k) => [k, SBM[k].n + " (ε ≈ " + SBM[k].e + ")"]), v: "cu" },
      { k: "R", n: "Бөмбөлгийн радиус", u: "см", min: 5, max: 20, step: 1, v: 10 },
      { k: "T0", n: "Эхний температур", u: "K", min: 800, max: 1300, step: 50, v: 1300 },
      { k: "shade", n: "Нарны хаалт", bool: true, v: true },
      { k: "ir", n: "Хэт улаан камер", bool: true, v: false },
      { k: "speed", n: "Цагийн хурд", opts: [[120, "2 мин/с"], [30, "30 с/с"], [600, "10 мин/с"]], v: 120 },
    ],
    actions: [{ k: "heat", n: "Халааж суллах", icon: "zap" }, { k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }],
    chart: { x: "lg T (K)", y: "lg j (Вт/м²)", type: "scatter", fit: true, series: [{ n: "Пирометрийн бичлэг", c: "#dc2626" }] },
    cols: ["t", "T, K", "−dT/dt, K/с", "P = m·c·|dT/dt|, Вт", "j = P / A, Вт/м²", "j / (ε·T⁴), ×10⁻⁸"],
    reset() { nRows = 0; mats = new Set(); seq = null; Tk = +X.p.T0; t = 0; lastPlotT = 1e9; pts = []; ball.position.copy(P0); shG.rotation.y = X.p.shade ? 0 : 1.9; coilM.emissiveIntensity = 0; setup(); S.view({ pos: [2.5, 2.55, 3.5], target: [0, 1.15, 0] }, 0); },
    onParam(k, v) {
      if (k === "speed") return; if (k === "ir") { look(); if (v) X.step(3); return; }
      if (k === "shade") { S.V.tween(shG.rotation, { y: v ? 0 : 1.9 }, 0.8); if (!v) X.step(5); return; }
      setup(); heat(); X.step(4);
    },
    onAction(k) {
      if (k === "heat") { heat(); return; }
      if (seq) { X.note("Бөмбөлөг зууханд байна — суллагдахыг хүлээнэ үү."); return; }
      const dTdt = rateOf(Tk) * (1 + 0.012 * gs()), Tm = Tk + 0.8 * gs(), P = -mc * dTdt, j = P / A; if (!(j > 0)) { X.note("Бөмбөлөг тэнцвэрийн температурт хүрсэн (хөрөхөө больсон): шингээсэн = цацруулсан."); return; }
      X.row([fmt.time(t), +Tm.toFixed(1), +(-dTdt).toPrecision(3), +P.toPrecision(4), +j.toPrecision(4), +((j / (mat.e * Math.pow(Tm, 4))) * 1e8).toFixed(3)]); nRows++; mats.add(mat.n); X.step(1);
      if (nRows >= 5 && pts.length >= 4) { let sx = 0, sy = 0, sxx = 0, sxy = 0; const n = pts.length; for (const p of pts) { sx += p[0]; sy += p[1]; sxx += p[0] * p[0]; sxy += p[0] * p[1]; } const sl = (n * sxy - sx * sy) / (n * sxx - sx * sx), ic = (sy - sl * sx) / n; X.step(2);
        X.result("<b>lg j – lg T графикийн налуу: " + sl.toFixed(2) + "</b> (онолоор 4) — цацрагийн урсгал температурын <b>дөрөвдүгээр зэрэгт</b> пропорциональ. Шулууны огтлолоос ε·σ = " + fmt.sci(Math.pow(10, ic + (sl - 4) * (sx / n)), 3) + " → σ ≈ " + fmt.sci(Math.pow(10, ic + (sl - 4) * (sx / n)) / mat.e, 3) + " Вт/(м²·K⁴) (лавлах 5.670×10⁻⁸).<br>" + (X.p.shade ? "" : "Нарны хаалтгүй үед бага температурт цэгүүд шулуунаас доош хазайна: шингээсэн нарны гэрэл алдагдлыг нөхөж, бөмбөлөг тэнцвэрийн температурт тогтоно. ") + "Ижил хуулиар одны гэрэлтэлт L = 4πR²σT⁴: температур 2 дахин их од нэгж талбайгаасаа 16 дахин их цацруулна."); }
    },
    tick(dt) {
      dt = Math.min(dt, 0.1);
      if (seq) { seq.t += dt; const s = seq.t; coilM.emissiveIntensity = s < 0.9 ? 2.2 : 0; if (s < 0.9) Tk = lerp(Tk, +X.p.T0, Math.min(1, dt * 6)); else { Tk = +X.p.T0; const u = clamp((s - 0.9) / 0.7, 0, 1); ball.position.lerpVectors(PF, P0, u * u * (3 - 2 * u)); if (u >= 1) { seq = null; t = 0; } } look(); return; }
      let rem = dt * +X.p.speed;
      while (rem > 1e-9) { const r = rateOf(Tk), hh = Math.min(rem, 20, (0.01 * Tk) / Math.max(Math.abs(r), 1e-9)); Tk += r * hh; t += hh; rem -= hh; }
      look();
      if (Tk < lastPlotT * 0.97) { lastPlotT = Tk; const j = (-mc * rateOf(Tk) * (1 + 0.012 * gs())) / A; if (j > 1) { const p = [+lg(Tk + 0.8 * gs()).toFixed(4), +lg(j).toFixed(4)]; X.plot(0, p[0], p[1]); pts.push(p); if (pts.length > 200) pts.shift(); } }
    },
    read() { const r = rateOf(Tk), P = -mc * r; return [["Температур T (пирометр)", fmt.num(Tk, 4), "K"], ["Хөрөх хурд −dT/dt", fmt.num(-r, 3), "K/с"], ["Цацрах цэвэр чадал P", fmt.num(P, 4), "Вт"], ["Оргил долгионы урт", (2897.8 / Tk).toFixed(2), "мкм"], ["Харагдах байдал", Tk > 1000 ? "улайсан гэрэлтэж байна" : Tk > 800 ? "бүдэг улаан" : "нүдэнд харагдахгүй (зөвхөн хэт улаан)"], ["Масс", fmt.num(mc / mat.c, 4), "кг"]]; },
    busy: () => !!seq,
    snap: () => ({ Tk, t }), load(s) { if (Number.isFinite(s.Tk) && s.Tk > 2 && s.Tk < 2500 && Number.isFinite(s.t)) { Tk = s.Tk; t = s.t; seq = null; ball.position.copy(P0); look(); } },
  };
} };

/* ======================= m09 — Доплерийн эффект =======================
   Одны спектрийн шугамын жилийн хэлбэлзэл: v_r = γ − v⊕·n̂ (Дэлхийн тойрог замын хурдны харааны шугам дээрх проекц). Hα λ₀ = 656.281 нм (агаарт).
   Оддын байрлал (J2000) ба нарны төвт радиал хурд γ: Регул +5.9, Альдебаран +54.3, Арктур −5.2, Вега −13.9,
   Алтан гадас ≈ −16.4 км/с (цефеид тул ±). Шалгасан эх сурвалж: Пулковын радиал хурдны каталог (Gontcharov 2006, VizieR III/252): +5.9, +54.2, −5.2, Алтан гадас −15.8;
   Вега — эх сурвалжууд зөрдөг (GCRV, Wilson 1953: −13.9; Пулков: −20.6) тул ойролцоо. Дэлхийн байрлал — kit-ийн JPL элемент (Дэлхий–Сарын барицентр). */
const DST = [["regulus", "Регул", 152.093, 11.967, 5.9, "#2563eb"], ["aldebaran", "Альдебаран", 68.98, 16.509, 54.3, "#dc2626"], ["arcturus", "Арктур", 213.915, 19.182, -5.2, "#d97706"], ["vega", "Вега", 279.235, 38.784, -13.9, "#7c3aed"], ["polaris", "Алтан гадас", 37.955, 89.264, -16.4, "#059669"]];
function solve3(Mx, v) {   // 3×3 шугаман систем (Гауссын арга)
  const a = Mx.map((r, i) => [...r, v[i]]);
  for (let i = 0; i < 3; i++) { let p = i; for (let k = i + 1; k < 3; k++) if (Math.abs(a[k][i]) > Math.abs(a[p][i])) p = k; [a[i], a[p]] = [a[p], a[i]]; if (Math.abs(a[i][i]) < 1e-12) return null; for (let k = i + 1; k < 3; k++) { const f = a[k][i] / a[i][i]; for (let j = i; j < 4; j++) a[k][j] -= f * a[i][j]; } }
  const x = [0, 0, 0]; for (let i = 2; i >= 0; i--) { let s = a[i][3]; for (let j = i + 1; j < 3; j++) s -= a[i][j] * x[j]; x[i] = s / a[i][i]; } return x;
}
MODES.m09 = { title: "Доплерийн эффект", scene: { unit: 1e9, clock: { jd: SP.jdOf(2026, 1, 1), rate: 10, show: true }, sky: { mw: 0.55 } }, make(S, X) {
  const T = S.T, gs = gz(909), L0 = 656.281, CK = C.c / 1e3, YR = 365.256;
  const sys = S.system({ scale: "true", bodies: ["mercury", "venus", "earth", "mars"], sizeX: 1600, sunMaxX: 19, spots: 0.3 }), E = sys.b.earth;
  const nd = {}; for (const q of DST) nd[q[0]] = new T.Vector3(...SP.eq2three(q[2] * D2R, q[3] * D2R)).normalize();
  const ve = new T.Vector3(), tip = new T.Vector3(), vt = new T.Vector3(), pt = new T.Vector3();
  const los = S.arrow([0, 0, 0], [1, 0, 0], { color: "#fbbf24", width: 1.0 }), av = S.arrow([0, 0, 0], [1, 0, 0], { color: "#34d399", width: 1.2 }), ap = S.arrow([0, 0, 0], [1, 0, 0], { color: "#60a5fa", width: 1.6 });
  const ml = S.mark(() => tip, "", { color: "#fde68a" }), mv = S.mark(() => vt, "Дэлхийн хурд", { color: "#6ee7b7" });
  const cv = cardCv(S, "<h5>Спектрограф: Hα шугам</h5><small>ногоон — лабораторийн лавлах шугам λ₀ = 656.281 нм</small>", 260, 96);
  let jd0 = S.clock.jd, obs = {}, auto = null, lastDraw = 1e9, vr = 0, rate0 = 10, lastStar = "";
  const star = () => DST.find((q) => q[0] === X.p.star) || DST[0];
  function vEarth(jd) { const a = SP.helio("earth", jd - 0.25), b = SP.helio("earth", jd + 0.25), k = 149597870.7 / 43200; return ve.set((b[0] - a[0]) * k, (b[2] - a[2]) * k, -(b[1] - a[1]) * k); }
  function update() {
    const q = star(), n = nd[q[0]]; vEarth(S.clock.jd); const vn = ve.dot(n); vr = q[4] - vn;
    tip.copy(E.pos).addScaledVector(n, 115); los.set(E.pos, tip); vt.copy(E.pos).addScaledVector(ve, 45 / 29.78); av.set(E.pos, vt); pt.copy(E.pos).addScaledVector(n, (45 * vn) / 29.78); ap.set(E.pos, pt); ap.mat.color.set(vn >= 0 ? "#60a5fa" : "#f87171");
    const vis = !!X.p.vec; av.obj.visible = ap.obj.visible = vis; mv.show(vis);
    if (q[0] !== lastStar) { lastStar = q[0]; ml.set(q[1] + " руу (β = " + (Math.asin(n.y) * R2D).toFixed(1) + "°)"); lastDraw = 1e9; }
    const lam = L0 * (1 + vr / CK); if (Math.abs(lam - lastDraw) > 0.0006) { lastDraw = lam; draw(lam); }
  }
  function draw(lam) {
    const c = cv.c, w = cv.w, h = cv.h, xo = (l) => ((l - (L0 - 0.16)) / 0.32) * w, sg = star()[0] === "vega" ? 0.03 : 0.018;
    c.fillStyle = "#05070c"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i++) { const l = L0 - 0.16 + (i / w) * 0.32, k = 1 - 0.8 * Math.exp(-Math.pow((l - lam) / sg, 2)); c.fillStyle = "rgb(" + Math.round(225 * k) + "," + Math.round(28 * k) + "," + Math.round(22 * k) + ")"; c.fillRect(i, 0, 1.2, 30); }
    c.fillStyle = "#04140a"; c.fillRect(0, 32, w, 10); c.fillStyle = "#4ade80"; c.fillRect(xo(L0) - 1, 32, 2, 10);
    c.strokeStyle = "#e2e8f0"; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i <= w; i += 2) { const l = L0 - 0.16 + (i / w) * 0.32, y = 48 + 26 * (0.8 * Math.exp(-Math.pow((l - lam) / sg, 2))); if (i) c.lineTo(i, y); else c.moveTo(i, y); } c.stroke();
    c.strokeStyle = "#4ade80"; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(xo(L0), 44); c.lineTo(xo(L0), 80); c.stroke(); c.setLineDash([]);
    c.fillStyle = "#94a3b8"; c.font = "10px sans-serif"; c.textAlign = "center"; c.fillText("−0.1 нм", xo(L0 - 0.1), 93); c.fillText("λ₀", xo(L0), 93); c.fillText("+0.1 нм", xo(L0 + 0.1), 93);
    c.fillStyle = lam < L0 ? "#93c5fd" : "#fca5a5"; c.textAlign = lam < L0 ? "left" : "right"; c.fillText(lam < L0 ? "← цэнхэр шилжилт (ойртож байна)" : "улаан шилжилт (холдож байна) →", lam < L0 ? 4 : w - 4, 60);
  }
  function fit(list) {
    if (list.length < 6 || list[list.length - 1][0] - list[0][0] < 0.5) return null; const Mx = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0];
    for (const [tt, y] of list) { const f = [1, Math.cos(TAU * tt), Math.sin(TAU * tt)]; for (let i = 0; i < 3; i++) { v[i] += f[i] * y; for (let j = 0; j < 3; j++) Mx[i][j] += f[i] * f[j]; } }
    const s = solve3(Mx, v); return s ? { g: s[0], K: Math.hypot(s[1], s[2]) } : null;
  }
  function take() {
    const q = star(), lam = L0 * (1 + vr / CK) + 0.0004 * gs(), vm = (lam / L0 - 1) * CK, ty = (S.clock.jd - jd0) / YR;
    X.row([q[1], fmt.date(S.clock.jd), lam.toFixed(4), ((lam - L0) * 1000).toFixed(1), +vm.toFixed(2)]); X.plot(DST.indexOf(q), +ty.toFixed(4), +vm.toFixed(2)); (obs[q[0]] || (obs[q[0]] = [])).push([ty, vm]); X.step(1);
    const list = obs[q[0]]; if (list.length >= 4) X.step(2); const f = fit(list); if (!f) return;
    const beta = Math.asin(nd[q[0]].y), vo = f.K / Math.cos(beta), au = (vo * YR * 86400) / TAU; X.step(3); if (Object.keys(obs).length >= 2) X.step(4);
    X.result("<b>" + esc(q[1]) + ": " + list.length + " спектрт синусоид тааруулахад</b> хэлбэлзлийн далайц K = " + f.K.toFixed(2) + " км/с, дундаж түвшин γ = " + (f.g >= 0 ? "+" : "") + f.g.toFixed(1) + " км/с.<br>Одны эклиптикийн өргөрөг β = " + (beta * R2D).toFixed(1) + "° тул <b>Дэлхийн тойрог замын хурд v = K / cos β = " + vo.toFixed(1) + " км/с</b> (бодит дундаж 29.78). Жилд нэг тойрог хийдэг тул тойрог замын радиус a = v·T / 2π = <b>" + fmt.num(au / 1e6, 4) + " сая км</b> (1 а.н. = 149.6 сая км).<br>γ нь одны өөрийнх нь Нартай харьцах радиал хурд (" + (f.g < 0 ? "ойртож" : "холдож") + " байна; каталогт " + (q[4] >= 0 ? "+" : "") + q[4] + " км/с). Эклиптикийн туйлд ойр од дээр далайц cos β дахин бага — өөр одоор шалгаарай."); X.step(5);
  }
  S.clock.text = () => fmt.date(S.clock.jd);
  return {
    goal: "Гэрлийн эх үүсвэр ойртоход спектрийн шугам <b>цэнхэр</b>, холдоход <b>улаан</b> тал руу шилждэг — Доплерийн эффект. Одны Hα шугамын байрлалыг жилийн турш хэмжиж, шилжилт Дэлхийн тойрог замын хөдөлгөөнөөс болж <b>синусоидоор</b> хэлбэлзэхийг ажиглана. Далайцаас <b>Дэлхийн хурд (≈ 30 км/с)</b> ба <b>астрономийн нэгжийн урт</b>-ыг, дундаж түвшнээс одны өөрийн радиал хурдыг гаргана.",
    kit: ["Нарны аймгийн дотоод хэсэг (JPL-ийн элемент; гаригийг ×1000 томруулсан)", "Өндөр нягтралтай спектрограф, лавлах чийдэнгийн шугам", "Таван тод од (эклиптикийн өөр өөр өргөрөгт)", "Харааны шугам (шар), Дэлхийн хурдны вектор (ногоон), проекц (цэнхэр/улаан)"],
    theory: "<b>Доплерийн томьёо</b> (v ≪ c): Δλ / λ₀ = v<sub>r</sub> / c, энд v<sub>r</sub> — харааны шугамын дагуух (радиал) хурд; холдох үед эерэг.<br>Hα шугам λ₀ = 656.281 нм: v<sub>r</sub> = 30 км/с → Δλ = 0.066 нм.<br>Дэлхий Нарыг ≈ 29.8 км/с хурдтай тойрдог. Од руу чиглэсэн хурдны проекц жилийн турш ±v·cos β хооронд хэлбэлзэнэ (β — одны эклиптикийн өргөрөг): <b>v<sub>r</sub>(t) = γ − v·cos β·sin(2πt/T + φ)</b>.<br>Тойрог замын тойрог 2πa = v·T → a = v·T / 2π. T = 365.256 хоног, v = 29.78 км/с → a = 149.6 сая км.<br>Одон орон судлаачид яг ийм залруулгыг («барицентрийн залруулга») хэмжилт бүрдээ хийдэг; экзопланет хайх аргын үндэс ч мөн адил.",
    safety: "Гаригуудыг ×1000, Нарыг ×14 томруулсан; тойрог зам, хурд бодит. Дэлхийн өөрийн эргэлт (≤ 0.46 км/с), Сарны нөлөө (≤ 0.013 км/с)-г тооцоогүй. Оддын радиал хурд каталогийн ойролцоо утга. Спектрографийн алдаа ±0.0004 нм (≈ 0.2 км/с). Одны шугамын өргөн, хэлбэр бүдүүвч.",
    steps: ["Од сонго. Шар сум — од руу харах шугам; ногоон — Дэлхийн хурд; цэнхэр/улаан — түүний харааны шугам дээрх проекц.", "«Спектр авах» товчоор шугамын байрлал λ, шилжилт Δλ, радиал хурдыг бүртгэ.", "Цаг урсах тусам хэмжилтээ давт эсвэл «Жилийн турш ажиглах»-ыг дар — графикт синусоид үүснэ.", "Дүгнэлтээс далайц K, Дэлхийн хурд, а.н.-ийн уртыг унш.", "Эклиптикээс хол од (Вега, Алтан гадас) дээр давт: далайц яагаад бага вэ?", "Хоёр одны дундаж түвшин γ-г харьцуулж аль нь Нар руу ойртож, аль нь холдож байгааг тогтоо."],
    params: [
      { k: "star", n: "Ажиглах од", opts: DST.map((q) => [q[0], q[1]]), v: "regulus" },
      { k: "speed", n: "Цагийн хурд", opts: [[10, "10 хоног/с"], [2, "2 хоног/с"], [30, "30 хоног/с"], [0, "Зогсоох"]], v: 10 },
      { k: "vec", n: "Хурдны вектор ба проекц", bool: true, v: true },
    ],
    actions: [{ k: "rec", n: "Спектр авах", pri: true, icon: "plus" }, { k: "auto", n: "Жилийн турш ажиглах", icon: "play" }],
    chart: { x: "Хугацаа, жил", y: "Радиал хурд v_r, км/с", type: "scatter", series: DST.map((q) => ({ n: q[1], c: q[5] })) },
    cols: ["Од", "Огноо", "λ, нм", "Δλ, пм", "v_r, км/с"],
    reset() { S.clock.jd = SP.jdOf(2026, 1, 1); jd0 = S.clock.jd; obs = {}; auto = null; rate0 = +X.p.speed; S.clock.rate = rate0; sys.update(S.clock.jd); lastStar = ""; update(); S.frame({ center: [0, 0, 0], w: 430, h: 340, dir: [0, 1, 0.85] }, 0); },
    onParam(k, v) { if (k === "speed") { rate0 = +v; if (!auto) S.clock.rate = rate0; } else { if (k === "star") X.step(0); update(); } },
    onAction(k) { if (k === "auto") { auto = { left: 13, next: S.clock.jd }; S.clock.rate = 60; return; } take(); },
    tick() { update(); if (auto && S.clock.jd >= auto.next) { take(); auto.next += 30.44; if (--auto.left <= 0) { auto = null; S.clock.rate = rate0; } } },
    read() { const q = star(), n = nd[q[0]], vn = ve.dot(n), lam = L0 * (1 + vr / CK); return [["Огноо", fmt.date(S.clock.jd)], ["Дэлхийн хурд", ve.length().toFixed(2), "км/с"], ["Од руу чиглэсэн проекц", (vn >= 0 ? "+" : "") + vn.toFixed(2), "км/с"], ["Шугамын байрлал λ", lam.toFixed(4), "нм"], ["Шилжилт Δλ", ((lam - L0) * 1000).toFixed(1), "пм"], ["Радиал хурд v_r", (vr >= 0 ? "+" : "") + vr.toFixed(2), "км/с"]]; },
    busy: () => !!auto,
    snap: () => ({ jd0 }), load(s) { if (Number.isFinite(s.jd0)) jd0 = s.jd0; },
  };
} };

L.sim("asp", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
