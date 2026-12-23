/* surgalt.mn — лабораторийн хөдөлгүүр «cfd»: Хүнсний химийн лаборатори (салбар chfood) — хүнсний дээжийн чанарын сорил ба харьцуулалт.
   carb  — нүүрс ус: Бенедикт (ангижруулагч сахар, хагас тоон өнгө), Люголь (цардуул), Селиванофф (кетоз, ≤ 2 мин), Барфоед (моно ↔ ди, ≤ 3 мин),
           HCl-ийн гидролизийн дараах Бенедикт; 7 хүнс + seed-тэй үл мэдэгдэх дээжийг моно-/ди-/полисахарид гэж ангилна.
   prot  — уураг: биуретийн урвал 540 нм, BSA стандарт муруй, хандлах уусгагч (ус ↔ 0.1 М NaOH), шингэрүүлэлт, булингарын залруулга;
           сүү, өндөг, мах, буурцаг; халаалт ба хүчлээр денатурацлах (казеин pI 4.6 — сүү бүлэгнэх), тунгалаг шингэний ууссан уураг.
   fat   — өөх тос: цаасны толбо, Судан III, хайлах цэг; омгижилтын (KOH, буцлуулах + HCl-ээр буцаан титрлэх, бланк), иодын (Вийс, тиосульфат,
           илүүдэл 50–60 %), хүчлийн тоо (KOH, хуучирсан эсэх, Codex-ийн хязгаар); ургамлын тос ↔ цөцгийн тос ↔ малын өөх, үл мэдэгдэх тос.
   ph    — хүнсний pH: 2 цэгийн калибровк, шингэн ба 1:10 нухсан хатуу хүнс, pH 4.6-ийн хил (бага хүчиллэг хүнс), NaOH-оор титрлэх муруй,
           титрлэгдэх хүчиллэг ба буферийн багтаамж β, исгэлэн амт, нимбэгийн хүчлээр хүчиллэгжүүлэх.
   min   — эрдэс: 550 °C-ын муфельд үнслэх (дутуу шаталт, хэт өндөр температурт алдагдал, эксикатор), үнсийг HCl-д уусгах, дөлийн сорил
           (кобальт шил), Fe — тиоцианатын колориметр 480 нм (стандарт муруй, LOD), Ca — ЭДТА-аар титрлэх pH 12.5 (мурексид) ↔ pH 10 (Ca+Mg).
   color — пигмент: уусгагчаар хандлах, 380–750 нм шингээлтийн спектр, хлорофилл (Арнон), каротиноид, антоциан (pH дифференциал),
           беталайн; антоцианы өнгө pH-аар, халаалтын задрал (феофитин, антоциан, бетанин), пигментийн төрлийг таних.
   add   — нэмэлт бодис: ерөнхий шошго (брэндгүй), E-кодын муж ба үл хамаарах тохиолдол, 7 ангилал, баталгаажуулах сорил (FeCl₃, Грисс,
           KMnO₄, иод, нингидрин, эмульс, зуурамтгай, λmax), өдрийн цэс → EDI, ADI-ийн хувь (хүүхэд ↔ насанд хүрэгч).
   Хүнсний найрлагын тоо — ойролцоо лавлах утга, бусад нь «сургалтын утга». Гэрээ, X-ийн тайлбар — lab.js-ийн эхэнд. Нэгж: 1 = 1 дм.
   Санамсаргүй тоо — зөвхөн seed-тэй mulberry32 (snap/load-д хадгална); tick дотор геометр, материал, канвас үүсгэхгүй; канвас ≤ 10 Гц. */
(() => {
"use strict";
const L = window.SGLab; if (!L) return;
const T = window.THREE;

/* ======================= жижиг туслахууд ======================= */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const fin = (v, d = 0) => Number.isFinite(v) ? v : d;
const num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : d; };
const oneOf = (v, list, d) => list.includes(v) ? v : d;
const nf = (v, d) => { if (v == null || !Number.isFinite(+v)) return "—"; v = +v; const a = Math.abs(v); return (v < 0 && a.toFixed(d ?? 2) !== (0).toFixed(d ?? 2) ? "−" : "") + a.toFixed(d ?? (a >= 100 ? 0 :
    a >= 10 ? 1 : a >= 1 ? 2 : 3)); };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function rng(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.g = () => { let u = 0; while (!u) u = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * f()); };
  f.u = (a, b) => a + f() * (b - a);
  f.i = (n) => Math.min(n - 1, Math.floor(f() * n));
  return f;
}
let SC = 0;
const newSeed = () => ((Date.now() + (++SC) * 0x9E3779B1) >>> 0) || 1;
const isLow = () => (typeof innerWidth === "number" && innerWidth < 760) || (navigator.deviceMemory || 8) < 4;
const gate = (hz = 10) => { let a = 1e3; return (dt) => ((a += fin(dt, 0)) >= 1 / hz ? ((a = 0), true) : false); };
const sig = (x) => 1 / (1 + Math.exp(-x)), gp = (x, m, w) => Math.exp(-0.5 * ((x - m) / w) ** 2);
const e1 = (t, tau, d = 0) => t <= d ? 0 : 1 - Math.exp(-(t - d) / tau);
const h2r = (h) => { const n = parseInt(String(h).slice(1, 7), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const mix = (a, b, t) => { const A = h2r(a), B = h2r(b); t = clamp(fin(t), 0, 1); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const ramp = (st, x) => { if (!(x > st[0][0])) return st[0][1]; for (let i = 1; i < st.length; i++) if (x <= st[i][0]) return mix(st[i - 1][1], st[i][1], (x - st[i - 1][0]) / (st[i][0] - st[i - 1][0]));
    return st[st.length - 1][1]; };
const h2 = (v) => Math.round(255 * clamp(v, 0, 1)).toString(16).padStart(2, "0");
// долгионы урт → харагдах өнгө; шингээлтийн спектр A(λ)-ээс нэвтэрсэн гэрлийн өнгө
const wl2hex = (w) => {
  let r = 0, g = 0, b = 0;
  if (w < 440) { r = (440 - w) / 60; b = 1; } else if (w < 490) { g = (w - 440) / 50; b = 1; } else if (w < 510) { g = 1; b = (510 - w) / 20; } else if (w < 580) { r = (w - 510) / 70; g = 1;
      } else if (w < 645) { r = 1; g = (645 - w) / 65; } else r = 1;
  const f = w < 420 ? 0.35 + 0.65 * Math.max(0, w - 380) / 40 : w > 700 ? 0.35 + 0.65 * Math.max(0, 780 - w) / 80 : 1;
  return "#" + h2((r * f) ** 0.8) + h2((g * f) ** 0.8) + h2((b * f) ** 0.8);
};
const solColor = (A) => {
  let R = 0, G = 0, B = 0, r0 = 0, g0 = 0, b0 = 0;
  for (let w = 400; w <= 700; w += 10) { const t = 10 ** -clamp(fin(A(w)), 0, 4), r = gp(w, 605, 42) + 0.22 * gp(w, 440, 18), g = gp(w, 545, 40), b = gp(w, 450, 28); R += r * t; G += g * t; B += b * t; r0 += r;
      g0 += g; b0 += b; }
  return "#" + h2((R / r0) ** 0.8) + h2((G / g0) ** 0.8) + h2((B / b0) ** 0.8);
};
const F = (px, w = 700) => `${w} ${px}px Manrope, system-ui, sans-serif`;
function txt(c, s, x, y, o = {}) { c.font = o.f || F(18); c.textAlign = o.a || "left"; c.textBaseline = o.b || "middle"; c.fillStyle = o.c || "#0f172a"; c.fillText(String(s), x, y); }
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
// канвас дээр текстийг өргөн w-д багтаан мөр мөрөөр бичнэ → дараагийн мөрийн y
const wrapT = (c, s, x, y, w, lh, f, col) => { c.font = f; c.fillStyle = col; c.textBaseline = "middle"; c.textAlign = "left"; let ln = "";
  for (const wd of String(s).split(" ")) { const t = ln ? ln + " " + wd : wd; if (c.measureText(t).width > w && ln) { c.fillText(ln, x, y); y += lh; ln = wd; } else ln = t; }
  if (ln) { c.fillText(ln, x, y); y += lh; } return y; };

/* ---- 3D туслах: өөрийн (хуваалцдаггүй) материал, InstancedMesh ---- */
const own = (X, hex, o = {}) => {
  const m = new T.MeshStandardMaterial({ color: X.col(hex), roughness: o.r ?? 0.5, metalness: o.m ?? 0 });
  if (o.e) { m.emissive = X.col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  return m;
};
const glow = (X, hex, op = 0.8) => new T.MeshBasicMaterial({ color: X.col(hex), transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
const paint = (X, m, hex, op) => { if (m._hex !== hex) { m._hex = hex; m.color.copy(X.col(hex)); } if (op != null) m.opacity = op; };
const _m4 = T ? new T.Matrix4() : null, _q = T ? new T.Quaternion() : null, _p = T ? new T.Vector3() : null, _s = T ? new T.Vector3() : null;
function imesh(X, geo, mt, n, parent) { const m = new T.InstancedMesh(geo, mt, Math.max(1, n)); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; (parent || X.g).add(m); for (let i = 0;
    i < m.count; i++) hide(m, i); return m; }
function put(im, i, x, y, z, sx = 1, sy = sx, sz = sx) { _q.identity(); _m4.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m4); }
function hide(im, i) { _m4.makeScale(0, 0, 0); im.setMatrixAt(i, _m4); }
const U = (im) => { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; };

/* ---- хөдөлгөөний дараалал (зөвхөн дүрслэл; загварын төлөв үйлдлийн мөчид шинэчлэгдэнэ) ---- */
const ease = (k) => k * k * (3 - 2 * k);
function anim() {
  const q = [];
  const K = {
    seq(d, fn, done) { if (q.length < 60) q.push({ d, fn, done, t: 0 }); else if (done) done(); return K; },
    wait(d, done) { return K.seq(d, null, done); },
    hop(o, to, top, d, done) { let f = null; return K.seq(d, (e, k) => { if (!f) f = [o.position.x, o.position.y, o.position.z]; const up = Math.max(0, top - Math.max(f[1], to[1]));
      o.position.set(lerp(f[0], to[0], e), lerp(f[1], to[1], e) + up * Math.sin(Math.PI * k), lerp(f[2], to[2], e)); }, done); },
    run(dt) { let left = dt, n = 0; while (q.length && left > 0 && n++ < 40) { const a = q[0]; a.t += left; const k = a.d > 0 ? Math.min(1, a.t / a.d) : 1; if (a.fn) a.fn(ease(k), k);
      if (k >= 1) { left = Math.max(0, a.t - a.d); q.shift(); if (a.done) a.done(); } else left = 0; } },
    busy: () => q.length > 0,
    // дараалсан хөдөлгөөнийг эцсийн байрлалд нь шууд гүйцээнэ (load, reset)
    flush() { let n = 0; while (q.length && n++ < 80) { const a = q.shift(); if (a.fn) a.fn(1, 1); if (a.done) a.done(); } q.length = 0; },
  };
  return K;
}
// оноо: items — [биелэлт (bool | 0..1), оноо, тайлбар]
function grade(title, items, extra = "") {
  let s = 0; const li = [];
  for (const [f, p, t] of items) { const k = clamp(+f || 0, 0, 1), g = Math.round(p * k); s += g;
    li.push(`<span class="${k >= 0.999 ? "ok" : k > 0 ? "warn" : "bad"}">${k >= 0.999 ? "✓" : "✗"}</span> ${t} — ${g}/${p}`); }
  return { s, html: `<b>${title} — оноо ${s}/100</b><br>${li.join("<br>")}${extra ? "<br>" + extra : ""}` };
}
// ерөнхий тоног: хуруу шилний бариул, дусаагуур, тавиурын дээрх сум
function dropper(X, hex = "#93c5fd") {
  const g = new T.Group(), t = X.lathe([[0.012, 0], [0.04, 0.25], [0.04, 0.95], [0.055, 0.97]], X.glass(), { seg: 14 }); t.renderOrder = 2; g.add(t);
  const lm = own(X, hex, { op: 0.85 }), liq = X.cyl(0.026, 0.026, 0.45, lm, { seg: 10 }); liq.position.y = 0.2; g.add(liq);
  const bulb = X.sphere(1, "#7c2d12", { r: 0.7, seg: 14 }); bulb.scale.set(0.1, 0.17, 0.1); bulb.position.y = 1.1; g.add(bulb);
  return { g, lm };
}
function marker(X, hex = "#f59e0b") { const m = new T.Mesh(new T.ConeGeometry(0.13, 0.28, 4), X.mat(hex, { e: hex, ei: 0.5 })); m.rotation.x = Math.PI; X.g.add(m); return m; }
function stirrer(X, x, z) { // соронзон хутгагч (жижиг), дээд гадаргуу y = 0.46
  const g = new T.Group(); g.add(X.rbox(1.7, 0.4, 1.7, 0.1, "#f3f4f6", { r: 0.45 }));
  const pl = X.cyl(0.7, 0.7, 0.06, "#4b5563", { r: 0.35, m: 0.3 }); pl.position.y = 0.4; g.add(pl);
  const kn = X.cyl(0.12, 0.12, 0.1, "#111827"); kn.rotation.x = Math.PI / 2; kn.position.set(0.45, 0.2, 0.86); g.add(kn);
  X.add(g, x, 0, z); return { g, top: 0.46 };
}
// бюреткатай титрлэх байрлал: суурь, шон, хутгагч, конус колба, бюретка (cap мл); урсгал — нимгэн цилиндр
function titrator(X, o) {
  const x = o.x, z = o.z, cap = o.cap || 50, g = new T.Group(); X.add(g, x, 0, z);
  g.add(X.rbox(2.2, 0.14, 2.4, 0.05, "#2b3340", { r: 0.4 }));
  const rod = X.cyl(0.06, 0.06, 7.4, "#c7ccd4", { m: 0.85, r: 0.25 }); rod.position.set(0, 0.14, -0.95); g.add(rod);
  const arm = X.cyl(0.035, 0.035, 0.95, "#c7ccd4", { m: 0.85, r: 0.25 }); arm.rotation.x = Math.PI / 2; arm.position.set(0, 6.6, -0.48); g.add(arm);
  const st = X.rbox(1.4, 0.34, 1.4, 0.08, "#f3f4f6", { r: 0.45 }); st.position.y = 0.14; g.add(st);
  const fl = X.vessel("flask", { r: 0.62, h: 1.5, color: o.fc || "#f8fafc", op: 0.45, level: 0.3 }); fl.g.position.y = 0.48; g.add(fl.g);
  const bur = X.vessel("burette", { r: 0.085, h: 4.3, color: o.bc || "#e8f4ff", op: 0.5, level: 1, marks: cap, every: 5, markLabels: (i) => cap - i }); bur.g.position.set(0, 2.45, 0); g.add(bur.g);
  const sm = new T.MeshBasicMaterial({ color: X.col(o.bc || "#dbeafe"), transparent: true, opacity: 0.6, depthWrite: false });
  const stream = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1, 6), sm); stream.position.set(0, 2.1, 0); stream.scale.y = 0.5; stream.visible = false; g.add(stream);
  const dropM = X.sphere(0.035, o.bc || "#dbeafe", { seg: 8 }); dropM.visible = false; g.add(dropM);
  X.tag(bur.g, `Бюретка ${cap} мл — ${o.ti}`); X.tag(fl.g, "Конус колба (соронзон хутгагч дээр)");
  let dt0 = -1, shown = o.fc || "#f8fafc", sop = 0.45;
  const Tt = { g, fl, bur, cap, V: 0,
    set(V) { Tt.V = clamp(fin(V), 0, cap); bur.setLevel(1 - Tt.V / cap); },
    flow(on) { stream.visible = !!on; },
    drip() { dt0 = 0; dropM.visible = true; dropM.position.set(0, 2.42, 0); },
    color(hex, op, k = 1) { shown = k >= 1 ? hex : mix(shown, hex, k); sop = k >= 1 ? op : lerp(sop, op, k); fl.setColor(shown, sop); },
    tick(dt) { if (dt0 >= 0) { dt0 += dt; dropM.position.y = 2.42 - 9 * dt0 * dt0; if (dropM.position.y < 1.1) { dropM.visible = false; dt0 = -1; } } },
  };
  return Tt;
}
const M = {};

/* ======================= carb — нүүрс усны чанарын сорил ======================= */
M.carb = (X) => {
  const P = X.p, K = anim();
  // ханд дахь нүүрс ус, г/100 мл (хүнсний найрлагын хүснэгтийн ойролцоо — сургалтын утга); ok — зөв ангилал
  const S = [
    { k: "glu", n: "Глюкоз 1 % (жишиг уусмал)", s: "Глюкоз", c: "#eef2f7", op: 0.25, z: { glu: 1 }, ok: ["ma"] },
    { k: "honey", n: "Зөгийн бал (1:10 уусмал)", s: "Зөгийн бал", c: "#f1cf6e", op: 0.5, z: { glu: 3.1, fru: 3.8, suc: 0.1 }, ok: ["mk", "mix"] },
    { k: "sugar", n: "Элсэн чихэр (1 % уусмал)", s: "Элсэн чихэр", c: "#f4f6f8", op: 0.22, z: { suc: 1 }, ok: ["dn"] },
    { k: "milk", n: "Сүү (1:2 шингэрүүлсэн)", s: "Сүү", c: "#f7f7ef", op: 0.9, z: { lac: 2.4 }, ok: ["dr"] },
    { k: "potato", n: "Төмсний ханд", s: "Төмс", c: "#ece3cb", op: 0.62, z: { st: 1.2, glu: 0.04 }, ok: ["poly"] },
    { k: "bread", n: "Талхны ханд", s: "Талх", c: "#e6d7b6", op: 0.66, z: { st: 1.0, mal: 0.3, glu: 0.05 }, ok: ["poly", "mix"] },
    { k: "apple", n: "Алимны шүүс", s: "Алимны шүүс", c: "#efd27e", op: 0.45, z: { fru: 5.9, glu: 2.4, suc: 2.1 }, ok: ["mk", "mix"] },
    { k: "unk", n: "Үл мэдэгдэх дээж X", s: "Дээж X", c: "#e9eef4", op: 0.3, z: {}, ok: [] },
  ];
  const UNK = [["fru", 1.5, "mk", "фруктоз 1.5 %"], ["glu", 1.5, "ma", "глюкоз 1.5 %"], ["gal", 1.5, "ma", "галактоз 1.5 %"], ["mal", 2, "dr", "мальтоз 2 %"], ["lac", 2, "dr", "лактоз 2 %"], ["suc", 2, "dn",
      "сахароз 2 %"], ["st", 1, "poly", "цардуул 1 %"]];
  const CLS = [["ma", "Моносахарид — альдоз"], ["mk", "Моносахарид — кетоз"], ["dr", "Ангижруулагч дисахарид"], ["dn", "Ангижруулдаггүй дисахарид"], ["poly", "Полисахарид (цардуул)"], ["mix",
      "Холимог (хэд хэдэн сахар)"]];
  const clsN = (k) => (CLS.find((c) => c[0] === k) || ["", "—"])[1];
  const TS = [["ben", "Бенедикт (ангижруулагч сахар)", "Бенедикт", "#3f7fd9", true], ["iod", "Люголь — иод (цардуул)", "Иод", "#c98a2b", false],
    ["sel", "Селиванофф (кетоз)", "Селиванофф", "#f3eee6", true], ["bar", "Барфоед (моно ↔ ди)", "Барфоед", "#5c9fe0", true]];
  const SK = S.map((s) => s.k), TK = TS.map((t) => t[0]), CK = CLS.map((c) => c[0]);
  const si = () => Math.max(0, SK.indexOf(P.smp)), tj = () => Math.max(0, TK.indexOf(P.test));

  /* ---- загвар ---- */
  let seed = 1, unkI = 0, vr = S.map(() => 1), res = [], guess = [], rev = [], oz = [];
  const blank = () => { res = S.map(() => Array(8).fill(null)); guess = S.map(() => ""); rev = S.map(() => Array(8).fill(true)); oz = S.map(() => 0); };
  function reseed(s) { seed = (s >>> 0) || 1; const R = rng(seed); unkI = R.i(UNK.length); vr = S.map(() => clamp(1 + 0.07 * R.g(), 0.85, 1.15)); }
  const comp = (i, hyd) => {
    const z = i === 7 ? { [UNK[unkI][0]]: UNK[unkI][1] } : S[i].z, o = {};
    for (const k of ["glu", "fru", "gal", "suc", "lac", "mal", "st"]) o[k] = (z[k] || 0) * vr[i];
    if (hyd) { o.glu += 0.526 * (o.suc + o.lac) + 1.05 * (o.mal + o.st * 0.95); o.fru += 0.526 * o.suc; o.gal += 0.526 * o.lac; o.suc = o.lac = o.mal = 0; o.st *= 0.05; }
    return o;
  };
  // сорилын хариу: v — эрчим, lvl — үнэлгээ, hex — уусмалын өнгө, ppt — тунадас (0..1), pc — тунадасны өнгө
  function react(i, j, t, hyd) {
    const o = comp(i, hyd), mono = o.glu + o.fru + o.gal, di = o.lac + o.mal;
    if (j === 0) { const v = mono * e1(t, 0.8) + (0.7 * o.lac + 0.65 * o.mal) * e1(t, 1.6) + 0.01 * o.st, lvl = v < 0.08 ? 0 : v < 0.5 ? 1 : v < 1 ? 2 : v < 1.5 ? 3 : 4;
      return { v, lvl, max: 4, hex: ramp([[0, "#3f7fd9"], [0.3, "#3aa655"], [0.8, "#c8c034"], [1.3, "#e08a2c"], [2, "#b4472c"]], v), ppt: v > 0.3 ? clamp(v / 2.5, 0.08, 1) : 0,
        pc: ramp([[0.3, "#9bbf3a"], [1, "#e2a23a"], [2, "#a8402a"]], v), txt: ["хөх хэвээр (сөрөг)", "ногоон (+)", "шар (++)", "улбар шар (+++)", "тоосгон улаан тунадас (++++)"][lvl] }; }
    if (j === 1) { const v = o.st, lvl = v < 0.02 ? 0 : v < 0.12 ? 1 : v < 0.5 ? 2 : 3;
      return { v, lvl, max: 3, hex: ramp([[0, "#c98a2b"], [0.05, "#7b5b78"], [0.25, "#2b3270"], [1, "#11152f"]], v), ppt: 0, pc: "#000000", txt: ["шаргал хүрэн (сөрөг)", "хөхөвтөр (+)", "хөх хар (++)",
          "хар хөх (+++)"][lvl] }; }
    if (j === 2) { const v = o.fru * e1(t, 0.6) + 0.5 * o.suc * e1(t, 1.5) + 0.07 * (o.glu + o.gal + di) * e1(t, 7, 3) + 0.02 * o.st * e1(t, 6, 3), lvl = v < 0.05 ? 0 : v < 0.2 ? 1 : v < 0.6 ? 2 : 3;
      return { v, lvl, max: 3, hex: ramp([[0, "#f3eee6"], [0.12, "#f2c4bd"], [0.4, "#e0646a"], [1.2, "#a8102c"]], v), ppt: 0, pc: "#000000", txt: ["өнгөгүй (сөрөг)", "цайвар ягаан (±)", "ягаан улаан (+)",
          "интоорын улаан (++)"][lvl] }; }
    const v = mono * e1(t, 1.4) + 0.6 * di * e1(t, 4, 4), lvl = v < 0.05 ? 0 : v < 0.3 ? 1 : 2;
    return { v, lvl, max: 2, hex: "#5c9fe0", ppt: v >= 0.05 ? clamp(v / 2, 0.06, 0.5) : 0, pc: "#b0402e", txt: ["хөх, тунадасгүй (сөрөг)", "бага зэргийн улаан тунадас (+)", "улаан тунадас ёроолд (++)"][lvl] };
  }
  reseed(1); blank();
  const slot = (j, hyd) => j + (hyd ? 4 : 0);
  const cell =(i, j = tj(), hyd = !!P.hyd) => res[i] && res[i][slot(j, hyd)];
  const resOf = (i, j = tj(), hyd = !!P.hyd) => { const c = cell(i, j, hyd); return c ? react(i, j, c[0], !!c[1]) : null; };
  // озазон (фенилгидразин, буцалж буй усан халаагуур): анхны талст үүсэх хугацаа (мин) ба хэлбэр; 0 — зөвхөн хөргөхөд (хугацаа — сургалтын утга)
  const OZ = { fru: [2, "n"], glu: [5, "n"], gal: [18, "r"], suc: [30, "n"], lac: [0, "p"], mal: [0, "s"] };
  const OZN = { n: "шар зүү — шүүр, боодол хэлбэр (глюкоз, фруктоз, манноз ижил озазон өгнө)", r: "ромб хавтгай, өргөст бөмбөлөг (галактоз)",
    p: "хөвөн бөмбөлөг — «нунтгийн хөвсгөр» (лактоз)", s: "наран цэцгийн дэлбээ (мальтоз)" };
  function ozOf(i, hyd) {
    const o = comp(i, hyd), hot = ["fru", "glu", "gal", "suc"].filter((k) => o[k] > 0.05).map((k) => OZ[k]).sort((a, b) => a[0] - b[0])[0];
    const cool = ["lac", "mal"].filter((k) => o[k] > 0.05).map((k) => OZ[k][1]);
    if (hot) return { t: hot[0], sh: hot[1], txt: `${hot[0]} мин-д халуунд: ${OZN[hot[1]]}${hot[0] >= 30 ? " — урвалжийн хүчилд гидролизлэгдсэний дараа" : ""}` };
    if (cool.length) return { t: 0, sh: cool[0], txt: `халуунд үүсэхгүй, хөргөхөд: ${OZN[cool[0]]}` };
    return { t: -1, sh: "", txt: "талст үүсээгүй — чөлөөт карбонилгүй (полисахарид)" };
  }

  /* ---- 3D ---- */
  const RX = -2.3, RZ = 1.0, rk = X.rack(8, { gap: 0.66 }); X.add(rk.g, RX, 0, RZ); X.tag(rk.g, "Сорьцны тавиур — 8 дээж");
  const tx = (i) => RX + rk.slots[i][0], TY = rk.slots[0][1], HOME = (i) => [tx(i), TY, RZ];
  const tubes = S.map((s, i) => {
    const v = X.vessel("tube", { r: 0.2, h: 1.7, color: s.c, op: s.op, level: 0.4 }); X.add(v.g, ...HOME(i));
    X.tag(v.g, `${i + 1}. ${s.n} — дарж сонгох`, () => { X.setParam("smp", s.k); I.onParam("smp"); });
    const pm = own(X, "#b4472c", { r: 0.9 }), pp = X.cyl(0.165, 0.17, 1, pm, { seg: 16 }); pp.position.y = 0.05; pp.visible = false; v.g.add(pp);
    const nt = X.text(String(i + 1), { w: 0.2, size: 60, color: "#1e293b" }); X.add(nt, tx(i), 0.42, RZ + 0.37);
    return { v, pm, pp, hex: s.c, op: s.op, h: 0 };
  });
  const sel = marker(X); const lbSel = X.label("", [RX, 3.1, RZ], { cls: "big" });
  // усан халаагуур (буцалж буй ус)
  const BX = 2.3, BZ = 0.8, hp = X.hotplate({ color: "#f8fafc" }); X.add(hp.g, BX, 0, BZ); X.tag(hp.g, "Халаагуур — усан халаагуур 100 °C");
  const bath = X.vessel("beaker", { r: 0.95, h: 1.6, color: "#d6ebfb", op: 0.32, level: 0.62 }); X.add(bath.g, BX, hp.topY, BZ); X.tag(bath.g, "Буцалж буй усан халаагуур (шилэн аяга)");
  const bub = X.bubbles({ parent: bath.g, r: 0.7, y0: 0.1, y1: () => bath.y, size: 0.035, n: isLow() ? 18 : 40, speed: 1.4 });
  const thm = X.cyl(0.035, 0.035, 2.2, "#e5e7eb", { r: 0.3 }); thm.position.set(0.6, 0.3, -0.3); thm.rotation.z = -0.12; bath.g.add(thm);
  const tmr = X.device({ w: 1.9, h: 1.0, d: 1.2, color: "#e9edf3", screen: { w: 1.5, h: 0.5, y: 0.62 }, label: "Секундомер", labelY: 0.2 }); X.add(tmr.g, 4.7, 0, 1.2, -0.35);
  X.tag(tmr.g, "Секундомер — халаах хугацаа");
  // урвалжийн лонх, дусаагуур
  const RB = [["Бенедикт", "#1d4ed8"], ["Люголь", "#7c2d12"], ["Селиванофф", "#9ca3af"], ["Барфоед", "#2563eb"], ["HCl 2 М", "#0e7490"]];
  const bpos = (j) => [-5.0 + j * 0.85, 0, -2.0];
  RB.forEach(([n, c], j) => { const b = X.bottle({ h: 0.85, r: 0.27, color: c, label: n }); X.add(b, ...bpos(j)); X.tag(b, j < 4 ? `${TS[j][1]} — дарж сонгох` : "2 М HCl — гидролизод", j < 4 ?
      () => { X.setParam("test", TS[j][0]); I.onParam("test"); } : undefined); });
  const drp = dropper(X, TS[0][3]), DREST = () => { const p = bpos(tj()); return [p[0] + 0.42, 0.05, p[2] + 0.45]; }; X.add(drp.g, ...DREST()); X.tag(drp.g, "Дусаагуур");
  // хүнсний дээж (тавцангийн ар тал)
  const FZ = -2.9;
  X.tag(X.add(X.cyl(0.32, 0.32, 0.6, own(X, "#e0a526", { op: 0.85, r: 0.2 })), -0.2, 0, FZ), "Зөгийн бал");
  X.tag(X.add(X.cyl(0.4, 0.3, 0.3, "#f8fafc", { r: 0.3 }), 0.8, 0, FZ), "Элсэн чихэр");
  X.tag(X.add(X.rbox(0.5, 1.1, 0.5, 0.04, "#e0f2fe", { r: 0.6 }), 1.8, 0, FZ), "Сүү (хайрцаг)");
  const pot = X.add(X.sphere(0.32, "#a47b4a", { r: 0.9 }), 2.8, 0.22, FZ); pot.scale.set(1.3, 0.75, 1); X.tag(pot, "Төмс");
  X.tag(X.add(X.rbox(1.1, 0.5, 0.6, 0.2, "#c98b45", { r: 0.8 }), 4.0, 0, FZ), "Талх");
  X.tag(X.add(X.sphere(0.3, "#c0262d", { r: 0.4 }), 5.1, 0.3, FZ), "Алим");
  X.tag(X.add(X.bottle({ h: 0.8, r: 0.26, color: "#64748b", label: "X ?" }), 5.9, 0, FZ + 0.2), "Үл мэдэгдэх дээж X");
  // микроскоп ×100 ба окулярын цонх (канвасыг зөвхөн сорилын үед зурна)
  const mic = new T.Group(); mic.add(X.rbox(0.9, 0.12, 0.7, 0.05, "#1f2937"));
  { const arm = X.rbox(0.18, 1.3, 0.2, 0.05, "#e5e7eb", { r: 0.4 }); arm.position.set(0, 0.12, -0.22); mic.add(arm); const st = X.box(0.6, 0.05, 0.5, "#374151"); st.position.y = 0.55; mic.add(st);
    const tb = X.cyl(0.08, 0.1, 0.75, "#e5e7eb", { m: 0.4, r: 0.3 }); tb.rotation.x = 0.35; tb.position.set(0, 0.85, -0.05); mic.add(tb); }
  X.add(mic, 5.3, 0, -0.8, -0.4);
  const ov = X.overlay({ title: "Микроскоп ×100 — озазоны талст", round: true, w: 240, h: 240, hidden: true });
  X.tag(mic, "Микроскоп ×100 — озазоны талст (дарж нээх)", () => ov.show(true));
  X.label("Урвалж", [-3.3, 1.75, -2.0]); X.label("Усан халаагуур", [BX, 2.9, BZ]); X.label("Хүнсний дээж", [2.9, 1.3, FZ]);

  /* ---- дүрслэл ---- */
  const g10 = gate(8);
  function target(i) {
    const s = S[i], r = rev[i][slot(tj(), !!P.hyd)] ? resOf(i) : null;
    if (!r) return [s.c, s.op, 0, "#000000"];
    const mask = s.op > 0.8 ? 0.5 : 0.92, hex = mix(s.c, r.hex, mask);
    return [hex, Math.max(s.op, 0.55), r.ppt, r.pc];
  }
  function render(dt) {
    const k = 1 - Math.exp(-dt * 4);
    tubes.forEach((tb, i) => { const [hex, op, ppt, pc] = target(i); tb.hex = mix(tb.hex, hex, k); tb.op = lerp(tb.op, op, k); tb.v.setColor(tb.hex, tb.op);
      tb.h = lerp(tb.h, ppt * 0.26, k); tb.pp.visible = tb.h > 0.008; tb.pp.scale.y = Math.max(0.001, tb.h); paint(X, tb.pm, pc); });
    const i = si(); sel.position.set(tx(i), TY + 2.35, RZ);
  }
  function screen() {
    const t = +P.t, j = tj();
    tmr.scr.set(TS[j][4] ? [`${nf(t, 1)} мин`, "100 °C"] : ["хүйтнээр", "20 °C"]);
    const i = si(), r = resOf(i);
    lbSel.set(`${i + 1}. ${S[i].s} · ${TS[j][2]}${P.hyd ? " (гидролиз)" : ""}: ${r ? r.txt : "сорил хийгээгүй"}`);
  }
  function bars() { const j = tj(); X.bars(S.map((s, i) => { const r = resOf(i, j); return [s.s, r ? r.lvl : 0, r ? r.hex : "#cbd5e1"]; })); }

  function drawOz(i, r) {
    const c = ov.ctx, W = ov.W, H = ov.H, R = rng(seed + 97 * i + 7);
    c.fillStyle = "#f6f1dc"; c.fillRect(0, 0, W, H); c.strokeStyle = "#b88a12"; c.lineWidth = 1.2;
    if (!r || !r.sh) { txt(c, r ? "талст алга" : "сорил хийгээгүй", W / 2, H / 2, { a: "center", f: F(15, 700), c: "#64748b" }); return; }
    for (let k = 0, n = isLow() ? 6 : 10; k < n; k++) {
      const x = R.u(25, W - 25), y = R.u(25, H - 25), a0 = R() * TAU;
      if (r.sh === "n") for (let q = 0; q < 14; q++) { const a = a0 + R.u(-0.35, 0.35), L = R.u(14, 30); c.beginPath(); c.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L); c.lineTo(x + Math.cos(a) * L, y +
          Math.sin(a) * L); c.stroke(); }
      else if (r.sh === "p") for (let q = 0; q < 26; q++) { const a = R() * TAU, L = R.u(4, 9); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); c.stroke(); }
      else if (r.sh === "s") for (let q = 0; q < 12; q++) { const a = a0 + q * TAU / 12; c.beginPath(); c.ellipse(x + Math.cos(a) * 10, y + Math.sin(a) * 10, 9, 3, a, 0, TAU); c.stroke(); }
      else { const z = R.u(6, 11); c.beginPath(); c.moveTo(x - z, y); c.lineTo(x, y - z * 0.6); c.lineTo(x + z, y); c.lineTo(x, y + z * 0.6); c.closePath(); c.stroke(); }
    }
  }
  /* ---- үйлдэл ---- */
  function doOz(i) {
    const hyd = !!P.hyd, r = ozOf(i, hyd); oz[i] |= hyd ? 2 : 1;
    X.row([S[i].s, "Озазон (фенилгидразин)", r.t > 0 ? r.t : "—", hyd ? "тийм" : "үгүй", r.txt, r.sh ? "+" : "−"]);
    ov.title(`Микроскоп ×100 — ${S[i].s}`); drawOz(i, r); ov.show(true); X.step(2);
    K.hop(tubes[i].v.g, [BX, hp.topY + 0.35, BZ], TY + 3.2, 0.5, () => bub.set(1)); K.wait(0.6, () => bub.set(0.25)); K.hop(tubes[i].v.g, HOME(i), TY + 3.2, 0.5);
    X.note(`${S[i].s}: ${r.txt}`);
  }
  function runOne(i, quick) {
    const j = tj(), t = TS[j][4] ? +P.t : 0, hyd = !!P.hyd, sl = slot(j, hyd);
    res[i][sl] = [t, hyd ? 1 : 0]; rev[i][sl] = false;
    const r = react(i, j, t, hyd), tb = tubes[i], top = TY + 2.6;
    X.row([S[i].s, TS[j][2], TS[j][4] ? t : "—", hyd ? "тийм" : "үгүй", r.txt, r.lvl > 0 ? "+" : "−"]);
    K.hop(drp.g, [tx(i), top, RZ], top + 0.6, quick ? 0.25 : 0.45, () => { X.drop([tx(i), top - 0.05, RZ], TY + 0.7, TS[j][3]); paint(X, drp.lm, TS[j][3]); });
    if (TS[j][4] && !quick) {
      K.wait(0.15); K.hop(tb.v.g, [BX, hp.topY + 0.35, BZ], TY + 3.2, 0.5, () => bub.set(1));
      K.wait(0.9, () => { rev[i][sl] = true; bub.set(0.25); }); K.hop(tb.v.g, HOME(i), TY + 3.2, 0.5);
    } else K.wait(quick ? 0.05 : 0.3, () => { rev[i][sl] = true; });
    return r;
  }
  function runAll() {
    const j = tj(); for (let i = 0; i < S.length; i++) runOne(i, true);
    if (TS[j][4]) { K.seq(0.01, null, () => bub.set(1)); K.wait(0.8, () => bub.set(0.25)); }
    K.hop(drp.g, DREST(), TY + 3, 0.4); bars(); X.step(TS[j][4] ? (j === 0 ? 0 : 2) : 1);
    X.note(`${TS[j][2]}${P.hyd ? " (гидролизийн дараа)" : ""}: 8 дээжийг шалгалаа`);
  }
  function summary() {
    let n = 0; for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) if (res[i][j]) n++;
    const selA = S.flatMap((_, i) => [res[i][2], res[i][6]].filter(Boolean)), barA = S.flatMap((_, i) => [res[i][3], res[i][7]].filter(Boolean));
    const selOk = selA.length > 0 && selA.every((c) => c[0] <= 2), barOk = barA.length > 0 && barA.every((c) => c[0] <= 3);
    const hs = res[2][4] ? react(2, 0, res[2][4][0], true) : null, hOk = !!hs && hs.lvl >= 2 && !!res[2][0];
    let ok = 0; const tb = [];
    for (let i = 0; i < 7; i++) { const g = guess[i], good = !!g && S[i].ok.includes(g); if (good) ok++;
      tb.push(`${esc(S[i].s)}: ${g ? esc(clsN(g)) : "ангилаагүй"} ${good ? "✓" : `✗ (зөв: ${esc(S[i].ok.map(clsN).join(" / "))})`}`); }
    const uOk = guess[7] === UNK[unkI][2], ozN = oz.filter(Boolean).length, ozD = !!(oz[3] || oz[5] || oz[7]);
    const G = grade("Нүүрс усны чанарын сорил", [
      [n / 28, 20, `Мэдэгдэх 7 дээжийг 4 сорилоор шалгасан (${n}/28)`],
      [selOk, 10, `Селиваноффыг ≤ 2 мин халааж уншсан${selA.length ? "" : " (хийгээгүй)"} — урт халаалтад альдоз хуурамч эерэг өгнө`],
      [barOk, 10, `Барфоедыг ≤ 3 мин уншсан${barA.length ? "" : " (хийгээгүй)"} — дисахарид 7–10 мин-д тунадас өгнө`],
      [hOk, 10, "Элсэн чихрийг гидролизлэхээс өмнө ба дараа Бенедиктээр шалгасан → ангижруулдаггүй дисахарид батлагдсан"],
      [Math.min(1, ozN / 3) * (ozD ? 1 : 0.5), 10, `Озазоны талстыг ${ozN}/3+ дээжинд харсан${ozD ? "" : " (лактоз/мальтоз агуулсан дээж ороогүй)"} — изомер сахарыг ялгана`],
      [ok / 7, 25, `Мэдэгдэх дээжийн ангилал зөв ${ok}/7`],
      [uOk, 15, `Үл мэдэгдэх X: ${guess[7] ? esc(clsN(guess[7])) : "ангилаагүй"} ${uOk ? "✓" : "✗"} (жинхэнэ: ${esc(UNK[unkI][3])} — ${esc(clsN(UNK[unkI][2]))})`],
    ], `<small>${tb.join("; ")}.</small>`);
    X.result(G.html); X.step(5); return G.s;
  }

  const I = {
    title: "Хүнсний нүүрс усны чанарын сорил: Бенедикт, иод, Селиванофф, Барфоед, озазон",
    goal: "Хүнсний 7 дээж (глюкоз, зөгийн бал, элсэн чихэр, сүү, төмс, талх, алимны шүүс) ба <b>үл мэдэгдэх дээж X</b>-ийг <b>Бенедиктийн</b> (ангижруулагч сахар), <b>иодын</b> (цардуул), <b>Селиваноффын</b> " +
        "(кетоз), <b>Барфоедын</b> (моно ↔ ди) сорилоор шалгаж, <b>озазоны талст</b>ыг микроскопоор харж, хүчлийн гидролизийн өмнө ба дараах хариуг харьцуулан <b>моно-, ди-, полисахарид</b> гэж ангилах.",
    kit: ["Сорьцны тавиур, 8 хуруу шил, хуруу шилний бариул", "Бенедиктийн урвалж (CuSO₄, натрийн цитрат, Na₂CO₃)", "Люголийн уусмал (I₂ + KI)", "Селиваноффын урвалж (резорцин + конц. HCl)",
      "Барфоедын урвалж (Cu(CH₃COO)₂ + CH₃COOH)", "Фенилгидразин·HCl + натрийн ацетат (озазон), микроскоп ×100", "2 М HCl, 2 М NaOH (гидролиз, саармагжуулалт)", "Усан халаагуур 100 °C, секундомер",
          "Дээжийн ханд: 1 г хүнс / 10 мл ус (сургалтын найрлага)"],
    theory: "<p><b>Бенедикт:</b> шүлтлэг орчинд цитраттай комплекс Cu²⁺-ийг чөлөөт альдегид (кето) бүлэгтэй <b>ангижруулагч сахар</b> Cu₂O болгон ангижруулна: хөх → ногоон → шар → улбар шар → <b>тоосгон улаан " +
        "тунадас</b> (хагас тоон: &lt; 0.5 % ногоон, &gt; 2 % тоосгон улаан). Сахароз нь глюкозын C1 ба фруктозын C2 гликозидын холбоогоор холбогдсон тул <b>ангижруулдаггүй</b>; HCl-ээр буцалгаж гидролизлэвэл " +
        "(сахароз → глюкоз + фруктоз) эерэг болно.</p>" +
      "<p><b>Иод:</b> амилозын спираль дотор I₃⁻/I₅⁻ гинж орж <b>хөх хар</b> өнгө өгнө (амилопектин — улаан ягаан); халаахад спираль задарч өнгө арилдаг тул хүйтнээр хийнэ. <b>Селиванофф:</b> конц. HCl-д кетогексоз " +
          "хурдан 5-гидроксиметилфурфурал болж резорцинтой <b>интоорын улаан</b> нэгдэл өгнө (&lt; 1–2 мин); альдоз удаан (&gt; 5 мин халаавал цайвар ягаан — хуурамч эерэг).</p>" +
      "<p><b>Барфоед:</b> хүчиллэг (цууны) орчинд Cu²⁺ сул исэлдүүлэгч — моносахарид 2–3 мин-д, ангижруулагч дисахарид 7–10 мин-д улаан Cu₂O тунадас өгнө, тиймээс уншилтын хугацаа шийдвэрлэх. Ангилал: Бенедикт + / " +
          "Барфоед хурдан + → моносахарид (Селиванофф + бол кетоз); Бенедикт + / Барфоед удаан → ангижруулагч дисахарид; Бенедикт − / гидролизийн дараа + → ангижруулдаггүй дисахарид; иод + → цардуул. Найрлага, " +
          "хугацааны тогтмол — сургалтын утга.</p>" +
      "<p><b>Озазон:</b> фенилгидразин C1 ба C2-той урвалд орж шар талст өгнө. C2-оор ялгаатай глюкоз, фруктоз, манноз <b>ижил</b> озазон (зүү, шүүр) өгөх ч фруктоз ≈ 2 мин, " +
      "глюкоз ≈ 5 мин-д тунана; галактоз ≈ 15–20 мин (ромб хавтгай); лактоз (хөвөн бөмбөлөг), мальтоз (наран цэцэг) зөвхөн хөргөхөд; сахароз урвалжийн хүчилд удаан гидролизлэгдэнэ.</p>",
    safety: "Хамгаалах шил, хувцас заавал. Селиваноффын урвалж конц. HCl ба резорцинтой — <b>татах шүүгээнд</b>, арьсанд хүргэхгүй. Буцалж буй усан халаагуурт хуруу шилийг <b>бариулаар</b> барьж, амсрыг өөрөөсөө " +
        "болон бусдаас холдуулна. Бенедиктийн урвалж шүлтлэг, иод толбо үлдээнэ. Фенилгидразин хортой, арьсаар шингэнэ — бээлий, татах шүүгээ. Хүнсний дээжийг лабораторид амтлахгүй.",
    steps: ["Дээж сонгоод Бенедиктийн урвалжаар 3–5 мин буцалж буй усан халаагуурт халаана", "Люголийн (иод) сорилыг хүйтнээр хийж цардуулыг илрүүлнэ",
      "Селиваноффыг ≤ 2 мин, Барфоедыг ≤ 3 мин халааж уншина; озазоны талстыг микроскопоор харна", "Элсэн чихрийг HCl-ээр гидролизлээд дахин Бенедиктээр шалгана",
      "Дээж бүрийг ангилж бүртгэнэ, үл мэдэгдэх X-ийг тодорхойлно", "Дүгнэлт: ангилал, хугацааны дүрэм, гидролизийн нотолгоо"],
    params: [
      { k: "smp", n: "Дээж", opts: S.map((s, i) => [s.k, `${i + 1}. ${s.n}`]), v: "glu" },
      { k: "test", n: "Сорил", opts: TS.map((t) => [t[0], t[1]]), v: "ben" },
      { k: "t", n: "Халаах хугацаа", u: "мин", min: 0.5, max: 10, step: 0.5, v: 3 },
      { k: "hyd", n: "Дээжийг HCl-ээр гидролизлэсэн (10 мин буцалгаад саармагжуулсан)", bool: true, v: false },
      { k: "cls", n: "Ангилал (таамаг)", opts: CLS, v: "ma" },
    ],
    actions: [{ k: "run", n: "Сорил хийх", icon: "drop", pri: true }, { k: "all", n: "8 дээжинд зэрэг", icon: "play" }, { k: "oz", n: "Озазон (микроскоп)", icon: "search" },
      { k: "rec", n: "Ангилал бүртгэх", icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Дээж", y: "Хариуны эрчим (0 — сөрөг)", yr: [0, 4] },
    cols: ["Дээж", "Сорил", "Хугацаа, мин", "Гидролиз", "Ажиглалт", "Дүн"],
    view: { pos: [-0.2, 9.6, 12.4], target: [-0.2, 0.8, -0.8] },
    reset() { K.flush(); reseed(newSeed()); blank(); tubes.forEach((tb, i) => { tb.v.g.position.set(...HOME(i)); tb.hex = S[i].c; tb.op = S[i].op; tb.h = 0; });
      drp.g.position.set(...DREST()); bub.set(0.25); X.clearRows(); X.result(null); ov.show(false); drawOz(0, null); bars(); screen(); },
    onParam(k) {
      if (k === "test") { if (!K.busy()) drp.g.position.set(...DREST()); paint(X, drp.lm, TS[tj()][3]); bars(); }
      if (k === "hyd") { bars(); if (P.hyd) X.step(3); }
      if (k === "smp" || k === "test" || k === "hyd" || k === "t") screen();
    },
    onAction(k, down) {
      if (down === false) return;
      const i = si(), j = tj();
      if (k === "run") { const r = runOne(i, false); K.hop(drp.g, DREST(), TY + 3, 0.4); bars(); X.step(j === 0 ? (P.hyd ? 3 : 0) : j === 1 ? 1 : 2);
        X.note(`${S[i].s} · ${TS[j][2]}: ${r.txt}`); }
      else if (k === "all") runAll();
      else if (k === "oz") doOz(i);
      else if (k === "rec") { guess[i] = oneOf(P.cls, CK, "ma"); X.row([S[i].s, "Ангилал", "—", "—", clsN(guess[i]), "таамаг"]); X.step(4); X.note(`${S[i].s} → «${clsN(guess[i])}» гэж бүртгэлээ`); }
      else if (k === "chk") summary();
      screen();
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); K.run(dt); render(dt); if (g10(dt)) screen(); },
    read() {
      const i = si(), j = tj(), r = resOf(i); let n = 0, g = 0; res.forEach((a) => a.forEach((c) => { if (c) n++; })); guess.forEach((c) => { if (c) g++; });
      return [["Дээж", S[i].s], ["Сорил", TS[j][2]], ["Халаалт", TS[j][4] ? nf(+P.t, 1) : "—", TS[j][4] ? "мин" : ""], ["Гидролиз", P.hyd ? "тийм" : "үгүй"],
        ["Ажиглалт", r ? r.txt : "—"], ["Хийсэн сорил", String(n), "/64"], ["Ангилсан", String(g), "/8"]];
    },
    busy: () => K.busy(),
    snap: () => ({ seed, res: res.map((a) => a.map((c) => c ? [c[0], c[1]] : 0)), guess: guess.slice(), oz: oz.slice() }),
    load(s) {
      if (!s || typeof s !== "object") return; K.flush(); reseed(num(s.seed, 1, 4294967295, seed)); blank();
      (Array.isArray(s.res) ? s.res.slice(0, 8) : []).forEach((a, i) => (Array.isArray(a) ? a.slice(0, 8) : []).forEach((c, j) => {
        if (Array.isArray(c)) res[i][j] = [num(c[0], 0, 10, 3), c[1] ? 1 : 0]; }));
      (Array.isArray(s.guess) ? s.guess.slice(0, 8) : []).forEach((g, i) => { guess[i] = g ? oneOf(g, CK, "") : ""; });
      oz = S.map((_, i) => num(Array.isArray(s.oz) ? s.oz[i] : 0, 0, 3, 0) | 0);
      tubes.forEach((tb, i) => tb.v.g.position.set(...HOME(i))); drp.g.position.set(...DREST()); bars(); screen();
    },
    dispose() {},
  };
  return I;
};

/* ======================= prot — биуретийн колориметр, хандлалт, денатурац ======================= */
M.prot = (X) => {
  const P = X.p, K = anim();
  // P — уураг, г/100 г (хүнсний найрлагын хүснэгтийн ойролцоо); ew/en — усаар/0.1 М NaOH-оор хандлах бүрэн байдал; tb — булингар (A, 2 г-д);
  // fr — уургийн бүлэг: [хувь, денатурацын T °C, pI, хүчлээр натив төлөвт тунах эсэх] — сургалтын утга
  const S = [
    { k: "milk", n: "Сүү (3.2 % өөхтэй)", s: "Сүү", P: 3.3, ew: 1.0, en: 1.0, tb: 0.06, c: "#f7f7ef", fr: [[0.8, 140, 4.6, 1], [0.2, 74, 5.2, 0]] },
    { k: "egg", n: "Өндөгний цагаан", s: "Өндөгний цагаан", P: 10.9, ew: 0.97, en: 1.0, tb: 0.02, c: "#f1eed2", fr: [[0.54, 80, 4.5, 0], [0.12, 62, 6.0, 0], [0.11, 150, 4.1, 0], [0.04, 75, 10.7, 0], [0.19, 70, 5.5,
        0]] },
    { k: "beef", n: "Үхрийн мах (булчин, түүхий)", s: "Мах", P: 20.5, ew: 0.38, en: 0.95, tb: 0.03, c: "#e7b3aa", fr: [[0.55, 52, 5.3, 0], [0.15, 75, 5.2, 0], [0.3, 64, 6.0, 0]] },
    { k: "soy", n: "Шар буурцгийн гурил", s: "Шар буурцаг", P: 36.5, ew: 0.7, en: 0.93, tb: 0.04, c: "#eee0b4", fr: [[0.4, 90, 4.6, 1], [0.3, 72, 4.8, 1], [0.3, 70, 5.0, 0]] },
    { k: "unk", n: "Үл мэдэгдэх: уургийн ундаа (X)", s: "Ундаа X", P: 8, ew: 1.0, en: 1.0, tb: 0.01, c: "#f2e8d2", fr: [[1.0, 72, 5.1, 0]] },
  ];
  const SK = S.map((s) => s.k), si = () => Math.max(0, SK.indexOf(P.smp)), STD = [0, 2, 4, 6, 8, 10], VX = 50;
  // чанарын сорил: amino — [Tyr, Trp, Cys (г/100 г уураг), чөлөөт NH₂-ийн хүчин зүйл] — ойролцоо (сургалтын утга); X ундааны уургийн эх үүсвэр seed-ээр
  const AA = { milk: [5.0, 1.4, 0.8, 0.02], egg: [4.0, 1.5, 2.6, 0.02], beef: [3.4, 1.1, 1.2, 0.03], soy: [3.6, 1.3, 1.4, 0.02] };
  const UPT = [["whey", "Ийлдсийн уураг", [3.4, 2.0, 2.4, 0.03]], ["cas", "Казеин", [5.6, 1.3, 0.3, 0.02]], ["col", "Коллагены гидролизат (пептид)", [0.5, 0, 0, 0.3]]];
  const QT = [["xan", "Ксантопротейн (HNO₃ → NH₃)", "Ксанто", 1, [0.02, 0.1, 0.3], ["шар биш — сөрөг", "цайвар шар (+)", "шар → NH₃-д улбар шар (++)", "тод улбар шар (+++)"],
      ["#f5f1e1", "#f6e27a", "#f2b53a", "#e8871e"]],
    ["trp", "Хопкинс–Коул (триптофан)", "Trp", 1, [0.004, 0.025], ["цагираггүй — сөрөг", "цайвар ягаан цагираг (+)", "тод нил ягаан цагираг (++)"], ["#f3efe6", "#c6a6d8", "#8b5cf6"]],
    ["sul", "Хар тугалганы ацетат + NaOH (цистеин)", "S", 2, [0.004, 0.03], ["өнгөгүй — сөрөг", "бор (PbS бага) (+)", "хар тунадас PbS (++)"], ["#f1f1ef", "#a47551", "#2b2522"]],
    ["nin", "Нингидрин (чөлөөт α-NH₂)", "Нин", 3, [0.03, 0.3], ["цайвар — сул/сөрөг", "ягаан (+)", "тод нил ягаан (++)"], ["#f6f1da", "#c4b5fd", "#6d28d9"]]];
  const QK = QT.map((q) => q[0]), aaOf = (i) => i === 4 ? UPT[uSrc][2] : AA[S[i].k];
  // туйлширсан хандад (1 г / 50 мл, D = 1): эрчим = C·хувь/100 эсвэл C·NH₂-хүчин зүйл
  function qual(i, q) { const t = QT[q], a = aaOf(i), C = cuvC(i, +P.m, P.solv, 1), v = t[3] === 1 ? C * (a[0] * (q ? 0 : 1) + a[1]) / 100 : C * a[t[3]] / (t[3] === 3 ? 1 : 100);
    const lvl = t[4].filter((th) => v >= th).length; return { v, lvl, txt: t[5][lvl], hex: t[6][lvl] }; }
  const biu = (C) => ramp([[0, "#8db4ea"], [3, "#8a7fd0"], [7, "#7445b8"], [12, "#5b2a96"]], C);
  const Atrue = (C) => 0.032 + 0.0505 * C / (1 + C / 45);
  function solFrac(s, T, pH) {
    let sol = 0;
    for (const [f, Td, pI, acid] of s.fr) { const N = 1 / (1 + Math.exp((T - Td) / 3)), pa = acid ? Math.exp(-(((pH - pI) / 0.45) ** 2)) : 0, pd = 0.35 + 0.65 * Math.exp(-(((pH - pI) / 0.9) ** 2));
      sol += f * (1 - clamp(N * pa + (1 - N) * Math.max(pd, pa), 0, 1)); }
    return clamp(sol, 0, 1);
  }

  /* ---- загвар ---- */
  let seed = 1, cal = null, meas = [], den = [], nM = 0, uSrc = 0, quals = [], srcG = -1;
  function reseed(s) { seed = (s >>> 0) || 1; const R = rng(seed); S[4].P = Math.round(R.u(4.5, 12) * 10) / 10; uSrc = R.i(UPT.length); }
  reseed(1);
  const noise = (k) => rng((seed ^ Math.imul(k + 1, 2654435761)) >>> 0).g();
  const fit = () => cal && cal.length >= 3 ? X.linfit(cal) : null;
  function cuvC(i, m, solv, dil) { const s = S[i]; return m * s.P * (solv === "n" ? s.en : s.ew) / 5 / dil; } // мг/мл кюветийн уусмалд (50 мл ханд)
  function measure() {
    const i = si(), m = +P.m, dil = +P.dil, C = cuvC(i, m, P.solv, dil), tb = P.clar ? 0 : S[i].tb * m / 2 / dil;
    const A = Math.max(0, Atrue(C) + tb + 0.003 * noise(++nM));
    meas.push([i, m, P.solv === "n" ? 1 : 0, dil, P.clar ? 1 : 0, +A.toFixed(4)]); if (meas.length > 40) meas.shift();
    return meas[meas.length - 1];
  }
  function evalM(r) { // → {A, C, pct, ref, err, inR}
    const [i, m, , dil, , A] = r, f = fit(), C = f && f.a > 1e-6 ? (A - f.b) / f.a : NaN, pct = C * dil * 5 / m, ref = S[i].P;
    return { A, C, pct, ref, err: (pct - ref) / ref * 100, inR: C >= 0.8 && C <= 10.5 };
  }
  const lastM = (i) => { for (let k = meas.length - 1; k >= 0; k--) if (meas[k][0] === i) return meas[k]; return null; };
  const lastD = (i) => { for (let k = den.length - 1; k >= 0; k--) if (den[k][0] === i) return den[k]; return null; };

  /* ---- 3D ---- */
  const RX = -3.6, RZ = 1.1, rk = X.rack(7, { gap: 0.6 }); X.add(rk.g, RX, 0, RZ); X.tag(rk.g, "Тавиур: BSA стандарт 0–10 мг/мл ба дээж (биуретийн урвалж нэмсэн)");
  const tx = (i) => RX + rk.slots[i][0], TY = rk.slots[0][1];
  const stdT = STD.map((C, i) => { const v = X.vessel("tube", { r: 0.18, h: 1.5, color: "#e5eef9", op: 0.35, level: 0.5 }); X.add(v.g, tx(i), TY, RZ); X.tag(v.g, `BSA стандарт ${C} мг/мл + биуретийн урвалж`);
    X.add(X.text(String(C), { w: i ? 0.2 : 0.18, size: 58, color: "#1e293b" }), tx(i), 0.42, RZ + 0.37); return v; });
  const smpT = X.vessel("tube", { r: 0.18, h: 1.5, color: "#e5eef9", op: 0.35, level: 0.5 }); X.add(smpT.g, tx(6), TY, RZ); X.tag(smpT.g, "Дээжийн хандын хуруу шил + биуретийн урвалж");
  X.add(X.text("Д", { w: 0.2, size: 58, color: "#b91c1c" }), tx(6), 0.42, RZ + 0.37);
  // фотоколориметр
  const PX = 0.5, PZ = 0.7, ph = X.device({ w: 2.6, h: 1.1, d: 1.9, color: "#e9edf3", screen: { w: 1.9, h: 0.5, y: 0.75 }, label: "Фотоколориметр · 540 нм", labelY: 0.24 }); X.add(ph.g, PX, 0, PZ);
  X.tag(ph.g, "Фотоколориметр — ногоон шүүлтүүр 540 нм, гэрлийн зам 1 см");
  X.add(X.box(0.5, 0.32, 0.5, "#1f2937", { m: 0.3 }), PX + 0.7, 1.1, PZ - 0.3);
  const cuvM = own(X, "#e5eef9", { op: 0.8 }), cuv = new T.Group(); const cg = X.box(0.2, 0.55, 0.2, X.glass()); cg.renderOrder = 2; cuv.add(cg);
  const cl = new T.Mesh(new T.BoxGeometry(0.15, 0.38, 0.15), cuvM); cl.position.y = 0.22; cl.renderOrder = 1; cuv.add(cl); X.add(cuv, PX + 0.7, 1.24, PZ - 0.3); X.tag(cuv, "Кювет (1 см)");
  // денатурацын байрлал: халаагуур, аяга, бүлэгнэл (InstancedMesh), T/pH заагч
  const DX = 3.8, DZ = 0.7, hp = X.hotplate({ color: "#f8fafc" }); X.add(hp.g, DX, 0, DZ); X.tag(hp.g, "Халаагуур — денатурацын температур");
  const bk = X.vessel("beaker", { r: 0.85, h: 1.4, color: S[0].c, op: 0.92, level: 0.55 }); X.add(bk.g, DX, hp.topY, DZ); X.tag(bk.g, "Шилэн аяга: дээж (100 мл)");
  const NP = isLow() ? 45 : 110, curd = imesh(X, new T.IcosahedronGeometry(0.06, 0), X.mat("#fbfaf3", { r: 0.9 }), NP, bk.g);
  const cp = []; { const R = rng(97); for (let k = 0; k < NP; k++) { const a = R() * TAU, r = Math.sqrt(R()) * 0.68; cp.push([Math.cos(a) * r, 0.12 + R() * 0.62, Math.sin(a) * r, 0.7 + R() * 0.9, 0.06 + R() * 0.1]); } }
  const meter = X.device({ w: 1.8, h: 1.1, d: 1.3, color: "#eef2f7", screen: { w: 1.5, h: 0.52, y: 0.72 }, label: "T · pH", labelY: 0.22 }); X.add(meter.g, 5.6, 0, -0.9, -0.4);
  X.tag(meter.g, "Термометр ба pH-метр (аяганд)"); X.wire([DX + 0.4, 1.9, DZ], [5.3, 0.9, -0.4], "#1f2937", { sag: 0.6 });
  const prb = X.cyl(0.04, 0.04, 1.6, "#e2e8f0", { r: 0.3 }); prb.position.set(0.4, 0.3, 0); prb.rotation.z = -0.15; bk.g.add(prb);
  const acid = dropper(X, "#f8fafc"), AREST = [DX - 1.5, 0.05, DZ + 1.1]; X.add(acid.g, ...AREST); X.tag(acid.g, "Дусаагуур: 10 % цууны хүчил (pH бууруулах)");
  [["Биурет", "#1e40af"], ["BSA 10", "#7c3aed"], ["NaOH 0.1М", "#0e7490"], ["CH₃COOH", "#92400e"]].forEach(([n, c], j) => { const b = X.bottle({ h: 0.85, r: 0.27, color: c, label: n }); X.add(b, -5.2 + j * 0.85, 0,
      -2.1); X.tag(b, n === "Биурет" ? "Биуретийн урвалж (CuSO₄, KNaC₄H₄O₆, NaOH)" : n === "BSA 10" ? "Үхрийн ийлдсийн альбумин 10 мг/мл (стандарт)" : n === "NaOH 0.1М" ? "0.1 М NaOH — хандлах уусгагч" :
      "10 % цууны хүчил"); });
  const jar = X.add(X.cyl(0.42, 0.42, 0.7, own(X, S[0].c, { r: 0.6 })), -1.4, 0, -2.2); X.tag(jar, "Сонгосон хүнсний дээж");
  const bal = X.device({ w: 1.8, h: 0.45, d: 1.6, color: "#eef2f7", screen: { w: 1.1, h: 0.26, y: 0.3 } }); X.add(bal.g, 0.4, 0, -2.0); X.tag(bal.g, "Аналитик жин (0.1 мг)");
  // чанарын сорилын жижиг тавиур (4 хуруу шил — сонгосон дээжийн сүүлийн хариу)
  const QX = 1.4, QZ = 2.45, qr = X.rack(4, { gap: 0.46 }); X.add(qr.g, QX, 0, QZ); X.tag(qr.g, "Чанарын сорил: ксантопротейн, Хопкинс–Коул, хар тугалганы ацетат, нингидрин");
  const qT = QT.map((q, j) => { const v = X.vessel("tube", { r: 0.14, h: 1.1, color: "#f1f5f9", op: 0.35, level: 0.75 }); X.add(v.g, QX + qr.slots[j][0], qr.slots[j][1], QZ);
    X.tag(v.g, `${q[1]} — дарж сонгох`, () => { X.setParam("qt", q[0]); I.onParam("qt"); }); X.add(X.text(q[2], { w: 0.34, size: 48, color: "#1e293b" }), QX + qr.slots[j][0], 0.32, QZ + 0.37); return v; });
  X.label("Стандарт · дээж", [RX, 2.4, RZ]); X.label("Денатурац", [DX, 2.8, DZ]);
  const lbA = X.label("", [PX, 2.25, PZ], { cls: "big" });

  /* ---- дүрслэл ---- */
  let curF = 0, curT = 0, settle = 1, liqHex = S[0].c, liqOp = 0.92, dirty = true;
  const g8 = gate(8);
  function denState() { const i = si(), d = lastD(i); return d ? { T: d[1], pH: d[2], sol: d[3] } : { T: 20, pH: 6.6, sol: 1 }; }
  function screens() {
    const i = si(), r = lastM(i), e = r ? evalM(r) : null, d = denState();
    ph.scr.set(e ? [`A = ${nf(e.A, 3)}`, Number.isFinite(e.C) ? `C = ${nf(e.C, 2)} мг/мл` : "калибровк хий"] : ["A = —", "540 нм"]);
    meter.scr.set([`${nf(+P.T, 0)} °C`, `pH ${nf(+P.pH, 1)}`]); bal.scr.set(`${nf(+P.m, 4)} г`);
    lbA.set(e ? `${S[i].s}: ${Number.isFinite(e.pct) ? nf(e.pct, 1) + " г/100 г" : "A = " + nf(e.A, 3)}` : `${S[i].s}: хэмжээгүй`);
    paint(X, jar.material, S[i].c);
    const sol = d.sol; curF = 1 - sol; dirty = true;
    const s = S[i], ins = 1 - sol, isEgg = s.k === "egg" || s.k === "unk";
    liqHex = isEgg ? mix(s.c, "#ffffff", ins) : mix(s.c, s.k === "beef" ? "#d9c7b8" : "#e4e9c2", ins * 0.9); liqOp = isEgg ? lerp(0.6, 0.97, ins) : lerp(0.92, 0.55, ins);
  }
  function tubes() {
    STD.forEach((C, i) => { const on = !!cal; stdT[i].setColor(on ? biu(C) : "#e5eef9", on ? 0.75 : 0.35); });
    const r = lastM(si()); smpT.setColor(r ? biu(cuvC(r[0], r[1], r[2] ? "n" : "w", r[3])) : "#e5eef9", r ? 0.8 : 0.35);
    paint(X, cuvM, r ? biu(cuvC(r[0], r[1], r[2] ? "n" : "w", r[3])) : "#e5eef9");
    QT.forEach((q, j) => { const e = [...quals].reverse().find((z) => z[0] === si() && z[1] === j); qT[j].setColor(e ? q[6][e[2]] : "#f1f5f9", e ? 0.85 : 0.35); });
  }
  function render(dt) {
    const k = 1 - Math.exp(-dt * 3); curT = lerp(curT, curF, k); settle = Math.min(1, settle + dt * 0.8);
    bk.setColor(liqHex, liqOp); hp.set(clamp((+P.T - 20) / 80, 0, 1));
    if (dirty || settle < 1) { const n = Math.round(curT * NP); for (let q = 0; q < NP; q++) { const c = cp[q];
      if (q < n) { const y = lerp(c[1], c[4], ease(settle)); put(curd, q, c[0], y, c[2], c[3]); } else hide(curd, q); } U(curd); dirty = false; }
  }
  function chart() {
    const cv = P.cv; X.bars(null);
    if (cv === "cal") { X.chartCfg({ x: "BSA, мг/мл (кювет)", y: "A₅₄₀", type: "scatter", fit: true, series: [{ n: "Стандарт", c: "#7c3aed" }, { n: "Дээж", c: "#dc2626" }], xr: [0, 12], yr: [0, 0.6], lines: [] });
      X.plotSet(0, cal || []); X.plotSet(1, meas.map(evalM).filter((e) => Number.isFinite(e.C)).map((e) => [+e.C.toFixed(3), e.A])); return; }
    const byPh = cv === "ph";
    X.chartCfg({ x: byPh ? "pH" : "Температур, °C", y: "Ууссан уураг, %", type: "both", fit: false, series: S.map((s, i) => ({ n: s.s, c: ["#2563eb", "#f59e0b", "#dc2626", "#16a34a", "#7c3aed"][i] })),
      xr: byPh ? [2, 9] : [20, 100], yr: [0, 105], lines: byPh ? [{ x: 4.6, n: "pI казеин 4.6", c: "#64748b" }] : [{ x: 70, n: "70 °C", c: "#64748b" }] });
    S.forEach((_, i) => X.plotSet(i, den.filter((d) => d[0] === i).map((d) => [byPh ? d[2] : d[1], +(d[3] * 100).toFixed(1)]).sort((a, b) => a[0] - b[0])));
  }

  /* ---- үйлдэл ---- */
  function doCal() {
    cal = STD.map((C, q) => [C, +Math.max(0, Atrue(C) + 0.003 * noise(1000 + q + nM * 7)).toFixed(4)]); nM++;
    const f = fit(); K.hop(cuv, [PX + 0.7, 1.9, PZ - 0.3], 2.2, 0.3); K.hop(cuv, [PX + 0.7, 1.24, PZ - 0.3], 2.2, 0.3);
    X.setParam("cv", "cal"); chart(); X.step(0); tubes();
    X.note(`Стандарт муруй: A = ${nf(f.a, 4)}·C + ${nf(f.b, 3)}, R² = ${nf(f.r2, 4)}`);
  }
  function doMeas() {
    const r = measure(), e = evalM(r), i = r[0], s = S[i];
    K.hop(cuv, [PX + 0.7, 1.9, PZ - 0.3], 2.2, 0.3); K.hop(cuv, [PX + 0.7, 1.24, PZ - 0.3], 2.2, 0.3);
    const bad = !cal ? "калибровкгүй" : e.C > 10.5 ? "мужаас дээш — шингэрүүл" : e.C < 0.8 ? "хэт бага — массыг нэм" : (s.k === "beef" || s.k === "soy") && !r[2] ? "усаар дутуу хандалсан" : "";
    X.row([s.s, `${r[2] ? "0.1 М NaOH" : "ус"}${r[4] ? ", центрифуг" : ""}`, `${nf(r[1], 1)} · ${r[3]}`, nf(e.A, 3), Number.isFinite(e.C) ? nf(e.C, 2) : "—", Number.isFinite(e.pct) ? nf(e.pct, 1) : "—",
      s.k === "unk" ? "?" : nf(s.P, 1), bad || (s.k === "unk" ? "" : `${e.err >= 0 ? "+" : "−"}${nf(Math.abs(e.err), 1)} %`)]);
    X.step(cal ? 1 : 0); if (r[2]) X.step(2); X.setParam("cv", "cal"); chart(); tubes();
    X.note(cal ? `${s.s}: A₅₄₀ = ${nf(e.A, 3)} → ${nf(e.C, 2)} мг/мл → ${nf(e.pct, 1)} г/100 г${bad ? " (" + bad + ")" : ""}` : "Эхлээд стандарт муруй байгуулна уу — A-г концентрацид шилжүүлэх боломжгүй", !cal || !!bad);
  }
  function doDen() {
    const i = si(), s = S[i], T = +P.T, pH = +P.pH, sol = solFrac(s, T, pH);
    den.push([i, T, pH, +sol.toFixed(4)]); if (den.length > 60) den.shift();
    settle = 0; K.hop(acid.g, [DX, hp.topY + 1.9, DZ], 3.2, 0.35, () => X.drop([DX, hp.topY + 1.8, DZ], hp.topY + 0.8, "#f8fafc")); K.hop(acid.g, AREST, 3.2, 0.35);
    const ins = 1 - sol, obs = ins < 0.08 ? "тунгалаг хэвээр — тунадасгүй" : s.k === "milk" && pH < 5.4 ? "бүлэгнэл (казеин) + шаргал ногоовтор шар сүү" : s.k === "egg" || s.k === "unk" ?
        "цагаан тунгалаг биш гель / бөөгнөрөл" : "бөөгнөрөл, тунадас";
    X.row([s.s, `Денатурац: ${nf(T, 0)} °C, pH ${nf(pH, 1)}, 10 мин`, "—", "—", "—", `ууссан ${nf(sol * 100, 0)} %`, "—", obs]);
    X.step(T >= 60 ? 3 : 4); if (pH < 5.5) X.step(4); X.setParam("cv", T > 25 ? "t" : "ph"); chart();
    X.note(`${s.s}: ${obs} — тунгалаг шингэнд ${nf(sol * 100, 0)} % уураг үлдлээ`);
  }
  function doQual() {
    const i = si(), q = Math.max(0, QK.indexOf(P.qt)), r = qual(i, q);
    quals.push([i, q, r.lvl]); if (quals.length > 40) quals.shift();
    X.row([S[i].s, `Чанарын: ${QT[q][1]}`, `${nf(+P.m, 1)} · 1`, "—", "—", "—", "—", r.txt]); X.step(1); tubes();
    X.note(`${S[i].s} · ${QT[q][2]}: ${r.txt}`);
  }
  function doSrc() {
    if (si() !== 4) { X.note("Уургийн эх үүсвэрийг үл мэдэгдэх ундаа (X)-д тодорхойлно", true); return; }
    const n = new Set(quals.filter((z) => z[0] === 4).map((z) => z[1])).size;
    if (n < 2) { X.note("X-д дор хаяж 2 төрлийн чанарын сорил хийсний дараа бүртгэнэ", true); return; }
    srcG = Math.max(0, UPT.findIndex((u) => u[0] === P.src));
    X.row([S[4].s, "Уургийн эх үүсвэр (таамаг)", "—", "—", "—", "—", "—", `${UPT[srcG][1]} — ${srcG === uSrc ? "зөв" : "буруу"}`]);
    X.note(srcG === uSrc ? "Зөв — Trp, S, нингидрины хариу эх үүсвэрийг илтгэв" : "Буруу — Trp (Хопкинс–Коул) ба цистеины (S) хариуг дахин харьцуул", srcG !== uSrc);
  }
  function summary() {
    const f = fit(), ev = meas.map((r) => ({ r, e: evalM(r) })).filter((o) => o.r[0] < 4 && o.e.inR);
    const best = new Map(); ev.forEach((o) => { const b = best.get(o.r[0]); if (!b || Math.abs(o.e.err) < Math.abs(b.e.err)) best.set(o.r[0], o); });
    const good = [...best.values()].filter((o) => Math.abs(o.e.err) <= 10).length, ms = new Set(meas.map((r) => r[0])).size;
    const naoh = [2, 3].every((i) => meas.some((r) => r[0] === i && r[2] === 1));
    const milkAcid = den.some((d) => d[0] === 0 && d[2] >= 4.2 && d[2] <= 5.0 && d[3] < 0.35), eggHeat = den.some((d) => d[0] === 1 && d[1] >= 70 && d[3] < 0.6);
    const u = meas.filter((r) => r[0] === 4).map(evalM).filter((e) => e.inR).pop(), qn = new Set(quals.map((z) => z[1])).size, qf = new Set(quals.map((z) => z[0])).size;
    const G = grade("Биуретийн аргаар хүнсний уураг, денатурац", [
      [!!f && f.r2 >= 0.995, 10, `Стандарт муруй (BSA 0–10 мг/мл)${f ? `: A = ${nf(f.a, 4)}·C + ${nf(f.b, 3)}, R² = ${nf(f.r2, 4)}` : " байгуулаагүй"}`],
      [Math.min(1, ms / 4), 10, `Хүнсний ${ms}/4+ дээж хэмжсэн`],
      [good / 4, 20, `Лавлах утгаас ±10 % дотор, A муж дотор: ${good}/4 (${[...best.values()].map((o) => `${esc(S[o.r[0]].s)} ${nf(o.e.pct, 1)} ↔ ${nf(S[o.r[0]].P, 1)}`).join("; ") || "—"})`],
      [naoh, 10, "Мах, буурцгийн уургийг 0.1 М NaOH-оор хандалсан (усанд зөвхөн альбумин уусна)"],
      [milkAcid, 10, "Сүүг pH ≈ 4.6 хүртэл хүчиллэгжүүлж казеиныг бүлэгнүүлсэн"],
      [eggHeat, 10, "Өндөгний цагааныг ≥ 70 °C-т халааж коагуляцыг ажигласан"],
      [Math.min(1, den.length / 6), 5, `Денатурацын ${den.length}/6+ нөхцөл (T ба pH-ийн цуваа)`],
      [Math.min(1, qn / 4) * Math.min(1, qf / 3), 10, `Чанарын сорил: ${qn}/4 төрөл, ${qf}/3+ дээжинд (амин хүчлийн найрлагын ялгаа)`],
      [u ? Math.abs(u.pct - S[4].P) / S[4].P <= 0.1 : false, 5, `Үл мэдэгдэх ундаа: ${u ? nf(u.pct, 1) : "—"} г/100 мл (жинхэнэ ${nf(S[4].P, 1)})`],
      [srcG === uSrc ? 1 : 0, 10, `X-ийн уургийн эх үүсвэр: ${srcG >= 0 ? esc(UPT[srcG][1]) : "бүртгээгүй"}${srcG >= 0 ? ` (жинхэнэ: ${esc(UPT[uSrc][1])})` : ""}`],
    ]);
    X.result(G.html); X.step(5);
  }

  const I = {
    title: "Биуретийн урвалаар хүнсний уураг ба денатурац",
    goal: "Биуретийн урвалын 540 нм-ийн шингээлтээр <b>BSA стандарт муруй</b> байгуулж сүү, өндөгний цагаан, мах, шар буурцагны <b>уургийн агууламжийг</b> тодорхойлох; хандлах уусгагч (ус ↔ 0.1 М NaOH), масс, " +
        "шингэрүүлэлт, булингарын нөлөөг үнэлэх; <b>халаалт ба хүчлээр денатурацлах</b> (казеин pI 4.6-д сүү бүлэгнэх, өндөгний цагаан коагуляцлах) үед тунгалаг шингэнд үлдэх уургийг хэмжих.",
    kit: ["Биуретийн урвалж (CuSO₄·5H₂O, Na-K тартрат, NaOH)", "Конц. HNO₃ ба NH₃, глиоксилын хүчил + конц. H₂SO₄, Pb(CH₃COO)₂, нингидрин 0.2 %", "BSA стандарт 10 мг/мл → 0, 2, 4, 6, 8, 10 мг/мл",
        "Фотоколориметр 540 нм, 1 см кювет", "0.1 М NaOH, нэрмэл ус, 50 мл хэмжээст колба",
      "Аналитик жин 0.1 мг, гомогенжүүлэгч, центрифуг", "Халаагуур, термометр, pH-метр, 10 % цууны хүчил", "Хүнсний дээж: сүү, өндөгний цагаан, үхрийн мах, шар буурцгийн гурил, үл мэдэгдэх ундаа"],
    theory: "<p><b>Биуретийн урвал:</b> шүлтлэг орчинд Cu²⁺ нь уургийн <b>пептидийн холбооны</b> азоттой (≥ 2 пептид холбоо) хавтгай дөрвөлжин комплекс үүсгэж <b>нил ягаан</b> өнгө өгнө (λ<sub>max</sub> ≈ 540 нм). " +
        "Өнгө пептидийн холбооны тоонд пропорционал тул амин хүчлийн найрлагаас бараг хамаарахгүй, гэхдээ мэдрэмж бага (1–10 мг/мл). Ламберт–Бэр: A = k·C; стандарт муруйгаар C = (A − b)/a; уураг (г/100 г) = " +
        "C·D·V/m, V = 50 мл.</p>" +
      "<p><b>Хандлалт:</b> усанд альбумин (сүүний ийлдэс, өндөгний цагаан, саркоплазмын уураг) уусна; булчингийн миофибрилл (миозин, актин), буурцгийн глобулин бүрэн уусахын тулд шүлт (0.1 М NaOH) эсвэл давс " +
          "хэрэгтэй. Сүүний өөхний бөмбөлөг гэрэл сарниулж A-г өсгөнө — центрифугдэж эсвэл дээжийн бланкаар засна. A нь стандарт мужаас гарвал шингэрүүлнэ.</p>" +
      "<p><b>Денатурац:</b> халаалт, pH-ийн өөрчлөлт уургийн 2–4-р бүтцийг (устөрөгчийн холбоо, ионы гүүр, гидрофоб харилцан үйлчлэл) задлаж уусах чанарыг бууруулна. <b>Казеин</b> (сүүний уургийн ~80 %) халаалтад " +
          "тэсвэртэй боловч изоэлектр цэгтээ <b>pH 4.6</b>-д бүлэгнэнэ (тараг, ааруул, бяслаг); ийлдсийн уураг (β-лактоглобулин) pH 4.6-д уусдаг ч &gt; 70 °C-т денатурацлагдвал бүлэгнэлд нэгдэнэ. Өндөгний цагааны " +
          "овотрансферрин ~62 °C, овальбумин ~80 °C-т коагуляцлана, овомукоид халаалтад тэсвэртэй. Денатурацын температур, хандлах бүрэн байдал — сургалтын утга.</p>" +
      "<p><b>Чанарын сорил:</b> биурет бүх уурагт эерэг; <b>ксантопротейн</b> — HNO₃ Tyr, Trp-ийн ароматик цагирагийг нитрожуулж шар, NH₃-д улбар шар; <b>Хопкинс–Коул</b> — " +
      "глиоксилын хүчил ба H₂SO₄ Trp-ийн индолтой нил ягаан цагираг; <b>Pb(CH₃COO)₂ + NaOH</b> — цистеины SH-аас хар PbS (метионин урвалд ордоггүй); <b>нингидрин</b> — чөлөөт α-NH₂ " +
      "(гидролизат, пептидэд хүчтэй, бүтэн уурагт сул). Коллаген (желатин) Trp-гүй, Cys бага тул Хопкинс–Коул ба S сорил сөрөг.</p>",
    safety: "Биуретийн урвалж ба 0.1 М NaOH идэмхий — <b>хамгаалах шил, бээлий</b>; арьсанд хүрвэл их усаар угаана. Халаагуур ба халуун аягыг <b>хавчаар</b>-аар барина; сүү буцлахдаа хөөсөрч халидаг тул ажиглалтгүй " +
        "орхихгүй. Цууны хүчлийг дусаагуураар бага багаар нэмнэ. Конц. HNO₃, H₂SO₄-ийг татах шүүгээнд; хар тугалганы ацетат хортой — хаягдлыг тусад нь цуглуулна. Түүхий мах, өндгөнд бичил биетэн байж болзошгүй — " +
        "ажлын тавцанг ариутгаж, гараа угаана.",
    steps: ["BSA стандартаар (0–10 мг/мл) 540 нм-ийн стандарт муруй байгуулна", "Сүү, өндөгний цагааныг усаар хандлаж A-г хэмжиж, чанарын 4 сорилоор амин хүчлийн ялгааг харна",
      "Мах, шар буурцгийг 0.1 М NaOH-оор хандалж ус ба шүлтийн үр дүнг харьцуулна", "Өндөгний цагаан ба сүүг 40–100 °C-т халааж тунгалаг шингэний уургийг хэмжинэ",
      "Сүүг цууны хүчлээр pH 6.6 → 4.6 болгож казеины бүлэгнэлийг ажиглана", "Дүгнэлт: агууламж, хандлалт, денатурацын хамаарал"],
    params: [
      { k: "smp", n: "Дээж", opts: S.map((s) => [s.k, s.n]), v: "milk" },
      { k: "m", n: "Дээжийн масс (50 мл ханд)", u: "г", min: 0.5, max: 10, step: 0.1, v: 2 },
      { k: "solv", n: "Хандлах уусгагч", opts: [["w", "Нэрмэл ус"], ["n", "0.1 М NaOH"]], v: "w" },
      { k: "dil", n: "Шингэрүүлэлт D", opts: [["1", "1 (шингэрүүлэхгүй)"], ["2", "1:2"], ["5", "1:5"], ["10", "1:10"]], v: "1" },
      { k: "clar", n: "Центрифугдэж тунгалагжуулсан (булингаргүй)", bool: true, v: false },
      { k: "T", n: "Денатурацын температур (10 мин)", u: "°C", min: 20, max: 100, step: 1, v: 20 },
      { k: "pH", n: "Аяганы pH (цууны хүчлээр)", u: "", min: 2, max: 9, step: 0.1, v: 6.6 },
      { k: "cv", n: "График", opts: [["cal", "Стандарт муруй"], ["ph", "Ууссан уураг ↔ pH"], ["t", "Ууссан уураг ↔ T"]], v: "cal" },
      { k: "qt", n: "Чанарын сорил", opts: QT.map((q) => [q[0], q[1]]), v: "xan" },
      { k: "src", n: "X-ийн уургийн эх үүсвэр (таамаг)", opts: UPT.map((u) => [u[0], u[1]]), v: "whey" },
    ],
    actions: [{ k: "cal", n: "Стандарт муруй", icon: "zap" }, { k: "meas", n: "Дээж хэмжих (A₅₄₀)", icon: "eye", pri: true }, { k: "den", n: "Денатурацлах", icon: "fire" },
      { k: "qual", n: "Чанарын сорил", icon: "drop" }, { k: "src", n: "X-ийн эх үүсвэр бүртгэх", icon: "tag" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "BSA, мг/мл (кювет)", y: "A₅₄₀", type: "scatter", fit: true, series: [{ n: "Стандарт", c: "#7c3aed" }, { n: "Дээж", c: "#dc2626" }] },
    cols: ["Дээж", "Арга / нөхцөл", "m, г · D", "A₅₄₀", "C, мг/мл", "Уураг, г/100 г", "Лавлах", "Тайлбар"],
    view: { pos: [0, 10.4, 13.6], target: [0, 1.0, -0.6] },
    reset() { K.flush(); reseed(newSeed()); cal = null; meas = []; den = []; nM = 0; quals = []; srcG = -1; settle = 1; cuv.position.set(PX + 0.7, 1.24, PZ - 0.3); acid.g.position.set(...AREST);
      X.clearRows(); X.result(null); chart(); tubes(); screens(); },
    onParam(k) { if (k === "cv") chart(); if (k === "smp") { tubes(); settle = 1; } screens(); },
    onAction(k, down) { if (down === false) return; if (k === "cal") doCal(); else if (k === "meas") doMeas(); else if (k === "den") doDen(); else if (k === "qual") doQual(); else if (k === "src") doSrc();
      else if (k === "chk") summary(); screens(); },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); K.run(dt); render(dt); if (g8(dt)) screens(); },
    read() {
      const i = si(), r = lastM(i), e = r ? evalM(r) : null, f = fit(), d = lastD(i);
      return [["Дээж", S[i].s], ["A₅₄₀", e ? nf(e.A, 3) : "—"], ["C (кювет)", e && Number.isFinite(e.C) ? nf(e.C, 2) : "—", "мг/мл"], ["Уураг", e && Number.isFinite(e.pct) ? nf(e.pct, 1) : "—", "г/100 г"],
        ["Лавлах", i === 4 ? "?" : nf(S[i].P, 1), "г/100 г"], ["Стандарт R²", f ? nf(f.r2, 4) : "—"], ["Денатурац", d ? `${nf(d[1], 0)} °C · pH ${nf(d[2], 1)}` : "—"], ["Ууссан уураг", d ? nf(d[3] * 100, 0) : "—", "%"]];
    },
    busy: () => K.busy(),
    snap: () => ({ seed, nM, cal, meas: meas.map((r) => r.slice()), den: den.map((d) => d.slice()), quals: quals.map((z) => z.slice()), srcG }),
    load(s) {
      if (!s || typeof s !== "object") return; K.flush(); reseed(num(s.seed, 1, 4294967295, seed)); nM = num(s.nM, 0, 1e6, 0) | 0;
      cal = Array.isArray(s.cal) ? s.cal.slice(0, 6).map((p) => [num(p?.[0], 0, 20, 0), num(p?.[1], 0, 3, 0)]) : null; if (cal && cal.length < 3) cal = null;
      meas = (Array.isArray(s.meas) ? s.meas.slice(-40) : []).filter(Array.isArray).map((r) => [num(r[0], 0, 4, 0) | 0, num(r[1], 0.5, 10, 2), r[2] ? 1 : 0, oneOf(num(r[3], 1, 10, 1), [1, 2, 5, 10], 1), r[4] ? 1 : 0,
          num(r[5], 0, 3, 0)]);
      den = (Array.isArray(s.den) ? s.den.slice(-60) : []).filter(Array.isArray).map((d) => [num(d[0], 0, 4, 0) | 0, num(d[1], 20, 100, 20), num(d[2], 2, 9, 6.6), num(d[3], 0, 1, 1)]);
      quals = (Array.isArray(s.quals) ? s.quals.slice(-40) : []).filter(Array.isArray).map((z) => [num(z[0], 0, 4, 0) | 0, num(z[1], 0, 3, 0) | 0, num(z[2], 0, 3, 0) | 0]);
      srcG = num(s.srcG, -1, UPT.length - 1, -1) | 0;
      settle = 1; cuv.position.set(PX + 0.7, 1.24, PZ - 0.3); acid.g.position.set(...AREST); chart(); tubes(); screens();
    },
    dispose() {},
  };
  return I;
};

/* ======================= fat — өөх тосны сорил ба тоонууд (омгижилтын, иодын, хүчлийн) ======================= */
M.fat = (X) => {
  const P = X.p, K = anim();
  // SV (мг KOH/г), IV (г I₂/100 г), mp (°C), av — шинэ үеийн хүчлийн тоо: стандарт хүснэгтийн мужийн дунд утга (сургалтын)
  const S = [
    { k: "sun", n: "Наранцэцгийн тос", s: "Наранцэцэг", SV: 190, IV: 130, mp: -17, av: 0.15, c: "#f2cf55" },
    { k: "olive", n: "Чидуны тос", s: "Чидун", SV: 190, IV: 84, mp: -6, av: 0.4, c: "#c8c046" },
    { k: "lin", n: "Маалингын үрийн тос", s: "Маалинга", SV: 192, IV: 180, mp: -24, av: 0.5, c: "#e0b443" },
    { k: "butter", n: "Цөцгийн тос", s: "Цөцгийн тос", SV: 225, IV: 32, mp: 34, av: 0.5, c: "#f4dc84" },
    { k: "beef", n: "Үхрийн өөх", s: "Үхрийн өөх", SV: 196, IV: 42, mp: 45, av: 0.5, c: "#f2ead0" },
    { k: "mutton", n: "Хонины өөх", s: "Хонины өөх", SV: 195, IV: 40, mp: 47, av: 0.5, c: "#f6f0e0" },
    { k: "coco", n: "Наргилын тос", s: "Наргил", SV: 255, IV: 9, mp: 24, av: 0.2, c: "#f7f4ea" },
    { k: "unk", n: "Үл мэдэгдэх тос X", s: "Тос X", SV: 190, IV: 130, mp: -17, av: 0.15, c: "#efe2a8" },
    { k: "water", n: "Нэрмэл ус (хяналт)", s: "Ус", c: "#dbeafe" },
    { k: "blank", n: "Бланк (дээжгүй)", s: "Бланк", c: "#f8fafc" },
  ];
  const AG = [["fresh", "Шинэ", 0, 1], ["dark", "6 сар битүү, харанхуйд", 0.3, 0.995], ["light", "6 сар задгай, гэрэлд", 1.6, 0.97], ["fry", "8 ц шарсан (180 °C)", 3.2, 0.9]];
  const ME = [["spot", "Цаасны толбо"], ["sudan", "Судан III"], ["sv", "Омгижилтын тоо (KOH, буцаан титрлэх)"], ["iv", "Иодын тоо (Вийс)"], ["av", "Хүчлийн тоо (KOH)"]];
  const SK = S.map((s) => s.k), MK = ME.map((m) => m[0]), AK = AG.map((a) => a[0]), FAT = 8;
  const si = () => Math.max(0, SK.indexOf(P.smp)), mi = () => Math.max(0, MK.indexOf(P.meth)), ai = () => Math.max(0, AK.indexOf(P.age));
  const isFat = (i) => i < FAT, liquid = (i, T) => i >= FAT || T >= S[i].mp + 2;

  /* ---- загвар ---- */
  let seed = 1, cK = 0.5, cH = 0.5, cT = 0.1, cKa = 0.1, wW = 1, uBase = 0, uAge = 0;
  let fl = null, V = 0, hold = false, recs = [], spot = [], sud = [], starch = false;
  function reseed(s) {
    seed = (s >>> 0) || 1; const R = rng(seed);
    cK = R.u(0.485, 0.505); cH = 0.5 * R.u(0.996, 1.004); cT = 0.1 * R.u(0.994, 1.006); cKa = 0.1 * R.u(0.995, 1.005); wW = R.u(0.97, 1.0);
    uBase = R.i(7); uAge = R.i(4); const b = S[uBase]; Object.assign(S[7], { SV: b.SV, IV: b.IV, mp: b.mp, av: b.av });
  }
  reseed(1);
  const props = (i, a) => { const s = S[i], ag = i === 7 ? AG[uAge] : AG[a], hk = s.k === "butter" || (i === 7 && S[uBase].k === "butter") ? 1.8 : 1;
    return { SV: s.SV, IV: s.IV * ag[3], AV: s.av + ag[2] * hk }; };
  const VbSV = () => 25 * cK / cH, VbIV = () => 20 * 0.2 * wW / cT;
  // төгсгөлийн цэгийн эзлэхүүн (мл)
  function vEnd(m, i, meth, a, tr) {
    if (meth === 2) { const Vb = VbSV(); if (i === 9) return Vb; const need = props(i, a).SV * e1(tr, 5.5) * m / (56.1 * cH); return Math.max(0.15, Vb - Math.min(need, Vb * 0.97)); }
    if (meth === 3) { const Vb = VbIV(); if (i === 9) return Vb; let ab = props(i, a).IV * e1(tr, S[i].IV > 150 ? 16 : 7) * m / (12.69 * cT); if (ab > 0.7 * Vb) ab = 0.7 * Vb + (ab - 0.7 * Vb) * 0.3;
        return Math.max(0.15, Vb - Math.min(ab, Vb * 0.97)); }
    return props(i, a).AV * m / (56.1 * cKa);
  }
  function value(r) { // r = [meth, i, m, a, V, B, tr] → {v, ref, ex}
    const [me, i, m, a, Vr, B] = r, p = isFat(i) ? props(i, a) : null;
    if (me === 2) return { v: B > 0 ? (B - Vr) * cH * 56.1 / m : NaN, ref: p ? p.SV : NaN, ex: B > 0 ? Vr / B : NaN };
    if (me === 3) return { v: B > 0 ? (B - Vr) * cT * 12.69 / m : NaN, ref: p ? p.IV : NaN, ex: B > 0 ? Vr / B : NaN };
    return { v: Vr * cKa * 56.1 / m, ref: p ? p.AV : NaN, ex: NaN };
  }
  const blankOf = (me) => { for (let k = recs.length - 1; k >= 0; k--) if (recs[k][0] === me && recs[k][1] === 9) return recs[k][4]; return 0; };
  function flaskCol() {
    if (!fl) return ["#f8fafc", 0.25, "хоосон"];
    const e = fl.ve;
    if (fl.me === 2) { const t = sig((e - V) / 0.04); return [mix("#f3ead2", "#e0218a", 0.8 * t), 0.5 + 0.3 * t, t > 0.5 ? "ягаан (илүүдэл KOH)" : "өнгөгүй (саван)"]; }
    if (fl.me === 3) { const r = V / Math.max(0.01, e); if (r < 0.88) return [mix("#6b2a08", "#e9cf6b", r / 0.88), 0.75, r < 0.6 ? "хүрэн (I₂)" : "цайвар шар"];
      const b = sig((e - V) / 0.05); return [mix("#f4f1e6", "#1f2a6b", b), 0.55 + 0.3 * b, b > 0.5 ? "хөх (цардуул–иод)" : "өнгөгүй"]; }
    const t = sig((V - e) / 0.02); return [mix("#f5ecc8", "#e0218a", 0.75 * t), 0.45 + 0.3 * t, t > 0.5 ? "ягаан (төгсгөл)" : "шаргал (өнгөгүй)"];
  }

  /* ---- 3D ---- */
  const JZ = -2.4, jx = (i) => -6.4 + i * 0.66;
  const jars = S.slice(0, FAT).map((s, i) => { const m = own(X, s.c, { op: 0.75, r: 0.3 }), g = new T.Group(); const gl = X.cyl(0.26, 0.26, 0.7, X.glass(), { seg: 20 }); gl.renderOrder = 2; g.add(gl);
    const f = X.cyl(0.23, 0.23, 0.5, m, { seg: 20 }); f.position.y = 0.03; g.add(f); const lid = X.cyl(0.28, 0.28, 0.1, "#334155"); lid.position.y = 0.7; g.add(lid);
    X.add(g, jx(i), 0, JZ); X.tag(g, `${s.n} — дарж сонгох`, () => { X.setParam("smp", s.k); I.onParam("smp"); });
    const t = X.text(i === 7 ? "X" : String(i + 1), { w: 0.2, size: 56, bg: "#fffbeb" }); X.add(t, jx(i), 0.35, JZ + 0.29); return { g, m }; });
  // цаасны толбо (шүүлтүүр цаас — канвас)
  const pcv = document.createElement("canvas"); pcv.width = pcv.height = 256; const pc = pcv.getContext("2d"), ptex = new T.CanvasTexture(pcv); ptex.encoding = T.sRGBEncoding;
  const paper = new T.Mesh(new T.CircleGeometry(0.85, 40), new T.MeshStandardMaterial({ map: ptex, roughness: 0.95 })); paper.rotation.x = -Math.PI / 2; X.add(paper, -6.6, 0.03, 1.5); X.tag(paper,
      "Шүүлтүүр цаас — толбоны сорил");
  const spotXY = (i) => { const a = i / 9 * TAU - Math.PI / 2; return [128 + Math.cos(a) * 78, 128 + Math.sin(a) * 78]; };
  function drawPaper() {
    pc.fillStyle = "#fbfaf4"; pc.fillRect(0, 0, 256, 256); pc.strokeStyle = "#e5e1d3"; pc.lineWidth = 1; for (let g = 16; g < 256; g += 24) { pc.beginPath(); pc.arc(128, 128, g, 0, TAU); pc.stroke(); }
    spot.forEach(([i, T]) => { const [x, y] = spotXY(i === 8 ? 8 : i); if (i === 8) { pc.strokeStyle = "#cbd5e1"; pc.setLineDash([3, 3]); pc.beginPath(); pc.arc(x, y, 15, 0, TAU); pc.stroke(); pc.setLineDash([]);
        txt(pc, "ус", x, y, { a: "center", f: F(13), c: "#94a3b8" }); return; }
      const liq = liquid(i, T); pc.fillStyle = liq ? "rgba(214,196,120,0.55)" : "rgba(214,196,120,0.25)"; pc.beginPath(); pc.arc(x, y, liq ? 19 : 12, 0, TAU); pc.fill();
      pc.strokeStyle = "rgba(150,120,40,0.6)"; pc.lineWidth = 1.5; pc.stroke(); txt(pc, String(i + 1), x, y, { a: "center", f: F(13, 800), c: "#713f12" }); });
    ptex.needsUpdate = true;
  }
  // Судан III: хуруу шил (ус + тос + будагч)
  const RX = -3.0, RZ = 1.3, rk = X.rack(8, { gap: 0.5 }); X.add(rk.g, RX, 0, RZ); X.tag(rk.g, "Судан III-ийн сорилын хуруу шил (ус + дээж + будагч)");
  const sudT = S.slice(0, FAT).map((s, i) => { const v = X.vessel("tube", { r: 0.16, h: 1.4, color: "#dbeafe", op: 0.25, level: 0.45 }); X.add(v.g, RX + rk.slots[i][0], rk.slots[0][1], RZ);
    const om = own(X, s.c, { op: 0.85, r: 0.3 }), oil = X.cyl(0.135, 0.135, 0.16, om, { seg: 14 }); oil.position.y = 0.7; oil.visible = false; v.g.add(oil);
    X.add(X.text(String(i + 1), { w: 0.18, size: 58, color: "#1e293b" }), RX + rk.slots[i][0], 0.42, RZ + 0.37); return { v, om, oil }; });
  // буцлуулах хөргөгчтэй колба (омгижуулалт)
  const FX = 1.0, FZ = 0.0, hp = X.hotplate({ color: "#f8fafc" }); X.add(hp.g, FX, 0, FZ); X.tag(hp.g, "Халаагуур — буцлуулах (омгижуулалт)");
  const rbf = X.vessel("rbf", { r: 0.55, color: "#f3ead2", op: 0.55, level: 0.45 }); X.add(rbf.g, FX, hp.topY, FZ); X.tag(rbf.g, "Дугуй ёроолт колба 250 мл (дээж + KOH-ийн спиртэн уусмал)");
  const cond = X.cyl(0.11, 0.11, 2.4, X.glass(), { seg: 16 }); cond.renderOrder = 2; X.add(cond, FX, hp.topY + 1.75, FZ); const jk = X.cyl(0.2, 0.2, 1.8, X.glass(), { seg: 16 }); jk.renderOrder = 2; X.add(jk, FX,
      hp.topY + 2.0, FZ);
  X.tag(jk, "Буцаах хөргөгч (Аллин)"); X.tube([[FX + 0.2, hp.topY + 2.2, FZ], [FX + 0.8, hp.topY + 2.0, FZ + 0.3], [FX + 1.3, 0.2, FZ + 0.5]], 0.04, "#1d4ed8");
  X.tube([[FX + 0.2, hp.topY + 3.6, FZ], [FX + 0.8, hp.topY + 3.7, FZ + 0.2], [FX + 1.6, 0.2, FZ + 0.9]], 0.04, "#1d4ed8");
  const rb = X.bubbles({ parent: rbf.g, r: 0.3, y0: 0.15, y1: () => rbf.y, size: 0.03, n: isLow() ? 12 : 28, speed: 1.2 });
  // усан халаагуур (хайлуулах) — сонгосон дээжийн хуруу шилтэй
  const BX = -6.3, BZ = -0.7, bh = X.hotplate({ color: "#f8fafc" }); bh.g.scale.setScalar(0.75); X.add(bh.g, BX, 0, BZ); X.tag(bh.g, "Усан халаагуур — хатуу өөхийг хайлуулах");
  const bath = X.vessel("beaker", { r: 0.62, h: 1.0, color: "#d6ebfb", op: 0.3, level: 0.6 }); X.add(bath.g, BX, bh.topY * 0.75, BZ);
  const btm = own(X, "#f4dc84", { op: 0.8, r: 0.4 }), btube = X.cyl(0.12, 0.12, 0.6, btm, { seg: 12 }); X.add(btube, BX, bh.topY * 0.75 + 0.15, BZ); X.tag(btube, "Сонгосон дээж (хайлсан эсэх)");
  // титрлэх байрлал
  const TT = titrator(X, { x: 4.0, z: 0.4, cap: 50, ti: "титрлэгч (аргаас хамаарна)", fc: "#f8fafc", bc: "#e8f4ff" });
  const bal = X.device({ w: 1.7, h: 0.42, d: 1.5, color: "#eef2f7", screen: { w: 1.1, h: 0.26, y: 0.3 } }); X.add(bal.g, 5.7, 0, 2.0); X.tag(bal.g, "Аналитик жин (0.1 мг)");
  [["KOH 0.5М", "#0e7490"], ["HCl 0.5М", "#be123c"], ["Вийс", "#7c2d12"], ["KI 10%", "#64748b"], ["Na₂S₂O₃", "#1d4ed8"], ["Ф.фт", "#9d174d"], ["Судан III", "#b91c1c"], ["Цардуул", "#a16207"]].forEach(([n, c], j) => {
    const b = X.bottle({ h: 0.75, r: 0.24, color: c, label: n }); X.add(b, 1.0 + j * 0.62, 0, -2.8); X.tag(b, n); });
  X.label("Тос, өөх", [-4.1, 1.35, JZ]); X.label("Омгижуулалт", [FX, 4.6, FZ]); X.label("Толбо", [-6.6, 0.8, 1.5]);
  const lbV = X.label("", [4.0, 2.6, 1.6], { cls: "big" });

  /* ---- дүрслэл ---- */
  const g8 = gate(8);
  function visuals() {
    const T = +P.bt, i = si();
    jars.forEach((j, q) => { const sol = !liquid(q, 20); paint(X, j.m, sol ? mix(S[q].c, "#ffffff", 0.35) : S[q].c, sol ? 1 : 0.7); });
    if (isFat(i)) { const l = liquid(i, T); paint(X, btm, l ? S[i].c : mix(S[i].c, "#ffffff", 0.4), l ? 0.65 : 1); btube.visible = true; } else btube.visible = false;
    sudT.forEach((t, q) => { const r = sud.find((d) => d[0] === q); t.oil.visible = !!r; if (r) { const l = liquid(q, r[1]); paint(X, t.om, l ? "#d2341f" : "#e8836f", l ? 0.9 : 1); t.oil.scale.y = l ? 1 : 0.6; }
      t.v.setColor(r ? "#fbe3dc" : "#dbeafe", 0.3); });
    bh.set(clamp((T - 20) / 60, 0, 1)); drawPaper();
  }
  function screens() {
    const [hex, op, nm] = flaskCol(); TT.color(hex, op, 1); TT.set(V); TT.fl.setLevel(fl ? 0.42 + Math.min(0.3, V / 120) : 0.1);
    bal.scr.set(`${nf(+P.m, 4)} г`);
    lbV.set(fl ? `${ME[fl.me][1].split(" (")[0]}: V = ${nf(V, 2)} мл · ${nm}` : `V = ${nf(V, 2)} мл`);
  }
  function chart() {
    const me = Math.max(2, mi()), key = ["", "", "SV", "IV", "AV"][me], unit = me === 2 ? "мг KOH/г" : me === 3 ? "г I₂/100 г" : "мг KOH/г";
    const lines = me === 3 ? [{ y: 100, n: "хагас хатдаг ≥ 100", c: "#f59e0b" }, { y: 130, n: "хатдаг ≥ 130", c: "#dc2626" }] : me === 4 ? [{ y: 0.6, n: "цэвэршүүлсэн ≤ 0.6", c: "#16a34a" }, { y: 4,
        n: "хүйтнээр шахсан ≤ 4", c: "#dc2626" }] : [];
    X.chartCfg({ x: "Дээж", y: `${key}, ${unit}`, lines, yr: null });
    const last = new Map(); recs.forEach((r) => { if (r[0] === me && isFat(r[1])) last.set(r[1], r); });
    X.bars([...last.values()].map((r) => { const v = value(r).v; return [S[r[1]].s, Number.isFinite(v) ? +v.toFixed(me === 4 ? 2 : 1) : 0, S[r[1]].c === "#f7f4ea" ? "#a8a29e" : mix(S[r[1]].c, "#7c2d12", 0.35)]; }));
  }

  /* ---- үйлдэл ---- */
  function prep() {
    const i = si(), me = mi(), T = +P.bt, a = ai(), m = +P.m, tr = +P.tr;
    if (me <= 1) {
      if (i === 9) return X.note("Бланк нь зөвхөн омгижилтын ба иодын тоонд — дээж сонгоно уу", true);
      if (me === 1 && i === 8) return X.note("Судан III-ийн сорилд тос/өөхний дээж сонгоно уу", true);
      const l = liquid(i, T); if (me === 0) { spot = spot.filter((d) => d[0] !== i); spot.push([i, T]); X.step(0); }
      else { sud = sud.filter((d) => d[0] !== i); sud.push([i, T]); X.step(1); }
      const obs = i === 8 ? "ус ууршиж толбо арилна (сөрөг)" : me === 0 ? (l ? "тунгалаг тосон толбо — гэрэл нэвтрүүлнэ, ууршихгүй (эерэг)" : "хатуу өөх — толбо жигд бус, эхлээд хайлуул") : (l ?
          "дээд тосон давхарга улаан өнгөтэй (эерэг)" : "хатуу өөхний хэсгүүд гадаргаараа ягаан — хайлуулбал тод");
      X.row([S[i].s, ME[me][1], "—", "—", "—", "—", obs, i === 8 ? "—" : `mp ${S[i].mp} °C`, `${nf(T, 0)} °C`]);
      if (isFat(i) && !l) X.note(`${S[i].s} ${nf(T, 0)} °C-т хатуу (хайлах цэг ≈ ${S[i].mp} °C) — усан халаагуурын температурыг нэм`, true); else X.note(`${S[i].s}: ${obs}`);
      visuals(); return;
    }
    if (i === 8) return X.note("Ус титрлэх дээж биш — тос/өөх эсвэл бланк сонгоно уу", true);
    if (me === 4 && i === 9) return X.note("Хүчлийн тоонд бланк шаардлагагүй (саармагжуулсан уусгагч)", true);
    if (isFat(i) && !liquid(i, Math.max(T, 20)) && me !== 2) X.note(`${S[i].s}-ийг хайлуулж жигнэнэ (уусгагчид бүрэн уусна)`);
    const ve = vEnd(i === 9 ? 0 : m, i, me, a, tr);
    fl = { me, i, m: i === 9 ? 0 : m, a, tr, ve }; V = 0; starch = false; hold = false; TT.flow(false);
    if (me === 2) { rb.set(1); K.wait(1.2, () => rb.set(0)); X.step(2); X.note(`${i === 9 ? "Бланк" : S[i].s}: 25.00 мл 0.5 М KOH, ${tr} мин буцлууллаа → 0.5 М HCl-ээр титрлэ (ф.фт, ягаан → өнгөгүй)`); }
    else if (me === 3) { X.step(3); X.note(`${i === 9 ? "Бланк" : S[i].s}: 20.00 мл Вийс, ${tr} мин харанхуйд → KI + ус → 0.1 М Na₂S₂O₃-аар титрлэ`); }
    else { X.step(4); X.note(`${S[i].s}: ${nf(m, 2)} г + 50 мл саармагжуулсан спирт-эфир → 0.1 М KOH-оор ягаан болтол титрлэ`); }
    screens(); chart();
  }
  function addV(dv) {
    if (!fl) { X.note("Эхлээд «Бэлтгэх» — дээжийг колбонд бэлтгэнэ", true); hold = false; TT.flow(false); return; }
    if (V >= 50) { hold = false; TT.flow(false); return X.note("Бюретка дууслаа — дахин бэлтгэнэ үү", true); }
    V = Math.min(50, V + dv);
    if (fl.me === 3 && !starch && V >= 0.85 * fl.ve) { starch = true; X.note("Цайвар шар болсон — 1 мл цардуулын индикатор нэмлээ (хөх болно)"); }
  }
  function record() {
    if (!fl) return X.note("Колба хоосон — эхлээд бэлтгэ", true);
    const B = fl.me === 4 ? 0 : fl.i === 9 ? 0 : blankOf(fl.me), r = [fl.me, fl.i, fl.m, fl.a, +V.toFixed(2), +B.toFixed(2), fl.tr];
    recs.push(r); if (recs.length > 40) recs.shift();
    const over = V - fl.ve, miss = fl.me === 4 ? V < fl.ve - 0.03 : V < fl.ve - 0.06, ovr = over > (fl.me === 4 ? 0.1 : 0.25);
    if (fl.i === 9) { X.row(["Бланк", ME[fl.me][1].split(" (")[0], "—", "—", nf(V, 2), "—", "—", "—", miss ? "төгсгөлд хүрээгүй" : ovr ? "хэтэрсэн" : "бланк"]); X.note(`Бланк B = ${nf(V, 2)} мл`); }
    else { const e = value(r), ex = fl.me === 3 && Number.isFinite(e.ex) ? ` · илүүдэл ${nf(e.ex * 100, 0)} %` : "";
      X.row([S[fl.i].s, ME[fl.me][1].split(" (")[0], nf(fl.m, 3), fl.i === 7 ? "?" : AG[fl.a][1], nf(V, 2), fl.me === 4 ? "—" : B > 0 ? nf(B, 2) : "алга", Number.isFinite(e.v) ? nf(e.v, fl.me === 4 ? 2 : 1) : "—",
        fl.i === 7 ? "?" : nf(e.ref, fl.me === 4 ? 2 : 0), (miss ? "төгсгөлд хүрээгүй" : ovr ? "хэтэрсэн" : !(B > 0) && fl.me !== 4 ? "бланк хэрэгтэй" : "") + ex]);
      X.note(Number.isFinite(e.v) ? `${S[fl.i].s}: ${["", "", "SV", "IV", "AV"][fl.me]} = ${nf(e.v, fl.me === 4 ? 2 : 1)}${ex}` : "Утга тооцохын тулд эхлээд бланк титрлэнэ үү", !Number.isFinite(e.v) || miss || ovr); }
    fl = null; hold = false; TT.flow(false); chart(); screens();
  }
  function summary() {
    const fs = (me) => recs.filter((r) => r[0] === me && isFat(r[1]) && r[1] !== 7).map((r) => ({ r, e: value(r) }));
    const good = (arr, tol) => new Set(arr.filter((o) => Number.isFinite(o.e.v) && Math.abs(o.e.v - o.e.ref) / o.e.ref <= tol).map((o) => o.r[1])).size;
    const spF = new Set(spot.filter((d) => isFat(d[0])).map((d) => d[0])).size, spW = spot.some((d) => d[0] === 8), sdF = new Set(sud.map((d) => d[0])).size;
    const melted = [...spot, ...sud].some((d) => S[d[0]].mp > 20 && liquid(d[0], d[1]));
    const sv = fs(2), iv = fs(3), av = recs.filter((r) => r[0] === 4 && isFat(r[1])), svG = good(sv, 0.05), ivG = good(iv, 0.07);
    const hiSV = sv.some((o) => ["butter", "coco"].includes(S[o.r[1]].k)) && sv.some((o) => ["sun", "olive", "lin"].includes(S[o.r[1]].k));
    const exOk = iv.length > 0 && iv.every((o) => o.e.ex >= 0.4 && o.e.ex <= 0.7), avAged = av.some((r) => r[3] >= 2 || r[1] === 7), avPrec = av.length >= 2 && av.every((r) => r[4] >= 0.5);
    const uAV = av.filter((r) => r[1] === 7).pop(), uOk = P.id === S[uBase].k;
    const uv = uAV ? value(uAV).v : NaN, verdict = !Number.isFinite(uv) ? "хэмжээгүй" : uv <= 0.6 ? "шинэ (≤ 0.6)" : uv <= 4 ? "хэрэглэж болох, хуучирч эхэлсэн (0.6–4)" : "хуучирсан (> 4)";
    const G = grade("Өөх тосны сорил, омгижилтын/иодын/хүчлийн тоо", [
      [spF >= 3 && spW, 10, `Цаасны толбо: ${spF} тос/өөх + усны хяналт ${spW ? "✓" : "алга"}`], [Math.min(1, sdF / 2), 5, `Судан III: ${sdF} дээж`],
      [melted, 5, "Хатуу өөхийг (цөцгийн тос, үхэр/хонины өөх, наргил) хайлуулж шалгасан"],
      [svG >= 2 && blankOf(2) > 0, 15, `Омгижилтын тоо бланктай, ±5 % дотор: ${svG}/2 тос`], [hiSV, 5, "Богино/дунд гинжит (цөцгийн тос, наргил) ба ургамлын тосны SV-г харьцуулсан"],
      [ivG / 3, 20, `Иодын тоо ±7 % дотор: ${ivG}/3 тос`], [exOk, 10, "Вийсийн илүүдэл 40–70 % (ISO 3961 — дээжийн масс зөв)"],
      [avAged && avPrec, 10, "Хүчлийн тоо: хадгалсан/шарсан дээж, V ≥ 0.5 мл (масс хангалттай)"], [!!uAV, 5, `Үл мэдэгдэх тосны AV: ${nf(uv, 2)} мг KOH/г — ${verdict}`],
      [uOk, 15, `Үл мэдэгдэх X = ${esc((S.find((s) => s.k === P.id) || { n: "—" }).n)} ${uOk ? "✓" : `✗ (жинхэнэ: ${esc(S[uBase].n)}, ${esc(AG[uAge][1])})`}`],
    ]);
    X.result(G.html); X.step(5);
  }

  const I = {
    title: "Өөх тосны чанар: толбо, Судан III, омгижилтын, иодын ба хүчлийн тоо",
    goal: "Ургамлын тос (наранцэцэг, чидун, маалинга), <b>цөцгийн тос</b>, <b>малын өөх</b> (үхэр, хонь), наргилын тосыг <b>цаасны толбо</b>, <b>Судан III</b>-ийн сорилоор илрүүлж, хайлах цэгийг харьцуулах; " +
        "<b>омгижилтын тоо</b> (гинжний дундаж урт), <b>иодын тоо</b> (ханаагүй чанар), <b>хүчлийн тоо</b> (хуучирсан эсэх)-г титрлэлтээр тодорхойлж үл мэдэгдэх тосыг таних.",
    kit: ["Шүүлтүүр цаас, хуруу шил, усан халаагуур 20–80 °C", "Судан III (спиртэн уусмал)", "0.5 М KOH-ийн спиртэн уусмал, 0.5 М HCl (f мэдэгдэх), фенолфталеин",
        "Вийсийн урвалж (ICl, цууны хүчил), 10 % KI, 0.1 М Na₂S₂O₃, цардуул 1 %",
      "0.1 М KOH, саармагжуулсан спирт–эфир (1:1)", "Дугуй ёроолт колба + буцаах хөргөгч, халаагуур", "Бюретка 50 мл, конус колба, соронзон хутгагч, аналитик жин 0.1 мг"],
    theory: "<p><b>Чанарын сорил:</b> өөх тос цаасны ширхгийн хоорондох агаарыг орлож гэрэл нэвтрүүлэх <b>тунгалаг толбо</b> үлдээнэ (ус ууршиж арилна). <b>Судан III</b> — липидэд уусдаг азо будагч: тосон давхарга " +
        "улаан болно. Ханасан тосны хүчил (пальмитин, стеарин) ихтэй малын өөх, наргилын тос тасалгааны температурт хатуу — хайлуулж шалгана.</p>" +
      "<p><b>Омгижилтын тоо</b> (SV, мг KOH/г): 1 г тосыг омгижуулахад (триглицерид + 3KOH → глицерин + 3 саван) зарцуулах KOH. Илүүдэл KOH-ийг HCl-ээр буцаан титрлэнэ: SV = (B − S)·c(HCl)·56.1/m. Гинж богино " +
          "(цөцгийн тос — бутирын хүчил, наргил — лаурины) бол молийн масс бага → SV их. <b>Иодын тоо</b> (IV, г I₂/100 г): давхар холбоонд ICl нэгдэнэ; илүүдлийг KI-тэй урвалд оруулж ялгарсан I₂-ийг тиосульфатаар " +
          "титрлэнэ: IV = (B − S)·c·12.69/m. Вийсийн илүүдэл 50–60 % байхаар массыг сонгоно (IV 100–150 → ≈ 0.13 г, 20–50 → 0.4 г, &lt; 20 → 1 г). IV &gt; 130 — хатдаг тос (маалинга), 100–130 — хагас хатдаг, &lt; " +
          "100 — хатдаггүй.</p>" +
      "<p><b>Хүчлийн тоо</b> (AV, мг KOH/г) = V·c·56.1/m — чөлөөт тосны хүчил (гидролиз, исэлдэлтээр нэмэгдэнэ); FFA (олейны хүчлээр) ≈ AV/1.99. Codex: цэвэршүүлсэн тос ≤ 0.6, хүйтнээр шахсан ≤ 4.0 мг KOH/г. " +
          "Тоонууд — стандарт мужийн дундаж, хадгалалтын нөлөө — сургалтын утга.</p>",
    safety: "Спиртэн KOH ба HCl идэмхий — <b>хамгаалах шил, бээлий</b>. Спирт, эфир, Вийсийн урвалж (цууны хүчил, ICl) — шатамхай, ууртай: <b>татах шүүгээнд</b>, ил галгүй, буцлуулахдаа хөргөгчийн усыг асаана. Иод, " +
        "Судан III толбо үлдээнэ. Халуун тосонд ус дусаахгүй (цацагдана). Хаягдал уусгагчийг тусгай саванд цуглуулна.",
    steps: ["Тос, өөх, усыг шүүлтүүр цаасан дээр дусааж толбыг харьцуулна (хатууг хайлуулна)", "Судан III-аар тосон давхаргыг будаж илрүүлнэ",
      "Бланк ба 2+ дээжийн омгижилтын тоог (KOH, 30 мин буцлуулах, HCl) тодорхойлно", "Иодын тоог Вийсийн аргаар, илүүдэл 50–60 % байхаар массыг сонгож тодорхойлно",
      "Шинэ ба хадгалсан/шарсан тосны хүчлийн тоог хэмжинэ", "Үл мэдэгдэх тосыг SV, IV, хайлах цэгээр таньж дүгнэнэ"],
    params: [
      { k: "smp", n: "Дээж", opts: S.map((s, i) => [s.k, i < FAT ? `${i + 1}. ${s.n}` : s.n]), v: "sun" },
      { k: "meth", n: "Сорил / арга", opts: ME, v: "spot" },
      { k: "m", n: "Дээжийн масс", u: "г", min: 0.05, max: 20, step: 0.01, v: 2 },
      { k: "age", n: "Хадгалалт", opts: AG.map((a) => [a[0], a[1]]), v: "fresh" },
      { k: "tr", n: "Урвалын хугацаа (буцлуулах / харанхуйд)", u: "мин", min: 5, max: 120, step: 5, v: 30 },
      { k: "bt", n: "Усан халаагуурын температур", u: "°C", min: 20, max: 80, step: 1, v: 20 },
      { k: "id", n: "Үл мэдэгдэх X нь (таамаг)", opts: S.slice(0, 7).map((s) => [s.k, s.n]), v: "sun" },
    ],
    actions: [{ k: "prep", n: "Бэлтгэх / сорил хийх", icon: "flask", pri: true }, { k: "tit", n: "Титрлэх (дарж байх)", icon: "drop", hold: true }, { k: "drop", n: "1 дусал (0.05 мл)", icon: "plus" },
      { k: "rec", n: "Төгсгөлийн цэг бүртгэх", icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Дээж", y: "IV, г I₂/100 г" },
    cols: ["Дээж", "Арга", "m, г", "Хадгалалт", "V, мл", "Бланк B, мл", "Утга", "Лавлах", "Тайлбар"],
    view: { pos: [-0.4, 12.2, 14.6], target: [-0.4, 1.6, -0.6] },
    reset() { K.flush(); reseed(newSeed()); fl = null; V = 0; hold = false; recs = []; spot = []; sud = []; starch = false; TT.flow(false); rb.set(0); X.clearRows(); X.result(null); visuals(); screens(); chart(); },
    onParam(k) { if (k === "bt" || k === "smp") visuals(); if (k === "meth") chart(); screens(); },
    onAction(k, down) {
      if (k === "tit") { hold = down !== false && !!fl; TT.flow(hold); if (down !== false && !fl) addV(0); return; }
      if (down === false) return;
      if (k === "prep") prep(); else if (k === "drop") { addV(0.05); if (fl) TT.drip(); } else if (k === "rec") record(); else if (k === "chk") summary();
      screens();
    },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); K.run(dt); TT.tick(dt); if (hold) addV(1.5 * dt); if (g8(dt) || hold) screens(); },
    read() {
      const i = si(), [, , nm] = flaskCol(), l = isFat(i) ? (liquid(i, +P.bt) ? "шингэн" : "хатуу") : "—", lr = recs[recs.length - 1], e = lr ? value(lr) : null;
      return [["Дээж", S[i].s], ["Арга", ME[mi()][1].split(" (")[0]], ["Колба", nm], ["Бюретка V", nf(V, 2), "мл"], ["Төлөв (усан халаагуурт)", l],
        ["Сүүлийн утга", e && Number.isFinite(e.v) ? `${["", "", "SV", "IV", "AV"][lr[0]]} ${nf(e.v, lr[0] === 4 ? 2 : 1)}` : "—"], ["Бланк SV / IV", `${nf(blankOf(2) || NaN, 2)} / ${nf(blankOf(3) || NaN, 2)}`, "мл"]];
    },
    busy: () => K.busy() || hold,
    snap: () => ({ seed, V: +V.toFixed(4), fl: fl ? [fl.me, fl.i, fl.m, fl.a, fl.tr, +fl.ve.toFixed(4)] : 0, st: starch ? 1 : 0, recs: recs.map((r) => r.slice()), spot: spot.map((d) => d.slice()),
        sud: sud.map((d) => d.slice()) }),
    load(s) {
      if (!s || typeof s !== "object") return; K.flush(); reseed(num(s.seed, 1, 4294967295, seed)); V = num(s.V, 0, 50, 0); hold = false; TT.flow(false); starch = !!s.st;
      const f = s.fl; fl = Array.isArray(f) ? { me: num(f[0], 2, 4, 2) | 0, i: num(f[1], 0, 9, 0) | 0, m: num(f[2], 0, 20, 2), a: num(f[3], 0, 3, 0) | 0, tr: num(f[4], 5, 120, 30), ve: num(f[5], 0, 60, 1) } : null;
      recs = (Array.isArray(s.recs) ? s.recs.slice(-40) : []).filter(Array.isArray).map((r) => [num(r[0], 2, 4, 2) | 0, num(r[1], 0, 9, 0) | 0, num(r[2], 0, 20, 1), num(r[3], 0, 3, 0) | 0, num(r[4], 0, 50, 0),
          num(r[5], 0, 50, 0), num(r[6], 5, 120, 30)]);
      const ql = (a) => (Array.isArray(a) ? a.slice(-10) : []).filter(Array.isArray).map((d) => [num(d[0], 0, 8, 0) | 0, num(d[1], 20, 80, 20)]);
      spot = ql(s.spot); sud = ql(s.sud).filter((d) => d[0] < FAT); visuals(); screens(); chart();
    },
    dispose() { ptex.dispose(); },
  };
  return I;
};

/* ======================= ph — хүнсний pH, 4.6-ийн хил, буферийн чадвар ======================= */
M.ph = (X) => {
  const P = X.p, K = anim();
  const PHO = [2.15, 7.2, 12.35], CIT = [3.13, 4.76, 6.40], LAC = [3.86], MAL = [3.40, 5.11], ACE = [4.76], CO2 = [6.35, 10.33];
  // sys — хүнсний хүчил-суурийн систем [C моль/л, pKa…] (сургалтын загвар; pH0 — лавлах хэмжээ), solid — 1:10 нухаш, ac — титрлэгдэх хүчиллэгийн хүчил [нэр, г/экв]
  const S = [
    { k: "apple", n: "Алимны шүүс", s: "Алимны шүүс", pH: 3.5, sys: [[0.037, MAL]], ac: ["алимны хүчил", 67.05], c: "#efd27e", op: 0.5 },
    { k: "lemon", n: "Нимбэгний шүүс", s: "Нимбэг", pH: 2.3, sys: [[0.28, CIT]], ac: ["нимбэгийн хүчил", 64.04], c: "#f4ec9c", op: 0.45 },
    { k: "milk", n: "Сүү", s: "Сүү", pH: 6.65, sys: [[0.017, PHO], [0.009, CIT], [0.008, [6.5]]], ac: ["сүүн хүчил", 90.08], c: "#f7f7ef", op: 0.95 },
    { k: "yog", n: "Тараг", s: "Тараг", pH: 4.25, sys: [[0.095, LAC], [0.021, PHO], [0.009, CIT], [0.014, [6.5]]], ac: ["сүүн хүчил", 90.08], c: "#f4f2e6", op: 0.97 },
    { k: "airag", n: "Айраг", s: "Айраг", pH: 3.6, sys: [[0.085, LAC], [0.008, PHO], [0.004, CIT], [0.006, [6.5]]], ac: ["сүүн хүчил", 90.08], c: "#eef0ea", op: 0.85 },
    { k: "pickle", n: "Даршилсан өргөст хэмх (шүүс)", s: "Даршилсан ногоо", pH: 3.4, sys: [[0.07, LAC], [0.03, ACE]], ac: ["сүүн хүчил", 90.08], c: "#dfe6b8", op: 0.5 },
    { k: "meat", n: "Үхрийн мах (1:10 нухаш)", s: "Мах", pH: 5.6, solid: 1, sys: [[0.009, LAC], [0.004, [6.8]], [0.003, PHO], [0.006, [6.0]]], ac: ["сүүн хүчил", 90.08], c: "#e4b0a8", op: 0.85 },
    { k: "bread", n: "Цагаан талх (1:10 нухаш)", s: "Талх", pH: 5.5, solid: 1, sys: [[0.002, LAC], [0.0015, PHO], [0.002, [4.3]]], ac: ["сүүн хүчил", 90.08], c: "#e9dcbc", op: 0.8 },
    { k: "peas", n: "Лаазалсан ногоон вандуй (шүүс)", s: "Вандуй", pH: 6.2, sys: [[0.004, CIT], [0.003, PHO]], ac: ["нимбэгийн хүчил", 64.04], c: "#cfd9a0", op: 0.6 },
    { k: "egg", n: "Өндөгний цагаан", s: "Өндөгний цагаан", pH: 8.7, sys: [[0.012, CO2], [0.01, [6.0]]], ac: ["—", 0], c: "#f1eed2", op: 0.6 },
  ];
  const SK = S.map((s) => s.k), si = () => Math.max(0, SK.indexOf(P.smp)), N = S.length, SC = ["#2563eb", "#dc2626", "#16a34a", "#f59e0b", "#7c3aed", "#0891b2", "#db2777", "#65a30d"];
  const nbar = (H, pk) => { let d = 1, n = 0, t = 1; for (let q = 0; q < pk.length; q++) { t *= 10 ** -pk[q] / H; d += t; n += (q + 1) * t; } return n / d; };
  const anion = (H, sys, f) => sys.reduce((a, [C, pk]) => a + f * C * nbar(H, pk), 0);
  const CAT = S.map((s) => { const H = 10 ** -s.pH; return Math.max(0, anion(H, s.sys, 1) + 1e-14 / H - H); });
  // pH: f — шингэрүүлэлтийн хувь, b — нэмсэн NaOH (моль/л), ca — нэмсэн нимбэгийн хүчил (г/л анхны дээжинд)
  function pHof(i, f = 1, b = 0, ca = 0) {
    const sys = ca > 0 ? S[i].sys.concat([[ca / 192.12, CIT]]) : S[i].sys; let lo = 0, hi = 14;
    for (let q = 0; q < 56; q++) { const m = (lo + hi) / 2, H = 10 ** -m; if (H + CAT[i] * f + b - 1e-14 / H - anion(H, sys, f) > 0) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  const curveAt = (i, vol, ca, v) => { const Vt = vol + 40 + v; return pHof(i, vol / Vt, 0.1 * v / Vt, ca); };
  const TC = new Map();
  function titr(i, vol, ca) { // → {pts, ta (мл 0.1 М NaOH pH 8.2 хүртэл), beta (ммоль/(л·pH))}; үр дүнг санана
    const key = `${i}|${vol}|${ca}`; if (TC.has(key)) return TC.get(key); if (TC.size > 64) TC.clear();
    const pts = []; let ta = NaN, prev = curveAt(i, vol, ca, 0);
    for (let v = 0; v <= 50.001; v += 0.25) { const p = curveAt(i, vol, ca, v); pts.push([+v.toFixed(2), +p.toFixed(3)]);
      if (!Number.isFinite(ta) && p >= 8.2) ta = v - 0.25 + 0.25 * (8.2 - prev) / Math.max(1e-6, p - prev); prev = p; if (p > 11.5) break; }
    if (S[i].pH >= 8.2) ta = 0;
    const beta = 0.1 * 0.5 / vol * 1000 / Math.max(1e-4, curveAt(i, vol, ca, 0.5) - curveAt(i, vol, ca, 0)), r = { pts, ta, beta };
    TC.set(key, r); return r;
  }
  const taTxt = (i, r) => { const s = S[i]; if (!Number.isFinite(r.ta)) return "> 50 мл (дээжийг багасга)"; if (!s.ac[1]) return "шүлтлэг (pH > 8.2)";
    const per100 = r.ta * 0.1 * s.ac[1] / r.vol / 1000 * 100 * (s.solid ? 10 : 1);
        return `${nf(per100, 2)} % ${s.ac[0]}${s.k === "milk" || s.k === "yog" || s.k === "airag" ? ` (${nf(r.ta / r.vol * 100, 0)} °T)` : ""}`; };
  const sour = (pH, ta, vol) => clamp(2.2 * Math.log2(1 + (ta * 0.1 / vol * 1000) / 8) - 0.6 * Math.max(0, pH - 3), 0, 10);

  /* ---- загвар ---- */
  let seed = 1, off = 0, slope = 0.95, cal = false, meas = [], tits = [], nR = 0, papers = [];
  // универсал индикатор цаас: 0.5 нэгжийн нарийвчлал; өнгөт/булингартай дээж өнгийг далдалж ±0.5 хазайлт өгнө (сургалтын)
  const UIC = [[1, "#d7191c"], [3, "#f08a24"], [5, "#f3d33a"], [6.5, "#9ccc3b"], [7.5, "#2e9e4f"], [9, "#1f78b4"], [11, "#3f3a99"], [13, "#5b2a86"]];
  function paper() {
    const i = si(), s = S[i], ca = +P.acid; if (s.solid && !P.hom) return null;
    const t = pHof(i, 1, 0, ca), R = rng((seed + Math.imul(++nR, 2246822519)) >>> 0), mask = s.op > 0.8 || i === 6 ? (R() < 0.5 ? -0.5 : 0.5) : 0;
    const rd = clamp(Math.round((t + mask + 0.18 * R.g()) * 2) / 2, 1, 13); papers.push([i, rd, +t.toFixed(3), ca]); if (papers.length > 30) papers.shift(); return papers[papers.length - 1];
  }
  function reseed(s) { seed = (s >>> 0) || 1; const R = rng(seed); off = (R() < 0.5 ? -1 : 1) * R.u(0.18, 0.4); slope = R.u(0.93, 0.97); }
  reseed(1);
  const lastM = (i) => { for (let q = meas.length - 1; q >= 0; q--) if (meas[q][0] === i) return meas[q]; return null; };
  const lastT = (i) => { for (let q = tits.length - 1; q >= 0; q--) if (tits[q][0] === i) return tits[q]; return null; };
  function measure() {
    const i = si(), s = S[i], ca = +P.acid;
    if (s.solid && !P.hom) return null;
    const t = pHof(i, 1, 0, ca), n = rng((seed + Math.imul(++nR, 2654435761)) >>> 0).g() * 0.012, rd = cal ? t + n : 7 + (t - 7) * slope + off + n;
    meas.push([i, +rd.toFixed(2), +t.toFixed(3), cal ? 1 : 0, ca]); if (meas.length > 60) meas.shift(); return meas[meas.length - 1];
  }

  /* ---- 3D ---- */
  const JZ = -2.3, jx = (i) => -6.4 + i * 0.95;
  const cups = S.map((s, i) => { const v = X.vessel("beaker", { r: 0.32, h: 0.75, color: s.c, op: s.op, level: 0.65 }); X.add(v.g, jx(i), 0, JZ);
    X.tag(v.g, `${s.n} — дарж сонгох`, () => { X.setParam("smp", s.k); I.onParam("smp"); });
    X.add(X.text(String(i + 1), { w: i > 8 ? 0.28 : 0.2, size: 56, bg: "#fffbeb" }), jx(i), 0.3, JZ + 0.36); return v; });
  const sel = marker(X);
  // хэмжих байрлал: хутгагч + аяга + электрод + pH-метр
  const MX = -2.4, MZ = 1.0, stM = stirrer(X, MX, MZ), bk = X.vessel("beaker", { r: 0.55, h: 1.05, color: S[0].c, op: S[0].op, level: 0.6 }); X.add(bk.g, MX, stM.top, MZ);
  X.tag(bk.g, "Хэмжих аяга (50 мл дээж эсвэл 1:10 нухаш)");
  const ep = new T.Group(); ep.add(X.cyl(0.07, 0.07, 1.6, X.glass(), { seg: 12 })); const bulb = X.sphere(0.09, "#e2e8f0", { op: 0.7 }); bulb.position.y = 0.02; ep.add(bulb);
  const cap = X.cyl(0.09, 0.09, 0.35, "#1f2937"); cap.position.y = 1.55; ep.add(cap); ep.children[0].renderOrder = 2; X.add(ep, MX + 0.18, stM.top + 0.12, MZ); X.tag(ep, "Хосолсон шилэн электрод (ATC)");
  const pm = X.device({ w: 2.0, h: 1.2, d: 1.5, color: "#eef2f7", screen: { w: 1.6, h: 0.6, y: 0.8 }, label: "pH-метр", labelY: 0.25, knobs: [[-0.6, 0.25], [0.6, 0.25]] }); X.add(pm.g, -4.9, 0, 1.0, 0.2);
  X.tag(pm.g, "pH-метр (0.01 нэгж, температурын нөхөлттэй)"); X.wire([MX + 0.18, stM.top + 1.9, MZ], [-4.4, 0.9, 1.2], "#1f2937", { sag: 0.7 });
  [["pH 4.01", "#dc2626"], ["pH 7.00", "#16a34a"], ["pH 10.01", "#2563eb"]].forEach(([n, c], j) => { const b = X.bottle({ h: 0.7, r: 0.22, color: c, label: n }); X.add(b, -6.6 + j * 0.62, 0, 0.4); X.tag(b,
      `Буферийн уусмал ${n}`); });
  const hom = new T.Group(); hom.add(X.rbox(0.8, 0.5, 0.8, 0.1, "#374151")); const jarH = X.cyl(0.3, 0.36, 0.9, X.glass(), { seg: 16 }); jarH.position.y = 0.5; jarH.renderOrder = 2; hom.add(jarH);
  const homM = own(X, "#e4b0a8", { op: 0.85 }), homL = X.cyl(0.27, 0.32, 0.4, homM, { seg: 16 }); homL.position.y = 0.52; hom.add(homL); X.add(hom, -6.4, 0, 1.9); X.tag(hom,
      "Гомогенжүүлэгч — хатуу хүнс 10 г + нэрмэл ус 90 мл");
  // титрлэх (0.1 М NaOH, фенолфталеин pH 8.2)
  const TT = titrator(X, { x: 1.2, z: 0.7, cap: 50, ti: "0.1 М NaOH", fc: "#f7f7ef", bc: "#eef6ff" });
  const cit = X.bottle({ h: 0.8, r: 0.26, color: "#ca8a04", label: "Нимб. хүчил" }); X.add(cit, 3.0, 0, -0.9); X.tag(cit, "Нимбэгийн хүчил (хүчиллэгжүүлэх)");
  // pH-ийн хуваарь самбар (канвас): 4.6-ийн хил, хэмжсэн хүнс
  const BW = 4.2, BH = 2.4, bcv = document.createElement("canvas"); bcv.width = 1024; bcv.height = Math.round(1024 * BH / BW); const bc = bcv.getContext("2d"), btx = new T.CanvasTexture(bcv);
      btx.encoding = T.sRGBEncoding;
  const board = new T.Mesh(new T.PlaneGeometry(BW, BH), new T.MeshBasicMaterial({ map: btx, toneMapped: false })); board.userData.zoom = bcv; X.add(board, 3.9, 2.3, -2.9);
  X.add(X.box(0.12, 1.2, 0.12, "#64748b", { m: 0.4 }), 3.9, 0, -2.96); X.add(X.box(1.2, 0.08, 0.6, "#475569"), 3.9, 0, -2.96); X.tag(board, "pH-ийн хуваарь: хэмжсэн хүнс ба 4.6-ийн хадгалалтын хил (дарж томруулах)");
  const strM = own(X, "#f5efd9", { r: 0.9 }), strip = X.box(0.14, 0.02, 0.75, strM); X.add(strip, -0.9, 0.0, 2.0, 0.35); X.tag(strip, "Универсал индикатор цаас (pH 1–14, 0.5 нэгж)");
  X.tag(X.add(X.rbox(0.5, 0.18, 0.9, 0.04, "#f59e0b", { r: 0.5 }), -0.15, 0, 2.15, 0.35), "Индикатор цаасны хайрцаг ба өнгөний хуваарь");
  X.label("Хүнсний дээж", [-2.1, 1.1, JZ]); X.label("Титрлэлт · 0.1 М NaOH", [1.2, 7.0, 0.7]);
  const lbM = X.label("", [MX, 2.9, MZ], { cls: "big" });
  function drawBoard() {
    const W = bcv.width, H = bcv.height, x0 = 60, x1 = W - 40, px = (p) => x0 + (p - 2) / 7 * (x1 - x0), yA = H - 110;
    bc.fillStyle = "#f8fafc"; bc.fillRect(0, 0, W, H); txt(bc, "Хүнсний pH · 4.6-ийн хадгалалтын хил", 30, 40, { f: F(34, 800) });
    for (let p = 2; p <= 9; p += 0.1) { bc.fillStyle = wl2hex(420 + (9 - p) / 7 * 240); bc.fillRect(px(p), yA, (x1 - x0) / 70 + 1, 34); }
    for (let p = 2; p <= 9; p++) txt(bc, String(p), px(p), yA + 62, { a: "center", f: F(26, 700), c: "#334155" });
    bc.fillStyle = "rgba(220,38,38,0.08)"; bc.fillRect(px(4.6), 70, x1 - px(4.6), yA - 70); line(px(4.6), 70, px(4.6), yA + 40, "#dc2626", 4);
    txt(bc, "≤ 4.6 хүчиллэг хүнс", px(4.6) - 12, 88, { a: "right", f: F(22, 800), c: "#15803d" }); txt(bc, "> 4.6 бага хүчиллэг — даралтат ариутгал", px(4.6) + 12, 88, { f: F(22, 800), c: "#b91c1c" });
    const pl = S.map((s, i) => [i, lastM(i)]).filter((q) => q[1]).sort((a, b) => a[1][1] - b[1][1]);
    pl.forEach(([i, r], q) => { const x = px(clamp(r[1], 2, 9)), y = 130 + (q % 6) * 52; line(x, y + 16, x, yA, "#94a3b8", 2); bc.fillStyle = S[i].c; bc.strokeStyle = "#334155"; bc.lineWidth = 2;
      bc.beginPath(); bc.arc(x, y, 12, 0, TAU); bc.fill(); bc.stroke(); txt(bc, `${S[i].s} ${nf(r[1], 2)}`, x + (x > W * 0.7 ? -18 : 18), y, { a: x > W * 0.7 ? "right" : "left", f: F(22, 700), c: "#0f172a" }); });
    papers.slice(-12).forEach((q) => { const x = px(clamp(q[1], 2, 9)); bc.fillStyle = ramp(UIC, q[1]); bc.strokeStyle = "#0f172a"; bc.lineWidth = 2;
      bc.fillRect(x - 9, yA - 26, 18, 18); bc.strokeRect(x - 9, yA - 26, 18, 18); });
    if (papers.length) txt(bc, "■ индикатор цаас (0.5 нэгж)", x1, 40, { a: "right", f: F(20, 700), c: "#475569" });
    btx.needsUpdate = true;
  }
  function line(a, b, c, d, col, w) { bc.strokeStyle = col; bc.lineWidth = w; bc.beginPath(); bc.moveTo(a, b); bc.lineTo(c, d); bc.stroke(); }

  /* ---- дүрслэл ---- */
  let tV = 0, tT = 0, tI = -1, tAnim = 0;
  const g8 = gate(8);
  function screens() {
    const i = si(), r = lastM(i), s = S[i];
    pm.scr.set(r ? [`pH ${nf(r[1], 2)}`, r[3] ? "25 °C · калибровктой" : "калибровкгүй!"] : [cal ? "pH -.--" : "CAL ?", "25 °C"]);
    lbM.set(`${s.s}: ${r ? "pH " + nf(r[1], 2) + (r[1] <= 4.6 ? " ≤ 4.6" : " > 4.6") : s.solid && !P.hom ? "эхлээд 1:10 нухна" : "хэмжээгүй"}`);
    bk.setColor(s.c, s.op); paint(X, homM, s.solid ? s.c : "#e5e7eb"); homL.visible = !!s.solid && !!P.hom;
    sel.position.set(jx(i), 1.45, JZ); cups.forEach((c, q) => c.setLevel(q === i ? 0.45 : 0.65));
  }
  function chart() {
    if (P.cv === "sour") { X.chartCfg({ x: "Хүнс (титрлэсэн)", y: "Исгэлэн амтын индекс (0–10)", yr: [0, 10], lines: [] });
      X.bars(S.map((s, i) => { const t = lastT(i); if (!t) return null; const R = titr(i, t[1], t[2]), p = pHof(i, 1, 0, t[2]);
        return [s.s, +sour(p, fin(R.ta, 50), t[1]).toFixed(1), ramp(UIC, p)]; }).filter(Boolean)); return; }
    if (P.cv === "bar") { X.chartCfg({ x: "Хүнс", y: "pH", yr: [0, 10], lines: [{ y: 4.6, n: "4.6", c: "#dc2626" }, { y: 7, n: "7", c: "#16a34a" }] });
      X.bars(S.map((s, i) => [s.s, lastM(i)?.[1] ?? 0, lastM(i) ? (lastM(i)[1] <= 4.6 ? "#16a34a" : "#dc2626") : "#cbd5e1"]).filter((b) => b[1] > 0)); return; }
    X.bars(null); const ts = tits.slice(-8);
    X.chartCfg({ x: "0.1 М NaOH, мл", y: "pH", type: "line", xr: [0, 50], yr: [0, 12], series: ts.map((t, q) => ({ n: `${S[t[0]].s}${t[2] ? " +хүчил" : ""} (${t[1]} мл)`, c: SC[q % 8] })),
      lines: [{ y: 4.6, n: "4.6", c: "#dc2626" }, { y: 8.2, n: "ф.фт 8.2", c: "#db2777" }] });
    ts.forEach((t, q) => X.plotSet(q, titr(t[0], t[1], t[2]).pts));
  }

  /* ---- үйлдэл ---- */
  function doCal() {
    cal = true; X.step(0); K.hop(ep, [-6.6 + 0.62, 1.4, 0.4], 2.6, 0.35); K.hop(ep, [-6.6 + 0.62 * 0, 1.4, 0.4], 2.6, 0.3); K.hop(ep, [MX + 0.18, stM.top + 0.12, MZ], 2.6, 0.4);
    X.row(["pH 7.00 / 4.01 буфер", "калибровк", "7.00 · 4.01", `налалт ${nf(slope * 100, 1)} % → 100 %`, "—", "—", "—", "—"]);
    X.note(`Калибровк: тэг ${off >= 0 ? "+" : "−"}${nf(Math.abs(off), 2)} → 0.00, налалт ${nf(slope * 100, 1)} % → 100 % (Нернст 59.16 мВ/pH)`);
  }
  function doMeas() {
    const i = si(), s = S[i], r = measure();
    if (!r) return X.note(`${s.s} — хатуу дээж: 10 г-ыг 90 мл нэрмэл устай нухаж (1:10) хэмжинэ`, true);
    K.hop(ep, [MX + 0.18, stM.top + 0.6, MZ], 2.6, 0.25); K.hop(ep, [MX + 0.18, stM.top + 0.12, MZ], 2.6, 0.25);
    const tr = lastT(i), cls = r[1] <= 4.6 ? "хүчиллэг (≤ 4.6)" : "бага хүчиллэг (> 4.6)";
    X.row([s.s, r[4] > 0 ? `+${nf(r[4], 1)} г/л нимб. хүчил` : s.solid ? "1:10 нухаш" : "шууд", nf(r[1], 2), cls, tr ? taTxt(i, { ta: titr(i, tr[1], tr[2]).ta, vol: tr[1] }) : "—", "—", "—", r[3] ? "" :
        "калибровкгүй!"]);
    X.step(r[3] ? 1 : 0); if (s.solid) X.step(1); if (r[4] > 0) X.step(4); drawBoard(); chart();
    X.note(`${s.s}: pH ${nf(r[1], 2)} — ${cls}${r[3] ? "" : " (калибровкгүй — алдаатай байж болно)"}`, !r[3]);
  }
  function doPaper() {
    const i = si(), s = S[i], r = paper();
    if (!r) return X.note(`${s.s} — хатуу дээжийг эхлээд 1:10 нухна`, true);
    paint(X, strM, ramp(UIC, r[1])); K.hop(strip, [-0.9, 0.35, 2.0], 0.8, 0.25); K.hop(strip, [-0.9, 0, 2.0], 0.8, 0.25);
    const m = lastM(i), d = m && m[3] ? r[1] - m[1] : NaN;
    X.row([s.s, "универсал индикатор цаас", nf(r[1], 1), r[1] <= 4.5 ? "хүчиллэг" : r[1] >= 5 ? "бага хүчиллэг" : "4.6-ийн орчим — шийдэх боломжгүй", "—", "—", "—",
      Number.isFinite(d) ? `pH-метр ${nf(m[1], 2)} · зөрүү ${d >= 0 ? "+" : "−"}${nf(Math.abs(d), 2)}` : "pH-метрээр харьцуул"]);
    drawBoard();
    X.note(`${s.s}: индикатор цаас ≈ pH ${nf(r[1], 1)}${s.op > 0.8 || i === 6 ? " (өнгөт/булингартай дээж — цаасны өнгө далдлагдана)" : ""}`);
  }
  function doTit() {
    const i = si(), s = S[i], vol = +P.vol, ca = +P.acid;
    if (s.solid && !P.hom) return X.note("Хатуу дээжийг эхлээд 1:10 нухна", true);
    const R = titr(i, vol, ca); tits.push([i, vol, ca]); if (tits.length > 8) tits.shift();
    tI = i; tT = Number.isFinite(R.ta) ? Math.min(50, R.ta + 0.6) : 50; tV = 0; tAnim = 1;
    X.row([s.s, `титрлэлт (${vol} мл + 40 мл ус)${ca > 0 ? `, +${nf(ca, 1)} г/л` : ""}`, nf(pHof(i, 1, 0, ca), 2), "—", taTxt(i, { ta: R.ta, vol }), nf(R.beta, 1), nf(sour(pHof(i, 1, 0, ca), fin(R.ta, 50), vol), 1),
        Number.isFinite(R.ta) ? nf(R.ta, 2) + " мл" : "—"]);
    X.step(2); if (s.k === "milk" || s.k === "lemon") X.step(3); X.setParam("cv", "curve"); chart();
    X.note(`${s.s}: pH 8.2 хүртэл ${Number.isFinite(R.ta) ? nf(R.ta, 2) + " мл" : "> 50 мл"} 0.1 М NaOH, β = ${nf(R.beta, 1)} ммоль/(л·pH)`);
  }
  function summary() {
    const ms = new Set(meas.map((m) => m[0])), calM = meas.filter((m) => m[3]), acc = calM.length > 0 && calM.every((m) => Math.abs(m[1] - m[2]) <= 0.1);
    const solidOk = meas.some((m) => m[0] === 6) && meas.some((m) => m[0] === 7), tset = new Set(tits.map((t) => t[0]));
    const bmilk = tits.some((t) => t[0] === 2), blem = tits.some((t) => t[0] === 1), dairy = tits.some((t) => t[0] === 3) && bmilk;
    const acidOk = meas.some((m) => (m[0] === 8 || m[0] === 2) && m[4] > 0 && m[2] <= 4.6 && m[3]);
    const pcmp = new Set(papers.filter((q) => meas.some((m) => m[0] === q[0] && m[3])).map((q) => q[0])).size;
    const need = (i) => { for (let a = 0; a <= 15; a += 0.1) if (pHof(i, 1, 0, a) <= 4.6) return a; return NaN; };
    const lst = S.map((s, i) => [s, lastM(i)]).filter((q) => q[1]).map(([s, r]) => `${esc(s.s)} ${nf(r[1], 2)}`).join(", ");
    const G = grade("Хүнсний pH, хадгалалтын хил, буферийн чадвар", [
      [cal && meas.length > 0 && meas[0][3] === 1, 10, "Хэмжихээс өмнө pH-метрийг 7.00 ба 4.01 буфераар калибровк хийсэн"],
      [Math.min(1, ms.size / 8), 15, `Хүнсний ${ms.size}/8+ дээжийн pH хэмжсэн`], [solidOk, 10, "Мах, талхыг 1:10 нухаж хэмжсэн"],
      [acc, 10, "Калибровктой хэмжилтийн нарийвчлал ±0.1 pH"],
      [Math.min(1, tset.size / 3), 10, `NaOH-оор титрлэх муруй ${tset.size}/3+ хүнсэнд (титрлэгдэх хүчиллэг, β)`],
      [bmilk && blem, 10, "Сүү (фосфат, казеин) ба нимбэгийн шүүсний буферийн багтаамжийг харьцуулсан"],
      [dairy, 10, "Сүү ↔ тарагны (исгэлтийн сүүн хүчил) хүчиллэгийг харьцуулсан"],
      [Math.min(1, pcmp / 3), 10, `Индикатор цаас ↔ pH-метр ${pcmp}/3+ хүнсэнд харьцуулсан (0.5 нэгж — 4.6-ийн хилд хангалтгүй)`],
      [acidOk, 15, `Бага хүчиллэг хүнсийг нимбэгийн хүчлээр pH ≤ 4.6 болгосон (вандуйд ≈ ${nf(need(8), 1)} г/л, сүүнд ≈ ${nf(need(2), 1)} г/л — буферийн нөлөө)`],
    ], `<small>Хэмжсэн: ${lst || "—"}.</small>`);
    X.result(G.html); X.step(5);
  }

  const I = {
    title: "Хүнсний pH, хүчиллэг ба амт, pH 4.6-ийн хадгалалтын хил, буферийн чадвар",
    goal: "Шүүс, сүү, тараг, айраг, даршилсан ногоо, мах, талх, лаазалсан ногоо, өндөгний <b>pH-ийг калибровктой pH-метрээр</b> хэмжиж (хатуу хүнсийг 1:10 нухаж), <b>pH 4.6-ийн хил</b>ээр хүчиллэг ба бага хүчиллэг " +
        "хүнс гэж ангилах; 0.1 М NaOH-оор титрлэх муруйгаар <b>титрлэгдэх хүчиллэг</b> ба <b>буферийн багтаамж β</b>-г харьцуулж исгэлэн амттай холбох; бага хүчиллэг хүнсийг нимбэгийн хүчлээр хүчиллэгжүүлэх тунг олох.",
    kit: ["pH-метр (0.01), хосолсон шилэн электрод, ATC", "Буферийн уусмал pH 4.01, 7.00, 10.01", "Гомогенжүүлэгч, нэрмэл ус (хатуу хүнс 1:10)", "Бюретка 50 мл, 0.1 М NaOH, фенолфталеин, соронзон хутгагч",
      "Нимбэгийн хүчил (хүнсний)", "Универсал индикатор цаас pH 1–14", "10 хүнсний дээж (буферийн найрлага — сургалтын загвар)"],
    theory: "<p><b>pH = −lg a(H⁺)</b> — идэвхтэй хүчиллэг (амтанд «хурц» мэдрэмж); <b>титрлэгдэх хүчиллэг</b> — нийт хүчил (pH 8.2 хүртэл NaOH-ийн зарцуулалт), исгэлэн амтын эрчимтэй илүү холбоотой. Сүүнд Тернерийн " +
        "градус (°T) = 100 мл сүүнд зарцуулах 0.1 М NaOH-ийн мл. Хүнсний хүчлүүд: нимбэгийн (pKa 3.13, 4.76, 6.40), алимны (3.40, 5.11), сүүн (3.86), цууны (4.76).</p>" +
      "<p><b>pH 4.6-ийн хил:</b> pH ≤ 4.6 үед <i>Clostridium botulinum</i>-ийн спор ургаж хор ялгаруулахгүй — ийм хүнсийг 100 °C-т ариутгахад хангалттай; pH &gt; 4.6 (усны идэвх &gt; 0.85) «бага хүчиллэг» лаазалсан " +
          "хүнсийг даралтат савд 121 °C-т ариутгана, эсвэл хүчиллэгжүүлнэ.</p>" +
      "<p><b>Буферийн багтаамж</b> β = dC<sub>суурь</sub>/dpH. Сүүнд фосфат, цитрат, казеины гистидин, маханд карнозин, фосфат, уураг буфер болдог тул хүчил нэмэхэд pH удаан буурна — хүчиллэгжүүлэхэд илүү их хүчил " +
          "шаардана. pH-метр: Нернстийн налалт 59.16 мВ/pH (25 °C); тэг ба налалтын хазайлтыг 2 цэгийн калибровкоор засна. Найрлага, β, амтын индекс — сургалтын утга.</p>" +
      "<p><b>Индикатор цаас</b> (хэд хэдэн индикаторын холимог) pH-ийг ≈ 0.5 нэгжээр л заана; өнгөт (шүүс, мах) эсвэл булингартай (сүү) дээж цаасны өнгийг далдалдаг. Иймээс 4.6-ийн хилийн ойролцоох хүнсийг (pH " +
          "4.2–5.0) зөвхөн калибровктой pH-метрээр ангилна.</p>",
    safety: "Хамгаалах шил; 0.1 М NaOH арьс, нүдийг цочрооно. Шилэн электродын мембраныг цохихгүй, хуурай орхихгүй (KCl-ийн уусмалд хадгална), хэмжилт бүрийн дараа нэрмэл усаар зайлна. Хэмжсэн хүнсний дээжийг " +
        "амтлахгүй; түүхий махтай ажилласны дараа гар, багажаа угаана. Гомогенжүүлэгчийн ирийг тагтай үед л асаана.",
    steps: ["pH-метрийг 7.00 ба 4.01 буфераар калибровк хийнэ", "Шингэн хүнсийг шууд, мах ба талхыг 1:10 нухаж pH-ийг хэмжиж, индикатор цаастай харьцуулна",
      "Хүнс бүрийг 0.1 М NaOH-оор pH 8.2 хүртэл титрлэж хүчиллэг ба β-г тооцоолно", "Сүү ба нимбэгийн шүүсний буферийн муруйг харьцуулна",
      "Лаазалсан вандуйд нимбэгийн хүчил нэмж pH ≤ 4.6 болгох тунг олно", "Дүгнэлт: 4.6-ийн ангилал, хүчиллэг ба амт"],
    params: [
      { k: "smp", n: "Хүнс", opts: S.map((s, i) => [s.k, `${i + 1}. ${s.n}`]), v: "apple" },
      { k: "hom", n: "Хатуу хүнсийг 1:10 нэрмэл устай нухсан", bool: true, v: false },
      { k: "vol", n: "Титрлэх дээж", opts: [["2", "2 мл"], ["5", "5 мл"], ["10", "10 мл"], ["25", "25 мл"]], v: "10" },
      { k: "acid", n: "Нэмсэн нимбэгийн хүчил", u: "г/л", min: 0, max: 10, step: 0.1, v: 0 },
      { k: "cv", n: "График", opts: [["curve", "Титрлэх муруй"], ["bar", "Хүнсний pH (4.6-ийн хил)"], ["sour", "Исгэлэн амт (титрлэгдэх хүчиллэг ба pH)"]], v: "curve" },
    ],
    actions: [{ k: "cal", n: "Калибровк (7.00 · 4.01)", icon: "zap" }, { k: "meas", n: "pH хэмжих", icon: "eye", pri: true }, { k: "tit", n: "NaOH-оор титрлэх муруй", icon: "drop" },
      { k: "pap", n: "Индикатор цаас", icon: "tag" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "0.1 М NaOH, мл", y: "pH", type: "line", xr: [0, 50], yr: [0, 12] },
    cols: ["Хүнс", "Бэлтгэл / нөхцөл", "pH", "Ангилал (4.6)", "Титрлэгдэх хүчиллэг", "β, ммоль/(л·pH)", "Исгэлэн амт (0–10)", "V(8.2)"],
    view: { pos: [-0.6, 11.6, 14.4], target: [-0.6, 1.6, -0.8] },
    reset() { K.flush(); reseed(newSeed()); cal = false; meas = []; tits = []; papers = []; nR = 0; paint(X, strM, "#f5efd9"); tAnim = 0; tV = 0; tI = -1; TT.set(0); TT.flow(false); ep.position.set(MX + 0.18,
        stM.top + 0.12, MZ);
      X.clearRows(); X.result(null); chart(); drawBoard(); screens(); },
    onParam(k) { if (k === "cv") chart(); screens(); },
    onAction(k, down) { if (down === false) return; if (k === "cal") doCal(); else if (k === "meas") doMeas(); else if (k === "tit") doTit(); else if (k === "pap") doPaper();
      else if (k === "chk") summary(); screens(); },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); K.run(dt);
      if (tAnim > 0 && tI >= 0) { tV = Math.min(tT, tV + dt * 25); TT.set(tV); TT.flow(tV < tT); const p = curveAt(tI, +tits[tits.length - 1][1], +tits[tits.length - 1][2], tV);
        TT.color(p >= 8.2 ? mix(S[tI].c, "#e0218a", clamp((p - 8.2) * 0.8, 0.3, 0.85)) : S[tI].c, Math.max(0.45, S[tI].op * 0.8), 1); if (tV >= tT) tAnim = 0; }
      if (g8(dt)) screens();
    },
    read() {
      const i = si(), r = lastM(i), t = lastT(i), R = t ? titr(i, t[1], t[2]) : null;
      return [["Хүнс", S[i].s], ["pH (заалт)", r ? nf(r[1], 2) : "—"], ["Калибровк", cal ? "хийсэн" : "үгүй"], ["Ангилал", r ? (r[1] <= 4.6 ? "≤ 4.6 хүчиллэг" : "> 4.6 бага хүчиллэг") : "—"],
        ["Титрлэгдэх хүчиллэг", R ? taTxt(i, { ta: R.ta, vol: t[1] }) : "—"], ["β", R ? nf(R.beta, 1) : "—", "ммоль/(л·pH)"], ["Нимбэгийн хүчил", nf(+P.acid, 1), "г/л"],
        ["Индикатор цаас", (() => { const q = [...papers].reverse().find((z) => z[0] === i); return q ? `≈ ${nf(q[1], 1)}` : "—"; })()]];
    },
    busy: () => K.busy() || tAnim > 0,
    snap: () => ({ seed, cal: cal ? 1 : 0, nR, meas: meas.map((m) => m.slice()), tits: tits.map((t) => t.slice()), papers: papers.map((q) => q.slice()) }),
    load(s) {
      if (!s || typeof s !== "object") return; K.flush(); reseed(num(s.seed, 1, 4294967295, seed)); cal = !!s.cal; nR = num(s.nR, 0, 1e6, 0) | 0;
      meas = (Array.isArray(s.meas) ? s.meas.slice(-60) : []).filter(Array.isArray).map((m) => [num(m[0], 0, N - 1, 0) | 0, num(m[1], 0, 14, 7), num(m[2], 0, 14, 7), m[3] ? 1 : 0, num(m[4], 0, 10, 0)]);
      tits = (Array.isArray(s.tits) ? s.tits.slice(-8) : []).filter(Array.isArray).map((t) => [num(t[0], 0, N - 1, 0) | 0, oneOf(num(t[1], 2, 25, 10), [2, 5, 10, 25], 10), num(t[2], 0, 10, 0)]);
      papers = (Array.isArray(s.papers) ? s.papers.slice(-30) : []).filter(Array.isArray).map((q) => [num(q[0], 0, N - 1, 0) | 0, num(q[1], 1, 13, 7), num(q[2], 0, 14, 7), num(q[3], 0, 10, 0)]);
      const lp = papers[papers.length - 1]; paint(X, strM, lp ? ramp(UIC, lp[1]) : "#f5efd9"); strip.position.set(-0.9, 0, 2.0);
      tAnim = 0; TT.flow(false); TT.set(0); ep.position.set(MX + 0.18, stM.top + 0.12, MZ); chart(); drawBoard(); screens();
    },
    dispose() { btx.dispose(); },
  };
  return I;
};

/* ======================= min — үнслэг, дөлийн сорил, Fe (тиоцианат), Ca (ЭДТА) ======================= */
M.min = (X) => {
  const P = X.p, K = anim();
  // 100 г хүнсэнд: үнс (г), Ca, Mg, Fe, Na, K (мг) — хүнсний найрлагын хүснэгтийн ойролцоо лавлах утга (сургалтын)
  const S = [
    { k: "milk", n: "Сүү (бүтэн)", s: "Сүү", ash: 0.7, Ca: 113, Mg: 10, Fe: 0.03, Na: 43, K: 132, c: "#f7f7ef", ac: "#f4f1ea" },
    { k: "cheese", n: "Бяслаг (хатуу)", s: "Бяслаг", ash: 3.9, Ca: 720, Mg: 28, Fe: 0.7, Na: 620, K: 98, c: "#f1d47a", ac: "#f5f2ea" },
    { k: "soy", n: "Шар буурцаг (хатаасан)", s: "Шар буурцаг", ash: 4.9, Ca: 277, Mg: 280, Fe: 15.7, Na: 2, K: 1797, c: "#e5cc8a", ac: "#e8d2c0" },
    { k: "spin", n: "Бууцай (шинэ навч)", s: "Бууцай", ash: 1.7, Ca: 99, Mg: 79, Fe: 2.7, Na: 79, K: 558, c: "#3f7d3a", ac: "#e3d9cd" },
    { k: "liver", n: "Үхрийн элэг", s: "Элэг", ash: 1.3, Ca: 5, Mg: 18, Fe: 4.9, Na: 69, K: 313, c: "#7a2e2a", ac: "#c99a86" },
    { k: "whole", n: "Бүхэл улаан буудайн гурил", s: "Бүхэл гурил", ash: 1.6, Ca: 34, Mg: 138, Fe: 3.6, Na: 2, K: 363, c: "#d8c49a", ac: "#e6dccb" },
    { k: "white", n: "Цагаан гурил (дээд зэрэг)", s: "Цагаан гурил", ash: 0.5, Ca: 15, Mg: 22, Fe: 1.2, Na: 2, K: 107, c: "#f5f1e6", ac: "#efe9df" },
    { k: "unk", n: "Үл мэдэгдэх хүнс X", s: "Хүнс X", ash: 1, Ca: 1, Mg: 1, Fe: 1, Na: 1, K: 1, c: "#b9a98a", ac: "#e6dccb" },
  ];
  const EL = ["ash", "Ca", "Mg", "Fe", "Na", "K"], SK = S.map((s) => s.k), si = () => Math.max(0, SK.indexOf(P.smp)), FES = [0, 1, 2, 4, 6, 8];
  const Afe = (C) => 0.012 + 0.125 * C * (1 - 0.012 * C);

  /* ---- загвар ---- */
  let seed = 1, uB = 1, m0 = [], ash = [], fcal = null, fe = [], ca = [], flames = [], fl = null, V = 0, hold = false, nN = 0;
  function reseed(s) {
    seed = (s >>> 0) || 1; const R = rng(seed); uB = 1 + R.i(6); const b = S[uB], u = S[7];
    EL.forEach((e) => { u[e] = b[e] * clamp(1 + 0.05 * R.g(), 0.9, 1.1); }); u.c = b.c; u.ac = b.ac; m0 = S.map(() => +R.u(18, 24).toFixed(4));
  }
  reseed(1);
  const nz = (k) => rng((seed ^ Math.imul(k + 7, 2246822519)) >>> 0).g();
  // үнслэх: m — масс, T — °C, h — цаг, des — эксикатор → бичлэг [i, m, T, h, des, m2, lf, char]
  function doAshing(i, m, T, h, des) {
    const s = S[i], a = s.ash / 100 * m, kc = 0.9 * Math.exp((T - 550) / 90), ch = m * 0.08 * Math.exp(-kc * h);
    const alk = clamp((s.Na * 2.54 + s.K * 1.91) / (s.ash * 1000), 0, 0.7), lf = clamp((T - 575) / 200, 0, 1) * 0.5 * alk;
    const mo = des ? 0 : 0.015 * a + 0.0004, m2 = m0[i] + a * (1 - lf) + ch + mo + 0.0002 * nz(++nN);
    return [i, m, T, h, des ? 1 : 0, +m2.toFixed(4), +lf.toFixed(4), +ch.toFixed(5)];
  }
  const ashPct = (r) => (r[5] - m0[r[0]]) / r[1] * 100;
  // үнсний өнгө: нүүрсний үлдэгдэл → саарал-хар; Fe ихтэй → улаавтар хүрэн (Fe₂O₃); бусад → цагаан-саарал
  const ashCol = (r) => r[7] > 0.01 * S[r[0]].ash / 100 * r[1] ? "саарал-хар — нүүрсний үлдэгдэл" : S[r[0]].Fe >= 2 ? "улаавтар хүрэн (Fe₂O₃)" : "цагаан-саарал";
  const lastA = (i) => { for (let q = ash.length - 1; q >= 0; q--) if (ash[q][0] === i) return ash[q]; return null; };
  const solC = (i, el) => { const r = lastA(i); if (!r) return 0; const loss = el === "Na" || el === "K" ? 1 - clamp((r[2] - 575) / 200, 0, 1) * 0.5 : 1; return S[i][el] * r[1] / 100 * clamp(loss, 0, 1) / 0.05; }; //
      // мг/л 50 мл-т
  const ffit = () => fcal ? X.linfit(fcal) : null;
  const feVal = (r) => { const f = ffit(), A = r[2], C = f && f.a > 1e-6 ? (A - f.b) / f.a : NaN, m = r[3]; return { A, C, mg: C * (25 / r[1]) * 0.05 * 100 / m, inR: C >= 0.24 && C <= 8.4 }; };
  const caVep = (i, pH) => { const r = lastA(i); if (!r) return 0; const f = 10 / 50, n = S[i].Ca * r[1] / 100 / 40.08 * f + (pH === "10" ? S[i].Mg * r[1] / 100 / 24.305 * f : 0); return n / 0.01; };
  const caVal = (r) => r[2] * 0.01 * 40.08 * 5 / r[3] * 100; // r = [i, pH, V, m]
  function flameCol(i, co) {
    const na = solC(i, "Na") * 10 * (co ? 0.03 : 1), k = solC(i, "K") * 0.6, cc = solC(i, "Ca") * 0.4 * (co ? 0.35 : 1), tot = na + k + cc;
    if (tot < 5) return ["#5fb3ff", "цэнхэр (ионгүй)"];
    let hex = "#5fb3ff"; hex = mix(hex, "#ffb21a", na / tot); const kk = k / tot, cw = cc / tot; hex = mix(hex, "#c77dff", kk / Math.max(0.01, kk + na / tot) * (1 - na / tot)); hex = mix(hex, "#ff5a2a", cw * 0.8);
    const dom = na >= k && na >= cc ? (co ? "шар (Na) — кобальт шилээр ч" : "тод шар (Na) давамгай") : k >= cc ? (co ? "ягаан нил (K) — Na-г кобальт шил шүүсэн" : "ягаан нил (K)") : "тоосгон улаан (Ca)";
    return [hex, dom];
  }
  function flaskCol() {
    if (!fl) return ["#f8fafc", 0.25, "хоосон"];
    const t = sig((V - fl.ve) / 0.04);
    return fl.pH === "10" ? [mix("#a3204f", "#2f5bd6", t), 0.6, t > 0.5 ? "цэнхэр (төгсгөл)" : "дарсны улаан"] : [mix("#e8798f", "#7b3fa0", t), 0.55, t > 0.5 ? "нил ягаан (төгсгөл)" : "ягаан (Ca-мурексид)"];
  }

  /* ---- 3D ---- */
  const FX = -5.2, FZ = -1.1, fur = new T.Group(); fur.add(X.rbox(2.3, 1.9, 1.9, 0.1, "#d6d3d1", { r: 0.6 })); X.add(fur, FX, 0, FZ);
  const mouth = X.box(1.3, 0.9, 0.05, "#1c1917"); mouth.position.set(0, 0.55, 0.94); fur.add(mouth);
  const gm = own(X, "#7c2d12", { e: "#ff5a1f", ei: 0 }), glowP = X.box(1.15, 0.78, 0.03, gm); glowP.position.set(0, 0.6, 0.96); fur.add(glowP);
  const fscr = X.screen(0.9, 0.32, { px: 256 }); fscr.mesh.position.set(0, 1.62, 0.96); fur.add(fscr.mesh); X.tag(fur, "Муфель зуух (≤ 1000 °C) — үнслэх");
  const crM = own(X, "#f8fafc", { r: 0.5 }), crb = X.lathe([[0, 0], [0.18, 0], [0.26, 0.34], [0.28, 0.36], [0.24, 0.36], [0.2, 0.06], [0, 0.05]], crM); crb.material.side = T.DoubleSide;
  const cnt = own(X, S[0].c, { r: 0.9 }), cont = X.cyl(0.22, 0.17, 0.12, cnt, { seg: 18 }); cont.position.y = 0.06; crb.add(cont); X.g.add(crb); X.tag(crb, "Шаазан тигель (тогтмол масс хүртэл халаасан)");
  const BX = -3.1, BZ = 1.5, bal = X.device({ w: 1.9, h: 0.5, d: 1.7, color: "#eef2f7", screen: { w: 1.3, h: 0.28, y: 0.34 } }); X.add(bal.g, BX, 0, BZ); X.tag(bal.g, "Аналитик жин 0.1 мг");
  const pan = X.cyl(0.45, 0.45, 0.04, "#cbd5e1", { m: 0.8, r: 0.25 }); X.add(pan, BX, 0.5, BZ - 0.15);
  const DXc = -5.4, DZc = 1.6, dsc = X.cyl(0.62, 0.62, 0.9, X.glass(), { seg: 28 }); dsc.renderOrder = 2; X.add(dsc, DXc, 0, DZc); X.add(X.cyl(0.55, 0.55, 0.12, "#2563eb", { r: 0.9 }), DXc, 0.02, DZc);
  const lidD = X.sphere(0.64, X.glass(), { seg: 20 }); lidD.scale.y = 0.35; lidD.renderOrder = 2; X.add(lidD, DXc, 0.9, DZc); X.tag(dsc, "Эксикатор (силикагель) — тигелийг агаарын чийггүй хөргөх");
  const CREST = [BX, 0.54, BZ - 0.15], CF = [FX, 0.38, FZ + 0.55], CD = [DXc, 0.2, DZc];
  // үнсний уусмал (50 мл хэмжээст колба)
  const vf = X.vessel("flask", { r: 0.42, h: 1.6, color: "#f1f5f9", op: 0.3, level: 0.55 }); X.add(vf.g, -1.7, 0, 1.7); X.tag(vf.g, "50 мл хэмжээст колба: үнс + 5 мл 6 М HCl → тэмдэг хүртэл");
  // шатаагч (өөрийн дөл), нихром утас, кобальт шил
  const GX = -1.5, GZ = -1.3; X.add(X.cyl(0.4, 0.45, 0.12, "#374151", { m: 0.6 }), GX, 0, GZ); X.add(X.cyl(0.1, 0.1, 1.3, "#9ca3af", { m: 0.85, r: 0.25 }), GX, 0.12, GZ);
  const fM = new T.MeshBasicMaterial({ color: X.col("#5fb3ff"), transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false });
  const flame = new T.Mesh(new T.ConeGeometry(0.17, 0.95, 18, 1, true), fM); X.add(flame, GX, 1.9, GZ); const fin2 = new T.Mesh(new T.ConeGeometry(0.08, 0.4, 14, 1, true), glow(X, "#5fb3ff", 0.8)); X.add(fin2, GX,
      1.62, GZ);
  X.tag(flame, "Бунзений шатаагчийн дөл (дөлийн сорил)");
  const loop = new T.Group(); loop.add(X.cyl(0.012, 0.012, 1.2, "#a8a29e", { m: 0.9 })); const tip = new T.Mesh(new T.TorusGeometry(0.05, 0.01, 6, 14), X.mat("#a8a29e", { m: 0.9 })); tip.position.y = 1.22; loop.add(tip);
  loop.rotation.z = 0.9; const LREST = [-0.6, 0.05, -0.2]; X.add(loop, ...LREST); X.tag(loop, "Нихром утас (HCl-ээр цэвэрлэсэн)");
  const cog = X.box(0.6, 0.6, 0.03, own(X, "#1e3a8a", { op: 0.55, r: 0.1 })); X.add(cog, GX, 1.4, GZ + 0.9); X.tag(cog, "Кобальт шил (Na-ийн шар гэрлийг шүүнэ)");
  // Fe: стандарт + дээжийн хуруу шил, фотоколориметр
  const RX = 0.9, RZ = 1.7, rk = X.rack(7, { gap: 0.42 }); X.add(rk.g, RX, 0, RZ); X.tag(rk.g, "Fe стандарт 0–8 мг/л ба дээж (+ KSCN)");
  const feT = Array.from({ length: 7 }, (_, q) => { const v = X.vessel("tube", { r: 0.14, h: 1.2, color: "#fdf2e9", op: 0.3, level: 0.55 }); X.add(v.g, RX + rk.slots[q][0], rk.slots[0][1], RZ);
    X.add(X.text(q < 6 ? String(FES[q]) : "Д", { w: 0.17, size: 54, color: q < 6 ? "#1e293b" : "#b91c1c" }), RX + rk.slots[q][0], 0.42, RZ + 0.37); return v; });
  const pho = X.device({ w: 2.2, h: 1.0, d: 1.6, color: "#e9edf3", screen: { w: 1.6, h: 0.45, y: 0.7 }, label: "Фотоколориметр 480 нм", labelY: 0.22 }); X.add(pho.g, 1.2, 0, -1.3); X.tag(pho.g,
      "Фотоколориметр — 480 нм (цэнхэр шүүлтүүр)");
  const TT = titrator(X, { x: 4.3, z: 0.4, cap: 25, ti: "0.0100 М ЭДТА (Na₂H₂Y)", fc: "#f8fafc", bc: "#eef6ff" });
  [["HCl 6М", "#be123c"], ["KSCN", "#7c2d12"], ["Fe 100", "#b45309"], ["NaOH 2М", "#0e7490"], ["Мурексид", "#7e22ce"]].forEach(([n, c], j) => { const b = X.bottle({ h: 0.7, r: 0.22, color: c, label: n }); X.add(b,
      2.6 + j * 0.6, 0, -2.8); X.tag(b, n); });
  X.label("Муфель", [FX, 2.5, FZ]); X.label("Дөлийн сорил", [GX, 2.8, GZ]); X.label("Ca · ЭДТА", [4.3, 7.0, 0.4]);
  const lbA = X.label("", [BX, 1.7, BZ], { cls: "big" });

  /* ---- дүрслэл ---- */
  const g8 = gate(8); let fH = "#5fb3ff", fAmp = 0;
  function visuals() {
    const i = si(), r = lastA(i);
    paint(X, cnt, r ? (r[7] > 0.01 ? mix(S[i].ac, "#1c1917", clamp(r[7] / (S[i].ash / 100 * r[1]) * 2, 0, 0.9)) : S[i].ac) : S[i].c); cont.scale.y = r ? 0.4 : 1;
    gm.emissiveIntensity = clamp((+P.Tf - 350) / 400, 0, 1) * 1.6; fscr.set(`${nf(+P.Tf, 0)} °C`);
    vf.setColor(r ? mix("#f1f5f9", "#f6e7a6", clamp(S[i].Fe / 12, 0, 0.8)) : "#f1f5f9", r ? 0.5 : 0.3); vf.setLevel(r ? 0.75 : 0.1);
    feT.forEach((v, q) => { if (q < 6) { v.setColor(fcal ? mix("#fdf2e9", "#b3261e", clamp(FES[q] / 8, 0, 1) * 0.9) : "#fdf2e9", fcal ? 0.75 : 0.3); return; }
      const fr = fe.filter((f) => f[0] === i).pop(), c = fr ? solC(i, "Fe") * fr[1] / 25 : 0; v.setColor(fr ? mix("#fdf2e9", "#b3261e", clamp(c / 8, 0, 1) * 0.9) : "#fdf2e9", fr ? 0.75 : 0.3); });
    cog.visible = !!P.co;
  }
  function screens() {
    const i = si(), r = lastA(i), [hex, op] = flaskCol(), fr = fe.filter((f) => f[0] === i).pop();
    bal.scr.set(r ? `${nf(r[5], 4)} г` : `${nf(m0[i] + +P.m, 4)} г`); TT.color(hex, op, 1); TT.set(V); TT.fl.setLevel(fl ? 0.4 + Math.min(0.2, V / 100) : 0.1);
    pho.scr.set(fr ? [`A = ${nf(fr[2], 3)}`, "480 нм"] : ["A = —", "480 нм"]);
    lbA.set(r ? `${S[i].s}: үнс ${nf(ashPct(r), 2)} %` : `${S[i].s}: үнслээгүй`);
  }
  function chart() {
    X.bars(null);
    if (P.cv === "fe") { X.chartCfg({ x: "Fe³⁺, мг/л", y: "A₄₈₀", type: "scatter", fit: true, series: [{ n: "Стандарт", c: "#b45309" }, { n: "Дээж", c: "#2563eb" }], xr: [0, 9], yr: [0, 1.1], lines: [] });
      X.plotSet(0, fcal || []); X.plotSet(1, fe.map((r) => { const e = feVal(r); return Number.isFinite(e.C) ? [+e.C.toFixed(3), e.A] : null; }).filter(Boolean)); return; }
    X.chartCfg({ x: "Хүнс", y: "Үнс, г/100 г", type: "line", fit: false, lines: [], yr: null, xr: null });
    X.bars(S.map((s, i) => { const r = lastA(i); return r ? [s.s, +ashPct(r).toFixed(2), r[7] > 0.01 * r[1] * s.ash / 100 ? "#57534e" : "#0891b2"] : null; }).filter(Boolean));
  }

  /* ---- үйлдэл ---- */
  function doAsh() {
    const i = si(), m = +P.m, T = +P.Tf, h = +P.th, des = !!P.des, r = doAshing(i, m, T, h, des);
    ash = ash.filter((a) => a[0] !== i); ash.push(r); fl = null; V = 0;
    crb.position.set(...CREST); K.hop(crb, CF, 2.2, 0.5, () => { gm.emissiveIntensity = 2; }); K.wait(0.5); K.hop(crb, des ? CD : CREST, 2.2, 0.5); if (des) K.hop(crb, CREST, 2.2, 0.4);
    const p = ashPct(r), car = r[7] > 0.01 * S[i].ash / 100 * m, warn = car ? "хар нүүрсний үлдэгдэлтэй — дутуу шатсан" : r[6] > 0.02 ? "хэт өндөр T: K, Na-ийн хлорид дэгдсэн" : !des ?
        "эксикаторгүй — чийг шингээсэн" : "цагаан/саарал үнс";
    X.row([S[i].s, `${nf(T, 0)} °C · ${nf(h, 1)} ц${des ? " · эксикатор" : ""}`, nf(m, 2), `${nf(m0[i], 4)} → ${nf(r[5], 4)}`, nf(p, 2), i === 7 ? "?" : nf(S[i].ash, 2), warn]);
    X.step(0); visuals(); chart();
    X.note(`${S[i].s}: үнслэг ${nf(p, 2)} % — ${warn}; үнсийг 5 мл 6 М HCl-д уусгаж 50 мл болгов`, car || r[6] > 0.02 || !des);
  }
  function doFlame() {
    const i = si(); if (!lastA(i)) return X.note("Эхлээд дээжийг үнсэлж, HCl-д уусгана уу", true);
    const [hex, dom] = flameCol(i, !!P.co); flames = flames.filter((f) => !(f[0] === i && f[1] === (P.co ? 1 : 0))); flames.push([i, P.co ? 1 : 0]); if (flames.length > 20) flames.shift();
    K.hop(loop, [-1.7, 0.4, 1.4], 1.6, 0.35); K.hop(loop, [GX + 0.5, 1.0, GZ], 2.2, 0.4, () => { fH = hex; fAmp = 1; }); K.wait(0.9); K.hop(loop, LREST, 2.2, 0.4, () => { fAmp = 0; });
    X.row([S[i].s, `Дөлийн сорил${P.co ? " (кобальт шил)" : ""}`, "—", "—", "—", "—", dom]); X.step(1); X.note(`${S[i].s}: дөл — ${dom}`);
  }
  function doCal() {
    fcal = FES.map((C, q) => [C, +Math.max(0, Afe(C) + 0.003 * nz(500 + q + nN * 11)).toFixed(4)]); nN++;
    const f = ffit(); X.setParam("cv", "fe"); chart(); visuals(); X.step(2);
    const sb = 0.003, lod = 3 * sb / f.a, loq = 10 * sb / f.a;
    X.note(`Fe стандарт муруй: A = ${nf(f.a, 4)}·C + ${nf(f.b, 3)}, R² = ${nf(f.r2, 4)}; LOD ≈ ${nf(lod, 2)}, LOQ ≈ ${nf(loq, 2)} мг/л`);
  }
  function doFe() {
    const i = si(), r = lastA(i); if (!r) return X.note("Эхлээд дээжийг үнсэлж, HCl-д уусгана уу", true);
    const ali = +P.ali, C = solC(i, "Fe") * ali / 25, A = +Math.max(0, Afe(C) + 0.003 * nz(900 + ++nN)).toFixed(4), rec = [i, ali, A, r[1]];
    fe.push(rec); if (fe.length > 40) fe.shift(); const e = feVal(rec);
    const st = !fcal ? "калибровкгүй" : e.C > 8.4 ? "мужаас дээш — аликвотыг багасга" : e.C < 0.24 ? "LOQ-оос бага — масс/аликвотыг нэм" : "";
    X.row([S[i].s, `Fe (KSCN, ${ali} мл → 25 мл)`, nf(r[1], 2), `A₄₈₀ = ${nf(A, 3)}`, Number.isFinite(e.mg) ? nf(e.mg, 2) + " мг/100 г" : "—", i === 7 ? "?" : nf(S[i].Fe, 2), st]);
    X.step(2); X.setParam("cv", "fe"); chart(); visuals(); X.note(fcal ? `${S[i].s}: Fe ${nf(e.C, 2)} мг/л → ${nf(e.mg, 2)} мг/100 г${st ? " (" + st + ")" : ""}` : "Эхлээд Fe стандарт муруй байгуулна", !fcal || !!st);
  }
  function caPrep() { const i = si(); if (!lastA(i)) { X.note("Эхлээд дээжийг үнсэлж, HCl-д уусгана уу", true); return false; }
    if (!fl || fl.i !== i || fl.pH !== P.cpH) { fl = { i, pH: P.cpH, ve: caVep(i, P.cpH) }; V = 0;
        X.note(`${S[i].s}: 10 мл үнсний уусмал + ${P.cpH === "10" ? "аммиакийн буфер pH 10, ЭХТ-Т" : "2 М NaOH (pH 12.5), мурексид"} → 0.0100 М ЭДТА`); } return true; }
  function addV(dv) { if (!fl && !caPrep()) { hold = false; TT.flow(false); return; } if (V >= 25) { hold = false; TT.flow(false); return X.note("Бюретка (25 мл) дууслаа — массыг багасга", true); } V = Math.min(25,
      V + dv); X.step(3); }
  function record() {
    if (!fl) return X.note("Титрлээгүй байна", true);
    const r = [fl.i, fl.pH, +V.toFixed(2), lastA(fl.i)[1]]; ca.push(r); if (ca.length > 40) ca.shift();
    const v = caVal(r), miss = V < fl.ve - 0.06, ovr = V - fl.ve > 0.25;
    X.row([S[fl.i].s, `Ca (ЭДТА, pH ${fl.pH})`, nf(r[3], 2), `V = ${nf(V, 2)} мл`, `${nf(v, 0)} мг/100 г`, fl.i === 7 ? "?" : nf(S[fl.i].Ca, 0), miss ? "төгсгөлд хүрээгүй" : ovr ? "хэтэрсэн" : fl.pH === "10" ?
        "pH 10: Ca + Mg хамт" : ""]);
    X.note(`${S[fl.i].s}: Ca = ${nf(v, 0)} мг/100 г${fl.pH === "10" ? " (Mg орсон — pH 12.5-д давт)" : ""}`, miss || ovr || fl.pH === "10"); fl = null; V = 0; hold = false; TT.flow(false); X.step(3);
  }
  function summary() {
    const good = S.slice(0, 7).map((s, i) => { const r = lastA(i); return r && Math.abs(ashPct(r) - s.ash) / s.ash <= 0.05 ? 1 : 0; }).reduce((a, b) => a + b, 0);
    const cond = ash.some((r) => r[2] >= 525 && r[2] <= 600 && r[4] && r[7] <= 0.01 * S[r[0]].ash / 100 * r[1]);
    const fl2 = flames.some((f) => f[1] === 0) && flames.some((f) => f[1] === 1), f = ffit();
    const feG = new Set(fe.filter((r) => r[0] < 7).filter((r) => { const e = feVal(r); return e.inR && Math.abs(e.mg - S[r[0]].Fe) / S[r[0]].Fe <= 0.1; }).map((r) => r[0])).size;
    const caG = new Set(ca.filter((r) => r[0] < 7 && r[1] === "12.5").filter((r) => Math.abs(caVal(r) - S[r[0]].Ca) / S[r[0]].Ca <= 0.08).map((r) => r[0])).size;
    const uOk = P.id === S[uB].k;
    const G = grade("Хүнсний үнслэг ба эрдэс бодис", [
      [good / 3, 25, `Үнслэг ±5 % дотор: ${good}/3 хүнс`], [cond, 10, "525–600 °C, тогтмол масс хүртэл (нүүрсгүй), эксикаторт хөргөсөн"],
      [fl2, 10, "Дөлийн сорилыг энгийн ба кобальт шилээр харьцуулсан (Na ↔ K)"], [!!f && f.r2 >= 0.995, 10, `Fe стандарт муруй${f ? ` R² = ${nf(f.r2, 4)}` : " алга"}`],
      [feG / 2, 15, `Fe ±10 % дотор, A мужид: ${feG}/2 хүнс`], [ca.some((r) => r[1] === "12.5"), 5, "Ca-г pH 12.5-д (Mg(OH)₂ тунасан) мурексидээр титрлэсэн"],
      [caG / 2, 10, `Ca ±8 % дотор: ${caG}/2 хүнс`],
      [uOk, 15, `Үл мэдэгдэх X = ${esc((S.find((s) => s.k === P.id) || { n: "—" }).n)} ${uOk ? "✓" : `✗ (жинхэнэ: ${esc(S[uB].n)})`}`],
    ]);
    X.result(G.html); X.step(5);
  }

  const I = {
    title: "Хүнсний үнслэг ба эрдэс бодис: 550 °C-ын үнс, дөлийн сорил, Fe ба Ca",
    goal: "Хүнсийг <b>550 °C-ын муфельд</b> тогтмол масс хүртэл шатааж <b>үнслэг</b> тодорхойлох (дутуу шаталт, хэт өндөр температур, эксикаторын нөлөө); үнсийг HCl-д уусгаж <b>дөлийн сорил</b>оор Na, K, Ca-г " +
        "илрүүлэх; <b>Fe</b>-ийг тиоцианатын колориметрээр (480 нм), <b>Ca</b>-г ЭДТА-аар титрлэж хүнсийг харьцуулах, үл мэдэгдэх хүнсийг таних.",
    kit: ["Муфель зуух 400–750 °C, шаазан тигель, эксикатор (силикагель)", "Аналитик жин 0.1 мг", "6 М HCl, 50 мл хэмжээст колба", "Бунзений шатаагч, нихром утас, кобальт шил",
      "Fe³⁺ стандарт 0–8 мг/л, 1 М KSCN, фотоколориметр 480 нм", "0.0100 М ЭДТА, 2 М NaOH + мурексид (pH 12.5), аммиакийн буфер + ЭХТ-Т (pH 10)", "Хүнс: сүү, бяслаг, шар буурцаг, бууцай, элэг, бүхэл ба цагаан гурил"],
    theory: "<p><b>Үнслэг</b> = (m<sub>тигель+үнс</sub> − m<sub>тигель</sub>)/m<sub>дээж</sub>·100 %. Органик бодис 550 °C-т CO₂, H₂O болж шатаж, эрдэс исэл, карбонат, фосфат, хлорид үлдэнэ. Температур бага/хугацаа " +
        "богино — хар нүүрс үлдэж үнс ихсэнэ; &gt; 600 °C-т KCl, NaCl дэгдэж багасна. Халуун үнс чийг шингээдэг тул <b>эксикаторт</b> хөргөж жинлэнэ; «тогтмол масс» — дараалсан жинлэлтийн зөрүү ≤ 1 мг.</p>" +
      "<p><b>Дөлийн сорил:</b> Na — тод шар (589 нм), K — ягаан нил (766 нм), Ca — тоосгон улаан. Na-ийн шар гэрэл бусдыг дардаг тул K-г <b>кобальт шилээр</b> харна. <b>Fe:</b> Fe³⁺ + SCN⁻ → [Fe(SCN)]²⁺ (улаан, λ ≈ " +
          "480 нм); Ламберт–Бэр, стандарт муруй; LOD = 3s<sub>бланк</sub>/налалт.</p>" +
      "<p><b>Ca:</b> pH 12.5-д Mg²⁺ Mg(OH)₂ болж тунадаг тул ЭДТА зөвхөн Ca²⁺-тэй урвалд орно (мурексид: ягаан → нил ягаан). pH 10-д (ЭХТ-Т) Ca + Mg хамт титрлэгдэнэ. Ca (мг/100 г) = V·c(ЭДТА)·40.08·(50/10)/m·100. " +
          "Хүнсний найрлагын утга ойролцоо; нүүрс шатах хурд, дэгдэлт — сургалтын утга.</p>" +
      "<p><b>Үнсний өнгө:</b> цагаан-саарал — бүрэн шатсан; хар толботой — нүүрс үлдсэн (дахин үнсэлнэ, нэрмэл ус эсвэл HNO₃-аар чийглэж болно); улаавтар хүрэн — Fe₂O₃ (элэг, бууцай, буурцаг).</p>",
    safety: "Муфель зуух 550 °C — <b>урт хавчаар, халуунд тэсвэртэй бээлий</b>; тигелийг халуунаар нь жинд тавихгүй. Шатаахаас өмнө дээжийг хавтан дээр урьдчилан нүүрсжүүлнэ (гал авалцах, цацагдах). 6 М HCl, 2 М " +
        "NaOH идэмхий — <b>хамгаалах шил</b>, HCl-ийг <b>татах шүүгээнд</b>; хүчлийг усанд нэмнэ, эсрэгээр биш. Дөлийн сорилд үс, ханцуйг галаас холдуулна.",
    steps: ["Тигель + дээжийг жинлээд 550 °C-т (≥ 5 ц, тогтмол масс) шатааж эксикаторт хөргөөд жинлэнэ", "Үнсийг HCl-д уусгаад дөлийн сорилыг энгийн ба кобальт шилээр хийнэ",
      "Fe стандарт муруй байгуулж үнсний уусмалын Fe-ийг 480 нм-т хэмжинэ", "Ca-г pH 12.5-д мурексидээр ЭДТА-аар титрлэнэ (pH 10-тай харьцуул)",
      "Хүнсний үнс, Fe, Ca-г лавлах утгатай харьцуулна", "Үл мэдэгдэх хүнсийг таньж дүгнэнэ"],
    params: [
      { k: "smp", n: "Хүнс", opts: S.map((s, i) => [s.k, `${i + 1}. ${s.n}`]), v: "cheese" },
      { k: "m", n: "Дээжийн масс", u: "г", min: 1, max: 20, step: 0.5, v: 5 },
      { k: "Tf", n: "Муфелийн температур", u: "°C", min: 400, max: 750, step: 25, v: 550 },
      { k: "th", n: "Шатаах хугацаа", u: "ц", min: 0.5, max: 8, step: 0.5, v: 2 },
      { k: "des", n: "Эксикаторт хөргөх", bool: true, v: true },
      { k: "co", n: "Кобальт шилээр харах", bool: true, v: false },
      { k: "ali", n: "Fe: үнсний уусмалын аликвот (→ 25 мл)", u: "мл", min: 1, max: 20, step: 1, v: 5 },
      { k: "cpH", n: "Ca титрлэлтийн орчин", opts: [["12.5", "pH 12.5 — NaOH, мурексид (зөвхөн Ca)"], ["10", "pH 10 — буфер, ЭХТ-Т (Ca + Mg)"]], v: "12.5" },
      { k: "cv", n: "График", opts: [["ash", "Үнслэг"], ["fe", "Fe стандарт муруй"]], v: "ash" },
      { k: "id", n: "Үл мэдэгдэх X нь (таамаг)", opts: S.slice(0, 7).map((s) => [s.k, s.n]), v: "cheese" },
    ],
    actions: [{ k: "ash", n: "Үнслэх (жинлэх → шатаах → жинлэх)", icon: "fire", pri: true }, { k: "flame", n: "Дөлийн сорил", icon: "zap" }, { k: "cal", n: "Fe стандарт муруй", icon: "plus" },
      { k: "fe", n: "Fe хэмжих (480 нм)", icon: "eye" }, { k: "tit", n: "ЭДТА-аар титрлэх (дарж байх)", icon: "drop", hold: true }, { k: "drop", n: "1 дусал", icon: "plus" }, { k: "rec", n: "Төгсгөл бүртгэх",
          icon: "rec" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Хүнс", y: "Үнс, г/100 г" },
    cols: ["Хүнс", "Арга / нөхцөл", "m, г", "Хэмжилт", "Үр дүн", "Лавлах", "Тайлбар"],
    view: { pos: [-0.4, 11.6, 14.4], target: [-0.4, 1.6, -0.6] },
    reset() { K.flush(); reseed(newSeed()); ash = []; fcal = null; fe = []; ca = []; flames = []; fl = null; V = 0; hold = false; nN = 0; fAmp = 0; crb.position.set(...CREST); loop.position.set(...LREST); TT.flow(false);
      X.clearRows(); X.result(null); visuals(); screens(); chart(); },
    onParam(k) { if (k === "cv") chart(); if ((k === "smp" || k === "cpH") && fl) { fl = null; V = 0; } visuals(); screens(); },
    onAction(k, down) {
      if (k === "tit") { hold = down !== false && (!!fl || caPrep()); TT.flow(hold); return; }
      if (down === false) return;
      if (k === "ash") doAsh(); else if (k === "flame") doFlame(); else if (k === "cal") doCal(); else if (k === "fe") doFe();
      else if (k === "drop") { addV(0.05); if (fl) TT.drip(); } else if (k === "rec") record(); else if (k === "chk") summary();
      screens();
    },
    tick(dt, t) {
      dt = clamp(fin(dt), 0, 0.05); K.run(dt); TT.tick(dt); if (hold) addV(1.2 * dt);
      const amp = fAmp > 0 ? 1 : 0.55; paint(X, fM, fAmp > 0 ? fH : "#5fb3ff"); fM.opacity = 0.45 + 0.25 * amp; flame.scale.set(1, 0.95 + 0.06 * Math.sin(fin(t) * 23) * amp, 1);
      if (g8(dt) || hold) screens();
    },
    read() {
      const i = si(), r = lastA(i), fr = fe.filter((f) => f[0] === i).pop(), e = fr ? feVal(fr) : null, cr = ca.filter((c) => c[0] === i).pop(), [, , nm] = flaskCol();
      return [["Хүнс", S[i].s], ["Үнслэг", r ? nf(ashPct(r), 2) : "—", "%"], ["Fe", e && Number.isFinite(e.mg) ? nf(e.mg, 2) : "—", "мг/100 г"], ["Ca", cr ? nf(caVal(cr), 0) : "—", "мг/100 г"],
        ["Үнсний өнгө", r ? ashCol(r) : "—"], ["Бюретка V", nf(V, 2), "мл"], ["Колба", nm], ["Муфель", `${nf(+P.Tf, 0)} °C · ${nf(+P.th, 1)} ц`]];
    },
    busy: () => K.busy() || hold,
    snap: () => ({ seed, nN, V: +V.toFixed(4), fl: fl ? [fl.i, fl.pH, +fl.ve.toFixed(4)] : 0, ash: ash.map((a) => a.slice()), fcal, fe: fe.map((f) => f.slice()), ca: ca.map((c) => c.slice()),
        flames: flames.map((f) => f.slice()) }),
    load(s) {
      if (!s || typeof s !== "object") return; K.flush(); reseed(num(s.seed, 1, 4294967295, seed)); nN = num(s.nN, 0, 1e6, 0) | 0; V = num(s.V, 0, 25, 0); hold = false; TT.flow(false);
      const ix = (v) => num(v, 0, 7, 0) | 0, ph = (v) => oneOf(String(v), ["12.5", "10"], "12.5");
      fl = Array.isArray(s.fl) ? { i: ix(s.fl[0]), pH: ph(s.fl[1]), ve: num(s.fl[2], 0, 100, 0) } : null;
      ash = []; (Array.isArray(s.ash) ? s.ash.slice(-8) : []).filter(Array.isArray).forEach((a) => { const i = ix(a[0]); ash = ash.filter((q) => q[0] !== i);
        ash.push([i, num(a[1], 1, 20, 5), num(a[2], 400, 750, 550), num(a[3], 0.5, 8, 2), a[4] ? 1 : 0, num(a[5], 0, 100, m0[i]), num(a[6], 0, 1, 0), num(a[7], 0, 5, 0)]); });
      fcal = Array.isArray(s.fcal) && s.fcal.length >= 3 ? s.fcal.slice(0, 6).map((p) => [num(p?.[0], 0, 10, 0), num(p?.[1], 0, 3, 0)]) : null;
      fe = (Array.isArray(s.fe) ? s.fe.slice(-40) : []).filter(Array.isArray).map((f) => [ix(f[0]), num(f[1], 1, 20, 5), num(f[2], 0, 3, 0), num(f[3], 1, 20, 5)]);
      ca = (Array.isArray(s.ca) ? s.ca.slice(-40) : []).filter(Array.isArray).map((c) => [ix(c[0]), ph(c[1]), num(c[2], 0, 25, 0), num(c[3], 1, 20, 5)]);
      flames = (Array.isArray(s.flames) ? s.flames.slice(-20) : []).filter(Array.isArray).map((f) => [ix(f[0]), f[1] ? 1 : 0]);
      crb.position.set(...CREST); loop.position.set(...LREST); fAmp = 0; visuals(); screens(); chart();
    },
    dispose() {},
  };
  return I;
};

/* ======================= color — хүнсний пигмент: хандлалт, спектр, антоцианы pH, халаалт ======================= */
M.color = (X) => {
  const P = X.p, K = anim();
  // 1 мг/л-ийн шингээлт (1 см): хлорофилл a/b — Арноны тэгшитгэлтэй нийцүүлсэн (80 % ацетон), каротин A¹% 2592 (450 нм), ликопин 3450 (472), антоциан ε 26900 (C3G),
  // бетанин A¹% 1120 (538) — спектрийн хэлбэр Гауссын загвар (сургалтын спектр)
  const PG = ["chla", "chlb", "pheo", "car", "lyc", "ant", "bet"];
  const SPEC = {
    chla: (w) => 0.0823 * (gp(w, 663, 10) + 0.1 * gp(w, 615, 15)) + 0.105 * gp(w, 430, 14),
    chlb: (w) => 0.0456 * gp(w, 645, 10) + 0.128 * gp(w, 457, 12),
    pheo: (w) => 0.07 * gp(w, 667, 10) + 0.11 * gp(w, 409, 13) + 0.012 * gp(w, 535, 14) + 0.008 * gp(w, 505, 12),
    car: (w) => 0.22 * (0.7 * gp(w, 425, 12) + gp(w, 450, 12) + 0.85 * gp(w, 478, 12)),
    lyc: (w) => 0.345 * (0.75 * gp(w, 446, 11) + gp(w, 472, 11) + 0.9 * gp(w, 503, 11)),
    ant: (w, pH) => { const Fl = 1 / (1 + 10 ** (pH - 2.7)), q = 0.32 * gp(pH, 7.2, 1.0), b = 0.38 * sig((pH - 8.3) / 0.5) * (1 - sig((pH - 11.3) / 0.4)), y = 0.45 * sig((pH - 10.5) / 0.5);
      return 0.0599 * (Fl * gp(w, 520, 36) + q * gp(w, 560 + clamp((pH - 6) * 3, 0, 12), 40) + b * gp(w, 600, 42) + y * gp(w, 410, 40)); },
    bet: (w, pH) => { const st = 1 - 0.85 * sig((pH - 9.3) / 0.5) - 0.25 * sig((2.6 - pH) / 0.4), yl = 0.6 * sig((pH - 9.3) / 0.5);
      return 0.112 * st * (gp(w, pH < 3 ? 535 : 538, 33) + 0.12 * gp(w, 470, 40)) + 0.11 * yl * gp(w, 424, 30); },
  };
  // мг/г шинэ жинд (ойролцоо, сургалтын)
  const S = [
    { k: "spin", n: "Бууцай (навч)", s: "Бууцай", z: { chla: 0.95, chlb: 0.32, car: 0.2 }, t: "chl", c: "#2f6b2a" },
    { k: "carrot", n: "Лууван", s: "Лууван", z: { car: 0.09 }, t: "car", c: "#ee7f1b" },
    { k: "seab", n: "Чацаргана (жимс)", s: "Чацаргана", z: { car: 0.25 }, t: "car", c: "#f59e0b" },
    { k: "tom", n: "Улаан лооль", s: "Улаан лооль", z: { lyc: 0.045, car: 0.005 }, t: "lyc", c: "#d62828" },
    { k: "rcab", n: "Улаан байцаа", s: "Улаан байцаа", z: { ant: 0.32 }, t: "ant", c: "#6b2a7a" },
    { k: "blue", n: "Нэрс (жимс)", s: "Нэрс", z: { ant: 1.6 }, t: "ant", c: "#2e2a6b" },
    { k: "beet", n: "Улаан манжин", s: "Манжин", z: { bet: 0.45 }, t: "bet", c: "#8b1538" },
    { k: "unk", n: "Үл мэдэгдэх ханд X", s: "Ханд X", z: {}, t: "", c: "#64748b" },
  ];
  const SOLV = [["ac", "80 % ацетон"], ["et", "96 % этанол"], ["hx", "Гексан"], ["aq", "Хүчиллэг 70 % этанол (0.1 % HCl)"], ["w", "Нэрмэл ус"]];
  const EFF = { ac: { chl: 0.95, car: 0.9, lyc: 0.55, ant: 0.15, bet: 0.02 }, et: { chl: 0.9, car: 0.75, lyc: 0.3, ant: 0.55, bet: 0.1 }, hx: { chl: 0.25, car: 0.95, lyc: 0.9, ant: 0, bet: 0 },
    aq: { chl: 0.4, car: 0.15, lyc: 0.05, ant: 0.95, bet: 0.6 }, w: { chl: 0.02, car: 0.01, lyc: 0, ant: 0.6, bet: 0.95 } };
  const grp = (p) => p === "chla" || p === "chlb" || p === "pheo" ? "chl" : p;
  const TY = [["chl", "Хлорофилл (+каротиноид) — Арнон"], ["car", "Каротин — A₄₅₀"], ["lyc", "Ликопин — A₄₇₂"], ["ant", "Антоциан — pH дифференциал"], ["bet", "Беталайн (бетанин) — A₅₃₈"]];
  const SK = S.map((s) => s.k), VK = SOLV.map((v) => v[0]), TK = TY.map((t) => t[0]), si = () => Math.max(0, SK.indexOf(P.smp)), PHS = [1, 3, 4.5, 7, 9, 11];
  const typN = (k) => (TY.find((t) => t[0] === k) || ["", "—"])[1].split(" — ")[0];

  /* ---- загвар ---- */
  let seed = 1, uB = 0, ext = S.map(() => null), scans = [], phser = [], heats = [], ids = S.map(() => ""), quants = [], nN = 0;
  function reseed(s) { seed = (s >>> 0) || 1; const R = rng(seed); uB = R.i(7); S[7].z = { ...S[uB].z }; S[7].t = S[uB].t; S[7].c = S[uB].c; for (const k in S[7].z) S[7].z[k] *= R.u(0.85, 1.15); }
  reseed(1);
  const phEff = (sv) => sv === "ac" || sv === "hx" ? 6 : +P.pH;
  function extract(i, sv) { // ханд: 1 г / 10 мл → мг/л
    const z = S[i].z, e = EFF[sv], o = {}; PG.forEach((p) => { o[p] = (z[p] || 0) * 100 * e[grp(p)]; });
    if (sv === "aq") { const f = 0.8; o.pheo += (o.chla + o.chlb) * f * 0.9; o.chla *= 1 - f; o.chlb *= 1 - f; } // хүчиллэг уусгагчид Mg²⁺ алдана
    return { sv, c: o, h: 0 };
  }
  const Aof = (c, w, pH, D) => 0.005 + PG.reduce((a, p) => a + (c[p] ? c[p] * SPEC[p](w, pH) : 0), 0) / D;
  const colOf = (c, pH, D) => solColor((w) => Aof(c, w, pH, D) * 1.0);
  function peak(c, pH, D) { let bw = 400, bA = -1; for (let w = 400; w <= 720; w += 1) { const a = Aof(c, w, pH, D); if (a > bA) { bA = a; bw = w; } } return [bw, bA]; }
  const nzz = (k) => rng((seed ^ Math.imul(k + 3, 3266489917)) >>> 0).g();

  /* ---- 3D ---- */
  const FZ = -2.7, fxp = (i) => -6.0 + i * 1.3;
  const foods = []; const dot = new T.SphereGeometry(1, 12, 8);
  S.forEach((s, i) => { let o;
    if (s.k === "spin") { o = new T.Group(); for (let q = 0; q < 3; q++) { const l = new T.Mesh(dot, X.mat("#2f6b2a", { r: 0.6 })); l.scale.set(0.42, 0.05, 0.22); l.position.set(0, 0.06 + q * 0.04, 0);
        l.rotation.y = q * 1.1; o.add(l); } }
    else if (s.k === "carrot") { o = new T.Mesh(new T.ConeGeometry(0.14, 0.9, 14), X.mat("#ee7f1b", { r: 0.7 })); o.rotation.z = Math.PI / 2; o.position.y = 0.14; const w = new T.Group(); w.add(o); o = w; }
    else if (s.k === "seab" || s.k === "blue") { o = new T.Group(); const R = rng(i + 11); for (let q = 0; q < 9; q++) { const b = new T.Mesh(dot, X.mat(s.c, { r: 0.4 })); b.scale.setScalar(s.k === "blue" ? 0.09 :
        0.07); b.position.set(R.u(-0.25, 0.25), 0.08 + R() * 0.12, R.u(-0.2, 0.2)); o.add(b); } }
    else if (s.k === "unk") { o = X.bottle({ h: 0.7, r: 0.24, color: "#64748b", label: "X ?" }); }
    else { o = new T.Mesh(dot, X.mat(s.c, { r: 0.5 })); o.scale.setScalar(s.k === "rcab" ? 0.36 : 0.28); o.position.y = s.k === "rcab" ? 0.34 : 0.27; const w = new T.Group(); w.add(o); o = w; }
    X.add(o, fxp(i), 0, FZ); X.tag(o, `${s.n} — дарж сонгох`, () => { X.setParam("smp", s.k); I.onParam("smp"); }); foods.push(o); });
  const sel = marker(X);
  const mor = X.lathe([[0, 0], [0.5, 0], [0.62, 0.2], [0.66, 0.42], [0.58, 0.42], [0.5, 0.22], [0, 0.18]], "#f1f5f9"); X.add(mor, -5.6, 0, 0.9); X.tag(mor, "Шаазан уур, нүдүүр — элс + уусгагчтай нунтаглах");
  const pst = X.cyl(0.07, 0.12, 0.9, "#e2e8f0"); pst.rotation.z = 0.5; X.add(pst, -5.4, 0.25, 0.9); const morM = own(X, "#64748b", { r: 0.8 }), morC = X.cyl(0.44, 0.38, 0.06, morM); X.add(morC, -5.6, 0.2, 0.9);
  const RX = -2.9, RZ = 1.5, rk = X.rack(8, { gap: 0.5 }); X.add(rk.g, RX, 0, RZ); X.tag(rk.g, "Хандны хуруу шил (центрифугдсэн, 1 г / 10 мл)");
  const extT = S.map((s, i) => { const v = X.vessel("tube", { r: 0.16, h: 1.3, color: "#f8fafc", op: 0.2, level: 0.55 }); X.add(v.g, RX + rk.slots[i][0], rk.slots[0][1], RZ);
    X.add(X.text(i === 7 ? "X" : String(i + 1), { w: 0.18, size: 56, color: "#1e293b" }), RX + rk.slots[i][0], 0.42, RZ + 0.37); return v; });
  const PX = 1.5, PZ = 1.7, rk2 = X.rack(6, { gap: 0.5 }); X.add(rk2.g, PX, 0, PZ); X.tag(rk2.g, "pH-ийн цуваа: буфер pH 1, 3, 4.5, 7, 9, 11");
  const phT = PHS.map((p, q) => { const v = X.vessel("tube", { r: 0.16, h: 1.3, color: "#f8fafc", op: 0.2, level: 0.55 }); X.add(v.g, PX + rk2.slots[q][0], rk2.slots[0][1], PZ);
    X.add(X.text(String(p), { w: p === 4.5 ? 0.3 : 0.18, size: 56, color: "#1e293b" }), PX + rk2.slots[q][0], 0.42, PZ + 0.37); return v; });
  const sp = X.device({ w: 2.4, h: 1.0, d: 1.7, color: "#e9edf3", screen: { w: 1.7, h: 0.45, y: 0.7 }, label: "Спектрофотометр 380–750 нм", labelY: 0.22 }); X.add(sp.g, 0.6, 0, -0.9); X.tag(sp.g,
      "Скан хийдэг спектрофотометр (1 см кювет)");
  const cuvM = own(X, "#f8fafc", { op: 0.7 }), cuv = X.box(0.18, 0.5, 0.18, cuvM); X.add(cuv, 1.3, 1.0, -1.2); X.tag(cuv, "Кювет (шингэрүүлсэн ханд)");
  const mon = X.monitor({ w: 3.6, h: 2.2 }); X.add(mon.g, 4.4, 0, -1.3, -0.35); X.tag(mon.g, "Шингээлтийн спектр (дарж томруулах)");
  const HX = -0.9, HZ = 0.6, hp = X.hotplate({ color: "#f8fafc" }); hp.g.scale.setScalar(0.7); X.add(hp.g, HX, 0, HZ); X.tag(hp.g, "Усан халаагуур — пигментийн дулааны тогтвортой байдал");
  const wb = X.vessel("beaker", { r: 0.62, h: 1.0, color: "#d6ebfb", op: 0.3, level: 0.6 }); X.add(wb.g, HX, hp.topY * 0.7, HZ); const hb = X.bubbles({ parent: wb.g, r: 0.45, y0: 0.1, y1: () => wb.y, size: 0.03,
      n: isLow() ? 10 : 24 });
  SOLV.forEach(([k, n], j) => { const b = X.bottle({ h: 0.75, r: 0.23, color: ["#94a3b8", "#cbd5e1", "#e2e8f0", "#be123c", "#bfdbfe"][j], label: n.split(" ")[0] === "Хүчиллэг" ? "HCl-EtOH" : n.split(" (")[0] });
      X.add(b, -6.6 + j * 0.62, 0, -0.9); X.tag(b, n); });
  X.label("Ханд", [RX, 2.2, RZ]); X.label("pH-ийн цуваа", [PX, 2.2, PZ]); X.label("Хүнс", [-1.5, 1.0, FZ]);
  const lbS = X.label("", [0.6, 2.5, -0.9], { cls: "big" });

  /* ---- спектрийн дэлгэц ---- */
  let scanP = 1, drawn = -1;
  function drawMon() {
    const c = mon.ctx, W = mon.W, H = mon.H, x0 = 90, y0 = 70, w = W - 130, h = H - 170, sc = scans[scans.length - 1], px = (l) => x0 + (l - 380) / 370 * w;
    c.fillStyle = "#0b1220"; c.fillRect(0, 0, W, H);
    for (let l = 380; l < 750; l += 2) { c.fillStyle = wl2hex(l); c.fillRect(px(l), y0 + h + 6, w / 185 + 1, 14); }
    c.strokeStyle = "#1e293b"; c.lineWidth = 2; for (let l = 400; l <= 750; l += 50) { c.beginPath(); c.moveTo(px(l), y0); c.lineTo(px(l), y0 + h); c.stroke(); txt(c, String(l), px(l), y0 + h + 44, { a: "center",
        f: F(22), c: "#94a3b8" }); }
    c.strokeStyle = "#475569"; c.strokeRect(x0, y0, w, h); txt(c, "λ, нм", x0 + w / 2, H - 22, { a: "center", f: F(22, 700), c: "#cbd5e1" });
    if (!sc) { txt(c, "Спектр — «Скан хийх»", 40, 36, { f: F(30, 800), c: "#e2e8f0" }); mon.refresh(); return; }
    const cc = scanC(sc), pH = sc[3], D = sc[2], mx = Math.max(0.2, ...Array.from({ length: 75 }, (_, q) => Aof(cc, 380 + q * 5, pH, D))) * 1.1, py = (a) => y0 + h - clamp(a / mx, 0, 1) * h;
    for (let q = 0; q <= 4; q++) { const a = mx * q / 4; txt(c, nf(a, 2), x0 - 10, py(a), { a: "right", f: F(20), c: "#94a3b8" }); }
    const prev = scans.length > 1 && scans[scans.length - 2][0] === sc[0] ? scans[scans.length - 2] : null;
    if (prev) { const pc = scanC(prev); c.strokeStyle = "#64748b"; c.setLineDash([8, 6]); c.lineWidth = 2.5; c.beginPath(); for (let l = 380; l <= 750; l += 2) { const y = py(Aof(pc, l, prev[3], prev[2])); l === 380 ?
        c.moveTo(px(l), y) : c.lineTo(px(l), y); } c.stroke(); c.setLineDash([]); }
    const lEnd = 380 + 370 * scanP; c.strokeStyle = "#fbbf24"; c.lineWidth = 4; c.beginPath(); for (let l = 380; l <= lEnd; l += 2) { const y = py(Aof(cc, l, pH, D)); l === 380 ? c.moveTo(px(l), y) : c.lineTo(px(l),
        y); } c.stroke();
    const [pw, pa] = peak(cc, pH, D); if (scanP >= 1) { c.strokeStyle = "#f87171"; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(px(pw), y0); c.lineTo(px(pw), y0 + h); c.stroke(); c.setLineDash([]); }
    txt(c, `${S[sc[0]].s} · ${SOLV[VK.indexOf(sc[1])]?.[1] || ""} · D = ${D}${sc[1] === "ac" || sc[1] === "hx" ? "" : ` · pH ${nf(pH, 1)}`}`, 30, 34, { f: F(28, 800), c: "#e2e8f0" });
    if (scanP >= 1) txt(c, `λmax ${pw} нм · A ${nf(pa, 3)}${prev ? " · тасархай — өмнөх" : ""}`, W - 30, 34, { a: "right", f: F(26, 800), c: "#fbbf24" });
    mon.refresh();
  }
  const scanC = (sc) => { const o = {}; PG.forEach((p, q) => { o[p] = sc[4 + q]; }); return o; };

  /* ---- дүрслэл ---- */
  const g8 = gate(8);
  function visuals() {
    const i = si(); sel.position.set(fxp(i), 1.0, FZ);
    extT.forEach((v, q) => { const e = ext[q]; v.setColor(e ? colOf(e.c, phEff(e.sv), 6) : "#f8fafc", e ? 0.82 : 0.2); });
    const ps = phser.filter((p) => p[0] === i).pop(); phT.forEach((v, q) => { v.setColor(ps ? colOf(scanC(ps), PHS[q], ps[2] || 6) : "#f8fafc", ps ? 0.82 : 0.2); });
    const sc = scans[scans.length - 1]; paint(X, cuvM, sc ? colOf(scanC(sc), sc[3], sc[2]) : "#f8fafc"); paint(X, morM, ext[i] ? S[i].c : "#94a3b8");
  }
  function screens() {
    const i = si(), sc = [...scans].reverse().find((s) => s[0] === i), e = ext[i];
    if (sc) { const [w, a] = peak(scanC(sc), sc[3], sc[2]); sp.scr.set([`λmax ${w} нм`, `A ${nf(a, 3)}`]); } else sp.scr.set(["λ —", "A —"]);
    lbS.set(`${S[i].s}: ${e ? SOLV[VK.indexOf(e.sv)][1] : "хандлаагүй"}${ids[i] ? " · " + typN(ids[i]) : ""}`);
  }

  /* ---- үйлдэл ---- */
  function doExt() {
    const i = si(), sv = oneOf(P.solv, VK, "ac"); ext[i] = extract(i, sv); X.step(0);
    K.hop(pst, [-5.6, 0.5, 0.9], 1.2, 0.25); K.hop(pst, [-5.4, 0.25, 0.9], 1.2, 0.25); K.hop(pst, [-5.7, 0.4, 0.95], 1.2, 0.25); K.hop(pst, [-5.4, 0.25, 0.9], 1.2, 0.25);
    const c = ext[i].c, tot = PG.reduce((a, p) => a + c[p], 0), z = S[i].z, ztot = PG.reduce((a, p) => a + (z[p] || 0) * 100, 0), y = ztot > 0 ? tot / ztot : 0;
    X.row([S[i].s, `Хандлах: ${SOLV[VK.indexOf(sv)][1]}`, "—", "—", "—", `гарц ${nf(y * 100, 0)} %`, y < 0.4 ? "уусгагч тохирохгүй — пигмент бага шилжсэн" : sv === "aq" && (z.chla || 0) > 0 ?
        "хүчилд хлорофилл → феофитин" : "өнгөт ханд"]);
    X.note(`${S[i].s}: ${SOLV[VK.indexOf(sv)][1]}-оор хандлав — пигментийн гарц ≈ ${nf(y * 100, 0)} %${y < 0.4 ? " (туйлшрал тохирохгүй)" : ""}`, y < 0.4); visuals(); screens();
  }
  function doScan() {
    const i = si(), e = ext[i]; if (!e) return X.note("Эхлээд хүнсийг хандлана уу", true);
    const D = +P.D, pH = phEff(e.sv), c = e.c, row = [i, e.sv, D, pH, ...PG.map((p) => +(c[p] * (1 + 0.004 * nzz(++nN))).toFixed(4)), e.h ? 1 : 0];
    scans.push(row); if (scans.length > 10) scans.shift(); scanP = 0; X.step(1);
    const [w, a] = peak(scanC(row), pH, D), ok = a >= 0.2 && a <= 1.2;
    X.row([S[i].s, `Спектр (D = ${D}${e.sv === "ac" || e.sv === "hx" ? "" : `, pH ${nf(pH, 1)}`})`, `${w} нм`, nf(a, 3), nf(Aof(scanC(row), 663, pH, D), 3), "—", ok ? "A мужид" : a > 1.2 ? "хэт их — шингэрүүл" :
        "бага — D-г бууруул"]);
    X.plotSet(0, Array.from({ length: 93 }, (_, q) => { const l = 380 + q * 4; return [l, +Aof(scanC(row), l, pH, D).toFixed(4)]; }));
    const pv = scans.length > 1 && scans[scans.length - 2][0] === i ? scans[scans.length - 2] : null;
    X.plotSet(1, pv ? Array.from({ length: 93 }, (_, q) => { const l = 380 + q * 4; return [l, +Aof(scanC(pv), l, pv[3], pv[2]).toFixed(4)]; }) : []);
    X.note(`${S[i].s}: λmax = ${w} нм, A = ${nf(a, 3)}${ok ? "" : " — шингэрүүлэлтийг өөрчил"}`, !ok); visuals(); screens();
  }
  function doPh() {
    const i = si(), e = ext[i]; if (!e) return X.note("Эхлээд хүнсийг хандлана уу", true);
    const row = [i, e.sv, 6, 0, ...PG.map((p) => +e.c[p].toFixed(4)), 0]; phser.push(row); if (phser.length > 8) phser.shift(); X.step(2);
    const nm = (p) => { const h = colOf(e.c, p, 6), [r, g, b] = h2r(h); return r > 180 && g < 120 && b < 140 ? "улаан" : r > 150 && b > 140 && g < 120 ? "ягаан" : b > 140 && r < 130 && g < 150 ? "хөх" : g > 150 &&
        r < 150 ? "ногоон" : r > 170 && g > 150 && b < 130 ? "шар" : r > 140 && b > 120 ? "нил ягаан" : g > r && g > b ? "ногоовтор" : r > 200 && g > 200 && b > 200 ? "өнгөгүй" : "бор шаргал"; };
    const obs = PHS.map((p) => `${p}: ${nm(p)}`).join(", "); X.row([S[i].s, "pH-ийн цуваа (1 … 11)", "—", "—", "—", "—", obs]); X.note(`${S[i].s}: ${obs}`); visuals();
  }
  function doHeat() {
    const i = si(), e = ext[i]; if (!e) return X.note("Эхлээд хүнсийг хандлана уу", true);
    const Tc = +P.hT, t = +P.ht, pH = phEff(e.sv), Tk = Tc + 273.15, c = e.c, before = PG.reduce((a, p) => a + c[p], 0);
    const kA = 0.010 * Math.exp(9020 * (1 / 363 - 1 / Tk)) * (1 + 2 * sig((pH - 5) / 0.8)), kB = 0.05 * Math.exp(9622 * (1 / 363 - 1 / Tk)) * (1 + 0.5 * sig((pH - 6) / 0.7));
    const kP = 0.035 * 10 ** (0.6 * (6.5 - pH)) * Math.exp(7818 * (1 / 373 - 1 / Tk)), kC = 0.002 * Math.exp(6000 * (1 / 373 - 1 / Tk));
    const fA = Math.exp(-kA * t), fB = Math.exp(-kB * t), fP = Math.exp(-kP * t), fC = Math.exp(-kC * t);
    const conv = (c.chla + c.chlb) * (1 - fP); c.pheo += conv * 0.9; c.chla *= fP; c.chlb *= fP; c.ant *= fA; c.bet *= fB; c.car *= fC; c.lyc *= Math.sqrt(fC);
    heats.push([i, Tc, t, +pH.toFixed(2)]); if (heats.length > 20) heats.shift(); e.h = 1; X.step(3); hb.set(1); K.wait(1.0, () => hb.set(0));
    const main = S[i].t || S[uB].t, ret = main === "ant" ? fA : main === "bet" ? fB : main === "chl" ? fP : fC;
    X.row([S[i].s, `Халаалт ${nf(Tc, 0)} °C · ${nf(t, 0)} мин${e.sv === "ac" || e.sv === "hx" ? "" : ` · pH ${nf(pH, 1)}`}`, "—", "—", "—", `үлдсэн ${nf(ret * 100, 0)} %`, main === "chl" ?
        "хлорофилл → феофитин (чидун бор)" : main === "ant" ? "антоциан задарч цайрна" : main === "bet" ? "бетанин задарна (шаргал)" : "каротиноид тогтвортой"]);
    X.note(`${S[i].s}: ${nf(Tc, 0)} °C, ${nf(t, 0)} мин — гол пигментийн ${nf(ret * 100, 0)} % үлдлээ (өмнөх нийт ${nf(before, 1)} мг/л); дахин скан хийж харьцуул`); visuals();
  }
  function doId() {
    const i = si(), e = ext[i], g = oneOf(P.pig, TK, "chl"); ids[i] = g; X.step(4);
    const sc = [...scans].reverse().find((s) => s[0] === i); if (!sc) { X.note(`${S[i].s} → «${typN(g)}» гэж бүртгэлээ (тоон тооцоонд скан хэрэгтэй)`); return screens(); }
    const c = scanC(sc), D = sc[2], pH = sc[3]; let val = NaN, ref = NaN, how = "";
    if (g === "chl") { const a6 = Aof(c, 663, pH, D) * D, a4 = Aof(c, 645, pH, D) * D, a7 = Aof(c, 470, pH, D) * D, ca = 12.7 * a6 - 2.69 * a4, cb = 22.9 * a4 - 4.68 * a6;
      val = (ca + cb) / 100; ref = (c.chla + c.chlb) / 100; how = `Арнон: Ca = 12.7A₆₆₃ − 2.69A₆₄₅, Cb = 22.9A₆₄₅ − 4.68A₆₆₃ (каротиноид ≈ ${nf((1000 * a7 - 1.82 * ca - 85.02 * cb) / 198 / 100, 3)} мг/г)`; }
    else if (g === "car") { val = Aof(c, 450, pH, D) * D / 0.2592 / 1000 * 10; ref = (c.car + c.lyc) / 100; how = "C = A₄₅₀·D/A¹%(2592)"; }
    else if (g === "lyc") { val = Aof(c, 472, pH, D) * D / 0.345 / 100; ref = (c.lyc + c.car) / 100; how = "C = A₄₇₂·D/A¹%(3450)"; }
    else if (g === "ant") { const A = (Aof(c, 520, 1, D) - Aof(c, 700, 1, D)) - (Aof(c, 520, 4.5, D) - Aof(c, 700, 4.5, D)); val = A * 449.2 * D * 1000 / 26900 / 100; ref = c.ant / 100;
        how = "pH дифференциал: A = (A₅₂₀ − A₇₀₀)pH1 − (A₅₂₀ − A₇₀₀)pH4.5, ε = 26900, M = 449.2"; }
    else { val = Aof(c, 538, Math.min(pH, 6), D) * D / 0.112 / 100; ref = c.bet / 100; how = "C = A₅₃₈·D/A¹%(1120)"; }
    quants.push([i, g, +fin(val).toFixed(4), +fin(ref).toFixed(4)]); if (quants.length > 20) quants.shift();
    const err = ref > 1e-6 ? (val - ref) / ref * 100 : NaN, ok = S[i].t ? g === S[i].t || (g === "car" && S[i].t === "lyc") : null;
    X.row([S[i].s, `Таних: ${typN(g)}`, "—", "—", "—", `${nf(val, 3)} мг/г`, `${how}${Number.isFinite(err) ? ` · хандтай харьцуулахад ${err >= 0 ? "+" : "−"}${nf(Math.abs(err), 1)} %` : ""}`]);
    X.note(`${S[i].s} → ${typN(g)}: ${nf(val, 3)} мг/г${ok === false ? " — спектр, pH-ийн цуваатай нийцэхгүй байна" : ""}`, ok === false); screens();
  }
  function summary() {
    const pol = (sv, t) => (t === "ant" || t === "bet") ? sv === "aq" || sv === "w" : sv === "ac" || sv === "hx" || sv === "et";
    const solOk = S.slice(0, 7).filter((s, i) => ext[i] && pol(ext[i].sv, s.t)).length, sc = new Set(scans.map((s) => s[0])).size;
    const inR = scans.filter((s) => { const a = peak(scanC(s), s[3], s[2])[1]; return a >= 0.2 && a <= 1.2; }).length;
    const phA = phser.some((p) => S[p[0]].t === "ant" && p[9] > 0.5), phB = phser.some((p) => S[p[0]].t === "bet" && p[10] > 0.5);
    const hOk = heats.some((h) => scans.some((s) => s[0] === h[0] && s[11]) && scans.some((s) => s[0] === h[0] && !s[11]));
    const qOk = quants.some((q) => q[3] > 1e-6 && Math.abs(q[2] - q[3]) / q[3] <= 0.1 && S[q[0]].t === q[1]);
    const idG = S.slice(0, 7).filter((s, i) => ids[i] && (ids[i] === s.t || (ids[i] === "car" && s.t === "lyc"))).length, uOk = ids[7] === S[uB].t || (ids[7] === "car" && S[uB].t === "lyc");
    const G = grade("Хүнсний пигмент: хандлалт, спектр, pH, халаалт", [
      [Math.min(1, solOk / 3), 10, `Пигментийн туйлшралд тохирох уусгагч: ${solOk}/3 хүнс (хлорофилл, каротин — ацетон/гексан; антоциан, беталайн — ус/хүчиллэг спирт)`],
      [Math.min(1, sc / 4), 15, `${sc}/4 хүнсний спектр`], [scans.length ? inR / scans.length : 0, 10, `Оргилын A 0.2–1.2 мужид: ${inR}/${scans.length} скан (шингэрүүлэлт зөв)`],
      [(phA ? 0.5 : 0) + (phB ? 0.5 : 0), 15, `pH-ийн цуваа: антоциан ${phA ? "✓" : "—"}, беталайн ${phB ? "✓" : "—"} (антоциан 1→11-д улаан→ягаан→хөх→ногоон→шар, бетанин 3–7-д тогтвортой)`],
      [hOk, 10, "Халаалтын өмнөх ба дараах спектрийг харьцуулсан"], [qOk, 15, "Пигментийн тоон тооцоо хандтай ±10 % (зөв арга: Арнон / A¹% / pH дифференциал)"],
      [Math.min(1, idG / 4), 15, `Пигментийн төрлийг зөв таньсан: ${idG}/4+ хүнс`],
      [uOk, 10, `Үл мэдэгдэх ханд X: ${ids[7] ? esc(typN(ids[7])) : "тодорхойлоогүй"} ${uOk ? "✓" : `✗ (жинхэнэ: ${esc(S[uB].n)} — ${esc(typN(S[uB].t))})`}`],
    ]);
    X.result(G.html); X.step(5);
  }

  const I = {
    title: "Хүнсний пигмент: хлорофилл, каротиноид, антоциан, беталайн — спектр ба pH",
    goal: "Бууцай, лууван, чацаргана, улаан лооль, улаан байцаа, нэрс, улаан манжингаас пигментийг <b>туйлшралд тохирох уусгагчаар</b> хандлаж, <b>380–750 нм-ийн шингээлтийн спектр</b>ээр (λ<sub>max</sub>, оргилын " +
        "хэлбэр) таних; <b>антоцианы өнгө pH</b>-аар өөрчлөгдөхийг беталайнтай харьцуулах; хлорофиллыг Арноны тэгшитгэл, антоцианыг pH дифференциалын аргаар тоолох; <b>халаалт</b>ын нөлөөг (феофитин, антоцианы " +
        "задрал) спектрээр үнэлэх.",
    kit: ["Шаазан уур, нүдүүр, кварцын элс, центрифуг", "Уусгагч: 80 % ацетон, 96 % этанол, гексан, хүчиллэг этанол (0.1 % HCl), ус", "Скан хийдэг спектрофотометр 380–750 нм, 1 см кювет",
      "Буфер pH 1.0 (KCl/HCl), 3, 4.5 (ацетат), 7, 9, 11", "Усан халаагуур 20–100 °C", "Хүнс: бууцай, лууван, чацаргана, улаан лооль, улаан байцаа, нэрс, улаан манжин"],
    theory: "<p><b>Хлорофилл a, b</b> (Mg-порфирин, туйлгүй фитол сүүл) — ацетон, спиртэд уусна; оргил 663/645 нм (улаан) ба 430/457 нм (Сорэ) — ногоон. Арнон (80 % ацетон): C<sub>a</sub> = 12.7A₆₆₃ − 2.69A₆₄₅, " +
        "C<sub>b</sub> = 22.9A₆₄₅ − 4.68A₆₆₃ (мг/л). Хүчил ба халаалтад Mg²⁺ H⁺-ээр солигдож <b>феофитин</b> (чидун бор, 667/409 нм) болно. <b>Каротиноид</b> (β-каротин, ликопин) — туйлгүй, гексан/ацетонд; " +
        "425–450–478 нм (ликопин 446–472–503) гурван оргил, халаалтад харьцангуй тогтвортой.</p>" +
      "<p><b>Антоциан</b> (цианидин-3-глюкозид) — усанд уусдаг гликозид; pH 1-д флавилиум катион (улаан, 520 нм), pH 4.5-д өнгөгүй карбинол, pH 7–8-д хиноид суурь (нил ягаан, хөх), pH &gt; 10-д халкон (шар) — " +
          "тиймээс улаан байцааны шүүс pH-ийн индикатор. pH дифференциал (AOAC 2005.02): A = (A₅₂₀ − A₇₀₀)<sub>pH1</sub> − (A₅₂₀ − A₇₀₀)<sub>pH4.5</sub>; C = A·M·D·1000/(ε·l). <b>Беталайн</b> (бетанин, манжин) — " +
          "азоттой пигмент, pH 3–7-д өнгө тогтвортой (538 нм), шүлтэд беталамин хүчил (шар) болж задарна, халаалтад антоцианаас хурдан задардаг.</p>" +
      "<p>Задралын хурд нэгдүгээр эрэмбийн: C = C₀·e<sup>−kt</sup>, k(T) — Аррениус. Спектрийн хэлбэр, k — сургалтын загвар; молийн шингээлтийн коэффициент, Арноны тэгшитгэл — уран зохиолын утга.</p>",
    safety: "Ацетон, этанол, гексан — <b>шатамхай</b>: ил гал, халаагуурын ойролцоо онгорхой савгүй, <b>татах шүүгээнд</b> хандална; гексаны уурыг амьсгалахгүй. Хүчиллэг этанол, pH 1 ба 11-ийн буфер — хамгаалах " +
        "шил, бээлий. Центрифугийг тэнцвэржүүлж тагтай ажиллуулна. Хаягдал органик уусгагчийг тусгай саванд цуглуулна.",
    steps: ["Хүнсийг тохирох уусгагчаар нунтаглаж хандлана (туйлшралыг бодолц)", "Хандыг шингэрүүлж 380–750 нм-ийн спектрийг авна (A 0.2–1.2)",
      "Антоциан ба беталайны хандыг pH 1–11-ийн буферт хийж өнгийг харьцуулна", "Хандыг халааж дахин скан хийн задралыг үнэлнэ",
      "Пигментийн төрлийг таньж тохирох аргаар тоолно, үл мэдэгдэх хандыг тодорхойлно", "Дүгнэлт"],
    params: [
      { k: "smp", n: "Хүнс", opts: S.map((s, i) => [s.k, i < 7 ? `${i + 1}. ${s.n}` : s.n]), v: "spin" },
      { k: "solv", n: "Хандлах уусгагч", opts: SOLV, v: "ac" },
      { k: "D", n: "Шингэрүүлэлт D", opts: [["1", "1"], ["2", "1:2"], ["5", "1:5"], ["10", "1:10"], ["20", "1:20"], ["50", "1:50"]], v: "10" },
      { k: "pH", n: "Усан хандын буферийн pH", u: "", min: 1, max: 12, step: 0.5, v: 3 },
      { k: "hT", n: "Халаах температур", u: "°C", min: 20, max: 100, step: 5, v: 90 },
      { k: "ht", n: "Халаах хугацаа", u: "мин", min: 0, max: 60, step: 5, v: 20 },
      { k: "pig", n: "Пигментийн төрөл (таамаг) ба арга", opts: TY, v: "chl" },
    ],
    actions: [{ k: "ext", n: "Хандлах", icon: "flask", pri: true }, { k: "scan", n: "Спектр скан хийх", icon: "eye" }, { k: "ph", n: "pH-ийн цуваа", icon: "drop" },
      { k: "heat", n: "Халаах", icon: "fire" }, { k: "id", n: "Таних + тоон тооцоо", icon: "tag" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "λ, нм", y: "A", type: "line", xr: [380, 750], series: [{ n: "Одоогийн спектр", c: "#f59e0b" }, { n: "Өмнөх (халаалтаас өмнө)", c: "#64748b" }] },
    cols: ["Хүнс", "Үйлдэл / нөхцөл", "λmax", "A (оргил)", "A₆₆₃", "Үр дүн", "Ажиглалт"],
    view: { pos: [-0.4, 10.0, 12.8], target: [-0.4, 0.8, -0.6] },
    reset() { K.flush(); reseed(newSeed()); ext = S.map(() => null); scans = []; phser = []; heats = []; ids = S.map(() => ""); quants = []; nN = 0; scanP = 1; drawn = -1; hb.set(0);
      pst.position.set(-5.4, 0.25, 0.9); X.clearRows(); X.result(null); X.plotClear(); visuals(); screens(); drawMon(); },
    onParam(k) { if (k === "smp" || k === "pH") visuals(); screens(); },
    onAction(k, down) { if (down === false) return; ({ ext: doExt, scan: doScan, ph: doPh, heat: doHeat, id: doId, chk: summary })[k]?.(); screens(); },
    tick(dt) { dt = clamp(fin(dt), 0, 0.05); K.run(dt); if (scanP < 1) scanP = Math.min(1, scanP + dt * 1.2); if (g8(dt) && (scanP < 1 || drawn !== scans.length)) { drawn = scanP < 1 ? -1 : scans.length; drawMon(); } },
    read() {
      const i = si(), e = ext[i], sc = [...scans].reverse().find((s) => s[0] === i), pk = sc ? peak(scanC(sc), sc[3], sc[2]) : null, q = quants.filter((x) => x[0] === i).pop();
      return [["Хүнс", S[i].s], ["Уусгагч", e ? SOLV[VK.indexOf(e.sv)][1].split(" (")[0] : "—"], ["λmax", pk ? String(pk[0]) : "—", "нм"], ["A (оргил)", pk ? nf(pk[1], 3) : "—"],
        ["Орчин (кювет)", sc ? (sc[1] === "ac" || sc[1] === "hx" ? "органик" : `pH ${nf(sc[3], 1)}`) : "—"], ["Таамаг", ids[i] ? typN(ids[i]) : "—"], ["Тоон дүн", q ? nf(q[2], 3) : "—", "мг/г"]];
    },
    busy: () => K.busy() || scanP < 1,
    snap: () => ({ seed, nN, ext: ext.map((e) => e ? [e.sv, ...PG.map((p) => +e.c[p].toFixed(5)), e.h ? 1 : 0] : 0), scans: scans.map((s) => s.slice()), phser: phser.map((s) => s.slice()),
        heats: heats.map((h) => h.slice()), ids: ids.slice(), quants: quants.map((q) => q.slice()) }),
    load(s) {
      if (!s || typeof s !== "object") return; K.flush(); reseed(num(s.seed, 1, 4294967295, seed)); nN = num(s.nN, 0, 1e6, 0) | 0; scanP = 1; drawn = -1;
      const ix = (v) => num(v, 0, 7, 0) | 0, row = (r, n) => [ix(r[0]), oneOf(r[1], VK, "ac"), num(r[2], 1, 50, 10), num(r[3], 0, 14, 6), ...PG.map((_, q) => num(r[4 + q], 0, 1e4, 0)), ...(n > 11 ? [r[11] ? 1 : 0] :
          [0])];
      ext = S.map((_, i) => { const e = Array.isArray(s.ext) ? s.ext[i] : 0; if (!Array.isArray(e)) return null; const c = {}; PG.forEach((p, q) => { c[p] = num(e[1 + q], 0, 1e4, 0); }); return { sv: oneOf(e[0], VK,
          "ac"), c, h: e[8] ? 1 : 0 }; });
      scans = (Array.isArray(s.scans) ? s.scans.slice(-10) : []).filter(Array.isArray).map((r) => row(r, 12)); phser = (Array.isArray(s.phser) ? s.phser.slice(-8) : []).filter(Array.isArray).map((r) => row(r, 12));
      heats = (Array.isArray(s.heats) ? s.heats.slice(-20) : []).filter(Array.isArray).map((h) => [ix(h[0]), num(h[1], 20, 100, 20), num(h[2], 0, 60, 0), num(h[3], 0, 14, 6)]);
      ids = S.map((_, i) => { const g = Array.isArray(s.ids) ? s.ids[i] : ""; return g ? oneOf(g, TK, "") : ""; });
      quants = (Array.isArray(s.quants) ? s.quants.slice(-20) : []).filter(Array.isArray).map((q) => [ix(q[0]), oneOf(q[1], TK, "chl"), num(q[2], -1e3, 1e4, 0), num(q[3], 0, 1e4, 0)]);
      pst.position.set(-5.4, 0.25, 0.9); hb.set(0); visuals(); screens(); drawMon();
    },
    dispose() {},
  };
  return I;
};

/* ======================= add — хүнсний нэмэлт бодис: E-код, баталгаажуулах сорил, EDI ↔ ADI ======================= */
// add: функциональ анги ба E-кодын лавлах сан (горимын гадна — зөвхөн өгөгдөл)
const CL = [["col", "Будагч"], ["pres", "Хадгалуулагч"], ["aox", "Антиоксидант"], ["emul", "Эмульгатор"], ["thick", "Өтгөрүүлэгч, желе үүсгэгч"], ["sweet", "Чихэрлэг бодис"],
  ["oth", "Бусад (хүчиллэг тохируулагч, амт сайжруулагч, хий, бүрхүүл)"]];
const CK = CL.map((c) => c[0]), cn = (k) => (CL.find((c) => c[0] === k) || CL[6])[1];
// E-мужийн ерөнхий дүрэм (зөвхөн чиг баримжаа)
const rangeOf = (e) => { const n = parseInt(String(e).slice(1), 10) || 0;
  return n < 200 ? ["col"] : n < 300 ? ["pres"] : n < 400 ? ["aox"] : n < 500 ? ["emul", "thick"] : n < 900 ? ["oth"] : n < 1000 ? ["sweet", "oth"] : ["thick"]; };
// ADI, мг/(кг биеийн жин·өдөр) — JECFA/EFSA-ийн ойролцоо утга (үнэлгээ шинэчлэгддэг — сургалтын); null — «тогтоогоогүй».
// r — сорилын хариу (TS.v-ийн түлхүүр); pk — будагчийн шингээлтийн оргил [λ, харьцаа, өргөн], k — A / (мг/л) 1 см-т; s6 — хүүхдийн анхааруулгатай будагч
const A = [
  { e: "E100", n: "Куркумин", c: "col", adi: 3, pk: [[425, 1, 34]], k: 0.15, r: { kmno4: "slow" } }, { e: "E102", n: "Тартразин", c: "col", adi: 7.5, pk: [[427, 1, 38]], k: 0.0505, s6: 1 },
  { e: "E110", n: "Шар-улбар FCF", c: "col", adi: 4, pk: [[482, 1, 42]], k: 0.049, s6: 1 }, { e: "E120", n: "Кармин (кохинель)", c: "col", adi: 5, pk: [[531, 1, 42]], k: 0.014 },
  { e: "E129", n: "Аллура улаан AC", c: "col", adi: 7, pk: [[504, 1, 44]], k: 0.052, s6: 1 }, { e: "E133", n: "Тод хөх FCF", c: "col", adi: 6, pk: [[630, 1, 26], [410, 0.12, 30]], k: 0.164 },
  { e: "E150d", n: "Карамель IV (сульфит-аммиак)", c: "col", adi: 300, car: 1 }, { e: "E160a", n: "β-каротин", c: "col", adi: 5, pk: [[425, 0.75, 14], [450, 1, 15], [478, 0.86, 14]], k: 0.26 },
  { e: "E162", n: "Улаан манжингийн улаан (бетанин)", c: "col", adi: null, pk: [[538, 1, 38]], k: 0.109 }, { e: "E202", n: "Калийн сорбат", c: "pres", adi: 11, as: "сорбины хүчлээр", r: { kmno4: "dec" } },
  { e: "E211", n: "Натрийн бензоат", c: "pres", adi: 5, as: "бензойн хүчлээр", r: { fecl3: "bz" } }, { e: "E220", n: "Хүхрийн давхар исэл (сульфит)", c: "pres", adi: 0.7, r: { kmno4: "dec", iod: "red" } },
  { e: "E250", n: "Натрийн нитрит", c: "pres", adi: 0.07, as: "NO₂⁻-ээр", r: { griess: "no2", kmno4: "dec" } }, { e: "E290", n: "Нүүрстөрөгчийн давхар исэл", c: "oth", adi: null },
  { e: "E300", n: "Аскорбины хүчил", c: "aox", adi: null, r: { kmno4: "dec", iod: "red", fecl3: "red" } }, { e: "E310", n: "Пропил галлат", c: "aox", adi: 0.5, r: { fecl3: "gal", kmno4: "dec" } },
  { e: "E321", n: "Бутилгидрокситолуол (БГТ)", c: "aox", adi: 0.25, r: { kmno4: "slow" } }, { e: "E322", n: "Лецитин", c: "emul", adi: null, r: { emul: "em" } },
  { e: "E330", n: "Нимбэгийн хүчил", c: "oth", ok: ["oth", "aox"], adi: null }, { e: "E338", n: "Фосфорын хүчил", c: "oth", adi: 40, as: "P-ээр" }, { e: "E385", n: "Кальци-динатрийн ЭДТА", c: "aox", adi: 2.5 },
  { e: "E407", n: "Каррагинан", c: "thick", adi: 75, r: { visc: "gel" } }, { e: "E412", n: "Гуар гум", c: "thick", adi: null, r: { visc: "th" } },
  { e: "E415", n: "Ксантан гум", c: "thick", adi: null, r: { visc: "th" } }, { e: "E420", n: "Сорбит", c: "sweet", adi: null }, { e: "E433", n: "Полисорбат 80", c: "emul", adi: 25, r: { emul: "em" } },
  { e: "E440", n: "Пектин", c: "thick", adi: null, r: { visc: "gel" } }, { e: "E471", n: "Тосны хүчлийн моно- ба диглицерид", c: "emul", adi: null, r: { emul: "em" } },
  { e: "E621", n: "Натрийн глутамат", c: "oth", adi: 30, as: "глутамины хүчлээр", r: { ninh: "am" } }, { e: "E903", n: "Карнаубын лав", c: "oth", adi: 7 }, { e: "E950", n: "Ацесульфам K", c: "sweet", adi: 15 },
  { e: "E951", n: "Аспартам", c: "sweet", adi: 40, r: { ninh: "am" } }, { e: "E955", n: "Сукралоз", c: "sweet", adi: 15 }, { e: "E960", n: "Стевиол гликозид", c: "sweet", adi: 4, as: "стевиолоор" },
  { e: "E1422", n: "Ацетилжүүлсэн дикрахмал адипат", c: "thick", adi: null, r: { iod: "st", visc: "th" } },
];
const NA = A.length, AI = new Map(A.map((a, i) => [a.e, i])), okOf = (a) => a.ok || [a.c], okC = (ai, g) => okOf(A[ai]).includes(g);
const EXC = A.filter((a) => !rangeOf(a.e).some((k) => okOf(a).includes(k))).map((a) => a.e);
M.add = (X) => {
  const P = X.p, K = anim();
  // сургалтын ерөнхий шошго (брэнд, үйлдвэрлэгчгүй); a — [E-код, мг/кг (мг/л), ADI-тай ижил суурьтай]; sv — нэг удаагийн хэмжээ; mx — хүнсний матрицын
  // сорилын хариу (хуурамч эерэг); pg — матрицын байгалийн пигмент [λ, A, өргөн]
  const PR = [
    { k: "soda", n: "Улбар шар хийжүүлсэн ундаа", s: "Улбар шар ундаа", u: "мл", sv: 330, liq: 1, sh: "can", c0: "#f97316", ing: "ус, элсэн чихэр, жүржийн шүүс (5 %), амтлагч",
      a: [["E290", 0], ["E330", 3000], ["E211", 150], ["E950", 120], ["E110", 20]], pg: [450, 0.05, 40] },
    { k: "cola", n: "Хар хийжүүлсэн ундаа (сахаргүй)", s: "Хар ундаа", u: "мл", sv: 330, liq: 1, sh: "can", c0: "#3b1a0a", ing: "ус, кофеин, амтлагч",
      a: [["E290", 0], ["E150d", 1200], ["E338", 190], ["E951", 550], ["E950", 150], ["E211", 100]] },
    { k: "yog", n: "Гүзээлзгэнэтэй тараг", s: "Тараг", u: "г", sv: 125, sh: "cup", c0: "#f9a8d4", ing: "сүү, элсэн чихэр, гүзээлзгэнэ (8 %), исгэгч бактери",
      a: [["E1422", 8000], ["E440", 2000], ["E120", 60], ["E202", 300], ["E330", 1000]], mx: { kmno4: "dec", ninh: "am" }, pg: [515, 0.03, 45] },
    { k: "saus", n: "Утсан хиам", s: "Хиам", u: "г", sv: 60, sh: "saus", c0: "#b45309", ing: "гахайн ба үхрийн мах, ус, давс, цардуул, халуун ногоо",
      a: [["E250", 40], ["E300", 400], ["E621", 2500], ["E407", 3000], ["E120", 10]], mx: { ninh: "am", iod: "st", kmno4: "dec" }, pg: [418, 0.15, 22] },
    { k: "jelly", n: "Желе чихэр", s: "Желе", u: "г", sv: 30, sh: "bag", c0: "#a3e635", ing: "глюкозын сироп, элсэн чихэр, желатин, амтлагч",
      a: [["E440", 10000], ["E330", 8000], ["E102", 100], ["E129", 50], ["E133", 30], ["E903", 300]], mx: { ninh: "am" } },
    { k: "mayo", n: "Майонез", s: "Майонез", u: "г", sv: 15, sh: "jar", c0: "#fef3c7", ing: "ургамлын тос (70 %), ус, өндөгний шар, цуу, давс, гич",
      a: [["E415", 2000], ["E412", 1500], ["E385", 75], ["E202", 500], ["E160a", 5]], mx: { emul: "em" } },
    { k: "apr", n: "Хатаасан чангаанз", s: "Чангаанз", u: "г", sv: 40, sh: "bag", c0: "#fb923c", ing: "чангаанз (100 %)",
      a: [["E220", 1500]], mx: { kmno4: "dec" }, pg: [450, 0.04, 40] },
    { k: "chips", n: "Амталсан төмсний чипс", s: "Чипс", u: "г", sv: 30, sh: "bag", c0: "#facc15", ing: "төмс, ургамлын тос, давс, сүүний нунтаг, амтлагч",
      a: [["E621", 5000], ["E330", 2000], ["E160a", 8], ["E310", 100]], mx: { iod: "st", ninh: "am" } },
    { k: "stev", n: "Чихэр багатай жимсний ундаа", s: "Жимсний ундаа", u: "мл", sv: 500, liq: 1, sh: "bot", c0: "#86efac", ing: "ус, алимны шүүс (10 %), элсэн чихэр, амтлагч",
      a: [["E960", 80], ["E955", 100], ["E202", 250], ["E300", 200], ["E330", 2500]], mx: { kmno4: "dec" } },
    { k: "marg", n: "Маргарин (60 % өөх тос)", s: "Маргарин", u: "г", sv: 15, sh: "tub", c0: "#fde68a", ing: "ургамлын тос ба өөх, ус, давс, сүүний шар сүү",
      a: [["E471", 3000], ["E322", 2000], ["E202", 1000], ["E160a", 10], ["E330", 500]], mx: { emul: "em" } },
    { k: "gum", n: "Сахаргүй бохь", s: "Бохь", u: "г", sv: 3, sh: "stick", c0: "#38bdf8", ing: "бохины суурь, амтлагч",
      a: [["E420", 450000], ["E951", 2500], ["E950", 1500], ["E321", 400], ["E903", 1000], ["E133", 50]] },
  ];
  const NP = PR.length, NX = NP;
  // шошгогүй нунтаг X — сорилын хариугаар бүгд ялгагдах 11 бодисын нэг (seed)
  const UNK = ["E211", "E202", "E250", "E300", "E951", "E1422", "E415", "E322", "E440", "E310", "E220"];
  // сорил: v — эерэг хариунууд (эхнийх нь давамгайлна) [тайлбар, өнгө, тунгалаг бус байдал, давхарга]; lod — илрүүлэх хязгаар, мг/кг (сургалтын)
  const TS = [
    { k: "fecl3", n: "FeCl₃ 5 %", b: "FeCl₃", rc: "#d4a017", lod: 80, neg: ["шар өнгө хэвээр", "#f0d27a", 0.55],
      v: { gal: ["хар хөх-ягаан (фенолын бүлэг)", "#3a2c5c", 0.9], bz: ["шаргал ягаан тунадас — Fe(III) бензоат", "#ecc3a8", 0.75, "ppt"], red: ["шар өнгө арилав (Fe³⁺ → Fe²⁺)", "#f6f2dc", 0.4] } },
    { k: "kmno4", n: "KMnO₄ 0.01 % + H₂SO₄", b: "KMnO₄", rc: "#7e22ce", lod: 20, neg: ["ягаан хэвээр", "#b25ad6", 0.7],
      v: { dec: ["өнгөгүйжив (исэлдэв)", "#f6eff9", 0.35], slow: ["5 мин-д бүдгэрэв", "#d9a9e6", 0.55] } },
    { k: "griess", n: "Гриссийн урвалж", b: "Грисс", rc: "#e2e8f0", lod: 1, neg: ["өнгөгүй", "#eef2f6", 0.35], v: { no2: ["час ягаан азо будаг (NO₂⁻)", "#d0247a", 0.8] } },
    { k: "iod", n: "Иодын уусмал I₂/KI", b: "I₂/KI", rc: "#9a4a12", lod: 100, neg: ["шаргал хүрэн хэвээр", "#c98a3a", 0.6],
      v: { st: ["хар хөх (цардуул-иод)", "#1f1d4d", 0.92], red: ["өнгөгүйжив (I₂ → I⁻)", "#f7f3e4", 0.35] } },
    { k: "ninh", n: "Нингидрин 0.2 % (халаах)", b: "Нингидрин", rc: "#f1f5f9", lod: 100, neg: ["өнгөгүй, цайвар шар", "#f6f1da", 0.4], v: { am: ["нил ягаан (Руэманы ягаан)", "#5b21b6", 0.85] } },
    { k: "emul", n: "Тос + ус сэгсрэх", b: "Тос", rc: "#facc15", lod: 1000, neg: ["1 мин-д 2 үе болж салав", "#eef6fb", 0.35, "oil"],
      v: { em: ["30 мин тогтвортой цагаан эмульс", "#fbf7ea", 0.95] } },
    { k: "visc", n: "Зуурамтгай (0.5 %, урсах хугацаа)", b: "Ус", rc: "#bae6fd", lod: 1000, neg: ["усан шиг урсана (t ≈ 1×)", "#eaf4fb", 0.3],
      v: { gel: ["хөргөхөд гель болов", "#e5eccf", 0.8], th: ["өтгөн, бараг урсахгүй (t > 20×)", "#e3eedb", 0.65] } },
    { k: "spec", n: "Спектр 380–750 нм (λmax)", b: "", rc: "#94a3b8", lod: 0, neg: ["харагдах мужид шингээлтгүй", "#f1f5f9", 0.3], v: {} },
  ];
  const NT = TS.length, TK = TS.map((t) => t.k);
  const pi = () => { const i = PR.findIndex((p) => p.k === P.prod); return i < 0 ? (P.prod === "x" ? NX : 0) : i; };
  const eiI = () => AI.get(P.ei) ?? AI.get("E211"), tjI = () => Math.max(0, TK.indexOf(P.test));
  let seed = 1, bf = [], ux = 0, baseHex = [];
  let seen = new Set(), cls = new Map(), tests = [], menu = [], evals = [], idg = [-1, 0];
  const pend = new Set();

  /* ---- спектр: будагч ба матрицын пигмент ---- */
  const dye = (a, c, l) => a.car ? 0.0003 * c * Math.exp(-(l - 610) / 80) : a.pk ? a.k * c * a.pk.reduce((s, q) => s + q[1] * gp(l, q[0], q[2]), 0) : 0;
  const stdC = (a) => a.car ? 100 : a.pk ? Math.max(1, Math.round(0.6 / a.k)) : 1000;
  const mainL = (a) => a.pk ? a.pk.reduce((b, q) => q[1] > b[1] ? q : b)[0] : 0;
  function spec(i, ai) { // → {g(λ), dil, peaks, car}
    let f;
    if (ai != null) { const a = A[ai], c = stdC(a); f = (l) => dye(a, c, l); }
    else if (i === NX) f = (l) => dye(A[ux], 10000, l);
    else { const p = PR[i], D = p.liq ? 1 : 10;
      f = (l) => { let s = p.pg ? p.pg[1] * gp(l, p.pg[0], p.pg[2]) : 0; p.a.forEach(([e, c0], q) => { s += dye(A[AI.get(e)], c0 * (bf[i]?.[q] ?? 1) / D, l); }); return s; }; }
    let mx = 0; for (let l = 380; l <= 750; l += 5) mx = Math.max(mx, f(l));
    const dil = mx > 1.5 ? 10 ** Math.ceil(Math.log10(mx / 1.2)) : 1, g = (l) => fin(f(l) / dil), V = [];
    for (let l = 380; l <= 750; l += 2) V.push(g(l));
    const top = Math.max(...V), peaks = [];
    for (let n = 1; n < V.length - 1 && peaks.length < 3; n++) if (V[n] > V[n - 1] && V[n] >= V[n + 1] && V[n] >= 0.03 && V[n] >= 0.12 * top) peaks.push(380 + 2 * n);
    return { g, dil, peaks, car: !peaks.length && V[0] > 0.1 && V[0] > 2 * g(500) };
  }
  const specTxt = (s) => s.peaks.length ? `λmax ${s.peaks.join(", ")} нм (A ${nf(s.g(s.peaks[0]), 2)})${s.dil > 1 ? ` · 1:${s.dil}` : ""}`
    : s.car ? `λmax үгүй — богино долгион руу жигд өснө${s.dil > 1 ? ` · 1:${s.dil}` : ""}` : "харагдах мужид шингээлтгүй";
  function reseed(sd) {
    seed = sd >>> 0 || 1; const r = rng(seed);
    bf = PR.map((p) => p.a.map(() => +(0.9 + 0.2 * r()).toFixed(3))); ux = AI.get(UNK[r.i(UNK.length)]);
    baseHex = PR.map((p, i) => mix("#f8fafc", solColor(spec(i, null).g), 1));
  }

  /* ---- сорилын хариу ---- */
  function res(t, v, src, mxv) { const R = v ? t.v[v] : t.neg; return { v, txt: R[0], hex: R[1], op: R[2], lay: R[3] || "", src, mx: !!v && mxv === v }; }
  function prodRes(i, j) {
    const t = TS[j];
    if (t.k === "spec") { const s = spec(i, null); return { v: s.peaks.length || s.car ? "abs" : "", txt: specTxt(s), hex: solColor(s.g), op: 0.8, lay: "", src: [], mx: false, sp: s }; }
    const hits = {}; let mxv = null;
    if (i === NX) { const v = A[ux].r?.[t.k]; if (v) hits[v] = [ux]; }
    else { const p = PR[i]; p.a.forEach(([e, c0], q) => { const ai = AI.get(e), v = A[ai].r?.[t.k]; if (v && c0 * (bf[i]?.[q] ?? 1) >= t.lod) (hits[v] ||= []).push(ai); }); mxv = p.mx?.[t.k] || null; }
    const v = Object.keys(t.v).find((o) => hits[o] || mxv === o) || "";
    return res(t, v, hits[v] || [], mxv);
  }
  function stdRes(ai, j) {
    const t = TS[j];
    if (t.k === "spec") { const s = spec(null, ai); return { v: s.peaks.length || s.car ? "abs" : "", txt: specTxt(s), hex: solColor(s.g), op: 0.8, lay: "", src: [ai], sp: s }; }
    return res(t, A[ai].r?.[t.k] || "", [ai], null);
  }
  function verdict(i, ai, j, pr, sr) {
    const a = A[ai], e = a.e;
    if (i === NX) return { txt: pr.v === sr.v ? `X ба ${e} ижил хариу` : `X ≠ ${e}`, conf: false };
    const inP = PR[i].a.some((q) => q[0] === e);
    if (TS[j].k === "spec") {
      if (!a.pk && !a.car) return { txt: `${e} өнгөгүй — λmax-аар таних боломжгүй` };
      const hit = a.car ? pr.sp.car : pr.sp.peaks.some((l) => Math.abs(l - mainL(a)) <= 6);
      if (hit && inP) return { txt: `баталгаажсан: ${e} (${a.car ? "спектрийн хэлбэр" : "λmax"} таарав)`, conf: true };
      if (hit) return { txt: "λmax ойролцоо — шошгонд алга, өөр будагч байж болно" };
      return { txt: inP ? "λmax тодорхойгүй — агууламж бага эсвэл бусад өнгө далдлав" : "илрээгүй" };
    }
    if (!sr.v) return { txt: `жишиг өөрчлөлтгүй — энэ сорил ${e}-д тохирохгүй` };
    if (pr.v === sr.v && pr.src.includes(ai)) return { txt: `баталгаажсан: ${e}${pr.mx ? " (матриц ч нөлөөлнө)" : ""}`, conf: true };
    if (pr.v === sr.v) return { txt: pr.mx ? "хуурамч эерэг — хүнсний матрицаас" : "ижил хариу — өөр нэмэлтээс" };
    return { txt: inP ? "илрээгүй — агууламж илрүүлэх хязгаараас бага" : "илрээгүй (шошгонд ч алга)" };
  }
  function confs() { const t = new Set(), e = new Set();
    for (const [i, ai, j] of tests) { if (i === NX) continue; const v = verdict(i, ai, j, prodRes(i, j), stdRes(ai, j)); if (v.conf) { t.add(TK[j]); e.add(A[ai].e); } } return { t, e }; }

  /* ---- EDI ↔ ADI ---- */
  function edi(bw) { const m = new Map();
    for (const [i, n] of menu) { const p = PR[i]; if (!p) continue; p.a.forEach(([e, c0], q) => { const ai = AI.get(e); m.set(ai, (m.get(ai) || 0) + c0 * (bf[i]?.[q] ?? 1) * p.sv * n / 1e3 / bw); }); }
    return m; } // мг/кг × г / 1000 / кг → мг/(кг·өдөр)
  const pctOf = (m) => [...m].filter(([ai]) => A[ai].adi).map(([ai, d]) => [ai, 100 * d / A[ai].adi, d]).sort((x, y) => y[1] - x[1]);
  const adiT = (v) => Number.isFinite(+v) ? String(+v) : "—", cT = (c) => c >= 1000 ? `${nf(c / 1000, 0)} г/л` : `${c} мг/л`;
  const pcol = (p) => p >= 100 ? "#dc2626" : p >= 50 ? "#f59e0b" : "#16a34a";
  function warns(i) { const p = PR[i]; if (!p) return []; const has = (e) => p.a.some((q) => q[0] === e), W = [], s6 = p.a.filter((q) => A[AI.get(q[0])].s6).map((q) => q[0]);
    if (s6.length) W.push(`${s6.join(", ")}: «хүүхдийн идэвх, анхаарал төвлөрөлтөд сөрөг нөлөө үзүүлж болзошгүй»`);
    if (has("E951")) W.push("Фенилаланины эх үүсвэр агуулсан (фенилкетонуритай хүнд)");
    if (p.a.some((q) => q[0] === "E420" && q[1] >= 100000)) W.push("Хэт их хэрэглэвэл туулгах нөлөөтэй (полиол > 10 %)");
    if (p.a.some((q) => q[0] === "E220" && q[1] > 10)) W.push("Сульфит агуулсан (> 10 мг/кг — харшил үүсгэгчээр тэмдэглэнэ)");
    if (has("E120")) W.push("E120 — шавжнаас (кохинель) гаралтай будагч");
    return W; }

  /* ---- 3D: бүтээгдэхүүний тавиур ---- */
  const PXp = (i) => -6.3 + i * 0.7, PZ = -2.5, HT = [];
  [...PR, null].forEach((p, i) => {
    const g = new T.Group(), c = p ? p.c0 : "#f1f5f9"; let h = 0.9;
    switch (p ? p.sh : "x") {
      case "can": g.add(X.cyl(0.23, 0.23, 0.86, c, { m: 0.55, r: 0.3 })); { const t = X.cyl(0.19, 0.23, 0.05, "#cbd5e1", { m: 0.85, r: 0.25 }); t.position.y = 0.86; g.add(t); } h = 0.95; break;
      case "bot": g.add(X.cyl(0.2, 0.2, 0.85, own(X, c, { op: 0.8, r: 0.15 }))); { const n = X.cyl(0.08, 0.17, 0.25, own(X, c, { op: 0.8, r: 0.15 })); n.position.y = 0.85; g.add(n);
        const cp = X.cyl(0.09, 0.09, 0.1, "#1e3a8a"); cp.position.y = 1.1; g.add(cp); } h = 1.25; break;
      case "cup": g.add(X.cyl(0.3, 0.24, 0.42, c, { r: 0.6 })); { const l = X.cyl(0.31, 0.31, 0.02, "#e5e7eb", { m: 0.7, r: 0.3 }); l.position.y = 0.42; g.add(l); } h = 0.5; break;
      case "saus": { const s = X.cyl(0.15, 0.15, 0.6, c, { r: 0.55 }); s.rotation.z = Math.PI / 2; s.position.set(0.3, 0.15, 0); g.add(s); } h = 0.35; break;
      case "bag": g.add(X.rbox(0.56, 0.8, 0.22, 0.07, c, { r: 0.45 })); h = 0.85; break;
      case "jar": g.add(X.cyl(0.26, 0.26, 0.5, own(X, c, { op: 0.9, r: 0.2 }))); { const l = X.cyl(0.27, 0.27, 0.1, "#1d4ed8"); l.position.y = 0.5; g.add(l); } h = 0.62; break;
      case "tub": g.add(X.cyl(0.32, 0.29, 0.3, c, { r: 0.5 })); { const l = X.cyl(0.33, 0.33, 0.05, "#f8fafc"); l.position.y = 0.3; g.add(l); } h = 0.4; break;
      case "stick": g.add(X.rbox(0.58, 0.24, 0.3, 0.04, c, { r: 0.4 })); h = 0.3; break;
      default: g.add(X.bottle({ h: 0.5, r: 0.22, color: "#e2e8f0", label: "X ?" })); h = 0.85;
    }
    X.add(g, PXp(i), 0, PZ); HT.push(h);
    X.tag(g, p ? `${i + 1}. ${p.n} — дарж шошгыг унших` : "X — шошгогүй цагаан нунтаг", () => { X.setParam("prod", p ? p.k : "x"); I.onParam("prod"); });
    X.add(X.text(p ? String(i + 1) : "X", { w: 0.2, size: 60, color: "#1e293b" }), PXp(i), h + 0.16, PZ);
  });
  const sel = marker(X);
  // шошгоны самбар (канвас — зөвхөн өөрчлөгдөхөд дахин зурна)
  const CW = 3.8, CH = 2.3, ccv = document.createElement("canvas"); ccv.width = 1024; ccv.height = Math.round(1024 * CH / CW);
  const cc = ccv.getContext("2d"), ctex = new T.CanvasTexture(ccv); ctex.encoding = T.sRGBEncoding;
  const card = new T.Mesh(new T.PlaneGeometry(CW, CH), new T.MeshBasicMaterial({ map: ctex, toneMapped: false })); card.userData.zoom = ccv; X.add(card, 3.75, 1.85, -2.72);
  X.tag(card, "Шошго — дарж томруулна");
  X.add(X.rbox(CW + 0.16, CH + 0.16, 0.06, 0.03, "#334155", { r: 0.5 }), 3.75, 1.85 - (CH + 0.16) / 2, -2.78);
  [-1.4, 1.4].forEach((dx) => X.add(X.box(0.08, 0.72, 0.08, "#475569"), 3.75 + dx, 0, -2.8));
  // хуруу шилний 2 тавиур: бүтээгдэхүүний ханд ↔ жишиг бодис, сорил бүрд нэг шил
  const RA = [-4.1, -0.2], RZ = 1.0, tubes = [];
  RA.forEach((cx, r) => {
    const rk = X.rack(NT, { gap: 0.42 }); X.add(rk.g, cx, 0, RZ);
    rk.slots.forEach((s, j) => {
      const v = X.vessel("tube", { r: 0.14, h: 1.3, color: "#eef2f6", op: 0.3, level: 0.78 }); X.add(v.g, cx + s[0], s[1], RZ + s[2]);
      const pm = own(X, "#d9a28a", { r: 0.8 }), pp = X.cyl(0.115, 0.12, 1, pm, { seg: 14 }); pp.visible = false; v.g.add(pp);
      X.tag(v.g, `${r ? "Жишиг бодис" : "Бүтээгдэхүүний ханд"} — ${j + 1}. ${TS[j].n}`, () => { X.setParam("test", TS[j].k); I.onParam("test"); });
      X.add(X.text(String(j + 1), { w: 0.15, size: 60, color: "#1e293b" }), cx + s[0], 0.3, RZ + 0.37);
      tubes.push({ v, pm, pp, x: cx + s[0], hex: "#eef2f6", op: 0.3, h: 0, ly: 0.05 });
    });
  });
  const lbP = X.label("", [RA[0], 2.05, RZ]), lbS = X.label("", [RA[1], 2.05, RZ]);
  // урвалжийн лонх, дусаагуур
  const BPOS = (j) => [-5.7 + j * 0.62, 0, -0.95];
  TS.forEach((t, j) => { if (!t.b) return; const b = X.bottle({ h: 0.6, r: 0.2, color: t.rc, label: t.b }); X.add(b, ...BPOS(j));
    X.tag(b, `${t.n} — дарж сорил сонгох`, () => { X.setParam("test", t.k); I.onParam("test"); }); });
  const drp = dropper(X, "#d4a017"), DREST = () => { const p = BPOS(Math.min(tjI(), NT - 2)); return [p[0] + 0.3, 0.05, p[2] + 0.38]; };
  X.add(drp.g, ...DREST()); X.tag(drp.g, "Дусаагуур");
  // спектрофотометр
  const sp = X.device({ w: 1.7, h: 0.9, d: 1.2, color: "#e9edf3", screen: { w: 1.3, h: 0.42, y: 0.68 }, label: "Спектрофотометр", labelY: 0.2 }); X.add(sp.g, 2.7, 0, -0.85, -0.3);
  X.tag(sp.g, "Спектрофотометр 380–750 нм — дарж спектрийн сорил сонгох", () => { X.setParam("test", "spec"); I.onParam("test"); });
  // %ADI багана (InstancedMesh) ба хэрэглэгчийн дүрс
  const BX0 = 2.85, BZ = 1.45, NB = 8, H100 = 0.6;
  X.add(X.rbox(3.2, 0.08, 0.7, 0.03, "#e2e8f0", { r: 0.6 }), BX0 + 1.3, 0, BZ); [-1.6, 1.6].forEach((dx) => X.add(X.box(0.04, H100 + 0.02, 0.04, "#94a3b8", { m: 0.6, r: 0.3 }), BX0 + 1.3 + dx, 0.08, BZ - 0.3));
  const bgeo = new T.BoxGeometry(0.26, 1, 0.26); bgeo.translate(0, 0.5, 0);
  const bim = imesh(X, bgeo, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 }), NB); for (let n = 0; n < NB; n++) bim.setColorAt(n, X.col("#16a34a")); U(bim);
  X.tag(bim, "EDI — ADI-ийн хувь (өдрийн цэс)");
  X.add(X.box(3.2, 0.025, 0.03, own(X, "#dc2626", { e: "#dc2626", ei: 0.4 })), BX0 + 1.3, 0.08 + H100, BZ - 0.3);
  X.add(X.text("100 % ADI", { w: 0.62, size: 48, color: "#b91c1c" }), BX0 + 0.12, 0.2 + H100, BZ - 0.3);
  const lbB = X.label("", [BX0 + 1.3, 2.35, BZ - 0.3]);
  const per = new T.Group(); per.add(X.cyl(0.2, 0.26, 1.0, "#2563eb", { r: 0.6 })); { const hd = X.sphere(0.19, "#f2c9a0", { r: 0.7 }); hd.position.y = 1.22; per.add(hd); }
  X.add(per, 5.5, 0, -0.9); X.tag(per, "Хэрэглэгч (биеийн жин)");

  /* ---- дүрслэл ---- */
  const tg = new Array(2 * NT).fill(null);
  function retarget() {
    const i = pi(), ai = eiI();
    for (let j = 0; j < NT; j++) {
      const hp = tests.some((t) => t[0] === i && t[2] === j) && !pend.has(j), hs = tests.some((t) => t[1] === ai && t[2] === j) && !pend.has(NT + j);
      const b = i === NX ? "#f8fafc" : baseHex[i] || "#f8fafc";
      if (hp) { const r = prodRes(i, j); tg[j] = { hex: TS[j].k === "spec" ? r.hex : mix(b, r.hex, 0.75), op: Math.max(0.4, r.op), lay: r.lay }; }
      else tg[j] = { hex: b, op: 0.45, lay: "" };
      if (hs) { const r = stdRes(ai, j); tg[NT + j] = { hex: r.hex, op: r.op, lay: r.lay }; } else tg[NT + j] = { hex: "#eef2f6", op: 0.3, lay: "" };
    }
    sel.position.set(PXp(i), HT[i] + 0.62, PZ);
    lbP.set(`Ханд: ${i === NX ? "X (1 %)" : PR[i].s}`); lbS.set(`Жишиг ${A[ai].e} · ${cT(stdC(A[ai]))}`);
  }
  function bars3d() {
    const bw = +P.bw, L = pctOf(edi(bw));
    for (let n = 0; n < NB; n++) { const q = L[n]; if (!q) { hide(bim, n); continue; } put(bim, n, BX0 + n * 0.37, 0.08, BZ, 1, Math.max(0.02, Math.min(q[1], 280) / 100 * H100), 1); bim.setColorAt(n,
        X.col(pcol(q[1]))); }
    U(bim); lbB.set(`${bw} кг · ${L.length ? `%ADI: ${L.slice(0, 3).map((q) => `${A[q[0]].e} ${nf(q[1], 0)}`).join(" · ")}` : "өдрийн цэс хоосон"}`);
    const s = 0.6 + 0.4 * clamp((bw - 20) / 50, 0, 1); per.scale.set(s, s, s);
  }
  function drawCard() {
    const W = ccv.width, H = ccv.height, i = pi(), p = PR[i], hb = p ? p.c0 : "#94a3b8", dk = h2r(hb).reduce((s, v) => s + v, 0) < 420;
    cc.fillStyle = "#fffdf7"; cc.fillRect(0, 0, W, H); cc.fillStyle = hb; cc.fillRect(0, 0, W, 84);
    txt(cc, p ? `${i + 1}. ${p.n}` : "X — шошгогүй цагаан нунтаг", 28, 43, { f: F(38, 800), c: dk ? "#ffffff" : "#111827" });
    let y = 126;
    if (!p) y = wrapT(cc, `1 %-ийн уусмалыг жишиг бодистой зэрэг сорино. Боломжит бодис: ${UNK.join(", ")}.`, 28, y, W - 56, 40, F(29, 600), "#0f172a");
    else {
      y = wrapT(cc, `Найрлага: ${p.ing}, ${p.a.map((q) => q[0]).join(", ")}.`, 28, y, W - 56, 40, F(29, 600), "#0f172a");
      txt(cc, `Нэг удаагийн хэмжээ: ${p.sv} ${p.u}`, 28, y + 6, { f: F(27, 700), c: "#334155" }); y += 52;
      for (const w of warns(i)) { if (y > H - 70) break; y = wrapT(cc, "• " + w, 28, y, W - 56, 34, F(25, 700), "#b91c1c"); }
    }
    txt(cc, "Сургалтын ерөнхий шошго — брэнд, үйлдвэрлэгчгүй", 28, H - 26, { f: F(21, 600), c: "#64748b" });
    ctex.needsUpdate = true;
  }
  const CHS = "display:flex;flex-wrap:wrap;gap:5px;margin:4px 0";
  const chip = (e, mark) => { const g = cls.get(e), on = P.ei === e, ok = g && okC(AI.get(e), g[1]);
    return `<button type="button" class="lab-mini" data-e="${esc(e)}" aria-pressed="${on}"${on ? ' style="background:#e0e7ff;border-color:#6366f1"' : ""}>${esc(e)}${mark && g ? (ok ? " ✓" : " ✗") : ""}</button>`; };
  function ui() {
    const i = pi(), p = PR[i]; let h;
    if (!p) h = `<section class="lab-tblsec"><h4>X — шошгогүй нунтаг</h4><p style="margin:0">Боломжит 11 бодис — жишгийг сонгоод сорилын хариуг харьцуулна:</p><div ` +
        `style="${CHS}">${UNK.map((e) => chip(e, false)).join("")}</div></section>`;
    else { const W = warns(i);
      h = `<section class="lab-tblsec"><h4>${esc(`${i + 1}. ${p.n}`)}</h4><p style="margin:0 0 4px"><b>Найрлага:</b> ${esc(p.ing)}.</p><p style="margin:0">E-код (дарж сонгоно):</p>` +
        `<div style="${CHS}">${p.a.map((q) => chip(q[0], true)).join("")}</div><p class="lab-muted" style="margin:4px 0 0">Нэг удаагийн хэмжээ ${esc(p.sv)} ${esc(p.u)}` +
        `${W.length ? "<br>" + W.map((w) => esc(w)).join("<br>") : ""}</p></section>`; }
    const box = X.ui(h);
    box.onclick = (ev) => { const b = ev.target?.closest?.("[data-e]"); if (!b) return; const e = b.getAttribute("data-e"); if (!AI.has(e)) return; X.setParam("ei", e); I.onParam("ei");
      box.querySelector(`[data-e="${CSS.escape(e)}"]`)?.focus(); };
  }
  function screens() {
    const r = [...tests].reverse().find((t) => TS[t[2]].k === "spec");
    sp.scr.set(r ? (() => { const s = spec(r[0], null); return [s.peaks.length ? `λ ${s.peaks.slice(0, 2).join(", ")}` : s.car ? "λ — (уруу)" : "λ —", `A ${nf(s.peaks.length ? s.g(s.peaks[0]) : s.g(400), 2)}`]; })() :
        ["380–750 нм", "A —"]);
  }
  function chart() {
    if (P.cv === "spec") {
      const r = [...tests].reverse().find((t) => TS[t[2]].k === "spec"); X.bars(null);
      X.chartCfg({ x: "λ, нм", y: "Шингээлт A (1 см)", type: "line", fit: false, series: [{ n: "Бүтээгдэхүүний ханд", c: "#2563eb" }, { n: "Жишиг", c: "#e11d48" }], xr: [380, 750], yr: null, lines: [] });
      if (r) { const pts = (s) => { const o = []; for (let l = 380; l <= 750; l += 5) o.push([l, +s.g(l).toFixed(4)]); return o; }; X.plotSet(0, pts(spec(r[0], null))); X.plotSet(1, pts(spec(null, r[1]))); }
      return;
    }
    const L = pctOf(edi(+P.bw)).slice(0, 10);
    X.chartCfg({ x: "Нэмэлт бодис", y: "EDI, ADI-ийн %", type: "line", fit: false, xr: null, yr: null, lines: [{ y: 100, n: "ADI", c: "#dc2626" }] });
    if (!L.length) { X.plotClear(); X.bars(null); return; }
    X.bars(L.map((q) => [A[q[0]].e, +q[1].toFixed(1), pcol(q[1])]));
  }
  function refresh() { retarget(); bars3d(); screens(); chart(); }

  /* ---- үйлдэл ---- */
  function doTest() {
    const i = pi(), ai = eiI(), j = tjI(), t = TS[j], pr = prodRes(i, j), sr = stdRes(ai, j), v = verdict(i, ai, j, pr, sr);
    tests.push([i, ai, j]); if (tests.length > 60) tests.shift();
    X.row([i === NX ? "X (нунтаг)" : PR[i].s, t.n, pr.txt, `${A[ai].e}: ${sr.txt}`, v.txt]);
    if (v.conf) X.step(2);
    pend.add(j); pend.add(NT + j); retarget();
    if (t.k === "spec") { K.wait(0.7, () => { pend.delete(j); pend.delete(NT + j); retarget(); }); X.setParam("cv", "spec"); }
    else { const a = [tubes[j].x, 1.75, RZ], b = [tubes[NT + j].x, 1.75, RZ]; paint(X, drp.lm, t.rc);
      K.hop(drp.g, a, 2.3, 0.4, () => X.drop([a[0], 1.6, RZ], 0.6, t.rc)).wait(0.25, () => { pend.delete(j); retarget(); })
        .hop(drp.g, b, 2.3, 0.4, () => X.drop([b[0], 1.6, RZ], 0.6, t.rc)).wait(0.25, () => { pend.delete(NT + j); retarget(); }).hop(drp.g, DREST(), 2.3, 0.45); }
    chart(); screens();
  }
  function doCls() {
    const i = pi(), e = P.ei, ai = eiI(), g = oneOf(P.cls, CK, "oth");
    if (i === NX) { X.note("X-д шошго алга — сорилоор таньж, «X-ийг таних» товчийг дарна", true); return; }
    if (!PR[i].a.some((q) => q[0] === e)) { X.note(`${e} энэ шошгонд алга — шошгоны E-код дээр дарж сонгоно`, true); return; }
    const was = cls.get(e); cls.set(e, [was ? was[0] : g, g]); if (cls.size > 40) cls.delete(cls.keys().next().value);
    const ok = okC(ai, g), rg = rangeOf(e), exc = EXC.includes(e);
    X.row([PR[i].s, `${e} ${A[ai].n}`, `таамаг: ${cn(g)}`, `муж: ${rg.map(cn).join(" / ")}${exc ? " (үл хамаарах)" : ""}`, ok ? "зөв" : `буруу — ${cn(A[ai].c)}`]);
    X.note(ok ? `${e} — ${cn(g)}: зөв` : `${e} — буруу. ${exc ? "E-мужийн дүрэмд үл хамаарах тохиолдол." : "E-мужийг дахин хар."}`, !ok);
    if (cls.size >= 5) X.step(1); ui();
  }
  function doId() {
    if (pi() !== NX) { X.note("Эхлээд «X — шошгогүй нунтаг»-ийг сонгож сорил хийнэ", true); return; }
    const ai = eiI(), xt = new Set(tests.filter((t) => t[0] === NX).map((t) => t[2])).size;
    if (!UNK.includes(A[ai].e)) { X.note(`X нь жагсаалтын 11 бодисын нэг: ${UNK.join(", ")}`, true); return; }
    if (xt < 2) { X.note("X-д дор хаяж 2–3 төрлийн сорил хийсний дараа таньна", true); return; }
    idg = [ai, ai === ux ? 1 : 0];
    X.row(["X (нунтаг)", `${xt} сорил`, `таамаг: ${A[ai].e} ${A[ai].n}`, "—", idg[1] ? "зөв" : "буруу — сорилын хариуг жишигтэй дахин харьцуул"]);
    X.note(idg[1] ? `X = ${A[ai].e} — зөв` : "Таамаг буруу", !idg[1]); if (idg[1]) X.step(3);
  }
  function doMenu() {
    const i = pi(), n = num(P.nsv, 0.5, 6, 1);
    if (i === NX) { X.note("Шошгогүй нунтгийг цэсэнд оруулахгүй", true); return; }
    if (menu.length >= 12) { X.note("Цэсэнд 12-оос олон бичлэг оруулахгүй — «Цэс цэвэрлэх»", true); return; }
    menu.push([i, n]); X.note(`Цэсэнд: ${PR[i].s} × ${nf(n, 1)} (${nf(PR[i].sv * n, 0)} ${PR[i].u})`); bars3d(); chart();
  }
  function doAdi() {
    const bw = +P.bw, m = edi(bw), L = pctOf(m);
    if (!menu.length) { X.note("Эхлээд өдрийн цэсэнд бүтээгдэхүүн нэмнэ", true); return; }
    for (const [ai, p, d] of L.slice(0, 6)) X.row([`Цэс (${bw} кг)`, `${A[ai].e} ${A[ai].n}`, `EDI ${nf(d, 3)} мг/(кг·өдөр)`, `ADI ${adiT(A[ai].adi)}${A[ai].as ? " " + A[ai].as : ""}`,
      `${nf(p, 0)} % — ${p >= 100 ? "ХЭТЭРСЭН" : p >= 50 ? "анхаарах" : "хэвийн"}`]);
    const ns = [...m.keys()].filter((ai) => !A[ai].adi).map((ai) => A[ai].e);
    if (ns.length) X.row([`Цэс (${bw} кг)`, ns.slice(0, 8).join(", "), "ADI тогтоогоогүй", "—", "тоон хязгааргүй"]);
    const top = L[0]; evals.push([bw, top ? +top[1].toFixed(1) : 0, top ? top[0] : -1]); if (evals.length > 10) evals.shift();
    X.step(4); X.setParam("cv", "adi"); chart();
  }
  function summary() {
    const fc = [...cls.entries()], cor = fc.filter(([e, g]) => okC(AI.get(e), g[0])).length, exc = EXC.filter((e) => cls.has(e) && okC(AI.get(e), cls.get(e)[0])).length;
    const cf = confs(), xt = new Set(tests.filter((t) => t[0] === NX).map((t) => t[2])).size, ms = new Set(menu.map((m) => m[0])).size;
    const nl = [...seen].filter((i) => i < NP).length, ch = evals.some((v) => v[0] === 20), ad = evals.some((v) => v[0] === 70), over = evals.filter((v) => v[1] >= 100);
    const ex = over.length ?
        `<small>ADI хэтэрсэн: ${over.slice(-3).map((v) => `${esc(A[v[2]]?.e ?? "—")} ${nf(v[1], 0)} % (${v[0]} кг)`).join(", ")}. Ижил цэсэнд 20 кг хүүхдийн EDI нь 70 кг хүнийхээс 3.5 дахин их.</small>`
      : "<small>Хүүхдийн цэсэнд хатаасан чангаанз (SO₂), утсан хиам (нитрит), олон ундаа (бензоат) нэмж EDI-г шалгаарай.</small>";
    const G = grade("Хүнсний нэмэлт бодис", [
      [Math.min(1, nl / 6), 10, `Шошго уншсан: ${nl}/6+ бүтээгдэхүүн`],
      [Math.min(1, cor / 15), 25, `Анхны таамгаар зөв ангилсан: ${cor}/15+ (оролдсон ${fc.length})`],
      [Math.min(1, exc / 3), 10, `E-мужийн үл хамаарах тохиолдол (${EXC.join(", ")}): ${exc}/3+`],
      [Math.min(1, cf.t.size / 4), 15, `Жишигтэй баталгаажуулсан сорил: ${cf.t.size}/4+ төрөл (${[...cf.e].join(", ") || "—"})`],
      [idg[1] && xt >= 3 ? 1 : 0, 10, `Үл мэдэгдэх X-ийг ≥ 3 сорилоор зөв таньсан (${xt} сорил)`],
      [Math.min(1, ms / 3), 10, `Өдрийн цэсэнд ${ms}/3+ бүтээгдэхүүн`],
      [(ch ? 0.5 : 0) + (ad ? 0.5 : 0), 10, "EDI-г хүүхэд (20 кг) ба насанд хүрэгчээр (70 кг) тооцсон"],
      [over.length ? 1 : 0, 10, "ADI-аас хэтэрсэн нэмэлтийг илрүүлсэн"],
    ], ex);
    X.result(G.html); X.step(5);
  }

  const I = {
    title: "Хүнсний нэмэлт бодис: E-код, ангилал, баталгаажуулах сорил, ADI",
    goal: "Брэндгүй ерөнхий <b>шошго</b>ноос нэмэлт бодисын <b>E-код</b>ыг уншиж, E-мужийн дүрэм ба функцээр нь <b>7 ангилалд</b> хуваах (үл хамаарах тохиолдлыг олох); " +
      "бүтээгдэхүүний хандыг <b>жишиг бодистой зэрэг</b> FeCl₃, KMnO₄, Грисс, иод, нингидрин, эмульс, зуурамтгай, λmax сорилоор баталгаажуулах; шошгогүй нунтаг X-ийг таних; " +
      "<b>өдрийн цэс</b> зохиож хүүхэд ба насанд хүрэгчийн <b>EDI</b>-г <b>ADI</b>-тай харьцуулах.",
    kit: ["Сургалтын ерөнхий шошготой 11 бүтээгдэхүүн (брэндгүй), шошгогүй нунтаг X", "35 нэмэлтийн жишиг уусмал (1 г/л, будагч 1–45 мг/л)",
      "FeCl₃ 5 %, KMnO₄ 0.01 % + H₂SO₄, Гриссийн урвалж, I₂/KI, нингидрин 0.2 %", "Ургамлын тос, нэрмэл ус, хуруу шил, дусаагуур, усан халаагуур",
      "Спектрофотометр 380–750 нм, 1 см кювет", "ADI-ийн хүснэгт (JECFA/EFSA, ойролцоо — сургалтын)"],
    theory: "<p><b>E-код</b> — Codex-ийн олон улсын дугаарлалт (INS) дээр суурилсан нэмэлт бодисын дугаар. Муж нь үндсэн функцийг заана: <b>E1xx</b> будагч, <b>E2xx</b> хадгалуулагч, " +
      "<b>E3xx</b> антиоксидант, хүчиллэг тохируулагч, <b>E4xx</b> өтгөрүүлэгч, тогтворжуулагч, эмульгатор, <b>E5xx</b> хүчиллэг тохируулагч, бөөгнөрөлтөөс сэргийлэгч, <b>E6xx</b> амт сайжруулагч, " +
      "<b>E9xx</b> бүрхүүл, хий, чихэрлэг бодис (E950–E969), <b>E14xx</b> өөрчилсөн цардуул. Муж бол зөвхөн чиг баримжаа: E290 (CO₂), E322 (лецитин), E338 (фосфорын хүчил), " +
      "E420 (сорбит) зэрэг <b>үл хамаарах</b> тохиолдол бий — шошгон дээрх функциональ ангийн нэрийг заавал уншина.</p>" +
      "<p><b>ADI</b> (хүлцэх өдрийн хэрэглээ) ≈ NOAEL / 100 (амьтан → хүн 10 × хүн хоорондын 10), мг/(кг биеийн жин·өдөр). <b>EDI</b> = Σ c<sub>i</sub>·m<sub>i</sub> / ЖБ " +
      "(c — мг/кг, m — өдөрт идсэн кг, ЖБ — биеийн жин). Ижил цэсэнд 20 кг хүүхдийн EDI 70 кг насанд хүрэгчийнхээс 3.5 дахин их. «ADI тогтоогоогүй» — хэрэглээний түвшинд аюулгүй, " +
      "тоон хязгаар шаардлагагүй. ADI-ийн утга JECFA/EFSA-ийн ойролцоо утга бөгөөд шинэчлэгддэг.</p>" +
      "<p><b>Сорил:</b> бензоат + Fe³⁺ → шаргал ягаан Fe(III) бензоатын тунадас; галлат (фенол) + Fe³⁺ → хар хөх; NO₂⁻ + сульфанилын хүчил → диазони давс, нафтилэтилендиаминтай " +
      "час ягаан азо будаг (Грисс); KMnO₄-ыг сорбат (C=C), SO₂, аскорбат, нитрит ангижруулж өнгөгүйжүүлнэ; цардуул + I₂ → хар хөх, ангижруулагч I₂-ыг өнгөгүйжүүлнэ; нингидрин + чөлөөт " +
      "амин бүлэг (аспартам, глутамат, уураг) → Руэманы ягаан; ксантан, гуар уусмалыг өтгөрүүлж, пектин, каррагинан гель үүсгэнэ; эмульгатор тос/усны заагт шингэж эмульсийг тогтворжуулна; " +
      "будагчийг λmax-аар таньна (тартразин 427, шар-улбар 482, аллура 504, кармин ≈ 531, тод хөх 630 нм). Хүнсний матриц (уураг, цардуул, полифенол, өндөгний лецитин) хуурамч эерэг " +
      "өгдөг тул ханд ба <b>жишиг бодисыг зэрэг</b> сорино.</p>",
    safety: "Хамгаалах шил, бээлий. Натрийн нитрит хортой — жишгийг жингээр бэлтгэж, амтлахгүй. FeCl₃ идэмхий; KMnO₄ исэлдүүлэгч, арьс будна; Гриссийн урвалж ба нингидринийг арьсанд " +
      "хүргэхгүй, нингидриныг усан халаагуурт халаана (ил галгүй). Лабораторид хүнсний дээжийг амталж, идэж болохгүй. Хаягдлыг ангилж хаяна.",
    steps: ["Бүтээгдэхүүн бүрийн шошгыг уншиж, E-код ба анхааруулгыг тэмдэглэнэ", "E-код бүрийг E-муж ба функцээр нь ангилж, үл хамаарах тохиолдлыг олно",
      "Хандыг жишиг бодистой зэрэг сорьж, нэмэлтийг баталгаажуулна (матрицын хуурамч эерэгийг ялгана)", "Шошгогүй нунтаг X-ийг сорилын хариугаар таньна",
      "Өдрийн цэс зохиож, хүүхэд ба насанд хүрэгчийн EDI-г ADI-тай харьцуулна", "Дүгнэлт"],
    params: [
      { k: "prod", n: "Бүтээгдэхүүн (шошго)", opts: [...PR.map((p, i) => [p.k, `${i + 1}. ${p.n}`]), ["x", "X — шошгогүй нунтаг"]], v: "soda" },
      { k: "ei", n: "Нэмэлт бодис (жишиг)", opts: A.map((a) => [a.e, `${a.e} — ${a.n}`]), v: "E211" },
      { k: "cls", n: "Таамаг ангилал", opts: CL.map((c) => [c[0], c[1]]), v: "pres" },
      { k: "test", n: "Сорил", opts: TS.map((t, j) => [t.k, `${j + 1}. ${t.n}`]), v: "fecl3" },
      { k: "nsv", n: "Өдөрт идэх удаа", u: "×", min: 0.5, max: 6, step: 0.5, v: 1 },
      { k: "bw", n: "Хэрэглэгч", opts: [["20", "Хүүхэд, 6 настай — 20 кг"], ["45", "Өсвөр насны — 45 кг"], ["70", "Насанд хүрэгч — 70 кг"]], v: "20" },
      { k: "cv", n: "График", opts: [["adi", "EDI — ADI-ийн %"], ["spec", "Спектр (сүүлийн сорил)"]], v: "adi" },
    ],
    actions: [{ k: "test", n: "Сорил хийх (ханд + жишиг)", icon: "drop", pri: true }, { k: "cls", n: "Ангилал оноох", icon: "tag" }, { k: "idx", n: "X-ийг таних (= жишиг)", icon: "search" },
      { k: "menu", n: "Цэсэнд нэмэх", icon: "plus" }, { k: "clr", n: "Цэс цэвэрлэх", icon: "minus" }, { k: "adi", n: "EDI ба ADI тооцох", icon: "users" }, { k: "chk", n: "Дүгнэлт", icon: "check" }],
    chart: { x: "Нэмэлт бодис", y: "EDI, ADI-ийн %", type: "line" },
    cols: ["Бүтээгдэхүүн", "Үйлдэл / нэмэлт", "Ажиглалт", "Жишиг / дүрэм", "Дүгнэлт"],
    view: { pos: [-0.3, 12.4, 11.6], target: [-0.3, 0.5, -0.5] },
    reset() { K.flush(); pend.clear(); reseed(newSeed()); seen = new Set([pi()]); cls = new Map(); tests = []; menu = []; evals = []; idg = [-1, 0];
      drp.g.position.set(...DREST()); X.clearRows(); X.result(null); ui(); drawCard(); refresh(); },
    onParam(k) {
      if (k === "prod") { seen.add(pi()); if (seen.size >= 3) X.step(0); ui(); drawCard(); retarget(); }
      else if (k === "ei") { ui(); retarget(); }
      else if (k === "test") { if (!K.busy()) drp.g.position.set(...DREST()); }
      else if (k === "bw") { bars3d(); chart(); }
      else if (k === "cv") chart();
    },
    onAction(k, down) {
      if (down === false) return;
      if (k === "test") doTest(); else if (k === "cls") doCls(); else if (k === "idx") doId(); else if (k === "menu") doMenu();
      else if (k === "clr") { menu = []; bars3d(); chart(); X.note("Өдрийн цэс хоосорлоо"); } else if (k === "adi") doAdi(); else if (k === "chk") summary();
    },
    tick(dt) {
      dt = clamp(fin(dt), 0, 0.05); K.run(dt); const k = 1 - Math.exp(-dt * 5);
      tubes.forEach((tb, n) => { const g = tg[n]; if (!g) return; tb.hex = mix(tb.hex, g.hex, k); tb.op = lerp(tb.op, g.op, k); tb.v.setColor(tb.hex, tb.op);
        const th = g.lay === "ppt" ? 0.16 : g.lay === "oil" ? 0.12 : 0; tb.h = lerp(tb.h, th, k); tb.pp.visible = tb.h > 0.01; tb.pp.scale.y = Math.max(0.001, tb.h);
        if (g.lay) { tb.pp.position.y = g.lay === "oil" ? 0.88 : 0.05; paint(X, tb.pm, g.lay === "oil" ? "#f5c542" : "#d9a28a"); } });
    },
    read() {
      const i = pi(), a = A[eiI()], bw = +P.bw, L = pctOf(edi(bw)), top = L[0];
      return [["Бүтээгдэхүүн", i === NX ? "X (шошгогүй)" : PR[i].s], ["Нэмэлт бодис", `${a.e} ${a.n}`], ["E-мужийн дүрэм", rangeOf(a.e).map((c) => cn(c).split(" (")[0]).join(" / ")],
        ["ADI", a.adi != null ? `${adiT(a.adi)} мг/(кг·өдөр)` : "тогтоогоогүй"], ["Сорил", TS[tjI()].n], ["Өдрийн цэс", `${menu.length} бичлэг`],
        ["Хамгийн их %ADI", top ? `${A[top[0]].e} — ${nf(top[1], 0)} % (${bw} кг)` : "—"]];
    },
    busy: () => K.busy() || pend.size > 0,
    snap: () => ({ seed, seen: [...seen], cls: [...cls].map(([e, g]) => [e, g[0], g[1]]), tests: tests.map((t) => t.slice()), menu: menu.map((m) => m.slice()), evals: evals.map((v) => v.slice()), idg: idg.slice() }),
    load(s) {
      if (!s || typeof s !== "object") return; K.flush(); pend.clear(); reseed(num(s.seed, 1, 4294967295, seed));
      seen = new Set((Array.isArray(s.seen) ? s.seen.slice(0, 12) : []).map((v) => num(v, 0, NX, 0) | 0));
      cls = new Map((Array.isArray(s.cls) ? s.cls.slice(-40) : []).filter((c) => Array.isArray(c) && AI.has(c[0])).map((c) => [c[0], [oneOf(c[1], CK, "oth"), oneOf(c[2], CK, "oth")]]));
      tests = (Array.isArray(s.tests) ? s.tests.slice(-60) : []).filter(Array.isArray).map((t) => [num(t[0], 0, NX, 0) | 0, num(t[1], 0, NA - 1, 0) | 0, num(t[2], 0, NT - 1, 0) | 0]);
      menu = (Array.isArray(s.menu) ? s.menu.slice(-12) : []).filter(Array.isArray).map((m) => [num(m[0], 0, NP - 1, 0) | 0, num(m[1], 0.5, 6, 1)]);
      evals = (Array.isArray(s.evals) ? s.evals.slice(-10) : []).filter(Array.isArray).map((v) => [oneOf(num(v[0], 20, 70, 20), [20, 45, 70], 20), num(v[1], 0, 1e6, 0), num(v[2], -1, NA - 1, -1) | 0]);
      const g = Array.isArray(s.idg) ? s.idg : []; idg = [num(g[0], -1, NA - 1, -1) | 0, g[1] ? 1 : 0];
      drp.g.position.set(...DREST()); ui(); drawCard(); refresh();
    },
    dispose() { ctex.dispose(); X.ui(""); },
  };
  reseed(1);
  return I;
};

L.sim("cfd", (X, mode, sub) => (M[mode] || M.carb)(X, sub));
})();
