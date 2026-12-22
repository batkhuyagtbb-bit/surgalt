/* surgalt.mn — лабораторийн хөдөлгүүр: abc — «Баатрын адал явдал» (6 настай хүүхдэд монгол хэлээр уншиж сурах 3D тоглоом).
   Горимууд: sound (Үсгийн арал — авиа таних, synthetic phonics), trace (Элсэн самбар — үсэг зурах, Montessori + олон мэдрэхүй),
   ear (Авианы ой — эхний/дунд/төгсгөлийн авиа, phonemic awareness), blend (Үеийн гүүр — авиа нийлүүлж үе бүтээх).
   Нийтлэг хэсгийг SGLab.abcKit-ээр гаргана: lab-sim-abw.js — word (Үгийн уул), sent (Өгүүлбэрийн цайз);
   lab-sim-abs.js — story (Үлгэрийн ном), shop (Үсэг үгийн дэлгүүр). Бүгд хүүхдийн горимтой (inst.kid: HUD, pointer).

   ── SGLab.abcKit API (abw, abs энэ гэрээгээр ажиллана) ──
   kit(X) → K — нэг туршилтын хэрэгсэл (бүх объект X.g дотор; lab.js туршилт солигдоход өөрөө устгана):
     Ертөнц:   K.world({mood, ground, island, river, terrace:{h, z}, path:[[x,y,z]×6], stones, stone, flag, flagDx, flagY, gers, hills}) → path
               mood: day | gold | dawn | mint | lilac (тэнгэр, манан, толгодын бэлэн өнгө — PAL.mood); ground: grass | sand | "#hex";
               island — далай дундах арал; river: өргөн — урагш урсах гол (цэцэг, өвс голд ургахгүй). Ертөнц сүүдэр цутгахгүй (K.shadowFix).
               K.tree(x, z, s, pine|round|palm|cactus), K.cloud(x, y, z, s), K.flowers(n, x0, x1, z0, z1), K.flag(x, y, z, c, h), K.waterTex(rx, ry)
               K.toyGeo(w, h, d, r) — бөөрөнхий ирмэгтэй зузаан хавтан (суурь y=0, дээд тал нь цайвар; K.m(hex, {vc: true})-тэй)
     Баатар:   K.hero() (= K.pony) → {g, set(p), goTo(p, done), happy(), dance(), oops(), nod(), look(v|null)} — «Баатар» — монгол дээлтэй хүү
     Объект:   K.block(текст, {w, h, d, c, e, fg, px, bg}) — тоглоомон шоо (суурь y=0, нүүр +z); нэг үсгийн шоо үсгийн төрлийн өнгөтэй;
               userData: {m, face, label, set(текст)}. K.pcard(эможи, {w, h, c, cap}) — зурагт карт; userData.word("үг" | [[текст, "#dc2626"]…]).
               K.emoji(c, e, x, y, хэмжээ) — эможи эсвэл канвасын зураг: #9, #ger (гэр), #peas (вандуй), #sugar (ёотон), #brush (щётка),
               #skirt (юбка), #table, #ball:#hex, #many:эможи (гурван ширхэг — олон тоо).
               K.sign(текст | (c, W, H) => …, {w, h, post}) → {g, face, set}. K.card(w, h, draw(c, W, H), {ppu, lit}) — канвас хавтгай.
     Хөдөлгөөн: K.tween(сек, fn(k), done), K.pt(сек, fn) → Promise, K.later(сек, fn), K.live(obj, fn(dt, t)), K.fly(o, [x,y,z], сек, нум, done),
               K.grow(o, s), K.bounce(o, h), K.shake(o), K.glow(o, on), K.trash(o), K.tg (даалгаврын бүлэг), K.clearTask()
     Баяр:     K.celebrate(одны тоо, [x,y,z], fx), K.fx.confetti([x,y,z], n), K.fx.sparkle([x,y,z], n)
     Дуу:      K.ding(), K.bum(), K.fanfare(), K.coin(), K.pop(), K.sfx(нэр), tone([[Гц, сек, хэлбэр, хүч]…]) — дуугүй горимыг хүндэтгэнэ;
               K.say(текст, хурд, asked) — зөвхөн монгол дуу хоолой (эсвэл CLIPS бичлэг) байвал уншина, үгүй бол эцэг эхэд сануулна
     Камер:    K.frame(tgt, halfW, halfH, {p: [tgt, halfW, halfH, el?], el}) — хүрээг HUD-ийн зайтай дэлгэцэнд багтаана; p — босоо дэлгэц.
               Хуучин API-тай нийцэл: K.fitAsp = 0 — камерыг дахин тааруулна; K.sky — тэнгэрийн mesh (K.world-ийн дараа).
               K.P — factory үеийн босоо (portrait, өргөн/өндөр < 0.9) эсэх: байрлалаа үүгээр сонгоно. Дэлгэц эргэхэд тоглоом
               X.restart()-аар (төлвөө хадгалан) бүхэлдээ дахин баригдана. K.rowPos(n, w, gap, {y, z, cols, h}) — хариултын байрлал
               (хэвтээ — нэг мөр; босоо — cols-оос олон бол мөр мөрөөр, доод мөр урд)
               K.paint(c, текст, cx, cy, px, {maxW, hl}) — үсэг бүрийг төрлийн өнгөөр (эгшиг улаан, гийгүүлэгч цэнхэр, тэмдэг саарал)
   game(X, K, M) → G {S, pony, ok(шошго, хариу, delay, obj?), bad(obj, msg), play(), start, inst} — үе × 5 даалгавар, HUD, газрын зураг,
     од, наалт, цомог. M: {key, levels, path, title, goal, steps, theory, gen(lv), build(task, S), say(), hint(n), solve(), keys(),
     cue?() (эцэг эхэд дуудуулах текст), chips?(lv), autoHint?(), again?(), snap?/load?, lvName?(n), finish?(S), reads?(), pointer?, starAt?,
     check?(task, lv) → шалгасан шинэ даалгавар | null}. Хамтрагчийн (эсвэл эргэлтийн) snapshot-ийг inst.load төвлөрсөн байдлаар шалгана:
     1–10 даалгавар, lv/i/тоо хязгаартай, даалгавар бүр M.check-ээр (байхгүй бол chk.plain). Буруу бол snapshot-ийг үл тоож одоогийн
     төлвөө хадгална. M.load(st) нь st-ийг өөрөө шалгана (тоог хязгаарлах). Дэлгэц эргэхэд (X.restarted) үеийн туг дахин гарахгүй.
   assembler(X, K, G, o) → A {pieces, slots, slotY, placed, seq, done, pick, solveStep, solveAll, restore(тоо | [текст…]), hintNext, keys, clap}
     — хэсгүүдийг дараалалд нь үүрэнд суулгана (босоо дэлгэцэнд үүр модон тавцан дээр өндөрт, сонгох хэсгүүд 2 мөрөнд).
     o.alt: [[хэсэг…]…] — зөв гэж тооцох өөр дараалал (өгүүлбэрийн үгсийн дараалал олон байж болно); A.seq — суулгасан дараалал.
   Бусад: prog (localStorage "sg_abc_v1", боломжгүй бол санах ойд), speak (ганц гийгүүлэгчийг дуудахгүй — sayable), sfx, tone, typeOf,
     sndOf, stickerFor (давхардахгүй дараагийн наалт), chk, pathP(y, z, w), rowX, parseW, PAL, KW ({w, e, a, kind}), GROUPS, VOW, STK.
   Өнгө: эгшиг — улаан, гийгүүлэгч — цэнхэр, тэмдэг (ъ, ь) — саарал (TYPE_COL, PAL.body) бүх горимд.
   Тестэд: SGLab._abc.solve() / step() / state — идэвхтэй даалгаврыг зөв гүйцэтгэнэ. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pickN = (a, n) => shuffle(a).slice(0, n);
const one = (a) => a[(Math.random() * a.length) | 0];
const FONT = 'Manrope, "Segoe UI", Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif';
const EMO = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Segoe UI Symbol", sans-serif';
const STARS = (n) => "★".repeat(n) + "☆".repeat(3 - n);
const STARS_R = (n) => "★".repeat(n) + "·".repeat(3 - n); // хажуугийн самбарын монофонтод ☆ нь ★-тэй адилхан харагддаг
const SOFT = ["Дахиад нэг оролдоод үзээрэй 🙂", "Ойрхон байна! Дахин үзээрэй", "Зүгээр дээ — дахин оролдоё 💪", "Анхааралтай хараад дахин сонгоорой 👀"];
const PRAISE = ["Гайхалтай!", "Ёстой мундаг!", "Зөв байна!", "Сайн байна!", "Шилдэг!"];
const DEV = /[?&]labdev\b/.test(location.search);
const DPR = Math.min(2, window.devicePixelRatio || 1);

/* ======================= өнгө: «тоглоомон диорама» — дулаан пастел, нэг дор ======================= */
const PAL = {
  mood: { // [тэнгэрийн орой, дунд, тэнгэрийн хаяа (= манан)], толгод, хол уул
    day: { sky: ["#3f9ef0", "#8fd0ff", "#d9f1ff"], hills: ["#9bd879", "#86c96a", "#b2e38c", "#79bd5d"], mount: "#9fbbe3" },
    gold: { sky: ["#3f97e8", "#ffcf8f", "#ffe6c2"], hills: ["#efbf6c", "#e3a955", "#f4cf86", "#d99a4a"], mount: "#e0a982" },
    dawn: { sky: ["#7299ee", "#ffc2da", "#ffeef4"], hills: ["#a6dd86", "#92d074", "#bde79a", "#86c76a"], mount: "#c7b8ea" },
    mint: { sky: ["#3ea8e0", "#b5ecd6", "#e8fff3"], hills: ["#7fcf74", "#6bbd62", "#97da86", "#5fb05a"], mount: "#a3c9de" },
    lilac: { sky: ["#6788ee", "#c6bcff", "#eeeaff"], hills: ["#a3d98a", "#8ecb78", "#b9e59e", "#80c06a"], mount: "#b3b6ee" },
  },
  grass: ["#8fd16a", "#7cc35a", "#a9de80"], sand: ["#f0cd88", "#e2b46c", "#f8e2b0"], sea: "#4cbcef",
  snow: "#fbfdff", wood: "#d08a4e", wood2: "#a8683a", stone: "#efe7da", gold: "#ffcc33",
  vowel: ["#ef3f4f", "#ff9aa2", "#b01f30"], cons: ["#2f78ea", "#8cb8ff", "#1b4cab"], sign: ["#7f8ca2", "#c3ccd8", "#56637b"], ink: ["#3b2f4a", "#7a6a88", "#2a1f36"],
  body: { v: "#ff8d94", c: "#76adff", s: "#c4ccd8" }, // нэг үсгийн шооны бие
  toy: ["#ffc93c", "#5fd3a5", "#b392ff", "#ffa24c", "#ff9ec7", "#6fd0ff"],
  camel: "#e8b679", camel2: "#d69a5a", camelL: "#f8deb8", hoof: "#8a6448", cheek: "#ff9fb4", eye: "#24172a", scarf: "#ff5a5f",
  // баатар «Баатар» — монгол хүү: хөх дээл, алтан хээ, улбар шар бүс, шар малгай (хар хормой, улаан зангиа), улаан хүрэн гутал
  deel: "#2f66dc", deelL: "#7fa8ff", deelD: "#16296b", trim: "#ffc93c", sash: "#ff9a1f", hatC: "#ffc53d", hatB: "#2b2436", knot: "#e8283c",
  boot: "#a3352c", skin: "#f7c6a0", hair: "#2a1d26", pants: "#26346e",
  ger: "#fffaf2", gerBand: "#ff6b6b", door: "#ff8a3d",
  confetti: ["#ff5a63", "#ffc93c", "#3f86f2", "#5fd3a5", "#b392ff", "#ff9ec7", "#ffa24c"],
  flower: ["#ff8fb8", "#ffffff", "#ffd84d", "#c7a4ff", "#ff9f5a"],
};
// Үсгийн төрөл (сургуулийн дүрмээр 13 эгшиг үсэг — й орно, 20 гийгүүлэгч, 2 тэмдэг): эгшиг (v) — улаан, гийгүүлэгч (c) — цэнхэр, тэмдэг (s: ъ ь) — саарал
const VOW = "аэиоуөүеёюяый", SIGNS = "ъь";
const typeOf = (ch) => { const c = String(ch).toLowerCase(); return VOW.includes(c) ? "v" : SIGNS.includes(c) ? "s" : /^[а-яёөү]$/.test(c) ? "c" : ""; };
const TYPE_COL = { v: PAL.vowel, c: PAL.cons, s: PAL.sign, "": PAL.ink };

/* ======================= агуулга ======================= */
// Үсэг → түлхүүр үг, зураг (#… — канвас дээр зурсан: #9, #ger, #peas, #sugar, #brush, #skirt), a — хүүхэд зургийг өөрөөр нэрлэж
// болох үгс (эдгээрийн аль нэг нь зорилтот авиагаар эхэлбэл тэр зургийг буруу хариулт болгохгүй). kind: "" — үгийн эхний авиа;
// "in" — үг дотор орсон үсэг (Й, Ы, Ь үгийн эхэнд ордоггүй — гурван картын доор үг бичигдэнэ); "show" — эхний авиа, үг нь харагдана
// (Ё — ёотонг зургаар таних хэцүү); "rare" — ховор үсэг (Щ, Ъ): нэг карт, үгтэй нь танилцана (сонголтгүй).
const KW = {};
[
  ["А", "алим", "🍎"], ["Б", "бөмбөг", "⚽", "хөлбөмбөг"], ["В", "вандуй", "#peas", "буурцаг"], ["Г", "гэр", "#ger", "өргөө"],
  ["Д", "дэвтэр", "📒", "ном"], ["Е", "ес", "#9", "есөн,тоо"], ["Ё", "ёотон", "#sugar", "чихэр,элсэн чихэр", "show"], ["Ж", "жүрж", "🍊", "мандарин,апельсин"],
  ["З", "загас", "🐟"], ["И", "инээд", "😄", "инээмсэглэл,баяр,царай"], ["Й", "далай", "🌊", "ус,давалгаа", "in"], ["К", "кенгуру", "🦘"],
  ["Л", "лууван", "🥕"], ["М", "морь", "🐴", "адуу,унага"], ["Н", "нар", "☀️"], ["О", "од", "⭐"], ["Ө", "өндөг", "🥚"], ["П", "пуужин", "🚀"],
  ["Р", "робот", "🤖"], ["С", "сар", "🌙"], ["Т", "тэмээ", "🐫", "ботго"], ["У", "уул", "⛰️", "хад"], ["Ү", "үхэр", "🐄", "тугал"],
  ["Ф", "футболк", "👕", "цамц"], ["Х", "хонь", "🐑", "хурга"], ["Ц", "цэцэг", "🌸"], ["Ч", "чоно", "🐺", "нохой"], ["Ш", "шувуу", "🐦", "бор шувуу"],
  ["Щ", "щётка", "#brush", "сойз", "rare"], ["Ъ", "явъя", "🚶", "явах,алхах,хүн", "rare"], ["Ы", "хонины мах", "🍖", "мах,хонь", "in"],
  ["Ь", "сургууль", "🏫", "байшин", "in"], ["Э", "эрвээхэй", "🦋"], ["Ю", "юбка", "#skirt", "банзал"], ["Я", "ямаа", "🐐", "ишиг"],
].forEach(([ch, w, e, al = "", kind = ""]) => { KW[ch] = { w, e, a: [w, ...al.split(",").filter(Boolean)], kind }; });
const hasKW = (ch) => typeof ch === "string" && Object.prototype.hasOwnProperty.call(KW, ch);
// Авиа заах дараалал: 7 бүлэг × 5 үсэг (sound, trace)
// Сурах бичгийн (Монгол хэл 1, 1-2) үсэг заах дарааллаар: А Э И М С Р Х О У Ө Ү В Л Н Ш | Д Б Г Т Ц Ч З Ж Я Е Ё Ю П К Ф Щ (+ Й Ы Ь Ъ)
const GROUPS = ["АЭИМС", "РХОУӨ", "ҮВЛНШ", "ДБГТЦ", "ЧЗЖЯЕ", "ЁЮПКФ", "ЩЙЫЬЪ"];
// Үргэлжлэх авиа — эцэг эх «м-м-м» гэж сунгаж дуудна (synthetic phonics); бусад нь богино «б» (ж, з — шүүрэл-зогсох авиа тул сунгахгүй)
const CONT = "влмнрсфхш";
const sndOf = (ch) => { const c = String(ch).toLowerCase(); if (SIGNS.includes(c)) return "дуугүй тэмдэг"; return CONT.includes(c) ? `${c}-${c}-${c}` : c; };
// «а-лим 🍎» → {w:"алим", parts:["а","лим"], e}
const parseW = (s) => s.split("|").map((x) => { const [p, e] = x.split(" "); const parts = p.split("-"); return { w: parts.join(""), parts, e }; });
// Үе бүрийн шагнал — амьтны наалт. Давхардахгүй: үе давахад хараахан аваагүй дараагийн наалтыг (дарааллаар) өгнө — ямар ч хөдөлгүүр
// (abc, abw, abs, abv …) бүртгэлгүйгээр нэг сангаас авна. 70 наалт — одоогийн 45 үе + шинэ хөдөлгүүрүүдэд зай.
const STK = ("🦊 Үнэг|🐰 Туулай|🐻 Баавгай|🦉 Шар шувуу|🐿️ Хэрэм|🦔 Зараа|🦁 Арслан|🐢 Яст мэлхий|🦆 Нугас|🐸 Мэлхий|🐟 Загас|🦢 Хун|🐬 Далайн гахай|🦩 Фламинго|🐼 Панда|🐨 Коала|🐯 Бар|🐘 Заан|🦒 Анааш|🦓 Зебр|🐒 Сармагчин|🐧 Оцон шувуу|🦋 Эрвээхэй|🐝 Зөгий|🐌 Эмгэн хумс|🦀 Хавч|🐙 Наймаалж|🐳 Халим|🦭 Хав|🐊 Матар|🦘 Кенгуру|🦜 Тоть|🦚 Тогос|🐓 Тахиа|🐑 Хурга|🐐 Ишиг|🐄 Тугал|🐎 Унага|🐕 Гөлөг|🐈 Муур|🦌 Буга|🐺 Чоно|🦅 Бүргэд|🐹 Шишүүхэй|🦦 Халиу|🐞 Цох" +
  "|🦄 Ганц эвэрт морь|🐲 Луу|🦕 Үлэг гүрвэл|🐠 Алтан загас|🦈 Акул|🦇 Сарьсан багваахай|🦡 Дорго|🦙 Лама|🦏 Хирс|🦃 Цацагт хяруул|🕊️ Тагтаа|🐥 Дэгдээхэй|🐆 Ирвэс|🐏 Хуц|🐖 Гахай|🐁 Хулгана|🐜 Шоргоолж|🦗 Царцаа|🐛 Хүр хорхой|🦎 Гүрвэл|🐍 Могой|🦐 Сам хорхой|🐂 Бух|🐪 Тэмээ")
  .split("|").map((s) => { const i = s.indexOf(" "); return [s.slice(0, i), s.slice(i + 1)]; });
// stickerFor(түлхүүр, үе) — аль хэдийн авсан бол тэр наалт; үгүй бол хараахан хэнд ч өгөөгүй дараагийн наалт
const stickerFor = (key, lv) => {
  const got = prog.stickers(), k = key + ":" + lv; if (Array.isArray(got[k])) return got[k];
  const used = new Set(Object.values(got).filter(Array.isArray).map((s) => s[0])), free = STK.find((s) => !used.has(s[0])); if (free) return free;
  let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return STK[h % STK.length]; // бүх наалт дууссан (70+ үе)
};

/* ======================= ахиц (localStorage «sg_abc_v1» — бүх горим нэг түлхүүр) ======================= */
const SKEY = "sg_abc_v1";
// localStorage хаалттай/дүүрсэн (нууц горим, WebView) үед санах ойд үргэлжилнэ — давсан үе энэ сессэд нээлттэй хэвээр
let PMEM = {}, pmemOnly = false;
const prog = {
  all() {
    if (!pmemOnly) { try { const d = JSON.parse(localStorage.getItem(SKEY) || "{}"); if (d && typeof d === "object" && !Array.isArray(d)) return (PMEM = d); } catch { pmemOnly = true; } }
    return PMEM;
  },
  save(a) { PMEM = a; if (pmemOnly) return; try { localStorage.setItem(SKEY, JSON.stringify(a)); } catch { pmemOnly = true; } },
  get(k) { const m = this.all()[k]; return m && typeof m === "object" ? m : {}; },
  set(k, lv, stars) { const a = this.all(); const m = a[k] && typeof a[k] === "object" ? a[k] : (a[k] = {}); if (!((m[lv] || 0) >= stars)) m[lv] = stars; this.save(a); },
  stickers() { const s = this.all()._st; return s && typeof s === "object" ? s : {}; },
  addSticker(key, s) { const a = this.all(), st = a._st && typeof a._st === "object" ? a._st : (a._st = {}), isNew = !st[key]; st[key] = [String(s[0]), String(s[1])]; this.save(a); return isNew; },
  get mute() { return !!this.all()._mute; },
  set mute(v) { const a = this.all(); a._mute = v ? 1 : 0; this.save(a); },
};

/* ======================= хамтрагчийн төлөв (snapshot) шалгах — гадны өгөгдөлд итгэхгүй ======================= */
// chk.str(s, max), chk.int(n, a, b), chk.arr(a, min, max, f), chk.obj(o), chk.same(a, b) — M.check(task, lv) нь эдгээрээр
// даалгаврыг шалгаж, өөрийн өгөгдлөөс шинээр бүтээсэн (canonical) даалгавар эсвэл null буцаана
const chk = {
  obj: (o) => !!o && typeof o === "object" && !Array.isArray(o),
  str: (s, max = 60) => typeof s === "string" && s.length > 0 && s.length <= max,
  int: (n, a, b) => Number.isInteger(n) && n >= a && n <= b,
  arr: (a, min, max, f = () => true) => Array.isArray(a) && a.length >= min && a.length <= max && a.every((x, i) => f(x, i)),
  same: (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i]),
  uniq: (a) => new Set(a).size === a.length,
  // M.check-гүй (жишээ нь шинэ) хөдөлгүүрт: энгийн объект, хэмжээ хязгаартай бол JSON хуулбар
  plain: (t) => { if (!chk.obj(t)) return null; try { const s = JSON.stringify(t); return s.length <= 4000 ? JSON.parse(s) : null; } catch { return null; } },
};

/* ======================= дуу: WebAudio осциллятор (анхны даралтаар асна), дуугүй горим ======================= */
let AC = null, MASTER = null, NOISE = null;
function audio() {
  if (AC) { if (AC.state === "suspended") AC.resume().catch(() => {}); return AC.state === "running" ? AC : null; }
  try {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    AC = new C(); MASTER = AC.createGain(); MASTER.gain.value = prog.mute ? 0 : 0.55; MASTER.connect(AC.destination);
    NOISE = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (AC.state === "suspended") AC.resume().catch(() => {});
  } catch { AC = null; return null; }
  return AC.state === "running" ? AC : null;
}
function setMute(v) { prog.mute = v; if (MASTER) MASTER.gain.value = v ? 0 : 0.55; if (v) stopVoice(); }
function osc(type, f0, f1, t0, dur, vol, att = 0.006) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t0); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + att); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(MASTER); o.start(t0); o.stop(t0 + dur + 0.05);
}
function nz(t0, dur, vol, f0, f1, q = 1, type = "bandpass") {
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = NOISE; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t0); f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.03, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(MASTER); s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.05);
}
// tone([[Гц, сек, хэлбэр, хүч]…]) — энгийн аялгуу (abw, abs ашиглана)
function tone(seq) { const ac = audio(); if (!ac || prog.mute) return; try { let t = ac.currentTime + 0.02; for (const [f, d, type = "sine", v = 0.09] of seq) { osc(type, f, f, t, d, Math.min(0.3, v * 1.6)); t += d * 0.75; } } catch {} }
const C5 = [523.25, 659.25, 783.99, 1046.5];
const SFX = {
  pop: (t) => { nz(t, 0.13, 0.45, 2600, 500, 0.8); osc("sine", 760, 150, t, 0.15, 0.3); },
  ding: (t) => C5.forEach((f, i) => { osc("triangle", f, f, t + i * 0.075, 0.34, 0.17); osc("sine", f * 2, f * 2, t + i * 0.075, 0.2, 0.045); }),
  boop: (t) => osc("sine", 330, 245, t, 0.26, 0.12, 0.03),
  whoosh: (t) => nz(t, 0.45, 0.14, 300, 2400, 0.7),
  tap: (t) => osc("sine", 900, 700, t, 0.06, 0.07),
  star: (t) => [1568, 2093, 2637].forEach((f, i) => osc("sine", f, f, t + i * 0.055, 0.28, 0.08)),
  blip: (t) => osc("sine", 990, 1320, t, 0.12, 0.09),
  coin: (t) => { osc("square", 988, 988, t, 0.08, 0.05); osc("square", 1319, 1319, t + 0.07, 0.26, 0.05); },
  fanfare: (t) => { C5.forEach((f, i) => osc("triangle", f, f, t + i * 0.12, 0.42, 0.17)); C5.forEach((f) => osc("triangle", f, f, t + 0.55, 1.1, 0.07)); [1568, 2093, 2637].forEach((f, i) => osc("sine", f, f, t + 0.62 + i * 0.06, 0.4, 0.05)); },
};
function sfx(n) { const ac = audio(); if (!ac || prog.mute) return; try { SFX[n]?.(ac.currentTime + 0.01); } catch {} }

/* ======================= хүний дуу: зөвхөн монгол дуу хоолой (орос/англи хоолой буруу дуудлага заана) ======================= */
// Хүний бичлэг (abc_audio.go — хянагч админы «Үсгийн дуу» хэсэгт бичнэ): CLIPS — үгийн текст → url (K.say үгийг бичлэгээр уншина),
// CLIPK — түлхүүр → url: «l-043c» (Энэ бол «м» үсэг — авиагаар нь), «w-043c» (морь), «p-say» (Одоо чи хэлээрэй!) …
const CLIPS = {}, CLIPK = {};
const clipKey = (p, ch) => p + "-" + String(ch).toLowerCase().codePointAt(0).toString(16).padStart(4, "0");
const CLIPP = (async () => { try { const r = await fetch("/api/abc/clips", { credentials: "same-origin" }); const d = r.ok ? await r.json() : null;
  for (const c of d?.items || []) if (c && typeof c.k === "string" && typeof c.url === "string" && c.url.startsWith("/abc-audio/")) { CLIPK[c.k] = c.url; if (c.g === "word" && typeof c.text === "string") CLIPS[c.text.toLowerCase()] = c.url; } } catch {} })();
let VOICE = null, clipEl = null;
const pickVoice = () => { try { VOICE = (window.speechSynthesis?.getVoices?.() || []).find((v) => /^mn([-_]|$)/i.test(v.lang || "")) || null; } catch { VOICE = null; } };
try { pickVoice(); window.speechSynthesis?.addEventListener?.("voiceschanged", pickVoice); } catch {}
// sayable — TTS ганц гийгүүлэгчийг үсгийн НЭРЭЭР («эм», «бэ») уншдаг нь авиа заахын эсрэг: ганц гийгүүлэгч, й, тэмдэг,
// сунгасан авиа («м-м-м») бүхий үгсийг хасна (зөвхөн бүтэн үг, үе, ганц эгшиг үлдэнэ). Үлдэх зүйлгүй бол "" — дуугүй, зөвхөн дүрс.
const BARE = /^([бвгджзйклмнпрстфхцчшщъь])(?:-?\1)*$/i;
const sayable = (text) => String(text || "").split(/\s+/).filter((tok) => { const core = tok.replace(/[^а-яёөүА-ЯЁӨҮ-]/g, "").replace(/^-+|-+$/g, ""); return core && !BARE.test(core); }).join(" ").replace(/^[\s.,…:;+=–—-]+/, "").trim();
// Серверийн монгол дуу хоолой (/api/tts — Azure neural, нэг удаа нийлэгжүүлээд серверт хадгална): утас, таблетад
// монгол TTS ихэвчлэн суугаагүй тул үүгээр уншина. WebAudio-оор тоглуулна — iPhone дээр хүрэлтээс хойш хугацааны дараа
// (K.later) уншихад ч хаагдахгүй (AudioContext анхны даралтаар асдаг). Нэг бичлэгийг хуудсанд нэг л удаа татна.
let SRV = null; const SRVBUF = new Map(); let srvSrc = null, srvSeq = 0;
const SRVP = (async () => { try { const r = await fetch("/api/tts", { credentials: "same-origin" }); SRV = r.ok ? !!(await r.json())?.on : false; } catch { SRV = false; } })();
const srvKey = (say, rate) => (Math.round(rate * 20) / 20).toFixed(2) + "|" + say;
function srvBuf(say, rate) {
  const k = srvKey(say, rate); let p = SRVBUF.get(k);
  if (!p) {
    p = fetch("/api/tts?t=" + encodeURIComponent(say) + "&r=" + (Math.round(rate * 20) / 20).toFixed(2), { credentials: "same-origin" })
      .then((r) => { if (!r.ok) throw new Error("tts " + r.status); return r.arrayBuffer(); })
      .then((ab) => new Promise((res, rej) => { audio(); if (!AC) return rej(new Error("no audio")); const r = AC.decodeAudioData(ab, res, rej); if (r?.then) r.then(res, rej); })); // хуучин Safari: callback
    p.catch(() => SRVBUF.delete(k)); SRVBUF.set(k, p);
  }
  return p;
}
function stopVoice() { srvSeq++; try { MOUTH?.stop(); } catch {} try { srvSrc?.stop(); } catch {} srvSrc = null; try { clipEl?.pause(); } catch {} try { speechSynthesis.cancel(); } catch {} }
function srvSay(say, rate) {
  audio(); const my = ++srvSeq;
  srvBuf(say, rate).then((buf) => {
    if (my !== srvSeq || prog.mute || !AC) return;
    const go = () => { if (my !== srvSeq) return; try { srvSrc?.stop(); } catch {} const s = AC.createBufferSource(), g = AC.createGain(); g.gain.value = 1; s.buffer = buf; s.connect(g); g.connect(AC.destination); s.start(); srvSrc = s; mouthCue(say, rate, buf.duration); };
    if (AC.state === "running") go(); else AC.resume().then(go).catch(() => mouthCue(say, rate));
  }).catch(() => { if (my === srvSeq) mouthCue(say, rate); });
}
const canSpeak = (text) => !!CLIPS[String(text || "").trim().toLowerCase()] || ((!!VOICE || SRV === true) && !!sayable(text));
// Амны хөдөлгөөн (mouthCue) дуутай зэрэг эхэлнэ: бичлэг/серверийн дууны уртад тааруулна; дуу гарахгүй үед (дуугүй горим,
// монгол хоолойгүй, ганц гийгүүлэгч «м-м-м») ч амыг хөдөлгөж харуулна — эцэг эх хамт дуудна.
function speak(X, text, rate = 0.85) {
  text = String(text || "").trim(); if (!text) return false;
  if (prog.mute) { mouthCue(text, rate); return false; }
  const url = CLIPS[text.toLowerCase()];
  if (url) { try { stopVoice(); const el = clipEl = new Audio(url); el.onplaying = () => mouthCue(text, rate, el.duration); el.play().catch(() => mouthCue(text, rate)); return true; } catch {} }
  const say = sayable(text); if (!say) { mouthCue(text, rate); return false; }
  if (SRV === true) { try { speechSynthesis.cancel(); } catch {} srvSay(say, rate); return true; } // серверийн neural хоолой төхөөрөмжийнхөөс илүү
  if (!VOICE) { mouthCue(text, rate); return false; }
  try { stopVoice(); const u = new SpeechSynthesisUtterance(say); u.voice = VOICE; u.lang = VOICE.lang; u.rate = rate; u.pitch = 1.08; u.onstart = () => mouthCue(say, rate); speechSynthesis.speak(u); return true; } catch { mouthCue(text, rate); return false; }
}
// Бичлэгийг WebAudio-оор тоглуулна (iPhone дээр хүрэлтээс хойш хугацааны дараа ч хаагдахгүй); нэг url-ыг нэг л удаа татна.
const CLIPBUF = new Map();
function clipBuf(url) {
  let p = CLIPBUF.get(url);
  if (!p) {
    p = fetch(url, { credentials: "same-origin" }).then((r) => { if (!r.ok) throw new Error("clip " + r.status); return r.arrayBuffer(); })
      .then((ab) => new Promise((res, rej) => { audio(); if (!AC) return rej(new Error("no audio")); const r = AC.decodeAudioData(ab, res, rej); if (r?.then) r.then(res, rej); }));
    p.catch(() => CLIPBUF.delete(url)); CLIPBUF.set(url, p);
  }
  return p;
}
// playBuf(AudioBuffer, амны текст?) → Promise (дуусахад; дуугүй горимд шууд). stopVoice() тасалбал мөн шийдэгдэнэ.
function playBuf(buf, text) {
  return new Promise((res) => {
    audio(); if (!AC || !buf || prog.mute) { if (text) mouthCue(text, 0.85); return res(false); }
    const my = ++srvSeq, go = () => {
      if (my !== srvSeq) return res(false);
      try { srvSrc?.stop(); } catch {}
      const s = AC.createBufferSource(); s.buffer = buf; s.connect(AC.destination); srvSrc = s;
      let fin = false; const end = () => { if (!fin) { fin = true; res(true); } };
      s.onended = end; setTimeout(end, buf.duration * 1000 + 400); s.start(); if (text) mouthCue(text, 0.85, buf.duration);
    };
    if (AC.state === "running") go(); else AC.resume().then(go, () => res(false));
  });
}
// sayClip(түлхүүр, нөөц текст, амны текст?) → Promise<бичлэг тоглосон эсэх>: бичлэг байвал түүгээр, үгүй бол speak (TTS/сануулга).
async function sayClip(X, key, fallback, mouth) {
  await Promise.race([CLIPP, new Promise((r) => setTimeout(r, 1500))]);
  const url = CLIPK[key];
  if (url && !prog.mute) { try { stopVoice(); const buf = await clipBuf(url); return await playBuf(buf, mouth || fallback); } catch {} }
  if (fallback) speak(X, fallback); return false;
}
const hasClip = (key) => !!CLIPK[key];
// ---- Хүүхдийн дууг бичээд буцааж сонсгох (зөвхөн хөтөч дотор — серверт илгээхгүй, бичсэний дараа микрофоныг шууд хаана) ----
// listen({max, wait, onLevel}) → Promise<{buf, dur} | null (дуу сонсогдсонгүй)> ; микрофон боломжгүй/татгалзсан бол Error("mic").
const micOK = () => !!navigator.mediaDevices?.getUserMedia && !!(window.AudioContext || window.webkitAudioContext);
// ---- Яриа танилт (хөтчийн Web Speech, mn-MN): уншсаныг текст болгож зорилттой харьцуулна ----
// Chrome — Google, Edge — Microsoft-ын үйлчилгээгээр танина (хөтөч өөрөө илгээнэ). Дэмжихгүй (Safari, Firefox) эсвэл монгол хэл
// танигдахгүй бол srBroken — дууны түвшнээр (listen) шалгах горим руу шилжинэ.
const SRC = window.SpeechRecognition || window.webkitSpeechRecognition;
let srBroken = false;
const srOK = () => !!SRC && !srBroken;
function recognize({ timeout = 8, onSpeech } = {}) {
  return new Promise((res, rej) => {
    stopVoice(); let r;
    try { r = new SRC(); r.lang = "mn-MN"; r.interimResults = false; r.maxAlternatives = 5; r.continuous = false; } catch { srBroken = true; return rej(new Error("sr")); }
    let out = null, done = false, tm = 0;
    const fin = (v, err) => { if (done) return; done = true; clearTimeout(tm); MIC = null; try { r.abort(); } catch {} if (err) rej(err); else res(v); };
    r.onresult = (e) => { const a = []; for (const rs of e.results) for (let i = 0; i < rs.length; i++) if (rs[i]?.transcript) a.push(rs[i].transcript); if (a.length) out = a; };
    r.onspeechstart = () => onSpeech?.();
    r.onerror = (e) => {
      if (e.error === "not-allowed") fin(null, new Error("mic"));
      else if (e.error === "no-speech" || e.error === "aborted") fin(null);
      else { srBroken = true; fin(null, new Error("sr")); } // network, service-not-allowed, language-not-supported …
    };
    r.onend = () => fin(out);
    MIC = { stop: () => fin(null) };
    tm = setTimeout(() => { try { r.stop(); } catch {} setTimeout(() => fin(out), 800); }, timeout * 1000);
    try { r.start(); } catch { srBroken = true; fin(null, new Error("sr")); }
  });
}
// heardOK(танисан хувилбарууд, зорилтууд) — үг бүрийг уучлалтайгаар (хүүхдийн дуудлага, танигчийн алдаа) харьцуулна
const srNorm = (s) => String(s || "").toLowerCase().replace(/ё/g, "е").replace(/[^а-яөү\s-]/g, " ").replace(/-/g, "").replace(/\s+/g, " ").trim();
function lev(a, b) {
  const m = a.length, n = b.length; if (!m || !n) return Math.max(m, n);
  let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[n];
}
const srSim = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length, 1);
function heardOK(alts, targets) {
  for (const t of targets) {
    const tw = srNorm(t).split(" ").filter(Boolean); if (!tw.length) continue;
    for (const a of alts || []) {
      const aw = srNorm(a).split(" ").filter(Boolean); if (!aw.length) continue;
      if (srSim(aw.join(""), tw.join("")) >= 0.75) return true; // үгсийг нийлүүлж/салгаж танисан ч
      let hit = 0; for (const w of tw) if (aw.some((x) => srSim(x, w) >= (w.length <= 3 ? 0.6 : 0.7))) hit++;
      if (hit / tw.length >= (tw.length === 1 ? 1 : 0.75)) return true;
    }
  }
  return false;
}
let MIC = null;
function listen({ max = 4, wait = 5, onLevel } = {}) {
  return new Promise(async (res, rej) => {
    audio(); if (!AC || !micOK()) return rej(new Error("mic"));
    stopVoice(); MIC?.stop();
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch { return rej(new Error("mic")); }
    const sr = AC.sampleRate, src = AC.createMediaStreamSource(stream), proc = AC.createScriptProcessor(2048, 1, 1), sink = AC.createGain(); sink.gain.value = 0;
    src.connect(proc); proc.connect(sink); sink.connect(AC.destination);
    const chunks = []; let n = 0, floor = 0, floorN = 0, start = -1, lastLoud = -1, done = false;
    const stop = (out) => {
      if (done) return; done = true; MIC = null;
      try { proc.disconnect(); src.disconnect(); sink.disconnect(); } catch {} stream.getTracks().forEach((t) => t.stop()); onLevel?.(0);
      if (!out) return res(null);
      const from = Math.max(0, start - Math.round(sr * 0.15)), to = Math.min(n, lastLoud + Math.round(sr * 0.3)), len = to - from;
      if (len < sr * 0.15) return res(null);
      const buf = AC.createBuffer(1, len, sr), d = buf.getChannelData(0); let o = 0, pk = 0;
      for (const c of chunks) { const c0 = o, c1 = o + c.length; o = c1; if (c1 <= from || c0 >= to) continue; for (let i = Math.max(from, c0); i < Math.min(to, c1); i++) { const v = c[i - c0]; d[i - from] = v; pk = Math.max(pk, Math.abs(v)); } }
      if (pk > 0 && pk < 0.9) { const g = Math.min(6, 0.9 / pk); for (let i = 0; i < len; i++) d[i] *= g; } // чимээ багатай бичлэгийг тодруулна
      res({ buf, dur: len / sr });
    };
    MIC = { stop: () => stop(false) };
    proc.onaudioprocess = (e) => {
      if (done) return; const x = e.inputBuffer.getChannelData(0), c = new Float32Array(x); chunks.push(c);
      let s = 0; for (let i = 0; i < c.length; i++) s += c[i] * c[i]; const rms = Math.sqrt(s / c.length), t = n / sr; n += c.length;
      if (t < 0.25) { floor += rms; floorN++; return; } // эхний 0.25 с — орчны чимээ
      const thr = Math.max(0.012, (floor / Math.max(1, floorN)) * 3); onLevel?.(Math.min(1, rms / (thr * 4)));
      if (rms > thr) { if (start < 0) start = n - c.length; lastLoud = n; }
      if (start >= 0 && (n - lastLoud > sr * 0.9 || n - start > sr * max)) stop(true);
      else if (start < 0 && t > wait) stop(false);
    };
  });
}
/* ======================= амны хөдөлгөөн: үсэг, үгийг дуудахад ам (уруул, шүд, хэл) хэрхэн хөдлөхийг харуулна ======================= */
// Үсэг бүр → амны хэлбэр (viseme): o — ангайлт 0…1, w — өргөн (0.45 дугуй … 1.25 инээмсэглэл), r — уруулыг дугуйлах 0…1,
// t — хэл: low (доор) | tip (үзүүр дээд шүдний ард) | back (ар тал дээш), teeth — шүд ойртоно (исгэрэх), f — дээд шүд доод уруул дээр,
// z — хэлний үзүүр чичирнэ (р), c — уруул нийлнэ. tip — эцэг эх, хүүхдэд хэлэх товч заавар.
const VIS = {
  rest: { o: 0.06, w: 1, r: 0, t: "low" },
  "а": { o: 1, w: 1.02, r: 0, t: "low", tip: "Амаа том ангай" },
  "э": { o: 0.62, w: 1.15, r: 0, t: "low", tip: "Амаа дунд зэрэг ангайж, инээмсэглэ" },
  "и": { o: 0.3, w: 1.25, r: 0, t: "low", teeth: 1, tip: "Уруулаа хажуу тийш татаж инээмсэглэ" },
  "ы": { o: 0.3, w: 1.12, r: 0, t: "back", tip: "Амаа бага ангайж, хэлээ хойш тат" },
  "о": { o: 0.72, w: 0.72, r: 0.62, t: "low", tip: "Уруулаа дугуйл, амаа ангай" },
  "ө": { o: 0.55, w: 0.66, r: 0.72, t: "low", tip: "Уруулаа дугуйлж бага зэрэг урагш" },
  "у": { o: 0.36, w: 0.5, r: 1, t: "back", tip: "Уруулаа жижиг дугуй болгож урагш сунга" },
  "ү": { o: 0.3, w: 0.46, r: 1, t: "low", tip: "Уруулаа жижиг дугуйлж урагш сунга" },
  "м": { o: 0, w: 0.96, r: 0, t: "low", c: 1, tip: "Уруулаа нийлүүлж хамраараа «ммм»" },
  "б": { o: 0, w: 0.96, r: 0, t: "low", c: 1, tip: "Уруулаа нийлүүлээд нээ" },
  "п": { o: 0, w: 0.96, r: 0, t: "low", c: 1, tip: "Уруулаа нийлүүлээд агаараа үлээ" },
  "в": { o: 0.14, w: 1.05, r: 0, t: "low", f: 1, tip: "Дээд шүдээ доод уруул дээрээ тавь" },
  "ф": { o: 0.14, w: 1.05, r: 0, t: "low", f: 1, tip: "Дээд шүдээ доод уруул дээр тавьж үлээ" },
  "н": { o: 0.34, w: 1.02, r: 0, t: "tip", tip: "Хэлний үзүүрээ дээд шүднийхээ ард хүргэ" },
  "т": { o: 0.3, w: 1.02, r: 0, t: "tip", tip: "Хэлний үзүүрийг дээд шүдний ард тулгаад сална" },
  "д": { o: 0.32, w: 1.02, r: 0, t: "tip", tip: "Хэлний үзүүрийг дээд шүдний ард тулга" },
  "л": { o: 0.38, w: 1.02, r: 0, t: "tip", tip: "Хэлний үзүүр дээш, агаар хажуугаар гарна" },
  "р": { o: 0.38, w: 1, r: 0, t: "tip", z: 1, tip: "Хэлний үзүүрийг дээш өргөж чичирүүл «ррр»" },
  "с": { o: 0.12, w: 1.18, r: 0, t: "tip", teeth: 1, tip: "Шүдээ ойртуулж исгэр «ссс»" },
  "з": { o: 0.12, w: 1.16, r: 0, t: "tip", teeth: 1, tip: "Шүдээ ойртуулж «ззз»" },
  "ц": { o: 0.14, w: 1.12, r: 0, t: "tip", teeth: 1, tip: "Хэлээ тулгаад шүдээр исгэр" },
  "ш": { o: 0.22, w: 0.76, r: 0.5, t: "tip", teeth: 1, tip: "Уруулаа урагш, шүдээ ойртуулж «шшш»" },
  "ж": { o: 0.22, w: 0.76, r: 0.5, t: "tip", teeth: 1, tip: "Уруулаа урагш, шүдээ ойртуул" },
  "ч": { o: 0.22, w: 0.78, r: 0.45, t: "tip", teeth: 1, tip: "Уруулаа урагш, хэлээ тулгаад сал" },
  "щ": { o: 0.22, w: 0.76, r: 0.5, t: "tip", teeth: 1, tip: "Уруулаа урагш, шүдээ ойртуул" },
  "г": { o: 0.44, w: 1, r: 0, t: "back", tip: "Хэлний ар талаа дээш өргө" },
  "к": { o: 0.44, w: 1, r: 0, t: "back", tip: "Хэлний ар талаа дээш өргөөд сал" },
  "х": { o: 0.48, w: 1, r: 0, t: "back", tip: "Хоолойгоороо агаар гарга «ххх»" },
  "й": { o: 0.28, w: 1.22, r: 0, t: "low", teeth: 1, tip: "Инээмсэглэж «й»" },
};
const VGLIDE = { "я": ["й", "а"], "е": ["й", "э"], "ё": ["й", "о"], "ю": ["й", "у"] };
const VOWELS = new Set([..."аэиыоөуүяеёю"]);
// mouthSeq(text) → [{v, ch, i, d}] — i: тэмдэгтийн байрлал (тодруулахад), d: нэрлэсэн хугацаа (сек)
function mouthSeq(text) {
  const s = String(text || "").toLowerCase(), out = [];
  const letters = [...s].filter((c) => VIS[c] || VGLIDE[c]);
  const solo = new Set(letters).size === 1; // ганц үсгийг заах («м-м-м», «а») — удаан барина
  [...s].forEach((c, i) => {
    const seg = VGLIDE[c] || (VIS[c] && c !== "rest" ? [c] : null);
    if (!seg) { if (c === "ъ" || c === "ь") return; const p = out[out.length - 1]; if (p && p.v !== "rest") out.push({ v: "rest", ch: c, i, d: /[\s]/.test(c) ? 0.07 : 0.16 }); return; }
    seg.forEach((v, k) => {
      const p = out[out.length - 1], base = solo ? 0.55 : VOWELS.has(c) ? 0.17 : 0.11, d = seg.length > 1 && k === 0 ? 0.07 : base;
      if (p && p.v === v && p.i === i - 1 && VOWELS.has(c)) { p.d += d * 0.8; p.i2 = i; return; } // урт эгшиг (аа, оо)
      out.push({ v, ch: c, i, d });
    });
  });
  return out.slice(0, 80);
}
const MOUTH_CSS = `
.abk-mouth{position:absolute;right:max(12px,env(safe-area-inset-right));top:96px;z-index:5;width:136px;padding:8px 8px 9px;border:0;border-radius:22px;background:rgba(255,255,255,.95);box-shadow:0 6px 0 rgba(59,47,74,.12),0 10px 24px -10px rgba(59,47,74,.45);color:#3b2f4a;font:800 13px/1.2 Manrope,system-ui,sans-serif;text-align:center;pointer-events:auto;cursor:pointer;touch-action:manipulation;opacity:0;transform:translateY(-8px) scale(.94);transition:opacity .2s,transform .2s;visibility:hidden}
.abk-mouth.on{opacity:1;transform:none;visibility:visible}
.abk-mouth svg{display:block;width:120px;height:90px;margin:0 auto}
.abk-mouth .mw{display:block;margin-top:4px;font-size:22px;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.abk-mouth .mw i{font-style:normal;color:#b8afc4}.abk-mouth .mw b{color:#e11d48;font-size:1.2em}
.abk-mouth .mt{display:block;margin-top:3px;font-size:11px;font-weight:700;color:#6b5f7a;line-height:1.25;min-height:2.5em}
@media (max-width:560px){.abk-mouth{top:84px;right:8px;width:96px;padding:5px 5px 6px;border-radius:18px}.abk-mouth svg{width:84px;height:63px}.abk-mouth .mw{font-size:17px;margin-top:2px}.abk-mouth .mt{display:none}}
@media (max-height:520px){.abk-mouth{top:70px;width:110px}.abk-mouth svg{width:96px;height:68px}.abk-mouth .mt{display:none}}`;
let MOUTH = null; // одоогийн тоглоомын амны самбар (kit үүсгэнэ)
function mouthPanel(X) {
  if (!document.getElementById("abk-mouth-css")) { const st = document.createElement("style"); st.id = "abk-mouth-css"; st.textContent = MOUTH_CSS; document.head.append(st); }
  const host = X.hud(`<button type="button" class="abk-mouth" aria-label="Ам хэрхэн хөдлөхийг дахин харах" title="Ам хэрхэн хөдлөх вэ — дахин харах">
    <svg viewBox="0 0 120 90" aria-hidden="true"><defs><clipPath id="abkMc"><path class="mc"/></clipPath></defs>
      <ellipse cx="60" cy="46" rx="56" ry="42" fill="#ffd8b5"/><path d="M52 14 Q60 22 68 14" fill="none" stroke="#e8a77f" stroke-width="3" stroke-linecap="round"/>
      <path class="mc" fill="#5b1220"/>
      <g clip-path="url(#abkMc)"><rect class="tu" fill="#fff"/><rect class="tl" fill="#fff"/><ellipse class="tg" fill="#ec7a8f"/></g>
      <path class="lp" fill="none" stroke="#d9485f" stroke-linejoin="round" stroke-linecap="round"/>
      <rect class="tf" fill="#fff" rx="2"/>
    </svg><span class="mw"></span><span class="mt"></span></button>`);
  const b = host.querySelector(".abk-mouth"), $ = (s) => b.querySelector(s), mc = b.querySelectorAll(".mc");
  const P = { o: 0.06, w: 1, r: 0, tx: 0, ty: 0, te: 0, f: 0, c: 0 };
  let tl = [], t0 = 0, raf = 0, last = 0, lastText = "", lastRate = 0.85, hideT = 0, curK = -1;
  const tgtOf = (v) => { const V = VIS[v] || VIS.rest; return { o: V.c ? 0 : V.o, w: V.w, r: V.r, tx: V.t === "tip" ? 1 : 0, ty: V.t === "back" ? 1 : 0, te: V.teeth ? 1 : 0, f: V.f ? 1 : 0, c: V.c ? 1 : 0 }; };
  function draw(time) {
    const cx = 60, cy = 50, hw = 31 * P.w * (1 - 0.28 * P.r), uh = 1 + 9 * P.o, lh = 1.5 + 17 * P.o;
    const d = `M${cx - hw} ${cy} C${cx - hw * 0.55} ${cy - uh * 1.3} ${cx + hw * 0.55} ${cy - uh * 1.3} ${cx + hw} ${cy} C${cx + hw * 0.55} ${cy + lh * 1.3} ${cx - hw * 0.55} ${cy + lh * 1.3} ${cx - hw} ${cy}Z`;
    mc.forEach((m) => m.setAttribute("d", d));
    const lp = $(".lp"); lp.setAttribute("d", P.c > 0.5 ? `M${cx - hw} ${cy} Q${cx} ${cy + 3} ${cx + hw} ${cy}` : d); lp.setAttribute("stroke-width", (7 + 5 * P.r + 2 * P.c).toFixed(1));
    const tu = $(".tu"), tlw = $(".tl"), tw = hw * 1.15;
    tu.setAttribute("x", cx - tw / 2); tu.setAttribute("width", tw); tu.setAttribute("y", cy - uh * 1.1 - 2); tu.setAttribute("height", Math.max(0, 4 + 2 * P.te));
    tlw.setAttribute("x", cx - tw / 2); tlw.setAttribute("width", tw); tlw.setAttribute("y", cy + lh * (1 - P.te) * 0.95 + (P.te ? 0.5 : 2)); tlw.setAttribute("height", 3 + 3 * P.te);
    // хэл: доор (low) · үзүүр дээш (tip) · ар тал дээш (back); р — үзүүр чичирнэ
    const jit = VIS[tl[curK]?.v]?.z ? Math.sin(time / 1000 * 2 * Math.PI * 28) * 1.6 : 0, tg = $(".tg");
    tg.setAttribute("cx", cx); tg.setAttribute("rx", hw * (0.72 - 0.18 * P.tx));
    tg.setAttribute("cy", cy + lh * (0.95 - 0.75 * P.tx - 0.35 * P.ty) + jit); tg.setAttribute("ry", Math.max(2, lh * (0.55 + 0.35 * P.tx + 0.2 * P.ty)));
    const tf = $(".tf"); tf.setAttribute("opacity", P.f.toFixed(2)); tf.setAttribute("x", cx - hw * 0.5); tf.setAttribute("width", hw); tf.setAttribute("y", cy - 3); tf.setAttribute("height", 6);
  }
  function label(k) {
    const seg = tl[k]; if (!seg || seg.v === "rest") return;
    const chars = [...lastText], a = seg.i, z = seg.i2 ?? seg.i;
    let s = 0, e = chars.length; for (let j = a; j >= 0; j--) if (/\s/.test(chars[j])) { s = j + 1; break; } for (let j = z; j < chars.length; j++) if (/\s/.test(chars[j])) { e = j; break; }
    const esc = (x) => x.replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[m]);
    $(".mw").innerHTML = esc(chars.slice(s, a).join("")).replace(/^/, "<i>") + "</i><b>" + esc(chars.slice(a, z + 1).join("")) + "</b><i>" + esc(chars.slice(z + 1, e).join("")) + "</i>";
    const V = VIS[seg.v === "й" && VGLIDE[seg.ch] ? VGLIDE[seg.ch][1] : seg.v]; $(".mt").textContent = V?.tip || "";
  }
  function frame(now) {
    if (!b.isConnected) { raf = 0; return; }
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    const el = (now - t0) / 1000; let k = -1, acc = 0;
    for (let j = 0; j < tl.length; j++) { acc += tl[j].d; if (el < acc) { k = j; break; } }
    if (k !== curK) { curK = k; if (k >= 0) label(k); }
    const T = tgtOf(k >= 0 ? tl[k].v : "rest"), a = 1 - Math.exp(-dt * 24);
    for (const key in P) P[key] += (T[key] - P[key]) * a;
    draw(now);
    if (k < 0 && el > acc + 0.25) { raf = 0; clearTimeout(hideT); hideT = setTimeout(() => b.classList.remove("on"), 2500); return; }
    raf = requestAnimationFrame(frame);
  }
  const api = {
    // play(text, rate, dur) — dur (сек) мэдэгдэж байвал (бичлэгийн урт) хөдөлгөөнийг түүнд тааруулна
    play(text, rate = 0.85, dur = null) {
      const seq = mouthSeq(text); if (!seq.length || !b.isConnected) return;
      lastText = String(text); lastRate = rate;
      const nom = seq.reduce((s2, x) => s2 + x.d, 0), sc = dur && dur > 0.2 ? Math.max(0.4, Math.min(3, (dur * 0.9) / nom)) : 1 / Math.max(0.5, rate);
      tl = seq.map((x) => Object.assign({}, x, { d: x.d * sc })); t0 = performance.now() + (dur ? 60 : 0); curK = -1;
      clearTimeout(hideT); b.classList.add("on"); if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
    },
    stop() { tl = []; },
    get el() { return b; },
  };
  b.addEventListener("click", (e) => { e.stopPropagation(); if (lastText) speak(X, lastText, Math.min(lastRate, 0.7)); });
  draw(0);
  return api;
}
// Амны хөдөлгөөнийг одоогийн тоглоомын самбарт (байвал)
const mouthCue = (text, rate, dur) => { try { MOUTH?.play(text, rate, dur); } catch {} };


/* ======================= канвас: үсэг, үг (тоглоомон хэв маяг) ======================= */
let fontReady = false;
const fontP = (async () => {
  try { if (document.fonts?.load) await Promise.race([document.fonts.load(`800 80px Manrope`, "АБВӨҮабвөү"), new Promise((r) => setTimeout(r, 2500))]); } catch {}
  fontReady = true;
})();
function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const emo = (e) => { const s = String(e || ""); return [...s].length === 1 && /^[☀-➿⬀-⯿]$/.test(s) ? s + "️" : s; };
// Нэг тэмдэгт: бараан ирмэг, дээрээс цайвар градиент, зөөлөн сүүдэр
function paintGlyph(c, ch, x, y, px, cols) {
  const [base, light, dark] = cols;
  c.save(); c.font = `800 ${px}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "alphabetic";
  const m = c.measureText(ch), asc = m.actualBoundingBoxAscent || px * 0.72, desc = m.actualBoundingBoxDescent || 0, by = y + (asc - desc) / 2;
  c.fillStyle = dark; c.fillText(ch, x, by + px * 0.045);
  const gr = c.createLinearGradient(0, by - asc, 0, by + desc); gr.addColorStop(0, light); gr.addColorStop(0.42, base); gr.addColorStop(1, base);
  c.shadowColor = "rgba(60,30,10,.18)"; c.shadowBlur = px * 0.05; c.shadowOffsetY = px * 0.02;
  c.fillStyle = gr; c.fillText(ch, x, by);
  c.restore();
}
// paintWord — үсэг бүрийг төрлөөр будна. o = {maxW, hl: индекс | [эхлэл, төгсгөл), cols: [үндсэн, цайвар, бараан] (нэг өнгө)}
function paintWord(c, word, cx, cy, px, o = {}) {
  const chars = [...String(word)], gap = px * 0.012;
  const meas = () => { c.font = `800 ${px}px ${FONT}`; const ws = chars.map((ch) => c.measureText(ch).width); return [ws, ws.reduce((a, b) => a + b, 0) + gap * (chars.length - 1)]; };
  let [ws, tw] = meas();
  if (o.maxW && tw > o.maxW) { px *= o.maxW / tw; [ws, tw] = meas(); }
  const hl = o.hl == null ? null : Array.isArray(o.hl) ? o.hl : [o.hl, o.hl + 1];
  let x = cx - tw / 2;
  if (hl) { let x0 = x, x1 = x; chars.forEach((ch, i) => { if (i < hl[0]) x0 += ws[i] + gap; if (i < hl[1]) x1 += ws[i] + gap; }); x1 -= gap;
    c.save(); c.fillStyle = "rgba(255,214,77,.9)"; c.shadowColor = "rgba(255,190,40,.9)"; c.shadowBlur = px * 0.3; rr(c, x0 - px * 0.1, cy - px * 0.58, x1 - x0 + px * 0.2, px * 1.12, px * 0.3); c.fill(); c.restore(); }
  chars.forEach((ch, i) => { const w = ws[i]; if (ch !== " ") paintGlyph(c, ch, x + w / 2, cy, px, o.cols || TYPE_COL[typeOf(ch)]); x += w + gap; });
  return px;
}
const shade = (hex, k) => { const n = parseInt(String(hex).slice(1, 7), 16); const f = (v) => Math.round(clamp(k < 0 ? v * (1 + k) : v + (255 - v) * k, 0, 255)); return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, "0")).join(""); };
const hexA = (hex, a) => { const n = parseInt(String(hex).slice(1, 7), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
const escH = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
// Эможигүй (эсвэл эможи нь өөр утгатай) зургууд — канвас дээр зурна: (c, төв x, төв y, хэмжээ s) — ойролцоогоор ±0.45s дотор
const DRAW = {
  "#ger": (c, x, y, s) => { // монгол гэр: хана, хээтэй тууз, бөмбөгөр дээвэр, тооно, улбар шар хаалга
    const L = x - s * 0.4, R = x + s * 0.4, T0 = y - s * 0.02, B = y + s * 0.3;
    c.fillStyle = "rgba(70,90,50,.2)"; c.beginPath(); c.ellipse(x, B + s * 0.02, s * 0.47, s * 0.055, 0, 0, TAU); c.fill();
    c.lineJoin = "round"; c.lineWidth = s * 0.016; c.strokeStyle = "#cdb99a";
    c.fillStyle = "#fffaf0"; c.beginPath(); c.moveTo(L, T0); c.lineTo(R, T0); c.lineTo(R, B); c.quadraticCurveTo(x, B + s * 0.06, L, B); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#ff6b6b"; c.fillRect(L + s * 0.008, T0 + s * 0.05, R - L - s * 0.016, s * 0.05);
    c.fillStyle = "#ffe08a"; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(L + s * 0.05 + (i * (R - L - s * 0.1)) / 7, T0 + s * 0.075, s * 0.012, 0, TAU); c.fill(); }
    c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(L - s * 0.06, T0 + s * 0.015); c.quadraticCurveTo(x - s * 0.3, y - s * 0.24, x - s * 0.1, y - s * 0.33);
    c.lineTo(x + s * 0.1, y - s * 0.33); c.quadraticCurveTo(x + s * 0.3, y - s * 0.24, R + s * 0.06, T0 + s * 0.015); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = "#e0a15a"; c.lineWidth = s * 0.014; [-1, 1].forEach((k) => { c.beginPath(); c.moveTo(x + k * s * 0.08, y - s * 0.3); c.quadraticCurveTo(x + k * s * 0.24, y - s * 0.16, x + k * s * 0.42, T0 + s * 0.01); c.stroke(); });
    c.fillStyle = "#ff8a3d"; c.beginPath(); c.ellipse(x, y - s * 0.33, s * 0.11, s * 0.035, 0, 0, TAU); c.fill();
    rr(c, x - s * 0.085, y + s * 0.09, s * 0.17, s * 0.235, s * 0.025); c.fill();
    c.strokeStyle = "#c8601e"; c.lineWidth = s * 0.012; rr(c, x - s * 0.06, y + s * 0.115, s * 0.12, s * 0.185, s * 0.015); c.stroke();
    c.beginPath(); c.moveTo(x, y + s * 0.115); c.lineTo(x, y + s * 0.3); c.stroke();
  },
  "#peas": (c, x, y, s) => { // вандуй: нээгдсэн хальсанд 5 бөөрөнхий үр
    c.save(); c.translate(x, y); c.rotate(-0.42);
    c.fillStyle = "#3e9b3a"; c.beginPath(); c.moveTo(-s * 0.46, 0); c.quadraticCurveTo(0, -s * 0.36, s * 0.46, 0); c.quadraticCurveTo(0, s * 0.22, -s * 0.46, 0); c.fill();
    c.fillStyle = "#b8e994"; c.beginPath(); c.moveTo(-s * 0.4, -s * 0.02); c.quadraticCurveTo(0, -s * 0.24, s * 0.4, -s * 0.02); c.quadraticCurveTo(0, s * 0.08, -s * 0.4, -s * 0.02); c.fill();
    for (let i = 0; i < 5; i++) { const u = 1 - ((i - 2) / 2) ** 2, px = -s * 0.24 + i * s * 0.12, py = -s * (0.05 + 0.035 * u), r = s * (0.052 + 0.014 * u);
      const g = c.createRadialGradient(px - r * 0.35, py - r * 0.45, r * 0.08, px, py, r); g.addColorStop(0, "#e3ffbf"); g.addColorStop(0.5, "#7ccf4a"); g.addColorStop(1, "#4a9e2c"); c.fillStyle = g; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill(); }
    c.strokeStyle = "#3e9b3a"; c.lineWidth = s * 0.03; c.lineCap = "round"; c.beginPath(); c.moveTo(s * 0.44, -s * 0.01); c.quadraticCurveTo(s * 0.55, -s * 0.12, s * 0.5, -s * 0.21); c.stroke();
    c.restore();
  },
  "#sugar": (c, x, y, s) => { // ёотон: тавган дээр гурван цагаан шоо
    c.fillStyle = "#9fd8ff"; c.beginPath(); c.ellipse(x, y + s * 0.3, s * 0.44, s * 0.09, 0, 0, TAU); c.fill(); c.fillStyle = "#cdeeff"; c.beginPath(); c.ellipse(x, y + s * 0.285, s * 0.33, s * 0.055, 0, 0, TAU); c.fill();
    const cube = (cx, cy, a) => {
      c.lineJoin = "round"; c.lineWidth = s * 0.012; c.strokeStyle = "#b9c3d3";
      const f = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); c.fill(); c.stroke(); };
      f([[cx, cy - a], [cx + a * 0.87, cy - a * 0.5], [cx, cy], [cx - a * 0.87, cy - a * 0.5]], "#ffffff");
      f([[cx - a * 0.87, cy - a * 0.5], [cx, cy], [cx, cy + a], [cx - a * 0.87, cy + a * 0.5]], "#eef1f6");
      f([[cx, cy], [cx + a * 0.87, cy - a * 0.5], [cx + a * 0.87, cy + a * 0.5], [cx, cy + a]], "#dbe2ec");
      c.fillStyle = "#c6d0de"; [[-0.4, 0.3], [-0.55, 0.6], [0.35, 0.2], [0.55, 0.55], [0.1, -0.55]].forEach(([u, v]) => c.fillRect(cx + u * a, cy + v * a, s * 0.012, s * 0.012));
    };
    cube(x - s * 0.17, y + s * 0.05, s * 0.2); cube(x + s * 0.17, y + s * 0.08, s * 0.2); cube(x, y - s * 0.17, s * 0.2);
  },
  "#brush": (c, x, y, s) => { // щётка: модон биетэй, бариултай сойз
    c.save(); c.translate(x, y + s * 0.04); c.rotate(-0.35);
    c.fillStyle = "#f3e3c3"; rr(c, -s * 0.36, s * 0.02, s * 0.72, s * 0.17, s * 0.03); c.fill();
    c.strokeStyle = "#cfb488"; c.lineWidth = s * 0.012; for (let i = 0; i < 13; i++) { const bx = -s * 0.33 + i * s * 0.055; c.beginPath(); c.moveTo(bx, s * 0.035); c.lineTo(bx, s * 0.18); c.stroke(); }
    const g = c.createLinearGradient(0, -s * 0.12, 0, s * 0.04); g.addColorStop(0, "#e2a266"); g.addColorStop(1, "#b9733a"); c.fillStyle = g; rr(c, -s * 0.4, -s * 0.1, s * 0.8, s * 0.14, s * 0.07); c.fill();
    c.fillStyle = "#3f8fd8"; [-0.13, 0.13].forEach((k) => c.fillRect(k * s - s * 0.02, -s * 0.17, s * 0.04, s * 0.08));
    c.fillStyle = "#5fb3f0"; rr(c, -s * 0.24, -s * 0.27, s * 0.48, s * 0.11, s * 0.055); c.fill();
    c.fillStyle = "rgba(255,255,255,.5)"; rr(c, -s * 0.19, -s * 0.255, s * 0.3, s * 0.03, s * 0.015); c.fill();
    c.restore();
  },
  "#skirt": (c, x, y, s) => { // юбка: хуниастай, долгионтой захтай
    const top = y - s * 0.28, bot = y + s * 0.3, wt = s * 0.25, wb = s * 0.44, n = 6;
    const g = c.createLinearGradient(0, top, 0, bot); g.addColorStop(0, "#ff9cc2"); g.addColorStop(1, "#f25d93"); c.fillStyle = g;
    c.beginPath(); c.moveTo(x - wt, top); c.lineTo(x + wt, top); c.lineTo(x + wb, bot);
    for (let i = 0; i < n; i++) { const x0 = x + wb - (2 * wb * i) / n, x1 = x + wb - (2 * wb * (i + 1)) / n; c.quadraticCurveTo((x0 + x1) / 2, bot + s * 0.08, x1, bot); }
    c.closePath(); c.fill();
    c.strokeStyle = "rgba(160,30,80,.32)"; c.lineWidth = s * 0.014; for (let i = 1; i < n; i++) { const f = -1 + (2 * i) / n; c.beginPath(); c.moveTo(x + f * wt, top + s * 0.06); c.lineTo(x + f * wb, bot + s * 0.03); c.stroke(); }
    c.fillStyle = "#c2185b"; rr(c, x - wt - s * 0.02, top - s * 0.05, (wt + s * 0.02) * 2, s * 0.085, s * 0.03); c.fill();
    c.fillStyle = "#ffd84d"; c.beginPath(); c.arc(x, top - s * 0.008, s * 0.032, 0, TAU); c.fill();
  },
};

/* ======================= HUD-ийн загвар (CSP: style-src 'unsafe-inline' зөвшөөрөгдсөн) ======================= */
const CSS = `
.abk{position:absolute;inset:0;pointer-events:none;color:#3b2f4a;font:800 16px/1.2 Manrope,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.abk button{color:inherit;cursor:pointer;touch-action:none;-webkit-tap-highlight-color:transparent}
.abk-ov,.abk-ov button{touch-action:pan-y}
.abk-top{position:absolute;left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));top:12px;display:flex;align-items:center;gap:10px}
.abk-sp{flex:1;min-width:0}
.abk .abk-b{position:relative;display:grid;place-items:center;flex:none;width:68px;height:68px;padding:0;border:0;border-radius:24px;background:linear-gradient(180deg,#fff 0%,#fff3da 100%);box-shadow:0 6px 0 #ecc98d,0 14px 24px -10px rgba(90,55,20,.55),inset 0 2px 0 rgba(255,255,255,.9);font:400 34px/1 ${EMO};transition:transform .14s cubic-bezier(.3,1.7,.5,1),box-shadow .14s,filter .2s}
.abk-b::after{content:"";position:absolute;left:14%;right:14%;top:7%;height:28%;border-radius:20px;background:linear-gradient(180deg,rgba(255,255,255,.9),rgba(255,255,255,0));pointer-events:none}
.abk-b:hover{transform:translateY(-2px) scale(1.05)}
.abk-b:active{transform:translateY(5px) scale(.95);box-shadow:0 1px 0 #ecc98d,0 6px 12px -6px rgba(90,55,20,.5),inset 0 2px 0 rgba(255,255,255,.9)}
.abk-b:focus-visible,.abk-stone:focus-visible{outline:4px solid #2f78ea;outline-offset:4px}
.abk-b.pri{background:linear-gradient(180deg,#ffe27a 0%,#ffc23a 100%);box-shadow:0 6px 0 #d8971a,0 14px 24px -10px rgba(150,90,0,.6),inset 0 2px 0 rgba(255,255,255,.7)}
.abk-b.go{background:linear-gradient(180deg,#9af3c2 0%,#3ccb8c 100%);box-shadow:0 6px 0 #1f9a62,0 14px 24px -10px rgba(10,110,60,.55),inset 0 2px 0 rgba(255,255,255,.6)}
.abk .abk-b.wide{display:inline-flex;align-items:center;justify-content:center;gap:10px;width:auto;min-width:136px;padding:0 24px;font-size:32px}
.abk-b.wide span{font:800 17px/1.1 Manrope,system-ui,sans-serif;letter-spacing:-.01em;color:#4a2f00}
.abk-b.go.wide span{color:#0b4a2c}
.abk .abk-b.sm{width:54px;height:54px;border-radius:18px;font-size:25px;box-shadow:0 4px 0 #ecc98d,0 10px 18px -10px rgba(90,55,20,.5),inset 0 2px 0 rgba(255,255,255,.9)}
.abk-b.glow{animation:abk-glow 1.1s ease-in-out infinite}
.abk-b[hidden],.abk [hidden]{display:none!important}
.abk-prog{display:flex;align-items:center;gap:6px;min-width:0;padding:7px 12px 7px 7px;border-radius:999px;background:rgba(255,255,255,.92);box-shadow:0 6px 0 rgba(236,201,141,.95),0 12px 22px -12px rgba(90,55,20,.5)}
.abk-lv{display:grid;place-items:center;flex:none;width:46px;height:46px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3b0,#ffc23a 60%,#f0a00c);color:#7a4300;font-size:22px;box-shadow:inset 0 -3px 0 rgba(0,0,0,.12)}
.abk-dots{display:flex;gap:5px}
.abk-dot{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#f3e8d4;box-shadow:inset 0 2px 4px rgba(120,80,30,.25);font:400 19px/1 ${EMO}}
.abk-dot.cur{background:#fff;box-shadow:inset 0 0 0 3px #ffc23a}
.abk-dot.on{background:#fff6cf;box-shadow:inset 0 0 0 2px #ffd34d;animation:abk-pop .55s cubic-bezier(.3,1.9,.5,1)}
.abk-tools{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);display:flex;gap:16px}
.abk-hint{position:absolute;left:max(12px,env(safe-area-inset-left));bottom:14px;max-width:min(330px,calc(50% - 130px));padding:8px 13px;border-radius:16px;background:rgba(255,255,255,.93);box-shadow:0 8px 20px -10px rgba(60,40,20,.45);font:700 12.5px/1.35 Manrope,system-ui,sans-serif;color:#5b4a6b}
.abk-hint b{display:block;font:800 21px/1.15 Manrope,system-ui,sans-serif;color:#3b2f4a;overflow-wrap:anywhere}
.abk .abk-mute{position:absolute;right:max(12px,env(safe-area-inset-right));bottom:18px}
.abk .abk-mic{position:absolute;right:max(12px,env(safe-area-inset-right));bottom:96px;width:82px;height:82px;font-size:38px;background:linear-gradient(180deg,#ffd3dc 0%,#ff8fa6 100%);box-shadow:0 6px 0 #e0607c,0 14px 24px -10px rgba(150,30,60,.55),inset 0 2px 0 rgba(255,255,255,.7)}
.abk .abk-mic.ask{animation:abk-mic 1s ease-in-out infinite}
.abk .abk-mic.rec{background:linear-gradient(180deg,#ff8a8a 0%,#ef3f4f 100%);box-shadow:0 6px 0 #b4232f,0 14px 24px -10px rgba(150,30,60,.6)}
.abk .abk-mic.busy{opacity:.75}
.abk .abk-said{position:absolute;right:calc(max(12px,env(safe-area-inset-right)) + 96px);bottom:104px}
.abk-lvl{position:absolute;inset:-8px;border-radius:30px;border:5px solid rgba(239,63,79,.55);transform:scale(var(--l,0));opacity:var(--o,0);transition:transform .08s,opacity .2s;pointer-events:none}
@keyframes abk-mic{0%,100%{transform:scale(1)}50%{transform:scale(1.12);box-shadow:0 6px 0 #e0607c,0 0 0 14px rgba(255,143,166,.45)}}
.abk-ov{position:absolute;inset:0;z-index:3;display:grid;place-items:center;padding:14px;overflow:auto;pointer-events:auto;background:radial-gradient(120% 90% at 50% 35%,rgba(255,248,225,.25),rgba(60,120,190,.42));-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);animation:abk-fade .3s ease both}
.abk-card{position:relative;width:min(700px,100%);margin:auto;padding:22px 20px 26px;border-radius:34px;background:linear-gradient(180deg,#fffdf7,#fff1d6);box-shadow:0 12px 0 #edcb92,0 34px 60px -22px rgba(60,35,10,.6),inset 0 3px 0 #fff;text-align:center;animation:abk-in .5s cubic-bezier(.3,1.5,.5,1) both}
.abk-ttl{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;margin:0 0 4px;font-size:clamp(20px,3.6vw,28px);letter-spacing:-.01em}
.abk-ttl i{font:400 1.35em/1 ${EMO};font-style:normal}
.abk-sub{position:relative;margin:0 0 8px;font:700 13px/1.4 Manrope,system-ui,sans-serif;color:#8a7a95}
.abk-path{display:flex;flex-wrap:wrap;justify-content:center;gap:22px 16px;padding:42px 4px 28px}
.abk .abk-stone{position:relative;display:grid;place-items:center;width:80px;height:72px;padding:0;border:0;border-radius:46% 54% 44% 56%/55% 48% 52% 45%;background:radial-gradient(circle at 40% 30%,#fff,#ebe3d5 55%,#d2c6b0);box-shadow:0 6px 0 #b9ab92,0 14px 20px -10px rgba(60,40,20,.5);font-size:30px;color:#6b5a48;transition:transform .15s cubic-bezier(.3,1.7,.5,1)}
.abk-stone:nth-child(even){margin-top:30px}
.abk-stone:hover{transform:translateY(-3px) scale(1.06)}
.abk-stone:active{transform:translateY(3px) scale(.95)}
.abk-stone.done{background:radial-gradient(circle at 40% 30%,#efffe6,#a3e28e 55%,#6cc45a);box-shadow:0 6px 0 #4f9e40,0 14px 20px -10px rgba(30,80,20,.5);color:#245c1c}
.abk-stone.cur{background:radial-gradient(circle at 40% 30%,#fffbe0,#ffd95a 55%,#ffb31a);box-shadow:0 6px 0 #d18a0c,0 14px 22px -10px rgba(150,90,0,.55);color:#7a4300;animation:abk-bob 1.6s ease-in-out infinite}
.abk .abk-stone.lock{opacity:.55;cursor:default;filter:grayscale(.4);font:400 26px/1 ${EMO}}
.abk-ss{position:absolute;left:50%;bottom:-25px;transform:translateX(-50%);font:400 16px/1 ${EMO};letter-spacing:-3px;white-space:nowrap}
.abk-ss i{font-style:normal;filter:grayscale(1) opacity(.3)}
.abk-me{position:absolute;left:50%;top:-42px;transform:translateX(-50%);font:400 36px/1 ${EMO};animation:abk-hop 1s ease-in-out infinite}
.abk-row{position:relative;display:flex;flex-wrap:wrap;justify-content:center;gap:16px;margin-top:18px}
.abk-stars{position:relative;display:flex;justify-content:center;align-items:flex-end;gap:8px;margin:4px 0}
.abk-star{display:inline-block;font:400 64px/1 ${EMO};opacity:0;animation:abk-star .7s cubic-bezier(.3,1.9,.5,1) forwards;filter:drop-shadow(0 6px 6px rgba(160,100,0,.35))}
.abk-star:nth-child(2){font-size:84px}
.abk-star.off{filter:grayscale(1) opacity(.28)}
.abk-stk{position:relative;display:inline-grid;justify-items:center;gap:2px;margin:14px auto 0;padding:14px 26px 12px;border-radius:26px;background:linear-gradient(160deg,#fff,#ffeef6);box-shadow:0 6px 0 #f2c3d6,0 18px 30px -16px rgba(120,40,80,.5);overflow:hidden;opacity:0;animation:abk-in .6s cubic-bezier(.3,1.6,.5,1) 1.5s forwards}
.abk-stk::after{content:"";position:absolute;top:-20%;bottom:-20%;left:-60%;width:40%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.95),transparent);transform:skewX(-18deg);animation:abk-shine 1.8s ease-in-out 2.1s infinite}
.abk-stk-e{font:400 76px/1.05 ${EMO};animation:abk-wiggle 2.4s ease-in-out 2.2s infinite}
.abk-stk b{font-size:19px}
.abk-stk small{font:800 12px/1 Manrope,system-ui,sans-serif;color:#d2457e;letter-spacing:.06em;text-transform:uppercase}
.abk-burst{position:absolute;left:50%;top:96px;width:380px;height:380px;margin:-190px 0 0 -190px;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(255,206,70,.32) 0 10deg,transparent 10deg 20deg);-webkit-mask:radial-gradient(circle,#000 28%,transparent 70%);mask:radial-gradient(circle,#000 28%,transparent 70%);animation:abk-spin 16s linear infinite;pointer-events:none}
.abk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:12px;padding:10px 2px;max-height:min(56vh,460px);overflow:auto}
.abk-sti{display:grid;justify-items:center;gap:4px;padding:10px 6px;border-radius:20px;background:#fff;box-shadow:0 4px 0 #efd9b5;font:800 12.5px/1.2 Manrope,system-ui,sans-serif}
.abk-sti span{font:400 46px/1.1 ${EMO}}
.abk-sti.lock span{filter:grayscale(1) brightness(1.7) opacity(.4)}
.abk .abk-x{position:absolute;right:12px;top:12px;z-index:1}
.abk-banner{position:absolute;left:50%;top:44%;display:grid;justify-items:center;gap:12px;pointer-events:none;animation:abk-banner 1.9s cubic-bezier(.3,1.4,.5,1) both}
.abk-banner .abk-lv{width:112px;height:112px;font-size:54px;box-shadow:inset 0 -6px 0 rgba(0,0,0,.12),0 18px 30px -12px rgba(150,90,0,.6)}
.abk-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;max-width:92vw}
.abk-chip{display:grid;place-items:center;min-width:58px;height:62px;padding:0 12px;border-radius:18px;background:#fffaf0;box-shadow:0 5px 0 #ecc98d,0 12px 20px -10px rgba(90,55,20,.5);font-size:38px;opacity:0;animation:abk-star .5s cubic-bezier(.3,1.9,.5,1) forwards}
.abk-chip.v{color:#e23d4f}.abk-chip.c{color:#2f6be0}.abk-chip.s{color:#66738a}
.abk-fly{position:absolute;left:0;top:0;z-index:2;font:400 46px/1 ${EMO};pointer-events:none;filter:drop-shadow(0 4px 6px rgba(150,90,0,.45))}
@keyframes abk-fade{from{opacity:0}}
@keyframes abk-in{from{opacity:0;transform:translateY(24px) scale(.85)}to{opacity:1;transform:none}}
@keyframes abk-pop{0%{transform:scale(.4)}60%{transform:scale(1.35)}100%{transform:scale(1)}}
@keyframes abk-star{0%{opacity:0;transform:scale(0) rotate(-40deg)}100%{opacity:1;transform:scale(1) rotate(0)}}
@keyframes abk-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes abk-hop{0%,100%{transform:translate(-50%,0)}40%{transform:translate(-50%,-10px)}}
@keyframes abk-shine{0%{left:-60%}60%,100%{left:130%}}
@keyframes abk-wiggle{0%,100%{transform:rotate(0)}10%{transform:rotate(-10deg)}20%{transform:rotate(9deg)}30%{transform:rotate(-5deg)}40%{transform:rotate(0)}}
@keyframes abk-spin{to{transform:rotate(360deg)}}
@keyframes abk-glow{0%,100%{box-shadow:0 6px 0 #1f9a62,0 0 0 0 rgba(60,203,140,0)}50%{box-shadow:0 6px 0 #1f9a62,0 0 0 12px rgba(60,203,140,.45)}}
@keyframes abk-banner{0%{opacity:0;transform:translate(-50%,-30%) scale(.6)}16%{opacity:1;transform:translate(-50%,-50%) scale(1.07)}26%{transform:translate(-50%,-50%) scale(1)}84%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-75%) scale(.9)}}
@media (max-width:560px){
  .abk-top{left:8px;right:8px;top:8px;gap:6px}
  .abk .abk-b{width:64px;height:64px;border-radius:22px;font-size:30px}
  .abk .abk-b.wide{min-width:120px;padding:0 18px}
  .abk .abk-b.sm{width:52px;height:52px}
  .abk-prog{gap:4px;padding:5px 9px 5px 5px}
  .abk-lv{width:38px;height:38px;font-size:19px}
  .abk-dots{gap:3px}.abk-dot{width:22px;height:22px;font-size:14px}
  .abk-hint{left:8px;right:8px;bottom:92px;max-width:none;padding:6px 10px;text-align:center;font-size:11.5px}
  .abk-hint b{display:inline;margin-right:6px;font-size:17px}
  .abk-tools{bottom:12px;gap:12px}
  .abk-mute{right:8px;bottom:18px}
  .abk .abk-mic{right:8px;bottom:154px;width:70px;height:70px;font-size:32px}
  .abk .abk-said{right:86px;bottom:160px}
  .abk-card{padding:18px 12px 22px;border-radius:28px}
  .abk-path{gap:18px 10px;padding:38px 0 26px}
  .abk .abk-stone{width:66px;height:60px;font-size:25px}
  .abk-stone:nth-child(even){margin-top:24px}
  .abk-star{font-size:50px}.abk-star:nth-child(2){font-size:64px}
  .abk-stk-e{font-size:62px}
}
@media (max-height:520px){
  .abk-top{top:6px;gap:8px}.abk-tools{bottom:8px;gap:12px}.abk-mute{bottom:8px}.abk .abk-mic{bottom:70px}.abk .abk-said{bottom:72px;right:84px}
  .abk .abk-b:not(.sm):not(.wide){width:56px;height:56px;border-radius:20px;font-size:26px}
  .abk .abk-b.sm{width:48px;height:48px;font-size:22px}
  .abk-prog{padding:4px 10px 4px 4px}.abk-lv{width:38px;height:38px;font-size:18px}.abk-dot{width:24px;height:24px;font-size:15px}
  .abk-hint{bottom:8px;max-width:min(250px,calc(50% - 140px));padding:5px 10px}.abk-hint b{font-size:16px}.abk-hint span{font-size:10.5px}
  .abk-path{padding:30px 0 22px}.abk-card{padding:14px 14px 18px}
  .abk-star{font-size:46px}.abk-star:nth-child(2){font-size:58px}.abk-stk{margin-top:6px;padding:8px 20px 8px}.abk-stk-e{font-size:50px}.abk-row{margin-top:10px}
}
@media (prefers-reduced-motion:reduce){.abk *{animation-duration:.01s!important;animation-iteration-count:1!important;transition:none!important}}
`;
function injectCSS() { if (document.getElementById("abk-css")) return; const s = document.createElement("style"); s.id = "abk-css"; s.textContent = CSS; document.head.append(s); }

/* ======================= баатар «Баатар»: хэлбэрийн профиль, бүтэц (модулийн түвшинд нэг удаа — CPU) ======================= */
// spaced([[r, y]…], n) — Catmull-Rom муруйг нумын уртаар жигд n+1 цэг болгоно (LatheGeometry-ийн v = нумын урт → хээ сунахгүй)
function spaced(P, n) {
  const D = [];
  for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)];
    for (let s = 0; s < 16; s++) { const t = s / 16, t2 = t * t, t3 = t2 * t;
      const f = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3); D.push([f(0), f(1)]); } }
  D.push(P[P.length - 1].slice());
  const L = [0]; for (let i = 1; i < D.length; i++) L.push(L[i - 1] + Math.hypot(D[i][0] - D[i - 1][0], D[i][1] - D[i - 1][1]));
  const out = []; let j = 1;
  for (let k = 0; k <= n; k++) { const s = (k / n) * L[L.length - 1]; while (j < L.length - 1 && L[j] < s) j++; const u = (s - L[j - 1]) / Math.max(1e-9, L[j] - L[j - 1]);
    out.push([Math.max(0, lerp(D[j - 1][0], D[j][0], u)), lerp(D[j - 1][1], D[j][1], u)]); }
  return out;
}
// vOf(профиль, y) — профилийн y өндөр дэх v (0 — эхний цэг, 1 — сүүлчийнх); rOf — тэр өндрийн радиус
const vOf = (P, y) => { for (let k = 1; k < P.length; k++) { const a = P[k - 1][1], b = P[k][1]; if (a !== b && (y - a) * (y - b) <= 0) return (k - 1 + (y - a) / (b - a)) / (P.length - 1); } return y < P[0][1] ? 0 : 1; };
const rOf = (P, y) => { for (let k = 1; k < P.length; k++) { const a = P[k - 1][1], b = P[k][1]; if (a !== b && (y - a) * (y - b) <= 0) return lerp(P[k - 1][0], P[k][0], (y - a) / (b - a)); } return P[y < P[0][1] ? 0 : P.length - 1][0]; };
// Профиль (r, y) — доороос дээш (гадагш харсан нүүр). Дээл зууван: z-ийг HOZ-оор шахна. Бөөрөнхий өргөн бие (сахиус дүр): цээж r ≈ 0.32,
// хүзүү y ≈ 1.12, толгойн төв ≈ 1.39, малгайн зангиа ≈ 2.0 → толгой+малгай ≈ 45%.
const HOZ = 0.84, HEADR = [0.31, 0.29, 0.28];
const HPF = {
  torso: spaced([[0.27, 0.6], [0.29, 0.66], [0.308, 0.74], [0.317, 0.82], [0.311, 0.9], [0.289, 0.97], [0.246, 1.03], [0.186, 1.075], [0.126, 1.105], [0.094, 1.122]], 22),
  skirt: spaced([[0.1, 0.345], [0.22, 0.33], [0.33, 0.318], [0.369, 0.326], [0.379, 0.354], [0.371, 0.4], [0.351, 0.47], [0.323, 0.55], [0.299, 0.62], [0.284, 0.68]], 22),
  sash: spaced([[0.29, 0.578], [0.319, 0.594], [0.328, 0.645], [0.319, 0.697], [0.29, 0.712]], 8),
  collar: spaced([[0.092, 1.086], [0.11, 1.1], [0.114, 1.13], [0.106, 1.149], [0.086, 1.154]], 8),
  crown: spaced([[0.292, -0.012], [0.297, 0.05], [0.285, 0.115], [0.252, 0.18], [0.2, 0.25], [0.136, 0.315], [0.074, 0.37], [0.024, 0.41], [0, 0.424]], 18),
  brim: spaced([[0.284, -0.008], [0.312, -0.028], [0.35, -0.018], [0.374, 0.016], [0.394, 0.066], [0.403, 0.094], [0.393, 0.104], [0.374, 0.082], [0.338, 0.036], [0.298, 0.014]], 14),
  tassel: [],
  upArm: spaced([[0, -0.172], [0.05, -0.168], [0.076, -0.15], [0.083, -0.09], [0.087, -0.02], [0.083, 0.04], [0.052, 0.082], [0, 0.092]], 12),
  foArm: spaced([[0.064, -0.172], [0.094, -0.188], [0.106, -0.172], [0.1, -0.122], [0.085, -0.062], [0.078, 0.0], [0.062, 0.04], [0, 0.056]], 12),
  shaft: spaced([[0.078, -0.2], [0.077, -0.12], [0.08, -0.04], [0.088, 0.03], [0.093, 0.05], [0.072, 0.058]], 8),
  ribbon: spaced([[0, -0.2], [0.012, -0.196], [0.02, -0.17], [0.022, -0.06], [0.018, -0.01], [0, 0.004]], 8),
};
// залаа: оройн шар торгоны дээгүүр (0.013 зайтай), доод ирмэг нь бага зэрэг дэлбэрсэн
{ const C = HPF.crown, T0 = 0.295, out = [[rOf(C, T0) + 0.004, T0 - 0.022]]; for (const [r, y] of C) if (y >= T0) out.push([r + 0.013, y + 0.005]); out[out.length - 1] = [0, out[out.length - 1][1] + 0.01]; HPF.tassel = spaced(out, 10); }
// Энгэрийн зах (u — тойргийн хэсэг: 0.5 урд, 0.25 баатрын баруун тал; y — өндөр): хүзүүнээс баруун суга руу муруйж, хажуугаар бүс хүртэл
const LAPEL = [[0.5, 1.104], [0.44, 1.05], [0.37, 0.98], [0.318, 0.89], [0.292, 0.78], [0.284, 0.6]];
// headR(нэгж чиглэл) — бөмбөрцгийг хүүхдийн толгой болгох радиусын үржвэр (бөөрөнхий хацар, бага зэрэг нарийн эрүү)
const headR = (x, y, z) => 1 + 0.055 * Math.exp(-((y + 0.36) ** 2) / 0.05) * clamp(z + 0.25, 0, 1) * clamp(Math.abs(x) * 2.4, 0, 1) - 0.09 * Math.max(0, -y - 0.58);
const HTX = {};
// heroCanvas(нэр, w, h, draw) — баатрын бүтцийн канвас (нэг удаа зурна; туршилт бүр өөрийн CanvasTexture-ээр ашиглана)
const heroCanvas = (name, w, h, draw) => HTX[name] ||= (() => { const c = document.createElement("canvas"); c.width = w; c.height = h; try { draw(c.getContext("2d"), w, h); } catch (e) { console.error(e); } return c; })();
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// sphPix — бөмбөрцгийн (rotateY(−π/2): оёдол нь ард, урд нь +z) бүтцийг цэг бүрээр: fn(x, y, z) → [r, g, b]
const sphPix = (x, w, h, fn) => { const im = x.createImageData(w, h), d = im.data;
  for (let j = 0; j < h; j++) { const th = ((j + 0.5) / h) * Math.PI, s = Math.sin(th), c = Math.cos(th);
    for (let i = 0; i < w; i++) { const ph = ((i + 0.5) / w) * TAU, o = (j * w + i) * 4, v = fn(-Math.sin(ph) * s, c, -Math.cos(ph) * s); d[o] = v[0]; d[o + 1] = v[1]; d[o + 2] = v[2]; d[o + 3] = 255; } }
  x.putImageData(im, 0, 0); };
// grain — даавууны нарийн ширхэг (бага зэрэг тодрол)
const grain = (x, w, h, a = 6) => { const im = x.getImageData(0, 0, w, h), d = im.data; let sd = 9;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { sd = (sd * 16807) % 2147483647; const o = (j * w + i) * 4, n = ((sd / 2147483647) - 0.5) * a + ((i + j) % 2 ? 1.2 : -1.2);
    d[o] = clamp(d[o] + n, 0, 255); d[o + 1] = clamp(d[o + 1] + n, 0, 255); d[o + 2] = clamp(d[o + 2] + n, 0, 255); }
  x.putImageData(im, 0, 0); };
// brocade — хөх торгоны тод бус цэцгэн хээ (хэвтээ чиглэлд оёдолгүй давтагдана)
const brocade = (x, W, y0, y1, nx, ny, col) => { x.save(); x.beginPath(); x.rect(0, y0, W, y1 - y0); x.clip(); const sx = W / nx, sy = (y1 - y0) / ny, r = Math.min(sx, sy) * 0.27;
  x.strokeStyle = col; x.fillStyle = col; x.lineWidth = Math.max(1, r * 0.16);
  for (let j = -1; j <= ny; j++) for (let i = -1; i <= nx; i++) { const cx = (i + (j & 1) * 0.5) * sx, cy = y0 + (j + 0.5) * sy;
    x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke();
    for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2 + Math.PI / 4; x.beginPath(); x.ellipse(cx + Math.cos(a) * r * 0.46, cy + Math.sin(a) * r * 0.46, r * 0.36, r * 0.15, a, 0, TAU); x.fill(); }
    x.beginPath(); x.arc(cx + sx * 0.5, cy, r * 0.12, 0, TAU); x.fill(); }
  x.restore(); };
// band — хормой, ханцуйн хар хөх тууз: алтан хүрээ, «алхан хээ»
const band = (x, W, y0, y1, nx) => { const h = y1 - y0, p = W / nx, a = y0 + h * 0.3, b = y1 - h * 0.3;
  x.fillStyle = PAL.deelD; x.fillRect(0, y0, W, h); x.fillStyle = PAL.trim; x.fillRect(0, y0, W, h * 0.13); x.fillRect(0, y1 - h * 0.13, W, h * 0.13);
  x.strokeStyle = PAL.trim; x.lineWidth = Math.max(1.5, h * 0.09); x.lineJoin = "miter"; x.beginPath(); x.moveTo(0, b);
  for (let i = 0; i < nx; i++) { const q = i * p; x.lineTo(q, a); x.lineTo(q + p * 0.5, a); x.lineTo(q + p * 0.5, b); x.lineTo(q + p, b); } x.stroke(); };
const HDRAW = {
  // арьс: дулаан өнгө, ягаан хацар, үсний доор бага зэрэг сүүдэр
  skin: (x, w, h) => sphPix(x, w, h, (dx, dy, dz) => { let r = 247, g = 193, b = 158;
    for (const s of [-1, 1]) { const ex = dx - s * 0.54, ey = dy + 0.3, ez = dz - 0.77, k = Math.exp(-(ex * ex + ey * ey + ez * ez) / 0.026) * 0.62; r = lerp(r, 255, k * 0.3); g = lerp(g, 132, k); b = lerp(b, 128, k); }
    const sh = clamp((dy - 0.3) * 0.5, 0, 0.16) + clamp((-dy - 0.7) * 0.4, 0, 0.1); return [r * (1 - sh * 0.8), g * (1 - sh), b * (1 - sh * 1.1)]; }),
  // нүд: цагаан (захдаа саарал-цэнхэр), хүрэн шар солонгон бүрхүүл (утаслаг), бараан хүрээ, хүүхэн хараа
  eye: (x, w, h) => sphPix(x, w, h, (dx, dy, dz) => { const a = Math.acos(clamp(dz, -1, 1)), az = Math.atan2(dy, dx), IR = 0.62, PR = 0.27;
    const e = sstep(1.15, 1.8, a); let r = 252 - e * 30, g = 249 - e * 26, b = 246 - e * 12;
    const iris = 1 - sstep(IR - 0.035, IR + 0.01, a), pup = 1 - sstep(PR - 0.03, PR + 0.012, a), t = clamp((a - PR) / (IR - PR), 0, 1);
    const fib = 0.84 + 0.16 * Math.sin(az * 23 + Math.sin(az * 7) * 2) * Math.sin(az * 13 + 1.3), top = clamp(dy * 1.6, 0, 1) * 0.42, ring = sstep(0.68, 0.98, t);
    let ir = lerp(214, 104, t ** 0.85), ig = lerp(140, 56, t ** 0.85), ib = lerp(62, 26, t ** 0.85); ir = lerp(ir, 44, ring); ig = lerp(ig, 22, ring); ib = lerp(ib, 14, ring);
    const k = fib * (1 - top); r = lerp(r, ir * k, iris); g = lerp(g, ig * k, iris); b = lerp(b, ib * k, iris);
    return [lerp(r, 16, pup), lerp(g, 10, pup), lerp(b, 14, pup)]; }),
  // дээлийн цээж: торгоны хээ, энгэрийн хар хөх хүрээтэй алтан тууз (дор орсон хормой руу зөөлөн сүүдэр), бүсний дээд сүүдэр
  torso: (x, W, H) => { const P = HPF.torso, pts = spaced(LAPEL.map(([u, y]) => [u * W, (1 - vOf(P, y)) * H]), 48);
    x.fillStyle = PAL.deel; x.fillRect(0, 0, W, H); brocade(x, W, 0, H, 12, 5, "rgba(175,205,255,.2)");
    const sh = x.createLinearGradient(0, H, 0, H * 0.8); sh.addColorStop(0, "rgba(6,14,60,.4)"); sh.addColorStop(1, "rgba(6,14,60,0)"); x.fillStyle = sh; x.fillRect(0, H * 0.8, W, H * 0.2);
    const path = (dx) => { x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px + dx, py) : x.moveTo(px + dx, py))); };
    x.lineCap = "round"; x.lineJoin = "round";
    for (let k = 4; k >= 1; k--) { path(-4 - k * 3); x.strokeStyle = `rgba(6,12,48,${0.08 * (5 - k)})`; x.lineWidth = 12 + k * 4; x.stroke(); }
    path(0); x.strokeStyle = PAL.deelD; x.lineWidth = 22; x.stroke(); path(0); x.strokeStyle = PAL.trim; x.lineWidth = 14; x.stroke(); path(0); x.strokeStyle = "#e8602a"; x.lineWidth = 2.5; x.stroke();
    grain(x, W, H, 7); },
  // дээлийн хормой: торгоны хээ, баруун хажуугийн задгай (алтан тууз), хормойн «алхан хээ» тууз, доторлогоо
  skirt: (x, W, H) => { const P = HPF.skirt, n = P.length - 1; let kb = -1; P.forEach(([r, y], k) => { if (r > 0.2 && (kb < 0 || y < P[kb][1])) kb = k; });
    let kt = kb; while (kt < n && P[kt][1] < P[kb][1] + 0.058) kt++;
    const yb = (1 - Math.max(0, kb - 1) / n) * H, yt = (1 - kt / n) * H, sx = 0.284 * W;
    x.fillStyle = PAL.deel; x.fillRect(0, 0, W, H); brocade(x, W, 0, yt, 14, 5, "rgba(175,205,255,.2)");
    const sh = x.createLinearGradient(0, 0, 0, H * 0.2); sh.addColorStop(0, "rgba(6,14,60,.45)"); sh.addColorStop(1, "rgba(6,14,60,0)"); x.fillStyle = sh; x.fillRect(0, 0, W, H * 0.2);
    for (let k = 4; k >= 1; k--) { x.fillStyle = `rgba(6,12,48,${0.08 * (5 - k)})`; x.fillRect(sx - 10 - k * 4, 0, 10 + k * 4, yt); }
    x.fillStyle = PAL.deelD; x.fillRect(sx - 11, 0, 22, yt); x.fillStyle = PAL.trim; x.fillRect(sx - 7, 0, 14, yt); x.fillStyle = "#e8602a"; x.fillRect(sx - 1.25, 0, 2.5, yt);
    band(x, W, yt, yb, 30); x.fillStyle = "#0e1840"; x.fillRect(0, yb, W, H - yb);
    grain(x, W, H, 7); },
  // ханцуй: торгоны хээ, үзүүрт нь хормойн адил тууз (бугуйн доод хэсэг — v < 0.33)
  sleeve: (x, W, H) => { const yb = (1 - vOf(HPF.foArm, -0.1)) * H; x.fillStyle = PAL.deel; x.fillRect(0, 0, W, H); brocade(x, W, 0, yb, 6, 3, "rgba(175,205,255,.2)"); band(x, W, yb, H, 12); grain(x, W, H, 7); },
  // малгайн орой: алтлаг шар торго, оройд нийлэх 16 оёдол
  crown: (x, W, H) => { const gr = x.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, "#f2a628"); gr.addColorStop(0.45, PAL.hatC); gr.addColorStop(1, "#ffd973"); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 16; i++) { const u = (i / 16) * W, mj = i % 2 === 0, lw = mj ? 3 : 1.5; x.fillStyle = mj ? "rgba(150,72,0,.55)" : "rgba(150,72,0,.28)"; x.fillRect(u - lw / 2, 0, lw, H); x.fillStyle = "rgba(255,244,190,.55)"; x.fillRect(u + lw / 2, 0, 1.5, H); }
    grain(x, W, H, 6); },
  // гутал: улаан хүрэн арьс, дээд талдаа бараан тууз, урд талд алтан угалз (хөлийн хэсэг — u≈0.02 энгийн арьс)
  boot: (x, W, H) => { const yt = (1 - vOf(HPF.shaft, 0.028)) * H; x.fillStyle = PAL.boot; x.fillRect(0, 0, W, H); x.fillStyle = "#5c1a17"; x.fillRect(0, 0, W, yt); x.fillStyle = PAL.trim; x.fillRect(0, yt - 3, W, 3);
    x.strokeStyle = PAL.trim; x.lineWidth = 2.6; x.lineCap = "round";
    for (const s of [-1, 1]) { x.beginPath(); for (let k = 0; k <= 36; k++) { const a = (k / 36) * 3.4 * Math.PI, rr = 1.5 + k * 0.42, px = W * 0.5 + s * (8 - Math.cos(a) * rr), py = H * 0.6 - Math.sin(a) * rr; k ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
    x.beginPath(); x.moveTo(W * 0.5, yt + 4); x.lineTo(W * 0.5, H * 0.95); x.stroke();
    x.strokeStyle = "rgba(255,210,150,.35)"; x.lineWidth = 1; x.setLineDash([3, 3]); [0.3, 0.7].forEach((u) => { x.beginPath(); x.moveTo(u * W, yt); x.lineTo(u * W, H); x.stroke(); }); x.setLineDash([]);
    grain(x, W, H, 8); },
  // малгайн хормой: хар хөх хилэн, дээд ирмэгтээ алтан тууз
  brim: (x, W, H) => { const P = HPF.brim, n = P.length - 1; let kt = 0; P.forEach(([, y], k) => { if (y > P[kt][1]) kt = k; }); const y0 = (1 - (kt + 1) / n) * H, y1 = (1 - (kt - 1.6) / n) * H;
    x.fillStyle = PAL.hatB; x.fillRect(0, 0, W, H); x.fillStyle = PAL.trim; x.fillRect(0, y0, W, y1 - y0); x.fillStyle = "rgba(120,60,0,.5)"; x.fillRect(0, y1 - 1.5, W, 1.5); grain(x, W, H, 6); },
  // залаа: улаан торгон утаснууд (босоо), доод үзүүр бараан
  tassel: (x, W, H) => { const gr = x.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, "#a3101f"); gr.addColorStop(0.35, PAL.knot); gr.addColorStop(1, "#ff5a5f"); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    for (let i = 0; i < W; i += 2) { x.fillStyle = i % 4 ? "rgba(255,160,160,.28)" : "rgba(90,0,10,.3)"; x.fillRect(i, 0, 1, H); } grain(x, W, H, 10); },
  // бүс: улбар шар торгоны зөөлөн нугалаа
  sash: (x, W, H) => { x.fillStyle = PAL.sash; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) { const y = ((i + 0.5) / 4) * H, gr = x.createLinearGradient(0, y - 9, 0, y + 9); gr.addColorStop(0, "rgba(255,225,150,0)"); gr.addColorStop(0.45, "rgba(255,225,150,.35)"); gr.addColorStop(0.6, "rgba(150,50,0,.3)"); gr.addColorStop(1, "rgba(150,50,0,0)"); x.fillStyle = gr; x.fillRect(0, y - 9, W, 18); }
    grain(x, W, H, 6); },
};
// rimHook — арьсны зөөлөн ирмэгийн гэрэл (fresnel; WebGL1-д ч ажиллана). Нэг функц → ижил төрлийн материалууд нэг программыг хуваалцана
// (r128: customProgramCacheKey = onBeforeCompile.toString()); өнгө, хүчийг material.userData.rim-ээс авна.
function rimHook(sh) { const u = this.userData.rim; sh.uniforms.rimC = { value: u.c }; sh.uniforms.rimK = { value: u.k };
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 rimC;\nuniform float rimK;")
    .replace("#include <tonemapping_fragment>", "gl_FragColor.rgb += rimC * ( rimK * pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 2.5 ) );\n#include <tonemapping_fragment>"); }

/* ======================= K — нийтлэг багаж ======================= */
function kit(X) {
  X.kid?.(true); // 3D талбай бүтэн дэлгэцээр — хэмжээ (босоо/хэвтээ) зөв тооцогдоно
  const T = X.T, K = { gen: 0, X, T, pal: PAL, typeOf }, anims = X._anims;
  const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = Math.max(2, Math.round(w)); cv.height = Math.max(2, Math.round(h)); return cv; };
  const ctex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
  K.canvas = canvas; K.ctex = ctex; K.tcol = (ch) => TYPE_COL[typeOf(ch)][0];
  K.toyCol = (k) => PAL.toy[((k % PAL.toy.length) + PAL.toy.length) % PAL.toy.length];
  // own material — нэг объектыг тодруулахад (гэрэлтүүлэх) тусдаа материал
  K.own = (c, o = {}) => { const m = new T.MeshStandardMaterial({ color: X.col(c), roughness: o.r ?? 0.5, metalness: o.m ?? 0, emissive: X.col(o.e || "#ffcf4a"), emissiveIntensity: 0, flatShading: !!o.flat, vertexColors: !!o.vc }); m.userData.own = true; return m; };
  // m(hex, {r, flat, vc, e, ei, basic, op, side:2}) — энэ туршилтын хуваалцсан материал; geo(key, make) — хуваалцсан геометр
  const MATS = new Map(), GEOS = new Map();
  K.m = (hex, o = {}) => {
    const key = hex + "|" + JSON.stringify(o); let m = MATS.get(key); if (m) return m;
    m = o.basic ? new T.MeshBasicMaterial({ color: X.col(hex), toneMapped: false, fog: o.fog ?? true, side: o.side === 2 ? T.DoubleSide : T.FrontSide })
      : new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.8, metalness: 0, flatShading: !!o.flat, vertexColors: !!o.vc, side: o.side === 2 ? T.DoubleSide : T.FrontSide });
    if (o.e && !o.basic) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
    if (o.op != null && o.op < 1) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
    MATS.set(key, m); return m;
  };
  K.geo = (key, make) => { let g = GEOS.get(key); if (!g) { g = make(); g.userData.shared = true; GEOS.set(key, g); } return g; };
  K.unit = (seg = 24) => K.geo("sph" + seg, () => new T.SphereGeometry(1, seg, Math.max(8, Math.round(seg * 0.7))));
  const mesh = (geo, mat) => new T.Mesh(geo, mat);
  // card(w, h, draw(ctx, W, H), {ppu, lit, side}) — канвас текстуртэй хавтгай (+z тийш); mesh.userData.redraw(fn)
  K.card = (w, h, draw, o = {}) => {
    const ppu = (o.ppu || 220) * Math.max(1, DPR * 0.75), W = Math.min(1536, Math.round(w * ppu)), H = Math.min(1536, Math.round(h * ppu)), cv = canvas(W, H), ctx = cv.getContext("2d"), tex = ctex(cv);
    const m = o.lit ? new T.MeshStandardMaterial({ map: tex, roughness: 0.8, transparent: true }) : new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, side: o.side === 2 ? T.DoubleSide : T.FrontSide });
    m.userData.own = true;
    const ms = mesh(new T.PlaneGeometry(w, h), m); ms.renderOrder = 2;
    let last = draw;
    ms.userData.redraw = (fn = last) => { last = fn; ctx.clearRect(0, 0, W, H); try { fn(ctx, cv.width, cv.height); } catch (e) { console.error(e); } tex.needsUpdate = true; };
    ms.userData.redraw();
    if (!fontReady) fontP.then(() => { if (ms.parent) ms.userData.redraw(); });
    return ms;
  };
  // фонт тааруулах: s-ийг maxW-д багтаана
  K.fit = (c, s, maxW, px, w = 800, fam = FONT) => { let f = px; c.font = `${w} ${f}px ${fam}`; const mw = c.measureText(s).width; if (mw > maxW) { f = Math.floor(f * maxW / mw); c.font = `${w} ${f}px ${fam}`; } return f; };
  K.txt = (c, s, x, y, px, color = "#3b2f4a", align = "center", w = 800, maxW = 1e5) => { K.fit(c, s, maxW, px, w); c.fillStyle = color; c.textAlign = align; c.textBaseline = "middle"; c.fillText(s, x, y); };
  // rich([[текст, өнгө], …], cx, cy, px, maxW) — олон өнгөтэй нэг мөр (өнгө null бол үсэг бүр төрлийн өнгөөр)
  K.rich = (c, segs, cx, cy, px, maxW = 1e5) => {
    const all = segs.map((s) => s[0]).join(""); const f = K.fit(c, all, maxW, px); const tw = c.measureText(all).width; let x = cx - tw / 2;
    c.textAlign = "left"; c.textBaseline = "middle";
    for (const [s, col] of segs) { if (col) { c.fillStyle = col; c.fillText(s, x, cy); x += c.measureText(s).width; } else for (const ch of s) { c.fillStyle = TYPE_COL[typeOf(ch)][0]; c.fillText(ch, x, cy); x += c.measureText(ch).width; } c.font = `800 ${f}px ${FONT}`; }
  };
  K.paint = paintWord;
  K.rr = rr;
  // emoji(c, e, x, y, size) — эможи эсвэл тусгай зураг (#9, #table, #ball:#hex, #ger, #peas, #sugar, #brush, #skirt, #many:эможи)
  K.emoji = (c, e, x, y, size) => {
    e = String(e ?? ""); c.save();
    if (Object.prototype.hasOwnProperty.call(DRAW, e)) DRAW[e](c, x, y, size);
    else if (e.startsWith("#many:")) { const e2 = e.slice(6); if (!e2.startsWith("#many:")) [[0, -0.15], [-0.24, 0.1], [0.24, 0.1]].forEach(([dx, dy]) => K.emoji(c, e2, x + dx * size, y + dy * size, size * 0.56)); }
    else if (e === "#9") { const g = c.createLinearGradient(0, y - size * 0.42, 0, y + size * 0.42); g.addColorStop(0, "#7cb2ff"); g.addColorStop(1, "#2f78ea"); c.fillStyle = g; rr(c, x - size * 0.42, y - size * 0.42, size * 0.84, size * 0.84, size * 0.2); c.fill(); K.txt(c, "9", x, y + size * 0.03, size * 0.72, "#fff", "center", 800); }
    else if (e === "#table") {
      c.fillStyle = "#c98a4e"; rr(c, x - size * 0.46, y - size * 0.2, size * 0.92, size * 0.13, size * 0.04); c.fill();
      c.fillStyle = "#9a6232"; [-0.38, 0.3].forEach((dx) => c.fillRect(x + dx * size, y - size * 0.08, size * 0.08, size * 0.48));
    } else if (e.startsWith("#ball:")) {
      const r = size * 0.4, g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, "#ffffff"); g.addColorStop(0.25, e.slice(6)); g.addColorStop(1, e.slice(6));
      c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = "rgba(0,0,0,.2)"; c.lineWidth = size * 0.03; c.stroke();
      c.strokeStyle = "rgba(255,255,255,.7)"; c.beginPath(); c.arc(x, y, r * 0.7, -2.6, -1.2); c.stroke();
    } else { c.font = `${Math.round(size)}px ${EMO}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#111"; c.fillText(emo(e), x, y + size * 0.06); }
    c.restore();
  };

  /* ---------- хугацаа, хөдөлгөөн (X.anim дээр — headless _advance-д ч ажиллана) ---------- */
  K.tween = (dur, fn, done) => {
    let t = 0;
    const f = (dt) => { t += dt; const k = dur > 0 ? Math.min(1, t / dur) : 1; try { fn(k); } catch (err) { console.error(err); } if (k >= 1) { const i = anims.indexOf(f); if (i >= 0) anims.splice(i, 1); done?.(); } };
    anims.push(f); return f;
  };
  K.pt = (dur, fn) => new Promise((res) => K.tween(dur, fn, res));
  // later(сек, fn) — одоогийн даалгавар/үе хэвээр бол л дуудна (K.gen)
  K.later = (s, fn) => { const g = K.gen; return K.tween(s, () => {}, () => { if (g === K.gen) fn(); }); };
  // live(obj, fn(dt, t)) — obj үзэгдэлд байх хугацаанд кадр бүр дуудна (устахад өөрөө салгана). obj-ийг эхлээд add хий.
  K.live = (o, fn) => { const f = (dt, t) => { if (!o.parent) { const i = anims.indexOf(f); if (i >= 0) anims.splice(i, 1); return; } fn(dt, t); }; anims.push(f); return f; };
  K.ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
  K.back = (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; };
  K.elastic = (t) => (t <= 0 || t >= 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * TAU / 3) + 1);
  K.fly = (o, to, dur = 0.55, arc = 1, done) => { const a = o.position.clone(), b = new T.Vector3(to[0], to[1], to[2]); return K.tween(dur, (k) => { const e = K.ease(k); o.position.lerpVectors(a, b, e); o.position.y += Math.sin(Math.PI * e) * arc; }, done); };
  K.grow = (o, s = 1, dur = 0.5) => { o.scale.setScalar(0.001); return K.tween(dur, (k) => o.scale.setScalar(Math.max(0.001, s * K.back(k)))); };
  K.shake = (o) => { if (o.userData.shk) return; o.userData.shk = 1; const x0 = o.position.x, r0 = o.rotation.z;
    K.tween(0.6, (k) => { const s = Math.sin(k * TAU * 3) * (1 - k); o.position.x = x0 + s * 0.14; o.rotation.z = r0 + s * 0.12; }, () => { o.position.x = x0; o.rotation.z = r0; o.userData.shk = 0; }); };
  // bounce — дэвхцэх (сунах, хавтайх)
  K.bounce = (o, h = 0.5, dur = 0.5) => { if (o.userData.bnc) return; o.userData.bnc = 1; const y0 = o.position.y, s0 = o.scale.x;
    return K.tween(dur, (k) => { const u = Math.sin(Math.PI * k); o.position.y = y0 + u * h; const sq = k < 0.12 ? -Math.sin(k / 0.12 * Math.PI) * 0.1 : k > 0.86 ? -Math.sin((k - 0.86) / 0.14 * Math.PI) * 0.08 : u * 0.06;
      o.scale.set(s0 * (1 - sq * 0.6), s0 * (1 + sq), s0 * (1 - sq * 0.6)); }, () => { o.position.y = y0; o.scale.setScalar(s0); o.userData.bnc = 0; }); };
  // гэрэлтэх: userData.m (өөрийн материал)-тай объект
  const glowSet = new Set();
  K.glow = (o, on = true) => { if (!o?.userData.m) return; if (on) { o.userData.m.emissive.copy(X.col("#ffc93c")); glowSet.add(o); } else { glowSet.delete(o); o.userData.m.emissiveIntensity = o.userData.hov ? 0.14 : 0; } };
  K.hover = (o, on) => { if (!o?.userData.m) return; o.userData.hov = on; if (!glowSet.has(o)) { o.userData.m.emissive.copy(X.col("#fff2c4")); o.userData.m.emissiveIntensity = on ? 0.16 : 0; } };
  X.anim((dt, t) => { for (const o of glowSet) { if (!o.parent) { glowSet.delete(o); continue; } o.userData.m.emissiveIntensity = 0.3 + 0.24 * Math.sin(t * 6.5); } });

  /* ---------- цэвэрлэгээ ---------- */
  K.trash = (o) => {
    if (!o) return; o.parent?.remove(o); glowSet.delete(o);
    o.traverse((m) => { if (!m.isMesh) return; if (!m.geometry?.userData?.shared) m.geometry?.dispose?.(); [].concat(m.material).forEach((mt) => { if (mt?.userData?.own) { mt.map?.dispose?.(); mt.dispose(); } }); });
  };
  K.tg = new T.Group(); X.g.add(K.tg); // даалгаврын объектууд
  K.clearTask = () => { [...K.tg.children].forEach(K.trash); };

  /* ---------- тоглоомон хэлбэр: бөөрөнхий ирмэгтэй зузаан шоо (дээд тал нь цайвар) ---------- */
  const toyGeo = (w, h, d, r) => K.geo(`toy|${w.toFixed(3)}|${h.toFixed(3)}|${d.toFixed(3)}|${r.toFixed(3)}`, () => {
    const b = Math.min(r * 0.55, d * 0.3, h * 0.18), W2 = w / 2 - b, H2 = h / 2 - b, rr2 = Math.max(0.02, Math.min(r - b * 0.5, W2 * 0.95, H2 * 0.95)), s = new T.Shape();
    s.moveTo(-W2 + rr2, -H2); s.lineTo(W2 - rr2, -H2); s.quadraticCurveTo(W2, -H2, W2, -H2 + rr2); s.lineTo(W2, H2 - rr2); s.quadraticCurveTo(W2, H2, W2 - rr2, H2);
    s.lineTo(-W2 + rr2, H2); s.quadraticCurveTo(-W2, H2, -W2, H2 - rr2); s.lineTo(-W2, -H2 + rr2); s.quadraticCurveTo(-W2, -H2, -W2 + rr2, -H2);
    const geo = new T.ExtrudeGeometry(s, { depth: Math.max(0.01, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 6 });
    geo.translate(0, h / 2, -(d - 2 * b) / 2);
    const n = geo.attributes.normal, p = geo.attributes.position, cols = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) { const ny = n.getY(i), k = 1 + Math.max(0, ny) * 0.26 - Math.max(0, -ny) * 0.16 + (p.getY(i) / h - 0.5) * 0.08; cols[i * 3] = cols[i * 3 + 1] = cols[i * 3 + 2] = k; }
    geo.setAttribute("color", new T.BufferAttribute(cols, 3)); return geo; });
  K.toyGeo = toyGeo;
  const faceBg = (c, W, H, bg) => {
    const R2 = Math.min(W, H) * 0.16; if (bg) { c.fillStyle = bg; rr(c, W * 0.02, H * 0.02, W * 0.96, H * 0.96, R2); c.fill(); return; }
    const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#fffefa"); gr.addColorStop(1, "#fff0d4"); c.fillStyle = gr; rr(c, W * 0.02, H * 0.02, W * 0.96, H * 0.96, R2); c.fill();
    c.save(); rr(c, W * 0.02, H * 0.02, W * 0.96, H * 0.96, R2); c.clip(); c.lineWidth = Math.min(W, H) * 0.05; c.strokeStyle = "rgba(170,120,50,.13)"; rr(c, W * 0.02 - H * 0.012, H * 0.03, W * 0.96 + H * 0.024, H * 0.96, R2); c.stroke(); c.restore();
  };
  // block(текст, {w,h,d,c,fg,e,px,bg}) — тоглоомон шоо (урд талд нь бичигтэй). Нэг үсэг (эсвэл «А а») — бие нь үсгийн төрлийн өнгөтэй.
  K.block = (label, o = {}) => {
    const w = o.w || 1.5, h = o.h || 1.5, d = o.d || 1.2, r = Math.min(w, h) * 0.22, txt = String(label ?? "");
    const chars = [...txt.replace(/\s+/g, "")], one1 = !o.e && chars.length > 0 && chars.every((ch) => typeOf(ch)) && new Set(chars.map((ch) => ch.toLowerCase())).size === 1;
    const g = new T.Group(), m = K.own(one1 ? PAL.body[typeOf(chars[0])] : o.c || PAL.toy[0], { r: 0.42, vc: true });
    const b = mesh(toyGeo(w, h, d, r), m); b.castShadow = true; g.add(b);
    const draw = (c, W, H, s = txt) => {
      faceBg(c, W, H, o.bg);
      if (o.e) K.emoji(c, o.e, W / 2, H / 2, Math.min(W, H) * 0.8);
      else paintWord(c, s, W / 2, H * 0.53, H * (o.px || 0.62), { maxW: W * 0.86, cols: o.fg ? [o.fg, shade(o.fg, 0.45), shade(o.fg, -0.35)] : null });
    };
    const face = K.card(w - r * 0.8, h - r * 0.8, draw, { ppu: o.ppu || 260 }); face.position.set(0, h / 2, d / 2 + 0.006); g.add(face);
    g.userData.m = m; g.userData.face = face; g.userData.label = label;
    g.userData.set = (s) => face.userData.redraw((c, W, H) => draw(c, W, H, s));
    return g;
  };
  // pcard(эможи, {w,h,c,cap}) — зурагт карт; userData.word("үг" | [[текст, өнгө],…]) — улаанаар өгсөн хэсэг шараар тодорно
  const CARD_BG = ["#ffe3ee", "#dff0ff", "#e3f8d8", "#fff1cc", "#ece3ff", "#ffe6d6"];
  K.pcard = (e, o = {}) => {
    const w = o.w || 2.3, h = o.h || 2.6, d = 0.26, g = new T.Group(), m = K.own(o.c || "#ffe2a3", { r: 0.5, vc: true });
    const b = mesh(toyGeo(w, h, d, Math.min(w, h) * 0.14), m); b.castShadow = true; g.add(b);
    let word = null, hl = null;
    const bg = CARD_BG[[...String(e)].reduce((a, ch) => a + ch.codePointAt(0), 0) % CARD_BG.length];
    const draw = (c, W, H) => {
      c.fillStyle = "#fffdf8"; rr(c, 0, 0, W, H, W * 0.1); c.fill();
      const low = !!(word || o.cap), ph = low ? H * 0.68 : H - W * 0.06, pad = W * 0.06;
      c.fillStyle = bg; rr(c, pad, pad, W - pad * 2, ph - pad, W * 0.08); c.fill();
      K.emoji(c, e, W / 2, pad + (ph - pad) / 2, Math.min(W * 0.72, (ph - pad) * 0.82));
      if (word) paintWord(c, word, W / 2, H * 0.845, H * 0.17, { maxW: W * 0.86, hl });
      else if (o.cap) K.txt(c, o.cap, W / 2, H * 0.845, H * 0.12, "#4a3b5a", "center", 800, W * 0.86);
    };
    const face = K.card(w - 0.16, h - 0.16, draw, { ppu: 230 }); face.position.set(0, h / 2, d / 2 + 0.006); g.add(face);
    g.userData.m = m; g.userData.e = e;
    g.userData.word = (segs) => {
      if (typeof segs === "string") { word = segs; hl = null; }
      else { word = segs.map((s) => s[0]).join(""); hl = null; let i = 0; for (const [s, col] of segs) { const n = [...s].length; if (n && /dc2626|ef4444|e11d48|b91c1c/i.test(col || "")) hl = [i, i + n]; i += n; } }
      face.userData.redraw(); };
    return g;
  };
  // sign(текст | fn(c,W,H), {w,h,post}) — модон самбар (тулгуур баганатай) → {g, set(текст | fn)}
  K.sign = (text, o = {}) => {
    const w = o.w || 3.2, h = o.h || 1.1, g = new T.Group(), post = o.post ?? 0.8;
    if (post > 0) { const p = mesh(K.geo("post", () => new T.CylinderGeometry(0.08, 0.1, 1, 10).translate(0, 0.5, 0)), K.m(PAL.wood2, { r: 0.8 })); p.scale.y = post + h * 0.5; p.castShadow = true; g.add(p); }
    const bd = mesh(toyGeo(w, h, 0.18, 0.16), K.m(PAL.wood, { r: 0.7, vc: true })); bd.position.y = post; bd.castShadow = true; g.add(bd);
    const draw = (c, W, H, s = text) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#fff8e4"); gr.addColorStop(1, "#fbe7bd"); c.fillStyle = gr; rr(c, W * 0.02, H * 0.06, W * 0.96, H * 0.88, H * 0.2); c.fill();
      if (typeof s === "function") s(c, W, H); else K.txt(c, s, W / 2, H * 0.53, H * 0.52, "#7a3f14", "center", 800, W * 0.88); };
    const face = K.card(w * 0.9, h * 0.8, draw, { ppu: 200 }); face.position.set(0, post + h / 2, 0.096); g.add(face);
    return { g, face, set(s) { face.userData.redraw((c, W, H) => draw(c, W, H, s)); } };
  };

  /* ---------- байгаль: мод, туг, үүл, цэцэг ---------- */
  // tree(x, z, s, pine | round | palm | cactus)
  K.tree = (x, z, s = 1, kind = "pine") => {
    const g = new T.Group(), M = (c) => K.m(c, { r: 0.85 });
    if (kind === "pine") {
      const tr = mesh(K.geo("trunk", () => new T.CylinderGeometry(0.12, 0.16, 0.8, 8).translate(0, 0.4, 0)), M("#9a6a45")); g.add(tr);
      [[1.0, 1.2, 0.5, "#4fae6a"], [0.78, 1.0, 1.1, "#5bbd74"], [0.54, 0.85, 1.65, "#6ccb82"]].forEach(([r, h, y, c]) => { const cn = mesh(K.geo(`pine${r}`, () => new T.ConeGeometry(r, h, 10).translate(0, h / 2, 0)), M(c)); cn.position.y = y; g.add(cn); });
    } else if (kind === "palm") {
      const sx = 0.22, segs = 6; for (let i = 0; i < segs; i++) { const sg = mesh(K.geo("palmseg", () => new T.CylinderGeometry(0.11, 0.14, 0.36, 8).translate(0, 0.18, 0)), M(i % 2 ? "#c58a52" : "#b57a44")); sg.position.set(Math.sin(i / segs * 1.2) * sx, i * 0.33, 0); sg.rotation.z = -0.1 - i * 0.03; g.add(sg); }
      const top = new T.Vector3(Math.sin(1.2) * sx, segs * 0.33, 0);
      const leaf = K.geo("palmleaf", () => { const geo = new T.PlaneGeometry(0.42, 1.5, 1, 8); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.75, t = y / 1.5; p.setX(i, p.getX(i) * (1 - t * 0.75) * (0.6 + Math.sin(t * Math.PI) * 0.7)); p.setY(i, y); p.setZ(i, -t * t * 0.9 + Math.abs(p.getX(i)) * 0.35); } geo.computeVertexNormals(); return geo; });
      for (let i = 0; i < 7; i++) { const lf = mesh(leaf, K.m(i % 2 ? "#4cbf5e" : "#3fae52", { r: 0.8, side: 2 })); lf.position.copy(top); lf.rotation.set(-1.0, (i / 7) * TAU, 0, "YXZ"); g.add(lf); }
      [[0.12, -0.12, 0.1], [-0.1, -0.1, 0.12], [0.02, -0.14, -0.12]].forEach(([dx, dy, dz]) => { const co = mesh(K.unit(10), M("#8a5a2b")); co.scale.setScalar(0.12); co.position.set(top.x + dx, top.y + dy, dz); g.add(co); });
    } else if (kind === "cactus") {
      const C = M("#55b96a"), body = mesh(K.geo("cac", () => new T.CylinderGeometry(0.3, 0.32, 2.2, 12).translate(0, 1.1, 0)), C); g.add(body);
      const cap = mesh(K.unit(12), C); cap.scale.set(0.3, 0.3, 0.3); cap.position.y = 2.2; g.add(cap);
      [[-1, 0.9, 0.55], [1, 1.25, 0.45]].forEach(([d, y, l]) => { const a = mesh(K.geo("caca", () => new T.CylinderGeometry(0.17, 0.17, 1, 10).translate(0, 0.5, 0)), C); a.scale.y = l; a.position.set(d * 0.52, y, 0); g.add(a);
        const c2 = mesh(K.geo("cacb", () => new T.CylinderGeometry(0.17, 0.17, 0.4, 10)), C); c2.rotation.z = Math.PI / 2; c2.position.set(d * 0.33, y, 0); g.add(c2); const t2 = mesh(K.unit(10), C); t2.scale.setScalar(0.17); t2.position.set(d * 0.52, y + l, 0); g.add(t2); });
      const fl = mesh(K.unit(10), M("#ff7aa8")); fl.scale.set(0.16, 0.1, 0.16); fl.position.y = 2.5; g.add(fl);
    } else {
      const tr = mesh(K.geo("rtrunk", () => new T.CylinderGeometry(0.13, 0.18, 1.1, 8).translate(0, 0.55, 0)), M("#9a6a45")); g.add(tr);
      [[0, 1.55, 0, 0.82, "#5bbd5e"], [0.42, 1.28, 0.2, 0.56, "#6ccb6a"], [-0.4, 1.22, -0.08, 0.6, "#4fae55"], [0.05, 2.05, -0.05, 0.55, "#7fd877"]].forEach(([dx, y, dz, r, c]) => { const sp = mesh(K.unit(16), M(c)); sp.scale.setScalar(r); sp.position.set(dx, y, dz); g.add(sp); });
    }
    g.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    g.scale.setScalar(s); g.rotation.y = (x * 7.3 + z * 3.1) % TAU;
    const ph = x * 0.7 + z; K.live(g, (dt, t) => { g.rotation.z = Math.sin(t * 1.3 + ph) * 0.02; });
    return X.add(g, x, 0, z);
  };
  // flag(x, y, z, өнгө, өндөр) — далбаалах туг
  K.flag = (x, y, z, c = "#ff5a63", h = 2.2) => {
    const g = new T.Group(); const pole = mesh(K.geo("fpole", () => new T.CylinderGeometry(0.045, 0.055, 1, 10).translate(0, 0.5, 0)), K.m("#f4f1ea", { r: 0.5 })); pole.scale.y = h; g.add(pole);
    const ball = mesh(K.unit(12), K.m(PAL.gold, { r: 0.3, e: "#ffb800", ei: 0.25 })); ball.scale.setScalar(0.1); ball.position.y = h + 0.05; g.add(ball);
    const geo = new T.PlaneGeometry(0.95, 0.58, 8, 1); geo.translate(0.475, 0, 0); const base = geo.attributes.position.array.slice();
    const fl = mesh(geo, K.own(c, { r: 0.7 })); fl.material.side = T.DoubleSide; fl.position.set(0.05, h - 0.33, 0); g.add(fl);
    K.live(g, (dt, t) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const bx = base[i * 3]; p.setZ(i, Math.sin(t * 5 + bx * 4 + x) * 0.09 * bx); } p.needsUpdate = true; });
    return X.add(g, x, y, z);
  };
  // cloud(x, y, z, s) — хөвсгөр үүл (аажмаар нүүнэ)
  K.cloud = (x, y, z, s = 1) => {
    const g = new T.Group(), M = K.m("#ffffff", { r: 1, e: "#eef6ff", ei: 0.5 });
    [[0, 0, 0, 0.75], [0.7, -0.1, 0.05, 0.55], [-0.66, -0.12, 0, 0.52], [0.25, 0.34, -0.05, 0.55], [-0.25, 0.22, 0.1, 0.45]].forEach(([dx, dy, dz, r]) => { const sp = mesh(K.unit(16), M); sp.scale.set(r * s * 1.15, r * s * 0.82, r * s); sp.position.set(dx * s, dy * s, dz * s); g.add(sp); });
    const ph = x + y; K.live(g, (dt, t) => { g.position.x = x + Math.sin(t * 0.12 + ph) * 1.6; g.position.y = y + Math.sin(t * 0.5 + ph) * 0.12; });
    g.userData.ns = 1; return X.add(g, x, y, z);
  };
  // цэцэг: нэг геометрт нийлүүлсэн (оройн өнгөтэй) — InstancedMesh-ээр олноор
  const v3 = new T.Vector3(), q4 = new T.Quaternion(), e3 = new T.Euler(), s3 = new T.Vector3(), m4 = new T.Matrix4();
  const lin = (hex) => { const c = X.col(hex); return [c.r, c.g, c.b]; };
  const merge = (items) => {
    const pos = [], nor = [], col = [];
    for (const it of items) { const g0 = it.geo.clone(); if (it.m) g0.applyMatrix4(it.m); const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); const c = typeof it.c === "function" ? it.c(p.getY(i)) : it.c; col.push(c[0], c[1], c[2]); }
      g0.dispose(); if (g !== g0) g.dispose(); }
    const out = new T.BufferGeometry(); out.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); out.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); out.setAttribute("color", new T.Float32BufferAttribute(col, 3)); return out;
  };
  const flowerGeo = (hex) => K.geo("flw" + hex, () => { const items = [], ico = new T.IcosahedronGeometry(1, 0), pc = lin(hex);
    for (let i = 0; i < 5; i++) { const a = i * TAU / 5; items.push({ geo: ico, m: m4.clone().compose(v3.set(Math.cos(a) * 0.1, 0.4, Math.sin(a) * 0.1), q4.setFromEuler(e3.set(0, -a, 0)), s3.set(0.1, 0.04, 0.075)), c: pc }); }
    items.push({ geo: ico, m: m4.clone().compose(v3.set(0, 0.42, 0), q4.identity(), s3.setScalar(0.06)), c: lin("#ffcf33") });
    const st = new T.CylinderGeometry(0.014, 0.02, 0.4, 5); items.push({ geo: st, m: m4.clone().makeTranslation(0, 0.2, 0), c: lin("#4f9a3a") });
    const out = merge(items); ico.dispose(); st.dispose(); return out; });
  const inst = (geo, mat, n, place, par = X.g) => { const im = new T.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) { place(m4, i); im.setMatrixAt(i, m4); } im.userData.ns = 1; par.add(im); return im; };
  K.flowers = (n, x0, x1, z0, z1, cols = PAL.flower, par = X.g) => {
    const per = Math.ceil(n / cols.length);
    cols.forEach((hex) => inst(flowerGeo(hex), K.m("#ffffff", { r: 0.8, vc: true }), per, (mm) => mm.compose(v3.set(lerp(x0, x1, Math.random()), 0, lerp(z0, z1, Math.random())), q4.setFromEuler(e3.set(0, Math.random() * 6, 0)), s3.setScalar(0.9 + Math.random() * 0.7)), par));
  };

  /* ---------- ертөнц: тал хээр (тэнгэр, нар, үүл, толгод, уул, гэр, цэцэг, өвс, эрвээхэй, шувуу, оч) ---------- */
  const noRay = (o) => { o.traverse((m) => { m.raycast = () => {}; }); return o; };
  const rnd = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const radTex = (inner, outer = "rgba(255,255,255,0)", size = 128) => { const c = canvas(size, size), x = c.getContext("2d"), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, size, size); return ctex(c); };
  let sparkT = null; const sparkTex = () => sparkT ||= (() => { const c = canvas(64, 64), x = c.getContext("2d"), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.5)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    x.fillStyle = "rgba(255,255,255,.95)"; x.beginPath(); x.moveTo(32, 3); x.lineTo(35, 29); x.lineTo(61, 32); x.lineTo(35, 35); x.lineTo(32, 61); x.lineTo(29, 35); x.lineTo(3, 32); x.lineTo(29, 29); x.closePath(); x.fill(); return ctex(c); })();
  let blobT = null;
  K.blob = (r = 1, op = 0.24) => { const m = mesh(K.geo("blob", () => new T.PlaneGeometry(2, 2)), new T.MeshBasicMaterial({ map: blobT ||= radTex("rgba(40,55,20,1)", "rgba(40,55,20,0)"), transparent: true, depthWrite: false, opacity: op, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.scale.set(r, r, 1); m.renderOrder = 1; m.raycast = () => {}; return m; };
  // waterTex(давталт x, y) — цэнхэр усны долгионтой давтагдах бүрхэвч (арлын далай, гол)
  K.waterTex = (rx, ry, col, dots) => { const R = rnd(11), wc = canvas(128, 128), wx = wc.getContext("2d"); wx.fillStyle = col || PAL.sea; wx.fillRect(0, 0, 128, 128);
    if (dots) { for (let i = 0; i < 26; i++) { wx.fillStyle = `rgba(255,255,255,${0.35 + R() * 0.6})`; const r = 0.6 + R() * 1.4; wx.beginPath(); wx.arc(R() * 128, R() * 128, r, 0, TAU); wx.fill(); } const t2 = ctex(wc); t2.wrapS = t2.wrapT = T.RepeatWrapping; t2.repeat.set(rx, ry); return t2; } // сансрын од
    for (let i = 0; i < 40; i++) { wx.strokeStyle = `rgba(255,255,255,${0.22 + R() * 0.3})`; wx.lineWidth = 2 + R() * 2; wx.lineCap = "round"; const x = R() * 128, y = R() * 128, l = 8 + R() * 18; wx.beginPath(); wx.moveTo(x, y); wx.quadraticCurveTo(x + l / 2, y - 3, x + l, y); wx.stroke(); }
    const wt = ctex(wc); wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.repeat.set(rx, ry); return wt; };
  const wg = new T.Group(); X.g.add(wg); K.wg = wg; // ертөнцийн чимэглэл (сүүдэр цутгахгүй, дарагдахгүй)
  /* ---------- ЕРТӨНЦҮҮД (лабораторийн сэдэв): шоон (блок) хэв маягийн өөр өөр орчин — каталогийн 4-р багана (lab.w) ----------
     space · dino · ocean · robot · eng · art · nature · health · sci. K.world() өнгө, тэнгэр, газар, чимэглэлээ эндээс авна;
     K.decor(theme) — тоглоомын талбайгаас гадна (ар, хажуу) хөдөлгөөнтэй шоон биетүүд. Бүх биет нэг геометрт нийлсэн (утсанд хөнгөн). */
  const WORLDS = {
    space: { sky: ["#05061c", "#1d1b52", "#3b2f72"], ground: ["#b9bccb", "#a3a7ba", "#d5d8e4"], hills: false, mount: false, snow: false,
      sun: false, clouds: false, gers: 0, flowers: [], tufts: false, critters: false, stars: 1, sea: "#141038", motes: ["#ffffff", "#c9d6ff", "#fff3b0"], fog: [60, 170] },
    dino: { sky: ["#3f9fd8", "#a8e2c4", "#ecfbe6"], ground: ["#6fbf4a", "#5aa83c", "#8ed063"], hills: ["#3f8f3a", "#4ea345", "#357a31", "#5cb24f"], mount: "#7a5a4a", snow: false,
      flowers: ["#ff6b6b", "#ffd23f", "#ff9f1c", "#ffffff"], tuft: ["#2f7a2c", "#8ad35f"], gers: 0, birds: "#8a5a3c" },
    ocean: { sky: ["#063a6e", "#1576b8", "#4fbfe6"], ground: ["#e9d49c", "#dcc183", "#f3e3b8"], hills: ["#ff8a80", "#ffb74d", "#ba68c8", "#4dd0e1"], mount: "#2a6e9e", snow: false,
      sun: false, clouds: false, gers: 0, flowers: ["#ff6f91", "#ffc75f", "#f9f871", "#ff9671", "#c493ff"], tuft: ["#1f7a4a", "#6fe0a0"], tuftS: 1.3, critters: false,
      motes: ["#ffffff", "#d8f6ff", "#bdefff"], fog: [18, 95], rays: 1, sea: "#2c8fd0" },
    robot: { sky: ["#2f5fd0", "#8fb4ff", "#e3ecff"], ground: ["#aab4c3", "#9aa5b6", "#c4ccd8"], grid: "#7f8aa0", hills: false, mount: "#8a96b4", snow: false,
      gers: 0, flowers: [], tufts: false, critters: false },
    eng: { sky: ["#3d8fe0", "#ffd59a", "#fff0d8"], ground: ["#c2b9a6", "#b1a893", "#d6cfbf"], hills: ["#d9b98c", "#cba57a", "#e4c79e", "#bf9a6c"], mount: "#c99f7c", snow: false,
      gers: 0, flowers: ["#ffb020", "#ffffff"], tuft: ["#8f8a4a", "#d8d089"], critters: false },
    art: { sky: ["#7a7cff", "#ffc6e8", "#fff2f9"], ground: ["#ffe3f1", "#dff0ff", "#fff6c8"], hills: ["#ffb3d1", "#b9a6ff", "#9ee6c8", "#ffd59e"], mount: "#c9b3ff", snow: true,
      gers: 0, flowers: ["#ff5a8a", "#ffd23f", "#4cc9f0", "#7b61ff", "#3fdc8a", "#ff8c42"] },
    nature: { gers: 2 },
    health: { sky: ["#3fb0e6", "#a8e6ff", "#effcff"], ground: ["#bfecd9", "#aee2cb", "#d6f6e8"], hills: ["#8fd8a8", "#7ccc98", "#a6e3ba", "#6fc28c"], mount: "#9ccfe0",
      gers: 0, flowers: ["#ff6b6b", "#ffd23f", "#ffffff"] },
    sci: { sky: ["#3f4fd0", "#a3b2ff", "#e9ecff"], ground: ["#ccd0ea", "#bcc1df", "#e0e3f5"], grid: "#a6acd6", hills: ["#a7b0e8", "#9aa3df", "#b8bfee", "#8d96d6"], mount: "#9ea6d8",
      gers: 0, flowers: ["#7b61ff", "#4cc9f0", "#ffffff"], tufts: false, critters: false },
  };
  K.worlds = WORLDS;
  const BOX = () => K.geo("vbox", () => new T.BoxGeometry(1, 1, 1));
  // vox([[x, y, z, sx, sy, sz, hex], …], {e, ei, r}) — шоонуудыг нэг mesh болгоно (оройн өнгө); y — шооны ТӨВ
  K.vox = (list, o = {}) => {
    const items = list.map(([x, y, z, sx, sy, sz, c]) => ({ geo: BOX(), m: m4.clone().compose(v3.set(x, y, z), q4.identity(), s3.set(sx, sy, sz)), c: lin(c) }));
    const m = mesh(merge(items), K.m("#ffffff", { r: o.r ?? 0.85, vc: true, flat: true, e: o.e, ei: o.ei })); m.userData.ns = 1; m.raycast = () => {}; return m;
  };
  // стек: суурь y=0-ээс эхэлсэн шоо (y — доод тал)
  const bx = (x, y, z, sx, sy, sz, c) => [x, y + sy / 2, z, sx, sy, sz, c];
  let DP = wg; // чимэглэлийн эцэг бүлэг (K.decor-ийн 3-р аргумент; анхдагч — ертөнц)
  const put = (o, x, y, z, ry = 0, s = 1) => { o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(s); DP.add(o); return o; };
  const grp = (...ms) => { const g = new T.Group(); ms.forEach((m) => g.add(m)); g.userData.ns = 1; return g; };
  // нэг давхар зурвас (ар, хажуу) — тоглоомын талбайг хаахгүй байрлалууд
  const SPOTS = [[-15, -13], [-9, -19], [-2, -23], [6, -21], [13, -16], [19, -10], [-20, -6], [21, -2], [-23, 2], [24, 5]];
  const decor = {
    space(R) {
      // гариг (цагирагтай), сар, од эрхис, пуужин, хиймэл дагуул, хөвөгч астероид, тогоо
      const pl = mesh(K.unit(32), K.m("#ff9e6b", { r: 0.9, e: "#ff7a3c", ei: 0.25 })); pl.scale.setScalar(8); put(pl, -30, 13, -62);
      const ring = mesh(K.geo("pring", () => new T.TorusGeometry(14, 1.3, 6, 48)), K.m("#ffd59a", { r: 0.7, e: "#ffb870", ei: 0.3 })); ring.rotation.x = 1.25; ring.position.set(-30, 13, -62); ring.userData.ns = 1; DP.add(ring);
      const p2 = mesh(K.unit(24), K.m("#7fd3ff", { r: 0.8, e: "#4aa8ff", ei: 0.3 })); p2.scale.setScalar(4.5); put(p2, 34, 11, -56);
      const moon = mesh(K.unit(16), K.m("#e9e6ff", { r: 1, e: "#ffffff", ei: 0.35 })); moon.scale.setScalar(2.4); put(moon, 12, 18, -70);
      K.live(ring, (dt, t) => { ring.rotation.z = t * 0.05; });
      // пуужин
      const rk = grp(K.vox([bx(0, 0, 0, 1.6, 4.2, 1.6, "#f4f6ff"), bx(0, 4.2, 0, 1.1, 0.8, 1.1, "#ff5a63"), bx(0, 5, 0, 0.6, 0.6, 0.6, "#ff5a63"), bx(0, 2.6, 0.82, 0.7, 0.7, 0.1, "#4cc9f0"),
        bx(-1.1, 0, 0, 0.6, 1.4, 0.3, "#ff5a63"), bx(1.1, 0, 0, 0.6, 1.4, 0.3, "#ff5a63"), bx(0, 0, -1.1, 0.3, 1.4, 0.6, "#ff5a63")]));
      const fl = K.vox([bx(0, -1, 0, 0.9, 1, 0.9, "#ffd23f"), bx(0, -1.6, 0, 0.5, 0.6, 0.5, "#ff8c42")], { e: "#ffb020", ei: 0.9 }); rk.add(fl);
      put(rk, 20, 0, -21, 0.3, 1.1); K.live(rk, (dt, t) => { const k = (t * 0.25) % 1; rk.position.y = k < 0.55 ? 0 : (k - 0.55) * (k - 0.55) * 160; fl.visible = k > 0.4; fl.scale.y = 0.8 + Math.sin(t * 30) * 0.25; if (k > 0.98) rk.position.y = 0; });
      // хиймэл дагуул
      const sat = grp(K.vox([bx(0, 0, 0, 1, 1, 1, "#d7dbe8"), [-1.6, 0.5, 0, 2, 0.1, 1, "#3f6fd8"], [1.6, 0.5, 0, 2, 0.1, 1, "#3f6fd8"], bx(0, 1, 0, 0.15, 0.8, 0.15, "#aab")]));
      put(sat, 0, 16, -30); K.live(sat, (dt, t) => { sat.position.x = Math.sin(t * 0.15) * 26; sat.rotation.y = t * 0.6; sat.rotation.z = Math.sin(t) * 0.2; });
      // хөвөгч шоон астероид
      for (let i = 0; i < 9; i++) { const s = 0.8 + R() * 1.6, c = ["#8d8a9e", "#a09cb4", "#77748a"][i % 3];
        const a = K.vox([bx(0, -s / 2, 0, s, s, s, c), bx(s * 0.3, s * 0.2, s * 0.2, s * 0.6, s * 0.6, s * 0.6, shade(c, 0.15)), bx(-s * 0.35, -s * 0.3, -s * 0.1, s * 0.5, s * 0.5, s * 0.5, shade(c, -0.15))]);
        const [x, z] = SPOTS[i]; const y0 = 4 + R() * 9; put(a, x * 1.2, y0, z - 4); const ph = R() * 6; K.live(a, (dt, t) => { a.rotation.x = t * 0.3 + ph; a.rotation.y = t * 0.2; a.position.y = y0 + Math.sin(t * 0.6 + ph) * 0.8; }); }
      // тогоо (хавтгай цагираг)
      for (let i = 0; i < 7; i++) { const [x, z] = SPOTS[(i + 3) % SPOTS.length], c = mesh(K.geo("crater", () => new T.RingGeometry(0.6, 1, 20)), K.m("#8f93a8", { r: 1 }));
        c.rotation.x = -Math.PI / 2; c.scale.setScalar(1.2 + R() * 1.6); c.position.set(x * 0.8, 0.03, z * 0.6 + 3); c.userData.ns = 1; DP.add(c); }
    },
    dino(R) {
      // галт уул (шатлалтай шоо) + лаав + утаа
      const vc = "#7a5a4a", v = K.vox([bx(0, 0, 0, 16, 3, 16, vc), bx(0, 3, 0, 12, 3, 12, shade(vc, 0.06)), bx(0, 6, 0, 8.5, 3, 8.5, shade(vc, 0.12)), bx(0, 9, 0, 5.5, 2.5, 5.5, shade(vc, 0.18)),
        bx(2.2, 3, 4.5, 1.6, 6, 1.4, "#ff7a1a"), bx(2.2, 1, 6.2, 1.8, 2, 1.6, "#ff9f1c")]);
      put(v, -26, 0, -38);
      const lava = K.vox([bx(0, 11.4, 0, 4, 0.3, 4, "#ffb020")], { e: "#ff6a00", ei: 1.2 }); put(lava, -26, 0, -38);
      const puffs = Array.from({ length: 5 }, (_, i) => { const p = mesh(K.unit(10), new T.MeshStandardMaterial({ color: X.col("#d9d4cf"), roughness: 1, transparent: true, depthWrite: false })); p.userData.ns = 1; DP.add(p); return { p, ph: i / 5 }; });
      K.live(lava, (dt, t) => { lava.material.emissiveIntensity = 1 + Math.sin(t * 3) * 0.3; puffs.forEach((q) => { const k = (t * 0.15 + q.ph) % 1; q.p.position.set(-26 + k * 4, 12 + k * 14, -38); q.p.scale.setScalar(1.2 + k * 3); q.p.material.opacity = 0.8 * (1 - k); }); });
      // далдуу мод
      const palm = (h) => K.vox([...Array.from({ length: h }, (_, i) => bx(i * 0.08, i * 0.9, 0, 0.6, 0.9, 0.6, i % 2 ? "#a8683a" : "#c2814a")),
        bx(0.08 * h, h * 0.9, 0, 4.4, 0.35, 1, "#3fa34d"), bx(0.08 * h, h * 0.9, 0, 1, 0.35, 4.4, "#4fbf5a"), bx(0.08 * h, h * 0.9 + 0.35, 0, 1.2, 0.5, 1.2, "#2f8a3c"), bx(0.08 * h + 0.4, h * 0.9 - 0.6, 0.3, 0.5, 0.5, 0.5, "#8a5a2c")]);
      [[-16, -14, 7], [-11, -21, 8], [11, -20, 6], [18, -12, 7], [23, -4, 6], [-22, -3, 8]].forEach(([x, z, h]) => put(palm(h), x, 0, z, R() * 6));
      // урт хүзүүт үлэг гүрвэл (толгой нь хөдөлнө)
      const body = K.vox([bx(0, 2, 0, 5, 2.6, 2.4, "#6fcf7a"), bx(-1.8, 0, -0.8, 0.9, 2, 0.9, "#5fb86a"), bx(1.8, 0, -0.8, 0.9, 2, 0.9, "#5fb86a"), bx(-1.8, 0, 0.8, 0.9, 2, 0.9, "#5fb86a"), bx(1.8, 0, 0.8, 0.9, 2, 0.9, "#5fb86a"),
        bx(-3.6, 2.6, 0, 2.6, 0.9, 0.9, "#6fcf7a"), bx(-5.2, 2.3, 0, 1.4, 0.6, 0.6, "#6fcf7a"), bx(0, 4.6, 0, 1.6, 0.3, 1.6, "#ffd23f")]);
      const neck = new T.Group(); neck.position.set(2.2, 4, 0);
      neck.add(K.vox([[0.6, 1.6, 0, 1, 3.6, 1, "#6fcf7a"], [1.2, 3.6, 0, 2, 1.1, 1.1, "#7ad885"], [2, 3.8, 0.4, 0.25, 0.25, 0.1, "#24172a"], [2, 3.8, -0.4, 0.25, 0.25, 0.1, "#24172a"]]));
      const dino = grp(body, neck); put(dino, 17, 0, -24, -0.4, 1.1); K.live(dino, (dt, t) => { neck.rotation.z = -0.25 + Math.sin(t * 0.8) * 0.18; neck.rotation.y = Math.sin(t * 0.5) * 0.3; });
      // жижиг үлэг гүрвэл (нааш цааш алхана)
      const rx = K.vox([bx(0, 1.2, 0, 2.2, 1.4, 1.2, "#ff8c42"), bx(1.3, 2.2, 0, 1.4, 1, 1, "#ff9f5a"), bx(-1.6, 1.6, 0, 1.6, 0.6, 0.6, "#ff8c42"), bx(-0.4, 0, 0, 0.5, 1.2, 0.5, "#e8732a"), bx(0.5, 0, 0, 0.5, 1.2, 0.5, "#e8732a"),
        bx(1.7, 2.6, 0.52, 0.2, 0.2, 0.05, "#24172a"), bx(1.7, 2.6, -0.52, 0.2, 0.2, 0.05, "#24172a"), bx(0.6, 1.9, 0.62, 0.4, 0.2, 0.1, "#ffffff")]);
      put(rx, -14, 0, -10); K.live(rx, (dt, t) => { const k = Math.sin(t * 0.35); rx.position.x = -16 + k * 4; rx.rotation.y = Math.cos(t * 0.35) > 0 ? 0 : Math.PI; rx.position.y = Math.abs(Math.sin(t * 5)) * 0.25; });
      // өндөг
      [[-9, -13], [-8, -13.6], [-8.6, -12.4]].forEach(([x, z], i) => { const e = mesh(K.unit(14), K.m(["#fff6e0", "#e8f6ff", "#fff0f6"][i], { r: 0.6 })); e.scale.set(0.5, 0.7, 0.5); put(e, x, 0.6, z); });
    },
    ocean(R) {
      // шүрэн хад, загас, далайн од, гэрлийн туяа
      const corals = ["#ff6f91", "#ffc75f", "#c493ff", "#ff9671", "#4dd0e1", "#f9f871"];
      SPOTS.forEach(([x, z], i) => { const c = corals[i % corals.length], h = 2 + R() * 4, L = [bx(0, 0, 0, 1.2, h, 1.2, c)];
        for (let k = 0; k < 3; k++) { const a = R() * 6, yy = 0.8 + R() * h * 0.7; L.push(bx(Math.cos(a) * 0.9, yy, Math.sin(a) * 0.9, 0.7, 1.4 + R() * 1.6, 0.7, shade(c, 0.12))); }
        put(K.vox(L), x, 0, z, R() * 6); });
      const fishes = Array.from({ length: 7 }, (_, i) => { const c = ["#ffb020", "#ff5a63", "#4cc9f0", "#ffd23f", "#b392ff", "#3fdc8a", "#ff8c42"][i];
        const f = K.vox([[0, 0, 0, 1.4, 0.9, 0.5, c], [-1, 0, 0, 0.6, 0.8, 0.15, shade(c, -0.15)], [0.5, 0.15, 0.26, 0.18, 0.18, 0.05, "#24172a"], [0.5, 0.15, -0.26, 0.18, 0.18, 0.05, "#24172a"], [0, 0.55, 0, 0.6, 0.3, 0.1, shade(c, -0.1)]]);
        const r0 = 12 + R() * 14, y0 = 2 + R() * 8, sp = (0.15 + R() * 0.2) * (i % 2 ? 1 : -1), ph = R() * 6; f.scale.setScalar(0.8 + R() * 0.8); DP.add(f); f.userData.ns = 1;
        K.live(f, (dt, t) => { const a = t * sp + ph; f.position.set(Math.cos(a) * r0 * 1.3, y0 + Math.sin(t * 1.3 + ph) * 0.5, -17 + Math.sin(a) * r0 * 0.35); /* тоглоомын талбайн ард л сэлнэ (z ≤ −7) */ f.rotation.y = -a + (sp > 0 ? -Math.PI / 2 : Math.PI / 2); }); return f; });
      void fishes;
      for (let i = 0; i < 8; i++) { const [x, z] = SPOTS[(i + 5) % SPOTS.length], s = put(K.vox([[0, 0.1, 0, 1.4, 0.2, 0.4, "#ff8a5c"], [0, 0.1, 0, 0.4, 0.2, 1.4, "#ff8a5c"]]), x * 0.7 + 2, 0, z * 0.5 + 6, R() * 6, 0.7); void s; }
      // гэрлийн туяа (дээрээс)
      const rayM = new T.MeshBasicMaterial({ color: X.col("#e8fbff"), transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide, toneMapped: false, blending: T.AdditiveBlending });
      for (let i = 0; i < 6; i++) { const r = mesh(K.geo("ray", () => new T.PlaneGeometry(3, 40)), rayM); r.position.set(-24 + i * 9 + R() * 3, 18, -18 - R() * 10); r.rotation.z = 0.25; r.userData.ns = 1; r.userData.ray = 1; r.raycast = () => {}; DP.add(r); }
      K.live(wg, (dt, t) => { rayM.opacity = 0.1 + Math.sin(t * 0.7) * 0.04; });
    },
    robot(R) {
      // гэрэлтэй цонхтой барилгууд, явагч робот, эргэх араа, дрон
      const tower = (w, h, c) => { const L = [bx(0, 0, 0, w, h, w, c), bx(0, h, 0, w * 0.6, 0.6, w * 0.6, shade(c, -0.15)), bx(0, h + 0.6, 0, 0.15, 1.6, 0.15, "#cfd6e4")], W = [];
        for (let y = 1; y < h - 0.6; y += 1.3) for (let k = -1; k <= 1; k++) W.push([k * w * 0.28, y + 0.4, w / 2 + 0.02, w * 0.18, 0.55, 0.05, "#7fe7ff"]);
        const g = grp(K.vox(L), K.vox(W, { e: "#4cc9f0", ei: 0.8 })), top = mesh(K.unit(8), K.m("#ff5a63", { e: "#ff2a3a", ei: 1 })); top.scale.setScalar(0.25); top.position.y = h + 2.4; g.add(top);
        K.live(top, (dt, t) => { top.visible = Math.sin(t * 3 + w) > 0; }); return g; };
      SPOTS.forEach(([x, z], i) => put(tower(2.6 + R() * 2, 6 + R() * 10, ["#8fa3c8", "#a9b8d6", "#7f93ba", "#b8c4dc"][i % 4]), x * 1.15, 0, z - 4, 0));
      const robo = (c) => { const legL = K.vox([bx(0, 0, 0, 0.5, 1.3, 0.5, "#5b6b88")]), legR = K.vox([bx(0, 0, 0, 0.5, 1.3, 0.5, "#5b6b88")]); legL.position.set(-0.4, 0, 0); legR.position.set(0.4, 0, 0);
        const body = K.vox([bx(0, 1.3, 0, 1.6, 1.6, 1, c), bx(0, 2.9, 0, 1.2, 1, 0.9, shade(c, 0.15)), bx(-0.25, 3.3, 0.46, 0.25, 0.25, 0.05, "#24172a"), bx(0.25, 3.3, 0.46, 0.25, 0.25, 0.05, "#24172a"), bx(0, 3.9, 0, 0.1, 0.6, 0.1, "#cfd6e4"), bx(-1.05, 1.5, 0, 0.4, 1.2, 0.4, shade(c, -0.1)), bx(1.05, 1.5, 0, 0.4, 1.2, 0.4, shade(c, -0.1))]);
        const eye = mesh(K.unit(8), K.m("#7fe7ff", { e: "#4cc9f0", ei: 1.2 })); eye.scale.setScalar(0.18); eye.position.set(0, 4.5, 0); return { g: grp(legL, legR, body, eye), legL, legR }; };
      [[-12, -9, "#ffb020"], [12, -11, "#4cc9f0"], [-19, 1, "#ff5a8a"]].forEach(([x, z, c], i) => { const r = robo(c); put(r.g, x, 0, z, 0, 0.9);
        K.live(r.g, (dt, t) => { const k = t * 0.4 + i * 2; r.g.position.x = x + Math.sin(k) * 3; r.g.rotation.y = Math.cos(k) > 0 ? Math.PI / 2 : -Math.PI / 2; const sw = Math.sin(t * 6 + i) * 0.5; r.legL.rotation.x = sw; r.legR.rotation.x = -sw; }); });
      const gear = mesh(K.geo("gear", () => { const g = new T.CylinderGeometry(3, 3, 0.8, 12); return g; }), K.m("#f0b429", { r: 0.5, flat: true })); gear.rotation.x = Math.PI / 2;
      const gg = grp(gear); for (let k = 0; k < 12; k++) { const tth = K.vox([[0, 3.4, 0, 0.9, 1, 0.8, "#f0b429"]]); tth.rotation.z = k * TAU / 12; gg.add(tth); } put(gg, -4, 10, -26); K.live(gg, (dt, t) => { gg.rotation.z = t * 0.4; });
      for (let i = 0; i < 3; i++) { const d = K.vox([[0, 0, 0, 1.2, 0.4, 1.2, "#e3e8f2"], [0.9, 0.25, 0.9, 0.8, 0.08, 0.8, "#9aa5b6"], [-0.9, 0.25, -0.9, 0.8, 0.08, 0.8, "#9aa5b6"], [0.9, 0.25, -0.9, 0.8, 0.08, 0.8, "#9aa5b6"], [-0.9, 0.25, 0.9, 0.8, 0.08, 0.8, "#9aa5b6"]]);
        DP.add(d); const ph = i * 2.1; K.live(d, (dt, t) => { d.position.set(Math.sin(t * 0.3 + ph) * 20, 9 + Math.sin(t + ph) * 1.2, -14 + Math.cos(t * 0.3 + ph) * 5); }); }
    },
    eng(R) {
      // цамхаг кран (эргэнэ), баригдаж буй барилга, гүүр, конус, ачааны машин
      const crane = () => { const mast = [], jib = new T.Group(); for (let y = 0; y < 14; y += 1) mast.push(bx(0, y, 0, 1, 1, 1, y % 2 ? "#ffb020" : "#f59e0b"));
        jib.add(K.vox([[3.5, 0, 0, 11, 0.8, 0.8, "#ffb020"], [-3, 0, 0, 3, 1.2, 1.2, "#7a7f8a"], [0, 0.9, 0, 1.4, 1, 1.4, "#3f6fd8"], [7, -2.5, 0, 0.08, 5, 0.08, "#333"], [7, -5.2, 0, 1.2, 0.6, 1.2, "#8a5a3c"]]));
        jib.position.y = 14.4; return { g: grp(K.vox(mast), jib), jib }; };
      [[-17, -18], [16, -20]].forEach(([x, z], i) => { const c = crane(); put(c.g, x, 0, z); K.live(c.g, (dt, t) => { c.jib.rotation.y = Math.sin(t * 0.2 + i * 2) * 1.2; }); });
      const site = []; for (let f = 0; f < 4; f++) { [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(([x, z]) => site.push(bx(x, f * 2.4, z, 0.5, 2.4, 0.5, "#9aa5b6"))); site.push(bx(0, f * 2.4 + 2.3, 0, 4.6, 0.2, 4.6, "#c9cfd8")); }
      site.push(bx(0, 0, 0, 3, 4, 3, "#e8705a")); put(K.vox(site), -6, 0, -24); put(K.vox(site.slice(0, 13)), 7, 0, -27, 0.4);
      const bridge = []; for (let i = -6; i <= 6; i++) { const h = 3 - (i * i) / 14; bridge.push([i * 1.2, 1.2 + h, 0, 1.2, 0.4, 1, "#e85d4a"]); bridge.push(bx(i * 1.2, 0, 0, 0.2, 1.2 + h, 0.2, "#c9c3b5")); } bridge.push([0, 1.1, 0, 16, 0.4, 2, "#7a7f8a"]);
      put(K.vox(bridge), 22, 0, -6, Math.PI / 2);
      for (let i = 0; i < 6; i++) { const [x, z] = SPOTS[(i + 2) % SPOTS.length]; put(K.vox([bx(0, 0, 0, 0.8, 0.15, 0.8, "#ff7a1a"), bx(0, 0.15, 0, 0.5, 0.5, 0.5, "#ff8c42"), bx(0, 0.4, 0, 0.52, 0.15, 0.52, "#ffffff"), bx(0, 0.65, 0, 0.3, 0.4, 0.3, "#ff8c42")]), x * 0.6, 0, z * 0.4 + 6, 0, 1.2); }
      const truck = K.vox([bx(0, 0.5, 0, 3.2, 1.4, 1.6, "#ffd23f"), bx(1.9, 0.5, 0, 1.2, 1.9, 1.5, "#ffb020"), bx(2.4, 1.6, 0, 0.1, 0.6, 1.2, "#7fe7ff"), bx(-1, 0, 0.85, 0.9, 0.9, 0.2, "#333"), bx(1.6, 0, 0.85, 0.9, 0.9, 0.2, "#333"), bx(-1, 0, -0.85, 0.9, 0.9, 0.2, "#333"), bx(1.6, 0, -0.85, 0.9, 0.9, 0.2, "#333")]);
      put(truck, 0, 0, -12); K.live(truck, (dt, t) => { const k = Math.sin(t * 0.25); truck.position.x = k * 14; truck.rotation.y = Math.cos(t * 0.25) > 0 ? 0 : Math.PI; });
    },
    art(R) {
      // өнгөлөг байшингууд, аварга харандаа, будгийн самбар, шоон солонго
      const cols = ["#ff5a8a", "#ffd23f", "#4cc9f0", "#7b61ff", "#3fdc8a", "#ff8c42"];
      SPOTS.forEach(([x, z], i) => { const c = cols[i % cols.length], w = 2.6 + R() * 1.6, h = 2.6 + R() * 3;
        put(K.vox([bx(0, 0, 0, w, h, w, c), bx(0, h, 0, w + 0.4, 0.6, w + 0.4, cols[(i + 2) % cols.length]), bx(0, h + 0.6, 0, w * 0.6, 0.6, w * 0.6, cols[(i + 3) % cols.length]),
          bx(0, 0, w / 2 + 0.02, 0.8, 1.4, 0.05, "#ffffff"), bx(-w * 0.28, h * 0.55, w / 2 + 0.02, 0.6, 0.6, 0.05, "#fff6c8"), bx(w * 0.28, h * 0.55, w / 2 + 0.02, 0.6, 0.6, 0.05, "#fff6c8")]), x * 1.1, 0, z - 3, R() * 0.6 - 0.3); });
      const pencil = (c) => K.vox([bx(0, 0, 0, 0.9, 5, 0.9, c), bx(0, 5, 0, 0.7, 0.6, 0.7, "#f3d9a8"), bx(0, 5.6, 0, 0.35, 0.5, 0.35, shade(c, -0.2)), bx(0, -0.01, 0, 0.92, 0.5, 0.92, "#ff9ec7")]);
      [[-13, -8], [-11.8, -8.6], [12.5, -9], [13.6, -8.2]].forEach(([x, z], i) => { const p = pencil(cols[i]); put(p, x, 0, z, R(), 1.1); p.rotation.z = (i % 2 ? 1 : -1) * 0.12; });
      const easel = K.vox([[0, 2, 0, 0.2, 4, 0.2, "#a8683a"], [-1, 2, 0.4, 0.2, 4, 0.2, "#a8683a"], [1, 2, 0.4, 0.2, 4, 0.2, "#a8683a"], [0, 3, 0.55, 3, 2.2, 0.1, "#ffffff"],
        [-0.6, 3.3, 0.62, 0.8, 0.6, 0.02, "#ff5a8a"], [0.5, 2.7, 0.62, 0.9, 0.5, 0.02, "#4cc9f0"], [0.2, 3.5, 0.62, 0.5, 0.5, 0.02, "#ffd23f"]]);
      put(easel, 18, 0, -12, -0.5, 1.2);
      const rb = []; ["#ff5a63", "#ff9f1c", "#ffd23f", "#3fdc8a", "#4cc9f0", "#7b61ff"].forEach((c, k) => { const r = 16 - k * 1.1; for (let a = 0; a <= 20; a++) { const th = Math.PI * a / 20; rb.push([Math.cos(th) * r, Math.sin(th) * r, 0, 1.1, 1.1, 1, c]); } });
      put(K.vox(rb, { e: "#ffffff", ei: 0.15 }), 0, 0, -48);
      for (let i = 0; i < 10; i++) { const d = mesh(K.unit(10), K.m(cols[i % cols.length], { r: 0.4 })); d.scale.set(0.5, 0.65, 0.5); d.userData.ns = 1; DP.add(d); const x0 = -20 + R() * 40, z0 = -8 - R() * 16, ph = R();
        K.live(d, (dt, t) => { const k = (t * 0.3 + ph) % 1; d.position.set(x0, 14 - k * 14, z0); d.visible = k < 0.97; }); }
    },
    nature(R) {
      // ой (нарс, навчит мод), буга, хад чулуу
      const pine = (h) => K.vox([bx(0, 0, 0, 0.6, 1.4, 0.6, "#8a5a3c"), bx(0, 1.4, 0, 3, 1.2, 3, "#2f8a3c"), bx(0, 2.6, 0, 2.2, 1.2, 2.2, "#3a9a46"), bx(0, 3.8, 0, 1.4, 1.2, 1.4, "#4caf50"), bx(0, 5, 0, 0.7, 0.8, 0.7, "#5cc062")].map((b) => (b[4] *= h, b[1] *= h, b)));
      const oak = (h) => K.vox([bx(0, 0, 0, 0.7, 2.2 * h, 0.7, "#9a6a40"), bx(0, 2.2 * h, 0, 3.2, 2.4, 3.2, "#6cc04a"), bx(0.8, 2.2 * h + 1.6, 0.4, 2, 1.6, 2, "#7fd35a"), bx(-0.9, 2.2 * h + 0.6, -0.5, 1.6, 1.4, 1.6, "#5fb244"), bx(0.6, 2.2 * h + 0.3, 1.2, 0.35, 0.35, 0.35, "#ff5a63")]);
      for (let i = 0; i < 16; i++) { const a = -1.3 + (i / 15) * 2.6, d = 17 + R() * 12; put(i % 3 ? pine(0.9 + R() * 0.6) : oak(0.9 + R() * 0.5), Math.sin(a) * d * 1.2, 0, -Math.cos(a) * d - 3, R() * 6); }
      const deer = K.vox([bx(0, 1.2, 0, 2, 1, 0.8, "#c2814a"), bx(1.1, 2, 0, 0.6, 1.2, 0.5, "#c2814a"), bx(1.5, 2.9, 0, 0.9, 0.6, 0.55, "#d0925a"), bx(-0.7, 0, -0.25, 0.25, 1.2, 0.25, "#a8683a"), bx(0.7, 0, -0.25, 0.25, 1.2, 0.25, "#a8683a"), bx(-0.7, 0, 0.25, 0.25, 1.2, 0.25, "#a8683a"), bx(0.7, 0, 0.25, 0.25, 1.2, 0.25, "#a8683a"),
        bx(1.3, 3.5, 0.2, 0.12, 0.8, 0.12, "#7a5030"), bx(1.3, 3.5, -0.2, 0.12, 0.8, 0.12, "#7a5030"), bx(1.85, 3.1, 0.29, 0.12, 0.12, 0.02, "#24172a"), bx(1.85, 3.1, -0.29, 0.12, 0.12, 0.02, "#24172a")]);
      put(deer, -15, 0, -11, 0.4); K.live(deer, (dt, t) => { deer.rotation.z = Math.max(0, Math.sin(t * 0.5)) * 0.12; });
      for (let i = 0; i < 6; i++) { const [x, z] = SPOTS[(i + 4) % SPOTS.length]; put(K.vox([bx(0, 0, 0, 1.6, 0.9, 1.2, "#a9a59c"), bx(0.4, 0.9, 0.1, 0.9, 0.6, 0.8, "#bdb9b0")]), x * 0.75, 0, z * 0.5 + 4, R() * 6); }
    },
    health(R) {
      // эмнэлэг (улаан загалмай), аварга жимс, ногоо, зүрх, шүдний сойз
      const hosp = K.vox([bx(0, 0, 0, 9, 6, 5, "#ffffff"), bx(0, 6, 0, 9.4, 0.4, 5.4, "#d7f3ff"), bx(0, 6.4, 2.6, 0.9, 3, 0.3, "#ff3b4a"), bx(0, 7.5, 2.6, 3, 0.9, 0.3, "#ff3b4a"),
        bx(0, 0, 2.52, 2, 2.6, 0.05, "#7fd3ff"), ...[-3, -1.5, 1.5, 3].flatMap((x) => [bx(x, 3.4, 2.52, 1, 1, 0.05, "#7fd3ff"), bx(x, 1.2, 2.52, 1, 1, 0.05, "#7fd3ff")])]);
      put(hosp, -4, 0, -26);
      const apple = K.vox([bx(0, 0, 0, 2.4, 2.2, 2.4, "#ff4d5a"), bx(0, 0.4, 0, 2.8, 1.4, 2.8, "#ff5f6b"), bx(0, 2.2, 0, 0.3, 0.7, 0.3, "#8a5a3c"), bx(0.5, 2.5, 0, 0.9, 0.2, 0.5, "#3fbf5a")]);
      const carrot = K.vox([bx(0, 0, 0, 0.5, 0.8, 0.5, "#ff8c1a"), bx(0, 0.8, 0, 0.9, 1, 0.9, "#ff8c1a"), bx(0, 1.8, 0, 1.2, 1.2, 1.2, "#ff9f2a"), bx(0, 3, 0, 0.3, 1.2, 0.3, "#3fbf5a"), bx(0.35, 3, 0, 0.25, 0.9, 0.25, "#4fd06a")]);
      const broc = K.vox([bx(0, 0, 0, 0.8, 1.6, 0.8, "#8fd16a"), bx(0, 1.6, 0, 2.2, 1.2, 2.2, "#2f9a3c"), bx(0.6, 2.4, 0.4, 1.1, 0.9, 1.1, "#3aab48"), bx(-0.6, 2.3, -0.3, 1.1, 0.9, 1.1, "#2f9a3c")]);
      const brush = K.vox([[0, 3, 0, 0.4, 6, 0.4, "#4cc9f0"], [0, 6.3, 0.2, 0.5, 1, 0.5, "#ffffff"]]); brush.rotation.z = 0.2;
      [[apple, -14, -12, 1], [carrot, 14, -13, 1.3], [broc, -19, -3, 1.2], [apple, 19, -5, 0.8], [carrot, -10, -19, 1]].forEach(([m, x, z, s], i) => put(i > 2 ? m.clone() : m, x, 0, z, R() * 6, s));
      put(brush, 10, 0, -22);
      const heart = K.vox([[-0.6, 0.6, 0, 1.1, 1.1, 0.8, "#ff3b6b"], [0.6, 0.6, 0, 1.1, 1.1, 0.8, "#ff3b6b"], [0, 0, 0, 1.9, 1, 0.8, "#ff3b6b"], [0, -0.7, 0, 1, 0.8, 0.8, "#ff3b6b"], [0, -1.2, 0, 0.4, 0.4, 0.8, "#ff3b6b"]], { e: "#ff2a5a", ei: 0.35 });
      put(heart, 0, 12, -24, 0, 2); K.live(heart, (dt, t) => { const b = 2 + Math.max(0, Math.sin(t * 4)) * 0.25; heart.scale.setScalar(b); heart.rotation.y = t * 0.5; });
    },
    sci(R) {
      // одон орон судлалын бөмбөгөр, лабораторийн цамхаг, эргэх атом, ДНХ, аварга колба
      const obs = grp(K.vox([bx(0, 0, 0, 6, 3.5, 6, "#e9ecff"), bx(0, 0, 3.02, 1.6, 2.4, 0.05, "#5b6bd8")]));
      const dome = mesh(K.geo("dome", () => new T.SphereGeometry(3, 16, 8, 0, TAU, 0, Math.PI / 2)), K.m("#c9d0ff", { r: 0.5, flat: true })); dome.position.y = 3.5; obs.add(dome);
      const scope = K.vox([[0, 0, 0, 0.8, 0.8, 4, "#5b6bd8"]]); scope.position.set(0, 5.4, 1); scope.rotation.x = -0.6; obs.add(scope); put(obs, -16, 0, -20, 0.4);
      const lab = K.vox([bx(0, 0, 0, 5, 9, 5, "#b8c0f5"), bx(0, 9, 0, 3.4, 2, 3.4, "#a6aef0"), ...[1.5, 4, 6.5].flatMap((y) => [-1.4, 0, 1.4].map((x) => bx(x, y, 2.52, 0.9, 1.2, 0.05, "#7fe7ff")))]);
      put(lab, 14, 0, -24, -0.3);
      const atom = new T.Group(), nuc = mesh(K.unit(16), K.m("#ff5a8a", { e: "#ff2a6a", ei: 0.5 })); nuc.scale.setScalar(1); atom.add(nuc);
      for (let k = 0; k < 3; k++) { const ring = mesh(K.geo("orbit", () => new T.TorusGeometry(3, 0.08, 6, 48)), K.m("#7b61ff", { e: "#7b61ff", ei: 0.6 })), e = mesh(K.unit(10), K.m("#4cc9f0", { e: "#4cc9f0", ei: 1 }));
        e.scale.setScalar(0.35); const o = new T.Group(); o.add(ring, e); o.rotation.set(k * 1.05, k * 0.6, 0); atom.add(o); K.live(e, (dt, t) => { const a = t * (1.6 + k * 0.4); e.position.set(Math.cos(a) * 3, Math.sin(a) * 3, 0); }); }
      atom.userData.ns = 1; put(atom, 0, 13, -28, 0, 1.3); K.live(atom, (dt, t) => { atom.rotation.y = t * 0.4; });
      const dna = []; for (let i = 0; i < 16; i++) { const a = i * 0.55; dna.push([Math.cos(a) * 1.6, i * 0.7, Math.sin(a) * 1.6, 0.6, 0.6, 0.6, "#3fdc8a"], [-Math.cos(a) * 1.6, i * 0.7, -Math.sin(a) * 1.6, 0.6, 0.6, 0.6, "#ffb020"], [0, i * 0.7, 0, 2.6, 0.15, 0.15, "#c9d0ff"]); }
      const dn = K.vox(dna); dn.rotation.y = 0; put(dn, 21, 0.5, -10); K.live(dn, (dt, t) => { dn.rotation.y = t * 0.6; });
      const flask = (c) => grp(K.vox([bx(0, 0, 0, 2.4, 1.8, 2.4, "#e8f4ff"), bx(0, 1.8, 0, 0.8, 1.6, 0.8, "#e8f4ff"), bx(0, 0.1, 0, 2.2, 1.3, 2.2, c)], { e: c, ei: 0.25 }));
      [[-20, -6, "#3fdc8a"], [-12, -12, "#ff5a8a"], [9, -13, "#4cc9f0"]].forEach(([x, z, c]) => { const f = flask(c); put(f, x, 0, z, R() * 6); const b = mesh(K.unit(8), K.m(c, { e: c, ei: 0.8, op: 0.8 })); b.userData.ns = 1; DP.add(b);
        K.live(b, (dt, t) => { const k = (t * 0.5 + x) % 1; b.position.set(x, 3.4 + k * 2.4, z); b.scale.setScalar(0.25 + k * 0.2); b.material.opacity = 0.8 * (1 - k); }); });
    },
  };
  K.decor = (theme, seed = 5, par) => { const f = decor[theme]; DP = par || wg; if (f) try { f(rnd(seed)); } catch (err) { console.error(err); } DP = wg; };
  /* ---------- АЯЛАЛ: үе давах бүрт нээгдэх ШИНЭ газар — шоон газар (хөндий, толгод), ертөнцийн чимэглэл, онцлох газар, 5 од, хаалга ----------
     K.explore({hero, lv, key, onExit(won)}) → {stop()}. Баатрыг жойстик, сум/WASD, эсвэл газар товшиж алхуулна (камер ардаас дагана).
     Газар бүр (лаборатори × үе) өөр: онцлох газар, газрын хэлбэр, өдрийн цаг нь seed-ээр сонгогдоно. */
  const PLACES = [
    ["🏰", "Цайзын хөндий", (L) => { const w = "#c9c3d9", t = "#a99fc4"; for (let i = -3; i <= 3; i++) { L.push(bx(i, 0, -3, 1, 2.4, 1, w), bx(i, 0, 3, 1, 2.4, 1, w)); if (Math.abs(i) < 3) L.push(bx(-3, 0, i, 1, 2.4, 1, w), bx(3, 0, i, 1, 2.4, 1, w)); if (i % 2 === 0) L.push(bx(i, 2.4, -3, 1, 0.6, 1, w), bx(i, 2.4, 3, 1, 0.6, 1, w)); }
      [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(([x, z]) => L.push(bx(x, 0, z, 1.8, 4.2, 1.8, t), bx(x, 4.2, z, 2.2, 0.5, 2.2, "#ff5a63"), bx(x, 4.7, z, 1.2, 1.2, 1.2, "#ff7a84"))); L.push(bx(0, 0, 3, 1.6, 1.9, 1.2, "#8a5a3c"), bx(0, 0, 0, 2.6, 3, 2.6, t), bx(0, 3, 0, 3, 0.5, 3, "#ffd23f")); return 4.2; }],
    ["🗼", "Гэрэлт цамхагийн эрэг", (L) => { for (let y = 0; y < 8; y++) L.push(bx(0, y * 1.1, 0, 2.4 - y * 0.12, 1.1, 2.4 - y * 0.12, y % 2 ? "#ffffff" : "#ff5a63")); L.push(bx(0, 8.8, 0, 1.9, 1.2, 1.9, "#ffe27a"), bx(0, 10, 0, 2.2, 0.5, 2.2, "#3b2f4a"), bx(0, 0, 1.25, 0.9, 1.6, 0.1, "#8a5a3c")); return 1.8; }],
    ["🌳", "Модон байшингийн ой", (L) => { L.push(bx(0, 0, 0, 1.6, 6, 1.6, "#9a6a40"), bx(0, 6, 0, 7, 0.4, 7, "#c2814a"), bx(0, 6.4, 0, 4, 2.6, 4, "#ffcf8f"), bx(0, 9, 0, 4.8, 0.6, 4.8, "#ff7a5c"), bx(0, 6.4, 2.02, 1, 1.6, 0.05, "#8a5a3c"),
      bx(0, 9.6, 0, 6, 2.4, 6, "#5cc062"), bx(2.4, 7.4, -1.6, 3, 2.4, 3, "#4caf50"), bx(-2.4, 7.4, 1.4, 2.6, 2.2, 2.6, "#6ccf6a")); for (let y = 0; y < 6; y += 0.6) L.push(bx(1.2, y, 0.9, 0.7, 0.12, 0.2, "#7a5030")); return 2; }],
    ["🔺", "Пирамидын нууц", (L) => { for (let k = 0; k < 6; k++) L.push(bx(0, k * 0.9, 0, 9 - k * 1.5, 0.9, 9 - k * 1.5, k % 2 ? "#f0cd88" : "#e2b46c")); L.push(bx(0, 0, 4.5, 1.4, 1.8, 0.2, "#3b2f4a"), bx(0, 5.4, 0, 0.8, 0.8, 0.8, "#ffd23f")); return 4.6; }],
    ["🌬️", "Салхин тээрмийн тал", (L) => { L.push(bx(0, 0, 0, 3.4, 5, 3.4, "#fff6e0"), bx(0, 5, 0, 3.8, 0.6, 3.8, "#ff8c42"), bx(0, 5.6, 0, 2.4, 1.2, 2.4, "#ff9f5a"), bx(0, 0, 1.72, 1, 1.8, 0.05, "#8a5a3c"), bx(0, 2.6, 1.72, 0.9, 0.9, 0.05, "#7fd3ff")); return 2.4; },
      (g, R, live) => { const bl = new T.Group(); bl.add(K.vox([[0, 2.2, 0, 0.6, 4.4, 0.12, "#ffffff"], [0, -2.2, 0, 0.6, 4.4, 0.12, "#ffffff"], [2.2, 0, 0, 4.4, 0.6, 0.12, "#ffffff"], [-2.2, 0, 0, 4.4, 0.6, 0.12, "#ffffff"], [0, 0, 0, 0.7, 0.7, 0.4, "#8a5a3c"]])); bl.position.set(0, 4.4, 1.9); g.add(bl); live(bl, (dt, t) => { bl.rotation.z = t * 1.2; }); }],
    ["💎", "Эрдэнэсийн арал", (L) => { L.push(bx(0, 0, 0, 3.2, 1, 3.2, "#c9c3b5"), bx(0, 1, 0, 2.4, 1.2, 1.6, "#a8683a"), bx(0, 2.2, 0, 2.5, 0.5, 1.7, "#c2814a"), bx(0, 1.5, 0.82, 0.4, 0.5, 0.05, "#ffd23f"), bx(-1.2, 1, 1.2, 0.5, 0.5, 0.5, "#4cc9f0"), bx(1.3, 1, -1.1, 0.6, 0.6, 0.6, "#ff5a8a"), bx(1.4, 1, 1.2, 0.45, 0.45, 0.45, "#3fdc8a")); return 2; },
      (g, R, live) => { for (let i = 0; i < 4; i++) { const gm = mesh(K.geo("gem", () => new T.OctahedronGeometry(0.4)), K.m(["#4cc9f0", "#ff5a8a", "#3fdc8a", "#ffd23f"][i], { e: ["#4cc9f0", "#ff5a8a", "#3fdc8a", "#ffd23f"][i], ei: 0.6, r: 0.3 })); gm.position.set(Math.cos(i * 1.57) * 2.4, 3.4, Math.sin(i * 1.57) * 2.4); g.add(gm); live(gm, (dt, t) => { gm.rotation.y = t * 2; gm.position.y = 3.4 + Math.sin(t * 2 + i) * 0.3; }); } }],
    ["🍄", "Аварга мөөгний ой", (L) => { [[0, 0, 5, "#ff5a63"], [-3, 2, 3.4, "#ffb020"], [3, 1.5, 4, "#b392ff"], [1.5, -2.5, 2.6, "#4cc9f0"]].forEach(([x, z, h, c]) => { L.push(bx(x, 0, z, 0.9, h, 0.9, "#fff6e0"), bx(x, h, z, h * 0.8, 0.8, h * 0.8, c), bx(x, h + 0.8, z, h * 0.5, 0.5, h * 0.5, c), bx(x + h * 0.2, h + 0.5, z + h * 0.42, 0.4, 0.3, 0.05, "#ffffff")); }); return 3.4; }],
    ["🌈", "Солонгон гүүр", (L) => { ["#ff5a63", "#ff9f1c", "#ffd23f", "#3fdc8a", "#4cc9f0", "#7b61ff"].forEach((c, k) => { const r = 6 - k * 0.6; for (let a = 0; a <= 16; a++) { const th = Math.PI * a / 16; L.push([Math.cos(th) * r, Math.sin(th) * r * 0.9 + 0.3, 0, 0.75, 0.75, 1.2, c]); } }); L.push(bx(-6.3, 0, 0, 1.6, 0.6, 1.6, "#ffffff"), bx(6.3, 0, 0, 1.6, 0.6, 1.6, "#ffffff")); return 0; }],
    ["💧", "Хүрхрээтэй хад", (L) => { L.push(bx(0, 0, -1, 8, 7, 3, "#8d8a9e"), bx(-2.6, 7, -1, 2.8, 1, 3, "#5cc062"), bx(2.6, 7, -1, 2.8, 1, 3, "#5cc062"), bx(0, 0, 1.6, 6, 0.3, 3, "#4cbcef")); return 4; },
      (g, R, live) => { const wf = mesh(K.geo("wf", () => new T.BoxGeometry(2.2, 7, 0.4)), K.m("#7fd3ff", { e: "#4cbcef", ei: 0.4, op: 0.8 })); wf.position.set(0, 3.6, 0.6); g.add(wf); live(wf, (dt, t) => { wf.material.emissiveIntensity = 0.35 + Math.sin(t * 6) * 0.12; }); }],
    ["🔭", "Одон орны толгод", (L) => { L.push(bx(0, 0, 0, 4.6, 4, 4.6, "#e9ecff"), bx(0, 0, 2.32, 1.2, 1.9, 0.05, "#5b6bd8")); return 2.8; },
      (g, R, live) => { const d = mesh(K.geo("odome", () => new T.SphereGeometry(2.3, 16, 8, 0, TAU, 0, Math.PI / 2)), K.m("#c9d0ff", { r: 0.5, flat: true })); d.position.y = 4; g.add(d); const sc = K.vox([[0, 0, 0, 0.7, 0.7, 3.4, "#5b6bd8"]]); sc.position.set(0, 5.4, 1); sc.rotation.x = -0.7; g.add(sc); live(sc, (dt, t) => { sc.rotation.y = Math.sin(t * 0.4) * 0.8; }); }],
    ["🌸", "Цэцэгт бөмбөгөр", (L) => { for (let a = 0; a < 12; a++) { const th = a / 12 * TAU; L.push(bx(Math.cos(th) * 3.4, 0, Math.sin(th) * 3.4, 0.4, 3, 0.4, "#ffffff")); } [[0, 0], [1.4, 0.8], [-1.2, -1], [0.5, -1.6], [-1.6, 1]].forEach(([x, z], i) => L.push(bx(x, 0, z, 0.25, 0.9, 0.25, "#4f9a3a"), bx(x, 0.9, z, 0.7, 0.5, 0.7, ["#ff5a8a", "#ffd23f", "#b392ff", "#ff8c42", "#4cc9f0"][i]))); return 3.6; },
      (g) => { const d = mesh(K.geo("gdome", () => new T.SphereGeometry(3.6, 18, 9, 0, TAU, 0, Math.PI / 2)), K.m("#dff6ff", { op: 0.35, r: 0.1 })); d.position.y = 2.6; g.add(d); }],
    ["🌋", "Галт уулын агуй", (L) => { L.push(bx(-2.6, 0, 0, 2.4, 4, 4, "#7a5a4a"), bx(2.6, 0, 0, 2.4, 4, 4, "#7a5a4a"), bx(0, 4, 0, 7.6, 1.8, 4, "#8a6a58"), bx(0, 5.8, 0, 5, 1.4, 3.4, "#9a7a66"), bx(0, 0, -1.8, 2.8, 3.6, 0.4, "#3b2f4a"), bx(0, 7.2, 0, 2.4, 0.3, 2.4, "#ffb020")); return 4.2; }],
  ];
  const SKYV = [["#3f9ef0", "#8fd0ff", "#d9f1ff"], ["#3f97e8", "#ffcf8f", "#ffe6c2"], ["#7299ee", "#ffc2da", "#ffeef4"], ["#3ea8e0", "#b5ecd6", "#e8fff3"], ["#6788ee", "#c6bcff", "#eeeaff"]];
  const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  K.place = (key, lv) => PLACES[(hash(key) + lv * 5) % PLACES.length];
  K.explore = (o) => {
    const theme = K.theme || X.lab?.w || "", TH = WORLDS[theme] || {}, seed = hash((o.key || "") + "|" + o.lv), R = rnd(seed), PL = K.place(o.key || "", o.lv);
    const N = 36, C = 1.25, HALF = (N * C) / 2, STEP = 0.5;
    const EG = new T.Group(); EG.userData.ns = 1; X.g.add(EG);
    const live = (obj, fn) => K.live(obj, fn);
    // тэнгэр (ертөнцийн өнгө эсвэл үеийн өдрийн цаг)
    const skyC = TH.sky || SKYV[(seed >>> 3) % SKYV.length], skc = canvas(4, 512), sx = skc.getContext("2d"), sg = sx.createLinearGradient(0, 0, 0, 512);
    sg.addColorStop(0, skyC[0]); sg.addColorStop(0.32, skyC[1]); sg.addColorStop(0.5, skyC[2]); sg.addColorStop(1, skyC[2]); sx.fillStyle = sg; sx.fillRect(0, 0, 4, 512);
    const sky = mesh(new T.SphereGeometry(150, 32, 16), new T.MeshBasicMaterial({ map: ctex(skc), side: T.BackSide, fog: false, depthWrite: false, toneMapped: false })); sky.renderOrder = -10; sky.raycast = () => {}; EG.add(sky);
    const sc = X.g.parent, fog0 = sc?.fog ? [sc.fog.color.clone(), sc.fog.near, sc.fog.far, sc.background] : null;
    if (sc?.fog) { sc.fog.color.copy(X.col(skyC[2])); sc.fog.near = 30; sc.fog.far = 110; sc.background = X.col(skyC[2]); }
    // газрын өндөр (шоо бүр STEP өндөр): төв нь тэгш, тойрон толгод, захдаа хана
    const ph1 = R() * 6, ph2 = R() * 6, HT = new Int8Array(N * N);
    const idx = (i, j) => j * N + i, cxz = (i) => -HALF + (i + 0.5) * C, cell = (x) => Math.floor((x + HALF) / C);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = cxz(i), z = cxz(j), r = Math.hypot(x, z);
      let h = r < 10 ? 0 : Math.max(0, Math.round((Math.sin(x * 0.35 + ph1) + Math.cos(z * 0.3 + ph2) + 1.2) * (r - 10) / 6));
      if (r > HALF - 2.5) h = Math.max(h, 6); HT[idx(i, j)] = Math.min(8, h); }
    const hAt = (x, z) => { const i = cell(x), j = cell(z); return i < 0 || j < 0 || i >= N || j >= N ? 99 : HT[idx(i, j)]; };
    const gc = TH.ground || PAL.grass, side = shade(gc[1], -0.25);
    const im = new T.InstancedMesh(BOX(), new T.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), N * N), col = new T.Color();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = HT[idx(i, j)], hh = (h + 1) * STEP;
      m4.compose(v3.set(cxz(i), hh / 2 - STEP, cxz(j)), q4.identity(), s3.set(C * 0.985, hh, C * 0.985)); im.setMatrixAt(idx(i, j), m4);
      col.set(h >= 5 ? side : gc[(i * 7 + j * 3) % 3]).convertSRGBToLinear(); im.setColorAt(idx(i, j), col); }
    im.instanceColor.needsUpdate = true; im.receiveShadow = true; im.userData.ns = 1; EG.add(im);
    // ертөнцийн чимэглэл (өөр seed) — газрын өндөрт суулгана
    const DG = new T.Group(); EG.add(DG); K.decor(theme || "nature", seed % 997, DG);
    for (const c of DG.children) { if (c.userData.ray) { c.visible = false; continue; } const h = hAt(c.position.x, c.position.z); if (h < 99) c.position.y += h * STEP; }
    // онцлох газар (z = −9)
    const LG = new T.Group(); LG.position.set(0, 0, -9); EG.add(LG); const LL = []; const lr = PL[2](LL); LG.add(K.vox(LL)); PL[3]?.(LG, R, live);
    // мөргөлдөх тойргууд (xz): чимэглэл + онцлох газар
    const circ = []; const bb = new T.Box3(), bs = new T.Vector3();
    for (const c of DG.children) { bb.setFromObject(c); if (bb.isEmpty() || bb.min.y > 2.5 + hAt(c.position.x, c.position.z) * STEP) continue; bb.getSize(bs); const r = Math.min(3, Math.max(bs.x, bs.z) / 2 * 0.8); if (r > 0.25) circ.push([c.position.x, c.position.z, r]); }
    if (lr) circ.push([0, -9, lr]);
    // одод (5) — алхаж хүрч болох газарт
    const starG = K.geo("estar", () => new T.OctahedronGeometry(0.42)), starM = K.m("#ffd23f", { e: "#ffb400", ei: 0.9, r: 0.3 }), stars = [];
    // o.items — одны оронд үсгийн шоо (үсгийн арал): хүрэхэд o.onItem(item)
    const items = Array.isArray(o.items) && o.items.length ? o.items.slice(0, 8) : null, want = items ? items.length : 5, ico = items ? "🔤" : "⭐";
    for (let k = 0; stars.length < want && k < 600; k++) { const a = R() * TAU, d = 5 + R() * 13, x = Math.sin(a) * d, z = Math.cos(a) * d, h = hAt(x, z);
      if (h > 3 || circ.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + 1) || stars.some((s) => Math.hypot(s.x - x, s.z - z) < 4)) continue;
      const it = items ? items[stars.length] : null, m = it ? K.block(it.label, { w: 1.5, h: 1.1, d: 0.7, px: 0.6 }) : mesh(starG, starM), y0 = it ? 0.25 : 1, sp = it ? 0.9 : 2.4;
      m.position.set(x, h * STEP + y0, z); EG.add(m); const ph = R() * 6; stars.push({ m, x, z, got: false, it }); live(m, (dt, t) => { m.rotation.y = t * sp; m.position.y = hAt(x, z) * STEP + y0 + Math.sin(t * 2.5 + ph) * 0.18; }); }
    // хаалга (бүх од олдоход онцлох газрын өмнө)
    const PZ = -9 + Math.max(lr, 1.5) + 2, portal = new T.Group(); portal.position.set(0, hAt(0, PZ) * STEP, PZ); portal.visible = false; EG.add(portal);
    const ring = mesh(K.geo("pring2", () => new T.TorusGeometry(1.3, 0.22, 10, 40)), K.m("#b392ff", { e: "#7b61ff", ei: 1 })); ring.position.y = 1.5; portal.add(ring);
    const disc = mesh(K.geo("pdisc", () => new T.CircleGeometry(1.15, 32)), new T.MeshBasicMaterial({ color: X.col("#e9e3ff"), transparent: true, opacity: 0.7, side: T.DoubleSide, toneMapped: false })); disc.position.y = 1.5; portal.add(disc);
    live(portal, (dt, t) => { ring.rotation.z = t; disc.material.opacity = 0.55 + Math.sin(t * 4) * 0.2; });
    // HUD: буцах, одны тоо, газрын нэр, жойстик
    const hud = X.hud(`<div class="abx"><button type="button" class="abx-b abx-back" data-x="back" aria-label="Тоглоом руу буцах">↩️</button>
      <div class="abx-top"><b>${PL[0]} ${PL[1]}</b><span class="abx-st">${ico} 0 / ${stars.length}</span></div>
      <div class="abx-tip">${items ? "Үсгүүдийг олж цуглуулаад хаалгаар гараарай!" : "Одуудыг цуглуулаад хаалгаар гараарай!"}</div>
      <div class="abx-joy" aria-label="Баатрыг алхуулах"><i></i></div></div>`);
    if (!document.getElementById("abx-css")) { const st = document.createElement("style"); st.id = "abx-css"; st.textContent = `
.abx{position:absolute;inset:0;pointer-events:none;font:800 15px/1.2 Manrope,system-ui,sans-serif;color:#3b2f4a;-webkit-user-select:none;user-select:none}
.abx-b{position:absolute;left:max(12px,env(safe-area-inset-left));top:12px;width:64px;height:64px;border:0;border-radius:22px;background:linear-gradient(180deg,#fff,#fff3da);box-shadow:0 6px 0 #e0c79a,0 10px 18px -8px rgba(59,47,74,.5);font-size:30px;pointer-events:auto;cursor:pointer;touch-action:manipulation}
.abx-top{position:absolute;left:50%;top:14px;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 16px;border-radius:18px;background:rgba(255,255,255,.93);box-shadow:0 6px 18px -8px rgba(59,47,74,.45);white-space:nowrap}
.abx-top b{font-size:16px}.abx-st{font-size:20px;color:#b7791f}
.abx-tip{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);padding:7px 14px;border-radius:14px;background:rgba(255,255,255,.88);font-size:13px;white-space:nowrap}
.abx-joy{position:absolute;left:max(18px,env(safe-area-inset-left));bottom:max(18px,env(safe-area-inset-bottom));width:132px;height:132px;border-radius:50%;background:rgba(255,255,255,.35);border:3px solid rgba(255,255,255,.85);box-shadow:0 8px 24px -10px rgba(59,47,74,.5);pointer-events:auto;touch-action:none}
.abx-joy i{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:linear-gradient(180deg,#fff,#ffe6b3);box-shadow:0 4px 0 #e0c79a}
@media (max-width:560px){.abx-top{top:84px}.abx-top b{font-size:14px}.abx-tip{bottom:160px;font-size:12px}.abx-joy{width:120px;height:120px}}
@media (max-height:520px){.abx-tip{display:none}.abx-joy{width:108px;height:108px}}`; document.head.append(st); }
    const $st = hud.querySelector(".abx-st"), $tip = hud.querySelector(".abx-tip"), joy = hud.querySelector(".abx-joy"), knob = joy.querySelector("i");
    let jx = 0, jz = 0, jid = null, tgt = null, keys = new Set(), done = false, got = 0;
    const jset = (e) => { const r = joy.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), m = r.width / 2, l = Math.hypot(dx, dy), k = l > m ? m / l : 1;
      jx = (dx * k) / m; jz = (dy * k) / m; knob.style.transform = `translate(${dx * k * 0.6}px,${dy * k * 0.6}px)`; tgt = null; };
    joy.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); jid = e.pointerId; try { joy.setPointerCapture(jid); } catch {} audio(); jset(e); });
    joy.addEventListener("pointermove", (e) => { if (e.pointerId === jid) jset(e); });
    const jend = (e) => { if (e.pointerId !== jid) return; jid = null; jx = jz = 0; knob.style.transform = ""; };
    joy.addEventListener("pointerup", jend); joy.addEventListener("pointercancel", jend); joy.addEventListener("lostpointercapture", jend);
    const KM = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
    const kd = (e) => { if (!KM[e.code] || !hud.isConnected) return; e.preventDefault(); keys.add(e.code); tgt = null; }, ku = (e) => keys.delete(e.code);
    addEventListener("keydown", kd); addEventListener("keyup", ku);
    const hero = o.hero, hp = new T.Vector3(0, 0, 6), lift0 = hero.st?.lift, hs0 = hero.g.scale.x; hero.set([0, 0, 6]); hero.look(null); if (lift0 != null) hero.st.lift = 0; // аялалд чулуугүй газар
    hero.g.scale.setScalar(1.3); // аялалд камер холоос дагадаг — баатар тод харагдана (буцахад тоглоомын хэмжээ сэргэнэ)
    const plane = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3();
    const stop = (won) => {
      if (done) return; done = true; removeEventListener("keydown", kd); removeEventListener("keyup", ku); hero.drive?.(0, 0); if (lift0 != null) hero.st.lift = lift0; hero.g.scale.setScalar(hs0);
      const all = []; EG.traverse((m) => all.push(m)); EG.parent?.remove(EG); hud.remove(); // салгасан биетийн K.live автоматаар зогсоно
      all.forEach((m) => { if (m !== EG && m.parent) m.parent.remove(m); });
      all.forEach((m) => { if (m.geometry && !m.geometry.userData?.shared) m.geometry.dispose?.(); });
      if (sc?.fog && fog0) { sc.fog.color.copy(fog0[0]); sc.fog.near = fog0[1]; sc.fog.far = fog0[2]; sc.background = fog0[3]; }
      o.onExit?.(won);
    };
    hud.querySelector('[data-x="back"]').addEventListener("click", (e) => { e.stopPropagation(); sfx("tap"); stop(false); });
    if (items) { K.clip("p-trip", PL[1] + "! Үсгүүдийг олж цуглуулаарай."); X.note(`${PL[0]} Шинэ газар: «${PL[1]}» — ${stars.length} үсгийг олж, дуудлагыг нь сонсоод хаалгаар гараарай!`); }
    else { K.say(PL[1] + "! Одуудыг цуглуулаарай.", 0.85); X.note(`${PL[0]} Шинэ газар: «${PL[1]}» — ${stars.length} одыг олж цуглуулаад хаалгаар гараарай!`); }
    live(EG, (dt) => {
      if (done) return;
      let mx = jx, mz = jz; for (const k of keys) { mx += KM[k][0]; mz += KM[k][1]; }
      if (tgt && !mx && !mz) { const dx = tgt[0] - hp.x, dz = tgt[1] - hp.z, l = Math.hypot(dx, dz); if (l < 0.3) tgt = null; else { mx = dx / l; mz = dz / l; } }
      const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
      if (l > 0.08) {
        const sp = 4.6 * dt, ch = hAt(hp.x, hp.z), ok = (x, z) => { const h = hAt(x, z); return h - ch <= 1 && !circ.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + 0.45); };
        const nx = hp.x + mx * sp, nz = hp.z + mz * sp;
        if (ok(nx, nz)) { hp.x = nx; hp.z = nz; } else if (ok(nx, hp.z)) hp.x = nx; else if (ok(hp.x, nz)) hp.z = nz; else tgt = null;
        hero.drive?.(mx, mz);
      } else hero.drive?.(0, 0);
      const gy = hAt(hp.x, hp.z) * STEP; hp.y += (gy - hp.y) * Math.min(1, dt * 14); hero.g.position.set(hp.x, hp.y, hp.z);
      const zz = X.size(), por = zz.w / zz.h < 0.9; // босоо дэлгэцэнд илүү холоос, дээрээс — эргэн тойрон харагдана
      X.view([hp.x, hp.y + (por ? 9.5 : 6.6), hp.z + (por ? 12.5 : 10)], [hp.x, hp.y + 0.8, hp.z - (por ? 2.5 : 1.6)]);
      for (const s of stars) if (!s.got && Math.hypot(s.x - hp.x, s.z - hp.z) < 1.15) { s.got = true; got++; K.fx?.sparkle?.([s.x, s.m.position.y, s.z], 24); sfx("coin"); K.trash ? K.trash(s.m) : (s.m.visible = false); if (s.it) { try { o.onItem?.(s.it); } catch (err) { console.error(err); } }
        $st.textContent = `${ico} ${got} / ${stars.length}`; $st.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 380 });
        if (got >= stars.length) { portal.visible = true; K.grow?.(portal); sfx("fanfare"); $tip.textContent = "✨ Хаалга нээгдлээ — хаалга руу ор!"; K.say("Хаалга нээгдлээ!", 0.85); } }
      if (portal.visible && Math.hypot(hp.x, hp.z - PZ) < 1.3) { sfx("whoosh"); stop(true); }
    });
    return {
      stop, kill() { o.onExit = null; stop(false); }, _t: { stars, pz: PZ, place: PL[1], tp(x, z) { hp.x = x; hp.z = z; } }, // _t — тестэд // kill — туршилт солигдоход (onExit-гүй)
      tap(info) { if (done || !info?.ray) return false; if (info.ray.intersectPlane(plane, hit)) { tgt = [hit.x, hit.z]; return true; } return false; },
    };
  };

  // одот тэнгэр (сансар): тэнгэрийн бөмбөрцөг дээрх анивчих одод
  const starField = () => { const N = 600, g = new T.BufferGeometry(), p = new Float32Array(N * 3), R = rnd(99);
    for (let i = 0; i < N; i++) { const th = R() * TAU, ph = Math.acos(lerp(-0.15, 1, R())), r = 140; p[i * 3] = Math.sin(ph) * Math.cos(th) * r; p[i * 3 + 1] = Math.cos(ph) * r; p[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * r; }
    g.setAttribute("position", new T.BufferAttribute(p, 3));
    const m = new T.PointsMaterial({ size: 1.6, map: sparkTex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, toneMapped: false, color: X.col("#ffffff") });
    const pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = -9; wg.add(pts); K.live(pts, (dt, t) => { m.opacity = 0.75 + Math.sin(t * 1.7) * 0.2; pts.rotation.y = t * 0.004; }); };
  K.world = (o = {}) => {
    // TH — лабораторийн ертөнц (каталогийн 4-р багана → X.lab.w, эсвэл o.theme): тэнгэр, газар, толгод, чимэглэл
    const theme = o.theme || X.lab?.w || "", TH = WORLDS[theme] || null; K.theme = theme;
    const md0 = PAL.mood[o.mood] || PAL.mood.day, md = TH?.sky ? { sky: TH.sky, hills: TH.hills || md0.hills, mount: TH.mount || md0.mount } : md0;
    const R = rnd(o.seed || 7), sand = !TH?.ground && o.ground === "sand", gcol = TH?.ground || (sand ? PAL.sand : o.ground && o.ground[0] === "#" ? [o.ground, shade(o.ground, -0.1), shade(o.ground, 0.15)] : PAL.grass);
    const add = (m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); wg.add(m); return m; };
    const sc = X.g.parent; if (sc?.fog) { sc.fog.color.copy(X.col(md.sky[2])); sc.fog.near = TH?.fog?.[0] ?? 36; sc.fog.far = TH?.fog?.[1] ?? 132; sc.background = X.col(md.sky[2]); }
    // тэнгэр: босоо градиент бөмбөрцөг
    const skc = canvas(4, 512), sx = skc.getContext("2d"), sg = sx.createLinearGradient(0, 0, 0, 512);
    sg.addColorStop(0, md.sky[0]); sg.addColorStop(0.3, md.sky[1]); sg.addColorStop(0.49, md.sky[2]); sg.addColorStop(1, md.sky[2]); sx.fillStyle = sg; sx.fillRect(0, 0, 4, 512);
    const sky = add(mesh(new T.SphereGeometry(150, 32, 16), new T.MeshBasicMaterial({ map: ctex(skc), side: T.BackSide, fog: false, depthWrite: false, toneMapped: false }))); sky.renderOrder = -10;
    K.sky = sky; // хуучин API-тай нийцэл: тэнгэрийн mesh
    // нар: инээмсэглэсэн царай, туяа, гэрэлтэлт
    if (o.sun !== false && TH?.sun !== false) {
      const sp = new T.Vector3(-0.5, 0.16, -1).normalize().multiplyScalar(132);
      const sv = canvas(256, 256), s2 = sv.getContext("2d"), gr = s2.createRadialGradient(108, 100, 8, 128, 128, 122);
      gr.addColorStop(0, "#fffbe3"); gr.addColorStop(0.55, "#ffe26b"); gr.addColorStop(1, "#ffc43a"); s2.fillStyle = gr; s2.beginPath(); s2.arc(128, 128, 122, 0, TAU); s2.fill();
      s2.strokeStyle = "#e39a2c"; s2.lineWidth = 10; s2.lineCap = "round"; [92, 164].forEach((x) => { s2.beginPath(); s2.arc(x, 118, 15, Math.PI * 1.12, Math.PI * 1.88); s2.stroke(); });
      s2.beginPath(); s2.arc(128, 136, 36, Math.PI * 0.18, Math.PI * 0.82); s2.stroke();
      s2.fillStyle = "rgba(255,120,120,.45)"; [[74, 152], [182, 152]].forEach(([x, y]) => { s2.beginPath(); s2.ellipse(x, y, 17, 11, 0, 0, TAU); s2.fill(); });
      const sun = add(mesh(new T.CircleGeometry(8.5, 48), new T.MeshBasicMaterial({ map: ctex(sv), transparent: true, fog: false, toneMapped: false, depthWrite: false })), sp.x, sp.y, sp.z); sun.lookAt(0, 4, 20); sun.renderOrder = -8;
      const rc = canvas(256, 256), r2 = rc.getContext("2d"); r2.translate(128, 128);
      for (let i = 0; i < 14; i++) { r2.rotate(TAU / 14); const g2 = r2.createLinearGradient(0, 0, 0, -128); g2.addColorStop(0, "rgba(255,240,170,.85)"); g2.addColorStop(1, "rgba(255,240,170,0)"); r2.fillStyle = g2; r2.beginPath(); r2.moveTo(-10, 0); r2.lineTo(0, -128); r2.lineTo(10, 0); r2.fill(); }
      const spr = (tex, s, op) => { const m = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, opacity: op, depthWrite: false, fog: false, toneMapped: false, blending: T.AdditiveBlending })); m.scale.set(s, s, 1); m.position.copy(sp).multiplyScalar(1.01); m.renderOrder = -9; wg.add(m); return m; };
      const rays = spr(ctex(rc), 46, 0.5), glow = spr(radTex("rgba(255,236,160,.95)"), 70, 0.7);
      K.live(wg, (dt, t) => { rays.material.rotation = t * 0.05; glow.material.opacity = 0.66 + Math.sin(t * 0.8) * 0.06; });
    }
    // газар: зөөлөн толботой өвс (эсвэл элс) — давтагдах бүрхэвч
    const gc = canvas(512, 512), gx = gc.getContext("2d"); gx.fillStyle = gcol[0]; gx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) { const x = R() * 512, y = R() * 512, r = 26 + R() * 70, c = i % 2 ? gcol[1] : gcol[2];
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { const g2 = gx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); g2.addColorStop(0, hexA(c, 0.5)); g2.addColorStop(1, hexA(c, 0)); gx.fillStyle = g2; gx.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); } }
    for (let i = 0; i < 1400; i++) { gx.fillStyle = i % 3 ? hexA(gcol[2], 0.55) : hexA(gcol[1], 0.6); gx.fillRect(R() * 512, R() * 512, 2, 3 + R() * 4); }
    if (TH?.grid) { gx.strokeStyle = hexA(TH.grid, 0.55); gx.lineWidth = 3; for (let k = 0; k <= 512; k += 64) { gx.beginPath(); gx.moveTo(k, 0); gx.lineTo(k, 512); gx.moveTo(0, k); gx.lineTo(512, k); gx.stroke(); } }
    const gt = ctex(gc); gt.wrapS = gt.wrapT = T.RepeatWrapping;
    let inner = 9.5; // цэцэг, өвсийг тоглоомын талбайгаас холдуулах радиус
    if (o.island) {
      // далай + арал (элсэн эрэг, ногоон орой, хөөсөн цагираг)
      const wt = K.waterTex(28, 28, TH?.sea, theme === "space");
      const sea = add(mesh(new T.CircleGeometry(140, 64), new T.MeshStandardMaterial({ map: wt, roughness: 0.25, metalness: 0.05 })), 0, -0.42, 0); sea.rotation.x = -Math.PI / 2; sea.userData.rs = 1;
      K.live(wg, (dt, t) => { wt.offset.set(t * 0.012, t * 0.02); });
      const isl = new T.Group(); isl.scale.set(1.38, 1, 1); isl.position.z = 0.6; wg.add(isl);
      const beach = mesh(new T.CylinderGeometry(11.2, 12.4, 1.2, 64), K.m(PAL.sand[0], { r: 1 })); beach.position.y = -0.6; beach.userData.rs = 1; isl.add(beach);
      const top = mesh(new T.CircleGeometry(10.2, 64), new T.MeshStandardMaterial({ map: gt, roughness: 1 })); gt.repeat.set(5, 5); top.rotation.x = -Math.PI / 2; top.position.y = 0.006; top.userData.rs = 1; isl.add(top);
      const foam = mesh(new T.RingGeometry(12.2, 13.4, 64), new T.MeshBasicMaterial({ color: X.col("#ffffff"), transparent: true, opacity: 0.55, depthWrite: false })); foam.rotation.x = -Math.PI / 2; foam.position.y = -0.4; isl.add(foam);
      K.live(foam, (dt, t) => { const s = 1 + Math.sin(t * 1.4) * 0.02; foam.scale.set(s, s, 1); foam.material.opacity = 0.42 + Math.sin(t * 1.4) * 0.14; });
      inner = 99;
    } else {
      const ground = add(mesh(new T.CircleGeometry(140, 72), new T.MeshStandardMaterial({ map: gt, roughness: 1 }))); gt.repeat.set(26, 26); ground.rotation.x = -Math.PI / 2; ground.userData.rs = 1;
    }
    // гол (o.river = өргөн): араас урагш урсана, элсэн эрэгтэй, сараана навчтай; цэцэг, өвс голд ургахгүй
    if (o.river) {
      const rw = o.river, wt = K.waterTex(rw / 2.2, 59 / 2.2);
      const riv = add(mesh(new T.PlaneGeometry(rw, 59), new T.MeshStandardMaterial({ map: wt, roughness: 0.2, metalness: 0.05 })), 0, 0.03, -15.5); riv.rotation.x = -Math.PI / 2; riv.userData.rs = 1;
      riv.material.userData.own = true; K.live(riv, (dt, t) => wt.offset.set(Math.sin(t * 0.3) * 0.02, t * 0.16));
      [-1, 1].forEach((s) => { const bk = add(mesh(K.toyGeo(0.7, 0.14, 59, 0.06), K.m(gcol === PAL.sand ? "#e2b874" : PAL.sand[0], { r: 1, vc: true })), s * (rw / 2 + 0.2), 0, -15.5); bk.userData.rs = 1; });
      const pad = K.m("#4fbf6a", { r: 0.7 }), lily = K.geo("lily", () => new T.CylinderGeometry(1, 1, 0.04, 20, 1, false, 0.35, TAU - 0.35));
      [[-0.34, 5.2, 0.42], [0.28, 7.4, 0.36], [-0.2, -6.5, 0.5], [0.3, 2.6, 0.3]].forEach(([fx, z, s]) => { const l = add(mesh(lily, pad), fx * rw, 0.05, z); l.scale.set(s, 1, s); l.rotation.y = R() * 6;
        if (s > 0.4) { const fl = add(mesh(K.unit(10), K.m("#ff9ec7", { r: 0.6 })), fx * rw + 0.08, 0.14, z); fl.scale.set(0.13, 0.09, 0.13); } });
      inner = Math.max(inner, 0); o._rw = rw;
    }
    // толгод (давхар эгнээ) ба хол уулс (оройдоо цастай)
    const hillGeo = K.geo("hill", () => new T.SphereGeometry(1, 36, 12, 0, TAU, 0, Math.PI / 2));
    const hc = TH?.hills || (o.hills === "dunes" || o.mood === "gold" ? PAL.mood.gold.hills : md.hills);
    for (let i = 0; i < (TH?.hills === false ? 0 : 22); i++) {
      // намхан толгод — тэнгэрийн зурвас (нар, үүл, уул) харагдана; арал дээр ойрын толгод байхгүй (далай харагдана)
      const th = lerp(-1.45, 1.45, i / 21) + (R() - 0.5) * 0.12, far = i % 2, dist = (far ? 52 : 28) + R() * (far ? 26 : 12) + (o.island ? 26 : 0), r = (far ? 14 : 8) + R() * (far ? 14 : 7);
      if (o.island && !far) continue;
      const h = mesh(hillGeo, K.m(hc[i % hc.length], { r: 1 })); h.scale.set(r * (1.4 + R() * 0.6), r * (far ? 0.24 + R() * 0.14 : 0.17 + R() * 0.12), r); add(h, Math.sin(th) * dist * 1.15, o.island ? -0.6 : -0.25, -Math.cos(th) * dist - 4);
    }
    const mtGeo = K.geo("mt", () => new T.ConeGeometry(1, 1, 7, 1));
    for (let i = 0; i < (TH?.mount === false ? 0 : 7); i++) {
      const th = lerp(-1.0, 1.0, i / 6) + (R() - 0.5) * 0.2, dist = 92 + R() * 18, h = 20 + R() * 16, r = 20 + R() * 14, x = Math.sin(th) * dist * 1.1, z = -Math.cos(th) * dist, ry = R() * 3;
      const m = mesh(mtGeo, K.m(md.mount, { r: 1, flat: true })); m.scale.set(r, h, r * 0.8); m.rotation.y = ry; add(m, x, h / 2 - 1, z);
      if (o.mood !== "gold" && TH?.snow !== false) { const c = mesh(mtGeo, K.m(PAL.snow, { r: 0.9, flat: true })); c.scale.set(r * 0.34, h * 0.34, r * 0.27); c.rotation.y = ry; add(c, x, h - 1 - h * 0.17, z); }
    }
    // гэр
    const gerAt = (x, z, s = 1, ry = 0) => {
      const gg = new T.Group(), cy = (rt, rb, h, c, y, seg = 30) => { const m = mesh(K.geo(`gc${rt}|${rb}|${h}|${seg}`, () => new T.CylinderGeometry(rt, rb, h, seg)), K.m(c, { r: 0.85 })); m.position.y = y; gg.add(m); return m; };
      cy(2.2, 2.25, 1.6, PAL.ger, 0.8); cy(2.24, 2.27, 0.22, PAL.gerBand, 1.38); cy(2.27, 2.29, 0.14, "#4da3ff", 0.2);
      const roof = mesh(K.geo("groof", () => new T.ConeGeometry(2.6, 1.25, 30)), K.m("#fffdf8", { r: 0.85 })); roof.position.y = 2.2; gg.add(roof);
      cy(0.42, 0.42, 0.2, "#ff7a59", 2.86, 16);
      const door = mesh(K.geo("gdoor", () => new T.BoxGeometry(0.95, 1.2, 0.14)), K.m(PAL.door, { r: 0.6 })); door.position.set(0, 0.62, 2.2); gg.add(door);
      gg.scale.setScalar(s); gg.rotation.y = ry; gg.traverse((m) => { if (m.isMesh) m.userData.cs = 1; }); add(gg, x, 0, z); return gg;
    };
    if (!o.island) [[-12.5, -12, 0.95, 0.35], [13.5, -14, 0.85, -0.4]].slice(0, TH?.gers != null ? Math.min(TH.gers, o.gers ?? 2) : o.gers ?? 2).forEach(([x, z, s, ry]) => gerAt(x, z, s, ry));
    // үүл (хөвсгөр бөмбөлгүүд — аажмаар нүүнэ)
    const clouds = [];
    for (let i = 0; i < (TH?.clouds === false ? 0 : 8); i++) { const cg = new T.Group(), n = 4 + (i % 3), M = K.m("#ffffff", { r: 1, e: "#eef6ff", ei: 0.55 });
      for (let k = 0; k < n; k++) { const m = mesh(K.unit(16), M); const s = 2 + R() * 2; m.scale.set(s * 1.25, s * 0.78, s); m.position.set((k - n / 2) * 2.3 + R(), R() * 1.1, (R() - 0.5) * 2); cg.add(m); }
      cg.scale.setScalar(0.8 + R() * 0.6); add(cg, -80 + i * 22 + R() * 8, 13 + R() * 10, -48 - R() * 30); clouds.push({ g: cg, v: 0.5 + R() * 0.9 }); }
    // цэцэг, өвсний сэвсгэр — тоглоомын талбайгаас гадна (урд, хажуу, ар)
    const spots = []; const okSpot = (x, z) => (o.river && Math.abs(x) < o.river / 2 + 0.9 ? false : o.island ? Math.hypot(x / 1.38, z - 0.6) < 9.6 && (z > 4.2 || Math.abs(x) > 8.6) : z > 5 || z < -7 || Math.abs(x) > inner);
    for (let i = 0; spots.length < 360 && i < 5000; i++) { const x = (R() - 0.5) * 44, z = -16 + R() * 24.5; if (okSpot(x, z)) spots.push([x, z]); }
    const FLC = TH?.flowers || PAL.flower, fls = spots.slice(0, FLC.length ? 150 : 0); FLC.forEach((hex, k) => { const mine = fls.filter((_, i) => i % FLC.length === k);
      if (mine.length) inst(flowerGeo(hex), K.m("#ffffff", { r: 0.8, vc: true }), mine.length, (mm, i) => mm.compose(v3.set(mine[i][0], 0, mine[i][1]), q4.setFromEuler(e3.set(0, R() * 6, 0)), s3.setScalar(1.1 + R() * 0.8)), wg); });
    const tuftGeo = K.geo("tuft" + (TH?.tuft || (sand ? "s" : "")), () => { const items = [], cone = new T.ConeGeometry(0.06, 0.6, 3, 1).translate(0, 0.3, 0), lo = lin(TH?.tuft?.[0] || (sand ? "#b9a24a" : "#5b9c43")), hi = lin(TH?.tuft?.[1] || (sand ? "#e9dd8c" : "#c2ef97"));
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + 0.3; items.push({ geo: cone, m: m4.clone().compose(v3.set(Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05), q4.setFromEuler(e3.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35)), s3.set(1, 0.8 + (i % 3) * 0.25, 1)), c: (y) => { const k = clamp(y / 0.6, 0, 1); return [lerp(lo[0], hi[0], k), lerp(lo[1], hi[1], k), lerp(lo[2], hi[2], k)]; } }); }
      const out = merge(items); cone.dispose(); return out; });
    const tufts = TH?.tufts === false ? [] : spots.slice(150).map(([x, z]) => ({ x, z, ry: R() * 6, s: (0.9 + R() * 1.1) * (TH?.tuftS || 1), ph: R() * 6 }));
    const tIM = tufts.length ? inst(tuftGeo, K.m("#ffffff", { r: 0.85, vc: true }), tufts.length, (mm, i) => mm.compose(v3.set(tufts[i].x, 0, tufts[i].z), q4.setFromEuler(e3.set(0, tufts[i].ry, 0)), s3.setScalar(tufts[i].s)), wg) : null;
    tIM?.instanceMatrix.setUsage(T.DynamicDrawUsage);
    // эрвээхэй (2), шувуу (3), хөвөх оч
    const wingTex = (c1, c2) => { const c = canvas(128, 128), x = c.getContext("2d"), g2 = x.createRadialGradient(10, 64, 6, 30, 64, 120); g2.addColorStop(0, c2); g2.addColorStop(1, c1); x.fillStyle = g2;
      x.beginPath(); x.moveTo(4, 64); x.bezierCurveTo(30, -10, 130, 0, 118, 52); x.bezierCurveTo(112, 66, 60, 64, 4, 64); x.bezierCurveTo(50, 70, 110, 80, 96, 116); x.bezierCurveTo(80, 132, 24, 110, 4, 64); x.fill();
      x.fillStyle = "rgba(255,255,255,.75)"; [[82, 36, 9], [70, 96, 7]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }); return ctex(c); };
    const flies = (TH?.critters === false ? [] : [["#ff8fb8", "#ffe36b"], ["#8fc7ff", "#ffffff"]]).map(([c1, c2], i) => {
      const bg = new T.Group(), mat = new T.MeshBasicMaterial({ map: wingTex(c1, c2), transparent: true, side: T.DoubleSide, depthWrite: false, toneMapped: false, alphaTest: 0.05 });
      const wgeo = K.geo("wing", () => new T.PlaneGeometry(0.4, 0.4).rotateX(-Math.PI / 2).translate(0.2, 0, 0));
      const wr = mesh(wgeo, mat), wl = mesh(wgeo, mat); wl.scale.x = -1; bg.add(wr, wl);
      const body = mesh(K.unit(10), K.m("#5b3b4f", { r: 0.6 })); body.scale.set(0.035, 0.035, 0.15); bg.add(body); wg.add(bg);
      return { g: bg, wr, wl, cx: i ? 6.5 : -7.5, cy: i ? 3.6 : 2.8, cz: i ? 3.5 : 4.2, ph: i * 2.1, last: new T.Vector3() }; });
    const birds = Array.from({ length: TH?.critters === false ? 0 : 3 }, (_, i) => { const bg = new T.Group(), m = K.m(TH?.birds || "#6b5b7b", { r: 0.8 });
      const a = mesh(K.geo("bw", () => new T.BoxGeometry(1.1, 0.08, 0.35).translate(0.55, 0, 0)), m), b = mesh(K.geo("bw", () => null), m); b.scale.x = -1; bg.add(a, b); add(bg, -60 + i * 8, 17 + (i % 2) * 2, -58 - i * 3); return { g: bg, a, b, ph: i }; });
    const NS = 20, spG = new T.BufferGeometry(), spP = new Float32Array(NS * 3), spC = new Float32Array(NS * 3), spD = [];
    for (let i = 0; i < NS; i++) spD.push({ x: (R() - 0.5) * 24, y: R() * 7, z: (R() - 0.5) * 10 - 1, v: 0.2 + R() * 0.35, ph: R() * 6, c: lin((TH?.motes || ["#fff3b0", "#ffe08a", "#ffd1e8"])[i % 3]) });
    spG.setAttribute("position", new T.BufferAttribute(spP, 3)); spG.setAttribute("color", new T.BufferAttribute(spC, 3));
    const motes = new T.Points(spG, new T.PointsMaterial({ size: 0.24, map: sparkTex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true, toneMapped: false }));
    motes.frustumCulled = false; wg.add(motes);
    let fr = 0;
    K.live(wg, (dt, t) => {
      fr++;
      for (const c of clouds) { c.g.position.x += c.v * dt; if (c.g.position.x > 95) c.g.position.x = -95; }
      for (const f of flies) { const k = t * 0.5 + f.ph, x = f.cx + Math.sin(k) * 2.2, z = f.cz + Math.sin(k * 1.37) * 1.2, y = f.cy + Math.sin(k * 2.3) * 0.4 + Math.sin(t * 9 + f.ph) * 0.04;
        f.g.position.set(x, y, z); const dx = x - f.last.x, dz = z - f.last.z; if (dx * dx + dz * dz > 1e-7) f.g.rotation.y = Math.atan2(dx, dz); f.last.set(x, y, z);
        const fl = 0.25 + Math.sin(t * 17 + f.ph) * 0.95; f.wr.rotation.z = fl; f.wl.rotation.z = -fl; }
      for (const b of birds) { b.g.position.x += 2 * dt; if (b.g.position.x > 70) b.g.position.x = -70; const fl = Math.sin(t * 5 + b.ph) * 0.45; b.a.rotation.z = fl; b.b.rotation.z = -fl; }
      if (tIM && fr % 2 === 0) { tufts.forEach((tf, i) => { const sw = Math.sin(t * 1.6 + tf.x * 0.25 + tf.ph * 0.3) * 0.13; m4.compose(v3.set(tf.x, 0, tf.z), q4.setFromEuler(e3.set(sw * 0.4, tf.ry, sw)), s3.setScalar(tf.s)); tIM.setMatrixAt(i, m4); }); tIM.instanceMatrix.needsUpdate = true; }
      spD.forEach((d, i) => { d.y += d.v * dt; if (d.y > 7) d.y = 0; const tw = Math.max(0, Math.sin(t * 2.2 + d.ph)) * Math.min(1, d.y, 7 - d.y);
        spP[i * 3] = d.x + Math.sin(t * 0.6 + d.ph) * 0.4; spP[i * 3 + 1] = d.y; spP[i * 3 + 2] = d.z; spC[i * 3] = d.c[0] * tw; spC[i * 3 + 1] = d.c[1] * tw; spC[i * 3 + 2] = d.c[2] * tw; });
      spG.attributes.position.needsUpdate = true; spG.attributes.color.needsUpdate = true;
    });
    if (TH) { if (TH.stars) starField(); K.decor(theme, (o.seed || 7) + 3); }
    // дэнж (шатлал) — зузаан шороон тавцан, ногоон оройтой
    const tz = o.terrace?.z ?? -2.6, path = o.path || [0, 1, 2, 3, 4, 5].map((i) => [-6.0 + i * 2.4, o.terrace ? o.terrace.h : 0, tz]);
    if (o.terrace) {
      const th = o.terrace.h, tr = mesh(toyGeo(14.4, th, 1.9, 0.2), K.m("#d99a5e", { r: 0.9, vc: true })); tr.position.set(0, 0, tz); tr.userData.cs = 1; tr.userData.rs = 1; wg.add(tr);
      const top = mesh(toyGeo(14.6, 0.16, 2.0, 0.08), K.m(TH ? gcol[0] : "#8fd16a", { r: 0.9, vc: true })); top.position.set(0, th - 0.1, tz); top.userData.rs = 1; wg.add(top);
    }
    // замын чулуу — бөөрөнхий хавтгай; сүүлчийнх нь алтлаг
    if (o.stones !== false) path.forEach((p, i) => { const last = i === path.length - 1, st = mesh(K.unit(20), K.m(last ? "#ffd75e" : o.stone || PAL.stone, { r: 0.75, e: last ? "#ffb400" : null, ei: 0.25 }));
      st.scale.set(0.68, 0.12, 0.6); st.position.set(p[0], p[1] + 0.02, p[2]); st.userData.rs = 1; wg.add(st); });
    const L5 = path[path.length - 1]; if (o.flag !== false) K.flag(L5[0] + (o.flagDx ?? 0.5), o.flagY ?? L5[1] + 0.05, L5[2] - 0.3, o.flag || "#ff5a63");
    noRay(wg);
    return path;
  };
  // ертөнцийн чимэглэл: сүүдэр цутгахгүй (гүйцэтгэл) — lab.js бүх мешид асаасны дараа дахин тохируулна
  K.shadowFix = () => wg.traverse((m) => { if (m.isMesh) { m.castShadow = !!m.userData.cs; m.receiveShadow = !!m.userData.rs; } });

  /* ---------- баатар «Баатар» — монгол дээлтэй хүү (процедураар: Lathe, бөмбөрцөг; кино маягийн зөөлөн материал) ---------- */
  // Урагш +x (fig дотор +z), гарал — хөлийн ул (газар), өндөр ≈ 2.0 (малгайн зангиа). Сахиус дүрийн харьцаа: бөөрөнхий өргөн бие, богино зузаан
  // гар хөл, том бээлий шиг алга, том гутал. Тоглоом бүр M.heroS-ээр томруулна. Мэш ≈ 60 (сүүдэр, тоос орно), гурвалжин ≈ 25k.
  // Материал бүр нэг удаа (K.mat) — ижил төрлийнх нэг программыг хуваалцана; бүтэц нь модулийн канвасаас (HDRAW), зөвхөн map-д.
  K.mat = (key, make) => { let m = MATS.get("@" + key); if (!m) { m = make(); MATS.set("@" + key, m); } return m; };
  const seamFix = (geo) => { geo.computeVertexNormals(); const p = geo.attributes.position, n = geo.attributes.normal, M = new Map();
    for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`; let a = M.get(k); if (!a) M.set(k, (a = [])); a.push(i); }
    for (const a of M.values()) if (a.length > 1) { let x = 0, y = 0, z = 0; for (const i of a) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); } const l = Math.hypot(x, y, z) || 1; for (const i of a) n.setXYZ(i, x / l, y / l, z / l); }
    return geo; };
  K.hero = () => {
    const g = new T.Group(), body = new T.Group(), rig = new T.Group(), fig = new T.Group(); g.add(body); body.add(rig); rig.add(fig); rig.rotation.y = Math.PI / 2;
    const tex = (name, w, h) => { const t = ctex(heroCanvas(name, w, h, HDRAW[name])); t.wrapS = T.RepeatWrapping; return t; };
    const rim = (m, hex, k) => { m.userData.rim = { c: X.col(hex), k }; m.onBeforeCompile = rimHook; return m; };
    const fab = (key, map, sheen, r = 0.8) => K.mat(key, () => new T.MeshPhysicalMaterial({ map: map(), roughness: r, sheen: X.col(sheen) }));
    const mSkinF = K.mat("hSkinF", () => rim(new T.MeshStandardMaterial({ map: tex("skin", 256, 128), roughness: 0.6 }), "#ffb08a", 0.3));
    const mSkin = K.mat("hSkin", () => rim(new T.MeshStandardMaterial({ color: X.col("#f5bf9b"), roughness: 0.6 }), "#ffb08a", 0.3));
    const mTorso = fab("hTorso", () => tex("torso", 512, 256), "#86a8ff"), mSkirt = fab("hSkirt", () => tex("skirt", 512, 256), "#86a8ff"), mSleeve = fab("hSleeve", () => tex("sleeve", 256, 128), "#86a8ff");
    const mSash = fab("hSash", () => tex("sash", 64, 64), "#ffe2a6", 0.6), mCrown = fab("hCrown", () => tex("crown", 256, 128), "#fff0b8", 0.62);
    const mBrim = fab("hBrim", () => tex("brim", 128, 64), "#8f9ad8", 0.82), mTassel = fab("hTassel", () => tex("tassel", 64, 64), "#ffb2bc", 0.6);
    const mRed = K.mat("hRed", () => new T.MeshPhysicalMaterial({ color: X.col(PAL.knot), roughness: 0.55, sheen: X.col("#ffb2bc") }));
    const mHair = K.mat("hHair", () => new T.MeshPhysicalMaterial({ color: X.col(PAL.hair), roughness: 0.42, sheen: X.col("#7488c0") }));
    // нүд: өөрийн гэрэлтэй (emissiveMap = map) — газрын ногоон гэрэл цагааныг нь будахгүй
    const mEye = K.mat("hEye", () => { const t = tex("eye", 256, 128); return new T.MeshPhysicalMaterial({ map: t, emissiveMap: t, emissive: X.col("#ffffff"), emissiveIntensity: 0.38, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }); });
    const mBoot = K.mat("hBoot", () => new T.MeshPhysicalMaterial({ map: tex("boot", 128, 128), vertexColors: true, roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.28 }));
    const mGold = K.m(PAL.trim, { r: 0.34, e: "#8a4f00", ei: 0.22 }), mDark = K.m("#2a1a1e", { r: 0.6 }), mMouth = K.m("#7a2633", { r: 0.5 }), mTongue = K.m("#ff8590", { r: 0.5 });
    const mTeeth = K.m("#fffaf4", { r: 0.35 }), mPants = K.m(PAL.pants, { r: 0.85 }), mHl = K.m("#ffffff", { basic: true });
    // буух, гулсахад хөлийн доорх тоос (өөрийн материал — тунгалаг байдлыг нь хөдөлгөнө)
    const mDust = new T.MeshStandardMaterial({ color: X.col("#f3e9d6"), roughness: 1, transparent: true, opacity: 0, depthWrite: false }); mDust.userData.own = true;
    // хэлбэр: LG — Lathe (оёдол нь ард, урд нь u = 0.5), oz — зууван (z шахалт), vf — v-г шилжүүлэх (ханцуйн дээд хэсэгт туузгүй)
    const LG = (key, P, seg, oz = 1, dy = 0, vf = null) => K.geo("bh" + key, () => { const geo = new T.LatheGeometry(P.map(([r, y]) => new T.Vector2(r, y + dy)), seg, Math.PI, TAU);
      if (vf) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, vf(uv.getY(i))); } if (oz !== 1) geo.scale(1, 1, oz); return geo; });
    const add = (par, geo, mat, p, s, r) => { const m = mesh(geo, mat); if (p) m.position.set(p[0], p[1], p[2]); if (s != null) (typeof s === "number" ? m.scale.setScalar(s) : m.scale.set(s[0], s[1], s[2])); if (r) m.rotation.set(r[0], r[1], r[2]); par.add(m); return m; };
    const grp = (par, p) => { const o = new T.Group(); if (p) o.position.set(p[0], p[1], p[2]); par.add(o); return o; };
    const Z1 = new T.Vector3(0, 0, 1), face = (o, n) => o.quaternion.setFromUnitVectors(Z1, n);
    // onHead(чиглэл, гүн) → [толгойн гадаргуун цэг (гүнээр дотогш), нормал]
    const onHead = (x, y, z, inset = 0) => { const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l; const r = headR(x, y, z), n = new T.Vector3(x / HEADR[0], y / HEADR[1], z / HEADR[2]).normalize();
      return [new T.Vector3(x * r * HEADR[0], y * r * HEADR[1], z * r * HEADR[2]).addScaledVector(n, -inset), n]; };
    // ---- хөл: өмд, гутал (хошуу нь дээшээ эргэсэн, бараан ултай монгол гутал) ----
    const shaftG = K.geo("bhShaft", () => { const geo = new T.LatheGeometry(HPF.shaft.map(([r, y]) => new T.Vector2(r, y)), 16, Math.PI, TAU); geo.setAttribute("color", new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3)); return geo; });
    const footG = K.geo("bhFoot", () => { const geo = new T.SphereGeometry(1, 20, 12), p = geo.attributes.position, uv = geo.attributes.uv, cols = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < -0.55) y = -0.55 + (y + 0.55) * 0.12;
        const tz = Math.max(0, z - 0.2); y += tz * tz * 2.5; x *= 1 - tz * 0.55; z += tz * tz * 0.5;
        p.setXYZ(i, x * 0.1, y * 0.074, z * 0.175); uv.setXY(i, 0.02, 0.5); const s = y < -0.4 ? 0.3 : 1; cols[i * 3] = s; cols[i * 3 + 1] = s * 0.9; cols[i * 3 + 2] = s * 0.86; }
      geo.setAttribute("color", new T.BufferAttribute(cols, 3)); return seamFix(geo); });
    const legs = [1, -1].map((sd) => { const hip = grp(fig, [sd * 0.115, 0.4, 0]);
      add(hip, K.geo("bhPant", () => new T.CylinderGeometry(0.074, 0.072, 0.17, 12, 1, true).translate(0, -0.06, 0)), mPants);
      const kn = grp(hip, [0, -0.13, 0]); add(kn, shaftG, mBoot); add(kn, footG, mBoot, [0, -0.226, 0.045], null, [0, sd * 0.1, 0]);
      hip.userData = { sd, kn }; return hip; });
    // ---- дээл: хормой (бэлхүүсээс савлана), цээж, зах, бүс, товч ----
    const skirt = grp(fig, [0, 0.66, 0]); add(skirt, LG("Skirt", HPF.skirt, 40, HOZ, -0.66), mSkirt);
    const torso = grp(fig, [0, 0.62, 0]); add(torso, LG("Torso", HPF.torso, 40, HOZ, -0.62), mTorso);
    add(torso, LG("Collar", HPF.collar, 32, HOZ, -0.62), mGold); add(torso, LG("Sash", HPF.sash, 40, HOZ, -0.62), mSash);
    const onTorso = (u, y, out = 0.006) => { const r = rOf(HPF.torso, y) + out, ph = Math.PI + u * TAU; return [Math.sin(ph) * r, y - 0.62, Math.cos(ph) * r * HOZ]; };
    const btn = K.unit(12); [[0.5, 1.1, 0.014], [0.43, 1.035, 0.0], [0.33, 0.905, 0.0], [0.293, 0.77, 0.0]].forEach(([u, y, o]) => add(torso, btn, mGold, onTorso(u, y, 0.008 + o), 0.022));
    // бүсний үзүүр (зүүн хажуу): зангилаа, хоёр унжлага — алхах, үсрэхэд савлана
    const flaps = [];
    { const ph = Math.PI + 0.66 * TAU, r = rOf(HPF.sash, 0.645) + 0.012, kt = grp(torso, [Math.sin(ph) * r, 0.025, Math.cos(ph) * r * HOZ]); kt.rotation.y = ph;
      add(kt, K.unit(14), mSash, [0, 0.005, 0], [0.042, 0.036, 0.028]);
      [[-0.018, 1.25, 0.08], [0.02, 1.0, -0.1]].forEach(([dx, s, rz]) => { const f = grp(kt, [dx, -0.012, 0.005]); add(f, LG("Rib", HPF.ribbon, 10, 0.3), mSash, null, [s * 1.4, s, 1.2]); f.rotation.z = rz; f.userData = { r0: 0.06, ph: dx * 90, k: 1 }; flaps.push(f); }); }
    // ---- гар: богино зузаан ханцуй (үзүүртээ өргөн нугалаас, тууз), бээлий шиг том алга, эрхий хуруу ----
    const upG = LG("UpArm", HPF.upArm, 20, 1, 0, (v) => 0.36 + v * 0.64), foG = LG("FoArm", HPF.foArm, 20);
    const arms = [1, -1].map((sd) => { const sh = grp(torso, [sd * 0.272, 0.305, 0]); add(sh, upG, mSleeve);
      const el = grp(sh, [0, -0.16, 0]); add(el, foG, mSleeve);
      const hand = grp(el, [0, -0.25, 0.006]); add(hand, K.unit(16), mSkin, null, [0.086, 0.094, 0.078]); add(hand, K.unit(10), mSkin, [-sd * 0.062, 0.02, 0.036], [0.032, 0.05, 0.034], [0.3, 0, sd * 0.5]);
      sh.userData = { sd, el }; return sh; });
    // ---- толгой: хэлбэр, үс, чих, хамар, нүд (цагаан, солонгон бүрхүүл, зовхи, гялбаа), хөмсөг, ам ----
    const hp = grp(torso, [0, 0.5, 0]), hd = grp(hp, [0, 0.27, 0.012]);
    const headG = K.geo("bhHead", () => { const geo = new T.SphereGeometry(1, 44, 30).rotateY(-Math.PI / 2), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = headR(x, y, z); p.setXYZ(i, x * r * HEADR[0], y * r * HEADR[1], z * r * HEADR[2]); } return seamFix(geo); });
    add(hd, headG, mSkinF);
    // үс: оройгоос үсний зах хүртэлх тор (зах нь яг муруйгаар — шүдлэггүй), захдаа дотогш эргэсэн зузаантай; урд нь гурван үзүүртэй үс
    const hairG = K.geo("bhHair", () => { const NU = 64, NV = 15, NJ = NV + 2, pos = [], idx = [];
      const line = (az) => { const a = Math.abs(az); return a < 0.95 ? 0.5 - 0.2 * Math.abs(Math.cos(az * 4.6)) ** 2.5 : a < 1.3 ? lerp(0.5, -0.1, sstep(0.95, 1.3, a)) : a < 1.75 ? lerp(-0.1, 0.18, sstep(1.3, 1.45, a)) : lerp(0.18, -0.52, sstep(1.72, 2.25, a)); };
      const P = (az, el, k) => { const c = Math.cos(el), x = c * Math.sin(az), y = Math.sin(el), z = c * Math.cos(az), r = headR(x, y, z) * k; pos.push(x * r * HEADR[0], y * r * HEADR[1], z * r * HEADR[2]); };
      for (let i = 0; i < NU; i++) { const az = -Math.PI + (i / NU) * TAU, e0 = Math.asin(clamp(line(az), -0.95, 0.95));
        for (let j = 0; j <= NV; j++) { const q = j / NV; P(az, lerp(Math.PI / 2, e0, q), 1.045 + 0.012 * Math.sin(q * Math.PI)); } P(az, e0 - 0.035, 0.985); }
      for (let i = 0; i < NU; i++) { const i2 = (i + 1) % NU; for (let j = 0; j < NJ - 1; j++) { const a = i * NJ + j, b = i2 * NJ + j, c = i2 * NJ + j + 1, d = i * NJ + j + 1; idx.push(a, d, b, b, d, c); } }
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); return seamFix(geo); });
    add(hd, hairG, mHair);
    [1, -1].forEach((sd) => { const [p] = onHead(sd, -0.06, -0.04, 0.012); add(hd, K.unit(14), mSkin, [p.x, p.y, p.z], [0.03, 0.062, 0.046], [0, sd * 0.2, 0]); });
    { const [p, n] = onHead(0, -0.22, 1, 0.02), ns = add(hd, K.unit(14), mSkin, [p.x, p.y, p.z], [0.04, 0.033, 0.036]); face(ns, n); }
    const eyeG = K.geo("bhEye", () => new T.SphereGeometry(1, 24, 16).rotateY(-Math.PI / 2));
    const lidUG = K.geo("bhLidU", () => new T.SphereGeometry(1.03, 24, 8, 0, TAU, 0, Math.PI / 2)), lidLG = K.geo("bhLidL", () => new T.SphereGeometry(1.02, 24, 6, 0, TAU, Math.PI / 2, Math.PI / 2));
    const lashG = K.geo("bhLash", () => new T.TorusGeometry(1.03, 0.075, 6, 24, Math.PI));
    // нүд: дээрээс (тоглоомын камер) харахад дотор үзүүр нь доошоо — ууртай харагдахгүйн тулд гадна үзүүрийг бага зэрэг доошлуулна
    const eyes = [1, -1].map((sd) => { const [p, n] = onHead(sd * 0.41, -0.08, 0.92, 0.03), so = grp(hd); so.position.copy(p); face(so, n); so.rotateZ(-sd * 0.1);
      const sc = grp(so); sc.scale.set(0.084, 0.098, 0.052);
      const ball = grp(sc); add(ball, eyeG, mEye);
      const lu = grp(sc); add(lu, lidUG, mSkin); add(lu, lashG, mDark, null, null, [Math.PI / 2, 0, 0]);
      const ll = grp(sc); add(ll, lidLG, mSkin);
      const h1 = add(sc, K.unit(10), mHl, [0.3, 0.36, 0.86], 0.2), h2 = add(sc, K.unit(8), mHl, [-0.3, -0.3, 0.88], 0.1);
      return { so, sc, ball, lu, ll, hl: [h1, h2], by: -Math.atan2(n.x, n.z), bp: Math.asin(n.y) }; });
    // хөмсөг: зузаан, нумарсан — сэтгэл хөдлөлөөр дээш/доош, налуу. Чиглэл: нүүрний нормал + хэвтээ x (хажуу тийш хазайхгүй — ууртай харагдахгүй)
    const browG = K.geo("bhBrow", () => new T.TorusGeometry(0.072, 0.016, 6, 16, 1.1));
    const brows = [1, -1].map((sd) => { const [p, n] = onHead(sd * 0.37, 0.31, 0.88, -0.004), b = grp(hd); b.position.copy(p);
      const bx = new T.Vector3(n.z, 0, -n.x).normalize(), by = new T.Vector3().crossVectors(n, bx); b.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(bx, by, n));
      const pv = grp(b); add(pv, browG, mHair, [0, -0.07, 0], null, [0, 0, Math.PI / 2 - 0.55]); b.userData = { sd, pv, p0: p.clone() }; return b; });
    // ам: «D» хэлбэрийн инээмсэглэл (доод хагас) + шүд, хэл; гайхахад дээд хагас нэмэгдэж «О», алдахад эргэж «∩»
    const mo = grp(hd); { const [p, n] = onHead(0, -0.52, 0.85, 0.016); mo.position.copy(p); face(mo, n); }
    const mouthG = K.geo("bhMouth", () => new T.SphereGeometry(1, 20, 8, 0, TAU, Math.PI / 2, Math.PI / 2));
    const mi = grp(mo); add(mi, mouthG, mMouth, null, [0.09, 0.064, 0.028]);
    const mU = add(mi, mouthG, mMouth, null, [0.09, 0.001, 0.028], [0, 0, Math.PI]); mU.visible = false;
    const tongue = add(mi, K.unit(12), mTongue, [0, -0.042, 0.008], [0.048, 0.02, 0.016]), teeth = add(mi, K.unit(10), mTeeth, [0, -0.01, 0.013], [0.066, 0.011, 0.014]);
    // ---- малгай: шар торгон орой (16 оёдол), дээш эргэсэн өргөн хар хормой, улаан залаа, том зангиа, ард нь хоёр тууз ----
    const hat = grp(hd, [0, 0.142, -0.012]); hat.rotation.x = -0.13;
    add(hat, LG("Crown", HPF.crown, 40, 0.95), mCrown); add(hat, LG("Brim", HPF.brim, 40, 0.95), mBrim); add(hat, LG("Tassel", HPF.tassel, 32, 0.95), mTassel);
    add(hat, K.geo("bhKnot", () => new T.TorusKnotGeometry(0.03, 0.014, 40, 5, 2, 3)), mRed, [0, 0.452, 0], null, [Math.PI / 2, 0, 0]);
    [1, -1].forEach((sd) => { const f = grp(hat, [sd * 0.05, 0.02, -0.33]); add(f, LG("Rib", HPF.ribbon, 10, 0.3), mRed, null, [2.0, 1.3, 1.6]); f.rotation.z = sd * 0.14; f.userData = { r0: 0.22, ph: sd, k: 0.5 }; flaps.push(f); });
    const blob = K.blob(0.62, 0.3); g.add(blob);
    // тоос: 6 жижиг бөмбөлөг (нэг удаа үүсгэнэ; буух, эргэж гулсахад тэлж бүдгэрнэ)
    const puffs = []; for (let i = 0; i < 6; i++) { const m = add(g, K.unit(10), mDust, null, 0.01); m.visible = false; m.raycast = () => {}; puffs.push(m); }
    g.traverse((m) => { if (m.isMesh && m !== blob && m.material !== mHl && m.material !== mDust) m.castShadow = true; });
    const FACE = -0.85, st = { nod: 0, yaw: FACE, yawT: FACE, look: null, hy: 0, hp: 0, ex: 0, ep: 0, blink: 0, nb: 1.2, hopY: 0, sq: 1, spin: 0, walk: 0, walking: false, wk: 0,
      happy: 0, cheer: 0, wave: 0, tilt: 0, shake: 0, oops: 0, wow: 0, busy: 0, vy: 0, py: 0, flare: 0,
      air: 0, cr: 0, skid: 0, proud: 0, gT: 2.5, gy: 0, gp: 0, wT: 5, hi: -1, dust: -1, ds: 1,
      lift: 0.1 }; // lift — замын чулууны зузаан: гутал чулуун дотор живэхгүй (чулуугүй газар тоглоом 0 болгоно)
    const tv = new T.Vector3(), wrap = (a) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
    K.live(g, (dt, t) => {
      dt = Math.min(dt, 0.05);
      st.nb -= dt; if (st.nb <= 0) { st.blink = 0.16; st.nb = 1.8 + Math.random() * 3.2; }
      let cl = 0; if (st.blink > 0) { st.blink -= dt; cl = 1 - Math.abs((st.blink / 0.16) * 2 - 1); }
      // эргэлт: хурдан; гүйж байхдаа эсрэг тийш эргэвэл бага зэрэг гулсаж (арагшаа налан, гар дэлгэн), тоос босгоно
      const dyaw = wrap(st.yawT - st.yaw);
      if (st.wk > 0.35 && Math.abs(dyaw) > 2.0 && st.skid <= 0) { st.skid = 1; st.dust = 0; st.ds = 0.75; }
      st.skid = Math.max(0, st.skid - dt * 3.2);
      st.yaw += dyaw * (1 - Math.exp(-dt * 11)); g.rotation.y = st.yaw;
      st.wk += ((st.walking ? 1 : 0) - st.wk) * (1 - Math.exp(-dt * 10)); if (st.walking) st.walk += dt * 14;
      const wk = st.wk, s1 = Math.sin(st.walk), c1 = Math.cos(st.walk), as1 = Math.abs(s1), br = Math.sin(t * 2.3), air = st.air, cr = st.cr, sk = st.skid;
      // сул зогсох: жингээ шилжүүлэх, хааяа эргэн харах, хааяа тоглогч руу гар даллах
      const idl = (1 - wk) * (st.busy || st.oops > 0.01 || st.cheer > 0.01 || st.wow > 0.01 || st.hopY > 0.001 ? 0 : 1), ws = Math.sin(t * 0.9) * idl;
      if (!st.look) { st.gT -= dt; if (st.gT <= 0) { if (st.gy || st.gp) { st.gy = st.gp = 0; st.gT = 2.2 + Math.random() * 3; } else { st.gy = (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.4); st.gp = (Math.random() - 0.3) * 0.25; st.gT = 0.7 + Math.random() * 0.9; } } }
      st.wT -= dt * idl; if (st.wT <= 0 && st.hi < 0) { st.hi = 0; st.wT = 9 + Math.random() * 7; }
      if (st.hi >= 0) { st.hi += dt; if (st.hi > 1.5 || idl < 0.5) st.hi = -1; }
      const hiE = st.hi >= 0 ? clamp(Math.min(st.hi / 0.22, (1.5 - st.hi) / 0.3), 0, 1) : 0;
      // их бие: гүйхэд урагш налж, алхам бүрт пүршин үсрэлт; үсрэлтийн өмнө суулт (cr), агаарт сунах, буухад шахагдах
      body.position.y = st.lift + st.hopY + wk * as1 * 0.085 - cr * 0.03; blob.position.y = 0.02 + st.lift * 1.05;
      const sqr = st.sq * (1 - wk * 0.05 * (1 - as1)), sxz = 1 / Math.sqrt(sqr); body.scale.set(sxz, sqr, sxz); body.rotation.y = st.spin;
      fig.position.x = ws * 0.02; fig.rotation.z = -ws * 0.03;
      fig.rotation.x = wk * 0.2 - sk * 0.34 + st.oops * 0.05 - st.proud * 0.07 - st.wow * 0.06 + cr * 0.12;
      torso.rotation.set(br * 0.012 - st.oops * 0.06 - st.proud * 0.1, s1 * 0.17 * wk, st.tilt * 0.35 + ws * 0.025);
      torso.scale.set(1 + br * 0.008, 1 + br * 0.012 - st.oops * 0.04, 1 + br * 0.008);
      // толгой: эргэн тойрон харах (st.look эсвэл сул үеийн харц), сэгсрэх, толгой дохих; нүд нь үлдсэн өнцгийг гүйцээнэ
      let ty = st.gy + Math.sin(t * 0.7) * 0.06, tp = st.gp + Math.sin(t * 0.9) * 0.04, ex = 0, ep = 0;
      if (st.look) { hd.getWorldPosition(tv); const dx = st.look.x - tv.x, dz = st.look.z - tv.z, dy = st.look.y - tv.y;
        const w = wrap(Math.atan2(-dz, dx) - (st.yaw + st.spin)), wp = Math.atan2(dy, Math.hypot(dx, dz));
        ty = clamp(w, -0.9, 0.9); tp = clamp(wp, -0.45, 0.5); ex = clamp(w - ty, -0.35, 0.35); ep = clamp(wp - tp, -0.25, 0.25); }
      ty *= 1 - hiE; tp = lerp(tp, 0.06, hiE); ex *= 1 - hiE; ep *= 1 - hiE;
      if (st.shake > 0 && st.shake < 1) ty += Math.sin(st.shake * TAU * 2.5) * 0.34 * (1 - st.shake);
      const kk = 1 - Math.exp(-dt * 7), ke = 1 - Math.exp(-dt * 14); st.hy += (ty - st.hy) * kk; st.hp += (tp - st.hp) * kk; st.ex += (ex - st.ex) * ke; st.ep += (ep - st.ep) * ke;
      hp.rotation.set(-st.hp * 0.8 + st.nod + br * 0.015 + st.oops * 0.14 - st.proud * 0.16 - air * 0.12, st.hy - s1 * 0.08 * wk, st.tilt + Math.sin(t * 1.1) * 0.03 - st.oops * 0.16 + hiE * 0.12);
      // нүд: анивчих, баярлахад «^^» (доод зовхи дээшилнэ), гайхахад томорно
      const hap = Math.max(st.happy, st.proud, hiE * 0.5);
      // баярлахад «◠◠»: доод зовхи дээшилж солонгон бүрхүүлийн дээд хагас үлдэнэ (нүд нь амьд хэвээр, гялбаатай)
      const lidU = lerp(lerp(lerp(-1.05, -0.62, hap), -1.3, st.wow), 1.5, cl), lidL = lerp(1.0, 0.12, hap), es = 1 + st.wow * 0.16;
      for (const e of eyes) { e.lu.rotation.x = lidU; e.ll.rotation.x = lidL; e.sc.scale.set(0.082 * es, 0.095 * es, 0.048); e.ball.rotation.set(e.bp - st.ep, e.by + st.ex, 0);
        e.hl[0].visible = lidU < 0.55; e.hl[1].visible = lidU < 0.55 && hap < 0.5; }
      for (const b of brows) { const u = b.userData; b.position.copy(u.p0); b.position.y += st.wow * 0.03 + hap * 0.01 + st.oops * 0.01; u.pv.rotation.z = -u.sd * (0.1 + 0.35 * st.oops + 0.06 * st.wow - 0.16 * st.proud); }
      // ам: «D» инээмсэглэл → баярлахад өргөн (хэл харагдана), гайхахад «О» (дээд хагас нэмэгдэнэ), алдахад эргэж «∩»
      const mw = lerp(lerp(lerp(1, 1.24, hap), 0.6, st.wow), 0.72, st.oops), mh = lerp(lerp(lerp(0.8, 1.25, hap), 1.15, st.wow), -0.55, st.oops);
      mi.scale.set(mw, Math.abs(mh) < 0.06 ? (mh < 0 ? -0.06 : 0.06) : mh, 1);
      mU.visible = st.wow > 0.03; mU.scale.y = 0.064 * Math.max(0.02, st.wow * 0.9); teeth.visible = mh > 0.25 && st.wow < 0.35; tongue.visible = mh > 0.25;
      // гар: гүйхэд тохойгоо нугалан хүчтэй савлана; үсрэхэд хоёр гараа дээш шидэнэ; баярлах — «V», бүжиг — даллана, гайхах — дэлгэнэ,
      // гулсах — дэлгэнэ, алдах — баруун гар толгой руу; сул үед хааяа тоглогч руу баруун гараараа даллана
      const ch = Math.max(st.cheer, st.wave * 0.8);
      for (const a of arms) { const sd = a.userData.sd;
        let rx = -s1 * sd * 1.0 * wk - 0.04 + cr * 0.55 - air * 0.12, rz = sd * (0.2 + st.wow * 0.95 + ch * 2.3 + air * 2.25 * (1 - ch) + sk * 0.85 + Math.sin(t * 9 + sd) * 0.35 * st.wave), erx = -0.28 - wk * 1.15 + ch * 0.15 + air * 0.15 - cr * 0.2;
        if (sd < 0) { rx = lerp(rx, -0.3, hiE); rz = lerp(rz, sd * (2.55 + Math.sin(t * 12) * 0.32), hiE); erx = lerp(erx, -0.45, hiE);
          rx = lerp(rx, -2.75, st.oops); rz = lerp(rz, 0.22, st.oops); erx = lerp(erx, -1.55, st.oops); }
        else rz = lerp(rz, sd * 0.08, st.oops);
        a.rotation.set(rx, 0, rz); a.userData.el.rotation.x = erx; }
      for (const l of legs) { const sd = l.userData.sd;
        l.rotation.x = s1 * sd * 0.8 * wk - air * 0.75 - cr * 0.3 + sk * (sd > 0 ? -0.55 : 0.25);
        l.userData.kn.rotation.x = Math.max(0, -sd * c1) * 1.2 * wk + air * 1.35 + cr * 0.55 + Math.max(0, sd * ws) * 0.14; }
      // хормой: дээш доош хөдлөхөд дэлгэрнэ, алхахад савлана; бүсний үзүүр, малгайн тууз хоцорч дагана
      const wy = g.position.y + st.hopY, vy = (wy - st.py) / Math.max(dt, 1e-3); st.py = wy; st.vy += (clamp(vy, -8, 8) - st.vy) * (1 - Math.exp(-dt * 10));
      st.flare += (clamp(Math.abs(st.vy) * 0.045, 0, 0.16) + wk * 0.04 + air * 0.05 - st.flare) * (1 - Math.exp(-dt * 8));
      skirt.scale.set(1 + st.flare, 1 - st.flare * 0.45, 1 + st.flare); skirt.rotation.set(wk * 0.06 - sk * 0.08 + clamp(st.vy * 0.02, -0.05, 0.05), 0, s1 * 0.045 * wk - ws * 0.02);
      for (const f of flaps) f.rotation.x = f.userData.r0 + (wk * 0.6 + sk * 0.3 + clamp(-st.vy * 0.07, -0.4, 0.55) + Math.sin(t * 2.6 + f.userData.ph) * 0.07 + Math.sin(st.walk * 2) * 0.14 * wk) * f.userData.k;
      const hk = Math.min(0.6, st.hopY * 0.5); blob.scale.set(0.62 * (1 - hk * 0.5), 0.62 * (1 - hk * 0.5), 1); blob.material.opacity = 0.3 * (1 - hk);
      // тоос: 0.42 сек тэлж бүдгэрнэ
      if (st.dust >= 0) { st.dust += dt; const k = st.dust / 0.42;
        if (k >= 1) { st.dust = -1; for (let i = 0; i < puffs.length; i++) puffs[i].visible = false; }
        else { mDust.opacity = 0.62 * (1 - k) * (1 - k); for (let i = 0; i < puffs.length; i++) { const p = puffs[i], a = (i / puffs.length) * TAU + 0.4, r = (0.2 + k * 0.42) * st.ds;
          p.visible = true; p.position.set(Math.cos(a) * r, st.lift + 0.05 + k * 0.12, Math.sin(a) * r * 0.85); p.scale.setScalar((0.065 + k * 0.1) * st.ds); } } }
    });
    const H = { g, st, head: hp };
    // hop(h) — суулт (0.08) → хурдан өндийх, хоёр гараа дээш шидэж өвдгөө нугална (0.24) → оройд түр зогсох (0.1) → унах (0.2) → буухад
    // шахагдаж тоос босгоно (0.06) → зөөлөн тогтох (0.3). Нийт ≈ 0.98 сек (өмнөхөөс богино — дуудагчид хүлээдэг).
    H.hop = async (h = 0.55) => {
      if (st.busy & 1) return; st.busy |= 1;
      await K.pt(0.08, (k) => { const e = K.ease(k); st.sq = lerp(1, 0.78, e); st.cr = e; });
      await K.pt(0.24, (k) => { st.hopY = h * (1 - (1 - k) ** 3); st.sq = k < 0.35 ? lerp(0.78, 1.16, k / 0.35) : lerp(1.16, 1.02, (k - 0.35) / 0.65); st.cr = Math.max(0, 1 - k * 4); st.air = Math.min(1, k * 2.6); });
      await K.pt(0.1, (k) => { st.hopY = h * (1 + Math.sin(k * Math.PI) * 0.03); st.sq = lerp(1.02, 1, k); });
      await K.pt(0.2, (k) => { st.hopY = h * (1 - k * k); st.sq = lerp(1, 1.07, k); st.air = 1 - k * 0.55; });
      st.hopY = 0; st.dust = 0; st.ds = clamp(0.5 + h * 0.6, 0.5, 1);
      await K.pt(0.06, (k) => { st.sq = lerp(1.07, 0.78, k); st.air = 0.45 * (1 - k); st.cr = k * 0.6; });
      await K.pt(0.3, (k) => { st.sq = lerp(0.78, 1, K.elastic(k)); st.cr = 0.6 * (1 - k); });
      st.hopY = 0; st.sq = 1; st.air = 0; st.cr = 0; st.busy &= ~1;
    };
    // happy — эргэлдэж үсрээд (360°), хоёр гараа «V» өргөн бахархсан байдлаар инээмсэглэнэ
    H.happy = () => {
      K.pt(1.75, (k) => { st.happy = Math.min(1, k * 6, (1 - k) * 5); st.proud = st.cheer = k < 0.5 ? 0 : Math.min(1, (k - 0.5) * 7, (1 - k) * 5); });
      if (!(st.busy & 3)) K.pt(0.08, () => {}).then(() => K.pt(0.54, (k) => { st.spin = K.ease(k) * TAU; })).then(() => { st.spin = 0; });
      H.hop(0.62).then(() => H.hop(0.2));
    };
    H.dance = async () => {
      if (st.busy & 2) return; st.busy |= 2; const lk = st.look; st.look = null; st.happy = 1; st.wave = 1;
      const sp = K.pt(0.9, (k) => { st.spin = K.ease(k) * TAU; });
      await H.hop(0.7); await sp; st.spin = 0;
      K.pt(0.6, (k) => { st.tilt = Math.sin(k * TAU * 2) * 0.3; });
      await H.hop(0.4); st.tilt = 0; await K.pt(0.25, (k) => { st.wave = 1 - k; st.happy = 1 - k; }); st.wave = 0; st.happy = 0; if (!st.look) st.look = lk; st.busy &= ~2;
    };
    H.oops = () => K.pt(1.15, (k) => { st.shake = Math.min(1, k * 1.25); st.oops = Math.min(1, k / 0.16, (1 - k) / 0.25); }).then(() => { st.shake = 0; st.oops = 0; });
    H.nod = () => K.pt(0.7, (k) => { st.nod = Math.sin(k * TAU * 2) * 0.2 * (1 - k); }).then(() => { st.nod = 0; });
    H.wow = () => K.pt(0.9, (k) => { st.wow = Math.min(1, Math.sin(k * Math.PI) * 1.5); });
    H.look = (p) => { st.look = p ? (p.isVector3 ? p.clone() : new T.Vector3(p[0], p[1], p[2])) : null; };
    H.set = (p) => { g.position.set(p[0], p[1], p[2]); st.yaw = st.yawT = FACE; st.py = p[1]; };
    H.goTo = (p, done) => {
      const a = g.position.clone(), b = new T.Vector3(p[0], p[1], p[2]), dx = b.x - a.x, dz = b.z - a.z, dist = Math.hypot(dx, dz);
      if (dist < 0.05 && Math.abs(b.y - a.y) < 0.05) { done?.(); return; }
      st.yawT = Math.atan2(-dz, dx); st.walking = true;
      K.tween(0.35 + dist * 0.28, (k) => { const e = K.ease(k); g.position.lerpVectors(a, b, e); g.position.y += Math.sin(Math.PI * e) * (0.25 + Math.max(0, b.y - a.y)); },
        () => { st.walking = false; st.yawT = FACE; if (dist > 1.2 || Math.abs(b.y - a.y) > 0.2) { st.dust = 0; st.ds = 0.6; } done?.(); });
    };
    // drive(dx, dz) — аялалд: чиглэл (дэлхийн x, z) өгвөл алхах хөдөлгөөн, 0 бол зогсоно (байрлалыг дуудагч өөрөө тавина)
    H.drive = (dx, dz) => { if (dx || dz) { st.walking = true; st.yawT = Math.atan2(-dz, dx); } else st.walking = false; };
    X.tag(g, "Баатар", () => { H.happy(); sfx("blip"); });
    return H;
  };
  K.pony = K.hero;

  /* ---------- бөөм: конфетти, оч (нэг удаа үүсгэж дахин ашиглана) ---------- */
  const fx = K.fx = {}, toV = (p) => (p.isVector3 ? p : new T.Vector3(p[0], p[1], p[2])), cc = new T.Color();
  let CF = null, SP = null;
  fx.confetti = (pos, n = 60, cols = PAL.confetti) => {
    if (!CF) { const im = new T.InstancedMesh(new T.PlaneGeometry(0.13, 0.2), new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }), 320); im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.frustumCulled = false; im.raycast = () => {}; im.renderOrder = 5;
      m4.makeScale(0, 0, 0); for (let i = 0; i < 320; i++) { im.setMatrixAt(i, m4); im.setColorAt(i, cc.setRGB(1, 1, 1)); } X.g.add(im); CF = { im, P: Array.from({ length: 320 }, () => ({ a: false })), on: false }; }
    const o = toV(pos); let k = 0;
    CF.P.forEach((p, i) => { if (p.a || k >= n) return; k++; const a = Math.random() * TAU, sp = 2 + Math.random() * 4.5;
      Object.assign(p, { a: true, x: o.x, y: o.y, z: o.z, vx: Math.cos(a) * sp, vy: 3 + Math.random() * 5, vz: Math.sin(a) * sp * 0.5 + 1.2, rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6, w: 4 + Math.random() * 8, life: 0, max: 1.7 + Math.random() * 1.2, s: 0.7 + Math.random() * 0.6, ph: Math.random() * 6 });
      CF.im.setColorAt(i, cc.copy(X.col(cols[k % cols.length]))); });
    if (CF.im.instanceColor) CF.im.instanceColor.needsUpdate = true; CF.on = true;
  };
  fx.sparkle = (pos, n = 12, hex = "#fff3b0", spread = 0.5) => {
    if (!SP) { const N = 240, gg = new T.BufferGeometry(); gg.setAttribute("position", new T.BufferAttribute(new Float32Array(N * 3), 3)); gg.setAttribute("color", new T.BufferAttribute(new Float32Array(N * 3), 3));
      const pts = new T.Points(gg, new T.PointsMaterial({ size: 0.42, map: sparkTex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexColors: true, toneMapped: false })); pts.frustumCulled = false; pts.renderOrder = 6; pts.raycast = () => {}; X.g.add(pts);
      SP = { g: gg, P: Array.from({ length: N }, () => ({ a: false })), on: false, i: 0 }; }
    const o = toV(pos), col = X.col(hex);
    for (let k = 0; k < n; k++) { const p = SP.P[SP.i = (SP.i + 1) % SP.P.length];
      Object.assign(p, { a: true, x: o.x + (Math.random() - 0.5) * spread * 2, y: o.y + (Math.random() - 0.5) * spread * 2, z: o.z + (Math.random() - 0.5) * spread, vx: (Math.random() - 0.5) * 1.4, vy: 0.4 + Math.random() * 1.2, vz: (Math.random() - 0.5) * 0.6, life: 0, max: 0.6 + Math.random() * 0.6, r: col.r, g: col.g, b: col.b }); }
    SP.on = true;
  };
  const pv = new T.Vector3(), qq = new T.Quaternion(), ee = new T.Euler(), sv = new T.Vector3();
  X.anim((dt) => {
    if (CF?.on) { let any = false; CF.P.forEach((p, i) => { if (!p.a) return; p.life += dt; if (p.life > p.max) { p.a = false; m4.makeScale(0, 0, 0); CF.im.setMatrixAt(i, m4); return; } any = true;
        p.vy = Math.max(p.vy - 9 * dt, -2.4); p.vx *= 0.985; p.vz *= 0.985; p.x += (p.vx + Math.sin(p.life * 7 + p.ph) * 0.7) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rx += p.w * dt; p.rz += p.w * 0.7 * dt;
        const s = p.s * Math.min(1, (p.max - p.life) * 3); m4.compose(pv.set(p.x, p.y, p.z), qq.setFromEuler(ee.set(p.rx, p.ry, p.rz)), sv.set(s, s, s)); CF.im.setMatrixAt(i, m4); });
      CF.im.instanceMatrix.needsUpdate = true; CF.on = any; }
    if (SP?.on) { let any = false; const P = SP.g.attributes.position.array, C = SP.g.attributes.color.array;
      SP.P.forEach((p, i) => { if (!p.a || (p.life += dt) > p.max) { p.a = false; C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = 0; return; } any = true;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const k = p.life / p.max, a = k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8;
        P[i * 3] = p.x; P[i * 3 + 1] = p.y; P[i * 3 + 2] = p.z; C[i * 3] = p.r * a; C[i * 3 + 1] = p.g * a; C[i * 3 + 2] = p.b * a; });
      SP.g.attributes.position.needsUpdate = true; SP.g.attributes.color.needsUpdate = true; SP.on = any; }
  });

  /* ---------- баяр: алтан од, конфетти ---------- */
  const starShape = (r1, r2) => { const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? r2 : r1; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } s.closePath(); return s; };
  K.cg = new T.Group(); X.g.add(K.cg);
  K.clearCelebrate = () => [...K.cg.children].forEach(K.trash);
  K.celebrate = (n, at, withFx = true) => {
    K.clearCelebrate(); at = at || [K.fr.tgt[0], K.fr.tgt[1] + K.fr.halfH * 0.55, K.fr.tgt[2] + 1];
    for (let i = 0; i < 3; i++) {
      const geo = new T.ExtrudeGeometry(starShape(0.66, 0.3), { depth: 0.2, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 3 }); geo.center();
      const m = i < n ? K.own("#ffcf3a", { m: 0.25, r: 0.3, e: "#ffae00" }) : K.own("#d8dde6", { r: 0.6 }); if (i < n) m.emissiveIntensity = 0.35;
      const s = mesh(geo, m); s.position.set(at[0] + (i - 1) * 1.8, at[1] + (i === 1 ? 0.4 : 0), at[2]); K.cg.add(s);
      if (withFx) { s.scale.setScalar(0.001); K.later(0.25 + i * 0.32, () => { K.grow(s, i === 1 ? 1.2 : 1, 0.55); if (i < n) { sfx("star"); fx.sparkle(s.position, 16, "#fff3b0", 0.6); } }); } else if (i === 1) s.scale.setScalar(1.2);
      K.live(s, (dt, t) => { s.rotation.y = Math.sin(t * 2 + i) * 0.5; });
    }
    if (withFx) { fx.confetti([at[0], at[1] + 1, at[2]], 140); K.later(0.5, () => fx.confetti([at[0] - 4, at[1], at[2]], 60)); K.later(0.8, () => fx.confetti([at[0] + 4, at[1], at[2]], 60)); }
  };
  K.ding = () => sfx("ding"); K.bum = () => sfx("boop"); K.fanfare = () => sfx("fanfare"); K.coin = () => sfx("coin"); K.pop = () => sfx("pop"); K.sfx = sfx;
  K.onNoVoice = null;
  K.say = (text, rate, asked) => { const ok = speak(X, text, rate); if (!ok && asked) K.onNoVoice?.(text); return ok; };
  // Хүний бичлэг (CLIPK): K.clip(түлхүүр, нөөц текст, амны текст?) → Promise<тоглосон эсэх>; K.listen — хүүхдийн дууг бичих
  K.clip = (key, fb, mouth) => sayClip(X, key, fb, mouth); K.hasClip = hasClip; K.clipKey = clipKey; K.clipsReady = CLIPP;
  K.listen = listen; K.playBuf = playBuf; K.micOK = micOK;
  try { MOUTH = X.hud ? mouthPanel(X) : null; } catch (err) { console.error(err); MOUTH = null; } // үсэг, үг дуудахад амны хөдөлгөөн

  /* ---------- камер: хүрээг HUD-ийн зайтай дэлгэцэнд багтаана (босоо дэлгэцэнд өөр хүрээ) ---------- */
  K.fr = { tgt: [0, 1.9, 0.5], halfW: 7.5, halfH: 3.9, el: 0.3 }; K.frP = null; K.onFlip = null;
  K.frame = (tgt, halfW, halfH, o = {}) => { K.fr = { tgt, halfW, halfH, el: o.el ?? 0.3 }; K.frP = o.p ? { tgt: o.p[0], halfW: o.p[1], halfH: o.p[2], el: o.p[3] ?? o.pel ?? K.fr.el } : null; fitKey = ""; K.fitAsp = 0; };
  const isP = () => { const z = X.size ? X.size() : { w: 16, h: 9 }; return z.w / z.h < 0.9; };
  K.P = isP();
  K.view = () => {
    const z = X.size(), w = z.w, h = z.h, asp = w / h, P = asp < 0.9, F = (P && K.frP) || K.fr, tf = Math.tan((X.fov || 40) * Math.PI / 360);
    const small = w <= 560, mt = small ? 84 : h < 520 ? 64 : 96, mb = small ? 134 : h < 520 ? 70 : 100, free = Math.max(0.4, (h - mt - mb) / h);
    const hh = F.halfH * (h < 520 && !P ? 0.88 : 1), d = clamp(Math.max(F.halfW / (tf * asp * 0.96), hh / (tf * free)), 6, 60), up = ((mt - mb) / 2) * ((2 * d * tf) / h), el = F.el;
    const tg = [F.tgt[0], F.tgt[1] + Math.cos(el) * up, F.tgt[2] - Math.sin(el) * up];
    return { pos: [tg[0], tg[1] + Math.sin(el) * d, tg[2] + Math.cos(el) * d], target: tg };
  };
  let fitT = 1, fitKey = "";
  X.anim((dt) => {
    if ((fitT += dt) < 0.2) return; fitT = 0; if (!X.size) return;
    const z = X.size(), key = `${z.w}x${z.h}|${K.fr.halfW}|${K.fr.halfH}|${K.frP ? 1 : 0}`; if (key === fitKey && K.fitAsp) return; fitKey = key; K.fitAsp = z.w / z.h || 1; // K.fitAsp = 0 — хуучин API: дахин тааруулах
    const v = K.view(); X.view(v.pos, v.target);
    const P = isP(); if (P !== K.P) { K.P = P; try { K.onFlip?.(); } catch (e) { console.error(e); } }
  });
  K.hookCam = () => {};
  // rowPos(n, w, gap, {y, z, cols, h}) — хариултын байрлал: хэвтээ дэлгэцэнд нэг мөр, босоо дэлгэцэнд мөр мөрөөр (дээрээс доош уншина)
  K.rowPos = (n, w, gap = 0.6, o = {}) => {
    const y0 = o.y ?? 0, z0 = o.z ?? 0;
    if (!K.P || n <= (o.cols ?? 2)) { const tot = n * w + (n - 1) * gap; return Array.from({ length: n }, (_, k) => [-tot / 2 + w / 2 + k * (w + gap), y0, z0]); }
    const cols = o.cols ?? 2, rows = Math.ceil(n / cols), first = n - cols * (rows - 1), rh = o.h ?? w + 0.35, out = [];
    let k = 0; for (let r = 0; r < rows; r++) { const cnt = r === 0 ? first : cols, tot = cnt * w + (cnt - 1) * gap * 0.6;
      for (let j = 0; j < cnt; j++, k++) out.push([-tot / 2 + w / 2 + j * (w + gap * 0.6), y0 + (rows - 1 - r) * rh, z0 - (rows - 1 - r) * 0.5]); }
    return out;
  };
  return K;
}

/* ======================= тоглоомын урсгал (үе × 5 даалгавар) ======================= */
// Хүүхдийн горим (inst.kid): 3D талбай бүтэн дэлгэцээр; HUD — 🏠 үеийн зам, явц (5 од), 🔊, 💡, 🔄, дуугүй товч; насанд хүрэгчийн самбар нуугдмал.
const HUD_HTML = `<div class="abk">
  <div class="abk-top">
    <button type="button" class="abk-b" data-k="map" aria-label="Үеийн зам" title="Үеийн зам">🏠</button>
    <div class="abk-prog"><span class="abk-lv" aria-hidden="true">1</span><span class="abk-dots" role="img"></span></div>
    <div class="abk-sp"></div>
    <button type="button" class="abk-b" data-k="say" aria-label="Дахин сонсох" title="Дахин сонсох">🔊</button>
  </div>
  <button type="button" class="abk-b abk-mic" data-k="mic" aria-label="Одоо чи хэлээрэй" title="Одоо чи хэлээрэй" hidden>🎤<i class="abk-lvl" aria-hidden="true"></i></button>
  <button type="button" class="abk-b go wide abk-said" data-k="said" aria-label="Хэллээ" hidden>✔️<span>Хэллээ</span></button>
  <div class="abk-tools">
    <button type="button" class="abk-b" data-k="hint" aria-label="Тусламж" title="Тусламж">💡</button>
    <button type="button" class="abk-b" data-k="again" aria-label="Дахин эхлэх" title="Дахин эхлэх">🔄</button>
    <button type="button" class="abk-b go glow" data-k="next" aria-label="Дараагийн үе" title="Дараагийн үе" hidden>➡️</button>
  </div>
  <div class="abk-hint" hidden><b></b><span>Үсэг, үгийг хүүхдэдээ дуудаж өгөөрэй</span></div>
  <button type="button" class="abk-b sm abk-mute" data-k="mute" aria-pressed="false">🔔</button>
  <div class="abk-ov" hidden role="dialog" aria-modal="true" aria-label="Тоглоомын цэс"></div>
</div>`;
let FLIPS = [];
function game(X, K, M) {
  injectCSS();
  const T = X.T, S = { lv: 1, i: 0, tasks: [], errs: 0, total: 0, done: false, busy: false, hint: 0, stars: 0, miss: 0, got: 0, run: 0 };
  // M.heroS — тоглоом бүрийн баатрын томруулга (карт, үсэг, HUD-ийг халхлахгүй хамгийн том хэмжээ; анхдагч 1)
  const path = M.path, pony = K.hero(); X.g.add(pony.g); pony.g.scale.setScalar(M.heroS || 1); pony.set(path[0]);
  const best = () => prog.get(M.key);
  const unlocked = (n) => DEV || n === 1 || (best()[n - 1] || 0) > 0;
  // Өмнө нь (зам гарахаас өмнө) сүүлийн үеэ давсан тоглоом: нээгдмэгц замд «дууссан» гэж тэмдэглэнэ
  if ((best()[M.levels] || 0) > 0) setTimeout(() => X.done?.(), 400);
  const maxUnl = () => { let n = 1; while (n < M.levels && (best()[n] || 0) > 0) n++; return n; };
  const lvName = (n) => (M.lvName ? M.lvName(n) : n + "-р үе");
  const optName = (n) => { const b = best()[n] || 0; return lvName(n) + (b ? " " + STARS(b) : unlocked(n) ? "" : " 🔒"); };
  const refreshOpts = () => { const sel = document.querySelector('.lab-side select[data-p="lv"]'); if (sel) [...sel.options].forEach((op, k) => { op.textContent = optName(k + 1); }); };
  // HUD (хүүхдэд): бичвэрийг зөвхөн textContent / escH-ээр
  const hud = X.hud(HUD_HTML), q = (s) => hud.querySelector(s), $dots = q(".abk-dots"), $ov = q(".abk-ov");
  let lastPick = null, hov = null, ovOpen = false, cueTxt = "";
  const hudUpd = () => {
    q(".abk-lv").textContent = String(S.lv);
    const n = S.tasks.length || 5; if ($dots.children.length !== n) $dots.innerHTML = '<span class="abk-dot"></span>'.repeat(n);
    [...$dots.children].forEach((d, k) => { const on = S.done || k < S.got; d.className = "abk-dot" + (on ? " on" : !S.done && k === S.i ? " cur" : ""); d.textContent = on ? "⭐" : ""; });
    $dots.setAttribute("aria-label", `${S.lv}-р үе: ${S.done ? n : S.got} / ${n} од`);
    q('[data-k="next"]').hidden = !S.done; q('[data-k="hint"]').hidden = S.done;
    const mb = q('[data-k="mute"]'), mu = prog.mute; mb.textContent = mu ? "🔕" : "🔔"; mb.setAttribute("aria-pressed", String(mu)); mb.title = mu ? "Дууг асаах" : "Дуугүй болгох"; mb.setAttribute("aria-label", mb.title);
    $mic.hidden = !S.rep; $said.hidden = !(S.rep && (micNo || repTries >= (srOK() ? 3 : 2) || (!micOK() && !srOK())));
  };
  // 🎤 Хүүхэд өөрөө хэлнэ (M.repeat): зөв хариулсны дараа «Одоо чи хэлээрэй/уншаарай!» — микрофоноор бичиж, дуу сонсогдвол
  // буцааж тоглуулаад дараагийн даалгавар руу. Бичлэг хөтчөөс гарахгүй, дуусмагц микрофон хаагдана. Микрофонгүй/татгалзсан эсвэл
  // 2 удаа сонсогдоогүй бол «Хэллээ ✔» товч гарна (тоглоом гацахгүй).
  const $mic = q('[data-k="mic"]'), $said = q('[data-k="said"]'); let micBusy = false, micRun = 0, micNo = false, repTries = 0;
  const micSet = (st) => { $mic.classList.toggle("ask", st === "ask"); $mic.classList.toggle("rec", st === "rec"); $mic.classList.toggle("busy", st === "busy"); };
  const micLvl = (v) => { const el = $mic.querySelector(".abk-lvl"); el.style.setProperty("--l", String(1 + v * 0.35)); el.style.setProperty("--o", v > 0.05 ? "1" : "0"); };
  const micReset = () => { micRun++; micBusy = false; MIC?.stop(); micSet(""); micLvl(0); };
  const repWhat = () => { try { return String(M.repeat?.what?.() || ""); } catch { return ""; } };
  async function repStart() {
    if (S.done || !M.repeat) return advance();
    S.rep = true; repTries = 0; micReset(); hudUpd(); const gen = K.gen, w = repWhat();
    X.note("🎤 " + (M.repeat.text || "Одоо чи хэлээрэй!") + (w ? " «" + w + "»" : "") + (micOK() && !micNo ? " — улаан товчийг дараад хэлнэ" : ""));
    pony.look(null); await K.clip(M.repeat.key || "p-say", M.repeat.text || "Одоо чи хэлээрэй!");
    if (K.gen === gen && S.rep && !micBusy) micSet("ask");
  }
  function repEnd() { if (!S.rep) return; S.rep = false; micReset(); hudUpd(); advance(); }
  // Зорилт (танилтад): M.repeat.target() — эсвэл хэлэх текст
  const repTargets = () => { try { const t = M.repeat?.target?.(); if (Array.isArray(t) && t.length) return t; } catch {} return [repWhat()]; };
  // Яриа танилттай (Chrome, Edge): уншсаныг шалгаж, зөв бол л үргэлжлүүлнэ
  async function srFlow(my, gen) {
    let alts = null;
    try { alts = await recognize({ onSpeech: () => micLvl(0.7) }); } catch (err) {
      if (my !== micRun) return;
      if (err.message === "mic") { micReset(); micNo = true; hudUpd(); X.note("🎤 Микрофоны зөвшөөрөл алга (хаягийн мөрний 🔒-оос зөвшөөрнө). Чангаар уншаад «Хэллээ ✔» дараарай"); return; }
      micBusy = false; hudUpd(); return micFlow(); // танилт ажиллахгүй — дууны түвшнээр шалгах горим
    }
    if (my !== micRun) return; micSet("busy"); micLvl(0);
    if (!alts || !alts.length) {
      repTries++; hudUpd(); await K.clip("p-quiet", "Сонсогдсонгүй. Дахиад чанга хэлээрэй!");
      if (my === micRun) { micBusy = false; micSet("ask"); X.note("🎤 Сонсогдсонгүй — товчийг дараад дахиад чанга уншаарай"); } return;
    }
    if (heardOK(alts, repTargets())) {
      K.ding(); pony.happy(); X.note("✅ Зөв уншлаа! " + one(PRAISE)); K.fx.sparkle([K.fr.tgt[0], K.fr.tgt[1] + 1, K.fr.tgt[2] + 1], 30);
      await K.clip("p-good", "Сайн байна!"); if (my === micRun && K.gen === gen) repEnd(); return;
    }
    repTries++; hudUpd(); K.bum(); pony.oops();
    X.note("🔁 Би «" + String(alts[0]).trim().slice(0, 60) + "» гэж сонслоо. Дахиад нэг уншаарай: «" + repWhat() + "»");
    await K.clip("p-again", "Дахиад нэг уншаарай!"); if (my === micRun) { micBusy = false; micSet("ask"); }
  }
  async function micFlow() {
    if (!S.rep || micBusy) return; micBusy = true; const my = ++micRun, gen = K.gen; micSet("rec"); X.note("🎤 Сонсож байна… " + (repWhat() ? "«" + repWhat() + "» гэж уншаарай!" : "хэлээрэй!"));
    if (srOK()) return srFlow(my, gen);
    let r = null;
    try { r = await listen({ onLevel: micLvl }); } catch {
      if (my === micRun) { micReset(); micNo = true; hudUpd(); X.note("🎤 Микрофоны зөвшөөрөл алга (хаягийн мөрний 🔒-оос зөвшөөрнө). Чангаар хэлээд «Хэллээ ✔» дараарай"); }
      return;
    }
    if (my !== micRun) return; micSet("busy"); micLvl(0);
    if (!r) {
      repTries++; hudUpd(); await K.clip("p-quiet", "Сонсогдсонгүй. Дахиад чанга хэлээрэй!");
      if (my === micRun) { micBusy = false; micSet("ask"); X.note("🎤 Сонсогдсонгүй — товчийг дараад дахиад чанга хэлээрэй"); } return;
    }
    await K.clip("p-back", "Чи ингэж хэллээ:"); if (my !== micRun) return;
    pony.wow(); await playBuf(r.buf); if (my !== micRun) return;
    K.ding(); pony.happy(); X.note("🎉 " + one(PRAISE)); await K.clip("p-good", "Сайн байна!");
    if (my === micRun && K.gen === gen) repEnd();
  }
  // эцэг эхэд: монгол дуу хоолой алга бол юуг чанга дуудахыг харуулна
  const setCue = (text) => { cueTxt = String(text || ""); const el = q(".abk-hint"), show = !!cueTxt && !canSpeak(cueTxt); el.hidden = !show; if (show) el.querySelector("b").textContent = "🗣 «" + cueTxt + "»"; };
  SRVP.then(() => { if (cueTxt) setCue(cueTxt); }); // серверийн хоолой байгаа нь хожим тодорхой болбол сануулгыг нууна
  K.onNoVoice = (text) => { setCue(text || cueTxt); q(".abk-hint").animate?.([{ transform: "scale(1)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }], { duration: 420 }); };
  // давхарга цонх: үеийн зам, баяр, цомог
  function ovShow(html, sel) { $ov.innerHTML = html; $ov.hidden = false; ovOpen = true; if (hov) { K.hover(hov, false); hov = null; } $ov.querySelector(sel || "button")?.focus({ preventScroll: true }); }
  function ovHide() { if (!ovOpen) return; const had = $ov.contains(document.activeElement); $ov.hidden = true; $ov.innerHTML = ""; ovOpen = false; if (had) q('[data-k="map"]')?.focus({ preventScroll: true }); }
  $ov.addEventListener("keydown", (e) => { if (e.key === "Escape" && !S.done) { e.stopPropagation(); ovHide(); } });
  function mapOv() {
    const cur = S.done ? Math.min(M.levels, maxUnl()) : S.lv;
    const stones = Array.from({ length: M.levels }, (_, k) => { const n = k + 1, b = best()[n] || 0, open = unlocked(n), isCur = n === cur;
      return `<button type="button" class="abk-stone${b ? " done" : ""}${isCur ? " cur" : ""}${open ? "" : " lock"}" data-k="lv" data-lv="${n}" aria-label="${escH(lvName(n))}${b ? ", " + b + " од" : ""}${open ? "" : ", түгжээтэй"}">${open ? n : "🔒"}${isCur ? '<span class="abk-me" aria-hidden="true">🧒</span>' : ""}<span class="abk-ss" aria-hidden="true">${open && b ? [0, 1, 2].map((i) => (i < b ? "⭐" : "<i>⭐</i>")).join("") : ""}</span></button>`; }).join("");
    ovShow(`<div class="abk-card"><h2 class="abk-ttl"><i aria-hidden="true">🧒</i>${escH(M.title)}</h2><p class="abk-sub">Баатартай хамт чулуун замаар аялъя! Од цуглуулж, шинэ найзуудтай танилц.</p>
      <div class="abk-path">${stones}</div>
      <div class="abk-row">${!S.done ? '<button type="button" class="abk-b" data-k="close" aria-label="Үргэлжлүүлэх" title="Үргэлжлүүлэх">↩️</button>' : ""}<button type="button" class="abk-b pri wide" data-k="lv" data-lv="${cur}" aria-label="${cur}-р үеийг тоглох">▶️<span>Тоглох</span></button><button type="button" class="abk-b" data-k="album" aria-label="Найзуудын цомог" title="Найзуудын цомог">📒</button></div></div>`, ".pri");
  }
  function albumOv() {
    // авсан наалт — хадгалсан хэлбэрээр; аваагүй үе — 🎁 (наалт үе давах үед давхардахгүйгээр сонгогдоно)
    const got = prog.stickers(), mine = Array.from({ length: M.levels }, (_, k) => M.key + ":" + (k + 1)), has = (k) => Array.isArray(got[k]) && got[k].length === 2;
    const list = [...Object.keys(got).filter((k) => has(k) && !mine.includes(k)).map((k) => got[k]), ...mine.map((k) => (has(k) ? got[k] : null))];
    const cnt = Object.keys(got).filter(has).length;
    ovShow(`<div class="abk-card"><button type="button" class="abk-b sm abk-x" data-k="map" aria-label="Буцах" title="Буцах">✖️</button><h2 class="abk-ttl"><i aria-hidden="true">📒</i>Найзуудын цомог</h2>
      <p class="abk-sub">${cnt} найз цугларлаа — үе бүрийг дуусгахад шинэ найз нэмэгдэнэ</p>
      <div class="abk-grid">${list.map((s) => `<div class="abk-sti${s ? "" : " lock"}"><span aria-hidden="true">${escH(emo(s ? s[0] : "🎁"))}</span>${s ? escH(s[1]) : "?"}</div>`).join("")}</div></div>`, ".abk-x");
  }
  let EXP = null, lastStk = null; // аялал (K.explore) идэвхтэй үед · lastStk — сүүлийн баярын наалт
  const placeKey = () => M.key + "|" + (X.lab?.id || "");
  function explore() {
    if (EXP || !K.explore) return;
    ovHide(); const hid = X.g.children.filter((c) => c !== pony.g && c.visible); hid.forEach((c) => { c.visible = false; }); hud.style.display = "none"; const pv = pony.g.visible, pp = pony.g.parent, ps = pony.g.scale.clone(); pony.g.visible = true; if (pp !== X.g) { X.g.add(pony.g); pony.g.scale.setScalar(1); } // шоон арал: баатар арлын бүлэг дотор
    const lvNow = S.lv;
    micReset();
    EXP = K.explore({ hero: pony, lv: lvNow, key: placeKey(), items: M.tripItems?.(lvNow), onItem: (it) => M.tripSay?.(it), onExit(won) {
      EXP = null; hid.forEach((c) => { c.visible = true; }); hud.style.display = ""; pony.g.visible = pv; if (pp && pp !== X.g) { pp.add(pony.g); pony.g.scale.copy(ps); } pony.set(path[path.length - 1]); K.fitAsp = 0;
      if (S.lv !== lvNow || !S.done) return;
      if (won) { if (S.lv < M.levels) { X.setParam("lv", S.lv + 1); start(S.lv + 1); X.step(3); } else if (!(X.next && X.next())) mapOv(); }
      else endOv(lastStk || stickerFor(M.key, S.lv), false);
    } });
  }
  function endOv(stk, isNew) {
    lastStk = stk; const last = S.lv >= M.levels, st = S.stars, pl = K.place ? K.place(placeKey(), S.lv) : null;
    ovShow(`<div class="abk-card"><div class="abk-burst" aria-hidden="true"></div>
      <h2 class="abk-ttl"><i aria-hidden="true">🎉</i>${S.lv}-р үе давлаа!</h2>
      <div class="abk-stars" role="img" aria-label="${st} од">${[0, 1, 2].map((i) => `<span class="abk-star${i < st ? "" : " off"}" style="animation-delay:${(0.3 + i * 0.38).toFixed(2)}s">⭐</span>`).join("")}</div>
      <div class="abk-stk"><span class="abk-stk-e" aria-hidden="true">${escH(emo(stk[0]))}</span><b>${escH(stk[1])}</b><small>${isNew ? "Шинэ найз!" : "Найз чинь баяртай байна"}</small></div>
      ${pl ? `<div class="abk-row"><button type="button" class="abk-b go wide abk-exp" data-k="explore" aria-label="Шинэ газар аялах">🗺️<span>${escH(pl[0] + " " + pl[1])} — аялах!</span></button></div>` : ""}
      <div class="abk-row"><button type="button" class="abk-b" data-k="again" aria-label="Дахин тоглох" title="Дахин тоглох">🔁</button>${last
        ? `<button type="button" class="abk-b go wide" data-k="adv" aria-label="Дараагийн тоглоом">➡️<span>Дараагийн тоглоом</span></button>`
        : `<button type="button" class="abk-b pri wide" data-k="next" aria-label="Дараагийн үе">➡️<span>Дараагийн үе</span></button>`}<button type="button" class="abk-b" data-k="map" aria-label="Үеийн зам" title="Үеийн зам">🏠</button></div></div>`, ".pri, .go");
    for (let i = 0; i < st; i++) K.later(0.35 + i * 0.38, () => sfx("star"));
  }
  function banner(lv) {
    const chips = M.chips?.(lv) || [], el = document.createElement("div"); el.className = "abk-banner"; el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<span class="abk-lv">${lv}</span>` + (chips.length ? `<div class="abk-chips">${chips.map((c, i) => `<span class="abk-chip ${typeOf([...String(c)][0])}" style="animation-delay:${(0.3 + i * 0.1).toFixed(2)}s">${escH(c)}</span>`).join("")}</div>` : "");
    q(".abk").append(el); sfx("whoosh"); setTimeout(() => el.remove(), 2000);
  }
  // 3D цэгээс HUD-ийн явцын цэг рүү нисэх од
  function flyStar(p, el) {
    return new Promise((res) => {
      const pr = X.project?.(p); if (!el || !pr || !hud.isConnected) return res();
      const hr = hud.getBoundingClientRect(), tr = el.getBoundingClientRect(), tx = tr.left + tr.width / 2 - hr.left, ty = tr.top + tr.height / 2 - hr.top, mx = lerp(pr.x, tx, 0.35), my = Math.min(pr.y, ty) - 70;
      const s = document.createElement("span"); s.className = "abk-fly"; s.textContent = "⭐"; q(".abk").append(s);
      const a = s.animate?.([{ transform: `translate(${pr.x - 23}px,${pr.y - 23}px) scale(.3) rotate(-90deg)`, opacity: 0 }, { transform: `translate(${mx - 23}px,${my - 23}px) scale(1.7) rotate(15deg)`, opacity: 1, offset: 0.42 }, { transform: `translate(${tx - 23}px,${ty - 23}px) scale(.6) rotate(0deg)`, opacity: 1 }], { duration: 950, easing: "cubic-bezier(.45,0,.3,1)", fill: "forwards" });
      const done = () => { s.remove(); res(); }; if (a) { a.onfinish = done; a.oncancel = done; } else setTimeout(done, 950);
    });
  }
  const fns = {
    map: () => mapOv(), album: () => albumOv(), close: () => ovHide(),
    lv: (b) => { const n = +b.dataset.lv; if (!unlocked(n)) { sfx("boop"); b.animate?.([{ transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "none" }], { duration: 260 }); return; } X.setParam("lv", n); start(n); },
    mute: () => { setMute(!prog.mute); hudUpd(); },
    adv: () => { ovHide(); if (!X.next()) mapOv(); },
    explore: () => explore(),
    mic: () => micFlow(),
    said: () => repEnd(),
  };
  hud.addEventListener("click", (e) => { const b = e.target.closest("button[data-k]"); if (!b || !hud.contains(b)) return; audio(); const k = b.dataset.k;
    try { if (fns[k]) fns[k](b); else { ovHide(); inst.onAction(k); } } catch (err) { console.error(err); } X.sync(); });

  function build() { K.gen++; S.hint = 0; S.miss = 0; S.busy = false; S.rep = false; micReset(); K.clearTask(); M.build(S.tasks[S.i], S); hudUpd(); setCue(M.cue?.() || ""); pony.look([K.fr.tgt[0], K.fr.tgt[1] + 0.5, K.fr.tgt[2] + 2]); }
  // дэлгэц эргэж дахин баригдахад (X.restarted) үеийн туг дахин гарахгүй — reset → applySnap → load нэг дор явагдана
  const quietUntil = X.restarted ? performance.now() + 1500 : 0;
  function start(lv, quiet) {
    K.gen++; S.run++; S.lv = clamp(lv | 0 || 1, 1, M.levels); S.i = 0; S.errs = 0; S.got = 0; S.done = false; S.busy = false; S.stars = 0;
    if (+X.p.lv !== S.lv) X.setParam("lv", S.lv);
    ovHide(); S.tasks = M.gen(S.lv); K.clearCelebrate(); pony.set(path[0]); X.result(null); build(); if (!quiet && performance.now() > quietUntil) banner(S.lv); X.sync();
  }
  // snapshot шалгах: гаднаас (хамтрагч) ирсэн — 1–10 даалгавар, тоонууд хязгаартай, даалгавар бүр M.check (байхгүй бол chk.plain)
  function validSnap(s) {
    if (!chk.obj(s) || !chk.arr(s.tasks, 1, 10) || !chk.int(s.lv, 1, M.levels)) return null;
    const tasks = [];
    for (const tk of s.tasks) { let c = null; try { c = M.check ? M.check(tk, s.lv) : chk.plain(tk); } catch { c = null; } if (!c) return null; tasks.push(c); }
    const done = s.done === true, num = (n, a, b) => (Number.isFinite(n) ? clamp(Math.floor(n), a, b) : a);
    if (!done && !chk.int(s.i, 0, tasks.length - 1)) return null;
    return { lv: s.lv, i: done ? tasks.length - 1 : s.i, tasks, errs: num(s.errs, 0, 999), total: num(s.total, 0, 9999), done, stars: num(s.stars, 0, 3) };
  }
  function finish() {
    S.done = true; S.busy = false; S.got = S.tasks.length; S.stars = S.errs <= 1 ? 3 : S.errs <= 4 ? 2 : 1;
    prog.set(M.key, S.lv, S.stars); refreshOpts();
    const stk = stickerFor(M.key, S.lv), isNew = prog.addSticker(M.key + ":" + S.lv, stk);
    K.clearTask(); M.finish?.(S); setCue("");
    K.fanfare(); K.celebrate(S.stars, M.starAt); pony.dance(); X.step(2); hudUpd();
    const last = S.lv >= M.levels;
    if (last) X.done?.(); // тоглоомын лабораторийн зам: энэ тоглоом дууссан → дараагийн лаборатори нээгдэнэ
    X.result(`<b>🎉 ${S.lv}-р үе давлаа!</b> <span style="color:#f59e0b;font-size:1.25em">${STARS(S.stars)}</span> · шагнал: ${escH(stk[0])} ${escH(stk[1])}<br>` + (last ? "Бүх үеийг давлаа — чи үнэхээр мундаг!" : "«➡ Дараагийн» товчоор " + (S.lv + 1) + "-р үе рүү."));
    X.note(last ? "🏆 Бүх үеийг давлаа! ➡ дарж дараагийн тоглоом руу" : "🎉 " + one(PRAISE) + " " + (S.lv + 1) + "-р үе нээгдлээ — ➡ дар");
    const run = S.run; K.later(1.6, () => { if (S.run === run && S.done) endOv(stk, isNew); });
    X.sync();
  }
  const advance = () => { S.i++; if (S.i >= S.tasks.length) finish(); else build(); X.sync(); };
  const G = {
    S, pony,
    // ok(шошго, хариу, delay, obj?) — зөв: од HUD руу нисэж, конфетти, Баатар дараагийн чулуу руу
    ok(label, ans, delay = 1.5, at) {
      if (S.busy || S.done) return false; S.busy = true; K.ding(); S.total++; X.step(1);
      X.row([label, ans, "⭐"]);
      const idx = S.i, run = S.run, o = at?.isObject3D ? at : lastPick, p = new T.Vector3();
      if (o?.parent) { o.getWorldPosition(p); p.y += 1.1; } else p.set(K.fr.tgt[0], K.fr.tgt[1] + 1, K.fr.tgt[2] + 1);
      K.fx.confetti(p, 40); K.fx.sparkle(p, 16, "#fff3b0", 0.8);
      flyStar(p, $dots.children[idx]).then(() => { if (S.run !== run) return; S.got = Math.max(S.got, idx + 1); hudUpd(); sfx("star"); });
      pony.goTo(path[Math.min(path.length - 1, S.i + 1)], () => pony.happy());
      K.later(delay, () => { if (S.run === run && S.i === idx) { if (M.repeat) repStart(); else advance(); } });
      return true;
    },
    // bad — зөөлөн: доргилт + намуухан дуу; 2 алдсаны дараа зөв хариу гэрэлтэнэ
    bad(o, msg) { if (S.busy || S.done) return; S.errs++; S.miss++; K.bum(); if (o) K.shake(o); pony.oops(); X.note(msg || one(SOFT)); X.step(0);
      if (S.miss === 2) { try { if (M.autoHint) M.autoHint(); else { S.hint = Math.max(S.hint, 2); M.hint(2); } } catch (err) { console.error(err); } } },
    play: () => !S.busy && !S.done,
    start,
  };
  const keyH = (e) => {
    if (!L.isOpen || e.ctrlKey || e.metaKey || e.altKey || ovOpen || EXP || !hud.isConnected) return; const a = document.activeElement;
    if (a && (/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) || a.isContentEditable || a.closest?.(".lab-side"))) return;
    const n = +e.key; if (!(n >= 1 && n <= 9)) return;
    const list = (M.keys?.() || []).filter((o) => o?.parent && o.visible !== false && o.userData.pick); const o = list[n - 1];
    if (o) { e.preventDefault(); audio(); lastPick = o; try { o.userData.pick(o); } catch (err) { console.error(err); } X.sync(); }
  };
  addEventListener("keydown", keyH);
  L._abc = { get exp() { return EXP; }, explore: () => explore(), solve: () => { if (S.done) return "done"; if (S.rep) { repEnd(); return S.i; } M.solve(); return S.i; }, step: () => { if (S.done) return "done"; if (S.rep) { repEnd(); return S.i; } (M.solveStep || M.solve)(); return S.i; }, proj: (p) => (X.project ? X.project(p) : null), get state() { return { lv: S.lv, i: S.i, errs: S.errs, done: S.done, stars: S.stars, total: S.total, portrait: K.P }; }, M, G, K };
  const first = Math.min(maxUnl(), M.levels);
  const inst = {
    kid: true,
    title: M.title, goal: M.goal, steps: M.steps, theory: M.theory, chart: null,
    cols: ["Даалгавар", "Хариу", "Оноо"],
    view: K.view(),
    params: [{ k: "lv", n: "Үе", opts: Array.from({ length: M.levels }, (_, k) => [k + 1, optName(k + 1)]), v: first }],
    actions: [{ k: "say", n: "Сонсох", icon: "play" }, { k: "hint", n: "Тусламж", icon: "eye" }, { k: "next", n: "Дараагийн", icon: "play", pri: true }, { k: "again", n: "Дахин", icon: "reset" }],
    reset() { X.clearRows(); K.shadowFix(); start(+X.p.lv || first); },
    onParam(k, v) {
      if (k !== "lv") return; v = +v;
      // түгжээтэй үе: хамтрагчийн snapshot (onParam → load нэг дор) энэ үеийг ачаалбал сануулахгүй
      if (!unlocked(v)) { X.setParam("lv", S.lv); clearTimeout(lockT); lockT = setTimeout(() => { if (S.lv !== v && L._abc?.G === G) X.note(`🔒 Эхлээд ${maxUnl()}-р үеийг давж энэ үеийг нээгээрэй`); }, 0); return; }
      start(v);
    },
    onAction(k) {
      if (k === "say") { pony.wow(); if (M.speak?.()) return; const s = M.say?.(); if (s) K.say(s, 0.8, true); else if (cueTxt) K.onNoVoice(cueTxt); }
      else if (k === "hint") { if (S.done) { X.note("Энэ үе дууссан — ➡ дарна уу"); return; } S.hint++; M.hint(S.hint); pony.nod(); }
      else if (k === "next") {
        if (S.done) { if (S.lv < M.levels) { X.setParam("lv", S.lv + 1); start(S.lv + 1); X.step(3); } else if (!(X.next && X.next())) mapOv(); }
        else if (!S.busy) { S.errs++; X.row([M.label?.(S.tasks[S.i]) || "—", "алгассан", "—"]); S.busy = true; pony.goTo(path[Math.min(path.length - 1, S.i + 1)]); K.later(0.6, advance); }
      } else if (k === "again") { if (M.again && !S.done) M.again(); else start(S.lv); }
    },
    pointer(ph, info) {
      if (EXP) { if (ph === "down") { audio(); EXP.tap(info); } return true; } // аялал: газар товшвол Баатар тийш алхана
      if (ph === "down") { audio(); const o = info.obj; if (o?.userData.pick) lastPick = o; }
      if (ph === "move" && !info.down) { const o = info.obj, h = o && o.userData.pick && o !== pony.g && !ovOpen ? o : null; if (h !== hov) { if (hov) K.hover(hov, false); hov = h; if (h) K.hover(h, true); } }
      return M.pointer ? M.pointer(ph, info) : undefined;
    },
    tick() {},
    read: () => [["Үе", `${S.lv} / ${M.levels}`], ["Даалгавар", `${Math.min(S.i + 1, S.tasks.length)} / ${S.tasks.length}`], ["Од", S.done ? STARS_R(S.stars) : STARS_R(best()[S.lv] || 0)], ["Зөв", String(S.total)], ...(M.reads?.() || [])],
    busy: () => S.busy,
    snap: () => ({ lv: S.lv, i: S.i, tasks: S.tasks, errs: S.errs, total: S.total, done: S.done, stars: S.stars, st: S.done ? null : M.snap?.() }),
    load(s) {
      const v = validSnap(s); if (!v) return; // буруу/хэт том snapshot — үл тоож одоогийн төлвөө хадгална
      const old = { ...S }; K.gen++; S.run++;
      Object.assign(S, v, { busy: false }); S.got = S.done ? S.tasks.length : S.i;
      try {
        X.setParam("lv", S.lv); K.clearCelebrate(); pony.set(path[Math.min(path.length - 1, S.i)]); ovHide();
        if (S.done) { K.clearTask(); M.finish?.(S); K.celebrate(S.stars, M.starAt, false); hudUpd(); setCue(""); } else { build(); if (s.st != null) M.load?.(s.st); }
      } catch (err) { // хагас баригдсан тоглоом үлдээхгүй: өмнөх төлөв рүү буцна
        console.error(err); const run = S.run; Object.assign(S, old); S.run = run + 1; K.gen++;
        try { X.setParam("lv", S.lv); pony.set(path[Math.min(path.length - 1, S.i)]); if (S.done) start(S.lv, true); else build(); } catch { start(S.lv, true); }
      }
    },
    dispose() { if (EXP) { const e = EXP; EXP = null; e.kill(); } micReset(); S.run++; K.gen++; removeEventListener("keydown", keyH); clearTimeout(flipT); clearTimeout(lockT); K.onNoVoice = null; K.onFlip = null; stopVoice(); if (L._abc?.G === G) delete L._abc; M.dispose?.(); },
  };
  let lockT = 0;
  // дэлгэц эргэхэд (хэвтээ ↔ босоо) бүх үзэгдлийг шинэ байрлалаар дахин барина (төлөв хэвээр)
  let flipT = 0;
  K.onFlip = () => {
    clearTimeout(flipT);
    const go = () => { if (L._abc?.G !== G) return; if (S.busy || ovOpen) { flipT = setTimeout(go, 700); return; }
      const now = Date.now(); FLIPS = FLIPS.filter((t) => now - t < 8000); FLIPS.push(now); // давтагдах гогцооноос хамгаална
      if (X.restart && FLIPS.length <= 3) X.restart(); else if (!S.done) inst.load(inst.snap()); };
    flipT = setTimeout(go, 300);
  };
  G.inst = inst;
  return G;
}

const P = {};
// босоо дэлгэцэнд замыг нарийсгана (Баатар дэлгэцнээс гарахгүй)
const pathP = (y, z, w = 5.6) => [0, 1, 2, 3, 4, 5].map((i) => [-w / 2 + (i * w) / 5, y, z]);

/* ======================= sound — Үсгийн арал (synthetic phonics: авиа → зураг) ======================= */
const inWord = (ch) => KW[ch].kind === "in"; // Й, Ы, Ь — үгийн дотор
// segsOf(үг, үсэг) — pcard.userData.word-д: үсгийн эхний тохиолдлыг шараар тодруулна (байхгүй бол энгийн үг)
const segsOf = (w, lc) => { const i = w.indexOf(lc); return i < 0 ? w : [[w.slice(0, i), null], [lc, "#dc2626"], [w.slice(i + 1), null]]; };
// clash(зорилт, c) — c зураг зорилттой ижил эможитой, эсвэл хүүхэд түүнийг зорилтот авиагаар эхэлсэн (in-үсэгт: тэр үсэг орсон) үгээр
// нэрлэж болох бол буруу хариулт болгохгүй (🐴 адуу — «А»-д, 🐫 ботго — «Б»-д, 👕 цамц — «Ц»-д …)
const clash = (ch, c) => { const lc = ch.toLowerCase(); return KW[c].e === KW[ch].e || KW[c].a.some((w) => (inWord(ch) ? w.includes(lc) : w.startsWith(lc))); };
function soundOpts(ch) {
  if (KW[ch].kind === "rare") return [ch]; // Щ, Ъ — танилцуулга: нэг карт
  const out = [ch], used = new Set([KW[ch].e]);
  for (const c of shuffle(Object.keys(KW))) { if (out.length >= 3) break; if (c === ch || KW[c].kind === "rare" || used.has(KW[c].e) || clash(ch, c)) continue; out.push(c); used.add(KW[c].e); }
  return shuffle(out);
}
P.sound = (X, sub, K) => {
  const T = X.T, P0 = K.P;
  const path = K.world({ mood: "day", island: true, terrace: { h: 1.3 }, path: P0 ? pathP(1.3, -2.6) : null, flag: "#ff5a63" });
  K.tree(-9.4, -0.9, 1.15, "palm"); K.tree(9.6, -0.5, 1.25, "palm"); K.tree(-8.4, 3.6, 0.95, "palm"); K.tree(8.8, 3.3, 0.85, "palm");
  K.frame([0, 2.3, 0.4], 7.6, 3.8, { p: [[0, 4.1, 0.4], 3.1, 4.9] });
  let t = null, cube = null, cards = [], sign = null;
  const M = {
    key: "sound", levels: 7, path, heroS: P0 ? 1.3 : 1.5,
    title: "Үсгийн арал — авиа таних",
    goal: "Үсгийн <b>нэрийг биш авиаг</b> нь таниулна: том шоон дээрх үсгийн авиагаар эхэлсэн зургийг олж дарна. Эгшиг — <b style=\"color:#ef3f4f\">улаан</b>, гийгүүлэгч — <b style=\"color:#2f78ea\">цэнхэр</b>, тэмдэг — саарал.",
    steps: ["Шоон дээрх үсгийг хараад авиаг нь сонс («Энэ бол м үсэг»)", "Тэр авиагаар эхэлсэн зургийг дар — зөв бол үг нь гарч ирнэ", "🎤 товчийг дараад үгээ өөрөө уншаарай — зөв уншвал үргэлжилнэ", "5 даалгавар биелүүлж Баатрыг туг хүртэл хүргэ", "Дараагийн үеийг нээж бүх 35 үсгийг тань"],
    theory: "<b>Synthetic phonics (Их Британи).</b> Үсгийн нэрийг (эм, эн) биш авиаг (м, н) эхэлж таниулж, авиа ба зургийн холбоог тогтооно — судалгааны нотолгоо өндөр арга. Үсгийг авиа заах дарааллаар 5-аар нь 7 үед хуваасан. Й, Ы, Ь үгийн эхэнд ордоггүй тул гурван картын доор үг бичигдэж, тэр үсэг орсон үгийг олно; ховор үсэг Щ, Ъ-г үгтэй нь танилцуулна (сонголтгүй). Зургийг хүүхэд өөрөөр нэрлэж болох (🐴 — морь, адуу) бол тэр авиатай зургийг буруу хариулт болгохгүй. Үргэлжлэх авиаг (м, н, с, л…) сунгаж «м-м-м» гэж дуудаарай; гийгүүлэгчийг төхөөрөмж үсгийн нэрээр («эм») уншдаг тул дангаар нь дуудуулахгүй — үгийг л уншина.<br><b>Өөрөө уншиж шалгуулах.</b> Зөв хариулсны дараа хүүхэд 🎤 товчийг дарж үгээ өөрөө уншина — зөв уншсан бол л дараагийн даалгавар руу шилжинэ. Chrome, Edge хөтөч дээр хөтчийн яриа танигчаар шалгана (дууг хөтөч өөрөө Google / Microsoft-ын үйлчилгээ рүү илгээж танина; surgalt.mn хадгалахгүй). Бусад хөтөч дээр дуу сонсогдвол бичлэгийг нь буцааж сонсгоод үргэлжилнэ (бичлэг төхөөрөмжөөс гарахгүй). 3 удаа танигдаагүй эсвэл микрофонгүй бол эцэг эх «Хэллээ ✔» дарж үргэлжлүүлнэ.<br><small>Гараас 1, 2, 3 товчоор ч сонгож болно. Монгол дуу хоолой төхөөрөмжид байхгүй бол зүүн доод буланд юуг дуудахыг харуулна.</small>",
    chips: (lv) => [...GROUPS[lv - 1]],
    gen: (lv) => shuffle([...GROUPS[lv - 1]]).map((ch) => ({ ch, opts: soundOpts(ch) })),
    check(tk, lv) { // хамтрагчийн даалгавар: тухайн үеийн үсэг, сонголт нь давхардалгүй, зөрчилгүй
      if (!chk.obj(tk) || !hasKW(tk.ch) || !GROUPS[lv - 1].includes(tk.ch)) return null; const n = KW[tk.ch].kind === "rare" ? 1 : 3;
      if (!chk.arr(tk.opts, n, n, (c) => hasKW(c)) || !tk.opts.includes(tk.ch) || !chk.uniq(tk.opts.map((c) => KW[c].e)) || tk.opts.some((c) => c !== tk.ch && clash(tk.ch, c))) return null;
      return { ch: tk.ch, opts: tk.opts.slice() };
    },
    label: (tk) => tk.ch,
    build(tk, S) {
      t = tk; cards = [];
      const lc = t.ch.toLowerCase(), sw = KW[t.ch].w.startsWith(lc), shown = KW[t.ch].kind !== "", CY = K.P ? 6.3 : 3.35, CZ = -0.9;
      cube = K.block(t.ch + " " + lc, { w: 2.7, h: 2.1, d: 1.5, px: 0.64 });
      X.tag(cube, "Үсэг «" + t.ch + "»", () => { K.bounce(cube, 0.35); if (!M.speak()) K.say(M.say()); });
      // «Энэ бол «м» үсэг» — хүний бичлэг (авиагаар нь) байвал шоо гармагц автоматаар
      const gen = K.gen, lk = clipKey("l", t.ch); K.clipsReady.then(() => { if (K.gen === gen && K.hasClip(lk)) K.later(0.5, () => K.clip(lk, "", t.ch)); });
      cube.position.set(0, CY, CZ); K.tg.add(cube); K.grow(cube, 1, 0.6); K.pop();
      const cb = cube; K.live(cb, (dt, tt) => { if (!cb.userData.bnc) cb.position.y = CY + Math.sin(tt * 1.6) * 0.12; cb.rotation.y = Math.sin(tt * 0.9) * 0.16; });
      if (!K.P) {
        const ring = new T.Mesh(new T.RingGeometry(1.1, 1.5, 40), new T.MeshBasicMaterial({ color: X.col("#ffe27a"), transparent: true, opacity: 0.6, toneMapped: false, depthWrite: false }));
        ring.material.userData.own = true; ring.rotation.x = -Math.PI / 2; ring.position.set(0, 0.04, CZ); K.tg.add(ring); K.live(ring, (dt, tt) => ring.scale.setScalar(1 + Math.sin(tt * 1.6) * 0.06));
        sign = K.sign((c2, W, H) => {
          if (sw) K.rich(c2, [[t.ch, K.tcol(t.ch)], ["…", "#7a3f14"]], W / 2, H * 0.55, H * 0.7, W * 0.9);
          else K.rich(c2, [["…", "#7a3f14"], [t.ch.toLowerCase(), K.tcol(t.ch)], ["…", "#7a3f14"]], W / 2, H * 0.55, H * 0.7, W * 0.9);
        }, { w: 1.8, h: 0.9, post: 2.3 });
        sign.g.position.set(2.85, 0, -1.3); sign.g.rotation.y = -0.25; K.tg.add(sign.g); X.tag(sign.g, sw ? "«" + t.ch + "» авиагаар эхэлсэн үг" : "«" + t.ch.toLowerCase() + "» үсэг орсон үг");
      }
      // Й, Ы, Ь, Ё, Щ, Ъ — бүх картын доор үг бичигдэж, зорилтот үсэг нь тодорно (харж олох боломжтой)
      const pos = K.rowPos(t.opts.length, 2.5, 1.0, { z: 2.0, h: 3.05 });
      t.opts.forEach((ch, k) => {
        const cd = K.pcard(KW[ch].e, { w: 2.5, h: 2.7, c: K.toyCol(k + S.lv) }); cd.position.set(...pos[k]); cd.rotation.x = -0.1; K.tg.add(cd); cards.push(cd);
        if (shown) cd.userData.word(segsOf(KW[ch].w, lc));
        cd.scale.setScalar(0.001); K.later(0.15 + k * 0.12, () => { K.grow(cd); K.pop(); });
        const y0 = pos[k][1], ph = k * 1.3; K.live(cd, (dt, tt) => { if (!cd.userData.bnc && !cd.userData.shk) cd.position.y = y0 + Math.sin(tt * 1.4 + ph) * 0.05; });
        X.tag(cd, shown ? KW[ch].w : "Зураг " + (k + 1), () => M.pick(k));
      });
      G.pony.look(cube.position);
    },
    pick(k) {
      if (!t) return; const ch = t.opts[k], cd = cards[k]; if (!cd) return;
      if (ch !== t.ch) { G.bad(cd); return; }
      if (!G.play()) return;
      const w = KW[ch].w; cd.userData.word(segsOf(w, t.ch.toLowerCase()));
      K.glow(cd, true); K.bounce(cd, 0.6); cards.forEach((o, j) => { if (j !== k) K.tween(0.4, (q) => o.scale.setScalar(Math.max(0.001, 1 - q))); });
      G.ok(t.ch, w, 2.3, cd); K.say(w);
    },
    // 🔊 / шоо дарахад: хүний бичлэг («Энэ бол «м» үсэг») байвал түүгээр
    speak: () => { if (!t || !K.hasClip(clipKey("l", t.ch))) return false; K.clip(clipKey("l", t.ch), "", t.ch); return true; },
    // зөв хариулсны дараа хүүхэд өөрөө хэлнэ (game → repStart)
    repeat: { key: "p-say", text: "Одоо чи хэлээрэй!", what: () => (t ? sndOf(t.ch) + "… " + KW[t.ch].w : ""), target: () => (t ? [KW[t.ch].w] : []) },
    // аялал: тухайн үеийн 5 үсэг газар дээр — Баатар хүрэхэд «Энэ бол «м» үсэг», дараа нь «морь»
    tripItems: (lv) => [...GROUPS[lv - 1]].map((ch) => ({ label: ch + " " + ch.toLowerCase(), ch })),
    tripSay(it) { if (!hasKW(it.ch)) return; X.note("🔤 «" + it.ch + "» — " + KW[it.ch].w + " " + KW[it.ch].e.replace(/^#.*/, ""));
      K.clip(clipKey("l", it.ch), "", it.ch).then((ok) => { if (ok) K.clip(clipKey("w", it.ch), KW[it.ch].w); else K.say(KW[it.ch].w); }); },
    // эгшгийг дангаар нь, гийгүүлэгчийг үгээр нь (TTS гийгүүлэгчийг үсгийн нэрээр уншдаг — sayable хасна)
    say: () => (t ? t.ch.toLowerCase() + "... " + KW[t.ch].w : ""),
    cue: () => (t ? (KW[t.ch].w.startsWith(t.ch.toLowerCase()) ? sndOf(t.ch) + "… " + KW[t.ch].w : "«" + t.ch.toLowerCase() + "» — " + KW[t.ch].w) : ""),
    hint(n) {
      if (!t) return; const k = t.opts.indexOf(t.ch), lc = t.ch.toLowerCase();
      if (n === 1) { K.bounce(cube, 0.4); X.note(KW[t.ch].kind === "rare" ? `💡 Ховор үсэг «${lc}» — «${KW[t.ch].w}» гэдэг үгэнд байна. Картыг дараарай` : !KW[t.ch].w.startsWith(lc) ? `💡 Үгийн дотор «${lc}» үсэг орсон зургийг хай` : `💡 «${t.ch}» авиагаар эхэлдэг зургийг хай: ${sndOf(t.ch)}…`); }
      else { K.glow(cards[k], true); K.bounce(cards[k], 0.4); X.note("💡 Гэрэлтэж буй зургийг дараарай"); }
    },
    solve() { if (t) M.pick(t.opts.indexOf(t.ch)); },
    keys: () => cards,
  };
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= нийтлэг: эгнээний байрлал, эвлүүлэгч ======================= */
const rowX = (ws, gap = 0.3) => { const tot = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1); let x = -tot / 2; return ws.map((w) => { const c = x + w / 2; x += w + gap; return c; }); };
// assembler — хэсгүүдийг (үе/үсэг/үг) зөв дараалалд дарж үүрэнд суулгана. o: {parts, width(s), h, d, color(k), slotY, slotZ, rowZ, onDone, label}
// Босоо дэлгэцэнд шоонууд жижгэрч, сонгох хэсгүүд 2 мөрөнд (дээд мөр нь хөвж) байрлана.
function assembler(X, K, G, o) {
  const n = o.parts.length, sc = K.P ? (n >= 4 ? 0.64 : n === 3 ? 0.78 : 0.9) : 1;
  const ws = o.parts.map((p) => o.width(p) * sc), sx = rowX(ws, (o.gap ?? 0.28) * sc), h = (o.h || 1.4) * sc, d = (o.d || 1.0) * Math.max(0.75, sc);
  const slotY = (o.slotY ?? 0) + (K.P ? 1.9 : 0);
  if (K.P) { const tot = sx[n - 1] + ws[n - 1] / 2 - (sx[0] - ws[0] / 2), bd = new X.T.Mesh(K.toyGeo(tot + 0.6, 0.3, d + 0.5, 0.12), K.m(PAL.wood, { r: 0.8, vc: true })); bd.position.set(0, slotY - 0.3, o.slotZ); bd.castShadow = true; K.tg.add(bd); }
  const slots = o.parts.map((p, k) => { const s = X.rbox(ws[k] + 0.12, 0.1, d + 0.2, 0.05, K.own(o.slotC || "#fff1cf", { r: 0.9 })); s.position.set(sx[k], slotY, o.slotZ); K.tg.add(s); K.glow(s, k === 0); return s; });
  let order = shuffle(o.parts.map((_, k) => k)); if (n > 1) for (let g = 0; g < 6 && order.every((v, k) => v === k || o.parts[v] === o.parts[k]); g++) order = shuffle(order);
  // сонгох хэсгүүдийн байрлал: хэвтээ — нэг мөр; босоо — 3-аас олон бол 2 мөр (дээд мөр хойно, өндөрт)
  const rows = K.P && n > 3 ? [order.slice(0, Math.ceil(n / 2)), order.slice(Math.ceil(n / 2))] : [order];
  const at = new Map(); rows.forEach((row, r) => { const two = rows.length > 1, xs = rowX(row.map((k) => ws[k]), (o.rgap ?? 0.45) * (K.P ? 0.8 : 1)); row.forEach((k, j) => at.set(k, [xs[j], two && r === 0 ? h + 0.15 : 0, o.rowZ + (two ? (r === 0 ? -0.8 : 0.2) : j % 2 ? 0.25 : -0.1)])); });
  const pieces = order.map((k, j) => {
    const b = K.block(o.parts[k], { w: ws[k], h, d, c: o.color(k), px: o.px || 0.6 }); b.position.set(...at.get(k)); b.rotation.y = (Math.random() - 0.5) * 0.22;
    b.userData.txt = o.parts[k]; K.tg.add(b); b.scale.setScalar(0.001); K.later(0.1 + j * 0.08, () => { K.grow(b); K.pop(); });
    if (b.position.y > 0.1) { const y0 = b.position.y, ph = j; K.live(b, (dt, tt) => { if (!b.userData.used && !b.userData.bnc && !b.userData.shk) b.position.y = y0 + Math.sin(tt * 1.5 + ph) * 0.06; }); }
    X.tag(b, o.tagName ? o.tagName(o.parts[k]) : o.parts[k], () => A.pick(b)); return b;
  });
  // зөв дараалал: o.parts, мөн o.alt (ижил хэсгүүдээс бүтсэн өөр зөв дараалал — өгүүлбэрийн үгсийн дараалал олон байж болно)
  const bag = (a) => a.slice().sort().join("\u0001"), seqs = [o.parts, ...(o.alt || []).filter((a) => Array.isArray(a) && a.length === n && bag(a) === bag(o.parts))];
  const fits = (q) => A.seq.every((x, i) => q[i] === x), okNext = (txt) => seqs.some((q) => fits(q) && q[A.seq.length] === txt), want = () => seqs.find(fits)?.[A.seq.length];
  const A = {
    placed: 0, seq: [], pieces, slots, done: false, sx, slotY,
    place(b, inst) {
      const k = A.placed; b.userData.used = true; b.userData.slot = k; A.placed++; A.seq.push(b.userData.txt);
      const to = [sx[k], slotY + 0.1, o.slotZ];
      if (inst) { b.position.set(...to); b.rotation.y = 0; b.scale.setScalar(1); } else { K.fly(b, to, 0.5, 1.4); K.tween(0.5, (q) => (b.rotation.y *= 1 - q)); }
      K.glow(slots[k], false); if (slots[k + 1]) K.glow(slots[k + 1], true);
    },
    pick(b) {
      if (A.done || b.userData.used || !G.play()) return;
      if (!okNext(b.userData.txt)) { G.bad(b); return; }
      A.place(b); tone([[660 + A.placed * 90, 0.1]]); X.step(0);
      if (A.placed >= n) { A.done = true; o.onDone(b); }
    },
    solveStep() { const w = want(), b = pieces.find((p) => !p.userData.used && p.userData.txt === w); if (b) A.pick(b); },
    solveAll() { let g = 0; while (!A.done && g++ < 12) A.solveStep(); },
    // restore(тоо | [текст…]) — snapshot-оос: тоо нь хэсгийн тоогоор хязгаарлагдана, жагсаалт нь зөв дарааллын эхлэл байх ёстой
    restore(cnt) {
      const list = Array.isArray(cnt) ? cnt.slice(0, n) : o.parts.slice(0, clamp(Number.isFinite(+cnt) ? Math.floor(+cnt) : 0, 0, n));
      for (const txt of list) { if (!okNext(txt)) break; const b = pieces.find((p) => !p.userData.used && p.userData.txt === txt); if (!b) break; A.place(b, true); }
      if (A.placed >= n) A.done = true;
    },
    hintNext() { const w = want(), b = pieces.find((p) => !p.userData.used && p.userData.txt === w); if (b) { K.glow(b, true); K.bounce(b, 0.5); } },
    keys: () => pieces.filter((p) => !p.userData.used).sort((a, b) => (b.position.y > 0.3) - (a.position.y > 0.3) || a.position.x - b.position.x), // дээд мөр эхэлж, зүүнээс баруун
    // алгадаж унших: үүрэн дэх хэсгүүд ээлжээр дэвхцэж гэрэлтэнэ
    clap(step = 0.6) { const ord = pieces.filter((p) => p.userData.used).sort((a, b) => a.userData.slot - b.userData.slot);
      ord.forEach((b, k) => K.later(0.35 + k * step, () => { K.bounce(b, 0.55, 0.4); K.glow(b, true); tone([[520 + k * 70, 0.12, "triangle", 0.07]]); K.later(0.45, () => K.glow(b, false)); })); },
  };
  return A;
}

/* ======================= trace — Элсэн самбар (Montessori + олон мэдрэхүйн бичих) ======================= */
P.trace = (X, sub, K) => {
  const T = X.T, P0 = K.P;
  const path = K.world({ mood: "gold", ground: "sand", gers: 1, flag: "#5fd3a5",
    path: P0 ? pathP(0, 3.7, 4.6) : [[-5.0, 0, 2.2], [-5.9, 0, 1.2], [-6.5, 0, 0.0], [-6.7, 0, -1.2], [-6.3, 0, -2.4], [-5.4, 0, -3.4]] });
  (P0 ? [[5.2, -3.2, 1.0], [-5.4, -3.6, 0.9], [4.6, 5.6, 0.7]] : [[7.6, -2.8, 1.2], [-3.9, -4.4, 0.9], [4.6, -4.4, 0.8], [9.2, 2.6, 0.9]]).forEach(([x, z, s]) => K.tree(x, z, s, "cactus"));
  // элсэн тавиур — зурагчийн тавиур шиг ар тийшээ бага зэрэг хазайсан (камер руу харсан); бүлгийн төв = элсний төв
  const TW = 6.2, TH = 3.9, CW = 744, CH = 468, TY = TH / 2 + 0.55, tray = new T.Group(); tray.position.set(P0 ? 0 : 0.2, TY, 0.4); tray.rotation.x = -0.3; X.g.add(tray);
  const woodM = K.m(PAL.wood, { r: 0.7, vc: true });
  [TH / 2, -TH / 2 - 0.3].forEach((y) => { const b = new T.Mesh(K.toyGeo(TW + 0.7, 0.3, 0.42, 0.12), woodM); b.position.set(0, y, 0.02); b.castShadow = true; tray.add(b); });
  [-1, 1].forEach((s) => { const b = new T.Mesh(K.toyGeo(0.32, TH + 0.6, 0.42, 0.12), woodM); b.position.set(s * (TW / 2 + 0.18), -TH / 2 - 0.3, 0.02); b.castShadow = true; tray.add(b); });
  const back = X.box(TW + 0.2, TH + 0.2, 0.12, PAL.wood2); back.position.set(0, -TH / 2 - 0.1, -0.1); tray.add(back);
  [-1, 1].forEach((s) => { const f = X.cyl(0.13, 0.16, 0.9, PAL.wood2); f.position.set(s * (TW / 2 - 0.4), -TH / 2 - 1.05, 0); tray.add(f); }); // хөл
  [-1, 1].forEach((s) => { const l = X.cyl(0.1, 0.12, 3.6, PAL.wood2); l.position.set(tray.position.x + s * 2.4, 0, -1.25); l.rotation.x = 0.3; X.g.add(l); }); // ар тулгуур
  K.frame([0.3, 2.3, 0.6], 8.8, 3.6, { p: [[0, 3.7, 1.2], 3.6, 4.5] });
  const base = K.canvas(CW, CH), bc = base.getContext("2d"), bg = bc.createLinearGradient(0, 0, 0, CH); bg.addColorStop(0, "#f2d59e"); bg.addColorStop(1, "#e7c284"); bc.fillStyle = bg; bc.fillRect(0, 0, CW, CH);
  for (let i = 0; i < 6000; i++) { bc.fillStyle = ["rgba(255,255,255,.28)", "rgba(140,90,30,.16)", "rgba(210,165,95,.32)"][i % 3]; bc.fillRect(Math.random() * CW, Math.random() * CH, 2, 2); }
  const ink = K.canvas(CW, CH), ic = ink.getContext("2d");
  const SS = 0.25, sw = Math.round(CW * SS), sh = Math.round(CH * SS);
  const mk = () => { const c = K.canvas(sw, sh); return [c, c.getContext("2d", { willReadFrequently: true })]; };
  const [, mc] = mk(), [, dc] = mk(), [, tc] = mk(), [, nc] = mk(); // mask, тэлсэн mask, бүдүүн зураас, нарийн зураас
  let ch = "А", fs = 300, gx = CW / 2, gy = CH * 0.55, hintOn = 0, okNow = false, cov = 0, maskN = 1, mask = null, dil = null, dirty = true, demo = 0;
  const sand = K.card(TW, TH, (c) => { c.drawImage(base, 0, 0); }, { ppu: 120, lit: true }); sand.material.transparent = false; sand.position.set(0, 0, 0.06); tray.add(sand);
  const sc = sand.material.map.image.getContext("2d"), stex = sand.material.map, SW = sand.material.map.image.width, SH = sand.material.map.image.height;
  const glyphFont = (c) => { c.font = `800 ${fs}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; };
  const redraw = () => {
    sc.save(); sc.scale(SW / CW, SH / CH); sc.drawImage(base, 0, 0);
    glyphFont(sc); const col = TYPE_COL[typeOf(ch)];
    sc.fillStyle = okNow ? hexA(col[0], 0.85) : hintOn ? hexA(col[0], 0.26) : "rgba(146,94,40,.16)"; sc.fillText(ch, gx, gy);
    if (!okNow) { sc.setLineDash([18, 14]); sc.lineWidth = 6; sc.lineCap = "round"; sc.strokeStyle = hintOn ? col[0] : "rgba(120,72,30,.55)"; sc.strokeText(ch, gx, gy); }
    // үзүүлэн (💡 2 дахь): үсэг дээрээс доош «зурагдаж» гараад буцаж бүдгэрнэ — тойргийг дуусгахгүй, хүүхэд өөрөө зурна
    if (demo > 0 && !okNow) { sc.save(); sc.beginPath(); sc.rect(0, 0, CW, CH * Math.min(1, demo)); sc.clip(); sc.setLineDash([]); sc.fillStyle = hexA(col[0], 0.62 * Math.min(1, 2 - demo)); sc.fillText(ch, gx, gy); sc.restore(); }
    sc.setLineDash([]); sc.drawImage(ink, 0, 0); sc.restore(); stex.needsUpdate = true; dirty = false;
  };
  K.live(sand, () => { if (dirty) redraw(); });
  const glyph = (c, s, extra) => { c.save(); c.scale(s, s); glyphFont(c); c.fillStyle = "#000"; c.fillText(ch, gx, gy); if (extra) { c.lineWidth = extra; c.strokeStyle = "#000"; c.lineJoin = "round"; c.strokeText(ch, gx, gy); } c.restore(); };
  const BW = 34;
  let lastSpark = 0;
  const seg = (a, b) => {
    [[ic, 1, BW + 6, "rgba(120,78,34,.38)"], [ic, 1, BW * 0.45, "rgba(80,48,18,.34)"], [tc, SS, BW + 30, "#000"], [nc, SS, BW, "#000"]].forEach(([c, s, lw, col]) => { c.save(); c.scale(s, s); c.lineCap = c.lineJoin = "round"; c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0] + 0.01, b[1]); c.stroke(); c.restore(); });
    dirty = true;
    const now = performance.now(); if (now - lastSpark > 90) { lastSpark = now; const p = new T.Vector3((b[0] / CW - 0.5) * TW, (0.5 - b[1] / CH) * TH, 0.2); sand.parent.localToWorld(p); K.fx.sparkle(p, 2, "#fff6c8", 0.15); }
  };
  const clearInk = () => { ic.clearRect(0, 0, CW, CH); tc.clearRect(0, 0, sw, sh); nc.clearRect(0, 0, sw, sh); cov = 0; dirty = true; };
  const measure = () => {
    const u = tc.getImageData(0, 0, sw, sh).data, v = nc.getImageData(0, 0, sw, sh).data; let k = 0, tot = 0, out = 0;
    for (let i = 0; i < sw * sh; i++) { if (mask[i] && u[i * 4 + 3] > 60) k++; if (v[i * 4 + 3] > 60) { tot++; if (!dil[i]) out++; } }
    return { cov: k / maskN, out: tot ? out / tot : 0, tot };
  };
  let t = null;
  const check = () => {
    if (!G.play() || okNow) return; const m = measure(); cov = m.cov;
    if (m.cov >= 0.6 && m.out <= 0.5) { okNow = true; dirty = true; K.glow(card, true); K.bounce(card, 0.5); const p = new T.Vector3(0, 0, 0.3); sand.localToWorld(p); K.fx.sparkle(p, 30, "#fff3b0", 1.6); G.ok(ch, "зурсан ✍️ " + Math.round(m.cov * 100) + "%", 1.9, lb); K.say(KW[ch].w); }
    else if (m.out > 0.6 && m.tot > maskN * 1.3) { G.bad(tray, "Хээгээ дагаж зураарай ✍️ — элсийг тэгшиллээ"); clearInk(); }
  };
  // заагч: хүүхдийн горимын inst.pointer — элсэн дээр дарвал pick дуудагдахгүй, камер эргэхгүй
  const rc = new T.Raycaster(); let drawing = false, last = null;
  const uvAt = (ray) => { if (!ray) return null; rc.ray.copy(ray); const h = rc.intersectObject(sand, false)[0]; return h && h.uv ? [h.uv.x * CW, (1 - h.uv.y) * CH] : null; };
  let card = null, lb = null;
  const M = {
    key: "trace", levels: 7, path, heroS: P0 ? 1.1 : 1.45,
    title: "Элсэн самбар — үсэг зурах",
    goal: "Элсэн тавиур дээрх үсгийн хээг <b>хуруугаараа (хулганаар)</b> дагуулан зурна. Хээний ихэнхийг (≈60%) бүрхэхэд үсэг өнгөтэй болно.",
    steps: ["Зургийг хараад үсгийн авиаг дуудаарай", "Элсэн дээрх тасархай хээг хуруугаараа дагуулан зур", "Үсэг өнгөтэй болбол Баатар нэг алхам урагшилна", "5 үсэг зурж үеэ давна"],
    theory: "<b>Montessori (Итали) + олон мэдрэхүйн бичих арга.</b> Хүүхэд үсгийг гараараа тэмтэрч, харж, дуудаж зурснаар хөдөлгөөн, хараа, сонсгол хослон санах ой бэхжинэ. Элсэн дээр, агаарт хуруугаар зурсны дараа дэвтэрт бичихэд бэлтгэгдэнэ.<br><small>«🔄» — элсийг тэгшилнэ. «💡» — хээг тодруулна, дахин дарвал үсгийг яаж зурахыг үзүүлнэ (зурахыг хүүхэд өөрөө гүйцээнэ).</small>",
    chips: (lv) => [...GROUPS[lv - 1]],
    gen: (lv) => [...GROUPS[lv - 1]].map((c) => ({ ch: c })),
    check: (tk, lv) => (chk.obj(tk) && hasKW(tk.ch) && GROUPS[lv - 1].includes(tk.ch) ? { ch: tk.ch } : null),
    label: (tk) => tk.ch,
    build(tk) {
      t = tk; ch = tk.ch; okNow = false; hintOn = 0; demo = 0; clearInk();
      const c0 = K.canvas(CW, CH).getContext("2d"); fs = K.fit(c0, ch, CW * 0.6, CH * 0.88); gx = CW / 2; gy = CH * 0.55;
      mc.clearRect(0, 0, sw, sh); dc.clearRect(0, 0, sw, sh); glyph(mc, SS, 0); glyph(dc, SS, 70);
      const md = mc.getImageData(0, 0, sw, sh).data, dd = dc.getImageData(0, 0, sw, sh).data; mask = new Uint8Array(sw * sh); dil = new Uint8Array(sw * sh); maskN = 0;
      for (let i = 0; i < sw * sh; i++) { if (md[i * 4 + 3] > 128) { mask[i] = 1; maskN++; } if (dd[i * 4 + 3] > 20) dil[i] = 1; } maskN = Math.max(1, maskN);
      const kw = KW[ch], lc = ch.toLowerCase(), i = kw.w.indexOf(lc);
      const cp = K.P ? [-1.35, 4.95, 0.0] : [5.75, 0, 0.7], bp = K.P ? [1.45, 5.3, -0.2] : [5.75, 3.0, 0.5];
      card = K.pcard(kw.e, { w: 2.3, h: 2.7, c: "#c5f0d4" }); card.position.set(...cp); card.rotation.y = K.P ? 0.08 : -0.3; K.tg.add(card); K.grow(card);
      card.userData.word(i >= 0 ? [[kw.w.slice(0, i), null], [lc, "#dc2626"], [kw.w.slice(i + 1), null]] : kw.w);
      X.tag(card, ch + " — " + kw.w, () => { K.bounce(card, 0.4); K.say(lc + "... " + kw.w); });
      lb = K.block(ch + " " + lc, { w: 1.9, h: 1.3, d: 0.6, px: 0.64 }); lb.position.set(...bp); lb.rotation.y = K.P ? -0.08 : -0.3; K.tg.add(lb); K.grow(lb);
      X.tag(lb, "Үсэг «" + ch + "»", () => { K.bounce(lb, 0.35); K.say(lc); });
      dirty = true; G.pony.look(tray.position);
    },
    say: () => (t ? t.ch.toLowerCase() + "... " + KW[t.ch].w : ""),
    cue: () => (t ? sndOf(t.ch) + "… " + KW[t.ch].w : ""),
    hint(n) {
      if (!t || okNow) return; hintOn = 1; dirty = true;
      if (n === 1) { X.note("💡 Өнгөтэй хээг дээрээс доош, зүүнээс баруун тийш дагуулан зураарай"); return; }
      // үзүүлэн: 1.4 сек дээрээс доош «зурагдаж», 0.8 сек бүдгэрнэ — дараа нь хүүхэд өөрөө зурна (од хасагдахгүй, тойрог дуусахгүй)
      X.note("💡 Хар даа — ингэж зурна! Одоо чи өөрөө зураарай ✍️"); K.sfx("whoosh");
      const g0 = K.gen; K.tween(2.2, (q) => { if (K.gen === g0) { demo = q < 0.64 ? q / 0.64 : 1 + (q - 0.64) / 0.36; dirty = true; } }, () => { if (K.gen === g0) { demo = 0; dirty = true; } });
    },
    autoHint() { hintOn = 1; dirty = true; },
    solve() { if (!t || okNow) return; ic.save(); glyphFont(ic); ic.fillStyle = "rgba(120,78,34,.45)"; ic.fillText(ch, gx, gy); ic.restore(); glyph(tc, SS, BW + 30); glyph(nc, SS, 4); dirty = true; check(); },
    again() { clearInk(); X.note("Элсийг тэгшиллээ — дахин зураарай"); K.sfx("whoosh"); },
    keys: () => [],
    reads: () => [["Хамралт", Math.round(cov * 100) + "%"]],
    _w: (u, v) => { const p = new T.Vector3((u - 0.5) * TW, (0.5 - v) * TH, 0); sand.updateWorldMatrix(true, false); sand.localToWorld(p); return [p.x, p.y, p.z]; }, // тест: UV → дэлхийн цэг
    snap: () => ({ cov }),
    pointer(ph, info) {
      if (ph === "down") { if (!G.play() || okNow) return; const p = uvAt(info.ray); if (!p) return; drawing = true; last = p; seg(p, p); X.step(0); return true; }
      if (ph === "move") { if (!drawing || !info.down) return; const p = uvAt(info.ray); if (p) { if (last) seg(last, p); last = p; } else last = null; return; }
      if (ph === "up" && drawing) { drawing = false; last = null; check(); }
    },
  };
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= ear — Авианы ой (phonemic awareness) ======================= */
// Гурван авиатай (гийгүүлэгч-эгшиг-гийгүүлэгч, урт эгшиггүй), зургаар нь андуурахгүй нэрлэх үгс (эхний, дунд, төгсгөлийн авиа)
const EARW = parseW("нар ☀️|сар 🌙|гар ✋|ном 📖|мод 🌳|гал 🔥|цас ❄️|хөл 🦶|шүд 🦷|нүд 👁️|чих 👂|хэл 👅|бал 🍯|нум 🏹|хун 🦢|мах 🥩|сүх 🪓|гэр #ger|мөс 🧊|цаг ⏰|зам 🛣️");
P.ear = (X, sub, K) => {
  const T = X.T, P0 = K.P;
  const path = K.world({ mood: "mint", terrace: { h: 0.7 }, path: P0 ? pathP(0.7, -2.6) : null, flag: "#ffb02e" });
  (P0 ? [[-5.2, -1.6, 1.2, "pine"], [5.4, -1.2, 1.1, "round"], [-3.4, -4.8, 1.2, "pine"], [3.6, -5.0, 1.3, "pine"]] : [[-8.6, -1.2, 1.3, "pine"], [-7.8, 1.6, 1.0, "round"], [8.4, -1.0, 1.4, "pine"], [7.9, 1.8, 1.0, "round"], [-4.4, -4.8, 1.2, "pine"], [4.2, -4.9, 1.3, "pine"], [0, -5.3, 1.0, "round"]]).forEach(([x, z, s, k]) => K.tree(x, z, s, k));
  [[-5.6, 3.8], [5.8, 3.6], [-2.8, 4.8]].forEach(([x, z]) => { const st = X.cyl(0.08, 0.1, 0.32, "#fff4d6"); X.add(st, x, 0, z); const cp = X.sphere(0.24, "#ff5a5f"); cp.scale.y = 0.6; X.add(cp, x, 0.34, z); });
  K.frame([0, 2.0, 0.6], 7.0, 3.5, { p: [[0, 2.3, 0.8], 3.0, 3.9] });
  const NAMES = ["Эхний", "Төгсгөлийн", "Дунд"], LET = "АМНСЛРТБГДХОУЭИӨҮЗШЦЧ";
  let t = null, pic = null, wc = [], opts = [], arrow = null, sign = null;
  const M = {
    key: "ear", levels: 4, path, heroS: P0 ? 1.3 : 1.35,
    lvName: (n) => n + "-р үе · " + ["эхний авиа", "төгсгөлийн авиа", "дунд авиа", "холимог"][n - 1],
    title: "Авианы ой — авиа ялгах",
    goal: "Зургийн нэрийг чанга хэлээд, <b>«?»-тэй шоонд аль авиа орохыг</b> доорх гурван үсгээс сонгоно.",
    steps: ["Зургийг хараад нэрийг нь чанга хэл (н-а-р)", "«?» шоо үгийн аль хэсэгт байгааг хар", "Тэр авиаг доорх үсгүүдээс дар", "5 үг таньж үеэ давна"],
    theory: "<b>Phonemic awareness (АНУ).</b> Үгийн эхний, дунд, төгсгөлийн авиаг сонсож ялгах чадвар нь уншиж сурахын суурь. Үе 1 — эхний авиа, үе 2 — төгсгөлийн, үе 3 — дунд, үе 4 — холимог. Үгс нь зургаар нь андуурахгүй нэрлэх, яг гурван авиатай (урт эгшиггүй: н-а-р, ч-и-х) үгс.<br><small>Гараас 1, 2, 3 товчоор ч сонгож болно.</small>",
    gen(lv) {
      return pickN(EARW, 5).map((w) => {
        const Lt = [...w.w.toUpperCase()], pos = lv === 1 ? 0 : lv === 2 ? 2 : lv === 3 ? 1 : (Math.random() * 3) | 0, ans = Lt[pos];
        return { w: w.w, e: w.e, pos, ans, opts: shuffle([ans, ...pickN([...LET].filter((c) => !Lt.includes(c)), 2)]) };
      });
    },
    check(tk, lv) {
      const w = chk.obj(tk) && EARW.find((x) => x.w === tk.w && x.e === tk.e); if (!w) return null;
      const Lt = [...w.w.toUpperCase()], okPos = lv === 4 ? [0, 1, 2] : [[0], [2], [1]][lv - 1];
      if (!okPos.includes(tk.pos) || tk.ans !== Lt[tk.pos] || !chk.arr(tk.opts, 3, 3, (c) => typeof c === "string" && c.length === 1 && LET.includes(c)) || !chk.uniq(tk.opts) || !tk.opts.includes(tk.ans) || tk.opts.some((c) => c !== tk.ans && Lt.includes(c))) return null;
      return { w: w.w, e: w.e, pos: tk.pos, ans: tk.ans, opts: tk.opts.slice() };
    },
    label: (tk) => tk.w + " · " + NAMES[tk.pos === 0 ? 0 : tk.pos === 2 ? 1 : 2].toLowerCase(),
    build(tk) {
      t = tk; wc = []; opts = [];
      const PY = 2.55;
      pic = K.pcard(tk.e, { w: 2.4, h: 2.4, c: "#ffe2a3" }); pic.position.set(0, PY, -1.3); K.tg.add(pic); K.grow(pic);
      const pb = pic; K.live(pb, (dt, tt) => { if (!pb.userData.bnc) pb.position.y = PY + Math.sin(tt * 1.5) * 0.1; });
      X.tag(pic, "Зураг — нэрийг нь хэлээрэй", () => { K.bounce(pic, 0.3); K.say(t.w); });
      const Lt = [...tk.w.toUpperCase()];
      Lt.forEach((c, k) => { const q = k === tk.pos, b = K.block(q ? "?" : c, { w: 1.35, h: 1.35, d: 1.0, c: "#ffc93c", fg: q ? "#ef3f4f" : null });
        b.position.set((k - 1) * 1.6, 0.55, -0.3); K.tg.add(b); wc.push(b); if (q) K.glow(b, true); });
      const bench = new T.Mesh(K.toyGeo(5.2, 0.55, 1.3, 0.14), K.m(PAL.wood, { r: 0.8, vc: true })); bench.position.set(0, 0, -0.3); bench.castShadow = true; K.tg.add(bench);
      arrow = new T.Mesh(new T.ConeGeometry(0.28, 0.6, 16), K.own("#ff5a63", { e: "#ff5a63" })); arrow.material.emissiveIntensity = 0.3; arrow.rotation.x = Math.PI; K.tg.add(arrow);
      const ax = (tk.pos - 1) * 1.6, ar = arrow; K.live(ar, (dt, tt) => ar.position.set(ax, 2.6 + Math.abs(Math.sin(tt * 3)) * 0.3, -0.3));
      if (!K.P) { sign = K.sign(NAMES[tk.pos === 0 ? 0 : tk.pos === 2 ? 1 : 2] + " авиа?", { w: 3.0, h: 0.85, post: 0 }); sign.g.position.set(-3.6, 3.2, -1.3); sign.g.rotation.y = 0.15; K.tg.add(sign.g); }
      const gap = K.P ? 1.95 : 3.2;
      tk.opts.forEach((c, k) => { const b = K.block(c, { w: 1.6, h: 1.55, d: 0.8, px: 0.7 }); b.position.set((k - 1) * gap, 0, 3.0); K.tg.add(b); opts.push(b);
        b.scale.setScalar(0.001); K.later(0.15 + k * 0.1, () => { K.grow(b); K.pop(); }); X.tag(b, "Үсэг «" + c + "»", () => M.pick(k)); });
      G.pony.look(pic.position);
    },
    pick(k) {
      if (!t) return; const b = opts[k];
      if (t.opts[k] !== t.ans) { G.bad(b); return; }
      if (!G.play()) return;
      const q = wc[t.pos]; q.userData.set(t.ans); K.glow(q, false); K.bounce(q, 0.5); K.glow(b, true); K.fly(b, [q.position.x, 2.6, -0.3], 0.5, 0.8); K.tween(0.5, (s) => b.scale.setScalar(Math.max(0.001, 1 - s * 0.6)));
      arrow.visible = false; G.ok(t.w, t.ans, 1.9, q); K.say(t.w);
    },
    say: () => (t ? t.w : ""),
    cue: () => (t ? [...t.w].join("-") + " → " + t.w : ""),
    hint(n) { if (!t) return; if (n === 1) { K.bounce(pic, 0.4); X.note(`💡 «${t.w.toUpperCase()}» гэж удаан хэлээрэй: ${[...t.w].join("-")}`); } else { const k = t.opts.indexOf(t.ans); K.glow(opts[k], true); K.bounce(opts[k], 0.4); } },
    solve() { if (t) M.pick(t.opts.indexOf(t.ans)); },
    keys: () => opts,
  };
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= blend — Үеийн гүүр (авиа нийлүүлэх) ======================= */
const combos = (cs, vs) => [...cs].flatMap((c) => vs.map((v) => [c, v]));
// Үе 1–3 — үгэнд байнга тохиолдох задгай үе (ди, ти мэт харь үгийн үеийг оруулаагүй); үе 4 — урт эгшигтэй бодит үг; үе 5 — битүү үетэй бодит үг
const BLEND = [
  () => combos("мнсл", ["а", "о", "у"]),
  () => combos("бгх", ["а", "э", "и", "о", "у"]).concat(combos("дт", ["а", "э", "о", "у"])),
  () => combos("мнслбгдхт", ["ө", "ү"]),
  () => [["л", "аа"], ["д", "уу"], ["х", "үү"], ["с", "үү"], ["т", "оо"], ["д", "үү"], ["х", "ээ"], ["б", "ий"], ["м", "уу"], ["г", "үү"]],
  () => [["м", "а", "л"], ["н", "а", "р"], ["н", "о", "м"], ["с", "у", "м"], ["г", "а", "л"], ["б", "а", "л"], ["т", "о", "с"], ["з", "а", "м"], ["х", "а", "д"], ["м", "о", "д"]],
];
P.blend = (X, sub, K) => {
  const T = X.T, DY = 0.62, PZ = -2.6, P0 = K.P, SP = P0 ? 1.3 : 2.4, PW = P0 ? 1.22 : 2.2;
  const path = [0, 1, 2, 3, 4, 5].map((i) => [(i - 2.5) * SP, i ? DY + 0.3 : 0, PZ]);
  // урагш урсах гол: гүүр араар нь хөндлөн, авианы шоонууд хоёр эрэг дээр
  K.world({ mood: "day", path, stones: false, flagY: 0, flagDx: P0 ? 0.45 : 1.1, flag: "#b392ff", gers: P0 ? 0 : 2, river: P0 ? 3.4 : 8.4 });
  X.add(new T.Mesh(K.unit(20), K.m(PAL.stone, { r: 0.75 })), path[0][0], 0.02, PZ).scale.set(0.68, 0.12, 0.6);
  // гүүр: хоёр дам нуруу, тулгуур — банз нь даалгавар бүрээр тавигдана
  [-0.62, 0.62].forEach((dz) => { X.add(X.box(SP * 5 - 0.6, 0.16, 0.16, PAL.wood2), 0, DY - 0.16, PZ + dz); for (let i = 0; i < 6; i++) X.add(X.cyl(0.09, 0.09, DY, PAL.wood2), (i - 2.5) * SP * 0.94, 0, PZ + dz); });
  (P0 ? [[-4.6, 0.4, 1.0, "round"], [4.7, 0.6, 0.9, "round"], [-4.2, -5.0, 1.1, "pine"], [4.4, -5.2, 1.0, "pine"]] : [[-8.4, 0.2, 1.1, "round"], [8.5, 0.6, 1.0, "round"], [-7.4, 3.8, 0.8, "pine"], [7.6, 3.6, 0.9, "pine"]]).forEach(([x, z, s, k]) => K.tree(x, z, s, k));
  K.frame([0, 1.9, 0.6], 7.4, 3.6, { p: [[0, 1.9, 0.9], 3.6, 3.7, 0.52] });
  const planks = new T.Group(); X.g.add(planks);
  const plank = (i, syl) => { const b = K.block(syl, { w: PW, h: 1.1, d: 0.3, c: PAL.wood, px: 0.62 }); b.rotation.x = -Math.PI / 2; b.position.set(path[i][0], DY - 0.02, PZ + 0.55); return b; };
  const syncPlanks = (S) => { [...planks.children].forEach(K.trash); for (let i = 0; i < S.i; i++) planks.add(plank(i + 1, S.tasks[i].syl)); };
  let t = null, cubes = [], opts = [], merged = false, sign = null;
  const isV = (p) => VOW.includes(p[0]);
  const M = {
    key: "blend", levels: 5, path, heroS: P0 ? 1.35 : 1.5,
    lvName: (n) => n + "-р үе · " + ["ма, но, су", "ба, дэ, хи", "мө, нү", "лаа, дуу", "мал, ном"][n - 1],
    title: "Үеийн гүүр — авиа нийлүүлэх",
    goal: "Гийгүүлэгч (<b style=\"color:#2f78ea\">цэнхэр</b>) ба эгшиг (<b style=\"color:#ef3f4f\">улаан</b>) шоог дарж <b>нийлүүлэн үе бүтээнэ</b> (м + а = ма), дараа нь тэр үетэй банзыг сонгож гүүр барина.",
    steps: ["Голын хоёр эрэг дээрх шоонуудыг дар — тэд нийлж үе болно", "«м + а = ма» гэж чанга уншаарай", "Тэр үетэй банзыг доороос сонго — гүүрэнд тавигдана", "5 банз тавьж Баатрыг голын нөгөө эрэгт гаргана"],
    theory: "<b>Synthetic phonics — авиа нийлүүлэх (blending).</b> Авиануудыг дараалуулан хэлж нэг үе болгон нийлүүлэх нь уншихын гол чадвар. Үе 1–3: гийгүүлэгч + эгшиг (ма, бэ, мө), үе 4: урт эгшигтэй үг (лаа, дуу, бий), үе 5: битүү үетэй үг (мал, ном). Эгшиг зохицох эсэх энд хамаагүй — зөвхөн үе.",
    gen(lv) {
      const pool = BLEND[lv - 1](), all = pool.map((p) => p.join(""));
      return pickN(pool, 5).map((parts) => { const syl = parts.join(""); return { parts, syl, opts: shuffle([syl, ...pickN(all.filter((s) => s !== syl), 2)]) }; });
    },
    check(tk, lv) {
      const pool = BLEND[lv - 1](), all = pool.map((p) => p.join("")), p = chk.obj(tk) && pool.find((q) => chk.same(q, tk.parts)); if (!p) return null;
      const syl = p.join(""); if (tk.syl !== syl || !chk.arr(tk.opts, 3, 3, (s) => all.includes(s)) || !chk.uniq(tk.opts) || !tk.opts.includes(syl)) return null;
      return { parts: p.slice(), syl, opts: tk.opts.slice() };
    },
    label: (tk) => tk.parts.join(" + "),
    build(tk, S) {
      t = tk; cubes = []; opts = []; merged = false; syncPlanks(S);
      const n = tk.parts.length, sc = K.P ? (n > 2 ? 0.74 : 1) : 1, L0 = K.P ? (n > 2 ? 2.55 : 2.45) : 5.3, posL = [[-L0, 0, 0.4]], posR = n === 2 ? [[L0, 0, 0.4]] : K.P ? [[1.75, 0, 0.4], [2.95, 0, 0.4]] : [[5.0, 0, 0.4], [6.6, 0, 0.4]];
      const cw = (p) => (p.length > 1 ? 1.9 : 1.5) * sc;
      tk.parts.forEach((p, k) => { const b = K.block(p, { w: cw(p), h: 1.5 * sc, d: 1.1 * sc, px: 0.66 });
        b.position.set(...(k === 0 ? posL[0] : posR[k - 1])); K.tg.add(b); cubes.push(b); K.grow(b); K.glow(b, true); X.tag(b, (isV(p) ? "Эгшиг «" : "Гийгүүлэгч «") + p + "»", () => M.merge()); });
      sign = K.sign((c, W, H) => K.txt(c, "?", W / 2, H * 0.55, H * 0.7, "#7a3f14"), { w: 3.8, h: 1.0, post: 0 }); sign.g.position.set(0, 2.25, 0.2); K.tg.add(sign.g); sign.g.visible = false;
      const pos = K.rowPos(3, 2.2, 1.1, { z: 2.6, h: 1.5 });
      tk.opts.forEach((s, k) => { const b = K.block(s, { w: 2.2, h: 1.1, d: 0.3, c: PAL.wood, px: 0.62 }); b.position.set(...pos[k]); b.rotation.x = -0.25; b.visible = false; K.tg.add(b); opts.push(b);
        X.tag(b, "Банз «" + s + "»", () => M.pick(k)); });
      G.pony.look([0, 1, 0.4]);
    },
    merge(inst) {
      if (merged || !t) return; merged = true; X.step(0);
      const sc = K.P ? (cubes.length > 2 ? 0.74 : 1) : 1, xs = rowX(cubes.map((c) => (String(c.userData.label).length > 1 ? 1.9 : 1.5) * sc), 0.05);
      cubes.forEach((b, k) => { K.glow(b, false); if (inst) b.position.set(xs[k], 0, 0.4); else K.fly(b, [xs[k], 0, 0.4], 0.6, 0.9); });
      const segs = []; t.parts.forEach((p, k) => { if (k) segs.push([" + ", "#7a3f14"]); segs.push([p, null]); }); segs.push([" = ", "#7a3f14"], [t.syl, null]);
      sign.set((c, W, H) => K.rich(c, segs, W / 2, H * 0.55, H * 0.62, W * 0.9)); sign.g.visible = true;
      const show = () => { if (!t) return; K.bounce(sign.g, 0.3); tone([[523, 0.1], [784, 0.16]]); opts.forEach((b, k) => { b.visible = true; b.scale.setScalar(0.001); K.later(k * 0.1, () => { K.grow(b); K.pop(); }); }); K.say(t.syl); };
      if (inst) { opts.forEach((b) => (b.visible = true)); } else K.later(0.65, show);
    },
    pick(k) {
      if (!t || !merged) return; const b = opts[k];
      if (t.opts[k] !== t.syl) { G.bad(b); return; }
      if (!G.play()) return;
      const S = G.S, to = path[S.i + 1]; K.glow(b, true); K.fly(b, [to[0], DY - 0.02, PZ + 0.55], 0.7, 1.6); K.tween(0.7, (q) => { b.rotation.x = lerp(-0.25, -Math.PI / 2, q); b.scale.x = lerp(1, PW / 2.2, q); });
      G.ok(t.parts.join("+"), t.syl, 1.9, b);
    },
    say: () => (t ? (merged ? t.parts.join("... ") + "... " + t.syl : t.parts.join("... ")) : ""),
    cue: () => (t ? t.parts.join(" + ") + " = " + t.syl : ""),
    hint(n) { if (!t) return; if (!merged) { X.note("💡 Шоонууд дээр дараарай — тэд нийлнэ"); cubes.forEach((b) => K.bounce(b, 0.4)); return; } if (n === 1) X.note(`💡 Хоёр авиаг дараалуулж удаан хэлээрэй: ${t.parts.join("…")} → ${t.syl}`); else { const k = t.opts.indexOf(t.syl); K.glow(opts[k], true); K.bounce(opts[k], 0.4); } },
    solve() { if (!t) return; if (!merged) M.merge(); M.pick(t.opts.indexOf(t.syl)); },
    keys: () => (merged ? opts : cubes),
    finish(S) { syncPlanks(S); },
    snap: () => ({ merged }),
    load(st) { if (chk.obj(st) && st.merged === true) M.merge(true); },
  };
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= бүртгэл ======================= */
L.sim("abc", (X, mode, sub) => { const f = P[mode] || P.sound; return f(X, sub || "", kit(X)); });
// lab-sim-abw.js (word, sent), lab-sim-abs.js (story, shop) энэ файлын нийтлэг хэсгийг ашиглана (lab.js SD хамаарлаар эхэлж ачаалагдана)
// Нийтийн API — зөвхөн нэмнэ (abv зэрэг бусад хөдөлгүүр үүн дээр ажиллана): нэр өөрчлөх, хасахгүй
L.abcKit = { kit, game, assembler, rowX, pathP, parseW, shuffle, pickN, one, clamp, lerp, tone, sfx, speak, prog, typeOf, sndOf, stickerFor, PAL, FONT, EMO, KW, GROUPS, VOW, STARS, SOFT, PRAISE,
  chk, sayable, hasKW, segsOf, STK, CONT, SIGNS };
})();
