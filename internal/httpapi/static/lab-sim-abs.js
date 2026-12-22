/* surgalt.mn — лабораторийн хөдөлгүүр: abs — «Баатрын адал явдал»-ын үлгэр, дэлгүүр (6 настай хүүхдэд).
   Горимууд: story (Үлгэрийн ном — interactive reading: ойлголт, таамаглалын асуулт, үлгэрээ дахин ярих),
   shop (Үсэг үгийн дэлгүүр — play-based learning: захиалгын үгийг уншиж бараа өгөх).
   lab-sim-abc.js-ийн нийтлэг хэсгийг (SGLab.abcKit) ашиглана — lab.js SD хамаарлаар түүнийг эхэлж ачаална. */
(() => {
"use strict";
const L = window.SGLab, AK = L && L.abcKit; if (!L) return;
if (!AK) { L.sim("abs", () => ({ title: "Уншиж сурах адал явдал", chart: null, goal: "Тоглоомын үндсэн файл ачаалагдсангүй — хуудсаа дахин ачаална уу." })); return; }
const { kit, game, parseW, shuffle, pickN, one, tone, pathP, PAL, FONT, SOFT } = AK;
const chk = AK.chk;
const P = {};

/* ======================= story — Үлгэрийн ном (interactive reading) ======================= */
// хуудас: e — зургийн эможинууд, s — бичвэр, q — асуулт, a — [эможи, тайлбар]×3, ok — зөв хариуны индекс (−1 = таамаглал: бүгд зөв)
const STORIES = [
  { t: "Ботго ээжээ хайв", pages: [
    { e: ["🐫", "🌄"], s: "Бяцхан ботго нойрноосоо сэрлээ. Ээж нь хаана байна?", q: "Хэн нойрноосоо сэрсэн бэ?", a: [["🐫", "ботго"], ["🐑", "хурга"], ["🐴", "унага"]], ok: 0 },
    { e: ["🐫", "🐑"], s: "Ботго хурганаас асуув: «Миний ээжийг харсан уу?»", q: "Ботго хэнээс асуусан бэ?", a: [["🐶", "нохой"], ["🐑", "хурга"], ["🐦", "шувуу"]], ok: 1 },
    { e: ["🐫", "🐦", "🌳"], s: "Шувуу жиргэв: «Ээж чинь голын эрэг дээр байна.»", q: "Ботго одоо хаашаа явах бол?", a: [["🌊", "гол руу"], ["⛰️", "уул руу"], ["#ger", "гэр лүү"]], ok: -1 },
    { e: ["🐫", "🌊", "🐫"], s: "Ботго гол руу гүйв. Тэнд ээж нь ус ууж байлаа.", q: "Ээж нь юу хийж байсан бэ?", a: [["💧", "ус ууж"], ["😴", "унтаж"], ["⚽", "тоглож"]], ok: 0 },
    { e: ["🐫", "❤️", "🐫"], s: "Ботго ээжтэйгээ тэврэлдэв. Тэд хамтдаа гэр лүүгээ алхлаа.", q: "Гэртээ очоод тэд юу хийх бол?", a: [["🌾", "өвс идэх"], ["😴", "унтах"], ["🎈", "тоглох"]], ok: -1 },
  ] },
  { t: "Туулай ба лууван", pages: [
    { e: ["🐰", "🥕"], s: "Туулай том лууван олов. Гэвч лууван газраас гарсангүй.", q: "Туулай юу олсон бэ?", a: [["🍎", "алим"], ["🥕", "лууван"], ["🍓", "гүзээлзгэнэ"]], ok: 1 },
    { e: ["🐰", "🐻", "🥕"], s: "Туулай баавгайг дуудав. Хоёулаа татсан ч лууван гарсангүй.", q: "Одоо тэд юу хийх бол?", a: [["🐭", "найзаа дуудах"], ["💪", "дахин татах"], ["😢", "уйлах"]], ok: -1 },
    { e: ["🐰", "🐻", "🐭"], s: "Бяцхан хулгана туслахаар ирэв. Гурвуулаа хамт татлаа.", q: "Хэн туслахаар ирсэн бэ?", a: [["🐘", "заан"], ["🦒", "анааш"], ["🐭", "хулгана"]], ok: 2 },
    { e: ["🥕", "🎉"], s: "Лууван газраас мултран гарлаа! Ямар том лууван бэ!", q: "Юу газраас гарч ирсэн бэ?", a: [["🥕", "лууван"], ["🌷", "цэцэг"], ["🍄", "мөөг"]], ok: 0 },
    { e: ["🐰", "🐻", "🐭", "🍲"], s: "Найзууд луувангаа хуваан идэв. Хамтдаа байх ямар сайхан!", q: "Маргааш тэд юу хийх бол?", a: [["⚽", "тоглох"], ["🌳", "зугаалах"], ["🎨", "зурах"]], ok: -1 },
  ] },
];
P.story = (X, sub, K) => {
  const T = X.T, P0 = K.P;
  // босоо дэлгэцэнд дэнж өндөр — Баатар номын цаана, дээгүүр алхана
  const TH = P0 ? 4.7 : 1.8, path = K.world({ mood: "dawn", terrace: { h: TH, z: -3.7 }, stone: "#fff1c4", flag: "#ff7aa8", path: P0 ? pathP(TH, -3.7, 5.0) : null });
  K.frame([0, 2.1, 0.9], 7.6, 3.9, { p: [[0, 2.9, 1.3], 3.5, 4.0] });
  (P0 ? [[-4.6, -1.2, 0.9, "round"], [4.7, -1.0, 0.8, "round"]] : [[-8.0, -0.6, 1.1, "round"], [8.0, -0.4, 1.0, "round"]]).forEach(([x, z, s, k]) => K.tree(x, z, s, k));
  // нээлттэй ном: хоёр хуудас (канвас), хавтас — хүүхэд рүү илүү эгц харсан
  const PW = 4.3, PH = 3.3, book = new T.Group(); book.position.set(0, P0 ? 2.3 : 1.15, P0 ? 0.6 : 0.5); book.rotation.x = P0 ? -0.5 : -0.7; if (P0) book.scale.setScalar(0.78); X.g.add(book);
  const cover = new T.Mesh(K.toyGeo(PW * 2 + 0.5, PH + 0.4, 0.16, 0.14), K.m("#ff6f91", { r: 0.6, vc: true })); cover.position.set(0, -0.2, -0.13); cover.castShadow = true; book.add(cover);
  const spine = X.cyl(0.13, 0.13, PH + 0.3, "#e8507a"); spine.position.set(0, -0.15, -0.02); book.add(spine);
  const pageL = K.card(PW, PH, () => {}, { ppu: 230, lit: true }), pageR = K.card(PW, PH, () => {}, { ppu: 230, lit: true });
  pageL.position.set(-PW / 2 - 0.04, PH / 2, 0.05); pageR.position.set(PW / 2 + 0.04, PH / 2, 0.05); book.add(pageL, pageR);
  [pageL, pageR].forEach((p) => { p.material.transparent = false; });
  const paper = (c, W, H) => { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "#fffdf5"); g.addColorStop(1, "#fbf1db"); c.fillStyle = g; c.fillRect(0, 0, W, H); };
  const wrap = (c, words, maxW) => { const lines = [[]]; let w = 0; const sp = c.measureText(" ").width; words.forEach((wd, i) => { const ww = c.measureText(wd).width; if (lines[lines.length - 1].length && w + sp + ww > maxW) { lines.push([]); w = 0; } const ln = lines[lines.length - 1]; ln.push(i); w += (ln.length > 1 ? sp : 0) + ww; }); return lines; };
  let st = null, pg = 0, t = null, hl = -1, cards = [], retell = false;
  const drawPic = (c, W, H, es, small) => { const n = es.length, sz = Math.min(W / (n + 0.3), H * (small ? 0.62 : 0.52)); es.forEach((e, k) => K.emoji(c, e, W * (k + 0.5) / n, H * (small ? 0.52 : 0.5) + (k % 2 ? sz * 0.12 : -sz * 0.08), sz)); };
  const drawLeft = () => pageL.userData.redraw((c, W, H) => {
    paper(c, W, H);
    if (retell) { K.txt(c, "Чи өөрөө үлгэрээ яриарай! 🗣️", W / 2, H * 0.1, H * 0.085, "#c2185b", "center", 800, W * 0.9); st.pages.slice(0, 3).forEach((p, k) => thumb(c, p, k, W * 0.04 + k * W * 0.32, H * 0.2, W * 0.3, H * 0.74)); return; }
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#dff1ff"); g.addColorStop(1, "#e3f8d8"); c.fillStyle = g; K.rr(c, W * 0.05, H * 0.06, W * 0.9, H * 0.88, W * 0.05); c.fill();
    drawPic(c, W, H, t.e); K.txt(c, String(pg + 1), W * 0.08, H * 0.93, H * 0.055, "#a08fb0");
  });
  const thumb = (c, p, k, x, y, w, h) => { c.fillStyle = "#fff1cc"; K.rr(c, x, y, w, h, w * 0.08); c.fill(); c.save(); c.translate(x, y); drawPic(c, w, h, p.e, true); c.restore(); K.txt(c, String(k + 1), x + w * 0.14, y + h * 0.12, h * 0.12, "#c2185b"); };
  const drawRight = () => pageR.userData.redraw((c, W, H) => {
    paper(c, W, H);
    if (retell) { st.pages.slice(3).forEach((p, k) => thumb(c, p, k + 3, W * 0.06 + k * W * 0.46, H * 0.2, W * 0.42, H * 0.74)); K.txt(c, "«" + st.t + "»", W / 2, H * 0.1, H * 0.085, "#7a3f14", "center", 800, W * 0.9); return; }
    // бичвэр том, мөр хоорондын зай өргөн (6 настанд); 🔊 дарахад үг үгээр тодорно
    const words = t.s.split(" "); let px = H * 0.112; c.font = `800 ${px}px ${FONT}`; let lines = wrap(c, words, W * 0.88);
    while (lines.length > 3 && px > H * 0.08) { px *= 0.92; c.font = `800 ${px}px ${FONT}`; lines = wrap(c, words, W * 0.88); }
    c.textBaseline = "middle"; c.textAlign = "left"; const lh = px * 1.42, y0 = H * 0.13 + px * 0.2;
    lines.forEach((ln, li) => { let x = W * 0.06; ln.forEach((wi) => { const wd = words[wi], ww = c.measureText(wd).width;
      if (wi === hl) { c.fillStyle = "#ffe066"; K.rr(c, x - 6, y0 + li * lh - px * 0.62, ww + 12, px * 1.24, px * 0.25); c.fill(); }
      c.fillStyle = wi === hl ? "#7a3f14" : "#3b2f4a"; c.fillText(wd, x, y0 + li * lh); x += ww + c.measureText(" ").width; }); });
    const qy = y0 + lines.length * lh + H * 0.05; c.fillStyle = t.ok < 0 ? "#ffe3ee" : "#dff0ff"; K.rr(c, W * 0.04, qy - H * 0.02, W * 0.92, H * 0.22, H * 0.05); c.fill();
    K.txt(c, (t.ok < 0 ? "🤔 " : "❓ ") + t.q, W / 2, qy + H * 0.09, H * 0.09, t.ok < 0 ? "#a3195b" : "#1b4cab", "center", 800, W * 0.86);
    K.txt(c, String(pg + 1) + " / " + st.pages.length, W * 0.9, H * 0.94, H * 0.055, "#a08fb0");
  });
  const M = {
    key: "story", levels: STORIES.length, path, heroS: P0 ? 1.35 : 1.8,
    lvName: (n) => n + ". «" + STORIES[n - 1].t + "»",
    title: "Үлгэрийн ном — зурагт уншлага",
    goal: "Зурагт номын хуудсыг хамтдаа уншаад (🔊 дарвал үг үгээр тодорно) асуултад <b>зургаар хариулна</b>. «🤔» асуулт — таамаглал: бүх хариулт зөв!",
    steps: ["Зүүн хуудасны зургийг хараад юу болж байгааг ярь", "Баруун хуудасны бичвэрийг хамтдаа унш (🔊 Сонсох)", "Асуултын хариуг доорх зургуудаас сонго", "Төгсгөлд нь үлгэрээ өөрөө дахин ярь"],
    theory: "<b>Interactive reading (Их Британи).</b> Зурагт ном уншихдаа хүүхдээс асуулт асууж (ойлголт: «Хэн…?»), үргэлжлэлийг таамаглуулж («Дараа нь юу болох бол?»), эцэст нь үлгэрийг өөрөөр нь яриулна. Таамаглалын асуултад буруу хариулт байхгүй — хүүхдийн бодлыг магтаж, «яагаад?» гэж асуугаарай.",
    gen: (lv) => STORIES[lv - 1].pages.map((p, i) => ({ i })),
    check: (tk, lv) => (chk.obj(tk) && chk.int(tk.i, 0, STORIES[lv - 1].pages.length - 1) ? { i: tk.i } : null),
    label: (tk) => (st ? st.pages[tk.i].q : ""),
    build(tk, S) {
      st = STORIES[S.lv - 1]; pg = tk.i; t = st.pages[pg]; hl = -1; retell = false; cards = [];
      drawLeft(); drawRight(); K.sfx("whoosh");
      const gap = K.P ? 2.15 : 2.9;
      t.a.forEach(([e, cap], k) => { const c = K.pcard(e, { w: 1.95, h: 2.1, c: t.ok < 0 ? "#ffc6dc" : "#bfe3ff", cap }); c.position.set((k - 1) * gap, 0, 3.5); c.rotation.x = -0.2; K.tg.add(c); cards.push(c);
        c.scale.setScalar(0.001); K.later(0.2 + k * 0.1, () => { K.grow(c); K.pop(); }); X.tag(c, cap, () => M.pick(k)); });
      G.pony.look(book.position);
    },
    pick(k) {
      if (!t) return; const c = cards[k];
      if (t.ok >= 0 && k !== t.ok) { G.bad(c, "Хуудсаа дахин хараарай 👀 — " + one(SOFT)); return; }
      if (!G.play()) return; K.glow(c, true); K.bounce(c, 0.6);
      if (t.ok < 0) X.note("🌟 Сайхан таамаглал! Яагаад тэгж бодсон бэ?");
      G.ok((pg + 1) + ". " + t.q, t.a[k][1], 1.8, c);
    },
    say() { // үг үгээр тодруулна (дуу хоолой байхгүй ч тодруулга ажиллана)
      if (!t || retell) return ""; const words = t.s.split(" "), g0 = K.gen, p0 = pg;
      words.forEach((_, i) => K.later(i * 0.6, () => { if (pg === p0 && g0 === K.gen) { hl = i; drawRight(); } }));
      K.later(words.length * 0.6 + 0.4, () => { if (pg === p0) { hl = -1; drawRight(); } }); X.step(1);
      return t.s;
    },
    cue: () => (t ? t.s : ""),
    hint(n) { if (!t) return; if (t.ok < 0) { X.note("💡 Энд буруу хариулт байхгүй — дуртайгаа сонгоорой!"); cards.forEach((c) => K.bounce(c, 0.3)); return; } if (n === 1) { X.note("💡 Зүүн хуудасны зургийг сайн хараарай"); M.say(); } else { K.glow(cards[t.ok], true); K.bounce(cards[t.ok], 0.4); } },
    solve() { if (t) M.pick(Math.max(0, t.ok)); },
    keys: () => cards,
    finish(S) { st = STORIES[S.lv - 1]; retell = true; drawLeft(); drawRight(); X.note("🗣️ Одоо үлгэрээ зургаар нь дарааллуулан өөрөө яриарай!"); },
  };
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= shop — Үсэг үгийн дэлгүүр (play-based learning) ======================= */
const SHOP = [
  parseW("а-лим 🍎|сүү 🥛|цай 🍵|ном 📖|бөм-бөг ⚽|өн-дөг 🥚|за-гас 🐟|мал-гай 🧢|гу-тал 👟|дэв-тэр 📒|талх 🍞|бя-луу 🍰|ус 💧|мах 🥩"),
  parseW("луу-ван 🥕|шо-ко-лад 🍫|по-ми-дор 🍅|ха-ран-даа ✏️|хүү-хэл-дэй 🧸|ма-шин 🚗|бай-цаа 🥬|га-дил 🍌|мал-гай 🧢|бөм-бөг ⚽|гу-тал 👟|өн-дөг 🥚|бя-луу 🍰|за-гас 🐟"),
];
const SHOP3 = [
  { w: "2 алим", e: "🍎", n: 2 }, { w: "3 өндөг", e: "🥚", n: 3 }, { w: "2 лууван", e: "🥕", n: 2 },
  { w: "улаан бөмбөг", e: "#ball:#ef4444", n: 1, with: ["#ball:#3b82f6", "#ball:#facc15"] }, { w: "цэнхэр бөмбөг", e: "#ball:#3b82f6", n: 1, with: ["#ball:#ef4444", "#ball:#22c55e"] },
  { w: "ногоон алим", e: "🍏", n: 1, with: ["🍎"] }, { w: "шар цэцэг", e: "🌼", n: 1, with: ["🌸", "🌹"] },
];
const SAFE = ["🥛", "🍵", "📖", "🐟", "🧢", "👟", "📒", "🍞", "🍰", "🍫", "🍅", "✏️", "🧸", "🚗", "🥬", "🍌"];
const SHOP_E = new Set([...SHOP[0], ...SHOP[1]].map((x) => x.e).concat(SAFE, SHOP3.flatMap((o) => [o.e, ...(o.with || [])]))); // тавиурт гарч болох бараа
const ANIM = ["🐻", "🐰", "🐶", "🐱", "🐼", "🦊", "🐸"];
P.shop = (X, sub, K) => {
  const T = X.T, P0 = K.P;
  const path = K.world({ mood: "gold", ground: "sand", stone: "#fff1c4", flag: "#4cbcef", gers: P0 ? 0 : 1, path: P0 ? pathP(0, 3.9, 4.4) : [-6.0, -3.6, -1.2, 1.2, 3.6, 6.0].map((x) => [x, 0, 3.7]) });
  // тавиур (хэвтээ: 2 давхар × 4; босоо: 3 давхар × 3), саравч, лангуу, сагс — байрлал нь эхлэх үеийн дэлгэцээр тогтоно
  const SZ = -1.9, sh = K.m(PAL.wood, { r: 0.8 }), sh2 = K.m("#f2cf9a", { r: 0.9 });
  const SW = P0 ? 5.9 : 10.8, SX = P0 ? 0 : -0.6, tiers = P0 ? [0.72, 2.38, 4.04] : [0.72, 2.38], cols = P0 ? 3 : 4, SH = P0 ? 5.75 : 4.1;
  X.add(X.box(SW, 0.7, 1.5, sh), SX, 0, SZ); tiers.slice(1).forEach((y) => X.add(X.box(SW, 0.16, 1.5, sh), SX, y - 0.08, SZ)); X.add(X.box(SW, SH, 0.12, sh2), SX, 0, SZ - 0.78);
  [SX - SW / 2 - 0.1, SX + SW / 2 + 0.1].forEach((x) => X.add(X.box(0.2, SH, 1.5, sh), x, 0, SZ));
  const nA = Math.round(SW / 1.35); for (let i = 0; i < nA; i++) { const a = X.box(SW / nA + 0.02, 0.14, 1.1, K.m(i % 2 ? "#ffffff" : "#ff7b8a", { r: 0.8 })); a.rotation.x = 0.35; X.add(a, SX - SW / 2 + (i + 0.5) * SW / nA, SH + 0.1, SZ + 0.2); }
  K.frame([0.3, 2.1, 0.6], 8.4, 3.8, { p: [[0, 4.1, 0.2], 3.3, 4.6] });
  const CX = P0 ? 0.8 : -1.2, CZ = P0 ? 1.4 : 1.3, CWd = P0 ? 3.6 : 6.0;
  X.add(new T.Mesh(K.toyGeo(CWd, 1.1, 1.3, 0.14), K.m("#6fd0ff", { r: 0.6, vc: true })), CX, 0, CZ); X.add(new T.Mesh(K.toyGeo(CWd + 0.25, 0.16, 1.5, 0.07), K.m("#fff4dc", { r: 0.7, vc: true })), CX, 1.04, CZ);
  for (let i = 0; i < Math.floor(CWd / 0.9); i++) X.add(X.box(0.42, 0.7, 0.02, K.m(i % 2 ? "#ffffff" : "#ffc93c", { r: 0.7 })), CX - CWd / 2 + 0.45 + i * 0.9 + 0.22, 0.2, CZ + 0.66); // лангууны хээ
  const BX = P0 ? -2.3 : -5.3, BZ = P0 ? 1.9 : 1.7, basket = X.cyl(0.85, 0.62, 0.75, PAL.wood, { open: true, seg: 18 }); basket.material = K.m(PAL.wood, { side: 2, r: 0.8 }); X.add(basket, BX, 0, BZ);
  X.add(X.cyl(0.6, 0.6, 0.04, PAL.wood2), BX, 0.02, BZ); const hd = new T.Mesh(new T.TorusGeometry(0.7, 0.05, 8, 28, Math.PI), K.m(PAL.wood2, { r: 0.8 })); X.add(hd, BX, 0.75, BZ);
  const coins = new T.Group(); X.g.add(coins); const COX = P0 ? 1.9 : 0.9;
  const coinM = K.m(PAL.gold, { r: 0.3, e: "#ffae00", ei: 0.18 });
  const syncCoins = (n) => { [...coins.children].forEach(K.trash); for (let i = 0; i < n; i++) { const c = X.cyl(0.28, 0.28, 0.07, coinM); c.position.set(COX + (i % 2) * 0.12, 1.2 + i * 0.075, CZ); coins.add(c); } };
  const slot = (k) => [SX + (k % cols - (cols - 1) / 2) * (P0 ? 1.8 : 2.7), tiers[tiers.length - 1 - Math.floor(k / cols)], SZ + 0.1];
  const custAt = P0 ? [-1.6, SH + 0.55, -1.5] : [6.3, 0, 1.4], bubAt = P0 ? [1.35, SH + 1.25, -1.3] : [6.1, 2.45, 1.6];
  let t = null, items = [], cust = null, bubble = null, got = 0;
  // сагсанд бараа хийх (inst — шууд, snapshot сэргээхэд)
  const toBasket = (from, inst) => { const cp = K.block("", { e: t.e, w: 1.0, h: 1.0, d: 0.8, c: K.toyCol(t.shelf.indexOf(t.e)) }), to = [BX + (got % 3 - 1) * 0.3, 0.2 + got * 0.2, BZ]; K.tg.add(cp);
    if (inst) { cp.position.set(...to); cp.scale.setScalar(0.55); } else { cp.position.copy(from.position); K.fly(cp, to, 0.6, 1.6); K.tween(0.6, (q) => cp.scale.setScalar(1 - q * 0.45)); } got++; };
  const M = {
    key: "shop", levels: 3, path, heroS: P0 ? 1.2 : 1.35,
    lvName: (n) => n + "-р үе · " + ["1–2 үетэй үг", "2–3 үетэй үг", "тоо, өнгөтэй захиалга"][n - 1],
    title: "Үсэг үгийн дэлгүүр",
    repeat: { key: "p-read", text: "Одоо чи уншаарай!", what: () => (t ? t.hy || t.w : ""), target: () => (t ? [t.w] : []) },
    goal: "Худалдан авагчийн картан дээрх <b>үгийг уншаад</b> тавиураас зөв барааг дарж сагсанд хийнэ — зоос олно!",
    steps: ["Амьтны барьсан картан дээрх үгийг үеэр нь унш", "Тавиураас тэр барааг олж дар — сагсанд орно", "Тоотой захиалгад («2 алим») тэр тооны барааг дар", "5 худалдан авагчид үйлчилж үеэ давна"],
    theory: "<b>Play-Based Learning (Скандинавын орнууд).</b> Дэлгүүр тоглож байхдаа үгийг уншиж, утгыг нь бодит зүйлтэй холбоно — уншлага утга учиртай, сонирхолтой болно. 1-р үе — 1–2 үетэй, 2-р үе — 2–3 үетэй үг, 3-р үе — тоо, өнгө орсон хоёр үгтэй захиалга.<br><small>Гараас 1–8 товчоор ч бараа сонгож болно.</small>",
    gen(l) {
      if (l === 3) return pickN(SHOP3, 5).map((o) => { const fill = pickN(SAFE.filter((e) => e !== o.e), 7 - (o.with || []).length); return { w: o.w, e: o.e, n: o.n, shelf: shuffle([o.e, ...(o.with || []), ...fill]), who: one(ANIM) }; });
      const Ls = SHOP[l - 1]; return pickN(Ls, 5).map((o) => { const fill = pickN([...SHOP[0], ...SHOP[1]].filter((x) => x.e !== o.e && x.w !== o.w).map((x) => x.e).filter((e, i, a) => a.indexOf(e) === i), 7); return { w: o.w, hy: o.parts.join("-"), e: o.e, n: 1, shelf: shuffle([o.e, ...fill]), who: one(ANIM) }; });
    },
    check(tk, lv) { // хамтрагчийн даалгавар: мэдэгдэх бараа, 8 давхардалгүй тавиур, зөв хариу тавиур дээр
      if (!chk.obj(tk) || !ANIM.includes(tk.who) || !chk.arr(tk.shelf, 8, 8, (e) => typeof e === "string" && SHOP_E.has(e)) || !chk.uniq(tk.shelf) || !tk.shelf.includes(tk.e)) return null;
      if (lv === 3) { const o = SHOP3.find((x) => x.w === tk.w && x.e === tk.e); return o ? { w: o.w, e: o.e, n: o.n, shelf: tk.shelf.slice(), who: tk.who } : null; }
      const o = SHOP[lv - 1].find((x) => x.w === tk.w && x.e === tk.e); return o ? { w: o.w, hy: o.parts.join("-"), e: o.e, n: 1, shelf: tk.shelf.slice(), who: tk.who } : null;
    },
    label: (tk) => tk.w,
    build(tk, S) {
      t = tk; items = []; got = 0; syncCoins(S.i);
      tk.shelf.forEach((e, k) => { const b = K.block("", { e, w: 1.3, h: 1.3, d: 1.0, c: K.toyCol(k) });
        b.position.set(...slot(k)); K.tg.add(b); items.push(b); b.scale.setScalar(0.001); K.later(0.05 + k * 0.05, () => K.grow(b)); X.tag(b, "Бараа " + (k + 1), () => M.pick(k)); });
      cust = K.pcard(tk.who, { w: 2.0, h: 2.2, c: "#ffc6dc" }); cust.position.set(...custAt); cust.rotation.y = P0 ? 0.1 : -0.4; K.tg.add(cust); K.grow(cust);
      const cb = cust; K.live(cb, (dt, tt) => { cb.rotation.z = Math.sin(tt * 2.2) * 0.03; });
      bubble = K.sign((c, W, H) => K.paint(c, tk.w, W / 2, H * 0.55, H * 0.6, { maxW: W * 0.9 }), { w: 3.0, h: 1.0, post: 0 });
      bubble.g.position.set(...bubAt); bubble.g.rotation.y = P0 ? -0.05 : -0.35; K.tg.add(bubble.g); K.grow(bubble.g);
      X.tag(bubble.g, "Захиалга: " + tk.w, () => { K.bounce(bubble.g, 0.25); K.say(tk.w); });
      G.pony.look(cust.position);
    },
    pick(k) {
      if (!t) return; const b = items[k];
      if (t.shelf[k] !== t.e) { G.bad(b, "Энэ биш ээ — картаа дахин уншаарай 🙂"); return; }
      if (!G.play()) return;
      toBasket(b); tone([[600 + got * 80, 0.1]]); K.bounce(b, 0.3);
      if (got < t.n) { X.note(`🧺 ${got} / ${t.n}`); X.sync(); return; }
      const coin = X.cyl(0.28, 0.28, 0.07, coinM); coin.position.set(cust.position.x, cust.position.y + 2.4, cust.position.z + 0.2); K.tg.add(coin);
      K.later(0.4, () => { K.coin(); K.fly(coin, [COX, 1.2 + G.S.i * 0.075, CZ], 0.7, 1.2); });
      G.ok(t.w, t.n > 1 ? t.n + " × " + t.e : t.e, 1.9, cust);
    },
    say: () => (t ? t.w : ""),
    cue: () => (t ? (t.hy || t.w) : ""),
    hint(n) { if (!t) return; if (n === 1) { K.bounce(bubble.g, 0.3); X.note("💡 Үеэр нь уншаарай: " + (t.hy || t.w)); } else { const k = t.shelf.indexOf(t.e); K.glow(items[k], true); K.bounce(items[k], 0.4); } },
    solve() { if (!t) return; const k = t.shelf.indexOf(t.e); for (let i = got; i < t.n; i++) M.pick(k); },
    keys: () => items,
    finish() { syncCoins(5); },
    reads: () => [["Зоос", String(coins.children.length)]],
    snap: () => ({ got }),
    // хамтрагч / дэлгэц эргэлт: сагсанд хийсэн барааг (захиалгын тооноос бага) сэргээнэ
    load(st) { if (!t || !chk.obj(st) || !chk.int(st.got, 1, t.n - 1)) return; while (got < st.got) toBasket(null, true); },
  };
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= бүртгэл ======================= */
L.sim("abs", (X, mode, sub) => { const f = P[mode] || P.story; return f(X, sub || "", kit(X)); });
})();
