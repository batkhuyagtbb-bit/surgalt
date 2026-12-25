/* surgalt.mn — сансар судлалын хөдөлгүүр «exx»: «Экзопланет ба амьдрал хайх» салбарын сүүлийн 7 лаборатори (exoplanet-9 … exoplanet-15).
   Сансрын kit (lab-sim-spk.js → window.SGSpace) дээр. «exo» хөдөлгүүрийн (бүтэц, транзит, радиал хурд, шууд дүрслэл, микролинз, амьдрах бүс,
   нэвтрүүлэлтийн спектр, усны фаз) туршилтуудыг давтаагүй.
     m01 — биологийн шинж тэмдэг (ойсон гэрлийн спектр: O₂, O₃, H₂O, CH₄, CO₂ зурвас, улаан зах; O₂ + CH₄ тэнцвэргүй байдал, хуурамч эерэг)
     m02 — од-гаригийн системийн загвар (TRAPPIST-1, TOI-270-ийн N биеийн интеграл: транзитын цагийн хэлбэлзэл (TTV), үеийн резонансын гинж)
     m03 — Дэлхийтэй төстэй гариг (түрлэгийн түгжээтэй «нүдэн алим» гариг: гадаргын температурын зураглал, шингэн усны зурвас)
     m04 — супер дэлхий (XUV цацрагаар агаар мандал алдах хувьсал → радиусын хөндий)
     m05 — халуун Бархасбадь (дулааны фазын муруй: өдөр/шөнийн температур, халуун толбоны зүүн тийш шилжилт)
     m06 — экзосар (Хиллийн хүрээ дэх дагуулын тогтвор: гурван биеийн бодлого, шууд/урвуу чиглэл, Рошийн хязгаар)
     m07 — SETI (ойрын одод руу чиглэсэн радио хайгуул: дохионы төсөв, ON/OFF хэмжилт, Доплерийн шилжилт, RFI ялгах)
   Өгөгдөл: NASA Exoplanet Archive, Planetary Systems Composite Parameters (pscomppars), 2026-12-24-нд TAP-аар татсан. Бусад эх сурвалжийг горим бүрд заав. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const RE = 6.371, RSUN = 695.7, AUK = C.AU / 1e6;   // мянган км: Дэлхийн радиус, Нарны радиус, 1 а.н.
const MODES = {};
const sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const tempHex = (K) => { const c = SP.tempRGB(K), f = (v) => Math.round(255 * Math.pow(clamp(v, 0, 1), 1 / 2.2)).toString(16).padStart(2, "0"); return "#" + f(c[0]) + f(c[1]) + f(c[2]); };
const gz = (rnd) => SP.gauss(rnd);
const drop = (o) => { if (!o) return; o.parent?.remove(o); o.geometry?.dispose(); if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose()); else o.material?.dispose(); };
// гаригийн төрхийг хэмжээ ба тэнцвэрийн температураас нь (kit-ийн процедур гадаргуу): r — R⊕, Tq — K
function look(r, Tq) {
  if (r > 6) {
    if (Tq > 1900) return { proc: "gas", colors: ["#3a1a12", "#7a2c14", "#1c0d0a", "#ff8a3a"], pp: [1, 0.05, 9, 0.3], atm: ["#ff9a5a", 0.8, 0.03] };
    if (Tq > 900) return { proc: "gas", colors: ["#30456e", "#52709c", "#1e2d4e", "#a9bfe0"], pp: [1, 0.06, 11, 0.4], atm: ["#7aa2e8", 0.9, 0.03] };
    return { proc: "gas", colors: ["#dccbae", "#a8794f", "#8a5a3c", "#c0502c"], pp: [1, 0.07, 18, 0.5], atm: ["#e8d2b0", 0.6, 0.02] };
  }
  if (r > 1.9) return Tq > 450 ? { proc: "haze", colors: ["#9a94b8", "#6f688e"], pp: [1.2, 0, 6, 0], atm: ["#b9b2e0", 0.8, 0.03] } : { proc: "haze", colors: ["#86bdd2", "#4f89ac"], pp: [1.2, 0, 7, 0], atm: ["#8fd0f0", 0.9, 0.03] };
  if (Tq > 1300) return { proc: "lava", colors: ["#1c1612", "#4a3a2c", "#ff5a12"], pp: [3, 2.0, 0, 0] };
  if (Tq > 330) return { proc: "rocky", color: "#8a6a4c", pp: [2.6, 0, 3, 0.7] };
  if (Tq > 205) return { proc: "terra", colors: ["#0e2f66", "#3d6a2c", "#8f7b50"], pp: [2.2, 0.52, 0.78, 0.9], atm: ["#5b9bff", 1.0, 0.025] };
  return { proc: "ice", color: "#c9dcec", pp: [2.6, 0.9, 0, 0], atm: ["#9fc8ff", 0.5, 0.02] };
}
// S.card-ын доор өөрийн canvas (kit-ийн картад график байхгүй)
function cardCanvas(S, html, w, h) { const el = S.card(html), cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.style.width = "100%"; cv.style.display = "block"; cv.style.marginTop = "6px"; cv.style.borderRadius = "6px"; el.append(cv); return cv; }
const VS_N = "varying vec3 vN; varying vec3 vP; varying vec3 vO; void main(){ vO = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vP = mv.xyz; gl_Position = projectionMatrix * mv; }";

/* ======================= m01 — Биологийн шинж тэмдгийн судалгаа ======================= */
// Ойсон гэрлийн (альбедо) спектрийн хялбар загвар, 0.4–2.1 мкм, 0.01 мкм алхам. Зурвасын төв — HITRAN-д суурилсан түгээмэл утга
// (Des Marais et al. 2002, Astrobiology 2, 153-ийн хүснэгт); Дэлхийн багана дахь гүн (τ) — диск дундажилсан Дэлхийн спектрийн ОЙРОЛЦОО түвшин.
// Гүн = 1 − exp(−τ·X^0.6), X — Дэлхийн баганатай харьцуулсан хэмжээ (өсөлтийн муруйн ойролцоолол); O₂–O₂ мөргөлдөөний зурвас ∝ X².
// [молекул, төв мкм, σ мкм, τ(Дэлхий)]
const BANDS = [
  ["o3", 0.59, 0.055, 0.10], ["o2", 0.688, 0.006, 0.10], ["o2", 0.762, 0.007, 0.42], ["o2", 1.269, 0.010, 0.06], ["o4", 1.065, 0.012, 1e-5], ["o4", 1.27, 0.014, 4e-5],
  ["h2o", 0.72, 0.012, 0.08], ["h2o", 0.82, 0.014, 0.12], ["h2o", 0.94, 0.022, 0.42], ["h2o", 1.13, 0.03, 0.55], ["h2o", 1.40, 0.05, 1.9], ["h2o", 1.88, 0.06, 2.3],
  ["ch4", 0.73, 0.010, 0.002], ["ch4", 0.89, 0.014, 0.008], ["ch4", 1.0, 0.02, 0.006], ["ch4", 1.17, 0.025, 0.012], ["ch4", 1.38, 0.03, 0.02], ["ch4", 1.67, 0.035, 0.03],
  ["co2", 1.43, 0.015, 0.006], ["co2", 1.59, 0.02, 0.012], ["co2", 2.01, 0.035, 0.16],
];
// Ертөнцүүд: X — Дэлхийн өнөөгийн баганатай харьцуулсан хий (ойролцоо загвар). tau — CH₄-ийн фотохимийн амьдрах хугацаа, жил:
//   өнөөгийн Дэлхий ≈ 10 жил; M одойн дэргэд ойрын хэт ягаан туяа (OH радикал) бага тул хэдэн мянган жил (энд ≈ 2800 — ойролцоо): Дэлхийнхтэй ижил урсгалаар CH₄ ≈ 500 ppm хүртэл хуримтлагдана (Segura et al. 2005, Astrobiology 5, 706);
//   хүчилтөрөгчгүй Архейн агаарт ≈ 10⁴ жил, манантай (Arney et al. 2016, Astrobiology 16, 873). Усаа алдаж O₂ хуримтлуулсан гариг — Luger & Barnes 2015, Astrobiology 15, 119.
const WORLDS = {
  earth: { n: "Өнөөгийн Дэлхий", sn: "Нар төст од", Ts: 5772, Ls: 1, Rs: 1, a: 1, body: "earth", X: { o2: 1, o3: 1, h2o: 1, ch4: 1, co2: 1 }, a0: 0.24, ray: 0.07, veg: 1, tau: 10 },
  mearth: { n: "M одойн дэргэдэх Дэлхий төст гариг (загвар)", sn: "M одой (AD Leo төст)", Ts: 3390, Ls: 0.024, Rs: 0.39, a: 0.155, body: "earth", X: { o2: 1, o3: 0.8, h2o: 1, ch4: 300, co2: 1 }, a0: 0.24, ray: 0.05, veg: 0.6, tau: 2800 },
  archean: { n: "Архейн Дэлхий, 2.7 тэрбум жилийн өмнө (загвар)", sn: "Залуу Нар", Ts: 5700, Ls: 0.8, Rs: 0.95, a: 1, X: { o2: 0, o3: 0, h2o: 1, ch4: 500, co2: 60 }, a0: 0.22, ray: 0.06, haze: 0.55, veg: 0, tau: 1e4,
    look: { proc: "terra", colors: ["#16384c", "#5c4a38", "#6e5a46"], pp: [2.0, 0.63, 0.0, 0.55], atm: ["#e89a4a", 1.5, 0.045] } },
  dryo2: { n: "Усаа алдсан гариг (загвар)", sn: "M одой", Ts: 3000, Ls: 0.002, Rs: 0.15, a: 0.04, X: { o2: 400, o3: 2, h2o: 0, ch4: 0, co2: 30 }, a0: 0.3, ray: 0.2, veg: 0, tau: 0,
    look: { proc: "rocky", color: "#b08a5c", pp: [2.4, 0, 1.5, 0.5], atm: ["#a9c6ff", 1.0, 0.035] } },
  venus: { n: "Сугар төст гариг", sn: "Нар төст од", Ts: 5772, Ls: 1, Rs: 1, a: 0.723, body: "venus", X: { o2: 0, o3: 0, h2o: 0.002, ch4: 0, co2: 2000 }, a0: 0.72, ray: 0, haze: 0.35, veg: 0, tau: 0 },
  mars: { n: "Ангараг төст гариг", sn: "Нар төст од", Ts: 5772, Ls: 1, Rs: 1, a: 1.524, body: "mars", X: { o2: 0, o3: 0, h2o: 0.001, ch4: 0, co2: 15 }, a0: 0.25, ray: 0.005, red: 0.75, veg: 0, tau: 0 },
};
const BIO = {
  NL: 171, lam: (i) => 0.4 + i * 0.01,
  MOL: { o2: "O₂ (0.76 мкм)", o3: "O₃ (0.5–0.7 мкм)", h2o: "H₂O (0.94, 1.13, 1.4 мкм)", ch4: "CH₄ (0.89, 1.17, 1.67 мкм)", co2: "CO₂ (1.6, 2.0 мкм)", veg: "Ургамлын «улаан зах» (0.72 мкм)" },
  LINE: { o2: [0.762], o3: [0.59], h2o: [0.94, 1.13, 1.4], ch4: [0.89, 1.17, 1.67], co2: [1.59, 2.01], veg: [0.72] },
  depth(b, Xw) { const o4 = b[0] === "o4", x = o4 ? Math.pow(Xw.o2 || 0, 2) : Xw[b[0]] || 0; return x > 0 ? 1 - Math.exp(-b[3] * (o4 ? x : Math.pow(x, 0.6))) : 0; },
  trans(l, Xw, only, skip) { let t = 1; for (const b of BANDS) { const m = b[0] === "o4" ? "o2" : b[0]; if ((only && m !== only) || m === skip) continue; const u = (l - b[1]) / b[2]; if (u * u > 30) continue; const d = BIO.depth(b, Xw); if (d > 0) t *= 1 - d * Math.exp(-0.5 * u * u); } return t; },
  vegE: (l) => sst(0.69, 0.75, l) * (1 - sst(1.25, 1.45, l)),
  cont(l, w) { let a = w.a0 + w.ray * Math.pow(0.55 / l, 4); if (w.red) a *= lerp(1 - w.red, 1, sst(0.45, 0.8, l)); if (w.haze) a *= 1 - w.haze * Math.exp(-(l - 0.4) / 0.18); return a * (1 - 0.25 * sst(1.3, 2.1, l)); },
  alb(l, w, skip) { return BIO.cont(l, w) * (skip === "veg" ? 1 : 1 + 0.08 * w.veg * BIO.vegE(l)) * BIO.trans(l, w.X, null, skip); },
};
MODES.m01 = { title: "Биологийн шинж тэмдгийн судалгаа", scene: { unit: 1e6, sky: { mw: 0.5 }, ambient: 0.015 }, make(S, X) {
  let w = WORLDS.earth, key = "", pb = null, star = null, data = null, acq = null, pend = false, res = {}, done = new Set(), verd = new Set(), nShot = 0, spin = 0, lastQ = -1;
  const NL = BIO.NL, snr0 = (f) => 10 * (+X.p.tel / 6) * Math.sqrt(+X.p.exp * f / 100);   // нэг сувгийн S/N (0.3 альбедод): 6 м дуран, 100 цаг → ≈ 10 (HWO төслийн ойролцоо түвшин)
  const sigma = (i, f) => { const l = BIO.lam(i); return 0.30 / snr0(f) * (l > 1 ? 1 + 1.5 * (l - 1) : 1) * (l < 0.45 ? 1.5 : 1); };
  const contrast = () => 0.2 * 0.32 * Math.pow(RE * (pb ? pb.r / RE : 1) / (w.a * AUK), 2);
  function build() {
    key = WORLDS[X.p.world] ? X.p.world : "earth"; w = WORLDS[key]; for (const o of [pb, star]) o?.remove(); data = null; acq = null; pend = false;
    const d = w.a * AUK, k = 1 / Math.hypot(0.62, 0.22, 0.75);
    star = S.star({ k: "star", n: w.sn, r: w.Rs * RSUN, pos: [-0.62 * k * d, 0.22 * k * d, 0.75 * k * d], temp: w.Ts, spots: 0.3, gain: S.lo ? 1.5 : 1.15, corona: { size: 3, k: 0.2, rays: 0.5 } });
    S.setSun({ color: tempHex(lerp(w.Ts, 6500, 0.45)) });
    pb = w.body ? S.planet(w.body, { k: "pl", n: w.n, r: B[w.body].r / 1e3 }) : S.body({ k: "pl", n: w.n, r: RE, seed: 5, ...w.look });
    S.frame({ center: [pb.r * 0.55, 0, 0], w: pb.r * 4.6, h: pb.r * 3.1, dir: [-0.25, 0.2, 0.95] }, 0); X.plotClear(); lines(); card();
  }
  function lines() { const m = BIO.MOL[X.p.band] ? X.p.band : "o2"; X.chartCfg({ lines: BIO.LINE[m].map((c, i) => ({ x: c, n: i ? "" : BIO.MOL[m].split(" (")[0], c: "#16a34a" })) }); model(); }
  function model() { const m = BIO.MOL[X.p.band] ? X.p.band : "o2", pts = []; for (let i = 0; i < NL; i++) pts.push([+BIO.lam(i).toFixed(2), +BIO.alb(BIO.lam(i), w, m).toFixed(4)]); X.plotSet(1, pts); }
  function show() { if (!data) return; const f = data.f, pts = []; for (let i = 0; i < NL; i++) pts.push([+BIO.lam(i).toFixed(2), +(data.a[i] + data.z[i] * sigma(i, f)).toFixed(4)]); X.plotSet(0, pts); }
  function card() {
    const r = res[key] || {}, row = (m) => "<tr><td>" + BIO.MOL[m].split(" (")[0] + "</td><td>" + (r[m] ? (r[m].det ? "илэрсэн" : r[m].sn >= 3 ? "сул шинж" : "илрээгүй") + " · S/N " + r[m].sn.toFixed(1) : "—") + "</td></tr>";
    S.card("<h5>" + esc(w.n) + "</h5><table><tr><td>Од</td><td>" + esc(w.sn) + ", " + fmt.num(w.Ts, 4) + " K</td></tr><tr><td>Гариг/одны контраст</td><td>" + fmt.sci(contrast(), 2) + "</td></tr>" + Object.keys(BIO.MOL).map(row).join("") +
      "</table><small>Дуран 10 пк зайнаас одны гэрлийг коронографаар дарж, гаригаас ойсон гэрлийг спектрт задална.</small>");
  }
  function observe() { const rnd = SP.rng(301 + 17 * nShot++), z = new Float32Array(NL), a = new Float32Array(NL); for (let i = 0; i < NL; i++) { z[i] = gz(rnd); a[i] = BIO.alb(BIO.lam(i), w, null); } data = { a, z, f: 0.02, key, tel: +X.p.tel, exp: +X.p.exp }; acq = { p: 0 }; lastQ = -1; X.step(1); }
  // Тохируулсан шүүлтүүр: r = 1 − y/m₀ = α·g (m₀ — тухайн молекулгүй загвар, g — молекулын шингээлтийн хэлбэр). α ба σ_α-г жинлэсэн хамгийн бага квадратаар олно.
  function measure() {
    if (!data) { X.note("Эхлээд «Спектр авах» товчийг дарна уу."); return; } if (acq) { pend = true; X.note("Өртөлт дуусмагц зурвасыг хэмжинэ."); return; }
    const m = BIO.MOL[X.p.band] ? X.p.band : "o2", Xt = m !== "veg" && !(w.X[m] > 0) ? { [m]: 1 } : w.X; let sg = 0, sgg = 0, gm = 0;
    for (let i = 0; i < NL; i++) { const l = BIO.lam(i), m0 = BIO.alb(l, w, m), g = m === "veg" ? -0.08 * (w.veg || 1) * BIO.vegE(l) : 1 - BIO.trans(l, Xt, m); if (Math.abs(g) < 1e-4) continue;
      const y = data.a[i] + data.z[i] * sigma(i, 1), wt = Math.pow(m0 / sigma(i, 1), 2); sg += wt * (1 - y / m0) * g; sgg += wt * g * g; gm = Math.max(gm, Math.abs(g)); }
    const al = sg / sgg, sn = al * Math.sqrt(sgg), dep = al * gm * 100, det = sn >= 5;
    (res[key] = res[key] || {})[m] = { al, sn, det, dep }; const id = key + "/" + m + "/" + data.tel + "/" + data.exp;
    if (!done.has(id)) { done.add(id); X.row([w.n, BIO.MOL[m], +dep.toFixed(1), +sn.toFixed(1), data.tel + " м · " + data.exp + " ц", det ? "илэрсэн" : sn >= 3 ? "сул шинж (S/N < 5)" : "илрээгүй"]); }
    X.note(BIO.MOL[m].split(" (")[0] + ": гүн " + dep.toFixed(1) + " %, S/N = " + sn.toFixed(1) + (det ? " — илэрлээ." : " — илрээгүй (S/N ≥ 5 шаардлагатай)."));
    card(); X.step(2); if (Object.keys(res[key]).length >= 4) X.step(3);
  }
  function verdict() {
    const r = res[key] || {}, need = ["o2", "h2o", "ch4", "co2"].filter((m) => !r[m]); if (need.length) { X.note("Дүгнэхийн өмнө дараах зурвасуудыг хэмжинэ үү: " + need.map((m) => BIO.MOL[m].split(" (")[0]).join(", ") + "."); return; }
    const d = (m) => !!(r[m] && r[m].det), ox = d("o2") || d("o3"); let v, fl = "";
    if (d("ch4") && w.tau > 0) {   // CH₄-ийн нөөц = хольцын хувь × агаарын нийт моль (1.77×10²⁰) × 16 г/моль; урсгал = нөөц / амьдрах хугацаа
      const xe = w.X.ch4 * Math.pow(clamp(r.ch4.al, 0.3, 3), 1 / 0.6), ppm = 1.9 * xe, tg = ppm * 1e-6 * 1.77e20 * 16 / 1e12, flux = tg / w.tau;
      fl = " CH₄ ≈ " + fmt.num(ppm, 2) + " ppm → нөхөх урсгал ≈ " + fmt.num(flux, 2) + " сая т/жил (Дэлхийн биосфер ≈ 570).";
    }
    if (ox && d("ch4") && d("h2o")) v = "O₂ + CH₄ + H₂O: хүчтэй химийн тэнцвэргүй байдал — амьдралын хүчтэй шинж";
    else if (ox && d("h2o")) v = "O₂ + H₂O илэрсэн, CH₄ илрээгүй: амьдрал байж болох ч баталгаа дутуу (өртөлтийг уртасга)";
    else if (ox) v = "O₂ их боловч ус алга: хуурамч эерэг — ус задарч устөрөгч нь сансарт алдагдсан";
    else if (d("ch4") && d("co2") && d("h2o")) v = "CH₄ + CO₂ + H₂O, O₂-гүй: Архейн Дэлхий шиг тэнцвэргүй байдал — амьдралын боломжит шинж";
    else if (d("co2")) v = "Зөвхөн CO₂: амьдралын шинжгүй";
    else v = "Шийдвэрлэх зурвас илрээгүй: илүү урт өртөлт хэрэгтэй";
    if (!verd.has(key + v)) { verd.add(key + v); X.row([w.n, "ДҮГНЭЛТ", "—", "—", data ? data.tel + " м · " + data.exp + " ц" : "—", v]); }
    X.note(v + "." + fl); X.step(4);
    if (new Set([...verd].map((s) => s.slice(0, 4))).size >= 3) X.result("Ганц молекул амьдралыг баталдаггүй. <b>O₂ ба CH₄ зэрэг орших</b> нь хүчтэй шинж: тэд хоорондоо урвалд орж хэдхэн арван жилд устах тул хоёуланг нь тасралтгүй нөхөх эх үүсвэр (Дэлхийд — фотосинтез ба метан үүсгэгч бичил биетэн) хэрэгтэй. Өнөөгийн Дэлхийн CH₄ (≈ 1.9 ppm) ойсон гэрэлд бараг харагдахгүй, харин M одойн дэргэд эсвэл Архейн эринд тод илэрнэ. Усгүй гаригийн их хэмжээний O₂ нь <b>хуурамч эерэг</b> — ус фотолизоор задарсны үлдэгдэл. Сугар, Ангараг төст гаригт зөвхөн CO₂ харагдана.");
  }
  return {
    goal: "Ирээдүйн сансрын дурангаар Дэлхийтэй төстэй гаригаас <b>ойсон гэрлийн спектр</b>-ийг авч, O₂, O₃, H₂O, CH₄, CO₂-ын шингээлтийн зурвас болон ургамлын «улаан зах»-ыг хэмжинэ. Аль хослол нь амьдралын шинж (<b>химийн тэнцвэргүй байдал</b>), аль нь хуурамч эерэг болохыг зургаан өөр ертөнц дээр шалгана.",
    kit: ["Коронографтай сансрын дуран (6 м, 8 м) — 10 пк зайн гаригийг шууд ажиглана", "Спектрометр 0.4–2.1 мкм, 0.01 мкм алхам", "Зургаан ертөнц: өнөөгийн ба Архейн Дэлхий, M одойн Дэлхий, усаа алдсан гариг, Сугар ба Ангараг төст гариг", "Зурвасыг загвартай тааруулах шүүлтүүр (гүн, S/N)"],
    theory: "Гариг одныхоо гэрлийг ойлгоно; контраст <b>C ≈ A·Φ·(R/a)²</b> — Дэлхий–Нарны хувьд ≈ 10⁻¹⁰. Агаар мандлын хий тодорхой долгионы уртад гэрлийг шингээж спектрт «хонхор» үүсгэнэ: O₂ 0.76 мкм, O₃ 0.5–0.7 мкм, H₂O 0.94 / 1.13 / 1.4 мкм, CH₄ 0.89 / 1.17 / 1.67 мкм, CO₂ 1.6 / 2.0 мкм.<br>Нэг сувгийн S/N ∝ D·√t. Зурвасыг илэрсэн гэж үзэх нөхцөл: тохируулсан шүүлтүүрийн <b>S/N ≥ 5</b>.<br><b>Тэнцвэргүй байдал:</b> CH₄ + 2O₂ → CO₂ + 2H₂O. CH₄-ийн хэмжээг тогтвортой байлгах урсгал Φ = N<sub>CH₄</sub> / τ (τ — фотохимийн амьдрах хугацаа). Дэлхийд τ ≈ 10 жил, Φ ≈ 570 сая т/жил — бараг бүхэлдээ биологийн гаралтай.<br><b>Хуурамч эерэг:</b> усны уур хэт ягаан туяанд задарч H нь алдагдвал амьдралгүйгээр O₂ хуримтлагдана — ийм гаригт H₂O, CH₄ байхгүй.",
    safety: "Спектрийн загвар ойролцоо: зурвас бүрийг Гауссын хэлбэрээр, гүнийг диск дундажилсан Дэлхийн түвшинд тааруулсан; үүлний хувьсал, фазын өнцгийг тооцоогүй. Дурангийн S/N — ирээдүйн HWO төрлийн дурангийн төсөөллийн ойролцоо утга. Архейн, M одойн, усаа алдсан гариг — нийтлэгдсэн загваруудын төлөөлөл, бодит ажиглалт биш. Одны зай бодит, гаригийн гадарга дүрслэл.",
    steps: ["Ертөнцөө сонгоод гаригийг тойрон нисэж төрхийг нь ажигла.", "Дуран, өртөлтийг сонгоод «Спектр авах» товчийг дар: шуугиан буурч спектр тодорно.", "Зурвасаа сонгоод «Зурвасыг хэмжих» дар: гүн ба S/N хүснэгтэд орно. Улаан шугам — тэр молекулгүй загвар.", "O₂, H₂O, CH₄, CO₂ дөрвийг хэмж; илрээгүй бол өртөлтийг уртасгаж дахин ав.", "«Амьдралын шинжийг дүгнэх» товчоор дүгнэлт гаргаж, дор хаяж 3 ертөнцийг харьцуул."],
    params: [
      { k: "world", n: "Ертөнц", opts: Object.keys(WORLDS).map((q) => [q, WORLDS[q].n]), v: "earth" },
      { k: "band", n: "Хэмжих зурвас", opts: Object.keys(BIO.MOL).map((q) => [q, BIO.MOL[q]]), v: "o2" },
      { k: "tel", n: "Дурангийн толь", opts: [[6, "6 м"], [8, "8 м"]], v: 6 },
      { k: "exp", n: "Өртөлт", opts: [[300, "300 цаг"], [30, "30 цаг"], [100, "100 цаг"], [1000, "1000 цаг"]], v: 300 },
    ],
    actions: [{ k: "obs", n: "Спектр авах", pri: true, icon: "eye" }, { k: "meas", n: "Зурвасыг хэмжих", pri: true, icon: "plus" }, { k: "verd", n: "Амьдралын шинжийг дүгнэх", icon: "check" }],
    chart: { x: "Долгионы урт, мкм", y: "Альбедо", type: "line", series: [{ n: "Ажигласан спектр", c: "#60a5fa" }, { n: "Сонгосон молекулгүй загвар", c: "#e11d48" }] },
    cols: ["Ертөнц", "Зурвас", "Гүн, %", "S/N", "Дуран · өртөлт", "Үр дүн"],
    reset() { res = {}; done = new Set(); verd = new Set(); nShot = 0; build(); },
    onParam(k) { if (k === "world") { build(); X.step(0); } else if (k === "band") lines(); else { data = null; acq = null; pend = false; X.plotSet(0, []); } },
    onAction(k) { if (k === "obs") observe(); else if (k === "meas") measure(); else verdict(); },
    tick(dt) {
      spin += dt * 0.03; if (pb) pb.spin(spin);
      if (acq && data) { acq.p = Math.min(1, acq.p + dt / 3); const q = Math.floor(acq.p * 8); data.f = Math.max(0.02, acq.p); if (q !== lastQ) { lastQ = q; show(); }
        if (acq.p >= 1) { acq = null; data.f = 1; show(); X.note("Спектр бэлэн: нэг сувгийн S/N ≈ " + snr0(1).toFixed(0) + "."); if (pend) { pend = false; measure(); } } }
    },
    read() { const m = BIO.MOL[X.p.band] ? X.p.band : "o2", r = (res[key] || {})[m]; return [["Өртөлт", data ? fmt.num(data.exp * data.f, 3) : "—", "цаг"], ["Нэг сувгийн S/N", data ? snr0(data.f).toFixed(1) : "—"], ["Гариг/одны контраст", fmt.sci(contrast(), 2)], ["Зурвасын гүн", r ? r.dep.toFixed(1) : "—", "%"], ["Зурвасын S/N", r ? r.sn.toFixed(1) : "—"]]; },
    busy: () => !!acq, snap: () => ({ n: nShot }), load(s) { if (s && Number.isFinite(s.n)) nShot = s.n | 0; },
  };
} };

/* ======================= m02 — Од-гаригийн системийн загвар ======================= */
// NASA Exoplanet Archive (pscomppars, 2026-12-24): [нэр, P хоног, масс M⊕, e, ω °, транзитын дунд BJD, R⊕, тэнцвэрийн T K]. TRAPPIST-1-ийн утгууд — Agol et al. 2021, PSJ 2, 1.
// Эхний нөхцөл: архивын дундаж элементүүдийг агшин зуурын (оскуляцийн) элемент гэж авсан тул TTV-ийн далайц, хэлбэр ОЙРОЛЦОО.
const NB = {
  G: 2.959122e-4, ME: 3.003e-6,   // а.н.³ / (M☉·хоног²); M⊕ / M☉
  SYS: {
    t1: { n: "TRAPPIST-1", sh: "T-1", Ms: 0.0898, Rs: 0.1192, Ts: 2566, ep: 2457660, span: 200, kr: 1, pl: [["b", 1.510826, 1.374, 0.00622, 336.86, 2457322.514193, 1.116, 398], ["c", 2.421937, 1.308, 0.00654, 282.45, 2457282.8113871, 1.097, 340], ["d", 4.049219, 0.388, 0.00837, -8.73, 2457670.1463014, 0.788, 286],
      ["e", 6.101013, 0.692, 0.0051, 108.37, 2457660.3676621, 0.92, 250], ["f", 9.20754, 1.039, 0.01007, 368.81, 2457671.3737299, 1.045, 218], ["g", 12.352446, 1.321, 0.00208, 191.34, 2457665.3628439, 1.129, 197], ["h", 18.772866, 0.326, 0.00567, 338.92, 2457662.5741486, 0.755, 172]] },
    toi270: { n: "TOI-270", sh: "TOI-270", Ms: 0.386, Rs: 0.38, Ts: 3506, ep: 2458460, span: 800, kr: 4, pl: [["b", 3.35992, 1.48, 0.0167, 0, 2458461.01464, 1.28, 600], ["c", 5.66051, 6.2, 0.0044, 10, 2458463.08056, 2.33, 489], ["d", 11.38194, 4.2, 0.0066, -6, 2458469.33823, 2.0, 383]] },
  },
  Y: (() => { const y1 = 1 / (2 - Math.cbrt(2)), y0 = -Math.cbrt(2) * y1; return { c: [y1 / 2, (y1 + y0) / 2, (y1 + y0) / 2, y1 / 2], d: [y1, y0, y1] }; })(),   // Yoshida-ийн 4-р эрэмбийн симплектик схем
  init(sys, mf, sel) {   // (X, Z) хавтгай; ажиглагч +Z чиглэлд → транзит: гариг одны урд (Z > 0), X = 0
    const n = sys.pl.length + 1, s = { n, x: new Float64Array(n), z: new Float64Array(n), vx: new Float64Array(n), vz: new Float64Array(n), m: new Float64Array(n), ax: new Float64Array(n), az: new Float64Array(n), a0: new Float64Array(n), t: 0, dt: sys.pl[0][1] / 40, tr: sys.pl.map(() => []) };
    s.m[0] = sys.Ms;
    sys.pl.forEach((p, i) => { const mm = p[2] * NB.ME * (i === sel ? 1 : mf), mu = NB.G * (sys.Ms + mm), a = Math.cbrt(mu * p[1] * p[1] / (TAU * TAU)), e = p[3], w = p[4] * D2R, nn = TAU / p[1]; s.m[i + 1] = mm;
      const ft = Math.PI / 2 - w, Et = 2 * Math.atan2(Math.sqrt(1 - e) * Math.sin(ft / 2), Math.sqrt(1 + e) * Math.cos(ft / 2)), M = Et - e * Math.sin(Et) + nn * (sys.ep - p[5]);
      const E = SP.keplerE(((M % TAU) + TAU) % TAU, e), f = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)), r = a * (1 - e * Math.cos(E)), u = f + w, h = Math.sqrt(mu * a * (1 - e * e));
      s.x[i + 1] = r * Math.cos(u); s.z[i + 1] = r * Math.sin(u); s.vx[i + 1] = -mu / h * (Math.sin(u) + e * Math.sin(w)); s.vz[i + 1] = mu / h * (Math.cos(u) + e * Math.cos(w)); });
    let px = 0, pz = 0, mt = 0, cx = 0, cz = 0; for (let i = 0; i < n; i++) { px += s.m[i] * s.vx[i]; pz += s.m[i] * s.vz[i]; mt += s.m[i]; cx += s.m[i] * s.x[i]; cz += s.m[i] * s.z[i]; }
    for (let i = 0; i < n; i++) { s.vx[i] -= px / mt; s.vz[i] -= pz / mt; s.x[i] -= cx / mt; s.z[i] -= cz / mt; } return s;
  },
  acc(s) { const { n, x, z, m, ax, az } = s; ax.fill(0); az.fill(0); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = x[j] - x[i], dz = z[j] - z[i], r2 = dx * dx + dz * dz, k = NB.G / (r2 * Math.sqrt(r2)); ax[i] += k * m[j] * dx; az[i] += k * m[j] * dz; ax[j] -= k * m[i] * dx; az[j] -= k * m[i] * dz; } },
  step(s) {   // → транзит болсон гаригийн битийн маск
    const { n, x, z, vx, vz, ax, az, a0, dt } = s; let hit = 0; for (let i = 1; i < n; i++) a0[i] = Math.atan2(x[i] - x[0], z[i] - z[0]);
    for (let k = 0; k < 4; k++) { const c = NB.Y.c[k] * dt; for (let i = 0; i < n; i++) { x[i] += vx[i] * c; z[i] += vz[i] * c; } if (k < 3) { NB.acc(s); const d = NB.Y.d[k] * dt; for (let i = 0; i < n; i++) { vx[i] += ax[i] * d; vz[i] += az[i] * d; } } }
    for (let i = 1; i < n; i++) { const a1 = Math.atan2(x[i] - x[0], z[i] - z[0]); if (a0[i] > 0 && a0[i] < 1 && a1 <= 0) { if (s.tr[i - 1].length < 900) s.tr[i - 1].push(s.t + dt * a0[i] / (a0[i] - a1)); hit |= 1 << (i - 1); } }   // өнцгөөр шугаман завсарлана
    s.t += dt; return hit;
  },
  fit(tt) { const n = tt.length; if (n < 4) return null; let sk = 0, st = 0, skk = 0, skt = 0; for (let k = 0; k < n; k++) { sk += k; st += tt[k]; skk += k * k; skt += k * tt[k]; } const P = (n * skt - sk * st) / (n * skk - sk * sk), t0 = (st - P * sk) / n; let mn = 1e9, mx = -1e9; for (let k = 0; k < n; k++) { const r = (tt[k] - t0 - P * k) * 1440; mn = Math.min(mn, r); mx = Math.max(mx, r); } return { P, t0, amp: (mx - mn) / 2, n }; },
};
const RESN = [[2, 1], [3, 2], [4, 3], [5, 3], [5, 4], [8, 5], [7, 4], [5, 2], [3, 1]];
MODES.m02 = { title: "Од-гаригийн системийн загвар", scene: { unit: 1e9, clock: { jd: C.J2000, rate: 30, show: true }, sky: { mw: 0.5 }, ambient: 0.04 }, make(S, X) {
  const T = S.T, AU = C.AU / 1e9; let sys = NB.SYS.t1, key = "", sim = null, star = null, pls = [], orbs = [], sel = 0, lastJd = S.clock.jd, pend = false, done = new Set(), fl = 0, lastN = 0, losL = null, amps = {}, debt = 0;
  const ep = new T.Vector3(), mEarth = S.mark(() => ep, "Дэлхий рүү (ажиглагч)", { color: "#93c5fd" }), tp = new T.Vector3(), mTr = S.mark(() => (fl > 0 ? tp : null), "транзит", { color: "#fde68a" });
  S.clock.text = () => (sim ? "Загварын хугацаа: " + sim.t.toFixed(1) + " хоног" : "");
  const mf = () => +X.p.mf, aOf = (i) => Math.cbrt(NB.G * sys.Ms * sys.pl[i][1] * sys.pl[i][1] / (TAU * TAU)) * AU;
  function restart() { sel = clamp(sys.pl.findIndex((p) => p[0] === X.p.pl), 0, sys.pl.length - 1); sim = NB.init(sys, mf(), sel); lastN = 0; X.plotClear(); pend = false; lastJd = S.clock.jd; place(); card(); }
  function build() {
    key = NB.SYS[X.p.sys] ? X.p.sys : "t1"; sys = NB.SYS[key]; if (!sys.pl.some((p) => p[0] === X.p.pl)) X.setParam("pl", sys.pl[0][0]); for (const o of [star, ...pls]) o?.remove(); for (const o of [...orbs, losL]) drop(o); pls = []; orbs = [];
    const ai = aOf(0), ao = aOf(sys.pl.length - 1);
    star = S.star({ k: "star", n: sys.n, r: ai * 0.4, temp: sys.Ts, gain: S.lo ? 1.5 : 1.0, spots: S.lo ? 0.12 : 0.5, corona: { size: 2.4, k: 0.18, rays: 0.4 } }); S.setSun({ color: tempHex(lerp(sys.Ts, 6500, 0.4)) });
    sys.pl.forEach((p, i) => { pls.push(S.body({ k: "p" + i, n: sys.sh + " " + p[0], r: ai * (sys.pl.length > 4 ? 0.24 : 0.36) * Math.pow(p[6], 0.6), seed: i * 3 + 2, amb: 0.06, ...look(p[6], p[7]) })); orbs.push(S.circle(aOf(i), { color: "#8ea3c0", opacity: 0.4, n: 200 })); });
    losL = S.line([[0, 0, 0], [0, 0, ao * 1.22]], { color: "#93c5fd", opacity: 0.8 }); ep.set(0, 0, ao * 1.3);
    S.clock.rate = +X.p.rate * sys.kr; restart(); S.frame({ center: [ao * 0.25, 0, ao * 0.1], w: ao * 2.7, h: ao * 2.2, dir: [0, 0.82, 0.57] }, 0);
  }
  function place() { if (!sim) return; const s = sim; star.pos.set(s.x[0] * AU, 0, s.z[0] * AU); pls.forEach((b, i) => { b.pos.set(s.x[i + 1] * AU, 0, s.z[i + 1] * AU); b.spin(s.t * TAU / sys.pl[i][1]); }); }
  const ratio = () => { if (!sel) return null; const f1 = NB.fit(sim.tr[sel]), f0 = NB.fit(sim.tr[sel - 1]); if (!f1 || !f0) return null; const r = f1.P / f0.P; let best = RESN[0]; for (const q of RESN) if (Math.abs(q[0] / q[1] - r) < Math.abs(best[0] / best[1] - r)) best = q; return { r, best }; };
  function card() {
    const f = sim ? NB.fit(sim.tr[sel]) : null, rr = sim ? ratio() : null, p = sys.pl[sel];
    S.card("<h5>" + esc(sys.n + " " + p[0]) + "</h5><table><tr><td>Масс · радиус</td><td>" + p[2] + " M⊕ · " + p[6] + " R⊕</td></tr><tr><td>Транзитын тоо</td><td>" + (sim ? sim.tr[sel].length : 0) + "</td></tr><tr><td>Дундаж үе P</td><td>" + (f ? f.P.toFixed(5) + " хоног" : "?") + "</td></tr><tr><td>Дотоод хөрштэй P-ийн харьцаа</td><td>" + (rr ? rr.r.toFixed(4) + " ≈ " + rr.best[0] + ":" + rr.best[1] : "—") +
      "</td></tr><tr><td>TTV-ийн далайц</td><td>" + (f ? f.amp.toFixed(2) + " мин" : "?") + "</td></tr></table><small>Цэнхэр шугам — ажиглагчийн харааны шугам: гариг түүнийг гатлах мөч бол транзит. Од, гаригийн хэмжээг томруулсан; тойрог замын зай бодит.</small>");
  }
  function oc() { const tt = sim.tr[sel], f = NB.fit(tt); if (!f) return; const pts = [], st = Math.max(1, Math.ceil(tt.length / 300)); for (let k = 0; k < tt.length; k += st) pts.push([+tt[k].toFixed(2), +((tt[k] - f.t0 - f.P * k) * 1440).toFixed(2)]); X.plotSet(0, pts); }
  function record() {
    if (sim.t < sys.span) { pend = true; X.note("Хэмжилт " + sys.span + " хоногт хүрмэгц бүртгэнэ (одоо " + sim.t.toFixed(0) + ")."); return; }
    const f = NB.fit(sim.tr[sel]), rr = ratio(), p = sys.pl[sel], id = key + "/" + sel + "/" + mf() + "/" + Math.round(sim.t / 50); if (!f) return;
    if (!done.has(id)) { done.add(id); X.row([sys.n + " " + p[0], mf(), f.n, +f.P.toFixed(5), rr ? rr.r.toFixed(4) + " (" + rr.best[0] + ":" + rr.best[1] + ")" : "—", +sim.t.toFixed(0), +f.amp.toFixed(2)]); (amps[key + sel] = amps[key + sel] || {})[mf()] = f.amp; }
    X.step(2); if (rr) X.step(3); const a = amps[key + sel], ks = Object.keys(a);
    if (ks.length >= 3 && a[0] !== undefined) { X.step(4); X.result("Ганц гариг одоо тойрвол транзит яг тогтмол үетэй давтагдана (хөршийн масс 0 үед O−C ≈ 0). Хөрш гаригуудын <b>таталцал</b> тойрог замыг үе үе түргэсгэж, удаашруулснаар транзит хэдэн минут–цагаар эрт, орой болно — <b>TTV</b>. Далайц нь хөршийн массаар өсдөг (резонансын ойролцоо шугаман биш) тул TTV-ээс гаригийн массыг радиал хурдгүйгээр «жинлэж» болно: TRAPPIST-1-ийн долоон гаригийн массыг ингэж 3–5 %-ийн нарийвчлалтай тогтоосон. Зэргэлдээ гаригуудын үеийн харьцаа 8:5, 5:3, 3:2, 3:2, 4:3, 3:2 гэсэн <b>резонансын гинж</b> үүсгэнэ — гаригууд дискэн дотор шилжин ирж түгжигдсэний ул мөр."); }
  }
  return {
    goal: "Бодит олон гаригт системийг <b>N биеийн таталцлын загвар</b>-аар хөдөлгөж, сонгосон гаригийн транзит бүрийн цагийг бүртгэнэ. Тогтмол үеэс хазайх хазайлт (<b>TTV, O−C</b>)-ыг хэмжиж, хөрш гаригуудын масс түүнд хэрхэн нөлөөлөх, зэргэлдээ гаригуудын үе ямар <b>резонанс</b>-т байгааг тогтооно.",
    kit: ["TRAPPIST-1 (7 гариг) ба TOI-270 (3 гариг) — NASA Exoplanet Archive-ийн масс, үе, транзитын цаг", "N биеийн интегратор (4-р эрэмбийн симплектик схем, бүх биеийн харилцан таталцал)", "Транзитын цаг бүртгэгч, O−C диаграмм", "Хөрш гаригуудын массыг өөрчлөх үржүүлэгч"],
    theory: "Бие бүрт үйлчлэх хурдатгал: <b>a<sub>i</sub> = Σ G·m<sub>j</sub>·(r<sub>j</sub> − r<sub>i</sub>) / |r<sub>j</sub> − r<sub>i</sub>|³</b>. Ганц гаригийн хувьд Кеплерийн 3-р хууль: P² = 4π²a³ / G(M★ + m).<br>Транзитын цагийг шугаман эфемеридтэй харьцуулна: <b>O−C = t<sub>k</sub> − (t₀ + P·k)</b>. Хөршгүй бол O−C = 0.<br>Үеийн харьцаа j:(j−1) бүхэл тооны харьцаанд ойр бол түлхэлтүүд нэг цэгт давтагдаж хуримтлагдана; TTV-ийн «супер үе» P<sub>s</sub> = 1 / |j/P₂ − (j−1)/P₁|. TRAPPIST-1-д ≈ 490 хоног.<br>TTV-ийн далайц хөршийн массаас хамаарах тул гаригийн массыг транзитын цагаас олж болно.",
    safety: "Бүх тойрог замыг нэг хавтгайд, ажиглагчийг яг хавтгайд байна гэж үзсэн. Эхний нөхцөлийг архивын дундаж элементээс авсан тул TTV-ийн далайц, фаз бодит ажиглалттай зөвхөн эрэмбээрээ таарна. Од, гаригийн хэмжээг томруулсан; харьцангуйн онол, түрлэгийг тооцоогүй. Хугацааг хурдасгасан: дотоод гариг секундэд олон эргэнэ.",
    steps: ["Системийг ажигла: гариг бүр цэнхэр харааны шугамыг гатлах мөчид транзит бүртгэгдэнэ.", "Ажиглах гаригаа сонго (TRAPPIST-1 e–h-ийн TTV хамгийн их). O−C диаграмм хэрхэн долгиолохыг хар.", "«TTV-г бүртгэх» товчоор дундаж үе, үеийн харьцаа, TTV-ийн далайцыг хүснэгтэд оруул.", "Зэргэлдээ хоёр гаригийн үеийн харьцааг ямар бүхэл тооны харьцаанд ойр байгааг тэмдэглэ.", "Хөрш гаригуудын массыг 0, 0.5, 2 дахин болгож давтан бүртгэ: далайц хэрхэн өөрчлөгдөв?"],
    params: [
      { k: "sys", n: "Систем", opts: Object.keys(NB.SYS).map((q) => [q, NB.SYS[q].n]), v: "t1" },
      { k: "pl", n: "Ажиглах гариг", opts: ["b", "c", "d", "e", "f", "g", "h"].map((q) => [q, q]), v: "b" },
      { k: "mf", n: "Хөрш гаригуудын масс ×", opts: [[1, "×1 (бодит)"], [0, "×0 (хөршгүй)"], [0.5, "×0.5"], [2, "×2"]], v: 1 },
      { k: "rate", n: "Цагийн хурд", opts: [[30, "30 хоног/с"], [4, "4 хоног/с (ажиглах)"], [100, "100 хоног/с"]], v: 30 },
    ],
    actions: [{ k: "rec", n: "TTV-г бүртгэх", pri: true, icon: "plus" }, { k: "again", n: "Загварыг дахин эхлүүлэх", icon: "reset" }],
    chart: { x: "Хугацаа, хоног", y: "O−C, мин", type: "both", series: [{ n: "Транзитын цагийн хазайлт", c: "#e11d48" }] },
    cols: ["Гариг", "Хөршийн масс ×", "Транзит", "Дундаж P, хоног", "P / P дотоод хөрш", "Хугацаа, хоног", "TTV далайц, мин"],
    reset() { done = new Set(); amps = {}; build(); },
    onParam(k) { if (k === "sys") { build(); X.step(0); } else if (k === "rate") S.clock.rate = +X.p.rate * sys.kr; else { restart(); X.step(1); } },
    onAction(k) { if (k === "rec") record(); else { const p = pend; restart(); pend = p; } },
    tick(dt) {
      const jd = S.clock.jd; debt += clamp(jd - lastJd, 0, S.clock.rate * 0.2); lastJd = jd; if (!sim) return; let hit = 0;
      while (debt >= sim.dt) { hit |= NB.step(sim); debt -= sim.dt; }
      fl = Math.max(0, fl - dt); if (hit & (1 << sel)) { fl = 0.35; tp.copy(pls[sel].pos).setY(pls[sel].r * 2.2); }
      place(); const n = sim.tr[sel].length; if (n !== lastN && n >= 4 && (n - lastN >= 3 || S.clock.rate < 40 * sys.kr)) { lastN = n; oc(); card(); }
      if (pend && sim.t >= sys.span) { pend = false; oc(); record(); }
    },
    read() { const f = sim ? NB.fit(sim.tr[sel]) : null, tt = sim ? sim.tr[sel] : [], k = tt.length - 1; return [["Транзитын тоо", tt.length], ["Дундаж үе P", f ? f.P.toFixed(5) : "—", "хоног"], ["Сүүлийн O−C", f ? ((tt[k] - f.t0 - f.P * k) * 1440).toFixed(2) : "—", "мин"], ["TTV-ийн далайц", f ? f.amp.toFixed(2) : "—", "мин"], ["Хөршийн масс", "×" + mf()]]; },
    snap: () => ({ t: sim ? sim.t : 0 }), load() {},
  };
} };

/* ======================= m03 — Дэлхийтэй төстэй гариг ======================= */
// NASA Exoplanet Archive (pscomppars, 2026-12-24): m M⊕ (Проксима b — m·sin i; TOI-700 d-ийн масс хэмжигдээгүй → R^3.7-ийн ойролцоо үнэлгээ), r R⊕, a а.н., одны T K, R☉, M☉, lg L☉.
// Гадаргын температурын хялбар загвар (энергийн тэнцвэр + дулаан зөөлтийн хувь f; Cowan & Agol 2011, ApJ 729, 54-ийн санааг гадаргын цэгт хэрэглэв):
//   T(θ) = T₀·[(1 − f)·w(θ) + f/4]^¼ + ΔT_хүлэмж, T₀ = 393.6·[S(1 − A)]^¼ K (S — S⊕, A = 0.3); түгжээтэй: w = max(cos θ, 0); хурдан эргэдэг: w = cos(өргөрөг)/π.
//   f: агааргүй 0, 0.1 бар 0.25, 1 бар 0.6, 10 бар 0.92 — уур амьсгалын 3 хэмжээст загваруудын (Turbet et al. 2016, A&A 596, A112) чиг хандлагыг дагасан ОЙРОЛЦОО утга.
// Түгжигдэх хугацаа: t ≈ ω·a⁶·I·Q / (3·G·M★²·k₂·R⁵), I = 0.4·m·R² (Gladman et al. 1996, Icarus 122, 166); эхний эргэлт 12 цаг, Q = 100, k₂ = 0.3 гэж авав.
const EYE = {
  proxb: { n: "Проксима b", m: 1.055, r: 1.02, a: 0.04848, sn: "Центаврын Проксима", Ts: 2900, Rs: 0.141, Ms: 0.1221, lgL: -2.82102 },
  t1e: { n: "TRAPPIST-1 e", m: 0.692, r: 0.92, a: 0.02925, sn: "TRAPPIST-1", Ts: 2566, Rs: 0.1192, Ms: 0.0898, lgL: -3.25727 },
  toi700d: { n: "TOI-700 d", m: 1.65, r: 1.145, a: 0.1642, sn: "TOI-700", Ts: 3459, Rs: 0.4104, Ms: 0.417, lgL: -1.63264 },
  lhs1140b: { n: "LHS 1140 b", m: 5.6, r: 1.73, a: 0.0946, sn: "LHS 1140", Ts: 3096, Rs: 0.2159, Ms: 0.1844, lgL: -2.42022 },
  earth: { n: "Дэлхий (харьцуулах)", m: 1, r: 1, a: 1, sn: "Нар", Ts: 5772, Rs: 1, Ms: 1, lgL: 0 },
};
const ATM = { 1: ["1 бар (Дэлхий шиг)", 0.6, 373.1], 0: ["агааргүй", 0, 0], 0.1: ["0.1 бар (нимгэн)", 0.25, 319], 10: ["10 бар (зузаан)", 0.92, 453] };   // нэр, f, усны буцлах цэг K (уурын хүснэгт)
const FS_EYE = `uniform vec3 uSun; uniform vec3 uLight; uniform vec3 uUp; uniform float uAmb; uniform float uT0; uniform float uF; uniform float uGh; uniform float uLock; uniform float uWater; uniform float uTb; uniform float uTime;
varying vec3 vN; varying vec3 vP; varying vec3 vO;
${SP.GLSL.NOISE}
void main(){
  vec3 N = normalize(vN); vec3 Lv = normalize(uSun - vP); float mu = dot(N, Lv); vec3 o = normalize(vO);
  float sl = dot(N, uUp); float w = uLock > 0.5 ? max(mu, 0.0) : sqrt(max(0.0, 1.0 - sl * sl)) / 3.14159;
  float Tk = max(40.0, uT0 * pow((1.0 - uF) * w + uF * 0.25, 0.25) + uGh);
  float h = fbm(o * 2.3 + 7.1); float n2 = fbm(o * 9.0 + 3.0); float land = smoothstep(0.52, 0.56, h);
  float Te = Tk + (n2 - 0.5) * 12.0 - land * 3.0;
  float ice = smoothstep(274.5, 271.0, Te); float hot = smoothstep(uTb - 3.0, uTb + 5.0, Te);
  vec3 alb;
  if (uWater > 0.5) { alb = mix(vec3(0.02, 0.08, 0.2), mix(vec3(0.16, 0.24, 0.1), vec3(0.4, 0.33, 0.2), n2), land); alb = mix(alb, mix(vec3(0.5, 0.33, 0.2), vec3(0.66, 0.5, 0.33), n2), hot); alb = mix(alb, vec3(0.84, 0.89, 0.95) * (0.82 + 0.3 * n2), ice); }
  else alb = mix(vec3(0.3, 0.27, 0.25), vec3(0.5, 0.45, 0.4), n2) * (0.65 + 0.7 * h);
  float cl = uWater * smoothstep(0.5, 0.72, fbm(o * 4.0 + vec3(uTime * 0.02, 0.0, uTime * 0.007)) * 0.75 + 0.25 * n2) * smoothstep(278.0, 296.0, Tk) * (1.0 - hot);
  float dif = max(mu, 0.0) * smoothstep(-0.05, 0.08, mu);
  vec3 col = alb * (uLight * dif + uAmb); col = mix(col, vec3(1.0) * (uLight * dif + uAmb), cl * 0.8);
  gl_FragColor = vec4(col, 1.0);${SP.GLSL.END}}`;
MODES.m03 = { title: "Дэлхийтэй төстэй гариг", scene: { unit: 1e6, sky: { mw: 0.5 }, ambient: 0.02 }, make(S, X) {
  const T = S.T; let p = EYE.proxb, key = "", pb = null, star = null, spin = 0, meas = {}, done = new Set(), zones = new Set(), rnd = SP.rng(23), lastT = NaN;
  const u = { uSun: { value: new T.Vector3() }, uLight: { value: new T.Color(1, 1, 1) }, uUp: { value: new T.Vector3(0, 1, 0) }, uAmb: { value: 0.085 }, uT0: { value: 300 }, uF: { value: 0.6 }, uGh: { value: 33 }, uLock: { value: 1 }, uWater: { value: 1 }, uTb: { value: 373 }, uTime: { value: 0 } };
  const mat = new T.ShaderMaterial({ vertexShader: VS_N, fragmentShader: FS_EYE, uniforms: u, defines: { OCT: S.lo ? 3 : 5 } }); S.onDispose(() => mat.dispose());
  const ring = new T.Mesh(new T.RingGeometry(0.05, 0.075, 40), new T.MeshBasicMaterial({ color: 0xffd166, side: T.DoubleSide, transparent: true, opacity: 0.95, depthWrite: false })); ring.renderOrder = 7; S.root.add(ring);
  const dot = new T.Mesh(new T.CircleGeometry(0.018, 20), ring.material); ring.add(dot);
  const mp = new T.Vector3(), ph = new T.Vector3(), ZA = new T.Vector3(0, 0, 1), mk = S.mark(() => mp, "", { color: "#fde68a" });
  const atm = () => (ATM[X.p.atm] ? +X.p.atm : 1), lock = () => !!X.p.lock, Sx = () => Math.pow(10, p.lgL) / (p.a * p.a), T0 = () => 393.6 * Math.pow(Sx() * 0.7, 0.25), gh = () => (atm() === 0 ? 0 : +X.p.gh);
  const Tk = (th) => { const f = ATM[atm()][1], w = lock() ? Math.max(Math.cos(th * D2R), 0) : Math.sin(th * D2R) / Math.PI; return Math.max(40, T0() * Math.pow((1 - f) * w + f / 4, 0.25) + gh()); };
  const state = (t) => (atm() === 0 ? "хуурай чулуу (агааргүй)" : t < 273.15 ? "мөс" : t < ATM[atm()][2] ? "шингэн ус" : "уур");
  const tlock = () => { const om = TAU / (12 * 3600), a = p.a * C.AU, m = p.m * C.Mearth, R = p.r * C.Rearth, Ms = p.Ms * C.Msun; return om * Math.pow(a, 6) * 0.4 * m * 100 / (3 * C.G * Ms * Ms * 0.3 * R * R * R) / C.YEAR; };
  const cfg = () => key + "|" + atm() + "|" + gh() + "|" + (lock() ? 1 : 0);
  function probe() {
    const th = +X.p.th * D2R; if (lock()) ph.set(-Math.cos(th), 0, Math.sin(th)); else ph.set(0, Math.cos(th), Math.sin(th));
    if (pb) { ring.position.copy(ph).multiplyScalar(pb.r * 1.012); ring.scale.setScalar(pb.r); ring.quaternion.setFromUnitVectors(ZA, ph); mp.copy(ph).multiplyScalar(pb.r * 1.16); }
    const t = Tk(+X.p.th); if (t !== lastT) { lastT = t; mk.set("θ = " + (+X.p.th).toFixed(0) + "° · " + t.toFixed(0) + " K (" + (t - 273.15).toFixed(0) + " °C) · " + state(t)); } S.V.wake();
  }
  function uni() { u.uT0.value = T0(); u.uF.value = ATM[atm()][1]; u.uGh.value = gh(); u.uLock.value = lock() ? 1 : 0; u.uWater.value = atm() === 0 ? 0 : 1; u.uTb.value = ATM[atm()][2] || 373; lastT = NaN; probe(); card(); plot(); }
  function body() {
    if (pb) pb.remove(); const a = atm(); pb = S.body({ k: "pl", n: p.n, r: p.r * RE, proc: "rocky", color: "#6b6b6b", atm: a ? ["#8fb8ff", a >= 10 ? 1.3 : a >= 1 ? 1.0 : 0.45, a >= 10 ? 0.045 : 0.028] : null });
    pb.mesh.material = mat; S.lit(pb.mesh); const prev = pb.mesh.onBeforeRender; pb.mesh.onBeforeRender = function (r, sc, c) { u.uUp.value.set(0, 1, 0).transformDirection(c.matrixWorldInverse); u.uTime.value = S.t; prev.apply(this, arguments); };
  }
  function build() {
    key = EYE[X.p.planet] ? X.p.planet : "proxb"; p = EYE[key]; if (star) star.remove();
    star = S.star({ k: "star", n: p.sn, r: p.Rs * RSUN, pos: [-p.a * AUK, 0, 0], temp: p.Ts, spots: p.Ts < 4000 ? 0.5 : 0.3, gain: S.lo ? 1.5 : 1.1, corona: { size: 2.6, k: 0.2, rays: 0.5 } }); S.setSun({ color: tempHex(lerp(p.Ts, 6500, 0.5)) });
    body(); uni(); S.frame({ center: [pb.r * 0.5, 0, 0], w: pb.r * 4.6, h: pb.r * 3.0, dir: [-0.3, 0.28, 0.9] }, 0);
  }
  function card() { const tl = tlock(); S.card("<h5>" + esc(p.n) + "</h5><table><tr><td>Од</td><td>" + esc(p.sn) + ", " + fmt.num(p.Ts, 4) + " K</td></tr><tr><td>Одны урсгал</td><td>" + Sx().toFixed(2) + " S⊕</td></tr><tr><td>Одны харагдах диаметр</td><td>" + (2 * Math.atan(p.Rs * RSUN / (p.a * AUK)) * R2D).toFixed(2) + "° (Нар: 0.53°)</td></tr><tr><td>Түгжигдэх хугацаа</td><td>≈ " + fmt.sci(tl, 2) + " жил</td></tr><tr><td>Од доорх цэг</td><td>" + Tk(lock() ? 0 : 90).toFixed(0) + " K</td></tr><tr><td>" + (lock() ? "Шөнийн тал" : "Туйл") + "</td><td>" + Tk(lock() ? 180 : 0).toFixed(0) + " K</td></tr></table><small>" + (lock() ? "Гариг одондоо үргэлж нэг талаараа харна: мөнхийн өдөр, мөнхийн шөнө." : "Хурдан эргэдэг гариг: температур өргөргөөр бүсчилнэ.") + " Шар цагираг — хэмжих цэг.</small>"); }
  /* 0 — одоогийн тохиргоо; 1 — бусад хэмжсэн тохиргоо бүр тусдаа муруй (NaN цэгээр тасалсан), хүснэгттэй адил хуримтлагдана. */
  function plot() { const srt = (m) => [...m.entries()].sort((a, b) => a[0] - b[0]).map(([a, b]) => [a, +(b - 273.15).toFixed(1)]), c = cfg(), m = meas[c], o = [];
    for (const k of Object.keys(meas)) if (k !== c && meas[k].size) { if (o.length) o.push([NaN, NaN]); o.push(...srt(meas[k])); }
    X.plotSet(0, m ? srt(m) : []); X.plotSet(1, o); }
  function measure() {
    const th = +X.p.th, t = Tk(th) + (rnd() - 0.5), id = cfg() + "|" + th, m = meas[cfg()] = meas[cfg()] || new Map(); m.set(th, t); plot();
    if (!done.has(id)) { done.add(id); X.row([p.n, ATM[atm()][0], th, +t.toFixed(1), +(t - 273.15).toFixed(1), state(t)]); } X.step(1); if (m.size >= 5) X.step(2);
  }
  function zone() {
    const m = meas[cfg()]; if (!m || m.size < 5) { X.note("Энэ тохиргоонд дор хаяж 5 цэгт (өдрийн талаас шөнийн тал хүртэл) температур хэмжинэ үү."); return; }
    if (atm() === 0) { X.note("Агаар мандалгүй гаригт даралт үгүй тул шингэн ус тогтохгүй — зурвас алга."); return; }
    const pts = [...m.entries()].sort((a, b) => a[0] - b[0]), lo = 273.15, hi = ATM[atm()][2], liq = (t) => t >= lo && t < hi; let area = 0, th1 = NaN, th2 = NaN;
    for (let i = 0; i < pts.length - 1; i++) { const [a, ta] = pts[i], [b, tb] = pts[i + 1], cut = [a, b]; for (const lv of [lo, hi]) if ((ta - lv) * (tb - lv) < 0) cut.push(a + (lv - ta) / (tb - ta) * (b - a)); cut.sort((x, y) => x - y);
      for (let j = 0; j < cut.length - 1; j++) { const mid = (cut[j] + cut[j + 1]) / 2, tm = ta + (mid - a) / (b - a) * (tb - ta); if (liq(tm)) { area += (Math.cos(cut[j] * D2R) - Math.cos(cut[j + 1] * D2R)) / 2; if (!(th1 <= cut[j])) th1 = cut[j]; th2 = cut[j + 1]; } } }
    const id = cfg(), txt = area > 0 ? "шингэн ус: θ = " + th1.toFixed(0) + "–" + th2.toFixed(0) + "°, гадаргын " + (area * 100).toFixed(0) + " %" : "шингэн усны зурвас алга";
    if (!zones.has(id)) { zones.add(id); X.row([p.n, ATM[atm()][0] + (lock() ? " · түгжээтэй" : " · эргэдэг"), area > 0 ? th1.toFixed(0) + "–" + th2.toFixed(0) : "—", "—", "—", txt]); }
    X.note(p.n + ": " + txt + "."); X.step(3);
    if (zones.size >= 3) { X.step(4); X.result("Улаан одойн амьдрах бүс одондоо маш ойр тул гаригууд хэдхэн зуун мянган–сая жилд <b>түрлэгээр түгжигдэнэ</b>. Агаар мандал нимгэн бол од доорх цэгийн орчим л гэсэж, тойроод мөсөн бүрхүүл тогтсон <b>«нүдэн алим» гариг</b> үүснэ; шөнийн тал −100 °C-аас хүйтэн. Зузаан агаар мандал (том f) дулааныг шөнийн тал руу зөөж ялгааг арилгана — хүлэмжийн нөлөө хүчтэй бол бүх гадарга гэснэ. Агааргүй бол шингэн ус огт тогтохгүй. Тиймээс «амьдрах бүсэд байна» гэдэг хангалтгүй: <b>агаар мандал, эргэлтийн горим</b> шийднэ."); }
  }
  return {
    goal: "Улаан одойн амьдрах бүс дэх гаригууд одондоо <b>түрлэгээр түгжигдэж</b>, нэг тал нь мөнхийн өдөр, нөгөө нь мөнхийн шөнө болдог. Гадаргын янз бүрийн цэгт температурыг хэмжиж, агаар мандлын зузаан ба хүлэмжийн нөлөө <b>шингэн усны зурвас</b>-ыг хэрхэн өөрчлөхийг тогтооно.",
    kit: ["Амьдрах бүсийн бодит гаригууд: Проксима b, TRAPPIST-1 e, TOI-700 d, LHS 1140 b; харьцуулах Дэлхий", "Гадаргын температурын зураглал (далай, мөс, хуурай газар)", "Шар цагираг — зөөврийн термометр: одны зенитийн өнцөг θ-оор байрлуулна", "T(θ) график: 0 °C ба буцлах цэгийн шугам"],
    theory: "Гаригт ирэх урсгал S = L / a². Од яг толгой дээр байх цэгт (θ = 0) дулаан зөөлтгүй үед <b>T₀ = 393.6·[S(1 − A)]<sup>1/4</sup></b> K.<br>Агаар мандал дулааны f хувийг гариг даяар тараана: <b>T(θ) = T₀·[(1 − f)·cos θ + f/4]<sup>1/4</sup> + ΔT<sub>хүлэмж</sub></b> (шөнийн талд cos θ → 0). f: агааргүй 0, 1 бар ≈ 0.6, 10 бар ≈ 0.9.<br>Хурдан эргэдэг гаригт cos θ-ийн оронд хоногийн дундаж cos φ / π (φ — өргөрөг) орно.<br><b>Түгжигдэх хугацаа</b> t ∝ a⁶ / M★²: одондоо 20 дахин ойр гариг 6 × 10⁷ дахин хурдан түгжигдэнэ. Шингэн усны талбайн хувь = (cos θ₁ − cos θ₂) / 2.",
    safety: "Температурын загвар — энергийн тэнцвэрийн хялбар томьёо: далайн урсгал, үүлний эргэх холбоо, мөсний альбедо, салхины бүтцийг тооцоогүй; f-ийн утга ойролцоо. Альбедо 0.3 гэж тогтоосон. Эдгээр гаригийн агаар мандал байгаа эсэх нь одоогоор тодорхойгүй — гадаргын төрх таамаг дүрслэл. Гариг, одны хэмжээ, зай бодит харьцаатай.",
    steps: ["Гаригаа сонгож тойрон нис: гэрэлтэй тал, шөнийн тал, мөсний заагийг ажигла.", "θ гулсуулагчаар термометрийг од доорх цэгээс (0°) шөнийн тал (180°) хүртэл шилжүүлж, «Температурыг хэмжих» товчоор дор хаяж 5 цэгт хэмж.", "Графикаас 0 °C-ийг огтлох өнцгийг ол.", "«Шингэн усны зурвасыг тооцох» товчоор зурвасын өнцөг, талбайн хувийг бүртгэ.", "Агаар мандлын даралт, хүлэмжийн нөлөө, түгжээг өөрчилж дор хаяж 3 тохиргоог харьцуул."],
    params: [
      { k: "planet", n: "Гариг", opts: Object.keys(EYE).map((q) => [q, EYE[q].n]), v: "proxb" },
      { k: "atm", n: "Агаар мандал", opts: Object.keys(ATM).sort((a, b) => (a === "1" ? -1 : b === "1" ? 1 : a - b)).map((q) => [+q, ATM[q][0]]), v: 1 },
      { k: "gh", n: "Хүлэмжийн нөлөө ΔT", u: "K", min: 0, max: 150, step: 1, v: 33 },
      { k: "th", n: "Термометрийн байрлал θ", u: "°", min: 0, max: 180, step: 5, v: 40 },
      { k: "lock", n: "Түрлэгийн түгжээ", bool: true, v: true },
    ],
    actions: [{ k: "meas", n: "Температурыг хэмжих", pri: true, icon: "plus" }, { k: "zone", n: "Шингэн усны зурвасыг тооцох", icon: "check" }],
    chart: { x: "θ, °", y: "T, °C", type: "both", series: [{ n: "Одоогийн тохиргоо", c: "#e11d48" }, { n: "Өмнөх тохиргоонууд", c: "#94a3b8" }], lines: [{ y: 0, n: "0 °C", c: "#2563eb" }, { y: 100, n: "100 °C", c: "#d97706" }] },
    cols: ["Гариг", "Агаар мандал", "θ, °", "T, K", "T, °C", "Төлөв"],
    reset() { meas = {}; done = new Set(); zones = new Set(); rnd = SP.rng(23); build(); },
    onParam(k) { if (k === "planet") { X.setParam("lock", EYE[X.p.planet] ? X.p.planet !== "earth" : true); build(); X.step(0); } else if (k === "atm") { body(); uni(); } else if (k === "th") probe(); else uni(); },
    onAction(k) { if (k === "meas") measure(); else zone(); },
    tick(dt) { if (!lock()) { spin += dt * 0.25; if (pb) pb.spin(spin); } },
    read() { const t = Tk(+X.p.th); return [["Цэгийн температур", t.toFixed(0), "K"], ["Цельсээр", (t - 273.15).toFixed(0), "°C"], ["Усны төлөв", state(t)], ["Одны урсгал", Sx().toFixed(2), "S⊕"], ["Өдөр − шөнийн зөрүү", (Tk(lock() ? 0 : 90) - Tk(lock() ? 180 : 0)).toFixed(0), "K"]]; },
    snap: () => ({ s: spin }), load(s) { if (s && Number.isFinite(s.s)) spin = s.s; },
  };
} };

/* ======================= m04 — Супер дэлхий ======================= */
// Агаар мандлын фото-ууршилт (энергиэр хязгаарлагдсан алдагдал): ṁ = η·π·F_XUV·R³ / (G·M), η = 0.1 (Owen & Wu 2017, ApJ 847, 29).
// Одны XUV гэрэлтэлт: L_XUV / L = 10^−3.5 (ханасан үе), дараа нь ∝ t^−1.5; ханах үе Нар төст одонд ≈ 0.1, M одойд ≈ 1 тэрбум жил (ойролцоо).
// Радиус: цөм R = M^(1/3.7) R⊕ (Zeng et al. 2016); H/He бүрхүүл R_env = 2.06·M^−0.21·(f/5%)^0.59·S^0.044·(t/5 тэрбум жил)^−0.18 R⊕ (Lopez & Fortney 2014, ApJ 792, 1).
// Радиусын хөндий 1.5–2.0 R⊕: Fulton et al. 2017, AJ 154, 109. Бодит гаригийн урсгал, радиус — NASA Exoplanet Archive (lg L, a, R).
const EV = {
  N: 400, tAt: (i) => 0.01 * Math.pow(500, i / 400),   // 10 сая жил → 5 тэрбум жил (тэрбум жилээр)
  rc: (M) => Math.pow(M, 1 / 3.7),
  renv: (M, f, Sx, age) => (f > 1e-5 ? 2.06 * Math.pow(M, -0.21) * Math.pow(f / 0.05, 0.59) * Math.pow(Sx, 0.044) * Math.pow(age / 5, -0.18) : 0),
  fx: (Sx, t, ts) => 1361 * Sx * Math.pow(10, -3.5) * (t < ts ? 1 : Math.pow(t / ts, -1.5)),   // Вт/м²
  mdot(M, f, Sx, t, ts) { if (!(f > 1e-5)) return 0; const R = (EV.rc(M) + EV.renv(M, f, Sx, t)) * 6.371e6; return 0.1 * Math.PI * EV.fx(Sx, t, ts) * R * R * R / (6.674e-11 * M * (1 + f) * 5.972e24); },   // кг/с
  step(st, M, Sx, ts) { const t0 = EV.tAt(st.i), t1 = EV.tAt(st.i + 1); st.f = Math.max(0, st.f - EV.mdot(M, st.f, Sx, t0, ts) * (t1 - t0) * 1e9 * 3.156e7 / (M * 5.972e24)); if (st.f <= 1e-4) { st.f = 0; if (st.strip == null) st.strip = t1; } st.i++; st.t = t1; },
  run(M, f0, Sx, ts) { const st = { i: 0, f: f0, t: 0.01, strip: null }; while (st.i < EV.N) EV.step(st, M, Sx, ts); return st; },
};
const VREAL = [["Kepler-36 b", 0.51005, 0.11419, 1.498], ["Kepler-36 c", 0.51005, 0.12692, 3.679], ["55 Cancri e", -0.19695, 0.01544, 1.875], ["Kepler-10 b", 0.05467, 0.01685, 1.47], ["Kepler-78 b", -0.49785, 0.00901, 1.201], ["GJ 1214 b", -2.40894, 0.01505, 2.733],
  ["K2-18 b", -1.59688, 0.1429, 2.37], ["TOI-270 b", -1.7122, 0.03197, 1.28], ["TOI-270 c", -1.7122, 0.04526, 2.33], ["TOI-270 d", -1.7122, 0.0721, 2.0], ["LHS 1140 b", -2.42022, 0.0946, 1.73], ["TRAPPIST-1 b", -3.25727, 0.01154, 1.116]];   // нэр, lg L☉, a а.н., R⊕
const VST = { g: { n: "Нар төст од (G)", Ts: 5772, Ls: 1, Rs: 1, ts: 0.1 }, m: { n: "Улаан одой (M)", Ts: 3400, Ls: 0.02, Rs: 0.35, ts: 1.0 } };
MODES.m04 = { title: "Супер дэлхий", scene: { unit: 1e6, clock: { jd: C.J2000, rate: 1, show: true }, sky: { mw: 0.5 }, ambient: 0.02 }, make(S, X) {
  let star = null, env = null, core = null, wind = null, halo = null, st = null, run = false, fi = 0, evo = [], nol = [], done = new Set(), sk = "", spin = 0;
  const M = () => +X.p.mc, f0 = () => +X.p.f0 / 100, Sx = () => Math.pow(10, +X.p.lgs), sv = () => VST[X.p.star] || VST.g, Teq = () => 278.5 * Math.pow(Sx() * 0.7, 0.25);
  const Rn = () => EV.rc(M()) + EV.renv(M(), st.f, Sx(), st.t);
  S.clock.text = () => (st ? "Системийн нас: " + (st.t < 1 ? fmt.num(st.t * 1000, 3) + " сая жил" : st.t.toFixed(2) + " тэрбум жил") : "");
  function bodies() {
    for (const o of [env, core]) o?.remove(); const tq = Teq();
    core = S.body({ k: "core", n: "Чулуун цөм (" + M() + " M⊕)", r: EV.rc(M()) * RE, seed: 3, ...look(1.2, tq) });
    env = S.body({ k: "env", n: "Хийн бүрхүүлтэй гариг", r: RE, seed: 8, ...look(2.5, tq), atm: [tq > 450 ? "#c9c2f0" : "#9fd8f5", S.lo ? 0.6 : 1.0, 0.06] }); sk = M() + "/" + (tq > 1300 ? 2 : tq > 450 ? 1 : 0);
  }
  function init(frame) {
    const s = sv(), a = Math.sqrt(s.Ls / Sx()) * AUK, key = X.p.star + "";
    if (!star || star.sk !== key) { star?.remove(); star = S.star({ k: "star", n: s.n, r: s.Rs * RSUN, temp: s.Ts, spots: 0.5, gain: S.lo ? 1.5 : 1.1, corona: { size: 3, k: 0.25, rays: 0.6 } }); star.sk = key; S.setSun({ color: tempHex(lerp(s.Ts, 6500, 0.5)) }); }
    star.pos.set(-a, 0, 0); const tq = Teq(); if (!env || sk !== M() + "/" + (tq > 1300 ? 2 : tq > 450 ? 1 : 0)) bodies();
    st = { i: 0, f: f0(), t: 0.01, strip: null }; run = false; fi = 0; upd(); card();
    if (frame) { const r = Rn() * RE; S.frame({ center: [r * 1.7, 0, 0], w: r * 9, h: r * 5, dir: [-0.5, 0.2, 0.84] }, 0); }
  }
  function upd() {
    const has = st.f > 0, r = Rn() * RE; env.show(has); core.show(!has); if (has) env.setR(r);
    const md = EV.mdot(M(), st.f, Sx(), st.t, sv().ts), g = has ? clamp((Math.log10(Math.max(md, 1)) - 4.5) / 4.5, 0, 1) : 0;
    wind.points.visible = g > 0.01; wind.points.scale.setScalar(r); wind.u.uGain.value = g * (S.lo ? 0.55 : 0.3); wind.u.uSize.value = r * 0.022; halo.visible = g > 0.01; halo.material.uniforms.uSize.value = r * 3.4; halo.material.uniforms.uK.value = g * (S.lo ? 0.17 : 0.16); S.V.wake();
  }
  function card() {
    const md = EV.mdot(M(), st.f, Sx(), st.t, sv().ts);
    S.card("<h5>" + (st.f > 0 ? "Хийн бүрхүүлтэй гариг" : "Нүцгэн чулуун цөм") + "</h5><table><tr><td>Радиус</td><td>" + Rn().toFixed(2) + " R⊕</td></tr><tr><td>Бүрхүүлийн масс</td><td>" + (st.f * 100).toFixed(2) + " %</td></tr><tr><td>Алдагдал</td><td>" + (md > 0 ? fmt.sci(md, 2) + " кг/с" : "0") + "</td></tr><tr><td>Тэнцвэрийн T</td><td>" + Teq().toFixed(0) + " K</td></tr>" + (st.strip != null ? "<tr><td>Бүрхүүлээ алдсан нас</td><td>" + ageS(st.strip) + "</td></tr>" : "") + "</table><small>Цайвар урсгал — одны рентген, хэт ягаан туяанд халж сансарт алдагдаж буй устөрөгч (дүрслэл). Одны зай бодит.</small>");
  }
  const ageS = (t) => (t < 1 ? fmt.num(t * 1000, 3) + " сая жил" : t.toFixed(2) + " тэрбум жил");
  const kind = (f, R) => (R - EV.rc(M()) < 0.05 ? "нүцгэн супер-Дэлхий" : R > 2 ? "дэд-Далайн ван" : "нимгэн бүрхүүлтэй");
  function addRow(lgs, fin, id, ev) {
    if (done.has(id)) return false; done.add(id); const sx = Math.pow(10, lgs), R0 = EV.rc(M()) + EV.renv(M(), f0(), sx, 0.01), R1 = EV.rc(M()) + EV.renv(M(), fin.f, sx, 5), Rn0 = EV.rc(M()) + EV.renv(M(), f0(), sx, 5);
    X.row([M(), +(f0() * 100).toFixed(1), +sx.toPrecision(3), sv().n.split(" (")[0], +R0.toFixed(2), +R1.toFixed(2), +(fin.f * 100).toFixed(2), kind(fin.f, R1) + (fin.strip != null ? " (" + ageS(fin.strip) + "д)" : "")]);
    evo.push([+lgs.toFixed(2), +R1.toFixed(3)]); nol.push([+lgs.toFixed(2), +Rn0.toFixed(3)]); if (evo.length > 80) { evo.shift(); nol.shift(); } X.plotSet(0, evo); X.plotSet(1, nol); if (ev) X.step(ev); return true;
  }
  function concl() { const hasB = evo.some((q) => q[1] < 1.9), hasG = evo.some((q) => q[1] > 2.0); if (evo.length >= 6 && hasB && hasG) { X.step(4); X.result("Одондоо ойр (их урсгалтай) гаригийн H/He бүрхүүл эхний <b>100 сая жилд</b> — одны рентген, хэт ягаан идэвх хамгийн өндөр үед — бүрэн хуулагдаж, <b>нүцгэн чулуун супер-Дэлхий</b> (≈ 1.2–1.7 R⊕) үлдэнэ. Хол гариг бүрхүүлээ хадгалж <b>дэд-Далайн ван</b> (≈ 2–4 R⊕) хэвээр үлдэнэ. Массын ердөө 1–3 %-ийн бүрхүүл радиусыг бараг хоёр дахин нэмдэг тул завсрын хэмжээ тогтворгүй: 1.5–2.0 R⊕-д гариг цөөн — Kepler дурангийн нээсэн <b>радиусын хөндий</b>. Хүнд цөм бүрхүүлээ илүү сайн барина; Kepler-36 b, c хоёр бараг нэг зайд байвч ийм учраас тэс өөр."); } }
  return {
    goal: "<b>Супер-Дэлхий</b> (1–1.7 R⊕) ба <b>дэд-Далайн ван</b> (2–4 R⊕) хоёрын хооронд гариг цөөн байдаг — «радиусын хөндий». Чулуун цөм дээрх устөрөгч-гелийн бүрхүүлийг одны рентген, хэт ягаан туяа 5 тэрбум жилийн турш хэрхэн хуулахыг загварчилж, хөндий яагаад үүсдгийг тогтооно.",
    kit: ["Чулуун цөм (1–10 M⊕) + H/He бүрхүүл (массын 0.5–20 %)", "Од: Нар төст эсвэл улаан одой — XUV идэвхийн түүхтэй", "Энергиэр хязгаарлагдсан алдагдлын загвар, хувьслын цаг (10 сая → 5 тэрбум жил)", "Радиус–урсгалын диаграмм: бодит гаригууд (NASA Exoplanet Archive), 1.5–2.0 R⊕ хөндий"],
    theory: "Одны XUV цацраг агаар мандлын дээд давхаргыг халааж хийг гаригийн таталцлаас гаргана: <b>ṁ = η·π·F<sub>XUV</sub>·R³ / (G·M)</b>, η ≈ 0.1.<br>Залуу одны XUV гэрэлтэлт L<sub>XUV</sub> ≈ 10<sup>−3.5</sup> L (эхний ≈ 100 сая жил), дараа нь t<sup>−1.5</sup>-аар буурна — алдагдлын ихэнх нь эрт үед болно.<br>Гаригийн радиус = цөм M<sup>1/3.7</sup> R⊕ + бүрхүүл. Массын 1 %-ийн H/He бүрхүүл радиусыг ≈ 0.5–1 R⊕-ээр нэмнэ.<br>Бүрхүүл хуулагдах тусам хөнгөрч хурдан алдагдах тул гариг «бүрхүүлтэй» эсвэл «нүцгэн» гэсэн хоёр төлөвт хуваагдана.",
    safety: "Загвар ойролцоо: алдагдлын үр ашиг η тогтмол, цөмийн дулаанаар хөөгдөх механизм, гаригийн шилжилтийг тооцоогүй. Радиусын томьёог 1–20 M⊕, 5 тэрбум жилийн орчимд тохируулсан. Алдагдаж буй хийн урсгал дүрслэл (бодит устөрөгчийн сүүл хэт ягаан туяанд л харагдана). Цагийг логарифм хуваариар гүйлгэнэ.",
    steps: ["Цөмийн масс, бүрхүүлийн хувь, одны урсгалыг сонго.", "«Хувьслыг эхлүүлэх» товчийг дарж гариг 5 тэрбум жилд хэрхэн агшихыг ажигла.", "Урсгалыг өөрчилж (10, 100, 1000 S⊕) давт: аль зайд бүрхүүл бүрэн хуулагдав?", "«Урсгалын цувааг тооцох» товчоор 8 зайд нэгэн зэрэг тооцож диаграммд хөндий гарч ирэхийг хар.", "Цөмийн массыг 2 ба 8 M⊕ болгож, улаан одойг сонгож харьцуул."],
    params: [
      { k: "mc", n: "Цөмийн масс", u: "M⊕", min: 1, max: 10, step: 0.5, v: 3 },
      { k: "f0", n: "Эхний H/He бүрхүүл", u: "%", min: 0.5, max: 20, step: 0.5, v: 3 },
      { k: "lgs", n: "Одны урсгал lg(S/S⊕)", min: 0.5, max: 3.2, step: 0.05, v: 2 },
      { k: "star", n: "Од", opts: Object.keys(VST).map((q) => [q, VST[q].n]), v: "g" },
    ],
    actions: [{ k: "go", n: "Хувьслыг эхлүүлэх", pri: true, icon: "play" }, { k: "sweep", n: "Урсгалын цувааг тооцох", icon: "shuffle" }],
    chart: { x: "lg (S / S⊕)", y: "Радиус, R⊕", type: "scatter", series: [{ n: "5 тэрбум жилийн дараа", c: "#e11d48" }, { n: "Алдагдалгүй бол", c: "#94a3b8" }, { n: "Бодит гаригууд", c: "#16a34a" }], lines: [{ y: 1.5, n: "", c: "#d97706" }, { y: 2.0, n: "радиусын хөндий", c: "#d97706" }] },
    cols: ["Цөм, M⊕", "f₀, %", "S, S⊕", "Од", "R (10 сая жил)", "R (5 тэрбум жил)", "Үлдсэн бүрхүүл, %", "Төрөл"],
    reset() { evo = []; nol = []; done = new Set(); if (!wind) wind = S.wind({ n: S.lo ? 5000 : 14000, rMin: 0.98, rMax: 6.5, speed: 0.2, color: "#a9cfff", size: 1, gain: 1, cone: { dir: [1, 0.03, 0], angle: 36 }, seed: 5 }); halo = S.glow([0, 0, 0], { size: 1, color: "#9cc4ff", k: 0.3, fall: 2.2 });
      X.plotClear(); init(true); X.plotSet(2, VREAL.map((q) => [+(q[1] - 2 * Math.log10(q[2])).toFixed(2), q[3]])); },
    onParam(k) { init(k === "star"); X.step(0); },
    onAction(k) {
      if (k === "go") { init(true); run = true; X.step(1); return; }
      let n = 0; for (let j = 0; j < 8; j++) { const lgs = 0.6 + j * 0.35; if (addRow(lgs, EV.run(M(), f0(), Math.pow(10, lgs), sv().ts), M() + "/" + f0() + "/" + lgs.toFixed(2) + "/" + X.p.star, 3)) n++; } if (!n) X.note("Энэ цуваа бүртгэгдсэн. Цөмийн масс эсвэл бүрхүүлийг өөрчилнө үү."); concl();
    },
    tick(dt) {
      spin += dt * 0.08; env?.spin(spin); core?.spin(spin * 0.6);
      if (run) { fi += dt * EV.N / 6; let ch = false; while (st.i < Math.min(EV.N, Math.floor(fi))) { EV.step(st, M(), Sx(), sv().ts); ch = true; }
        if (ch) { upd(); if (st.i % 8 === 0 || st.i >= EV.N) card(); }
        if (st.i >= EV.N) { run = false; { const r = Rn() * RE; S.frame({ center: [r * 1.7, 0, 0], w: r * 9, h: r * 5, dir: [-0.5, 0.2, 0.84] }, 1.5); }   // эцсийн (агшсан) гариг руу ойртуулна
          addRow(+X.p.lgs, st, M() + "/" + f0() + "/" + (+X.p.lgs).toFixed(2) + "/" + X.p.star, 2); X.note(st.f > 0 ? "5 тэрбум жилийн дараа бүрхүүлийн " + (st.f * 100).toFixed(2) + " % үлдэж, R = " + Rn().toFixed(2) + " R⊕." : "Бүрхүүл " + ageS(st.strip) + "д бүрэн хуулагдаж, " + Rn().toFixed(2) + " R⊕ чулуун цөм үлдлээ."); concl(); } }
    },
    read() { const md = st ? EV.mdot(M(), st.f, Sx(), st.t, sv().ts) : 0; return [["Нас", st ? (st.t < 1 ? fmt.num(st.t * 1000, 3) + " сая" : st.t.toFixed(2) + " тэрбум") : "—", "жил"], ["Радиус", st ? Rn().toFixed(2) : "—", "R⊕"], ["Бүрхүүл", st ? (st.f * 100).toFixed(2) : "—", "%"], ["Массын алдагдал", md > 0 ? fmt.sci(md, 2) : "0", "кг/с"], ["XUV урсгал", st ? fmt.num(EV.fx(Sx(), st.t, sv().ts), 3) : "—", "Вт/м²"], ["Тэнцвэрийн T", Teq().toFixed(0), "K"]]; },
    busy: () => run, snap: () => ({}), load() {},
  };
} };

/* ======================= m05 — Халуун Бархасбадь ======================= */
// P, a/R★, R, одны T, R★ — NASA Exoplanet Archive (pscomppars, 2026-12-24). «Байгалийн» параметрүүд (A — Бондын альбедо, eps — дулаан зөөлт, del — халуун толбоны зүүн шилжилт °)
// нь хэвлэгдсэн фазын муруйн үр дүнд ОЙРОЛЦООГООР тааруулсан загварын утга:
//   HD 189733 b: өдөр ≈ 1210 K, шөнө ≈ 970 K, шилжилт 16 ± 6° (Knutson et al. 2007, Nature 447, 183); HD 209458 b: ≈ 1500 / 970 K, 41 ± 6° (Zellem et al. 2014, ApJ 790, 53);
//   WASP-43 b: шөнийн тал маш хүйтэн, 12° (Stevenson et al. 2014, Science 346, 838); WASP-18 b: дулаан зөөлт бараг үгүй, шилжилт ≈ 0 (Maxted et al. 2013, MNRAS 428, 2645).
// Загвар: T_өдөр = T₀(1−A)^¼(2/3 − 5ε/12)^¼, T_шөнө = T₀(1−A)^¼(ε/4)^¼, T₀ = T★/√(a/R★) (Cowan & Agol 2011, ApJ 729, 54);
//   зураглал T⁴(λ, φ) = T_ш⁴ + (T_ө⁴ − T_ш⁴)·max(0, cos(λ − δ))·cos φ; урсгалыг 4.5 мкм-ийн Планкийн функцээр диск дээгүүр интегралчилна.
const HJ = {
  hd189: { n: "HD 189733 b", P: 2.21857567, aR: 8.84, r: 12.666, Ts: 5052, Rs: 0.75, A: 0.2, eps: 0.6, del: 16 },
  hd209: { n: "HD 209458 b", P: 3.52474859, aR: 8.81, r: 15.581, Ts: 6091, Rs: 1.19, A: 0.45, eps: 0.36, del: 41 },
  w43: { n: "WASP-43 b", P: 0.813475, aR: 4.86, r: 10.424, Ts: 4400, Rs: 0.6, A: 0.2, eps: 0.05, del: 12 },
  w18: { n: "WASP-18 b", P: 0.94145223, aR: 3.48, r: 13.899, Ts: 6432, Rs: 1.319, A: 0.05, eps: 0.02, del: 3 },
};
const PC = {
  NP: 120, NL: 48, NB: 14, c2: 14387.77 / 4.5, bl: (T) => 1 / Math.expm1(PC.c2 / T), b: new Float64Array(48),
  k: (h) => h.r * RE / (h.Rs * RSUN),
  temps(h, eps) { const T0 = h.Ts / Math.sqrt(h.aR) * Math.pow(1 - h.A, 0.25); return { Td: T0 * Math.pow(2 / 3 - 5 * eps / 12, 0.25), Tn: T0 * Math.pow(Math.max(eps, 1e-4) / 4, 0.25) }; },
  half: (h) => Math.asin(Math.min(1, 0.85 * (1 + PC.k(h)) / h.aR)) / TAU,   // транзит/хиртэлтийн хагас үргэлжлэх хугацаа (фазаар; мөргөлтийн параметрийг ойролцоогоор тооцов)
  curve(h, eps, del, out) {   // out[q] — гаригийн урсгал / одны урсгал, ppm; транзитын үед NaN, хиртэлтийн үед 0
    const { Td, Tn } = PC.temps(h, eps), td4 = Td ** 4, tn4 = Tn ** 4, k = PC.k(h), bs = PC.bl(h.Ts), he = PC.half(h), NL = PC.NL, NB = PC.NB, b = PC.b;
    for (let j = 0; j < NL; j++) { const c = Math.max(0, Math.cos((j + 0.5) / NL * TAU - del * D2R)); let s = 0; for (let i = 0; i < NB; i++) { const cl = Math.cos(((i + 0.5) / NB - 0.5) * Math.PI); s += PC.bl(Math.pow(tn4 + (td4 - tn4) * c * cl, 0.25)) * cl * cl; } b[j] = s * Math.PI / NB; }
    for (let q = 0; q < PC.NP; q++) { const ph = (q + 0.5) / PC.NP, lo = Math.PI - TAU * ph; let f = 0; for (let j = 0; j < NL; j++) f += b[j] * Math.max(0, Math.cos((j + 0.5) / NL * TAU - lo)); out[q] = ph < he || ph > 1 - he ? NaN : Math.abs(ph - 0.5) < he ? 0 : k * k * f * TAU / NL / (Math.PI * bs) * 1e6; }
  },
  tb: (h, D) => (D > 0 ? PC.c2 / Math.log(1 + Math.expm1(PC.c2 / h.Ts) * PC.k(h) ** 2 * 1e6 / D) : NaN),   // гүн (ppm) → гэрэлтэлтийн температур
};
const FS_HOT = `uniform vec3 uSun; uniform vec3 uUp; uniform float uTd; uniform float uTn; uniform float uDel; uniform float uK; uniform float uTime;
varying vec3 vN; varying vec3 vP; varying vec3 vO;
${SP.GLSL.NOISE}
void main(){
  vec3 N = normalize(vN); vec3 s = normalize(uSun - vP); vec3 e = normalize(cross(uUp, s)); vec3 pl = cross(s, e);
  float lon = atan(dot(N, e), dot(N, s)); float sl = dot(N, pl); float cl = sqrt(max(0.0, 1.0 - sl * sl));
  float td4 = pow(uTd, 4.0), tn4 = pow(uTn, 4.0); float Tk = pow(tn4 + (td4 - tn4) * max(0.0, cos(lon - uDel)) * cl, 0.25);
  vec3 o = normalize(vO); float n = fbm(vec3(o.x * 2.0, o.y * 9.0, o.z * 2.0) + vec3(uTime * 0.02, 0.0, 0.0));
  float x = clamp((Tk - 0.6) / 2.6, 0.0, 1.0); vec3 c = vec3(1.0, 0.14 + 0.76 * x, 0.02 + 0.62 * x * x);
  float I = uK * pow(Tk / 2.0, 2.5) * (0.7 + 0.6 * n) * smoothstep(0.0, 0.3, dot(N, normalize(-vP)));
  gl_FragColor = vec4(c * I, 1.0);${SP.GLSL.END}}`;
const PINST = { spitzer: ["Spitzer 4.5 мкм (≈ 120 ppm)", 120], jwst: ["JWST (≈ 25 ppm)", 25] };
MODES.m05 = { title: "Халуун Бархасбадь", scene: { unit: 1e6, clock: { jd: C.J2000, rate: 1, show: true }, sky: { mw: 0.5 }, ambient: 0.02 }, make(S, X) {
  const T = S.T, NP = PC.NP; let h = HJ.hd189, key = "", pb = null, star = null, ph = 0.3, rec = null, data = null, pend = false, obs = null, done = new Set(), rnd = SP.rng(41), nRec = 0;
  const truth = new Float64Array(NP), model = new Float64Array(NP);
  const u = { uSun: { value: new T.Vector3() }, uUp: { value: new T.Vector3(0, 1, 0) }, uTd: { value: 1.2 }, uTn: { value: 0.9 }, uDel: { value: 0 }, uK: { value: S.lo ? 0.6 : 0.42 }, uTime: { value: 0 } };
  const glow = new T.Mesh(new T.SphereGeometry(1, 64, 40), new T.ShaderMaterial({ vertexShader: VS_N, fragmentShader: FS_HOT, uniforms: u, defines: { OCT: S.lo ? 3 : 4 }, transparent: true, blending: T.AdditiveBlending, depthWrite: false, depthTest: false }));   // гүний нарийвчлал хүрэхгүй тул гүний шалгалтгүй (урд тал нь л зурагдана)
  glow.renderOrder = 7; S.root.add(glow); S.lit(glow); { const prev = glow.onBeforeRender; glow.onBeforeRender = function (r, sc, c) { u.uUp.value.set(0, 1, 0).transformDirection(c.matrixWorldInverse); u.uTime.value = S.t; prev.apply(this, arguments); }; }
  const eps = () => +X.p.eps, del = () => +X.p.del, sig = () => (PINST[X.p.inst] || PINST.spitzer)[1];
  S.clock.text = () => "Тойргийн фаз φ = " + ph.toFixed(2) + (ph < PC.half(h) || ph > 1 - PC.half(h) ? " · транзит" : Math.abs(ph - 0.5) < PC.half(h) ? " · хоёрдогч хиртэлт" : "") + (rec ? " · бичиж байна" : "");
  function place() { if (!star) return; const a = h.aR * h.Rs * RSUN, al = TAU * ph; star.pos.set(-a * Math.sin(al), 0, -a * Math.cos(al)); pb.spin(al + Math.PI); }
  function mdl() { PC.curve(h, eps(), del(), model); const t = PC.temps(h, eps()); u.uTd.value = t.Td / 1000; u.uTn.value = t.Tn / 1000; u.uDel.value = del() * D2R; const pts = []; for (let q = 0; q < NP; q++) if (model[q] === model[q]) pts.push([+((q + 0.5) / NP).toFixed(4), +model[q].toFixed(1)]); X.plotSet(1, pts); S.V.wake(); }
  function build() {
    key = HJ[X.p.planet] ? X.p.planet : "hd189"; h = HJ[key]; for (const o of [pb, star]) o?.remove(); rec = null; data = null; obs = null; pend = false;
    const r = h.r * RE, Teq = h.Ts / Math.sqrt(2 * h.aR);
    star = S.star({ k: "star", n: h.n.replace(/ b$/, ""), r: h.Rs * RSUN, temp: h.Ts, spots: 0.3, gain: S.lo ? 1.4 : 1.05, corona: { size: 2.2, k: 0.16, rays: 0.4 } });
    pb = S.body({ k: "pl", n: h.n, r, seed: 6, amb: 0.03, gain: 0.42, ...look(h.r, Teq) }); glow.scale.setScalar(r * 1.004);   // gain 0.42: халуун Бархасбадийн альбедо бага — ойсон гэрлийг бууруулж, дулааны зураглалыг тод үлдээнэ
    PC.curve(h, h.eps, h.del, truth); X.plotClear(); mdl(); place(); card(); S.frame({ center: [r * 0.6, 0, 0], w: r * 5.2, h: r * 3.3, dir: [0, 0.12, 1] }, 0);
  }
  function card() {
    const t = PC.temps(h, eps()), o = obs && obs.key === key ? obs : null, q = "?";
    S.card("<h5>" + esc(h.n) + "</h5><table><tr><td>Тойрох үе</td><td>" + fmt.num(h.P, 4) + " хоног</td></tr><tr><td>a / R★ · R<sub>г</sub> / R★</td><td>" + h.aR + " · " + PC.k(h).toFixed(4) + "</td></tr><tr><td>Хиртэлтийн гүн</td><td>" + (o ? o.D.toFixed(0) + " ppm" : q) + "</td></tr><tr><td>T өдөр / шөнө (хэмжсэн)</td><td>" + (o ? o.Td.toFixed(0) + " / " + (o.Tn === o.Tn ? o.Tn.toFixed(0) : "< 500") + " K" : q) +
      "</td></tr><tr><td>Оргилын шилжилт</td><td>" + (o ? o.off.toFixed(0) + "° зүүн" : q) + "</td></tr><tr><td>Загвар: T өдөр / шөнө</td><td>" + t.Td.toFixed(0) + " / " + t.Tn.toFixed(0) + " K</td></tr></table><small>Улаан-шар гэрэлтэлт — 4.5 мкм-ийн дулааны цацрагийн зураглал (таны загвар). Гариг одондоо түгжигдсэн; хэмжээ, зай бодит харьцаатай.</small>");
  }
  function analyse() {   // хиртэлтийн гүн — хиртэлтийн хоёр талын түвшин; оргилын фаз — A + B·cos 2πφ + C·sin 2πφ синусоидыг хамгийн бага квадратаар тааруулж олно
    const he = PC.half(h), phq = (q) => (q + 0.5) / NP; let sd = 0, nd = 0, sn = 0, nn = 0, n = 0, sc = 0, ss = 0, scc = 0, sss = 0, scs = 0, sy = 0, syc = 0, sys = 0;
    for (let q = 0; q < NP; q++) { const p = phq(q), de = Math.abs(p - 0.5), y = data[q]; if (y !== y) continue; if (de > he + 0.008 && de < he + 0.05) { sd += y; nd++; } if (p < he + 0.045 || p > 1 - he - 0.045) { sn += y; nn++; }
      if (de > he + 0.004) { const c = Math.cos(TAU * p), s = Math.sin(TAU * p); n++; sc += c; ss += s; scc += c * c; sss += s * s; scs += c * s; sy += y; syc += y * c; sys += y * s; } }
    // 3×3 хэвийн тэгшитгэл (Крамерын дүрэм)
    const det3 = (a, b, c, d, e, f, g, hh, i) => a * (e * i - f * hh) - b * (d * i - f * g) + c * (d * hh - e * g), Dm = det3(n, sc, ss, sc, scc, scs, ss, scs, sss);
    const Bc = det3(n, sy, ss, sc, syc, scs, ss, sys, sss) / Dm, Cs = det3(n, sc, sy, sc, scc, syc, ss, scs, sys) / Dm; let pm = Math.atan2(Cs, Bc) / TAU; pm -= Math.floor(pm);
    const D = nd ? sd / nd : NaN, Nn = nn ? sn / nn : NaN; return { key, D, N: Nn, Td: PC.tb(h, D), Tn: Nn > 3 * sig() / Math.sqrt(Math.max(nn, 1)) ? PC.tb(h, Nn) : NaN, off: (0.5 - pm) * 360, amp: Math.hypot(Bc, Cs) };
  }
  function chi() { let c = 0, n = 0; for (let q = 0; q < NP; q++) { if (data[q] !== data[q] || model[q] !== model[q]) continue; const r = (data[q] - model[q]) / data.sig; c += r * r; n++; } return n ? c / n : NaN; }
  function record() {
    if (rec) { pend = true; X.note("Тойрог бүтэн бичигдмэгц загварыг бүртгэнэ."); return; } if (!data || !obs) { X.note("Эхлээд «Фазын муруй бичих» товчийг дарна уу."); return; }
    const c = chi(), id = key + "/" + eps() + "/" + del() + "/" + data.n; if (!done.has(id)) { done.add(id); X.row([h.n, (PINST[data.inst] || PINST.spitzer)[0].split(" (")[0], +obs.D.toFixed(0), +obs.Td.toFixed(0), obs.Tn === obs.Tn ? +obs.Tn.toFixed(0) : "< 500", +obs.off.toFixed(0), eps(), del(), +c.toFixed(2), c < 1.6 ? "таарсан" : "таараагүй"]); }
    X.step(3); if (c < 1.6) X.step(4); const ok = new Set([...done].filter((s) => s.endsWith("*")).map((s) => s.split("/")[0])); if (c < 1.6) { done.add(key + "/ok*"); ok.add(key); }
    if (ok.size >= 2) X.result("Халуун Бархасбадь одондоо түгжигдсэн тул фазын муруй нь <b>өдөр, шөнийн талын температур</b>-ыг шууд харуулна. Хоёрдогч хиртэлтийн гүн → өдрийн тал (1200–3000 K); транзитын орчмын түвшин → шөнийн тал. Муруйн оргил хиртэлтээс <b>өмнө</b> ирдэг нь халуун толбо од доорх цэгээс <b>зүүн тийш</b> шилжсэнийг илтгэнэ: экваторын хэт хурдан (секундэд хэдэн км) салхи дулааныг зөөдөг. HD 189733 b, HD 209458 b-д дулаан зөөлт хүчтэй (шөнө ≈ 1000 K), харин хэт халуун WASP-18 b, ойрхон WASP-43 b-д цацраг дулааныг зөөгдөхөөс өмнө алдуулж, өдөр шөнийн ялгаа асар их.");
  }
  return {
    goal: "Халуун Бархасбадийн <b>дулааны фазын муруй</b>-г бүтэн тойргийн турш хэт улаан туяанд бичиж, хоёрдогч хиртэлтийн гүнээс <b>өдрийн талын</b>, транзитын орчмын түвшнээс <b>шөнийн талын температур</b>-ыг, оргилын шилжилтээс <b>халуун толбыг салхи хэр зөөснийг</b> тодорхойлно. Дараа нь дулаан зөөлтийн загварыг ажиглалтад тааруулна.",
    kit: ["Фазын муруй нь хэмжигдсэн халуун Бархасбадиуд: HD 189733 b, HD 209458 b, WASP-43 b, WASP-18 b (NASA Exoplanet Archive)", "Хэт улаан туяаны фотометр: Spitzer 4.5 мкм, JWST", "Гаригийн дулааны зураглалын загвар: дулаан зөөлт ε, халуун толбоны шилжилт δ", "Фазын муруйн график (гаригийн урсгал / одны урсгал, ppm)"],
    theory: "Гаригийн дулааны цацраг одныхтой харьцуулахад: <b>F<sub>г</sub>/F★ = (R<sub>г</sub>/R★)²·B<sub>λ</sub>(T<sub>г</sub>) / B<sub>λ</sub>(T★)</b>, B<sub>λ</sub> — Планкийн функц. Гариг одны ард орох (хоёрдогч хиртэлт, φ = 0.5) үед энэ хувь алга болно → гүн = өдрийн талын цацраг.<br>Тэнцвэрийн температурын суурь T₀ = T★ / √(a/R★). Дулааны ε хувь шөнийн тал руу зөөгдвөл: <b>T<sub>өдөр</sub> = T₀(1−A)<sup>¼</sup>(2/3 − 5ε/12)<sup>¼</sup></b>, <b>T<sub>шөнө</sub> = T₀(1−A)<sup>¼</sup>(ε/4)<sup>¼</sup></b>.<br>Халуун толбо зүүн тийш δ өнцгөөр шилжвэл оргил φ = 0.5 − δ/360°-д ирнэ.<br>Загвар ажиглалтад таарах шалгуур: χ²/N ≈ 1.",
    safety: "Камер гаригийн дэргэд, ажиглагчийн чиглэлд байрлана: од гаригийг тойрч байгаа мэт харагдана (харьцангуй хөдөлгөөн). Гэрэлтэлтийн өнгө — хэт улаан туяаны зураглалын дүрслэл, нүдэнд харагдах өнгө биш. «Ажиглалт» нь хэвлэгдсэн үр дүнд ойролцоо тааруулсан загвар + хэрэгслийн шуугиан; альбедо A-г тогтмол гэж өгсөн. Ойсон гэрэл, тойрог замын хазайлтыг тооцоогүй.",
    steps: ["Гаригаа сонгож од түүнийг тойрон өнгөрөхөд гэрэлтэй тал хэрхэн эргэхийг ажигла.", "«Фазын муруй бичих» товчийг дарж бүтэн тойргийг бич (транзитын үед хэмжилт тасална).", "Картаас хиртэлтийн гүн, өдөр/шөнийн температур, оргилын шилжилтийг унш.", "ε ба δ гулсуулагчаар загварын муруйг (улаан) ажиглалттай давхцуулаад «Загварыг бүртгэх» дар (χ²/N < 1.6).", "Дор хаяж 2 гаригт давтаж дулаан зөөлтийг харьцуул."],
    params: [
      { k: "planet", n: "Гариг", opts: Object.keys(HJ).map((q) => [q, HJ[q].n]), v: "hd189" },
      { k: "eps", n: "Дулаан зөөлт ε", min: 0, max: 1, step: 0.02, v: 0.3 },
      { k: "del", n: "Халуун толбоны шилжилт δ", u: "°", min: -20, max: 60, step: 1, v: 0 },
      { k: "inst", n: "Хэрэгсэл", opts: Object.keys(PINST).map((q) => [q, PINST[q][0]]), v: "spitzer" },
    ],
    actions: [{ k: "rec", n: "Фазын муруй бичих", pri: true, icon: "rec" }, { k: "fit", n: "Загварыг бүртгэх", pri: true, icon: "plus" }],
    chart: { x: "Тойргийн фаз φ", y: "F гариг / F од, ppm", type: "line", series: [{ n: "Ажиглалт", c: "#60a5fa" }, { n: "Загвар", c: "#e11d48" }] },
    cols: ["Гариг", "Хэрэгсэл", "Хиртэлтийн гүн, ppm", "T өдөр, K", "T шөнө, K", "Шилжилт, °", "ε", "δ, °", "χ²/N", "Загвар"],
    reset() { done = new Set(); rnd = SP.rng(41); nRec = 0; ph = 0.3; build(); },
    onParam(k) { if (k === "planet") { build(); X.step(0); } else if (k === "inst") { rec = null; data = null; obs = null; pend = false; X.plotSet(0, []); } else { mdl(); card(); } },
    onAction(k) { if (k === "fit") { record(); return; } data = new Float64Array(NP).fill(NaN); data.sig = sig(); data.inst = X.p.inst; data.n = ++nRec; rec = { q: -1 }; ph = 0; X.plotSet(0, []); X.step(1); },
    tick(dt) {
      ph += Math.min(dt, 0.1) / 6;
      if (rec) { const q1 = Math.min(NP - 1, Math.floor(ph * NP)); while (rec.q < q1) { const q = ++rec.q; if (truth[q] === truth[q]) { data[q] = truth[q] + gz(rnd) * data.sig; X.plot(0, +((q + 0.5) / NP).toFixed(4), +data[q].toFixed(1)); } }
        if (ph >= 1) { rec = null; obs = analyse(); card(); X.step(2); X.note(h.n + ": хиртэлтийн гүн " + obs.D.toFixed(0) + " ppm → өдрийн тал ≈ " + obs.Td.toFixed(0) + " K; оргил хиртэлтээс " + obs.off.toFixed(0) + "°-аар өмнө."); if (pend) { pend = false; record(); } } }
      ph -= Math.floor(ph); place();
    },
    read() { const t = PC.temps(h, eps()), q = Math.min(NP - 1, Math.floor(ph * NP)); return [["Фаз φ", ph.toFixed(3)], ["Загварын урсгал", model[q] === model[q] ? model[q].toFixed(0) : "транзит", "ppm"], ["Загвар T өдөр", t.Td.toFixed(0), "K"], ["Загвар T шөнө", t.Tn.toFixed(0), "K"], ["χ²/N", data && !rec ? chi().toFixed(2) : "—"]]; },
    busy: () => !!rec, snap: () => ({ ph }), load(s) { if (s && Number.isFinite(s.ph) && !rec) ph = s.ph - Math.floor(s.ph); },
  };
} };

/* ======================= m06 — Экзосар ======================= */
// Хязгаарлагдмал гурван биеийн бодлого (од + дугуй тойрог замтай гариг + массгүй дагуул), гариг төвтэй эргэдэггүй системд leapfrog схемээр интегралчилж, одтой хамт эргэдэг системд зурна.
// Хиллийн радиус R_H = a·(M_г / 3M★)^⅓. Тогтвортой байх хязгаар: шууд чиглэлд ≈ 0.49 R_H, урвуу чиглэлд ≈ 0.93 R_H (Domingos, Winter & Yokoyama 2006, MNRAS 373, 1227).
// Рошийн хязгаар d ≈ 2.44·R_г·(ρ_г / ρ_д)^⅓, дагуулын нягт 3.3 г/см³ (Сар шиг). Массууд: Бархасбадь, Дэлхий — NASA фактын хуудас; HD 209458 b, TRAPPIST-1 e — NASA Exoplanet Archive.
const MOONS = {
  jup: { n: "Бархасбадь (Нарнаас 5.2 а.н.)", s: "Бархасбадь", Ms: 1, Mp: 9.5458e-4, ap: 5.2026, Rp: 69.911, rho: 1.326, Ts: 5772, Rs: 1, body: "jupiter" },
  earth: { n: "Дэлхий (1 а.н.)", s: "Дэлхий", Ms: 1, Mp: 3.0035e-6, ap: 1, Rp: 6.371, rho: 5.514, Ts: 5772, Rs: 1, body: "earth" },
  hd209: { n: "HD 209458 b (халуун Бархасбадь, 0.047 а.н.)", s: "HD 209458 b", Ms: 1.23, Mp: 6.969e-4, ap: 0.04707, Rp: 99.26, rho: 0.338, Ts: 6091, Rs: 1.19, lk: [15.58, 1459] },
  t1e: { n: "TRAPPIST-1 e (0.029 а.н.)", s: "TRAPPIST-1 e", Ms: 0.0898, Mp: 2.0784e-6, ap: 0.02925, Rp: 5.861, rho: 4.9, Ts: 2566, Rs: 0.1192, lk: [0.92, 250] },
};
MODES.m06 = { title: "Экзосар", scene: { unit: 1e9, clock: { jd: C.J2000, rate: 1, show: true }, sky: { mw: 0.5 }, ambient: 0.03 }, make(S, X) {
  const T = S.T, AUm = C.AU / 1e9, GM = TAU * TAU, NT = S.lo ? 2200 : 4500, NORB = 15;
  let sy = MOONS.jup, key = "", star = null, pb = null, moon = null, lines = [], sim = null, RH = 1, Pp = 1, nn = 1, Rcol = 0, roche = 0, done = new Set(), seen = {}, ti = 0, tn = 0;
  const tpos = new Float32Array(NT * 3), tg = new T.BufferGeometry(); tg.setAttribute("position", new T.BufferAttribute(tpos, 3)); tg.setDrawRange(0, 0);
  const trail = new T.Points(tg, new T.PointsMaterial({ color: 0xfde68a, size: S.lo ? 2.4 : 2, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false })); trail.frustumCulled = false; trail.renderOrder = 6; S.root.add(trail);
  const hp = new T.Vector3(), rp = new T.Vector3(), sp = new T.Vector3(), mm = new T.Vector3();
  S.mark(() => hp, "Хиллийн хүрээ R_H", { color: "#fca5a5" }); const mRo = S.mark(() => (roche > 0 ? rp : null), "Рошийн хязгаар", { color: "#fdba74" }); S.mark(() => sp, "← од руу", { color: "#fde68a" });
  const mMoon = S.mark(() => (sim && sim.res && sim.res !== "ok" ? mm : null), "", { color: "#fca5a5" });
  const xf = () => +X.p.dist, retro = () => X.p.dir === "retro";
  S.clock.text = () => (sim ? (sim.test ? "Туршилт: " : "Урьдчилсан үзүүлэлт: ") + (sim.t / Pp).toFixed(2) + " гаригийн жил" + (sim.test ? " / " + NORB : "") : "");
  function start(test) {
    const r0 = xf() * RH, v = Math.sqrt(GM * sy.Mp / r0) * (retro() ? -1 : 1), Pm = TAU * Math.sqrt(r0 * r0 * r0 / (GM * sy.Mp));
    sim = { t: 0, x: r0, z: 0, vx: 0, vz: -v, ax: 0, az: 0, dt: Math.min(Pm / 300, Pp / 2000), Pm, test, res: null, rmax: r0, debt: 0, ts: 0, x0: xf(), dir: retro() ? 1 : 0 }; acc(sim); ti = 0; tn = 0; tg.setDrawRange(0, 0); moon.show(true);
    if (r0 < Rcol) finish(roche > sy.Rp / 1e3 / AUm ? "roche" : "hit"); place();
  }
  function acc(s) { const th = nn * s.t, sx = sy.ap * Math.cos(th), sz = -sy.ap * Math.sin(th), r2 = s.x * s.x + s.z * s.z, r3 = r2 * Math.sqrt(r2), dx = sx - s.x, dz = sz - s.z, d3 = Math.pow(dx * dx + dz * dz, 1.5), a3 = sy.ap ** 3; s.ax = -GM * sy.Mp * s.x / r3 + GM * sy.Ms * (dx / d3 - sx / a3); s.az = -GM * sy.Mp * s.z / r3 + GM * sy.Ms * (dz / d3 - sz / a3); }
  function place() { if (!sim || !moon) return; const th = nn * sim.t, c = Math.cos(th), s = Math.sin(th); moon.pos.set(-(sim.x * c - sim.z * s) * AUm, 0, -(sim.x * s + sim.z * c) * AUm); }
  function finish(res) {
    sim.res = res; if (!sim.test) { if (res !== "ok") { mMoon.set(res === "esc" ? "дагуул зугтлаа" : res === "roche" ? "түрлэгт бутарлаа" : "гаригт уналаа"); mm.copy(moon.pos); moon.show(false); } return; }
    const yrs = sim.t / Pp, txt = res === "ok" ? "тогтвортой (r max = " + (sim.rmax / RH).toFixed(2) + " R_H)" : res === "esc" ? "зугтсан" : res === "roche" ? "Рошийн хязгаар дотор: түрлэгт бутарсан" : "гаригт унасан", id = key + "/" + sim.dir + "/" + sim.x0;
    if (res !== "ok") { mMoon.set(res === "esc" ? "дагуул зугтлаа" : res === "roche" ? "түрлэгт бутарлаа" : "гаригт уналаа"); mm.copy(moon.pos); moon.show(false); }
    if (!done.has(id)) { done.add(id); X.row([sy.s, sim.dir ? "урвуу" : "шууд", sim.x0, +(sim.x0 * RH * AUm * 1e3).toPrecision(3), res === "ok" ? "≥ " + NORB : +yrs.toFixed(2), txt]); X.plot(sim.dir, sim.x0, +(res === "ok" ? NORB : yrs).toFixed(2)); const q = seen[key + sim.dir] = seen[key + sim.dir] || {}; q[res === "ok" ? "ok" : "no"] = 1; }
    X.note((sim.dir ? "Урвуу" : "Шууд") + " чиглэл, a = " + sim.x0 + " R_H: " + txt + "."); X.step(1); const a = seen[key + "0"] || {}, b = seen[key + "1"] || {}; if (a.ok && a.no) X.step(2); if (b.ok || b.no) X.step(3);
    if (Object.values(seen).filter((q) => q.ok && q.no).length >= 2) { X.step(4); X.result("Дагуул гаригаа тойрон тогтвортой эргэхийн тулд <b>Хиллийн хүрээний гүнд</b> байх ёстой: шууд (гаригийн эргэлттэй ижил) чиглэлд a ≲ <b>0.5 R<sub>H</sub></b>, урвуу чиглэлд a ≲ 0.9 R<sub>H</sub> — Кориолисын хүч урвуу тойрог замыг тогтворжуулдаг. Гадна нь одны түрлэг дагуулыг сугалж авна. R<sub>H</sub> = a·(M<sub>г</sub>/3M★)<sup>⅓</sup> тул <b>одондоо ойр гаригийн</b> Хиллийн хүрээ өчүүхэн: HD 209458 b-д ердөө ≈ 4 гаригийн радиус, дотор талаас нь Рошийн хязгаар шахна. Тиймээс халуун Бархасбадь, улаан одойн амьдрах бүсийн гаригт том сар удаан оршин тогтнох нь бараг боломжгүй; экзосарыг хол, хүйтэн аварга гаригийн дэргэдээс хайдаг (жишээ нь Kepler-1625 b-ийн нэр дэвшигч)."); }
  }
  function build() {
    key = MOONS[X.p.sys] ? X.p.sys : "jup"; sy = MOONS[key]; for (const o of [star, pb, moon]) o?.remove(); for (const o of lines) drop(o); lines = [];
    RH = sy.ap * Math.cbrt(sy.Mp / (3 * sy.Ms)); nn = Math.sqrt(GM * (sy.Ms + sy.Mp) / sy.ap ** 3); Pp = TAU / nn; const rh = RH * AUm, rp0 = sy.Rp / 1e3, ro = 2.44 * rp0 * Math.cbrt(sy.rho / 3.3), rd = Math.max(rp0, rh * 0.085);
    roche = ro > rp0 ? ro / AUm : 0; Rcol = Math.max(rp0, ro) / AUm;
    star = S.star({ k: "star", n: "Од", r: sy.Rs * 0.6957, pos: [-sy.ap * AUm, 0, 0], temp: sy.Ts, corona: false }); S.setSun({ color: tempHex(lerp(sy.Ts, 6500, 0.5)) });
    pb = sy.body ? S.planet(sy.body, { k: "pl", n: sy.s, r: rd }) : S.body({ k: "pl", n: sy.s, r: rd, seed: 4, ...look(sy.lk[0], sy.lk[1]) }); pb.mag = rd / rp0;
    moon = S.planet("moon", { k: "moon", n: "Дагуул", r: rh * 0.038 });
    lines.push(S.circle(rh, { color: "#f87171", opacity: 0.75, n: 200 })); if (ro > rd * 1.04) lines.push(S.circle(ro, { color: "#fb923c", opacity: 0.7, n: 120 }));
    lines.push(S.line([[-rh * 1.04, 0, 0], [-rh * 1.5, 0, 0]], { color: "#fde68a", opacity: 0.8 }));
    hp.set(-rh * 0.74, 0, rh * 0.74); rp.set(0, 0, Math.max(ro, rd) * 1.08); sp.set(-rh * 1.3, 0, rh * 0.07); mRo.show(roche > 0 && ro > rd * 1.04);
    start(false); card(); S.frame({ center: [-rh * 0.12, 0, 0], w: rh * 3.3, h: rh * 2.5, dir: [0, 0.9, 0.45] }, 0);
  }
  function card() { const rh = RH * AUm * 1e3; S.card("<h5>" + esc(sy.n) + "</h5><table><tr><td>Хиллийн радиус R<sub>H</sub></td><td>" + fmt.num(rh, 3) + " мянган км = " + (rh / sy.Rp).toFixed(1) + " R<sub>г</sub></td></tr><tr><td>Гаригийн жил</td><td>" + fmt.num(Pp * 365.25, 4) + " хоног</td></tr><tr><td>Рошийн хязгаар</td><td>" + (2.44 * Math.cbrt(sy.rho / 3.3)).toFixed(2) + " R<sub>г</sub> = " + (2.44 * sy.Rp * Math.cbrt(sy.rho / 3.3) / rh).toFixed(3) + " R<sub>H</sub></td></tr></table><small>Одтой хамт эргэдэг системд зурсан: од үргэлж зүүн талд." + (pb && pb.mag > 1.05 ? " Гаригийг " + pb.mag.toFixed(0) + " дахин томруулсан;" : "") + " дагуулын хэмжээг томруулсан, зай бодит.</small>"); }
  return {
    goal: "Экзопланетыг тойрсон сар — <b>экзосар</b> — хаана тогтвортой оршин тогтнож чадах вэ? Од, гариг, дагуулын <b>гурван биеийн бодлого</b>-ыг тоон аргаар бодож, дагуулыг янз бүрийн зайд тавин зугтах эсэхийг шалгаж, тогтворын хязгаарыг <b>Хиллийн радиус</b>-ын хувиар тодорхойлно.",
    kit: ["Гариг–одны систем: Бархасбадь, Дэлхий, халуун Бархасбадь HD 209458 b, амьдрах бүсийн TRAPPIST-1 e", "Туршилтын дагуул (анхны зайг R_H-ийн хувиар тохируулна; шууд эсвэл урвуу чиглэл)", "Гурван биеийн интегратор, замын мөр", "Хиллийн хүрээ (улаан), Рошийн хязгаар (улбар шар)"],
    theory: "Гаригийн таталцал одныхоос давамгайлах муж: <b>R<sub>H</sub> = a·(M<sub>г</sub> / 3M★)<sup>1/3</sup></b> (Хиллийн радиус). Дэлхийд 1.5 сая км (Сар 0.26 R<sub>H</sub>-д), Бархасбадьд 53 сая км.<br>Дагуулын тойрох үе: P<sub>д</sub> = 2π·√(a<sub>д</sub>³ / G·M<sub>г</sub>); (P<sub>д</sub>/P<sub>г</sub>)² = (a<sub>д</sub>/R<sub>H</sub>)³ / 3.<br>Дотоод хязгаар — <b>Рошийн хязгаар</b> d ≈ 2.44·R<sub>г</sub>·(ρ<sub>г</sub>/ρ<sub>д</sub>)<sup>1/3</sup>: үүнээс дотогш түрлэгийн хүч дагуулыг бутална.<br>Тоон туршилт (Domingos нар, 2006): шууд чиглэлд a<sub>max</sub> ≈ 0.49 R<sub>H</sub>, урвуу чиглэлд ≈ 0.93 R<sub>H</sub>.",
    safety: "Гаригийн тойрог замыг дугуй, дагуулыг массгүй, бүгдийг нэг хавтгайд гэж үзсэн. Туршилт " + NORB + " гаригийн жил үргэлжилнэ — хязгаарын ойролцоох зарим тойрог зам үүнээс хойш зугтаж болно. Түрлэгийн удаан шилжилтийг (дагуул аажмаар холдох/ойртох) тооцоогүй. Туршилтын үед цагийг хурдасгадаг тул дагуул үсрэн харагдана — замын мөрийг ажигла.",
    steps: ["Системээ сонгож Хиллийн хүрээ гаригийн хэмжээтэй харьцуулахад хэр том болохыг картаас унш.", "Дагуулын зайг 0.3 R_H болгож «Тогтворыг шалгах» дар: " + NORB + " гаригийн жил тэсэх үү?", "Зайг 0.05-аар нэмж зугтах хязгаарыг ол (шууд чиглэл).", "Чиглэлийг «урвуу» болгож хязгаарыг дахин ол.", "HD 209458 b эсвэл TRAPPIST-1 e-д давтаж, графикаас хязгаар R_H-ийн ижил хувьд байгааг батал."],
    params: [
      { k: "sys", n: "Систем", opts: Object.keys(MOONS).map((q) => [q, MOONS[q].n]), v: "jup" },
      { k: "dist", n: "Дагуулын анхны зай, R_H", min: 0.1, max: 1.2, step: 0.01, v: 0.35 },
      { k: "dir", n: "Эргэх чиглэл", opts: [["pro", "шууд (гаригийн хөдөлгөөний дагуу)"], ["retro", "урвуу"]], v: "pro" },
    ],
    actions: [{ k: "go", n: "Тогтворыг шалгах", pri: true, icon: "play" }],
    chart: { x: "Анхны зай a / R_H", y: "Тэссэн хугацаа, гаригийн жил", type: "scatter", series: [{ n: "Шууд чиглэл", c: "#2563eb" }, { n: "Урвуу чиглэл", c: "#e11d48" }], yr: [0, NORB + 1] },
    cols: ["Систем", "Чиглэл", "a, R_H", "a, мянган км", "Тэссэн, гаригийн жил", "Үр дүн"],
    reset() { done = new Set(); seen = {}; X.plotClear(); build(); },
    onParam(k) { if (k === "sys") { build(); X.step(0); } else start(false); },
    onAction() { start(true); },
    tick(dt) {
      if (!sim || sim.res && sim.res !== "ok") return; const s = sim; s.debt += Math.min(dt, 0.1) * (s.test ? NORB / 6 : 0.18) * Pp; let n = 0;
      while (s.debt >= s.dt && n++ < 60000) { s.vx += s.ax * s.dt / 2; s.vz += s.az * s.dt / 2; s.x += s.vx * s.dt; s.z += s.vz * s.dt; s.t += s.dt; s.debt -= s.dt; acc(s); s.vx += s.ax * s.dt / 2; s.vz += s.az * s.dt / 2;
        const r = Math.hypot(s.x, s.z); if (r > s.rmax) s.rmax = r;
        if (s.t >= s.ts) { s.ts = s.t + s.Pm / 64; const th = nn * s.t, c = Math.cos(th), sn = Math.sin(th); tpos[ti * 3] = -(s.x * c - s.z * sn) * AUm; tpos[ti * 3 + 1] = 0; tpos[ti * 3 + 2] = -(s.x * sn + s.z * c) * AUm; ti = (ti + 1) % NT; if (tn < NT) tn++; }
        if (r > 3 * RH) { place(); finish("esc"); break; } if (r < Rcol) { place(); finish(roche > sy.Rp / 1e3 / AUm ? "roche" : "hit"); break; }
        if (s.test && s.t >= NORB * Pp) { finish("ok"); s.test = false; break; } }
      if (n >= 60000) s.debt = 0; tg.attributes.position.needsUpdate = true; tg.setDrawRange(0, tn); if (!s.res || s.res === "ok") place(); moon.spin(s.t * 3);
    },
    read() { const r = sim ? Math.hypot(sim.x, sim.z) : 0; return [["Хиллийн радиус", fmt.num(RH * AUm * 1e3, 3), "мянган км"], ["Анхны зай", fmt.num(xf() * RH * AUm * 1e3, 3), "мянган км"], ["Дагуулын үе", sim ? fmt.num(sim.Pm * 365.25, 3) : "—", "хоног"], ["Одоогийн зай", (r / RH).toFixed(2), "R_H"], ["Хугацаа", sim ? (sim.t / Pp).toFixed(2) : "—", "гаригийн жил"]]; },
    busy: () => !!(sim && sim.test && !sim.res), snap: () => ({}), load() {},
  };
} };

/* ======================= m07 — SETI ======================= */
// Ойрын одод: [түлхүүр, нэр, α цаг, δ °, зай г.ж., T K, амьдрах бүсийн гаригийн P хоног, a а.н. (байвал)]. Координат J2000 (SIMBAD-ийн утгыг нуман минутын нарийвчлалаар),
// зай — Gaia/Hipparcos параллаксын түгээмэл утга; гаригийн P, a — NASA Exoplanet Archive (Проксима b, TRAPPIST-1 e, LHS 1140 b), Ross 128 b (Bonfils et al. 2018), Тигарден b (Dreizler et al. 2024), GJ 667C c (Anglada-Escudé et al. 2013) — эх сурвалж: NASA Exoplanet Archive pscomppars, 2026-12-24.
// Радиометрийн тэгшитгэл: S/N = [EIRP / (4πd²)]·A_eff / (k·T_sys)·√(t / Δν). Дурангийн A_eff, T_sys — төлөөлөх ОЙРОЛЦОО утга (L зурвас). Аресибогийн гаригийн радарын EIRP ≈ 2×10¹³ Вт.
// ON/OFF (ABABAB) хэмжилт, шилжилтийн хайлт, S/N ≥ 10 босго — Breakthrough Listen-ий арга (Enriquez et al. 2017, ApJ 849, 104). BLC1 — Sheikh et al. 2021, Nature Astronomy 5, 1153.
const SETI = [
  ["proxima", "Центаврын Проксима", 14.4953, -62.679, 4.2465, 2992, 11.18465, 0.04848], ["acen", "Центаврын Альфа A", 14.66, -60.834, 4.37, 5790, 0, 0], ["barnard", "Барнардын од", 17.9633, 4.693, 5.96, 3195, 0, 0],
  ["wolf359", "Вольф 359", 10.9414, 7.015, 7.86, 2800, 0, 0], ["sirius", "Сириус", 6.7525, -16.716, 8.6, 9940, 0, 0], ["epseri", "Эриданы Эпсилон", 3.5488, -9.458, 10.47, 5049, 0, 0], ["ross128", "Росс 128", 11.7956, 0.804, 11.0, 3192, 9.8658, 0.0496],
  ["tauceti", "Китийн Тау", 1.7344, -15.937, 11.91, 5320, 0, 0], ["teegarden", "Тигардены од", 2.8836, 16.881, 12.5, 3034, 4.90634, 0.0259], ["gj667c", "Глизе 667 C", 17.3158, -34.99, 23.6, 3350, 28.14, 0.125], ["vega", "Вега", 18.6156, 38.784, 25.04, 9602, 0, 0],
  ["trappist1", "TRAPPIST-1", 23.108, -5.041, 40.66, 2566, 6.101013, 0.02925], ["cnc55", "Хавчийн 55", 8.8767, 28.331, 41.0, 5172, 0, 0], ["lhs1140", "LHS 1140", 0.7497, -15.272, 48.9, 3096, 24.73723, 0.0946], ["peg51", "Пегасын 51", 22.9578, 20.769, 50.4, 5761, 0, 0],
];
const TX = { arecibo: ["Аресибогийн радар шиг (2×10¹³ Вт)", 2e13], radar: ["Хүчирхэг радар (10¹¹ Вт)", 1e11], tv: ["Телевизийн дамжуулагч (10⁶ Вт)", 1e6], none: ["Дамжуулагч байхгүй", 0] };
const RTEL = { gbt: ["Грийн Бэнк 100 м", 5650, 20], fast: ["FAST 500 м", 49500, 20], parkes: ["Паркс 64 м", 2250, 25] };   // нэр, A_eff м², T_sys K
MODES.m07 = { title: "SETI буюу харь гаригийн оюун ухааны дохионы судалгаа", scene: { unit: C.LY, clock: { jd: C.J2000, rate: 1, show: true }, sky: { mw: 0.6 }, sun: false, fly: { k: 0.7 } }, make(S, X) {
  const T = S.T, NT = 60, NF = 240, F0 = 1420.40575e6, DNU = 3, TON = 900;
  let tg = SETI[0], ti = 0, cv = null, img = null, scan = null, last = null, msg = null, done = new Set(), nObs = 0, nDet = 0, nNo = 0, det = [[], [], []];
  const pos = SETI.map((q) => { const v = SP.eq2three(q[2] * 15 * D2R, q[3] * D2R); return new T.Vector3(v[0] * q[4], v[1] * q[4], v[2] * q[4]); });
  const sun0 = S.star({ k: "sun", n: "Нар (Дэлхий)", r: 0.42, temp: 5772, corona: false, gain: S.lo ? 1.5 : 1.1, spots: 0.3, light: false, prio: 9 });
  const sts = SETI.map((q, i) => S.star({ k: q[0], n: q[1], r: q[5] > 7000 ? 0.55 : q[5] > 4500 ? 0.42 : 0.32, pos: [pos[i].x, pos[i].y, pos[i].z], temp: q[5], corona: false, gain: q[5] < 4500 ? (S.lo ? 1.2 : 0.9) : S.lo ? 1.5 : 1.1, spots: q[5] < 4500 ? 0.5 : 0.25, light: false, seed: i + 2 })); sts.push(sun0); sts.forEach((b) => { b.r0 = b.r; });
  S.grid({ r: 50, rings: [10, 20, 30, 40, 50], spokes: 12, color: "#3b5278", opacity: 0.4 });
  { const st = []; pos.forEach((p) => st.push([p.x, p.y, p.z], [p.x, 0, p.z])); S.line(st, { color: "#5b7299", opacity: 0.45, segments: true }); }
  for (const r of [10, 30, 50]) { const v = new T.Vector3(r * 0.72, 0, r * 0.7); S.mark(() => v, r + " г.ж.", { color: "#7f93b5" }); }
  const beam = S.beam([0, 0, 0], pos[0], { color: "#7dd3fc", r: 0.06, k: 1.1, opacity: 0.55 });
  const pulse = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false })); pulse.scale.setScalar(0.3); pulse.visible = false; pulse.renderOrder = 7; S.root.add(pulse);
  const pm = new T.Vector3(), mPulse = S.mark(() => (msg ? pm : null), "", { color: "#fde68a" });
  const d = () => tg[4], eirp = () => (TX[X.p.tx] || TX.arecibo)[1], tel = () => RTEL[X.p.tel] || RTEL.gbt;
  const fluxW = () => eirp() / (4 * Math.PI * Math.pow(d() * C.LY, 2)), prx = () => fluxW() * tel()[1], pn = () => C.k * tel()[2] * DNU, snr = () => prx() / pn() * Math.sqrt(TON * DNU);   // = P/(kT)·√(t/Δν)
  const acc = () => (tg[6] ? Math.pow(TAU / (tg[6] * 86400), 2) * tg[7] * C.AU : 0.04), drift = () => (ti % 2 ? 1 : -1) * F0 * acc() * 0.8 / C.c;   // Гц/с; гаригийн тойрог замын (эсвэл Дэлхий шиг) хурдатгалын харааны шугам дахь хэсэг (×0.8)
  S.clock.text = () => (msg ? "Мессеж замдаа: " + (msg.p * d()).toFixed(2) + " / " + d().toFixed(2) + " жил" : scan ? "Ажиглалт: " + Math.min(6, Math.floor(scan.p * 6) + 1) + "/6 (" + (Math.floor(scan.p * 6) % 2 ? "OFF" : "ON") + ")" : "Бай: " + tg[1] + " · " + d() + " г.ж.");
  function target() {
    ti = Math.max(0, SETI.findIndex((q) => q[0] === X.p.star)); tg = SETI[ti]; beam.set([0, 0, 0], pos[ti]); scan = null; msg = null; pulse.visible = false; last = null;
    const p = pos[ti], w = Math.max(22, d() * 1.75); sts.forEach((b) => b.setR(b.r0 * Math.max(1, w / 30))); S.frame({ center: [p.x * 0.5, p.y * 0.5, p.z * 0.5], w, h: w * 0.62, dir: [0.25, 0.5, 0.83] }, 0); card(); blank();
  }
  function card() {
    cv = cardCanvas(S, "<h5>" + esc(tg[1]) + " — " + d() + " г.ж.</h5><small id='exxCap'>1420.4 МГц орчмын «хүрхрээ» зураг: хэвтээ — давтамж, босоо — цаг (ON, OFF ээлжилнэ). «Ажиглах» товчийг дар.</small>", NF, NT * 3);
  }
  function blank() { const c = cv.getContext("2d"); c.fillStyle = "#050b18"; c.fillRect(0, 0, NF, NT * 3); c.fillStyle = "#64748b"; c.font = "12px system-ui, sans-serif"; c.textAlign = "center"; c.fillText("ажиглалт хийгээгүй", NF / 2, NT * 1.5); }
  function observe() {
    const rnd = SP.rng(977 + 31 * nObs++), dr = eirp() > 0 ? drift() : 0, W0 = Math.max(600, Math.abs(dr) * 1770 * 1.25 + 300), K = Math.round(dr * 1770 / (W0 / NF)), cw = K ? dr * 1770 / K : W0 / NF, W = cw * NF, a = snr() / Math.sqrt(NT / 2); img = new Float32Array(NT * NF);   // сувгийн өргөнийг шилжилт бүхэл суваг болохоор тааруулна
    for (let i = 0; i < img.length; i++) img[i] = gz(rnd);
    const r1 = Math.floor(20 + rnd() * 200), r2 = Math.floor(20 + rnd() * 200), c0 = Math.round(dr >= 0 ? NF * 0.14 : NF * 0.86);
    for (let j = 0; j < NT; j++) { img[j * NF + r1] += 9 + 2 * gz(rnd); if (Math.floor(j / 4) % 2 === 0) img[j * NF + r2] += 6; img[j * NF + ((r2 + 1) % NF)] += Math.floor(j / 4) % 2 ? 0 : 2;
      if (a > 0 && Math.floor(j / 10) % 2 === 0) { const ir = Math.round(c0 + K * j / (NT - 1)); if (ir >= 0 && ir < NF) img[j * NF + ir] += a; } }
    scan = { p: 0, row: -1, W, cw, tx: X.p.tx, tel: X.p.tel, snr0: snr() }; blank(); X.step(1);
  }
  function drawRows(to) {
    const c = cv.getContext("2d"), id = c.createImageData(NF, 3);
    for (let j = scan.row + 1; j <= to; j++) { for (let i = 0; i < NF; i++) { const v = clamp((img[j * NF + i] + 1.5) / 8, 0, 1), r = 255 * Math.pow(v, 1.6), g = 255 * Math.min(1, v * 1.5) * (0.35 + 0.65 * v), b = 60 + 150 * Math.min(1, v * 3) * (1 - v * 0.6); for (let k = 0; k < 3; k++) { const o = (k * NF + i) * 4; id.data[o] = r; id.data[o + 1] = g; id.data[o + 2] = b; id.data[o + 3] = 255; } }
      c.putImageData(id, 0, j * 3); if (j % 10 === 0) { c.fillStyle = Math.floor(j / 10) % 2 ? "#fca5a5" : "#86efac"; c.font = "10px system-ui, sans-serif"; c.textAlign = "left"; c.fillText(Math.floor(j / 10) % 2 ? "OFF" : "ON", 3, j * 3 + 11); } }
    scan.row = to;
  }
  // Шилжилтийн хайлт: бүх (эхлэх суваг, налуу) хослолоор ON мөрүүдийн нийлбэрээс OFF мөрүүдийн нийлбэрийг хасна → RFI (ON, OFF хоёуланд байдаг) арилна
  function analyse() {
    const sq = Math.sqrt(NT / 2), mask = new Uint8Array(NF), im = new Float32Array(img); let rfi = 0, best = -1e9, bk = 0, bc = 0, bon = 0, boff = 0;
    // 1) RFI цэвэрлэгээ: OFF хэмжилтэд ч тод байгаа сувгийг (хөрш сувгийн хамт) хасна
    for (let c0 = 0; c0 < NF; c0++) { let off = 0; for (let j = 0; j < NT; j++) if (Math.floor(j / 10) % 2) off += img[j * NF + c0]; if (off / sq > 4) { rfi++; for (let q = Math.max(0, c0 - 1); q <= Math.min(NF - 1, c0 + 1); q++) mask[q] = 1; } }
    for (let j = 0; j < NT; j++) for (let i = 0; i < NF; i++) if (mask[i]) im[j * NF + i] = 0;
    // 2) налуу шугамын хайлт: OFF нийлбэр нь 3σ-аас их замыг хасна
    for (let k = -NF + 1; k < NF; k++) for (let c0 = 0; c0 < NF; c0++) { const c1 = c0 + k; if (c1 < 0 || c1 >= NF) continue; let on = 0, off = 0; for (let j = 0; j < NT; j++) { const v = im[j * NF + Math.round(c0 + k * j / (NT - 1))]; if (Math.floor(j / 10) % 2) off += v; else on += v; } if (off / sq > 3) continue; if (on > best) { best = on; bk = k; bc = c0; bon = on / sq; boff = off / sq; } }
    return { sn: bon, off: boff, dr: bk * scan.cw / ((NT - 1) * 30), k: bk, c0: bc, rfi, det: bon >= 10 };
  }
  function finish() {
    const r = analyse(), c = cv.getContext("2d"), txn = (TX[scan.tx] || TX.arecibo)[0].split(" (")[0], teln = (RTEL[scan.tel] || RTEL.gbt)[0]; last = r;
    if (r.det) { c.strokeStyle = "#ffffff"; c.setLineDash([4, 4]); c.lineWidth = 1; c.beginPath(); c.moveTo(r.c0 + 5, 0); c.lineTo(r.c0 + r.k + 5, NT * 3); c.stroke(); c.setLineDash([]); }
    c.fillStyle = "#cbd5e1"; c.font = "10px system-ui, sans-serif"; c.textAlign = "right"; c.fillText("±" + (scan.W / 2).toFixed(0) + " Гц", NF - 3, NT * 3 - 4);
    const cap = cv.parentNode.querySelector("#exxCap"), res = r.det ? "нэр дэвшигч дохио (зөвхөн ON-д)" : "дохио илрээгүй" + (r.rfi ? " · RFI " + r.rfi + " шугам" : "");
    if (cap) cap.textContent = (r.det ? "Налуу шугам зөвхөн ON хэмжилтэд байна: S/N = " + fmt.num(r.sn, 3) + ", шилжилт " + r.dr.toFixed(3) + " Гц/с. " : "ON-д л байдаг налуу шугам олдсонгүй (хамгийн их S/N = " + r.sn.toFixed(1) + "). ") + "Босоо шугамууд ON, OFF хоёуланд байгаа тул газрын саад (RFI).";
    const id = tg[0] + "/" + scan.tx + "/" + scan.tel; if (!done.has(id)) { done.add(id); X.row([tg[1], d(), txn, teln, r.det ? +r.sn.toPrecision(3) : "< 10", r.det ? +r.dr.toFixed(3) : "—", +(2 * d()).toFixed(1), res]);
      if (r.det) { nDet++; const si = Object.keys(TX).indexOf(scan.tx); if (si >= 0 && si < 3) { det[si].push([+Math.log10(d()).toFixed(3), +Math.log10(r.sn).toFixed(2)]); X.plotSet(si, det[si].slice().sort((p, q) => p[0] - q[0])); } } else nNo++; }
    X.note(tg[1] + ": " + res + (scan.tx !== "none" && !r.det ? " — тооцоолсон S/N = " + fmt.sci(scan.snr0, 2) + " (босго 10)." : ".")); X.step(2); if (nNo) X.step(3); scan = null;
    if (nDet >= 4 && nNo >= 1) { X.step(4); X.result("Дохионы урсгал зайн квадратаар сулардаг: <b>S = EIRP / 4πd²</b> — lg–lg графикт налалт −2. Аресибогийн радар шиг чиглэсэн, нарийн зурвасын дамжуулагчийг (2×10¹³ Вт) өнөөгийн дурангаар хэдэн зуун гэрлийн жилээс илрүүлж болно; харин бидний телевиз, радиогийн «алдагдал» (≈ 10⁶ Вт) хамгийн ойрын од Проксимагаас ч манай хэрэгслээр баригдахгүй. Жинхэнэ нэр дэвшигч нь <b>зөвхөн ON хэмжилтэд</b> байж, дамжуулагч гаригийн хурдатгалаас болж давтамж нь <b>шилжиж</b> (налуу шугам) байх ёстой; ON, OFF хоёуланд байгаа шугам бол газрын саад. 2020 оны Проксимагийн BLC1 дохио ч эцэстээ газрын саад болох нь тогтоогдсон. Хариу авахад хамгийн багадаа 2d жил хэрэгтэй."); }
  }
  return {
    goal: "Ойрын одод руу радио дуран чиглүүлж <b>харь гаригийн соёл иргэншлийн нарийн зурвасын дохио</b> хайна. Тэнд янз бүрийн чадлын дамжуулагч байсан гэж үзээд дохио/шуугианы харьцааг хэмжиж, зайнаас хэрхэн хамаарахыг тогтоон, жинхэнэ нэр дэвшигчийг газрын радио саадаас ON/OFF хэмжилт ба Доплерийн шилжилтээр ялгана.",
    kit: ["Нарны орчмын 15 одны гурван хэмжээст зураг (бодит байрлал, зай; 1 нэгж = 1 гэрлийн жил)", "Радио дуран: Грийн Бэнк 100 м, FAST 500 м, Паркс 64 м", "Спектрометр: 3 Гц суваг, 6 × 5 минутын ON/OFF хэмжилт, «хүрхрээ» зураг", "Шилжилтийн хайлтын алгоритм (налуу шугам хайгч), S/N ≥ 10 босго"],
    theory: "Бүх чиглэлд тэнцүү цацрагчтай дүйх чадал EIRP-тэй дамжуулагчийн дохионы урсгал: <b>S = EIRP / (4πd²)</b> Вт/м². Дуран P = S·A<sub>eff</sub> чадал хүлээн авна.<br>Шуугианы чадал P<sub>N</sub> = k·T<sub>sys</sub>·Δν. Радиометрийн тэгшитгэл: <b>S/N = (P / k·T<sub>sys</sub>)·√(t / Δν)</b> — нарийн суваг, урт өртөлт ашигтай.<br>Дамжуулагч гаригийн тойрог зам, эргэлтийн хурдатгал a давтамжийг шилжүүлнэ: <b>df/dt = f·a / c</b>. Дэлхийд ≈ 0.1 Гц/с; улаан одойн ойрхон гаригт 1–3 Гц/с.<br>Газрын саад (RFI) дуран хаашаа ч харсан байдаг тул ON (од руу), OFF (хажуу тийш) хоёуланд гарна; одноос ирсэн дохио зөвхөн ON-д гарна.",
    safety: "Оддын хэмжээг асар их томруулсан (бодитоор цэг); байрлал, зай бодит. Дамжуулагч нь таамаглал — одоогоор ямар ч одноос хиймэл дохио илрээгүй. Дурангийн үзүүлэлт төлөөлөх ойролцоо утга; оддын хоорондын сарнил, дурангийн чиглэлийн алдааг тооцоогүй. «Хүрхрээ» зургийн давтамжийн хуваарь байгаас хамаарч өөр (зургийн доод буланд бичнэ).",
    steps: ["Байгаа сонгож гурван хэмжээст зураг дээр байрлал, зайг нь ажигла; од руу нисэж болно.", "«Ажиглах» товчийг дарж ON/OFF зургийг гарга: налуу шугам (нэр дэвшигч) ба босоо шугам (RFI)-ыг ялга.", "Өөр өөр зайн 4-өөс доошгүй одонд давтаж lg S/N – lg d графикийн налалтыг тодорхойл.", "Дамжуулагчийг сулруулж (10¹¹, 10⁶ Вт) аль зайд дохио алдагдахыг ол; том дуран туслах уу?", "«Мессеж илгээх» товчоор дохио хүрэх, хариу ирэх хугацааг үз."],
    params: [
      { k: "star", n: "Бай", opts: SETI.map((q) => [q[0], q[1] + " — " + q[4] + " г.ж."]), v: "proxima" },
      { k: "tx", n: "Тэнд байгаа дамжуулагч (таамаглал)", opts: Object.keys(TX).map((q) => [q, TX[q][0]]), v: "arecibo" },
      { k: "tel", n: "Радио дуран", opts: Object.keys(RTEL).map((q) => [q, RTEL[q][0]]), v: "gbt" },
    ],
    actions: [{ k: "obs", n: "Ажиглах (ON/OFF)", pri: true, icon: "eye" }, { k: "msg", n: "Мессеж илгээх", icon: "zap" }],
    chart: { x: "lg (d, гэрлийн жил)", y: "lg (S/N)", type: "both", series: [{ n: "2×10¹³ Вт", c: "#2563eb" }, { n: "10¹¹ Вт", c: "#d97706" }, { n: "10⁶ Вт", c: "#64748b" }], lines: [{ y: 1, n: "босго S/N = 10", c: "#e11d48" }] },
    cols: ["Бай", "d, г.ж.", "Дамжуулагч", "Дуран", "S/N", "Шилжилт, Гц/с", "Хариу ирэх, жил", "Үр дүн"],
    reset() { done = new Set(); nObs = 0; nDet = 0; nNo = 0; det = [[], [], []]; X.plotClear(); target(); },
    onParam(k) { if (k === "star") { target(); X.step(0); } else { scan = null; } },
    onAction(k) { if (k === "obs") { if (!scan) observe(); } else { msg = { p: 0 }; pulse.visible = true; } },
    tick(dt) {
      if (scan) { scan.p = Math.min(1, scan.p + Math.min(dt, 0.1) / 3); const to = Math.min(NT - 1, Math.floor(scan.p * NT) - 1); if (to > scan.row) drawRows(to); if (scan.p >= 1) finish(); }
      if (msg) { msg.p += Math.min(dt, 0.1) / 4; if (msg.p >= 1) { X.note("Гэрлийн хурдаар явсан мессеж " + tg[1] + "-д " + d() + " жилийн дараа хүрнэ. Тэр даруй хариулсан ч хариу " + (2 * d()).toFixed(1) + " жилийн дараа буюу ≈ " + Math.round(2026 + 2 * d()) + " онд ирнэ."); msg = null; pulse.visible = false; }
        else { pm.copy(pos[ti]).multiplyScalar(msg.p); pulse.position.copy(pm); pm.y += 0.8; mPulse.set((msg.p * d()).toFixed(1) + " жил"); S.V.wake(); } }
    },
    read() { return [["Зай", d(), "г.ж."], ["Дохионы урсгал", eirp() ? fmt.sci(fluxW(), 2) : "0", "Вт/м²"], ["Хүлээн авах чадал", eirp() ? fmt.sci(prx(), 2) : "0", "Вт"], ["Шуугианы чадал (3 Гц)", fmt.sci(pn(), 2), "Вт"], ["Хэмжсэн S/N", last ? (last.det ? fmt.num(last.sn, 3) : "< 10") : "—"], ["Шилжилт df/dt", last && last.det ? last.dr.toFixed(3) : "—", "Гц/с"]]; },
    busy: () => !!scan || !!msg, snap: () => ({ n: nObs }), load(s) { if (s && Number.isFinite(s.n)) nObs = s.n | 0; },
  };
} };

/* ======================= бүртгэл ======================= */
L.sim("exx", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
