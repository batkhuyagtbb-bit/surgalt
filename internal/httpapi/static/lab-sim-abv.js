/* surgalt.mn — лабораторийн хөдөлгүүр: abv — «Баатрын шоон арал» (6 настай хүүхэд тэнгэрт хөвөх шоон арал дээр үсэг, үг, өгүүлбэр уншиж сурна).
   «Уншиж сурах адал явдал» (mnread) ангиллын 9-р лаборатори. Баатар — шоон биетэй монгол хүү (хөх дээл, малгай, гутал).
   Горимууд:
     letter — Үсгэн шоо цуглуулах: зорилтот үсэгтэй шоог олж товшино — эхний товшилтоор шоо «сэрж» дэвхцэн гэрэлтэнэ, дахин товшиход
              бэлэг шиг задарч, оч болон 🧺 сагс руу нисэнэ (авиа таних → ижил төстэй үсэг → үгэн доторх үсэг → том/жижиг → зургийн эхний авиа)
     word   — Үгээр барих: үе (эхний үед үсэг)-ийн шоог дарааллаар нь тавцан дээр зөөж, үг бүтээхэд шоонууд жижиг дүрс болж хувирна
     sent   — Өгүүлбэрээр амилуулах: самбар дээрх өгүүлбэрийг уншаад арал дээр гүйцэтгэх (мод тарих, хаалга нээх…); сүүлийн үед үгсийг эрэмбэлнэ
   Нийтлэг тоглоомын урсгал, HUD, од, наалт, дуу — SGLab.abcKit (lab-sim-abc.js). Энэ файл зөвхөн арал, баатар, горимуудыг агуулна.
   Хэв маяг: зөөлөн ирмэгтэй өнгөт шоо (дээд тал нь цайвар), пастел өнгө, бөөрөнхий HTML HUD — канвасаар үүсгэсэн бүтэц, гаднын файлгүй.
   Даалгаврын дуудлага: алхах, нисэх, хөдөлгөөний дараах callback бүр эхэлсэн даалгаврынхаа K.gen-ийг барина — даалгавар солигдсон бол юу ч хийхгүй.
   Тестэд: SGLab._abc.solve() / step() (кит), SGLab._abv.targets() — дэлгэцэн дээрх идэвхтэй объектуудын координат, SGLab._abv.mapCheck(). */
(() => {
"use strict";
const L = window.SGLab, AK = L && L.abcKit; if (!L) return;
if (!AK) { L.sim("abv", () => ({ title: "Баатрын шоон арал", chart: null, goal: "Тоглоомын үндсэн файл ачаалагдсангүй — хуудсаа дахин ачаална уу." })); return; }
const { kit, game, parseW, shuffle, pickN, one, clamp, lerp, tone, sfx, typeOf, sndOf, PAL, FONT, EMO, KW, GROUPS, SOFT } = AK;
const TAU = Math.PI * 2, HP = Math.PI / 2;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const back = (t) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; };
const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/* ======================= агуулга: үсэг ======================= */
// Андуурагддаг (ижил төстэй) үсгийн хос — «twin» үед хуурамч сонголт болно
const TWIN = { О: "Ө", Ө: "О", У: "Ү", Ү: "У", Ш: "Щ", Щ: "Ш", И: "Й", Й: "И", Е: "Ё", Ё: "Е", З: "Э", Э: "З", Ь: "Ъ", Ъ: "Ь", Ы: "Ь", Ц: "Щ", Н: "П", П: "Н", Ж: "Х", Х: "Ж", В: "Б", Б: "В", Р: "Ф", Ф: "Р", Ч: "У", Я: "Р", Ю: "О", К: "Ж", Л: "Д", Д: "Л", Г: "Т", Т: "Г", С: "Э", М: "Н", А: "Л" };
// Үе бүр: g — бүлэг (кит-ийн авиа заах дараалал), n — шооны тоо, k — төрөл: find — үсгийг ол, twin — ижил төстэйгээс ялга,
// in — үгэн дотор шараар тодруулсан үсгийг ол (Ы, Ь, Ъ үгийн эхэнд ордоггүй), case — жижиг үсгийн томыг ол, pic — зургийн эхний авиа
const LLV = [
  { g: 0, n: 3, k: "find" }, { g: 1, n: 4, k: "find" }, { g: 2, n: 4, k: "find" }, { g: 3, n: 5, k: "twin" },
  { g: 4, n: 5, k: "twin" }, { g: 5, n: 5, k: "twin" }, { g: 6, n: 5, k: "in" }, { g: -1, n: 5, k: "case" }, { g: -1, n: 5, k: "pic" },
];
const CASE = "АБЕЁДРУФ"; // том, жижиг хэлбэр нь илт ялгаатай үсэг (А/а, Б/б, Е/е …) — В/в, К/к мэт адилхан харагддагийг оруулахгүй
const ALLCH = GROUPS.join("");
// Зургийн үе: китийн зураг хүүхдэд ойлгомжгүй бол өөр зураг (😄 «инээд» → 🐆 ирвэс). a — хүүхэд зургийг нэрлэж болох бусад үг
const PICO = { И: { w: "ирвэс", e: "🐆", a: ["ирвэс", "бар", "муур"] } };
const picOf = (ch) => PICO[ch] || KW[ch];
const PICS = [...ALLCH].filter((ch) => !"ЙЩЪЫЬЕ".includes(ch) && KW[ch] && picOf(ch).w[0] === ch.toLowerCase() && picOf(ch).e[0] !== "#");
const INW = [...GROUPS[6]].filter((ch) => KW[ch] && KW[ch].w.includes(ch.toLowerCase())); // «in» үе: түлхүүр үгэндээ тэр үсэг орсон

/* ======================= агуулга: үг (үеэр) ======================= */
// «үе-үе зураг [… тайлбар]». Зураг # — китийн зурсан зураг (#ger). 5-р үе: нэг нөхцөлтэй үг + тайлбар (… — бүтээх үгийн байр),
// хадгалж, дуудах нь үндсэн үг (BASE) — арал дээр үлдэх дүрс тэр үгийнх
const WLV = [
  "гэр #ger|мод 🌳|нар ☀️|сар 🌙|уул ⛰️|ном 📖|гал 🔥|хун 🦢|од ⭐|морь 🐴",
  "а-лим 🍎|тэ-мээ 🐫|цэ-цэг 🌸|за-гас 🐟|ма-шин 🚗|шу-вуу 🐦|бөм-бөг ⚽|өн-дөг 🥚|туу-лай 🐰|но-хой 🐶|баав-гай 🧸|сур-гууль 🏫|бя-луу 🍰",
  "со-лон-го 🌈|эр-вээ-хэй 🦋|по-ми-дор 🍅|бөм-бөр-цөг 🌍|хул-га-на 🐭|ха-ран-даа ✏️|шо-ко-лад 🍫|сар-маг-чин 🐒|ди-но-завр 🦕",
  "гү-зээлз-гэ-нэ 🍓|те-ле-ви-зор 📺|ве-ло-си-пед 🚲|на-ран-цэ-цэг 🌻|пи-а-ни-но 🎹|и-нээм-сэг-лэл 😊",
  "гү-зээлз-гэ-нэ-тэй 🍰 … бялуу|ве-ло-си-пед-тэй 🚴 … хүүхэд|те-ле-ви-зор-той 📺 … өрөө|на-ран-цэ-цэг-тэй 🌻 … талбай|и-нээм-сэг-лэ-лээр 😊 … мэндлэв",
];
const BASE = { гүзээлзгэнэтэй: "бялуу", велосипедтэй: "велосипед", телевизортой: "телевизор", наранцэцэгтэй: "наранцэцэг", инээмсэглэлээр: "инээмсэглэл" };
WLV.forEach((s, k) => { WLV[k] = s.split("|").map((x) => { const [p, e, ...c] = x.split(" "), o = parseW(p + " " + e)[0], cap = c.join(" ");
  return { w: o.w, parts: k === 0 ? [...o.w] : o.parts, e: o.e, cap, b: BASE[o.w] || o.w }; }); });
const WORDS = new Map(); WLV.flat().forEach((o) => WORDS.set(o.w, o));
const phrase = (o) => (o.cap ? o.cap.replace("…", o.w) : o.w); // «гүзээлзгэнэтэй бялуу»
// Үндсэн үг → шоон дүрс (MOD); байхгүй бол зурагтай хөшөө (эможи)
const WMOD = { гэр: "ger", мод: "tree", нар: "sun", сар: "moon", уул: "mount", ном: "book", гал: "fire", хун: "swan", од: "star", морь: "horse",
  алим: "apple", тэмээ: "camel", цэцэг: "flower", загас: "fish", машин: "car", шувуу: "bird", бөмбөг: "ball", өндөг: "egg", баавгай: "teddy", сургууль: "school",
  бялуу: "cake", солонго: "rainbow", эрвээхэй: "bfly", помидор: "tomato", бөмбөрцөг: "globe", гүзээлзгэнэ: "berry", телевизор: "tv", велосипед: "bike", наранцэцэг: "sunfl" };

/* ======================= агуулга: өгүүлбэр ======================= */
// «өгүүлбэр|үйлдэл[|өөр зөв дараалал…]»: plant tree|flower N [ger|pond] · door · fire · fish · feed · sun · take өнгө N [home] · go tree|ger|pond|fire [slow] · bird tree|roof
// Өгүүлбэр бүр хүүхдэд хийх үйлдлийг хэлнэ. Үг эрэмбэлэх үед утга нь хэвээр үлдэх өөр дарааллыг (|-ээр) мөн зөв гэж үзнэ.
const SENTS = [
  ["Мод тарь.|plant tree 1", "Цэцэг тарь.|plant flower 1", "Хаалгыг нээ.|door", "Гал асаа.|fire", "Загасыг тэжээ.|fish", "Шувууг тэжээ.|feed", "Нарыг сэрээ.|sun"],
  ["Улаан шоог ав.|take red 1", "Цэнхэр шоог ав.|take blue 1", "Шар шоог ав.|take yellow 1", "Гурван цэцэг тарь.|plant flower 3", "Хоёр мод тарь.|plant tree 2", "Гэрийн хаалгыг нээ.|door", "Загасанд хоол өг.|fish"],
  ["Баатар мод руу явлаа.|go tree", "Баатар гэр лүү гүйлээ.|go ger", "Баатар нуур луу явлаа.|go pond", "Хоёр ногоон шоог ав.|take green 2", "Шувуу модон дээр суув.|bird tree",
    "Гэрийн дэргэд цэцэг тарь.|plant flower 1 ger", "Унтаж буй нарыг сэрээ.|sun", "Нуурын загасанд хоол өг.|fish"],
  ["Баатар улаан шоог авч ирлээ.|take red 1 home", "Нуурын эрэг дээр цэцэг тарь.|plant flower 1 pond", "Гэрийн дэргэд хоёр мод тарь.|plant tree 2 ger",
    "Баатар гал руу аажуухан алхлаа.|go fire slow|Баатар аажуухан гал руу алхлаа.", "Шувуу гэрийн дээвэр дээр буулаа.|bird roof"],
].map((lv) => lv.map((s) => { const [t, a, ...alt] = s.split("|"); const p = a.split(" "); return { s: t, v: p[0], a: p[1] || "", n: +p[2] || 1, x: p[3] || "", alt }; }));
const SALL = SENTS.flat();
const CUBEC = { red: "#ff5a63", blue: "#3f86f2", yellow: "#ffc93c", green: "#4fc26b" };
const CUBEN = { red: "улаан", blue: "цэнхэр", yellow: "шар", green: "ногоон" };

/* ======================= шоон дүрсүүд (воксел) ======================= */
// Өнгө: нэг тэмдэгт → hex. Гэрэлтдэг (гэрэлд үл хамаарах) өнгө: GLOWC
const VC = { w: "#fffaf2", W: "#ffffff", r: "#ef4f5f", R: "#c7364a", o: "#ff9f43", O: "#e9803a", y: "#ffd84d", e: "#f8deb8", t: "#e8b679", T: "#c98a52",
  n: "#a8683a", N: "#6e4429", g: "#6cc36a", G: "#3f9a4a", l: "#a9de80", b: "#5aa9ff", B: "#2f6fd6", c: "#9ad8ff", u: "#4cbcef", p: "#ff8fb8", P: "#b07cf0",
  k: "#3b2f4a", s: "#d9d4e6", a: "#9aa3b5", A: "#5b6275", S: "#fbfdff", m: "#fff0b3", Y: "#ffe066", F: "#ff8a3d", Q: "#ffd23f", Z: "#7fe3ff", "*": "#ffcf3a" };
const GLOWC = "mYFQZ*";
// Дүрс бүр: (A) => {...}. A.b(x0,y0,z0,x1,y1,z1,c) — хайрцаг (c="." — сийлнэ), A.s(cx,cy,cz,rx,ry,rz,c) — эллипсоид,
// A.f(x,y,c) — (x,y) баганын хамгийн урд вокселийг будна, A.t(x,z,c) — хамгийн дээд вокселийг, A.r(мөрүүд, z0, z1, y0) — зураг (дээд мөр эхэнд),
// A.v(x,y,z,c) — нэг воксел, A.p(fn(x,y,z,c) → c) — бүгдийг будах. Тэнхлэг: x — баруун, y — дээш, z — урагш (камер тийш).
const MOD = {
  ger: ({ b }) => { b(1, 0, 1, 6, 1, 6, "w"); b(1, 2, 1, 6, 2, 6, "r"); [[1, 1], [6, 1], [1, 6], [6, 6]].forEach(([x, z]) => b(x, 0, z, x, 2, z, "."));
    b(0, 3, 1, 7, 3, 6, "W"); b(1, 3, 0, 6, 3, 7, "W"); b(1, 4, 2, 6, 4, 5, "W"); b(2, 4, 1, 5, 4, 6, "W"); b(2, 5, 2, 5, 5, 5, "W"); b(3, 6, 3, 4, 6, 4, "o"); b(3, 0, 6, 4, 1, 6, "o"); },
  tree: ({ b, s, f }) => { b(3, 0, 3, 4, 3, 4, "n"); s(4, 5.4, 4, 3, 2.5, 3, "G"); s(4, 6.4, 4, 2.6, 2, 2.6, "g"); f(2, 5, "r"); f(5, 6, "r"); f(4, 4, "r"); },
  sun: ({ b, s, f }) => { s(4, 5, 4, 3, 3, 3, "Y"); b(3, 8, 3, 4, 8, 4, "Q"); b(3, 1, 3, 4, 1, 4, "Q"); b(0, 4, 3, 0, 5, 4, "Q"); b(7, 4, 3, 7, 5, 4, "Q");
    [[1, 7], [6, 7], [1, 2], [6, 2]].forEach(([x, y]) => b(x, y, 3, x, y, 4, "Q")); f(2, 6, "k"); f(5, 6, "k"); f(2, 4, "O"); f(3, 3, "O"); f(4, 3, "O"); f(5, 4, "O"); },
  moon: ({ b, s }) => { s(4, 5, 4, 3.3, 3.3, 1.4, "m"); s(5.8, 6, 4, 2.6, 2.6, 2.2, "."); b(5, 7, 3, 7, 7, 4, "*"); b(6, 6, 3, 6, 8, 4, "*"); },
  mount: ({ b }) => { b(0, 0, 1, 7, 0, 6, "g"); b(1, 0, 0, 6, 0, 7, "g"); b(1, 1, 1, 6, 2, 6, "a"); b(2, 3, 2, 5, 4, 5, "a"); b(2, 4, 2, 5, 4, 5, "S"); b(3, 5, 3, 4, 6, 4, "S"); b(1, 1, 6, 2, 1, 6, "G"); b(5, 1, 1, 6, 1, 1, "G"); },
  book: ({ b, t }) => { b(0, 0, 1, 7, 0, 6, "B"); b(0, 1, 1, 3, 2, 6, "W"); b(4, 1, 1, 7, 2, 6, "W"); b(3, 2, 1, 4, 2, 6, "."); b(0, 2, 1, 0, 2, 6, "."); b(7, 2, 1, 7, 2, 6, ".");
    [2, 4].forEach((z) => { t(1, z, "a"); t(2, z, "a"); t(5, z, "a"); t(6, z, "a"); }); b(3, 0, 7, 4, 1, 7, "r"); },
  fire: ({ b, s }) => { b(0, 0, 3, 7, 1, 4, "n"); b(3, 0, 0, 4, 1, 7, "N"); s(4, 3, 4, 2.4, 2.2, 2.4, "F"); s(4, 4.4, 4, 1.6, 2, 1.6, "Q"); b(3, 6, 3, 4, 7, 4, "Y"); },
  swan: ({ b, s }) => { b(0, 0, 1, 7, 0, 6, "u"); b(1, 0, 0, 6, 0, 7, "u"); s(4, 2.6, 3, 2.6, 1.6, 3, "W"); b(3, 4, 5, 4, 7, 5, "W"); b(3, 8, 4, 4, 9, 6, "W");
    b(3, 8, 7, 4, 8, 7, "o"); b(3, 9, 6, 4, 9, 6, "k"); b(1, 3, 1, 1, 4, 3, "w"); b(6, 3, 1, 6, 4, 3, "w"); b(3, 3, 0, 4, 4, 0, "W"); },
  star: ({ r, f }) => { r(["...**...", "...**...", "********", ".******.", "..****..", "..****..", ".**..**.", "**....**"], 3, 4); f(2, 4, "k"); f(5, 4, "k"); f(3, 3, "O"); f(4, 3, "O"); },
  horse: ({ b }) => { b(1, 2, 2, 5, 3, 5, "T"); b(0, 2, 3, 0, 4, 4, "N"); [[1, 2], [1, 5], [5, 2], [5, 5]].forEach(([x, z]) => { b(x, 1, z, x, 1, z, "T"); b(x, 0, z, x, 0, z, "N"); });
    b(5, 4, 3, 6, 5, 4, "T"); b(6, 6, 3, 7, 6, 4, "T"); b(7, 5, 3, 7, 5, 4, "e"); b(5, 6, 3, 5, 7, 4, "N"); b(6, 7, 3, 6, 7, 4, "T"); b(6, 6, 2, 6, 6, 2, "k"); b(6, 6, 5, 6, 6, 5, "k"); b(2, 4, 2, 3, 4, 5, "r"); },
  camel: ({ b }) => { b(1, 2, 2, 5, 3, 5, "t"); b(1, 4, 3, 2, 5, 4, "T"); b(4, 4, 3, 5, 5, 4, "T"); b(1, 5, 3, 1, 5, 4, "."); b(5, 5, 3, 5, 5, 4, ".");
    [[1, 2], [1, 5], [5, 2], [5, 5]].forEach(([x, z]) => b(x, 0, z, x, 1, z, "t")); b(6, 3, 3, 6, 5, 4, "t"); b(6, 6, 3, 7, 6, 4, "t"); b(7, 5, 3, 7, 5, 4, "e");
    b(0, 2, 3, 0, 3, 4, "T"); b(6, 6, 2, 6, 6, 2, "k"); b(6, 6, 5, 6, 6, 5, "k"); b(6, 4, 2, 6, 4, 5, "r"); },
  apple: ({ b, s, f }) => { s(4, 3, 4, 3, 3, 3, "r"); b(4, 6, 4, 4, 7, 4, "n"); b(5, 7, 4, 6, 7, 4, "g"); f(2, 4, "p"); f(3, 5, "p"); },
  flower: ({ b, s, f }) => { b(2, 0, 2, 5, 1, 5, "o"); b(1, 2, 1, 6, 2, 6, "O"); b(2, 2, 2, 5, 2, 5, "n"); b(3, 3, 3, 4, 4, 4, "G"); b(5, 4, 3, 5, 4, 4, "g"); b(2, 3, 3, 2, 3, 4, "g");
    s(4, 6, 4, 2.6, 2, 1.3, "p"); f(3, 6, "y"); f(4, 6, "y"); f(3, 5, "y"); f(4, 5, "y"); },
  fish: ({ b, r, f }) => { b(1, 0, 2, 6, 0, 5, "u"); r(["...OO...", "O.ooooo.", "OOoooooo", "OOoooooo", "O.ooooo.", "...OO..."], 3, 4, 1); b(3, 2, 2, 5, 5, 5, "o");
    [2, 3, 4, 5].forEach((y) => f(3, y, "W")); f(5, 4, "k"); f(7, 3, "R"); },
  car: ({ b, r }) => { r(["..rrrr..", "..cccc..", "rrrrrrrr", "rrrrrrrr"], 1, 6, 2); [[1, 1], [5, 1], [1, 6], [5, 6]].forEach(([x, z]) => b(x, 0, z, x + 1, 1, z, "k"));
    b(7, 3, 2, 7, 3, 2, "Y"); b(7, 3, 5, 7, 3, 5, "Y"); b(0, 3, 2, 0, 3, 2, "R"); b(0, 3, 5, 0, 3, 5, "R"); },
  bird: ({ b, s, f }) => { s(4, 3, 4, 2.6, 2.4, 2.4, "b"); [[3, 1], [4, 1], [3, 2], [4, 2]].forEach(([x, y]) => f(x, y, "c")); f(2, 4, "k"); f(5, 4, "k");
    b(3, 3, 7, 4, 3, 7, "o"); b(3, 5, 4, 4, 5, 4, "B"); b(4, 6, 4, 4, 6, 4, "B"); b(1, 2, 3, 1, 3, 4, "B"); b(6, 2, 3, 6, 3, 4, "B"); b(3, 0, 4, 3, 0, 4, "o"); b(4, 0, 4, 4, 0, 4, "o"); },
  ball: ({ s, p }) => { s(4, 4, 4, 3.5, 3.5, 3.5, "W"); p((x, y, z, c) => { if (y >= 7 || y <= 0) return "W"; const a = Math.atan2(z + 0.5 - 4, x + 0.5 - 4); return "rybgro"[Math.floor(((a + Math.PI) / TAU) * 6) % 6]; }); },
  egg: ({ b, s, f }) => { b(1, 0, 1, 6, 1, 6, "n"); b(2, 1, 2, 5, 1, 5, "."); b(1, 0, 1, 1, 1, 1, "."); b(6, 0, 1, 6, 1, 1, "."); b(1, 0, 6, 1, 1, 6, "."); b(6, 0, 6, 6, 1, 6, ".");
    s(4, 4.6, 4, 2.4, 3.2, 2.4, "w"); f(3, 6, "y"); f(5, 4, "y"); f(2, 3, "p"); },
  rainbow: ({ v, s }) => { for (let x = 0; x < 10; x++) for (let y = 0; y < 6; y++) { const d = Math.hypot(x + 0.5 - 5, y + 0.2), c = d >= 5 ? "" : d >= 4.2 ? "r" : d >= 3.4 ? "y" : d >= 2.6 ? "g" : d >= 1.8 ? "b" : ""; if (c) { v(x, y, 3, c); v(x, y, 4, c); } }
    s(1.2, 0.6, 4, 1.6, 1.1, 1.6, "W"); s(8.8, 0.6, 4, 1.6, 1.1, 1.6, "W"); },
  bfly: ({ b, r }) => { r([".k....k.", "..k..k..", "PPP..PPP", "PyP..PyP", "PPP..PPP", ".pp..pp.", ".ppp.pp.", "..p..p.."], 3, 4, 0); b(3, 1, 2, 4, 5, 5, "k"); b(3, 6, 3, 4, 6, 4, "k"); },
  teddy: ({ b, s, f }) => { s(4, 2.2, 4, 2.6, 2.2, 2.2, "T"); s(4, 5.6, 4, 2.2, 1.9, 2, "T"); b(1, 7, 3, 2, 7, 4, "T"); b(5, 7, 3, 6, 7, 4, "T"); b(0, 2, 3, 0, 3, 4, "T"); b(7, 2, 3, 7, 3, 4, "T");
    [[3, 4], [4, 4], [3, 5], [4, 5], [3, 1], [4, 1], [3, 2], [4, 2]].forEach(([x, y]) => f(x, y, "e")); f(3, 5, "k"); f(4, 5, "k"); f(2, 6, "k"); f(5, 6, "k"); b(2, 4, 2, 5, 4, 5, "r"); },
  tomato: ({ b, s, f }) => { s(4, 3, 4, 3.2, 2.8, 3.2, "r"); b(4, 6, 4, 4, 7, 4, "G"); b(2, 6, 4, 6, 6, 4, "g"); b(4, 6, 2, 4, 6, 6, "g"); f(2, 4, "p"); },
  school: ({ b }) => { b(1, 0, 1, 6, 3, 6, "w"); b(0, 4, 0, 7, 4, 7, "r"); b(1, 5, 1, 6, 5, 6, "o"); b(2, 6, 2, 5, 6, 5, "y"); b(3, 7, 3, 4, 7, 4, "g");
    b(3, 0, 6, 4, 2, 6, "b"); b(1, 2, 6, 2, 2, 6, "c"); b(5, 2, 6, 6, 2, 6, "c"); b(4, 8, 4, 4, 9, 4, "n"); b(5, 9, 4, 5, 9, 4, "r"); },
  globe: ({ b, s, p }) => { b(2, 0, 2, 5, 0, 5, "n"); b(3, 1, 3, 4, 1, 4, "N"); s(4, 4.6, 4, 3.4, 3.4, 3.4, "u");
    const land = [[2, 6, 6, 1.9], [6, 4, 6, 1.7], [4, 2, 1, 2], [1, 3, 3, 1.6], [6, 7, 2, 1.5]];
    p((x, y, z, c) => (c === "u" && land.some(([lx, ly, lz, r]) => (x - lx) ** 2 + (y - ly) ** 2 + (z - lz) ** 2 <= r * r) ? "g" : c)); },
  berry: ({ v, b, f }) => { [1.1, 1.9, 2.6, 3.1, 3.3, 3.1].forEach((rr, y) => { for (let x = 0; x < 8; x++) for (let z = 0; z < 8; z++) if ((x + 0.5 - 4) ** 2 + (z + 0.5 - 4) ** 2 <= rr * rr) v(x, y, z, "r"); });
    [[2, 2], [4, 1], [5, 3], [3, 4], [1, 4], [6, 5], [4, 5], [2, 1]].forEach(([x, y]) => f(x, y, "y")); b(2, 6, 3, 5, 6, 4, "g"); b(3, 6, 2, 4, 6, 5, "g"); b(4, 7, 4, 4, 7, 4, "G"); },
  tv: ({ b }) => { b(0, 1, 2, 7, 6, 5, "A"); b(1, 2, 5, 6, 5, 5, "Z"); b(2, 4, 5, 2, 4, 5, "k"); b(5, 4, 5, 5, 4, 5, "k"); b(3, 3, 5, 4, 3, 5, "k"); b(2, 2, 5, 2, 2, 5, "Z");
    b(1, 0, 3, 1, 0, 4, "A"); b(6, 0, 3, 6, 0, 4, "A"); b(2, 7, 4, 2, 7, 4, "a"); b(1, 8, 4, 1, 8, 4, "a"); b(5, 7, 4, 5, 7, 4, "a"); b(6, 8, 4, 6, 8, 4, "a"); },
  bike: ({ v, b }) => { [[2.5, 2], [7.5, 2]].forEach(([cx, cy]) => { for (let x = 0; x < 10; x++) for (let y = 0; y < 5; y++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d >= 1.2 && d <= 2.2) v(x, y, 4, "k"); else if (d < 0.6) v(x, y, 4, "a"); } });
    b(3, 3, 4, 6, 3, 4, "r"); b(3, 2, 4, 3, 2, 4, "r"); b(4, 2, 4, 4, 2, 4, "r"); b(5, 1, 4, 5, 2, 4, "r"); b(7, 3, 4, 7, 4, 4, "r"); b(3, 4, 4, 3, 4, 4, "r"); b(2, 5, 3, 4, 5, 5, "N"); b(7, 5, 3, 7, 5, 5, "A"); b(7, 5, 2, 7, 5, 6, "A"); },
  sunfl: ({ b, r }) => { b(3, 0, 3, 4, 3, 4, "G"); b(5, 1, 3, 6, 1, 4, "g"); b(1, 2, 3, 2, 2, 4, "g");
    r(["..oyyo..", ".yyyyyy.", "oyNNNNyo", "yyNnnNyy", "yyNnnNyy", "oyNNNNyo", ".yyyyyy.", "..oyyo.."], 3, 4, 4); },
  cake: ({ v, b }) => { const disc = (y0, y1, rr, c) => { for (let y = y0; y <= y1; y++) for (let x = 0; x < 8; x++) for (let z = 0; z < 8; z++) if ((x + 0.5 - 4) ** 2 + (z + 0.5 - 4) ** 2 <= rr * rr) v(x, y, z, c); };
    disc(0, 1, 3.5, "p"); disc(2, 2, 3.5, "w"); disc(3, 4, 2.5, "p"); disc(5, 5, 2.5, "w"); b(2, 6, 3, 2, 6, 3, "r"); b(5, 6, 4, 5, 6, 4, "r"); b(3, 6, 5, 3, 6, 5, "r"); b(4, 6, 2, 4, 6, 2, "r"); b(4, 6, 4, 4, 7, 4, "b"); b(4, 8, 4, 4, 8, 4, "Q"); },
};
// Хөдөлгөөн: hover — хөвнө, spin — эргэнэ, flame — дүрэлзэнэ, flap — далавчаа дэвнэ, jump — үсэрнэ
const MANIM = { sun: "hover", moon: "hover", star: "spin", fire: "flame", bfly: "flap", bird: "jump", fish: "jump", globe: "spin", ball: "jump" };
// Воксел дүрсийг тооцоолох (модулийн түвшинд санах — CPU-н өгөгдөл)
const VOX = new Map();
function voxels(key) {
  if (VOX.has(key)) return VOX.get(key);
  const m = new Map(), K3 = (x, y, z) => x + "," + y + "," + z;
  const set = (x, y, z, c) => { if (c === "." || !c) m.delete(K3(x, y, z)); else m.set(K3(x, y, z), c); };
  const A = {
    v: set,
    b: (x0, y0, z0, x1, y1, z1, c) => { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) set(x, y, z, c); },
    s: (cx, cy, cz, rx, ry = rx, rz = rx, c) => { if (typeof ry === "string") { c = ry; ry = rz = rx; }
      for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let z = Math.floor(cz - rz - 1); z <= cz + rz + 1; z++)
        if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 + ((z + 0.5 - cz) / rz) ** 2 <= 1) set(x, y, z, c); },
    f: (x, y, c) => { let best = null; for (const k of m.keys()) { const [a, b2, z] = k.split(",").map(Number); if (a === x && b2 === y && (best === null || z > best)) best = z; } if (best !== null) set(x, y, best, c); },
    t: (x, z, c) => { let best = null; for (const k of m.keys()) { const [a, y, z2] = k.split(",").map(Number); if (a === x && z2 === z && (best === null || y > best)) best = y; } if (best !== null) set(x, best, z, c); },
    r: (rows, z0, z1, y0 = 0) => rows.forEach((row, i) => { const y = y0 + rows.length - 1 - i; [...row].forEach((ch, x) => { if (ch !== "." && ch !== " ") for (let z = z0; z <= z1; z++) set(x, y, z, ch); }); }),
    p: (fn) => { for (const [k, c] of [...m]) { const [x, y, z] = k.split(",").map(Number); set(x, y, z, fn(x, y, z, c)); } },
  };
  try { MOD[key](A); } catch (e) { console.error(e); }
  const list = []; let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9, mnz = 1e9, mxz = -1e9;
  for (const [k, c] of m) { const [x, y, z] = k.split(",").map(Number); list.push([x, y, z, c]); mnx = Math.min(mnx, x); mxx = Math.max(mxx, x); mny = Math.min(mny, y); mxy = Math.max(mxy, y); mnz = Math.min(mnz, z); mxz = Math.max(mxz, z); }
  // дотор талын (6 хөрштэй) вокселийг зурахгүй
  const vis = list.filter(([x, y, z]) => ![[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].every(([a, b2, c2]) => m.has(K3(x + a, y + b2, z + c2))));
  const out = { list: vis, n: list.length, cx: (mnx + mxx + 1) / 2, cz: (mnz + mxz + 1) / 2, y0: mny, w: Math.max(mxx - mnx + 1, mxz - mnz + 1, 8), h: mxy - mny + 1 };
  VOX.set(key, out); return out;
}

/* ======================= газрын зураг (хэвтээ L, босоо P) ======================= */
// t: өндөр (1–5 шоо), w — ус, s — элс, . — хоосон. f: t мод, y гэр (2×2), d гэрийн дэргэдэх хөрс, e нуурын эргийн хөрс, x хөрс, k өнгөт шооны байр,
// p барих тавцан, c гал, b шувууны шон, L дүрсийн талбай, o Баатрын гэр, g самбар.
// Дүрэм: k-д шоо, L-д дүрс байхад ч бүх зорилт (мод, гал, шувуу, нуур, гэрийн үүд, шоо, талбай, тавцан) гэрээс хүрэх замтай,
// хөрс бүр бусад 2 хөрсөнд тарьсан ч хүрэгдэнэ — mapCheck() (?labdev үед консолд) шалгана. Уул (2–4) — авирч болох шат.
const MAPS = {
  L: { t: ["1123432111", "11111111ww", "11111111ww", "1111111111", ".11111111.", ".ssssssss."],
       f: ["L.....t..L", "yyd.kx.e..", "yyd...k...", "c..kxk...b", ".LpppppLt.", "....o...g."] },
  P: { t: ["11211", "11111", "11111", "111ww", "111ww", "11111", "11111", "1sss1"],
       f: ["Lt..L", ".k.kb", ".....", "yy...", "yy...", "dd.ee", "ppppp", "ckogk"] },
};
const BLK = "tycbg"; // алхаж болохгүй чимэглэл
// mapCheck() → [алдаа…] — газрын зураг бүрийг (k, L эзлэгдсэн) шалгана
function mapCheck() {
  const out = [];
  for (const [nm, MP] of Object.entries(MAPS)) {
    const GW = MP.t[0].length, GH = MP.t.length, cells = [];
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const tc = MP.t[j][i], fc = MP.f[j][i]; cells.push({ i, j, k: j * GW + i, e: tc === ".", w: tc === "w", h: tc === "." ? -9 : tc === "w" ? 0 : tc === "s" ? 1 : +tc, f: fc === "." ? "" : fc }); }
    const at = (i, j) => (i < 0 || j < 0 || i >= GW || j >= GH ? null : cells[j * GW + i]), nb4 = (c) => [at(c.i + 1, c.j), at(c.i - 1, c.j), at(c.i, c.j + 1), at(c.i, c.j - 1)].filter((n) => n && !n.e);
    const feat = (ch) => cells.filter((c) => c.f === ch), home = feat("o")[0], wc = cells.filter((c) => c.w), soils = cells.filter((c) => c.f && "dex".includes(c.f));
    const reach = (occ) => { const ok = (c) => !c.e && !c.w && !(c.f && BLK.includes(c.f)) && !occ.has(c.k), seen = new Set([home.k]), q = [home];
      while (q.length) { const c = q.shift(); for (const n of nb4(c)) if (!seen.has(n.k) && ok(n) && Math.abs(n.h - c.h) <= 1) { seen.add(n.k); q.push(n); } } return seen; };
    const touch = (c, R) => nb4(c).some((n) => R.has(n.k)), occ0 = new Set([...feat("k"), ...feat("L")].map((c) => c.k)), R = reach(occ0);
    const bad = (s) => out.push(nm + ": " + s);
    for (const c of cells) if (c.f && !"tydexkpcbLog".includes(c.f)) bad(`үл мэдэгдэх тэмдэг «${c.f}»(${c.i},${c.j})`);
    for (const ch of "tcbogp") if (!feat(ch).length) bad(`«${ch}» алга`); if (!wc.length || feat("y").length !== 4 || feat("k").length < 4 || feat("L").length < 2) bad("объект дутуу");
    for (const ch of "tcbkL") for (const c of feat(ch)) if (!touch(c, R)) bad(`${ch}(${c.i},${c.j})`);
    for (const c of feat("p")) if (!R.has(c.k)) bad(`p(${c.i},${c.j})`);
    if (wc.length && !wc.some((c) => touch(c, R))) bad("нуур");
    const gy = feat("y"); if (gy.length) { const mj = Math.max(...gy.map((c) => c.j)); if (!gy.filter((c) => c.j === mj).some((c) => { const f = at(c.i, c.j + 1); return f && R.has(f.k); })) bad("гэрийн үүд"); }
    for (const s of soils) { const o = soils.filter((q) => q !== s), subs = [[]]; o.forEach((a, x) => { subs.push([a]); o.slice(x + 1).forEach((b) => subs.push([a, b])); });
      if (subs.some((sub) => !touch(s, reach(new Set([...occ0, ...sub.map((q) => q.k)]))))) bad(`хөрс(${s.i},${s.j})`); }
    const near = (c, cs) => cs.some((q) => Math.max(Math.abs(q.i - c.i), Math.abs(q.j - c.j)) <= 1);
    if (soils.filter((c) => near(c, gy)).length < 2 || soils.filter((c) => near(c, wc)).length < 1 || soils.length < 3) bad("хөрс хүрэлцэхгүй");
  }
  return out;
}
if (/[?&]labdev\b/.test(location.search)) { try { const e = mapCheck(); if (e.length) console.warn("abv mapCheck:", e.join("; ")); } catch (err) { console.warn(err); } }

/* ======================= хадгалалт: барьсан дүрсүүд (localStorage «sg_abv_v1», хамгийн ихдээ 40 үндсэн үг) ======================= */
const VKEY = "sg_abv_v1";
const vstore = {
  c: null, // санах ойн хуулбар (самбарын «reads» 160 ms тутам уншдаг — JSON-г дахин задлахгүй)
  get() { if (this.c) return this.c.slice();
    let b = []; try { const d = JSON.parse(localStorage.getItem(VKEY) || "{}"); b = d && Array.isArray(d.b) ? d.b.filter((w) => typeof w === "string" && WORDS.has(w)).slice(-40) : []; } catch {}
    this.c = b; return b.slice(); },
  add(w) { if (!WORDS.has(w)) return; const b = this.get(); b.push(w); this.c = b.slice(-40); try { localStorage.setItem(VKEY, JSON.stringify({ b: this.c })); } catch {} },
};
addEventListener("storage", (e) => { if (e.key === VKEY || e.key === null) vstore.c = null; });
const ROT = {}; // горим бүрийн арлын эргэлт (дэлгэц эргэхэд хадгалагдана)
/* ======================= HUD-ийн нэмэлт загвар (китийн .abk дотор; ижил товч, өнгө, хөдөлгөөн) ======================= */
const MF = "Manrope,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";
const CSS = `
.abk.abv .abv-card{position:absolute;left:0;right:0;top:94px;margin:0 auto;width:max-content;max-width:min(760px,calc(100% - 200px));display:flex;align-items:center;justify-content:center;gap:12px;padding:8px 18px 8px 10px;border-radius:28px;background:rgba(255,255,255,.95);box-shadow:0 6px 0 rgba(236,201,141,.95),0 14px 26px -14px rgba(90,55,20,.55);color:#3b2f4a;pointer-events:none;animation:abk-in .45s cubic-bezier(.3,1.5,.5,1) both}
.abv-g{display:grid;place-items:center;flex:none;min-width:66px;height:66px;padding:0 8px;border-radius:20px;background:linear-gradient(180deg,#fffdf6,#ffeccb);box-shadow:inset 0 -4px 0 rgba(170,120,50,.16);font:800 50px/1 ${MF}}
.abv-g.v{color:#ef3f4f}.abv-g.c{color:#2f78ea}.abv-g.s{color:#7f8ca2}.abv-g.e{font:400 46px/1 ${EMO}}
.abv-g.pop{animation:abk-pop .55s cubic-bezier(.3,1.9,.5,1)}
.abv-g canvas{display:block;width:56px;height:56px}
.abv-t{font:800 16px/1.25 ${MF};color:#6b5a7b;max-width:240px;text-wrap:balance}
.abv-cap{font:800 26px/1.1 ${MF};color:#8a7a95;white-space:nowrap}
.abv-wc{display:flex;align-items:center;gap:10px}
.abv-iw{font:800 34px/1.1 ${MF};white-space:nowrap}.abv-iw b{padding:0 1px;border-radius:9px}
.abv-iw b.hl{background:#ffe066;box-shadow:0 0 0 3px #ffd23f;padding:0 4px;margin:0 2px}
.abv-bk{display:flex;align-items:center;gap:5px;flex:none;padding:6px 11px 6px 8px;border-radius:999px;background:#fff3c4;font:800 21px/1 ${MF};color:#7a4300}
.abv-bk i{font:400 28px/1 ${EMO};font-style:normal}
.abv-bk.pop{animation:abk-pop .5s cubic-bezier(.3,1.9,.5,1)}
.abv-w{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.abv-sl{display:grid;place-items:center;min-width:46px;height:54px;padding:0 8px;border-radius:14px;border:3px dashed #e6c995;font:800 32px/1 ${MF};transition:background .2s,transform .25s,border-color .2s}
.abv-sl.on{border:3px solid #ffe3a3;background:#fffaf0;animation:abk-pop .45s cubic-bezier(.3,1.9,.5,1)}
.abv-sl.hl{background:#ffe066;border-color:#ffd23f;transform:translateY(-4px)}
.abv-v{color:#ef3f4f}.abv-c{color:#2f78ea}.abv-x{color:#7f8ca2}
.abv-s{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 8px;max-width:560px;font:800 30px/1.25 ${MF}}
.abv-s span{padding:2px 7px;border-radius:12px;transition:background .25s,transform .25s}
.abv-s span.hl{background:#ffe066;transform:translateY(-3px)}
.abv-s span.gap{min-width:58px;height:1.05em;border:3px dashed #e6c995;border-radius:12px;padding:0}
.abv-s span.cur{border-color:#ffc23a;background:#fff6d6}
.abv-s span.new{animation:abk-pop .45s cubic-bezier(.3,1.9,.5,1)}
.abv-n{flex:none;padding:7px 11px;border-radius:999px;background:#e9f9df;color:#2f6b1f;font:800 19px/1 ${MF}}
.abk.abv .abv-rot{position:absolute;top:50%;margin-top:-34px}
.abk.abv .abv-rl{left:max(12px,env(safe-area-inset-left))}.abk.abv .abv-rr{right:max(12px,env(safe-area-inset-right))}
.abv-rot svg{width:40px;height:40px;fill:none;stroke:#7a4300;stroke-width:2.7;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}
.abk.abv .abv-chips{position:absolute;left:12px;right:12px;bottom:150px;display:flex;flex-wrap:wrap;justify-content:center;gap:12px}
body:has(.abk.abv) .lab-toast{pointer-events:none} /* мэдэгдэл (toast) доорх шоо, товчийг хаахгүй — хүүхэд шууд дахин оролдоно */
.abk.abv .abv-chips .abk-b.wide{min-width:92px;height:62px;padding:0 18px}
.abk.abv .abv-chips .abk-b.wide span{font-size:25px;color:#3b2f4a}
.abk.abv .abv-chips .abk-b.used{visibility:hidden}
@media (max-width:560px){
  .abk.abv .abv-card{top:84px;max-width:calc(100% - 120px);padding:6px 8px;gap:6px;border-radius:22px}
  .abv-g{min-width:50px;height:50px;font-size:38px;border-radius:15px;padding:0 6px}.abv-g.e{font-size:32px}.abv-g canvas{width:42px;height:42px}
  .abv-cap{font-size:16px}.abv-iw{font-size:24px}.abv-wc{flex-direction:column;gap:2px}
  .abv-t{display:none}.abv-bk{font-size:18px;padding:5px 9px 5px 6px}.abv-bk i{font-size:22px}
  .abv-s{font-size:21px;gap:2px 4px}.abv-s span{padding:1px 4px}.abv-s span.gap{min-width:40px}
  .abv-sl{min-width:26px;height:38px;font-size:17px;padding:0 3px;border-width:2px;border-radius:11px}.abv-w{gap:3px}
  .abk.abv .abv-rot{top:90px;margin-top:0;width:48px;height:48px;border-radius:17px}.abk.abv .abv-rl{left:8px}.abk.abv .abv-rr{right:8px}
  .abv-rot svg{width:30px;height:30px}
  .abk.abv .abv-chips{bottom:164px;gap:8px}.abk.abv .abv-chips .abk-b.wide{min-width:72px;height:64px;padding:0 12px}.abk.abv .abv-chips .abk-b.wide span{font-size:20px}
}
/* намхан хэвтээ дэлгэц: самбар зүүн баганад, үгийн товчнууд баруун баганад — арлын дээд, доод хэсэг чөлөөтэй үлдэнэ */
@media (max-height:520px){
  .abk.abv .abv-card{top:72px;left:max(10px,env(safe-area-inset-left));right:auto;margin:0;width:max-content;max-width:204px;flex-direction:column;gap:6px;padding:8px 10px;border-radius:22px}
  .abv-g{min-width:46px;height:46px;font-size:34px;border-radius:14px}.abv-g.e{font-size:30px}.abv-g canvas{width:40px;height:40px}.abv-t{display:none}
  .abv-s{font-size:19px;gap:2px 5px;max-width:184px}.abv-w{max-width:184px}.abv-sl{height:38px;font-size:21px;min-width:28px}.abv-n{font-size:16px;padding:5px 9px}
  .abv-cap{font-size:16px}.abv-iw{font-size:24px}.abv-bk{font-size:18px}.abv-wc{flex-direction:column;gap:2px}
  .abk.abv .abv-rot{top:auto;bottom:76px;margin-top:0;width:48px;height:48px;border-radius:17px}.abv-rot svg{width:30px;height:30px}
  .abk.abv .abv-chips{top:72px;bottom:auto;left:auto;right:calc(max(10px,env(safe-area-inset-right)) + 62px);width:204px;gap:8px}.abk.abv .abv-chips .abk-b.wide{height:56px;min-width:64px;padding:0 12px}.abk.abv .abv-chips .abk-b.wide span{font-size:19px}
}`;
function injectCSS() { if (document.getElementById("abv-css")) return; const s = document.createElement("style"); s.id = "abv-css"; s.textContent = CSS; document.head.append(s); }
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const tcls = (ch) => ({ v: "abv-v", c: "abv-c", s: "abv-x" }[typeOf(ch)] || "");
// Үгийг үсэг бүрээр нь өнгөт span-аар (textContent) бүтээнэ; hl — тодруулах үсгийн дугаар
const wordEl = (w, cls, hl = -1) => { const e = el("span", cls); [...String(w)].forEach((ch, i) => e.append(el("b", tcls(ch) + (i === hl ? " hl" : ""), ch))); return e; };
// Самбарын зураг: эможи — текстээр, китийн зурсан зураг (#ger, #brush …) — канвас дээр K.emoji-гоор
const picEl = (K, e, cls = "abv-g e") => { const g = el("span", cls); g.setAttribute("aria-hidden", "true");
  if (String(e)[0] !== "#") { g.textContent = e; return g; }
  const cv = document.createElement("canvas"); cv.width = cv.height = 112; try { K.emoji(cv.getContext("2d"), e, 56, 58, 100); } catch (err) { console.error(err); } g.append(cv); return g; };
const ARR_CW = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M30 26a11 11 0 1 1-2.5-15.5"/><path d="M28.5 4.5v7h-7"/></svg>';
const ARR_CCW = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10 26a11 11 0 1 0 2.5-15.5"/><path d="M11.5 4.5v7h7"/></svg>';

/* ======================= өнгөний уур амьсгал (өглөө → үд → алтан → жаргах, шөнө) ======================= */
const MOODS = {
  morning: { sky: ["#58adf2", "#a6dbff", "#e8f7ff"], sun: ["#fff0d8", 1.15], hemi: ["#d9eeff", "#a9cf7e", 0.62], fill: 0.2, cloud: "#ffffff", star: 0, sunY: 0.36, sunC: "#ffe27a" },
  noon: { sky: ["#3f9ef0", "#8fd0ff", "#dcf2ff"], sun: ["#ffffff", 1.22], hemi: ["#d6ecff", "#a2cc76", 0.6], fill: 0.18, cloud: "#ffffff", star: 0, sunY: 0.5, sunC: "#ffe066" },
  gold: { sky: ["#4c8fe3", "#ffcf96", "#ffe8c8"], sun: ["#ffd9a6", 1.12], hemi: ["#ffe7c9", "#b8c873", 0.6], fill: 0.18, cloud: "#fff3e2", star: 0, sunY: 0.24, sunC: "#ffc24d" },
  sunset: { sky: ["#6b70d6", "#ff9fb0", "#ffd3b4"], sun: ["#ffb98f", 1.02], hemi: ["#ffd9e2", "#b7b878", 0.62], fill: 0.2, cloud: "#ffe0e6", star: 0.15, sunY: 0.12, sunC: "#ff9e5a" },
  night: { sky: ["#141a4a", "#36408f", "#6b70b8"], sun: ["#a9b8ff", 0.42], hemi: ["#8a98e0", "#4a5a78", 0.5], fill: 0.26, cloud: "#aab2e6", star: 1, sunY: -0.3, sunC: "#ffe066" },
};

/* ======================= геометр, бүтэц ======================= */
// Зөөлөн ирмэгтэй нэгж шоо (−0.5…0.5): 6 тал + 12 налуу ирмэг + 8 булан; оройн өнгө — дээд тал цайвар, доод бараан
function chamferGeo(T, b) {
  const h = 0.5 - b, P = [], N = [], C = [], U = [];
  const shade = (n) => (n[1] > 0 ? 0.84 + 0.16 * n[1] + (n[1] < 0.99 ? 0.05 : 0) : 0.84 + 0.24 * n[1]);
  const tri = (a, p2, p3, n, uv) => {
    const ab = [p2[0] - a[0], p2[1] - a[1], p2[2] - a[2]], ac = [p3[0] - a[0], p3[1] - a[1], p3[2] - a[2]];
    const cr = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0) { [p2, p3] = [p3, p2]; uv = [uv[0], uv[2], uv[1]]; }
    const s = shade(n); [a, p2, p3].forEach((p, i) => { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); C.push(s, s, s); U.push(uv[i][0], uv[i][1]); });
  };
  const quad = (a, b2, c, d, n, uv) => { tri(a, b2, c, n, [uv[0], uv[1], uv[2]]); tri(a, c, d, n, [uv[0], uv[2], uv[3]]); };
  const pt = (ax) => { const p = [0, 0, 0]; for (const [i, v] of ax) p[i] = v; return p; };
  const E = [0.5, 0];
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const u = (a + 1) % 3, v = (a + 2) % 3, n = pt([[a, s]]);
    quad(pt([[a, s * 0.5], [u, -h], [v, -h]]), pt([[a, s * 0.5], [u, h], [v, -h]]), pt([[a, s * 0.5], [u, h], [v, h]]), pt([[a, s * 0.5], [u, -h], [v, h]]), n, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  const R2 = Math.SQRT1_2;
  for (let a = 0; a < 3; a++) for (let c = a + 1; c < 3; c++) { const d = 3 - a - c;
    for (const sa of [-1, 1]) for (const sc of [-1, 1]) quad(pt([[a, sa * 0.5], [c, sc * h], [d, -h]]), pt([[a, sa * 0.5], [c, sc * h], [d, h]]), pt([[a, sa * h], [c, sc * 0.5], [d, h]]), pt([[a, sa * h], [c, sc * 0.5], [d, -h]]), pt([[a, sa * R2], [c, sc * R2]]), [E, E, E, E]); }
  const R3 = 1 / Math.sqrt(3);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) tri([sx * 0.5, sy * h, sz * h], [sx * h, sy * 0.5, sz * h], [sx * h, sy * h, sz * 0.5], [sx * R3, sy * R3, sz * R3], [E, E, E]);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2));
  g.computeBoundingSphere(); return g;
}
// «Дэр» бүтэц: төв нь цагаан, ирмэг рүүгээ зөөлөн бараан (тал бүрт зөөлөн товгор мэдрэмж)
function pillowCanvas() {
  const S = 64, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d"), im = x.createImageData(S, S), R = rnd(5);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = Math.abs((i + 0.5) / S * 2 - 1), v = Math.abs((j + 0.5) / S * 2 - 1), m = Math.max(u, v);
    const k = m < 0.55 ? 0 : Math.min(1, (m - 0.55) / 0.45), s = k * k * (3 - 2 * k), val = 255 - 24 * s - (1 - v) * 0 - R() * 3, o = (j * S + i) * 4;
    im.data[o] = im.data[o + 1] = im.data[o + 2] = Math.round(val); im.data[o + 3] = 255; }
  x.putImageData(im, 0, 0); return c;
}
/* ======================= ертөнц: тэнгэрт хөвөх шоон арал ======================= */
function world(X, K, mode) {
  const T = X.T, P0 = K.P, MP = P0 ? MAPS.P : MAPS.L, GW = MP.t[0].length, GH = MP.t.length, R = rnd(P0 ? 31 : 13);
  const W = { X, K, T, P0, GW, GH, mode, res: [] };
  const reg = (o) => { W.res.push(o); return o; };
  const scene = X.g.parent;
  const m4 = new T.Matrix4(), v3 = new T.Vector3(), q4 = new T.Quaternion(), s3 = new T.Vector3(), e3 = new T.Euler(), cc = new T.Color();
  // ---- тор (нүд бүр 1×1) ----
  const cells = []; W.cells = cells;
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const tc = MP.t[j][i], fc = MP.f[j][i];
    cells.push({ i, j, k: j * GW + i, e: tc === ".", w: tc === "w", sand: tc === "s", h: tc === "." ? -9 : tc === "w" ? 0 : tc === "s" ? 1 : +tc, f: fc === "." ? "" : fc, occ: null, x: i - (GW - 1) / 2, z: j - (GH - 1) / 2 }); }
  const at = W.at = (i, j) => (i < 0 || j < 0 || i >= GW || j >= GH ? null : cells[j * GW + i]);
  const nb4 = W.nb4 = (c) => [at(c.i + 1, c.j), at(c.i - 1, c.j), at(c.i, c.j + 1), at(c.i, c.j - 1)].filter((n) => n && !n.e);
  const feat = W.feat = (...ch) => cells.filter((c) => c.f && ch.includes(c.f));
  W.home = feat("o")[0];
  W.top = (c) => (c.w ? 0.78 : c.h);
  W.walk = (c) => !!c && !c.e && !c.w && !(c.f && BLK.includes(c.f)) && !c.occ;
  // reach(from) — Баатрын одоо хүрч болох нүднүүд (Set k); touch(c, set) — c-ийн хажууд очиж болох уу (ус бол аль ч усны нүдний хажууд)
  W.reach = (from) => { const seen = new Set([from.k]), q = [from];
    while (q.length) { const c = q.shift(); for (const n of nb4(c)) if (!seen.has(n.k) && W.walk(n) && Math.abs(n.h - c.h) <= 1) { seen.add(n.k); q.push(n); } }
    return seen; };
  W.touch = (c, set) => (c.w && W.pond ? W.pond.cells : [c]).some((q) => nb4(q).some((n) => set.has(n.k)));
  // BFS: from → goal(c) нүд хүртэлх алхмууд (from-ыг оруулахгүй); алхам бүрийн өндрийн зөрүү ≤ 1
  W.path = (from, goal) => {
    if (goal(from)) return [];
    const prev = new Map([[from.k, null]]), q = [from];
    while (q.length) { const c = q.shift();
      for (const n of nb4(c)) { if (prev.has(n.k) || !W.walk(n) || Math.abs(n.h - c.h) > 1) continue; prev.set(n.k, c);
        if (goal(n)) { const out = [n]; let p = c; while (p && p !== from) { out.unshift(p); p = prev.get(p.k); } return out; } q.push(n); } }
    return null;
  };
  W.adj = (a, b) => Math.abs(a.i - b.i) + Math.abs(a.j - b.j) === 1;
  // ---- арал ба бүх зүйлийг агуулах бүлэг (эргэнэ) ----
  const isl = new T.Group(); X.g.add(isl); W.isl = isl;
  const geo = W.geo = reg(chamferGeo(T, 0.085)), pil = reg(K.ctex(pillowCanvas())); pil.anisotropy = 4;
  geo.userData.shared = true; // олон объект хуваалцана: K.trash устгахгүй (W.dispose-д л устгана)
  const mat = W.mat = reg(new T.MeshStandardMaterial({ vertexColors: true, map: pil, roughness: 0.9, metalness: 0 }));
  const jit = (hex, a = 0.05) => cc.copy(X.col(hex)).multiplyScalar(1 - a + R() * a * 2);
  // ---- шороо, чулуу, өвс: давхарга бүр нэг шоо ----
  const COL = { grass: ["#8fd16a", "#86c963", "#98d875"], soil: "#dba66d", soil2: "#c9925c", stone: "#c7c1dc", stone2: "#aea8cb", snow: "#fbfdff", sand: "#f4d892", till: "#b9784a", bed: "#ecd396", wood: ["#e8ad6d", "#d6925a"] };
  const solid = (i, j) => { const c = at(i, j); return !!c && !c.e; };
  const B = [], occ = new Set(), key = (i, y, j) => i + "|" + y + "|" + j;
  for (const c of cells) { if (c.e) continue;
    let d = 9; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { let s = 1; while (solid(c.i + di * s, c.j + dj * s)) s++; d = Math.min(d, s); }
    const top = c.w ? 0 : c.h, dep = [1, 2, 3, 4, 4][clamp(d, 1, 5) - 1] + (d >= 3 && R() < 0.4 ? 1 : 0); c.dep = dep;
    for (let y = -dep; y < top; y++) {
      let col;
      if (y === top - 1) col = c.w ? COL.bed : c.sand ? COL.sand : c.f && "dex".includes(c.f) ? COL.till : c.f === "p" ? COL.wood[(c.i + c.j) % 2] : top >= 4 ? COL.snow : top === 3 ? COL.stone : COL.grass[(R() * 3) | 0];
      else col = y >= 2 ? COL.stone : y >= 0 ? COL.soil : y === -1 ? COL.soil2 : COL.stone2;
      B.push({ c, y, col }); occ.add(key(c.i, y, c.j)); }
  }
  const tv = B.filter((b) => ![[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].every(([a, y, z]) => occ.has(key(b.c.i + a, b.y + y, b.c.j + z))));
  const tIM = new T.InstancedMesh(geo, mat, tv.length); tIM.castShadow = tIM.receiveShadow = true; W.tIM = tIM;
  const tMeta = new Int32Array(tv.length), tBase = [];
  tv.forEach((b, n) => { m4.makeTranslation(b.c.x, b.y + 0.5, b.c.z); tIM.setMatrixAt(n, m4); tIM.setColorAt(n, jit(b.col, 0.035)); tMeta[n] = b.c.k; tBase.push([b.c.x, b.y + 0.5, b.c.z]); });
  tIM.userData.pick = () => {}; tIM.userData.ent = (h) => ({ kind: "cell", cell: cells[tMeta[h.instanceId]] }); isl.add(tIM);
  // ---- чимэглэл (мод, гэр, гал, шон, талбай, цэцэг…) — нэг InstancedMesh ----
  const D = [], dAdd = (c, dx, y, dz, sx, sy, sz, col, kind, ry = 0) => D.push({ x: (c ? c.x : 0) + dx, y, z: (c ? c.z : 0) + dz, sx, sy, sz, col, kind, c, ry });
  for (const c of feat("t")) { const t0 = c.h, pine = (c.i * 7 + c.j * 3) % 3 === 1;
    if (pine) { dAdd(c, 0, t0 + 0.32, 0, 0.24, 0.64, 0.24, "#a8683a", "tree"); [[0.92, 0.36, 0.8, "#4fae6a"], [0.68, 0.34, 1.15, "#5bbd74"], [0.44, 0.32, 1.48, "#6ccb82"], [0.2, 0.2, 1.74, "#8fdc95"]].forEach(([s, h, y, col]) => dAdd(c, 0, t0 + y, 0, s, h, s, col, "tree", 0.35)); }
    else { dAdd(c, 0, t0 + 0.4, 0, 0.26, 0.8, 0.26, "#a8683a", "tree"); dAdd(c, 0, t0 + 1.15, 0, 0.92, 0.78, 0.92, "#57b865", "tree"); dAdd(c, 0.05, t0 + 1.7, -0.04, 0.6, 0.4, 0.6, "#7fd47e", "tree");
      dAdd(c, 0.34, t0 + 0.9, 0.18, 0.4, 0.36, 0.4, "#4caa5a", "tree"); dAdd(c, -0.3, t0 + 1.0, 0.36, 0.08, 0.08, 0.06, "#ff5a63", "tree"); dAdd(c, 0.22, t0 + 1.32, 0.47, 0.08, 0.08, 0.06, "#ff5a63", "tree"); }
  }
  const gc = feat("y"); W.ger = null;
  if (gc.length) { const gx = gc.reduce((a, c) => a + c.x, 0) / gc.length, gz = gc.reduce((a, c) => a + c.z, 0) / gc.length, gy = gc[0].h;
    W.ger = { x: gx, z: gz, y: gy, cells: gc };
    const two = (w, h, d, y, col) => { dAdd(null, gx, gy + y, gz, w, h, d, col, "ger"); dAdd(null, gx, gy + y, gz, d, h, w, col, "ger"); };
    two(1.62, 0.84, 1.25, 0.42, "#fffaf2"); two(1.66, 0.13, 1.29, 0.66, "#ff6b6b"); two(1.65, 0.1, 1.28, 0.06, "#5aa9ff");
    two(1.88, 0.2, 1.42, 1.94 - 1, "#ffffff"); two(1.38, 0.18, 1.06, 2.12 - 1, "#fffdf8"); dAdd(null, gx, gy + 1.28, gz, 0.84, 0.16, 0.84, "#fffaf2", "ger"); dAdd(null, gx, gy + 1.4, gz, 0.34, 0.14, 0.34, "#ff8a3d", "ger");
    dAdd(null, gx, gy + 0.37, gz + 0.8, 0.6, 0.74, 0.06, "#c9672a", "ger"); }
  for (const c of feat("c")) { const t0 = c.h; for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; dAdd(c, Math.cos(a) * 0.32, t0 + 0.07, Math.sin(a) * 0.32, 0.18, 0.14, 0.18, k % 2 ? "#bdb7cf" : "#a9a3c2", "fire", a); }
    dAdd(c, 0, t0 + 0.08, 0, 0.62, 0.12, 0.13, "#8a5a35", "fire", 0.6); dAdd(c, 0, t0 + 0.14, 0, 0.62, 0.12, 0.13, "#9b6a42", "fire", -0.6); }
  for (const c of feat("b")) { const t0 = c.h; dAdd(c, 0, t0 + 0.5, 0, 0.13, 1.0, 0.13, "#a8683a", "bird"); dAdd(c, 0, t0 + 1.03, 0, 0.48, 0.07, 0.48, "#d6925a", "bird"); dAdd(c, 0, t0 + 0.12, 0, 0.3, 0.06, 0.3, "#c08048", "bird"); }
  for (const c of feat("L")) { const t0 = c.h; dAdd(c, 0, t0 + 0.035, 0, 0.9, 0.07, 0.9, "#f3ece0", "lot"); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => dAdd(c, a * 0.38, t0 + 0.06, b * 0.38, 0.13, 0.12, 0.13, "#e2d4bb", "lot")); }
  for (const c of cells) if (c.f && "dex".includes(c.f)) [-0.22, 0.2].forEach((z) => dAdd(c, 0, c.h + 0.025, z, 0.8, 0.05, 0.14, "#94592f", "soil"));
  for (const c of feat("o")) { dAdd(c, 0, c.h + 0.02, 0, 0.82, 0.04, 0.82, "#ff8fa3", "home"); dAdd(c, 0, c.h + 0.03, 0, 0.56, 0.04, 0.56, "#ffd6e0", "home"); }
  for (const c of feat("g")) dAdd(c, -0.1, c.h + 0.45, 0, 0.12, 0.9, 0.12, "#a8683a", "sign");
  for (const c of cells) { if (c.e || c.w) continue;
    if (c.h >= 2 && R() < 0.6) dAdd(c, (R() - 0.5) * 0.5, c.h + 0.07, (R() - 0.5) * 0.5, 0.2, 0.14, 0.18, "#b9b3cd", "cell", R());
    if (c.h !== 1 || c.sand || c.f) continue;
    for (let k = 0; k < 2; k++) if (R() < 0.45) { const fx = (R() < 0.5 ? -1 : 1) * (0.3 + R() * 0.12), fz = (R() - 0.5) * 0.8, pc = PAL.flower[(R() * PAL.flower.length) | 0];
      dAdd(c, fx, 1.1, fz, 0.045, 0.2, 0.045, "#4f9a3a", "cell"); dAdd(c, fx, 1.24, fz, 0.15, 0.1, 0.15, pc, "cell", R()); dAdd(c, fx, 1.3, fz, 0.06, 0.04, 0.06, "#ffd84d", "cell"); }
    if (R() < 0.5) { const fx = (R() - 0.5) * 0.7, fz = (R() < 0.5 ? -1 : 1) * (0.28 + R() * 0.12); dAdd(c, fx, 1.06, fz, 0.08, 0.12, 0.08, "#6cbf4f", "cell"); dAdd(c, fx + 0.07, 1.05, fz + 0.03, 0.07, 0.1, 0.07, "#7fcf5c", "cell"); }
  }
  for (const c of cells) if (!c.e && c.dep <= 2 && R() < 0.5) { const s = 0.3 + R() * 0.3; dAdd(c, (R() - 0.5) * 0.4, -c.dep - s / 2, (R() - 0.5) * 0.4, s, s, s, R() < 0.5 ? COL.stone2 : COL.soil2, "cell"); }
  for (const c of cells) if (c.w && R() < 0.5) dAdd(c, (R() - 0.5) * 0.5, 0.8, (R() - 0.5) * 0.5, 0.26, 0.03, 0.26, "#6cc36a", "cell", R());
  const dIM = new T.InstancedMesh(geo, mat, D.length); dIM.castShadow = dIM.receiveShadow = true; W.dIM = dIM;
  D.forEach((d, n) => { m4.compose(v3.set(d.x, d.y, d.z), q4.setFromEuler(e3.set(0, d.ry, 0)), s3.set(d.sx, d.sy, d.sz)); dIM.setMatrixAt(n, m4); dIM.setColorAt(n, jit(d.col, 0.03)); });
  dIM.userData.pick = () => {}; dIM.userData.ent = (h) => { const d = D[h.instanceId]; if (!d) return null; const c = d.c || (W.ger && W.ger.cells[0]);
    return d.kind === "cell" || d.kind === "lot" || d.kind === "soil" || d.kind === "home" || d.kind === "pad" ? { kind: "cell", cell: c } : { kind: d.kind, cell: c }; };
  isl.add(dIM);
  // ---- нуур: тунгалаг ус (долгионтой) ----
  const wc = cells.filter((c) => c.w); W.pond = null;
  if (wc.length) { const x0 = Math.min(...wc.map((c) => c.x)), x1 = Math.max(...wc.map((c) => c.x)), z0 = Math.min(...wc.map((c) => c.z)), z1 = Math.max(...wc.map((c) => c.z));
    const wt = reg(K.waterTex(1.3, 1.3)), wg = reg(new T.BoxGeometry(x1 - x0 + 0.98, 0.76, z1 - z0 + 0.98).translate(0, 0.38, 0));
    const wm = reg(new T.MeshStandardMaterial({ color: X.col("#ffffff"), map: wt, transparent: true, opacity: 0.84, roughness: 0.15, metalness: 0.05 }));
    const water = new T.Mesh(wg, wm); water.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); water.renderOrder = 3; isl.add(water);
    water.userData.pick = () => {}; water.userData.ent = { kind: "pond", cell: wc[0] };
    W.pond = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0 + 1, d: z1 - z0 + 1, cells: wc, mesh: water };
    K.live(water, (dt, t) => { wt.offset.set(Math.sin(t * 0.4) * 0.05, t * 0.05); });
  }
  // ---- тэнгэр: градиент бөмбөрцөг, шоон үүл, алсын жижиг арлууд, од, нар/сар ----
  const skc = document.createElement("canvas"); skc.width = 4; skc.height = 256; const skx = skc.getContext("2d"), skt = reg(K.ctex(skc));
  const sky = new T.Mesh(reg(new T.SphereGeometry(160, 32, 16)), reg(new T.MeshBasicMaterial({ map: skt, side: T.BackSide, fog: false, depthWrite: false, toneMapped: false })));
  sky.renderOrder = -10; sky.raycast = () => {}; sky.userData.ns = 1; X.g.add(sky);
  const drawSky = (s) => { const g2 = skx.createLinearGradient(0, 0, 0, 256); g2.addColorStop(0, s[0]); g2.addColorStop(0.3, s[1]); g2.addColorStop(0.5, s[2]); g2.addColorStop(0.72, s[2]); g2.addColorStop(1, s[1]); skx.fillStyle = g2; skx.fillRect(0, 0, 4, 256); skt.needsUpdate = true; };
  const cloudM = reg(new T.MeshStandardMaterial({ vertexColors: true, color: X.col("#ffffff"), emissive: X.col("#ffffff"), emissiveIntensity: 0.32, roughness: 1 }));
  const CL = [];
  // үүл: ихэнх нь арлаас доор, ард талд (дээрээс харахад «үүлэн дээр хөвж буй арал»), цөөн хэд нь алсад өндөрт
  for (let k = 0; k < 13; k++) { const x = -66 + k * 11 + R() * 7, z = -12 - ((k * 7) % 13) / 12 * 32, y = -17 - R() * 8;
    const n = 3 + ((R() * 3) | 0), s = 0.8 + R() * 0.7, bx = [];
    for (let q = 0; q < n; q++) bx.push([(q - n / 2) * 1.5 * s + R() * s, R() * 0.8 * s, (R() - 0.5) * 1.6 * s, (1.6 + R() * 1.4) * s, (0.9 + R() * 0.8) * s, (1.4 + R() * 1.2) * s]);
    CL.push({ x, y, z, v: 0.25 + R() * 0.5, bx }); }
  const cIM = new T.InstancedMesh(geo, cloudM, CL.reduce((a, c) => a + c.bx.length, 0)); cIM.raycast = () => {}; cIM.userData.ns = 1; cIM.instanceMatrix.setUsage(T.DynamicDrawUsage); X.g.add(cIM);
  const islets = [[-26, -14, -18, 3], [12, -13, -15, 2], [6, -19, -30, 2], [-26, -22, -10, 2]], IB = [];
  islets.forEach(([x, y, z, n], q) => { for (let a = 0; a < n; a++) for (let b = 0; b < 2; b++) { IB.push([x + a, y, z + b, COL.grass[(a + b) % 3], q]); IB.push([x + a, y - 1, z + b, COL.soil, q]); }
    IB.push([x + (n - 1) / 2, y - 2, z + 0.5, COL.stone2, q]); if (n > 2) { IB.push([x + 1, y + 1, z, "#57b865", q]); } });
  const iIM = new T.InstancedMesh(geo, mat, IB.length); iIM.raycast = () => {}; iIM.instanceMatrix.setUsage(T.DynamicDrawUsage); IB.forEach((b, n) => iIM.setColorAt(n, jit(b[3]))); X.g.add(iIM);
  const SN = 150, stG = reg(new T.BufferGeometry()), stP = new Float32Array(SN * 3);
  for (let k = 0; k < SN; k++) { const a = R() * TAU, el = 0.12 + R() * 1.3; stP[k * 3] = Math.cos(el) * Math.sin(a) * 150; stP[k * 3 + 1] = Math.sin(el) * 150 - 10; stP[k * 3 + 2] = -Math.cos(el) * Math.cos(a) * 150; }
  stG.setAttribute("position", new T.BufferAttribute(stP, 3));
  const stars = new T.Points(stG, reg(new T.PointsMaterial({ color: X.col("#fff6d0"), size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false, toneMapped: false })));
  stars.raycast = () => {}; stars.visible = false; X.g.add(stars);
  const glowC = document.createElement("canvas"); glowC.width = glowC.height = 128; { const gx = glowC.getContext("2d"), gr = gx.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(255,240,190,.95)"); gr.addColorStop(0.35, "rgba(255,226,150,.35)"); gr.addColorStop(1, "rgba(255,220,140,0)"); gx.fillStyle = gr; gx.fillRect(0, 0, 128, 128); }
  const glowT = reg(K.ctex(glowC));
  const orb = (hex, s, gs) => { const o = new T.Group(), m = new T.Mesh(geo, reg(new T.MeshBasicMaterial({ color: X.col(hex), fog: false, toneMapped: false }))); m.scale.setScalar(s); m.rotation.set(0.5, 0.6, 0.2); o.add(m);
    const sp = new T.Sprite(reg(new T.SpriteMaterial({ map: glowT, color: X.col(hex), transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: T.AdditiveBlending, opacity: 0.8 }))); sp.scale.set(gs, gs, 1); o.add(sp);
    o.traverse((q) => { q.raycast = () => {}; q.userData.ns = 1; }); o.renderOrder = -9; X.g.add(o); return { o, m }; };
  const skySun = orb("#ffe27a", 8, 46), skyMoon = orb("#f1efff", 5.5, 30); skyMoon.o.position.set(34, 52, -120);
  // ---- уур амьсгал: тэнгэр, манан, гэрэл (lab.js-ийн гэрлийг түр өөрчилж, dispose-д сэргээнэ) ----
  const lights = { hemi: null, sun: null, fill: null };
  if (scene) for (const o of scene.children) { if (o.isHemisphereLight) lights.hemi = o; else if (o.isDirectionalLight) { if (o.castShadow && !lights.sun) lights.sun = o; else if (!lights.fill) lights.fill = o; } }
  const saved = scene ? { bg: scene.background, fog: scene.fog ? [scene.fog.color.clone(), scene.fog.near, scene.fog.far] : null,
    hemi: lights.hemi && [lights.hemi.color.clone(), lights.hemi.groundColor.clone(), lights.hemi.intensity], sun: lights.sun && [lights.sun.color.clone(), lights.sun.intensity], fill: lights.fill && lights.fill.intensity } : null;
  const bgC = new T.Color(), cA = new T.Color(), cB = new T.Color();
  const hx = (a, b, k) => "#" + cA.set(a).lerp(cB.set(b), k).getHexString();
  const mix = (a, b, k) => ({ sky: [0, 1, 2].map((i) => hx(a.sky[i], b.sky[i], k)), sun: [hx(a.sun[0], b.sun[0], k), lerp(a.sun[1], b.sun[1], k)], hemi: [hx(a.hemi[0], b.hemi[0], k), hx(a.hemi[1], b.hemi[1], k), lerp(a.hemi[2], b.hemi[2], k)],
    fill: lerp(a.fill, b.fill, k), cloud: hx(a.cloud, b.cloud, k), star: lerp(a.star, b.star, k), sunY: lerp(a.sunY, b.sunY, k), sunC: hx(a.sunC, b.sunC, k) });
  let curM = MOODS.morning, mTw = null; W.moodName = "morning";
  const applyM = (m) => {
    drawSky(m.sky); bgC.set(m.sky[2]).convertSRGBToLinear();
    if (scene) { scene.background = bgC; if (scene.fog) { scene.fog.color.copy(bgC); scene.fog.near = 46; scene.fog.far = 175; } }
    if (lights.hemi) { lights.hemi.color.set(m.hemi[0]).convertSRGBToLinear(); lights.hemi.groundColor.set(m.hemi[1]).convertSRGBToLinear(); lights.hemi.intensity = m.hemi[2]; }
    if (lights.sun) { lights.sun.color.set(m.sun[0]).convertSRGBToLinear(); lights.sun.intensity = m.sun[1]; }
    if (lights.fill) lights.fill.intensity = m.fill;
    cloudM.color.set(m.cloud).convertSRGBToLinear(); cloudM.emissive.copy(cloudM.color);
    stars.material.opacity = m.star; stars.visible = m.star > 0.02;
    skySun.o.visible = m.sunY > -0.05; skySun.o.position.copy(v3.set(-0.62, Math.max(-0.05, m.sunY), -1).normalize().multiplyScalar(128));
    skySun.m.material.color.set(m.sunC).convertSRGBToLinear(); skySun.o.children[1].material.color.copy(skySun.m.material.color);
    skyMoon.o.visible = m.star > 0.5; curM = m;
  };
  W.mood = (name, dur = 0, done) => { const to = MOODS[name] || MOODS.morning; W.moodName = name;
    if (mTw) { const i = X._anims.indexOf(mTw); if (i >= 0) X._anims.splice(i, 1); mTw = null; }
    if (!dur) { applyM(to); done?.(); return; } const from = curM; mTw = K.tween(dur, (k) => applyM(mix(from, to, ease(k))), () => { mTw = null; done?.(); }); };
  W.restoreScene = () => { if (!scene || !saved) return; scene.background = saved.bg; if (scene.fog && saved.fog) { scene.fog.color.copy(saved.fog[0]); scene.fog.near = saved.fog[1]; scene.fog.far = saved.fog[2]; }
    if (lights.hemi && saved.hemi) { lights.hemi.color.copy(saved.hemi[0]); lights.hemi.groundColor.copy(saved.hemi[1]); lights.hemi.intensity = saved.hemi[2]; }
    if (lights.sun && saved.sun) { lights.sun.color.copy(saved.sun[0]); lights.sun.intensity = saved.sun[1]; } if (lights.fill && saved.fill != null) lights.fill.intensity = saved.fill; };
  W.mood("morning");
  // ---- бөөм: тоос (арал дотор), хэлтэрхий (дэлхийн координат, HUD руу нисэнэ) ----
  const dustM = reg(new T.MeshStandardMaterial({ color: X.col("#fff6e6"), roughness: 1, transparent: true, opacity: 0.92 }));
  const DN = 60, dsIM = new T.InstancedMesh(geo, dustM, DN), DS = Array.from({ length: DN }, () => ({ a: false }));
  dsIM.instanceMatrix.setUsage(T.DynamicDrawUsage); dsIM.raycast = () => {}; dsIM.userData.ns = 1; dsIM.frustumCulled = false; m4.makeScale(0, 0, 0); for (let i = 0; i < DN; i++) dsIM.setMatrixAt(i, m4); isl.add(dsIM);
  let dsOn = false, dsI = 0;
  W.dust = (x, y, z, n = 9, spread = 0.45) => { for (let k = 0; k < n; k++) { const p = DS[dsI = (dsI + 1) % DN], a = (k / n) * TAU + R() * 0.5, sp = 0.9 + R() * 0.9;
    Object.assign(p, { a: true, x: x + Math.cos(a) * spread * 0.5, y: y + 0.05, z: z + Math.sin(a) * spread * 0.5, vx: Math.cos(a) * sp, vy: 0.5 + R() * 0.8, vz: Math.sin(a) * sp, life: 0, max: 0.45 + R() * 0.3, s: 0.09 + R() * 0.08 }); } dsOn = true; };
  const dbM = reg(new T.MeshStandardMaterial({ vertexColors: true, map: pil, roughness: 0.8 }));
  const BN = 90, dbIM = new T.InstancedMesh(geo, dbM, BN), DB = Array.from({ length: BN }, () => ({ a: false }));
  dbIM.instanceMatrix.setUsage(T.DynamicDrawUsage); dbIM.raycast = () => {}; dbIM.userData.ns = 1; dbIM.frustumCulled = false; dbIM.renderOrder = 4;
  for (let i = 0; i < BN; i++) { dbIM.setMatrixAt(i, m4); dbIM.setColorAt(i, cc.setRGB(1, 1, 1)); } X.g.add(dbIM);
  let dbOn = false, dbI = 0; const tgtV = new T.Vector3();
  // burst(дэлхийн цэг, өнгөнүүд, n, to(): Vector3 | null, onArrive) — хэлтэрхий үсэрч, дараа нь to() цэг рүү нисч жижгэрнэ
  W.burst = (p, cols, n = 18, to = null, onArrive = null) => { let first = true;
    for (let k = 0; k < n; k++) { const i = dbI = (dbI + 1) % BN, d = DB[i], a = R() * TAU, sp = 1.6 + R() * 2.6;
      Object.assign(d, { a: true, x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * sp, vy: 2.2 + R() * 3, vz: Math.sin(a) * sp * 0.7 + 0.6, rx: R() * 6, ry: R() * 6, w: 5 + R() * 8, life: 0, t1: 0.42 + R() * 0.2, max: to ? 1.25 + k * 0.012 : 0.9 + R() * 0.4, s: 0.13 + R() * 0.1, to, fx: 0, fy: 0, fz: 0, cb: first ? onArrive : null });
      first = false; dbIM.setColorAt(i, cc.copy(X.col(cols[k % cols.length]))); }
    if (dbIM.instanceColor) dbIM.instanceColor.needsUpdate = true; dbOn = true; };
  // ---- эхлэл: шоонууд төвөөс гадагш «цэцэглэн» гарч ирнэ ----
  let intro = 0; const INTRO = 1.35;
  const placeT = (s) => { tv.forEach((b, n) => { const bp = tBase[n], dl = Math.hypot(bp[0], bp[2]) * 0.07 + (bp[1] + 5) * 0.012, k = clamp((s - dl) / 0.42, 0, 1), sc = k <= 0 ? 0.0001 : back(k);
      m4.compose(v3.set(bp[0], bp[1] - (1 - k) * 0.6, bp[2]), q4.identity(), s3.setScalar(Math.max(0.0001, sc))); tIM.setMatrixAt(n, m4); }); tIM.instanceMatrix.needsUpdate = true;
    D.forEach((d, n) => { const dl = Math.hypot(d.x, d.z) * 0.07 + 0.35, k = clamp((s - dl) / 0.4, 0, 1), sc = k <= 0 ? 0.0001 : back(k);
      m4.compose(v3.set(d.x, d.y, d.z), q4.setFromEuler(e3.set(0, d.ry, 0)), s3.set(d.sx * sc + 1e-4, d.sy * sc + 1e-4, d.sz * sc + 1e-4)); dIM.setMatrixAt(n, m4); }); dIM.instanceMatrix.needsUpdate = true; };
  W.intro = () => { intro = 0.0001; placeT(0); };
  W.introDone = () => intro === 0;
  // ---- кадр бүр ----
  const pv = new T.Vector3();
  X.anim((dt, t) => {
    if (intro > 0) { intro += dt; if (intro >= INTRO) { intro = 0; placeT(99); } else placeT(intro); }
    isl.position.y = Math.sin(t * 0.55) * 0.05;
    let n = 0; for (const c of CL) { c.x += c.v * dt; if (c.x > 75) c.x = -75; for (const b of c.bx) { m4.compose(v3.set(c.x + b[0], c.y + b[1] + Math.sin(t * 0.3 + c.z) * 0.3, c.z + b[2]), q4.identity(), s3.set(b[3], b[4], b[5])); cIM.setMatrixAt(n++, m4); } }
    cIM.instanceMatrix.needsUpdate = true;
    IB.forEach((b, i) => { m4.makeTranslation(b[0], b[1] + Math.sin(t * 0.5 + b[4] * 1.7) * 0.5, b[2]); iIM.setMatrixAt(i, m4); }); iIM.instanceMatrix.needsUpdate = true;
    skySun.m.rotation.y += dt * 0.15; skyMoon.m.rotation.y += dt * 0.1;
    if (dsOn) { let any = false; DS.forEach((p, i) => { if (!p.a) return; p.life += dt; if (p.life > p.max) { p.a = false; m4.makeScale(0, 0, 0); dsIM.setMatrixAt(i, m4); return; } any = true;
        p.vx *= 0.9; p.vz *= 0.9; p.vy -= 1.2 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const s = p.s * (1 - p.life / p.max) * 1.6;
        m4.compose(v3.set(p.x, p.y, p.z), q4.identity(), s3.setScalar(Math.max(0.0001, s))); dsIM.setMatrixAt(i, m4); });
      dsIM.instanceMatrix.needsUpdate = true; dsOn = any; }
    if (dbOn) { let any = false; DB.forEach((d, i) => { if (!d.a) return; d.life += dt; any = true; let s = d.s;
        if (d.life < d.t1 || !d.to) { d.vy -= 9 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.fx = d.x; d.fy = d.y; d.fz = d.z; if (!d.to) s *= Math.min(1, (d.max - d.life) * 3); }
        else { const k = clamp((d.life - d.t1) / (d.max - d.t1), 0, 1), e = k * k; const tp = d.to(tgtV); if (tp) { d.x = lerp(d.fx, tp.x, e); d.y = lerp(d.fy, tp.y, e) + Math.sin(Math.PI * k) * 0.6; d.z = lerp(d.fz, tp.z, e); } s *= 1 - k * 0.7; }
        if (d.life >= d.max) { d.a = false; m4.makeScale(0, 0, 0); dbIM.setMatrixAt(i, m4); if (d.cb) { const cb = d.cb; d.cb = null; try { cb(); } catch (e) { console.error(e); } } return; }
        d.rx += d.w * dt; m4.compose(pv.set(d.x, d.y, d.z), q4.setFromEuler(e3.set(d.rx, d.ry + d.rx * 0.5, 0)), s3.setScalar(Math.max(0.0001, s))); dbIM.setMatrixAt(i, m4); });
      dbIM.instanceMatrix.needsUpdate = true; dbOn = any; }
  });
  W.fixShadows = () => X.g.traverse((m) => { if (m.userData.ns && (m.isMesh || m.isSprite)) { m.castShadow = false; m.receiveShadow = false; } });
  // лабораторийн ертөнцийн шоон чимэглэл (lab-sim-abc.js WORLDS): камер дээрээс эгц хардаг тул жижигрүүлж арлын ойр байрлуулна
  if (X.lab?.w && K.decor && K.wg) { const n0 = K.wg.children.length; K.decor(X.lab.w, 9); const dg = new T.Group(); dg.scale.setScalar(0.42); dg.position.y = -0.6; K.wg.children.slice(n0).forEach((c) => dg.add(c)); K.wg.add(dg); }
  W.dispose = () => { W.restoreScene(); for (const r of W.res) { try { r.dispose?.(); } catch {} } W.res.length = 0; };
  return W;
}
/* ======================= Баатар — шоон биетэй монгол хүү (хөх дээл, шар бүс, улаан зангиатай малгай, гутал; тор дээгүүр дэвхцэж алхана) ======================= */
function hero(W) {
  const { T, K } = W, g = new T.Group(), body = new T.Group(), rig = new T.Group(); g.add(body); body.add(rig); rig.scale.setScalar(1.0);
  const part = (par, w, h, d, hex, x, y, z) => { const m = new T.Mesh(K.toyGeo(w, h, d, Math.min(w, h, d) * 0.35), K.m(hex, { r: 0.7, vc: true })); m.position.set(x, y, z); m.castShadow = true; par.add(m); return m; };
  const grp = (par, x, y, z) => { const o = new T.Group(); o.position.set(x, y, z); par.add(o); return o; };
  const SKIN = "#f5bf9b", HAIR = PAL.hair || "#2a1d26";
  // Сахиус дүрийн харьцаа: том толгой, бөөрөнхий бие (дээл), богино зузаан гар хөл, том алга, том гутал; толгой+малгай ≈ 50%, өндөр ≈ 1.4
  // хөл: монгол гутал (дээшээ эргэсэн хошуу, бараан ул, алтан тууз)
  const legs = [-1, 1].map((s) => { const p = grp(rig, s * 0.1, 0.2, 0);
    part(p, 0.12, 0.1, 0.12, PAL.pants, 0, -0.02, 0); part(p, 0.14, 0.17, 0.15, PAL.boot, 0, -0.18, 0); part(p, 0.146, 0.026, 0.156, PAL.trim, 0, -0.045, 0);
    part(p, 0.15, 0.045, 0.21, "#3a2420", 0, -0.2, 0.025); const toe = grp(p, 0, -0.165, 0.1); toe.rotation.x = -0.8; part(toe, 0.11, 0.08, 0.1, PAL.boot, 0, 0, 0.012); return p; });
  // дээл: хормой (хар хөх тууз, алтан зураас), цээж, бүс, энгэр, товч, зах
  part(rig, 0.46, 0.26, 0.4, PAL.deel, 0, 0.14, 0); part(rig, 0.47, 0.06, 0.41, PAL.deelD, 0, 0.13, 0); part(rig, 0.474, 0.014, 0.414, PAL.trim, 0, 0.182, 0);
  part(rig, 0.42, 0.3, 0.34, PAL.deel, 0, 0.38, 0); part(rig, 0.44, 0.085, 0.36, PAL.sash, 0, 0.37, 0);
  part(rig, 0.065, 0.065, 0.04, PAL.sash, 0.15, 0.38, 0.19); part(rig, 0.05, 0.14, 0.02, PAL.sash, 0.165, 0.25, 0.212);
  { const lp = grp(rig, -0.09, 0.56, 0.176); lp.rotation.z = -0.71; part(lp, 0.042, 0.28, 0.012, PAL.trim, 0, -0.14, 0); }
  part(rig, 0.038, 0.24, 0.012, PAL.trim, -0.17, 0.15, 0.206);
  [[0, 0.655], [-0.09, 0.56], [-0.17, 0.47]].forEach(([x, y]) => part(rig, 0.036, 0.036, 0.014, PAL.trim, x, y, 0.178));
  part(rig, 0.22, 0.05, 0.2, PAL.trim, 0, 0.655, 0);
  // гар: богино зузаан ханцуй (бугуйдаа хар хөх тууз), том алга
  const arms = [-1, 1].map((s) => { const a = grp(rig, s * 0.265, 0.645, 0); a.userData.s = s;
    part(a, 0.13, 0.22, 0.15, PAL.deel, 0, -0.2, 0); part(a, 0.15, 0.06, 0.165, PAL.deelD, 0, -0.245, 0); part(a, 0.12, 0.11, 0.12, SKIN, 0, -0.345, 0); return a; });
  // толгой: нүүр, том нүд (цагаан, хүрэн солонгон бүрхүүл, хүүхэн хараа, хоёр гялбаа), зузаан хөмсөг, хамар, инээсэн ам, хацар, чих, үс
  const hp = grp(rig, 0, 0.68, 0), mB = K.geo("hmB", () => new T.BoxGeometry(1, 1, 1)); part(hp, 0.4, 0.36, 0.36, SKIN, 0, 0, 0);
  const eyes = [-1, 1].map((s) => { const eg = grp(hp, s * 0.092, 0.15, 0.178);
    part(eg, 0.104, 0.124, 0.02, "#ffffff", 0, -0.062, 0); part(eg, 0.078, 0.096, 0.014, "#8a4a22", 0, -0.05, 0.009); part(eg, 0.042, 0.052, 0.01, "#1a0f12", 0, -0.03, 0.016);
    part(eg, 0.028, 0.028, 0.008, "#ffffff", 0.014, 0.002, 0.022); const sp = new T.Mesh(mB, K.m("#ffffff", { r: 0.5 })); sp.scale.set(0.014, 0.014, 0.008); sp.position.set(-0.016, -0.034, 0.026); eg.add(sp); return eg; });
  const brows = [-1, 1].map((s) => part(hp, 0.09, 0.026, 0.014, HAIR, s * 0.092, 0.232, 0.18));
  part(hp, 0.046, 0.034, 0.024, "#efae88", 0, 0.09, 0.182);
  // ам: «◡» инээсэн ам — дээд мөр өргөн (шүдтэй), доод мөр нарийн (хэлтэй), хоёр үзүүр нь дээшээ (алдахад урвуу эргэж «◠» болно)
  const mouth = grp(hp, 0, 0.056, 0.181), mM = K.m("#962c3e", { r: 0.6 });
  const mPart = (w, h, x, y, z, mt) => { const m = new T.Mesh(mB, mt); m.scale.set(w, h, 0.012); m.position.set(x, y, z); mouth.add(m); return m; };
  mPart(0.1, 0.022, 0, 0.003, 0, mM); mPart(0.066, 0.02, 0, -0.014, 0, mM); mPart(0.018, 0.022, -0.055, 0.014, 0, mM); mPart(0.018, 0.022, 0.055, 0.014, 0, mM);
  const teeth = mPart(0.082, 0.011, 0, 0.0075, 0.003, K.m("#ffffff", { r: 0.5 })); mPart(0.044, 0.012, 0, -0.014, 0.003, K.m("#e0607a", { r: 0.6 }));
  [-1, 1].forEach((s) => { part(hp, 0.064, 0.036, 0.01, "#ff9f9f", s * 0.145, 0.062, 0.18); part(hp, 0.036, 0.075, 0.055, SKIN, s * 0.21, 0.1, 0); });
  part(hp, 0.42, 0.09, 0.38, HAIR, 0, 0.3, -0.005); part(hp, 0.42, 0.24, 0.09, HAIR, 0, 0.11, -0.155); [-1, 1].forEach((s) => part(hp, 0.038, 0.13, 0.24, HAIR, s * 0.201, 0.2, -0.05));
  [[-0.12, 0.285, 0.12], [0, 0.275, 0.14], [0.12, 0.285, 0.12]].forEach(([x, y, w]) => part(hp, w, 0.07, 0.04, HAIR, x, y, 0.175));
  // малгай: өргөн хар хормой (алтан зураас), шовгор шар орой (тоглоомон шооны дээд талыг нарийсгасан), улаан залаа, ард нь хоёр тууз
  const taper = (w, h, d, k) => K.geo(`htaper|${w}|${h}|${d}|${k}`, () => { const geo = K.toyGeo(w, h, d, Math.min(w, h, d) * 0.35).clone(), p = geo.attributes.position, n = geo.attributes.normal, c = geo.attributes.color, sl = (1 - k) * (w + d) / 4 / h;
    for (let i = 0; i < p.count; i++) { const f = 1 - (1 - k) * p.getY(i) / h; p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f);
      const nx = n.getX(i), nz = n.getZ(i), ny = n.getY(i) + Math.hypot(nx, nz) * sl, l = Math.hypot(nx, ny, nz) || 1, v = 1 + Math.max(0, ny / l) * 0.26 - Math.max(0, -ny / l) * 0.16 + (p.getY(i) / h - 0.5) * 0.08;
      n.setXYZ(i, nx / l, ny / l, nz / l); c.setXYZ(i, v, v, v); }
    return geo; });
  const hat = grp(hp, 0, 0.35, -0.01); hat.rotation.x = -0.1;
  part(hat, 0.5, 0.085, 0.46, PAL.hatB, 0, 0, 0); part(hat, 0.506, 0.016, 0.466, PAL.trim, 0, 0.074, 0);
  { const cr = new T.Mesh(taper(0.33, 0.2, 0.3, 0.48), K.m(PAL.hatC, { r: 0.7, vc: true })); cr.position.set(0, 0.065, 0); cr.castShadow = true; hat.add(cr); }
  part(hat, 0.1, 0.075, 0.1, PAL.knot, 0, 0.25, 0); part(hat, 0.06, 0.06, 0.06, PAL.knot, 0, 0.31, 0);
  const ribs = [-1, 1].map((s) => { const r = grp(hat, s * 0.06, 0.02, -0.23); part(r, 0.05, 0.19, 0.016, PAL.knot, 0, -0.19, 0); return r; });
  const blob = K.blob(0.5, 0.3); g.add(blob);
  const st = { yaw: 0, yawT: 0, hopY: 0, sq: 1, blink: 0, nb: 1.5, happy: 0, nod: 0, shake: 0, ear: 0, spin: 0, lean: 0, lunge: 0, ph: 0, hold: 0, push: 0, cheer: 0, wow: 0, oops: 0 };
  const H = { g, st, rig, head: hp, cell: W.home, carry: [] };
  const wrap = (a) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  const hA = new T.Vector3(), hB = new T.Vector3();
  let hop = null, route = [], onArrive = null, slow = false, pend = null;
  const cpos = (c, out) => out.set(c.x, W.top(c), c.z);
  const startHop = (c, hh, dur) => { cpos(H.cell, hA); hA.copy(g.position); cpos(c, hB); const dx = hB.x - hA.x, dz = hB.z - hA.z;
    if (dx * dx + dz * dz > 1e-4) st.yawT = Math.atan2(dx, dz); hop = { c, t: 0, dur: dur || (slow ? 0.44 : 0.23) + (hB.y > hA.y + 0.1 ? 0.06 : 0), h: hh || 0.2 + Math.max(0, hB.y - hA.y) * 0.8 }; };
  const next = () => {
    if (pend) { const p = pend; pend = null; const r = W.path(H.cell, p.goal); slow = !!p.slow;
      if (!r) { route = []; onArrive = null; try { p.fall?.(); } catch (e) { console.error(e); } return; } route = r; onArrive = p.done; }
    if (route.length) { startHop(route.shift()); return; }
    const f = onArrive; onArrive = null; st.hold = 0.2; if (f) try { f(); } catch (e) { console.error(e); }
  };
  // «хүрэхгүй нь»: тийш харж толгойгоо сэгсэрнэ (үсэрч очихгүй)
  H.cant = (c) => { if (c) H.face(c); H.oops(); tone([[260, 0.07, "triangle", 0.05], [200, 0.1, "triangle", 0.04]]); };
  // go(goal(c) → bool, done, {slow, fall}) — замыг тооцож алхана (алхаж байхад дахин дуудвал дараагийн нүдэнд замаа солино)
  H.go = (goal, done, o = {}) => { pend = { goal, done, slow: o.slow, fall: o.fall }; if (!hop) next(); };
  // goCell / goNear: зам байхгүй бол «хүрэхгүй нь». force — даалгаврын үйлдэл: толгой сэгсэрсний дараа ч үргэлжилнэ (тоглоом гацахгүй)
  H.goCell = (c, done, o = {}) => H.go((n) => n === c, done, Object.assign({}, o, { fall: () => { H.cant(c); if (o.force) done?.(); } }));
  // goNear(нүд, done) — нүдний хөрш рүү очиж түүн рүү харна; ус бол нуурын аль ч нүдний хамгийн ойр хөрш
  H.goNear = (c, done, o = {}) => {
    const ws = c.w && W.pond ? W.pond.cells : [c], touch = (n) => ws.some((q) => W.adj(n, q));
    const fin = () => { H.face(ws.slice().sort((a, b) => Math.hypot(a.x - H.cell.x, a.z - H.cell.z) - Math.hypot(b.x - H.cell.x, b.z - H.cell.z))[0]); done?.(); };
    if (!hop && touch(H.cell)) { pend = null; route = []; fin(); return; }
    H.go(touch, fin, Object.assign({}, o, { fall: () => { H.cant(c); if (o.force) fin(); } })); };
  H.busy = () => !!hop || !!pend || route.length > 0;
  H.stop = () => { pend = null; route = []; onArrive = null; };
  // үүрсэн бүх зүйлийг (шоо, үе) хаяна — даалгавар солигдох, дахин эхлэх, хамтрагчийн төлөв ачаалах үед
  H.dropCargo = () => { for (const o of [...rig.children]) if (o.userData.cargo) K.trash(o); H.carry.length = 0; };
  H.face = (c) => { const dx = c.x - H.cell.x, dz = c.z - H.cell.z; if (dx * dx + dz * dz > 1e-4) st.yawT = Math.atan2(dx, dz); st.hold = 1.6; };
  H.place = (c) => { hop = null; pend = null; route = []; onArrive = null; H.cell = c; cpos(c, g.position); st.yaw = st.yawT = W.faceYaw(); st.hold = 0; };
  // китийн баатрын гэрээ: set, goTo, happy, dance, oops, nod, wow, look
  H.set = (p) => H.place(p && p.cell ? p.cell : W.home);
  H.goTo = (p, done) => K.tween(0.05, () => {}, done); // Баатар өөрийн байрандаа баярлана (замын чулуугүй ертөнц)
  H.look = () => {};
  const pt = (d, fn) => K.pt(d, fn);
  H.bounce = async (h = 0.4) => { await pt(0.08, (k) => { st.sq = lerp(1, 0.82, k); }); await pt(0.3, (k) => { st.hopY = h * Math.sin(Math.PI * k); st.sq = k < 0.3 ? lerp(0.82, 1.14, k / 0.3) : lerp(1.14, 1, (k - 0.3) / 0.7); }); st.hopY = 0; await pt(0.18, (k) => { st.sq = 1 - Math.sin(Math.PI * k) * 0.12; }); st.sq = 1; };
  H.happy = () => { pt(1.0, (k) => { st.happy = Math.sin(k * Math.PI); st.cheer = Math.min(1, Math.sin(k * Math.PI) * 1.6); }); H.bounce(0.42).then(() => H.bounce(0.28)); };
  H.dance = async () => { st.happy = 1; st.cheer = 1; const sp = pt(0.9, (k) => { st.spin = ease(k) * TAU; }); await H.bounce(0.6); await sp; st.spin = 0; await H.bounce(0.35); st.happy = 0; st.cheer = 0; };
  H.oops = () => pt(0.9, (k) => { st.shake = k; st.oops = Math.min(1, k / 0.18, (1 - k) / 0.25); }).then(() => { st.shake = 0; st.oops = 0; });
  H.nod = () => pt(0.6, (k) => { st.nod = Math.sin(k * TAU * 2) * 0.25 * (1 - k); }).then(() => { st.nod = 0; });
  H.wow = () => { pt(0.8, (k) => { st.wow = Math.min(1, Math.sin(k * Math.PI) * 1.5); }); H.bounce(0.25); };
  // strike — хоёр гараараа түлхэх (эхлээд хойш бэлдэж, дараа нь урагш)
  H.strike = (c, onHit) => { H.face(c); let hit = false; pt(0.36, (k) => { st.lean = k < 0.45 ? -0.22 * Math.sin((k / 0.45) * HP) : 0; st.lunge = k < 0.45 ? -0.05 * k / 0.45 : 0.16 * Math.sin(((k - 0.45) / 0.55) * Math.PI);
    st.push = k < 0.45 ? -0.35 * Math.sin((k / 0.45) * HP) : Math.sin(((k - 0.45) / 0.55) * Math.PI);
    if (!hit && k >= 0.6) { hit = true; onHit?.(); } }).then(() => { st.lean = 0; st.lunge = 0; st.push = 0; if (!hit) onHit?.(); }); };
  // carryAt(n, out) — үүрсэн n дэх шооны байр (rig-ийн координат): малгайн орой дээр тэнцвэрлэн тавина (хүүхэд камераас харна)
  H.carryAt = (n, out = new T.Vector3()) => out.set(0, 1.35 + n * 0.55, 0);
  H.carryAdd = (o) => { const n = H.carry.length; rig.add(o); o.userData.cargo = true; H.carryAt(n, o.position); o.rotation.set(0, 0, 0); H.carry.push(o); };
  // heroBox — камерын «идэвхтэй хэсэг»-т Баатрыг багтаах хайрцаг (арлын координат)
  H.box = () => { const c = H.cell, y = W.top(c); return { x: c.x, z: c.z, y0: y, y1: y + 1.5 + Math.min(2, H.carry.length) * 0.5, rx: 0.42, rz: 0.42 }; };
  K.live(g, (dt, t) => {
    if (hop) { hop.t += dt / hop.dur; const k = Math.min(1, hop.t); cpos(hop.c, hB); g.position.lerpVectors(hA, hB, ease(k)); g.position.y += Math.sin(Math.PI * k) * hop.h;
      st.sq = k < 0.15 ? lerp(1, 0.86, k / 0.15) : k < 0.5 ? lerp(0.86, 1.1, (k - 0.15) / 0.35) : k < 0.9 ? lerp(1.1, 1, (k - 0.5) / 0.4) : lerp(1, 0.9, (k - 0.9) / 0.1); st.ph += dt * (slow ? 9 : 16);
      if (k >= 1) { H.cell = hop.c; hop = null; st.sq = 0.9; tone([[480 + Math.random() * 120, 0.035, "sine", 0.025]]); next(); } }
    else { st.sq += (1 - st.sq) * (1 - Math.exp(-dt * 10)); if (st.hold > 0) st.hold -= dt; else if (!pend && !route.length) st.yawT = W.faceYaw(); }
    st.yaw += wrap(st.yawT - st.yaw) * (1 - Math.exp(-dt * 9)); g.rotation.y = st.yaw;
    st.nb -= dt; if (st.nb <= 0) { st.blink = 0.15; st.nb = 1.6 + Math.random() * 3; }
    let open = 1; if (st.blink > 0) { st.blink -= dt; open = 0.1; }
    const ey = open * (1 - st.happy * 0.65) * (1 + st.wow * 0.18); for (const e of eyes) e.scale.set(1 + st.wow * 0.12, Math.max(0.08, ey), 1);
    for (const b of brows) { b.position.y = 0.232 + st.wow * 0.022 + st.happy * 0.01; b.rotation.z = -Math.sign(b.position.x) * 0.32 * st.oops; }
    mouth.scale.set(lerp(lerp(lerp(1, 1.22, st.happy), 0.78, st.wow), 0.62, st.oops), lerp(lerp(1 + st.happy * 0.6, 1.9, st.wow), -0.8, st.oops), 1); teeth.visible = st.wow < 0.3 && st.oops < 0.3;
    const br = Math.sin(t * 2.4);
    body.position.set(0, st.hopY + (hop ? 0 : br * 0.006), st.lunge); body.scale.set(1 / Math.sqrt(st.sq), st.sq, 1 / Math.sqrt(st.sq)); body.rotation.set(st.lean, st.spin, 0);
    hp.rotation.set(st.nod + Math.sin(t * 1.1) * 0.03, (st.shake > 0 ? Math.sin(st.shake * TAU * 2.5) * 0.45 * (1 - st.shake) : 0) + Math.sin(t * 0.7) * 0.08, Math.sin(t * 0.9) * 0.04);
    // гар: дэвхцэж алхахад хөлийн эсрэг савлана; шоо үүрсэн бол тэнцвэрлэн дэлгэнэ; баярлах — дээш, гайхах — дэлгэх, түлхэх — урагш, алдах — баруун гар толгой руу
    const load = H.carry.length > 0 || rig.children.some((o) => o.userData.cargo) ? 1 : 0;
    for (const a of arms) { const s = a.userData.s; let rx = hop ? -Math.sin(st.ph + (s < 0 ? 0 : Math.PI)) * 0.5 : 0, rz = s * (0.12 + load * 0.75 + st.wow * 0.9 + st.cheer * 2.3);
      rx -= st.push * 1.45; if (s < 0) { rx = lerp(rx, -2.6, st.oops); rz = lerp(rz, -0.5, st.oops); } a.rotation.x += (rx - a.rotation.x) * (1 - Math.exp(-dt * 18)); a.rotation.z += (rz - a.rotation.z) * (1 - Math.exp(-dt * 18)); }
    legs.forEach((p) => { p.rotation.x = hop ? Math.sin(st.ph + (p.position.x < 0 ? 0 : Math.PI)) * 0.55 : p.rotation.x * 0.8; });
    for (const r of ribs) r.rotation.x = 0.18 + (hop ? 0.35 : 0) + Math.sin(t * 2.4 + r.position.x * 20) * 0.08;
    const hk = Math.min(0.6, (g.position.y - (hop ? lerp(hA.y, hB.y, Math.min(1, hop.t)) : g.position.y)) * 0.6 + st.hopY * 0.5); blob.scale.set(0.5 * (1 - hk * 0.5), 0.5 * (1 - hk * 0.5), 1); blob.position.y = 0.02 - (hop ? g.position.y - lerp(hA.y, hB.y, Math.min(1, hop.t)) : 0);
  });
  W.K.X.tag(g, "Баатар");
  g.userData.ent = { kind: "hero" }; g.userData.pick = () => {};
  return H;
}
/* ======================= камер: HUD-ийн чөлөөт хэсэгт арлыг багтаана; арлыг 90°-аар эргүүлнэ ======================= */
// Утас (богино тал ≤ 560px): идэвхтэй объект бүрийн нэг нүд ≥ MINPX CSS px (намхан хэвтээ дэлгэцэнд ≥ MINPXS). Бүтэн арал ингэж томрохгүй бол
// камер «идэвхтэй хэсэг»-ийг (M.focus: даалгаврын шоо/объект, тавцан, Баатар) томруулж, HUD-ийн элемент бүрийн тэгш өнцөгтөөс зайлуулна.
const MINPX = 64, MINPXS = 58;
const HUDSEL = ".abk-top>.abk-b,.abk-prog,.abk-tools>.abk-b,.abk-hint,.abk-mute,.abv-card,.abv-chips>.abk-b,.abv-rot";
const B8 = [[-1, 0, -1], [1, 0, -1], [-1, 0, 1], [1, 0, 1], [-1, 1, -1], [1, 1, -1], [-1, 1, 1], [1, 1, 1]];
function camRig(W) {
  const { X, K, T } = W, cam = new T.PerspectiveCamera(40, 1, 0.1, 600), v = new T.Vector3(), tg = new T.Vector3(), dir = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3(), fwd = new T.Vector3();
  W.az = W.P0 ? 0.08 : 0.34; W.rot = ROT[W.mode] || 0; W.isl.rotation.y = W.rot * HP; W.turning = false;
  W.faceYaw = () => W.az - W.isl.rotation.y;
  const hull = [], under = [];
  for (const c of W.cells) { if (c.e) continue; const y = Math.min(W.top(c), 1.6);
    for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) hull.push([c.x + a, y, c.z + b]);
    if (c.f && "tyb".includes(c.f)) hull.push([c.x, c.h + 1.4, c.z]);
    if (W.nb4(c).length < 4) for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) under.push([c.x + a, -c.dep, c.z + b]); }
  // measure() → {w, h, L, R, T, B — бүтэн арал багтах чөлөөт тэгш өнцөгт, rects — HUD-ийн элемент бүр, small — утас}
  const measure = () => {
    const z = X.size(), w = z.w, h = z.h, small = Math.min(w, h) <= 560; let Lx = 8, Rx = w - 8, Ty = 8, By = h - 8; const root = W.hudRoot, rects = [];
    if (root && root.isConnected) { const hr = root.getBoundingClientRect();
      for (const e of root.querySelectorAll(HUDSEL)) { const r = e.getBoundingClientRect(); if (r.width && r.height && getComputedStyle(e).visibility !== "hidden") rects.push([r.left - hr.left, r.top - hr.top, r.right - hr.left, r.bottom - hr.top]); }
      // бүрхүүл дэлгэцээс өргөн/өндөр бол (жишээ нь урт гарчиг) харагдахгүй хэсгийг HUD шиг тооцно — объект тэнд гарахгүй
      const vw = document.documentElement.clientWidth || innerWidth, vh = document.documentElement.clientHeight || innerHeight;
      if (hr.right > vw + 1) rects.push([vw - hr.left, 0, w + 20, h]); if (hr.left < -1) rects.push([-20, 0, -hr.left, h]); if (hr.bottom > vh + 1) rects.push([0, vh - hr.top, w, h + 20]);
      // элемент бүрийг хамгийн бага талбай «иддэг» зах (дээд, доод, зүүн, баруун зурвас) руу нь хуваарилна — том нь эхэлж
      for (const [l, t, rr, b] of rects.slice().sort((p, q) => (q[2] - q[0]) * (q[3] - q[1]) - (p[2] - p[0]) * (p[3] - p[1]))) {
        if (rr <= Lx || l >= Rx || b <= Ty || t >= By) continue;
        const loss = [(b + 6 - Ty) * (Rx - Lx), (By - t + 6) * (Rx - Lx), (rr + 6 - Lx) * (By - Ty), (Rx - l + 6) * (By - Ty)], k = loss.indexOf(Math.min(...loss));
        if (k === 0) Ty = b + 6; else if (k === 1) By = t - 6; else if (k === 2) Lx = rr + 6; else Rx = l - 6; } }
    else { Ty = small ? 158 : h < 520 ? 66 : 176; By = h - (small ? 140 : h < 520 ? 70 : 104); if (!small) { Lx = 92; Rx = w - 92; } }
    if (By - Ty < h * 0.34) { const m = (Ty + By) / 2; Ty = m - h * 0.17; By = m + h * 0.17; }
    if (Rx - Lx < w * 0.4) { Lx = w * 0.3; Rx = w * 0.7; }
    return { w, h, L: Lx, R: Rx, T: Ty, B: By, rects, small };
  };
  W.measure = measure;
  // focusFit — идэвхтэй объектууд (M.focus → хайрцгууд) нүд бүр ≥ MIN px болох хамгийн хол камер; хайрцаг бүр дэлгэцэнд, HUD-ийн
  // элементүүдтэй давхцахгүй байрлалыг төвөөс нь гадагш цагираглан хайна. Олдохгүй бол камерыг аажмаар холдуулна (≤ бүтэн арал).
  const focusFit = (F, th, MIN, d0, k) => {
    const boxes = W.focus ? W.focus() : null; if (!boxes || !boxes.length) return null;
    cam.position.copy(dir).multiplyScalar(10); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1); fwd.copy(dir).negate();
    const cs = Math.cos(th), sn = Math.sin(th), rx = (x, z) => x * cs + z * sn, rz = (x, z) => -x * sn + z * cs;
    let mx = 0, my = 0, mz = 0; for (const b of boxes) { mx += rx(b.x, b.z); my += (b.y0 + b.y1) / 2; mz += rz(b.x, b.z); } mx /= boxes.length; my /= boxes.length; mz /= boxes.length;
    const dot = (x, y, z, a) => x * a.x + y * a.y + z * a.z, P = boxes.map((b) => { const A = [];
      for (const [sx, sy, sz] of B8) { const x = b.x + sx * b.rx, z = b.z + sz * b.rz, wx = rx(x, z) - mx, wy = (sy ? b.y1 : b.y0) - my, wz = rz(x, z) - mz; A.push(dot(wx, wy, wz, right), dot(wx, wy, wz, up), dot(wx, wy, wz, fwd)); }
      // хэмжээг объектын суурийн ойролцоо (y0 + 0.4) тооцно — өндөр объект (мод, гэр) ч доод хэсэгтээ ≥ MIN px
      return { A, z: dot(rx(b.x, b.z) - mx, Math.min(b.y0 + 0.4, b.y1) - my, rz(b.x, b.z) - mz, fwd) }; });
    const dMax = Math.min(...P.map((p) => k / MIN - p.z)); if (dMax >= d0 * 0.995) return null; // бүтэн арлаар аль хэдийн хангалттай том
    const R = F.rects.map(([l, t, r, b]) => [l - 3, t - 3, r + 3, b + 3]), m = 4, cxs = F.w / 2, cys = F.h / 2;
    const fit1 = (a, b, d) => { for (const p of P) { const A = p.A; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (let i = 0; i < 24; i += 3) { const s = k / (A[i + 2] + d); if (!(s > 0)) return false; const sx = cxs + (A[i] - a) * s, sy = cys - (A[i + 1] - b) * s;
          if (sx < x0) x0 = sx; if (sx > x1) x1 = sx; if (sy < y0) y0 = sy; if (sy > y1) y1 = sy; }
        if (x0 < m || y0 < m || x1 > F.w - m || y1 > F.h - m) return false;
        for (const r of R) if (x0 < r[2] && x1 > r[0] && y0 < r[3] && y1 > r[1]) return false; }
      return true; };
    const ext = (d) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of P) for (let i = 0; i < 24; i += 3) { const s = k / (p.A[i + 2] + d), sx = p.A[i] * s, sy = p.A[i + 1] * s; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); } return [x1 - x0, y1 - y0]; };
    const fcx = (F.L + F.R) / 2, fcy = (F.T + F.B) / 2;
    for (let d = Math.max(dMax, 2.5), it = 0; d < d0; d *= it < 4 ? 1.008 : 1.025, it++) {
      const [ew, eh] = ext(d); if (ew > F.w - 2 * m || eh > F.h - 2 * m) continue; // энэ зайд багтахгүй — холдуулна
      // эхний 4 зайд (≤ 3%) нарийн алхмаар (7 px, 0.8%), дараа нь бүдүүн (14 px, 2.5%) алхмаар хайна
      const px = it < 4 ? 7 : 14, N = Math.ceil((0.26 * Math.max(F.w, F.h)) / px), s = k / d, st = px / s, a0 = -(fcx - cxs) / s, b0 = (fcy - cys) / s;
      for (let rr = 0; rr <= N; rr++) for (let i = -rr; i <= rr; i++) for (let j = -rr; j <= rr; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== rr) continue; const a = a0 + i * st, b = b0 + j * st;
        if (fit1(a, b, d)) { W._ff = { dMax: +dMax.toFixed(2), d: +d.toFixed(2), n: boxes.length }; return { tg: new T.Vector3(mx, my, mz).addScaledVector(right, a).addScaledVector(up, b), d }; } }
    }
    W._ff = /* тестийн оношилгоо (dMax — хүссэн, d — олдсон зай) */ { dMax: +dMax.toFixed(2), d: null, n: boxes.length };
    return null;
  };
  W.fit = (F = measure(), th = W.rot * HP) => {
    // намхан хэвтээ дэлгэц (утас хэвтээ): өндөр бага тул камерыг нам, урд талаас нь илүү харуулж шоог томруулна
    const short = F.h < 520 && !W.P0, el = W.P0 ? 0.9 : short ? 0.56 : 0.8, tf = Math.tan((X.fov || 40) * Math.PI / 360);
    W.az = W.P0 ? 0.08 : short ? 0.16 : 0.34;
    cam.fov = X.fov || 40; cam.aspect = F.w / F.h; cam.updateProjectionMatrix();
    const pts = W.P0 || short ? hull : hull.concat(under), cs = Math.cos(th), sn = Math.sin(th);
    dir.set(Math.sin(W.az) * Math.cos(el), Math.sin(el), Math.cos(W.az) * Math.cos(el));
    tg.set(0, 0.5, 0); let d = 22; const fw = F.R - F.L, fh = F.B - F.T, fcx = (F.L + F.R) / 2, fcy = (F.T + F.B) / 2;
    for (let it = 0; it < 8; it++) {
      cam.position.copy(tg).addScaledVector(dir, d); cam.lookAt(tg); cam.updateMatrixWorld();
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of pts) { v.set(p[0] * cs + p[2] * sn, p[1], -p[0] * sn + p[2] * cs).project(cam); const px = (v.x + 1) / 2 * F.w, py = (1 - v.y) / 2 * F.h; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
      const s = clamp(Math.max((x1 - x0) / fw, (y1 - y0) / fh), 0.5, 2), wpp = (2 * d * tf) / F.h;
      right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1);
      tg.addScaledVector(right, ((x0 + x1) / 2 - fcx) * wpp).addScaledVector(up, -((y0 + y1) / 2 - fcy) * wpp);
      d = clamp(d * s, 5, 90);
    }
    const k = F.h / 2 / tf, MIN = short ? MINPXS : MINPX; W.pxu0 = k / d;
    W.tight = F.small && W.pxu0 < MIN; // бүтэн арал утсанд жижиг — объектуудыг нягт байрлуулна (spots)
    W.focused = false;
    if (F.small) { const r = focusFit(F, th, MIN, d, k); if (r) { tg.copy(r.tg); d = r.d; W.focused = true; } }
    W.pxu = k / d; W.tgt = [tg.x, tg.y, tg.z];
    return { pos: [tg.x + dir.x * d, tg.y + dir.y * d, tg.z + dir.z * d], target: [tg.x, tg.y, tg.z] };
  };
  let fitT = 1, fitK = "";
  // дахин тааруулах түлхүүр: дэлгэц, HUD-ийн элементүүд, эргэлт; утсанд мөн идэвхтэй хэсэг (Баатар алхахад камер зөөлөн дагана)
  W.refit = (force) => { const F = measure(), fb = F.small && W.focus ? W.focus() : null;
    const key = [F.w, F.h, F.L, F.T, F.R, F.B].map((n) => Math.round(n / 4)).join(",") + "|" + W.rot + "|" + F.rects.map((r) => r.map((n) => Math.round(n / 8)).join(",")).join(";")
      + "|" + (fb ? fb.map((b) => [b.x, b.z, b.y1].map((n) => Math.round(n * 2)).join(",")).join(";") : "");
    if (!force && key === fitK) return; fitK = key; const vw = W.fit(F); X.view(vw.pos, vw.target); };
  X.anim((dt) => { if ((fitT += dt) < 0.25) return; fitT = 0; if (X.size) W.refit(); });
  // turn(+1) — урд тал баруун тийш, turn(−1) — зүүн тийш (камер хөдлөхгүй, арал эргэнэ)
  W.turn = (dir2) => { if (W.turning) return; W.rot += dir2; ROT[W.mode] = ((W.rot % 4) + 4) % 4; const a0 = W.isl.rotation.y, a1 = W.rot * HP; sfx("whoosh"); W.turning = true; W.refit(true);
    K.tween(0.62, (k) => { W.isl.rotation.y = lerp(a0, a1, ease(k)); }, () => { W.turning = false; }); };
}

/* ======================= тоглоомон шоо (үсэг, үе): бие + тал бүрт бичиг ======================= */
function toys(W) {
  const { X, K, T } = W, FC = new Map();
  const hitM = new T.MeshBasicMaterial({ visible: false }); W.res.push(hitM);
  // Талын бичгийн бүтэц (нэгжид ~190 px): нэг үсгийнх үргэлж хадгалагдана, үеийнх даалгавар солигдоход faceGC-ээр чөлөөлөгдөнө
  const faceMat = (txt, w, h) => { const k = txt + "|" + w.toFixed(2) + "|" + h.toFixed(2); let m = FC.get(k); if (m) return m;
    const ppu = 190, Wc = Math.min(512, Math.round(w * ppu)), Hc = Math.min(512, Math.round(h * ppu)), cv = K.canvas(Wc, Hc), c = cv.getContext("2d"), tex = K.ctex(cv), n = [...txt].length;
    const draw = () => { c.clearRect(0, 0, Wc, Hc); const r = Math.min(Wc, Hc) * 0.2, gr = c.createLinearGradient(0, 0, 0, Hc); gr.addColorStop(0, "#fffefa"); gr.addColorStop(1, "#fff0d2");
      c.fillStyle = gr; K.rr(c, 3, 3, Wc - 6, Hc - 6, r); c.fill(); c.strokeStyle = "rgba(170,120,50,.16)"; c.lineWidth = Hc * 0.035; K.rr(c, Hc * 0.04, Hc * 0.04, Wc - Hc * 0.08, Hc - Hc * 0.08, r * 0.8); c.stroke();
      K.paint(c, txt, Wc / 2, Hc * 0.54, Hc * (n === 1 ? 0.8 : 0.64), { maxW: Wc * 0.86 }); tex.needsUpdate = true; };
    draw(); m = new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }); m.userData.draw = draw; m.userData.txt = txt; FC.set(k, m); return m; };
  W.faceGC = (keep) => { for (const [k, m] of FC) { const txt = m.userData.txt; if ([...txt].length <= 1 || keep.has(txt)) continue; m.map?.dispose(); m.dispose(); FC.delete(k); } };
  W.res.push({ dispose: () => { FC.forEach((m) => { m.map?.dispose(); m.dispose(); }); FC.clear(); } });
  try { document.fonts?.ready?.then(() => FC.forEach((m) => m.userData.draw?.())); } catch {}
  // toy(текст, {w, h, d, c}) → Group (суурь y=0) ⊃ bod (дэвхцэх, доргих — gr-ийг нисгэх, унагахтай зөрчилдөхгүй).
  // Нэг үсэгтэй бол 5 талдаа үсэгтэй, бие нь үсгийн төрлийн өнгөтэй
  W.toy = (txt, o = {}) => {
    const w = o.w || 0.86, h = o.h || 0.84, d = o.d || 0.84, g = new T.Group(), bod = new T.Group(), one1 = [...txt].length === 1; g.add(bod);
    const m = K.own(o.c || (one1 && typeOf(txt) ? PAL.body[typeOf(txt)] : PAL.toy[(o.ci || 0) % PAL.toy.length]), { r: 0.45, vc: true });
    const b = new T.Mesh(K.toyGeo(w, h, d, Math.min(w, h) * 0.24), m); b.castShadow = true; bod.add(b);
    const fw = w - 0.16, fh = h - 0.2, fd = d - 0.2, pl = (a, bb) => K.geo("pl" + a.toFixed(3) + "|" + bb.toFixed(3), () => new T.PlaneGeometry(a, bb));
    const fm = faceMat(txt, fw, fh);
    for (const s of [1, -1]) { const f = new T.Mesh(pl(fw, fh), fm); f.position.set(0, h / 2, s * (d / 2 + 0.006)); if (s < 0) f.rotation.y = Math.PI; f.renderOrder = 2; bod.add(f); }
    const top = new T.Mesh(pl(fw, fd), faceMat(txt, fw, fd)); top.rotation.x = -HP; top.position.set(0, h + 0.006, 0); top.renderOrder = 2; bod.add(top);
    if (one1) for (const s of [1, -1]) { const f = new T.Mesh(pl(fd, fh), faceMat(txt, fd, fh)); f.position.set(s * (w / 2 + 0.006), h / 2, 0); f.rotation.y = s * HP; f.renderOrder = 2; bod.add(f); }
    const hit = new T.Mesh(K.geo("hitbox", () => new T.BoxGeometry(1, 1, 1)), hitM); hit.scale.set(Math.max(1.06, w + 0.16), h + 0.34, Math.max(1.06, d + 0.2)); hit.position.y = (h + 0.34) / 2; g.add(hit);
    g.userData.m = m; g.userData.bod = bod; g.userData.txt = txt; g.userData.w = w; g.userData.hit = hit;
    return g;
  };
  // дэвхцүүлэх, доргиох — дотоод bod-д (нисэж, унаж, ургаж буй объект «агаарт гацахгүй»)
  W.bnc = (o, h, dur) => o && K.bounce(o.userData.bod || o, h, dur);
  W.shk = (o) => (o ? o.userData.bod || o : null);
  // drop(obj, y, done) — дээрээс унаж «түг» хийн газардана (тоос, дуу)
  W.drop = (o, y, done, h = 5, delay = 0) => { o.visible = false; const x = o.position.x, z = o.position.z;
    K.tween(delay, () => {}, () => { o.visible = true; o.position.y = y + h;
      K.tween(0.42, (k) => { o.position.y = y + h * (1 - k * k); }, () => { o.position.y = y; W.dust(x, y, z, 8); W.thud(); const s0 = o.scale.x;
        K.tween(0.35, (k) => { const q = Math.sin(k * Math.PI) * (1 - k) * 0.35; o.scale.set(s0 * (1 + q), s0 * (1 - q), s0 * (1 + q)); }, () => { o.scale.setScalar(s0); done?.(); }); }); }); };
  W.thud = () => tone([[120, 0.09, "sine", 0.2], [82, 0.12, "triangle", 0.12]]);
  W.wakeSnd = () => tone([[523, 0.06, "triangle", 0.06], [784, 0.08, "triangle", 0.06], [659, 0.1, "sine", 0.05]]);
  W.popSnd = () => { sfx("pop"); tone([[660, 0.06, "triangle", 0.07], [880, 0.06, "triangle", 0.07], [1180, 0.1, "triangle", 0.06]]); };
  // mark(цэгүүд) — дээрээс доош заасан гэрэлтэх сум (тусламж); өмнөх сумнуудыг арилгаад шинээр тавина; K.tg-д (дараагийн даалгаварт арилна)
  let marks = [];
  W.mark = (pts) => { marks.forEach((g) => K.trash(g)); marks = [];
    pts.forEach((p, i) => { const g = new T.Group(), M = K.m("#ffd23f", { basic: true });
      [[0, 0.42, 0, 0.13, 0.34, 0.13], [0, 0.2, 0, 0.42, 0.1, 0.13], [0, 0.12, 0, 0.26, 0.08, 0.13], [0, 0.05, 0, 0.1, 0.07, 0.13]].forEach(([x, y, z, sx, sy, sz]) => { const m = new T.Mesh(W.geo, M); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); });
      g.position.set(p[0], p[1] + 0.4, p[2]); g.traverse((q) => { q.raycast = () => {}; }); g.userData.mark = true; K.tg.add(g); marks.push(g); const y0 = g.position.y;
      K.live(g, (dt, t) => { g.position.y = y0 + Math.abs(Math.sin(t * 4 + i)) * 0.3; g.rotation.y = W.faceYaw(); }); }); };
  // local(obj, dy) — объектын байрлал арлын координатаар (Баатар үүрсэн бол ч зөв)
  W.local = (o, dy = 0) => { const p = new T.Vector3(); o.getWorldPosition(p); W.isl.worldToLocal(p); p.y += dy; return [p.x, p.y, p.z]; };
}

/* ======================= барьсан шоон дүрс (воксел) ба хөшөө ======================= */
function models(W) {
  const { X, K, T } = W, m4 = new T.Matrix4(), v3 = new T.Vector3(), q4 = new T.Quaternion(), s3 = new T.Vector3(), cc = new T.Color();
  const glowM = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); W.res.push(glowM);
  const stM = new T.MeshStandardMaterial({ vertexColors: true, map: W.mat.map, roughness: 0.8, color: X.col("#ece6f6") }); W.res.push(stM);
  const EMC = new Map(), emojiMat = (e) => { let m = EMC.get(e); if (m) return m; const cv = K.canvas(256, 256), c = cv.getContext("2d");
    const gr = c.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#fffdf6"); gr.addColorStop(1, "#ffeccc"); c.fillStyle = gr; K.rr(c, 6, 6, 244, 244, 48); c.fill(); K.emoji(c, e, 128, 132, 178);
    const tex = K.ctex(cv); m = new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }); EMC.set(e, m); W.res.push(m, tex); return m; };
  const mg = new T.Group(); W.isl.add(mg); W.mg = mg;
  // model(үндсэн үг) → g ⊃ bob (дэвхцэх) ⊃ inner (өөрийн хөдөлгөөн); userData.parts: [{im, fin: Matrix4[]}] — анхандаа бүх воксел байрандаа
  W.model = (word) => {
    const key = WMOD[word], g = new T.Group(), bob = new T.Group(), inner = new T.Group(); g.add(bob); bob.add(inner); const parts = [];
    g.userData.key = key || "statue"; g.userData.bod = bob; g.userData.top = 1.0;
    if (key) { const V = voxels(key), vs = 0.92 / V.w; g.userData.top = V.h * vs;
      [[V.list.filter((q) => !GLOWC.includes(q[3])), W.mat], [V.list.filter((q) => GLOWC.includes(q[3])), glowM]].forEach(([arr, mt]) => { if (!arr.length) return;
        const im = new T.InstancedMesh(W.geo, mt, arr.length), fin = []; im.castShadow = true; im.instanceMatrix.setUsage(T.DynamicDrawUsage);
        arr.forEach(([x, y, z, c], n) => { const M = new T.Matrix4().compose(v3.set((x + 0.5 - V.cx) * vs, (y - V.y0 + 0.5) * vs, (z + 0.5 - V.cz) * vs), q4.identity(), s3.setScalar(vs)); fin.push(M); im.setMatrixAt(n, M); im.setColorAt(n, cc.copy(X.col(VC[c]))); });
        inner.add(im); parts.push({ im, fin, ys: arr.map((q) => (q[1] - V.y0) / V.h) }); });
      g.userData.anim = MANIM[key] || "";
    } else {
      const add = (sx, sy, sz, y, hex) => { const m = new T.Mesh(W.geo, stM); m.scale.set(sx, sy, sz); m.position.y = y; m.castShadow = true; inner.add(m); return m; };
      add(0.82, 0.2, 0.82, 0.1, "#ece6f6"); add(0.62, 0.12, 0.62, 0.26, "#ece6f6");
      const cube = new T.Group(); cube.position.y = 0.66; inner.add(cube); const body = new T.Mesh(K.toyGeo(0.62, 0.62, 0.62, 0.14), K.m("#fff3dc", { r: 0.6, vc: true })); body.position.y = -0.31; body.castShadow = true; cube.add(body);
      const e = WORDS.get(word)?.e || "⭐", em = emojiMat(e), pg = K.geo("empl", () => new T.PlaneGeometry(0.5, 0.5));
      for (let k = 0; k < 4; k++) { const p = new T.Mesh(pg, em), a = k * HP; p.position.set(Math.sin(a) * 0.316, 0, Math.cos(a) * 0.316); p.rotation.y = a; cube.add(p); }
      g.userData.anim = "statue"; g.userData.cube = cube;
    }
    g.userData.parts = parts; g.userData.word = word; g.userData.ent = { kind: "model" }; g.userData.pick = () => {};
    K.live(g, (dt, t) => { const a = g.userData.anim, ph = g.id * 0.7;
      if (a === "hover") inner.position.y = 0.06 + Math.sin(t * 1.8 + ph) * 0.06; else if (a === "spin") inner.rotation.y += dt * 0.9;
      else if (a === "flame") inner.scale.set(1 - Math.sin(t * 13 + ph) * 0.03, 1 + Math.sin(t * 11 + ph) * 0.06, 1);
      else if (a === "flap") inner.scale.x = 0.7 + Math.abs(Math.sin(t * 5 + ph)) * 0.3;
      else if (a === "jump") { const q = (t * 0.45 + ph) % 1; inner.position.y = q < 0.18 ? Math.sin((q / 0.18) * Math.PI) * 0.16 : 0; }
      else if (a === "statue" && g.userData.cube) g.userData.cube.rotation.y = Math.sin(t * 0.8 + ph) * 0.5; });
    return g;
  };
  // assemble(g, from(n) → Vector3 (g-ийн дотоод координат), dur) — вокселууд доороос дээш ээлжээр нисэж ирж дүрсийг бүтээнэ
  W.assemble = (g, from, dur = 1.5, done) => { const parts = g.userData.parts; if (!parts.length) { K.grow(g.userData.cube || g, 1, 0.6); K.tween(0.6, () => {}, done); return; }
    const st = parts.map((p) => p.fin.map((M, n) => ({ a: from(n).clone(), dl: p.ys[n] * dur * 0.5 + Math.random() * 0.12 })));
    const pos = new T.Vector3(), b = new T.Vector3(); let last = -1;
    K.tween(dur, (k) => { const tt = k * dur;
      parts.forEach((p, pi) => { p.fin.forEach((M, n) => { const s = st[pi][n], q = clamp((tt - s.dl) / (dur * 0.42), 0, 1), e = ease(q); b.setFromMatrixPosition(M);
        pos.lerpVectors(s.a, b, e); pos.y += Math.sin(Math.PI * q) * 0.35; const sc = M.elements[0] * (0.45 + 0.55 * e);
        m4.compose(pos, q4.identity(), s3.setScalar(sc)); p.im.setMatrixAt(n, m4); }); p.im.instanceMatrix.needsUpdate = true; });
      const step = Math.floor(k * 8); if (step !== last) { last = step; if (step < 8) tone([[392 + step * 60, 0.05, "triangle", 0.05]]); } },
    () => { parts.forEach((p) => { p.fin.forEach((M, n) => p.im.setMatrixAt(n, M)); p.im.instanceMatrix.needsUpdate = true; }); done?.(); }); };
  // Талбай (lot) — сүүлд барьсан дүрсүүд; бүгд эзлэгдсэн бол хамгийн хуучныг сольно
  W.lots = W.feat("L").sort((a, b) => b.j - a.j || b.i - a.i); let age = 0; // камерт ойр (харагдах) талбайг эхэлж дүүргэнэ
  const show = (word, lot, anim) => { const g = W.model(word); g.position.set(lot.x, lot.h + 0.07, lot.z); g.rotation.y = W.faceYaw() * 0.0; mg.add(g); lot.occ = g; g.userData.lot = lot; g.userData.age = age++;
    if (anim) { g.scale.setScalar(0.001); K.grow(g, 1, 0.55); } return g; };
  // trashModel — дүрсийг устгана: InstancedMesh-ийн instance буфер (dispose), бусад нь K.trash (W.geo, W.mat хуваалцсан тул үлдэнэ)
  W.trashModel = (g) => { g.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); K.trash(g); };
  W.freeLot = () => { let lot = W.lots.find((l) => !l.occ); if (lot) return lot; lot = W.lots.slice().sort((a, b) => a.occ.userData.age - b.occ.userData.age)[0]; if (!lot) return null;
    const old = lot.occ; lot.occ = null; old.userData.ent = null; K.tween(0.35, (k) => old.scale.setScalar(Math.max(0.001, 1 - k)), () => W.trashModel(old)); return lot; };
  W.res.push({ dispose: () => [...mg.children].forEach((g) => W.trashModel(g)) });
  W.showSaved = () => { const list = []; for (const w of vstore.get().reverse()) if (!list.includes(w)) list.push(w); list.slice(0, W.lots.length).reverse().forEach((w, i) => { const g = show(w, W.lots[i], false); g.scale.setScalar(0.001); K.tween(0.9 + i * 0.12, () => {}, () => K.grow(g, 1, 0.55)); }); };
  W.placeModel = (g, lot) => { g.userData.lot = lot; g.userData.age = age++; lot.occ = g; };
  // addModel(үндсэн үг) — хувиралтгүйгээр шууд чөлөөт талбайд ургуулна (хувиралт тасалдсан үед)
  W.addModel = (word) => { const lot = W.freeLot(); if (lot) show(word, lot, true); };
}
/* ======================= нийтлэг угсралт: ертөнц + баатар + камер + HUD + заагч ======================= */
const wrapA = (a) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
function setup(X, K, mode) {
  injectCSS();
  const W = world(X, K, mode), T = X.T; camRig(W); toys(W); models(W);
  const H = hero(W); W.H = H; W.isl.add(K.tg);
  K.hero = K.pony = () => H; // китийн game() энэ баатрыг ашиглана
  K.frame([0, 1.4, 0], 6, 4); K.view = () => { const v = W.fit(); W.tgt = v.target; return v; };
  const sc = W.feat("g")[0];
  if (sc) { const s = K.sign("", { w: W.P0 ? 1.2 : 1.45, h: 0.62, post: 0 }); s.g.position.set(sc.x - 0.1, sc.h + 0.6, sc.z + 0.07); W.isl.add(s.g);
    s.g.userData.ent = { kind: "sign" }; s.g.userData.pick = () => {}; W.sign = s; }
  const rc = new T.Raycaster(), shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  // Баатар эсвэл барьсан дүрс шоо/объектын өмнө байвал товшилт ард нь (≤2.4) буй объект руу очно — хүүхэд «Баатрыг биш, шоог» дарсан
  W.hit = (ray) => { rc.ray.copy(ray); let soft = null, sd = 0;
    for (const h of rc.intersectObject(W.isl, true)) { if (!shown(h.object)) continue;
      for (let o = h.object; o && o !== X.g; o = o.parent) { const en = o.userData.ent; if (!en) continue; const r = typeof en === "function" ? en(h) : en; if (!r) continue;
        const res = Object.assign({ obj: o, point: h.point }, r);
        if (r.kind === "hero" || r.kind === "model") { if (!soft) { soft = res; sd = h.distance; } break; }
        if (soft && (r.kind === "cell" || h.distance - sd > 2.4)) return soft;
        return res; } }
    return soft; };
  W.wpos = (o, dy = 0) => { const p = new T.Vector3(); o.getWorldPosition(p); p.y += dy; return p; };
  W.scr = (o, dy = 0.4) => { const p = X.project ? X.project(W.wpos(o, dy)) : null; return p ? { x: Math.round(p.x), y: Math.round(p.y), vis: p.vis } : null; };
  props(W); W.showSaved(); W.intro();
  return { W, H };
}
function attach(W, H, G, M) {
  const { X, K } = W, inst = G.inst;
  W.focus = M.focus || null; // утсанд камер томруулж харуулах идэвхтэй хэсэг
  W.isl.add(H.g); H.place(W.home);
  const hudEl = X._huds[X._huds.length - 1], root = hudEl && hudEl.querySelector(".abk"), ov = root && root.querySelector(".abk-ov"); W.hudRoot = root;
  const card = el("div", "abv-card"); card.hidden = true; W.card = card;
  if (root) { root.classList.add("abv"); root.insertBefore(card, ov);
    const rot = (cls, svg, lab, d) => { const b = el("button", "abk-b abv-rot " + cls); b.type = "button"; b.innerHTML = svg; b.setAttribute("aria-label", lab); b.title = lab;
      b.addEventListener("click", () => { W.turn(d); X.sync(); }); root.insertBefore(b, ov); };
    rot("abv-rl", ARR_CCW, "Арлыг зүүн тийш эргүүлэх", 1); rot("abv-rr", ARR_CW, "Арлыг баруун тийш эргүүлэх", -1); }
  W.cardSet = (...nodes) => { card.replaceChildren(...nodes); card.hidden = !nodes.length; card.style.animation = "none"; void card.offsetWidth; card.style.animation = ""; W.refit(); };
  W.basketTo = (() => { let fr = -1; const bp = new X.T.Vector3(); return (out) => { const b = root && root.querySelector(".abv-bk"); if (!b) return null;
    if (fr !== X._anims.length + (performance.now() / 16 | 0)) { fr = X._anims.length + (performance.now() / 16 | 0); const r = b.getBoundingClientRect(), hr = root.getBoundingClientRect(), z = X.size();
      const ray = X.ray({ x: ((r.left + r.width / 2 - hr.left) / z.w) * 2 - 1, y: -(((r.top + r.height / 2 - hr.top) / z.h) * 2 - 1) }); if (!ray) return null; bp.copy(ray.origin).addScaledVector(ray.direction, 6); }
    return out.copy(bp); }; })();
  const keyH = (e) => { if (!L.isOpen || e.ctrlKey || e.metaKey || e.altKey || !root || !root.isConnected || (ov && !ov.hidden)) return; const a = document.activeElement;
    if (a && (/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) || a.isContentEditable || a.closest?.(".lab-side"))) return;
    if (e.key === "ArrowLeft") { e.preventDefault(); W.turn(1); } else if (e.key === "ArrowRight") { e.preventDefault(); W.turn(-1); } };
  addEventListener("keydown", keyH);
  const r0 = inst.reset; inst.reset = function () { W.fixShadows(); const r = r0.apply(this, arguments); W.refit(true); return r; };
  // Хүүхдийн заагч: өөрсдөө raycast хийж (арын объект «нэвт» дарагдахгүй), lab.js-ийн pick-ийг дуудуулахгүй
  // «Бүдүүн хуруу» (M.wants): яг цэг дээр зорилт биш зүйл (урдах шоо, мод, газар) байвал ойролцоох 7, 13 px цэгүүдийг шалгаж,
  // тэнд одоогийн зөв зорилт (ард нь хагас далдлагдсан хөрс, шувуу…) байвал түүнийг авна. Ижил төрлийн буруу сонголт (өөр өнгийн шоо) өршөөгдөхгүй.
  M.pointer = (ph, info) => { if (ph !== "down") return undefined; let e = info.ray ? W.hit(info.ray) : null;
    if (M.wants && info.ray && !(e && M.wants(W.norm(e)))) { const z = X.size(), k0 = e ? W.norm(e).kind : null; let alt = null;
      for (const r of [7, 13]) { for (let a = 0; a < 8 && !alt; a++) { const h = W.hit(X.ray({ x: info.x + (2 * r * Math.cos(a * Math.PI / 4)) / z.w, y: info.y + (2 * r * Math.sin(a * Math.PI / 4)) / z.h }));
          if (h && M.wants(W.norm(h)) && W.norm(h).kind !== k0) alt = h; } if (alt) break; }
      if (alt) e = alt; }
    if (e) { try { W.tap(e); } catch (err) { console.error(err); } } return true; };
  const FK = { c: "fire", b: "bird", t: "tree" };
  // газрын нүд дарсан ч тэр нүдэн дээр шоо/нар/дүрс эсвэл гал, шувуу, мод байвал түүнийг дарсанд тооцно (жижиг хуруунд өршөөлтэй)
  W.norm = (e) => { if (e.kind === "cell" && e.cell) { const o = e.cell.occ, en = o && o.isObject3D && o.parent && o.visible && !o.userData.dead ? o.userData.ent : null;
      if (en && typeof en === "object") return Object.assign({ obj: o, point: e.point }, en);
      if (FK[e.cell.f]) return Object.assign({}, e, { kind: FK[e.cell.f] });
      if (e.cell.w && W.pond) return Object.assign({}, e, { kind: "pond" }); }
    return e; };
  W.tap = (e) => {
    e = W.norm(e);
    if (e.kind === "hero") { H.happy(); sfx("blip"); return; }
    if (M.tap && M.tap(e)) return;
    // барьсан дүрс — алдаа биш: дэвхцэж, нэрээ хэлнэ
    if (e.kind === "model") { const g = e.obj; W.bnc(g, 0.35, 0.5); K.fx.sparkle(W.wpos(g, 0.6), 10); const w = g.userData.word; if (w) K.say(w); sfx("blip"); return; }
    if (e.kind === "sign") { const s = M.say?.(); if (s) K.say(s, 0.8, true); return; }
    const c = e.cell; if (!c || c.e) return;
    if (W.walk(c)) H.goCell(c); else H.goNear(c);
  };
  const d0 = M.dispose; M.dispose = () => { removeEventListener("keydown", keyH); try { d0?.(); } catch (err) { console.error(err); } W.dispose(); if (L._abv?.W === W) delete L._abv; };
  L._abv = { W, H, targets: () => (M.targets ? M.targets() : []), pxu: () => W.pxu, turn: (d) => W.turn(d), free: () => W.measure(), mapCheck,
    cam: () => ({ pxu: W.pxu, pxu0: W.pxu0, focused: W.focused, tight: W.tight }) };
}
const LMOOD = { letter: ["morning", "morning", "noon", "noon", "gold", "gold", "gold", "sunset", "sunset"], word: ["morning", "noon", "gold", "gold", "sunset"], sent: ["morning", "noon", "gold", "sunset", "sunset"] };
// cheb(a, b) — 8 чиглэлийн нүдний зай; nearAny(c, cells, d) — аль нэгээс нь ≤ d
const cheb = (a, b) => Math.max(Math.abs(a.i - b.i), Math.abs(a.j - b.j));
const nearAny = (c, cells, d) => !!c && cells.some((q) => cheb(c, q) <= d);
// spots(n, ok, {need, near}) — тоглоомын объект байрлуулах сул нүднүүд: хоорондоо зэргэлдээгүй, бүгд Баатарт хүрэгдэх, need-ийн зорилтууд ч хүрэгдэх хэвээр.
// Утсанд бүтэн арал жижиг бол (W.tight) олон төвөөс туршиж хамгийн нягт бүлгийг (near — үргэлж харагдах нүднүүдийн хамт) сонгоно — камер тэднийг томруулж харуулна.
function spots(W, n, ok, o = {}) {
  const need = o.need || [], near = o.near || [], H = W.H;
  // утсанд эргийн элс ч ашиглагдана (нягт бүлэгт илүү зай)
  const all = W.cells.filter((c) => !c.e && !c.w && (!c.sand || W.tight) && c.h === 1 && !c.occ && c !== H.cell && c !== W.home && (!c.f || ok.includes(c.f)));
  // зай: ердөө 4 хөрш биш байх; утсанд (W.tight) хажуу тийш (дэлгэцийн хэвтээ тэнхлэгээр) зэрэгцэж болно — урд/ард зэрэгцвэл нэг нь нөгөөгөө халхална.
  // o.wide — нэг нүднээс өргөн шоо (үе): хажуу тийш ч зэрэгцүүлэхгүй
  const close = (p, c) => { const di = Math.abs(p.i - c.i), dj = Math.abs(p.j - c.j); if (!W.tight || o.wide) return di + dj < 2; const dep = W.rot % 2 ? di : dj, lat = W.rot % 2 ? dj : di; return dep === 0 ? lat === 0 : dep === 1 && lat === 0; };
  const spaced = (src) => { const pick = []; for (const c of src) { if (pick.length >= n) break; if (pick.some((p) => close(p, c))) continue; pick.push(c); } return pick.length >= n ? pick : null; };
  const valid = (pick) => { pick.forEach((c) => { c.occ = 1; }); const R = W.reach(H.cell), good = pick.every((c) => W.touch(c, R)) && need.every((c) => W.touch(c, R)); pick.forEach((c) => { c.occ = null; }); return good; };
  if (W.tight && n > 1) {
    // нягт байдал: дэлгэцийн хэвтээ (lat) ба гүний (dep) хүрээний их нь + бага нь хагас жингээр. Гүний нэг мөр дэлгэцэнд ~sin(өнцөг)
    // өндөртэй, хэтийн төлөвөөр гүний шоо жижгэрдэг (+15%) тул чөлөөт талбайн харьцаагаар жигнэнэ: босоо утсанд гүн рүү, намхан хэвтээд хажуу тийш сунана.
    const F = W.measure(), el = W.P0 ? 0.9 : F.h < 520 ? 0.56 : 0.8, depW = clamp((Math.sin(el) * 1.15 * (F.R - F.L)) / Math.max(1, F.B - F.T), 0.4, 2.5);
    const ext = (pick) => { const cs = pick.concat(near), is = cs.map((c) => c.i), js = cs.map((c) => c.j), a = Math.max(...is) - Math.min(...is), b = Math.max(...js) - Math.min(...js);
      const lat = W.rot % 2 ? b : a, dep = (W.rot % 2 ? a : b) * depW; return Math.max(lat, dep) + 0.5 * Math.min(lat, dep); };
    // бүрэн хайлт (салбарлах + хязгаар): хамгийн нягт бүлгээс TOL-оос ихгүй муу бүх бүлгийг цуглуулж санамсаргүй нэгийг авна (даалгавар бүрт өөр байрлал)
    const TOL = 0.35, ref = near.length ? near : all, cx = ref.reduce((s, c) => s + c.i, 0) / ref.length, cz = ref.reduce((s, c) => s + c.j, 0) / ref.length;
    const cand = all.map((c) => [c, Math.hypot(c.i - cx, c.j - cz) + Math.random() * 0.9]).sort((p, q) => p[1] - q[1]).map((p) => p[0]);
    let bs = 1e9, nodes = 0; const cur = [], sols = [], t0 = performance.now();
    const dfs = (st) => { if (nodes++ > 12000) return;
      if (cur.length === n) { const e = ext(cur); if (e <= bs + TOL && valid(cur)) { sols.push([e, cur.slice()]); bs = Math.min(bs, e); } return; }
      for (let x = st; x <= cand.length - (n - cur.length); x++) { const c = cand[x]; if (cur.some((p) => close(p, c))) continue; cur.push(c); if (ext(cur) <= bs + TOL) dfs(x + 1); cur.pop(); } };
    dfs(0); const ok2 = sols.filter((s) => s[0] <= bs + TOL), best = ok2.length ? one(ok2)[1] : null;
    W._sp = /* тестийн оношилгоо */ { n, nodes, ms: +(performance.now() - t0).toFixed(1), e: +bs.toFixed(2), k: ok2.length };
    if (best) return shuffle(best);
  }
  for (let tries = 0; tries < 60; tries++) { const pick = spaced(shuffle(all)); if (pick && valid(pick)) return pick; }
  return shuffle(all).slice(0, n);
}

/* ======================= letter — Үсгэн шоо цуглуулах ======================= */
const P = {};
P.letter = (X, sub, K) => {
  const { W, H } = setup(X, K, "letter"), T = X.T, path = Array(6).fill([0, 0, 0]);
  let t = null, blocks = [], basket = 0, want = null, lastLv = 0, wakes = 0, hb = null;
  if (W.sign) W.sign.set("🔤 Үсэг");
  const lc = (ch) => ch.toLowerCase();
  // шоон дээрх бичиг: «in» үед жижиг үсгээр (үгэн доторх үсэгтэй адил), бусад үед том үсгээр
  const disp = (ch) => (t && t.show === "in" ? lc(ch) : ch);
  const shownOf = (tk) => (tk.show === "lower" || tk.show === "in" ? lc(tk.ch) : tk.show === "pic" ? picOf(tk.ch).e : tk.ch);
  const sayOf = (tk) => (tk.show === "pic" ? picOf(tk.ch).w : tk.show === "in" ? KW[tk.ch].w : lc(tk.ch));
  const cardUpd = (pop) => { if (!t) { W.cardSet(); return; } const nodes = [];
    if (t.show === "pic" || t.show === "in") nodes.push(picEl(K, picOf(t.ch).e)); else nodes.push(el("span", "abv-g " + typeOf(t.ch), shownOf(t)));
    if (t.show === "in") { const w = KW[t.ch].w, iw = wordEl(w, "abv-iw", [...w].indexOf(lc(t.ch))); iw.setAttribute("aria-label", w); nodes.push(iw); }
    nodes.push(el("span", "abv-t", t.show === "pic" ? "Зургийн эхний авиаг сонсоод тэр үсгийг ол" : t.show === "lower" ? "Энэ үсгийн том хэлбэрийг ол" : t.show === "in" ? "Шар үсэгтэй шоог ол" : "Энэ үсэгтэй шоог олж цуглуул"));
    const bk = el("span", "abv-bk" + (pop ? " pop" : "")); bk.append(el("i", "", "🧺"), el("span", "", String(basket))); bk.setAttribute("aria-label", "Сагсанд " + basket + " шоо"); nodes.push(bk);
    W.cardSet(...nodes); };
  const badMsg = (b) => { const s = "Энэ «" + disp(b.userData.ch) + "» байна — ";
    return s + (t.show === "pic" ? "зургийн нэрийг хэлээд эхний авиаг сонсоорой" : t.show === "lower" ? "«" + lc(t.ch) + "» үсгийн томыг хайгаарай" : t.show === "in" ? "үгэн доторх шар үсгийг хайгаарай" : "«" + t.ch + "» үсгийг хайгаарай") + " 🙂"; };
  // 1-р зөв товшилт: шоо «сэрнэ» — гэрэлтэж, дэвхцэн эргэлдэнэ
  const wake = (b) => { b.userData.hits = 1; K.glow(b, true); W.bnc(b, 0.32, 0.45); W.wakeSnd(); K.fx.sparkle(W.wpos(b, 0.6), 8, "#fff3b0", 0.35);
    const bod = b.userData.bod; K.tween(0.6, (k) => { bod.rotation.z = Math.sin(k * TAU * 2) * (1 - k) * 0.2; }, () => { bod.rotation.z = 0; });
    if (wakes++ < 2) X.note("✨ Шоо сэрлээ! Дахин товшоод сагсандаа хийгээрэй"); };
  // 2-р товшилт: бэлэг шиг томорч задрах — оч, хэлтэрхий 🧺 сагс руу нисэнэ
  const gift = (b) => { const my = K.gen, idx = G.S.i, bod = b.userData.bod, c = b.userData.cell, mk = new T.Object3D(); mk.position.copy(b.position); K.tg.add(mk);
    if (!G.ok(t.ch, "🧺 " + disp(t.ch), 1.8, mk)) { K.trash(mk); return; }
    b.userData.dead = true; K.say(sayOf(t));
    const col = PAL.body[typeOf(b.userData.ch)] || "#ffc93c";
    // томрох нь гадна бүлэгт (bod-ийн «сэрэх» дэвхцэлттэй зөрчилдөхгүй — хүүхэд хурдан хоёр товшсон ч бэлэг шиг томорно)
    K.tween(0.22, (k) => { const e = ease(k); b.scale.set(1 + 0.34 * e, 1 + 0.2 * e, 1 + 0.34 * e); bod.rotation.y = e * 0.7; }, () => {
      if (K.gen !== my || !b.parent) return; // даалгавар солигдсон (🔄, хамтрагч) — хуучин шоо аль хэдийн цэвэрлэгдсэн
      const p = W.wpos(b, 0.42);
      W.burst(p, [col, "#fff4dc", K.tcol(b.userData.ch), "#ffe066"], 24, W.basketTo, () => { if (K.gen === my) { basket = Math.max(basket, idx + 1); cardUpd(true); } sfx("coin"); });
      W.popSnd(); K.fx.sparkle(p, 16, "#fff3b0", 0.7); K.fx.confetti(p, 14); if (c && c.occ === b) c.occ = null; K.trash(b); });
    blocks.forEach((o, k) => { if (o !== b && o.parent) K.later(0.5 + k * 0.08, () => { o.userData.dead = true; K.tween(0.35, (q) => o.scale.setScalar(Math.max(0.001, 1 - q))); }); }); };
  const hitBlock = (b, my) => {
    if ((my != null && my !== K.gen) || !t || !b.parent || b.userData.dead || !G.play()) return;
    if (b.userData.ch !== t.ch) { G.bad(W.shk(b), badMsg(b)); return; }
    if (!b.userData.hits) wake(b); else gift(b);
  };
  // товшилт: Баатар шоо руу очоод гараараа түлхэнэ (даалгавар солигдвол юу ч хийхгүй)
  const mine = (b) => { if (!t || !b.parent || b.userData.dead || !G.play()) return; want = b; const c = b.userData.cell, my = K.gen;
    H.goNear(c, () => { if (K.gen !== my || want !== b || !b.parent || b.userData.dead) return; want = null; H.strike(c, () => hitBlock(b, my)); }, { force: true }); };
  const live = () => blocks.filter((b) => b.parent && !b.userData.dead);
  const M = {
    key: "abv.letter", levels: LLV.length, path,
    title: "Баатрын шоон арал — үсгэн шоо цуглуулах",
    goal: "Шоон арал дээрээс <b>зорилтот үсэгтэй шоог</b> олж цуглуулна: эхний товшилтоор шоо сэрж гэрэлтэнэ, дахин товшиход бэлэг шиг задарч 🧺 сагсанд орно. Эгшиг — <b style=\"color:#ef3f4f\">улаан</b>, гийгүүлэгч — <b style=\"color:#2f78ea\">цэнхэр</b>, тэмдэг — саарал. Дараа нь андуурагддаг үсэг (О/Ө, У/Ү, Ш/Щ), үгэн доторх үсэг, том ба жижиг үсэг, зургийн эхний авиа нэмэгдэнэ.",
    steps: ["Самбарын үсэг эсвэл зургийг хараад авиаг нь дуудаарай", "Тэр үсэгтэй шоог товш — Баатар очиход шоо сэрж гэрэлтэнэ", "Дахин товшвол шоо бэлэг шиг задарч сагсанд орно — 5 шоо цуглуул", "Арлыг ↺ ↻ товчоор эргүүлж ар талыг нь харж болно"],
    theory: "<b>Synthetic phonics + тоглоомоор суралцах.</b> Хүүхэд үсгийг хайж, дуудаж, «сэрээж» цуглуулах нь анхаарлыг удаан барина. Үсгийг китийн авиа заах дарааллаар (АМНСЭ → ОУЛРТ …) 7 бүлэгт хувааж, 4–6-р үед андуурагддаг хосыг, 7-р үед үгэн доторх үсгийг (ы, ь, ъ үгийн эхэнд ордоггүй), 8-р үед том, жижиг хэлбэр нь ялгаатай үсгийн харгалзааг, 9-р үед зургийн эхний авиаг (phonemic awareness) нэмсэн. Бүтэлгүйтэл байхгүй: 2 алдсаны дараа зөв шоог сумаар заана.<br><small>Гараас 1–9 товчоор шоо сонгож, ← → сумаар арлыг эргүүлнэ.</small>",
    chips: (lv) => { const L0 = LLV[lv - 1]; return L0.k === "case" ? [...CASE].slice(0, 6).map((c) => c + lc(c)) : L0.g >= 0 ? [...GROUPS[L0.g]].map((c) => (L0.k === "in" ? lc(c) : c)) : []; },
    lvName: (n) => { const L0 = LLV[n - 1]; return n + "-р үе · " + (L0.k === "in" ? "үгэн доторх үсэг" : L0.k === "case" ? "том, жижиг үсэг" : L0.g >= 0 ? GROUPS[L0.g] : "зураг"); },
    gen(lv) { const L0 = LLV[lv - 1], fill = (ch, ds, pool) => { for (const c of shuffle(pool)) { if (ds.length >= L0.n - 1) break; if (c !== ch && !ds.includes(c)) ds.push(c); } return shuffle([ch, ...ds]); };
      // зургийг өөр нэрээр нэрлэж болох эхний үсгийг (👕 цамц → Ц, 🐫 ботго → Б, 🐆 бар → Б) буруу хариулт болгохгүй
      if (L0.k === "pic") return pickN(PICS, 5).map((ch) => { const alt = picOf(ch).a.map((w) => w[0]);
        return { ch, show: "pic", opts: fill(ch, [], [...ALLCH].filter((c) => !alt.includes(lc(c)) && !"ЪЬЫЙЩ".includes(c))) }; });
      if (L0.k === "case") return pickN([...CASE], 5).map((ch) => ({ ch, show: "lower", opts: fill(ch, TWIN[ch] ? [TWIN[ch]] : [], [...CASE]) }));
      if (L0.k === "in") return shuffle(INW).map((ch) => ({ ch, show: "in", opts: fill(ch, TWIN[ch] ? [TWIN[ch]] : [], [...GROUPS[6]]) }));
      const seen = GROUPS.slice(0, L0.g + 1).join("");
      return shuffle([...GROUPS[L0.g]]).map((ch) => ({ ch, show: "up", opts: fill(ch, L0.k !== "find" && TWIN[ch] ? [TWIN[ch]] : [], [...(L0.g === 0 ? GROUPS[0] : seen)]) })); },
    // хамтрагчаас ирсэн snapshot-ийн даалгаврыг шалгана: зөвхөн цагаан толгойн үсэг, 2–6 сонголт, төрөл бүрт зохих үсэг
    check(tk) { const isCh = (c) => typeof c === "string" && c.length === 1 && ALLCH.includes(c);
      if (!tk || typeof tk !== "object" || !isCh(tk.ch) || !["up", "lower", "pic", "in"].includes(tk.show)) return null;
      if ((tk.show === "pic" && !PICS.includes(tk.ch)) || (tk.show === "in" && !INW.includes(tk.ch)) || (tk.show === "lower" && !CASE.includes(tk.ch))) return null;
      if (!Array.isArray(tk.opts) || tk.opts.length < 2 || tk.opts.length > 6 || !tk.opts.every(isCh) || !tk.opts.includes(tk.ch) || new Set(tk.opts).size !== tk.opts.length) return null;
      return { ch: tk.ch, show: tk.show, opts: tk.opts.slice() }; },
    label: (tk) => (tk.show === "lower" ? lc(tk.ch) + " → " + tk.ch : tk.ch),
    build(tk, S) {
      if (S.lv !== lastLv) { lastLv = S.lv; W.mood(LMOOD.letter[S.lv - 1] || "morning", 1.4); }
      H.stop(); H.dropCargo(); t = tk; want = null; basket = S.i; // сагс: энэ үед цуглуулсан шоо
      W.cells.forEach((c) => { if (c.occ === 1 || c.occ?.userData?.ch) c.occ = null; }); blocks = [];
      const cs = spots(W, t.opts.length, "fdexkp"); // үсгийн горимд тавцан ч чөлөөт газар
      t.opts.forEach((ch, k) => { const c = cs[k]; if (!c) return; const b = W.toy(disp(ch)); b.position.set(c.x, c.h, c.z); b.rotation.y = W.faceYaw(); K.tg.add(b); c.occ = b;
        Object.assign(b.userData, { ch, cell: c, hits: 0, ent: { kind: "letter", b }, pick: () => mine(b) });
        W.drop(b, c.h, null, 5, 0.15 + k * 0.13);
        K.live(b, (dt) => { b.rotation.y += wrapA(W.faceYaw() - b.rotation.y) * (1 - Math.exp(-dt * 6)); });
        blocks.push(b); });
      hb = nearAny(H.cell, cs.filter(Boolean), 2) ? H.box() : null; // Баатар ойрхон бол камерт багтаана
      cardUpd(); K.later(0.9, () => K.say(M.say()));
    },
    tap(e) { if (e.kind === "letter") { mine(e.b); return true; } return false; },
    say: () => (t ? sayOf(t) : ""),
    cue: () => (t ? (t.show === "pic" ? picOf(t.ch).w + " — эхний авиа: " + sndOf(t.ch) : t.show === "lower" ? lc(t.ch) + " → " + t.ch : t.show === "in" ? KW[t.ch].w + " — «" + lc(t.ch) + "»" : t.ch + " — " + sndOf(t.ch)) : ""),
    hint(n) { if (!t) return; const b = live().find((o) => o.userData.ch === t.ch); const g = W.card.querySelector(".abv-g");
      if (g) { g.classList.remove("pop"); void g.offsetWidth; g.classList.add("pop"); }
      if (n <= 1) { X.note(t.show === "pic" ? `💡 Зургийг нэрлээд эхний авиаг сонс: ${picOf(t.ch).w} — ${sndOf(t.ch)}…` : t.show === "lower" ? `💡 «${lc(t.ch)}» үсгийн том хэлбэр нь ямар билээ? Шоонуудаас хай`
          : t.show === "in" ? `💡 «${KW[t.ch].w}» гэдэг үгийн шар үсгийг шоонуудаас хай` : `💡 Шоонуудыг анхааралтай хараад «${t.ch}» үсгийг хай`); K.say(M.say()); }
      else if (b) { const c = b.userData.cell; W.mark([[c.x, c.h + 0.62, c.z]]); K.glow(b, true); W.bnc(b, 0.35); X.note("💡 Сумтай шоог товшоорой"); } },
    autoHint: () => M.hint(2),
    solve() { const b = live().find((o) => o.userData.ch === t?.ch); if (b) { hitBlock(b); hitBlock(b); } },
    solveStep() { const b = live().find((o) => o.userData.ch === t?.ch); if (b) hitBlock(b); },
    keys: () => live().sort((a, b) => (W.scr(a)?.x || 0) - (W.scr(b)?.x || 0)),
    targets: () => live().map((b) => Object.assign({ name: disp(b.userData.ch), ok: b.userData.ch === t?.ch, hits: b.userData.hits, cell: [b.userData.cell.i, b.userData.cell.j] }, W.scr(b))),
    // камерын идэвхтэй хэсэг (утсанд): энэ даалгаврын шоонуудын нүд (задарсан ч даалгавар дуустал тогтвортой), ойрхон бол Баатрын гэр
    focus: () => { const o = blocks.filter((b) => b.userData.cell).map((b) => { const c = b.userData.cell; return { x: c.x, z: c.z, y0: c.h, y1: c.h + 0.95, rx: 0.5, rz: 0.5 }; });
      if (o.length && hb) o.push(hb); return o; },
    reads: () => [["Сагсанд", basket + " шоо"]],
    finish() { t = null; W.cardSet(); },
    get starAt() { const g = W.tgt || [0, 1, 0]; return [g[0], g[1] + 1.6, g[2] + 0.6]; },
  };
  const G = game(X, K, M); attach(W, H, G, M);
  return G.inst;
};
/* ======================= word — Үгээр барих ======================= */
P.word = (X, sub, K) => {
  const { W, H } = setup(X, K, "word"), T = X.T, path = Array(6).fill([0, 0, 0]);
  if (W.sign) W.sign.set("🧱 Үг");
  const pad = W.feat("p").sort((a, b) => a.x - b.x), padX = (pad[0].x + pad[pad.length - 1].x) / 2, padZ = pad[0].z, padY = pad[0].h;
  const carryPos = H.carryAt(0); // Баатрын малгайн орой дээр
  let t = null, pieces = [], slots = [], sx = [], slotCell = [], sc = 1, claimed = 0, placed = 0, queue = [], fetching = null, done = false, lastLv = 0, hb = null;
  const widthOf = (p) => ([...p].length <= 1 ? 0.86 : clamp(0.36 + 0.21 * [...p].length, 0.86, W.P0 ? 1.34 : 1.62)); // босоо утсанд захын нүднээс халихгүй
  const cardSlots = () => [...W.card.querySelectorAll(".abv-sl")];
  // самбар: зураг · [үе][үе][үе] · (5-р үед) тайлбар үг — «[гү|зээлз|гэ|нэ|тэй] бялуу»
  const cardUpd = () => { if (!t) { W.cardSet(); return; } const w = el("span", "abv-w");
    t.parts.forEach((p, k) => { const s = el("span", "abv-sl" + (k < placed ? " on" : "")); if (k < placed) s.append(wordEl(p)); w.append(s); });
    w.setAttribute("aria-label", "Үг: " + t.parts.slice(0, placed).join("-")); const nodes = [picEl(K, t.e)];
    if (t.cap) { const [a, b] = t.cap.split("…").map((x) => x.trim()), wc = el("span", "abv-wc"); if (a) wc.append(el("span", "abv-cap", a)); wc.append(w); if (b) wc.append(el("span", "abv-cap", b)); nodes.push(wc); }
    else nodes.push(w);
    W.cardSet(...nodes); };
  const cardHl = (k) => cardSlots().forEach((s, i) => s.classList.toggle("hl", k < 0 || i === k));
  const pick = (b) => {
    if (!t || done || !b.parent || !G.play()) return;
    if (b.userData.claimed) { if (b.userData.inSlot) { W.bnc(b, 0.2, 0.3); K.say(b.userData.txt); } return; } // тавьсан шоог товшвол үеэ дуудна
    if (b.userData.txt !== t.parts[claimed]) { G.bad(W.shk(b), `Энэ «${b.userData.txt}» байна — үгийг эхнээс нь удаан уншаарай 🙂`); return; }
    b.userData.claimed = true; b.userData.slot = claimed++; K.glow(b, true); sfx("blip"); queue.push(b); pump();
  };
  // Баатар дараалсан шоонуудыг нэг нэгээр нь авчирна; даалгавар солигдвол (K.gen) хуучин дуудлагууд юу ч хийхгүй
  const pump = () => { if (fetching || done || !queue.length) return; const b = queue.shift(), my = K.gen; fetching = b;
    H.goNear(b.userData.cell, () => { if (K.gen !== my || fetching !== b || b.userData.inSlot || !b.parent) return;
      if (b.userData.cell && b.userData.cell.occ === b) b.userData.cell.occ = null; K.glow(b, false); H.rig.attach(b); b.userData.carried = true; b.userData.cargo = true; tone([[520, 0.06, "triangle", 0.07], [780, 0.08, "triangle", 0.06]]);
      const p0 = b.position.clone(), s0 = b.scale.x, q0 = b.quaternion.clone(), qi = new T.Quaternion();
      K.tween(0.3, (k) => { if (!b.userData.carried) return; b.position.lerpVectors(p0, carryPos, ease(k)); b.position.y += Math.sin(Math.PI * k) * 0.35; b.scale.setScalar(lerp(s0, 0.5, k)); b.quaternion.copy(q0).slerp(qi, k); });
      H.goNear(slotCell[b.userData.slot], () => { if (K.gen !== my || fetching !== b) return; fetching = null; dropIn(b, false); pump(); }, { force: true }); }, { force: true }); };
  const dropIn = (b, instant) => { if (b.userData.inSlot || !b.parent) return; const k = b.userData.slot, my = K.gen; K.tg.attach(b); b.userData.carried = false; b.userData.cargo = false; b.userData.inSlot = true;
    if (b.userData.cell && b.userData.cell.occ === b) b.userData.cell.occ = null;
    if (b.userData.hit) b.userData.hit.visible = false; // тавцан дээрх шооны өргөн «товших хайрцаг» ард нь буй шоог халхлахгүй
    const to = [sx[k], padY + 0.06, padZ];
    if (instant) { b.position.set(to[0], to[1], to[2]); b.scale.setScalar(sc); b.rotation.set(0, 0, 0); }
    else { const s0 = b.scale.x, r0 = b.rotation.y; K.fly(b, to, 0.42, 0.9, () => { if (K.gen !== my) return; W.dust(to[0], to[1], to[2], 8, 0.6); W.thud(); W.bnc(b, 0.12, 0.25); });
      K.tween(0.42, (q) => { b.scale.setScalar(lerp(s0, sc, q)); b.rotation.set(0, lerp(r0, 0, q), 0); }); }
    placed++; K.glow(slots[k], false); if (slots[k + 1]) K.glow(slots[k + 1], true); cardUpd(); tone([[660 + placed * 90, 0.1]]); X.step(0);
    if (placed >= t.parts.length) complete(); };
  // шоонууд вокселууд болон задарч, үндсэн үгийн шоон дүрсийг бүтээнэ → чөлөөт талбай руу нисэж очно (W.mg-д — дараагийн даалгаварт ч үлдэнэ)
  const transform = (ord, base) => {
    const g = W.model(base); g.position.set(padX, padY + 0.06, padZ); W.mg.add(g); g.updateMatrixWorld(true);
    const pts = ord.map((b) => g.worldToLocal(W.wpos(b, 0.4))), tmp = new T.Vector3();
    ord.forEach((b) => { const s0 = b.scale.x; K.tween(0.45, (q) => b.scale.setScalar(Math.max(0.001, s0 * (1 - q))), () => { b.visible = false; }); });
    W.popSnd(); K.fx.sparkle(W.wpos(g, 0.4), 16, "#fff3b0", 1);
    W.assemble(g, () => { const p = pts[(Math.random() * pts.length) | 0]; return tmp.set(p.x + (Math.random() - 0.5) * 0.7, p.y + (Math.random() - 0.5) * 0.5, p.z + (Math.random() - 0.5) * 0.5); }, 1.5, () => {
      if (!g.parent) return; K.fx.sparkle(W.wpos(g, 0.6), 20, "#fff3b0", 0.7); sfx("star"); W.bnc(g, 0.3, 0.45);
      const lot = W.freeLot(); if (!lot) { W.trashModel(g); return; } W.placeModel(g, lot);
      K.tween(0.55, () => {}, () => g.parent && K.fly(g, [lot.x, lot.h + 0.07, lot.z], 0.85, 1.8, () => { W.dust(lot.x, lot.h + 0.07, lot.z, 10, 0.7); W.thud(); W.bnc(g, 0.2, 0.35); })); });
  };
  const complete = () => { if (done) return; const n = t.parts.length, base = t.b, say = phrase(t), step = 0.5, tA = 0.3 + n * step + 0.5, my = K.gen;
    const ord = pieces.filter((b) => b.userData.inSlot).sort((a, b) => a.userData.slot - b.userData.slot);
    const mk = new T.Object3D(); mk.position.set(padX, padY + 0.5, padZ); K.tg.add(mk);
    if (!G.ok(t.parts.join("-"), say, tA + 2.9, mk)) { K.trash(mk); return; }
    done = true; vstore.add(base); // хадгалах, арал дээр үлдэх нь үндсэн үг (гүзээлзгэнэтэй → бялуу)
    ord.forEach((b, k) => K.later(0.3 + k * step, () => { W.bnc(b, 0.45, 0.38); K.glow(b, true); tone([[520 + k * 70, 0.12, "triangle", 0.07]]); cardHl(k); K.later(0.42, () => K.glow(b, false)); }));
    K.later(0.3 + n * step, () => { cardHl(-1); K.say(say); });
    // хувиралт: даалгавар солигдсон бол (🔄, хамтрагч) шоонууд аль хэдийн цэвэрлэгдсэн — дүрсийг шууд талбайд ургуулна
    K.tween(tA, () => {}, () => { if (K.gen === my) transform(ord, base); else if (W.isl.parent) W.addModel(base); }); };
  const nextPiece = () => pieces.find((p) => !p.userData.claimed && p.userData.txt === t.parts[claimed]);
  const placeNow = () => { if (!t || done) return false; const k = placed; let b = pieces.find((p) => p.userData.slot === k && !p.userData.inSlot);
    if (!b) { b = pieces.find((p) => !p.userData.claimed && p.userData.txt === t.parts[k]); if (!b) return false; b.userData.claimed = true; b.userData.slot = k; claimed = Math.max(claimed, k + 1); }
    queue = queue.filter((q) => q !== b); if (fetching === b) { fetching = null; H.stop(); } K.glow(b, false); dropIn(b, true); return true; };
  const M = {
    key: "abv.word", levels: WLV.length, path,
    title: "Баатрын шоон арал — үгээр барих",
    goal: "Зургийн нэрийг <b>үе үеэр нь</b> (эхний үед үсгээр) дарааллаар нь сонгож тавцан дээр барина. Үг бүрэн болоход шоонууд тэр зүйлийн <b>шоон дүрс</b> болон хувирч, арал дээр үлдэнэ. Сүүлийн үед нөхцөл залгасан үгийг хэллэг дотор нь уншина.",
    steps: ["Самбарын зургийг хараад нэрийг нь хэлээрэй", "Эхний үетэй шоог товш — Баатар авчирч тавцанд тавина", "Дараагийн үеүдийг дарааллаар нь товшиж үгийг бүрдүүл", "Үгээ алгадаж уншаад шинэ дүрсээ арал дээрээс хараарай"],
    theory: "<b>Үеэр нийлүүлэх (blending) + Montessori «хөдөлгөөнт цагаан толгой».</b> Хүүхэд үгийг үе бүрээр нь гараараа «барьж», дараа нь алгадаж уншина — авиа, үсэг, хөдөлгөөн гурвыг холбоно. 1-р үед нэг үетэй үгийг үсгээр, 2–4-р үед 2–4 үетэй үгийг үеэр, 5-р үед нэг нөхцөл залгасан үгийг («гүзээлзгэнэтэй бялуу») хэллэг дотор нь барина. Бүтээсэн зүйл бүр (үндсэн үгээрээ) арал дээр үлдэж, бусад тоглоомд ч харагдана — хүүхдийн «өөрийн ертөнц» өснө.<br><small>Гараас 1–9 товчоор шоо сонгоно. Хадгалалт: зөвхөн энэ төхөөрөмжид (localStorage).</small>",
    chips: (lv) => WLV[lv - 1].slice(0, 6).map((o) => o.e).filter((e) => e[0] !== "#"),
    lvName: (n) => n + "-р үе · " + (n === 1 ? "үсгээр" : n === WLV.length ? "нөхцөлтэй үг" : n + " үетэй үг"),
    gen: (lv) => pickN(WLV[lv - 1], 5).map((o) => ({ w: o.w, parts: o.parts.slice(), e: o.e, cap: o.cap, b: o.b })),
    check(tk) { const o = tk && typeof tk.w === "string" ? WORDS.get(tk.w) : null; return o ? { w: o.w, parts: o.parts.slice(), e: o.e, cap: o.cap, b: o.b } : null; }, // зөвхөн мэдэгдэх үг
    label: (tk) => tk.parts.join("-"),
    build(tk, S) {
      if (S.lv !== lastLv) { lastLv = S.lv; W.mood(LMOOD.word[S.lv - 1] || "morning", 1.4); }
      H.stop(); H.dropCargo(); // өмнөх даалгаврын Баатрын малгай дээрх шоо (K.tg-д биш) — хаяна
      t = tk; pieces = []; slots = []; claimed = 0; placed = 0; queue = []; fetching = null; done = false; W.mark([]);
      W.cells.forEach((c) => { if (c.occ === 1 || c.occ?.userData?.txt != null) c.occ = null; });
      W.faceGC(new Set(t.parts)); // хуучин үгийн үеийн бичгийн бүтцийг чөлөөлнө
      const n = t.parts.length, ws = t.parts.map(widthOf), tot = ws.reduce((a, b) => a + b, 0) + 0.1 * (n - 1);
      // утсанд (W.tight) урт үгийн нүхнүүдийг жаахан нягт болгоно — тавцан нарийссанаар камер ойртож, шоо ≥ MINPX болно
      sc = Math.min(1, (pad.length - 0.15) / tot, W.tight ? 3.5 / tot : 1); let x = padX - (tot * sc) / 2; sx = ws.map((w) => { const c = x + (w * sc) / 2; x += (w + 0.1) * sc; return c; });
      slotCell = sx.map((cx) => pad.slice().sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx))[0]);
      slots = ws.map((w, k) => { const m = K.own("#fff3d2", { r: 0.9 }), s = new T.Mesh(W.geo, m); s.scale.set(w * sc + 0.05, 0.05, 0.9); s.position.set(sx[k], padY + 0.025, padZ); s.userData.m = m; s.raycast = () => {}; K.tg.add(s); K.glow(s, k === 0); return s; });
      // near — зөвхөн нүхнүүдийн доорх тавцангийн нүд (камер тавцангаас тэр хэсгийг л харуулна)
      const cs = spots(W, n, "fdexk", { need: pad, near: [...new Set(slotCell)], wide: ws.some((w) => w > 0.95) }), order = shuffle(t.parts.map((_, k) => k));
      order.forEach((k, j) => { const c = cs[j]; if (!c) return; const b = W.toy(t.parts[k], { w: ws[k], ci: k + S.lv }); b.position.set(c.x, c.h, c.z); b.rotation.y = W.faceYaw(); K.tg.add(b); c.occ = b;
        Object.assign(b.userData, { cell: c, ent: { kind: "piece", b }, pick: () => pick(b) });
        W.drop(b, c.h, null, 5, 0.15 + j * 0.12);
        K.live(b, (dt) => { if (!b.userData.carried && !b.userData.inSlot) b.rotation.y += wrapA(W.faceYaw() - b.rotation.y) * (1 - Math.exp(-dt * 6)); });
        pieces.push(b); });
      hb = nearAny(H.cell, cs.filter(Boolean).concat(pad), 2) ? H.box() : null;
      cardUpd(); K.later(0.9, () => K.say(phrase(t)));
    },
    // Баатар шоо зөөж байхад газар дарахад замаа алдахгүй; барьсан дүрс, самбарыг дарвал ердийн хариу
    tap(e) { if (e.kind === "piece") { pick(e.b); return true; } if (e.kind === "model" || e.kind === "sign") return false; return !!(fetching || queue.length); },
    say: () => (t ? phrase(t) : ""),
    cue: () => (t ? t.parts.join("-") + (t.cap ? " · " + phrase(t) : "") : ""),
    hint(n) { if (!t || done) return; const b = pieces.find((p) => p.parent && !p.userData.inSlot && (p.userData.slot === placed || (!p.userData.claimed && p.userData.txt === t.parts[claimed])));
      if (n <= 1) { X.note("💡 Үгийг үеэр нь уншъя: " + t.parts.join(" - ")); K.say(t.parts.join(" "), 0.6); cardHl(placed); K.later(1.2, () => cardHl(99)); }
      else if (b) { W.mark([W.local(b, b.userData.carried ? 0.5 : 0.62)]); K.glow(b, true); W.bnc(b, 0.35); X.note(b.userData.carried ? "💡 Баатар зөв шоог авч явж байна — хүлээгээрэй" : "💡 Сумтай шоог товшоорой"); } },
    autoHint: () => M.hint(2),
    solve() { let g = 0; while (t && !done && g++ < 12) if (!placeNow()) break; },
    solveStep() { placeNow(); },
    keys: () => pieces.filter((b) => b.parent && !b.userData.claimed).sort((a, b) => (W.scr(a)?.x || 0) - (W.scr(b)?.x || 0)),
    targets: () => pieces.filter((b) => b.parent && !b.userData.claimed).map((b) => Object.assign({ name: b.userData.txt, ok: !!t && b === nextPiece(), cell: [b.userData.cell.i, b.userData.cell.j] }, W.scr(b))),
    // камерын идэвхтэй хэсэг (утсанд): энэ даалгаврын шоонуудын анхны нүд, тавцан, ойрхон бол Баатар (даалгаврын туршид тогтвортой)
    focus: () => { if (!t) return []; const bx = (c, h) => ({ x: c.x, z: c.z, y0: c.h, y1: c.h + h, rx: 0.5, rz: 0.5 });
      const o = pieces.map((b) => b.userData.cell).filter(Boolean).map((c) => bx(c, 0.95));
      const half = (sx[sx.length - 1] - sx[0]) / 2 + (widthOf(t.parts[t.parts.length - 1]) * sc) / 2 + 0.05; // тавцангаас зөвхөн нүхнүүдийн эзлэх хэсэг
      o.push({ x: padX, z: padZ, y0: padY, y1: padY + 0.9, rx: Math.max(0.5, half), rz: 0.48 }); if (hb) o.push(hb); return o; },
    snap: () => ({ p: placed }),
    load(st) { const k = clamp(+st?.p || 0, 0, t ? t.parts.length - 1 : 0); for (let i = 0; i < k; i++) placeNow(); },
    reads: () => [["Барьсан дүрс", String(vstore.get().length)]],
    finish() { t = null; W.cardSet(); },
    get starAt() { const g = W.tgt || [0, 1, 0]; return [g[0], g[1] + 1.6, g[2] + 0.6]; },
  };
  const G = game(X, K, M); attach(W, H, G, M);
  return G.inst;
};
/* ======================= амьд объектууд: гэрийн хаалга, гал, шувуу, загас (бүх горимд) ======================= */
function props(W) {
  const { X, K, T } = W, box = (par, sx, sy, sz, hex, x, y, z, o) => { const m = new T.Mesh(W.geo, o || K.m(hex, { r: 0.7, vc: true })); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; par.add(m); return m; };
  if (W.ger) { const { x, z, y } = W.ger, hinge = new T.Group(); hinge.position.set(x - 0.24, y, z + 0.84); W.isl.add(hinge);
    const dm = K.own("#ff8a3d", { r: 0.6, vc: true }), d = new T.Mesh(K.toyGeo(0.48, 0.64, 0.06, 0.08), dm); d.position.set(0.24, 0, 0); d.castShadow = true; hinge.add(d);
    box(hinge, 0.3, 0.05, 0.02, "#ffd23f", 0.24, 0.48, 0.035); box(hinge, 0.3, 0.05, 0.02, "#ffd23f", 0.24, 0.16, 0.035); box(hinge, 0.05, 0.05, 0.04, "#ffe9a3", 0.42, 0.32, 0.04);
    const inM = new T.MeshBasicMaterial({ color: X.col("#ffcf6b"), transparent: true, opacity: 0, toneMapped: false }); W.res.push(inM);
    const glowIn = new T.Mesh(K.geo("din", () => new T.PlaneGeometry(0.46, 0.62)), inM); glowIn.position.set(x, y + 0.32, z + 0.813); glowIn.raycast = () => {}; W.isl.add(glowIn);
    hinge.userData.ent = { kind: "door", cell: W.ger.cells[0] }; hinge.userData.pick = () => {}; hinge.userData.m = dm;
    const fr = W.ger.cells.filter((c) => c.j === Math.max(...W.ger.cells.map((q) => q.j))).map((c) => W.at(c.i, c.j + 1)).filter(W.walk); W.ger.front = fr.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0] || W.ger.cells[0];
    let tw = null; W.door = { g: hinge, open: false, set(on, now) { this.open = on; if (tw) { const i = X._anims.indexOf(tw); if (i >= 0) X._anims.splice(i, 1); tw = null; }
      const a0 = hinge.rotation.y, a1 = on ? -1.95 : 0, o0 = inM.opacity, o1 = on ? 0.95 : 0; if (now) { hinge.rotation.y = a1; inM.opacity = o1; return; }
      tw = K.tween(0.7, (k) => { hinge.rotation.y = lerp(a0, a1, K.back(k)); inM.opacity = lerp(o0, o1, k); }, () => { tw = null; }); if (on) tone([[300, 0.1, "triangle", 0.08], [420, 0.12, "triangle", 0.07]]); } };
  }
  const fc = W.feat("c")[0];
  if (fc) { const fg = new T.Group(); fg.position.set(fc.x, fc.h + 0.12, fc.z); W.isl.add(fg); const inner = new T.Group(); fg.add(inner);
    const fl = [["#ff7a2e", 0.32, 0], ["#ffaa2e", 0.24, 0.13], ["#ffe066", 0.14, 0.28]].map(([c, s, y], i) => { const m = box(inner, s, s, s, c, 0, y + s / 2, 0, K.m(c, { basic: true })); return { m, s, y, i }; });
    const emb = [0, 1, 2].map((i) => box(inner, 0.05, 0.05, 0.05, "#ffd23f", 0, 0, 0, K.m("#ffd23f", { basic: true })));
    fg.traverse((q) => { q.castShadow = false; }); fg.userData.ent = { kind: "fire", cell: fc }; fg.userData.pick = () => {};
    let lv = 1, ftw = null; W.fire = { g: fg, lit: true, set(on, now) { this.lit = on; if (ftw) { const i = X._anims.indexOf(ftw); if (i >= 0) X._anims.splice(i, 1); ftw = null; } // өмнөх асаалт/унтраалт тасарна
      const a = lv, b = on ? 1 : 0; if (now) { lv = b; return; } ftw = K.tween(0.6, (k) => { lv = lerp(a, b, K.back(k)); }, () => { ftw = null; }); if (on) { tone([[200, 0.15, "sawtooth", 0.04], [260, 0.2, "triangle", 0.06]]); K.fx.sparkle(W.wpos(fg, 0.4), 18, "#ffcf6b", 0.4); } } };
    K.live(fg, (dt, t) => { const s = Math.max(0.0001, lv); inner.scale.setScalar(s);
      fl.forEach((f) => { const k = 1 + Math.sin(t * 12 + f.i * 2) * 0.12; f.m.scale.set(f.s * k, f.s * (1 + Math.sin(t * 9 + f.i) * 0.22), f.s * k); f.m.rotation.y = t * (1 + f.i * 0.6); });
      emb.forEach((m, i) => { const q = (t * 0.7 + i / 3) % 1; m.position.set(Math.sin(i * 2.1 + t) * 0.12, 0.2 + q * 0.7, Math.cos(i * 1.7 + t) * 0.12); m.scale.setScalar(0.05 * (1 - q)); }); });
  }
  const bc = W.feat("b")[0];
  if (bc) { const bg = new T.Group(), bd = new T.Group(); bg.add(bd); W.isl.add(bg); const home = [bc.x, bc.h + 1.07, bc.z];
    const bm = K.own("#5aa9ff", { r: 0.5, vc: true }); box(bd, 0.24, 0.2, 0.3, "", 0, 0.12, 0, bm); box(bd, 0.18, 0.1, 0.2, "#bfe4ff", 0, 0.07, 0.03);
    const head = new T.Group(); head.position.set(0, 0.25, 0.1); bd.add(head); box(head, 0.18, 0.17, 0.17, "", 0, 0.05, 0, bm); box(head, 0.07, 0.05, 0.08, "#ff9f43", 0, 0.03, 0.12);
    [-1, 1].forEach((s) => box(head, 0.035, 0.045, 0.02, PAL.eye, s * 0.055, 0.08, 0.085)); box(head, 0.05, 0.06, 0.08, "#2f6fd6", 0, 0.16, -0.02);
    const wings = [-1, 1].map((s) => { const p = new T.Group(); p.position.set(s * 0.12, 0.17, 0); bd.add(p); box(p, 0.04, 0.14, 0.22, "#2f6fd6", s * 0.02, -0.05, 0); return p; });
    box(bd, 0.12, 0.05, 0.12, "#2f6fd6", 0, 0.16, -0.18); [-1, 1].forEach((s) => box(bd, 0.03, 0.05, 0.03, "#ff9f43", s * 0.05, 0.0, 0.02));
    bg.position.set(...home); bg.userData.ent = { kind: "bird", cell: bc }; bg.userData.pick = () => {}; bg.userData.m = bm;
    let fly = 0, peck = 0, hopT = 2, ftw = null;
    const stopFly = () => { if (ftw) { const i = X._anims.indexOf(ftw); if (i >= 0) X._anims.splice(i, 1); ftw = null; } fly = 0; };
    W.bird = { g: bg, home, at: "home",
      fly(to, done, now) { stopFly(); const a = bg.position.clone(), b = new T.Vector3(to[0], to[1], to[2]); bg.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); this.at = to;
        if (now) { bg.position.copy(b); done?.(); return; } fly = 1; tone([[900, 0.05, "sine", 0.05], [1200, 0.06, "sine", 0.05]]);
        ftw = K.tween(1.1, (k) => { bg.position.lerpVectors(a, b, ease(k)); bg.position.y += Math.sin(Math.PI * k) * 1.4; }, () => { ftw = null; fly = 0; bg.rotation.y = 0; W.dust(b.x, b.y, b.z, 5, 0.3); done?.(); }); },
      // reset — нислэгийг тасалж (done дуудагдахгүй) үүрэндээ буцаана
      reset() { stopFly(); peck = 0; bg.position.set(...home); bg.rotation.y = 0; this.at = "home"; },
      peck() { peck = 1.4; tone([[1500, 0.04, "sine", 0.05], [1700, 0.04, "sine", 0.05], [1500, 0.04, "sine", 0.05]]); } };
    K.live(bg, (dt, t) => { const f = fly ? Math.sin(t * 30) * 0.9 : peck > 0 ? 0.2 : Math.sin(t * 2) * 0.05; wings[0].rotation.z = f; wings[1].rotation.z = -f;
      if (peck > 0) { peck -= dt; head.rotation.x = Math.abs(Math.sin(peck * 11)) * 0.7; } else head.rotation.x = Math.sin(t * 1.3) * 0.08;
      if (!fly) { hopT -= dt; if (hopT < 0) { hopT = 2 + Math.random() * 3; K.bounce(bd, 0.12, 0.3); } } });
  }
  if (W.pond) { const fg = new T.Group(), p = W.pond; W.isl.add(fg); const fm = K.m("#ff9f43", { r: 0.5, vc: true });
    box(fg, 0.09, 0.13, 0.26, "", 0, 0, 0, fm); box(fg, 0.04, 0.12, 0.08, "#e9803a", 0, 0, -0.16); box(fg, 0.1, 0.03, 0.06, "#ffffff", 0, 0, 0.02); [-1, 1].forEach((s) => box(fg, 0.012, 0.03, 0.03, PAL.eye, s * 0.048, 0.03, 0.09));
    fg.traverse((q) => { q.raycast = () => {}; }); let jump = -1, ang = 0; const r = Math.min(p.w, p.d) * 0.28;
    W.fish = { g: fg, jump() { jump = 0; }, reset() { jump = -1; fg.rotation.x = 0; } };
    K.live(fg, (dt, t) => { if (jump >= 0) { jump += dt / 1.1; const k = Math.min(1, jump); fg.position.y = 0.5 + Math.sin(Math.PI * k) * 1.3; fg.rotation.x = -Math.cos(Math.PI * k) * 1.1;
        if (k >= 1) { jump = -1; fg.rotation.x = 0; W.dust(fg.position.x, 0.78, fg.position.z, 10, 0.5); tone([[700, 0.05, "sine", 0.06], [500, 0.08, "sine", 0.05]]); } return; }
      ang += dt * 0.7; fg.position.set(p.x + Math.cos(ang) * r, 0.52 + Math.sin(t * 3) * 0.03, p.z + Math.sin(ang) * r * 0.8); fg.rotation.set(0, -ang, 0); });
  }
}

/* ======================= sent — Өгүүлбэрээр амилуулах ======================= */
P.sent = (X, sub, K) => {
  const { W, H } = setup(X, K, "sent"), T = X.T, path = Array(6).fill([0, 0, 0]);
  let s = null, tk = null, toks = [], cur = [], line = "", chipsEl = null, order = [], got = 0, phase = "act", cnt = 0, busyAct = false, lastLv = 0, levelMood = "morning", sunP = null, readT = 0, fcache = null;
  const cubes = [], plants = [];
  const soils = () => W.cells.filter((c) => c.f && "dex".includes(c.f));
  // «гэрийн дэргэд», «нуурын эрэг дээр» — гэр/усны аль нэг нүднээс 8 чиглэлд 1 нүд (булангаар ч болно)
  const nearOk = (c) => (s.x === "ger" ? !!W.ger && W.ger.cells.some((q) => cheb(c, q) <= 1) : s.x === "pond" ? !!W.pond && W.pond.cells.some((q) => cheb(c, q) <= 1) : true);
  const ICON = { plant: (a) => (a === "tree" ? "🌳" : "🌸"), take: () => "🧊" };
  // ---- HUD: өгүүлбэр (үг бүр тусдаа), тоолуур ----
  const sEl = () => W.card.querySelector(".abv-s");
  const cardUpd = () => { if (!s) { W.cardSet(); return; } const box = el("span", "abv-s"); box.setAttribute("aria-label", phase === "order" ? cur.join(" ") : line);
    if (phase === "order") toks.forEach((_, i) => box.append(i < got ? wordEl(cur[i]) : el("span", "gap" + (i === got ? " cur" : ""))));
    else toks.forEach((w) => box.append(wordEl(w)));
    const nodes = [box]; if ((s.v === "plant" || s.v === "take") && s.n > 1 && phase === "act") nodes.push(el("span", "abv-n", (ICON[s.v](s.a)) + " " + cnt + "/" + s.n));
    W.cardSet(...nodes); signUpd(); };
  const signUpd = () => { if (!W.sign || !s) return; W.sign.set((c, Wc, Hc) => { const txt = phase === "order" ? toks.map((_, i) => (i < got ? cur[i] : "…")).join(" ") : line; K.txt(c, txt, Wc / 2, Hc * 0.53, Hc * 0.42, "#7a3f14", "center", 800, Wc * 0.9); }); };
  const read = (voice = true) => { const box = sEl(); if (!box) return; const sp = [...box.children]; readT++; const my = readT;
    sp.forEach((e, i) => K.later(0.25 + i * 0.55, () => { if (my !== readT) return; sp.forEach((q) => q.classList.remove("hl")); e.classList.add("hl"); }));
    K.later(0.25 + sp.length * 0.55, () => { if (my === readT) sp.forEach((q) => q.classList.remove("hl")); }); if (voice) K.say(line, 0.8); };
  // ---- үгсийг эрэмбэлэх (5-р үе): цэг, том үсэг харагдана; утга нь хэвээр үлдэх өөр дарааллыг (s.alt) мөн зөв гэж үзнэ ----
  const nextOk = () => { const out = new Set(); for (const q of [s.s, ...(s.alt || [])].map((x) => x.split(" "))) if (q.length === toks.length && cur.every((w, k) => q[k] === w)) out.add(q[cur.length]); return out; };
  const usedChip = (k) => !!chipsEl?.querySelector(`[data-i="${k}"]`)?.classList.contains("used");
  const chipsShow = () => { chipsEl?.remove(); chipsEl = null; if (phase !== "order" || !W.hudRoot) return;
    chipsEl = el("div", "abv-chips"); chipsEl.setAttribute("role", "group"); chipsEl.setAttribute("aria-label", "Үгсийг зөв дарааллаар нь сонго");
    order.forEach((i) => { const b = el("button", "abk-b wide"); b.type = "button"; b.dataset.i = i; b.append(el("span", "", toks[i])); b.setAttribute("aria-label", toks[i]);
      b.addEventListener("click", () => { chipPick(i, b); X.sync(); }); chipsEl.append(b); });
    W.hudRoot.insertBefore(chipsEl, W.hudRoot.querySelector(".abk-ov")); W.refit(); };
  const orderMsg = (w) => (cur.length === 0 && w[0] === w[0].toLowerCase() ? "🔠 Өгүүлбэр том үсгээр эхэлдэг — том үсгээр бичсэн үгийг хайгаарай"
    : /\.$/.test(w) && cur.length < toks.length - 1 ? "⏺ Цэгтэй үг өгүүлбэрийн хамгийн сүүлд ордог" : "📖 Өгүүлбэрийг дахин сонсоод дараагийн үгийг сонгоорой 🙂");
  const chipPick = (i, b) => { if (phase !== "order" || !G.play() || i == null || usedChip(i)) return; b = b || chipsEl?.querySelector(`[data-i="${i}"]`); const w = toks[i];
    if (!nextOk().has(w)) { b?.animate?.([{ transform: "translateX(-7px)" }, { transform: "translateX(7px)" }, { transform: "none" }], { duration: 300 }); G.bad(null, orderMsg(w)); return; }
    if (b) { b.classList.add("used"); b.classList.remove("glow"); } cur.push(w); got = cur.length; tone([[600 + got * 80, 0.1, "triangle", 0.08]]); X.step(0);
    if (got >= toks.length) { phase = "act"; toks = cur.slice(); line = toks.join(" "); chipsEl?.remove(); chipsEl = null; cardUpd(); W.refit(); sfx("ding"); read(); }
    else { cardUpd(); const ne = sEl()?.children[got - 1]; ne?.classList.add("new"); } };
  // ---- ертөнцийн бэлтгэл (даалгавар бүрт) ----
  const sunFace = (awake) => (c, Wc, Hc) => { const g = c.createLinearGradient(0, 0, 0, Hc); g.addColorStop(0, "#fff3a8"); g.addColorStop(1, "#ffcf3a"); c.fillStyle = g; K.rr(c, 4, 4, Wc - 8, Hc - 8, Wc * 0.2); c.fill();
    c.strokeStyle = "#7a4300"; c.lineWidth = Wc * 0.05; c.lineCap = "round";
    [0.32, 0.68].forEach((x) => { c.beginPath(); if (awake) c.arc(Wc * x, Hc * 0.42, Wc * 0.06, 0, TAU); else c.arc(Wc * x, Hc * 0.4, Wc * 0.08, 0.15 * Math.PI, 0.85 * Math.PI); awake ? (c.fillStyle = "#3b2f4a", c.fill()) : c.stroke(); });
    c.beginPath(); c.arc(Wc / 2, Hc * 0.6, Wc * (awake ? 0.14 : 0.06), 0.1 * Math.PI, 0.9 * Math.PI); c.stroke();
    c.fillStyle = "rgba(255,120,120,.45)"; [0.2, 0.8].forEach((x) => { c.beginPath(); c.ellipse(Wc * x, Hc * 0.58, Wc * 0.07, Hc * 0.045, 0, 0, TAU); c.fill(); });
    if (!awake) { c.fillStyle = "#6b70d6"; c.font = `800 ${Hc * 0.16}px ${FONT}`; c.fillText("z", Wc * 0.74, Hc * 0.2); c.font = `800 ${Hc * 0.11}px ${FONT}`; c.fillText("z", Wc * 0.86, Hc * 0.1); } };
  const mkSun = (c) => { const g = new T.Group(); g.position.set(c.x, c.h, c.z); const body = new T.Mesh(K.toyGeo(0.8, 0.8, 0.8, 0.18), K.m("#ffd84d", { basic: true })); g.add(body);
    const face = K.card(0.68, 0.68, sunFace(false), { ppu: 260 }); face.position.set(0, 0.4, 0.41); g.add(face); g.userData.face = face;
    g.userData.ent = { kind: "sunp", cell: c }; g.userData.cell = c; g.userData.pick = () => {}; K.tg.add(g); c.occ = g; W.drop(g, c.h, null, 4, 0.2);
    K.live(g, (dt, t) => { if (!g.userData.up) { g.rotation.y = W.faceYaw() + Math.sin(t * 0.8) * 0.1; g.children[0].scale.setScalar(1 + Math.sin(t * 2) * 0.02); } }); return g; };
  const mkCube = (c, col) => { const g = new T.Group(), m = K.own(CUBEC[col], { r: 0.35, vc: true }), b = new T.Mesh(K.toyGeo(0.6, 0.6, 0.6, 0.16), m); b.castShadow = true; g.add(b);
    const hit = new T.Mesh(K.geo("hitbox", () => new T.BoxGeometry(1, 1, 1)), new T.MeshBasicMaterial({ visible: false })); hit.material.userData.own = true; hit.scale.set(1, 0.9, 1); hit.position.y = 0.45; g.add(hit);
    g.position.set(c.x, c.h, c.z); g.userData = Object.assign(g.userData, { m, col, cell: c, ent: { kind: "cube", color: col, cell: c }, pick: () => {} }); g.userData.ent.obj = g; K.tg.add(g); c.occ = g; cubes.push(g);
    const ph = c.i + c.j; K.live(g, (dt, t) => { if (!g.userData.taken) b.position.y = Math.abs(Math.sin(t * 2 + ph)) * 0.06; }); return g; };
  const plant = (c, kind, now) => { const g = new T.Group(); g.position.set(c.x, c.h, c.z); K.tg.add(g); c.occ = g; plants.push(g);
    g.userData.ent = { kind: "plant", cell: c }; g.userData.pick = () => {}; // тарьсан хөрсийг дахин дарвал — алдаа биш
    const bx = (sx, sy, sz, hex, y, x = 0, z = 0) => { const m = new T.Mesh(W.geo, K.m(hex, { r: 0.75, vc: true })); m.scale.set(sx, sy, sz); m.position.set(x, y, z); m.castShadow = true; g.add(m); };
    if (kind === "tree") { bx(0.16, 0.5, 0.16, "#a8683a", 0.25); bx(0.62, 0.5, 0.62, "#5fbf6a", 0.72); bx(0.38, 0.3, 0.38, "#86d97f", 1.08); bx(0.07, 0.07, 0.05, "#ff5a63", 0.8, 0.2, 0.32); }
    else { const pc = PAL.flower[(c.i + c.j) % PAL.flower.length]; bx(0.06, 0.34, 0.06, "#4f9a3a", 0.17); bx(0.16, 0.05, 0.08, "#6cc36a", 0.14, 0.09); [[0.09, 0], [-0.09, 0], [0, 0.09], [0, -0.09]].forEach(([x, z]) => bx(0.12, 0.1, 0.12, pc, 0.4, x, z)); bx(0.09, 0.09, 0.09, "#ffd84d", 0.42); }
    if (!now) { g.scale.setScalar(0.001); K.grow(g, 1, 0.6); W.dust(c.x, c.h, c.z, 8, 0.5); K.fx.sparkle(W.wpos(g, 0.6), 10, "#d8ffd0", 0.4); tone([[523, 0.08, "triangle", 0.07], [784, 0.12, "triangle", 0.07]]); } return g; };
  // Даалгавар бүрийн эхэнд ертөнцийг бүрэн сэргээнэ: Баатрын малгай дээрх шоо, шувууны нислэг, загасны үсрэлт, хаалга, гал, нар
  const resetWorld = () => {
    H.stop(); H.dropCargo(); cubes.length = 0; plants.length = 0; sunP = null;
    W.cells.forEach((c) => { if (c.occ === 1 || (c.occ && !c.occ.userData?.word)) c.occ = null; });
    W.door?.set(false, true); W.fire?.set(s.v !== "fire", true); W.bird?.reset(); W.fish?.reset();
    const ks = W.feat("k"); if (ks.includes(H.cell)) H.place(W.home);
    // шоо: «… шоог ав» бол тэр өнгийн хэрэгтэй тоо + бусад өнгө; бусад үед 4 өнгө
    // «… шоог ав»: хэрэгтэй өнгийн шоонууд хоорондоо ойр (утсанд камер нэг хэсгийг томруулж харуулна), бусад нүдэнд өөр өнгө
    const all = ["red", "blue", "yellow", "green"], colOf = new Map();
    if (s.v === "take") { const seed = ks[(Math.random() * ks.length) | 0], near = ks.slice().sort((a, b) => cheb(a, seed) - cheb(b, seed)).slice(0, s.n), others = shuffle(all.filter((c) => c !== s.a));
      let oi = 0; ks.forEach((c) => colOf.set(c, near.includes(c) ? s.a : others[oi++ % others.length])); }
    else { const cs = shuffle(all); ks.forEach((c, i) => colOf.set(c, cs[i % cs.length])); }
    ks.forEach((c, i) => { const g = mkCube(c, colOf.get(c)); W.drop(g, c.h, null, 4, 0.1 + i * 0.1); });
    if (s.v === "sun") { const c = spots(W, 1, "f")[0] || spots(W, 1, "fdex")[0]; if (c) sunP = mkSun(c); }
    const want = s.v === "sun" ? "night" : levelMood; if (W.moodName !== want) W.mood(want, 1.2);
  };
  // ---- зөв объект мөн эсэх; хариу үйлдэл ----
  const isTreeE = (e) => e.kind === "tree", isGerE = (e) => e.kind === "ger" || e.kind === "door";
  const valid = (e) => { if (!s || phase !== "act") return false; const a = s.a;
    switch (s.v) {
      case "plant": return e.kind === "cell" && e.cell?.f && "dex".includes(e.cell.f) && !e.cell.occ && nearOk(e.cell);
      case "door": return isGerE(e);
      case "fire": return e.kind === "fire";
      case "fish": return e.kind === "pond";
      case "feed": return e.kind === "bird";
      case "sun": return e.kind === "sunp";
      case "take": return e.kind === "cube" && e.color === a && !!e.obj && !!e.obj.parent && !e.obj.userData.taken;
      case "go": return a === "tree" ? isTreeE(e) : a === "ger" ? isGerE(e) : a === "pond" ? e.kind === "pond" : a === "fire" ? e.kind === "fire" : false;
      case "bird": return a === "tree" ? isTreeE(e) : isGerE(e);
    } return false; };
  // Хүүхдийн барьсан шоон дүрс (үгээр барих горимоос) — төрөл нь таарвал түүнийг ч зөв гэж үзнэ
  const MK = { tree: "tree", ger: "ger", fire: "fire", bird: "bird", swan: "bird", fish: "fish", sun: "sun" };
  const modelOk = (e) => { const k = MK[e.obj?.userData?.key]; if (!k || !s || phase !== "act" || !e.obj.userData.lot) return false;
    switch (s.v) { case "go": return k === s.a; case "door": return k === "ger"; case "fire": return k === "fire"; case "fish": return k === "fish"; case "feed": return k === "bird";
      case "sun": return k === "sun"; case "bird": return k === (s.a === "tree" ? "tree" : "ger"); } return false; };
  const PROPK = ["tree", "ger", "door", "fire", "pond", "bird", "sunp", "cube"];
  const at3 = (x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); K.tg.add(o); return o; };
  // win — зөвхөн эхэлсэн даалгавартаа (my = K.gen) од өгнө
  const win = (o, delay = 2, my) => { if (my != null && my !== K.gen) return; busyAct = false; G.ok(s.s, "✓", delay, o && o.isObject3D ? o : H.g); };
  const react = (e, now) => {
    const c = e.cell, v = s.v, my = K.gen;
    if (v === "plant") { cnt++; plant(c, s.a, now); cardUpd(); if (cnt >= s.n) win(at3(c.x, c.h + 0.8, c.z), 1.8, my); else busyAct = false; return; }
    if (v === "take") { const g = e.obj; if (!g || !g.parent || g.userData.taken) { busyAct = false; return; }
      g.userData.taken = true; if (g.userData.cell && g.userData.cell.occ === g) g.userData.cell.occ = null; K.glow(g, false);
      const fin = () => { if (K.gen !== my || !g.parent) return; H.carryAdd(g); g.scale.setScalar(0.62); K.fx.sparkle(W.wpos(g, 0.3), 10, CUBEC[g.userData.col], 0.4); sfx("coin"); cnt++; cardUpd();
        if (cnt < s.n) { busyAct = false; return; }
        if (s.x === "home" && !now) H.goCell(W.home, () => { if (K.gen !== my) return; H.happy(); win(H.g, 1.6, my); }, { force: true }); else { if (s.x === "home") H.place(W.home); win(H.g, 1.6, my); } };
      if (now) fin(); else { H.rig.attach(g); g.userData.cargo = true; const p0 = g.position.clone(), p1 = H.carryAt(H.carry.length);
        K.tween(0.35, (k) => { if (K.gen !== my) return; g.position.lerpVectors(p0, p1, ease(k)); g.position.y += Math.sin(Math.PI * k) * 0.5; }, () => { H.carry.includes(g) || fin(); }); }
      return; }
    if (v === "door") { W.door.set(true, now); K.fx.sparkle(W.wpos(W.door.g, 0.4), 14, "#ffe9a3", 0.4); win(W.door.g, 2, my); return; }
    if (v === "fire") { W.fire.set(true, now); win(W.fire.g, 2, my); return; }
    if (v === "fish") { W.fish?.jump(); W.dust(W.pond.x, 0.8, W.pond.z, 12, 0.6); K.fx.sparkle(W.wpos(W.pond.mesh, 0.9), 12, "#bff3ff", 0.6); win(W.pond.mesh, 2.2, my); return; }
    if (v === "feed") { W.bird.peck(); const b = W.bird.g; K.fx.sparkle(W.wpos(b, 0.2), 10, "#ffe9a3", 0.3); W.dust(b.position.x, b.position.y + 0.02, b.position.z, 6, 0.25); win(b, 2, my); return; }
    if (v === "sun") { const g = sunP; if (!g) { win(null, 1.5, my); return; } g.userData.up = true; g.userData.face.userData.redraw(sunFace(true)); if (g.userData.cell && g.userData.cell.occ === g) g.userData.cell.occ = null; sfx("star");
      const p0 = g.position.clone(); K.tween(now ? 0.01 : 1.6, (k) => { g.position.set(p0.x, p0.y + ease(k) * 6, p0.z - ease(k) * 3); g.scale.setScalar(1 + k * 0.6); g.rotation.y += 0.05; }, () => { g.visible = false; });
      W.mood(levelMood, now ? 0 : 1.8); K.fx.confetti(W.wpos(g, 1), 30); win(at3(p0.x, p0.y + 1.5, p0.z), 2.2, my); return; }
    if (v === "go") { win(H.g, 1.6, my); H.happy(); return; }
    if (v === "bird") { const to = s.a === "tree" ? [c.x, c.h + 1.95, c.z] : [W.ger.x, W.ger.y + 1.5, W.ger.z];
      if (now) { W.bird.fly(to, null, true); win(W.bird.g, 1.6, my); } else { busyAct = true; W.bird.fly(to, () => { if (K.gen !== my) return; W.bird.peck(); win(W.bird.g, 1.6, my); }); } return; }
  };
  // goAct — Баатар очоод үйлдэнэ; даалгавар солигдвол (🔄, ➡, хамтрагчийн төлөв) хуучин дуудлагууд юу ч хийхгүй
  const goAct = (e) => { busyAct = true; const c = e.cell, v = s.v, my = K.gen;
    if (v === "sun" || v === "bird") { H.wow(); react(e); return; }
    const toGer = v === "door" || (v === "go" && isGerE(e)), o = { slow: s.x === "slow", force: true };
    const after = () => { if (K.gen !== my || !G.play()) return; if (v === "plant" || v === "fire") H.strike(c, () => { if (K.gen === my) react(e); }); else react(e); };
    if (toGer) H.goCell(W.ger.front, after, o); else H.goNear(c, after, o); };
  // барьсан дүрсээр гүйцэтгэх: Баатар талбай руу очиж баярлана; шувуу дүрсийн оройд суух; нар — нойрмог нар сэрнэ
  const modelAct = (e) => { const g = e.obj, lot = g.userData.lot, my = K.gen; busyAct = true;
    if (s.v === "sun") { W.bnc(g, 0.3, 0.45); H.wow(); react({ kind: "sunp", cell: sunP?.userData.cell || lot }); return; }
    if (s.v === "bird") { H.wow(); const top = lot.h + 0.07 + (g.userData.top || 1) * g.scale.y + 0.03;
      W.bird.fly([lot.x, top, lot.z], () => { if (K.gen !== my) return; W.bird.peck(); W.bnc(g, 0.14, 0.3); win(W.bird.g, 1.6, my); }); return; }
    H.goNear(lot, () => { if (K.gen !== my || !G.play()) return; W.bnc(g, 0.35, 0.5); K.fx.sparkle(W.wpos(g, 0.7), 14, "#fff3b0", 0.5); H.happy(); win(g, 1.8, my); }, { slow: s.x === "slow", force: true }); };
  // p — тусламжийн сумны байр, tp — товших цэг (тест, автомат шалгалтад)
  const targetsE = () => { if (!s || phase !== "act") return []; const out = [], push = (e, p, tp) => out.push({ e, p, tp: tp || [p[0], p[1] - 0.6, p[2]] });
    if (s.v === "plant") soils().filter((c) => !c.occ && nearOk(c)).forEach((c) => push({ kind: "cell", cell: c }, [c.x, c.h - 0.2, c.z], [c.x, c.h + 0.03, c.z]));
    if (s.v === "take") cubes.filter((g) => g.parent && !g.userData.taken && g.userData.col === s.a).forEach((g) => push({ kind: "cube", color: g.userData.col, obj: g, cell: g.userData.cell }, [g.position.x, g.position.y + 0.8, g.position.z]));
    const tree = () => W.feat("t").forEach((c) => push({ kind: "tree", cell: c }, [c.x, c.h + 2.1, c.z])), ger = () => W.ger && push({ kind: "door", cell: W.ger.cells[0] }, [W.ger.x, W.ger.y + 1.0, W.ger.z + 0.9]);
    const pond = () => W.pond && push({ kind: "pond", cell: W.pond.cells[0] }, [W.pond.x, 1.3, W.pond.z]), fire = () => W.fire && push({ kind: "fire", cell: W.feat("c")[0] }, [W.fire.g.position.x, W.fire.g.position.y + 0.9, W.fire.g.position.z]);
    if (s.v === "door") ger(); if (s.v === "fire") fire(); if (s.v === "fish") pond();
    if (s.v === "feed" && W.bird) push({ kind: "bird", cell: W.feat("b")[0] }, [W.bird.home[0], W.bird.home[1] + 0.7, W.bird.home[2]]);
    if (s.v === "sun" && sunP) push({ kind: "sunp", cell: sunP.userData.cell }, [sunP.position.x, sunP.position.y + 1.2, sunP.position.z]);
    if (s.v === "go" || s.v === "bird") ({ tree, ger: ger, roof: ger, pond, fire })[s.a]?.();
    return out; };
  const M = {
    key: "abv.sent", levels: SENTS.length + 1, path,
    title: "Баатрын шоон арал — өгүүлбэрээр амилуулах",
    goal: "Самбар дээрх <b>богино өгүүлбэрийг</b> уншаад арал дээр гүйцэтгэнэ: мод, цэцэг тарих, хаалга нээх, гал асаах, шоо авах… Өгүүлбэр 2 үгээс 5 үг хүртэл уртасна. Сүүлийн үед эхлээд <b>үгсийг зөв дараалалд</b> оруулна. Өөрийн барьсан шоон дүрс (мод, гэр, шувуу…) ч тоглоомд оролцоно.",
    steps: ["Өгүүлбэрийг үг үгээр нь уншаарай (🔊 — дахин сонсох)", "Өгүүлбэрт юу хийхийг хэлснийг ол", "Арал дээрх тэр зүйлийг товш — ертөнц амилна", "5-р үед үгсийг дарааллаар нь сонгож өгүүлбэр бүтээ"],
    theory: "<b>Чиглүүлсэн унших (Guided Reading) + үйлдлээр ойлгох.</b> Хүүхэд өгүүлбэрийг уншаад биеэр гүйцэтгэх нь унших ойлголтыг (reading comprehension) шууд шалгана: зөв ойлгосон бол ертөнц хариу үйлдэл үзүүлнэ. Үг бүр уншигдах үед тодорно. Өгүүлбэрийн урт 2→5 үг; сүүлийн үе нь «өгүүлбэр том үсгээр эхэлж, цэгээр төгсөнө» гэсэн бүтцийг үгс эрэмбэлэх замаар заана — утга нь өөрчлөгдөхгүй өөр дарааллыг ч зөв гэж үзнэ.<br><small>Гараас 1–9 товчоор сонгож, ← → сумаар арлыг эргүүлнэ.</small>",
    chips: (lv) => [String(Math.min(lv + 1, 5)) + " үг"],
    lvName: (n) => n + "-р үе · " + (n <= 4 ? n + 1 + " үгтэй" : "үг эрэмбэлэх"),
    gen(lv) { if (lv <= SENTS.length) return pickN(SENTS[lv - 1], 5).map((o) => ({ i: SALL.indexOf(o), ord: false }));
      return pickN(SALL.filter((o) => o.s.split(" ").length >= 3), 5).map((o) => ({ i: SALL.indexOf(o), ord: true, o: shuffle(o.s.split(" ").map((_, k) => k)) })); },
    check(tk) { if (!tk || !Number.isInteger(tk.i) || tk.i < 0 || tk.i >= SALL.length) return null; const n = SALL[tk.i].s.split(" ").length;
      if (tk.ord !== true) return { i: tk.i, ord: false };
      const o = Array.isArray(tk.o) && tk.o.length === n && tk.o.every((k) => Number.isInteger(k) && k >= 0 && k < n) && new Set(tk.o).size === n ? tk.o.slice() : null;
      return { i: tk.i, ord: true, o: o || shuffle(SALL[tk.i].s.split(" ").map((_, k) => k)) }; },
    label: (t) => SALL[t.i]?.s || "—",
    build(t, S) {
      if (S.lv !== lastLv) { lastLv = S.lv; levelMood = LMOOD.sent[S.lv - 1] || "morning"; }
      tk = t; s = SALL[t.i]; toks = s.s.split(" "); cur = []; line = s.s; cnt = 0; busyAct = false; got = 0; phase = t.ord ? "order" : "act";
      order = t.ord ? (t.o && t.o.length === toks.length ? t.o.slice() : shuffle(toks.map((_, k) => k))) : [];
      if (t.ord && order.every((v, k) => v === k) && toks.length > 1) order.reverse();
      fcache = null; resetWorld(); cardUpd(); chipsShow();
      K.later(0.8, () => (phase === "act" ? read() : K.say(s.s, 0.8)));
    },
    tap(e) {
      if (!s) return false;
      if (e.kind === "sign") { read(); return true; }
      if (phase === "order") { if (PROPK.includes(e.kind) || e.kind === "model" || e.kind === "plant") { X.note("🧩 Эхлээд доорх үгсийг зөв дараалалд оруулаарай"); return true; } return false; }
      if (busyAct) return true;
      if (!G.play()) return PROPK.includes(e.kind) || e.kind === "plant";
      // алдаа биш (саармаг) товшилтууд
      if (e.kind === "plant") { if (e.obj?.parent) K.fx.sparkle(W.wpos(e.obj, 0.5), 6, "#d8ffd0", 0.3); sfx("blip"); if (s.v === "plant") X.note("🌱 Энд аль хэдийн ургасан — өөр хүрэн хөрсийг товшоорой"); return true; }
      if (e.kind === "cube" && e.obj?.userData.taken) { H.happy(); sfx("blip"); return true; } // Баатрын малгай дээрх шоо
      if (s.v === "bird" && e.kind === "bird") { W.bird.peck(); X.note("🐦 Шувуу хаана суух вэ? Өгүүлбэрээс уншаад тэр газрыг товшоорой"); return true; }
      if (e.kind === "model") { if (modelOk(e)) { modelAct(e); return true; } return false; }
      if (valid(e)) { goAct(e); return true; }
      if (s.v === "plant" && e.kind === "cell" && !(e.cell?.f && "dex".includes(e.cell.f))) { X.note("🌱 Хүрэн хөрсөн дээр тарина шүү"); return false; }
      if (s.v === "plant" && e.kind === "cell" && !e.cell.occ) { G.bad(null, "📖 Өгүүлбэрт хаана тарихыг хэлсэн байна — дахин уншаарай 🙂"); return true; }
      if (PROPK.includes(e.kind)) { const o = e.obj && !e.obj.isInstancedMesh && e.kind !== "pond" ? e.obj : null; G.bad(o, "📖 Өгүүлбэрээ дахин уншаад үзээрэй 🙂"); return true; }
      return false;
    },
    say: () => { if (!s) return ""; if (phase === "act") read(false); return phase === "act" ? line : s.s; },
    cue: () => (s ? s.s : ""),
    hint(n) { if (!s) return;
      if (phase === "order") { if (n <= 1) { X.note("💡 Өгүүлбэр том үсгээр эхэлж, цэгээр төгсдөг"); K.say(s.s, 0.7); }
        else { const ok = nextOk(), b = chipsEl?.querySelector(`[data-i="${order.find((i) => ok.has(toks[i]) && !usedChip(i))}"]`); b?.classList.add("glow"); X.note("💡 Гэрэлтэж буй үгийг сонго"); } return; }
      if (n <= 1) { read(); X.note("💡 Өгүүлбэрээ дахин уншъя — юу хийхийг хэлж байна вэ?"); }
      else { W.mark(targetsE().slice(0, 4).map((q) => q.p)); X.note("💡 Сумтай газрыг товшоорой"); } },
    autoHint: () => M.hint(2),
    // өршөөлтэй товшилтод (attach → M.pointer): энэ объект одоогийн өгүүлбэрийн зөв зорилт мөн эсэх
    wants: (e) => !!s && phase === "act" && !busyAct && G.play() && (valid(e) || (e.kind === "model" && modelOk(e))),
    solveStep() { if (!s || !G.play()) return;
      if (phase === "order") { const ok = nextOk(); chipPick(order.find((k) => ok.has(toks[k]) && !usedChip(k))); return; }
      const e = targetsE()[0]; if (!e) { win(null, 1); return; } H.stop(); busyAct = true;
      if (s.v === "go") { const c = s.a === "ger" ? W.ger.front : W.nb4(e.e.cell).find(W.walk) || H.cell; H.place(c); react(e.e, true); return; }
      react(e.e, true); },
    solve() { let g = 0; while (s && G.play() && g++ < 16) M.solveStep(); },
    keys: () => { if (phase === "order") return chipsEl ? [...chipsEl.children].filter((b) => !b.classList.contains("used")).map((b) => ({ parent: true, visible: true, userData: { pick: () => chipPick(+b.dataset.i, b) } })) : [];
      const list = []; const add = (e, o) => list.push({ e, x: W.scr(o)?.x || 0 });
      W.feat("t").forEach((c) => add({ kind: "tree", cell: c }, { getWorldPosition: (v) => v.set(c.x, c.h + 1, c.z).applyMatrix4(W.isl.matrixWorld) }));
      if (W.door) add({ kind: "door", cell: W.ger.cells[0] }, W.door.g); if (W.fire) add({ kind: "fire", cell: W.feat("c")[0] }, W.fire.g); if (W.pond) add({ kind: "pond", cell: W.pond.cells[0] }, W.pond.mesh);
      if (W.bird) add({ kind: "bird", cell: W.feat("b")[0] }, W.bird.g); cubes.filter((g) => g.parent && !g.userData.taken).forEach((g) => add({ kind: "cube", color: g.userData.col, obj: g, cell: g.userData.cell }, g));
      if (sunP) add({ kind: "sunp", cell: sunP.userData.cell }, sunP); if (s?.v === "plant") soils().filter((c) => !c.occ).forEach((c) => add({ kind: "cell", cell: c }, { getWorldPosition: (v) => v.set(c.x, c.h, c.z).applyMatrix4(W.isl.matrixWorld) }));
      return list.sort((a, b) => a.x - b.x).slice(0, 9).map((q) => ({ parent: true, visible: true, userData: { pick: () => W.tap(q.e) } })); },
    targets: () => { if (phase === "order" && chipsEl) { const hr = W.hudRoot.getBoundingClientRect(), ok = nextOk(); return [...chipsEl.children].filter((b) => !b.classList.contains("used")).map((b) => { const r = b.getBoundingClientRect(); return { name: b.textContent, ok: ok.has(toks[+b.dataset.i]), x: Math.round(r.left - hr.left + r.width / 2), y: Math.round(r.top - hr.top + r.height / 2), w: Math.round(r.width), h: Math.round(r.height), chip: true }; }); }
      return targetsE().map((q) => { const p = X.project(new T.Vector3(q.tp[0], q.tp[1], q.tp[2]).applyMatrix4(W.isl.matrixWorld)); return { name: q.e.kind, ok: true, x: Math.round(p.x), y: Math.round(p.y), vis: p.vis, cell: q.e.cell ? [q.e.cell.i, q.e.cell.j] : null }; }); },
    // камерын идэвхтэй хэсэг (утсанд): зорилт(ууд) + ойрын объектууд (мод, гэр, нуур, шоо, хөрс, дүрс…) — хүүхэд хэд хэдэн зүйлээс
    // сонгоно, хариу нь дангаараа тодрохгүй. Хөршийн радиус 2 → 1 → 0: бүлэг ≤ 4 нүдэнд багтах хүртэл багасна. Ижил төрлийн олон зорилтоос
    // (мод) Баатарт хамгийн ойрыг авна. Даалгаврын эхэнд нэг удаа тооцно (Баатар алхахад камер үсрэхгүй).
    focus: () => { if (!s || phase !== "act") return []; if (fcache) return fcache;
      let tc = []; targetsE().forEach((q) => { if (q.e.kind === "pond") tc.push(...W.pond.cells); else if (q.e.kind === "door" || q.e.kind === "ger") tc.push(...W.ger.cells); else if (q.e.cell) tc.push(q.e.cell); });
      if (!tc.length) return (fcache = []);
      if (tc.every((c) => c.f === "t") && tc.length > 1) tc = [tc.slice().sort((a, b) => cheb(a, H.cell) - cheb(b, H.cell))[0]];
      const props = [], add = (c, y0, y1) => props.push({ c, b: { x: c.x, z: c.z, y0, y1, rx: 0.5, rz: 0.5 } });
      W.feat("t").forEach((c) => add(c, c.h, c.h + 2.1)); W.ger?.cells.forEach((c) => add(c, c.h, c.h + 2.0)); W.feat("c").forEach((c) => add(c, c.h, c.h + 0.7)); W.feat("b").forEach((c) => add(c, c.h, c.h + 1.4));
      W.pond?.cells.forEach((c) => add(c, 0.5, 0.8)); W.feat("k").forEach((c) => add(c, c.h, c.h + 0.7)); soils().forEach((c) => add(c, c.h, c.h + 0.3)); W.lots.filter((l) => l.occ).forEach((c) => add(c, c.h, c.h + 1.0));
      if (sunP?.userData.cell) { const c = sunP.userData.cell; add(c, c.h, c.h + 0.85); }
      const span = (cs) => Math.max(Math.max(...cs.map((c) => c.i)) - Math.min(...cs.map((c) => c.i)), Math.max(...cs.map((c) => c.j)) - Math.min(...cs.map((c) => c.j)));
      let pick = null; for (const r of [2, 1, 0]) { pick = props.filter((p) => nearAny(p.c, tc, r)); if (span(pick.map((p) => p.c).concat(tc)) <= 3) break; }
      const o = pick.map((p) => p.b); tc.forEach((c) => { if (!o.some((b) => b.x === c.x && b.z === c.z)) o.push({ x: c.x, z: c.z, y0: c.h || 0.5, y1: (c.h || 0.5) + 0.8, rx: 0.5, rz: 0.5 }); });
      if (nearAny(H.cell, tc, 1)) o.push(H.box()); return (fcache = o); },
    snap: () => ({ got, ph: phase }),
    load(st) { if (phase === "order" && st && st.ph === "act") { cur = toks.slice(); got = toks.length; line = s.s; phase = "act"; chipsEl?.remove(); chipsEl = null; cardUpd(); W.refit(); } },
    reads: () => [["Өгүүлбэр", s ? (phase === "act" ? line : s.s) : "—"]],
    finish() { s = null; phase = "act"; chipsEl?.remove(); chipsEl = null; W.cardSet(); if (W.moodName === "night") W.mood(levelMood, 1); },
    get starAt() { const g = W.tgt || [0, 1, 0]; return [g[0], g[1] + 1.6, g[2] + 0.6]; },
    dispose() { chipsEl?.remove(); },
  };
  const G = game(X, K, M); attach(W, H, G, M);
  return G.inst;
};

L.sim("abv", (X, mode, sub) => { const f = P[mode] || P.letter; return f(X, sub || "", kit(X)); });
})();
