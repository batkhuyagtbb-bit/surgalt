/* surgalt.mn — лабораторийн хөдөлгүүрүүд (амьдрал, технологи): хүний бие (body), ургамлын өсөлт ба хөрсний чийг (grow),
   хүнсний шим тэжээл / найрлага таних, мод судлал, хэмжилт, нэхмэл (craft).
   Гэрээ, туслах X-ийн тайлбар — lab.js-ийн эхэнд. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * clamp(t, 0, 1)).toString(16).padStart(2, "0")).join(""); };
const cv2d = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
const FONT = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
const newSeed = () => (Math.random() * 2147483646 + 1) | 0;
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
const sdev = (a) => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
// өөрийн (хуваалцдаггүй) материал — өнгө, тунгалаг байдлыг нь ажиллах явцад өөрчилнө
const own = (X, hex, o = {}) => { const m = new X.T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0, transparent: o.op != null, opacity: o.op ?? 1, side: o.side === 2 ? X.T.DoubleSide : X.T.FrontSide }); if (o.map) m.map = o.map; if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; } if (o.op != null) m.depthWrite = false; return m; };
const cvTex = (X, cv, rep) => { const t = new X.T.CanvasTexture(cv); t.encoding = X.T.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = X.T.RepeatWrapping; } return t; };
// canvas текстуртэй хавтгай
function cvPlane(X, w, h, W, H, o = {}) {
  const T = X.T, [cv, ctx] = cv2d(W, H), tex = cvTex(X, cv);
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), o.lit ? new T.MeshStandardMaterial({ map: tex, roughness: o.r ?? 0.6, transparent: !!o.tr, side: o.side === 2 ? T.DoubleSide : T.FrontSide }) : new T.MeshBasicMaterial({ map: tex, transparent: !!o.tr, toneMapped: false, depthWrite: !o.tr }));
  if (!o.lit && o.tr) mesh.renderOrder = 3;
  return { mesh, cv, ctx, W, H, tex, refresh() { tex.needsUpdate = true; } };
}
// обьектыг цэгүүдээр дараалуулан зөөх (ease)
function mover(o) {
  const q = []; let c = null, t = 0; const f = [0, 0, 0];
  const M = {
    go(p, d = 0.4, cb) { q.push([p, d, cb]); return M; },
    wait(d, cb) { q.push([null, d, cb]); return M; },
    stop() { q.length = 0; c = null; return M; },
    jump(p) { q.length = 0; c = null; o.position.set(p[0], p[1], p[2]); return M; },
    get busy() { return !!c || q.length > 0; },
    upd(dt) {
      if (!c) { c = q.shift(); if (!c) return; t = 0; f[0] = o.position.x; f[1] = o.position.y; f[2] = o.position.z; }
      t += dt; const k = Math.min(1, t / Math.max(1e-3, c[1])), e = smooth(k);
      if (c[0]) o.position.set(lerp(f[0], c[0][0], e), lerp(f[1], c[0][1], e), lerp(f[2], c[0][2], e));
      if (k >= 1) { const cb = c[2]; c = null; if (cb) cb(); }
    },
  };
  return M;
}
const ell = (X, rx, ry, rz, c, x = 0, y = 0, z = 0, o) => { const m = X.sphere(1, c, o); m.scale.set(rx, ry, rz); m.position.set(x, y, z); return m; };
const sgn = (v, d = 1) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(d);
// дэлгэц (X.screen) / шошгыг (X.label) зөвхөн утга өөрчлөгдсөн үед шинэчилнэ — канвас, текстурыг кадр бүр дахин зурахгүй
const setIf = (o, v) => { const k = Array.isArray(v) ? v.join("\n") : String(v); if (o._lv !== k) { o._lv = k; o.set(v); } };
// бүлгийг нуухдаа доторх mesh-үүдийг ч нууна: lab.js-ийн hit() зөвхөн mesh.visible-ийг шалгадаг тул нуусан эд анги товшилт, tooltip барихгүй
const setVis = (o, on) => { on = !!on; if (o._vis === on) return; o._vis = on; o.visible = on; o.traverse((m) => { if (m.isMesh) m.visible = on; }); };

/* =====================================================================================================
   body — хүний бие: эрхтэн тогтолцоо (organs), зүрхний цохилт ба дасгал (pulse), уушгины багтаамж (lung)
   ===================================================================================================== */
L.sim("body", (X, mode) => mode === "pulse" ? simPulse(X) : mode === "lung" ? simLung(X) : simOrgans(X));

/* ---------------- organs — эрхтэн тогтолцооны задардаг загвар ---------------- */
function simOrgans(X) {
  const T = X.T, TY = 0.9, TZ = -0.2, TG = new T.Group(); X.add(TG, 0, TY, TZ);
  const SYS = {
    all: ["Бүх тогтолцоо", "Эрхтнүүд тогтолцоо болж хамтран ажиллана. Жагсаалтаас тогтолцоо сонговол түүний эрхтнүүд тодорно."],
    circ: ["Цусны эргэлтийн", "Зүрх цусыг артериар шахаж, венээр буцаан авна. Насанд хүрсэн хүний ≈5 л цус минут тутамд бүтэн эргэнэ; хүчилтөрөгч, шим тэжээл зөөж, CO₂-ыг авч гарна."],
    resp: ["Амьсгалын", "Агаар хамар → цагаан мөгөөрсөн хоолой → гуурс → уушгины цулцан (≈300–500 сая, гадаргуу ≈70 м²) хүрч, O₂ цусанд, CO₂ агаарт шилжинэ."],
    dig: ["Хоол боловсруулах", "Хоол ам → улаан хоолой → ходоод → нарийн гэдэс (шимэгдэлт) → бүдүүн гэдэс. Элэг цөс ялгаруулж өөх тосыг задлахад тусална. Нийт зам ≈ 9 м."],
    excr: ["Ялгаруулах", "Хоёр бөөрөөр өдөрт ≈1700 л цус урсаж, ≈180 л анхдагч шээс (шүүдэс) шүүгдэнэ; түүний 99% нь буцаж шимэгдээд ≈1.5 л шээс болтлоо өтгөрнө. Шээс шээлүүрээр давсагт хуримтлагдана. Ус, давсны тэнцвэрийг зохицуулна."],
    nerv: ["Мэдрэлийн", "Тархи, нугас (төв мэдрэлийн тогтолцоо) мэдээллийг боловсруулж, мэдрэлээр дохиог 120 м/с хүртэл хурдтай дамжуулна."],
  };
  // k, grp (хос эрхтэн нэг хариулт), нэр, тогтолцоо, өнгө, масс (г, график), масс, хэмжээ, үүрэг, асуултын сэжүүр, задлах чиглэл
  const ORG = [
    ["brain", "brain", "Тархи", "nerv", "#e9a5a0", 1400, "≈1.4 кг", "эзлэхүүн ≈1.3 л; ≈86 тэрбум мэдрэлийн эс", "Сэтгэхүй, ой санамж, хөдөлгөөн, мэдрэхүйг удирдана. Биеийн массын 2% боловч хүчилтөрөгчийн 20%-ийг хэрэглэнэ.", "Сэтгэхүй, хөдөлгөөнийг удирддаг эрхтнийг ол", [0, 0.95, 0.3]],
    ["cord", "cord", "Нугас", "nerv", "#f1df9a", 35, "≈35 г", "урт 43–45 см, Ø ≈1 см", "Тархи ба биеийн хооронд дохио дамжуулна; энгийн рефлексийн (өвдөгний г.м.) төв.", "Нурууны сувагт байрлах, рефлексийн төв болсон эрхтнийг ол", [3.7, 0.4, 0.6]], // нурууны ард нуугдахгүйн тулд хажуу тийш задарна
    ["heart", "heart", "Зүрх", "circ", "#b3261e", 300, "250–350 г", "атгасан гарын чинээ (≈12×9 см), 4 тасалгаатай", "Цусыг шахна: тайван үед ≈5 л/мин, өдөрт ≈100 000 удаа агшина.", "Цусыг судсаар шахдаг булчинлаг эрхтнийг ол", [0.5, 0.4, 2.0]],
    ["aorta", "aorta", "Гол судас (аорт)", "circ", "#d8362c", 0, "—", "Ø ≈2.5 см — биеийн хамгийн том артери", "Хүчилтөрөгчөөр баялаг цусыг зүүн ховдлоос бүх биед түгээнэ.", "Биеийн хамгийн том артерийг ол", [0.9, 0.9, 1.2]],
    ["vena", "vena", "Хөндий вен", "circ", "#3157b7", 0, "—", "дээд ба доод хөндий вен, Ø ≈2–3 см", "Хүчилтөрөгч багатай цусыг биеэс баруун тосгуурт буцаана.", "Цусыг зүрхэнд буцааж авчирдаг том венийг ол", [-0.9, 0.9, 1.2]],
    ["lungR", "lung", "Баруун уушги", "resp", "#e58f9c", 600, "≈0.6 кг", "3 дэлбэнтэй; хоёр уушгины багтаамж ≈6 л", "Цулцангаар хийн солилцоо явагдана: O₂ цусанд орж, CO₂ гарна.", "Хийн солилцоо явагддаг эрхтнийг ол", [-1.9, 0.4, 0.8]],
    ["lungL", "lung", "Зүүн уушги", "resp", "#e58f9c", 500, "≈0.5 кг", "2 дэлбэнтэй (зүрхэнд зай тавьсан)", "Цулцангаар хийн солилцоо явагдана: O₂ цусанд орж, CO₂ гарна.", "Хийн солилцоо явагддаг эрхтнийг ол", [1.9, 0.4, 0.8]],
    ["trachea", "trachea", "Цагаан мөгөөрсөн хоолой", "resp", "#8fc3dc", 0, "—", "урт 10–12 см, Ø ≈2 см; 16–20 мөгөөрсөн цагираг", "Агаарыг хоёр гуурсаар уушгинд дамжуулна; хялгасан эс тоосыг гадагшлуулна.", "Агаарыг уушги руу дамжуулдаг хоолойг ол", [0, 1.0, 1.4]],
    ["liver", "liver", "Элэг", "dig", "#7b2d26", 1500, "≈1.5 кг (хамгийн том дотор эрхтэн)", "≈26×15×8 см", "Цөс ялгаруулна, хорт бодисыг саармагжуулна, гликоген нөөцөлнө, цусны уураг нийлэгжүүлнэ.", "Цөс ялгаруулж, хорыг саармагжуулдаг хамгийн том дотор эрхтнийг ол", [-1.7, -0.1, 1.6]],
    ["stomach", "stomach", "Ходоод", "dig", "#e2a48a", 150, "≈150 г (хоосон)", "багтаамж 1–1.5 л", "Давсны хүчил (pH 1.5–2), пепсинээр уургийг задалж, хоолыг 2–4 цаг зуурна.", "Хоолыг хүчил, пепсинээр задалдаг уут хэлбэрийн эрхтнийг ол", [1.7, -0.1, 1.6]],
    ["sint", "sint", "Нарийн гэдэс", "dig", "#eab0a0", 650, "≈0.65 кг", "урт 5–6 м, Ø 2.5–3 см", "Шим тэжээлийн 90%-ийг хөхлөг (цэлмэн)-өөр шимнэ; шимэх гадаргуу ≈30 м².", "Шим тэжээл цусанд шимэгддэг, хамгийн урт эрхтнийг ол", [0, -0.6, 2.2]],
    ["lint", "lint", "Бүдүүн гэдэс", "dig", "#c98f73", 400, "≈0.4 кг", "урт ≈1.5 м, Ø ≈6 см", "Ус, эрдэс давсыг шимж, өтгөн бүрдүүлнэ; гэдэсний бичил биетэн K, B витамин нийлэгжүүлнэ.", "Ус шимж өтгөн бүрдүүлдэг эрхтнийг ол", [0, -0.55, 1.5]], // задлахад суурь, тавцанд шигдэхгүй
    ["kidR", "kid", "Баруун бөөр", "excr", "#8e3b2f", 140, "120–150 г", "≈11×6×3 см; ≈1 сая нефрон", "Цусыг шүүж шээс үүсгэнэ, ус–давсны тэнцвэр, цусны даралтыг зохицуулна.", "Цусыг шүүж шээс үүсгэдэг шош хэлбэрийн эрхтнийг ол", [-1.6, -0.2, -1.2]],
    ["kidL", "kid", "Зүүн бөөр", "excr", "#8e3b2f", 150, "120–150 г", "≈11×6×3 см; ≈1 сая нефрон", "Цусыг шүүж шээс үүсгэнэ, ус–давсны тэнцвэр, цусны даралтыг зохицуулна.", "Цусыг шүүж шээс үүсгэдэг шош хэлбэрийн эрхтнийг ол", [1.6, -0.2, -1.2]],
    ["bladder", "bladder", "Давсаг", "excr", "#e3c35e", 50, "≈50 г (хоосон)", "багтаамж 400–600 мл", "Шээсийг түр хуримтлуулж, шээсний сүвээр гадагшлуулна.", "Шээс түр хуримтлагддаг эрхтнийг ол", [0, -0.9, 2.3]],
  ].map(([k, grp, n, sys, c, gm, mass, size, fn, clue, ex]) => ({ k, grp, n, sys, c, gm, mass, size, fn, clue, ex })); // gm — масс, г (o.g нь 3D бүлэг)
  const byK = Object.fromEntries(ORG.map((o) => [o.k, o]));

  /* ---- суурь, их биеийн хальс, толгой ---- */
  X.tag(X.add(X.rbox(3.4, 0.25, 2.4, 0.08, "#1f2937", { r: 0.4 }), 0, 0, TZ), "Анатомийн загварын суурь");
  X.add(X.cyl(0.14, 0.14, 0.7, "#9ca3af", { m: 0.8, r: 0.3 }), 0, 0.22, TZ - 0.45);
  const prof = [[0.05, 0], [1.25, 0.03], [1.5, 0.5], [1.48, 1.2], [1.36, 2.0], [1.5, 3.0], [1.74, 4.2], [1.84, 4.85], [1.5, 5.22], [0.62, 5.42], [0.5, 5.95]].map(([r, y]) => new T.Vector2(r, y));
  const shellGeo = new T.LatheGeometry(prof, 44, Math.PI / 2, Math.PI);
  const shell = new T.Mesh(shellGeo, X.mat("#e3b08f", { r: 0.75, side: 2 })); shell.scale.z = 0.66; TG.add(shell); X.tag(shell, "Их биеийн загвар (1:1 хэмжээтэй)");
  const lining = new T.Mesh(shellGeo, X.mat("#a85a55", { r: 0.8, side: 2 })); lining.scale.set(0.975, 0.995, 0.63); TG.add(lining);
  [-1, 1].forEach((s) => TG.add(ell(X, 0.42, 0.5, 0.45, "#e3b08f", s * 1.72, 4.72, -0.25, { r: 0.75 })));
  const face = new T.Mesh(new T.SphereGeometry(1, 30, 22, 0, Math.PI * 2, 0.9, Math.PI - 0.9), X.mat("#e3b08f", { r: 0.75, side: 2 })); face.scale.set(0.82, 1.05, 0.92); face.position.y = 7.0; TG.add(face); X.tag(face, "Толгой (гавлын тагийг авсан)");
  TG.add(ell(X, 0.09, 0.09, 0.05, "#1f2937", -0.3, 7.15, 0.8), ell(X, 0.09, 0.09, 0.05, "#1f2937", 0.3, 7.15, 0.8), ell(X, 0.1, 0.17, 0.14, "#d9a282", 0, 6.88, 0.9, { r: 0.75 }));
  { const m = X.box(0.34, 0.03, 0.03, "#9a4b45"); m.position.set(0, 6.5, 0.82); TG.add(m); }
  for (let i = 0; i < 18; i++) { const v = X.cyl(0.19, 0.19, 0.24, "#efe6d0", { r: 0.7, seg: 14 }); v.position.set(0, 0.35 + i * 0.3, -0.74 - 0.14 * Math.sin((i / 17) * Math.PI)); TG.add(v); X.tag(v, "Нурууны нугалам (33–34 ш)"); }
  // хавирганы тор
  const ribG = new T.Group(); TG.add(ribG);
  for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
    const y = 4.82 - i * 0.3, a = 1.2 + 0.07 * i, b = 0.82, pts = [];
    for (let j = 0; j <= 10; j++) { const t = -Math.PI / 2 + 0.1 + (Math.PI - 0.32) * j / 10; pts.push([s * a * Math.cos(t), y - 0.42 * (Math.sin(t) + 1) / 2, b * Math.sin(t) - 0.02]); }
    ribG.add(X.tube(pts, 0.055, "#efe6d0", { seg: 30, r: 0.7 }));
  }
  { const st = X.rbox(0.3, 1.7, 0.1, 0.04, "#efe6d0", { r: 0.7 }); st.position.set(0, 2.95, 0.8); ribG.add(st); }
  const setRibs = (on) => setVis(ribG, on); // нуусан хавирга ард нь байгаа эрхтний товшилтыг булаахгүй
  X.tag(ribG, "Хавирганы тор (12 хос хавирга, өвчүү) — дарж нуух / харуулах", () => { X.setParam("ribs", !X.p.ribs); setRibs(X.p.ribs); });

  /* ---- эрхтнүүд ---- */
  const brainTex = (() => { const [cv, c] = cv2d(256, 256); c.fillStyle = "#e9a5a0"; c.fillRect(0, 0, 256, 256); const R = rng(7); c.strokeStyle = "#b86a6c"; c.lineWidth = 3.2; c.lineCap = "round";
    for (let i = 0; i < 70; i++) { let x = R() * 256, y = R() * 256, a = R() * 6.28; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 9; j++) { a += (R() - 0.5) * 2.4; x += Math.cos(a) * 9; y += Math.sin(a) * 9; c.lineTo(x, y); } c.stroke(); } return cvTex(X, cv, true); })();
  const builders = {
    brain: (m) => [ell(X, 0.34, 0.5, 0.7, m, -0.31, 7.56, -0.03), ell(X, 0.34, 0.5, 0.7, m, 0.31, 7.56, -0.03), ell(X, 0.42, 0.22, 0.28, m, 0, 7.1, -0.42), (() => { const s = X.cyl(0.1, 0.13, 0.5, m); s.position.set(0, 6.62, -0.3); return s; })()],
    cord: (m) => [X.tube([[0, 6.6, -0.32], [0, 5.6, -0.5], [0, 4.2, -0.62], [0, 2.4, -0.58], [0, 1.0, -0.5]], 0.075, m, { seg: 40 })],
    heart: (m) => { const g = new T.Group(); g.position.set(0.2, 3.6, 0.34); g.rotation.z = 0.5;
      const v = X.lathe([[0, 0], [0.26, 0.14], [0.43, 0.5], [0.48, 0.85], [0.4, 1.1], [0.2, 1.22], [0, 1.25]], m, { seg: 24 }); v.position.y = -0.62; v.scale.z = 0.85; g.add(v);
      g.add(ell(X, 0.22, 0.2, 0.2, m, -0.3, 0.55, 0.05), ell(X, 0.2, 0.18, 0.2, m, 0.28, 0.55, -0.05)); return [g]; },
    aorta: (m) => [X.tube([[0.06, 4.15, 0.3], [0.02, 4.62, 0.26], [0.26, 4.78, 0.05], [0.4, 4.4, -0.22], [0.26, 3.2, -0.42], [0.16, 1.5, -0.42], [0.12, 1.05, -0.38]], 0.11, m, { seg: 50 })],
    vena: (m) => [X.tube([[-0.3, 4.9, 0.15], [-0.32, 4.4, 0.2], [-0.28, 4.05, 0.26]], 0.11, m, { seg: 16 }), X.tube([[-0.3, 3.2, 0.05], [-0.26, 2.2, -0.3], [-0.2, 1.05, -0.36]], 0.11, m, { seg: 24 })],
    lungR: (m) => { const l = X.lathe([[0, 0], [0.48, 0.08], [0.62, 0.6], [0.6, 1.3], [0.46, 1.85], [0.22, 2.2], [0, 2.26]], m, { seg: 26 }); l.position.set(-0.86, 2.92, 0.02); l.scale.set(1.02, 1, 0.92); return [l]; },
    lungL: (m) => { const l = X.lathe([[0, 0], [0.44, 0.08], [0.58, 0.6], [0.58, 1.3], [0.45, 1.85], [0.22, 2.2], [0, 2.26]], m, { seg: 26 }); l.position.set(0.9, 3.0, 0.0); l.scale.set(0.95, 0.97, 0.9); return [l]; },
    trachea: (m) => [X.tube([[0, 6.0, 0.22], [0, 5.3, 0.16], [0, 4.72, 0.08]], 0.115, m, { seg: 20 }), X.tube([[0, 4.74, 0.08], [-0.3, 4.5, 0.06], [-0.6, 4.25, 0.04]], 0.075, m, { seg: 12 }), X.tube([[0, 4.74, 0.08], [0.3, 4.5, 0.06], [0.62, 4.3, 0.04]], 0.075, m, { seg: 12 })],
    liver: (m) => [ell(X, 0.95, 0.46, 0.6, m, -0.58, 2.52, 0.22), ell(X, 0.5, 0.3, 0.42, m, 0.22, 2.62, 0.32)],
    stomach: (m) => { const s = ell(X, 0.46, 0.64, 0.42, m, 0.72, 2.22, 0.2); s.rotation.z = -0.55; return [s, X.tube([[0.2, 5.3, -0.05], [0.25, 4.0, -0.25], [0.45, 2.85, 0.05], [0.6, 2.6, 0.15]], 0.07, m, { seg: 24 })]; },
    sint: (m) => { const pts = [[-0.55, 1.72, 0.3]]; for (let r = 0; r < 5; r++) { const y = 1.62 - r * 0.24, d = r % 2 ? -1 : 1; for (let j = 0; j <= 3; j++) pts.push([d * (-0.62 + j * 0.413), y - 0.07 * (j % 2), 0.34 + 0.1 * Math.sin(r * 2 + j * 1.7)]); } pts.push([-0.8, 0.72, 0.3]); return [X.tube(pts, 0.125, m, { seg: 150 })]; },
    lint: (m) => [X.tube([[-0.86, 0.5, 0.28], [-1.02, 0.85, 0.3], [-1.06, 1.55, 0.32], [-0.9, 1.98, 0.36], [0, 2.0, 0.5], [0.9, 1.98, 0.36], [1.06, 1.55, 0.3], [1.02, 0.9, 0.22], [0.6, 0.5, 0.06], [0.15, 0.4, -0.15], [0, 0.12, -0.3]], 0.2, m, { seg: 90 })],
    kidR: (m) => [ell(X, 0.28, 0.52, 0.22, m, -0.74, 2.05, -0.36), X.tube([[-0.58, 1.95, -0.36], [-0.4, 1.2, -0.3], [-0.12, 0.6, 0.2]], 0.035, m, { seg: 18 })],
    kidL: (m) => [ell(X, 0.28, 0.52, 0.22, m, 0.74, 2.15, -0.36), X.tube([[0.58, 2.05, -0.36], [0.4, 1.2, -0.3], [0.12, 0.6, 0.2]], 0.035, m, { seg: 18 })],
    bladder: (m) => [ell(X, 0.34, 0.3, 0.3, m, 0, 0.42, 0.42)],
  };
  const bx = new T.Box3(), bc = new T.Vector3();
  ORG.forEach((o, i) => {
    o.m = own(X, o.c, { r: o.k === "brain" ? 0.7 : 0.5, map: o.k === "brain" ? brainTex : null });
    o.g = new T.Group(); builders[o.k](o.m).forEach((p) => o.g.add(p)); TG.add(o.g);
    bx.setFromObject(o.g); bx.getCenter(bc); o.cx = bc.x; o.cz = bc.z; o.minY = bx.min.y; o.w = bx.max.x - bx.min.x;
    // шошгоны цэг: эрхтний дээд талын төв (o.g нь TG-ийн 0 цэгт, эд ангиуд нь үнэмлэхүй координаттай)
    o.anc = new T.Object3D(); o.anc.position.set(bc.x, bx.max.y + 0.12, bc.z); o.g.add(o.anc);
    o.removed = false; o.i = i; o.tgt = new T.Vector3(); o.col0 = X.col(o.c); o.dim = false;
    X.tag(o.g, o.n, () => pickOrgan(o));
  });
  // тавиурууд (авсан эрхтнийг тавина)
  const TRAYX = [-5.3, 5.3], SLOT = [];
  TRAYX.forEach((tx) => { const t = X.add(X.rbox(4.6, 0.1, 3.3, 0.06, "#cbd5e1", { m: 0.7, r: 0.3 }), tx, 0, 0.3); X.tag(t, "Багажны тавиур — авсан эрхтнүүд");
    for (const z of [-0.6, 1.0]) for (const x of [-1.65, -0.55, 0.55, 1.65]) SLOT.push([tx + x, 0.1, 0.3 + z]); });
  const slotOf = { liver: 0, lungR: 1, heart: 2, brain: 3, kidR: 4, vena: 5, trachea: 6, cord: 7, lint: 8, lungL: 9, sint: 10, stomach: 11, aorta: 12, kidL: 13, bladder: 14 };
  const lbl = X.label("", ORG[2].anc, { cls: "hot" }); lbl.show(false);
  const qlbl = X.label("", [0, 9.55, TZ], { cls: "big" }); qlbl.show(false);
  X.label("Баруун тал", [-2.2, 1.2, 0.6]); X.label("Зүүн тал", [2.2, 1.2, 0.6]);

  /* ---- төлөв ---- */
  let sel = null, quiz = null, hlT = 0, lastUi = "";
  const HOT = X.col("#ffcf40"), BLK = X.col("#000000");
  function styleAll() {
    const s = X.p.sys || "all";
    for (const o of ORG) {
      const dim = s !== "all" && o.sys !== s && !(quiz && quiz.on);
      if (dim !== o.dim) { o.dim = dim; o.m.transparent = dim; o.m.opacity = dim ? 0.14 : 1; o.m.depthWrite = !dim; o.m.needsUpdate = true; }
      o.m.emissive.copy(o === sel ? HOT : BLK); o.m.emissiveIntensity = o === sel ? 0.45 : 0;
    }
  }
  function showInfo() {
    const s = X.p.sys || "all", o = sel;
    const html = (quiz && quiz.on ? `<p><b>Сорил ${quiz.i + 1}/${quiz.list.length}.</b> ${quiz.cur.txt} — загвар дээрээс дарж сонгоно. Нуугдсан эрхтнийг «Задлах» гулсуураар ил гаргана.</p>` : "")
      + (o && !(quiz && quiz.on) ? `<p><b>${o.n}</b> — ${SYS[o.sys][0].toLowerCase()} тогтолцоо.<br>${o.fn}<br><b>Масс:</b> ${o.mass} · <b>Хэмжээ:</b> ${o.size}</p>` : "")
      + `<p><b>${SYS[s][0]}${s === "all" ? "" : " тогтолцоо"}.</b> ${SYS[s][1]}</p>`;
    if (html !== lastUi) { lastUi = html; X.ui(html); }
    const list = ORG.filter((q) => q.gm > 0 && (s === "all" || q.sys === s));
    X.bars(list.map((q) => [q.n.replace("Баруун ", "Б.").replace("Зүүн ", "З.").replace(" гэдэс", " г."), q.gm, q.c]));
  }
  function select(o) { sel = o; if (o) { lbl.obj = o.anc; lbl.set(o.n); } lbl.show(!!o && !(quiz && quiz.on)); styleAll(); showInfo(); if (o) X.step(0); }
  function nextQ() {
    const q = quiz; if (q.i >= q.list.length) return endQuiz();
    const o = byK[q.list[q.i]], byName = q.i % 2 === 0; q.cur = { o, txt: byName ? `«${o.n.replace("Баруун ", "").replace("Зүүн ", "").replace(/^./, (c) => c.toUpperCase())}» хаана байна?` : o.clue };
    qlbl.set(`❓ ${q.i + 1}/${q.list.length}: ${q.cur.txt}`); qlbl.show(true); showInfo();
  }
  function endQuiz() {
    const q = quiz; q.on = false; qlbl.show(false); const pct = Math.round(q.score / q.list.length * 100);
    X.result(`Сорил дууслаа: <b>${q.score}/${q.list.length}</b> зөв (${pct}%). ${pct >= 85 ? "Маш сайн — эрхтнүүдийн байрлал, үүргийг сайн мэдэж байна." : pct >= 60 ? "Сайн. Алдсан эрхтнүүдээ тогтолцоогоор нь тодруулж дахин үзээрэй." : "Тогтолцоо бүрийг сонгож эрхтнүүдийг дахин судлаад сорилоо давтаарай."}`);
    X.step(4); X.act("quiz", { n: "Сорил эхлүүлэх", on: false }); styleAll(); showInfo();
  }
  function pickOrgan(o) {
    if (quiz && quiz.on) {
      const q = quiz, ok = o.grp === q.cur.o.grp; if (ok) q.score++;
      X.row(["❓ " + q.cur.txt, o.n, `${ok ? "✓ зөв" : "✗ буруу — " + q.cur.o.n} (${q.score}/${q.i + 1})`]);
      X.note(ok ? "✓ Зөв!" : `✗ Буруу — энэ бол ${o.n}`, !ok); sel = ok ? o : q.cur.o; hlT = 1.2; styleAll(); q.i++; nextQ(); return;
    }
    select(o === sel ? null : o);
  }
  function setRemoved(o, b) { o.removed = b; if (b) X.step(2); }

  return {
    title: "Хүний эрхтэн тогтолцоо — задардаг 3D загвар",
    goal: "Их биеийн анатомийн загвар дээр дотор эрхтнүүдийн байрлал, хэмжээ, үүргийг судалж, тэдгээрийг тогтолцоонд ангилах.",
    kit: ["Их биеийн задардаг загвар (1:1, 15 эд анги)", "Багажны 2 тавиур", "Эрхтнүүдийн масс, хэмжээний лавлах"],
    theory: "<p>Бие махбод <b>эс → эд → эрхтэн → эрхтэн тогтолцоо</b> гэсэн шатлалтай. Нэг үүрэг гүйцэтгэх эрхтнүүд тогтолцоо болно.</p><p><b>Цусны эргэлт:</b> зүрх, артери, вен, хялгасан судас. <b>Амьсгал:</b> хамар, цагаан мөгөөрсөн хоолой, гуурс, уушги. <b>Хоол боловсруулах:</b> ам, улаан хоолой, ходоод, элэг, нойр булчирхай, нарийн ба бүдүүн гэдэс. <b>Ялгаруулах:</b> бөөр, шээлүүр, давсаг. <b>Мэдрэл:</b> тархи, нугас, мэдрэлүүд.</p><p>Загвар таны өөдөөс харж байгаа тул түүний <b>баруун тал таны зүүн гар талд</b> байна: элэг баруун, ходоод ба зүрхний орой зүүн талд.</p>",
    safety: "Загварын эд ангийг болгоомжтой авч, тавиур дээр тавина. Жинхэнэ эрхтэн, эдийн дээжтэй ажиллахдаа бээлий өмсөж, дараа нь гараа савандаж угаана.",
    steps: ["Эрхтэн дээр дарж нэр, үүрэг, хэмжээг унш", "«Тогтолцоо» жагсаалтаас сонгож гишүүн эрхтнүүдийг тодруул", "Сонгосон эрхтнийг «Авах / буцаах» товчоор тавиур дээр гаргаж, ард нь нуугдсан эрхтнийг (бөөр, нугас) ол", "«Бүртгэх» товчоор эрхтний мэдээллийг хүснэгтэд тэмдэглэ (5-аас доошгүй)", "«Сорил эхлүүлэх» дарж 8 асуултад хариул"],
    params: [
      { k: "sys", n: "Тогтолцоо", opts: Object.entries(SYS).map(([k, v]) => [k, v[0]]), v: "all" },
      { k: "ex", n: "Задлах", u: "%", min: 0, max: 100, step: 5, v: 0 },
      { k: "ribs", n: "Хавирганы тор", bool: true, v: true },
    ],
    actions: [{ k: "take", n: "Авах / буцаах", icon: "shuffle", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "back", n: "Бүгдийг буцаах", icon: "reset" }, { k: "quiz", n: "Сорил эхлүүлэх", icon: "check" }],
    chart: { x: "Эрхтэн", y: "Масс, г" },
    cols: ["Эрхтэн / асуулт", "Тогтолцоо / хариулт", "Масс, хэмжээ / оноо"],
    view: { pos: [0, 6.4, 16.2], target: [0, 4.4, 0] },
    reset() { quiz = null; sel = null; hlT = 0; lastUi = ""; ORG.forEach((o) => { o.removed = false; o.g.position.set(0, 0, 0); }); setRibs(X.p.ribs !== false); qlbl.show(false); lbl.show(false); X.result(null); styleAll(); showInfo(); },
    onParam(k) { if (k === "ribs") setRibs(X.p.ribs); if (k === "sys") { styleAll(); showInfo(); if (X.p.sys !== "all") X.step(1); } },
    onAction(k) {
      if (k === "take") { if (!sel) return X.note("Эхлээд эрхтэн дээр дарж сонгоно", true); setRemoved(sel, !sel.removed); }
      else if (k === "back") ORG.forEach((o) => (o.removed = false));
      else if (k === "rec") { if (!sel) return X.note("Эхлээд эрхтэн дээр дарж сонгоно", true); X.row([sel.n, SYS[sel.sys][0], `${sel.mass}; ${sel.size}`]); if (X.rows.length >= 5) X.step(3); }
      else if (k === "quiz") {
        if (quiz && quiz.on) { endQuiz(); return; }
        const pool = ["brain", "heart", "lungR", "liver", "stomach", "sint", "lint", "kidL", "bladder", "trachea", "cord", "aorta"], list = [];
        while (list.length < 8) { const j = Math.floor(Math.random() * pool.length); list.push(pool.splice(j, 1)[0]); }
        quiz = { on: true, list, i: 0, score: 0, cur: null }; sel = null; lbl.show(false); X.result(null); X.act("quiz", { n: "Сорилыг дуусгах", on: true }); styleAll(); nextQ();
      }
    },
    tick(dt, t) {
      const e = (X.p.ex || 0) / 100, k = 1 - Math.exp(-dt * 5);
      for (const o of ORG) {
        if (o.removed) { const s = SLOT[slotOf[o.k] ?? 0]; o.tgt.set(s[0] - o.cx, s[1] - TY - o.minY, s[2] - TZ - o.cz); }
        else o.tgt.set(o.ex[0] * e, o.ex[1] * e, o.ex[2] * e);
        o.g.position.lerp(o.tgt, k);
      }
      // зүрх зөөлөн лугшина, уушги амьсгална
      const hb = byK.heart.g.children[0], ph = (t * 1.15) % 1, sq = Math.exp(-((ph - 0.12) ** 2) / 0.004); hb.scale.setScalar(1 - 0.06 * sq);
      const br = 1 + 0.025 * Math.sin(t * 1.3); byK.lungR.g.children[0].scale.set(1.02 * br, 1, 0.92 * br); byK.lungL.g.children[0].scale.set(0.95 * br, 0.97, 0.9 * br);
      if (hlT > 0) { hlT -= dt; if (hlT <= 0 && quiz && quiz.on) { sel = null; styleAll(); } }
    },
    read: () => sel && !(quiz && quiz.on) ? [["Эрхтэн", sel.n], ["Тогтолцоо", SYS[sel.sys][0]], ["Масс", sel.mass], ["Байрлал", sel.removed ? "тавиур дээр" : "биед"]]
      : quiz && quiz.on ? [["Сорил", `${quiz.i + 1}/${quiz.list.length}`], ["Оноо", String(quiz.score)]] : [["Эрхтэн", "— (дарж сонго)"], ["Авсан", String(ORG.filter((o) => o.removed).length), "ш"]],
    snap: () => ({ sel: sel ? sel.k : null, rem: ORG.filter((o) => o.removed).map((o) => o.k), q: quiz ? { on: quiz.on, list: quiz.list, i: quiz.i, score: quiz.score } : null }),
    load(s) {
      if (!s) return; ORG.forEach((o) => (o.removed = (s.rem || []).includes(o.k)));
      if (s.q && s.q.on) { quiz = { on: true, list: s.q.list, i: s.q.i, score: s.q.score, cur: null }; sel = null; X.act("quiz", { n: "Сорилыг дуусгах", on: true }); nextQ(); styleAll(); }
      else { if (quiz && quiz.on) { quiz.on = false; qlbl.show(false); X.act("quiz", { n: "Сорил эхлүүлэх", on: false }); } select(s.sel ? byK[s.sel] : null); }
    },
  };
}

/* ---------------- pulse — зүрхний цохилт ба дасгал ---------------- */
function simPulse(X) {
  const T = X.T;
  const FIT = { low: ["Дасгал бага хийдэг", 8, 42, 100, 1.15], avg: ["Дунд зэрэг", 0, 30, 62, 1.0], ath: ["Тамирчин", -16, 22, 34, 0.82] };
  /* ---- 3D: шатны дасгал хийгч ---- */
  X.tag(X.add(X.rbox(4.6, 0.05, 2.6, 0.02, "#334155", { r: 0.9 }), -5.3, 0, 0.2), "Дасгалын дэвсгэр");
  const HS = 0.8, SX = 0.95, stepB = X.add(X.rbox(1.3, HS, 1.9, 0.05, "#f59e0b", { r: 0.7 }), -4.55, 0.05, 0.2); X.tag(stepB, "Шатны тавцан 30 см — 3 минутын степ-тест (YMCA), 1:4 загвар");
  const fig = new T.Group(); X.add(fig, -5.85, 0.05, 0.2); X.tag(fig, "Сорилд оролцогч (загвар)");
  const hip = new T.Group(); fig.add(hip);
  const torso = X.cyl(0.4, 0.33, 1.6, "#2563eb", { r: 0.7 }); torso.scale.z = 0.62; hip.add(torso);
  { const s = ell(X, 0.44, 0.2, 0.28, "#2563eb", 0, 1.6, 0, { r: 0.7 }); hip.add(s); const n = X.cyl(0.1, 0.1, 0.2, "#e3b08f", { r: 0.7 }); n.position.y = 1.7; hip.add(n); hip.add(ell(X, 0.3, 0.36, 0.32, "#e3b08f", 0, 2.2, 0, { r: 0.7 })); hip.add(ell(X, 0.31, 0.2, 0.33, "#3f2a1d", -0.02, 2.36, 0, { r: 0.9 }));
    const strap = X.cyl(0.4, 0.4, 0.1, "#111827"); strap.scale.z = 0.64; strap.position.y = 1.08; hip.add(strap); const sen = X.box(0.06, 0.12, 0.2, "#ef4444", { e: "#ef4444", ei: 0.6 }); sen.position.set(0.38, 1.07, 0); hip.add(sen); }
  const mkLeg = (z) => { const g = new T.Group(); g.position.set(0, 0, z); const th = X.cyl(0.15, 0.17, 1.3, "#1f2937", { r: 0.8 }); th.position.y = -1.3; g.add(th); const kn = new T.Group(); kn.position.y = -1.3; g.add(kn);
    const sh = X.cyl(0.11, 0.14, 1.25, "#1f2937", { r: 0.8 }); sh.position.y = -1.25; kn.add(sh); const ft = X.rbox(0.46, 0.13, 0.2, 0.05, "#f8fafc"); ft.position.set(0.1, -1.38, 0); kn.add(ft); hip.add(g); return { g, kn }; };
  const mkArm = (z) => { const g = new T.Group(); g.position.set(0, 1.52, z); const u = X.cyl(0.09, 0.11, 0.75, "#2563eb", { r: 0.7 }); u.position.y = -0.75; g.add(u); const el = new T.Group(); el.position.y = -0.75; g.add(el); const f = X.cyl(0.07, 0.09, 0.7, "#e3b08f", { r: 0.7 }); f.position.y = -0.7; el.add(f); hip.add(g); return { g, el }; };
  const legA = mkLeg(0.17), legB = mkLeg(-0.17), armA = mkArm(0.36), armB = mkArm(-0.36);
  const LEG = 2.6;
  function ik(leg, dx, dy) { const d = clamp(Math.hypot(dx, dy), 0.5, LEG - 0.002), al = Math.atan2(dx, -dy), a = Math.acos(d / LEG); leg.g.rotation.z = al + a; leg.kn.rotation.z = -2 * a; }
  function pose(u) { // u — алхмын мөчлөг 0..1; (hip x,y), хөл A, хөл B
    let hx = 0, hy = 2.56, ax = 0, ay = 0, bxx = 0, by = 0; const q = (u * 4) % 1, s = smooth(q), hop = 0.22 * Math.sin(Math.PI * q);
    if (u < 0.25) { ax = lerp(0, SX, s); ay = lerp(0, HS, s) + hop; hx = lerp(0, 0.3, s); }
    else if (u < 0.5) { ax = SX; ay = HS; hx = lerp(0.3, SX, s); hy = 2.56 + HS * s; bxx = lerp(0, SX, s); by = lerp(0, HS, s) + hop; }
    else if (u < 0.75) { ax = SX; ay = HS; hx = lerp(SX, 0.45, s); hy = 2.56 + HS * (1 - s); bxx = lerp(SX, 0, s); by = lerp(HS, 0, s) + hop; }
    else { ax = lerp(SX, 0, s); ay = lerp(HS, 0, s) + hop; hx = lerp(0.45, 0, s); }
    hip.position.set(hx, hy, 0); ik(legA, ax - hx, ay - hy); ik(legB, bxx - hx, by - hy);
  }
  /* ---- зүрхний загвар ---- */
  X.add(X.cyl(1.0, 1.1, 0.16, "#1f2937", { r: 0.4 }), -0.9, 0, -0.3); X.add(X.cyl(0.07, 0.07, 1.5, "#9ca3af", { m: 0.8, r: 0.3 }), -0.9, 0.16, -0.3);
  const HG = new T.Group(); X.add(HG, -0.9, 3.0, -0.3); HG.scale.setScalar(1.55); HG.rotation.z = 0.35; X.tag(HG, "Зүрхний загвар (4 тасалгаа, томруулсан ×2)");
  const mV = X.mat("#b3261e", { r: 0.45 }), mA = X.mat("#8f1f1a", { r: 0.5 }), mR = X.mat("#d8362c", { r: 0.4 }), mB = X.mat("#3157b7", { r: 0.4 });
  const vent = X.lathe([[0, 0], [0.3, 0.16], [0.52, 0.55], [0.6, 0.95], [0.52, 1.28], [0.3, 1.45], [0, 1.5]], mV, { seg: 30 }); vent.position.y = -0.95; vent.scale.z = 0.86; HG.add(vent);
  const atL = ell(X, 0.3, 0.26, 0.28, mA, 0.34, 0.55, -0.06), atR = ell(X, 0.32, 0.28, 0.3, mA, -0.36, 0.5, 0.06); HG.add(atL, atR);
  HG.add(X.tube([[0.02, 0.4, 0.1], [0.0, 0.95, 0.08], [0.2, 1.3, 0.0], [0.5, 1.18, -0.12], [0.58, 0.6, -0.25], [0.55, -0.2, -0.32]], 0.13, mR, { seg: 40 }));
  HG.add(X.tube([[0.12, 1.24, 0.03], [0.1, 1.6, 0.03]], 0.05, mR, { seg: 6 }), X.tube([[0.3, 1.3, -0.03], [0.34, 1.62, -0.03]], 0.05, mR, { seg: 6 }));
  HG.add(X.tube([[-0.12, 0.35, 0.3], [-0.05, 0.75, 0.32], [0.25, 0.92, 0.26], [0.62, 0.9, 0.12]], 0.11, mB, { seg: 24 }));
  HG.add(X.tube([[-0.42, 0.7, 0.05], [-0.45, 1.5, 0.02]], 0.11, mB, { seg: 8 }), X.tube([[-0.4, 0.3, -0.1], [-0.42, -0.5, -0.2]], 0.11, mB, { seg: 8 }));
  HG.add(X.tube([[-0.02, 0.42, 0.42], [-0.12, 0.0, 0.5], [-0.05, -0.5, 0.36], [0.02, -0.85, 0.12]], 0.03, mR, { seg: 20 }), X.tube([[0.1, 0.4, 0.4], [0.4, 0.1, 0.38], [0.44, -0.3, 0.24]], 0.025, mR, { seg: 14 }));
  /* ---- монитор ---- */
  const mon = X.monitor({ w: 4.8, h: 3.0 }); X.add(mon.g, 4.6, 0, -0.9, -0.32); X.tag(mon.g, "Зүрхний монитор (ЭКГ, цохилтын тоо)");
  const sw = X.device({ w: 1.5, h: 0.7, d: 1.0, color: "#fef3c7", screen: { w: 1.15, h: 0.36, y: 0.46, px: 240 }, label: "" }); X.add(sw.g, 1.9, 0, 1.6, -0.2); X.tag(sw.g, "Секунд хэмжигч");
  X.label("Шатны дасгал", [-5.2, 4.9, 0.2]); X.label("Зүрхний загвар", [-0.9, 5.7, -0.3]); X.label("Монитор", [4.6, 4.6, -0.9]);
  const hlbl = X.label("", [-0.9, 0.9, 1.1], { cls: "big" });

  /* ---- физиологийн загвар ---- */
  let t = 0, phase = "rest", HR = 70, a1 = 0, a2 = 0, tEx = 0, tRec = 0, peak = 0, hr60 = null, recT = null, bSim = 0, bph = 0, stepU = 0, cnt = null, lastPlot = -9, frame = 0, noiseV = 0, runs = [], curPts = [];
  const N = 360, buf = new Float32Array(N); let bi = 0, bacc = 0;
  const fit = () => FIT[X.p.fit] || FIT.avg;
  const rest = () => 70 + Math.max(0, 16 - X.p.age) * 1.2 + fit()[1];
  const hmax = () => 208 - 0.7 * X.p.age;
  const inten = () => clamp((X.p.rate / 30) * 0.72 * fit()[4], 0.15, 0.97);
  const target = () => rest() + inten() * (hmax() - rest());
  const ecg = (p) => { const G = (m, w, a) => a * Math.exp(-((p - m) ** 2) / (2 * w * w)); return G(0.1, 0.022, 0.13) + G(0.2, 0.007, -0.13) + G(0.222, 0.009, 1) + G(0.246, 0.008, -0.24) + G(0.44, 0.045, 0.3); };
  const PH = { rest: "Тайван", ex: "Дасгал", rec: "Сэргэлт", done: "Сэргэсэн" };
  function startEx() { t = 0; tEx = 0; phase = "ex"; peak = HR; hr60 = null; recT = null; lastPlot = -9; X.plotSet(1, runs.length ? runs[runs.length - 1].pts : []); curPts = []; X.plotSet(0, []); X.result(null); X.step(1); X.act("go", { n: "Дасгалыг зогсоох", on: true, icon: "stop" }); }
  function stopEx() { phase = "rec"; tRec = 0; const d = HR - rest(); a1 = d * 0.78; a2 = d * 0.22; peak = Math.max(peak, HR); X.act("go", { n: "Дасгал эхлүүлэх", on: false, icon: "play" }); X.step(2); }
  function finish() {
    phase = "done"; const f = fit(), pct = peak / hmax() * 100, zone = pct < 60 ? "хөнгөн" : pct < 70 ? "өөх шатаах" : pct < 80 ? "аэроб" : pct < 90 ? "анаэроб" : "дээд";
    runs.push({ fit: f[0], rec: recT, peak, pts: curPts }); // curPts сэргэлтийн сүүл хүртэл үргэлжлэн бичигдэнэ
    X.row([Math.round(t), "Сэргэх хугацаа", "—", "—", `${Math.round(recT)} с`]);
    const prev = runs.length > 1 ? runs[runs.length - 2] : null;
    X.result(`Оргил ЗЦ <b>${Math.round(peak)}</b> цохилт/мин = ЗЦ<sub>max</sub>-ын ${pct.toFixed(0)}% (${zone} бүс). Дасгалын дараах 1 минутад ${hr60 != null ? Math.round(peak - hr60) : "—"} цохилтоор буурсан. Тайван түвшинд <b>${Math.round(recT)} с</b>-д сэргэв (${f[0].toLowerCase()}).` + (prev ? ` Өмнөх туршилт (${prev.fit.toLowerCase()}): оргил ${Math.round(prev.peak)}, сэргэлт ${Math.round(prev.rec)} с — <b>бэлтгэл сайтай хүний зүрх хурдан сэргэдэг</b>.` : " Одоо «Бие бялдрын бэлтгэл»-ийг өөрчилж давтан, сэргэх хугацааг харьцуул."));
    X.step(4); if (runs.length > 1) X.step(5);
  }
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H; c.fillStyle = "#06120e"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "rgba(60,160,110,.22)"; c.lineWidth = 1; c.beginPath(); for (let x = 0; x <= W * 0.7; x += 40) { c.moveTo(x, 60); c.lineTo(x, H * 0.62); } for (let y = 60; y <= H * 0.62; y += 40) { c.moveTo(0, y); c.lineTo(W * 0.7, y); } c.stroke();
    c.strokeStyle = "#4dff9a"; c.lineWidth = 3.4; c.lineJoin = "round"; c.beginPath(); const gw = W * 0.7, y0 = H * 0.47, amp = H * 0.3;
    for (let i = 0; i < N; i++) { if (Math.abs(i - bi) < 6 && i >= bi) { c.stroke(); c.beginPath(); continue; } const x = i / N * gw, y = y0 - buf[i] * amp; if (i === 0 || i === bi + 6) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke();
    c.fillStyle = "#4dff9a"; c.font = FONT(30); c.textAlign = "left"; c.textBaseline = "middle"; c.fillText("ЭКГ  II  25 мм/с", 18, 32);
    c.textAlign = "center"; c.fillStyle = "#9ad7b6"; c.font = FONT(30); c.fillText("ЗЦ, цохилт/мин", W * 0.85, 46);
    c.fillStyle = (bph % 1) < 0.3 ? "#ff5d6c" : "#7a2a33"; c.font = FONT(44); c.fillText("♥", W * 0.75, 150);
    c.fillStyle = "#4dff9a"; c.font = FONT(150, 800); c.fillText(String(Math.round(HR + noiseV)), W * 0.87, 170);
    c.font = FONT(28); c.fillStyle = "#9ad7b6"; c.fillText(`max ${Math.round(hmax())} · зорилтот ${Math.round(target())}`, W * 0.85, 290);
    // доод мөр: үе шат, хугацаа, тоолол
    c.fillStyle = "#0b2a1f"; c.fillRect(0, H * 0.68, W, H * 0.32); c.textAlign = "left"; c.font = FONT(40, 800);
    c.fillStyle = phase === "ex" ? "#ffb84d" : phase === "rec" ? "#6cc5ff" : "#4dff9a"; c.fillText(PH[phase].toUpperCase(), 24, H * 0.76);
    c.fillStyle = "#e2f7ec"; c.font = FONT(36); const mm = Math.floor(t / 60), ss = Math.floor(t % 60);
    c.fillText(`Хугацаа ${mm}:${String(ss).padStart(2, "0")}` + (phase === "ex" ? `  /  ${X.p.dur}:00` : phase === "rec" ? `   сэргэлт ${Math.round(tRec)} с` : ""), 24, H * 0.86);
    c.fillText(cnt ? `15 с тоолол: ${Math.floor(bSim - cnt.b0)} цохилт  (${Math.max(0, 15 - (cnt.el)).toFixed(0)} с үлдсэн)` : cnt === null && lastCnt ? `Сүүлийн тоолол: ${lastCnt[0]} × 4 = ${lastCnt[0] * 4} цохилт/мин` : "«15 с тоолох» дарж судасны цохилтыг тоол", 24, H * 0.95);
    if (phase !== "rest") { const pr = phase === "ex" ? clamp(tEx / (X.p.dur * 60), 0, 1) : 1; c.fillStyle = "#14532d"; c.fillRect(W * 0.62, H * 0.73, W * 0.34, 16); c.fillStyle = "#ffb84d"; c.fillRect(W * 0.62, H * 0.73, W * 0.34 * pr, 16); }
    mon.refresh();
  }
  let lastCnt = null;

  return {
    title: "Зүрхний цохилт ба биеийн хүчний ачаалал (степ-тест)",
    goal: "Тайван үе, шатны дасгалын үе, сэргэлтийн үеийн зүрхний цохилтын тоог хэмжиж, ачааллын эрчим ба бие бялдрын бэлтгэлээс хэрхэн хамаарахыг тогтоох.",
    kit: ["Шатны тавцан (30 см)", "Метроном (алхмын хэмнэл)", "Цээжний мэдрэгчтэй зүрхний монитор", "Секунд хэмжигч", "Зүрхний загвар"],
    theory: "<p><b>Зүрхний цохилтын тоо (ЗЦ)</b> — минутад зүрх агших тоо. Судасны лугшилтыг 15 секунд тоолж 4-өөр үржүүлнэ: <b>ЗЦ = N<sub>15</sub> × 4</b>.</p><p>Дээд хязгаар: <b>ЗЦ<sub>max</sub> ≈ 208 − 0.7·нас</b> (Танака). Ачааллын үед булчинд O₂ их хэрэгтэй тул ЗЦ зорилтот түвшин рүү экспоненциалаар өснө: ЗЦ(t) = ЗЦ<sub>з</sub> − (ЗЦ<sub>з</sub> − ЗЦ<sub>0</sub>)·e<sup>−t/τ</sup>.</p><p>Дасгал зогсоход ЗЦ мөн экспоненциалаар буурна. <b>Сэргэх хугацаа</b> богино, эхний 1 минутад ЗЦ их буурах тусам зүрх судасны бэлтгэл сайн (1 минутад 12-оос бага буурвал муу үзүүлэлт). Тамирчны зүрхний агшилтын эзлэхүүн их тул тайван үеийн ЗЦ бага (50–60).</p><p>Минутын эзлэхүүн = ЗЦ × агшилтын эзлэхүүн (тайван үед ≈ 70 × 70 мл ≈ 5 л/мин).</p>",
    safety: "Дасгалын өмнө бие халаана. Толгой эргэх, цээжээр өвдөх, амьсгаа давчдах үед дасгалыг шууд зогсооно. Зүрх судасны өвчтэй сурагч багшийн зөвшөөрлөөр л оролцоно.",
    steps: ["Тайван үед «15 с тоолох» дарж судасны цохилтыг тоолж, ЗЦ-г тооцоол", "Алхмын хэмнэл, хугацааг сонгоод «Дасгал эхлүүлэх» дар", "Дасгал дуусмагц сэргэлтийн үеийг ажигла (график)", "Сэргэлтийн үед 15 с-ийн тооллогыг 2–3 удаа давт", "ЗЦ тайван түвшинд (+10%) буцах хугацааг тэмдэглэ", "Бэлтгэлийн түвшин эсвэл эрчмийг өөрчилж давтан харьцуул"],
    params: [
      { k: "age", n: "Нас", u: "нас", min: 12, max: 60, step: 1, v: 15 },
      { k: "fit", n: "Бие бялдрын бэлтгэл", opts: Object.entries(FIT).map(([k, v]) => [k, v[0]]), v: "avg" },
      { k: "rate", n: "Алхмын хэмнэл (эрчим)", u: "мөчлөг/мин", min: 12, max: 40, step: 2, v: 30 },
      { k: "dur", n: "Дасгалын хугацаа", u: "мин", min: 1, max: 5, step: 1, v: 3 },
      { k: "spd", n: "Цагийн хурдасгуур", opts: [["1", "×1 (бодит)"], ["5", "×5"], ["15", "×15"], ["40", "×40"]], v: "15" },
    ],
    actions: [{ k: "go", n: "Дасгал эхлүүлэх", icon: "play", pri: true }, { k: "cnt", n: "15 с тоолох", icon: "timer" }, { k: "rec", n: "Бүртгэх", icon: "rec" }],
    chart: { x: "t, с", y: "ЗЦ, цохилт/мин", type: "line", series: [{ n: "Одоогийн", c: "#e11d48" }, { n: "Өмнөх", c: "#94a3b8" }], yr: [40, 200] },
    cols: ["t, с", "Үе шат", "15 с-д", "×4, ц/мин", "Монитор"],
    view: { pos: [0.4, 6.4, 16.5], target: [-0.3, 2.6, 0] },
    reset() { t = 0; phase = "rest"; HR = rest(); a1 = a2 = 0; tEx = tRec = 0; peak = HR; hr60 = recT = null; bSim = 0; cnt = null; lastCnt = null; lastPlot = -9; runs = []; curPts = []; buf.fill(0); bi = 0; pose(0); X.plotClear(); X.result(null); X.chartCfg({ lines: [{ y: Math.round(rest()), n: "тайван", c: "#16a34a" }] }); X.act("go", { n: "Дасгал эхлүүлэх", on: false, icon: "play" }); drawMon(); },
    onParam(k) { if (k === "age" || k === "fit") { if (phase === "rest") HR = rest(); X.chartCfg({ lines: [{ y: Math.round(rest()), n: "тайван", c: "#16a34a" }] }); } },
    onAction(k) {
      if (k === "go") { if (phase === "ex") stopEx(); else startEx(); }
      else if (k === "cnt") { if (cnt) return; cnt = { b0: Math.floor(bSim) + (bSim % 1 > 0.5 ? 0.5 : 0), t0: t, el: 0, ph: phase }; X.note("Тоолж байна… 15 секунд"); }
      else if (k === "rec") { X.row([Math.round(t), PH[phase], "—", "—", Math.round(HR + noiseV)]); }
    },
    tick(dt, rt) {
      const sp = +X.p.spd || 1, ds = dt * sp, f = fit(), r0 = rest();
      if (phase === "ex") {
        // зорилтот түвшин + зүрх судасны «шилжилт» (≈1.2 ц/мин минут тутам), гэхдээ насны ЗЦmax-аас хэтрэхгүй
        tEx += ds; t += ds; HR += (Math.min(hmax(), target() + 1.2 * tEx / 60) - HR) * (1 - Math.exp(-ds / f[2])); peak = Math.max(peak, HR);
        if (tEx >= X.p.dur * 60) stopEx();
      } else if (phase === "rec" || phase === "done") {
        tRec += ds; t += ds; const k1 = Math.exp(-ds / f[3]), k2 = Math.exp(-ds / (f[3] * 4.5)); a1 *= k1; a2 *= k2; HR = r0 + a1 + a2;
        if (hr60 == null && tRec >= 60) hr60 = HR;
        if (phase === "rec" && HR <= r0 * 1.1) { recT = tRec; finish(); }
      } else { HR += (r0 - HR) * (1 - Math.exp(-dt * 2)); if (cnt) t += ds; }
      noiseV += (X.noise(1.6) - noiseV) * Math.min(1, dt * 1.5);
      bSim += ds * (HR + noiseV) / 60; bph += dt * HR / 60;
      if (cnt) { cnt.el += ds; if (cnt.el >= 15) { const n = Math.floor(bSim - cnt.b0); lastCnt = [n]; X.row([Math.round(t), PH[cnt.ph === phase ? phase : cnt.ph], n, n * 4, Math.round(HR + noiseV)]); X.step(cnt.ph === "rest" ? 0 : 3); cnt = null; } }
      if (phase !== "rest" && t - lastPlot >= 2) { lastPlot = t; const pt = [Math.round(t), +(HR + noiseV).toFixed(1)]; curPts.push(pt); X.plot(0, pt[0], pt[1]); }
      if (phase === "done" && runs.length && tRec > (recT || 0) + 40) { /* муруйг хадгалаад зогсоно */ phase = "rest"; }
      // ЭКГ буфер (бодит хугацаагаар)
      bacc += dt * 90; while (bacc >= 1) { bacc -= 1; const p = (bph - bacc / 90 * HR / 60) % 1; buf[bi] = ecg((p + 1) % 1) + (Math.random() - 0.5) * 0.03; bi = (bi + 1) % N; }
      // зүрхний загвар
      const p = bph % 1, sy = smooth((p - 0.2) / 0.07) * (1 - smooth((p - 0.3) / 0.25)), at = Math.exp(-((p - 0.1) ** 2) / 0.003);
      vent.scale.set(1 - 0.1 * sy, 1 - 0.05 * sy, 0.86 * (1 - 0.1 * sy)); atL.scale.set(0.3 * (1 - 0.12 * at), 0.26 * (1 - 0.12 * at), 0.28); atR.scale.set(0.32 * (1 - 0.12 * at), 0.28 * (1 - 0.12 * at), 0.3);
      // алхалт
      if (phase === "ex") { stepU = (stepU + dt * X.p.rate / 60) % 1; pose(stepU); const sw2 = Math.sin(stepU * Math.PI * 4) * 0.5; armA.g.rotation.z = sw2; armB.g.rotation.z = -sw2; armA.el.rotation.z = 0.7; armB.el.rotation.z = 0.7; }
      else { stepU = 0; pose(0); const b = Math.sin(rt * (phase === "rec" ? 3.2 : 1.4)) * (phase === "rec" ? 0.03 : 0.012); hip.position.y += b; armA.g.rotation.z = armB.g.rotation.z = 0; armA.el.rotation.z = armB.el.rotation.z = 0.08; }
      setIf(hlbl, `♥ ${Math.round(HR + noiseV)} цохилт/мин`);
      if (++frame % 2 === 0) { drawMon(); setIf(sw.scr, `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`); }
    },
    read: () => [["ЗЦ", String(Math.round(HR + noiseV)), "ц/мин"], ["Үе шат", PH[phase]], ["ЗЦ max-ын", (HR / hmax() * 100).toFixed(0), "%"], ["Оргил", Math.round(peak), "ц/мин"], ["Сэргэлт", recT != null ? String(Math.round(recT)) : phase === "rec" ? Math.round(tRec) + "…" : "—", "с"]],
    busy: () => phase === "ex" || phase === "rec" || !!cnt,
    snap: () => ({ t, phase, HR, a1, a2, tEx, tRec, peak, hr60, recT }),
    load(s) { if (!s) return; ({ t, phase, HR, a1, a2, tEx, tRec, peak, hr60, recT } = Object.assign({ t: 0, phase: "rest", HR: rest(), a1: 0, a2: 0, tEx: 0, tRec: 0, peak: 0, hr60: null, recT: null }, s)); X.act("go", phase === "ex" ? { n: "Дасгалыг зогсоох", on: true, icon: "stop" } : { n: "Дасгал эхлүүлэх", on: false, icon: "play" }); },
  };
}

/* ---------------- lung — уушгины багтаамж (спирометр) ---------------- */
function simLung(X) {
  const T = X.T, SPX = 0.6, SPZ = -0.5;
  /* ---- уушгины загвар (шилэн хонхон дотор) ---- */
  const LX = -5.2, LZ = -0.2;
  X.add(X.cyl(1.75, 1.85, 0.2, "#1f2937", { r: 0.4 }), LX, 0, LZ);
  [0, 1, 2].forEach((i) => { const a = i * 2.094 + 0.5; X.add(X.cyl(0.07, 0.07, 1.0, "#9ca3af", { m: 0.8, r: 0.3 }), LX + Math.cos(a) * 1.5, 0.2, LZ + Math.sin(a) * 1.5); });
  const jar = X.add(X.lathe([[1.6, 0], [1.6, 2.9], [1.3, 3.5], [0.5, 3.9], [0.32, 4.0], [0.32, 4.4]], X.glass(), { seg: 40 }), LX, 1.2, LZ); jar.renderOrder = 2; X.tag(jar, "Цээжний хөндийн загвар (шилэн хонх)");
  X.add(X.cyl(1.66, 1.66, 0.08, "#475569", { m: 0.5 }), LX, 1.14, LZ);
  const mLung = own(X, "#e58f9c", { r: 0.5 }), lungs = [-1, 1].map((s) => { const l = X.lathe([[0, 0], [0.48, 0.08], [0.62, 0.6], [0.6, 1.3], [0.46, 1.85], [0.22, 2.2], [0, 2.26]], mLung, { seg: 26 }); l.geometry.translate(0, -2.26, 0); X.add(l, LX + s * 0.68, 4.45, LZ); return l; });
  X.add(X.tube([[LX, 5.9, LZ], [LX, 4.9, LZ], [LX, 4.5, LZ]], 0.13, "#c9dfe9", { seg: 12 })); [-1, 1].forEach((s) => X.add(X.tube([[LX, 4.55, LZ], [LX + s * 0.35, 4.35, LZ], [LX + s * 0.62, 4.2, LZ]], 0.08, "#c9dfe9", { seg: 10 })));
  const dia = new T.Mesh(new T.SphereGeometry(1.58, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), X.mat("#b45309", { r: 0.6, side: 2 })); X.add(dia, LX, 1.2, LZ); X.tag(dia, "Өрц (резинэн хальс) — доошлоход уушги тэлнэ");
  X.tag(lungs[0], "Уушги"); X.tag(lungs[1], "Уушги");
  /* ---- усан хонхот спирометр ---- */
  X.add(X.rbox(3.9, 0.16, 3.0, 0.06, "#2b3340", { r: 0.4 }), SPX + 0.2, 0, SPZ);
  const tank = X.add(X.cyl(1.3, 1.3, 3.4, X.glass(), { seg: 44, open: true }), SPX, 0.16, SPZ); tank.renderOrder = 2; X.tag(tank, "Спирометрийн усан сав");
  X.add(X.cyl(1.3, 1.3, 0.06, "#64748b", { m: 0.5 }), SPX, 0.16, SPZ); { const rim = X.add(new T.Mesh(new T.TorusGeometry(1.3, 0.035, 8, 48), X.mat("#475569", { m: 0.6 })), SPX, 3.56, SPZ); rim.rotation.x = Math.PI / 2; }
  const water = X.add(X.cyl(1.26, 1.26, 2.9, X.mat("#7cc4f0", { op: 0.42, r: 0.1 }), { seg: 44 }), SPX, 0.2, SPZ); water.renderOrder = 1;
  X.add(X.cyl(0.11, 0.11, 3.25, "#e2e8f0", { r: 0.3 }), SPX, 0.2, SPZ);
  const bell = new T.Group(); X.g.add(bell); bell.position.set(SPX, 0, SPZ);
  { const b = X.cyl(1.02, 1.02, 3.0, X.mat("#8fa7bf", { r: 0.35, m: 0.55, side: 2 }), { seg: 44, open: true }); bell.add(b); const top = X.cyl(1.04, 1.04, 0.06, "#6f879f", { r: 0.35, m: 0.55 }); top.position.y = 3.0; bell.add(top); const hook = X.cyl(0.05, 0.05, 0.16, "#475569", { m: 0.7 }); hook.position.y = 3.05; bell.add(hook);
    const sc = cvPlane(X, 0.5, 2.6, 96, 500, { lit: true }); sc.ctx.fillStyle = "#fffdf5"; sc.ctx.fillRect(0, 0, 96, 500); sc.ctx.fillStyle = "#111827"; sc.ctx.font = FONT(26); sc.ctx.textAlign = "right"; sc.ctx.textBaseline = "middle";
    for (let i = 0; i <= 16; i++) { const y = 490 - i * 30; sc.ctx.fillRect(0, y - 1.5, i % 2 ? 22 : 40, 3); if (i % 2 === 0) sc.ctx.fillText(String(i / 2), 92, y); } sc.refresh(); sc.mesh.position.set(0, 1.55, 1.03); bell.add(sc.mesh); }
  X.tag(bell, "Хөвөгч хонх — доторх агаарын эзлэхүүнээр өндөр нь өөрчлөгдөнө (1 л ≈ 3.06 см)");
  [-1.5, 1.5].forEach((x) => X.add(X.cyl(0.07, 0.07, 7.9, "#c7ccd4", { m: 0.85, r: 0.25 }), SPX + x, 0.16, SPZ));
  X.add(X.rbox(4.0, 0.16, 0.2, 0.04, "#475569", { m: 0.5 }), SPX + 0.25, 8.0, SPZ);
  // хоёр дамар: хонхны тэнхлэгийн дээр ба савны гадна — эсрэг жин савнаас гадна, кимографын хүрдний хажууд унжиж, үзэг нь хүрдэнд хүрнэ
  const PUY = 7.6, PR = 0.32, P2X = 2.58, CWX = P2X + PR, CWH = 0.6, CWR = 0.13, PENY = 0.3, CWK = 9.0; // эсрэг жин: cwy = CWK − хонхны орой (утасны урт тогтмол)
  const mkPul = (x) => { const p = X.add(X.cyl(PR, PR, 0.1, "#94a3b8", { m: 0.8, r: 0.3 }), x, PUY, SPZ - 0.05); p.geometry.rotateX(Math.PI / 2); X.add(X.box(0.06, 0.4, 0.06, "#475569"), x, PUY, SPZ - 0.08); return p; };
  const pul = mkPul(SPX + PR), pul2 = mkPul(P2X);
  const cordM = X.mat("#111827", { r: 0.8 }), cordA = X.add(X.cyl(0.015, 0.015, 1, cordM, { seg: 6 }), SPX, 0, SPZ), cordB = X.add(X.cyl(0.015, 0.015, 1, cordM, { seg: 6 }), CWX, 0, SPZ);
  { const ct = X.add(X.cyl(0.015, 0.015, P2X - SPX - PR, cordM, { seg: 6 }), SPX + PR, PUY + PR, SPZ); ct.rotation.z = -Math.PI / 2; } // дамруудын дээгүүрх утас
  const cw = new T.Group(); X.g.add(cw); cw.position.set(CWX, 5, SPZ); cw.add(X.cyl(CWR, CWR, CWH, "#b45309", { m: 0.6, r: 0.35 }));
  { const eye = X.cyl(0.035, 0.035, 0.06, "#334155", { m: 0.6 }); eye.position.y = CWH; cw.add(eye); const hold = X.box(0.06, 0.08, 0.09, "#334155"); hold.position.set(CWR, PENY - 0.04, 0); cw.add(hold);
    const pen = X.cyl(0, 0.028, 0.1, "#dc2626"); pen.rotation.z = -Math.PI / 2; pen.position.set(CWR - 0.03, PENY, 0); cw.add(pen); } // үзгийн үзүүр x = CWX + 0.2 = хүрдний гадарга
  X.tag(cw, "Эсрэг жин ба бичигч үзэг — амьсгал авахад хонх доошилж, үзэг дээшилнэ");
  // кимограф (бичлэгийн хүрд) — эсрэг жингийн үзэг хүрдний зүүн (−x) талд хүрнэ
  const DX = SPX + 3.3, DZ = SPZ, DR = 0.8, DH = 3.6, DY0 = 2.6;
  X.add(X.rbox(1.4, 0.66, 1.4, 0.08, "#e2e8f0", { r: 0.5 }), DX, 0, DZ); X.add(X.cyl(0.06, 0.06, DY0 - 0.6, "#94a3b8", { m: 0.8 }), DX, 0.66, DZ);
  const [kcv, kc] = cv2d(1024, 512), ktex = cvTex(X, kcv); ktex.wrapS = T.RepeatWrapping;
  const drum = X.add(X.cyl(DR, DR, DH, new T.MeshStandardMaterial({ map: ktex, roughness: 0.7 }), { seg: 48 }), DX, DY0, DZ); X.tag(drum, "Кимограф — эргэдэг хүрдэн дээр спирограмм бичигдэнэ");
  X.add(X.cyl(DR + 0.04, DR + 0.04, 0.06, "#475569", { m: 0.5 }), DX, DY0 - 0.06, DZ); X.add(X.cyl(DR + 0.04, DR + 0.04, 0.06, "#475569", { m: 0.5 }), DX, DY0 + DH, DZ);
  // амны хоолой
  X.add(X.tube([[SPX, 0.5, SPZ + 1.3], [SPX - 0.6, 0.35, SPZ + 1.9], [SPX - 1.6, 0.3, SPZ + 2.1], [SPX - 2.4, 0.9, SPZ + 1.9], [SPX - 2.6, 1.75, SPZ + 1.8]], 0.1, "#94a3b8", { seg: 40, r: 0.6 }));
  X.add(X.cyl(0.1, 0.1, 0.9, "#94a3b8", { r: 0.6 }), SPX, 0.2, SPZ + 0.86).rotation.x = Math.PI / 2;
  const mp = X.add(X.cyl(0.16, 0.1, 0.4, "#f8fafc", { r: 0.4 }), SPX - 2.6, 1.75, SPZ + 1.8); X.tag(mp, "Амны хошуу (нэг удаагийн), хамрын хавчаар");
  X.add(X.cyl(0.05, 0.05, 1.75, "#c7ccd4", { m: 0.85 }), SPX - 2.6, 0, SPZ + 1.8); X.add(X.cyl(0.4, 0.45, 0.08, "#2b3340"), SPX - 2.6, 0, SPZ + 1.8);
  // тоон дэлгэц
  const dev = X.device({ w: 2.3, h: 1.3, d: 1.4, color: "#eef2f7", label: "Спирометр", screen: { w: 1.8, h: 0.62, y: 0.92, px: 300 }, labelY: 0.22 }); X.add(dev.g, 3.0, 0, 2.1, -0.15); X.tag(dev.g, "Тоон заалт: эзлэхүүн, урсгал");
  /* ---- бөмбөлөг ---- */
  const cBal0 = X.col("#b91c1c"), cBal1 = X.col("#f87171");
  const BX = 6.1, BZ = 1.3, mBal = own(X, "#ef4444", { r: 0.25 }), bal = X.add(X.sphere(1, mBal, { seg: 32 }), BX, 0.3, BZ); X.tag(bal, "Агаарын бөмбөлөг — диаметрээр эзлэхүүнийг тооцно: V = πd³/6");
  const knot = X.add(X.cyl(0.02, 0.07, 0.12, mBal), BX, 0, BZ);
  const rul = cvPlane(X, 3.2, 0.42, 640, 84, { lit: true, side: 2 }); { const c = rul.ctx; c.fillStyle = "#fde68a"; c.fillRect(0, 0, 640, 84); c.fillStyle = "#111827"; c.font = FONT(24); c.textAlign = "center"; for (let i = 0; i <= 30; i++) { const x = 20 + i * 20; c.fillRect(x - 1, 0, 2, i % 5 ? 20 : 34); if (i % 5 === 0) c.fillText(String(i), x, 60); } rul.refresh(); }
  rul.mesh.position.set(BX + 0.25, 0.25, BZ - 1.25); rul.mesh.rotation.x = -0.25; X.g.add(rul.mesh); X.add(X.box(3.2, 0.04, 0.3, "#a16207"), BX + 0.25, 0, BZ - 1.2); X.tag(rul.mesh, "Шугам (см)");
  X.label("Уушгины загвар", [LX, 6.1, LZ]); X.label("Усан спирометр", [SPX, 8.5, SPZ]); X.label("Кимограф", [DX, DY0 + DH + 0.5, DZ]);
  const blbl = X.label("Бөмбөлөг", bal), vlbl = X.label("", [SPX - 0.2, 4.6, SPZ + 1.3], { cls: "big" });

  /* ---- загвар ---- */
  let seed = newSeed(), v = 0, t = 0, seg = null, q = [], vBal = 0, meas = {}, lastPlot = -1, flow = 0, kx = -1, ky = 0, fStart = null, frame = 0, plotted = 0;
  const pred = () => { const m = X.p.sex === "m"; return (m ? 27.63 - 0.112 * X.p.age : 21.78 - 0.101 * X.p.age) * X.p.ht / 1000; };
  // τ — хүчлэн гаргалтын хугацааны тогтмол: эрүүл 0.44 с (FEV₁/VC ≈ 90%), тамхичин 1.15 с (≈ 58% — 70%-ийн босгоос тодорхой доогуур)
  const V = () => { const R = rng(seed), ind = 0.94 + R() * 0.12, vc = pred() * ind * (X.p.sport ? 1.12 : 1) * (X.p.smoke ? 0.9 : 1), tv = clamp(0.1 * vc * (0.9 + R() * 0.25), 0.3, 0.75), erv = 0.25 * vc * (0.92 + R() * 0.16); return { vc, tv, erv, irv: vc - tv - erv, rv: 0.3 * vc, tau: X.p.smoke ? 1.15 : 0.44 }; };
  const idle = () => !seg && !q.length;
  function clearDrum() { kc.fillStyle = "#fffdf2"; kc.fillRect(0, 0, 1024, 512); kc.strokeStyle = "rgba(220,60,60,.25)"; kc.lineWidth = 1; kc.beginPath(); for (let x = 0; x <= 1024; x += 32) { kc.moveTo(x, 0); kc.lineTo(x, 512); } for (let y = 0; y <= 512; y += 32) { kc.moveTo(0, y); kc.lineTo(1024, y); } kc.stroke(); ktex.needsUpdate = true; kx = -1; }
  const bellRise = () => { const P = V(); return 0.42 + (P.vc * 0.72 - (X.p.meth === "bal" ? 0 : v)) / 3.27; }; // хонхны доторх агаар = V0 − v
  function program(kind) {
    const P = V();
    if (kind === "norm") { q = []; for (let i = 0; i < 4; i++) q.push({ to: P.tv * (0.94 + Math.random() * 0.12), d: 1.7, k: "in" }, { to: 0, d: 2.1, k: "out" }); q.push({ end: "tv" }); }
    else if (kind === "deep") q = [{ to: P.tv + P.irv, d: 2.4, k: "in" }, { hold: 0.6 }, { end: "deep" }];
    else if (kind === "force") q = [{ to: -P.erv, d: Math.max(3.2, P.tau * 6), k: "force" }, { hold: 0.9 }, { end: "force" }, { to: 0, d: 1.6, k: "in" }];
  }
  function finishSeg(code) {
    const P = V(), bm = X.p.meth === "bal", mname = bm ? "Бөмбөлөг" : "Спирометр", pv = pred();
    if (code === "tv") { const val = Math.max(0.05, P.tv + X.noise(0.02)); meas.tv = val; X.row(["Амьсгалын эзлэхүүн (TV)", mname, +val.toFixed(2), 0.5, "—"]); X.step(1); }
    if (code === "deep") { meas.top = v; X.step(2); X.note("Одоо «Хүчлэн гаргах» дар"); }
    if (code === "force") {
      const dv = fStart.v0 - v, full = fStart.v0 > P.tv + P.irv * 0.9;
      if (bm) { const d = Math.cbrt(6 * vBal / Math.PI) * 10 + X.noise(0.25), vb = Math.PI * (d / 10) ** 3 / 6; meas[full ? "vcb" : "pb"] = vb; X.row([full ? "Амьдралын багтаамж (VC)" : "Гаргасан агаар", `Бөмбөлөг d = ${d.toFixed(1)} см`, +vb.toFixed(2), +pv.toFixed(2), (vb / pv * 100).toFixed(0) + "%"]); }
      else if (full) { const val = dv + X.noise(0.03); meas.vc = val; meas.fev1 = fStart.fev1; X.row(["Амьдралын багтаамж (VC)", mname, +val.toFixed(2), +pv.toFixed(2), (val / pv * 100).toFixed(0) + "%"]); X.row(["FEV₁ (эхний 1 с)", mname, +fStart.fev1.toFixed(2), +(pv * 0.83).toFixed(2), (fStart.fev1 / val * 100).toFixed(0) + "% VC"]); }
      else { const val = dv + X.noise(0.03); if (fStart.v0 < P.tv * 1.3) { meas.erv = P.erv + X.noise(0.03); X.row(["Нөөц гаргалт (ERV)", mname, +meas.erv.toFixed(2), +(pv * 0.25).toFixed(2), "—"]); } else X.row(["Гаргасан агаар (дутуу)", mname, +val.toFixed(2), +pv.toFixed(2), "—"]); X.note("VC хэмжихийн тулд эхлээд «Гүн амьсгаа авах» дарна", true); }
      if (full) { X.step(3); conclude(); }
    }
  }
  function conclude() {
    const pv = pred(), vc = meas.vc, vb = meas.vcb, parts = [];
    if (vc) { const pc = vc / pv * 100; parts.push(`Амьдралын багтаамж <b>VC = ${vc.toFixed(2)} л</b> — таамагласан ${pv.toFixed(2)} л-ийн ${pc.toFixed(0)}% (${pc >= 80 ? "хэвийн (≥80%)" : "бага — уушгины багтаамж хязгаарлагдсан"}).`);
      if (meas.fev1) { const r = meas.fev1 / vc * 100; parts.push(`FEV₁/VC = ${r.toFixed(0)}% (${r >= 70 ? "амьсгалын зам чөлөөтэй" : "70%-иас бага — амьсгалын зам нарийссан шинж, тамхины нөлөө"}).`); }
      if (meas.tv) parts.push(`TV = ${meas.tv.toFixed(2)} л${meas.erv ? `, ERV = ${meas.erv.toFixed(2)} л → IRV = VC − TV − ERV = ${(vc - meas.tv - meas.erv).toFixed(2)} л` : ""}.`); }
    if (vb) parts.push(`Бөмбөлгийн аргаар VC ≈ <b>${vb.toFixed(2)} л</b>${vc ? ` (спирометрээс ${((vb - vc) / vc * 100).toFixed(0)}% зөрүүтэй — бөмбөлгийн уян эсэргүүцэл, бөөрөнхий биш хэлбэрээс)` : ""}.`);
    X.result(parts.join(" ")); if (vc && vb) X.step(5); if (vc && meas.tv) X.step(4);
    const bars = []; if (meas.tv) bars.push(["TV", +meas.tv.toFixed(2), "#0891b2"]); if (meas.erv) bars.push(["ERV", +meas.erv.toFixed(2), "#f59e0b"]); if (vc) bars.push(["VC", +vc.toFixed(2), "#2563eb"]); if (vb) bars.push(["VC бөмб.", +vb.toFixed(2), "#ef4444"]); bars.push(["Таамаг", +pv.toFixed(2), "#94a3b8"]);
    barsD = bars;
  }
  let barsD = null;

  return {
    title: "Уушгины багтаамж — спирометр",
    goal: "Амьсгалын эзлэхүүн (TV), амьдралын багтаамж (VC)-ийг усан спирометр болон бөмбөлгийн аргаар хэмжиж, өндөр, нас, хүйсээр таамагласан утгатай харьцуулах.",
    kit: ["Усан хонхот спирометр (9 л)", "Кимограф (бичлэгийн хүрд)", "Нэг удаагийн амны хошуу, хамрын хавчаар", "Агаарын бөмбөлөг, шугам", "Уушги–өрцний загвар"],
    theory: "<p><b>Амьсгалын эзлэхүүн (TV)</b> ≈ 0.5 л — тайван нэг амьсгалаар орж гарах агаар. <b>Нөөц авалт (IRV)</b>, <b>нөөц гаргалт (ERV)</b> — тайван амьсгалын дээр нэмж авч, гаргаж чадах хэмжээ.</p><p><b>Амьдралын багтаамж: VC = TV + IRV + ERV</b>. Хүчлэн гаргасны дараа ч уушгинд <b>үлдэгдэл эзлэхүүн (RV ≈ 1.2 л)</b> үлддэг — спирометрээр хэмжигдэхгүй.</p><p>Таамаглах томьёо (Болдуин): эрэгтэй <b>VC = (27.63 − 0.112·нас)·өндөр(см)</b> мл; эмэгтэй <b>VC = (21.78 − 0.101·нас)·өндөр</b> мл.</p><p><b>FEV₁</b> — хүчлэн гаргах эхний 1 секундэд гарсан агаар; эрүүл хүнд FEV₁/VC ≥ 70–80%.</p><p>Бөмбөлгийн арга: бөмбөрцгийн эзлэхүүн <b>V = πd³/6</b> (d = 20 см → 4.19 л).</p><p>Амьсгал авахад өрц агшиж доошилно → цээжний хөндийн даралт буурна → агаар уушгинд орно.</p>",
    safety: "Хүн бүр шинэ, нэг удаагийн амны хошуу хэрэглэнэ. Гүн амьсгалыг олон дахин давтахад толгой эргэж болно — хэмжилтийн хооронд 1 минут амарна. Астма, амьсгалын замын өвчтэй сурагч багшид мэдэгдэнэ.",
    steps: ["Сорилд оролцогчийн хүйс, нас, өндрийг оруулна", "«Тайван амьсгал» дарж 4 амьсгалын спирограмм бичүүлж TV-г тодорхойлно", "«Гүн амьсгаа авах» дарж дээд хэмжээгээр амьсгална", "«Хүчлэн гаргах» дарж бүх агаарыг гаргана → VC, FEV₁", "VC-г таамагласан утгатай харьцуулж хувийг тооцно", "Аргыг «Бөмбөлөг» болгож 3–4-р алхмыг давтан хоёр аргыг харьцуулна"],
    params: [
      { k: "sex", n: "Хүйс", opts: [["m", "Эрэгтэй"], ["f", "Эмэгтэй"]], v: "m" },
      { k: "age", n: "Нас", u: "нас", min: 12, max: 60, step: 1, v: 15 },
      { k: "ht", n: "Өндөр", u: "см", min: 140, max: 195, step: 1, v: 168 },
      { k: "meth", n: "Арга", opts: [["spi", "Усан спирометр"], ["bal", "Бөмбөлөг"]], v: "spi" },
      { k: "sport", n: "Тамирчин (сэлэлт, гүйлт)", bool: true, v: false },
      { k: "smoke", n: "Тамхи татдаг", bool: true, v: false },
    ],
    actions: [{ k: "norm", n: "Тайван амьсгал", icon: "play", pri: true }, { k: "deep", n: "Гүн амьсгаа авах", icon: "plus" }, { k: "force", n: "Хүчлэн гаргах", icon: "zap" }, { k: "bars", n: "Спирограмм / харьцуулалт", icon: "eye" }],
    chart: { x: "t, с", y: "Уушгины эзлэхүүн (тайван түвшнээс), л", type: "line", lines: [{ y: 0, n: "тайван гаргалтын түвшин", c: "#94a3b8" }] },
    cols: ["Хэмжигдэхүүн", "Арга", "Утга, л", "Таамаг / хэвийн, л", "Харьцаа"],
    view: { pos: [0.6, 7.4, 19], target: [0.4, 3.7, 0] },
    reset() { seed = newSeed(); v = 0; t = 0; seg = null; q = []; vBal = 0; meas = {}; lastPlot = -1; flow = 0; fStart = null; barsD = null; plotted = 0; clearDrum(); X.plotClear(); X.result(null); X.step(0); },
    onParam(k) { if (k === "meth") { vBal = 0; } if (k === "sex" || k === "age" || k === "ht") { meas = {}; } },
    onAction(k) {
      if (k === "bars") { if (barsD && !this._bars) { this._bars = true; X.bars(barsD); } else { this._bars = false; X.bars(null); } return; }
      if (!idle()) return X.note("Өмнөх амьсгалын хөдөлгөөн дуустал хүлээнэ үү", true);
      this._bars = false; X.bars(null);
      if (k === "norm") { if (Math.abs(v) > 0.05) { q = [{ to: 0, d: 1.5, k: "out" }]; return; } program("norm"); }
      else if (k === "deep") program("deep");
      else if (k === "force") { fStart = { v0: v, t0: t, fev1: 0 }; if (X.p.meth === "bal") vBal = 0; program("force"); }
    },
    tick(dt, rt) {
      const P = V(); let pv = v, wrote = false;
      if (!seg && q.length) { seg = q.shift(); seg.t = 0; seg.v0 = v; if (seg.end) { finishSeg(seg.end); seg = null; } }
      if (seg) {
        const sk = seg.k; seg.t += dt; t += dt; wrote = true;
        if (seg.hold != null) { if (seg.t >= seg.hold) seg = null; }
        else if (seg.k === "force") { const e = 1 - Math.exp(-seg.t / P.tau); v = seg.v0 + (seg.to - seg.v0) * e; if (fStart && seg.t <= 1) fStart.fev1 = seg.v0 - v; if (seg.t >= seg.d) { v = seg.to + (v - seg.to) * 0; seg = null; } }
        else { const e = 0.5 - 0.5 * Math.cos(Math.PI * clamp(seg.t / seg.d, 0, 1)); v = lerp(seg.v0, seg.to, e); if (seg.t >= seg.d) seg = null; }
        flow = (v - pv) / Math.max(dt, 1e-4);
        if (X.p.meth === "bal" && v < pv && sk === "force") vBal += (pv - v) * 0.92; // зөвхөн хүчлэн гаргалтын агаар бөмбөлөгт орно
        if (t - lastPlot >= 0.1) { lastPlot = t; X.plot(0, +t.toFixed(1), +v.toFixed(3)); plotted++; }
      } else flow = 0;
      // 3D
      const tot = P.rv + P.erv + v, s = Math.cbrt(tot / (P.rv + P.erv)) * (1 + 0.004 * Math.sin(rt * 2)); lungs[0].scale.set(s, 0.9 + 0.1 * s * s, s); lungs[1].scale.set(s, 0.9 + 0.1 * s * s, s);
      dia.scale.y = clamp(0.5 - v * 0.14, 0.08, 0.75);
      const rise = bellRise(), by = 0.25 + rise; bell.position.y += (by - bell.position.y) * Math.min(1, dt * 14);
      const topY = bell.position.y + 3.13, cwy = clamp(CWK - topY, 1.0, PUY - PR - CWH - 0.1);
      cordA.position.y = topY; cordA.scale.y = Math.max(0.01, PUY - topY); cw.position.y = cwy; cordB.position.y = cwy + CWH; cordB.scale.y = Math.max(0.01, PUY - cwy - CWH);
      pul.rotation.z = pul2.rotation.z = -bell.position.y * 3.1;
      // кимограф: 40 с нэг эргэлт; хүрд урагш (камер тийш) эргэнэ. Шинэ цэгийг үзэг хүрч буй (−x тал) текселд, үзгийн бодит өндрөөр бичнэ:
      // CylinderGeometry-д u → θ = 2πu (x = R·sinθ); хүрдний эргэлт φ = 2πs − π/2 тул u = 1 − s цэг үргэлж θ + φ = 3π/2 (−x) дээр байна
      const ks = (t % 40) / 40; drum.rotation.y = ks * Math.PI * 2 - Math.PI / 2;
      if (wrote) { const x = ks * 1024, y = (1 - (cwy + PENY - DY0) / DH) * 512;
        if (kx >= 0 && x > kx) { kc.strokeStyle = "#b91c1c"; kc.lineWidth = 3; kc.lineCap = "round"; kc.beginPath(); kc.moveTo(1024 - kx, ky); kc.lineTo(1024 - x, y); kc.stroke(); ktex.needsUpdate = true; } else if (kx >= 0 && x < kx) clearDrum();
        kx = x; ky = y; }
      const rb = Math.max(0.12, Math.cbrt(3 * vBal / (4 * Math.PI))); bal.scale.set(rb, rb * 1.08, rb); bal.position.y = rb * 1.08 + 0.1; knot.position.y = 0.0; knot.visible = true;
      mBal.color.copy(cBal0).lerp(cBal1, clamp(vBal / 4, 0, 1));
      setIf(vlbl, X.p.meth === "bal" ? `d = ${(2 * rb * 10).toFixed(1)} см` : `V = ${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(2)} л`);
      setIf(blbl, vBal > 0.05 ? `Бөмбөлөг d ≈ ${(2 * rb * 10).toFixed(1)} см` : "Бөмбөлөг");
      if (++frame % 3 === 0) setIf(dev.scr, [`V ${v >= 0 ? "+" : "-"}${Math.abs(v).toFixed(2)} л`, `урсгал ${(flow).toFixed(1)} л/с`]);
    },
    read: () => { const P = V(); return [["Эзлэхүүн", (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(2), "л"], ["Урсгал", flow.toFixed(1), "л/с"], ["Таамаг VC", pred().toFixed(2), "л"], ["TV", meas.tv ? meas.tv.toFixed(2) : "—", "л"], ["VC", meas.vc ? meas.vc.toFixed(2) : meas.vcb ? meas.vcb.toFixed(2) : "—", "л"], ["Хонхны агаар", (P.vc * 0.72 - (X.p.meth === "bal" ? 0 : v) + 1.37).toFixed(2), "л"]]; },
    busy: () => !idle(),
    snap: () => ({ seed, v, t, vBal, meas }),
    load(s) { if (!s) return; seed = s.seed || seed; if (idle()) { v = s.v || 0; t = s.t || 0; vBal = s.vBal || 0; } meas = s.meas || {}; },
  };
}

/* =====================================================================================================
   grow — ургамлын өсөлтийн туршилт (plant), хөрсний чийг (moist)
   ===================================================================================================== */
L.sim("grow", (X, mode) => mode === "moist" ? simMoist(X) : simPlant(X));

/* ---------------- plant — гэрэл, ус, бордоо, температурын нөлөө ---------------- */
function simPlant(X) {
  const T = X.T, NG = 5, PX = [-5.2, -2.6, 0, 2.6, 5.2], SOILY = 1.44, NL = 12, DAYS = 28, KMAX = 45;
  const PRE = [["Хяналт", 40, 60, 2, 22], ["Гэрэл бага", 5, 60, 2, 22], ["Ус бага", 40, 12, 2, 22], ["Бордоо их", 40, 60, 8, 22], ["Хүйтэн", 40, 60, 2, 10]];
  const GC = ["#2563eb", "#7c3aed", "#f59e0b", "#e11d48", "#0891b2"];
  /* ---- 3D ---- */
  X.tag(X.add(X.rbox(14.2, 0.12, 2.6, 0.05, "#14532d", { r: 0.7 }), 0, 0, 0), "Ургамлын тавиур");
  [-7.3, 7.3].forEach((x) => X.add(X.cyl(0.08, 0.08, 7.7, "#94a3b8", { m: 0.8, r: 0.3 }), x, 0, 0)); X.add(X.rbox(14.9, 0.14, 0.3, 0.04, "#64748b", { m: 0.6 }), 0, 7.62, 0);
  const leafGeo = (() => { const s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.25, 0.3, 0.7, 0.3, 1, 0); s.bezierCurveTo(0.7, -0.3, 0.25, -0.3, 0, 0); const g = new T.ShapeGeometry(s, 8); g.rotateX(-Math.PI / 2); return g; })();
  const G = PX.map((x, i) => {
    const o = { i, x, L: PRE[i][1], W: PRE[i][2], N: PRE[i][3], Tm: PRE[i][4] };
    const pot = X.add(X.lathe([[0, 0], [0.62, 0], [0.8, 1.22], [0.88, 1.22], [0.88, 1.38], [0.76, 1.38], [0.7, 0.1], [0, 0.1]], "#b4613a", { r: 0.8, seg: 30 }), x, 0.12, 0); X.tag(pot, `Бүлэг ${i + 1} — дарж сонгох`, () => { X.setParam("grp", String(i)); inst.onParam("grp"); });
    o.mSoil = own(X, "#5b4028", { r: 0.95 }); X.add(X.cyl(0.76, 0.76, 0.04, o.mSoil, { seg: 30 }), x, 0.12 + 1.28, 0);
    o.pel = []; for (let j = 0; j < 6; j++) { const a = j * 1.05 + i, p = X.add(X.sphere(0.035, "#dbeafe", { seg: 8 }), x + Math.cos(a) * (0.3 + 0.05 * (j % 3)), SOILY + 0.01, Math.sin(a) * (0.3 + 0.05 * (j % 3))); o.pel.push(p); }
    o.pg = new T.Group(); X.add(o.pg, x, SOILY, 0);
    o.mStem = own(X, "#4d9a3a", { r: 0.7 }); o.mLeaf = own(X, "#2f9e44", { r: 0.65, side: 2 });
    o.stem = X.cyl(0.03, 0.05, 1, o.mStem, { seg: 8 }); o.pg.add(o.stem);
    o.lv = []; for (let j = 0; j < NL; j++) { const pv = new T.Group(); pv.rotation.y = j * 2.399 + i; const lf = new T.Mesh(leafGeo, o.mLeaf); pv.add(lf); o.pg.add(pv); o.lv.push({ pv, lf }); }
    o.bud = ell(X, 0.05, 0.08, 0.05, o.mLeaf); o.pg.add(o.bud);
    // гэрэл
    X.add(X.cyl(0.02, 0.02, 0.3, "#475569"), x, 7.3, 0); X.add(X.rbox(1.5, 0.14, 0.8, 0.05, "#334155", { m: 0.4 }), x, 7.16, 0);
    o.mLamp = own(X, "#fff4c2", { e: "#ffe9a0", ei: 1 }); const lp = X.add(X.box(1.3, 0.03, 0.6, o.mLamp), x, 7.13, 0); X.tag(lp, "LED гэрэл (тохируулдаг)");
    o.mCone = new T.MeshBasicMaterial({ color: X.col("#fff1b0"), transparent: true, opacity: 0.1, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false });
    const cone = new T.Mesh(new T.CylinderGeometry(0.55, 1.35, 5.6, 24, 1, true), o.mCone); cone.position.set(x, 4.32, 0); cone.renderOrder = 4; X.g.add(cone);
    // шугам (см): ваарны ард тавиур дээр зогсох гадсан дээр бэхэлсэн, 0 нь хөрсний гадаргын түвшинд (ваарны ирмэгт хүрэхгүй: тэнхлэгээс ≥ 0.89)
    const ru = cvPlane(X, 0.34, 5.0, 68, 1000, { lit: true }); { const c = ru.ctx; c.fillStyle = "#fef9c3"; c.fillRect(0, 0, 68, 1000); c.fillStyle = "#1f2937"; c.font = FONT(22); c.textAlign = "right"; c.textBaseline = "middle"; for (let k = 0; k <= 50; k++) { const y = 1000 - k * 20; c.fillRect(0, y - 1, k % 5 ? 14 : 26, 2); if (k % 10 === 0 && k) c.fillText(String(k), 64, y); } ru.refresh(); }
    ru.mesh.position.set(x + 1.02, SOILY + 2.5, -0.3); X.g.add(ru.mesh); X.tag(ru.mesh, "Шугам (см) — 0 нь хөрсний гадаргын түвшинд");
    X.add(X.box(0.38, SOILY + 5.0 - 0.12, 0.03, "#a16207"), x + 1.02, 0.12, -0.33); X.add(X.rbox(0.5, 0.08, 0.42, 0.02, "#7c4a14", { r: 0.7 }), x + 1.02, 0.12, -0.33);
    o.card = cvPlane(X, 1.7, 0.86, 340, 172, { lit: true }); o.card.mesh.position.set(x, 0.55, 1.42); o.card.mesh.rotation.x = -0.5; X.g.add(o.card.mesh); X.tag(o.card.mesh, `Бүлэг ${i + 1}-ийн нөхцөл`);
    o.lbl = X.label("", [x, 6.55, 0]);
    return o;
  });
  const selRing = X.add(new T.Mesh(new T.TorusGeometry(1.02, 0.035, 8, 48), X.mat("#facc15", { e: "#facc15", ei: 0.8 })), 0, 0.14, 0); selRing.rotation.x = Math.PI / 2;
  const dlbl = X.label("", [0, 8.3, 0], { cls: "big" });

  /* ---- загвар ---- */
  const fLf = (L) => Math.min(1, (1 - Math.exp(-L / 14)) / 0.943);
  const fWf = (th) => th < 0.18 ? clamp((th - 0.08) / 0.1, 0, 1) : th <= 0.4 ? 1 : clamp(1 - (th - 0.4) / 0.12 * 0.85, 0.15, 1);
  const burnF = (N) => clamp(1 - (N - 4) / 5, 0, 1) ** 1.5;
  const fN0 = (N) => 1 - Math.exp(-(N + 0.35) / 0.9), fNf = (N) => fN0(N) * burnF(N);
  const fTf = (t) => t <= 6 || t >= 40 ? 0 : clamp(((t - 6) / 19) * ((40 - t) / 15) ** (15 / 19), 0, 1);
  const FN = ["гэрэл", "ус", "бордоо", "температур"];
  function factors(o) { const f = [fLf(o.L), fWf(o.th), fNf(o.N), fTf(o.Tm)]; let m = 0; for (let k = 1; k < 4; k++) if (f[k] < f[m]) m = k; return { f, m, v: f[m] }; }
  const limTxt = (o) => { if (o.dead) return "үхсэн"; const F = factors(o); if (F.v > 0.85) return "хязгаарлалтгүй"; if (F.m === 1) return o.th > 0.4 ? "ус их (үндэс бүтсэн)" : "ус дутуу"; if (F.m === 2) return o.N > 4 ? "бордоо их (түлэгдэл)" : "бордоо дутуу"; if (F.m === 0) return "гэрэл дутуу"; return o.Tm < 22 ? "хүйтэн" : "халуун"; };
  let day = 0, running = false, lastDay = 0, recorded = 0;
  function initG(o) { o.H = 2; o.n = 2; o.th = 0.3; o.hl = 1; o.dead = false; }
  function stepDay(dd) {
    for (const o of G) {
      let rem = dd; while (rem > 1e-6) { const h = Math.min(0.1, rem); rem -= h;
        const F = factors(o), f = o.dead ? 0 : F.v, cover = 0.3 + 0.7 * o.H / KMAX;
        const ETp = (0.012 + 0.045 * cover * (o.dead ? 0.1 : 1)) * (0.4 + 0.6 * fLf(o.L)) * Math.max(0.3, 1 + 0.04 * (o.Tm - 22));
        o.th += (o.W / 1500 - ETp * clamp((o.th - 0.06) / 0.18, 0, 1) - Math.max(0, o.th - 0.36) * 0.6) * h; o.th = clamp(o.th, 0.04, 0.55);
        if (o.dead) continue;
        const K = KMAX * (0.3 + 0.7 * f); o.H += 0.33 * f * o.H * Math.max(0, 1 - o.H / K) * h;
        if (o.L < 6 && day < 9 && o.th > 0.1) o.H += 1.1 * (1 - o.L / 6) * h; // этиоляци: харанхуйд үрийн нөөцөөр сунана
        o.n += 0.55 * f * Math.max(0, 1 - o.n / 13) * h;
        const sev = Math.max(o.th < 0.1 ? 1 : 0, burnF(o.N) < 0.35 ? 1 - burnF(o.N) : 0, f < 0.1 ? 0.6 : 0, o.L < 3 && day > 9 ? 0.8 : 0);
        o.hl = clamp(o.hl + (sev > 0 ? -0.16 * sev : 0.06) * h, 0, 1); if (o.hl <= 0) o.dead = true;
      }
    }
    day += dd;
    while (lastDay + 1 <= day + 1e-6) { lastDay++; G.forEach((o) => X.plot(o.i, lastDay, +o.H.toFixed(1))); }
    if (day >= DAYS - 1e-6 && running) { running = false; X.act("run", { n: "Эхлүүлэх", on: false, icon: "play" }); conclude(); }
  }
  function conclude() {
    const rank = G.slice().sort((a, b) => b.H * (b.dead ? 0.2 : 1) - a.H * (a.dead ? 0.2 : 1)), c = G[0];
    let fair = true; const parts = G.slice(1).map((o) => { const d = [o.L !== c.L, o.W !== c.W, o.N !== c.N, o.Tm !== c.Tm].filter(Boolean).length; if (d !== 1) fair = false; return `Б${o.i + 1}: ${o.dead ? "үхсэн" : o.H.toFixed(1) + " см"} (${limTxt(o)})`; });
    X.result(`${Math.round(day)} хоногийн дараа хамгийн сайн ургасан нь <b>Бүлэг ${rank[0].i + 1}</b> (${rank[0].H.toFixed(1)} см, ${Math.floor(rank[0].n)} навч). Хяналтын бүлэг: ${c.H.toFixed(1)} см. ${parts.join("; ")}. <b>Либихийн хууль:</b> өсөлтийг хамгийн дутагдалтай хүчин зүйл хязгаарлана — бусад нь хангалттай байсан ч нөхөж чадахгүй. ${fair ? "✓ Шударга туршилт: бүлэг бүрд зөвхөн нэг хувьсагчийг өөрчилсөн." : "⚠ Зарим бүлэгт хяналтаас 2 ба түүнээс олон (эсвэл 0) хувьсагч ялгаатай — шударга туршилтад нэг л хувьсагчийг өөрчилнө."}`);
    X.step(4); X.step(5);
  }
  const cGreen = X.col("#2f9e44"), cPale = X.col("#d3dc55"), cBrown = X.col("#8a5a2b"), cDry = X.col("#b08a5e"), cWet = X.col("#33241a"), cStem = X.col("#4d9a3a"), cStemP = X.col("#e6e8a8");
  function drawCard(o) { const c = o.card.ctx; c.fillStyle = "#ffffff"; c.fillRect(0, 0, 340, 172); c.fillStyle = GC[o.i]; c.fillRect(0, 0, 340, 50); c.fillStyle = "#fff"; c.font = FONT(32, 800); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(`Бүлэг ${o.i + 1}${o.i === 0 ? " (хяналт)" : ""}`, 170, 27);
    c.fillStyle = "#0f172a"; c.font = FONT(29); c.fillText(`${o.L} клк · ${o.W} мл/хон`, 170, 86); c.fillText(`NPK ${o.N} г/л · ${o.Tm} °C`, 170, 136); o.card.refresh(); }
  function render(dt, t) {
    const gi = +X.p.grp || 0; selRing.position.x = PX[gi];
    for (const o of G) {
      const F = factors(o), Hd = o.H / 10, chl = clamp(1 - Math.min(fN0(o.N), fLf(o.L) * 1.4), 0, 1) * 0.9, bad = clamp(1 - o.hl, 0, 1);
      const wilt = o.dead ? 1 : clamp(Math.max((0.16 - o.th) / 0.08, bad * 0.8), 0, 1);
      o.stem.scale.set(1 + Hd * 0.35, Hd, 1 + Hd * 0.35); o.pg.rotation.z = wilt * 0.35 * (o.i % 2 ? 1 : -1) + 0.012 * Math.sin(t * 1.3 + o.i);
      o.mLeaf.color.copy(cGreen).lerp(cPale, chl).lerp(cBrown, bad * bad); o.mStem.color.copy(cStem).lerp(cStemP, o.L < 6 ? 0.7 : chl * 0.4).lerp(cBrown, bad * bad);
      const n = Math.min(NL, o.n), vig = 0.45 + 0.55 * clamp(o.H / 30, 0, 1) * (o.L < 6 ? 0.45 : 1);
      for (let j = 0; j < NL; j++) { const lv = o.lv[j], age = n - j; if (age <= 0) { lv.pv.visible = false; continue; } lv.pv.visible = true;
        const sz = 0.95 * vig * (1 - Math.exp(-age / 2.2)) * (1 - 0.3 * bad); lv.pv.position.y = Hd * clamp((j + 0.8) / (n + 0.4), 0.05, 0.97); lv.lf.scale.setScalar(Math.max(0.02, sz)); lv.lf.rotation.z = 0.45 - wilt * 1.5 - 0.02 * age + 0.03 * Math.sin(t * 1.7 + j + o.i); }
      o.bud.position.y = Hd + 0.03; o.bud.visible = !o.dead;
      o.mSoil.color.copy(cDry).lerp(cWet, clamp((o.th - 0.06) / 0.34, 0, 1));
      o.pel.forEach((p, j) => (p.visible = j < Math.round(o.N / 1.6)));
      o.mLamp.emissiveIntensity = 0.1 + o.L / 60 * 2.2; o.mCone.opacity = 0.015 + o.L / 60 * 0.13;
      setIf(o.lbl, o.dead ? `Б${o.i + 1}: үхсэн` : `Б${o.i + 1}: ${o.H.toFixed(1)} см · ${Math.floor(o.n)} навч`);
    }
    setIf(dlbl, `Хоног ${Math.floor(day)} / ${DAYS}`);
  }
  const syncSel = () => { const o = G[+X.p.grp || 0]; X.setParam("L", o.L); X.setParam("W", o.W); X.setParam("N", o.N); X.setParam("Tm", o.Tm); };

  const inst = {
    title: "Ургамлын өсөлтийн туршилт — гэрэл, ус, бордоо, температур",
    goal: "Шошны 5 бүлэг суулгацыг өөр өөр нөхцөлд 4 долоо хоног ургуулж, өндөр ба навчны тоог хэмжин, аль хүчин зүйл өсөлтийг хязгаарлаж буйг тогтоох.",
    kit: ["5 ваар (1.5 л хөрс), шошны суулгац", "Тохируулдаг LED гэрэл (0–60 клк)", "Хэмжээст услуур", "NPK (20-20-20) бордооны уусмал", "Халаагч/хөргөгч тавиур, термометр", "Шугам (см)"],
    theory: "<p><b>Шударга туршилт:</b> нэг бүлгийг <b>хяналт</b> болгож, бусад бүлэгт зөвхөн <b>нэг</b> хувьсагчийг өөрчилнө. Тэгвэл ялгаа яг тэр хүчин зүйлээс үүдсэн гэж дүгнэж болно.</p><p><b>Либихийн хамгийн бага хүчин зүйлийн хууль:</b> өсөлт = боломжит өсөлт × min(f<sub>гэрэл</sub>, f<sub>ус</sub>, f<sub>шим</sub>, f<sub>t°</sub>).</p><p><b>Логистик өсөлт:</b> dH/dt = r·f·H·(1 − H/K) — эхэндээ хурдан, дараа нь даацад (K) ойртож удааширна.</p><p>Фотосинтез: 6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ (гэрэл, хлорофилл). Гэрэл дутвал суулгац цайвар, нарийхан <i>сунадаг</i> (этиоляци). Азот дутвал навч шарлана (хлороз). Бордоо хэтэрвэл хөрсний уусмалын концентраци өсч, осмосоор үндэснээс ус татагдаж «түлэгдэнэ». Хэт их усалбал хөрсний агаар шахагдаж үндэс амьсгалж чадахгүй.</p>",
    safety: "Бордоотой ажиллахдаа бээлий өмсөж, дараа нь гараа угаана. LED гэрэл рүү ойроос шууд ширтэхгүй. Услахдаа цахилгаан хэрэгсэлд ус хүргэхгүй.",
    steps: ["Бүлэг 1-ийг хяналт болгон үлдээнэ (40 клк, 60 мл/хоног, NPK 2 г/л, 22 °C)", "Бусад бүлгийг сонгож, тус бүрд нэг л хувьсагчийг өөрчилнө", "«Эхлүүлэх» дарж хоногуудыг гүйлгэнэ (эсвэл «+1 хоног»)", "7 хоног тутам «Хэмжих» дарж өндөр, навчны тоог бүртгэнэ", "Графикаас бүлгүүдийн өсөлтийн муруйг харьцуулна", "Хязгаарлагч хүчин зүйлийг тодорхойлж дүгнэлт бичнэ"],
    params: [
      { k: "grp", n: "Бүлэг (тохируулах)", opts: G.map((o, i) => [String(i), `Бүлэг ${i + 1}${i ? "" : " — хяналт"}`]), v: "0" },
      { k: "L", n: "Гэрэл", u: "клк", min: 0, max: 60, step: 1, v: PRE[0][1] },
      { k: "W", n: "Услалт", u: "мл/хоног", min: 0, max: 200, step: 4, v: PRE[0][2] },
      { k: "N", n: "Бордоо NPK", u: "г/л", min: 0, max: 10, step: 0.5, v: PRE[0][3] },
      { k: "Tm", n: "Температур", u: "°C", min: 4, max: 40, step: 1, v: PRE[0][4] },
      { k: "spd", n: "Хурд", opts: [["0.5", "0.5 хоног/с"], ["1.5", "1.5 хоног/с"], ["4", "4 хоног/с"]], v: "1.5" },
    ],
    actions: [{ k: "run", n: "Эхлүүлэх", icon: "play", pri: true }, { k: "day", n: "+1 хоног", icon: "plus" }, { k: "rec", n: "Хэмжих", icon: "rec" }],
    chart: { x: "Хоног", y: "Өндөр, см", type: "line", series: G.map((o, i) => ({ n: "Б" + (i + 1), c: GC[i] })), xr: [0, DAYS] },
    cols: ["Хоног", "Бүлэг", "Өндөр, см", "Навч", "Хязгаарлагч"],
    view: { pos: [0, 7.2, 19.5], target: [0, 3.7, 0] },
    reset() { day = 0; lastDay = 0; running = false; recorded = 0; G.forEach((o, i) => { o.L = PRE[i][1]; o.W = PRE[i][2]; o.N = PRE[i][3]; o.Tm = PRE[i][4]; initG(o); drawCard(o); }); X.plotClear(); G.forEach((o) => X.plot(o.i, 0, 2)); X.result(null); X.act("run", { n: "Эхлүүлэх", on: false, icon: "play" }); X.setParam("grp", "0"); syncSel(); X.step(0); render(0, 0); },
    onParam(k) {
      if (k === "grp") return syncSel(); if (k === "spd") return;
      const o = G[+X.p.grp || 0]; o[k] = X.p[k]; drawCard(o); if (o.i > 0) X.step(1);
    },
    onAction(k) {
      if (k === "run") { if (day >= DAYS - 1e-6) return X.note("Туршилт дууссан — «Эхнээс» дарж шинээр эхлүүлнэ", true); running = !running; X.act("run", { n: running ? "Түр зогсоох" : "Үргэлжлүүлэх", on: running, icon: running ? "pause" : "play" }); X.step(2); }
      else if (k === "day") { if (day >= DAYS - 1e-6) return X.note("Туршилт дууссан", true); stepDay(Math.min(1, DAYS - day)); X.step(2); if (day >= DAYS - 1e-6) conclude(); }
      else if (k === "rec") { G.forEach((o) => X.row([Math.round(day), `Б${o.i + 1} ${PRE[o.i][0] === "Хяналт" ? "(хяналт)" : ""}`.trim(), o.dead ? "—" : +(o.H + X.noise(0.15)).toFixed(1), o.dead ? 0 : Math.floor(o.n), limTxt(o)])); recorded++; X.step(3); if (recorded >= 2) X.step(4); }
    },
    tick(dt, t) { if (running) stepDay(Math.min(dt * (+X.p.spd || 1.5), DAYS - day)); render(dt, t); },
    read: () => { const o = G[+X.p.grp || 0], F = factors(o); return [["Хоног", String(Math.floor(day))], [`Б${o.i + 1} өндөр`, o.H.toFixed(1), "см"], ["Навч", String(Math.floor(o.n))], ["Хөрсний чийг", (o.th * 100).toFixed(0), "% эзл."], ["f (гэрэл·ус·N·t°)", F.f.map((v) => v.toFixed(2)).join(" · ")], ["Хязгаарлагч", limTxt(o)]]; },
    busy: () => running,
    snap: () => ({ day, lastDay, running, g: G.map((o) => [o.L, o.W, o.N, o.Tm, +o.H.toFixed(2), +o.n.toFixed(2), +o.th.toFixed(3), +o.hl.toFixed(2), o.dead ? 1 : 0]) }),
    load(s) { if (!s || !s.g) return; day = s.day || 0; lastDay = s.lastDay || 0; running = !!s.running; s.g.forEach((a, i) => { const o = G[i]; if (!o) return; [o.L, o.W, o.N, o.Tm, o.H, o.n, o.th, o.hl] = a; o.dead = !!a[8]; drawCard(o); }); syncSel(); X.act("run", { n: running ? "Түр зогсоох" : day > 0 ? "Үргэлжлүүлэх" : "Эхлүүлэх", on: running, icon: running ? "pause" : "play" }); },
  };
  return inst;
}

/* ---------------- moist — хөрсний чийг (жингийн арга), ус нэвчилт ба ус барих чадвар ---------------- */
function simMoist(X) {
  const T = X.T;
  // нэр, өнгө (хуурай, нойтон), θ0 агаарын хуурай, θwp, θfc, θs, K (см/мин), ψ (см), ρb (г/см³), хатах τ (ц), органик %, чийг алдах τ (хоног)
  const SOIL = [
    { n: "Элсэрхэг", c: ["#d9c08a", "#a8894f"], t0: 0.03, wp: 0.04, fc: 0.12, ts: 0.40, K: 0.35, psi: 5, rb: 1.55, tau: 1.2, om: 0.5, td: 2 },
    { n: "Шавранцар", c: ["#9a7448", "#5f4226"], t0: 0.06, wp: 0.12, fc: 0.30, ts: 0.46, K: 0.035, psi: 11, rb: 1.35, tau: 2.5, om: 3, td: 5 },
    { n: "Шаварлаг", c: ["#a9644a", "#6d3a28"], t0: 0.12, wp: 0.25, fc: 0.42, ts: 0.50, K: 0.012, psi: 25, rb: 1.25, tau: 3.6, om: 2, td: 8 },
    { n: "Хүлэрлэг", c: ["#4a3524", "#221710"], t0: 0.15, wp: 0.25, fc: 0.60, ts: 0.80, K: 0.12, psi: 8, rb: 0.35, tau: 4.6, om: 60, td: 7 },
  ];
  const SC = ["#f59e0b", "#16a34a", "#e11d48", "#7c3aed"], AREA = 28.27, LEN = 14;
  /* ---- 3D: жингийн арга ---- */
  const TRAY = [0, 1, 2, 3].map((i) => [-6.75 + i * 1.02, 0.1, 1.9]), BAL = [-5.2, 0.71, -0.45], OV = [[-2.55, 1.02, -1.05], [-1.45, 1.02, -1.05], [-2.55, 1.02, -1.95], [-1.45, 1.02, -1.95]];
  X.tag(X.add(X.rbox(4.3, 0.1, 1.25, 0.04, "#cbd5e1", { m: 0.6, r: 0.35 }), -5.22, 0, 1.9), "Дээжийн тавиур");
  const bal = X.device({ w: 2.0, h: 0.62, d: 2.3, color: "#eef2f7", label: "", screen: { w: 1.25, h: 0.34, y: 0.42, px: 280 } }); X.add(bal.g, BAL[0], 0, BAL[2] + 0.25); X.tag(bal.g, "Техникийн жин (0.01 г)");
  X.add(X.cyl(0.72, 0.72, 0.05, "#d1d5db", { m: 0.85, r: 0.25, seg: 40 }), BAL[0], 0.65, BAL[2]); X.add(X.cyl(0.1, 0.1, 0.04, "#6b7280"), BAL[0], 0.62, BAL[2]);
  // хатаах шүүгээ
  const OX = -2.0, OZ = -1.5, mOv = "#e5e7eb";
  X.add(X.box(2.9, 0.3, 2.1, mOv), OX, 0, OZ); X.add(X.box(2.9, 0.7, 2.1, mOv), OX, 2.1, OZ); X.add(X.box(0.12, 1.8, 2.1, mOv), OX - 1.39, 0.3, OZ); X.add(X.box(0.12, 1.8, 2.1, mOv), OX + 1.39, 0.3, OZ); X.add(X.box(2.9, 1.8, 0.1, "#9ca3af"), OX, 0.3, OZ - 1.0);
  X.add(X.box(2.66, 0.04, 1.9, "#94a3b8", { m: 0.7, r: 0.3 }), OX, 0.96, OZ); const mHeat = own(X, "#3f1d1d", { e: "#ff4a1f", ei: 0 }); X.add(X.box(2.4, 0.05, 1.6, mHeat), OX, 0.32, OZ);
  const door = X.add(X.box(2.66, 1.8, 0.05, X.mat("#1e293b", { op: 0.28, r: 0.1 })), OX, 0.3, OZ + 1.03); door.renderOrder = 3; X.tag(door, "Хатаах шүүгээний шилэн хаалга");
  const ovScr = X.screen(1.5, 0.4, { px: 300 }); ovScr.mesh.position.set(OX - 0.35, 2.45, OZ + 1.056); X.g.add(ovScr.mesh); X.add(X.cyl(0.14, 0.14, 0.1, "#1f2937"), OX + 0.95, 2.45, OZ + 1.05).rotation.x = Math.PI / 2;
  const dishG = X.lathe([[0, 0], [0.3, 0], [0.42, 0.2], [0.45, 0.2], [0.45, 0.24], [0.4, 0.24], [0.29, 0.04], [0, 0.04]], "#f8fafc", { r: 0.25, seg: 28 }).geometry;
  const D = SOIL.map((s, i) => { const g = new T.Group(), m = own(X, s.c[1], { r: 0.95 }); g.add(new T.Mesh(dishG, X.mat("#f8fafc", { r: 0.25 }))); g.add(ell(X, 0.34, 0.11, 0.34, m, 0, 0.13, 0, { seg: 16 })); X.g.add(g); g.position.set(...TRAY[i]);
    X.tag(g, `${s.n} хөрсний дээж — дарж сонгох`, () => { X.setParam("soil", String(i)); });
    const tx = X.text(s.n, { w: 0.92, size: 40, bg: "#ffffff" }); tx.position.set(TRAY[i][0], 0.012, 2.72); tx.rotation.x = -Math.PI / 2; X.g.add(tx);
    return { g, m, mv: mover(g), loc: "tray", i, s, cD: X.col(s.c[0]), cW: X.col(s.c[1]) }; });
  /* ---- 3D: нэвчилтийн баганууд ---- */
  const CX = [2.3, 3.75, 5.2, 6.65], CZ = -0.2, SY0 = 3.1, SH = 1.4;
  X.add(X.rbox(6.6, 0.16, 2.3, 0.06, "#2b3340", { r: 0.4 }), 4.47, 0, CZ - 0.25);
  [1.45, 7.5].forEach((x) => X.add(X.cyl(0.07, 0.07, 6.3, "#c7ccd4", { m: 0.85, r: 0.25 }), x, 0.16, CZ - 0.95)); [3.35, 5.0].forEach((y) => X.add(X.rbox(6.2, 0.12, 0.12, 0.03, "#64748b", { m: 0.5 }), 4.47, y, CZ - 0.95));
  const mWater = X.mat("#7cc4f0", { op: 0.55, r: 0.1 });
  const C = SOIL.map((s, i) => { const x = CX[i], o = { i, s };
    const tube = X.add(X.cyl(0.34, 0.34, 2.95, X.glass(), { seg: 30, open: true }), x, 3.0, CZ); tube.renderOrder = 2; X.tag(tube, `${s.n} хөрстэй багана (Ø 6 см, 14 см)`);
    const fn = X.add(X.lathe([[0.05, 0], [0.06, 0.08], [0.34, 0.4]], X.glass(), { seg: 24 }), x, 2.6, CZ); fn.renderOrder = 2;
    [3.35, 5.0].forEach((y) => X.add(X.box(0.2, 0.14, 0.75, "#475569", { m: 0.4 }), x, y - 0.01, CZ - 0.6));
    X.add(X.cyl(0.33, 0.33, 0.03, "#9ca3af", { m: 0.6 }), x, 3.06, CZ);
    X.add(X.cyl(0.31, 0.31, SH, X.mat(s.c[0], { r: 0.95 }), { seg: 26 }), x, SY0, CZ);
    o.wet = X.cyl(0.318, 0.318, 1, X.mat(s.c[1], { r: 0.9 }), { seg: 26 }); o.wet.geometry.translate(0, -1, 0); X.add(o.wet, x, SY0 + SH + 0.002, CZ);
    o.pond = X.add(X.cyl(0.31, 0.31, 1, mWater, { seg: 26 }), x, SY0 + SH + 0.004, CZ); o.pond.renderOrder = 1;
    o.cyl = X.vessel("cyl", { r: 0.21, h: 2.3, color: i === 3 ? "#b98a4a" : "#9fd3ff", op: 0.7, level: 0, marks: 25, every: 5, markLabels: (k) => k * 10 }); X.add(o.cyl.g, x, 0.16, CZ); X.tag(o.cyl.g, "Хэмжээст цилиндр 250 мл — шүүрсэн ус");
    const tx = X.text(s.n, { w: 1.0, size: 40, bg: "#ffffff" }); tx.position.set(x, 0.17, CZ + 0.72); tx.rotation.x = -Math.PI / 2; X.g.add(tx);
    X.label(s.n, [x, i % 2 ? 6.75 : 6.25, CZ]); o.lbl = X.label("", [x, 1.45, CZ + 0.5]); o.lbl.show(false); return o; });
  X.label("Жин", [BAL[0], 1.5, BAL[2]]); X.label("Хатаах шүүгээ 105 °C", [OX, 3.15, OZ]);
  const mlbl = X.label("", [BAL[0], 1.05, BAL[2] + 1.6], { cls: "big" });

  /* ---- төлөв ---- */
  let seed = newSeed(), drying = false, tDry = 0, onBal = -1, balVal = 0, cmode = "", infOn = false, tInf = 0, lastPlot = -1, dropAcc = 0, done = [], frame = 0, lastDryPlot = -1;
  // хатаалт ба нэвчилтийн цэгүүдийг тусад нь хадгалж, зөвхөн тухайн графикийн горимд зурна (хоёр процесс зэрэг явж болно)
  let dryH = [[], [], [], []], infH = [[], [], [], []];
  const CHC = { dry: { x: "Хатаасан хугацаа, цаг", y: "Жин (сав + хөрс), г", xr: [0, 24] }, inf: { x: "t, мин", y: "Шүүрсэн ус, мл", xr: [0, 360] } };
  const addPt = (m, i, x, y) => { (m === "dry" ? dryH : infH)[i].push([x, y]); if (cmode === m) X.plot(i, x, y); };
  const wField = (s) => { const d = X.p.days, th = s.wp + (s.fc - s.wp) * Math.exp(-d / s.td) + (d < 0.5 ? 0.3 * (s.ts - s.fc) : 0); return th / s.rb; }; // г ус / г хуурай хөрс
  function initDish() { const R = rng(seed); D.forEach((d) => { d.m0 = +(40 + R() * 6).toFixed(2); d.dry = 38 + R() * 8; d.w = wField(d.s) * (0.97 + R() * 0.06); d.x = 0; d.xo = 0; d.m1 = d.m2 = null; d.tDry = 0; }); }
  const mass = (d) => d.m0 + d.dry * (1 + d.w * (1 - d.x)) - d.dry * d.xo;
  function initCol() { C.forEach((o) => { o.pond = o.pond; o.pv = 0; o.zf = 0; o.inf = 0; o.D = 0; o.G = 0; o.brk = false; o.tb = null; o.te = null; o.fin = false; }); infOn = false; tInf = 0; lastPlot = -1; done = []; infH = [[], [], [], []]; }
  function setChart(m) { if (cmode !== m) { cmode = m; X.chartCfg(CHC[m]); } (m === "dry" ? dryH : infH).forEach((p, i) => X.plotSet(i, p)); }
  function goto(d, loc) { if (d.loc === loc) return; const p = loc === "tray" ? TRAY[d.i] : loc === "bal" ? BAL : OV[d.i], c = d.g.position, lift = Math.max(c.y, p[1]) + 1.6; d.loc = loc; d.mv.stop().go([c.x, lift, c.z], 0.3).go([p[0], lift, loc === "oven" ? 1.2 : p[2]], 0.45).go(loc === "oven" ? [p[0], p[1] + 0.25, 0.2] : [p[0], p[1] + 0.3, p[2]], 0.25).go(p, 0.3); }
  function conclude() {
    const got = D.filter((d) => d.m1 != null && d.m2 != null), fin = C.filter((o) => o.fin || (infOn && o.pv <= 0 && o.G < 0.5));
    const a = got.map((d) => `${d.s.n}: W = <b>${((d.m1 - d.m2) / (d.m2 - d.m0) * 100).toFixed(1)}%</b>`).join("; ");
    const b = fin.length ? " Ус барих чадвар: " + fin.map((o) => `${o.s.n} ${Math.round(o.V0 - o.D)} мл (${Math.round(o.D)} мл шүүрсэн)`).join("; ") + "." : "";
    const tip = fin.length >= 3 || got.length >= 3 ? " <b>Дүгнэлт:</b> элс усыг хурдан нэвтрүүлэх боловч бараг барихгүй — ургамал амархан гандана; шавар их ус барих ч удаан нэвчиж, барьсан усных нь ихэнх нь ургамалд хүрэхгүй (хатах цэг өндөр), агааржилт муу; <b>шавранцар</b> хөрс нэвчилт, ус барих чадвар хоёрыг тэнцвэртэй хослуулдаг тул ихэнх таримал ургамалд хамгийн тохиромжтой. Хүлэр ялзмаг ихтэй тул жингээсээ ч их ус шингээнэ — хөрс сайжруулагч." : "";
    if (a || b) X.result((a ? "Жингийн арга: " + a + "." : "") + b + tip);
  }

  return {
    title: "Хөрсний чийг — жингийн арга ба ус нэвчилт",
    goal: "Дөрвөн төрлийн хөрсний чийгийг хатааж жинлэх (гравиметрийн) аргаар тодорхойлж, ус нэвчих хурд ба ус барих чадварыг харьцуулан ургамлын өсөлттэй холбох.",
    kit: ["4 хөрсний дээж шаазан аяганд", "Техникийн жин (0.01 г)", "Хатаах шүүгээ (105 °C)", "4 шилэн багана (Ø 6 см), шүүлтүүр тор", "4 хэмжээст цилиндр 250 мл", "Ус, секунд хэмжигч"],
    theory: "<p><b>Жингийн чийг:</b> W = (m₁ − m₂) / (m₂ − m₀) · 100%, энд m₀ — хоосон аяга, m₁ — аяга + нойтон хөрс, m₂ — аяга + 105 °C-т <b>тогтмол жин</b> хүртэл хатаасан хөрс. (Хуурай хөрсний массад харьцуулдаг тул хүлэрт 100%-иас их гарч болно.)</p><p><b>Талбайн чийг багтаамж (FC)</b> — илүүдэл ус шүүрсний дараа хөрсөнд үлдэх ус; <b>хатах цэг (WP)</b> — ургамал авч чадахгүй болох чийг. <b>Ургамалд хүртээмжтэй ус = FC − WP</b>: элс ≈ 8%, шавранцар ≈ 18%, шавар ≈ 17%, хүлэр ≈ 35% (эзлэхүүнээр).</p><p><b>Нэвчилт (Дарсигийн хууль):</b> q = K·(h + L)/L. Шүүрэлтийн коэффициент K: элс ≈ 20 см/ц, шавранцар ≈ 2 см/ц, шавар &lt; 1 см/ц — ширхэг том байх тусам нүх сүв том, ус хурдан өнгөрнө; нарийн ширхэг (шавар) усыг капилляр хүчээр чанга барина.</p><p>Барьсан ус = асгасан − шүүрсэн.</p>",
    safety: "Хатаах шүүгээ халуун — дээжийг хавчаар, халуунаас хамгаалах бээлийгээр авна. Халуун аягыг шууд жин дээр тавихгүй (эксикаторт хөргөнө). Хөрстэй ажилласны дараа гараа угаана.",
    steps: ["Хөрсөө сонгоод «Жинлэх» дарж нойтон дээжийн жин m₁-ийг бүртгэнэ (4 хөрсөнд давтана)", "«Хатаах» дарж дээжүүдийг 105 °C-т 24 цаг хатаана (жин тогтворжихыг графикаас харна)", "Хатсан дээж бүрийг дахин жинлэж m₂ → чийг W%-ийг тооцно", "«Ус асгах» дарж 4 баганад ижил хэмжээний ус хийнэ", "Шүүрсэн усны эзлэхүүн, хугацааг харьцуулж ус барих чадварыг тооцно", "Аль хөрс ургамалд тохиромжтойг дүгнэнэ"],
    params: [
      { k: "soil", n: "Хөрсний дээж (жинлэх)", opts: SOIL.map((s, i) => [String(i), s.n]), v: "1" },
      { k: "days", n: "Борооноос хойш", u: "хоног", min: 0, max: 10, step: 1, v: 2 },
      { k: "temp", n: "Хатаах температур", opts: [["60", "60 °C (удаан)"], ["105", "105 °C (стандарт)"], ["250", "250 °C (органик шатна)"]], v: "105" },
      { k: "vol", n: "Баганад асгах ус", u: "мл", min: 100, max: 250, step: 10, v: 200 },
      { k: "spd", n: "Нэвчилтийн хурдасгуур", opts: [["2", "2 мин/с"], ["10", "10 мин/с"], ["30", "30 мин/с"]], v: "10" },
    ],
    actions: [{ k: "weigh", n: "Жинлэх", icon: "rec", pri: true }, { k: "dry", n: "Хатаах (24 ц)", icon: "fire" }, { k: "pour", n: "Ус асгах", icon: "drop" }, { k: "rec", n: "Шүүрэлтийг бүртгэх", icon: "check" }],
    chart: { x: "t, мин", y: "Шүүрсэн ус, мл", type: "line", series: SOIL.map((s, i) => ({ n: s.n, c: SC[i] })) },
    cols: ["Хөрс", "Хэмжилт", "Утга", "Тооцоо"],
    view: { pos: [0.3, 6.8, 16.4], target: [0.3, 2.5, 0] },
    reset() { seed = newSeed(); drying = false; tDry = 0; onBal = -1; balVal = 0; cmode = ""; lastDryPlot = -1; dryH = [[], [], [], []]; initDish(); initCol(); D.forEach((d) => { d.loc = "tray"; d.mv.jump(TRAY[d.i]); }); C.forEach((o) => o.cyl.setLevel(0)); setChart("inf"); X.result(null); X.act("dry", { n: "Хатаах (24 ц)", on: false }); },
    onParam(k) { if (k === "days") { const any = D.some((d) => d.m1 != null || d.x > 0); if (any) X.note("Шинэ дээж авлаа — жинлэлтийг эхнээс хийнэ"); const R = rng(seed); D.forEach((d) => { R(); R(); d.w = wField(d.s) * (0.97 + R() * 0.06); d.x = 0; d.xo = 0; d.m1 = d.m2 = null; d.tDry = 0; }); if (onBal >= 0) balVal = mass(D[onBal]) + X.noise(0.006); } },
    onAction(k) {
      if (k === "weigh") {
        if (drying) return X.note("Хатааж дуустал хүлээнэ (эсвэл «Хатаахыг зогсоох»)", true);
        const d = D[+X.p.soil || 0]; D.forEach((q) => { if (q !== d && q.loc === "bal") goto(q, "tray"); }); goto(d, "bal"); onBal = d.i; balVal = +(mass(d) + X.noise(0.006)).toFixed(2);
        if (d.x < 0.02) { d.m1 = balVal; X.row([d.s.n, "m₁ — нойтон (аяга + хөрс)", balVal.toFixed(2) + " г", `m₀ = ${d.m0.toFixed(2)} г`]); X.step(0); }
        else { d.m2 = balVal; const w = d.m1 != null ? (d.m1 - d.m2) / (d.m2 - d.m0) * 100 : null, tru = d.w * 100; if (dryH[0].length) setChart("dry"); // хатаалтын муруйг дахин харуулна
          X.row([d.s.n, `m₂ — ${d.tDry.toFixed(0)} ц, ${X.p.temp} °C`, balVal.toFixed(2) + " г", w != null ? `W = (${d.m1.toFixed(2)} − ${d.m2.toFixed(2)}) / (${d.m2.toFixed(2)} − ${d.m0.toFixed(2)}) = ${w.toFixed(1)}%` : "m₁ хэмжээгүй — чийгийг тооцох боломжгүй"]);
          if (w != null) { X.step(2); if (w < tru * 0.93) X.note("Дутуу хатсан — жин тогтворжоогүй байна", true); else if (w > tru * 1.08) X.note("Хэт өндөр температурт органик бодис шатаж, чийг илүү гарлаа", true); conclude(); } }
      } else if (k === "dry") {
        if (drying) { drying = false; X.act("dry", { n: "Хатаах (24 ц)", on: false }); D.forEach((d) => goto(d, "tray")); return; }
        if (D.every((d) => d.m1 == null)) X.note("Анхаар: нойтон жин m₁-ийг хатаахаас өмнө хэмжих ёстой", true);
        dryH = [[], [], [], []]; setChart("dry"); drying = true; tDry = 0; lastDryPlot = -1; onBal = -1; D.forEach((d) => goto(d, "oven")); X.act("dry", { n: "Хатаахыг зогсоох", on: true }); X.step(1);
      } else if (k === "pour") {
        initCol(); C.forEach((o) => { o.V0 = X.p.vol; o.pv = X.p.vol; o.cyl.setLevel(0); X.drop([CX[o.i], 6.6, CZ], SY0 + SH + 0.2, "#7cc4f0"); }); infOn = true; SOIL.forEach((s, i) => infH[i].push([0, 0])); setChart("inf"); X.step(3);
      } else if (k === "rec") {
        if (!infOn) return X.note("Эхлээд «Ус асгах» дарна", true); setChart("inf");
        C.forEach((o) => X.row([o.s.n, `Нэвчилт ${Math.round(tInf)} мин (V = ${o.V0} мл)`, `шүүрсэн ${Math.round(o.D + X.noise(0.6))} мл`, o.tb != null ? `эхний дусал ${o.tb < 1 ? (o.tb * 60).toFixed(0) + " с" : o.tb.toFixed(0) + " мин"}; барьсан ${Math.round(o.V0 - o.D - Math.max(0, o.pv))} мл` : o.pv > 0 ? "ус гадарга дээр тогтсон хэвээр" : "ус бүрэн шингэсэн, шүүрээгүй"])); X.step(4); conclude(); if (tInf > 60) X.step(5);
      }
    },
    tick(dt) {
      D.forEach((d) => d.mv.upd(dt));
      // хатаалт: 1 с = 2.4 цаг
      if (drying) {
        const dh = dt * 2.4, Tm = +X.p.temp; tDry += dh;
        D.forEach((d) => { if (d.loc !== "oven" || d.mv.busy) return; const tau = d.s.tau * (Tm < 100 ? 4.5 : Tm > 200 ? 0.5 : 1); d.x += (1 - d.x) * (1 - Math.exp(-dh / tau)); d.tDry += dh; if (Tm > 200) d.xo += (d.s.om / 100 * 0.85 - d.xo) * (1 - Math.exp(-dh / 5)); });
        if (tDry - lastDryPlot >= 0.5) { lastDryPlot = tDry; D.forEach((d) => addPt("dry", d.i, +Math.min(24, tDry).toFixed(1), +mass(d).toFixed(2))); }
        if (tDry >= 24) { drying = false; X.act("dry", { n: "Хатаах (24 ц)", on: false }); D.forEach((d) => goto(d, "tray")); X.note("24 цаг хатаалаа — дээжүүдийг дахин жинлэнэ"); }
      }
      mHeat.emissiveIntensity += ((drying ? 1.6 : 0) - mHeat.emissiveIntensity) * Math.min(1, dt * 3);
      D.forEach((d) => d.m.color.copy(d.cW).lerp(d.cD, clamp(d.x * 1.1, 0, 1)));
      // нэвчилт (Грин–Амптын загвар)
      if (infOn) {
        const dm = dt * (+X.p.spd || 10); let rem = dm;
        while (rem > 1e-9) { const h = Math.min(0.05, rem); rem -= h; tInf += h;
          for (const o of C) { const s = o.s, dth = s.ts - s.t0, cap = dth * AREA * LEN;
            if (o.pv > 0) { const hp = o.pv / AREA, q = o.brk ? s.K * (hp + LEN) / LEN * AREA : s.K * (1 + (hp + s.psi) / Math.max(o.zf, 0.25)) * AREA, dv = Math.min(o.pv, q * h); o.pv -= dv; o.inf += dv;
              if (!o.brk) { o.zf = o.inf / (AREA * dth); if (o.inf >= cap) { o.brk = true; o.tb = tInf; o.D += o.inf - cap; o.zf = LEN; } } else o.D += dv;
              if (o.pv <= 1e-6 && o.brk) { o.G = (s.ts - s.fc) * AREA * LEN; o.te = tInf; } }
            else if (o.G > 0) { const tau = (s.ts - s.fc) * LEN / s.K * 0.9, dg = o.G * (1 - Math.exp(-h / tau)); o.G -= dg; o.D += dg; if (o.G < 0.3 && !o.fin) { o.fin = true; } }
          } }
        if (tInf - lastPlot >= 1) { lastPlot = tInf; if (tInf <= 362) C.forEach((o) => addPt("inf", o.i, +tInf.toFixed(1), +o.D.toFixed(1))); }
        dropAcc += dt; if (dropAcc > 0.22) { dropAcc = 0; const act = C.filter((o) => o.brk && (o.pv > 0 || o.G > 0.5)); if (act.length) { const o = act[Math.floor(Math.random() * act.length)]; X.drop([CX[o.i], 2.58, CZ], 0.3 + o.cyl.y, o.i === 3 ? "#b98a4a" : "#7cc4f0"); } }
        C.forEach((o) => { if ((o.fin || (o.pv <= 0 && !o.brk)) && !done.includes(o.i) && tInf > 0.5) { done.push(o.i); if (done.length === 4) { conclude(); X.step(4); } } });
      }
      C.forEach((o) => { o.wet.scale.y = Math.max(0.001, clamp(o.zf / LEN, 0, 1) * SH); o.wet.visible = o.zf > 0.05; const ph = Math.max(0, o.pv) / 282.7; o.pond.scale.y = Math.max(0.001, ph); o.pond.visible = ph > 0.004; o.cyl.setLevel(clamp(o.D / 250, 0, 1));
        o.lbl.show(infOn); if (infOn) setIf(o.lbl, `${Math.round(o.D)} мл`); });
      if (++frame % 4 === 0) { const d = onBal >= 0 ? D[onBal] : null, on = d && d.loc === "bal" && !d.mv.busy; setIf(bal.scr, on ? balVal.toFixed(2) + " г" : "0.00 г"); setIf(mlbl, on ? `${d.s.n}: ${balVal.toFixed(2)} г` : "Жин: 0.00 г");
        setIf(ovScr, drying ? `${X.p.temp}°C  ${Math.min(24, tDry).toFixed(1)} ц` : "ЗОГССОН"); }
    },
    read: () => { const d = D[+X.p.soil || 0], w = d.m1 != null && d.m2 != null ? (d.m1 - d.m2) / (d.m2 - d.m0) * 100 : null; return [["Дээж", d.s.n], ["m₀ (аяга)", d.m0.toFixed(2), "г"], ["m₁", d.m1 != null ? d.m1.toFixed(2) : "—", "г"], ["m₂", d.m2 != null ? d.m2.toFixed(2) : "—", "г"], ["Чийг W", w != null ? w.toFixed(1) : "—", "%"], ["Нэвчилт", infOn ? Math.round(tInf) : "—", "мин"]]; },
    busy: () => drying || (infOn && done.length < 4) || D.some((d) => d.mv.busy),
    snap: () => ({ seed, drying, tDry, onBal, balVal, infOn, tInf, cmode, d: D.map((d) => [d.x, d.xo, d.m1, d.m2, d.tDry, d.loc]), c: C.map((o) => [o.V0 || 0, o.pv, o.zf, o.inf, o.D, o.G, o.brk ? 1 : 0, o.tb, o.fin ? 1 : 0]) }),
    load(s) {
      if (!s || !s.d) return; if (s.seed !== seed) { seed = s.seed; initDish(); }
      drying = !!s.drying; tDry = s.tDry || 0; onBal = s.onBal ?? -1; balVal = s.balVal || 0; infOn = !!s.infOn; tInf = s.tInf || 0; lastPlot = tInf; lastDryPlot = tDry; if ((s.cmode === "dry" || s.cmode === "inf") && s.cmode !== cmode) setChart(s.cmode);
      s.d.forEach((a, i) => { const d = D[i]; [d.x, d.xo, d.m1, d.m2, d.tDry] = a; if (a[5] !== d.loc) { d.loc = a[5]; d.mv.jump(a[5] === "tray" ? TRAY[i] : a[5] === "bal" ? BAL : OV[i]); } });
      (s.c || []).forEach((a, i) => { const o = C[i]; [o.V0, o.pv, o.zf, o.inf, o.D, o.G] = a; o.brk = !!a[6]; o.tb = a[7]; o.fin = !!a[8]; });
      X.act("dry", { n: drying ? "Хатаахыг зогсоох" : "Хатаах (24 ц)", on: drying });
    },
  };
}

/* =====================================================================================================
   craft — хүнсний шим тэжээл (nutri), найрлага таних сорил (foodtest), мод (wood), хэмжилт (measure), нэхмэл (textile)
   ===================================================================================================== */
L.sim("craft", (X, mode) => mode === "nutri" ? simNutri(X) : mode === "foodtest" ? simFoodTest(X) : mode === "measure" ? simMeasure(X) : mode === "textile" ? simTextile(X) : simWood(X));

/* ---------------- nutri — шим тэжээл, илчлэг ---------------- */
function simNutri(X) {
  const T = X.T;
  // түлхүүр, нэр, уураг, өөх тос, нүүрс ус (100 г-д), нэг порц (г), чөлөөт сахар (100 г-д), богино нэр
  const FOOD = [
    ["rice", "Цагаан будаа (агшаасан)", 2.7, 0.3, 28.2, 150, 0, "Будаа"], ["buuz", "Бууз (үхрийн махтай)", 11, 12, 20, 160, 0, "Бууз"], ["meat", "Хонины мах (чанасан)", 25, 21, 0, 100, 0, "Мах"],
    ["khuu", "Хуушуур", 10, 18, 24, 120, 0, "Хуушуур"], ["potato", "Төмс (чанасан)", 1.9, 0.1, 20, 150, 0, "Төмс"], ["salad", "Ногооны салат", 1.3, 0.2, 6, 120, 0, "Салат"],
    ["egg", "Өндөг (чанасан)", 12.6, 10.6, 1.1, 50, 0, "Өндөг"], ["bread", "Талх", 9, 3.2, 49, 60, 2, "Талх"], ["milk", "Сүү 3.2%", 3.2, 3.2, 4.7, 200, 0, "Сүү"],
    ["tarag", "Тараг", 3.5, 3.0, 5, 200, 0, "Тараг"], ["aaruul", "Ааруул", 30, 14, 38, 30, 8, "Ааруул"], ["apple", "Алим", 0.3, 0.2, 14, 150, 0, "Алим"],
    ["choc", "Сүүн шоколад", 7.6, 30, 59, 40, 50, "Шоколад"], ["soda", "Хийжүүлсэн ундаа", 0, 0, 10.6, 330, 10.6, "Ундаа"],
  ].map(([k, n, P, F, C, por, sug, sn], i) => ({ k, n, P, F, C, por, sug, sn, i, kcal: 4 * P + 9 * F + 4 * C }));
  const LAB = [["Төмсний чипс", 150, 6.5, 33, 50, 1.5], ["Жимсний тараг", 250, 3.0, 2.5, 13, 0.1], ["Шоколадтай жигнэмэг", 180, 6, 22, 65, 0.6], ["Бэлэн гоймон", 85, 9, 18, 60, 4.5]];
  const MEAL = { b: ["Өглөөний цай", 0.25], l: ["Өдрийн хоол", 0.35], d: ["Оройн хоол", 0.3], s: ["Завсрын хоол", 0.1] };
  function model(k) {
    const g = new T.Group(), A = (o, x = 0, y = 0, z = 0, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
    if (k === "rice") { A(ell(X, 0.5, 0.26, 0.5, "#f8fafc", 0, 0, 0, { r: 0.9 }), 0, 0.14); for (let i = 0; i < 8; i++) A(ell(X, 0.05, 0.03, 0.03, "#ffffff"), 0.3 * Math.cos(i * 2.4), 0.3 + 0.07 * Math.sin(i * 5), 0.3 * Math.sin(i * 2.4), i); }
    else if (k === "buuz") [[-0.28, -0.25], [0.28, -0.25], [-0.28, 0.28], [0.28, 0.28]].forEach(([x, z]) => { A(ell(X, 0.25, 0.2, 0.25, "#ead9b8", 0, 0, 0, { r: 0.6 }), x, 0.18, z); A(X.cyl(0.07, 0.1, 0.1, "#e2cfa8", { seg: 10 }), x, 0.34, z); });
    else if (k === "meat") { A(X.rbox(0.85, 0.16, 0.5, 0.06, "#7a4a32", { r: 0.7 }), 0, 0, 0, 0.3); A(X.rbox(0.7, 0.15, 0.45, 0.06, "#8a573a", { r: 0.7 }), 0.1, 0.15, 0.05, -0.4); }
    else if (k === "khuu") [0, 1].forEach((i) => { const m = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.11, 24, 1, false, 0, Math.PI), X.mat("#d9a441", { r: 0.6, side: 2 })); A(m, i * 0.12 - 0.2, 0.07 + i * 0.1, i * 0.1, i * 0.5); });
    else if (k === "potato") [[-0.25, 0, 0.3], [0.25, 0.1, -0.2], [0.05, -0.28, 1.2]].forEach(([x, z, r]) => A(ell(X, 0.3, 0.21, 0.23, "#e8d28a", 0, 0, 0, { r: 0.8 }), x, 0.2, z, r));
    else if (k === "salad") { for (let i = 0; i < 9; i++) A(ell(X, 0.2, 0.06, 0.15, i % 3 ? "#4caf50" : "#8bc34a", 0, 0, 0, { r: 0.7 }), 0.3 * Math.cos(i * 2.4), 0.07 + 0.035 * i, 0.3 * Math.sin(i * 2.4), i); for (let i = 0; i < 5; i++) A(X.box(0.26, 0.04, 0.05, i % 2 ? "#f97316" : "#ef4444"), 0.25 * Math.cos(i * 1.3), 0.3 + 0.02 * i, 0.25 * Math.sin(i * 1.3), i * 1.1); }
    else if (k === "egg") { A(ell(X, 0.21, 0.27, 0.21, "#fdf6e3", 0, 0, 0, { r: 0.4 }), -0.15, 0.2, 0).rotation.z = 1.3; const h = new T.Mesh(new T.SphereGeometry(0.21, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), X.mat("#fffdf5", { r: 0.4 })); h.rotation.x = Math.PI; A(h, 0.25, 0.21, 0.1); A(X.cyl(0.21, 0.21, 0.01, "#fffdf5"), 0.25, 0.21, 0.1); A(X.cyl(0.11, 0.11, 0.015, "#f5b301"), 0.25, 0.212, 0.1); }
    else if (k === "bread") [0, 1].forEach((i) => { A(X.rbox(0.9, 0.12, 0.85, 0.05, "#b57a3c", { r: 0.8 }), i * 0.15, i * 0.12, i * 0.1, i * 0.25); A(X.box(0.76, 0.01, 0.7, "#f2e2b8", { r: 0.9 }), i * 0.15, i * 0.12 + 0.117, i * 0.1, i * 0.25); });
    else if (k === "milk" || k === "tarag") { if (k === "milk") { const gl = A(X.cyl(0.3, 0.25, 1.0, X.glass(), { open: true, seg: 26 })); gl.renderOrder = 2; A(X.cyl(0.27, 0.23, 0.8, "#fbfaf2", { r: 0.3 }), 0, 0.03); } else { A(X.cyl(0.33, 0.26, 0.75, "#f8fafc", { r: 0.5 })); A(X.cyl(0.335, 0.3, 0.3, "#38bdf8", { r: 0.5 }), 0, 0.25); A(X.cyl(0.3, 0.3, 0.02, "#f5f1e4", { r: 0.3 }), 0, 0.74); } }
    else if (k === "aaruul") [[-0.22, -0.1, 0.2], [0.22, 0.05, -0.3], [0, 0.3, 0.9]].forEach(([x, z, r]) => { A(X.rbox(0.42, 0.15, 0.3, 0.06, "#efe6cf", { r: 0.9 }), x, 0, z, r); });
    else if (k === "apple") { const a = A(ell(X, 0.36, 0.33, 0.36, "#d9302c", 0, 0, 0, { r: 0.3 }), 0, 0.33); a.userData.keep = 1; A(X.cyl(0.015, 0.02, 0.14, "#5b3a1e"), 0, 0.62); A(ell(X, 0.12, 0.01, 0.06, "#4caf50"), 0.1, 0.72); }
    else if (k === "choc") { A(X.rbox(1.1, 0.08, 0.55, 0.03, "#5a3620", { r: 0.45 })); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) A(X.rbox(0.23, 0.05, 0.22, 0.02, "#6b4226", { r: 0.4 }), -0.4 + i * 0.265, 0.07, -0.13 + j * 0.26); }
    else if (k === "soda") { A(X.cyl(0.3, 0.3, 1.1, "#b91c1c", { m: 0.6, r: 0.3 })); A(X.cyl(0.27, 0.3, 0.06, "#d1d5db", { m: 0.9, r: 0.25 }), 0, 1.1); A(X.cyl(0.305, 0.305, 0.3, "#f8fafc", { m: 0.3, r: 0.4 }), 0, 0.45); }
    return g;
  }
  /* ---- 3D ---- */
  const PCX = -1.7, PCZ = 1.25;
  X.add(X.rbox(15.4, 0.5, 1.5, 0.05, "#e7e5e4", { r: 0.6 }), 0, 0, -2.45); X.tag(X.add(X.rbox(8.0, 0.1, 3.5, 0.08, "#475569", { r: 0.5 }), PCX, 0, PCZ), "Хоолны тавиур");
  X.tag(X.add(X.lathe([[0, 0.02], [1.0, 0.02], [1.45, 0.12], [1.5, 0.14], [1.48, 0.16], [1.0, 0.07], [0, 0.07]], "#ffffff", { r: 0.2, seg: 48 }), PCX, 0.1, PCZ), "Таваг (Ø 30 см)");
  const SL = { rice: [0, 0], buuz: [0.9, 0], meat: [0.45, -0.78], khuu: [-0.45, -0.78], potato: [-0.9, 0], salad: [-0.45, 0.78], egg: [0.45, 0.78], milk: [-2.3, -0.75], tarag: [-2.3, 0.75], soda: [-3.2, 0], bread: [2.3, -0.75], apple: [2.25, 0.8], aaruul: [3.25, 0.8], choc: [3.25, -0.7] };
  const MAIN = { rice: 1, buuz: 1, meat: 1, khuu: 1, potato: 1, salad: 1, egg: 1 };
  FOOD.forEach((f) => {
    const dx = -7.15 + f.i * 1.1, d = model(f.k); X.add(d, dx, 0.5, -2.45); X.tag(d, `${f.n} — ${Math.round(f.kcal)} ккал/100 г · дарж 1 порц (${f.por} г) нэмэх`, () => addFood(f, f.por));
    const tx = X.text(f.sn, { w: 0.98, size: 44, bg: "#ffffff" }); tx.position.set(dx, 0.25, -1.69); X.g.add(tx);
    f.tm = model(f.k); const s = SL[f.k]; f.base = MAIN[f.k] ? 0.72 : 1; X.add(f.tm, PCX + s[0], MAIN[f.k] ? 0.17 : 0.1, PCZ + s[1]); setVis(f.tm, false); X.tag(f.tm, `${f.n} — дарж 1 порц хасах`, () => addFood(f, -f.por)); f.g = 0;
  });
  // шошгоны тавиур — урд баруун буланд; оройн ирмэг нь анхны камераас арын эгнээний нэрсийн (тэр дундаа «Ундаа») доор харагдана
  const cardG = new T.Group(); X.add(cardG, 6.1, 0, 2.8, -0.3); cardG.scale.setScalar(0.82);
  cardG.add(X.rbox(1.9, 0.1, 1.1, 0.04, "#64748b", { r: 0.5 }));
  { const st = X.box(0.1, 1.48, 0.06, "#475569", { m: 0.4 }); st.position.set(0, 0.1, -0.5); st.rotation.x = 0.1; cardG.add(st); }
  const easel = new T.Group(); easel.position.set(0, 0.1, 0.35); easel.rotation.x = -0.42; cardG.add(easel);
  { const bk = X.box(1.72, 2.24, 0.05, "#94a3b8", { r: 0.5 }); bk.position.z = -0.035; easel.add(bk); const lip = X.box(1.72, 0.08, 0.12, "#64748b"); lip.position.z = 0.04; easel.add(lip); }
  const card = cvPlane(X, 1.6, 2.112, 500, 660, { lit: true }); card.mesh.position.set(0, 1.13, 0.0); easel.add(card.mesh); X.tag(card.mesh, "Савласан бүтээгдэхүүний шошго — илчлэгийг тооцоол");
  const sc = X.device({ w: 1.7, h: 0.5, d: 1.3, color: "#f1f5f9", label: "", screen: { w: 1.2, h: 0.28, y: 0.36, px: 260 } }); X.add(sc.g, 3.5, 0, 2.3, -0.15); X.tag(sc.g, "Гал тогооны жин — тавагны нийт жин");
  const tl = X.label("", [PCX, 0.42, PCZ + 1.6], { cls: "big" }); // тавагны урд ирмэг дээр

  const need = () => { const w = X.p.wt, bmr = X.p.sex === "m" ? 17.686 * w + 658.2 : 13.384 * w + 692.6; return bmr * (+X.p.pal || 1.6); };
  const tot = () => { let g = 0, P = 0, F = 0, C = 0, S = 0; for (const f of FOOD) { g += f.g; P += f.P * f.g / 100; F += f.F * f.g / 100; C += f.C * f.g / 100; S += f.sug * f.g / 100; } return { g, P, F, C, S, E: 4 * P + 9 * F + 4 * C }; };
  function addFood(f, dg) { f.g = clamp(f.g + dg, 0, 1500); refresh(); if (dg > 0) X.step(1); }
  function refresh() {
    for (const f of FOOD) { setVis(f.tm, f.g > 0); if (f.g > 0) f.tm.scale.setScalar(f.base * clamp(Math.cbrt(f.g / f.por), 0.6, 1.45)); }
    const t = tot(), mn = need() * MEAL[X.p.meal][1], e = t.E || 1, pp = 4 * t.P / e * 100, fp = 9 * t.F / e * 100, cp = 4 * t.C / e * 100, ok = (v, a, b) => v >= a && v <= b ? "#16a34a" : "#e11d48";
    X.bars(t.E > 0 ? [["Уураг %", +pp.toFixed(1), ok(pp, 10, 30)], ["Өөх тос %", +fp.toFixed(1), ok(fp, 25, 35)], ["Нүүрс ус %", +cp.toFixed(1), ok(cp, 45, 65)], ["Илчлэг %", +(t.E / mn * 100).toFixed(0), ok(t.E / mn * 100, 85, 115)]] : null);
    sc.scr.set(`${Math.round(t.g)} г`); tl.set(t.E > 0 ? `${Math.round(t.E)} ккал` : "Хоосон таваг");
  }
  function verdict() {
    const t = tot(), mn = need() * MEAL[X.p.meal][1]; if (!t.E) return X.result(null);
    const e = t.E, pp = 4 * t.P / e * 100, fp = 9 * t.F / e * 100, cp = 4 * t.C / e * 100, sp = 4 * t.S / e * 100, r = e / mn * 100, tips = [];
    if (r < 85) tips.push(`илчлэг дутуу (${r.toFixed(0)}%) — үндсэн хоол нэмнэ`); else if (r > 115) tips.push(`илчлэг их (${r.toFixed(0)}%) — порцоо багасгана`);
    if (pp < 10) tips.push("уураг дутуу — мах, өндөг, сүүн бүтээгдэхүүн нэмнэ"); else if (pp > 30) tips.push("уураг хэт их");
    if (fp > 35) tips.push("өөх тос их — шарсан хоол, шоколадыг багасгана"); else if (fp < 25) tips.push("өөх тос бага");
    if (cp > 65) tips.push("нүүрс ус их — будаа, талх, чихэрлэг зүйлийг багасгана"); else if (cp < 45) tips.push("нүүрс ус бага — будаа, төмс, талх нэмнэ");
    if (sp > 10) tips.push(`чөлөөт сахар ${sp.toFixed(0)}% (ДЭМБ: <10%) — ундаа, чихрийг хасна`);
    // ногоо, жимс: ДЭМБ өдөрт ≥400 г → энэ хоолны илчлэгийн хувьтай ижил хэсэг (өдрийн хоолонд 140 г, завсрын хоолонд 40 г)
    const fv = FOOD.find((f) => f.k === "salad").g + FOOD.find((f) => f.k === "apple").g, fvN = Math.round(400 * MEAL[X.p.meal][1] / 10) * 10;
    if (fv < fvN) tips.push(`ногоо, жимс бага (${Math.round(fv)} г; энэ хоолонд ≥${fvN} г — ДЭМБ: өдөрт ≥400 г)`);
    X.result(`${MEAL[X.p.meal][0]}: <b>${Math.round(e)} ккал</b> — хэрэгцээний (${Math.round(mn)} ккал) ${r.toFixed(0)}%. Уураг ${t.P.toFixed(0)} г (${pp.toFixed(0)}%), өөх тос ${t.F.toFixed(0)} г (${fp.toFixed(0)}%), нүүрс ус ${t.C.toFixed(0)} г (${cp.toFixed(0)}%). ${tips.length ? "⚠ " + tips.join("; ") + "." : "✓ <b>Тэнцвэртэй хоол</b> — илчлэг ба гурван шим тэжээлийн харьцаа зөвлөмжийн хүрээнд байна."}`);
    if (!tips.length) X.step(4);
  }
  function drawCard() { const a = LAB[+X.p.lab || 0], c = card.ctx; c.fillStyle = "#fffef7"; c.fillRect(0, 0, 500, 660); c.strokeStyle = "#111827"; c.lineWidth = 6; c.strokeRect(8, 8, 484, 644); c.fillStyle = "#111827"; c.textAlign = "left"; c.textBaseline = "middle";
    c.font = FONT(40, 800); c.fillText(a[0], 28, 52); c.font = FONT(27); c.fillText(`Цэвэр жин: ${a[1]} г`, 28, 100); c.fillRect(20, 126, 460, 8); c.font = FONT(30, 800); c.fillText("Тэжээллэг чанар (100 г-д)", 28, 168); c.fillRect(20, 196, 460, 3);
    [["Уураг", a[2] + " г"], ["Өөх тос", a[3] + " г"], ["Нүүрс ус", a[4] + " г"], ["Давс", a[5] + " г"], ["Илчлэг", "? ккал"]].forEach(([n, v], i) => { const y = 236 + i * 60; c.font = FONT(30, i === 4 ? 800 : 600); c.textAlign = "left"; c.fillText(n, 28, y); c.textAlign = "right"; c.fillText(v, 470, y); c.fillRect(20, y + 28, 460, 2); });
    c.textAlign = "left"; c.font = FONT(26, 800); c.fillStyle = "#b91c1c"; c.fillText("Даалгавар: бүтэн савлагааны", 28, 560); c.fillText("илчлэг хэдэн ккал вэ?", 28, 598); card.refresh(); }

  return {
    title: "Шим тэжээл, илчлэг — тэнцвэртэй хоолны таваг",
    goal: "Хоолны найрлагаас уураг, өөх тос, нүүрс усны хэмжээ ба илчлэгийг тооцоолж, өсвөр насны хүүхдийн хэрэгцээнд тохирсон тэнцвэртэй хоол зохиох; шошгоны мэдээллийг унших.",
    kit: ["14 төрлийн хүнсний загвар", "Таваг, тавиур", "Гал тогооны жин", "Хүнсний найрлагын хүснэгт (100 г-д)", "Савласан бүтээгдэхүүний шошго"],
    theory: "<p><b>Илчлэг:</b> 1 г уураг = <b>4 ккал</b>, 1 г нүүрс ус = <b>4 ккал</b>, 1 г өөх тос = <b>9 ккал</b>. E = 4·У + 9·Ө + 4·Н.</p><p><b>Өдрийн хэрэгцээ</b> = үндсэн солилцоо × хөдөлгөөний идэвх (PAL). 10–18 нас (Шофилд): хөвгүүд 17.69·m + 658, охид 13.38·m + 693 ккал (m — биеийн жин, кг).</p><p><b>Зөвлөмж (4–18 нас):</b> илчлэгийн 10–30% уураг, 25–35% өөх тос, 45–65% нүүрс уснаас. Чөлөөт сахар 10%-иас бага (ДЭМБ). Тавагны тал нь ногоо, жимс байвал зохино.</p><p>Шошго: бүтэн савлагааны илчлэг = (100 г-ын илчлэг) × жин / 100.</p>",
    safety: "Хүнсний лабораторид гараа угааж, цэвэр сав хэрэглэнэ. Түүхий мах, өндөгтэй ажилласан хутга, тавцанг тусад нь угаана. Туршилтын хүнсийг амсахгүй.",
    steps: ["Нас, хүйс, жин, идэвхээ оруулж хоолны хэрэгцээг тодорхойл", "Тавиурын арын эгнээнээс хүнс дээр дарж (эсвэл жагсаалтаас сонгож «Нэмэх») хоолоо бүрдүүл", "Графикаас шим тэжээлийн харьцааг ажигла (ногоон — хэвийн, улаан — хэвийн бус)", "«Бүртгэх» дарж найрлагын хүснэгт, үнэлгээг гарга", "Зөвлөмжийн дагуу хоолоо засаж тэнцвэртэй болго", "Шошгоны даалгавар: бүтэн савлагааны илчлэгийг тооцоолж «Шошго шалгах» дар"],
    params: [
      { k: "sex", n: "Хүйс", opts: [["m", "Хөвгүүн"], ["f", "Охин"]], v: "f" },
      { k: "wt", n: "Биеийн жин", u: "кг", min: 30, max: 90, step: 1, v: 52 },
      { k: "pal", n: "Хөдөлгөөний идэвх", opts: [["1.4", "Бага (суугаа)"], ["1.6", "Дунд"], ["1.8", "Идэвхтэй"], ["2.0", "Тамирчин"]], v: "1.6" },
      { k: "meal", n: "Хоолны цаг", opts: Object.entries(MEAL).map(([k, v]) => [k, `${v[0]} (${v[1] * 100}%)`]), v: "l" },
      { k: "food", n: "Хүнс", opts: FOOD.map((f) => [f.k, `${f.n} — ${Math.round(f.kcal)} ккал`]), v: "rice" },
      { k: "g", n: "Хэмжээ", u: "г", min: 10, max: 400, step: 10, v: 150 },
      { k: "lab", n: "Шошго (бүтээгдэхүүн)", opts: LAB.map((a, i) => [String(i), `${a[0]} ${a[1]} г`]), v: "0" },
      { k: "ans", n: "Савлагааны илчлэг (таны хариу)", u: "ккал", min: 0, max: 1000, step: 5, v: 0 },
    ],
    actions: [{ k: "add", n: "Нэмэх", icon: "plus", pri: true }, { k: "rem", n: "Хасах", icon: "minus" }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "clr", n: "Таваг хоослох", icon: "x" }, { k: "chk", n: "Шошго шалгах", icon: "check" }],
    chart: { x: "Илчлэгт эзлэх хувь", y: "%", yr: [0, 120] },
    cols: ["Хүнс", "г", "Уураг, г", "Өөх тос, г", "Нүүрс ус, г", "ккал"],
    view: { pos: [0, 8.1, 14.4], target: [0, 0.7, -0.4] },
    reset() { FOOD.forEach((f) => (f.g = 0)); X.result(null); drawCard(); refresh(); },
    onParam(k) { if (k === "food") { const f = FOOD.find((q) => q.k === X.p.food); X.setParam("g", clamp(f.por, 10, 400)); } else if (k === "lab") drawCard(); else if (k !== "g" && k !== "ans") { refresh(); X.step(0); } },
    onAction(k) {
      const f = FOOD.find((q) => q.k === X.p.food);
      if (k === "add") addFood(f, X.p.g); else if (k === "rem") addFood(f, -X.p.g); else if (k === "clr") { FOOD.forEach((q) => (q.g = 0)); refresh(); X.result(null); }
      else if (k === "rec") { const t = tot(); if (!t.E) return X.note("Таваг хоосон байна — хүнс нэмнэ", true); X.clearRows(); FOOD.filter((q) => q.g > 0).forEach((q) => X.row([q.n, q.g, +(q.P * q.g / 100).toFixed(1), +(q.F * q.g / 100).toFixed(1), +(q.C * q.g / 100).toFixed(1), Math.round(q.kcal * q.g / 100)])); X.row(["НИЙТ", Math.round(t.g), +t.P.toFixed(1), +t.F.toFixed(1), +t.C.toFixed(1), Math.round(t.E)]); X.step(2); X.step(3); verdict(); }
      else if (k === "chk") { const a = LAB[+X.p.lab || 0], tru = (4 * a[2] + 9 * a[3] + 4 * a[4]) * a[1] / 100, ok = Math.abs(X.p.ans - tru) <= tru * 0.04 + 3; X.note(ok ? "✓ Зөв тооцооллоо!" : "✗ Буруу — томьёогоо шалга", !ok);
        X.result(ok ? `Шошго: ${a[0]} — 100 г-д 4·${a[2]} + 9·${a[3]} + 4·${a[4]} = ${(4 * a[2] + 9 * a[3] + 4 * a[4]).toFixed(0)} ккал; бүтэн савлагаа (${a[1]} г) = <b>${tru.toFixed(0)} ккал</b> ✓ — өдрийн хэрэгцээний ${(tru / need() * 100).toFixed(0)}%.` : `Таны хариу ${X.p.ans} ккал буруу. Заавар: E<sub>100</sub> = 4·уураг + 9·өөх тос + 4·нүүрс ус, дараа нь × жин / 100.`); if (ok) X.step(5); }
    },
    tick() {},
    read: () => { const t = tot(), mn = need() * MEAL[X.p.meal][1]; return [["Илчлэг", String(Math.round(t.E)), "ккал"], ["Хэрэгцээ (энэ хоол)", String(Math.round(mn)), "ккал"], ["Өдрийн хэрэгцээ", String(Math.round(need())), "ккал"], ["Уураг", t.P.toFixed(0), "г"], ["Өөх тос", t.F.toFixed(0), "г"], ["Нүүрс ус", t.C.toFixed(0), "г"]]; },
    snap: () => ({ g: FOOD.map((f) => f.g) }),
    load(s) { if (!s || !s.g) return; FOOD.forEach((f, i) => (f.g = s.g[i] || 0)); drawCard(); refresh(); },
  };
}

/* ---------------- foodtest — хүнсний найрлага таних чанарын урвалууд ---------------- */
function simFoodTest(X) {
  const T = X.T;
  // нэр, өнгө, тунгалаг бус байдал, цардуул 0–3, ангижруулагч сахар 0–4, уураг 0–3, өөх тос 0–3, С витамин мг/100 г
  const S = [["Төмс (нухаш)", "#efe6c8", 0.6, 3, 1, 0, 0, 15], ["Сүү", "#fbfaf2", 0.92, 0, 2, 2, 2, 1], ["Өндөгний цагаан", "#f1eed6", 0.45, 0, 0, 3, 0, 0], ["Ургамлын тос", "#f2d450", 0.6, 0, 0, 0, 3, 0], ["Алимны шүүс", "#e6c060", 0.5, 0, 4, 0, 0, 5], ["Талх (усанд дэвтээсэн)", "#e8dcc0", 0.7, 3, 1, 1, 0, 0], ["Нимбэгний шүүс", "#f3efb0", 0.4, 0, 2, 0, 0, 50], ["Ааруул (нунтаг, усанд)", "#f4eedc", 0.85, 0, 1, 3, 2, 0]]
    .map(([n, c, op, st, su, pr, fa, vc], i) => ({ n, c, op, st, su, pr, fa, vc, i }));
  const TESTS = [["iod", "Иодын сорил (цардуул)", "I₂/KI"], ["ben", "Бенедиктийн сорил (сахар)", "Бенедикт"], ["biu", "Биуретийн сорил (уураг)", "Биурет"], ["eth", "Этанолын эмульс (өөх тос)", "Этанол"], ["dcp", "DCPIP (С витамин)", "DCPIP"]];
  const BEN = ["#3f8fe0", "#5aa84a", "#d8b92e", "#de7a2a", "#b5432a"], BENN = ["цэнхэр хэвээр", "ногоон", "шар", "улбар шар", "тоосгон улаан тунадас"], BIU = ["#7fb8ea", "#a59ad8", "#8560c8", "#6b3fb0"], BIUN = ["цэнхэр хэвээр", "цайвар ягаан", "нил ягаан", "хурц нил ягаан"];
  /* ---- 3D ---- */
  const RX = -1.6, RZ = 0.7, rk = X.rack(5, { gap: 0.9 }); X.add(rk.g, RX, 0, RZ); X.tag(rk.g, "Хуруу шилний тавиур");
  const HX = 4.4, HZ = 0.2, hp = X.hotplate(); X.add(hp.g, HX, 0, HZ); X.tag(hp.g, "Халаагч");
  const bath = X.vessel("beaker", { r: 0.95, h: 1.5, color: "#bfe3f5", op: 0.35, level: 0.62 }); X.add(bath.g, HX, hp.topY, HZ); X.tag(bath.g, "Усан халаагуур (≈80–90 °C)");
  const bub = X.bubbles({ x: HX, z: HZ, r: 0.7, y0: hp.topY + 0.1, y1: hp.topY + 0.95, size: 0.03, n: 40, speed: 0.9 });
  const TU = TESTS.map((t, i) => { const v = X.vessel("tube", { r: 0.2, h: 1.9, color: "#ffffff", op: 0.3, level: 0 }), home = [RX + rk.slots[i][0], 0.09, RZ]; X.add(v.g, ...home); X.tag(v.g, `${t[1]} — дарж сорил хийх`, () => run(i));
    const b = X.bottle({ label: t[2], color: ["#7a4a1e", "#1d6fd1", "#3f6fd6", "#e5e7eb", "#1e2f8f"][i], h: 1.15, r: 0.36 }); X.add(b, RX + rk.slots[i][0] * 1.25, 0, RZ - 1.9); X.tag(b, `Урвалж: ${t[2]} — дарж сорил хийх`, () => run(i));
    const tx = X.text(["Цардуул", "Сахар", "Уураг", "Өөх тос", "С витамин"][i], { w: 0.84, size: 40, bg: "#ffffff" }); tx.position.set(home[0], 0.012, RZ + 0.85); tx.rotation.x = -Math.PI / 2; X.g.add(tx);
    return { v, home, mv: mover(v.g), st: 0, p: 0, drops: 0, t: 0, obs: "", col: "#ffffff", op: 0.3, lvl: 0 }; });
  const dish = X.vessel("beaker", { r: 0.6, h: 0.9, color: "#efe6c8", op: 0.6, level: 0.6 }); X.add(dish.g, -5.6, 0, 0.9); X.tag(dish.g, "Шинжлэх дээж (усан ханд)");
  const sign = cvPlane(X, 2.6, 0.7, 520, 140, { lit: true }); sign.mesh.position.set(-5.6, 0.4, 2.1); sign.mesh.rotation.x = -0.6; X.g.add(sign.mesh);
  const PREST = [-5.32, 0.22, 0.78]; // дусаагуур ашиглаагүй үедээ дээжийн аяганд байна
  const pip = new T.Group(); X.g.add(pip); { const b = X.cyl(0.035, 0.012, 0.9, X.glass(), { seg: 10 }); pip.add(b); const bulb = ell(X, 0.1, 0.16, 0.1, "#dc2626", 0, 1.02, 0); pip.add(bulb); } const pmv = mover(pip); pip.position.set(...PREST); X.tag(pip, "Дусаагуур");
  const th = X.add(X.cyl(0.03, 0.03, 2.0, "#f8fafc", { r: 0.2 }), HX + 0.7, hp.topY + 0.2, HZ - 0.3); th.rotation.z = -0.2; X.tag(th, "Термометр");
  X.label("Усан халаагуур", [HX, 3.3, HZ]); const slbl = X.label("", [-5.6, 1.05, 1.35]), dlbl = X.label("", [TU[4].home[0], 2.9, RZ], { cls: "big" }); dlbl.show(false);
  /* ---- дээжийн тавиур: 8 хүнс + үл мэдэгдэх X, дарж дээж сонгоно (урд эгнээ 5, арын өндөр шатан дээр 4) ---- */
  const JN = ["Төмс", "Сүү", "Өндөг", "Тос", "Алим", "Талх", "Нимбэг", "Ааруул", "X ?"], JX = -5.95, JZ = -1.8;
  X.tag(X.add(X.rbox(3.2, 0.08, 2.1, 0.03, "#cbd5e1", { m: 0.5, r: 0.4 }), JX, 0, JZ), "Дээжийн тавиур — лонхон дээр дарж дээж сонгоно");
  X.add(X.rbox(3.2, 0.4, 0.95, 0.03, "#94a3b8", { m: 0.4, r: 0.5 }), JX, 0.08, JZ - 0.55);
  const JP = JN.map((_, i) => i < 5 ? [JX - 1.2 + i * 0.6, 0.08, JZ + 0.5] : [JX - 0.9 + (i - 5) * 0.6, 0.48, JZ - 0.55]);
  JN.forEach((nm, i) => { const g = new T.Group(), s = S[i];
    g.add(X.cyl(0.215, 0.215, 0.36, X.mat(s ? s.c : "#d9d4c4", { r: 0.55 }), { seg: 22 }));
    const gl = X.cyl(0.24, 0.24, 0.56, X.glass(), { seg: 22, open: true }); gl.renderOrder = 2; g.add(gl);
    const lid = X.cyl(0.255, 0.255, 0.08, i === 8 ? "#b91c1c" : "#1f2937", { r: 0.5 }); lid.position.y = 0.56; g.add(lid);
    const tx = X.text(nm, { w: 0.46, size: 44, bg: "#ffffff" }); tx.position.set(0, 0.24, 0.247); g.add(tx);
    X.add(g, ...JP[i]); X.tag(g, `${s ? s.n : "Үл мэдэгдэх X"} — дарж дээж сонгох`, () => pickJar(i)); });
  const jring = X.add(new T.Mesh(new T.TorusGeometry(0.3, 0.025, 8, 36), X.mat("#facc15", { e: "#facc15", ei: 0.8 })), 0, 0, 0); jring.rotation.x = Math.PI / 2;
  X.label("Дээжүүд", [JX, 1.55, JZ - 0.3]);
  function pickJar(i) { if (TU.some((u) => u.st === 1)) return X.note("Сорил явагдаж байна — дуустал хүлээнэ", true); X.setParam("samp", i === 8 ? "x" : String(i)); wash(); X.result(null); X.step(0); }

  let seed = newSeed(), heat = 0, guessed = false;
  const unk = () => Math.floor(rng(seed)() * S.length), cur = () => X.p.samp === "x" ? S[unk()] : S[+X.p.samp || 0], sname = () => X.p.samp === "x" ? "Үл мэдэгдэх X" : cur().n;
  function wash() { TU.forEach((u) => { u.st = 0; u.p = 0; u.drops = 0; u.t = 0; u.obs = ""; u.lvl = 0; u.mv.jump(u.home); }); guessed = false; const s = cur();
    { const jp = JP[X.p.samp === "x" ? 8 : clamp(+X.p.samp || 0, 0, 7)]; jring.position.set(jp[0], jp[1] + 0.03, jp[2]); } // сонгосон лонхыг тодруулна dish.setColor(X.p.samp === "x" ? "#d9d4c4" : s.c, X.p.samp === "x" ? 0.6 : s.op);
    const c = sign.ctx; c.fillStyle = "#fffbeb"; c.fillRect(0, 0, 520, 140); c.strokeStyle = "#b45309"; c.lineWidth = 6; c.strokeRect(4, 4, 512, 132); c.fillStyle = "#111827"; c.font = FONT(sname().length > 16 ? 38 : 48, 800); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(sname(), 260, 72); sign.refresh(); slbl.set("Дээж: " + sname()); dlbl.show(false); showBars(); }
  function showBars() { const s = cur(), d = TU.map((u) => u.st === 2); X.bars([["Цардуул", d[0] ? s.st * 4 / 3 : 0, "#312e81"], ["Сахар", d[1] ? s.su : 0, "#de7a2a"], ["Уураг", d[2] ? s.pr * 4 / 3 : 0, "#7c3aed"], ["Өөх тос", d[3] ? s.fa * 4 / 3 : 0, "#eab308"], ["С вит.", d[4] ? Math.min(4, s.vc / 12.5) : 0, "#16a34a"]]); }
  function run(i) {
    const u = TU[i]; if (u.st === 1) return; if (u.st === 2) return X.note("Энэ сорилыг хийчихсэн — дээжээ солих эсвэл «Шил угаах» дарна", true);
    const s = cur(); u.st = 1; u.t = 0; u.p = 0; u.drops = 0; u.lvl = i === 4 ? 0.3 : 0.38; u.col = i === 4 ? "#2540b0" : X.p.samp === "x" ? "#e3dcc8" : s.c; u.op = i === 4 ? 0.85 : s.op;
    pmv.stop().go([PREST[0], 1.9, PREST[2]], 0.25).go([-5.6, 1.9, 0.9], 0.15).go([-5.6, 0.75, 0.9], 0.2).go([-5.6, 1.9, 0.9], 0.2).go([u.home[0], 2.6, RZ], 0.4).wait(i === 4 ? 6 : 1.2).go([PREST[0], 1.9, PREST[2]], 0.5).go(PREST, 0.25);
    X.step(i === 1 ? 2 : i === 4 ? 4 : i === 0 ? 1 : 3); X.step(0);
  }
  function finish(i) {
    const u = TU[i], s = cur(), nm = sname(); let obs, con;
    if (i === 0) { obs = s.st ? "хар хөх өнгөтэй болсон" : "иодын шар хүрэн өнгө хэвээр"; con = s.st ? "цардуул БИЙ" : "цардуулгүй"; }
    if (i === 1) { obs = "халаахад: " + BENN[s.su]; con = ["ангижруулагч сахаргүй", "сахар маш бага (ул мөр)", "сахар дунд зэрэг", "сахар их", "сахар маш их"][s.su]; }
    if (i === 2) { obs = BIUN[s.pr]; con = ["уураггүй", "уураг бага", "уураг БИЙ", "уураг их"][s.pr]; }
    if (i === 3) { obs = s.fa ? `сүүн цагаан булингар (эмульс)${s.fa > 2 ? ", өтгөн" : ""}` : "тунгалаг хэвээр"; con = s.fa ? "өөх тос БИЙ" : "өөх тосгүй"; }
    if (i === 4) { const n = u.need; obs = n > 40 ? "40 дусалд өнгө арилсангүй" : `${u.drops} дусалд өнгөгүй болсон`; con = n > 40 ? "С витамин маш бага (<8 мг/100 г)" : `С витамин ≈ ${(300 / u.drops).toFixed(0)} мг/100 г`; }
    u.st = 2; u.obs = obs; X.row([nm, TESTS[i][1], obs, con]); showBars();
    if (TU.every((q) => q.st === 2)) { X.step(5); if (X.p.samp !== "x") X.result(`<b>${nm}</b>: ${["цардуул", "ангижруулагч сахар", "уураг", "өөх тос"].filter((_, k) => [s.st, s.su > 1, s.pr > 1, s.fa][k]).join(", ") || "үндсэн шим бодис илрээгүй"} агуулна${s.vc >= 10 ? `; С витаминаар баялаг (≈${s.vc} мг/100 г)` : ""}. Сорил бүр зөвхөн өөрийн бодист өвөрмөц өнгөний урвал өгдөг.`); else X.result("Үл мэдэгдэх дээжийн 5 сорил дууслаа. Үр дүнг бусад дээжийн хүснэгттэй харьцуулж «Таамаг» жагсаалтаас сонгоод «Таамаг шалгах» дар."); }
  }

  return {
    title: "Хүнсний найрлага таних чанарын сорилууд",
    goal: "Хүнсний дээжид цардуул, ангижруулагч сахар, уураг, өөх тос, С витамин байгаа эсэхийг өнгөний урвалаар илрүүлж, үл мэдэгдэх дээжийг таних.",
    kit: ["8 хүнсний дээж (усан ханд)", "Хуруу шил 5 ш, тавиур, дусаагуур", "Иодын уусмал (I₂/KI)", "Бенедиктийн урвалж, усан халаагуур", "Биуретийн урвалж (NaOH + CuSO₄)", "Этанол 96%, нэрмэл ус", "DCPIP 0.1% уусмал"],
    theory: "<p><b>Цардуул</b> + иод → <b>хар хөх</b> (иод амилозын мушгианд орно).</p><p><b>Ангижруулагч сахар</b> (глюкоз, фруктоз, лактоз, мальтоз) + Бенедиктийн урвалж, халаахад Cu²⁺ (цэнхэр) → Cu₂O: <b>ногоон → шар → улбар шар → тоосгон улаан</b> (их байх тусам улаан). Сахароз урвалд орохгүй.</p><p><b>Уураг</b> + Биурет (шүлтлэг орчинд Cu²⁺ пептидийн холбоотой нэгдэнэ) → <b>нил ягаан</b>.</p><p><b>Өөх тос</b> этанолд уусна; усанд юүлэхэд жижиг дуслууд болж <b>сүүн цагаан эмульс</b> үүсгэнэ.</p><p><b>С витамин</b> (аскорбины хүчил) хөх өнгийн DCPIP-ийг ангижруулж <b>өнгөгүй</b> болгоно. Өнгө арилгахад орсон дуслын тоо бага байх тусам С витамин их: C ≈ 300 / N мг/100 г (стандарт 1 мг/мл уусмал 3 дусал).</p>",
    safety: "Нүдний шил, бээлий, халад өмсөнө. Биуретийн урвалж шүлттэй — арьсанд хүрвэл усаар угаана. Этанол шатамхай — ил галаас хол байлгана. Халуун усан халаагуураас шилийг хавчаараар авна. Дээж, урвалжийг амсахгүй.",
    steps: ["Дээжээ сонго (эхлээд мэдэгдэж буй хүнс)", "«Иод» — цардуул илрүүл", "«Бенедикт» — усан халаагуурт халааж сахар илрүүл", "«Биурет» ба «Этанол» — уураг, өөх тосыг илрүүл", "«DCPIP» — өнгө арилтал дусааж С витаминыг тооцоол", "Бүх дээжийг шинжилж, «Үл мэдэгдэх X»-ийг таних"],
    params: [
      { k: "samp", n: "Дээж", opts: S.map((s) => [String(s.i), s.n]).concat([["x", "❓ Үл мэдэгдэх X"]]), v: "0" },
      { k: "guess", n: "Таамаг (X нь юу вэ?)", opts: S.map((s) => [String(s.i), s.n]), v: "0" },
    ],
    actions: [{ k: "iod", n: "Иод", icon: "drop", pri: true }, { k: "ben", n: "Бенедикт", icon: "fire" }, { k: "biu", n: "Биурет", icon: "drop" }, { k: "eth", n: "Этанол", icon: "drop" }, { k: "dcp", n: "DCPIP", icon: "drop" }, { k: "wash", n: "Шил угаах", icon: "reset" }, { k: "chk", n: "Таамаг шалгах", icon: "check" }],
    chart: { x: "Сорил", y: "Илрэлийн эрч (0–4)", yr: [0, 4] },
    cols: ["Дээж", "Сорил", "Ажиглалт", "Дүгнэлт"],
    view: { pos: [-0.6, 8.2, 13.6], target: [-0.6, 0.9, -0.3] }, // дээжийн тавиур (x ≈ −7.5) — халаагуур (x ≈ 5.7) бүгд багтана
    reset() { seed = newSeed(); heat = 0; X.result(null); wash(); },
    onParam(k) { if (k === "samp") { wash(); X.result(null); } },
    onAction(k) {
      const i = TESTS.findIndex((t) => t[0] === k); if (i >= 0) return run(i);
      if (k === "wash") { if (TU.some((u) => u.st === 1)) return X.note("Сорил явагдаж байна", true); wash(); }
      else if (k === "chk") { if (X.p.samp !== "x") return X.note("«Дээж» жагсаалтаас «Үл мэдэгдэх X»-ийг сонгоно", true); const n = TU.filter((u) => u.st === 2).length; if (n < 3) return X.note("Эхлээд дор хаяж 3 сорил хийнэ", true);
        const t = S[unk()], g = S[+X.p.guess || 0], ok = g.i === t.i; X.row(["Үл мэдэгдэх X", "Таамаг: " + g.n, ok ? "✓ зөв" : "✗ буруу", ok ? `X = ${t.n}` : "сорилын дүнг харьцуулж дахин оролд"]);
        X.result(ok ? `✓ Зөв! Үл мэдэгдэх X нь <b>${t.n}</b>: цардуул ${t.st ? "+" : "−"}, сахар ${t.su > 1 ? "+" : t.su ? "±" : "−"}, уураг ${t.pr > 1 ? "+" : t.pr ? "±" : "−"}, өөх тос ${t.fa ? "+" : "−"}, С витамин ${t.vc >= 10 ? "+" : "−"}.` : `✗ ${g.n} биш байна — сорилын дүнгүүдээ дахин харьцуул.`); X.note(ok ? "✓ Зөв таалаа!" : "✗ Буруу таамаг", !ok); if (ok) X.step(5); }
    },
    tick(dt) {
      pmv.upd(dt); let heating = false; const s = cur();
      TU.forEach((u, i) => {
        u.mv.upd(dt);
        if (u.st === 1) { u.t += dt;
          if (i === 0) { if (u.t > 1.3 && u.t - dt <= 1.3) { X.drop([u.home[0], 2.55, RZ], 0.9, "#b9741f"); u.lvl = 0.46; } if (u.t > 1.5) { u.p = clamp((u.t - 1.5) / 1.2, 0, 1); u.col = mix(mix(s.c, "#c98a2b", 0.45), s.st ? "#15183a" : mix(s.c, "#c98a2b", 0.45), u.p); u.op = lerp(s.op, s.st ? 0.95 : Math.max(0.5, s.op), u.p); } if (u.t > 2.9) finish(i); }
          else if (i === 1) { if (u.t > 1.3 && u.t - dt <= 1.3) { X.drop([u.home[0], 2.55, RZ], 0.9, "#2f7fd6"); u.lvl = 0.6; u.col = mix(s.c, "#3f8fe0", 0.75); u.op = 0.75; u.mv.wait(0.5).go([u.home[0], 2.6, RZ], 0.35).go([HX - 0.3, hp.topY + 2.2, HZ], 0.6).go([HX - 0.3, hp.topY + 0.25, HZ], 0.4); }
            if (u.t > 3.2 && u.t < 7.0) { heating = true; u.p = clamp((u.t - 3.4) / 3.2, 0, 1); const lv = s.su * u.p, a = Math.floor(lv), b = Math.min(4, a + 1); u.col = mix(BEN[a], BEN[b], lv - a); u.op = 0.78 + 0.17 * u.p * (s.su > 2 ? 1 : 0); }
            if (u.t >= 7.0 && u.t - dt < 7.0) u.mv.go([HX - 0.3, hp.topY + 2.2, HZ], 0.4).go([u.home[0], 2.6, RZ], 0.6).go(u.home, 0.35); if (u.t > 8.5) finish(i); }
          else if (i === 2) { if (u.t > 1.3 && u.t - dt <= 1.3) { X.drop([u.home[0], 2.55, RZ], 0.9, "#5aa7e6"); u.lvl = 0.52; } if (u.t > 1.5) { u.p = clamp((u.t - 1.5) / 1.6, 0, 1); u.col = mix(mix(s.c, BIU[0], 0.7), BIU[s.pr], u.p); u.op = 0.7; } if (u.t > 3.3) finish(i); }
          else if (i === 3) { if (u.t > 1.3 && u.t - dt <= 1.3) { X.drop([u.home[0], 2.55, RZ], 0.9, "#e5e7eb"); u.lvl = 0.62; u.col = "#eef4f8"; u.op = 0.22; } if (u.t > 1.6) { u.p = clamp((u.t - 1.6) / 1.5, 0, 1); u.col = mix("#eef4f8", s.fa ? "#ffffff" : "#eef4f8", u.p); u.op = 0.22 + (s.fa ? 0.25 * s.fa : 0) * u.p; } if (u.t > 3.3) finish(i); }
          else if (i === 4) { if (!u.need || u.t - dt <= 0) u.need = s.vc > 0 ? Math.max(2, Math.round(300 / s.vc + X.noise(0.4))) : 999; dlbl.show(true);
            if (u.t > 1.3) { const want = Math.min(Math.min(u.need, 41), Math.floor((u.t - 1.3) / 0.13)); while (u.drops < want) { u.drops++; if (u.drops % 2) X.drop([u.home[0], 2.55, RZ], 0.9, s.c); u.lvl = Math.min(0.9, 0.3 + u.drops * 0.014); }
              const f = clamp(u.drops / u.need, 0, 1); u.col = mix("#2540b0", mix(s.c, "#f5f0e0", 0.4), f ** 1.5); u.op = lerp(0.85, 0.35, f); setIf(dlbl, `${u.drops} дусал`); if (u.drops >= Math.min(u.need, 41)) { if (u.drops > 40) u.drops = 40; finish(i); } } }
        }
        u.v.setLevel(u.st ? u.lvl : 0); if (u.st && (u.col !== u._c || u.op !== u._o)) { u._c = u.col; u._o = u.op; u.v.setColor(u.col, u.op); }
      });
      heat += ((heating ? 1 : 0.25) - heat) * Math.min(1, dt * 2); hp.set(heat); bub.set(heating ? 0.9 : 0.15);
    },
    read: () => [["Дээж", sname()]].concat(TU.map((u, i) => [["Цардуул", "Сахар", "Уураг", "Өөх тос", "С вит."][i], u.st === 2 ? u.obs : u.st === 1 ? "…" : "—"])),
    busy: () => TU.some((u) => u.st === 1),
    snap: () => ({ seed, u: TU.map((u) => [u.st === 1 ? 0 : u.st, u.drops, u.obs, u.col, u.op, u.lvl]) }),
    load(s) { if (!s || !s.u) return; if (s.seed !== seed) { seed = s.seed; } s.u.forEach((a, i) => { const u = TU[i]; if (u.st === 1) return; [u.st, u.drops, u.obs, u.col, u.op, u.lvl] = a; }); showBars(); },
  };
}

/* ---------------- wood — модны шинж чанар ---------------- */
function simWood(X) {
  const T = X.T;
  // нэр, нягт (12%, кг/м³), Бринелийн хатуулаг (Н/мм²), уян харимхайн модуль E (ГПа), гулзайлтын бат бэх (МПа), өнгө (цайвар, бараан), үеийн зай, ногоон модны чийг %, тэмдэглэл
  const SP = [
    ["Шинэс", 660, 28, 14.3, 97, "#c98a55", "#8f4f28", 7, 60, "давирхайлаг, ялзралд тэсвэртэй"], ["Нарс", 510, 20, 12.0, 85, "#e3bf86", "#b8803f", 10, 100, "зөөлөн, боловсруулахад хялбар"], ["Хус", 640, 30, 14.2, 110, "#ecdcc0", "#d3bb93", 4, 75, "жигд бүтэцтэй, бат бөх"],
    ["Улиас", 490, 17, 11.2, 60, "#efe6d2", "#dccdb0", 5, 110, "хөнгөн, зөөлөн, үнэргүй"], ["Царс", 690, 37, 12.3, 95, "#b98d5a", "#7d5a33", 6, 80, "хатуу, сүвэрхэг цагираг, тод зураглал"], ["Гацуур", 450, 15, 11.3, 72, "#eed9a8", "#cfae6e", 8, 90, "хөнгөн, дуу сайн дамжуулна"], // E/ρ ≈ 25 — хамгийн их (резонансын мод)
  ].map(([n, rho, hb, E, mor, c1, c2, ring, green, note], i) => ({ n, rho, hb, E, mor, c1, c2, ring, green, note, i }));
  const COND = { kiln: ["Зуухны хатаалттай (≈8%)", () => 8], air: ["Агаарын хуурай (≈13%)", () => 13], wet: ["Чийгтэй агуулахад (≈24%)", () => 24], green: ["Шинэ тайрсан (ногоон)", (s) => s.green] };
  const USE = { floor: ["Шалны хавтан", "hb", "хатуулаг их байх тусам элэгдэл, хонхойлтод тэсвэртэй"], out: ["Гадна талын хашаа, тавцан", "out", "ялзралд тэсвэртэй, нягт, давирхайлаг мод хэрэгтэй"], carve: ["Сийлбэр, тоглоом", "soft", "зөөлөн, жигд бүтэцтэй мод сийлэхэд амар"], music: ["Хөгжмийн зэмсгийн цар (морин хуур)", "spec", "хөнгөн мөртлөө хөшүүн (E/ρ их) мод дууг сайн цуурайтуулна"], furn: ["Тавилга (сандал, ширээ)", "furn", "бат бөх, хатуу, гоё зураглалтай мод"] };
  function grainTex(s, end) { const [cv, c] = cv2d(end ? 128 : 384, end ? 128 : 128), R = rng(s.i * 97 + (end ? 5 : 1)); c.fillStyle = s.c1; c.fillRect(0, 0, cv.width, cv.height);
    if (end) { c.strokeStyle = s.c2; for (let r = 6; r < 200; r += s.ring * (0.7 + R() * 0.6)) { c.lineWidth = 1 + R() * 1.6; c.globalAlpha = 0.55 + R() * 0.4; c.beginPath(); c.arc(40 + s.i * 8, 150, r, 0, 7); c.stroke(); } if (s.n === "Царс") { c.globalAlpha = 0.5; c.lineWidth = 1; for (let a = 0; a < 26; a++) { const an = -Math.PI * (0.1 + 0.8 * a / 26); c.beginPath(); c.moveTo(40 + s.i * 8 + Math.cos(an) * 20, 150 + Math.sin(an) * 20); c.lineTo(40 + s.i * 8 + Math.cos(an) * 190, 150 + Math.sin(an) * 190); c.stroke(); } } }
    else { for (let y = 2; y < 128; y += s.ring * (0.6 + R() * 0.8)) { c.strokeStyle = s.c2; c.lineWidth = 0.8 + R() * (s.ring > 6 ? 2.6 : 1.2); c.globalAlpha = 0.35 + R() * 0.5; const ph = R() * 6, am = 1 + R() * 3; c.beginPath(); for (let x = 0; x <= 384; x += 8) { const yy = y + Math.sin(x * 0.012 + ph) * am + Math.sin(x * 0.045 + ph * 2) * 0.6; x ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.stroke(); }
      c.globalAlpha = 0.35; c.fillStyle = s.c2; const nd = s.n === "Царс" ? 260 : s.n === "Хус" || s.n === "Улиас" ? 120 : 40; for (let k = 0; k < nd; k++) c.fillRect(R() * 384, R() * 128, 2 + R() * 7, 1);
      if (s.n === "Нарс" || s.n === "Гацуур" || s.n === "Шинэс") { c.globalAlpha = 0.8; const kx = 90 + R() * 200, ky = 30 + R() * 70; c.fillStyle = "#6b3f1d"; c.beginPath(); c.ellipse(kx, ky, 9, 6, 0, 0, 7); c.fill(); c.strokeStyle = s.c2; c.lineWidth = 1.5; for (let q = 1; q < 4; q++) { c.beginPath(); c.ellipse(kx, ky, 9 + q * 5, 6 + q * 3, 0, 0, 7); c.stroke(); } } }
    c.globalAlpha = 1; return cvTex(X, cv); }
  SP.forEach((s) => { s.tl = grainTex(s, false); s.te = grainTex(s, true); s.ml = new T.MeshStandardMaterial({ map: s.tl, roughness: 0.75 }); s.me = new T.MeshStandardMaterial({ map: s.te, roughness: 0.8 }); });
  const BL = 1.5, BH = 0.4, BW = 0.6, blockGeo = new T.BoxGeometry(BL, BH, BW); blockGeo.translate(0, BH / 2, 0);
  /* ---- 3D ---- */
  X.add(X.rbox(13.6, 0.5, 1.3, 0.04, "#8b6b47", { r: 0.8 }), 0, 0, -2.5);
  const HOME = SP.map((s, i) => [-5.5 + i * 2.2, 0.5, -2.5]);
  SP.forEach((s, i) => { const b = new T.Mesh(blockGeo, [s.me, s.me, s.ml, s.ml, s.ml, s.ml]); X.add(b, ...HOME[i]); s.row = b; X.tag(b, `${s.n} — ${s.note} · дарж сонгох`, () => { X.setParam("sp", String(i)); pickSp(); });
    const tx = X.text(s.n, { w: 0.95, size: 44, bg: "#ffffff" }); tx.position.set(HOME[i][0], 0.26, -1.84); X.g.add(tx); });
  const spec = new T.Mesh(blockGeo, [SP[0].me, SP[0].me, SP[0].ml, SP[0].ml, SP[0].ml, SP[0].ml]); X.g.add(spec); const smv = mover(spec); X.tag(spec, "Сорьц 150 × 60 × 40 мм");
  const dent = new T.Mesh(new T.CircleGeometry(0.05, 20), X.mat("#3b2413", { r: 0.9 })); dent.rotation.x = -Math.PI / 2; dent.position.set(0.3, BH + 0.003, 0); spec.add(dent);
  // жин
  const P_BAL = [-5.6, 0.7, 0.9], bal = X.device({ w: 2.0, h: 0.62, d: 2.2, color: "#eef2f7", label: "", screen: { w: 1.25, h: 0.34, y: 0.42, px: 280 } }); X.add(bal.g, P_BAL[0], 0, P_BAL[2] + 0.25); X.add(X.box(1.8, 0.05, 1.2, "#d1d5db", { m: 0.85, r: 0.25 }), P_BAL[0], 0.65, P_BAL[2] - 0.1); X.tag(bal.g, "Жин (0.1 г) ба штангенциркуль");
  // хатуулгийн пресс
  const P_PR = [-2.4, 0.42, 0.9]; X.add(X.rbox(2.2, 0.42, 1.6, 0.06, "#334155", { m: 0.4, r: 0.4 }), P_PR[0], 0, P_PR[2]); [-0.9, 0.9].forEach((x) => X.add(X.cyl(0.08, 0.08, 3.0, "#c7ccd4", { m: 0.85, r: 0.25 }), P_PR[0] + x, 0.42, P_PR[2])); X.add(X.rbox(2.2, 0.3, 0.6, 0.05, "#334155", { m: 0.4 }), P_PR[0], 3.3, P_PR[2]);
  const ram = new T.Group(); X.add(ram, P_PR[0] + 0.3, 0, P_PR[2]); { const r = X.cyl(0.12, 0.12, 1.6, "#9ca3af", { m: 0.85, r: 0.25 }); r.position.y = 0.12; ram.add(r); ram.add(ell(X, 0.1, 0.1, 0.1, "#e5e7eb", 0, 0.1, 0, { m: 0.95, r: 0.1 })); } X.tag(ram, "Ган бөмбөлөг Ø 10 мм, ачаа 1000 Н (Бринелийн арга)");
  const prScr = X.screen(1.2, 0.36, { px: 260 }); prScr.mesh.position.set(P_PR[0], 3.45, P_PR[2] + 0.31); X.g.add(prScr.mesh);
  // чийг хэмжигч
  const P_MO = [0.9, 0, 1.2], mm = X.device({ w: 1.1, h: 0.5, d: 1.9, color: "#f59e0b", label: "", screen: { w: 0.8, h: 0.26, y: 0.36, px: 220 } }); const mmg = new T.Group(); mmg.add(mm.g); mm.g.position.y = 0; X.g.add(mmg); const mmv = mover(mmg); const MMH = [P_MO[0] + 1.4, 0, P_MO[2] + 0.6]; mmg.position.set(...MMH); X.tag(mmg, "Зүүт чийг хэмжигч (цахилгаан эсэргүүцлээр)");
  [-0.2, 0.2].forEach((x) => { const p = X.cyl(0.02, 0.005, 0.25, "#e5e7eb", { m: 0.9 }); p.rotation.x = Math.PI; p.position.set(x, 0, -0.8); mmg.add(p); });
  // гулзайлт
  const P_BE = [5.2, 0, 0.9], SPAN = 3.6; X.add(X.rbox(4.6, 0.2, 1.4, 0.05, "#334155", { m: 0.4 }), P_BE[0], 0, P_BE[2]);
  [-1, 1].forEach((s) => { const sup = X.add(X.cyl(0.02, 0.22, 2.4, "#94a3b8", { m: 0.7, seg: 4 }), P_BE[0] + s * SPAN / 2, 0.2, P_BE[2]); sup.rotation.y = Math.PI / 4; });
  const NSEG = 12, beam = []; for (let i = 0; i < NSEG; i++) { const b = new T.Mesh(new T.BoxGeometry(4.0 / NSEG + 0.004, 0.1, 0.2), SP[0].ml); X.g.add(b); beam.push(b); } X.tag(beam[6], "Гулзайлтын сорьц 400 × 20 × 10 мм (тулгуурын зай 360 мм)");
  const hook = new T.Group(); X.g.add(hook); hook.add(X.cyl(0.015, 0.015, 0.9, "#111827")); const wts = [0, 1, 2, 3].map((i) => { const w = X.cyl(0.36, 0.36, 0.16, "#475569", { m: 0.7, r: 0.35 }); w.position.y = -0.2 - i * 0.17; hook.add(w); return w; }); hook.children[0].position.y = 0; X.tag(hook, "Ачааны туухай");
  const dial = X.device({ w: 1.0, h: 0.9, d: 0.4, color: "#e5e7eb", label: "", screen: { w: 0.8, h: 0.4, y: 0.62, px: 220 } }); X.add(dial.g, P_BE[0], 3.3, P_BE[2] - 0.5); X.add(X.cyl(0.03, 0.03, 3.3, "#c7ccd4", { m: 0.85 }), P_BE[0], 0.2, P_BE[2] - 0.62); X.tag(dial.g, "Хазайлт хэмжигч (0.01 мм)");
  X.label("Жин, хэмжээ", [P_BAL[0], 1.9, P_BAL[2]]); X.label("Хатуулаг", [P_PR[0], 4.1, P_PR[2]]); X.label("Чийг", [P_MO[0] + 0.6, 1.5, P_MO[2]]); X.label("Гулзайлт", [P_BE[0], 4.6, P_BE[2]]);
  const rl = X.label("", [0, 3.4, -2.5], { cls: "big" });

  let seed = newSeed(), res = {}, busy = 0, op = null, ramY = 2.0, defl = 0, deflT = 0, broke = false, hangKg = 0, bendPts = {};
  const IB = 20 * 10 ** 3 / 12, LB = 360; // сорьцын хөндлөн огтлолын инерцийн момент b·h³/12 (мм⁴), тулгуурын зай (мм)
  const sp = () => SP[+X.p.sp || 0], mc = (s = sp()) => COND[X.p.cond][1](s);
  const adj = (v, a, w) => v * Math.max(0.3, 1 - a * (Math.min(w, 30) - 12));
  const prop = (s, w) => ({ rho: s.rho * (1 + w / 100) / 1.12 / (1 + 0.0045 * (Math.min(w, 30) - 12)), hb: adj(s.hb, 0.03, w), E: adj(s.E, 0.015, w), mor: adj(s.mor, 0.035, w) });
  const R = (s) => (res[s.i] ||= {});
  function pickSp() { const s = sp(); spec.material = [s.me, s.me, s.ml, s.ml, s.ml, s.ml]; beam.forEach((b) => (b.material = s.ml)); SP.forEach((q) => (q.row.visible = q !== s)); smv.jump(HOME[s.i]); dent.visible = false; defl = deflT = 0; broke = false; hangKg = 0; rl.set(`Сонгосон: ${s.n}`); showBars(); }
  function showBars() {
    const k = X.p.prop, s = sp();
    if (k === "df") { X.bars(null); X.chartCfg({ x: `Ачаа F, Н (${s.n})`, y: "Хазайлт δ, мм", type: "both", fit: true }); X.plotSet(0, bendPts[s.i] || []); return; }
    const U = { rho: "Нягт, кг/м³", hb: "Хатуулаг HB, Н/мм²", E: "E, ГПа", mc: "Чийг, %" }[k]; X.chartCfg({ x: "Модны төрөл", y: U, fit: false });
    const l = SP.filter((q) => res[q.i] && res[q.i][k] != null).map((q) => [q.n, res[q.i][k], q.c2]); X.plotSet(0, []); X.bars(l.length ? l : null);
  }
  function start(kind) {
    if (busy > 0) return X.note("Өмнөх сорил дуустал хүлээнэ", true); const s = sp(), w = mc(), p = prop(s, w), rr = rng(seed + s.i * 13 + kind.length); op = kind; X.step(0);
    if (kind === "mass") { busy = 2.2; smv.stop().go([spec.position.x, 1.8, spec.position.z], 0.3).go([P_BAL[0], 1.8, P_BAL[2] - 0.1], 0.5).go([P_BAL[0], P_BAL[1], P_BAL[2] - 0.1], 0.3).wait(1.0, () => { const Lm = 150 + (rr() - 0.5) * 0.8, Wm = 60 + (rr() - 0.5) * 0.5, Hm = 40 + (rr() - 0.5) * 0.5, V = Lm * Wm * Hm / 1000, m = p.rho / 1000 * V * (0.98 + rr() * 0.04) + X.noise(0.05), rho = m / V * 1000; R(s).rho = Math.round(rho); R(s).m = m; X.row([s.n, "Нягт", `${Lm.toFixed(1)}×${Wm.toFixed(1)}×${Hm.toFixed(1)} мм; m = ${m.toFixed(1)} г`, `ρ = m/V = ${Math.round(rho)} кг/м³`]); X.step(1); X.setParam("prop", "rho"); showBars(); }); }
    else if (kind === "hard") { busy = 4.2; smv.stop().go([spec.position.x, 1.9, spec.position.z], 0.3).go([P_PR[0], 1.9, P_PR[2]], 0.5).go(P_PR, 0.3).wait(2.6, () => { const hb = p.hb * (0.95 + rr() * 0.1), h2 = Math.min(4.9, 2000 / (Math.PI * 10 * hb)), d = Math.sqrt(100 - (10 - h2) ** 2) + X.noise(0.05), HB = 2000 / (Math.PI * 10 * (10 - Math.sqrt(100 - d * d))); R(s).hb = +HB.toFixed(1); dent.visible = true; dent.scale.setScalar(d / 10 * 1.6); /* CircleGeometry Ø10 мм → бодит d-ээс 1.6 дахин томруулж харуулна */ X.row([s.n, "Хатуулаг (Бринель)", `F = 1000 Н, D = 10 мм; хонхрын d = ${d.toFixed(2)} мм`, `HB = ${HB.toFixed(1)} Н/мм²`]); X.step(2); X.setParam("prop", "hb"); showBars(); }); }
    else if (kind === "moist") { busy = 2.4; const q = spec.position; mmv.stop().go([q.x - 0.25, q.y + BH + 0.9, q.z + 0.8], 0.5).go([q.x - 0.25, q.y + BH + 0.2, q.z + 0.8], 0.3).wait(1.0, () => { const v = Math.min(60, w) * (0.97 + rr() * 0.06) + X.noise(0.3); R(s).mc = +v.toFixed(1); X.row([s.n, "Чийг", `зүүт хэмжигч: ${w > 60 ? ">60" : v.toFixed(1)} %`, v < 10 ? "хэт хуурай" : v <= 15 ? "тавилгад тохирно (8–15%)" : v <= 20 ? "барилгад болно (≤20%)" : "нойтон — хатаах шаардлагатай"]); X.step(3); X.setParam("prop", "mc"); showBars(); }).go(MMH, 0.5); }
    else if (kind === "bend") { // 1 кг-аар нэмж ачаалж, алхам бүрт хазайлтыг уншина
      busy = 1; defl = deflT = 0; broke = false; hangKg = 0; bendPts[s.i] = [[0, 0]];
      op = { kind, s, p, n: X.p.load, k: 0, tt: 0, rr, kE: 0.98 + rr() * 0.04 };
      X.setParam("prop", "df"); showBars(); }
  }
  function bendStep() { // дараагийн 1 кг ачааг өлгөнө
    const o = op, F = (o.k + 1) * 9.81, sig = 3 * F * LB / (2 * 20 * 100); o.k++; hangKg = o.k;
    if (sig > o.p.mor) { broke = true; o.sig = sig; return endBend(); }
    deflT = F * LB ** 3 / (48 * o.p.E * 1000 * IB) * o.kE; bendPts[o.s.i].push([+F.toFixed(1), +Math.max(0, deflT + X.noise(0.012)).toFixed(3)]);
    if (X.p.prop === "df" && sp() === o.s) X.plotSet(0, bendPts[o.s.i]);
    if (o.k >= o.n) endBend();
  }
  function endBend() {
    const o = op, s = o.s, pts = bendPts[s.i].slice(1), f = pts.length >= 2 ? X.linfit(bendPts[s.i]) : null; busy = 0; op = null;
    const E = f && f.a > 0 ? LB ** 3 / (48 * IB * f.a) / 1000 : null; if (E) R(s).E = +E.toFixed(1);
    if (broke) { X.row([s.n, "Гулзайлт", `${o.k} кг-д (F = ${(o.k * 9.81).toFixed(0)} Н, σ = 3FL/(2bh²) = ${o.sig.toFixed(0)} МПа) ХУГАРСАН`, `бат бэх ≈ ${o.p.mor.toFixed(0)} МПа${E ? `; хугарахаас өмнөх налалтаас E = ${E.toFixed(1)} ГПа` : ""}`]); X.note("Сорьц хугарлаа!", true); }
    else if (E) X.row([s.n, "Гулзайлт", `${pts.length} алхам, F ≤ ${pts[pts.length - 1][0]} Н; налалт k = δ/F = ${(f.a * 1000).toFixed(1)} мкм/Н (R² = ${f.r2.toFixed(3)})`, `E = L³/(48·I·k) = ${E.toFixed(1)} ГПа`]);
    else X.row([s.n, "Гулзайлт", `F = ${pts.length ? pts[0][0] : 0} Н — нэг цэгээр налалт тооцохгүй`, "ачааг 2 кг-аас их болгож давтана"]);
    X.step(4); showBars();
  }

  return {
    title: "Модны шинж чанар — нягт, хатуулаг, чийг, хөшүүн чанар",
    goal: "Монгол орны зургаан төрлийн модны нягт, хатуулаг, чийг, гулзайлтын хөшүүн чанарыг хэмжиж харьцуулан, зориулалтад тохирох модыг сонгох.",
    kit: ["6 төрлийн модны сорьц 150×60×40 мм", "Жин (0.1 г), штангенциркуль", "Бринелийн хатуулгийн пресс (Ø10 мм бөмбөлөг)", "Зүүт чийг хэмжигч", "Гулзайлтын тавиур, туухай, хазайлт хэмжигч"],
    theory: "<p><b>Нягт:</b> ρ = m / V. Модны нягт их байх тусам ерөнхийдөө хатуу, бат бөх.</p><p><b>Бринелийн хатуулаг:</b> D диаметртэй ган бөмбөлгийг F хүчээр шахахад үлдэх d диаметртэй хонхроор: <b>HB = 2F / (πD·(D − √(D² − d²)))</b>.</p><p><b>Чийг:</b> W = (m<sub>нойтон</sub> − m<sub>хуурай</sub>) / m<sub>хуурай</sub> · 100%. Ширхэгийн ханалтын цэг (≈30%)-ээс доош чийг буурахад мод агшиж, хатуулаг, бат бөх нь өснө. Тавилгын модны чийг 8–12%.</p><p><b>Гулзайлт</b> (хоёр тулгуур, голд ачаа): δ = F·L³ / (48·E·I), I = b·h³/12 → <b>E = F·L³ / (48·δ·I)</b>. Ачааг 1 кг-аар нэмэхэд δ нь F-тэй шугаман (Гукийн хууль) өсдөг тул δ–F графикийн <b>налалт k = δ/F</b>-ээс <b>E = L³ / (48·I·k)</b> гэж нарийн тооцно (L = 360 мм, b = 20 мм, h = 10 мм). Хэвийн хүчдэл σ = 3FL / (2bh²) бат бэхийн хязгаараас хэтэрвэл сорьц хугарна.</p><p>Мод <b>анизотроп</b>: ширхэгийн дагуу хамгийн бат бөх. Чийг ихсэх тусам E, бат бэх буурна.</p><p>Шинэс — давирхайлаг, ялзралд тэсвэртэй; хус — жигд, бат бөх; улиас, гацуур — хөнгөн, зөөлөн.</p>",
    safety: "Хамгаалалтын шил зүүнэ. Прессийн доор гараа оруулахгүй. Туухайг хөл дээрээ унагахаас болгоомжилно. Модны үртэс, тоосноос амны хаалт хэрэглэнэ.",
    steps: ["Арын эгнээнээс модоо сонгоно (дарж эсвэл жагсаалтаас)", "«Жин, хэмжээ» — масс, хэмжээсээс нягтыг тооцно", "«Хатуулаг» — бөмбөлгийн хонхроос HB-г тооцно", "«Чийг» — чийг хэмжигчээр хэмжинэ", "«Гулзайлт» — 1 кг-аар ачаалж δ–F графикийн налалтаас E-г тооцно", "Бүх модонд давтаж, зориулалтаа сонгоод «Сонголт шалгах» дарна"],
    params: [
      { k: "sp", n: "Модны төрөл", opts: SP.map((s) => [String(s.i), s.n]), v: "1" },
      { k: "cond", n: "Хадгалсан нөхцөл", opts: Object.entries(COND).map(([k, v]) => [k, v[0]]), v: "air" },
      { k: "load", n: "Гулзайлтын хамгийн их ачаа", u: "кг", min: 2, max: 20, step: 1, v: 8 },
      { k: "prop", n: "График", opts: [["rho", "Нягт (харьцуулалт)"], ["hb", "Хатуулаг (харьцуулалт)"], ["E", "Уян харимхайн модуль E (харьцуулалт)"], ["mc", "Чийг (харьцуулалт)"], ["df", "Ачаа – хазайлт (δ–F, шугаман)"]], v: "rho" },
      { k: "use", n: "Зориулалт", opts: Object.entries(USE).map(([k, v]) => [k, v[0]]), v: "floor" },
    ],
    actions: [{ k: "mass", n: "Жин, хэмжээ", icon: "rec", pri: true }, { k: "hard", n: "Хатуулаг", icon: "bolt" }, { k: "moist", n: "Чийг", icon: "drop" }, { k: "bend", n: "Гулзайлт", icon: "play" }, { k: "chk", n: "Сонголт шалгах", icon: "check" }],
    chart: { x: "Модны төрөл", y: "Нягт, кг/м³", series: [{ n: "δ(F)", c: "#b45309" }] },
    cols: ["Мод", "Сорил", "Хэмжилт", "Үр дүн"],
    view: { pos: [0.5, 7.1, 15.6], target: [0.5, 1.3, -0.4] },
    reset() { seed = newSeed(); res = {}; bendPts = {}; busy = 0; op = null; mmv.jump(MMH); X.result(null); pickSp(); },
    onParam(k) { if (k === "sp") { if (busy > 0) { busy = 0; op = null; mmv.jump(MMH); } pickSp(); } else if (k === "prop") showBars(); else if ((k === "load" || k === "cond") && !(op && op.kind === "bend")) { defl = deflT = 0; broke = false; hangKg = 0; } },
    onAction(k) {
      if (k !== "chk") return start(k);
      const u = USE[X.p.use], s = sp(), have = SP.filter((q) => res[q.i] && res[q.i].rho && res[q.i].hb); if (have.length < 3) return X.note("Эхлээд дор хаяж 3 модны нягт, хатуулгийг хэмжинэ", true);
      const score = (q) => u[1] === "hb" ? q.hb : u[1] === "out" ? (q.n === "Шинэс" ? 100 : q.n === "Царс" ? 80 : q.rho / 20) : u[1] === "soft" ? 60 - q.hb - (q.n === "Царс" ? 20 : 0) + (q.n === "Улиас" || q.n === "Хус" ? 6 : 0) : u[1] === "spec" ? q.E / q.rho * 1000 : q.hb + q.mor / 5 - (q.n === "Шинэс" ? 6 : 0);
      const rank = SP.slice().sort((a, b) => score(b) - score(a)), pos = rank.indexOf(s);
      X.result(`<b>${u[0]}</b> — ${u[2]}. Таны сонголт <b>${s.n}</b>: ${pos === 0 ? "✓ хамгийн тохиромжтой" : pos <= 1 ? "✓ сайн сонголт" : pos <= 3 ? "△ болох боловч илүү тохирох нь бий" : "✗ тохиромж муутай"}. Эрэмбэ: ${rank.map((q) => q.n).join(" > ")}.${u[1] === "spec" ? ` (E/ρ: ${rank.slice(0, 3).map((q) => q.n + " " + (q.E / q.rho * 1000).toFixed(1)).join(", ")} ГПа·м³/т)` : ""}`); X.step(5);
    },
    tick(dt) {
      smv.upd(dt); mmv.upd(dt);
      if (op && op.kind === "bend") { op.tt += dt; if (op.tt >= 0.5) { op.tt = 0; bendStep(); } }
      else if (busy > 0) { busy -= dt; if (busy <= 0) { busy = 0; op = null; } }
      const press = op === "hard" && busy < 2.9 && busy > 0.5;
      ramY += ((press ? BH + 0.42 - 0.03 : 2.0) - ramY) * Math.min(1, dt * 6); ram.position.y = ramY;
      if (!broke) defl += (deflT - defl) * Math.min(1, dt * 7);
      // банзыг муруйгаар байрлуулна (хазайлтыг ×12 томруулж харуулна)
      const by = 2.6 + 0.05, sagV = Math.min(1.2, defl * 0.012 * 12) + (broke ? 0.5 : 0);
      const shp = (x) => { const q = Math.min(1, Math.abs(x) / (SPAN / 2)); return broke ? 1 - q : 1 - 1.5 * q * q + 0.5 * q * q * q; };
      for (let i = 0; i < NSEG; i++) { const xx = ((i + 0.5) / NSEG * 2 - 1) * 2.0, b = beam[i]; b.position.set(P_BE[0] + xx, by - sagV * shp(xx), P_BE[2]); b.rotation.z = Math.atan(-sagV * (shp(xx + 0.05) - shp(xx - 0.05)) / 0.1); }
      hook.position.set(P_BE[0], by - sagV - 0.05 - 0.9, P_BE[2]); const nW = hangKg > 0 ? Math.min(4, Math.ceil(hangKg / 5)) : 0; wts.forEach((w, i) => { w.visible = i < nW; w.position.y = -0.02 - i * 0.17; });
      const s = sp(), r = res[s.i] || {};
      setIf(dial.scr, broke ? "ХУГАРСАН" : hangKg ? [`δ ${defl.toFixed(2)} мм`, `${hangKg} кг`] : `δ ${defl.toFixed(2)} мм`);
      setIf(bal.scr, Math.abs(spec.position.x - P_BAL[0]) < 0.05 && !smv.busy && r.m ? r.m.toFixed(1) + " г" : "0.0 г"); setIf(prScr, press ? "F 1000 Н" : "F 0 Н"); setIf(mm.scr, mmv.busy || r.mc == null ? "--.- %" : r.mc.toFixed(1) + " %");
    },
    read: () => { const s = sp(), r = res[s.i] || {}; return [["Мод", s.n], ["Нягт", r.rho ?? "—", "кг/м³"], ["Хатуулаг HB", r.hb ?? "—", "Н/мм²"], ["Чийг", r.mc ?? "—", "%"], ["E", r.E ?? "—", "ГПа"], ["Ачаа / хазайлт", `${hangKg} кг · ${defl.toFixed(2)}`, "мм"]]; },
    busy: () => busy > 0,
    snap: () => ({ seed, res, bp: bendPts }),
    load(s) { if (!s) return; seed = s.seed || seed; res = s.res || {}; bendPts = s.bp || {}; if (busy <= 0) pickSp(); },
  };
}

/* ---------------- measure — штангенциркуль, микрометр, шугам ---------------- */
function simMeasure(X) {
  const T = X.T, SC = 0.03, MG = new T.Group(); X.add(MG, -2.7, 0.07, 0.3); MG.scale.setScalar(SC);
  const B = (par, x0, x1, y0, y1, z0, z1, c, o) => { const m = X.box(x1 - x0, y1 - y0, z1 - z0, c, o); m.position.set((x0 + x1) / 2, y0, (z0 + z1) / 2); par.add(m); return m; };
  const steel = X.mat("#c3c9d2", { m: 0.85, r: 0.32 }), steel2 = X.mat("#aab2bd", { m: 0.85, r: 0.3 }), dark = X.mat("#1f2937", { r: 0.5 }), brass = X.mat("#c9a227", { m: 0.85, r: 0.3 });
  const TOOLS = { c05: ["Штангенциркуль 0.05 мм", 0.05, 2], c10: ["Штангенциркуль 0.1 мм", 0.1, 1], mic: ["Микрометр 0.01 мм", 0.01, 2], rule: ["Ган шугам 1 мм", 0.5, 1] };
  const PARTS = [["Гол — гадна диаметр", "out", 24.35, 0.02, "cyl"], ["Втулка — гадна диаметр", "out", 32.0, 0.03, "ring"], ["Втулка — дотоод диаметр", "in", 18.6, 0.03, "ring"], ["Блок — нүхний гүн", "depth", 12.45, 0.04, "block"], ["Ялтас — зузаан", "out", 6.85, 0.015, "plate"], ["Боолт М8 — гадна диаметр", "out", 7.86, 0.02, "bolt"]].map(([n, kind, v, form, shape], i) => ({ n, kind, v, form, shape, i }));
  X.tag(X.add(X.rbox(10.4, 0.07, 5.0, 0.04, "#14532d", { r: 0.9 }), 0.4, 0, 0.2), "Зүсэлтийн дэвсгэр (загварыг 3:1 томруулсан)");
  /* ---- штангенциркуль ---- */
  const CG = new T.Group(); MG.add(CG);
  B(CG, -12, 195, 0, 3, -8, 8, steel); B(CG, -12, 0, 0, 3, 8, 48, steel); B(CG, 0, 4, 0, 1.5, -24, -8, steel);
  const ms = cvPlane(X, 207, 16, 2070, 160, { lit: true, r: 0.4 }); { const c = ms.ctx; c.fillStyle = "#d5d9df"; c.fillRect(0, 0, 2070, 160); c.fillStyle = "#0b0f17"; c.font = FONT(44, 800); c.textAlign = "center"; c.textBaseline = "middle";
    for (let m = 0; m <= 180; m++) { const x = (m + 12) * 10, len = m % 10 === 0 ? 62 : m % 5 === 0 ? 48 : 34; c.fillRect(x - 1.5, 100 - len, 3, len); if (m % 10 === 0) c.fillText(String(m / 10), x + (m ? 0 : 0), 20); } ms.refresh(); }
  ms.mesh.rotation.x = -Math.PI / 2; ms.mesh.position.set(91.5, 3.06, 0); CG.add(ms.mesh);
  const SG = new T.Group(); CG.add(SG); B(SG, 0, 46, 3, 3.8, 2, 10, steel2); B(SG, 0, 46, 0, 4, -10.5, -8, steel2); B(SG, 0, 46, 0, 3, 8, 10.5, steel2); B(SG, 0, 12, 0, 3, 10, 48, steel); B(SG, -4, 0, 1.5, 3, -24, -10, steel);
  { const th = X.cyl(3.2, 3.2, 3.4, dark, { seg: 18 }); th.position.set(32, 0, 13); SG.add(th); const lk = X.cyl(2, 2, 3, dark, { seg: 12 }); lk.position.set(22, 4, -9.2); SG.add(lk); }
  const vn = cvPlane(X, 46, 8, 920, 160, { lit: true, r: 0.4 }); vn.mesh.rotation.x = -Math.PI / 2; vn.mesh.position.set(23, 3.86, 6); SG.add(vn.mesh);
  function drawVernier() { const c = vn.ctx, fine = X.p.tool !== "c10", n = fine ? 20 : 10, st = fine ? 1.95 : 1.9; c.fillStyle = "#e9e3c4"; c.fillRect(0, 0, 920, 160); c.fillStyle = "#0b0f17"; c.font = FONT(40, 800); c.textAlign = "center"; c.textBaseline = "middle";
    for (let i = 0; i <= n; i++) { const x = i * st * 20, big = fine ? i % 2 === 0 : true; c.fillRect(Math.max(0, x - 2), 0, 4, big ? 70 : 46); if (fine ? i % 4 === 0 : i % 5 === 0) c.fillText(String(fine ? i / 2 : i), Math.max(14, x), 104); } c.font = FONT(30); c.fillText(fine ? "0.05 мм" : "0.1 мм", 840, 136); vn.refresh(); }
  const rod = B(CG, 0, 1, 0.6, 1.6, -1.2, 1.2, steel2);
  X.tag(CG, "Штангенциркуль — гадна, дотор хэмжээ ба гүн хэмжинэ");
  /* ---- микрометр ---- */
  const MC = new T.Group(); MG.add(MC); const AY = 9;
  { const fr = new T.Mesh(new T.TorusGeometry(22, 4.6, 10, 30, Math.PI), X.mat("#3b4a5e", { m: 0.5, r: 0.45 })); fr.geometry.rotateX(Math.PI / 2); fr.position.set(14, AY, 0); fr.scale.y = 0.75; MC.add(fr);
    const xc = (r, len, m, x) => { const c = X.cyl(r, r, len, m, { seg: 24 }); c.rotation.z = -Math.PI / 2; c.position.set(x, AY, 0); return c; };
    MC.add(xc(3.25, 8, steel, -8)); MC.spin = xc(3.25, 40, steel, 0); MC.add(MC.spin); MC.add(xc(5, 32, steel2, 36));
    const sl = cvPlane(X, 27, 7, 540, 140, { lit: true, r: 0.4 }); { const c = sl.ctx; c.fillStyle = "#cfd4db"; c.fillRect(0, 0, 540, 140); c.fillStyle = "#0b0f17"; c.fillRect(0, 68, 540, 4); c.font = FONT(30, 800); c.textAlign = "center"; for (let m = 0; m <= 25; m++) { const x = 20 + m * 20; c.fillRect(x - 1.5, 30, 3, 40); if (m % 5 === 0) c.fillText(String(m), x, 26); if (m < 25) c.fillRect(x + 8.5, 70, 3, 28); } sl.refresh(); }
    sl.mesh.rotation.x = -Math.PI / 2; sl.mesh.position.set(40 + 13.5, AY + 5.06, 0); MC.add(sl.mesh);
    const [tcv, tc] = cv2d(1000, 64); tc.fillStyle = "#b7bec8"; tc.fillRect(0, 0, 1000, 64); tc.fillStyle = "#0b0f17"; for (let i = 0; i < 50; i++) tc.fillRect(i * 20 - 1.5, 64 - (i % 5 ? 22 : 38), 3, i % 5 ? 22 : 38);
    MC.th = new T.Group(); MC.th.position.set(41, AY, 0); MC.add(MC.th); const tm = new T.Mesh(new T.CylinderGeometry(8, 8, 30, 40, 1, true), new T.MeshStandardMaterial({ map: cvTex(X, tcv), metalness: 0.6, roughness: 0.4 })); tm.geometry.translate(0, 15, 0); tm.rotation.z = -Math.PI / 2; MC.th.add(tm);
    const rt = X.cyl(4.5, 4.5, 9, dark, { seg: 16 }); rt.rotation.z = -Math.PI / 2; rt.position.x = 30; MC.th.add(rt); const cap = X.cyl(8, 8, 0.6, steel2, { seg: 40 }); cap.rotation.z = -Math.PI / 2; cap.position.x = 29.6; MC.th.add(cap);
    // микрометрийн тавиур: суурь, багана, хүрээг хавчих хавчаар (микрометр агаарт дүүжлэгдэхгүй)
    const sb = X.rbox(26, 3, 14, 1, "#334155", { r: 0.5 }); sb.position.set(14, 0, 24); MC.add(sb); const post = X.cyl(2.6, 2.6, 3.4, dark, { seg: 16 }); post.position.set(14, 3, 22); MC.add(post);
    const cl = X.rbox(9, 8, 11, 1.2, "#475569", { m: 0.3, r: 0.5 }); cl.position.set(14, 5.2, 22); MC.add(cl); const kn = X.cyl(2.2, 2.2, 4, dark, { seg: 14 }); kn.rotation.z = Math.PI / 2; kn.position.set(22.5, 9.2, 22); MC.add(kn); }
  X.tag(MC, "Микрометр 0–25 мм тавиуртаа (эргийн алхам 0.5 мм, хүрдний 50 хуваарь)");
  /* ---- ган шугам ---- */
  const RG = new T.Group(); MG.add(RG); B(RG, -6, 160, 0, 1, -32, -6, steel);
  { const rs = cvPlane(X, 166, 26, 1660, 260, { lit: true, r: 0.4 }), c = rs.ctx; c.fillStyle = "#d5d9df"; c.fillRect(0, 0, 1660, 260); c.fillStyle = "#0b0f17"; c.font = FONT(52, 800); c.textAlign = "center"; c.textBaseline = "middle"; for (let m = 0; m <= 150; m++) { const x = (m + 6) * 10, len = m % 10 === 0 ? 90 : m % 5 === 0 ? 68 : 46; c.fillRect(x - 1.5, 260 - len, 3, len); if (m % 10 === 0) c.fillText(String(m / 10), x, 120); } rs.refresh(); rs.mesh.rotation.x = -Math.PI / 2; rs.mesh.position.set(77, 1.06, -19); RG.add(rs.mesh); }
  X.tag(RG, "Ган шугам 150 мм (хуваарь 1 мм)");
  /* ---- эд ангиуд ---- */
  const PG = new T.Group(); MG.add(PG); const SH = {};
  SH.cyl = X.cyl(12.175, 12.175, 22, brass, { seg: 40 }); SH.ring = X.lathe([[9.3, 0], [16, 0], [16, 14], [9.3, 14], [9.3, 0]], brass, { seg: 44 }); SH.plate = X.box(6.85, 22, 30, X.mat("#5d83ad", { m: 0.7, r: 0.35 }));
  SH.bolt = new T.Group(); SH.bolt.add(X.cyl(3.93, 3.93, 30, steel2, { seg: 20 })); { const hd = X.cyl(7, 7, 5.5, steel2, { seg: 6 }); hd.position.y = 30; SH.bolt.add(hd); } // толгой дээшээ — эрүү голыг хавчина
  SH.block = new T.Group(); SH.block.add(X.box(30, 20, 30, X.mat("#94a3b8", { m: 0.4, r: 0.5, op: 0.45 }))); { const h = X.cyl(1.7, 1.7, 12.47, X.mat("#0f172a", { r: 0.8 }), { seg: 20 }); h.rotation.z = -Math.PI / 2; h.position.set(-15.02, 1.1, 0); SH.block.add(h); }
  Object.values(SH).forEach((m) => PG.add(m)); X.tag(PG, "Хэмжих эд анги");
  // дотоод диаметр: втулкыг ирмэг дээр нь тулгуураар тогтоож, штангенциркулийг 14.5 мм-ийн хоёр параллель тулгуур дээр тавина
  const PAR = new T.Group(); MG.add(PAR); [118, 172].forEach((x) => B(PAR, x - 6, x + 6, 0, 14.5, -9, 9, X.mat("#8b97a6", { m: 0.8, r: 0.3 }))); X.tag(PAR, "Параллель тулгуур 14.5 мм");
  const CH = new T.Group(); PG.add(CH); [-1, 1].forEach((s) => B(CH, s * 11.5 - 1.5, s * 11.5 + 1.5, 0, 3.4, -24, -10, dark));
  const ov = X.overlay({ title: "Томруулсан хуваарь", w: 340, h: 172 });
  const rlbl = X.label("", [0.4, 1.5, -1.6], { cls: "big" });

  let seed = newSeed(), r = 30, rT = 30, c = 24.35, reveal = false, data = {}, dirty = true, uiBox = null, nClamp = 0;
  const part = () => PARTS[+X.p.part || 0], tool = () => X.p.tool, res = () => TOOLS[tool()][1], z0 = () => X.p.zero && tool() !== "rule" ? (tool() === "mic" ? 0.03 : 0.1) : 0;
  const usable = () => { const p = part(), t = tool(); return t === "mic" ? p.kind === "out" && p.v < 25 : t === "rule" ? p.kind === "out" : true; };
  const freePos = () => { const p = part(); return tool() === "rule" ? c : p.kind === "out" ? (tool() === "mic" ? Math.min(25, c + 8) : c + 8) : p.kind === "in" ? Math.max(0, c - 7) : 0; }; // микрометр 0–25 мм
  const clamped = () => tool() === "rule" || Math.abs(r - c) < 0.004;
  const reading = () => { const q = res(), v = (tool() === "rule" ? c : r) + z0(); return Math.round(v / q + 1e-6) * q; };
  const key = () => part().i + "|" + tool();
  function newContact() { const p = part(); nClamp++; const R = rng(seed + nClamp * 7919 + p.i); c = p.v + (R() + R() + R() - 1.5) * p.form * 1.6; }
  function setup() { newContact(); r = rT = freePos(); reveal = false; dirty = true; drawVernier(); X.setParam("pos", clamp(Math.round(r * 2) / 2, 0, 60)); plotData(); }
  function plotData() { const d = data[key()] || []; X.plotSet(0, d.map((v, i) => [i + 1, v])); X.chartCfg({ lines: d.length ? [{ y: mean(d), n: "дундаж", c: "#16a34a" }] : [] }); }
  function layout() {
    // setVis — нуусан багаж, эд ангийн mesh-үүд ч нуугдана (товшилт, tooltip барихгүй); зөвхөн өөрчлөгдөхөд traverse хийнэ
    const p = part(), t = tool(), cal = t === "c05" || t === "c10"; setVis(CG, cal); setVis(MC, t === "mic"); setVis(RG, t === "rule");
    Object.entries(SH).forEach(([k, m]) => setVis(m, k === p.shape && usable()));
    const m = SH[p.shape], inn = cal && p.kind === "in"; let x = c / 2, z = 28, y = 0;
    CG.position.y = inn ? 14.5 : 0; setVis(PAR, inn); setVis(CH, inn); CH.position.x = c / 2; SH.ring.rotation.x = inn ? Math.PI / 2 : 0;
    if (cal) { if (inn) { z = -24; y = 16; } if (p.kind === "depth") { x = 210; z = 0; } SG.position.x = r; rod.scale.x = Math.max(0.01, r); rod.position.x = 195 + r / 2; }
    else if (t === "mic") { z = 0; MC.spin.position.x = r; MC.th.position.x = 41 + r; MC.th.rotation.x = -(r / 0.5) * Math.PI * 2; }
    else { z = p.shape === "plate" ? 12 : p.v / 2 + 2; if (p.shape === "plate") z = 12; }
    if (p.shape === "plate") { m.position.set(x, 0, cal ? 29 : z + (t === "mic" ? 0 : 0)); } else m.position.set(x, y, z);
  }
  function drawOv() {
    const g = ov.ctx, W = ov.W, H = ov.H, t = tool(), rq = reading(); g.fillStyle = "#0b1020"; g.fillRect(0, 0, W, H); g.textAlign = "center"; g.textBaseline = "middle";
    if (!usable()) { g.fillStyle = "#fca5a5"; g.font = FONT(14); g.fillText("Энэ багажаар энэ хэмжээг хэмжих боломжгүй", W / 2, H / 2); return; }
    if (t === "c05" || t === "c10") { const k = 7.6, x0 = 20, fine = t === "c05", n = fine ? 20 : 10, st = fine ? 1.95 : 1.9;
      g.fillStyle = "#d5d9df"; g.fillRect(0, 12, W, 72); g.fillStyle = "#e9e3c4"; g.fillRect(x0 - 8, 86, n * st * k + 30, 62); g.fillStyle = "#0b0f17"; g.font = FONT(13, 800);
      for (let m = Math.max(0, Math.floor(rq - 3)); m <= rq + 44; m++) { const x = x0 + (m - rq) * k, len = m % 10 === 0 ? 34 : m % 5 === 0 ? 26 : 18; g.fillRect(x - 0.75, 84 - len, 1.5, len); if (m % 10 === 0) g.fillText(String(m), x, 26); }
      for (let i = 0; i <= n; i++) { const x = x0 + i * st * k, big = fine ? i % 2 === 0 : true; g.fillRect(x - 0.75, 86, 1.5, big ? 24 : 15); if (fine ? i % 4 === 0 : i % 5 === 0) g.fillText(String(fine ? i / 2 : i), x, 122); }
      g.font = FONT(11); g.fillStyle = "#475569"; g.textAlign = "right"; g.fillText("мм", W - 6, 26); g.textAlign = "left"; g.fillText(fine ? "нониус 0.05 мм" : "нониус 0.1 мм", 6, 141); }
    else if (t === "mic") { const k = 14, xe = 205, yb = 86; g.fillStyle = "#cfd4db"; g.fillRect(0, 40, xe, 92); g.fillStyle = "#b7bec8"; g.fillRect(xe, 8, W - xe, H - 16); g.fillStyle = "#0b0f17"; g.fillRect(0, yb - 1, xe, 2); g.font = FONT(13, 800);
      for (let m = 0; m <= Math.floor(rq + 1e-6); m++) { const x = xe - (rq - m) * k; if (x < 4) continue; g.fillRect(x - 0.75, yb - 22, 1.5, 22); if (m % 5 === 0) g.fillText(String(m), x, yb - 32); }
      for (let m = 0; m + 0.5 <= rq + 1e-6; m++) { const x = xe - (rq - m - 0.5) * k; if (x < 4) continue; g.fillRect(x - 0.75, yb, 1.5, 15); }
      const fr = ((rq % 0.5) + 0.5) % 0.5 / 0.01; g.save(); g.beginPath(); g.rect(xe, 8, W - xe, H - 16); g.clip(); for (let d = Math.floor(fr) - 7; d <= fr + 7; d++) { const y = yb + (d - fr) * -11, dd = ((d % 50) + 50) % 50; g.fillRect(xe, y - 0.75, dd % 5 === 0 ? 30 : 18, 1.5); if (dd % 5 === 0) g.fillText(String(dd), xe + 46, y); } g.restore(); }
    else { const k = 9, p = part(), xv = 250; g.fillStyle = "#d5d9df"; g.fillRect(0, 14, W, 70); g.fillStyle = "#c9a227"; g.fillRect(0, 92, xv, 60); g.fillStyle = "#0b0f17"; g.fillRect(xv - 0.6, 84, 1.2, 70); g.font = FONT(13, 800);
      for (let m = Math.max(0, Math.floor(c - 27)); m <= c + 10; m++) { const x = xv + (m - c) * k, len = m % 10 === 0 ? 30 : m % 5 === 0 ? 22 : 14; g.fillRect(x - 0.75, 84 - len, 1.5, len); if (m % 10 === 0) g.fillText(String(m), x, 30); } g.fillStyle = "#3b2f05"; g.font = FONT(11); g.fillText(p.n.split(" — ")[0], 60, 122); }
    if (reveal) { g.fillStyle = "rgba(11,16,32,.85)"; g.fillRect(W - 128, H - 30, 122, 24); g.fillStyle = "#7dffb2"; g.font = FONT(15, 800); g.textAlign = "center"; g.fillText(rq.toFixed(TOOLS[t][2]) + " мм", W - 67, H - 18); }
  }
  function stats() { const d = data[key()] || []; if (d.length < 3) return; const m = mean(d), s = sdev(d), u = Math.max(s / Math.sqrt(d.length), res() / 2), p = part(), corr = z0();
    X.result(`<b>${p.n}</b> (${TOOLS[tool()][0]}), n = ${d.length}: дундаж x̄ = ${m.toFixed(3)} мм, стандарт хазайлт s = ${s.toFixed(3)} мм → <b>x = ${(m - corr).toFixed(2)} ± ${u.toFixed(2)} мм</b>${corr ? ` (тэгийн алдаа +${corr.toFixed(2)} мм-ийг хассан)` : ""}. Харьцангуй алдаа ${(u / m * 100).toFixed(2)}%. Багажийн нарийвчлал өндөр байх тусам тодорхойгүй байдал бага.`); X.step(4); if (Object.keys(data).length > 1) X.step(5); }

  return {
    title: "Хэмжилт — штангенциркуль, микрометр, шугам",
    goal: "Штангенциркулийн үндсэн хуваарь ба нониусыг уншиж эд ангийн гадна, дотор диаметр, гүнийг хэмжих; давтан хэмжилтээр дундаж ба тодорхойгүй байдлыг тооцож, багажуудын нарийвчлалыг харьцуулах.",
    kit: ["Штангенциркуль 0–150 мм (нониус 0.05 ба 0.1 мм)", "Микрометр 0–25 мм (0.01 мм) тавиуртай", "Ган шугам 150 мм", "Эд анги: гол, втулка, нүхтэй блок, ялтас, боолт М8", "Параллель тулгуур 2 ш, тулгуур шаантаг", "Зүсэлтийн дэвсгэр"],
    theory: "<p><b>Нониус:</b> гулсуурын нониусын 20 хуваарь үндсэн хуваарийн 39 мм-тэй тэнцэнэ → нэг хуваарь 1.95 мм, нарийвчлал <b>0.05 мм</b> (10 хуваарьт нь 0.1 мм).</p><p><b>Унших дараалал:</b> 1) нониусын «0» зураасын зүүн талд байгаа үндсэн хуваарийн бүхэл мм; 2) үндсэн хуваарийн аль нэг зураастай <b>яг давхцаж буй</b> нониусын зураасын дугаар × нарийвчлал; 3) нийлбэр. Жишээ: 24 мм + 7 × 0.05 = 24.35 мм.</p><p><b>Микрометр:</b> ханцуйн бүхэл ба хагас мм + хүрдний хуваарь × 0.01 мм.</p><p><b>Давтан хэмжилт:</b> x̄ = Σx<sub>i</sub>/n; s = √(Σ(x<sub>i</sub> − x̄)²/(n − 1)); тодорхойгүй байдал u = max(s/√n, нарийвчлал/2). Үр дүн: x = x̄ ± u.</p><p><b>Тэгийн алдаа:</b> эрүүг бүрэн хаахад заалт 0 биш бол тэр хэмжээг хэмжилт бүрээс хасна.</p>",
    safety: "Штангенциркулийн эрүүний үзүүр хурц — гараа хатгахаас болгоомжил. Багажийг унагаж, хүчээр шахаж болохгүй: нарийвчлал алдагдана. Эргэлдэж буй эд ангийг хэзээ ч хэмжихгүй.",
    steps: ["Эд анги, багажаа сонгоно", "«Хавчих» дарж эрүүг эд ангид хүргэнэ (эсвэл гулсуураар зөөнө)", "Томруулсан цонхноос үндсэн хуваарь + нониусыг уншиж, доорх нүдэнд бичнэ", "«Бүртгэх» дарж шалгана; эд ангийг эргүүлж 3–5 удаа давтана", "Дундаж ба тодорхойгүй байдлыг тооцно", "Өөр багажаар хэмжиж нарийвчлалыг харьцуулна"],
    params: [
      { k: "part", n: "Эд анги, хэмжээс", opts: PARTS.map((p) => [String(p.i), p.n]), v: "0" },
      { k: "tool", n: "Багаж", opts: Object.entries(TOOLS).map(([k, v]) => [k, v[0]]), v: "c05" },
      { k: "pos", n: "Эрүүний байрлал", u: "мм", min: 0, max: 60, step: 0.5, v: 30 },
      { k: "zero", n: "Тэгийн алдаатай багаж", bool: true, v: false },
    ],
    actions: [{ k: "open", n: "Суллах", icon: "minus" }, { k: "clamp", n: "Хавчих", icon: "play", pri: true }, { k: "rec", n: "Бүртгэх", icon: "rec" }, { k: "show", n: "Заалтыг харуулах", icon: "eye" }],
    chart: { x: "Хэмжилтийн дугаар", y: "Заалт, мм", type: "both" },
    cols: ["Эд анги", "Багаж", "Уншсан, мм", "Зөв заалт, мм", "Үнэлгээ"],
    view: { pos: [0.3, 6.0, 5.6], target: [0.3, 0, 0.45] },
    reset() { seed = newSeed(); data = {}; nClamp = 0; X.result(null); uiBox = X.ui('<label style="display:flex;gap:8px;align-items:center;font-weight:700">Таны уншсан заалт, мм <input type="number" class="lf-rd" step="0.01" min="0" max="200" inputmode="decimal" style="width:110px;padding:6px 8px;border:1px solid #cbd5e1;border-radius:8px;font:inherit"></label>'); setup(); },
    onParam(k) {
      if (k === "part" || k === "tool") { setup(); if (!usable()) X.note(tool() === "mic" ? "Микрометрээр зөвхөн 25 мм хүртэлх гадна хэмжээг хэмжинэ" : "Шугамаар дотор диаметр, гүнийг нарийн хэмжих боломжгүй", true); X.step(0); }
      else if (k === "pos") { const p = part(); let v = X.p.pos; if (tool() === "rule") return; if (p.kind === "out") v = Math.max(v, c); else v = Math.min(v, c); if (tool() === "mic") v = Math.min(v, 25); rT = v; if (Math.abs(v - c) < 1e-6) X.step(1); reveal = false; }
      else if (k === "zero") dirty = true;
    },
    onAction(k) {
      if (k === "open") { newContact(); rT = freePos(); reveal = false; dirty = true; }
      else if (k === "clamp") { if (!usable()) return X.note("Энэ багаж энэ хэмжээст тохирохгүй — өөр багаж сонгоно", true); rT = c; X.step(1); reveal = false; }
      else if (k === "show") { reveal = !reveal; dirty = true; }
      else if (k === "rec") {
        if (!usable()) return X.note("Энэ багаж энэ хэмжээст тохирохгүй", true); if (!clamped()) return X.note("Эхлээд «Хавчих» дарж эрүүг эд ангид хүргэнэ", true);
        const inp = uiBox && uiBox.querySelector(".lf-rd"), sv = inp && inp.value !== "" ? parseFloat(String(inp.value).replace(",", ".")) : NaN, tr = reading(), dec = TOOLS[tool()][2], has = !Number.isNaN(sv), ok = has && Math.abs(sv - tr) < res() / 2 + 1e-6;
        (data[key()] ||= []).push(+tr.toFixed(3)); X.row([part().n, TOOLS[tool()][0], has ? sv.toFixed(dec) : "—", tr.toFixed(dec), has ? (ok ? "✓ зөв уншсан" : `✗ ${sgn(sv - tr, dec)} мм`) : "уншаагүй"]);
        if (has) { X.note(ok ? "✓ Зөв уншлаа" : `✗ Зөв заалт ${tr.toFixed(dec)} мм`, !ok); X.step(2); } X.step(3); if (inp) inp.value = ""; plotData(); stats(); newContact(); rT = freePos(); reveal = false;
      }
    },
    tick(dt) {
      if (Math.abs(rT - r) > 1e-5) { const d = rT - r, st = Math.max(Math.abs(d) * 6, 3) * dt; r = Math.abs(d) <= st ? rT : r + Math.sign(d) * st; dirty = true; if (r === rT) X.setParam("pos", clamp(Math.round(r * 2) / 2, 0, 60)); }
      layout(); if (dirty) { dirty = false; drawOv(); }
      setIf(rlbl, !usable() ? "Багаж тохирохгүй" : clamped() ? "Хавчсан — заалтыг унш" : `Нээлт ≈ ${r.toFixed(1)} мм`);
    },
    read: () => { const d = data[key()] || []; return [["Багаж", TOOLS[tool()][0]], ["Нарийвчлал", String(TOOLS[tool()][1] === 0.5 ? "1 (0.5 хүртэл)" : res()), "мм"], ["Төлөв", clamped() ? "хавчсан" : "чөлөөтэй"], ["Хэмжилт", String(d.length)], ["Дундаж", d.length ? mean(d).toFixed(3) : "—", "мм"], ["s", d.length > 1 ? sdev(d).toFixed(3) : "—", "мм"]]; },
    busy: () => Math.abs(rT - r) > 1e-5,
    snap: () => ({ seed, nClamp, c, r: rT, data }),
    load(s) { if (!s) return; seed = s.seed || seed; nClamp = s.nClamp || 0; c = s.c ?? c; r = rT = s.r ?? r; data = s.data || {}; drawVernier(); dirty = true; plotData(); },
  };
}

/* ---------------- textile — нэхээс, даавууны туршилт ---------------- */
function simTextile(X) {
  const T = X.T;
  // нэр, өнгө, тасрах хүч (Н, 50 мм тууз), тасрах суналт %, муруйн хэлбэр, шингээлтийн өндөр (мм/10 мин), агшилт 60 °C %, агшилтын зэрэг, үрчийлтийн сэргэлт °, дулаан хадгалалт (1–10), зөөлөн (1–10)
  const FAB = [["Хөвөн", "#f3f0e4", 420, 8, 1.25, 75, 4, 1, 75, 4, 6], ["Ноос", "#b7a184", 240, 32, 0, 20, 12, 2.2, 160, 9, 6], ["Ноолуур", "#d0bc9e", 160, 30, 0, 18, 14, 2.2, 155, 10, 10], ["Торго", "#ecd9b4", 380, 20, 0.85, 55, 5, 1.3, 125, 5, 9], ["Полиэстер", "#7fb3e8", 800, 28, 0, 12, 0.6, 1, 165, 5, 5], ["Маалинга", "#cdbf9a", 520, 3.5, 1.05, 95, 5, 1, 50, 2, 3]]
    .map(([n, c, F, eb, cn, wick, s60, sp, cr, warm, soft], i) => ({ n, c, F, eb, cn, wick, s60, sp, cr, warm, soft, i }));
  const WV = { plain: ["Энгийн (1/1)", 1, 1, 0.92, 1], twill: ["Саржа (2/1)", 0.94, 1.08, 1, 1.08], satin: ["Атлас (4/1)", 0.86, 1.15, 1.06, 1.15] };
  const TESTS = { tens: ["Таталтын бат бэх"], wick: ["Ус шингээлт (капилляр өргөлт)"], shr: ["Угаалгын агшилт"], cre: ["Үрчийлтийн сэргэлт"] };
  const USE = { deel: ["Өвлийн дээл", (f) => f.warm * 2 + f.cr / 40, "дулаан хадгалах, үрчийхгүй байх"], sport: ["Спорт хувцас", (f) => f.F / 100 + (100 - f.wick) / 12 + f.cr / 40 - f.s60 / 3, "бат бөх, хурдан хатдаг, агшдаггүй"], shirt: ["Зуны цамц", (f) => f.wick / 10 + (10 - f.warm) + f.soft / 3, "хөлс шингээдэг, сэрүүн"], towel: ["Алчуур", (f) => f.wick / 8 + f.F / 200 - f.s60 / 6 + (f.n === "Хөвөн" ? 3 : 0), "ус сайн шингээдэг, халуун усанд угааж болдог"], scarf: ["Ороолт", (f) => f.soft * 1.5 + f.warm, "зөөлөн, дулаан"], work: ["Ажлын хувцас", (f) => f.F / 60 - f.s60 / 2 + f.cr / 60, "бат бөх, олон угаалганд тэсвэртэй"] };
  const mFab = own(X, FAB[0].c, { r: 0.9, side: 2 }), mWet = own(X, "#3b6fb8", { r: 0.8, side: 2 });
  /* ---- нэхээсийн томруулсан загвар ---- */
  const WB = new T.Group(); X.add(WB, -5.4, 2.25, -1.0); WB.rotation.x = -0.32; { const bd = X.rbox(4.6, 4.6, 0.12, 0.06, "#334155", { r: 0.7 }); bd.position.set(0, -2.3, -0.28); WB.add(bd); }
  { const leg = X.add(X.box(0.28, 4.0, 0.1, "#1f2937", { r: 0.6 }), -5.4, 0, -3.05); leg.rotation.x = 0.275; X.add(X.box(4.0, 0.08, 0.5, "#1f2937", { r: 0.6 }), -5.4, 0, -0.42); } // арын тулгуур ба урд талын тавиур
  X.tag(WB, "Нэхээсийн загвар (×40): цэнхэр — гол утас (босоо), цагаан — хөндлөн утас");
  const NW = 10, PT = 0.4, AM = 0.12, over = { plain: (i, j) => (i + j) % 2 === 0, twill: (i, j) => ((i - j) % 3 + 3) % 3 !== 0, satin: (i, j) => ((j - 2 * i) % 5 + 5) % 5 !== 0 }, WG = {};
  Object.keys(over).forEach((k) => { const g = new T.Group(), f = over[k], o = (NW - 1) / 2;
    for (let i = 0; i < NW; i++) { const pw = [[(i - o) * PT, (-0.9 - o) * PT, 0]], pf = [[(-0.9 - o) * PT, (i - o) * PT, 0]]; for (let j = 0; j < NW; j++) { pw.push([(i - o) * PT, (j - o) * PT, f(i, j) ? AM : -AM]); pf.push([(j - o) * PT, (i - o) * PT, f(j, i) ? -AM : AM]); } pw.push([(i - o) * PT, (NW - 0.1 - o) * PT, 0]); pf.push([(NW - 0.1 - o) * PT, (i - o) * PT, 0]);
      g.add(X.tube(pw, 0.125, "#2563eb", { seg: 60, r: 0.8 }), X.tube(pf, 0.125, "#f5efe0", { seg: 60, r: 0.8 })); }
    WB.add(g); WG[k] = g; });
  /* ---- дээжүүд ---- */
  FAB.forEach((f, i) => { const s = X.add(X.rbox(0.95, 0.05, 0.95, 0.02, f.c, { r: f.n === "Торго" ? 0.35 : 0.95 }), -7.1 + i * 1.08, 0, 2.5); X.tag(s, `${f.n} — дарж сонгох`, () => { X.setParam("fab", String(i)); inst.onParam("fab"); }); const tx = X.text(f.n, { w: 0.92, size: 40, bg: "#ffffff" }); tx.position.set(-7.1 + i * 1.08, 0.012, 3.2); tx.rotation.x = -Math.PI / 2; X.g.add(tx); });
  /* ---- таталтын машин ---- */
  const TX = -1.1, TZ = -0.5; X.add(X.rbox(2.6, 0.5, 1.7, 0.06, "#334155", { m: 0.4, r: 0.4 }), TX, 0, TZ); [-1, 1].forEach((s) => X.add(X.cyl(0.09, 0.09, 6.0, "#c7ccd4", { m: 0.85, r: 0.25 }), TX + s, 0.5, TZ)); X.add(X.rbox(2.5, 0.3, 0.6, 0.05, "#334155", { m: 0.4 }), TX, 6.4, TZ);
  X.add(X.box(0.8, 0.35, 0.3, "#64748b", { m: 0.5 }), TX, 0.5, TZ); const head = new T.Group(); X.g.add(head); head.position.set(TX, 3.5, TZ); head.add(X.rbox(2.3, 0.28, 0.5, 0.05, "#f59e0b", { r: 0.5 })); { const c = X.box(0.8, 0.35, 0.3, "#64748b", { m: 0.5 }); c.position.y = -0.35; head.add(c); const lc = X.cyl(0.14, 0.14, 0.3, "#1f2937"); lc.position.y = 0.28; head.add(lc); } X.tag(head, "Хөдөлгөөнт хөндлөвч, хүчний мэдрэгч");
  const sA = X.add(X.box(0.5, 1, 0.02, mFab), TX, 0.7, TZ), sB = X.box(0.5, 1, 0.02, mFab); // доод хавчаар 0.5–0.85: туузны үзүүр 0.15 дм хавчигдсан sB.geometry.translate(0, -1, 0); X.add(sB, TX, 0, TZ); X.tag(sA, "Даавууны тууз 50 × 200 мм");
  const tScr = X.screen(1.5, 0.34, { px: 300 }); tScr.mesh.position.set(TX, 0.27, TZ + 0.86); X.g.add(tScr.mesh);
  /* ---- шингээлт ---- */
  const WX = 2.2, WZ = -0.4; X.add(X.cyl(0.5, 0.55, 0.1, "#2b3340"), WX - 1.0, 0, WZ); X.add(X.cyl(0.05, 0.05, 4.6, "#c7ccd4", { m: 0.85 }), WX - 1.0, 0.1, WZ); { const a = X.add(X.cyl(0.035, 0.035, 1.2, "#c7ccd4", { m: 0.85 }), WX - 1.0, 4.3, WZ); a.rotation.z = -Math.PI / 2; }
  const wb = X.vessel("beaker", { r: 0.62, h: 0.9, color: "#2563eb", op: 0.75, level: 0.5 }); X.add(wb.g, WX, 0, WZ); X.tag(wb.g, "Будсан ус");
  X.tag(X.add(X.box(0.32, 4.0, 0.02, mFab), WX, 0.3, WZ), "Туузыг 1 см гүн дүрсэн"); const wet = X.add(X.box(0.33, 1, 0.03, mWet), WX, 0.48, WZ);
  // шугам: штативын тусдаа хавчаараас туузны хажууд унжина, 0 нь усны түвшинд (≈0.47) — усанд хүрэхгүй
  { const RW = 0.26, RH = 2.1, RY = 0.47, RX = WX - 0.32, ru = cvPlane(X, RW, RH, 52, 420, { lit: true }), c = ru.ctx; c.fillStyle = "#fef9c3"; c.fillRect(0, 0, 52, 420); c.fillStyle = "#111827"; c.font = FONT(18); c.textAlign = "right"; c.textBaseline = "middle";
    for (let k = 0; k <= 21; k++) { const y = 420 - k * 20; c.fillRect(0, y - 1, k % 5 ? 11 : 20, 2); if (k % 5 === 0 && k) c.fillText(String(k), 50, y); } ru.refresh();
    ru.mesh.position.set(RX, RY + RH / 2, WZ + 0.012); X.g.add(ru.mesh); X.tag(ru.mesh, "Шугам (см) — 0 нь усны түвшинд"); X.add(X.box(RW, RH + 0.06, 0.02, "#a16207"), RX, RY, WZ);
    const arm = X.add(X.cyl(0.03, 0.03, 1.0 - 0.32, "#c7ccd4", { m: 0.85 }), WX - 1.0, RY + RH + 0.1, WZ); arm.rotation.z = -Math.PI / 2;
    X.add(X.box(0.12, 0.12, 0.12, "#374151", { m: 0.5 }), WX - 1.0, RY + RH + 0.04, WZ); X.add(X.box(0.3, 0.12, 0.08, "#475569", { m: 0.4 }), RX, RY + RH - 0.04, WZ); }
  /* ---- угаалга, агшилт ---- */
  const HX = 5.1, HZ = -1.5, hp = X.hotplate(); X.add(hp.g, HX, 0, HZ); const wash = X.vessel("beaker", { r: 0.95, h: 1.3, color: "#cfe8f5", op: 0.4, level: 0.7 }); X.add(wash.g, HX, hp.topY, HZ); X.tag(wash.g, "Угаалгын уусмал (30 мин)"); const bub = X.bubbles({ x: HX, z: HZ, r: 0.7, y0: hp.topY + 0.1, y1: hp.topY + 0.9, size: 0.03, n: 36, speed: 0.9 });
  const SQ = [4.5, 0.012, 1.5]; { const fr = X.mat("#111827"); [[0, -0.52, 1.08, 0.03], [0, 0.52, 1.08, 0.03], [-0.52, 0, 0.03, 1.08], [0.52, 0, 0.03, 1.08]].forEach(([x, z, w, d]) => X.add(X.box(w, 0.012, d, fr), SQ[0] + x, 0, SQ[2] + z)); }
  const sq = X.add(X.box(1, 0.03, 1, mFab), ...SQ), sqm = mover(sq); X.tag(sq, "Агшилтын дээж 100 × 100 мм (хар хүрээ — анхны хэмжээ)");
  /* ---- үрчийлт ---- */
  const CRX = 6.9, CRZ = 1.5; X.add(X.box(1.6, 0.04, 0.8, "#e2e8f0"), CRX, 0, CRZ); X.add(X.box(0.6, 0.02, 0.4, mFab), CRX - 0.3, 0.04, CRZ); const flap = new T.Group(); X.add(flap, CRX, 0.065, CRZ); { const f = X.box(0.6, 0.02, 0.4, mFab); f.position.x = 0.3; flap.add(f); }
  const wgt = X.add(X.cyl(0.22, 0.22, 0.3, "#475569", { m: 0.7 }), CRX - 0.3, 0.1, CRZ); X.tag(flap, "Нугалсан тууз — сэргэлтийн өнцгийг хэмжинэ");
  X.label("Нэхээсийн загвар", [-5.4, 5.1, -1.5]); X.label("Таталтын машин", [TX, 7.1, TZ]); X.label("Шингээлт", [WX - 0.4, 5.0, WZ]); X.label("Угаалга", [HX, 3.0, HZ]);
  const clbl = X.label("", [CRX, 1.3, CRZ]), slbl = X.label("", [SQ[0], 0.7, SQ[2]]);

  let seed = newSeed(), run = null, res = { tens: {}, wick: {}, shr: {}, cre: {} }, curves = { tens: {}, wick: {} }, eps = 0, force = 0, brokeT = false, wh = 0, shrS = 0, ang = Math.PI, heat = 0, cmode = "";
  const fab = () => FAB[+X.p.fab || 0], wv = () => WV[X.p.weave] || WV.plain;
  const shape = (f, x) => f.cn ? x ** f.cn : (1 - Math.exp(-3.5 * x)) / (1 - Math.exp(-3.5));
  const shrink = (f) => Math.min(38, f.s60 * Math.max(0, (X.p.wt - 20) / 40) ** f.sp) * wv()[4];
  function setChart() { const t = X.p.test; if (t === "tens" || t === "wick") { X.bars(null); X.chartCfg(t === "tens" ? { x: "Суналт, %", y: "Хүч, Н" } : { x: "t, мин", y: "Шингэсэн өндөр, мм" }); FAB.forEach((f) => X.plotSet(f.i, curves[t][f.i] || [])); }
    else { X.chartCfg(t === "shr" ? { x: "Даавуу", y: "Агшилт, %" } : { x: "Даавуу", y: "Сэргэлтийн өнцөг, °" }); const l = FAB.filter((f) => res[t][f.i] != null).map((f) => [f.n, res[t][f.i], f.c === "#f3f0e4" ? "#a8a290" : f.c]); X.bars(l.length ? l : [["—", 0]]); } cmode = t; }
  function pickFab() { mFab.color.copy(X.col(fab().c)); mFab.roughness = fab().n === "Торго" ? 0.35 : 0.9; mWet.color.copy(X.col(mix(fab().c, "#1d4ed8", 0.6))); if (!run) { eps = 0; force = 0; brokeT = false; wh = 0; shrS = 0; ang = Math.PI; } }
  function done(t, f, val, txt, extra) { res[t][f.i] = +val.toFixed(1); X.row([f.n, wv()[0], TESTS[t][0], txt]); X.step({ tens: 1, wick: 2, shr: 3, cre: 3 }[t]); if (cmode === t && (t === "shr" || t === "cre")) setChart(); if (Object.values(res).filter((o) => Object.keys(o).length >= 2).length >= 2) X.step(4); if (extra) X.result(extra); }

  const inst = {
    title: "Нэхээс ба даавууны шинж чанарын туршилт",
    goal: "Энгийн, саржа, атлас нэхээсийн бүтцийг загвар дээр судалж, зургаан төрлийн даавууны бат бэх, ус шингээлт, агшилт, үрчийлтийн сэргэлтийг хэмжин зориулалтад нь тохируулан сонгох.",
    kit: ["Нэхээсийн томруулсан загвар (3 төрөл)", "Даавууны дээж: хөвөн, ноос, ноолуур, торго, полиэстер, маалинга", "Таталтын машин (тууз 50×200 мм)", "Будсан ус, штатив, шугам", "Халаагч, угаалгын уусмал, термометр", "Үрчийлтийн ачаа 500 г, өнцөг хэмжигч"],
    theory: "<p><b>Нэхээс</b> — гол (босоо) ба хөндлөн утасны сүлжилт. <b>Энгийн (1/1)</b>: утас бүр нэг дээгүүр, нэг доогуур — хамгийн олон сүлжээстэй, бат бөх, хатуувтар. <b>Саржа (2/1)</b>: сүлжээс шат дараалан шилжиж ташуу судал үүсгэнэ (жинсэн өмд) — уян, элэгдэлд тэсвэртэй. <b>Атлас (4/1)</b>: урт чөлөөт давхцалтай — гөлгөр, гялгар боловч зулгарамтгай.</p><p><b>Бат бэх:</b> туузыг тасартал татаж хамгийн их хүч F<sub>max</sub> (Н) ба тасрах суналт ε = Δl/l₀·100% -ийг хэмжинэ.</p><p><b>Капилляр өргөлт</b> (Лукас–Вошберн): h ∝ √t. Целлюлозын ширхэг (хөвөн, маалинга) ус сайн шингээнэ; полиэстер ус үл шингээгч.</p><p><b>Агшилт</b> = (l₀ − l)/l₀·100%. Ноос, ноолуурын хайрсан бүтэцтэй ширхэг халуун усанд орооцолдож <i>эсгийрч</i> их агшина — 30 °C-аас халуун усаар угаахгүй.</p><p><b>Үрчийлтийн сэргэлт</b> = α/180°·100% (α — ачааг авснаас 5 мин дараах дэлгэгдсэн өнцөг).</p>",
    safety: "Таталтын машины хавчаарт хуруугаа хавчуулахгүй; тууз тасрах үед нүүрээ ойртуулахгүй. Халуун уснаас дээжийг хавчаараар авна. Хайч, зүүтэй болгоомжтой ажиллана.",
    steps: ["Нэхээсийн төрлийг сольж загвар дээр гол, хөндлөн утасны сүлжилтийг ажигла", "Даавуу сонгоод «Таталт» сорилыг ажиллуул — хүч–суналтын муруй", "«Ус шингээлт» сорилоор 10 минутын өргөлтийн өндрийг хэмж", "«Агшилт», «Үрчийлт» сорилуудыг хий", "Бусад даавуунд давтаж графикаар харьцуул", "Зориулалтаа сонгоод «Сонголт шалгах» дар"],
    params: [
      { k: "fab", n: "Даавуу", opts: FAB.map((f) => [String(f.i), f.n]), v: "0" },
      { k: "weave", n: "Нэхээс", opts: Object.entries(WV).map(([k, v]) => [k, v[0]]), v: "plain" },
      { k: "test", n: "Сорил", opts: Object.entries(TESTS).map(([k, v]) => [k, v[0]]), v: "tens" },
      { k: "dens", n: "Нягт (утас/см)", u: "", min: 16, max: 36, step: 2, v: 24 },
      { k: "wt", n: "Угаалгын усны температур", u: "°C", min: 30, max: 95, step: 5, v: 60 },
      { k: "use", n: "Зориулалт", opts: Object.entries(USE).map(([k, v]) => [k, v[0]]), v: "deel" },
    ],
    actions: [{ k: "run", n: "Сорил эхлүүлэх", icon: "play", pri: true }, { k: "chk", n: "Сонголт шалгах", icon: "check" }],
    chart: { x: "Суналт, %", y: "Хүч, Н", type: "line", series: FAB.map((f) => ({ n: f.n, c: ["#64748b", "#92400e", "#d97706", "#db2777", "#2563eb", "#65a30d"][f.i] })) },
    cols: ["Даавуу", "Нэхээс", "Сорил", "Үр дүн"],
    view: { pos: [0, 7.2, 17.5], target: [0, 2.4, 0] },
    reset() { seed = newSeed(); run = null; res = { tens: {}, wick: {}, shr: {}, cre: {} }; curves = { tens: {}, wick: {} }; sqm.jump(SQ); X.result(null); pickFab(); Object.entries(WG).forEach(([k, g]) => (g.visible = k === X.p.weave)); setChart(); },
    onParam(k) { if (k === "weave") { Object.entries(WG).forEach(([q, g]) => (g.visible = q === X.p.weave)); X.step(0); } else if (k === "fab") pickFab(); else if (k === "test") setChart(); },
    onAction(k) {
      if (k === "chk") { const u = USE[X.p.use], f = fab(), rank = FAB.slice().sort((a, b) => u[1](b) - u[1](a)), pos = rank.indexOf(f); if (Object.values(res).every((o) => !Object.keys(o).length)) return X.note("Эхлээд сорил хийж өгөгдөл цуглуулна", true);
        X.result(`<b>${u[0]}</b> — шаардлага: ${u[2]}. Таны сонголт <b>${f.n}</b>: ${pos === 0 ? "✓ хамгийн тохиромжтой" : pos === 1 ? "✓ сайн сонголт" : pos <= 3 ? "△ болох ч илүү тохирох нь бий" : "✗ тохиромж муутай"}. Эрэмбэ: ${rank.map((q) => q.n).join(" > ")}.`); X.step(5); return; }
      if (run) return X.note("Сорил явагдаж байна", true);
      const f = fab(), t = X.p.test, R = rng(seed + f.i * 31 + t.length * 7 + Object.keys(res[t]).length), w = wv(); if (cmode !== t) setChart();
      if (t === "tens") { run = { t, f, T: 0, Fm: f.F * (X.p.dens / 24) * w[1] * (0.96 + R() * 0.08), eb: f.eb * (0.95 + R() * 0.1) * (X.p.weave === "twill" ? 1.1 : 1), pts: [[0, 0]], lp: 0 }; eps = 0; brokeT = false; }
      else if (t === "wick") { run = { t, f, T: 0, hm: f.wick * w[2] * (0.94 + R() * 0.12), pts: [[0, 0]], lp: 0 }; wh = 0; }
      else if (t === "shr") { run = { t, f, T: 0, v: shrink(f) * (0.92 + R() * 0.16) }; shrS = 0; sqm.stop().go([SQ[0], 2.6, SQ[2]], 0.3).go([HX, hp.topY + 2.4, HZ], 0.5).go([HX, hp.topY + 0.45, HZ], 0.3).wait(1.6).go([HX, hp.topY + 2.4, HZ], 0.3).go([SQ[0], 2.6, SQ[2]], 0.5).go(SQ, 0.3); }
      else { run = { t, f, T: 0, a: Math.min(178, f.cr * w[3] * (0.95 + R() * 0.1)) }; ang = 0; }
    },
    tick(dt) {
      sqm.upd(dt); let heating = false;
      if (run) { const o = run, f = o.f; o.T += dt;
        if (o.t === "tens") { const x = Math.min(1, o.T / 3.4); eps = x * o.eb; force = o.Fm * shape(f, x) + X.noise(o.Fm * 0.004); if (o.T - o.lp > 0.07) { o.lp = o.T; o.pts.push([+eps.toFixed(2), +Math.max(0, force).toFixed(0)]); curves.tens[f.i] = o.pts; if (cmode === "tens") X.plotSet(f.i, o.pts); }
          if (x >= 1) { brokeT = true; o.pts.push([+eps.toFixed(2), 0]); curves.tens[f.i] = o.pts; if (cmode === "tens") X.plotSet(f.i, o.pts); force = 0; run = null; done("tens", f, o.Fm, `F max = ${o.Fm.toFixed(0)} Н; тасрах суналт ${o.eb.toFixed(1)} %`); } }
        else if (o.t === "wick") { const tm = Math.min(10, o.T * 2); wh = o.hm * Math.sqrt(tm / 10); if (o.T - o.lp > 0.1) { o.lp = o.T; o.pts.push([+tm.toFixed(1), +wh.toFixed(1)]); curves.wick[f.i] = o.pts; if (cmode === "wick") X.plotSet(f.i, o.pts); } if (tm >= 10) { run = null; done("wick", f, o.hm, `10 мин-д ${o.hm.toFixed(0)} мм өргөгдсөн`); } }
        else if (o.t === "shr") { heating = o.T > 1.0 && o.T < 2.9; if (o.T > 1.3) shrS = o.v * clamp((o.T - 1.3) / 1.4, 0, 1); if (o.T > 3.6 && !sqm.busy) { run = null; const l = 100 * (1 - o.v / 100); done("shr", f, o.v, `${X.p.wt} °C: 100 → ${l.toFixed(1)} мм (агшилт ${o.v.toFixed(1)} %)`, o.v > 8 ? `<b>${f.n}</b> ${X.p.wt} °C-т ${o.v.toFixed(0)}% агшлаа — энэ даавууг 30 °C-аас халуун усаар угааж болохгүй (ширхэг эсгийрнэ).` : null); } }
        else { const pressed = o.T < 1.0; ang = pressed ? 0 : o.a * Math.PI / 180 * (1 - Math.exp(-(o.T - 1.0) / 0.5)); if (o.T > 3.2) { run = null; done("cre", f, o.a, `сэргэлтийн өнцөг ${o.a.toFixed(0)}° (${(o.a / 180 * 100).toFixed(0)} %)`); } }
      }
      // 3D
      // тууз 0.7-оос дээд хавчаарын (gb…gb+0.35) дотор 0.15 дм хүртэл үргэлжилнэ; тасарсны дараа хоёр хэсэг тус тусын хавчаараас унжина
      const st = 1 + eps / 100 * 1.6, L = 2.0 * st, hy = 0.85 + L + 0.66, gb = hy - 0.35, sTop = gb + 0.15, Fl = gb - 0.85; head.position.y = hy;
      if (brokeT) { sA.scale.y = 0.15 + 0.42 * Fl; sB.visible = true; sB.position.y = sTop; sB.scale.y = 0.15 + 0.5 * Fl; } else { sA.scale.y = sTop - 0.7; sB.visible = false; }
      wet.scale.y = Math.max(0.001, wh / 100 + 0.02); wet.visible = wh > 0.5;
      sq.scale.set(1 - shrS / 100, 1, 1 - shrS / 100); flap.rotation.z = -(Math.PI - ang) + Math.PI * 0 ; flap.rotation.z = Math.PI - ang; wgt.visible = !!run && run.t === "cre" && run.T < 1.0;
      heat += ((heating ? 1 : 0.15) - heat) * Math.min(1, dt * 2); hp.set(heat); bub.set(heating ? 0.8 : 0.05);
      setIf(tScr, `${Math.max(0, force).toFixed(0)} Н  ${eps.toFixed(1)}%`); setIf(clbl, `α = ${(ang * 180 / Math.PI).toFixed(0)}°`); setIf(slbl, `${(100 - shrS).toFixed(1)} мм`);
    },
    read: () => { const f = fab(); return [["Даавуу", f.n], ["Хүч", Math.max(0, force).toFixed(0), "Н"], ["Суналт", eps.toFixed(1), "%"], ["Шингээлт", wh.toFixed(0), "мм"], ["Агшилт", shrS.toFixed(1), "%"], ["Сэргэлт", (ang * 180 / Math.PI).toFixed(0), "°"]]; },
    busy: () => !!run,
    snap: () => ({ seed, res }),
    load(s) { if (!s) return; seed = s.seed || seed; if (s.res) res = Object.assign({ tens: {}, wick: {}, shr: {}, cre: {} }, s.res); if (!run) { Object.entries(WG).forEach(([k, g]) => (g.visible = k === X.p.weave)); pickFab(); if (cmode === "shr" || cmode === "cre") setChart(); } },
  };
  return inst;
}
})();
