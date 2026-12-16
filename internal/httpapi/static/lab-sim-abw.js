/* surgalt.mn — лабораторийн хөдөлгүүр: abw — «Ботгоны адал явдал»-ын үг, өгүүлбэр (6 настай хүүхдэд).
   Горимууд: word (Үгийн уул — 1–5 үетэй үгийг үе/үсгээр эвлүүлэх; sub = үеийн тоо), sent (Өгүүлбэрийн цайз — guided reading).
   lab-sim-abc.js-ийн нийтлэг хэсгийг (SGLab.abcKit: kit, game, assembler …) ашиглана — lab.js SD хамаарлаар түүнийг эхэлж ачаална. */
(() => {
"use strict";
const L = window.SGLab, AK = L && L.abcKit; if (!L) return;
if (!AK) { L.sim("abw", () => ({ title: "Уншиж сурах адал явдал", chart: null, goal: "Тоглоомын үндсэн файл ачаалагдсангүй — хуудсаа дахин ачаална уу." })); return; }
const { kit, game, assembler, parseW, shuffle, clamp, tone, pathP, PAL } = AK;
const chk = AK.chk;
const P = {};

/* ======================= агуулга ======================= */
// Үеийн хуваалт: нэг үе — нэг эгшиг (урт эгшиг, хоршиж эгшиг нэг); гийгүүлэгчийн давхцалд эхнийх нь өмнөх үед үлдэнэ (гү-зээлз-гэ-нэ).
// Нөхцөлтэй (хувилсан) үгэнд зургийн доор богино хэллэг (… — бүтээх үгийн байр) өгнө; олон тоо — олон зурагтай (#many:).
const parseC = (s) => s.split("|").map((x) => { const [p, e, ...c] = x.split(" "); return { ...parseW(p + " " + e)[0], cap: c.join(" ") }; });
const WORDS = {
  1: parseW("ном 📖|гэр #ger|хун 🦢|ус 💧|нар ☀️|сар 🌙|мод 🌳|уул ⛰️|гал 🔥|цас ❄️|сүү 🥛|цай 🍵|нүд 👁️|гар ✋|шүд 🦷"),
  2: parseW("а-лим 🍎|тэ-мээ 🐫|я-маа 🐐|ү-хэр 🐄|но-хой 🐶|цэ-цэг 🌸|бөм-бөг ⚽|шу-вуу 🐦|за-гас 🐟|туу-лай 🐰|дэв-тэр 📒|ши-рээ #table|бо-роо 🌧️|он-гоц ✈️|мал-гай 🧢|гу-тал 👟|ө-вөө 👴|э-мээ 👵|өн-дөг 🥚|чо-но 🐺"),
  3: parseW("ха-ран-даа ✏️|со-лон-го 🌈|эр-вээ-хэй 🦋|у-на-га 🐴|хул-га-на 🐭|хал-ба-га 🥄|сар-маг-чин 🐒|бөм-бөр-цөг 🌍|шу-вуу-хай 🐥|зул-за-га 🐱|цэ-цэр-лэг 🏫|хүү-хэл-дэй 🧸|шо-ко-лад 🍫|по-ми-дор 🍅|ком-пью-тер 💻"),
  4: parseC("гү-зээлз-гэ-нэ 🍓|те-ле-ви-зор 📺|ве-ло-си-пед 🚲|У-лаан-баа-тар 🏙️ Манай нийслэл|и-нээм-сэг-лэл 😊|а-во-ка-до 🥑|ба-яр-ла-лаа 🙏|пи-а-ни-но 🎹|ди-но-зав-рууд #many:🦕|тог-лоц-гоо-ё 🎲"),
  5: parseC("гү-зээлз-гэ-нэ-тэй 🍰 … бялуу|ве-ло-си-пед-тэй 🚴 … хүүхэд|те-ле-ви-зор-той 📺 … өрөө|У-лаан-баа-та-рын 🏙️ … гудамж|хүү-хэл-дэй-нүү-дээ #many:🧸 … тэврэв|эр-вээ-хэй-нүү-дийн #many:🦋 … далавч|и-нээм-сэг-лэ-лээр 😊 … мэндлэв|ма-те-ма-ти-кийн 🔢 … хичээл|цэ-цэр-лэ-гийн-хэн #many:🧒 … тоглов|ха-ран-даа-нуу-даа #many:✏️ … цуглуул"),
};
// Өгүүлбэр: [өгүүлбэр, зураг, …өөр зөв дараалал]. Эхний үг том үсгээр, сүүлийнх нь цэгтэй тул 2–3 үгтэйд дараалал ганц;
// 4 үгтэйд дунд үгс солигдож болох өгүүлбэрт бүх зөв дарааллыг зөвшөөрнө.
const SENTS = [
  [["Нар мандлаа.", "☀️"], ["Бороо орлоо.", "🌧️"], ["Ботго гүйнэ.", "🐫"], ["Шувуу нисэв.", "🐦"], ["Цэцэг дэлгэрэв.", "🌸"]],
  [["Аав ном уншина.", "📖"], ["Ээж цай чанана.", "🍵"], ["Нохой хашаанд хуцна.", "🐶"], ["Туулай лууван иднэ.", "🥕"], ["Тэнгэрт солонго татлаа.", "🌈"]],
  [["Би өнөөдөр сургуульд явна.", "🏫", "Би сургуульд өнөөдөр явна."], ["Бид хамтдаа бөмбөг тоглоно.", "⚽", "Бид бөмбөг хамтдаа тоглоно."], ["Эмээ надад үлгэр ярина.", "👵", "Эмээ үлгэр надад ярина."],
    ["Жижиг зулзага сүү ууна.", "🐱"], ["Миний дүү сайхан зурна.", "🖍️", "Миний сайхан дүү зурна."]],
].map((Ls) => Ls.map(([s, e, ...alt]) => ({ s, words: s.split(" "), e, alt: alt.map((a) => a.split(" ")) })));
const SENT_E = new Set(SENTS.flat().map((x) => x.e));

/* ======================= word — Үгийн уул (үе эвлүүлж үг бүтээх) ======================= */
P.word = (X, sub, K) => {
  const T = X.T, ns = clamp(+sub || 2, 1, 5), list = WORDS[ns], LV = Math.ceil(list.length / 5), P0 = K.P;
  // босоо дэлгэцэнд зам өндөрт (эвлүүлэх тавцангийн цаана Ботго харагдана)
  const hs = (P0 ? [1.0, 1.5, 2.0, 2.5, 3.0, 3.6] : [0, 0.55, 1.1, 1.65, 2.2, 2.8]), path = (P0 ? pathP(0, -2.9, 5.6) : [-6.0, -3.6, -1.2, 1.2, 3.6, 6.0].map((x) => [x, 0, -2.7])).map((p, i) => [p[0], hs[i], p[2]]);
  K.world({ mood: "lilac", path: path.map((p) => [p[0], p[1] + 0.001, p[2]]), flag: "#ff5a63", gers: P0 ? 0 : 2 });
  // хадан шат (ээлжилсэн пастел өнгө) ба уулс (ягаан-нил ягаан, оройдоо цастай)
  const STEP = ["#ffc9a8", "#c9b8ff", "#a8e6cf", "#ffe08a", "#ffb3c7", "#9fd8ff"];
  path.forEach((p, i) => { if (p[1] > 0.01) X.add(X.cyl(0.66, 0.8, p[1], K.m(STEP[i % STEP.length], { flat: true, r: 0.85 }), { seg: 7 }), p[0], 0, p[2]); });
  (P0 ? [[2.6, -4.6, 1.8, 5.2], [-2.4, -4.8, 1.7, 4.4]] : [[4.2, -3.9, 2.4, 5.6], [0.8, -4.3, 2.0, 4.2], [-3.4, -4.0, 2.2, 3.8], [7.4, 0.4, 1.3, 3.2]]).forEach(([x, z, r, h], i) => {
    const m = new T.Mesh(new T.ConeGeometry(r, h, 7), K.m(i % 2 ? "#c7a7f0" : "#b49be8", { flat: true, r: 0.9 })); m.position.set(x, h / 2, z); X.g.add(m);
    const sn = new T.Mesh(new T.ConeGeometry(r * 0.36, h * 0.36, 7), K.m("#fbfdff", { flat: true })); sn.position.set(x, h * 0.82 + 0.02, z); X.g.add(sn); });
  (P0 ? [[-4.8, 0.6, 0.9, "pine"], [4.9, 1.2, 0.8, "pine"]] : [[-8.2, 0.8, 1.0, "pine"], [-7.2, 3.4, 0.8, "pine"], [8.4, 2.6, 0.9, "pine"]]).forEach(([x, z, s, k]) => K.tree(x, z, s, k));
  K.frame([0, 2.0, 0.4], ns >= 4 ? 7.6 : 7.0, 3.6, { p: [[0, 3.0, 0.6], 3.3, 4.4] });
  let t = null, pic = null, A = null;
  const M = {
    key: "word:" + ns, levels: LV, path,
    title: `Үгийн уул — ${ns} үетэй үг`,
    goal: ns === 1 ? "Зургийг хараад <b>үсгүүдийг зөв дараалалд</b> дарж богино үг бүтээнэ." : `Зургийг хараад <b>${ns} үеийг зөв дараалалд</b> дарж үг бүтээн, үеэр нь алгадаж уншина.`,
    steps: ["Зургийг хараад нэрийг нь хэл", ns === 1 ? "Үсгүүдийг эхнээс нь дараалуулан дар" : "Эхний үеэс эхлэн шоонуудыг дараалуулан дар", "Үг бүтэхэд үеэр нь алгадаж уншаарай", "5 үг бүтээж Ботгыг оргилд гаргана"],
    theory: "<b>Play-based learning + phonics.</b> Зураг харж үе (эсвэл үсэг)-ийн шоонуудыг эвлүүлэн үг бүтээж, бүтсэн үгээ үеэр нь алгадаж уншина — үгийн бүтцийг тоглоомоор ойлгуулна. Нэг үетэй үгийг үсгээр нь эвлүүлнэ. Үе бүр нэг эгшигтэй (урт эгшиг ч нэг үе): та-ла, хул-га-на. 5 үетэй үгс нөхцөлтэй (гүзээлзгэнэтэй, эрвээхэйнүүдийн) тул зургийн доор богино хэллэг («… бялуу») өгч утгыг нь ойлгуулна; олон тооны үгэнд олон зураг харагдана.<br><small>Гараас 1–9 товчоор ч дарж болно.</small>",
    gen: (lv) => shuffle(list.slice((lv - 1) * 5, lv * 5)).map((w) => ({ w: w.w, e: w.e, cap: w.cap || "", parts: ns === 1 ? [...w.w] : w.parts })),
    check(tk, lv) { // хамтрагчийн даалгавар — зөвхөн энэ үеийн үгсээс
      const w = chk.obj(tk) && list.slice((lv - 1) * 5, lv * 5).find((x) => x.w === tk.w && x.e === tk.e); if (!w) return null;
      return { w: w.w, e: w.e, cap: w.cap || "", parts: ns === 1 ? [...w.w] : w.parts.slice() };
    },
    label: (tk) => tk.parts.join("-"),
    build(tk) {
      t = tk; const PY = K.P ? 3.7 : 2.9, cap = tk.cap || "";
      pic = K.pcard(tk.e, { w: cap ? 2.6 : 2.2, h: cap ? 2.6 : 2.2, c: "#ffe2a3", cap }); pic.position.set(0, PY + (cap ? 0.1 : 0), -1.4); K.tg.add(pic); K.grow(pic);
      const pb = pic, py = pic.position.y; K.live(pb, (dt, tt) => { if (!pb.userData.bnc) pb.position.y = py + Math.sin(tt * 1.4) * 0.1; });
      X.tag(pic, cap ? "Зураг: " + cap : "Зураг", () => { K.bounce(pic, 0.3); K.say(t.w); });
      const n = tk.parts.length, maxW = n >= 5 ? 2.3 : 2.6, wd = (p) => (ns === 1 ? 1.45 : clamp(0.75 + [...p].length * 0.42, 1.25, maxW));
      // үг бүтэхэд: од, алгадаж унших; нэг үетэй үгийг үсгээр нь биш бүтнээр нь дуудна (TTS гийгүүлэгчийг нэрээр нь уншдаг)
      fin = (b) => { const ok = G.ok(tk.w, tk.parts.join("-"), 1.2 + n * 0.6, b); if (ok) { A.clap(); K.say(ns === 1 ? tk.w : tk.parts.join(", ")); } };
      A = assembler(X, K, G, { parts: tk.parts, width: wd, h: 1.3, d: 0.9, slotY: 0, slotZ: 0.0, rowZ: 2.4, color: (k) => K.toyCol(k), px: 0.56, gap: 0.16, rgap: n >= 5 ? 0.25 : 0.45, onDone: (b) => fin(b) });
      G.pony.look(pic.position);
    },
    say: () => (t ? t.w : ""),
    cue: () => (t ? t.parts.join(" - ") : ""),
    hint(n) { if (!A) return; if (n === 1) X.note(`💡 Үеэр нь хэлээд үзээрэй: ${t.parts.join(" - ")}`); A.hintNext(); },
    autoHint() { A?.hintNext(); },
    solve() { A?.solveAll(); },
    solveStep() { A?.solveStep(); },
    keys: () => A?.keys() || [],
    snap: () => ({ placed: A?.placed || 0 }),
    // хамтрагчийн төлөв: тоо нь хэсгийн тоогоор хязгаарлагдана; бүх хэсэг суусан бол үг бүтсэн гэж үзнэ (тойрог гацахгүй)
    load(st) { if (!A || !chk.obj(st)) return; A.restore(st.placed); if (A.done) fin?.(); },
  };
  let fin = null;
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= sent — Өгүүлбэрийн цайз (guided reading) ======================= */
P.sent = (X, sub, K) => {
  const T = X.T, P0 = K.P;
  // босоо дэлгэцэнд Ботго цайзын хэрэм дээгүүр алхана (тавиур, үгсийн шоог хаахгүй): хэрэм гүнзгий, шүдлэг ар захаараа
  const WD = P0 ? 1.5 : 0.9, WZ = P0 ? -3.7 : -3.4, CD = P0 ? 0.36 : 0.92, CZ = WZ - WD / 2 + CD / 2 - (P0 ? 0 : 0.01);
  const path = K.world({ mood: "lilac", flag: "#ffc93c", gers: 0, path: P0 ? pathP(2.6, WZ + 0.12, 4.6) : [-5.4, -3.24, -1.08, 1.08, 3.24, 5.4].map((x) => [x, 0, -1.9]) });
  // тоглоомон цайз: бөөрөнхий ирмэгтэй хана, ээлжилсэн өнгийн шүдлэг, цамхаг (тууз, цонх), нуман хаалга
  const CW2 = P0 ? 7.4 : 11.2, TX = P0 ? 4.1 : 6.1, wallM = K.m("#ffe4cf", { r: 0.85, vc: true }), pinkM = K.m("#ffb8cb", { r: 0.8, vc: true }), towM = K.m("#ffd3bb", { r: 0.85 });
  X.add(new T.Mesh(K.toyGeo(CW2, 2.6, WD, 0.16), wallM), 0, 0, WZ);
  const nC = Math.round(CW2 / 1.06); for (let i = 0; i < nC; i++) X.add(new T.Mesh(K.toyGeo(0.62, 0.55, CD, 0.12), i % 2 ? pinkM : wallM), -CW2 / 2 + 0.31 + i * (CW2 - 0.62) / (nC - 1), 2.5, CZ);
  [-TX, TX].forEach((x) => {
    X.add(X.cyl(0.95, 1.05, 4.0, towM, { seg: 22 }), x, 0, -3.2); X.add(X.cyl(1.0, 1.0, 0.24, "#ff9fb7", { seg: 22 }), x, 3.25, -3.2);
    const win = new T.Mesh(new T.CircleGeometry(0.3, 20), K.m("#6f86e0", { r: 0.4 })); X.add(win, x, 2.35, -3.2 + 1.03);
    const rf = new T.Mesh(new T.ConeGeometry(1.25, 1.8, 22), K.m("#ff7b8a", { r: 0.7 })); X.add(rf, x, 4.9, -3.2); K.flag(x, 5.6, -3.2, "#ffc93c", 1.2); });
  const doorM = K.m("#c97a42", { r: 0.75 }); X.add(X.rbox(1.9, 1.45, 0.3, 0.1, doorM), 0, 0, -2.9);
  const arch = new T.Mesh(new T.CylinderGeometry(0.95, 0.95, 0.3, 28, 1, false, -Math.PI / 2, Math.PI), doorM); arch.rotation.x = -Math.PI / 2; X.add(arch, 0, 1.45, -2.9);
  [-0.35, 0.35].forEach((dx) => X.add(X.sphere(0.07, K.m(PAL.gold, { r: 0.3 })), dx, 0.85, -2.74));
  K.frame([0, 2.0, 0.4], 7.2, 3.5, { p: [[0, 2.9, 0.8], 3.3, 4.3] });
  let t = null, A = null, phase = 0, cards = [];
  const showPics = (inst) => {
    if (phase === 1 || !t) return; phase = 1; cards = [];
    // бүтсэн өгүүлбэр дээш хөөрч зургуудад зай гаргана (босоо дэлгэцэнд тавиур өндөр тул зургууд доор нь багтана — хөөрөхгүй)
    const upY = A.slotY + 2.3; if (!K.P) A.pieces.filter((p) => p.userData.used).forEach((p) => { if (inst) p.position.y = upY; else K.fly(p, [p.position.x, upY, p.position.z], 0.6, 0.3); });
    const others = shuffle(SENTS.flat().filter((s) => s.e !== t.e)).slice(0, 2).map((s) => s.e), es = t.pics || (t.pics = shuffle([t.e, ...others]));
    const cw = K.P ? 1.75 : 2.2, pos = K.rowPos(3, cw, K.P ? 0.3 : 1.0, { z: 2.5, cols: 3 }); // босоо дэлгэцэнд ч нэг мөр (өгүүлбэрийг хаахгүй)
    es.forEach((e, k) => { const c = K.pcard(e, { w: cw, h: cw, c: K.toyCol(k + 2) }); c.position.set(...pos[k]); K.tg.add(c); cards.push(c); if (!inst) { c.scale.setScalar(0.001); K.later(0.2 + k * 0.12, () => { K.grow(c); K.pop(); }); }
      X.tag(c, "Зураг " + (k + 1), () => M.pickPic(k)); });
    if (!inst) X.note("📖 Өгүүлбэрээ уншаад тохирох зургийг сонгоорой");
    X.sync(); // хамтрагчид болон дэлгэц эргэхэд: зургийн шат snapshot-д орно
  };
  const said = () => (A?.seq?.length === t?.words.length ? A.seq.join(" ") : t?.s || ""); // хүүхдийн бүтээсэн (зөв) дараалал
  const M = {
    key: "sent", levels: 3, path,
    lvName: (n) => n + "-р үе · " + (n + 1) + " үгтэй",
    title: "Өгүүлбэрийн цайз — өгүүлбэр бүтээх",
    goal: "Цайзын тоосгон дээрх <b>үгсийг зөв дараалалд</b> дарж өгүүлбэр бүтээн уншаад, өгүүлбэрт тохирох зургийг сонгоно.",
    steps: ["Том үсгээр эхэлсэн үгийг олж эхэлж дар", "Дараагийн үгсийг утгаар нь дараалуул — цэгтэй үг төгсгөлд", "Бүтсэн өгүүлбэрээ чанга уншаад тохирох зургийг сонго", "5 өгүүлбэр бүтээж цайзын тугт хүр"],
    theory: "<b>Guided reading (чиглүүлсэн уншлага).</b> Насанд хүрэгч чиглүүлж, хүүхэд үгсийг дараалуулан өгүүлбэр бүтээж уншаад, утгыг нь зурагтай холбож ойлгосноо батална. Зөвлөмж: эхний үг том үсгээр эхэлж, сүүлийн үгэнд цэг байна. Үе 1 — 2 үгтэй, үе 2 — 3 үгтэй, үе 3 — 4 үгтэй өгүүлбэр; дунд үгс нь солигдож болох өгүүлбэрт (Би сургуульд өнөөдөр явна.) бүх зөв дарааллыг зөвшөөрнө.",
    gen: (lv) => shuffle(SENTS[lv - 1]).map((s) => ({ s: s.s, words: s.words.slice(), e: s.e, alt: s.alt.map((a) => a.slice()) })),
    check(tk, lv) { const s = chk.obj(tk) && SENTS[lv - 1].find((x) => x.s === tk.s && x.e === tk.e); return s ? { s: s.s, words: s.words.slice(), e: s.e, alt: s.alt.map((a) => a.slice()) } : null; },
    label: (tk) => tk.s,
    build(tk) {
      t = tk; phase = 0; cards = [];
      const wd = (w) => clamp(0.7 + [...w].length * 0.3, 1.5, 3.4);
      A = assembler(X, K, G, { parts: tk.words, alt: tk.alt, width: wd, h: 1.05, d: 0.7, slotY: 0, slotZ: -0.4, rowZ: 2.3, color: (k) => K.toyCol(k + 1), px: 0.5, gap: 0.2, rgap: 0.5, slotC: "#fff1cf",
        onDone: () => { tone([[523, 0.1], [659, 0.1], [784, 0.16]]); A.clap(0.5); K.say(said()); X.sync(); K.later(0.5 + tk.words.length * 0.5, () => showPics()); } });
      G.pony.look([0, 1.5, 0]);
    },
    pickPic(k) {
      if (!t || phase !== 1) return; const c = cards[k]; if (!c) return;
      if (t.pics[k] !== t.e) { G.bad(c); return; }
      if (!G.play()) return; K.glow(c, true); K.bounce(c, 0.6); G.ok(said(), t.e, 1.7, c);
    },
    say: () => said(),
    cue: () => (t ? t.s : ""),
    hint(n) { if (!t) return; if (phase === 0) { if (n === 1) X.note("💡 Том үсгээр эхэлсэн үг эхэнд, цэгтэй үг төгсгөлд орно"); A.hintNext(); } else { const k = t.pics.indexOf(t.e); K.glow(cards[k], true); K.bounce(cards[k], 0.4); } },
    autoHint() { if (!t) return; if (phase === 0) A.hintNext(); else M.hint(2); },
    solve() { if (!t) return; if (phase === 0) { A.solveAll(); K.later(0.6, () => { showPics(true); M.pickPic(t.pics.indexOf(t.e)); }); return; } M.pickPic(t.pics.indexOf(t.e)); },
    solveStep() { if (!t) return; if (phase === 0) A.solveStep(); else M.pickPic(t.pics.indexOf(t.e)); },
    keys: () => (phase === 1 ? cards : A?.keys() || []),
    snap: () => ({ placed: A?.placed || 0, seq: A?.seq?.slice() || [], phase, pics: t?.pics || null }),
    // хамтрагч / дэлгэц эргэлт: дарааллыг шалгаж сэргээнэ; бүх үг суусан ч зураг гараагүй байвал (onDone → showPics завсар) зургийг шууд гаргана
    load(st) {
      if (!t || !A || !chk.obj(st)) return;
      A.restore(chk.arr(st.seq, 1, t.words.length, (w) => typeof w === "string") ? st.seq : st.placed);
      if (!A.done) return;
      if (st.phase === 1 && chk.arr(st.pics, 3, 3, (e) => SENT_E.has(e)) && chk.uniq(st.pics) && st.pics.includes(t.e)) t.pics = st.pics.slice();
      showPics(true);
    },
  };
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= бүртгэл ======================= */
L.sim("abw", (X, mode, sub) => { const f = P[mode] || P.word; return f(X, sub || "", kit(X)); });
})();
