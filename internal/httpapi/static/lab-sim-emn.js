/* surgalt.mn — сансар судлалын хөдөлгүүр «emn»: «Дэлхий ба Сарны систем» салбар (earthmoon-1 … earthmoon-8). Kit: lab-sim-spk.js (SGSpace).
   m01 — Дэлхийн тэнхлэгээ тойрох эргэлт: одны ба нарны хоногийг хэмжиж, өргөрөг бүрийн шугаман хурдыг олно
   m02 — Дэлхийн Нарыг тойрох хөдөлгөөн: зай, хурд, Нарны өнцгөн диаметр, зурхайн орд, одны жил
   m03 — Өдөр шөнийн үүсэл: терминатор, сонгосон хотын нар мандах/жаргах цаг, өдрийн урт, Нарны өндрийн муруй
   m04 — Улирал: тойрог замын дагуух Нарны хазайлт, үд дундын өндөр, хоногийн дундаж нарны эрчим
   m05 — Тэнхлэгийн хазайлт: ε-г 0…90° өөрчилж халуун бүс, туйлын тойрог, жилийн эрчмийн хэлбэлзлийг хэмжинэ
   m06 — Сарны тойрог зам: лазерын зай хэмжилт (гэрлийн бодит хурдаар), перигей/апогей, одны сар
   m07 — Сарны фаз: элонгаци, гэрэлтсэн хэсэг, Дэлхийгээс харагдах дүрс, синод ба одны сар
   m08 — Сарны гадарга: тойрог замын лазер өндөр хэмжигчээр тогооны профайл, диаметр, гүн, d/D
   Тогтмолууд: SGSpace.B / C; нарны тогтмол 1361 Вт/м² (Kopp & Lean 2011); тогооны хэмжээс — IAU/USGS Gazetteer, LOLA;
   хэрмийн өндөр — Pike (1977): энгийн 0.036·D^1.014, нийлмэл 0.236·D^0.399 км. */
(() => {
"use strict";
const L = window.SGLab, SP = window.SGSpace; if (!L || !SP) return;
const { B, C, fmt, TAU, D2R, R2D, clamp, lerp, esc } = SP;
const PI = Math.PI, RE = 6.371, RM = 1.7374, AU6 = C.AU / 1e6, S0 = 1361, CKM = C.c / 1e3, H0 = -0.833 * D2R, YEAR = 365.2422;
const DOY0 = SP.jdOf(2026, 1, 1);
const wrap = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
const p2 = (n) => String(n).padStart(2, "0");
const hm = (h) => { const m = Math.round(h * 60); return p2(Math.floor(m / 60) % 24) + ":" + p2(m % 60); };
const dur = (h) => { const s = Math.round(h * 3600); return Math.floor(s / 3600) + " ц " + p2(Math.floor((s % 3600) / 60)) + " мин " + p2(s % 60) + " с"; };
const durM = (h) => { const m = Math.round(h * 60); return Math.floor(m / 60) + " ц " + p2(m % 60) + " мин"; };
const dayLen = (lat, dec) => { const x = (Math.sin(H0) - Math.sin(lat) * Math.sin(dec)) / (Math.cos(lat) * Math.cos(dec)); return x >= 1 ? 0 : x <= -1 ? 24 : (Math.acos(x) * 24) / PI; };
// хоногийн дундаж нарны эрчим (агаар мандлын гадна талд), Вт/м²: Q = S0/π · (1/d²) · (H0·sinφ·sinδ + cosφ·cosδ·sinH0)
const insol = (lat, dec, d) => { lat = clamp(lat, -89.99 * D2R, 89.99 * D2R); const x = -Math.tan(lat) * Math.tan(dec), H = x >= 1 ? 0 : x <= -1 ? PI : Math.acos(x); return Math.max(0, (S0 / PI / (d * d)) * (H * Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.sin(H))); };
const SPEED = (list) => list.map((v) => [v, v === 0 ? "Зогсоох" : v < 1 / 24 ? Math.round(v * 1440) + " мин/с" : v < 1 ? Math.round(v * 24) + " цаг/с" : v + " хоног/с"]);
const CITY = [["ub", "Улаанбаатар", 47.92, 106.92], ["quito", "Кито (экватор)", -0.18, -78.47], ["cairo", "Каир", 30.04, 31.24], ["london", "Лондон", 51.51, -0.13], ["murm", "Мурманск", 68.97, 33.07], ["sydney", "Сидней", -33.87, 151.21], ["mcm", "Мак-Мердо (Антарктид)", -77.85, 166.67]];
const COPT = CITY.map((c) => [c[0], c[1] + " (" + Math.abs(c[2]).toFixed(1) + "° " + (c[2] >= 0 ? "х.ө." : "ө.ө.") + ")"]);
const cityOf = (k) => CITY.find((c) => c[0] === k) || CITY[0];
const latTxt = (d) => Math.abs(d).toFixed(1) + "° " + (d >= 0 ? "х.ө." : "ө.ө.");

// Нийтлэг геометр: Нарны чиглэл (Дэлхийгээс), хотын нарны цагийн өнцөг/өндөр, гадаргын нормаль — түр векторуудыг дахин ашиглана
function tools(S) {
  const T = S.T, Y = new T.Vector3(0, 1, 0), vs = new T.Vector3(), vq = new T.Vector3(), q = new T.Quaternion(), o = { H: 0, dec: 0, alt: 0, d: 1, ra: 0 };
  const sunDir = (jd, out) => { const h = SP.helio("earth", jd); out.set(-h[0], -h[2], h[1]); const d = out.length(); out.divideScalar(d); return d; };
  const solar = (jd, lat, lon, body) => {
    o.d = sunDir(jd, vs); q.copy(body.tiltG.quaternion).invert(); vq.copy(vs).applyQuaternion(q); o.ra = Math.atan2(-vq.z, vq.x); o.dec = Math.asin(clamp(vq.y, -1, 1));
    o.H = wrap(SP.gmst(jd) + lon - o.ra); o.alt = Math.asin(clamp(Math.sin(lat) * Math.sin(o.dec) + Math.cos(lat) * Math.cos(o.dec) * Math.cos(o.H), -1, 1)); return o;
  };
  const normal = (lat, lon, spin, body, out) => out.set(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon)).applyAxisAngle(Y, spin).applyQuaternion(body.tiltG.quaternion);
  const ring = (line, lat, r) => { const c = Math.max(1e-4, Math.cos(lat)) * r * 1.004; line.scale.set(c, 1, c); line.position.y = Math.sin(lat) * r * 1.004; };
  const seg = (line, ax, ay, az, bx, by, bz) => { const p = line.geometry.attributes.position; p.setXYZ(0, ax, ay, az); p.setXYZ(1, bx, by, bz); p.needsUpdate = true; line.geometry.computeBoundingSphere(); };
  const meridian = (parent, color) => S.line(Array.from({ length: 41 }, (_, i) => { const la = (-0.5 + i / 40) * PI; return [Math.cos(la) * 1.004, Math.sin(la) * 1.004, 0]; }), { color, opacity: 0.8, parent });
  const dot = (r, color, parent) => { const m = new T.Mesh(new T.SphereGeometry(r, 14, 10), new T.MeshBasicMaterial({ color })); (parent || S.root).add(m); return m; };
  const cw = new T.Vector3(), ft = new T.Vector3();
  // гадаргын цэг камераас харагдах талд байвал p, эс бөгөөс null (шошго биетийн цаанаас нэвт харагдахгүй)
  const front = (p, b) => { cw.copy(S.V.camera.position).sub(S.root.position).sub(b.pos); ft.copy(p).sub(b.pos); return ft.dot(cw) > b.r * b.r * 0.97 ? p : null; };
  return { T, Y, vs, sunDir, solar, normal, ring, seg, meridian, dot, front };
}

/* ======================= m01 — Дэлхийн өөрийн тэнхлэгээ тойрох хөдөлгөөн ======================= */
const R1 = [1 / 1440, 1 / 144, 1 / 24, 1 / 8, 1 / 4, 0];
const MODES = {};
MODES.m01 = { title: "Дэлхийн өөрийн тэнхлэгээ тойрох хөдөлгөөн", scene: { unit: 1e6, clock: { jd: SP.jdOf(2026, 3, 20, 3), rate: 1 / 8, show: true }, sky: { mw: 0.55 }, ambient: 0.015 }, make(S, X) {
  const T = S.T, K = tools(S), JD0 = SP.jdOf(2026, 3, 20, 3), SID = 360 / 360.98564736629; // одны хоног, хоногоор
  const earth = S.planet("earth", { r: RE }), sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: [AU6, 0, 0], temp: 5772 });
  const ax = S.line([[0, -1.6 * RE, 0], [0, 1.6 * RE, 0]], { color: "#ffd166", opacity: 0.9, parent: earth.tiltG }), eq = S.circle(RE * 1.004, { color: "#7dd3fc", opacity: 0.5, parent: earth.tiltG, n: 160 });
  const par = S.circle(1, { color: "#ff7a90", opacity: 0.75, parent: earth.tiltG, n: 160 });
  const pg = new T.Group(); earth.mesh.add(pg); const pin = K.dot(0.02, 0xff3355, pg); K.meridian(pg, "#ff3355");
  const starL = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7dd3fc", opacity: 0.95, parent: earth.tiltG }); starL.visible = false;
  const sunL = S.line([[0, 0, 0], [1, 0, 0]], { color: "#fb923c", opacity: 0.9 }), sunP = new T.Vector3();
  const arrow = S.arrow([0, 0, 0], [1, 0, 0], { color: "#34d399", width: 0.09 });
  const vn = new T.Vector3(), pw = new T.Vector3(), pole = new T.Vector3(), ve = new T.Vector3(), vt = new T.Vector3(), sp0 = new T.Vector3();
  const cmark = S.mark(() => K.front(pw, earth), ""); S.mark(() => (starL.visible ? sp0 : null), "Одны чиглэл", { color: "#7dd3fc" }); S.mark(() => sunP, "Нарны чиглэл", { color: "#fb923c" });
  let lat = 0, lon = 0, cur = null, meas = null, lastJd = JD0, measured = new Set(), top = false, last = null, o = null;
  S.clock.text = () => fmt.dateTime(S.clock.jd) + " UTC";
  function apply() { cur = cityOf(X.p.city); lat = cur[2] * D2R; lon = cur[3] * D2R; pg.rotation.y = lon; pin.position.set(Math.cos(lat) * 1.004, Math.sin(lat) * 1.004, 0); K.ring(par, lat, RE); cmark.set(cur[1]); }
  function upd() {
    const jd = S.clock.jd, sp = SP.gmst(jd); o = K.solar(jd, lat, lon, earth); earth.spin(sp); sun.pos.copy(K.vs).multiplyScalar(o.d * AU6);
    K.normal(lat, lon, sp, earth, vn); pw.copy(vn).multiplyScalar(RE * 1.012); pole.set(0, 1, 0).applyQuaternion(earth.tiltG.quaternion); ve.crossVectors(pole, vn).normalize();
    arrow.set(pw, vt.copy(ve).multiplyScalar(0.5 + 5 * Math.cos(lat)).add(pw)); sunP.copy(K.vs).multiplyScalar(RE * 2.4); K.seg(sunL, 0, 0, 0, sunP.x, sunP.y, sunP.z);
  }
  const speed = () => (TAU * 6378.137 * Math.cos(lat)) / (SID * 24); // км/ц
  function view() { if (top) S.view({ focus: "earth", pos: [pole.x * RE * 4.4 + K.vs.x * 1.5, pole.y * RE * 4.4, pole.z * RE * 4.4 + K.vs.z * 1.5], target: [0, 0, 0] }, 1.2); else { vt.copy(vn).addScaledVector(K.vs, 0.7).addScaledVector(pole, 0.2).normalize().multiplyScalar(RE * 3.7); S.view({ focus: "earth", pos: [vt.x, vt.y, vt.z], target: [0, 0, 0] }, 1.2); } }
  function finish() {
    const v = speed(); last = { sid: meas.sid * 24, sol: meas.sol * 24 }; starL.visible = false;
    if (!measured.has(cur[0])) { measured.add(cur[0]); X.row([cur[1], latTxt(cur[2]), dur(last.sid), dur(last.sol), Math.round(v)]); X.plot(0, +Math.abs(cur[2]).toFixed(1), Math.round(v)); }
    meas = null; X.step(2); X.note("Одны хоног " + dur(last.sid) + " · нарны хоног " + dur(last.sol));
    if (measured.size >= 2) X.step(3);
    if (measured.size >= 4) { X.step(4); X.result("Дэлхий оддын хувьд <b>23 ц 56 мин 04 с</b>-т нэг бүтэн эргэнэ (одны хоног) — энэ нь бүх өргөрөгт ижил. Нарны хоног ≈ 24 ц: Дэлхий тойрог замаараа өдөрт ≈1° урагшилдаг тул Нар дахин голдол дээр ирэхэд ≈4 минут илүү эргэх шаардлагатай. Шугаман хурд <b>v = 1 674·cos φ км/ц</b>: экваторт 1 674, Улаанбаатарт ≈1 120 км/ц, туйлд 0."); }
  }
  return {
    goal: "Дэлхий <b>тэнхлэгээ тойрон баруунаас зүүн тийш</b> эргэдэг. Сонгосон хотын голдлын шугамаар нэг бүтэн эргэлтийг оддын ба Нарны хувьд хэмжиж, <b>одны хоног</b> ба <b>нарны хоног</b>-ийн зөрүү, өргөрөг бүрийн шугаман хурдыг олно.",
    kit: ["Бодит зураг, бодит хазайлттай Дэлхий (1 нэгж = 1000 км)", "Эргэлтийн тэнхлэг (шар), экватор (цэнхэр), хотын өргөргийн тойрог ба голдол (улаан)", "Хурдны вектор (ногоон сум)", "Одны чиглэл (цэнхэр шугам), Нарны чиглэл (улбар шар шугам)", "Секунд хэмжигч"],
    theory: "<b>Одны хоног</b> — Дэлхий оддын хувьд 360° эргэх хугацаа: T = 23 ц 56 мин 04 с. Өнцөг хурд ω = 2π / T = 7.292×10⁻⁵ рад/с.<br><b>Нарны хоног</b> — Нар голдлыг дараалан хоёр удаа огтлох хоорондох хугацаа, дунджаар 24 ц. Дэлхий өдөрт ≈0.986° тойрог замаараа шилждэг тул 360.986° эргэх ёстой. Жилд 365.24 нарны хоног = 366.24 одны хоног.<br>Жинхэнэ нарны хоног жилийн турш ±30 с-ээр хэлбэлздэг (тойрог замын хазгай төв ба тэнхлэгийн хазайлтаас).<br>Шугаман хурд: <b>v = 2π·R·cos φ / T</b>, R = 6 378 км. Төвд тэмүүлэх хурдатгал a = ω²·R·cos φ (экваторт 0.034 м/с²).",
    safety: "Цагийг хурдасгасан. Нар бодит зайд (149.6 сая км) байгаа тул жижиг харагдана. Хурдны сумын уртыг харьцангуй (cos φ-д пропорциональ) зурсан.",
    steps: ["Хотоо сонгож, улаан голдлын шугам баруунаас зүүн тийш хэрхэн эргэхийг ажигла.", "«Хоногийг хэмжих» товчийг дар: цэнхэр шугам нь хэмжилт эхлэх үеийн одны чиглэл.", "Голдол одны чиглэлд (одны хоног), дараа нь Нарны чиглэлд (нарны хоног) эргэж ирэх хугацааг тэмдэглэ.", "Өөр өргөрөгтэй хотуудад давтаж, ногоон сумын урт (хурд) хэрхэн өөрчлөгдөхийг хар.", "4-өөс доошгүй хот хэмжиж v(φ) графикийг онолын cos муруйтай тулга."],
    params: [{ k: "city", n: "Ажиглалтын цэг", opts: COPT, v: "ub" }, { k: "rate", n: "Цагийн хурд", opts: SPEED(R1), v: 1 / 8 }, { k: "axis", n: "Тэнхлэг ба экватор", bool: true, v: true }],
    actions: [{ k: "meas", n: "Хоногийг хэмжих", pri: true, icon: "timer" }, { k: "top", n: "Хойд туйл дээрээс харах", icon: "eye" }],
    chart: { x: "Өргөрөг |φ|, °", y: "Шугаман хурд, км/ц", type: "scatter", xr: [0, 90], series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "1 674·cos φ", c: "#94a3b8" }] },
    cols: ["Цэг", "Өргөрөг", "Одны хоног", "Нарны хоног", "Хурд, км/ц"],
    reset() { measured = new Set(); meas = null; last = null; top = false; starL.visible = false; S.clock.jd = JD0; lastJd = JD0; apply(); upd(); view(); X.plotSet(1, Array.from({ length: 46 }, (_, i) => [i * 2, Math.round(1674.4 * Math.cos(i * 2 * D2R))])); },
    onParam(k, v) { if (k === "city") { apply(); meas = null; starL.visible = false; upd(); top = false; view(); X.step(0); } else if (k === "rate") S.clock.rate = +v; else { ax.visible = eq.visible = !!v; } },
    onAction(k) {
      if (k === "top") { top = !top; X.act("top", { n: top ? "Хотын дээрээс харах" : "Хойд туйл дээрээс харах" }); view(); return; }
      if (S.clock.rate < 1 / 8) { S.clock.rate = 1 / 8; X.setParam("rate", 1 / 8); }
      const sp = SP.gmst(S.clock.jd) + lon; sp0.set(Math.cos(sp) * RE * 2.4, 0, -Math.sin(sp) * RE * 2.4); K.seg(starL, 0, 0, 0, sp0.x, 0, sp0.z); sp0.applyQuaternion(earth.tiltG.quaternion); starL.visible = true;
      meas = { jd0: S.clock.jd, sid: 0, sol: 0, acc: 0, lastH: K.solar(S.clock.jd, lat, lon, earth).H }; X.step(1); X.note("Хэмжиж байна… голдол одны болон Нарны чиглэлд эргэж ирэхийг хүлээнэ.");
    },
    tick() {
      const jd = S.clock.jd; upd();
      if (meas) {
        if (!meas.sid && jd - meas.jd0 >= SID) meas.sid = SID;
        const dH = wrap(o.H - meas.lastH); meas.lastH = o.H; meas.acc += dH;
        if (!meas.sol && meas.acc >= TAU) meas.sol = jd - (dH > 0 ? ((meas.acc - TAU) / dH) * (jd - lastJd) : 0) - meas.jd0;
        if (meas.sid && meas.sol) finish();
      }
      lastJd = jd;
    },
    read() { return [["Орон нутгийн нарны цаг", o ? hm(12 + (o.H * 12) / PI) : "—"], ["Нарны өндөр", o ? (o.alt * R2D).toFixed(1) : "—", "°"], ["Эргэсэн өнцөг", meas ? Math.min(360, (S.clock.jd - meas.jd0) * 360.98564736629).toFixed(0) : "—", "°"], ["Шугаман хурд", fmt.num(speed(), 4), "км/ц"], ["Төвд тэмүүлэх хурдатгал", (Math.pow(TAU / (SID * 86400), 2) * 6378137 * Math.cos(lat)).toFixed(4), "м/с²"], ["Одны / нарны хоног", last ? dur(last.sid) + " / " + dur(last.sol) : "—"]]; },
    busy: () => !!meas, snap: () => ({ m: [...measured] }), load() {},
  };
} };

/* ======================= m02 — Дэлхийн Нарыг тойрох хөдөлгөөн ======================= */
const ZOD = [[29.0, "Хонь"], [53.4, "Үхэр"], [90.4, "Ихэр"], [118.2, "Мэлхий"], [138.2, "Арслан"], [174.1, "Охин"], [217.8, "Жинлүүр"], [241.1, "Хилэнц"], [248.0, "Могойч"], [266.6, "Нум"], [299.7, "Матар"], [327.9, "Хумх"], [351.6, "Загас"]]; // IAU хилийн эклиптикийн уртраг (J2000)
const zodOf = (deg) => { let n = "Загас"; for (const z of ZOD) if (deg >= z[0]) n = z[1]; return n; };
const R2 = [0, 5, 20, 40, 100];
MODES.m02 = { title: "Дэлхийн нарыг тойрох хөдөлгөөн", scene: { unit: 1e9, clock: { jd: DOY0, rate: 40, show: true }, sky: { mw: 0.55 } }, make(S, X) {
  const T = S.T, K = tools(S), sys = S.system({ bodies: ["earth"], sizeX: 600, sunMaxX: 20, orbitOpacity: 0.85 }), E = sys.b.earth, AUu = sys.AU;
  try { S.sky.constellations(true, { keys: ["Ari", "Tau", "Gem", "Cnc", "Leo", "Vir", "Lib", "Sco", "Oph", "Sgr", "Cap", "Aqr", "Psc"] }); } catch { /* одны каталог ачаалагдаагүй бол алгасна */ }
  const el = SP.elementsAt("earth", DOY0), GM = C.G * C.Msun;
  const pt = (EE) => { const p = SP.orbitPoint(el, EE); return new T.Vector3(p[0], p[2], -p[1]).multiplyScalar(AUu); };
  const pPer = pt(0), pAph = pt(PI); S.mark(pPer.clone().multiplyScalar(1.07), "Перигелий · 1-р сарын 3", { color: "#fda4af" }); S.mark(pAph.clone().multiplyScalar(1.07), "Афелий · 7-р сарын 4–6", { color: "#93c5fd" });
  const apse = S.line([pPer, pAph], { color: "#64748b", opacity: 0.4 }), rl = S.line([[0, 0, 0], [1, 0, 0]], { color: "#ffd166", opacity: 0.8 });
  const arrow = S.arrow([0, 0, 0], [1, 0, 0], { color: "#34d399", width: 1.1 }), v1 = new T.Vector3(), v2 = new T.Vector3();
  const rnd = SP.rng(202), seen = new Set();
  let meas = null, lastJd = DOY0, year = 0, lastBin = -1, r = 1, v = 0, lon = 0, earthView = false, n = 0;
  S.clock.text = () => fmt.date(S.clock.jd); S.nav.distFmt = () => ""; // биесийг томруулсан тул «гадаргаас» зай утгагүй
  function upd() {
    const jd = S.clock.jd; r = E.pos.length() / AUu; v = Math.sqrt(GM * (2 / (r * C.AU) - 1 / (el.a * C.AU))) / 1e3; lon = Math.atan2(-E.pos.z, E.pos.x);
    K.seg(rl, 0, 0, 0, E.pos.x, E.pos.y, E.pos.z);
    const a = SP.helio("earth", jd - 0.05), b = SP.helio("earth", jd + 0.05); v1.set(b[0] - a[0], b[2] - a[2], -(b[1] - a[1])).normalize(); arrow.set(E.pos, v2.copy(v1).multiplyScalar(v * 1.15).add(E.pos));
  }
  const sunLon = () => ((lon * R2D + 180) % 360 + 360) % 360, ang = () => 2 * Math.asin(695700 / (r * C.AU / 1e3)) * R2D * 60;
  const vecs = () => { rl.visible = apse.visible = arrow.obj.visible = !!X.p.vec && !earthView; };
  // Дэлхийн араас Нар руу: Нар зурхайн ордын дэвсгэр дээр (камер Дэлхийг дагана)
  function look(sec) { v1.copy(E.pos).normalize().negate(); v2.crossVectors(K.Y, v1).normalize(); const R = E.r; S.view({ focus: "earth", pos: [-v1.x * R * 7 + v2.x * R * 2.6, R * 1.6, -v1.z * R * 7 + v2.z * R * 2.6], target: [0, 0, 0] }, sec, sec === 0); }
  const home = () => S.frame({ center: [0, 0, 0], w: 345, h: 335, dir: [0, 0.86, 0.5] }, 1.2);
  return {
    goal: "Дэлхий Нарыг <b>зууван тойрог замаар</b> жилд нэг удаа тойрно. Жилийн янз бүрийн өдөр Нар хүртэлх зай, тойрог замын хурд, Нарны өнцгөн диаметрийг хэмжиж, Дэлхий хэзээ Наранд хамгийн ойр байдгийг болон <b>одны жил</b>-ийн уртыг тогтооно.",
    kit: ["Бодит зайтай Нар–Дэлхийн загвар (1 нэгж = 1 сая км; биесийг томруулсан)", "JPL-ийн элементээр тооцсон тойрог зам, перигелий ба афелийн тэмдэг", "Хурдны вектор (ногоон), радиус-вектор (шар)", "Зурхайн 12 ордын шугам", "Өнцөг хэмжигч дуран, секунд хэмжигч"],
    theory: "Кеплерийн 1-р хууль: тойрог зам — зууван, нэг фокуст нь Нар. a = 149.60 сая км, e = 0.0167 → перигелий 147.1, афелий 152.1 сая км.<br>Хурд (vis-viva): <b>v = √(GM·(2/r − 1/a))</b> — перигелийд 30.29, афелийд 29.29 км/с (Кеплерийн 2-р хууль).<br>Нарны өнцгөн диаметр θ = 2·arcsin(R☉ / r): 32.5′ (1-р сар) … 31.5′ (7-р сар) — зайг ингэж хэмждэг.<br>Одны жил (оддын хувьд бүтэн тойролт) = 365.256 хоног; улирлын (тропик) жил = 365.242 хоног.<br>Дэлхийгээс харахад Нар жилийн турш зурхайн ордуудаар дамжин «явна».",
    safety: "Нар ба Дэлхийн хэмжээг харагдахуйц болгож томруулсан (Дэлхий ×600, Нар ×20); зай, хурд, огноо бодит. Хурдны сумын урт хурдад пропорциональ.",
    steps: ["Дэлхий тойрог замаараа хэрхэн явахыг ажигла; шар радиус ба ногоон хурдны сумыг хар.", "Цагийг зогсоож эсвэл явуулан «Бүртгэх» товчоор зай, хурд, Нарны өнцгөн диаметрийг бүртгэ.", "Перигелий (1-р сар) ба афелий (7-р сар) орчимд заавал хэмж — 6-аас доошгүй мөр.", "«Жилийг хэмжих» товчоор нэг бүтэн тойролтын хугацааг хэмжүүл.", "«Дэлхийгээс Нар руу харах» — Нар аль ордын дэвсгэр дээр байгааг тэмдэглэ."],
    params: [{ k: "rate", n: "Цагийн хурд", opts: SPEED(R2), v: 40 }, { k: "vec", n: "Радиус ба хурдны вектор", bool: true, v: true }],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "year", n: "Жилийг хэмжих", icon: "timer" }, { k: "look", n: "Дэлхийгээс Нар руу харах", icon: "eye" }],
    chart: { x: "Он эхэлснээс хойших хоног", y: "Нар хүртэлх зай, сая км", type: "scatter", xr: [0, 366], series: [{ n: "Хэмжилт", c: "#e11d48" }, { n: "r(t)", c: "#60a5fa" }] },
    cols: ["Огноо", "r, сая км", "v, км/с", "Нарны ⌀, ′", "Нарны цаадах орд"],
    reset() { S.clock.jd = DOY0; sys.update(DOY0); lastJd = DOY0; meas = null; year = 0; lastBin = -1; n = 0; seen.clear(); earthView = false; vecs(); upd(); home(); },
    onParam(k, val) { if (k === "rate") S.clock.rate = +val; else vecs(); },
    onAction(k) {
      if (k === "rec") {
        const day = Math.floor(S.clock.jd - DOY0); if (seen.has(day)) { X.note("Энэ өдрийг аль хэдийн бүртгэсэн — цагийг урагшлуул."); return; } seen.add(day); n++;
        const th = ang() + (rnd() - 0.5) * 0.04, rm = 695700 / Math.sin((th / 60) * D2R / 2) / 1e6; // зайг өнцгөн диаметрээс
        X.row([fmt.date(S.clock.jd), +rm.toFixed(2), +v.toFixed(2), +th.toFixed(2), zodOf(sunLon())]); X.plot(0, +(((S.clock.jd - DOY0) % 365.256 + 365.256) % 365.256).toFixed(1), +rm.toFixed(2)); X.step(1);
        if (n >= 6) { X.step(2); X.result("Дэлхий Наранд <b>1-р сарын эхээр хамгийн ойр</b> (≈147.1 сая км, 30.3 км/с), 7-р сарын эхээр хамгийн хол (≈152.1 сая км, 29.3 км/с) байна. Хойд хагаст өвөл болох үед Дэлхий Наранд ойр байдаг — тэгэхээр <b>улирал зайнаас бус, тэнхлэгийн хазайлтаас</b> үүсдэг. Ойр үедээ хурдан, хол үедээ удаан явдаг нь Кеплерийн 2-р хууль."); }
        return;
      }
      if (k === "year") { if (S.clock.rate < 40) { S.clock.rate = 40; X.setParam("rate", 40); } meas = { jd0: S.clock.jd, acc: 0, last: lon }; X.note("Хэмжиж байна… Дэлхий оддын хувьд эхний байрлалдаа эргэж ирэхийг хүлээнэ."); return; }
      earthView = !earthView; X.act("look", { n: earthView ? "Тойрог замыг дээрээс харах" : "Дэлхийгээс Нар руу харах" });
      if (!earthView) { vecs(); home(); return; }
      vecs(); look(1.4); X.step(4);
    },
    tick() {
      const jd = S.clock.jd; upd();
      const day = jd - DOY0; if (day >= 0 && day <= 366) { const bin = Math.floor(day / 3); if (bin !== lastBin) { lastBin = bin; X.plot(1, +day.toFixed(1), +(r * AU6 / 1e3).toFixed(3)); } }
      if (meas) { const dl = wrap(lon - meas.last); meas.last = lon; meas.acc += dl; if (meas.acc >= TAU) { year = jd - (dl > 0 ? ((meas.acc - TAU) / dl) * (jd - lastJd) : 0) - meas.jd0; meas = null; X.step(3); X.note("Одны жил = " + year.toFixed(2) + " хоног"); } }
      if (earthView && jd !== lastJd) look(0);
      lastJd = jd;
    },
    read() { return [["Нар хүртэлх зай", fmt.num(r * AU6 / 1e3, 6), "сая км"], ["Тойрог замын хурд", v.toFixed(2), "км/с"], ["Нарны өнцгөн диаметр", ang().toFixed(2), "′"], ["Нарны цаадах орд", zodOf(sunLon())], ["Одны жил", year ? year.toFixed(2) + " хоног" : meas ? "хэмжиж байна… " + Math.round((meas.acc / TAU) * 100) + " %" : "—"]]; },
    busy: () => !!meas, snap: () => ({ y: year }), load(s) { if (Number.isFinite(s.y)) year = s.y; },
  };
} };

/* ======================= m03 — Өдөр шөнийн үүсэл ======================= */
const R3 = [1 / 24, 1 / 8, 1 / 4, 1 / 1440, 0].sort((a, b) => a - b);
MODES.m03 = { title: "Өдөр шөнийн үүсэл", scene: { unit: 1e6, clock: { jd: DOY0 + 79 + 3 / 24, rate: 1 / 8, show: true }, sky: { mw: 0.5 }, ambient: 0.012 }, make(S, X) {
  const T = S.T, K = tools(S);
  const earth = S.planet("earth", { r: RE }), sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: [AU6, 0, 0], temp: 5772 });
  S.line([[0, -1.45 * RE, 0], [0, 1.45 * RE, 0]], { color: "#ffd166", opacity: 0.8, parent: earth.tiltG });
  const par = S.circle(1, { color: "#ff7a90", opacity: 0.8, parent: earth.tiltG, n: 160 }), term = S.circle(RE * 1.006, { color: "#ffb454", opacity: 0.95, n: 180 });
  const pg = new T.Group(); earth.mesh.add(pg); const pin = K.dot(0.02, 0xff3355, pg);
  const sub = K.dot(0.11, 0xffe08a), sunL = S.line([[0, 0, 0], [1, 0, 0]], { color: "#ffd166", opacity: 0.6 });
  const vn = new T.Vector3(), pw = new T.Vector3(), pole = new T.Vector3(), vt = new T.Vector3(), tp = new T.Vector3();
  const cmark = S.mark(() => K.front(pw, earth), ""); S.mark(() => K.front(sub.position, earth), "Нар зенитэд", { color: "#ffe08a" }); S.mark(() => K.front(tp, earth), "Терминатор", { color: "#ffb454" });
  let lat = 0, lon = 0, cur = null, meas = null, lastJd = S.clock.jd, night = false, o = null, n = 0, lastDay = null;
  S.clock.text = () => fmt.dateTime(S.clock.jd) + " UTC";
  function apply() { cur = cityOf(X.p.city); lat = cur[2] * D2R; lon = cur[3] * D2R; pg.rotation.y = lon; pin.position.set(Math.cos(lat) * 1.004, Math.sin(lat) * 1.004, 0); K.ring(par, lat, RE); cmark.set(cur[1]); }
  function upd() {
    const jd = S.clock.jd, sp = SP.gmst(jd); o = K.solar(jd, lat, lon, earth); earth.spin(sp); sun.pos.copy(K.vs).multiplyScalar(o.d * AU6);
    K.normal(lat, lon, sp, earth, vn); pw.copy(vn).multiplyScalar(RE * 1.012); pole.set(0, 1, 0).applyQuaternion(earth.tiltG.quaternion);
    term.quaternion.setFromUnitVectors(K.Y, K.vs); sub.position.copy(K.vs).multiplyScalar(RE * 1.01); K.seg(sunL, K.vs.x * RE, K.vs.y * RE, K.vs.z * RE, K.vs.x * RE * 2.6, K.vs.y * RE * 2.6, K.vs.z * RE * 2.6);
    tp.crossVectors(K.vs, pole).normalize(); tp.crossVectors(tp, K.vs).normalize().multiplyScalar(RE * 1.03); // терминаторын хойд цэг
  }
  function view(sec = 1.2) { vt.crossVectors(K.vs, pole).normalize(); if (vt.dot(vn) < 0) vt.negate(); vt.addScaledVector(K.vs, night ? -1.5 : 0.45).addScaledVector(pole, 0.28).normalize().multiplyScalar(RE * 3.8); S.view({ focus: "earth", pos: [vt.x, vt.y, vt.z], target: [0, 0, 0] }, sec); }
  function setDay() { const f = ((S.clock.jd - DOY0) % 1 + 1) % 1; S.clock.jd = DOY0 + (X.p.doy - 1) + f; lastJd = S.clock.jd; meas = null; }
  function sample(j) {
    const s = K.solar(j, lat, lon, earth), t = (j - meas.jd0) * 24, alt = s.alt, up = alt > H0;
    if (meas.pt != null) { const dt = t - meas.pt; if (up && meas.pup) meas.day += dt; else if (up !== meas.pup) { const tc = meas.pt + ((H0 - meas.palt) / (alt - meas.palt)) * dt; if (up) { meas.rise = tc; meas.day += t - tc; } else { meas.set = tc; meas.day += tc - meas.pt; } } }
    meas.pt = t; meas.palt = alt; meas.pup = up; if (alt > meas.max) meas.max = alt;
    const bin = Math.floor(t * 2); if (bin !== meas.bin) { meas.bin = bin; X.plot(0, +t.toFixed(2), +(alt * R2D).toFixed(1)); }
    if (t >= 24) {
      const d = Math.min(24, meas.day); lastDay = d; n++;
      X.row([cur[1], fmt.date(meas.jd0 + 0.5), meas.rise != null ? hm(meas.rise) : "—", meas.set != null ? hm(meas.set) : "—", d > 23.98 ? "24 ц (туйлын өдөр)" : d < 0.02 ? "0 ц (туйлын шөнө)" : durM(d), +(meas.max * R2D).toFixed(1)]);
      meas = null; X.step(2); X.note(cur[1] + ": өдрийн урт " + durM(d));
      if (n >= 2) X.step(3);
      if (n >= 4) { X.step(4); X.result("Дэлхий бөмбөрцөг тул Нар үргэлж <b>яг хагасыг</b> нь гэрэлтүүлнэ; гэрэл сүүдрийн зааг — <b>терминатор</b>. Дэлхий эргэхэд хот өдрийн талаас шөнийн тал руу шилждэг нь өдөр шөнийг үүсгэнэ. Тэгшитгэлийн өдөр терминатор хоёр туйлыг дайрч, хаана ч өдөр ≈ 12 ц. Бусад үед тэнхлэгийн хазайлтаас өргөргийн тойргийн гэрэлтсэн хэсэг өөрчлөгдөж, зун өдөр урт, өвөл богино; туйлын тойргийн цаана <b>туйлын өдөр, туйлын шөнө</b> болно."); }
    }
  }
  return {
    goal: "Өдөр шөнө яагаад ээлжилдгийг сансраас харна: Нар Дэлхийн хагасыг л гэрэлтүүлж, Дэлхий эргэхэд хот <b>терминатор</b>-ыг (гэрэл сүүдрийн заагийг) хоногт хоёр удаа огтолно. Сонгосон хот, өдрийн <b>нар мандах, жаргах цаг, өдрийн урт</b>-ыг хэмжинэ.",
    kit: ["Бодит өдрийн зураг ба шөнийн гэрэлтэй Дэлхий (1 нэгж = 1000 км)", "Терминаторын шугам (улбар шар), Нар зенитэд байх цэг", "Хотын тэмдэг ба өргөргийн тойрог (улаан)", "Нарны өндөр хэмжигч, цаг"],
    theory: "Нарны өндөр h: <b>sin h = sin φ·sin δ + cos φ·cos δ·cos H</b>, φ — өргөрөг, δ — Нарны хазайлт (−23.44°…+23.44°), H — цагийн өнцөг (15°/цаг).<br>Нар мандах/жаргах үед h = −0.83° (агаарын хугарал ба Нарны дискний радиусыг тооцсон).<br>Өдрийн урт: <b>t = (24/π)·arccos[(sin(−0.83°) − sin φ·sin δ)/(cos φ·cos δ)]</b>.<br>Үд дундын өндөр h<sub>max</sub> = 90° − |φ − δ|.<br>h нь −18°…−0.83° байвал бүрэнхий — тэнгэр бүрэн харанхуйлаагүй.",
    safety: "Цагийг орон нутгийн <b>жинхэнэ нарны цагаар</b> (үд дунд = 12:00) харуулна; бүсийн цагаас зөрнө. Агаарын хугарлыг стандарт 0.57°-аар авсан, уул, барилгыг тооцоогүй.",
    steps: ["Хотоо сонгож, улбар шар терминаторын шугамыг хот хэрхэн огтлохыг ажигла.", "«Өдрийн уртыг хэмжих» товчийг дар — хэмжилт орон нутгийн шөнө дундаас эхэлж 24 цаг үргэлжилнэ.", "Графикаас Нар тэнгэрийн хаяанаас дээш гарах, буух мөч ба үд дундын өндрийг унш.", "Огноог 6-р сарын 21 (172), 12-р сарын 21 (355) болгож давт.", "Экватор, Улаанбаатар, Мурманскийг харьцуулж 4-өөс доошгүй мөр бүртгэ."],
    params: [{ k: "city", n: "Хот", opts: COPT, v: "ub" }, { k: "doy", n: "Огноо (жилийн өдөр)", u: "", min: 1, max: 365, step: 1, v: 80 }, { k: "rate", n: "Цагийн хурд", opts: SPEED(R3), v: 1 / 8 }],
    actions: [{ k: "meas", n: "Өдрийн уртыг хэмжих", pri: true, icon: "timer" }, { k: "night", n: "Шөнийн талаас харах", icon: "eye" }],
    chart: { x: "Орон нутгийн нарны цаг, ц", y: "Нарны өндөр, °", type: "line", xr: [0, 24], series: [{ n: "h(t)", c: "#f59e0b" }], lines: [{ y: 0, n: "Тэнгэрийн хаяа", c: "#64748b" }] },
    cols: ["Хот", "Огноо", "Нар мандах", "Нар жаргах", "Өдрийн урт", "Үд дундын өндөр, °"],
    reset() { n = 0; lastDay = null; night = false; meas = null; S.clock.jd = DOY0 + 79 + 3 / 24; apply(); setDay(); upd(); view(0); },
    onParam(k, v) { if (k === "city") { apply(); meas = null; upd(); view(); X.step(0); } else if (k === "doy") { setDay(); upd(); } else S.clock.rate = +v; },
    onAction(k) {
      if (k === "night") { night = !night; X.act("night", { n: night ? "Өдрийн талаас харах" : "Шөнийн талаас харах" }); view(); return; }
      if (S.clock.rate < 1 / 8) { S.clock.rate = 1 / 8; X.setParam("rate", 1 / 8); }
      const s = K.solar(S.clock.jd, lat, lon, earth); S.clock.jd -= (s.H + PI) / TAU; lastJd = S.clock.jd; X.plotClear();
      meas = { jd0: S.clock.jd, day: 0, rise: null, set: null, max: -9, pt: null, palt: 0, pup: false, bin: -1 }; upd(); X.step(1); X.note("Хэмжилт орон нутгийн шөнө дундаас эхэллээ…");
    },
    tick() {
      const jd = S.clock.jd;
      if (meas && jd > lastJd) { const k = clamp(Math.ceil((jd - lastJd) / (2 / 1440)), 1, 120); for (let i = 1; i <= k && meas; i++) sample(lastJd + ((jd - lastJd) * i) / k); }
      lastJd = jd; upd();
    },
    read() { if (!o) return []; const a = o.alt * R2D; return [["Орон нутгийн нарны цаг", hm(12 + (o.H * 12) / PI)], ["Нарны өндөр", a.toFixed(1), "°"], ["Төлөв", a > -0.833 ? "өдөр" : a > -18 ? "бүрэнхий" : "шөнө"], ["Нарны хазайлт δ", (o.dec * R2D).toFixed(2), "°"], ["Өдрийн урт (томьёогоор)", durM(dayLen(lat, o.dec))], ["Хэмжсэн өдрийн урт", lastDay != null ? durM(lastDay) : meas ? "хэмжиж байна…" : "—"]]; },
    busy: () => !!meas, snap: () => ({ n }), load() {},
  };
} };

/* ======================= m04 — Улирлын өөрчлөлт ======================= */
const R4 = [0, 2, 10, 30];
const SEAS = ["Хавар", "Зун", "Намар", "Өвөл"], EVT = ["Хаврын тэгшитгэл", "Зуны туйл", "Намрын тэгшитгэл", "Өвлийн туйл"];
MODES.m04 = { title: "Улирлын өөрчлөлт", scene: { unit: 1e9, clock: { jd: SP.jdOf(2026, 3, 20, 15), rate: 10, show: true }, sky: { mw: 0.5 }, ambient: 0.02 }, make(S, X) {
  const T = S.T, K = tools(S), JD0 = SP.jdOf(2026, 3, 20, 15), sys = S.system({ bodies: ["earth"], sizeX: 2000, sunMaxX: 36, spin: false, orbitOpacity: 0.8 }), E = sys.b.earth, R = E.r;
  S.line([[0, -1.9 * R, 0], [0, 1.9 * R, 0]], { color: "#ffd166", opacity: 0.9, parent: E.tiltG }); S.circle(R * 1.004, { color: "#7dd3fc", opacity: 0.45, parent: E.tiltG, n: 160 });
  S.line([[0, -1.6 * R, 0], [0, 1.6 * R, 0]], { color: "#94a3b8", opacity: 0.4, parent: E.g });
  const par = S.circle(1, { color: "#ff7a90", opacity: 0.9, parent: E.tiltG, n: 160 }), aux = [23.44, -23.44, 66.56, -66.56].map((d, i) => { const c = S.circle(1, { color: i < 2 ? "#fb923c" : "#67e8f9", opacity: 0.5, parent: E.tiltG, n: 128 }); K.ring(c, d * D2R, R); return c; });
  const beam = S.arrow([0, 0, 0], [1, 0, 0], { color: "#ffe08a", width: R * 0.022 }), sub = K.dot(R * 0.03, 0xffe08a);
  const s = new T.Vector3(), pole = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3();
  const evJd = [SP.jdOf(2026, 3, 20, 15), SP.jdOf(2026, 6, 21, 8), SP.jdOf(2026, 9, 23, 0), SP.jdOf(2026, 12, 21, 21)];
  evJd.forEach((j, i) => { const h = SP.helio("earth", j); S.mark(new T.Vector3(h[0], h[2], -h[1]).multiplyScalar(sys.AU * 1.12), EVT[i] + " · " + ["3/20", "6/21", "9/23", "12/21"][i], { color: "#cbd5e1" }); });
  S.mark(() => K.front(sub.position, E), "Нар зенитэд", { color: "#ffe08a" });
  let lat = 48 * D2R, dec = 0, d = 1, Ls = 0, spinA = 2.2, n = 0, lastBin = -1, lastDay = -1, whole = false; const seen = new Set();
  S.clock.text = () => fmt.date(S.clock.jd); S.nav.distFmt = () => "";
  function upd() {
    s.copy(E.pos).negate(); d = s.length() / sys.AU; s.normalize(); pole.set(0, 1, 0).applyQuaternion(E.tiltG.quaternion); dec = Math.asin(clamp(pole.dot(s), -1, 1)); Ls = ((Math.atan2(-s.z, s.x) * R2D) % 360 + 360) % 360;
    beam.set(a.copy(s).multiplyScalar(R * 2.5).add(E.pos), b.copy(s).multiplyScalar(R * 1.1).add(E.pos)); sub.position.copy(s).multiplyScalar(R * 1.012).add(E.pos);
  }
  const noon = () => 90 - Math.abs(lat - dec) * R2D, Q = (la) => insol(la, dec, d), seas = () => SEAS[(Math.floor((Ls + 0.02) / 90) + (lat < 0 ? 2 : 0)) % 4];
  const doy = () => ((S.clock.jd - DOY0) % YEAR + YEAR) % YEAR;
  function view(sec = 1.2) { if (whole) S.frame({ center: [0, 0, 0], w: 380, h: 350, dir: [0, 0.8, 0.6] }, sec); else S.view({ focus: "earth", pos: [R * 2.3, R * 0.8, R * 2.9], target: [0, 0, 0] }, sec); }
  function plot(force) { const dy = doy(); if (dy < lastDay - 5) { X.plotClear(); lastBin = -1; } lastDay = dy; const bin = Math.floor(dy / 4); if (bin !== lastBin || force) { lastBin = bin; X.plot(0, +dy.toFixed(1), Math.round(Q(lat))); X.plot(1, +dy.toFixed(1), Math.round(Q(-lat))); } }
  return {
    goal: "Улирал яагаад солигддогийг хэмжилтээр тогтооно. Дэлхийн тэнхлэг тойрог замын хавтгайд <b>23.44° хазгай</b> бөгөөд чиглэлээ өөрчлөхгүй. Жилийн турш өөрийн өргөрөгт <b>үд дундын Нарны өндөр, өдрийн урт, нарны эрчим</b> хэрхэн өөрчлөгдөхийг бүртгэнэ.",
    kit: ["Нар–Дэлхийн тойрог зам (зай бодит; Дэлхий ×2000, Нар ×36 томруулсан)", "Тэнхлэг (шар), тойрог замын перпендикуляр (саарал), экватор, халуун бүсийн хил (улбар шар), туйлын тойрог (цэнхэр)", "Сонгосон өргөргийн тойрог (улаан), Нарны цацрагийн сум", "Пиранометр (нарны эрчим хэмжигч), өндөр хэмжигч"],
    theory: "Нарны хазайлт δ жилийн турш −23.44° (12/21) … +23.44° (6/21) хооронд өөрчлөгдөнө: sin δ = sin ε·sin λ☉.<br>Үд дундын өндөр <b>h = 90° − |φ − δ|</b>. Цацраг налуу тусахад эрчим sin h дахин сулна.<br>Хоногийн дундаж эрчим (агаар мандлын гадна): <b>Q = (S₀/π)·(1/d²)·(H₀·sin φ·sin δ + cos φ·cos δ·sin H₀)</b>, S₀ = 1361 Вт/м², cos H₀ = −tan φ·tan δ.<br>Улирлыг хоёр зүйл тодорхойлно: цацрагийн тусах өнцөг ба өдрийн урт. Зай биш: Дэлхий 1-р сард Наранд хамгийн ойр (147.1 сая км).",
    safety: "Биесийн хэмжээг томруулсан, зай ба огноо бодит. Дэлхийн өөрийн эргэлтийг удаашруулж зурсан (жинхэнээр бол жилд 366 эргэнэ). Q нь агаар мандлын гадна талын утга — газрын гадаргад үүл, агаар 30–50%-ийг сулруулна.",
    steps: ["Өргөргөө тохируул (Улаанбаатар ≈ 48°). Улаан тойрог нь таны өргөрөг.", "Цагийг явуулж, тэнхлэг чиглэлээ хадгалсаар Нарны цацраг хойд, өмнөд хагаст ээлжлэн эгц тусахыг ажигла.", "«Дараагийн улирлын цэг» товчоор тэгшитгэл, туйлын өдөр рүү үсэрч «Бүртгэх» дар.", "Дөрвөн цэгийг бүгдийг бүртгэ; «Нар хүртэл» баганыг анхаар.", "Өргөргийг −48° болгож өмнөд хагаст улирал эсрэгээр болдгийг графикаас шалга."],
    params: [{ k: "lat", n: "Өргөрөг φ", u: "°", min: -90, max: 90, step: 1, v: 48 }, { k: "rate", n: "Цагийн хурд", opts: SPEED(R4), v: 10 }, { k: "aux", n: "Халуун бүс ба туйлын тойрог", bool: true, v: true }],
    actions: [{ k: "rec", n: "Бүртгэх", pri: true, icon: "plus" }, { k: "next", n: "Дараагийн улирлын цэг", icon: "arrow" }, { k: "whole", n: "Тойрог замыг бүхэлд нь харах", icon: "eye" }],
    chart: { x: "Он эхэлснээс хойших хоног", y: "Хоногийн дундаж эрчим Q, Вт/м²", type: "line", xr: [0, 366], series: [{ n: "Сонгосон өргөрөг φ", c: "#e11d48" }, { n: "Эсрэг хагас −φ", c: "#2563eb" }] },
    cols: ["Огноо", "δ, °", "Үд дундын өндөр, °", "Өдрийн урт", "Q, Вт/м²", "Нар хүртэл, сая км"],
    reset() { n = 0; seen.clear(); whole = false; lastBin = -1; lastDay = -1; S.clock.jd = JD0; sys.update(JD0); lat = X.p.lat * D2R; K.ring(par, lat, R); upd(); view(0); },
    onParam(k, v) { if (k === "lat") { lat = v * D2R; K.ring(par, lat, R); X.plotClear(); lastBin = -1; plot(true); X.step(0); } else if (k === "rate") S.clock.rate = +v; else for (const c of aux) c.visible = !!v; },
    onAction(k) {
      if (k === "whole") { whole = !whole; X.act("whole", { n: whole ? "Дэлхий рүү ойртох" : "Тойрог замыг бүхэлд нь харах" }); view(); return; }
      if (k === "next") { // Нарны эклиптикийн уртраг 90°-ын дараагийн үржвэрт хүрэх мөч (Ньютоны давталт)
        const tgt = (Math.floor(Ls / 90 + 1e-6) + 1) * 90; let jd = S.clock.jd;
        for (let i = 0; i < 6; i++) { const h = SP.helio("earth", jd), l = ((Math.atan2(-h[1], -h[0]) * R2D) % 360 + 360) % 360; let df = tgt - l; df = ((df + 540) % 360) - 180; if (i === 0 && df <= 0.01) df += 360; jd += df / 0.9856; }
        S.clock.jd = jd; sys.update(jd); upd(); plot(true); X.note(EVT[(tgt / 90) % 4] + " · " + fmt.date(jd)); X.step(2); return;
      }
      const key = Math.round(S.clock.jd) + ":" + X.p.lat; if (seen.has(key)) { X.note("Энэ өдрийг бүртгэсэн — огноо эсвэл өргөргөө өөрчил."); return; } seen.add(key); n++;
      X.row([fmt.date(S.clock.jd), +(dec * R2D).toFixed(2), +noon().toFixed(1), durM(dayLen(lat, dec)), Math.round(Q(lat)), +(d * AU6 / 1e3).toFixed(2)]); plot(true);
      if (n >= 4) { X.step(3); X.result("Зуны туйлд (6/21) хойд хагаст Нар хамгийн өндөр, өдөр хамгийн урт — эрчим Q өвлийнхөөс хэд дахин их. Тэгшитгэлийн өдрүүдэд хаана ч өдөр шөнө тэнцэнэ. Өмнөд хагаст бүх зүйл <b>эсрэгээр</b>. Дэлхий 1-р сард Наранд хамгийн ойр байдаг ч тэр үед хойд хагаст өвөл — улирлын шалтгаан нь <b>тэнхлэгийн 23.44° хазайлт</b>, зай биш."); }
    },
    tick(dt) { spinA += dt * 0.35; E.spin(spinA); upd(); if (S.clock.rate > 0) plot(false); },
    read() { return [["Улирал (" + (lat >= 0 ? "хойд" : "өмнөд") + " хагас)", seas()], ["Нарны хазайлт δ", (dec * R2D).toFixed(2), "°"], ["Үд дундын Нарны өндөр", noon().toFixed(1), "°"], ["Өдрийн урт", durM(dayLen(lat, dec))], ["Нарны эрчим Q", Math.round(Q(lat)), "Вт/м²"], ["Нар хүртэлх зай", (d * AU6 / 1e3).toFixed(2), "сая км"]]; },
    snap: () => ({ n }), load() {},
  };
} };

/* ======================= m05 — Дэлхийн тэнхлэгийн хазайлт ======================= */
const R5 = [[61, "1 жил / 6 с"], [18.25, "1 жил / 20 с"], [6, "1 жил / 60 с"], [0, "Зогсоох"]];
MODES.m05 = { title: "Дэлхийн тэнхлэгийн хазайлт", scene: { unit: 1e6, clock: { show: true, rate: 0 }, sky: { mw: 0.55 }, ambient: 0.015 }, make(S, X) {
  const T = S.T, K = tools(S), YD = 365.25;
  const earth = S.planet("earth", { r: RE, pole: [0, 1, 0] }), sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: [AU6, 0, 0], temp: 5772 });
  S.line([[0, -1.7 * RE, 0], [0, 1.7 * RE, 0]], { color: "#ffd166", opacity: 0.95, parent: earth.tiltG }); S.circle(RE * 1.004, { color: "#7dd3fc", opacity: 0.5, parent: earth.tiltG, n: 160 });
  S.line([[0, -1.7 * RE, 0], [0, 1.7 * RE, 0]], { color: "#94a3b8", opacity: 0.5 }); S.circle(RE * 2.1, { color: "#475569", opacity: 0.45, n: 160 }); // тойрог замын перпендикуляр ба хавтгай
  const mk = (c) => S.circle(1, { color: c, opacity: 0.75, parent: earth.tiltG, n: 128 }), tr = [mk("#fb923c"), mk("#fb923c")], pc = [mk("#67e8f9"), mk("#67e8f9")], par = S.circle(1, { color: "#ff5577", opacity: 0.95, parent: earth.tiltG, n: 160 });
  const beam = S.arrow([0, 0, 0], [1, 0, 0], { color: "#ffe08a", width: 0.14 }), pole = new T.Vector3(0, 1, 0), s = new T.Vector3(1, 0, 0), a = new T.Vector3(), b = new T.Vector3(), mt = new T.Vector3(), mp = new T.Vector3(), side = new T.Vector3();
  const mT = S.mark(() => K.front(mt, earth), "", { color: "#fb923c" }), mP = S.mark(() => K.front(mp, earth), "", { color: "#67e8f9" });
  let eps = 23.44 * D2R, lat = 48 * D2R, day = 0, rate = 61, spinA = 1.9, meas = null, n = 0, sunView = false; const done = new Set();
  const NAMES = [[0, "хаврын тэгшитгэл"], [91.3, "зуны туйл"], [182.6, "намрын тэгшитгэл"], [273.9, "өвлийн туйл"]];
  S.clock.text = () => { const dd = day % YD; let nm = ""; for (const q of NAMES) if (Math.abs(dd - q[0]) < 6 || Math.abs(dd - q[0] - YD) < 6) nm = " · " + q[1]; return "Хаврын тэгшитгэлээс хойш " + Math.floor(dd) + " хоног" + nm; };
  const decOf = (dd) => Math.asin(Math.sin(eps) * Math.sin((TAU * dd) / YD));
  function setTilt() {
    pole.set(0, Math.cos(eps), -Math.sin(eps)); earth.tiltG.quaternion.setFromUnitVectors(K.Y, pole);
    K.ring(tr[0], eps, RE); K.ring(tr[1], -eps, RE); K.ring(pc[0], PI / 2 - eps, RE); K.ring(pc[1], eps - PI / 2, RE); K.ring(par, lat, RE);
    const deg = eps * R2D; mT.set("Халуун бүсийн хил " + deg.toFixed(1) + "°"); mP.set("Туйлын тойрог " + (90 - deg).toFixed(1) + "°");
  }
  function upd() {
    const Lr = (TAU * day) / YD; s.set(Math.cos(Lr), 0, -Math.sin(Lr)); sun.pos.copy(s).multiplyScalar(AU6);
    beam.set(a.copy(s).multiplyScalar(RE * 3.2), b.copy(s).multiplyScalar(RE * 1.08));
    side.set(1, 0, 0); mt.set(0, Math.sin(eps), 0).addScaledVector(side, Math.cos(eps)).multiplyScalar(RE * 1.03).applyQuaternion(earth.tiltG.quaternion); mp.set(0, Math.cos(eps), 0).addScaledVector(side, Math.sin(eps)).multiplyScalar(RE * 1.03).applyQuaternion(earth.tiltG.quaternion);
  }
  const refCurve = () => { const pts = [], e0 = 23.44 * D2R; for (let dd = 0; dd <= 365; dd += 5) pts.push([dd, Math.round(insol(lat, Math.asin(Math.sin(e0) * Math.sin((TAU * dd) / YD)), 1))]); X.plotSet(1, pts); };
  function view(sec = 1.2) { if (sunView) S.view({ focus: "earth", pos: [s.x * RE * 4, RE * 0.5, s.z * RE * 4], target: [0, 0, 0] }, sec); else S.view({ focus: "earth", pos: [RE * 3.3, RE * 0.9, -RE * 1.9], target: [0, 0, 0] }, sec); }
  function sample(dd) {
    const dc = decOf(dd), q = insol(lat, dc, 1), dl = dayLen(lat, dc), h = 90 - Math.abs(lat - dc) * R2D;
    meas.qx = Math.max(meas.qx, q); meas.qn = Math.min(meas.qn, q); meas.dx = Math.max(meas.dx, dl); meas.dn = Math.min(meas.dn, dl); meas.hx = Math.max(meas.hx, h); meas.hn = Math.min(meas.hn, h); meas.sum += q; meas.cnt++;
    if (dd % 5 === 0) X.plot(0, dd, Math.round(q));
  }
  function finish() {
    const deg = eps * R2D, m = meas; meas = null; const key = deg.toFixed(1) + ":" + X.p.lat;
    if (!done.has(key)) { done.add(key); n++; X.row([+deg.toFixed(1), "±" + deg.toFixed(1), "±" + (90 - deg).toFixed(1), m.hx.toFixed(1) + " / " + m.hn.toFixed(1), m.dx.toFixed(1) + " / " + m.dn.toFixed(1), Math.round(m.qx) + " / " + Math.round(m.qn), Math.round(m.sum / m.cnt)]); }
    X.step(2); X.note("ε = " + deg.toFixed(1) + "°: Q " + Math.round(m.qn) + "…" + Math.round(m.qx) + " Вт/м²");
    if (n >= 3) { X.step(4); X.result("<b>ε = 0°</b> үед Нар үргэлж экваторын дээр — улирал байхгүй, хаана ч өдөр 12 ц. Хазайлт ихсэх тусам халуун бүс (±ε) өргөсөж, туйлын тойрог (90° − ε) экватор руу ойртон, зун өвлийн ялгаа огцом нэмэгдэнэ. <b>ε = 90°</b> (Тэнгэрийн ван шиг) бол туйлд хагас жил өдөр, хагас жил шөнө болж, туйл жилийн дунджаар экватороос илүү дулаан авна. Дэлхийн 23.44° нь 41 000 жилийн үетэй 22.1°–24.5° хооронд хэлбэлздэг (Миланковичийн мөчлөг) бөгөөд мөстлөгийн үеүдтэй холбоотой."); }
  }
  return {
    goal: "Дэлхийн тэнхлэг өөр өнцгөөр хазайсан бол юу болох вэ? <b>Хазайлт ε</b>-г 0°-оос 90° хүртэл өөрчилж, халуун бүсийн хил, туйлын тойрог хаана байрлах, сонгосон өргөрөгт жилийн турш <b>Нарны өндөр, өдрийн урт, нарны эрчим</b> хэрхэн хэлбэлзэхийг хэмжинэ.",
    kit: ["Тэнхлэгийн хазайлтыг тохируулж болох Дэлхий (1 нэгж = 1000 км)", "Тэнхлэг (шар), тойрог замын перпендикуляр ба хавтгай (саарал)", "Халуун бүсийн хил (улбар шар), туйлын тойрог (цэнхэр), таны өргөрөг (улаан)", "Нарны цацрагийн сум, пиранометр"],
    theory: "Хазайлт ε — эргэлтийн тэнхлэг ба тойрог замын перпендикулярын хоорондох өнцөг. Дэлхий: ε = 23.44°.<br>Нарны хазайлт: <b>sin δ = sin ε·sin λ</b> (λ — хаврын тэгшитгэлээс хойш тойрог замаар явсан өнцөг), −ε ≤ δ ≤ +ε.<br><b>Халуун бүсийн хил</b> (Нар зенитэд гарч болох хамгийн хол өргөрөг) = ±ε; <b>туйлын тойрог</b> (туйлын өдөр, шөнө эхлэх өргөрөг) = ±(90° − ε).<br>Үд дундын өндөр h = 90° − |φ − δ|; хоногийн дундаж эрчим Q = (S₀/π)(H₀ sin φ sin δ + cos φ cos δ sin H₀).<br>Ангараг 25.2°, Бархасбадь 3.1°, Тэнгэрийн ван 97.8°.",
    safety: "Тойрог замыг тойрог (зай тогтмол 1 а.н.) гэж хялбарчилсан — ингэснээр зөвхөн хазайлтын нөлөө үлдэнэ. Дэлхийн өөрийн эргэлтийг удаашруулж зурсан. Q — агаар мандлын гадна талын утга.",
    steps: ["Хазайлтыг 23.4° дээр үлдээж «Жилийг хэмжих» дар — нэг жилийн турш эрчмийн муруй зурагдана.", "Хазайлтыг 0° болгож давт: улирал алга болохыг муруйгаас хар.", "Хазайлтыг 45°, 90° болгож давт; улбар шар, цэнхэр тойргууд хэрхэн шилжихийг ажигла.", "Өргөргийг 0°, 90° болгож экватор ба туйлд юу болохыг шалга.", "Гурваас доошгүй хазайлтыг хүснэгтэд бүртгэж харьцуул."],
    params: [{ k: "tilt", n: "Тэнхлэгийн хазайлт ε", u: "°", min: 0, max: 90, step: 0.1, v: 23.4 }, { k: "lat", n: "Өргөрөг φ", u: "°", min: -90, max: 90, step: 1, v: 48 }, { k: "rate", n: "Жилийн хурд", opts: R5, v: 61 }],
    actions: [{ k: "meas", n: "Жилийг хэмжих", pri: true, icon: "timer" }, { k: "sun", n: "Нарны талаас харах", icon: "eye" }],
    chart: { x: "Хаврын тэгшитгэлээс хойших хоног", y: "Хоногийн дундаж эрчим Q, Вт/м²", type: "line", xr: [0, 366], series: [{ n: "Сонгосон ε", c: "#e11d48" }, { n: "ε = 23.44° (Дэлхий)", c: "#94a3b8" }] },
    cols: ["ε, °", "Халуун бүсийн хил, °", "Туйлын тойрог, °", "Үд дундын өндөр их / бага, °", "Өдрийн урт их / бага, ц", "Q их / бага, Вт/м²", "Q жилийн дундаж"],
    reset() { n = 0; done.clear(); meas = null; day = 20; sunView = false; eps = X.p.tilt * D2R; lat = X.p.lat * D2R; rate = +X.p.rate; setTilt(); upd(); view(0); refCurve(); },
    onParam(k, v) { if (k === "tilt") { eps = v * D2R; meas = null; setTilt(); upd(); X.step(1); } else if (k === "lat") { lat = v * D2R; meas = null; K.ring(par, lat, RE); X.plotClear(); refCurve(); X.step(3); } else rate = +v; },
    onAction(k) {
      if (k === "sun") { sunView = !sunView; X.act("sun", { n: sunView ? "Хажуугаас харах" : "Нарны талаас харах" }); view(); return; }
      if (rate <= 0) { rate = 61; X.setParam("rate", 61); } day = 0; X.plotClear(); refCurve();
      meas = { next: 0, qx: -1, qn: 1e9, dx: -1, dn: 99, hx: -999, hn: 999, sum: 0, cnt: 0 }; X.step(0); X.note("Нэг жилийн турш хэмжиж байна…");
    },
    tick(dt) {
      spinA += dt * 0.35; earth.spin(spinA); day += dt * rate;
      if (meas) { while (meas.next <= Math.min(day, 365)) sample(meas.next++); if (day >= YD) { day = YD; finish(); day = 0; } }
      else if (day >= YD) day -= YD;
      upd();
    },
    read() { const dc = decOf(day); return [["Хазайлт ε", (eps * R2D).toFixed(1), "°"], ["Нарны хазайлт δ", (dc * R2D).toFixed(1), "°"], ["Үд дундын Нарны өндөр", (90 - Math.abs(lat - dc) * R2D).toFixed(1), "°"], ["Өдрийн урт", durM(dayLen(lat, dc))], ["Нарны эрчим Q", Math.round(insol(lat, dc, 1)), "Вт/м²"], ["Туйлын тойрог", (90 - eps * R2D).toFixed(1), "°"]]; },
    busy: () => !!meas, snap: () => ({ day }), load(st) { if (Number.isFinite(st.day)) day = clamp(st.day, 0, YD); },
  };
} };

/* ======================= m06 — Сарны тойрог зам (лазерын зай хэмжилт) ======================= */
const R6 = [0, 0.5, 1, 2, 5];
MODES.m06 = { title: "Сарны тойрог зам", scene: { unit: 1e6, clock: { jd: SP.jdOf(2026, 4, 1), rate: 2, show: true }, sky: { mw: 0.55 }, ambient: 0.015 }, make(S, X) {
  const T = S.T, K = tools(S), JD0 = SP.jdOf(2026, 4, 1), PER = B.moon.per, GMe = C.G * (C.Mearth + B.moon.m);
  const earth = S.planet("earth", { r: RE }), moon = S.planet("moon", { r: RM, parent: earth }), sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: [AU6, 0, 0], temp: 5772 });
  earth.occ = [moon]; moon.occ = [earth];
  const mpos = (jd, out) => { const g = SP.moonGeo(jd); return out.set(g[0], g[2], -g[1]).multiplyScalar(1e-3); }, tmp = new T.Vector3();
  S.orbit({ n: 160, color: "#9fb3c8", opacity: 0.7, trail: 0.75, anchor: () => (S.clock.jd - C.J2000) / PER, at: (u) => mpos(C.J2000 + u * PER, tmp) });
  const pulse = new T.Mesh(new T.SphereGeometry(1, 14, 10), new T.MeshBasicMaterial({ color: 0x66ff99, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false })); pulse.scale.setScalar(2.2); pulse.visible = false; pulse.renderOrder = 7; S.root.add(pulse);
  const beam = S.beam([0, 0, 0], [1, 0, 0], { color: "#66ff99", r: 0.5, k: 1.4, opacity: 0.6 }); beam.obj.visible = false; beam.obj.renderOrder = 7;
  const dm = new T.Vector3(), pE = new T.Vector3(), pM = new T.Vector3(), v1 = new T.Vector3();
  const pmark = S.mark(() => (pulse.visible ? pulse.position : null), "Лазерын импульс", { color: "#86efac" });
  const rnd = SP.rng(606);
  let vmode = "earth", shot = null, flash = 0, auto = null, per = null, Tsid = 0, lastJd = JD0, n = 0, dMin = 1e9, dMax = 0, dNow = 0, wasPaused = false;
  S.clock.text = () => fmt.dateTime(S.clock.jd) + " UTC";
  const speed = (dkm) => Math.sqrt(GMe * (2 / (dkm * 1e3) - 1 / (B.moon.a * 1e3))) / 1e3;
  function upd() {
    const jd = S.clock.jd; mpos(jd, moon.pos); dNow = moon.pos.length() * 1e3; dm.copy(moon.pos).normalize(); moon.spin(Math.atan2(dm.z, -dm.x)); earth.spin(SP.gmst(jd));
    sun.pos.copy(K.vs).multiplyScalar(K.sunDir(jd, K.vs) * AU6); pE.copy(dm).multiplyScalar(RE); pM.copy(moon.pos).addScaledVector(dm, -RM);
  }
  function view(sec, keep) {
    v1.crossVectors(K.Y, dm).normalize();
    if (vmode === "moon") { pM.copy(dm).multiplyScalar(0.75).addScaledVector(K.vs, 0.65).addScaledVector(v1, 0.45).normalize().multiplyScalar(RM * 5.4); S.view({ focus: "moon", pos: [pM.x, pM.y + RM * 1.1, pM.z], target: [0, 0, 0] }, sec, keep); pM.copy(moon.pos).addScaledVector(dm, -RM); }
    else if (vmode === "orbit") S.frame({ center: [0, 0, 0], w: 880, h: 840, dir: [0.1, 0.8, 0.59] }, sec);
    else S.view({ focus: "earth", pos: [-dm.x * 34 + v1.x * 13, 13, -dm.z * 34 + v1.z * 13], target: [0, 0, 0] }, sec, keep);
  }
  function record() {
    const dt = (2 * (dNow - 6371 - 1737.4)) / CKM + (rnd() - 0.5) * 2e-5, d = (CKM * dt) / 2 + 6371 + 1737.4; n++; dMin = Math.min(dMin, d); dMax = Math.max(dMax, d);
    X.row([fmt.date(S.clock.jd), dt.toFixed(5), Math.round(d), +(2 * Math.asin(1737.4 / d) * R2D * 60).toFixed(2), +speed(d).toFixed(3)]); X.plot(0, +(S.clock.jd - JD0).toFixed(2), +(d / 1e3).toFixed(2)); X.step(1);
    if (n >= 3) X.step(2);
    if (n >= 10 && dMax - dMin > 25000) { const e = (dMax - dMin) / (dMax + dMin); X.step(4); X.result("Сар хүртэлх зай тогтмол биш: хэмжилтээр <b>" + fmt.num(Math.round(dMin), 6) + " км</b> (перигей) … <b>" + fmt.num(Math.round(dMax), 6) + " км</b> (апогей). Эндээс тойрог замын хазгай төв e ≈ (r<sub>их</sub> − r<sub>бага</sub>)/(r<sub>их</sub> + r<sub>бага</sub>) = <b>" + e.toFixed(3) + "</b> (лавлах 0.055; Нарны татах хүч зайг нэмж хэлбэлзүүлдэг). Перигейд Сар том (≈33.5′) харагдаж, хурдан (≈1.08 км/с) явна; апогейд жижиг (≈29.4′), удаан (≈0.97 км/с). Гэрэл Сар хүрээд буцахад ≈2.5 с зарцуулна."); }
  }
  return {
    goal: "Сар хүртэлх зайг <b>лазерын импульсээр</b> — «Аполло»-гийн сансрын нисэгчдийн үлдээсэн тусгалаас ойсон гэрлийн явсан хугацаагаар хэмжинэ. Нэг сарын турш хэмжиж, тойрог зам <b>зууван</b> болохыг, перигей, апогей, хазгай төв, одны сарын уртыг тогтооно.",
    kit: ["Бодит масштабын Дэлхий–Сар (1 нэгж = 1000 км)", "Лазерын зай хэмжигч: 532 нм импульс, 10 мкс нарийвчлалтай цаг", "Сарны гадарга дээрх булан тусгал (Аполло-11, -14, -15)", "Сарны тойрог замын ул мөр, секунд хэмжигч"],
    theory: "Импульс Дэлхийн гадаргаас Сарны гадарга хүрээд буцна: <b>d = c·Δt / 2 + R<sub>Дэлхий</sub> + R<sub>Сар</sub></b>, c = 299 792.458 км/с. Δt ≈ 2.4–2.7 с.<br>Дундаж зай a = 384 400 км, хазгай төв e = 0.0549: перигей ≈ 363 300 км, апогей ≈ 405 500 км.<br>Хурд: v = √(G(M+m)(2/r − 1/a)) ≈ 1.02 км/с дунджаар.<br>Өнцгөн диаметр θ = 2·arcsin(R<sub>Сар</sub>/d): 29.4′…33.5′.<br><b>Одны сар</b> (оддын хувьд бүтэн тойролт) = 27.32 хоног. Тойрог замын хавтгай эклиптикт 5.1° хазгай.<br>Бодит хэмжилтээр Сар жилд 3.8 см-ээр холдож байгаа нь тогтоогдсон.",
    safety: "Импульс гэрлийн <b>бодит хурдаар</b> нисдэг — тиймээс буцаж иртэл ≈2.5 с хүлээнэ; энэ хооронд цаг зогсоно. Жинхэнэ ажиглалтад илгээсэн 10¹⁷ фотоноос ганц нэг л буцаж ирдэг. Импульс, цацрагийн зузааныг харагдуулахын тулд томруулсан.",
    steps: ["«Лазер илгээх» товчийг дарж ногоон импульс Сар хүрээд буцахыг ажигла; Δt ба зай хүснэгтэд орно.", "Цагийг 2–3 хоногоор урагшлуулж дахин хэмж.", "«Сарын турш хэмжих» товчоор 2 хоног тутам автоматаар хэмжүүл.", "«Одны сарыг хэмжих» товчоор нэг бүтэн тойролтын хугацааг хэмж.", "Графикаас хамгийн бага, хамгийн их зайг олж хазгай төвийг тооцсон дүгнэлтийг унш."],
    params: [{ k: "view", n: "Харах цэг", opts: [["earth", "Дэлхийн араас Сар руу (дагана)"], ["moon", "Сарны дэргэдээс Дэлхий рүү (дагана)"], ["orbit", "Тойрог замыг бүхэлд нь (чөлөөт)"]], v: "earth" }, { k: "rate", n: "Цагийн хурд", opts: SPEED(R6), v: 2 }],
    actions: [{ k: "fire", n: "Лазер илгээх", pri: true, icon: "zap" }, { k: "auto", n: "Сарын турш хэмжих", icon: "play" }, { k: "per", n: "Одны сарыг хэмжих", icon: "timer" }],
    chart: { x: "Хугацаа, хоног", y: "Зай, мянган км", type: "both", series: [{ n: "Хэмжсэн зай", c: "#16a34a" }], lines: [{ y: 384.4, n: "a = 384.4", c: "#64748b" }] },
    cols: ["Огноо", "Δt, с", "Зай, км", "Сарны ⌀, ′", "Хурд, км/с"],
    reset() { n = 0; dMin = 1e9; dMax = 0; shot = null; auto = null; per = null; Tsid = 0; flash = 0; pulse.visible = beam.obj.visible = false; S.clock.paused = false; S.clock.jd = JD0; lastJd = JD0; vmode = X.p.view || "earth"; upd(); view(0, false); },
    onParam(k, v) { if (k === "rate") S.clock.rate = +v; else { vmode = v; view(1.2, false); } },
    onAction(k) {
      if (k === "fire") { if (shot) return; wasPaused = S.clock.paused; S.clock.paused = true; upd(); shot = { t: 0, T: (2 * (dNow - 6371 - 1737.4)) / CKM }; pulse.visible = beam.obj.visible = true; X.step(0); return; }
      if (S.clock.rate <= 0) { S.clock.rate = 2; X.setParam("rate", 2); }
      if (k === "auto") { auto = auto ? null : { next: S.clock.jd, left: 15 }; X.act("auto", { n: auto ? "Автомат хэмжилтийг зогсоох" : "Сарын турш хэмжих" }); return; }
      per = { jd0: S.clock.jd, acc: 0, last: Math.atan2(-moon.pos.z, moon.pos.x) }; X.note("Хэмжиж байна… Сар оддын хувьд эхний байрлалдаа эргэж ирэхийг хүлээнэ.");
    },
    tick(dt) {
      const jd = S.clock.jd; upd();
      if (shot) {
        shot.t += dt; const f = Math.min(1, shot.t / shot.T), u = f < 0.5 ? f * 2 : 2 - f * 2; pulse.position.lerpVectors(pE, pM, u); beam.set(pE, pulse.position);
        if (f >= 1) { shot = null; pulse.visible = beam.obj.visible = false; S.clock.paused = wasPaused; record(); }
      } else if (flash > 0) { flash -= dt; if (flash <= 0) beam.obj.visible = false; else beam.set(pE, pM); }
      if (auto && !shot && jd >= auto.next) { auto.next += 2; record(); flash = 0.35; beam.obj.visible = true; beam.set(pE, pM); if (--auto.left <= 0) { auto = null; X.act("auto", { n: "Сарын турш хэмжих" }); } }
      if (per) { const l = Math.atan2(-moon.pos.z, moon.pos.x), dl = wrap(l - per.last); per.last = l; per.acc += dl; if (per.acc >= TAU) { Tsid = jd - (dl > 0 ? ((per.acc - TAU) / dl) * (jd - lastJd) : 0) - per.jd0; per = null; X.step(3); X.note("Одны сар = " + Tsid.toFixed(2) + " хоног"); } }
      if (vmode !== "orbit" && jd !== lastJd) view(0, true);
      lastJd = jd;
    },
    read() { return [["Зай (төвөөс төв)", fmt.num(Math.round(dNow), 6), "км"], ["Гэрлийн хугацаа (нэг тийш)", (dNow / CKM).toFixed(3), "с"], ["Тойрог замын хурд", speed(dNow).toFixed(3), "км/с"], ["Сарны өнцгөн диаметр", (2 * Math.asin(1737.4 / dNow) * R2D * 60).toFixed(2), "′"], ["Одны сар", Tsid ? Tsid.toFixed(2) + " хоног" : per ? "хэмжиж байна… " + Math.round((per.acc / TAU) * 100) + " %" : "—"], ["Импульс", shot ? (shot.t).toFixed(2) + " с" : "бэлэн"]]; },
    busy: () => !!shot || !!per || !!auto, snap: () => ({ n }), load() {},
  };
} };

/* ======================= m07 — Сарны фазууд ======================= */
const R7 = [0, 0.25, 1, 3, 8], SYN = 29.530589, MDX = 0.25, MRX = 2; // зайг 4 дахин ойртуулж, Сарыг 2 дахин томруулсан бүдүүвч
const PHN = (deg) => (deg < 6 || deg > 354 ? "Шинэ сар" : deg < 84 ? "Өсөж буй хавирган сар" : deg < 96 ? "Эхний хагас" : deg < 174 ? "Өсөж буй гүдгэр сар" : deg < 186 ? "Тэргэл сар" : deg < 264 ? "Хорогдож буй гүдгэр сар" : deg < 276 ? "Сүүлийн хагас" : "Хорогдож буй хавирган сар");
function phaseSvg(el) { // Дэлхийн хойд хагасаас харагдах дүрс: өсөх үед баруун тал гэрэлтэй
  const R = 40, c = Math.cos(el), rx = Math.max(0.01, Math.abs(c) * R).toFixed(2), wax = el < PI;
  const d = "M0," + -R + "A" + R + "," + R + " 0 0 1 0," + R + "A" + rx + "," + R + " 0 0 " + (c > 0 ? 0 : 1) + " 0," + -R + "Z";
  return '<svg viewBox="-46 -46 92 92" width="96" height="96" role="img" aria-label="Сарны дүрс"><circle r="40" fill="#141b29" stroke="#3b4a66" stroke-width="1"/><path d="' + d + '" fill="#f1e9d2"' + (wax ? "" : ' transform="scale(-1,1)"') + "/></svg>";
}
MODES.m07 = { title: "Сарны фазууд", scene: { unit: 0, clock: { jd: SP.jdOf(2026, 4, 22, 12), rate: 3, show: true }, sky: { mw: 0.5 }, ambient: 0.012, fly: { base: 30 } }, make(S, X) {
  const T = S.T, K = tools(S), JD0 = SP.jdOf(2026, 4, 22, 12), RMv = RM * MRX;
  const earth = S.planet("earth", { r: RE }), moon = S.planet("moon", { r: RMv, parent: earth }), sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: [AU6, 0, 0], temp: 5772 });
  const mpos = (jd, out) => { const g = SP.moonGeo(jd); return out.set(g[0], g[2], -g[1]).multiplyScalar(1e-3 * MDX); }, tmp = new T.Vector3();
  S.orbit({ n: 160, color: "#9fb3c8", opacity: 0.65, trail: 0.6, anchor: () => (S.clock.jd - C.J2000) / B.moon.per, at: (u) => mpos(C.J2000 + u * B.moon.per, tmp) });
  const sunL = S.arrow([0, 0, 0], [1, 0, 0], { color: "#ffe08a", width: 0.5, opacity: 0.8 }), sight = S.line([[0, 0, 0], [1, 0, 0]], { color: "#7dd3fc", opacity: 0.7 });
  const dm = new T.Vector3(), s = new T.Vector3(1, 0, 0), a = new T.Vector3(), b = new T.Vector3(), cr = new T.Vector3();
  const QP = ["Шинэ сар", "Эхний хагас", "Тэргэл сар", "Сүүлийн хагас"].map((nm, i) => { const v = new T.Vector3(); S.mark(() => v, nm, { color: "#cbd5e1" }); return v; });
  S.mark(() => a, "Нарны гэрэл", { color: "#ffe08a" });
  let el = 0, lonM = 0, n = 0, per = null, Tsyn = 0, Tsid = 0, lastJd = JD0, lastBin = -1, cardKey = "", cardT = 0, vmode = "space", jdNew = JD0;
  S.clock.text = () => fmt.date(S.clock.jd) + " · " + PHN(el * R2D);
  const age = () => (el / TAU) * SYN, lit = () => (1 - Math.cos(el)) / 2;
  function upd() {
    const jd = S.clock.jd; mpos(jd, moon.pos); dm.copy(moon.pos).normalize(); moon.spin(Math.atan2(dm.z, -dm.x)); earth.spin(SP.gmst(jd)); K.sunDir(jd, s); sun.pos.copy(s).multiplyScalar(AU6);
    cr.crossVectors(s, dm); el = Math.atan2(cr.y, s.dot(dm)); if (el < 0) el += TAU; lonM = Math.atan2(-moon.pos.z, moon.pos.x);
    sunL.set(a.copy(s).multiplyScalar(150), b.copy(s).multiplyScalar(118)); K.seg(sight, dm.x * RE, dm.y * RE, dm.z * RE, moon.pos.x - dm.x * RMv, moon.pos.y - dm.y * RMv, moon.pos.z - dm.z * RMv);
    for (let i = 0; i < 4; i++) QP[i].copy(s).applyAxisAngle(K.Y, (i * PI) / 2).multiplyScalar(118);
  }
  function card(force) {
    const key = Math.round(el * R2D / 2) + "|" + Tsyn.toFixed(2) + "|" + Tsid.toFixed(2); if (!force && (key === cardKey || S.t - cardT < 0.12)) return; cardKey = key; cardT = S.t;
    S.card("<h5>Дэлхийгээс харагдах Сар</h5>" + phaseSvg(el) + "<table><tr><td>Фаз</td><td>" + esc(PHN(el * R2D)) + "</td></tr><tr><td>Гэрэлтсэн хэсэг</td><td>" + Math.round(lit() * 100) + " %</td></tr><tr><td>Сарны нас</td><td>" + age().toFixed(1) + " хоног</td></tr>" +
      (Tsyn ? "<tr><td>Синод сар</td><td>" + Tsyn.toFixed(2) + " хоног</td></tr>" : "") + (Tsid ? "<tr><td>Одны сар</td><td>" + Tsid.toFixed(2) + " хоног</td></tr>" : "") + "</table>");
  }
  function view(sec = 1.2) {
    if (vmode === "earth") { S.view({ focus: "moon", pos: [-dm.x * RMv * 4.6, -dm.y * RMv * 4.6, -dm.z * RMv * 4.6], target: [0, 0, 0] }, sec, sec === 0); return; }
    if (vmode === "top") S.frame({ center: [0, 0, 0], w: 300, h: 290, dir: [0, 1, 0.04] }, sec); else S.frame({ center: [0, 0, 0], w: 290, h: 200, dir: [0.15, 0.62, 0.77] }, sec);
  }
  return {
    goal: "Сар өөрөө гэрэлтдэггүй — Нарны гэрэл үргэлж <b>хагасыг</b> нь гэрэлтүүлнэ. Дэлхийгээс тэр гэрэлтэй хагасын хэр хэсэг нь харагдах нь Сар–Дэлхий–Нарны өнцгөөс (элонгаци) хамаарна. Фаз бүрд элонгаци ба <b>гэрэлтсэн хэсэг</b>-ийг бүртгэж, <b>синод сар</b>-ын уртыг хэмжинэ.",
    kit: ["Дэлхий, Сар, бодит чиглэлээс тусах Нарны гэрэл", "Сарны тойрог зам, харааны шугам (цэнхэр), Нарны гэрлийн чиглэл (шар)", "«Дэлхийгээс харагдах Сар» дүрсийн карт", "Өнцөг хэмжигч, секунд хэмжигч"],
    theory: "Элонгаци E — Дэлхийгээс харахад Нар ба Сарны хоорондох өнцөг (тойрог замын дагуу зүүн тийш 0°…360°).<br>Гэрэлтсэн хэсэг: <b>k = (1 − cos E) / 2</b>. E = 0° шинэ сар (k = 0), 90° эхний хагас (k = 0.5), 180° тэргэл сар (k = 1), 270° сүүлийн хагас.<br><b>Синод сар</b> (шинэ сараас шинэ сар) = 29.53 хоног; <b>одны сар</b> (оддын хувьд) = 27.32 хоног. Дэлхий энэ хооронд Нарыг ≈27° тойрдог тул Сар гүйцэхэд 2.2 хоног илүү хэрэгтэй: 1/T<sub>син</sub> = 1/T<sub>од</sub> − 1/T<sub>жил</sub>.<br>Сар Дэлхий рүү үргэлж нэг талаараа харна (түгжигдсэн эргэлт).",
    safety: "Хоёр биеийг нэг дор харуулахын тулд Сарны зайг <b>4 дахин ойртуулж</b>, Сарыг 2 дахин томруулсан; чиглэл, өнцөг, хугацаа бодит. Ийм ойр зайд сүүдэр байнга тусах тул хиртэлтийг энд зураагүй (хиртэлтийн лабораторийг үз).",
    steps: ["Дээрээс харахад Сарны Нар руу харсан тал үргэлж гэрэлтэй байгааг ажигла.", "«Харах цэг»-ийг «Дэлхийгээс Сар руу» болгож фаз хэрхэн өөрчлөгдөхийг хар; картын дүрстэй тулга.", "Цагийг зогсоож эсвэл явуулан найман фазад «Фазыг бүртгэх» дар.", "«Синод сарыг хэмжих» товчоор фаз давтагдах хугацааг хэмжиж одны сартай харьцуул.", "k(нас) графикийг (1 − cos E)/2 муруйтай тулга."],
    params: [{ k: "view", n: "Харах цэг", opts: [["space", "Сансраас (чөлөөт)"], ["earth", "Дэлхийгээс Сар руу"], ["top", "Тойрог замын дээрээс"]], v: "space" }, { k: "rate", n: "Цагийн хурд", opts: SPEED(R7), v: 3 }, { k: "aid", n: "Туслах шугам", bool: true, v: true }],
    actions: [{ k: "rec", n: "Фазыг бүртгэх", pri: true, icon: "plus" }, { k: "per", n: "Синод сарыг хэмжих", icon: "timer" }],
    chart: { x: "Сарны нас, хоног", y: "Гэрэлтсэн хэсэг, %", type: "scatter", xr: [0, 30], yr: [0, 100], series: [{ n: "Бүртгэсэн", c: "#e11d48" }, { n: "Ажиглалт", c: "#94a3b8" }] },
    cols: ["Огноо", "Сарны нас, хоног", "Элонгаци E, °", "Гэрэлтсэн хэсэг, %", "Фаз"],
    reset() { n = 0; per = null; Tsyn = Tsid = 0; lastBin = -1; S.clock.jd = JD0; lastJd = JD0; vmode = X.p.view || "space"; upd(); view(0); card(true); },
    onParam(k, v) { if (k === "view") { vmode = v; S.nav.lock = v === "earth"; view(v === "earth" ? 0 : 1.2); X.step(1); } else if (k === "rate") S.clock.rate = +v; else { sight.visible = sunL.obj.visible = !!v; } },
    onAction(k) {
      if (k === "per") { if (S.clock.rate < 3) { S.clock.rate = 3; X.setParam("rate", 3); } per = { jd0: S.clock.jd, a1: 0, a2: 0, e: el, l: lonM, syn: 0, sid: 0 }; X.note("Хэмжиж байна… ижил фаз давтагдахыг хүлээнэ."); return; }
      const deg = el * R2D; n++; X.row([fmt.date(S.clock.jd), +age().toFixed(1), +deg.toFixed(1), +(lit() * 100).toFixed(1), PHN(deg)]); X.plot(0, +age().toFixed(2), +(lit() * 100).toFixed(1)); X.step(2);
      if (n >= 6) { X.step(4); X.result("Гэрэлтсэн хэсэг <b>k = (1 − cos E)/2</b> хуулиар өөрчлөгдөнө: шинэ сард 0 %, эхний хагаст 50 %, тэргэл сард 100 %. Фазын шалтгаан нь Дэлхийн сүүдэр биш — бид Сарны гэрэлтэй хагасыг өөр өөр өнцгөөс харж байгаа юм. Фаз <b>29.5 хоногт</b> (синод сар) давтагдах нь Сарны тойрох үе 27.3 хоногоос (одны сар) урт: энэ хооронд Дэлхий Нарыг тойрон шилждэг."); }
    },
    tick() {
      const jd = S.clock.jd; upd();
      if (per) {
        const de = wrap(el - per.e), dl = wrap(lonM - per.l), dj = jd - lastJd; per.e = el; per.l = lonM; per.a1 += de; per.a2 += dl;
        if (!per.syn && per.a1 >= TAU) per.syn = Tsyn = jd - (de > 0 ? ((per.a1 - TAU) / de) * dj : 0) - per.jd0;
        if (!per.sid && per.a2 >= TAU) per.sid = Tsid = jd - (dl > 0 ? ((per.a2 - TAU) / dl) * dj : 0) - per.jd0;
        if (per.syn && per.sid) { per = null; X.step(3); X.note("Синод сар " + Tsyn.toFixed(2) + " хоног · одны сар " + Tsid.toFixed(2) + " хоног"); card(true); }
      }
      if (jd - JD0 <= 30) { const bin = Math.floor((jd - JD0) * 2); if (bin !== lastBin) { lastBin = bin; X.plot(1, +age().toFixed(2), +(lit() * 100).toFixed(1)); } }
      if (vmode === "earth" && jd !== lastJd) view(0);
      lastJd = jd; card(false);
    },
    read() { return [["Фаз", PHN(el * R2D)], ["Элонгаци E", (el * R2D).toFixed(1), "°"], ["Гэрэлтсэн хэсэг", (lit() * 100).toFixed(1), "%"], ["Сарны нас", age().toFixed(1), "хоног"], ["Синод сар", Tsyn ? Tsyn.toFixed(2) + " хоног" : per ? "хэмжиж байна… " + Math.round(clamp(per.a1 / TAU, 0, 1) * 100) + " %" : "—"], ["Одны сар", Tsid ? Tsid.toFixed(2) + " хоног" : "—"]]; },
    busy: () => !!per, snap: () => ({ n }), load() {}, dispose() { S.nav.lock = false; },
  };
} };

/* ======================= m08 — Сарны гадаргын бүтэц (лазер өндөр хэмжигч) ======================= */
// [түлхүүр, нэр, өргөрөг°, уртраг° (зүүн +), D км, d км, төрөл, төв оргил км, хавтгай ёроолын хувь] — IAU/USGS Gazetteer, LOLA/Kaguya-ийн хэмжилт (дугуйрсан)
const CRAT = [
  ["cop", "Коперник", 9.62, -20.08, 93, 3.8, 1, 1.2, 0.5], ["tyc", "Тихо", -43.31, -11.36, 85, 4.7, 1, 2.0, 0.45], ["cla", "Клавий", -58.62, -14.73, 231, 3.5, 3, 0, 0.72],
  ["pla", "Платон", 51.62, -9.38, 101, 1.0, 2, 0, 0.8], ["ari", "Аристарх", 23.73, -47.49, 40, 3.2, 1, 0.4, 0.4], ["kep", "Кеплер", 8.12, -38.01, 29.5, 2.7, 1, 0.5, 0.35],
  ["mol", "Мольтке", -0.59, 24.16, 6.5, 1.3, 0, 0, 0], ["lin", "Линней", 27.75, 11.80, 2.2, 0.52, 0, 0, 0]];
const CTYPE = ["энгийн (аяга хэлбэрт)", "нийлмэл (төв оргилтой)", "лаваар дүүрсэн", "нийлмэл (хуучин, элэгдсэн)"];
const rimH = (c) => (c[6] === 0 ? 0.036 * Math.pow(c[4], 1.014) : c[6] === 2 ? 0.9 : 0.236 * Math.pow(c[4], 0.399)); // Pike (1977)
function craterZ(c, x) { // x — төвөөс км; → орчны гадаргаас дээших өндөр, км
  const R = c[4] / 2, s = Math.abs(x) / R, hr = rimH(c), fl = hr - c[5];
  if (s >= 1) return hr * Math.pow(s, -3);
  if (c[6] === 0) return fl + c[5] * s * s;
  let z = s <= c[8] ? fl : fl + c[5] * Math.pow((s - c[8]) / (1 - c[8]), 1.5);
  if (c[7]) z += c[7] * Math.exp(-Math.pow(s / 0.13, 2));
  return z;
}
MODES.m08 = { title: "Сарны гадаргын бүтэц", scene: { unit: 1e6, sky: { mw: 0.5 }, ambient: 0.01, nearMax: 0.002, clock: { show: true, rate: 0 } }, make(S, X) {
  const T = S.T, K = tools(S);
  const moon = S.planet("moon", { r: RM, pole: [0, 1, 0] }), earth = S.planet("earth", { r: RE, pos: [384.4, 0, 0] }), sun = S.star({ k: "sun", n: "Нар", r: 695.7, pos: [0, 0, -AU6], temp: 5772 });
  const P = (la, lo, out, r = RM) => out.set(Math.cos(la) * Math.cos(lo), Math.sin(la), -Math.cos(la) * Math.sin(lo)).multiplyScalar(r);
  const tg = {}, marks = [];
  for (const c of CRAT) { const p = P(c[2] * D2R, c[3] * D2R, new T.Vector3()), tr = clamp((c[4] / 1000) * 1.3, 0.03, 0.33); tg[c[0]] = S.target({ k: c[0], n: "Тогоо " + c[1], pos: p, r: tr, dir: [p.x, p.y - 0.9, p.z] }); const q = p.clone().multiplyScalar(1.004); marks.push(S.mark(() => K.front(q, moon), c[1], { color: "#fde68a" })); }
  for (const f of [["Аполло-11-ийн буусан газар", 0.674, 23.473, 0.03], ["Борооны тэнгис", 33, -16, 0.3], ["Амгалангийн тэнгис", 8.5, 31.4, 0.3], ["Шуурганы далай", 18, -57, 0.3], ["Өмнөд туйл — Эйткений сав", -53, 169, 0.4]]) { const p = P(f[1] * D2R, f[2] * D2R, new T.Vector3()), q = p.clone().multiplyScalar(1.004); S.target({ k: "f" + f[1], n: f[0], pos: p, r: f[3] }); if (f[3] > 0.1) marks.push(S.mark(() => K.front(q, moon), f[0], { color: "#cbd5e1" })); }
  // LRO маягийн тойрог замын хөлөг: 18 эд анги (их бие, MLI, өндөр өсгөлтийн антенн, нарны зай, LROC NAC×2, WAC, LOLA, Diviner, LEND, CRaTER, Mini-RF, хөдөлгүүр×4, од мөрдөгч×2)
  const orb = new T.Group(), M = (c, m = 0.3, ro = 0.6) => new T.MeshStandardMaterial({ color: c, metalness: m, roughness: ro }), add = (g, m, x, y, z, rx = 0, rz = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.x = rx; o.rotation.z = rz; orb.add(o); return o; };
  const gold = M(0xc9a23a, 0.8, 0.35), wh = M(0xe8e8ea, 0.1, 0.7), dk = M(0x22262e, 0.5, 0.5), bl = M(0x1d3a8a, 0.6, 0.35), al = M(0x9aa3ad, 0.9, 0.3);
  add(new T.BoxGeometry(1.6, 2.0, 1.6), gold, 0, 0, 0); add(new T.BoxGeometry(1.7, 0.5, 1.7), wh, 0, 1.2, 0); add(new T.BoxGeometry(1.8, 0.12, 1.8), al, 0, -1.06, 0);
  add(new T.CylinderGeometry(0.05, 0.05, 1.6, 8), al, 0, 2.2, 0); add(new T.SphereGeometry(0.85, 20, 8, 0, TAU, 0, 0.9), wh, 0, 2.45, 0, PI); add(new T.CylinderGeometry(0.04, 0.04, 0.5, 6), dk, 0, 3.15, 0);
  add(new T.CylinderGeometry(0.05, 0.05, 1.3, 8), al, 1.4, 0.3, 0, 0, PI / 2); add(new T.BoxGeometry(4.2, 0.06, 2.9), bl, 4.1, 0.3, 0); add(new T.BoxGeometry(4.3, 0.1, 0.08), al, 4.1, 0.3, 0);
  add(new T.CylinderGeometry(0.16, 0.16, 0.9, 12), dk, -0.35, -1.5, 0.4); add(new T.CylinderGeometry(0.16, 0.16, 0.9, 12), dk, -0.35, -1.5, -0.05); add(new T.BoxGeometry(0.25, 0.3, 0.25), dk, 0.1, -1.25, 0.6);
  add(new T.BoxGeometry(0.5, 0.45, 0.5), al, 0.45, -1.3, -0.4); add(new T.BoxGeometry(0.45, 0.4, 0.4), wh, -0.5, -1.3, -0.55); add(new T.CylinderGeometry(0.2, 0.2, 0.8, 12), gold, 0.55, -1.2, 0.45);
  add(new T.BoxGeometry(0.3, 0.5, 0.3), al, -0.95, 0.4, 0); add(new T.BoxGeometry(0.06, 1.5, 1.0), al, -0.9, -0.2, 0.95);
  for (const [x, z] of [[0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) add(new T.ConeGeometry(0.12, 0.3, 10), dk, x, 1.6, z);
  add(new T.CylinderGeometry(0.09, 0.07, 0.35, 8), dk, 0.6, 1.0, 0.95, 0.9); add(new T.CylinderGeometry(0.09, 0.07, 0.35, 8), dk, -0.6, 1.0, 0.95, 0.9);
  S.root.add(orb); const beam = S.beam([0, 0, 0], [0, 1, 0], { color: "#ff5a5a", r: 0.0006, k: 1.6, opacity: 0.85 }); beam.obj.renderOrder = 7;
  const n0 = new T.Vector3(), east = new T.Vector3(), north = new T.Vector3(), po = new T.Vector3(), pg = new T.Vector3(), tv = new T.Vector3();
  S.mark(() => po, "Тойрог замын хөлөг (LRO)", { color: "#fca5a5" });
  let cur = CRAT[0], scan = null, alpha = 0, span = 0, last = null, sAlt = 25 * D2R; const done = new Set(), rnd = SP.rng(808);
  S.nav.distFmt = () => fmt.dist(Math.max(0, tv.copy(S.V.camera.position).sub(S.root.position).sub(moon.pos).length() - RM) * 1e6, 3); // камерын бодит өндөр
  S.clock.text = () => "Тогоо " + cur[1] + " · Нарны өндөр " + Math.round(sAlt * R2D) + "°";
  const tr = () => tg[cur[0]].r;
  function place() { // хөлөг голдлын дагуу (өмнөөс хойш) тогоон дээгүүр: alpha — төвөөс өнцөг
    const la = cur[2] * D2R + alpha, lo = cur[3] * D2R, alt = 0.05, sc = tr() * 0.035; P(la, lo, pg); P(la, lo, po, RM + alt); orb.position.copy(po); orb.scale.setScalar(sc);
    tv.copy(po).normalize(); orb.quaternion.setFromUnitVectors(K.Y, tv); beam.set(tv.copy(po).multiplyScalar(1 - (sc * 1.5) / po.length()), pg); beam.obj.scale.x = beam.obj.scale.z = tr() * 0.004;
  }
  function light() { sun.pos.copy(n0).multiplyScalar(Math.sin(sAlt)).addScaledVector(east, Math.cos(sAlt)).multiplyScalar(AU6); }
  function pick(sec = 1.4) {
    cur = CRAT.find((c) => c[0] === X.p.crater) || CRAT[0]; P(cur[2] * D2R, cur[3] * D2R, n0, 1); east.crossVectors(K.Y, n0).normalize(); north.crossVectors(n0, east).normalize();
    span = (cur[4] * 1.5) / 1737.4; alpha = -span; scan = null; light(); place(); X.plotClear();
    const h = Math.max(tr() * 5.2, 1.15), p = tv.copy(n0).multiplyScalar(RM + h).addScaledVector(north, -h * 0.75).addScaledVector(east, h * 0.25);
    S.view({ focus: "moon", pos: [p.x, p.y, p.z], target: [n0.x * RM, n0.y * RM, n0.z * RM] }, sec);
    S.card("<h5>Тогоо " + esc(cur[1]) + "</h5><table><tr><td>Байрлал</td><td>" + latTxt(cur[2]) + ", " + Math.abs(cur[3]).toFixed(1) + "° " + (cur[3] >= 0 ? "з.у." : "б.у.") + "</td></tr><tr><td>Диаметр D</td><td>? км</td></tr><tr><td>Гүн d</td><td>? км</td></tr></table><small>Профайлыг хэмжиж D ба d-г тодорхойл</small>");
  }
  function finish() {
    const xs = scan.xs, zs = scan.zs; let i1 = 0, i2 = xs.length - 1, zmin = 1e9;
    for (let i = 0; i < xs.length; i++) { if (xs[i] < 0 && zs[i] > zs[i1]) i1 = i; if (xs[i] > 0 && (xs[i2] <= 0 || zs[i] > zs[i2])) i2 = i; zmin = Math.min(zmin, zs[i]); }
    const D = xs[i2] - xs[i1], hr = (zs[i1] + zs[i2]) / 2, d = hr - zmin; let pk = 0; if (cur[7]) { let zc = -1e9; for (let i = 0; i < xs.length; i++) if (Math.abs(xs[i]) < cur[4] * 0.1) zc = Math.max(zc, zs[i]); pk = zc - zmin; }
    last = { D, d, hr }; scan = null;
    if (!done.has(cur[0])) { done.add(cur[0]); X.row([cur[1], CTYPE[cur[6]], +D.toFixed(D < 10 ? 2 : 1), +d.toFixed(2), +(d / D).toFixed(3), +hr.toFixed(2), pk > 0.05 ? +pk.toFixed(2) : "—"]); }
    S.card("<h5>Тогоо " + esc(cur[1]) + "</h5><table><tr><td>Төрөл</td><td>" + CTYPE[cur[6]].split(" (")[0] + "</td></tr><tr><td>Диаметр D</td><td>" + D.toFixed(D < 10 ? 2 : 1) + " км</td></tr><tr><td>Гүн d</td><td>" + d.toFixed(2) + " км</td></tr><tr><td>d / D</td><td>" + (d / D).toFixed(3) + "</td></tr><tr><td>Хэрмийн өндөр</td><td>" + hr.toFixed(2) + " км</td></tr></table>");
    X.step(2); X.note(cur[1] + ": D = " + D.toFixed(1) + " км, d = " + d.toFixed(2) + " км");
    if (done.size >= 2) X.step(3);
    if (done.size >= 4) { X.step(4); X.result("Жижиг тогоо (D &lt; 15 км) нь <b>аяга хэлбэртэй</b>, гүн нь диаметрийн ≈1/5 (d/D ≈ 0.2). Том тогоо <b>нийлмэл</b>: хана нь нурж дэнж үүсгэн, ёроол нь хавтгай, голдоо төв оргилтой — харьцангуй гүехэн (d/D ≈ 0.03–0.09). Платон шиг зарим нь базальт лаваар дүүрч бүр гүехэн болсон. Харанхуй «тэнгис» нь 3–3.8 тэрбум жилийн өмнө цутгасан лаавын тал, тод өндөрлөг нь 4.4 тэрбум жилийн настай, тогоогоор шигүү хучигдсан анхдагч царцдас."); }
  }
  return {
    goal: "Сарны гадаргыг ойроос судална: харанхуй <b>тэнгис</b> (лаавын тал), тод <b>өндөрлөг</b>, янз бүрийн хэмжээтэй <b>цохилтын тогоо</b>. Тойрог замын хөлгийн лазер өндөр хэмжигчээр тогооны хөндлөн огтлолыг хэмжиж, диаметр D, гүн d, тэдгээрийн харьцаа тогооны хэмжээнээс хэрхэн хамаарахыг тогтооно.",
    kit: ["Бодит зураг ба рельефтэй Сар (LRO-ийн өгөгдөл; 1 нэгж = 1000 км)", "Тойрог замын хөлөг, 50 км өндөрт (харагдуулахын тулд томруулсан)", "Лазер өндөр хэмжигч (LOLA маягийн): 161 цэг, ±10 м", "Нарны өндрийг тохируулагч — налуу гэрэлд рельеф тодорно"],
    theory: "Лазер өндөр хэмжигч: <b>h = c·Δt / 2</b>; хөлгийн өндрөөс хасахад гадаргын өндөр гарна.<br>Диаметр D — хэрмийн хоёр оройн хоорондох зай; гүн d — хэрмийн оройгоос ёроол хүртэл.<br>Энгийн тогоо (D &lt; 15–20 км): d ≈ 0.2·D. Нийлмэл тогоо: d ≈ 1.04·D<sup>0.30</sup> км (Pike, 1977) — D өсөхөд d/D буурна.<br>Сүүдрийн арга: хэрмийн өндөр H = L·tan h☉ (L — сүүдрийн урт, h☉ — Нарны өндөр) — Галилей 1610 онд Сарны уулсыг ингэж хэмжсэн.<br>Сар агаар мандалгүй тул тогоо хэдэн тэрбум жил хадгалагдана.",
    safety: "Профайлыг тогооны бодит D, d ба Пайкийн морфометрийн хамаарлаар загварчилсан (тэгш хэмтэй, жижиг нарийн ширийнгүй). Хөлгийн хэмжээг томруулсан. 3D бөмбөрцөг дээрх рельеф нь зураг ба өндрийн зургаар үүссэн сүүдэрлэлт.",
    steps: ["Тогоогоо сонго. Нарны өндрийг багасгаж (5–15°) сүүдэр уртсан рельеф тодрохыг ажигла.", "«Профайлыг хэмжих» дар — хөлөг тогоон дээгүүр өмнөөс хойш нисэж, улаан лазер өндрийг хэмжинэ.", "Графикаас хэрэм, ёроол, төв оргилыг таньж, D ба d-г картаас унш.", "Жижиг (Линней, Мольтке) ба том (Тихо, Коперник, Клавий) тогоог харьцуул.", "4-өөс доошгүй тогоо хэмжиж d/D хэрхэн өөрчлөгдөхийг дүгнэ. Чөлөөт нислэгээр «тэнгис»-үүд дээгүүр нисээрэй."],
    params: [{ k: "crater", n: "Тогоо", opts: CRAT.map((c) => [c[0], c[1] + " (" + c[4] + " км)"]), v: "cop" }, { k: "sun", n: "Нарны өндөр", u: "°", min: 2, max: 90, step: 1, v: 25 }, { k: "lbl", n: "Нэрс", bool: true, v: true }],
    actions: [{ k: "scan", n: "Профайлыг хэмжих", pri: true, icon: "zap" }, { k: "go", n: "Тогоо руу нисэх", icon: "arrow" }, { k: "full", n: "Сарыг бүтнээр харах", icon: "eye" }],
    chart: { x: "Зам дагуух зай, км", y: "Өндөр, км", type: "line", series: [{ n: "Гадаргын өндөр", c: "#e11d48" }], lines: [{ y: 0, n: "Орчны гадарга", c: "#64748b" }] },
    cols: ["Тогоо", "Төрөл", "D, км", "d, км", "d / D", "Хэрмийн өндөр, км", "Төв оргил, км"],
    reset() { done.clear(); last = null; sAlt = X.p.sun * D2R; pick(0); },
    onParam(k, v) { if (k === "crater") { last = null; pick(); X.step(0); } else if (k === "sun") { sAlt = v * D2R; light(); } else for (const m of marks) m.show(!!v); },
    onAction(k) {
      if (k === "go") { S.goto(tg[cur[0]], { dist: 4.2 }); return; }
      if (k === "full") { S.view({ focus: "moon", pos: [n0.x * RM * 3.4 + east.x * 1.2, n0.y * RM * 3.4 + 0.6, n0.z * RM * 3.4 + east.z * 1.2], target: [0, 0, 0] }, 1.4); return; }
      alpha = -span; X.plotClear(); scan = { i: 0, N: 161, xs: [], zs: [] }; X.step(1);
    },
    tick(dt) {
      if (!scan) return;
      alpha = Math.min(span, alpha + (dt * 2 * span) / 5); // 5 секундэд нэг гарц
      const upto = Math.floor(((alpha + span) / (2 * span)) * (scan.N - 1));
      while (scan.i <= upto) { const x = (-span + (2 * span * scan.i) / (scan.N - 1)) * 1737.4, z = craterZ(cur, x) + (rnd() - 0.5) * 0.02; scan.xs.push(x); scan.zs.push(z); if (scan.i % 2 === 0) X.plot(0, +x.toFixed(2), +z.toFixed(3)); scan.i++; }
      place(); if (scan.i >= scan.N) finish();
    },
    read() { const x = alpha * 1737.4, hr = rimH(cur); return [["Тогоо", cur[1]], ["Нарны өндөр", Math.round(sAlt * R2D), "°"], ["Хэрмийн сүүдрийн урт", fmt.num(hr / Math.tan(sAlt), 3), "км"], ["Хөлгийн байрлал", x.toFixed(1), "км"], ["Гадаргын өндөр", scan ? craterZ(cur, x).toFixed(2) : "—", "км"], ["D / d (хэмжсэн)", last ? last.D.toFixed(1) + " / " + last.d.toFixed(2) + " км" : "—"]]; },
    busy: () => !!scan, snap: () => ({ d: [...done] }), load() {},
  };
} };

L.sim("emn", (X, mode) => { const M = MODES[mode] || MODES.m01; return SP.lab(X, { title: M.title, scene: M.scene }, (S) => M.make(S, X)); });
})();
