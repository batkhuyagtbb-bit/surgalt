/* surgalt.mn — лабораторийн хөдөлгүүр «mcu» (Микроконтроллер программчлал): Arduino Uno төст самбарыг блокоор программчлах.
   traffic — гэрлэн дохио ба явган хүний гарц: 5 LED + 220 Ом резистор, товч (INPUT_PULLUP); блок программ → Arduino C;
             «Upload» → виртуал цагтай самбар; 60 с-ийн автомат шалгагч (дараалал, хугацаа, дуудлага, аюулгүй байдал).
   thermo  — температурын мэдрэгчтэй сэнс: LM35 → A0, TIP120 транзистор → DC сэнс (пин 9, PWM), LCD 16×2 (I2C), Serial monitor;
             чийдэн ба өрөөний температур; нэг босго ↔ гистерезис ↔ PWM-ийн харьцуулалт (сэнсний «чичиргээ»).
   Блок программыг жижиг интерпретатор гүйцэтгэнэ (eval / new Function ашиглахгүй). Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд.
   Масштаб: самбар, туршилтын хавтан, эд ангийг бодит хэмжээнээс 3 дахин томруулж үзүүлнэ (1 мм → 0.03 дм). */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function gauss(r) { let u = 0; while (u < 1e-12) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const FN = "Manrope, system-ui, sans-serif", MONO = "ui-monospace, Menlo, Consolas, monospace";
const canvas = (w, h) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; return cv; };
function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function tx(c, s, x, y, o = {}) { c.font = `${o.w || 600} ${o.s || 15}px ${o.m ? MONO : FN}`; c.fillStyle = o.c || "#0f172a"; c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillText(String(s), x, y); }
const f2 = (v) => (Math.round(v * 100) / 100).toFixed(2);
// анхны харагдац: утасны босоо (нарийн) дэлгэцэд камерыг холдуулж бүх тавцанг багтаана
const viewOf = (pos, target, kn) => { const k = window.innerWidth < 700 ? kn : 1; return { pos: pos.map((p, i) => target[i] + (p - target[i]) * k), target }; };

/* ======================= блок хэл: тодорхойлолт ======================= */
const PWMP = new Set([3, 5, 6, 9, 10, 11]);
const NUMRE = /^-?\d+(\.\d+)?$/;
const OPS = [">", "<", ">=", "<=", "==", "!="], NEG = { ">": "<=", "<": ">=", ">=": "<", "<=": ">", "==": "!=", "!=": "==" };
const CC = { out: "#3b82f6", ctl: "#d98a00", var: "#f06b00", sen: "#0e9ac0", look: "#8b5cf6", op: "#2f9e44" };
let UID = 1;
const nid = () => UID++;
const B = {
  W: (pin, v) => ({ id: nid(), t: "write", pin, v }),
  P: (pin, e) => ({ id: nid(), t: "pwm", pin, e: String(e) }),
  D: (ms) => ({ id: nid(), t: "delay", ms: String(ms) }),
  WT: (c) => ({ id: nid(), t: "wait", c }),
  IF: (c, body, els) => ({ id: nid(), t: "if", c, body, els: els || null }),
  R: (n, body) => ({ id: nid(), t: "repeat", n: String(n), body }),
  S: (v, e) => ({ id: nid(), t: "set", v, e: String(e) }),
  A: (v, e) => ({ id: nid(), t: "add", v, e: String(e) }),
  RD: (v) => ({ id: nid(), t: "read", v }),
  MP: (v, s, a, b) => ({ id: nid(), t: "map", v, s, a: String(a), b: String(b) }),
  PR: (dev, e) => ({ id: nid(), t: "print", dev, e }),
};
const BTN = () => ({ k: "btn" }), CMP = (a, op, b) => ({ k: "cmp", a, op, b: String(b) });
const defC = (cf) => cf.conds.includes("btn") ? BTN() : CMP("t", ">", 30);
// [нэр палитрт, өнгө, сав (дотор блоктой) эсэх, шинэ блок үүсгэгч]
const BDEF = {
  write: ["● digitalWrite — пин асаах / унтраах", CC.out, 0, (cf) => B.W(cf.defPin, 1)],
  pwm: ["∿ analogWrite — PWM 0…255", CC.out, 0, () => B.P(9, "pwm")],
  delay: ["⏱ delay — хүлээх, мс", CC.ctl, 0, () => B.D(1000)],
  wait: ["⏳ … болтол хүлээх (while)", CC.ctl, 0, (cf) => B.WT(defC(cf))],
  if: ["◆ хэрэв … бол (if / else)", CC.ctl, 1, (cf) => B.IF(defC(cf), [])],
  repeat: ["↻ N удаа давтах (for)", CC.ctl, 1, () => B.R(3, [])],
  set: ["▣ хувьсагч = утга", CC.var, 0, (cf) => B.S(cf.vars[cf.vars.length - 1], 0)],
  add: ["▣ хувьсагчид нэмэх", CC.var, 0, (cf) => B.A(cf.vars[cf.vars.length - 1], 1)],
  read: ["🌡 температур унших (LM35, A0)", CC.sen, 0, () => B.RD("t")],
  map: ["ƒ map — t-г 0…255 болгох", CC.op, 0, () => B.MP("pwm", "t", 26, 34)],
  print: ["✎ хэвлэх — Serial / LCD", CC.look, 0, () => B.PR("ser", "t")],
};
function walk(list, fn, d = 0) { for (const b of list) { fn(b, d); if (b.body) walk(b.body, fn, d + 1); if (b.els) walk(b.els, fn, d + 1); } }
const countB = (list) => { let n = 0; walk(list, () => n++); return n; };
const clone = (x) => JSON.parse(JSON.stringify(x));
const bare = (p) => JSON.stringify(p, (k, v) => (k === "id" ? undefined : v)); // id-гүй харьцуулалт
const opOk = (s, cf) => { s = String(s ?? "").trim(); return NUMRE.test(s) || cf.vars.includes(s); };
function sanitize(list, cf, depth = 0) { // хамтрагчаас ирсэн программыг шалгаж цэвэрлэнэ
  const out = [];
  for (const b of Array.isArray(list) ? list : []) {
    if (!b || !BDEF[b.t] || !cf.pal.includes(b.t) || out.length > 80 || depth > 8) continue;
    const n = { id: +b.id > 0 ? +b.id : nid(), t: b.t };
    if ("pin" in b) n.pin = clamp(Math.round(+b.pin) || 0, 0, 13);
    for (const k of ["v", "e", "ms", "n", "s", "a", "b", "dev"]) if (b[k] != null) n[k] = typeof b[k] === "number" && b.t === "write" ? (b[k] ? 1 : 0) : String(b[k]).slice(0, 12);
    if (b.t === "write") n.v = +b.v ? 1 : 0;
    if (b.c) n.c = { k: ["btn", "nbtn", "cmp"].includes(b.c.k) ? b.c.k : "cmp", a: String(b.c.a || cf.vars[0]).slice(0, 8), op: OPS.includes(b.c.op) ? b.c.op : ">", b: String(b.c.b ?? "0").slice(0, 12) };
    if ((b.t === "if" || b.t === "wait") && !n.c) n.c = defC(cf);
    const d0 = BDEF[b.t][3](cf), vk = (x) => (cf.vars.includes(x) ? x : cf.vars[0]); // дутуу талбар → анхны утга; хувьсагчийн нэр зөвхөн жагсаалтаас
    for (const k in d0) if (!(k in n) && k !== "id" && k !== "body" && k !== "els" && k !== "c") n[k] = d0[k];
    if (b.t !== "write" && "v" in n) n.v = vk(n.v);
    if ("s" in n) n.s = vk(n.s);
    if (b.t === "print") { n.e = vk(n.e); if (!["ser", "lcd1", "lcd2"].includes(n.dev)) n.dev = "ser"; }
    if (n.c) { n.c.a = vk(n.c.a); if (!cf.conds.includes(n.c.k)) n.c = defC(cf); }
    if (BDEF[b.t][2]) n.body = sanitize(b.body, cf, depth + 1);
    if (b.t === "if") n.els = b.els ? sanitize(b.els, cf, depth + 1) : null;
    out.push(n);
  }
  return out;
}
function bumpUID(list) { walk(list, (b) => { if (b.id >= UID) UID = b.id + 1; }); }

/* ---------- Arduino C код үүсгэх ---------- */
function condC(c, cf) { if (c.k === "btn") return `digitalRead(${cf.btn}) == LOW`; if (c.k === "nbtn") return `digitalRead(${cf.btn}) == HIGH`; return `${c.a} ${c.op} ${String(c.b).trim()}`; }
function genC(prog, cf) {
  const L = [], at = new Map(), U = { vars: new Set(), out: new Set(), btn: false, ser: false, lcd: false };
  const useOp = (s) => { s = String(s ?? "").trim(); if (cf.vars.includes(s)) U.vars.add(s); };
  walk(prog, (b) => {
    if (b.t === "write" || b.t === "pwm") U.out.add(b.pin);
    if (b.t === "set" || b.t === "add" || b.t === "read" || b.t === "map") U.vars.add(b.v);
    if (b.t === "map") { U.vars.add(b.s); useOp(b.a); useOp(b.b); }
    for (const k of ["e", "ms", "n"]) if (b[k] != null) useOp(b[k]);
    if (b.c) { if (b.c.k === "cmp") { U.vars.add(b.c.a); useOp(b.c.b); } else U.btn = true; }
    if (b.t === "print") { U.vars.add(b.e); if (b.dev === "ser") U.ser = true; else U.lcd = true; }
  });
  L.push(`// ${cf.sketch} — блок программаас үүсгэсэн Arduino C`);
  if (U.lcd) L.push("#include <LiquidCrystal_I2C.h>", "LiquidCrystal_I2C lcd(0x27, 16, 2);  // I2C, 16×2");
  for (const v of cf.vars) if (U.vars.has(v)) L.push(`${cf.fl.has(v) ? "float" : "int"} ${v} = 0;`);
  L.push("", "void setup() {");
  [...U.out].sort((a, b) => b - a).forEach((p) => L.push(`  pinMode(${p}, OUTPUT);`.padEnd(26) + `// ${cf.pins[p] || "холболтгүй пин!"}`));
  if (U.btn) L.push(`  pinMode(${cf.btn}, INPUT_PULLUP);`.padEnd(26) + "// товч: дарахад LOW");
  if (U.ser) L.push("  Serial.begin(9600);");
  if (U.lcd) L.push("  lcd.init();", "  lcd.backlight();");
  L.push("}", "", "void loop() {               // үргэлж давтагдана");
  const em = (list, ind, rep) => { const pd = "  ".repeat(ind); for (const b of list) { at.set(b.id, L.length); switch (b.t) {
    case "write": L.push(`${pd}digitalWrite(${b.pin}, ${b.v ? "HIGH" : "LOW"});`.padEnd(30) + `// ${cf.pins[b.pin] || "холболтгүй пин!"}`); break;
    case "pwm": L.push(`${pd}analogWrite(${b.pin}, ${String(b.e).trim()});`); break;
    case "delay": L.push(`${pd}delay(${String(b.ms).trim()});`); break;
    case "wait": L.push(b.c.k === "cmp" ? `${pd}while (${b.c.a} ${NEG[b.c.op]} ${String(b.c.b).trim()}) { }` : `${pd}while (digitalRead(${cf.btn}) == ${b.c.k === "btn" ? "HIGH" : "LOW"}) { }  // хүлээнэ`); break;
    case "if": L.push(`${pd}if (${condC(b.c, cf)}) {`); em(b.body, ind + 1, rep); if (b.els) { L.push(`${pd}} else {`); em(b.els, ind + 1, rep); } L.push(`${pd}}`); break;
    case "repeat": { const i = "ijkm"[rep] || "q"; L.push(`${pd}for (int ${i} = 0; ${i} < ${String(b.n).trim()}; ${i}++) {`); em(b.body, ind + 1, rep + 1); L.push(`${pd}}`); break; }
    case "set": L.push(`${pd}${b.v} = ${String(b.e).trim()};`); break;
    case "add": L.push(`${pd}${b.v} = ${b.v} + ${String(b.e).trim()};`); break;
    case "read": L.push(`${pd}${b.v} = analogRead(A0) * 500.0 / 1024.0;  // LM35`); break;
    case "map": L.push(`${pd}${b.v} = constrain(map(${b.s}, ${String(b.a).trim()}, ${String(b.b).trim()}, 0, 255), 0, 255);`); break;
    case "print": if (b.dev === "ser") L.push(`${pd}Serial.print("${b.e} = "); Serial.println(${b.e});`); else L.push(`${pd}lcd.setCursor(0, ${b.dev === "lcd1" ? 0 : 1}); lcd.print("${b.e}=" + String(${b.e}) + "  ");`); break;
  } } };
  em(prog, 1, 0); L.push("}");
  return { L, at, U };
}
// «Компиляц»: алдаа (ачаалахгүй) ба анхааруулга
function checkProg(prog, cf) {
  const errs = [], warns = [], asg = new Set(), used = new Set(); let n = 0, hasDelay = false;
  const opE = (s, what) => { const v = String(s ?? "").trim(); if (!v) errs.push(`${what}: утга хоосон (error: expected expression)`); else if (!opOk(v, cf)) errs.push(`${what}: «${v}» — тоо ч биш, хувьсагч ч биш (error: '${v}' was not declared in this scope)`); else if (cf.vars.includes(v)) used.add(v); };
  walk(prog, (b) => {
    n++;
    if (b.t === "set" || b.t === "read" || b.t === "map" || b.t === "add") asg.add(b.v);
    if (b.t === "delay" || b.t === "wait") hasDelay = true;
    if (b.t === "delay") { opE(b.ms, "delay"); if (NUMRE.test(String(b.ms).trim()) && +b.ms < 0) errs.push("delay: хугацаа сөрөг байж болохгүй"); }
    if (b.t === "repeat") opE(b.n, "давтах");
    if (b.t === "set" || b.t === "add") opE(b.e, b.v + " =");
    if (b.t === "pwm") { opE(b.e, "analogWrite"); if (!PWMP.has(b.pin)) warns.push(`analogWrite(${b.pin}): пин ${b.pin} PWM (~) биш — 0…127 → LOW, 128…255 → HIGH болно`); }
    if (b.t === "map") { opE(b.a, "map"); opE(b.b, "map"); used.add(b.s); if (String(b.a).trim() === String(b.b).trim()) errs.push("map: хоёр хязгаар тэнцүү байж болохгүй (тэгд хуваана)"); }
    if (b.c && b.c.k === "cmp") { opE(b.c.b, "нөхцөл"); used.add(b.c.a); }
    if (b.t === "print") used.add(b.e);
    if ((b.t === "write" || b.t === "pwm") && cf.btn && b.pin === cf.btn) warns.push(`пин ${cf.btn} — товчны оролт, түүн рүү бичих нь буруу`);
    else if ((b.t === "write" || b.t === "pwm") && !cf.pins[b.pin]) warns.push(`пин ${b.pin}-д юу ч холбогдоогүй — тэнд асаах зүйл алга`);
    if (b.t === "if" && !b.body.length && !(b.els && b.els.length)) warns.push("хоосон «хэрэв» блок байна");
    if (b.t === "repeat" && !b.body.length) warns.push("хоосон давталт байна");
    if (b.t === "wait" && b.c.k === "cmp") warns.push(`«${b.c.a}» хүлээх хооронд өөрчлөгдөхгүй — программ энд гацна`);
  });
  for (const v of used) if (!asg.has(v)) warns.push(`«${v}» хувьсагчид утга оноогоогүй — үргэлж 0 байна`);
  if (!n) warns.push("loop() хоосон — самбар юу ч хийхгүй");
  else if (!hasDelay) warns.push("loop() дотор delay алга — секундэд мянга мянган удаа давтагдана");
  if (n > 60) errs.push("Блок хэт олон (60-аас ихгүй)");
  return { errs: [...new Set(errs)], warns: [...new Set(warns)] };
}

/* ---------- интерпретатор (виртуал цаг, мс) ---------- */
function mk(prog, cf) { return { prog, cf, st: [{ l: prog, i: 0, k: 1, root: 1 }], v: Object.create(null), t: 0, wake: 0, wc: null, cur: -1, out: new Float32Array(14), tch: new Uint8Array(14), pulse: new Uint32Array(14), onAt: new Float64Array(14), loops: 0, ex: 0, busy: 0, txq: 0, txT: 0 }; }
const val = (M, s) => { s = String(s ?? "").trim(); return NUMRE.test(s) ? +s : (M.v[s] || 0); };
function asgV(M, k, x) { if (!isFinite(x)) x = 0; M.v[k] = M.cf.fl.has(k) ? x : ((Math.trunc(x) + 32768) & 0xffff) - 32768; }
function cnd(M, c, env) {
  if (c.k === "btn") return env.btn(M.t); if (c.k === "nbtn") return !env.btn(M.t);
  const a = M.v[c.a] || 0, b = val(M, c.b);
  switch (c.op) { case ">": return a > b; case "<": return a < b; case ">=": return a >= b; case "<=": return a <= b; case "==": return a === b; default: return a !== b; }
}
function setPin(M, p, lv) { if (!(p >= 0 && p <= 13)) return; M.tch[p] = 1; const o = M.out[p]; if (lv > 0 && o === 0) M.onAt[p] = M.t; else if (lv === 0 && o > 0 && M.t - M.onAt[p] < 1) M.pulse[p]++; M.out[p] = lv; }
// нэг блок гүйцэтгээд зарцуулсан хугацааг (мс) буцаана
function exec(M, env) {
  const F = M.st[M.st.length - 1];
  if (F.i >= F.l.length) { if (F.root) { F.i = 0; M.loops++; return 0.004; } if (--F.k > 0) { F.i = 0; return 0.001; } M.st.pop(); return 0.0005; }
  const b = F.l[F.i++]; M.cur = b.id; M.ex++;
  switch (b.t) {
    case "write": setPin(M, b.pin, b.v ? 1 : 0); return 0.004;
    case "pwm": { let d = clamp(Math.round(val(M, b.e)), 0, 255); if (!PWMP.has(b.pin)) d = d >= 128 ? 255 : 0; setPin(M, b.pin, d / 255); return 0.006; }
    case "delay": M.wake = M.t + clamp(val(M, b.ms), 0, 600000); return 0.001;
    case "wait": M.wc = b.c; return 0.002;
    case "if": { const l = cnd(M, b.c, env) ? b.body : b.els; if (l && l.length) M.st.push({ l, i: 0, k: 1 }); return 0.003; }
    case "repeat": { const n = clamp(Math.floor(val(M, b.n)), 0, 100000); if (n > 0 && b.body.length && M.st.length < 12) M.st.push({ l: b.body, i: 0, k: n }); return 0.002; }
    case "set": asgV(M, b.v, val(M, b.e)); return 0.001;
    case "add": asgV(M, b.v, (M.v[b.v] || 0) + val(M, b.e)); return 0.001;
    case "read": asgV(M, b.v, env.adc() * 500 / 1024); return 0.112;
    case "map": { const a = val(M, b.a), c = val(M, b.b), x = Math.trunc(M.v[b.s] || 0); asgV(M, b.v, clamp(c === a ? 0 : Math.trunc((x - a) * 255 / (c - a)), 0, 255)); return 0.01; }
    case "print": {
      const fl = M.cf.fl.has(b.e), v = M.v[b.e] || 0, s = fl ? v.toFixed(2) : String(Math.trunc(v));
      env.print(b.dev, b.e, s);
      if (b.dev !== "ser") return 1.2;
      // 9600 бод: ~1.04 мс/тэмдэгт, 64 байтын буфер дүүрвэл Serial.print хүлээнэ
      let q = Math.max(0, M.txq - (M.t - M.txT)); q += (b.e.length + s.length + 5) * 1.04; const c2 = Math.max(0.05, q - 66.6); M.txq = q - (c2 - 0.05); M.txT = M.t + c2; return c2;
    }
  }
  return 0.001;
}
// [M.t, t1] хугацааг гүйцэтгэж, пин бүрийн «асаалттай хугацаа»-г acc-д хуримтлуулна. cap — нэг алхамд гүйцэтгэх блокийн дээд хязгаар
function runSub(M, t1, env, acc, cap) {
  const t0 = M.t; let n = 0;
  const add = (d) => { if (d > 0) for (let p = 2; p < 14; p++) if (M.out[p]) acc[p] += M.out[p] * d; };
  while (M.t < t1) {
    if (M.wake > M.t) { const t2 = Math.min(M.wake, t1); add(t2 - M.t); M.t = t2; continue; }
    if (M.wc) { if (!cnd(M, M.wc, env)) { add(t1 - M.t); M.t = t1; break; } M.wc = null; }
    if (++n > cap) { const done = M.t - t0, rest = t1 - M.t; if (done > 1e-9) for (let p = 0; p < 14; p++) acc[p] += acc[p] / done * rest; else add(rest); M.t = t1; M.busy++; break; }
    const c = exec(M, env); add(c); M.t += c;
  }
}
// 10 мс-ийн нэг хэсэг: пин бүрийн дундаж түвшин (0…1) → duty
function bucket(M, t1, env, acc, duty, cap) { const tb = M.t; acc.fill(0); runSub(M, t1, env, acc, cap); const sp = M.t - tb; for (let p = 0; p < 14; p++) duty[p] = sp > 1e-9 ? clamp(acc[p] / sp, 0, 1) : M.out[p]; }
const FACTORY = () => [B.W(13, 1), B.D(1000), B.W(13, 0), B.D(1000)]; // шинэ Uno-д үйлдвэрээс суусан Blink

/* ======================= 3D эд анги (бодит хэмжээ ×3) ======================= */
function kit(X) {
  const T = X.T, G = () => new T.Group(), S = 0.03;
  const own = (hex, o = {}) => { const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0 }); if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 0; } if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; } return m; };
  const basic = (hex, op = 1, add) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, depthWrite: false, toneMapped: false, blending: add ? T.AdditiveBlending : T.NormalBlending });
  const put = (p, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); p.add(o); return o; };
  const tex = (cv) => { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
  const cylX = (r, len, c, o) => { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.geometry.rotateZ(Math.PI / 2); return m; };
  const cylZ = (r, len, c, o) => { const m = X.cyl(r, r, len, c, o); m.geometry.translate(0, -len / 2, 0); m.geometry.rotateX(Math.PI / 2); return m; };
  const flatTxt = (s, w, o = {}) => { const t = X.text(s, Object.assign({ w, size: 44, color: "#e5e7eb" }, o)); t.rotation.x = -Math.PI / 2; return t; };
  const K = { T, G, S, own, basic, put, tex, cylX, cylZ };
  const W = (g, p) => [g.position.x + p[0], g.position.y + p[1], g.position.z + p[2]];
  K.W = W;

  // ---- Arduino Uno R3 (68.6 × 53.3 мм). Самбарын координат: x — баруун тийш (мм), y — цаашаа (мм, −z) ----
  K.uno = () => {
    const g = G(), mm = (x, y) => [(x - 34.3) * S, -(y - 26.65) * S], top = 0.078, hy = top + 8.5 * S;
    const HX = {}; for (let p = 0; p <= 7; p++) HX["D" + p] = [63.5 - 2.54 * p, 50.8]; for (let p = 8; p <= 13; p++) HX["D" + p] = [41.66 - 2.54 * (p - 8), 50.8];
    Object.assign(HX, { GNDd: [26.42, 50.8], AREF: [23.88, 50.8], SDA: [21.34, 50.8], SCL: [18.8, 50.8], IOREF: [27.94, 2.54], RST: [30.48, 2.54], V33: [33.02, 2.54], V5: [35.56, 2.54], GND: [38.1, 2.54], GND2: [40.64, 2.54], VIN: [43.18, 2.54] });
    for (let i = 0; i < 6; i++) HX["A" + i] = [50.8 + 2.54 * i, 2.54];
    for (const [x, y] of [[14, 2.5], [15.3, 50.7], [66.1, 7.6], [66.1, 35.5]]) { const [px, pz] = mm(x, y); put(g, X.cyl(0.07, 0.06, 0.03, "#1f2937", { seg: 12 }), px, 0, pz); }
    // ПХБ-ийн дээд тал: канвас 16 px/мм
    const k = 16, cv = canvas(Math.round(68.6 * k), Math.round(53.3 * k)), c = cv.getContext("2d"), cx = (x) => x * k, cy = (y) => (53.3 - y) * k;
    c.fillStyle = "#00878f"; c.fillRect(0, 0, cv.width, cv.height);
    const r0 = rng(7); c.strokeStyle = "rgba(0,60,66,.45)"; c.lineWidth = 3;
    for (let i = 0; i < 46; i++) { const x0 = r0() * 68, y0 = 8 + r0() * 38, L2 = 4 + r0() * 14, hz = r0() < 0.5; c.beginPath(); c.moveTo(cx(x0), cy(y0)); c.lineTo(cx(x0 + (hz ? L2 : L2 * 0.4)), cy(y0 + (hz ? 0 : L2))); c.stroke(); }
    c.strokeStyle = "#e6fffb"; c.lineWidth = 3; c.strokeRect(4, 4, cv.width - 8, cv.height - 8);
    for (const [x, y] of [[14, 2.5], [15.3, 50.7], [66.1, 7.6], [66.1, 35.5]]) { c.fillStyle = "#e5e7eb"; c.beginPath(); c.arc(cx(x), cy(y), 2.4 * k, 0, TAU); c.fill(); c.fillStyle = "#0b1f22"; c.beginPath(); c.arc(cx(x), cy(y), 1.6 * k, 0, TAU); c.fill(); }
    const vt = (s, x, y, fs = 21) => { c.save(); c.translate(cx(x), cy(y)); c.rotate(-Math.PI / 2); tx(c, s, 0, 0, { s: fs, w: 800, c: "#ffffff", a: "right" }); c.restore(); };
    [["SCL", 18.8], ["SDA", 21.34], ["AREF", 23.88], ["GND", 26.42], ["13", 28.96], ["12", 31.5], ["~11", 34.04], ["~10", 36.58], ["~9", 39.12], ["8", 41.66], ["7", 45.72], ["~6", 48.26], ["~5", 50.8], ["4", 53.34], ["~3", 55.88], ["2", 58.42], ["TX▸1", 60.96], ["RX◂0", 63.5]].forEach(([s, x]) => vt(s, x, 48.4));
    [["IOREF", 27.94], ["RESET", 30.48], ["3.3V", 33.02], ["5V", 35.56], ["GND", 38.1], ["GND", 40.64], ["Vin", 43.18], ["A0", 50.8], ["A1", 53.34], ["A2", 55.88], ["A3", 58.42], ["A4", 60.96], ["A5", 63.5]].forEach(([s, x]) => { c.save(); c.translate(cx(x), cy(4.9)); c.rotate(-Math.PI / 2); tx(c, s, 0, 0, { s: 21, w: 800, c: "#fff", a: "left" }); c.restore(); });
    tx(c, "DIGITAL (PWM ~)", cx(50), cy(41), { s: 30, w: 800, c: "#fff", a: "center" });
    tx(c, "POWER", cx(35.5), cy(12.6), { s: 28, w: 800, c: "#fff", a: "center" }); tx(c, "ANALOG IN", cx(57.2), cy(12.6), { s: 28, w: 800, c: "#fff", a: "center" });
    tx(c, "UNO", cx(40), cy(31), { s: 120, w: 800, c: "#ffffff", a: "center" });
    c.lineWidth = 7; c.strokeStyle = "#fff"; for (const dx of [-1, 1]) { c.beginPath(); c.arc(cx(54.5 + dx * 2.2), cy(33), 2.2 * k, 0, TAU); c.stroke(); }
    tx(c, "ARDUINO", cx(56), cy(28.5), { s: 40, w: 800, c: "#fff", a: "center" });
    tx(c, "L", cx(24.6), cy(43), { s: 24, w: 800, c: "#fff", a: "center" }); tx(c, "TX", cx(24), cy(40), { s: 22, w: 800, c: "#fff", a: "center" }); tx(c, "RX", cx(24), cy(37.6), { s: 22, w: 800, c: "#fff", a: "center" });
    tx(c, "ON", cx(65.6), cy(40), { s: 24, w: 800, c: "#fff", a: "center" }); tx(c, "RESET", cx(6.5), cy(44.5), { s: 22, w: 800, c: "#fff", a: "center" });
    c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 3; c.strokeRect(cx(30.6), cy(23.6), 36.8 * k, 10.2 * k);
    const pg = new T.BoxGeometry(68.6 * S, 0.048, 53.3 * S); pg.translate(0, 0.024, 0);
    const sideM = X.mat("#06555b", { r: 0.6 }), pcb = new T.Mesh(pg, [sideM, sideM, new T.MeshStandardMaterial({ map: tex(cv), roughness: 0.55 }), sideM, sideM, sideM]);
    put(g, pcb, 0, 0.03, 0);
    const comp = (w, h, d, col, x, y, o, y0 = 0) => { const [px, pz] = mm(x, y); return put(g, X.box(w * S, h * S, d * S, col, o), px, top + y0 * S, pz); };
    comp(16, 10.9, 12, "#c7ccd4", 1.65, 38.1, { m: 0.85, r: 0.3 });
    { const [px, pz] = mm(-6.4, 38.1); put(g, X.box(0.01, 6.6 * S, 8 * S, "#111827"), px, top + 2.2 * S, pz); }
    comp(14, 11, 9, "#111827", 3, 7.6, { r: 0.6 }); { const [px, pz] = mm(-4.05, 7.6); put(g, cylX(2.6 * S, 0.012, "#374151"), px, top + 6 * S, pz); }
    comp(37, 1.8, 10, "#2a2d33", 49, 18.5, { r: 0.7 }); comp(35.5, 3.3, 7.4, "#16181d", 49, 18.5, { r: 0.45 }, 1.8);
    for (const s of [-1, 1]) comp(35, 1.3, 0.6, "#c0c4cc", 49, 18.5 + s * 4.0, { m: 0.85, r: 0.3 }, 1.5);
    { const [px, pz] = mm(49, 18.5); put(g, flatTxt("ATMEGA328P-PU", 0.62, { size: 40, color: "#cbd5e1" }), px, top + 5.15 * S, pz); }
    comp(5, 1, 5, "#16181d", 19, 38.5); comp(11.4, 3.5, 4.7, "#d1d5db", 15.5, 30, { m: 0.9, r: 0.25 });
    comp(6, 3.5, 6, "#c7ccd4", 6.5, 49.3, { m: 0.8, r: 0.35 }); { const [px, pz] = mm(6.5, 49.3); put(g, X.cyl(1.75 * S, 1.75 * S, 1.6 * S, "#b91c1c", { seg: 14 }), px, top + 3.5 * S, pz); }
    for (const x of [14, 20.5]) { const [px, pz] = mm(x, 11); put(g, X.cyl(3.15 * S, 3.15 * S, 5.5 * S, "#c7ccd4", { m: 0.8, r: 0.3, seg: 18 }), px, top, pz); put(g, X.cyl(2.2 * S, 2.2 * S, 0.004, "#111827", { seg: 18 }), px, top + 5.5 * S, pz); }
    comp(6.5, 1.6, 3.5, "#16181d", 9.5, 19.5); comp(5.1, 2.5, 7.62, "#111827", 64.6, 27);
    for (let i = 0; i < 6; i++) { const [px, pz] = mm(63.33 + (i % 2) * 2.54, 24.46 + Math.floor(i / 2) * 2.54); put(g, X.box(0.6 * S, 6 * S, 0.6 * S, "#d4a017", { m: 0.85, r: 0.3 }), px, top + 2.5 * S, pz); }
    const led = (col, x, y) => { const m = own(col, { e: col, r: 0.3 }); const [px, pz] = mm(x, y); put(g, new T.Mesh(new T.BoxGeometry(3 * S, 1.1 * S, 1.8 * S), m), px, top + 0.55 * S, pz); return m; };
    const mL = led("#f59e0b", 27.2, 43), mTX = led("#fbbf24", 27.2, 40), mRX = led("#fbbf24", 27.2, 37.6), mON = led("#22c55e", 62, 40); mON.emissiveIntensity = 1.8;
    // эм холбогчид ба нүхнүүд
    const hdr = (x0, n, y) => { const [px, pz] = mm(x0 + (n - 1) * 1.27, y); put(g, X.box(n * 2.54 * S, 8.5 * S, 2.54 * S, "#15171b", { r: 0.7 }), px, top, pz); };
    hdr(18.8, 10, 50.8); hdr(45.72, 8, 50.8); hdr(25.4, 8, 2.54); hdr(50.8, 6, 2.54);
    const keys = Object.keys(HX), im = new T.InstancedMesh(new T.BoxGeometry(1.05 * S, 0.004, 1.05 * S), X.mat("#020202", { r: 0.9 }), keys.length + 1), m4 = new T.Matrix4();
    keys.forEach((kk, i) => { const [px, pz] = mm(HX[kk][0], HX[kk][1]); m4.makeTranslation(px, hy + 0.002, pz); im.setMatrixAt(i, m4); });
    { const [px, pz] = mm(25.4, 2.54); m4.makeTranslation(px, hy + 0.002, pz); im.setMatrixAt(keys.length, m4); }
    g.add(im);
    return { g, hy, mL, mTX, mRX, mON, hole: (kk) => { const [x, y] = HX[kk]; const [px, pz] = mm(x, y); return [px, hy, pz]; }, usb: () => { const [px, pz] = mm(-6.4, 38.1); return [px, top + 5.4 * S, pz]; } };
  };

  // ---- Туршилтын хавтан (400 нүх: 30 багана, a…j, 4 тэжээлийн шугам) ----
  K.bb = (N = 30) => {
    const g = G(), P = 2.54 * S, w = 82.5 * S, d = 54.5 * S, h = 8.5 * S;
    g.add(X.rbox(w, h, d, 0.02, "#f1f0ea", { r: 0.6 }));
    const Z = { "+t": -0.661, "-t": -0.585, "-b": 0.585, "+b": 0.661 }; "edcba".split("").forEach((r, i) => (Z[r] = 0.1143 + i * P)); "fghij".split("").forEach((r, i) => (Z[r] = -0.1143 - i * P));
    const hx = (cc) => (cc - (N + 1) / 2) * P;
    const kx = 1320 / w, cv = canvas(1320, Math.round(d * kx)), c = cv.getContext("2d"), px = (x) => (x + w / 2) * kx, pz = (z) => (z + d / 2) * kx;
    c.fillStyle = "#f4f3ec"; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = "#dcdacf"; c.fillRect(0, pz(-0.055), cv.width, 0.11 * kx);
    const line = (z, col) => { c.fillStyle = col; c.fillRect(px(hx(1)) - 10, pz(z) - 2, px(hx(N)) - px(hx(1)) + 20, 4); };
    line(-0.71, "#dc2626"); line(-0.535, "#2563eb"); line(0.535, "#2563eb"); line(0.71, "#dc2626");
    const hole = (x, z) => { c.fillStyle = "#52525b"; c.fillRect(px(x) - 7, pz(z) - 7, 14, 14); c.fillStyle = "#18181b"; c.fillRect(px(x) - 4.5, pz(z) - 4.5, 9, 9); };
    for (let i = 1; i <= N; i++) { for (const r of "abcdefghij") hole(hx(i), Z[r]); if (i % 6) for (const r of ["+t", "-t", "-b", "+b"]) hole(hx(i), Z[r]); }
    c.fillStyle = "#71717a"; c.font = `700 17px ${MONO}`; c.textAlign = "center"; c.textBaseline = "middle";
    for (const i of [1, 5, 10, 15, 20, 25, 30]) { c.fillText(String(i), px(hx(i)), pz(0.48)); c.fillText(String(i), px(hx(i)), pz(-0.48)); }
    "abcdefghij".split("").forEach((r) => { c.fillText(r, px(hx(1)) - 26, pz(Z[r])); c.fillText(r, px(hx(N)) + 26, pz(Z[r])); });
    c.font = `800 24px ${MONO}`; c.fillStyle = "#dc2626"; c.fillText("+", px(hx(1)) - 26, pz(-0.661)); c.fillText("+", px(hx(1)) - 26, pz(0.661)); c.fillStyle = "#2563eb"; c.fillText("−", px(hx(1)) - 26, pz(-0.585)); c.fillText("−", px(hx(1)) - 26, pz(0.585));
    const top = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: tex(cv), roughness: 0.7 })); top.rotation.x = -Math.PI / 2; put(g, top, 0, h + 0.002, 0);
    return { g, h, w, d, hole: (cc, r) => [hx(cc), h, Z[r]] };
  };

  // ---- 5 мм LED (хөл нь локал x дагуу ±1.27 мм·3) ----
  K.led = (hex) => {
    const g = G(), m = own(hex, { e: hex, r: 0.22 }), hm = basic(hex, 0, true);
    put(g, X.cyl(0.088, 0.088, 0.03, m), 0, 0.11); put(g, X.cyl(0.075, 0.075, 0.16, m), 0, 0.14); put(g, X.sphere(0.075, m, { seg: 18 }), 0, 0.3);
    for (const x of [-0.038, 0.038]) put(g, X.cyl(0.009, 0.009, 0.17, "#c0c4cc", { m: 0.8, seg: 6 }), x, -0.06);
    const halo = put(g, new T.Mesh(new T.SphereGeometry(0.2, 14, 10), hm), 0, 0.27); halo.visible = false;
    let lv0 = -1;
    return { g, set(lv) { if (Math.abs(lv - lv0) < 0.01) return; lv0 = lv; m.emissiveIntensity = lv * 2.4; hm.opacity = Math.min(0.5, lv * 0.45); halo.visible = lv > 0.03; } };
  };
  // ---- Резистор (хөл хоорондын зай span, локал x дагуу). bands — 4 өнгө ----
  K.res = (span, bands) => {
    const g = G(), body = "#dcc9a1";
    put(g, cylX(0.034, 0.17, body, { r: 0.5, seg: 14 }), 0, 0.11, 0);
    for (const s of [-1, 1]) { const e = X.sphere(0.042, body, { seg: 12, r: 0.5 }); e.scale.set(0.8, 1, 1); put(g, e, s * 0.08, 0.11, 0); }
    g.add(X.tube([[-span / 2, -0.06, 0], [-span / 2, 0.07, 0], [-span / 2 + 0.03, 0.11, 0], [span / 2 - 0.03, 0.11, 0], [span / 2, 0.07, 0], [span / 2, -0.06, 0]], 0.009, "#b8bcc4", { m: 0.8, seg: 30 }));
    [-0.075, -0.045, -0.015, 0.07].forEach((x, i) => put(g, cylX(i === 0 || i === 3 ? 0.043 : 0.036, 0.016, bands[i], { seg: 14 }), x, 0.11, 0));
    return g;
  };
  // ---- Тактил товч 6×6 мм ----
  K.tact = () => { const g = G(); g.add(X.box(0.19, 0.1, 0.19, "#1f2937", { r: 0.5 })); put(g, X.box(0.19, 0.012, 0.19, "#c7ccd4", { m: 0.8 }), 0, 0.1, 0); const cap = put(g, X.cyl(0.055, 0.055, 0.08, "#b91c1c", { seg: 16 }), 0, 0.105, 0); return { g, cap }; };
  // ---- Холбох утас (эрэгтэй үзүүртэй): a, b — X.g координат ----
  K.jumper = (a, b, col, hh) => {
    const d = Math.hypot(b[0] - a[0], b[2] - a[2]); hh = hh ?? (0.16 + d * 0.2);
    const mid = [lerp(a[0], b[0], 0.5), Math.max(a[1], b[1]) + hh, lerp(a[2], b[2], 0.5)];
    X.g.add(X.tube([[a[0], a[1] - 0.03, a[2]], [a[0], a[1] + 0.17, a[2]], [lerp(a[0], mid[0], 0.45), lerp(a[1] + 0.17, mid[1], 0.8), lerp(a[2], mid[2], 0.45)], mid, [lerp(b[0], mid[0], 0.45), lerp(b[1] + 0.17, mid[1], 0.8), lerp(b[2], mid[2], 0.45)], [b[0], b[1] + 0.17, b[2]], [b[0], b[1] - 0.03, b[2]]], 0.016, col, { seg: 40, r: 0.45 }));
    for (const p of [a, b]) { const hs = X.box(0.055, 0.13, 0.055, "#15171b", { r: 0.6 }); hs.position.set(p[0], p[1] + 0.005, p[2]); X.g.add(hs); }
  };
  // ---- Зөөврийн компьютер (Arduino IDE): дэлгэцийн канвас ----
  K.laptop = (w = 3.0) => {
    const g = G(), d = w * 0.68, sh = w * 0.63;
    g.add(X.rbox(w, 0.1, d, 0.04, "#3a3f47", { r: 0.45, m: 0.3 }));
    const kc = canvas(512, 256), k2 = kc.getContext("2d"); k2.fillStyle = "#2b2f36"; k2.fillRect(0, 0, 512, 256);
    for (let r = 0; r < 5; r++) for (let i = 0; i < 14; i++) { k2.fillStyle = "#16191e"; rr(k2, 8 + i * 35.6, 10 + r * 40, 31, 34, 4); k2.fill(); }
    k2.fillStyle = "#16191e"; rr(k2, 120, 210, 270, 34, 4); k2.fill();
    const kb = new T.Mesh(new T.PlaneGeometry(w * 0.86, d * 0.42), new T.MeshStandardMaterial({ map: tex(kc), roughness: 0.7 })); kb.rotation.x = -Math.PI / 2; put(g, kb, 0, 0.102, -d * 0.12);
    put(g, X.box(w * 0.3, 0.004, d * 0.2, "#4b5160", { r: 0.35 }), 0, 0.1, d * 0.28);
    const lid = G(); lid.position.set(0, 0.09, -d / 2 + 0.03); lid.rotation.x = -0.2; g.add(lid);
    lid.add(X.rbox(w, sh, 0.06, 0.04, "#2f343b", { r: 0.45, m: 0.3 }));
    const sw = w - 0.16, s2 = sh - 0.2, W = 1024, H = Math.round(1024 * s2 / sw), cv = canvas(W, H), ctx = cv.getContext("2d"), tx2 = tex(cv);
    const scr = new T.Mesh(new T.PlaneGeometry(sw, s2), new T.MeshBasicMaterial({ map: tx2, toneMapped: false })); put(lid, scr, 0, sh / 2 + 0.02, 0.032);
    return { g, cv, ctx, W, H, refresh() { tx2.needsUpdate = true; }, port: [-w / 2, 0.05, -d * 0.1] };
  };
  // ---- USB кабель ----
  K.cable = (pts, col = "#1f2937") => { X.g.add(X.tube(pts, 0.03, col, { seg: 60, r: 0.55 })); };
  return K;
}

/* ---------- Arduino IDE-ийн дэлгэц (зөөврийн компьютер) ---------- */
const KW1 = /^(void|int|float|for|if|else|while|return)$/, KW2 = /^(HIGH|LOW|OUTPUT|INPUT_PULLUP|A0)$/, KW3 = /^(pinMode|digitalWrite|digitalRead|analogWrite|analogRead|delay|map|constrain|Serial|println|print|begin|lcd|setCursor|init|backlight|String|LiquidCrystal_I2C)$/;
function codeLine(c, s, x, y) {
  const ci = s.indexOf("//"), code = ci >= 0 ? s.slice(0, ci) : s, com = ci >= 0 ? s.slice(ci) : "";
  for (const t of code.split(/(\b\w+\b|"[^"]*")/)) { if (!t) continue; c.fillStyle = t[0] === '"' ? "#005c5f" : KW1.test(t) ? "#00979c" : KW2.test(t) ? "#0ca1a6" : KW3.test(t) ? "#d35400" : "#434f54"; c.fillText(t, x, y); x += c.measureText(t).width; }
  if (com) { c.fillStyle = "#95a5a6"; c.fillText(com, x, y); }
}
function drawIDE(LP, o) {
  const c = LP.ctx, W = LP.W, H = LP.H;
  c.fillStyle = "#ffffff"; c.fillRect(0, 0, W, H);
  c.fillStyle = "#006468"; c.fillRect(0, 0, W, 46); tx(c, `${o.file} | Arduino IDE 2`, 16, 23, { s: 20, w: 700, c: "#e6fffd" });
  c.fillStyle = "#ecf1f1"; c.fillRect(0, 46, W, 50);
  [["✓", 30], ["→", 76]].forEach(([s, x], i) => { c.fillStyle = i === 1 && o.upl ? "#f39c12" : "#00979c"; c.beginPath(); c.arc(x, 71, 18, 0, TAU); c.fill(); tx(c, s, x, 72, { s: 22, w: 800, c: "#fff", a: "center" }); });
  rr(c, 110, 56, 300, 30, 6); c.fillStyle = "#fff"; c.fill(); tx(c, "Arduino Uno · COM3", 122, 71, { s: 17, w: 600, c: "#434f54" });
  const outH = Math.round(H * 0.3), codeTop = 100, codeH = H - outH - 30 - codeTop, lh = 25, n = Math.max(1, Math.floor(codeH / lh));
  const Ls = o.lines || [], st = clamp((o.hl >= 0 ? o.hl - Math.floor(n / 2) : 0), 0, Math.max(0, Ls.length - n));
  c.font = `600 18px ${MONO}`; c.textBaseline = "middle"; c.textAlign = "left";
  for (let i = 0; i < n && st + i < Ls.length; i++) { const li = st + i, y = codeTop + i * lh + lh / 2;
    if (li === o.hl) { c.fillStyle = "#fff3b0"; c.fillRect(0, y - lh / 2, W, lh); }
    c.fillStyle = "#a9b4b8"; c.textAlign = "right"; c.fillText(String(li + 1), 46, y); c.textAlign = "left"; codeLine(c, Ls[li], 60, y); }
  const oy = H - outH - 30; c.fillStyle = "#1f2a30"; c.fillRect(0, oy, W, outH); c.fillStyle = "#33434b"; c.fillRect(0, oy, W, 30);
  tx(c, o.outTitle || "Output", 14, oy + 15, { s: 17, w: 700, c: "#e2e8f0" });
  const OL = o.out || [], m = Math.floor((outH - 36) / 23); c.font = `600 17px ${MONO}`;
  OL.slice(-m).forEach((s, i) => { c.fillStyle = /^(⚠|warning)/.test(s) ? "#fbbf24" : /^(✗|error)/.test(s) ? "#f87171" : "#d1fae5"; c.fillText(String(s).slice(0, 88), 14, oy + 46 + i * 23); });
  c.fillStyle = "#006468"; c.fillRect(0, H - 30, W, 30); tx(c, o.status || "", 14, H - 15, { s: 16, w: 700, c: "#e6fffd" }); tx(c, "Uno · COM3", W - 14, H - 15, { s: 16, w: 600, c: "#a7f3ee", a: "right" });
  LP.refresh();
}

/* ======================= блок засварлагч (хажуугийн самбар) ======================= */
function editor(X, cf, hooks) {
  let rev = 0, prog = [], rows = [], selId = null, selRole = "head", box = null, hlId = -1, pal = cf.pal[0], open = true, gen = { L: [], at: new Map() }, lastHL = -1;
  const FS = "font:700 12px ui-monospace,Menlo,Consolas,monospace;border:0;border-radius:5px;padding:2px 3px;background:#fff;color:#0f172a;";
  const BS = "font:800 12.5px Manrope,system-ui,sans-serif;border:1px solid #cbd5e1;background:#fff;border-radius:8px;padding:5px 9px;cursor:pointer;color:#0f172a";
  function flat(list, d, par, out) {
    list.forEach((b, i) => { out.push({ b, role: "head", d, list, i, par }); if (BDEF[b.t][2]) { const me = { list, i }; flat(b.body, d + 1, me, out); if (b.t === "if" && b.els) { out.push({ b, role: "else", d, list, i, par }); flat(b.els, d + 1, me, out); } out.push({ b, role: "end", d, list, i, par }); } });
    return out;
  }
  const sel = (i, f, opts, v, mw) => `<select data-r="${i}" data-f="${f}"${f === "v" && opts.length === 2 ? ' title="HIGH — пинд 5 В (асаана), LOW — 0 В (унтраана)"' : ""} style="${FS}${mw ? `max-width:${mw}px;` : ""}">${opts.map(([a, n]) => `<option value="${esc(a)}"${String(a) === String(v) ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>`;
  const inp = (i, f, v, w = 52) => `<input data-r="${i}" data-f="${f}" value="${esc(v)}" style="${FS}width:${w}px;${opOk(v, cf) ? "" : "background:#fecaca;"}" spellcheck="false" autocomplete="off" maxlength="8">`;
  const pinOpts = () => { const o = []; for (let p = 13; p >= 2; p--) o.push([p, cf.pins[p] ? `${p} · ${cf.pins[p]}` : p === cf.btn ? `${p} · товч (оролт)` : `${p}`]); return o; };
  const varOpts = () => cf.vars.map((v) => [v, v]);
  const condH = (i, c) => (cf.conds.length > 1 ? sel(i, "c.k", cf.conds.map((k) => [k, k === "btn" ? "товч дарагдсан" : k === "nbtn" ? "товч дарагдаагүй" : "хувьсагч харьцуулах"]), c.k) : "") + (c.k === "cmp" ? sel(i, "c.a", varOpts(), c.a) + sel(i, "c.op", OPS.map((o) => [o, o]), c.op) + inp(i, "c.b", c.b, 44) : "");
  function rowHTML(r, i) {
    const b = r.b, col = BDEF[b.t][1], base = `margin:2px 0 2px ${r.d * 18}px;padding:4px 7px;border-radius:8px;background:${col};color:#fff;font:800 12.5px/1.65 Manrope,system-ui,sans-serif;display:flex;flex-wrap:wrap;gap:4px;align-items:center;cursor:pointer;`;
    if (r.role === "end") return `<div data-row="${i}" style="${base}padding:0 9px;font-size:11px;opacity:.82">└ ${b.t === "if" ? "хэрэв — төгсгөл" : "давталт — төгсгөл"}</div>`;
    if (r.role === "else") return `<div data-row="${i}" style="${base}padding:1px 9px">үгүй бол (else)</div>`;
    let h = "";
    switch (b.t) {
      case "write": h = `● пин ${sel(i, "pin", pinOpts(), b.pin, 150)} ← ${sel(i, "v", [[1, "HIGH ▲"], [0, "LOW ▼"]], b.v)}`; break;
      case "pwm": h = `∿ PWM пин ${sel(i, "pin", pinOpts(), b.pin, 150)} ← ${inp(i, "e", b.e)}<small style="opacity:.85">0…255</small>`; break;
      case "delay": h = `⏱ хүлээх ${inp(i, "ms", b.ms, 58)} мс`; break;
      case "wait": h = `⏳ ${condH(i, b.c)} болтол хүлээх`; break;
      case "if": h = `◆ хэрэв ${condH(i, b.c)} бол <label style="display:inline-flex;gap:3px;align-items:center;font-size:11.5px;cursor:pointer"><input type="checkbox" data-r="${i}" data-f="els"${b.els ? " checked" : ""}>үгүй бол</label>`; break;
      case "repeat": h = `↻ ${inp(i, "n", b.n, 44)} удаа давтах`; break;
      case "set": h = `▣ ${sel(i, "v", varOpts(), b.v)} = ${inp(i, "e", b.e)}`; break;
      case "add": h = `▣ ${sel(i, "v", varOpts(), b.v)} = ${esc(b.v)} + ${inp(i, "e", b.e, 44)}`; break;
      case "read": h = `🌡 ${sel(i, "v", varOpts(), b.v)} ← температур (LM35, A0), °C`; break;
      case "map": h = `ƒ ${sel(i, "v", varOpts(), b.v)} = map(${sel(i, "s", varOpts(), b.s)}: ${inp(i, "a", b.a, 38)}…${inp(i, "b", b.b, 38)} → 0…255)`; break;
      case "print": h = `✎ ${sel(i, "dev", [["ser", "Serial monitor"], ["lcd1", "LCD 1-р мөр"], ["lcd2", "LCD 2-р мөр"]], b.dev)} ← ${sel(i, "e", varOpts(), b.e)}`; break;
    }
    return `<div data-row="${i}" style="${base}">${h}</div>`;
  }
  function render() {
    if (!box) return;
    rev++; rows = flat(prog, 0, null, []);
    box.innerHTML = `<div style="font:600 12.5px/1.4 Manrope,system-ui,sans-serif;color:#0f172a">
      ${hooks.top ? hooks.top() : ""}<div style="display:flex;justify-content:space-between;align-items:center;margin:2px 0 6px"><b style="font-size:13.5px">Блок программ</b><span data-m="cnt" style="color:#64748b;font-size:11.5px"></span></div>
      <div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px"><select data-m="pal" aria-label="Блокийн төрөл" style="${FS}border:1px solid #cbd5e1;flex:1 1 180px;padding:5px">${cf.pal.map((k) => `<option value="${k}"${k === pal ? " selected" : ""}>${esc(BDEF[k][0])}</option>`).join("")}</select><button type="button" data-m="add" style="${BS}">＋ Нэмэх</button><button type="button" data-m="up" title="Дээш зөөх" aria-label="Дээш" style="${BS}">▲</button><button type="button" data-m="dn" title="Доош зөөх" aria-label="Доош" style="${BS}">▼</button><button type="button" data-m="del" title="Устгах" aria-label="Устгах" style="${BS}">✕</button></div>
      <div style="background:#f1f5f9;border:1px solid #e2e8f0;border-radius:10px;padding:6px;max-height:380px;overflow:auto">
        <div style="background:#b45309;color:#fff;border-radius:10px 10px 4px 4px;padding:4px 9px;font-weight:800;margin-bottom:2px">▶ void loop() — дахин дахин давтагдана</div>
        ${rows.map(rowHTML).join("") || `<div style="color:#64748b;padding:8px">Хоосон. Дээрх жагсаалтаас блок сонгоод «＋ Нэмэх» дарна уу.</div>`}
      </div>
      <div data-m="msg" style="margin:6px 0 4px;font-size:12px"></div>
      ${hooks.extra ? hooks.extra() : ""}
      <details data-m="det"${open ? " open" : ""}><summary style="cursor:pointer;font-weight:800">Arduino C код (зөвхөн унших)</summary><pre data-m="code" style="font:600 11px/1.45 ui-monospace,Menlo,Consolas,monospace;background:#0f172a;color:#e2e8f0;border-radius:8px;padding:8px;max-height:300px;overflow:auto;white-space:pre;margin:6px 0 0"></pre></details>
      <p style="color:#64748b;font-size:11.5px;margin:6px 0 0">Мөрөн дээр дарж сонгоно. «＋ Нэмэх» — сонгосон блокийн дараа нэмнэ; «хэрэв»/«давтах»-ын толгой эсвэл «үгүй бол» мөрийг сонгосон бол дотор нь нэмнэ. Улаан нүд — буруу утга.</p></div>`;
    paint(); code(); msg();
  }
  function paint() {
    if (!box) return;
    box.querySelectorAll("[data-row]").forEach((el) => { const r = rows[+el.dataset.row]; if (!r) return; const s = r.b.id === selId && r.role === selRole, h = r.role === "head" && r.b.id === hlId;
      el.style.outline = s ? "3px solid #0f172a" : ""; el.style.outlineOffset = s ? "1px" : ""; el.style.boxShadow = h ? "0 0 0 3px #facc15, 0 0 12px #facc15" : ""; });
  }
  function code() {
    gen = genC(prog, cf); lastHL = -1;
    const pre = box && box.querySelector('[data-m="code"]'); if (!pre) return;
    pre.innerHTML = gen.L.map((l, i) => `<div data-ln="${i}">${esc(l) || " "}</div>`).join(""); codeHL();
  }
  function codeHL() { const pre = box && box.querySelector('[data-m="code"]'); if (!pre) return; const li = gen.at.has(hlId) ? gen.at.get(hlId) : -1; if (li === lastHL) return;
    const o = pre.querySelector(`[data-ln="${lastHL}"]`); if (o) o.style.background = ""; const n = pre.querySelector(`[data-ln="${li}"]`); if (n) n.style.background = "#854d0e"; lastHL = li; }
  function msg() {
    const m = box && box.querySelector('[data-m="msg"]'); if (!m) return; const n = countB(prog);
    box.querySelector('[data-m="cnt"]').textContent = `${n}/60 блок`;
    const { errs } = checkProg(prog, cf), d = hooks.dirty();
    m.innerHTML = errs.length ? `<span style="color:#b91c1c;font-weight:800">✗ ${esc(errs[0])}</span>` : d ? `<span style="color:#b45309;font-weight:800">● Программ өөрчлөгдсөн — «Upload» дарж самбарт ачаална уу</span>` : `<span style="color:#047857;font-weight:800">✓ Самбарт ачаалсан программтай ижил</span>`;
  }
  const selRow = () => rows.find((r) => r.b.id === selId && r.role === selRole) || null;
  function op(m) {
    const r = selRow();
    if (m === "add") {
      if (countB(prog) >= 60) return X.note("Блок хэт олон байна (60-аас ихгүй)", true);
      const nb = BDEF[pal][3](cf);
      if (!r) prog.push(nb); else if (r.role === "head" && BDEF[r.b.t][2]) r.b.body.unshift(nb); else if (r.role === "else") r.b.els.unshift(nb); else r.list.splice(r.i + 1, 0, nb);
      selId = nb.id; selRole = "head";
    } else if (!r) return X.note("Эхлээд блокийн мөр дээр дарж сонгоно уу");
    else if (m === "del") { r.list.splice(r.i, 1); const nx = r.list[r.i] || r.list[r.i - 1]; selId = nx ? nx.id : null; selRole = "head"; }
    else { const Ls = r.list, i = r.i, b = Ls[i];
      if (m === "up") { if (i > 0) { Ls[i] = Ls[i - 1]; Ls[i - 1] = b; } else if (r.par) { Ls.splice(i, 1); r.par.list.splice(r.par.i, 0, b); } }
      else { if (i < Ls.length - 1) { Ls[i] = Ls[i + 1]; Ls[i + 1] = b; } else if (r.par) { Ls.splice(i, 1); r.par.list.splice(r.par.i + 1, 0, b); } }
      selId = b.id; selRole = "head"; }
    changed(true);
  }
  function changed(struct) { hooks.edit(); if (struct) render(); else { code(); msg(); } }
  function onField(e) {
    const t = e.target; if (t.dataset.m === "pal") { pal = t.value; return; }
    if (t.dataset.r == null) return; const r = rows[+t.dataset.r]; if (!r) return;
    const b = r.b, f = t.dataset.f, isSel = t.tagName === "SELECT";
    if (isSel && e.type !== "change") return;
    if (f === "els") { if (e.type !== "change") return; b.els = t.checked ? (b.els || []) : null; selId = b.id; selRole = "head"; changed(true); return; }
    let v = t.value; if (f === "pin" || (f === "v" && b.t === "write")) v = +v;
    if (f.startsWith("c.")) { const k = f.slice(2); b.c[k] = v; if (k === "k" && v === "cmp") Object.assign(b.c, { a: b.c.a || cf.vars[0], op: b.c.op || ">", b: b.c.b ?? "0" }); }
    else b[f] = v;
    if (!isSel) { t.style.background = opOk(v, cf) ? "#fff" : "#fecaca"; changed(false); } else changed(true);
  }
  return {
    mount(el) {
      box = el; box.hidden = false;
      box.addEventListener("click", (e) => {
        const mb = e.target.closest("button[data-m]"); if (mb) { op(mb.dataset.m); return; }
        if (e.target.closest("select,input,label,summary,pre")) return;
        const rw = e.target.closest("[data-row]"); if (rw) { const r = rows[+rw.dataset.row]; if (r) { if (r.b.id === selId && r.role === selRole) selId = null; else { selId = r.b.id; selRole = r.role; } paint(); } }
      });
      box.addEventListener("input", onField); box.addEventListener("change", onField);
      box.addEventListener("toggle", (e) => { if (e.target.dataset && e.target.dataset.m === "det") open = e.target.open; }, true);
      render();
    },
    set(p) { prog = p; bumpUID(prog); selId = null; render(); },
    get prog() { return prog; },
    get gen() { return gen; },
    hl(id) { if (id === hlId) return; hlId = id; paint(); codeHL(); },
    msg, render, get rev() { return rev; },
    box: () => box,
  };
}

/* ======================= traffic — гэрлэн дохио программчлах ======================= */
const CFT = { sketch: "traffic_light.ino", pins: { 8: "явган ногоон", 9: "явган улаан", 10: "машины ногоон", 11: "машины шар", 12: "машины улаан", 13: "L — самбарын LED" }, btn: 2, vars: ["n", "ms", "req"], fl: new Set(), pal: ["write", "delay", "wait", "if", "repeat", "set", "add"], conds: ["btn", "nbtn", "cmp"], defPin: 12 };
const LP = [12, 11, 10, 9, 8]; // код дахь битийн дараалал: 0 машин У, 1 Ш, 2 Н, 3 явган У, 4 явган Н
const CARN = ["бүгд унтарсан", "УЛААН", "ШАР", "УЛААН+ШАР", "НОГООН", "УЛААН+НОГООН", "ШАР+НОГООН", "бүгд асаалттай"], PEDN = ["унтарсан", "УЛААН", "НОГООН", "У+Н"];
const CARS = ["унтарсан", "УЛААН", "ШАР", "У+Ш", "НОГООН", "У+Н", "Ш+Н", "У+Ш+Н"]; // шууд заалтын нарийн нүдэнд багтах богино нэр
const PED_STD = () => [B.W(12, 0), B.W(10, 1), B.W(9, 1), B.W(8, 0)];
const TT = {
  blink: { n: "Blink: улаан LED 1 с асах / 1 с унтрах", p: () => [B.W(12, 1), B.D(1000), B.W(12, 0), B.D(1000)] },
  cyc_bug: { n: "Гэрлэн дохио — алдаатай (delay дутуу)", p: () => [B.W(10, 1), B.D(5000), B.W(10, 0), B.W(11, 1), B.W(11, 0), B.W(12, 1), B.D(5000), B.W(12, 0)] },
  cyc_pin: { n: "Гэрлэн дохио — алдаатай (буруу пин)", p: () => [B.W(10, 1), B.D(5000), B.W(10, 0), B.W(7, 1), B.D(2000), B.W(7, 0), B.W(12, 1), B.D(5000), B.W(12, 0)] },
  cyc_ok: { n: "Гэрлэн дохио — зөв (5 / 2 / 5 с)", p: () => [B.W(10, 1), B.D(5000), B.W(10, 0), B.W(11, 1), B.D(2000), B.W(11, 0), B.W(12, 1), B.D(5000), B.W(12, 0)] },
  ped_once: { n: "Явган гарц — алдаатай (товч алгасна)", p: () => [...PED_STD(), B.D(5000), B.IF(BTN(), [B.W(10, 0), B.W(11, 1), B.D(2000), B.W(11, 0), B.W(12, 1), B.D(1000), B.W(9, 0), B.W(8, 1), B.D(5000), B.W(8, 0), B.W(9, 1), B.D(1000)])] },
  ped_ok: { n: "Явган гарц — зөв (дуудлагыг санана)", p: () => [...PED_STD(), B.S("req", 0), B.R(50, [B.D(100), B.IF(BTN(), [B.S("req", 1)])]), B.IF(CMP("req", "==", 0), [B.WT(BTN())]), B.W(10, 0), B.W(11, 1), B.D(2000), B.W(11, 0), B.W(12, 1), B.D(1000), B.W(9, 0), B.W(8, 1), B.D(4000), B.R(4, [B.W(8, 0), B.D(250), B.W(8, 1), B.D(250)]), B.W(8, 0), B.W(9, 1), B.D(1000)] },
  empty: { n: "Хоосон — өөрөө угсрах", p: () => [] },
};
const TASK = {
  blink: { n: "1. Blink — LED анивчуулах", tpl: "blink", dur: 20, goal: "Машины улаан LED-ийг (пин 12) 1 с асааж, 1 с унтраадаг программ бич." },
  cycle: { n: "2. Гэрлэн дохионы цикл", tpl: "cyc_bug", dur: 40, goal: "Машины гэрэл: НОГООН 5 с → ШАР 2 с → УЛААН 5 с гэж тасралтгүй давтагдана. Нэг удаад зөвхөн нэг гэрэл." },
  ped: { n: "3. Явган хүний гарц (товчтой)", tpl: "ped_once", dur: 60, goal: "Машинд ногоон (≥ 5 с). Явган хүн товч дарвал: шар 2 с → улаан → явган ногоон ≥ 4 с. Дуудлагыг алдахгүй (≤ 12 с-д хариулна), дуудлагагүй бол машиныг зогсоохгүй, хэзээ ч зэрэг ногоон асахгүй." },
};
const PRESSES = [[1.0, 1.4], [24.0, 24.4]]; // шалгагч: явган хүн 1.0 ба 24.0 с-т товчийг 0.4 с дарна
function segsOf(codes, part, f) {
  const out = [], N = codes.length; let c = null, s = 0, np = 0;
  for (let k = 0; k < N; k++) { const v = f(codes[k]); if (v !== c) { if (c !== null) out.push({ c, a: s / 100, b: k / 100, d: (k - s) / 100, fl: np / (k - s) }); c = v; s = k; np = 0; } if (part[k]) np++; }
  if (c !== null) out.push({ c, a: s / 100, b: N / 100, d: (N - s) / 100, fl: np / Math.max(1, N - s), open: 1 });
  return out;
}
function simTraffic(prog, dur, presses) {
  const M = mk(clone(prog), CFT), acc = new Float64Array(14), duty = new Float32Array(14), N = Math.round(dur * 100), codes = new Uint8Array(N), part = new Uint8Array(N);
  const env = { btn: (t) => presses.some(([a, b]) => t >= a * 1000 && t < b * 1000), adc: () => 0, print() {} };
  for (let k = 0; k < N; k++) { bucket(M, (k + 1) * 10, env, acc, duty, 40); let code = 0, pt = 0; for (let j = 0; j < 5; j++) { const d = duty[LP[j]]; if (d > 0.5) code |= 1 << j; if (d > 0.08 && d < 0.92) pt = 1; } codes[k] = code; part[k] = pt; }
  return { M, codes, part, N };
}
function judge(task, c, d) {
  const car = c & 7, ped = (c >> 3) & 3, near = (a, b, t) => Math.abs(a - b) <= t;
  if (task === "blink") return ["1.00 ± 0.10", near(d, 1, 0.1) ? "✓" : "✗"];
  if (task === "cycle") { const want = { 4: 5, 2: 2, 1: 5 }[car]; return want ? [`${want}.00 ± 0.25`, near(d, want, 0.25) ? "✓" : "✗"] : ["нэг гэрэл", "✗"]; }
  if ((ped & 2) && (car & 6)) return ["зэрэг ногоон хориотой", "✗ АЮУЛ"];
  if ((ped & 2) && !(car & 1)) return ["машинд улаан байх ёстой", "✗"];
  if (car === 2) return ["≥ 1.5", d >= 1.5 ? "✓" : "✗"];
  if (car === 4) return ["≥ 5", d >= 5 ? "✓" : "✗"];
  if (ped & 2) return ["явган (нийт ≥ 4)", "·"];
  return ["—", "·"];
}
function anaTraffic(task, R) {
  const { codes, part, M, N } = R, items = [], hint = [], near = (a, b, t) => Math.abs(a - b) <= t, avg = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
  const ext = []; for (let p = 2; p < 14; p++) if (M.tch[p] && !CFT.pins[p]) ext.push(p);
  if (ext.length) hint.push(`Пин ${ext.join(", ")}-д юу ч холбогдоогүй (машин: 12 улаан, 11 шар, 10 ногоон; явган: 9 улаан, 8 ногоон).`);
  [[12, "машины улаан"], [11, "шар"], [10, "машины ногоон"], [9, "явган улаан"], [8, "явган ногоон"]].forEach(([p, n]) => { if (M.pulse[p]) hint.push(`Пин ${p} (${n}) асаад тэр дороо унтарч байна (${M.pulse[p]} удаа) — асаасны дараа delay дутуу.`); });
  let anyW = 0; for (let p = 8; p <= 12; p++) anyW += M.tch[p];
  if (!anyW) hint.push("Программ гэрлийн пинүүдэд (8–12) юу ч бичихгүй байна — блок нэмнэ үү.");
  else if (M.busy > N * 0.3) hint.push("loop() delay-гүй эргэлдэж байна — LED-үүд маш хурдан анивчиж, бүдэг гэрэлтэнэ.");
  if (task === "blink") {
    const s = segsOf(codes, part, (c) => c & 1).filter((x) => !x.open && x.d >= 0.03), on = s.filter((x) => x.c).map((x) => x.d), off = s.filter((x) => !x.c && x.a > 0).map((x) => x.d);
    if (!M.tch[12]) hint.push("Пин 12-т (машины улаан) бичдэг блок алга.");
    items.push([on.length >= 3, `Улаан LED ${on.length} удаа асав (20 с-д ≥ 3)`]);
    items.push([on.length > 0 && on.every((d) => near(d, 1, 0.1)), `Асаалттай: ${on.length ? f2(avg(on)) + " с" : "—"} (1.00 ± 0.10 с)`]);
    items.push([off.length > 0 && off.every((d) => near(d, 1, 0.1)), `Унтраалттай: ${off.length ? f2(avg(off)) + " с" : "—"} (1.00 ± 0.10 с)`]);
    items.push([!s.some((x) => x.fl > 0.5 && x.d > 0.2), "Гэрэл бүдгэрэхгүй, тод асна"]);
  } else if (task === "cycle") {
    const sig = segsOf(codes, part, (c) => c & 7).filter((x) => !x.open && x.d >= 0.05), bad = sig.filter((x) => ![1, 2, 4].includes(x.c));
    items.push([!bad.length && sig.length > 0, bad.length ? `Хоёр гэрэл зэрэг эсвэл бүгд унтарсан үе ${bad.length} (${bad[0].a.toFixed(1)} с: ${CARN[bad[0].c]})` : sig.length ? "Нэг удаад яг нэг гэрэл асна" : "Машины гэрэл огт солигдсонгүй"]);
    const NX = { 4: 2, 2: 1, 1: 4 }; let wrong = 0; for (let i = 1; i < sig.length; i++) if (NX[sig[i - 1].c] !== sig[i].c) wrong++;
    items.push([!wrong && sig.length >= 3, wrong ? `Дараалал ${wrong} удаа буруу (зөв: ногоон → шар → улаан → ногоон)` : sig.length >= 3 ? "Дараалал зөв: ногоон → шар → улаан" : "Гэрлийн солилт хангалтгүй"]);
    for (const [c, want, n] of [[4, 5, "Ногоон"], [2, 2, "Шар"], [1, 5, "Улаан"]]) { const ds = sig.filter((x) => x.c === c).map((x) => x.d); items.push([ds.length > 0 && ds.every((d) => near(d, want, 0.25)), `${n}: ${ds.length ? f2(avg(ds)) + " с" : "асаагүй"} (${want}.00 ± 0.25 с)`]); }
    let cyc = 0; for (let i = 2; i < sig.length; i++) if (sig[i].c === 1 && sig[i - 1].c === 2 && sig[i - 2].c === 4) cyc++;
    items.push([cyc >= 2, `Бүтэн цикл: ${cyc} (40 с-д ≥ 2)`]);
    if (!sig.some((x) => x.c === 2) && M.tch[11] && M.pulse[11]) hint.unshift("Шар гэрэл асаад шууд унтарч байна: «пин 11 ← HIGH»-ийн дараа «хүлээх 2000 мс» блок нэм.");
    if (!M.tch[11]) hint.push("Шар гэрэл (пин 11)-д бичдэг блок алга.");
  } else {
    let conf = 0, dark = 0, noRed = 0; const ph = []; let op = null, gap = 0;
    for (let k = 0; k < N; k++) { const c = codes[k]; if ((c & 16) && (c & 6)) conf++; else if ((c & 16) && !(c & 1)) noRed++;
      if (c & 16) { if (!op) op = [k, k]; op[1] = k; gap = 0; } else if (op) { if ((c & 8) || ++gap > 60) { ph.push(op); op = null; gap = 0; } }
      if (!(c & 24) && !op) dark++; }
    if (op) ph.push(op);
    const P = ph.map(([a, b]) => ({ a: a / 100, b: (b + 1) / 100, open: b >= N - 2 }));
    items.push([conf === 0, conf ? `АЮУЛ: машин ба явган хүнд ${(conf / 100).toFixed(2)} с зэрэг ногоон/шар асав` : "Машин ба явган хүнд хэзээ ч зэрэг ногоон асахгүй"]);
    if (P.length) items.push([noRed < 5, noRed < 5 ? "Явган ногоон үед машинд улаан асна" : `Явган ногоон үед машины улаан ${(noRed / 100).toFixed(2)} с унтраалттай байв — машинд зогсох дохио алга`]);
    const resp = PRESSES.map(([pa]) => { const q = P.find((x) => x.b > pa); return q ? Math.max(0, q.a - pa) : Infinity; });
    items.push([resp.every((r) => r <= 12), "Дуудлагад хариулсан: " + PRESSES.map(([pa], i) => `${pa.toFixed(1)} с → ${isFinite(resp[i]) ? "+" + resp[i].toFixed(1) + " с" : "хариугүй"}`).join("; ") + " (≤ 12 с)"]);
    let unreq = 0, prevEnd = -1; for (const q of P) { if (!PRESSES.some(([pa]) => pa > prevEnd - 0.01 && pa <= q.a + 0.01)) unreq++; prevEnd = q.b; }
    items.push([P.length > 0 && unreq === 0, unreq ? `Дуудлагагүй үед ${unreq} удаа явган ногоон асав (машиныг дэмий зогсоосон)` : P.length ? "Дуудлагагүй үед машин зогсохгүй" : "Явган ногоон гэрэл огт асаагүй"]);
    const car = segsOf(codes, part, (c) => c & 7).filter((x) => x.d >= 0.05); let badY = 0, nR = 0;
    for (let i = 1; i < car.length; i++) if (car[i].c === 1) { nR++; if (!(car[i - 1].c === 2 && car[i - 1].d >= 1.5)) badY++; }
    items.push([nR > 0 && badY === 0, nR ? (badY ? `Улаан асахын өмнө шар (≥ 1.5 с) ${badY} удаа дутуу` : "Улаан асахын өмнө шар ≥ 1.5 с асна") : "Машины улаан огт асаагүй"]);
    const shortP = P.filter((q) => !q.open && q.b - q.a < 4);
    if (P.length) items.push([!shortP.length, shortP.length ? `Явган ногоон хэт богино: ${f2(shortP[0].b - shortP[0].a)} с (≥ 4 с)` : `Явган ногоон: ${P.filter((q) => !q.open).map((q) => f2(q.b - q.a)).join(", ") || "—"} с (≥ 4 с)`]);
    const gs = car.filter((x) => x.c === 4), shortG = gs.filter((x) => !x.open && x.d < 4.95);
    items.push([gs.length > 0 && !shortG.length, gs.length ? (shortG.length ? `Машины ногоон хэт богино: ${f2(shortG[0].d)} с (≥ 5 с)` : "Машинд дор хаяж 5 с ногоон") : "Машины ногоон асаагүй"]);
    items.push([dark < 60, dark < 60 ? "Явган гэрэл үргэлж (улаан эсвэл ногоон) асна" : `Явган гэрэл ${(dark / 100).toFixed(1)} с бүрэн унтарсан`]);
    if (resp.some((r) => !isFinite(r) || r > 12)) { let rb = false; walk(M.prog, (b) => { if (b.c && b.c.k !== "cmp") rb = true; });
      hint.push(rb ? "Товч дарах мөчид программ delay дотор байвал товчийг уншихгүй — дуудлага алдагдана. Ногоон үед 100 мс тутам товч шалгаж, дуудлагыг «req» хувьсагчид санаарай (жишээ программ: «Явган гарц — зөв»)." : "Программ товчийг (пин 2) огт уншихгүй байна — «хэрэв товч дарагдсан бол» эсвэл «товч дарагдсан болтол хүлээх» блок нэмээрэй."); }
  }
  return { items, hint, ok: items.every((x) => x[0]) };
}

function traffic(X) {
  const K = kit(X), T = X.T, cf = CFT;
  /* ---- 3D ---- */
  const U = K.uno(); X.add(U.g, -3.0, 0, 0.9); X.tag(U.g, "Arduino Uno R3 (ATmega328P, 16 МГц) — 14 дижитал пин (6 нь PWM ~), 6 аналог оролт");
  const BBo = K.bb(); X.add(BBo.g, -0.3, 0, 0.9); X.tag(BBo.g, "Туршилтын хавтан: a–e (f–j) мөрийн 5 нүх босоогоороо холбоотой, «+» «−» шугам хэвтээгээрээ");
  const LAP = K.laptop(3.0); X.add(LAP.g, -2.0, 0, -2.05, 0.12); X.tag(LAP.g, "Компьютер: Arduino IDE — блок программаас үүссэн C кодыг хөрвүүлж USB-ээр ачаална");
  const hw = (cc, r) => K.W(BBo.g, BBo.hole(cc, r)), uw = (k) => K.W(U.g, U.hole(k));
  const LEDC = ["#ef4444", "#facc15", "#22c55e", "#ef4444", "#22c55e"], WIRE = ["#dc2626", "#eab308", "#16a34a", "#f97316", "#0ea5e9"], leds = [];
  LP.forEach((pin, j) => {
    const c0 = 2 + 5 * j, L1 = K.led(LEDC[j]); const a = hw(c0, "g"), b = hw(c0 + 1, "g"); L1.g.position.set((a[0] + b[0]) / 2, a[1], a[2]); X.g.add(L1.g); leds.push(L1);
    X.tag(L1.g, `LED (${cf.pins[pin]}) — пин ${pin}; урт хөл (анод) ${c0}-р багана, богино хөл (катод) ${c0 + 1}-р багана`);
    const R1 = K.res(0.242, ["#dc2626", "#dc2626", "#7c2d12", "#c9a227"]), r1 = hw(c0 + 1, "i"), r2 = hw(c0 + 1, "-t"); R1.position.set(r1[0], r1[1], (r1[2] + r2[2]) / 2); R1.rotation.y = Math.PI / 2; X.g.add(R1);
    X.tag(R1, "Резистор 220 Ом (улаан-улаан-хүрэн-алт) — LED-ийн гүйдлийг ≈ 13 мА болгож хязгаарлана");
    K.jumper(uw("D" + pin), hw(c0, "j"), WIRE[j]);
  });
  K.jumper(uw("GNDd"), hw(1, "-t"), "#111827");
  const TB = K.tact(); { const a = hw(26, "e"), b = hw(28, "f"); TB.g.position.set((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2); X.g.add(TB.g); }
  K.jumper(uw("D2"), hw(26, "j"), "#a855f7"); K.jumper(hw(28, "a"), hw(28, "-b"), "#111827", 0.08); K.jumper(hw(29, "-t"), hw(29, "-b"), "#111827", 0.22);
  { const a = hw(30, "h"); ["#dc2626", "#eab308", "#16a34a", "#f97316", "#0ea5e9", "#111827"].forEach((cc, i) => { const dz = (i - 2.5) * 0.034; X.g.add(X.tube([[a[0], a[1] - 0.02, a[2] + dz], [a[0], a[1] + 0.14, a[2] + dz], [a[0] + 0.3, 0.16, a[2] + dz + 0.04], [1.35, 0.05, 0.36 + dz], [1.62, 0.09, 0.3 + dz]], 0.013, cc, { seg: 28 })); });
    X.tag(X.add(X.box(0.12, 0.09, 0.3, "#111827", { r: 0.5 }), 1.68, 0.06, 0.3), "Макетын гэрлүүд хавтангийн LED-үүдтэй зэрэгцээ холбогдсон (6 утастай кабель)"); }
  X.tag(TB.g, "Товч (пин 2, INPUT_PULLUP): дарагдаагүй үед HIGH, дарахад GND-д холбогдож LOW. Дарж үзээрэй", () => press());
  const LB = U.usb(); K.cable([[U.g.position.x + LB[0] - 0.05, LB[1], U.g.position.z + LB[2]], [-4.55, 0.05, 0.4], [-4.4, 0.04, -1.2], [-3.75, 0.05, -1.75], [-3.45, 0.05, -1.95]]);
  // ---- уулзварын загвар ----
  const DX = 4.0, base = X.add(X.box(4.8, 0.06, 6.4, "#cfae7e", { r: 0.8 }), DX, 0, 0); X.tag(base, "Гэрлэн дохионы загвар (масштабын макет)");
  X.add(X.box(1.6, 0.022, 6.4, "#3f444c", { r: 0.9 }), 4.2, 0.06, 0);
  X.add(X.box(1.8, 0.1, 6.4, "#c3c8cf", { r: 0.85 }), 2.5, 0.06, 0); X.add(X.box(1.4, 0.1, 6.4, "#c3c8cf", { r: 0.85 }), 5.7, 0.06, 0);
  for (let i = 0; i < 5; i++) X.add(X.box(0.17, 0.004, 0.78, "#f8fafc", { r: 0.6 }), 3.56 + i * 0.32, 0.082, -0.6);
  X.add(X.box(0.78, 0.004, 0.07, "#f8fafc"), 4.6, 0.082, 0.05);
  for (const z of [-2.8, -2.0, 0.8, 1.6, 2.4]) X.add(X.box(0.05, 0.004, 0.42, "#f8fafc"), 4.2, 0.082, z);
  const lampMat = (on) => K.own(on, { e: on, r: 0.35 });
  const mkHead = (x, z, ry, n, cols, h) => {
    const g = new T.Group(); X.add(g, x, 0.16, z, ry);
    g.add(X.cyl(0.045, 0.05, h, "#4b5563", { m: 0.5 }));
    const hh = n * 0.3 + 0.06, head = X.rbox(0.34, hh, 0.24, 0.04, "#1f2937", { r: 0.5 }); head.position.y = h - 0.1; g.add(head);
    const L2 = cols.map((cc, i) => { const m = lampMat(cc); m.color = X.col("#2a2a2a"); const y = h - 0.1 + hh - 0.18 - i * 0.3, d2 = K.put(g, K.cylZ(0.11, 0.03, m, { seg: 22 }), 0, y, 0.12); const vis = K.put(g, X.box(0.27, 0.025, 0.12, "#111827"), 0, y + 0.12, 0.17); vis.rotation.x = 0.25; return { m, y, d2 }; });
    return { g, L: L2 };
  };
  const CAR = mkHead(5.75, -1.45, 0, 3, ["#ff2d2d", "#ffc21a", "#22e36b"], 2.0); X.tag(CAR.g, "Машины гэрлэн дохио: дээрээс улаан (пин 12), шар (11), ногоон (10)");
  const PED = mkHead(2.75, -1.25, 0.75, 2, ["#ff2d2d", "#22e36b"], 1.6); X.tag(PED.g, "Явган хүний гэрэл: улаан (пин 9), ногоон (пин 8)");
  // явган гэрлийн дүрс (зогсож буй / алхаж буй хүн)
  PED.L.forEach((l, i) => { const cv = canvas(128, 128), c = cv.getContext("2d"); c.fillStyle = "#fff"; c.beginPath(); c.arc(64, 26, 12, 0, TAU); c.fill(); c.lineCap = "round"; c.lineWidth = 14; c.strokeStyle = "#fff";
    c.beginPath(); if (!i) { c.moveTo(64, 44); c.lineTo(64, 82); c.moveTo(64, 82); c.lineTo(52, 116); c.moveTo(64, 82); c.lineTo(76, 116); c.moveTo(64, 50); c.lineTo(44, 74); c.moveTo(64, 50); c.lineTo(84, 74); } else { c.moveTo(62, 44); c.lineTo(66, 80); c.lineTo(46, 114); c.moveTo(66, 80); c.lineTo(88, 108); c.moveTo(62, 52); c.lineTo(40, 70); c.moveTo(62, 52); c.lineTo(84, 66); } c.stroke();
    const fm = new T.MeshBasicMaterial({ map: K.tex(cv), transparent: true, depthWrite: false, toneMapped: false, color: X.col("#3a3a3a") }), fp = new T.Mesh(new T.PlaneGeometry(0.17, 0.17), fm); fp.position.set(0, l.y, 0.137); fp.renderOrder = 3; PED.g.add(fp); l.fig = fm; });
  // явган хүний товчны хайрцаг
  const pb = new T.Group(); X.add(pb, 5.22, 0.16, 0.05); pb.add(X.cyl(0.03, 0.03, 0.62, "#6b7280", { m: 0.5 }));
  K.put(pb, X.rbox(0.2, 0.28, 0.13, 0.03, "#facc15", { r: 0.45 }), 0, 0.46, 0); const pbB = K.put(pb, K.cylZ(0.045, 0.04, "#111827", { seg: 16 }), 0, 0.6, 0.075);
  const waitM = K.own("#7c2d12", { e: "#ff7a1a" }); K.put(pb, new T.Mesh(new T.BoxGeometry(0.12, 0.04, 0.012), waitM), 0, 0.71, 0.068);
  X.tag(pb, "Явган хүний дуудлагын товч — хавтан дээрх товчтой зэрэгцээ (пин 2). Дарж үзээрэй", () => press());
  // тоглоом машин
  const car = new T.Group(); X.add(car, 4.6, 0.083, 2.5);
  K.put(car, X.rbox(0.5, 0.18, 0.95, 0.06, "#2563eb", { r: 0.35, m: 0.2 }), 0, 0.05, 0); K.put(car, X.rbox(0.42, 0.17, 0.5, 0.07, "#93c5fd", { r: 0.15, m: 0.1 }), 0, 0.16, 0.06);
  for (const [x, z] of [[-0.24, -0.3], [0.24, -0.3], [-0.24, 0.3], [0.24, 0.3]]) K.put(car, K.cylX(0.085, 0.07, "#111827", { r: 0.8, seg: 16 }), x, 0.0, z);
  for (const x of [-0.15, 0.15]) K.put(car, X.box(0.08, 0.04, 0.02, "#fef9c3", { e: "#fef08a", ei: 0.6 }), x, 0.09, -0.48);
  X.tag(car, "Машин — ногоон гэрэлд явна, шар/улаанд зогсоол шугамын өмнө зогсоно");
  const man = new T.Group(); X.add(man, 5.75, 0.16, -0.6);
  const legs = [-1, 1].map((s) => K.put(man, X.cyl(0.022, 0.022, 0.2, "#1e3a8a"), s * 0.035, 0, 0)); K.put(man, X.cyl(0.07, 0.06, 0.24, "#e11d48", { r: 0.6 }), 0, 0.19, 0); K.put(man, X.sphere(0.06, "#f1c27d", { seg: 14 }), 0, 0.5, 0);
  X.tag(man, "Явган зорчигч — явган ногоон асахад гарцаар гарна");
  // шошго
  X.label("Arduino Uno", [-3.0, 0.55, 0.15]); X.label("LED + 220 Ом, товч", [-0.6, 0.62, 0.55]); X.label("Машины гэрэл", [5.75, 3.25, -1.45]); X.label("Явган хүний гэрэл", [2.75, 2.6, -1.25]);
  const lblWarn = X.label("⚠ АЮУЛ: зэрэг ногоон!", [4.2, 1.4, -0.6], { cls: "hot" }); lblWarn.show(false);
  const lblT = X.label("", [-2.0, 2.45, -2.5]);

  /* ---- төлөв ---- */
  const acc = new Float64Array(14), duty = new Float32Array(14), fAcc = new Float32Array(14), bright = new Float32Array(14);
  let M = null, up = null, run = 0, upT = 0, kb = 0, vTarget = 0, holdP = null, pid = 1 + Math.floor(Math.random() * 1e9), logLive = true, curCode = 0, ideSig = "", ideT = 0, ideUp = null, ideG = null, hlT = 0, plotT = 0, nPress = 0;
  let pgPrev = false, E = [], segC = -1, segT0 = 0, carZ = 2.5, carV = 0, manX = 5.75, manDir = -1, manWalk = 0, warnT = 0, warnM = 0, warned = false, out = ["Самбарт үйлдвэрийн Blink программ ажиллаж байна (пин 13)."];
  // товчны даралт: [id, эхлэл, төгсгөл] (виртуал мс). id — хамтрагчийн самбарт нэг л удаа давтагдахын тулд
  const PL = [], seenP = new Set();
  const pressed = () => { if (!M) return false; for (let i = PL.length - 1; i >= 0; i--) if (M.t >= PL[i][1] && M.t < PL[i][2]) return true; return false; };
  function addPress(dur, id) { if (!M) return null; const q = [id || ++pid, M.t, M.t + dur]; seenP.add(q[0]); PL.push(q); if (PL.length > 24) PL.shift(); return q; }
  const env = { btn: () => pressed(), adc: () => 0, print() {} };
  const BASEY = [4, 3, 2, 1, 0], COL = { on: X.col("#5a5a5a"), off: X.col("#2a2a2a"), fr: X.col("#ff6b6b"), fg: X.col("#7dffb0"), fo: X.col("#3a3a3a") };
  const ed = editor(X, cf, { dirty: () => !up || JSON.stringify(up) !== JSON.stringify(ed.prog), edit: () => { X.step(1); X.sync(); },
    top: () => `<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:7px 9px;margin:0 0 8px;font-size:12.5px;line-height:1.45"><b>Даалгавар.</b> ${esc((TASK[X.p.task] || TASK.cycle).goal)}</div>` });
  function press() { if (!addPress(500)) return X.note("Самбар ачаалагдаж байна — түр хүлээнэ үү"); nPress++; X.step(3); }
  function chartReset(t0) { E = BASEY.map((y) => [[t0, y]]); X.plotClear(); }
  function factory() { M = mk(FACTORY(), cf); run = 0; kb = 0; vTarget = 0; up = null; PL.length = 0; holdP = null; chartReset(0); segC = -1; }
  function startRun() { M = mk(clone(up), cf); run = 2; kb = 0; vTarget = 0; PL.length = 0; holdP = null; warned = false; segC = -1; segT0 = 0; chartReset(0); X.chartCfg({ xr: [0, 30] }); out.push("Done uploading. Самбар дахин асаж программ эхэллээ."); X.act("up", { n: "Дахин Upload", icon: "reset" }); }
  function upload() {
    const P = ed.prog, { errs, warns } = checkProg(P, cf);
    out = ["Compiling sketch…"];
    if (errs.length) { errs.forEach((e) => out.push("✗ error: " + e)); out.push("Compilation error — ачаалсангүй."); X.result(`<b style="color:#b91c1c">Компиляцын алдаа — самбарт ачаалсангүй</b><br>${errs.map((e) => "✗ " + esc(e)).join("<br>")}`); X.note(errs[0], true); ideSig = ""; return; }
    const g = genC(P, cf); { const sz = 924 + countB(P) * 22; out.push(`Sketch uses ${sz} bytes (${Math.round(sz / 322.56)}%) of program storage space. Maximum is 32256 bytes.`); }
    warns.forEach((w) => out.push("⚠ warning: " + w)); out.push("Uploading… avrdude: 115200 baud");
    X.result(warns.length ? `<b>Ачааллаа.</b> Анхааруулга:<br>${warns.map((w) => "⚠ " + esc(w)).join("<br>")}` : null);
    up = clone(P); run = 1; upT = 0; M = null; logLive = true; X.clearRows(); ed.msg(); X.step(0); X.step(2); ideSig = ""; void g;
  }
  function closeSeg(c, a, b) {
    const d = b - a; if (d < 0.05 || !logLive) return;
    const [ex, mk2] = judge(X.p.task, c, d);
    X.row([a.toFixed(2), CARN[c & 7], PEDN[(c >> 3) & 3], d.toFixed(2), ex, mk2]);
  }
  function onBucket(t) { // t — хэсгийн эхлэл, с
    let code = 0, pt = 0; for (let j = 0; j < 5; j++) { const d = duty[LP[j]]; if (d > 0.5) code |= 1 << j; if (d > 0.08 && d < 0.92) pt = 1; }
    for (let p = 2; p < 14; p++) fAcc[p] += duty[p];
    if (code !== segC) { if (segC >= 0 && run === 2) closeSeg(segC, segT0, t);
      if (logLive && run === 2) for (let j = 0; j < 5; j++) { const o = (segC >> j) & 1, n = (code >> j) & 1; if (segC < 0 || o !== n) { const A = E[j]; if (segC >= 0) A.push([t, BASEY[j] + o * 0.8]); A.push([t, BASEY[j] + n * 0.8]); if (A.length > 400) A.splice(0, A.length - 400); } }
      segC = code; segT0 = t; }
    curCode = code; void pt;
  }
  function stepBoard(dt) {
    if (run === 1) { upT += dt; U.mTX.emissiveIntensity = (upT * 14 % 1) < 0.5 ? 2.2 : 0; U.mRX.emissiveIntensity = (upT * 11 % 1) < 0.5 ? 2.2 : 0; U.mL.emissiveIntensity = (upT * 6 % 1) < 0.3 ? 2 : 0;
      for (const l of leds) l.set(0); if (upT > 1.3) { U.mTX.emissiveIntensity = U.mRX.emissiveIntensity = 0; startRun(); } return 0; }
    if (!M) return 0;
    vTarget += dt * (+X.p.spd || 1) * 1000; fAcc.fill(0); let nb = 0;
    while ((kb + 1) * 10 <= vTarget && nb < 120) { bucket(M, (kb + 1) * 10, env, acc, duty, 400); onBucket(kb / 100); kb++; nb++; }
    if (nb >= 120) vTarget = kb * 10;
    if (nb) for (let p = 2; p < 14; p++) bright[p] = fAcc[p] / nb;
    return nb;
  }
  function visuals(dt) {
    const vdt = run === 2 || run === 0 ? dt * (+X.p.spd || 1) : 0;
    LP.forEach((p, j) => leds[j].set(run === 1 ? 0 : bright[p]));
    if (run !== 1) U.mL.emissiveIntensity = bright[13] * 2.2;
    const lit = (i, p, L2) => { const b = run === 1 ? 0 : bright[p]; L2[i].m.emissiveIntensity = b * 2.6; L2[i].m.color.copy(b > 0.2 ? COL.on : COL.off); };
    lit(0, 12, CAR.L); lit(1, 11, CAR.L); lit(2, 10, CAR.L); lit(0, 9, PED.L); lit(1, 8, PED.L);
    PED.L[0].fig.color.copy(bright[9] > 0.2 && run !== 1 ? COL.fr : COL.fo); PED.L[1].fig.color.copy(bright[8] > 0.2 && run !== 1 ? COL.fg : COL.fo);
    const pr = pressed(); waitM.emissiveIntensity = pr ? 2.5 : 0; TB.cap.position.y = pr ? 0.08 : 0.105; pbB.position.z = pr ? 0.062 : 0.075;
    // машин: ногоон → явна; шар/улаан/унтарсан → зогсоол шугамын өмнө зогсоно
    const G_ = bright[10] > 0.5, Y_ = bright[11] > 0.5, front = carZ - 0.47, stopAt = 0.16;
    let vmax = 1.3; if (!G_ && front > stopAt - 0.02) { const dist = Math.max(0, front - stopAt); const canStop = !Y_ || dist > 0.25; if (canStop) vmax = Math.min(vmax, Math.sqrt(2 * 1.6 * dist)); }
    carV += clamp(vmax - carV, -2.5 * vdt, 1.2 * vdt); carV = Math.max(0, carV); carZ -= carV * vdt; if (carZ < -2.7) { carZ = 2.7; carV = 0.8; }
    car.position.z = carZ;
    // явган зорчигч
    const pg = bright[8] > 0.5 && run !== 1; if (manWalk === 0 && pg && !pgPrev) manWalk = 1; pgPrev = pg;
    if (manWalk) { manX += manDir * 0.8 * vdt; const goal = manDir < 0 ? 2.95 : 5.75; if ((manDir < 0 && manX <= goal) || (manDir > 0 && manX >= goal)) { manX = goal; manWalk = 0; manDir = -manDir; } }
    man.position.x = manX; man.rotation.y = manDir < 0 ? -Math.PI / 2 : Math.PI / 2; const sw = manWalk ? Math.sin(performance.now() / 110) * 0.5 : 0; legs[0].rotation.x = sw; legs[1].rotation.x = -sw;
    const danger = manWalk && manX > 3.35 && manX < 5.05 && front < 0.15 && carZ + 0.47 > -1.05 && carV > 0.2;
    if (danger) { warnT = 1.5; if (!warned) { warned = true; X.note("⚠ Явган хүн гарц дээр байхад машин орж ирлээ — явган ногооны үед машиныг улаанаар зогсооно уу!", true); } }
    warnT -= dt; const both = !!((curCode & 16) && (curCode & 6) && run === 2), wm = both ? 2 : warnT > 0 ? 1 : 0;
    if (wm !== warnM) { warnM = wm; if (wm) lblWarn.set(wm === 2 ? "⚠ АЮУЛ: зэрэг ногоон!" : "⚠ АЮУЛ: гарц дээр хүн байна!"); lblWarn.show(wm > 0); }
  }
  function ide(dt) {
    ideT -= dt; if (ideT > 0) return; ideT = 0.25;
    if (ideUp !== up) { ideUp = up; ideG = up ? genC(up, cf) : null; }
    const g = ideG, hl = g && M && run === 2 && g.at.has(M.cur) ? g.at.get(M.cur) : -1;
    const sig = [run, hl, out.length, out[out.length - 1], up ? 1 : 0].join("|"); if (sig === ideSig) return; ideSig = sig;
    drawIDE(LAP, { file: cf.sketch, lines: g ? g.L : ["// Blink — Uno-д үйлдвэрээс суусан жишээ", "void setup() {", "  pinMode(13, OUTPUT);", "}", "void loop() {", "  digitalWrite(13, HIGH);", "  delay(1000);", "  digitalWrite(13, LOW);", "  delay(1000);", "}"], hl, upl: run === 1, out, status: run === 1 ? "Uploading…" : run === 2 ? "Ажиллаж байна · виртуал цаг " + (M.t / 1000).toFixed(1) + " с" : "Бэлэн" });
  }
  function charts(dt) {
    plotT -= dt; if (plotT > 0 || run !== 2 || !logLive || !M) return; plotT = 0.25;
    const now = M.t / 1000; for (let j = 0; j < 5; j++) { const A = E[j]; X.plotSet(j, A.concat([[now, A[A.length - 1][1]]])); }
    X.chartCfg({ xr: [Math.max(0, now - 30), Math.max(30, now)] });
  }
  function doCheck() {
    const P = ed.prog, { errs } = checkProg(P, cf); if (errs.length) { X.result(`<b style="color:#b91c1c">Компиляцын алдаа</b><br>✗ ${esc(errs[0])}`); X.note(errs[0], true); return; }
    const tk = TASK[X.p.task], R = simTraffic(P, tk.dur, X.p.task === "ped" ? PRESSES : []), A = anaTraffic(X.p.task, R);
    logLive = false; X.clearRows();
    segsOf(R.codes, R.part, (c) => c & 31).filter((s) => s.d >= 0.05 && !s.open).slice(0, 40).forEach((s) => { const [ex, m2] = judge(X.p.task, s.c, s.d); X.row([s.a.toFixed(2), CARN[s.c & 7], PEDN[(s.c >> 3) & 3], s.d.toFixed(2), ex, m2]); });
    for (let j = 0; j < 5; j++) { const pts = [[0, BASEY[j] + (R.codes[0] >> j & 1) * 0.8]]; for (let k = 1; k < R.N; k++) { const o = R.codes[k - 1] >> j & 1, n = R.codes[k] >> j & 1; if (o !== n) pts.push([k / 100, BASEY[j] + o * 0.8], [k / 100, BASEY[j] + n * 0.8]); } pts.push([R.N / 100, BASEY[j] + (R.codes[R.N - 1] >> j & 1) * 0.8]); X.plotSet(j, pts); }
    X.chartCfg({ xr: [0, tk.dur] });
    const nOk = A.items.filter((x) => x[0]).length;
    X.result(`<b>${A.ok ? "✅ Даалгавар биелэв!" : `Шалгалт: ${nOk}/${A.items.length} шалгуур биелсэн`}</b> <small>(${tk.n}; ${tk.dur} с-ийн виртуал туршилт${X.p.task === "ped" ? ", товчийг 1.0 ба 24.0 с-т дарав" : ""})</small><br>` +
      A.items.map(([ok, t]) => `<span style="color:${ok ? "#047857" : "#b91c1c"};font-weight:700">${ok ? "✓" : "✗"}</span> ${esc(t)}`).join("<br>") + (A.hint.length ? `<br><b>Зөвлөгөө:</b> ${A.hint.map(esc).join(" ")}` : ""));
    X.step(4); if (A.ok) X.step(5);
  }
  function loadTpl(k) { ed.set((TT[k] || TT.empty).p()); }

  return {
    title: "Гэрлэн дохио программчлах: блок программ → Arduino",
    goal: "Arduino Uno-д холбосон машины (улаан, шар, ногоон) ба явган хүний (улаан, ногоон) гэрэл, товчийг <b>блокоор программчлах</b>: дараалал, хугацаа (delay), нөхцөл (товч), давталт, хувьсагч. Программыг самбарт ачаалж (Upload) виртуал цагаар ажиллуулаад, автомат шалгагчаар даалгаврын шаардлагыг хангаж буйг батлах; түгээмэл алдааг (delay дутуу, буруу пин, товч алгасах) олж засах.",
    kit: ["Arduino Uno R3 (ATmega328P, 16 МГц), USB кабель, компьютер (Arduino IDE)", "Туршилтын хавтан 400 нүхтэй, холбох утас", "LED 5 мм: улаан 2, шар 1, ногоон 2", "Резистор 220 Ом × 5 (улаан-улаан-хүрэн-алт)", "Тактил товч 6×6 мм (INPUT_PULLUP)", "Гэрлэн дохио ба явган хүний гарцны макет"],
    theory: "<p><b>Микроконтроллер</b> — нэг чип дээрх жижиг компьютер: процессор, санах ой, оролт/гаралтын пин. Arduino программ хоёр хэсэгтэй: <code>setup()</code> нэг удаа (пинийн горим), <code>loop()</code> тасралтгүй дахин дахин ажиллана.</p>" +
      "<p><b>digitalWrite(пин, HIGH)</b> — пинд 5 В өгч LED асаана, <b>LOW</b> — 0 В. <b>delay(мс)</b> — тухайн хугацаанд программыг зогсооно: 1 с = 1000 мс. Delay-гүй бол команд хэдхэн микросекундэд биелж, гэрэл анивчсан ч нүдэнд харагдахгүй.</p>" +
      "<p><b>LED-ийн резистор:</b> R = (U − U<sub>LED</sub>) / I = (5 − 2) / 0.015 = 200 Ом → ойрын стандарт утга <b>220 Ом</b>; тэгвэл I = 3 / 220 ≈ 13.6 мА. Резисторгүй бол гүйдэл хэт их болж LED, пин гэмтэнэ (пин бүр ≤ 20 мА).</p>" +
      "<p><b>Товч, INPUT_PULLUP:</b> дотоод 20–50 кОм резистор пинийг 5 В руу татна → товч дарагдаагүй үед <code>digitalRead(2) == HIGH</code>, дарахад пин GND-д холбогдож <code>LOW</code> болно.</p>" +
      "<p><b>Товчийг байнга шалгах (polling):</b> <code>delay(5000)</code>-ын үед программ товчийг уншдаггүй — тэр хооронд дарсан дуудлага алдагдана. Шийдэл: богино (100 мс) алхмаар олон удаа шалгаж, дарагдсан бол <code>req = 1</code> гэж хувьсагчид санана.</p>" +
      "<p><b>Гэрлэн дохионы дүрэм:</b> ногоон → шар (2–3 с) → улаан; явган хүнд ногоон асахаас өмнө машин бүрэн зогссон байх (бүх-улаан 1 с), машин ба явган хүнд хэзээ ч зэрэг ногоон асахгүй.</p>",
    safety: "Хэлхээг зөвхөн USB тэжээл (5 В)-ээр туршина. LED-ийг резисторгүй холбож болохгүй; пин бүрээс 20 мА-аас их гүйдэл авахгүй. Утсыг тэжээлтэй үед сугалж, залгахгүй — эхлээд USB-г салга. Бодит замын хөдөлгөөнд зөвхөн мэргэжлийн гэрлэн дохионы хянагч хэрэглэдэг.",
    steps: ["Даалгавраа сонгож, хэлхээг (пин 8–12 LED, пин 2 товч) ажиглана", "Блокоор программаа угсарна / засна (блок нэмэх, утга өөрчлөх, зөөх)", "«Upload» — программыг самбарт ачаалж гэрлийг ажиглана", "Явган хүний товчийг дарж хариу үйлдлийг шалгана", "«Шалгах» — хугацааны хүснэгт, график, шалгуурыг харна", "Алдааг засаад бүх шалгуурыг ✓ болгоно"],
    params: [
      { k: "task", n: "Даалгавар", opts: Object.entries(TASK).map(([k, t]) => [k, t.n]), v: "cycle" },
      { k: "tpl", n: "Жишээ программ ачаалах", opts: Object.entries(TT).map(([k, t]) => [k, t.n]), v: "cyc_bug" },
      { k: "spd", n: "Виртуал цагийн хурд", opts: [[1, "×1 — бодит хугацаа"], [2, "×2 — хурдан"], [5, "×5"], [10, "×10"]], v: 2 },
    ],
    actions: [{ k: "up", n: "Upload — самбарт ачаалах", pri: true, icon: "play" }, { k: "btn", n: "Явган хүний товч (дарж байх)", hold: true, icon: "plus" }, { k: "chk", n: "Шалгах (виртуал туршилт)", icon: "check" }],
    chart: { x: "t, с", y: "гэрэл (дээш — асаалттай)", type: "line", yr: [-0.3, 5.1], xr: [0, 30], series: [{ n: "У", c: "#dc2626" }, { n: "Ш", c: "#d97706" }, { n: "Н", c: "#16a34a" }, { n: "яв.У", c: "#9f1239" }, { n: "яв.Н", c: "#0d9488" }] },
    cols: ["t, с", "Машины гэрэл", "Явган гэрэл", "Үргэлжлэх, с", "Шаардлага", "✓/✗"],
    view: viewOf([1.1, 8.0, 10.0], [1.1, 0.35, 0.15], 1.4),
    reset() {
      const box = X.ui(" "); ed.mount(box);
      loadTpl(X.p.tpl); factory(); X.result(null);
      lblT.set("Даалгавар: " + TASK[X.p.task].n.replace(/^\d\. /, ""));
    },
    onParam(k, v) {
      if (k === "task") { const t = TASK[v] || TASK.cycle; X.setParam("tpl", t.tpl); loadTpl(t.tpl); X.clearRows(); X.result(null); lblT.set("Даалгавар: " + t.n.replace(/^\d\. /, "")); X.note(t.goal); }
      else if (k === "tpl") { loadTpl(v); X.step(1); }
    },
    onAction(k, down) {
      if (k === "up") upload();
      else if (k === "btn") {
        if (down) { holdP = addPress(1e12); if (!holdP) X.note("Самбар ачаалагдаж байна — түр хүлээнэ үү"); else { nPress++; X.step(3); } }
        else if (holdP) { holdP[2] = Math.max(M ? M.t : 0, holdP[1] + 250); holdP = null; } // богино товшилт ч 250 мс үргэлжилнэ (100 мс-ийн шалгалт алгасахгүй)
      }
      else if (k === "chk") doCheck();
    },
    tick(dt) {
      const d = Math.min(dt, 0.05); stepBoard(d); visuals(d); ide(d); charts(d);
      hlT -= d; if (hlT <= 0) { hlT = 0.18; ed.hl(run === 2 && M ? M.cur : -1); }
    },
    read() {
      const t = M ? M.t / 1000 : 0;
      return [["Самбарт", run === 2 ? "таны код" : run === 1 ? "Upload…" : "Blink"], ["Виртуал цаг", t.toFixed(1), "с"], ["Машины гэрэл", run === 1 ? "—" : CARS[curCode & 7]], ["Явган гэрэл", run === 1 ? "—" : PEDN[(curCode >> 3) & 3]], ["Товч (пин 2)", pressed() ? "LOW ↓" : "HIGH"]];
    },
    busy: () => run > 0,
    snap: () => ({ p: ed.prog, u: up, r: run, t: M ? Math.round(M.t) : 0, b: PL.map((q) => [q[0], Math.round(q[1]), Math.round(Math.min(q[2], q[1] + 60000))]) }),
    // Хамтрагчийн төлөв 1.2 с тутам ирнэ: программ өөрчлөгдсөн үед л дахин эхлүүлнэ; хоцорсон бол урагш гүйлгэнэ; шинэ даралтыг нэг удаа давтана
    load(s) {
      if (!s) return;
      const p = sanitize(s.p, cf); if (bare(p) !== bare(ed.prog)) ed.set(p);
      if (s.u && s.r) {
        const u = sanitize(s.u, cf), tgt = +s.t > 0 ? +s.t : 0, spd = +X.p.spd || 1; let jump = false;
        if (!(run === 2 && M && up && bare(u) === bare(up))) { up = u; startRun(); logLive = true; jump = true; }
        if (tgt > M.t + 2500 * spd) jump = true;
        if (jump) { // урагш гүйлгэх (нэг удаад ≤ 120 виртуал с; үлдсэнийг дараагийн төлөвөөр гүйцэнэ)
          const lim = kb + 12000, ll = logLive; logLive = false;
          while ((kb + 1) * 10 <= tgt && kb < lim) { bucket(M, (kb + 1) * 10, env, acc, duty, 60); onBucket(kb / 100); kb++; }
          vTarget = kb * 10; logLive = ll; E = BASEY.map((y, j) => [[kb / 100, y + ((Math.max(0, segC) >> j) & 1) * 0.8]]);
        }
        for (const q of Array.isArray(s.b) ? s.b.slice(-24) : []) { const id = Array.isArray(q) ? +q[0] : 0; if (!(id > 0) || seenP.has(id)) continue; seenP.add(id);
          if (+q[2] >= tgt - 4000 * spd) addPress(clamp((+q[2] || 0) - (+q[1] || 0), 250, 2000), id); }
      } else if (run) { factory(); X.act("up", { n: "Upload — самбарт ачаалах", icon: "play" }); }
      ed.msg();
    },
    dispose() { M = null; },
  };
}

/* ======================= thermo — температурын мэдрэгчтэй сэнс ======================= */
const CFH = { sketch: "fan_thermo.ino", pins: { 9: "сэнс (TIP120 → мотор)", 13: "L — самбарын LED" }, btn: 0, vars: ["t", "pwm", "n"], fl: new Set(["t"]), pal: ["read", "print", "if", "write", "pwm", "map", "delay", "repeat", "set", "add"], conds: ["cmp"], defPin: 9 };
const RDP = () => [B.RD("t"), B.PR("ser", "t"), B.PR("lcd1", "t")];
const TH = {
  onoff: { n: "Нэг босго: t > 30 °C бол асаана", p: () => [...RDP(), B.IF(CMP("t", ">", 30), [B.W(9, 1)], [B.W(9, 0)]), B.D(500)] },
  hyst: { n: "Гистерезис: асаах 30 °C, унтраах 28 °C", p: () => [...RDP(), B.IF(CMP("t", ">", 30), [B.W(9, 1)]), B.IF(CMP("t", "<", 28), [B.W(9, 0)]), B.D(500)] },
  pwm: { n: "PWM: хурд ~ температур (26…34 °C)", p: () => [B.RD("t"), B.MP("pwm", "t", 26, 34), B.P(9, "pwm"), B.PR("ser", "t"), B.PR("lcd1", "t"), B.PR("lcd2", "pwm"), B.D(500)] },
  bug_read: { n: "Алдаатай: температур уншаагүй", p: () => [B.PR("ser", "t"), B.PR("lcd1", "t"), B.IF(CMP("t", ">", 30), [B.W(9, 1)], [B.W(9, 0)]), B.D(500)] },
  bug_delay: { n: "Алдаатай: delay алга (Serial үерлэнэ)", p: () => [...RDP(), B.IF(CMP("t", ">", 30), [B.W(9, 1)], [B.W(9, 0)])] },
  empty: { n: "Хоосон — өөрөө угсрах", p: () => [] },
};
// дулааны загвар: Ta — мэдрэгчийн орчны агаар, Ts — LM35-ийн их бие (хоцрогдол), x — агаарын урсгалын хэлбэлзэл, s — сэнсний хурд (0…1)
function phys(S, P, d, dt, r) {
  const tgt = d < 0.2 ? 0 : d; S.s += (tgt - S.s) * Math.min(1, dt / 0.8);
  const heat = (P.on ? P.lamp : 0) * 0.4, h = 1 + 3 * S.s;
  S.Ta += (heat - h * (S.Ta - P.room)) / 40 * dt;
  S.x += -S.x / 1.5 * dt + 0.28 * Math.sqrt(2 * dt / 1.5) * gauss(r) * (0.35 + 0.65 * (P.on ? P.lamp / 60 : 0) + 0.5 * S.s);
  const tau = 3 / (1 + 1.5 * S.s); S.Ts += (S.Ta + S.x - S.Ts) * Math.min(1, dt / tau);
}
const adcOf = (S, r) => clamp(Math.round((S.Ts * 0.01 + 0.0008 * gauss(r)) / 5 * 1024), 0, 1023);
function simThermo(prog, P, dur, seed) {
  const r = rng(seed), S = { Ta: P.room, Ts: P.room, x: 0, s: 0 }, M = mk(clone(prog), CFH), acc = new Float64Array(14), duty = new Float32Array(14);
  const env = { btn: () => false, adc: () => adcOf(S, r), print() {} }, N = dur * 100, w0 = (dur - 120) * 100;
  let lastOn = 0, starts = 0, n = 0, sum = 0, mn = 1e9, mx = -1e9, on = 0;
  for (let k = 0; k < N; k++) { bucket(M, (k + 1) * 10, env, acc, duty, 40); const d = duty[9]; phys(S, P, d, 0.01, r); const o = d > 0.02 ? 1 : 0;
    if (k >= w0) { if (o && !lastOn) starts++; sum += S.Ts; n++; mn = Math.min(mn, S.Ts); mx = Math.max(mx, S.Ts); on += d; } lastOn = o; }
  return { avg: sum / n, mn, mx, onPct: on / n * 100, starts: starts / 2 };
}

function thermo(X) {
  const K = kit(X), T = X.T, cf = CFH;
  const U = K.uno(); X.add(U.g, -3.1, 0, 1.0); X.tag(U.g, "Arduino Uno R3: A0 — аналог оролт (10 бит, 0…1023 ↔ 0…5 В), пин 9 — PWM (~490 Гц)");
  const BBo = K.bb(); X.add(BBo.g, -0.4, 0, 1.0); X.tag(BBo.g, "Туршилтын хавтан: LM35, TIP120 транзистор, 1 кОм резистор, 1N4007 диод");
  const LAP = K.laptop(3.0); X.add(LAP.g, -3.75, 0, -1.95, 0.15); X.tag(LAP.g, "Компьютер: Arduino IDE ба Serial monitor (9600 бод)");
  const hw = (cc, r) => K.W(BBo.g, BBo.hole(cc, r)), uw = (k) => K.W(U.g, U.hole(k));
  // LM35 (TO-92)
  const to92 = (lbl, col = "#1f2937") => { const g = new T.Group(), m = X.mat(col, { r: 0.45 }); const body = new T.Mesh(new T.CylinderGeometry(0.068, 0.068, 0.15, 20, 1, false, Math.PI / 2, Math.PI), m); body.position.y = 0.255; g.add(body);
    K.put(g, X.box(0.136, 0.15, 0.006, col), 0, 0.18, -0.003); const t2 = X.text(lbl, { w: 0.12, size: 40, color: "#e5e7eb" }); t2.position.set(0, 0.26, 0.002); g.add(t2);
    for (const x of [-0.038, 0, 0.038]) K.put(g, X.cyl(0.008, 0.008, 0.24, "#c0c4cc", { m: 0.8, seg: 6 }), x, -0.06, 0); return g; };
  const lm = to92("LM35"); { const p = hw(26, "h"); lm.position.set(p[0], p[1], p[2]); X.g.add(lm); }
  X.tag(lm, "LM35 — температурын мэдрэгч: Uгар = 10 мВ/°C (25 °C → 0.25 В), нарийвчлал ±0.5 °C");
  // TIP120 (TO-220)
  const tip = new T.Group(); K.put(tip, X.box(0.3, 0.27, 0.135, "#16181d", { r: 0.45 }), 0, 0.2, 0); const tab = K.put(tip, X.box(0.3, 0.2, 0.04, "#c7ccd4", { m: 0.85, r: 0.3 }), 0, 0.45, -0.05); void tab;
  for (const x of [-0.076, 0, 0.076]) K.put(tip, X.cyl(0.011, 0.011, 0.27, "#c0c4cc", { m: 0.8, seg: 6 }), x, -0.06, 0);
  { const t2 = X.text("TIP120", { w: 0.24, size: 40, color: "#e5e7eb" }); t2.position.set(0, 0.32, 0.069); tip.add(t2); }
  { const p = hw(11, "c"); tip.position.set(p[0], p[1], p[2]); X.g.add(tip); }
  X.tag(tip, "TIP120 — Дарлингтон транзистор: пин 9-ийн бага гүйдлээр (≈ 3.6 мА) сэнсний их гүйдлийг (≈ 150 мА) асааж унтраана");
  { const R1 = K.res(0.305, ["#7c2d12", "#111111", "#dc2626", "#c9a227"]), a = hw(6, "a"), b = hw(10, "a"); R1.position.set((a[0] + b[0]) / 2, a[1], a[2]); X.g.add(R1); X.tag(R1, "Резистор 1 кОм (хүрэн-хар-улаан) — транзисторын базын гүйдлийг хязгаарлана"); }
  { const dg = new T.Group(); K.put(dg, K.cylX(0.04, 0.15, "#111827", { seg: 14 }), 0, 0.12, 0); K.put(dg, K.cylX(0.042, 0.025, "#d1d5db", { seg: 14 }), 0.06, 0.12, 0);
    dg.add(X.tube([[-0.121, -0.06, 0], [-0.121, 0.08, 0], [-0.09, 0.12, 0], [0.09, 0.12, 0], [0.121, 0.08, 0], [0.121, -0.06, 0]], 0.009, "#b8bcc4", { m: 0.8, seg: 24 }));
    const a = hw(11, "a"), b = hw(11, "+b"); dg.position.set(a[0], a[1], (a[2] + b[2]) / 2); dg.rotation.y = -Math.PI / 2; X.g.add(dg); X.tag(dg, "Диод 1N4007 — моторыг унтраахад үүсэх урвуу хүчдэлээс транзисторыг хамгаална"); }
  K.jumper(uw("D9"), hw(6, "b"), "#f97316", 0.5); K.jumper(hw(12, "a"), hw(13, "-b"), "#111827", 0.06);
  K.jumper(uw("V5"), hw(2, "+t"), "#dc2626", 0.55); K.jumper(uw("GND"), hw(3, "-t"), "#111827", 0.6);
  K.jumper(hw(25, "j"), hw(25, "+t"), "#dc2626", 0.08); K.jumper(hw(27, "j"), hw(27, "-t"), "#111827", 0.08); K.jumper(hw(26, "i"), uw("A0"), "#eab308", 0.45);
  K.jumper(hw(29, "-t"), hw(29, "-b"), "#111827", 0.25); K.jumper(hw(28, "+t"), hw(28, "+b"), "#dc2626", 0.3);
  // сэнс (40 мм, 5 В)
  const FX = 1.62, FZ = 0.75, fan = new T.Group(); X.add(fan, FX, 0, FZ, -Math.PI / 2);
  fan.add(X.box(0.5, 0.06, 0.5, "#374151", { r: 0.5 })); K.put(fan, X.box(0.1, 0.18, 0.3, "#374151", { r: 0.5 }), 0, 0.06, -0.12);
  const fr = K.put(fan, X.rbox(1.2, 1.2, 0.3, 0.06, "#1f2937", { r: 0.55 }), 0, 0.2, 0);
  K.put(fan, new T.Mesh(new T.CircleGeometry(0.55, 32), X.mat("#0b0d11", { side: 2 })), 0, 0.8, 0.152);
  const bc = canvas(256, 256), b2 = bc.getContext("2d"); b2.translate(128, 128); b2.fillStyle = "rgba(40,44,52,.96)"; for (let i = 0; i < 7; i++) { b2.rotate(TAU / 7); b2.beginPath(); b2.ellipse(30, -58, 26, 60, 0.6, 0, TAU); b2.fill(); }
  b2.fillStyle = "#111318"; b2.beginPath(); b2.arc(0, 0, 40, 0, TAU); b2.fill(); b2.fillStyle = "#e5e7eb"; b2.font = `800 18px ${FN}`; b2.textAlign = "center"; b2.fillText("DC 5V", 0, -4); b2.fillText("0.15A", 0, 16);
  const blade = new T.Mesh(new T.PlaneGeometry(1.06, 1.06), new T.MeshStandardMaterial({ map: K.tex(bc), transparent: true, roughness: 0.5, side: T.DoubleSide })); K.put(fan, blade, 0, 0.8, 0.16);
  for (const r0 of [0.3, 0.56]) K.put(fan, new T.Mesh(new T.TorusGeometry(r0, 0.012, 6, 36), X.mat("#4b5563", { m: 0.5 })), 0, 0.8, 0.2);
  for (const a of [0, Math.PI / 2]) { const sp = K.put(fan, X.box(1.1, 0.02, 0.02, "#4b5563"), 0, 0.8, 0.2); sp.geometry.translate(0, -0.01, 0); sp.rotation.z = a; }
  const rib = [-0.25, 0.25].map((x) => { const p = new T.Group(); p.position.set(x, 1.36, 0.24); fan.add(p); const m = new T.Mesh(new T.PlaneGeometry(0.06, 0.4), X.mat("#ef4444", { side: 2, r: 0.7 })); m.position.y = -0.2; p.add(m); return p; });
  X.tag(fan, "DC сэнс 40 мм, 5 В, 0.15 А — LM35 руу салхилна. Улаан туузаар агаарын урсгалыг харна");
  void fr;
  { const p0 = K.W(fan, [0, 0.3, 0]); K.jumper([p0[0] + 0.05, 0.3, p0[2] + 0.42], hw(11, "e"), "#111827", 0.55); K.jumper([p0[0] + 0.05, 0.3, p0[2] + 0.5], hw(13, "+b"), "#dc2626", 0.5); }
  // ширээний чийдэн
  const lamp = new T.Group(); X.add(lamp, 1.95, 0, -1.05);
  lamp.add(X.cyl(0.42, 0.46, 0.08, "#14532d", { r: 0.45, m: 0.2 }));
  const head = [0.62 - 1.95 + 0.05, 1.5, 0.66 + 1.05];
  lamp.add(X.tube([[0, 0.08, 0], [0.02, 1.0, 0.25], [-0.2, 1.9, 0.9], [head[0] * 0.6, 1.95, head[2] * 0.75], [head[0], head[1] + 0.25, head[2]]], 0.035, "#9ca3af", { m: 0.7, r: 0.3, seg: 40 }));
  const shade = new T.Mesh(new T.ConeGeometry(0.42, 0.45, 28, 1, true), new T.MeshStandardMaterial({ color: X.col("#14532d"), roughness: 0.5, metalness: 0.25, side: T.DoubleSide })); shade.position.set(head[0], head[1] + 0.05, head[2]); lamp.add(shade);
  const bulbM = K.own("#fff7d6", { e: "#ffb347", r: 0.3 }), bulb = new T.Mesh(new T.SphereGeometry(0.15, 18, 12), bulbM); bulb.position.set(head[0], head[1] - 0.08, head[2]); lamp.add(bulb);
  const glowM = K.basic("#ffb347", 0, true), glow = new T.Mesh(new T.SphereGeometry(0.24, 16, 12), glowM); glow.position.copy(bulb.position); lamp.add(glow);
  const pl = new T.PointLight(0xffb070, 0, 6, 2); pl.position.copy(bulb.position); lamp.add(pl);
  X.tag(lamp, "Улайсдаг чийдэн — халаагч: мэдрэгчийн орчмын агаарыг халаана (чадлыг тохируулна)");
  // LCD 16×2 (I2C)
  const lcdG = new T.Group(); X.add(lcdG, -1.0, 0, -1.25);
  for (const x of [-0.9, 0.9]) K.put(lcdG, X.box(0.22, 0.3, 0.5, "#cbd5e1", { r: 0.2, op: 0.75 }), x, 0, 0);
  K.put(lcdG, X.box(2.4, 1.08, 0.05, "#0b6e3a", { r: 0.5 }), 0, 0.28, 0); K.put(lcdG, X.box(2.13, 0.72, 0.2, "#4b5563", { m: 0.5, r: 0.4 }), 0, 0.46, 0.12);
  K.put(lcdG, X.box(1.0, 0.5, 0.25, "#0f172a", { r: 0.5 }), 0, 0.55, -0.15);
  for (let i = 0; i < 16; i++) K.put(lcdG, X.box(0.025, 0.08, 0.025, "#d4a017", { m: 0.8 }), -0.95 + i * 0.0762, 1.36, 0);
  const lcv = canvas(640, 146), lc = lcv.getContext("2d"), ltex = K.tex(lcv); const lscr = new T.Mesh(new T.PlaneGeometry(1.94, 0.443), new T.MeshBasicMaterial({ map: ltex, toneMapped: false })); K.put(lcdG, lscr, 0, 0.82, 0.225);
  X.tag(lcdG, "LCD 16×2, I2C хувиргагчтай (хаяг 0x27): SDA, SCL утсаар Uno-д холбогдоно");
  { const a = K.W(lcdG, [-0.3, 0.6, -0.28]), b = K.W(lcdG, [-0.2, 0.6, -0.28]); K.jumper(a, uw("SDA"), "#2563eb", 0.3); K.jumper(b, uw("SCL"), "#16a34a", 0.32);
    const c2 = K.W(lcdG, [0.2, 0.6, -0.28]), d2 = K.W(lcdG, [0.3, 0.6, -0.28]); K.jumper(c2, hw(20, "+t"), "#dc2626", 0.3); K.jumper(d2, hw(21, "-t"), "#111827", 0.32); }
  const LB = U.usb(); K.cable([[U.g.position.x + LB[0] - 0.05, LB[1], U.g.position.z + LB[2]], [-4.6, 0.05, 0.5], [-5.0, 0.04, -0.6], [-5.25, 0.05, -1.5]]);
  X.label("Arduino Uno", [-3.1, 0.55, 0.25]); X.label("LM35 → A0", [0.4, 0.75, 0.65]); X.label("Сэнс (пин 9)", [FX, 1.65, FZ]); X.label("LCD 16×2", [-1.0, 1.6, -1.25]); X.label("Чийдэн", [0.6, 2.25, 0.62]);

  /* ---- төлөв ---- */
  const acc = new Float64Array(14), duty = new Float32Array(14), r = rng(2024);
  const S = { Ta: 22, Ts: 22, x: 0, s: 0 }, SEC = 600, sT = new Float32Array(SEC), sOn = new Float32Array(SEC), sSt = new Uint8Array(SEC);
  let M = null, up = null, run = 0, upT = 0, kb = 0, vTarget = 0, secK = 0, secAcc = { t: 0, on: 0, n: 0, st: 0 }, lastOn = 0, nSec = 0, bri = 0, dFan = 0;
  let ser = [], serN = 0, serRate = 0, serRateAcc = 0, lcd = ["                ", "                "], lcdSig = "", ideSig = "", ideT = 0, ideUp = null, ideG = null, hlT = 0, uiSig = "", uiT = 0, out = ["Самбарт үйлдвэрийн Blink программ ажиллаж байна (пин 13)."];
  const env = { btn: () => false, adc: () => adcOf(S, r), print(dev, name, s) {
    if (dev === "ser") { ser.push(`${name} = ${s}`); if (ser.length > 14) ser.shift(); serN++; serRateAcc++; }
    else { const i = dev === "lcd1" ? 0 : 1, str = `${name}=${s}  `; lcd[i] = (str + lcd[i].slice(str.length)).slice(0, 16); } } };
  const ed = editor(X, cf, { dirty: () => !up || JSON.stringify(up) !== JSON.stringify(ed.prog), edit: () => { X.step(1); X.sync(); }, extra: () => `<div style="font-weight:800;margin:4px 0 3px">Serial monitor (9600 бод)</div><pre data-m="ser" style="font:600 11px/1.4 ui-monospace,Menlo,Consolas,monospace;background:#111827;color:#a7f3d0;border-radius:8px;padding:6px 8px;height:118px;overflow:hidden;white-space:pre;margin:0 0 8px"></pre>` });
  const P_ = () => ({ room: +X.p.room, lamp: +X.p.lamp, on: !!X.p.lampOn });
  function factory() { M = mk(FACTORY(), cf); run = 0; kb = 0; vTarget = 0; up = null; }
  function thresholds() { const ls = []; if (up) walk(up, (b) => { if (b.c && b.c.k === "cmp" && b.c.a === "t" && NUMRE.test(String(b.c.b).trim())) ls.push(+b.c.b); if (b.t === "map" && b.s === "t") [b.a, b.b].forEach((q) => NUMRE.test(String(q).trim()) && ls.push(+q)); });
    X.chartCfg({ lines: [...new Set(ls)].slice(0, 4).map((y, i) => ({ y, n: `${y} °C`, c: i % 2 ? "#0891b2" : "#e11d48" })) }); }
  function startRun() { M = mk(clone(up), cf); run = 2; kb = 0; vTarget = 0; ser = []; serN = 0; lcd = ["                ", "                "]; out.push("Done uploading. Программ эхэллээ."); thresholds(); X.act("up", { n: "Дахин Upload", icon: "reset" }); }
  function upload() {
    const P = ed.prog, { errs, warns } = checkProg(P, cf); out = ["Compiling sketch…"];
    if (errs.length) { errs.forEach((e) => out.push("✗ error: " + e)); X.result(`<b style="color:#b91c1c">Компиляцын алдаа — самбарт ачаалсангүй</b><br>${errs.map((e) => "✗ " + esc(e)).join("<br>")}`); X.note(errs[0], true); ideSig = ""; return; }
    { const sz = 2410 + countB(P) * 26; out.push(`Sketch uses ${sz} bytes (${Math.round(sz / 322.56)}%) of program storage space.`); } warns.forEach((w) => out.push("⚠ warning: " + w)); out.push("Uploading…");
    X.result(warns.length ? `<b>Ачааллаа.</b> Анхааруулга:<br>${warns.map((w) => "⚠ " + esc(w)).join("<br>")}` : null);
    up = clone(P); run = 1; upT = 0; M = null; ed.msg(); X.step(0); X.step(2); let hasPwm = false; walk(up, (b) => { if (b.t === "pwm") hasPwm = true; }); if (hasPwm) X.step(5); ideSig = "";
  }
  function secPush() { // 1 с-ийн дундаж → цагираг буфер, график
    const i = secK % SEC; sT[i] = secAcc.t / Math.max(1, secAcc.n); sOn[i] = secAcc.on / Math.max(1, secAcc.n); sSt[i] = secAcc.st; secK++; nSec = Math.min(SEC, nSec + 1);
    const ts = secK; X.plot(0, ts, +(adcOf(S, r) * 500 / 1024).toFixed(2)); X.plot(1, ts, +S.Ta.toFixed(2)); X.plot(2, ts, +(S.s * 10).toFixed(2));
    serRate = serRateAcc; serRateAcc = 0; secAcc = { t: 0, on: 0, n: 0, st: 0 };
  }
  function stats(n) { n = Math.min(n, nSec); if (!n) return null; let t = 0, on = 0, st = 0, mn = 1e9, mx = -1e9; for (let j = 1; j <= n; j++) { const i = (secK - j + SEC) % SEC; t += sT[i]; on += sOn[i]; st += sSt[i]; mn = Math.min(mn, sT[i]); mx = Math.max(mx, sT[i]); } return { avg: t / n, on: on / n * 100, st: st * 60 / n, mn, mx, n }; }
  function stepBoard(dt) {
    if (run === 1) { upT += dt; U.mTX.emissiveIntensity = (upT * 14 % 1) < 0.5 ? 2.2 : 0; U.mRX.emissiveIntensity = (upT * 11 % 1) < 0.5 ? 2.2 : 0; if (upT > 1.3) { U.mTX.emissiveIntensity = U.mRX.emissiveIntensity = 0; startRun(); } }
    vTarget += dt * (+X.p.spd || 1) * 1000; let nb = 0, fd = 0, fl = 0;
    while ((kb + 1) * 10 <= vTarget && nb < 120) {
      if (M && run !== 1) bucket(M, (kb + 1) * 10, env, acc, duty, 400); else duty.fill(0);
      const d = duty[9]; phys(S, P_(), d, 0.01, r); fd += d; fl += duty[13];
      const o = d > 0.02 ? 1 : 0; if (o && !lastOn) secAcc.st++; lastOn = o; secAcc.t += S.Ts; secAcc.on += d; secAcc.n++;
      kb++; nb++; if (kb % 100 === 0) secPush();
    }
    if (nb >= 120) vTarget = kb * 10;
    if (nb) { dFan = fd / nb; bri = fl / nb; }
  }
  function visuals(dt) {
    blade.rotation.z -= S.s * 38 * dt * Math.min(1, +X.p.spd || 1); const fl = S.s; rib.forEach((p, i) => { p.rotation.x = -fl * 1.35 + Math.sin(performance.now() / (70 + i * 13)) * 0.12 * fl; });
    const pw = X.p.lampOn ? X.p.lamp / 60 : 0; bulbM.emissiveIntensity = pw * 2.4; glowM.opacity = pw * 0.5; glow.visible = pw > 0.02; pl.intensity = pw * 1.6;
    if (run !== 1) U.mL.emissiveIntensity = bri * 2.2;
    const sig = lcd.join("|") + (run === 1 ? "u" : ""); if (sig !== lcdSig) { lcdSig = sig; lc.fillStyle = "#1d3fd6"; lc.fillRect(0, 0, 640, 146);
      for (let rw = 0; rw < 2; rw++) for (let cc = 0; cc < 16; cc++) { const x = 14 + cc * 38.2, y = 12 + rw * 64; lc.fillStyle = "#2b52ee"; lc.fillRect(x, y, 34, 56); const ch = lcd[rw][cc]; if (ch && ch !== " ") tx(lc, ch, x + 17, y + 30, { s: 46, w: 700, m: true, c: "#f0f6ff", a: "center" }); }
      ltex.needsUpdate = true; }
  }
  function ide(dt) {
    ideT -= dt; if (ideT > 0) return; ideT = 0.3;
    if (ideUp !== up) { ideUp = up; ideG = up ? genC(up, cf) : null; }
    const g = ideG, hl = g && M && run === 2 && g.at.has(M.cur) ? g.at.get(M.cur) : -1, showSer = run === 2;
    const sig = [run, hl, serN, out.length].join("|"); if (sig === ideSig) return; ideSig = sig;
    drawIDE(LAP, { file: cf.sketch, lines: g ? g.L : ["// Blink — Uno-д үйлдвэрээс суусан жишээ", "void setup() {", "  pinMode(13, OUTPUT);", "}", "void loop() {", "  digitalWrite(13, HIGH);", "  delay(1000);", "  digitalWrite(13, LOW);", "  delay(1000);", "}"], hl, upl: run === 1, outTitle: showSer ? "Serial Monitor · 9600 baud" : "Output", out: showSer ? ser : out, status: run === 1 ? "Uploading…" : run === 2 ? `Ажиллаж байна · ${(M.t / 1000).toFixed(0)} с` : "Бэлэн" });
  }
  function serUI(dt) {
    uiT -= dt; if (uiT > 0) return; uiT = 0.25;
    const sig = serN + "|" + run + "|" + ed.rev; if (sig === uiSig) return; uiSig = sig;
    const el = ed.box() && ed.box().querySelector('[data-m="ser"]'); if (el) el.textContent = ser.length ? ser.slice(-8).join("\n") + (serRate > 40 ? `\n⚠ ${serRate} мөр/с — Serial үерлэж байна` : "") : run === 2 ? "(Serial рүү юу ч хэвлээгүй)" : "(программ ачаалаагүй)";
  }
  let cmpQ = null; // «Харьцуулах»: 240 с-ийн виртуал туршилтыг кадр бүрд нэг программаар гүйцэтгэнэ (UI гацахгүй)
  function compare() {
    if (cmpQ) return;
    const P = P_(), progs = [["Нэг босго (30 °C)", TH.onoff.p()], ["Гистерезис (30/28 °C)", TH.hyst.p()], ["PWM (26…34 °C)", TH.pwm.p()]];
    const mine = ed.prog, { errs } = checkProg(mine, cf);
    if (!errs.length && mine.length && !progs.some(([, p]) => bare(p) === bare(mine))) progs.push(["Таны программ", clone(mine)]);
    cmpQ = { P, progs, res: [], i: 0 }; X.act("cmp", { disabled: true });
  }
  function cmpStep() {
    const Q = cmpQ, P = Q.P, [n, p] = Q.progs[Q.i++], s = simThermo(p, P, 240, 77); Q.res.push(s);
    X.row([n, P.room.toFixed(0), P.on ? P.lamp.toFixed(0) : "0", f2(s.avg), `${s.mn.toFixed(1)}…${s.mx.toFixed(1)}`, s.onPct.toFixed(0), s.starts.toFixed(1)]);
    if (Q.i < Q.progs.length) return;
    cmpQ = null; X.act("cmp", { disabled: false });
    const [a, b, c] = Q.res, st = (q) => (q.onPct > 99.5 ? " (сэнс тасралтгүй ажилласан)" : q.onPct < 0.5 ? " (сэнс огт асаагүй)" : "");
    const fewer = b.starts < 0.25 ? (a.starts < 0.25 ? "ялгаа алга" : "бараг шилжихгүй") : a.starts > b.starts * 1.05 ? `шилжилт ${(a.starts / b.starts).toFixed(1)} дахин цөөн тул мотор удаан эдэлнэ` : "шилжилт цөөрсөнгүй";
    X.result(`<b>Харьцуулалт</b> (240 с, сүүлийн 120 с; өрөө ${P.room} °C, чийдэн ${P.on ? P.lamp : 0} Вт):<br>• Нэг босго: сэнс минутад <b>${a.starts.toFixed(1)}</b> удаа асав${a.starts >= 3 ? " — босгын орчимд мэдрэгчийн шуугианаас болж «чичирнэ»" : st(a)}.<br>• Гистерезис: <b>${b.starts.toFixed(1)}</b> удаа/мин, T ${b.mn.toFixed(1)}…${b.mx.toFixed(1)} °C — ${fewer}${st(b)}.<br>• PWM: ${c.starts < 0.3 ? (c.onPct < 0.5 ? "сэнс асаагүй" : "сэнс унтарч асахгүй, хурд нь жигд өөрчлөгдөнө") : c.starts.toFixed(1) + " удаа/мин"}; T ≈ ${f2(c.avg)} °C (${c.mn.toFixed(1)}…${c.mx.toFixed(1)}).` +
      (a.onPct < 0.5 && b.onPct < 0.5 ? "<br><i>Температур 30 °C-д хүрээгүй тул сэнс асаагүй — чийдэнг асааж, чадлыг нь нэмж үзээрэй.</i>" : a.onPct > 99.5 && b.onPct > 99.5 ? "<br><i>Сэнс тасралтгүй ажиллаад ч 28 °C-аас доош хөргөж чадсангүй — чийдэнгийн чадал эсвэл өрөөний температурыг бууруулж үзээрэй.</i>" : ""));
    X.step(4);
  }

  return {
    title: "Температурын мэдрэгчтэй сэнс: LM35 + Arduino + транзистор",
    goal: "LM35 мэдрэгчээс температур уншиж, Serial monitor ба LCD-д хэвлэж, босго давбал сэнсийг асаадаг программыг <b>блокоор</b> бичих. Нэг босготой удирдлагын «чичиргээ» (байнга асаж унтрах)-г <b>гистерезис</b>-ээр арилгах, <b>PWM</b>-ээр сэнсний хурдыг температуртай пропорциональ болгох; чийдэн ба өрөөний температураар туршиж харьцуулах.",
    kit: ["Arduino Uno R3, USB кабель, компьютер (Arduino IDE, Serial monitor)", "LM35 температурын мэдрэгч (TO-92)", "DC сэнс 40 мм, 5 В / 0.15 А", "TIP120 транзистор, 1 кОм резистор, 1N4007 диод", "LCD 16×2 I2C хувиргагчтай", "Туршилтын хавтан, холбох утас", "Ширээний улайсдаг чийдэн (халаагч)"],
    theory: "<p><b>LM35:</b> гаралтын хүчдэл U = 10 мВ/°C · T. Arduino-ийн 10 битийн аналог-тоон хувиргагч (ADC) 0…5 В-ыг 1024 шатанд хуваана: <code>analogRead(A0)</code> = U / 5 В · 1024 → <b>T, °C = analogRead · 500 / 1024</b>. Нэг шат 5 В / 1024 ≈ 4.9 мВ ≈ <b>0.49 °C</b> — заалт шатлалтай өөрчлөгдөнө.</p>" +
      "<p><b>Транзистор:</b> пин нь ≤ 20 мА өгнө, сэнсэнд ≈ 150 мА хэрэгтэй. TIP120 базын бага гүйдлээр (I<sub>Б</sub> ≈ (5 − 1.4) / 1000 ≈ 3.6 мА) коллекторын их гүйдлийг удирдана. Диод моторын индукцийн хүчдэлээс хамгаална.</p>" +
      "<p><b>Нэг босго:</b> <code>if (t &gt; 30) асаах; else унтраах</code>. Температур 30 °C орчимд хэлбэлзэхэд (шуугиан, 0.49 °C шат) сэнс секунд тутам асаж унтарна — <b>чичиргээ</b>.</p>" +
      "<p><b>Гистерезис:</b> асаах босго 30 °C, унтраах босго 28 °C. Хоёрын хооронд гаралт өмнөх төлөвөө хадгална — шилжилт цөөрнө (хөргөгч, халаагуурын термостат ингэж ажилладаг).</p>" +
      "<p><b>PWM:</b> <code>analogWrite(9, 0…255)</code> — пин 490 Гц давтамжтай асаж унтарна, дундаж хүчдэл = 5 В · утга / 255. <code>map(t, 26, 34, 0, 255)</code> — шугаман хувиргалт. Бага (≈ 20 %-иас доош) утгад сэнс эргэж чадахгүй.</p>" +
      "<p><b>Дулааны тэнцвэр:</b> C·dT/dt = P<sub>чийдэн</sub> − h·(T − T<sub>өрөө</sub>); сэнс агаарын урсгалаар h-ийг ≈ 4 дахин ихэсгэнэ.</p>",
    safety: "Улайсдаг чийдэн 100 °C-аас их халдаг — шилэн бүрхүүлд гар хүргэхгүй, цаас, хуванцар ойртуулахгүй. Сэнсний ирэнд хуруу хийхгүй. Мотортой хэлхээнд заавал транзистор ба хамгаалалтын диод хэрэглэнэ — моторыг пинд шууд залгахгүй. Хэлхээг USB-ээс салгасны дараа өөрчилнө.",
    steps: ["Хэлхээг ажиглана: LM35 → A0, пин 9 → 1 кОм → TIP120 → сэнс, LCD (I2C)", "Программ сонгох / угсрах: унших → хэвлэх → нөхцөл → сэнс → delay", "«Upload» — Serial monitor ба LCD-ийн заалтыг ажиглана", "Чийдэнгийн чадал, өрөөний температурыг өөрчилж сэнсний хариуг харна", "«Харьцуулах» — нэг босго ба гистерезисийн шилжилтийн тоог харьцуулна", "PWM программыг ачаалж хурдны жигд удирдлагыг үзээд дүгнэлт хийнэ"],
    params: [
      { k: "tpl", n: "Жишээ программ ачаалах", opts: Object.entries(TH).map(([k, t]) => [k, t.n]), v: "onoff" },
      { k: "room", n: "Өрөөний температур", u: "°C", min: 15, max: 30, step: 1, v: 22 },
      { k: "lamp", n: "Чийдэнгийн чадал", u: "Вт", min: 0, max: 60, step: 5, v: 40 },
      { k: "lampOn", n: "Чийдэн асаалттай", bool: true, v: true },
      { k: "spd", n: "Виртуал цагийн хурд", opts: [[1, "×1 — бодит хугацаа"], [5, "×5"], [10, "×10 — хурдан"], [20, "×20"]], v: 10 },
    ],
    actions: [{ k: "up", n: "Upload — самбарт ачаалах", pri: true, icon: "play" }, { k: "cmp", n: "Харьцуулах (3 программ)", icon: "shuffle" }, { k: "rec", n: "Бүртгэх (сүүлийн 60 с)", icon: "rec" }],
    chart: { x: "t, с", y: "T, °C  ·  сэнс ×10 %", type: "line", yr: [0, 60], series: [{ n: "LM35 заалт", c: "#2563eb" }, { n: "агаар", c: "#94a3b8" }, { n: "сэнс, ×10 %", c: "#f97316" }] },
    cols: ["Программ", "T өрөө, °C", "Чийдэн, Вт", "T дундаж, °C", "T min…max, °C", "Сэнс ажилласан, %", "Асаалт / мин"],
    view: viewOf([-1.0, 6.2, 8.2], [-1.0, 0.5, 0.25], 1.08),
    reset() {
      const box = X.ui(" "); ed.mount(box); ed.set(TH[X.p.tpl] ? TH[X.p.tpl].p() : TH.onoff.p());
      S.Ta = S.Ts = +X.p.room; S.x = 0; S.s = 0; factory(); X.result(null); secK = 0; nSec = 0; X.plotClear();
    },
    onParam(k, v) {
      if (k === "tpl") { ed.set((TH[v] || TH.empty).p()); X.step(1); }
      if (k === "room" || k === "lamp" || k === "lampOn") X.step(3);
    },
    onAction(k) {
      if (k === "up") upload();
      else if (k === "cmp") compare();
      else if (k === "rec") { const s = stats(60); if (!s || s.n < 20) return X.note("Хэмжилт хангалтгүй — программаа ачаалаад дор хаяж 20 с (виртуал) хүлээнэ үү", true);
        X.row([run === 2 ? "Самбар дээрх программ" : "Blink (сэнсгүй)", (+X.p.room).toFixed(0), X.p.lampOn ? (+X.p.lamp).toFixed(0) : "0", f2(s.avg), `${s.mn.toFixed(1)}…${s.mx.toFixed(1)}`, s.on.toFixed(0), s.st.toFixed(1)]); X.step(4); }
    },
    tick(dt) {
      const d = Math.min(dt, 0.05); stepBoard(d); visuals(d); ide(d); serUI(d); if (cmpQ) cmpStep();
      hlT -= d; if (hlT <= 0) { hlT = 0.2; ed.hl(run === 2 && M ? M.cur : -1); }
    },
    read() {
      const t = adcOf(S, r) * 500 / 1024;
      const rd = [["LM35 (A0)", t.toFixed(2), "°C"], ["Агаар (бодит)", S.Ta.toFixed(1), "°C"], ["Пин 9", run === 1 ? "—" : dFan > 0.995 ? "HIGH" : dFan < 0.005 ? "LOW" : `PWM ${Math.round(dFan * 100)} %`], ["Сэнс", S.s > 0.02 ? Math.round(S.s * 4800) : "зогссон", S.s > 0.02 ? "эрг/мин" : ""], ["LCD 1-р мөр", lcd[0].trim() || "—"]];
      if (lcd[1].trim()) rd.push(["LCD 2-р мөр", lcd[1].trim()]);
      rd.push(["Цаг", (secK + (kb % 100) / 100).toFixed(0), "с"]); return rd;
    },
    busy: () => run > 0,
    snap: () => ({ p: ed.prog, u: up, r: run, o: M ? +M.out[9].toFixed(3) : 0, S: { Ta: +S.Ta.toFixed(3), Ts: +S.Ts.toFixed(3), s: +S.s.toFixed(3) } }),
    // Хамтрагчийн төлөв 1.2 с тутам ирнэ: программ өөрчлөгдсөн үед л дахин эхлүүлнэ (эс бөгөөс Serial, LCD, гистерезисийн төлөв байнга арчигдана)
    load(s) {
      if (!s) return;
      const p = sanitize(s.p, cf); if (bare(p) !== bare(ed.prog)) ed.set(p);
      if (s.S) { S.Ta = clamp(+s.S.Ta || S.Ta, -20, 120); S.Ts = clamp(+s.S.Ts || S.Ts, -20, 120); S.s = clamp(+s.S.s || 0, 0, 1); }
      if (s.u && s.r) {
        const u = sanitize(s.u, cf); if (!(run === 2 && M && up && bare(u) === bare(up))) { up = u; startRun(); }
        if (s.o != null) M.out[9] = clamp(+s.o || 0, 0, 1); // сэнсний гаралт (гистерезисийн «санах ой»)
      } else if (run) { factory(); ser = []; serN++; lcd = ["                ", "                "]; X.act("up", { n: "Upload — самбарт ачаалах", icon: "play" }); }
      ed.msg();
    },
    dispose() { M = null; cmpQ = null; },
  };
}

L.sim("mcu", (X, mode) => (mode === "thermo" ? thermo : traffic)(X));
})();
