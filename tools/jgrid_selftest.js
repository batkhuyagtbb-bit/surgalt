// Ухаалаг журналын хүснэгтийн сангийн (internal/httpapi/static/journal-grid.js) өөрийн шалгалт: node tools/jgrid_selftest.js
// parseNum, TSV (хашилт, CRLF, томьёоны хамгаалалт), статистик, тэгш өнцөгт, буцаах стек, идэвхтэй нүдний шилжилт.
const path = require("path"), assert = require("assert");
const G = require(path.join(__dirname, "..", "internal", "httpapi", "static", "journal-grid.js"));
let n = 0;
const eq = (a, b, msg) => { n++; assert.deepStrictEqual(a, b, msg); };

// parseNum
for (const [s, v] of [["85,5", 85.5], ["85.5", 85.5], ["85 %", 85], ["85%", 85], [" 85 ", 85], ["1 234,5", 1234.5], ["1 234.5", 1234.5], ["1,234.5", 1234.5],
  [".5", 0.5], ["7.", 7], ["0", 0], ["-3", -3], ["−3", -3], ["+4", 4], [12, 12],
  ["", null], [" ", null], ["abc", null], ["1e5", null], ["12a", null], ["1,2,3", null], ["--1", null], [null, null], [undefined, null], [NaN, null], [Infinity, null], ["Ч", null]])
  eq(G.parseNum(s), v, "parseNum " + JSON.stringify(s));

// fmtNum
eq(G.fmtNum(56.3), "56.3"); eq(G.fmtNum(70), "70"); eq(G.fmtNum(56.25), "56.25"); eq(G.fmtNum(56.256), "56.26"); eq(G.fmtNum(56.04, 1), "56"); eq(G.fmtNum(null), ""); eq(G.fmtNum(-0), "0");

// томьёоны хамгаалалт
eq(G.guard("=SUM(A1)"), "'=SUM(A1)"); eq(G.guard("+1"), "'+1"); eq(G.guard("-1"), "'-1"); eq(G.guard("@x"), "'@x"); eq(G.guard("\tx"), "'\tx"); eq(G.guard("\rx"), "'\rx");
eq(G.guard("|x"), "'|x"); eq(G.guard("＝1"), "'＝1"); eq(G.guard("＋1"), "'＋1"); eq(G.guard("－1"), "'－1"); eq(G.guard("＠x"), "'＠x");
eq(G.guard("Бат"), "Бат"); eq(G.guard(78), 78); eq(G.guard(-5), -5); eq(G.guard(""), ""); eq(G.guard(null), "");

// TSV: тоо түүхий (78, "78%" биш), текст хамгаалалттай, хашилт/таб/мөр шилжилттэй нүд хашилтад
eq(G.toTSV([[78, "Бат", "=1+1"], [0.5, 'a"b', "x\ty"], ["мөр\nхоёр", "", null]]), '78\tБат\t\'=1+1\n0.5\t"a""b"\t"x\ty"\n"мөр\nхоёр"\t\t');
// буцаж задлах (round-trip)
const src = [["Нэр", "Оноо", "Тайлбар"], ["Бат \"Баатар\"", "85,5", "мөр1\nмөр2"], ["Сараа", "", "таб\tтай"], ["", "", ""]];
eq(G.parseTSV(G.toTSV(src)), src, "round-trip");
eq(G.parseTSV("1\t2\r\n3\t4\r\n"), [["1", "2"], ["3", "4"]], "CRLF + төгсгөлийн шинэ мөр");
eq(G.parseTSV("1\t2\n3\t4"), [["1", "2"], ["3", "4"]]);
eq(G.parseTSV("1\r2\r"), [["1"], ["2"]], "хуучин Mac CR");
eq(G.parseTSV("a\t\tb\n\n\tc\n"), [["a", "", "b"], [""], ["", "c"]], "хоосон нүд, хоосон мөр");
eq(G.parseTSV('"a\r\nb"\tc\r\n"x""y"\t"t\tt"'), [["a\r\nb", "c"], ['x"y', "t\tt"]], "хашилт доторх CRLF, таб");
eq(G.parseTSV(""), []); eq(G.parseTSV("5"), [["5"]]); eq(G.parseTSV("\n"), [[""]]); eq(G.parseTSV('""'), [[""]]);
eq(G.parseTSV('5" x\t"'), [['5" x', ""]], "нүдний дунд хашилт — энгийн тэмдэгт");
// HTML хувилбар: escape
eq(G.toHTML([["<b>", 5, "=x"]]), "<table><tr><td>&lt;b&gt;</td><td>5</td><td>&#39;=x</td></tr></table>");

// статистик
eq(G.stats([]), { n: 0, sum: 0, avg: null, med: null, min: null, max: null });
eq(G.stats([40, null, 100, "x", 80, NaN, undefined]), { n: 3, sum: 220, avg: 220 / 3, med: 80, min: 40, max: 100 });
eq(G.stats([1, 2, 3, 4]).med, 2, "доод медиан"); eq(G.stats([5]).med, 5); eq(G.stats([0, 0]).avg, 0);

// тэгш өнцөгт
const R = ["u1", "u2", "u3", "u4"], C = ["name", "group", "l:a", "c:c_1", "final"];
eq(G.rect({ r: "u3", c: "c:c_1" }, { r: "u2", c: "group" }, R, C), { r0: 1, r1: 2, c0: 1, c1: 3, rows: ["u2", "u3"], cols: ["group", "l:a", "c:c_1"], count: 6 });
eq(G.rect({ r: "u1", c: "name" }, { r: "u1", c: "name" }, R, C).count, 1);
eq(G.rect({ r: "zz", c: "name" }, { r: "u1", c: "name" }, R, C), null); eq(G.rect(null, { r: "u1", c: "name" }, R, C), null);

// буцаах стек
const U = G.createUndo(3), E = (k) => ({ cells: [{ uid: "u", col: "c_" + k, before: { v: null, m: "" }, after: { v: k, m: "" } }] });
eq(U.undo(), null); eq(U.canUndo(), false);
U.push(E(1)); U.push(E(2)); U.push({ cells: [] }); eq(U.size(), 2, "хоосон бичлэг орохгүй");
eq(U.undo().cells[0].after.v, 2); eq(U.canRedo(), true); eq(U.redo().cells[0].after.v, 2); eq(U.redo(), null);
U.undo(); U.push(E(3)); eq(U.canRedo(), false, "шинэ засвар redo-г арилгана");
U.push(E(4)); U.push(E(5)); eq(U.size(), 3, "хязгаар 3"); eq(U.undo().cells[0].after.v, 5); eq(U.undo().cells[0].after.v, 4); eq(U.undo().cells[0].after.v, 3); eq(U.undo(), null);
U.push(E(9)); U.clear(); eq(U.canUndo(), false);

// идэвхтэй нүд, сонголт (DOM-гүй)
const filled = new Set(["u1|l:a", "u2|l:a", "u4|l:a", "u1|final"]);
let last = null;
const g = G.create({ rows: () => R, cols: () => C, filled: (r, c) => filled.has(r + "|" + c), onChange: (s) => { last = s; } });
eq(g.active(), null); eq(g.move(1, 0), false);
eq(g.setActive("u1", "l:a", { focus: false }), true); eq(g.setActive("nope", "l:a"), false);
g.move(1, 0); eq(g.active(), { r: "u2", c: "l:a" }); eq(g.move(0, -9), false, "хүрээнээс гарахгүй");
g.move(1, 0, { extend: true }); g.move(0, 1, { extend: true });
eq([last.r0, last.r1, last.c0, last.c1, last.count], [1, 2, 2, 3, 4]); eq(g.active(), { r: "u2", c: "l:a" }, "Shift+сум идэвхтэй нүдийг хөдөлгөхгүй"); eq(g.multi(), true);
eq(g.collapse(), true); eq(g.multi(), false);
g.setActive("u1", "l:a"); g.move(1, 0, { jump: true }); eq(g.active().r, "u2", "Ctrl+↓: үргэлжилсэн утгын төгсгөл");
g.move(1, 0, { jump: true }); eq(g.active().r, "u4", "Ctrl+↓: дараагийн утгатай нүд");
g.setActive("u1", "l:a"); g.move(0, 1, { jump: true }); eq(g.active().c, "final"); g.setActive("u2", "l:a"); g.move(0, 1, { jump: true }); eq(g.active().c, "final", "утгагүй бол зах хүртэл");
g.edge("rowStart"); eq(g.active().c, "name"); g.edge("last"); eq(g.active(), { r: "u4", c: "final" }); g.edge("first"); eq(g.active(), { r: "u1", c: "name" });
g.setActive("u2", "group"); g.selectRow(); eq([last.r0, last.r1, last.c0, last.c1], [1, 1, 0, 4]); g.selectCol(); eq([last.r0, last.r1, last.c0, last.c1], [0, 3, 1, 1]); g.selectAll(); eq(last.count, 20);
g.extendTo("u4", "final"); eq(last.count, 12); g.clear(); eq(g.sel(), null);

// платформын хэмжүүр: өнгө (70/40), хамтын ажиллагааны тайлбар, 8 хэмжүүр
eq([G.band(70), G.band(69.5), G.band(40), G.band(39), G.band(0), G.band(null), G.band(undefined), G.band(NaN)], ["ok", "part", "part", "bad", "bad", "", "", ""]);
eq(G.collabTip([71, 75, 85, 80, 88, 86, 4, 0]), "Оролцоо 71 · Хувь нэмэр 75 · Харилцаа 85 · Найзуудын үнэлгээ 80 (4 үнэлэгч) · Үнэлэгчийн хариуцлага 88 · найдвартай байдал 86%");
eq(G.collabTip([50, -1, 38, -1, -1, 29, 0, 1]), "Оролцоо 50 · Хувь нэмэр — · Харилцаа 38 · Найзуудын үнэлгээ — · Үнэлэгчийн хариуцлага — · найдвартай байдал 29% · урьдчилсан (7 хоногоос бага) — нийт дүнд тооцогдохгүй");
eq(G.collabTip(null), ""); eq(G.collabTip([1, 2]), "");
const mv = [72, 44, 88, 61, 79, null, 75, 66, 50, 60, 3, 14, 100, 2];
eq(G.dimsOf(mv), [88, 61, 79, null, 75, 66, 50, 44]); eq(G.dimsOf(undefined), []);
eq(G.dimsTip(G.dimsOf(mv)), "Идэвх 88 · Анхаарал 61 · Ойлголт 79 · Хэрэглээ — · Үр дүн 75 · Өөрийн зохицуулалт 66 · Эргэцүүлэл 50 · Хамтын ажиллагаа 44");
eq(G.dimsTip([62, 70, 100, -1, 100, 55, 40, 44]).split(" · ")[3], "Хэрэглээ —"); eq(G.dimsTip([]), "");

console.log("jgrid selftest OK — " + n + " шалгалт");
