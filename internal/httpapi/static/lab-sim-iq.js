/* surgalt.mn — лабораторийн хөдөлгүүр: iq — «Ухаалаг сэтгэлгээ — IQ адал явдал» (6 настай хүүхдэд логик, сэтгэлгээний 3D тоглоом).
   Горимууд (каталог mniq-1…9):
     pattern — Хэв маяг үргэлжлүүлэх (АБАБ, ААБ, АББ, АБВ, өсөх хэв маяг) · odd — Ялгаатайг олох (өнгө, дүрс, хэмжээ, төрөл, тоо; яагаад гэдгийг хэлнэ)
     memory  — Санах ойн хос карт (4 → 6 → 8 → 10 хос; од нь нүүдлээр) · shadow — Сүүдрийг таах (сүүдэр → биет, үе 3–4: биет → сүүдэр)
     sort    — Ангилах (өнгө, дүрс, төрөл, хоёр шинж; дарж эсвэл чирж сагсанд хийнэ) · maze — Лабиринт (Баатрыг сумаар хөтлөх; үе 4–5: замаа урьдчилан төлөвлөх)
     seq     — Үйл явдлын дараалал (3–5 зураг, assembler) · rotate — Эргүүлсэн дүрс (mental rotation, толин тусгалыг ялгах)
     simon   — Баатрын гэрлийн тоглоом (гэрэл, дууны дараалал 2 → 7)
   lab-sim-abc.js-ийн нийтлэг хэсгийг (SGLab.abcKit: kit, game, assembler …) ашиглана — lab.js SD хамаарлаар түүнийг эхэлж ачаална.
   Хамтрагчийн snapshot-ийг M.check бүрд хатуу шалгана (мэдэгдэх биет, дүрэм таарч байгаа эсэх, лабиринтын хана тууштай эсэх …).
   Тестэд: SGLab._abc.solve() / step() (кит). */
(() => {
"use strict";
const L = window.SGLab, AK = L && L.abcKit; if (!L) return;
if (!AK) { L.sim("iq", () => ({ title: "Ухаалаг сэтгэлгээ — IQ адал явдал", chart: null, goal: "Тоглоомын үндсэн файл ачаалагдсангүй — хуудсаа дахин ачаална уу." })); return; }
const { kit, game, assembler, shuffle, pickN, one, clamp, lerp, tone, sfx, pathP, PAL } = AK;
const chk = AK.chk, TAU = Math.PI * 2, HP = Math.PI / 2;
const P = {};
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const shade = (hex, k) => { const n = parseInt(String(hex).slice(1, 7), 16); const f = (v) => Math.round(clamp(k < 0 ? v * (1 + k) : v + (255 - v) * k, 0, 255)); return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, "0")).join(""); };
function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
const ri = (n) => (Math.random() * n) | 0;

/* ======================= агуулга: өнгө, дүрс, зураг ======================= */
const COL = { red: ["#ef4444", "улаан"], yellow: ["#facc15", "шар"], blue: ["#3b82f6", "цэнхэр"], green: ["#22c55e", "ногоон"], purple: ["#a855f7", "нил ягаан"] };
const SHP = { circle: "дугуй", square: "дөрвөлжин", triangle: "гурвалжин", star: "од", heart: "зүрх" };
const SZN = ["", "жижиг", "дунд", "том"];
const CK = Object.keys(COL), SK = Object.keys(SHP);
// Ангилал: n — нэр, lo — өгүүлбэр дотор, ic — сагсны тэмдэг (жагсаалтад ордоггүй зураг). Хуучин (бүх төхөөрөмжид гардаг) эможи.
const CAT = {
  animal: { n: "Амьтан", lo: "амьтан", ic: "🐾", e: "🐶 нохой|🐱 муур|🐰 туулай|🐻 баавгай|🐴 морь|🐮 үнээ|🐷 гахай|🐸 мэлхий|🐵 сармагчин|🐔 тахиа|🐟 загас|🐘 заан" },
  fruit: { n: "Жимс", lo: "жимс", ic: "🍏", e: "🍎 алим|🍌 гадил|🍇 усан үзэм|🍓 гүзээлзгэнэ|🍊 жүрж|🍐 лийр|🍉 тарвас|🍒 интоор" },
  vehicle: { n: "Тээвэр", lo: "тээврийн хэрэгсэл", ic: "🚦", e: "🚗 машин|🚌 автобус|🚲 унадаг дугуй|✈️ онгоц|🚂 галт тэрэг|🚀 пуужин|🚜 трактор|⛵ завь" },
  clothes: { n: "Хувцас", lo: "хувцас", ic: "👚", e: "👕 цамц|👖 өмд|👗 даашинз|👟 пүүз|🎩 малгай|👢 гутал|👔 зангиа" },
  veg: { n: "Ногоо", lo: "хүнсний ногоо", ic: "🥗", e: "🥕 лууван|🥔 төмс|🌽 эрдэнэ шиш|🥒 өргөст хэмх|🍆 хаш|🌶️ чинжүү" },
};
const EM = {};
const splitE = (s) => s.split("|").map((x) => { const i = x.indexOf(" "); return [x.slice(0, i), x.slice(i + 1)]; });
for (const [k, c] of Object.entries(CAT)) c.list = splitE(c.e).map(([e, n]) => { EM[e] = { n, k }; return e; });
splitE("🐢 яст мэлхий|🦋 эрвээхэй|🐌 эмгэн хумс|☂️ шүхэр|🔑 түлхүүр|🎸 гитар|✂️ хайч|🐬 далайн гахай|⚓ зангуу|🎈 бөмбөлөг|🐕 нохой|🐈 муур|🐇 туулай|🐿️ хэрэм|🐎 морь|🐄 үнээ|🐖 гахай|🐑 хонь|🐐 ямаа|🐓 азарган тахиа|🐁 хулгана|🐒 сармагчин|🐫 тэмээ|🍋 нимбэг|🍍 хан боргоцой")
  .forEach(([e, n]) => { if (!has(EM, e)) EM[e] = { n, k: "x" }; });
const isE = (e) => typeof e === "string" && has(EM, e);
const sc = (s, c, z = 2) => s + "." + c + "." + z;
// биетийн код: "дүрс.өнгө.хэмжээ" (circle.red.2) | эможи (🍎) | "nТоо:эможи" (n3:🍎 — гурван алим)
function parse(code) {
  if (typeof code !== "string" || code.length > 24) return null;
  let m = /^([a-z]+)\.([a-z]+)\.([123])$/.exec(code);
  if (m) return has(SHP, m[1]) && has(COL, m[2]) ? { t: "s", s: m[1], c: m[2], z: +m[3] } : null;
  m = /^n([1-6]):(.+)$/.exec(code); if (m) return isE(m[2]) ? { t: "n", n: +m[1], e: m[2] } : null;
  return isE(code) ? { t: "e", e: code } : null;
}
const nameOf = (code) => { const p = parse(code); if (!p) return "?"; if (p.t === "s") return (p.z !== 2 ? SZN[p.z] + " " : "") + COL[p.c][1] + " " + SHP[p.s]; if (p.t === "n") return p.n + " " + EM[p.e].n; return EM[p.e].n; };

/* ======================= зураг: канвас дээр дүрс, эможи, сүүдэр ======================= */
function shapePath(c, s, x, y, r) {
  c.beginPath();
  if (s === "circle") c.arc(x, y, r, 0, TAU);
  else if (s === "square") rr(c, x - r * 0.86, y - r * 0.86, r * 1.72, r * 1.72, r * 0.2);
  else if (s === "triangle") { const a = r * 1.1; c.moveTo(x, y - a); c.lineTo(x + a, y + a * 0.74); c.lineTo(x - a, y + a * 0.74); c.closePath(); }
  else if (s === "star") { for (let i = 0; i < 10; i++) { const a = -HP + (i * Math.PI) / 5, q = i % 2 ? r * 0.48 : r * 1.1; const px = x + Math.cos(a) * q, py = y + r * 0.08 + Math.sin(a) * q; i ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath(); }
  else { c.moveTo(x, y + r * 0.92); c.bezierCurveTo(x - r * 1.55, y - r * 0.05, x - r * 0.78, y - r * 1.22, x, y - r * 0.42); c.bezierCurveTo(x + r * 0.78, y - r * 1.22, x + r * 1.55, y - r * 0.05, x, y + r * 0.92); c.closePath(); }
}
function drawShape(c, s, hex, x, y, r, flat) {
  c.save(); shapePath(c, s, x, y, r);
  if (flat) c.fillStyle = hex; else { const g = c.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, shade(hex, 0.38)); g.addColorStop(1, hex); c.fillStyle = g; }
  c.fill(); c.lineJoin = "round"; c.lineWidth = Math.max(2, r * 0.1); c.strokeStyle = flat ? "rgba(255,255,255,.9)" : shade(hex, -0.32); c.stroke(); c.restore();
}
const NPOS = [null, [[0, 0]], [[-0.2, 0], [0.2, 0]], [[0, -0.19], [-0.2, 0.17], [0.2, 0.17]], [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]],
  [[-0.24, -0.24], [0.24, -0.24], [0, 0], [-0.24, 0.24], [0.24, 0.24]], [[-0.22, -0.27], [0.22, -0.27], [-0.22, 0], [0.22, 0], [-0.22, 0.27], [0.22, 0.27]]];
const NSZ = [0, 0.7, 0.4, 0.38, 0.36, 0.3, 0.26], SZK = [0, 0.5, 0.72, 0.96];
function drawItem(K, c, code, x, y, S) {
  const p = parse(code); if (!p) return;
  if (p.t === "s") drawShape(c, p.s, COL[p.c][0], x, y, S * 0.42 * SZK[p.z]);
  else if (p.t === "e") K.emoji(c, p.e, x, y, S * 0.78);
  else NPOS[p.n].forEach(([dx, dy]) => K.emoji(c, p.e, x + dx * S, y + dy * S, S * NSZ[p.n]));
}
// сүүдэр: эможиг түр канвас дээр зураад дүүргэлтээр нь нэг өнгөтэй болгоно
let SIL = null;
function drawSil(K, c, e, x, y, size, col = "#2b2342") {
  const s = Math.ceil(size * 1.25); SIL = SIL || document.createElement("canvas"); SIL.width = s; SIL.height = s;
  const q = SIL.getContext("2d"); K.emoji(q, e, s / 2, s / 2, size); q.globalCompositeOperation = "source-in"; q.fillStyle = col; q.fillRect(0, 0, s, s); q.globalCompositeOperation = "source-over";
  c.drawImage(SIL, x - s / 2, y - s / 2);
}

/* ======================= нийтлэг 3D хэсгүүд ======================= */
// tile(K, draw(c, W, H), {w, h, d, c, bg}) — тоглоомон хавтан (суурь y=0, нүүр +z); userData: {m, face, draw(fn)}
function tile(K, draw, o = {}) {
  const T = K.T, w = o.w || 1.4, h = o.h || w, d = o.d || 0.42, g = new T.Group(), m = K.own(o.c || "#ffd36b", { r: 0.5, vc: true });
  const b = new T.Mesh(K.toyGeo(w, h, d, Math.min(w, h) * 0.16), m); b.castShadow = true; g.add(b);
  const ins = Math.min(w, h) * 0.13, bg = o.bg || "#fffdf6";
  const wrap = (fn) => (c, W, H) => { c.fillStyle = bg; rr(c, 0, 0, W, H, Math.min(W, H) * 0.14); c.fill(); fn(c, W, H); };
  const face = K.card(w - ins, h - ins, wrap(draw), { ppu: o.ppu || 170 }); face.position.set(0, h / 2, d / 2 + 0.006); g.add(face);
  g.userData.m = m; g.userData.face = face; g.userData.draw = (fn) => face.userData.redraw(wrap(fn));
  return g;
}
// тавцан (суурь y=0, дээд тал y=h)
const plat = (K, w, h, d, col = "#c4b5fd") => new K.T.Mesh(K.toyGeo(w, h, d, Math.min(0.14, h * 0.4)), K.m(col, { r: 0.8, vc: true }));
// gridPos(n, cols, w, h, gap, {x, y — доод мөрийн төв, z, left, rgap, dz}) — мөр мөрөөр (дээд мөр эхэлж), мөр бүр голлосон
const gridPos = (n, cols, w, h, gap, o = {}) => {
  const rows = Math.ceil(n / cols), out = [];
  for (let k = 0; k < n; k++) { const r = Math.floor(k / cols), j = k % cols, cnt = o.left ? cols : Math.min(cols, n - r * cols);
    out.push([(o.x || 0) + (j - (cnt - 1) / 2) * (w + gap), (o.y || 0) + (rows - 1 - r) * (h + (o.rgap ?? gap)), (o.z || 0) - (rows - 1 - r) * (o.dz || 0)]); }
  return out;
};
// гарч ирэх: K.gen-ээс үл хамаарна (тоглоом дараагийн даалгавар руу шилжсэн ч хагас томорсон биет үлдэхгүй)
// rowPlats — мөр бүрийн доор тавцан (босоо дэлгэцэнд мөрүүд гүнээрээ (z) зөрнө — тавцан нь өмнөх мөрийг хаахгүй)
const rowPlats = (K, pos, wid, dep, col) => { const rows = new Map(); pos.forEach((p) => rows.set(p[1] + "|" + p[2], p)); [...rows.values()].forEach(([, y, z], r) => { if (y < 0.05) return; const pl = plat(K, wid, y, dep, r % 2 ? shade(col, -0.06) : col); pl.position.set(0, 0, z - 0.05); K.tg.add(pl); }); };
const popIn = (K, o, k = 0, s = 1) => { o.scale.setScalar(0.001); K.tween(0.06 + k * 0.06, () => {}, () => { if (o.parent) K.grow(o, s, 0.45); }); };
const qDraw = (K, col = "#8b5cf6") => (c, W, H) => K.txt(c, "?", W / 2, H * 0.55, H * 0.72, col);
// guardDecor — K.world-ийн хөдөлгөөнт чимэглэл (жишээ нь «ocean» ертөнцийн загас) тоглоомын талбайн урдуур өнгөрөхдөө даалгаврыг
// хаахгүйн тулд тэр хооронд нуугдана. Хөдөлгөөнт чимэглэл = эхэндээ (0,0,0)-д нэмэгдээд K.live-аар байрлалаа авдаг mesh (кит-ийн decor).
const guardDecor = (K) => {
  const mv = (K.wg?.children || []).filter((c) => c.isMesh && !c.isInstancedMesh && c.userData.ns === 1 && c.position.lengthSq() === 0); if (!mv.length) return;
  K.live(K.wg, () => { for (const f of mv) f.visible = !(f.position.z > -3.2 && Math.abs(f.position.x) < 10 && f.position.y < 11); });
};
// ертөнц + камер: Баатрын зам урд (хэвтээ — z 3.7, босоо — z 3.9); тоглоомын талбай z ≤ 1.5
const base = (K, o = {}) => {
  const path = K.world(Object.assign({ path: K.P ? pathP(0, 3.9, 4.4) : [-6.0, -3.6, -1.2, 1.2, 3.6, 6.0].map((x) => [x, 0, 3.7]) }, o)); guardDecor(K);
  K.frame([0, 2.1, 0.6], 8.0, 3.9, { p: [[0, 4.1, 0.2], 3.3, 4.6] }); return path;
};
const sayFirst = (K, S, text) => { if (S.i === 0) K.later(0.9, () => K.say(text)); };

/* ======================= pattern — Хэв маяг үргэлжлүүлэх ======================= */
const FRUITS = CAT.fruit.list;
const fullOf = (tk) => Array.from({ length: tk.n + 1 }, (_, i) => (tk.g ? `n${i + 1}:${tk.u[0]}` : tk.u[i % tk.u.length]));
function patTask(lv, i) {
  let u, n, g = 0, want = 3, fam = "any"; const s = one(SK), c = one(CK);
  if (lv === 1) { const [a, b] = pickN(CK, 2); u = [sc(s, a), sc(s, b)]; n = 5 + (i % 2); fam = "c"; }
  else if (lv === 2) { const [s1, s2] = pickN(SK, 2), [c1, c2] = pickN(CK, 2); u = i < 3 ? [sc(s1, c1), sc(s2, c1)] : [sc(s1, c1), sc(s2, c2)]; n = 5 + (i % 2); fam = i < 3 ? "s" : "any"; }
  else if (lv === 3) { const [s1, s2] = pickN(SK, 2), [c1, c2] = pickN(CK, 2), A = sc(s1, c1), B = i % 2 ? sc(s1, c2) : sc(s2, c2);
    u = i === 4 ? [A, A, B, B] : i % 2 ? [A, A, B] : [A, B, B]; n = u.length === 4 ? 7 : 5 + (i % 3); }
  else if (lv === 4) { const ss = pickN(SK, 3), cs = pickN(CK, 3); u = [0, 1, 2].map((k) => sc(i < 2 ? ss[0] : ss[k], cs[k])); n = 5 + (i % 3); want = 4; }
  else if (i % 2) { g = 1; u = [one(FRUITS)]; n = i === 1 ? 3 : 4; }
  else { u = i === 4 ? [sc(s, c, 1), sc(s, c, 2), sc(s, c, 3), sc(s, c, 2)] : [sc(s, c, 1), sc(s, c, 2), sc(s, c, 3)]; n = i === 4 ? 7 : i === 0 ? 5 : 6; }
  const ans = fullOf({ u, n, g })[n]; let opts;
  if (g) opts = [n, n + 1, n + 2].map((v) => `n${v}:${u[0]}`);
  else {
    opts = [...new Set(u)]; const p0 = parse(u[0]);
    for (let k = 0; opts.length < want && k < 80; k++) { const x = fam === "c" ? sc(p0.s, one(CK), p0.z) : fam === "s" ? sc(one(SK), p0.c, p0.z) : sc(one(SK), one(CK)); if (!opts.includes(x)) opts.push(x); }
  }
  if (!opts.includes(ans)) opts[0] = ans;
  return { u, n, g, opts: shuffle(opts) };
}
const letters = (tk) => {
  if (tk.g) return Array.from({ length: tk.n }, (_, i) => i + 1).join(" ") + " ?";
  const seen = []; return fullOf(tk).slice(0, tk.n).map((x) => { let i = seen.indexOf(x); if (i < 0) { seen.push(x); i = seen.length - 1; } return "АБВГ"[i]; }).join("") + "?";
};
P.pattern = (X, sub, K) => {
  const T = X.T, P0 = K.P, path = base(K, { mood: "lilac" });
  const SAY = "Хэв маягийг ажиглаарай. Дараа нь юу орох вэ?";
  let t = null, seqT = [], opts = [], qT = null;
  const TW = P0 ? 1.3 : 1.36;
  const M = {
    key: "iq.pattern", levels: 5, path,
    lvName: (n) => n + "-р үе · " + ["АБАБ — өнгө", "АБАБ — дүрс", "ААБ, АББ", "АБВ — гурван зүйл", "өсөх хэв маяг"][n - 1],
    title: "Хэв маяг үргэлжлүүлэх",
    goal: "Өнгө, дүрс, хэмжээний <b>давтагдах хэв маягийг</b> ажиглаад «?»-ийн оронд юу орохыг доорх хариултаас сонгоно.",
    steps: ["Тавиур дээрх биетүүдийг зүүнээс нь чанга нэрлэ (улаан, цэнхэр, улаан…)", "Юу давтагдаж байгааг ол", "«?»-ийн оронд орох биетийг доороос дар", "5 хэв маяг олж үеэ давна"],
    theory: "<b>Хэв маяг таних (patterning).</b> Давтагдах дүрэм олох нь математик, алгебрын сэтгэлгээний суурь бөгөөд Равены матрицын тест (Raven's Progressive Matrices) шиг аналоги сэтгэлгээг хөгжүүлнэ. Үе 1–2: АБАБ (өнгө, дүрс), үе 3: ААБ, АББ, ААББ, үе 4: АБВ, үе 5: хэмжээ, тоо өсөх хэв маяг. Хүүхдээр хэв маягаа хэмнэлтэй чанга хэлүүлээрэй — «улаан, цэнхэр, улаан, цэнхэр…».<br><small>Гараас 1–4 товчоор ч сонгож болно.</small>",
    gen: (lv) => Array.from({ length: 5 }, (_, i) => patTask(lv, i)),
    check(tk, lv) {
      if (!chk.obj(tk) || !chk.int(tk.n, 3, 7) || !(tk.g === 0 || tk.g === 1) || !chk.arr(tk.u, 1, 4, (x) => !!parse(x))) return null;
      if (tk.g) { if (tk.u.length !== 1 || !isE(tk.u[0]) || tk.n > 5) return null; }
      else if (tk.u.length < 2 || new Set(tk.u).size < 2 || tk.n < tk.u.length + 2 || tk.u.some((x) => parse(x).t !== "s")) return null;
      const full = fullOf(tk); if (full.length > 8) return null;
      if (!chk.arr(tk.opts, 3, 4, (x) => !!parse(x)) || !chk.uniq(tk.opts) || !tk.opts.includes(full[tk.n])) return null;
      return { u: tk.u.slice(), n: tk.n, g: tk.g, opts: tk.opts.slice() };
    },
    label: (tk) => letters(tk),
    build(tk, S) {
      t = tk; const full = fullOf(tk), n = tk.n, N = n + 1, gap = P0 ? 0.16 : 0.2, cols = P0 ? 4 : N, z = -0.7;
      const pos = gridPos(N, cols, TW, TW, gap, { y: P0 ? 4.5 : 2.75, z, left: P0, rgap: 0.42 });
      [...new Set(pos.map((p) => p[1]))].forEach((y) => { const sh = plat(K, P0 ? 6.1 : N * (TW + gap) + 0.5, 0.26, 1.1, PAL.wood); sh.position.set(0, y - 0.26, z); K.tg.add(sh); });
      seqT = full.slice(0, n).map((code, k) => { const b = tile(K, (c, W, H) => drawItem(K, c, code, W / 2, H / 2, Math.min(W, H)), { w: TW, c: "#ffe2a3" });
        b.position.set(...pos[k]); K.tg.add(b); popIn(K, b, k); X.tag(b, nameOf(code), () => { K.bounce(b, 0.3); sfx("tap"); }); return b; });
      qT = tile(K, qDraw(K), { w: TW, c: "#c4b5fd" }); qT.position.set(...pos[n]); K.tg.add(qT); popIn(K, qT, n); K.glow(qT, true);
      const no = tk.opts.length, ow = P0 ? (no > 3 ? 1.38 : 1.6) : 1.8, og = P0 ? 0.2 : 0.55, oy = P0 ? 1.4 : 0.75, oz = P0 ? 1.1 : 1.5;
      const pl = plat(K, no * (ow + og) + 0.3, oy, ow * 0.8); pl.position.set(0, 0, oz - 0.1); K.tg.add(pl);
      const opos = gridPos(no, 4, ow, ow, og, { y: oy, z: oz });
      opts = tk.opts.map((code, k) => { const b = tile(K, (c, W, H) => drawItem(K, c, code, W / 2, H / 2, Math.min(W, H)), { w: ow, c: K.toyCol(k) });
        b.position.set(...opos[k]); K.tg.add(b); popIn(K, b, N + 1 + k); X.tag(b, nameOf(code), () => M.pick(k)); return b; });
      G.pony.look([0, 3, 0]); sayFirst(K, S, SAY);
    },
    pick(k) {
      if (!t) return; const b = opts[k], ans = fullOf(t)[t.n]; if (!b) return;
      if (t.opts[k] !== ans) { G.bad(b, "Хэв маягийг эхнээс нь дахин хараарай 👀"); return; }
      if (!G.play()) return;
      K.glow(qT, false); const s0 = b.scale.x, s1 = TW / (P0 ? (t.opts.length > 3 ? 1.38 : 1.6) : 1.8);
      K.fly(b, [qT.position.x, qT.position.y, qT.position.z + 0.3], 0.55, 1.2); K.tween(0.55, (q) => b.scale.setScalar(lerp(s0, s1, q)));
      K.later(0.6, () => [...seqT, b].forEach((o, i) => K.later(i * 0.09, () => { K.bounce(o, 0.35, 0.4); tone([[440 + i * 60, 0.08, "triangle", 0.05]]); })));
      G.ok(letters(t), nameOf(ans), 2.0, b);
    },
    say: () => SAY,
    cue: () => (t ? (t.g ? "1, 2, 3… дараа нь хэд вэ?" : t.u.map(nameOf).join(", ") + "… дараа нь юу вэ?") : ""),
    hint(n) {
      if (!t) return;
      if (n === 1) { X.note("💡 Давтагдаж буй хэсгийг ол: " + letters(t)); const ul = t.g ? t.n : t.u.length; seqT.slice(0, ul).forEach((o, i) => K.later(i * 0.25, () => K.bounce(o, 0.4))); return; }
      const k = t.opts.indexOf(fullOf(t)[t.n]); K.glow(opts[k], true); K.bounce(opts[k], 0.4);
    },
    solve() { if (t) M.pick(t.opts.indexOf(fullOf(t)[t.n])); },
    keys: () => opts,
  };
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= odd — Ялгаатайг олох ======================= */
const ODD_LV = [["c"], ["s", "z"], ["k"], ["c2", "n", "s2", "k"]];
const ODD_N = { c: "өнгө", c2: "өнгө", s: "дүрс", s2: "дүрс", z: "хэмжээ", k: "төрөл", n: "тоо" };
const KPAIRS = [["animal", "fruit"], ["fruit", "animal"], ["animal", "vehicle"], ["vehicle", "animal"], ["fruit", "vehicle"], ["clothes", "fruit"], ["vehicle", "clothes"], ["veg", "animal"], ["clothes", "animal"], ["veg", "vehicle"]];
function oddTask(lv, i) {
  const why = lv === 2 ? (i % 2 ? "z" : "s") : lv === 4 ? ["c2", "n", "s2", "k", "n"][i] : ODD_LV[lv - 1][0], N = lv <= 2 ? 4 : 5, odd = ri(N);
  const s = one(SK), c = one(CK); let rest, o, items;
  if (why === "c") { const [a, b] = pickN(CK, 2); rest = sc(s, a); o = sc(s, b); }
  else if (why === "s") { const [s1, s2] = pickN(SK, 2); rest = sc(s1, c); o = sc(s2, c); }
  else if (why === "z") { const [z1, z2] = one([[1, 3], [3, 1]]); rest = sc(s, c, z1); o = sc(s, c, z2); }
  else if (why === "n") { const e = one(FRUITS.concat(CAT.animal.list.slice(0, 6))), b = one([2, 3]); rest = `n${b}:${e}`; o = `n${b === 3 && Math.random() < 0.4 ? 2 : b + 1}:${e}`; }
  if (rest) { items = Array(N - 1).fill(rest); items.splice(odd, 0, o); }
  else if (why === "k") { const [A, B] = one(KPAIRS); items = pickN(CAT[A].list, N - 1); items.splice(odd, 0, one(CAT[B].list)); }
  else if (why === "c2") { const [a, b] = pickN(CK, 2); items = shuffle(SK).map((x, k) => sc(x, k === odd ? b : a)); }
  else { const [s1, s2] = pickN(SK, 2); items = shuffle(CK).map((x, k) => sc(k === odd ? s2 : s1, x)); }
  return { items, odd, why };
}
// дүрмийг шалгана: ялгаатай нь яг нэг бөгөөд тайлбарласан шинжээрээ л ялгаатай
function oddOK(items, odd, why) {
  const ps = items.map(parse); if (ps.some((p) => !p)) return false;
  const o = ps[odd], rest = ps.filter((_, i) => i !== odd), rc = items.filter((_, i) => i !== odd), r = rest[0], all = (t) => ps.every((p) => p.t === t);
  const same = rc.every((x) => x === rc[0]), uniqBy = (f) => new Set(ps.map(f)).size === ps.length;
  switch (why) {
    case "c": return all("s") && same && o.s === r.s && o.z === r.z && o.c !== r.c;
    case "s": return all("s") && same && o.c === r.c && o.z === r.z && o.s !== r.s;
    case "z": return all("s") && same && o.s === r.s && o.c === r.c && o.z !== r.z;
    case "n": return all("n") && same && o.e === r.e && o.n !== r.n;
    case "k": return all("e") && chk.uniq(items) && rest.every((p) => EM[p.e].k === EM[r.e].k) && EM[r.e].k !== "x" && EM[o.e].k !== "x" && EM[o.e].k !== EM[r.e].k;
    case "c2": return all("s") && uniqBy((p) => p.s) && rest.every((p) => p.c === r.c) && o.c !== r.c && ps.every((p) => p.z === r.z);
    case "s2": return all("s") && uniqBy((p) => p.c) && rest.every((p) => p.s === r.s) && o.s !== r.s && ps.every((p) => p.z === r.z);
  }
  return false;
}
const whyOf = (tk) => {
  const o = parse(tk.items[tk.odd]), r = parse(tk.items[tk.odd ? 0 : 1]);
  switch (tk.why) {
    case "c": return `Энэ нь ${COL[o.c][1]}, бусад нь ${COL[r.c][1]} өнгөтэй.`;
    case "c2": return `Бүгд өөр дүрстэй ч энэ ганцаараа ${COL[o.c][1]}, бусад нь ${COL[r.c][1]}.`;
    case "s": return `Энэ нь ${SHP[o.s]}, бусад нь ${SHP[r.s]}.`;
    case "s2": return `Бүгд өөр өнгөтэй ч энэ ганцаараа ${SHP[o.s]}, бусад нь ${SHP[r.s]}.`;
    case "z": return `Энэ нь ${SZN[o.z]}, бусад нь ${SZN[r.z]}.`;
    case "k": { const n = EM[o.e].n; return `${n[0].toUpperCase() + n.slice(1)} бол ${CAT[EM[o.e].k].lo}, бусад нь ${CAT[EM[r.e].k].lo}.`; }
    case "n": return `Энд ${o.n} ${EM[o.e].n} байна, бусад нь ${r.n}.`;
  }
  return "";
};
P.odd = (X, sub, K) => {
  const T = X.T, P0 = K.P, path = base(K, { mood: "day" });
  const SAY = "Аль нь бусдаасаа ялгаатай вэ?";
  let t = null, tiles = [];
  const M = {
    key: "iq.odd", levels: 4, path,
    lvName: (n) => n + "-р үе · " + ["өнгө", "дүрс, хэмжээ", "төрөл (амьтан, жимс…)", "холимог"][n - 1],
    title: "Ялгаатайг олох",
    goal: "Бүлэг биетээс <b>бусдаасаа ялгаатай нэгийг</b> олж дарна. Зөв олбол Баатар яагаад ялгаатайг хэлж өгнө.",
    steps: ["Биет бүрийг хараад нэрлэ", "Өнгө, дүрс, хэмжээ, төрөл, тоог нь харьцуул", "Ялгаатай нэгийг дар", "Яагаад ялгаатай гэж бодсоноо хэлээрэй"],
    theory: "<b>Харьцуулах, ангилах.</b> Ижил ба ялгаатай шинжийг олж тайлбарлах нь ухагдахуун (концепт) бүрдүүлж, «яагаад?» гэсэн учир шалтгааны сэтгэлгээ, хэл ярианы хөгжилд тусална. Үе 1 — өнгө, үе 2 — дүрс, хэмжээ, үе 3 — төрөл (амьтан, жимс, тээвэр…), үе 4 — холимог: тоо, «бүгд өөр дүрстэй ч ганцаараа өөр өнгөтэй» гэх мэт. Зөв хариулсны дараа тайлбарыг хүүхдээр давтуулаарай.<br><small>Гараас 1–5 товчоор ч сонгож болно.</small>",
    gen: (lv) => Array.from({ length: 5 }, (_, i) => oddTask(lv, i)),
    check(tk, lv) {
      if (!chk.obj(tk) || !ODD_LV[lv - 1].includes(tk.why)) return null;
      const N = lv <= 2 ? 4 : 5;
      if (!chk.arr(tk.items, N, N, (x) => !!parse(x)) || !chk.int(tk.odd, 0, N - 1) || !oddOK(tk.items, tk.odd, tk.why)) return null;
      return { items: tk.items.slice(), odd: tk.odd, why: tk.why };
    },
    label: (tk) => "Ялгаатай: " + ODD_N[tk.why],
    build(tk, S) {
      t = tk; const n = tk.items.length, cols = P0 ? (n > 4 ? 3 : 2) : n, w = P0 ? (n > 4 ? 1.75 : 1.95) : 2.05, gap = P0 ? 0.25 : 0.42, y0 = P0 ? 1.4 : 1.0;
      const pos = gridPos(n, cols, w, w, gap, { y: y0, z: 0, rgap: 0.3, dz: 1.3 });
      rowPlats(K, pos, cols * (w + gap) + 0.3, 0.9, "#bfe3ff");
      tiles = tk.items.map((code, k) => { const b = tile(K, (c, W, H) => drawItem(K, c, code, W / 2, H / 2, Math.min(W, H)), { w, c: K.toyCol(k + 1) });
        b.position.set(...pos[k]); K.tg.add(b); popIn(K, b, k); X.tag(b, nameOf(code), () => M.pick(k)); return b; });
      G.pony.look([0, 2, 0]); sayFirst(K, S, SAY);
    },
    pick(k) {
      if (!t) return; const b = tiles[k]; if (!b) return;
      if (k !== t.odd) { G.bad(b, "Энэ нь бусадтайгаа адилхан байна — дахин хараарай 👀"); return; }
      if (!G.play()) return;
      const why = whyOf(t); K.glow(b, true); K.bounce(b, 0.7);
      if (G.ok(M.label(t), nameOf(t.items[k]), 3.0, b)) { X.note("✅ " + why); K.later(0.5, () => K.say(why)); }
    },
    say: () => SAY,
    cue: () => SAY,
    hint(n) {
      if (!t) return;
      if (n === 1) { X.note({ c: "💡 Өнгийг нь харьцуулаарай 🎨", c2: "💡 Өнгийг нь харьцуулаарай 🎨", s: "💡 Дүрсийг нь харьцуулаарай", s2: "💡 Дүрсийг нь харьцуулаарай", z: "💡 Хэмжээг нь харьцуулаарай — том уу, жижиг үү?", k: "💡 Аль нь өөр төрлийнх вэ? (амьтан, жимс, тээвэр…)", n: "💡 Хэдэн ширхэг байгааг тоолоорой" }[t.why]); return; }
      K.glow(tiles[t.odd], true); K.bounce(tiles[t.odd], 0.4);
    },
    solve() { if (t) M.pick(t.odd); },
    keys: () => tiles,
  };
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= memory — Санах ойн хос карт ======================= */
const MEMP = [4, 6, 8, 10];
const MEMK = (P1) => (P1 > 8 ? 2 : 1); // нэг даалгаварт олох хос (утасны HUD-д 8-аас олон цэг багтахгүй — 10 хос = 5 даалгавар)
const MEM_E = [...CAT.animal.list, ...CAT.fruit.list, ...CAT.vehicle.list];
P.memory = (X, sub, K) => {
  const T = X.T, P0 = K.P, path = base(K, { mood: "dawn" });
  const SAY = "Картуудыг эргүүлж, ижил хоёр зургийг олоорой.";
  const BW = P0 ? 6.3 : 13.2, BH = P0 ? 7.4 : 5.5, BY = P0 ? 1.1 : 0.45;
  let bd = null;
  const layout = (n) => { let best = null; for (let cols = 2; cols <= 10; cols++) { const rows = Math.ceil(n / cols), gap = 0.18, h = Math.min((BH - gap * (rows - 1)) / rows, (BW - gap * (cols - 1)) / cols / 0.8, 2.3);
    if (!best || h > best.h + 1e-6) best = { cols, rows, h, w: h * 0.8, gap }; } return best; };
  const backDraw = (c, W, H) => { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#a78bfa"); g.addColorStop(1, "#7c3aed"); c.fillStyle = g; rr(c, 0, 0, W, H, W * 0.12); c.fill();
    c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = W * 0.04; rr(c, W * 0.09, H * 0.07, W * 0.82, H * 0.86, W * 0.08); c.stroke(); K.txt(c, "?", W / 2, H * 0.55, H * 0.42, "#ffffff"); };
  const mkCard = (e, w, h) => {
    const piv = new T.Group(), m = K.own("#8b5cf6", { r: 0.5, vc: true }), d = 0.14;
    const slab = new T.Mesh(K.toyGeo(w, h, d, Math.min(w, h) * 0.12), m); slab.position.y = -h / 2; slab.castShadow = true; piv.add(slab);
    const back = K.card(w * 0.86, h * 0.88, backDraw, { ppu: 110 }); back.position.z = d / 2 + 0.006; piv.add(back);
    const front = K.card(w * 0.86, h * 0.88, (c, W, H) => { c.fillStyle = "#fffdf6"; rr(c, 0, 0, W, H, W * 0.12); c.fill(); K.emoji(c, e, W / 2, H / 2, Math.min(W, H) * 0.74); }, { ppu: 140 });
    front.position.z = -d / 2 - 0.006; front.rotation.y = Math.PI; piv.add(front);
    Object.assign(piv.userData, { m, e, up: false, done: false }); return piv;
  };
  const flipTo = (cd, up, inst) => { cd.userData.up = up; const a = cd.rotation.y, b = up ? Math.PI : 0, z0 = cd.userData.z0;
    if (inst) { cd.rotation.y = b; cd.position.z = z0; return; } K.tween(0.32, (q) => { cd.rotation.y = lerp(a, b, ease(q)); cd.position.z = z0 + Math.sin(Math.PI * q) * 0.45; }); sfx("tap"); };
  const setDone = (cd, on) => { cd.userData.done = on; cd.userData.m.color.copy(X.col(on ? "#86efac" : "#8b5cf6")); };
  const mkBoard = (lay, run) => {
    if (bd) K.trash(bd.g); const g = new T.Group(); X.g.add(g);
    const L0 = layout(lay.length), pos = gridPos(lay.length, L0.cols, L0.w, L0.h, L0.gap, { y: BY + L0.h / 2, z: 0 });
    const bw = L0.cols * (L0.w + L0.gap) + 0.4, bh = L0.rows * (L0.h + L0.gap) + 0.3;
    const back = new T.Mesh(K.toyGeo(bw, bh, 0.25, 0.2), K.m("#fde7c3", { r: 0.85, vc: true })); back.position.set(0, BY - L0.gap - 0.1, -0.45); g.add(back);
    const cards = lay.map((e, k) => { const cd = mkCard(e, L0.w, L0.h); cd.position.set(...pos[k]); cd.userData.z0 = pos[k][2]; cd.userData.k = k; g.add(cd); popIn(K, cd, k * 0.4); X.tag(cd, "Карт " + (k + 1), () => M.flip(k)); return cd; });
    bd = { g, cards, lay: lay.join(","), run, found: new Set(), open: [], moves: 0, miss: 0, lock: false, tok: 0 };
  };
  const closeOpen = (inst) => { if (!bd) return; bd.tok++; bd.open.forEach((cd) => { if (!cd.userData.done) flipTo(cd, false, inst); }); bd.open = []; bd.lock = false; };
  const markFound = (e, inst) => { bd.cards.filter((cd) => cd.userData.e === e).forEach((cd) => { flipTo(cd, true, inst); setDone(cd, true); }); bd.found.add(e); };
  const P_ = () => (bd ? bd.cards.length / 2 : 0);
  const M = {
    key: "iq.memory", levels: 4, path,
    lvName: (n) => n + "-р үе · " + MEMP[n - 1] + " хос",
    title: "Санах ойн хос карт",
    goal: "Хоёр картыг ээлжлэн эргүүлж <b>ижил зурагтай хосыг</b> олно. Хос таарахгүй бол картууд буцаж эргэнэ — хаана юу байсныг санаарай!",
    steps: ["Нэг картыг дарж эргүүл", "Хоёр дахь картыг дар — ижил бол хос олдлоо", "Таараагүй бол зургуудыг нь санаж ав", "Бүх хосыг олж үеэ давна (цөөн нүүдэл — олон од)"],
    theory: "<b>Ажлын санах ой (working memory)</b> — гүйцэтгэх чиг үүргийн (executive functions) гурван тулгуурын нэг: ажлын санах ой, өөрийгөө хянах, уян хатан сэтгэлгээ. Картын байрлалыг санах нь анхаарал төвлөрүүлэх, дүрслэн санах чадварыг хөгжүүлнэ. Үе бүрд хос нэмэгдэнэ (4 → 6 → 8 → 10). Од нүүдлээр: таараагүй оролдлого хосын тооноос 2-оос илүүгүй бол 3 од.",
    gen(lv) { const P1 = MEMP[lv - 1], es = pickN(MEM_E, P1), lay = shuffle([...es, ...es]); return Array.from({ length: P1 / MEMK(P1) }, (_, k) => ({ cards: lay, k })); },
    check(tk, lv) {
      const P1 = MEMP[lv - 1]; if (!chk.obj(tk) || !chk.arr(tk.cards, 2 * P1, 2 * P1, (e) => MEM_E.includes(e)) || !chk.int(tk.k, 0, P1 / MEMK(P1) - 1)) return null;
      const cnt = {}; tk.cards.forEach((e) => { cnt[e] = (cnt[e] || 0) + 1; }); if (Object.values(cnt).some((v) => v !== 2)) return null;
      return { cards: tk.cards.slice(), k: tk.k };
    },
    label: (tk) => "Хос " + (tk.k + 1),
    build(tk, S) {
      const lay = S.tasks[0].cards; if (!bd || bd.run !== S.run || bd.lay !== lay.join(",")) mkBoard(lay, S.run);
      closeOpen(true);
      // алгассан эсвэл сэргээсэн: олсон хосын тоо = даалгаврын дугаар
      while (bd.found.size < S.i * MEMK(P_())) { const cd = bd.cards.find((c) => !bd.found.has(c.userData.e)); if (!cd) break; markFound(cd.userData.e, true); }
      G.pony.look([0, BY + 2, 0]); sayFirst(K, S, SAY);
    },
    flip(k) {
      if (!bd || !G.play() || bd.lock) return; const cd = bd.cards[k]; if (!cd || cd.userData.done || cd.userData.up) return;
      flipTo(cd, true); bd.open.push(cd); X.step(0);
      if (bd.open.length < 2) return;
      const [a, b] = bd.open; bd.moves++;
      if (a.userData.e === b.userData.e) {
        bd.open = []; [a, b].forEach((c) => setDone(c, true)); bd.found.add(a.userData.e);
        K.later(0.3, () => [a, b].forEach((c) => K.fx.sparkle(c.position, 10)));
        X.note(`🎉 Хос олдлоо! Нүүдэл: ${bd.moves}`); tone([[660, 0.08], [880, 0.12]]); if (bd.found.size % MEMK(P_())) { X.sync(); return; } G.ok("Хос " + bd.found.size, EM[a.userData.e].n, 1.1, b); return;
      }
      bd.lock = true; bd.miss++; const P1 = P_(); if (bd.miss > P1 && (bd.miss - P1) % 2 === 1) G.S.errs++; // нүүдэл олон бол од цөөрнө
      sfx("boop"); X.note(`Таарсангүй — санаарай 👀 Нүүдэл: ${bd.moves}`);
      const my = bd, tok = bd.tok; K.tween(1.0, () => {}, () => { if (bd !== my || my.tok !== tok) return; [a, b].forEach((c) => { if (!c.userData.done) flipTo(c, false); }); my.open = []; my.lock = false; });
    },
    say: () => SAY,
    cue: () => SAY,
    hint(n) {
      if (!bd) return;
      if (n === 1) { X.note("💡 Нээсэн картуудаа санаж байгаарай — ижил хоёрыг ол"); return; }
      const cd = bd.cards.find((c) => !c.userData.done && !c.userData.up) || bd.cards.find((c) => !c.userData.done); if (!cd) return;
      const pr = bd.cards.filter((c) => c.userData.e === cd.userData.e); pr.forEach((c) => { K.glow(c, true); K.bounce(c, 0.3); });
      const my = bd; K.tween(1.6, () => {}, () => { if (bd === my) pr.forEach((c) => K.glow(c, false)); });
    },
    solve() { for (let g = 0; g < 2 && bd && G.play(); g++) M.solveStep(); },
    solveStep() { if (!bd) return; closeOpen(true); const cd = bd.cards.find((c) => !c.userData.done); if (!cd) return; bd.cards.filter((c) => c.userData.e === cd.userData.e).forEach((c) => M.flip(c.userData.k)); },
    keys: () => (bd ? bd.cards.filter((c) => !c.userData.done) : []),
    reads: () => [["Нүүдэл", String(bd ? bd.moves : 0)]],
    finish() { if (bd) bd.cards.forEach((c) => { if (!c.userData.up) flipTo(c, true); }); },
    snap: () => (bd ? { found: [...bd.found], moves: bd.moves, miss: bd.miss } : null),
    // хамтрагч / дэлгэц эргэлт: олсон хосууд (тоо нь даалгаврын дугаартай тэнцүү) ба нүүдлийг сэргээнэ
    load(st) {
      if (!bd || !chk.obj(st)) return;
      const lay = bd.cards.map((c) => c.userData.e);
      if (chk.arr(st.found, 0, P_(), (e) => isE(e) && lay.includes(e)) && chk.uniq(st.found) && st.found.length >= G.S.i * MEMK(P_()) && st.found.length < (G.S.i + 1) * MEMK(P_())) {
        bd.cards.forEach((c) => { setDone(c, false); flipTo(c, false, true); }); bd.found.clear(); st.found.forEach((e) => markFound(e, true));
      }
      if (chk.int(st.moves, 0, 999)) bd.moves = st.moves; if (chk.int(st.miss, 0, 999)) bd.miss = st.miss;
    },
  };
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= shadow — Сүүдрийг таах ======================= */
const SHD = {
  a: ["🐘", "🐢", "🦋", "🐌", "🚲", "✈️", "☂️", "🔑", "🎸", "🍌", "✂️", "🐬", "⚓", "🎈"],
  f: ["🍎", "🍐", "🍌", "🍇", "🍓", "🍒", "🍉", "🍋", "🍍"],
  an: ["🐕", "🐈", "🐇", "🐿️", "🐎", "🐄", "🐖", "🐑", "🐐", "🐓", "🐁", "🐒", "🐫"],
};
const SHD_LV = [{ pool: ["a"], n: 3, rev: 0 }, { pool: ["f", "an"], n: 4, rev: 0 }, { pool: ["a"], n: 3, rev: 1 }, { pool: ["an", "f"], n: 4, rev: 1 }];
P.shadow = (X, sub, K) => {
  const T = X.T, P0 = K.P, path = base(K, { mood: "gold" });
  let t = null, opts = [], scr = null;
  const sayOf = (tk) => (tk && tk.rev ? "Энэ биетийн сүүдрийг олоорой." : "Энэ сүүдэр хэнийх вэ?");
  // гэрэл (дэнлүү) — дэлгэцийн хажууд
  const LX = P0 ? -2.6 : -3.4, LY = P0 ? 4.4 : 2.2;
  X.add(X.cyl(0.1, 0.12, LY + 0.9, K.m("#64748b", { r: 0.5 })), LX, 0, -1.2);
  const lamp = new T.Mesh(new T.ConeGeometry(0.42, 0.6, 20, 1, true), K.m("#facc15", { r: 0.4, side: 2 })); lamp.rotation.z = HP + 0.3; X.add(lamp, LX, LY + 0.95, -1.2);
  X.add(X.sphere(0.2, K.m("#fff7c2", { basic: true })), LX + 0.14, LY + 1.0, -1.2);
  const wall = (c, W, H) => { const g = c.createRadialGradient(W * 0.35, H * 0.4, 10, W / 2, H / 2, W * 0.7); g.addColorStop(0, "#fffbe8"); g.addColorStop(1, "#f6e3b4"); c.fillStyle = g; c.fillRect(0, 0, W, H); };
  const M = {
    key: "iq.shadow", levels: 4, path,
    lvName: (n) => n + "-р үе · " + ["сүүдэр → биет", "төстэй сүүдэр", "биет → сүүдэр", "төстэй биет → сүүдэр"][n - 1],
    title: "Сүүдрийг таах",
    goal: "Дэлгэц дээрх <b>сүүдрийн хэлбэрийг</b> хараад аль биетийнх болохыг олно. 3–4-р үед эсрэгээр: биетийг хараад сүүдрийг нь олно.",
    steps: ["Сүүдрийн хэлбэрийг сайн хар — чих, сүүл, хөл", "Доорх зургуудаас хэлбэр нь таарахыг ол", "Зөв бол сүүдэр өнгөтэй болно", "5 сүүдэр таагаад үеэ давна"],
    theory: "<b>Дүрс ялгах (visual discrimination) ба хэлбэр таних.</b> Өнгө, нарийн хэсэггүй зөвхөн гадна хүрээгээр нь таних нь үсгийн хэлбэр ялгах, уншиж сурахад чухал суурь чадвар. Үе 1 — ялгаатай хэлбэрүүд, үе 2 — төстэй (жимс, амьтан), үе 3–4 — эсрэгээр: биетээс сүүдрийг нь олно. Хүүхдээр сүүдрийн хүрээг агаарт хуруугаараа дагуулж зуруулаарай.<br><small>Гараас 1–4 товчоор ч сонгож болно.</small>",
    gen(lv) { const C = SHD_LV[lv - 1]; return Array.from({ length: 5 }, (_, i) => { const p = C.pool[i % C.pool.length], os = pickN(SHD[p], C.n); return { e: os[0], opts: shuffle(os), rev: C.rev, p }; }); },
    check(tk, lv) {
      const C = SHD_LV[lv - 1]; if (!chk.obj(tk) || tk.rev !== C.rev || !C.pool.includes(tk.p)) return null;
      if (!chk.arr(tk.opts, C.n, C.n, (e) => SHD[tk.p].includes(e)) || !chk.uniq(tk.opts) || !tk.opts.includes(tk.e)) return null;
      return { e: tk.e, opts: tk.opts.slice(), rev: tk.rev, p: tk.p };
    },
    label: (tk) => EM[tk.e].n,
    build(tk, S) {
      t = tk; const SW = P0 ? 3.3 : 3.8, SH = P0 ? 2.9 : 3.0, sy = P0 ? 4.6 : 2.0;
      scr = tile(K, (c, W, H) => { wall(c, W, H); if (tk.rev) K.emoji(c, tk.e, W / 2, H * 0.52, H * 0.74); else drawSil(K, c, tk.e, W / 2, H * 0.52, H * 0.74); }, { w: SW, h: SH, c: "#7c5c3b", d: 0.3, ppu: 150 });
      scr.position.set(0, sy, -1.2); K.tg.add(scr); popIn(K, scr); X.tag(scr, sayOf(tk), () => { K.bounce(scr, 0.2); K.say(sayOf(tk)); });
      const leg = plat(K, 0.3, sy, 0.3, "#7c5c3b"); leg.position.set(0, 0, -1.25); K.tg.add(leg);
      const n = tk.opts.length, ow = P0 ? (n > 3 ? 1.42 : 1.75) : 1.95, og = P0 ? 0.18 : 0.5, oy = P0 ? 1.3 : 0.7, oz = P0 ? 1.2 : 1.6;
      const pl = plat(K, n * (ow + og) + 0.3, oy, ow * 0.8, "#fcd9a8"); pl.position.set(0, 0, oz - 0.1); K.tg.add(pl);
      const pos = gridPos(n, 4, ow, ow, og, { y: oy, z: oz });
      opts = tk.opts.map((e, k) => { const b = tile(K, (c, W, H) => { if (tk.rev) { wall(c, W, H); drawSil(K, c, e, W / 2, H / 2, H * 0.74); } else K.emoji(c, e, W / 2, H / 2, H * 0.74); }, { w: ow, c: K.toyCol(k + 2) });
        b.position.set(...pos[k]); K.tg.add(b); popIn(K, b, k + 1); X.tag(b, tk.rev ? "Сүүдэр " + (k + 1) : EM[e].n, () => M.pick(k)); return b; });
      G.pony.look(scr.position); sayFirst(K, S, sayOf(tk));
    },
    pick(k) {
      if (!t) return; const b = opts[k]; if (!b) return;
      if (t.opts[k] !== t.e) { G.bad(b, "Хэлбэрийг нь сайн хараарай — чих, сүүл, хөл нь таарч байна уу? 👀"); return; }
      if (!G.play()) return;
      K.glow(b, true); K.bounce(b, 0.6); const e = t.e;
      // зөв бол дэлгэц дээр сүүдэр ба биет давхцан харагдана
      scr.userData.draw((c, W, H) => { wall(c, W, H); drawSil(K, c, e, W / 2 + H * 0.05, H * 0.55, H * 0.74, "rgba(43,35,66,.55)"); K.emoji(c, e, W / 2, H * 0.52, H * 0.74); });
      K.bounce(scr, 0.25); K.later(0.4, () => K.say(EM[e].n));
      G.ok(EM[e].n, t.rev ? "сүүдэр ✓" : "✓", 1.9, b);
    },
    say: () => sayOf(t),
    cue: () => sayOf(t),
    hint(n) {
      if (!t) return;
      if (n === 1) { X.note("💡 Сүүдрийн хүрээг хуруугаараа агаарт дагуулж зураад үз"); K.bounce(scr, 0.25); return; }
      const k = t.opts.indexOf(t.e); K.glow(opts[k], true); K.bounce(opts[k], 0.4);
    },
    solve() { if (t) M.pick(t.opts.indexOf(t.e)); },
    keys: () => opts,
  };
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= sort — Ангилах (өнгө, дүрс, төрөл, хоёр шинж) ======================= */
const SORT_M = ["c", "s", "k", "cs"], SORT_CATS = ["animal", "fruit", "vehicle", "clothes"];
function sortTask(lv, i) {
  const m = SORT_M[lv - 1], items = []; let bins;
  if (m === "c") { bins = pickN(CK, i < 3 ? 2 : 3); for (let k = 0; k < 6; k++) items.push(sc(one(SK), bins[k % bins.length])); }
  else if (m === "s") { bins = pickN(SK, i < 3 ? 2 : 3); for (let k = 0; k < 6; k++) items.push(sc(bins[k % bins.length], one(CK))); }
  else if (m === "k") { bins = pickN(SORT_CATS, i < 2 ? 2 : 3); const per = 6 / bins.length; bins.forEach((b) => items.push(...pickN(CAT[b].list, per))); }
  else { const [s1, s2] = pickN(SK, 2), [c1, c2] = pickN(CK, 2); bins = shuffle([s1 + "." + c1, s1 + "." + c2, s2 + "." + c1]); bins.forEach((b) => { const [s, c] = b.split("."); items.push(sc(s, c), sc(s, c)); }); }
  return { m, bins, items: shuffle(items) };
}
const binOf = (m, code) => { const p = parse(code); if (!p) return null; if (m === "k") return p.t === "e" ? EM[p.e].k : null; if (p.t !== "s") return null; return m === "c" ? p.c : m === "s" ? p.s : p.s + "." + p.c; };
const binValid = (m, b) => { if (typeof b !== "string") return false; if (m === "c") return has(COL, b); if (m === "s") return has(SHP, b); if (m === "k") return SORT_CATS.includes(b); const [s, c, x] = b.split("."); return x === undefined && has(SHP, s) && has(COL, c); };
const binName = (m, b) => (m === "c" ? COL[b][1] : m === "s" ? SHP[b] : m === "k" ? CAT[b].n : COL[b.split(".")[1]][1] + " " + SHP[b.split(".")[0]]);
P.sort = (X, sub, K) => {
  const T = X.T, P0 = K.P, path = base(K, { mood: "mint" });
  let t = null, items = [], bins = [], sel = -1, drag = null, placed = [], cnt = [];
  const BY = P0 ? 4.5 : 1.0, BZ = P0 ? -1.4 : -1.2;
  { const sh = plat(K, P0 ? 7.0 : 12.6, BY, 2.0, PAL.wood); sh.position.set(0, 0, BZ - 0.1); X.g.add(sh); } // сагсны тавиур (урд эгнээний биет сагсыг хаахгүй)
  const sayOf = () => (t ? { c: "Биетүүдийг өнгөөр нь сагсанд ангилаарай.", s: "Биетүүдийг дүрсээр нь сагсанд ангилаарай.", k: "Биетүүдийг төрлөөр нь сагсанд ангилаарай.", cs: "Өнгө, дүрс хоёуланг нь хараад зөв сагсанд хийгээрэй." }[t.m] : "");
  const lblDraw = (m, b) => (c, W, H) => {
    const ix = W * 0.5, iy = H * 0.36, isz = H * 0.5;
    if (m === "c") { c.fillStyle = COL[b][0]; c.beginPath(); c.arc(ix, iy, isz * 0.5, 0, TAU); c.fill(); c.strokeStyle = shade(COL[b][0], -0.3); c.lineWidth = 4; c.stroke(); }
    else if (m === "s") drawShape(c, b, "#94a3b8", ix, iy, isz * 0.45);
    else if (m === "k") K.emoji(c, CAT[b].ic, ix, iy, isz);
    else { const [s, cc] = b.split("."); drawShape(c, s, COL[cc][0], ix, iy, isz * 0.45); }
    K.txt(c, binName(m, b), W / 2, H * 0.8, H * 0.24, "#7a3f14", "center", 800, W * 0.92);
  };
  const lift = (k, on) => { const o = items[k]; if (!o || o.userData.used) return; K.glow(o, on); const h = o.userData.home; K.fly(o, [h[0], h[1] + (on ? 0.45 : 0), h[2] + (on ? 0.3 : 0)], 0.2, 0.1); };
  const select = (k) => { if (sel >= 0 && sel !== k) lift(sel, false); sel = k; if (k >= 0) { lift(k, true); sfx("tap"); } };
  const place = (k, b, inst) => {
    const o = items[k], bg = bins[b], n = cnt[b]++; o.userData.used = true; K.glow(o, false); placed.push(k); if (sel === k) sel = -1;
    const to = [bg.position.x + ((n % 3) - 1) * 0.32, bg.position.y + 0.35 + Math.floor(n / 3) * 0.3, bg.position.z + (n % 2 ? 0.12 : -0.12)];
    if (inst) { o.position.set(...to); o.scale.setScalar(0.42); } else { K.fly(o, to, 0.5, 1.6); const s0 = o.scale.x; K.tween(0.5, (q) => o.scale.setScalar(lerp(s0, 0.42, q))); }
  };
  const rc = new T.Raycaster(), pl = new T.Plane(new T.Vector3(0, 0, 1), 0), v = new T.Vector3();
  const hitBin = (ray) => { rc.ray.copy(ray); for (const h of rc.intersectObjects(bins, true)) for (let o = h.object; o; o = o.parent) { const i = bins.indexOf(o); if (i >= 0) return i; } return -1; };
  const M = {
    key: "iq.sort", levels: 4, path,
    lvName: (n) => n + "-р үе · " + ["өнгөөр", "дүрсээр", "төрлөөр", "өнгө ба дүрсээр"][n - 1],
    title: "Ангилах — өнгө, дүрс, төрөл",
    goal: "Биетийг дарж (эсвэл чирж) <b>тохирох сагсанд</b> хийнэ. Сагсны тэмдгийг хар: өнгө, дүрс, төрөл — сүүлийн үед өнгө, дүрс хоёуланг нь!",
    steps: ["Сагс бүрийн тэмдгийг хараад нэрлэ", "Биетээ дар — дээш өргөгдөнө", "Тохирох сагсаа дар (эсвэл биетээ сагс руу чир)", "Бүх биетийг ангилж даалгавраа дуусга"],
    theory: "<b>Ангилах ба уян хатан сэтгэлгээ (cognitive flexibility).</b> Нэг шинжээр (өнгө) ангилсны дараа өөр шинжээр (дүрс) дахин ангилах нь Dimensional Change Card Sort гэдэг гүйцэтгэх чиг үүргийн сонгодог даалгавартай төстэй — хуучин дүрмээ «түр мартаж» шинэ дүрэмд шилжих чадвар. Үе 3 — төрлөөр (амьтан, жимс, тээвэр, хувцас), үе 4 — хоёр шинжийг зэрэг: «улаан дугуй», «цэнхэр дугуй», «улаан гурвалжин».<br><small>Гараас: 1–6 биет, дараа нь 7–9 сагс.</small>",
    gen: (lv) => Array.from({ length: 5 }, (_, i) => sortTask(lv, i)),
    check(tk, lv) {
      const m = SORT_M[lv - 1]; if (!chk.obj(tk) || tk.m !== m || !chk.arr(tk.bins, 2, 3, (b) => binValid(m, b)) || !chk.uniq(tk.bins)) return null;
      if (!chk.arr(tk.items, 4, 6, (x) => tk.bins.includes(binOf(m, x)))) return null;
      if (!tk.bins.every((b) => tk.items.some((x) => binOf(m, x) === b))) return null;
      return { m, bins: tk.bins.slice(), items: tk.items.slice() };
    },
    label: (tk) => tk.bins.map((b) => binName(tk.m, b)).join(" / "),
    build(tk, S) {
      t = tk; sel = -1; drag = null; placed = []; cnt = tk.bins.map(() => 0);
      const nb = tk.bins.length, bx = P0 ? 2.2 : 3.8, bs = P0 ? 0.9 : 1;
      bins = tk.bins.map((b, k) => {
        const g = new T.Group(), colB = tk.m === "c" ? COL[b][0] : PAL.wood, body = X.cyl(0.85, 0.62, 0.8, K.m(colB, { r: 0.75, side: 2 }), { open: true, seg: 20 }); g.add(body);
        const bot = X.cyl(0.6, 0.6, 0.05, K.m(shade(colB, -0.2), { r: 0.8 })); g.add(bot);
        const rim = new T.Mesh(new T.TorusGeometry(0.85, 0.07, 8, 28), K.m(shade(colB, -0.25), { r: 0.6 })); rim.rotation.x = HP; rim.position.y = 0.8; g.add(rim);
        const sg = K.sign(lblDraw(tk.m, b), { w: 1.9, h: 1.15, post: 0.95 }); sg.g.position.set(0, 0, -0.75); g.add(sg.g);
        g.scale.setScalar(bs); g.position.set((k - (nb - 1) / 2) * bx, BY, BZ); K.tg.add(g); popIn(K, g, k, bs);
        X.tag(g, "Сагс: " + binName(tk.m, b), () => M.drop(k)); return g; });
      const n = tk.items.length, w = P0 ? 1.3 : 1.35, gap = P0 ? 0.35 : 0.42, cols = P0 ? 3 : n;
      const pos = gridPos(n, cols, w, w, gap, { y: P0 ? 1.0 : 0.3, z: P0 ? 1.8 : 2.0, rgap: 0.3, dz: 1.0 });
      if (P0) rowPlats(K, pos, cols * (w + gap) + 0.3, 0.9, "#fde7c3");
      items = tk.items.map((code, k) => { const b = tile(K, (c, W, H) => drawItem(K, c, code, W / 2, H / 2, Math.min(W, H)), { w, c: "#ffe2a3", d: 0.36 });
        b.position.set(...pos[k]); b.userData.home = pos[k]; K.tg.add(b); popIn(K, b, k + nb); X.tag(b, nameOf(code), () => M.item(k)); return b; });
      G.pony.look([0, 1.5, BZ]); sayFirst(K, S, sayOf());
    },
    item(k) { if (!t || !G.play()) return; const o = items[k]; if (!o || o.userData.used) return; select(sel === k ? -1 : k); if (sel < 0) lift(k, false); },
    drop(b) {
      if (!t || !G.play()) return; const bg = bins[b]; if (!bg) return;
      if (sel < 0) { K.bounce(bg, 0.2); X.note("Эхлээд биетээ дараарай 👆"); return; }
      const k = sel, o = items[k];
      if (binOf(t.m, t.items[k]) !== t.bins[b]) { lift(k, false); sel = -1; G.bad(o, { c: "Өнгийг нь хараарай — сагсны өнгөтэй адил уу? 🎨", s: "Дүрсийг нь хараарай — сагсны тэмдэгтэй адил уу? 🔺", k: "Энэ аль төрлийнх вэ? Дахин бодоорой 🤔", cs: "Өнгө, дүрс хоёуланг нь шалгаарай 🔍" }[t.m]); return; }
      place(k, b); tone([[600 + placed.length * 70, 0.1]]); K.bounce(bg, 0.15); X.step(0);
      if (placed.length >= items.length) G.ok(M.label(t), "✓ " + items.length, 1.5, bg); else X.sync();
    },
    // чирэх: биет дээр дарвал (pick-ийн оронд) энд удирдана — хөдөлгөөнгүй бол товшилт (сонгох)
    pointer(ph, info) {
      if (!t) return;
      if (ph === "down") { const o = info.obj, k = items.indexOf(o); if (k < 0 || o.userData.used || !G.play()) { drag = null; return; } drag = { k, o, x0: info.x, y0: info.y, moved: false }; return true; }
      if (ph === "move" && drag && info.down) {
        if (!drag.moved && Math.hypot(info.x - drag.x0, info.y - drag.y0) > 0.03) { drag.moved = true; select(drag.k); }
        if (drag.moved) { const h = drag.o.userData.home; pl.constant = -(h[2] + 0.6); if (info.ray.intersectPlane(pl, v)) drag.o.position.set(v.x, Math.max(0, v.y - 0.6), h[2] + 0.6); }
        return;
      }
      if (ph === "up" && drag) { const d = drag; drag = null; if (!d.moved) { M.item(d.k); return; } const b = hitBin(info.ray); if (b >= 0 && sel === d.k) M.drop(b); else if (!d.o.userData.used) lift(d.k, sel === d.k); }
    },
    say: () => sayOf(),
    cue: () => sayOf(),
    hint(n) {
      if (!t) return; const k = items.findIndex((o) => !o.userData.used); if (k < 0) return; const b = t.bins.indexOf(binOf(t.m, t.items[k]));
      if (n === 1) { X.note("💡 Сагсны тэмдэг рүү хараарай: " + M.label(t)); bins.forEach((g, i) => K.later(i * 0.3, () => K.bounce(g, 0.2))); return; }
      K.glow(items[k], true); K.bounce(bins[b], 0.3);
    },
    solve() { if (!t) return; for (let k = 0; k < items.length; k++) { if (items[k].userData.used) continue; select(k); M.drop(t.bins.indexOf(binOf(t.m, t.items[k]))); } },
    solveStep() { if (!t) return; const k = items.findIndex((o) => !o.userData.used); if (k < 0) return; select(k); M.drop(t.bins.indexOf(binOf(t.m, t.items[k]))); },
    keys: () => [...items.filter((o) => !o.userData.used), ...bins],
    snap: () => ({ placed: placed.slice() }),
    load(st) {
      if (!t || !chk.obj(st) || !chk.arr(st.placed, 1, items.length - 1, (k) => chk.int(k, 0, items.length - 1)) || !chk.uniq(st.placed)) return;
      st.placed.forEach((k) => { if (!items[k].userData.used) place(k, t.bins.indexOf(binOf(t.m, t.items[k])), true); });
    },
  };
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= maze — Лабиринт ======================= */
// хана: бит 1 — дээд (−z), 2 — баруун (+x), 4 — доод (+z), 8 — зүүн (−x). Чиглэл d: 0 дээш, 1 баруун, 2 доош, 3 зүүн
const DIRS = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
const MZ = [{ n: 5, d: [5, 9], ap: 0, plan: 0 }, { n: 7, d: [8, 14], ap: 1, plan: 0 }, { n: 9, d: [12, 22], ap: 1, plan: 0 }, { n: 5, d: [4, 7], ap: 0, plan: 1 }, { n: 6, d: [6, 9], ap: 0, plan: 1 }];
const MAXP = 12;
function mazeGen(n, loops) {
  const w = new Array(n * n).fill(15), seen = new Array(n * n).fill(false), st = [0]; seen[0] = true;
  while (st.length) {
    const c = st[st.length - 1], x = c % n, y = (c / n) | 0;
    const nb = shuffle([0, 1, 2, 3]).filter((d) => { const nx = x + DIRS[d][0], ny = y + DIRS[d][1]; return nx >= 0 && ny >= 0 && nx < n && ny < n && !seen[ny * n + nx]; });
    if (!nb.length) { st.pop(); continue; }
    const d = nb[0], nc = c + DIRS[d][0] + DIRS[d][1] * n; w[c] &= ~DIRS[d][2]; w[nc] &= ~DIRS[d][3]; seen[nc] = true; st.push(nc);
  }
  for (let k = 0, g = 0; k < loops && g < 300; g++) { const c = ri(n * n), x = c % n, y = (c / n) | 0, d = ri(4), nx = x + DIRS[d][0], ny = y + DIRS[d][1];
    if (nx < 0 || ny < 0 || nx >= n || ny >= n || !(w[c] & DIRS[d][2])) continue; w[c] &= ~DIRS[d][2]; w[ny * n + nx] &= ~DIRS[d][3]; k++; }
  return w;
}
const mzStep = (n, w, c, d) => { if (w[c] & DIRS[d][2]) return -1; const x = (c % n) + DIRS[d][0], y = ((c / n) | 0) + DIRS[d][1]; return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x; };
function bfs(n, w, s) {
  const N = n * n, dist = new Array(N).fill(-1), prev = new Array(N).fill(-1), pd = new Array(N).fill(-1), q = [s]; dist[s] = 0;
  for (let h = 0; h < q.length; h++) { const c = q[h]; for (let d = 0; d < 4; d++) { const m = mzStep(n, w, c, d); if (m >= 0 && dist[m] < 0) { dist[m] = dist[c] + 1; prev[m] = c; pd[m] = d; q.push(m); } } }
  return { dist, prev, pd };
}
const route = (n, w, a, b) => { if (a === b) return []; const r = bfs(n, w, a); if (r.dist[b] < 0) return null; const out = []; for (let c = b; c !== a; c = r.prev[c]) out.unshift(r.pd[c]); return out; };
function mazeTask(lv) {
  const C = MZ[lv - 1], n = C.n, w = mazeGen(n, n >= 7 ? Math.floor(n / 2) : 1);
  const s = one([0, n - 1, n * (n - 1), n * n - 1]), B = bfs(n, w, s);
  let cand = B.dist.map((d, i) => (d >= C.d[0] && d <= C.d[1] ? i : -1)).filter((i) => i >= 0);
  if (!cand.length) cand = [B.dist.indexOf(Math.max(...B.dist))];
  const g = one(cand); let a = -1;
  if (C.ap) { const onP = new Set([s]); for (let c = g; c !== s; c = B.prev[c]) onP.add(c); const off = B.dist.map((d, i) => i).filter((i) => !onP.has(i) && B.dist[i] >= 2 && B.dist[i] <= C.d[1]); a = off.length ? one(off) : -1; }
  return { n, w: w.map((v) => v.toString(16)).join(""), s, g, a, p: C.plan };
}
function mazeCheck(tk, lv) {
  const C = MZ[lv - 1], n = C.n, N = n * n;
  if (!chk.obj(tk) || tk.n !== n || tk.p !== C.plan || typeof tk.w !== "string" || tk.w.length !== N || !/^[0-9a-f]+$/.test(tk.w)) return null;
  const w = [...tk.w].map((h) => parseInt(h, 16));
  if (!chk.int(tk.s, 0, N - 1) || !chk.int(tk.g, 0, N - 1) || tk.s === tk.g) return null;
  if (C.ap ? !(tk.a === -1 || (chk.int(tk.a, 0, N - 1) && tk.a !== tk.s && tk.a !== tk.g)) : tk.a !== -1) return null;
  for (let c = 0; c < N; c++) for (let d = 0; d < 4; d++) {
    const x = (c % n) + DIRS[d][0], y = ((c / n) | 0) + DIRS[d][1], open = !(w[c] & DIRS[d][2]);
    if (x < 0 || y < 0 || x >= n || y >= n) { if (open) return null; } else if (open !== !(w[y * n + x] & DIRS[d][3])) return null;
  }
  if (bfs(n, w, tk.s).dist.some((d) => d < 0)) return null; // бүх нүд холбогдсон
  return { n, w: tk.w, s: tk.s, g: tk.g, a: tk.a, p: tk.p };
}
const ARC = ["#3b82f6", "#22c55e", "#f97316", "#ec4899"];
const drawArrow = (d, col) => (c, W, H) => {
  c.save(); c.translate(W / 2, H / 2); c.rotate(d * HP); const s = Math.min(W, H);
  c.beginPath(); c.moveTo(0, -s * 0.36); c.lineTo(s * 0.32, -s * 0.02); c.lineTo(s * 0.12, -s * 0.02); c.lineTo(s * 0.12, s * 0.34); c.lineTo(-s * 0.12, s * 0.34); c.lineTo(-s * 0.12, -s * 0.02); c.lineTo(-s * 0.32, -s * 0.02); c.closePath();
  c.fillStyle = col; c.fill(); c.lineJoin = "round"; c.lineWidth = s * 0.05; c.strokeStyle = shade(col, -0.35); c.stroke(); c.restore();
};
P.maze = (X, sub, K) => {
  const T = X.T, P0 = K.P, EL = 1.02;
  const SZ = P0 ? 6.0 : 6.8, MX = P0 ? 0 : -2.3, MZ0 = P0 ? -1.4 : 0.1;
  const path = [0, 1, 2, 3, 4, 5].map(() => [MX, 0, MZ0]); // Баатар лабиринтаар явна — зам (од) = зорилгын нүд (build бүрд шинэчилнэ)
  K.world({ mood: "mint", path, stones: false, flag: false, gers: 0 }); guardDecor(K);
  K.frame([0.4, 0, -0.2], 7.0, 4.3, { el: EL, p: [[0, 0, 0.05], 3.35, 5.75, EL] });
  const bm = new T.Mesh(K.toyGeo(SZ + 0.6, 0.32, SZ + 0.6, 0.2), K.m("#94a3d8", { r: 0.8, vc: true })); bm.position.set(MX, -0.31, MZ0); X.g.add(bm);
  // удирдлага: сум (хэвтээ — баруун талд, босоо — лабиринтын доор)
  const CX = P0 ? 0 : 4.85, CZ = P0 ? MZ0 + SZ / 2 + 2.0 : 0.5, TS = P0 ? 1.0 : 1.18, DS = P0 ? 1.08 : 1.3;
  const CPOS = [[0, -DS], [DS, 0], [0, DS], [-DS, 0]].map(([dx, dz]) => [CX + dx, 0, CZ + dz]);
  const GO = P0 ? [2.45, 0, CZ + DS] : [CX + 1.25, 0, CZ + 2.75], DEL = P0 ? [-2.45, 0, CZ + DS] : [CX - 1.25, 0, CZ + 2.75];
  const PS = P0 ? 0.46 : 0.52, PZ = MZ0 - SZ / 2 - 0.75, PX0 = MX - SZ / 2 + PS / 2;
  let t = null, w = null, cs = 1, pos = 0, got = true, prog = [], progT = [], arrows = [], goT = null, delT = null, goal = null, apple = null, running = false, moving = false, crumbs = [];
  const cellP = (c) => [MX + ((c % t.n) - (t.n - 1) / 2) * cs, 0, MZ0 + (((c / t.n) | 0) - (t.n - 1) / 2) * cs];
  const lean = (o) => { o.rotation.x = -EL * 0.85; return o; };
  const progTile = (d, k) => { const b = lean(tile(K, drawArrow(d, ARC[d]), { w: PS, d: 0.16, c: "#fff1cf", ppu: 120 })); b.position.set(PX0 + k * (PS + 0.06), 0.12, PZ); K.tg.add(b); return b; };
  const syncProg = () => { progT.forEach(K.trash); progT = prog.map((d, k) => progTile(d, k)); };
  const reset = () => { pos = t.s; got = t.a < 0; if (apple) { apple.visible = true; apple.scale.setScalar(1); } G.pony.set(cellP(pos)); };
  const clearCrumbs = () => { crumbs.forEach(K.trash); crumbs = []; };
  const toFinish = (from) => { const a = !got && t.a >= 0 ? route(t.n, w, from, t.a).concat(route(t.n, w, t.a, t.g)) : route(t.n, w, from, t.g); return a || []; };
  const win = () => { running = false; clearCrumbs(); K.glow(goal, true); G.ok(M.label(t), t.p ? prog.length + " алхам" : "✓", 1.6, goal); };
  // ирсэн нүдэнд: алим, од
  const arrive = () => {
    if (!got && pos === t.a) { got = true; const ap = apple; K.fly(ap, [ap.position.x, ap.position.y + 1.2, ap.position.z], 0.4, 0.2, () => { ap.visible = false; }); tone([[660, 0.08], [880, 0.12]]); K.fx.sparkle(ap.position, 14); X.note("🍎 Алим авлаа! Одоо ⭐ руу яваарай"); }
    if (pos === t.g) { if (!got) { X.note("🍎 Эхлээд алимаа аваарай!"); K.bounce(apple, 0.4); return false; } win(); return true; }
    return false;
  };
  const move = (d, done) => {
    const nx = mzStep(t.n, w, pos, d), gen = K.gen;
    if (nx < 0) { G.pony.oops(); K.bum(); done?.(false); return; }
    pos = nx; moving = true; sfx("tap");
    G.pony.goTo(cellP(nx), () => { moving = false; if (gen !== K.gen) return; const won = arrive(); done?.(true, won); });
  };
  const fail = (msg) => { running = false; G.bad(null, msg); const gen = K.gen; K.tween(1.1, () => {}, () => { if (gen === K.gen && !running) { reset(); progT.forEach((b) => K.glow(b, false)); } }); };
  const run = (i) => {
    if (!running || !G.play()) return;
    if (i >= prog.length) { fail("Баатар од хүртэл хүрсэнгүй — төлөвлөгөөгөө нэмээрэй ✏️"); return; }
    progT.forEach((b, k) => K.glow(b, k === i));
    move(prog[i], (ok, won) => { if (!ok) { fail("Хана мөргөлөө! " + (i + 1) + "-р сумаа засаарай 🧱"); return; } if (!won) run(i + 1); });
  };
  const showCrumbs = (from) => {
    clearCrumbs(); let c = from; const mat = K.m("#ffd75e", { r: 0.4, e: "#ffb400", ei: 0.6 });
    toFinish(from).forEach((d) => { c = mzStep(t.n, w, c, d); const s = X.sphere(Math.max(0.09, cs * 0.12), mat); s.position.set(...cellP(c)); s.position.y = 0.15; K.tg.add(s); crumbs.push(s); });
  };
  const sayOf = () => (!t ? "" : t.p ? "Замаа сумаар төлөвлөөд «Явах» товчийг дараарай." : !got ? "Эхлээд алимаа аваад, дараа нь од руу яваарай." : "Баатрыг од хүртэл сумаар хөтлөөрэй.");
  const M = {
    key: "iq.maze", levels: 5, path,
    lvName: (n) => n + "-р үе · " + ["5×5", "7×7 + алим", "9×9 + алим", "5×5 — төлөвлөх", "6×6 — төлөвлөх"][n - 1],
    title: "Лабиринт",
    goal: "Баатрыг том <b>сумаар</b> удирдаж ⭐ од хүртэл хүргэнэ (2–3-р үед эхлээд 🍎 алимаа ав). 4–5-р үед замаа <b>урьдчилан төлөвлөж</b> сумнуудаа дараалуулан тавиад «▶ Явах» дарна.",
    steps: ["Баатар хаана, од хаана байгааг ол", "Замаа нүдээрээ (хуруугаараа) дагаж үз", "Сумаар нэг нэг алхам хөтөл — эсвэл төлөвлөгөөгөө бүтнээр нь тавь", "▶ Явах — Баатар төлөвлөгөөгөөр чинь явна"],
    theory: "<b>Төлөвлөлт ба орон зайн чиг баримжаа.</b> Лабиринт нь урьдчилан бодох, алдаагаа засах (гүйцэтгэх чиг үүрэг), баруун-зүүн, дээш-доош чиглэлийг ойлгоход тусална. Үе 4–5-д замаа бүхэлд нь сумаар урьдчилан бичиж «Явах» дарна — энэ бол алгоритм, програмчлалын анхны алхам (дэлгэцгүй кодчилол). Хана мөргөвөл аль сум буруу байгааг олж засна.<br><small>Гараас: ← ↑ → ↓ сум, Enter — Явах, Backspace — сүүлийн сумыг арилгах.</small>",
    gen: (lv) => Array.from({ length: 5 }, () => mazeTask(lv)),
    check: (tk, lv) => mazeCheck(tk, lv),
    label: (tk) => tk.n + "×" + tk.n + (tk.p ? " · төлөвлөгөө" : ""),
    build(tk, S) {
      t = tk; w = [...tk.w].map((h) => parseInt(h, 16)); cs = SZ / tk.n; prog = []; progT = []; crumbs = []; running = false; moving = false; const n = tk.n;
      const fl = K.card(SZ, SZ, (c, W, H) => { const q = W / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { c.fillStyle = (x + y) % 2 ? "#eef2ff" : "#dfe6fb"; c.fillRect(x * q, y * q, q + 1, q + 1); }
        const sx = (tk.s % n + 0.5) * q, sy = (((tk.s / n) | 0) + 0.5) * q; c.fillStyle = "#86efac"; c.beginPath(); c.arc(sx, sy, q * 0.38, 0, TAU); c.fill(); }, { ppu: 50, lit: true });
      fl.rotation.x = -HP; fl.position.set(MX, 0.012, MZ0); K.tg.add(fl);
      const segs = []; for (let c = 0; c < n * n; c++) { const x = c % n, y = (c / n) | 0; if (w[c] & 1) segs.push([x, y - 0.5, 0]); if (w[c] & 8) segs.push([x - 0.5, y, 1]); if (x === n - 1 && w[c] & 2) segs.push([x + 0.5, y, 1]); if (y === n - 1 && w[c] & 4) segs.push([x, y + 0.5, 0]); }
      const th = Math.max(0.12, cs * 0.15), wh = clamp(cs * 0.42, 0.32, 0.55), im = new T.InstancedMesh(K.toyGeo(cs + th, wh, th, th * 0.45), K.m("#7c6cf0", { r: 0.6, vc: true }), segs.length);
      const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3(1, 1, 1);
      segs.forEach(([x, y, r], i) => { m4.compose(v3.set(MX + (x - (n - 1) / 2) * cs, 0, MZ0 + (y - (n - 1) / 2) * cs), q4.setFromEuler(e3.set(0, r ? HP : 0, 0)), s3); im.setMatrixAt(i, m4); });
      im.castShadow = true; im.raycast = () => {}; K.tg.add(im);
      const bs = clamp(cs * 0.78, 0.55, 1.05);
      goal = K.block("", { e: "⭐", w: bs, h: bs, d: bs * 0.3, c: "#ffd75e" }); goal.position.set(...cellP(tk.g)); goal.rotation.x = -0.55; K.tg.add(goal);
      const gy = goal.position.y; K.live(goal, (dt, tt) => { if (!goal.userData.bnc) goal.position.y = gy + 0.1 + Math.sin(tt * 2.4) * 0.08; goal.rotation.y = Math.sin(tt * 1.3) * 0.3; });
      X.tag(goal, "Од — зорилго", () => K.bounce(goal, 0.3));
      apple = null; if (tk.a >= 0) { apple = K.block("", { e: "🍎", w: bs * 0.85, h: bs * 0.85, d: bs * 0.25, c: "#ffb3b3" }); apple.position.set(...cellP(tk.a)); apple.rotation.x = -0.55; K.tg.add(apple); X.tag(apple, "Алим", () => K.bounce(apple, 0.3)); }
      const gp = cellP(tk.g); path.forEach((p) => { p[0] = gp[0]; p[1] = gp[1]; p[2] = gp[2]; });
      // Баатар нүдэндээ багтах хамгийн том хэмжээтэй (камер дээрээс харна); лабиринтын шал тэгш — чулууны өндөр (st.lift) хэрэггүй
      G.pony.g.scale.setScalar(clamp(cs * 0.85, 0.5, 1.25)); if (G.pony.st && G.pony.st.lift != null) G.pony.st.lift = 0; reset();
      arrows = [0, 1, 2, 3].map((d) => { const b = lean(tile(K, drawArrow(d, "#ffffff"), { w: TS, c: ARC[d], bg: ARC[d], d: 0.4 })); b.position.set(...CPOS[d]); K.tg.add(b); popIn(K, b, d);
        X.tag(b, ["Дээш", "Баруун", "Доош", "Зүүн"][d], () => M.dir(d)); return b; });
      goT = delT = null;
      if (tk.p) {
        goT = lean(tile(K, (c, W, H) => { K.txt(c, "▶", W / 2, H * 0.4, H * 0.42, "#ffffff"); K.txt(c, "Явах", W / 2, H * 0.8, H * 0.22, "#ffffff"); }, { w: TS, c: "#16a34a", bg: "#22c55e", d: 0.4 }));
        delT = lean(tile(K, (c, W, H) => { K.txt(c, "⌫", W / 2, H * 0.42, H * 0.46, "#7c2d12"); K.txt(c, "Арилгах", W / 2, H * 0.8, H * 0.18, "#7c2d12"); }, { w: TS, c: "#fdba74", bg: "#fed7aa", d: 0.4 }));
        goT.position.set(...GO); delT.position.set(...DEL); K.tg.add(goT, delT); popIn(K, goT, 4); popIn(K, delT, 5);
        X.tag(goT, "Явах", () => M.go()); X.tag(delT, "Сүүлийн сумыг арилгах", () => M.del());
        const strip = plat(K, MAXP * (PS + 0.06) + 0.3, 0.12, PS + 0.3, "#fde7c3"); strip.position.set(PX0 - PS / 2 - 0.15 + (MAXP * (PS + 0.06) + 0.3) / 2, 0, PZ); K.tg.add(strip);
      }
      G.pony.look(goal.position); sayFirst(K, S, sayOf());
    },
    dir(d) {
      if (!t || !G.play()) return; K.bounce(arrows[d], 0.15, 0.25);
      if (t.p) { if (running) return; if (prog.length >= MAXP) { X.note("Төлөвлөгөө дүүрлээ — «▶ Явах» дараарай"); return; } prog.push(d); progT.push(progTile(d, prog.length - 1)); popIn(K, progT[progT.length - 1]); tone([[520 + d * 80, 0.08, "triangle", 0.06]]); X.step(0); return; }
      if (moving) return; clearCrumbs(); move(d);
    },
    del() { if (!t || !t.p || running || !G.play() || !prog.length) return; prog.pop(); K.trash(progT.pop()); sfx("boop"); },
    go() {
      if (!t || !t.p || running || !G.play()) return;
      if (!prog.length) { X.note("Эхлээд сумнуудаар замаа төлөвлөөрэй ⬆️➡️"); K.bounce(arrows[0], 0.3); return; }
      clearCrumbs(); reset(); running = true; K.bounce(goT, 0.2); K.later(0.25, () => run(0));
    },
    say: () => sayOf(),
    cue: () => sayOf(),
    hint(n) {
      if (!t) return; const from = t.p ? t.s : pos;
      if (n === 1) { X.note(t.p ? "💡 Баатраас од хүртэлх замыг хуруугаараа дагаад, эргэх газар бүрт ямар сум хэрэгтэйг хэлээрэй" : "💡 Од хүртэлх замыг эхлээд нүдээрээ дагаад үзээрэй"); return; }
      showCrumbs(from); const r = toFinish(from); if (r.length) { const d = t.p ? r[Math.min(prog.length, r.length - 1)] : r[0]; K.glow(arrows[d], true); const a = arrows[d]; K.tween(1.6, () => {}, () => { if (a.parent) K.glow(a, false); }); }
    },
    solve() {
      if (!t || !G.play() || running) return;
      if (t.p) { prog = toFinish(t.s).slice(0, MAXP); syncProg(); M.go(); return; }
      const r = toFinish(pos); const step = (i) => { if (i >= r.length || !G.play()) return; move(r[i], (ok, won) => { if (ok && !won) step(i + 1); }); }; if (!moving) step(0);
    },
    solveStep() { if (!t || !G.play()) return; if (t.p) { M.solve(); return; } const r = toFinish(pos); if (r.length && !moving) move(r[0]); },
    keys: () => [...arrows, ...(goT ? [goT, delT] : [])],
    snap: () => ({ pos, got, prog: prog.slice() }),
    // хамтрагч / дэлгэц эргэлт: байрлал (зөвхөн шууд удирдах үед), алим, төлөвлөгөө
    load(st) {
      if (!t || !chk.obj(st)) return;
      if (t.p) { if (chk.arr(st.prog, 0, MAXP, (d) => chk.int(d, 0, 3))) { prog = st.prog.slice(); syncProg(); } return; }
      if (st.got === true && t.a >= 0) { got = true; if (apple) apple.visible = false; }
      if (chk.int(st.pos, 0, t.n * t.n - 1) && st.pos !== t.g) { pos = st.pos; G.pony.set(cellP(pos)); }
    },
  };
  const keyH = (e) => {
    if (!L.isOpen || e.ctrlKey || e.metaKey || e.altKey || !t) return; const a = document.activeElement;
    if (a && (/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) || a.isContentEditable || a.closest?.(".lab-side"))) return;
    if (document.querySelector(".abk-ov:not([hidden])")) return;
    const d = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key];
    if (d != null) { e.preventDefault(); M.dir(d); X.sync(); } else if (t.p && e.key === "Enter") { e.preventDefault(); M.go(); X.sync(); } else if (t.p && e.key === "Backspace") { e.preventDefault(); M.del(); X.sync(); }
  };
  addEventListener("keydown", keyH);
  M.dispose = () => removeEventListener("keydown", keyH);
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= seq — Үйл явдлын дараалал (assembler) ======================= */
// [id, "эможи тайлбар|…"] — тайлбар нэг дараалал дотроо давтагдахгүй; #brush — кит-ийн зурсан шүдний сойз
const SEQ = [
  [["seed", "🌰 үр|🌱 соёо|🌻 цэцэг"], ["chick", "🥚 өндөг|🐣 дэгдээхэй|🐔 тахиа"], ["bfly", "🥚 өндөг|🐛 авгалдай|🦋 эрвээхэй"], ["rain", "☁️ үүл|🌧️ бороо|🌈 солонго"],
    ["draw", "✏️ зурах|🖍️ будах|🖼️ зураг"], ["snow", "❄️ цас орох|⛄ цасан хүн|💧 хайлах"]],
  [["flower", "🌰 үр суулгах|💧 услах|🌱 соёолох|🌷 цэцэглэх"], ["grow", "👶 нярай|👦 хүү|👨 эр хүн|👴 өвөө"], ["snowman", "❄️ цас орох|⛄ цасан хүн|☀️ нар гарах|💧 хайлах"],
    ["school", "⏰ сэрэх|#brush шүд угаах|🎒 цүнх авах|🏫 сургууль"], ["egg", "🐔 тахиа|🥚 өндөг|🍳 шарах|🍽️ идэх"], ["tree", "🌰 үр|🌱 соёо|🌳 мод|🍎 алим"]],
  [["morning", "😴 унтах|⏰ сэрэх|#brush шүд угаах|🍳 өглөөний цай|🎒 сургууль руу"], ["evening", "🍽️ оройн хоол|🛁 усанд орох|#brush шүд угаах|📖 үлгэр унших|😴 унтах"],
    ["tree5", "🌰 үр|🌱 соёо|🌳 мод|🌸 цэцэглэх|🍎 алим"], ["cake", "🥚 өндөг|🥛 сүү нэмэх|🔥 жигнэх|🎂 бялуу|😋 идэх"],
    ["bfly5", "🥚 өндөг|🐛 авгалдай|🍃 навч идэх|💤 хүүхэлдэй|🦋 эрвээхэй"], ["day", "🌅 нар мандах|🏫 сургууль|⚽ тоглох|🍽️ оройн хоол|🌙 шөнө"]],
].map((lv) => lv.map(([id, s]) => ({ id, steps: splitE(s) })));
const seqFind = (lv, id) => SEQ[lv - 1].find((s) => s.id === id);
P.seq = (X, sub, K) => {
  const T = X.T, P0 = K.P, TH = P0 ? 4.6 : 4.4, TZ = P0 ? -3.3 : -3.6, SY = P0 ? 1.6 : 2.3;
  // үүр (хариулт) өндөр тавиур дээр — урд эгнээний зурагт картууд түүнийг хаахгүй; Баатар ард талын өндөр дэнж дээгүүр алхана
  const path = K.world({ mood: "day", terrace: { h: TH, z: TZ }, path: P0 ? pathP(TH, TZ, 4.6) : [-6.0, -3.6, -1.2, 1.2, 3.6, 6.0].map((x) => [x, TH, TZ]) }); guardDecor(K);
  K.frame([0, 2.9, 0.2], 7.6, 4.2, { p: [[0, 3.9, 0.4], 3.3, 4.6] });
  const SAY = "Юу эхэлж, юу дараа нь болох вэ? Зургуудыг дарааллаар нь өрөөрэй.";
  let t = null, sq = null, A = null, fin = null;
  const M = {
    key: "iq.seq", levels: 3, path, heroS: P0 ? 1.35 : 1.55,
    lvName: (n) => n + "-р үе · " + (n + 2) + " зураг",
    title: "Дараалал — юу эхэлж, юу дараа нь",
    goal: "Зургуудыг <b>үйл явдлын дарааллаар</b> (үр → соёо → цэцэг) эхнээс нь дарж өрнө. Өрсний дараа үлгэр шиг ярьж өгөөрэй!",
    steps: ["Зураг бүрийг хараад юу болж байгааг хэл", "Хамгийн эхэнд юу болдгийг олж дар", "Дараа нь юу болохыг бодож дараалуулан дар", "«Эхлээд…, дараа нь…, эцэст нь…» гэж яриарай"],
    theory: "<b>Дараалал ба учир шалтгаан (sequencing).</b> Үйл явдлыг цаг хугацааны дарааллаар өрөх нь «юунаас болж юу болдог» гэсэн учир шалтгааны сэтгэлгээ, үлгэр ярих, өдөр тутмын хэвшил (өглөө, орой) ойлгох суурь. Үе 1 — 3 зураг, үе 2 — 4, үе 3 — 5 зураг. Өрсний дараа «эхлээд…, дараа нь…, эцэст нь…» гэж хүүхдээр яриулаарай.<br><small>Гараас 1–5 товчоор ч дарж болно.</small>",
    gen: (lv) => pickN(SEQ[lv - 1], 5).map((s) => ({ id: s.id })),
    check: (tk, lv) => (chk.obj(tk) && typeof tk.id === "string" && seqFind(lv, tk.id) ? { id: tk.id } : null),
    label: (tk) => { const s = SEQ.flat().find((x) => x.id === tk.id); return s ? s.steps.map((x) => x[1]).join(" → ") : tk.id; },
    build(tk, S) {
      t = tk; sq = seqFind(S.lv, tk.id); const parts = sq.steps.map((x) => x[1]), emo = Object.fromEntries(sq.steps.map(([e, c]) => [c, e])), n = parts.length, cw = n >= 5 ? 1.95 : 2.15;
      fin = (b) => { if (G.ok(parts.join(" → "), "✓", 1.4 + n * 0.55, b)) { A.clap(0.55); K.later(0.3, () => K.say(parts.join(", "))); } };
      A = assembler(X, K, G, { parts, width: () => cw, h: cw, d: 0.4, slotY: SY, slotZ: -0.3, rowZ: 2.3, color: (k) => K.toyCol(k), px: 0.3, gap: 0.3, rgap: 0.45, tagName: (p) => p, onDone: (b) => fin(b) });
      A.pieces.forEach((b) => { const e = emo[b.userData.txt], cap = b.userData.txt;
        b.userData.face.userData.redraw((c, W, H) => { c.fillStyle = "#fffdf6"; rr(c, 0, 0, W, H, W * 0.14); c.fill(); K.emoji(c, e, W / 2, H * 0.42, H * 0.6); K.txt(c, cap, W / 2, H * 0.86, H * 0.15, "#4a3b5a", "center", 800, W * 0.92); }); });
      if (!P0) { const xs = A.slots.map((s) => s.position.x), sh = plat(K, Math.max(...xs) - Math.min(...xs) + cw + 0.8, A.slotY, 1.3, PAL.wood); sh.position.set(0, 0, -0.35); K.tg.add(sh); }
      // үүрний дугаар (1, 2, 3 …) — үүрний ард, дээр нь
      A.slots.forEach((s, k) => { const nb = K.card(0.5, 0.5, (c, W, H) => { c.fillStyle = "#8b5cf6"; c.beginPath(); c.arc(W / 2, H / 2, W * 0.46, 0, TAU); c.fill(); K.txt(c, String(k + 1), W / 2, H * 0.55, H * 0.62, "#ffffff"); }, { ppu: 120 });
        nb.position.set(s.position.x, A.slotY + 0.05, s.position.z - 0.75); nb.rotation.x = -0.25; K.tg.add(nb); });
      G.pony.look([0, 1.5, 0]); sayFirst(K, S, SAY);
    },
    say: () => SAY,
    cue: () => SAY,
    hint(n) { if (!A) return; if (n === 1) X.note("💡 Эхлээд юу болдог вэ? Дараа нь? — «" + sq.steps[A.placed][1] + "»"); A.hintNext(); },
    autoHint() { A?.hintNext(); },
    solve() { A?.solveAll(); },
    solveStep() { A?.solveStep(); },
    keys: () => A?.keys() || [],
    snap: () => ({ placed: A?.placed || 0 }),
    load(st) { if (!A || !chk.obj(st)) return; A.restore(st.placed); if (A.done) fin?.(); },
  };
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= rotate — Эргүүлсэн дүрс (mental rotation) ======================= */
// нүднүүд [x, y] (y доош): 0 L, 1 S, 2 T, 3 P, 4 F, 5 урт L, 6 N, 7 Y, 8 V, 9 U
const SHAPES = [[[0, 0], [0, 1], [0, 2], [1, 2]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]],
  [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]], [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]], [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3]], [[1, 0], [0, 1], [1, 1], [1, 2], [1, 3]],
  [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]]];
const CH3 = [0, 1, 3, 4, 5, 6, 7], CH4 = [0, 3, 4, 5, 6, 7]; // толин тусгал нь өөр (chiral) дүрсүүд; CH4 — эргэлтийн тэгш хэмгүй
const xform = (cells, m, r) => { let c = cells.map(([x, y]) => [m ? -x : x, y]); for (let i = 0; i < r; i++) c = c.map(([x, y]) => [-y, x]); return c; };
const canon = (c) => { const mx = Math.min(...c.map((p) => p[0])), my = Math.min(...c.map((p) => p[1])); return c.map(([x, y]) => x - mx + "," + (y - my)).sort().join(";"); };
const rotEq = (a, b) => [0, 1, 2, 3].some((r) => canon(xform(a, 0, r)) === canon(b));
const cellsOf = (o) => xform(SHAPES[o[0]], o[1], o[2]);
function rotTask(lv) {
  const tS = lv >= 3 ? one(lv === 4 ? CH4 : CH3) : ri(SHAPES.length), tr = ri(4), ans = [tS, 0, (tr + 1 + ri(3)) % 4], opts = [ans], want = lv === 1 ? 3 : 4;
  for (let g = 0; opts.length < want && g < 300; g++) {
    let sp;
    if (lv === 4 || (lv === 3 && opts.length === 1)) sp = [tS, 1, ri(4)];
    else { const s = ri(SHAPES.length); if (s === tS || (lv === 2 && SHAPES[s].length !== SHAPES[tS].length)) continue; sp = [s, ri(2), ri(4)]; }
    const c = cellsOf(sp); if (rotEq(SHAPES[tS], c) || opts.some((o) => canon(cellsOf(o)) === canon(c))) continue; opts.push(sp);
  }
  return { t: [tS, 0, tr], opts: shuffle(opts) };
}
P.rotate = (X, sub, K) => {
  const T = X.T, P0 = K.P, path = base(K, { mood: "mint" });
  const SAY = "Аль дүрс яг адилхан бэ? Толгойдоо эргүүлж бодоорой.";
  let t = null, opts = [], tg = null, ansK = -1;
  const mkShape = (cells, cs, col) => {
    const g = new T.Group(), xs = cells.map((p) => p[0]), ys = cells.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const geo = K.toyGeo(cs * 0.94, cs * 0.94, cs * 0.94, cs * 0.2), mat = K.m(col, { r: 0.45, vc: true });
    cells.forEach(([x, y]) => { const m = new T.Mesh(geo, mat); m.position.set((x - cx) * cs, -(y - cy) * cs - cs * 0.47, 0); m.castShadow = true; g.add(m); }); return g;
  };
  const SC = "#ff9f43";
  const M = {
    key: "iq.rotate", levels: 4, path,
    lvName: (n) => n + "-р үе · " + ["эргүүлсэн дүрс", "төстэй дүрсүүд", "толин тусгалыг ялга", "бүгд төстэй"][n - 1],
    title: "Эргүүлсэн дүрс — орон зайн сэтгэлгээ",
    goal: "Дээрх дүрсийг <b>эргүүлсэн</b> нь доорх аль нь вэ? Эргүүлсэн дүрс ижилдээ тооцогдоно, харин <b>толинд харсан шиг урвуу</b> дүрс — өөр!",
    steps: ["Дээрх дүрсийг сайн хар — хэдэн шоотой, хаашаа цухуйсан бэ", "Доорх дүрс бүрийг толгойдоо эргүүлж харьцуул", "Яг адилхан дүрсийг дар — эргэж тааралдана", "Толин тусгал шиг урвуу дүрснээс болгоомжил"],
    theory: "<b>Оюун дахь эргүүлэлт (mental rotation).</b> Дүрсийг толгойдоо эргүүлж харьцуулах нь орон зайн сэтгэлгээ — математик, инженерчлэлийн чадвартай нягт холбоотой (Shepard & Metzler). Үе 1–2: эргүүлсэн дүрсийг өөр дүрснүүдээс ялгана, үе 3–4: толин тусгал (урвуу) дүрсийг ялгана — эргүүлээд ч таарахгүй. Боломжтой бол хүүхдэд жинхэнэ шоо, тоглоомоор дүрсийг гартаа эргүүлж үзүүлээрэй.<br><small>Гараас 1–4 товчоор ч сонгож болно.</small>",
    gen: (lv) => Array.from({ length: 5 }, () => rotTask(lv)),
    check(tk, lv) {
      const spec = (o) => Array.isArray(o) && o.length === 3 && chk.int(o[0], 0, SHAPES.length - 1) && chk.int(o[1], 0, 1) && chk.int(o[2], 0, 3), n = lv === 1 ? 3 : 4;
      if (!chk.obj(tk) || !spec(tk.t) || tk.t[1] !== 0 || !chk.arr(tk.opts, n, n, spec)) return null;
      const cells = tk.opts.map(cellsOf); if (cells.filter((c) => rotEq(SHAPES[tk.t[0]], c)).length !== 1 || !chk.uniq(cells.map(canon))) return null;
      return { t: tk.t.slice(), opts: tk.opts.map((o) => o.slice()) };
    },
    label: (tk) => "Дүрс " + (tk.t[0] + 1),
    build(tk, S) {
      t = tk; const T0 = SHAPES[tk.t[0]]; ansK = tk.opts.findIndex((o) => rotEq(T0, cellsOf(o)));
      const n = tk.opts.length, ow = P0 ? 1.9 : 2.15, cs = (ow * 0.76) / 4, tw = P0 ? 2.4 : 2.6, ty = P0 ? 5.3 : 2.75;
      tg = tile(K, () => {}, { w: tw, c: "#c4b5fd", bg: "#f5f3ff" }); tg.position.set(0, ty, -0.9); K.tg.add(tg); popIn(K, tg);
      const ts = mkShape(cellsOf(tk.t), cs, SC); ts.position.set(0, tw / 2, 0.21 + cs * 0.5); tg.add(ts);
      const leg = plat(K, 0.4, ty, 0.4, "#a78bfa"); leg.position.set(0, 0, -0.95); K.tg.add(leg);
      const cols = P0 ? (n > 3 ? 2 : 3) : n, og = P0 ? 0.3 : 0.5, oy = P0 ? 0.5 : 0.7, oz = P0 ? 1.4 : 1.5;
      const pos = gridPos(n, cols, ow, ow, og, { y: oy, z: oz, rgap: 0.25, dz: 1.3 });
      rowPlats(K, pos, cols * (ow + og) + 0.3, 0.9, "#bbf7d0");
      opts = tk.opts.map((o, k) => { const b = tile(K, () => {}, { w: ow, c: K.toyCol(k + 1), bg: "#fffaf0" }); b.position.set(...pos[k]); K.tg.add(b);
        const sh = mkShape(cellsOf(o), cs, SC); sh.position.set(0, ow / 2, 0.21 + cs * 0.5); b.add(sh); b.userData.sh = sh; popIn(K, b, k + 1);
        X.tag(b, "Дүрс " + (k + 1), () => M.pick(k)); return b; });
      G.pony.look(tg.position); sayFirst(K, S, SAY);
    },
    pick(k) {
      if (!t) return; const b = opts[k]; if (!b) return;
      if (k !== ansK) { G.bad(b, t.opts[k][0] === t.t[0] && t.opts[k][1] ? "Энэ нь толинд харсан шиг урвуу байна — эргүүлээд ч таарахгүй 👀" : "Хэлбэр нь өөр байна — шоог нь тоолоод харьцуулаарай 👀"); return; }
      if (!G.play()) return;
      // зөв бол дүрс эргэж, дээрх дүрстэй яг ижил байрлалд орно
      const tc = canon(cellsOf(t.t)), oc = cellsOf(t.opts[k]); let r = 0; while (r < 4 && canon(xform(oc, 0, r)) !== tc) r++;
      const sh = b.userData.sh, a0 = sh.rotation.z, a1 = -(r % 4) * HP; K.tween(0.7, (q) => { sh.rotation.z = lerp(a0, a1, ease(q)); });
      K.glow(b, true); K.later(0.75, () => { K.bounce(b, 0.5); K.bounce(tg, 0.3); });
      G.ok(M.label(t), (r % 4 ? r * 90 + "° эргүүлсэн" : "ижил"), 2.0, b);
    },
    say: () => SAY,
    cue: () => SAY,
    hint(n) {
      if (!t) return;
      if (n === 1) { X.note("💡 Дүрсийг толгойдоо эргүүлж үзээрэй. Толинд харсан шиг урвуу дүрс — өөр!"); const sh = tg.children.find((c) => c.isGroup); if (sh) K.tween(1.2, (q) => { sh.rotation.z = Math.sin(q * Math.PI) * 0.5; }); return; }
      K.glow(opts[ansK], true); K.bounce(opts[ansK], 0.4);
    },
    solve() { if (t) M.pick(ansK); },
    keys: () => opts,
  };
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= simon — Баатрын гэрлийн тоглоом (дараалал санах) ======================= */
const SIM = [["#ef4444", "heart", "улаан", 392], ["#facc15", "star", "шар", 523.25], ["#22c55e", "triangle", "ногоон", 659.25], ["#3b82f6", "circle", "цэнхэр", 783.99]];
const SIM_L = [[2, 2, 3, 3, 3], [3, 3, 4, 4, 5], [4, 5, 5, 6, 6], [5, 6, 6, 7, 7]];
P.simon = (X, sub, K) => {
  const T = X.T, P0 = K.P, path = base(K, { mood: "lilac" });
  const SAY = "Гэрлийг сайн хараад, яг тэр дарааллаар нь дараарай.";
  let t = null, pads = [], phase = "watch", posI = 0, playId = 0, slow = false, sign = null;
  const padDraw = (k, lit) => (c, W, H) => { const [col, sh] = SIM[k]; c.fillStyle = lit ? shade(col, 0.55) : shade(col, -0.12); rr(c, 0, 0, W, H, W * 0.14); c.fill();
    if (lit) { const g = c.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, W * 0.6); g.addColorStop(0, "rgba(255,255,255,.95)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    drawShape(c, sh, lit ? col : "#ffffff", W / 2, H / 2, W * 0.26, !lit); };
  const lite = (k, dur) => { const p = pads[k]; if (!p) return; p.userData.draw(padDraw(k, true)); p.userData.m.emissiveIntensity = 0.6; p.userData.m.emissive.copy(X.col(SIM[k][0]));
    tone([[SIM[k][3], dur * 0.9, "triangle", 0.12]]); K.bounce(p, 0.16, 0.28); G.pony.look(p.position);
    K.tween(dur, () => {}, () => { if (!p.parent) return; p.userData.draw(padDraw(k, false)); p.userData.m.emissiveIntensity = 0; }); };
  const setSign = (s) => sign?.set((c, W, H) => K.txt(c, s, W / 2, H * 0.55, H * 0.5, "#7a3f14", "center", 800, W * 0.9));
  const play = () => {
    if (!t) return; const my = ++playId, st = slow ? 1.15 : 0.72, d = slow ? 0.62 : 0.42; slow = false; phase = "watch"; posI = 0; setSign("👀 Сайн хараарай!");
    t.q.forEach((k, i) => K.tween(0.5 + i * st, () => {}, () => { if (my === playId) lite(k, d); }));
    K.tween(0.5 + t.q.length * st + 0.15, () => {}, () => { if (my !== playId) return; phase = "input"; setSign("👆 Одоо чиний ээлж!"); G.pony.look([0, 1.5, 2]); });
  };
  const M = {
    key: "iq.simon", levels: 4, path,
    lvName: (n) => n + "-р үе · " + SIM_L[n - 1][0] + "–" + SIM_L[n - 1][4] + " гэрэл",
    title: "Баатрын гэрлийн тоглоом — дараалал санах",
    goal: "Өнгөт товчнууд ээлжлэн <b>гэрэлтэж дуугарна</b>. Сайн хараад, яг тэр <b>дарааллаар</b> нь дарна. Гэрлийн тоо аажмаар нэмэгдэнэ (2 → 7).",
    steps: ["«👀 Сайн хараарай» — гэрлүүдийг ажигла (өнгийг нь чанга хэлж болно)", "«👆 Чиний ээлж» гарахад яг тэр дарааллаар дар", "Андуурвал гэрэл дахин гарна — дахин оролд", "🔊 дарвал дарааллыг дахин үзүүлнэ"],
    theory: "<b>Дараалал санах (memory span) ба анхаарал.</b> Гэрэл, дууны дарааллыг санаж давтах нь ажлын санах ой, сонсох-харах анхаарлыг хөгжүүлнэ. 6 настай хүүхэд дунджаар 4–5 зүйлийн дараалал санадаг — урт нь 2-оос 7 хүртэл аажмаар нэмэгдэнэ. Өнгийг чанга нэрлэх («улаан, шар, улаан») нь санахад тусална. Товч бүр өөр дүрстэй тул өнгө ялгахад бэрхшээлтэй хүүхэд ч тоглоно.<br><small>Гараас 1–4 товчоор ч дарж болно.</small>",
    gen: (lv) => SIM_L[lv - 1].map((len) => { const q = []; while (q.length < len) { const k = ri(4); if (q.length >= 2 && q[q.length - 1] === k && q[q.length - 2] === k) continue; q.push(k); } return { q }; }),
    check(tk, lv) { const ls = SIM_L[lv - 1]; return chk.obj(tk) && chk.arr(tk.q, ls[0], ls[4], (v) => chk.int(v, 0, 3)) ? { q: tk.q.slice() } : null; },
    label: (tk) => tk.q.map((k) => SIM[k][2]).join("-"),
    build(tk, S) {
      t = tk; phase = "watch"; posI = 0; playId++;
      const w = P0 ? 2.35 : 2.5, gap = P0 ? 0.35 : 0.55, pos = gridPos(4, P0 ? 2 : 4, w, w, gap, { y: P0 ? 0.9 : 0.75, z: 0.6, rgap: 0.25, dz: 1.3 });
      rowPlats(K, pos, (P0 ? 2 : 4) * (w + gap) + 0.4, 1.0, "#e9d5ff");
      pads = SIM.map((s, k) => { const b = tile(K, padDraw(k, false), { w, c: s[0], bg: shade(s[0], -0.12), d: 0.5 }); b.position.set(...pos[k]); K.tg.add(b); popIn(K, b, k);
        X.tag(b, s[2], () => M.press(k)); return b; });
      sign = K.sign(() => {}, { w: P0 ? 5.2 : 5.4, h: 0.95, post: 0 }); sign.g.position.set(0, P0 ? 6.8 : 4.0, -0.6); K.tg.add(sign.g); setSign("👀 Сайн хараарай!");
      G.pony.look([0, 2, 0]); sayFirst(K, S, SAY); K.later(S.i === 0 ? 2.6 : 0.9, () => play());
    },
    press(k) {
      if (!t || !G.play()) return; const p = pads[k]; if (!p) return;
      if (phase !== "input") { K.bounce(p, 0.08, 0.2); return; }
      lite(k, 0.3);
      if (t.q[posI] !== k) { phase = "watch"; playId++; G.bad(p, "Өө, дараалал андуурлаа — дахин хараад давтъя 👀"); K.later(1.4, () => play()); return; }
      posI++; X.step(0);
      if (posI >= t.q.length) { phase = "done"; setSign("🎉 Мундаг!"); G.ok(M.label(t), t.q.length + " гэрэл", 1.5, p); }
    },
    say() { if (t && phase !== "done") { playId++; K.later(0.4, () => play()); } return SAY; },
    cue: () => SAY,
    hint(n) { if (!t || phase === "done") return; if (n === 1) X.note("💡 Өнгийг нь чанга хэлээд санаарай: «улаан, шар…»"); else X.note("💡 Одоо удаанаар үзүүлье 🐢"); slow = n > 1; playId++; K.later(0.5, () => play()); },
    autoHint() { slow = true; },
    solve() { if (!t || phase === "done") return; playId++; phase = "input"; for (let i = posI; i < t.q.length && phase === "input"; i++) M.press(t.q[i]); },
    keys: () => pads,
    finish() { playId++; },
    dispose() { playId++; },
  };
  const G = game(X, K, M);
  return G.inst;
};

/* ======================= бүртгэл ======================= */
L.sim("iq", (X, mode, sub) => { const f = P[mode] || P.pattern; return f(X, sub || "", kit(X)); });
})();
